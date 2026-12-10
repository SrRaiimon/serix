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
 * Recorta hasta que quepa en `minutes`: primero series de los últimos ejercicios (sin bajar de 2), después los
 * últimos ejercicios enteros (quedan al menos 3) y por último series del primero. La rutina no se toca.
 */
export function trimToTime(list: SessionExercise[], minutes: number): void {
  const untouched = (e: SessionExercise) => !e.sets.some((s) => s.done)
  while (minutesOf(list) > minutes) {
    const extra = list.findLast((e, i) => i > 0 && units(e) > 2)
    if (extra && removeSet(extra)) continue
    const lastAt = list.findLastIndex(untouched)
    if (list.length > 3 && lastAt > 0) { list.splice(lastAt, 1); continue }
    const long = list.findLast((e) => units(e) > 2)
    if (long && removeSet(long)) continue
    return
  }
}

export type Recovery = 'easy' | 'ok' | 'hard'

const groupOf = (muscle: string) => MAIN_GROUPS.findIndex(([, muscles]) => muscles.includes(muscle))
/** Los que tienen las series fijadas por su método (5/3/1, porcentajes) o van de descarga no se tocan. */
const adjustable = (e: SessionExercise) => !e.deload && !e.auto?.kind.startsWith('wave') && e.auto?.kind !== 'percent' && units(e) > 0

/**
 * Grupos de hoy sobre los que preguntar: se entrenaron en los últimos 10 días y no se ha preguntado por ellos en
 * los últimos 6 (una vez por semana basta). Como mucho tres.
 */
export function recoveryGroups(session: Session, history: Session[], now = session.start): number[] {
  if (!session.routineId || session.exercises.some((e) => e.deload)) return []
  const before = history.filter((s) => s.id !== session.id && s.end !== undefined && s.start < now)
  const groups = [...new Set(session.exercises.filter(adjustable).map((e) => groupOf(e.muscle)))].filter((g) => g >= 0)
  return groups.filter((g) => {
    if ([...before, session].some((s) => s.start >= now - 6 * DAY && s.recovery?.[g])) return false
    return before.some((s) => s.start >= now - 10 * DAY && s.exercises.some((e) => groupOf(e.muscle) === g && e.sets.some((x) => x.done && isWork(x))))
  }).slice(0, 3)
}

/**
 * Apunta la respuesta y, si pide cambio, suma o quita una serie hoy y en la rutina (así vale las semanas
 * siguientes), entre 2 y 5 por ejercicio. Devuelve el ejercicio cambiado y cómo queda.
 */
export function applyRecovery(session: Session, routine: Routine | undefined, group: number, answer: Recovery, id: () => string): { name: string; sets: number } | undefined {
  session.recovery = { ...session.recovery, [group]: answer }
  if (answer === 'ok') return undefined
  const more = answer === 'easy'
  const own = session.exercises.filter((e) => adjustable(e) && groupOf(e.muscle) === group && (more ? units(e) < 5 : units(e) > 2))
  // La serie de más, al que menos tiene; la de menos, al que más.
  const e = own.sort((a, b) => (more ? units(a) - units(b) : units(b) - units(a)))[0]
  if (!e) return undefined
  if (more) addSet(e, id)
  else if (!removeSet(e)) return undefined
  const planned = routine?.exercises.find((x) => x.exerciseId === e.exerciseId)
  if (planned && planned.progression !== 'wave531' && planned.progression !== 'percent') planned.sets = Math.max(2, Math.min(5, planned.sets + (more ? 1 : -1)))
  return { name: e.name, sets: units(e) }
}
