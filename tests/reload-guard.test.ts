import assert from 'node:assert/strict'
import { test } from 'node:test'
import { holdReload, reloadHeld } from '../src/lib/reloadGuard'

test('recarga: una pantalla a medias la retiene, y soltar dos veces no cuenta dos', () => {
  assert.equal(reloadHeld(), false)
  const a = holdReload()
  const b = holdReload()
  assert.equal(reloadHeld(), true)
  a()
  a()
  assert.equal(reloadHeld(), true)
  b()
  assert.equal(reloadHeld(), false)
})
