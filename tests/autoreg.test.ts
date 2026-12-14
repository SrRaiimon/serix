import assert from 'node:assert/strict'
import { test } from 'node:test'
import { lastPain, loadSuggestion, targetRpe, volumeWeeks, weeklyCalfSets, weeklyGroupSets } from '../src/lib/autoreg'
import { loadOf, rememberEquipment } from '../src/lib/weightLadder'
import type { SessionExercise } from '../src/lib/store'
import { weeklyRange } from '../src/lib/volume'
import { DAY, exercise, session, set, T0 } from './helpers'

const suggest = (e: SessionExercise, target: number) => loadSuggestion(e, target, loadOf(e, 'kg', undefined))


test('RPE previsto: 8 sin bloque, 10 − RIR con bloque', () => {
  assert.equal(targetRpe(undefined), 8)
  const monday = new Date(2026, 0, 5, 10).getTime()
  assert.equal(targetRpe({ start: monday, weeks: 5 }, monday), 7) // semana 1: RIR 3
  assert.equal(targetRpe({ start: monday, weeks: 5 }, monday + 3 * 7 * DAY), 9) // semana 4: RIR 1
  assert.equal(targetRpe({ start: monday, weeks: 5 }, monday + 4 * 7 * DAY), 8) // descarga: sin RIR
})

test('autorregulación: costó de más → bajar las que quedan con ese peso', () => {
  const e = exercise('bench', [set(100, 5, { rpe: 10 }), set(100, 5, { done: false }), set(100, 5, { done: false }), set(80, 8, { done: false, kind: 'drop' })])
  const s = suggest(e, 8)!
  assert.equal(s.to, 92.5) // −8 % → 92 → redondeado a 92,5
  assert.equal(s.apply.length, 2) // el drop set no
  assert.equal(suggest(e, 9)?.to, 95) // un punto: −4 %
})

test('autorregulación: sobró fuerza → subir con prudencia (máx. +5 %)', () => {
  const e = exercise('bench', [set(100, 5, { rpe: 6 }), set(100, 5, { done: false })])
  assert.equal(suggest(e, 8)?.to, 102.5) // un escalón de la barra, sin pasarse del +5 %
})

test('autorregulación: sin propuesta si va según lo previsto o no aplica', () => {
  assert.equal(suggest(exercise('b', [set(100, 5, { rpe: 8.5 }), set(100, 5, { done: false })]), 8), undefined)
  assert.equal(suggest(exercise('b', [set(100, 5), set(100, 5, { done: false })]), 8), undefined) // sin RPE
  assert.equal(suggest(exercise('b', [set(100, 5, { rpe: 10 })]), 8), undefined) // no quedan series
  assert.equal(suggest(exercise('b', [set(100, 5, { rpe: 10 }), set(100, 5, { done: false })], { deload: true }), 8), undefined)
  assert.equal(suggest(exercise('b', [set(100, 5, { rpe: 10 }), set(90, 5, { done: false })]), 8), undefined) // ya cambió el peso
})

test('series semanales por grupo: secundarios a media serie y media de las semanas que hay (hasta 4)', () => {
  const now = T0 + 15 * DAY
  const sessions = [
    session(9, [exercise('bench', [set(80, 8), set(80, 8), set(80, 8)], { muscle: 'pectorals' })]),
    session(1, [exercise('bench', [set(80, 8)], { muscle: 'pectorals' })]), // hace 9 días
  ]
  const groups = weeklyGroupSets(sessions, (id) => (id === 'bench' ? ['triceps', 'delts'] : []), now)
  const get = (es: string) => groups.find((g) => g.name[0] === es)!.sets
  // 14 días de historial (los reales, no redondeados): 2 semanas. Pecho (3 + 1) / 2; tríceps y hombros, la mitad.
  assert.equal(get('Pecho'), 2)
  assert.equal(get('Tríceps'), 1)
  assert.equal(get('Hombros'), 1)
  assert.deepEqual(weeklyRange('hypertrophy'), [10, 20])
})

test('molestias: se recuerda la de la última vez que se hizo el ejercicio', () => {
  const history = [ // de más reciente a más antigua
    session(5, [exercise('row', [set(60, 10)])]),
    session(3, [exercise('bench', [set(80, 8)], { pain: 6, painNote: 'hombro' })]),
    session(1, [exercise('bench', [set(80, 8)], { pain: 2 })]),
  ]
  assert.deepEqual(lastPain('bench', history), { pain: 6, date: history[1].start, note: 'hombro' })
  // Si la última vez fue bien, ya no se avisa.
  const better = [session(6, [exercise('bench', [set(80, 8)])]), ...history]
  assert.equal(lastPain('bench', better), undefined)
  assert.equal(lastPain('squat', history), undefined)
})

test('autorregulación en una asistida: si costó de más, más ayuda (no menos)', () => {
  const e = { ...exercise('Assisted_Pull-Up', [set(40, 6, { rpe: 10 }), set(40, 6, { done: false })]), assisted: true }
  const s = suggest(e, 8)!
  assert.ok(s.to > 40, `propone ${s.to} kg de ayuda`)
})

test('gemelos por semana: principales a 1 y secundarios a media, fuera de los grupos principales', () => {
  const now = Date.now()
  const calf = exercise('Standing_Calf_Raises', [set(40, 12), set(40, 12), set(40, 12)], { muscle: 'calves' })
  const squat = exercise('Barbell_Squat', [set(80, 5), set(80, 5)], { muscle: 'quads' })
  const s = [{ ...session(0, [calf, squat]), start: now - 86400000 }]
  assert.equal(weeklyCalfSets(s, (id) => (id === 'Barbell_Squat' ? ['calves'] : []), now), 4) // 3 + 2 × 0,5
  assert.equal(weeklyCalfSets([], () => [], now), 0)
})

test('autorregulación: con una barra ligera no propone un escalón mucho mayor que el ajuste (−4 % de 20 kg no es −12,5 %)', () => {
  const e = exercise('Barbell_Curl', [set(20, 8, { rpe: 9 }), set(20, 8, { done: false })])
  assert.equal(suggest(e, 8), undefined)
})

test('autorregulación: con la barra vacía de un básico no propone bajar más (20 kg es lo mínimo)', () => {
  rememberEquipment([{ id: 'Barbell_Bench_Press_-_Medium_Grip', equipment: 'barbell' }])
  const e = exercise('Barbell_Bench_Press_-_Medium_Grip', [set(20, 8, { rpe: 10 }), set(20, 8, { done: false })])
  assert.equal(suggest(e, 8), undefined)
})

test('volumeWeeks: un entreno importado de hace años no hace que la media salga a la cuarta parte', () => {
  const now = Date.UTC(2026, 5, 15)
  const at = (d: number) => ({ start: now - d * DAY }) as never
  // Uso seguido de 10 días tras un parón de años: 10/7 semanas, no 4.
  assert.ok(Math.abs(volumeWeeks([at(2000), at(10), at(7), at(3)], now) - 10 / 7) < 0.01)
  // Un parón de 3 semanas cuenta como volumen bajo: se mantienen las 4 semanas.
  assert.equal(volumeWeeks([at(40), at(21), at(1)], now), 4)
})
