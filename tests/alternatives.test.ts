import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { alternatives } from '../src/lib/alternatives'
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
