import { nameKey, type Session } from './store'

// Entrenar en pareja: otra persona se turna contigo en tu móvil. Sus series van aparte (session.partner),
// así que no cuentan en tus récords, tu volumen, tus logros ni tus retos.

export interface PartnerSet {
  /** kg (0 = sin peso). */
  weight: number
  reps: number
}

export interface PartnerExercise {
  /** Id del ejercicio dentro del entreno (para no mezclar dos bloques del mismo). */
  key: string
  exerciseId: string
  name: string
  sets: PartnerSet[]
  /** Como en tu ejercicio: sin esto, la ayuda de una máquina asistida pasaba por peso levantado. */
  assisted?: boolean
  perHand?: boolean
}

export interface Partner {
  name: string
  exercises: PartnerExercise[]
}

type Slot = { id: string; exerciseId: string; name: string; assisted?: boolean; perHand?: boolean }

export const partnerSets = (session: Session, key: string): PartnerSet[] => session.partner?.exercises.find((e) => e.key === key)?.sets ?? []

export function addPartnerSet(session: Session, slot: Slot, set: PartnerSet) {
  if (!session.partner) return
  const found = session.partner.exercises.find((e) => e.key === slot.id)
  if (found) found.sets.push(set)
  else session.partner.exercises.push({ key: slot.id, exerciseId: slot.exerciseId, name: slot.name, sets: [set], ...(slot.assisted ? { assisted: true } : {}), ...(slot.perHand ? { perHand: true } : {}) })
}

export function removePartnerSet(session: Session, key: string, index: number) {
  const found = session.partner?.exercises.find((e) => e.key === key)
  found?.sets.splice(index, 1)
  if (found && !found.sets.length) session.partner!.exercises = session.partner!.exercises.filter((e) => e !== found)
}

/** Lo que hizo esa persona la última vez en el ejercicio, en un entreno anterior contigo. */
export function partnerLast(history: Session[], name: string, exerciseId: string, before: number): PartnerSet[] {
  const who = nameKey(name)
  let best: { start: number; sets: PartnerSet[] } | undefined
  for (const s of history) {
    if (s.start >= before || !s.partner || nameKey(s.partner.name) !== who || (best && s.start < best.start)) continue
    const sets = s.partner.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets)
    if (sets.length) best = { start: s.start, sets }
  }
  return best?.sets ?? []
}

/** Nombres con los que ya has entrenado, el más reciente primero. */
export function partnerNames(history: Session[]): string[] {
  const names = new Map<string, string>()
  for (const s of [...history].sort((a, b) => b.start - a.start)) {
    if (s.partner && !names.has(nameKey(s.partner.name))) names.set(nameKey(s.partner.name), s.partner.name)
  }
  return [...names.values()].slice(0, 5)
}
