import assert from 'node:assert/strict'
import { test } from 'node:test'
import { translateGeneratedName } from '../src/lib/generatedNames'
import { LIFTS_531, plan } from '../src/lib/progression'
import { editableWeight } from '../src/lib/format'
import { exercise, session, set } from './helpers'

test('nombres del generador a francés y portugués y vuelta', () => {
  assert.equal(translateGeneratedName('Día 2 · Cuerpo completo B', 'fr'), 'Jour 2 · Corps entier B')
  assert.equal(translateGeneratedName('Jour 1 · Soulevé de terre', 'pt'), 'Dia 1 · Peso morto')
  assert.equal(translateGeneratedName('Dia 3 · Agachamento', 'en'), 'Day 3 · Squat')
  assert.equal(translateGeneratedName('Day 1 · Overhead press', 'es'), 'Día 1 · Press militar')
  assert.equal(translateGeneratedName('Mi rutina', 'fr'), undefined)
})

test('5/3/1: cada día lleva tres accesorios', () => {
  for (const l of LIFTS_531) assert.equal(l.accessories.length, 3, l.id)
})

test('5/3/1: al empezar el ciclo nuevo se avisa de cuánto sube el TM', () => {
  const lift = { exerciseId: 'Barbell_Squat', muscle: 'quads', sets: 3, repsMin: 1, repsMax: 5, progression: 'wave531' as const, trainingMax: 100 }
  const day = 7 * 86400000
  const base = Date.UTC(2030, 0, 7)
  const done = [0, 1, 2, 3].map((i) => ({ ...session(0, [exercise('Barbell_Squat', [set(65, 5), set(75, 5), set(85, 8, { kind: 'amrap' as const })])]), start: base + i * day, end: base + i * day + 3600000 }))
  const next = plan(lift, [], done, 'kg', base + 4 * day)
  assert.equal(next?.auto?.kind, 'wave')
  assert.ok(next?.auto && next.auto.kind === 'wave' && (next.auto.up ?? 0) > 0)
})

test('peso en lb con un decimal', () => {
  assert.equal(editableWeight(2.5, 'lb'), '5,5')
})
