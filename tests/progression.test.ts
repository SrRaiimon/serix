import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { LIFTS_531, plan as planAt, planAssisted, trainingMaxFrom } from '../src/lib/progression'
import { easier, harder, rememberEquipment } from '../src/lib/weightLadder'
import { fromKg, toKg } from '../src/lib/format'
import { exercise, session, set } from './helpers'

/** Como `plan`, pero con «ahora» un día después de la última sesión (doble y lineal): con la fecha real, las sesiones de prueba ya serían un parón largo. */
const plan: typeof planAt = (ex, last, history, unit, now) =>
  planAt(ex, last, history, unit, now ?? (ex.progression === 'double' || ex.progression === 'linear' ? Math.max(0, ...history.map((s) => s.start)) + 86400000 || undefined : undefined))
import { warmupSets } from '../src/lib/warmup'

import type { Unit } from '../src/lib/format'
// Las preguntas de antes («cuánto se sube», «a cuánto se baja»), hechas a la escalera de pesos.
const progressionStep = (muscle: string, unit: Unit, exerciseId = '', weight = 0, used: number[] = []) => harder(weight, { exerciseId, muscle, unit, used }) - weight
const lowerWeight = (exerciseId: string, weight: number, unit: Unit, used: number[] = [], factor = 0.9) => easier(weight, { exerciseId, unit, used }, 1 - factor)

const base = { exerciseId: 'bench', muscle: 'pectorals', sets: 3, repsMin: 8, repsMax: 12 }
const shape = (p: ReturnType<typeof plan>) => p?.sets.map((s) => `${s.weight}x${s.reps}${s.kind ? ':' + s.kind : ''}`)

test('sin progresión o sin datos: se rellena como siempre', () => {
  assert.equal(plan(base, [set(80, 12)], [], 'kg'), undefined)
  assert.equal(plan({ ...base, progression: 'double' }, [], [], 'kg'), undefined)
})

test('doble progresión: al llegar al máximo sube el peso y vuelve al mínimo', () => {
  const up = plan({ ...base, progression: 'double' }, [set(80, 12), set(80, 12), set(80, 12)], [], 'kg')
  assert.deepEqual(shape(up), ['82.5x8', '82.5x8', '82.5x8'])
  assert.deepEqual(up?.auto, { kind: 'up', from: 80, to: 82.5, mode: 'double' })
  // Si falta alguna serie o repetición, mismo peso y mismas repeticiones que la última vez.
  const hold = plan({ ...base, progression: 'double' }, [set(80, 12), set(80, 11), set(80, 10)], [], 'kg')
  assert.deepEqual(shape(hold), ['80x12', '80x11', '80x10'])
  assert.equal(hold?.auto?.kind, 'hold')
  assert.equal(plan({ ...base, progression: 'double' }, [set(80, 12), set(80, 12)], [], 'kg')?.auto?.kind, 'hold')
})

test('lineal: sube si completa, el doble en pierna; si no, repite el objetivo', () => {
  const squat = { exerciseId: 'squat', muscle: 'quads', sets: 3, repsMin: 5, repsMax: 5, progression: 'linear' as const }
  assert.deepEqual(shape(plan(squat, [set(100, 5), set(100, 5), set(100, 5)], [], 'kg')), ['105x5', '105x5', '105x5'])
  assert.deepEqual(shape(plan(squat, [set(100, 5), set(100, 5), set(100, 3)], [], 'kg')), ['100x5', '100x5', '100x5'])
  assert.equal(progressionStep('quads', 'kg'), 5)
  assert.equal(progressionStep('pectorals', 'kg'), 2.5)
  // Los drop sets no cuentan.
  assert.equal(plan(squat, [set(100, 5), set(100, 5), set(100, 5), set(70, 4, { kind: 'drop' })], [], 'kg')?.auto?.kind, 'up')
})

test('5/3/1: semanas del ciclo, AMRAP, descarga y subida del TM', () => {
  const lift = { exerciseId: 'squat', muscle: 'quads', sets: 3, repsMin: 5, repsMax: 5, progression: 'wave531' as const, trainingMax: 100, tmSince: 0 }
  const doneTimes = (n: number) => Array.from({ length: n }, (_, i) => session(i * 7, [exercise('squat', [set(80, 5)])]))
  const w1 = plan(lift, [], doneTimes(0), 'kg')
  assert.deepEqual(shape(w1), ['65x5', '75x5', '85x5:amrap'])
  assert.deepEqual(w1?.auto, { kind: 'wave', week: 1, tm: 100 })
  assert.deepEqual(shape(plan(lift, [], doneTimes(1), 'kg')), ['70x3', '80x3', '90x3:amrap'])
  assert.deepEqual(shape(plan(lift, [], doneTimes(2), 'kg')), ['75x5', '85x3', '95x1:amrap'])
  const deload = plan(lift, [], doneTimes(3), 'kg')
  assert.deepEqual(shape(deload), ['40x5', '50x5', '60x5'])
  assert.equal(deload?.deload, true)
  // Segundo ciclo: TM + 5 kg (pierna).
  const next = plan(lift, [], doneTimes(4), 'kg')
  assert.deepEqual(next?.auto, { kind: 'wave', week: 1, tm: 105, up: 5 })
  assert.deepEqual(shape(next), ['67.5x5', '80x5', '90x5:amrap']) // 68,25 · 78,75 · 89,25 redondeados a 2,5
  // Lo hecho antes de fijar el TM no cuenta.
  assert.equal(plan({ ...lift, tmSince: Date.UTC(2030, 0, 1) }, [], doneTimes(3), 'kg')?.auto?.kind, 'wave')
  assert.deepEqual(plan({ ...lift, tmSince: Date.UTC(2030, 0, 1) }, [], doneTimes(3), 'kg')?.auto, { kind: 'wave', week: 1, tm: 100 })
  assert.equal(plan({ ...lift, trainingMax: undefined }, [], [], 'kg'), undefined)
})

test('5/3/1: los básicos y accesorios existen en el catálogo y el TM es el 90 %', () => {
  const ids = new Set((JSON.parse(readFileSync('public/exercises_es.json', 'utf8')) as { exercises: { id: string }[] }).exercises.map((e) => e.id))
  for (const l of LIFTS_531) {
    assert.ok(ids.has(l.id), l.id)
    for (const [id] of l.accessories) assert.ok(ids.has(id), id)
  }
  assert.equal(trainingMaxFrom(140, 'kg'), 125) // 126 → 125
})

test('progresión con RPE: al límite no se sube; sobrado, se sube antes', () => {
  const dbl = { ...base, progression: 'double' as const }
  const hard = plan(dbl, [set(80, 12, { rpe: 10 }), set(80, 12, { rpe: 9.5 }), set(80, 12, { rpe: 9 })], [], 'kg')
  assert.deepEqual(hard?.auto, { kind: 'hold', mode: 'double', reason: 'rpe' })
  assert.deepEqual(shape(hard), ['80x12', '80x12', '80x12'])
  const easy = plan(dbl, [set(80, 11, { rpe: 7 }), set(80, 11, { rpe: 7 }), set(80, 12, { rpe: 6 })], [], 'kg')
  assert.equal(easy?.auto?.kind, 'up')
  // Sin RPE apuntado: en las primeras sesiones ya sube (a una repetición del máximo); con más historial, como siempre.
  assert.equal(plan(dbl, [set(80, 11), set(80, 11), set(80, 12)], [], 'kg')?.auto?.kind, 'up')
  const old = [8, 9, 10, 10, 11].map((r, d) => session(d, [exercise(base.exerciseId, [set(80, r), set(80, r), set(80, r)], { muscle: base.muscle })]))
  assert.equal(plan(dbl, [set(80, 11), set(80, 11), set(80, 12)], old, 'kg')?.auto?.kind, 'hold')
})

test('aislamiento con polea o máquina: el paso de Ajustes (como los botones), sin doblarlo en pierna', () => {
  const pushdown = { exerciseId: 'Triceps_Pushdown', muscle: 'triceps', sets: 3, repsMin: 12, repsMax: 15, progression: 'double' as const }
  const up = plan(pushdown, [set(20, 15), set(20, 15), set(20, 15)], [], 'kg')
  assert.deepEqual(up?.auto, { kind: 'up', from: 20, to: 22.5, mode: 'double' })
  // Una extensión de cuádriceps es aislamiento: +2,5, no los 5 de una sentadilla.
  assert.equal(progressionStep('quads', 'kg', 'Leg_Extensions', 60), 2.5)
  assert.equal(progressionStep('quads', 'kg', 'Barbell_Squat', 100), 5)
})

test('doble: tras 3 sesiones sin mejorar con el mismo peso, un 10 % menos desde el mínimo; si mejora, se mantiene', () => {
  const press = { exerciseId: 'press', muscle: 'pectorals', sets: 3, repsMin: 8, repsMax: 12, progression: 'double' as const }
  const at = (day: number, reps: number[]) => session(day, [exercise('press', reps.map((r) => set(60, r)), { muscle: 'pectorals' })])
  // 28, 28, 27, 28 repeticiones: ninguna de las 3 últimas supera la anterior → baja a 55 kg (un 10 % menos, redondeado al juego de discos) y vuelve a 8.
  const stalled = [at(0, [10, 9, 9]), at(3, [10, 9, 9]), at(6, [10, 9, 8]), at(9, [10, 9, 9])]
  const down = plan(press, [set(60, 10), set(60, 9), set(60, 9)], stalled, 'kg')
  assert.deepEqual(down?.auto, { kind: 'down', from: 60, to: 55, mode: 'double' })
  assert.ok(down?.sets.every((x) => x.reps === 8))
  // Mejorando (8 → 9 → 10 por serie): se mantiene, no baja.
  const improving = [at(0, [8, 8, 8]), at(3, [9, 8, 8]), at(6, [9, 9, 8]), at(9, [10, 9, 9])]
  assert.equal(plan(press, [set(60, 10), set(60, 9), set(60, 9)], improving, 'kg')?.auto?.kind, 'hold')
  // Con solo 3 sesiones con ese peso, aún no.
  assert.equal(plan(press, [set(60, 10), set(60, 9), set(60, 9)], stalled.slice(1), 'kg')?.auto?.kind, 'hold')
})

test('doble progresión con escalón grande: quien está en el máximo del rango espera para subir, no «se estanca»', () => {
  // Polea de 5 kg (5 → 7,5 es +50 %): hace falta máximo + 2 para subir. 3×15 cuatro sesiones seguidas no baja a 2,5 kg.
  const cable = { exerciseId: 'Triceps_Pushdown', muscle: 'triceps', sets: 3, repsMin: 10, repsMax: 15, progression: 'double' as const }
  const at = (day: number) => session(day, [exercise('Triceps_Pushdown', [set(5, 15), set(5, 15), set(5, 15)], { muscle: 'triceps' })])
  const p = plan(cable, [set(5, 15), set(5, 15), set(5, 15)], [at(0), at(3), at(6), at(9)], 'kg')
  assert.equal(p?.auto?.kind, 'hold')
  assert.ok(p?.sets.every((x) => x.weight === 5))
})

test('la bajada de la doble progresión siempre baja, también con pesos pequeños y mancuernas', () => {
  rememberEquipment([{ id: 'Hammer_Curls', equipment: 'dumbbell' }])
  // Curl de barra de 12,5 y de 10 kg: antes 11,25 → 12,5 y 9 → 10 (no bajaban nunca).
  assert.equal(lowerWeight('Barbell_Curl', 12.5, 'kg'), 10)
  assert.equal(lowerWeight('Barbell_Curl', 10, 'kg'), 7.5)
  assert.equal(lowerWeight('Barbell_Curl', 20, 'kg'), 17.5)
  // Press y sentadilla: un 10 % al paso de la barra, y como mínimo un escalón.
  assert.equal(lowerWeight('Barbell_Bench_Press_-_Medium_Grip', 60, 'kg'), 55)
  assert.equal(lowerWeight('Barbell_Bench_Press_-_Medium_Grip', 20, 'kg'), 17.5)
  assert.equal(lowerWeight('Barbell_Bench_Press_-_Medium_Grip', 5, 'kg'), 2.5)
  // Mancuernas de 2 en 2 kg: 24 → 22 (no 22,5, que no existe).
  assert.equal(lowerWeight('Hammer_Curls', 24, 'kg'), 22)
  // Mancuernas de 2,5 en 2,5 (las que ya usaste lo dicen): 20 → 17,5 y 30 → 27,5, no 18 ni 28.
  assert.equal(lowerWeight('Hammer_Curls', 20, 'kg', [12.5, 15, 20]), 17.5)
  assert.equal(lowerWeight('Hammer_Curls', 30, 'kg', [12.5, 30]), 27.5)
  assert.equal(lowerWeight('Hammer_Curls', 20, 'kg', [12, 14, 20]), 18)
  // Por debajo de 10 kg, de 1 en 1.
  assert.equal(lowerWeight('Hammer_Curls', 8, 'kg'), 7)
})

test('bajar en aislamiento: barra, polea y máquina con el paso de Ajustes (el mismo al subir y al bajar)', () => {
  assert.equal(lowerWeight('Triceps_Pushdown', 40, 'kg'), 35)
  assert.equal(lowerWeight('Triceps_Pushdown', 10, 'kg'), 7.5)
  assert.equal(lowerWeight('Barbell_Curl', 12.5, 'kg'), 10)
})

test('lineal: la bajada también baja con pesos pequeños y no muestra «−0 kg»', () => {
  const curl = { exerciseId: 'Barbell_Curl', muscle: 'biceps', sets: 3, repsMin: 8, repsMax: 8, progression: 'linear' as const }
  const fail = (day: number, w: number) => session(day, [exercise('Barbell_Curl', [set(w, 8), set(w, 6), set(w, 5)], { muscle: 'biceps' })])
  for (const [w, to] of [[5, 2.5], [12.5, 10], [20, 17.5]]) {
    const p = plan(curl, [set(w, 8), set(w, 6), set(w, 5)], [fail(0, w), fail(3, w), fail(6, w)], 'kg')
    assert.deepEqual(p?.auto, { kind: 'down', from: w, to, mode: 'linear' }, String(w))
  }
})

test('doble: una sesión cortada no cuenta como estancamiento, y con RPE bajo se mantiene', () => {
  const press = { exerciseId: 'press', muscle: 'pectorals', sets: 3, repsMin: 8, repsMax: 12, progression: 'double' as const }
  const at = (day: number, reps: number[], rpe?: number) => session(day, [exercise('press', reps.map((r) => ({ ...set(60, r), ...(rpe ? { rpe } : {}) })), { muscle: 'pectorals' })])
  // Tres sesiones buenas iguales y una abandonada con 1 serie: solo hay 3 completas, no 4 → no baja.
  const cut = [at(0, [10, 9, 9]), at(3, [10, 9, 9]), at(6, [9]), at(9, [10, 9, 9])]
  assert.equal(plan(press, [set(60, 10), set(60, 9), set(60, 9)], cut, 'kg')?.auto?.kind, 'hold')
  // Estancado pero con RPE 6 (4 repeticiones en reserva): sobra fuerza, no baja el peso y sube.
  const easy = [at(0, [10, 9, 9], 6), at(3, [10, 9, 9], 6), at(6, [10, 9, 8], 6), at(9, [10, 9, 9], 6)]
  assert.equal(plan(press, [{ ...set(60, 10), rpe: 6 }, { ...set(60, 9), rpe: 6 }, { ...set(60, 9), rpe: 6 }], easy, 'kg')?.auto?.kind, 'up')
})

test('lineal: tras 3 sesiones sin completar, un 10 % menos', () => {
  const squat = { exerciseId: 'squat', muscle: 'quads', sets: 3, repsMin: 5, repsMax: 5, progression: 'linear' as const }
  const fail = (day: number) => session(day, [exercise('squat', [set(100, 5), set(100, 4), set(100, 3)], { muscle: 'quads' })])
  const history = [fail(0), fail(3), fail(6)]
  const p = plan(squat, [set(100, 5), set(100, 4), set(100, 3)], history, 'kg')
  assert.deepEqual(p?.auto, { kind: 'down', from: 100, to: 90, mode: 'linear' })
  // Con solo dos fallos, se repite.
  assert.equal(plan(squat, [set(100, 5), set(100, 4), set(100, 3)], history.slice(1), 'kg')?.auto?.kind, 'hold')
})

test('5/3/1: si un AMRAP no llega al mínimo, el TM baja un 10 % en el ciclo siguiente', () => {
  const lift = { exerciseId: 'squat', muscle: 'quads', sets: 3, repsMin: 5, repsMax: 5, progression: 'wave531' as const, trainingMax: 100, tmSince: 0 }
  const week = (day: number, amrapReps: number) => session(day, [exercise('squat', [set(70, 5), set(80, 5), set(90, amrapReps, { kind: 'amrap' })])])
  const cycle = (third: number) => [week(0, 8), week(7, 5), week(14, third), session(21, [exercise('squat', [set(40, 5)])])]
  assert.deepEqual(plan(lift, [], cycle(0), 'kg')?.auto, { kind: 'wave', week: 1, tm: 90, reset: true })
  assert.deepEqual(plan(lift, [], cycle(3), 'kg')?.auto, { kind: 'wave', week: 1, tm: 105, up: 5 })
})

test('pierna con mancuerna o a una pierna sube como el tren superior', () => {
  assert.equal(progressionStep('quads', 'kg', 'Barbell_Squat', 100), 5)
  // Con mancuerna o kettlebell, al siguiente peso que existe (no el doble): zancadas 20 → 22, goblet 16 → 20.
  assert.equal(harder(20, { exerciseId: 'Dumbbell_Lunges', equipment: 'dumbbell', muscle: 'quads', unit: 'kg' }), 22)
  assert.equal(harder(16, { exerciseId: 'Goblet_Squat', equipment: 'kettlebell', muscle: 'quads', unit: 'kg' }), 20)
  // A una pierna con barra (búlgara), sin doblar: +2,5.
  assert.equal(progressionStep('quads', 'kg', 'Barbell_Lunge', 60), 2.5)
})

test('porcentaje: usa el 1RM de los últimos 90 días desde hoy; tras una pausa, el de antes −10 %', () => {
  const lift = { exerciseId: 'bench', muscle: 'pectorals', sets: 3, repsMin: 5, repsMax: 5, progression: 'percent' as const, percent: 0.8 }
  const old = session(0, [exercise('bench', [set(100, 1)])])
  const recent = session(365, [exercise('bench', [set(80, 1)])])
  const today = recent.start + 86400000
  assert.equal(plan(lift, [], [old, recent], 'kg', today)?.sets[0].weight, 65) // 80 × 0,8 = 64 → 65
  // Volviendo de una pausa larga: lo de los 90 días antes de parar (80, no el récord de 100 de hace un año) −10 %.
  assert.equal(plan(lift, [], [old, recent], 'kg', recent.start + 200 * 86400000)?.sets[0].weight, 57.5) // 80 × 0,9 × 0,8 = 57,6
  assert.equal(plan(lift, [], [old], 'kg', today)?.sets[0].weight, 72.5) // 100 × 0,9 × 0,8 = 72
})

test('sin peso: al llegar al máximo en todas, una repetición más; pasado el tope, variante más difícil', () => {
  const push = { exerciseId: 'Pushups', muscle: 'pectorals', sets: 3, repsMin: 8, repsMax: 12, progression: 'double' as const }
  // Aún no llega al máximo en todas: se rellena como siempre.
  assert.equal(plan(push, [set(0, 12), set(0, 12), set(0, 10)], [], 'kg'), undefined)
  const up = plan(push, [set(0, 12), set(0, 13), set(0, 12)], [], 'kg')
  assert.deepEqual(shape(up), ['0x13', '0x13', '0x13'])
  assert.deepEqual(up?.auto, { kind: 'reps', from: 12, to: 13 })
  // En «Manual» (sin progresión) no se toca nada aunque se apunten 0 kg.
  assert.equal(plan({ ...push, progression: undefined }, [set(0, 12), set(0, 12), set(0, 12)], [], 'kg'), undefined)
  const top = plan(push, [set(0, 17), set(0, 17), set(0, 18)], [], 'kg')
  assert.deepEqual(top?.auto, { kind: 'reps', from: 17, to: 17, harder: true })
  // Ya por encima del tope: nunca menos de lo que haces.
  assert.deepEqual(shape(plan(push, [set(0, 20), set(0, 20), set(0, 20)], [], 'kg')), ['0x20', '0x20', '0x20'])
})

test('5/3/1: dos sesiones en la misma semana cuentan como una semana del ciclo', () => {
  const lift = { exerciseId: 'squat', muscle: 'quads', sets: 3, repsMin: 5, repsMax: 5, progression: 'wave531' as const, trainingMax: 100, tmSince: 0 }
  const a = session(0, [exercise('squat', [set(70, 5)])])
  const b = { ...session(0, [exercise('squat', [set(70, 5)])]), start: a.start + 3600000 }
  // Más tarde, otra semana: toca la semana 2 del ciclo (no la 3).
  assert.equal(plan(lift, [], [a, b], 'kg', a.start + 30 * 86400000)?.auto?.kind === 'wave' && (plan(lift, [], [a, b], 'kg', a.start + 30 * 86400000)?.auto as { week: number }).week, 2)
  // La misma semana: se repite la semana 1.
  assert.equal((plan(lift, [], [a], 'kg', a.start + 7200000)?.auto as { week: number }).week, 1)
})

test('mancuernas y kettlebells: suben al siguiente peso que existe, por material y no por el nombre', () => {
  rememberEquipment([{ id: 'Hammer_Curls', equipment: 'dumbbell' }, { id: 'Goblet_Squat', equipment: 'kettlebell' }, { id: 'Incline_Dumbbell_Press', equipment: 'dumbbell' }])
  // El martillo es de aislamiento: antes 24 → 25 (5 %); la goblet, de pierna: antes 24 → 26,5 (ahora 28).
  assert.equal(progressionStep('biceps', 'kg', 'Hammer_Curls', 24), 2)
  assert.equal(progressionStep('quads', 'kg', 'Goblet_Squat', 24), 4, 'desde 16, de 4 en 4: 24 → 28')
  assert.equal(progressionStep('quads', 'kg', 'Goblet_Squat', 18), 2, '18 → 20')
  assert.equal(progressionStep('quads', 'kg', 'Goblet_Squat', 12), 2)
  assert.equal(progressionStep('quads', 'kg', 'Goblet_Squat', 15), 1)
  // Hasta 10 kg, de 1 en 1; las series de 2 y de 2,5 desde ahí.
  assert.equal(progressionStep('biceps', 'kg', 'Hammer_Curls', 8), 1)
  assert.equal(progressionStep('pectorals', 'kg', 'Incline_Dumbbell_Press', 22), 2)
  assert.equal(progressionStep('pectorals', 'kg', 'Incline_Dumbbell_Press', 22.5), 2.5)
  // 10, 20, 30 están en las dos series: decide lo que ya se ha usado.
  assert.equal(progressionStep('pectorals', 'kg', 'Incline_Dumbbell_Press', 20), 2)
  assert.equal(progressionStep('pectorals', 'kg', 'Incline_Dumbbell_Press', 20, [15, 17.5, 20]), 2.5)
  assert.equal(progressionStep('pectorals', 'kg', 'Incline_Dumbbell_Press', 20, [16, 18, 20]), 2)
  // En libras, de 5 en 5 a la siguiente que existe (25 → 30, 27 → 30).
  assert.ok(Math.abs(fromKg(progressionStep('pectorals', 'lb', 'Incline_Dumbbell_Press', toKg(25, 'lb')), 'lb') - 5) < 1e-6)
  assert.ok(Math.abs(fromKg(progressionStep('pectorals', 'lb', 'Incline_Dumbbell_Press', toKg(27, 'lb')), 'lb') - 3) < 1e-6)
})


test('mancuernas: el calentamiento va a pesos que existen y no cambia la serie de la subida', () => {
  rememberEquipment([{ id: 'Incline_Dumbbell_Press', equipment: 'dumbbell' }])
  // Con 20 kg de trabajo, el calentamiento era 10 y 15 (redondeo a 2,5): 15 no existe en un juego de 2 en 2.
  const ramp = warmupSets(20, 'kg', undefined, false, 'Incline_Dumbbell_Press').map((w) => w.weight)
  assert.ok(ramp.every((w) => w < 10 || w % 2 === 0), ramp.join(', '))
  // Y aunque el historial tenga un calentamiento de 15 (de antes), la subida de 20 sigue la serie de 2 en 2.
  const sessions = [16, 18, 20].map((w, i) => session(i * 4, [exercise('Incline_Dumbbell_Press', [{ ...set(15, 4), warmup: true }, set(w, 12), set(w, 12), set(w, 12)], { muscle: 'pectorals' })]))
  const p = plan({ exerciseId: 'Incline_Dumbbell_Press', muscle: 'pectorals', sets: 3, repsMin: 8, repsMax: 12, progression: 'double' }, sessions[2].exercises[0].sets.filter((s) => !s.warmup), sessions, 'kg', sessions[2].start + 3 * 86400000)
  assert.equal(p?.sets[0].weight, 22)
})

test('mancuernas: el calentamiento usa tu juego (el de 2,5 si ya lo has usado)', () => {
  rememberEquipment([{ id: 'Incline_Dumbbell_Press', equipment: 'dumbbell' }])
  const ramp = warmupSets(20, 'kg', undefined, false, 'Incline_Dumbbell_Press', [15, 17.5, 20]).map((w) => w.weight)
  assert.ok(ramp.every((w) => w < 10 || w % 2.5 === 0), ramp.join(', '))
})

test('lineal: las sesiones cortadas (menos series, todas al objetivo) no cuentan como fallos', () => {
  const squat = { exerciseId: 'squat', muscle: 'quads', sets: 3, repsMin: 5, repsMax: 5, progression: 'linear' as const }
  const cut = (day: number) => session(day, [exercise('squat', [set(100, 5)], { muscle: 'quads' })])
  const history = [cut(0), cut(3), cut(6)]
  assert.equal(plan(squat, [set(100, 5)], history, 'kg')?.auto?.kind, 'hold')
})

test('asistidas: con todas las repeticiones, un escalón menos de ayuda; si no, se copia lo de siempre', () => {
  const pull = { exerciseId: 'Assisted_Pull-Up', muscle: 'lats', sets: 3, repsMin: 6, repsMax: 10, progression: 'double' as const }
  const done = [set(40, 10), set(40, 10), set(40, 10)]
  const p = planAssisted(pull, done, 'kg')!
  assert.deepEqual(shape(p), ['37.5x6', '37.5x6', '37.5x6'])
  assert.deepEqual(p.auto, { kind: 'up', from: 40, to: 37.5, mode: 'double', assist: true })
  // Sin completar, sin progresión automática o con sesión cortada: nada (el entreno copia la última vez).
  assert.equal(planAssisted(pull, [set(40, 10), set(40, 9), set(40, 10)], 'kg'), undefined)
  assert.equal(planAssisted({ ...pull, progression: undefined }, done, 'kg'), undefined)
  assert.equal(planAssisted(pull, [set(40, 10)], 'kg'), undefined)
  // Con 2,5 kg de ayuda, la siguiente es sin ayuda (0): el peso corporal solo.
  assert.equal(planAssisted(pull, [set(2.5, 10), set(2.5, 10), set(2.5, 10)], 'kg')?.sets[0].weight, 0)
})

test('doble con un escalón grande (polea ligera, +25 %): antes de subir, 2 repeticiones más que el máximo', () => {
  rememberEquipment([{ id: 'Triceps_Pushdown', equipment: 'cable' }])
  const pushdown = { exerciseId: 'Triceps_Pushdown', muscle: 'triceps', sets: 3, repsMin: 10, repsMax: 15, progression: 'double' as const }
  const hold = plan(pushdown, [set(10, 15), set(10, 15), set(10, 15)], [], 'kg')
  assert.deepEqual(hold?.auto, { kind: 'hold', mode: 'double', reps: 17 })
  const up = plan(pushdown, [set(10, 17), set(10, 17), set(10, 17)], [], 'kg')
  assert.deepEqual(up?.auto, { kind: 'up', from: 10, to: 12.5, mode: 'double' })
  // Con 40 kg el escalón es pequeño (+6 %): el máximo del rango de siempre.
  assert.equal(plan(pushdown, [set(40, 15), set(40, 15), set(40, 15)], [], 'kg')?.auto?.kind, 'up')
})

test('calentamiento: un peso que no es número no da series', () => {
  assert.deepEqual(warmupSets(NaN, 'kg'), [])
  assert.deepEqual(warmupSets(-5, 'kg'), [])
})

test('5/3/1: un AMRAP que no se hizo cuenta como fallo, aunque la serie pesada anterior llegara al mínimo', () => {
  const lift = { exerciseId: 'squat', muscle: 'quads', sets: 3, repsMin: 5, repsMax: 5, progression: 'wave531' as const, trainingMax: 100, tmSince: 0 }
  const week = (day: number, amrap: ReturnType<typeof set>) => session(day, [exercise('squat', [set(70, 5), set(80, 5), amrap])])
  const done = (reps: number) => set(90, reps, { kind: 'amrap' })
  const skipped = set(90, 0, { kind: 'amrap', done: false })
  const cycle = [week(0, done(8)), week(7, done(5)), week(14, skipped), session(21, [exercise('squat', [set(40, 5)])])]
  assert.deepEqual(plan(lift, [], cycle, 'kg')?.auto, { kind: 'wave', week: 1, tm: 90, reset: true })
})

test('tras 3 semanas sin el ejercicio no se sube aunque se llegara al tope: mismo peso', () => {
  const ex = { exerciseId: 'press', muscle: 'chest', sets: 3, repsMin: 8, repsMax: 12, rest: 90, progression: 'double' as const }
  const sets = [set(80, 12), set(80, 12), set(80, 12)]
  const old = session(-30, [exercise('press', sets)])
  const now = old.start + 22 * 86400000
  assert.equal(plan(ex as never, sets, [old], 'kg', now)?.auto?.kind, 'hold')
  // Con la última vez hace una semana sí sube.
  assert.equal(plan(ex as never, sets, [old], 'kg', old.start + 7 * 86400000)?.auto?.kind, 'up')
})

test('parón: en lineal vuelve a las repeticiones fijas y lo marca como parón; con 20 días sí sube', () => {
  const ex = { exerciseId: 'squat', muscle: 'quads', sets: 3, repsMin: 5, repsMax: 8, rest: 120, progression: 'linear' as const }
  const sets = [set(100, 8), set(100, 8), set(100, 8)]
  const old = session(0, [exercise('squat', sets, { muscle: 'quads' })])
  const p = plan(ex as never, sets, [old], 'kg', old.start + 30 * 86400000)
  assert.deepEqual(p?.sets.map((s) => s.reps), [8, 8, 8])
  assert.deepEqual(p?.auto, { kind: 'hold', mode: 'linear', reason: 'break' })
  assert.equal(plan(ex as never, sets, [old], 'kg', old.start + 21 * 86400000 - 1)?.auto?.kind, 'up')
})

test('parón de 6 semanas o más: un 10 % menos, no solo mantener', () => {
  const ex = { exerciseId: 'press', muscle: 'chest', sets: 3, repsMin: 8, repsMax: 12, rest: 90, progression: 'double' as const }
  const sets = [set(80, 12), set(80, 12), set(80, 12)]
  const old = session(0, [exercise('press', sets)])
  const p = plan(ex as never, sets, [old], 'kg', old.start + 45 * 86400000)
  assert.equal(p?.auto?.kind, 'down')
  assert.ok(p?.auto?.kind === 'down' && p.auto.reason === 'break' && p.auto.to < 80)
  // A las 5 semanas, solo mantiene.
  assert.equal(plan(ex as never, sets, [old], 'kg', old.start + 35 * 86400000)?.auto?.kind, 'hold')
})
