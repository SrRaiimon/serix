import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fromKg, increment, setWeightSteps, toKg } from '../src/lib/format'
import { availablePlates, loadBar, stepFor } from '../src/lib/plates'
import { fromFloor, warmupSets } from '../src/lib/warmup'

test('discos: reparte de mayor a menor', () => {
  assert.deepEqual(loadBar(100, 20, 'kg'), { perSide: [25, 15], total: 100, missing: 0 })
  assert.deepEqual(loadBar(60, 20, 'kg'), { perSide: [20], total: 60, missing: 0 })
  assert.deepEqual(loadBar(142.5, 20, 'kg'), { perSide: [25, 25, 10, 1.25], total: 142.5, missing: 0 })
})

test('discos: avisa de lo que no se puede cargar', () => {
  assert.deepEqual(loadBar(101, 20, 'kg'), { perSide: [25, 15], total: 100, missing: 1 })
})

test('discos: por debajo de la barra no se pone nada', () => {
  assert.deepEqual(loadBar(15, 20, 'kg'), { perSide: [], total: 20, missing: 0 })
})

test('discos: en libras', () => {
  assert.deepEqual(loadBar(toKg(225, 'lb'), 45, 'lb'), { perSide: [45, 45], total: 225, missing: 0 })
})

test('calentamiento pesado: barra sola y rampa de tres series', () => {
  assert.deepEqual(warmupSets(100, 'kg', 20), [
    { weight: 20, reps: 10 }, { weight: 50, reps: 5 }, { weight: 70, reps: 3 }, { weight: 85, reps: 1 },
  ])
})

test('peso muerto desde el suelo: la rampa empieza con discos, sin la barra sola', () => {
  assert.deepEqual(warmupSets(130, 'kg', 20, true), [{ weight: 65, reps: 5 }, { weight: 90, reps: 3 }, { weight: 110, reps: 1 }])
  assert.deepEqual(['Barbell_Deadlift', 'Sumo_Deadlift', 'Romanian_Deadlift', 'Stiff-Legged_Barbell_Deadlift', 'Rack_Pull_with_Bands', 'Barbell_Squat'].map(fromFloor), [true, true, false, false, false, false])
})

test('calentamiento: sin series casi iguales a la anterior (50 kg con barra: 20 y luego 37,5, no 25)', () => {
  assert.deepEqual(warmupSets(50, 'kg', 20), [{ weight: 20, reps: 10 }, { weight: 37.5, reps: 4 }])
})

test('calentamiento ligero: sin series repetidas con la barra', () => {
  assert.deepEqual(warmupSets(40, 'kg', 20), [{ weight: 20, reps: 10 }, { weight: 30, reps: 4 }])
})

test('calentamiento sin barra y sin peso', () => {
  assert.deepEqual(warmupSets(30, 'kg'), [{ weight: 15, reps: 8 }, { weight: 22.5, reps: 4 }])
  assert.deepEqual(warmupSets(0, 'kg', 20), [])
})

test('calentamiento en libras: de 5 en 5, el más alto sin pasar de cada porcentaje', () => {
  const sets = warmupSets(toKg(140, 'lb'), 'lb', toKg(45, 'lb')).map((s) => Math.round(fromKg(s.weight, 'lb')))
  // 70 % = 98 → 95 y 85 % = 119 → 115 (como mucho su porcentaje, por la escalera de pesos).
  assert.deepEqual(sets, [45, 70, 95, 115])
})

test('calentamiento: siempre por debajo del peso de trabajo y cada vez más pesado', () => {
  for (const unit of ['kg', 'lb'] as const) {
    for (let work = 2.5; work <= 300; work += 2.5) {
      for (const bar of [undefined, 20]) {
        const sets = warmupSets(work, unit, bar)
        sets.forEach((s, i) => {
          assert.ok(s.weight > 0 && s.weight < work, `${work} ${unit}: ${s.weight}`)
          if (i) assert.ok(s.weight > sets[i - 1].weight, `${work} ${unit}: no sube`)
        })
      }
    }
  }
})

test('discos del gimnasio: reparto y salto mínimo', () => {
  // Sin discos de 15 ni 1,25 pero con 0,5.
  const gym = availablePlates('kg', { kg: [0.5, 20, 10, 5, 2.5, 25] })
  assert.deepEqual(gym, [25, 20, 10, 5, 2.5, 0.5])
  assert.deepEqual(loadBar(100, 20, 'kg', gym).perSide, [25, 10, 5])
  assert.deepEqual(loadBar(101, 20, 'kg', gym), { perSide: [25, 10, 5, 0.5], total: 101, missing: 0 })
  assert.equal(stepFor(gym), 1)
  // Lista vacía o con valores raros: los habituales.
  assert.deepEqual(availablePlates('kg', { kg: [] }), [25, 20, 15, 10, 5, 2.5, 1.25])
  assert.deepEqual(availablePlates('lb', { lb: [7] }), [45, 35, 25, 10, 5, 2.5])
})

test('el salto mínimo cambia los redondeos de la app', () => {
  setWeightSteps({ kg: 1 })
  try {
    assert.equal(increment('kg'), 1)
    assert.deepEqual(warmupSets(30, 'kg'), [{ weight: 15, reps: 8 }, { weight: 22, reps: 4 }]) // 22,5 → 22 (como mucho el 75 %)
  } finally {
    setWeightSteps({})
  }
  assert.equal(increment('kg'), 2.5)
})

test('discos no habituales: si el reparto voraz se queda corto, se busca la combinación que llega (15 + 15, no 20 y falta)', () => {
  // Solo discos de 20 y 15: 30 por lado. El voraz pone 20 y se queda en 10 de menos.
  const l = loadBar(80, 20, 'kg', [20, 15])
  assert.deepEqual(l.perSide, [15, 15])
  assert.equal(l.missing, 0)
  // Con los habituales, el reparto de siempre.
  assert.deepEqual(loadBar(100, 20, 'kg').perSide, [25, 15])
})

test('discos que no son múltiplos de 0,25: el reparto no se pasa del objetivo', () => {
  // Con discos de 1,1 y 0,7 (cada lado hasta 11,6 kg = 8 × 1,1 + 4 × 0,7 − …): el total nunca supera el peso pedido.
  const l = loadBar(43.3, 20, 'kg', [1.1, 0.7])
  assert.ok(l.total <= 43.3 + 1e-9, `total ${l.total}`)
  // Un disco inválido (0 o negativo) se ignora en vez de romper.
  assert.deepEqual(loadBar(60, 20, 'kg', [20, 0, -5]).perSide, [20])
})

test('loadBar con un peso que no es un número no falla y no pone discos', () => {
  for (const bad of [NaN, Infinity, -Infinity]) assert.deepEqual(loadBar(bad, 20, 'kg').perSide, [])
  assert.deepEqual(loadBar(100, NaN, 'kg').perSide, [])
})
