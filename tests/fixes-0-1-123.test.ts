import assert from 'node:assert/strict'
import { test } from 'node:test'
import { effectiveWeight, suggestStartWeight } from '../src/lib/startWeight'

const bench = { exerciseId: 'Barbell_Bench_Press_-_Medium_Grip', equipment: 'barbell', muscle: 'chest', unit: 'kg' as const }
const curl = { exerciseId: 'Dumbbell_Bicep_Curl', equipment: 'dumbbell', muscle: 'biceps', unit: 'kg' as const }

test('peso de partida: razonable para quien empieza y nunca por debajo de la barra', () => {
  const w = suggestStartWeight(bench, { weightKg: 80, heightCm: 178 }, 'beginner', 'hypertrophy')!
  assert.ok(w >= 20 && w <= 40, `banca ${w}`)
  const light = suggestStartWeight(bench, { weightKg: 50, heightCm: 165 }, 'beginner', 'fatLoss')!
  assert.ok(light >= 20, `con la barra sola como mínimo: ${light}`)
  const c = suggestStartWeight(curl, { weightKg: 70, heightCm: 175 }, 'beginner', 'hypertrophy')!
  assert.ok(c >= 2 && c <= 8, `curl ${c}`)
})

test('el objetivo y el nivel mueven el peso: fuerza más que perder grasa, avanzado más que principiante', () => {
  const body = { weightKg: 85, heightCm: 180 }
  const strong = suggestStartWeight(bench, body, 'intermediate', 'strength')!
  const fat = suggestStartWeight(bench, body, 'intermediate', 'fatLoss')!
  assert.ok(strong >= fat)
  assert.ok(suggestStartWeight(bench, body, 'advanced', 'hypertrophy')! > suggestStartWeight(bench, body, 'beginner', 'hypertrophy')!)
})

test('con sobrepeso cuenta solo una parte del peso que pasa de IMC 25', () => {
  const normal = effectiveWeight({ weightKg: 70, heightCm: 173 })
  assert.equal(normal, 70)
  const heavy = effectiveWeight({ weightKg: 110, heightCm: 173 })
  assert.ok(heavy < 110 && heavy > 75, `${heavy}`)
})

test('sin peso corporal o con peso absurdo no se sugiere nada', () => {
  assert.equal(suggestStartWeight(bench, undefined, 'beginner', 'general'), undefined)
  assert.equal(suggestStartWeight(bench, { weightKg: 5 }, 'beginner', 'general'), undefined)
  assert.equal(suggestStartWeight({ ...bench, equipment: 'body only' }, { weightKg: 80 }, 'beginner', 'general'), undefined)
})
