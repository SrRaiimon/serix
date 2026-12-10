import type { Unit } from './format'
import { easier, loadOf, unitFor } from './weightLadder'
import { setUnits } from './stats'
import type { Session } from './store'

// «¿Cómo estás hoy?» antes de entrenar: sueño, energía y agujetas del 1 al 5. Con una nota baja se
// propone aligerar el día (un 10 % menos de peso en lo que queda); no se cambia nada sin tocar el botón.

export type Readiness = NonNullable<Session['readiness']>

/** Nota de 1 a 5 (las agujetas restan: 5 = muchas). */
export const readinessScore = (r: Readiness) => (r.sleep + r.energy + (6 - r.soreness)) / 3

export const readinessLevel = (r: Readiness): 'low' | 'ok' | 'high' => {
  const s = readinessScore(r)
  return s <= 2.34 ? 'low' : s >= 4 ? 'high' : 'ok'
}

/**
 * Un `pct` menos de peso en las series pendientes, a un peso que existe (como la descarga); en una máquina asistida,
 * más ayuda. Si el escalón es mucho más grande de lo pedido (de 10 a 7,5 kg es un 25 %), se queda el peso y bajan las repeticiones.
 */
export function lighten(session: Session, unit: Unit, barKg: number | undefined, history: Session[] = [], pct = 0.1, modes?: Record<string, { unit?: Unit }>) {
  for (const e of session.exercises) {
    for (const x of e.sets) {
      if (x.done || x.weight <= 0) continue
      const lower = easier(x.weight, loadOf(e, unitFor(modes, e.exerciseId, unit), barKg, history), pct)
      if (Math.abs(lower - x.weight) / x.weight <= pct + 0.1) x.weight = lower
      else if (!x.warmup && x.reps > 1) x.reps = Math.max(1, Math.round(x.reps * (1 - pct)))
    }
  }
}

/**
 * Volver tras un parón: menos peso (un 10 %, o un 20 % tras cuatro semanas) y una serie menos donde había tres o
 * más. Queda marcado como descarga: no cuenta para la progresión y se puede deshacer en cada ejercicio.
 */
export function comeBack(session: Session, days: number, unit: Unit, barKg: number | undefined, history: Session[] = [], modes?: Record<string, { unit?: Unit }>) {
  const touched: Session['exercises'] = []
  for (const e of session.exercises) {
    const pending = e.sets.filter((x) => !x.done && !x.warmup)
    if (!pending.length || e.deload) continue
    e.plannedBeforeDeload = setUnits(e.sets.filter((x) => !x.warmup && x.kind !== 'drop')).length
    e.beforeDeload = pending.map((x) => ({ ...x }))
    e.deload = true
    touched.push(e)
    const units = setUnits(pending.filter((x) => x.kind !== 'drop'))
    if (units.length >= 3) {
      // La última serie de trabajo, con sus drop sets: antes caía solo el drop y se hacían las mismas series.
      const work = pending.filter((x) => x.kind !== 'drop')
      const from = pending.indexOf(work[work.length - (e.unilateral ? 2 : 1)])
      const last = pending.slice(from)
      e.sets = e.sets.filter((x) => !last.includes(x))
    }
  }
  // Solo lo que se toca aquí: lo que ya iba de descarga bajaba dos veces.
  lighten({ ...session, exercises: touched }, unit, barKg, history, days >= 28 ? 0.2 : 0.1, modes)
}
