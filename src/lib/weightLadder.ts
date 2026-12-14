import { getData } from './store'
import { fromKg, increment, toKg, type Unit } from './format'
import { isIsolation } from './isolation'
import type { Session } from './store'

// Escalera de pesos: el único sitio que sabe qué peso existe justo por encima o por debajo de otro. Antes cada pantalla y
// cada regla (progresión, descarga, molestia, cansancio, RPE, asistidas) redondeaba a su manera y salían pesos que no hay
// en ningún gimnasio (mancuernas de 22,5, kettlebells de 50,5, la barra por debajo de su peso…).
//
// Se pregunta en esfuerzo («más duro», «más fácil») o en números (los botones − y +). En una máquina asistida el peso es la
// ayuda, así que «más fácil» es más ayuda; eso lo resuelve la escalera, no quien pregunta.
//
// Reglas:
// - Mancuernas en kg: hasta 10 kg de 1 en 1; desde ahí la serie de 2 o de 2,5 kg (la dicen los pesos que ya usaste y el de
//   ahora). En libras, de 5 en 5.
// - Kettlebells: las que hay en casi todos los gimnasios (lista abajo); más pesadas, de 4 en 4 kg o de 10 en 10 lb.
// - Barra, EZ y lastre: el paso de Ajustes (2,5 kg / 5 lb por defecto). Poleas y máquinas, igual pero nunca menos de
//   2,5 kg / 5 lb (las columnas de peso no van de 0,5 en 0,5 aunque tengas discos pequeños). Los básicos de pierna con
//   barra suben el doble. Un básico con barra nunca baja del peso de tu barra (redondeado a un peso que exista).

/** Lo que la escalera necesita saber del ejercicio y de lo que tienes. Se arma con `loadOf`. */
export interface LoadInfo {
  exerciseId: string
  unit: Unit
  /** Material del catálogo («dumbbell», «kettlebell», «barbell»…). Si falta, el apuntado al cargar el catálogo. */
  equipment?: string
  /** Músculo principal (los básicos de pierna suben el doble). */
  muscle?: string
  /** Pesos de trabajo ya usados en el ejercicio: dicen qué serie de mancuernas tienes. */
  used?: number[]
  /** Máquina asistida: el peso es la ayuda. */
  assisted?: boolean
  /** Peso de tu barra (Ajustes), en kg: un básico con barra no baja de ahí. 20 kg / 45 lb si no lo has elegido. */
  barKg?: number
}

/**
 * Lo que la escalera necesita de un ejercicio, siempre igual: el juego de mancuernas sale de tu historial (series de trabajo,
 * sin calentamientos, drop sets ni descargas) y de lo apuntado hoy. Antes cada pantalla lo deducía a su manera y la lista y el
 * modo foco proponían pesos distintos.
 */
/** La unidad de este ejercicio: la suya (máquina marcada en libras, o al revés) o la de la app. */
export const unitFor = (modes: Record<string, { unit?: Unit }> | undefined, exerciseId: string, fallback: Unit): Unit => modes?.[exerciseId]?.unit ?? fallback

/** Un peso redondo en esa unidad: al apuntar en la otra, 40 kg no son 88,18 lb en ninguna máquina. */
export function roundTo(kg: number, unit: Unit): number {
  // Lo que ya es un número limpio en esa unidad (una kettlebell de 53 lb, 11 kg) se queda como está.
  const value = fromKg(kg, unit)
  if (Math.abs(value * 4 - Math.round(value * 4)) < 0.02) return kg
  // Y lo que ya está apuntado con un decimal en esa unidad (88,2 lb): es lo que se escribió, y las demás pantallas lo enseñan así;
  // redondearlo a discos daba 87,5 en el detalle de la rutina y 88,2 en Récords.
  if (Math.abs(value * 10 - Math.round(value * 10)) < 0.01) return kg
  const step = unit === 'lb' ? 2.5 : 1.25
  return toKg(Math.round(fromKg(kg, unit) / step) * step, unit)
}

/** La unidad en la que se apunta ese ejercicio (la suya o la de la app). */
export const exerciseUnit = (exerciseId: string, fallback: Unit): Unit => unitFor(getData().settings.exerciseModes, exerciseId, fallback)

export function loadOf(
  e: { exerciseId: string; muscle?: string; assisted?: boolean; sets?: { weight: number; warmup?: boolean; kind?: string }[] },
  unit: Unit, barKg: number | undefined, history: Session[] = [],
): LoadInfo {
  const today = (e.sets ?? []).filter((s) => !s.warmup && s.kind !== 'drop' && s.weight > 0).map((s) => s.weight)
  return { exerciseId: e.exerciseId, muscle: e.muscle, unit, assisted: e.assisted, barKg, used: [...usedWeights(e.exerciseId, history), ...today] }
}

/** Pesos de trabajo ya usados en el ejercicio (sin calentamiento, drop sets ni descargas: no dicen qué juego de mancuernas tienes). */
export const usedWeights = (exerciseId: string, history: Session[]) =>
  history.flatMap((s) => s.exercises.filter((e) => e.exerciseId === exerciseId && !e.deload).flatMap((e) => e.sets.filter((x) => !x.warmup && x.kind !== 'drop').map((x) => x.weight)))

/** El siguiente peso que existe y cuesta más: más carga (el doble de paso en los básicos de pierna), o menos ayuda en una asistida. */
export function harder(weight: number, x: LoadInfo): number {
  if (x.assisted) return weight <= 0 ? weight : stepDown(weight, x)
  const up = stepUp(weight, x)
  return pointsFor(x) || !legBasic(x) || weight < barFloor(x) - 1e-9 ? up : stepUp(up, x)
}

/**
 * El peso que existe más cerca de un `pct` más fácil (0,1 = un 10 %), y siempre al menos un escalón: menos carga, o más
 * ayuda en una asistida. Si no hay uno más fácil (la barra vacía, un lastre de 2,5 kg), el mismo peso: quien pregunta lo nota
 * porque no ha bajado.
 */
export function easier(weight: number, x: LoadInfo, pct = 0.1): number {
  if (weight <= 0) return weight
  const original = weight
  weight = asLadder(weight, x)
  if (x.assisted) {
    // Más ayuda: un `pct` más, y siempre al menos un escalón (5 kg × 1,1 se quedaba en 5).
    const step = gridStep(x)
    const w = fromKg(weight, x.unit)
    return toKg(Math.max(Math.ceil((w * (1 + pct)) / step - 1e-9) * step, (Math.floor(w / step + 1e-9) + 1) * step), x.unit)
  }
  const floor = barFloor(x)
  if (weight <= floor + 1e-9) return weight
  const target = weight * (1 - pct)
  const points = pointsFor(x, weight, true)
  let lower: number
  if (points) {
    const below = points.filter((p) => p < weight - 1e-9)
    lower = below.length ? below.reduce((best, p) => (Math.abs(p - target) < Math.abs(best - target) ? p : best)) : 0
  } else {
    const step = gridStep(x)
    const rounded = toKg(Math.round(fromKg(target, x.unit) / step) * step, x.unit)
    lower = rounded < weight - 1e-9 ? rounded : stepDown(weight, x)
  }
  lower = Math.max(lower, floor)
  return lower > 0 && lower < weight - 1e-9 ? lower : original
}

/** El peso que existe más cerca de `target` (pesos calculados con un porcentaje: 5/3/1, «% de tu máximo»). */
export function nearest(target: number, x: LoadInfo): number {
  if (target <= 0) return 0
  const points = pointsFor(x, target * 1.5 + 10, false)
  const found = points
    ? points.reduce((best, p) => (Math.abs(p - target) < Math.abs(best - target) ? p : best), points[0])
    : toKg(Math.round(fromKg(target, x.unit) / gridStep(x)) * gridStep(x), x.unit)
  return Math.max(found, barFloor(x))
}

/** El peso más alto que existe sin pasar de `target` (las series de calentamiento: «el 60 %» es como mucho el 60 %). */
export function atMost(target: number, x: LoadInfo): number {
  if (target <= 0) return 0
  // `target` es un cálculo (el 75 % de 20 = 15), no un peso que tengas: no dice tu serie de mancuernas.
  const points = pointsFor(x, target, false)
  if (points) return [...points].reverse().find((p) => p <= target + 1e-9) ?? 0
  const step = gridStep(x)
  return toKg(Math.floor(fromKg(target, x.unit) / step + 1e-9) * step, x.unit)
}

/**
 * Los botones − y + de una serie: el peso que existe justo por encima o por debajo (en números, no en esfuerzo: en una
 * asistida «+» es más ayuda). Desde un peso escrito a mano que no está en la escalera (23 kg con mancuernas), al real más
 * cercano por ese lado (24 o 22). Un básico con barra nunca por debajo de tu barra, y desde 0 «+» va directo a ella.
 */
export function stepUp(weight: number, x: LoadInfo): number {
  weight = asLadder(weight, x)
  const floor = barFloor(x)
  if (weight < floor - 1e-9) return floor
  const points = pointsFor(x, weight, true)
  if (points) return points.find((p) => p > weight + 1e-9) ?? weight
  const step = gridStep(x)
  return toKg((Math.floor(fromKg(weight, x.unit) / step + 1e-9) + 1) * step, x.unit)
}
export function stepDown(weight: number, x: LoadInfo): number {
  if (weight <= 0) return 0
  weight = asLadder(weight, x)
  const floor = barFloor(x)
  if (weight <= floor + 1e-9) return weight
  const points = pointsFor(x, weight, true)
  let down: number
  if (points) down = [...points].reverse().find((p) => p < weight - 1e-9) ?? 0
  else {
    const step = gridStep(x)
    down = Math.max(0, toKg((Math.ceil(fromKg(weight, x.unit) / step - 1e-9) - 1) * step, x.unit))
  }
  return Math.max(floor, down)
}

/** Material del ejercicio apuntado al cargar el catálogo (App). Solo lo lee la escalera. */
const equipmentById = new Map<string, string>()
/** Sustituye lo apuntado (no lo suma): así cada test empieza limpio y no depende del orden. */
export function rememberEquipment(list: { id: string; equipment: string }[]) {
  equipmentById.clear()
  for (const e of list) equipmentById.set(e.id, e.equipment)
}
/** Material del ejercicio; sin catálogo apuntado, por el nombre (Dumbbell_… son con mancuerna). */
export const equipmentOf = (exerciseId: string) => equipmentById.get(exerciseId) ?? (/dumbbell/i.test(exerciseId) ? 'dumbbell' : undefined)

/** La serie de mancuernas desde 10 kg (de 2 o de 2,5 kg) que dicen los pesos usados. */
export const dumbbellSeries = (used: number[]): 2 | 2.5 => (used.some((w) => w >= 10 && only25(w)) ? 2.5 : 2)

// MARK: Por dentro

// «spine»: el peso muerto convencional (en el catálogo, su músculo es la zona lumbar).
const LOWER = new Set(['quads', 'hamstrings', 'glutes', 'adductors', 'abductors', 'calves', 'spine'])
/** Pierna con mancuerna, kettlebell o a una pierna (goblet, zancadas, búlgaras…): sube como el tren superior. */
const LIGHT_LEG = /dumbbell|kettlebell|goblet|lunge|split|step|single|one[-_]leg|pistol/i
/** Kettlebells que hay en casi todos los gimnasios (kg y lb). */
const KETTLEBELLS: Record<Unit, number[]> = {
  kg: [2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 36, 40, 48],
  lb: [9, 13, 18, 26, 35, 44, 53, 62, 70, 80, 90, 106],
}
const KB_BEYOND: Record<Unit, number> = { kg: 4, lb: 10 }
/** Las columnas de peso de poleas y máquinas: nunca menos de 2,5 kg / 5 lb por escalón. */
const COLUMN_MIN: Record<Unit, number> = { kg: 2.5, lb: 5 }

/**
 * El peso de ahora tal como lo ve la escalera: una kettlebell en libras se lee a la libra entera (16 kg guardados antes de
 * cambiar de unidad son 35,27 lb y es la de 35).
 */
const asLadder = (w: number, x: LoadInfo) => (x.unit === 'lb' && !x.assisted && equipmentFor(x) === 'kettlebell' ? toKg(Math.round(fromKg(w, 'lb')), 'lb') : w)
const only25 = (w: number) => w % 2.5 === 0 && w % 2 !== 0
const equipmentFor = (x: LoadInfo) => x.equipment ?? equipmentOf(x.exerciseId) ?? ''
const legBasic = (x: LoadInfo) => LOWER.has(x.muscle ?? '') && !LIGHT_LEG.test(x.exerciseId) && !(x.exerciseId && isIsolation(x.exerciseId))

/** Escalón con paso fijo (en la unidad del usuario). */
function gridStep(x: LoadInfo): number {
  if (x.assisted) return increment(x.unit)
  const equipment = equipmentFor(x)
  if (equipment === 'dumbbell' && x.unit === 'lb') return 5
  if (equipment === 'cable' || equipment === 'machine') return Math.max(increment(x.unit), COLUMN_MIN[x.unit])
  return increment(x.unit)
}

/** Lo mínimo de un básico con barra: tu barra, redondeada a un peso que exista en tu unidad (20 kg son 45 lb, no 44,09). */
function barFloor(x: LoadInfo): number {
  if (x.assisted || equipmentFor(x) !== 'barbell' || !x.exerciseId || isIsolation(x.exerciseId)) return 0
  const bar = x.barKg ?? toKg(x.unit === 'kg' ? 20 : 45, x.unit)
  const step = increment(x.unit)
  return toKg(Math.round(fromKg(bar, x.unit) / step) * step, x.unit)
}

/**
 * Los pesos que existen (en kg) hasta pasar `upto`, para mancuernas en kg y kettlebells; con paso fijo, `undefined`.
 * `isLoad`: `upto` es un peso que estás usando (dice tu serie de mancuernas: 22,5 es de la de 2,5) y no un cálculo.
 */
function pointsFor(x: LoadInfo, upto = 0, isLoad = false): number[] | undefined {
  if (x.assisted) return undefined
  const equipment = equipmentFor(x)
  if (equipment === 'kettlebell') {
    const list = KETTLEBELLS[x.unit].map((k) => toKg(k, x.unit))
    const beyond = toKg(KB_BEYOND[x.unit], x.unit)
    for (let next = list[list.length - 1]; next <= upto + beyond + 1e-9; ) list.push((next += beyond))
    return list
  }
  if (equipment === 'dumbbell' && x.unit === 'kg') {
    const used = isLoad ? [...(x.used ?? []), upto] : x.used ?? []
    const list: number[] = []
    for (let p = 1; p <= upto + 3; p += dumbbellUp(p, used)) list.push(p)
    return list
  }
  return undefined
}

/** Mancuerna en kg: el escalón hacia arriba desde `w` (hasta 10 kg de 1 en 1; luego la serie de 2 o de 2,5). */
function dumbbellUp(w: number, used: number[]): number {
  if (w < 10) return w % 1 === 0 ? 1 : 2.5
  if (only25(w)) return 2.5
  if (w % 2 === 0 && w % 2.5 !== 0) return 2
  return dumbbellSeries(used)
}
