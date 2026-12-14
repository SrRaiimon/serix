// Pantallas a medias que no se pueden perder con una recarga (un Tabata, un EMOM o un AMRAP en marcha: su cuenta no se guarda).
// El service worker nuevo espera mientras haya alguna; al terminar, la recarga llega en el siguiente cambio de pestaña.
let held = 0

/** Marca una pantalla a medias; devuelve lo que la libera (para el cleanup de un efecto). */
export function holdReload(): () => void {
  held++
  let released = false
  return () => { if (!released) { released = true; held-- } }
}

export const reloadHeld = () => held > 0
