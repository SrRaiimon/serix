import assert from 'node:assert/strict'
import { test } from 'node:test'
import { breakDays, cleanCycle, volumeBeforeDiscomfort } from '../src/lib/extras'
import { exercise, set } from './helpers'
import type { Session } from '../src/lib/store'

const at = new Date(2026, 5, 30, 18).getTime()
const session = (daysAgo: number, sets: number): Session => {
  const start = at - daysAgo * 86400000
  return { id: String(daysAgo), name: 'A', start, end: start + 3600000, notes: '',
    exercises: [exercise('press', Array.from({ length: sets }, () => set(50, 8)), { muscle: 'pectorals' })] }
}

test('vuelta tras un parón: a partir de 14 días', () => {
  assert.equal(breakDays([session(13, 3)], at), undefined)
  assert.equal(breakDays([session(20, 3)], at), 20)
  assert.equal(breakDays([], at), undefined)
})

test('molestia: solo avisa si las series de la zona subieron', () => {
  assert.equal(volumeBeforeDiscomfort([session(40, 8), session(20, 8), session(3, 12)], 'shoulder', at), 50)
  // Sin historial de antes (acaba de empezar), no se dice nada.
  assert.equal(volumeBeforeDiscomfort([session(20, 8), session(3, 12)], 'shoulder', at), undefined)
  assert.equal(volumeBeforeDiscomfort([session(20, 8), session(3, 8)], 'shoulder', at), undefined)
  assert.equal(volumeBeforeDiscomfort([session(20, 8), session(3, 12)], 'knee', at), undefined)
})

test('ciclo guardado: solo fechas válidas, sin repetir y en orden', () => {
  assert.equal(cleanCycle(['x', 5]), undefined)
  assert.equal(cleanCycle([at, at - 28 * 86400000, at + 1000])?.length, 2)
})
