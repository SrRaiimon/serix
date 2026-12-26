import { Flag, ListChecks, Pause, Play, Plus, RefreshCw, Square, Trophy } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { holdReload } from '../lib/reloadGuard'
import { Card, NavBar, Overlay, Sheet, Thumb, useAsk, useCatalog, useCover, useScrollLock, useTick } from '../components/ui'
import { clock, day, fromKg, parseDecimal, relative, toKg } from '../lib/format'
import { plural, t, colon } from '../lib/i18n'
import { positionAt, type Segment } from '../lib/intervals'
import { navigate } from '../lib/router'
import { finishedSessions, update, useData } from '../lib/store'
import type { TrainingLevel } from '../lib/generator'
import { playTone, unlockAudio } from '../lib/timer'
import { speak } from '../lib/voice'
import { amountText, better, loadHint, formatHint, formatTitle, previousTries, scoreText, wodDay, wodOf, wodSession, type Wod, type WodRecord } from '../lib/wod'
import { needsLowImpact } from '../lib/generator'
import { keepScreenOn } from '../lib/workout'
import { ExerciseSheet } from './Exercises'

// WOD del día (ver lib/wod.ts): el entreno, el cronómetro y el resultado, que queda en el historial.

/** Variante elegida con «Otro WOD» (mientras la app esté abierta). */
let savedVariant = { day: '', variant: 0 }

// El WOD en marcha, en el móvil: si el sistema descarta la app o se recarga, se sigue por donde iba.
const RUN_KEY = 'serix-wod-run'
interface SavedRun { day: string; variant: number; key: string; startAt: number; pausedTotal: number; pausedAt?: number; rounds: number }
function savedRun(day: string): SavedRun | undefined {
  try {
    const x = JSON.parse(localStorage.getItem(RUN_KEY) ?? 'null') as SavedRun | null
    // Más de tres horas es un WOD olvidado, no uno en marcha.
    return x && x.day === day && typeof x.startAt === 'number' && Date.now() - x.startAt < 3 * 3600_000 ? x : undefined
  } catch {
    return undefined
  }
}
const storeRun = (x: SavedRun | undefined) => {
  try {
    if (x) localStorage.setItem(RUN_KEY, JSON.stringify(x))
    else localStorage.removeItem(RUN_KEY)
  } catch { /* sin almacenamiento: se pierde al recargar, como antes */ }
}

const benchName = (n: number) => [
  t('Prueba 1 · escalera', 'Test 1 · ladder'), t('Prueba 2 · 20 minutos', 'Test 2 · 20 minutes'),
  t('Prueba 3 · cinco rondas', 'Test 3 · five rounds'), t('Prueba 4 · cada minuto', 'Test 4 · every minute'),
][n - 1]

export function WodScreen() {
  const data = useData()
  const catalog = useCatalog()
  // El día se fija al abrir la pantalla: si pasa la medianoche con un WOD en curso, el resultado va con su día.
  const [today] = useState(wodDay)
  const [resume] = useState(() => savedRun(today))
  const [variant, setVariantState] = useState(resume?.variant ?? (savedVariant.day === today ? savedVariant.variant : 0))
  const setVariant = (v: number) => { savedVariant = { day: today, variant: v }; setVariantState(v) }
  const noImpact = needsLowImpact(data)
  const wod = useMemo(() => wodOf(today, data.settings.equipment, data.settings.level, variant, catalog, noImpact), [today, data.settings.equipment, data.settings.level, variant, catalog, noImpact])
  const sessions = useMemo(() => finishedSessions(data), [data])
  const tries = previousTries(sessions, wod.key)
  const best = tries.reduce<typeof tries[number] | undefined>((b, s) => (!b || better(s.wod!, b.wod!) ? s : b), undefined)
  const history = sessions.filter((s) => s.wod).slice(0, 5)
  const [run, setRun] = useState(() => !!resume && resume.key === wod.key)
  const [result, setResult] = useState<{ start: number; end: number; rounds: number; seconds?: number }>()
  const [info, setInfo] = useState<string>()

  return (
    <>
      <NavBar showBack title={t('Entreno del día', 'Workout of the day')} />
      <div className="screen with-nav">
        <section className="card wod-hero">
          <span className="small muted">{day(Date.now())}{wod.benchmark ? ` · ${t('prueba del sábado', 'Saturday test')}` : ''}</span>
          <h2 className="wod-title">{wod.benchmark ? benchName(wod.benchmark) : formatTitle(wod)}</h2>
          {wod.benchmark && <span className="bold">{formatTitle(wod)}</span>}
          <span className="small muted">{formatHint(wod)}</span>
          <ol className="wod-moves">
            {wod.moves.map((m, i) => {
              const e = catalog.get(m.exerciseId)
              return (
                <li key={m.exerciseId}>
                  <button className="row wod-move" onClick={() => setInfo(m.exerciseId)}>
                    <Thumb exerciseId={m.exerciseId} size={44} />
                    <span className="wod-amount">{amountText(m, wod)}</span>
                    <span className="grow">
                      <span className="bold clamp-2">{e?.name ?? m.exerciseId}</span>
                      {(m.loaded || wod.format === 'emom') && (
                        <span className="small muted" style={{ display: 'block' }}>
                          {[wod.format === 'emom' ? t(`minutos ${i + 1}, ${i + 1 + wod.moves.length}…`, `minutes ${i + 1}, ${i + 1 + wod.moves.length}…`) : '', m.loaded ? loadText(e?.equipment, data.settings.level) : ''].filter(Boolean).join(' · ')}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
          <button className="btn primary block" onClick={() => { unlockAudio(); setRun(true) }}><Play size={19} fill="currentColor" /> {t('Empezar', 'Start')}</button>
          <span className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <button className="btn secondary btn-sm" onClick={() => setResult({ start: Date.now() - wod.minutes * 60000, end: Date.now(), rounds: wod.format === 'emom' ? wod.minutes : 0 })}><ListChecks size={16} /> {t('Apuntar resultado', 'Log result')}</button>
            {!wod.benchmark || variant > 0 ? <button className="btn secondary btn-sm" onClick={() => setVariant(variant + 1)}><RefreshCw size={16} /> {t('Otro distinto', 'Another WOD')}</button> : null}
          </span>
        </section>

        {tries.length > 0 && best && (
          <Card title={t('Tus intentos', 'Your attempts')} icon={Trophy}>
            {tries.slice(0, 5).map((s) => (
              <button key={s.id} className="row between wod-try" onClick={() => navigate('progress', 'session', s.id)}>
                <span>{relative(s.start)}</span>
                <strong>{scoreText(s.wod!)}{s.id === best.id ? ' 🏆' : ''}</strong>
              </button>
            ))}
            <span className="small muted">{t('Esta prueba se repite cada 4 semanas: intenta mejorar tu marca.', 'This test repeats every 4 weeks: try to beat your best.')}</span>
          </Card>
        )}

        <p className="small muted" style={{ margin: 0 }}>
          {t('Adáptalo si hace falta: menos repeticiones, menos peso o un ejercicio más fácil. Lo importante es moverse bien y sin parar. El entreno del día cambia cada día según tu material y tu nivel (Perfil → Generar un programa nuevo).',
            'Scale it if you need to: fewer reps, less weight or an easier exercise. What matters is moving well and keeping going. The WOD changes every day based on your equipment and level (Profile → Generate a new program).')}
        </p>

        {history.length > 0 && (
          <Card title={t('Tus últimos entrenos del día', 'Your recent WODs')} icon={Flag}>
            {history.map((s) => (
              <button key={s.id} className="row between wod-try" onClick={() => navigate('progress', 'session', s.id)}>
                <span className="clamp-1">{formatTitle(s.wod!)} · <span className="muted">{relative(s.start)}</span></span>
                <strong style={{ whiteSpace: 'nowrap' }}>{scoreText(s.wod!)}</strong>
              </button>
            ))}
          </Card>
        )}
      </div>
      {run && <WodRun wod={wod} resume={resume?.key === wod.key ? resume : undefined} save={(x) => storeRun({ ...x, day: today, variant, key: wod.key })}
        onCancel={() => { storeRun(undefined); setRun(false) }} onDone={(r) => { storeRun(undefined); setRun(false); setResult(r) }} />}
      {result && <ResultSheet wod={wod} draft={result} onClose={() => setResult(undefined)} />}
      {info && <ExerciseSheet exerciseId={info} onClose={() => setInfo(undefined)} />}
    </>
  )
}

/** Peso orientativo de un ejercicio con carga («con 2 × 10-15 kg…»). */
function loadText(equipment: string | undefined, level: TrainingLevel): string {
  const hint = equipment ? loadHint(equipment, level) : undefined
  return hint ? t(`con ${hint} (o un peso que muevas sin parar)`, `with ${hint} (or a weight you can move without stopping)`)
    : t('con un peso que muevas sin parar', 'with a weight you can move without stopping')
}

const PREP = 10

function segmentsOf(wod: Wod): Segment[] {
  const prep: Segment = { kind: 'prep', seconds: PREP, round: 0 }
  if (wod.format === 'emom') return [prep, ...Array.from({ length: wod.minutes }, (_, i): Segment => ({ kind: 'work', seconds: 60, round: i + 1 }))]
  return [prep, { kind: 'work', seconds: wod.minutes * 60, round: 1 }]
}

function WodRun({ wod, resume, save, onCancel, onDone }: { wod: Wod; resume?: SavedRun; save: (x: Omit<SavedRun, 'day' | 'variant' | 'key'>) => void; onCancel: () => void; onDone: (r: { start: number; end: number; rounds: number; seconds?: number }) => void }) {
  useScrollLock()
  // Una versión nueva no recarga la app con la cuenta en marcha.
  useEffect(() => holdReload(), [])
  const box = useRef<HTMLDivElement>(null)
  useCover(box)
  const catalog = useCatalog()
  const now = useTick(200)
  const [askNode, ask] = useAsk()
  const segments = useMemo(() => segmentsOf(wod), [wod])
  const [startAt] = useState(() => resume?.startAt ?? Date.now())
  const [paused, setPaused] = useState<{ at: number } | undefined>(resume?.pausedAt ? { at: resume.pausedAt } : undefined)
  const [pausedTotal, setPausedTotal] = useState(resume?.pausedTotal ?? 0)
  const [rounds, setRounds] = useState(resume?.rounds ?? 0)
  useEffect(() => { if (!ended.current) save({ startAt, pausedTotal, pausedAt: paused?.at, rounds }) }, [startAt, pausedTotal, paused, rounds])
  // Parar borra el tiempo y las rondas: con el WOD ya en marcha, se pregunta.
  const stop = () => { if (pos.segment.kind === 'prep') onCancel(); else ask(t('¿Parar el WOD?', 'Stop the WOD?'), t('Parar', 'Stop'), onCancel, t('Se perderán el tiempo y las rondas.', 'The time and rounds will be lost.')) }
  const elapsed = (paused?.at ?? now) - startAt - pausedTotal
  const pos = positionAt(segments, elapsed)
  const workSeconds = Math.max(0, elapsed / 1000 - PREP)
  const lastIndex = useRef(-1)
  const lastSecond = useRef(-1)
  const ended = useRef(false)

  useEffect(() => {
    void keepScreenOn(true)
    return () => void keepScreenOn(false)
  }, [])

  const finish = (early: boolean) => {
    if (ended.current) return
    ended.current = true
    playTone('end')
    navigator.vibrate?.([300, 120, 300])
    // Recuperado tras cerrar la app: acabó cuando se agotó el tiempo, no ahora.
    const end = Math.min(Date.now(), startAt + pausedTotal + segments.reduce((n, x) => n + x.seconds, 0) * 1000)
    const start = startAt + PREP * 1000
    if (wod.format === 'forTime') onDone({ start, end, rounds, ...(early ? { seconds: Math.round(workSeconds) } : {}) })
    else if (wod.format === 'emom') onDone({ start, end, rounds: early ? Math.max(0, pos.segment.round - 1) : wod.minutes })
    else onDone({ start, end, rounds })
  }

  // Avisos: al empezar, en cada minuto del EMOM, los 3 últimos segundos y al acabar el tiempo.
  useEffect(() => {
    if (paused) return
    if (pos.done) return finish(false)
    if (pos.index !== lastIndex.current) {
      if (lastIndex.current >= 0) {
        playTone('go')
        navigator.vibrate?.(150)
        const move = wod.format === 'emom' ? wod.moves[(pos.segment.round - 1) % wod.moves.length] : undefined
        speak(move ? `${amountText(move)} ${catalog.get(move.exerciseId)?.name ?? ''}` : t('Adelante', 'Go'))
      } else speak(t('Prepárate', 'Get ready'))
      lastIndex.current = pos.index
      lastSecond.current = -1
    }
    const second = Math.ceil(pos.remaining)
    if (second !== lastSecond.current) {
      if (second <= 3 && second >= 1) playTone('tick')
      lastSecond.current = second
    }
  })

  const toggle = () => {
    if (paused) {
      setPausedTotal(pausedTotal + Date.now() - paused.at)
      setPaused(undefined)
    } else setPaused({ at: Date.now() })
  }
  const prep = pos.segment.kind === 'prep'
  const current = wod.format === 'emom' && !prep ? wod.moves[(pos.segment.round - 1) % wod.moves.length] : undefined
  const r = 46
  const c = 2 * Math.PI * r
  const progress = pos.segment.seconds ? pos.remaining / pos.segment.seconds : 0
  const color = prep ? 'var(--gold)' : 'var(--accent)'
  const big = prep ? Math.ceil(pos.remaining) : wod.format === 'forTime' ? Math.floor(workSeconds) : Math.ceil(pos.remaining)

  // Escape: en marcha solo pausa (cerrar perdería el WOD por una pulsación); en pausa, cierra.
  const escape = useRef(() => {})
  escape.current = () => { if (paused) stop(); else setPaused({ at: Date.now() }) }
  useEffect(() => {
    // En captura y con stopImmediatePropagation: ningún otro listener de Escape del documento (hojas, diálogos) la recibe a la vez.
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); escape.current() } }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [])

  return (
    <Overlay>
      {askNode}
      <div ref={box} tabIndex={-1} className="rest-full interval-run" role="dialog" aria-modal="true" aria-label={formatTitle(wod)}>
        <span className="interval-phase" style={{ color }}>{prep ? t('PREPÁRATE', 'GET READY') : wod.format === 'emom' ? t(`MINUTO ${pos.segment.round} DE ${wod.minutes}`, `MINUTE ${pos.segment.round} OF ${wod.minutes}`) : formatTitle(wod).toUpperCase()}</span>
        <div className="rest-full-ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r={r} className="rest-full-track" strokeWidth="4" fill="none" />
            <circle cx="50" cy="50" r={r} stroke={color} strokeWidth="4" fill="none" strokeLinecap="round"
              strokeDasharray={c} strokeDashoffset={c * (1 - progress)} transform="rotate(-90 50 50)" />
          </svg>
          <div className="rest-full-center">
            <span className="rest-full-label">{wod.format === 'emom' ? '' : plural(rounds, ['ronda', 'rondas'], ['round', 'rounds'])}</span>
            <span role="timer" className={`rest-full-time ${pos.remaining <= 3 && !pos.done ? 'last' : ''}`}>{clock(big)}</span>
            <span className="rest-full-label">{wod.format === 'forTime' && !prep ? t(`Límite ${wod.minutes} min`, `Cap ${wod.minutes} min`) : ''}</span>
          </div>
        </div>
        <p className="interval-cue">
          {current ? `${amountText(current)} · ${catalog.get(current.exerciseId)?.name ?? ''}`
            : wod.moves.map((m) => `${amountText(m, wod)} ${catalog.get(m.exerciseId)?.name ?? ''}`).join(' · ')}
        </p>
        <div className="rest-full-actions">
          <button className="btn plain" onClick={stop}><Square size={18} /> {t('Parar', 'Stop')}</button>
          {wod.format === 'emom'
            ? <button className="btn plain" onClick={() => finish(true)}><Flag size={18} /> {t('Terminar', 'Finish')}</button>
            : <button className="btn plain" onClick={() => { setRounds((n) => n + 1); navigator.vibrate?.(30) }}><Plus size={18} /> {t('Ronda', 'Round')}</button>}
          {wod.format === 'forTime' && !prep
            ? <button className="btn primary" onClick={() => finish(true)}><Flag size={18} /> {t('¡Hecho!', 'Done!')}</button>
            : <button className="btn primary" onClick={toggle}>{paused ? <><Play size={18} fill="currentColor" /> {t('Seguir', 'Resume')}</> : <><Pause size={18} /> {t('Pausa', 'Pause')}</>}</button>}
        </div>
      </div>
    </Overlay>
  )
}

/** «12:34» o «1234» → segundos (el teclado numérico del iPhone no tiene «:»); con una o dos cifras, minutos. */
function parseClock(text: string): number | undefined {
  const digits = text.trim().match(/^\d{3,4}$/)
  if (digits) return Number(text) % 100 < 60 ? Math.floor(Number(text) / 100) * 60 + (Number(text) % 100) : undefined
  const m = text.trim().match(/^(\d{1,3})(?::(\d{1,2}))?$/)
  if (!m) return undefined
  return m[2] === undefined ? Number(m[1]) * 60 : Number(m[1]) * 60 + Number(m[2])
}

function ResultSheet({ wod, draft, onClose }: { wod: Wod; draft: { start: number; end: number; rounds: number; seconds?: number }; onClose: () => void }) {
  const catalog = useCatalog()
  const { settings } = useData()
  const unit = settings.unit
  const [rounds, setRounds] = useState(String(draft.rounds))
  const [reps, setReps] = useState('')
  const [finished, setFinished] = useState(wod.format !== 'forTime' || draft.seconds !== undefined || draft.rounds === 0)
  const [time, setTime] = useState(draft.seconds !== undefined ? clock(draft.seconds) : '')
  const [load, setLoad] = useState('')
  const loaded = wod.moves.some((m) => m.loaded)
  const total = wod.ladder?.length ?? wod.rounds ?? 0
  const seconds = parseClock(time)
  const roundsN = Number(rounds) || 0
  const record: WodRecord | undefined =
    wod.format === 'forTime'
      ? (finished ? (seconds !== undefined && seconds > 0 ? { key: wod.key, format: wod.format, minutes: wod.minutes, rounds: total, seconds } : undefined)
        : { key: wod.key, format: wod.format, minutes: wod.minutes, rounds: Math.min(roundsN, total) })
      : { key: wod.key, format: wod.format, minutes: wod.minutes, rounds: wod.format === 'emom' ? Math.min(roundsN, wod.minutes) : roundsN, ...(wod.format === 'amrap' && Number(reps) > 0 ? { reps: Number(reps) } : {}) }
  const loadKg = loaded ? Math.max(0, toKg(parseDecimal(load) ?? 0, unit)) : 0
  // Ni el peso muerto de los fuertes llega a 500 kg por lado en un WOD: casi seguro es un dedo de más.
  const heavy = loadKg > 500
  // Por tiempo: ni más que el límite (se desmarca «dentro del tiempo») ni menos de 10 s por ronda o serie de la escalera.
  const timeBad = wod.format === 'forTime' && finished && seconds !== undefined && (seconds > wod.minutes * 60 || seconds < total * 10)
  const save = () => {
    if (!record || heavy || timeBad) return
    const kg = loadKg
    // Por tiempo, lo que dura es lo anotado (18:30), no el límite.
    const start = record.seconds ? draft.end - record.seconds * 1000 : draft.start
    const session = wodSession(wod, { ...record, ...(wod.benchmark ? { benchmark: wod.benchmark } : {}) }, catalog, start, draft.end, kg)
    update((d) => { d.sessions.push(session) })
    onClose()
    navigate('progress', 'session', session.id)
  }
  return (
    <Sheet title={t('Tu resultado', 'Your result')} onClose={onClose} left={<button className="nav-btn" onClick={onClose}>{t('Cancelar', 'Cancel')}</button>}
      footer={<button className="btn primary block" disabled={!record || heavy || timeBad} onClick={save}>{t('Guardar en el historial', 'Save to history')}</button>}>
      <div className="list">
        {wod.format === 'forTime' && (
          <label className="list-row">
            <span className="grow">{t('Lo terminé dentro del tiempo', 'I finished within the cap')}</span>
            <input type="checkbox" className="toggle" checked={finished} onChange={(e) => setFinished(e.target.checked)} />
          </label>
        )}
        {wod.format === 'forTime' && finished ? (
          <label className="list-row">
            <span className="grow">{t('Tiempo (min:seg)', 'Time (min:sec)')}</span>
            <input inputMode="numeric" placeholder="12:34" style={{ textAlign: 'right', width: 90, fontSize: 17 }} value={time} onChange={(e) => setTime(e.target.value)} aria-label={t('Tiempo', 'Time')} />
          </label>
        ) : (
          <label className="list-row">
            <span className="grow">{wod.format === 'emom' ? t('Minutos cumplidos', 'Minutes completed') : t('Rondas completas', 'Full rounds')}</span>
            <input inputMode="numeric" style={{ textAlign: 'right', width: 70, fontSize: 17 }} value={rounds} onChange={(e) => setRounds(e.target.value.replace(/\D/g, ''))} aria-label={t('Rondas', 'Rounds')} />
          </label>
        )}
        {wod.format === 'amrap' && (
          <label className="list-row">
            <span className="grow">{t('Repeticiones de la ronda a medias', 'Reps of the unfinished round')}</span>
            <input inputMode="numeric" placeholder="0" style={{ textAlign: 'right', width: 70, fontSize: 17 }} value={reps} onChange={(e) => setReps(e.target.value.replace(/\D/g, ''))} aria-label={t('Repeticiones', 'Reps')} />
          </label>
        )}
        {loaded && (
          <label className="list-row">
            <span className="grow">{t('Peso usado (opcional)', 'Weight used (optional)')}</span>
            <input inputMode="decimal" placeholder={unit === 'kg' ? '20' : '45'} style={{ textAlign: 'right', width: 70, fontSize: 17 }} value={load} onChange={(e) => setLoad(e.target.value)} aria-label={t('Peso', 'Weight')} />
            <span className="muted">{unit}</span>
          </label>
        )}
      </div>
      {wod.format === 'forTime' && finished && seconds !== undefined && seconds > wod.minutes * 60 && <span className="small bold" role="status" style={{ color: 'var(--amber-text)' }}>{t(`Pasa del límite de ${wod.minutes} min: si no lo terminaste, desmarca «Lo terminé dentro del tiempo».`, `That is over the ${wod.minutes} min cap: if you did not finish, untick “I finished within the cap”.`)}</span>}
      {wod.format === 'forTime' && finished && seconds !== undefined && seconds < total * 10 && <span className="small muted" role="status">{t('Ese tiempo es demasiado corto para todas las rondas: revisa los minutos y segundos.', 'That time is too short for all the rounds: check the minutes and seconds.')}</span>}
      {wod.format === 'forTime' && finished && time.trim() !== '' && !record && <span className="small muted" role="status">{t('Escribe el tiempo como 12:34 (o 1234).', 'Type the time as 12:34 (or 1234).')}</span>}
      {heavy && <span className="small bold" role="alert" style={{ color: 'var(--amber-text)' }}>{t('Ese peso es demasiado alto para un WOD: revisa que no sobre un cero.', 'That weight is too high for a WOD: check for an extra zero.')}</span>}
      {record && <span className="small muted">{t('Resultado', 'Result')}{colon()}<strong>{scoreText(record)}</strong>{loaded && load ? ` · ${fromKg(toKg(parseDecimal(load) ?? 0, unit), unit)} ${unit}` : ''}. {t('Queda en tu historial como un entrenamiento más (cuenta para la racha y los retos).', 'It is saved to your history as a workout (it counts towards your streak and challenges).')}</span>}
    </Sheet>
  )
}
