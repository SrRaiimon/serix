import assert from 'node:assert/strict'
import { test } from 'node:test'
import { weeklyGroupSets } from '../src/lib/autoreg'
import { goalStatus } from '../src/lib/goals'
import { MAIN_GROUPS } from '../src/lib/labels'
import { clampAdjust, computeGoals, underweight, withoutDeficit } from '../src/lib/nutrition'
import { weeklyGoalChange } from '../src/lib/programs'
import type { Session } from '../src/lib/store'

test('bajo peso: sin déficit al calcular, en lo guardado ni en el ajuste', () => {
  const input = { sex: 'f' as const, age: 22, heightCm: 168, weightKg: 46, activity: 1.55 }
  assert.equal(underweight(input), true)
  const keep = computeGoals({ ...input, aim: 'keep' })
  assert.equal(computeGoals({ ...input, aim: 'lose' }).kcal, keep.kcal)
  const old = withoutDeficit({ ...keep, kcal: keep.kcal - 400, aim: 'lose' })
  assert.equal(old.aim, 'keep')
  assert.ok(old.kcal >= keep.kcal - 10)
  assert.equal(clampAdjust(keep, -150), 0)
  assert.equal(underweight({ ...input, weightKg: 60 }), false)
  assert.equal(underweight({ weightKg: 46 }), false)
})

test('series por semana: los saltos no cuentan como fuerza', () => {
  const now = Date.now()
  const set = { id: 's', weight: 0, reps: 10, done: true, warmup: false }
  const session = { id: 'a', name: 'a', start: now - 1000, end: now, notes: '', exercises: [
    { id: 'e', exerciseId: 'Freehand_Jump_Squat', name: 'Saltos', muscle: 'quads', rest: 60, repsMin: 0, repsMax: 0, sets: [set] },
  ] } as Session
  const quads = MAIN_GROUPS.findIndex(([, m]) => m.includes('quads'))
  assert.equal(weeklyGroupSets([session], () => [], now)[quads].sets, 0)
})

test('meta semanal: los días marcados se quitan solo si no coinciden en número', () => {
  assert.deepEqual(weeklyGoalChange({ weeklyGoal: 3 }, 3), { changes: false, dropDays: false })
  assert.deepEqual(weeklyGoalChange({ weeklyGoal: 3, trainingDays: [0, 2, 4] }, 3), { changes: false, dropDays: false })
  assert.deepEqual(weeklyGoalChange({ weeklyGoal: 3, trainingDays: [0, 2, 4] }, 6), { changes: true, dropDays: true })
})

test('metas de fuerza: sin fecha prevista a más de 5 años', () => {
  const now = Date.now(), week = 7 * 86400000
  // Una subida mínima (0,25 kg en 8 semanas) para una meta muy lejana.
  const sessions = [8, 6, 4, 2, 0].map((w, i) => ({ id: `s${i}`, name: 's', start: now - w * week, end: now - w * week + 1000, notes: '', exercises: [
    { id: 'e', exerciseId: 'Barbell_Squat', name: 'Sentadilla', muscle: 'quads', rest: 60, repsMin: 0, repsMax: 0, sets: [{ id: 's', weight: 100 + i * 0.1, reps: 1, done: true, warmup: false }] },
  ] })) as Session[]
  const status = goalStatus({ id: 'g', exerciseId: 'Barbell_Squat', name: 'Sentadilla', kg: 300, from: 100, createdAt: now - 9 * week }, sessions, now)
  assert.equal(status.eta, undefined)
  assert.ok(goalStatus({ id: 'g', exerciseId: 'Barbell_Squat', name: 'Sentadilla', kg: 101, from: 100, createdAt: now - 9 * week }, sessions, now).eta)
})
