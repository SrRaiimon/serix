import assert from 'node:assert/strict'
import { test } from 'node:test'
import { weeklyGroupSets } from '../src/lib/autoreg'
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
