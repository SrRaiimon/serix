import assert from 'node:assert/strict'
import { test } from 'node:test'
import { editableWeight } from '../src/lib/format'
import { plan } from '../src/lib/progression'
import { byLiftRank, weekProgress, type PersonalRecord } from '../src/lib/stats'
import { exercise, session, set } from './helpers'

test('campo de peso en libras: con un decimal', () => {
  assert.equal(editableWeight(67.5, 'lb'), (148.8).toString().replace('.', ','))
  assert.equal(editableWeight(72.5, 'kg'), '72,5')
})

test('mejores marcas: banca antes que prensa, y dominadas al final', () => {
  const r = (exerciseId: string, e1rm: number, added?: number) => ({ exerciseId, name: exerciseId, weight: e1rm, reps: 1, e1rm, date: 0, ...(added !== undefined ? { added } : {}) }) as PersonalRecord
  const list = [r('Leg_Press', 300), r('Pullups', 120, 0), r('Barbell_Bench_Press_-_Medium_Grip', 100), r('Barbell_Squat', 150)].sort(byLiftRank)
  assert.deepEqual(list.map((x) => x.exerciseId), ['Barbell_Squat', 'Barbell_Bench_Press_-_Medium_Grip', 'Leg_Press', 'Pullups'])
})

test('meta semanal: una serie suelta no suma', () => {
  const real = session(0, [exercise('bench', [set(50, 5), set(50, 5), set(50, 5)])])
  const loose = { ...session(0, [exercise('bench', [set(50, 5)])]), end: session(0, []).start + 60000 }
  const now = { ...session(0, [exercise('bench', [set(50, 5), set(50, 5), set(50, 5)])]), start: real.start + 3600000 }
  assert.equal(weekProgress(now, [real, loose, now]).count, 2)
})

test('dominadas con +2,5 kg de lastre: el escalón no se trata como salto grande', () => {
  const pull = { exerciseId: 'Pullups', muscle: 'lats', sets: 3, repsMin: 6, repsMax: 10, progression: 'double' as const }
  const p = plan(pull, [set(2.5, 10), set(2.5, 10), set(2.5, 10)], [], 'kg')!
  assert.equal(p.auto?.kind, 'up')
})
