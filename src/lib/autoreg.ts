import { blockWeek, type TrainingBlock } from './block'
import { MAIN_GROUPS } from './labels'
import { easier, harder, type LoadInfo } from './weightLadder'
import { setCount, workingSets } from './stats'
import type { Session, SessionExercise } from './store'
import { countsForVolume, groupShares } from './volume'

// Ideas del panel de entrenadores (ver la conversación de la 0.0.22):
// - Volumen semanal por grupo con un rango orientativo.
// - Autorregulación: ajustar el peso de las series que faltan según el RPE de la anterior.
// - Molestias: recordar si un ejercicio molestó la última vez.

// MARK: Volumen semanal

export interface GroupVolume {
  name: [es: string, en: string]
  sets: number
}

/**
 * Semanas con las que se hace la media (hasta 4): con menos historial, las que hay. Con 7 días a secas, un lunes
 * dejaba fuera el entreno del lunes anterior y quien cumplía su plan salía «por debajo».
 */
export function volumeWeeks(sessions: Session[], now = Date.now()): number {
  // Con los días reales (no redondeando hacia arriba): a los 8 días, 8/7 semanas y no 2, que dejaban a la mitad a
  // quien cumplía su plan durante todo el primer mes.
  // Desde donde empieza el uso seguido: un parón de más de 4 semanas (o un entreno importado de hace años) no cuenta como «primero»,
  // si no, con menos de un mes de uso reciente la media salía a la cuarta parte.
  let first = now
  for (const start of sessions.map((s) => s.start).filter((x) => x <= now).sort((a, b) => b - a)) {
    if (first - start > 28 * 86400000) break
    first = Math.min(first, start)
  }
  return Math.min(4, Math.max(1, (now - first) / (7 * 86400000)))
}

/**
 * Series por semana y grupo principal, de media en las últimas semanas (volumeWeeks): 1 por serie del músculo
 * principal y 0,5 por los secundarios de cada grupo (series fraccionadas; ver groupShares).
 */
export function weeklyGroupSets(sessions: Session[], secondaryOf: (exerciseId: string) => string[], now = Date.now(), categoryOf: (exerciseId: string) => string | undefined = () => undefined): GroupVolume[] {
  const weeks = volumeWeeks(sessions, now)
  const since = now - weeks * 7 * 86400000
  const load = MAIN_GROUPS.map(() => 0)
  for (const s of sessions) {
    if (s.start < since || s.start > now) continue
    for (const e of s.exercises) {
      // Saltos y cardio no son series de fuerza (countsForVolume), como en el generador y el entrenador.
      const n = countsForVolume(e.exerciseId, categoryOf(e.exerciseId)) ? setCount(e) : 0
      if (n) groupShares(e.muscle, secondaryOf(e.exerciseId)).forEach((share, g) => { load[g] += share * n })
    }
  }
  return MAIN_GROUPS.map(([name], g) => ({ name, sets: Math.round((load[g] / weeks) * 2) / 2 }))
}

/**
 * Series por semana de gemelos (principales y secundarias a media), con la misma ventana que weeklyGroupSets. Van aparte de
 * MAIN_GROUPS: sus índices viajan en enlaces de amigos y en el generador.
 */
export function weeklyCalfSets(sessions: Session[], secondaryOf: (exerciseId: string) => string[], now = Date.now(), categoryOf: (exerciseId: string) => string | undefined = () => undefined): number {
  const weeks = volumeWeeks(sessions, now)
  const since = now - weeks * 7 * 86400000
  let load = 0
  for (const s of sessions) {
    if (s.start < since || s.start > now) continue
    for (const e of s.exercises) {
      // Saltos y cardio no son series de fuerza (countsForVolume), como en el generador y el entrenador.
      const n = countsForVolume(e.exerciseId, categoryOf(e.exerciseId)) ? setCount(e) : 0
      if (n) load += n * (e.muscle === 'calves' ? 1 : secondaryOf(e.exerciseId).includes('calves') ? 0.5 : 0)
    }
  }
  return Math.round((load / weeks) * 2) / 2
}

// MARK: Autorregulación por RPE

/** RPE previsto: el del bloque (10 − RIR) o 8 (dejar unas 2 en la recámara). */
export function targetRpe(block: TrainingBlock | undefined, now = Date.now(), beginner = false): number {
  const w = blockWeek(block, now, beginner)
  return w?.rir !== undefined ? 10 - w.rir : 8
}

export interface LoadSuggestion {
  /** Serie cuyo RPE motiva el cambio. */
  setId: string
  rpe: number
  target: number
  from: number
  to: number
  /** Series pendientes a las que se aplicaría. */
  apply: string[]
}

/**
 * Cada punto de RPE equivale más o menos a un 4 % del peso (a igualdad de repeticiones). Si la última
 * serie hecha se alejó un punto o más de lo previsto, se propone ese ajuste para las series que faltan
 * con el mismo peso: hasta −10 % si costó de más y, por prudencia, como mucho +5 % si sobró.
 */
export function loadSuggestion(e: SessionExercise, target: number, x: LoadInfo): LoadSuggestion | undefined {
  if (e.deload || e.auto?.kind === 'wave') return undefined
  const done = e.sets.filter((s) => s.done && !s.warmup && s.kind !== 'drop' && s.kind !== 'amrap' && s.weight > 0)
  const last = done[done.length - 1]
  if (!last || last.rpe === undefined) return undefined
  const diff = last.rpe - target
  if (Math.abs(diff) < 1) return undefined
  const pending = e.sets.filter((s) => !s.done && !s.warmup && s.kind !== 'drop' && Math.abs(s.weight - last.weight) < 0.01)
  if (!pending.length) return undefined
  // En una máquina asistida el peso es la ayuda: si costó de más, más ayuda (al revés que con carga).
  const pct = Math.max(-0.1, Math.min(0.05, -diff * 0.04)) * (e.assisted ? -1 : 1)
  // A un peso que existe (mancuernas de 2 kg, barra de 2,5…), como la descarga: bajar con lowerWeight, subir un escalón de progresión.
  // Si el escalón real se pasa mucho del ajuste (un 5 % de 20 kg no es +2,5), no se propone.
  let to: number
  // En esfuerzo: costó de más → más fácil; sobró → más duro (en una asistida, la escalera lo traduce a más o menos ayuda).
  const tooHard = e.assisted ? pct > 0 : pct < 0
  to = tooHard ? easier(last.weight, x, Math.abs(pct)) : harder(last.weight, x)
  if (Math.abs(to - last.weight) > last.weight * Math.min(0.15, Math.max(0.08, Math.abs(pct) * 1.75))) return undefined
  if (Math.abs(to - last.weight) < 0.01 || to <= 0) return undefined
  return { setId: last.id, rpe: last.rpe, target, from: last.weight, to, apply: pending.map((s) => s.id) }
}

// MARK: Molestias

/** Escala de 1 (apenas) a 10; desde 4 se avisa la próxima vez. */
export const PAIN_WARN = 4

/** La molestia apuntada la última vez que se hizo el ejercicio (si la hubo). */
export function lastPain(exerciseId: string, history: Session[]): { pain: number; date: number; note?: string } | undefined {
  // La más reciente por fecha, venga el historial en el orden que venga.
  let latest: { s: Session; e: Session['exercises'][number] } | undefined
  for (const s of history) {
    const e = s.exercises.find((x) => x.exerciseId === exerciseId && (workingSets(x).length || x.pain))
    if (e && (!latest || s.start > latest.s.start)) latest = { s, e }
  }
  return latest?.e.pain ? { pain: latest.e.pain, date: latest.s.start, note: latest.e.painNote } : undefined
}

