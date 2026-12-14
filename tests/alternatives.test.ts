import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { alternatives, patternOf, SWAPS } from '../src/lib/alternatives'
import { slots } from '../src/lib/generatorSlots'
import { Catalog, type RawExercise } from '../src/lib/catalog'
import { canDoWith, equipmentProfiles, levels } from '../src/lib/generator'

const catalog = new Catalog((JSON.parse(readFileSync('public/exercises_es.json', 'utf8')) as { exercises: RawExercise[] }).exercises)
const BASICS = ['Barbell_Squat', 'Leg_Press', 'Leg_Extensions', 'Barbell_Curl', 'Wide-Grip_Lat_Pulldown', 'Seated_Cable_Rows', 'Barbell_Deadlift', 'Lying_Leg_Curls']

test('cambios: ningún básico se cambia por estiramientos, saltos, tras nuca, barra que no hay ni cosas de experto', () => {
  const bad: string[] = []
  for (const { id: equipment } of equipmentProfiles) for (const { id: level } of levels) for (const bar of [true, false]) for (const id of BASICS) {
    const e = catalog.get(id)!
    const to = alternatives(catalog, { exerciseId: id, muscle: e.muscle }, equipment, new Set(), { level, bar })[0]
    if (!to) continue
    const why = to.category !== 'strength' ? to.category
      : /rear_pull|behind.?neck/i.test(to.id) ? 'tras nuca'
        : equipment !== 'gym' && !bar && /pull[-_]?up|chin|inverted_row/i.test(to.id) ? 'sin barra'
          : level !== 'advanced' && /pistol|kick/i.test(to.id) && /Squat|Leg_/.test(id) ? 'absurdo' : ''
    if (why) bad.push(`${equipment}/${level}/${bar}: ${id} → ${to.id} (${why})`)
  }
  assert.deepEqual(bad, [])
})

test('sitios: en el gimnasio no falta el material suelto, ni en casa la toalla o la goblet', () => {
  assert.ok(canDoWith(catalog.get('Weighted_Pull_Ups')!, 'gym', false))
  assert.ok(canDoWith(catalog.get('Towel_Door_Row')!, 'bodyweight', false))
  assert.ok(canDoWith(catalog.get('Goblet_Squat')!, 'dumbbells', false))
  assert.ok(!canDoWith(catalog.get('Weighted_Pull_Ups')!, 'bodyweight', true))
})

test('cambios: en todos los ejercicios de los programas, el mismo movimiento y nada de halterofilia', () => {
  const ids = [...new Set(Object.values(slots).flatMap((s) => s.preferred))]
  const bad: string[] = []
  for (const { id: equipment } of equipmentProfiles) for (const { id: level } of levels) for (const id of ids) {
    const e = catalog.get(id)
    const pattern = e && patternOf(e)
    // El cardio va aparte (abajo).
    if (!e || !pattern || e.category === 'cardio' || e.category === 'plyometrics') continue
    for (const to of alternatives(catalog, { exerciseId: id, muscle: e.muscle }, equipment, new Set(), { level, bar: false }).slice(0, 3)) {
      if (!SWAPS[pattern].includes(patternOf(to)!) || /clean|snatch|jerk|devil|clam/i.test(to.id)) bad.push(`${equipment}/${level}: ${id} → ${to.id}`)
    }
  }
  assert.deepEqual(bad, [])
})

test('cambios: curl femoral a peso muerto o curl, jalón sin barra a remo, face pull sin material a nada que empuje', () => {
  const first = (id: string, equipment: 'dumbbells' | 'bodyweight') => alternatives(catalog, { exerciseId: id, muscle: catalog.get(id)!.muscle }, equipment, new Set(), { level: 'intermediate', bar: false })[0]
  // El deslizamiento de isquios es del mismo movimiento que el curl (rodilla flexionada) y se hace en casa: vale tanto como el peso muerto.
  assert.match(first('Lying_Leg_Curls', 'dumbbells').id, /Deadlift|Hamstring_Slides/i)
  assert.match(first('Wide-Grip_Lat_Pulldown', 'dumbbells').id, /Row/i)
  assert.match(first('Seated_Cable_Rows', 'dumbbells').id, /Dumbbell.*Row/i)
  assert.notEqual(first('Face_Pull', 'bodyweight')?.id, 'Pike_Push_Up')
})

test('cambios: el cardio por cardio (en el gimnasio, antes máquinas) y sin saltos a quien empieza', () => {
  const swaps = (id: string, equipment: 'gym' | 'bodyweight') => alternatives(catalog, { exerciseId: id, muscle: catalog.get(id)!.muscle }, equipment, new Set(), { level: 'beginner', bar: false })
  for (const equipment of ['gym', 'bodyweight'] as const) for (const id of ['Shadow_Boxing', 'Mountain_Climbers', 'Rowing_Machine']) {
    const list = swaps(id, equipment)
    assert.ok(list.every((e) => e.category === 'cardio' || e.category === 'plyometrics'), `${equipment} ${id}`)
    assert.deepEqual(list.filter((e) => e.id !== 'Rope_Jumping' && /Jump|Burpee|Skater/.test(e.id)).map((e) => e.id), [])
  }
  assert.equal(swaps('Shadow_Boxing', 'gym')[0].equipment, 'machine')
})

test('cambios: en gimnasio las bandas («with_Bands») no van primero', () => {
  const first = (id: string, equipment: Parameters<typeof alternatives>[2]) => alternatives(catalog, { exerciseId: id, muscle: catalog.get(id)!.muscle }, equipment, new Set(), { level: 'intermediate', bar: true })[0]
  const thrust = catalog.exercises.find((e) => /hip_thrust/i.test(e.id) && /barbell/i.test(e.id))
  if (thrust) assert.ok(!/with_Bands|^Band_/i.test(first(thrust.id, 'gym').id), first(thrust.id, 'gym').id)
})
