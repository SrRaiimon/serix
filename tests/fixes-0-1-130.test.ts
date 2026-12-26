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

test('días del 5/3/1 y sesiones guardadas se traducen', () => {
  assert.equal(translateGeneratedName('Día 2 · Peso muerto', true), 'Day 2 · Deadlift')
  assert.equal(translateGeneratedName('Day 1 · Overhead press', false), 'Día 1 · Press militar')
  assert.equal(translateGeneratedName('5/3/1', true), '5/3/1')
})
