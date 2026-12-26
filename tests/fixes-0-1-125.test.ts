import assert from 'node:assert/strict'
import { test } from 'node:test'
import { plan } from '../src/lib/progression'
import { prefillSets } from '../src/lib/prefill'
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

test('pesos de partida coherentes: inclinado cerca del plano, hack por debajo de la barra, militar proporcional', () => {
  const body = { weightKg: 84, heightCm: 176 }
  const w = (id: string, equipment: string, muscle = 'chest') => suggestStartWeight({ exerciseId: id, equipment, muscle, unit: 'kg' }, body, 'intermediate', 'hypertrophy')!
  const flatDb = w('Dumbbell_Bench_Press', 'dumbbell')
  const inclDb = w('Incline_Dumbbell_Press', 'dumbbell')
  assert.ok(inclDb >= flatDb * 0.6, `inclinado ${inclDb} vs plano ${flatDb}`)
  const flat = w('Barbell_Bench_Press_-_Medium_Grip', 'barbell')
  assert.ok(w('Barbell_Incline_Bench_Press_-_Medium_Grip', 'barbell') < flat)
  assert.ok(w('Hack_Squat', 'machine', 'quads') <= w('Barbell_Squat', 'barbell', 'quads') * 1.3)
  assert.ok(w('Standing_Military_Press', 'barbell', 'shoulders') >= flat * 0.5)
})

test('rellenar desde otro entreno: repeticiones dentro del rango de hoy y sin la serie AMRAP', () => {
  const last = [set(72.5, 5), set(82.5, 5), { ...set(92.5, 5), kind: 'amrap' as const }]
  const sets = prefillSets(3, last, { min: 8, max: 12 })
  assert.deepEqual(sets.map((s) => s.reps), [8, 8, 8])
  assert.ok(sets.every((s) => s.kind === undefined))
})

test('RPE 6 o menos en todas las series: sube aunque no llegue al máximo del rango', () => {
  const b = { exerciseId: 'bench', muscle: 'chest', sets: 3, repsMin: 6, repsMax: 10, progression: 'double' as const }
  const p = plan(b, [set(55, 8, { rpe: 6 }), set(55, 8, { rpe: 6 }), set(55, 8, { rpe: 6 })], [], 'kg')!
  assert.equal(p.auto?.kind, 'up')
  const hard = plan(b, [set(55, 8, { rpe: 8 }), set(55, 8, { rpe: 8 }), set(55, 8, { rpe: 8 })], [session(1, [exercise('bench', [set(55, 8)])]), session(2, [exercise('bench', [set(55, 8)])]), session(3, [exercise('bench', [set(55, 8)])]), session(4, [exercise('bench', [set(55, 8)])])], 'kg')!
  assert.notEqual(hard.auto?.kind, 'up')
})

test('5/3/1: una sesión a medias guardada con «planned» no avanza el ciclo', () => {
  const lift = { exerciseId: 'press', muscle: 'shoulders', sets: 3, repsMin: 1, repsMax: 5, progression: 'wave531' as const, trainingMax: 60, tmSince: 0 }
  const half = session(0, [exercise('press', [set(45, 5)], { planned: 3 })])
  const full = session(0, [exercise('press', [set(45, 5), set(52.5, 5), set(60, 5)])])
  const weekOf = (h: ReturnType<typeof session>[]) => (plan(lift, [], h, 'kg', h[0].start + 7 * 86400000)?.auto as { week: number }).week
  assert.equal(weekOf([half]), 1, 'a medias: sigue la semana 1')
  assert.equal(weekOf([full]), 2, 'completa: pasa a la 2')
})
