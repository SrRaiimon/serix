import { exerciseUnit } from '../lib/weightLadder'
import { Plus, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useId, useState } from 'react'
import { ActionSheet, Sheet } from '../components/ui'
import { addsLoad, fillBodyweights } from '../lib/bodyweight'
import type { Exercise } from '../lib/catalog'
import { editable, fromKg, parseDecimal, toKg, uid } from '../lib/format'
import { t } from '../lib/i18n'
import { navigate } from '../lib/router'
import { update, useData, withUndo, type Session, type SetEntry } from '../lib/store'
import { defaultTracking, rpeValues, SET_LIMITS, trackingOf } from '../lib/tracking'
import { addedSets, editedExercises, loggedExercise } from '../lib/workout'
import { ExercisePicker } from './Exercises'

// Corregir un entrenamiento ya terminado (pesos, repeticiones, series, ejercicios, fecha y hora) o apuntar
// uno que no se registró en su momento. Se trabaja sobre una copia y se guarda todo junto (con «deshacer»).

const pad = (n: number) => String(n).padStart(2, '0')
const dateText = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }
const timeText = (ms: number) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }

/** Entrenamiento nuevo para apuntar a posteriori: ayer a las 18:00, una hora. */
export function blankPastSession(): Session {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  d.setHours(18, 0, 0, 0)
  return { id: uid(), name: t('Entrenamiento', 'Workout'), start: d.getTime(), end: d.getTime() + 3600000, notes: '', exercises: [] }
}

export function SessionEditSheet({ session, isNew = false, onClose }: { session: Session; isNew?: boolean; onClose: () => void }) {
  const { settings } = useData()
  const unit = settings.unit
  const [draft, setDraft] = useState<Session>(() => structuredClone(session))
  const [date, setDate] = useState(dateText(session.start))
  const [clock, setClock] = useState(timeText(session.start))
  const [minutes, setMinutes] = useState(String(Math.max(1, Math.round(((session.end ?? session.start) - session.start) / 60000))))
  // Hasta que escribas la duración, la de los tiempos de tus series (10 km en 52 min no duran «1 h» por defecto).
  const [minutesTouched, setMinutesTouched] = useState(!isNew)
  const [picking, setPicking] = useState(false)
  const [discarding, setDiscarding] = useState(false)
  // Campos con un valor que no se puede guardar (pasa del tope, pegado raro): cada uno avisa al montarse y al cambiar.
  const [badFields, setBadFields] = useState<ReadonlySet<string>>(new Set())
  const markBad = useCallback((id: string, bad: boolean) => setBadFields((prev) => {
    if (prev.has(id) === bad) return prev
    const next = new Set(prev)
    if (bad) next.add(id); else next.delete(id)
    return next
  }), [])
  const edit = (fn: (s: Session) => void) => setDraft((d) => { const next = structuredClone(d); fn(next); return next })
  const editSet = (ei: number, si: number, patch: Partial<SetEntry>) => edit((s) => { Object.assign(s.exercises[ei].sets[si], patch) })

  // Sin tocar el día ni la hora, la de antes con sus segundos.
  const start = date === dateText(session.start) && clock === timeText(session.start) ? session.start : new Date(`${date}T${clock || '00:00'}:00`).getTime()
  const mins = parseDecimal(minutes)
  const timedMinutes = Math.ceil(draft.exercises.reduce((n, e) => n + e.sets.reduce((v, x) => v + (x.duration ?? 0), 0), 0) / 60)
  useEffect(() => { if (!minutesTouched && timedMinutes > 0 && minutes !== String(timedMinutes)) setMinutes(String(timedMinutes)) }, [timedMinutes, minutesTouched, minutes])
  // Solo cuentan las series con datos; un ejercicio sin series se quita (salvo si guarda una molestia).
  const cleaned = editedExercises(draft.exercises, draft)
  const problem = !Number.isFinite(start) ? t('Revisa la fecha y la hora.', 'Check the date and time.')
    : start > Date.now() ? t('La fecha no puede ser futura.', 'The date cannot be in the future.')
      // 01/01/1900 se guardaba y descolocaba el historial y las gráficas.
      : start < Date.UTC(2000, 0, 1) ? t('Revisa el año de la fecha.', 'Check the year of the date.')
      : mins === null || mins < 1 || mins > 600 ? t('La duración tiene que estar entre 1 y 600 minutos.', 'Duration must be between 1 and 600 minutes.')
        : badFields.size ? t('Hay un valor de una serie que no se puede guardar (en rojo).', 'A set has a value that cannot be saved (in red).')
          : cleaned.some((e) => e.sets.length) ? undefined
            // Con series puestas pero vacías, lo que falta son sus cifras.
            : draft.exercises.some((e) => e.sets.length) ? t('Rellena al menos una serie (repeticiones, tiempo o distancia).', 'Fill in at least one set (reps, time or distance).')
              : t('Añade al menos un ejercicio con una serie.', 'Add at least one exercise with a set.')

  // Con cambios, «Cancelar», tocar fuera, Atrás y Escape preguntan antes (se perdía todo con un toque sin querer).
  const dirty = JSON.stringify(draft) !== JSON.stringify(session) || date !== dateText(session.start) || clock !== timeText(session.start)
    || minutes !== String(Math.max(1, Math.round(((session.end ?? session.start) - session.start) / 60000)))
  const dismiss = () => {
    if (!dirty) return onClose()
    setDiscarding(true)
    return 'keep' as const
  }

  const save = () => {
    if (problem) return
    const shift = start - session.start
    const next: Session = {
      ...draft, name: draft.name.trim() || t('Entrenamiento', 'Workout'), start, end: start + mins! * 60000,
      // Las horas de cada serie se mueven con el entrenamiento (para que sigan dentro de él).
      exercises: cleaned.map((e) => ({ ...e, sets: e.sets.map((x) => ({ ...x, done: true, doneAt: x.doneAt !== undefined && !isNew ? x.doneAt + shift : start })) })),
    }
    // El peso corporal, dentro del mismo cambio: puesto después, anulaba el «Deshacer».
    withUndo(isNew ? t('Entrenamiento apuntado', 'Workout logged') : t('Cambios guardados', 'Changes saved'), () => { update((d) => {
      const i = d.sessions.findIndex((s) => s.id === next.id)
      if (i >= 0) d.sessions[i] = next
      else d.sessions.push(next)
      d.sessions.sort((a, b) => a.start - b.start)
    }); fillBodyweights() })
    onClose()
    if (isNew) navigate('progress', 'session', next.id)
  }

  const addExercises = (list: Exercise[]) => edit((s) => {
    for (const x of list) {
      const tracking = defaultTracking(x)
      s.exercises.push(loggedExercise({ exerciseId: x.id, name: x.name, muscle: x.muscle, rest: settings.defaultRest, ...(tracking !== 'weight_reps' ? { tracking } : {}) }))
    }
  })

  return (
    <Sheet title={isNew ? t('Apuntar entrenamiento', 'Log a workout') : t('Editar entrenamiento', 'Edit workout')} onClose={onClose}
      onDismiss={dismiss} left={<button className="nav-btn" onClick={dismiss}>{t('Cancelar', 'Cancel')}</button>}
      footer={<>
        {problem && <span className="small muted" style={{ textAlign: 'center' }}>{problem}</span>}
        <button className="btn primary block" disabled={!!problem} onClick={save}>{t('Guardar', 'Save')}</button>
      </>}>
      <div className="list">
        <label className="list-row">
          <span className="grow">{t('Nombre', 'Name')}</span>
          <input className="sess-field" value={draft.name} maxLength={80} onChange={(e) => { const v = e.target.value; edit((s) => { s.name = v }) }} aria-label={t('Nombre', 'Name')} />
        </label>
        <label className="list-row">
          <span className="grow">{t('Día', 'Day')}</span>
          <input className="sess-field" type="date" value={date} max={dateText(Date.now())} onChange={(e) => setDate(e.target.value)} aria-label={t('Día', 'Day')} />
        </label>
        <label className="list-row">
          <span className="grow">{t('Hora de empezar', 'Start time')}</span>
          <input className="sess-field" type="time" value={clock} onChange={(e) => setClock(e.target.value)} aria-label={t('Hora de empezar', 'Start time')} />
        </label>
        <label className="list-row">
          <span className="grow">{t('Duración', 'Duration')}</span>
          <input className="sess-field" inputMode="numeric" value={minutes} onChange={(e) => { setMinutesTouched(true); setMinutes(e.target.value.replace(/\D/g, '')) }} aria-label={t('Duración en minutos', 'Duration in minutes')} />
          <span className="muted">min</span>
        </label>
      </div>

      {draft.exercises.map((e, ei) => {
        const tracking = trackingOf(e)
        const own = exerciseUnit(e.exerciseId, unit)
        return (
          <section key={e.id} className="card edit-exercise">
            <div className="row">
              <span className="bold grow">{e.name}</span>
              <button className="icon-btn" onClick={() => edit((s) => { s.exercises.splice(ei, 1); if (s.partner) s.partner.exercises = s.partner.exercises.filter((x) => x.key !== e.id) })} aria-label={t(`Quitar ${e.name}`, `Remove ${e.name}`)}><Trash2 size={17} /></button>
            </div>
            <div className={`edit-set-grid edit-set-head`}>
              <span>{t('SERIE', 'SET')}</span>
              {/* Como en el entreno en curso: ayuda, lastre o peso de cada mancuerna. */}
              {tracking === 'weight_reps' && <><span>{e.assisted ? t('AYUDA', 'ASSIST') : addsLoad(e) ? t('EXTRA', `+${own.toUpperCase()}`) : e.perHand ? `${own.toUpperCase()} ${t('C/U', 'EACH')}` : own.toUpperCase()}</span><span>REPS</span></>}
              {tracking === 'time' && <><span>{t('SEG', 'SEC')}</span><span /></>}
              {tracking === 'distance_time' && <><span>KM</span><span>MIN</span></>}
              <span />
            </div>
            {e.sets.map((x, si) => (
              <div key={x.id} className="edit-set-grid">
                {/* Tocar el número marca o desmarca la serie como calentamiento («C» = calentamiento, «W» = warm-up). */}
                <button className="edit-set-num muted" onClick={() => editSet(ei, si, { warmup: x.warmup ? undefined : true })} aria-pressed={!!x.warmup} aria-label={x.warmup ? t('Serie de calentamiento: quitar la marca', 'Warm-up set: remove the mark') : t('Marcar como calentamiento', 'Mark as warm-up')}>{x.warmup ? t('C', 'W') : e.sets.slice(0, si + 1).filter((y) => !y.warmup && y.side !== 'R').length || 1}{x.side === 'L' ? t('·I', '·L') : x.side === 'R' ? t('·D', '·R') : ''}</button>
                {tracking === 'weight_reps' && <>
                  <NumField onBad={markBad} label={t('Peso', 'Weight')} max={fromKg(SET_LIMITS.kg, own)} value={x.weight ? fromKg(x.weight, own) : 0} onChange={(v) => editSet(ei, si, { weight: toKg(v, own) })} />
                  <NumField onBad={markBad} label={t('Repeticiones', 'Reps')} integer max={SET_LIMITS.reps} value={x.reps} onChange={(v) => editSet(ei, si, { reps: Math.round(v) })} />
                </>}
                {tracking === 'time' && <>
                  <NumField onBad={markBad} label={t('Segundos', 'Seconds')} integer max={4 * 3600} value={x.duration ?? 0} onChange={(v) => editSet(ei, si, { duration: Math.round(v) })} />
                  <span />
                </>}
                {tracking === 'distance_time' && <>
                  <NumField onBad={markBad} label={t('Kilómetros', 'Kilometres')} max={SET_LIMITS.km} value={x.distance ?? 0} onChange={(v) => editSet(ei, si, { distance: v })} />
                  <NumField onBad={markBad} label={t('Minutos', 'Minutes')} max={600} value={(x.duration ?? 0) / 60} onChange={(v) => editSet(ei, si, { duration: Math.round(v * 60) })} />
                </>}
                <button className="icon-btn" onClick={() => edit((s) => { s.exercises[ei].sets.splice(si, 1) })} aria-label={t('Quitar serie', 'Remove set')}><X size={16} /></button>
                {tracking === 'weight_reps' && !x.warmup && x.done && (
                  <label className="edit-set-rpe small muted">
                    {t('Esfuerzo', 'Effort')}
                    <select className="select" value={x.rpe ?? ''} onChange={(ev) => editSet(ei, si, { rpe: ev.target.value ? Number(ev.target.value) : undefined })} aria-label={t('Esfuerzo (RPE) de esta serie', 'Effort (RPE) of this set')}>
                      <option value="">—</option>
                      {rpeValues.map((v) => <option key={v} value={v}>RPE {String(v).replace('.', t(',', '.'))}</option>)}
                    </select>
                  </label>
                )}
              </div>
            ))}
            <button className="nav-btn" style={{ alignSelf: 'flex-start' }} onClick={() => edit((s) => {
              s.exercises[ei].sets.push(...addedSets(s.exercises[ei].sets, s.exercises[ei].unilateral))
            })}><Plus size={17} /> {t('Añadir serie', 'Add set')}</button>
          </section>
        )
      })}
      <button className="btn secondary" onClick={() => setPicking(true)}><Plus size={18} /> {t('Añadir ejercicio', 'Add exercise')}</button>
      {/* Encima de esta hoja, no en su lugar: al volver, lo escrito sin guardar (en rojo) seguía perdido. */}
      {picking && <ExercisePicker title={t('Añadir ejercicios', 'Add exercises')} onClose={() => setPicking(false)} onDone={(list) => { addExercises(list); setPicking(false) }} />}
      {discarding && <ActionSheet title={t('¿Descartar los cambios?', 'Discard the changes?')} onClose={() => setDiscarding(false)}
        cancelLabel={t('Seguir editando', 'Keep editing')}
        // La pregunta se desmonta primero: si no, el foco no puede volver al botón de debajo.
        options={[{ label: t('Descartar', 'Discard'), destructive: true, onSelect: () => setTimeout(onClose) }]} />}
    </Sheet>
  )
}

/** Número editable que respeta lo que se escribe (comas, campo vacío) y avisa solo con valores válidos. */
function NumField({ label, value, integer, max, onChange, onBad }: { label: string; value: number; integer?: boolean; max: number; onChange: (v: number) => void; onBad: (id: string, bad: boolean) => void }) {
  const id = useId()
  const [text, setText] = useState(value ? editable(Math.round(value * 100) / 100) : '')
  // Lo pegado se lee hasta el primer signo que no es un número («12.5» repeticiones son 12, no 125), y lo
  // que pasa del tope (1e9 kg, 99999999 s) se marca y no se guarda.
  const n = text === '' ? 0 : parseDecimal(text)
  const bad = n === null || n < 0 || n > max
  // «Guardar» se desactiva mientras haya uno en rojo (antes guardaba el valor anterior sin avisar).
  useEffect(() => { onBad(id, bad); return () => onBad(id, false) }, [id, bad, onBad])
  return (
    <input className={`set-input ${bad ? 'invalid' : ''}`} inputMode={integer ? 'numeric' : 'decimal'} placeholder="0" aria-label={label} aria-invalid={bad || undefined} value={text}
      onChange={(e) => {
        const v = integer ? (e.target.value.match(/^\s*(\d+)/)?.[1] ?? '') : e.target.value
        setText(v)
        const n = v === '' ? 0 : parseDecimal(v)
        if (n !== null && n >= 0 && n <= max) onChange(n)
      }} />
  )
}

