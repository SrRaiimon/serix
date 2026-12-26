import assert from 'node:assert/strict'
import { test } from 'node:test'
import { plan } from '../src/lib/progression'
import { set } from './helpers'

const ex = { exerciseId: 'Dumbbell_Bench_Press', muscle: 'chest', sets: 3, repsMin: 8, repsMax: 12, progression: 'double' as const }

test('primeras semanas: a una repetición del máximo en todas, ya sube (antes esperaba al máximo)', () => {
  const p = plan(ex, [set(20, 11), set(20, 11), set(20, 11)], [], 'kg')!
  assert.equal(p.auto?.kind, 'up')
  assert.ok(p.sets[0].weight > 20)
  assert.equal((p.auto as { fast?: true }).fast, true)
})

test('sin margen (en las primeras semanas) se mantiene', () => {
  const p = plan(ex, [set(20, 9), set(20, 9), set(20, 8)], [], 'kg')!
  assert.equal(p.auto?.kind, 'hold')
  assert.equal(p.sets[0].weight, 20)
})

test('con esfuerzo alto no se acelera', () => {
  const hard = [set(20, 11), set(20, 11), set(20, 11)].map((s) => ({ ...s, rpe: 9 }))
  const p = plan(ex, hard, [], 'kg')!
  assert.equal(p.auto?.kind, 'hold')
})

test('mucho margen: salta dos escalones, sin pasar de un 25 % más', () => {
  const one = plan(ex, [set(40, 12), set(40, 12), set(40, 12)], [], 'kg')!
  const two = plan(ex, [set(40, 15), set(40, 15), set(40, 15)], [], 'kg')!
  assert.ok(two.sets[0].weight > one.sets[0].weight, `${two.sets[0].weight} > ${one.sets[0].weight}`)
  assert.ok(two.sets[0].weight <= 40 * 1.25)
})
