import { readFileSync } from 'node:fs'
import { pushPullMuscle } from '../src/lib/volume'
import { comeBack } from '../src/lib/readiness'
import { clampAdjust, computeGoals, goalsForDay, maintenanceKcal } from '../src/lib/nutrition'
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
  assert.equal(challengeProgress(c, [at(2, 20), at(9, 50), at(12, 60)]), 20)
  assert.equal(challengeProgress(c, [at(-200, 150), at(2, 100), at(9, 100), at(12, 110)]), 10)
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

test('volver con calma: en pesos pequeños bajan las repeticiones, no medio peso, y sobra una serie', () => {
  const s = session(0, [exercise('Dumbbell_Lateral_Raise', [set(4, 10, { done: false }), set(4, 10, { done: false }), set(4, 10, { done: false })])])
  comeBack(s, 40, 'kg', 20)
  assert.equal(s.exercises[0].sets.length, 2)
  assert.ok(s.exercises[0].sets.every((x) => x.weight >= 3 && (x.weight < 4 || x.reps === 8)))
  assert.equal(s.exercises[0].deload, true)
})

test('menores de 18: perder grasa no baja de lo que se gasta', () => {
  const who = { sex: 'm' as const, age: 16, heightCm: 175, weightKg: 70, activity: 1.55 }
  assert.equal(computeGoals({ ...who, aim: 'lose' }).kcal, computeGoals({ ...who, aim: 'keep' }).kcal)
  assert.equal(clampAdjust(computeGoals({ ...who, aim: 'lose' }), -200), 0)
})

test('menores: un objetivo guardado con déficit sube al mantenimiento y no se compensa ni se reparte', () => {
  const who = { sex: 'f' as const, age: 16, heightCm: 165, weightKg: 55, activity: 1.375 }
  const old = { ...computeGoals({ ...who, aim: 'lose' }), kcal: 1500 }
  const day = goalsForDay(old, [{ day: '2026-03-01', per100: { kcal: 900, protein: 0, carbs: 0, fat: 0 }, grams: 400 } as never], '2026-03-02', { carryOver: true, training: { days: new Set(), perWeek: 3 } })
  assert.equal(day.kcal, maintenanceKcal(old))
  assert.equal(day.aim, 'keep')
  assert.equal(day.carried, 0)
})

test('volver con calma: cae una serie de trabajo con su drop, y lo que ya iba de descarga no se toca', () => {
  const s = session(0, [
    exercise('Barbell_Curl', [set(30, 10, { done: false }), set(30, 10, { done: false }), set(30, 10, { done: false }), set(20, 8, { done: false, kind: 'drop' })]),
    exercise('Barbell_Squat', [set(100, 5, { done: false })], { deload: true }),
  ])
  comeBack(s, 15, 'kg', 20)
  assert.equal(s.exercises[0].sets.length, 2)
  assert.ok(s.exercises[0].sets.every((x) => x.kind !== 'drop'))
  assert.equal(s.exercises[1].sets[0].weight, 100)
})

test('equilibrio: solo el deltoides posterior tira, en todo el catálogo ningún press', () => {
  const all = (JSON.parse(readFileSync('public/exercises_es.json', 'utf8')) as { exercises: { id: string; muscle: string }[] }).exercises
  const pulls = all.filter((e) => e.muscle === 'delts' && pushPullMuscle(e.muscle, e.id) !== 'delts').map((e) => e.id)
  assert.ok(pulls.includes('Face_Pull') && pulls.includes('Reverse_Flyes') && pulls.includes('Band_Pull_Apart'))
  assert.deepEqual(pulls.filter((id) => /press|side_lateral|y_raise|jerk|clean/i.test(id)), [])
  console.log(pulls.join(' '))
})
