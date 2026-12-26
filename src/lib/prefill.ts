import { uid } from './format'
import type { SetEntry, SetKind } from './store'

/**
 * Series nuevas copiando la última vez: cada serie con su tipo y, detrás, los drop sets que la
 * siguieron (solo en las series que ya existían; las de más se añaden normales).
 */
export function prefillSets(count: number, last: SetEntry[], range?: { min: number; max: number }): SetEntry[] {
  const chunks: SetEntry[][] = []
  for (const set of last) {
    if (set.kind === 'drop' && chunks.length) chunks[chunks.length - 1].push(set)
    else chunks.push([set])
  }
  const copy = (prev: SetEntry | undefined, kind?: SetKind): SetEntry => ({
    id: uid(), weight: prev?.weight ?? 0, reps: range && prev?.reps ? Math.min(Math.max(prev.reps, range.min), range.max) : prev?.reps ?? 0, done: false, warmup: false,
    ...(prev?.duration ? { duration: prev.duration } : {}),
    ...(prev?.distance ? { distance: prev.distance } : {}),
    ...(kind ? { kind } : {}),
  })
  const sets: SetEntry[] = []
  for (let i = 0; i < count; i++) {
    const chunk = chunks[Math.min(i, chunks.length - 1)]
    if (!chunk) {
      sets.push(copy(undefined))
      continue
    }
    const [main, ...drops] = chunk
    // Una serie suelta que fue drop set (sin otra delante) se copia como normal.
    sets.push(copy(main, main.kind === 'drop' || (range && main.kind === 'amrap') ? undefined : main.kind))
    if (i < chunks.length) for (const d of drops) sets.push(copy(d, 'drop'))
  }
  return sets
}
