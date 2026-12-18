import { exerciseUnit } from './weightLadder'
import { DECOR, HEAD, REGIONS, SILHOUETTE } from '../components/muscleShapes'
import { day, duration, fromKg, int, tons, weight, type Unit } from './format'
import { cardioStat, sessionDuration, sessionReps, sessionSets, sessionVolume, setUnits, workingSets, type PersonalRecord } from './stats'
import type { Session } from './store'
import { setShortText, trackingOf } from './tracking'
import { locale, plural, t } from './i18n'
import { C, DISPLAY, SANS, cardChrome, cardFooter, cardTitle, esc, rule, statBand } from './cardStyle'
import archivoUrl from '../assets/fonts/archivo-800-wdth.woff2?url'

// Tarjeta del entrenamiento para compartir como imagen (1080 × 1350, formato 4:5). Se dibuja como SVG
// con colores fijos y se convierte a PNG en el propio dispositivo: no se envía nada a ningún servidor.

const W = 1080
/** Alto de la publicación (4:5) y de la historia (9:16). */
const POST_H = 1350
const STORY_H = 1920

/** Escala del mapa muscular (420 × 450) dentro de la tarjeta. */
const MAP_SCALE = 1.0
const record0 = (records: PersonalRecord[]) => records.length > 0

const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)

type Paint = 'p' | 's' | 'm'

/** Mapa muscular (frente y espalda) como texto SVG, sin variables CSS ni filtros. */
function muscleMap(paint: (name: string) => Paint): string {
  const half = (view: 'front' | 'back') => {
    const regions = Object.entries(REGIONS[view]).map(([name, d]) => [d, DECOR.has(name) ? 'm' : paint(name === 'obliques' ? 'abs' : name)] as const)
    return [
      `<path d="${SILHOUETTE}" fill="#171310"/>`,
      // Halo suave bajo los músculos principales (sustituye al filtro de brillo).
      ...regions.filter(([, p]) => p === 'p').map(([d]) => `<path d="${d}" fill="none" stroke="#ff6b2c" stroke-opacity="0.28" stroke-width="7" stroke-linejoin="round"/>`),
      ...regions.map(([d, p]) => `<path d="${d}" fill="url(#c${p})"/>`),
    ].join('')
  }
  const figure = (view: 'front' | 'back') => {
    const h = half(view)
    return `<path d="${HEAD}" fill="url(#cm)"/><path d="${HEAD}" fill="url(#cm)" transform="translate(200,0) scale(-1,1)"/>${h}<g transform="translate(200,0) scale(-1,1)">${h}</g>`
  }
  return `<g>${figure('front')}</g><g transform="translate(220,0)">${figure('back')}</g>`
}

export interface CardInput {
  session: Session
  unit: Unit
  records: PersonalRecord[]
  /** Músculos secundarios de un ejercicio del catálogo. */
  secondaryOf: (exerciseId: string) => string[]
  /** Formato historia (9:16) en vez de publicación (4:5). */
  story?: boolean
}

export function shareCardSVG({ session, unit, records, secondaryOf, story = false }: CardInput): string {
  const H = story ? STORY_H : POST_H
  // La historia reparte lo mismo con más aire: cifras en 2 × 2 y el mapa más grande.
  const L = story
    ? { title: 300, band: 360, cellH: 170, cols: 2, record: 760, map: record0(records) ? 940 : 820, mapScale: record0(records) ? 1.3 : 1.5, rule: 1540, rows: 1610, step: 52 }
    : { title: 250, band: 290, cellH: 150, cols: 4, record: 470, map: record0(records) ? 620 : 510, mapScale: record0(records) ? 0.88 : MAP_SCALE, rule: 1030, rows: 1080, step: 46 }
  const primary = new Set<string>()
  const secondary = new Set<string>()
  for (const e of session.exercises) {
    if (!workingSets(e).length) continue
    primary.add(e.muscle)
    for (const m of secondaryOf(e.exerciseId)) secondary.add(m)
  }
  const paint = (name: string): Paint => (primary.has(name) ? 'p' : secondary.has(name) ? 's' : 'm')

  const cardio = cardioStat(session)
  const stats: [string, string][] = [
    [duration(sessionDuration(session)), t('Duración', 'Duration')],
    cardio ? [cardio.value, cardio.label] : [tons(sessionVolume(session), unit), t('Peso movido', 'Weight moved')],
    [String(sessionSets(session)), t('Series', 'Sets')],
    records.length ? [String(records.length), records.length === 1 ? t('Récord', 'Record') : t('Récords', 'Records')] : [String(sessionReps(session)), t('Repeticiones', 'Reps')],
  ]
  const done = session.exercises.filter((e) => workingSets(e).length)
  const shown = done.slice(0, 5)
  const lines = shown.map((e) => {
    const sets = workingSets(e)
    const tracking = trackingOf(e)
    // Por tiempo o distancia no hay peso × reps: gana la más larga, no la primera.
    // Con ayuda, la mejor es la que menos ayuda lleva.
    const score = (x: typeof sets[number]) => (e.assisted && tracking === 'weight_reps' ? -x.weight * 1000 + x.reps : tracking === 'weight_reps' ? x.weight * x.reps + x.reps / 1000 : tracking === 'distance_time' ? (x.distance ?? 0) * 1e6 + (x.duration ?? 0) : x.duration ?? 0)
    const best = sets.reduce((a, b) => (score(b) > score(a) ? b : a), sets[0])
    const own = exerciseUnit(e.exerciseId, unit)
    const bestText = tracking !== 'weight_reps' ? setShortText(best, tracking, own)
      : best.weight > 0 ? `${e.assisted ? `${t('ayuda', 'assist')} ` : ''}${weight(best.weight, own)} × ${best.reps}` : `${best.reps} rep.`
    return [cut(e.name, 34), `${plural(setUnits(sets).length, ['serie', 'series'], ['set', 'sets'])} · ${bestText}`]
  })
  const record = records[0]

  // Filas con un punto naranja, el detalle a la derecha y una línea fina entre ellas.
  const exerciseRows = lines.map(([name, detail], i) => {
    const y = L.rows + i * L.step
    const sep = i < lines.length - 1 || done.length > shown.length
      ? `<line x1="80" y1="${y + L.step * 0.38}" x2="1000" y2="${y + L.step * 0.38}" stroke="${C.line}" stroke-width="1"/>` : ''
    return `<circle cx="66" cy="${y - 9}" r="6" fill="${C.accent}"/>
      <text x="88" y="${y}" font-size="28" fill="${C.text}">${esc(name)}</text>
      <text x="1000" y="${y}" font-size="28" fill="${C.text2}" text-anchor="end">${esc(detail)}</text>${sep}`
  }).join('')
  const extra = done.length - shown.length
  const more = extra > 0
    ? `<text x="88" y="${L.rows + shown.length * L.step}" font-size="24" fill="${C.text3}">${extra === 1 ? t('y 1 ejercicio más', 'and 1 more exercise') : t(`y ${extra} ejercicios más`, `and ${extra} more exercises`)}</text>`
    : ''
  // Récord: el protagonista cuando lo hay. Cinta pequeña, ejercicio y la marca en grande y en naranja.
  // Dominadas y fondos: `weight` incluye el peso corporal; lo apuntado es el lastre («+10 kg», o −10 si es ayuda).
  const recordText = !record ? '' : record.added === undefined ? `${weight(record.weight, unit)} × ${record.reps}`
    : record.added === 0 ? `${record.reps} rep.` : `${record.added > 0 ? '+' : '−'}${weight(Math.abs(record.added), unit)} × ${record.reps}`
  const recordRow = record
    ? `<path d="M60 ${L.record + 4}h20v32l-10-8-10 8z" fill="${C.accent}"/>
      <text x="96" y="${L.record + 30}" font-size="28" font-weight="600" fill="${C.text2}">${t('Nuevo récord', 'New record')} · ${esc(cut(record.name, 34))}</text>
      <text x="60" y="${L.record + 108}" font-family="${DISPLAY}" font-size="72" font-weight="800" fill="${C.accent}" style="font-stretch:106%">${esc(recordText)}</text>
      ${rule(L.record + 140, W)}`
    : ''

  // Brillo cálido detrás del mapa y otro suave en la esquina de la cinta: dan fondo sin ruido.
  const mapCx = W / 2
  const mapCy = L.map + 225 * L.mapScale
  const glow = `<rect width="${W}" height="${H}" fill="url(#gtop)"/><circle cx="${mapCx}" cy="${mapCy}" r="${470 * L.mapScale}" fill="url(#gmap)"/>`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${SANS}">
  <defs>
    <linearGradient id="cm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f4742"/><stop offset="1" stop-color="#39332f"/></linearGradient>
    <linearGradient id="cp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffa06b"/><stop offset="0.55" stop-color="#ff6b2c"/><stop offset="1" stop-color="#e8481f"/></linearGradient>
    <linearGradient id="cs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb48f" stop-opacity="0.8"/><stop offset="1" stop-color="#ff7a4d" stop-opacity="0.6"/></linearGradient>
    <radialGradient id="gmap"><stop offset="0" stop-color="#ff6b2c" stop-opacity="${record0(records) ? 0.3 : 0.24}"/><stop offset="0.6" stop-color="#ff6b2c" stop-opacity="0.06"/><stop offset="1" stop-color="#ff6b2c" stop-opacity="0"/></radialGradient>
    <radialGradient id="gtop" cx="0.92" cy="0" r="0.75"><stop offset="0" stop-color="#ff6b2c" stop-opacity="0.2"/><stop offset="1" stop-color="#ff6b2c" stop-opacity="0"/></radialGradient>
  </defs>
  ${cardChrome(W, H, day(session.start), glow)}
  ${cardTitle(cut(session.name, 30), L.title, session.name.length > 22 ? 52 : session.name.length > 16 ? 62 : 72)}
  ${statBand(60, L.band, 960, L.cellH, stats, L.cols)}
  ${recordRow}
  <g transform="translate(${(W - 420 * L.mapScale) / 2}, ${L.map}) scale(${L.mapScale})">${muscleMap(paint)}</g>
  ${rule(L.rule, W)}
  ${exerciseRows}${more}
  ${cardFooter(W, H)}
</svg>`
}

let fontCss: Promise<string> | undefined
/** Archivo como data URL dentro del SVG: una imagen SVG no puede cargar fuentes de fuera. Sin red, la del sistema. */
function embeddedFont(): Promise<string> {
  fontCss ??= fetch(archivoUrl)
    .then((r) => r.blob())
    .then((b) => new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(`@font-face{font-family:'Archivo';src:url(${reader.result}) format('woff2');font-weight:800;font-stretch:100% 112%}`)
      reader.onerror = () => resolve('')
      reader.readAsDataURL(b)
    }))
    .catch(() => '')
  return fontCss
}

/** Convierte el SVG en PNG dibujándolo en un canvas. */
export async function svgToPng(svg: string): Promise<Blob> {
  const css = await embeddedFont()
  if (css) svg = svg.replace(/<svg([^>]*)>/, `<svg$1><style>${css}</style>`)
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const canvas = document.createElement('canvas')
    // Medidas del propio SVG (publicación, historia o resumen del periodo).
    const width = Number(svg.match(/width="(\d+)"/)?.[1] ?? 1080)
    const height = Number(svg.match(/height="(\d+)"/)?.[1] ?? 1350)
    canvas.width = width
    canvas.height = height
    canvas.getContext('2d')!.drawImage(img, 0, 0, width, height)
    return await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error(t('No se pudo crear la imagen', 'Could not create the image')))), 'image/png'))
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Comparte la imagen con el menú del sistema o, si no se puede, la descarga. */
export async function shareImage(file: File, title: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title })
      return 'shared'
    } catch (e) {
      // Solo cerrar el menú es cancelar; cualquier otro fallo (permiso, archivo) cae a la descarga.
      if ((e as Error)?.name === 'AbortError') return 'cancelled'
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'downloaded'
}

// MARK: Récord

/**
 * Tarjeta de un récord (1080 × 1350): el ejercicio, la serie en grande y el máximo estimado; si se
 * sabe, cuánto ha subido frente a la marca anterior.
 */
export function recordCardSVG({ record, unit, previous, setText }: { record: PersonalRecord; unit: Unit; previous?: number; setText: string }): string {
  const H = POST_H
  const date = new Date(record.date).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })
  // Con menos de 1 kg de mejora, «+0 kg» parecía que no había mejorado: un decimal.
  const up = previous && record.e1rm > previous ? fromKg(record.e1rm - previous, unit) : 0
  const gain = up > 0 ? `+${up < 10 ? Math.max(0.1, up).toLocaleString(locale(), { maximumFractionDigits: 1 }) : int(up)} ${unit}` : undefined
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${SANS}">
  ${cardChrome(W, H, date)}
  <text x="60" y="300" font-size="34" font-weight="700" letter-spacing="3" fill="${C.accent}">${esc(t('NUEVO RÉCORD', 'NEW RECORD'))}</text>
  ${cardTitle(record.name.length > 26 ? `${record.name.slice(0, 25)}…` : record.name, 390, record.name.length > 18 ? 60 : 72)}
  <text x="60" y="640" font-family="${DISPLAY}" font-size="${setText.length > 14 ? 120 : 170}" font-weight="800" fill="${C.text}" style="font-stretch:106%">${esc(setText)}</text>
  ${rule(760, W)}
  ${statBand(60, 820, W - 120, 190, [
    [`${int(fromKg(record.e1rm, unit))} ${unit}`, t('Máximo estimado', 'Estimated max')],
    [gain ?? '—', t('Más que tu marca anterior', 'Over your previous best')],
  ], 2)}
  ${cardFooter(W, H)}
</svg>`
}

/** Reto ganado: el nombre del reto, tu cifra y a cuántos has ganado. */
export function challengeCardSVG({ title, value, rivals, team, date }: { title: string; value: string; rivals: number; team: boolean; date: number }): string {
  const H = POST_H
  const when = new Date(date).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })
  const detail = team ? t('Objetivo del equipo cumplido', 'Team goal reached') : rivals === 1 ? t('Por delante de 1 amigo', 'Ahead of 1 friend') : t(`Por delante de ${rivals} amigos`, `Ahead of ${rivals} friends`)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${SANS}">
  ${cardChrome(W, H, when)}
  <text x="60" y="300" font-size="34" font-weight="700" letter-spacing="3" fill="${C.accent}">${esc(t('RETO GANADO', 'CHALLENGE WON'))}</text>
  ${cardTitle(cut(title, 30), 390, title.length > 18 ? 52 : 66)}
  <text x="60" y="680" font-family="${DISPLAY}" font-size="${value.length > 10 ? 110 : 160}" font-weight="800" fill="${C.text}" style="font-stretch:106%">${esc(value)}</text>
  ${rule(780, W)}
  <text x="60" y="880" font-size="36" fill="${C.text2}">${esc(detail)}</text>
  ${cardFooter(W, H)}
</svg>`
}
