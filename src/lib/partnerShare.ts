import { uid } from './format'
import { t } from './i18n'
import { canCompress, fromBase64Url, toBase64Url, transform } from './share'
import type { Session } from './store'

// Las series de tu pareja, en un enlace (#/together/<código>) para que las guarde en su historial. Como
// las rutinas compartidas: todo va dentro del enlace, sin servidor. Solo viaja lo suyo.

export interface SharedWorkout {
  /** Id fijo para que abrir el enlace dos veces no duplique el entreno. */
  id: string
  from: string
  name: string
  start: number
  end: number
  exercises: { exerciseId: string; name: string; sets: { weight: number; reps: number }[] }[]
}

const MAX_BYTES = 200_000

export async function encodeWorkout(session: Session, from: string): Promise<string> {
  const packed = [1, session.id, from, session.name, session.start, session.end ?? Date.now(),
    (session.partner?.exercises ?? []).map((e) => [e.exerciseId, e.name, e.sets.map((s) => [s.weight, s.reps])])]
  const json = new TextEncoder().encode(JSON.stringify(packed))
  return canCompress() ? 'z' + toBase64Url(await transform(json, new CompressionStream('deflate-raw'))) : 'j' + toBase64Url(json)
}

export async function decodeWorkout(code: string): Promise<SharedWorkout> {
  const invalid = () => new Error(t('Enlace no válido.', 'Invalid link.'))
  let v: unknown
  try {
    let bytes = fromBase64Url(code.slice(1))
    if (code[0] === 'z') bytes = await transform(bytes, new DecompressionStream('deflate-raw'), MAX_BYTES)
    v = JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    throw invalid()
  }
  const text = (x: unknown, max: number) => (typeof x === 'string' ? x.trim().slice(0, max) : '')
  const num = (x: unknown, max: number) => (typeof x === 'number' && x >= 0 && x <= max ? x : 0)
  if (!Array.isArray(v) || v[0] !== 1 || !Array.isArray(v[6])) throw invalid()
  const start = num(v[4], Date.now() + 86400000)
  const exercises = v[6].slice(0, 100).flatMap((e: unknown) => {
    if (!Array.isArray(e) || !Array.isArray(e[2])) return []
    const sets = e[2].slice(0, 100).flatMap((s: unknown) => {
      const weight = Array.isArray(s) ? num(s[0], 1000) : 0
      const reps = Array.isArray(s) ? Math.round(num(s[1], 1000)) : 0
      return reps > 0 ? [{ weight, reps }] : []
    })
    const exerciseId = text(e[0], 200)
    return exerciseId && sets.length ? [{ exerciseId, name: text(e[1], 100) || exerciseId, sets }] : []
  })
  const id = text(v[1], 40)
  if (!id || !start || !exercises.length) throw invalid()
  return { id: `pair-${id}`, from: text(v[2], 40), name: text(v[3], 100) || t('Entrenamiento', 'Workout'), start, end: Math.max(start, num(v[5], Date.now() + 86400000)), exercises }
}

/** El entreno que se guarda en el historial de quien abre el enlace. */
export function workoutSession(w: SharedWorkout, muscleOf: (exerciseId: string) => string | undefined): Session {
  return {
    id: w.id, name: w.name, start: w.start, end: w.end,
    notes: w.from ? t(`En pareja con ${w.from}.`, `Trained with ${w.from}.`) : '',
    exercises: w.exercises.map((e) => ({
      id: uid(), exerciseId: e.exerciseId, name: e.name, muscle: muscleOf(e.exerciseId) ?? 'other', rest: 90, repsMin: 0, repsMax: 0,
      sets: e.sets.map((s) => ({ id: uid(), weight: s.weight, reps: s.reps, done: true })),
    })) as Session['exercises'],
  }
}
