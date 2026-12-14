import { Timer } from 'lucide-react'
import { useRef, useState } from 'react'

import { plannedGroupSets, programRoutines } from '../lib/coach'
import { groupRange } from '../lib/volume'
import { announce, useCatalog } from './ui'
import { applyRecovery, minutesOf, recoveryGroup, trimToTime, type Recovery } from '../lib/adapt'
import { uid } from '../lib/format'
import { normalizeGroups } from '../lib/groups'
import { plural, t } from '../lib/i18n'
import { MAIN_GROUPS } from '../lib/labels'
import { finishedSessions, update, useData, withUndo, type Session } from '../lib/store'

const TIMES = [30, 45, 60]

/** Antes de la primera serie: «hoy voy con poco tiempo» y, una vez por semana, cómo te recuperaste. */
export default function StartAdjust({ session }: { session: Session }) {
  const data = useData()
  const catalogRoutines = programRoutines(data)
  const catalog = useCatalog()
  const [open, setOpen] = useState(false)
  const [changed, setChanged] = useState<{ text: string }>()
  const root = useRef<HTMLDivElement>(null)
  // El botón pulsado desaparece: el foco se queda aquí y el resultado se anuncia.
  const keep = (text?: string) => {
    root.current?.focus({ preventScroll: true })
    if (text) announce(text)
  }
  const total = minutesOf(session.exercises)
  const times = TIMES.filter((m) => m < total - 5)
  const history = finishedSessions(data)
  const group = data.settings.simpleMode ? undefined : recoveryGroup(session, history)

  const trim = (minutes: number) => {
    let text = ''
    withUndo(t('Entreno acortado', 'Workout shortened'), () => update((d) => {
      const s = d.sessions.find((x) => x.id === session.id)
      if (!s) return
      s.shortened = trimToTime(s.exercises, minutes)
      normalizeGroups(s.exercises)
      text = shortText(s)
    }))
    setOpen(false)
    keep(text)
  }
  const answer = (g: number, value: Recovery) => {
    const [min, max] = groupRange(data.settings.goal, data.settings.level, g)
    const planned = plannedGroupSets(catalogRoutines, data.settings.weeklyGoal, catalog)[g]
    const limits = {
      perExercise: data.settings.level === 'beginner' ? 4 : 5,
      full: planned >= max,
      low: planned > 0 && planned - 1 < min,
    }
    let result: { name: string; sets: number } | undefined
    withUndo(t('Respuesta apuntada', 'Answer saved'), () => update((d) => {
      const s = d.sessions.find((x) => x.id === session.id)
      if (s) result = applyRecovery(s, d.routines.find((r) => r.id === s.routineId), g, value, uid, limits, history)
    }))
    const text = result ? t(`${result.name}: hoy ${plural(result.sets, ['serie', 'series'], ['set', 'sets'])}; al terminar se guarda en tu rutina.`, `${result.name}: ${plural(result.sets, ['serie', 'series'], ['set', 'sets'])} today; saved to your routine when you finish.`)
      : value === 'easy' ? t('Se queda como está: ya vas en el límite o aún faltan repeticiones.', 'Nothing changes: you are at the limit or still missing reps.') : value === 'hard' && limits.low ? t('Se queda como está: ya vas con las series mínimas. Si te cuesta, baja un poco el peso.', 'Nothing changes: you are already at the minimum sets. If it is hard, go a little lighter.')
      : t('Apuntado: se queda como está.', 'Noted: nothing changes.')
    setChanged({ text })
    keep(text)
  }

  return (
    <div className="start-adjust" ref={root} tabIndex={-1}>
      {group !== undefined && (
        <div className="readiness" role="group" aria-label={t('Recuperación', 'Recovery')}>
          <span className="small bold">{t(`${t(...MAIN_GROUPS[group][0])}: ¿cómo te recuperaste de la última vez?`, `${t(...MAIN_GROUPS[group][0])}: how did you recover from last time?`)}</span>
          <div className="start-adjust-row">
            <button className="chip" onClick={() => answer(group, 'easy')}>{t('De sobra', 'Easily')}</button>
            <button className="chip" onClick={() => answer(group, 'ok')}>{t('Bien', 'Fine')}</button>
            <button className="chip" onClick={() => answer(group, 'hard')}>{t('Me costó', 'Struggled')}</button>
          </div>
        </div>
      )}
      {/* Solo mientras la respuesta siga apuntada: al deshacer, el texto se va con ella. */}
      {changed && session.recovery && !session.shortened && <span className="small muted">{changed.text}</span>}
      {session.shortened ? <span className="small muted">{shortText(session)}</span>
        : times.length > 0 && (open ? (
          <div className="start-adjust-row" role="group" aria-label={t('Tiempo que tienes', 'Time you have')}>
            {times.map((m) => <button key={m} className="chip" onClick={() => trim(m)}>{m} min</button>)}
            <button className="link-btn small muted" onClick={() => { setOpen(false); keep() }}>{t('Cancelar', 'Cancel')}</button>
          </div>
        ) : <button className="chip" style={{ alignSelf: 'flex-start' }} onClick={() => { setOpen(true); keep() }}><Timer size={15} aria-hidden="true" /> {t('Hoy voy con poco tiempo', 'Short on time today')}</button>)}
    </div>
  )
}

function shortText(s: Session): string {
  // Con el cambio de series por la recuperación, esa serie sí se guarda en la rutina al terminar: no se dice que no cambia.
  const base = s.recoveryPlan
    ? t(`Entreno de hoy acortado a unos ${minutesOf(s.exercises)} min. Solo el cambio de series por tu recuperación se guarda en la rutina.`, `Today's workout shortened to about ${minutesOf(s.exercises)} min. Only the set change for your recovery is saved to the routine.`)
    : t(`Entreno de hoy acortado a unos ${minutesOf(s.exercises)} min. Tu rutina no cambia.`, `Today's workout shortened to about ${minutesOf(s.exercises)} min. Your routine stays the same.`)
  const rests = s.exercises.some((e) => e.fullRest !== undefined) ? ` ${t('Hoy, con descansos más cortos.', 'Shorter rests today.')}` : ''
  return s.shortened?.length ? `${base}${rests} ${t(`Hoy fuera: ${s.shortened.join(', ')}.`, `Left out today: ${s.shortened.join(', ')}.`)}` : base + rests
}
