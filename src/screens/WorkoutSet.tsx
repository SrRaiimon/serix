import { Play, StickyNote } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ActionSheet, announce, useTick } from '../components/ui'
import { clock, editable, editableWeight, fromKg, num, parseDecimal, toKg, weight, type Unit } from '../lib/format'
import { stepDown, stepUp, type LoadInfo } from '../lib/weightLadder'
import { t, colon } from '../lib/i18n'
import { getData, useData, withUndo, type SetEntry, type SetKind } from '../lib/store'
import { playTone, stopRestFor, unlockAudio } from '../lib/timer'
import { digitsToSeconds, formatDigits, isSetFilled, rpeMeaning, rpeValues, secondsToDigits, setShortText, type Tracking } from '../lib/tracking'
import { SET_LIMITS, suspicious, suspiciousTimed } from '../lib/tracking'
import { PlatesSheet } from './Plates'
import { parseTempo, tempoAt } from '../lib/tempo'
import { countdownElapsed, getCountdown, showCountdown, startCountdown, stopCountdown, subscribeCountdowns } from '../lib/countdowns'

// Entreno · una serie: su fila (peso, repeticiones o tiempo), el esfuerzo (RPE), el tempo y la cuenta atrás.

/**
 * Cierra el teclado del móvil quitando el foco del campo. Solo si el foco está en un campo: con teclado físico
 * o lector, el foco está en el botón de marcar y quitárselo lo mandaba a la página (y el siguiente Tab, a Inicio).
 */
function closeKeyboard() {
  const el = document.activeElement
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.blur()
}

/** Lo que comparten todas las series de un ejercicio (el material, el objetivo, la unidad). */
export interface SetContext {
  /** Ejercicio sin historial: sin columna «Última vez». */
  fresh: boolean
  /** Peso corporal: el peso es el lastre (0 = sin). */
  bodyweight: boolean
  barbell: boolean
  /** Con barra, mancuernas o máquina: una serie sin peso es casi siempre un olvido. */
  needsWeight: boolean
  tracking: Tracking
  unit: Unit
  repsPlaceholder: string
  /** Repeticiones que se apuntan al marcar la serie sin escribirlas (el mínimo del objetivo; 0 = ninguna). */
  defaultReps: number
  timePlaceholder: string
  /** Objetivo de las series por tiempo (s), para la cuenta atrás. */
  targetSeconds: number
  /** Tempo de las repeticiones («3-1-1»), para marcar el ritmo. */
  tempo?: string
  /** Mayor peso apuntado en este ejercicio la última vez (kg), para avisar de un peso imposible. */
  lastMax: number
  /** Con mancuernas o pesas rusas: el peso es el de cada una, y 100 kg ya es de otro mundo. */
  handheld?: boolean
  /** Lo que la escalera de pesos necesita para los botones − y + (material, ayuda, tu juego de mancuernas, tu barra). */
  load: LoadInfo
}

/** La pregunta del esfuerzo (RPE) de una serie. */
export interface SetRpe {
  /** Está abierta en esta serie. */
  open: boolean
  ask: () => void
  done: () => void
  /** RPE elegido (para ajustar el descanso). */
  picked: (rpe: number | undefined) => void
}

export function SetRow({ set, label, previous, current, tempoHere, context, rpe, onChange, onDelete, onCompleted, carryWeight }: {
  set: SetEntry
  label: string
  previous?: SetEntry
  current: boolean
  /** Dónde sale «Marcar tempo» (por defecto, la serie que toca). */
  tempoHere?: boolean
  context: SetContext
  rpe: SetRpe
  onChange: (patch: Partial<SetEntry>) => void
  onDelete: () => void
  onCompleted: () => void
  /** Copia el peso de esta serie a las siguientes que no tienen. */
  carryWeight: () => void
}) {
  const { fresh, bodyweight, barbell, needsWeight, tracking, unit, repsPlaceholder, defaultReps, timePlaceholder, targetSeconds, tempo, lastMax, handheld } = context
  const { open: askRpe, ask: onAskRpe, done: onRpeDone, picked: onRpePicked } = rpe
  const simple = useData().settings.simpleMode === true
  const [check, setCheck] = useState<string>()
  // Solo al marcar con el dedo: así no se animan todas las series hechas al abrir el entreno.
  const [pop, setPop] = useState(false)
  const weightInput = useRef<HTMLInputElement>(null)
  const [weightText, setWeightText] = useState(set.weight > 0 ? editableWeight(set.weight, unit) : '')
  // Peso escrito que no se puede apuntar (no es un número o pasa de 1000 kg): se marca en rojo.
  const typedWeight = parseDecimal(weightText)
  const badWeight = (typedWeight === null && weightText.trim() !== '') || toKg(typedWeight ?? 0, unit) > SET_LIMITS.kg
  const [repsText, setRepsText] = useState(set.reps > 0 ? String(set.reps) : '')
  const [distanceText, setDistanceText] = useState(set.distance ? editable(set.distance) : '')
  const [invalid, setInvalid] = useState(false)
  // «Sí, es correcto» a una serie sin peso: no se vuelve a preguntar en esta serie.
  const zeroOk = useRef(false)
  const [menu, setMenu] = useState(false)
  const [kindMenu, setKindMenu] = useState(false)
  const [plates, setPlates] = useState(false)

  // Serie marcada: su cuenta atrás ya no vale.
  useEffect(() => { if (set.done) stopCountdown(set.id) }, [set.done])
  useEffect(() => {
    setWeightText(set.weight > 0 ? editableWeight(set.weight, unit) : '')
    // Solo al cambiar de unidad; mientras se escribe manda el texto.
  }, [unit])

  // Cambios que no vienen del teclado (p. ej. una descarga): si el texto ya no corresponde al peso
  // guardado, se reescribe. Mientras se escribe coinciden y no se toca.
  useEffect(() => {
    setWeightText((text) => Math.abs(toKg(parseDecimal(text) ?? 0, unit) - set.weight) > 1e-6
      ? (set.weight > 0 ? editableWeight(set.weight, unit) : '') : text)
    setRepsText((text) => (Number(text) || 0) === set.reps ? text : (set.reps > 0 ? String(set.reps) : ''))
  }, [set.weight, set.reps])

  const toggle = () => {
    unlockAudio()
    if (set.done) {
      onRpeDone()
      stopRestFor(set.id)
      setPop(false)
      return onChange({ done: false, doneAt: undefined, rpe: undefined })
    }
    if (tracking === 'weight_reps' && badWeight) {
      navigator.vibrate?.(60)
      return setCheck(t('Ese peso no se puede apuntar: revisa el número.', 'That weight cannot be logged: check the number.'))
    }
    if (needsWeight && tracking === 'weight_reps' && set.weight <= 0 && !set.warmup && !zeroOk.current) {
      return setCheck(t('¿Sin peso? Este ejercicio se hace con barra, mancuernas o máquina.', 'No weight? This exercise uses a barbell, dumbbells or a machine.'))
    }
    if (!isSetFilled(set, tracking)) {
      // Un toque basta, como en otras apps: sin escribir nada se apuntan las repeticiones del objetivo
      // (el mínimo, para no subir el peso por error) o el tiempo previsto. Se ven y se pueden corregir.
      const fill: Partial<SetEntry> | undefined = tracking === 'weight_reps' && defaultReps > 0 ? { reps: defaultReps }
        : tracking === 'time' ? { duration: targetSeconds } : undefined
      if (!fill) {
        setInvalid(true)
        navigator.vibrate?.(60)
        return
      }
      if (fill.reps) setRepsText(String(fill.reps))
      const warning = tracking === 'weight_reps' ? suspicious({ ...set, ...fill }, lastMax, unit, handheld) : suspiciousTimed({ ...set, ...fill })
      if (warning) {
        onChange(fill)
        return setCheck(warning)
      }
      // Se dice qué se ha apuntado, con «Deshacer», para que nada se guarde sin darse cuenta.
      const what = fill.reps ? `${fill.reps} reps${set.weight > 0 ? ` · ${weight(set.weight, unit)}` : ''}` : clock(fill.duration ?? 0)
      closeKeyboard()
      setPop(true)
      withUndo(t(`Apuntado: ${what}`, `Logged: ${what}`), () => {
        onChange(fill)
        onChange({ done: true, doneAt: Date.now(), ...(set.kind === 'failure' && !set.warmup ? { rpe: 10 } : {}) })
        carryWeight()
      })
      navigator.vibrate?.(30)
      return onCompleted()
    }
    // Un cero de más (800 en vez de 80) estropearía marcas y estadísticas: se pregunta antes.
    const warning = tracking === 'weight_reps' ? suspicious(set, lastMax, unit, handheld) : suspiciousTimed(set)
    if (warning) return setCheck(warning)
    complete()
  }
  const tick = useRef<HTMLButtonElement>(null)
  const complete = () => {
    setPop(true)
    closeKeyboard()
    onChange({ done: true, doneAt: Date.now(), ...(set.kind === 'failure' && !set.warmup ? { rpe: 10 } : {}) })
    carryWeight()
    navigator.vibrate?.(30)
    onCompleted()
  }

  const editNote = () => {
    const text = prompt(t('Nota de esta serie (p. ej. «molestia en el hombro», «agarre ancho»):', 'Note for this set (e.g. "shoulder discomfort", "wide grip"):'), set.note ?? '')
    if (text === null) return
    onChange({ note: text.trim().slice(0, 120) || undefined })
  }

  const change = (patch: Partial<SetEntry>) => {
    const next = { ...set, ...patch }
    if (isSetFilled(next, tracking)) setInvalid(false)
    onChange(patch)
  }

  // Para el lector de pantalla: «C» y «D» sueltas no dicen nada.
  const spoken = set.warmup ? t('calentamiento', 'warm-up') : set.kind === 'drop' ? 'drop set' : t(`serie ${label}`, `set ${label}`)
  return (
    <>
    <div id={`set-${set.id}`} className={`set-grid set-row ${tracking} ${set.done ? 'done' : ''} ${current ? 'current' : ''} ${fresh ? 'fresh' : ''}`}>
      <button className={`set-label ${set.warmup ? 'warmup' : set.kind ?? ''}`} onClick={() => setMenu(true)}
        // El nombre accesible empieza por lo que se ve («1», «C»): con control por voz se dice «1» (WCAG 2.5.3).
        aria-label={`${label}: ${t('opciones de la serie', 'set options')} (${setKindLabel(set).toLowerCase()})`}>
        {label}{!set.warmup && (set.kind === 'amrap' || set.kind === 'failure') && <sup>{set.kind === 'amrap' ? 'A' : 'F'}</sup>}
      </button>
      {/* Con lastre (dominadas, fondos), «+12,5×10»: es lo añadido a tu peso, como en el resto de la app. */}
      {!fresh && <span className="set-prev" data-label={t('Última vez', 'Last time')}>{previous ? `${setShortText(simple ? { ...previous, rpe: undefined } : previous, tracking, unit, bodyweight).replace(' × ', '×')}` : '—'}</span>}
      {/* Con la serie: el lector de pantalla oía «Peso, Repeticiones, Marcar serie» en cada fila, iguales. */}
      {tracking === 'weight_reps' && (
        <>
          <input ref={weightInput} className={`set-input ${weightText.length > 3 ? 'long' : ''} ${badWeight ? 'invalid' : ''}`} inputMode="decimal" placeholder="0" aria-label={t(`Peso, ${spoken}`, `Weight, ${spoken}`)} aria-invalid={badWeight || undefined} value={weightText}
            onChange={(e) => {
              setWeightText(e.target.value)
              // Sin negativos (pegados o con teclado físico): restaban del peso movido. La ayuda de las asistidas es positiva.
              // Lo que no es un número («abc») o no es posible (más de 1000 kg) se marca y no se apunta.
              const v = parseDecimal(e.target.value)
              const kg = Math.max(0, toKg(v ?? 0, unit))
              if ((v === null && e.target.value.trim()) || kg > SET_LIMITS.kg) return
              change({ weight: kg })
            }} />
          <input className={`set-input ${invalid ? 'invalid' : ''}`} inputMode="numeric" placeholder={repsPlaceholder} aria-label={t(`Repeticiones, ${spoken}`, `Reps, ${spoken}`)} value={repsText}
            onChange={(e) => {
              // Lo que se pega se lee hasta el primer signo que no es un número: «12.5» son 12 (antes, 125)
              // y «1e9», 1 (antes, 19). Como mucho 3 cifras.
              const clean = (e.target.value.match(/^\s*(\d+)/)?.[1] ?? '').slice(0, 3)
              setRepsText(clean)
              change({ reps: Number(clean) || 0 })
            }} />
        </>
      )}
      {tracking === 'distance_time' && (
        <input className={`set-input ${invalid ? 'invalid' : ''}`} inputMode="decimal" placeholder="0" aria-label={t(`Kilómetros, ${spoken}`, `Kilometres, ${spoken}`)} value={distanceText}
          onChange={(e) => {
            setDistanceText(e.target.value)
            const km = parseDecimal(e.target.value)
            if ((km === null && e.target.value.trim()) || (km ?? 0) > SET_LIMITS.km) return
            change({ distance: Math.max(0, km ?? 0) })
          }} />
      )}
      {tracking !== 'weight_reps' && (
        <DurationInput setLabel={spoken} seconds={set.duration ?? 0} placeholder={tracking === 'time' ? timePlaceholder : '0:00'} invalid={invalid}
          onChange={(duration) => change({ duration })} />
      )}
      <button ref={tick} className={`set-check ${set.done ? 'done' : ''} ${pop && set.done ? 'pop' : ''}`} onClick={toggle} aria-label={set.done ? t(`Desmarcar ${spoken}`, `Untick ${spoken}`) : t(`Marcar ${spoken}`, `Tick ${spoken}`)}>
        {set.done
          ? <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="currentColor" /><path d="M7 12.5l3.2 3.2L17 9" style={{ stroke: 'var(--on-ink)' }} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          : <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" stroke="currentColor" strokeWidth="1.8" fill="none" /></svg>}
      </button>
      {menu && (
        <ActionSheet onClose={() => setMenu(false)} options={[
          ...(barbell && tracking === 'weight_reps' && set.weight > 0 ? [{ label: t(`Discos para ${weight(set.weight, unit)}`, `Plates for ${weight(set.weight, unit)}`), onSelect: () => setPlates(true) }] : []),
          ...(tracking === 'weight_reps'
            ? (simple ? [] : [{ label: `${t('Tipo', 'Type')}${colon()}${setKindLabel(set).toLowerCase()}`, onSelect: () => setKindMenu(true) }])
            : [{ label: set.warmup ? t('Marcar como serie efectiva', 'Mark as working set') : t('Marcar como calentamiento', 'Mark as warm-up'), onSelect: () => onChange({ warmup: !set.warmup }) }]),
          { label: set.note ? t('Editar la nota', 'Edit the note') : t('Añadir una nota', 'Add a note'), onSelect: editNote },
          { label: t('Eliminar serie', 'Delete set'), destructive: true, onSelect: onDelete },
        ]} />
      )}
      {kindMenu && (
        <ActionSheet title={t('Tipo de serie', 'Set type')} onClose={() => setKindMenu(false)}
          options={setKinds().map((o) => ({
            label: o.label === setKindLabel(set) ? `${o.label} ✓` : o.label,
            onSelect: () => onChange({
              warmup: o.warmup, kind: o.kind,
              // Al fallo es RPE 10; si se quita, el RPE vuelve a ser cosa del usuario.
              ...(o.kind === 'failure' && set.done ? { rpe: 10 } : set.kind === 'failure' ? { rpe: undefined } : {}),
            }),
          }))} />
      )}
      {plates && <PlatesSheet weightKg={set.weight} onClose={() => setPlates(false)} />}
      {check && (
        <ActionSheet title={check} onClose={() => setCheck(undefined)} options={[
          // Un peso imposible no se puede confirmar: solo corregirlo.
          ...(badWeight ? [] : [{ label: t('Sí, es correcto', 'Yes, it is right'), onSelect: () => {
            // Confirmado «sin peso»: se sigue como si nada (rellenar repeticiones, avisos de peso…).
            // Solo si el aviso era el de «sin peso» (el mismo criterio que en toggle): con otro aviso (más de 100 repeticiones,
            // más de 4 h) y peso 0, volver a toggle() lanzaba el mismo y la serie no se podía confirmar.
            if (needsWeight && tracking === 'weight_reps' && set.weight <= 0 && !set.warmup && !zeroOk.current) { zeroOk.current = true; return toggle() }
            complete()
          } }]),
          // «Corregirlo» lleva al campo del peso (antes el foco se quedaba en el ○).
          { label: t('Corregirlo', 'Fix it'), onSelect: () => { setInvalid(true); if (tracking === 'weight_reps') setTimeout(() => weightInput.current?.focus(), 50) } },
        ]} />
      )}
    </div>
    {invalid && !set.done && (
      <p className="set-invalid-hint" role="alert">
        {tracking === 'weight_reps' && needsWeight && set.weight <= 0 ? t('Escribe el peso que has usado y vuelve a tocar ○.', 'Type the weight you used and tap ○ again.')
          : tracking === 'weight_reps' ? t('Escribe cuántas repeticiones hiciste y vuelve a tocar ○.', 'Type how many reps you did and tap ○ again.')
          : tracking === 'distance_time' ? t('Escribe la distancia o el tiempo y vuelve a tocar ○.', 'Type the distance or the time and tap ○ again.')
            : t('Escribe el tiempo y vuelve a tocar ○.', 'Type the time and tap ○ again.')}
      </p>
    )}
    {(tempoHere ?? current) && !set.done && tracking === 'weight_reps' && tempo && <TempoPlayer tempo={tempo} />}
    {!set.done && tracking === 'time' && (current || countdownElapsed(set.id) !== undefined) && (
      <SetCountdown persistKey={set.id} seconds={set.duration || targetSeconds}
        onStop={(done) => change({ duration: done })}
        onFinish={(total) => {
          // La cuenta atrás desaparece al marcarse la serie: el foco pasa a su casilla.
          const inside = document.activeElement?.closest('.set-countdown')
          change({ duration: total }); complete()
          if (inside) requestAnimationFrame(() => tick.current?.focus({ preventScroll: true }))
        }} />
    )}
    {/* Con el peso a 0 sobran: sin lastre no hay nada que subir, y sin peso aún, se escribe (un «+2,5 kg» suelto no ayudaba). */}
    {current && !set.done && tracking === 'weight_reps' && !set.warmup && set.weight > 0 && (
      <div className="weight-steps">
        {[-1, 1].map((sign) => {
          // Al peso que existe justo por debajo o por encima (escalera de pesos): con mancuernas, de 22 a 24, no a 24,5.
          const next = sign > 0 ? stepUp(set.weight, context.load) : stepDown(set.weight, context.load)
          const diff = Math.round(Math.abs(fromKg(next, unit) - fromKg(set.weight, unit)) * 100) / 100
          // Sin sitio donde bajar (0 o tu barra) el «−» no se enseña: un «−0 kg» deshabilitado era ruido (y para el lector de pantalla).
          if (sign < 0 && (set.weight <= 0 || next >= set.weight)) return null
          return (
            <button key={sign} className="btn secondary btn-sm" disabled={sign > 0 && next <= set.weight}
              onClick={() => change({ weight: next })}
              aria-label={sign > 0 ? t(`Subir ${editable(diff)} ${unit}`, `Add ${editable(diff)} ${unit}`) : t(`Bajar ${editable(diff)} ${unit}`, `Remove ${editable(diff)} ${unit}`)}>
              {sign > 0 ? '+' : '−'}{editable(diff)} {unit}
            </button>
          )
        })}
      </div>
    )}
    {set.note ? <button className="set-note small muted" onClick={() => editNote()}><StickyNote size={13} aria-hidden="true" /> {set.note}</button>
      : previous?.note && !set.done && <span className="set-note small muted"><StickyNote size={13} aria-hidden="true" /> {t(`La última vez: ${previous.note}`, `Last time: ${previous.note}`)}</span>}
    {set.done && !set.warmup && (askRpe || set.rpe !== undefined) && (
      <RpeRow value={set.rpe} open={askRpe} onOpen={onAskRpe} timed={tracking !== 'weight_reps'}
        onPick={(rpe) => { onChange({ rpe }); onRpeDone(); onRpePicked(rpe) }} />
    )}
    </>
  )
}

const setKinds = (): { label: string; warmup: boolean; kind?: SetKind }[] => [
  { label: t('Normal', 'Normal'), warmup: false },
  { label: t('Calentamiento', 'Warm-up'), warmup: true },
  { label: t('Drop set (bajar peso y seguir)', 'Drop set (lower the weight and keep going)'), warmup: false, kind: 'drop' },
  { label: t('AMRAP (máximas repeticiones)', 'AMRAP (as many reps as possible)'), warmup: false, kind: 'amrap' },
  { label: t('Al fallo', 'To failure'), warmup: false, kind: 'failure' },
]

const setKindLabel = (set: SetEntry) => {
  const kinds = setKinds()
  return (set.warmup ? kinds[1] : kinds.find((o) => o.kind === set.kind) ?? kinds[0]).label
}

/** Lo que significa cada RPE en repeticiones que quedaban («2 más»), para quien no conoce la escala. */
function rirLabel(rpe: number): string {
  const left = 10 - rpe
  if (left === 0) return t('fallo', 'failure')
  if (!Number.isInteger(left)) return `${Math.floor(left)}–${Math.ceil(left)}`
  return String(left)
}

/** Esfuerzo percibido de la serie: selector compacto o, si ya está puesto, una etiqueta para cambiarlo. */
/** El esfuerzo en palabras, para el cardio (allí «te quedaban 2 reps» no tiene sentido). */
const effortWord = (rpe: number) => rpe >= 10 ? t('a tope', 'all out') : rpe >= 9 ? t('muy duro', 'very hard') : rpe >= 8 ? t('duro', 'hard') : rpe >= 7 ? t('moderado', 'moderate') : t('suave', 'easy')

export function RpeRow({ value, open, onOpen, onPick, timed }: {
  value?: number
  /** Cardio o series por tiempo: no hay repeticiones que contar, solo el esfuerzo. */
  timed?: boolean
  open: boolean
  onOpen: () => void
  onPick: (rpe: number | undefined) => void
}) {
  // La primera vez (sin ningún RPE apuntado nunca), la explicación ya abierta: el «?» no lo tocaba casi nadie.
  const [help, setHelp] = useState(() => !getData().sessions.some((x) => x.exercises.some((e) => e.sets.some((y) => y.rpe !== undefined))))
  const row = useRef<HTMLDivElement>(null)
  // Al abrirse, a la vista: con los botones en dos filas, quedaban debajo de la barra de descanso (scroll-margin en CSS).
  useEffect(() => {
    if (!open) return
    const el = row.current
    if (!el) return
    // Solo si no se ve entero sobre la barra de descanso (los 110 px de su scroll-margin): si ya se ve, mover la
    // lista bajo el dedo solo estorba.
    const box = el.getBoundingClientRect()
    if (box.top >= 0 && box.bottom <= window.innerHeight - 110) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
  }, [open])
  if (!open) {
    return value === undefined ? null : (
      <button className="rpe-pill" onClick={onOpen}>RPE {num(value)} · {timed ? effortWord(value) : rpeMeaning(value)}</button>
    )
  }
  return (
    <div className="rpe-row" ref={row}>
      <div className="row between">
        <span className="small bold">{t('¿Cuánto te costó?', 'How hard was it?')} <span className="muted">(RPE)</span></span>
        <button className="rpe-help" onClick={() => setHelp(!help)} aria-label={t('Qué es el RPE', 'What is RPE')}>?</button>
      </div>
      <div className="rpe-chips">
        {rpeValues.map((v) => (
          <button key={v} className={`rpe-chip ${value === v ? 'active' : ''}`} aria-label={`RPE ${num(v)}: ${timed ? effortWord(v) : v === 10 ? t('al fallo', 'to failure') : t(`te quedaban ${rirLabel(v)}`, `${rirLabel(v)} left`)}`}
            onClick={() => onPick(value === v ? undefined : v)}><span>{num(v)}</span>{!timed && <small aria-hidden="true">{rirLabel(v)}</small>}</button>
        ))}
      </div>
      <span className="rpe-scale">{timed
        ? t('Del 6 (suave) al 10 (a tope, no podías más).', 'From 6 (easy) to 10 (all out, nothing left).')
        : t('Debajo de cada número: cuántas repeticiones más podías hacer.', 'Below each number: how many more reps you could have done.')}</span>
      {help && (
        <span className="small muted">
          {t('Esfuerzo percibido: 10 = no podías hacer ni una más, 9 = te quedaba 1, 8 = te quedaban 2, 7 = te quedaban 3. Es opcional; sirve para saber cuándo subir peso.',
            'Rate of perceived exertion: 10 = you could not do one more, 9 = 1 rep left, 8 = 2 left, 7 = 3 left. It is optional; it helps decide when to add weight.')}
        </span>
      )}
    </div>
  )
}

/** Marca el ritmo de cada repetición con pitidos: uno largo al cambiar de fase y uno corto cada segundo. */
function TempoPlayer({ tempo }: { tempo: string }) {
  const phases = parseTempo(tempo)
  const [start, setStart] = useState<number>()
  const now = useTick(start ? 100 : 60000)
  const at = phases && start ? tempoAt(phases, (now - start) / 1000) : undefined
  const key = at ? `${at.rep}-${at.phase}-${at.second}` : ''
  useEffect(() => {
    if (!at) return
    if (at.second === 0) { playTone('go'); navigator.vibrate?.(40) } else playTone('tick')
  }, [key])
  if (!phases) return null
  const label = { down: t('Baja', 'Lower'), hold: t('Pausa', 'Pause'), up: t('Sube', 'Lift'), top: t('Arriba', 'Top') }
  return (
    <div className="set-countdown">
      {at && <>
        <strong className="set-countdown-time">{label[at.phase]} · {at.left}</strong>
        <span className="small muted">{t(`rep. ${at.rep}`, `rep ${at.rep}`)}</span>
      </>}
      {/* Un solo botón que cambia: con dos, el foco del teclado se perdía. */}
      <button key="toggle" className="btn secondary btn-sm" onClick={() => {
        if (at) { setStart(undefined); announce(t('Tempo parado', 'Tempo stopped')); return }
        unlockAudio(); setStart(Date.now()); announce(t(`Marcando tempo ${tempo}`, `Pacing tempo ${tempo}`))
      }}>
        {at ? t('Parar', 'Stop') : <><Play size={16} fill="currentColor" aria-hidden="true" /> {t(`Marcar tempo ${tempo}`, `Pace tempo ${tempo}`)}</>}
      </button>
    </div>
  )
}

/**
 * Cuenta atrás de una serie por tiempo (plancha, isométricos…): al acabar suena, vibra y la serie se
 * marca sola. Si se para antes, se apunta el tiempo hecho.
 */
export function SetCountdown({ seconds: wanted, onStop, onFinish, persistKey, onRunning }: { seconds: number; onStop: (done: number) => void; onFinish: (total: number) => void; persistKey: string; onRunning?: (on: boolean) => void }) {
  const run = useSyncExternalStore(subscribeCountdowns, () => getCountdown(persistKey))
  const now = useTick(run ? 200 : 60000)
  const seconds = run ? run.total : wanted
  const left = run ? Math.max(0, Math.ceil((run.endAt - Math.max(now, Date.now())) / 1000)) : seconds
  useEffect(() => { onRunning?.(!!run) }, [run])
  useEffect(() => showCountdown(persistKey), [persistKey])
  useEffect(() => {
    // Puede haber dos a la vista (lista y foco): solo la primera que la retira del registro marca la serie.
    if (!run || Date.now() < run.endAt || getCountdown(persistKey) !== run) return
    stopCountdown(persistKey)
    playTone('end')
    navigator.vibrate?.([200, 100, 200])
    announce(t('Tiempo', 'Time'))
    onFinish(run.total)
  }, [now, run])
  // Últimos 3 segundos: un pitido corto cada segundo.
  useEffect(() => { if (run && left > 0 && left <= 3) playTone('tick') }, [left])
  if (seconds <= 0) return null
  return (
    <div className="set-countdown">
      {/* Sin aria-live: el lector leía cada segundo. Se anuncia al empezar y al acabar. */}
      {run && <strong className="set-countdown-time" role="timer">{clock(left)}</strong>}
      {/* Un solo botón que cambia: con dos, al pulsar «Empezar» el foco del teclado se perdía. */}
      <button key="toggle" className={`btn ${run ? 'secondary' : 'primary'} btn-sm`} onClick={() => {
        if (run) { const done = countdownElapsed(persistKey) ?? 0; stopCountdown(persistKey); onStop(done); return }
        unlockAudio(); startCountdown(persistKey, seconds); announce(t(`Cuenta atrás de ${clock(seconds)}`, `Counting down ${clock(seconds)}`))
      }}>
        {run ? t('Parar', 'Stop') : <><Play size={16} fill="currentColor" aria-hidden="true" /> {t(`Empezar ${clock(seconds)}`, `Start ${clock(seconds)}`)}</>}
      </button>
    </div>
  )
}

function DurationInput({ setLabel, seconds, placeholder, invalid, onChange }: {
  setLabel: string
  seconds: number
  placeholder: string
  invalid: boolean
  onChange: (seconds: number) => void
}) {
  const [digits, setDigits] = useState(secondsToDigits(seconds))
  // Si el tiempo cambia desde fuera (cuenta atrás, modo foco), el campo lo sigue. Antes se recreaba el campo con otra `key` en
  // cada cambio, también al teclear: cada dígito cerraba el teclado y no se podía escribir «1:30» seguido.
  useEffect(() => { setDigits((d) => (digitsToSeconds(d) === seconds ? d : secondsToDigits(seconds))) }, [seconds])
  return (
    <input className={`set-input ${invalid ? 'invalid' : ''}`} inputMode="numeric" placeholder={placeholder} aria-label={t(`Tiempo, ${setLabel}`, `Time, ${setLabel}`)}
      value={formatDigits(digits)}
      // Con un tiempo ya apuntado (0:40), tocar el campo lo selecciona entero: lo que se teclea lo sustituye en vez de añadirse («130» daba «140:30»).
      onFocus={(e) => { const el = e.currentTarget; setTimeout(() => el.select(), 0) }}
      // Al salir del campo, "0:90" pasa a verse como "1:30".
      onBlur={() => setDigits(secondsToDigits(digitsToSeconds(digits)))}
      onChange={(e) => {
        const next = e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 5)
        setDigits(next)
        onChange(digitsToSeconds(next))
      }} />
  )
}
