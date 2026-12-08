import assert from 'node:assert/strict'
import { test } from 'node:test'
import { weeklyGroupSets } from '../src/lib/autoreg'
import { forgetBodyweight } from '../src/lib/bodyweight'
import { goalStatus } from '../src/lib/goals'
import { MAIN_GROUPS } from '../src/lib/labels'
import { clampAdjust, computeGoals, dayGoalOptions, dayKey, dayTotals, goalsForDay, underweight, withoutDeficit } from '../src/lib/nutrition'
import { weeklyGoalChange } from '../src/lib/programs'
import { migrateData, type Session } from '../src/lib/store'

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

test('borrar la única pesada no quita el peso que Comidas sigue diciendo', () => {
  const d = migrateData({ version: 1, sessions: [{ id: 's', name: 's', start: 1, notes: '', exercises: [{ id: 'e', exerciseId: 'Pullups', name: 'D', muscle: 'lats', bodyweight: 80, sets: [] }] }], settings: { nutrition: { kcal: 2000, weightKg: 80 } } })
  assert.ok(d && d !== 'newer')
  forgetBodyweight(d, 80)
  assert.equal(d.sessions[0].exercises[0].bodyweight, 80)
})

test('datos con tipos erróneos: nombres de rutina, pesadas y comidas', () => {
  const d = migrateData({ version: 1, routines: [{ id: 'r', name: 7, notes: '', exercises: 'x' }], measurements: [{ id: 'm', date: 1, weight: '80' }], nutrition: { entries: [{ id: 'f', day: '2026-01-01', grams: 'mucho' }] } })
  assert.ok(d && d !== 'newer')
  assert.equal(d.routines[0].name, '')
  assert.deepEqual(d.routines[0].exercises, [])
  assert.equal(d.measurements[0].weight, undefined)
  assert.equal(d.nutrition.entries.length, 0)
})

test('bajo peso: manda la última pesada, no el peso de cuando se calculó el objetivo', () => {
  const goals = computeGoals({ sex: 'm', age: 22, heightCm: 168, weightKg: 55, activity: 1.55, aim: 'lose' })
  const opts = dayGoalOptions({ sessions: [], nutrition: {}, measurements: [{ date: Date.now() - 86400000, weight: 48 }], settings: { weeklyGoal: 3 } })
  assert.equal(opts.weightNow, 48)
  const today = goalsForDay(goals, [], dayKey(Date.now()), opts)
  assert.ok(today.kcal > goals.kcal, `${today.kcal} frente a ${goals.kcal}`)
  assert.equal(today.aim, 'keep')
})

test('comida dañada: sin valores o sin gramos cuenta cero', () => {
  const total = dayTotals([{ grams: 100 }, { per100: { kcal: 100, p: 1, c: 1, f: 1 } }] as unknown as Parameters<typeof dayTotals>[0])
  assert.equal(total.kcal, 0)
})
