import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Catalog, type RawExercise } from '../src/lib/catalog'
import { ALIASES, customId, matchExercise, parseCsv, parseDate, parseDuration, parseWorkouts, toSessions } from '../src/lib/importCsv'

const catalog = new Catalog((JSON.parse(readFileSync('public/exercises_es.json', 'utf8')) as { exercises: RawExercise[] }).exercises)

// Ejemplos con el formato de cada app (datos inventados).
const STRONG = `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2024-03-04 18:30:00,"Pierna, día 1",1h 5m,"Squat (Barbell)",W,40.0,10,0,0,"","Buenas sensaciones",
2024-03-04 18:30:00,"Pierna, día 1",1h 5m,"Squat (Barbell)",1,100.0,5,0,0,"",,8
2024-03-04 18:30:00,"Pierna, día 1",1h 5m,"Squat (Barbell)",2,100.0,5,0,0,,,9
2024-03-04 18:30:00,"Pierna, día 1",1h 5m,"Squat (Barbell)",D,80.0,8,0,0,,,
2024-03-04 18:30:00,"Pierna, día 1",1h 5m,"Plank",1,0,0,0,60,,,
2024-03-04 18:30:00,"Pierna, día 1",1h 5m,"Running (Treadmill)",1,0,0,3.2,1200,,,
2024-03-04 18:30:00,"Pierna, día 1",1h 5m,"Rest Timer",Rest Timer,0,0,0,90,,,
2024-03-06 19:00:00,"Empuje",45m,"Bench Press (Barbell)",1,80.0,8,0,0,,,
2024-03-06 19:00:00,"Empuje",45m,"Mi ejercicio raro",1,10.0,12,0,0,,,
`
const HEVY = `"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"
"Upper","5 Mar 2024, 18:00","5 Mar 2024, 19:10","","Bench Press (Barbell)",,"",0,"warmup",40,10,,0,
"Upper","5 Mar 2024, 18:00","5 Mar 2024, 19:10","","Bench Press (Barbell)",,"",1,"normal",80,8,,0,8.5
"Upper","5 Mar 2024, 18:00","5 Mar 2024, 19:10","","Bicep Curl (Dumbbell)",0,"",0,"normal",14,10,,0,
"Upper","5 Mar 2024, 18:00","5 Mar 2024, 19:10","","Triceps Rope Pushdown",0,"",0,"failure",25,12,,0,
`

test('CSV con comillas, comas dentro y punto y coma', () => {
  assert.deepEqual(parseCsv('a,b\n"x, y","say ""hi"""\r\n'), [['a', 'b'], ['x, y', 'say "hi"']])
  assert.deepEqual(parseCsv('﻿a;b;c\n1;2;3'), [['a', 'b', 'c'], ['1', '2', '3']])
})

test('fechas y duraciones', () => {
  assert.equal(parseDate('2024-03-04 18:30:00'), new Date(2024, 2, 4, 18, 30).getTime())
  assert.equal(parseDate('5 Mar 2024, 18:00'), new Date(2024, 2, 5, 18, 0).getTime())
  assert.equal(parseDuration('1h 5m'), 65 * 60000)
  assert.equal(parseDuration('45m'), 45 * 60000)
})

test('Strong: entrenamientos, tipos de serie, tiempo y distancia', () => {
  const { format, workouts } = parseWorkouts(STRONG, 'kg')
  assert.equal(format, 'strong')
  assert.equal(workouts.length, 2)
  const [leg] = workouts
  assert.equal(leg.name, 'Pierna, día 1')
  assert.equal(leg.end - leg.start, 65 * 60000)
  assert.equal(leg.notes, 'Buenas sensaciones')
  // «Rest Timer» no es un ejercicio.
  assert.deepEqual(leg.exercises.map((e) => e.name), ['Squat (Barbell)', 'Plank', 'Running (Treadmill)'])
  const squat = leg.exercises[0].sets
  assert.deepEqual(squat.map((s) => [s.weight, s.reps, s.warmup, s.kind ?? '-', s.rpe ?? '-']),
    [[40, 10, true, '-', '-'], [100, 5, false, '-', 8], [100, 5, false, '-', 9], [80, 8, false, 'drop', '-']])
  assert.equal(leg.exercises[1].sets[0].duration, 60)
  assert.equal(leg.exercises[2].sets[0].distance, 3.2)
})

test('Strong en libras', () => {
  const { workouts } = parseWorkouts(STRONG, 'lb')
  assert.ok(Math.abs(workouts[0].exercises[0].sets[1].weight - 45.359) < 0.01)
  assert.ok(Math.abs(workouts[0].exercises[2].sets[0].distance! - 5.15) < 0.01)
})

test('Hevy: calentamiento, al fallo y superseries', () => {
  const { format, workouts } = parseWorkouts(HEVY, 'kg')
  assert.equal(format, 'hevy')
  const [w] = workouts
  assert.equal(w.end - w.start, 70 * 60000)
  assert.deepEqual(w.exercises.map((e) => e.name), ['Bench Press (Barbell)', 'Bicep Curl (Dumbbell)', 'Triceps Rope Pushdown'])
  assert.equal(w.exercises[0].sets[0].warmup, true)
  assert.equal(w.exercises[0].sets[1].rpe, 8.5)
  assert.equal(w.exercises[2].sets[0].kind, 'failure')
  assert.equal(w.exercises[1].group, '0')
})

test('CSV: filas con valores imposibles se saltan, y las asistidas guardan la ayuda', () => {
  const header = 'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE\n'
  const csv = header
    + '2024-03-04 18:30:00,Dia,1h,Squat (Barbell),1,99999999999,5,0,0,,,\n'
    + '2024-03-04 18:30:00,Dia,1h,Squat (Barbell),2,100,1000000000,0,0,,,\n'
    + '2024-03-04 18:30:00,Dia,1h,Squat (Barbell),3,100,5,0,0,,,\n'
    + '2024-03-04 18:30:00,Dia,1h,Pull Up (Assisted),1,-20,8,0,0,,,\n'
  const { workouts, dropped } = parseWorkouts(csv, 'kg')
  assert.equal(dropped, 2)
  const [squat, assisted] = workouts[0].exercises
  assert.equal(squat.sets.length, 1)
  assert.equal(squat.sets[0].weight, 100)
  // Strong apunta la ayuda en negativo: se conserva como 20 y el ejercicio queda como asistido (no como 30 kg de carga).
  assert.equal(assisted.sets[0].weight, 20)
  assert.equal(assisted.sets[0].assist, true)
  const [session] = toSessions(workouts, new Map(), [])
  assert.equal(session.exercises[1].assisted, true)
  assert.equal(session.exercises[0].assisted, undefined)
  // Un «Pull Up» con series de −10 y de +10 kg (lastre): no es asistido (mandan las positivas).
  const mixed = parseWorkouts(header
    + '2024-03-04 18:30:00,Dia,1h,Pull Up,1,-10,8,0,0,,,\n'
    + '2024-03-04 18:30:00,Dia,1h,Pull Up,2,10,6,0,0,,,\n'
    + '2024-03-04 18:30:00,Dia,1h,Pull Up,3,10,6,0,0,,,\n', 'kg')
  assert.equal(toSessions(mixed.workouts, new Map(), [])[0].exercises[0].assisted, undefined)
})

test('archivo que no es de Strong ni de Hevy', () => {
  assert.throws(() => parseWorkouts('a,b\n1,2', 'kg'), /unknown-format/)
})

test('todos los alias apuntan a ejercicios que existen', () => {
  const missing = Object.entries(ALIASES).filter(([, id]) => !catalog.get(id))
  assert.deepEqual(missing, [])
})

test('emparejar nombres de Strong y Hevy con el catálogo', () => {
  const id = (n: string) => matchExercise(n, catalog)?.id
  assert.equal(id('Bench Press (Barbell)'), 'Barbell_Bench_Press_-_Medium_Grip')
  assert.equal(id('Squat (Barbell)'), 'Barbell_Squat')
  assert.equal(id('Pull Up'), 'Pullups')
  // Sin alias: por palabras en común.
  assert.equal(id('Leg Extensions'), 'Leg_Extensions')
  assert.equal(id('Mi ejercicio raro'), undefined)
})

test('sesiones: ejercicios sin equivalencia conservan su nombre y no se duplican al reimportar', () => {
  const { workouts } = parseWorkouts(STRONG + HEVY.split('\n').slice(0, 0).join(''), 'kg')
  const mapping = new Map(workouts.flatMap((w) => w.exercises).map((e) => [e.name, matchExercise(e.name, catalog)]))
  const sessions = toSessions(workouts, mapping, [])
  assert.equal(sessions.length, 2)
  const custom = sessions[1].exercises[1]
  assert.equal(custom.exerciseId, customId('Mi ejercicio raro'))
  assert.equal(custom.name, 'Mi ejercicio raro')
  assert.equal(sessions[0].exercises[1].tracking, 'time')
  assert.equal(sessions[0].exercises[2].tracking, 'distance_time')
  assert.ok(sessions.every((s) => s.exercises.every((e) => e.sets.every((x) => x.done))))
  // Volver a importar el mismo archivo no añade nada.
  assert.equal(toSessions(workouts, mapping, sessions).length, 0)
})

test('fechas de Hevy en francés, portugués y español, con tildes', () => {
  assert.equal(parseDate('15 déc. 2025, 18:00'), new Date(2025, 11, 15, 18, 0).getTime())
  assert.equal(parseDate('3 févr. 2025, 07:30'), new Date(2025, 1, 3, 7, 30).getTime())
  assert.equal(parseDate('9 août 2025, 10:00'), new Date(2025, 7, 9, 10, 0).getTime())
  assert.equal(parseDate('1 juil. 2025, 10:00'), new Date(2025, 6, 1, 10, 0).getTime())
  assert.equal(parseDate('1 juin 2025, 10:00'), new Date(2025, 5, 1, 10, 0).getTime())
  assert.equal(parseDate('12 fev 2025, 19:00'), new Date(2025, 1, 12, 19, 0).getTime())
  assert.equal(parseDate('20 set 2025, 19:00'), new Date(2025, 8, 20, 19, 0).getTime())
  assert.equal(parseDate('4 out 2025, 19:00'), new Date(2025, 9, 4, 19, 0).getTime())
  assert.equal(parseDate('24 dez 2025, 19:00'), new Date(2025, 11, 24, 19, 0).getTime())
  assert.equal(parseDate('5 ene 2025, 19:00'), new Date(2025, 0, 5, 19, 0).getTime())
  assert.equal(parseDate('5 mai 2025, 19:00'), new Date(2025, 4, 5, 19, 0).getTime())
})


test('Strong y Hevy: el material bonifica sin excluir poleas, peso corporal u otro material', () => {
  for (const [name, expected] of [
    ['Lat Pulldown (Machine)', 'Wide-Grip_Lat_Pulldown'],
    ['Pull Up (Assisted)', 'Band_Assisted_Pull-Up'],
    ['Leg Press (Machine)', 'Leg_Press'],
    ['Squat (Smith Machine)', 'Smith_Machine_Squat'],
    ['Shrug (Trap Bar)', 'Trap_Bar_Standing_Shrug'],
    // Sin alias exacto: ejercitan también la búsqueda por palabras, no solo la tabla de equivalencias.
    ['Wide-Grip Lat Pulldown (Machine)', 'Wide-Grip_Lat_Pulldown'],
    ['Band Assisted Pull-Up (Assisted)', 'Band_Assisted_Pull-Up'],
    ['Weighted Pull Ups (Weighted)', 'Weighted_Pull_Ups'],
  ]) assert.equal(matchExercise(name, catalog)?.id, expected, name)
})

test('CSV: números con separador de miles («1.234,5» y «1,234.5») y con coma decimal', () => {
  const header = 'Date;Workout Name;Duration;Exercise Name;Set Order;Weight;Reps;Distance;Seconds;Notes;Workout Notes;RPE\n'
  const row = (weight: string) => `2024-03-04 18:30:00;Dia;1h;Squat (Barbell);1;${weight};5;0;0;;;\n`
  const weightOf = (weight: string) => parseWorkouts(header + row(weight), 'kg').workouts[0].exercises[0].sets[0].weight
  assert.equal(weightOf('1.234,5'), 1234.5)
  assert.equal(weightOf('1,234.5'), 1234.5)
  assert.equal(weightOf('82,5'), 82.5)
  assert.equal(weightOf('82.5'), 82.5)
})

test('emparejar: un nombre corto no es parte de uno más largo, y el material dicho manda', () => {
  const id = (n: string) => matchExercise(n, catalog)?.id
  for (const [name, wrong] of [['Squat', 'Squat_Clean'], ['Lunge', 'Lunge_Sprint'], ['Curl', 'Spider_Curl'], ['Dips', 'Ring_Dips'], ['Deadlift (Dumbbell)', 'Deadlift_with_Bands'], ['Row (Dumbbell)', 'Band_Row']]) {
    const found = matchExercise(name, catalog)
    assert.notEqual(found?.id, wrong, `${name} → ${found?.nameEn}`)
  }
  assert.equal(id('Leg Extensions'), 'Leg_Extensions')
})

test('Strong con la unidad en la cabecera: peso, duración y distancia', () => {
  const csv = 'Date,Workout Name,Duration (sec),Exercise Name,Set Order,Weight (kg),Reps,Distance (meters),Seconds\n' +
    '2025-03-01 10:00:00,Dia,3600,Bench Press (Barbell),1,60,8,0,0\n' +
    '2025-03-01 10:00:00,Dia,3600,Run,2,0,0,5000,1500\n'
  const { workouts } = parseWorkouts(csv, 'lb')
  assert.equal(workouts[0].end - workouts[0].start, 3600000)
  assert.equal(workouts[0].exercises[0].sets[0].weight, 60) // «(kg)» manda sobre la unidad de los ajustes
  assert.equal(workouts[0].exercises[1].sets[0].distance, 5)
})

test('fechas de Hevy con AM/PM', () => {
  assert.equal(parseDate('22 Dec 2025, 8:00 PM'), new Date(2025, 11, 22, 20, 0).getTime())
  assert.equal(parseDate('22 Dec 2025, 12:30 AM'), new Date(2025, 11, 22, 0, 30).getTime())
  assert.equal(parseDate('22 Dec 2025, 08:00'), new Date(2025, 11, 22, 8, 0).getTime())
})

test('emparejar: los nombres habituales de Strong y Hevy siguen casando con su ejercicio', () => {
  const id = (n: string) => matchExercise(n, catalog)?.id
  assert.equal(id('Overhead Press (Dumbbell)'), 'Dumbbell_Shoulder_Press')
  assert.equal(id('Lunges'), 'Dumbbell_Lunges')
  assert.equal(id('Rope Pushdown'), 'Triceps_Pushdown_-_Rope_Attachment')
  // Un nombre corto sin equivalente claro se importa con su nombre, no como otro ejercicio.
  assert.equal(id('Curl'), undefined)
  assert.equal(id('Dips'), undefined)
})

test('Strong con la distancia en km o millas en la cabecera', () => {
  const head = (unit: string) => `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance (${unit}),Seconds\n2025-03-01 10:00:00,Dia,1h,Run,1,0,0,5,1500\n`
  assert.equal(parseWorkouts(head('km'), 'lb').workouts[0].exercises[0].sets[0].distance, 5)
  assert.equal(parseWorkouts(head('mi'), 'kg').workouts[0].exercises[0].sets[0].distance, 8.047)
})

test('importar: nombres sin letras latinas no se funden, la duración tiene tope y las fechas ilegibles se cuentan', () => {
  assert.notEqual(customId('ベンチプレス'), customId('Жим лёжа'))
  assert.notEqual(customId('Wyciskanie łydki'), customId('Wyciskanie ydki'))
  assert.equal(customId('Bench Press'), 'custom:bench-press')
  const header = 'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE\n'
  const csv = header
    + '2024-03-04 18:30:00,Dia,99999999h,Squat (Barbell),1,100,5,0,0,,,\n'
    + '15 de diciembre de 2025 a las 18:00,Otro,1h,Squat (Barbell),1,100,5,0,0,,,\n'
  const { workouts, unreadable } = parseWorkouts(csv, 'kg')
  assert.equal(unreadable, 1)
  assert.equal(workouts.length, 1)
  assert.equal(workouts[0].end - workouts[0].start, 24 * 3600000)
})

test('importar: guiones largos y apóstrofos curvos no cambian el id de siempre; las letras perdidas sí lo distinguen', () => {
  assert.equal(customId('Curl – barra'), 'custom:curl-barra')
  assert.equal(customId('Farmer’s Walk'), 'custom:farmer-s-walk')
  assert.notEqual(customId('Straße'), customId('Strae'))
})

test('importar: un nombre sin letras ni números tampoco da un id vacío', () => {
  assert.notEqual(customId('—'), 'custom:')
  assert.notEqual(customId('🏋️'), customId('🤸'))
})

test('importar: fechas con zona, solo día e imposibles; RPE fuera de 6-10 y notas de ejercicio', () => {
  assert.equal(parseDate('2025-12-22T08:00:00Z'), Date.UTC(2025, 11, 22, 8))
  assert.equal(parseDate('2025-12-22T10:00:00+02:00'), Date.UTC(2025, 11, 22, 8))
  assert.equal(parseDate('2025-12-22'), new Date(2025, 11, 22).getTime())
  assert.equal(parseDate('2025-13-45 10:00'), undefined)
  assert.equal(parseDate('2025-02-31 10:00'), undefined)
  const header = 'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE\n'
  const csv = header
    + '2024-03-04 18:30:00,Dia,1h,Squat (Barbell),1,100,5,0,0,,Bien,3\n'
    + '2024-03-04 18:30:00,Dia,1h,Squat (Barbell),2,100,5,0,0,Rodilla rara,,8\n'
  const { workouts } = parseWorkouts(csv, 'kg')
  assert.equal(workouts[0].exercises[0].sets[0].rpe, undefined)
  assert.equal(workouts[0].exercises[0].sets[1].rpe, 8)
  const [session] = toSessions(workouts, new Map(), [])
  assert.match(session.notes, /Bien/)
  assert.match(session.notes, /Rodilla rara/)
})

test('parseDate: desfase solo con horas («+02») se convierte, no se toma como hora local', () => {
  assert.equal(parseDate('2025-06-10T10:00:00+02'), Date.UTC(2025, 5, 10, 8, 0, 0))
  assert.equal(parseDate('2025-06-10T10:00:00+02:00'), Date.UTC(2025, 5, 10, 8, 0, 0))
})
