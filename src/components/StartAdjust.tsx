import { Timer } from 'lucide-react'
import { useState } from 'react'
import { applyRecovery, minutesOf, recoveryGroups, trimToTime, type Recovery } from '../lib/adapt'
import { uid } from '../lib/format'
import { normalizeGroups } from '../lib/groups'
import { plural, t } from '../lib/i18n'
import { MAIN_GROUPS } from '../lib/labels'
import { finishedSessions, update, useData, withUndo, type Session } from '../lib/store'

const TIMES = [30, 45, 60]

/** Antes de la primera serie: «hoy voy con poco tiempo» y, una vez por semana, cómo te recuperaste. */
export default function StartAdjust({ session }: { session: Session }) {
  const data = useData()
  const [open, setOpen] = useState(false)
  const [short, setShort] = useState<number>()
  const [changed, setChanged] = useState<{ name: string; sets: number }>()
  const total = minutesOf(session.exercises)
  const times = TIMES.filter((m) => m < total - 5)
  const group = data.settings.simpleMode ? undefined : recoveryGroups(session, finishedSessions(data))[0]

  const trim = (minutes: number) => {
    withUndo(t('Entreno acortado', 'Workout shortened'), () => update((d) => {
      const s = d.sessions.find((x) => x.id === session.id)
      if (!s) return
      trimToTime(s.exercises, minutes)
      normalizeGroups(s.exercises)
    }))
    setOpen(false)
    setShort(minutes)
  }
  const answer = (g: number, value: Recovery) => {
    let result: { name: string; sets: number } | undefined
    update((d) => {
      const s = d.sessions.find((x) => x.id === session.id)
      if (s) result = applyRecovery(s, d.routines.find((r) => r.id === s.routineId), g, value, uid)
    })
    setChanged(result)
  }

  if (!times.length && group === undefined && !short && !changed) return null
  return (
    <div className="start-adjust">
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
      {changed && <span className="small muted" role="status">{t(`${changed.name}: ${plural(changed.sets, ['serie', 'series'], ['set', 'sets'])}, hoy y en tu rutina.`, `${changed.name}: ${plural(changed.sets, ['serie', 'series'], ['set', 'sets'])}, today and in your routine.`)}</span>}
      {short ? <span className="small muted" role="status">{t(`Entreno de hoy acortado a unos ${total} min. Tu rutina no cambia.`, `Today's workout shortened to about ${total} min. Your routine stays the same.`)}</span>
        : times.length > 0 && (open ? (
          <div className="start-adjust-row" role="group" aria-label={t('Tiempo que tienes', 'Time you have')}>
            {times.map((m) => <button key={m} className="chip" onClick={() => trim(m)}>{m} min</button>)}
            <button className="link-btn small muted" onClick={() => setOpen(false)}>{t('Cancelar', 'Cancel')}</button>
          </div>
        ) : <button className="chip" style={{ alignSelf: 'flex-start' }} onClick={() => setOpen(true)}><Timer size={15} aria-hidden="true" /> {t('Hoy voy con poco tiempo', 'Short on time today')}</button>)}
    </div>
  )
}
