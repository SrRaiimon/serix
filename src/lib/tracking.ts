import type { Exercise } from './catalog'
import { clock, num, weight, weightValue, type Unit } from './format'
import { t as tr } from './i18n'
import type { SetEntry } from './store'

/** Cómo se registra cada serie de un ejercicio. */
export type Tracking = 'weight_reps' | 'time' | 'distance_time'

export const trackingOptions = (): { id: Tracking; label: string }[] => [
  { id: 'weight_reps', label: tr('Peso y repeticiones', 'Weight and reps') },
  { id: 'time', label: tr('Tiempo', 'Time') },
  { id: 'distance_time', label: tr('Distancia y tiempo', 'Distance and time') },
]

// El nombre no basta para deducirlo ("hanging" aparece en elevaciones por repeticiones), así que
// se usa una lista explícita; el resto se puede cambiar a mano desde el menú del ejercicio.
const DISTANCE_IDS = new Set([
  'Bicycling', 'Bicycling_Stationary', 'Elliptical_Trainer', 'Jogging_Treadmill', 'Running_Treadmill',
  'Trail_Running_Walking', 'Walking_Treadmill', 'Rowing_Stationary', 'Recumbent_Bike', 'Skating',
  'Rowing_Machine', 'Assault_Bike', 'Ski_Erg',
])
const TIME_IDS = new Set([
  'Rope_Jumping', 'Stairmaster', 'Step_Mill', 'Plank', 'Side_Bridge', 'Isometric_Chest_Squeezes',
  'Battling_Ropes', 'Stomach_Vacuum', 'Farmers_Walk',
  'Hollow_Hold', 'L_Sit', 'Wall_Sit', 'Bear_Crawl', 'Crab_Walk', 'Jumping_Jacks', 'High_Knees', 'Plank_Jacks', 'Shadow_Boxing',
])

export function defaultTracking(e?: Pick<Exercise, 'id' | 'category' | 'tracking'>): Tracking {
  if (!e) return 'weight_reps'
  if (e.tracking) return e.tracking
  if (DISTANCE_IDS.has(e.id)) return 'distance_time'
  if (TIME_IDS.has(e.id) || e.category === 'stretching') return 'time'
  return 'weight_reps'
}

/** «reps» en el idioma de la app (en francés, «rép.»): antes salía fijo. */
export const repsWord = () => tr('reps', 'reps')

/** Los datos antiguos no guardaban el tipo: eran todos de peso y repeticiones. */
export const trackingOf = (e: { tracking?: Tracking }): Tracking => e.tracking ?? 'weight_reps'

export const defaultTargetSeconds = 45

/** Objetivo de las series por tiempo en los programas generados (lo que se guarda al crear el programa). */
export const PROGRAM_TARGET_SECONDS = 60

/** Andar como un oso o un cangrejo un minuto entero no es para empezar: 30 s. La bici y la elíptica van 10 minutos. */
export const programSeconds = (id: string) => (/^(Bear_Crawl|Crab_Walk)$/.test(id) ? 30 : /^(Bicycling_Stationary|Elliptical_Trainer)$/.test(id) ? CARDIO_SECONDS : PROGRAM_TARGET_SECONDS)
export const CARDIO_SECONDS = 600

/**
 * Segundos estimados de un ejercicio: ~45 s por serie de fuerza, el objetivo en las de tiempo, ~10 min en las de
 * distancia, más el descanso de cada serie y ~2,5 min para prepararlo (cargar discos, ajustar la máquina, calentar).
 * La única cuenta de duración: la usan la app (routineMinutes) y el generador (dayMinutes), para que el programa
 * dure lo que dice la app que dura.
 */
export function exerciseSeconds(e: { sets: number; rest: number; tracking?: Tracking; targetSeconds?: number }, rest = e.rest): number {
  const t = trackingOf(e)
  const work = t === 'time' ? (e.targetSeconds ?? defaultTargetSeconds) : t === 'distance_time' ? 600 : 45
  return e.sets * (work + rest) + 150
}

// MARK: Entrada de tiempo tipo "microondas": los dígitos se rellenan por la derecha (1,3,0 → 1:30).

export function digitsToSeconds(digits: string): number {
  const d = digits.replace(/\D/g, '').slice(-5)
  if (!d) return 0
  return Number(d.slice(0, -2) || '0') * 60 + Number(d.slice(-2))
}

export function secondsToDigits(seconds: number): string {
  if (seconds <= 0) return ''
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return m > 0 ? `${m}${String(s).padStart(2, '0')}` : String(s)
}

export function formatDigits(digits: string): string {
  if (!digits) return ''
  const d = digits.padStart(3, '0')
  return `${Number(d.slice(0, -2))}:${d.slice(-2)}`
}

// MARK: Validación y textos

export function isSetFilled(set: SetEntry, t: Tracking): boolean {
  if (t === 'time') return (set.duration ?? 0) > 0
  if (t === 'distance_time') return (set.duration ?? 0) > 0 || (set.distance ?? 0) > 0
  return set.reps > 0
}

/** `lastre`: el peso se suma al corporal (dominadas, fondos…) y va con «+». */
export function setText(set: SetEntry, t: Tracking, unit: Unit, lastre = false): string {
  return baseText(set, t, unit, lastre) + (set.rpe ? ` · RPE ${num(set.rpe)}` : '')
}

function baseText(set: SetEntry, t: Tracking, unit: Unit, lastre: boolean): string {
  if (t === 'time') return clock(set.duration ?? 0)
  if (t === 'distance_time') {
    return [set.distance ? `${num(set.distance)} km` : '', set.duration ? clock(set.duration) : ''].filter(Boolean).join(' · ') || '—'
  }
  return set.weight > 0 ? `${lastre ? '+' : ''}${weight(set.weight, unit)} × ${set.reps}` : `${set.reps} ${repsWord()}`
}

/** Versión corta para la columna "Anterior". */
export function setShortText(set: SetEntry, t: Tracking, unit: Unit, lastre = false): string {
  const rpe = set.rpe ? ` @${num(set.rpe)}` : ''
  if (t === 'time') return clock(set.duration ?? 0) + rpe
  if (t === 'distance_time') return ([set.distance ? `${num(set.distance)} km` : '', set.duration ? clock(set.duration) : ''].filter(Boolean).join(' ') || '—') + rpe
  return (set.weight > 0 ? `${lastre ? '+' : ''}${weightValue(set.weight, unit)} × ${set.reps}` : `${set.reps} ${repsWord()}`) + rpe
}

/** "3 × 8-12 reps", "3 × 0:45" o "1 serie". */
export function targetText(e: { tracking?: Tracking; sets: number; repsMin: number; repsMax: number; targetSeconds?: number }): string {
  const t = trackingOf(e)
  if (t === 'time') return `${e.sets} × ${clock(e.targetSeconds ?? defaultTargetSeconds)}`
  // La bici y la elíptica llevan sus minutos: «1 serie» no decía cuánto.
  if (t === 'distance_time' && (e.targetSeconds ?? 0) >= CARDIO_SECONDS) return `${e.sets > 1 ? `${e.sets} × ` : ''}${Math.round(e.targetSeconds! / 60)} min`
  if (t === 'distance_time') return e.sets === 1 ? tr('1 serie', '1 set') : tr(`${e.sets} series`, `${e.sets} sets`)
  return `${e.sets} × ${e.repsMin === e.repsMax ? e.repsMin : `${e.repsMin}-${e.repsMax}`} ${repsWord()}`
}

// MARK: RPE (esfuerzo percibido)

export const rpeValues = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10]

/** "al fallo", "te quedaba 1 rep", "te quedaban 1-2 reps"… (RIR = 10 − RPE). */
export function rpeMeaning(rpe: number): string {
  const rir = 10 - rpe
  if (rir <= 0) return tr('al fallo', 'to failure')
  if (rir >= 4) return tr('te quedaban 4 o más', '4 or more left')
  if (rir === 1) return tr('te quedaba 1 rep', '1 rep left')
  if (!Number.isInteger(rir)) return tr(`te quedaban ${Math.floor(rir)}-${Math.ceil(rir)} reps`, `${Math.floor(rir)}-${Math.ceil(rir)} reps left`)
  return tr(`te quedaban ${rir} reps`, `${rir} reps left`)
}

/**
 * ¿Peso o repeticiones con pinta de error al teclear? Más del doble (y 20 kg más) que lo máximo de la
 * última vez, más de 300 kg sin historial, o más de 100 repeticiones. Devuelve la pregunta, si hay que hacerla.
 */
export function suspicious(set: SetEntry, lastMax: number, unit: Unit, handheld = false): string | undefined {
  const w = set.weight
  // Las dos dudas a la vez: antes, con el peso raro ya no se preguntaba por 99999999 repeticiones.
  const doubts = [
    w > 0 && (lastMax > 0 ? w > lastMax * 2 && w - lastMax >= 20 : w > (handheld ? 100 : 300))
      ? (lastMax > 0
        ? tr(`¿${weight(w, unit)}? La última vez lo máximo fue ${weight(lastMax, unit)}.`, `${weight(w, unit)}? Last time your top weight was ${weight(lastMax, unit)}.`)
        : tr(`¿${weight(w, unit)}? Es muchísimo peso.`, `${weight(w, unit)}? That is a lot of weight.`))
      : '',
    set.reps > 100 ? tr(`¿${set.reps} repeticiones?`, `${set.reps} reps?`) : '',
  ].filter(Boolean)
  return doubts.length ? doubts.join(' ') : undefined
}

/** Lo mismo para cardio y series por tiempo: más de 100 km o más de 4 horas en una serie. */
export function suspiciousTimed(set: SetEntry): string | undefined {
  const doubts = [
    (set.distance ?? 0) > 100 ? tr(`¿${set.distance} km?`, `${set.distance} km?`) : '',
    (set.duration ?? 0) > 4 * 3600 ? tr(`¿${Math.round((set.duration ?? 0) / 3600)} horas?`, `${Math.round((set.duration ?? 0) / 3600)} hours?`) : '',
  ].filter(Boolean)
  return doubts.length ? doubts.join(' ') : undefined
}

/** Topes de lo que se puede apuntar en una serie: por encima no es un error de tecleo, es imposible. */
export const SET_LIMITS = { kg: 1000, reps: 999, km: 1000 }
