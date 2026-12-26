import { pausedWeek, type Pause } from './pause'
import { addDays, startOfDay, startOfWeek } from './format'
import { locale, t } from './i18n'
import type { Session, SessionExercise, SetEntry } from './store'

// Todas las funciones reciben sesiones terminadas.

/** 1RM estimado con la fórmula de Epley. */
export function e1rm(weight: number, reps: number): number {
  if (reps <= 0 || weight <= 0) return 0
  // Epley solo vale para pocas repeticiones: pasadas 12 no se estima más (100 reps × 20 kg daban un «récord» de 87 kg).
  return reps === 1 ? weight : weight * (1 + Math.min(reps, 12) / 30)
}

/**
 * Series efectivas hechas. En máquinas asistidas el peso apuntado es la ayuda, no carga: cuenta como 0
 * para volumen, récords y 1RM (las repeticiones sí cuentan).
 */
export const workingSets = (e: SessionExercise): SetEntry[] => {
  const sets = e.sets.filter((s) => s.done && !s.warmup)
  return e.assisted ? sets.map((s) => ({ ...s, weight: 0 })) : sets
}

/**
 * Series efectivas con la carga real, para marcas, 1RM y peso movido: en dominadas y fondos se suma el
 * peso corporal al lastre (o se le resta la ayuda, si es asistido). Para enseñar o copiar lo apuntado,
 * workingSets.
 */
export const loadSets = (e: SessionExercise): SetEntry[] =>
  e.bodyweight === undefined ? workingSets(e) : e.sets.filter((s) => s.done && !s.warmup).map((s) => ({ ...s, weight: setLoad(e, s) }))

/** Carga real de una serie (ver loadSets). */
export const setLoad = (e: SessionExercise, s: SetEntry): number =>
  e.bodyweight === undefined ? (e.assisted ? 0 : s.weight) : e.assisted ? Math.max(0, e.bodyweight - s.weight) : s.weight + e.bodyweight

/**
 * Las series que cuentan, una por elemento (true si está hecha): sin calentamiento, sin drop sets (son la cola de su
 * serie) y, por lados, una por pareja izquierda-derecha, hecha si lo está cualquiera de los dos lados (antes contaba
 * solo la izquierda: marcar solo la derecha no sumaba nada). La usan el entreno, el resumen y el historial.
 */
export function setUnits(sets: readonly SetEntry[]): boolean[] {
  const units: boolean[] = []
  let open = false
  for (const s of sets) {
    if (s.warmup || s.kind === 'drop') continue
    if (s.side === 'R' && open) units[units.length - 1] ||= s.done
    else units.push(s.done)
    open = s.side === 'L'
  }
  return units
}

/**
 * Cuántas series hechas cuentan (setUnits): por lados, cada pareja izquierda-derecha es una serie (cada pierna hizo
 * una), no dos; los drop sets no suman series (sí peso movido): antes el entreno decía «3 de 3» y el resumen, «5».
 */
export const setCount = (e: SessionExercise) => setUnits(e.sets).filter(Boolean).length

/** Peso movido de un ejercicio (peso × repeticiones); con mancuernas «por mancuerna», las dos. */
export const exerciseVolume = (e: SessionExercise) => loadSets(e).reduce((v, x) => v + x.weight * x.reps, 0) * (e.perHand ? 2 : 1)

export const sessionVolume = (s: Session) => s.exercises.reduce((t, e) => t + exerciseVolume(e), 0)

export const sessionSets = (s: Session) => s.exercises.reduce((t, e) => t + setCount(e), 0)

export const sessionReps = (s: Session) =>
  s.exercises.reduce((t, e) => t + workingSets(e).reduce((v, x) => v + x.reps, 0), 0)

/**
 * Lo que duró: del inicio al fin, y como mínimo la suma de los tiempos de las series. Un cardio apuntado después
 * (10,5 km en 51:30 con el entreno abierto un minuto) duraba «<1 min».
 */
export const sessionDuration = (s: Session) => {
  const span = (s.end ?? Date.now()) - s.start
  const timed = s.exercises.reduce((n, e) => n + workingSets(e).reduce((v, x) => v + (x.duration ?? 0), 0), 0) * 1000
  return s.end === undefined ? span : Math.max(span, timed)
}

/** Lo movido, en texto corto para una fila: toneladas, o los km / el tiempo en un entreno sin peso (en vez de «0 kg»). */
export const loadLabel = (s: Session, tonsText: string) => {
  if (sessionVolume(s) > 0) return tonsText
  const c = cardioStat(s)
  if (!c) return tonsText
  // Solo un número («1») no decía qué era: se añade la unidad cuando son ejercicios.
  return c.label === t('Ejercicios', 'Exercises') ? `${c.value} ${c.value === '1' ? t('ejercicio', 'exercise') : t('ejercicios', 'exercises')}` : c.value
}

export interface PersonalRecord {
  exerciseId: string
  name: string
  weight: number
  reps: number
  e1rm: number
  date: number
  /** Dominadas y fondos: `weight` incluye el peso corporal y esto es lo apuntado (lastre; negativo si es ayuda). */
  added?: number
}

export function records(sessions: Session[]): PersonalRecord[] {
  const best = new Map<string, PersonalRecord>()
  // En orden de fecha: si se iguala una marca, cuenta la primera vez (no la última).
  for (const s of [...sessions].sort((a, b) => a.start - b.start)) {
    for (const e of s.exercises) {
      // Con lo apuntado tal cual (setLoad ya resta la ayuda de las asistidas).
      for (const set of e.sets.filter((x) => x.done && !x.warmup)) {
        const load = setLoad(e, set)
        if (load <= 0 || set.reps <= 0) continue
        const value = e1rm(load, set.reps)
        if (value > (best.get(e.exerciseId)?.e1rm ?? 0)) {
          best.set(e.exerciseId, { exerciseId: e.exerciseId, name: e.name, weight: load, reps: set.reps, e1rm: value, date: set.doneAt ?? s.start,
            ...(e.bodyweight !== undefined ? { added: e.assisted ? -set.weight : set.weight } : {}) })
        }
      }
    }
  }
  return [...best.values()].sort((a, b) => a.name.localeCompare(b.name, locale()))
}

/** Los grandes básicos con barra: en listas de «mejores marcas» van antes que máquinas y aislamientos. */
export const MAIN_LIFTS = /^(Barbell_Squat|Barbell_Deadlift|Barbell_Bench_Press_-_Medium_Grip|Standing_Military_Press|Bent_Over_Barbell_Row|Barbell_Full_Squat|Front_Barbell_Squat)$/

/** Orden para mostrar récords: los básicos con barra primero, luego lo demás, y al final dominadas y fondos (que mezclan peso corporal). */
export function byLiftRank(a: PersonalRecord, b: PersonalRecord): number {
  const rank = (r: PersonalRecord) => (r.added !== undefined ? 2 : MAIN_LIFTS.test(r.exerciseId) ? 0 : 1)
  return rank(a) - rank(b) || b.e1rm - a.e1rm
}

// MARK: Récords por repeticiones

/** Récords reales por número de repeticiones: el mayor peso movido al menos 1, 3, 5 y 10 veces. */
export const REP_TARGETS = [1, 3, 5, 10] as const

export interface RepRecord {
  target: number
  weight: number
  /** Repeticiones que se hicieron de verdad (pueden ser más que el objetivo). */
  reps: number
  /** Dominadas, fondos…: el lastre de esa serie (weight incluye el peso corporal). */
  added?: number
  date: number
}

/** Mejor peso para cada número de repeticiones (`undefined` si nunca se llegó a esas repeticiones). */
export function repRecords(exerciseId: string, sessions: Session[]): (RepRecord | undefined)[] {
  const best: (RepRecord | undefined)[] = REP_TARGETS.map(() => undefined)
  // De la más antigua a la más nueva: a igual peso, el récord es la primera vez (como `records`), sea cual sea el orden recibido.
  for (const s of [...sessions].sort((a, b) => a.start - b.start)) {
    for (const e of s.exercises) {
      if (e.exerciseId !== exerciseId) continue
      for (const x of loadSets(e)) {
        if (x.weight <= 0) continue
        REP_TARGETS.forEach((target, i) => {
          if (x.reps >= target && x.weight > (best[i]?.weight ?? 0)) {
            best[i] = { target, weight: x.weight, reps: x.reps, date: x.doneAt ?? s.start, ...(e.bodyweight !== undefined ? { added: Math.round((x.weight - e.bodyweight) * 2) / 2 } : {}) }
          }
        })
      }
    }
  }
  return best
}

/**
 * ¿La serie bate un récord de repeticiones? Devuelve el mayor número de repeticiones cuyo récord
 * supera (solo si ya había uno: la primera vez no cuenta como récord).
 */
/**
 * En dominadas y fondos la marca lleva tu peso corporal, así que pesar más ya parecía un récord. Solo lo es si ninguna
 * serie anterior llevaba tanto lastre (o tan poca ayuda) con al menos esas repeticiones. `added`: lastre (+) o ayuda (−).
 * `repTarget`: de qué número de repeticiones es récord de lastre, si lo es de alguno.
 */
export function bodyweightRecord(exerciseId: string, added: number, reps: number, sessions: Session[]): { fresh: boolean; repTarget?: number } {
  const before = sessions.flatMap((s) => s.exercises.filter((e) => e.exerciseId === exerciseId && e.bodyweight !== undefined)
    .flatMap((e) => e.sets.filter((x) => x.done && !x.warmup).map((x) => ({ added: e.assisted ? -x.weight : x.weight, reps: x.reps }))))
  if (before.some((x) => x.added >= added - 0.01 && x.reps >= reps)) return { fresh: false }
  let repTarget: number | undefined
  for (const target of REP_TARGETS) {
    const with_ = before.filter((x) => x.reps >= target)
    if (reps >= target && with_.length && with_.every((x) => added > x.added + 0.01)) repTarget = target
  }
  return { fresh: true, repTarget }
}

export function repRecordBeaten(weight: number, reps: number, before: (RepRecord | undefined)[]): number | undefined {
  let beaten: number | undefined
  REP_TARGETS.forEach((target, i) => {
    const prev = before[i]
    if (reps >= target && prev && weight > prev.weight + 0.01) beaten = target
  })
  return beaten
}

/** Récords batidos en `session` respecto a las sesiones anteriores. */
export function newRecords(session: Session, history: Session[]): PersonalRecord[] {
  const before = new Map(records(history.filter((s) => s.id !== session.id && s.start < session.start)).map((r) => [r.exerciseId, r.e1rm]))
  return records([session]).filter((r) => {
    const prev = before.get(r.exerciseId)
    return prev !== undefined && r.e1rm > prev + 0.01
  })
}

export interface WeekStat {
  start: Date
  volume: number
  sessions: number
  minutes: number
}

export function weekly(sessions: Session[], weeks: number): WeekStat[] {
  const current = startOfWeek(Date.now())
  const result: WeekStat[] = []
  for (let i = weeks - 1; i >= 0; i--) {
    const start = addDays(current, -7 * i)
    const end = addDays(start, 7)
    const inWeek = sessions.filter((s) => s.start >= start.getTime() && s.start < end.getTime())
    result.push({
      start,
      volume: inWeek.reduce((t, s) => t + sessionVolume(s), 0),
      sessions: inWeek.length,
      minutes: inWeek.reduce((t, s) => t + sessionDuration(s) / 60000, 0),
    })
  }
  return result
}

export function setsByMuscle(sessions: Session[], since: number): { muscle: string; sets: number }[] {
  const counts = new Map<string, number>()
  for (const s of sessions) {
    if (s.start < since) continue
    for (const e of s.exercises) counts.set(e.muscle, (counts.get(e.muscle) ?? 0) + setCount(e))
  }
  return [...counts].filter(([, n]) => n > 0).map(([muscle, sets]) => ({ muscle, sets })).sort((a, b) => b.sets - a.sets)
}

/**
 * Series por músculo desde una fecha: cada serie efectiva cuenta 1 para el músculo principal y 0,5
 * para cada secundario (criterio habitual de «series fraccionadas»).
 */
export function muscleLoad(sessions: Session[], since: number, secondaryOf: (exerciseId: string) => string[]): Record<string, number> {
  const load: Record<string, number> = {}
  for (const s of sessions) {
    if (s.start < since) continue
    for (const e of s.exercises) {
      const sets = setCount(e)
      if (!sets) continue
      load[e.muscle] = (load[e.muscle] ?? 0) + sets
      for (const m of secondaryOf(e.exerciseId)) if (m !== e.muscle) load[m] = (load[m] ?? 0) + sets / 2
    }
  }
  return load
}

/** Semanas seguidas con al menos un entrenamiento; la semana actual no rompe la racha, y las de pausa tampoco (ni suman). */
/** Un entreno de verdad para la racha: al menos 3 series hechas o 20 minutos. Una serie suelta no mantiene la racha. */
export const countsForStreak = (s: Session) =>
  s.exercises.reduce((n, e) => n + workingSets(e).length, 0) >= 3 || (s.end !== undefined && s.end - s.start >= 20 * 60000)

export function streakWeeks(sessions: Session[], now = Date.now(), pauses?: Pause[]): number {
  const weeks = new Set(sessions.filter(countsForStreak).map((s) => startOfWeek(s.start).getTime()))
  let week = startOfWeek(now)
  if (!weeks.has(week.getTime())) week = addDays(week, -7)
  let streak = 0
  while (weeks.has(week.getTime()) || pausedWeek(pauses, week.getTime())) {
    if (weeks.has(week.getTime())) streak++
    week = addDays(week, -7)
  }
  return streak
}

/** Semanas seguidas que se celebran como hito (y que desbloquean un logro de racha). */
export const STREAK_MILESTONES = [4, 12, 26, 52, 104]

/** Si este entreno es el que alcanza un hito de racha (solo el primero de esa semana: los demás no lo repiten). */
export function streakMilestone(session: Session, history: Session[], pauses?: Pause[]): number | undefined {
  const others = history.filter((s) => s.end !== undefined && s.id !== session.id && s.start <= session.start)
  const after = streakWeeks([...others, session], session.start, pauses)
  return after > streakWeeks(others, session.start, pauses) && STREAK_MILESTONES.includes(after) ? after : undefined
}

/** Tras cuántos días sin entrenar se celebra la vuelta. */
export const COMEBACK_DAYS = 14

/**
 * Qué decir al terminar, aparte de los números: es el primer entreno guardado, o se vuelve tras una pausa larga.
 * Solo cuenta lo anterior a este entreno; con el resto de entrenos no se dice nada (no cansar en cada sesión).
 */
export function sessionMood(session: Session, history: Session[]): { kind: 'first' } | { kind: 'back'; days: number } | undefined {
  const before = history.filter((s) => s.end !== undefined && s.id !== session.id && s.start < session.start)
  if (!before.length) return { kind: 'first' }
  const last = Math.max(...before.map((s) => s.start))
  const days = Math.round((startOfDay(session.start).getTime() - startOfDay(last).getTime()) / 86400000)
  return days >= COMEBACK_DAYS ? { kind: 'back', days } : undefined
}

/**
 * Cuántos entrenos lleva la semana (lunes a domingo) al terminar este, contándolo, y la racha de semanas seguidas.
 * Solo cuenta lo terminado hasta este entreno: si lo abres días después, el resumen dice lo de ese momento.
 */
export function weekProgress(session: Session, history: Session[], pauses?: Pause[]): { count: number; streak: number } {
  const week = startOfWeek(session.start).getTime()
  const until = history.filter((s) => s.end !== undefined && s.start <= session.start)
  // Solo entrenos de verdad (como en la racha): una serie suelta no suma a la meta semanal.
  const count = until.filter((s) => startOfWeek(s.start).getTime() === week && countsForStreak(s)).length
  return { count: Math.max(count, 1), streak: streakWeeks(until, session.start, pauses) }
}

export interface ExercisePoint {
  date: number
  e1rm: number
  maxWeight: number
  /** Repeticiones de la mejor serie con el peso máximo. */
  repsAtMax: number
  /** Dominadas, fondos…: el lastre de esa serie (maxWeight incluye el peso corporal). */
  addedAtMax?: number
  volume: number
  /** Segundos de la serie más larga (ejercicios por tiempo o distancia). */
  maxDuration: number
  /** Kilómetros de la serie más larga. */
  maxDistance: number
}

export function exerciseHistory(exerciseId: string, sessions: Session[]): ExercisePoint[] {
  const points: ExercisePoint[] = []
  for (const s of sessions) {
    const exercises = s.exercises.filter((e) => e.exerciseId === exerciseId)
    const sets = exercises.flatMap(loadSets)
    if (!sets.length) continue
    points.push({
      date: s.start,
      e1rm: Math.max(...sets.map((x) => e1rm(x.weight, x.reps))),
      maxWeight: Math.max(...sets.map((x) => x.weight)),
      repsAtMax: Math.max(...sets.filter((x) => x.weight === Math.max(...sets.map((y) => y.weight))).map((x) => x.reps)),
      ...(exercises[0].bodyweight !== undefined ? { addedAtMax: Math.round((Math.max(...sets.map((x) => x.weight)) - exercises[0].bodyweight) * 2) / 2 } : {}),
      volume: exercises.reduce((t, e) => t + exerciseVolume(e), 0),
      maxDuration: Math.max(...sets.map((x) => x.duration ?? 0)),
      maxDistance: Math.max(...sets.map((x) => x.distance ?? 0)),
    })
  }
  return points.sort((a, b) => a.date - b.date)
}

/**
 * Series de trabajo de la última vez que se hizo el ejercicio (`sessions` de más reciente a más antigua).
 * Las sesiones de descarga se saltan: después de una se vuelve a los pesos de antes.
 * Con `repsMax`, antes la última vez con ese mismo objetivo: en un programa con banca a 3-5 un día y a 6-10 otro, el día pesado
 * proponía bajar peso a partir del ligero. Solo si no es mucho más vieja (60 días) que la última de cualquier tipo.
 */
export function lastSets(exerciseId: string, sessions: Session[], repsMax?: number): SetEntry[] {
  // Con el peso tal cual (también la ayuda de las máquinas asistidas), para rellenar las series.
  let newest: { start: number; sets: SetEntry[] } | undefined
  for (const s of sessions) {
    const found = s.exercises.filter((e) => e.exerciseId === exerciseId && !e.deload)
    const sets = found.flatMap((e) => e.sets.filter((x) => x.done && !x.warmup))
    if (!sets.length) continue
    newest ??= { start: s.start, sets }
    if (!repsMax) break
    if (newest.start - s.start > 60 * 864e5) break
    if (found.some((e) => e.repsMax === repsMax)) return sets
  }
  return newest?.sets ?? []
}

/**
 * Sugerencia de subir peso a partir de la última vez:
 * - 'reps': se llegó al máximo de repeticiones en todas las series sin ir al límite (RPE ≤ 9 o sin RPE).
 * - 'easy': todas las series tenían RPE y ninguna pasó de 7, aunque no se llegara al máximo.
 * Los drop sets no cuentan y las series al fallo cuentan como RPE 10.
 */
export function progressionHint(sets: SetEntry[], repsMax: number): 'reps' | 'easy' | null {
  // Los drop sets se hacen con menos peso a propósito; no cuentan.
  const last = sets.filter((s) => s.kind !== 'drop')
  if (!last.length || !last.every((s) => s.weight > 0)) return null
  // Una serie al fallo es RPE 10 aunque no se apuntara.
  const rpes = last.map((s) => (s.kind === 'failure' ? 10 : s.rpe)).filter((r): r is number => r !== undefined)
  const hardest = rpes.length ? Math.max(...rpes) : undefined
  if (repsMax > 0 && last.every((s) => s.reps >= repsMax) && (hardest === undefined || hardest <= 9)) return 'reps'
  if (rpes.length === last.length && hardest !== undefined && hardest <= 7) return 'easy'
  return null
}

export interface PeriodStats {
  sessions: number
  volume: number
  sets: number
  /** Milisegundos entrenados. */
  time: number
  /** Récords batidos en el periodo. */
  records: number
}

/** Cifras de las sesiones que empiezan entre `from` y `to` (récords frente a todo lo anterior). */
export function periodStats(sessions: Session[], from: number, to: number): PeriodStats {
  const inside = sessions.filter((s) => s.start >= from && s.start < to)
  return {
    sessions: inside.length,
    volume: inside.reduce((t, s) => t + sessionVolume(s), 0),
    sets: inside.reduce((t, s) => t + sessionSets(s), 0),
    time: inside.reduce((t, s) => t + sessionDuration(s), 0),
    records: recordsBeatenIn(sessions, inside),
  }
}

/**
 * Récords batidos en `inside` frente a todo lo anterior, igual que sumar newRecords de cada una pero en una sola
 * pasada por fecha: newRecords recalcula los récords de todo el historial por sesión (O(n²) con años de entrenos).
 */
function recordsBeatenIn(sessions: Session[], inside: Session[]): number {
  if (!inside.length) return 0
  const chosen = new Set(inside)
  const best = new Map<string, number>()
  let total = 0
  const sorted = [...sessions].sort((a, b) => a.start - b.start)
  for (let i = 0; i < sorted.length;) {
    // Las que empiezan a la vez no cuentan entre sí (newRecords solo mira las anteriores).
    let j = i
    while (j < sorted.length && sorted[j].start === sorted[i].start) j++
    const own = sorted.slice(i, j).map((x) => records([x]))
    sorted.slice(i, j).forEach((x, k) => {
      if (!chosen.has(x)) return
      total += own[k].filter((r) => { const prev = best.get(r.exerciseId); return prev !== undefined && r.e1rm > prev + 0.01 }).length
    })
    for (const list of own) for (const r of list) if (r.e1rm > (best.get(r.exerciseId) ?? 0)) best.set(r.exerciseId, r.e1rm)
    i = j
  }
  return total
}

/**
 * Este mes hasta hoy y el mismo tramo del mes anterior (del día 1 al mismo día), para comparar
 * sin que el mes en curso salga siempre perdiendo.
 */
export function monthToDate(sessions: Session[], now = new Date()): { current: PeriodStats; previous: PeriodStats } {
  const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime()
  const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const daysInPrev = new Date(now.getFullYear(), now.getMonth(), 0).getDate()
  // Si el mes anterior es más corto (el 31 de marzo frente a febrero), a esta altura es el mes entero: antes se cortaba el 28 a la hora de ahora.
  const prevEnd = now.getDate() > daysInPrev ? start - 1 : new Date(prevStart.getFullYear(), prevStart.getMonth(), now.getDate(), now.getHours(), now.getMinutes(), now.getSeconds()).getTime()
  return { current: periodStats(sessions, start, now.getTime() + 1), previous: periodStats(sessions, prevStart.getTime(), prevEnd + 1) }
}

/** Sesiones seguidas sin superar la mejor marca a partir de las que se avisa de estancamiento. */
export const STALL_SESSIONS = 3

export interface Stall {
  exerciseId: string
  name: string
  /** Mejor 1RM estimado de antes (kg), el que no se ha superado. */
  best: number
  /** Fecha de la última sesión del ejercicio. */
  last: number
}

/**
 * Ejercicio estancado: en sus últimas `STALL_SESSIONS` sesiones (sin contar descargas) no se ha
 * superado el mejor 1RM estimado de las anteriores. Tras una sesión de descarga la cuenta empieza de
 * nuevo. `sessions` son las terminadas, en cualquier orden. Si la app bajó el peso, ese remedio se prueba tres
 * sesiones más y el progreso se mide desde la bajada: comparando con la marca de antes salía «estancado» a quien
 * estaba remontando.
 */
export function stall(exerciseId: string, sessions: Session[]): Stall | undefined {
  const points: { e1rm: number; weight: number; deload: boolean; down: boolean; date: number; name: string }[] = []
  for (const s of [...sessions].sort((a, b) => a.start - b.start)) {
    const exercises = s.exercises.filter((e) => e.exerciseId === exerciseId)
    const all = exercises.flatMap(loadSets).filter((x) => x.kind !== 'drop' && x.weight > 0 && x.reps > 0)
    // El máximo estimado de más de 15 repeticiones es poco fiable: si hay series más cortas, solo cuentan esas.
    const sets = all.some((x) => x.reps <= 15) ? all.filter((x) => x.reps <= 15) : all
    if (!sets.length) continue
    points.push({ e1rm: Math.max(...sets.map((x) => e1rm(x.weight, x.reps))), weight: Math.max(...sets.map((x) => x.weight)), deload: exercises.some((e) => e.deload), down: exercises.some((e) => e.auto?.kind === 'down'), date: s.start, name: exercises[0].name })
  }
  const lastDeload = points.findLastIndex((p) => p.deload)
  const down = points.findLastIndex((p) => p.down)
  const normal = points.map((p, i) => ({ ...p, i })).filter((p) => !p.deload && p.i >= down)
  if (normal.length <= STALL_SESSIONS) {
    // Bajar, volver y bajar otra vez: cada bajada reiniciaba la cuenta y nunca avisaba. Con dos bajadas separadas
    // y sin superar desde la primera lo de antes, también está atascado.
    const downs = points.flatMap((p, i) => (p.down && !points[i - 1]?.down ? [i] : []))
    const from = downs.at(-2)
    if (from === undefined || lastDeload > from) return undefined
    const best = Math.max(...points.slice(0, from).filter((p) => !p.deload).map((p) => p.e1rm))
    const since = points.slice(from).filter((p) => !p.deload)
    if (since.length < STALL_SESSIONS || !Number.isFinite(best) || since.some((p) => p.e1rm > best + 0.01)) return undefined
    const end = points[points.length - 1]
    return { exerciseId, name: end.name, best, last: end.date }
  }
  const recent = normal.slice(-STALL_SESSIONS)
  if (lastDeload > recent[0].i) return undefined
  const top = Math.max(...recent.map((p) => p.e1rm))
  let before = Math.max(...normal.slice(0, -STALL_SESSIONS).map((p) => p.e1rm))
  if (top > before + 0.01) {
    // De vuelta al peso de antes de la bajada y sin pasar de aquella marca: sigue atascado.
    const old = points.slice(0, Math.max(0, down)).filter((p) => !p.deload)
    if (!old.length || recent.some((p) => p.weight < old[old.length - 1].weight)) return undefined
    before = Math.max(...old.map((p) => p.e1rm))
    if (top > before + 0.01) return undefined
  }
  const last = points[points.length - 1]
  return { exerciseId, name: last.name, best: before, last: last.date }
}

/** Ejercicios estancados entre los hechos desde `since`, del más reciente al más antiguo. */
export function stalls(sessions: Session[], since: number): Stall[] {
  const ids = new Set(sessions.filter((s) => s.start >= since).flatMap((s) => s.exercises.map((e) => e.exerciseId)))
  return [...ids].map((id) => stall(id, sessions)).filter((x): x is Stall => x !== undefined).sort((a, b) => b.last - a.last)
}

export interface MuscleRecovery {
  muscle: string
  /** Cuándo terminó el último entrenamiento que lo trabajó. */
  lastAt: number
  /** Series efectivas de ese entrenamiento (1 si es el principal, 0,5 si es secundario). */
  sets: number
  /** Horas estimadas de recuperación para ese volumen. */
  hoursNeeded: number
  /** 0 = recién entrenado, 1 = recuperado. */
  ready: number
}

/** Horas de recuperación orientativas según el volumen: 48 h con poco, hasta 96 h con mucho. */
export const recoveryHours = (sets: number) => Math.min(96, Math.max(48, 36 + 4 * sets))

/**
 * Estado de recuperación de cada músculo según el último entrenamiento que lo trabajó (con al menos
 * una serie efectiva). Es una estimación sencilla y orientativa: no conoce el sueño, la dieta ni la
 * intensidad real.
 */
export function muscleRecovery(sessions: Session[], secondaryOf: (exerciseId: string) => string[], now = Date.now()): MuscleRecovery[] {
  const result = new Map<string, MuscleRecovery>()
  for (const s of [...sessions].sort((a, b) => b.start - a.start)) {
    const load: Record<string, number> = {}
    for (const e of s.exercises) {
      const sets = setCount(e)
      if (!sets) continue
      load[e.muscle] = (load[e.muscle] ?? 0) + sets
      for (const m of secondaryOf(e.exerciseId)) if (m !== e.muscle) load[m] = (load[m] ?? 0) + sets / 2
    }
    const at = s.end ?? s.start
    for (const [muscle, sets] of Object.entries(load)) {
      if (sets < 1 || result.has(muscle) || muscle === 'cardio' || !muscle) continue
      const hoursNeeded = recoveryHours(sets)
      result.set(muscle, { muscle, lastAt: at, sets, hoursNeeded, ready: Math.min(1, Math.max(0, (now - at) / 3600000 / hoursNeeded)) })
    }
  }
  return [...result.values()]
}

// MARK: Uso de cada ejercicio

export interface ExerciseUsage {
  /** Inicio de la última sesión en que se hizo. */
  last: number
  /** Sesiones en que aparece. */
  count: number
  /** Mejor serie de esa última vez (la más pesada; a igual peso, la de más repeticiones). */
  top: SetEntry
  exercise: SessionExercise
  session: string
}

/** Qué ejercicios has hecho, cuántas veces y tu mejor serie de la última vez. Sesiones de más nueva a más vieja. */
export function exerciseUsage(sessions: Session[]): Map<string, ExerciseUsage> {
  const usage = new Map<string, ExerciseUsage>()
  for (const s of sessions) {
    for (const e of s.exercises) {
      const sets = workingSets(e)
      if (!sets.length) continue
      const known = usage.get(e.exerciseId)
      if (!known) usage.set(e.exerciseId, { last: s.start, count: 1, top: bestSet(sets), exercise: e, session: s.id })
      else if (known.session !== s.id) {
        known.count++
        if (s.start > known.last) Object.assign(known, { last: s.start, top: bestSet(sets), exercise: e, session: s.id })
      }
    }
  }
  return usage
}

const bestSet = (sets: SetEntry[]) =>
  sets.reduce((a, b) => (b.weight > a.weight || (b.weight === a.weight && (b.reps > a.reps || (b.duration ?? 0) > (a.duration ?? 0))) ? b : a), sets[0])

// MARK: Frente a la última vez

export interface ExerciseChange {
  exerciseId: string
  name: string
  /** Mejor serie: subida o bajada de peso (kg) o, con el mismo peso, de repeticiones; en las de tiempo, segundos. */
  kind: 'weight' | 'reps' | 'time' | 'same'
  delta: number
  /** El peso es la ayuda de una máquina asistida: bajar es mejorar. */
  assist?: boolean
  /** La bajada de peso la propuso la app: no se pinta como si hubieras empeorado. */
  planned?: boolean
}

export interface Comparison {
  previous: Session
  /** Diferencia de duración (ms) y de peso movido (kg): positiva si hoy fue más. */
  duration: number
  volume: number
  exercises: ExerciseChange[]
}

/** Mejor serie de un ejercicio en una sesión (la de más 1RM estimado; en las de tiempo, la más larga). */
function topSet(s: Session, exerciseId: string): SetEntry | undefined {
  const exs = s.exercises.filter((e) => e.exerciseId === exerciseId)
  // En asistidas, workingSets pone el peso a 0 (la ayuda no es carga); aquí sí hace falta la ayuda apuntada para
  // ver que se pasó de 40 a 30 kg, y la mejor serie es la de menos ayuda.
  if (exs.some((e) => e.assisted)) {
    const sets = exs.flatMap((e) => e.sets.filter((x) => x.done && !x.warmup && x.kind !== 'drop'))
    if (!sets.length) return undefined
    return sets.reduce((a, b) => (b.weight < a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a))
  }
  const sets = exs.flatMap(workingSets).filter((x) => x.kind !== 'drop')
  if (!sets.length) return undefined
  const score = (x: SetEntry) => (x.weight > 0 ? e1rm(x.weight, x.reps) * 1000 : 0) + (x.duration ?? 0) + x.reps / 1000
  return sets.reduce((a, b) => (score(b) > score(a) ? b : a))
}

/** Nombres que pone la app a un entreno libre, en los cuatro idiomas (se guarda el del idioma de ese momento): no dicen qué se hizo. */
export const DEFAULT_SESSION_NAMES = new Set(['Entrenamiento libre', 'Free workout', 'Entraînement libre', 'Treino livre'])

/** Los ejercicios distintos de un entreno, ordenados: lo que dice si dos entrenos libres son el mismo. */
export const exerciseKey = (s: Session) => [...new Set(s.exercises.map((e) => e.exerciseId))].sort().join('|')

/**
 * El entrenamiento frente al anterior de la misma rutina (o, si no es de rutina, con el mismo nombre):
 * duración, peso movido y la mejor serie de cada ejercicio que se hizo las dos veces. Con el nombre por defecto
 * («Entrenamiento libre», que comparten entrenos sin relación) también tienen que coincidir los ejercicios.
 */
export function compareWithLast(session: Session, history: Session[]): Comparison | undefined {
  const same = (s: Session) => (session.routineId ? s.routineId === session.routineId
    : !s.routineId && s.name === session.name && (!DEFAULT_SESSION_NAMES.has(s.name) || exerciseKey(s) === exerciseKey(session)))
  const previous = history.filter((s) => s.id !== session.id && s.end !== undefined && s.start < session.start && same(s)).sort((a, b) => b.start - a.start)[0]
  if (!previous) return undefined
  const exercises: ExerciseChange[] = []
  for (const e of session.exercises) {
    if (exercises.some((x) => x.exerciseId === e.exerciseId)) continue
    const now = topSet(session, e.exerciseId)
    const before = topSet(previous, e.exerciseId)
    if (!now || !before) continue
    const change: ExerciseChange = // Menos de medio kilo es solo el redondeo entre unidades (40 kg → 87,5 lb), no una bajada.
      Math.abs(now.weight - before.weight) >= 0.5 ? { exerciseId: e.exerciseId, name: e.name, kind: 'weight', delta: now.weight - before.weight, ...(e.assisted ? { assist: true } : {}), ...(e.auto?.kind === 'down' && now.weight < before.weight ? { planned: true } : {}) }
      : now.reps !== before.reps && (now.reps || before.reps) ? { exerciseId: e.exerciseId, name: e.name, kind: 'reps', delta: now.reps - before.reps }
        : (now.duration ?? 0) !== (before.duration ?? 0) ? { exerciseId: e.exerciseId, name: e.name, kind: 'time', delta: (now.duration ?? 0) - (before.duration ?? 0) }
          : { exerciseId: e.exerciseId, name: e.name, kind: 'same', delta: 0 }
    exercises.push(change)
  }
  return {
    previous,
    duration: sessionDuration(session) - sessionDuration(previous),
    volume: sessionVolume(session) - sessionVolume(previous),
    exercises,
  }
}

/** Cifra del resumen en lugar de «0 kg movidos»: en un entreno de cardio o por tiempo, los km o el rato trabajado. */
export function cardioStat(session: Session): { value: string; label: string } | undefined {
  if (sessionVolume(session) > 0) return undefined
  const sets = session.exercises.flatMap(workingSets)
  const km = sets.reduce((n, x) => n + (x.distance ?? 0), 0)
  if (km > 0) return { value: `${Math.round(km * 100) / 100} km`.replace('.', t(',', '.')), label: t('Distancia', 'Distance') }
  const seconds = sets.reduce((n, x) => n + (x.duration ?? 0), 0)
  // Con el peso del cuerpo no hay kilos que contar: cuántos ejercicios se han hecho.
  if (seconds <= 0) return sets.length ? { value: String(session.exercises.filter((e) => workingSets(e).length).length), label: t('Ejercicios', 'Exercises') } : undefined
  const m = Math.floor(seconds / 60), rest = seconds % 60
  return { value: `${m}:${String(rest).padStart(2, '0')}`, label: t('Tiempo en series', 'Time in sets') }
}
