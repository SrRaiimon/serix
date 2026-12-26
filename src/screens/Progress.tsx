import { unitFor, exerciseUnit } from '../lib/weightLadder'
import { RecentDiscomfortCard } from '../components/Discomfort'
import { AlertTriangle, Utensils, Scale, Calendar, ChartColumn, ChartLine, Dumbbell, FileText, Info, PersonStanding, Plus, Search, Sparkles, Target, X, Share2, TrendingDown, Trophy } from 'lucide-react'
import { Fragment, useEffect, useMemo, useState } from 'react'
import { BarChart, HBarChart, LineChart } from '../components/charts'
import { MuscleHeatMap } from '../components/MuscleMap'
import { ActionSheet, Card, Sheet, StatBand, Empty, LargeTitle, NavBar, Segmented, Thumb, useCatalog, useProgressive, useToast } from '../components/ui'
import { periodCardSVG, periodLabel, summarize, yearFacts, yearFactsSVG, yearMarks, yearMarksSVG, type Period } from '../lib/periodCard'
import { shareImage, svgToPng } from '../lib/shareCard'
import { addDays, clock, dayKey, duration, fromKg, int, dateNear, dateYear, monthYear, num, parseDecimal, shortDay, toKg, uid, tonnes, tons, weight, weightValue } from '../lib/format'
import { MAIN_GROUPS, muscleLabel } from '../lib/labels'
import { navigate } from '../lib/router'
import { byLiftRank, exerciseHistory, MAIN_LIFTS, monthToDate, newRecords, type ExercisePoint, sessionReps, sessionVolume, streakWeeks, muscleLoad, records, sessionDuration, setsByMuscle, STALL_SESSIONS, stalls, weekly, type PeriodStats } from '../lib/stats'
import { getData, finishedSessions, updateSettings, useData, withUndo, type Session } from '../lib/store'
import type { Unit } from '../lib/format'
import { ExerciseSheet } from './Exercises'
import { SessionRow } from '../components/SessionRow'
import { RecoveryCard } from '../components/Recovery'
import { YearMap } from '../components/YearMap'
import { RepRecordsCard } from '../components/RepRecords'
import { balanceTip, muscleBalance } from '../lib/balance'
import { volumeWeeks, weeklyCalfSets, weeklyGroupSets } from '../lib/autoreg'
import { ABS_GROUP, groupRange, weeklyRange } from '../lib/volume'
import { AchievementsList } from '../components/Achievements'
import { locale, t } from '../lib/i18n'
import { searchSessions } from '../lib/history'
import { goalStatus, weightGoalStatus, type LiftGoal } from '../lib/goals'
import { insights, type Insight } from '../lib/insights'
import { cycleDifference } from '../lib/extras'
import { ExercisePicker } from './Exercises'
import type { Exercise } from '../lib/catalog'
import { blankPastSession, SessionEditSheet } from './SessionEdit'
import { addsLoad, liftText } from '../lib/bodyweight'
import { underweight, weeklyIntake } from '../lib/nutrition'

type Section = 'summary' | 'muscles' | 'history' | 'records' | 'achievements'
let savedSection: Section = 'summary'

export function ProgressScreen() {
  const data = useData()
  // Paso 3 de la guía de primeros pasos.
  // Con algo que ver: abrirlo vacío no cuenta.
  const trained = data.sessions.some((s) => s.end !== undefined)
  useEffect(() => {
    if (trained && !data.settings.guideProgressSeen) updateSettings({ guideProgressSeen: true })
  }, [trained, data.settings.guideProgressSeen])
  const sessions = useMemo(() => finishedSessions(data), [data])
  const [section, setSectionState] = useState<Section>(savedSection)
  const setSection = (s: Section) => {
    savedSection = s
    setSectionState(s)
  }
  const unit = data.settings.unit

  return (
    <div className="screen">
      <LargeTitle title={t('Progreso', 'Progress')} />
      <RecentDiscomfortCard sessions={data.sessions} />
      {sessions.length === 0 ? (
        <>
        <WeightFoodCard />
        <Empty icon={ChartLine} title={t('Sin datos todavía', 'No data yet')} message={t('Completa tu primer entrenamiento y aquí verás tu volumen, récords y progreso por ejercicio.', 'Finish your first workout and you will see your volume, records and progress per exercise here.')} />
        <LogPastButton />
        </>
      ) : (
        <>
          {/* Con la pantalla estrecha o la letra grande, las pestañas se desplazan en vez de salir cortadas («Res…»). */}
          <div className="tabs-scroll">
          <Segmented value={section} onChange={setSection} options={[
            { value: 'summary', label: t('Resumen', 'Summary') },
            { value: 'muscles', label: t('Músculos', 'Muscles') },
            { value: 'history', label: t('Historial', 'History') },
            { value: 'records', label: t('Récords', 'Records') },
            { value: 'achievements', label: t('Logros', 'Badges') },
          ]} />
          </div>
          {section === 'summary' && <Summary sessions={sessions} unit={unit} />}
          {section === 'muscles' && <Muscles sessions={sessions} />}
          {section === 'history' && <History sessions={sessions} unit={unit} />}
          {section === 'records' && <Records sessions={sessions} unit={unit} />}
          {section === 'achievements' && <AchievementsList sessions={sessions} measurements={data.measurements} unit={unit} />}
        </>
      )}
    </div>
  )
}

/** Series de los últimos 7 días por grupo frente a un rango orientativo según el objetivo. */
function WeeklyVolume({ sessions }: { sessions: Session[] }) {
  const catalog = useCatalog()
  const { settings } = useData()
  const base = useMemo(() => weeklyGroupSets(sessions, (id) => catalog.get(id)?.secondaryMuscles ?? [], Date.now(), (id) => catalog.get(id)?.category), [sessions, catalog])
  const calves = useMemo(() => weeklyCalfSets(sessions, (id) => catalog.get(id)?.secondaryMuscles ?? [], Date.now(), (id) => catalog.get(id)?.category), [sessions, catalog])
  // Gemelos: solo si se han trabajado, y sin mínimo (como el abdomen, los básicos de pierna ya los tocan).
  const groups = calves > 0 ? [...base, { name: ['Gemelos', 'Calves'] as [string, string], sets: calves }] : base
  // Con 8-13 días de historial, la media es por semana pero de esos días (no «Esta semana» dividiendo entre 1,4).
  const span = volumeWeeks(sessions)
  const weeks = Math.round(span)
  if (!groups.some((g) => g.sets > 0)) return null
  const [min, max] = weeklyRange(settings.goal, settings.level)
  // Cada grupo con su rango (el abdomen pide menos: lo trabajan los básicos).
  const range = (i: number): [number, number] => (i >= base.length ? [0, max] : groupRange(settings.goal, settings.level, i))
  const scale = Math.max(max * 1.25, ...groups.map((g) => g.sets))
  const pct = (v: number) => `${(v / scale) * 100}%`
  // Los que más faltan primero y como mucho tres (con un entreno de cuerpo entero salían cinco sin orden): lo urgente a la vista.
  const lowAll = groups.map((g, i) => ({ g, gap: range(i)[0] - g.sets })).filter((x) => x.gap > 0).sort((a, b) => b.gap - a.gap).map((x) => t(...x.g.name).toLowerCase())
  // Todos, del que más falta al que menos («y 4 más» escondía cuáles).
  const lowShown = lowAll.join(', ')
  const high = groups.filter((g, i) => g.sets > range(i)[1]).map((g) => t(...g.name).toLowerCase())
  return (
    <Card title={t('Series por semana y grupo', 'Weekly sets per group')} icon={Dumbbell}>
      <div className="volume-rows">
        {groups.map((g, i) => {
          const [lo, hi] = range(i)
          const state = g.sets < lo ? 'low' : g.sets > hi ? 'high' : 'ok'
          return (
            <div key={g.name[0]} className="volume-row">
              <span className="small clamp-1">{t(...g.name)}</span>
              <div className="volume-track" role="img" aria-label={`${t(...g.name)}: ${num(g.sets)} ${t('series', 'sets')}, ${g.sets === 0 && lo === 0 ? t('no tiene mínimo', 'no minimum') : state === 'low' ? t(`por debajo de ${lo}–${hi}`, `below ${lo}–${hi}`) : state === 'high' ? t(`por encima de ${lo}–${hi}`, `above ${lo}–${hi}`) : t(`dentro de ${lo}–${hi}`, `within ${lo}–${hi}`)}`}>
                <span className="volume-range" style={{ left: pct(lo), width: pct(hi - lo) }} />
                <span className={`volume-fill ${state}`} style={{ width: pct(g.sets) }} />
              </div>
              <span className="small bold" style={{ textAlign: 'right' }}>{num(g.sets)}</span>
            </div>
          )
        })}
      </div>
      <span className="small muted">
        {span >= 1.5 ? t(`Media de las últimas ${weeks} semanas.`, `Average of the last ${weeks} weeks.`) : span > 1 ? t(`Por semana, con tus ${Math.round(span * 7)} días.`, `Per week, over your ${Math.round(span * 7)} days.`) : t('Esta semana.', 'This week.')}
        {' '}{t(`Zona marcada: ${min}–${max} series por semana, lo orientativo para tu objetivo. Los músculos secundarios cuentan media serie.`, `Shaded zone: ${min}–${max} sets per week, the usual guide for your goal. Secondary muscles count as half a set.`)}
        {' '}{range(ABS_GROUP)[0] === 0 ? (calves > 0 ? t('El abdomen y los gemelos no tienen mínimo: los trabajan los básicos.', 'Abs and calves have no minimum: the main lifts work them.') : t('El abdomen no tiene mínimo: lo trabajan los básicos.', 'Abs have no minimum: the main lifts work them.')) : range(ABS_GROUP)[0] !== min ? t(`En abdomen, desde ${range(ABS_GROUP)[0]}.`, `For abs, from ${range(ABS_GROUP)[0]}.`) : ''}
        {lowAll.length > 0 && ` ${t(`En naranja, por debajo de su zona: ${lowShown}.`, `In orange, below their zone: ${lowShown}.`)}`}
        {/* Con uno o dos días a la semana no llega a todo: no es un fallo del plan. */}
        {lowAll.length > 0 && ((settings.trainingDays?.length ?? settings.days) <= 2 || settings.minutes <= 30) && ` ${t('Con tus días y minutos de entreno es normal: suma lo que puedas.', 'With your training days and minutes that is normal: add what you can.')}`}
        {high.length > 0 && ` ${t(`Por encima (vigila la recuperación): ${high.join(', ')}.`, `Above (watch your recovery): ${high.join(', ')}.`)}`}
      </span>
    </Card>
  )
}


/** Equilibrio entre músculos opuestos en las últimas 4 semanas (lib/balance.ts). */
function BalanceCard({ sessions }: { sessions: Session[] }) {
  const catalog = useCatalog()
  const balance = useMemo(() => muscleBalance(sessions, Date.now(), (id) => catalog.get(id)?.secondaryMuscles ?? [], (id) => catalog.get(id)?.category), [sessions, catalog])
  // La misma ventana que «Series por semana y grupo» (hasta 4 semanas, las que haya): antes dividía siempre entre 4 y con 2 semanas de historial salían la mitad de series.
  const span = volumeWeeks(sessions)
  const weeks = Math.round(span)
  const perWeek = (sets: number) => Math.round((sets / span) * 2) / 2
  if (balance.total === 0) return null
  return (
    <Card title={span >= 1.5 ? t(`Equilibrio muscular (${weeks} semanas)`, `Muscle balance (${weeks} weeks)`) : t('Equilibrio muscular', 'Muscle balance')} icon={Scale}>
      {/* En series por semana, como «Series por grupo» de arriba: así las cifras de las dos tarjetas se comparan. */}
      <span className="small muted">{span >= 1.5 ? t(`Series por semana (media de ${weeks} semanas). El face pull y los pájaros cuentan como tirón.`, `Sets per week (${weeks}-week average). Face pulls and rear delt flyes count as pulling.`) : t('Series por semana. El face pull y los pájaros cuentan como tirón.', 'Sets per week. Face pulls and rear delt flyes count as pulling.')}</span>
      {balance.pairs.map((p) => {
        const [a, b] = p.sets
        const total = a + b
        return (
          <div key={p.id} className="balance">
            <span className="row between small">
              <span className="bold">{t(...p.sides[0])} <span className="muted">{num(perWeek(a))}</span></span>
              <span className="bold">{t(...p.sides[1])} <span className="muted">{num(perWeek(b))}</span></span>
            </span>
            <div className="balance-bar" role="img" aria-label={`${t(...p.sides[0])} ${num(perWeek(a))} ${t('series por semana', 'sets per week')}, ${t(...p.sides[1])} ${num(perWeek(b))} ${t('series por semana', 'sets per week')}`}>
              <span style={{ width: `${total ? (a / total) * 100 : 50}%` }} className={p.short === 0 ? 'short' : ''} />
              <span style={{ width: `${total ? (b / total) * 100 : 50}%` }} className={p.short === 1 ? 'short' : ''} />
            </div>
            {total === 0
              ? <span className="small muted">{t('Sin series de estos grupos en 4 semanas.', 'No sets for these groups in 4 weeks.')}</span>
              : total < 12
                ? <span className="small muted">{t('Aún pocas series para valorarlo.', 'Too few sets to judge yet.')}</span>
                : <span className={`small ${p.short !== undefined ? 'warn-text' : 'muted'}`}>{p.short !== undefined && <AlertTriangle size={14} style={{ verticalAlign: -2 }} />} {balanceTip(p)}</span>}
          </div>
        )
      })}
      {/* Los grupos sin ninguna serie ya salen en «Por debajo» de las series por semana y bajo el mapa: no se repiten aquí. */}
    </Card>
  )
}

function WeeklyMuscles({ sessions }: { sessions: Session[] }) {
  const catalog = useCatalog()
  // 7 días (lo reciente) o 4 semanas (la misma ventana que «Series por semana» y el equilibrio): se elige, no se mezclan sin decirlo.
  const [days, setDays] = useState<7 | 28>(7)
  const load = useMemo(
    () => muscleLoad(sessions, Date.now() - days * 86400000, (id) => catalog.get(id)?.secondaryMuscles ?? []),
    [sessions, catalog, days],
  )
  const trained = Object.values(load).some((v) => v > 0)
  const missing = MAIN_GROUPS.filter(([, keys]) => keys.every((k) => (load[k] ?? 0) < 1)).map(([label]) => t(...label))
  // Con su artículo: «los últimos 7 días» pero «las últimas 4 semanas» (con una sola plantilla salía «los últimos 4 semanas»).
  const span = days === 7 ? t('los últimos 7 días', 'the last 7 days') : t('las últimas 4 semanas', 'the last 4 weeks')
  return (
    <Card title={t(`Músculos en ${span}`, `Muscles in ${span}`)} icon={PersonStanding}>
      <Segmented value={days === 7 ? 'week' : 'month'} onChange={(v) => setDays(v === 'week' ? 7 : 28)} options={[
        { value: 'week', label: t('7 días', '7 days') },
        { value: 'month', label: t('4 semanas', '4 weeks') },
      ]} />
      <MuscleHeatMap load={load} />
      <span className="small muted">
        {!trained
          ? t(`No has entrenado en ${span}.`, `You have not trained in ${span}.`)
          : missing.length
            ? t(`Sin trabajar en ${span}: ${missing.join(', ')}.`, `Not trained in ${span}: ${missing.join(', ')}.`)
            : t(`Todos los grupos principales tienen alguna serie en ${span}.`, `Every main group has some sets in ${span}.`)}
      </span>
    </Card>
  )
}

function MonthCard({ sessions, unit }: { sessions: Session[]; unit: Unit }) {
  const { current, previous } = useMemo(() => monthToDate(sessions), [sessions])
  const month = new Date().toLocaleDateString(locale(), { month: 'long' })
  const item = (label: string, key: keyof PeriodStats, format: (v: number) => string) => (
    <div className="month-stat">
      <span className="bold">{format(current[key])}</span>
      <span className="small muted">{label}</span>
    </div>
  )
  // Sin ningún entreno este mes, cuatro ceros enormes no dicen nada: una línea (y la comparación, si el mes pasado sí tuvo).
  if (current.sessions === 0) {
    return (
      <Card title={`${t('Este mes', 'This month')} (${month})`} icon={Calendar}>
        <span className="muted">{t('Aún sin entrenos este mes.', 'No workouts yet this month.')}</span>
        {previous.sessions > 0 && <span className="small muted">{t(`El mes pasado, a estas alturas, llevabas ${previous.sessions}.`, `Last month by now you had ${previous.sessions}.`)}</span>}
      </Card>
    )
  }
  return (
    <Card title={`${t('Este mes', 'This month')} (${month})`} icon={Calendar}>
      <div className="month-grid">
        {item(t('Entrenos', 'Workouts'), 'sessions', (v) => String(v))}
        {item(t('Peso movido', 'Weight moved'), 'volume', (v) => tonnes(v, unit))}
        {item(t('Series hechas', 'Sets done'), 'sets', (v) => String(v))}
        {item(t('Tiempo', 'Time'), 'time', (v) => duration(v))}
      </div>
      <span className="tiny muted">{t('Peso movido: lo que levantas en total (series × repeticiones × peso).', 'Weight moved: everything you lift in total (sets × reps × weight).')}</span>
      <span className="small muted">
        {current.records > 0 ? (current.records === 1 ? t('1 récord batido este mes. ', '1 record broken this month. ') : t(`${current.records} récords batidos este mes. `, `${current.records} records broken this month. `)) : ''}
        {previous.sessions > 0
          // Con las palabras de las tarjetas de arriba (ya traducidas); cada dato sin partirse, para que «2 h 45 min» no quede cortado.
          ? <>{t('Mes pasado, a esta altura', 'Last month by now')}: {([
              [t('Entrenos', 'Workouts'), String(previous.sessions)],
              [t('Peso movido', 'Weight moved'), tonnes(previous.volume, unit)],
              [t('Series hechas', 'Sets done'), String(previous.sets)],
              [t('Tiempo', 'Time'), duration(previous.time)],
            ] as const).map(([k, v], n) => <Fragment key={k}>{n > 0 && ' · '}<span style={{ whiteSpace: 'nowrap' }}>{k.toLowerCase()} {v}</span></Fragment>)}.</>
          : t('Se compara con el mismo número de días del mes anterior.', 'Compared with the same number of days last month.')}
      </span>
    </Card>
  )
}

const PERIODS: { value: Period; label: () => string }[] = [
  { value: 'month', label: () => t('Este mes', 'This month') },
  { value: 'lastMonth', label: () => t('Mes pasado', 'Last month') },
  { value: 'year', label: () => t('Este año', 'This year') },
  { value: 'lastYear', label: () => t('Año pasado', 'Last year') },
]

/** Resumen del mes o del año como imagen para compartir (lib/periodCard.ts). */
function ShareSummaryCard({ sessions, unit, initial }: { sessions: Session[]; unit: Unit; initial?: Period }) {
  // Sin entrenos este mes, se empieza por el mes pasado (antes: dos tarjetas seguidas diciendo que no hay nada).
  const [period, setPeriod] = useState<Period>(() => initial ?? (summarize(sessions, 'month').sessions > 0 ? 'month' : 'lastMonth'))
  // El año se cuenta en tres tarjetas; el mes, en una.
  const [card, setCard] = useState<'numbers' | 'marks' | 'facts'>('numbers')
  const yearly = period === 'year' || period === 'lastYear'
  const shown = yearly ? card : 'numbers'
  const [image, setImage] = useState<{ file: File; url: string }>()
  const [toast, showToast] = useToast()
  const summary = useMemo(() => summarize(sessions, period, Date.now(), getData().settings.pauses), [sessions, period])
  // La imagen se prepara antes de tocar «Compartir»: el menú del sistema tiene que abrirse al instante.
  useEffect(() => {
    let cancelled = false
    let url: string | undefined
    setImage(undefined)
    const label = periodLabel(summary)
    svgToPng(shown === 'marks' ? yearMarksSVG(yearMarks(sessions, period), label, unit)
      : shown === 'facts' ? yearFactsSVG(yearFacts(sessions, period), label, unit)
        : periodCardSVG(summary, unit))
      .then((blob) => {
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setImage({ file: new File([blob], `serix-${label.replace(/\s+/g, '-')}${shown === 'numbers' ? '' : `-${shown}`}.png`, { type: 'image/png' }), url })
      })
      .catch(() => setImage(undefined))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [summary, unit, shown, sessions, period])
  const share = async () => {
    if (!image) return
    if ((await shareImage(image.file, t('Mi resumen en Serix', 'My Serix summary'))) === 'downloaded') showToast(t('Imagen descargada', 'Image downloaded'))
  }
  return (
    <Card title={t('Tu resumen para compartir', 'Your summary to share')} icon={Share2}>
      <Segmented value={period} onChange={setPeriod} options={PERIODS.map((p) => ({ value: p.value, label: p.label() }))} />
      {summary.sessions === 0
        ? <span className="small muted">{t('No hay entrenamientos en este periodo.', 'There are no workouts in this period.')}</span>
        : (
          <>
            {yearly && <Segmented value={card} onChange={setCard} options={[
              { value: 'numbers', label: t('Cifras', 'Numbers') }, { value: 'marks', label: t('Marcas', 'Lifts') }, { value: 'facts', label: t('Curiosidades', 'Fun facts') },
            ]} />}
            <div className="period-preview">{image ? <img src={image.url} alt={t(`Resumen de ${periodLabel(summary)}`, `Summary of ${periodLabel(summary)}`)} /> : <span className="small muted">{t('Preparando la imagen…', 'Preparing the image…')}</span>}</div>
            <button className="btn primary" disabled={!image} onClick={() => void share()}><Share2 size={18} /> {t('Compartir imagen', 'Share image')}</button>
          </>
        )}
      {toast}
    </Card>
  )
}


/** Calorías y peso semana a semana: para ver si el objetivo de Comidas está funcionando. */
function WeightFoodCard() {
  const data = useData()
  const unit = data.settings.unit
  const goal = data.settings.nutrition
  const weeks = useMemo(() => weeklyIntake(data.nutrition.entries, data.measurements, 12), [data.nutrition.entries, data.measurements])
  const fed = weeks.filter((w) => w.days > 0)
  const weighed = weeks.filter((w) => w.weight !== undefined)
  const avg = fed.length ? Math.round(fed.reduce((a, w) => a + w.kcal * w.days, 0) / fed.reduce((a, w) => a + w.days, 0)) : 0
  const change = weighed.length >= 2 ? weighed[weighed.length - 1].weight! - weighed[0].weight! : undefined
  const kg = (v: number) => weight(Math.abs(v), unit)
  // Récords en las semanas con la proteína cumplida (media ≥ 90 % del objetivo) frente a las demás.
  const proteinWeeks = useMemo(() => {
    if (!goal) return undefined
    const sessions = finishedSessions(data)
    const per = weeks.filter((w) => w.days >= 3).map((w) => {
      const end = addDays(w.start, 7).getTime()
      const inWeek = sessions.filter((x) => x.start >= w.start.getTime() && x.start < end)
      return { ok: w.p >= goal.protein * 0.9, records: inWeek.reduce((n, x) => n + newRecords(x, sessions).length, 0), trained: inWeek.length > 0 }
    }).filter((w) => w.trained)
    const yes = per.filter((w) => w.ok), no = per.filter((w) => !w.ok)
    if (yes.length < 2 || no.length < 2) return undefined
    const avg = (l: typeof per) => l.reduce((n, w) => n + w.records, 0) / l.length
    return { yes: avg(yes), no: avg(no), weeks: per.length }
  }, [goal, data, weeks])
  // La salida, después de todos los hooks: antes iba antes del useMemo y, al apuntar la primera comida con la tarjeta
  // montada, React se rompía (distinto número de hooks entre dos renders).
  if (!fed.length && weighed.length < 2) return null
  return (
    <Card title={fed.length > 0 ? t('Calorías y peso', 'Calories and weight') : t('Peso', 'Weight')} icon={Utensils}>
      {fed.length > 0 && (
        <>
          <BarChart data={weeks.map((w) => ({ label: shortDay(w.start), value: w.kcal }))} reference={goal && !goal.proteinOnly ? goal.kcal : undefined} currentLabel={t('esta sem.', 'this wk')} />
          <span className="small muted">{goal && !goal.proteinOnly
            ? t(`Calorías al día (media de los días apuntados). La línea discontinua es tu objetivo, ${int(goal.kcal)} kcal.`, `Calories a day (average of logged days). The dashed line is your goal, ${int(goal.kcal)} kcal.`)
            : t('Calorías al día (media de los días apuntados).', 'Calories a day (average of logged days).')}</span>
        </>
      )}
      {weighed.length >= 2 && (
        <>
          <LineChart points={weighed.map((w) => ({ x: w.start.getTime(), y: fromKg(w.weight!, unit) }))} height={140} />
          <span className="small muted">{t('Peso medio de cada semana.', 'Average weight each week.')}</span>
        </>
      )}
      <span className="small">
        {/* Dos frases, cada una con su periodo: juntas, unas semanas de comida parecían explicar 12 de peso. */}
        {[
          fed.length ? t(`En las semanas con comida apuntada comes de media ${int(avg)} kcal al día.`, `In the weeks with food logged you eat ${int(avg)} kcal a day on average.`) : '',
          change === undefined ? '' : Math.abs(change) < 0.2 ? t('En las últimas 12 semanas tu peso se mantiene.', 'Over the last 12 weeks your weight has been stable.')
            : change < 0 ? t(`En las últimas 12 semanas has bajado ${kg(change)}.`, `Over the last 12 weeks you have lost ${kg(change)}.`) : t(`En las últimas 12 semanas has subido ${kg(change)}.`, `Over the last 12 weeks you have gained ${kg(change)}.`),
        ].filter(Boolean).join(' ')}
      </span>
      {proteinWeeks && (
        <span className="small">
          {t(`Las semanas que llegaste a tu proteína batiste ${num(proteinWeeks.yes)} récords de media; las demás, ${num(proteinWeeks.no)}.`, `In weeks when you hit your protein you set ${num(proteinWeeks.yes)} records on average; in the others, ${num(proteinWeeks.no)}.`)}
          <span className="muted">{t(` (${proteinWeeks.weeks} semanas con entrenos y comida apuntada; es una comparación, no prueba la causa)`, ` (${proteinWeeks.weeks} weeks with workouts and food logged; a comparison, not proof of cause)`)}</span>
        </span>
      )}
    </Card>
  )
}

// Recuerda si se abrieron las estadísticas de más mientras la app sigue abierta.
let moreOpen = false

/** Lo principal arriba (marcas, el mes y lo que no avanza); el resto, plegado. */
function Summary({ sessions, unit }: { sessions: Session[]; unit: Unit }) {
  const [more, setMoreState] = useState(moreOpen)
  const [share, setShare] = useState(false)
  // En diciembre y enero, el resumen del año se ofrece arriba del todo.
  const today = new Date()
  const season = today.getMonth() === 11 ? 'year' as const : today.getMonth() === 0 ? 'lastYear' as const : undefined
  const wrap = season && summarize(sessions, season).sessions > 0 ? season : undefined
  const [wrapOpen, setWrapOpen] = useState(false)
  const setMore = (v: boolean) => { moreOpen = v; setMoreState(v) }
  const weeks = weekly(sessions, 12)
  const totalTime = sessions.reduce((t, s) => t + sessionDuration(s), 0)
  return (
    <>
      {wrap && (wrapOpen ? <ShareSummaryCard sessions={sessions} unit={unit} initial={wrap} />
        : <button className="btn primary" onClick={() => setWrapOpen(true)}><Sparkles size={18} /> {t(`Tu resumen de ${today.getFullYear() - (wrap === 'lastYear' ? 1 : 0)}`, `Your ${today.getFullYear() - (wrap === 'lastYear' ? 1 : 0)} wrap-up`)}</button>)}
      <BestLifts sessions={sessions} unit={unit} />
      <MonthCard sessions={sessions} unit={unit} />
      <GoalsCard sessions={sessions} unit={unit} />
      <Stalls sessions={sessions} unit={unit} />
      <InsightsCard sessions={sessions} />
      <button className="btn secondary block" onClick={() => setMore(!more)} aria-expanded={more}>
        {more ? t('Ocultar estadísticas', 'Hide stats') : t('Más estadísticas', 'More stats')}
      </button>
      {more && (
        <>
          <StatBand items={[
            { value: sessions.length, label: t('Entrenos totales', 'Total workouts') },
            { value: hours(totalTime), label: t('Tiempo total', 'Total time') },
            { value: streakWeeks(sessions, Date.now(), getData().settings.pauses), label: t('Semanas seguidas', 'Weeks in a row') },
            sessions.some((s) => sessionVolume(s) > 0)
              ? { value: tons(sessions.reduce((v, s) => v + sessionVolume(s), 0), unit), label: t('Peso movido en total', 'Total weight moved') }
              : { value: int(sessions.reduce((v, s) => v + sessionReps(s), 0)), label: t('Repeticiones en total', 'Total reps') },
          ]} />
          <Card title={t('Peso movido cada semana', 'Weight moved each week')} icon={ChartColumn}>
            <BarChart data={weeks.map((w) => ({ label: shortDay(w.start), value: fromKg(w.volume, unit) }))} average currentLabel={t('esta sem.', 'this wk')}
              tick={(v) => (v >= 1000 ? (unit === 'kg' ? `${num(v / 1000)} t` : `${num(v / 1000)}k`) : num(v))} />
            <span className="small muted">{unit === 'kg'
              ? t('Últimas 12 semanas. Es la suma de peso × repeticiones de todas tus series, en toneladas. La línea discontinua es tu media.', 'Last 12 weeks. It adds up weight × reps of all your sets, in tonnes. The dashed line is your average.')
              : t('Últimas 12 semanas. Es la suma de peso × repeticiones de todas tus series, en miles de lb. La línea discontinua es tu media.', 'Last 12 weeks. It adds up weight × reps of all your sets, in thousands of lb. The dashed line is your average.')}</span>
          </Card>
          <WeightFoodCard />
          <YearMap sessions={sessions} unit={unit} />
        </>
      )}
      {/* Plegado: la imagen y sus periodos ocupaban casi una pantalla para algo que se usa de vez en cuando. */}
      {share ? <ShareSummaryCard sessions={sessions} unit={unit} />
        : <button className="btn secondary" onClick={() => setShare(true)}><Share2 size={18} /> {t('Compartir resumen', 'Share summary')}</button>}
      <button className="btn secondary" onClick={() => navigate('progress', 'report')}><FileText size={18} /> {t('Informe del mes (imprimir o PDF)', 'Monthly report (print or PDF)')}</button>
    </>
  )
}

/** Todo lo de los músculos: recuperación, la semana en el mapa, series por grupo y equilibrio. */
function Muscles({ sessions }: { sessions: Session[] }) {
  // El modo sencillo deja lo básico; el volumen por grupo y el equilibrio son para quien ya controla.
  const simple = useData().settings.simpleMode === true
  const muscles = useMemo(() => (simple ? setsByMuscle(sessions, Date.now() - 30 * 86400000) : []), [sessions, simple])
  return (
    <>
      <RecoveryCard sessions={sessions} />
      <WeeklyMuscles sessions={sessions} />
      {!simple && <WeeklyVolume sessions={sessions} />}
      {!simple && <BalanceCard sessions={sessions} />}
      {simple && muscles.length > 0 && (
        <Card title={t('Series por músculo (30 días)', 'Sets per muscle (30 days)')} icon={PersonStanding}>
          <HBarChart items={muscles.map((m) => ({ label: muscleLabel(m.muscle), value: m.sets }))} />
        </Card>
      )}
    </>
  )
}

/** Horas totales sin minutos a partir de 10 h, para que la cifra quepa entera. */
function hours(ms: number): string {
  return ms >= 10 * 3600000 ? `${Math.round(ms / 3600000)} h` : duration(ms)
}

/** Las tres mejores marcas (1RM estimado), en grande: lo primero que se quiere ver en Progreso. */
/** Mini gráfica de la evolución de una marca (las últimas 8 veces): solo la forma, sin ejes. */
function Spark({ values }: { values: number[] }) {
  // Con menos de 3 puntos o plana (máximo = mínimo) solo sería una raya: ruido, no se pinta.
  if (values.length < 3) return null
  const min = Math.min(...values), max = Math.max(...values), span = max - min
  if (span < 1e-6) return null
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${26 - ((v - min) / span) * 22}`)
  return (
    <svg className="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts.join(' ')} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <circle cx="100" cy={pts[pts.length - 1].split(',')[1]} r="3" fill="currentColor" />
    </svg>
  )
}

const compound = (catalog: ReturnType<typeof useCatalog>, id: string) => (catalog.get(id)?.secondaryMuscles.length ?? 0) > 0

function BestLifts({ sessions, unit }: { sessions: Session[]; unit: Unit }) {
  const catalog = useCatalog()
  const { top, before } = useMemo(() => {
    const monthAgo = Date.now() - 30 * 86400000
    return {
      // Primero las marcas con barra o máquina: «con tu peso» (dominadas, fondos) mezclaba el peso corporal con kilos levantados.
      // Y los básicos (con músculos secundarios) antes que los aislados: unas aperturas con 79 kg en polea no son «tu mejor marca» frente a la sentadilla.
      top: records(sessions).sort((a, b) => (a.added === undefined ? 0 : 1) - (b.added === undefined ? 0 : 1)
        || (MAIN_LIFTS.test(a.exerciseId) ? 0 : 1) - (MAIN_LIFTS.test(b.exerciseId) ? 0 : 1) || (compound(catalog, a.exerciseId) ? 0 : 1) - (compound(catalog, b.exerciseId) ? 0 : 1) || b.e1rm - a.e1rm).slice(0, 3),
      before: new Map(records(sessions.filter((s) => s.start < monthAgo)).map((r) => [r.exerciseId, r.e1rm])),
    }
  }, [sessions, catalog])
  if (!top.length) return null
  const gain = (r: (typeof top)[number]) => r.e1rm - (before.get(r.exerciseId) ?? r.e1rm)
  // La línea de la mejora solo se reserva (en blanco, para alinear) si alguna columna la tiene: si no, quedaba un hueco.
  const anyGain = top.some((r) => gain(r) >= 0.5)
  return (
    // Cartel oscuro, como el siguiente entreno de Inicio: lo primero de Progreso son tus números, grandes.
    <div className="card stat-poster">
      <span className="small poster-label row"><Trophy size={15} aria-hidden="true" /> {t('Tus mejores marcas', 'Your best lifts')}</span>
      <div className={`best-lifts n${top.length}`}>
        {top.map((r) => { const own = exerciseUnit(r.exerciseId, unit); return (
          <button key={r.exerciseId} onClick={() => navigate('progress', 'exercise', r.exerciseId)}>
            <strong>{r.added === undefined && addsLoad(r) ? '+' : ''}{int(fromKg(r.e1rm, own))}<small> {own}</small></strong>
            {/* Dominadas, fondos…: el máximo incluye el peso corporal; sin decirlo, 124 kg en dominadas desconcierta.
                Va con el nombre (no en una línea más) para no descuadrar las columnas. */}
            <span className="clamp-2">{r.name}{r.added !== undefined && <span className="muted"> · {r.added > 0
              ? t(`con tu peso, +${int(fromKg(r.added, own))} ${own}`, `incl. bodyweight, +${int(fromKg(r.added, own))} ${own}`)
              : t('con tu peso', 'incl. bodyweight')}</span>}</span>
            {gain(r) >= 0.5 ? (
              <em title={t('Mejora en los últimos 30 días', 'Gain in the last 30 days')}>+{int(fromKg(r.e1rm - before.get(r.exerciseId)!, own))} {own} · 30 d</em>
            ) : anyGain && <em aria-hidden="true">{'\u00a0'}</em>}
            <Spark values={exerciseHistory(r.exerciseId, sessions).slice(-8).map((p) => p.e1rm)} />
          </button>
        ) })}
      </div>
      <span className="small muted">{t('Máximo estimado a una repetición. Toca uno para ver su evolución.', 'Estimated one-rep max. Tap one to see its progress.')}</span>
    </div>
  )
}

/** Lo que te hace rendir mejor, según tus entrenos (lib/insights.ts). */
function InsightsCard({ sessions }: { sessions: Session[] }) {
  const list = useMemo(() => insights(sessions), [sessions])
  const { cycleTracking, cycleStarts } = useData().settings
  const cycle = useMemo(() => (cycleTracking && cycleStarts ? cycleDifference(sessions, cycleStarts) : undefined), [sessions, cycleTracking, cycleStarts])
  if (!list.length && !cycle) return null
  const pct = (d: number) => `${Math.round(d * 100)} %`
  const when = { morning: t('por la mañana', 'in the morning'), afternoon: t('por la tarde', 'in the afternoon'), evening: t('por la noche', 'in the evening') }
  const text = (x: Insight) => x.kind === 'sleep'
    ? t(`Los días que duermes bien (4-5) rindes un ${pct(x.diff)} más que cuando duermes mal (1-2).`, `On days you sleep well (4-5) you perform ${pct(x.diff)} better than when you sleep badly (1-2).`)
    : x.kind === 'time'
      ? t(`Rindes un ${pct(x.diff)} más entrenando ${when[x.best]} que ${when[x.worst]}.`, `You perform ${pct(x.diff)} better training ${when[x.best]} than ${when[x.worst]}.`)
      : x.better === 'long'
        ? t(`Con 3 o más días de descanso antes rindes un ${pct(x.diff)} más que entrenando seguido.`, `With 3+ rest days before, you perform ${pct(x.diff)} better than training back to back.`)
        : t(`Entrenando seguido (1-2 días de descanso) rindes un ${pct(x.diff)} más que tras parar 3 días o más.`, `Training back to back (1-2 rest days) you perform ${pct(x.diff)} better than after 3+ days off.`)
  return (
    <Card title={t('Lo que te hace rendir mejor', 'What makes you perform better')} icon={Sparkles}>
      <ul className="recap-list">{list.map((x) => <li key={x.kind}>{text(x)}</li>)}{cycle && <li>{cycle.better === 'period'
        ? t(`En los primeros 5 días del periodo rindes un ${pct(cycle.diff)} más que el resto del ciclo.`, `In the first 5 days of your period you perform ${pct(cycle.diff)} better than the rest of the cycle.`)
        : t(`En los primeros 5 días del periodo rindes un ${pct(cycle.diff)} menos que el resto del ciclo.`, `In the first 5 days of your period you perform ${pct(cycle.diff)} worse than the rest of the cycle.`)}</li>}</ul>
      <span className="tiny muted">{t('Según tus entrenos: tu mejor serie de cada ejercicio frente a tu marca anterior. Es lo que pasa en tus datos, no una regla; con más entrenos, más fiable.', 'From your workouts: your best set in each exercise against your previous best. It is what happens in your data, not a rule; more workouts make it more reliable.')}</span>
    </Card>
  )
}

/** Metas de fuerza: progreso, previsión a tu ritmo y si llegas a la fecha. */
function GoalsCard({ sessions, unit }: { sessions: Session[]; unit: Unit }) {
  const { settings } = useData()
  const goals = settings.liftGoals ?? []
  const [adding, setAdding] = useState(false)
  const [menu, setMenu] = useState<LiftGoal>()
  const [weightGoal, setWeightGoal] = useState(false)
  return (
    <Card title={t('Tus metas', 'Your goals')} icon={Target}>
      <WeightGoalRow unit={unit} onEdit={() => setWeightGoal(true)} />
      {goals.map((g) => {
        const st = goalStatus(g, sessions)
        return (
          <button key={g.id} className="goal-row" onClick={() => setMenu(g)}>
            <span className="row between">
              <span className="bold clamp-1">{g.name} · {int(fromKg(g.kg, exerciseUnit(g.exerciseId, unit)))} {exerciseUnit(g.exerciseId, unit)}</span>
              <span className="small muted">{st.doneAt ? '✓' : `${int(fromKg(st.current, exerciseUnit(g.exerciseId, unit)))} ${exerciseUnit(g.exerciseId, unit)}`}</span>
            </span>
            <span className="food-bar" role="progressbar" aria-label={g.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(st.progress * 100)}>
              <span style={{ transform: `scaleX(${st.progress})` }} />
            </span>
            <span className="small muted">
              {st.doneAt ? t(`¡Conseguida el ${dateText(st.doneAt)}!`, `Achieved on ${dateText(st.doneAt)}!`)
                : st.eta ? t(`A tu ritmo, hacia el ${dateText(st.eta)}`, `At your pace, around ${dateText(st.eta)}`) + (g.by ? (st.onTrack ? t(': llegas a tiempo.', ': on track.') : t(`; tu fecha es el ${dateText(g.by)}.`, `; your date is ${dateText(g.by)}.`)) : '.')
                  : t('Ahora mismo no está subiendo: hacen falta unas semanas de entrenos para calcular tu ritmo.', 'Not going up right now: a few weeks of workouts are needed to work out your pace.')}
            </span>
          </button>
        )
      })}
      <span className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button className="btn secondary btn-sm" onClick={() => setAdding(true)}><Plus size={16} /> {t('Meta de fuerza', 'Strength goal')}</button>
        {!settings.weightGoal && <button className="btn secondary btn-sm" onClick={() => setWeightGoal(true)}><Scale size={16} /> {t('Meta de peso', 'Weight goal')}</button>}
      </span>
      {weightGoal && <WeightGoalSheet unit={unit} onClose={() => setWeightGoal(false)} />}
      {goals.length > 0 && <span className="tiny muted">{t('Las de fuerza se miden con el máximo estimado a una repetición: 85 kg × 5 ya cuentan como unos 99 kg.', 'Strength goals use the estimated one-rep max: 85 kg × 5 already count as about 99 kg.')}</span>}
      {adding && <GoalSheet sessions={sessions} unit={unit} onClose={() => setAdding(false)} />}
      {menu && (
        <ActionSheet title={menu.name} onClose={() => setMenu(undefined)} options={[
          { label: t('Ver evolución', 'See progress'), onSelect: () => navigate('progress', 'exercise', menu.exerciseId) },
          { label: t('Quitar la meta', 'Remove the goal'), destructive: true, onSelect: () => withUndo(t('Meta quitada', 'Goal removed'), () => updateSettings({ liftGoals: goals.filter((x) => x.id !== menu.id) })) },
        ]} />
      )}
    </Card>
  )
}

/** Meta de peso corporal: a qué ritmo vas según tus pesadas y si llegas a la fecha. */
/** «26 de marzo», con el año si no es este: una fecha de 2029 se leía como el próximo marzo. */
const dateText = (ms: number) => new Date(ms).toLocaleDateString(locale(), { day: 'numeric', month: 'long', ...(new Date(ms).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) })

function WeightGoalRow({ unit, onEdit }: { unit: Unit; onEdit: () => void }) {
  const { settings, measurements } = useData()
  const goal = settings.weightGoal
  const weighIns = useMemo(() => measurements.filter((m) => m.weight).map((m) => ({ date: m.date, weight: m.weight! })), [measurements])
  if (!goal) return null
  const st = weightGoalStatus(goal, weighIns)
  const kg = (v: number) => `${num(Math.round(fromKg(v, unit) * 10) / 10)} ${unit}`
  const pace = st?.perWeek !== undefined ? t(`${st.perWeek > 0 ? '+' : ''}${num(fromKg(st.perWeek, unit))} ${unit}/semana`, `${st.perWeek > 0 ? '+' : ''}${num(fromKg(st.perWeek, unit))} ${unit}/week`) : ''
  return (
    <button className="goal-row" onClick={onEdit}>
      <span className="row between">
        <span className="bold clamp-1">{t('Peso corporal', 'Body weight')} · {kg(goal.kg)}</span>
        <span className="small muted">{st?.doneAt ? '✓' : st ? kg(st.current) : ''}</span>
      </span>
      <span className="food-bar" role="progressbar" aria-label={t('Peso corporal', 'Body weight')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((st?.progress ?? 0) * 100)}>
        <span style={{ transform: `scaleX(${st?.progress ?? 0})` }} />
      </span>
      <span className="small muted">
        {!st ? t('Pésate para empezar a medir tu ritmo.', 'Weigh yourself to start tracking your pace.')
          : st.doneAt ? t(`¡Conseguida el ${dateText(st.doneAt)}!`, `Achieved on ${dateText(st.doneAt)}!`)
            : st.eta ? `${pace} · ${t(`a este ritmo, hacia el ${dateText(st.eta)}`, `at this pace, around ${dateText(st.eta)}`)}${goal.by ? (st.onTrack ? t(': llegas a tiempo.', ': on track.') : t(`; para el ${dateText(goal.by)} harían falta ${num(fromKg(Math.abs(st.neededPerWeek ?? 0), unit))} ${unit}/semana.`, `; by ${dateText(goal.by)} you would need ${num(fromKg(Math.abs(st.neededPerWeek ?? 0), unit))} ${unit}/week.`)) : '.'}`
              : st.perWeek !== undefined ? `${pace} · ${t('ahora vas en la otra dirección o casi igual.', 'right now you are going the other way or barely moving.')}`
                : t('Hacen falta 2 semanas de pesadas para calcular tu ritmo.', 'Two weeks of weigh-ins are needed to work out your pace.')}
        {st?.tooFast && !st.doneAt ? ` ${t('Ojo: más de un 1 % de tu peso por semana es demasiado rápido para mantener el músculo; mejor más tiempo.', 'Careful: more than 1% of your weight a week is too fast to keep your muscle; better give it more time.')}` : ''}
      </span>
    </button>
  )
}

function WeightGoalSheet({ unit, onClose }: { unit: Unit; onClose: () => void }) {
  const { settings, measurements } = useData()
  const latest = [...measurements].filter((m) => m.weight).sort((a, b) => b.date - a.date)[0]?.weight
  const goal = settings.weightGoal
  const [kgText, setKgText] = useState(goal ? num(fromKg(goal.kg, unit)) : '')
  const [initialKg] = useState(kgText)
  const [by, setBy] = useState(goal?.by ? dayKey(goal.by) : '')
  // Cambiar el peso es poner otra meta: se mide desde hoy. Si no, una pesada antigua la daba por cumplida al guardar.
  const same = !!goal && kgText === initialKg
  const value = parseDecimal(kgText)
  const kg = same ? goal.kg : value ? toKg(value, unit) : 0
  const from = same ? goal.from : latest ?? goal?.from
  // Una fecha ya pasada (escrita a mano, el calendario no deja) no sirve de meta.
  const pastDate = !!by && by < dayKey()
  // Solo si la altura se sabe (la del objetivo de Comidas). Una meta con IMC por debajo de 18,5 no se guarda.
  const tooLow = kg >= 30 && !!from && kg < from && underweight({ weightKg: kg, heightCm: settings.nutrition?.heightCm })
  const valid = !!from && kg >= 30 && kg <= 300 && Math.abs(kg - from) >= 0.5 && !pastDate && !tooLow
  const save = () => {
    if (!valid || !from) return
    updateSettings({ weightGoal: { kg, from, createdAt: same ? goal.createdAt : Date.now(), ...(by ? { by: new Date(`${by}T12:00:00`).getTime() } : {}) } })
    onClose()
  }
  return (
    <Sheet title={t('Meta de peso', 'Weight goal')} onClose={onClose} left={<button className="nav-btn" onClick={onClose}>{t('Cancelar', 'Cancel')}</button>}
      footer={<button className="btn primary block" disabled={!valid} onClick={save}>{t('Guardar meta', 'Save goal')}</button>}>
      <div className="list">
        <label className="list-row">
          <span className="grow">{t('Quiero llegar a', 'I want to reach')}</span>
          <input inputMode="decimal" style={{ textAlign: 'right', width: 80, fontSize: 17 }} value={kgText} onChange={(e) => setKgText(e.target.value)} aria-label={t('Peso de la meta', 'Goal weight')} />
          <span className="muted">{unit}</span>
        </label>
        <label className="list-row">
          <span className="grow">{t('Para (opcional)', 'By (optional)')}</span>
          <input type="date" value={by} min={dayKey()} onChange={(e) => setBy(e.target.value)} aria-label={t('Fecha de la meta', 'Goal date')} />
        </label>
      </div>
      {tooLow && <span className="small bold" role="alert">{t('Con tu altura, ese peso está por debajo de lo saludable. Háblalo con tu médico antes de buscarlo.', 'For your height, that weight is below the healthy range. Talk to a doctor before aiming for it.')}</span>}
      {kgText.trim() !== '' && !pastDate && !valid && !tooLow && !!from && (kg < 30 || kg > 300
        ? <span className="small muted" role="alert">{t(`Pon un peso entre ${num(fromKg(30, unit))} y ${num(fromKg(300, unit))} ${unit}.`, `Enter a weight between ${num(fromKg(30, unit))} and ${num(fromKg(300, unit))} ${unit}.`)}</span>
        : <span className="small muted" role="alert">{t('La meta tiene que ser distinta de tu peso de partida (al menos 0,5 kg de diferencia).', 'The goal must differ from your starting weight (at least 0.5 kg).')}</span>)}
      {pastDate && <span className="small muted" role="alert">{t('La fecha de la meta tiene que ser de hoy en adelante.', 'The goal date must be today or later.')}</span>}
      <span className="small muted">{from
        ? t(`Partes de ${num(fromKg(from, unit))} ${unit}. Se mide con la tendencia de tus pesadas (Perfil → Medidas), no con la última, que varía mucho de un día a otro.`, `You start from ${num(fromKg(from, unit))} ${unit}. It uses the trend of your weigh-ins (Profile → Measurements), not the last one, which varies a lot day to day.`)
        : t('Primero apunta tu peso en Perfil → Medidas.', 'First log your weight in Profile → Measurements.')}</span>
      {goal && <button className="btn secondary danger" onClick={() => { withUndo(t('Meta quitada', 'Goal removed'), () => updateSettings({ weightGoal: undefined })); onClose() }}>{t('Quitar la meta', 'Remove the goal')}</button>}
    </Sheet>
  )
}

function GoalSheet({ sessions, unit, onClose }: { sessions: Session[]; unit: Unit; onClose: () => void }) {
  const { settings } = useData()
  const [exercise, setExercise] = useState<Exercise>()
  const [kgText, setKgText] = useState('')
  const [by, setBy] = useState('')
  if (!exercise) return <ExercisePicker single title={t('Meta: elige el ejercicio', 'Goal: pick the exercise')} onClose={onClose} onDone={(list) => {
    const e = list[0]
    const best = records(sessions).find((r) => r.exerciseId === e.id)?.e1rm ?? 0
    const step = unit === 'kg' ? 5 : 10
    setKgText(String(Math.ceil((fromKg(best, unit) + step) / step) * step))
    setExercise(e)
  }} />
  const value = parseDecimal(kgText)
  const best = records(sessions).find((r) => r.exerciseId === exercise.id)?.e1rm ?? 0
  const kg = value ? toKg(value, unit) : 0
  const valid = kg > best && kg < 1000
  const save = () => {
    if (!valid) return
    const goal: LiftGoal = { id: uid(), exerciseId: exercise.id, name: exercise.name, kg, from: best, createdAt: Date.now(), ...(by ? { by: new Date(`${by}T12:00:00`).getTime() } : {}) }
    updateSettings({ liftGoals: [...(settings.liftGoals ?? []), goal] })
    onClose()
  }
  return (
    <Sheet title={t('Nueva meta', 'New goal')} onClose={onClose} left={<button className="nav-btn" onClick={onClose}>{t('Cancelar', 'Cancel')}</button>}
      footer={<button className="btn primary block" disabled={!valid} onClick={save}>{t('Guardar meta', 'Save goal')}</button>}>
      <div className="list">
        <div className="list-row"><span className="grow">{t('Ejercicio', 'Exercise')}</span><strong>{exercise.name}</strong></div>
        <label className="list-row">
          <span className="grow">{t('Quiero llegar a', 'I want to reach')}</span>
          <input inputMode="decimal" style={{ textAlign: 'right', width: 80, fontSize: 17 }} value={kgText} onChange={(e) => setKgText(e.target.value)} aria-label={t('Peso de la meta', 'Goal weight')} />
          <span className="muted">{unit}</span>
        </label>
        <label className="list-row">
          <span className="grow">{t('Para (opcional)', 'By (optional)')}</span>
          <input type="date" value={by} min={dayKey()} onChange={(e) => setBy(e.target.value)} aria-label={t('Fecha de la meta', 'Goal date')} />
        </label>
      </div>
      <span className="small muted">{best > 0
        ? t(`Ahora tu máximo estimado es ${int(fromKg(best, unit))} ${unit}. La meta tiene que ser mayor.`, `Your estimated max is now ${int(fromKg(best, unit))} ${unit}. The goal must be higher.`)
        : t('Aún no tienes series con peso en este ejercicio: la previsión saldrá cuando entrenes unas semanas.', 'You have no weighted sets in this exercise yet: the forecast will appear after a few weeks of training.')}</span>
    </Sheet>
  )
}

/** Ejercicios hechos el último mes que no mejoran desde hace varias sesiones. */
function Stalls({ sessions, unit }: { sessions: Session[]; unit: Unit }) {
  const list = useMemo(() => stalls(sessions, Date.now() - 30 * 86400000), [sessions])
  const [all, setAll] = useState(false)
  if (!list.length) return null
  // Los 3 primeros; el resto, al tocar «Ver todos» (con muchos, la lista tapaba el resumen).
  return (
    <Card title={t(`Sin mejorar últimamente (${list.length})`, `Not improving lately (${list.length})`)} icon={TrendingDown} className="stat-poster">
      {(all ? list : list.slice(0, 3)).map((x) => (
        <button key={x.exerciseId} className="row" style={{ textAlign: 'left' }} onClick={() => navigate('progress', 'exercise', x.exerciseId)}>
          <Thumb exerciseId={x.exerciseId} size={36} />
          <span className="grow">
            <span className="bold clamp-2" style={{ fontSize: 15 }}>{x.name}</span>
            <span className="small muted">{t(`Igual ${STALL_SESSIONS} veces · máx. est. ${int(fromKg(x.best, exerciseUnit(x.exerciseId, unit)))} ${exerciseUnit(x.exerciseId, unit)}`, `Same ${STALL_SESSIONS} times · est. max ${int(fromKg(x.best, exerciseUnit(x.exerciseId, unit)))} ${exerciseUnit(x.exerciseId, unit)}`)}</span>
          </span>
        </button>
      ))}
      {list.length > 3 && <button className="nav-btn" style={{ alignSelf: 'flex-start', fontWeight: 600 }} onClick={() => setAll(!all)}>{all ? t('Ver menos', 'Show fewer') : t(`Ver todos (${list.length})`, `Show all (${list.length})`)}</button>}
      <span className="small muted">
        {t('Es normal atascarse. Si tu rutina sube el peso sola, primero probará a bajarlo un poco; si sigues igual, te propondremos una descarga (menos series y un 10 % menos de peso) o un ejercicio parecido.',
          'Getting stuck is normal. If your routine raises the weight on its own, it first tries lowering it a little; if you stay stuck, we will suggest a deload (fewer sets and 10% less weight) or a similar exercise.')}
      </span>
    </Card>
  )
}

let savedHistoryQuery = ''
/** Apuntar un entrenamiento que no se registró en su momento. */
function LogPastButton() {
  const [draft, setDraft] = useState<Session>()
  return (
    <>
      <button className="btn secondary" onClick={() => setDraft(blankPastSession())}><Plus size={18} /> {t('Apuntar un entreno pasado', 'Log a past workout')}</button>
      {draft && <SessionEditSheet session={draft} isNew onClose={() => setDraft(undefined)} />}
    </>
  )
}

function History({ sessions: all, unit }: { sessions: Session[]; unit: Unit }) {
  const [query, setQuery] = useState(savedHistoryQuery)
  const search = (q: string) => { savedHistoryQuery = q; setQuery(q) }
  const sessions = useMemo(() => searchSessions(all, query, unit), [all, query, unit])
  // Con años de historial se pintan de 50 en 50 al ir bajando (pintarlos todos de golpe se notaba).
  const { shown, sentinel } = useProgressive(sessions, query)
  const total = new Map<string, number>()
  for (const s of sessions) {
    const key = monthYear(s.start)
    total.set(key, (total.get(key) ?? 0) + 1)
  }
  const months = new Map<string, Session[]>()
  for (const s of shown) {
    const key = monthYear(s.start)
    months.set(key, [...(months.get(key) ?? []), s])
  }
  return (
    <>
      <LogPastButton />
      <label className="search">
        <Search size={18} />
        <input type="search" placeholder={t('Ejercicio, nombre o peso', 'Exercise, name or weight')} value={query} onChange={(e) => search(e.target.value)} aria-label={t('Buscar en el historial', 'Search history')} />
        {query && <button onClick={() => search('')} aria-label={t('Borrar', 'Clear')}><X size={18} /></button>}
      </label>
      {query.trim() && <span className="small muted">{sessions.length === 1 ? t('1 entrenamiento', '1 workout') : t(`${sessions.length} entrenamientos`, `${sessions.length} workouts`)}</span>}
      {[...months].map(([month, list]) => (
        <div key={month} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="list-header">{month} · {total.get(month)}</div>
          <div className="list">
            {list.map((s) => <SessionRow key={s.id} session={s} unit={unit} onClick={() => navigate('progress', 'session', s.id)} />)}
          </div>
        </div>
      ))}
      {sentinel}
    </>
  )
}

function Records({ sessions, unit }: { sessions: Session[]; unit: Unit }) {
  // Los grandes básicos con barra primero; el resto, por orden alfabético (el sort es estable).
  // Mismo criterio que el Informe: los básicos primero (por 1RM estimado) y luego el resto.
  const list = records(sessions).sort(byLiftRank)
  // En modo sencillo, la mejor serie tal cual: «8 kg · máx. est.» tras una serie de 6 × 10 parecía que se había levantado 8.
  const simple = useData().settings.simpleMode === true
  if (!list.length) return <Empty icon={Trophy} title={t('Sin récords', 'No records')} message={t('Los récords aparecen al registrar series con peso.', 'Records appear when you log sets with weight.')} />
  return (
    <>
      <div className="list">
        {list.map((r) => (
          <button key={r.exerciseId} className="list-row record-row" onClick={() => navigate('progress', 'exercise', r.exerciseId)}>
            <Thumb exerciseId={r.exerciseId} size={44} />
            <span className="grow">
              <span className="bold clamp-2" style={{ fontSize: 15 }}>{r.name}</span>
              <span className="small muted">{liftText(r, exerciseUnit(r.exerciseId, unit), addsLoad(r))} × {r.reps} · {dateNear(r.date)}</span>
            </span>
            {!simple && <span style={{ textAlign: 'right' }}>
              <span className="bold" style={{ display: 'block' }}>{r.added === undefined && addsLoad(r) ? '+' : ''}{int(fromKg(r.e1rm, exerciseUnit(r.exerciseId, unit)))} {exerciseUnit(r.exerciseId, unit)}</span>
              <span className="tiny muted">{t('máx. est.', 'est. max')}</span>
            </span>}
          </button>
        ))}
      </div>
      <p className="list-footer">{simple ? t('Tu mejor serie de cada ejercicio. Toca uno para ver su evolución.', 'Your best set of each exercise. Tap one to see how it has progressed.') : t('Mejor serie de cada ejercicio según su máximo estimado (fórmula de Epley, hasta 12 repeticiones). Toca uno para ver su evolución.', 'Best set of each exercise by its estimated max (Epley formula, up to 12 reps). Tap one to see its progress.')}</p>
    </>
  )
}

type Metric = 'e1rm' | 'weight' | 'volume' | 'distance' | 'duration'

/** Sesiones de más nueva a más vieja, juntando las seguidas que repiten peso, repeticiones y máximo estimado. */
function sessionRuns(points: ExercisePoint[]): { p: ExercisePoint; from: number; to: number; count: number }[] {
  const runs: { p: ExercisePoint; from: number; to: number; count: number }[] = []
  for (const p of [...points].reverse()) {
    const last = runs[runs.length - 1]
    if (last && last.p.maxWeight === p.maxWeight && last.p.repsAtMax === p.repsAtMax && Math.abs(last.p.e1rm - p.e1rm) < 0.01) {
      last.from = p.date
      last.count++
    } else runs.push({ p, from: p.date, to: p.date, count: 1 })
  }
  return runs
}

export function ExerciseProgressScreen({ id }: { id: string }) {
  const data = useData()
  const unit = unitFor(data.settings.exerciseModes, id, data.settings.unit)
  const sessions = useMemo(() => finishedSessions(data), [data])
  const points = useMemo(() => exerciseHistory(id, sessions), [id, sessions])
  // Dominadas, fondos… sin peso corporal conocido: lo apuntado es solo el lastre, con su «+».
  const lastre = addsLoad({ exerciseId: id })
  const name = sessions.flatMap((s) => s.exercises).find((e) => e.exerciseId === id)?.name ?? t('Ejercicio', 'Exercise')
  // Cardio y ejercicios por tiempo (plancha, remo, cinta): sin pesos, «máx. estimado 0 kg» no decía nada.
  const noLoad = points.length > 0 && points.every((p) => p.maxWeight === 0 && (p.maxDistance > 0 || p.maxDuration > 0))
  const hasKm = points.some((p) => p.maxDistance > 0)
  const [chosen, setMetric] = useState<Metric>('e1rm')
  const metric: Metric = !noLoad ? chosen : chosen === 'duration' || !hasKm ? 'duration' : 'distance'
  const [detail, setDetail] = useState(false)
  // Dominadas, fondos…: el peso máximo es el lastre (con el peso corporal sumado, la gráfica sube o baja
  // con la báscula y no con lo que se mete en el cinturón).
  const weighted = points.some((p) => p.addedAtMax !== undefined)
  // En la máquina asistida lo que se apunta es la ayuda: ni «lastre» ni «lo más que has levantado».
  const assisted = sessions.some((s) => s.exercises.some((e) => e.exerciseId === id && e.assisted))
  const value = (p: (typeof points)[number]) => metric === 'distance' ? p.maxDistance : metric === 'duration' ? Math.round(p.maxDuration / 6) / 10 : fromKg(metric === 'e1rm' ? p.e1rm : metric === 'weight' ? (weighted ? p.addedAtMax ?? 0 : p.maxWeight) : p.volume, unit)
  // Rango de la gráfica: con años de historial, todas las sesiones juntas eran una mancha.
  const [range, setRange] = useState<'3m' | '6m' | '1y' | 'all'>('all')
  const shown = useMemo(() => {
    const months = range === '3m' ? 3 : range === '6m' ? 6 : range === '1y' ? 12 : 0
    const since = months ? new Date(new Date().setMonth(new Date().getMonth() - months)).getTime() : 0
    const inRange = points.filter((p) => p.date >= since)
    // Más de 60 puntos: el mejor de cada semana (la gráfica sigue contando el mejor momento, sin ruido).
    if (inRange.length <= 60) return inRange
    const weeks = new Map<number, (typeof points)[number]>()
    for (const p of inRange) {
      const w = Math.floor(p.date / (7 * 864e5))
      const best = weeks.get(w)
      if (!best || p.e1rm > best.e1rm) weeks.set(w, p)
    }
    return [...weeks.values()].sort((a, b) => a.date - b.date)
  }, [points, range])
  const first = shown[0] ?? points[0]
  const last = shown[shown.length - 1] ?? points[points.length - 1]
  const change = shown.length >= 2 ? value(last) - value(first) : 0

  return (
    <>
      <NavBar showBack title={name} right={<button className="icon-btn" onClick={() => setDetail(true)} aria-label={t('Técnica', 'Technique')}><Info size={19} /></button>} />
      <div className="screen with-nav">
        <Segmented value={metric} onChange={setMetric} options={noLoad ? [
          ...(hasKm ? [{ value: 'distance' as const, label: t('Distancia', 'Distance') }] : []),
          { value: 'duration' as const, label: t('Tiempo', 'Time') },
        ] : [
          { value: 'e1rm', label: t('Máx. estimado', 'Est. max') },
          { value: 'weight', label: assisted ? t('Ayuda', 'Assist') : weighted ? t('Lastre máx.', 'Max added') : t('Peso máx.', 'Max weight') },
          { value: 'volume', label: t('Volumen', 'Volume') },
        ]} />
        <Card>
          {points.length >= 2 && (
            <Segmented value={range} onChange={setRange} options={[
              { value: '3m', label: t('3 meses', '3 mo') }, { value: '6m', label: t('6 meses', '6 mo') },
              { value: '1y', label: t('1 año', '1 yr') }, { value: 'all', label: t('Todo', 'All') },
            ]} />
          )}
          {shown.length >= 2 ? (
            <>
              <LineChart points={shown.map((p) => ({ x: p.date, y: value(p) }))} />
              <span className="row" style={{ gap: 8, alignItems: 'baseline' }}>
                {/* En asistidas el valor es la ayuda en negativo: subir es necesitar menos ayuda («−10 kg de ayuda»), no «+10 kg». */}
                <strong className="delta-big" style={{ color: change >= 0 ? 'var(--text)' : 'var(--red-text)' }}>{assisted && metric === 'weight'
                  ? t(`${change > 0 ? '−' : change < 0 ? '+' : ''}${num(Math.abs(Math.round(change * 2) / 2))} ${unit} de ayuda`, `${change > 0 ? '−' : change < 0 ? '+' : ''}${num(Math.abs(Math.round(change * 2) / 2))} ${unit} of help`)
                  : `${change >= 0 ? '+' : '−'}${num(Math.abs(Math.round(change * 2) / 2))} ${metric === 'distance' ? 'km' : metric === 'duration' ? 'min' : unit}`}</strong>
                <span className="small muted">{t('desde el', 'since')} {last.date - first.date > 300 * 864e5 ? dateYear(first.date) : shortDay(first.date)}</span>
              </span>
              {metric === 'e1rm' && <span className="small muted">{t('Máximo estimado (1RM): el peso que podrías levantar una sola vez, calculado a partir de tus series.', 'Estimated max (1RM): the weight you could lift once, worked out from your sets.')}{weighted ? ` ${t('Incluye tu peso corporal.', 'Includes your bodyweight.')}` : ''}</span>}
              {metric === 'weight' && assisted && <span className="small muted">{t('La ayuda de la máquina en tu mejor serie de cada sesión: cuanto menos, mejor.', 'The machine assistance in your best set of each session: the less, the better.')}</span>}
              {metric === 'weight' && weighted && !assisted && <span className="small muted">{t('El peso que añades con cinturón o chaleco en tu mejor serie de cada sesión.', 'The weight you add with a belt or vest in your best set of each session.')}</span>}
            </>
          ) : (
            <span className="muted">{points.length >= 2 ? t('Sin sesiones de este ejercicio en este rango: elige otro.', 'No sessions of this exercise in this range: pick another.') : t('Necesitas al menos dos sesiones de este ejercicio para ver la gráfica.', 'You need at least two sessions of this exercise to see the chart.')}</span>
          )}
        </Card>
        {/* Con ayuda de máquina, «lo más que has levantado» no tiene sentido. */}
        {!assisted && <RepRecordsCard exerciseId={id} sessions={sessions} unit={unit} />}
        {noLoad ? (
          <>
            <div className="list-header">{t('Sesiones', 'Sessions')}</div>
            <div className="list">
              {[...points].reverse().map((p) => (
                <div key={p.date} className="list-row">
                  <span className="grow">{dateNear(p.date)}</span>
                  <span className="bold">{[p.maxDistance > 0 ? `${num(p.maxDistance)} km` : '', p.maxDuration > 0 ? clock(p.maxDuration) : ''].filter(Boolean).join(' · ')}</span>
                </div>
              ))}
            </div>
          </>
        ) : <>
        <div className="list-header session-head"><span>{t('Sesiones', 'Sessions')}</span><span title={points.some((p) => p.addedAtMax !== undefined) ? t('Lastre: el peso extra que añades a tu cuerpo', 'Added: the extra weight on top of your body') : undefined}>{assisted ? t('Ayuda', 'Assist') : points.some((p) => p.addedAtMax !== undefined) ? t('Lastre', 'Added') : t('Serie', 'Set')}</span><span>{t('Máx. est.', 'Est. max')}</span><span>{t('Cambio', 'Change')}</span></div>
        <div className="list">
          {sessionRuns(points).map((run, i, runs) => {
            // Cambio del máximo estimado respecto al grupo anterior (el siguiente en la lista, que va de nuevo a viejo).
            const before = runs[i + 1]
            const diff = before ? fromKg(run.p.e1rm - before.p.e1rm, unit) : 0
            return (
              <div key={run.from} className="list-row session-row">
                <span>
                  {run.count > 1 ? `${shortDay(run.from)}–${shortDay(run.to)}` : shortDay(run.to)}
                  {run.count > 1 && <span className="tiny muted" style={{ display: 'block' }}>{t(`${run.count} sesiones iguales`, `${run.count} same sessions`)}</span>}
                </span>
                {/* Con lastre, el lastre («+12,5 kg», «−20 kg» asistida) y no el total con decimales del peso corporal;
                    en corto para que quepa la fecha (el título de la columna ya dice que va sobre tu peso). */}
                <span className="small muted">{run.p.addedAtMax !== undefined
                  ? (run.p.addedAtMax === 0 ? t('tu peso', 'bodyweight') : `${run.p.addedAtMax > 0 ? '+' : '−'}${weight(Math.abs(run.p.addedAtMax), unit)}`)
                  : `${lastre && run.p.maxWeight > 0 ? '+' : ''}${weightValue(run.p.maxWeight, unit)}`} × {run.p.repsAtMax}</span>
                <span className="bold">{lastre && run.p.addedAtMax === undefined ? '+' : ''}{int(fromKg(run.p.e1rm, unit))} {unit}</span>
                <span className="session-delta">{Math.abs(diff) >= 0.5 ? `${diff > 0 ? '+' : '−'}${int(Math.abs(diff))} ${unit}` : '—'}</span>
              </div>
            )
          })}
        </div>
        </>}
      </div>
      {detail && <ExerciseSheet exerciseId={id} onClose={() => setDetail(false)} />}
    </>
  )
}
