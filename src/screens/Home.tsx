import { activePause, endPause, pausedWeek, startPause } from '../lib/pause'
import { CalendarCheck, Camera, Check, Flame, Scale, ChevronRight, Compass, Users, Download, Dumbbell, HeartPulse, PauseCircle, Play, Share, Smartphone, Star, Timer, Utensils, WandSparkles, X, Zap } from 'lucide-react'
import { shows, SIMPLE_HIDDEN, MORE_AFTER } from '../lib/features'
import { lazy, Suspense, useMemo, useState, type CSSProperties } from 'react'
import { Card, Progress, useTick, useToast, announce } from '../components/ui'
import { dayPlan, weekDone, weekdayIndex } from '../lib/schedule'
import { weekRecap } from '../lib/recap'
import { photoDue, streakAtRisk, weighDue } from '../lib/reminders'
import { fillBodyweights } from '../lib/bodyweight'
import { addDays, clock, day, int, parseDecimal, relative, startOfDay, startOfWeek, toKg, tons, uid, weight, shortDay } from '../lib/format'
import { dayGoalOptions, dayKey, dayTotals, goalsForDay, mealLabel } from '../lib/nutrition'
import { dueMeals } from '../lib/foodReminders'
import { isIOS, isStandalone, promptInstall, useCanPromptInstall } from '../lib/pwa'
import { navigate } from '../lib/router'
import { countsForStreak, sessionVolume, streakWeeks } from '../lib/stats'
import { activeSession, finishedSessions, update, updateSettings, useData, type Routine, type Session } from '../lib/store'
import { nextRoutine, openWorkout, previewRoutine, routineFacts, startEmpty, startRoutine } from '../lib/workout'
import { backupNotice, exportBackup, snoozeBackup } from '../lib/protect'
import { equipmentLabel, muscleSummary } from '../lib/labels'
import { breakDays } from '../lib/extras'
import { comeBack } from '../lib/readiness'
import { equipmentOf, exerciseUnit } from '../lib/weightLadder'
import { RECOVERING, useRecovery } from '../components/Recovery'
import { BlockStatus } from '../components/Block'
import { blockWeek } from '../lib/block'
import { SessionRow } from '../components/SessionRow'
import { forgottenGroups } from '../lib/forgotten'
import { MAIN_GROUPS } from '../lib/labels'
import { locale, plural, t, colon } from '../lib/i18n'
import { shareReminderDue } from '../lib/friendReminder'

// El entrenador tira del generador y de las alternativas; las novedades, de la lista entera: se cargan
// después de pintar Inicio.
const Moments = lazy(() => import('../components/Moments'))
const CoachCard = lazy(() => import('../components/Coach').then((m) => ({ default: m.CoachCard })))
const PosterFigure = lazy(() => import('../components/PosterFigure'))


export function HomeScreen() {
  const data = useData()
  const sessions = useMemo(() => finishedSessions(data), [data])
  const active = activeSession(data)
  const next = nextRoutine(data)
  const { name, weeklyGoal, unit } = data.settings
  const { settings } = data
  const weekStart = startOfWeek(Date.now()).getTime()
  const thisWeek = sessions.filter((s) => s.start >= weekStart && countsForStreak(s))
  // Semanas del calendario (no 7 × 24 h): con el cambio de hora no cuadraban.
  const prevWeekStart = addDays(new Date(weekStart), -7).getTime()
  const lastWeek = sessions.filter((s) => s.start >= prevWeekStart && s.start < weekStart)
  const thisMonth = sessions.filter((s) => new Date(s.start).getMonth() === new Date().getMonth() && new Date(s.start).getFullYear() === new Date().getFullYear())
  const pause = activePause(settings.pauses)
  const streak = streakWeeks(sessions, Date.now(), settings.pauses)
  // Con la semana en pausa la racha ya está a salvo: nada que avisar.
  const risk = pausedWeek(settings.pauses, Date.now()) ? undefined : streakAtRisk(sessions.map((s) => s.start), streak)
  const recapDue = useMemo(() => weekdayIndex(Date.now()) <= 1 && data.settings.recapSeen !== weekStart && !!weekRecap(data, addDays(new Date(weekStart), -7).getTime()), [data, weekStart])
  // Si la tarjeta de «Siguiente» ya avisa de que sigues recuperándote, la copia espera: dos avisos juntos empujaban la semana fuera de la pantalla.
  const recovery = useRecovery(sessions)
  const trainedTodayHome = trainedOnToday(sessions)
  const recoveryHint = !!next && !trainedTodayHome && !routineFacts(data, next).deload
    && recovery.some((g) => g.ready < RECOVERING && g.muscles.some((m) => next.exercises.some((e) => e.muscle === m)))
  const notice = ([
    ['risk', !!risk],
    ['backup', backupNotice(data, sessions.length, { recoveryHint, trainedToday: trainedTodayHome })], // el día que entrenas la copia espera al siguiente
    ['recap', recapDue],
    ['weigh', weighDue(data)],
    ['photo', shows(settings, 'photos') && photoDue(data)],
    ['friend', shows(settings, 'friends') && shareReminderDue(data)],
    ['more', !!settings.simpleMode && settings.hidden?.some((f) => SIMPLE_HIDDEN.includes(f)) === true && !settings.moreAsked && sessions.length >= MORE_AFTER],
  ] as const).find(([, due]) => due)?.[0]

  // Las cifras de la semana (racha, mes, peso movido) en una línea.
  const weekFacts: string[] | undefined = sessions.length > 0 ? [
        streak === 1 ? t('Racha de 1 semana', '1-week streak') : t(`Racha de ${streak} semanas`, `${streak}-week streak`),
        // Sin ningún entreno este mes (a principios de mes) «0 este mes» no dice nada: se omite.
        ...(thisMonth.length ? [t(`${thisMonth.length} este mes`, `${thisMonth.length} this month`)] : []),
        // Lo de esta semana con dos entrenos o más. Con uno solo, su volumen ya sale en «Últimos entrenamientos», y sin
        // ninguno, el de la pasada sale en su resumen de arriba: en esos casos, lo movido este mes (la misma cifra dos
        // veces, si no). Sin resumen y sin entrenos, la semana pasada.
        thisWeek.length > 1
          ? t(`${tons(thisWeek.reduce((n, x) => n + sessionVolume(x), 0), unit, true)} esta semana`, `${tons(thisWeek.reduce((n, x) => n + sessionVolume(x), 0), unit, true)} this week`)
          : (thisWeek.length === 1 || notice === 'recap') && thisMonth.length
            ? t(`${tons(thisMonth.reduce((n, x) => n + sessionVolume(x), 0), unit, true)} este mes`, `${tons(thisMonth.reduce((n, x) => n + sessionVolume(x), 0), unit, true)} this month`)
            : !lastWeek.some((x) => sessionVolume(x) > 0) ? '' // «0 kg la sem. pasada» sin entrenos no dice nada
              : t(`${tons(lastWeek.reduce((n, x) => n + sessionVolume(x), 0), unit, true)} la sem. pasada`, `${tons(lastWeek.reduce((n, x) => n + sessionVolume(x), 0), unit, true)} last week`),
      ].filter(Boolean) : undefined
  const weekProps: WeekProps = { sessions: thisWeek, goal: weeklyGoal, weekStart, planned: data.settings.trainingDays }
  // Con cartel, de las cifras queda solo la racha, junto al calendario (el mes y lo movido ya están en Progreso).
  const posterWeek: WeekProps = { ...weekProps, streak: streak > 0 ? weekFacts?.[0] : undefined }

  return (
    <div className="screen">
      <header className="large-title">
        <div className="grow">
          <p className="subtitle">{day(Date.now())}</p>
          <h1>{greeting(name)}</h1>
        </div>
      </header>

      {/* Lo que se celebra, arriba: debajo del entreno quedaba tras la barra, con confeti sin saber por qué. */}
      {!active && <Suspense fallback={null}><Moments /></Suspense>}

      {pause && !active && (
        <Card title={t('Racha en pausa', 'Streak paused')} icon={PauseCircle}>
          <span className="small muted">{t(`En pausa desde el ${shortDay(pause.from)}: no pierdes la racha ni te avisamos para entrenar. Se quita sola al terminar un entreno.`, `Paused since ${shortDay(pause.from)}: your streak is safe and we will not remind you to train. It ends by itself when you finish a workout.`)}</span>
          <button className="btn secondary" onClick={() => {
            updateSettings({ pauses: endPause(settings.pauses) })
            // La tarjeta desaparece con su botón: el foco, al título, y se dice lo que ha pasado.
            const title = document.querySelector<HTMLElement>('.screen h1')
            title?.setAttribute('tabindex', '-1')
            title?.focus({ preventScroll: true })
            announce(t('Pausa terminada', 'Pause ended'))
          }}>{t('Reanudar', 'Resume')}</button>
        </Card>
      )}

      {/* Lo primero, lo que toca hoy: los avisos y novedades van debajo (también el de iPhone: antes ocupaba la primera pantalla). */}
      {active ? <ContinueCard session={active} week={posterWeek} /> : next ? <NextCard routine={next} sessions={sessions} week={posterWeek} /> : guideVisible(data, sessions.length) ? null : (
        <Card title={data.routines.length ? t('Prepara tu próxima rutina', 'Set up your next routine') : t('Crea tu primer programa', 'Create your first program')} icon={WandSparkles}>
          <span className="muted small">{t('Responde unas preguntas y te preparamos una rutina adaptada a tu objetivo y material.', 'Answer a few questions and we will build a routine for your goal and equipment.')}</span>
          <button className="btn primary" onClick={() => navigate('routines')}>{t('Ir a Rutinas', 'Go to Routines')}</button>
        </Card>
      )}
      <IosDataWarning />



      {/* Un solo aviso a la vez, el más urgente: antes se apilaban novedades, resumen, racha, copia…
          y lo útil (la semana, las comidas) quedaba a dos pantallas. Al cerrarlo sale el siguiente. */}
      {!active && (() => {
        switch (notice) {
          case 'risk': return (
            <Card title={risk!.streak === 1 ? t('Tu racha de 1 semana está en juego', 'Your 1-week streak is at stake') : t(`Tu racha de ${risk!.streak} semanas está en juego`, `Your ${risk!.streak}-week streak is at stake`)} icon={Flame}>
              <span className="small muted">{risk!.daysLeft === 1
                ? t('Esta semana aún no has entrenado: hoy es el último día para mantenerla. Aunque sea un entreno corto, cuenta.', 'You have not trained this week yet: today is the last day to keep it. Even a short workout counts.')
                : t('Esta semana aún no has entrenado: entrena hoy o mañana para mantenerla. Aunque sea un entreno corto, cuenta.', 'You have not trained this week yet: train today or tomorrow to keep it. Even a short workout counts.')}</span>
              <button className="link-btn small" style={{ alignSelf: 'flex-start' }} onClick={() => { updateSettings({ pauses: startPause(settings.pauses, Date.now()) }); announce(t('Racha en pausa', 'Streak paused')) }}>{t('Vacaciones, enfermedad o lesión: pausar', 'Holiday, illness or injury: pause')}</button>
            </Card>
          )
          case 'backup': return <BackupCard lastBackupAt={data.settings.lastBackupAt} />
          case 'recap': return <WeekRecapCard weekStart={weekStart} />
          case 'weigh': return <WeighInCard />
          case 'photo': return <PhotoReminderCard />
          case 'friend': return <FriendReminderCard friends={data.friends.length} />
          case 'more': return (
            <Card title={t('¿Quieres ver más funciones?', 'Want to see more features?')} icon={Compass}>
              <span className="muted small">{t('Ya llevas unos cuantos entrenos. Si quieres, ahora puedes apuntar comidas, retos con amigos y calculadoras. Lo cambias cuando quieras en Perfil.', 'You have a few workouts in. If you like, you can now log food, challenge friends and use the calculators. You can change it any time in Profile.')}</span>
              <div className="row" style={{ gap: 8 }}>
                <button className="btn secondary grow" onClick={() => updateSettings({ moreAsked: true, hidden: (settings.hidden ?? []).filter((f) => !SIMPLE_HIDDEN.includes(f)) })}>{t('Mostrar', 'Show')}</button>
                <button className="link-btn backup-later" onClick={() => updateSettings({ moreAsked: true })}>{t('Ahora no', 'Not now')}</button>
              </div>
            </Card>
          )
          default: return null
        }
      })()}

      {!active && blockWeek(data.settings.block) && <div className="card"><BlockStatus /></div>}


      {/* La guía va debajo del siguiente entreno: «Empezar» queda siempre a la vista. */}
      {!active && guideVisible(data, sessions.length) && <GuideCard next={next} />}

      {/* Con cartel (siguiente entreno o entreno en curso), la semana y la racha van dentro de él; sin cartel (usuario
          nuevo), la tarjeta de siempre. */}
      {!(active || next) && <WeekCard {...weekProps} facts={weekFacts} />}

      {/* El entrenador tira del generador y de las alternativas: se carga después de pintar Inicio. */}
      {/* El día que ya has entrenado, el consejo espera: con «Hoy ya has entrenado» y la copia eran tres bloques. */}
      {/* Tras una pausa larga, «Volver con calma» ya es la propuesta: el entrenador esperaba con otra (descarga y cambios) a la vez. */}
      {/* Con el aviso de copia a la vista tampoco: dos tarjetas grandes seguidas empujaban Comidas y los accesos. */}
      {!active && !trainedTodayHome && !pause && notice !== 'backup' && breakDays(sessions) === undefined && <Suspense fallback={null}><CoachCard /></Suspense>}

      {shows(settings, 'food') && <FoodTodayCard />}

      {/* Las herramientas, en una rejilla de 2 × 2 (antes, cuatro filas con explicación: media pantalla). */}
      <div className="home-tools">
        {([
          [Zap, t('Entreno libre', 'Free workout'), t('Sin rutina', 'No routine'), startEmpty],
          [Flame, t('Entreno del día', 'Workout of the day'), t('Corto e intenso', 'Short and intense'), () => navigate('wod')],
          [Timer, t('Temporizador', 'Timer'), t('Intervalos y cronómetro', 'Intervals and stopwatch'), () => navigate('timer')],
          [Dumbbell, t('Ejercicios', 'Exercises'), t('Cómo se hacen', 'How to do them'), () => navigate('exercises')],
        ] as const).filter(([Icon]) => Icon !== Flame || shows(settings, 'wod')).map(([Icon, title, detail, go]) => (
          <button key={title} className="home-tool" onClick={go}>
            <Icon size={20} aria-hidden="true" />
            <span className="bold">{title}</span>
            <span className="small muted">{detail}</span>
          </button>
        ))}
      </div>

      {sessions.length > 0 && (
        <>
          <h2 className="section-title">{t('Últimos entrenamientos', 'Recent workouts')}</h2>
          <div className="list">
            {sessions.slice(0, 2).map((s) => <SessionRow key={s.id} session={s} unit={unit} onClick={() => navigate('progress', 'session', s.id)} />)}
          </div>
          <button className="nav-btn" style={{ alignSelf: 'flex-start', fontWeight: 600 }} onClick={() => navigate('progress')}>{t('Ver todo el historial', 'See full history')}</button>
        </>
      )}

      {/* Instalar es un aviso más: solo cuando no hay otro, y solo al empezar. Desde el 4.º entreno habla el
          entrenador (COACH_MIN_SESSIONS) y dos avisos juntos sobran: instalar sigue en Perfil. */}
      {!notice && sessions.length < 4 && <InstallBanner />}
    </div>
  )
}

/** Lo comido hoy frente al objetivo (Comidas). Solo si hay objetivo o algo apuntado hoy. */
function FoodTodayCard() {
  const data = useData()
  const today = dayKey()
  const entries = data.nutrition.entries.filter((e) => e.day === today)
  const base = data.settings.nutrition
  const goals = base && goalsForDay(base, data.nutrition.entries, today, dayGoalOptions(data))
  if (!goals && !entries.length) return null
  const totals = dayTotals(entries)
  const due = data.settings.foodReminders && shows(data.settings, 'food') ? dueMeals(data.nutrition.entries) : []
  // Compacta: la cifra en la línea del título y una sola línea debajo (antes, cifra grande, aviso del día, barra y
  // proteína: la tarjeta más alta de Inicio después del entreno).
  const shift = !goals?.proteinOnly && goals?.shift ? (goals.shift > 0
    ? t(`Día de entreno: +${int(goals.shift)} kcal`, `Training day: +${int(goals.shift)} kcal`)
    // Un día que no toca entrenar (tus días de Ajustes) es de descanso, como dice la tarjeta del entreno: no «sube al entrenar».
    : weekDone(data) || dayPlan(data.settings)?.today === false ? t(`Día de descanso: −${int(-goals.shift)} kcal`, `Rest day: −${int(-goals.shift)} kcal`)
      : t(`Sin entreno aún hoy: −${int(-goals.shift)} kcal (sube al entrenar)`, `No workout yet today: −${int(-goals.shift)} kcal (goes up when you train)`)) : ''
  const detail = goals?.proteinOnly
    ? (totals.p < goals.protein ? t(`Te quedan ${int(goals.protein - totals.p)} g`, `${int(goals.protein - totals.p)} g left`) : t('Objetivo cumplido', 'Goal reached'))
    // Sin nada apuntado, «Te quedan 2970 kcal» repetía la cifra de arriba: solo la proteína.
    : goals && totals.kcal === 0 ? t(`Proteína: ${int(goals.protein)} g`, `Protein: ${int(goals.protein)} g`) : goals ? [
      totals.kcal <= goals.kcal ? t(`Te quedan ${int(goals.kcal - totals.kcal)} kcal`, `${int(goals.kcal - totals.kcal)} kcal left`) : t(`${int(totals.kcal - goals.kcal)} kcal de más`, `${int(totals.kcal - goals.kcal)} kcal over`),
      totals.p < goals.protein ? t(`${int(goals.protein - totals.p)} g de proteína`, `${int(goals.protein - totals.p)} g of protein`) : t('proteína cumplida', 'protein reached'),
    ].join(totals.kcal <= goals.kcal && totals.p < goals.protein ? t(' y ', ' and ') : ' · ') : t(`Proteína ${int(totals.p)} g`, `Protein ${int(totals.p)} g`)
  return (
    <button className="card food-today" onClick={() => navigate('food')}>
      <span className="row food-today-head" style={{ gap: 8 }}>
        <Utensils size={17} />
        <strong className="grow">{t('Comidas de hoy', 'Food today')}</strong>
        <span className="food-today-total">
          {goals?.proteinOnly
            ? <span><strong className="food-today-kcal">{int(totals.p)}</strong><span className="muted small"> / {int(goals.protein)} g</span></span>
            : <span><strong className="food-today-kcal">{int(totals.kcal)}</strong><span className="muted small">{goals ? ` / ${int(goals.kcal)} kcal` : ' kcal'}</span></span>}
          <ChevronRight size={18} className="chevron" />
        </span>
      </span>
      {goals && <Progress value={goals.proteinOnly ? totals.p : totals.kcal} total={goals.proteinOnly ? goals.protein : goals.kcal} />}
      {/* Si hoy cuenta como día de entreno (o se acaba de empezar uno), se dice: si no, el objetivo cambia sin explicación. */}
      <span className="small muted">{[shift, detail].filter(Boolean).join(' · ')}</span>
      {due.length > 0 && <span className="small due">{t(`Falta apuntar: ${due.map((m) => mealLabel(m).toLowerCase()).join(', ')}`, `Not logged yet: ${due.map((m) => mealLabel(m).toLowerCase()).join(', ')}`)}</span>}
    </button>
  )
}

/** Letras de la palabra más larga: el CSS achica el título del cartel para que ninguna se parta («Hipertrof/ia»). */
/** «Día 1 · Cuerpo completo A»: «Día 1» va pequeño encima y el nombre debajo (antes el punto partía el cartel y dejaba «DÍA 1 ·» suelto). */
const posterName = (name: string) => {
  const k = name.indexOf(' · ')
  return k > 0 ? { kicker: name.slice(0, k), rest: name.slice(k + 3) } : { kicker: '', rest: name }
}
function PosterName({ name }: { name: string }) {
  const { kicker, rest } = posterName(name)
  return kicker ? <><span className="poster-kicker">{kicker}</span>{' '}{rest}</> : <>{rest}</>
}

const fitWords = (text: string) => ({ '--w': Math.max(6, ...text.split(/\s+/).map((w) => w.length)) }) as CSSProperties

/** Saludo según la hora: de 6 a 12 «Buenos días», hasta las 20 «Buenas tardes» y el resto «Buenas noches». */
function greeting(name: string | undefined, hour = new Date().getHours()): string {
  const morning = hour >= 6 && hour < 12
  const afternoon = hour >= 12 && hour < 20
  if (name) return `${morning ? t('Buenos días', 'Good morning') : afternoon ? t('Buenas tardes', 'Good afternoon') : t('Buenas noches', 'Good evening')}, ${name}`
  return morning ? t('¡Buenos días!', 'Good morning!') : afternoon ? t('¡Buenas tardes!', 'Good afternoon!') : t('¡Buenas noches!', 'Good evening!')
}

type WeekProps = { sessions: Session[]; goal: number; weekStart: number; planned?: number[]; streak?: string }

function NextCard({ routine, sessions, week }: { routine: Routine; sessions: Session[]; week: WeekProps }) {
  const data = useData()
  const duration = routineFacts(data, routine)
  // Grupos de la rutina (por su músculo principal) que todavía se están recuperando.
  const muscles = new Set(routine.exercises.map((e) => e.muscle))
  const tired = useRecovery(sessions).filter((g) => g.ready < RECOVERING && g.muscles.some((m) => muscles.has(m)))
  const plan = dayPlan(data.settings)
  const trainedToday = trainedOnToday(sessions)
  // Lo que se nota de un vistazo: días sin entrenar y el grupo que más tiempo llevas sin tocar.
  const daysOff = sessions.length ? Math.round((startOfDay(Date.now()).getTime() - startOfDay(Math.max(...sessions.map((s) => s.start))).getTime()) / 86400000) : undefined
  const forgotten = forgottenGroups(sessions)[0]
  // Con el objetivo de la semana ya cumplido, un entreno más es opcional: se dice y el botón pasa a secundario
  // (antes la semana decía «¡cumplido!» y aquí seguía «Empezar» como si tocara).
  const done = weekDone(data)
  // Ya entrenado hoy: el siguiente no toca hoy (antes salía «Empezar» en grande como si tocara otra vez).
  const paused = !!activePause(data.settings.pauses)
  const optional = paused || done || trainedToday || (!!plan && !plan.today)
  const away = breakDays(sessions)
  return (
    <section className="hero hero-poster" aria-labelledby="next-workout">
      <span className="hero-ribbon" aria-hidden="true" />
      <span className="small clamp-2 hero-meta">
        <span className="sr-only">{t('Siguiente entrenamiento', 'Next workout')}: </span>
        {paused ? t('En pausa · entrena solo si te apetece', 'Paused · train only if you feel like it')
          : done ? t('Semana cumplida · este es opcional', 'Week done · this one is optional')
          : trainedToday ? (plan
            ? t(`Hoy ya has entrenado · el próximo, el ${plan.next.toLocaleDateString(locale(), { weekday: 'long' })}`, `You already trained today · next one on ${plan.next.toLocaleDateString(locale(), { weekday: 'long' })}`)
            : t('Hoy ya has entrenado · este es el siguiente', 'You already trained today · this is the next one'))
          : plan ? (plan.today ? t('Hoy toca entrenar', 'Today is a training day')
          : t(`Hoy descansas · el próximo, el ${plan.next.toLocaleDateString(locale(), { weekday: 'long' })}`, `Rest day · next one on ${plan.next.toLocaleDateString(locale(), { weekday: 'long' })}`))
          : routine.programName ?? t('Siguiente entrenamiento', 'Next workout')}
      </span>
      {/* Cartel: el nombre enorme a la izquierda y, a la derecha, el cuerpo con lo que se trabaja hoy. */}
      <div className="poster-body">
        <div className="poster-text">
          <h2 id="next-workout" className={posterName(routine.name).rest.length > 11 ? 'long' : undefined} style={fitWords(posterName(routine.name).rest)}><PosterName name={routine.name} /></h2>
          <span className="muted">{muscleSummary(routine)}</span>
        </div>
        {/* Sitio reservado (alto fijo) mientras carga el dibujo: la tarjeta no salta. */}
        <div className="poster-figure">
          <Suspense fallback={null}><PosterFigure exercises={routine.exercises} name={routine.name} /></Suspense>
        </div>
      </div>
      {/* En una línea: tres cifras grandes empujaban la semana y «Empezar» hacia abajo. */}
      <span className="hero-line">
        {[
          `${routine.exercises.length} ${routine.exercises.length === 1 ? t('ejercicio', 'exercise') : t('ejercicios', 'exercises')}`,
          // Si ya la has hecho, es tu duración real (la mediana de las últimas veces), no una estimación.
          `~${duration.minutes} ${duration.measured ? t('min · lo habitual', 'min · usual') : t('minutos', 'minutes')}`,
          `${duration.sets} ${duration.deload ? t('series · descarga', 'sets · deload') : t('series', 'sets')}`,
        // Cada dato entero: «14» se quedaba al final de una línea y «series» sola en la siguiente.
        ].map((x) => x.replace(/ /g, '\u00a0')).join(' · ')}
      </span>
      {!paused && ((daysOff !== undefined && daysOff >= 3) || forgotten) ? (
        <span className="small hero-note">
          {[
            daysOff !== undefined && daysOff >= 3 ? t(`Último entreno hace ${daysOff} días`, `Last workout ${daysOff} days ago`) : '',
            forgotten ? t(`${t(...MAIN_GROUPS[forgotten.group][0])}: ${forgotten.days} días sin entrenarlo`, `${t(...MAIN_GROUPS[forgotten.group][0])}: ${forgotten.days} days untrained`) : '',
          ].filter(Boolean).join(' · ')}
        </span>
      ) : null}
      {/* En descarga ya se baja el peso: «algo menos de peso» sobraba. */}
      {/* Ya entrenado hoy, que sigues recuperándote es evidente: el aviso se queda para el día siguiente. */}
      {tired.length > 0 && !duration.deload && !trainedToday && !paused && (
        <span className="small row hero-warning">
          <HeartPulse size={15} style={{ flexShrink: 0 }} />
          <span>
            {t('Aún recuperándose', 'Still recovering')}{colon()}{recoveryText(tired)}.{' '}
            <span style={{ fontWeight: 400 }}>{t('Si entrenas y lo notas, baja un poco el peso en esos ejercicios.', 'If you train and can feel it, go a little lighter on those exercises.')}</span>
          </span>
        </span>
      )}
      {/* «Esta semana» dentro del cartel de hoy: antes era otra tarjeta que competía con él. */}
      <div className="poster-week"><WeekStrip {...week} /></div>
      <button className={`btn ${optional ? 'secondary' : 'primary'} start`} onClick={() => startRoutine(routine)}><Play size={19} fill="currentColor" /> {optional ? t('Empezar igualmente', 'Start anyway') : t('Empezar', 'Start')}</button>
      {away !== undefined && !paused && (
        <button className="btn secondary" onClick={() => startGently(routine, away)}>
          {t(`Volver con calma (${away >= 28 ? '−20' : '−10'} %)`, `Ease back in (${away >= 28 ? '−20' : '−10'}%)`)}
        </button>
      )}
      <BeforeGoing routine={routine} />
    </section>
  )
}

/** Tras dos semanas o más sin entrenar: la misma rutina con un 10 % menos (dos veces si ha pasado un mes). */
function startGently(routine: Routine, days: number) {
  startRoutine(routine)
  update((d) => {
    const session = activeSession(d)
    if (!session) return
    const history = finishedSessions(d)
    comeBack(session, days, d.settings.unit, d.settings.barKg, history, d.settings.exerciseModes)
  })
}

/** Plegado: el material y los pesos de los primeros ejercicios, para saberlo antes de salir de casa. */
function BeforeGoing({ routine }: { routine: Routine }) {
  const data = useData()
  const [open, setOpen] = useState(false)
  const preview = open ? previewRoutine(routine, data) : []
  const gear = [...new Set(routine.exercises.map((e) => equipmentOf(e.exerciseId)).filter((k): k is string => !!k && k !== 'bodyweight' && k !== 'other'))]
  const loads = preview.flatMap((e) => {
    const first = e.sets.find((s) => !s.warmup && s.weight > 0)
    return first ? [`${e.name} ${weight(first.weight, exerciseUnit(e.exerciseId, data.settings.unit))}`] : []
  }).slice(0, 3)
  return (
    <>
      <button className="btn plain btn-sm before-going" aria-expanded={open} onClick={() => setOpen(!open)}>{t('Antes de ir', 'Before you go')}</button>
      {open && (
        <span className="small">
          {gear.length > 0 && <span style={{ display: 'block' }}>{t('Material', 'Equipment')}{colon()}{gear.map(equipmentLabel).join(', ')}</span>}
          {loads.length > 0 && <span style={{ display: 'block' }}>{t('Empiezas con', 'You start with')}{colon()}{loads.join(' · ')}</span>}
          {!gear.length && !loads.length && t('Sin material: solo tú.', 'No equipment: just you.')}
        </span>
      )}
    </>
  )
}

/** Los lunes y martes: cómo fue la semana pasada (entrenos, marcas, comida y peso). Se cierra hasta la próxima. */
function WeekRecapCard({ weekStart }: { weekStart: number }) {
  const data = useData()
  const recap = useMemo(() => weekRecap(data, addDays(new Date(weekStart), -7).getTime()), [data, weekStart])
  if (weekdayIndex(Date.now()) > 1 || data.settings.recapSeen === weekStart || !recap) return null
  const unit = data.settings.unit
  const lines = [
    recap.workouts >= recap.goal
      ? t(`${recap.workouts} de ${recap.goal} entrenos: objetivo cumplido.`, `${recap.workouts} of ${recap.goal} workouts: goal reached.`)
      : t(`${recap.workouts} de ${recap.goal} entrenos.`, `${recap.workouts} of ${recap.goal} workouts.`),
    ...(recap.volume > 0 ? [t(`${tons(recap.volume, unit)} movidos.`, `${tons(recap.volume, unit)} moved.`)] : []),
    ...(recap.records ? [recap.records === 1 ? t('1 récord batido.', '1 record broken.') : t(`${recap.records} récords batidos.`, `${recap.records} records broken.`)] : []),
    ...(recap.food ? [t(`Comida: ${recap.food.met} de 7 días en tu objetivo, ${int(recap.food.protein)} g de proteína de media.`, `Food: ${recap.food.met} of 7 days on target, ${int(recap.food.protein)} g of protein on average.`)] : []),
    ...(recap.weight ? [t(`Peso: ${weight(recap.weight.kg, unit)}`, `Weight: ${weight(recap.weight.kg, unit)}`)
      + (recap.weight.change !== undefined && Math.abs(recap.weight.change) >= 0.05 ? ` (${recap.weight.change > 0 ? '+' : '−'}${weight(Math.abs(recap.weight.change), unit)})` : '') + '.'] : []),
  ]
  return (
    <Card title={t('Tu semana pasada', 'Your last week')} icon={CalendarCheck}>
      <ul className="recap-list">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
      <button className="btn secondary" onClick={() => updateSettings({ recapSeen: weekStart })}>{t('Entendido', 'Got it')}</button>
    </Card>
  )
}

/** Pesarse una vez por semana, sin salir de Inicio. */
function WeighInCard() {
  const { settings, measurements } = useData()
  const unit = settings.unit
  const [text, setText] = useState('')
  const value = parseDecimal(text)
  const kg = value !== null ? toKg(value, unit) : null
  const valid = kg !== null && kg >= 30 && kg <= 300
  const last = [...measurements].filter((m) => m.weight !== undefined).sort((a, b) => b.date - a.date)[0]
  const save = () => {
    if (!valid) return
    update((d) => { d.measurements.push({ id: uid(), date: Date.now(), weight: kg }) })
    fillBodyweights()
  }
  return (
    <Card title={t('¿Cuánto pesas hoy?', 'What do you weigh today?')} icon={Scale}>
      <span className="small muted">
        {last ? t(`La última vez: ${weight(last.weight!, unit)}, ${relative(last.date).toLowerCase()}. `, `Last time: ${weight(last.weight!, unit)}, ${relative(last.date).toLowerCase()}. `) : ''}
        {t('Pésate una vez por semana, mejor en ayunas: así se ajustan tus calorías y tus marcas de dominadas.', 'Weigh yourself once a week, ideally before breakfast: it keeps your calories and pull-up records accurate.')}
      </span>
      <div className="row" style={{ gap: 8 }}>
        <input className="field grow" inputMode="decimal" placeholder={unit} aria-label={t('Peso de hoy', "Today's weight")} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn primary" disabled={!valid} onClick={save}>{t('Guardar', 'Save')}</button>
        <button className="btn secondary" onClick={() => updateSettings({ weighSnooze: Date.now() + 3 * 86400000 })}>{t('Ahora no', 'Not now')}</button>
      </div>
    </Card>
  )
}

/** Cada 4 semanas, foto de progreso (solo si ya se hizo alguna). */
function PhotoReminderCard() {
  return (
    <Card title={t('Toca foto de progreso', 'Time for a progress photo')} icon={Camera}>
      <span className="small muted">{t('Hace 4 semanas de tus últimas fotos: es cuando más se nota el cambio. Misma luz y misma postura que la otra vez.', 'It has been 4 weeks since your last photos: that is when change shows most. Same light and pose as last time.')}</span>
      <div className="row" style={{ gap: 8 }}>
        <button className="btn primary grow" onClick={() => navigate('profile', 'photos')}>{t('Hacer fotos', 'Take photos')}</button>
        <button className="btn secondary" onClick={() => updateSettings({ photoSnooze: Date.now() + 7 * 86400000 })}>{t('Ahora no', 'Not now')}</button>
      </div>
    </Card>
  )
}

function ContinueCard({ session, week }: { session: Session; week: WeekProps }) {
  const now = useTick()
  // Un cartel como el del siguiente entreno: antes, al empezar a entrenar, Inicio volvía a una tarjeta blanca cualquiera.
  return (
    <section className="hero hero-poster" aria-labelledby="in-progress">
      <span className="hero-ribbon" aria-hidden="true" />
      <span className="small hero-meta">{t('Entrenamiento en curso', 'Workout in progress')}</span>
      <div className="poster-text"><h2 id="in-progress" className={posterName(session.name).rest.length > 11 ? 'long' : undefined} style={fitWords(posterName(session.name).rest)}><PosterName name={session.name} /></h2></div>
      <span className="muted" style={{ fontVariantNumeric: 'tabular-nums' }}>{t('Llevas', 'Elapsed')} {clock((now - session.start) / 1000)}</span>
      <div className="poster-week"><WeekStrip {...week} /></div>
      <button className="btn primary start" onClick={openWorkout}>{t('Continuar', 'Resume')}</button>
    </section>
  )
}

function WeekStrip({ sessions, goal, weekStart, planned, streak }: WeekProps) {
  const trained = new Set(sessions.map((s) => startOfDay(s.start).getTime()))
  const today = startOfDay(Date.now()).getTime()
  const days = Array.from({ length: 7 }, (_, i) => addDays(new Date(weekStart), i))
  return (
    <>
      <div className="row between" style={{ alignItems: 'flex-end' }}>
        <h2 className="card-title">{t('Esta semana', 'This week')}</h2>
        {/* Para el lector de pantalla, en una frase: «3 / 3 entrenos» suelto no decía de qué. */}
        <span className="week-count"><span aria-hidden="true"><strong>{sessions.length}</strong> / {goal} {t('entrenos', 'workouts')}</span>
          <span className="sr-only">{t(`${sessions.length} de ${goal} entrenos esta semana`, `${sessions.length} of ${goal} workouts this week`)}</span></span>
      </div>
      {/* Cada día dice qué es: antes se oían «L», «19», «✓» sueltos. */}
      <div className="week" role="list">
        {days.map((d, i) => {
          const time = d.getTime()
          const state = trained.has(time) ? 'done' : time < today ? 'past' : time > today ? 'future' : ''
          const plan = planned?.includes(i) && !trained.has(time)
          const status = trained.has(time) ? t('entrenado', 'trained') : plan ? t('toca entrenar', 'training planned') : time < today ? t('sin entrenar', 'no workout') : ''
          return (
            <div key={time} role="listitem" aria-label={[time === today ? t('Hoy', 'Today') : '', day(d), status].filter(Boolean).join(', ')} className={plan ? 'planned' : undefined}>
              <span aria-hidden="true" className={`tiny bold ${time === today ? '' : 'muted'}`}>{time === today ? t('HOY', 'TODAY') : t('LMXJVSD', 'MTWTFSS')[i]}</span>
              <div aria-hidden="true" className={`dot ${state} ${time === today ? 'today' : ''}`}>{trained.has(time) ? '✓' : d.getDate()}</div>
            </div>
          )
        })}
      </div>
      {streak && <span className="small muted row week-streak"><Flame size={15} aria-hidden="true" /> {streak}</span>}
    </>
  )
}

function WeekCard({ sessions, goal, weekStart, planned, facts }: { sessions: Session[]; goal: number; weekStart: number; planned?: number[]; facts?: string[] }) {
  const reached = sessions.length >= goal
  return (
    <Card>
      <WeekStrip sessions={sessions} goal={goal} weekStart={weekStart} planned={planned} />
      {reached && <span className="small bold row" style={{ color: 'var(--green-text)', gap: 6 }}><Star size={15} fill="currentColor" /> {t('¡Objetivo semanal cumplido!', 'Weekly goal reached!')}</span>}
      {facts && <span className="small muted">{facts.join(' · ')}</span>}
    </Card>
  )
}

/**
 * iPhone sin instalar: Safari borra los datos de una web que no se abre en 7 días (las añadidas a la
 * pantalla de inicio no). Va arriba y solo se aplaza unos días: perder el historial es lo peor que pasa.
 */
function IosDataWarning() {
  const key = 'iosWarnUntil'
  const read = () => { try { return Number(localStorage.getItem(key) ?? 0) } catch { return 0 } }
  const [until, setUntil] = useState(read)
  const [how, setHow] = useState(false)
  // Un navegador que sabe instalar la app (con su botón «Instalar») no es Safari de iPhone, aunque lo
  // parezca (un Mac táctil): salían los dos avisos a la vez, con instrucciones distintas.
  const canPrompt = useCanPromptInstall()
  if (!isIOS() || canPrompt || isStandalone() || Date.now() < until) return null
  const later = () => {
    const next = Date.now() + 3 * 86400000
    try { localStorage.setItem(key, String(next)) } catch { /* sin almacenamiento: se vuelve a ver */ }
    setUntil(next)
  }
  return (
    <div className="card ios-warning" role="alert">
      <strong>{t('Añádela a la pantalla de inicio', 'Add it to your Home Screen')}</strong>
      <span className="small">{t('En iPhone, Safari puede borrar tus datos si pasas 7 días sin abrir Serix.', 'On iPhone, Safari may delete your data if you do not open Serix for 7 days.')}</span>
      {how && <span className="small">{t('Instalada no pasa.', 'Installed, it does not.')} {t('Pulsa', 'Tap')} <Share size={13} style={{ verticalAlign: -2 }} /> <b>{t('Compartir', 'Share')}</b> {t('y luego', 'and then')} <b>{t('Añadir a pantalla de inicio', 'Add to Home Screen')}</b>.</span>}
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button className="btn secondary btn-sm" aria-expanded={how} onClick={() => setHow(!how)}>{t('Cómo instalarla', 'How to install it')}</button>
        <button className="btn secondary btn-sm" onClick={later}>{t('Recordármelo luego', 'Remind me later')}</button>
      </div>
    </div>
  )
}

function InstallBanner() {
  const canPrompt = useCanPromptInstall()
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem('hideInstall') === '1' } catch { return false } })
  // En iPhone se encarga IosDataWarning (arriba y con el aviso de los datos).
  if (hidden || isStandalone() || !canPrompt) return null
  const dismiss = () => {
    try { localStorage.setItem('hideInstall', '1') } catch { /* se vuelve a ver la próxima vez */ }
    setHidden(true)
  }
  return (
    <div className="install-banner">
      <Smartphone size={26} color="var(--text-2)" />
      <span className="grow small">
        <strong style={{ display: 'block' }}>{t('Instálala en tu móvil', 'Install it on your phone')}</strong>
        {t('Se abrirá como una app, a pantalla completa y sin conexión, y tus datos quedan mejor protegidos.', 'It opens like an app, full screen and offline, and your data is better protected.')}
      </span>
      <button className="btn small secondary" onClick={() => void promptInstall()}>{t('Instalar', 'Install')}</button>
      <button className="hit" onClick={dismiss} aria-label={t('Cerrar', 'Close')} style={{ color: 'var(--text-2)' }}><X size={18} /></button>
    </div>
  )
}

/** Guía de primeros pasos: solo para quien empieza (menos de 3 entrenamientos) y hasta completarla. */
function guideVisible(d: ReturnType<typeof useData>, finished: number) {
  if (d.settings.guideHidden || finished >= 3) return false
  return !(d.routines.length > 0 && finished > 0 && d.settings.guideProgressSeen)
}

function GuideCard({ next }: { next?: Routine }) {
  const data = useData()
  const finished = finishedSessions(data).length
  const steps = [
    {
      done: data.routines.length > 0,
      title: t('Elige tu rutina', 'Pick your routine'),
      detail: t('Genera un programa con tus respuestas o crea el tuyo.', 'Generate a program from your answers or build your own.'),
      action: () => navigate('routines'),
    },
    {
      done: finished > 0,
      title: t('Haz tu primer entrenamiento', 'Do your first workout'),
      detail: t('Marca cada serie al terminarla: el descanso empieza solo y la próxima vez te propone el peso.', 'Tick each set when you finish it: the rest timer starts automatically and next time the app suggests the weight.'),
      action: () => (next ? startRoutine(next) : startEmpty()),
    },
    {
      done: data.settings.guideProgressSeen === true,
      title: t('Mira tu progreso', 'Check your progress'),
      detail: t('Récords, volumen por músculo, logros y gráficas de cada ejercicio.', 'Records, volume per muscle, achievements and charts for each exercise.'),
      action: () => navigate('progress'),
    },
  ]
  const current = steps.findIndex((s) => !s.done)
  return (
    <Card title={t('Primeros pasos', 'Getting started')} icon={Compass}>
      <ol className="guide">
        {steps.map((s, i) => (
          <li key={i} className={s.done ? 'done' : i === current ? 'current' : ''}>
            <span className="guide-mark" aria-hidden="true">{s.done ? <Check size={15} strokeWidth={3} /> : i + 1}</span>
            <span className="grow">
              <span className="bold">{s.title}</span>
              {i === current && <span className="small muted" style={{ display: 'block' }}>{s.detail}</span>}
            </span>
            {i === current && <button className="btn primary btn-sm" onClick={s.action}>{t('Ir', 'Go')}</button>}
            <span className="sr-only">{s.done ? t('Hecho', 'Done') : t('Pendiente', 'Pending')}</span>
          </li>
        ))}
      </ol>
      <button className="link-btn small muted" onClick={() => updateSettings({ guideHidden: true })}>{t('Ocultar la guía', 'Hide the guide')}</button>
    </Card>
  )
}

/** Recordatorio de los domingos (y lunes): compartir el resumen semanal con los amigos. */
function FriendReminderCard({ friends }: { friends: number }) {
  const [toast, showToast] = useToast()
  // Hasta el martes no vuelve a salir.
  const snooze = () => updateSettings({ friendReminderSnooze: addDays(startOfDay(Date.now()), new Date().getDay() === 0 ? 2 : 1).getTime() })
  return (
    <Card title={t('Comparte tu semana', 'Share your week')} icon={Users}>
      <span className="muted small">{t(`Manda tu resumen a tus amigos para que vean cómo vas en los retos (tienes ${plural(friends, ['amigo', 'amigos'], ['friend', 'friends'])}).`,
        `Send your summary to your friends so they can see how you're doing in the challenges (you have ${plural(friends, ['amigo', 'amigos'], ['friend', 'friends'])}).`)}</span>
      <div className="row" style={{ gap: 8 }}>
        <button className="btn secondary grow" onClick={() => void import('../lib/friends').then(({ shareMine, copiedToast }) => shareMine().then((r) => r === 'copied' && showToast(copiedToast())))}>{t('Compartir', 'Share')}</button>
        <button className="btn secondary" onClick={snooze}>{t('Ahora no', 'Not now')}</button>
      </div>
      {toast}
    </Card>
  )
}

/** Si ya hay un entreno hoy (Inicio lo usa para no apilar avisos). */
const trainedOnToday = (sessions: { start: number }[]) => sessions.some((s) => startOfDay(s.start).getTime() === startOfDay(Date.now()).getTime())

/** Recordatorio de copia: los datos solo están en este móvil. */
/** «Pecho, Espalda (~25 h), Hombros (~12 h)»: los que tardan lo mismo van juntos, en vez de repetir la cifra en cada uno. */
function recoveryText(tired: { label: string; hoursLeft: number }[]) {
  if (tired.length >= 4) {
    const hours = Math.max(...tired.map((g) => g.hoursLeft))
    return t(`casi todo lo de hoy (hasta ~${hours} h)`, `most of today's muscles (up to ~${hours} h)`)
  }
  const byHours = new Map<number, string[]>()
  for (const g of tired) byHours.set(g.hoursLeft, [...(byHours.get(g.hoursLeft) ?? []), g.label])
  return [...byHours].map(([h, labels]) => `${labels.join(', ')} (~${h} h)`).join(' · ')
}

function BackupCard({ lastBackupAt }: { lastBackupAt?: number }) {
  return (
    <Card title={t('Guarda una copia de tus datos', 'Back up your data')} icon={Download}>
      <span className="muted small">
        {t(`Tus datos solo están en este móvil${lastBackupAt ? ` (última copia: ${day(lastBackupAt)})` : ''}. Guarda una copia en Drive, iCloud o tu correo por si cambias de móvil.`,
          `Your data is only on this phone${lastBackupAt ? ` (last backup: ${day(lastBackupAt)})` : ''}. Save a copy to Drive, iCloud or your email in case you switch phones.`)}
      </span>
      {/* Secundario: el botón naranja de Inicio es «Empezar» (dos naranjas se disputaban la acción principal). */}
      <div className="row" style={{ gap: 8 }}>
        <button className="btn secondary grow" onClick={() => void exportBackup()}>{t('Guardar copia', 'Save backup')}</button>
        {/* Aplazar, como texto: con relleno pesaba más que «Guardar copia». */}
        <button className="link-btn backup-later" onClick={snoozeBackup}>{t('Más tarde', 'Later')}</button>
      </div>
    </Card>
  )
}
