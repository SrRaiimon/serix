import { ChevronDown, Layers } from 'lucide-react'
import { useState } from 'react'
import { BLOCK_WEEKS, blockFocus, blockStart, blockWeek, type BlockWeek } from '../lib/block'
import { day } from '../lib/format'
import { t } from '../lib/i18n'
import { updateSettings, useData, withUndo } from '../lib/store'
import { ActionSheet, Card, Segmented } from './ui'

// Bloque de entrenamiento (ver lib/block.ts): la semana en que estás y qué toca.

/** Las semanas del bloque como puntos: hechas, la actual y la de descarga. */
function WeekDots({ w }: { w: BlockWeek }) {
  return (
    <div className="block-dots" aria-hidden="true">
      {Array.from({ length: w.weeks }, (_, i) => (
        <span key={i} className={`${i + 1 < w.week ? 'done' : i + 1 === w.week ? 'current' : ''} ${i + 1 === w.weeks ? 'deload' : ''}`} />
      ))}
    </div>
  )
}

const title = (w: BlockWeek) => (w.deload
  ? t(`Bloque · semana ${w.week} de ${w.weeks} (descarga)`, `Block · week ${w.week} of ${w.weeks} (deload)`)
  : t(`Bloque · semana ${w.week} de ${w.weeks}`, `Block · week ${w.week} of ${w.weeks}`))

/** Línea compacta para Inicio y el entrenamiento. */
export function BlockStatus({ at }: { at?: number }) {
  const { settings } = useData()
  const w = blockWeek(settings.block, at, settings.level === 'beginner')
  if (!w) return null
  return (
    <div className={`block-status ${w.deload ? 'deload' : ''}`}>
      <span className="row" style={{ gap: 8 }}><Layers size={16} /> <strong className="grow">{title(w)}</strong> <WeekDots w={w} /></span>
      <span className="small muted">{blockFocus(w)}</span>
    </div>
  )
}

/** Tarjeta de Rutinas: empezar, ver y terminar el bloque. */
export function BlockCard() {
  const { settings } = useData()
  const [weeks, setWeeks] = useState(5)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [open, setOpen] = useState(false)
  const w = blockWeek(settings.block, Date.now(), settings.level === 'beginner')

  const end = () => withUndo(t('Bloque terminado', 'Block ended'), () => updateSettings({ block: undefined }))
  const endDialog = confirmEnd && (
    <ActionSheet title={t('¿Terminar el bloque?', 'End the block?')} message={t('Dejarás de ver las semanas y no habrá descarga programada.', 'You will stop seeing the weeks and there will be no scheduled deload.')}
      onClose={() => setConfirmEnd(false)} options={[{ label: t('Terminar bloque', 'End block'), destructive: true, onSelect: end }]} />
  )

  // Programado para el lunes que viene.
  if (settings.block && !w) {
    return (
      <Card title={t('Bloque de entrenamiento', 'Training block')} icon={Layers}>
        <span className="small">{t(`Empieza el ${day(settings.block.start).toLowerCase()}: ${settings.block.weeks - 1} semanas de carga + 1 de descarga.`, `Starts on ${day(settings.block.start)}: ${settings.block.weeks - 1} loading weeks + 1 deload week.`)}</span>
        <button className="btn plain" onClick={() => setConfirmEnd(true)}>{t('Cancelar bloque', 'Cancel block')}</button>
        {endDialog}
      </Card>
    )
  }

  if (!settings.block || !w) {
    const start = blockStart()
    const thisWeek = start <= Date.now()
    // Es opcional: plegado, una línea; al abrirlo, la explicación y las semanas.
    if (!open) {
      return (
        <button className="card block-offer tier2" onClick={() => setOpen(true)} aria-expanded={false}>
          <span className="grow">
            <strong style={{ display: 'block' }}>{t('Bloque de entrenamiento', 'Training block')}</strong>
            <span className="small muted clamp-1">{t('Opcional · cargas y una descarga', 'Optional · loading weeks and a deload')}</span>
          </span>
          <ChevronDown size={18} className="chevron" />
        </button>
      )
    }
    return (
      <Card title={t('Bloque de entrenamiento', 'Training block')} icon={Layers}>
        <span className="small muted">
          {t('Semanas cada vez más duras y una de descarga al final para recuperar. Al principio paras cada serie con 3 repeticiones de margen; al final, con 1.',
            'Harder weeks each time and a deload week at the end to recover. At first you stop each set with 3 reps to spare; by the end, with 1.')}
        </span>
        <Segmented value={String(weeks)} onChange={(v) => setWeeks(Number(v))}
          options={BLOCK_WEEKS.map((n) => ({ value: String(n), label: t(`${n} sem.`, `${n} wk`) }))} />
        <span className="tiny muted">
          {t(`${weeks - 1} semanas de carga + 1 de descarga. Si dudas, 5 semanas.`, `${weeks - 1} loading weeks + 1 deload week. If unsure, 5 weeks.`)}{' '}
          {thisWeek ? t('Empieza esta semana.', 'Starts this week.') : t(`Empieza el lunes ${day(start).split(', ').pop()}, para no perder la primera semana.`, `Starts on Monday ${day(start).split(', ').pop()}, so the first week is not lost.`)}
        </span>
        <button className="btn secondary" onClick={() => updateSettings({ block: { start, weeks } })}>{thisWeek ? t('Empezar bloque', 'Start block') : t('Programar bloque', 'Schedule block')}</button>
      </Card>
    )
  }

  return (
    <Card title={t('Bloque de entrenamiento', 'Training block')} icon={Layers}>
      <BlockStatus />
      {w.cycle > 1 && <span className="tiny muted">{t(`Bloque número ${w.cycle}: se repite solo hasta que lo termines.`, `Block number ${w.cycle}: it repeats until you end it.`)}</span>}
      <span className="tiny muted">
        {t('En la semana de descarga, los ejercicios de peso empiezan ya con menos series y un 10 % menos de peso. Los pesos que te propone la app no tienen en cuenta esas sesiones, así que después vuelves a los de antes.',
          'In the deload week, weight exercises already start with fewer sets and 10% less weight. The weights the app suggests ignore those sessions, so afterwards you go back to your previous ones.')}
      </span>
      <button className="btn plain" onClick={() => setConfirmEnd(true)}>{t('Terminar bloque', 'End block')}</button>
      {endDialog}
    </Card>
  )
}
