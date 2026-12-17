import { dayKey } from './format'
import { isStandalone } from './pwa'
import { getData, replaceData, updateSettings, withUndo, type AppData } from './store'

// Los datos solo viven en el dispositivo. Dos defensas: pedir al navegador que no los borre para
// liberar espacio (almacenamiento persistente) y recordar de vez en cuando que se exporte una copia.

const DAY = 86400000
/** Días sin copia a partir de los que se recuerda hacer una. */
export const BACKUP_EVERY_DAYS = 30
const SNOOZE_DAYS = 14

/** El texto de la copia, con su propia fecha dentro (sin aplazar el aviso). Sin sangría: con años de historial el formato legible casi duplicaba el tamaño y rozaba el tope de 20 MB al importar. */
export const backupJson = (data: AppData, at: number) =>
  JSON.stringify({ ...data, settings: { ...data.settings, lastBackupAt: at, backupSnoozeUntil: undefined } })

/** Idioma, tema y novedades vistas son del móvil, no de los datos: una copia (o un envío de otro móvil) no los cambia ni vuelve a enseñar las novedades. */
export const keepDevicePrefs = (incoming: AppData, current: AppData): AppData => ({
  ...incoming,
  settings: { ...incoming.settings, language: current.settings.language, theme: current.settings.theme, seenVersion: current.settings.seenVersion },
})

/**
 * Sustituye los datos por los de una copia o un envío, con deshacer (restaurar una copia vieja pisaba todo lo posterior sin
 * vuelta atrás). `adapt` pasa las copias hechas con el catálogo anterior al actual.
 */
export function restoreData(data: AppData, label: string, adapt?: () => void) {
  withUndo(label, () => {
    void replaceData(keepDevicePrefs(data, getData()))
    adapt?.()
  })
}

/**
 * Guarda la copia de seguridad y apunta la fecha. En el móvil se abre el menú de compartir para dejarla
 * directamente en Drive, iCloud, el correo o Archivos; si no se puede, se descarga el archivo.
 */
export async function exportBackup(): Promise<boolean> {
  const name = `serix-copia-${dayKey()}.json`
  // La fecha de la copia va DENTRO de la copia: serializaba antes de apuntarla y, al restaurar, el archivo traía la anterior y la
  // tarjeta «Guarda una copia» volvía a salir al instante.
  const at = Date.now()
  const blob = new Blob([backupJson(getData(), at)], { type: 'application/json' })
  const file = new File([blob], name, { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name })
    } catch (e) {
      // Cancelado: no hay copia. Otro error (p. ej. sin permiso para compartir): se descarga.
      if ((e as Error).name === 'AbortError') return false
      download(blob, name)
    }
  } else {
    download(blob, name)
  }
  updateSettings({ lastBackupAt: at, backupSnoozeUntil: undefined })
  return true
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  // Más tarde: revocarlo en el acto cancelaba la descarga en Safari de iPhone.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Cuándo fue la última copia; una fecha de más de un día en el futuro (reloj mal puesto) no cuenta. */
const lastBackup = (d: AppData, now: number) => (d.settings.lastBackupAt && d.settings.lastBackupAt <= now + DAY ? d.settings.lastBackupAt : undefined)

/** ¿Toca recordar la copia? Solo cuando ya hay algo que perder: 3 entrenamientos o 5 días de comidas. */
export function backupDue(d: AppData, finishedSessions: number, now = Date.now()): boolean {
  if (finishedSessions < 3 && new Set(d.nutrition.entries.map((e) => e.day)).size < 5) return false
  if (d.settings.backupSnoozeUntil && now < d.settings.backupSnoozeUntil) return false
  const last = lastBackup(d, now)
  return !last || now - last > BACKUP_EVERY_DAYS * DAY
}

/**
 * ¿Sale el aviso de copia en Inicio? Hace falta que toque, no el día que entrenas, y no cede el sitio al aviso de
 * recuperación salvo que vaya muy atrasada.
 */
export function backupNotice(d: AppData, finishedSessions: number, ctx: { recoveryHint: boolean; trainedToday: boolean }, now = Date.now()): boolean {
  return backupDue(d, finishedSessions, now) && !ctx.trainedToday && (!ctx.recoveryHint || backupOverdue(d, now))
}

/** Copia muy atrasada (nunca, o hace el doble del plazo): ya no cede el sitio a otros avisos, o quien siempre se está recuperando no la vería jamás. */
export function backupOverdue(d: AppData, now = Date.now()): boolean {
  const last = lastBackup(d, now)
  return !last || now - last > 2 * BACKUP_EVERY_DAYS * DAY
}

export function snoozeBackup() {
  updateSettings({ backupSnoozeUntil: Date.now() + SNOOZE_DAYS * DAY })
}

export type StorageState = 'protected' | 'unprotected' | 'unsupported'

export async function storageState(): Promise<StorageState> {
  if (!navigator.storage?.persisted) return 'unsupported'
  try {
    return (await navigator.storage.persisted()) ? 'protected' : 'unprotected'
  } catch {
    return 'unsupported'
  }
}

/** Pide almacenamiento persistente. Algún navegador (Firefox) puede preguntar al usuario. */
export async function requestProtection(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}

/**
 * Con la app instalada, Chrome y Safari conceden la persistencia sin preguntar, así que se pide sola
 * al abrirla. En el navegador normal no se pide automáticamente para no mostrar avisos inesperados.
 */
export async function autoProtect() {
  if (isStandalone() && (await storageState()) === 'unprotected') await requestProtection()
}
