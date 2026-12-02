import { useMemo } from 'react'
import { t } from '../lib/i18n'
import { RoutineMuscleFigure } from './MuscleMap'
import { useCatalog } from './ui'

/** El cuerpo de los carteles de Inicio y de Entreno: los músculos que trabaja la rutina (o el entreno), sin leyenda ni marco, y
 *  con `active` el del ejercicio que toca. Va en su propio archivo para cargarse después de pintar la pantalla (lo importa `lazy`). */
export default function PosterFigure({ exercises, name, active }: { exercises: { exerciseId: string; muscle: string }[]; name: string; active?: string }) {
  const catalog = useCatalog()
  const muscles = useMemo(() => exercises.map((e) => ({ muscle: e.muscle, secondaryMuscles: catalog.get(e.exerciseId)?.secondaryMuscles ?? [] })), [exercises, catalog])
  return <RoutineMuscleFigure exercises={muscles} label={`${t('Músculos que trabaja', 'Muscles worked')}: ${name}`} active={active} />
}
