import { nearest } from './weightLadder'
import type { Unit } from './format'

// Peso de partida para un ejercicio que nunca has hecho, a partir de tu peso, tu altura, tu nivel y tu objetivo.
// Son proporciones del peso corporal para series de unas 8-12 repeticiones de quien empieza (por mancuerna en las de mancuernas),
// deliberadamente prudentes: es mejor empezar ligero y que la progresión automática suba rápido que empezar pesado.
// Orientativo: no sabe tu técnica ni tus lesiones, y por eso se avisa y se puede cambiar.

type Goal = 'hypertrophy' | 'strength' | 'fatLoss' | 'general'
type Level = 'beginner' | 'intermediate' | 'advanced'

export interface Body {
  weightKg: number
  heightCm?: number
}

/** Más fuerza con el nivel; el objetivo mueve el peso (con pocas repeticiones, más; con muchas, menos). */
const LEVEL: Record<Level, number> = { beginner: 1, intermediate: 1.4, advanced: 1.8 }
/** En los grandes básicos (proporción de 0,25 o más) la diferencia entre quien empieza y quien lleva años es mucho mayor que en los aislamientos. */
const LEVEL_BIG: Record<Level, number> = { beginner: 1, intermediate: 2, advanced: 2.8 }
const GOAL: Record<Goal, number> = { strength: 1.1, hypertrophy: 1, general: 0.9, fatLoss: 0.85 }

/** El peso que cuenta para la fuerza: el del cuerpo, y de lo que pasa de un IMC de 25 solo una parte (la grasa no levanta). */
export function effectiveWeight(body: Body): number {
  if (!body.heightCm || body.heightCm < 120 || body.heightCm > 230) return body.weightKg
  const reference = 25 * (body.heightCm / 100) ** 2
  return body.weightKg <= reference ? body.weightKg : reference + 0.4 * (body.weightKg - reference)
}

/** Proporción del peso corporal según el ejercicio y el material, o `undefined` si no tiene sentido sugerirla. */
function ratio(id: string, equipment: string): number | undefined {
  const e = equipment
  const bar = e === 'barbell' || e === 'ez-bar'
  const dumb = e === 'dumbbell'
  const machine = e === 'machine'
  const cable = e === 'cable'
  const kettle = e === 'kettlebell'
  if (!bar && !dumb && !machine && !cable && !kettle) return undefined
  if (/deadlift|good_morning|rack_pull/i.test(id)) return bar ? 0.6 : dumb ? 0.15 : kettle ? 0.2 : 0.4
  if (/hip_thrust|glute_bridge/i.test(id)) return bar ? 0.5 : dumb ? 0.2 : 0.4
  if (/hack_squat/i.test(id)) return 0.5
  if (/leg_press/i.test(id)) return 0.8
  if (/calf/i.test(id)) return machine ? 0.5 : bar ? 0.35 : 0.2
  if (/squat/i.test(id) && !/split/i.test(id)) return bar ? 0.4 : dumb ? 0.15 : kettle ? 0.2 : 0.5
  if (/lunge|split_squat|step[-_]?up/i.test(id)) return bar ? 0.25 : 0.12
  if (/leg_curl|leg_extension/i.test(id)) return 0.2
  if (/incline|decline/i.test(id) && /press/i.test(id)) return bar ? 0.3 : dumb ? 0.12 : cable ? 0.1 : 0.25
  if (/bench_press|chest_press|floor_press|push_press/i.test(id)) return bar ? 0.35 : dumb ? 0.14 : cable ? 0.12 : 0.3
  if (/overhead|shoulder_press|military_press|arnold/i.test(id)) return bar ? 0.2 : dumb ? 0.09 : 0.2
  if (/pulldown|pull-down|pull_down|lat_/i.test(id)) return 0.4
  if (/row/i.test(id)) return bar ? 0.3 : dumb ? 0.12 : 0.3
  if (/lateral_raise|front_raise|rear_delt|reverse_fly|face_pull/i.test(id)) return dumb ? 0.03 : 0.05
  if (/fly|flye|crossover|pec_deck/i.test(id)) return dumb ? 0.05 : 0.1
  if (/curl/i.test(id)) return bar ? 0.12 : dumb ? 0.06 : 0.12
  if (/tricep|pushdown|skull|kickback|extension/i.test(id)) return bar ? 0.1 : dumb ? 0.05 : 0.12
  if (/shrug/i.test(id)) return bar ? 0.3 : dumb ? 0.12 : 0.25
  return bar ? 0.2 : dumb ? 0.07 : kettle ? 0.1 : machine ? 0.3 : 0.2
}

/**
 * Peso (kg) con el que empezar el ejercicio, en un escalón que existe de verdad (discos, mancuernas, pila).
 * `undefined` si no se puede sugerir (sin peso corporal, sin material con carga).
 */
export function suggestStartWeight(
  x: { exerciseId: string; equipment?: string; muscle?: string; unit: Unit; barKg?: number },
  body: Body | undefined, level: Level, goal: Goal,
): number | undefined {
  if (!body || !(body.weightKg >= 30 && body.weightKg <= 250) || !x.equipment) return undefined
  const r = ratio(x.exerciseId, x.equipment)
  if (r === undefined) return undefined
  // Con barra libre y en los grandes básicos de mancuerna/kettlebell la diferencia de nivel es grande; en máquinas y poleas, la normal.
  const big = x.equipment === 'barbell' || x.equipment === 'ez-bar' || (r >= 0.25 && x.equipment !== 'machine' && x.equipment !== 'cable')
  let kg = effectiveWeight(body) * r * (big ? LEVEL_BIG : LEVEL)[level] * GOAL[goal]
  // Una barra libre no baja de la barra sola (la de tus Ajustes, 20 kg por defecto).
  const bar = x.equipment === 'barbell' || x.equipment === 'ez-bar'
  if (bar) kg = Math.max(kg, x.barKg ?? 20)
  const found = nearest(kg, { exerciseId: x.exerciseId, unit: x.unit, equipment: x.equipment, muscle: x.muscle })
  return found > 0 ? found : undefined
}
