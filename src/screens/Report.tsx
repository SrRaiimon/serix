import { ChevronLeft, ChevronRight, Printer } from 'lucide-react'
import { useMemo, useState } from 'react'
import { NavBar } from '../components/ui'
import { addsLoad, liftText } from '../lib/bodyweight'
import { day, duration, editable, fromKg, int, shortDay, tons, weight } from '../lib/format'
import { locale, plural, t } from '../lib/i18n'
import { dayGoalOptions, dayStatus, dayTotals, goalsForDay } from '../lib/nutrition'
import { byLiftRank, MAIN_LIFTS, loadLabel, periodStats, records, sessionDuration, sessionVolume, streakWeeks } from '../lib/stats'
import { finishedSessions, useData } from '../lib/store'

// Informe de un mes en una página, para enseñarlo a un entrenador o nutricionista: se imprime o se
// guarda en PDF con la opción de imprimir del móvil (sin servicios de fuera). Ver «@media print».

export function ReportScreen() {
  const data = useData()
  const unit = data.settings.unit
  const [offset, setOffset] = useState(0)
  const now = new Date()
  const from = new Date(now.getFullYear(), now.getMonth() + offset, 1).getTime()
  const to = new Date(now.getFullYear(), now.getMonth() + offset + 1, 1).getTime()
  const monthText = new Date(from).toLocaleDateString(locale(), { month: 'long', year: 'numeric' })
  const month = monthText[0].toUpperCase() + monthText.slice(1)

  const r = useMemo(() => {
    const all = finishedSessions(data)
    const sessions = all.filter((s) => s.start >= from && s.start < to).sort((a, b) => a.start - b.start)
    const stats = periodStats(all, from, to)
    const before = new Map(records(all.filter((s) => s.start < from)).map((x) => [x.exerciseId, x.e1rm]))
    const beaten = records(all.filter((s) => s.start < to)).filter((x) => x.date >= from && x.e1rm > (before.get(x.exerciseId) ?? 0) + 0.01).sort(byLiftRank).slice(0, 12)
    // Además de los récords batidos, la mejor serie del mes de cada básico (un experto no bate récord cada mes).
    const have = new Set(beaten.map((x) => x.exerciseId))
    const monthTop = records(sessions).filter((x) => MAIN_LIFTS.test(x.exerciseId) && !have.has(x.exerciseId)).sort(byLiftRank)
    const weights = data.measurements.filter((m) => m.weight !== undefined && m.date >= from && m.date < to).sort((a, b) => a.date - b.date)
    const lastMeasure = [...data.measurements].filter((m) => m.date < to).sort((a, b) => b.date - a.date)[0]
    const goals = data.settings.nutrition
    const opts = dayGoalOptions(data)
    const days = new Map<string, typeof data.nutrition.entries>()
    for (const e of data.nutrition.entries) {
      const d = new Date(`${e.day}T12:00:00`).getTime()
      if (d >= from && d < to) days.set(e.day, [...(days.get(e.day) ?? []), e])
    }
    const totals = [...days.values()].map((list) => ({ day: list[0].day, v: dayTotals(list) }))
    const avg = (k: 'kcal' | 'p') => (totals.length ? totals.reduce((n, x) => n + x.v[k], 0) / totals.length : 0)
    const met = goals ? totals.filter((x) => dayStatus(x.v, goalsForDay(goals, data.nutrition.entries, x.day, opts)) === 'met').length : 0
    return { sessions, stats, beaten, monthTop, weights, lastMeasure, food: { days: totals.length, kcal: avg('kcal'), p: avg('p'), met }, streak: streakWeeks(all.filter((s) => s.start < to), Math.min(to - 1, Date.now()), data.settings.pauses) }
  }, [data, from, to])

  // «1 día» / «2 días» (antes «1 días apuntados»).
  const foodDays = plural(r.food.days, ['día', 'días'], ['day', 'days'])
  const w0 = r.weights[0]?.weight
  const w1 = r.weights.at(-1)?.weight
  return (
    <>
      <NavBar showBack title={t('Informe del mes', 'Monthly report')} />
      <div className="screen with-nav report">
        <div className="row between no-print">
          <button className="icon-btn" onClick={() => setOffset(offset - 1)} aria-label={t('Mes anterior', 'Previous month')}><ChevronLeft size={20} /></button>
          <strong>{month}</strong>
          <button className="icon-btn" disabled={offset >= 0} onClick={() => setOffset(offset + 1)} aria-label={t('Mes siguiente', 'Next month')}><ChevronRight size={20} /></button>
        </div>
        <button className="btn primary no-print" onClick={() => window.print()}><Printer size={18} /> {t('Imprimir o guardar en PDF', 'Print or save as PDF')}</button>
        <p className="small muted no-print" style={{ margin: 0 }}>{t('En el menú de imprimir, elige «Guardar como PDF» para mandarlo por correo o WhatsApp.', 'In the print menu, choose "Save as PDF" to send it by email or WhatsApp.')}</p>

        <article className="report-page">
          <header>
            <span className="report-brand">SERIX</span>
            <h2>{t(`Informe de ${monthText}`, `Report for ${month}`)}</h2>
            {data.settings.name && <span className="muted">{data.settings.name}</span>}
          </header>

          <section>
            <h2>{t('Entrenamiento', 'Training')}</h2>
            <div className="report-grid">
              <div><strong>{r.stats.sessions}</strong><span>{r.stats.sessions === 1 ? t('entreno', 'workout') : t('entrenos', 'workouts')}</span></div>
              <div><strong>{duration(r.stats.time)}</strong><span>{t('entrenando', 'training')}</span></div>
              <div><strong>{tons(r.stats.volume, unit)}</strong><span>{t('peso movido', 'weight moved')}</span></div>
              <div><strong>{r.stats.sets}</strong><span>{t('series', 'sets')}</span></div>
              <div><strong>{r.stats.records}</strong><span>{r.stats.records === 1 ? t('récord batido', 'record broken') : t('récords batidos', 'records broken')}</span></div>
              <div><strong>{r.streak}</strong><span>{r.streak === 1 ? t('semana seguida', 'week in a row') : t('semanas seguidas', 'weeks in a row')}</span></div>
            </div>
            {(r.beaten.length > 0 || r.monthTop.length > 0) && (
              <table>
                <thead><tr><th>{t('Mejores marcas del mes', 'Best lifts this month')}</th><th>{t('Serie', 'Set')}</th><th>{t('Máx. est.', 'Est. max')}</th></tr></thead>
                <tbody>{[...r.beaten, ...r.monthTop].map((x) => (
                  <tr key={x.exerciseId}><td>{x.name}</td><td className="report-set">{liftText(x, unit, addsLoad(x))} × {x.reps}</td><td>{x.added === undefined && addsLoad(x) ? '+' : ''}{int(fromKg(x.e1rm, unit))} {unit}</td></tr>
                ))}</tbody>
              </table>
            )}
            {r.sessions.length > 0 && (
              <table>
                <thead><tr><th>{t('Día', 'Day')}</th><th>{t('Entreno', 'Workout')}</th><th>{t('Duración', 'Duration')}</th><th>{t('Peso movido', 'Weight moved')}</th></tr></thead>
                <tbody>{r.sessions.map((s) => (
                  <tr key={s.id}><td>{shortDay(s.start)}</td><td>{s.name}</td><td>{duration(sessionDuration(s))}</td><td>{loadLabel(s, tons(sessionVolume(s), unit))}</td></tr>
                ))}</tbody>
              </table>
            )}
          </section>

          {(w0 !== undefined || r.lastMeasure) && (
            <section>
              <h2>{t('Cuerpo', 'Body')}</h2>
              {w0 !== undefined && w1 !== undefined && (
                <p>{r.weights.length > 1
                  ? t(`Peso: de ${weight(w0, unit)} a ${weight(w1, unit)} (${w1 - w0 >= 0 ? '+' : '−'}${weight(Math.abs(w1 - w0), unit)}), ${r.weights.length} pesadas.`, `Weight: from ${weight(w0, unit)} to ${weight(w1, unit)} (${w1 - w0 >= 0 ? '+' : '−'}${weight(Math.abs(w1 - w0), unit)}), ${r.weights.length} weigh-ins.`)
                  : t(`Peso: ${weight(w0, unit)}.`, `Weight: ${weight(w0, unit)}.`)}</p>
              )}
              {r.lastMeasure && (() => {
                // Solo si hay algo que contar (antes salía «Última medida (…): —»), y la fecha en minúscula a media frase.
                const parts = [
                    w0 === undefined && r.lastMeasure.weight !== undefined && `${t('peso', 'weight')} ${weight(r.lastMeasure.weight, unit)}`,
                    r.lastMeasure.bodyFat !== undefined && `${t('grasa', 'body fat')} ${editable(r.lastMeasure.bodyFat)} %`,
                    r.lastMeasure.waist !== undefined && `${t('cintura', 'waist')} ${editable(r.lastMeasure.waist)} cm`,
                    r.lastMeasure.chest !== undefined && `${t('pecho', 'chest')} ${editable(r.lastMeasure.chest)} cm`,
                    r.lastMeasure.arm !== undefined && `${t('brazo', 'arm')} ${editable(r.lastMeasure.arm)} cm`,
                    r.lastMeasure.thigh !== undefined && `${t('muslo', 'thigh')} ${editable(r.lastMeasure.thigh)} cm`,
                ].filter(Boolean)
                const when = day(r.lastMeasure.date)
                return parts.length > 0 && (
                  <p>{t(`Última medida (${when.charAt(0).toLowerCase() + when.slice(1)}): `, `Last measurement (${when}): `)}{parts.join(' · ')}</p>
                )
              })()}
            </section>
          )}

          {r.food.days > 0 && (
            <section>
              <h2>{t('Comida', 'Food')}</h2>
              <p>
                {t(`${foodDays} con comida apuntada · media de ${int(r.food.kcal)} kcal y ${int(r.food.p)} g de proteína.`, `${foodDays} with food logged · average ${int(r.food.kcal)} kcal and ${int(r.food.p)} g of protein.`)}
                {/* El objetivo de cada día (cambia si entrenas), el mismo que se ve en Comidas: no una cifra fija. */}
                {data.settings.nutrition && ` ${r.food.met > 0
                  ? t(`De ellos, ${r.food.met} con las calorías a ±10 % de tu objetivo del día.`, `Of those, ${r.food.met} with calories within ±10% of that day's goal.`)
                  : t('Ningún día quedó con las calorías a ±10 % de tu objetivo; en Comidas ves cuánto te desviaste cada día.', 'No day landed with calories within ±10% of your goal; in Food you can see how far off each day was.')}`}
              </p>
            </section>
          )}

          <footer className="small muted">{t(`Generado con Serix el ${day(Date.now()).toLowerCase()}. Cifras orientativas.`, `Made with Serix on ${day(Date.now())}. Approximate figures.`)}</footer>
        </article>
      </div>
    </>
  )
}
