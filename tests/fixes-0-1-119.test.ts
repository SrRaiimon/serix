import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseBackup } from '../src/lib/backup'
import { searchSessions } from '../src/lib/history'
import { newExerciseScheme } from '../src/lib/isolation'
import { migrateData } from '../src/lib/store'
import { exercise, session, set } from './helpers'

test('copia con fechas futuras: inicio, fin, series y medidas se quedan en hoy', () => {
  const future = Date.now() + 60 * 864e5
  const s = session(0, [exercise('bench', [set(80, 5, { doneAt: future })])], { start: future, end: future + 3600000 })
  const raw = migrateData({ sessions: [s], measurements: [{ id: 'm1', date: future, weight: 70 }] })
  const data = parseBackup(JSON.stringify(raw))
  const limit = Math.floor(Date.now() / 864e5) * 864e5 + 864e5
  assert.ok(data.sessions[0].start < limit)
  assert.ok((data.sessions[0].end ?? 0) < limit)
  assert.ok((data.sessions[0].exercises[0].sets[0].doneAt ?? 0) < limit)
  assert.ok(data.measurements[0].date < limit)
})

test('un ejercicio de aislamiento entra en la rutina con 12-15 repeticiones y 1 minuto', () => {
  assert.deepEqual(newExerciseScheme('Side_Lateral_Raise', 90), { sets: 3, repsMin: 12, repsMax: 15, rest: 60 })
  assert.deepEqual(newExerciseScheme('Barbell_Bench_Press_-_Medium_Grip', 90), { sets: 3, repsMin: 8, repsMax: 12, rest: 90 })
})

test('el historial se busca también por las notas', () => {
  const a = session(0, [exercise('bench', [set(80, 5, { note: 'agarre ancho' })])], { notes: 'molestia en el hombro' })
  const b = session(1, [exercise('squat', [set(100, 5)])])
  assert.equal(searchSessions([a, b], 'molestia', 'kg').length, 1)
  assert.equal(searchSessions([a, b], 'agarre', 'kg').length, 1)
})
