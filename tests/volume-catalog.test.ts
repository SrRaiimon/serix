import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { pushPullMuscle } from '../src/lib/volume'

// pushPullMuscle decide por el nombre qué hombros tiran (posterior) y cuáles empujan: con el catálogo real, para que un
// ejercicio nuevo con un nombre parecido no cambie de bando sin que nadie lo vea.
const ex = (JSON.parse(readFileSync('public/exercises_es.json', 'utf8')) as { exercises: { id: string; muscle: string }[] }).exercises
const rear = ex.filter((e) => e.muscle === 'delts' && pushPullMuscle(e.muscle, e.id) === 'upper-back').map((e) => e.id)

test('deltoides posterior (tira): face pull, pájaros y remos al deltoides, y nada de press ni elevaciones delante o laterales', () => {
  for (const id of ['Face_Pull', 'Reverse_Flyes', 'Band_Pull_Apart', 'Cable_Rear_Delt_Fly', 'Barbell_Rear_Delt_Row']) assert.ok(rear.includes(id), id)
  assert.deepEqual(rear.filter((id) => /press|front|upright|Side_Lateral_Raise/i.test(id)), [])
  assert.ok(rear.length >= 15, `${rear.length} posteriores`)
})

test('deltoides de empuje: presses y elevaciones laterales o frontales siguen siendo hombro', () => {
  for (const id of ['Side_Lateral_Raise', 'Front_Dumbbell_Raise', 'Upright_Barbell_Row', 'Lateral_Raise_-_With_Bands']) assert.equal(pushPullMuscle('delts', id), 'delts', id)
  assert.equal(pushPullMuscle('lats', 'Pullups'), 'lats')
})
