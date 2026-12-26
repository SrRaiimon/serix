import { HeartPulse } from 'lucide-react'
import { useState } from 'react'
import { Segmented, Sheet } from '../components/ui'
import { editable, fromKg, int, parseDecimal, startOfDay, uid } from '../lib/format'
import { t } from '../lib/i18n'
import { ADULT, ACTIVITY, adjustGoals, AIMS, CARRY_OVER_MAX, clampAdjust, computeGoals, dayFloor, maintenanceKcal, proteinReference, underweight, trainingShift, latestWeight, MIN_KCAL, defaultProteinPerKg, PROTEIN_PER_KG, activeMeals, type Aim, type Sex } from '../lib/nutrition'
import { update, updateSettings, useData } from '../lib/store'
import { fillBodyweights } from '../lib/bodyweight'
import { reminderTime } from '../lib/foodReminders'

// Objetivo de calorías y macros (Comidas → Objetivo y la bienvenida): aparte de Food.tsx, que pasaba de 2000 líneas.

export function GoalsSheet({ onClose }: { onClose: () => void }) {
  const data = useData()
  const saved = data.settings.nutrition
  const defaultAim: Aim = data.settings.goal === 'fatLoss' ? 'lose' : data.settings.goal === 'hypertrophy' ? 'gain' : 'keep'
  // Sin elegir de entrada: es un dato tuyo y no se da por hecho.
  const [sex, setSex] = useState<Sex | undefined>(saved?.sex)
  const [age, setAge] = useState(saved?.age ?? data.settings.age ? String(saved?.age ?? data.settings.age) : '')
  const [height, setHeight] = useState(saved?.heightCm ?? data.settings.heightCm ? String(saved?.heightCm ?? data.settings.heightCm) : '')
  // Primero la última pesada: con el peso del cálculo anterior, «Guardar» apuntaba como de hoy uno antiguo.
  const [initialWeight] = useState(() => {
    const last = latestWeight(data.measurements) ?? saved?.weightKg
    return last ? editable(Math.round(fromKg(last, 'kg') * 10) / 10) : ''
  })
  const [weightText, setWeightText] = useState(initialWeight)
  // «Poco activo» de partida: con «Activo» a quien empieza le salían unas 300 kcal de más (y el ajuste de las semanas ya sube si hace falta).
  const [activity, setActivity] = useState(saved?.activity ?? (data.settings.days >= 6 ? 1.725 : data.settings.days >= 4 ? 1.55 : 1.375))
  const [chosenAim, setAim] = useState<Aim>(saved?.aim ?? defaultAim)
  const [manual, setManual] = useState(!!saved && saved.sex === undefined)
  const [proteinOnly, setProteinOnly] = useState(saved?.proteinOnly === true)
  const [perKg, setPerKg] = useState(saved?.proteinPerKg)
  const [carry, setCarry] = useState(data.settings.nutritionCarryOver !== false)
  const [split, setSplit] = useState(data.settings.nutritionTrainingSplit !== false)
  const [burned, setBurned] = useState(data.settings.nutritionBurned === true)
  const [vegetarian, setVegetarian] = useState(data.settings.nutritionVegetarian === true)
  const [remind, setRemind] = useState(data.settings.foodReminders === true)
  const [permission, setPermission] = useState(() => (typeof Notification !== 'undefined' ? Notification.permission : 'default'))
  const [own, setOwn] = useState({ kcal: saved ? String(saved.kcal) : '', protein: saved ? String(saved.protein) : '', carbs: saved ? String(saved.carbs) : '', fat: saved ? String(saved.fat) : '' })

  const a = parseDecimal(age), h = parseDecimal(height), w = parseDecimal(weightText)
  // Con menos de 18 no se puede elegir «Perder grasa»: salía marcada con textos que se contradecían.
  const underAge = !manual && a !== null && a < ADULT
  // Ni con bajo peso (índice de masa corporal por debajo de 18,5).
  const lowWeight = !manual && !underAge && h !== null && h >= 120 && h <= 230 && w !== null && w >= 30 && underweight({ weightKg: w, heightCm: h })
  const noLose = underAge || lowWeight
  const aim: Aim = noLose && chosenAim === 'lose' ? 'keep' : chosenAim
  const perKgValue = perKg ?? defaultProteinPerKg(aim)
  const ready = sex !== undefined && a !== null && a >= 14 && a <= 100 && h !== null && h >= 120 && h <= 230 && w !== null && w >= 30 && w <= 300
  const computed = ready ? computeGoals({ sex: sex!, age: a!, heightCm: h!, weightKg: w!, activity, aim, ...(perKg ? { proteinPerKg: perKg } : {}) }) : undefined
  const ownGoals = (() => {
    const kcal = parseDecimal(own.kcal), protein = parseDecimal(own.protein), carbs = parseDecimal(own.carbs), fat = parseDecimal(own.fat)
    return kcal && kcal >= 800 && kcal <= 8000 && [protein, carbs, fat].every((x) => x !== null && x >= 0 && x <= 1000)
      ? { kcal, protein: protein!, carbs: carbs!, fat: fat! } : undefined
  })()
  // El ajuste según el peso se mantiene al recalcular (se puede quitar).
  const [keepAdjust, setKeepAdjust] = useState(true)
  // Solo con el mismo objetivo (un −150 de perder grasa no se arrastra a ganar músculo) y sin bajar del suelo.
  const fitted = saved?.adjust && saved.aim === aim && computed ? clampAdjust(computed, saved.adjust) : 0
  const adjust = keepAdjust ? fitted : 0
  const result = manual ? ownGoals : computed && adjust ? adjustGoals(computed, adjust) : computed
  // La proteína por kilo que sale de verdad (con su tope) y si no hay déficit posible al perder grasa.
  const reference = ready ? proteinReference(w!, h!) : 0
  const realPerKg = computed && reference ? Math.round((computed.protein / reference) * 10) / 10 : perKgValue
  const capped = !!computed && realPerKg < perKgValue - 0.05
  const maintenance = computed && maintenanceKcal(computed)
  const noDeficit = aim === 'lose' && !!computed && !!maintenance && computed.kcal >= maintenance - 50
  // Por debajo de un 10 % de déficit se pierde muy despacio: se dice (con el suelo de calorías pasaba sin aviso).
  const smallDeficit = aim === 'lose' && !noDeficit && !!computed && !!maintenance && computed.kcal > maintenance * 0.9
  // Avisos de salud sobre lo que va a guardarse: pocas calorías, o perder grasa con un peso ya saludable.
  const healthyWeight = aim === 'lose' && ready && w! / (h! / 100) ** 2 < 25
  const veryLow = !manual && aim === 'lose' && !noDeficit && !!result && result.kcal <= MIN_KCAL[sex!] + 100
  const manualLow = manual && !!ownGoals && ownGoals.kcal < MIN_KCAL.f
  const save = () => {
    if (!result) return
    updateSettings({ nutrition: { ...result, ...(proteinOnly ? { proteinOnly: true } : {}) }, nutritionCarryOver: carry, nutritionTrainingSplit: split, nutritionBurned: (split && burned) || undefined, nutritionVegetarian: vegetarian || undefined, foodReminders: remind || undefined })
    // El menú ya propuesto puede llevar carne o pescado: se quita para proponer otro.
    if (vegetarian && !data.settings.nutritionVegetarian) update((d) => { d.nutrition.plans = [] })
    // El peso escrito aquí cuenta como la pesada de hoy: antes Inicio lo volvía a preguntar un minuto después.
    if (!manual && ready && w !== null && weightText !== initialWeight) {
      const today = startOfDay(Date.now()).getTime()
      update((d) => {
        if (!d.measurements.some((m) => m.weight !== undefined && m.date >= today)) d.measurements.push({ id: uid(), date: Date.now(), weight: w })
      })
      fillBodyweights()
    }
    onClose()
  }
  const numberRow = (label: string, value: string, set: (v: string) => void, unit: string) => (
    <label className="list-row">
      <span className="grow">{label}</span>
      <input inputMode="decimal" placeholder="–" style={{ textAlign: 'right', width: 80, minHeight: 44, fontSize: 17 }} value={value} onChange={(e) => set(e.target.value)} aria-label={label} />
      <span className="muted" style={{ width: 36 }}>{unit}</span>
    </label>
  )

  return (
    <Sheet title={t('Objetivo diario', 'Daily goal')} onClose={onClose}
      left={<button className="nav-btn" onClick={onClose}>{t('Cancelar', 'Cancel')}</button>}
      footer={<>
        {/* Con todo relleno menos esto, el botón se quedaba apagado sin decir por qué. */}
        {!manual && sex === undefined && a !== null && h !== null && w !== null && <p className="tiny muted" style={{ margin: '0 0 6px', textAlign: 'center' }}>{t('Falta elegir Hombre o Mujer.', 'Choose Male or Female.')}</p>}
        {!result && !manual && sex !== undefined && (age.trim() || height.trim() || weightText.trim()) && <p className="tiny muted" role="alert" style={{ margin: '0 0 6px', textAlign: 'center' }}>{t('Edad de 14 a 100 años, altura de 120 a 230 cm y peso de 30 a 300 kg.', 'Age from 14 to 100, height from 120 to 230 cm and weight from 30 to 300 kg.')}</p>}
        {!result && manual && (own.kcal.trim() || own.protein.trim() || own.carbs.trim() || own.fat.trim()) && <p className="tiny muted" role="alert" style={{ margin: '0 0 6px', textAlign: 'center' }}>{t('Calorías de 800 a 8000 kcal y los tres macros de 0 a 1000 g.', 'Calories from 800 to 8000 kcal and the three macros from 0 to 1000 g.')}</p>}
        <button className="btn primary block" disabled={!result} onClick={save}>{t('Guardar objetivo', 'Save goal')}</button>
      </>}>
      <p className="food-health small" style={{ margin: 0 }}>
        <HeartPulse size={16} />
        <span>{t('Es una estimación, no una pauta médica. Si estás embarazada, tienes una enfermedad o tienes o has tenido un trastorno de la conducta alimentaria, consúltalo antes con un profesional sanitario.',
          'This is an estimate, not medical advice. If you are pregnant, have an illness, or have or have had an eating disorder, talk to a health professional first.')}</span>
      </p>
      <Segmented value={manual ? 'own' : 'calc'} onChange={(v) => setManual(v === 'own')}
        options={[{ value: 'calc', label: t('Calcularlo', 'Work it out') }, { value: 'own', label: t('Escribirlo yo', 'Set my own') }]} />
      {manual ? (
        <div className="list">
          {numberRow(t('Calorías', 'Calories'), own.kcal, (v) => setOwn({ ...own, kcal: v }), 'kcal')}
          {numberRow(t('Proteína', 'Protein'), own.protein, (v) => setOwn({ ...own, protein: v }), 'g')}
          {numberRow(t('Hidratos', 'Carbs'), own.carbs, (v) => setOwn({ ...own, carbs: v }), 'g')}
          {numberRow(t('Grasa', 'Fat'), own.fat, (v) => setOwn({ ...own, fat: v }), 'g')}
        </div>
      ) : (
        <>
          <Segmented value={sex ?? ('' as Sex)} onChange={setSex} options={[{ value: 'm', label: t('Hombre', 'Male') }, { value: 'f', label: t('Mujer', 'Female') }]} />
          <p className="tiny muted" style={{ margin: 0 }}>{t('El sexo, la edad, la altura y el peso solo sirven para la fórmula del gasto diario, y se quedan en tu móvil.', 'Sex, age, height and weight are only used for the daily energy formula, and they stay on your phone.')}</p>
          <div className="list">
            {numberRow(t('Edad', 'Age'), age, setAge, t('años', 'yrs'))}
            {numberRow(t('Altura', 'Height'), height, setHeight, 'cm')}
            {numberRow(t('Peso', 'Weight'), weightText, setWeightText, 'kg')}
          </div>
          <div className="list-header">{t('Actividad', 'Activity')}</div>
          <div className="list">
            {ACTIVITY.map((x) => (
              <button key={x.value} className="list-row" onClick={() => setActivity(x.value)} aria-pressed={activity === x.value}>
                <span className="grow"><span className="bold" style={{ display: 'block' }}>{x.label()}</span><span className="small muted">{x.detail()}</span></span>
                {activity === x.value && <span className="check">✓</span>}
              </button>
            ))}
          </div>
          <div className="list-header">{t('Objetivo', 'Goal')}</div>
          <div className="list">
            {AIMS.map((x) => (
              <button key={x.id} className="list-row" onClick={() => setAim(x.id)} aria-pressed={aim === x.id} disabled={noLose && x.id === 'lose'} aria-describedby={noLose && x.id === 'lose' ? 'no-lose-note' : undefined}>
                <span className="grow"><span className="bold" style={{ display: 'block' }}>{x.label()}</span><span className="small muted">{x.detail()}</span></span>
                {aim === x.id && <span className="check">✓</span>}
              </button>
            ))}
          </div>
          {/* Junto a la opción desactivada: al final de la hoja quedaba tapado por el botón de guardar. */}
          {underAge && <p id="no-lose-note" className="list-footer" style={{ margin: 0 }}><strong>{t('Con menos de 18 años no proponemos comer menos de lo que gastas: estás creciendo. Muévete más y, si te preocupa tu peso, háblalo con tu médico.', 'Under 18 we do not suggest eating less than you burn: you are still growing. Move more and, if your weight worries you, talk to a doctor.')}</strong></p>}
          {lowWeight && <p id="no-lose-note" className="list-footer" style={{ margin: 0 }}><strong>{t('Con tu altura, tu peso está por debajo de lo saludable: no proponemos comer menos de lo que gastas. Si te preocupa tu peso o tu forma de comer, háblalo con tu médico.', 'For your height, your weight is below the healthy range: we do not suggest eating less than you burn. If your weight or the way you eat worries you, talk to a doctor.')}</strong></p>}
          <div className="list-header">{t('Proteína por kilo de peso', 'Protein per kg of body weight')}</div>
          <Segmented value={String(perKgValue)} onChange={(v) => setPerKg(Number(v))}
            options={PROTEIN_PER_KG.map((x) => ({ value: String(x), label: `${editable(x)} g` }))} />
          {capped && <p className="list-footer" style={{ margin: 0 }}>{t(`Con tus calorías sale ${editable(realPerKg)} g por kilo, menos de lo elegido: la proteína no pasa del 35 % de ellas, para dejar sitio a los hidratos.`, `With your calories it comes to ${editable(realPerKg)} g per kg, less than chosen: protein stays at 35% of them, to leave room for carbs.`)}</p>}
        </>
      )}
      {/* Lo que se aplica de verdad (`fitted`), no lo guardado: con el suelo o con otro objetivo el −150 se quedaba en el texto y no en el resultado. */}
      {!manual && !!saved?.adjust && saved.aim === aim && (
        <div className="list-row card-row">
          <span className="grow small">{fitted === 0
            ? t('El ajuste según tu peso no cabe: ya estás en tu mínimo de calorías.', 'The weight-based adjustment does not fit: you are already at your minimum calories.')
            : keepAdjust
              ? t(`Incluye ${fitted > 0 ? '+' : '−'}${int(Math.abs(fitted))} kcal del ajuste según tu peso.`, `Includes ${fitted > 0 ? '+' : '−'}${int(Math.abs(fitted))} kcal from the weight adjustment.`)
              : t('Sin el ajuste según tu peso.', 'Without the weight adjustment.')}</span>
          {fitted !== 0 && <button className="nav-btn small" onClick={() => setKeepAdjust(!keepAdjust)}>{keepAdjust ? t('Quitarlo', 'Remove it') : t('Mantenerlo', 'Keep it')}</button>}
        </div>
      )}
      {result && (
        <div className="stat-band food-band">
          <div><strong>{int(result.kcal)}</strong><span>kcal</span></div>
          <div><strong>{int(result.protein)}</strong><span>{t('Proteína g', 'Protein g')}</span></div>
          <div><strong>{int(result.carbs)}</strong><span>{t('Hidratos g', 'Carbs g')}</span></div>
          <div><strong>{int(result.fat)}</strong><span>{t('Grasa g', 'Fat g')}</span></div>
        </div>
      )}
      <div role="status">{healthyWeight && !manual && <p className="list-footer" style={{ margin: 0 }}><strong>{t('Tu peso ya es saludable para tu altura: no necesitas bajarlo. Para definir, suele ir mejor «Mantener» y entrenar fuerza.', 'Your weight is already healthy for your height: you do not need to lose any. To get leaner, “Maintain” plus strength training usually works better.')}</strong></p>}</div>
      {veryLow && <p className="list-footer" style={{ margin: 0 }} role="alert"><strong>{t(`${int(result!.kcal)} kcal es muy poco para el día a día. Si notas cansancio, mareos o cambios en la regla, cambia a «Mantener» y háblalo con tu médico.`, `${int(result!.kcal)} kcal is very little for everyday life. If you notice tiredness, dizziness or changes in your period, switch to “Maintain” and talk to a doctor.`)}</strong></p>}
      {manualLow && <p className="list-footer" style={{ margin: 0 }} role="alert"><strong>{t('Menos de 1200 kcal al día no se recomienda sin supervisión médica.', 'Under 1,200 kcal a day is not recommended without medical supervision.')}</strong></p>}
      {!manual && ready && w! / (h! / 100) ** 2 >= 30 && (
        <p className="list-footer" style={{ margin: 0 }}>{t('Con tu altura y tu peso, los programas nuevos y el WOD irán sin saltos. Si ya tienes un programa, puedes generarlo de nuevo en Rutinas.', 'With your height and weight, new programs and the WOD will have no jumps. If you already have a program, you can generate it again in Routines.')}</p>
      )}
      {!manual && (
        <p className="list-footer" style={{ margin: 0 }}>
          {aim === 'gain'
            ? t('Para ganar músculo: si en 2-3 semanas no subes de peso, añade 100-200 kcal.', 'To build muscle: if your weight has not gone up after 2-3 weeks, add 100-200 kcal.')
            : aim === 'lose'
              ? !healthyWeight && t('Para perder grasa: si en 2-3 semanas no bajas de peso, quita 100-200 kcal.', 'To lose fat: if your weight has not gone down after 2-3 weeks, remove 100-200 kcal.')
              : t('Para mantener: si en 2-3 semanas tu peso cambia más de 1 kg, ajusta 100-200 kcal.', 'To maintain: if your weight changes by more than 1 kg in 2-3 weeks, adjust by 100-200 kcal.')}
          <br />
          {/* Lo que sale de verdad (con el tope del 35 % de las calorías), no lo elegido: antes decía 2,2 y daba 1,9. */}
          {aim === 'lose'
            ? t(`Proteína: ${editable(realPerKg)} g por kilo; al perder grasa ayuda a no perder músculo.`, `Protein: ${editable(realPerKg)} g per kg; when losing fat it helps keep muscle.`)
            : t(`Proteína: ${editable(realPerKg)} g por kilo (con 1,6 g basta a la mayoría).`, `Protein: ${editable(realPerKg)} g per kg (1.6 g is enough for most people).`)}
          {reference > 0 && w !== null && reference < w - 1 && ` ${t(`Se calcula sobre ${int(reference)} kg (el peso de un IMC de 25), no sobre tu peso total.`, `It is worked out on ${int(reference)} kg (the weight at a BMI of 25), not on your full weight.`)}`}
          {capped && ` ${t('Con estas calorías no pasa del 35 % de ellas, para dejar sitio a los hidratos.', 'With these calories it stays at 35% of them, to leave room for carbs.')}`}
          {aim === 'lose' && maintenance !== undefined && computed && maintenance > computed.kcal && <><br />{t(`Objetivo: tu gasto estimado (${int(maintenance)} kcal) menos ${int(maintenance - computed.kcal)} kcal, un déficit del ${Math.round((1 - computed.kcal / maintenance) * 100)} %.`, `Goal: your estimated burn (${int(maintenance)} kcal) minus ${int(maintenance - computed.kcal)} kcal, a ${Math.round((1 - computed.kcal / maintenance) * 100)}% deficit.`)}</>}
          {smallDeficit && <><br />{t(`Gastas unas ${int(maintenance!)} kcal: con ${int(maintenance! - computed!.kcal)} menos al día perderás muy despacio. Sumar actividad (caminar, entrenar) lo acelera más que comer menos.`, `You burn about ${int(maintenance!)} kcal: ${int(maintenance! - computed!.kcal)} less a day means very slow loss. Adding activity (walking, training) speeds it up more than eating less.`)}</>}
          {noDeficit && <><br /><strong>{t(`Con tus datos gastas unas ${int(maintenance!)} kcal: comer menos no es recomendable sin supervisión médica. Para perder grasa, mejor sumar actividad (caminar, entrenar).`, `With your details you burn about ${int(maintenance!)} kcal: eating less is not advisable without medical supervision. To lose fat, add activity instead (walking, training).`)}</strong></>}
        </p>
      )}
      {!manual && <p className="tiny muted" style={{ margin: 0 }}>{t('Calorías estimadas con la fórmula de Mifflin-St Jeor.', 'Calories estimated with the Mifflin-St Jeor formula.')}</p>}
      <div className="list-header">{t('Opciones', 'Options')}</div>
      <label className="list-row card-row">
        <span className="grow">
          <span className="bold" style={{ display: 'block' }}>{t('Ver solo la proteína', 'Show protein only')}</span>
          <span className="small muted">{t('Oculta las calorías y el resto: para comer bien sin contar.', 'Hides calories and the rest: eat well without counting.')}</span>
        </span>
        <input type="checkbox" className="toggle" checked={proteinOnly} onChange={(e) => setProteinOnly(e.target.checked)} />
      </label>
      <label className="list-row card-row">
        <span className="grow">
          <span className="bold" style={{ display: 'block' }}>{t('Menú vegetariano', 'Vegetarian menu')}</span>
          <span className="small muted">{t('El menú propuesto va sin carne ni pescado (con huevo y lácteos).', 'The suggested menu has no meat or fish (eggs and dairy included).')}</span>
        </span>
        <input type="checkbox" className="toggle" checked={vegetarian} onChange={(e) => setVegetarian(e.target.checked)} />
      </label>
      {!proteinOnly && !noLose && (
        <label className="list-row card-row">
          <span className="grow">
            <span className="bold" style={{ display: 'block' }}>{t('Compensar al día siguiente', 'Make up for it the next day')}</span>
            <span className="small muted">{t(`Si un día te pasas de calorías, al siguiente se resta lo que te pasaste (como mucho un ${CARRY_OVER_MAX * 100} % del objetivo, para no comer demasiado poco).`, `If you go over your calories one day, the excess comes off the next day (at most ${CARRY_OVER_MAX * 100}% of the goal, so you don't eat too little).`)}</span>
            <span className="small muted" style={{ display: 'block' }}>{t('Con «Ganar músculo» no se compensa, y nunca por debajo de 1200 kcal (mujeres) o 1500 (hombres).', 'With «Gain muscle» it is not made up, and never below 1,200 kcal (women) or 1,500 (men).')}</span>
          </span>
          <input type="checkbox" className="toggle" checked={carry} onChange={(e) => setCarry(e.target.checked)} />
        </label>
      )}
      {!proteinOnly && !noLose && (() => {
        const perWeek = data.settings.weeklyGoal
        const base = result ?? saved
        // Con el suelo (1200 / 1500 kcal), el día de descanso no puede bajar tanto: se enseña lo que se aplica de verdad.
        const { up, down } = trainingShift(base?.kcal ?? 2500, perWeek, base ? Math.max(0, base.kcal - dayFloor(base)) : Infinity)
        return (
          <>
          {/* Con menos de +60 kcal (suelo de calorías o pocos días) el cambio no se nota: no se ofrece, salvo que ya lo tengas activado. */}
          {(up >= 60 || split) && <label className="list-row card-row">
            <span className="grow">
              <span className="bold" style={{ display: 'block' }}>{t('Más calorías los días de entreno', 'More calories on training days')}</span>
              <span className="small muted">{t(`Entrenando ${perWeek} días a la semana: +${up} kcal los días que entrenas y −${down} los de descanso, en hidratos. A la semana comes lo mismo.`, `Training ${perWeek} days a week: +${up} kcal on training days and −${down} on rest days, as carbs. Your weekly total stays the same.`)}</span>
            </span>
            <input type="checkbox" className="toggle" checked={split} onChange={(e) => setSplit(e.target.checked)} />
          </label>}
          {split && (
            <div className="card" style={{ gap: 8 }}>
              <Segmented value={burned ? 'burned' : 'fixed'} onChange={(v) => setBurned(v === 'burned')}
                options={[{ value: 'fixed', label: t('Cantidad fija', 'Fixed amount') }, { value: 'burned', label: t('Lo que gastas', 'What you burn') }]} />
              <span className="small muted">{burned
                ? t('Los días que entrenas se suman las calorías estimadas de ese entreno (con tu peso y lo que duró); los de descanso, tu objetivo de siempre.', 'On training days the estimated calories of that workout are added (from your weight and how long it lasted); on rest days, your usual goal.')
                : t('Siempre lo mismo, y a la semana comes igual: más los días de entreno y algo menos los de descanso.', 'Always the same, and your weekly total does not change: more on training days, a bit less on rest days.')}</span>
            </div>
          )}
          </>
        )
      })()}
      <label className="list-row card-row">
        <span className="grow">
          <span className="bold" style={{ display: 'block' }}>{t('Recordarme apuntar las comidas', 'Remind me to log meals')}</span>
          <span className="small muted">{t(`Si a las ${activeMeals().map(reminderTime).join(', ')} no has apuntado esa comida, te lo recuerda en la app, y con una notificación si la tienes abierta en segundo plano. Con la app cerrada no puede avisar.`,
            `If by ${activeMeals().map(reminderTime).join(', ')} you have not logged that meal, the app reminds you, with a notification if it is open in the background. It cannot remind you when closed.`)}</span>
        </span>
        <input type="checkbox" className="toggle" checked={remind} onChange={(e) => {
          setRemind(e.target.checked)
          if (e.target.checked && typeof Notification !== 'undefined' && Notification.permission === 'default') void Notification.requestPermission().then(setPermission)
        }} />
      </label>
      {/* Con las notificaciones denegadas solo queda el aviso dentro de la app: se dice, en vez de activarlo sin más. */}
      {remind && permission === 'denied' && <p className="small muted" style={{ margin: 0 }}>{t('Las notificaciones están bloqueadas para Serix: solo verás el aviso dentro de la app. Se activan en los ajustes del navegador.', 'Notifications are blocked for Serix: you will only see the reminder inside the app. Turn them on in the browser settings.')}</p>}
    </Sheet>
  )
}
