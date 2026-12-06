import { activeSession, type AppData, type Session } from './store'

/** Horas sin tocar un entreno abierto a partir de las cuales se da por olvidado. */
export const FORGOTTEN_HOURS = 12

/**
 * El entreno que de verdad se está haciendo: el abierto con actividad (inicio o última serie hecha) en las últimas
 * horas. Uno que se quedó abierto de ayer no cuenta, para que no impida recargar con una versión nueva.
 */
export function liveSession(d: AppData, now = Date.now()): Session | undefined {
  const s = activeSession(d)
  if (!s) return undefined
  const last = Math.max(s.start, ...s.exercises.flatMap((e) => e.sets.map((x) => x.doneAt ?? 0)))
  return now - last < FORGOTTEN_HOURS * 3600e3 ? s : undefined
}
