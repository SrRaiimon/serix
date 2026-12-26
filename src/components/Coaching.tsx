import { Gauge, HeartPulse } from 'lucide-react'
import { useState } from 'react'
import { loadSuggestion, PAIN_WARN, targetRpe } from '../lib/autoreg'
import { day, weight } from '../lib/format'
import { t } from '../lib/i18n'
import { loadOf, unitFor } from '../lib/weightLadder'
import { finishedSessions, getData, rpeOn, type SessionExercise, type Settings } from '../lib/store'
import { Chip, Sheet, Status } from './ui'

// Consejos durante el entrenamiento (ver lib/autoreg.ts): ajustar el peso según el RPE y avisar si un
// ejercicio molestó la última vez. Siempre son propuestas: nada cambia sin tocar «Aplicar».

/** Propuesta de peso para las series que faltan según el RPE de la última. */
// Con coma en español y con punto en inglés, como la etiqueta del selector.
const rpeText = (v: number) => (Number.isInteger(v) ? String(v) : String(v).replace('.', t(',', '.')))

export function EffortSuggestion({ exercise, settings, at, onApply }: {
  exercise: SessionExercise
  settings: Settings
  at: number
  onApply: (setIds: string[], kg: number) => void
}) {
  const [dismissed, setDismissed] = useState<string>()
  if (!rpeOn(settings)) return null
  const unit = unitFor(settings.exerciseModes, exercise.exerciseId, settings.unit)
  const s = loadSuggestion(exercise, targetRpe(settings.block, at, settings.level === 'beginner'), loadOf(exercise, unit, settings.barKg, finishedSessions(getData())))
  if (!s || dismissed === s.setId) return null
  const down = s.to < s.from
  const n = s.apply.length
  return (
    <div className={`coach-box ${down ? 'down' : 'up'}`}>
      <Status as="span" className="small row" style={{ gap: 6, alignItems: 'flex-start' }}>
        <Gauge size={16} style={{ flexShrink: 0 }} />
        <span>
          {down
            ? n === 1
              ? t(`Esa serie fue RPE ${rpeText(s.rpe)} y tocaba ~${s.target}: baja a ${weight(s.to, unit)} la que queda para mantener la técnica.`,
                `That set was RPE ${rpeText(s.rpe)} and ~${s.target} was planned: drop to ${weight(s.to, unit)} for the remaining set to keep good form.`)
              : t(`Esa serie fue RPE ${rpeText(s.rpe)} y tocaba ~${s.target}: baja a ${weight(s.to, unit)} las ${n} que quedan para mantener la técnica.`,
                `That set was RPE ${rpeText(s.rpe)} and ~${s.target} was planned: drop to ${weight(s.to, unit)} for the ${n} remaining sets to keep good form.`)
            : t(`Esa serie fue RPE ${rpeText(s.rpe)} y tocaba ~${s.target}: te sobra fuerza, puedes subir a ${weight(s.to, unit)}.`,
              `That set was RPE ${rpeText(s.rpe)} and ~${s.target} was planned: you had reps to spare, so you can go up to ${weight(s.to, unit)}.`)}
        </span>
      </Status>
      <div className="row" style={{ gap: 8 }}>
        <button className="btn small secondary" onClick={() => { onApply(s.apply, s.to); setDismissed(s.setId) }}>{t('Aplicar', 'Apply')}</button>
        <button className="btn small plain" onClick={() => setDismissed(s.setId)}>{t('Seguir igual', 'Keep it')}</button>
      </div>
    </div>
  )
}

/** Aviso: este ejercicio molestó la última vez. */
export function PainWarning({ last, onLighter, onAlternatives, assisted }: {
  assisted?: boolean
  last: { pain: number; date: number; note?: string }
  onLighter: () => void
  onAlternatives: () => void
}) {
  const [hidden, setHidden] = useState(false)
  if (hidden || last.pain < PAIN_WARN) return null
  return (
    <div className="coach-box pain">
      <Status as="span" className="small row" style={{ gap: 6, alignItems: 'flex-start' }}>
        <HeartPulse size={16} style={{ flexShrink: 0 }} />
        <span>
          {last.pain >= 7
            // Dolor fuerte: no es «prueba con menos peso», es no forzarlo y que lo mire un profesional.
            ? t(`La última vez (${day(last.date).toLowerCase()}) te dolió mucho: ${last.pain}/10${last.note ? `, ${last.note}` : ''}. Hoy no lo fuerces: baja bastante el peso o cámbialo por otro, y consúltalo con un profesional si el dolor sigue o es fuerte.`,
              `Last time (${day(last.date)}) it hurt a lot: ${last.pain}/10${last.note ? `, ${last.note}` : ''}. Do not push it today: go much lighter or swap it, and see a professional if the pain persists or is severe.`)
            : t(`La última vez (${day(last.date).toLowerCase()}) te molestó: ${last.pain}/10${last.note ? `, ${last.note}` : ''}. Prueba con menos peso o una alternativa, y si el dolor sigue, consúltalo con un profesional.`,
            `Last time (${day(last.date)}) it hurt: ${last.pain}/10${last.note ? `, ${last.note}` : ''}. Try less weight or an alternative, and if the pain persists, see a professional.`)}
        </span>
      </Status>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button className="btn small secondary" onClick={() => { onLighter(); setHidden(true) }}>{assisted ? t('Aumentar ayuda un 10 %', 'Increase assistance by 10%') : t('Bajar un 10 %', 'Go 10% lighter')}</button>
        <button className="btn small plain" onClick={onAlternatives}>{t('Ver alternativas', 'Alternatives')}</button>
        <button className="btn small plain" onClick={() => setHidden(true)}>{t('Hoy va bien', 'Feels fine today')}</button>
      </div>
    </div>
  )
}

/** Apuntar una molestia del ejercicio (1-10 y dónde). */
export function PainSheet({ exercise, onSave, onClose }: {
  exercise: SessionExercise
  onSave: (pain: number | undefined, note: string) => void
  onClose: () => void
}) {
  const [pain, setPain] = useState<number | undefined>(exercise.pain)
  const [note, setNote] = useState(exercise.painNote ?? '')
  return (
    <Sheet title={t('Molestia', 'Discomfort')} onClose={onClose}
      left={<button className="nav-btn" onClick={onClose}>{t('Cancelar', 'Cancel')}</button>}
      right={<button className="nav-btn bold" onClick={() => { onSave(pain, note.trim()); onClose() }}>{t('Guardar', 'Save')}</button>}>
      <p className="muted" style={{ margin: 0 }}>
        {t(`¿Te ha molestado ${exercise.name}? La próxima vez te lo recordaremos para que bajes el peso o lo cambies.`, `Did ${exercise.name} hurt? Next time we will remind you to go lighter or swap it.`)}
      </p>
      <div className="list-header" style={{ margin: 0 }}>{t('Cuánto (1 = apenas, 10 = mucho)', 'How much (1 = barely, 10 = a lot)')}</div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((v) => (
          <Chip key={v} label={String(v)} active={pain === v} onClick={() => setPain(pain === v ? undefined : v)} />
        ))}
      </div>
      <label className="list-row card-row">
        <span>{t('Dónde', 'Where')}</span>
        <input className="field grow" style={{ textAlign: 'right' }} maxLength={100} placeholder={t('p. ej. hombro derecho', 'e.g. right shoulder')} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      {exercise.pain !== undefined && <button className="btn plain" onClick={() => { onSave(undefined, ''); onClose() }}>{t('Quitar la molestia', 'Remove the entry')}</button>}
      <p className="small muted" style={{ margin: 0 }}>{t('Serix no da consejo médico: un dolor fuerte, que no se pasa o que va a más necesita que lo vea un profesional.', 'Serix does not give medical advice: sharp, lasting or worsening pain should be checked by a professional.')}</p>
    </Sheet>
  )
}
