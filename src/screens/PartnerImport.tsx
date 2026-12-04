import { Link2Off, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Card, Empty, NavBar, useCatalog } from '../components/ui'
import { fillBodyweights } from '../lib/bodyweight'
import { day, weight } from '../lib/format'
import { t } from '../lib/i18n'
import { decodeWorkout, workoutSession, type SharedWorkout } from '../lib/partnerShare'
import { isIOS, isStandalone } from '../lib/pwa'
import { navigate } from '../lib/router'
import { update, useData } from '../lib/store'

/** Abre el enlace de un entreno en pareja y deja guardarlo en tu historial. */
export function PartnerImportScreen({ code }: { code: string }) {
  const catalog = useCatalog()
  const data = useData()
  const [workout, setWorkout] = useState<SharedWorkout>()
  const [error, setError] = useState<string>()
  useEffect(() => {
    decodeWorkout(code).then(setWorkout).catch((e: unknown) => setError(e instanceof Error ? e.message : t('Enlace no válido.', 'Invalid link.')))
  }, [code])
  const unit = data.settings.unit
  const saved = !!workout && data.sessions.some((s) => s.id === workout.id)
  const save = () => {
    if (!workout || saved) return
    update((d) => {
      d.sessions.push(workoutSession(workout, (id) => catalog.get(id)?.muscle))
      d.sessions.sort((a, b) => a.start - b.start)
      d.settings.onboarded = true
    })
    fillBodyweights()
    navigate('progress', 'session', workout.id)
  }
  return (
    <>
      <NavBar title={t('Entreno en pareja', 'Partner workout')} left={<button className="nav-btn" onClick={() => navigate('home')}>{t('Cancelar', 'Cancel')}</button>} />
      <div className="screen with-nav">
        {error && <Empty icon={Link2Off} title={t('No se pudo abrir el enlace', 'Could not open the link')} message={error} />}
        {workout && (
          <>
            <Card title={workout.name} icon={Users}>
              <span className="small muted">{day(workout.start)}{workout.from ? ` · ${t(`con ${workout.from}`, `with ${workout.from}`)}` : ''}</span>
              {workout.exercises.map((e, i) => (
                <span key={i} className="small">{catalog.get(e.exerciseId)?.name ?? e.name}: {e.sets.map((s) => (s.weight ? `${weight(s.weight, unit)} × ${s.reps}` : `${s.reps} reps`)).join(', ')}</span>
              ))}
            </Card>
            {isIOS() && !isStandalone() && <p className="small muted">{t('En iPhone, Safari y la app instalada no comparten datos: lo que guardes aquí no aparecerá en la app.', 'On iPhone, Safari and the installed app do not share data: what you save here will not show up in the app.')}</p>}
            <button className="btn primary" disabled={saved} onClick={save}>{saved ? t('Ya está en tu historial', 'Already in your history') : t('Guardar en mi historial', 'Save to my history')}</button>
          </>
        )}
      </div>
    </>
  )
}
