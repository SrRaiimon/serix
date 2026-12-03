import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Catalog, emptyFilter, type RawExercise } from '../src/lib/catalog'
import { nearPrefix } from '../src/lib/search'

test('perdona una errata desde 4 letras', () => {
  assert.ok(nearPrefix('sentadila', 'sentadilla'))
  assert.ok(nearPrefix('snetadilla', 'sentadilla'))
  assert.ok(nearPrefix('pres', 'press'))
  assert.ok(nearPrefix('domina', 'dominadas'))
})

test('no confunde palabras distintas ni cortas', () => {
  assert.ok(!nearPrefix('curl', 'press'))
  assert.ok(!nearPrefix('pie', 'pec'))
  assert.ok(!nearPrefix('remo', 'curl'))
})

test('con filtros, no sustituye una búsqueda bien escrita por parecidos', () => {
  const catalog = new Catalog((JSON.parse(readFileSync('public/exercises_es.json', 'utf8')) as { exercises: RawExercise[] }).exercises)
  assert.equal(catalog.filter({ ...emptyFilter, query: 'curl', muscle: 'chest' }, []).length, 0)
  assert.ok(catalog.filter({ ...emptyFilter, query: 'sentadila' }, []).length > 0)
})
