import assert from 'node:assert/strict'
import { test } from 'node:test'
import { COMMON_MISTAKES } from '../src/lib/commonMistakes'
import { POPULAR_EXERCISE_IDS } from '../src/lib/exercisePicker'

test('todos los básicos tienen sus errores comunes, y ninguno sobra', () => {
  assert.deepEqual(Object.keys(COMMON_MISTAKES).sort(), [...POPULAR_EXERCISE_IDS].sort())
  for (const list of Object.values(COMMON_MISTAKES)) assert.ok(list().length >= 2)
})
