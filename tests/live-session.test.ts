import assert from 'node:assert/strict'
import { test } from 'node:test'
import { liveSession } from '../src/lib/liveSession'
import type { AppData } from '../src/lib/store'
import { exercise, session, set } from './helpers'

const NOW = Date.UTC(2026, 5, 15, 12)
const H = 3600e3
const data = (...sessions: ReturnType<typeof session>[]) => ({ sessions }) as unknown as AppData

test('un entreno abierto hace poco está en curso', () => {
  const s = session(0, [exercise('bench', [set(60, 5)])], { start: NOW - 2 * H, end: undefined })
  assert.equal(liveSession(data(s), NOW), s)
})

test('un entreno abierto de ayer se da por olvidado', () => {
  const s = session(0, [exercise('bench', [set(60, 5)])], { start: NOW - 30 * H, end: undefined })
  assert.equal(liveSession(data(s), NOW), undefined)
})

test('una serie hecha hace poco lo mantiene en curso aunque empezara hace mucho', () => {
  const s = session(0, [exercise('bench', [set(60, 5, { doneAt: NOW - H })])], { start: NOW - 30 * H, end: undefined })
  assert.equal(liveSession(data(s), NOW), s)
})

test('sin entreno abierto no hay ninguno en curso', () => {
  assert.equal(liveSession(data(session(0, [])), NOW), undefined)
})
