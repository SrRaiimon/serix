import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sessionKcal } from '../src/lib/burn'
import { parseWorkouts } from '../src/lib/importCsv'
import { plan } from '../src/lib/progression'
import { loadLabel, sessionDuration } from '../src/lib/stats'
import { exercise, session, set } from './helpers'

test('top set y back-off: las ligeras del final se repiten como estaban', () => {
  const last = [set(100, 5), set(105, 4), set(110, 3), set(90, 12), set(90, 12)]
  const p = plan({ exerciseId: 'bench', muscle: 'chest', sets: 5, repsMin: 3, repsMax: 5, progression: 'double' }, last, [], 'kg')!
  assert.equal(p.sets.length, 5)
  assert.deepEqual(p.sets.slice(-2).map((s) => [s.weight, s.reps]), [[90, 12], [90, 12]])
  // La rampa se mantiene: no todas al peso del top set.
  assert.deepEqual(p.sets.slice(0, 3).map((s) => s.weight), [100, 105, 110])
})

test('sin back-off, la progresión sigue igual', () => {
  const last = [set(60, 10), set(60, 10), set(60, 10)]
  const p = plan({ exerciseId: 'curl', muscle: 'biceps', sets: 3, repsMin: 8, repsMax: 10, progression: 'double' }, last, [], 'kg')!
  assert.equal(p.sets.length, 3)
})

test('importar de Strong: la distancia sin unidad de más de 1.000 son metros', () => {
  const csv = 'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE\n'
    + '2026-12-01 10:00:00,Run,30m,Running,1,0,0,5000,1800,,,\n'
  const w = parseWorkouts(csv, 'kg').workouts[0]
  assert.equal(w.exercises[0].sets[0].distance, 5)
})

test('un cardio apuntado después dura lo que sus tiempos, y la fila dice km', () => {
  const s = session(0, [exercise('run', [set(0, 0, { distance: 10.5, duration: 3090 })])])
  s.end = s.start + 60_000
  assert.equal(sessionDuration(s), 3090_000)
  assert.equal(loadLabel(s, '0 kg'), '10,5 km')
})

test('una rampa de pesos sigue siendo rampa al progresar', () => {
  const last = [set(100, 5), set(105, 5), set(110, 5)]
  const p = plan({ exerciseId: 'bench', muscle: 'chest', sets: 3, repsMin: 3, repsMax: 5, progression: 'double' }, last, [], 'kg')!
  const w = p.sets.map((s) => s.weight)
  assert.ok(w[0] < w[1] && w[1] < w[2], `rampa: ${w}`)
})

test('importar de Strong: 400 m son 0,4 km y «Running (Outdoor)» se empareja', () => {
  const csv = 'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE\n'
    + '2026-12-01 10:00:00,Run,30m,Running (Outdoor),1,0,0,400,80,,,\n'
  assert.equal(parseWorkouts(csv, 'kg').workouts[0].exercises[0].sets[0].distance, 0.4)
})

test('las kcal de un cardio cuentan su propio tiempo', () => {
  const s = session(0, [exercise('walk', [set(0, 0, { duration: 1800 })], { tracking: 'distance_time' })])
  s.end = s.start + 120_000
  assert.ok(sessionKcal(s, 98) >= 200)
})
