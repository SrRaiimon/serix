import { useEffect, useRef } from 'react'

const COLORS = ['var(--accent)', 'var(--gold)', '#ff5d73', '#4cc9f0', '#7bdc6a', '#b388ff', '#ffffff']
// Con récord, más confeti y más dorado.
const GOLDS = ['var(--gold)', '#ffd76a', '#fff1c2', 'var(--accent)']
const GRAVITY = 1500 // px/s²
const DRAG = 1.3 // el aire frena la subida, como en un cañón de confeti
const STEPS = 18

const rand = (a: number, b: number) => a + Math.random() * (b - a)

/**
 * Celebración al terminar el entreno: dos cañones de confeti que disparan desde las esquinas de abajo y una
 * lluvia suave desde arriba. Son trozos de CSS animados con la API de animaciones (sin canvas ni librerías) que
 * se quitan solos. Con «reducir movimiento» no se dibuja nada: la regla global solo acorta las animaciones y
 * dejaría el confeti quieto encima del resumen.
 */
export function Confetti({ big = false }: { big?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const w = el.clientWidth
    const h = el.clientHeight
    const palette = big ? GOLDS : COLORS
    const finished: Promise<unknown>[] = []
    const piece = (x: number, y: number) => {
      const i = document.createElement('i')
      i.className = Math.random() < 0.3 ? 'confetti-piece round' : 'confetti-piece'
      i.style.background = palette[Math.floor(Math.random() * palette.length)]
      i.style.left = `${x}px`
      i.style.top = `${y}px`
      el.appendChild(i)
      return i
    }
    const run = (i: HTMLElement, frames: Keyframe[], ms: number, delay: number) => {
      const a = i.animate(frames, { duration: ms, delay, easing: 'linear', fill: 'both' })
      finished.push(a.finished.catch(() => undefined))
    }
    // Cañones: salen hacia arriba y hacia dentro, suben frenando y caen con la gravedad.
    for (const side of [-1, 1]) {
      const ox = side < 0 ? w * 0.04 : w * 0.96
      const oy = h * 0.78
      for (let n = 0; n < (big ? 52 : 34); n++) {
        const ang = ((-62 - rand(-22, 22)) * Math.PI) / 180
        const speed = rand(620, 1150)
        const vx = Math.cos(ang) * speed * -side
        const vy = Math.sin(ang) * speed
        const ms = rand(2300, 3300)
        const spin = rand(-900, 900)
        const frames: Keyframe[] = []
        for (let s = 0; s <= STEPS; s++) {
          const f = s / STEPS
          const t = (f * ms) / 1000
          const k = (1 - Math.exp(-DRAG * t)) / DRAG
          frames.push({
            transform: `translate(${vx * k}px, ${vy * k + 0.5 * GRAVITY * t * t * 0.45}px) rotate(${spin * f}deg) scale(${1 - f * 0.25})`,
            opacity: f > 0.78 ? 1 - (f - 0.78) / 0.22 : 1,
          })
        }
        run(piece(ox, oy), frames, ms, rand(0, 160))
      }
    }
    // Lluvia: cae despacio desde arriba, balanceándose, un poco después de los cañones.
    for (let n = 0; n < (big ? 50 : 36); n++) {
      const sway = rand(-60, 60)
      const ms = rand(2600, 4000)
      run(piece(rand(0, w), -20), [
        { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${sway}px, ${h * 0.5}px) rotate(${rand(200, 500)}deg)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${-sway * 0.5}px, ${h + 30}px) rotate(${rand(500, 900)}deg)`, opacity: 0 },
      ], ms, rand(350, 1500))
    }
    let cancelled = false
    void Promise.all(finished).then(() => { if (!cancelled) el.replaceChildren() })
    return () => { cancelled = true; el.replaceChildren() }
  }, [])
  return <div ref={box} className="confetti" aria-hidden="true" />
}
