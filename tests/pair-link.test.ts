import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cheersFor, cleanSnapshot, encodeSnapshot, mySnapshot } from '../src/lib/friends'
import { decodeWorkout, encodeWorkout, workoutSession } from '../src/lib/partnerShare'
import { getData } from '../src/lib/store'
import { fromBase64Url, transform } from '../src/lib/share'
import { exercise, session, set } from './helpers'

test('el enlace de pareja lleva solo sus series y abrirlo dos veces da el mismo entreno', async () => {
  const s = session(0, [exercise('Barbell_Squat', [set(100, 5)])], { id: 'abc', partner: { name: 'Ana', exercises: [{ key: 'k', exerciseId: 'Barbell_Squat', name: 'Sentadilla', sets: [{ weight: 40, reps: 8 }] }] } })
  const w = await decodeWorkout(await encodeWorkout(s, 'Ramón'))
  assert.equal(w.id, 'pair-abc')
  assert.deepEqual(w.exercises, [{ exerciseId: 'Barbell_Squat', name: 'Sentadilla', sets: [{ weight: 40, reps: 8 }] }])
  const saved = workoutSession(w, () => 'quads')
  assert.equal(saved.exercises[0].muscle, 'quads')
  assert.equal(saved.exercises[0].sets[0].done, true)
  await assert.rejects(decodeWorkout('jbasura'))
})

test('los «¡bien!» viajan en el resumen y llegan a quien toca', async () => {
  const at = Date.now() - 86400000
  const data = structuredClone(getData())
  data.settings.name = 'Luis'
  data.settings.cheers = [{ to: 'Ana', exercise: 'Sentadilla', at }]
  const code = await encodeSnapshot(mySnapshot(data, []))
  let bytes = fromBase64Url(code.slice(1))
  if (code[0] === 'z') bytes = await transform(bytes, new DecompressionStream('deflate-raw'))
  const snap = cleanSnapshot(JSON.parse(new TextDecoder().decode(bytes)))!
  assert.equal(cheersFor('ana', [snap])[0].from, 'Luis')
  assert.deepEqual(cheersFor('Eva', [snap]), [])
})

test('el enlace conserva la máquina asistida, las mancuernas y los ejercicios propios', async () => {
  const custom = { id: 'custom-abcd1234', name: 'Mi máquina', muscle: 'lats', secondaryMuscles: [], equipment: 'machine', tracking: 'weight_reps' as const, notes: '', createdAt: 1 }
  const s = session(0, [exercise('Barbell_Squat', [set(100, 5)])], { id: 'x1', partner: { name: 'Ana', exercises: [{ key: 'k', exerciseId: custom.id, name: custom.name, sets: [{ weight: 30, reps: 8 }], assisted: true, perHand: true }] } })
  const w = await decodeWorkout(await encodeWorkout(s, 'Ramón', [custom]))
  const saved = workoutSession(w, () => undefined).exercises[0]
  assert.equal(saved.assisted, true)
  assert.equal(saved.perHand, true)
  assert.equal(saved.muscle, 'lats')
  assert.equal(w.exercises[0].custom?.name, 'Mi máquina')
})
