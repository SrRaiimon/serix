import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getCountdown, showCountdown, startCountdown, takeFinishedCountdowns } from '../src/lib/countdowns'

test('cuenta atrás cumplida: se retira para marcar la serie solo si nadie la está enseñando', () => {
  startCountdown('serie', 30)
  const hide = showCountdown('serie')
  const later = Date.now() + 31000
  assert.deepEqual(takeFinishedCountdowns(later), [])
  hide()
  assert.deepEqual(takeFinishedCountdowns(Date.now()), [])
  assert.deepEqual(takeFinishedCountdowns(later), [['serie', 30]])
  assert.equal(getCountdown('serie'), undefined)
})
