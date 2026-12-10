import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanChallenge, cleanSnapshot } from '../src/lib/friends'
import { mergeData, migrateData, type AppData } from '../src/lib/store'

const base = () => migrateData({}) as AppData

test('dos pestañas: lo añadido a una lista de ajustes en cada una se queda, y lo quitado no vuelve', () => {
  const common = base(), theirs = base(), ours = base()
  common.settings.favorites = ['a', 'b']
  theirs.settings.favorites = ['a', 'b', 'c']
  ours.settings.favorites = ['b', 'd']
  assert.deepEqual([...mergeData(theirs, ours, common).settings.favorites].sort(), ['b', 'c', 'd'])
})

test('amigos: un resumen sin fecha o un reto con id demasiado largo no entran, y el nombre pierde las marcas de sentido', () => {
  assert.equal(cleanSnapshot({ name: 'Ana' }), undefined)
  assert.equal(cleanSnapshot({ name: '‮Ana', at: Date.now() })?.name, 'Ana')
  const start = Date.now(), challenge = { id: 'x'.repeat(41), metric: 'sets', start, end: start + 7 * 86400000, by: 'Ana' }
  assert.equal(cleanChallenge(challenge), undefined)
})
