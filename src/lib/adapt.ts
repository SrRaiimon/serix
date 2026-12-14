import { uid } from './format'
import { MAIN_GROUPS } from './labels'
import { setUnits } from './stats'
import type { Routine, Session, SessionExercise, SetEntry } from './store'
import { exerciseSeconds } from './tracking'

// Ajustes antes de empezar: acortar el entreno de hoy si hay poco tiempo y, según cómo te recuperaste de la
// última vez, hacer una serie más o menos de un grupo muscular.

const DAY = 86400000

const isWork = (s: SetEntry) => !s.warmup && s.kind !== 'drop'
const units = (e: SessionExercise) => setUnits(e.sets.filter(isWork)).length

/** Minutos que llevará, con la misma cuenta que las rutinas. */
export function minutesOf(list: SessionExercise[]): number {
  return Math.round(list.reduce((n, e) => n + exerciseSeconds({ sets: units(e), rest: e.rest, tracking: e.tracking, targetSeconds: e.targetSeconds }), 0) / 60)
}

/** Quita la última serie de trabajo pendiente (por lados, la pareja) con sus drop sets. */
function removeSet(e: SessionExercise): boolean {
  const at = e.sets.findLastIndex((s) => isWork(s) && !s.done)
  if (at < 0) return false
  const gone = e.sets[at]
  const pair = gone.side === 'R' ? e.sets.findLastIndex((s, i) => i < at && isWork(s) && !s.done && s.side === 'L') : -1
  let end = at + 1
  while (end < e.sets.length && e.sets[end].kind === 'drop' && !e.sets[end].done) end++
  e.sets.splice(at, end - at)
  if (pair >= 0) e.sets.splice(pair, 1)
  return true
}

/** Añade una serie de trabajo pendiente copiando la última (por lados, la pareja). */
function addSet(e: SessionExercise, id: () => string): void {
  const last = e.sets.filter(isWork).at(-1)
  if (!last) return
  const copy = (s: SetEntry): SetEntry => ({ ...s, id: id(), done: false, doneAt: undefined, rpe: undefined, note: undefined, kind: undefined })
  const left = last.side === 'R' ? e.sets.filter((s) => isWork(s) && s.side === 'L').at(-1) : undefined
  e.sets.push(...(left ? [copy(left), copy(last)] : [copy(last)]))
}

/**
 * Recorta hasta que quepa en `minutes`: primero se igualan las series (quita del que más tiene; a igualdad, del
 * último) sin bajar de 2 (el primero, el básico del día, de 3); luego se acortan los descansos y, si no basta, sale algún ejercicio entero, antes uno de
 * un músculo que ya trabaja otro (quedan al menos 3). Si al quitarlo sobra tiempo, vuelven series. La rutina no se toca. Devuelve los nombres que han salido.
 */
export function trimToTime(list: SessionExercise[], minutes: number): string[] {
  const removed: string[] = []
  const untouched = (e: SessionExercise) => !e.sets.some((s) => s.done)
  const before = new Map(list.map((e) => [e, units(e)]))
  const first = list[0]
  let basic = 3
  let rushed = false
  while (minutesOf(list) > minutes) {
    const spare = list.filter((e) => units(e) > (e === first ? basic : 2))
    const most = Math.max(...spare.map(units))
    if (spare.length && removeSet(spare.findLast((e) => units(e) === most)!)) continue
    // Antes de dejar ejercicios fuera, descansos más cortos (75 s; 2 min en el básico).
    if (!rushed) {
      rushed = true
      for (const e of list) {
        const cap = e === first ? 120 : 75
        if (e.rest > cap) { e.fullRest ??= e.rest; e.rest = cap }
      }
      continue
    }
    const twice = (e: SessionExercise) => list.some((x) => x !== e && groupOf(x.muscle) === groupOf(e.muscle))
    let at = list.length > 3 ? list.findLastIndex((e, i) => i > 0 && untouched(e) && twice(e)) : -1
    if (at < 0 && list.length > 3) at = list.findLastIndex((e, i) => i > 0 && untouched(e))
    if (at < 0) {
      if (basic === 2) break
      basic = 2
      continue
    }
    removed.push(...list.splice(at, 1).map((e) => e.name))
  }
  // Un ejercicio entero libera más de lo que faltaba: se devuelven series mientras quepan.
  for (let changed = true; changed;) {
    changed = false
    for (const e of list) {
      if (units(e) >= before.get(e)!) continue
      const sets = [...e.sets]
      addSet(e, uid)
      if (minutesOf(list) > minutes) e.sets = sets
      else changed = true
    }
  }
  return removed
}

export type Recovery = 'easy' | 'ok' | 'hard'

const groupOf = (muscle: string) => MAIN_GROUPS.findIndex(([, muscles]) => muscles.includes(muscle))
/** Los que tienen las series fijadas por su método (5/3/1, porcentajes) o van de descarga no se tocan. */
const adjustable = (e: SessionExercise) => !e.deload && !e.auto?.kind.startsWith('wave') && e.auto?.kind !== 'percent' && units(e) > 0

/**
 * Grupo sobre el que preguntar hoy: se entrenó en los últimos 10 días. Una sola pregunta por semana: encadenadas
 * cansaban y cambiaban media rutina de golpe.
 */
export function recoveryGroup(session: Session, history: Session[], now = session.start): number | undefined {
  if (!session.routineId || session.exercises.some((e) => e.deload)) return undefined
  const before = history.filter((s) => s.id !== session.id && s.end !== undefined && s.start < now)
  if ([...before, session].some((s) => s.start >= now - 6 * DAY && s.recovery)) return undefined
  const groups = [...new Set(session.exercises.filter(adjustable).map((e) => groupOf(e.muscle)))].filter((g) => g >= 0)
  // Primero el que hace más que no se pregunta: salía casi siempre el primero del día (pecho).
  const asked = (g: number) => Math.max(0, ...before.filter((s) => s.recovery?.[g] !== undefined).map((s) => s.start))
  // La última vez que se trabajó el grupo, con 48 h al menos de por medio: «¿cómo te recuperaste?» no tiene sentido a las pocas horas
  // (y un «me costó» de una recuperación a medias quitaba una serie sin motivo).
  const lastWorked = (g: number) => Math.max(0, ...before.filter((s) => s.exercises.some((e) => groupOf(e.muscle) === g && e.sets.some((x) => x.done && isWork(x)))).map((s) => s.start))
  return groups.sort((a, b) => asked(a) - asked(b)).find((g) => { const at = lastWorked(g); return at >= now - 10 * DAY && at <= now - 2 * DAY })
}

export interface RecoveryLimits {
  /** Series como mucho en un ejercicio (menos para quien empieza). */
  perExercise: number
  /** El grupo ya llega a su máximo semanal: no se añaden más. */
  full: boolean
  /** El grupo ya está en su mínimo semanal: no se quitan. */
  low?: boolean
}

/**
 * Apunta la respuesta y, si pide cambio, suma o quita una serie hoy; a la rutina pasa al terminar el entreno
 * (finishRecovery). «De sobra» nunca quita ni pasa de los topes, y solo suma si la última vez salieron las
 * repeticiones. Devuelve el ejercicio cambiado y cómo queda.
 */
export function applyRecovery(session: Session, routine: Routine | undefined, group: number, answer: Recovery, id: () => string,
  limits: RecoveryLimits, history: Session[] = []): { name: string; sets: number } | undefined {
  session.recovery = { ...session.recovery, [group]: answer }
  if (answer === 'ok' || (answer === 'easy' && limits.full) || (answer === 'hard' && limits.low)) return undefined
  const more = answer === 'easy'
  const planned = (e: SessionExercise) => routine?.exercises.find((x) => x.exerciseId === e.exerciseId)
  const made = (e: SessionExercise) => {
    const last = history.filter((s) => s.id !== session.id && s.end !== undefined).sort((a, b) => b.start - a.start)
      .flatMap((s) => s.exercises).find((x) => x.exerciseId === e.exerciseId)
    return !last || last.sets.filter((x) => x.done && isWork(x)).every((x) => x.reps >= e.repsMin)
  }
  const own = session.exercises.filter((e) => {
    if (!adjustable(e) || groupOf(e.muscle) !== group) return false
    const sets = planned(e)?.sets ?? units(e)
    return more ? Math.max(sets, units(e)) < limits.perExercise && made(e) : sets > 2 && units(e) > 1
  })
  // La serie de más, al que menos tiene; la de menos, al que más.
  const e = own.sort((a, b) => (more ? units(a) - units(b) : units(b) - units(a)))[0]
  if (!e) return undefined
  if (more) addSet(e, id)
  else if (!removeSet(e)) return undefined
  const p = planned(e)
  if (p && p.progression !== 'wave531' && p.progression !== 'percent') session.recoveryPlan = { exerciseId: e.exerciseId, delta: more ? 1 : -1 }
  return { name: e.name, sets: units(e) }
}

/** Al terminar: la serie de más o de menos pasa a la rutina. */
export function finishRecovery(session: Session, routine: Routine | undefined): void {
  const change = session.recoveryPlan
  const e = change && routine?.exercises.find((x) => x.exerciseId === change.exerciseId)
  if (!e) return
  // La de más, solo si se ha hecho: con «poco tiempo» o sin llegar a ella, la rutina subía una serie que no existió.
  const done = session.exercises.filter((x) => x.exerciseId === e.exerciseId)
    .reduce((n, x) => n + setUnits(x.sets.filter((s) => s.done && isWork(s))).length, 0)
  if (change.delta > 0 && done <= e.sets) return
  e.sets = Math.max(1, e.sets + change.delta)
}
