import type { Catalog } from './catalog'
import { cleanCustomExercise, customToRaw, type CustomExercise } from './customExercises'
import { uid } from './format'
import { normalizeGroups } from './groups'
import { getData, type Progression, type Routine, type RoutineExercise } from './store'
import { defaultTracking, type Tracking } from './tracking'
import { t } from './i18n'
import { MAX_ROUTINE_NOTES } from './backup'

// Rutinas compartidas por enlace, sin servidor: la rutina va comprimida dentro del propio enlace
// (#/import/<código>). Solo viajan los identificadores del catálogo y las cifras; los nombres se
// toman del catálogo al importar.

// group: número de superserie/circuito dentro de la rutina (los enlaces antiguos no lo llevan).
// extra: lo que no cabía en las posiciones de antes (progresión, TM del 5/3/1, porcentaje y tempo). Las apps viejas lo ignoran.
interface SharedExtra { pr?: Progression; tm?: number; pc?: number; tp?: string }
type SharedExercise = [id: string, sets: number, repsMin: number, repsMax: number, rest: number, tracking?: Tracking, targetSeconds?: number, group?: number, extra?: SharedExtra]

interface Payload {
  v: 1
  /** Nombre del programa, si se comparte uno entero. */
  p?: string
  /** o: la nota de la rutina. */
  r: { n: string; o?: string; x: SharedExercise[] }[]
  /** Ejercicios propios que usan las rutinas (los demás vienen del catálogo). */
  c?: CustomExercise[]
}

export interface ImportedPlan {
  programName?: string
  routines: { name: string; notes: string; exercises: RoutineExercise[] }[]
  /** Ejercicios propios de quien lo comparte que aún no tienes: se crean al guardar. */
  customExercises: CustomExercise[]
  /** Ejercicios que no existen en este catálogo (no debería pasar con la misma versión). */
  skipped: number
}

export const toBase64Url = (bytes: Uint8Array) =>
  btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')

export function fromBase64Url(text: string): Uint8Array {
  const b64 = text.replaceAll('-', '+').replaceAll('_', '/')
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

/** La salida de una descompresión pasó el tope: no es un archivo dañado, es demasiado grande. */
export class TooLargeError extends Error {}

/** Comprime o descomprime; con `maxBytes` corta si la salida lo supera (un archivo pequeño puede descomprimirse a gigas). */
export async function transform(bytes: Uint8Array, stream: CompressionStream | DecompressionStream, maxBytes = Infinity): Promise<Uint8Array> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(stream).getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > maxBytes) {
      void reader.cancel()
      throw new TooLargeError(t('Los datos son demasiado grandes.', 'The data is too large.'))
    }
    chunks.push(value)
  }
  const out = new Uint8Array(size)
  let at = 0
  for (const c of chunks) { out.set(c, at); at += c.length }
  return out
}

/** Tope de lo que puede ocupar un enlace de rutina una vez descomprimido. */
const MAX_PLAN_BYTES = 2_000_000

export const canCompress = () => typeof CompressionStream !== 'undefined'

/** Código: "z" + deflate comprimido, o "j" + JSON sin comprimir en navegadores antiguos. */
export async function encodePlan(routines: Routine[], programName?: string, customs: CustomExercise[] = getData().customExercises): Promise<string> {
  const used = new Set(routines.flatMap((r) => r.exercises.map((e) => e.exerciseId)))
  const c = customs.filter((x) => used.has(x.id))
  const payload: Payload = {
    v: 1,
    ...(programName ? { p: programName } : {}),
    ...(c.length ? { c } : {}),
    r: routines.map((r) => ({
      n: r.name,
      ...(r.notes ? { o: r.notes } : {}),
      x: (() => {
        const groupNumbers = new Map<string, number>()
        return r.exercises.map((e) => {
          const item: SharedExercise = [e.exerciseId, e.sets, e.repsMin, e.repsMax, e.rest]
          const extra: SharedExtra = {
            ...(e.progression ? { pr: e.progression } : {}), ...(e.trainingMax ? { tm: e.trainingMax } : {}),
            ...(e.percent ? { pc: e.percent } : {}), ...(e.tempo ? { tp: e.tempo } : {}),
          }
          const hasExtra = Object.keys(extra).length > 0
          if (e.groupId) {
            if (!groupNumbers.has(e.groupId)) groupNumbers.set(e.groupId, groupNumbers.size + 1)
            item.push(e.tracking ?? 'weight_reps', e.targetSeconds ?? 0, groupNumbers.get(e.groupId)!)
          } else if ((e.tracking && e.tracking !== 'weight_reps') || hasExtra) {
            // Con extra, las posiciones de antes se rellenan: 0 = sin superserie.
            item.push(e.tracking ?? 'weight_reps', e.targetSeconds ?? 0)
            if (hasExtra) item.push(0)
          }
          if (hasExtra) item.push(extra)
          return item
        })
      })(),
    })),
  }
  const json = new TextEncoder().encode(JSON.stringify(payload))
  if (canCompress()) return 'z' + toBase64Url(await transform(json, new CompressionStream('deflate-raw')))
  return 'j' + toBase64Url(json)
}

/** Error con un mensaje apto para mostrar tal cual. */
class ShareError extends Error {}

export async function decodePlan(code: string, catalog: Catalog): Promise<ImportedPlan> {
  try {
    return await decode(code, catalog)
  } catch (e) {
    if (e instanceof ShareError) throw e
    if (e instanceof TooLargeError) throw new ShareError(e.message)
    // Base64 o compresión rotos: casi siempre un enlace cortado al copiarlo.
    throw new ShareError(t('El enlace está incompleto o dañado. Pide que te lo vuelvan a enviar.', 'The link is incomplete or damaged. Ask for it to be sent again.'))
  }
}

async function decode(code: string, catalog: Catalog): Promise<ImportedPlan> {
  const kind = code[0]
  const bytes = fromBase64Url(code.slice(1))
  let json: Uint8Array
  if (kind === 'z') {
    if (typeof DecompressionStream === 'undefined') throw new ShareError(t('Este navegador no puede abrir enlaces comprimidos. Actualízalo o prueba con otro.', 'This browser cannot open compressed links. Update it or try another one.'))
    json = await transform(bytes, new DecompressionStream('deflate-raw'), MAX_PLAN_BYTES)
  } else if (kind === 'j') {
    json = bytes
  } else {
    throw new ShareError(t('El enlace no es de una rutina.', 'This link is not a routine.'))
  }
  const payload = JSON.parse(new TextDecoder().decode(json)) as Payload
  if (payload.v !== 1 || !Array.isArray(payload.r)) throw new ShareError(t('Este enlace es de una versión más nueva de la app. Recarga la app e inténtalo de nuevo.', 'This link is from a newer version of the app. Reload the app and try again.'))

  // Los ejercicios propios que trae el enlace: si ya los tienes (mismo identificador), los tuyos.
  const shared = (Array.isArray(payload.c) ? payload.c : []).slice(0, 200).map(cleanCustomExercise).filter((x): x is CustomExercise => !!x)
  const sharedById = new Map(shared.map((x) => [x.id, customToRaw(x)]))
  const needed = new Set<string>()
  const lookup = (id: string) => {
    const known = catalog.get(id)
    if (known) return known
    const custom = sharedById.get(id)
    if (custom) needed.add(id)
    return custom
  }

  let skipped = 0
  // Topes: un enlace manipulado podía traer miles de rutinas o ejercicios.
  const routines = payload.r.slice(0, 50).map((r) => {
    const groupIds = new Map<number, string>()
    const exercises = r.x.slice(0, 100).flatMap(([id, sets, repsMin, repsMax, rest, tracking, targetSeconds, group, extra]): RoutineExercise[] => {
      const exercise = lookup(id)
      if (!exercise) {
        skipped++
        return []
      }
      const min = clampInt(repsMin, 1, 100, 8), max = clampInt(repsMax, 1, 100, 12)
      return [{
        exerciseId: id, name: exercise.name, muscle: exercise.muscle,
        sets: clampInt(sets, 1, 20, 3), repsMin: Math.min(min, max), repsMax: Math.max(min, max),
        rest: clampInt(rest, 0, 900, 90),
        tracking: TRACKINGS.find((x) => x === tracking) ?? defaultTracking(exercise),
        ...(targetSeconds ? { targetSeconds: clampInt(targetSeconds, 5, 7200, 45) } : {}),
        ...(group ? { groupId: groupIds.get(group) ?? groupIds.set(group, uid()).get(group)! } : {}),
        ...sharedExtra(extra),
      }]
    })
    normalizeGroups(exercises)
    return { name: String(r.n || t('Rutina', 'Routine')).slice(0, 80), notes: typeof r.o === 'string' ? r.o.slice(0, MAX_ROUTINE_NOTES) : '', exercises }
  })
  // Un enlace manipulado podía traer un objeto como nombre y romper Rutinas en cada arranque (la carga normal no sanea).
  return { programName: typeof payload.p === 'string' ? payload.p.slice(0, 80) : undefined, routines, skipped, customExercises: shared.filter((x) => needed.has(x.id)) }
}

const TRACKINGS = ['weight_reps', 'time', 'distance_time'] as const
const PROGRESSIONS: Progression[] = ['double', 'linear', 'wave531', 'percent']

/** Progresión, TM, porcentaje y tempo de un enlace: cada cosa validada, un enlace manipulado no mete valores raros. */
function sharedExtra(x: unknown): Partial<RoutineExercise> {
  if (typeof x !== 'object' || x === null) return {}
  const e = x as SharedExtra
  const tm = Number(e.tm), pc = Number(e.pc)
  return {
    ...(PROGRESSIONS.includes(e.pr as Progression) ? { progression: e.pr } : {}),
    // El TM cuenta desde que lo importas: la semana del ciclo 5/3/1 empieza ahora.
    ...(Number.isFinite(tm) && tm > 0 && tm <= 2000 ? { trainingMax: tm, tmSince: Date.now() } : {}),
    ...(Number.isFinite(pc) && pc >= 0.3 && pc <= 1 ? { percent: pc } : {}),
    ...(typeof e.tp === 'string' && /^\d-\d-\d(-\d)?$/.test(e.tp.trim()) ? { tempo: e.tp.trim() } : {}),
  }
}

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const n = Math.round(Number(v))
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}

export function planLink(code: string): string {
  return `${location.origin}${location.pathname}#/import/${code}`
}

/** Acepta el enlace completo o solo el código. */
export function extractCode(text: string): string | undefined {
  const trimmed = text.trim()
  const match = trimmed.match(/#\/import\/([A-Za-z0-9_-]+)/)
  if (match) return match[1]
  return /^[zj][A-Za-z0-9_-]+$/.test(trimmed) ? trimmed : undefined
}

export function newRoutineFromImport(r: ImportedPlan['routines'][number], order: number, programName?: string): Routine {
  return { id: uid(), name: r.name, notes: r.notes, programName, order, createdAt: Date.now(), exercises: r.exercises }
}

/** @param text mensaje que acompaña al enlace (por defecto, «… ábrela en Serix») */
export async function shareLink(title: string, url: string, text?: string): Promise<'shared' | 'copied' | 'cancelled'> {
  if (navigator.share) {
    try {
      await navigator.share({ title, text: text ?? t(`${title} — ábrela en Serix`, `${title} — open it in Serix`), url })
      return 'shared'
    } catch (e) {
      // Solo cerrar la hoja es cancelar; si el navegador la rechaza (iOS tras un await pierde el gesto), se copia el enlace.
      if ((e as { name?: string })?.name === 'AbortError') return 'cancelled'
    }
  }
  await navigator.clipboard.writeText(text ? `${text} ${url}` : url)
  return 'copied'
}
