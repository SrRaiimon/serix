import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseBackup } from '../src/lib/backup'
import { groupRest } from '../src/lib/groups'
import { suspicious } from '../src/lib/tracking'
import { migrateData } from '../src/lib/store'
import { exercise, session, set } from './helpers'

test('superserie: la ronda descansa lo del ejercicio que más pide', () => {
  const list = [
    { groupId: 'a', rest: 180 }, { groupId: 'a', rest: 90 }, { rest: 60 },
  ]
  assert.equal(groupRest(list, 0), 180)
  assert.equal(groupRest(list, 1), 180)
  assert.equal(groupRest(list, 2), 60)
})

test('peso enorme en mancuernas sin historial: se pregunta a partir de 100 kg', () => {
  const s = { ...set(200, 10) }
  assert.ok(suspicious(s, 0, 'kg', true))
  assert.equal(suspicious({ ...s, weight: 60 }, 0, 'kg', true), undefined)
  // Con barra, 200 kg es posible: no se pregunta.
  assert.equal(suspicious(s, 0, 'kg', false), undefined)
})

test('copia: entrenos y medidas con fecha futura se quedan en hoy', () => {
  const future = Date.now() + 40 * 864e5
  const raw = migrateData({ sessions: [session(0, [exercise('bench', [set(80, 5)])], { start: future, end: future + 3600000 })], measurements: [{ id: 'm1', date: future, weight: 70 }] })
  const data = parseBackup(JSON.stringify(raw))
  assert.ok(data.sessions[0].start <= Date.now() + 2 * 864e5)
  assert.ok(data.measurements[0].date <= Date.now() + 2 * 864e5)
})
