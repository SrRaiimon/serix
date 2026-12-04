import type { TrainingGoal, TrainingLevel } from './generator'
import { MAIN_GROUPS } from './labels'

// Volumen semanal por grupo muscular, con una sola cuenta para el generador, el entrenador y Progreso › Músculos:
// si cada uno contaba a su manera, el programa recién creado salía «por debajo» en su propio análisis.

/** Ejercicios de gasto (escaladores, burpees, saltos): no son series de fuerza aunque tengan músculo. */
export const CONDITIONING_ONLY = /jump|burpee|climber|skater|jack|sprawl|high_knees|battling/i

/** Si un ejercicio cuenta como series de fuerza (el cardio y los saltos, no). */
export const countsForVolume = (exerciseId: string, category?: string) =>
  category !== 'cardio' && category !== 'plyometrics' && !CONDITIONING_ONLY.test(exerciseId)

/**
 * Lo que vale una serie para cada grupo: 1 si el músculo principal es del grupo y 0,5 si solo lo es alguno de los
 * secundarios, una vez por grupo. Antes cada secundario sumaba aparte: un remo (espalda alta, y dorsal de
 * secundario) contaba 1,5 series de espalda, y el programa salía con 22 donde había 14.
 */
export function groupShares(muscle: string, secondary: readonly string[]): number[] {
  const second = ownSecondary(muscle, secondary)
  return MAIN_GROUPS.map(([, muscles]) => (muscles.includes(muscle) ? 1 : second.some((m) => muscles.includes(m)) ? 0.5 : 0))
}

/**
 * Los secundarios que cuentan. En un remo o un jalón, el hombro secundario es el deltoides posterior, que tira:
 * contado como hombro y como empuje, los programas salían con el hombro «lleno» sin un solo ejercicio de hombro (y
 * el ajuste quitaba la elevación lateral) y con empuje de sobra en semanas sin ningún press.
 */
export function ownSecondary(muscle: string, secondary: readonly string[]): readonly string[] {
  return PULL_MUSCLES.includes(muscle) ? secondary.filter((m) => m !== 'delts') : secondary
}

/**
 * Series semanales orientativas por grupo según el objetivo (series efectivas, cerca del fallo). Perder grasa
 * pide casi lo de ganar músculo: en déficit, el volumen es lo que lo conserva. En fuerza, hasta 15: con los
 * press, el hombro suma mucho de rebote sin que sea de más. Quien empieza progresa con menos: de 6 a 16 (con 20,
 * un principiante de 6 días salía con 23 series de glúteo).
 */
export function weeklyRange(goal: TrainingGoal, level?: TrainingLevel): [min: number, max: number] {
  const [min, max]: [number, number] = goal === 'hypertrophy' ? [10, 20] : goal === 'fatLoss' ? [8, 20] : [6, 15]
  return level === 'beginner' ? [Math.min(min, 6), Math.min(max, 16)] : [min, max]
}

/** Índice del abdomen en MAIN_GROUPS. */
export const ABS_GROUP = MAIN_GROUPS.findIndex(([, muscles]) => muscles.includes('abs'))

/**
 * El rango de un grupo. El abdomen lo trabajan de rebote casi todos los básicos: sin mínimo en fuerza e
 * hipertrofia, y unas pocas series directas («Estar en forma», «Perder grasa»), con el mismo máximo.
 */
export function groupRange(goal: TrainingGoal, level: TrainingLevel | undefined, group: number): [min: number, max: number] {
  const [min, max] = weeklyRange(goal, level)
  return group === ABS_GROUP ? [goal === 'general' || goal === 'fatLoss' ? 4 : 0, max] : [min, max]
}

/** Músculos de empuje y de tirón, para Progreso › Equilibrio y el generador. */
export const PUSH_MUSCLES = ['pectorals', 'delts', 'triceps']
export const PULL_MUSCLES = ['lats', 'upper-back', 'biceps', 'traps']

/**
 * El músculo principal a efectos de empuje y tirón en Equilibrio. El deltoides posterior (face pull, pájaros: hombro con
 * la espalda alta de secundario) tira: contado como empuje, el consejo de «añade face pull» lo empeoraba. El generador
 * (pushPullShares) lo sigue contando como empuje, que es más exigente: así sus programas llevan remos de verdad.
 */
// Por el nombre: con la regla de «hombro con espalda de secundario», un press Z o una elevación en Y salían como tirón.
export const pushPullMuscle = (muscle: string, exerciseId: string) =>
  muscle === 'delts' && /rear|reverse.*fly|face.?pull|pull.?apart|back.?fly/i.test(exerciseId) && !/press/i.test(exerciseId) ? 'upper-back' : muscle

/**
 * Lo que vale una serie para [empuje, tirón]: 1 el músculo principal y 0,5 cada secundario (como Equilibrio), sin el
 * deltoides posterior de los tirones (ownSecondary).
 */
export function pushPullShares(muscle: string, secondary: readonly string[]): [push: number, pull: number] {
  const second = ownSecondary(muscle, secondary)
  const share = (list: string[]) => (list.includes(muscle) ? 1 : 0) + second.filter((m) => m !== muscle && list.includes(m)).length * 0.5
  return [share(PUSH_MUSCLES), share(PULL_MUSCLES)]
}
