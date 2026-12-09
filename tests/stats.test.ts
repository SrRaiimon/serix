import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareWithLast, e1rm, exerciseUsage, lastSets, monthToDate, muscleRecovery, newRecords, periodStats, progressionHint, recoveryHours, records, sessionSets, sessionVolume, stall, stalls, repRecords, weekProgress, sessionMood, streakMilestone } from '../src/lib/stats'
import { DAY, T0, exercise, session, set } from './helpers'

test('1RM estimado (Epley)', () => {
  assert.equal(e1rm(100, 1), 100)
  assert.ok(Math.abs(e1rm(100, 10) - 133.333) < 0.001)
  assert.equal(e1rm(0, 5), 0)
  assert.equal(e1rm(100, 0), 0)
})

test('volumen y series: sin calentamiento ni series sin marcar', () => {
  const s = session(0, [exercise('bench', [set(40, 10, { warmup: true }), set(80, 8), set(80, 8), set(80, 8, { done: false })])])
  assert.equal(sessionSets(s), 2)
  assert.equal(sessionVolume(s), 1280)
})

test('récords: la mejor serie por 1RM estimado', () => {
  const list = records([
    session(0, [exercise('bench', [set(80, 8), set(100, 1, { warmup: true })])]),
    session(7, [exercise('bench', [set(85, 6)])]),
  ])
  assert.equal(list.length, 1)
  assert.equal(list[0].weight, 85)
  assert.equal(list[0].reps, 6)
})

test('récords nuevos solo frente a sesiones anteriores', () => {
  const first = session(0, [exercise('bench', [set(80, 8)])])
  const second = session(7, [exercise('bench', [set(82.5, 8)]), exercise('squat', [set(100, 5)])])
  const all = [second, first]
  // squat es su primera vez: no es «récord batido».
  assert.deepEqual(newRecords(second, all).map((r) => r.exerciseId), ['bench'])
  assert.deepEqual(newRecords(first, all), [])
})

test('última vez: la más reciente y saltando descargas', () => {
  const normal = session(0, [exercise('bench', [set(80, 8)])])
  const deload = session(7, [exercise('bench', [set(72.5, 8)], { deload: true })])
  const newestFirst = [deload, normal]
  assert.equal(lastSets('bench', newestFirst)[0].weight, 80)
  assert.deepEqual(lastSets('squat', newestFirst), [])
})

test('sugerencia de subir peso', () => {
  assert.equal(progressionHint([set(80, 12), set(80, 12)], 12), 'reps')
  assert.equal(progressionHint([set(80, 12), set(80, 10)], 12), null)
  assert.equal(progressionHint([set(80, 12, { rpe: 10 }), set(80, 12)], 12), null)
  assert.equal(progressionHint([set(80, 9, { rpe: 7 }), set(80, 9, { rpe: 6 })], 12), 'easy')
  assert.equal(progressionHint([set(80, 9, { rpe: 7 }), set(80, 9)], 12), null)
  assert.equal(progressionHint([], 12), null)
  assert.equal(progressionHint([set(0, 12)], 12), null)
})

test('sugerencia: los drop sets no cuentan y al fallo es RPE 10', () => {
  assert.equal(progressionHint([set(80, 12), set(80, 12), set(60, 6, { kind: 'drop' })], 12), 'reps')
  assert.equal(progressionHint([set(80, 12), set(80, 12, { kind: 'failure' })], 12), null)
  assert.equal(progressionHint([set(80, 12), set(80, 14, { kind: 'amrap' })], 12), 'reps')
})

const bench = (day: number, weight: number, reps: number, extra = {}) => session(day, [exercise('bench', [set(weight, reps)], extra)])

test('estancamiento: tres sesiones sin superar la mejor marca', () => {
  const history = [bench(0, 100, 5), bench(7, 100, 5), bench(14, 97.5, 5), bench(21, 100, 4)]
  const s = stall('bench', history)
  assert.ok(s)
  assert.ok(Math.abs(s.best - e1rm(100, 5)) < 1e-9)
  assert.equal(s.last, T0 + 21 * DAY)
})

test('estancamiento: hacen falta datos de antes y no hay si se mejora', () => {
  assert.equal(stall('bench', [bench(0, 100, 5), bench(7, 100, 5), bench(14, 100, 5)]), undefined)
  assert.equal(stall('bench', [bench(0, 100, 5), bench(7, 100, 5), bench(14, 100, 5), bench(21, 100, 6)]), undefined)
  assert.equal(stall('squat', [bench(0, 100, 5)]), undefined)
})

test('estancamiento: los drop sets no cuentan como mejora', () => {
  const history = [bench(0, 100, 5), bench(7, 100, 5), bench(14, 100, 5),
    session(21, [exercise('bench', [set(100, 5), set(90, 9, { kind: 'drop' })])])]
  assert.ok(stall('bench', history))
})

test('estancamiento: tras una descarga la cuenta vuelve a empezar', () => {
  const base = [bench(0, 100, 5), bench(7, 100, 5), bench(14, 100, 5), bench(21, 100, 5)]
  const deload = bench(28, 90, 5, { deload: true })
  assert.ok(stall('bench', base))
  assert.equal(stall('bench', [...base, deload]), undefined)
  assert.equal(stall('bench', [...base, deload, bench(35, 100, 5), bench(42, 100, 5)]), undefined)
  assert.ok(stall('bench', [...base, deload, bench(35, 100, 5), bench(42, 100, 5), bench(49, 100, 5)]))
  // El orden de entrada da igual.
  assert.ok(stall('bench', [bench(49, 100, 5), deload, ...base, bench(35, 100, 5), bench(42, 100, 5)]))
})

test('estancados: solo los hechos desde la fecha indicada', () => {
  const history = [bench(0, 100, 5), bench(7, 100, 5), bench(14, 100, 5), bench(21, 100, 5)]
  assert.equal(stalls(history, T0 + 20 * DAY).length, 1)
  assert.equal(stalls(history, T0 + 22 * DAY).length, 0)
})

test('mes en curso frente al mismo tramo del anterior', () => {
  const at = (m: number, d: number) => {
    const start = new Date(2026, m, d, 12).getTime()
    return session(0, [exercise('bench', [set(100, 5)])], { start, end: start + 3600000 })
  }
  const list = [at(0, 3), at(0, 20), at(1, 2), at(1, 9)]
  const { current, previous } = monthToDate(list, new Date(2026, 1, 10, 9))
  assert.equal(current.sessions, 2)
  // Del mes anterior solo cuenta hasta el día 10 (el 20 de enero queda fuera).
  assert.equal(previous.sessions, 1)
  assert.equal(current.volume, 1000)
})

test('mes en curso: a fin de mes el anterior cuenta hasta su último día', () => {
  const at = (m: number, d: number, h: number) => {
    const start = new Date(2026, m, d, h).getTime()
    return session(0, [exercise('bench', [set(100, 5)])], { start, end: start + 3600000 })
  }
  const { previous } = monthToDate([at(1, 28, 20), at(2, 10, 9)], new Date(2026, 2, 31, 9))
  assert.equal(previous.sessions, 1)
})

test('asistidas: pasar de 40 a 30 kg de ayuda se ve como cambio de peso', () => {
  const mk = (start: number, kg: number) => {
    const e = exercise('pullup', [set(kg, 8)])
    e.assisted = true
    return session(0, [e], { start, end: start + 3600000, name: 'A' })
  }
  const c = compareWithLast(mk(2e9, 30), [mk(1e9, 40)])
  assert.equal(c?.exercises[0].kind, 'weight')
  assert.equal(c?.exercises[0].delta, -10)
})

test('recuperación: más volumen, más horas; el último entrenamiento manda', () => {
  assert.equal(recoveryHours(2), 48)
  assert.equal(recoveryHours(8), 68)
  assert.equal(recoveryHours(30), 96)
  const now = T0 + 10 * DAY
  const secondary = (id: string) => (id === 'bench' ? ['triceps'] : [])
  const at = (daysAgo: number, ex: ReturnType<typeof exercise>[]) => {
    const start = now - daysAgo * DAY
    return session(0, ex, { start, end: start })
  }
  const list = muscleRecovery([
    at(1, [exercise('bench', [set(80, 8), set(80, 8), set(80, 8), set(80, 8)], { muscle: 'pectorals' })]),
    at(5, [exercise('bench', [set(80, 8)], { muscle: 'pectorals' }), exercise('squat', [set(100, 5), set(100, 5)], { muscle: 'quads' })]),
  ], secondary, now)
  const by = Object.fromEntries(list.map((r) => [r.muscle, r]))
  // Pecho: el de ayer (4 series → 52 h); lleva 24 h → 46 %.
  assert.equal(by.pectorals.sets, 4)
  assert.ok(Math.abs(by.pectorals.ready - 24 / 52) < 1e-9)
  // Tríceps como secundario: 4 × 0,5 = 2 series.
  assert.equal(by.triceps.sets, 2)
  // Piernas hace 5 días: recuperadas.
  assert.equal(by.quads.ready, 1)
})

test('uso de ejercicios: última vez, sesiones y mejor serie', () => {
  const usage = exerciseUsage([
    session(7, [exercise('bench', [set(80, 8), set(85, 5), set(85, 6), set(100, 1, { warmup: true })])]),
    session(0, [exercise('bench', [set(70, 10)]), exercise('row', [set(60, 8, { done: false })])]),
  ])
  const bench = usage.get('bench')!
  assert.equal(bench.count, 2)
  assert.equal(bench.last, T0 + 7 * DAY)
  assert.equal(bench.top.weight, 85)
  assert.equal(bench.top.reps, 6)
  assert.equal(usage.has('row'), false)
})

test('récords: si se iguala una marca, cuenta la fecha de la primera vez (sin importar el orden)', () => {
  const first = session(0, [exercise('bench', [set(100, 5)])])
  const tie = session(10, [exercise('bench', [set(100, 5)])])
  assert.equal(records([tie, first])[0].date, first.start)
  assert.equal(records([first, tie])[0].date, first.start)
})

test('récords por repeticiones con lastre: guardan lo añadido a tu peso', () => {
  const s = session(0, [exercise('Pullups', [set(12.5, 10), set(0, 12)], { bodyweight: 80 })])
  const [one, , , ten] = repRecords('Pullups', [s])
  assert.equal(ten?.weight, 92.5)
  assert.equal(ten?.added, 12.5)
  assert.equal(one?.added, 12.5)
})

test('periodStats: los récords coinciden con sumar newRecords de cada sesión', () => {
  const list = [0, 1, 2, 2, 3, 5, 8, 9].map((day, i) => session(day, [exercise('bench', [set(60 + ((i * 7) % 5) * 5, 5)]), exercise('squat', [set(80 + (i % 3) * 10, 5)])]))
  const from = list[2].start, to = list[7].start
  const expected = list.filter((s) => s.start >= from && s.start < to).reduce((t, s) => t + newRecords(s, list).length, 0)
  assert.equal(periodStats(list, from, to).records, expected)
})

test('progreso de la semana: cuenta hasta ese entreno y la racha de semanas', () => {
  // T0 es lunes 5 de enero de 2026: días 0 y 2 son de la misma semana, el 7 ya es la siguiente.
  const a = session(0, [exercise('bench', [set(80, 8)])])
  const b = session(2, [exercise('bench', [set(80, 8)])])
  const c = session(7, [exercise('bench', [set(80, 8)])])
  const all = [a, b, c]
  assert.deepEqual(weekProgress(a, all), { count: 1, streak: 1 })
  assert.deepEqual(weekProgress(b, all), { count: 2, streak: 1 })
  assert.deepEqual(weekProgress(c, all), { count: 1, streak: 2 })
  // Sin el propio entreno en el historial, sigue contando como uno.
  assert.equal(weekProgress(a, []).count, 1)
})

test('mensaje del resumen: primer entreno, vuelta tras una pausa y nada el resto de veces', () => {
  const a = session(0, [exercise('bench', [set(80, 8)])])
  const b = session(3, [exercise('bench', [set(80, 8)])])
  const c = session(3 + 14, [exercise('bench', [set(80, 8)])])
  const d = session(3 + 14 + 13, [exercise('bench', [set(80, 8)])])
  const all = [a, b, c, d]
  assert.deepEqual(sessionMood(a, all), { kind: 'first' })
  assert.equal(sessionMood(b, all), undefined)
  assert.deepEqual(sessionMood(c, all), { kind: 'back', days: 14 })
  // 13 días no llega a «vuelta».
  assert.equal(sessionMood(d, all), undefined)
  // Un entreno en curso anterior no cuenta como historial.
  const open = session(-5, [], { end: undefined })
  assert.deepEqual(sessionMood(a, [open, a]), { kind: 'first' })
})

test('hito de racha: solo el primer entreno de la semana que llega a 4 semanas seguidas', () => {
  // T0 es lunes: los días 0, 7, 14 y 21 son lunes de cuatro semanas seguidas.
  const mk = (d: number) => session(d, [exercise('bench', [set(80, 8)])])
  const all = [mk(0), mk(7), mk(14), mk(21), mk(23)]
  assert.equal(streakMilestone(all[2], all), undefined)
  assert.equal(streakMilestone(all[3], all), 4)
  // El segundo entreno de esa misma semana ya no lo repite.
  assert.equal(streakMilestone(all[4], all), undefined)
  // Con un hueco de una semana no hay racha de 4.
  const gap = [mk(0), mk(7), mk(21), mk(28)]
  assert.equal(streakMilestone(gap[3], gap), undefined)
})
