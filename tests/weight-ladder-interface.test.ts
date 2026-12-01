import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fromKg, toKg, type Unit } from '../src/lib/format'
import { atMost, easier, harder, stepDown, stepUp, type LoadInfo } from '../src/lib/weightLadder'

// La escalera de pesos por su interfaz: «más duro» y «más fácil», con el material dicho en cada pregunta (sin lista global).
const close = (a: number, b: number) => Math.abs(a - b) < 1e-6
const onGrid = (v: number, step: number) => close(Math.round(v / step) * step, v)
const KB: Record<Unit, number[]> = { kg: [2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 36, 40, 48], lb: [9, 13, 18, 26, 35, 44, 53, 62, 70, 80, 90, 106] }

/** ¿Existe este peso (en la unidad del usuario) para ese material? */
function exists(v: number, equipment: string, unit: Unit): boolean {
  if (v === 0) return true
  if (equipment === 'dumbbell') return unit === 'lb' ? onGrid(v, 5) : v <= 10 ? onGrid(v, 1) || onGrid(v, 2.5) : onGrid(v, 2) || onGrid(v, 2.5)
  if (equipment === 'kettlebell') return KB[unit].some((k) => close(k, v)) || v > KB[unit][KB[unit].length - 1]
  return onGrid(v, unit === 'kg' ? 2.5 : 5)
}

const CASES: { equipment: string; exerciseId: string; muscle: string }[] = [
  { equipment: 'dumbbell', exerciseId: 'Hammer_Curls', muscle: 'biceps' },
  { equipment: 'kettlebell', exerciseId: 'Goblet_Squat', muscle: 'quads' },
  { equipment: 'barbell', exerciseId: 'Barbell_Bench_Press_-_Medium_Grip', muscle: 'pectorals' },
  { equipment: 'barbell', exerciseId: 'Barbell_Curl', muscle: 'biceps' },
  { equipment: 'cable', exerciseId: 'Triceps_Pushdown', muscle: 'triceps' },
  { equipment: 'machine', exerciseId: 'Leg_Extensions', muscle: 'quads' },
  { equipment: 'body only', exerciseId: 'Pullups', muscle: 'lats' },
]
const START: Record<Unit, number[]> = { kg: [2.5, 5, 8, 10, 12, 12.5, 16, 20, 24, 25, 30, 40, 60, 100], lb: [5, 10, 15, 25, 35, 45, 50, 100, 135, 225] }

test('escalera: «más duro» y «más fácil» caen en pesos que existen, para cada material, en kg y en lb', () => {
  for (const unit of ['kg', 'lb'] as Unit[]) {
    for (const c of CASES) {
      for (const v of START[unit].filter((x) => exists(x, c.equipment, unit))) {
        const x: LoadInfo = { ...c, unit }
        const w = toKg(v, unit)
        const up = fromKg(harder(w, x), unit)
        const down = fromKg(easier(w, x), unit)
        assert.ok(up > v && exists(up, c.equipment, unit), `${c.exerciseId} ${v} ${unit}: más duro ${up}`)
        assert.ok(down <= v && exists(down, c.equipment, unit), `${c.exerciseId} ${v} ${unit}: más fácil ${down}`)
      }
    }
  }
})

test('escalera: un básico con barra no baja de tu barra de Ajustes; el curl con barra, sí', () => {
  const bench = { exerciseId: 'Barbell_Bench_Press_-_Medium_Grip', equipment: 'barbell', muscle: 'pectorals', unit: 'kg' as Unit }
  assert.equal(easier(20, bench), 20)
  assert.equal(easier(22.5, bench), 20)
  assert.equal(easier(20, { ...bench, barKg: 15 }), 17.5)
  assert.equal(easier(15, { ...bench, barKg: 15 }), 15)
  assert.equal(easier(20, { exerciseId: 'Barbell_Curl', equipment: 'barbell', muscle: 'biceps', unit: 'kg' }), 17.5)
})

test('escalera: en una asistida «más fácil» es más ayuda y «más duro» es menos, hasta 0', () => {
  for (const unit of ['kg', 'lb'] as Unit[]) {
    for (const v of unit === 'kg' ? [2.5, 5, 10, 20, 40] : [5, 10, 20, 40, 80]) {
      const x: LoadInfo = { exerciseId: 'Assisted_Pull-Up', equipment: 'machine', unit, assisted: true }
      const w = toKg(v, unit)
      assert.ok(fromKg(easier(w, x), unit) > v, `${v} ${unit}: más fácil = más ayuda`)
      const h = fromKg(harder(w, x), unit)
      assert.ok(h < v && h >= 0, `${v} ${unit}: más duro = menos ayuda (${h})`)
    }
  }
  assert.equal(harder(2.5, { exerciseId: 'Assisted_Pull-Up', unit: 'kg', assisted: true }), 0)
})

test('escalera: un lastre pequeño no pasa a 0 al hacerlo más fácil (se queda igual)', () => {
  assert.equal(easier(2.5, { exerciseId: 'Pullups', equipment: 'body only', muscle: 'lats', unit: 'kg' }), 2.5)
})

test('nadie redondea pesos por su cuenta: el paso solo se usa en la escalera', () => {
  const ALLOWED = new Set(['src/lib/weightLadder.ts', 'src/lib/format.ts'])
  const files: string[] = []
  const walk = (dir: string) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f)
      if (statSync(p).isDirectory()) walk(p)
      else if (/\.(ts|tsx)$/.test(f)) files.push(p)
    }
  }
  walk('src')
  const offenders = files.filter((f) => !ALLOWED.has(f) && /\bincrement\(/.test(readFileSync(f, 'utf8')))
  assert.deepEqual(offenders, [], `redondean con el paso fuera de la escalera: ${offenders.join(', ')}`)
})

test('botones − y +: al peso que existe justo al lado; desde uno escrito a mano, al real más cercano por ese lado', () => {
  const db: LoadInfo = { exerciseId: 'Hammer_Curls', equipment: 'dumbbell', muscle: 'biceps', unit: 'kg' }
  assert.equal(stepUp(22, db), 24)
  assert.equal(stepDown(22, db), 20)
  assert.equal(stepUp(23, db), 24) // escrito a mano: no 25,5
  assert.equal(stepDown(23, db), 22)
  assert.equal(stepUp(22.5, db), 25) // 22,5 es de la serie de 2,5
  assert.equal(stepUp(8, db), 9)
  assert.equal(stepDown(1, db), 0)
  const kb: LoadInfo = { exerciseId: 'Goblet_Squat', equipment: 'kettlebell', muscle: 'quads', unit: 'kg' }
  assert.equal(stepUp(16, kb), 20)
  assert.equal(stepDown(18, kb), 16)
  assert.equal(stepUp(48, kb), 52)
  const lbDb: LoadInfo = { ...db, unit: 'lb' }
  assert.ok(close(fromKg(stepUp(toKg(27, 'lb'), lbDb), 'lb'), 30))
  const bench: LoadInfo = { exerciseId: 'Barbell_Bench_Press_-_Medium_Grip', equipment: 'barbell', muscle: 'pectorals', unit: 'kg' }
  assert.equal(stepUp(60, bench), 62.5)
  assert.equal(stepDown(21, bench), 20) // no por debajo de la barra
  assert.equal(stepDown(61, bench), 60)
  // En una asistida, «+» también es un número mayor (más ayuda), a pasos de Ajustes.
  const assisted: LoadInfo = { exerciseId: 'Assisted_Pull-Up', unit: 'kg', assisted: true }
  assert.equal(stepUp(25, assisted), 27.5)
  assert.equal(stepDown(25, assisted), 22.5)
})

test('calentamiento: cada serie, el peso que existe más alto sin pasar de su porcentaje', () => {
  const db: LoadInfo = { exerciseId: 'Hammer_Curls', equipment: 'dumbbell', muscle: 'biceps', unit: 'kg', used: [20] }
  assert.equal(atMost(15, db), 14) // con un juego de 2 en 2, 15 no existe
  assert.equal(atMost(15, { ...db, used: [22.5] }), 15)
  assert.equal(atMost(22.5, { exerciseId: 'Barbell_Squat', equipment: 'barbell', unit: 'kg' }), 22.5)
  assert.equal(atMost(23, { exerciseId: 'Barbell_Squat', equipment: 'barbell', unit: 'kg' }), 22.5)
})
