import { useEffect, useMemo, useState } from 'react'

const COLORS = ['var(--accent)', 'var(--gold)', '#ff5d73', '#4cc9f0', '#7bdc6a', '#b388ff']
const PIECES = 48
const SHOW_MS = 4200

/**
 * Lluvia de confeti al terminar el entreno. Son trozos de CSS (sin canvas ni librerías) que caen una sola vez y
 * se quitan solos. Con «reducir movimiento» no se dibuja nada: la regla global solo acorta las animaciones y
 * dejaría el confeti quieto encima del resumen.
 */
export function Confetti() {
  const [on, setOn] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (!on) return
    const id = setTimeout(() => setOn(false), SHOW_MS)
    return () => clearTimeout(id)
  }, [on])
  const pieces = useMemo(
    () => Array.from({ length: PIECES }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.9,
      fall: 2.4 + Math.random() * 1.4,
      drift: Math.round((Math.random() - 0.5) * 120),
      spin: Math.round(360 + Math.random() * 720),
      color: COLORS[i % COLORS.length],
      round: i % 3 === 0,
    })),
    [],
  )
  if (!on) return null
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <i key={i} className={p.round ? 'confetti-piece round' : 'confetti-piece'}
          style={{ left: `${p.left}%`, background: p.color, animationDelay: `${p.delay}s`, animationDuration: `${p.fall}s`, '--confetti-drift': `${p.drift}px`, '--confetti-spin': `${p.spin}deg` } as React.CSSProperties} />
      ))}
    </div>
  )
}
