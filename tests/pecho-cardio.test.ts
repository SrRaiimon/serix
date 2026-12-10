import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Catalog, type RawExercise } from '../src/lib/catalog'
import { generate, isHighImpact } from '../src/lib/generator'
import { dropJumps, saveProgram } from '../src/lib/programs'
import { getData, update } from '../src/lib/store'

const catalog = new Catalog((JSON.parse(readFileSync('public/exercises_es.json', 'utf8')) as { exercises: RawExercise[] }).exercises)
const config = { goal: 'fatLoss', level: 'beginner', days: 4, minutes: 75, equipment: 'gym' } as const

test('gimnasio: el cardio lleva bici o elíptica, a una tanda', () => {
  const machines = generate(config, catalog).days.flatMap((d) => d.exercises).filter((x) => /Bicycling|Elliptical/.test(x.exercise.id))
  assert.ok(machines.length > 0 && machines.every((x) => x.sets === 1))
})

test('primer programa con IMC de 30 o más: se cambia por uno sin saltos, solo si aún no se ha entrenado', () => {
  const jumping = generate(config, catalog)
  jumping.days[0].exercises[0] = { ...jumping.days[0].exercises[0], exercise: catalog.get('Freehand_Jump_Squat')! }
  update((d) => { d.routines = []; d.sessions = [] })
  saveProgram(jumping)
  assert.ok(dropJumps(generate({ ...config, noImpact: true }, catalog)))
  const ids = getData().routines.flatMap((r) => r.exercises.map((e) => e.exerciseId))
  assert.equal(getData().routines.length, 4)
  assert.ok(ids.length && !ids.some(isHighImpact), ids.join())
  assert.ok(!dropJumps(jumping))
})
