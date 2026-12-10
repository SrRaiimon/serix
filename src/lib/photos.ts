import { useEffect, useSyncExternalStore } from 'react'
import { getData, updateSettings } from './store'
import { dayKey } from './format'
import { readZip, writeZip } from './zip'

// Fotos de progreso. Solo se guardan en este móvil, en una base de datos aparte de la del resto de
// datos: así no engordan la copia de seguridad (que se exporta y se pasa por QR) y se pueden
// exportar por separado en un .zip. Nunca salen del móvil salvo que las exportes tú.

export type Pose = 'front' | 'side' | 'back'
export const POSES: Pose[] = ['front', 'side', 'back']

export interface Photo {
  id: string
  /** Fecha de la foto (la que eliges al guardarla). */
  date: number
  pose: Pose
  /** JPEG reducido a 1600 px como mucho. */
  image: Blob
  /** Miniatura de 360 px para la galería. */
  thumb: Blob
}

const DB_NAME = 'serix-photos'
const STORE = 'photos'
const MAX_SIDE = 1600
const THUMB_SIDE = 360

// Una sola conexión para toda la sesión (abrir una por operación las va acumulando).
let db: Promise<IDBDatabase> | undefined

function openDB(): Promise<IDBDatabase> {
  db ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => {
      // Si el navegador la cierra (p. ej. al borrar datos del sitio), la siguiente operación abre otra.
      req.result.onclose = () => { db = undefined }
      resolve(req.result)
    }
    req.onerror = () => {
      db = undefined
      reject(req.error)
    }
  })
  return db
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const conn = await openDB()
  return new Promise((resolve, reject) => {
    const tx = conn.transaction(STORE, mode)
    const req = action(tx.objectStore(STORE))
    tx.oncomplete = () => resolve(req ? req.result : undefined)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

// MARK: Estado en memoria (para la interfaz)

let photos: Photo[] | undefined
/** No se pudieron leer: se dice, en vez de enseñar «sin fotos» como si se hubieran borrado. */
let failed = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

async function reload() {
  const all = (await run<Photo[]>('readonly', (s) => s.getAll())) ?? []
  failed = false
  photos = all.sort((a, b) => b.date - a.date)
  emit()
  // Fecha de la última foto en los ajustes: Inicio recuerda hacer otra sin tener que cargar las fotos.
  const last = photos[0]?.date
  const first = photos.at(-1)?.date
  const s = getData().settings
  if (s.lastPhotoAt !== last || s.firstPhotoAt !== first) updateSettings({ lastPhotoAt: last, firstPhotoAt: first })
}

export const usePhotosFailed = () => useSyncExternalStore((l) => {
  listeners.add(l)
  return () => listeners.delete(l)
}, () => failed)

/** Fotos de la más reciente a la más antigua (`undefined` mientras cargan). */
export function usePhotos(): Photo[] | undefined {
  useEffect(() => {
    if (!photos) void reload().catch(() => { failed = true; emit() })
  }, [])
  return useSyncExternalStore((l) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }, () => photos)
}

// MARK: Guardar, borrar

/** Ancho y alto de la imagen sin dibujarla (el navegador no la decodifica entera para esto). */
function dimensions(source: Blob): Promise<{ width: number; height: number }> {
  const url = URL.createObjectURL(source)
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => reject(new Error('image'))
    img.src = url
  }).finally(() => URL.revokeObjectURL(url))
}

/**
 * Decodifica ya reducida: una foto de 50 o 100 megapíxeles a tamaño completo ocupa cientos de MB y
 * puede tumbar la app en un móvil modesto. Solo se fija el ancho, así nunca se deforma aunque el
 * navegador gire la imagen (EXIF) antes o después de reducirla.
 */
async function decode(source: Blob, side: number): Promise<ImageBitmap> {
  try {
    const { width, height } = await dimensions(source)
    const scale = Math.min(1, side / Math.max(width, height))
    if (scale < 1) return await createImageBitmap(source, { imageOrientation: 'from-image', resizeWidth: Math.round(width * scale), resizeQuality: 'high' })
  } catch {
    /* sin estas opciones (navegadores antiguos): sin reducir al decodificar */
  }
  return createImageBitmap(source, { imageOrientation: 'from-image' })
}

/** Reduce una imagen a JPEG con el lado mayor como mucho de `side` px (respeta la orientación EXIF). */
async function shrink(source: Blob, side: number, quality: number): Promise<Blob> {
  const bitmap = await decode(source, side)
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('jpeg'))), 'image/jpeg', quality))
}

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('')

export async function addPhoto(file: Blob, date: number, pose: Pose): Promise<void> {
  const image = await shrink(file, MAX_SIDE, 0.85)
  const thumb = await shrink(image, THUMB_SIDE, 0.75)
  const photo: Photo = { id: newId(), date, pose, image, thumb }
  try {
    await run('readwrite', (s) => s.put(photo))
  } catch (e) {
    throw new StorageError(0, e) // al guardar, no al leer la imagen: así el aviso no dice «no se ha podido leer»
  }
  // Si falla solo releer la galería la foto ya está guardada: volver a intentarlo la duplicaría.
  await reload().catch(() => undefined)
}

export async function updatePhoto(id: string, changes: Partial<Pick<Photo, 'date' | 'pose'>>): Promise<void> {
  // De la base, no de memoria: una borrada en otra pestaña volvía a aparecer al cambiarle la postura.
  const photo = await run<Photo | undefined>('readonly', (s) => s.get(id))
  if (!photo) return void await reload()
  await run('readwrite', (s) => s.put({ ...photo, ...changes }))
  await reload()
}

export async function deletePhoto(id: string): Promise<void> {
  await run('readwrite', (s) => s.delete(id))
  await reload()
}

export async function deleteAllPhotos(): Promise<void> {
  await run('readwrite', (s) => s.clear())
  await reload()
}

export const photosSize = (list: Photo[]) => list.reduce((n, p) => n + p.image.size + p.thumb.size, 0)

// MARK: Exportar e importar (.zip con las fotos y un índice)

interface IndexEntry {
  file: string
  date: number
  pose: Pose
}

export async function exportPhotos(list: Photo[]): Promise<Blob> {
  const entries = [] as { name: string; data: Uint8Array }[]
  const index: IndexEntry[] = []
  for (const p of [...list].sort((a, b) => a.date - b.date)) {
    const file = `${dayKey(p.date)}-${p.pose}-${p.id.slice(0, 6)}.jpg`
    entries.push({ name: file, data: new Uint8Array(await p.image.arrayBuffer()) })
    index.push({ file, date: p.date, pose: p.pose })
  }
  entries.push({ name: 'serix-fotos.json', data: new TextEncoder().encode(JSON.stringify({ app: 'serix', photos: index }, null, 1)) })
  return new Blob([writeZip(entries) as Uint8Array<ArrayBuffer>], { type: 'application/zip' })
}

/** Fallo al guardar una foto importada; `added` son las que sí entraron antes. */
export class StorageError extends Error {
  constructor(readonly added: number, readonly cause: unknown) { super('storage') }
}

/** Importa un .zip exportado por Serix. Devuelve cuántas fotos se añadieron (las repetidas no). */
export async function importPhotos(file: Blob): Promise<number> {
  const entries = readZip(new Uint8Array(await file.arrayBuffer()))
  const indexEntry = entries.find((e) => e.name === 'serix-fotos.json')
  if (!indexEntry) throw new Error('index')
  const raw = JSON.parse(new TextDecoder().decode(indexEntry.data)) as { app?: string; photos?: unknown[] }
  if (raw.app !== 'serix' || !Array.isArray(raw.photos)) throw new Error('index')
  // Leídas de nuevo: otra pestaña puede haber importado el mismo archivo.
  await reload()
  // Cuántas hay ya de cada fecha y postura: dos fotos del mismo día y postura son legítimas (repetir una toma), así que el zip
  // aporta las que sobren sobre las que ya tienes (antes se descartaba la segunda como «repetida»).
  const existing = new Map<string, number>()
  for (const p of photos ?? []) existing.set(`${p.date}|${p.pose}`, (existing.get(`${p.date}|${p.pose}`) ?? 0) + 1)
  const seen = new Map<string, number>()
  let added = 0
  for (const item of raw.photos.slice(0, 2000)) {
    const e = item as Partial<IndexEntry>
    const data = entries.find((x) => x.name === e.file)?.data
    const date = e.date, pose = POSES.find((p) => p === e.pose)
    // Entre 2000 y 2100: un índice dañado con una fecha absurda rompía el orden de la galería.
    if (!data || typeof date !== 'number' || !Number.isFinite(date) || date < 946684800000 || date > 4102444800000 || !pose) continue
    const key = `${date}|${pose}`
    const nth = (seen.get(key) ?? 0) + 1
    seen.set(key, nth)
    if (nth <= (existing.get(key) ?? 0)) continue
    // Se vuelve a reducir: así una imagen manipulada no entra tal cual y se rehace la miniatura. Una dañada se salta
    // (antes cortaba la importación a medias con «No es un archivo de fotos» y sin enseñar las ya añadidas).
    let image: Blob, thumb: Blob
    try {
      image = await shrink(new Blob([data as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' }), MAX_SIDE, 0.85)
      thumb = await shrink(image, THUMB_SIDE, 0.75)
    } catch {
      continue
    }
    try {
      await run('readwrite', (s) => s.put({ id: newId(), date, pose, image, thumb } satisfies Photo))
    } catch (e) {
      // Sin sitio o base de datos cerrada: lo ya importado se ve (la galería se relee abajo) y el error sube con su causa,
      // no como «No es un archivo de fotos de Serix».
      await reload().catch(() => undefined)
      throw new StorageError(added, e)
    }
    added++
  }
  await reload()
  return added
}
