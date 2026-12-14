import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { parseBackup } from '../src/lib/backup'
import { dueMeals, mealByTime, requestAdd, takePendingAdd } from '../src/lib/foodReminders'
import { buildDishes, isMeatOrFish, fitDish, makePlan, mealTargets, pickDish, rateDish, rateRemoved, usualFoods } from '../src/lib/mealPlan'
import { adjustGoals, clampAdjust, computeGoals, dayFiber, recipeValues, waterGoal, dayGoalOptions, dayKey, dayStatus, dayTotals, dayText, goalsForDay, lastWeek, MEALS, trainingShift, weekdayOf, weeklyIntake, weekTemplate, weightAdvice, type BasicFood, type FoodEntry, type MealKey } from '../src/lib/nutrition'

const { foods } = JSON.parse(readFileSync('public/foods.json', 'utf8')) as { foods: BasicFood[] }
const goals = computeGoals({ sex: 'm', age: 30, heightCm: 178, weightKg: 80, activity: 1.55, aim: 'keep' })
const food = (id: string) => foods.find((f) => f.id === id)!
const entry = (day: string, meal: MealKey, id: string, grams: number): FoodEntry => {
  const f = food(id)
  return { id: `${day}${meal}${id}`, day, meal, name: f.es, grams, per100: { kcal: f.kcal, p: f.p, c: f.c, f: f.f }, ref: { kind: 'basic', id }, at: 0 }
}

test('compensación: se resta el exceso de ayer, como mucho un 15 %, y solo de los hidratos', () => {
  const ate = (kcal: number): FoodEntry => ({ id: 'x', day: '2026-03-01', meal: 'lunch', name: 'x', grams: 100, per100: { kcal, p: 0, c: 0, f: 0 }, at: 0 })
  const g = { ...goals, kcal: 2500, carbs: 300 }
  const small = goalsForDay(g, [ate(2700)], '2026-03-02', { carryOver: true })
  assert.equal(small.kcal, 2300)
  assert.equal(small.carried, 200)
  assert.equal(small.carbs, 250)
  assert.equal(small.protein, g.protein)
  // Un exceso enorme: como mucho el 15 % (375 → 380 redondeado a 10).
  assert.equal(goalsForDay(g, [ate(1000), { ...ate(999), id: 'y' }, { ...ate(999), id: 'z' }], '2026-03-02', { carryOver: true }).carried, 380)
  // Sin pasarse, desactivado, o mirando otro día: nada.
  assert.equal(goalsForDay(g, [ate(2400)], '2026-03-02', { carryOver: true }).carried, 0)
  assert.equal(goalsForDay(g, [ate(2700)], '2026-03-02', { carryOver: false }).kcal, 2500)
  assert.equal(goalsForDay(g, [ate(2700)], '2026-03-03', { carryOver: true }).kcal, 2500)
})

test('estado del día: cumplido a ±10 %, pasado o corto', () => {
  const g = { ...goals, kcal: 2000, protein: 150 }
  assert.equal(dayStatus({ kcal: 2150, p: 0, c: 0, f: 0 }, g), 'met')
  assert.equal(dayStatus({ kcal: 2250, p: 0, c: 0, f: 0 }, g), 'over')
  assert.equal(dayStatus({ kcal: 1700, p: 0, c: 0, f: 0 }, g), 'under')
  // Solo proteína: desde el 90 %.
  assert.equal(dayStatus({ kcal: 4000, p: 140, c: 0, f: 0 }, { ...g, proteinOnly: true }), 'met')
  assert.equal(dayStatus({ kcal: 0, p: 120, c: 0, f: 0 }, { ...g, proteinOnly: true }), 'under')
})

test('platos base: todos los alimentos existen y hay varios por comida', () => {
  const dishes = buildDishes(foods, [], '2026-03-10')
  for (const meal of MEALS) assert.ok(dishes.filter((d) => d.meal === meal).length >= 5, meal)
  for (const d of dishes) assert.ok(d.items.some((i) => i.role !== 'x'), d.id)
})

test('cantidades: cada plato se acerca a las calorías y la proteína de su comida', () => {
  const day = { kcal: goals.kcal, protein: goals.protein }
  const targets = mealTargets(day, [], MEALS)
  // Persona media: todos los platos cuadran a ±20 % y llegan a la proteína.
  for (const d of buildDishes(foods, [], '2026-03-10')) {
    const target = targets[d.meal]!
    const v = dayTotals(fitDish(d, target))
    assert.ok(Math.abs(v.kcal - target.kcal) <= target.kcal * 0.2, `${d.id}: ${v.kcal} kcal frente a ${Math.round(target.kcal)}`)
    assert.ok(v.p >= target.p * 0.85, `${d.id}: ${v.p} g de proteína frente a ${Math.round(target.p)}`)
  }
  // El reparto suma el día y se adapta a lo ya comido.
  const sum = MEALS.reduce((n, m) => n + targets[m]!.kcal, 0)
  assert.ok(Math.abs(sum - goals.kcal) < 1)
  const after = mealTargets(day, [entry('2026-03-10', 'breakfast', 'croissant', 120)], ['lunch', 'snack', 'dinner'])
  assert.ok(Math.abs(after.lunch!.kcal + after.snack!.kcal + after.dinner!.kcal - (goals.kcal - 504)) < 1)
})

test('cantidades en los extremos: el menú elige los platos que cuadran', () => {
  const dishes = buildDishes(foods, [], '2026-03-10')
  for (const g of [computeGoals({ sex: 'f', age: 35, heightCm: 162, weightKg: 58, activity: 1.375, aim: 'lose' }), computeGoals({ sex: 'm', age: 22, heightCm: 185, weightKg: 90, activity: 1.725, aim: 'gain' })]) {
    const targets = mealTargets({ kcal: g.kcal, protein: g.protein }, [], MEALS)
    let total = 0
    for (let seed = 0; seed < 20; seed++) {
      const plan = makePlan(dishes, { entries: [] }, '2026-03-10', seed, targets)
      total += MEALS.reduce((n, m) => n + dayTotals(fitDish(dishes.find((d) => d.id === plan.meals[m]!.dish)!, targets[m]!)).kcal, 0)
    }
    assert.ok(Math.abs(total / 20 - g.kcal) <= g.kcal * 0.1, `${g.kcal} kcal: de media ${Math.round(total / 20)}`)
  }
})

test('cantidades reales: huevos y lonchas por unidades, y lo quitado no sale', () => {
  const omelette = buildDishes(foods, [], '2026-03-10').find((d) => d.id === 'd-omelette')!
  const items = fitDish(omelette, { kcal: 700, p: 45 }, ['bread'])
  assert.equal(items.find((i) => i.key === 'egg')!.grams % 60, 0)
  assert.ok(!items.some((i) => i.key === 'bread'))
})

test('aprende: lo que repites se vuelve un plato tuyo y sale más', () => {
  const days = ['2026-03-01', '2026-03-03', '2026-03-05']
  const entries = days.flatMap((d) => [entry(d, 'breakfast', 'bread-whole', 80), entry(d, 'breakfast', 'olive-oil', 10), entry(d, 'breakfast', 'egg-fried', 110)])
  const dishes = buildDishes(foods, entries, '2026-03-10')
  const mine = dishes.find((d) => d.mine && d.meal === 'breakfast')!
  assert.equal(mine.times, 3)
  // De 40 menús distintos, el plato tuyo sale en la mayoría.
  const hits = Array.from({ length: 40 }, (_, seed) => makePlan(dishes, { entries }, '2026-03-10', seed).meals.breakfast!.dish).filter((id) => id === mine.id).length
  assert.ok(hits > 20, `${hits}/40`)
  // También con las cifras de un día de verdad (aunque no cuadre al gramo con su proteína).
  const targets = mealTargets({ kcal: goals.kcal, protein: goals.protein }, [], MEALS)
  const real = Array.from({ length: 40 }, (_, seed) => makePlan(dishes, { entries }, '2026-03-10', seed, targets).meals.breakfast!.dish).filter((id) => id === mine.id).length
  assert.ok(real > 20, `${real}/40 con objetivo`)
  // El huevo cuenta como proteína: se ajusta su cantidad.
  assert.equal(mine.items.find((i) => i.key === 'egg-fried')!.role, 'p')
  // Un plato que cambias una y otra vez deja de salir tanto.
  let prefs = rateDish(undefined, mine.id, false)
  for (let i = 0; i < 4; i++) prefs = rateDish(prefs, mine.id, false)
  const after = Array.from({ length: 40 }, (_, seed) => makePlan(dishes, { entries, prefs }, '2026-03-10', seed).meals.breakfast!.dish).filter((id) => id === mine.id).length
  assert.ok(after < hits / 2, `${after} frente a ${hits}`)
})

test('menú: el mismo día y semilla da lo mismo, sin repetir proteína principal y con «Otra opción» distinta', () => {
  const dishes = buildDishes(foods, [], '2026-03-10')
  const a = makePlan(dishes, { entries: [] }, '2026-03-10', 7)
  assert.deepEqual(a, makePlan(dishes, { entries: [] }, '2026-03-10', 7))
  for (let seed = 0; seed < 30; seed++) {
    const plan = makePlan(dishes, { entries: [] }, '2026-03-10', seed)
    const mains = MEALS.map((m) => dishes.find((d) => d.id === plan.meals[m]!.dish)!.items.find((i) => i.role === 'p')?.key)
    assert.ok(mains.every((x) => x), `semilla ${seed}`)
  }
  const usual = usualFoods([], '2026-03-10')
  const next = pickDish(dishes, 'lunch', { seed: 7, day: '2026-03-10', prefs: rateDish(undefined, a.meals.lunch!.dish, false), usual: usual.lunch, skip: [a.meals.lunch!.dish] })!
  assert.notEqual(next.id, a.meals.lunch!.dish)
})

test('copias: lo aprendido y la compensación desactivada se conservan', () => {
  const prefs = rateRemoved(rateDish(undefined, 'l-pasta-tuna', true), 'tuna-canned')
  const backup = { sessions: [], routines: [], nutrition: { entries: [], foods: [], meals: [], prefs, plans: [{ day: '2026-03-10', seed: 1, meals: {} }], trainingDays: ['2026-03-09', 'mal'] }, settings: { nutritionCarryOver: false } }
  const parsed = parseBackup(JSON.stringify(backup))
  assert.deepEqual(parsed.nutrition.prefs, prefs)
  assert.equal(parsed.nutrition.plans, undefined)
  assert.deepEqual(parsed.nutrition.trainingDays, ['2026-03-09'])
  assert.equal(parsed.settings.nutritionCarryOver, false)
})

test('días de entreno: +10 % al entrenar y lo justo menos al descansar para que la semana sume igual', () => {
  assert.deepEqual(trainingShift(2500, 4), { up: 250, down: 330 })
  assert.deepEqual(trainingShift(2500, 3), { up: 250, down: 190 })
  // Entrenando casi a diario se suma menos para que el descanso no baje más de un 15 %.
  const six = trainingShift(2500, 6)
  assert.ok(six.down <= 2500 * 0.15 + 10 && six.up < 250, JSON.stringify(six))
  // Con el suelo de calorías, el descanso baja menos y el entreno sube menos: la semana suma lo mismo (antes, +480).
  const floor = trainingShift(1270, 4, 70)
  assert.deepEqual(floor, { up: 50, down: 70 })
  assert.ok(Math.abs(4 * (1270 + floor.up) + 3 * (1270 - floor.down) - 7 * 1270) <= 30)
  const g = { ...goals, kcal: 2500, carbs: 300 }
  const opts = { carryOver: true, training: { days: new Set(['2026-03-02']), perWeek: 4 } }
  const trained = goalsForDay(g, [], '2026-03-02', opts)
  assert.equal(trained.kcal, 2750)
  assert.equal(trained.training, true)
  assert.equal(trained.carbs, 363)
  assert.equal(trained.protein, g.protein)
  assert.equal(goalsForDay(g, [], '2026-03-03', opts).kcal, 2170)
  // Comer 2750 el día de entreno no es pasarse: no se resta nada al día siguiente.
  const ate = (kcal: number): FoodEntry => ({ id: 'x', day: '2026-03-02', meal: 'lunch', name: 'x', grams: 100, per100: { kcal, p: 0, c: 0, f: 0 }, at: 0 })
  assert.equal(goalsForDay(g, [ate(1000), { ...ate(1000), id: 'y' }, { ...ate(750), id: 'z' }], '2026-03-03', opts).carried, 0)
  // Los días con entrenamiento cuentan solos; los marcados a mano también. Desactivado: nada.
  const data = { sessions: [{ start: new Date(2026, 2, 5, 18).getTime() }], nutrition: { trainingDays: ['2026-03-06'] }, settings: { weeklyGoal: 4 } }
  assert.deepEqual([...dayGoalOptions(data).training!.days].sort(), ['2026-03-05', '2026-03-06'])
  assert.equal(dayGoalOptions({ ...data, settings: { weeklyGoal: 4, nutritionTrainingSplit: false } }).training, undefined)
})

test('compensación: nunca por debajo del suelo (1200 / 1500 kcal) y no al ganar músculo', () => {
  const ate = (kcal: number): FoodEntry => ({ id: 'x', day: '2026-03-01', meal: 'lunch', name: 'x', grams: 100, per100: { kcal, p: 0, c: 0, f: 0 }, at: 0 })
  // Mujer con objetivo de 1200: pasarse ayer no lo baja a 1020 (antes recortaba el 15 %).
  const woman = { ...computeGoals({ sex: 'f', age: 30, heightCm: 165, weightKg: 55, activity: 1.2, aim: 'lose' }), kcal: 1200 }
  const day = goalsForDay(woman, [ate(1500)], '2026-03-02', { carryOver: true })
  assert.equal(day.kcal, 1200)
  assert.equal(day.carried, 0)
  // Con algo de margen sobre el suelo, solo recorta hasta él.
  const roomy = goalsForDay({ ...woman, kcal: 1300 }, [ate(1600)], '2026-03-02', { carryOver: true })
  assert.equal(roomy.kcal, 1200)
  assert.equal(roomy.carried, 100)
  // Ganar músculo: no se compensa (anularía el superávit).
  assert.equal(goalsForDay({ ...goals, kcal: 3000, aim: 'gain' }, [ate(3400)], '2026-03-02', { carryOver: true }).carried, 0)
})

test('el ajuste según el peso guardado no deja el objetivo por debajo del suelo ni del metabolismo en reposo', () => {
  const woman = { ...computeGoals({ sex: 'f', age: 30, heightCm: 165, weightKg: 52, activity: 1.2, aim: 'lose' }), kcal: 1210 }
  // −150 sobre 1210 daría 1060: se recorta a lo que cabe sobre el suelo (1210 − 1210 = nada, el metabolismo manda).
  assert.ok(woman.kcal + clampAdjust(woman, -150) >= 1200)
  // Los positivos pasan tal cual, y con margen el −150 entero.
  assert.equal(clampAdjust(woman, 150), 150)
  assert.equal(clampAdjust({ ...woman, kcal: 2000 }, -150), -150)
  // Cuando manda el suelo (1200) y no el metabolismo en reposo (1119): 1300 − 100 = 1200.
  const small = { ...computeGoals({ sex: 'f', age: 40, heightCm: 160, weightKg: 48, activity: 1.2, aim: 'lose' }), kcal: 1300 }
  assert.equal(clampAdjust(small, -150), -100)
  // Sin decimales: a decenas hacia cero (−129,75 daba 1280,25 kcal).
  const mid = { ...computeGoals({ sex: 'f', age: 30, heightCm: 165, weightKg: 55, activity: 1.375, aim: 'lose' }), kcal: 1410 }
  assert.equal(Math.abs(clampAdjust(mid, -150)) % 10, 0)
  assert.ok(1410 + clampAdjust(mid, -150) >= 1280)
})

test('ajuste según el peso: no propone bajar por debajo del suelo', () => {
  const now = new Date(2026, 2, 22, 9).getTime()
  const day = 86400000
  const flat = [0, 4, 8, 12, 16, 20].map((d) => ({ date: now - (20 - d) * day, weight: 60 }))
  const woman = { ...computeGoals({ sex: 'f', age: 30, heightCm: 165, weightKg: 60, activity: 1.2, aim: 'lose' }), kcal: 1200 }
  // En el suelo, sin bajar peso: no se propone otro −150 (1200 → 1050).
  assert.equal(weightAdvice(flat, woman, [], now), undefined)
  // Con margen, sí.
  assert.equal(weightAdvice(flat, { ...woman, kcal: 1800 }, [], now)!.change, -150)
  // Con poco margen (mujer de 52 kg: mínimo de ~1240 y 1300 kcal), solo lo que cabe, no todo o nada.
  const light = { ...computeGoals({ sex: 'f', age: 30, heightCm: 165, weightKg: 52, activity: 1.2, aim: 'lose' }), kcal: 1300 }
  const flat52 = flat.map((m) => ({ ...m, weight: 52 }))
  const room = weightAdvice(flat52, light, [], now)
  assert.ok(room && room.change < 0 && room.change > -150 && room.change % 10 === 0)
})

test('ajuste según el peso: propone ±150 kcal si la tendencia de 3 semanas no va al ritmo del objetivo', () => {
  const now = new Date(2026, 2, 22, 9).getTime()
  const day = 86400000
  const series = (start: number, perWeek: number) => [0, 4, 8, 12, 16, 20].map((d) => ({ date: now - (20 - d) * day, weight: start + (perWeek / 7) * d }))
  const lose = { ...goals, kcal: 2200, aim: 'lose' as const }
  // Perder grasa sin bajar: −150.
  assert.equal(weightAdvice(series(80, 0), lose, [], now)!.change, -150)
  // Bajando 0,5 kg/sem (0,6 %): bien, nada.
  assert.equal(weightAdvice(series(80, -0.5), lose, [], now), undefined)
  // Bajando 1,2 kg/sem: demasiado rápido, +150.
  assert.equal(weightAdvice(series(80, -1.2), lose, [], now)!.change, 150)
  // Ganar músculo sin subir: +150; la tendencia sale bien medida.
  const gain = weightAdvice(series(70, 0), { ...goals, aim: 'gain' }, [], now)!
  assert.equal(gain.change, 150)
  assert.ok(Math.abs(gain.rate) < 0.01)
  // Pocos datos (3 pesajes, o todos en una semana): nada.
  assert.equal(weightAdvice(series(80, 0).slice(0, 3), lose, [], now), undefined)
  assert.equal(weightAdvice(series(80, 0).slice(3), lose, [], now), undefined)
  // Si lo apuntado está lejos del objetivo, primero comer lo que marca: nada.
  const ate = (i: number, kcal: number): FoodEntry => ({ id: `e${i}`, day: dayKey(now - (i + 1) * day), meal: 'lunch', name: 'x', grams: 100, per100: { kcal, p: 0, c: 0, f: 0 }, at: 0 })
  assert.equal(weightAdvice(series(80, 0), lose, Array.from({ length: 10 }, (_, i) => ate(i, 900)), now), undefined)
  assert.equal(weightAdvice(series(80, 0), lose, Array.from({ length: 10 }, (_, i) => ate(i, 2200)), now)!.eaten, 2200)
})

test('ajuste según el peso: se suma en hidratos y se acumula; a cero desaparece', () => {
  const g = { ...goals, kcal: 2200, carbs: 250 }
  const once = adjustGoals(g, -150)
  assert.deepEqual([once.kcal, once.carbs, once.adjust], [2050, 213, -150])
  const back = adjustGoals(once, 150)
  assert.deepEqual([back.kcal, back.adjust], [2200, undefined])
})

test('semanas: calorías medias de los días apuntados y peso medio', () => {
  const now = new Date(2026, 2, 18, 12).getTime() // miércoles
  const e = (day: string, kcal: number): FoodEntry => ({ id: day + kcal, day, meal: 'lunch', name: 'x', grams: 100, per100: { kcal, p: 0, c: 0, f: 0 }, at: 0 })
  const weeks = weeklyIntake([e('2026-03-16', 2000), e('2026-03-17', 2400), e('2026-03-10', 1800), e('2026-03-10', 200)],
    [{ date: new Date(2026, 2, 16).getTime(), weight: 80 }, { date: new Date(2026, 2, 17).getTime(), weight: 81 }, { date: new Date(2026, 2, 11).getTime() }], 3, now)
  assert.deepEqual(weeks.map((w) => [w.start.getDate(), w.kcal, w.days, w.weight]), [[2, 0, 0, undefined], [9, 2000, 1, undefined], [16, 2200, 2, 80.5]])
})

test('recetas: valores por 100 g del plato hecho y peso de la ración', () => {
  const lentils = { name: 'Lentejas secas', grams: 300, per100: { kcal: 300, p: 24, c: 45, f: 1.5 } }
  const oil = { name: 'Aceite', grams: 30, per100: { kcal: 900, p: 0, c: 0, f: 100 } }
  const r = recipeValues({ items: [lentils, oil], servings: 4 })
  assert.equal(r.weight, 330)
  assert.equal(r.portionG, 83)
  assert.equal(Math.round(r.total.kcal), 1170)
  // Con el peso de la olla (las lentejas absorben agua), cada 100 g tiene menos de todo.
  const cooked = recipeValues({ items: [lentils, oil], servings: 4, cookedG: 1170 })
  assert.deepEqual(cooked.per100, { kcal: 100, p: 6.2, c: 11.5, f: 2.9 })
  assert.equal(cooked.portionG, 293)
})

test('fibra y agua: la fibra de los alimentos con el dato, y los vasos según la EFSA', () => {
  const e = (fiber: number | undefined, grams: number) => ({ grams, per100: { kcal: 100, p: 0, c: 0, f: 0, ...(fiber !== undefined ? { fiber } : {}) } })
  assert.deepEqual(dayFiber([e(10, 200), e(undefined, 100), e(2, 50)]), { g: 21, missing: 1 })
  assert.equal(waterGoal('m'), 8)
  assert.equal(waterGoal('f'), 6)
  // Las recetas tienen fibra solo si todos sus ingredientes la tienen.
  assert.equal(recipeValues({ items: [{ name: 'a', grams: 100, per100: { kcal: 100, p: 0, c: 0, f: 0, fiber: 4 } }], servings: 1 }).per100.fiber, 4)
  assert.equal(recipeValues({ items: [{ name: 'a', grams: 100, per100: { kcal: 100, p: 0, c: 0, f: 0, fiber: 4 } }, { name: 'b', grams: 100, per100: { kcal: 100, p: 0, c: 0, f: 0 } }], servings: 1 }).per100.fiber, undefined)
})

test('semana tipo: cada día de lunes a domingo con lo apuntado, y se conserva en la copia', () => {
  const e = (day: string, name: string, at: number): FoodEntry => ({ id: day + name, day, meal: 'lunch', name, grams: 100, per100: { kcal: 100, p: 1, c: 1, f: 1 }, at })
  // 2026-03-16 es lunes; el 15 es domingo de la semana anterior.
  const entries = [e('2026-03-15', 'fuera', 1), e('2026-03-16', 'b', 2), e('2026-03-16', 'a', 1), e('2026-03-22', 'domingo', 1)]
  assert.equal(weekdayOf('2026-03-16'), 0)
  assert.equal(weekdayOf('2026-03-22'), 6)
  const days = weekTemplate(entries, '2026-03-19')
  assert.deepEqual(Object.keys(days), ['0', '6'])
  assert.deepEqual(days[0]!.map((x) => x.name), ['a', 'b'])
  const parsed = parseBackup(JSON.stringify({ sessions: [], routines: [], nutrition: { entries: [], foods: [], meals: [], week: { saved: Date.UTC(2026, 2, 19), days }, water: { '2026-03-16': 5, mal: 3 } } }))
  assert.deepEqual(parsed.nutrition.week!.days[6]!.map((x) => x.name), ['domingo'])
  assert.deepEqual(parsed.nutrition.water, { '2026-03-16': 5 })
})

test('última semana, día en texto, recordatorios y favoritos en la copia', () => {
  const e = (day: string, meal: MealKey, name: string, grams: number, p: number, kcal: number): FoodEntry => ({ id: day + name, day, meal, name, grams, per100: { kcal, p, c: 0, f: 0 }, at: 0 })
  const entries = [e('2026-03-09', 'lunch', 'Pollo', 200, 30, 150), e('2026-03-09', 'dinner', 'Arroz', 200, 3, 130), e('2026-03-12', 'lunch', 'Pollo', 100, 30, 150)]
  const w = lastWeek(entries, () => ({ ...goals, kcal: 560 }), '2026-03-15')
  assert.deepEqual([w.logged, Math.round(w.kcal), w.met, w.top?.name, w.top?.p], [2, 355, 1, 'Pollo', 90])
  const text = dayText(entries.filter((x) => x.day === '2026-03-09'), 'Mis comidas')
  assert.ok(text.includes('Comida (300 kcal)') && text.includes('- Pollo: 200 g') && text.includes('Total: 560 kcal'), text)
  // A las 16:00 sin nada apuntado: desayuno y comida pendientes; con la comida apuntada, solo el desayuno.
  const now = new Date(2026, 2, 16, 16, 0)
  assert.deepEqual(dueMeals([], now), ['breakfast', 'lunch'])
  assert.deepEqual(dueMeals([e('2026-03-16', 'lunch', 'x', 1, 0, 0)], now), ['breakfast'])
  const parsed = parseBackup(JSON.stringify({ sessions: [], routines: [], nutrition: { entries: [], foods: [], meals: [], favorites: ['basic:egg', 'off:8480000062505', 'raro'] } }))
  assert.deepEqual(parsed.nutrition.favorites, ['basic:egg', 'off:8480000062505'])
})

test('acceso directo «Apuntar comida»: la comida que toca por la hora y se usa una sola vez', () => {
  const at = (h: number, m = 0) => new Date(2026, 9, 8, h, m)
  assert.equal(mealByTime(at(8)), 'breakfast')
  assert.equal(mealByTime(at(11, 59)), 'breakfast')
  assert.equal(mealByTime(at(14)), 'lunch')
  assert.equal(mealByTime(at(18)), 'snack')
  assert.equal(mealByTime(at(20, 30)), 'dinner')
  assert.equal(mealByTime(at(23)), 'dinner')
  requestAdd('lunch')
  assert.equal(takePendingAdd(), 'lunch')
  assert.equal(takePendingAdd(), undefined)
})

test('objetivos: con pocas calorías la grasa no baja de 0,8 g por kilo', () => {
  const low = computeGoals({ sex: 'f', age: 40, heightCm: 158, weightKg: 55, activity: 1.2, aim: 'lose' })
  assert.ok(low.fat >= Math.round(55 * 0.8), `${low.fat} g de grasa con ${low.kcal} kcal`)
  assert.ok(Math.abs(low.protein * 4 + low.carbs * 4 + low.fat * 9 - low.kcal) <= 15, 'las calorías siguen cuadrando')
  // Con calorías normales sigue mandando el 25 %.
  const normal = computeGoals({ sex: 'm', age: 30, heightCm: 178, weightKg: 80, activity: 1.55, aim: 'keep' })
  assert.equal(normal.fat, Math.round((normal.kcal * 0.25) / 9))
})

test('ajuste según el peso: hacen falta dos evaluaciones seguidas (3 semanas cada una) en el mismo sentido', () => {
  const now = new Date(2026, 2, 22, 9).getTime()
  const day = 86400000
  const lose = { ...goals, kcal: 2200, aim: 'lose' as const }
  const flatNow = [-20, -16, -12, -8, -4, 0].map((d) => ({ date: now + d * day, weight: 80 }))
  // Las 3 semanas de antes bajaban bien (−0,5 kg/sem) y estas se quedan planas: no es una tendencia sostenida → no se toca.
  const before = [-41, -37, -33, -29, -25, -21.5].map((d, i) => ({ date: now + d * day, weight: 83 - i * 0.5 }))
  assert.equal(weightAdvice([...before, ...flatNow], lose, [], now), undefined)
  // Planas también las de antes: se propone.
  const flatBefore = [-41, -37, -33, -29, -25, -21.5].map((d) => ({ date: now + d * day, weight: 80 }))
  assert.equal(weightAdvice([...flatBefore, ...flatNow], lose, [], now)!.change, -150)
  // Sin datos de antes: se propone igual. Y con un ajuste hace 10 días solo cuentan los pesos de después (no hay 14 días): nada.
  assert.equal(weightAdvice(flatNow, lose, [], now)!.change, -150)
  assert.equal(weightAdvice(flatNow, lose, [], now, now - 10 * day), undefined)
})

test('ajuste según el peso: un objetivo desconocido no revienta, simplemente no aconseja', () => {
  const now = new Date(2026, 2, 22, 9).getTime()
  const day = 86400000
  const flat = [-20, -16, -12, -8, -4, 0].map((d) => ({ date: now + d * day, weight: 80 }))
  assert.equal(weightAdvice(flat, { ...goals, aim: 'maintain' as never }, [], now), undefined)
})

test('menú vegetariano: sin carne ni pescado y con comidas y cenas de sobra para variar', () => {
  const dishes = buildDishes(foods, [], '2026-03-01', true)
  const names = dishes.flatMap((d) => d.items.map((i) => i.key))
  assert.deepEqual(names.filter((k) => /chicken|turkey|beef|serrano|salmon|tuna|cod|hake/.test(k)), [])
  for (const meal of ['breakfast', 'lunch', 'snack', 'dinner'] as const) assert.ok(dishes.filter((d) => d.meal === meal).length >= 3, meal)
  // Lo que tú repites tampoco se propone si lleva carne; «pimiento» o «champiñones» no son carne.
  const mine = ['2026-02-20', '2026-02-21'].flatMap((d) => [entry(d, 'lunch', 'chicken-breast', 150), entry(d, 'dinner', 'pepper', 100), entry(d, 'dinner', 'mushrooms', 100)])
  assert.deepEqual(buildDishes(foods, mine, '2026-03-01', true).filter((d) => d.mine).map((d) => d.meal), ['dinner'])
})

test('menú vegetariano: reconoce más carne y pescado, y no confunde lo vegetal; un plato de huevo al día', () => {
  for (const n of ['Lubina a la plancha', 'Salami', 'Albóndigas en salsa', 'Trucha', 'Cocido madrileño', 'Paté', 'Muslos de pollo asados', 'Alitas', 'Hígado encebollado', 'Centollo', 'Chicken wings', 'Lobster']) assert.ok(isMeatOrFish(n), n)
  for (const n of ['Hamburguesa vegetal', 'Salchichas de tofu', 'Carne de membrillo', 'Tomate corazón de buey', 'Huevo cocido', 'Garbanzos cocidos', 'Vegan burger', 'Pimientos del piquillo', 'Lengua de gato', 'Pasta con tomate']) assert.ok(!isMeatOrFish(n), n)
  const dishes = buildDishes(foods, [], '2026-03-01', true)
  let twice = 0
  for (let seed = 1; seed <= 200; seed++) {
    const plan = makePlan(dishes, { entries: [], prefs: undefined }, '2026-03-01', seed)
    const eggs = Object.values(plan.meals).filter((m) => dishes.find((d) => d.id === m.dish)!.items.some((i) => i.role === 'p' && i.key.startsWith('egg'))).length
    if (eggs > 1) twice++
  }
  assert.ok(twice <= 10, `${twice} de 200 días con dos platos de huevo`)
})
