import assert from 'node:assert/strict'
import { test } from 'node:test'
import { yearFacts, yearMarks } from '../src/lib/periodCard'
import { exercise, set } from './helpers'
import type { Session } from '../src/lib/store'

const now = new Date(2026, 11, 20).getTime()
const session = (month: number, dayOfMonth: number, kg: number): Session => {
  const start = new Date(2026, month, dayOfMonth, 18).getTime()
  return { id: `${month}-${dayOfMonth}`, name: 'A', start, end: start + 3600000, notes: '', exercises: [exercise('squat', [set(kg, 5)])] }
}

test('resumen del año: la mejora se mide desde el primer día y la racha es de semanas seguidas', () => {
  const sessions = [session(0, 5, 60), session(0, 12, 70), session(0, 19, 80), session(2, 2, 75)]
  const [mark] = yearMarks(sessions, 'year', now)
  assert.equal(Math.round(mark.from), 70)
  assert.equal(Math.round(mark.to), 93)
  const facts = yearFacts(sessions, 'year', now)
  assert.equal(facts.streak, 3)
  assert.deepEqual(facts.month, { index: 0, sessions: 3 })
  assert.deepEqual(facts.weekday, { index: 0, sessions: 4 })
  assert.equal(facts.heaviest?.kg, 80)
})

test('resumen del año sin entrenos: sin marcas ni datos', () => {
  assert.deepEqual(yearMarks([], 'year', now), [])
  assert.deepEqual(yearFacts([], 'year', now), { month: undefined, weekday: undefined, streak: 0, longest: undefined, heaviest: undefined })
})
