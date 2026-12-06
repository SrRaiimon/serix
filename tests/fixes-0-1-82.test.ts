import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bodyAchievements } from '../src/lib/achievements'
import { weightGoalStatus } from '../src/lib/goals'
import { yearFacts } from '../src/lib/periodCard'
import { shareImage } from '../src/lib/shareCard'
import { DAY, exercise, session, set } from './helpers'

const NOW = new Date(2026, 5, 15, 12).getTime()

test('meta de peso: una pesada con fecha futura no cuenta como la última', () => {
  const goal = { kg: 70, from: 80, createdAt: NOW - 30 * DAY }
  const real = [{ date: NOW - 7 * DAY, weight: 78 }, { date: NOW - DAY, weight: 77 }]
  const withFuture = [...real, { date: NOW + 90 * DAY, weight: 60 }]
  assert.deepEqual(weightGoalStatus(goal, withFuture, NOW), weightGoalStatus(goal, real, NOW))
  assert.equal(weightGoalStatus(goal, withFuture, NOW)?.doneAt, undefined)
})

test('logros del cuerpo: una medida con fecha futura no desbloquea nada', () => {
  const future = [{ id: 'm', date: Date.now() + 90 * DAY }] as never
  const states = bodyAchievements(future)
  assert.equal(states.find((s) => s.id === 'body-first')?.unlockedAt, undefined)
})

test('el entreno más largo ignora el que se cerró días después', () => {
  const at = (day: number, hours: number) => {
    const start = NOW - day * DAY
    return session(0, [exercise('bench', [set(60, 5)])], { start, end: start + hours * 3600e3 })
  }
  const facts = yearFacts([at(3, 1.5), at(2, 50), at(1, 1)], 'year', NOW)
  assert.equal(facts.longest?.ms, 1.5 * 3600e3)
})

test('compartir imagen: solo AbortError es cancelar; otro fallo descarga', async () => {
  const file = new File(['x'], 'tarjeta.png', { type: 'image/png' })
  const g = globalThis as Record<string, unknown>
  const saved = { navigator: Object.getOwnPropertyDescriptor(g, 'navigator'), document: g.document }
  let clicked = 0
  g.document = { createElement: () => ({ click: () => { clicked++ } }) }
  const withShare = (share: () => Promise<void>) => Object.defineProperty(g, 'navigator', { configurable: true, value: { canShare: () => true, share } })
  try {
    withShare(() => Promise.reject(new DOMException('cerrado', 'AbortError')))
    assert.equal(await shareImage(file, 'x'), 'cancelled')
    assert.equal(clicked, 0)
    withShare(() => Promise.reject(new DOMException('sin permiso', 'NotAllowedError')))
    assert.equal(await shareImage(file, 'x'), 'downloaded')
    assert.equal(clicked, 1)
    withShare(() => Promise.resolve())
    assert.equal(await shareImage(file, 'x'), 'shared')
  } finally {
    if (saved.navigator) Object.defineProperty(g, 'navigator', saved.navigator)
    g.document = saved.document
  }
})
