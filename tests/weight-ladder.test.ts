import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fromKg, toKg, type Unit } from '../src/lib/format'
import { easier, exerciseUnit, harder, rememberEquipment, roundTo } from '../src/lib/weightLadder'

// Las preguntas de antes («cuánto se sube», «a cuánto se baja»), hechas a la escalera de pesos.
const progressionStep = (muscle: string, unit: Unit, exerciseId = '', weight = 0, used: number[] = []) => harder(weight, { exerciseId, muscle, unit, used }) - weight
const lowerWeight = (exerciseId: string, weight: number, unit: Unit, used: number[] = [], factor = 0.9) => easier(weight, { exerciseId, unit, used }, 1 - factor)
const raiseAssist = (w: number, unit: Unit) => easier(w, { exerciseId: 'Assisted', unit, assisted: true })

// Barrido: todo peso que la app propone, al subir o al bajar, existe en el material y es distinto del de partida.
const EQUIPMENT = [
  { id: 'Hammer_Curls', equipment: 'dumbbell' }, { id: 'Goblet_Squat', equipment: 'kettlebell' },
  { id: 'Barbell_Curl', equipment: 'barbell' }, { id: 'Triceps_Pushdown', equipment: 'cable' },
  { id: 'Barbell_Bench_Press_-_Medium_Grip', equipment: 'barbell' },
]
const use = () => rememberEquipment(EQUIPMENT) // el material es global: otros tests lo cambian
const close = (a: number, b: number) => Math.abs(a - b) < 1e-6
const multiple = (v: number, step: number) => close(Math.round(v / step) * step, v)

const KG = [5, 7.5, 10, 12, 12.5, 14, 15, 17.5, 20, 22.5, 24, 25, 27.5, 30, 40, 60, 100]
const LB = [10, 15, 20, 25, 30, 35, 45, 50, 60, 100, 135, 225]

const dumbbellKg = (v: number) => (v <= 10 ? multiple(v, 1) || multiple(v, 2.5) : multiple(v, 2) || multiple(v, 2.5))

test('mancuernas en kg: subir y bajar caen en pesos que existen', () => {
  use()
  for (const w of KG) {
    const up = w + progressionStep('biceps', 'kg', 'Hammer_Curls', w)
    const down = lowerWeight('Hammer_Curls', w, 'kg')
    assert.ok(up > w && dumbbellKg(up), `${w} sube a ${up}`)
    assert.ok(down < w && dumbbellKg(down), `${w} baja a ${down}`)
  }
})

test('mancuernas en lb: de 5 en 5, arriba y abajo', () => {
  use()
  for (const lb of LB) {
    const w = toKg(lb, 'lb')
    const up = fromKg(w + progressionStep('biceps', 'lb', 'Hammer_Curls', w), 'lb')
    const down = fromKg(lowerWeight('Hammer_Curls', w, 'lb'), 'lb')
    assert.ok(up > lb && multiple(up, 5), `${lb} lb sube a ${up}`)
    assert.ok(down < lb && multiple(down, 5), `${lb} lb baja a ${down}`)
  }
})

test('barra: subir y bajar a saltos de 2,5 kg / 5 lb, también en aislamiento (curl)', () => {
  use()
  for (const id of ['Barbell_Curl', 'Barbell_Bench_Press_-_Medium_Grip']) {
    for (const w of KG.filter((x) => x >= (id === 'Barbell_Curl' ? 10 : 22) && multiple(x, 2.5))) {
      const up = w + progressionStep(id === 'Barbell_Curl' ? 'biceps' : 'pectorals', 'kg', id, w)
      const down = lowerWeight(id, w, 'kg')
      assert.ok(up > w && multiple(up, 2.5), `${id} ${w} sube a ${up}`)
      assert.ok(down < w && multiple(down, 2.5), `${id} ${w} baja a ${down}`)
    }
    for (const lb of LB.filter((x) => x >= (id === 'Barbell_Curl' ? 25 : 50))) {
      const w = toKg(lb, 'lb')
      const up = fromKg(w + progressionStep(id === 'Barbell_Curl' ? 'biceps' : 'pectorals', 'lb', id, w), 'lb')
      const down = fromKg(lowerWeight(id, w, 'lb'), 'lb')
      assert.ok(up > lb && multiple(up, 5), `${id} ${lb} lb sube a ${up}`)
      assert.ok(down < lb && multiple(down, 5), `${id} ${lb} lb baja a ${down}`)
    }
  }
})

test('polea y máquina: suben y bajan por el paso de Ajustes (2,5 kg / 5 lb), siempre un escalón como mínimo', () => {
  use()
  for (const [unit, list, step] of [['kg', KG.filter((x) => multiple(x, 2.5)), 2.5], ['lb', LB.filter((x) => multiple(x, 5)), 5]] as [Unit, number[], number][]) {
    for (const v of list) {
      const w = toKg(v, unit)
      const down = fromKg(lowerWeight('Triceps_Pushdown', w, unit), unit)
      const up = fromKg(w + progressionStep('triceps', unit, 'Triceps_Pushdown', w), unit)
      assert.ok(down < v && multiple(down, step), `${v} ${unit} baja a ${down}`)
      assert.ok(close(up, v + step), `${v} ${unit} sube a ${up}`)
    }
  }
})

test('asistidas: más ayuda siempre sube al menos un escalón', () => {
  use()
  for (const [unit, list] of [['kg', [2.5, 5, 10, 20, 40]], ['lb', [5, 10, 20, 40, 80]]] as [Unit, number[]][]) {
    for (const v of list) assert.ok(fromKg(raiseAssist(toKg(v, unit), unit), unit) > v, `${v} ${unit}`)
  }
})

test('kettlebell: solo pesos que hay, en kg y lb (18 → 16, 35 lb → 26)', () => {
  use()
  assert.equal(lowerWeight('Goblet_Squat', 24, 'kg'), 20)
  assert.equal(lowerWeight('Goblet_Squat', 18, 'kg'), 16)
  assert.equal(lowerWeight('Goblet_Squat', 17.5, 'kg'), 16)
  assert.equal(24 + progressionStep('quads', 'kg', 'Goblet_Squat', 24), 28)
  assert.equal(17.5 + progressionStep('quads', 'kg', 'Goblet_Squat', 17.5), 20)
  assert.ok(close(fromKg(lowerWeight('Goblet_Squat', toKg(35, 'lb'), 'lb'), 'lb'), 26))
  assert.ok(close(fromKg(toKg(35, 'lb') + progressionStep('quads', 'lb', 'Goblet_Squat', toKg(35, 'lb')), 'lb'), 44))
})

test('kettlebell en lb con una pesa guardada en kg: 16 kg es la de 35 lb, no «35,27»', () => {
  use()
  const w = 16
  assert.ok(close(fromKg(lowerWeight('Goblet_Squat', w, 'lb'), 'lb'), 26))
  assert.ok(close(fromKg(w + progressionStep('quads', 'lb', 'Goblet_Squat', w), 'lb'), 44))
})

test('barra vacía: un básico con barra no baja de 20 kg / 45 lb (el curl, sí, hay barras ligeras)', () => {
  use()
  const bench = 'Barbell_Bench_Press_-_Medium_Grip'
  assert.equal(lowerWeight(bench, 20, 'kg'), 20)
  assert.equal(lowerWeight(bench, toKg(45, 'lb'), 'lb'), toKg(45, 'lb'))
  assert.equal(lowerWeight(bench, 22.5, 'kg'), 20)
  assert.equal(lowerWeight('Barbell_Curl', 20, 'kg'), 17.5)
})

test('kettlebell más pesada que la lista: de 4 en 4 kg o de 10 en 10 lb (50,5 no existe)', () => {
  use()
  assert.equal(48 + progressionStep('quads', 'kg', 'Goblet_Squat', 48), 52)
  assert.equal(lowerWeight('Goblet_Squat', 52, 'kg'), 48)
  const w = toKg(106, 'lb')
  assert.ok(close(fromKg(w + progressionStep('quads', 'lb', 'Goblet_Squat', w), 'lb'), 116))
})

test('roundTo deja un número limpio en esa unidad y redondea el resto a discos', () => {
  assert.equal(roundTo(toKg(53, 'lb'), 'lb'), toKg(53, 'lb'))
  assert.equal(roundTo(11, 'kg'), 11)
})

test('exerciseUnit: sin ajuste propio, la unidad de la app', () => {
  assert.equal(exerciseUnit('Barbell_Squat', 'kg'), 'kg')
  assert.equal(exerciseUnit('Barbell_Squat', 'lb'), 'lb')
})

test('roundTo respeta lo apuntado con un decimal en esa unidad (88,2 lb) y redondea lo convertido (40 kg)', () => {
  assert.equal(roundTo(toKg(88.2, 'lb'), 'lb'), toKg(88.2, 'lb'))
  assert.equal(roundTo(toKg(87.5, 'lb'), 'lb'), toKg(87.5, 'lb'))
  assert.equal(roundTo(40, 'lb'), toKg(87.5, 'lb'))
})
