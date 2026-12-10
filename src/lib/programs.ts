// Guarda los programas generados como rutinas y activa el programa nuevo.
import { uid } from './format'
import { getData, update, withUndo, type Settings } from './store'
import { isHighImpact } from './generator'
import { t } from './i18n'
import { CARDIO_SECONDS, defaultTracking, programSeconds } from './tracking'
import type { GeneratedProgram } from './generator'

/**
 * La meta semanal sigue al programa (con la meta en 3 y un programa de 6 días, el entrenador pedía series de más).
 * Los días marcados mandan sobre la meta: si no son los mismos en número, se quitan. Se avisa antes de guardar.
 */
export function weeklyGoalChange(settings: Pick<Settings, 'weeklyGoal' | 'trainingDays'>, perWeek: number) {
  const dropDays = !!settings.trainingDays?.length && settings.trainingDays.length !== perWeek
  return { changes: settings.weeklyGoal !== perWeek || dropDays, dropDays }
}

/** `perWeek`: entrenos a la semana del programa (en el 5×5 no son sus dos plantillas, son tres). */
export function saveProgram(program: GeneratedProgram, perWeek?: number) {
  update((d) => {
    // Otro programa con el mismo nombre se guarda aparte («… (2)»): antes se mezclaban sus días en un grupo.
    const taken = new Set(d.routines.map((r) => r.programName).filter(Boolean))
    let name = program.name
    for (let n = 2; taken.has(name); n++) name = `${program.name} (${n})`
    program.days.forEach((dayPlan, index) => {
      d.routines.push({
        id: uid(),
        name: dayPlan.name,
        notes: program.summary,
        programName: name,
        order: index,
        createdAt: Date.now(),
        exercises: dayPlan.exercises.map((g) => {
          const tracking = defaultTracking(g.exercise)
          return {
            exerciseId: g.exercise.id, name: g.exercise.name, muscle: g.exercise.muscle,
            sets: g.sets, repsMin: g.repsMin, repsMax: g.repsMax, rest: g.rest, tracking,
            ...(tracking === 'time' || programSeconds(g.exercise.id) === CARDIO_SECONDS ? { targetSeconds: programSeconds(g.exercise.id) } : {}),
            // Los programas generados suben el peso solos (doble progresión salvo que se indique otra).
            ...(tracking === 'weight_reps' ? { progression: g.progression ?? 'double' } : {}),
            ...(g.trainingMax ? { trainingMax: g.trainingMax, tmSince: Date.now() } : {}),
          }
        }),
      })
    })
    d.settings.activeProgram = name
    if (perWeek) {
      if (weeklyGoalChange(d.settings, perWeek).dropDays) delete d.settings.trainingDays
      d.settings.weeklyGoal = perWeek
    }
  })
}

/**
 * El cuestionario pregunta peso y altura después de guardar el programa: si con ellos tocaba sin saltos (IMC de 30
 * o más) y el guardado los tiene, se cambia por el mismo programa sin ellos. Solo sin haber entrenado nada aún.
 */
export function dropJumps(program: GeneratedProgram): boolean {
  const { routines, sessions, settings } = getData()
  const name = settings.activeProgram
  const saved = routines.filter((r) => r.programName === name)
  if (!name || sessions.length || !saved.some((r) => r.exercises.some((e) => isHighImpact(e.exerciseId)))) return false
  withUndo(t('Programa ajustado a tu peso: sin saltos', 'Program adjusted to your weight: no jumps'), () => {
    update((d) => { d.routines = d.routines.filter((r) => r.programName !== name) })
    saveProgram(program)
  })
  return true
}
