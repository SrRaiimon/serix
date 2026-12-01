import { fromKg, increment, toKg, type Unit } from './format'
import { isIsolation } from './isolation'

// Escalera de pesos: el único sitio que sabe qué peso existe justo por encima o por debajo de otro. Antes cada pantalla y
// cada regla (progresión, descarga, molestia, cansancio, RPE, asistidas) redondeaba a su manera y salían pesos que no hay
// en ningún gimnasio (mancuernas de 22,5, kettlebells de 50,5, la barra por debajo de su peso…).
//
// Se pregunta en esfuerzo, no en kilos: «más duro» y «más fácil». En una máquina asistida el peso es la ayuda, así que
// «más fácil» es más ayuda; eso lo resuelve la escalera, no quien pregunta.
//
// Reglas:
// - Mancuernas: hasta 10 kg de 1 en 1; desde ahí la serie de 2 o de 2,5 kg (la dicen los pesos que ya usaste). En libras, de 5 en 5.
// - Kettlebells: las que hay en casi todos los gimnasios (lista abajo); más pesadas, de 4 en 4 kg o de 10 en 10 lb.
// - Barra, EZ, poleas, máquinas y lastre: el paso de Ajustes (2,5 kg / 5 lb por defecto). Los básicos de pierna con barra
//   suben el doble. Un básico con barra no baja del peso de tu barra.

/** Lo que la escalera necesita saber del ejercicio y de lo que tienes. */
export interface LoadInfo {
  exerciseId: string
  unit: Unit
  /** Material del catálogo («dumbbell», «kettlebell», «barbell»…). Si falta, el apuntado al cargar el catálogo. */
  equipment?: string
  /** Músculo principal (los básicos de pierna suben el doble). */
  muscle?: string
  /** Pesos ya usados en el ejercicio: dicen qué serie de mancuernas tienes. */
  used?: number[]
  /** Máquina asistida: el peso es la ayuda. */
  assisted?: boolean
  /** Peso de tu barra (Ajustes), en kg: un básico con barra no baja de ahí. 20 kg / 45 lb si no lo has elegido. */
  barKg?: number
}

/** El siguiente peso que existe y cuesta más: más carga, o menos ayuda en una asistida. Sin uno más duro, el mismo. */
export function harder(weight: number, x: LoadInfo): number {
  if (x.assisted) {
    if (weight <= 0) return weight
    const step = increment(x.unit)
    return toKg(Math.max(0, Math.round(fromKg(weight, x.unit) / step) * step - step), x.unit)
  }
  return weight + upStep(weight, x)
}

/**
 * El peso que existe más cerca de un `pct` más fácil (0,1 = un 10 %), y siempre al menos un escalón: menos carga, o más
 * ayuda en una asistida. Si no hay uno más fácil (la barra vacía, el último disco), el mismo peso: quien pregunta lo nota
 * porque no ha bajado.
 */
export function easier(weight: number, x: LoadInfo, pct = 0.1): number {
  if (weight <= 0) return weight
  if (x.assisted) {
    const step = increment(x.unit)
    const w = fromKg(weight, x.unit)
    return toKg(Math.max(Math.ceil((w * (1 + pct)) / step - 1e-9) * step, (Math.floor(w / step + 1e-9) + 1) * step), x.unit)
  }
  const lower = downTo(weight, x, weight * (1 - pct))
  return lower > 0 && lower < weight - 1e-9 ? lower : weight
}

/**
 * El peso que existe más cerca de `target` (para pesos calculados con un porcentaje: 5/3/1, «% de tu máximo»). Sin carga, 0.
 */
export function nearest(target: number, x: LoadInfo): number {
  if (target <= 0) return 0
  const equipment = equipmentFor(x)
  if (equipment === 'dumbbell' || equipment === 'kettlebell') {
    // Se sube por la escalera desde abajo hasta pasar el objetivo y se queda con el más cercano de los dos.
    let prev = 0, w = 0
    for (let i = 0; i < 400 && w < target - 1e-9; i++) { prev = w; w = w + upStep(w > 0 ? w : 0, x) || w + 1 }
    return Math.abs(w - target) < Math.abs(prev - target) || prev === 0 ? w : prev
  }
  const step = increment(x.unit)
  return toKg(Math.round(fromKg(target, x.unit) / step) * step, x.unit)
}

/**
 * Los botones − y + de una serie: el peso que existe justo por debajo o por encima (en números, no en esfuerzo: en una
 * asistida «+» también es más ayuda). Desde un peso escrito a mano que no está en la escalera (23 kg con mancuernas), al
 * real más cercano por ese lado (24 o 22). Nunca por debajo de 0; un básico con barra, no por debajo de tu barra.
 */
export function stepUp(weight: number, x: LoadInfo): number {
  const points = ladderPoints(x, weight)
  if (points) return points.find((p) => p > weight + 1e-9) ?? weight
  const step = gridStep(x)
  return toKg((Math.floor(fromKg(weight, x.unit) / step + 1e-9) + 1) * step, x.unit)
}
export function stepDown(weight: number, x: LoadInfo): number {
  if (weight <= 0) return 0
  const points = ladderPoints(x, weight)
  let down: number
  if (points) down = [...points].reverse().find((p) => p < weight - 1e-9) ?? 0
  else {
    const step = gridStep(x)
    down = Math.max(0, toKg((Math.ceil(fromKg(weight, x.unit) / step - 1e-9) - 1) * step, x.unit))
  }
  const bar = x.barKg ?? toKg(x.unit === 'kg' ? 20 : 45, x.unit)
  return equipmentFor(x) === 'barbell' && x.exerciseId && !isIsolation(x.exerciseId) && weight > bar + 1e-9 ? Math.max(bar, down) : down
}

/** El peso más alto que existe sin pasar de `target` (las series de calentamiento: «el 60 %» es como mucho el 60 %). */
export function atMost(target: number, x: LoadInfo): number {
  if (target <= 0) return 0
  // `target` es un cálculo (el 75 % de 20 = 15), no un peso que tengas: no dice tu serie de mancuernas.
  const points = ladderPoints(x, target, false)
  if (points) return [...points].reverse().find((p) => p <= target + 1e-9) ?? 0
  const step = gridStep(x)
  return toKg(Math.floor(fromKg(target, x.unit) / step + 1e-9) * step, x.unit)
}

/** Paso de los pesos con escalera fija: mancuernas en libras de 5 en 5; lo demás, el paso de Ajustes. */
const gridStep = (x: LoadInfo) => (!x.assisted && x.unit === 'lb' && equipmentFor(x) === 'dumbbell' ? 5 : increment(x.unit))

/** Los pesos que existen (en kg) hasta pasar `weight`, para mancuernas y kettlebells; con paso fijo, `undefined`. */
function ladderPoints(x: LoadInfo, weight: number, isLoad = true): number[] | undefined {
  const equipment = equipmentFor(x)
  if (x.assisted) return undefined
  if (equipment === 'kettlebell') {
    const list = KETTLEBELLS[x.unit].map((k) => toKg(k, x.unit))
    for (let next = list[list.length - 1]; next <= weight + toKg(KB_BEYOND[x.unit], x.unit) + 1e-9; ) list.push((next += toKg(KB_BEYOND[x.unit], x.unit)))
    return list
  }
  if (equipment === 'dumbbell' && x.unit === 'kg') {
    // El peso de ahora también dice la serie (22,5 es de la de 2,5 aunque nunca la hayas usado antes), si es una carga real.
    const used = isLoad ? [...(x.used ?? []), weight] : x.used ?? []
    const list: number[] = []
    for (let p = 1; p <= weight + 3; p += dumbbellUp(p, used)) list.push(p)
    return list
  }
  return undefined
}

/** Material del ejercicio apuntado al cargar el catálogo (App). Solo lo lee la escalera y el calentamiento. */
const equipmentById = new Map<string, string>()
/** Sustituye lo apuntado (no lo suma): así cada test empieza limpio y no depende del orden. */
export function rememberEquipment(list: { id: string; equipment: string }[]) {
  equipmentById.clear()
  for (const e of list) equipmentById.set(e.id, e.equipment)
}
/** Material del ejercicio; sin catálogo apuntado, por el nombre (Dumbbell_… son con mancuerna). */
export const equipmentOf = (exerciseId: string) => equipmentById.get(exerciseId) ?? (/dumbbell/i.test(exerciseId) ? 'dumbbell' : undefined)

/** La serie de mancuernas desde 10 kg (de 2 o de 2,5 kg) que dicen los pesos ya usados. La usa también el calentamiento. */
export const dumbbellSeries = (used: number[]): 2 | 2.5 => (used.some((w) => w >= 10 && only25(w)) ? 2.5 : 2)

// MARK: Por dentro

// «spine»: el peso muerto convencional (en el catálogo, su músculo es la zona lumbar).
const LOWER = new Set(['quads', 'hamstrings', 'glutes', 'adductors', 'abductors', 'calves', 'spine'])
/** Pierna con mancuerna, kettlebell o a una pierna (goblet, zancadas, búlgaras…): sube como el tren superior. */
const LIGHT_LEG = /dumbbell|kettlebell|goblet|lunge|split|step|single|one[-_]leg|pistol/i
/** Kettlebells que hay en casi todos los gimnasios (kg y lb): la subida y la bajada van de una a la contigua. */
const KETTLEBELLS: Record<Unit, number[]> = {
  kg: [2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 36, 40, 48],
  lb: [9, 13, 18, 26, 35, 44, 53, 62, 70, 80, 90, 106],
}
const KB_BEYOND: Record<Unit, number> = { kg: 4, lb: 10 }

const only25 = (w: number) => w % 2.5 === 0 && w % 2 !== 0
const inLb = (w: number) => Math.round(fromKg(w, 'lb') * 100) / 100
// En libras, a la libra entera: una pesa de 16 kg guardada antes de cambiar de unidad son 35,27 lb y es la de 35.
const kbValue = (w: number, unit: Unit) => (unit === 'lb' ? Math.round(fromKg(w, unit)) : fromKg(w, unit))
const equipmentFor = (x: LoadInfo) => x.equipment ?? equipmentOf(x.exerciseId) ?? ''

/** Mancuerna en kg: el escalón hacia arriba desde `w` (hasta 10 kg de 1 en 1; luego la serie de 2 o de 2,5). */
function dumbbellUp(w: number, used: number[]): number {
  if (w < 10) return w % 1 === 0 ? 1 : 2.5
  if (only25(w)) return 2.5
  if (w % 2 === 0 && w % 2.5 !== 0) return 2
  return dumbbellSeries(used)
}
/** Mancuerna en kg: el escalón hacia abajo desde `w` (el espejo de dumbbellUp). */
function dumbbellDown(w: number, used: number[]): number {
  if (w <= 10) return w % 1 === 0 ? 1 : 2.5
  if (only25(w)) return 2.5
  if (w % 2 === 0 && w % 2.5 !== 0) return 2
  return dumbbellSeries(used)
}

/** Lo que se sube desde `weight` (en kg). */
function upStep(weight: number, x: LoadInfo): number {
  const equipment = equipmentFor(x)
  if (equipment === 'dumbbell' && weight > 0) {
    if (x.unit === 'kg') return dumbbellUp(weight, x.used ?? [])
    const w = inLb(weight)
    return toKg(5 - (w % 5 || 0) || 5, 'lb')
  }
  if (equipment === 'kettlebell' && weight > 0) {
    const next = KETTLEBELLS[x.unit].find((k) => k > kbValue(weight, x.unit) + 0.01)
    return next !== undefined ? toKg(next, x.unit) - weight : toKg(KB_BEYOND[x.unit], x.unit)
  }
  // Barra, poleas, máquinas y lastre: el paso de Ajustes; el doble en los básicos de pierna (no en el aislamiento: una
  // extensión de cuádriceps no sube 5 kg de golpe).
  const legBasic = LOWER.has(x.muscle ?? '') && !LIGHT_LEG.test(x.exerciseId) && !(x.exerciseId && isIsolation(x.exerciseId))
  return toKg(increment(x.unit) * (legBasic ? 2 : 1), x.unit)
}

/** El peso que existe más cerca de `target` por debajo de `weight` (al menos un escalón); 0 si no hay ninguno. */
function downTo(weight: number, x: LoadInfo, target: number): number {
  const equipment = equipmentFor(x)
  if (equipment === 'dumbbell' && x.unit === 'lb') {
    const wl = inLb(weight), tl = fromKg(target, 'lb')
    let lower = wl % 5 === 0 ? wl - 5 : Math.floor(wl / 5) * 5
    while (lower > tl && lower > 0) {
      const next = Math.max(0, lower - 5)
      if (Math.abs(next - tl) < Math.abs(lower - tl)) lower = next
      else break
    }
    return toKg(Math.max(0, lower), 'lb')
  }
  if (equipment === 'dumbbell') {
    const used = x.used ?? []
    let lower = Math.max(0, weight - dumbbellDown(weight, used))
    while (lower > target && lower > 0) {
      const next = Math.max(0, lower - dumbbellDown(lower, used))
      if (Math.abs(next - target) < Math.abs(lower - target)) lower = next
      else break
    }
    return lower
  }
  if (equipment === 'kettlebell') {
    const list = KETTLEBELLS[x.unit]
    const now = kbValue(weight, x.unit)
    if (now > list[list.length - 1]) return weight - toKg(KB_BEYOND[x.unit], x.unit)
    const below = list.filter((k) => k < now - 0.01)
    if (!below.length) return 0
    const tl = fromKg(target, x.unit)
    return toKg(below.reduce((best, k) => (Math.abs(k - tl) < Math.abs(best - tl) ? k : best)), x.unit)
  }
  // Un básico con barra no baja del peso de tu barra (con discos no se monta menos).
  const bar = x.barKg ?? toKg(x.unit === 'kg' ? 20 : 45, x.unit)
  if (equipment === 'barbell' && x.exerciseId && !isIsolation(x.exerciseId) && weight <= bar + 0.01) return 0
  const step = increment(x.unit)
  const rounded = toKg(Math.round(fromKg(target, x.unit) / step) * step, x.unit)
  const lower = rounded < weight - 0.01 ? rounded : toKg(fromKg(weight, x.unit) - step, x.unit)
  return equipment === 'barbell' && x.exerciseId && !isIsolation(x.exerciseId) ? Math.max(bar, lower) : Math.max(0, lower)
}
