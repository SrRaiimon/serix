import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addPartnerSet, partnerLast, partnerNames, partnerSets, removePartnerSet } from '../src/lib/partner'
import { records, sessionVolume } from '../src/lib/stats'
import { exercise, session, set } from './helpers'

test('las series de la pareja van aparte: no cuentan en tu volumen ni en tus récords', () => {
  const e = exercise('Barbell_Squat', [set(100, 5)])
  const s = session(0, [e], { partner: { name: 'Ana', exercises: [] } })
  addPartnerSet(s, e, { weight: 200, reps: 5 })
  addPartnerSet(s, e, { weight: 200, reps: 4 })
  assert.equal(partnerSets(s, e.id).length, 2)
  assert.equal(sessionVolume(s), 500)
  assert.equal(records([s])[0].weight, 100)
  removePartnerSet(s, e.id, 0)
  removePartnerSet(s, e.id, 0)
  assert.deepEqual(s.partner!.exercises, [])
})

test('lo de la última vez es de esa persona y de entrenos anteriores', () => {
  const at = (day: number, name: string, reps: number) => session(day, [], { partner: { name, exercises: [{ key: 'k', exerciseId: 'Barbell_Squat', name: 'Sentadilla', sets: [{ weight: 40, reps }] }] } })
  const history = [at(1, 'Ana', 8), at(3, 'ana ', 10), at(2, 'Luis', 6)]
  assert.equal(partnerLast(history, 'Ana', 'Barbell_Squat', Infinity)[0].reps, 10)
  assert.equal(partnerLast(history, 'Ana', 'Barbell_Squat', history[1].start)[0].reps, 8)
  assert.deepEqual(partnerLast(history, 'Eva', 'Barbell_Squat', Infinity), [])
  assert.deepEqual(partnerNames(history), ['ana ', 'Luis'])
})
