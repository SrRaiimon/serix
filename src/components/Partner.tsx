import { Share2, UserPlus, Users, X } from 'lucide-react'
import { encodeWorkout } from '../lib/partnerShare'
import { useState } from 'react'
import { editable, parseDecimal, toKg, fromKg, weight, type Unit } from '../lib/format'
import { t } from '../lib/i18n'
import { addPartnerSet, partnerLast, partnerNames, partnerSets, removePartnerSet, type PartnerSet } from '../lib/partner'
import { finishedSessions, getData, nameKey, withUndo, type Session, type SessionExercise } from '../lib/store'
import { repsWord, trackingOf } from '../lib/tracking'
import { editSession } from '../lib/workout'
import { Card, Chip, Sheet, Status } from './ui'

const setText = (s: PartnerSet, unit: Unit) => (s.weight ? `${weight(s.weight, unit)} × ${s.reps}` : `${s.reps} ${repsWord()}`)

/** Botón de la cabecera del entreno: añadir, cambiar o quitar a la pareja. */
export function PartnerButton({ session }: { session: Session }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const partner = session.partner
  const save = (value: string) => {
    const clean = value.trim().slice(0, 40)
    if (!clean) return
    editSession(session.id, (s) => { s.partner = { name: clean, exercises: s.partner?.exercises ?? [] } })
    setOpen(false)
  }
  const remove = () => {
    withUndo(t('Pareja quitada', 'Partner removed'), () => editSession(session.id, (s) => { delete s.partner }))
    setOpen(false)
  }
  const logged = partner?.exercises.reduce((n, e) => n + e.sets.length, 0) ?? 0
  const names = open ? partnerNames(finishedSessions(getData())) : []
  return (
    <>
      <button className="btn small secondary partner-button" onClick={() => { setName(partner?.name ?? ''); setOpen(true) }}>
        {partner ? <Users size={15} /> : <UserPlus size={15} />} {partner ? t(`Con ${partner.name}`, `With ${partner.name}`) : t('Entrenar en pareja', 'Train with a partner')}
      </button>
      {open && (
        <Sheet title={t('Entrenar en pareja', 'Train with a partner')} onClose={() => setOpen(false)}
          left={<button className="nav-btn" onClick={() => setOpen(false)}>{t('Cancelar', 'Cancel')}</button>}
          right={<button className="nav-btn bold" disabled={!name.trim()} onClick={() => save(name)}>{t('Guardar', 'Save')}</button>}>
          <input className="field" placeholder={t('Nombre de la otra persona', 'The other person’s name')} aria-label={t('Nombre de la otra persona', 'The other person’s name')} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
          {names.length > 0 && <div className="chip-row wrap">{names.map((n) => <Chip key={n} label={n} active={name === n} onClick={() => setName(n)} />)}</div>}
          <p className="small muted" style={{ margin: 0 }}>{t('Os turnáis con este móvil: sus series se apuntan debajo de cada ejercicio, aparte de las tuyas. No cuentan en tus récords ni en tus retos, se guardan en este móvil (y en tus copias) y al terminar puedes enviárselas.',
            'You take turns on this phone: their sets are logged under each exercise, separate from yours. They do not count in your records or challenges, they are stored on this phone (and in your backups), and you can send them when you finish.')}</p>
          {partner && logged > 0 && name.trim() && nameKey(name) !== nameKey(partner.name) && <Status as="p" className="small" style={{ margin: 0, color: 'var(--orange-text)' }}>{t(`Lo ya apuntado de ${partner.name} pasará a este nombre. Si es otra persona, quita antes a ${partner.name}.`, `What is logged for ${partner.name} will move to this name. If it is someone else, remove ${partner.name} first.`)}</Status>}
          {partner && <button className="btn secondary danger" onClick={remove}>{partner.exercises.length ? t('Quitar y borrar sus series', 'Remove and delete their sets') : t('Quitar', 'Remove')}</button>}
        </Sheet>
      )}
    </>
  )
}

/** Las series de la pareja en un ejercicio: lo que lleva y una fila para anotar la siguiente. */
export function PartnerBlock({ session, exercise, unit }: { session: Session; exercise: SessionExercise; unit: Unit }) {
  const partner = session.partner
  const sets = partnerSets(session, exercise.id)
  // Propone la serie que le toca según la última vez; si es nuevo, repite la anterior de hoy.
  const last = partner ? partnerLast(finishedSessions(getData()), partner.name, exercise.exerciseId, session.start) : []
  const guess = last[sets.length] ?? sets.at(-1) ?? last.at(-1)
  const shown = (v?: number) => (v ? editable(Math.round(fromKg(v, unit) * 100) / 100) : '')
  const [typed, setTyped] = useState<{ weight?: string; reps?: string }>({})
  if (!partner || trackingOf(exercise) !== 'weight_reps') return null
  const weightText = typed.weight ?? shown(guess?.weight)
  const repsText = typed.reps ?? (guess?.reps ? String(guess.reps) : '')
  const kg = weightText.trim() ? parseDecimal(weightText) : 0
  const reps = Number(repsText)
  const valid = kg !== null && kg >= 0 && toKg(kg, unit) <= 1000 && Number.isInteger(reps) && reps > 0 && reps <= 1000
  const add = () => {
    if (!valid) return
    // Si no se ha tocado el peso, se guarda el de antes tal cual (en libras, ir y volver cambiaba los decimales).
    const value = typed.weight === undefined && guess ? guess.weight : toKg(kg, unit)
    editSession(session.id, (s) => addPartnerSet(s, exercise, { weight: value, reps }))
    setTyped({})
  }
  return (
    <div className="partner-block" role="group" aria-label={t(`Series de ${partner.name} en ${exercise.name}`, `${partner.name}’s sets on ${exercise.name}`)}>
      <span className="small bold row" style={{ gap: 6 }}><Users size={14} aria-hidden="true" /> {partner.name}</span>
      {last.length > 0 && <span className="tiny muted">{t('Última vez', 'Last time')}: {last.map((s) => setText(s, unit)).join(' · ')}</span>}
      {sets.length > 0 && (
        <div className="chip-row wrap">
          {sets.map((s, i) => (
            <button key={i} className="partner-set" onClick={() => withUndo(t('Serie quitada', 'Set removed'), () => editSession(session.id, (x) => removePartnerSet(x, exercise.id, i)))}
              aria-label={t(`Quitar la serie ${setText(s, unit)}`, `Remove set ${setText(s, unit)}`)}>
              {setText(s, unit)} <X size={13} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
      <div className="partner-entry">
        <input className="field" inputMode="decimal" aria-label={t(`Peso de ${partner.name} (${unit})`, `${partner.name}’s weight (${unit})`)} placeholder={unit} value={weightText} onChange={(e) => setTyped({ ...typed, weight: e.target.value })} />
        <span className="tiny muted">×</span>
        <input className="field" inputMode="numeric" aria-label={t(`Repeticiones de ${partner.name}`, `${partner.name}’s reps`)} placeholder="reps" value={repsText} onChange={(e) => setTyped({ ...typed, reps: e.target.value.replace(/\D/g, '') })} />
        <button className="btn small secondary" disabled={!valid} onClick={add}>{t('Anotar', 'Log')}</button>
      </div>
    </div>
  )
}

const partnerLines = (session: Session, unit: Unit) =>
  (session.partner?.exercises ?? []).map((e) => `${e.name}: ${e.sets.map((s) => setText(s, unit)).join(', ')}`)

/** El enlace deja guardarlas en su Serix; el texto, leerlas sin la app. */
export async function sendPartner(session: Session, unit: Unit, onCopied: () => void) {
  const link = `${location.origin}${location.pathname}#/together/${await encodeWorkout(session, getData().settings.name.trim(), getData().customExercises)}`
  const text = `${session.name}\n${partnerLines(session, unit).join('\n')}\n${t('Guárdalo en tu Serix:', 'Save it in your Serix:')} ${link}`
  try {
    if (navigator.share) await navigator.share({ text })
    else { await navigator.clipboard.writeText(text); onCopied() }
  } catch { /* cancelado */ }
}

/** Al terminar y en el historial: lo que hizo la pareja, para enviárselo. */
export function PartnerSummary({ session, unit, onCopied }: { session: Session; unit: Unit; onCopied: () => void }) {
  const partner = session.partner
  if (!partner?.exercises.length) return null
  const lines = partnerLines(session, unit)
  const send = () => sendPartner(session, unit, onCopied)
  return (
    <Card title={t(`Pareja: ${partner.name}`, `Partner: ${partner.name}`)} icon={Users}>
      {partner.exercises.map((e, i) => <span key={e.key} className="small">{lines[i]}</span>)}
      <button className="btn secondary btn-sm" onClick={() => void send()}><Share2 size={16} /> {t('Enviarle sus series', 'Send them their sets')}</button>
    </Card>
  )
}
