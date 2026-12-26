import { startOfWeek, uid, type Unit } from './format'
import { easier, harder, nearest, usedWeights, type LoadInfo } from './weightLadder'
import { records, workingSets } from './stats'
import { BODYWEIGHT_LIFTS } from './bodyweight'
import type { AutoProgress, Progression, Session, SessionExercise, SetEntry } from './store'

// Progresión automática del peso al empezar una rutina.
//
// - double (doble progresión): se trabaja en un rango de repeticiones (p. ej. 8-12). Cuando la
//   última vez se llegó al máximo en todas las series, se sube el peso y se vuelve al mínimo.
// - linear (lineal): repeticiones fijas (p. ej. 3×5). Si se completaron todas, se sube el peso; si no,
//   se repite. Los ejercicios de pierna suben el doble.
// - wave531 (5/3/1 de Jim Wendler): ciclo de 4 semanas sobre un máximo de entrenamiento (TM,
//   ~90 % del 1RM). La última serie de las 3 primeras semanas es AMRAP y la cuarta es de descarga.
//   Al acabar cada ciclo el TM sube 2,5 kg (tren superior) o 5 kg (pierna), salvo que en algún AMRAP no
//   se llegara a las repeticiones mínimas: entonces el TM baja un 10 % (el «reinicio» de Wendler).

export { isIsolation } from './isolation'

export { usedWeights } from './weightLadder'

/** Sesiones seguidas (de la más reciente hacia atrás) en las que no se completó el objetivo con este peso. */
function failedStreak(ex: PlanInput, history: Session[], weight: number): number {
  let n = 0
  for (const s of [...history].sort((a, b) => b.start - a.start)) {
    const e = s.exercises.find((x) => x.exerciseId === ex.exerciseId && !x.deload)
    if (!e) continue
    const main = workingSets(e).filter((x) => x.kind !== 'drop' && x.weight > 0)
    if (!main.length) continue
    if (Math.abs(Math.max(...main.map((x) => x.weight)) - weight) > 0.01) break
    const completed = main.length >= Math.max(ex.sets, 1) && main.every((x) => x.reps >= ex.repsMax)
    if (completed) break
    // Una sesión cortada (menos series, todas al objetivo) no es un fallo: la dejaste a la mitad, como en la doble.
    if (main.length < Math.max(ex.sets, 1) && main.every((x) => x.reps >= ex.repsMax)) continue
    n++
  }
  return n
}

/**
 * Doble progresión estancada: con el mismo peso, ninguna de las 3 últimas sesiones mejoró las repeticiones totales de las
 * anteriores (hacen falta 4 sesiones con ese peso). `failedStreak` no vale: en doble, una repetición más dentro del rango
 * también es no completar. Sin esto, el ejercicio repetía el mismo peso («hold») indefinidamente.
 */
function stalledDouble(ex: PlanInput, history: Session[], weight: number): boolean {
  const count = Math.max(ex.sets, 1)
  const totals: number[] = []
  for (const s of [...history].sort((a, b) => b.start - a.start)) {
    const e = s.exercises.find((x) => x.exerciseId === ex.exerciseId && !x.deload)
    if (!e) continue
    const main = workingSets(e).filter((x) => x.kind !== 'drop' && x.weight > 0)
    if (!main.length) continue
    if (Math.abs(Math.max(...main.map((x) => x.weight)) - weight) > 0.01) break
    // Una sesión cortada (la dejaste a la mitad) no dice nada de si estás estancado.
    if (main.length < count) continue
    totals.push(main.reduce((n, x) => n + x.reps, 0))
  }
  return totals.length >= 4 && Math.max(...totals.slice(0, 3)) <= Math.max(...totals.slice(3))
}

/** Lo que la escalera de pesos necesita de este ejercicio. */
const load = (ex: PlanInput, unit: Unit, used: number[] = []): LoadInfo => ({ exerciseId: ex.exerciseId, muscle: ex.muscle, unit, used, barKg: ex.barKg })

/** Semanas del 5/3/1: [porcentaje del TM, repeticiones] por serie; la última de las 3 primeras es AMRAP. */
export const WAVE: [number, number][][] = [
  [[0.65, 5], [0.75, 5], [0.85, 5]],
  [[0.7, 3], [0.8, 3], [0.9, 3]],
  [[0.75, 5], [0.85, 3], [0.95, 1]],
  [[0.4, 5], [0.5, 5], [0.6, 5]],
]

/** El peso que existe más cerca de un cálculo (5/3/1, porcentaje): lo decide la escalera de pesos. */
/** Sin ejercicio (el TM, el 1RM), un peso de barra. */
const round = (kg: number, unit: Unit, x?: LoadInfo) => nearest(kg, x ?? { exerciseId: '', unit, equipment: 'barbell' })

export interface PlanInput {
  exerciseId: string
  muscle: string
  /** Peso de tu barra (Ajustes), en kg: un básico con barra no baja de ahí. */
  barKg?: number
  sets: number
  repsMin: number
  repsMax: number
  progression?: Progression
  percent?: number
  trainingMax?: number
  tmSince?: number
}

export interface Plan {
  sets: SetEntry[]
  auto?: AutoProgress
  /** Semana de descarga del 5/3/1. */
  deload?: boolean
}

const blank = (weight: number, reps: number, extra: Partial<SetEntry> = {}): SetEntry =>
  ({ id: uid(), weight, reps, done: false, warmup: false, ...extra })

/**
 * Series de un ejercicio con progresión automática, o `undefined` si no tiene (o no hay datos para
 * decidir): entonces se rellena como siempre, con lo de la última vez.
 * `last` son las series de trabajo de la última vez (sin descargas) y `history` las sesiones terminadas.
 */
export function plan(ex: PlanInput, last: SetEntry[], history: Session[], unit: Unit, now = Date.now()): Plan | undefined {
  // Top set y back-off (100×5, 105×4, 110×3 y luego 90×12): la progresión se calcula con las series pesadas y las
  // ligeras del final se repiten como estaban. Antes todas salían al peso máximo y con las 12 repeticiones del back-off.
  if (ex.progression === 'double' || ex.progression === 'linear') {
    const work = last.filter((s) => s.kind !== 'drop')
    const max = Math.max(0, ...work.map((s) => s.weight))
    let firstBack = work.length
    while (firstBack > 1 && work[firstBack - 1].weight > 0 && work[firstBack - 1].weight < max * 0.85) firstBack--
    if (max > 0 && firstBack < work.length) {
      const back = work.slice(firstBack)
      const top = last.filter((s) => s.kind === 'drop' || !back.includes(s))
      const p = keepRamp(planCore({ ...ex, sets: Math.max(ex.sets - back.length, 1) }, top, history, unit, now), top.filter((s) => s.kind !== 'drop'))
      return p && { ...p, sets: [...p.sets, ...back.map((s) => blank(s.weight, s.reps))] }
    }
    return keepRamp(planCore(ex, last, history, unit, now), work)
  }
  return planCore(ex, last, history, unit, now)
}

/**
 * Una rampa (100×5, 105×4, 110×3) sigue siendo rampa: el cambio de peso (+2,5 kg, o el mismo) se aplica a cada serie, en vez de
 * poner todas al peso del top set (la primera subía un 10 % de golpe).
 */
function keepRamp(p: Plan | undefined, top: SetEntry[]): Plan | undefined {
  if (!p?.auto || (p.auto.kind !== 'up' && p.auto.kind !== 'hold' && p.auto.kind !== 'down')) return p
  const weights = top.filter((s) => s.weight > 0).map((s) => s.weight)
  const max = Math.max(0, ...weights)
  if (weights.length !== p.sets.length || weights.every((w) => w === max)) return p
  const flat = p.sets[0].weight
  if (!p.sets.every((s) => s.weight === flat)) return p
  const shift = flat - max
  return { ...p, sets: p.sets.map((s, i) => ({ ...s, weight: Math.max(0, weights[i] + shift) })) }
}

/** Las repeticiones de la última vez dentro del rango de hoy: la banca del día B (6-10) no hereda las 3 del día A (3-5). */
function inRange(reps: number, ex: PlanInput): number {
  return ex.repsMin > 0 && ex.repsMax >= ex.repsMin ? Math.min(Math.max(reps, ex.repsMin), ex.repsMax) : reps
}

function planCore(ex: PlanInput, last: SetEntry[], history: Session[], unit: Unit, now: number): Plan | undefined {
  if (ex.progression === 'wave531') {
    if (!ex.trainingMax) return undefined
    const since = ex.tmSince ?? 0
    // Semana del ciclo por semanas del calendario (no por sesiones): quien hace la sentadilla dos veces
    // por semana repite la semana del ciclo en vez de terminarlo en la mitad de tiempo. Cada semana cuenta
    // con su primera sesión de este ejercicio.
    const byWeek = new Map<number, SessionExercise>()
    for (const s of [...history].filter((x) => x.start >= since).sort((a, b) => a.start - b.start)) {
      // Una sesión a medias (menos de la mitad de las series de trabajo) no cuenta como semana del ciclo: un mal día no baja el TM.
      const e = s.exercises.find((x) => x.exerciseId === ex.exerciseId && workingSets(x).length >= Math.ceil(Math.max(x.planned ?? 0, x.sets.filter((y) => !y.warmup && y.kind !== 'drop').length) / 2))
      const w = startOfWeek(s.start).getTime()
      if (e && !byWeek.has(w)) byWeek.set(w, e)
    }
    const done = [...byWeek.values()]
    // Si esta semana ya se hizo, hoy se repite esa semana del ciclo.
    const thisWeek = byWeek.has(startOfWeek(now).getTime())
    const index = thisWeek ? done.length - 1 : done.length
    const week = index % 4
    // Cada ciclo terminado: si en algún AMRAP (semanas 1-3) no se llegó al mínimo, TM −10 %; si no, sube.
    let tm = ex.trainingMax
    let reset = false
    let before = tm
    for (let c = 0; c < Math.floor(index / 4); c++) {
      const missed = done.slice(c * 4, c * 4 + 3).some((e, w) => {
        // La serie AMRAP; si se cambió de tipo, la más pesada que se hizo. Sin ninguna hecha, cuenta como fallo.
        const work = e.sets.filter((x) => x.done && !x.warmup && x.kind !== 'drop')
        // Si la serie AMRAP sigue ahí pero no se hizo, es un fallo: antes se tomaba la serie pesada anterior y el TM subía igual.
        if (e.sets.some((x) => x.kind === 'amrap' && !x.done)) return true
        const amrap = work.find((x) => x.kind === 'amrap') ?? [...work].sort((a, b) => b.weight - a.weight)[0]
        return !amrap || amrap.reps < WAVE[w][2][1]
      })
      reset = missed
      before = tm
      tm = missed ? round(tm * 0.9, unit) : harder(tm, { exerciseId: '', muscle: ex.muscle, unit, equipment: 'barbell' })
    }
    const sets = WAVE[week].map(([pct, reps], i) => blank(round(tm * pct, unit, load(ex, unit)), reps, week < 3 && i === 2 ? { kind: 'amrap' } : {}))
    return { sets, auto: { kind: 'wave', week: week + 1, tm, ...(reset && week === 0 ? { reset: true as const } : {}), ...(!reset && week === 0 && tm > before ? { up: tm - before } : {}) }, deload: week === 3 }
  }
  if (ex.progression === 'percent') {
    // Peso = porcentaje del mejor 1RM estimado de los últimos 90 días contados desde hoy (si has bajado,
    // baja contigo). Tras una pausa más larga, el mejor de los 90 días antes de parar menos un 10 %; si
    // aún no hay ninguno, se pone a mano.
    // En dominadas y fondos el máximo incluye el peso corporal: ahí el lastre se pone a mano.
    const best = (h: Session[]) => records(h).find((r) => r.exerciseId === ex.exerciseId && r.added === undefined)?.e1rm
    const recent = best(history.filter((s) => s.start >= now - 90 * 86400000))
    // Tras la pausa: lo que movías en los 90 días antes de parar (no el récord de hace años), −10 %.
    const last = Math.max(0, ...history.filter((s) => s.exercises.some((e) => e.exerciseId === ex.exerciseId)).map((s) => s.start))
    const before = recent === undefined && last ? best(history.filter((s) => s.start >= last - 90 * 86400000 && s.start <= last)) : undefined
    const max = recent ?? (before !== undefined ? before * 0.9 : undefined)
    if (!max || !ex.percent) return undefined
    const reps = ex.repsMax || ex.repsMin || 5
    return { sets: Array.from({ length: Math.max(ex.sets, 1) }, () => blank(round(max * ex.percent!, unit, load(ex, unit, usedWeights(ex.exerciseId, history))), reps)), auto: { kind: 'percent', pct: ex.percent, max } }
  }
  const bw = bodyweightPlan(ex, last)
  if (bw) return bw
  if (ex.progression !== 'double' && ex.progression !== 'linear') return undefined
  const main = last.filter((s) => s.kind !== 'drop' && s.weight > 0)
  if (!main.length || ex.repsMax <= 0) return undefined
  const count = Math.max(ex.sets, 1)
  const weight = Math.max(...main.map((s) => s.weight))
  // Se sube si la última vez se hicieron todas las series previstas y en todas se llegó al máximo
  // de repeticiones del rango (en lineal, a las repeticiones fijadas).
  // Doble con un escalón grande para ese peso (más de un 15 %: una polea ligera de 10 a 12,5 kg es +25 %): antes de subir,
  // 2 repeticiones más que el máximo del rango; si no, con el peso nuevo no se llegaba al mínimo y volvía a bajar (10 ↔ 12,5).
  const usedHere = usedWeights(ex.exerciseId, history)
  // Dominadas y fondos: el escalón (+2,5 kg de lastre) se mide sobre el peso del cuerpo entero, no es un salto grande.
  const bigJump = ex.progression === 'double' && !BODYWEIGHT_LIFTS.has(ex.exerciseId) && (harder(weight, load(ex, unit, usedHere)) - weight) / weight > 0.2
  const goal = ex.repsMax + (bigJump ? 2 : 0)
  const completed = main.length >= count && main.every((s) => s.reps >= goal)
  // El esfuerzo (si se apuntó) matiza: completar al límite (RPE 9,5-10) aún no es para subir, y en doble
  // progresión ir sobrado (RPE 7 o menos en todas) a 1 repetición del máximo ya lo es.
  const rpes = main.map((s) => s.rpe).filter((r): r is number => r !== undefined)
  const allRated = rpes.length === main.length
  const maxed = allRated && Math.max(...rpes) >= 9.5
  // Con 4 repeticiones o más en reserva (RPE 6,5 o menos) en todas, y dentro del rango, sobra peso aunque no se llegara al máximo.
  const easy = ex.progression === 'double' && allRated && main.length >= count
    && ((Math.max(...rpes) <= 7 && main.every((s) => s.reps >= goal - 1)) || (Math.max(...rpes) <= 6.5 && main.every((s) => s.reps >= ex.repsMin)))
  // Primeras semanas (tres sesiones o menos con el ejercicio): se sube también sin llegar al máximo del rango si vas sobrado
  // (a 1 repetición del máximo y sin esfuerzo apuntado por encima de 8). Es cuando el peso de partida suele quedarse corto y
  // esperar a «todas las series al máximo» frena la mejora.
  const sessionsHere = history.filter((s) => s.exercises.some((e) => e.exerciseId === ex.exerciseId && workingSets(e).length)).length
  const early = ex.progression === 'double' && sessionsHere <= 3 && main.length >= count && main.every((s) => s.reps >= goal - 1) && (!allRated || Math.max(...rpes) <= 8)
  // Con mucho margen (3 repeticiones o más sobre el máximo en todas, o esfuerzo 6 o menos) el salto es de dos escalones.
  // Solo en las primeras sesiones: con historial largo, +25 % de golpe en un lateral no es «ir cogiendo ritmo».
  const roomy = sessionsHere <= 6 && (completed || early || easy) && !bigJump && ((main.length >= count && main.every((s) => s.reps >= goal + 3)) || (allRated && Math.max(...rpes) <= 6))
  if (completed && maxed) {
    return { sets: Array.from({ length: count }, (_, i) => blank(weight, ex.progression === 'linear' ? ex.repsMax : (main[Math.min(i, main.length - 1)].reps || ex.repsMin))), auto: { kind: 'hold', mode: ex.progression, reason: 'rpe' } }
  }
  // Lineal: tras 3 sesiones seguidas sin completar con el mismo peso, un 10 % menos para volver a subir.
  if (ex.progression === 'linear' && !completed && failedStreak(ex, history, weight) >= 3) {
    const lower = easier(weight, load(ex, unit, usedWeights(ex.exerciseId, history)))
    if (lower > 0 && lower < weight) return { sets: Array.from({ length: count }, () => blank(lower, ex.repsMax)), auto: { kind: 'down', from: weight, to: lower, mode: 'linear' } }
  }
  // Doble: tras 3 sesiones sin mejorar con el mismo peso, un 10 % menos y de nuevo desde el mínimo del rango.
  // Con esfuerzo bajo (RPE 7 o menos en todas) no es un estancamiento: sobra fuerza, se mantiene.
  const sparing = allRated && Math.max(...rpes) <= 7
  // Con escalón grande y todas las series ya en el máximo del rango (pero sin llegar al «máximo + 2»), no es estancamiento:
  // es esperar a poder subir. Sin esto, 3×15 en una polea de 5 kg bajaba a 2,5 kg tras 4 sesiones.
  const waitingToJump = bigJump && main.length >= count && main.every((s) => s.reps >= ex.repsMax)
  if (ex.progression === 'double' && !completed && !easy && !sparing && !waitingToJump && stalledDouble(ex, history, weight)) {
    const used = usedWeights(ex.exerciseId, history)
    const lower = easier(weight, load(ex, unit, used))
    if (lower > 0 && lower < weight) return { sets: Array.from({ length: count }, () => blank(lower, ex.repsMin)), auto: { kind: 'down', from: weight, to: lower, mode: 'double' } }
  }
  // Tras 3 semanas o más sin hacer este ejercicio no se sube aunque la última vez se llegara al tope: se vuelve con el mismo peso.
  const lastDone = Math.max(0, ...history.filter((s) => s.exercises.some((e) => e.exerciseId === ex.exerciseId && workingSets(e).length)).map((s) => s.start))
  // Con 6 semanas o más, no basta con mantener: un 10 % menos para volver (la fuerza ya no es la de la última vez).
  if (lastDone && now - lastDone >= 42 * 86400000) {
    const lower = easier(weight, load(ex, unit, usedWeights(ex.exerciseId, history)))
    if (lower > 0 && lower < weight) return { sets: Array.from({ length: count }, () => blank(lower, ex.progression === 'linear' ? ex.repsMax : ex.repsMin)), auto: { kind: 'down', from: weight, to: lower, mode: ex.progression, reason: 'break' } }
  }
  if ((completed || easy || early) && lastDone && now - lastDone >= 21 * 86400000) {
    return { sets: Array.from({ length: count }, () => blank(weight, ex.progression === 'linear' ? ex.repsMax : ex.repsMin)), auto: { kind: 'hold', mode: ex.progression, reason: 'break' } }
  }
  if (completed || easy || early) {
    // Solo las series de trabajo: el calentamiento (redondeado a 2,5) y los drop sets no dicen qué juego tienes.
    const used = usedWeights(ex.exerciseId, history)
    const one = harder(weight, load(ex, unit, used))
    const two = roomy ? harder(one, load(ex, unit, used)) : one
    // El doble salto solo si no pasa de un 25 % más (con pesos ligeros, dos escalones son demasiado).
    const next = two > one && two <= weight * 1.25 ? two : one
    const reps = ex.progression === 'double' ? ex.repsMin : ex.repsMax
    return { sets: Array.from({ length: count }, () => blank(next, reps)), auto: { kind: 'up', from: weight, to: next, mode: ex.progression, ...(early && !completed || next > one ? { fast: true as const } : {}) } }
  }
  // Mismo peso; en lineal se vuelve a intentar el objetivo completo.
  // Si las repeticiones sí llegaron al máximo pero faltaron series, lo que falta son series (no repeticiones).
  const missingSets = main.length < count && main.every((s) => s.reps >= goal)
  return {
    sets: Array.from({ length: count }, (_, i) => blank(weight, ex.progression === 'linear' ? ex.repsMax : inRange(main[Math.min(i, main.length - 1)].reps || ex.repsMin, ex))),
    auto: { kind: 'hold', mode: ex.progression, ...(missingSets ? { reason: 'sets' as const } : bigJump ? { reps: goal } : {}) },
  }
}

/**
 * Máquina asistida: el peso es la ayuda y progresar es quitarla. Si la última vez se completaron todas las series y repeticiones
 * (doble o lineal), un escalón menos de ayuda (hasta 0) y vuelta al mínimo del rango. Si no, `undefined` (se copia lo de siempre).
 */
export function planAssisted(ex: PlanInput, last: SetEntry[], unit: Unit): Plan | undefined {
  if ((ex.progression !== 'double' && ex.progression !== 'linear') || ex.repsMax <= 0) return undefined
  const main = last.filter((s) => s.kind !== 'drop' && s.weight > 0)
  const count = Math.max(ex.sets, 1)
  if (!main.length || main.length < count || !main.every((s) => s.reps >= ex.repsMax)) return undefined
  const from = Math.max(...main.map((s) => s.weight))
  const to = harder(from, { ...load(ex, unit), assisted: true })
  if (to >= from - 0.01) return undefined
  return { sets: Array.from({ length: count }, () => blank(to, ex.progression === 'linear' ? ex.repsMax : ex.repsMin)), auto: { kind: 'up', from, to, mode: ex.progression, assist: true } }
}

/**
 * Sin peso (todas las series de la última vez a 0 kg, con repeticiones): al llegar al máximo del rango en
 * todas, una repetición más por serie. Pasado el máximo + 5 ya no se sube más: toca una variante más
 * difícil o lastre (se avisa). Si aún no se llega, se rellena como siempre.
 */
function bodyweightPlan(ex: PlanInput, last: SetEntry[]): Plan | undefined {
  // Solo con progresión automática (doble o lineal): en «Manual» la decides tú, aunque apuntes 0 kg.
  if ((ex.progression !== 'double' && ex.progression !== 'linear') || ex.repsMax <= 0) return undefined
  const main = last.filter((s) => s.kind !== 'drop')
  if (!main.length || !main.every((s) => s.weight === 0 && s.reps > 0)) return undefined
  const count = Math.max(ex.sets, 1)
  if (main.length < count || !main.every((s) => s.reps >= ex.repsMax)) return undefined
  const from = Math.min(...main.map((s) => s.reps))
  const cap = ex.repsMax + 5
  // Pasado el tope no se sube más, pero tampoco se baja de lo que ya haces.
  const to = from >= cap ? from : Math.min(cap, from + 1)
  return { sets: Array.from({ length: count }, () => blank(0, to)), auto: { kind: 'reps', from, to, ...(from >= cap ? { harder: true as const } : {}) } }
}

// MARK: Programa 5/3/1

/** Los cuatro básicos del 5/3/1 con sus accesorios (doble progresión). */
export const LIFTS_531 = [
  { id: 'Standing_Military_Press', day: ['Press militar', 'Overhead press'], accessories: [['Chin-Up', 3, 6, 10], ['Dips_-_Triceps_Version', 3, 8, 12], ['Side_Lateral_Raise', 3, 12, 15]] },
  { id: 'Barbell_Deadlift', day: ['Peso muerto', 'Deadlift'], accessories: [['Lying_Leg_Curls', 3, 10, 12], ['Hanging_Leg_Raise', 3, 10, 15], ['Seated_Cable_Rows', 3, 8, 12]] },
  { id: 'Barbell_Bench_Press_-_Medium_Grip', day: ['Press de banca', 'Bench press'], accessories: [['One-Arm_Dumbbell_Row', 3, 8, 12], ['Face_Pull', 3, 12, 15], ['Triceps_Pushdown', 3, 10, 15]] },
  { id: 'Barbell_Squat', day: ['Sentadilla', 'Squat'], accessories: [['Dumbbell_Lunges', 3, 8, 12], ['Cable_Crunch', 3, 10, 15], ['Leg_Extensions', 3, 10, 15]] },
] as const

/** TM inicial recomendado: 90 % del 1RM, redondeado al salto de la unidad. */
export const trainingMaxFrom = (oneRm: number, unit: Unit) => round(oneRm * 0.9, unit)
