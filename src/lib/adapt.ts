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
 * último) sin bajar de 2; después sale algún ejercicio entero, antes uno de un músculo que ya trabaja otro
 * (quedan al menos 3). La rutina no se toca. Devuelve los nombres que han salido.
 */
export function trimToTime(list: SessionExercise[], minutes: number): string[] {
  const removed: string[] = []
  const untouched = (e: SessionExercise) => !e.sets.some((s) => s.done)
  while (minutesOf(list) > minutes) {
    const most = Math.max(...list.map(units))
    if (most > 2 && removeSet(list.findLast((e) => units(e) === most)!)) continue
    if (list.length <= 3) break
    const twice = (e: SessionExercise) => list.some((x) => x !== e && groupOf(x.muscle) === groupOf(e.muscle))
    let at = list.findLastIndex((e, i) => i > 0 && untouched(e) && twice(e))
    if (at < 0) at = list.findLastIndex((e, i) => i > 0 && untouched(e))
    if (at < 0) break
    removed.push(...list.splice(at, 1).map((e) => e.name))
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
  return groups.find((g) => before.some((s) => s.start >= now - 10 * DAY && s.exercises.some((e) => groupOf(e.muscle) === g && e.sets.some((x) => x.done && isWork(x)))))
}

export interface RecoveryLimits {
  /** Series como mucho en un ejercicio (menos para quien empieza). */
  perExercise: number
  /** El grupo ya llega a su máximo semanal: no se añaden más. */
  full: boolean
}

/**
 * Apunta la respuesta y, si pide cambio, suma o quita una serie hoy; a la rutina pasa al terminar el entreno
 * (finishRecovery). «De sobra» nunca quita ni pasa de los topes, y solo suma si la última vez salieron las
 * repeticiones. Devuelve el ejercicio cambiado y cómo queda.
 */
export function applyRecovery(session: Session, routine: Routine | undefined, group: number, answer: Recovery, id: () => string,
  limits: RecoveryLimits, history: Session[] = []): { name: string; sets: number } | undefined {
  session.recovery = { ...session.recovery, [group]: answer }
  if (answer === 'ok' || (answer === 'easy' && limits.full)) return undefined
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
  if (e) e.sets = Math.max(1, e.sets + change.delta)
}
