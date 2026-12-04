import { HeartPulse } from 'lucide-react'
import { useMemo } from 'react'
import { t } from '../lib/i18n'
import { MAIN_GROUPS } from '../lib/labels'
export { RECOVERING } from '../lib/recoverySummary'
import { RECOVERING, splitRecovery } from '../lib/recoverySummary'
import { muscleRecovery, type MuscleRecovery } from '../lib/stats'
import type { Session } from '../lib/store'
import { Card, useCatalog } from './ui'

// Estado de recuperación por grupo muscular (estimación orientativa, ver stats.muscleRecovery).

export interface GroupRecovery {
  label: string
  muscles: string[]
  /** 0-1; 1 = listo. Sin datos recientes cuenta como listo. */
  ready: number
  /** Horas que faltan para estar listo. */
  hoursLeft: number
  /** Ningún músculo del grupo tiene entrenos recientes (no hay nada que recuperar). */
  untrained?: boolean
}

export function useRecovery(sessions: Session[]): GroupRecovery[] {
  const catalog = useCatalog()
  return useMemo(() => {
    const now = Date.now()
    const byMuscle = new Map<string, MuscleRecovery>(
      muscleRecovery(sessions, (id) => catalog.get(id)?.secondaryMuscles ?? [], now).map((r) => [r.muscle, r]),
    )
    // Gemelos fuera de MAIN_GROUPS (sus índices van en enlaces de amigos y en el generador): solo si se han trabajado.
    const groups: typeof MAIN_GROUPS = byMuscle.has('calves') ? [...MAIN_GROUPS, [['Gemelos', 'Calves'], ['calves']]] : MAIN_GROUPS
    return groups.map(([label, muscles]) => {
      // El grupo está tan recuperado como su parte menos recuperada.
      const worst = muscles.map((m) => byMuscle.get(m)).filter((r): r is MuscleRecovery => !!r).sort((a, b) => a.ready - b.ready)[0]
      return {
        label: t(...label), muscles,
        ready: worst?.ready ?? 1,
        hoursLeft: worst ? Math.max(0, Math.ceil((1 - worst.ready) * worst.hoursNeeded)) : 0,
        untrained: !worst,
      }
    })
  }, [sessions, catalog])
}

const status = (g: GroupRecovery) =>
  g.ready >= 1 ? t('Listo', 'Ready')
    : g.ready >= RECOVERING ? t(`Casi listo · ~${g.hoursLeft} h`, `Almost ready · ~${g.hoursLeft} h`)
    : t(`Recuperándose · ~${g.hoursLeft} h`, `Recovering · ~${g.hoursLeft} h`)

const tone = (g: GroupRecovery) => (g.ready >= 1 ? 'ready' : g.ready >= RECOVERING ? 'almost' : 'recovering')

export function RecoveryCard({ sessions }: { sessions: Session[] }) {
  // Los más cerca de estar listos primero (con ocho de nueve «Recuperándose», todo salía en el orden fijo de los grupos).
  const groups = [...useRecovery(sessions)].sort((a, b) => b.ready - a.ready)
  // Con tres o más grupos «recuperándose» a la vez, una sola línea con el tramo de horas (ocho filas casi idénticas hacían la pantalla larga).
  // Los que no se han entrenado, en una línea al final: ocho filas de «Sin entreno reciente» tapaban lo útil.
  const idle = groups.filter((g) => g.untrained)
  const split = splitRecovery(groups.filter((g) => !g.untrained))
  const { summary } = split
  // Igual con los «casi listos»: tres o más van en una línea.
  const almost = split.rows.filter((g) => tone(g) === 'almost')
  const rows = almost.length >= 3 ? split.rows.filter((g) => tone(g) !== 'almost') : split.rows
  const range = summary ? (summary.minHours === summary.maxHours ? `${summary.maxHours}` : `${summary.minHours}–${summary.maxHours}`) : ''
  return (
    <Card title={t('Recuperación muscular', 'Muscle recovery')} icon={HeartPulse}>
      <div className="recovery-list">
        {rows.map((g) => (
          <div key={g.label} className={`recovery-row ${tone(g)}`}>
            <span className="recovery-name">{g.label}</span>
            <span className="recovery-bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(g.ready * 100)} aria-label={`${g.label}: ${status(g)}`}>
              <span style={{ width: `${Math.round(g.ready * 100)}%` }} />
            </span>
            <span className="recovery-status small">{status(g)}</span>
          </div>
        ))}
        {summary && (
          <div className="recovery-row recovering">
            <span className="recovery-name">{t(`${summary.groups.length} grupos`, `${summary.groups.length} groups`)}</span>
            <span className="recovery-bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(summary.ready * 100)} aria-label={`${summary.groups.map((g) => g.label).join(', ')}: ${t(`Recuperándose · ~${range} h`, `Recovering · ~${range} h`)}`}>
              <span style={{ width: `${Math.round(summary.ready * 100)}%` }} />
            </span>
            <span className="recovery-status small">~{range} h</span>
          </div>
        )}
        {summary && <span className="small muted">{t('Recuperándose', 'Recovering')}: {summary.groups.map((g) => g.label).join(', ')}</span>}
        {almost.length >= 3 && <span className="small muted">{t('Casi listos', 'Almost ready')}: {almost.map((g) => g.label).join(', ')}</span>}
        {idle.length > 0 && <span className="small muted">{t('Sin entreno reciente', 'No recent training')}: {idle.map((g) => g.label).join(', ')}</span>}
      </div>
      <span className="small muted">
        {t('Estimación orientativa según el volumen del último entrenamiento de cada grupo (de 48 a 96 h). Escucha a tu cuerpo: el descanso, el sueño y la intensidad también cuentan.',
          'A rough estimate based on the volume of each group\'s last workout (48 to 96 h). Listen to your body: rest, sleep and intensity matter too.')}
      </span>
    </Card>
  )
}
