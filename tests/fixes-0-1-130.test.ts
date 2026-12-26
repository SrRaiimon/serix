import assert from 'node:assert/strict'
import { test } from 'node:test'
import { translateGeneratedName } from '../src/lib/generatedNames'

test('nombres del generador: ida y vuelta entre español e inglés', () => {
  assert.equal(translateGeneratedName('Día 2 · Cuerpo completo B', true), 'Day 2 · Full body B')
  assert.equal(translateGeneratedName('Day 1 · Upper / Lower A', false), 'Día 1 · Torso / Pierna A')
  assert.equal(translateGeneratedName('Cuerpo completo · Hipertrofia', true), 'Full body · Hypertrophy')
  assert.equal(translateGeneratedName('Peso corporal · 3 días', true), 'Bodyweight · 3 days')
})

test('un nombre puesto a mano no se traduce', () => {
  assert.equal(translateGeneratedName('Casa de Pedro', true), undefined)
  assert.equal(translateGeneratedName('Mi rutina', true), undefined)
})
