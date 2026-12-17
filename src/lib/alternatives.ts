import { slots } from './generatorSlots'
import { normalize, type Catalog, type Exercise } from './catalog'
import { suitsSwap, type EquipmentProfile, type TrainingLevel } from './generator'

// Palabras que no describen el movimiento: material, conectores y ruido de los nombres. Si contaran,
// "Curl con barra" se parecería más a "Remo con barra" que a "Curl con mancuerna".
const ignored = new Set([
  'con', 'en', 'de', 'del', 'la', 'el', 'los', 'las', 'a', 'al', 'y', 'o', 'para', 'sobre',
  'barra', 'mancuerna', 'mancuernas', 'polea', 'maquina', 'palanca', 'smith', 'banda', 'elastica',
  'kettlebell', 'trineo', 'peso', 'corporal', 'cuerda', 'z',
  'with', 'on', 'the', 'and', 'of', 'to', 'barbell', 'dumbbell', 'cable', 'lever', 'leverage', 'band', 'bands',
  'machine', 'ez', 'bar', 'bodyweight', 'weighted', 'resistance', 'rope', 'kettlebells', 'smith', 'grip', 'medium',
])

function movementWords(e: Exercise): Set<string> {
  const words = normalize(`${e.nameEs} ${e.nameEn}`).split(/[^a-zñ0-9]+/)
  return new Set(words.filter((w) => w.length > 1 && !ignored.has(w)))
}

type Pattern = 'kneeFlex' | 'hinge' | 'bridge' | 'squat' | 'lunge' | 'kneeExt' | 'row' | 'verticalPull' | 'rear' | 'lateral'
  | 'rotation' | 'overheadPress' | 'press' | 'fly' | 'curl' | 'triceps'

/** Halterofilia y gestos complejos: nunca de sustituto de algo que no lo es. */
const COMPLEX = /clean|snatch|jerk|devil|man.?maker|thruster|turkish|halo|pirate|windmill/i

/** Los que cada programa elegiría para su movimiento: a igualdad, van delante. */
const CURATED = new Set(Object.values(slots).flatMap((s) => s.preferred))

/** Necesitan a otra persona: no son sustituto de nada cuando entrenas solo. */
const NEEDS_PARTNER = /Prone_Manual_Hamstring|Partner/i

/** El movimiento de un ejercicio: el músculo y el nombre no bastan (un curl femoral no es una cargada). */
export function patternOf(e: Exercise): Pattern | undefined {
  const name = e.nameEn
  const is = (re: RegExp) => re.test(name)
  if (COMPLEX.test(name)) return undefined
  switch (e.muscle) {
    case 'hamstrings':
    case 'glutes':
      return is(/curl|glute.?ham|ham.?glute|hamstring slide|manual hamstring/i) ? 'kneeFlex'
        : is(/deadlift|good.?morning|swing|pull.?through|hyperextension|back extension/i) ? 'hinge'
          : is(/thrust|bridge|hip lift|hip extension/i) ? 'bridge'
            : is(/lunge|step/i) ? 'lunge' : undefined
    case 'quads':
      return is(/leg extension/i) ? 'kneeExt' : is(/lunge|split|step/i) ? 'lunge' : is(/squat|leg press|wall sit/i) ? 'squat' : undefined
    case 'lats':
    case 'upper-back':
      return is(/row|snow angel/i) ? 'row' : is(/pull.?up|pulldown|pull.?down|chin|power pull/i) ? 'verticalPull' : undefined
    case 'delts':
      return is(/rotation|cuban/i) ? 'rotation'
        : is(/rear|reverse fly|reverse flye|face pull|pull apart|back fly|snow angel/i) ? 'rear'
          : is(/press|pike|handstand/i) ? 'overheadPress'
            : is(/lateral|side|scaption|y raise/i) ? 'lateral' : undefined
    case 'pectorals':
      return is(/fly|flye|crossover|cross over|butterfly/i) ? 'fly' : is(/press|push.?up|pushup|dip/i) ? 'press' : undefined
    case 'biceps':
      return is(/curl/i) ? 'curl' : undefined
    case 'triceps':
      return is(/tricep|extension|pushdown|skull|kickback|dip|close/i) ? 'triceps' : undefined
    default:
      return undefined
  }
}

/** Por qué se puede cambiar cada movimiento, por orden de preferencia. Sin ninguno, mejor decir que no hay. */
// En texto y no en listas de dos: el control de traducciones las tomaba por pares español/inglés.
const swaps = (list: string) => list.split(' ') as Pattern[]
export const SWAPS: Record<Pattern, Pattern[]> = {
  kneeFlex: swaps('kneeFlex hinge'), hinge: swaps('hinge bridge'), bridge: swaps('bridge hinge'),
  squat: swaps('squat lunge'), lunge: swaps('lunge squat'), kneeExt: swaps('kneeExt squat lunge'),
  row: swaps('row verticalPull'), verticalPull: swaps('verticalPull row'),
  rear: swaps('rear'), lateral: swaps('lateral'), rotation: swaps('rotation'), overheadPress: swaps('overheadPress'),
  press: swaps('press'), fly: swaps('fly press'), curl: swaps('curl'), triceps: swaps('triceps'),
}

const family = (muscle: string) => (muscle === 'lats' || muscle === 'upper-back' ? 'back' : muscle === 'hamstrings' || muscle === 'glutes' || muscle === 'quads' ? 'legs' : muscle)

/**
 * Ejercicios que pueden sustituir a otro: el mismo movimiento (o, sin movimiento reconocido, el mismo músculo), ordenados por parecido del
 * movimiento, luego mismo tipo (fuerza, cardio…) y por último los de nombre más corto (los básicos).
 * Si se indica material, solo los que se pueden hacer con él y son razonables para el nivel (`who`): uno de fuerza
 * nunca se cambia por un estiramiento o un salto, y se prefiere cargar con lo que haya antes que hacerlo sin peso.
 */
export function alternatives(
  catalog: Catalog,
  current: { exerciseId: string; muscle: string },
  equipment: EquipmentProfile | null,
  exclude: Set<string>,
  who: { level: TrainingLevel; bar: boolean; noImpact?: boolean },
): Exercise[] {
  const base = catalog.get(current.exerciseId)
  const baseWords = base ? movementWords(base) : new Set<string>()
  const pattern = base && patternOf(base)
  const overhead = (e: Exercise) => /overhead/i.test(e.nameEn)
  // El cardio se cambia por cardio, trabaje lo que trabaje: por músculo, la sombra acababa en un press de hombro.
  const isCardio = (e: Exercise) => e.category === 'cardio' || e.category === 'plyometrics'
  const cardio = !!base && isCardio(base)
  // La máquina de remo tiene nombre de remo, pero no se cambia por un remo con mancuerna.
  const wanted = equipment && pattern && !cardio ? SWAPS[pattern] : undefined
  const score = (e: Exercise) => {
    let shared = 0
    for (const w of movementWords(e)) if (baseWords.has(w)) shared++
    // La toalla o la mochila (material «other») no cuentan como carga: iban por delante de los remos con mancuerna.
    const loaded = equipment && equipment !== 'bodyweight' && e.equipment !== 'bodyweight' && e.equipment !== 'other' ? 25 : 0
    const same = wanted ? (wanted.length - wanted.indexOf(patternOf(e)!)) * 100 : 0
    // Más difícil de lo que se cambia: de experto, saltando, sobre la cabeza, a una pierna o en plancha (renegade).
    const harder = (re: RegExp) => re.test(e.nameEn) && !(base && re.test(base.nameEn))
    const awkward = e.level === 'expert' || /jump|salto|saltando/i.test(`${e.nameEn} ${e.nameEs}`) || (base && overhead(e) && !overhead(base))
      || harder(/renegade|one.?leg|single.?leg/i)
    // En un gimnasio, bandas y suspensión quedan para el final: proponía «Jalón con banda» teniendo polea.
    // Con «with_Bands» a mitad del id («Hip_Extension_with_Bands») también.
    const homeOnly = equipment === 'gym' && /_-_With_Bands$|_with_Bands(_|$)|^Band_(?!Assisted)|_Band$|^Suspend/i.test(e.id) ? 60 : 0
    // En el gimnasio, antes las máquinas (bici, elíptica, remo).
    const machine = cardio && equipment === 'gym' && e.category === 'cardio' && e.equipment === 'machine' ? 60 : 0
    // Una flexión normal se cambia antes por la inclinada (manos en alto), que es la versión fácil, que por un press con mancuernas.
    const easier = base && /^(Pushups|Push-Up_Wide)$/.test(base.id) && /^Incline_Push-Up(_Medium)?$/.test(e.id) ? 200 : 0
    return easier + machine + same + shared * 10 + loaded - homeOnly + (CURATED.has(e.id) ? 15 : 0) + (base && e.category === base.category ? 3 : 0) - (awkward ? 40 : 0)
  }
  // Con otro movimiento reconocido vale cualquier músculo de la misma familia (jalón → remo, curl femoral → peso muerto).
  const fits = (e: Exercise) => {
    if (cardio) return isCardio(e)
    if (!wanted) return e.muscle === current.muscle && (!equipment || (!!base && COMPLEX.test(base.nameEn)) || !COMPLEX.test(e.nameEn))
    const p = patternOf(e)
    return !!p && wanted.includes(p) && (family(e.muscle) === family(current.muscle))
  }
  return catalog.exercises
    .filter((e) => e.id !== current.exerciseId && !exclude.has(e.id) && !(equipment && NEEDS_PARTNER.test(e.id)) && fits(e))
    .filter((e) => !equipment || (suitsSwap(e, equipment, who.bar, who.level, who.noImpact) && (base?.category !== 'strength' || e.category === 'strength')))
    .map((e) => ({ e, s: score(e) }))
    .sort((a, b) => b.s - a.s || a.e.name.length - b.e.name.length)
    .map(({ e }) => e)
}
