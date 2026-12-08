import assert from 'node:assert/strict'
import { test } from 'node:test'
import { forgetBodyweight } from '../src/lib/bodyweight'
import { getData, updateSettings } from '../src/lib/store'
import { addedSets, loggedExercise } from '../src/lib/workout'
import { exercise, session, set } from './helpers'

test('editor de entrenos: el ejercicio añadido respeta sus modos y por lados se añade la pareja', () => {
  updateSettings({ exerciseModes: { x: { assisted: true, unilateral: true } } })
  const added = loggedExercise({ exerciseId: 'x', name: 'X', muscle: 'lats', rest: 90 })
  assert.equal(added.assisted, true)
  assert.deepEqual(added.sets.map((s) => s.side), ['L', 'R'])
  assert.deepEqual(addedSets(added.sets).map((s) => s.side), ['L', 'R'])
  assert.deepEqual(addedSets([set(50, 8)]).map((s) => s.side), [undefined])
})

test('borrar una medida quita el peso corporal que se copió de ella', () => {
  const d = { ...structuredClone(getData()), sessions: [session(0, [{ ...exercise('Pullups', [set(0, 5)]), bodyweight: 180 }, { ...exercise('Dips_-_Triceps_Version', [set(0, 5)]), bodyweight: 80 }])] }
  forgetBodyweight(d, 180)
  assert.deepEqual(d.sessions[0].exercises.map((e) => e.bodyweight), [undefined, 80])
})
