import { StatBand, Thumb } from './ui'
import { rest } from '../lib/format'
import type { GeneratedProgram } from '../lib/generator'
import { t } from '../lib/i18n'
import { weeklyGoalChange } from '../lib/programs'
import { routineMinutes, useData, type Routine } from '../lib/store'
import { defaultTracking, programSeconds, targetText } from '../lib/tracking'

// Vista previa y opciones del programa que comparten Rutinas y el cuestionario inicial. Aparte para
// que la bienvenida no descargue la pantalla de Rutinas entera (con ejercicios, gráficas y compartir).

/** Sin gimnasio, si hay barra de dominadas en casa (si no, el programa usa remos en su lugar). */
export function PullupBarRow({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="list-row">
      <span className="grow">
        {t('Tengo barra de dominadas', 'I have a pull-up bar')}
        <span className="small muted" style={{ display: 'block' }}>{t('Si no, en vez de dominadas, remos', 'If not, rows instead of pull-ups')}</span>
      </span>
      <input type="checkbox" className="toggle" checked={value} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

/** Duración estimada de un día de programa, con routineMinutes: la misma cuenta que Inicio y Rutinas. */
export const programDayMinutes = (d: GeneratedProgram['days'][number]) =>
  routineMinutes({ exercises: d.exercises.map((g) => ({ ...g, tracking: defaultTracking(g.exercise), targetSeconds: programSeconds(g.exercise.id) })) } as unknown as Routine)

/** Antes de guardar: lo que cambiará de la meta semanal. */
export function GoalNote({ perWeek }: { perWeek: number }) {
  const { settings } = useData()
  const { changes, dropDays } = weeklyGoalChange(settings, perWeek)
  if (!changes) return null
  return (
    <p className="small muted" style={{ margin: 0 }}>
      {t(`Al guardarlo, tu meta semanal pasa a ${perWeek} entrenos.`, `Saving it sets your weekly goal to ${perWeek} workouts.`)}
      {dropDays && ` ${t('Los días que tenías marcados se quitan: elígelos de nuevo en Perfil.', 'The days you had marked are removed: pick them again in Profile.')}`}
    </p>
  )
}

export function ProgramPreview({ program }: { program: GeneratedProgram }) {
  // Las cifras del programa, como en el resto de la app: días y la media por día de ejercicios, series y duración.
  const perDay = program.days.map((d) => ({
    exercises: d.exercises.length,
    sets: d.exercises.reduce((n, g) => n + g.sets, 0),
    minutes: programDayMinutes(d),
  }))
  // El rango si los días no son iguales («19–20»): con la media, «20 series / día» no cuadraba con días de 19.
  const span = (f: (x: (typeof perDay)[number]) => number) => {
    const values = perDay.map(f)
    if (!values.length) return '0'
    const lo = Math.min(...values), hi = Math.max(...values)
    return lo === hi ? `${lo}` : `${lo}–${hi}`
  }
  return (
    <>
      <section className="program-hero">
        <span className="hero-ribbon" aria-hidden="true" />
        <span className="small muted">{program.summary}</span>
        <strong className="program-hero-name">{program.name}</strong>
        {program.warning && <span className="small program-warning">{program.warning}</span>}
        {program.note && <span className="small muted">{program.note}</span>}
      </section>
      <StatBand items={[
        { value: program.days.length, label: t('días', 'days') },
        { value: span((x) => x.exercises), label: t('ejercicios / día', 'exercises / day') },
        { value: span((x) => x.sets), label: t('series / día', 'sets / day') },
        // La unidad va en la etiqueta: «56–59 min» no cabe en media fila a 375 px y se cortaba.
        { value: span((x) => x.minutes), label: t('min / sesión', 'min / session') },
      ]} />
      {program.days.map((d, i) => (
        <div key={d.name} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 className="list-header program-day">
            <span className="program-day-num">{i + 1}</span>
            {d.name.replace(/^[^·]*·\s*/, '')}
            <span className="program-day-meta">{t(`${perDay[i].exercises} ejercicios · ~${perDay[i].minutes} min`, `${perDay[i].exercises} exercises · ~${perDay[i].minutes} min`)}</span>
          </h2>
          <div className="list">
            {d.exercises.map((g) => (
              <div key={g.exercise.id} className="list-row">
                <Thumb exerciseId={g.exercise.id} size={44} />
                <span className="grow">
                  <span className="bold clamp-2" style={{ fontSize: 15 }}>{g.exercise.name}</span>
                  <span className="small muted">{targetText({ ...g, tracking: defaultTracking(g.exercise), targetSeconds: programSeconds(g.exercise.id) })} · {rest(g.rest)}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  )
}
