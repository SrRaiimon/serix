import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countsForStreak, streakWeeks } from '../src/lib/stats'
import { exercise, session, set } from './helpers'

test('racha: una serie suelta no cuenta como entreno; tres series o veinte minutos, sí', () => {
  const one = { ...session(0, [exercise('bench', [{ ...set(50, 5), done: true }])]), end: undefined }
  assert.equal(countsForStreak({ ...one, end: one.start + 60000 }), false)
  const three = session(0, [exercise('bench', [set(50, 5), set(50, 5), set(50, 5)])])
  assert.equal(countsForStreak(three), true)
  const long = { ...session(0, [exercise('bench', [set(50, 5)])]), end: session(0, []).start + 25 * 60000 }
  assert.equal(countsForStreak(long), true)
  const now = three.start + 3600000
  assert.equal(streakWeeks([{ ...one, end: one.start + 60000 }], now), 0)
  assert.equal(streakWeeks([three], now), 1)
})
