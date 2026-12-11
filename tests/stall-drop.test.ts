import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Catalog, type RawExercise } from '../src/lib/catalog'
import { coachTips } from '../src/lib/coach'
import { stall } from '../src/lib/stats'
import { defaultSettings, type Session } from '../src/lib/store'

const catalog = new Catalog((JSON.parse(readFileSync('public/exercises_es.json', 'utf8')) as { exercises: RawExercise[] }).exercises)

const day = 86400000
const session = (i: number, weight: number, auto?: object) => ({ id: `s${i}`, name: 'x', start: i * day, end: i * day + 1000, notes: '',
  exercises: [{ id: `e${i}`, exerciseId: 'Leg_Press', name: 'Prensa', muscle: 'quads', ...(auto ? { auto } : {}), sets: [{ id: `x${i}`, weight, reps: 8, done: true, warmup: false }] }] }) as unknown as Session

test('atasco: mientras se prueba la bajada de peso no se avisa; si pasan tres sesiones y sigue, sí', () => {
  const flat = [1, 2, 3, 4].map((i) => session(i, 30))
  assert.ok(stall('Leg_Press', flat))
  const dropped = [...flat, session(5, 27.5, { kind: 'down', from: 30, to: 27.5, mode: 'double' })]
  assert.equal(stall('Leg_Press', dropped), undefined)
  assert.ok(stall('Leg_Press', [...dropped, session(6, 30), session(7, 30), session(8, 30)]))
})

test('atasco: remontando tras la bajada no sale como estancado', () => {
  const reps = (i: number, weight: number, n: number, auto?: object) => { const s = session(i, weight, auto); s.exercises[0].sets[0].reps = n; return s }
  const history = [...[1, 2, 3, 4].map((i) => reps(i, 80, 8)), reps(5, 72.5, 8, { kind: 'down' }), reps(6, 72.5, 9), reps(7, 72.5, 9), reps(8, 72.5, 10), reps(9, 75, 8)]
  for (let n = 5; n <= history.length; n++) assert.equal(stall('Leg_Press', history.slice(0, n)), undefined)
})

test('entrenador: si el próximo entreno ya va a bajar el peso, no propone cambiar el ejercicio', () => {
  const now = Date.now()
  const history = [11, 9, 7, 5, 3].map((ago, i) => ({ ...session(i, 30), routineId: 'r', start: now - ago * day, end: now - ago * day + 1000 }))
  const routine = (progression?: 'double') => ({ id: 'r', name: 'x', notes: '', order: 0, createdAt: 0, exercises: [{ exerciseId: 'Leg_Press', name: 'Prensa', muscle: 'quads', sets: 1, repsMin: 6, repsMax: 10, rest: 90, ...(progression ? { progression } : {}) }] })
  const swaps = (r: ReturnType<typeof routine>) => coachTips({ routines: [r], sessions: history, settings: defaultSettings, catalog, now }).filter((x) => x.kind === 'swap').length
  assert.equal(swaps(routine()), 1)
  assert.equal(swaps(routine('double')), 0)
})

test('atasco: bajar, volver y bajar otra vez sin superar lo de antes también avisa', () => {
  const auto = { kind: 'down' }
  const history = [session(1, 80), session(2, 80), session(3, 72.5, auto), session(4, 75), session(5, 75), session(6, 72.5, auto), session(7, 75), session(8, 75), session(9, 75)]
  assert.ok(stall('Leg_Press', history))
})
