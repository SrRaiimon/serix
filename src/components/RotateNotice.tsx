import { Overlay, useCover } from './ui'
import { Smartphone } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { t } from '../lib/i18n'

/**
 * Serix se usa en vertical. El manifiesto ya lo pide (`orientation: portrait`) y `lock` lo intenta, pero iPhone
 * y los navegadores normales los ignoran: ahí, con el móvil tumbado, se tapa la app con un aviso para girarlo.
 * Se mira el tamaño y el giro de la pantalla del aparato (no el de la ventana): con el teclado abierto en vertical
 * la ventana queda más ancha que alta y se confundiría con estar tumbado. Los ordenadores y tabletas, que sí
 * se usan en horizontal, no lo ven: hace falta puntero táctil (una ventana de ordenador de 960 × 540 también es
 * «de lado corto menor de 600») y el lado corto de la pantalla no llega a 600 px (las tabletas pequeñas miden justo 600). Se puede cerrar: quien lleva el
 * móvil fijado en horizontal (soporte, silla de ruedas) tiene que poder usar la app (WCAG 1.3.4).
 */
const isPhone = () => window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600
const isLandscape = () => (screen.orientation?.type ? screen.orientation.type.startsWith('landscape') : screen.width > screen.height)

export function RotateNotice() {
  const [flat, setFlat] = useState(() => isPhone() && isLandscape())
  // Cerrado vale hasta que se vuelve a poner en vertical o se abre la app otra vez.
  const [closed, setClosed] = useState(false)
  useEffect(() => {
    // Donde se puede (Android instalada), se bloquea el giro; en el resto da error y no pasa nada.
    void (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('portrait')?.catch(() => undefined)
    const check = () => setFlat(isPhone() && isLandscape())
    screen.orientation?.addEventListener?.('change', check)
    window.addEventListener('orientationchange', check)
    window.addEventListener('resize', check)
    return () => {
      screen.orientation?.removeEventListener?.('change', check)
      window.removeEventListener('orientationchange', check)
      window.removeEventListener('resize', check)
    }
  }, [])
  useEffect(() => { if (!flat) setClosed(false) }, [flat])
  if (!flat || closed) return null
  return <Notice onClose={() => setClosed(true)} />
}

function Notice({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  useCover(box)
  return (
    <Overlay>
    <div ref={box} tabIndex={-1} className="rotate-notice" role="alertdialog" aria-modal="true" aria-label={t('Gira el móvil', 'Rotate your phone')}>
      <Smartphone size={56} aria-hidden="true" className="rotate-icon" />
      <strong>{t('Gira el móvil', 'Rotate your phone')}</strong>
      <span>{t('Serix se usa en vertical.', 'Serix works in portrait.')}</span>
      <button className="btn small secondary" onClick={onClose}>{t('Seguir en horizontal', 'Continue in landscape')}</button>
    </div>
    </Overlay>
  )
}
