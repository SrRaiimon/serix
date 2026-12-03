import { test } from 'node:test'
import assert from 'node:assert/strict'
import { place, poseAt, progressAt, propAnchor } from '../src/lib/figureEngine'
import { FIGURES } from '../src/lib/figures'

test('figuras: la sentadilla baja despacio, aguanta abajo y sube más rápido', () => {
  assert.equal(FIGURES.Barbell_Squat.lowers, true)
  assert.equal(progressAt(0, true), 0)
  assert.equal(progressAt(0.55, true), 1)
  assert.ok(progressAt(0.26, true) > 0.4 && progressAt(0.26, true) < 0.6)
  assert.ok(progressAt(0.77, true) > 0.4 && progressAt(0.77, true) < 0.6)
  assert.equal(progressAt(0.95, true), 0)
})

test('figuras: el ritmo de bajada no se cuela en estiramientos ni en las sentadillas rápidas', () => {
  for (const [id, f] of Object.entries(FIGURES)) if (f.lowers) assert.notEqual(f.period, 4000, id)
  assert.ok(!FIGURES.Speed_Squats.lowers)
  assert.ok(!FIGURES.Speed_Box_Squat.lowers)
})

test('figuras: con la barra a la espalda las manos no la sueltan', () => {
  for (const id of ['Barbell_Squat', 'Kneeling_Jump_Squat', 'Smith_Machine_Pistol_Squat', 'Weighted_Jump_Squat', 'Seated_Good_Mornings']) {
    const figure = FIGURES[id]
    if (!figure) continue
    const bar = figure.props.find((p) => p.at === 'shoulder' && (p.type === 'plate' || p.type === 'smith'))!
    assert.ok(bar, id)
    for (let t = 0; t <= 1; t += 0.1) {
      const pose = poseAt(figure, t)
      const j = place(figure, pose)
      const { x, y } = propAnchor(bar, j, pose)
      assert.ok(Math.hypot(j.wrist[0] - x, j.wrist[1] - y) < (bar.type === 'smith' ? 12 : 5), `${id} ${t.toFixed(1)}`)
    }
  }
})
