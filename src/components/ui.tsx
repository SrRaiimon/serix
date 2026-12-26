import { ChevronLeft, ChevronRight, Minus, Plus, Trophy, type LucideIcon } from 'lucide-react'
import { createContext, Fragment, useContext, useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import type { Catalog } from '../lib/catalog'
import { createPortal } from 'react-dom'
import { back } from '../lib/router'
import { MuscleThumb } from './MuscleMap'
import { t } from '../lib/i18n'
import { release, silence } from '../lib/inertStack'

// Bloqueo de desplazamiento compartido por hojas y entrenamiento, con contador para que cerrar una
// hoja dentro del entrenamiento no lo libere. Solo overflow:hidden en html y body: fijar el body con
// position:fixed y top negativo descuadra en iPhone dónde caen los toques en las capas superpuestas
// (se toca un botón y responde otro elemento de más arriba).
let locks = 0
export function useScrollLock() {
  useEffect(() => {
    if (locks++ === 0) document.documentElement.classList.add('scroll-locked')
    return () => {
      if (--locks === 0) document.documentElement.classList.remove('scroll-locked')
    }
  }, [])
}

/**
 * Dibuja una capa fija (hoja, menú, barra) directamente en <body>. En iPhone, un elemento
 * position:fixed dentro de un contenedor con desplazamiento propio (la pantalla del entrenamiento)
 * recibe los toques desplazados tanto como se haya bajado en ese contenedor.
 */
export function Overlay({ children }: { children: ReactNode }) {
  return createPortal(children, document.body)
}

export const CatalogContext = createContext<Catalog | null>(null)

export function useCatalog(): Catalog {
  const catalog = useContext(CatalogContext)
  if (!catalog) throw new Error(t('Catálogo no cargado', 'Catalog not loaded'))
  return catalog
}

export function LargeTitle({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="large-title">
      <div className="grow">
        {subtitle && <p className="subtitle">{subtitle}</p>}
        <h1>{title}</h1>
      </div>
      {actions && <div className="row">{actions}</div>}
    </header>
  )
}

/** Barra superior de pantallas secundarias y hojas. */
export function NavBar({ title, left, right, showBack, sheet }: { title?: string; left?: ReactNode; right?: ReactNode; showBack?: boolean; sheet?: boolean }) {
  // En una hoja el encabezado principal sigue siendo el de la pantalla de detrás: la hoja usa h2 (con dos h1 se leían dos «títulos»).
  const Heading = sheet ? 'h2' : 'h1'
  return (
    <div className="nav-bar">
      <div className="left">
        {showBack && (
          <button className="nav-btn" onClick={back}>
            <ChevronLeft size={24} strokeWidth={2.4} /> {t('Atrás', 'Back')}
          </button>
        )}
        {left}
      </div>
      {/* El título de la pantalla es su encabezado principal (lectores de pantalla). */}
      {title ? <Heading className="title">{title}</Heading> : <div className="title" />}
      <div className="right">{right}</div>
    </div>
  )
}

export function Card({ title, children, className = '' }: { title?: ReactNode; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {title && (
        <h2 className="card-title">
          {title}
        </h2>
      )}
      {children}
    </section>
  )
}

export function Tile({ value, label, icon: Icon, tint = 'var(--text-2)', alt }: { value: ReactNode; label: string; icon?: LucideIcon; tint?: string; alt?: boolean }) {
  return (
    <div className={`tile ${alt ? 'alt' : ''}`}>
      {Icon && <Icon size={18} color={tint} />}
      <div className="value">{value}</div>
      <div className="label">{label}</div>
    </div>
  )
}

/** Cifras grandes en banda, separadas por líneas de 1 px (sin cajas ni iconos). */
export function StatBand({ items, celebrate }: { items: { value: ReactNode; label: string }[]; celebrate?: boolean }) {
  return (
    <div className={`stat-band ${items.length === 3 ? 'three' : ''} ${celebrate ? 'celebrate' : ''}`}>
      {items.map((x) => <div key={x.label}><strong>{x.value}</strong><span>{x.label}</span></div>)}
    </div>
  )
}

export function Chip({ label, icon: Icon, active, onClick, ariaLabel }: { label: string; icon?: LucideIcon; active?: boolean; onClick: (e: MouseEvent<HTMLButtonElement>) => void; ariaLabel?: string }) {
  return (
    <button className={`chip ${active ? 'active' : ''}`} onClick={onClick} aria-label={ariaLabel} aria-pressed={active ?? false}>
      {Icon && <Icon size={15} />} {label}
    </button>
  )
}

export function Tag({ children, accent }: { children: ReactNode; accent?: boolean }) {
  return <span className={`tag ${accent ? 'accent' : ''}`}>{children}</span>
}

export function Empty({ icon: Icon, title, message, action }: { icon: LucideIcon; title: string; message: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <Icon size={44} />
      <h2>{title}</h2>
      <p className="muted" style={{ margin: 0 }}>{message}</p>
      {action}
    </div>
  )
}

export function Row({ icon: Icon, label, detail, onClick, chevron = true, className = '', stacked, children }: {
  icon?: LucideIcon
  label?: ReactNode
  detail?: ReactNode
  onClick?: () => void
  chevron?: boolean
  className?: string
  /** El detalle siempre bajo el nombre (para valores largos, que si no caen descolocados). */
  stacked?: boolean
  children?: ReactNode
}) {
  const content = (
    <>
      {Icon && <Icon size={20} color={className.includes('danger') ? 'var(--red-text)' : className.includes('accent') ? 'var(--text)' : 'var(--text-2)'} />}
      {children ?? <span className="grow">{label}{stacked && detail !== undefined && <span className="row-sub small muted">{detail}</span>}</span>}
      {!stacked && detail !== undefined && <span className="muted">{detail}</span>}
      {onClick && chevron && <ChevronRight size={18} className="chevron" />}
    </>
  )
  return onClick ? (
    <button className={`list-row ${className}`} onClick={onClick}>{content}</button>
  ) : (
    <div className={`list-row ${className}`}>{content}</div>
  )
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  // Si las pestañas se desplazan (pantalla estrecha), la elegida queda a la vista también al volver a la pantalla.
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = bar.current
    const active = el?.querySelector<HTMLElement>('.active')
    if (!el || !active || el.scrollWidth <= el.clientWidth) return
    const { offsetLeft: left, offsetWidth: width } = active
    if (left < el.scrollLeft || left + width > el.scrollLeft + el.clientWidth) el.scrollLeft = left - (el.clientWidth - width) / 2
  }, [value])
  return (
    <div ref={bar} className={`segmented ${options.length >= 4 ? 'many' : ''}`}>
      {options.map((o) => (
        <button key={o.value} className={o.value === value ? 'active' : ''} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          <span className="seg-label">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

export function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="stepper">
      <span className="tiny muted">{label}</span>
      <div className="control">
        <button disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`${t('Menos', 'Less')} ${label}`}><Minus size={15} strokeWidth={3} /></button>
        <span>{value}</span>
        <button disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`${t('Más', 'More')} ${label}`}><Plus size={15} strokeWidth={3} /></button>
      </div>
    </div>
  )
}

// Las figuras van en el mismo trozo que la animación de la ficha: se cargan aparte para no pesar en el
// arranque y, mientras llegan (o si no hay conexión la primera vez), se ve el mapa muscular.
type FigureModule = typeof import('./MoveFigure')
let figureModule: FigureModule | undefined
let figureLoading: Promise<FigureModule> | undefined
function useFigureModule() {
  const [mod, setMod] = useState(figureModule)
  useEffect(() => {
    if (mod) return
    let alive = true
    figureLoading ??= import('./MoveFigure')
    figureLoading.then((m) => { figureModule = m; if (alive) setMod(m) }, () => { figureLoading = undefined })
    return () => { alive = false }
  }, [mod])
  return mod
}

export function Thumb({ exerciseId, size = 56 }: { exerciseId: string; size?: number }) {
  const catalog = useCatalog()
  const figures = useFigureModule()
  const exercise = catalog.get(exerciseId)
  if (!exercise) return <div className="thumb" style={{ width: size, height: size }} />
  if (figures?.hasFigure(exercise.id)) return <figures.FigureThumb exercise={exercise} size={size} />
  return <MuscleThumb exercise={exercise} size={size} />
}

// Pila de hojas abiertas: Escape y Atrás cierran solo la de arriba; lo de detrás queda inerte.
const dialogStack: object[] = []
const dialogPops = new WeakSet<PopStateEvent>()
let pendingDialog: string | undefined
const historyLayers = new Map<string, { active: boolean; parent?: string }>()
let pruningHistory = false
// Al terminar se desmontan a la vez el entreno y su confirmación: se retiran ambas entradas.
function pruneHistory() {
  if (pruningHistory) return
  let id = history.state?.serixDialog as string | undefined
  let steps = 0
  while (id && historyLayers.has(id) && !historyLayers.get(id)!.active) {
    steps++
    id = historyLayers.get(id)!.parent
  }
  if (steps) {
    pruningHistory = true
    window.addEventListener('popstate', () => { pruningHistory = false }, { once: true })
    history.go(-steps)
  }
}

let liveRegion: HTMLElement | undefined
/**
 * La zona de avisos, creada vacía al cargar la app (no con el primer aviso: VoiceOver en iOS no lee el primer cambio
 * de una zona recién puesta).
 */
function liveZone(): HTMLElement | undefined {
  if (!liveRegion && typeof document !== 'undefined') {
    liveRegion = document.createElement('div')
    liveRegion.className = 'sr-only'
    liveRegion.setAttribute('role', 'status')
    document.body.append(liveRegion)
  }
  return liveRegion
}
if (typeof document !== 'undefined') liveZone()
let queued: string[] = []
/**
 * Lo dice el lector de pantalla. Lo pedido a la vez se junta: el aviso de «Deshacer» pisaba el resultado.
 * Una sola zona fija, colgada de body y fuera de lo que una hoja vuelve inerte;
 * se vacía y se escribe en otro turno para que se anuncie aunque el texto se repita (o la zona sea nueva).
 */
export function announce(text: string) {
  const region = liveZone()
  if (!region) return
  if (!queued.length) {
    region.textContent = ''
    setTimeout(() => { region.textContent = queued.join(' '); queued = [] }, 60)
  }
  if (!queued.includes(text)) queued.push(text)
}

/**
 * Un aviso que aparece con su texto ya puesto: como `role="status"` nacía lleno y muchos lectores no lo decían,
 * se anuncia desde la zona fija al aparecer o cambiar.
 */
export function Status({ as: Tag = 'div', ...props }: { as?: 'div' | 'p' | 'span' } & React.HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null)
  const said = useRef('')
  useEffect(() => {
    const text = ref.current?.textContent?.trim() ?? ''
    if (text && text !== said.current) announce(text)
    said.current = text
  })
  return <Tag ref={ref as React.Ref<never>} {...props} />
}

// Historial compartido: Atrás cierra solo la última capa abierta, sin perder el entreno.
/** `onClose` devuelve 'keep' cuando no cierra (pregunta antes): la capa recupera la entrada que Atrás se llevó. */
export type CloseResult = void | 'keep'
export function useBackLayer(onClose: () => CloseResult) {
  const close = useRef(onClose)
  close.current = onClose
  const id = useId()
  const entry = useRef({ active: false, entered: false, parent: undefined as string | undefined })
  useEffect(() => {
    const token = entry.current
    token.active = true
    historyLayers.set(id, token)
    dialogStack.push(token)
    // StrictMode reutiliza la entrada: su desmontaje de prueba no debe añadir ni consumir historial.
    if (!token.entered) {
      // Si otra hoja acaba de cerrarse, el editor nuevo ocupa su entrada, no deja una muerta debajo.
      if (pendingDialog && history.state?.serixDialog === pendingDialog) {
        token.parent = historyLayers.get(pendingDialog)?.parent
        history.replaceState({ serixDialog: id }, '')
        pendingDialog = undefined
      } else {
        token.parent = history.state?.serixDialog
        history.pushState({ serixDialog: id }, '')
      }
      token.entered = true
    }
    if (pendingDialog === id) pendingDialog = undefined
    const onPop = (e: PopStateEvent) => {
      if (dialogPops.has(e) || dialogStack[dialogStack.length - 1] !== token || e.state?.serixDialog === id) return
      // Marcar antes de cerrar: aunque se desmonte ya, la hoja inferior no consume este mismo Atrás.
      dialogPops.add(e)
      if (close.current() === 'keep') {
        history.pushState({ serixDialog: id }, '')
        return
      }
      queueMicrotask(pruneHistory)
    }
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      token.active = false
      if (history.state?.serixDialog === id) pendingDialog = id
      dialogStack.splice(dialogStack.indexOf(token), 1)
      queueMicrotask(() => {
        // Si onClose navegó, la entrada actual ya es otra: no deshacer esa navegación.
        if (!token.active && pendingDialog === id) {
          pendingDialog = undefined
          pruneHistory()
        }
      })
    }
  }, [id])
  return entry.current
}

// La accesibilidad de las hojas se conserva separada del historial de las pantallas completas.
export function useDialog(ref: React.RefObject<HTMLElement | null>, onClose: () => CloseResult) {
  const close = useRef(onClose)
  close.current = onClose
  const token = useBackLayer(onClose)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    // Todo lo que hay en body salvo esta hoja (la app y otra hoja de debajo) queda inerte mientras está abierta.
    let top: Element | null = ref.current
    while (top && top.parentElement !== document.body) top = top.parentElement
    // La zona de avisos del lector (announce) nunca: un aviso con la hoja abierta también se tiene que oír.
    const silenced = silence(document.body.children, (el) => el === top || el === liveRegion)
    // A la hoja misma (no al primer campo: en el móvil abriría el teclado): el lector anuncia su título y el
    // siguiente Tab ya va a su primer control.
    ref.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dialogStack[dialogStack.length - 1] === token) {
        e.stopPropagation()
        close.current()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      release(silenced)
      if (before?.isConnected) before.focus({ preventScroll: true })
    }
  }, [ref, token])
}

/** Para lo que tapa la app sin ser una hoja: lo de detrás queda inerte, el foco entra y al cerrar vuelve. */
export function useCover(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    let top: Element | null = ref.current
    while (top && top.parentElement !== document.body) top = top.parentElement
    const silenced = silence(document.body.children, (el) => el === top || el === liveRegion)
    ref.current?.focus({ preventScroll: true })
    return () => {
      release(silenced)
      if (before?.isConnected) before.focus({ preventScroll: true })
    }
  }, [ref])
}

/** Hoja modal a pantalla casi completa, como las de iOS. */
export function Sheet({ title, label, left, right, footer, children, onClose, onDismiss = onClose, scrollKey }: {
  title: string
  /** Nombre para el lector cuando la hoja no lleva título visible (el resumen del entreno). */
  label?: string
  left?: ReactNode
  right?: ReactNode
  footer?: ReactNode
  children: ReactNode
  onClose: () => void
  /** Lo que hacen tocar fuera, Atrás y Escape, si no es cerrar sin más (p. ej. preguntar). */
  onDismiss?: () => CloseResult
  /** Al cambiar (p. ej. un filtro), el contenido vuelve arriba. */
  scrollKey?: string
}) {
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    body.current?.scrollTo({ top: 0 })
  }, [scrollKey])
  useScrollLock()
  const dialog = useRef<HTMLDivElement>(null)
  useDialog(dialog, onDismiss)
  return (
    <Overlay>
    <div className="sheet-backdrop" onClick={() => onDismiss()}>
      <div className="sheet" ref={dialog} role="dialog" aria-modal="true" aria-label={label ?? title} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <NavBar title={title} left={left} right={right} sheet />
        <div className="sheet-body" ref={body}>{children}</div>
        {footer && <div className="sheet-footer">{footer}</div>}
      </div>
    </div>
    </Overlay>
  )
}

export interface DialogOption {
  label: string
  destructive?: boolean
  onSelect: () => void
  /** Opciones con icono y una línea de explicación, alineadas a la izquierda. */
  icon?: LucideIcon
  hint?: string
  /** Las opciones seguidas con la misma sección van juntas, bajo su título. */
  section?: string
}

/** Hoja de acciones (confirmaciones). */
export function ActionSheet({ title, message, options, cancelLabel, onClose }: { title?: string; message?: string; options: DialogOption[]; cancelLabel?: string; onClose: () => void }) {
  const dialog = useRef<HTMLDivElement>(null)
  useDialog(dialog, onClose)
  return (
    <Overlay>
    <div className="dialog-backdrop" onClick={onClose}>
      <div className="dialog" ref={dialog} role="dialog" aria-modal="true" aria-label={title ?? t('Opciones', 'Options')} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <div className="group">
          {(title || message) && (
            <div className="head">
              {title && <h2 className="dialog-title">{title}</h2>}
              {message && <span className="small muted">{message}</span>}
            </div>
          )}
          {options.map((o, i) => (
            <Fragment key={o.label}>
              {o.section && o.section !== options[i - 1]?.section && <div className="section">{o.section}</div>}
              <button className={`option ${o.destructive ? 'destructive' : ''} ${o.icon ? 'rich' : ''}`} onClick={() => { onClose(); o.onSelect() }}>
                {o.icon ? (
                  <>
                    <o.icon size={20} />
                    <span className="grow"><span className="label">{o.label}</span>{o.hint && <span className="hint">{o.hint}</span>}</span>
                  </>
                ) : o.label}
              </button>
            </Fragment>
          ))}
        </div>
        <div className="group">
          <button className="option cancel" onClick={onClose}>{cancelLabel ?? t('Cancelar', 'Cancel')}</button>
        </div>
      </div>
    </div>
    </Overlay>
  )
}

/** Pregunta con la hoja de la app (en vez del `confirm()` del navegador): `ask(pregunta, botón, acción)`. */
export function useAsk(): [ReactNode, (question: string, yes: string, onYes: () => void, message?: string) => void] {
  const [q, setQ] = useState<{ question: string; yes: string; onYes: () => void; message?: string }>()
  const node = q ? <ActionSheet title={q.question} message={q.message} options={[{ label: q.yes, destructive: true, onSelect: q.onYes }]} onClose={() => setQ(undefined)} /> : null
  return [node, (question, yes, onYes, message) => setQ({ question, yes, onYes, message })]
}

/** Aviso breve. Los de récord llevan trofeo, duran más y entran con un pequeño salto: es un momento que se celebra. */
export function useToast(): [ReactNode, (text: string, kind?: 'record' | 'long') => void] {
  const [toast, setToast] = useState<{ text: string; kind?: 'record' | 'long' }>()
  useEffect(() => {
    if (!toast) return
    announce(toast.text)
    const t = setTimeout(() => setToast(undefined), toast.kind ? 3500 : 2000)
    return () => clearTimeout(t)
  }, [toast])
  // Lo anuncia `announce` (una zona creada ya con el texto no se lee en muchos lectores); el aviso que se ve va
  // oculto al lector para que no lo lea dos veces.
  const node = toast
    ? <Overlay><div className={toast.kind === 'record' ? 'toast toast-record' : 'toast'} aria-hidden="true">{toast.kind === 'record' && <Trophy size={18} aria-hidden="true" />}{toast.text}</div></Overlay>
    : null
  return [node, (text, kind) => setToast({ text, kind })]
}

export function Progress({ value, total, green }: { value: number; total: number; green?: boolean }) {
  const pct = total > 0 ? Math.min(100, (value / total) * 100) : 0
  return (
    <div className={`progress ${green ? 'green' : ''}`}>
      <div style={{ transform: `scaleX(${pct / 100})` }} />
    </div>
  )
}

/** Refresca el componente cada `ms` (relojes y cuentas atrás). */
export function useTick(ms = 1000): number {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

const PAGE = 50

/** Lista larga que va mostrando más elementos al acercarse al final (de 50 en 50). */
export function useProgressive<T>(items: T[], resetKey: string) {
  const [visible, setVisible] = useState(PAGE)
  const sentinel = useRef<HTMLDivElement>(null)
  useEffect(() => setVisible(PAGE), [resetKey])
  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) setVisible((v) => v + PAGE)
    }, { rootMargin: '600px' })
    io.observe(el)
    return () => io.disconnect()
  }, [items])
  return { shown: items.slice(0, visible), sentinel: visible < items.length ? <div ref={sentinel} style={{ height: 1 }} /> : null }
}
