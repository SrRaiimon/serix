import { locale } from './i18n'
import { getData } from './store'

// Avisos por voz con la voz del propio móvil (Web Speech API: sin conexión ni servicios externos).

export const voiceSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window

// Chrome carga la lista de voces en segundo plano y la primera vez devuelve una vacía: el primer aviso salía
// con la voz por defecto (en ordenador, una «Google …» que se genera en un servidor). Pedirla ya la carga.
if (voiceSupported()) speechSynthesis.getVoices()

let pendingSpeak: ReturnType<typeof setTimeout> | undefined

/** Dice el texto si los avisos por voz están activados (corta lo que estuviera diciendo). */
export function speak(text: string, force = false) {
  if (!voiceSupported() || (!force && !getData().settings.voice)) return
  try {
    // Si algo está sonando, se corta; Chrome pierde el aviso si el speak llega en el mismo instante que el cancel.
    const busy = speechSynthesis.speaking || speechSynthesis.pending
    if (busy) speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = locale()
    // Una voz del propio móvil si la hay: algunas (las «Google …» de Chrome) se generan en un servidor y el
    // texto saldría del móvil.
    const lang = u.lang.slice(0, 2).toLowerCase()
    // La del mismo idioma y región si la hay (pt-PT antes que pt-BR).
    const voices = speechSynthesis.getVoices().filter((v) => v.localService)
    const local = voices.find((v) => v.lang.toLowerCase().replace('_', '-') === u.lang.toLowerCase().replace('_', '-')) ?? voices.find((v) => v.lang.toLowerCase().startsWith(lang))
    if (local) u.voice = local
    u.rate = 1.05
    // Un solo aviso pendiente: si llega otro antes de los 60 ms, sustituye al anterior (si no, se solapaban).
    clearTimeout(pendingSpeak)
    if (busy) pendingSpeak = setTimeout(() => speechSynthesis.speak(u), 60)
    else speechSynthesis.speak(u)
  } catch {
    /* sin voz */
  }
}
