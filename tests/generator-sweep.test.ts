import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Catalog, type RawExercise } from '../src/lib/catalog'
import { dayMinutes, equipmentProfiles, generate, levels, type GeneratedProgram, type GeneratorConfig } from '../src/lib/generator'
import { slots } from '../src/lib/generatorSlots'
import { MAIN_GROUPS } from '../src/lib/labels'
import { ABS_GROUP, countsForVolume, groupRange, groupShares, PUSH_MUSCLES, pushPullShares } from '../src/lib/volume'
import { isIsolation } from '../src/lib/isolation'

// Todas las combinaciones del cuestionario (1500): los tests de reglas con unas pocas dejaban pasar casos (un grupo a
// máx + 6 con kettlebell, empuje 16,5/9 con bandas a 2 días). Cada regla, con su tolerancia y sus excepciones dichas.
const catalog = new Catalog((JSON.parse(readFileSync('public/exercises_es.json', 'utf8')) as { exercises: RawExercise[] }).exercises)
const goals = ['hypertrophy', 'strength', 'fatLoss', 'general'] as const
const all: { c: GeneratorConfig; p: GeneratedProgram; tag: string }[] = []
for (const goal of goals) for (const { id: level } of levels) for (const { id: equipment } of equipmentProfiles) for (const days of [2, 3, 4, 5, 6]) for (const minutes of [30, 45, 60, 75, 90]) {
  const c: GeneratorConfig = { goal, level, days, minutes, equipment, pullupBar: true }
  all.push({ c, p: generate(c, catalog), tag: `${goal}/${level}/${equipment}/${days}d/${minutes}` })
}

// Sin barra de dominadas, aparte (en el gimnasio la hay siempre): las pruebas solo miraban con barra y se escapaban fallos.
const noBar = all.filter(({ c }) => c.equipment !== 'gym').map(({ c, tag }) => {
  const without = { ...c, pullupBar: false }
  return { c: without, p: generate(without, catalog), tag: `${tag}/sin barra` }
})

const weekly = (p: GeneratedProgram) => {
  const v = new Array<number>(MAIN_GROUPS.length + 2).fill(0)
  for (const d of p.days) for (const x of d.exercises) {
    if (!countsForVolume(x.exercise.id, x.exercise.category)) continue
    ;[...groupShares(x.exercise.muscle, x.exercise.secondaryMuscles), ...pushPullShares(x.exercise.muscle, x.exercise.secondaryMuscles)].forEach((s, g) => { v[g] += s * x.sets })
  }
  return v
}
const groupOf = (m: string) => MAIN_GROUPS.findIndex(([, ms]) => ms.includes(m))
const fails = (list: string[], max = 0) => assert.ok(list.length <= max, `${list.length} casos:\n${list.slice(0, Number(process.env.SWEEP_LIST ?? 8)).join('\n')}`)

test('barrido: con 45 minutos o más, ningún grupo pasa de su máximo + 2', () => {
  fails(all.filter(({ c }) => c.minutes >= 45).flatMap(({ c, p, tag }) => weekly(p).slice(0, MAIN_GROUPS.length).flatMap((v, g) => {
    const [, max] = groupRange(c.goal, c.level, g)
    return v > max + 2 ? [`${tag}: ${MAIN_GROUPS[g][0][0]} ${v}/${max}`] : []
  // Sin presses de banco en «Casa» (no dice que haya banco), dos casos de hombros se pasan en medio punto de series: fuerza intermedio 4 días 90 min y perder grasa 6 días 45 min.
  })), 2)
})

test('barrido: siempre algún tirón, y con 3 días o más y 45 minutos o más el empuje no pasa de 1,5 veces el tirón', () => {
  // Con 2 días todos los grupos van justos: bajar un press deja el pecho por debajo de su mínimo.
  const n = MAIN_GROUPS.length
  fails(all.flatMap(({ c, p, tag }) => {
    const v = weekly(p)
    return v[n + 1] === 0 || (c.minutes >= 45 && c.days >= 3 && v[n] > 1.5 * v[n + 1]) ? [`${tag}: empuje ${v[n]}, tirón ${v[n + 1]}`] : []
  }))
})

test('barrido: «Perder grasa» y «Estar en forma» con 45 minutos o más tienen abdomen', () => {
  // Excepción conocida: con bandas, 3 días de 45 minutos son solo básicos en su mínimo de series y el acondicionamiento
  // que promete «Perder grasa»; hacer sitio al abdomen deja la espalda y el bíceps más bajos de lo que gana.
  const known = new Set(['fatLoss/intermediate/bands/3d/45', 'fatLoss/advanced/bands/3d/45'])
  fails(all.filter(({ c, tag }) => c.minutes >= 45 && (c.goal === 'fatLoss' || c.goal === 'general') && !known.has(tag)).flatMap(({ p, tag }) => (weekly(p)[ABS_GROUP] > 0 ? [] : [tag])))
})

test('barrido: como mucho un ejercicio de abdomen por día', () => {
  fails(all.flatMap(({ p, tag }) => p.days.filter((d) => d.exercises.filter((x) => x.exercise.muscle === 'abs').length > 1).map((d) => `${tag} ${d.name}`)))
})

test('barrido: ningún día de un solo ejercicio (ni de dos con 45 minutos o más) ni por debajo del 40 % del más largo', () => {
  // Con 30 minutos, dos básicos de 4 series ya llenan la sesión. Y con 6 días sin gimnasio, el máximo semanal de
  // pierna deja la Pierna A en unos 30 de 60 minutos: corta, pero sin pasarse de volumen.
  fails(all.flatMap(({ c, p, tag }) => {
    const m = p.days.map((d) => dayMinutes(d.exercises))
    return p.days.filter((d, i) => d.exercises.length < (c.minutes >= 45 ? 3 : 2) || m[i] < 0.4 * Math.max(...m)).map((d) => `${tag} ${d.name}: ${d.exercises.length} ejercicios, ${Math.round(dayMinutes(d.exercises))} min`)
  }))
})

test('barrido: los días de cuerpo completo llevan tirón', () => {
  fails(all.flatMap(({ p, tag }) => p.days.filter((d) => /Cuerpo completo|Full body/.test(d.name) && !d.exercises.some((x) => ['lats', 'upper-back'].includes(x.exercise.muscle))).map((d) => `${tag} ${d.name}`)))
})

test('barrido: los días de cuerpo completo llevan empuje (y ninguna semana sale sin press)', () => {
  // Antes, 125 días de cuerpo completo sin empuje y 2 semanas sin ningún press (Perder grasa, 2 días de 30 minutos).
  // Excepción conocida: con peso corporal, principiante, 5 días de 30 minutos, el día C no tiene sitio para un press sin
  // quitar el único curl o el abdomen de la semana.
  // Y con kettlebell, 6 días de 30 minutos: al quitar los saltos a principiantes, el sexto día se queda con curl y abdomen.
  const known = new Set(['fatLoss/beginner/bodyweight/5d/30 Día 3 · Cuerpo completo', 'fatLoss/beginner/kettlebell/6d/30 Día 6 · Cuerpo completo B'])
  const pushes = (x: { exercise: { id: string; category: string; muscle: string; secondaryMuscles: string[] } }) =>
    countsForVolume(x.exercise.id, x.exercise.category) && pushPullShares(x.exercise.muscle, x.exercise.secondaryMuscles)[0] > 0
  fails(all.flatMap(({ p, tag }) => [
    ...p.days.filter((d) => /Cuerpo completo|Full body/.test(d.name) && !d.exercises.some(pushes)).map((d) => `${tag} ${d.name}`).filter((x) => !known.has(x)),
    ...(p.days.some((d) => d.exercises.some(pushes)) ? [] : [`${tag}: ningún empuje`]),
  ]))
})

test('barrido: en el gimnasio, el mismo ejercicio de aislamiento no se repite en días seguidos', () => {
  // En casa no siempre hay otro (zancada con mancuernas, swing con kettlebell): ahí se prefiere otro si existe.
  fails(all.filter(({ c }) => c.equipment === 'gym').flatMap(({ p, tag }) => p.days.slice(1).flatMap((d, i) => {
    const prev = new Set(p.days[i].exercises.map((x) => x.exercise.id))
    return d.exercises.filter((x) => prev.has(x.exercise.id) && x.exercise.category !== 'cardio' && x.exercise.category !== 'plyometrics' && countsForVolume(x.exercise.id, x.exercise.category) && !/squat|deadlift|press|row|pull/i.test(x.exercise.id)).map((x) => `${tag} ${d.name}: ${x.exercise.id}`)
  })))
})

test('barrido: ninguna semana sin un press compuesto (pecho, hombro o tríceps)', () => {
  // Con la elevación lateral o el tríceps como «empuje», y el hombro de los remos sumando, salían 8 semanas sin ningún
  // press (fuerza, principiante, 2 días de 30 minutos: sentadilla y remo un día, rumano y jalón el otro).
  const press = (x: GeneratedProgram['days'][number]['exercises'][number]) => !isIsolation(x.exercise.id) && PUSH_MUSCLES.includes(x.exercise.muscle)
  fails(all.filter(({ p }) => !p.days.some((d) => d.exercises.some(press))).map(({ tag }) => tag), 0)
})

test('barrido: el mismo ejercicio en días seguidos solo cuando no hay otro igual de bueno', () => {
  // Antes, 870 repeticiones en las 1500 combinaciones (escaladores, zancadas, dominadas negativas casi a diario fuera
  // del gimnasio). Lo que queda es material sin alternativa en el mismo hueco: negativas del principiante con barra,
  // gemelo a una pierna sin material, flexiones… El tope deja margen y avisa si vuelve a crecer. (292 → 305 al dejar los fondos en banco de lado para principiantes: ya no hacen de variedad.)
  const repeats = all.flatMap(({ p, tag }) => p.days.slice(1).flatMap((d, i) => {
    const prev = new Set(p.days[i].exercises.map((x) => x.exercise.id))
    return d.exercises.filter((x) => prev.has(x.exercise.id)).map((x) => `${tag} ${d.name}: ${x.exercise.id}`)
  }))
  // 332 con «Casa» sin presses en banco (el press inclinado sin banco ya no sirve de variedad al principiante con mancuernas).
  fails(repeats, 340)
})

test('barrido: a principiantes casi nunca se les ponen fondos en banco (cargan el hombro por delante)', () => {
  // Antes, casi mil de sus programas (de 1800) (en casa, de relleno cuando se acababan las flexiones). Quedan los que no tienen otro
  // ejercicio de empuje o de tríceps que encaje con su material.
  fails([...all, ...noBar].filter(({ c, p }) => c.level === 'beginner' && p.days.some((d) => d.exercises.some((x) => x.exercise.id === 'Bench_Dips'))).map(({ tag }) => tag), 15)
})

test('barrido: hipertrofia con 3 días o más y 45 minutos o más lleva bíceps y tríceps directos, con cualquier material', () => {
  // Con bandas, intermedio, 3 días de 45 minutos salía sin un solo curl ni extensión, aunque ya hay curl con banda.
  // Excepción conocida: con bandas, 3 días de 45 minutos en intermedio y avanzado llevan curl, pero el tríceps solo de
  // rebote (unas 7,5 series): con las bandas a 12-20 y 90 s no cabe otro ejercicio sin descompensar empuje y tirón.
  const known = new Set(['hypertrophy/intermediate/bands/3d/45: sin tríceps', 'hypertrophy/advanced/bands/3d/45: sin tríceps'])
  fails(all.filter(({ c }) => c.goal === 'hypertrophy' && c.days >= 3 && c.minutes >= 45).flatMap(({ p, tag }) => {
    const has = (m: string) => p.days.some((d) => d.exercises.some((x) => x.exercise.muscle === m))
    return [...(has('biceps') ? [] : [`${tag}: sin bíceps`]), ...(has('triceps') ? [] : [`${tag}: sin tríceps`])].filter((x) => !known.has(x))
  }))
})

test('barrido: hipertrofia con 2 días y 45 minutos o más lleva algún curl o extensión directos', () => {
  // Antes, ninguno de los 18 programas de 2 días y 45 minutos (gimnasio incluido). Excepción conocida: con bandas,
  // la misma que a 3 días (a 12-20 no cabe otro ejercicio). Sin material, el bíceps va con las dominadas.
  const known = new Set(['hypertrophy/intermediate/bands/2d/45', 'hypertrophy/advanced/bands/2d/45'])
  fails(all.filter(({ c, tag }) => c.goal === 'hypertrophy' && c.days === 2 && c.minutes >= 45 && !known.has(tag))
    .filter(({ p }) => !p.days.some((d) => d.exercises.some((x) => ['biceps', 'triceps'].includes(x.exercise.muscle)))).map(({ tag }) => tag))
})

test('barrido: con banda, a 12-20 también los aislamientos; con el material «Bandas», todo el día salvo las excepciones dichas', () => {
  // Excepciones: dominadas (a 6-10), negativas y nórdico (a 3-6), la flexión en pino (a 3-8) y las flexiones y remos fáciles de principiante.
  const exempt = /pull-?up|chin-?up|negative|glute.?ham|handstand|^(Pushups|Push-Up_Wide|Decline_Push-Up|Push-Ups_-_Close_Triceps_Position|Inverted_Row|Towel_Door_Row|Backpack_Row)$/i
  fails([...all, ...noBar].flatMap(({ c, p, tag }) => p.days.flatMap((d) => d.exercises.flatMap((x) => {
    const band = x.exercise.equipment === 'band'
    if (!band && c.equipment !== 'bands') return []
    if (x.exercise.category !== 'strength' || x.repsMin >= 12 || (!band && exempt.test(x.exercise.id))) return []
    return [`${tag}: ${x.exercise.id} ${x.repsMin}-${x.repsMax}`]
  }))))
})

test('barrido: el curl nórdico (Glute-Ham Raise) solo en avanzado; sin material, el de rodillas sí para intermedios', () => {
  fails(all.filter(({ c }) => c.level !== 'advanced').flatMap(({ c, p, tag }) => p.days.flatMap((d) => d.exercises
    .filter((x) => /Glute[-_]Ham_Raise/i.test(x.exercise.id) && !(c.equipment === 'bodyweight' && /^Natural_/.test(x.exercise.id)))
    .map((x) => `${tag}: ${x.exercise.id}`))))
})

test('barrido: la búlgara y el peso muerto a una pierna no salen a quien empieza', () => {
  fails(all.filter(({ c }) => c.level === 'beginner').flatMap(({ p, tag }) => p.days.flatMap((d) => d.exercises.filter((x) => /Bulgarian|Single_Leg_Deadlift/i.test(x.exercise.id)).map((x) => `${tag}: ${x.exercise.id}`))))
})

test('barrido: con 45 minutos o más y 3 días o más, pocos programas dejan algún grupo por debajo de su mínimo (y nunca el pecho en «perder grasa» de 4 días)', () => {
  // Quedan sobre todo los de 45 min en casa (bíceps sin barra ni mancuernas): ahí no cabe todo. Era 101 de 1152 antes de la
  // pasada final de mínimos de balanceWeek.
  const below = all.filter(({ c }) => c.minutes >= 45 && c.days >= 3).filter(({ c, p }) => weekly(p).slice(0, MAIN_GROUPS.length).some((v, g) => g !== ABS_GROUP && v < groupRange(c.goal, c.level, g)[0] - 1e-9))
  // 7,2 % y no 7: el acondicionamiento ya no baja a una serie para hacer sitio, y en «Perder grasa» salen tres más.
  assert.ok(below.length <= 0.072 * all.filter(({ c }) => c.minutes >= 45 && c.days >= 3).length, `${below.length} programas con algún grupo bajo su mínimo`)
  const chest = all.find(({ c }) => c.goal === 'fatLoss' && c.level === 'intermediate' && c.equipment === 'gym' && c.days === 4 && c.minutes === 45)!
  assert.ok(weekly(chest.p)[0] >= groupRange('fatLoss', 'intermediate', 0)[0], `pecho ${weekly(chest.p)[0]}`)
})

test('barrido: ningún ejercicio a una sola serie salvo el acondicionamiento de «Perder grasa» (que es lo que promete el objetivo)', () => {
  fails(all.flatMap(({ p, tag }) => p.days.flatMap((d) => d.exercises.filter((x) => x.sets === 1 && !/Mountain_Climbers|Shadow_Boxing|Bear_Crawl|Crab_Walk|Jump|Burpee|Swing|Rope|Bicycling|Elliptical/.test(x.exercise.id)).map((x) => `${tag} ${d.name}: ${x.exercise.id}`))))
})

test('barrido: con gimnasio, mancuernas o bandas, 3 días o más y 60 minutos o más, casi todos los programas tienen elevación lateral y muchos deltoides posterior', () => {
  // El hombro se llena de rebote con los press: sin esta regla, la mayoría salía sin una sola serie directa de lateral.
  const own = all.filter(({ c }) => ['gym', 'dumbbells', 'bands'].includes(c.equipment) && c.days >= 3 && c.minutes >= 60)
  const direct = (p: GeneratedProgram, re: RegExp) => p.days.some((d) => d.exercises.some((x) => x.exercise.muscle === 'delts' && re.test(x.exercise.id) && !/press/i.test(x.exercise.id)))
  const noLateral = own.filter(({ p }) => !direct(p, /lateral|side|deltoid.?raise/i))
  const noRear = own.filter(({ p }) => !direct(p, /rear|reverse.?fly|face.?pull|pull.?apart|back.?fly/i))
  assert.ok(noLateral.length <= 0.1 * own.length, `${noLateral.length} de ${own.length} sin lateral:\n${noLateral.slice(0, 6).map(({ tag }) => tag).join('\n')}`)
  // El posterior cuenta como empuje en el generador (más exigente que Equilibrio): con el empuje al límite, el tirón no deja sitio.
  assert.ok(noRear.length <= 0.35 * own.length, `${noRear.length} de ${own.length} sin posterior:\n${noRear.slice(0, 6).map(({ tag }) => tag).join('\n')}`)
})

test('barrido: sin material, con 3 días o más y 60 minutos o más, la mayoría de programas lleva isquios directos (deslizamientos)', () => {
  const own = all.filter(({ c }) => c.equipment === 'bodyweight' && c.days >= 3 && c.minutes >= 60 && c.goal !== 'strength')
  const noHam = own.filter(({ p }) => !p.days.some((d) => d.exercises.some((x) => x.exercise.muscle === 'hamstrings' && /Hamstring_Slides|Deadlift|Curl|Glute_Ham/i.test(x.exercise.id))))
  assert.ok(noHam.length <= 0.2 * own.length, `${noHam.length} de ${own.length} sin isquios directos`)
})

test('barrido: el principiante en gimnasio no empieza con sentadilla con barra a fondo ni remo inclinado con barra, ni con press en el suelo', () => {
  const bad = all.filter(({ c }) => c.level === 'beginner' && c.equipment === 'gym').flatMap(({ p, tag }) => p.days.flatMap((d) => d.exercises
    .filter((x) => /^(Barbell_Full_Squat|Front_Barbell_Squat|Bent_Over_Barbell_Row|Barbell_Shoulder_Press)$/.test(x.exercise.id) || /Floor_Press/i.test(x.exercise.id)).map((x) => `${tag} ${d.name}: ${x.exercise.id}`)))
  fails(bad)
})

test('barrido: quien empieza sin material no recibe flexiones con pies elevados, en pica ni cerradas', () => {
  const hard = /^(Decline_Push-Up|Pike_Push_Up|Push-Ups_With_Feet_Elevated|Push-Ups_-_Close_Triceps_Position|Archer_Push_Up)$/
  fails(all.filter(({ c }) => c.level === 'beginner' && c.equipment === 'bodyweight').flatMap(({ p, tag }) =>
    p.days.flatMap((d) => d.exercises.filter((x) => hard.test(x.exercise.id)).map((x) => `${tag} ${d.name}: ${x.exercise.id}`))))
})

test('barrido: con kettlebell, hipertrofia de 3 días o más y 60 minutos o más lleva elevación lateral', () => {
  // Con 45 minutos (3 y 4 días, intermedio y avanzado) el día no da para el hombro lateral.
  fails(all.filter(({ c }) => c.equipment === 'kettlebell' && c.goal === 'hypertrophy' && c.days >= 3 && c.minutes >= 60 && c.level !== 'beginner')
    .filter(({ p }) => !p.days.some((d) => d.exercises.some((x) => x.exercise.id === 'Kettlebell_Lateral_Raise')))
    .map(({ tag }) => tag), 0)
})

test('barrido: «Perder grasa» de 3 días y 45 a 60 minutos en el gimnasio llega a 4 series de abdomen', () => {
  // Con 3 días todos van en el tope de tiempo: el bloque de saltos de un día cede su sitio al abdomen. Con otros materiales
  // (suspensión sin ejercicio de abdomen, peso corporal) quedan casos por debajo, que no se tocan aquí.
  const abs = (p: GeneratedProgram) => p.days.flatMap((d) => d.exercises).filter((x) => x.exercise.muscle === 'abs').reduce((n, x) => n + x.sets, 0)
  fails(all.filter(({ c }) => c.goal === 'fatLoss' && c.equipment === 'gym' && c.days === 3 && c.minutes >= 45 && c.minutes <= 60)
    .flatMap(({ p, tag }) => (abs(p) < 4 ? [`${tag}: abdomen ${abs(p)}`] : [])), 0)
})

test('barrido: con 45 minutos o más y 3 días o más, el femoral rara vez pasa al cuádriceps en más de 3 series y el bíceps no se dispara', () => {
  const quad = MAIN_GROUPS.findIndex(([, m]) => m.includes('quads'))
  const ham = MAIN_GROUPS.findIndex(([, m]) => m.includes('hamstrings'))
  const biceps = MAIN_GROUPS.findIndex(([, m]) => m.includes('biceps'))
  const big = all.filter(({ c }) => c.minutes >= 45 && c.days >= 3)
  // Los que quedan son de material escaso, sin nada que subir al cuádriceps ni que quitar al femoral.
  fails(big.flatMap(({ p, tag }) => (weekly(p)[ham] > weekly(p)[quad] + 3 ? [tag] : [])), 25)
  fails(big.flatMap(({ p, tag }) => (weekly(p)[biceps] > 19 ? [`${tag}: ${weekly(p)[biceps]}`] : [])))
})

test('barrido: sin flexiones fuera de sitio (limpiaparabrisas a principiantes, inclinada por encima de principiante, pino a muchas repeticiones)', () => {
  fails(all.flatMap(({ c, p, tag }) => p.days.flatMap((d) => d.exercises.flatMap((x) => {
    const bad = (c.level === 'beginner' && x.exercise.id === 'Isometric_Wipers')
      || (c.level !== 'beginner' && x.exercise.id === 'Incline_Push-Up')
      || (/handstand/i.test(x.exercise.id) && x.repsMax > 8)
    return bad ? [`${tag}: ${x.exercise.id} ${x.repsMin}-${x.repsMax}`] : []
  }))))
})

// El acondicionamiento va el último, aunque en el catálogo conste como fuerza (la sentadilla con salto).
const engine = new Set([slots.conditioning, slots.fnEngine, slots.hiit].flatMap((s) => s.preferred))
test('barrido: tras el abdomen no queda ningún ejercicio de fuerza (solo acondicionamiento)', () => {
  fails(all.flatMap(({ p, tag }) => p.days.flatMap((d) => {
    const first = d.exercises.findIndex((x) => x.exercise.muscle === 'abs' && countsForVolume(x.exercise.id, x.exercise.category))
    const after = first < 0 ? [] : d.exercises.slice(first + 1).filter((x) => x.exercise.muscle !== 'abs' && x.exercise.category === 'strength' && !engine.has(x.exercise.id))
    return after.length ? [`${tag} ${d.name}: ${after.map((x) => x.exercise.id).join(', ')}`] : []
  })))
})

test('barrido: como mucho una apertura de pecho por día', () => {
  fails(all.flatMap(({ p, tag }) => p.days.flatMap((d) => {
    const flys = d.exercises.filter((x) => x.exercise.muscle === 'pectorals' && /fly|flye|crossover|butterfly/i.test(x.exercise.id))
    return flys.length > 1 ? [`${tag} ${d.name}: ${flys.map((x) => x.exercise.id).join(', ')}`] : []
  })))
})

test('barrido: el aviso de «no llega» sale con poco tiempo y material, no en un programa de gimnasio normal', () => {
  assert.ok(all.some(({ c, p }) => c.minutes === 30 && c.days === 2 && p.warning))
  fails(all.flatMap(({ c, p, tag }) => (c.equipment === 'gym' && c.days >= 4 && c.minutes >= 60 && p.warning ? [tag] : [])))
})

test('barrido: en el gimnasio, el pecho va con carga o máquina, no con flexiones', () => {
  fails(all.filter(({ c }) => c.equipment === 'gym').flatMap(({ p, tag }) => p.days.flatMap((d) => d.exercises.filter((x) => x.exercise.muscle === 'pectorals' && /push.?up/i.test(x.exercise.id)).map((x) => `${tag} ${d.name}: ${x.exercise.id}`))))
})

test('barrido: «Otra propuesta» no rompe empuje frente a tirón ni deja un día de cuerpo completo sin empuje', () => {
  const bad = all.filter(({ c }) => c.days >= 3 && c.minutes === 45 && c.level !== 'advanced').flatMap(({ c, tag }) => [3, 5].flatMap((variation) => {
    const p = generate(c, catalog, variation)
    const v = weekly(p)
    return v[MAIN_GROUPS.length] > 1.5 * v[MAIN_GROUPS.length + 1] ? [`${tag} v${variation}`] : []
  }))
  fails(bad)
})

test('barrido: el pino solo sin material', () => {
  fails(all.filter(({ c }) => c.equipment !== 'bodyweight').flatMap(({ p, tag }) => (p.days.some((d) => d.exercises.some((x) => x.exercise.id === 'Handstand_Push-Ups')) ? [tag] : [])))
})

test('barrido: con mancuernas, bandas o kettlebell, no más de dos flexiones el mismo día', () => {
  fails(all.filter(({ c }) => ['dumbbells', 'bands', 'kettlebell'].includes(c.equipment)).flatMap(({ p, tag }) => (p.days.some((d) => d.exercises.filter((x) => /push.?up/i.test(x.exercise.id)).length > 2) ? [tag] : [])))
})

test('barrido: con menos de 60 minutos, lo que se queda corto de pecho o femoral se dice, y con 60 llega', () => {
  const [chest, hams] = ['pectorals', 'hamstrings'].map((m) => MAIN_GROUPS.findIndex(([, ms]) => ms.includes(m)))
  const short = (p: GeneratedProgram, c: GeneratorConfig, g: number) => weekly(p)[g] < groupRange(c.goal, c.level, g)[0] - 1e-9
  const bad: string[] = []
  for (const { c, p, tag } of all) {
    if (c.days < 3 || c.minutes >= 60 || (!short(p, c, chest) && !short(p, c, hams))) continue
    if (!p.warning && !p.note) bad.push(`${tag}: sin decirlo`)
    if (!p.note) continue
    const longer = { ...c, minutes: 60 }
    const q = generate(longer, catalog)
    if (short(q, longer, chest) || short(q, longer, hams)) bad.push(`${tag}: con 60 tampoco llega`)
  }
  fails(bad)
})

test('barrido sin barra: ningún grupo pasa de su máximo + 2, hay tirón y ningún día se queda en dos ejercicios', () => {
  const bad: string[] = []
  for (const { c, p, tag } of noBar) {
    const v = weekly(p)
    const [push, pull] = v.slice(MAIN_GROUPS.length)
    if (!pull) bad.push(`${tag}: sin tirón`)
    if (c.days >= 3 && c.minutes >= 45 && push > 1.5 * pull + 1e-9) bad.push(`${tag}: empuje ${push} / tirón ${pull}`)
    if (c.minutes >= 45) {
      MAIN_GROUPS.forEach((_, g) => { if (v[g] > groupRange(c.goal, c.level, g)[1] + 2 + 1e-9) bad.push(`${tag}: grupo ${g} con ${v[g]}`) })
      for (const d of p.days) if (d.exercises.length <= 2) bad.push(`${tag} ${d.name}: ${d.exercises.length} ejercicios`)
    }
  }
  // Un caso conocido (el mismo de hombros de «Casa», sin banco): fuerza intermedio 4 días 90 min.
  fails(bad, 1)
})

test('barrido sin barra: los repetidos en días seguidos son sobre todo el único remo que hay', () => {
  // Con pesas rusas, correas o mochila casi no hay otro remo sin barra: eso se admite; el resto, con tope.
  const onlyRow = /^(Two-Arm_Kettlebell_Row|Suspended_Row|Backpack_Row|Towel_Door_Row|Band_Row|Band_Lat_Pulldown|Bent_Over_Two-Dumbbell_Row|One-Arm_Dumbbell_Row)$/
  const repeats = noBar.flatMap(({ p, tag }) => p.days.slice(1).flatMap((d, i) => {
    const prev = new Set(p.days[i].exercises.map((x) => x.exercise.id))
    return d.exercises.filter((x) => prev.has(x.exercise.id) && !onlyRow.test(x.exercise.id)).map((x) => `${tag} ${d.name}: ${x.exercise.id}`)
  }))
  fails(repeats, 300)
})

test('principiantes: ningún salto de impacto en lo que genera el cuestionario', () => {
  fails([...all, ...noBar].filter((x) => x.c.level === 'beginner').flatMap((x) => x.p.days.flatMap((d) => d.exercises.map((e) => e.exercise.id))
    .filter((id) => /Jump_|Box_Jump|Skater|Burpee/.test(id)).map((id) => `${x.tag}: ${id}`)))
})

test('barrido: el acondicionamiento nunca se queda en una serie, y con IMC de 30 o más no hay saltos', () => {
  fails(all.concat(noBar).flatMap(({ p, tag }) => p.days.flatMap((d) => d.exercises.filter((x) => (x.exercise.category === 'cardio' || x.exercise.category === 'plyometrics') && x.sets < 2 && !/Bicycling|Elliptical/.test(x.exercise.id)).map((x) => `${tag}: ${x.exercise.id}`))))
  const jumps = all.filter(({ c }) => c.level !== 'beginner' && c.days === 4 && c.minutes === 60).flatMap(({ c, tag }) => generate({ ...c, noImpact: true }, catalog).days
    .flatMap((d) => d.exercises.filter((x) => /Jump_|Box_Jump|Skater|Burpee/.test(x.exercise.id)).map((x) => `${tag}: ${x.exercise.id}`)))
  fails(jumps)
})

test('barrido: con 30 minutos ningún día se queda en dos ejercicios', () => {
  const few = all.filter(({ c }) => c.minutes === 30).flatMap(({ p, tag }) => p.days.filter((d) => d.exercises.length < 3).map((d) => `${tag} ${d.name}`))
  fails(few, 0)
})

test('barrido: en gimnasio, con 4-5 días el femoral casi nunca pasa al pecho por 4 series o más', () => {
  const gap = (p: (typeof all)[number]['p']) => {
    const v = { ham: 0, chest: 0 }
    for (const d of p.days) for (const x of d.exercises) if (countsForVolume(x.exercise.id, x.exercise.category)) {
      const s = groupShares(x.exercise.muscle, x.exercise.secondaryMuscles)
      v.ham += s[groupOf('hamstrings')] * x.sets
      v.chest += s[groupOf('pectorals')] * x.sets
    }
    return v.ham - v.chest
  }
  fails(all.filter(({ c, p }) => c.equipment === 'gym' && (c.days === 4 || c.days === 5) && gap(p) >= 4).map(({ tag }) => tag), 30)
})

test('barrido: pocos días de siete o más ejercicios con cuatro o más a dos series (tidyCrowded)', () => {
  const crowded = all.flatMap(({ p, tag }) => p.days.filter((d) => {
    const work = d.exercises.filter((x) => x.exercise.category !== 'cardio' && x.exercise.category !== 'plyometrics')
    return work.length >= 7 && work.filter((x) => x.sets === 2).length >= 4
  }).map((d) => `${tag} ${d.name}`))
  // Antes de la pasada eran 183 de 7.200 días; lo que queda (91) son sobre todo días de cuerpo completo, donde los mínimos semanales y los brazos y hombros no dejan quitar más.
  // Con el perfil «Casa» (siete en vez de seis) el barrido tiene un sexto más de casos: 105 en lugar de 91, la misma proporción.
  fails(crowded, 120)
})
