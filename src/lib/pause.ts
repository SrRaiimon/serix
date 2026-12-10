import { addDays, startOfDay, startOfWeek } from './format'

// Pausa por vacaciones, enfermedad o lesión: las semanas que toca no cuentan para la racha ni la rompen,
// y mientras dura no salen avisos de entrenar. Se quita sola al terminar un entreno.

/** `from` y `to` son el principio del primer y del último día en pausa; sin `to`, sigue abierta. */
export interface Pause {
  from: number
  to?: number
}

const MAX_PAUSES = 50

/** La pausa en marcha hoy, si la hay. */
export function activePause(pauses: Pause[] | undefined, now = Date.now()): Pause | undefined {
  const today = startOfDay(now).getTime()
  return pauses?.find((p) => p.from <= now && (p.to === undefined || p.to >= today))
}

/** Si alguna pausa toca la semana (de lunes a domingo) de `at`. */
export function pausedWeek(pauses: Pause[] | undefined, at: number): boolean {
  const monday = startOfWeek(at)
  const next = addDays(monday, 7).getTime()
  return !!pauses?.some((p) => p.from < next && (p.to === undefined || p.to >= monday.getTime()))
}

export function startPause(pauses: Pause[] | undefined, from: number, now = Date.now()): Pause[] {
  const start = startOfDay(Math.min(from, now)).getTime()
  return [...endPause(pauses, now), { from: start }].slice(-MAX_PAUSES)
}

/** Termina la pausa abierta: el último día en pausa es ayer; la que empezó hoy se borra. */
export function endPause(pauses: Pause[] | undefined, now = Date.now()): Pause[] {
  const yesterday = addDays(startOfDay(now), -1).getTime()
  return (pauses ?? []).flatMap((p) => (p.to !== undefined ? [p] : p.from > yesterday ? [] : [{ from: p.from, to: yesterday }]))
}

/** Al restaurar una copia. */
export function cleanPauses(v: unknown): Pause[] | undefined {
  if (!Array.isArray(v)) return undefined
  const date = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0 && x < 4e12
  const list = v.flatMap((p: unknown) => {
    const { from, to } = (p ?? {}) as { from?: unknown; to?: unknown }
    if (!date(from)) return []
    return [date(to) && to >= from ? { from, to } : { from }]
  }).slice(-MAX_PAUSES)
  return list.length ? list : undefined
}
