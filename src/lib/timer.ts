import { useSyncExternalStore } from 'react'
import { cancelRestNotification, clearRestFromLockScreen, clearRestNotification, notePageFinish, notifyRestDone, scheduleRestNotification, showRestOnLockScreen } from './lockScreen'
import { getData } from './store'
import { t } from './i18n'
import { speak } from './voice'

// Temporizador de descanso. Se calcula con la hora de fin, así que sigue siendo correcto aunque el
// navegador congele la página en segundo plano. Al terminar: pitido, vibración (si hay soporte) y un
// aviso en pantalla.
//
// El pitido se programa en el reloj de audio al empezar el descanso: así suena a su hora aunque los
// temporizadores de JavaScript vayan con retraso (en Android, incluso con otra app delante). Si al
// terminar no ha sonado (audio suspendido), se toca en ese momento.

interface TimerState {
  endAt?: number
  total: number
  /** Cuándo terminó el último descanso (para el aviso en pantalla). */
  finishedAt?: number
  /** Mostrar la cuenta atrás a pantalla completa. */
  big?: boolean
}

let state: TimerState = { total: 0 }
const listeners = new Set<() => void>()
let finishTimeout: ReturnType<typeof setTimeout> | undefined
let voiceTimeout: ReturnType<typeof setTimeout> | undefined
/** Lo que toca después del descanso (para decirlo en voz alta). */
let nextLabel: string | undefined
let audio: AudioContext | undefined
let scheduled: { nodes: OscillatorNode[]; at: number } | undefined
/** Si se amplió el descanso, los siguientes del entrenamiento se abren ya en grande. */
let preferBig = false

const SAVED = 'serix-rest'

function set(next: TimerState) {
  const hadRest = !!state.endAt
  const prevEnd = state.endAt
  state = next
  // El descanso en curso se recuerda: si el móvil cierra la app (al cambiar a la música) o se recarga,
  // la cuenta atrás sigue donde iba en vez de desaparecer.
  try {
    if (next.endAt) localStorage.setItem(SAVED, JSON.stringify({ endAt: next.endAt, total: next.total, next: nextLabel, setId: restSetId, eff: effortApplied }))
    // Solo se borra si este descanso era de esta pestaña: cerrar el aviso «Descanso terminado» aquí no debe parar el que otra pestaña
    // acaba de empezar (el borrado le llega por «storage» y lo paraba sin pitido).
    else if (hadRest) {
      // Y solo si lo guardado sigue siendo el de esta pestaña: una pestaña oculta con la cuenta vieja no borra el descanso nuevo de otra.
      const stored = Number(JSON.parse(localStorage.getItem(SAVED) ?? 'null')?.endAt)
      if (!Number.isFinite(stored) || stored === prevEnd) localStorage.removeItem(SAVED)
    }
  } catch { /* sin almacenamiento: solo se pierde al recargar */ }
  listeners.forEach((l) => l())
}

export function useRestTimer(): TimerState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

/** Hora de fin del descanso en curso. */
export const restEndAt = () => state.endAt

const soundOn = () => getData().settings.restSound
/** Aviso con la pantalla bloqueada (Android), si está activado en Perfil. */
const lockScreenOn = () => getData().settings.lockScreenAlert === true

function syncLockScreen() {
  if (!lockScreenOn()) return
  if (state.endAt) {
    showRestOnLockScreen(state.endAt, state.total, { onAdd: addRest, onSkip: stopRest })
    void scheduleRestNotification(state.endAt)
  } else clearRestFromLockScreen()
}

/**
 * Crea el contexto de audio por adelantado (al abrir el entrenamiento, cuando el móvil está libre):
 * crearlo cuesta y, si se hace al marcar la primera serie, ese toque se nota lento. Nace suspendido;
 * unlockAudio lo activa en el primer toque.
 */
export function prepareAudio() {
  try {
    audio ??= new AudioContext()
  } catch {
    /* sin audio */
  }
}

/**
 * Debe llamarse desde un gesto del usuario: iOS solo deja sonar audio web tras una interacción.
 * Reactiva el audio si está suspendido o «interrumpido» (iOS, tras una llamada o al volver de otra
 * app) y reproduce un instante de silencio, que en algunas versiones de iOS es lo que lo desbloquea.
 */
export function unlockAudio() {
  try {
    audio ??= new AudioContext()
    if (audio.state !== 'running') void audio.resume()
    const silence = audio.createBufferSource()
    silence.buffer = audio.createBuffer(1, 1, 22050)
    silence.connect(audio.destination)
    silence.start(0)
  } catch {
    /* sin audio */
  }
}

/** Tres tonos cortos (el último más agudo) a partir del instante indicado del reloj de audio. */
function tones(at: number): OscillatorNode[] {
  const ctx = audio!
  return [0, 0.25, 0.5].map((offset, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = i === 2 ? 1320 : 880
    gain.gain.setValueAtTime(0.0001, at + offset)
    gain.gain.exponentialRampToValueAtTime(0.6, at + offset + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + offset + 0.18)
    osc.connect(gain).connect(ctx.destination)
    osc.start(at + offset)
    osc.stop(at + offset + 0.2)
    return osc
  })
}

function cancelBeep() {
  for (const node of scheduled?.nodes ?? []) {
    try {
      node.stop()
    } catch {
      /* ya parado */
    }
  }
  scheduled = undefined
}

function scheduleBeep(seconds: number) {
  cancelBeep()
  if (!audio || !soundOn()) return
  try {
    const at = audio.currentTime + seconds
    scheduled = { nodes: tones(at), at }
  } catch {
    scheduled = undefined
  }
}

/** Tonos de los temporizadores de intervalos: «tic» en la cuenta atrás, «ya» al cambiar de tramo y «fin»; y «win» al terminar un entreno. */
export function playTone(kind: 'tick' | 'go' | 'end' | 'win') {
  if (!audio || !soundOn()) return
  if (audio.state !== 'running') void audio.resume()
  try {
    const ctx = audio
    const notes = kind === 'tick' ? [[660, 0, 0.09]] : kind === 'go' ? [[990, 0, 0.35]]
      // «win»: arpegio ascendente de do mayor al terminar el entreno.
      : kind === 'win' ? [[523, 0, 0.2], [659, 0.15, 0.2], [784, 0.3, 0.2], [1047, 0.45, 0.7]]
      : [[880, 0, 0.2], [880, 0.28, 0.2], [1320, 0.56, 0.45]]
    for (const [freq, offset, length] of notes) {
      const at = ctx.currentTime + 0.03 + offset
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(0.6, at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
      osc.connect(gain).connect(ctx.destination)
      osc.start(at)
      osc.stop(at + length + 0.02)
    }
  } catch {
    /* sin audio */
  }
}

/** Toca el pitido ya (prueba desde Perfil o si el programado no llegó a sonar). */
export function playBeep() {
  if (!audio) return
  if (audio.state !== 'running') void audio.resume()
  try {
    tones(audio.currentTime + 0.05)
  } catch {
    /* sin audio */
  }
}

/** Botón «Probar pitido»: se llama desde un toque, así que también desbloquea el audio. */
export function testBeep() {
  unlockAudio()
  playBeep()
}

/** Pasado este tiempo desde el final del descanso, avisar ya no sirve: se cierra sin sonido. */
const LATE_MS = 30000

function finish() {
  const endAt = state.endAt
  // Una sola vez por descanso: al volver a la app lo cierra visibilitychange y el setTimeout atrasado llegaba
  // después (doble pitido, doble vibración y «Descanso terminado» dos veces).
  if (!endAt) return
  clearTimeout(finishTimeout)
  clearTimeout(voiceTimeout)
  // ¿Sonó ya el pitido programado? Si el audio estuvo suspendido, su reloj se paró y no sonó.
  const played = scheduled && audio?.state === 'running' && audio.currentTime >= scheduled.at - 0.05
  if (!played) {
    cancelBeep()
    if (soundOn()) playBeep()
  }
  scheduled = undefined
  set({ total: 0, finishedAt: Date.now(), big: state.big })
  navigator.vibrate?.([200, 100, 200])
  clearRestFromLockScreen()
  speak(nextLabel ? t(`Descanso terminado. Siguiente: ${nextLabel}`, `Rest is over. Next: ${nextLabel}`) : t('Descanso terminado', 'Rest is over'))
  // Con la app a la vista basta el aviso en pantalla; si no (móvil bloqueado), notificación.
  if (endAt) notePageFinish(endAt)
  if (lockScreenOn() && endAt && document.visibilityState === 'hidden') void notifyRestDone(endAt)
}

function schedule() {
  clearTimeout(finishTimeout)
  clearTimeout(voiceTimeout)
  if (!state.endAt) return
  const ms = Math.max(0, state.endAt - Date.now())
  finishTimeout = setTimeout(finish, ms)
  if (ms > 11000) voiceTimeout = setTimeout(() => speak(t('Quedan 10 segundos', '10 seconds left')), ms - 10000)
  scheduleBeep(ms / 1000)
  syncLockScreen()
}

// MARK: Descanso según el esfuerzo

/** Serie que inició el descanso en curso y cuánto se ha ajustado ya por su RPE. */
let restSetId: string | undefined
let effortApplied = 0

/**
 * Segundos de más (o de menos) según el esfuerzo de la serie: al límite (RPE 9,5–10) +30 s, RPE 9
 * +15 s y si sobró fuerza (RPE 7 o menos) −15 s. Descansos muy cortos (menos de 45 s) no se tocan.
 */
export function effortRestDelta(rpe: number | undefined, base: number): number {
  if (rpe === undefined || base < 45) return 0
  if (rpe >= 9.5) return 30
  if (rpe >= 9) return 15
  if (rpe <= 7) return -15
  return 0
}

/**
 * Ajusta el descanso en curso al RPE de la serie que lo empezó. Si se cambia el RPE se aplica solo la
 * diferencia. Devuelve el ajuste total, o `undefined` si no se tocó (otro descanso, ya terminado o
 * desactivado en Perfil).
 */
export function adjustRestForEffort(setId: string, rpe: number | undefined, base: number): number | undefined {
  if (getData().settings.effortRestOff || !state.endAt || restSetId !== setId) return undefined
  const delta = effortRestDelta(rpe, base) - effortApplied
  if (!delta) return undefined
  effortApplied += delta
  // Si bajarlo agota lo que quedaba, el descanso termina como cualquiera (con su aviso), no se corta en silencio.
  if (delta < 0 && state.endAt + delta * 1000 <= Date.now()) finish()
  else addRest(delta)
  return effortApplied
}

/**
 * @param next lo que toca después (ejercicio y serie), para el aviso por voz
 * @param setId la serie que acaba de terminar (para ajustar el descanso a su RPE)
 */
export function startRest(seconds: number, next?: string, setId?: string) {
  if (seconds <= 0) return
  nextLabel = next
  restSetId = setId
  effortApplied = 0
  unlockAudio()
  set({ endAt: Date.now() + seconds * 1000, total: seconds * 1000, big: preferBig })
  schedule()
}

export function addRest(seconds: number) {
  if (!state.endAt) return
  const endAt = state.endAt + seconds * 1000
  // Retroceder hasta agotarlo termina como cualquier descanso (con su aviso); alargarlo no puede agotarlo.
  if (endAt <= Date.now()) return seconds < 0 ? finish() : stopRest()
  set({ ...state, endAt, total: Math.max(state.total + seconds * 1000, endAt - Date.now()) })
  schedule()
}

/** Al desmarcar una serie se para el descanso que ella había empezado (antes seguía corriendo). */
export function stopRestFor(setId: string) {
  if (state.endAt && restSetId === setId) stopRest()
}

export function stopRest() {
  clearTimeout(finishTimeout)
  clearTimeout(voiceTimeout)
  cancelBeep()
  set({ total: 0 })
  clearRestFromLockScreen()
  // Siempre: el aviso pudo programarse antes de desactivarlo en Perfil.
  void cancelRestNotification()
}

/** Amplía o reduce la cuenta atrás (y lo recuerda para los siguientes descansos). */
export function setRestBig(on: boolean) {
  preferBig = on
  set({ ...state, big: on })
}

/** Al terminar el entrenamiento se vuelve a la barra normal. */
export function resetRestView() {
  preferBig = false
  stopRest()
}

/** Oculta el aviso de «descanso terminado». */
export function dismissRestDone() {
  if (state.finishedAt) set({ ...state, finishedAt: undefined })
}

// Al volver a la app, si el descanso ya terminó mientras estaba en segundo plano, se cierra.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return
  // Si acabó hace rato (desbloqueas el móvil minutos después), no suena ni habla con retraso: se cierra en silencio.
  if (state.endAt && state.endAt <= Date.now()) { if (Date.now() - state.endAt > LATE_MS) stopRest(); else finish() }
  // Un descanso que llegó de otra pestaña mientras esta estaba oculta no se programó: sin esto se quedaba en «0:00» sin aviso.
  else if (state.endAt) schedule()
  void clearRestNotification()
})

// Con la app abierta en dos pestañas, el descanso va igual en las dos: parar o cambiar el tiempo en una lo refleja la otra (el evento
// «storage» solo llega a la otra pestaña, así que no hay bucle). Sin esto, la que se recargaba restauraba un descanso ya parado.
/** Lo que se hace al llegar el evento «storage» de otra pestaña (exportado para probarlo). */
export function syncRestFromStorage(e: { key: string | null; newValue: string | null }) {
  if (e.key !== SAVED) return
  if (!e.newValue) {
    if (state.endAt) { clearTimeout(finishTimeout); clearTimeout(voiceTimeout); cancelBeep(); clearRestFromLockScreen(); state = { total: 0 }; listeners.forEach((l) => l()) }
    return
  }
  try {
    const saved = JSON.parse(e.newValue) as { endAt?: number; total?: number; next?: string; setId?: string; eff?: number }
    if (!saved.endAt || !saved.total || saved.endAt <= Date.now() || saved.endAt === state.endAt) return
    nextLabel = saved.next
    restSetId = saved.setId
    effortApplied = typeof saved.eff === 'number' ? saved.eff : 0
    state = { ...state, endAt: saved.endAt, total: saved.total }
    listeners.forEach((l) => l())
    // Solo suena la pestaña que se ve: dos pitidos a la vez no.
    if (document.visibilityState === 'visible') schedule()
  } catch { /* dato roto: se ignora */ }
}
if (typeof addEventListener === 'function') addEventListener('storage', syncRestFromStorage)

// Descanso que seguía en marcha al cerrar o recargar la app.
try {
  const saved = JSON.parse(localStorage.getItem(SAVED) ?? 'null') as { endAt?: number; total?: number; next?: string; setId?: string; eff?: number } | null
  if (saved?.endAt && saved.endAt > Date.now() + 1000 && saved.total) {
    nextLabel = saved.next
    restSetId = saved.setId
    // Lo ya aplicado por el esfuerzo: si se cambia el RPE tras recargar, solo se suma la diferencia (no otra vez todo).
    effortApplied = typeof saved.eff === 'number' ? saved.eff : 0
    set({ endAt: saved.endAt, total: saved.total })
    // Tras recargar no hay contexto de audio ni gesto que lo active: sin esto el pitido del final no sonaba hasta
    // tocar la pantalla. Se crea ya y se desbloquea con el primer toque.
    prepareAudio()
    for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, unlockAudio, { once: true, capture: true })
    schedule()
  } else if (saved) localStorage.removeItem(SAVED)
} catch { /* sin almacenamiento o dato roto: no hay descanso que recuperar */ }
