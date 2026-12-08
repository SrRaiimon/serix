import { Camera, Download, ImagePlus, Lock, Pause, Play, Share2, Trash2, Upload } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ActionSheet, Card, Empty, NavBar, Overlay, Segmented, Sheet, useDialog, useScrollLock, useToast } from '../components/ui'
import { dayKey, dateYear, day, shortDay, startOfDay, weight, type Unit } from '../lib/format'
import { plural, t } from '../lib/i18n'
import { addPhoto, deleteAllPhotos, deletePhoto, exportPhotos, importPhotos, photosSize, POSES, updatePhoto, usePhotos, usePhotosFailed, type Photo, type Pose, StorageError } from '../lib/photos'
import { useData, type Measurement } from '../lib/store'
import { beforeAfterImage } from '../lib/photoCard'
import { shareImage } from '../lib/shareCard'

// Fotos de progreso: galería, comparación antes/después con deslizador y exportación (lib/photos.ts).

const poseLabel = (p: Pose) => (p === 'front' ? t('Frente', 'Front') : p === 'side' ? t('Perfil', 'Side') : t('Espalda', 'Back'))

/** URL temporal de un Blob (se libera al desmontar o al cambiar). */
function useObjectUrl(blob?: Blob): string | undefined {
  // Se crea dentro del efecto (y no en el render) para que cada URL liberada sea la de ese montaje:
  // si React vuelve a montar el componente, se crea otra.
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!blob) return setUrl(undefined)
    const created = URL.createObjectURL(blob)
    setUrl(created)
    return () => URL.revokeObjectURL(created)
  }, [blob])
  return url
}

/**
 * Cámara con guía: tu última foto de esa postura, en transparente encima de lo que ve la cámara, para
 * ponerte igual (misma distancia y postura) y que la comparación sea real. Con cuenta atrás de 3 s para
 * que te dé tiempo a colocarte. La foto no sale del móvil.
 */
function GuidedCamera({ photos, onClose, onShot }: { photos: Photo[]; onClose: () => void; onShot: (file: File, pose: Pose) => void }) {
  useScrollLock()
  const video = useRef<HTMLVideoElement>(null)
  const [pose, setPose] = useState<Pose>(photos[0]?.pose ?? 'front')
  const [facing, setFacing] = useState<'user' | 'environment'>('user')
  const [error, setError] = useState<string>()
  const [count, setCount] = useState<number>()
  const ghost = useObjectUrl(photos.find((p) => p.pose === pose)?.image)
  useEffect(() => {
    let stream: MediaStream | undefined
    let alive = true
    setError(undefined)
    // Sin acceso a la cámara (navegador sin soporte o página no segura), `?.` cortaba toda la cadena, también el
    // .catch: la vista se quedaba en negro y sin aviso.
    const open = navigator.mediaDevices?.getUserMedia?.({ video: { facingMode: facing, width: { ideal: 1440 }, height: { ideal: 1920 } }, audio: false })
      ?? Promise.reject(new Error('camera'))
    open
      .then((s) => {
        if (!alive) return s.getTracks().forEach((x) => x.stop())
        stream = s
        if (video.current) { video.current.srcObject = s; void video.current.play() }
      })
      .catch(() => alive && setError(t('No se pudo abrir la cámara. Revisa el permiso de cámara para Serix en los ajustes del móvil, o usa «Añadir» para elegir una foto.', 'The camera could not be opened. Check the camera permission for Serix in your phone settings, or use "Add" to pick a photo.')))
    return () => { alive = false; stream?.getTracks().forEach((x) => x.stop()) }
  }, [facing])
  useEffect(() => {
    if (count === undefined) return
    if (count === 0) {
      const v = video.current
      if (!v || !v.videoWidth) return setCount(undefined)
      const canvas = document.createElement('canvas')
      canvas.width = v.videoWidth
      canvas.height = v.videoHeight
      const ctx = canvas.getContext('2d')!
      // Con la cámara de delante se ve como en un espejo: la foto se guarda igual que se veía.
      if (facing === 'user') { ctx.translate(canvas.width, 0); ctx.scale(-1, 1) }
      ctx.drawImage(v, 0, 0)
      // Si no sale la imagen, se puede volver a intentar (antes el botón quedaba desactivado).
      canvas.toBlob((b) => { if (b) onShot(new File([b], `serix-${Date.now()}.jpg`, { type: 'image/jpeg' }), pose); else setCount(undefined) }, 'image/jpeg', 0.92)
      return
    }
    const id = setTimeout(() => setCount(count - 1), 1000)
    return () => clearTimeout(id)
  }, [count])
  // Como las demás hojas: «atrás» la cierra y lo de debajo queda inerte.
  const dialog = useRef<HTMLDivElement>(null)
  useDialog(dialog, onClose)
  return (
    <Overlay>
      <div className="guided-camera" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('Hacer foto con guía', 'Take a guided photo')}>
        <div className="row between" style={{ padding: '0 16px' }}>
          <button className="btn small secondary" onClick={onClose}>{t('Cancelar', 'Cancel')}</button>
          <button className="btn small secondary" onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')}>{t('Girar cámara', 'Flip camera')}</button>
        </div>
        <div style={{ padding: '0 16px' }}><Segmented value={pose} onChange={setPose} options={POSES.map((p) => ({ value: p, label: poseLabel(p) }))} /></div>
        <div className="guided-view">
          <video ref={video} playsInline muted className={facing === 'user' ? 'mirror' : ''} />
          {ghost && <img src={ghost} alt="" aria-hidden="true" className="guided-ghost" />}
          {/* La zona está siempre: si naciera con el «3», el lector no lo leería. */}
          <span className="guided-count" aria-live="assertive">{count || ''}</span>
          {error && <p className="guided-error" role="alert">{error}</p>}
        </div>
        <span className="small muted" style={{ padding: '0 16px', textAlign: 'center' }}>{ghost
          ? t('Colócate encima de tu foto anterior (la transparente): misma distancia y postura.', 'Line yourself up with your previous photo (the faded one): same distance and pose.')
          : t('Aún no tienes foto con esta postura: esta será la primera para comparar.', 'No photo with this pose yet: this will be the first one to compare against.')}</span>
        <button className="btn primary guided-shoot" disabled={!!error || count !== undefined} onClick={() => { dialog.current?.focus({ preventScroll: true }); setCount(3) }}>
          <Camera size={22} /> {t('Foto en 3 s', 'Photo in 3 s')}
        </button>
      </div>
    </Overlay>
  )
}

/** Peso registrado más cercano a la fecha (como mucho 10 días antes o después). */
function weightNear(measurements: Measurement[], date: number): number | undefined {
  let best: Measurement | undefined
  for (const m of measurements) {
    if (m.weight === undefined || Math.abs(m.date - date) > 10 * 86400000) continue
    if (!best || Math.abs(m.date - date) < Math.abs(best.date - date)) best = m
  }
  return best?.weight
}

const sizeText = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1e3))} KB` : `${(bytes / 1e6).toLocaleString(t('es-ES', 'en-GB'), { maximumFractionDigits: 1 })} MB`)

function Thumb({ photo, onClick }: { photo: Photo; onClick: () => void }) {
  const url = useObjectUrl(photo.thumb)
  return (
    <button className="photo-thumb" onClick={onClick} aria-label={`${poseLabel(photo.pose)}, ${day(photo.date)}`}>
      {url && <img src={url} alt="" />}
      <span className="photo-tag">{poseLabel(photo.pose)}</span>
    </button>
  )
}

/** Antes y después superpuestas: se arrastra la línea para ver una u otra. */
function Compare({ before, after, unit, measurements }: { before: Photo; after: Photo; unit: Unit; measurements: Measurement[] }) {
  const a = useObjectUrl(before.image)
  const b = useObjectUrl(after.image)
  const [pos, setPos] = useState(50)
  const days = Math.round((startOfDay(after.date).getTime() - startOfDay(before.date).getTime()) / 86400000)
  const dayWord = plural(days, ['día', 'días'], ['day', 'days'])
  const wa = weightNear(measurements, before.date)
  const wb = weightNear(measurements, after.date)
  return (
    <>
      <div className="compare-photos">
        {b && <img src={b} alt={t(`Después: ${day(after.date)}`, `After: ${day(after.date)}`)} />}
        {a && <img src={a} alt={t(`Antes: ${day(before.date)}`, `Before: ${day(before.date)}`)} style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />}
        <span className="compare-line" style={{ left: `${pos}%` }} aria-hidden="true" />
        <span className="photo-tag left">{shortDay(before.date)}</span>
        <span className="photo-tag right">{shortDay(after.date)}</span>
        <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label={t('Deslizar entre antes y después', 'Slide between before and after')} />
      </div>
      <span className="small muted">
        {t(`${dayWord} entre las dos fotos`, `${dayWord} between the two photos`)}
        {wa !== undefined && wb !== undefined && ` · ${weight(wa, unit)} → ${weight(wb, unit)} (${wb - wa >= 0 ? '+' : '−'}${weight(Math.abs(wb - wa), unit)})`}
      </span>
    </>
  )
}

function PhotoSelect({ label, list, value, onChange }: { label: string; list: Photo[]; value: string; onChange: (id: string) => void }) {
  return (
    <label className="list-row" style={{ padding: 0 }}>
      <span className="grow small">{label}</span>
      <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
        {list.map((p) => <option key={p.id} value={p.id}>{dateYear(p.date)}</option>)}
      </select>
    </label>
  )
}

/** Las dos fotos enteras, una al lado de la otra. */
function SideBySide({ before, after }: { before: Photo; after: Photo }) {
  const a = useObjectUrl(before.image)
  const b = useObjectUrl(after.image)
  return (
    <div className="compare-side">
      {[[a, before, t('Antes', 'Before')] as const, [b, after, t('Después', 'After')] as const].map(([url, p, label], i) => (
        <figure key={i}>
          {url && <img src={url} alt={`${label}: ${day(p.date)}`} />}
          <figcaption className="tiny muted">{label} · {shortDay(p.date)}</figcaption>
        </figure>
      ))}
    </div>
  )
}

/** Pase de todas las fotos de una postura, de la más antigua a la más reciente. */
function Timelapse({ list, onClose }: { list: Photo[]; onClose: () => void }) {
  useScrollLock()
  // Con «reducir movimiento» empieza parado y se avanza a mano.
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [index, setIndex] = useState(0)
  const photo = list[Math.min(index, list.length - 1)]
  const dialog = useRef<HTMLDivElement>(null)
  useDialog(dialog, onClose)
  const url = useObjectUrl(photo.image)
  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setIndex((i) => (i + 1) % list.length), 1200)
    return () => clearInterval(timer)
  }, [playing, list.length])
  return (
    <Overlay>
      <div className="photo-viewer" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t('Ver el cambio', 'See the change')}>
        <NavBar title={day(photo.date)} left={<button className="nav-btn" onClick={onClose}>{t('Cerrar', 'Close')}</button>} />
        <div className="photo-viewer-img">{url && <img src={url} alt={`${poseLabel(photo.pose)}, ${day(photo.date)}`} />}</div>
        <div className="photo-viewer-bar">
          <input type="range" min={0} max={list.length - 1} value={index} aria-label={t('Elegir foto', 'Choose photo')} aria-valuetext={day(photo.date)} style={{ minHeight: 44 }}
            onChange={(e) => { setPlaying(false); setIndex(Number(e.target.value)) }} />
          <button className="btn secondary" onClick={() => setPlaying(!playing)}>
            {playing ? <><Pause size={18} /> {t('Pausar', 'Pause')}</> : <><Play size={18} /> {t('Reproducir', 'Play')}</>}
          </button>
          <span className="tiny muted" style={{ textAlign: 'center' }}>{index + 1} / {list.length}</span>
        </div>
      </div>
    </Overlay>
  )
}

function CompareCard({ photos, pose, unit, measurements }: { photos: Photo[]; pose: Pose; unit: Unit; measurements: Measurement[] }) {
  // De la más antigua a la más reciente.
  const list = useMemo(() => photos.filter((p) => p.pose === pose).sort((a, b) => a.date - b.date), [photos, pose])
  const [beforeId, setBeforeId] = useState<string>()
  const [afterId, setAfterId] = useState<string>()
  const [view, setView] = useState<'slider' | 'side'>('slider')
  const [playing, setPlaying] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [toast, showToast] = useToast()
  if (list.length < 2) return null
  const before = list.find((p) => p.id === beforeId) ?? list[0]
  const after = list.find((p) => p.id === afterId) ?? list[list.length - 1]
  return (
    <Card title={t(`Antes y después · ${poseLabel(pose).toLowerCase()}`, `Before and after · ${poseLabel(pose).toLowerCase()}`)} icon={Camera}>
      <Segmented value={view} onChange={setView} options={[{ value: 'slider' as const, label: t('Deslizar', 'Slider') }, { value: 'side' as const, label: t('Lado a lado', 'Side by side') }]} />
      {view === 'slider'
        ? <Compare key={`${before.id}-${after.id}`} before={before} after={after} unit={unit} measurements={measurements} />
        : <SideBySide before={before} after={after} />}
      <PhotoSelect label={t('Antes', 'Before')} list={list} value={before.id} onChange={setBeforeId} />
      <PhotoSelect label={t('Después', 'After')} list={list} value={after.id} onChange={setAfterId} />
      <button className="btn secondary btn-sm" onClick={() => setPlaying(true)}><Play size={16} /> {t('Ver el cambio', 'See the change')}</button>
      <button className="btn secondary btn-sm" onClick={() => setSharing(true)}><Share2 size={16} /> {t('Compartir antes y después', 'Share before and after')}</button>
      {playing && <Timelapse list={list} onClose={() => setPlaying(false)} />}
      {sharing && (
        <ActionSheet title={t('¿Compartir estas dos fotos?', 'Share these two photos?')}
          message={t('Se crea una imagen con las dos fotos y sus fechas (sin peso ni nombre) y eliges a quién enviarla. Una vez enviada, ya no controlas dónde acaba.', 'An image is made with both photos and their dates (no weight or name) and you choose who to send it to. Once sent, you no longer control where it ends up.')}
          onClose={() => setSharing(false)} options={[{
            label: t('Compartir imagen', 'Share image'),
            onSelect: () => {
              beforeAfterImage(before.image, after.image, { title: t('Antes y después', 'Before and after'), before: dateYear(before.date), after: dateYear(after.date) })
                .then((file) => shareImage(file, t('Antes y después', 'Before and after')))
                .then((r) => { if (r === 'downloaded') showToast(t('Imagen descargada', 'Image downloaded')) })
                .catch(() => showToast(t('No se ha podido crear la imagen', 'The image could not be made')))
            },
          }]} />
      )}
      {toast}
    </Card>
  )
}

/** Foto a pantalla completa: fecha, peso de ese día, cambiar postura y borrar. */
function Viewer({ photo, unit, measurements, onClose }: { photo: Photo; unit: Unit; measurements: Measurement[]; onClose: () => void }) {
  useScrollLock()
  const url = useObjectUrl(photo.image)
  const [confirm, setConfirm] = useState(false)
  const [toast, showToast] = useToast()
  const w = weightNear(measurements, photo.date)
  const dialog = useRef<HTMLDivElement>(null)
  useDialog(dialog, onClose)
  return (
    <Overlay>
      <div className="photo-viewer" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label={day(photo.date)}>
        <NavBar title={day(photo.date)} left={<button className="nav-btn" onClick={onClose}>{t('Cerrar', 'Close')}</button>}
          right={<button className="nav-btn" style={{ color: "var(--red-text)" }} onClick={() => setConfirm(true)} aria-label={t('Borrar foto', 'Delete photo')}><Trash2 size={20} /></button>} />
        <div className="photo-viewer-img">{url && <img src={url} alt={`${poseLabel(photo.pose)}, ${day(photo.date)}`} />}</div>
        <div className="photo-viewer-bar">
          <Segmented value={photo.pose} onChange={(pose) => void updatePhoto(photo.id, { pose }).catch(() => showToast(t('No se ha podido guardar el cambio', 'The change could not be saved')))} options={POSES.map((p) => ({ value: p, label: poseLabel(p) }))} />
          {w !== undefined && <span className="small muted">{t(`Peso por esas fechas: ${weight(w, unit)}`, `Weight around then: ${weight(w, unit)}`)}</span>}
        </div>
      </div>
      {confirm && (
        <ActionSheet title={t('¿Borrar esta foto?', 'Delete this photo?')} message={t('No se puede deshacer.', 'This cannot be undone.')} onClose={() => setConfirm(false)}
          options={[{ label: t('Borrar foto', 'Delete photo'), destructive: true, onSelect: () => { deletePhoto(photo.id).then(onClose, () => showToast(t('No se ha podido borrar la foto', 'The photo could not be deleted'))) } }]} />
      )}
      {toast}
    </Overlay>
  )
}

const toInputDate = (ms: number) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Nueva foto: elegir (cámara o galería), fecha y postura. */
function AddSheet({ file, initialPose, onClose }: { file: File; initialPose?: Pose; onClose: () => void }) {
  const preview = useObjectUrl(file)
  // La fecha de la foto si el archivo la trae; si no, hoy.
  const [date, setDate] = useState(toInputDate(file.lastModified && file.lastModified < Date.now() ? file.lastModified : Date.now()))
  // La postura elegida en la cámara guiada (si no, «Frente»): antes se perdía y la foto de perfil se guardaba como de frente.
  const [pose, setPose] = useState<Pose>(initialPose ?? 'front')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()
  const save = async () => {
    setSaving(true)
    try {
      const [y, m, d] = date.split('-').map(Number)
      const at = new Date(y, m - 1, d, 12).getTime()
      // Un año de 1-2 cifras se guardaba como 19xx y una fecha futura retrasaba el aviso de fotos sin límite.
      // La fecha futura se mira por días: una foto de hoy antes de las 12:00 se rechazaba.
      if (!Number.isFinite(at) || y < 2000 || y > new Date().getFullYear() || date > dayKey()) {
        setSaving(false)
        setError(t('Revisa la fecha: tiene que ser de 2000 en adelante y no futura.', 'Check the date: it must be from 2000 onwards and not in the future.'))
        return
      }
      await addPhoto(file, Math.min(at, Date.now()), pose)
      onClose()
    } catch (e) {
      setSaving(false)
      setError(e instanceof StorageError
        ? t('No se ha podido guardar la foto (¿falta espacio?). Reinténtalo.', 'The photo could not be saved (out of space?). Try again.')
        : t('No se ha podido leer la imagen. Prueba con una foto JPEG o PNG.', 'The image could not be read. Try a JPEG or PNG photo.'))
    }
  }
  return (
    <Sheet title={t('Nueva foto', 'New photo')} onClose={onClose} left={<button className="nav-btn" onClick={onClose}>{t('Cancelar', 'Cancel')}</button>}
      footer={<button className="btn primary block" disabled={saving || !date} onClick={() => void save()}>{saving ? t('Guardando…', 'Saving…') : t('Guardar', 'Save')}</button>}>
      {preview && <img className="photo-preview" src={preview} alt={t('Vista previa', 'Preview')} />}
      <Segmented value={pose} onChange={setPose} options={POSES.map((p) => ({ value: p, label: poseLabel(p) }))} />
      <div className="list">
        <label className="list-row">
          <span className="grow">{t('Fecha', 'Date')}</span>
          <input type="date" className="field" style={{ width: 170, flex: "none" }} value={date} max={toInputDate(Date.now())} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      {error && <p className="small" style={{ color: 'var(--red-text)', margin: 0 }}>{error}</p>}
      <p className="small muted" style={{ margin: 0 }}>{t('Consejo: misma luz, mismo sitio y misma postura cada vez; así la comparación es justa.', 'Tip: same light, same place and same pose every time, so the comparison is fair.')}</p>
    </Sheet>
  )
}

export function PhotosScreen() {
  const [allShown, setAllShown] = useState(false)
  const data = useData()
  const photos = usePhotos()
  const failed = usePhotosFailed()
  const [filter, setFilter] = useState<Pose | 'all'>('all')
  const [file, setFile] = useState<File>()
  const [shotPose, setShotPose] = useState<Pose>()
  const [open, setOpen] = useState<Photo>()
  const [confirmAll, setConfirmAll] = useState(false)
  const [busy, setBusy] = useState(false)
  const [guided, setGuided] = useState(false)
  const [toast, showToast] = useToast()
  const picker = useRef<HTMLInputElement>(null)
  const zipInput = useRef<HTMLInputElement>(null)
  const unit = data.settings.unit
  const list = (photos ?? []).filter((p) => filter === 'all' || p.pose === filter)
  // Para comparar: la postura elegida, o la de la foto más reciente.
  const comparePose = filter !== 'all' ? filter : photos?.[0]?.pose

  const exportZip = async () => {
    if (!photos?.length) return
    setBusy(true)
    try {
      const blob = await exportPhotos(photos)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `serix-fotos-${toInputDate(Date.now())}.zip`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10000)
    } catch {
      showToast(t('No se han podido exportar las fotos', 'The photos could not be exported'))
    } finally {
      setBusy(false)
    }
  }
  const importZip = async (f: File) => {
    setBusy(true)
    try {
      const added = await importPhotos(f)
      showToast(added ? t(`${added} fotos importadas`, `${added} photos imported`) : t('No había fotos nuevas', 'There were no new photos'))
    } catch (e) {
      showToast(e instanceof StorageError
        ? t(`No se han podido guardar todas las fotos (¿falta espacio?). Entraron ${e.added}`, `Not all the photos could be saved (out of space?). ${e.added} were imported`)
        : t('No es un archivo de fotos de Serix', 'This is not a Serix photo file'))
    } finally {
      setBusy(false)
    }
  }

  // Al volver de una foto borrada o cambiada, el visor muestra la versión actual.
  const current = open && photos?.find((p) => p.id === open.id)

  return (
    <>
      <NavBar showBack title={t('Fotos de progreso', 'Progress photos')} right={<button className="nav-btn bold" onClick={() => picker.current?.click()}>{t('Añadir', 'Add')}</button>} />
      <div className="screen with-nav">
        <button className="btn primary" onClick={() => setGuided(true)}><Camera size={18} /> {t('Hacer foto con guía', 'Take a guided photo')}</button>
        <p className="small muted row" style={{ margin: 0, gap: 6 }}><Lock size={14} /> {t('Las fotos solo se guardan en este móvil. No van en la copia de seguridad y solo salen si tú las compartes o exportas.', 'Photos are only stored on this phone. They are not in the backup and only leave it if you share or export them.')}</p>
        {failed && photos === undefined && <p className="muted" role="alert">{t('No se han podido leer las fotos. Cierra la app y vuelve a abrirla; no se han borrado.', 'The photos could not be read. Close the app and open it again; they have not been deleted.')}</p>}
        {photos === undefined ? null : photos.length === 0 ? (
          <Empty icon={ImagePlus} title={t('Sin fotos todavía', 'No photos yet')}
            message={t('Hazte una foto de frente, de perfil y de espalda cada pocas semanas y compara cómo cambias.', 'Take a front, side and back photo every few weeks and compare how you change.')}
            action={<button className="btn primary" onClick={() => picker.current?.click()}><Camera size={18} /> {t('Añadir foto', 'Add photo')}</button>} />
        ) : (
          <>
            <Segmented value={filter} onChange={setFilter} options={[{ value: 'all' as const, label: t('Todas', 'All') }, ...POSES.map((p) => ({ value: p, label: poseLabel(p) }))]} />
            {comparePose && <CompareCard key={comparePose} photos={photos} pose={comparePose} unit={unit} measurements={data.measurements} />}
            {list.length === 0
              ? <p className="muted small">{t('No hay fotos con esta postura.', 'No photos with this pose.')}</p>
              : <div className="photo-grid">{(allShown ? list : list.slice(0, 12)).map((p) => <Thumb key={p.id} photo={p} onClick={() => setOpen(p)} />)}</div>}
            {list.length > 12 && <button className="btn secondary btn-sm" aria-expanded={allShown} onClick={() => setAllShown(!allShown)}>{allShown ? t('Ver menos', 'Show less') : t(`Ver las ${list.length} fotos`, `Show all ${list.length} photos`)}</button>}
            <div className="list">
              <button className="list-row" disabled={busy} onClick={() => void exportZip()}><Download size={20} /><span className="grow" style={{ textAlign: 'left' }}>{t('Exportar fotos (.zip)', 'Export photos (.zip)')}</span><span className="muted small">{sizeText(photosSize(photos))}</span></button>
              <button className="list-row" disabled={busy} onClick={() => zipInput.current?.click()}><Upload size={20} /><span className="grow" style={{ textAlign: 'left' }}>{t('Importar fotos (.zip)', 'Import photos (.zip)')}</span></button>
              <button className="list-row danger" onClick={() => setConfirmAll(true)}><Trash2 size={20} /><span className="grow" style={{ textAlign: 'left' }}>{t('Borrar todas las fotos', 'Delete all photos')}</span></button>
            </div>
          </>
        )}
        {photos?.length === 0 && (
          <button className="btn plain" onClick={() => zipInput.current?.click()}><Upload size={18} /> {t('Importar fotos (.zip)', 'Import photos (.zip)')}</button>
        )}
      </div>
      <input ref={picker} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { setShotPose(undefined); setFile(f) } }} />
      <input ref={zipInput} type="file" accept=".zip,application/zip" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importZip(f) }} />
      {file && <AddSheet file={file} initialPose={shotPose} onClose={() => { setFile(undefined); setShotPose(undefined) }} />}
      {guided && <GuidedCamera photos={photos ?? []} onClose={() => setGuided(false)} onShot={(f, p) => { setGuided(false); setShotPose(p); setFile(f) }} />}
      {current && <Viewer photo={current} unit={unit} measurements={data.measurements} onClose={() => setOpen(undefined)} />}
      {confirmAll && (
        <ActionSheet title={t('¿Borrar todas las fotos?', 'Delete all photos?')} message={t('Se borran de este móvil y no se puede deshacer. Si quieres conservarlas, expórtalas antes.', 'They are deleted from this phone and this cannot be undone. Export them first if you want to keep them.')}
          onClose={() => setConfirmAll(false)} options={[{ label: t('Borrar todas', 'Delete all'), destructive: true, onSelect: () => { deleteAllPhotos().catch(() => showToast(t('No se han podido borrar las fotos', 'The photos could not be deleted'))) } }]} />
      )}
      {toast}
    </>
  )
}
