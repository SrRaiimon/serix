import assert from 'node:assert/strict'
import { test } from 'node:test'
import { blockSummary, liftGoalsReached, pendingMoment, type Moment } from '../src/lib/celebrations'
import { DAY, T0, exercise, session, set } from './helpers'

const bench = (day: number, kg: number) => session(day, [exercise('bench', [set(kg, 5)])])

test('meta de fuerza: solo en el entreno que la cumple', () => {
  const goal = { id: 'g', exerciseId: 'bench', name: 'Press banca', kg: 110, from: 90, createdAt: T0 }
  const first = bench(0, 80)
  const second = bench(7, 100)
  const third = bench(14, 102.5)
  const all = [first, second, third]
  assert.deepEqual(liftGoalsReached([goal], first, all), [])
  assert.deepEqual(liftGoalsReached([goal], second, all), [goal])
  assert.deepEqual(liftGoalsReached([goal], third, all), [])
})

test('resumen de bloque: lo de dentro y cuánto se ha subido', () => {
  const all = [bench(0, 80), bench(7, 90)]
  const summary = blockSummary(T0 + 5 * DAY, T0 + 30 * DAY, all)!
  assert.equal(summary.workouts, 1)
  assert.equal(summary.records, 1)
  assert.equal(summary.gains.length, 1)
  assert.equal(blockSummary(T0 + 20 * DAY, T0 + 30 * DAY, all), undefined)
})

test('momentos: lo que ya había no se celebra, lo nuevo sí y una avalancha tampoco', () => {
  const store = new Map<string, string>()
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } })
  const m = (id: string): Moment => ({ id, kind: 'weight', kg: 70, from: 80 })
  assert.equal(pendingMoment([m('a')]), undefined)
  assert.equal(pendingMoment([m('a'), m('b')])?.id, 'b')
  // Cuatro de golpe (dos retos y sus logros el mismo día) sí se celebran, uno detrás de otro.
  assert.equal(pendingMoment([m('a'), m('x1'), m('x2'), m('x3'), m('x4')])?.id, 'x1')
  assert.equal(pendingMoment(['a', 'c', 'd', 'e', 'f', 'g', 'h', 'i'].map(m)), undefined)
  assert.equal(pendingMoment([m('c')]), undefined)
})
