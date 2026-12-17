/**
 * Ejercicios de aislamiento (por su identificador del catálogo): suben poco de peso (2,5 kg en elevaciones
 * laterales es mucho) y piden más repeticiones y menos descanso que los básicos. Aparte para que lo usen
 * la progresión y el generador sin importarse entre sí.
 */
const ISOLATION = /raise|fly|flye|curl|extension|kickback|pushdown|lateral|calf|shrug|crunch|pullover|wrist|reverse_fly|face_pull|cross|butterfly|pull_apart|pec_deck|lying_triceps_press|skull|french/i
/** «Raise» también sale en el nórdico (Glute_Ham_Raise), que es un básico muy duro, no un aislamiento. */
const NOT_ISOLATION = /glute.?ham/i
export const isIsolation = (exerciseId: string) => ISOLATION.test(exerciseId) && !NOT_ISOLATION.test(exerciseId)

/** Series, repeticiones y descanso con los que entra un ejercicio nuevo en una rutina: los aislamientos piden más repeticiones y menos descanso. */
export function newExerciseScheme(exerciseId: string, defaultRest: number): { sets: number; repsMin: number; repsMax: number; rest: number } {
  return isIsolation(exerciseId) ? { sets: 3, repsMin: 12, repsMax: 15, rest: Math.min(defaultRest, 60) } : { sets: 3, repsMin: 8, repsMax: 12, rest: defaultRest }
}
