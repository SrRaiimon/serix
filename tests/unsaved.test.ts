import './browser-stubs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { flush, forgetDB, hasUnsaved, loadData, update } from '../src/lib/store'
import { keepDevicePrefs } from '../src/lib/protect'
import { fakeIndexedDB } from './helpers'

const data = fakeIndexedDB()

test('hasUnsaved: un cambio con datos que se pueden escribir cuenta como sin guardar', async () => {
  forgetDB()
  await loadData()
  update((d) => { d.settings.weeklyGoal = 4 })
  assert.equal(hasUnsaved(), true)
  await flush()
})

test('hasUnsaved: con datos de una versión más nueva nada se puede guardar, así que no cuenta (la recarga no espera en balde)', async () => {
  data.set('data', { version: 9999, settings: {}, sessions: [] })
  forgetDB()
  await loadData()
  update((d) => { d.settings.weeklyGoal = 5 })
  await flush()
  assert.equal(hasUnsaved(), false)
})

test('restaurar una copia o un envío no cambia el idioma, el tema ni las novedades vistas del móvil', () => {
  const base = { version: 1, routines: [], sessions: [], settings: {} } as never
  const mine = { ...(base as object), settings: { language: 'fr', theme: 'dark', seenVersion: '0.1.116' } } as never
  const theirs = { ...(base as object), settings: { language: 'en', theme: 'light', seenVersion: '0.1.50', weeklyGoal: 3 } } as never
  const out = keepDevicePrefs(theirs, mine) as unknown as { settings: Record<string, unknown> }
  assert.deepEqual([out.settings.language, out.settings.theme, out.settings.seenVersion, out.settings.weeklyGoal], ['fr', 'dark', '0.1.116', 3])
})
