import assert from 'node:assert/strict'
import { test } from 'node:test'
import { plan } from '../src/lib/progression'
import { suggestStartWeight } from '../src/lib/startWeight'
import { exercise, session, set } from './helpers'

const bench = { exerciseId: 'Barbell_Bench_Press_-_Medium_Grip', equipment: 'barbell', muscle: 'chest', unit: 'kg' as const }
const squat = { exerciseId: 'Barbell_Squat', equipment: 'barbell', muscle: 'quads', unit: 'kg' as const }
const dead = { exerciseId: 'Barbell_Deadlift', equipment: 'barbell', muscle: 'hamstrings', unit: 'kg' as const }

test('pesos de partida de intermedio: banca, sentadilla y peso muerto, con el peso muerto más que la sentadilla', () => {
  const body = { weightKg: 78, heightCm: 180 }
  const b = suggestStartWeight(bench, body, 'intermediate', 'strength')!
  const s = suggestStartWeight(squat, body, 'intermediate', 'strength')!
  const d = suggestStartWeight(dead, body, 'intermediate', 'strength')!
  assert.ok(b >= 55 && b <= 70, `banca ${b}`)
  assert.ok(s >= 60 && s <= 80, `sentadilla ${s}`)
  assert.ok(d >= s, `peso muerto ${d} ≥ sentadilla ${s}`)
  // El principiante no cambia.
  assert.ok(suggestStartWeight(bench, body, 'beginner', 'strength')! <= 35)
})

test('el doble salto solo en las primeras sesiones', () => {
  const lat = { exerciseId: 'Side_Lateral_Raise', muscle: 'shoulders', sets: 3, repsMin: 10, repsMax: 15, progression: 'double' as const }
  const last = [set(20, 18), set(20, 18), set(20, 18)]
  const old = Array.from({ length: 10 }, (_, d) => session(d, [exercise('Side_Lateral_Raise', [set(20, 14 + (d % 2)), set(20, 14), set(20, 14)], { muscle: 'shoulders' })]))
  const p = plan(lat, last, old, 'kg')!
  assert.notEqual((p.auto as { fast?: true }).fast, true)
})

test('repeticiones heredadas de otro día se ajustan al rango de hoy', () => {
  const b = { exerciseId: 'bench', muscle: 'chest', sets: 4, repsMin: 6, repsMax: 10, progression: 'double' as const }
  const p = plan(b, [set(45, 3), set(45, 3), set(45, 2), set(45, 2)], [], 'kg')!
  assert.ok(p.sets.every((s) => s.reps >= 6 && s.reps <= 10), JSON.stringify(p.sets.map((s) => s.reps)))
})

test('faltan series, no repeticiones: aviso propio', () => {
  const b = { exerciseId: 'bench', muscle: 'chest', sets: 5, repsMin: 3, repsMax: 5, progression: 'double' as const }
  const p = plan(b, [set(100, 6), set(100, 6), set(100, 6), set(100, 6)], [], 'kg')!
  assert.equal(p.auto?.kind, 'hold')
  assert.equal((p.auto as { reason?: string }).reason, 'sets')
})
