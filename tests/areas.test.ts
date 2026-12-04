import { test } from 'node:test'
import assert from 'node:assert/strict'
import { achievements, bodyAchievements, challengeAchievements } from '../src/lib/achievements'
import { challengeProgress, challengeResult, cleanChallenge, type Challenge } from '../src/lib/friends'
import { measureGoalStatus } from '../src/lib/measures'
import { DAY, T0, exercise, session, set } from './helpers'

const byId = <T extends { id: string }>(list: T[]) => Object.fromEntries(list.map((a) => [a.id, a]))
const base: Challenge = { id: 'abcd1234', metric: 'sessions', start: T0, end: T0 + 30 * DAY, by: 'Ana' }

test('meta de una medida: sirve para bajar y para subir, con el último registro', () => {
  const list = [{ id: 'a', date: T0, waist: 90, arm: 35 }, { id: 'b', date: T0 + DAY, waist: 85, arm: 38 }]
  assert.deepEqual(measureGoalStatus({ value: 80, from: 90, createdAt: T0 }, 'waist', list), { current: 85, done: false, left: 5, progress: 0.5 })
  assert.equal(measureGoalStatus({ value: 37, from: 35, createdAt: T0 }, 'arm', list)?.done, true)
  assert.equal(measureGoalStatus({ value: 37, from: 35, createdAt: T0 }, 'calf', list), undefined)
})

test('reto de mejora: % sobre la marca previa, o sobre el primer día si no la había', () => {
  const c: Challenge = { ...base, metric: 'improve', exerciseId: 'Barbell_Squat' }
  const at = (day: number, kg: number) => session(day, [exercise('Barbell_Squat', [set(kg, 1)])])
  assert.equal(challengeProgress(c, [at(-5, 100), at(3, 110)]), 10)
  assert.equal(challengeProgress(c, [at(2, 50), at(9, 60)]), 20)
  assert.equal(challengeProgress(c, [at(-5, 100), at(3, 90)]), 0)
  assert.equal(challengeProgress(c, []), 0)
})

test('reto en equipo: viaja en el enlace y se cumple sumando, sin medallas', () => {
  const packed = ['abcd1234', 'sessions', T0, T0 + 30 * DAY, 'Ana', 10, null, null, null, 1]
  assert.equal(cleanChallenge(packed)?.team, true)
  // Sin objetivo no hay equipo que valga.
  assert.equal(cleanChallenge({ ...base, team: true })?.team, undefined)
  const done: Challenge = { ...base, team: true, target: 10, final: [{ name: 'Yo', value: 4, me: true }, { name: 'Ana', value: 7 }] }
  const r = challengeResult(done)!
  assert.equal(r.completed, true)
  assert.equal(r.medal, undefined)
  assert.ok(byId(challengeAchievements([done]))['challenge-win'].unlockedAt)
})

test('logros nuevos: dominadas y fondos estrictos, medidas y fotos', () => {
  const a = byId(achievements([session(0, [exercise('Pullups', [set(0, 10)]), exercise('Dips_-_Triceps_Version', [set(0, 3)], { assisted: true })])], [], 'kg'))
  assert.ok(a['pullup-1'].unlockedAt && a['pullup-10'].unlockedAt)
  assert.equal(a['dip-1'].unlockedAt, undefined)
  const months = [0, 31, 62].map((d, i) => ({ id: `m${i}`, date: Date.UTC(2026, 0, 15) + d * DAY, weight: 80 }))
  const body = byId(bodyAchievements(months, T0))
  assert.ok(body['body-first'].unlockedAt && body['body-months'].unlockedAt && body['photo-first'].unlockedAt)
  assert.equal(byId(bodyAchievements(months.slice(0, 2)))['body-months'].unlockedAt, undefined)
})
