import type { Catalog, Exercise } from './catalog'
import { t } from './i18n'
import { isIsolation } from './isolation'
import { MAIN_GROUPS } from './labels'
import { latestWeight } from './nutrition'
import { defaultTracking, exerciseSeconds, programSeconds } from './tracking'
import type { Progression } from './store'
import { ABS_GROUP, countsForVolume, groupRange, groupShares, PUSH_MUSCLES, pushPullShares } from './volume'
import { fullBodyA, fullBodyB, fullBodyC, legsA, legsB, lowerA, lowerB, pullA, pullB, pushA, pushB, slots, strengthLowerB, strengthUpperB, T, upperA, upperB, type Kind, type Slot, type SlotName, type Template } from './generatorSlots'

export type TrainingGoal = 'hypertrophy' | 'strength' | 'fatLoss' | 'general'
export type TrainingLevel = 'beginner' | 'intermediate' | 'advanced'
export type EquipmentProfile = 'gym' | 'dumbbells' | 'home' | 'kettlebell' | 'bands' | 'suspension' | 'bodyweight'

// Los textos son getters para que salgan en el idioma actual cada vez que se leen.
export const goals: { id: TrainingGoal; label: string; short: string; detail: string }[] = [
  { id: 'hypertrophy', get label() { return t('Ganar músculo', 'Build muscle') }, get short() { return t('Hipertrofia', 'Hypertrophy') }, get detail() { return t('Series de 6-15 repeticiones y volumen moderado-alto.', 'Sets of 6-15 reps and moderate-to-high volume.') } },
  { id: 'strength', get label() { return t('Ganar fuerza', 'Get stronger') }, get short() { return t('Fuerza', 'Strength') }, get detail() { return t('Básicos pesados a pocas repeticiones y descansos largos.', 'Heavy compound lifts, low reps and long rests.') } },
  { id: 'fatLoss', get label() { return t('Perder grasa', 'Lose fat') }, get short() { return t('Definición', 'Fat loss') }, get detail() { return t('Básicos pesados para conservar músculo, accesorios con menos descanso y algo de cardio.', 'Heavy compound lifts to keep muscle, accessories with shorter rests and some cardio.') } },
  { id: 'general', get label() { return t('Estar en forma', 'Get fit') }, get short() { return t('Salud', 'Fitness') }, get detail() { return t('Un poco de todo para moverte mejor y sentirte bien.', 'A bit of everything to move better and feel good.') } },
]

export const levels: { id: TrainingLevel; label: string; detail: string }[] = [
  { id: 'beginner', get label() { return t('Principiante', 'Beginner') }, get detail() { return t('Menos de 6 meses entrenando con regularidad.', 'Less than 6 months of regular training.') } },
  { id: 'intermediate', get label() { return t('Intermedio', 'Intermediate') }, get detail() { return t('Entre 6 meses y 2 años entrenando.', 'Between 6 months and 2 years of training.') } },
  { id: 'advanced', get label() { return t('Avanzado', 'Advanced') }, get detail() { return t('Más de 2 años y dominas la técnica de los básicos.', 'Over 2 years and solid technique on the main lifts.') } },
]

export const equipmentProfiles: { id: EquipmentProfile; label: string; detail: string; allowed: string[] }[] = [
  { id: 'gym', get label() { return t('Gimnasio completo', 'Full gym') }, get detail() { return t('Barras, máquinas, poleas y mancuernas.', 'Barbells, machines, cables and dumbbells.') }, allowed: ['barbell', 'dumbbell', 'cable', 'machine', 'bodyweight', 'band', 'kettlebell', 'ez-bar', 'medicine-ball', 'exercise-ball', 'suspension', 'smith', 'landmine', 'trap-bar'] },
  { id: 'dumbbells', get label() { return t('Mancuernas y banco', 'Dumbbells and bench') }, get detail() { return t('En casa o en un gimnasio pequeño, con pesos que puedas cambiar.', 'At home or in a small gym, with adjustable weights.') }, allowed: ['dumbbell', 'bodyweight'] },
  { id: 'home', get label() { return t('Casa: mancuernas, bandas y pesas rusas', 'Home: dumbbells, bands and kettlebells') }, get detail() { return t('Si tienes varias cosas en casa: se mezclan en el programa. Sin ejercicios que pidan banco.', 'If you have several things at home: they are mixed in the program. No exercises that need a bench.') }, allowed: ['dumbbell', 'band', 'kettlebell', 'bodyweight'] },
  { id: 'kettlebell', get label() { return t('Pesas rusas (kettlebells)', 'Kettlebells') }, get detail() { return t('Una o varias pesas rusas.', 'One or more kettlebells.') }, allowed: ['kettlebell', 'bodyweight'] },
  { id: 'bands', get label() { return t('Bandas elásticas', 'Resistance bands') }, get detail() { return t('Gomas de varias resistencias, para casa o de viaje.', 'Bands of several strengths, for home or travel.') }, allowed: ['band', 'bodyweight'] },
  { id: 'suspension', get label() { return t('Suspensión (TRX)', 'Suspension (TRX)') }, get detail() { return t('Cintas de suspensión con un anclaje seguro, en casa o en el gimnasio.', 'Suspension straps with a secure anchor, at home or in the gym.') }, allowed: ['suspension', 'bodyweight'] },
  { id: 'bodyweight', get label() { return t('Solo peso corporal', 'Bodyweight only') }, get detail() { return t('Sin material: en casa, en un parque o de viaje.', 'No equipment: at home, in a park or on the road.') }, allowed: ['bodyweight'] },
]

export const goalInfo = (g: TrainingGoal) => goals.find((x) => x.id === g)!
export const levelInfo = (l: TrainingLevel) => levels.find((x) => x.id === l)!
export const equipmentInfo = (e: EquipmentProfile) => equipmentProfiles.find((x) => x.id === e)!

export interface GeneratorConfig {
  goal: TrainingGoal
  level: TrainingLevel
  days: number
  minutes: number
  equipment: EquipmentProfile
  /** Barra de dominadas en casa (en el gimnasio se da por hecha). */
  pullupBar?: boolean
  /** Sin saltos también si no empiezas: con obesidad el impacto castiga rodillas y tobillos. */
  noImpact?: boolean
}

export interface GeneratedExercise {
  exercise: Exercise
  sets: number
  repsMin: number
  repsMax: number
  rest: number
  /** Sin valor: doble progresión (en los de peso y repeticiones). */
  progression?: Progression
  trainingMax?: number
}

export interface GeneratedProgram {
  name: string
  summary: string
  days: { name: string; exercises: GeneratedExercise[] }[]
  /** Cuando con ese tiempo no se llega: se dice antes de guardar el programa, no a las dos semanas en Progreso. */
  warning?: string
  /** Cuando los días salen bastante más cortos que el tiempo elegido: por qué. */
  note?: string
}

export { STAPLES } from './generatorSlots'

/** Desde cuántos grupos por debajo de su mínimo se avisa (sin contar el abdomen). */
const SHORT_GROUPS_WARNING = 4

/** Grupos (índices de MAIN_GROUPS) que se quedan por debajo de su mínimo semanal. */
function shortGroups(days: GeneratedProgram['days'], c: GeneratorConfig) {
  const v = new Array<number>(MAIN_GROUPS.length).fill(0)
  for (const d of days) for (const x of d.exercises) {
    if (countsForVolume(x.exercise.id, x.exercise.category)) groupShares(x.exercise.muscle, x.exercise.secondaryMuscles).forEach((s, g) => { v[g] += s * x.sets })
  }
  return v.flatMap((x, g) => (g !== ABS_GROUP && x < groupRange(c.goal, c.level, g)[0] - 1e-9 ? [g] : []))
}

/** Con menos de 60 minutos y 3 días o más, el pecho o el femoral pueden quedar algo cortos sin llegar al aviso
 * general: se dice, para que no lo descubra luego en Progreso. Con 60 minutos llegan (lo comprueba el barrido). */
function shortNote(days: GeneratedProgram['days'], c: GeneratorConfig): string | undefined {
  if (c.minutes >= 60 || c.days < 3) return undefined
  const short = shortGroups(days, c).map((g) => MAIN_GROUPS[g][1])
  const chest = short.some((m) => m.includes('pectorals'))
  const hams = short.some((m) => m.includes('hamstrings'))
  if (chest && hams) return t('Con este tiempo, el pecho y el femoral quedan algo por debajo de las series recomendadas. Con días de 60 minutos llegan.', 'With this much time, chest and hamstrings stay a bit below the recommended sets. With 60-minute days they get there.')
  if (chest) return t('Con este tiempo, el pecho queda algo por debajo de las series recomendadas. Con días de 60 minutos llega.', 'With this much time, chest stays a bit below the recommended sets. With 60-minute days it gets there.')
  if (hams) return t('Con este tiempo, el femoral queda algo por debajo de las series recomendadas. Con días de 60 minutos llega.', 'With this much time, hamstrings stay a bit below the recommended sets. With 60-minute days they get there.')
  return undefined
}

function split(c: GeneratorConfig): [string, Template[]] {
  if (c.days <= 2) return [t('Cuerpo completo', 'Full body'), [fullBodyA, fullBodyB]]
  // Con 3 días, cuerpo completo también para avanzados: cada músculo dos o tres veces por semana. El empuje / tirón /
  // pierna de 3 días entrena cada uno una sola vez (pecho a 9,5 series en 60 min); sigue en la biblioteca.
  if (c.days === 3) return [t('Cuerpo completo', 'Full body'), [fullBodyA, fullBodyB, fullBodyC]]
  if (c.days === 4) return [t('Torso / Pierna', 'Upper / Lower'), c.goal === 'strength' ? [upperA, lowerA, strengthUpperB, strengthLowerB] : [upperA, lowerA, upperB, lowerB]]
  // Principiante con 5-6 días: torso y pierna más días de cuerpo completo suave, en vez de PPL a diario. Igual sin
  // gimnasio con «Estar en forma» o fuerza: con su máximo de 15 series por grupo, el PPL de 6 días dejaba días de
  // tirón de 2 ejercicios y 21 minutos.
  if (c.days >= 5 && (c.level === 'beginner' || (c.equipment !== 'gym' && (c.goal === 'general' || c.goal === 'strength')))) {
    // Con 6, los días con bisagra (Pierna A y B, Cuerpo completo B) nunca seguidos, tampoco del último al primero:
    // Pierna B y Cuerpo completo B iban juntos (peso muerto y rumano en días seguidos).
    // Con 6, los días con bisagra (Cuerpo completo B, Pierna A y B) en días alternos y sin tres de press seguidos
    // (Torso B, Cuerpo completo B y C lo eran). Del último al primero va el día de descanso.
    return [t('Torso / Pierna + Cuerpo completo', 'Upper / Lower + Full body'), c.days >= 6 ? [fullBodyB, upperA, lowerA, upperB, lowerB, fullBodyC] : [upperA, lowerA, fullBodyC, upperB, lowerB]]
  }
  if (c.days === 5) return [t('Híbrido PPL + Torso / Pierna', 'PPL + Upper / Lower hybrid'), [pushA, pullA, legsA, upperB, lowerB]]
  return [t('Empuje / Tirón / Pierna ×2', 'Push / Pull / Legs ×2'), [pushA, pullA, legsA, pushB, pullB, legsB]]
}

/** El reparto semanal que saldrá con esta configuración («Torso / Pierna») y cuántos días distintos tiene. */
export function splitPreview(c: GeneratorConfig): { name: string; days: number } {
  const [name, templates] = split(c)
  return { name, days: templates.length }
}

/** Ejercicios por sesión según los minutos (lo enseña el cuestionario). */
export function exerciseCount(minutes: number) {
  if (minutes < 40) return 4
  if (minutes < 55) return 5
  if (minutes < 70) return 6
  if (minutes < 85) return 7
  return 8
}

/** Tope de series de fuerza por sesión al rellenar el tiempo, por nivel. */
const MAX_DAY_SETS: Record<TrainingLevel, number> = { beginner: 18, intermediate: 24, advanced: 28 }

/** Tope de series de un mismo músculo principal en una sesión. */
export const MAX_SETS_PER_SESSION = 10

const SCHEMES: Record<TrainingGoal, Record<Kind, [number, number, number, number]>> = {
  strength: { compound: [4, 3, 5, 180], accessory: [3, 6, 10, 120], core: [3, 12, 15, 60], conditioning: [3, 10, 15, 45] },
  hypertrophy: { compound: [4, 6, 10, 120], accessory: [3, 10, 15, 75], core: [3, 12, 15, 60], conditioning: [3, 10, 15, 45] },
  // Perder grasa: en déficit, los básicos siguen pesados (es lo que conserva el músculo); el gasto
  // extra lo ponen los accesorios con menos descanso y el bloque de acondicionamiento.
  fatLoss: { compound: [3, 6, 10, 120], accessory: [3, 10, 15, 60], core: [3, 12, 15, 45], conditioning: [3, 15, 20, 30] },
  general: { compound: [3, 8, 12, 90], accessory: [3, 10, 15, 60], core: [3, 12, 15, 60], conditioning: [3, 10, 15, 45] },
}

/**
 * Cómo serán las series con este objetivo (lo enseña el cuestionario): repeticiones de los básicos a los
 * accesorios y el descanso de los básicos.
 */
export function goalPreview(goal: TrainingGoal): { repsMin: number; repsMax: number; rest: number; cardio: boolean } {
  const [, repsMin, , rest] = SCHEMES[goal].compound
  const [, , repsMax] = SCHEMES[goal].accessory
  return { repsMin, repsMax, rest, cardio: goal === 'fatLoss' }
}

function scheme(kind: Kind, c: GeneratorConfig) {
  const table = SCHEMES
  let [sets, repsMin, repsMax, rest] = table[c.goal][kind]
  if (c.level === 'beginner' && (kind === 'compound' || kind === 'accessory')) sets = Math.max(2, sets - 1)
  if (c.level === 'advanced' && kind === 'compound') sets += 1
  // «Perder grasa» avanzado: más densidad (accesorios y core con 15 s menos de descanso). En el mismo tiempo
  // caben más series; si no, con los minutos llenos, intermedio y avanzado salían idénticos.
  if (c.goal === 'fatLoss' && c.level === 'advanced' && (kind === 'accessory' || kind === 'core')) rest = Math.max(30, rest - 15)
  return { sets, repsMin, repsMax, rest }
}

/** Necesitan una barra de dominadas (o algo de donde colgarse, también el remo invertido): solo con gimnasio o barra. */
const NEEDS_BAR = /pull[-_]?up|chin[-_]?up|chest_to_bar|hanging|muscle.?up|toes.?to.?bar|inverted_row/i
/** Flexiones más duras que la normal (pies elevados, pica, manos juntas). */
const HARD_PUSHUP = /^(Decline_Push-Up|Pike_Push_Up|Push-Ups_With_Feet_Elevated|Push-Ups_-_Close_Triceps_Position|Archer_Push_Up)$/
/** Demasiado para empezar aunque el catálogo los ponga de nivel básico: dominadas, nórdico, pistol, pino. */
const HARD_START = /^(Isometric_Wipers|Pullups|Chin-Up|Kipping_Pull_Up|Chest_To_Bar_Pull_Up|Floor_Glute-Ham_Raise|Natural_Glute_Ham_Raise|Pistol_Squat|Handstand_Push-Ups|Wall_Walk)$/
/** Con carga a mano, la sentadilla o el puente sin peso no son un básico (se quedan para quien entrena solo con su cuerpo). */
const UNLOADED_SQUAT = /^(Bodyweight_Squat|Wall_Sit|Single_Leg_Glute_Bridge)$/
/** Básicos pesados que cargan la columna: uno por día como mucho. */
export const HEAVY_AXIAL = /^(Barbell_(Full_)?Squat|Front_Barbell_Squat|Barbell_Deadlift|Sumo_Deadlift|Romanian_Deadlift|Stiff-Legged_Barbell_Deadlift|Good_Morning)$/
/** Los dos grandes (sentadilla y peso muerto con barra): en los programas clásicos, nunca los dos el mismo día. */
const BIG_LIFT = /^(Barbell_(Full_)?Squat|Front_Barbell_Squat|Barbell_Deadlift|Sumo_Deadlift)$/
/** Bisagras de cadera (pesos muertos, buenos días y el swing): una por día. */
const HINGE = /deadlift|good_morning|swing/i

/** Hip thrust y puentes de glúteo: uno por día. */
const BRIDGE = /hip_thrust|glute_bridge|butt_lift_bridge/i

/** Dominadas de verdad (no las de ayuda ni las negativas): tras ellas, otra supina no. */
const PULLUP = /^(?!.*(assisted|negative)).*(pull[-_]?up|chin[-_]?up)/i
/** La mochila sustituye a las pesas: con mancuernas o pesa rusa, mejor las de verdad. */
const BACKPACK_LOAD = /^Backpack_(Curl|Squat|Row)$/

interface PickRules {
  level?: TrainingLevel
  /** Hay barra de dominadas. */
  bar?: boolean
  /** Ya hay un básico pesado de columna ese día. */
  axialUsed?: boolean
  /** Ya hay sentadilla o peso muerto con barra ese día. */
  bigLiftUsed?: boolean
  equipment?: EquipmentProfile
  /** Programas de fuerza e hipertrofia: sin gestos de CrossFit como la dominada con kipping. */
  strict?: boolean
  /** Programa generado desde el cuestionario (no uno de la biblioteca, que lleva sus propios básicos). */
  generated?: boolean
  /** Sin saltos aunque no seas principiante. */
  noImpact?: boolean
  /** Ya hay una dominada ese día. */
  pullupUsed?: boolean
  /** Ya hay un peso muerto (o buenos días) ese día. */
  hingeUsed?: boolean
  /** Ya hay un hip thrust o un puente de glúteo ese día. */
  bridgeUsed?: boolean
  /** Ya hay dos variantes de flexión ese día. */
  pushupsFull?: boolean
}

/** Cualquier variante de flexión. */
const PUSHUP = /push.?up/i

/** Lo que el día ya lleva y cambia lo que encaja en él (un básico de columna, una dominada, una bisagra). */
function dayRules(chosen: GeneratedExercise[]): PickRules {
  const has = (re: RegExp) => chosen.some((x) => re.test(x.exercise.id))
  return { axialUsed: has(HEAVY_AXIAL), bigLiftUsed: has(BIG_LIFT), pullupUsed: has(PULLUP), hingeUsed: has(HINGE), bridgeUsed: has(BRIDGE),
    pushupsFull: chosen.filter((x) => PUSHUP.test(x.exercise.id)).length >= 2 }
}

const HIGH_IMPACT = /Jump|(?:^|_)Hops?(?![a-z])|_Bound(?![a-z])|Burpee|Skater|Double_Unders|Plank_Jacks|Sprawl|High_Knees/
/** Acondicionamiento sin impacto para principiantes: sin los saltos quedaban los escaladores todos los días. */
/** Salto de impacto (la comba, de saltos mínimos, no cuenta). */
export const isHighImpact = (id: string) => HIGH_IMPACT.test(id) && id !== 'Rope_Jumping'

const EASY_CONDITIONING = ['Shadow_Boxing', 'Bear_Crawl', 'Crab_Walk']

function suits(e: Exercise, r: PickRules): boolean {
  if (r.strict && /kipping/i.test(e.id)) return false
  if (r.bar === false && NEEDS_BAR.test(e.id)) return false
  if (r.level === 'beginner' && (e.level === 'expert' || HARD_START.test(e.id))) return false
  // Sin saltos para quien empieza: salía la sentadilla con salto en casi todos los programas de perder grasa, y quien
  // llega con sobrepeso o sin base se castiga las rodillas. La comba (saltos mínimos) se queda.
  if ((r.noImpact || (r.generated && r.level === 'beginner')) && isHighImpact(e.id)) return false
  // A una pierna y de equilibrio (búlgara, peso muerto a una pierna): no para quien empieza, que antes ha de dominar la sentadilla y la zancada.
  if (r.level === 'beginner' && /Bulgarian|Single_Leg_Deadlift|Single_Leg_Glute_Bridge|Crab_Walk/i.test(e.id)) return false
  // De técnica exigente para quien empieza (puente en suspensión): en los programas generados hay alternativas más sencillas.
  // El swing de kettlebell (balístico) también, pero solo con sobrepeso: en el perfil de pesas rusas es la bisagra de cadera que se enseña.
  // «Casa» no dice que haya banco: sin presses y aperturas de mancuernas en banco.
  if (r.generated && r.equipment === 'home' && /^(Incline_Dumbbell_Press|Dumbbell_Bench_Press|Decline_Dumbbell_Bench_Press|Dumbbell_Flyes|Incline_Dumbbell_Flyes|Decline_Dumbbell_Flyes)$/.test(e.id)) return false
  // Principiante: nada de ejercicios de coordinación avanzada ni que cargan la zona lumbar con goma (zancada con pase, buenos días con banda, suelo alterno).
  if (r.generated && r.level === 'beginner' && /^(Lunge_Pass_Through|Band_Good_Morning|Alternating_Floor_Press)$/.test(e.id)) return false
  if (r.generated && r.level === 'beginner' && (/Suspension_Hip_Bridge/i.test(e.id) || (r.noImpact && /Kettlebell_Swing/i.test(e.id)))) return false
  // Con sobrepeso, tampoco escaladores ni gateo (muñecas, hombros y rodillas bajo mucha carga).
  if (r.noImpact && /^(Mountain_Climbers|Bear_Crawl)$/.test(e.id)) return false
  // El peso muerto rígido o rumano pide una técnica de bisagra que se aprende antes con el puente de glúteo o la elevación de cadera:
  // para quien nunca ha entrenado no es el primer ejercicio del día en frío.
  if (r.generated && r.level === 'beginner' && /^(Romanian_Deadlift|Stiff-Legged_(Barbell|Dumbbell)_Deadlift|Stiff_Leg_Barbell_Good_Morning)$/.test(e.id)) return false
  // El gateo del oso carga muñecas y rodillas de quien empieza.
  if (r.generated && r.equipment === 'bodyweight' && r.level === 'beginner' && e.id === 'Bear_Crawl') return false
  // El curl nórdico (en el suelo) a 3-6 repeticiones es de nivel avanzado: en intermedio sale mal hecho o no se hace.
  // (Sin material es la única forma de trabajar el femoral con peso corporal: ahí el nórdico en el suelo se queda para intermedios.)
  if (r.level !== 'advanced' && /Glute[-_]Ham_Raise/i.test(e.id) && (r.equipment !== 'bodyweight' || /^Floor_/.test(e.id))) return false
  // En el gimnasio, quien empieza aprende con prensa, goblet y remos en polea o máquina: la sentadilla con barra a fondo y el remo
  // inclinado con barra piden una técnica que se enseña en persona; y el press de hombros de pie con barra, estabilizar la barra sobre la cabeza
  // (con mancuernas o en máquina se aprende antes).
  if (r.generated && r.level === 'beginner' && r.equipment === 'gym' && /^(Barbell_Full_Squat|Front_Barbell_Squat|Bent_Over_Barbell_Row|Barbell_Shoulder_Press|Barbell_Deadlift|Bear_Crawl|Crab_Walk)$/.test(e.id)) return false
  // Quien empieza en casa (sin material, bandas, mancuernas…) no hace flexiones con los pies elevados, en pica ni cerradas (de nivel «principiante» en el
  // catálogo, pero mucho más duras que la normal): flexión normal o inclinada, que se puede bajar de altura.
  if (r.generated && r.level === 'beginner' && r.equipment !== 'gym' && HARD_PUSHUP.test(e.id)) return false
  // Los limpiaparabrisas isométricos son de abdomen y hombro muy duros: como flexión no se ponen a nadie.
  if (r.generated && e.id === 'Isometric_Wipers') return false
  // En un gimnasio, el press de pecho es con carga: salía una flexión como único pecho del día habiendo banco y máquinas.
  if (r.generated && r.equipment === 'gym' && e.muscle === 'pectorals' && /push.?up/i.test(e.id)) return false
  // El pino pide mucho aunque seas avanzado: habiendo algo que cargar, el hombro va con ello.
  if (r.generated && r.equipment !== 'bodyweight' && e.id === 'Handstand_Push-Ups') return false
  // Con material hay otro empuje que no sea una tercera flexión el mismo día (sin material o en suspensión, no).
  if (r.generated && r.pushupsFull && (r.equipment === 'kettlebell' || r.equipment === 'bands' || r.equipment === 'dumbbells' || r.equipment === 'home') && PUSHUP.test(e.id)) return false
  // La flexión inclinada es la regresión para empezar: quien ya hace flexiones en el suelo no saca nada de ella.
  if (r.generated && r.level !== 'beginner' && e.id === 'Incline_Push-Up') return false
  // Bandas y suspensión son de casa: en un gimnasio hay barra, mancuernas y poleas.
  if (r.generated && r.equipment === 'gym' && /_-_With_Bands$|^Band_(?!Assisted)|_Band$|^Suspend/i.test(e.id)) return false
  // El press en el suelo es para quien no tiene banco: en un gimnasio hay banco.
  if (r.generated && r.equipment === 'gym' && /Floor_Press/i.test(e.id)) return false
  // Cualquier dominada (barra V, agarre abierto…) es tan dura para empezar como la normal: remos hasta poder.
  if (r.level === 'beginner' && /pull[-_]?up|chin[-_]?up/i.test(e.id) && !/assisted|negative/i.test(e.id)) return false
  // Fondos en paralelas: fuera del gimnasio no hay paralelas (los de banco, con una silla, sí).
  if (r.equipment && r.equipment !== 'gym' && /^Dips_-_/.test(e.id)) return false
  // Tras unas dominadas, el bíceps no se trabaja con más dominadas (supinas): un curl.
  if (r.pullupUsed && /chin[-_]?up/i.test(e.id)) return false
  // Una bisagra por día: con peso muerto o rumano, el femoral va con curl o nórdico, no con otro peso muerto.
  if (r.hingeUsed && HINGE.test(e.id)) return false
  // Un hip thrust o un puente por día: los dos el mismo día era el mismo movimiento dos veces.
  if (r.bridgeUsed && BRIDGE.test(e.id)) return false
  // Tras nuca: carga el hombro en mala posición sin aportar nada sobre la normal. Nunca en un programa.
  if (/rear_pull|behind.?(the.?)?neck/i.test(e.id)) return false
  if (r.level === 'intermediate' && e.level === 'expert' && e.equipment === 'bodyweight') return false
  // Habilidades de pino (wall walk, flexión en pino): solo para avanzados, nunca como press de hombro corriente.
  if (r.level !== 'advanced' && /wall_walk|handstand/i.test(e.id)) return false
  if (r.equipment && r.equipment !== 'bodyweight' && UNLOADED_SQUAT.test(e.id)) return false
  // Con kettlebells ya hay peso muerto a una pierna y swings para el femoral; el deslizamiento es para quien no tiene carga.
  if (r.equipment === 'kettlebell' && e.id === 'Platform_Hamstring_Slides') return false
  // Solo con el cuerpo, la sentadilla al aire es para empezar: desde intermedio, búlgara y similares.
  if (r.equipment === 'bodyweight' && r.level !== 'beginner' && /^(Bodyweight_Squat|Wall_Sit)$/.test(e.id)) return false
  if (r.axialUsed && HEAVY_AXIAL.test(e.id)) return false
  if (r.bigLiftUsed && BIG_LIFT.test(e.id)) return false
  // La mochila, solo sin material: con bandas ya hay curl y remo con banda.
  if (r.equipment !== 'bodyweight' && BACKPACK_LOAD.test(e.id)) return false
  return true
}

/** Material casero que no es «peso corporal» en el catálogo, pero que hay en cualquier casa (una toalla, una mochila). */
const HOME_EXTRAS = new Set(['Towel_Door_Row', 'Backpack_Row', 'Backpack_Curl', 'Backpack_Squat', 'Platform_Hamstring_Slides'])

/** ¿Se puede hacer con este material? La misma idea que al generar un programa, y para cambiar de sitio o de ejercicio. */
export function canDoWith(e: Exercise, equipment: EquipmentProfile, bar: boolean): boolean {
  if (equipment !== 'gym' && !bar && NEEDS_BAR.test(e.id)) return false
  if (equipmentInfo(equipment).allowed.includes(e.equipment)) return true
  // En un gimnasio se da por hecho el material suelto (lastre, cuerdas, rodillo); en casa, la toalla, la mochila y la goblet con mancuerna.
  if (equipment === 'gym') return e.equipment === 'other' || e.equipment === 'foam-roll'
  return HOME_EXTRAS.has(e.id) || (equipment === 'dumbbells' && e.id === 'Goblet_Squat')
}

/** ¿Vale como sustituto? Se puede hacer allí y no es algo que Serix nunca pondría en un programa de ese nivel. */
export function suitsSwap(e: Exercise, equipment: EquipmentProfile, bar: boolean, level: TrainingLevel, noImpact = false): boolean {
  return canDoWith(e, equipment, bar) && suits(e, { level, equipment, bar: equipment === 'gym' || bar, strict: true })
    && (level === 'advanced' || !HARD_START.test(e.id))
    // Ni saltos de impacto a quien empieza (la comba sí), igual que en los programas.
    && ((level !== 'beginner' && !noImpact) || !isHighImpact(e.id))
    // En los cambios, tampoco el de kettlebell a una pierna a quien empieza (los programas lo tienen sin alternativa).
    && (level !== 'beginner' || !/One-Legged_Deadlift/i.test(e.id))
}

/** Para un ejercicio que se añade a tu programa (el entrenador): además, las reglas de los programas generados. */
export function suitsAdd(e: Exercise, equipment: EquipmentProfile, bar: boolean, level: TrainingLevel): boolean {
  return suitsSwap(e, equipment, bar, level) && suits(e, { level, equipment, bar: equipment === 'gym' || bar, strict: true, generated: true })
}

/** Series, repeticiones y descanso de un ejercicio añadido, con lo que piden los suyos (nórdico, pino, bandas…). */
export function addedScheme(e: Exercise, rest: number, level: TrainingLevel, equipment: EquipmentProfile) {
  return fitScheme(e, 'accessory', { sets: 3, repsMin: 8, repsMax: 12, rest }, level, equipment)
}

function pick(slot: Slot, variant: number, allowed: Set<string>, used: Set<string>, catalog: Catalog, rules: PickRules = {}): Exercise | undefined {
  // La goblet del catálogo es con kettlebell, pero con una mancuerna es igual (y es la sentadilla de casa por excelencia).
  const usable = (e: Exercise) => allowed.has(e.equipment) || (rules.equipment !== undefined && rules.equipment !== 'gym' && HOME_EXTRAS.has(e.id))
    || (rules.equipment === 'dumbbells' && e.id === 'Goblet_Squat')
  // Los estiramientos del catálogo (Superman, Split_Squats…) no cuentan como series de fuerza.
  const strengthy = (e: Exercise) => slot.kind === 'conditioning' || e.category !== 'stretching'
  // Lo de no juntar sentadilla y peso muerto se mira al elegir, no al ordenar: si no, quitar el peso muerto
  // correría la variante un puesto y la Pierna A perdería el rumano tras la sentadilla.
  const ids = (rules.noImpact || (rules.generated && rules.level === 'beginner')) && slot === slots.conditioning ? [...slot.preferred, ...EASY_CONDITIONING] : slot.preferred
  const preferred = ids.map((id) => catalog.get(id)).filter((e): e is Exercise => !!e && usable(e) && strengthy(e) && suits(e, { ...rules, bigLiftUsed: false }))
  // Los fondos en banco cargan mucho el hombro por delante: a quien empieza se le ponen solo si no hay otra opción de tríceps.
  if (rules.level === 'beginner' && preferred.some((e) => e.id !== 'Bench_Dips' && slot.muscles.includes('triceps'))) {
    const at = preferred.findIndex((e) => e.id === 'Bench_Dips')
    if (at >= 0) preferred.splice(at, 1)
  }
  for (let offset = 0; offset < preferred.length; offset++) {
    const candidate = preferred[(variant + offset) % preferred.length]
    if (!used.has(candidate.id) && !(rules.bigLiftUsed && BIG_LIFT.test(candidate.id))) return candidate
  }
  // Alternativa: el ejercicio más básico (nombre más corto, nivel más fácil) que encaje.
  const fits = (e: Exercise) => slot.kind === 'conditioning'
    ? e.category === 'cardio' || e.category === 'plyometrics'
    : slot.muscles.includes(e.muscle) && e.category === 'strength' && (!slot.match || slot.match.test(e.nameEn))
  const levelRank: Record<string, number> = { beginner: 0, intermediate: 1, expert: 2 }
  const fallback = catalog.exercises
    .filter((e) => fits(e) && usable(e) && strengthy(e) && !used.has(e.id) && suits(e, rules))
    .sort((a, b) => Number(rules.level === 'beginner' && a.id === 'Bench_Dips') - Number(rules.level === 'beginner' && b.id === 'Bench_Dips')
      || (levelRank[a.level] ?? 1) - (levelRank[b.level] ?? 1) || a.nameEn.length - b.nameEn.length)
  return fallback.length ? fallback[Math.min(variant, fallback.length - 1)] : undefined
}

/** Si un hueco se queda sin ejercicio (sin barra, sin material…), otro que trabaje lo mismo. */
const SUBSTITUTES: Partial<Record<SlotName, string>> = {
  verticalPull: 'horizontalPull homePull rearDelt',
  lateralRaise: 'rearDelt',
  biceps: 'homePull',
  hammer: 'homePull',
  fnPull: 'homePull',
  horizontalPull: 'homePull',
  shoulderPress: 'homePush',
  legCurl: 'hinge',
  // Sin máquina de extensiones, una zancada o una sentadilla más.
  legExtension: 'lunge squat',
}

function pickOrSubstitute(name: SlotName, variant: number, allowed: Set<string>, used: Set<string>, catalog: Catalog, rules: PickRules): { exercise: Exercise; slot: Slot } | undefined {
  for (const n of [name, ...((SUBSTITUTES[name]?.split(' ') ?? []) as SlotName[])]) {
    const exercise = pick(slots[n], variant, allowed, used, catalog, rules)
    if (exercise) return { exercise, slot: slots[n] }
  }
  return undefined
}

/**
 * La pauta del hueco ajustada al ejercicio que ha tocado: los aislamientos, a 8-12 o más y sin descansos
 * de básico; lo que no va con barra, nunca a 3-5 (un goblet o una prensa no se hacen a 3 repeticiones);
 * el swing, a 10-15; y las piernas sin carga, a 12-20 para que cuesten.
 */
/** Empujes y remos con el propio cuerpo: desde intermedio se hacen más de 15 seguidas, así que a 12-20. */
const EASY_BODYWEIGHT = /^(Pushups|Push-Up_Wide|Decline_Push-Up|Push-Ups_-_Close_Triceps_Position|Inverted_Row|Towel_Door_Row|Backpack_Row)$/

function fitScheme(e: Exercise, kind: Kind, s: { sets: number; repsMin: number; repsMax: number; rest: number }, level?: TrainingLevel, profile?: EquipmentProfile) {
  const out = { ...s }
  // Pierna sin carga de verdad (sin material o con la mochila): 12-20 para que cueste.
  const unloadedLegs = (e.equipment === 'bodyweight' || e.id === 'Backpack_Squat') && ['quads', 'glutes', 'hamstrings'].includes(e.muscle)
  // Burpees para quien empieza: pocos y bien hechos, no series de 20-30 (el «HIIT en casa» sumaba más de 80 por sesión).
  if (/burpee/i.test(e.id) && level === 'beginner') return { ...out, sets: Math.min(out.sets, 3), repsMin: 6, repsMax: 10, rest: Math.max(out.rest, 45) }
  // El core no lleva más series que un aislamiento de músculo grande (un «bicho muerto» a 4 series superaba al curl y al tríceps).
  if (kind === 'core') return { ...out, sets: Math.min(out.sets, 3) }
  if (kind === 'conditioning') return out
  // El nórdico es durísimo: pocas repeticiones (bajando despacio) y descanso largo, nunca 12-20.
  if (/glute.?ham/i.test(e.id)) Object.assign(out, { repsMin: 3, repsMax: 6, rest: Math.max(out.rest, 120) })
  // La pistol es a una pierna y muy exigente: 6-10 por pierna, no 12-20 como una sentadilla al aire.
  else if (/pistol/i.test(e.id)) Object.assign(out, { repsMin: 6, repsMax: 10, rest: Math.max(out.rest, 90) })
  // Peso muerto convencional: a más de 8 repeticiones la técnica se degrada con la fatiga (la espalda baja es lo
  // primero que cede). A 5-8, el volumen lo ponen otros ejercicios.
  else if (/^(Barbell_Deadlift|Sumo_Deadlift)$/.test(e.id) && out.repsMax > 8) Object.assign(out, { repsMin: 5, repsMax: 8, rest: Math.max(out.rest, 150) })
  // En pino, muy pocas pueden pasar de 8: sin esta línea, con «bandas» salía a 12-20.
  else if (/handstand/i.test(e.id)) Object.assign(out, { repsMin: 3, repsMax: 8, rest: Math.max(out.rest, 120) })
  // La negativa es solo la bajada, lenta: pocas y bien hechas.
  else if (/negative/i.test(e.id)) Object.assign(out, { repsMin: 3, repsMax: 6, rest: Math.max(out.rest, 90) })
  // Dominadas estrictas: a 6-10 aunque ocupen un hueco de accesorio (unas supinas a 10-15 son para muy pocos).
  else if (PULLUP.test(e.id) && !/kipping|chest_to_bar|assisted/i.test(e.id)) Object.assign(out, { repsMin: 6, repsMax: 10, rest: Math.max(out.rest, 90) })
  // Con banda, a 12-20: la tensión sube al estirar, y a 6-10 no hay goma que dé estímulo ni forma de progresar.
  // Va antes que los aislamientos (un curl con banda a 8-12 no cuesta) y, con el material «Bandas», vale para
  // todo el día, también lo de peso corporal (las flexiones de principiante siguen a su rango, más abajo).
  else if ((e.equipment === 'band' || (profile === 'bands' && !(level === 'beginner' && EASY_BODYWEIGHT.test(e.id)))) && out.repsMin < 12) Object.assign(out, { repsMin: 12, repsMax: 20, rest: Math.min(out.rest, 90) })
  // El hip thrust y el puente con carga: aunque vayan con barra, no son un básico a 3-5 repeticiones (el puente
  // sin peso va con la pierna sin carga, más abajo).
  else if (/hip_thrust|glute_bridge/i.test(e.id) && !unloadedLegs && out.repsMin < 6) Object.assign(out, { repsMin: 6, repsMax: 10, rest: Math.min(out.rest, 120) })
  // El rumano y el de piernas rígidas son de femoral, no de récord: a 6-8, también en fuerza (a 3-5 cede la espalda baja).
  else if (/romanian|stiff/i.test(e.id) && out.repsMin < 6) Object.assign(out, { repsMin: 6, repsMax: 8, rest: Math.min(out.rest, 150) })
  // Mancuernas en casa: el peso no sube de a poco (saltos de 2 kg o más) y a 6-10 se acaba enseguida; a 8-12 se progresa por repeticiones.
  else if ((profile === 'dumbbells' || profile === 'home') && e.equipment === 'dumbbell' && out.repsMin < 8 && out.repsMax <= 10) Object.assign(out, { repsMin: 8, repsMax: 12, rest: Math.min(out.rest, 90) })
  else if (isIsolation(e.id)) Object.assign(out, { repsMin: Math.max(out.repsMin, 8), repsMax: Math.max(out.repsMax, 12), rest: Math.min(out.rest, 90) })
  else if (/swing/i.test(e.id)) Object.assign(out, { repsMin: 10, repsMax: 15, rest: Math.min(out.rest, 90) })
  else if (unloadedLegs) Object.assign(out, { repsMin: 12, repsMax: 20, rest: Math.min(out.rest, 90) })
  else if (level && level !== 'beginner' && EASY_BODYWEIGHT.test(e.id)) Object.assign(out, { repsMin: 12, repsMax: 20, rest: Math.min(out.rest, 90) })
  else if (e.equipment !== 'barbell' && out.repsMin < 6) Object.assign(out, { repsMin: 6, repsMax: 10, rest: Math.min(out.rest, 120) })
  return out
}

/**
 * Minutos de un día con la misma cuenta que enseña la app (exerciseSeconds, también en routineMinutes). Antes el
 * generador contaba series (3,4 min cada una) y la app minutos: fuerza, con descansos de 3 min, salía a 65 min con
 * 60 elegidos, y «Perder grasa» de principiante a 62 con 90.
 */
export function dayMinutes(list: GeneratedExercise[]): number {
  return list.reduce((n, e) => n + exerciseSeconds(asRoutineExercise(e)), 0) / 60
}
/** Un ejercicio generado como quedará en la rutina (registro y objetivo de tiempo). */
const asRoutineExercise = (e: GeneratedExercise) => ({ sets: e.sets, rest: e.rest, tracking: defaultTracking(e.exercise), targetSeconds: programSeconds(e.exercise.id) })
/** Lo que añade una serie más (para rellenar el tiempo). */
const setSeconds = (e: GeneratedExercise) => exerciseSeconds({ ...asRoutineExercise(e), sets: 1 }) - 150 - e.rest

type Chosen = { exercise: Exercise; slot: Slot }

/**
 * Un día de programa, en dos pasos. Primero se eligen los ejercicios de cada hueco (con el tope de series por
 * músculo: más de ~10 de un mismo músculo en un día ya no suman). Después se ajusta al tiempo (`fitToTime`).
 * Lo usan el generador y la biblioteca, así las dos cuentan igual.
 */
export type Picked = { ex: GeneratedExercise; kind: Kind }

function buildDay(...args: Parameters<typeof buildPicked>): GeneratedExercise[] {
  return buildPicked(...args).map((p) => p.ex)
}

function buildPicked(list: [SlotName, number][], time: TimeFit,
  choose: (name: SlotName, variant: number, chosen: GeneratedExercise[], used: Set<string>) => Chosen | undefined,
  schemeFor: (found: Chosen, name: SlotName, picked: Picked[]) => { sets: number; repsMin: number; repsMax: number; rest: number },
  extra: (found: Chosen) => Partial<GeneratedExercise> = () => ({}),
  reserve: [SlotName, number][] = []): Picked[] {
  const used = new Set<string>()
  const picked: Picked[] = []
  const perMuscle = new Map<string, number>()
  const counts = (e: Exercise) => e.category !== 'cardio' && e.category !== 'plyometrics'
  const full = (e: Exercise) => counts(e) && (perMuscle.get(e.muscle) ?? 0) > MAX_SETS_PER_SESSION - 2
  const add = ([name, variant]: [SlotName, number], at = picked.length) => {
    let found = choose(name, variant, picked.map((p) => p.ex), used)
    // El acondicionamiento no se pierde por el tope de un músculo: si la sentadilla con salto no cabe en un día
    // de pierna, otro del bloque (comba, escaladores…). «Perder grasa» lo promete cada día.
    for (let k = 1; found && found.slot.kind === 'conditioning' && full(found.exercise) && k < 8; k++) found = choose(name, variant + k, picked.map((p) => p.ex), used)
    if (!found) return
    const s = schemeFor(found, name, picked)
    // Cuenta todo lo de fuerza (también un swing en el bloque de acondicionamiento); el cardio, no.
    const { exercise } = found
    const done = perMuscle.get(exercise.muscle) ?? 0
    if (full(exercise)) return
    if (counts(exercise)) {
      s.sets = Math.min(s.sets, MAX_SETS_PER_SESSION - done)
      perMuscle.set(exercise.muscle, done + s.sets)
    }
    // Solo lo que entra cuenta como usado: lo descartado aún puede ocupar otro hueco.
    used.add(exercise.id)
    picked.splice(at, 0, { ex: { exercise, ...s, ...extra(found) }, kind: found.slot.kind })
  }
  list.forEach((slot) => add(slot))
  // Si algún hueco se quedó vacío (sin máquina de extensiones, sin barra…), los siguientes de la plantilla
  // ocupan su sitio, delante del acondicionamiento: el día tiene los ejercicios prometidos y dura lo elegido.
  const want = list.filter(([n]) => slots[n].kind !== 'conditioning').length
  for (const slot of reserve) {
    if (picked.filter((p) => p.kind !== 'conditioning').length >= want) break
    const at = picked.findIndex((p) => p.kind === 'conditioning')
    add(slot, at < 0 ? picked.length : at)
  }
  return fitToTime(picked, time)
}

const TIME_SLACK = 3

/** El tiempo de un día: los minutos (Infinity = sin recortar) y, si se rellena hasta ellos, el nivel. */
interface TimeFit {
  minutes: number
  /** Rellenar con series hasta el tiempo elegido (el generador; la biblioteca respeta su pauta). */
  fill?: TrainingLevel
}

/**
 * Deja el día en el tiempo elegido. Antes de quitar un ejercicio entero se quitan series: un tríceps a 2 series
 * vale más que una cuarta serie de press. Por orden: los básicos de 4-5 series a 3, los accesorios a 2 y, si aún
 * no cabe, fuera ejercicios desde el final. Nunca el primero (el básico del día) ni el acondicionamiento de
 * «Perder grasa», que es lo que promete ese objetivo. Si sobra tiempo (y `fill`), se añaden series hasta llenarlo:
 * con 90 minutos, un principiante hacía 20 series en ~62.
 */
export function fitToTime(picked: Picked[], { minutes, fill }: TimeFit): Picked[] {
  // 3 minutos de margen al recortar (30 min dejaban 2 ejercicios: con 3 son ~32); al rellenar, sin pasarse.
  // Con `fill` (el generador), también el tope de series del nivel: antes solo frenaba el relleno, y un
  // principiante de fuerza a 90 min salía con 21 series en un día.
  const over = () => dayMinutes(picked.map((p) => p.ex)) > minutes + TIME_SLACK || (!!fill && strengthSets(picked) > MAX_DAY_SETS[fill])
  // De atrás adelante y de una en una, para repartir el recorte entre los ejercicios.
  const trim = (applies: (kind: Kind) => boolean, floor: number) => {
    for (let changed = true; changed && over();) {
      changed = false
      for (let i = picked.length - 1; i >= 0 && over(); i--) {
        if (applies(picked[i].kind) && picked[i].ex.sets > floor) { picked[i].ex.sets--; changed = true }
      }
    }
  }
  trim((k) => k === 'compound', 3)
  trim((k) => k === 'accessory' || k === 'core', 2)
  // Fuera ejercicios desde el final, primero los de una zona que ya trabaja otro: a 45 min, el torso pierde la
  // segunda espalda (dominadas tras el remo) antes que el único de brazos. Luego, si aún no cabe, cualquiera.
  // En pierna, por músculo: el femoral o el core no se van porque haya sentadilla (con peso corporal a 45 min, cero
  // series de femoral y de core a la semana).
  const zone = (e: Exercise) => (e.bodyPart === 'legs' ? e.muscle : e.bodyPart)
  const repeated = (i: number) => picked.some((p, j) => j !== i && p.kind !== 'conditioning' && zone(p.ex.exercise) === zone(picked[i].ex.exercise))
  // El único tirón del día se queda mientras haya otro que quitar: con 30 minutos, el cuerpo completo se quedaba en
  // sentadilla y press (el remo era el último en entrar y el primero en salir).
  const pull = (p: Picked) => PULL_DAY.includes(p.ex.exercise.muscle)
  const onlyPull = (i: number) => pull(picked[i]) && picked.filter(pull).length === 1 && picked.some((p, j) => j > 0 && j !== i && p.kind !== 'conditioning')
  const drop = (floor: number) => {
    for (const strict of [true, false]) {
      for (let i = picked.length - 1; i > 0 && over() && picked.length > floor; i--) {
        if (picked[i].kind !== 'conditioning' && (!strict || repeated(i)) && !onlyPull(i)) picked.splice(i, 1)
      }
    }
  }
  // Antes de quedarse en dos ejercicios, todo a 2 series; solo si ni así cabe, sale otro.
  drop(3)
  trim(() => true, 2)
  drop(1)
  if (fill && Number.isFinite(minutes)) fillTime(picked, minutes, fill)
  return picked
}

/** Músculos de tirón que cuentan como «el tirón del día» (remos, dominadas, jalones). */
const PULL_DAY = ['lats', 'upper-back']

/** Series de fuerza de un día (sin el acondicionamiento). */
const strengthSets = (picked: Picked[]) => picked.reduce((n, p) => n + (p.kind === 'conditioning' ? 0 : p.ex.sets), 0)

/** Series como mucho por ejercicio: 5 en los básicos y 4 en el resto; uno menos al empezar. */
const setCap = (k: Kind, level: TrainingLevel) => (k === 'compound' ? 5 : k === 'conditioning' ? 0 : 4) - (level === 'beginner' ? 1 : 0)

/**
 * Series de más hasta llenar el tiempo, de una en una y por orden (los básicos primero), sin pasar del tope por
 * ejercicio (5 en los básicos y 4 en el resto; uno menos al empezar) ni de MAX_SETS_PER_SESSION por músculo.
 */
function fillTime(picked: Picked[], minutes: number, level: TrainingLevel) {
  const cap = (k: Kind) => setCap(k, level)
  // Techo de series de fuerza por sesión: más no suma y cansa (un principiante a 90 min llegaba a 30). El tiempo que
  // sobra queda para calentar, el cardio o irse antes.
  const maxSets = MAX_DAY_SETS[level]
  const muscleSets = (m: string) => picked.reduce((n, p) => n + (p.ex.exercise.muscle === m ? p.ex.sets : 0), 0)
  for (const kinds of [['compound'], ['accessory', 'core']] as Kind[][]) {
    for (let changed = true; changed;) {
      changed = false
      for (const p of picked) {
        if (!kinds.includes(p.kind) || p.ex.sets >= cap(p.kind) || muscleSets(p.ex.exercise.muscle) >= MAX_SETS_PER_SESSION || strengthSets(picked) >= maxSets) continue
        if (dayMinutes(picked.map((x) => x.ex)) + (setSeconds(p.ex) + p.ex.rest) / 60 > minutes) continue
        p.ex.sets++
        changed = true
      }
    }
  }
}

/**
 * Los pesos con que balanceWeek elige entre cambios. La unidad es una serie fuera de su rango (lo que mide badness);
 * todo lo demás es desempate y va muy por debajo, de mayor a menor: llenar un grupo a 0, no quitar un básico entero, recortar el acondicionamiento o cambiar un ejercicio por otro, el primero del
 * día y quitar del día más largo (por minuto), y por último preferir los ejercicios con menos series.
 */
const TIE = {
  /** Un grupo que no tiene ninguna serie va antes que otro que solo va corto (el abdomen se quedaba sin nada). */
  emptyGroup: 0.5,
  /** El empuje que pasa de PUSH_PULL_MAX × tirón cuenta a medias: no compensa pasar la espalda de su máximo. */
  pushPull: 0.5,
  /** Quitar entero un básico o un accesorio. */
  dropCompound: 0.05,
  dropAccessory: 0.01,
  /** Hacer sitio quitando una serie del acondicionamiento, y además una de otro ejercicio. */
  condTrim: 0.01,
  condAndSet: 0.02,
  /** Cambiar un ejercicio por otro de un grupo bajo. */
  swap: 0.02,
  /** Bajar una serie del primero del día. */
  firstOfDay: 0.01,
  /** Pasar una serie de un ejercicio a otro del mismo día. */
  transfer: 0.002,
  /** Por minuto del día: a igualdad, se quita del más largo. */
  perMinute: 1e-3,
  /**
   * Lo que se acepta empeorar la semana (en series fuera de rango) por tener bíceps y tríceps directos en hipertrofia.
   * 3 desde que el hombro de los remos no cuenta (volume.ts): con 2, cuerpo completo de 3 días y 45 minutos se quedaba
   * sin tríceps para dejarle sitio a un segundo press de hombro.
   */
  directArm: 3,
  /** Por serie del ejercicio: a igualdad, se sube al que menos tiene y se baja al que más. */
  perSet: 1e-3,
} as const

/** Empuje como mucho 1,2 veces el tirón en un programa nuevo (Progreso avisa a partir de 1,5). */
const PUSH_PULL_MAX = 1.2
/** Elevaciones laterales y ejercicios de deltoides posterior (como los huecos lateralRaise y rearDelt del generador). */
const DIRECT_LATERAL = /^(?!.*press).*(lateral|side|deltoid.?raise)/i
const DIRECT_REAR = /rear|reverse.?fly|face.?pull|pull.?apart|back.?fly/i
const BACK_GROUP = MAIN_GROUPS.findIndex(([, muscles]) => muscles.includes('lats'))
/** Pecho y hombro: lo que se baja si el empuje se pasa (el tríceps no: el torso se quedaba sin brazos). */
const PUSH_GROUPS = new Set(MAIN_GROUPS.flatMap(([, muscles], g) => (muscles.includes('pectorals') || muscles.includes('delts') ? [g] : [])))

const groupOf = (muscle: string) => MAIN_GROUPS.findIndex(([, muscles]) => muscles.includes(muscle))
const QUAD_GROUP = groupOf('quads')
const HAM_GROUP = groupOf('hamstrings')
const BICEPS_GROUP = groupOf('biceps')
/** Para el reparto de la semana (evenOut): el femoral, como mucho estas series
 * por encima del cuádriceps; y desde cuántas series de bíceps se recorta. */
const LEG_GAP = 3
/** Series que el femoral puede llevarle de ventaja al pecho. */
const HAM_OVER_CHEST = 2
const BICEPS_MANY = 18
/** Y el pecho, al menos esta parte del mayor entre hombro y cuádriceps. */
const CHEST_SHARE = 0.75
/** Desde qué proporción de empuje sobre tirón se corrige. */
const PUSH_PULL_EVEN = 1.35
/** Huecos con los que se puede añadir un ejercicio para un grupo (orden de MAIN_GROUPS) que no llega. */
/** Huecos de empuje, del más general al más concreto: los que pone un día de cuerpo completo que se ha quedado sin press. */
const PUSH_SLOTS: SlotName[] = ['chestPress', 'inclinePress', 'shoulderPress']
/** Empuje sin press, para un día de cuerpo completo cuando el pecho o el hombro de la semana ya van llenos. Con Array.of:
 * un literal de dos textos con mayúscula lo toma scripts/i18n/extract.mjs por una pareja [es, en]. */
const LIGHT_PUSH_SLOTS = Array.of<SlotName>('lateralRaise', 'triceps')
const GROUP_SLOTS = ['chestFly inclinePress', 'horizontalPull verticalPull', 'lateralRaise rearDelt', 'biceps hammer', 'triceps',
  'legExtension lunge', 'legCurl', 'glute', 'core'].map((x) => x.split(' ') as SlotName[])
/** Grupos de pierna: lo que se añade para ellos va a un día que ya tenga pierna (y lo de torso, a uno de torso). */
const LEG_MUSCLES = new Set(['quads', 'hamstrings', 'glutes'])
const isLegGroup = (g: number) => MAIN_GROUPS[g][1].some((m) => LEG_MUSCLES.has(m))
const ARM_GROUPS = new Set(MAIN_GROUPS.flatMap(([, muscles], g) => (muscles.includes('biceps') || muscles.includes('triceps') ? [g] : [])))

/**
 * Ajusta la semana al rango de series por grupo que luego usan el entrenador y Progreso › Músculos (groupRange):
 * el programa recién creado no debe salir «por debajo» en su propio análisis ni pedir «quita series» a las dos
 * semanas (con 6 días salían 41 series de hombro y con 4, 9 de bíceps). Paso a paso, el cambio que más acerca la
 * semana al rango: una serie más o menos, cambiar una serie de un ejercicio a otro del mismo día (cuando el día
 * ya está lleno), quitar un accesorio que sobra o añadir uno para un grupo que no tiene ninguno. Siempre dentro
 * del tiempo (con el margen de TIME_SLACK), del tope de series por ejercicio, por músculo y por día.
 */
/** Lo que comparten las fases del equilibrado de la semana: los rangos de series por grupo, lo que suma cada ejercicio y lo que cabe en cada día. */
function weekBalance(days: Picked[][], c: GeneratorConfig, add: (day: number, slot: SlotName, repeat?: boolean) => Picked | undefined, fullBody: boolean[]) {
  // Con 45 minutos o más, algo de abdomen directo también en fuerza e hipertrofia (su rango empieza en 0: el de
  // rebote ya cuenta), para que no salga una semana entera sin ningún ejercicio de abdomen.
  const ranges = MAIN_GROUPS.map((_, g) => {
    const [min, max] = groupRange(c.goal, c.level, g)
    return [g === ABS_GROUP && c.minutes >= 45 ? Math.max(min, 4) : min, max] as const
  })
  // Lo que cuenta, igual que el entrenador y Progreso (countsForVolume): también un swing del bloque de acondicionamiento,
  // que antes se quedaba fuera y «Perder grasa» salía con el femoral pasado en su propio análisis.
  // Detrás de los grupos, dos cifras más: empuje y tirón, contados como Progreso › Equilibrio (pushPullShares). Con
  // el rango por grupo solo, salían semanas con 15 series de press y 9 de remo.
  const N = MAIN_GROUPS.length
  const shares = (p: Picked) => (!countsForVolume(p.ex.exercise.id, p.ex.exercise.category)
    ? new Array<number>(N + 2).fill(0)
    : [...groupShares(p.ex.exercise.muscle, p.ex.exercise.secondaryMuscles), ...pushPullShares(p.ex.exercise.muscle, p.ex.exercise.secondaryMuscles)])
  /** El grupo del músculo principal (-1 si no es de ninguno: gemelo, trapecio, lumbar). */
  const mainGroup = (p: Picked) => shares(p).slice(0, N).indexOf(1)
  const totals = () => {
    const v = new Array<number>(N + 2).fill(0)
    for (const day of days) for (const p of day) shares(p).forEach((x, g) => { v[g] += x * p.ex.sets })
    return v
  }
  /** Lo que el empuje pasa de PUSH_PULL_MAX veces el tirón. */
  const pushExcess = (v: number[]) => Math.max(0, v[N] - PUSH_PULL_MAX * v[N + 1])
  // A medio peso: quitar empuje o sumar tirón dentro de su rango compensa, pero no pasar la espalda de su máximo.
  const badness = (v: number[]) => v.slice(0, N).reduce((n, x, g) => n + Math.max(0, ranges[g][0] - x) + Math.max(0, x - ranges[g][1]), 0) + pushExcess(v) * TIE.pushPull
  const floor = (p: Picked) => (p.kind === 'compound' ? 3 : 2)
  const strengthy = (p: Picked) => p.ex.exercise.category !== 'cardio' && p.ex.exercise.category !== 'plyometrics'
  const fits = (day: Picked[], minutes = c.minutes + TIME_SLACK) => dayMinutes(day.map((p) => p.ex)) <= minutes && strengthSets(day) <= MAX_DAY_SETS[c.level]
    // El tope por músculo cuenta como buildPicked: también lo de fuerza del acondicionamiento (escaladores).
    && day.every((p) => !strengthy(p) || day.reduce((n, q) => n + (strengthy(q) && q.ex.exercise.muscle === p.ex.exercise.muscle ? q.ex.sets : 0), 0) <= MAX_SETS_PER_SESSION)
  /** Si p es el único de brazos (bíceps o tríceps) del día: no se quita, aunque el tríceps vaya sobrado de rebote con los press (el torso se quedaba sin brazos). */
  const onlyOne = (day: Picked[], p: Picked) => (ARM_GROUPS.has(mainGroup(p)) || mainGroup(p) === BACK_GROUP) && !day.some((q) => q !== p && q.kind !== 'conditioning' && mainGroup(q) === mainGroup(p))
  const minutesOf = (day: Picked[]) => dayMinutes(day.map((p) => p.ex))
  /** A igualdad, se quita del día más largo: el desempate sube con los minutos del día. */
  const fullness = (day: Picked[]) => minutesOf(day) * TIE.perMinute
  /** Si a p le cabe una serie más en su día. */
  const roomFor = (day: Picked[], p: Picked, minutes?: number) => {
    if (p.kind === 'conditioning' || p.ex.sets >= setCap(p.kind, c.level)) return false
    p.ex.sets++
    const ok = fits(day, minutes)
    p.ex.sets--
    return ok
  }
  const withinAll = (before: number[], slack = 0) => {
    const v = totals()
    const pushOk = v[N] <= 1.5 * v[N + 1] + 1e-9 || v[N] <= before[N] + 1e-9
    return pushOk && v.slice(0, N).every((x, g) => x <= ranges[g][1] + slack + 1e-9 || x <= before[g] + 1e-9)
  }
  const tryRaise = (day: Picked[], p: Picked, before: number[], g0 = mainGroup(p), slack = 0): boolean => {
    p.ex.sets++
    // Sitio en el día: primero series de acondicionamiento (hasta dejar 2: a una no sirve de nada); si no basta, una serie de otro ejercicio del día cuyo
    // grupo vaya sobrado (sin bajarlo de su mínimo ni al ejercicio de su mínimo de series).
    const undo: Picked[] = []
    for (let i = 0; i < 6 && !fits(day); i++) {
      // Si sobra tiempo pero no series (tope de series del día), el acondicionamiento no ayuda: va directo a otro ejercicio.
      const overSets = strengthSets(day) > MAX_DAY_SETS[c.level]
      const cond = overSets ? undefined : day.find((q) => q.kind === 'conditioning' && q.ex.sets > 2)
      if (cond) { cond.ex.sets--; undo.push(cond); continue }
      const v = totals()
      const donor = day.find((q) => q !== p && q.kind !== 'conditioning' && q.ex.sets > floor(q) && mainGroup(q) >= 0 && mainGroup(q) !== g0 && v[mainGroup(q)] - 1 >= ranges[mainGroup(q)][0])
      if (!donor) break
      donor.ex.sets--; undo.push(donor)
    }
    const restore = () => { for (const q of undo) q.ex.sets++ }
    if (fits(day) && withinAll(before, slack)) return true
    // Con el empuje al límite, una serie de tirón (en cualquier día donde quepa) lo compensa.
    if (fits(day)) {
      for (const d2 of days) {
        const pull = d2.find((q) => q.kind !== 'conditioning' && mainGroup(q) === BACK_GROUP && q.ex.sets < setCap(q.kind, c.level))
        if (!pull) continue
        pull.ex.sets++
        if (fits(d2) && withinAll(before, slack)) return true
        pull.ex.sets--
      }
    }
    p.ex.sets--
    restore()
    return false
  }
  return { days, c, add, fullBody, ranges, N, shares, mainGroup, totals, pushExcess, badness, floor, fits, onlyOne, minutesOf, fullness, roomFor, withinAll, tryRaise }
}

type Week = ReturnType<typeof weekBalance>

function balanceGroups(w: Week) {
  const { days, c, ranges, N, shares, mainGroup, totals, pushExcess, badness, floor, fits, onlyOne, fullness, roomFor } = w
  for (let step = 0; step < 200; step++) {
    const now = totals()
    const base = badness(now)
    if (base === 0) break
    // Con mucho empuje, el tirón cuenta como bajo y el pecho y el hombro, como altos (aunque estén en su rango).
    const pushy = pushExcess(now) > 0
    const low = (g: number) => g >= 0 && g < N && (now[g] < ranges[g][0] || (pushy && g === BACK_GROUP && now[g] < ranges[g][1]))
    const high = (g: number) => g >= 0 && g < N && (now[g] > ranges[g][1] || (pushy && PUSH_GROUPS.has(g) && now[g] > ranges[g][0]))
    let best: { gain: number; apply: () => void } | undefined
    const consider = (gain: number, apply: () => void) => { if (gain > 1e-6 && (!best || gain > best.gain + 1e-9)) best = { gain, apply } }
    const after = (changes: [Picked, number][]) => {
      const v = [...now]
      for (const [p, n] of changes) shares(p).forEach((x, g) => { v[g] += x * n })
      return base - badness(v)
    }
    // Solo se toca lo que es directamente del grupo que no cuadra: bajar el press de banca porque el hombro (de
    // rebote) se pasa le quitaba series al básico del día. El primero del día no baja nunca.
    for (const day of days) {
      day.forEach((p, i) => {
        if (p.kind === 'conditioning') return
        const g = mainGroup(p)
        if (low(g) && roomFor(day, p)) consider(after([[p, 1]]) - p.ex.sets * TIE.perSet, () => { p.ex.sets++ })
        if (high(g) && i > 0 && p.ex.sets > floor(p)) consider(after([[p, -1]]) + p.ex.sets * TIE.perSet + fullness(day), () => { p.ex.sets-- })
        // Quitar uno entero que sobra (un segundo remo en el día de tirón): nunca el primero del día, ni si el día se
        // queda corto (con kettlebell, la Pierna A acababa en 3 ejercicios y 32 min y la B, en 75).
        if (high(g) && i > 0 && !onlyOne(day, p)) {
          consider(after([[p, -p.ex.sets]]) - (p.kind === 'compound' ? TIE.dropCompound : TIE.dropAccessory) + fullness(day), () => { day.splice(day.indexOf(p), 1) })
        }
        // El día ya no da para más: una serie de otro ejercicio pasa a este.
        if (low(g) && p.ex.sets < setCap(p.kind, c.level)) {
          day.forEach((q, j) => {
            if (q === p || j === 0 || q.kind === 'conditioning' || q.ex.sets <= floor(q)) return
            p.ex.sets++; q.ex.sets--
            const ok = fits(day)
            p.ex.sets--; q.ex.sets++
            if (ok) consider(after([[p, 1], [q, -1]]) - TIE.transfer, () => { p.ex.sets++; q.ex.sets-- })
          })
        }
      })
    }
    // Un grupo que se pasa solo de rebote (el glúteo con sentadillas, zancadas y puentes) o por el primero del día:
    // si no hay otra cosa, una serie menos de cualquiera que lo trabaje, también el primero, sin bajar de su mínimo.
    if (!best) {
      for (const day of days) {
        day.forEach((p, i) => {
          if (p.kind === 'conditioning' || !shares(p).some((x, g) => x > 0 && high(g))) return
          if (p.ex.sets > floor(p)) consider(after([[p, -1]]) + p.ex.sets * TIE.perSet - (p === day[0] ? TIE.firstOfDay : 0) + fullness(day), () => { p.ex.sets-- })
          // Y si todos están en su mínimo, quitar entero uno que lo trabaja de rebote (no el primero del día ni el único
          // de su grupo): con 6 días sin material, zancadas y sentadillas en la pared dejaban el glúteo en 17,5 de 15.
          else if (i > 0 && !onlyOne(day, p) && day.length > 3) consider(after([[p, -p.ex.sets]]) - TIE.dropAccessory + fullness(day), () => { day.splice(day.indexOf(p), 1) })
        })
      }
    }
    if (!best) considerAdding(w, now, low, pushy, consider, after)
    if (!best) break
    best.apply()
  }
  refillRoom(w)
  fillShortDays(w)
}

/** Lo que se ha quitado deja tiempo libre: se vuelve a llenar sin sacar ningún grupo de su rango. */
function refillRoom(w: Week) {
  const { days, c, ranges, N, shares, mainGroup, totals, minutesOf, roomFor } = w
  // Lo que se ha quitado deja tiempo libre: se vuelve a llenar, pero solo con grupos que aún tienen margen (el que
  // va más holgado primero), sin sacar ninguno de su rango.
  for (let step = 0; step < 200; step++) {
    const now = totals()
    let best: { room: number; p: Picked } | undefined
    for (const day of days) {
      for (const p of day) {
        const sh = shares(p)
        // Lo que no es de ningún grupo (gemelo, lumbar), solo en un día que se ha quedado corto: con las piernas al
        // máximo, la Pierna A de peso corporal se quedaba en 41 minutos y 5 ejercicios.
        const loose = mainGroup(p) < 0
        if ((loose && minutesOf(day) >= c.minutes * 0.8) || !roomFor(day, p, c.minutes) || sh.some((x, g) => g < N && x > 0 && now[g] + x > ranges[g][1])) continue
        // Sin descompensar empuje y tirón al rellenar.
        if (sh[N] > 0 && now[N] + sh[N] > PUSH_PULL_MAX * (now[N + 1] + sh[N + 1])) continue
        const room = loose ? 0 : ranges[mainGroup(p)][1] - now[mainGroup(p)] - p.ex.sets * 0.01
        if (!best || room > best.room) best = { room, p }
      }
    }
    if (!best) break
    best.p.ex.sets++
  }
}

/** Un día que se queda corto recibe un ejercicio de abdomen o de gemelo. */
function fillShortDays(w: Week) {
  const { days, c, add, ranges, N, totals, minutesOf, fits } = w
  // Un día que se queda en menos de la mitad del más largo, o en 2 ejercicios con 45 minutos o más (sus grupos ya en el
  // máximo de la semana): un ejercicio de abdomen o de gemelo, que no se pasan de nada. Sin esto, salían Piernas A de 3 ejercicios y 30 minutos en
  // semanas de 90.
  for (let d = 0; d < days.length; d++) {
    // Primero uno que no esté en la semana y, si no queda (sin barra y con pesas rusas, un solo gemelo), repitiendo el de otro día.
    for (const [slot, repeat] of [['core', false], ['calves', false], ['core', true], ['calves', true]] as [SlotName, boolean][]) {
      const longest = Math.max(...days.map(minutesOf))
      if (minutesOf(days[d]) >= longest * 0.5 && (c.minutes < 45 || days[d].length >= 3)) break
      if (slot === 'core' && days[d].some((p) => p.kind === 'core')) continue
      const p = add(d, slot, repeat)
      if (!p || days[d].some((x) => x.ex.exercise.id === p.ex.exercise.id)) continue
      p.ex.sets = 3
      const at = days[d].findIndex((x) => x.kind === 'conditioning')
      days[d].splice(at < 0 ? days[d].length : at, 0, p)
      const v = totals()
      if (!fits(days[d], c.minutes) || v.slice(0, N).some((x, g) => x > ranges[g][1])) days[d].splice(days[d].indexOf(p), 1)
    }
  }
}

type Consider = (gain: number, apply: () => void) => void
/** Un ejercicio nuevo (p) para un grupo bajo (g) en el día d, y lo que hace falta para puntuarlo. */
interface Candidate { w: Week; d: number; g: number; p: Picked; empty: number; consider: Consider; after: (changes: [Picked, number][]) => number }

/** Añadirlo sin quitar ejercicios: tal cual, o recortando series. Devuelve si ya quedó propuesto. */
function considerInRoom({ w, d, p, empty, consider, after }: Candidate): boolean {
  const { days, floor, fits } = w
  p.ex.sets = 2
  const at = days[d].findIndex((x) => x.kind === 'conditioning')
  const where = at < 0 ? days[d].length : at
  days[d].splice(where, 0, p)
  const ok = fits(days[d])
  days[d].splice(where, 1)
  if (ok) { consider(after([[p, 2]]) + empty, () => { days[d].splice(where, 0, p) }); return true }
  // Sin sitio: una serie menos del bloque de acondicionamiento (no cuenta como volumen). «Perder grasa» de
  // 3 días y 45 min salía sin abdomen porque los saltos se comían el tiempo.
  const cond = days[d].find((x) => x.kind === 'conditioning' && x.ex.sets > 2)
  if (cond) {
    cond.ex.sets--
    days[d].splice(where, 0, p)
    const condOk = fits(days[d])
    days[d].splice(where, 1)
    cond.ex.sets++
    const condGain = after([[p, 2]]) + empty - TIE.condTrim
    if (condOk && condGain > 0) { consider(condGain, () => { cond.ex.sets--; days[d].splice(where, 0, p) }); return true }
    // Y si aún no cabe, también una o dos series de otro que vaya sobrado de series (no el primero del día, sin
    // bajar de su mínimo): con bandas, un buenos días y unas dominadas a 5 dejaban «Perder grasa» sin abdomen.
    for (const k of [1, 2]) {
      for (const q of days[d]) {
        // El primero del día solo si no es un básico (con bandas, el día C empieza con un step-up).
        if ((q === days[d][0] && q.kind === 'compound') || q.kind === 'conditioning' || q.ex.sets - k < floor(q)) continue
        cond.ex.sets--; q.ex.sets -= k
        days[d].splice(where, 0, p)
        const bothOk = fits(days[d])
        days[d].splice(where, 1)
        cond.ex.sets++; q.ex.sets += k
        const gain = after([[p, 2], [q, -k]]) + empty - TIE.condAndSet * k
        // Solo si compensa: si no, siguen probándose los cambios de abajo.
        if (bothOk && gain > 0) { consider(gain, () => { cond.ex.sets--; q.ex.sets -= k; days[d].splice(where, 0, p) }); return true }
      }
    }
  }
  return false
}

/** Ponerlo en el sitio de otro ejercicio del día. */
function considerSwaps({ w, d, g, p, empty, consider, after }: Candidate, now: number[], pushy: boolean) {
  const { days, c, ranges, mainGroup, fits, onlyOne } = w
  for (const q of days[d].slice(1)) {
    // Un básico no se cambia, salvo un press por un remo cuando sobra empuje: con 30 minutos salían semanas
    // de sentadilla y press sin un solo tirón.
    const pushForPull = pushy && g === BACK_GROUP && PUSH_GROUPS.has(mainGroup(q))
    // Ni el abdomen del día: otro grupo bajo lo cambiaba por lo suyo y «Perder grasa» de 2 días se quedaba sin él.
    // Y para el abdomen que no tiene nada, con 2 días, el bloque de saltos de uno (el otro conserva el suyo):
    // «Perder grasa» de 2 días con peso corporal no tenía hueco para nada más. Con más días no hace falta.
    // Con 3 días, el abdomen por debajo de su mínimo (todos los días en el tope de tiempo y el único core sin sitio para una serie
    // más): el bloque de saltos de un día, siempre que queden otros dos con el suyo.
    const condDays = days.filter((x) => x.some((y) => y.kind === 'conditioning')).length
    const condForCore = g === ABS_GROUP && q.kind === 'conditioning'
      && ((c.days <= 2 && now[g] === 0 && condDays > 1) || (c.days === 3 && now[g] < ranges[g][0] && condDays > 2))
    if ((q.kind === 'compound' && !pushForPull) || (q.kind === 'conditioning' && !condForCore) || q.kind === 'core' || mainGroup(q) === g || onlyOne(days[d], q)) continue
    const day = days[d]
    const sets = condForCore ? 2 : Math.min(3, Math.max(2, q.ex.sets))
    const i = day.indexOf(q)
    day.splice(i, 1, p)
    p.ex.sets = sets
    const swapOk = fits(day)
    day.splice(i, 1, q)
    if (swapOk) consider(after([[p, sets], [q, -q.ex.sets]]) + empty - TIE.swap, () => { p.ex.sets = sets; day.splice(day.indexOf(q), 1, p) })
  }
}

/** Los cambios que añaden un ejercicio a un grupo que va bajo (o lo cambian por uno que sobra): cada uno entra en `consider` con su ganancia. */
function considerAdding(w: Week, now: number[], low: (g: number) => boolean, pushy: boolean, consider: (gain: number, apply: () => void) => void, after: (changes: [Picked, number][]) => number) {
  const { days, c, add, N, mainGroup } = w
  // Todos los grupos bajos compiten (antes, el primero que encontraba sitio): un grupo a 0 va primero, que el
  // bíceps y el tríceps se llevaban el hueco y el abdomen se quedaba sin nada.
  const lows = now.slice(0, N).map((_, g) => g).filter(low)
  const empties = lows.filter((g) => now[g] === 0)
  ;(empties.length ? empties : lows).forEach((g) => {
    const empty = now[g] === 0 ? TIE.emptyGroup : 0
    // La zona de un día, por los grupos de sus ejercicios: el gemelo o el abdomen no hacen de un día de pierna
    // uno de torso (salían aperturas en la Pierna A).
    const leg = isLegGroup(g)
    const order = days.map((day, d) => ({ d, free: c.minutes + TIME_SLACK - dayMinutes(day.map((p) => p.ex)),
      zone: g === ABS_GROUP || day.some((p) => { const m = mainGroup(p); return m >= 0 && m !== ABS_GROUP && isLegGroup(m) === leg }),
      // El abdomen, primero a los días que no tienen (salían dos en un día y ninguno en otro).
      busy: g === ABS_GROUP && day.some((p) => p.kind === 'core') ? 1 : 0 }))
      // Nunca un segundo abdomen en un día: si no cabe en otro, el ajuste sube series al que ya hay.
      .filter((x) => x.zone && !x.busy).sort((a, b) => b.free - a.free)
    for (const { d } of order) {
      for (const slot of GROUP_SLOTS[g]) {
        const p = add(d, slot)
        if (!p || mainGroup(p) !== g) continue
        const found: Candidate = { w, d, g, p, empty, consider, after }
        if (considerInRoom(found)) return
        considerSwaps(found, now, pushy)
      }
    }
  })
}

function addDirectArms(w: Week) {
  const { days, c, add, totals, badness, fits, minutesOf } = w
  // Hipertrofia con 45 minutos o más: al menos un ejercicio directo de bíceps y otro de tríceps a la semana (con 2
  // días también: con 45 minutos salía sin brazo directo con cualquier material, gimnasio incluido). Con 45 minutos, el cuerpo completo no llegaba al hueco de brazos y el tríceps solo iba de rebote con los
  // press (con bandas, intermedio, ni un curl). Va al día con más tiempo libre; si no cabe, otro ejercicio (no el
  // primero del día) cede una o dos series, hasta 2.
  if (c.goal === 'hypertrophy' && c.days >= 2 && c.minutes >= 45) {
    for (const [muscle, slot] of [['biceps', 'biceps'], ['triceps', 'triceps']] as const) {
      if (days.some((day) => day.some((p) => p.ex.exercise.muscle === muscle))) continue
      // El cambio vale si la semana no queda peor en conjunto (badness) más allá de TIE.directArm: con 45 minutos y todo
      // en su mínimo, dos series de tríceps directo valen más que dos de press (que ya lo trabajan de rebote).
      const before = badness(totals())
      const order = days.map((day, d) => ({ d, free: c.minutes + TIME_SLACK - minutesOf(day) })).sort((a, b) => b.free - a.free)
      for (const { d } of order) {
        const day = days[d]
        const p = add(d, slot)
        if (!p || p.ex.exercise.muscle !== muscle) continue
        p.ex.sets = 2
        const at = day.findIndex((x) => x.kind === 'conditioning')
        day.splice(at < 0 ? day.length : at, 0, p)
        if (fits(day)) break
        // Una serie menos cada vez al que más tenga (no el primero del día; un básico puede bajar a 2, que con cuerpo
        // completo se repite tres días a la semana) hasta que quepa; si la semana queda peor de la cuenta, se deshace.
        const taken: Picked[] = []
        while (!fits(day)) {
          const q = day.slice(1).filter((x) => x !== p && x.kind !== 'conditioning' && x.ex.sets > 2).sort((a, b) => b.ex.sets - a.ex.sets)[0]
          if (!q) break
          q.ex.sets--
          taken.push(q)
        }
        if (fits(day) && badness(totals()) <= before + TIE.directArm) break
        for (const q of taken) q.ex.sets++
        day.splice(day.indexOf(p), 1)
      }
    }
  }
}

function addPresses(w: Week) {
  const { days, c, add, fullBody, ranges, N, shares, mainGroup, totals, pushExcess, floor, fits, minutesOf } = w
  // Cada día de cuerpo completo, con algún empuje: el ajuste quitaba el press cuando el pecho o el hombro iban sobrados
  // y salían días de bisagra, dominada, zancada y curl (y con 2 días de 30 minutos, semanas sin un solo press). Un press
  // del propio día a 2 series, tras el primero; si no cabe, otros ceden series (hasta 2) y, si aun así no, ocupa el
  // sitio de un accesorio que no sea de tirón.
  // Un press de verdad: compuesto y con el pecho, el hombro o el tríceps de principal. La elevación lateral o una
  // extensión de tríceps también empujan, pero con ellas salían días de cuerpo completo sin ningún press (el primer
  // programa que ve un principiante: rumano, jalón, elevación lateral, zancada, tríceps y crunch).
  const pushes = (p: Picked) => countsForVolume(p.ex.exercise.id, p.ex.exercise.category) && !isIsolation(p.ex.exercise.id)
    && PUSH_MUSCLES.includes(p.ex.exercise.muscle)
  days.forEach((day, d) => {
    // Con el pecho o el hombro ya en su máximo (6 días de cuerpo completo: cada día abre con un press y no pueden
    // ceder series), otro press lo pasaba de largo (19 series de pecho para 15): basta un empuje de hombro o tríceps.
    const v = totals()
    const full = [...PUSH_GROUPS].some((g) => v[g] + 2 > ranges[g][1])
    const anyPush = (p: Picked) => countsForVolume(p.ex.exercise.id, p.ex.exercise.category) && shares(p)[N] > 0
    const wanted = full ? anyPush : pushes
    if (!fullBody[d] || day.some(wanted)) return
    const pushSlots = full ? LIGHT_PUSH_SLOTS : PUSH_SLOTS
    // Primero uno que no esté ya en la semana; si no hay, puede repetir un press de otro día (sin material no hay
    // tantos y ya estaban todos usados). Repitiendo de entrada salía el mismo press en días seguidos.
    for (const [slot, repeat] of [...pushSlots.map((s) => [s, false] as const), ...pushSlots.map((s) => [s, true] as const)]) {
      const p = add(d, slot, repeat)
      if (!p || !wanted(p)) continue
      // Sin alargar el día más de lo que ya estaba (algunos ya pasaban un poco del tiempo).
      const room = Math.max(c.minutes + TIME_SLACK, minutesOf(day))
      const ok = () => fits(day, room)
      p.ex.sets = 2
      day.splice(1, 0, p)
      const taken: Picked[] = []
      while (!ok()) {
        // Aquí también los básicos bajan a 2: mejor 2 de peso muerto y 2 de press que ningún press en el día.
        // El tirón, lo último: si no, el press nuevo descompensa empuje y tirón.
        const q = day.filter((x) => x !== p && x.ex.sets > 2).sort((a, b) => Number(mainGroup(a) === BACK_GROUP) - Number(mainGroup(b) === BACK_GROUP) || b.ex.sets - a.ex.sets)[0]
        if (!q) break
        q.ex.sets--
        taken.push(q)
      }
      if (ok()) return
      for (const q of taken) q.ex.sets++
      // El press ya trabaja el tríceps: puede ocupar el sitio del único curl o extensión del día.
      // Ni el único de su músculo en la semana (el curl de la semana en hipertrofia).
      const alone = (q: Picked) => !days.some((other) => other.some((x) => x !== q && x.ex.exercise.muscle === q.ex.exercise.muscle))
      const victim = [...day].reverse().find((q) => q !== p && day.indexOf(q) > 1 && q.kind === 'accessory' && mainGroup(q) !== BACK_GROUP && !alone(q))
      if (victim) {
        // Dentro del tiempo: antes se dejaban 2 minutos más (un press descansa más que un curl) y, ahora que también
        // entra en días con elevación lateral o extensión de tríceps, salían días de 49 minutos en 45.
        const at = day.indexOf(victim)
        day.splice(at, 1)
        if (fits(day, room)) return
        day.splice(at, 0, victim)
      }
      day.splice(day.indexOf(p), 1)
    }
  })
  // Y el press añadido no descompensa la semana: si el empuje pasa de PUSH_PULL_MAX veces el tirón, ceden series
  // otros press de la semana (no el primero de su día ni por debajo de su mínimo).
  for (let k = 0; k < 20 && pushExcess(totals()) > 0; k++) {
    const q = days.flatMap((day) => day.filter((x, i) => i > 0 && x.kind !== 'conditioning' && PUSH_GROUPS.has(mainGroup(x)) && x.ex.sets > floor(x)))
      .sort((a, b) => b.ex.sets - a.ex.sets)[0]
    if (!q) break
    q.ex.sets--
  }
  // Ni pasa del máximo de pecho u hombro: con 6 días de cuerpo completo salían 19 series de pecho para 15. Ceden los
  // demás press de ese grupo (el añadido, a 2, ya está por debajo de su mínimo y no baja).
  for (let k = 0; k < 20; k++) {
    const v = totals()
    const g = [...PUSH_GROUPS].find((x) => v[x] > ranges[x][1])
    if (g === undefined) break
    const q = days.flatMap((day) => day.filter((x, i) => i > 0 && x.kind !== 'conditioning' && mainGroup(x) === g && x.ex.sets > floor(x)))
      .sort((a, b) => b.ex.sets - a.ex.sets)[0]
    if (!q) break
    q.ex.sets--
  }
}

function coreLast(days: Picked[][]) {
  for (const day of days) {
    const core = day.filter((p) => p.kind === 'core')
    const rest = day.filter((p) => p.kind !== 'core' && p.kind !== 'conditioning')
    day.splice(0, day.length, ...rest, ...core, ...day.filter((p) => p.kind === 'conditioning'))
  }
}

function tidyDays(w: Week) {
  const { days, c, ranges, N, shares, mainGroup, totals, floor, fits } = w
  // El abdomen, al final del día, y el acondicionamiento detrás de todo: lo que añadía el ajuste quedaba entre la
  // sentadilla y la extensión de cuádriceps, y los escaladores, antes de los gemelos.
  coreLast(days)
  // Empuje y tirón también dentro de cada día: un Torso B salía con 9 series de press y 3 de remo, aunque la semana
  // cuadrara. Mientras el empuje del día pase de 1,5 veces el tirón, una serie pasa de un press (no el primero) a un
  // tirón, o el tirón sube una si cabe; sin sacar ningún grupo de su rango.
  for (const day of days) {
    const side = (k: 0 | 1) => day.reduce((n, p) => n + shares(p)[N + k] * p.ex.sets, 0)
    const pushes = day.filter((p, i) => i > 0 && p.kind !== 'conditioning' && PUSH_GROUPS.has(mainGroup(p)))
    const pulls = day.filter((p) => p.kind !== 'conditioning' && mainGroup(p) === BACK_GROUP)
    if (!pulls.length) continue
    // Ningún grupo sale de su rango por esto (o no empeora si ya estaba fuera).
    const totals0 = totals()
    const ok = () => { const v = totals(); return fits(day) && v.slice(0, N).every((x, g) => x <= ranges[g][1] || x <= totals0[g]) && pushes.concat(pulls).every((p) => v[mainGroup(p)] >= Math.min(ranges[mainGroup(p)][0], totals0[mainGroup(p)])) }
    for (let k = 0; k < 4 && side(0) > 1.5 * side(1); k++) {
      const lo = [...pulls].sort((a, b) => a.ex.sets - b.ex.sets).find((p) => p.ex.sets < setCap(p.kind, c.level))
      const hi = [...pushes].sort((a, b) => b.ex.sets - a.ex.sets).find((p) => p.ex.sets > floor(p))
      if (lo && hi) { lo.ex.sets++; hi.ex.sets--; if (ok()) continue; lo.ex.sets--; hi.ex.sets++ }
      if (lo) { lo.ex.sets++; if (ok()) continue; lo.ex.sets-- }
      if (hi) { hi.ex.sets--; if (ok()) continue; hi.ex.sets++ }
      break
    }
  }
}

function balanceWeekPushPull(w: Week) {
  const { days, c, ranges, N, mainGroup, totals, fits } = w
  // Y en la semana entera: si, aun cuadrando cada día, el empuje pasa de 1,5 veces el tirón (3 días de cuerpo completo en casa), una
  // serie más a un tirón donde quepa (quitando antes una serie de acondicionamiento del día si hace falta), sin sacar ningún grupo
  // de su rango.
  for (let k = 0; k < 6; k++) {
    const v = totals()
    if (v[N] <= 1.5 * v[N + 1]) break
    let added = false
    for (const day of days) {
      for (const lo of day.filter((p) => p.kind !== 'conditioning' && mainGroup(p) === BACK_GROUP && p.ex.sets < setCap(p.kind, c.level))) {
        const cond = day.find((p) => p.kind === 'conditioning' && p.ex.sets > 1)
        lo.ex.sets++
        let freed = false
        if (!fits(day) && cond) { cond.ex.sets--; freed = true }
        const after = totals()
        if (fits(day) && after.slice(0, N).every((x, g) => x <= ranges[g][1] || x <= v[g])) { added = true; break }
        lo.ex.sets--
        if (freed) cond!.ex.sets++
      }
      if (added) break
    }
    if (!added) break
  }
}

function raiseLowGroups(w: Week) {
  const { days, c, add, ranges, N, mainGroup, totals, tryRaise } = w
  // Por último, los grupos que siguen por debajo de su mínimo (bíceps sin barra, isquios en casa, pecho en «perder grasa» de 45
  // min): una serie más a su ejercicio o, si ninguno admite más, uno nuevo a 2 series en un día de su zona. Para hacer sitio se
  // quita antes una serie de acondicionamiento; y si así el empuje pasara de 1,5 veces el tirón, se sube también un tirón.
  // Nada de esto puede pasar un grupo de su máximo ni dejar un día fuera de su tiempo.
  for (let k = 0; k < 24; k++) {
    const before = totals()
    const lows = before.slice(0, N).map((x, g) => ({ g, gap: ranges[g][0] - x })).filter((x) => x.gap > 1e-9 && x.g !== ABS_GROUP).sort((a, b) => b.gap - a.gap)
    let done = false
    for (const { g } of lows) {
      // 1) Una serie más a un ejercicio suyo.
      for (const day of days) {
        for (const p of day.filter((q) => q.kind !== 'conditioning' && mainGroup(q) === g && q.ex.sets < setCap(q.kind, c.level))) {
          if (tryRaise(day, p, before)) { done = true; break }
        }
        if (done) break
      }
      if (done) break
      // 2) Uno nuevo a 2 series, en un día de su zona.
      const leg = isLegGroup(g)
      for (let d = 0; d < days.length && !done; d++) {
        const day = days[d]
        if (!day.some((q) => { const m = mainGroup(q); return m >= 0 && m !== ABS_GROUP && isLegGroup(m) === leg })) continue
        for (const slot of GROUP_SLOTS[g]) {
          const p = add(d, slot)
          if (!p || mainGroup(p) !== g || day.some((q) => q.ex.exercise.id === p.ex.exercise.id)) continue
          p.ex.sets = 2
          const at = day.findIndex((q) => q.kind === 'conditioning')
          day.splice(at < 0 ? day.length : at, 0, p)
          p.ex.sets = 1
          if (tryRaise(day, p, before)) { done = true; break }
          day.splice(day.indexOf(p), 1)
        }
      }
      if (done) break
    }
    if (!done) break
  }
}

/** Reparto dentro de los rangos: ni el femoral muy por encima del cuádriceps, ni
 * el bíceps disparado. Primero sube lo corto (si cabe) y, si no, quita series de lo que sobra sin dejar nada bajo mínimos. */
function evenOut(w: Week) {
  const { days, c, add, ranges, N, shares, mainGroup, totals, floor, fits, tryRaise, withinAll } = w
  const raise = (g: number) => {
    const before = totals()
    if (before[g] + 1 > ranges[g][1]) return false
    return days.some((day) => day.some((p) => p.kind !== 'conditioning' && mainGroup(p) === g && p.ex.sets < setCap(p.kind, c.level) && tryRaise(day, p, before)))
  }
  const lower = (g: number) => {
    const before = totals()
    for (const day of days) {
      for (const p of day) {
        if (p.kind === 'conditioning' || mainGroup(p) !== g || p.ex.sets <= floor(p)) continue
        const mine = shares(p)
        if (!mine.slice(0, N).every((x, i) => x === 0 || before[i] - x >= ranges[i][0])) continue
        p.ex.sets--
        if (withinAll(before)) return true
        p.ex.sets++
      }
    }
    return false
  }
  // Pecho muy por detrás del hombro o del cuádriceps: una apertura más en un día de pecho donde quepa (si hace falta, con series que sobren a otro)
  // (en las plantillas va al final y el tiempo la dejaba fuera).
  const chest = groupOf('pectorals')
  const addFly = () => {
    const before = totals()
    if (before[chest] >= CHEST_SHARE * Math.max(before[groupOf('delts')], before[groupOf('quads')]) || before[chest] + 2 > ranges[chest][1]) return
    for (let d = 0; d < days.length; d++) {
      const day = days[d]
      // Sin una segunda apertura el mismo día.
      if (!day.some((p) => mainGroup(p) === chest) || day.some((p) => mainGroup(p) === chest && slots.chestFly.match.test(p.ex.exercise.id))) continue
      const p = add(d, 'chestFly')
      if (!p || mainGroup(p) !== chest || day.some((q) => q.ex.exercise.id === p.ex.exercise.id)) continue
      p.ex.sets = 2
      const at = day.findIndex((q) => q.kind === 'conditioning')
      const where = at < 0 ? day.length : at
      day.splice(where, 0, p)
      p.ex.sets = 1
      // tryRaise hace sitio con series que sobren a otro; si con eso el empuje se dispara, no se pone.
      const sets = day.map((q) => q.ex.sets)
      if (tryRaise(day, p, before)) {
        if (totals()[N] <= PUSH_PULL_MAX * totals()[N + 1]) return
        day.forEach((q, i) => { q.ex.sets = sets[i] })
      }
      day.splice(where, 1)
    }
  }
  // Con dos press de hombro o más en la semana y el pecho muy atrás, el último pasa a ser de pecho: el hombro ya
  // trabaja en los press de pecho.
  const pressForChest = () => {
    const before = totals()
    const delts = groupOf('delts')
    if (before[chest] >= CHEST_SHARE * before[delts]) return
    const presses = days.flatMap((day, d) => day.map((q, i) => ({ q, d, i })).filter(({ q }) => q.kind === 'compound' && mainGroup(q) === delts))
    if (presses.length < 2) return
    for (const { q, d, i } of presses.reverse()) {
      // Con material, un press de verdad: salía una flexión declinada en un gimnasio completo.
      const loaded = c.equipment === 'gym' || c.equipment === 'dumbbells' || c.equipment === 'home'
      // Solo los preferidos del hueco (buscando en todo el catálogo entraban flexiones rarísimas), repitiendo el de otro día si hace falta.
      const usual = (slot: 'inclinePress' | 'chestPress', repeat: boolean) => {
        const x = add(d, slot, repeat)
        return x && slots[slot].preferred.includes(x.ex.exercise.id) && !(loaded && /push.?up/i.test(x.ex.exercise.id)) ? x : undefined
      }
      const p = usual('inclinePress', false) ?? usual('chestPress', false) ?? usual('inclinePress', true) ?? usual('chestPress', true)
      if (!p || mainGroup(p) !== chest || days[d].some((x) => x.ex.exercise.id === p.ex.exercise.id)) continue
      p.ex.sets = q.ex.sets
      days[d].splice(i, 1, p)
      const v = totals()
      if (fits(days[d]) && withinAll(before) && v[delts] >= ranges[delts][0] && v[groupOf('triceps')] <= ranges[groupOf('triceps')][1]) return
      days[d].splice(i, 1, q)
    }
  }
  pressForChest()
  addFly()
  addFly()
  for (let k = 0; k < 18; k++) {
    const v = totals()
    const done = (v[HAM_GROUP] > v[QUAD_GROUP] + LEG_GAP && (raise(QUAD_GROUP) || lower(HAM_GROUP)))
      || (v[BICEPS_GROUP] > BICEPS_MANY && lower(BICEPS_GROUP))
      // El femoral no se lleva más series que el pecho (en 4-5 días lo pasaba por 6 o más): una más de pecho si
      // cabe y, si no, una menos de femoral.
      || (v[HAM_GROUP] > v[chest] + HAM_OVER_CHEST && ((v[N] + 1 <= PUSH_PULL_EVEN * v[N + 1] && raise(chest)) || lower(HAM_GROUP)))
      // Pecho aún corto: una serie más a un press o apertura que ya esté, con las mismas condiciones de tiempo y rangos.
      || (v[chest] < CHEST_SHARE * Math.max(v[groupOf('delts')], v[QUAD_GROUP]) && v[N] + 1 <= PUSH_PULL_EVEN * v[N + 1] && raise(chest))
      // Empuje claramente por delante del tirón: más remo si cabe y, si no, menos hombro, tríceps o pecho.
      || (v[N] > PUSH_PULL_EVEN * v[N + 1] && (raise(BACK_GROUP) || lower(groupOf('delts')) || lower(groupOf('triceps')) || lower(groupOf('pectorals'))))
    if (!done) break
  }
  dropSpareCurl(w)
}

// Si el femoral sigue muy por delante del pecho y ese día ya tiene otro de femoral, sobra el segundo (el curl en
// accesorio no baja de 2 series: solo se puede quitar entero), sin dejar el femoral bajo su mínimo.
/**
 * Un día de siete o más ejercicios con cuatro o más a dos series es una lista de la compra, no una sesión: se quitan los
 * de dos series que más sobran, mientras ningún grupo baje de su mínimo semanal.
 */
function tidyCrowded(w: Week) {
  const { days, ranges, N, shares, totals } = w
  for (const day of days) {
    for (let k = 0; k < 4; k++) {
      const work = day.filter((p) => p.kind !== 'conditioning')
      if (work.length < 7 || work.filter((p) => p.ex.sets === 2).length < 4) break
      const before = totals()
      const out = work.findLast((p) => p.ex.sets === 2 && p.kind === 'accessory' && !['pectorals', 'biceps', 'triceps', 'delts'].includes(p.ex.exercise.muscle)
        && shares(p).slice(0, N).every((x, i) => x === 0 || before[i] - x * 2 >= ranges[i][0]))
      if (!out) break
      day.splice(day.indexOf(out), 1)
      // El tiempo que deja libre vuelve en series de los que quedan (sin pasar de su tope ni de lo que cabe), para no perder volumen.
      for (const p of day) if (p.kind !== 'conditioning' && p.ex.sets < setCap(p.kind, w.c.level)) w.tryRaise(day, p, totals())
    }
  }
}

function dropSpareCurl(w: Week) {
  const { days, ranges, mainGroup, totals } = w
  const chest = groupOf('pectorals')
  for (const day of days) {
    const v = totals()
    if (v[HAM_GROUP] <= v[chest] + HAM_OVER_CHEST || day.length <= 3) continue
    const hams = day.filter((p) => p.kind !== 'conditioning' && mainGroup(p) === HAM_GROUP)
    const spare = hams.findLast((p) => p.kind === 'accessory')
    if (hams.length < 2 || !spare || v[HAM_GROUP] - spare.ex.sets < ranges[HAM_GROUP][0] + 2) continue
    day.splice(day.indexOf(spare), 1)
  }
}

function tidySingleSets(w: Week) {
  const { days, c, fits } = w
  // Ningún ejercicio a una sola serie (los «Escaladores 1×15-20» de relleno no aportan nada): a dos si cabe y, si no, fuera (menos el acondicionamiento).
  // Un día se queda con 2 ejercicios como mínimo, y sin tocar el volumen de un grupo que ya iba justo.
  for (const day of days) {
    for (const p of [...day].filter((q) => q.ex.sets === 1)) {
      p.ex.sets = 2
      if (fits(day)) continue
      p.ex.sets = 1
      // El acondicionamiento de «Perder grasa» se queda aunque sea a una serie: es lo que promete el objetivo.
      if (p.kind !== 'conditioning' && day.length > 3) day.splice(day.indexOf(p), 1)
      // Con tres justos, antes dos series y un par de minutos más que quedarse en dos ejercicios.
      else if (p.kind !== 'conditioning' && dayMinutes(day.map((q) => (q === p ? { ...q.ex, sets: 2 } : q.ex))) <= c.minutes + 2 * TIME_SLACK) p.ex.sets = 2
    }
  }
  evenArms(w)
}

function evenArms(w: Week) {
  const { days, c, ranges, mainGroup, totals, floor, fits } = w
  // Bíceps y tríceps del mismo día, como mucho a una serie de diferencia (Torso B salía con curl 4× y francés 2×):
  // una serie pasa del que más tiene al otro si cabe.
  for (const day of days) {
    const arms = day.filter((p) => p.kind !== 'conditioning' && ARM_GROUPS.has(mainGroup(p)))
    for (let k = 0; k < 4; k++) {
      const sorted = [...arms].sort((a, b) => a.ex.sets - b.ex.sets)
      const [lo, hi] = [sorted[0], sorted[sorted.length - 1]]
      if (!lo || !hi || mainGroup(lo) === mainGroup(hi) || hi.ex.sets - lo.ex.sets < 2 || lo.ex.sets >= setCap(lo.kind, c.level)) break
      // Sin dejar ningún grupo fuera de su rango (el bíceps se quedaba en 9 de 10): pasar una serie, o si no, una más
      // al que tiene menos.
      const inRange = () => { const v = totals(); return fits(day) && [hi, lo].every((p) => v[mainGroup(p)] >= ranges[mainGroup(p)][0] && v[mainGroup(p)] <= ranges[mainGroup(p)][1]) }
      hi.ex.sets--; lo.ex.sets++
      if (inRange()) continue
      hi.ex.sets++
      if (inRange()) continue
      // O una serie menos de otro del día para hacerle sitio (también del primero, que no baja de 3; sin dejar su grupo
      // bajo su mínimo): en Torso B, el press inclinado de 4 a 3 deja curl y francés a 3 y 3.
      const v = totals()
      const other = [...day.slice(1), day[0]].find((q) => {
        if (arms.includes(q) || q.kind === 'conditioning' || q.ex.sets <= floor(q) || (mainGroup(q) >= 0 && v[mainGroup(q)] - 1 < ranges[mainGroup(q)][0])) return false
        q.ex.sets--
        const ok = inRange()
        q.ex.sets++
        return ok
      })
      if (!other) {
        // Y si no hay sitio ni margen, una serie menos al que más tiene (tríceps a 4 con su grupo ya en el máximo).
        lo.ex.sets--
        if (hi.ex.sets <= floor(hi)) break
        hi.ex.sets--
        if (inRange()) continue
        hi.ex.sets++
        break
      }
      other.ex.sets--
    }
  }
}

function addDirectShoulders(w: Week) {
  const { days, c, add, ranges, N, mainGroup, totals, fits, onlyOne, withinAll, tryRaise } = w
  // Series directas: el hombro lateral y posterior salían casi sin series propias (el hombro se llena de rebote con los
  // press, y el balanceo por grupo no lo ve). Cada uno tiene su mínimo de series de su ejercicio: una serie más a uno que ya haya o, si no hay, uno nuevo a 2 series en un día de torso (o cuerpo completo),
  // con las mismas condiciones que el paso anterior: nada pasa de su máximo ni se sale del tiempo del día.
  if (c.days >= 3 && c.minutes >= 45) {
    const beginner = c.level === 'beginner'
    const targets: { slots: SlotName[]; min: number; is: (e: Exercise) => boolean }[] = [
      { slots: ['lateralRaise'], min: beginner ? 2 : 3, is: (e) => e.muscle === 'delts' && DIRECT_LATERAL.test(e.id) },
      { slots: ['rearDelt'], min: 2, is: (e) => e.muscle === 'delts' && DIRECT_REAR.test(e.id) },
    ]
    // Un intento que deja algún grupo por debajo de su mínimo (los donantes también cuentan de rebote: una sentadilla
    // menos baja el glúteo) se deshace entero: días, ejercicios y series.
    const attempt = (run: () => boolean) => {
      const before = totals()
      const saved = days.map((day) => [...day])
      const sets = days.flat().map((p) => p.ex.sets)
      if (run()) {
        const v = totals()
        if (v.slice(0, N).every((x, g) => g === ABS_GROUP || x >= Math.min(before[g], ranges[g][0]) - 1e-9)) return true
      }
      days.forEach((day, i) => day.splice(0, day.length, ...saved[i]))
      days.flat().forEach((p, i) => { p.ex.sets = sets[i] })
      return false
    }
    /** Diferencia de series entre bíceps y tríceps en cada día (la regla de «brazos del mismo día»: a una serie como mucho). */
    const armGaps = () => days.map((day) => {
      const sum = (m: string) => day.reduce((n, q) => n + (q.kind !== 'conditioning' && q.ex.exercise.muscle === m ? q.ex.sets : 0), 0)
      return Math.abs(sum('biceps') - sum('triceps'))
    })
    /** Sube una serie a un ejercicio de cada grupo que haya quedado bajo su mínimo (o el de antes). */
    const compensate = (before: number[]) => {
      for (let g = 0; g < N; g++) {
        if (g === ABS_GROUP || ARM_GROUPS.has(g)) continue
        for (let k = 0; k < 3 && totals()[g] < Math.min(before[g], ranges[g][0]) - 1e-9; k++) {
          const raised = days.some((d2) => d2.some((q) => q.kind !== 'conditioning' && mainGroup(q) === g && q.ex.sets < setCap(q.kind, c.level) && tryRaise(d2, q, before, -2, 1)))
          if (!raised) return false
        }
      }
      return true
    }
    for (const target of targets) {
      for (let k = 0; k < 6; k++) {
        const have = days.reduce((n, day) => n + day.reduce((m, p) => m + (p.kind !== 'conditioning' && target.is(p.ex.exercise) ? p.ex.sets : 0), 0), 0)
        if (have >= target.min) break
        const before = totals()
        let done = false
        for (const day of days) {
          for (const p of day.filter((q) => q.kind !== 'conditioning' && target.is(q.ex.exercise) && q.ex.sets < setCap(q.kind, c.level))) {
            if (attempt(() => tryRaise(day, p, before, -2, 1))) { done = true; break }
          }
          if (done) break
        }
        if (done) continue
        for (let d = 0; d < days.length && !done; d++) {
          const day = days[d]
          if (!day.some((q) => { const m = mainGroup(q); return m >= 0 && m !== ABS_GROUP && !isLegGroup(m) })) continue
          for (const slot of target.slots) {
            const p = add(d, slot)
            if (!p || !target.is(p.ex.exercise) || day.some((q) => q.ex.exercise.id === p.ex.exercise.id)) continue
            if (attempt(() => {
              p.ex.sets = 1
              const at = day.findIndex((q) => q.kind === 'conditioning')
              day.splice(at < 0 ? day.length : at, 0, p)
              return tryRaise(day, p, before, -2, 1)
            })) { done = true; break }
            // Y si el día no tiene sitio: el nuevo ocupa el lugar de un accesorio de otro grupo (que no se quede sin su único
            // ejercicio del día ni baje de su mínimo: lo comprueba el intento).
            for (const q of day.filter((x) => x.kind === 'accessory' && !targets.some((o) => o.is(x.ex.exercise)) && !onlyOne(day, x))) {
              if (attempt(() => {
                const gaps = armGaps()
                const at = day.indexOf(q)
                p.ex.sets = Math.max(2, Math.min(q.ex.sets, 3))
                day.splice(at, 1, p)
                // Si el accesorio que cede era de un grupo justo en su mínimo (el fly de cable, el pecho de «Perder grasa»), se le sube una serie a su ejercicio principal.
                return fits(day) && withinAll(before, 1) && compensate(before) && armGaps().every((g, i) => g <= Math.max(1, gaps[i]))
              })) { done = true; break }
            }
            if (done) break
          }
        }
        if (!done) break
      }
    }
  }
}

/** Lo más que el femoral puede ir por delante del pecho, en series a la semana. */
const CHEST_HAM_GAP = 2

/**
 * El femoral suma de rebote en pesos muertos y puentes, y quedaban semanas de 6 series de pecho y 12 de femoral.
 * Mientras la diferencia pase de CHEST_HAM_GAP: una serie más a un press si cabe, y si no, una menos a un ejercicio
 * de femoral (sin bajarlo de su mínimo).
 */
function evenChestHams(w: Week) {
  const { days, c, ranges, mainGroup, totals, floor, tryRaise } = w
  const chest = groupOf('pectorals'), ham = groupOf('hamstrings')
  for (let k = 0; k < 24; k++) {
    const v = totals()
    if (v[ham] - v[chest] <= CHEST_HAM_GAP) return
    const raised = v[chest] < ranges[chest][1] && days.some((day) => day.some((p) => p.kind !== 'conditioning'
      && mainGroup(p) === chest && p.ex.sets < setCap(p.kind, c.level) && tryRaise(day, p, v)))
    if (raised) continue
    const q = days.flatMap((day) => day.filter((p, i) => p.kind !== 'conditioning' && mainGroup(p) === ham && p.ex.sets > Math.max(floor(p), i ? 0 : 3)))
      .sort((a, b) => b.ex.sets - a.ex.sets)[0]
    if (!q) return
    q.ex.sets--
    if (totals()[ham] < ranges[ham][0]) { q.ex.sets++; return }
  }
}

function balanceWeek(days: Picked[][], c: GeneratorConfig, add: (day: number, slot: SlotName, repeat?: boolean) => Picked | undefined, fullBody: boolean[] = []) {
  const w = weekBalance(days, c, add, fullBody)
  balanceGroups(w)
  addDirectArms(w)
  addPresses(w)
  tidyDays(w)
  balanceWeekPushPull(w)
  evenChestHams(w)
  raiseLowGroups(w)
  evenOut(w)
  tidySingleSets(w)
  addDirectShoulders(w)
  // Otra vez: lo que añaden las últimas fases quedaba detrás del abdomen.
  coreLast(days)
  return w
}

/**
 * Si aún sobra mucho femoral y no cabe más pecho, el segundo ejercicio de femoral de un día deja su sitio a uno
 * de pecho (salvo el primero del día).
 */
export function chestForHam(days: Picked[][], c: GeneratorConfig, add: (day: number, slot: SlotName) => Picked | undefined) {
  const ham = groupOf('hamstrings'), chest = groupOf('pectorals')
  const gap = () => {
    const v = [0, 0]
    for (const p of days.flat()) if (countsForVolume(p.ex.exercise.id, p.ex.exercise.category)) {
      const s = groupShares(p.ex.exercise.muscle, p.ex.exercise.secondaryMuscles)
      v[0] += s[ham] * p.ex.sets
      v[1] += s[chest] * p.ex.sets
    }
    return v[0] - v[1]
  }
  days.forEach((day, d) => {
    if (gap() <= CHEST_HAM_GAP + 1 || day.some((p) => p.ex.exercise.muscle === 'pectorals')) return
    const spare = day.findLastIndex((p, i) => i > 0 && p.kind !== 'conditioning' && p.ex.exercise.muscle === 'hamstrings')
    if (spare < 0 || !days.some((other) => other !== day && other.some((p) => p.ex.exercise.muscle === 'hamstrings'))) return
    for (const slot of ['chestFly', 'chestPress', 'inclinePress'] as const) {
      const found = add(d, slot)
      if (!found) continue
      const next = { ...found, ex: { ...found.ex, sets: Math.min(found.ex.sets, 3) } }
      if (dayMinutes(day.map((p, i) => (i === spare ? next.ex : p.ex))) > c.minutes + TIME_SLACK) continue
      // Sin que el empuje se vaya por delante del tirón.
      const [push, pull] = days.flat().map((p) => (p === day[spare] ? next : p)).reduce((n, p) => {
        if (!countsForVolume(p.ex.exercise.id, p.ex.exercise.category)) return n
        const s = pushPullShares(p.ex.exercise.muscle, p.ex.exercise.secondaryMuscles)
        return [n[0] + s[0] * p.ex.sets, n[1] + s[1] * p.ex.sets]
      }, [0, 0])
      if (push > PUSH_PULL_EVEN * pull) continue
      day[spare] = next
      return
    }
  })
  coreLast(days)
}

/**
 * Ningún día con dos ejercicios: se añade un tercero corto a dos series, quitando antes una serie a los que
 * llevan cuatro si hace falta para que quepa.
 */
export function thirdExercise(days: Picked[][], c: GeneratorConfig, add: (day: number, slot: SlotName) => Picked | undefined) {
  days.forEach((day, d) => {
    if (day.length !== 2) return
    const legs = day.some((p) => p.ex.exercise.bodyPart === 'legs')
    const slots: SlotName[] = legs ? ['calves', 'core', 'legCurl'] : ['core', 'lateralRaise', 'rearDelt']
    for (const slot of slots) {
      if (slot === 'core' && day.some((p) => p.ex.exercise.muscle === 'abs')) continue
      const found = add(d, slot)
      if (!found) continue
      const next = [...day.map((p) => ({ ...p.ex, sets: Math.min(p.ex.sets, 3) })), { ...found.ex, sets: 2 }]
      if (dayMinutes(next) > c.minutes + TIME_SLACK) continue
      day.forEach((p, i) => { p.ex.sets = next[i].sets })
      day.push({ ...found, ex: { ...found.ex, sets: 2 } })
      return
    }
  })
  coreLast(days)
}

/** Bici y elíptica: en gimnasio, el cardio de máquina de toda la vida (diez minutos seguidos, no series). */
const CARDIO_MACHINES = ['Bicycling_Stationary', 'Elliptical_Trainer']

/**
 * Repaso del acondicionamiento en gimnasio: una máquina en uno de cada dos huecos, en lugar de lo de suelo para
 * quien empieza (andar a gatas en un gimnasio) y de los balanceos cuando el femoral ya va muy por delante del
 * pecho. Solo si cabe en el tiempo del día.
 */
function cardioMachines(days: Picked[][], c: GeneratorConfig, catalog: Catalog) {
  if (c.equipment !== 'gym') return
  const sets = (group: number) => days.flat().reduce((n, p) => n + (countsForVolume(p.ex.exercise.id, p.ex.exercise.category)
    ? groupShares(p.ex.exercise.muscle, p.ex.exercise.secondaryMuscles)[group] * p.ex.sets : 0), 0)
  let slot = 0, used = 0
  for (const day of days) {
    day.forEach((p, i) => {
      if (p.kind !== 'conditioning') return
      const surplus = p.ex.exercise.muscle === 'hamstrings' && sets(groupOf('hamstrings')) > sets(groupOf('pectorals')) + HAM_OVER_CHEST
      const turn = slot++ % 2 === 1
      if (!surplus && !turn && !EASY_CONDITIONING.includes(p.ex.exercise.id)) return
      const swap = (id: string, patch: Partial<GeneratedExercise> = {}) => {
        const exercise = catalog.get(id)
        if (!exercise || day.some((q) => q.ex.exercise.id === id)) return false
        const next = { ...p, ex: { ...p.ex, ...patch, exercise } }
        if (dayMinutes(day.map((q) => (q === p ? next.ex : q.ex))) > c.minutes + TIME_SLACK) return false
        day[i] = next
        return true
      }
      if (swap(CARDIO_MACHINES[used % CARDIO_MACHINES.length], { sets: 1 })) used++
      else if (surplus) void (swap('Mountain_Climbers') || swap('Battling_Ropes'))
    })
  }
}

/**
 * El nombre de un día con su letra por orden de aparición: con Torso / Pierna + Cuerpo completo salían «Cuerpo
 * completo C» sin A ni B, y en la biblioteca, «Empuje» y «Empuje B». Un tipo que solo sale una vez va sin letra, y
 * una plantilla que se repite conserva su letra («Casa A, B, A»).
 */
function dayName(templates: Template[], index: number): string {
  const base = (x: Template) => t(...x.name).replace(/ [A-C]$/, '')
  const kinds = [...new Set(templates.filter((x) => base(x) === base(templates[index])))]
  return kinds.length < 2 ? base(templates[index]) : `${base(templates[index])} ${'ABC'[kinds.indexOf(templates[index])]}`
}

/** `variation` desplaza la elección en cada hueco para obtener una alternativa al mismo plan. */
/** Las reglas que la primera propuesta cumple siempre y alguna variación no (sin ningún press un día, mucho más empuje que tirón). */
function sound(p: GeneratedProgram, c: GeneratorConfig): boolean {
  const v = new Array<number>(MAIN_GROUPS.length + 2).fill(0)
  for (const d of p.days) for (const x of d.exercises) {
    if (countsForVolume(x.exercise.id, x.exercise.category)) [...groupShares(x.exercise.muscle, x.exercise.secondaryMuscles), ...pushPullShares(x.exercise.muscle, x.exercise.secondaryMuscles)].forEach((s, g) => { v[g] += s * x.sets })
  }
  const long = c.minutes >= 45
  if (long && c.days >= 3 && v[MAIN_GROUPS.length] > 1.5 * v[MAIN_GROUPS.length + 1]) return false
  if (long && v.slice(0, MAIN_GROUPS.length).some((x, g) => x > groupRange(c.goal, c.level, g)[1] + 2)) return false
  return p.days.every((d) => (!long || d.exercises.length > 2) && (!/completo|full|entier|inteiro/i.test(d.name) || d.exercises.some((x) => PUSH_MUSCLES.includes(x.exercise.muscle))))
}

/** `variation` > 0 es «Otra propuesta»: si sale una que rompe las reglas, se prueba otra y, en último caso, la primera. */
export function generate(c: GeneratorConfig, catalog: Catalog, variation = 0): GeneratedProgram {
  const tries = variation ? [variation, variation + 7, variation + 13] : []
  for (const v of tries) {
    const p = build(c, catalog, v)
    if (sound(p, c)) return p
  }
  return build(c, catalog, 0)
}

function build(c: GeneratorConfig, catalog: Catalog, variation: number): GeneratedProgram {
  const [splitName, templates] = split(c)
  const n = exerciseCount(c.minutes)
  const allowed = new Set(equipmentInfo(c.equipment).allowed)

  const choose = (template: Template, name: SlotName, variant: number, chosen: GeneratedExercise[], used: Set<string>) =>
    pickOrSubstitute(name, variant + variation, allowed, used, catalog,
      // En la Pierna B de fuerza, la sentadilla frontal (secundaria, a 6-10) sí va tras el peso muerto pesado.
      { level: c.level, bar: c.equipment === 'gym' || !!c.pullupBar, equipment: c.equipment, strict: true, generated: true, noImpact: c.noImpact, ...dayRules(chosen), bigLiftUsed: false, ...(template === strengthLowerB && name === 'squat' ? { axialUsed: false } : {}) })
  const schemeFor = ({ exercise, slot }: Chosen, picked: Picked[]) => {
    const s = scheme(slot.kind, c)
    // Fuerza: pesado (3-5) solo el básico principal del día; los demás básicos, de volumen. Si no, un día de
    // pierna eran 15 series a 3-5 (peso muerto, prensa y hack).
    if (c.goal === 'strength' && slot.kind === 'compound' && picked.some((p) => p.kind === 'compound')) {
      Object.assign(s, { sets: Math.max(3, s.sets - 1), repsMin: 6, repsMax: 10, rest: 120 })
    }
    return fitScheme(exercise, slot.kind, s, c.level, c.equipment)
  }
  const picked: Picked[][] = []
  templates.forEach((template, index) => {
    const list: [SlotName, number][] = template.slots.slice(0, n)
    if (c.goal === 'fatLoss' && !list.some(([s]) => s === 'conditioning')) list.push(['conditioning', index])
    // Ningún ejercicio repite el del día anterior si hay otro: salía la extensión en polea dos días seguidos, y fuera
    // del gimnasio los escaladores, las zancadas o las dominadas negativas casi todos los días (870 veces en el barrido).
    // En básicos y acondicionamiento, solo si el otro es de la lista preferida del mismo hueco: lo que sale del resto
    // del catálogo o de un hueco sustituto (una elevación de piernas por un femoral) es peor que repetir.
    const yesterday = (picked[index - 1] ?? []).map((p) => p.ex.exercise.id)
    picked.push(buildPicked(list, { minutes: c.minutes, fill: c.level },
      (name, variant, chosen, used) => {
        const usual = choose(template, name, variant, chosen, used)
        const other = choose(template, name, variant, chosen, new Set([...used, ...yesterday]))
        const loose = slots[name].kind === 'accessory' || slots[name].kind === 'core'
        // En el acondicionamiento, un salto que cuenta como serie de pierna solo si a ese músculo le queda sitio hoy: si
        // no, se descartaba y el día se quedaba sin el bloque de motor que promete «Perder grasa».
        const room = (e: Exercise) => ['cardio', 'plyometrics'].includes(e.category)
          || chosen.filter((x) => x.exercise.muscle === e.muscle && !['cardio', 'plyometrics'].includes(x.exercise.category)).reduce((n, x) => n + x.sets, 0) <= MAX_SETS_PER_SESSION - 2
        const fitsDay = slots[name].kind !== 'conditioning' || (!!other && room(other.exercise))
        return other && fitsDay && (loose || !usual || (other.slot === usual.slot && (other.slot.preferred.includes(other.exercise.id) || EASY_CONDITIONING.includes(other.exercise.id)))) ? other : usual
      },
      (found, _name, done) => schemeFor(found, done),
      undefined,
      template.slots.slice(n).filter(([s]) => s !== 'conditioning')))
  })
  const addPick = (d: number, slot: SlotName, repeat?: boolean): Picked | undefined => {
    const day = picked[d]
    const found = choose(templates[d], slot, d, day.map((p) => p.ex), new Set((repeat ? [day] : picked).flatMap((x) => x.map((p) => p.ex.exercise.id))))
    return found && { ex: { exercise: found.exercise, ...schemeFor(found, day) }, kind: found.slot.kind }
  }
  const week = balanceWeek(picked, c, addPick, templates.map((x) => [fullBodyA, fullBodyB, fullBodyC].includes(x)))
  cardioMachines(picked, c, catalog)
  // La bici quita series de pierna y deja sitio: se vuelve a cubrir lo que quede corto y a igualar pecho y femoral.
  raiseLowGroups(week)
  evenChestHams(week)
  dropSpareCurl(week)
  chestForHam(picked, c, addPick)
  evenArms(week)
  thirdExercise(picked, c, addPick)
  // Lo último puede haber dejado algún grupo bajo su mínimo (la tercera tanda recorta series): una pasada más.
  raiseLowGroups(week)
  tidyCrowded(week)
  coreLast(picked)
  const days = templates.map((_, index) => ({ name: `${t(`Día ${index + 1}`, `Day ${index + 1}`)} · ${dayName(templates, index)}`, exercises: picked[index].map((p) => p.ex) }))

  const warned = shortGroups(days, c).length >= SHORT_GROUPS_WARNING
  const short = warned ? undefined : shortNote(days, c)
  // A quien empieza se le ponen menos series: con 90 minutos elegidos salían días de 60 sin decir por qué.
  const beginnerShort = c.level === 'beginner' && c.minutes >= 75 && days.every((d) => dayMinutes(d.exercises) <= c.minutes - 20)
    ? t(`Los días salen más cortos que los ${c.minutes} minutos elegidos: empezando, con estas series basta, y más no harían avanzar antes.`, `The days are shorter than the ${c.minutes} minutes you picked: as a beginner these sets are enough, and more would not make you progress faster.`) : undefined
  // Con más nivel y 75-90 minutos también salen días cortos: por el volumen semanal por músculo, no por falta de tiempo.
  const longShort = c.level !== 'beginner' && c.minutes >= 75 && days.every((d) => dayMinutes(d.exercises) <= c.minutes - 12)
    ? t(`Los días salen más cortos que los ${c.minutes} minutos elegidos: el programa reparte las series por músculo según el volumen semanal recomendado, y más series por sesión no mejorarían el resultado. Si quieres entrenar más, añade un día.`, `The days are shorter than the ${c.minutes} minutes you picked: the program spreads sets per muscle according to the recommended weekly volume, and more sets per session would not improve the result. If you want to train more, add a day.`) : undefined
  // Empezando, el cuerpo se adapta en los días de descanso: con 5 o 6 días seguidos casi no los hay.
  const fewRest = c.level === 'beginner' && c.days >= 5
    ? t('Empezando, 5 o 6 días a la semana dejan poco descanso: con 3 o 4 avanzas igual y lo notas menos en músculos y articulaciones.', 'As a beginner, 5 or 6 days a week leave little rest: with 3 or 4 you progress just as well and your muscles and joints feel it less.') : undefined
  const notes = [beginnerShort ?? longShort ?? short, fewRest].filter(Boolean).join(' ')

  return {
    name: `${splitName} · ${goalInfo(c.goal).short}`,
    // Sin «unos 60 min»: al lado sale la duración calculada (~63′) y eran dos cifras para lo mismo.
    summary: `${t(`${c.days} días por semana`, `${c.days} days a week`)} · ${levelInfo(c.level).label} · ${equipmentInfo(c.equipment).label}`,
    days,
    ...(warned
      ? { warning: t('Con este tiempo, varios grupos quedan por debajo de las series recomendadas. Con más minutos o un día más, el programa mejora.', 'With this much time, several muscle groups stay below the recommended sets. More minutes or one more day would improve the program.') }
      : {}),
    ...(notes ? { note: notes } : {}),
  }
}

/** Con un índice de masa corporal de 30 o más (altura de Comidas y última pesada), programas sin saltos. */
export function needsLowImpact(data: { measurements: { date: number; weight?: number }[]; settings: { heightCm?: number; nutrition?: { heightCm?: number; weightKg?: number } } }): boolean {
  const height = data.settings.heightCm ?? data.settings.nutrition?.heightCm
  const weightKg = latestWeight(data.measurements) ?? data.settings.nutrition?.weightKg
  return !!height && !!weightKg && weightKg / (height / 100) ** 2 >= 30
}

// MARK: Biblioteca de programas
//
// Programas clásicos con nombres genéricos (sin copiar programas con marca). Usan los mismos huecos que
// el generador, así que se adaptan al material elegido: con mancuernas, la sentadilla pasa a ser
// sentadilla con mancuernas o goblet, etc.

type SchemeRow = [sets: number, repsMin: number, repsMax: number, rest: number]

export interface LibraryProgram {
  id: string
  name: [es: string, en: string]
  description: [es: string, en: string]
  days: number
  level: TrainingLevel
  /** Material fijo (programas pensados para casa); sin valor, el que elijas. */
  equipment?: EquipmentProfile
  /** Material de más que da por hecho (cajón y comba en el box; mochila o toalla en casa). */
  extraEquipment?: string[]
  templates: Template[]
  scheme: Record<Kind, SchemeRow>
  /** Series de un hueco concreto (en el 5×5, el peso muerto va a 1×5: con 5 series se acumula demasiada fatiga). */
  setsFor?: Partial<Record<SlotName, number>>
  progression?: Progression
  /** Pauta cerrada que no se recorta por tiempo (el 5×5, los circuitos): su duración ya va en la descripción. */
  fixed?: boolean
}

const HYPERTROPHY: Record<Kind, SchemeRow> = { compound: [3, 6, 10, 120], accessory: [3, 10, 15, 75], core: [3, 12, 15, 60], conditioning: [3, 10, 15, 45] }
const BEGINNER: Record<Kind, SchemeRow> = { compound: [3, 8, 12, 90], accessory: [2, 10, 15, 60], core: [2, 12, 15, 45], conditioning: [3, 10, 15, 45] }
const STRENGTH_5X5: Record<Kind, SchemeRow> = { compound: [5, 5, 5, 180], accessory: [3, 8, 12, 90], core: [3, 10, 15, 60], conditioning: [3, 10, 15, 45] }
const FUNCTIONAL: Record<Kind, SchemeRow> = { compound: [4, 6, 10, 90], accessory: [3, 10, 15, 60], core: [3, 10, 15, 45], conditioning: [4, 12, 20, 45] }
const HIIT: Record<Kind, SchemeRow> = { compound: [3, 10, 15, 30], accessory: [3, 12, 15, 30], core: [3, 10, 20, 20], conditioning: [3, 15, 20, 30] }
const HOME: Record<Kind, SchemeRow> = { compound: [3, 10, 15, 75], accessory: [3, 12, 20, 45], core: [3, 15, 20, 30], conditioning: [3, 30, 40, 30] }

const strengthA = T(['Fuerza A', 'Strength A'], [['squat', 0], ['chestPress', 0], ['horizontalPull', 0]])
const strengthB = T(['Fuerza B', 'Strength B'], [['squat', 0], ['shoulderPress', 0], ['hinge', 0]])
const homeA = T(['Casa A', 'Home A'], [['squat', 2], ['chestPress', 1], ['horizontalPull', 2], ['horizontalPull', 1], ['lunge', 0], ['biceps', 0], ['core', 0]])
const homeB = T(['Casa B', 'Home B'], [['hinge', 2], ['inclinePress', 1], ['horizontalPull', 3], ['lateralRaise', 0], ['biceps', 1], ['triceps', 2], ['core', 1]])
const quickA = T(['Exprés A', 'Express A'], [['squat', 0], ['chestPress', 0], ['horizontalPull', 0], ['core', 0]])
const functionalA = T(['Funcional A', 'Functional A'], [['fnSquat', 0], ['fnPull', 0], ['fnEngine', 0], ['fnCore', 0], ['fnHinge', 1]])
const functionalB = T(['Funcional B', 'Functional B'], [['fnHinge', 0], ['fnPush', 0], ['fnEngine', 1], ['fnCore', 1], ['fnSquat', 1]])
const functionalC = T(['Funcional C', 'Functional C'], [['fnSquat', 2], ['fnPull', 1], ['fnPush', 1], ['fnEngine', 2], ['fnCore', 2]])
const hiitA = T(['HIIT A', 'HIIT A'], [['homeLegs', 0], ['homePush', 0], ['hiit', 0], ['homePull', 0], ['hiit', 1], ['homeCore', 0]])
const hiitB = T(['HIIT B', 'HIIT B'], [['homeLegs', 1], ['homePush', 1], ['hiit', 2], ['homePull', 1], ['hiit', 3], ['homeCore', 1]])
// Tercer día propio, con bisagra de cadera: repitiendo el día A los femorales se quedaban en una serie y media.
const hiitC = T(['HIIT C', 'HIIT C'], [['hinge', 0], ['homePush', 0], ['hiit', 1], ['homePull', 0], ['legCurl', 0], ['homeCore', 2]])
const quickB = T(['Exprés B', 'Express B'], [['hinge', 1], ['shoulderPress', 0], ['verticalPull', 0], ['lunge', 0]])

export const LIBRARY: LibraryProgram[] = [
  {
    id: 'fullbody3', name: ['Cuerpo completo · 3 días', 'Full body · 3 days'], days: 3, level: 'beginner',
    description: ['El mejor punto de partida: todo el cuerpo en cada sesión, tres días alternos. Pocas series y técnica primero.', 'The best starting point: the whole body every session, three non-consecutive days. Few sets and technique first.'],
    templates: [fullBodyA, fullBodyB, fullBodyC], scheme: BEGINNER,
  },
  {
    id: 'express2', name: ['Exprés · 2 días', 'Express · 2 days'], days: 2, level: 'beginner',
    description: ['Para semanas con poco tiempo: 4 ejercicios básicos por sesión, unos 40 minutos.', 'For busy weeks: 4 basic exercises per session, about 40 minutes.'],
    templates: [quickA, quickB], scheme: BEGINNER,
  },
  {
    id: 'strength5x5', name: ['Fuerza 5×5 · 3 días', 'Strength 5×5 · 3 days'], days: 3, level: 'beginner', progression: 'linear',
    description: ['Dos sesiones (A y B) que se alternan: 5 series de 5 en los básicos (1 de 5 en peso muerto) y subida de peso en cada sesión si completas todas. Clásico para ganar fuerza rápido al principio.', 'Two sessions (A and B) that alternate: 5 sets of 5 on the main lifts (1 set of 5 on deadlifts) and a weight increase each session if you complete them all. A classic for fast early strength gains.'],
    templates: [strengthA, strengthB], scheme: STRENGTH_5X5, setsFor: { hinge: 1 }, fixed: true,
  },
  {
    id: 'ppl3', name: ['Empuje / Tirón / Pierna · 3 días', 'Push / Pull / Legs · 3 days'], days: 3, level: 'intermediate',
    description: ['Cada grupo una vez por semana con bastante volumen por sesión.', 'Each group once a week with plenty of volume per session.'],
    templates: [pushA, pullA, legsA], scheme: HYPERTROPHY,
  },
  {
    id: 'upperlower4', name: ['Torso / Pierna · 4 días', 'Upper / Lower · 4 days'], days: 4, level: 'intermediate',
    description: ['Cada músculo dos veces por semana: el reparto más equilibrado para ganar músculo con 4 días.', 'Every muscle twice a week: the most balanced split for building muscle on 4 days.'],
    templates: [upperA, lowerA, upperB, lowerB], scheme: HYPERTROPHY,
  },
  {
    id: 'ppl6', name: ['Empuje / Tirón / Pierna · 6 días', 'Push / Pull / Legs · 6 days'], days: 6, level: 'advanced',
    description: ['Cada grupo dos veces por semana con dos variantes de cada sesión. Mucho volumen: para quien ya entrena con constancia.', 'Each group twice a week with two variants of each session. High volume: for people who already train consistently.'],
    templates: [pushA, pullA, legsA, pushB, pullB, legsB], scheme: HYPERTROPHY,
  },
  {
    id: 'home-dumbbells', name: ['En casa con mancuernas · 3 días', 'Home with dumbbells · 3 days'], days: 3, level: 'beginner', equipment: 'dumbbells',
    description: ['Solo mancuernas y un banco (o una silla firme). Alterna A y B.', 'Just dumbbells and a bench (or a sturdy chair). Alternate A and B.'],
    templates: [homeA, homeB, homeA], scheme: HOME,
  },
  {
    id: 'home-bodyweight', name: ['Peso corporal · 3 días', 'Bodyweight · 3 days'], days: 3, level: 'beginner', equipment: 'bodyweight',
    description: ['Sin material: flexiones, sentadillas, zancadas, remo invertido (con una mesa) y core.', 'No equipment: push-ups, squats, lunges, inverted rows (under a table) and core.'],
    templates: [homeA, homeB, homeA], scheme: HOME,
  },
  {
    id: 'functional3', name: ['Funcional · 3 días', 'Functional · 3 days'], days: 3, level: 'intermediate', extraEquipment: ['other'],
    description: ['Al estilo de un box: un básico con barra o mancuernas, gimnásticos (dominadas, pies a la barra) y un bloque de motor (remo, bici, comba). Hazlo seguido, con poco descanso.', 'Box style: a barbell or dumbbell lift, gymnastics (pull-ups, toes to bar) and an engine block (row, bike, rope). Go through it with little rest.'],
    templates: [functionalA, functionalB, functionalC], scheme: FUNCTIONAL, fixed: true,
  },
  {
    id: 'home-hiit', name: ['HIIT en casa · 3 días', 'Home HIIT · 3 days'], days: 3, level: 'beginner', equipment: 'bodyweight', extraEquipment: ['other'],
    description: ['Intenso y sin material: pierna, empuje, remo con una toalla en la puerta y bloques de cardio. Unos 40 minutos.', 'Intense and equipment-free: legs, push, towel door rows and cardio blocks. About 40 minutes.'],
    templates: [hiitA, hiitB, hiitC], scheme: HIIT, fixed: true,
  },
]

/**
 * Un programa de la biblioteca con los ejercicios del material indicado. Con `minutes`, cada día se queda
 * en las series que caben en ese tiempo (un Torso / Pierna entero son 24 series, más de una hora):
 * se recortan los últimos ejercicios, que son los accesorios.
 */
export function buildLibraryProgram(p: LibraryProgram, equipment: EquipmentProfile, catalog: Catalog, pullupBar = false, minutes?: number, noImpact = false): GeneratedProgram {
  const time: TimeFit = { minutes: minutes && !p.fixed ? minutes : Infinity }
  const allowed = new Set([...equipmentInfo(p.equipment ?? equipment).allowed, ...(p.extraEquipment ?? [])])
  const days = p.templates.map((template, index) => {
    const exercises = buildDay(template.slots, time,
      // Las reglas de nivel y material del generador (la barra de dominadas, solo con gimnasio o material
      // extra). Sentadilla y peso muerto con barra, no los dos el mismo día (peso muerto y sentadilla frontal
      // juntos es demasiado; sentadilla y rumano, sí), salvo en las pautas cerradas: el 5×5 los junta a propósito.
      (name, variant, chosen, used) => pickOrSubstitute(name, variant, allowed, used, catalog, {
        noImpact, level: p.level, // La barra, solo si la tienes: «otro material» (cajón, mochila) la daba por hecha y salían dominadas sin ella.
        bar: (p.equipment ?? equipment) === 'gym' || pullupBar, equipment: p.equipment ?? equipment,
        // `generated`: las exclusiones de principiante en gimnasio valen también aquí, salvo en las pautas cerradas (el 5×5 lleva sentadilla a propósito).
        strict: !(p.extraEquipment ?? []).includes('other'), generated: !p.fixed, ...dayRules(chosen), axialUsed: false, bigLiftUsed: !p.fixed && dayRules(chosen).bigLiftUsed,
      }),
      // La pauta del programa, ajustada al ejercicio que ha tocado con tu material (un 5×5 sin barra no es
      // sentadilla al aire a 5 repeticiones). setsFor es para el ejercicio pensado (el peso muerto 1×5 del 5×5);
      // si el hueco lo ocupa otro (sin barra, un puente), lleva las series normales.
      (found, name) => {
        const [schemeSets, repsMin, repsMax, rest] = p.scheme[found.slot.kind]
        const own = found.slot === slots[name] && found.exercise.equipment === 'barbell'
        // Remo o bici en «Funcional»: un bloque de 10 minutos, no 4 series (cada serie de distancia cuenta 10 min y el día salía de 87 min frente a 54).
        const engine = p.scheme === FUNCTIONAL && defaultTracking(found.exercise) === 'distance_time'
        return fitScheme(found.exercise, found.slot.kind, { sets: engine ? 1 : (own ? p.setsFor?.[name] : undefined) ?? schemeSets, repsMin, repsMax, rest }, p.level, p.equipment ?? equipment)
      },
      (found) => (p.progression && found.slot.kind === 'compound' ? { progression: p.progression } : {}))
    return { name: `${t(`Día ${index + 1}`, `Day ${index + 1}`)} · ${dayName(p.templates, index)}`, exercises }
  })
  const level = levelInfo(p.level).label
  return {
    name: t(...p.name),
    summary: `${t(`${p.days} días por semana`, `${p.days} days a week`)} · ${level} · ${equipmentInfo(p.equipment ?? equipment).label}`,
    days,
  }
}
