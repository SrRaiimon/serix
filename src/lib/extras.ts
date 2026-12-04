import { addDays, startOfDay } from './format'
import { sessionScores } from './insights'
import { MAIN_GROUPS } from './labels'
import { setCount } from './stats'
import type { DiscomfortZone } from './discomfort'
import type { Session } from './store'

// Tres avisos que salen de tus propios datos: volver tras un parón, si una molestia coincidió con una
// subida de series y, si lo apuntas, cómo rindes según el ciclo menstrual.

const DAY = 86400000

/** Días sin entrenar a partir de los que se propone volver con menos peso. */
export const BREAK_DAYS = 14

export function breakDays(sessions: Session[], now = Date.now()): number | undefined {
  if (!sessions.length) return undefined
  const last = Math.max(...sessions.map((s) => s.start))
  const days = Math.round((startOfDay(now).getTime() - startOfDay(last).getTime()) / DAY)
  return days >= BREAK_DAYS ? days : undefined
}

// Grupos (índices de MAIN_GROUPS) que cargan cada zona; en cuello, tobillo u «otra» no se compara.
const ZONE_GROUPS: Partial<Record<DiscomfortZone, number[]>> = {
  shoulder: [0, 2, 4], elbow: [3, 4], wrist: [0, 3], upperBack: [1, 2], lowerBack: [1, 6, 7], hip: [5, 7], knee: [5, 6],
}

/**
 * Subida (en %) de las series de la zona en los 14 días antes de la molestia frente a los 14 anteriores.
 * Solo con una base de al menos 6 series y una subida de un 25 % o más: es una coincidencia, no una causa.
 */
export function volumeBeforeDiscomfort(sessions: Session[], zone: DiscomfortZone, at: number): number | undefined {
  const groups = ZONE_GROUPS[zone]
  if (!groups) return undefined
  const muscles = new Set(groups.flatMap((g) => MAIN_GROUPS[g][1]))
  const day = startOfDay(at)
  const middle = addDays(day, -13).getTime(), start = addDays(day, -27).getTime()
  const sets = (from: number, to: number) => sessions.filter((s) => s.start >= from && s.start < to)
    .reduce((n, s) => n + s.exercises.filter((e) => muscles.has(e.muscle)).reduce((m, e) => m + setCount(e), 0), 0)
  const before = sets(start, middle), after = sets(middle, addDays(day, 1).getTime())
  // Hace falta historial de antes: a quien acaba de empezar le salía «un 300 % más».
  if (before < 6 || !sessions.some((s) => s.start < start)) return undefined
  const rise = after / before - 1
  return rise >= 0.25 ? Math.round(rise * 100) : undefined
}

/** Fechas de inicio del periodo guardadas: días válidos, sin repetir, las últimas 60 y en orden. */
export function cleanCycle(v: unknown): number[] | undefined {
  if (!Array.isArray(v)) return undefined
  const days = v.filter((x): x is number => typeof x === 'number' && x > Date.UTC(2000, 0, 1) && x < Date.UTC(2100, 0, 1))
  const out = [...new Set(days.map((x) => startOfDay(x).getTime()))].sort((a, b) => a - b).slice(-60)
  return out.length ? out : undefined
}

/**
 * Rendimiento en los 5 primeros días del periodo frente al resto del ciclo. Solo con datos de tres ciclos y
 * ocho entrenos en cada grupo, y si la diferencia es mayor que lo que ya varían tus entrenos entre sí. Los entrenos a más de 45 días
 * del último inicio apuntado no cuentan (no se sabe en qué momento del ciclo caen).
 */
export function cycleDifference(sessions: Session[], starts: number[]): { diff: number; better: 'period' | 'rest' } | undefined {
  const period: number[] = [], other: number[] = []
  const cycles = new Set<number>()
  for (const { s, score } of sessionScores(sessions)) {
    const start = starts.filter((x) => x <= s.start).at(-1)
    if (start === undefined) continue
    const day = Math.round((startOfDay(s.start).getTime() - start) / DAY)
    if (day <= 45) { (day < 5 ? period : other).push(score); cycles.add(start) }
  }
  if (cycles.size < 3 || period.length < 8 || other.length < 8) return undefined
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
  const diff = mean(period) / mean(other) - 1
  // Error de cada media: por debajo del doble, la diferencia puede ser casualidad.
  const error = (xs: number[]) => xs.reduce((a, b) => a + (b - mean(xs)) ** 2, 0) / (xs.length - 1) / xs.length
  const noise = 2 * Math.sqrt(error(period) + error(other))
  return Math.abs(diff) >= 0.03 && Math.abs(mean(period) - mean(other)) > noise ? { diff: Math.abs(diff), better: diff > 0 ? 'period' : 'rest' } : undefined
}
