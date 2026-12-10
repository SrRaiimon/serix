import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyRecovery, minutesOf, recoveryGroups, trimToTime } from '../src/lib/adapt'
import type { Routine, Session, SessionExercise } from '../src/lib/store'

const DAY = 86400000
let n = 0
const id = () => `n${n++}`
const ex = (exerciseId: string, muscle: string, sets: number, done = false) => ({ id: id(), exerciseId, name: exerciseId, muscle, rest: 120,
  sets: Array.from({ length: sets }, () => ({ id: id(), weight: 40, reps: 8, done, warmup: false })) }) as unknown as SessionExercise
const day = () => [ex('press', 'pectorals', 4), ex('squat', 'quads', 4), ex('row', 'upper-back', 4), ex('curl', 'biceps', 3), ex('abs', 'abs', 3)]

test('poco tiempo: cabe en los minutos pedidos, quedan 3 ejercicios y el primero es lo último que se toca', () => {
  const list = day()
  const before = minutesOf(list)
  trimToTime(list, 45)
  assert.ok(before > 45 && minutesOf(list) <= 45)
  assert.ok(list.length >= 3)
  assert.equal(list[0].sets.length, 4)
  const tiny = day()
  trimToTime(tiny, 5)
  assert.equal(tiny.length, 3)
  assert.ok(tiny.every((e) => e.sets.length === 2))
})

test('recuperación: pregunta por lo entrenado hace poco, una vez por semana, y cambia hoy y la rutina', () => {
  const now = Date.now()
  const past = { id: 'a', start: now - 3 * DAY, end: now - 3 * DAY + 1, exercises: [ex('press', 'pectorals', 3, true)] } as unknown as Session
  const today = { id: 'b', routineId: 'r', start: now, exercises: [ex('press', 'pectorals', 3), ex('squat', 'quads', 3)] } as unknown as Session
  const groups = recoveryGroups(today, [past])
  assert.equal(groups.length, 1)
  const routine = { id: 'r', exercises: [{ exerciseId: 'press', sets: 3 }] } as unknown as Routine
  assert.deepEqual(applyRecovery(today, routine, groups[0], 'easy', id), { name: 'press', sets: 4 })
  assert.equal(routine.exercises[0].sets, 4)
  assert.deepEqual(recoveryGroups(today, [past]), [])
})
