import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyRecovery, finishRecovery, minutesOf, recoveryGroup, trimToTime } from '../src/lib/adapt'
import type { Routine, Session, SessionExercise } from '../src/lib/store'

const DAY = 86400000
let n = 0
const id = () => `n${n++}`
const ex = (exerciseId: string, muscle: string, sets: number, done = false) => ({ id: id(), exerciseId, name: exerciseId, muscle, rest: 120, repsMin: 6,
  sets: Array.from({ length: sets }, () => ({ id: id(), weight: 40, reps: 8, done, warmup: false })) }) as unknown as SessionExercise
const day = () => [ex('press', 'pectorals', 4), ex('squat', 'quads', 4), ex('row', 'upper-back', 4), ex('curl', 'biceps', 3), ex('abs', 'abs', 3)]

test('poco tiempo: cabe en los minutos pedidos, iguala series, quedan 3 ejercicios y dice cuáles salen', () => {
  const list = day()
  assert.ok(minutesOf(list) > 45)
  trimToTime(list, 45)
  assert.ok(minutesOf(list) <= 45 && list.length >= 3)
  const counts = list.map((e) => e.sets.length)
  assert.ok(Math.max(...counts) - Math.min(...counts) <= 1)
  assert.ok(list.every((e) => e.rest <= 120 && e.fullRest === undefined || e.fullRest === 120))
  const tiny = day()
  assert.deepEqual(trimToTime(tiny, 5).length, 2)
  assert.ok(tiny.length === 3 && tiny.every((e) => e.sets.length === 2))
})

test('recuperación: una pregunta por semana; la rutina cambia al terminar y «de sobra» nunca baja ni pasa del tope', () => {
  const now = Date.now()
  const past = { id: 'a', start: now - 3 * DAY, end: now - 3 * DAY + 1, exercises: [ex('press', 'pectorals', 3, true)] } as unknown as Session
  const today = () => ({ id: 'b', routineId: 'r', start: now, exercises: [ex('press', 'pectorals', 3), ex('squat', 'quads', 3)] }) as unknown as Session
  const routine = (sets: number) => ({ id: 'r', exercises: [{ exerciseId: 'press', sets }] }) as unknown as Routine
  const limits = { perExercise: 5, full: false }
  const s = today(), r = routine(3)
  const group = recoveryGroup(s, [past])!
  assert.deepEqual(applyRecovery(s, r, group, 'easy', id, limits, [past]), { name: 'press', sets: 4 })
  assert.equal(r.exercises[0].sets, 3)
  // Sin hacer la serie de más, la rutina no sube.
  finishRecovery(s, r)
  assert.equal(r.exercises[0].sets, 3)
  s.exercises[0].sets.forEach((x) => { x.done = true })
  finishRecovery(s, r)
  assert.equal(r.exercises[0].sets, 4)
  assert.equal(recoveryGroup(s, [past]), undefined)
  const six = routine(6), trimmed = today()
  assert.equal(applyRecovery(trimmed, six, group, 'easy', id, limits, [past]), undefined)
  finishRecovery(trimmed, six)
  assert.equal(six.exercises[0].sets, 6)
  assert.equal(applyRecovery(today(), routine(3), group, 'easy', id, { perExercise: 5, full: true }, [past]), undefined)
})

test('poco tiempo: acorta los descansos antes de quitar ejercicios y guarda el descanso de verdad', () => {
  const list = day()
  trimToTime(list, 40)
  assert.ok(list.some((e) => e.fullRest === 120 && e.rest === 75) || list.every((e) => e.fullRest === undefined))
  assert.ok(minutesOf(list) <= 40)
})

test('«Me costó»: con el grupo ya en su mínimo semanal no quita series', () => {
  const now = Date.now()
  const past = { id: 'a', start: now - 3 * DAY, end: now - 3 * DAY + 1, exercises: [ex('press', 'pectorals', 3, true)] } as unknown as Session
  const s = { id: 'b', routineId: 'r', start: now, exercises: [ex('press', 'pectorals', 4)] } as unknown as Session
  const r = { id: 'r', exercises: [{ exerciseId: 'press', sets: 4 }] } as unknown as Routine
  assert.equal(applyRecovery(s, r, 0, 'hard', id, { perExercise: 5, full: false, low: true }, [past]), undefined)
  assert.ok(applyRecovery(s, r, 0, 'hard', id, { perExercise: 5, full: false, low: false }, [past]))
})
