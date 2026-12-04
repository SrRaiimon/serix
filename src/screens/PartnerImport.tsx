import { Link2Off, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Card, Empty, NavBar, useCatalog } from '../components/ui'
import { fillBodyweights } from '../lib/bodyweight'
import { MAX_CUSTOM_EXERCISES } from '../lib/customExercises'
import { day, weight } from '../lib/format'
import { t } from '../lib/i18n'
import { decodeWorkout, setCount, workoutSession, type SharedWorkout } from '../lib/partnerShare'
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
  // Tu propio enlace: esas series son de tu pareja; guardarlas las haría pasar por tuyas.
  const own = !!workout && data.sessions.some((s) => s.id === workout.id.slice('pair-'.length))
  const existing = workout && data.sessions.find((s) => s.id === workout.id)
  const longer = !!existing && !!workout && setCount(workout) > setCount(existing)
  const saved = own || (!!existing && !longer)
  const save = () => {
    if (!workout || saved) return
    update((d) => {
      for (const { custom } of workout.exercises) if (custom && d.customExercises.length < MAX_CUSTOM_EXERCISES && !d.customExercises.some((c) => c.id === custom.id)) d.customExercises.push(custom)
      d.sessions = d.sessions.filter((s) => s.id !== workout.id)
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
            {own && <p className="small muted">{t('Este entreno es el tuyo y ya está en tu historial. El enlace es para quien entrenó contigo.', 'This workout is yours and already in your history. The link is for whoever trained with you.')}</p>}
            <button className="btn primary" disabled={saved} onClick={save}>{own ? t('Son las series de tu pareja', 'These are your partner’s sets') : saved ? t('Ya está en tu historial', 'Already in your history') : longer ? t('Actualizar en mi historial', 'Update in my history') : t('Guardar en mi historial', 'Save to my history')}</button>
          </>
        )}
      </div>
    </>
  )
}
