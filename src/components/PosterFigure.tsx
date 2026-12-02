import { useMemo } from 'react'
import type { Routine } from '../lib/store'
import { t } from '../lib/i18n'
import { RoutineMuscleFigure } from './MuscleMap'
import { useCatalog } from './ui'

/** El cuerpo del cartel de Inicio: los músculos que trabaja la rutina de hoy, sin leyenda ni marco. Va en su propio archivo
 *  para cargarse después de pintar Inicio (lo importa `lazy`). */
export default function PosterFigure({ routine }: { routine: Routine }) {
  const catalog = useCatalog()
  const muscles = useMemo(() => routine.exercises.map((e) => ({ muscle: e.muscle, secondaryMuscles: catalog.get(e.exerciseId)?.secondaryMuscles ?? [] })), [routine, catalog])
  return <RoutineMuscleFigure exercises={muscles} label={`${t('Músculos que trabaja', 'Muscles worked')}: ${routine.name}`} />
}
