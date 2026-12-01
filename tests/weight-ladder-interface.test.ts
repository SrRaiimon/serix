import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fromKg, toKg, type Unit } from '../src/lib/format'
import { easier, harder, type LoadInfo } from '../src/lib/weightLadder'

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

test('nadie redondea pesos por su cuenta: el paso solo se usa en la escalera (y en lo que pasa a ella en la versión 2)', () => {
  // Versión 2: los botones −/+ de cada serie, el modo foco y el calentamiento. Cuando pasen, se quitan de aquí.
  const PENDING_V2 = new Set(['src/screens/WorkoutSet.tsx', 'src/screens/WorkoutFocus.tsx', 'src/lib/warmup.ts'])
  const ALLOWED = new Set(['src/lib/weightLadder.ts', 'src/lib/format.ts', ...PENDING_V2])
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
