import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { RotateNotice } from './components/RotateNotice'
import { registerServiceWorker } from './lib/pwa'
import { flushPending, refreshFromDisk } from './lib/store'
import { installTapGuard } from './lib/tapGuard'
import './styles.css'

registerServiceWorker()
installTapGuard()

// Guarda al pasar a segundo plano (en móvil el navegador puede cerrar la app sin avisar), pero solo si hay
// cambios: una pestaña que no ha tocado nada no debe escribir su copia, quizá vieja. Al volver, relee por
// si otra pestaña guardó mientras esta estaba dormida.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') void flushPending()
  else void refreshFromDisk()
})

// Al recargar o cerrar se intenta escribir lo pendiente; no está garantizado si se cierra en el mismo instante.
window.addEventListener('pagehide', () => void flushPending())

// ¿Se navega con teclado? Solo entonces el título que recibe el foco al cambiar de pantalla enseña su anillo (styles.css).
document.addEventListener('keydown', (e) => { if (e.key === 'Tab') document.documentElement.dataset.kb = '1' }, true)
document.addEventListener('pointerdown', () => { delete document.documentElement.dataset.kb }, true)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {/* Fuera de App: tiene varias ramas (carga, onboarding, error) y el aviso vale en todas. */}
    <RotateNotice />
  </StrictMode>,
)
