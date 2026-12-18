import StartAdjust from '../components/StartAdjust'
import { unitFor } from '../lib/weightLadder'
import { BlockStatus } from '../components/Block'
import { lastPain } from '../lib/autoreg'
import { navigate } from '../lib/router'
import { focusFor } from '../lib/warmupRoutine'
import { BatteryLow, ChevronDown, Link2, Maximize2, Plus, Trash2 } from 'lucide-react'
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ActionSheet, Progress, useBackLayer, useCatalog, useScrollLock, useTick, useToast } from '../components/ui'
import { groupKind, groupRest, groupSlots } from '../lib/groups'
import { clock, fromKg, int, rest, toKg } from '../lib/format'
import { t, colon } from '../lib/i18n'
import { bodyweightRecord, e1rm, lastSets, loadSets, records, repRecordBeaten, repRecords, setLoad, setUnits, stall, workingSets } from '../lib/stats'
import { finishedSessions, rpeOn, useData, type Session, type SessionExercise, type SetEntry } from '../lib/store'
import { adjustRestForEffort, prepareAudio } from '../lib/timer'
import { trackingOf } from '../lib/tracking'
import { clearRpeLater, peekRpeLater } from '../lib/countdowns'
import { addExercises, deloadWeek, setProgress, discardSession, editSession, finishSession, keepScreenOn, minimizeWorkout, clearNotice, useWorkoutUI } from '../lib/workout'
import { ExercisePicker, ExerciseSheet } from './Exercises'
import { BARS } from '../lib/plates'
import { addsLoad, bodyweightText, liftText } from '../lib/bodyweight'
import { FocusMode, ReadinessCheck, RestBar } from './WorkoutFocus'
import { ExerciseBlock, kitOf } from './WorkoutExercise'
import { PartnerBlock, PartnerButton, sendPartner } from '../components/Partner'
import { PlaceBar } from '../components/Places'

/** El nombre del entrenamiento, editable y en las líneas que haga falta (un campo de una línea lo cortaba). Se vuelve a medir al
 *  escribir, al cargar la fuente (Archivo cambia el ancho de las letras) y al girar el móvil. */
function WorkoutName({ session }: { session: Session }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const fit = () => { const el = ref.current; if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px` } }
  useLayoutEffect(fit, [session.name])
  useEffect(() => {
    void document.fonts?.ready.then(fit)
    const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(fit)
    if (ref.current) ro?.observe(ref.current)
    return () => ro?.disconnect()
  }, [])
  return (
    <textarea ref={ref} className="workout-name" rows={1} aria-label={t('Nombre del entrenamiento', 'Workout name')} maxLength={80}
      // La letra final («… completo A») va pegada a su palabra: se quedaba sola en la segunda línea.
      value={session.name.replace(/ ([A-C])$/, '\u00a0$1')}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }}
      onChange={(e) => editSession(session.id, (s) => { s.name = e.target.value.replace(/[\n\u00a0]/g, ' ') })}
      onBlur={() => editSession(session.id, (s) => { s.name = s.name.trim() || t('Entrenamiento', 'Workout') })} />
  )
}

/** Entrenos en los que ya cerraste el foco a propósito (en memoria): al reanudarlos no se reabre solo. */
const focusClosed = new Set<string>()

export function WorkoutScreen({ session }: { session: Session }) {
  const data = useData()
  const now = useTick()
  const unit = data.settings.unit
  const history = useMemo(() => finishedSessions(data), [data])
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
  const [picker, setPicker] = useState(false)
  const [confirm, setConfirm] = useState<'finish' | 'discard'>()
  const [detail, setDetail] = useState<string>()
  const [toast, showToast] = useToast()
  const { notice } = useWorkoutUI()
  useEffect(() => {
    if (!notice) return
    showToast(notice, 'long')
    clearNotice()
  }, [notice, showToast])
  // Serie cuyo RPE se está preguntando (la última marcada).
  // Se lee sin consumirlo (la pantalla puede montarse dos veces) y se borra ya montada.
  const [rpeFor, setRpeFor] = useState<string | undefined>(() => (rpeOn(data.settings) ? peekRpeLater() : undefined))
  useEffect(clearRpeLater, [])
  const askRpe = (setId?: string) => setRpeFor(rpeOn(data.settings) ? setId : undefined)
  const slots = groupSlots(session.exercises)
  const catalog = useCatalog()
  // Mejor 1RM estimado de cada ejercicio antes de este entrenamiento (para avisar de récords al momento).
  const bestBefore = useMemo(() => new Map(records(history).map((r) => [r.exerciseId, r.e1rm])), [history])
  const bestSoFar = (exerciseId: string) => {
    const before = bestBefore.get(exerciseId)
    if (before === undefined) return undefined
    const today = session.exercises.filter((x) => x.exerciseId === exerciseId).flatMap(loadSets).map((x) => e1rm(x.weight, x.reps))
    return Math.max(before, ...today)
  }
  const onSetDone = (e: SessionExercise, set: SetEntry) => {
    const best = bestSoFar(e.exerciseId)
    const mine = unitFor(data.settings.exerciseModes, e.exerciseId, unit)
    if (set.warmup || (e.assisted && e.bodyweight === undefined) || best === undefined || trackingOf(e) !== 'weight_reps') return
    // En dominadas y fondos cuenta el peso corporal; en el aviso se dice lo apuntado («tu peso + 10 kg»).
    const load = setLoad(e, set)
    const value = e1rm(load, set.reps)
    const shown = e.bodyweight === undefined ? liftText(set, mine, addsLoad(e)) : bodyweightText(e.assisted ? -set.weight : set.weight, mine)
    // Récord real de repeticiones (p. ej. el mayor peso a 5): frente al historial y a lo ya hecho hoy.
    const today = session.exercises.filter((x) => x.exerciseId === e.exerciseId).flatMap(workingSets).filter((x) => x.id !== set.id)
    const earlier = [...history, { ...session, exercises: [{ ...e, sets: today }] }]
    const own = e.bodyweight === undefined ? undefined : bodyweightRecord(e.exerciseId, e.assisted ? -set.weight : set.weight, set.reps, earlier)
    if (own && !own.fresh) return
    const repRecord = own ? own.repTarget : repRecordBeaten(load, set.reps, repRecords(e.exerciseId, earlier))
    if (value <= best + 0.01 && repRecord !== undefined) {
      showToast(t(`Récord de ${repRecord} repeticiones en ${e.name}: ${shown}`, `${repRecord}-rep record on ${e.name}: ${shown}`), 'record')
      navigator.vibrate?.([60, 60, 120])
      return
    }
    if (value > best + 0.01) {
      showToast(t(`Nuevo récord en ${e.name}: ${shown} × ${set.reps} (máx. estimado ~${int(fromKg(value, mine))} ${mine})`, `New record on ${e.name}: ${shown} × ${set.reps} (est. max ~${int(fromKg(value, mine))} ${mine})`), 'record')
      navigator.vibrate?.([60, 60, 120])
    }
  }
  const barKg = data.settings.barKg ?? toKg(BARS[unit][0], unit)
  const onEffort = (setId: string, rpe: number | undefined, base: number) => {
    // En descarga, que sobre fuerza es lo buscado: un RPE bajo cuenta como normal (no recorta el descanso), pero si se
    // corrige uno alto, el descanso añadido se quita.
    const deload = !!session.exercises.find((e) => e.sets.some((x) => x.id === setId))?.deload
    const total = adjustRestForEffort(setId, deload && rpe !== undefined ? Math.max(rpe, 8) : rpe, base)
    if (total === undefined) return
    showToast(total > 0 ? t(`Descanso +${total} s: ha costado`, `Rest +${total} s: that was hard`)
      : total < 0 ? t(`Descanso −${-total} s: te sobraba fuerza`, `Rest −${-total} s: you had reps to spare`)
        : t('Descanso normal', 'Normal rest'))
  }

  // Dentro de una superserie o circuito no se descansa: se pasa directamente al siguiente ejercicio.
  const goToNext = (from: number) => {
    const next = session.exercises[from + 1]
    const slot = slots[from + 1]
    showToast(`${t('Ahora', 'Now')}${colon()}${slot.letter}${slot.position} ${next.name}`)
    navigator.vibrate?.(30)
    const pending = next.sets.find((s) => !s.done)
    requestAnimationFrame(() => {
      document.getElementById(pending ? `set-${pending.id}` : `ex-${next.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }

  // Al cerrar una ronda, si quedan series, se indica por dónde sigue la siguiente.
  const roundEnd = (last: number) => {
    const firstIndex = last - (slots[last].position - 1)
    const first = session.exercises[firstIndex]
    if (first.sets.some((s) => !s.done)) showToast(t(`Ronda completada · después: ${slots[firstIndex].letter}1 ${first.name}`, `Round done · next: ${slots[firstIndex].letter}1 ${first.name}`))
  }

  // Tramos para dibujar: ejercicios sueltos o grupos seguidos.
  const runs: number[][] = []
  session.exercises.forEach((e, i) => {
    const last = runs[runs.length - 1]
    if (e.groupId && last && session.exercises[last[0]].groupId === e.groupId) last.push(i)
    else runs.push([i])
  })
  const currentSet = session.exercises.flatMap((x) => x.sets).find((x) => !x.done)?.id
  const currentIdx = session.exercises.findIndex((e) => e.sets.some((x) => x.id === currentSet))
  // El aviso de «estancado», solo en el primer ejercicio que lo esté: en todos a la vez desanimaba
  // (y la lista entera ya está en Progreso).
  const stalledAt = session.exercises.findIndex((e) => trackingOf(e) === 'weight_reps' && stall(e.exerciseId, history))
  // El entreno se abre en modo foco (una serie a la vez, en grande), salvo que lo hayas desactivado en Perfil › Entrenamiento o ya no quede ninguna serie.
  const [focus, setFocus] = useState(false)
  const [autoFocus, setAutoFocus] = useState(false)
  // Se abre después de montar (no como valor inicial): así su capa de «Atrás» se apila encima de la del entreno y Atrás cierra primero el foco.
  useEffect(() => {
    // Sin foco por defecto: si lo desactivaste, si es tu primer entreno (necesita el calentamiento y «¿Cómo estás hoy?» a la vista) o si ya lo
    // cerraste en este entreno (al reanudar no se vuelve a abrir).
    if (data.settings.focusStart === false || !currentSet || focusClosed.has(session.id) || !history.length) return
    const id = window.setTimeout(() => { setAutoFocus(true); setFocus(true) }, 350)
    return () => window.clearTimeout(id)
  }, [])  // eslint-disable-line react-hooks/exhaustive-deps
  const focusButton = useRef<HTMLButtonElement>(null)
  const block = (i: number) => {
    const e = session.exercises[i]
    return (
      <Fragment key={e.id}>
      <ExerciseBlock
        sessionId={session.id}
        exercise={e}
        index={i}
        total={session.exercises.length}
        slot={slots[i]}
        nextName={slots[i].letter && !slots[i].last ? session.exercises[i + 1].name : undefined}
        unit={unit}
        kit={kitOf(e.exerciseId, catalog.get(e.exerciseId)?.equipment)}
        barKg={barKg}
        previous={lastSets(e.exerciseId, history, e.repsMax)}
        upcoming={session.exercises.slice(i + 1).find((x) => x.sets.some((s) => !s.done))}
        currentSet={currentSet}
        // Los ejercicios ya terminados se pliegan en una línea, salvo el último que acabaste hasta que empiezas el siguiente (así se ven su esfuerzo y su descanso).
        folded={e.sets.length > 0 && e.sets.every((x) => x.done) && (i < currentIdx - 1 || (i === currentIdx - 1 && session.exercises[currentIdx].sets.some((x) => x.done)))}
        stalled={i === stalledAt ? stall(e.exerciseId, history) : undefined}
        lastPain={lastPain(e.exerciseId, history)}
        startedAt={session.start}
        rpeFor={rpeFor}
        on={{
          info: () => setDetail(e.exerciseId),
          groupNext: () => goToNext(i),
          roundEnd: () => roundEnd(i),
          askRpe,
          setDone: (set) => onSetDone(e, set),
          effort: onEffort,
        }}
      />
      {session.partner && <PartnerBlock session={session} exercise={e} unit={unit} />}
      </Fragment>
    )
  }

  const allSets = session.exercises.flatMap((e) => e.sets)
  // La cuenta de arriba, la misma que Inicio y Rutinas (setProgress: sin calentamiento ni drops, por lados una por
  // pareja). El aviso de terminar cuenta igual: el calentamiento sin marcar no es «3 series que no se guardarán».
  const { done, total } = session.exercises.reduce((n, e) => {
    const c = setProgress(e.sets)
    return { done: n.done + c.done, total: n.total + c.total }
  }, { done: 0, total: 0 })
  // El aviso de terminar cuenta cada entrada sin marcar (también la derecha de una pareja ya contada: si no, se borraba
  // sin avisar). Un drop sin marcar no avisa: es la cola de su serie, no una serie perdida.
  const pending = allSets.filter((s) => !s.done && !s.warmup && s.kind !== 'drop').length
  const started = allSets.some((s) => s.done)

  useScrollLock()
  useBackLayer(minimizeWorkout)
  // El audio se prepara cuando el móvil está libre, no al marcar la primera serie.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 300))
    idle(prepareAudio)
  }, [])
  useEffect(() => {
    void keepScreenOn(true)
    const onVisible = () => document.visibilityState === 'visible' && void keepScreenOn(true)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      void keepScreenOn(false)
    }
  }, [])

  return (
    // Un diálogo a pantalla completa con su título: así su contenido está dentro de una región (axe «region»).
    <div className="fullscreen" role="dialog" aria-modal="true" aria-labelledby="workout-title">
      {/* Su título para el lector (el nombre se edita en un campo), y el foco al abrir: el entreno es lo que hay. */}
      <h1 id="workout-title" className="sr-only" tabIndex={-1} ref={heading}>{t(`Entrenamiento: ${session.name}`, `Workout: ${session.name}`)}</h1>
      {focus && <FocusMode session={session} unit={unit} auto={autoFocus} rpeFor={rpeFor} onRpeDone={() => askRpe(undefined)} onEffort={onEffort} onClose={() => { focusClosed.add(session.id); setFocus(false); setAutoFocus(false); requestAnimationFrame(() => focusButton.current?.focus()) }} onFinish={() => finishSession(session.id)} />}
      {/* Con el modo foco abierto, lo de debajo no se alcanza con el teclado ni con el lector (antes, 100 tabulaciones tapadas). */}
      <div className="fullscreen-inner" inert={focus || undefined}>
        <div className="nav-bar">
          <div className="left" style={{ gap: 6 }}>
            <button className="icon-btn" onClick={minimizeWorkout} aria-label={t('Minimizar', 'Minimize')}><ChevronDown size={22} /></button>
            {currentSet && <button ref={focusButton} className="btn small secondary" onClick={() => { setAutoFocus(false); setFocus(true) }} aria-label={t('Modo foco: solo la serie que toca, en grande', 'Focus mode: just the current set, big')}><Maximize2 size={15} /> <span className="focus-btn-text">{t('Foco', 'Focus')}</span></button>}
          </div>
          <div className="title workout-clock">{clock((now - session.start) / 1000)}</div>
          <div className="right">
            <button className="btn small secondary" onClick={() => setConfirm('finish')}>{t('Terminar', 'Finish')}</button>
          </div>
        </div>

        <div className="screen with-nav" style={{ paddingBottom: 140 }}>
          {/* Una franja: nombre, cuenta y barra. Con la figura y el «Ahora» ocupaba un tercio de la pantalla y la serie
              que toca ya va resaltada justo debajo. */}
          <div className="workout-head workout-poster workout-strip">
            <WorkoutName session={session} />
            {total > 0 && <span className="workout-count">{t(`${done} de ${total} series`, `${done} of ${total} sets`)}</span>}
            {total > 0 && <Progress value={done} total={total} />}
            <BlockStatus at={session.start} />
            <PlaceBar session={session} />
            {/* La semana de descarga, una vez arriba. Descargar un solo ejercicio (estancado) se dice en ese ejercicio. */}
            {deloadWeek(data, session.start) && session.exercises.some((e) => e.deload && e.auto?.kind !== 'wave') && (
              <span className="small row workout-deload"><BatteryLow size={16} aria-hidden="true" />
                {t('Semana de descarga: menos series y un 10 % menos de peso para recuperar. La semana que viene vuelves a tus pesos.', 'Deload week: fewer sets and 10% less weight to recover. Next week you go back to your usual weights.')}</span>
            )}
            {/* Antes de la primera serie, solo dos accesos pequeños: la lista de series queda a la vista. */}
            {!started && session.exercises.length > 0 && <ReadinessCheck session={session} unit={unit} warmup={() => {
              minimizeWorkout()
              navigate('timer', 'warmup', focusFor(session.exercises.map((e) => e.muscle)))
            }} />}
            {!started && session.exercises.length > 0 && <StartAdjust session={session} />}
          </div>

          {runs.map((run) => {
            if (run.length === 1) return block(run[0])
            const first = slots[run[0]]
            const lastEx = session.exercises[run[run.length - 1]]
            // Rondas: tantas como series tenga el ejercicio que más tiene; hechas, las que han completado todos. Con
            // setUnits: el calentamiento y los drop sets no son rondas, y por lados la pareja es una.
            const rounds = Math.max(...run.map((i) => setUnits(session.exercises[i].sets).length))
            const done = Math.min(...run.map((i) => setUnits(session.exercises[i].sets).filter(Boolean).length))
            const round = done >= rounds ? t('rondas hechas', 'rounds done') : t(`ronda ${done + 1} de ${rounds}`, `round ${done + 1} of ${rounds}`)
            return (
              <div key={session.exercises[run[0]].id} className="group-box">
                <div className="group-head">
                  <Link2 size={15} /> <span>{groupKind(first.size)} {first.letter} · <strong>{round}</strong> · {t(`descanso ${rest(groupRest(session.exercises, session.exercises.indexOf(lastEx)))} tras cada ronda`, `${rest(groupRest(session.exercises, session.exercises.indexOf(lastEx)))} rest after each round`)}</span>
                </div>
                {run.map(block)}
              </div>
            )
          })}

          <button className="btn secondary block" onClick={() => setPicker(true)}><Plus size={20} /> {t('Añadir ejercicio', 'Add exercise')}</button>
          <PartnerButton session={session} />
          <button className="btn danger block" onClick={() => setConfirm('discard')}><Trash2 size={18} /> {t('Descartar entrenamiento', 'Discard workout')}</button>
        </div>
      </div>

      <RestBar />

      {confirm === 'finish' && (
        <ActionSheet
          title={done > 0 ? t('¿Terminar el entrenamiento?', 'Finish the workout?') : t('No has completado ninguna serie', 'You have not completed any set')}
          message={done === 0 && session.partner?.exercises.length ? t(`No has marcado ninguna serie tuya. Si descartas, también se borran las de ${session.partner.name}: envíaselas antes si las quiere.`, `You have not ticked any set of your own. Discarding also deletes ${session.partner.name}’s sets: send them first if they want them.`)
            : done === 0 ? (allSets.some((s) => s.done && s.warmup) ? t('El calentamiento no cuenta: marca al menos una serie de trabajo con ✓.', 'Warm-up sets do not count: tick at least one working set with ✓.') : t('Marca las series con ✓ a medida que las hagas.', 'Tick each set with ✓ as you do it.'))
            : pending === 1 ? t('La serie sin marcar no se guardará.', 'The unticked set will not be saved.')
            : pending > 1 ? t(`Las ${pending} series sin marcar no se guardarán.`, `The ${pending} unticked sets will not be saved.`) : t('¡Buen trabajo!', 'Great job!')}
          onClose={() => setConfirm(undefined)}
          options={done > 0
            ? [{ label: t('Terminar y guardar', 'Finish and save'), onSelect: () => finishSession(session.id) }]
            : [...(session.partner?.exercises.length ? [{ label: t('Enviarle sus series', 'Send them their sets'), onSelect: () => void sendPartner(session, unit, () => showToast(t('Copiado al portapapeles', 'Copied to clipboard'))) }] : []),
              { label: t('Descartar entrenamiento', 'Discard workout'), destructive: true, onSelect: () => discardSession(session.id) }]}
        />
      )}
      {confirm === 'discard' && (
        <ActionSheet title={t('¿Descartar este entrenamiento?', 'Discard this workout?')} message={t('Se perderán todas las series registradas.', 'All logged sets will be lost.')} onClose={() => setConfirm(undefined)}
          options={[{ label: t('Descartar', 'Discard'), destructive: true, onSelect: () => discardSession(session.id) }]} />
      )}
      {picker && <ExercisePicker onDone={(list) => addExercises(session.id, list)} onClose={() => setPicker(false)} />}
      {detail && <ExerciseSheet exerciseId={detail} onClose={() => setDetail(undefined)} />}
      {toast}
    </div>
  )
}
