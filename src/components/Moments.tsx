import { Award, CalendarCheck, Scale, Share2, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { markSeen, moments, pendingMoment, type Moment } from '../lib/celebrations'
import { tons, weight } from '../lib/format'
import { plural, t } from '../lib/i18n'
import { shareImage, challengeCardSVG, svgToPng } from '../lib/shareCard'
import { useData } from '../lib/store'
import { challengeTitle, challengeValue, useExerciseName } from '../screens/FriendsChallenges'
import { Confetti } from './Confetti'

/** En Inicio, un momento cada vez; al pulsar «Genial» no vuelve a salir. */
export default function Moments() {
  const data = useData()
  const [seen, setSeen] = useState(0)
  // `seen` en las dependencias: al cerrar uno, se mira cuál es el siguiente.
  const moment = useMemo(() => pendingMoment(moments(data)), [data, seen])
  if (!moment) return null
  return <MomentCard key={moment.id} moment={moment} onClose={() => { markSeen(moment.id); setSeen((n) => n + 1) }} />
}

function MomentCard({ moment, onClose }: { moment: Moment; onClose: () => void }) {
  const unit = useData().settings.unit
  const exercise = useExerciseName()
  const title = moment.kind === 'achievement' ? t('¡Nuevo logro!', 'New achievement!')
    : moment.kind === 'weight' ? t('Meta de peso alcanzada', 'Weight goal reached')
    : moment.kind === 'challenge' ? t('¡Reto ganado!', 'Challenge won!')
    : t(`Bloque ${moment.cycle} terminado`, `Block ${moment.cycle} done`)
  const Icon = moment.kind === 'weight' ? Scale : moment.kind === 'block' ? CalendarCheck : moment.kind === 'challenge' ? Trophy : Award
  const share = async (m: Extract<Moment, { kind: 'challenge' }>) => {
    const name = challengeTitle(m.challenge, unit, exercise)
    const blob = await svgToPng(challengeCardSVG({ title: name, value: challengeValue(m.challenge, m.value, unit), rivals: m.of - 1, team: !!m.challenge.team, date: m.challenge.end - 1 }))
    await shareImage(new File([blob], 'serix-reto.png', { type: 'image/png' }), name)
  }
  return (
    <section className="card moment" aria-label={title}>
      {/* El peso es un tema delicado: se dice sin confeti. */}
      {moment.kind !== 'weight' && <Confetti />}
      <span className={moment.kind === 'weight' ? 'moment-icon' : 'moment-icon gold'}><Icon size={30} aria-hidden="true" /></span>
      <strong className="moment-title">{title}</strong>
      {moment.kind === 'achievement' && <><span className="bold">{t(...moment.achievement.title)}</span><span className="small muted">{t(...moment.achievement.detail)}</span></>}
      {moment.kind === 'weight' && <span className="small muted">{t(`Has llegado a ${weight(moment.kg, unit)} desde ${weight(moment.from, unit)}.`, `You reached ${weight(moment.kg, unit)} from ${weight(moment.from, unit)}.`)}</span>}
      {moment.kind === 'challenge' && <><span className="bold">{challengeTitle(moment.challenge, unit, exercise)}</span><span className="small muted">{challengeValue(moment.challenge, moment.value, unit)}</span></>}
      {moment.kind === 'block' && (
        <>
          <span className="small muted">{[plural(moment.workouts, ['entreno', 'entrenos'], ['workout', 'workouts']), plural(moment.sets, ['serie', 'series'], ['set', 'sets']), tons(moment.volume, unit), plural(moment.records, ['récord', 'récords'], ['record', 'records'])].join(' · ')}</span>
          {moment.gains.map((g) => <span key={g.name} className="small"><span className="bold">{g.name}</span> +{weight(g.kg, unit)}</span>)}
        </>
      )}
      <div className="row" style={{ gap: 8, justifyContent: 'center' }}>
        {moment.kind === 'challenge' && <button className="btn small secondary" onClick={() => void share(moment)}><Share2 size={14} /> {t('Compartir', 'Share')}</button>}
        <button className="btn small primary" onClick={onClose}>{t('Genial', 'Nice')}</button>
      </div>
    </section>
  )
}
