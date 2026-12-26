import { lang, locale, t } from './i18n'

export type Unit = 'kg' | 'lb'

const LB_PER_KG = 2.2046226218

export const fromKg = (kg: number, unit: Unit) => (unit === 'kg' ? kg : kg * LB_PER_KG)
export const toKg = (value: number, unit: Unit) => (unit === 'kg' ? value : value / LB_PER_KG)
// Salto mínimo de peso: el doble del disco más pequeño disponible (uno en cada lado). Por defecto
// 2,5 kg / 5 lb; con los discos del gimnasio elegidos en Perfil, el que corresponda.
const DEFAULT_STEP: Record<Unit, number> = { kg: 2.5, lb: 5 }
let customSteps: Partial<Record<Unit, number>> = {}
export function setWeightSteps(steps: Partial<Record<Unit, number>>) {
  customSteps = steps
}
export const increment = (unit: Unit) => customSteps[unit] ?? DEFAULT_STEP[unit]

// Un formateador por idioma (crearlos cuesta; se reutilizan).
const formatters = new Map<string, { number: Intl.NumberFormat; int: Intl.NumberFormat }>()
function fmt() {
  let f = formatters.get(locale())
  if (!f) {
    f = { number: new Intl.NumberFormat(locale(), { maximumFractionDigits: 2 }), int: new Intl.NumberFormat(locale(), { maximumFractionDigits: 0 }) }
    formatters.set(locale(), f)
  }
  return f
}

export const num = (v: number) => fmt().number.format(Math.round(v * 100) / 100)
export const int = (v: number) => fmt().int.format(Math.round(v))
// En libras, con un decimal: lo apuntado en kilos salía como «88,18».
export const weightValue = (kg: number, unit: Unit) => num(unit === 'lb' ? Math.round(fromKg(kg, unit) * 10) / 10 : fromKg(kg, unit))
export const weight = (kg: number, unit: Unit) => `${weightValue(kg, unit)} ${unit}`
const volume = (kg: number, unit: Unit) => `${int(fromKg(kg, unit))} ${unit}`
/**
 * Volumen (peso movido), siempre así: en kg hasta 1000 y en toneladas desde ahí (« 640 kg », « 6 t », « 11,1 t »).
 * Antes convivían cuatro formatos (8068 kg, 12.678 kg, 8,1 t…): el separador de miles del español solo sale
 * desde 5 cifras, así que el mismo dato cambiaba de aspecto según la pantalla.
 */
export const tons = (kg: number, unit: Unit, full = false) => (Math.round(fromKg(kg, unit)) < 1000 ? volume(kg, unit) : tonnes(kg, unit, full))

/** Siempre en toneladas con un decimal («0,4 t»): para comparar con una cifra que ya va en toneladas. */
export const tonnes = (kg: number, unit: Unit, full = false) => {
  const v = fromKg(kg, unit)
  const short = (Math.round(v / 100) / 10).toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  // En los resúmenes de Inicio se escribe la unidad para quien no conoce la abreviatura.
  if (full && unit === 'kg') return Math.round(v / 100) === 10
    ? t(`${short} tonelada`, `${short} tonne`) : t(`${short} toneladas`, `${short} tonnes`)
  return unit === 'kg' ? `${short} t` : `${short}k lb`
}


/** Número editable sin separador de miles y con el separador decimal del idioma. */
export function editable(value: number): string {
  const r = Math.round(value * 100) / 100
  return Number.isInteger(r) || lang() === 'en' ? String(r) : String(r).replace('.', ',')
}

/** Para un campo de peso: en libras, con un decimal (148,81 → 148,8), igual que lo que se enseña en las listas. */
export const editableWeight = (kg: number, unit: Unit) => editable(unit === 'lb' ? Math.round(fromKg(kg, unit) * 10) / 10 : fromKg(kg, unit))

export function parseDecimal(text: string): number | null {
  const clean = text.trim().replace(',', '.')
  // Solo números escritos a mano («82,5», «-3», «.5»): «1e9», «0x10» o «Infinity» pegados no son un peso.
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(clean)) return null
  const v = Number(clean)
  return Number.isFinite(v) ? v : null
}

export function duration(ms: number): string {
  const total = Math.floor(ms / 60000)
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h > 0) return m > 0 ? `${h} h ${m} min` : `${h} h`
  // Un entreno de segundos no es «0 min».
  return ms > 0 && m < 1 ? '<1 min' : `${Math.max(m, 0)} min`
}

export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`
}

export function rest(seconds: number): string {
  if (seconds < 60) return `${seconds} s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return s === 0 ? `${m} min` : `${m}:${String(s).padStart(2, '0')} min`
}

export const count = (n: number, singular: string, plural: string) => `${n} ${n === 1 ? singular : plural}`

const capFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export const day = (d: Date | number) =>
  capFirst(new Date(d).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' }))
export const shortDay = (d: Date | number) =>
  new Date(d).toLocaleDateString(locale(), { day: 'numeric', month: 'short' })
/** Día y mes; con el año si la fecha queda lejos (un récord de «6 ene» puede ser de hace dos años). */
export const dateNear = (d: Date | number) => (Math.abs(Date.now() - new Date(d).getTime()) > 300 * 864e5 ? dateYear(d) : shortDay(d))
export const dateYear = (d: Date | number) =>
  new Date(d).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' })
export const time = (d: Date | number) =>
  new Date(d).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })
export const monthYear = (d: Date | number) =>
  capFirst(new Date(d).toLocaleDateString(locale(), { month: 'long', year: 'numeric' }))

export function startOfDay(d: Date | number): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

/** Lunes de la semana de `d`. */
export function startOfWeek(d: Date | number): Date {
  const x = startOfDay(d)
  const dow = (x.getDay() + 6) % 7
  x.setDate(x.getDate() - dow)
  return x
}

/**
 * AAAA-MM-DD en hora local. No toISOString().slice(0, 10): esa es la fecha en UTC, y en España entre las 00:00 y las
 * 01:00-02:00 daba la de ayer (una medida apuntada a esa hora no dejaba elegir hoy).
 */
export function dayKey(d: Date | number = Date.now()): string {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export function relative(d: Date | number): string {
  const days = Math.round((startOfDay(Date.now()).getTime() - startOfDay(d).getTime()) / 86400000)
  if (days < 0) return shortDay(d) // fecha futura (reloj adelantado, dato importado): sin «Hace -3 días»
  if (days === 0) return t('Hoy', 'Today')
  if (days === 1) return t('Ayer', 'Yesterday')
  if (days < 7) return t(`Hace ${days} días`, `${days} days ago`)
  return shortDay(d)
}

export const restOptions = [30, 45, 60, 75, 90, 120, 150, 180, 240, 300]

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}
