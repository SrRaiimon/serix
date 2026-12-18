import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cardioStat, lastSets } from '../src/lib/stats'
import { exercise, session, set } from './helpers'

test('la última vez es la del mismo rango de repeticiones (día pesado y día ligero)', () => {
  const heavy = session(0, [exercise('bench', [set(45, 5)], { repsMax: 5 })])
  const light = session(3, [exercise('bench', [set(35, 10)], { repsMax: 10 })])
  assert.equal(lastSets('bench', [light, heavy], 5)[0].weight, 45)
  assert.equal(lastSets('bench', [light, heavy], 10)[0].weight, 35)
  // Sin ese rango en el historial, o sin pedirlo, la última sea cual sea.
  assert.equal(lastSets('bench', [light, heavy], 20)[0].weight, 35)
  assert.equal(lastSets('bench', [light, heavy])[0].weight, 35)
})

test('un entreno de cardio muestra km o tiempo, no «0 kg movidos»', () => {
  const run = session(0, [exercise('run', [set(0, 0, { distance: 2, duration: 600 })])])
  assert.equal(cardioStat(run)?.value, '2 km')
  const plank = session(0, [exercise('plank', [set(0, 0, { duration: 75 })])])
  assert.equal(cardioStat(plank)?.value, '1:15')
  assert.equal(cardioStat(session(0, [exercise('bench', [set(80, 5)])])), undefined)
})
