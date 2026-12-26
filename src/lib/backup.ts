import { cleanPauses } from './pause'
import { cleanDiscomfort } from './discomfort'
import { FEATURES } from './features'
import { equipmentProfiles } from './generator'
import { uid } from './format'
import { cleanBlock } from './block'
import { cleanCycle } from './extras'
import { cleanCustomExercise, MAX_CUSTOM_EXERCISES } from './customExercises'
import { cleanChallenge, cleanCheers, cleanSnapshot } from './friends'
import type { Partner } from './partner'
import { MEASURE_RANGE, type MeasureGoals } from './measures'
import type { LiftGoal } from './goals'
import type { AppData, AutoProgress, Measurement, Routine, RoutineExercise, Session, SessionExercise, SetEntry, Settings } from './store'
import { defaultSettings, MAX_EXERCISE_NOTE, DATA_VERSION, runMigrations } from './store'
import { t } from './i18n'
import { PLATE_OPTIONS } from './plates'
import { ALL_MEALS, clampPer100, optionals, type FoodEntry, type FoodRef, type MyFood, type NutritionData, type NutritionGoals, type Per100, type PlanPrefs, type Recipe, type SavedMeal } from './nutrition'

// Validación de copias de seguridad importadas. Solo se aceptan los campos conocidos, con su tipo y
// dentro de rangos razonables; lo demás se descarta. Así un archivo manipulado o de otra app no
// puede meter datos extraños (textos enormes, tipos inesperados) que rompan la app.

export const MAX_BACKUP_BYTES = 20 * 1024 * 1024
const MAX_TEXT = 500
// Las notas largas: los mismos topes que pone la pantalla (maxLength), para que la copia no recorte en silencio lo que se pudo escribir.
export const MAX_ROUTINE_NOTES = 2000
export const MAX_SESSION_NOTES = 5000

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown, fallback = '', max = MAX_TEXT) => (typeof v === 'string' ? v.slice(0, max) : fallback)
const num = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback
const optNum = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : undefined
/** Pares de un objeto sin la clave `__proto__`: asignarla a un objeto normal cambiaría su prototipo en vez de guardar un dato. */
const entries = (v: object) => Object.entries(v).filter(([k]) => k !== '__proto__')
/** Un día «AAAA-MM-DD» que existe en el calendario (`2026-02-30` no). */
const validDay = (v: unknown): v is string => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const [y, m, d] = v.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}
/** Gramos de un alimento: fuera de rango se recortan (como los valores por 100 g) en vez de descartar el apunte entero. */
const clampGrams = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(5000, Math.max(0.1, v)) : undefined)
const bool = (v: unknown, fallback = false) => (typeof v === 'boolean' ? v : fallback)
const oneOf = <T extends string>(v: unknown, options: readonly T[]): T | undefined =>
  options.includes(v as T) ? (v as T) : undefined
const list = <T>(v: unknown, parse: (x: unknown) => T | undefined, max = 10000): T[] =>
  Array.isArray(v) ? v.slice(0, max).map(parse).filter((x): x is T => x !== undefined) : []

const TRACKING = ['weight_reps', 'time', 'distance_time'] as const
const SET_KINDS = ['drop', 'amrap', 'failure'] as const
const PROGRESSIONS = ['double', 'linear', 'wave531', 'percent'] as const

function autoProgress(v: unknown): AutoProgress | undefined {
  if (!isObj(v)) return undefined
  const mode = oneOf(v.mode, ['double', 'linear'] as const)
  if (v.kind === 'up' && mode) {
    const from = optNum(v.from, 0, 2000), to = optNum(v.to, 0, 2000)
    return from !== undefined && to !== undefined ? { kind: 'up', from, to, mode, ...(v.assist === true ? { assist: true as const } : {}), ...(v.fast === true ? { fast: true as const } : {}) } : undefined
  }
  if (v.kind === 'hold' && mode) {
    const reps = optNum(v.reps, 1, 200)
    return { kind: 'hold', mode, ...(v.reason === 'rpe' || v.reason === 'break' || v.reason === 'sets' ? { reason: v.reason } : {}), ...(reps ? { reps: Math.round(reps) } : {}) }
  }
  if (v.kind === 'down' && mode) {
    const from = optNum(v.from, 0, 2000), to = optNum(v.to, 0, 2000)
    return from !== undefined && to !== undefined ? { kind: 'down', from, to, mode, ...(v.reason === 'break' ? { reason: 'break' as const } : {}) } : undefined
  }
  if (v.kind === 'reps') {
    const from = optNum(v.from, 0, 1000), to = optNum(v.to, 0, 1000)
    return from !== undefined && to !== undefined ? { kind: 'reps', from: Math.round(from), to: Math.round(to), ...(v.harder === true ? { harder: true as const } : {}) } : undefined
  }
  if (v.kind === 'percent') {
    const pct = optNum(v.pct, 0.3, 1), max = optNum(v.max, 0, 2000)
    return pct !== undefined && max !== undefined ? { kind: 'percent', pct, max } : undefined
  }
  if (v.kind === 'wave') {
    const week = optNum(v.week, 1, 4), tm = optNum(v.tm, 0, 2000)
    return week !== undefined && tm !== undefined ? { kind: 'wave', week: Math.round(week), tm, ...(v.reset === true ? { reset: true as const } : {}), ...(optNum(v.up, 0, 500) ? { up: optNum(v.up, 0, 500)! } : {}) } : undefined
  }
  return undefined
}
const DAY = 86400000
/** Los ids de serie, únicos en toda la sesión (no solo dentro de cada ejercicio): el descanso, el RPE y `#set-id` se guían por ellos. */
function uniqueSetIds(exercises: SessionExercise[]): SessionExercise[] {
  const seen = new Set<string>()
  for (const e of exercises) {
    e.sets = e.sets.map((s) => {
      const set = seen.has(s.id) ? { ...s, id: uid() } : s
      seen.add(set.id)
      return set
    })
  }
  return exercises
}
/** Con ids repetidos (copia manipulada o mezclada a mano) la segunda no se pierde: se queda con otro id. */
function uniqueIds<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>()
  return items.map((x) => {
    const item = seen.has(x.id) ? { ...x, id: uid() } : x
    seen.add(item.id)
    return item
  })
}

const EPOCH_MIN = Date.UTC(2000, 0, 1)
const EPOCH_MAX = Date.now() + 365 * DAY

function routineExercise(v: unknown): RoutineExercise | undefined {
  if (!isObj(v) || typeof v.exerciseId !== 'string') return undefined
  return {
    exerciseId: str(v.exerciseId, '', 200), name: str(v.name, t('Ejercicio', 'Exercise')), muscle: str(v.muscle, '', 50),
    sets: Math.round(num(v.sets, 1, 20, 3)), repsMin: num(v.repsMin, 1, 100, 8), repsMax: num(v.repsMax, 1, 100, 12), rest: num(v.rest, 0, 900, 90),
    tracking: oneOf(v.tracking, TRACKING), targetSeconds: optNum(v.targetSeconds, 1, 7200),
    groupId: typeof v.groupId === 'string' ? v.groupId.slice(0, 50) : undefined,
    progression: oneOf(v.progression, PROGRESSIONS),
    trainingMax: optNum(v.trainingMax, 1, 2000),
    tmSince: optNum(v.tmSince, EPOCH_MIN, EPOCH_MAX),
    percent: optNum(v.percent, 0.3, 1),
    tempo: cleanTempo(v.tempo),
  }
}

function routine(v: unknown): Routine | undefined {
  if (!isObj(v)) return undefined
  return {
    id: str(v.id, uid(), 50), name: str(v.name, t('Rutina', 'Routine'), 100), notes: str(v.notes, '', MAX_ROUTINE_NOTES),
    programName: typeof v.programName === 'string' ? v.programName.slice(0, 100) : undefined,
    order: num(v.order, 0, 10000, 0), createdAt: num(v.createdAt, EPOCH_MIN, EPOCH_MAX, Date.now()),
    exercises: list(v.exercises, routineExercise, 100),
  }
}

function setEntry(v: unknown): SetEntry | undefined {
  if (!isObj(v)) return undefined
  return {
    id: str(v.id, uid(), 50), weight: num(v.weight, 0, 2000, 0), reps: num(v.reps, 0, 1000, 0),
    done: bool(v.done), warmup: bool(v.warmup), doneAt: optNum(v.doneAt, EPOCH_MIN, EPOCH_MAX) === undefined ? undefined : Math.min(optNum(v.doneAt, EPOCH_MIN, EPOCH_MAX)!, futureLimit()),
    duration: optNum(v.duration, 0, 86400), distance: optNum(v.distance, 0, 1000), rpe: optNum(v.rpe, 1, 10),
    kind: oneOf(v.kind, SET_KINDS),
    side: v.side === 'L' || v.side === 'R' ? v.side : undefined,
    note: typeof v.note === 'string' && v.note.trim() ? v.note.slice(0, 120) : undefined,
  }
}

function sessionExercise(v: unknown): SessionExercise | undefined {
  if (!isObj(v) || typeof v.exerciseId !== 'string') return undefined
  return {
    id: str(v.id, uid(), 50), exerciseId: str(v.exerciseId, '', 200), name: str(v.name, t('Ejercicio', 'Exercise')), muscle: str(v.muscle, '', 50),
    rest: num(v.rest, 0, 900, 90), fullRest: v.fullRest === undefined ? undefined : num(v.fullRest, 0, 900, 90), planned: v.planned === undefined ? undefined : num(v.planned, 1, 100, 1), repsMin: num(v.repsMin, 0, 100, 0), repsMax: num(v.repsMax, 0, 100, 0),
    tracking: oneOf(v.tracking, TRACKING), targetSeconds: optNum(v.targetSeconds, 1, 7200),
    groupId: typeof v.groupId === 'string' ? v.groupId.slice(0, 50) : undefined,
    deload: v.deload === true ? true : undefined,
    beforeDeload: Array.isArray(v.beforeDeload) ? list(v.beforeDeload, setEntry, 100) : undefined,
    plannedBeforeDeload: optNum(v.plannedBeforeDeload, 1, 100),
    auto: autoProgress(v.auto),
    assisted: v.assisted === true ? true : undefined,
    unilateral: v.unilateral === true ? true : undefined,
    perHand: v.perHand === true ? true : undefined,
    tempo: cleanTempo(v.tempo),
    bodyweight: optNum(v.bodyweight, 20, 400),
    discomfort: cleanDiscomfort(v.discomfort),
    pain: optNum(v.pain, 1, 10),
    painNote: typeof v.painNote === 'string' && v.painNote.trim() ? v.painNote.slice(0, 100) : undefined,
    sets: uniqueIds(list(v.sets, setEntry, 100)),
  }
}

function liftGoal(v: unknown): LiftGoal | undefined {
  if (!isObj(v) || typeof v.exerciseId !== 'string') return undefined
  const kg = optNum(v.kg, 1, 1000)
  if (!kg) return undefined
  return {
    id: str(v.id, uid(), 50), exerciseId: v.exerciseId.slice(0, 200), name: str(v.name, t('Ejercicio', 'Exercise'), 100), kg,
    from: num(v.from, 0, 1000, 0), createdAt: num(v.createdAt, EPOCH_MIN, EPOCH_MAX, Date.now()), by: optNum(v.by, EPOCH_MIN, EPOCH_MAX),
  }
}

/** Tempo «3-1-1» o «4-0-1-0» (segundos de 0 a 9). */
const cleanTempo = (v: unknown) => (typeof v === 'string' && /^\d-\d-\d(-\d)?$/.test(v.trim()) ? v.trim() : undefined)

function readiness(v: unknown): Session['readiness'] {
  if (!isObj(v)) return undefined
  const [sleep, energy, soreness] = [v.sleep, v.energy, v.soreness].map((x) => optNum(x, 1, 5))
  return sleep && energy && soreness ? { sleep, energy, soreness } : undefined
}

function partner(v: unknown): Partner | undefined {
  if (!isObj(v) || typeof v.name !== 'string' || !v.name.trim()) return undefined
  const exercise = (e: unknown) => {
    if (!isObj(e) || typeof e.key !== 'string' || typeof e.exerciseId !== 'string') return undefined
    const sets = list(e.sets, (s) => (isObj(s) ? { weight: num(s.weight, 0, 1000, 0), reps: Math.round(num(s.reps, 0, 1000, 0)) } : undefined), 100)
    return { key: e.key.slice(0, 50), exerciseId: e.exerciseId.slice(0, 200), name: str(e.name, t('Ejercicio', 'Exercise'), 100), sets, ...(e.assisted === true ? { assisted: true } : {}), ...(e.perHand === true ? { perHand: true } : {}) }
  }
  return { name: v.name.trim().slice(0, 40), exercises: list(v.exercises, exercise, 100) }
}

function recovery(v: unknown): Session['recovery'] {
  if (!isObj(v)) return undefined
  const out = Object.fromEntries(entries(v).filter(([k, x]) => /^\d{1,2}$/.test(k) && (x === 'easy' || x === 'ok' || x === 'hard')))
  return Object.keys(out).length ? out as Session['recovery'] : undefined
}

/** Hasta dónde se admite una fecha: el final de hoy en el huso del móvil (con el día UTC, en España caía ya en mañana). */
const futureLimit = () => new Date().setHours(23, 59, 59, 999)

function session(v: unknown): Session | undefined {
  if (!isObj(v) || typeof v.start !== 'number') return undefined
  // Sin fechas futuras (con un día de margen por el huso o el reloj): un reloj mal puesto en otro móvil ponía un entreno a meses vista como el último y alteraba récords y volumen.
  const start = Math.min(num(v.start, EPOCH_MIN, EPOCH_MAX, Date.now()), futureLimit())
  return {
    id: str(v.id, uid(), 50), name: str(v.name, t('Entrenamiento', 'Workout'), 100), routineId: typeof v.routineId === 'string' ? v.routineId.slice(0, 50) : undefined,
    // Un entreno no dura más de un día: un fin muy posterior disparaba la duración y los minutos de la semana.
    start, end: typeof v.end === 'number' && Number.isFinite(v.end) ? Math.min(EPOCH_MAX, start + DAY, futureLimit(), Math.max(start, v.end)) : undefined, notes: str(v.notes, '', MAX_SESSION_NOTES), exercises: uniqueSetIds(uniqueIds(list(v.exercises, sessionExercise, 100))),
    readiness: readiness(v.readiness),
    recovery: recovery(v.recovery),
    recoveryPlan: isObj(v.recoveryPlan) && typeof v.recoveryPlan.exerciseId === 'string' && (v.recoveryPlan.delta === 1 || v.recoveryPlan.delta === -1)
      ? { exerciseId: v.recoveryPlan.exerciseId.slice(0, 200), delta: v.recoveryPlan.delta } : undefined,
    shortened: Array.isArray(v.shortened) ? list(v.shortened, (x) => (typeof x === 'string' ? x.slice(0, 120) : undefined), 30) : undefined,
    partner: partner(v.partner),
    placeId: typeof v.placeId === 'string' ? v.placeId.slice(0, 50) : undefined,
    wod: wodRecord(v.wod),
  }
}

function wodRecord(v: unknown): Session['wod'] {
  if (!isObj(v) || typeof v.key !== 'string') return undefined
  const format = oneOf(v.format, ['amrap', 'emom', 'forTime'] as const)
  if (!format) return undefined
  return {
    key: v.key.slice(0, 200), format, minutes: num(v.minutes, 1, 120, 10), rounds: num(v.rounds, 0, 500, 0),
    reps: optNum(v.reps, 0, 1000), seconds: optNum(v.seconds, 0, 7200), benchmark: optNum(v.benchmark, 1, 10),
  }
}

function measurement(v: unknown): Measurement | undefined {
  if (!isObj(v)) return undefined
  return {
    id: str(v.id, uid(), 50), date: Math.min(num(v.date, EPOCH_MIN, EPOCH_MAX, Date.now()), futureLimit()),
    weight: optNum(v.weight, 1, 500), bodyFat: optNum(v.bodyFat, 1, 80), waist: optNum(v.waist, 1, 300),
    chest: optNum(v.chest, 1, 300), arm: optNum(v.arm, 1, 150), thigh: optNum(v.thigh, 1, 200),
    neck: optNum(v.neck, 1, 100), hip: optNum(v.hip, 1, 300),
    shoulders: optNum(v.shoulders, 1, 300), forearm: optNum(v.forearm, 1, 100), calf: optNum(v.calf, 1, 150),
  }
}

function measureGoals(v: unknown): MeasureGoals | undefined {
  if (!isObj(v)) return undefined
  const out: MeasureGoals = {}
  for (const key of Object.keys(MEASURE_RANGE) as (keyof typeof MEASURE_RANGE)[]) {
    const g = v[key]
    if (key === 'weight' || !isObj(g)) continue
    const [min, max] = MEASURE_RANGE[key]
    const value = optNum(g.value, min, max), from = optNum(g.from, 1, 300)
    if (value && from) out[key] = { value, from, createdAt: num(g.createdAt, EPOCH_MIN, EPOCH_MAX, Date.now()) }
  }
  return Object.keys(out).length ? out : undefined
}

function settings(v: unknown): Settings {
  const s = isObj(v) ? v : {}
  const d = defaultSettings
  return {
    appBadge: s.appBadge !== false,
    name: str(s.name, '', 60), unit: oneOf(s.unit, ['kg', 'lb'] as const) ?? d.unit,
    defaultRest: num(s.defaultRest, 0, 900, d.defaultRest), weeklyGoal: Math.round(num(s.weeklyGoal, 1, 7, d.weeklyGoal)),
    recapSeen: optNum(s.recapSeen, EPOCH_MIN, EPOCH_MAX),
    nutritionBurned: s.nutritionBurned === true ? true : undefined,
    nutritionVegetarian: s.nutritionVegetarian === true ? true : undefined,
    focusStart: s.focusStart === false ? false : undefined,
    mealNames: isObj(s.mealNames) ? Object.fromEntries(entries(s.mealNames)
      .filter(([k, v]) => (ALL_MEALS as string[]).includes(k) && typeof v === 'string' && v.trim()).map(([k, v]) => [k, (v as string).trim().slice(0, 24)])) : undefined,
    meals: Array.isArray(s.meals) ? ALL_MEALS.filter((m) => (s.meals as unknown[]).includes(m)) : undefined,
    supplements: Array.isArray(s.supplements) && s.supplements.length
      ? s.supplements.filter((x): x is string => typeof x === 'string' && !!x.trim()).map((x) => x.trim().slice(0, 30)).slice(0, 12) : undefined,
    fasting: isObj(s.fasting) && optNum(s.fasting.hours, 10, 24) ? { hours: Math.round(s.fasting.hours as number), start: optNum(s.fasting.start, EPOCH_MIN, EPOCH_MAX) } : undefined,
    liftGoals: Array.isArray(s.liftGoals) && s.liftGoals.length ? list(s.liftGoals, liftGoal, 30) : undefined,
    seenVersion: typeof s.seenVersion === 'string' && /^\d+\.\d+\.\d+$/.test(s.seenVersion) ? s.seenVersion : undefined,
    textScale: s.textScale === 1.12 || s.textScale === 1.25 ? s.textScale : undefined,
    lastPhotoAt: optNum(s.lastPhotoAt, EPOCH_MIN, EPOCH_MAX), firstPhotoAt: optNum(s.firstPhotoAt, EPOCH_MIN, EPOCH_MAX), photoSnooze: optNum(s.photoSnooze, EPOCH_MIN, EPOCH_MAX),
    weighSnooze: optNum(s.weighSnooze, EPOCH_MIN, EPOCH_MAX),
    dayRoutines: isObj(s.dayRoutines) ? Object.fromEntries(entries(s.dayRoutines)
      .filter(([k, v]) => /^[0-6]$/.test(k) && typeof v === 'string').map(([k, v]) => [Number(k), (v as string).slice(0, 50)])) : undefined,
    trainingTime: typeof s.trainingTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s.trainingTime) ? s.trainingTime : undefined,
    trainingDays: Array.isArray(s.trainingDays) && s.trainingDays.length
      ? [...new Set(s.trainingDays.filter((x): x is number => Number.isInteger(x) && x >= 0 && x <= 6))].sort() : undefined,
    activeProgram: str(s.activeProgram, '', 100), onboarded: true,
    goal: oneOf(s.goal, ['hypertrophy', 'strength', 'fatLoss', 'general'] as const) ?? d.goal,
    level: oneOf(s.level, ['beginner', 'intermediate', 'advanced'] as const) ?? d.level,
    days: Math.round(num(s.days, 2, 6, d.days)), minutes: Math.round(num(s.minutes, 20, 120, d.minutes)),
    equipment: oneOf(s.equipment, ['gym', 'dumbbells', 'home', 'kettlebell', 'bands', 'suspension', 'bodyweight'] as const) ?? d.equipment,
    favorites: list(s.favorites, (x) => (typeof x === 'string' ? x.slice(0, 200) : undefined), 2000),
    restSound: bool(s.restSound, d.restSound), rpe: bool(s.rpe, d.rpe),
    lockScreenAlert: s.lockScreenAlert === true ? true : undefined,
    voice: s.voice === true ? true : undefined,
    barKg: optNum(s.barKg, 1, 50),
    language: oneOf(s.language, ['es', 'en', 'fr', 'pt'] as const),
    theme: oneOf(s.theme, ['light', 'dark'] as const),
    plates: isObj(s.plates) ? {
      kg: list(s.plates.kg, (x) => (typeof x === 'number' && PLATE_OPTIONS.kg.includes(x) ? x : undefined), 20),
      lb: list(s.plates.lb, (x) => (typeof x === 'number' && PLATE_OPTIONS.lb.includes(x) ? x : undefined), 20),
    } : undefined,
    block: cleanBlock(s.block),
    cycleTracking: s.cycleTracking === true ? true : undefined,
    cycleStarts: cleanCycle(s.cycleStarts),
    pauses: cleanPauses(s.pauses),
    exerciseModes: exerciseModes(s.exerciseModes),
    simpleMode: typeof s.simpleMode === 'boolean' ? s.simpleMode : undefined,
    moreAsked: s.moreAsked === true ? true : undefined,
    effortRestOff: s.effortRestOff === true ? true : undefined,
    guideHidden: s.guideHidden === true ? true : undefined,
    guideProgressSeen: s.guideProgressSeen === true ? true : undefined,
    shareBodyWeight: s.shareBodyWeight === true ? true : undefined,
    friendShareAt: optNum(s.friendShareAt, EPOCH_MIN, EPOCH_MAX),
    friendReminderOff: s.friendReminderOff === true ? true : undefined,
    friendReminderSnooze: optNum(s.friendReminderSnooze, EPOCH_MIN, EPOCH_MAX + 365 * DAY),
    leftChallenges: list(s.leftChallenges, (x) => (typeof x === 'string' && /^[a-z0-9]{4,16}$/.test(x) ? x : undefined), 50),
    catalogVersion: optNum(s.catalogVersion, 1, 99),
    // Un reloj mal puesto una vez dejaba una «última copia» en el futuro y el aviso callaba hasta un año.
    lastBackupAt: optNum(s.lastBackupAt, EPOCH_MIN, Date.now() + DAY),
    backupSnoozeUntil: optNum(s.backupSnoozeUntil, EPOCH_MIN, EPOCH_MAX + 365 * DAY),
    nutrition: nutritionGoals(s.nutrition),
    nutritionCarryOver: s.nutritionCarryOver === false ? false : undefined,
    nutritionTrainingSplit: s.nutritionTrainingSplit === false ? false : undefined,
    nutritionAdviceAt: optNum(s.nutritionAdviceAt, EPOCH_MIN, EPOCH_MAX),
    foodReminders: s.foodReminders === true ? true : undefined,
    easyWeek: optNum(s.easyWeek, EPOCH_MIN, EPOCH_MAX),
    pullupBar: s.pullupBar === true ? true : undefined,
    heightCm: optNum(s.heightCm, 100, 250),
    age: optNum(s.age, 10, 110),
    coachHidden: isObj(s.coachHidden) && optNum(s.coachHidden.week, EPOCH_MIN, EPOCH_MAX)
      ? { week: s.coachHidden.week as number, ids: list(s.coachHidden.ids, (x) => (typeof x === 'string' ? x.slice(0, 80) : undefined), 30) } : undefined,
    measureGoals: measureGoals(s.measureGoals),
    places: Array.isArray(s.places) && s.places.length ? list(s.places, (p) => {
      const equipment = isObj(p) ? equipmentProfiles.find((e) => e.id === p.equipment)?.id : undefined
      return isObj(p) && equipment && typeof p.name === 'string' && p.name.trim() ? { id: str(p.id, uid(), 50), name: p.name.trim().slice(0, 30), equipment } : undefined
    }, 6) : undefined,
    hidden: Array.isArray(s.hidden) && s.hidden.length ? FEATURES.filter((f) => (s.hidden as unknown[]).includes(f)) : undefined,
    cheers: Array.isArray(s.cheers) && s.cheers.length ? cleanCheers(s.cheers) : undefined,
    friendId: typeof s.friendId === 'string' && /^[\w-]{6,16}$/.test(s.friendId) ? s.friendId : undefined,
    weightGoal: isObj(s.weightGoal) && optNum(s.weightGoal.kg, 20, 400) && optNum(s.weightGoal.from, 20, 400) ? {
      kg: s.weightGoal.kg as number, from: s.weightGoal.from as number, createdAt: num(s.weightGoal.createdAt, EPOCH_MIN, EPOCH_MAX, Date.now()),
      ...(optNum(s.weightGoal.by, EPOCH_MIN, EPOCH_MAX + 10 * 365 * DAY) ? { by: s.weightGoal.by as number } : {}),
    } : undefined,
  }
}

function exerciseModes(v: unknown): Settings['exerciseModes'] {
  if (!isObj(v)) return undefined
  const modes: NonNullable<Settings['exerciseModes']> = {}
  for (const [id, m] of entries(v).slice(0, 2000)) {
    if (!isObj(m) || id.length > 200) continue
    const mode = { ...(m.assisted === true ? { assisted: true } : {}), ...(m.unilateral === true ? { unilateral: true } : {}), ...(m.perHand === true ? { perHand: true } : {}), ...(m.unit === 'kg' || m.unit === 'lb' ? { unit: m.unit as 'kg' | 'lb' } : {}) }
    if (Object.keys(mode).length) modes[id] = mode
  }
  return Object.keys(modes).length ? modes : undefined
}

function exerciseNotes(v: unknown): Record<string, string> {
  if (!isObj(v)) return {}
  const notes: Record<string, string> = {}
  for (const [id, text] of entries(v).slice(0, 2000)) {
    if (typeof text === 'string' && text.trim() && id.length <= 200) notes[id] = text.slice(0, MAX_EXERCISE_NOTE)
  }
  return notes
}

// MARK: Comidas

// Un valor fuera de rango se recorta en vez de descartar el alimento: descartarlo perdería también
// todo lo apuntado con él (los límites son los de clampPer100, los mismos que al crearlo).
function per100(v: unknown): Per100 | undefined {
  if (!isObj(v)) return undefined
  const fin = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : undefined)
  const kcal = fin(v.kcal), p = fin(v.p), c = fin(v.c), f = fin(v.f)
  if (kcal === undefined || p === undefined || c === undefined || f === undefined) return undefined
  return clampPer100({ kcal, p, c, f, ...optionals({ fiber: fin(v.fiber), sugar: fin(v.sugar), salt: fin(v.salt) }) })
}

function foodRef(v: unknown): FoodRef | undefined {
  if (!isObj(v)) return undefined
  const kind = oneOf(v.kind, ['basic', 'off', 'mine', 'quick'] as const)
  return kind && typeof v.id === 'string' ? { kind, id: v.id.slice(0, 60) } : undefined
}

function foodEntry(v: unknown): FoodEntry | undefined {
  if (!isObj(v) || !validDay(v.day)) return undefined
  const values = per100(v.per100), meal = oneOf(v.meal, ALL_MEALS), grams = clampGrams(v.grams)
  if (!values || !meal || grams === undefined) return undefined
  return { id: str(v.id, uid(), 50), day: v.day, meal, name: str(v.name, '', 120) || t('Alimento', 'Food'), grams, per100: values, ref: foodRef(v.ref), at: num(v.at, EPOCH_MIN, EPOCH_MAX, Date.now()) }
}

/** Un alimento propio revisado (también al recibirlo por enlace, lib/foodShare.ts). */
export const cleanMyFood = (v: unknown) => myFood(v)

function myFood(v: unknown): MyFood | undefined {
  if (!isObj(v)) return undefined
  const values = per100(v.per100)
  const name = str(v.name, '', 120)
  if (!values || !name) return undefined
  const portion = isObj(v.portion) && optNum(v.portion.g, 0.1, 5000) !== undefined ? { label: str(v.portion.label, '', 60), g: v.portion.g as number } : undefined
  return {
    id: str(v.id, uid(), 50), name, per100: values, source: v.source === 'off' || v.source === 'aesan' ? v.source : 'mine',
    ...(typeof v.brand === 'string' && v.brand ? { brand: v.brand.slice(0, 80) } : {}),
    ...(typeof v.barcode === 'string' && /^\d{8,14}$/.test(v.barcode) ? { barcode: v.barcode } : {}),
    ...(portion ? { portion } : {}),
    ...(recipe(v.recipe) ? { recipe: recipe(v.recipe) } : {}),
  }
}

function recipe(v: unknown): Recipe | undefined {
  if (!isObj(v)) return undefined
  const items = list(v.items, (x) => {
    if (!isObj(x)) return undefined
    const values = per100(x.per100), grams = clampGrams(x.grams)
    return values && grams !== undefined ? { name: str(x.name, '', 120) || t('Alimento', 'Food'), grams, per100: values, ref: foodRef(x.ref) } : undefined
  }, 60)
  if (!items.length) return undefined
  const cookedG = optNum(v.cookedG, 1, 50000)
  return { items, servings: num(v.servings, 1, 100, 1), ...(cookedG ? { cookedG } : {}) }
}

function savedMeal(v: unknown): SavedMeal | undefined {
  if (!isObj(v)) return undefined
  const items = list(v.items, (x) => {
    if (!isObj(x)) return undefined
    const values = per100(x.per100), grams = clampGrams(x.grams)
    return values && grams !== undefined ? { name: str(x.name, '', 120) || t('Alimento', 'Food'), grams, per100: values, ref: foodRef(x.ref) } : undefined
  }, 50)
  return items.length ? { id: str(v.id, uid(), 50), name: str(v.name, '', 80) || t('Comida', 'Meal'), items } : undefined
}

function nutrition(v: unknown): NutritionData {
  if (!isObj(v)) return { entries: [], foods: [], meals: [] }
  const prefs = planPrefs(v.prefs)
  const favs = list(v.favorites, (x) => (typeof x === 'string' && /^(basic|off|mine):.{1,60}$/.test(x) ? x : undefined), 60)
  const trainingDays = list(v.trainingDays, (x) => (validDay(x) ? x : undefined), 400)
  const restDays = list(v.restDays, (x) => (validDay(x) ? x : undefined), 400)
  return {
    entries: uniqueIds(list(v.entries, foodEntry, 50000)), foods: uniqueIds(list(v.foods, myFood, 2000)), meals: uniqueIds(list(v.meals, savedMeal, 200)),
    ...(prefs ? { prefs } : {}), ...(trainingDays.length ? { trainingDays } : {}), ...(restDays.length ? { restDays } : {}), ...(water(v.water) ? { water: water(v.water) } : {}),
    ...(week(v.week) ? { week: week(v.week) } : {}),
    ...(favs.length ? { favorites: favs } : {}),
    ...(supplementLog(v.supplements) ? { supplements: supplementLog(v.supplements) } : {}),
  }
}

function supplementLog(v: unknown): Record<string, string[]> | undefined {
  if (!isObj(v)) return undefined
  const out: Record<string, string[]> = {}
  for (const [day, names] of entries(v).slice(-2000)) {
    if (!validDay(day) || !Array.isArray(names)) continue
    const clean = names.filter((x): x is string => typeof x === 'string' && !!x.trim()).map((x) => x.trim().slice(0, 30)).slice(0, 12)
    if (clean.length) out[day] = clean
  }
  return Object.keys(out).length ? out : undefined
}

function week(v: unknown): NutritionData['week'] {
  if (!isObj(v) || !isObj(v.days)) return undefined
  const days: NonNullable<NutritionData['week']>['days'] = {}
  for (let i = 0; i < 7; i++) {
    const items = list((v.days as Record<string, unknown>)[i], (x) => {
      if (!isObj(x)) return undefined
      const values = per100(x.per100), grams = clampGrams(x.grams), meal = oneOf(x.meal, ALL_MEALS)
      return values && grams !== undefined && meal ? { meal, name: str(x.name, '', 120) || t('Alimento', 'Food'), grams, per100: values, ref: foodRef(x.ref) } : undefined
    }, 100)
    if (items.length) days[i] = items
  }
  return Object.keys(days).length ? { saved: num(v.saved, EPOCH_MIN, EPOCH_MAX, Date.now()), days } : undefined
}

function water(v: unknown): Record<string, number> | undefined {
  if (!isObj(v)) return undefined
  const out: Record<string, number> = {}
  for (const [day, n] of entries(v).slice(-2000)) if (validDay(day) && typeof n === 'number' && Math.round(n) > 0) out[day] = Math.min(40, Math.round(n))
  return Object.keys(out).length ? out : undefined
}

/** Lo aprendido para el menú propuesto (el menú del día no se copia: se rehace). */
function planPrefs(v: unknown): PlanPrefs | undefined {
  if (!isObj(v)) return undefined
  const dishes: PlanPrefs['dishes'] = {}, removed: PlanPrefs['removed'] = {}
  if (isObj(v.dishes)) for (const [id, x] of entries(v.dishes).slice(0, 500)) {
    if (id.length <= 400 && isObj(x)) dishes[id] = { yes: num(x.yes, 0, 10000, 0), no: num(x.no, 0, 10000, 0) }
  }
  if (isObj(v.removed)) for (const [key, n] of entries(v.removed).slice(0, 500)) {
    if (key.length <= 200) removed[key] = num(n, 0, 10000, 0)
  }
  return Object.keys(dishes).length || Object.keys(removed).length ? { dishes, removed } : undefined
}

function nutritionGoals(v: unknown): NutritionGoals | undefined {
  if (!isObj(v)) return undefined
  const kcal = optNum(v.kcal, 500, 10000), protein = optNum(v.protein, 0, 1000), carbs = optNum(v.carbs, 0, 1500), fat = optNum(v.fat, 0, 1000)
  if (kcal === undefined || protein === undefined || carbs === undefined || fat === undefined) return undefined
  return {
    kcal, protein, carbs, fat,
    sex: oneOf(v.sex, ['m', 'f'] as const), age: optNum(v.age, 10, 110), heightCm: optNum(v.heightCm, 100, 250),
    weightKg: optNum(v.weightKg, 25, 400), activity: optNum(v.activity, 1, 2.5), aim: oneOf(v.aim, ['lose', 'keep', 'gain'] as const),
    proteinPerKg: optNum(v.proteinPerKg, 1, 3.5),
    proteinOnly: v.proteinOnly === true ? true : undefined,
    adjust: optNum(v.adjust, -3000, 3000) || undefined,
  }
}

/** Convierte el contenido de un archivo en datos válidos, o lanza un error si no es una copia. */
export function parseBackup(text: string): AppData {
  if (text.length > MAX_BACKUP_BYTES) throw new Error(t('El archivo es demasiado grande.', 'The file is too large.'))
  const raw: unknown = JSON.parse(text)
  if (!isObj(raw) || !Array.isArray(raw.sessions) || !Array.isArray(raw.routines)) throw new Error(t('No es una copia de Serix.', 'This is not a Serix backup.'))
  // Una copia de una versión más nueva podría tener datos que esta no entiende: mejor no perderlos.
  if (typeof raw.version === 'number' && raw.version > DATA_VERSION) throw new Error(t('Esta copia es de una versión más nueva de Serix: recarga la app para actualizarla y vuelve a importarla.', 'This backup is from a newer version of Serix: reload the app to update it and import it again.'))
  // Una copia antigua pasa por las mismas migraciones que los datos guardados.
  return sanitize(runMigrations(raw))
}

function sanitize(raw: Record<string, unknown>): AppData {
  return {
    version: DATA_VERSION,
    routines: uniqueIds(list(raw.routines, routine, 1000)),
    sessions: uniqueIds(list(raw.sessions, session, 20000)),
    measurements: list(raw.measurements, measurement, 5000),
    exerciseNotes: exerciseNotes(raw.exerciseNotes),
    friends: list(raw.friends, cleanSnapshot, 200),
    challenges: list(raw.challenges, cleanChallenge, 100),
    customExercises: list(raw.customExercises, cleanCustomExercise, MAX_CUSTOM_EXERCISES),
    nutrition: nutrition(raw.nutrition),
    settings: settings(raw.settings),
  }
}
