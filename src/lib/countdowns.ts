/**
 * Cuentas atrás de series por tiempo, una por serie y fuera de los componentes: la lista y el modo foco enseñan el mismo reloj, salir
 * del foco no la pierde y sobrevive a recargar (como el descanso).
 */
type Run = { endAt: number; total: number }
const STORE = 'serix-countdowns'
const read = (): [string, Run][] => {
  try { return Object.entries(JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, Run>).filter(([, r]) => Number.isFinite(r?.endAt) && Date.now() - r.endAt < 3600000) } catch { return [] }
}
const running = new Map<string, Run>(read())
const listeners = new Set<() => void>()
const emit = () => {
  try { localStorage.setItem(STORE, JSON.stringify(Object.fromEntries(running))) } catch { /* sin almacenamiento: solo en memoria */ }
  listeners.forEach((f) => f())
}
// Otra pestaña ha empezado o parado una cuenta: sin releerlas, una parada allí seguía aquí y marcaba la serie.
if (typeof window !== 'undefined') window.addEventListener?.('storage', (e) => {
  if (e.key !== STORE) return
  const next = new Map(read())
  for (const key of [...running.keys()]) if (!next.has(key)) running.delete(key)
  // Las que no cambian conservan su objeto: quien la enseña la compara para completarla una sola vez.
  for (const [key, r] of next) if (running.get(key)?.endAt !== r.endAt) running.set(key, r)
  listeners.forEach((f) => f())
})
export const subscribeCountdowns = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }
/** Segundos ya hechos de una cuenta atrás en marcha (`undefined` si no hay ninguna). */
export const countdownElapsed = (key: string) => {
  const r = running.get(key)
  return r ? Math.min(r.total, Math.max(1, r.total - Math.ceil((r.endAt - Date.now()) / 1000))) : undefined
}
/** Se llama al marcar la serie: una cuenta vieja no vuelve a marcarla sola al desmarcarla. */
export const stopCountdown = (key: string) => { if (running.delete(key)) emit() }
/** Cuántas cuentas atrás de cada serie hay a la vista: si hay alguna, la serie la marca ella. */
const shown = new Map<string, number>()
/** Retira las cuentas atrás cumplidas que nadie está enseñando, para marcar su serie desde fuera del entreno. */
export function takeFinishedCountdowns(now = Date.now()): [key: string, total: number][] {
  const done = [...running].filter(([key, r]) => now >= r.endAt && !shown.get(key))
  if (done.length) {
    for (const [key] of done) running.delete(key)
    emit()
  }
  return done.map(([key, r]) => [key, r.total])
}
export const getCountdown = (key: string) => running.get(key)
export const startCountdown = (key: string, seconds: number) => { running.set(key, { endAt: Date.now() + seconds * 1000, total: seconds }); emit() }
/** Un componente enseña la cuenta de esa serie; devuelve cómo dejar de enseñarla. */
export const showCountdown = (key: string) => {
  shown.set(key, (shown.get(key) ?? 0) + 1)
  return () => { shown.set(key, shown.get(key)! - 1) }
}

/** Serie marcada desde fuera del entreno: al volver a él se le pregunta el esfuerzo, también tras recargar. */
const RPE_STORE = 'serix-rpe-pending'
export const askRpeLater = (setId: string) => { try { localStorage.setItem(RPE_STORE, setId) } catch { /* sin almacenamiento: no se pregunta */ } }
export const peekRpeLater = () => { try { return localStorage.getItem(RPE_STORE) ?? undefined } catch { return undefined } }
export const clearRpeLater = () => { try { localStorage.removeItem(RPE_STORE) } catch { /* nada que borrar */ } }
