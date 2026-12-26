import { GoalsSheet } from './FoodGoals'
import { dayPlan, weekDone } from '../lib/schedule'
import { Bell, CalendarDays, Star, Check, ChevronLeft, ChevronRight, Ellipsis, Shuffle, Sparkles, Plus, RotateCcw, Target, X } from 'lucide-react'
import { useEffect, useMemo, useState, type CSSProperties, useRef } from 'react'
import { ActionSheet, Card, LargeTitle, Sheet, useToast, Status } from '../components/ui'
import { day as longDay, editable, int, uid } from '../lib/format'
import { dataLang, locale, t } from '../lib/i18n'
import { maintenanceKcal, dayText, dayFiber, dayOptional, SALT_MAX, weekdayOf, weekTemplate, FIBER_GOAL, waterGoal, dayGoalOptions, dayKey, goalsForDay, weightAdvice, type DayGoalOptions, dayTotals, entryTotals, fromDayKey, loadBasicFoods, entryName, ALL_MEALS, activeMeals, mealLabel, planFor, shiftDay, type BasicFood, type FoodEntry, type MealKey, type NutritionGoals, type DayPlan, type Per100, withoutDeficit, atCurrentWeight, underweight } from '../lib/nutrition'
import { update, useData, withUndo } from '../lib/store'
import { dueMeals, takePendingAdd } from '../lib/foodReminders'
import { useRoute } from '../lib/router'
import { buildDishes, fitDish, makePlan, mealTargets, pickDish, planMeals, rateDish, rateRemoved, usualFoods, type Dish } from '../lib/mealPlan'
import { g, nb } from './FoodParts'
import { AddFoodSheet, EntrySheet } from './FoodAdd'
import { FastCard, HabitsSheet, MealsSheet, MonthSheet, ShoppingSheet, SupplementsCard, WaterCard, WeightAdviceCard } from './FoodCards'

// Comidas (ver lib/nutrition.ts): lo comido cada día frente a tu objetivo, por comidas.

export function FoodScreen() {
  const data = useData()
  const [day, setDay] = useState(dayKey())
  const [adding, setAdding] = useState<MealKey>()
  // Desde el acceso directo «Apuntar comida»: hoy, con el buscador de la comida que toca abierto.
  const route = useRoute()
  useEffect(() => {
    const meal = takePendingAdd()
    if (meal) { setDay(dayKey()); setAdding(meal) }
  }, [route])
  const [editing, setEditing] = useState<FoodEntry>()
  const [goals, setGoals] = useState(false)
  const [mealMenu, setMealMenu] = useState<MealKey>()
  // El día de la hoja de añadir, fijo mientras está abierta: pasada la medianoche, la cena se apuntaba en mañana.
  const addDay = useRef(day)
  const [toast, showToast] = useToast()
  if (!adding) addDay.current = day
  // Pasada la medianoche con la app abierta o al volver a ella: «hoy» seguía siendo ayer y se apuntaba allí.
  const [today, setToday] = useState(dayKey)
  const lastToday = useRef(today)
  useEffect(() => {
    const check = () => setToday(dayKey())
    const timer = window.setInterval(check, 30000)
    document.addEventListener('visibilitychange', check)
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', check) }
  }, [])
  useEffect(() => {
    const before = lastToday.current
    lastToday.current = today
    // Solo si estabas en «hoy»: un día elegido a mano se respeta.
    if (before !== today) setDay((d) => (d === before ? today : d))
  }, [today])
  const entries = useMemo(() => data.nutrition.entries.filter((e) => e.day === day).sort((a, b) => a.at - b.at), [data.nutrition.entries, day])
  const totals = dayTotals(entries)
  const baseGoals = data.settings.nutrition
  // También con las medidas (el gasto del entreno va con tu peso) y el día de hoy (pasada la medianoche cambia).
  const goalOpts = useMemo(() => dayGoalOptions(data), [data.sessions, data.nutrition.trainingDays, data.nutrition.restDays, data.settings, data.measurements, today])
  const target = baseGoals && goalsForDay(baseGoals, data.nutrition.entries, day, goalOpts)
  // El consejo y lo que aplica, sobre el objetivo ya corregido (el de un menor guardado con déficit).
  const adviceGoals = baseGoals && withoutDeficit(atCurrentWeight(baseGoals, goalOpts.weightNow))
  const nowUnderweight = baseGoals?.aim === 'lose' && underweight({ weightKg: goalOpts.weightNow, heightCm: baseGoals.heightCm })
  const advice = useMemo(() => {
    if (!baseGoals || day !== today || (data.settings.nutritionAdviceAt ?? 0) > Date.now() - 14 * 86400000) return undefined
    return weightAdvice(data.measurements, withoutDeficit(atCurrentWeight(baseGoals, goalOpts.weightNow)), data.nutrition.entries, Date.now(), data.settings.nutritionAdviceAt ?? 0)
  }, [baseGoals, day, today, data.settings.nutritionAdviceAt, data.measurements, data.nutrition.entries, goalOpts.weightNow])
  const proteinOnly = target?.proteinOnly === true
  const [month, setMonth] = useState(false)
  // Menú propuesto (hoy y mañana): platos base de la lista básica y platos tuyos.
  const [basic, setBasic] = useState<BasicFood[]>()
  useEffect(() => { loadBasicFoods().then(setBasic, () => {}) }, [])
  const vegetarian = data.settings.nutritionVegetarian === true
  const dishes = useMemo(() => (basic ? buildDishes(basic, data.nutrition.entries, today, vegetarian) : []), [basic, data.nutrition.entries, today, vegetarian])
  const tomorrow = shiftDay(today, 1)
  const canPlan = day === today || day === tomorrow
  const plan = canPlan ? planFor(data.nutrition, day) : undefined
  const pending = planMeals().filter((m) => plan?.meals[m] && !entries.some((e) => e.meal === m))
  const targets = target ? mealTargets(target, entries, pending) : {}
  const proposals = Object.fromEntries(pending.map((m) => {
    const slot = plan!.meals[m]!
    const dish = dishes.find((x) => x.id === slot.dish)
    return [m, dish && targets[m] ? { dish, items: fitDish(dish, targets[m]!, slot.removed) } : undefined]
  })) as Partial<Record<MealKey, { dish: Dish; items: ReturnType<typeof fitDish> }>>
  const [shopping, setShopping] = useState(false)
  const [weekShopping, setWeekShopping] = useState(false)
  const [mealsSheet, setMealsSheet] = useState(false)
  const [habits, setHabits] = useState(false)
  const [weekMenu, setWeekMenu] = useState(false)
  const [dayMenu, setDayMenu] = useState(false)
  const [planMenu, setPlanMenu] = useState(false)
  // Semana tipo: el día de la semana que toca, si el día está vacío.
  const weekday = weekdayOf(day)
  const weekdayName = fromDayKey(day).toLocaleDateString(locale(), { weekday: 'long' })
  const typical = entries.length ? undefined : data.nutrition.week?.days[weekday]
  const copyDay = (to: string) => {
    // Con «Deshacer»: copiar a mañana duplicaba comidas sin forma de quitarlas de golpe.
    withUndo(to === today ? t(`Copiado a hoy: ${entries.length}`, `Copied to today: ${entries.length}`) : t(`Copiado a mañana: ${entries.length}`, `Copied to tomorrow: ${entries.length}`),
      () => update((d) => { d.nutrition.entries.push(...entries.map((e, i) => ({ ...e, id: uid(), day: to, at: Date.now() + i }))) }))
  }
  const applyTypical = () => {
    if (!typical) return
    update((d) => { d.nutrition.entries.push(...typical.map((x, i) => ({ id: uid(), day, ...x, at: Date.now() + i }))) })
    showToast(t(`Apuntado tu ${weekdayName} tipo`, `Logged your usual ${weekdayName}`))
  }
  const shareDay = async () => {
    const text = dayText(entries, t(`Mis comidas · ${dayLabel === t('Hoy', 'Today') ? longDay(fromDayKey(day)) : dayLabel}`, `My food · ${dayLabel === 'Today' ? longDay(fromDayKey(day)) : dayLabel}`))
    try {
      if (navigator.share) await navigator.share({ text })
      else { await navigator.clipboard.writeText(text); showToast(t('Copiado: pégalo donde quieras', 'Copied: paste it anywhere')) }
    } catch { /* cancelado */ }
  }
  const saveWeek = () => {
    const days = weekTemplate(data.nutrition.entries, day)
    const n = Object.keys(days).length
    if (!n) return showToast(t('Esta semana aún no tiene nada apuntado', 'Nothing logged this week yet'))
    update((d) => { d.nutrition.week = { saved: Date.now(), days } })
    showToast(n === 1 ? t('Semana tipo guardada: 1 día', 'Usual week saved: 1 day') : t(`Semana tipo guardada: ${n} días`, `Usual week saved: ${n} days`))
  }
  // Se guardan los menús de hoy y mañana; los de días pasados se tiran.
  const setPlan = (next?: DayPlan) => update((d) => {
    d.nutrition.plans = [...(d.nutrition.plans ?? []).filter((p) => p.day >= today && p.day !== day), ...(next ? [next] : [])]
  })
  const newPlan = () => {
    const open = planMeals().filter((m) => !entries.some((e) => e.meal === m))
    const all = target ? mealTargets(target, entries, open) : {}
    setPlan(makePlan(dishes, data.nutrition, day, Math.floor(Math.random() * 2 ** 31), all))
  }
  const dayLabel = day === today ? t('Hoy', 'Today') : day === shiftDay(today, -1) ? t('Ayer', 'Yesterday') : day === tomorrow ? t('Mañana', 'Tomorrow') : longDay(fromDayKey(day))

  const copyFrom = (meal: MealKey, from: string) => {
    const source = data.nutrition.entries.filter((e) => e.day === from && e.meal === meal)
    update((d) => {
      d.nutrition.entries.push(...source.map((e, i) => ({ ...e, id: uid(), day, at: Date.now() + i })))
    })
    // «Ayer» solo si miras hoy; en otro día, lo del día anterior al que miras.
    showToast(day === today ? t(`Copiado: ${source.length} de ayer`, `Copied: ${source.length} from yesterday`) : t(`Copiado: ${source.length} del día anterior`, `Copied: ${source.length} from the previous day`))
  }
  const saveMeal = (meal: MealKey) => {
    const items = entries.filter((e) => e.meal === meal)
    const name = prompt(t('Nombre de la comida (p. ej. «Desayuno de siempre»):', 'Meal name (e.g. "Usual breakfast"):'), Array.from(`${mealLabel(meal)} · ${items[0]?.name ?? ''}`).slice(0, 60).join(''))
    if (!name?.trim()) return
    update((d) => {
      d.nutrition.meals.push({ id: uid(), name: Array.from(name.trim()).slice(0, 80).join(''), items: items.map(({ name, grams, per100, ref }) => ({ name, grams, per100, ref })) })
    })
    showToast(t('Comida guardada: la tienes al añadir', 'Meal saved: find it when adding'))
  }

  return (
    <div className="screen">
      <LargeTitle title={t('Comidas', 'Food')} actions={
        <>
          {baseGoals && <button className="btn secondary btn-sm" onClick={() => setMonth(true)} aria-label={t('Resumen del mes', 'Month overview')}><CalendarDays size={17} /> <span className="head-text">{t('Mes', 'Month')}</span></button>}
          <button className="btn secondary btn-sm" onClick={() => setGoals(true)} aria-label={t('Objetivo diario', 'Daily goal')}><Target size={17} /> <span className="head-text">{t('Objetivo', 'Goal')}</span></button>
        </>
      } />
      <div className="day-switch">
        <button className="icon-btn" onClick={() => setDay(shiftDay(day, -1))} aria-label={t('Día anterior', 'Previous day')}><ChevronLeft size={20} /></button>
        <strong className="grow">{dayLabel}</strong>
        <button className="icon-btn" onClick={() => setDayMenu(true)} aria-label={t('Opciones del día', 'Day options')}><Ellipsis size={20} /></button>
        <button className="icon-btn" disabled={day >= tomorrow} onClick={() => setDay(shiftDay(day, 1))} aria-label={t('Día siguiente', 'Next day')}><ChevronRight size={20} /></button>
      </div>

      {nowUnderweight && <Status as="p" className="card small" style={{ margin: 0 }}>{t('Con tu última pesada estás por debajo del peso saludable para tu altura: ya no restamos calorías. Si te preocupa tu peso o tu forma de comer, háblalo con tu médico.', 'With your latest weigh-in you are below the healthy weight for your height: we no longer subtract calories. If your weight or the way you eat worries you, talk to a doctor.')}</Status>}
      {advice && baseGoals && <WeightAdviceCard advice={advice} goals={adviceGoals!} />}
      {target ? <DaySummary totals={totals} entries={entries} goals={target} base={baseGoals!} day={day} canMark={(!!goalOpts.training || !!goalOpts.burned) && canPlan && !data.sessions.some((x) => dayKey(x.start) === day)} /> : (
        // Sin objetivo, el cartel enseña lo que llevas hoy en grande y ofrece calcularlo.
        <div className="card food-summary food-poster">
          <span className="small food-label">{t('Calcula tu objetivo', 'Work out your goal')}</span>
          {/* Sin nada apuntado, «0 kcal · 0 g» parecía un dato real: se enseña solo cuando hay algo. */}
          {(totals.kcal > 0 || totals.p > 0) && <div className="food-kcal-row">
            <span>
              <strong className="food-big">{int(totals.kcal)}</strong>
              <span className="muted"> kcal · {g(totals.p)} g {t('de proteína', 'of protein')}</span>
            </span>
          </div>}
          <span className="small muted">{t('Con tu peso, altura, edad y actividad te decimos cuántas calorías y cuánta proteína te tocan al día para tu objetivo.', 'With your weight, height, age and activity we tell you how many calories and how much protein you need a day for your goal.')}</span>
          {/* Secundario: lo que se viene a hacer aquí es apuntar comida («Añadir» en cada comida); el objetivo es opcional. */}
          <button className="btn secondary" onClick={() => setGoals(true)}><Target size={18} /> {t('Calcular objetivo (opcional)', 'Work out goal (optional)')}</button>
        </div>
      )}

      {typical && (() => {
        const v = dayTotals(typical)
        return (
          <button className="list-row card-row" onClick={applyTypical}>
            <RotateCcw size={18} aria-hidden="true" />
            <span className="grow food-row-text">
              <span className="bold" style={{ display: 'block', fontSize: 15 }}>{t(`Apuntar tu ${weekdayName} tipo`, `Log your usual ${weekdayName}`)}</span>
              <span className="small muted">{[t(`${typical.length} alimentos`, `${typical.length} foods`), ...(proteinOnly ? [] : [`${int(v.kcal)} kcal`]), `${g(v.p)} ${t('g prot.', 'g prot.')}`].map(nb).join(' · ')}</span>
            </span>
          </button>
        )
      })()}

      {target && canPlan && dishes.length > 0 && (plan ? (
        <div className="plan-bar">
          <Sparkles size={17} aria-hidden="true" />
          <span className="grow small bold">{pending.length ? (day === today ? t('Menú propuesto para hoy', "Today's suggested menu") : t('Menú propuesto para mañana', "Tomorrow's suggested menu")) : t('Menú apuntado', 'Menu logged')}</span>
          <button className="nav-btn small plan-options" onClick={() => setPlanMenu(true)}>{t('Opciones', 'Options')}</button>
        </div>
      ) : (
        <button className="list-row card-row plan-start" onClick={newPlan}>
          <Sparkles size={20} aria-hidden="true" />
          <span className="grow">
            <span className="bold" style={{ display: 'block' }}>{day === today ? t('Proponme el menú de hoy', 'Suggest a menu for today') : t('Proponme el menú de mañana', 'Suggest a menu for tomorrow')}</span>
            {/* Con comida ya apuntada basta el título: la explicación solo hace falta la primera vez. */}
            {entries.length === 0 && <span className="small muted">{t('Desayuno, comida, merienda y cena que cuadran con tu objetivo. Aprende de lo que apuntas y de lo que cambias.', 'Breakfast, lunch, snack and dinner that fit your goal. It learns from what you log and what you change.')}</span>}
          </span>
        </button>
      ))}

      {day === today && data.settings.foodReminders && (() => {
        const due = dueMeals(data.nutrition.entries).filter((m) => !pending.includes(m))
        if (!due.length) return null
        return (
          <button className="list-row card-row reminder-row" onClick={() => setAdding(due[0])}>
            <Bell size={18} aria-hidden="true" />
            <span className="grow">{t(`Falta apuntar: ${due.map((m) => mealLabel(m).toLowerCase()).join(', ')}`, `Not logged yet: ${due.map((m) => mealLabel(m).toLowerCase()).join(', ')}`)}</span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        )
      })()}

      {ALL_MEALS.filter((m) => activeMeals().includes(m) || entries.some((e) => e.meal === m)).map((meal) => {
        const items = entries.filter((e) => e.meal === meal)
        const sums = dayTotals(items)
        const yesterdayItems = items.length ? [] : data.nutrition.entries.filter((e) => e.day === shiftDay(day, -1) && e.meal === meal)
        const yesterdaySums = dayTotals(yesterdayItems)
        return (
          <section key={meal} className="meal">
            <h2 className="list-header">
              <span className="grow">{mealLabel(meal)}</span>
              {items.length > 0 && <span className="meal-total">{proteinOnly ? nb(`${g(sums.p)} ${t('g prot.', 'g prot.')}`) : nb(`${int(sums.kcal)} kcal`)}</span>}
              <button className="meal-more" onClick={() => setMealMenu(meal)} aria-label={t(`Opciones de ${mealLabel(meal)}`, `${mealLabel(meal)} options`)}><Ellipsis size={20} /></button>
            </h2>
            <div className="list">
              {items.map((e) => {
                const v = entryTotals(e)
                return (
                  <button key={e.id} className="list-row" onClick={() => setEditing(e)}>
                    <span className="grow" style={{ minWidth: 0 }}>
                      <span className="bold clamp-2" style={{ display: 'block', fontSize: 15 }}>{entryName(e, basic, dataLang())}</span>
                      <span className="small muted">{[...(e.ref?.kind === 'quick' ? [t('A mano', 'By hand')] : [nb(`${g(e.grams)} g`)]), ...(proteinOnly || (e.ref?.kind === 'quick' && !v.p) ? [] : [nb(`${g(v.p)} ${t('g prot.', 'g prot.')}`)])].join(' · ')}</span>
                    </span>
                    {proteinOnly ? <strong className="food-kcal">{g(v.p)}<small> {t('g prot.', 'g prot.')}</small></strong> : <strong className="food-kcal">{int(v.kcal)}<small> kcal</small></strong>}
                  </button>
                )
              })}
              {yesterdayItems.length > 0 && (
                <button className="list-row" onClick={() => copyFrom(meal, shiftDay(day, -1))}>
                  <RotateCcw size={18} />
                  <span className="grow food-row-text">
                    <span className="bold" style={{ display: 'block', fontSize: 15 }}>{day === today ? t('Repetir lo de ayer', "Repeat yesterday's") : t('Repetir lo del día anterior', 'Repeat the previous day')}</span>
                    <span className="small muted clamp-1" style={{ display: 'block' }}>{yesterdayItems.map((x) => entryName(x, basic, dataLang())).join(', ')}</span>
                    <span className="small muted" style={{ display: 'block' }}>
                      {[yesterdayItems.length === 1 ? t('1 alimento', '1 food') : t(`${yesterdayItems.length} alimentos`, `${yesterdayItems.length} foods`),
                        ...(proteinOnly ? [] : [`${int(yesterdaySums.kcal)} kcal`]), `${g(yesterdaySums.p)} ${t('g prot.', 'g prot.')}`].map(nb).join(' · ')}
                    </span>
                  </span>
                </button>
              )}
              {proposals[meal] && (
                <Proposal dish={proposals[meal]!.dish} meal={meal} day={day} target={targets[meal]!} items={proposals[meal]!.items} proteinOnly={proteinOnly}
                  others={pending.filter((m) => m !== meal).map((m) => plan!.meals[m]!.dish)} dishes={dishes} onDone={showToast} />
              )}
              <button className="list-row accent" onClick={() => setAdding(meal)}><Plus size={20} /> {t('Añadir', 'Add')}</button>
              {items.length >= 2 && !data.nutrition.meals.some((m) => m.items.length === items.length && m.items.every((x, i) => x.name === items[i].name)) && (
                <button className="list-row small muted" onClick={() => saveMeal(meal)}><Star size={18} aria-hidden="true" /> {t('Guardar como comida para repetirla otro día', 'Save as a meal to repeat it another day')}</button>
              )}
            </div>
          </section>
        )
      })}

      {/* Agua, ayuno y suplementos, debajo: arriba empujaban las comidas fuera de la primera pantalla. */}
      {day <= today && <WaterCard day={day} goal={waterGoal(baseGoals?.sex)} />}
      {day === today && data.settings.fasting && <FastCard />}
      {day <= today && !!data.settings.supplements?.length && <SupplementsCard day={day} onEdit={() => setHabits(true)} />}

      {entries.length > 0 && (
        <div className="day-actions">
          {day < today && <button className="btn secondary btn-sm" onClick={() => copyDay(today)}>{t('Copiar a hoy', 'Copy to today')}</button>}
          {day === today && <button className="btn secondary btn-sm" onClick={() => copyDay(tomorrow)}>{t('Copiar a mañana', 'Copy to tomorrow')}</button>}
          <button className="btn secondary btn-sm" onClick={() => setDayMenu(true)}>{t('Más', 'More')}</button>
        </div>
      )}

      <details className="list-footer food-sources">
        <summary>{t('Fuentes de los datos', 'Data sources')}</summary>
        <p style={{ margin: '6px 0 0' }}>
        {t('Alimentos básicos: tabla CIQUAL de la ANSES (Francia, Licence Ouverte 2.0), con las calorías calculadas como en las etiquetas de la UE. Productos de supermercado: base de datos de alimentos y bebidas comercializados en España en 2022 de la AESAN (actualizada el 29/09/2026) y Open Food Facts (ODbL). Son valores orientativos, no consejo médico.',
          'Basic foods: ANSES CIQUAL table (France, Licence Ouverte 2.0), with calories calculated as on EU labels. Supermarket products: AESAN database of food and drinks sold in Spain in 2022 (updated 29/09/2026) and Open Food Facts (ODbL). Values are approximate, not medical advice.')}
        </p>
      </details>

      {dayMenu && (
        <ActionSheet title={dayLabel} onClose={() => setDayMenu(false)} options={[
          ...(entries.length && day !== today ? [{ label: t('Copiar este día a hoy', 'Copy this day to today'), onSelect: () => copyDay(today) }] : []),
          ...(entries.length && day !== tomorrow ? [{ label: t('Copiar este día a mañana', 'Copy this day to tomorrow'), onSelect: () => copyDay(tomorrow) }] : []),
          ...(entries.length ? [{ label: t('Compartir este día', 'Share this day'), onSelect: () => void shareDay() }] : []),
          ...(baseGoals && dishes.length ? [{ label: t('Menú de la semana', 'Menu for the week'), onSelect: () => setWeekMenu(true) }] : []),
          { label: t('Lista de la compra de la semana', 'Shopping list for the week'), onSelect: () => setWeekShopping(true) },
          { label: t('Elegir y renombrar las comidas', 'Choose and rename meals'), onSelect: () => setMealsSheet(true) },
          { label: t('Suplementos y ayuno', 'Supplements and fasting'), onSelect: () => setHabits(true) },
          { label: t('Guardar esta semana como semana tipo', 'Save this week as my usual week'), onSelect: saveWeek },
          ...(data.nutrition.week ? [{ label: t('Borrar la semana tipo', 'Delete my usual week'), destructive: true, onSelect: () => withUndo(t('Semana tipo borrada', 'Usual week deleted'), () => update((d) => { delete d.nutrition.week })) }] : []),
        ]} />
      )}
      {planMenu && (
        <ActionSheet title={day === today ? t('Menú propuesto para hoy', "Today's suggested menu") : t('Menú propuesto para mañana', "Tomorrow's suggested menu")} onClose={() => setPlanMenu(false)} options={[
          ...(pending.length ? [{ label: t('Lista de la compra', 'Shopping list'), onSelect: () => setShopping(true) }] : []),
          { label: t('Rehacer el menú', 'Redo the menu'), onSelect: newPlan },
          { label: t('Quitar el menú', 'Remove the menu'), destructive: true, onSelect: () => setPlan() },
        ]} />
      )}
      {mealMenu && (() => {
        const meal = mealMenu
        const yesterday = shiftDay(day, -1)
        const fromYesterday = data.nutrition.entries.filter((e) => e.day === yesterday && e.meal === meal).length
        const here = entries.filter((e) => e.meal === meal)
        return (
          <ActionSheet title={mealLabel(meal)} onClose={() => setMealMenu(undefined)} options={[
            { label: t('Añadir alimento', 'Add food'), onSelect: () => setAdding(meal) },
            ...(fromYesterday ? [{ label: day === today ? t(`Repetir lo de ayer (${fromYesterday})`, `Repeat yesterday's (${fromYesterday})`) : t(`Repetir lo del día anterior (${fromYesterday})`, `Repeat the previous day (${fromYesterday})`), onSelect: () => copyFrom(meal, yesterday) }] : []),
            ...(here.length ? [{ label: t('Guardar como comida', 'Save as a meal'), onSelect: () => saveMeal(meal) }] : []),
            ...(here.length ? [{
              label: t('Vaciar', 'Clear'), destructive: true, onSelect: () => withUndo(t(`${mealLabel(meal)} vaciada`, `${mealLabel(meal)} cleared`), () => update((d) => {
                d.nutrition.entries = d.nutrition.entries.filter((e) => !(e.day === day && e.meal === meal))
              })),
            }] : []),
          ]} />
        )
      })()}
      {adding && <AddFoodSheet day={addDay.current} meal={adding} goals={target} onClose={() => setAdding(undefined)} onAdded={(text) => showToast(text)} />}
      {editing && <EntrySheet entry={editing} day={entries} goals={target} onClose={() => setEditing(undefined)} />}
      {goals && <GoalsSheet onClose={() => setGoals(false)} />}
      {shopping && <ShoppingSheet items={Object.values(proposals).flatMap((x) => x?.items ?? [])} title={day === today ? t('Compra para hoy', 'Shopping for today') : t('Compra para mañana', 'Shopping for tomorrow')} onClose={() => setShopping(false)} onCopied={() => showToast(t('Lista copiada', 'List copied'))} />}
      {mealsSheet && <MealsSheet onClose={() => setMealsSheet(false)} />}
      {habits && <HabitsSheet onClose={() => setHabits(false)} />}
      {weekMenu && baseGoals && <WeekMenuSheet dishes={dishes} goals={baseGoals} opts={goalOpts} onClose={() => setWeekMenu(false)} onCopied={() => showToast(t('Lista copiada', 'List copied'))} />}
      {weekShopping && (() => {
        // Con semana tipo, sus 7 días; si no, lo que comiste los últimos 7 días (para repetirlo).
        const usual = data.nutrition.week
        const items = usual ? Object.values(usual.days).flatMap((d) => d ?? [])
          : data.nutrition.entries.filter((e) => e.day < today && e.day >= shiftDay(today, -7))
        return (
          <ShoppingSheet title={t('Compra de la semana', 'Shopping for the week')}
            items={items.filter((x) => x.ref?.kind !== 'quick').map((x) => ({ key: x.name, name: entryName(x, basic, dataLang()), grams: x.grams }))}
            note={usual ? t('Cantidades de tu semana tipo (los 7 días). El peso es el del alimento tal como se llama: «cocido» o «hecho», ya cocinado; «crudo», sin cocinar.', 'Amounts from your usual week (all 7 days). Weights match the food name: "cooked" means after cooking, "raw" before.')
              : t('No tienes semana tipo: son las cantidades de lo que comiste los últimos 7 días. Puedes guardar una semana como semana tipo en este mismo menú.', 'You have no usual week: these are the amounts you ate over the last 7 days. You can save a week as your usual week from this same menu.')}
            onClose={() => setWeekShopping(false)} onCopied={() => showToast(t('Lista copiada', 'List copied'))} />
        )
      })()}
      {month && baseGoals && <MonthSheet goals={baseGoals} opts={goalOpts} onClose={() => setMonth(false)} onPick={(d) => { setDay(d); setMonth(false) }} />}
      {toast}
    </div>
  )
}

/** Calorías del día frente al objetivo y los tres macronutrientes. */
function DaySummary({ totals, entries, goals, base, day, canMark }: { totals: Per100; entries: FoodEntry[]; goals: NutritionGoals & { carried?: number; training?: boolean; shift?: number }; base: NutritionGoals; day: string; canMark: boolean }) {
  // Hoy sin entreno: con la semana ya cumplida es un día de descanso, no un entreno que falta (ver weekDone).
  const data = useData()
  const fiber = dayFiber(entries)
  // Hoy sin entreno todavía: se puede marcar que vas a entrenar para tener ya el objetivo de entreno.
  const mark = (on: boolean) => update((d) => {
    // Más de un año: con 60 días, marcar uno cambiaba el resumen de los meses anteriores.
    const keep = shiftDay(dayKey(), -400)
    d.nutrition.trainingDays = [...(d.nutrition.trainingDays ?? []).filter((x) => x !== day && x >= keep), ...(on ? [day] : [])]
    d.nutrition.restDays = [...(d.nutrition.restDays ?? []).filter((x) => x !== day && x >= keep), ...(on ? [] : [day])]
  })
  const left = goals.kcal - totals.kcal
  const pct = (v: number, total: number) => (total > 0 ? Math.min(100, (v / total) * 100) : 0)
  if (goals.proteinOnly) {
    const missing = goals.protein - totals.p
    return (
      <div className="card food-summary food-poster">
        <div className="food-kcal-row">
          <span>
            <strong className="food-big">{g(totals.p)}</strong>
            <span className="muted"> / {int(goals.protein)} g {t('de proteína', 'of protein')}</span>
          </span>
        </div>
        <div className={missing > 0 ? 'food-bar' : 'food-bar hit'} role="progressbar" aria-label={t('Proteína del día', 'Protein today')} aria-valuemin={0} aria-valuemax={goals.protein} aria-valuenow={Math.round(totals.p)}>
          <div style={{ transform: `scaleX(${pct(totals.p, goals.protein) / 100})` }} />
        </div>
        <span className="small muted food-left">{missing > 0 ? t(`Te quedan ${g(missing)} g`, `${g(missing)} g left`) : t('Objetivo cumplido', 'Goal reached')}</span>
      </div>
    )
  }
  const macros = [
    { label: t('Proteína', 'Protein'), value: totals.p, goal: goals.protein },
    { label: t('Hidratos', 'Carbs'), value: totals.c, goal: goals.carbs },
    { label: t('Grasa', 'Fat'), value: totals.f, goal: goals.fat },
  ]
  return (
    <>
    <div className="card food-summary food-poster">
      <div className="food-kcal-row">
        <span>
          <strong className="food-big">{int(totals.kcal)}</strong>
          <span className="muted"> / {int(goals.kcal)} kcal</span>
        </span>
        {(() => {
          // Al perder grasa, de dónde sale el objetivo: antes solo se veía en el diálogo del objetivo.
          const n = data.settings.nutrition
          const burn = n && n.aim === 'lose' ? maintenanceKcal(n) : undefined
          return burn && burn > base.kcal + 30
            ? <span className="small muted">{t(`Objetivo: tu gasto estimado (${int(burn)} kcal) menos ${int(burn - base.kcal)}, un déficit del ${Math.round((1 - base.kcal / burn) * 100)} %.`, `Goal: your estimated burn (${int(burn)} kcal) minus ${int(burn - base.kcal)}, a ${Math.round((1 - base.kcal / burn) * 100)}% deficit.`)}</span>
            : null
        })()}
        {goals.training !== undefined && Math.abs(goals.shift ?? 0) >= 400 && (
          <span className="tiny muted">{t('La diferencia es grande porque cuenta lo que gasta cada entreno; la semana suma lo mismo que tu objetivo.', 'The gap is big because it counts what each workout burns; the week adds up to your goal.')}</span>
        )}
        {goals.training !== undefined && (
          <span className="day-kind small">
            {/* Respecto a qué: el objetivo de un día normal (el que pusiste), no solo «−200». */}
            <span className="muted">{Math.abs(goals.shift ?? 0) < 30
              // Sin diferencia: salía «−-0 kcal» en los días sin entreno.
              ? goals.training
                ? t(`Día de entreno: sin cambio sobre tus ${int(base.kcal)} kcal`, `Training day: no change from your ${int(base.kcal)} kcal`)
                : t(`Día sin entreno: sin cambio sobre tus ${int(base.kcal)} kcal`, `No workout: no change from your ${int(base.kcal)} kcal`)
              : goals.training
              // Con «Lo que gastas», un entreno corto puede quedar por debajo de tu gasto medio: «+-200» no tenía sentido.
              ? (goals.shift ?? 0) >= 0
                ? t(`Día de entreno: +${int(goals.shift ?? 0)} kcal sobre tus ${int(base.kcal)}`, `Training day: +${int(goals.shift ?? 0)} kcal over your ${int(base.kcal)}`)
                : t(`Día de entreno: −${int(-(goals.shift ?? 0))} kcal de tus ${int(base.kcal)}`, `Training day: −${int(-(goals.shift ?? 0))} kcal from your ${int(base.kcal)}`)
              : day === dayKey()
                ? (weekDone(data) || dayPlan(data.settings)?.today === false
                  ? t(`Hoy, día de descanso: −${int(-(goals.shift ?? 0))} kcal de tus ${int(base.kcal)}`, `Today, rest day: −${int(-(goals.shift ?? 0))} kcal from your ${int(base.kcal)}`)
                  // Rutinas puede decir «te toca hoy»: aquí se explica que cuenta como descanso hasta entrenar o marcarlo.
                  : t(`Sin entreno aún hoy: −${int(-(goals.shift ?? 0))} kcal de tus ${int(base.kcal)}. Si vas a entrenar, márcalo.`, `No workout yet today: −${int(-(goals.shift ?? 0))} kcal from your ${int(base.kcal)}. If you are training, mark it.`))
                : t(`Día de descanso: −${int(-(goals.shift ?? 0))} kcal de tus ${int(base.kcal)}`, `Rest day: −${int(-(goals.shift ?? 0))} kcal from your ${int(base.kcal)}`)}
              {/* La cifra del anillo es la de hoy: sin esto se veían tres metas distintas (2310, 2500 y 2750). */}
              {Math.abs(goals.shift ?? 0) >= 30 ? (day === dayKey() ? t(` → hoy ${int(goals.kcal)} kcal`, ` → today ${int(goals.kcal)} kcal`) : t(` → ese día ${int(goals.kcal)} kcal`, ` → that day ${int(goals.kcal)} kcal`)) : ''}</span>
          </span>
        )}
        {!!goals.carried && <span className="small muted">{day > dayKey()
          ? t(`${int(goals.carried)} kcal menos: hoy llevas más de tu objetivo.`, `${int(goals.carried)} kcal less: you are over your goal today.`)
          : t(`${int(goals.carried)} kcal menos: el día anterior te pasaste.`, `${int(goals.carried)} kcal less: you went over the day before.`)}</span>}
      </div>
      {/* La barra del día, en un anillo a la derecha de la cifra: otra composición que las demás pantallas. */}
      <div className={`food-ring ${left < 0 ? 'over' : ''}`} role="progressbar" aria-label={t('Calorías del día', 'Calories today')} aria-valuemin={0} aria-valuemax={goals.kcal} aria-valuenow={Math.round(totals.kcal)} style={{ '--p': `${pct(totals.kcal, goals.kcal)}%` } as CSSProperties}>
        {/* Dentro del anillo: el porcentaje y, si te pasas, las kcal de más (el color solo no distinguía el exceso). */}
        <span aria-hidden="true">{left < 0 ? `+${int(-left)}` : `${Math.round(pct(totals.kcal, goals.kcal))}%`}</span>
      </div>
      <span className={`small food-left ${left < 0 ? 'over' : 'muted'}`}>
        {/* Sin nada apuntado, «Te quedan 2340 kcal» repetía la cifra de arriba (y la proteína ya sale en su columna). */}
        {totals.kcal === 0 ? null : <>
          {left >= 0 ? t(`Te quedan ${int(left)} kcal`, `${int(left)} kcal left`) : t(`${int(-left)} kcal de más`, `${int(-left)} kcal over`)}
          {goals.protein > totals.p ? t(` y ${g(goals.protein - totals.p)} g de proteína`, ` and ${g(goals.protein - totals.p)} g of protein`) : t(' · proteína cumplida', ' · protein reached')}
        </>}
      </span>
      <div className="food-macros">
        {macros.map((m) => (
          <div key={m.label}>
            <span className="tiny muted">{m.label}</span>
            <span className="food-macro-value"><strong>{g(m.value)}</strong><span className="muted"> / {int(m.goal)} g</span></span>
            {/* 18: pasarse (más de un 10 %) se distingue de cumplirlo; la proteína de más no es un exceso. */}
            <div className={`food-bar thin ${m.goal > 0 && m.value > m.goal * 1.1 && m.label !== t('Proteína', 'Protein') ? 'over' : ''} ${m.goal > 0 && m.value >= m.goal && m.label === t('Proteína', 'Protein') ? 'hit' : ''}`} aria-hidden="true"><div style={{ transform: `scaleX(${pct(m.value, m.goal) / 100})` }} /></div>
          </div>
        ))}
      </div>
    </div>
    {/* El botón del entreno de hoy y la fibra, fuera del cartel y en la misma fila para no gastar dos. */}
    <div className="food-under">
    {/* El botón y su nota, en un solo bloque (antes, dos líneas sueltas más). */}
    {canMark && goals.training !== undefined && <div className="food-mark"><button className="link-btn small muted" onClick={() => mark(!goals.training)}>{day === dayKey()
              // Verbos de acción: «Hoy no entreno» junto a «Día de entreno: +250» parecía decir lo contrario de lo que había arriba.
              ? (goals.training ? t('Quitar entreno de hoy', 'Remove today’s workout') : t('Marcar entreno de hoy', 'Mark today as a workout'))
              : (goals.training ? t('Quitar entreno de mañana', 'Remove tomorrow’s workout') : t('Marcar entreno de mañana', 'Mark tomorrow as a workout'))}</button>
    {/* Un día marcado a mano mueve la media de la semana respecto a tu objetivo: se dice, para que no parezca un error. */}
    {(data.nutrition.trainingDays?.includes(day) || data.nutrition.restDays?.includes(day)) && (
      <span className="tiny muted">{t('Marcado a mano: la media de la semana se mueve un poco sobre tu objetivo.', 'Set by hand: your weekly average shifts a little from your goal.')}</span>
    )}</div>}
    {/* Fibra, azúcares y sal fuera del cartel y en una sola línea (antes, una tarjeta casi vacía con una nota larga). */}
      {totals.kcal > 0 && (() => {
        const sugar = dayOptional(entries, 'sugar'), salt = dayOptional(entries, 'salt')
        const missing = Math.max(fiber.missing, sugar.missing, salt.missing)
        return (
          <details className="day-extras small">
            <summary>{t('Fibra, azúcares y sal', 'Fibre, sugars and salt')}</summary>
            <span><span className="muted">{t('Fibra', 'Fibre')}</span> <strong>{g(fiber.g)}</strong><span className="muted"> / {FIBER_GOAL} g</span></span>
            <span title={t('Los azúcares incluyen los de la fruta y la leche.', 'Sugars include those in fruit and milk.')}><span className="muted">{t('Azúcares', 'Sugars')}</span> <strong>{g(sugar.g)} g</strong></span>
            <span className={salt.g > SALT_MAX ? 'over' : ''}><span className="muted">{t('Sal', 'Salt')}</span> <strong>{editable(Math.round(salt.g * 10) / 10)}</strong><span className="muted"> / {SALT_MAX} g {t('máx.', 'max')}</span></span>
            {missing > 0 && <span className="tiny muted day-extras-note">{t(`Sin contar los alimentos sin el dato (${missing}). Los azúcares incluyen los de la fruta y la leche.`, `Not counting foods without the data (${missing}). Sugars include those in fruit and milk.`)}</span>}
          </details>
        )
      })()}
    </div>
    </>
  )
}

/**
 * Menú de los próximos 7 días (con el objetivo de cada día: entreno o descanso), para organizar la
 * semana o cocinar en tuppers el domingo, con la lista de la compra de todo. Otro toque, otro menú.
 */
function WeekMenuSheet({ dishes, goals, opts, onClose, onCopied }: { dishes: Dish[]; goals: NutritionGoals; opts: DayGoalOptions; onClose: () => void; onCopied: () => void }) {
  const data = useData()
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 2 ** 31))
  const [shopping, setShopping] = useState(false)
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const day = shiftDay(dayKey(), i)
    const target = goalsForDay(goals, data.nutrition.entries, day, opts)
    const targets = mealTargets(target, [], planMeals())
    const plan = makePlan(dishes, data.nutrition, day, seed + i, targets)
    const meals = planMeals().flatMap((m) => {
      const dish = dishes.find((x) => x.id === plan.meals[m]?.dish)
      return dish && targets[m] ? [{ meal: m, dish, items: fitDish(dish, targets[m]!) }] : []
    })
    return { day, target, meals }
  }), [dishes, goals, opts, seed, data.nutrition])
  if (shopping) {
    return <ShoppingSheet title={t('Compra para la semana', 'Shopping for the week')} items={days.flatMap((d) => d.meals.flatMap((m) => m.items))}
      note={t('Cantidades del menú de los 7 días. El peso es el del alimento tal como se llama: «cocido» o «hecho», ya cocinado; «crudo», sin cocinar.', 'Amounts for the 7-day menu. Weights match the food name: "cooked" means after cooking, "raw" before.')}
      onClose={() => setShopping(false)} onCopied={onCopied} />
  }
  return (
    <Sheet title={t('Menú de la semana', 'Menu for the week')} onClose={onClose} right={<button className="nav-btn" onClick={onClose}>{t('Cerrar', 'Close')}</button>}
      footer={<div className="row" style={{ gap: 8 }}>
        <button className="btn secondary grow" onClick={() => setSeed(seed + 7)}><Shuffle size={17} /> {t('Otro menú', 'Another menu')}</button>
        <button className="btn primary grow" onClick={() => setShopping(true)}>{t('Lista de la compra', 'Shopping list')}</button>
      </div>}>
      <span className="small muted">{t('Con tu objetivo de cada día. Aprende de lo que apuntas, como el menú del día; para apuntarlo, usa «Proponme el menú» cada día.', 'Based on your goal for each day. It learns from what you log, like the daily menu; to log it, use "Suggest a menu" each day.')}</span>
      {days.map((d) => (
        <Card key={d.day} title={`${longDay(fromDayKey(d.day))}${d.target.training ? t(' · entreno', ' · training') : ''}`}>
          {d.meals.map((m) => (
            <div key={m.meal} className="row between small" style={{ gap: 8, alignItems: 'flex-start' }}>
              <span className="muted" style={{ width: 82, flexShrink: 0 }}>{mealLabel(m.meal)}</span>
              <span className="grow">{m.items.map((i) => `${i.name} ${g(i.grams)} g`).join(', ')}</span>
            </div>
          ))}
          <span className="tiny muted">{`${int(d.meals.reduce((n, m) => n + m.items.reduce((k, i) => k + (i.per100.kcal * i.grams) / 100, 0), 0))} kcal · ${t('objetivo', 'goal')} ${int(d.target.kcal)}`}</span>
        </Card>
      ))}
    </Sheet>
  )
}

/** Plato propuesto para una comida: se apunta de un toque, se cambia por otro o se le quitan alimentos. */
function Proposal({ dish, meal, day, target, items, proteinOnly, others, dishes, onDone }: {
  dish: Dish
  meal: MealKey
  day: string
  target: { kcal: number; p: number }
  items: ReturnType<typeof fitDish>
  proteinOnly: boolean
  /** Platos de las otras comidas pendientes, para no repetir el principal al cambiar. */
  others: string[]
  dishes: Dish[]
  onDone: (text: string) => void
}) {
  const data = useData()
  const v = dayTotals(items)
  const accept = () => {
    update((d) => {
      d.nutrition.entries.push(...items.map((i, n) => ({ id: uid(), day, meal, name: i.name, grams: i.grams, per100: i.per100, ...(i.ref ? { ref: i.ref } : {}), at: Date.now() + n })))
      d.nutrition.prefs = rateDish(d.nutrition.prefs, dish.id, true)
    })
    onDone(t(`Apuntado: ${mealLabel(meal)}`, `${mealLabel(meal)} logged`))
  }
  const other = () => {
    const plan = planFor(data.nutrition, day)
    const slot = plan?.meals[meal]
    const skipped = [...(slot?.skipped ?? []), dish.id]
    const avoid = new Set(others.map((id) => dishes.find((d) => d.id === id)?.items.find((i) => i.role === 'p')?.key).filter((k): k is string => !!k))
    const next = pickDish(dishes, meal, { seed: plan?.seed ?? 0, day, prefs: rateDish(data.nutrition.prefs, dish.id, false), usual: usualFoods(data.nutrition.entries, day)[meal], skip: skipped, avoid, target })
    update((d) => {
      d.nutrition.prefs = rateDish(d.nutrition.prefs, dish.id, false)
      // Cuando ya no quedan platos sin ver, se vuelve a empezar.
      const p = planFor(d.nutrition, day)
      if (p && next) p.meals[meal] = { dish: next.id, skipped: next.id === dish.id || dishes.filter((x) => x.meal === meal).every((x) => skipped.includes(x.id)) ? [] : skipped }
    })
  }
  const remove = (key: string) => {
    if (items.length <= 1) return other()
    update((d) => {
      const slot = planFor(d.nutrition, day)?.meals[meal]
      if (slot) slot.removed = [...(slot.removed ?? []), key]
      d.nutrition.prefs = rateRemoved(d.nutrition.prefs, key)
    })
  }
  return (
    <div className="proposal">
      <div className="proposal-head">
        <span className="grow" style={{ minWidth: 0 }}>
          <span className="tiny muted bold proposal-kicker">{dish.mine ? t('De lo que sueles comer', 'From what you usually eat') : t('Propuesta', 'Suggestion')}</span>
          <span className="bold clamp-2" style={{ display: 'block', fontSize: 15 }}>{dish.mine ? items.map((i) => i.name).join(', ') : dish.name}</span>
        </span>
        <strong className="food-kcal">{proteinOnly ? <>{g(v.p)}<small> {t('g prot.', 'g prot.')}</small></> : <>{int(v.kcal)}<small> kcal</small></>}</strong>
      </div>
      {/* Plegado: una línea con los alimentos; al abrir, sus gramos, quitarlos y los macros. */}
      <details className="proposal-more">
        <summary>
          <span className="clamp-1 small muted">{items.map((i) => i.name).join(', ')}</span>
          <span className="small bold">{t('Ver y cambiar', 'View and edit')}</span>
        </summary>
        <ul className="proposal-items">
          {items.map((i) => (
            <li key={i.key}>
              <span className="grow" style={{ minWidth: 0 }}>{i.name} <span className="muted">{nb(`${g(i.grams)} g`)}</span></span>
              <button className="icon-btn proposal-remove" onClick={() => remove(i.key)} aria-label={t(`Quitar ${i.name}`, `Remove ${i.name}`)}><X size={16} /></button>
            </li>
          ))}
        </ul>
        {!proteinOnly && <span className="small muted">{[`${g(v.p)} ${t('g prot.', 'g prot.')}`, `${g(v.c)} g ${t('hidratos', 'carbs')}`, `${g(v.f)} g ${t('grasa', 'fat')}`].map(nb).join(' · ')}</span>}
      </details>
      <div className="proposal-actions">
        <button className="btn secondary btn-sm" onClick={accept}><Check size={17} /> {t('Apuntar', 'Log it')}</button>
        <button className="btn secondary btn-sm" onClick={other}><Shuffle size={16} /> {t('Otra opción', 'Another option')}</button>
      </div>
    </div>
  )
}
