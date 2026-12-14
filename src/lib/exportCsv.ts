import { dayKey, fromKg, type Unit } from './format'
import { lang, t } from './i18n'
import type { Session } from './store'
import { trackingOf } from './tracking'

// Historial en CSV (una fila por serie) para abrirlo en Excel, Numbers o Google Sheets.
// En español: separador «;» y coma decimal, que es lo que espera Excel con la configuración
// española; en inglés, «,» y punto. Empieza con BOM para que Excel lea bien las tildes.

const pad = (n: number) => String(n).padStart(2, '0')
const dateText = (ms: number) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function sessionsToCsv(sessions: Session[], unit: Unit, exerciseNotes: Record<string, string> = {}): string {
  const es = lang() !== 'en' // en Europa: punto y coma y coma decimal
  const sep = es ? ';' : ','
  const number = (v: number | undefined) => (v === undefined ? '' : es ? String(Math.round(v * 100) / 100).replace('.', ',') : String(Math.round(v * 100) / 100))
  // Un texto que empieza por = + - @ (o tabulador) lo toma Excel como fórmula: con un apóstrofo delante es solo texto.
  // Los números negativos (la ayuda de las asistidas, «−20») sí van tal cual.
  const cell = (raw: string) => {
    const v = /^[=+\-@\t\r]/.test(raw) && !/^-?\d+([.,]\d+)?$/.test(raw) ? `'${raw}` : raw
    return /["\n\r;,]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
  }
  // Las notas por ejercicio (las que se escriben en su ficha) van en una columna más, solo si alguna sale en el historial.
  const noteOf = (id: string) => (Object.hasOwn(exerciseNotes, id) ? exerciseNotes[id] : '')
  const withNotes = sessions.some((s) => s.exercises.some((e) => noteOf(e.exerciseId) && e.sets.some((x) => x.done)))
  const header = [
    t('Fecha', 'Date'), t('Entrenamiento', 'Workout'), t('Duración (min)', 'Duration (min)'), t('Ejercicio', 'Exercise'),
    t('Serie', 'Set'), t('Tipo', 'Type'), `${t('Peso', 'Weight')} (${unit})`, t('Repeticiones', 'Reps'),
    t('Tiempo (s)', 'Time (s)'), t('Distancia (km)', 'Distance (km)'), 'RPE', t('Notas', 'Notes'),
    ...(withNotes ? [t('Nota del ejercicio', 'Exercise note')] : []),
  ]
  const typeText = (warmup: boolean, kind?: string) =>
    warmup ? t('Calentamiento', 'Warm-up') : kind === 'drop' ? 'Drop set' : kind === 'amrap' ? 'AMRAP' : kind === 'failure' ? t('Al fallo', 'To failure') : t('Normal', 'Normal')
  const rows = [header]
  for (const s of [...sessions].sort((a, b) => a.start - b.start)) {
    const minutes = s.end ? Math.round((s.end - s.start) / 60000) : undefined
    // La nota del entreno, en su primera fila (aunque sea de calentamiento): con «serie 1 del primer ejercicio», un
    // primer ejercicio solo de calentamiento la perdía.
    let notesWritten = false
    for (const e of s.exercises) {
      const weighted = trackingOf(e) === 'weight_reps'
      let n = 0
      let exerciseNoteWritten = false
      for (const x of e.sets.filter((x) => x.done)) {
        rows.push([
          dateText(s.start), s.name, number(minutes), e.name,
          // Por lados, la pareja comparte número y el lado va en el tipo. La ayuda de las máquinas
          // asistidas va en negativo (el convenio habitual: −20 = 20 kg de ayuda), nunca como carga.
          // El lado derecho sin izquierda antes (la izquierda sin hacer) sale como serie 1, no como «0».
          x.warmup ? '' : String(x.side === 'R' ? Math.max(n, 1) : ++n),
          [typeText(x.warmup, x.kind), x.side === 'L' ? t('Izquierda', 'Left') : x.side === 'R' ? t('Derecha', 'Right') : ''].filter(Boolean).join(' · '),
          weighted || x.weight ? number(fromKg(e.assisted && x.weight > 0 ? -x.weight : x.weight, unit)) : '', weighted || x.reps ? String(x.reps) : '',
          number(x.duration), number(x.distance), number(x.rpe), notesWritten ? '' : s.notes,
          ...(withNotes ? [exerciseNoteWritten ? '' : noteOf(e.exerciseId)] : []),
        ])
        notesWritten = true
        exerciseNoteWritten = true
      }
    }
  }
  return '﻿' + rows.map((r) => r.map(cell).join(sep)).join('\r\n') + '\r\n'
}

/** Descarga el CSV (en el móvil se guarda en Archivos o Descargas). */
export function downloadCsv(sessions: Session[], unit: Unit, exerciseNotes: Record<string, string> = {}) {
  const blob = new Blob([sessionsToCsv(sessions, unit, exerciseNotes)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `serix-${t('historial', 'history')}-${dayKey()}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
