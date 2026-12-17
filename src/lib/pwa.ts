import { useSyncExternalStore } from 'react'
import { flush, getData, hasUnsaved } from './store'
import { liveSession } from './liveSession'
import { reloadHeld } from './reloadGuard'

// Instalación como app: Android/Chrome ofrece un aviso propio (beforeinstallprompt); en iPhone hay
// que usar "Compartir → Añadir a pantalla de inicio" en Safari.

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: InstallPromptEvent | undefined
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  deferred = e as InstallPromptEvent
  emit()
})
window.addEventListener('appinstalled', () => {
  deferred = undefined
  emit()
})

export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

export const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export function useCanPromptInstall(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => deferred !== undefined,
  )
}

export async function promptInstall() {
  if (!deferred) return
  await deferred.prompt()
  await deferred.userChoice
  deferred = undefined
  emit()
}

/**
 * Guarda y recarga. Solo recarga con el guardado terminado: con un registro grande en un móvil lento, recargar a los 3 s
 * cortaba la escritura y se perdían los últimos cambios. Si falla o tarda más de 15 s no recarga (los datos siguen en
 * memoria) y avisa con `retry` para que un próximo aviso de versión nueva lo vuelva a intentar.
 */
function saveThenReload(retry: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<false>((r) => { timer = setTimeout(() => r(false), 15000) })
  // `flush` no rechaza cuando falla la escritura (queda `dirty`): se comprueba después. Y lo editado mientras se guardaba se guarda otra vez (hasta 3).
  const saveAll = async () => {
    for (let i = 0; i < 3; i++) {
      await flush().catch(() => undefined)
      if (!hasUnsaved()) return true
    }
    return false
  }
  void Promise.race([saveAll(), late]).then((saved) => {
    clearTimeout(timer)
    if (saved) location.reload()
    else retry()
  })
}

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return

  // Cuando se activa una versión nueva, se recarga para usarla ya (si no, hacía falta abrir la app
  // dos veces). Nunca a mitad de un entrenamiento (uno abierto desde hace más de 12 h se da por olvidado y no lo impide).
  const hadController = !!navigator.serviceWorker.controller
  let reloading = false
  // Si llegó a mitad de entreno, queda anotado: al volver a la app sin entreno en curso se recarga con la nueva.
  let pendingReload = false
  const reload = () => {
    reloading = true
    // Primero se guarda (esperando a que termine) y después se recarga.
    saveThenReload(() => { reloading = false; pendingReload = true })
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return
    if (liveSession(getData()) || reloadHeld()) { pendingReload = true; return }
    reload()
  })
  document.addEventListener('visibilitychange', () => {
    if (pendingReload && !reloading && document.visibilityState === 'visible' && !liveSession(getData()) && !reloadHeld()) reload()
  })

  // Una pantalla que no se había abierto y ya no existe (la versión nueva la renombró): se guarda y se
  // recarga con la nueva, también a mitad de entreno (el entreno sigue al volver), en vez de fallar.
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault()
    if (reloading) return
    // Sin red (o con el chunk de verdad ausente) recargar no arregla nada y se recargaría en cada navegación: como mucho una vez por minuto.
    try {
      const last = Number(sessionStorage.getItem('serix-preload-reload') ?? 0)
      if (Date.now() - last < 60000) return
      sessionStorage.setItem('serix-preload-reload', String(Date.now()))
    } catch { /* sin sessionStorage: se recarga como antes */ }
    reloading = true
    saveThenReload(() => { reloading = false })
  })

  window.addEventListener('load', async () => {
    const registration = await navigator.serviceWorker.register('sw.js').catch(() => undefined)
    if (!registration) return
    // En el móvil la app puede quedarse abierta días: al volver a ella se busca versión nueva.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void registration.update().catch(() => {})
    })
  })
}
