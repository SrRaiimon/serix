import { Apple, Award, CalendarCheck, Ruler, Clock, Dumbbell, Flame, Medal, Shapes, Users, Trophy, type LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { shortDay, type Unit } from '../lib/format'
import { achievements, bodyAchievements, challengeAchievements, foodAchievements, type AchievementGroup, type AchievementState } from '../lib/achievements'
import { dayGoalOptions, goalsForDay } from '../lib/nutrition'
import { useData } from '../lib/store'
import { t } from '../lib/i18n'
import type { Measurement, Session } from '../lib/store'
import { Card } from './ui'

const ICONS: Record<AchievementGroup, LucideIcon> = {
  consistency: CalendarCheck, volume: Dumbbell, records: Trophy, strength: Medal, variety: Shapes, time: Clock, food: Apple, body: Ruler, challenges: Users,
}

export function useAchievements(sessions: Session[], measurements: Measurement[], unit: Unit) {
  const pauses = useData().settings.pauses
  return useMemo(() => achievements(sessions, measurements, unit, pauses), [sessions, measurements, unit, pauses])
}

function Badge({ a }: { a: AchievementState }) {
  const Icon = a.id.startsWith('streak') ? Flame : ICONS[a.group]
  const done = a.unlockedAt !== undefined
  return (
    <div className={`badge ${done ? 'done' : ''}`}>
      <span className="badge-icon"><Icon size={22} /></span>
      <span className="grow" style={{ minWidth: 0 }}>
        <span className="bold" style={{ display: 'block', fontSize: 15 }}>{t(...a.title)}</span>
        <span className="small muted" style={{ display: 'block' }}>{t(...a.detail)}</span>
        {done ? (
          <span className="tiny badge-date">{t('Conseguido el', 'Unlocked on')} {shortDay(a.unlockedAt!)}</span>
        ) : a.progress ? (
          <span className="badge-progress" role="meter" aria-valuemin={0} aria-valuemax={a.progress[1]} aria-valuenow={Math.min(a.progress[0], a.progress[1])}
            aria-label={`${t(...a.title)}: ${Math.min(a.progress[0], a.progress[1])} / ${a.progress[1]}`}>
            <span style={{ width: `${Math.min(100, (a.progress[0] / a.progress[1]) * 100)}%` }} />
            <em className="tiny">{Math.min(a.progress[0], a.progress[1]).toLocaleString()} / {a.progress[1].toLocaleString()}</em>
          </span>
        ) : null}
      </span>
    </div>
  )
}

/** Todos los logros: conseguidos primero (los más recientes arriba) y luego los pendientes. */
export function AchievementsList({ sessions, measurements, unit }: { sessions: Session[]; measurements: Measurement[]; unit: Unit }) {
  const training = useAchievements(sessions, measurements, unit)
  const data = useData()
  // Con muchos conseguidos, la pantalla era interminable: los 6 últimos y el resto al pedirlo.
  const [all, setAll] = useState(false)
  // Los de comida, solo para quien la apunta o tiene objetivo.
  const food = useMemo(() => {
    const goals = data.settings.nutrition
    if (!goals && !data.nutrition.entries.length) return []
    const opts = dayGoalOptions(data)
    return foodAchievements(data.nutrition.entries, (day) => goals && goalsForDay(goals, data.nutrition.entries, day, opts))
  }, [data])
  // Los de retos, solo para quien tiene amigos o retos.
  const social = data.challenges.length || data.friends.length ? challengeAchievements(data.challenges) : []
  const list = [...training, ...bodyAchievements(measurements, data.settings.firstPhotoAt), ...social, ...food]
  const done = list.filter((a) => a.unlockedAt !== undefined).sort((a, b) => b.unlockedAt! - a.unlockedAt!)
  // De cada serie (10, 25, 50 entrenamientos…) solo la siguiente: seguidas eran tarjetas casi iguales.
  const series = new Set<string>()
  const pending = list.filter((a) => {
    if (a.unlockedAt !== undefined) return false
    const key = a.id.replace(/-\d+$/, '')
    if (series.has(key)) return false
    series.add(key)
    return true
  })
  return (
    <>
      <Card>
        <div className="row" style={{ gap: 10 }}>
          <Award size={28} color="var(--accent-text)" />
          <strong style={{ fontSize: 20 }}>{done.length} / {list.length}</strong>
          <span className="muted">{t('logros conseguidos', 'achievements unlocked')}</span>
        </div>
      </Card>
      <div className="badges">{(all ? done : done.slice(0, 6)).map((a) => <Badge key={a.id} a={a} />)}</div>
      {done.length > 6 && <button className="btn secondary btn-sm" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t('Ver menos', 'Show less') : t(`Ver los ${done.length} conseguidos`, `Show all ${done.length} unlocked`)}</button>}
      {pending.length > 0 && <div className="list-header">{t('Pendientes', 'Still to go')}</div>}
      <div className="badges">{pending.map((a) => <Badge key={a.id} a={a} />)}</div>
    </>
  )
}

/** Logros conseguidos en un entrenamiento concreto (para el resumen al terminar). */
export function NewAchievements({ session, sessions, measurements, unit }: { session: Session; sessions: Session[]; measurements: Measurement[]; unit: Unit }) {
  const list = useAchievements(sessions, measurements, unit).filter((a) => a.sessionId === session.id)
  if (!list.length) return null
  return (
    <Card title={list.length === 1 ? t('¡Nuevo logro!', 'New achievement!') : t(`¡${list.length} logros nuevos!`, `${list.length} new achievements!`)} icon={Award}>
      <div className="badges">{list.map((a) => <Badge key={a.id} a={a} />)}</div>
    </Card>
  )
}
