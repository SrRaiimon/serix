import assert from 'node:assert/strict'
import { test } from 'node:test'
import { nearPrefix } from '../src/lib/search'

test('perdona una errata desde 4 letras', () => {
  assert.ok(nearPrefix('sentadila', 'sentadilla'))
  assert.ok(nearPrefix('snetadilla', 'sentadilla'))
  assert.ok(nearPrefix('pres', 'press'))
  assert.ok(nearPrefix('domina', 'dominadas'))
})

test('no confunde palabras distintas ni cortas', () => {
  assert.ok(!nearPrefix('curl', 'press'))
  assert.ok(!nearPrefix('pie', 'pec'))
  assert.ok(!nearPrefix('remo', 'curl'))
})
