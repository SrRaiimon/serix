import type { Measurement } from './store'

// Medidas del cuerpo y sus metas. El peso tiene su meta aparte (con fecha y ritmo, lib/goals.ts).

export type MeasureKey = keyof Omit<Measurement, 'id' | 'date'>
export type BodyMeasureKey = Exclude<MeasureKey, 'weight'>

/** Valores posibles de cada medida (peso en kg, grasa en %, perímetros en cm). */
export const MEASURE_RANGE: Record<MeasureKey, [number, number]> = {
  weight: [30, 300], bodyFat: [2, 70], waist: [30, 250], chest: [40, 250], shoulders: [50, 250], arm: [10, 100],
  forearm: [10, 70], thigh: [20, 150], calf: [15, 90], neck: [15, 80], hip: [40, 250],
}

export interface MeasureGoal {
  /** Valor a conseguir (cm, o % en la grasa). */
  value: number
  /** Valor al ponerla. */
  from: number
  createdAt: number
}
export type MeasureGoals = Partial<Record<BodyMeasureKey, MeasureGoal>>

/** Cómo va la meta con el último registro de esa medida. Sirve para bajar o para subir. */
export function measureGoalStatus(goal: MeasureGoal, key: BodyMeasureKey, list: Measurement[]) {
  const points = list.filter((m) => m[key] !== undefined).sort((a, b) => a.date - b.date)
  const current = points.at(-1)?.[key]
  if (current === undefined) return undefined
  const span = goal.value - goal.from
  const done = span < 0 ? current <= goal.value : current >= goal.value
  return { current, done, left: Math.abs(goal.value - current), progress: done || !span ? 1 : Math.min(1, Math.max(0, (current - goal.from) / span)) }
}
