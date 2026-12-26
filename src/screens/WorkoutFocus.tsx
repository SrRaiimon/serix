import { AutoNote } from './WorkoutExercise'
import { BatteryLow, HeartPulse, Flame, Check, Minimize2, Timer } from 'lucide-react'
import { addsLoad } from '../lib/bodyweight'
import { PartnerBlock } from '../components/Partner'
import { useEffect, useRef, useState } from 'react'
import { announce, Overlay, useBackLayer, useScrollLock, useTick, useCover } from '../components/ui'
import { clock, editable, fromKg, weight, type Unit } from '../lib/format'
import { loadOf, stepDown, stepUp, type LoadInfo, unitFor } from '../lib/weightLadder'
import { t } from '../lib/i18n'
import { finishedSessions, getData, updateSettings, type Session, type SetEntry } from '../lib/store'
import { addRest, dismissRestDone, setRestBig, stopRest, useRestTimer } from '../lib/timer'
import { isSetFilled, repsWord, setShortText, trackingOf } from '../lib/tracking'
import { editSession, setProgress } from '../lib/workout'
import { lastSets, setUnits } from '../lib/stats'
import { RpeRow, SetCountdown } from './WorkoutSet'
import { ExerciseSheet } from './Exercises'
import { countdownElapsed, stopCountdown } from '../lib/countdowns'
import { groupSlots } from '../lib/groups'
import { lighten, readinessLevel, type Readiness } from '../lib/readiness'

// Entreno · alrededor de las series: cómo llegas hoy, el modo foco (un ejercicio a pantalla completa) y el descanso.

/** «1 rep», «8 reps». */
const repsText = (n: number) => `${n} ${n === 1 ? 'rep' : repsWord()}`

/** Lo que aparece de golpe en pantalla, dicho también al lector de pantalla. */
function Say({ text }: { text: string }) {
  useEffect(() => announce(text), [text])
  return null
}

/** «¿Cómo estás hoy?»: tres toques antes de empezar; con una nota baja, propone aligerar el día. */
export function ReadinessCheck({ session, unit, warmup }: { session: Session; unit: Unit; warmup: () => void }) {
  const [draft, setDraft] = useState<Partial<Readiness>>(session.readiness ?? {})
  const [lightened, setLightened] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [open, setOpen] = useState(false)
  const pick = (key: keyof Readiness, v: number) => setDraft((d) => ({ ...d, [key]: v }))
  // Con las tres respuestas, se guarda en el entrenamiento.
  useEffect(() => {
    const { sleep, energy, soreness } = draft
    const r = session.readiness
    if (sleep && energy && soreness && (r?.sleep !== sleep || r.energy !== energy || r.soreness !== soreness)) {
      editSession(session.id, (s) => { s.readiness = { sleep, energy, soreness } })
    }
  }, [draft])
  const level = session.readiness && readinessLevel(session.readiness)
  if (hidden || !open) {
    return (
      <div className="workout-pre">
        {!hidden && !session.readiness && <button className="chip" onClick={() => setOpen(true)}><HeartPulse size={15} aria-hidden="true" /> {t('¿Cómo estás hoy?', 'How do you feel today?')}</button>}
        {!hidden && level === 'low' && !lightened && <button className="chip" onClick={() => { editSession(session.id, (s) => lighten(s, unit, getData().settings.barKg, finishedSessions(getData()), 0.1, getData().settings.exerciseModes)); setLightened(true) }}>{t('Bajar un 10 % el peso de hoy', "Lower today's weights by 10%")}</button>}
        <button className="chip" onClick={warmup} aria-label={t('Movilidad 5 min: activación antes de empezar', 'Mobility 5 min: activation before you start')}><Flame size={15} aria-hidden="true" /> {t('Movilidad 5 min', 'Mobility 5 min')}</button>
      </div>
    )
  }
  const rows: { key: keyof Readiness; label: string; low: string; high: string }[] = [
    { key: 'sleep', label: t('Sueño', 'Sleep'), low: t('fatal', 'awful'), high: t('genial', 'great') },
    { key: 'energy', label: t('Energía', 'Energy'), low: t('ninguna', 'none'), high: t('a tope', 'full') },
    { key: 'soreness', label: t('Agujetas', 'Soreness'), low: t('nada', 'none'), high: t('muchas', 'a lot') },
  ]
  return (
    <div className="readiness">
      <div className="row between">
        <span className="small bold">{t('¿Cómo estás hoy?', 'How do you feel today?')}</span>
        <button className="link-btn small muted" onClick={() => (session.readiness ? setOpen(false) : setHidden(true))}>{session.readiness ? t('Listo', 'Done') : t('Omitir', 'Skip')}</button>
      </div>
      {rows.map((r) => (
        <div key={r.key} className="readiness-row">
          {/* Los extremos, a la vista (antes solo los oía el lector de pantalla y el 1 de «Agujetas» se leía al revés). */}
          <span className="small">{r.label}<span className="tiny muted readiness-ends" aria-hidden="true">1 {r.low} · 5 {r.high}</span></span>
          <div className="readiness-scale" role="group" aria-label={`${r.label}: 1 ${r.low}, 5 ${r.high}`}>
            {[1, 2, 3, 4, 5].map((v) => (
              <button key={v} className={`chip ${draft[r.key] === v ? 'active' : ''}`} aria-pressed={draft[r.key] === v} onClick={() => pick(r.key, v)}>{v}</button>
            ))}
          </div>
        </div>
      ))}
      {level === 'low' && (
        <div className="small" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span>{t('Día flojo: entrenar ayuda, pero mejor sin forzar. Baja un poco el peso o haz una serie menos.', 'Rough day: training still helps, but do not push it. Lower the weight a little or do one set less.')}</span>
          {lightened ? <span className="muted">{t('Hecho: un 10 % menos de peso en todo lo de hoy.', 'Done: 10% less weight on everything today.')}</span>
            : <button className="btn secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => { editSession(session.id, (s) => lighten(s, unit, getData().settings.barKg, finishedSessions(getData()), 0.1, getData().settings.exerciseModes)); setLightened(true) }}>{t('Bajar un 10 % el peso de hoy', "Lower today's weights by 10%")}</button>}
        </div>
      )}
      {level === 'high' && <span className="small" style={{ color: 'var(--green-text)' }}>{t('Buen día para ir a por una marca.', 'A good day to go for a personal best.')}</span>}
    </div>
  )
}

/**
 * Modo foco: solo la serie que toca, a pantalla completa y con botones grandes (manos sudadas, móvil en
 * el suelo). «Hecha» pulsa el mismo botón de la serie en la lista, así el descanso y los avisos de récord funcionan igual que
 * siempre; la pregunta del esfuerzo (RPE) la hace la lista, y aquí se repite en el descanso (antes solo la veía quien salía
 * del foco, y el RPE no se apuntaba nunca a quien entrena en foco).
 */
export function FocusMode({ session, unit: appUnit, onClose, onFinish, auto, rpeFor, onRpeDone, onEffort }: {
  session: Session; unit: Unit; onClose: () => void; onFinish: () => void; auto?: boolean
  /** Serie cuyo RPE se está preguntando (la última marcada), y qué hacer al elegirlo. */
  rpeFor?: string; onRpeDone: () => void; onEffort: (setId: string, rpe: number | undefined, base: number) => void
}) {
  useScrollLock()
  // Si se abrió solo (lo recuerda el entreno), un aviso unos segundos con el botón para quitarlo. La región viva está
  // montada desde el principio (vacía): muchos lectores no anuncian una que nace ya con texto.
  const [hint, setHint] = useState(false)
  // Cuando se va, deja su hueco (invisible): si no, «Hecha» y los pesos subían de golpe y un toque podía caer en otro botón.
  const [hintShown, setHintShown] = useState(false)
  useEffect(() => {
    if (!auto) return
    setHint(true)
    setHintShown(true)
    const id = window.setTimeout(() => setHint(false), 6000)
    return () => window.clearTimeout(id)
  }, [auto])
  useBackLayer(onClose)
  const timer = useRestTimer()
  const now = useTick(250)
  // El ejercicio que toca: el primero con series pendientes y, en una superserie o circuito, el del grupo con menos series hechas
  // (así se alterna A1, A2, A1, A2… en vez de hacer todas las de A1 primero).
  // Un calentamiento sin hacer, con una serie de trabajo ya hecha, es un calentamiento saltado: no vuelve a salir al reanudar.
  const pending = (e: (typeof session.exercises)[number]) => e.sets.filter((x) => !x.done && !(x.warmup && e.sets.some((y) => !y.warmup && y.done)))
  const exIndex = (() => {
    const first = session.exercises.findIndex((e) => pending(e).length > 0)
    if (first < 0) return -1
    const gid = session.exercises[first].groupId
    if (!gid) return first
    const done = (e: (typeof session.exercises)[number]) => e.sets.filter((x) => x.done && !x.warmup && x.kind !== 'drop').length
    let best = first
    session.exercises.forEach((e, i) => { if (e.groupId === gid && pending(e).length > 0 && done(e) < done(session.exercises[best])) best = i })
    return best
  })()
  const exercise = exIndex >= 0 ? session.exercises[exIndex] : undefined
  const set = exercise ? pending(exercise)[0] : undefined
  const edit = (patch: Partial<SetEntry>) => editSession(session.id, (s) => {
    const x = s.exercises.find((e) => e.id === exercise?.id)?.sets.find((y) => y.id === set?.id)
    if (x) Object.assign(x, patch)
  })
  const resting = timer.endAt && timer.endAt > now
  const rpeEx = rpeFor ? session.exercises.find((e) => e.sets.some((x) => x.id === rpeFor)) : undefined
  const rpeSet = rpeEx?.sets.find((x) => x.id === rpeFor)
  const rpeRow = rpeEx && rpeSet?.done && !rpeSet.warmup ? (
    <RpeRow value={rpeSet.rpe} open timed={trackingOf(rpeEx) !== 'weight_reps'} onOpen={() => {}}
      onPick={(rpe) => {
        editSession(session.id, (s) => { const x = s.exercises.find((e) => e.id === rpeEx.id)?.sets.find((y) => y.id === rpeSet.id); if (x) x.rpe = rpe })
        onRpeDone()
        onEffort(rpeSet.id, rpe, rpeEx.rest)
      }} />
  ) : null
  // Con la cuenta atrás en marcha no se cambian los segundos (el reloj no se movía) y «Hecha» apunta lo hecho, no el objetivo.
  const [counting, setCounting] = useState(false)
  const [detail, setDetail] = useState(false)
  // Al abrir, el foco al nombre del ejercicio (antes se quedaba en el título del entreno, tapado), y Escape cierra.
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])
  // «Hecha» desaparece al empezar el descanso (y «Saltar descanso», al acabar): el foco no se queda en <body>.
  const phase = `${set?.id}:${!!resting}`
  useEffect(() => { if (document.activeElement === document.body) heading.current?.focus({ preventScroll: true }) }, [phase])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); onClose() } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  const unit = unitFor(getData().settings.exerciseModes, exercise?.exerciseId ?? '', appUnit)
  // Los botones − y + van por la escalera de pesos, como en la lista de series.
  const jump = (to: number) => Math.round(Math.abs(fromKg(to, unit) - fromKg(set?.weight ?? 0, unit)) * 100) / 100
  const load: LoadInfo = loadOf(exercise ?? { exerciseId: '' }, unit, getData().settings.barKg, finishedSessions(getData()))
  if (!exercise || !set) {
    return (
      <>
        <div className="focus-mode" role="region" aria-label={t('Modo foco', 'Focus mode')}>
          <h2 tabIndex={-1} ref={heading}>{t('¡Todo hecho!', 'All done!')}</h2>
          <p className="muted">{t('Has hecho todas las series. Guarda el entreno o vuelve a la lista para añadir algo.', 'You have done every set. Save the workout or go back to the list to add something.')}</p>
          {rpeRow}
          <button className="btn primary focus-done" onClick={onFinish}>{t('Terminar y guardar', 'Finish and save')}</button>
          <button className="btn secondary" onClick={onClose}>{t('Volver a la lista', 'Back to the list')}</button>
        </div>
      </>
    )
  }
  const working = exercise.sets.filter((x) => !x.warmup && x.kind !== 'drop')
  const number = set.warmup ? undefined : working.findIndex((x) => x.id === set.id) + 1
  // Por lados, la pareja izquierda-derecha es una serie (como cuenta la lista): «Serie 2 de 3», no «2 de 6», y se dice qué lado toca.
  const units = setUnits(exercise.sets).length
  // Una drop set (la cola de su serie) lleva el número de la serie que cuelga, no el último.
  let unitNo = 0, leftOpen = false
  for (const x of exercise.sets) {
    if (x.id === set.id && x.kind === 'drop') break
    if (x.warmup || x.kind === 'drop') continue
    if (!(x.side === 'R' && leftOpen)) unitNo++
    leftOpen = x.side === 'L'
    if (x.id === set.id) break
  }
  const sideLabel = set.warmup ? '' : set.side === 'L' ? t('Izquierda', 'Left') : set.side === 'R' ? t('Derecha', 'Right') : ''
  const timed = trackingOf(exercise) !== 'weight_reps'
  const slot = groupSlots(session.exercises)[exIndex]
  // Lo que ayuda a decidir la carga: lo de la última vez, qué viene después y cuánto llevas.
  const prev = lastSets(exercise.exerciseId, finishedSessions(getData()), exercise.repsMax).filter((x) => x.kind !== 'drop')
  const prevAny = prev[Math.max(0, number ? number - 1 : 0)] ?? prev.at(-1)
  const prevSet = !timed ? prevAny : undefined
  // En un ejercicio por tiempo, lo de la última vez son los segundos (la lista ya los enseña).
  const prevTime = timed && (prevAny?.duration || prevAny?.distance) ? (trackingOf(exercise) === 'distance_time' ? setShortText(prevAny, 'distance_time', unit) : clock(prevAny.duration ?? 0)) : ''
  // «Siguiente»: en una superserie, el compañero que toca después (el del grupo con menos series hechas, empezando tras este); si el
  // grupo se acaba con esta serie, o fuera de grupo, el siguiente ejercicio con series pendientes.
  const doneSets = (e: (typeof session.exercises)[number]) => e.sets.filter((x) => x.done && !x.warmup && x.kind !== 'drop').length
  const partners = slot.letter ? session.exercises.map((e, i) => ({ e, i })).filter(({ e, i }) => i !== exIndex && e.groupId === exercise.groupId && e.sets.some((x) => !x.done)) : []
  partners.sort((a, b) => doneSets(a.e) - doneSets(b.e) || ((a.i - exIndex + 100) % 100) - ((b.i - exIndex + 100) % 100))
  const nextEx = partners[0]?.e ?? session.exercises.find((e, i) => i > exIndex && e.sets.some((x) => !x.done) && !(slot.letter && e.groupId === exercise.groupId))
  const all = setProgress(session.exercises.flatMap((e) => e.sets))
  // Para ejercicios por tiempo: segundos de la serie (o el objetivo si aún no hay) y pasos de 5 s.
  const seconds = set.duration || exercise.targetSeconds || 0
  const warmups = exercise.sets.filter((x) => x.warmup)
  // En el calentamiento valen sus repeticiones, no el objetivo del ejercicio («8-12» cuando la serie pedía 5).
  const reps = set.warmup ? (set.reps ? `${set.reps}` : '') : exercise.repsMax > 0 ? (exercise.repsMin === exercise.repsMax ? `${exercise.repsMin}` : `${exercise.repsMin}-${exercise.repsMax}`) : ''
  const repsRange = exercise.repsMin === exercise.repsMax ? `${exercise.repsMin}` : `${exercise.repsMin}-${exercise.repsMax}`
  // Lo que toca tras el descanso, para ir cargando la barra.
  const load2 = set.weight ? `${weight(set.weight, unit)}${exercise.assisted ? ` ${t('de ayuda', 'assist')}` : exercise.perHand ? ` ${t('c/u', 'each')}` : ''}` : ''
  // Tras un calentamiento, lo que viene también lo es: se dice cuál (antes solo salía «37,5 kg × 5 reps», sin contexto).
  const warmTag = set.warmup ? t(`Calentamiento ${warmups.indexOf(set) + 1} de ${warmups.length}`, `Warm-up ${warmups.indexOf(set) + 1} of ${warmups.length}`) : ''
  const upLoad = trackingOf(exercise) === 'time' ? clock(seconds) : timed ? '' : [load2, set.reps ? repsText(set.reps) : ''].filter(Boolean).join(' × ')
  const upNext = [warmTag, upLoad].filter(Boolean).join(' · ')
  // Última serie del ejercicio: se dice, para dar ritmo.
  const lastSet = !set.warmup && units > 0 && unitNo === units
  // Si el ejercicio que acabas de terminar ya no tiene series pendientes, el descanso lo celebra.
  const recent = session.exercises
    .flatMap((e) => e.sets.filter((x) => x.done && !x.warmup).map((x) => ({ e, at: x.doneAt ?? 0 })))
    .sort((a, b) => b.at - a.at)[0]?.e
  const justFinished = resting && recent && recent.id !== exercise.id && !recent.sets.some((x) => !x.done) ? recent : undefined
  return (
    <>
      <div className="focus-mode" role="region" aria-label={t('Modo foco', 'Focus mode')}>
        <div className="row between">
          <span className="small muted">{session.name}</span>
          <button className="btn small secondary" onClick={onClose}>{t('Salir del foco', 'Exit focus')}</button>
        </div>
        <div role="status" className={hint ? 'focus-hint' : hintShown ? 'focus-hint focus-hint-gone' : 'sr-only'}>
          {hintShown && <>
            <span className="small muted">{t('Se abre solo en los entrenos que ya has hecho.', 'It opens by itself on workouts you have done before.')}</span>
            <button className="link-btn small" onClick={() => { updateSettings({ focusStart: false }); setHint(false) }}>{t('No abrirlo solo', 'Do not open it by itself')}</button>
          </>}
        </div>
        <h2 key={exercise.id} className="focus-name focus-enter" tabIndex={-1} ref={heading}>{slot.letter && <span className="group-badge">{slot.letter}{slot.position}</span>}{exercise.name}</h2>
        <button className="link-btn small technique-link" style={{ alignSelf: 'flex-start' }} onClick={() => setDetail(true)}>{t('Ver técnica', 'View technique')}</button>
        {detail && <ExerciseSheet exerciseId={exercise.exerciseId} onClose={() => setDetail(false)} />}
        <span className="muted">{set.warmup ? `${t('Calentamiento', 'Warm-up')} · ${t(`${warmups.indexOf(set) + 1} de ${warmups.length}`, `${warmups.indexOf(set) + 1} of ${warmups.length}`)}` : t(`Serie ${unitNo} de ${units}`, `Set ${unitNo} of ${units}`)}{sideLabel ? ` · ${sideLabel}` : ''}{!timed && reps ? ` · ${reps === '1' ? '1 rep' : `${reps} ${repsWord()}`}` : ''}</span>
        {lastSet && <Say text={t('Última serie', 'Last set')} />}
        {lastSet && <span className="focus-last">{t('Última serie', 'Last set')}</span>}
        {/* Una bajada de peso propuesta por la app se explica también aquí (el foco se abre solo y no se veía el porqué). */}
        {exercise.auto?.kind === 'down' && !exercise.deload && !resting && <AutoNote auto={exercise.auto} unit={unit} repsMax={exercise.repsMax} />}
        {/* Una descarga («Volver con calma» o manual) se explica también aquí: el foco tapa la lista, donde estaba la nota, y se veía el peso sin saber por qué bajaba. */}
        {exercise.deload && exercise.auto?.kind !== 'wave' && !resting && all.done === 0 && (
          <span className="small row" style={{ color: 'var(--text-2)', gap: 6, alignItems: 'flex-start' }}>
            <BatteryLow size={16} style={{ flexShrink: 0 }} aria-hidden="true" />
            {t('Descarga: menos series y un 10 % menos de peso. La próxima vez vuelves a tu peso.', 'Deload: fewer sets and 10% less weight. Next time you go back to your weight.')}
          </span>
        )}
        {/* Antes de la primera serie: los ajustes de hoy están en la lista, que el foco tapa. */}
        {all.done === 0 && !resting && <button className="btn plain small" style={{ alignSelf: 'flex-start' }} onClick={onClose}>{t('¿Poco tiempo? Ajusta el entreno', 'Short on time? Adjust the workout')}</button>}
        {/* Contexto: la serie de la última vez, la cuenta global y lo que viene. */}
        <span className="small muted focus-context">
          {/* En dominadas sin lastre, «0 kg × 5» no dice nada. */}
          {prevTime && <span>{t(`Última vez: ${prevTime}`, `Last time: ${prevTime}`)}</span>}
          {prevSet && <span>{!prevSet.weight && addsLoad(exercise) ? t(`Última vez: ${repsText(prevSet.reps)}`, `Last time: ${repsText(prevSet.reps)}`) : t(`Última vez: ${weight(prevSet.weight, unit)} × ${prevSet.reps}`, `Last time: ${weight(prevSet.weight, unit)} × ${prevSet.reps}`)}</span>}
          {/* En el calentamiento ya se dice «Calentamiento 1 de 4»: dos contadores a la vez confundían. */}
          {!set.warmup && <span>{t(`Series de hoy: ${all.done} de ${all.total}`, `Today's sets: ${all.done} of ${all.total}`)}</span>}
        </span>
        {resting ? (
          <div className="focus-rest focus-enter">
            {justFinished && <Say text={t(`${justFinished.name} completado`, `${justFinished.name} done`)} />}
            {justFinished && <span className="focus-finished"><Check size={18} aria-hidden="true" /> {t(`${justFinished.name} completado`, `${justFinished.name} done`)}</span>}
            <span className="small muted">{t('DESCANSO', 'REST')}</span>
            <strong className={(timer.endAt! - now) / 1000 <= 3 ? 'rest-low' : undefined}>{clock(Math.ceil((timer.endAt! - now) / 1000))}</strong>
            <div className="focus-rest-adjust">
              <button className="btn secondary" onClick={() => addRest(-15)} aria-label={`−15 s: ${t('15 segundos menos', '15 seconds less')}`}>−15 s</button>
              <button className="btn secondary" onClick={() => addRest(15)} aria-label={`+15 s: ${t('15 segundos más', '15 seconds more')}`}>+15 s</button>
            </div>
            <button className="btn secondary" onClick={stopRest}>{t('Saltar descanso', 'Skip rest')}</button>
            {upNext && <span className="focus-upnext">{t(`A continuación: ${upNext}`, `Up next: ${upNext}`)}</span>}
            {rpeRow}
          </div>
        ) : trackingOf(exercise) === 'time' ? (
          <div key={set.id} className="focus-fields focus-enter">
            <div className="focus-field">
              <button className="focus-step" disabled={counting} onClick={() => edit({ duration: Math.max(0, seconds - 5) })} aria-label={t('5 segundos menos', '5 seconds less')}>−</button>
              <span className="focus-value"><strong>{seconds}</strong><small>{t('segundos', 'seconds')}</small></span>
              <button className="focus-step" disabled={counting} onClick={() => edit({ duration: seconds + 5 })} aria-label={t('5 segundos más', '5 seconds more')}>+</button>
            </div>
            {/* La cuenta atrás de la lista, también aquí: al acabar suena y la serie se marca sola. */}
            <SetCountdown key={set.id} persistKey={set.id} onRunning={setCounting} seconds={seconds}
              onStop={(done) => edit({ duration: done })}
              onFinish={(total) => { edit({ duration: total }); window.setTimeout(() => document.querySelector<HTMLButtonElement>(`#set-${CSS.escape(set.id)} .set-check`)?.click(), 80) }} />
          </div>
        ) : timed ? (
          <p className="muted">{trackingOf(exercise) === 'distance_time' ? t('Este ejercicio es de distancia y tiempo: apúntalo en la lista.', 'This exercise is distance and time: log it in the list.') : t('Este ejercicio es por tiempo: apúntalo en la lista.', 'This exercise is timed: log it in the list.')}</p>
        ) : (
          <div key={set.id} className="focus-fields focus-enter">
            {[
              {
                label: exercise.assisted ? t(`${unit} de ayuda`, `${unit} assist`) : exercise.perHand ? `${unit} ${t('c/u', 'each')}` : addsLoad(exercise) ? t(`${unit} extra`, `${unit} extra`) : unit,
                value: set.weight ? weight(set.weight, unit).replace(` ${unit}`, '') : '0',
                // Como en la lista: el botón dice cuánto sube o baja (con mancuernas, +2 kg; con kettlebell, +4 kg).
                // En el peso mínimo (0 o la barra) no baja más: el botón queda desactivado y no anuncia «Bajar 0 kg».
                minusOff: stepDown(set.weight, load) >= set.weight,
                minusLabel: stepDown(set.weight, load) >= set.weight ? t('No baja más', 'Cannot go lower') : t(`Bajar ${editable(jump(stepDown(set.weight, load)))} ${unit}`, `Remove ${editable(jump(stepDown(set.weight, load)))} ${unit}`),
                plusLabel: t(`Subir ${editable(jump(stepUp(set.weight, load)))} ${unit}`, `Add ${editable(jump(stepUp(set.weight, load)))} ${unit}`),
                minus: () => edit({ weight: stepDown(set.weight, load) }), plus: () => edit({ weight: stepUp(set.weight, load) }),
              },
              { label: repsWord(), value: String(set.reps || 0), minusLabel: t('Una repetición menos', 'One rep less'), plusLabel: t('Una repetición más', 'One more rep'), minus: () => edit({ reps: Math.max(0, set.reps - 1) }), // El primer toque en un 0 salta a las repeticiones de la serie anterior o al mínimo del rango: 12 toques para llegar a 12 sobraban.
                plus: () => edit({ reps: set.reps === 0 && (prevSet?.reps || exercise.repsMin) ? (prevSet?.reps || exercise.repsMin) : set.reps + 1 }) },
            ].map((f) => (
              <div key={f.label} className="focus-field">
                <button className="focus-step" onClick={f.minus} disabled={'minusOff' in f && f.minusOff} aria-label={f.minusLabel}>−</button>
                <span className="focus-value"><strong>{f.value}</strong><small>{f.label}</small></span>
                <button className="focus-step" onClick={f.plus} aria-label={f.plusLabel}>+</button>
              </div>
            ))}
          </div>
        )}
        {/* 16: el «−» apagado en la barra vacía no se explicaba. */}
        {!resting && !timed && !set.warmup && set.weight > 0 && stepDown(set.weight, load) >= set.weight && <span className="tiny muted focus-floor">{t('Ya es el peso más ligero.', 'This is already the lightest weight.')}</span>}
        {!resting && trackingOf(exercise) === 'time' && (
          <button className={`btn ${counting ? 'primary' : 'secondary'} focus-done`} disabled={seconds <= 0}
            onClick={() => { const done = countdownElapsed(set.id); stopCountdown(set.id); setCounting(false); if (done !== undefined) edit({ duration: done }); else if (!set.duration) edit({ duration: seconds }); window.setTimeout(() => document.querySelector<HTMLButtonElement>(`#set-${CSS.escape(set.id)} .set-check`)?.click(), 80) }}>
            <Check size={28} /> {t('Hecha', 'Done')}
          </button>
        )}
        {!resting && !timed && (
          <>
            {/* aria-disabled y no disabled: así Tab la encuentra y el lector dice por qué no se puede marcar (el texto de debajo). */}
            <button className="btn primary focus-done" aria-disabled={!isSetFilled(set, 'weight_reps') || undefined} aria-describedby={isSetFilled(set, 'weight_reps') ? undefined : 'focus-done-why'}
              onClick={() => isSetFilled(set, 'weight_reps') && document.querySelector<HTMLButtonElement>(`#set-${CSS.escape(set.id)} .set-check`)?.click()}>
              <Check size={28} /> {t('Hecha', 'Done')}
            </button>
            {!isSetFilled(set, 'weight_reps') && <span id="focus-done-why" className="small muted" style={{ textAlign: 'center' }}>{set.weight === 0 && set.reps === 0 && !exercise.assisted
              // Sin historial no hay peso propuesto: se dice cómo elegirlo en vez de dejar 0 y 0.
              // En un entreno libre el ejercicio no trae rango de repeticiones: se da el consejo sin cifras.
              ? (addsLoad(exercise)
                // Con el peso del cuerpo no hay que «elegir un peso»: el extra es opcional.
                ? t('Sin peso extra, deja el 0; sube las repeticiones con + y apúntalas para activar «Hecha».', 'With no extra weight, leave it at 0; raise the reps with + and log them to turn on “Done”.')
                : exercise.repsMax > 0
                ? t(`Elige un peso con el que hagas ${repsRange} repeticiones y aún te queden 2 más; sube con + y apunta las repeticiones para activar «Hecha».`, `Pick a weight you can lift ${repsRange} times with 2 more left in you; raise it with + and log the reps to turn on “Done”.`)
                : t('Elige un peso con el que aún te queden 2 repeticiones al acabar; sube con + y apunta las repeticiones para activar «Hecha».', 'Pick a weight that leaves you 2 reps in reserve; raise it with + and log the reps to turn on “Done”.'))
              : t('Sube las repeticiones con + para poder marcarla', 'Raise the reps with + to be able to tick it')}</span>}
          </>
        )}
        {/* En pareja, su turno es tu descanso: si acabas de cerrar un ejercicio, aún le toca la última de ese. */}
        {session.partner && (() => {
          const before = session.exercises[exIndex - 1]
          const theirs = resting && before && !slot.letter && !exercise.sets.some((x) => x.done) && before.sets.every((x) => x.done) ? before : exercise
          return (
            <>
              {theirs !== exercise && <span className="tiny muted">{theirs.name}</span>}
              <PartnerBlock key={theirs.id} session={session} exercise={theirs} unit={appUnit} />
            </>
          )
        })()}
        {nextEx && <span className="small muted focus-next">{t(`Siguiente: ${nextEx.name}`, `Next: ${nextEx.name}`)}</span>}
      </div>
    </>
  )
}

/** Al irse el botón que se pulsó, el foco va a algo que siga a la vista, no al principio de la página. */
function focusRestBar() {
  requestAnimationFrame(() => document.querySelector<HTMLElement>('.rest-expand')?.focus({ preventScroll: true }))
}
function focusScreen() {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('.focus-mode h2') ?? document.querySelector<HTMLElement>('h1')
    if (!el) return
    el.tabIndex = -1
    el.focus({ preventScroll: true })
  })
}

export function RestBar() {
  const timer = useRestTimer()
  const now = useTick(250)
  const over = !timer.endAt && !!timer.finishedAt && now - timer.finishedAt < 5000
  useEffect(() => { if (over) announce(t('¡Descanso terminado!', 'Rest is over!')) }, [over])
  // Aviso visible unos segundos al terminar: útil si el móvil está en silencio (el iPhone, además,
  // no vibra desde una web).
  if (!timer.endAt && timer.finishedAt && now - timer.finishedAt < 5000) {
    return (
      <>
        {timer.big ? (
          <button className="rest-full rest-full-done" onClick={() => { dismissRestDone(); setRestBig(true) }}>
            <Timer size={64} />
            <strong className="rest-full-message">{t('¡Descanso terminado!', 'Rest is over!')}</strong>
            <span>{t('A por la siguiente serie', 'On to the next set')}</span>
          </button>
        ) : (
          <button className="rest-bar rest-done" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 45 }} onClick={dismissRestDone}>
            <div style={{ maxWidth: 528, margin: '0 auto', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <Timer size={22} />
              <strong>{t('¡Descanso terminado! A por la siguiente serie', 'Rest is over! On to the next set')}</strong>
            </div>
          </button>
        )}
      </>
    )
  }
  if (!timer.endAt) return null
  const remaining = Math.max(0, (timer.endAt - now) / 1000)
  const progress = timer.total > 0 ? remaining / (timer.total / 1000) : 0
  if (timer.big) return <RestFullScreen remaining={remaining} progress={progress} />
  return (
    <>
    <div className="rest-bar" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 45 }}>
      <span className="rest-line" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
      <div className="rest-row">
        <button className="rest-expand" onClick={() => setRestBig(true)}>
          <span className="rest-label">{t('Descanso', 'Rest')}</span>
          <span className={remaining <= 3 ? 'rest-time rest-low' : 'rest-time'}>{clock(Math.ceil(remaining))}</span>
          <span className="sr-only">{t('Ver la cuenta atrás en grande', 'Show the countdown full screen')}</span>
        </button>
        <div className="rest-actions">
          <button className="btn small plain" onClick={() => addRest(-15)} aria-label={`−15 s: ${t('15 segundos menos', '15 seconds less')}`}>−15 s</button>
          <button className="btn small plain" onClick={() => addRest(15)} aria-label={`+15 s: ${t('15 segundos más', '15 seconds more')}`}>+15 s</button>
          <button className="btn small primary" onClick={() => { stopRest(); announce(t('Descanso saltado', 'Rest skipped')); focusScreen() }} aria-label={t('Saltar el descanso', 'Skip the rest')}>{t('Saltar', 'Skip')}</button>
        </div>
      </div>
    </div>
    </>
  )
}

/** Cuenta atrás a pantalla completa, legible a distancia con el móvil apoyado. Fondo negro: en
 * pantallas OLED apenas gasta batería. */
function RestFullScreen({ remaining, progress }: { remaining: number; progress: number }) {
  useScrollLock()
  const box = useRef<HTMLDivElement>(null)
  useCover(box)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setRestBig(false); focusRestBar() } }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [])
  const r = 46
  const c = 2 * Math.PI * r
  const last = remaining <= 5
  return (
    <Overlay>
      <div ref={box} tabIndex={-1} className="rest-full" role="dialog" aria-modal="true" aria-label={t('Descanso', 'Rest')}>
        <button className="rest-full-min" onClick={() => { setRestBig(false); focusRestBar() }} aria-label={t('Reducir', 'Shrink')}><Minimize2 size={22} /></button>
        <div className="rest-full-ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r={r} className="rest-full-track" strokeWidth="4" fill="none" />
            {/* Halo suave (anillo ancho y translúcido) bajo el progreso */}
            <circle cx="50" cy="50" r={r} stroke="var(--accent)" strokeOpacity="0.18" strokeWidth="9" fill="none" strokeLinecap="round"
              strokeDasharray={c} strokeDashoffset={c * (1 - progress)} transform="rotate(-90 50 50)" />
            <circle cx="50" cy="50" r={r} stroke="var(--accent)" strokeWidth="4" fill="none" strokeLinecap="round"
              strokeDasharray={c} strokeDashoffset={c * (1 - progress)} transform="rotate(-90 50 50)" />
          </svg>
          <div className="rest-full-center">
            <span className="rest-full-label">{t('Descanso', 'Rest')}</span>
            <span className={`rest-full-time ${last ? 'last' : ''}`}>{clock(Math.ceil(remaining))}</span>
          </div>
        </div>
        <div className="rest-full-actions">
          <button className="btn plain" onClick={() => addRest(-15)}>−15 s</button>
          <button className="btn plain" onClick={() => addRest(15)}>+15 s</button>
          <button className="btn primary" onClick={stopRest}>{t('Saltar descanso', 'Skip rest')}</button>
        </div>
      </div>
    </Overlay>
  )
}
