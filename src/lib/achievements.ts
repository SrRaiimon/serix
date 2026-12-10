import { pausedWeek, type Pause } from './pause'
import { startOfWeek, toKg, type Unit } from './format'
import { e1rm, exerciseVolume, loadSets, STREAK_MILESTONES, streakWeeks } from './stats'
import { dayKey, dayStatus, dayTotals, shiftDay, type FoodEntry, type NutritionGoals } from './nutrition'
import { challengeResult, type Challenge } from './friends'
import type { Measurement, Session } from './store'

// Logros calculados a partir del historial (no se guardan: siempre salen de los datos). Cada logro
// sabe en qué entrenamiento se consiguió, para avisar en el resumen al terminar.

export type AchievementGroup = 'consistency' | 'volume' | 'records' | 'strength' | 'variety' | 'time' | 'food' | 'body' | 'challenges'

export interface AchievementDef {
  id: string
  group: AchievementGroup
  title: [es: string, en: string]
  detail: [es: string, en: string]
}

export interface AchievementState extends AchievementDef {
  /** Fecha y entrenamiento en que se consiguió; sin valor = pendiente. */
  unlockedAt?: number
  sessionId?: string
  /** Progreso hacia el objetivo (pendientes medibles). */
  progress?: [current: number, target: number]
}

const BENCH = new Set(['Barbell_Bench_Press_-_Medium_Grip', 'Wide-Grip_Barbell_Bench_Press', 'Close-Grip_Barbell_Bench_Press', 'Bench_Press_-_Powerlifting'])
const SQUAT = new Set(['Barbell_Squat', 'Barbell_Full_Squat', 'Front_Barbell_Squat', 'Olympic_Squat'])
const DEADLIFT = new Set(['Barbell_Deadlift', 'Sumo_Deadlift', 'Trap_Bar_Deadlift'])
// Sin las de impulso (kipping) ni las asistidas: son dominadas y fondos estrictos.
const PULLUPS = new Set(['Pullups', 'Chin-Up', 'V-Bar_Pullup', 'Wide-Grip_Rear_Pull-Up', 'Weighted_Pull_Ups'])
const DIPS = new Set(['Dips_-_Chest_Version', 'Dips_-_Triceps_Version', 'Parallel_Bar_Dip', 'Ring_Dips'])

// Los escalones de cada serie.
const SESSIONS = [1, 10, 25, 50, 100, 250, 500, 1000]
const STREAKS = STREAK_MILESTONES
const TONNES = [10, 100, 500, 1000, 2500, 5000]
const RECORDS = [10, 50, 100, 250]
const VARIETY = [25, 50, 100]
const BIG3 = new Set([...BENCH, ...SQUAT, ...DEADLIFT])

/** Peso corporal registrado más reciente en esa fecha (kg). */
function bodyWeightAt(measurements: Measurement[], at: number): number | undefined {
  let best: Measurement | undefined
  for (const m of measurements) if (m.weight !== undefined && m.date <= at && (!best || m.date > best.date)) best = m
  return best?.weight
}

export function achievementDefs(unit: Unit): AchievementDef[] {
  // Los umbrales de peso se dicen en la unidad de cada uno (100 kg o 225 lb, etc.).
  const club = unit === 'kg' ? [100, 140] : [225, 315]
  return [
    ...SESSIONS.map((n): AchievementDef => ({
      id: `sessions-${n}`, group: 'consistency',
      title: n === 1 ? ['Primer entrenamiento', 'First workout'] : [`${n.toLocaleString('es-ES')} entrenamientos`, `${n.toLocaleString('en-GB')} workouts`],
      detail: n === 1 ? ['Termina tu primer entrenamiento.', 'Finish your first workout.'] : [`Completa ${n} entrenamientos.`, `Complete ${n} workouts.`],
    })),
    ...STREAKS.map((n): AchievementDef => ({
      id: `streak-${n}`, group: 'consistency',
      title: [`Racha de ${n} semanas`, `${n}-week streak`],
      detail: [`Entrena al menos una vez a la semana durante ${n} semanas seguidas.`, `Train at least once a week for ${n} weeks in a row.`],
    })),
    ...TONNES.map((n): AchievementDef => ({
      id: `volume-${n}`, group: 'volume',
      title: [`${n.toLocaleString('es-ES')} toneladas`, `${n.toLocaleString('en-GB')} tonnes`],
      detail: [`Levanta ${n.toLocaleString('es-ES')} toneladas en total (peso × repeticiones).`, `Lift ${n.toLocaleString('en-GB')} tonnes in total (weight × reps).`],
    })),
    ...RECORDS.map((n): AchievementDef => ({
      id: `records-${n}`, group: 'records',
      title: [`${n} récords`, `${n} records`],
      detail: [`Bate ${n} récords personales.`, `Break ${n} personal records.`],
    })),
    {
      id: 'club-1', group: 'strength',
      title: [`Club de los ${club[0]} ${unit}`, `${club[0]} ${unit} club`],
      detail: [`Una serie de ${club[0]} ${unit} o más en press de banca, sentadilla o peso muerto.`, `A set of ${club[0]} ${unit} or more on bench press, squat or deadlift.`],
    },
    {
      id: 'club-2', group: 'strength',
      title: [`Club de los ${club[1]} ${unit}`, `${club[1]} ${unit} club`],
      detail: [`Una serie de ${club[1]} ${unit} o más en sentadilla o peso muerto.`, `A set of ${club[1]} ${unit} or more on squat or deadlift.`],
    },
    {
      id: 'bench-bodyweight', group: 'strength',
      title: ['Tu peso en banca', 'Bodyweight bench'],
      detail: ['Una serie de press de banca con tu peso corporal (según tus medidas).', 'A bench press set with your body weight (from your measurements).'],
    },
    {
      id: 'deadlift-double', group: 'strength',
      title: ['Doble de tu peso', 'Double bodyweight'],
      detail: ['Una serie de peso muerto con el doble de tu peso corporal.', 'A deadlift set with twice your body weight.'],
    },
    {
      id: 'pullup-1', group: 'strength',
      title: ['Primera dominada', 'First pull-up'],
      detail: ['Una dominada sin ayuda ni impulso.', 'One strict, unassisted pull-up.'],
    },
    {
      id: 'pullup-10', group: 'strength',
      title: ['10 dominadas seguidas', '10 pull-ups in a row'],
      detail: ['10 dominadas sin ayuda en una serie.', '10 unassisted pull-ups in one set.'],
    },
    {
      id: 'dip-1', group: 'strength',
      title: ['Primer fondo', 'First dip'],
      detail: ['Un fondo en paralelas o anillas sin ayuda.', 'One unassisted dip on bars or rings.'],
    },
    {
      id: 'dip-10', group: 'strength',
      title: ['10 fondos seguidos', '10 dips in a row'],
      detail: ['10 fondos sin ayuda en una serie.', '10 unassisted dips in one set.'],
    },
    ...VARIETY.map((n): AchievementDef => ({
      id: `variety-${n}`, group: 'variety',
      title: [`${n} ejercicios distintos`, `${n} different exercises`],
      detail: [`Has probado ${n} ejercicios diferentes.`, `You have tried ${n} different exercises.`],
    })),
    {
      id: 'early-bird', group: 'time',
      title: ['Madrugador', 'Early bird'],
      detail: ['Un entrenamiento que empezó antes de las 7 de la mañana.', 'A workout that started before 7 am.'],
    },
    {
      id: 'night-owl', group: 'time',
      title: ['Nocturno', 'Night owl'],
      detail: ['Un entrenamiento que empezó a las 10 de la noche o más tarde.', 'A workout that started at 10 pm or later.'],
    },
  ]
}

export function achievements(sessions: Session[], measurements: Measurement[], unit: Unit, pauses?: Pause[]): AchievementState[] {
  const states = new Map<string, AchievementState>(achievementDefs(unit).map((d) => [d.id, { ...d }]))
  const unlock = (id: string, s: Session) => {
    const a = states.get(id)
    if (a && a.unlockedAt === undefined) {
      a.unlockedAt = s.end ?? s.start
      a.sessionId = s.id
    }
  }
  const club = (unit === 'kg' ? [100, 140] : [225, 315]).map((v) => toKg(v, unit) - 1e-6)
  const sorted = sessions.filter((s) => s.end !== undefined).sort((a, b) => a.start - b.start)
  const weeks = new Set<number>()
  const best = new Map<string, number>()
  const exercises = new Set<string>()
  const topReps = { pullup: 0, dip: 0 }
  let volume = 0
  let recordCount = 0
  let streak = 0
  let lastWeek: number | undefined

  sorted.forEach((s, i) => {
    const n = i + 1
    for (const target of SESSIONS) if (n === target) unlock(`sessions-${target}`, s)

    // Racha: semanas seguidas (de lunes a domingo) con algún entrenamiento.
    const week = startOfWeek(s.start).getTime()
    if (!weeks.has(week)) {
      weeks.add(week)
      const previous = new Date(week)
      previous.setDate(previous.getDate() - 7)
      // Las semanas de pausa entre medias no cortan la racha.
      while (previous.getTime() !== lastWeek && pausedWeek(pauses, previous.getTime())) previous.setDate(previous.getDate() - 7)
      streak = lastWeek === previous.getTime() ? streak + 1 : 1
      lastWeek = week
      for (const target of STREAKS) if (streak >= target) unlock(`streak-${target}`, s)
    }

    const hour = new Date(s.start).getHours()
    if (hour < 7) unlock('early-bird', s)
    if (hour >= 22) unlock('night-owl', s)

    const bodyWeight = bodyWeightAt(measurements, s.start)
    // El mejor 1RM de cada ejercicio en este entreno (con el ejercicio en dos bloques cuenta una vez, como los récords del resumen).
    const sessionTop = new Map<string, number>()
    for (const e of s.exercises) {
      const sets = loadSets(e)
      if (!sets.length) continue
      exercises.add(e.exerciseId)
      const strict = PULLUPS.has(e.exerciseId) ? 'pullup' : DIPS.has(e.exerciseId) ? 'dip' : undefined
      if (strict && !e.assisted) {
        const reps = Math.max(0, ...sets.map((x) => x.reps))
        topReps[strict] = Math.max(topReps[strict], reps)
        if (reps >= 1) unlock(`${strict}-1`, s)
        if (reps >= 10) unlock(`${strict}-10`, s)
      }
      volume += exerciseVolume(e)
      for (const x of sets) {
        if (x.reps <= 0 || x.weight <= 0) continue
        if (BIG3.has(e.exerciseId) && x.weight >= club[0]) unlock('club-1', s)
        if ((SQUAT.has(e.exerciseId) || DEADLIFT.has(e.exerciseId)) && x.weight >= club[1]) unlock('club-2', s)
        if (bodyWeight && BENCH.has(e.exerciseId) && x.weight >= bodyWeight) unlock('bench-bodyweight', s)
        if (bodyWeight && DEADLIFT.has(e.exerciseId) && x.weight >= 2 * bodyWeight) unlock('deadlift-double', s)
      }
      // Récord: mejora del mejor 1RM estimado del ejercicio (la primera vez no cuenta).
      // Como los récords del resumen (newRecords): sin carga no hay marca, y el primer entreno con peso no es récord.
      const top = Math.max(...sets.map((x) => e1rm(x.weight, x.reps)))
      if (top) sessionTop.set(e.exerciseId, Math.max(top, sessionTop.get(e.exerciseId) ?? 0))
    }
    for (const [id, top] of sessionTop) {
      const prev = best.get(id)
      if (prev !== undefined && top > prev + 0.01) recordCount++
      if (prev === undefined || top > prev) best.set(id, top)
    }
    for (const target of TONNES) if (volume >= target * 1000) unlock(`volume-${target}`, s)
    for (const target of RECORDS) if (recordCount >= target) unlock(`records-${target}`, s)
    for (const target of VARIETY) if (exercises.size >= target) unlock(`variety-${target}`, s)
  })

  // Progreso de los pendientes medibles.
  const progress: Record<string, [number, number]> = {}
  for (const target of SESSIONS) progress[`sessions-${target}`] = [sorted.length, target]
  // La racha actual (si ya se cortó, empieza de cero), no la última que hubo.
  const current = streakWeeks(sorted, Date.now(), pauses)
  for (const target of STREAKS) progress[`streak-${target}`] = [current, target]
  for (const target of TONNES) progress[`volume-${target}`] = [Math.floor(volume / 1000), target]
  for (const target of RECORDS) progress[`records-${target}`] = [recordCount, target]
  for (const target of VARIETY) progress[`variety-${target}`] = [exercises.size, target]
  progress['pullup-10'] = [topReps.pullup, 10]
  progress['dip-10'] = [topReps.dip, 10]
  for (const a of states.values()) if (a.unlockedAt === undefined && progress[a.id]) a.progress = progress[a.id]
  return [...states.values()]
}

// MARK: Comida

const FOOD_DEFS: AchievementDef[] = [
  { id: 'food-first', group: 'food', title: ['Primer día apuntado', 'First day logged'], detail: ['Apuntaste lo que comiste por primera vez.', 'You logged your food for the first time.'] },
  ...[7, 30].map((n): AchievementDef => ({
    id: `food-streak-${n}`, group: 'food',
    title: [`${n} días seguidos apuntando`, `${n} days logging in a row`],
    detail: [`Apuntaste lo que comiste ${n} días seguidos.`, `You logged your food ${n} days in a row.`],
  })),
  ...[10, 50].map((n): AchievementDef => ({
    id: `food-protein-${n}`, group: 'food',
    title: [`Proteína: ${n} días`, `Protein: ${n} days`],
    detail: [`Llegaste a tu proteína (al menos un 90 %) ${n} días.`, `You hit your protein (at least 90%) on ${n} days.`],
  })),
  ...[20, 100].map((n): AchievementDef => ({
    id: `food-target-${n}`, group: 'food',
    title: [`En tu objetivo: ${n} días`, `On target: ${n} days`],
    detail: [`${n} días con las calorías dentro de tu objetivo (±10 %).`, `${n} days with calories within your goal (±10%).`],
  })),
]

/**
 * Logros de comida a partir de los días apuntados. La proteína y las calorías se miden con el objetivo
 * de cada día (`goalsOf`); sin objetivo, solo cuentan los de apuntar.
 */
export function foodAchievements(entries: FoodEntry[], goalsOf: (day: string) => NutritionGoals | undefined): AchievementState[] {
  const states = new Map<string, AchievementState>(FOOD_DEFS.map((d) => [d.id, { ...d }]))
  const unlock = (id: string, day: string) => {
    const a = states.get(id)
    if (a && a.unlockedAt === undefined) a.unlockedAt = new Date(`${day}T12:00:00`).getTime()
  }
  const byDay = new Map<string, FoodEntry[]>()
  for (const e of entries) byDay.set(e.day, [...(byDay.get(e.day) ?? []), e])
  const days = [...byDay.keys()].sort()
  let streak = 0
  let protein = 0
  let target = 0
  days.forEach((day, i) => {
    if (i === 0) unlock('food-first', day)
    streak = i > 0 && shiftDay(days[i - 1], 1) === day ? streak + 1 : 1
    for (const n of [7, 30]) if (streak >= n) unlock(`food-streak-${n}`, day)
    const goals = goalsOf(day)
    // El día de hoy aún no ha terminado: «en objetivo» a mediodía podía dejar de estarlo por la noche (el logro salía y se iba).
    if (!goals || day === dayKey()) return
    const v = dayTotals(byDay.get(day)!)
    if (v.p >= goals.protein * 0.9) protein++
    if (!goals.proteinOnly && dayStatus(v, goals) === 'met') target++
    for (const n of [10, 50]) if (protein >= n) unlock(`food-protein-${n}`, day)
    for (const n of [20, 100]) if (target >= n) unlock(`food-target-${n}`, day)
  })
  // La racha actual: si ayer no se apuntó nada (y hoy tampoco), empieza de cero.
  const today = dayKey()
  const current = days.length && (days.at(-1) === today || days.at(-1) === shiftDay(today, -1)) ? streak : 0
  const progress: Record<string, [number, number]> = {
    'food-first': [days.length ? 1 : 0, 1], 'food-streak-7': [current, 7], 'food-streak-30': [current, 30],
    'food-protein-10': [protein, 10], 'food-protein-50': [protein, 50], 'food-target-20': [target, 20], 'food-target-100': [target, 100],
  }
  for (const a of states.values()) if (a.unlockedAt === undefined) a.progress = progress[a.id]
  return [...states.values()]
}

// MARK: Cuerpo y retos

const BODY_DEFS: AchievementDef[] = [
  { id: 'body-first', group: 'body', title: ['Primera medida', 'First measurement'], detail: ['Apuntaste tu peso o una medida por primera vez.', 'You logged your weight or a measurement for the first time.'] },
  { id: 'body-months', group: 'body', title: ['Tres meses midiendo', 'Three months measuring'], detail: ['Al menos un registro en tres meses seguidos.', 'At least one entry in three months in a row.'] },
  { id: 'photo-first', group: 'body', title: ['Primera foto', 'First photo'], detail: ['Guardaste tu primera foto de progreso.', 'You saved your first progress photo.'] },
]

export function bodyAchievements(measurements: Measurement[], firstPhotoAt?: number): AchievementState[] {
  const states = new Map<string, AchievementState>(BODY_DEFS.map((d) => [d.id, { ...d }]))
  const dates = measurements.map((m) => m.date).filter((d) => d <= Date.now() + 864e5).sort((a, b) => a - b)
  if (dates.length) states.get('body-first')!.unlockedAt = dates[0]
  if (firstPhotoAt) states.get('photo-first')!.unlockedAt = firstPhotoAt
  let run = 0
  let best = 0
  let last: number | undefined
  for (const date of dates) {
    const d = new Date(date)
    const month = d.getFullYear() * 12 + d.getMonth()
    if (month === last) continue
    run = month - 1 === last ? run + 1 : 1
    last = month
    best = Math.max(best, run)
    const a = states.get('body-months')!
    if (run >= 3 && a.unlockedAt === undefined) a.unlockedAt = date
  }
  const months = states.get('body-months')!
  if (months.unlockedAt === undefined) months.progress = [best ? run : 0, 3]
  return [...states.values()]
}

const CHALLENGE_DEFS: AchievementDef[] = [
  { id: 'challenge-done', group: 'challenges', title: ['Primer reto terminado', 'First challenge finished'], detail: ['Llegaste al final de un reto habiendo sumado.', 'You reached the end of a challenge having scored.'] },
  { id: 'challenge-win', group: 'challenges', title: ['Primer reto ganado', 'First challenge won'], detail: ['Quedaste primero contra al menos un amigo, o tu equipo cumplió el objetivo.', 'You finished first against at least one friend, or your team reached the goal.'] },
]

export function challengeAchievements(challenges: Challenge[]): AchievementState[] {
  const states = new Map<string, AchievementState>(CHALLENGE_DEFS.map((d) => [d.id, { ...d }]))
  for (const c of [...challenges].sort((a, b) => a.end - b.end)) {
    const r = challengeResult(c)
    if (!r || r.value <= 0) continue
    states.get('challenge-done')!.unlockedAt ??= c.end
    if (c.team ? r.completed : r.medal === 'gold') states.get('challenge-win')!.unlockedAt ??= c.end
  }
  return [...states.values()]
}
