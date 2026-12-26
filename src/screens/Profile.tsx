import { switchUnit } from '../lib/workout'
import { activePause, endPause, startPause, type Pause } from '../lib/pause'
import { ArrowRightLeft, BookOpen, Bell, BellRing, Database, Dumbbell, SlidersHorizontal, Target, CloudOff, Bug, Lightbulb, Sparkles, Camera, Users, Calculator, FileUp, Table, CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Disc, Download, HardDrive, Scale, Smartphone, ShieldCheck, Trash2, Upload, Volume2, WandSparkles } from 'lucide-react'
import { shows, type Feature } from '../lib/features'
import { PlacesSettings } from '../components/Places'
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { LineChart } from '../components/charts'
import { newsDue } from '../lib/newsDue'
import { ActionSheet, useAsk, Card, Chip, Empty, LargeTitle, NavBar, Row, Segmented, Sheet, useCatalog, useToast, announce, Status } from '../components/ui'
import { atMost } from '../lib/weightLadder'
import { day, dayKey, duration, editable, tons, relative, fromKg, monthYear, num, parseDecimal, rest, restOptions, shortDay, startOfDay, toKg, uid, weight, type Unit } from '../lib/format'
import { navigate } from '../lib/router'
import { isStandalone, promptInstall, useCanPromptInstall } from '../lib/pwa'
import { e1rm, sessionDuration, sessionSets, sessionVolume } from '../lib/stats'
import { MAX_BACKUP_BYTES, parseBackup } from '../lib/backup'
import { downloadCsv } from '../lib/exportCsv'
import { migrateCatalog } from '../lib/migrate'
import { fillBodyweights, forgetBodyweight } from '../lib/bodyweight'
import { FeedbackSheet } from '../components/Feedback'
import type { FeedbackKind } from '../lib/feedback'
import { NewsSheet } from '../components/News'
import { navyBodyFat } from '../lib/bodyfat'
import { MEASURE_RANGE, measureGoalStatus, type BodyMeasureKey } from '../lib/measures'
import { rollingAverage, weeklyTrend } from '../lib/reminders'
import { trainingCalendar } from '../lib/schedule'
import { cleanCycle } from '../lib/extras'
import { exportBackup, requestProtection, restoreData, storageState, type StorageState } from '../lib/protect'
import { restEndAt, startRest, testBeep } from '../lib/timer'
import { lockScreenSupported, requestLockScreenPermission, startLockScreenTest, useLockScreenTest, type LockScreenTest } from '../lib/lockScreen'
import { speak, voiceSupported } from '../lib/voice'
import { isIOS } from '../lib/pwa'
import { offlineStatus, prepareOffline, type OfflineProgress } from '../lib/offline'
import { finishedSessions, flush, resetData, storageProblem, rpeOn, update, updateSettings, useData, withUndo, type Measurement } from '../lib/store'
import { PlateInventory, PlatesView } from './Plates'

const ImportCsvSheet = lazy(() => import('./ImportCsv').then((m) => ({ default: m.ImportCsvSheet })))
import { SessionRow } from '../components/SessionRow'
import { LANGS, plural, t, type Lang } from '../lib/i18n'
import type { Theme } from '../lib/theme'

export type ProfileSection = 'general' | 'training' | 'alerts' | 'data' | 'help'

export function ProfileScreen({ section }: { section?: ProfileSection }) {
  const data = useData()
  const catalog = useCatalog()
  const { settings } = data
  const sessions = useMemo(() => finishedSessions(data), [data])
  const [confirmReset, setConfirmReset] = useState(false)
  const [toast, showToast] = useToast()
  const [askNode, ask] = useAsk()
  // Instalar, cuando el navegador lo permite y aún no está instalada (en Inicio solo se avisa al empezar).
  const canInstall = useCanPromptInstall() && !isStandalone()
  const [news, setNews] = useState(false)
  const [glossary, setGlossary] = useState(false)
  const [feedback, setFeedback] = useState<FeedbackKind>()
  const fileInput = useRef<HTMLInputElement>(null)
  const csvInput = useRef<HTMLInputElement>(null)
  const [csv, setCsv] = useState<string>()
  const lastWeight = [...data.measurements].sort((a, b) => b.date - a.date).find((m) => m.weight !== undefined)?.weight
  const initials = settings.name.split(' ').filter(Boolean).slice(0, 2).map((w) => Array.from(w)[0]).join('').toUpperCase() || t('Tú', 'You')

  const [storage, setStorage] = useState<StorageState>()
  useEffect(() => { void storageState().then(setStorage) }, [])
  const protect = async () => {
    const ok = await requestProtection()
    setStorage(await storageState())
    showToast(ok ? t('Datos protegidos', 'Data protected') : t('El navegador no lo ha permitido; instala la app o exporta copias', 'The browser did not allow it; install the app or export backups'))
  }

  const loadBackup = async (parsed: ReturnType<typeof parseBackup>) => {
    // Con deshacer: restaurar una copia vieja sustituía todo lo posterior sin vuelta atrás.
    // Las copias hechas con el catálogo anterior se adaptan al actual.
    restoreData(parsed, t('Copia restaurada', 'Backup restored'), () => migrateCatalog(catalog))
    await flush()
    showToast(storageProblem() ? t('Copia cargada, pero no se ha podido guardar', 'Backup loaded, but it could not be saved') : t('Copia restaurada', 'Backup restored'))
  }

  const importData = async (file: File) => {
    if (file.size > MAX_BACKUP_BYTES) return showToast(t('El archivo es demasiado grande', 'The file is too large'))
    try {
      const parsed = parseBackup(await file.text())
      const n = plural(parsed.sessions.length, ['entrenamiento', 'entrenamientos'], ['workout', 'workouts'])
      // La hoja de la app en vez del `confirm()` del navegador; la copia se carga al elegir «Sustituir».
      return ask(t('¿Sustituir tus datos por la copia?', 'Replace your data with the backup?'), t('Sustituir', 'Replace'), () => void loadBackup(parsed), t(`Tus datos actuales se cambiarán por la copia (${n}). Se puede deshacer.`, `Your current data will be replaced by the backup (${n}). You can undo it.`))
    } catch (e) {
      // Los avisos propios (demasiado grande, versión más nueva…) dicen qué pasa; el resto, el genérico.
      showToast(e instanceof Error && !(e instanceof SyntaxError) && e.message ? e.message : t('El archivo no es una copia válida', 'The file is not a valid backup'))
    }
  }

  // Los ajustes van en subpantallas (Perfil → Ajustes → …): en una sola lista eran casi 4 pantallas.
  const sectionBody = section === 'general' ? (
    <>
      <div className="list">
        <label className="list-row">
          <span>{t('Nombre', 'Name')}</span>
          <input className="grow name-field" style={{ textAlign: 'right', color: 'var(--text-2)', minHeight: 44 }} placeholder={t('Tu nombre', 'Your name')} maxLength={40} value={settings.name} onChange={(e) => updateSettings({ name: e.target.value })} onBlur={() => updateSettings({ name: settings.name.trim() })} />
        </label>
        <div className="list-row">
          <span className="grow">{t('Unidad de peso', 'Weight unit')}</span>
          <div style={{ width: 120 }}>
            <Segmented value={settings.unit} onChange={(u: Unit) => switchUnit(u)} options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} />
          </div>
        </div>
        <label className="list-row">
          <span className="grow">{t('Tema', 'Theme')}</span>
          <select className="select" value={settings.theme ?? ''} onChange={(e) => updateSettings({ theme: (e.target.value || undefined) as Theme | undefined })}>
            <option value="">{t('Automático', 'Automatic')}</option>
            <option value="light">{t('Claro', 'Light')}</option>
            <option value="dark">{t('Oscuro', 'Dark')}</option>
          </select>
        </label>
        <label className="list-row">
          <span className="grow">{t('Tamaño de la letra', 'Text size')}</span>
          <select className="select" value={String(settings.textScale ?? 1)} onChange={(e) => updateSettings({ textScale: Number(e.target.value) > 1 ? Number(e.target.value) : undefined })}>
            <option value="1">{t('Normal', 'Normal')}</option>
            <option value="1.12">{t('Grande', 'Large')}</option>
            <option value="1.25">{t('Muy grande', 'Extra large')}</option>
          </select>
        </label>
        <label className="list-row">
          <span className="grow">Idioma · Language</span>
          <select className="select" value={settings.language ?? ''} onChange={(e) => updateSettings({ language: (e.target.value || undefined) as Lang | undefined })}>
            <option value="">{t('Automático', 'Automatic')}</option>
            {LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
      </div>

      <h2 className="list-header">{t('Qué usas', 'What you use')}</h2>
      <div className="list">
        {FEATURE_OPTIONS.map((o) => (
          <label key={o.id} className="list-row">
            <span className="grow">{o.label()}</span>
            <input type="checkbox" className="toggle" checked={shows(settings, o.id)} onChange={(e) => {
              const hidden = e.target.checked ? (settings.hidden ?? []).filter((f) => f !== o.id) : [...(settings.hidden ?? []), o.id]
              updateSettings({ hidden: hidden.length ? hidden : undefined })
            }} />
          </label>
        ))}
      </div>
      <p className="list-footer">{t('Lo que apagues deja de verse en la app. Tus datos no se borran.', 'What you switch off is hidden from the app. Your data is not deleted.')}</p>
    </>
  ) : section === 'training' ? (
    <>
      <div className="list">
        <label className="list-row">
          <span className="grow">
            {t('Descanso por defecto', 'Default rest')}
            <span className="small muted" style={{ display: 'block' }}>{t('Para los ejercicios que añades tú; los programas traen el suyo', 'For exercises you add; programs come with their own')}</span>
          </span>
          <select className="select" value={settings.defaultRest} onChange={(e) => updateSettings({ defaultRest: Number(e.target.value) })}>
            {restOptions.map((o) => <option key={o} value={o}>{rest(o)}</option>)}
          </select>
        </label>
        <label className="list-row">
          <span className="grow">{t('Objetivo semanal', 'Weekly goal')}
            {!!settings.trainingDays?.length && <span className="small muted" style={{ display: 'block' }}>{t('Lo marcan tus días de entreno', 'Set by your training days')}</span>}</span>
          <select className="select" value={settings.weeklyGoal} disabled={!!settings.trainingDays?.length} onChange={(e) => updateSettings({ weeklyGoal: Number(e.target.value) })}>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{plural(n, ['entreno', 'entrenos'], ['workout', 'workouts'])}</option>)}
          </select>
        </label>
        <div className="list-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
          <span>
            {t('Días de entreno', 'Training days')}
            <span className="small muted" style={{ display: 'block' }}>{t('Opcional. Inicio te dirá si hoy toca entrenar o descansar.', 'Optional. Home will tell you whether today is a training or a rest day.')}</span>
          </span>
          <div className="weekday-picker" role="group" aria-label={t('Días de entreno', 'Training days')}>
            {t('LMXJVSD', 'MTWTFSS').split('').map((letter, i) => {
              const days = settings.trainingDays ?? []
              const on = days.includes(i)
              return (
                <button key={i} className={`chip ${on ? 'active' : ''}`} aria-pressed={on}
                  onClick={() => {
                    const next = on ? days.filter((x) => x !== i) : [...days, i].sort()
                    updateSettings({ trainingDays: next.length ? next : undefined, ...(next.length ? { weeklyGoal: next.length } : {}) })
                  }}><span aria-hidden="true">{letter}</span><span className="sr-only">{[t('lunes', 'Monday'), t('martes', 'Tuesday'), t('miércoles', 'Wednesday'), t('jueves', 'Thursday'), t('viernes', 'Friday'), t('sábado', 'Saturday'), t('domingo', 'Sunday')][i]}</span></button>
              )
            })}
          </div>
          {!!settings.trainingDays?.length && data.routines.length > 1 && (() => {
            const names = [t('Lunes', 'Monday'), t('Martes', 'Tuesday'), t('Miércoles', 'Wednesday'), t('Jueves', 'Thursday'), t('Viernes', 'Friday'), t('Sábado', 'Saturday'), t('Domingo', 'Sunday')]
            const program = data.routines.filter((r) => r.programName === settings.activeProgram && r.exercises.length)
            const options = (program.length ? program : data.routines.filter((r) => r.exercises.length)).sort((a, b) => a.order - b.order)
            return (
              <div className="day-routines">
                {settings.trainingDays!.map((d) => (
                  <label key={d} className="row" style={{ gap: 8 }}>
                    <span className="small grow">{names[d]}</span>
                    <select className="select" value={settings.dayRoutines?.[d] ?? ''} aria-label={t(`Rutina del ${names[d].toLowerCase()}`, `Routine on ${names[d]}`)}
                      onChange={(e) => {
                        const next = { ...settings.dayRoutines }
                        if (e.target.value) next[d] = e.target.value
                        else delete next[d]
                        updateSettings({ dayRoutines: Object.keys(next).length ? next : undefined })
                      }}>
                      <option value="">{t('La que toque', 'Next in turn')}</option>
                      {options.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                  </label>
                ))}
              </div>
            )
          })()}
          {!!settings.trainingDays?.length && (
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <label className="row" style={{ gap: 6 }}>
                <span className="small muted">{t('Hora', 'Time')}</span>
                <input type="time" className="field" style={{ width: 'auto', padding: '6px 10px' }} value={settings.trainingTime ?? '18:00'}
                  onChange={(e) => updateSettings({ trainingTime: e.target.value || undefined })} aria-label={t('Hora de entrenar', 'Training time')} />
              </label>
              <button className="btn secondary btn-sm grow" onClick={() => addToCalendar(settings.trainingDays!, settings.trainingTime ?? '18:00')}>
                <CalendarPlus size={17} aria-hidden="true" /> {t('Añadir al calendario', 'Add to calendar')}
              </button>
            </div>
          )}
          {!!settings.trainingDays?.length && <span className="small muted">{t('El calendario del móvil te avisará 15 minutos antes, aunque Serix esté cerrada.', 'Your phone calendar will remind you 15 minutes before, even with Serix closed.')}</span>}
        </div>
        <PauseRow />
        <label className="list-row">
          <span className="grow">
            {t('Empezar en modo foco', 'Start in focus mode')}
            <span className="small muted" style={{ display: 'block' }}>{t('El entreno se abre con la serie que toca, en grande. Con «Salir del foco» ves la lista entera', 'The workout opens with the current set, big. «Exit focus» shows the whole list')}</span>
          </span>
          <input type="checkbox" className="toggle" checked={settings.focusStart !== false} onChange={(e) => updateSettings({ focusStart: e.target.checked ? undefined : false })} />
        </label>
        <label className="list-row">
          <span className="grow">
            {t('Modo sencillo', 'Simple mode')}
            <span className="small muted" style={{ display: 'block' }}>{t('Oculta el RPE, los tipos de serie, los bloques y otras opciones avanzadas', 'Hides RPE, set types, blocks and other advanced options')}</span>
          </span>
          <input type="checkbox" className="toggle" checked={settings.simpleMode === true} onChange={(e) => updateSettings({ simpleMode: e.target.checked })} />
        </label>
        {!settings.simpleMode && <label className="list-row">
          <span className="grow">
            {t('Anotar esfuerzo (RPE)', 'Log effort (RPE)')}
            <span className="small muted" style={{ display: 'block' }}>{t('Al marcar cada serie, de 6 a 10', 'When ticking each set, from 6 to 10')}</span>
          </span>
          <input type="checkbox" className="toggle" checked={settings.rpe} onChange={(e) => updateSettings({ rpe: e.target.checked })} />
        </label>}
        {rpeOn(settings) && (
          <label className="list-row">
            <span className="grow">
              {t('Descanso según el esfuerzo', 'Rest based on effort')}
              <span className="small muted" style={{ display: 'block' }}>{t('RPE 9: +15 s · RPE 9,5–10 o al fallo: +30 s · RPE 7 o menos: −15 s', 'RPE 9: +15 s · RPE 9.5–10 or to failure: +30 s · RPE 7 or less: −15 s')}</span>
            </span>
            <input type="checkbox" className="toggle" checked={!settings.effortRestOff} onChange={(e) => updateSettings({ effortRestOff: e.target.checked ? undefined : true })} />
          </label>
        )}
      </div>
      <PlacesSettings />
      <CycleSettings />
    </>
  ) : section === 'alerts' ? (
    <>
      <div className="list">
        <label className="list-row">
          <span className="grow">
            {t('Número en el icono los días que toca entrenar', 'Number on the icon on training days')}
            <span className="small muted" style={{ display: 'block' }}>{t('Se actualiza al abrir la app. En iPhone, instalada y con avisos permitidos.', 'Updates when you open the app. On iPhone, installed and with notifications allowed.')}</span>
          </span>
          <input type="checkbox" className="toggle" checked={settings.appBadge !== false} onChange={(e) => updateSettings({ appBadge: e.target.checked })} />
        </label>
        <label className="list-row">
          <span className="grow">
            {t('Pitido al terminar el descanso', 'Beep when rest ends')}
            <span className="small muted" style={{ display: 'block' }}>{t('En iPhone no suena con el modo silencio activado', 'On iPhone it does not sound in silent mode')}</span>
          </span>
          <input type="checkbox" className="toggle" checked={settings.restSound} onChange={(e) => updateSettings({ restSound: e.target.checked })} />
        </label>
        {settings.restSound && <Row icon={Volume2} label={t('Probar pitido', 'Test beep')} onClick={testBeep} chevron={false} />}
        {voiceSupported() && (
          <label className="list-row">
            <span className="grow">
              {t('Avisos por voz', 'Voice cues')}
              <span className="small muted" style={{ display: 'block' }}>
                {t('Cuánto queda, qué serie toca y los tramos del temporizador.', 'Time left, next set and interval timer phases.')}
              </span>
            </span>
            <input type="checkbox" className="toggle" checked={settings.voice === true} onChange={(e) => {
              updateSettings({ voice: e.target.checked || undefined })
              if (e.target.checked) speak(t('Avisos por voz activados', 'Voice cues on'), true)
            }} />
          </label>
        )}
        {lockScreenSupported() && !isIOS() && (
          <label className="list-row">
            <span className="grow">
              {t('Aviso con el móvil bloqueado', 'Alert with the phone locked')}
              <span className="small muted" style={{ display: 'block' }}>
                {t('Cuenta atrás en la pantalla bloqueada y aviso al acabar. Gasta algo más de batería.', 'Countdown on the lock screen and an alert at the end. Uses a bit more battery.')}
              </span>
            </span>
            <input type="checkbox" className="toggle" checked={settings.lockScreenAlert === true} onChange={async (e) => {
              if (!e.target.checked) return updateSettings({ lockScreenAlert: undefined })
              if (await requestLockScreenPermission()) updateSettings({ lockScreenAlert: true })
              else showToast(t('Sin permiso de notificaciones: actívalo en los ajustes del navegador para esta web', 'No notification permission: allow it in the browser settings for this site'))
            }} />
          </label>
        )}
        {settings.lockScreenAlert && lockScreenSupported() && (
          <>
            <Row icon={BellRing} label={t('Probar: descanso de 10 s', 'Test: 10 s rest')} chevron={false} onClick={() => {
              if (Notification.permission !== 'granted') return showToast(t('Sin permiso de notificaciones: actívalo en los ajustes del navegador para esta web', 'No notification permission: allow it in the browser settings for this site'))
              startRest(10)
              const endAt = restEndAt()
              if (endAt) startLockScreenTest(endAt)
              showToast(t('Bloquea el móvil ya: en 10 segundos te llegará el aviso', 'Lock your phone now: the alert will arrive in 10 seconds'))
            }} />
            <LockScreenTestResult />
          </>
        )}
      </div>

    </>
  ) : section === 'data' ? (
    <>
      <div className="list-header">{t('Copia y cambio de móvil', 'Backup and new phone')}</div>
      <div className="list">
        <Row icon={Download} label={t('Guardar copia de seguridad', 'Save backup')} stacked detail={settings.lastBackupAt ? t(`Última: ${relative(settings.lastBackupAt).toLowerCase()}`, `Last: ${relative(settings.lastBackupAt).toLowerCase()}`) : t('Nunca', 'Never')} onClick={() => void exportBackup()} chevron={false} />
        <Row icon={Upload} label={t('Importar copia de seguridad', 'Import backup')} onClick={() => fileInput.current?.click()} chevron={false} />
        <Row icon={ArrowRightLeft} label={t('Pasar a otro móvil', 'Move to another phone')} onClick={() => navigate('transfer')} />
        {storage && storage !== 'unsupported' && (
          <Row icon={HardDrive} label={t('Protección contra borrado', 'Protection against deletion')} stacked detail={storage === 'protected' ? t('Activada', 'On') : t('Activar', 'Turn on')}
            onClick={storage === 'protected' ? undefined : () => void protect()} chevron={false} />
        )}
      </div>
      <p className="list-footer">{t('Tus datos solo están en este dispositivo: si borras la app, solo se recuperan con una copia.', 'Your data lives only on this device: if you delete the app, only a backup can bring it back.')}</p>

      <div className="list-header">{t('Importar y exportar', 'Import and export')}</div>
      <div className="list">
        <Row icon={FileUp} label={t('Importar desde Strong o Hevy', 'Import from Strong or Hevy')} onClick={() => csvInput.current?.click()} chevron={false} />
        <Row icon={Table} label={t('Exportar a hoja de cálculo (CSV)', 'Export to spreadsheet (CSV)')} chevron={false}
          onClick={sessions.length ? () => downloadCsv(sessions, settings.unit, data.exerciseNotes) : () => showToast(t('Aún no hay entrenamientos que exportar', 'There are no workouts to export yet'))} />
      </div>

      <OfflineRow />

      {/* Lo que no se puede deshacer, aparte y al final. */}
      <div className="list" style={{ marginTop: 8 }}>
        <Row icon={Trash2} label={t('Borrar todos los datos', 'Delete all data')} className="danger" onClick={() => setConfirmReset(true)} chevron={false} />
      </div>
    </>
  ) : section === 'help' ? (
    <>
      <div className="list">
        <Row icon={BookOpen} label={t('Glosario', 'Glossary')} detail={t('Serie, RPE, 1RM, AMRAP…', 'Set, RPE, 1RM, AMRAP…')} onClick={() => setGlossary(true)} />
        <Row icon={Bug} label={t('Contar un fallo', 'Report a bug')} onClick={() => setFeedback('bug')} />
        <Row icon={Lightbulb} label={t('Proponer una idea', 'Suggest an idea')} onClick={() => setFeedback('idea')} />
        <Row icon={Sparkles} label={<>{t('Novedades', "What's new")}{newsDue(settings.seenVersion) && <> <span className="tag accent">{t('NUEVO', 'NEW')}</span></>}</>} onClick={() => { setNews(true); updateSettings({ seenVersion: __APP_VERSION__ }) }} />
        <Row icon={ShieldCheck} label={t('Legal y privacidad', 'Legal and privacy')} onClick={() => navigate('profile', 'legal')} />
      </div>
    </>
  ) : null

  const titles = { general: t('General', 'General'), training: t('Entrenamiento', 'Training'), alerts: t('Avisos y sonido', 'Alerts and sound'), data: t('Tus datos', 'Your data'), help: t('Ayuda y novedades', 'Help and news') }
  return (
    <>
    {section && <NavBar showBack title={titles[section]} />}
    <div className={section ? 'screen with-nav' : 'screen'}>
      {section ? sectionBody : <>
      <LargeTitle title={t('Perfil', 'Profile')} />
      {/* Cartel como el de Inicio: el nombre grande, el avatar en naranja y tus tres cifras. */}
      <section className="card profile-poster" aria-label={t('Tu perfil', 'Your profile')}>
        <div className="row">
          <div className="avatar">{initials}</div>
          {/* min-width 0 y partir palabras: un nombre largo sin espacios ensanchaba toda la pantalla. */}
          {settings.name ? <h2 className="profile-name grow">{settings.name}</h2>
            : <button className="btn secondary grow" onClick={() => navigate('profile', 'general')}>{t('Añade tu nombre', 'Add your name')}</button>}
        </div>
        {sessions.length > 0 && <div className="hero-facts">
          <span className="hero-fact"><strong>{sessions.length}</strong>{sessions.length === 1 ? t('entrenamiento', 'workout') : t('entrenamientos', 'workouts')}</span>
          <span className="hero-fact"><strong>{(() => { const ms = sessions.reduce((t, s) => t + sessionDuration(s), 0); return ms >= 10 * 3600000 ? `${Math.round(ms / 3600000)} h` : duration(ms) })()}</strong>{t('en total', 'in total')}</span>
          {sessions.some((s) => sessionVolume(s) > 0)
            ? <span className="hero-fact"><strong>{tons(sessions.reduce((t, s) => t + sessionVolume(s), 0), settings.unit)}</strong>{t('movidos', 'moved')}</span>
            : <span className="hero-fact"><strong>{plural(sessions.reduce((t, s) => t + sessionSets(s), 0), ['serie', 'series'], ['set', 'sets'])}</strong>{t('hechas', 'done')}</span>}
        </div>}
      </section>

      <div className="list-header">{t('Cuerpo y actividad', 'Body and activity')}</div>
      <div className="list">
        <Row icon={Scale} label={t('Medidas corporales', 'Body measurements')} detail={lastWeight !== undefined ? weight(lastWeight, settings.unit).replace(' ', '\u00a0') : undefined} onClick={() => navigate('profile', 'measurements')} />
        {shows(settings, 'photos') && <Row icon={Camera} label={t('Fotos de progreso', 'Progress photos')} onClick={() => navigate('profile', 'photos')} />}
        <Row icon={CalendarDays} label={t('Calendario', 'Calendar')} onClick={() => navigate('profile', 'calendar')} />
        {shows(settings, 'friends') && <Row icon={Users} label={t('Retos con amigos', 'Friend challenges')} detail={data.friends.length ? plural(data.friends.length, ['amigo', 'amigos'], ['friend', 'friends']) : undefined} onClick={() => navigate('profile', 'friends')} />}
      </div>

      <div className="list-header">{t('Ajustes y ayuda', 'Settings and help')}</div>
      <div className="list">
        {/* Instalar es un ajuste de la app, no del programa. */}
        {canInstall && <Row icon={Smartphone} label={t('Instalar en el móvil', 'Install on your phone')} className="accent" onClick={() => void promptInstall()} chevron={false} />}
        <Row icon={SlidersHorizontal} label={t('General', 'General')} stacked detail={`${settings.unit} · ${settings.theme === 'light' ? t('Tema claro', 'Light theme') : settings.theme === 'dark' ? t('Tema oscuro', 'Dark theme') : t('Tema automático', 'Automatic theme')}`} onClick={() => navigate('profile', 'general')} />
        {settings.simpleMode && !!settings.hidden?.length && <Row icon={Sparkles} stacked label={t('Mostrar más funciones', 'Show more features')} detail={t('Comidas, retos…', 'Food, challenges…')} onClick={() => navigate('profile', 'general')} />}
        <Row icon={Dumbbell} label={t('Entrenamiento', 'Training')} stacked detail={`${t('Descanso', 'Rest')} ${rest(settings.defaultRest)} · ${plural(settings.weeklyGoal, ['entreno', 'entrenos'], ['workout', 'workouts'])}/${t('semana', 'week')}`} onClick={() => navigate('profile', 'training')} />
        <Row icon={Bell} label={t('Avisos y sonido', 'Alerts and sound')} stacked detail={settings.restSound ? (settings.voice ? t('Pitido y voz', 'Beep and voice') : t('Pitido', 'Beep')) : settings.voice ? t('Voz', 'Voice') : t('Sin sonido', 'No sound')} onClick={() => navigate('profile', 'alerts')} />
        <Row icon={Database} label={t('Tus datos', 'Your data')} stacked detail={settings.lastBackupAt ? t(`Copia: ${relative(settings.lastBackupAt).toLowerCase()}`, `Backup: ${relative(settings.lastBackupAt).toLowerCase()}`) : t('Sin copia', 'No backup')} onClick={() => navigate('profile', 'data')} />
        {/* Contar un fallo, Proponer una idea, Novedades y Legal, en una subpantalla: antes eran cuatro filas más en la lista. */}
        <Row icon={Lightbulb} label={<>{t('Ayuda y novedades', 'Help and news')}{newsDue(settings.seenVersion) && <> <span className="tag accent">{t('NUEVO', 'NEW')}</span></>}</>} onClick={() => navigate('profile', 'help')} />
      </div>

      <div className="list-header">{t('Herramientas y programa', 'Tools and program')}</div>
      <div className="list">
        {shows(settings, 'calculators') && <>
        <Row icon={Calculator} label={t('Calculadora de 1RM', '1RM calculator')} onClick={() => navigate('profile', '1rm')} />
        <Row icon={Disc} label={t('Calculadora de discos', 'Plate calculator')} onClick={() => navigate('profile', 'plates')} />
        </>}
        {/* Uno solo: «Generar» y «Repetir el cuestionario» acababan en lo mismo (las mismas preguntas y un programa). */}
        <Row icon={WandSparkles} label={t('Generar un programa nuevo', 'Generate a new program')} onClick={() => navigate('routines', 'generate')} />
      </div>
      <p className="list-footer">{t('Versión', 'Version')} {__APP_VERSION__}</p>
      </>}
      <input ref={csvInput} type="file" accept=".csv,text/csv" hidden onChange={(e) => {
        const f = e.target.files?.[0]
        e.target.value = ''
        if (!f) return
        if (f.size > MAX_BACKUP_BYTES) return showToast(t('El archivo es demasiado grande', 'The file is too large'))
        void f.text().then(setCsv)
      }} />
      {csv !== undefined && <Suspense fallback={null}><ImportCsvSheet text={csv} onClose={() => setCsv(undefined)} onDone={() => {}} /></Suspense>}
      <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void importData(f); e.target.value = '' }} />

      {confirmReset && (
        <ActionSheet title={t('¿Borrar todos los datos?', 'Delete all data?')} message={t('Se eliminarán rutinas, historial, comidas, medidas, tu nombre y tus objetivos. Solo se quedan el idioma, el tema y la unidad.', 'Routines, history, food, measurements, your name and your goals will be deleted. Only language, theme and unit are kept.')} onClose={() => setConfirmReset(false)}
          options={[
            { label: t('Borrar todo', 'Delete everything'), destructive: true, onSelect: () => { navigate('home'); withUndo(t('Datos borrados', 'Data deleted'), resetData) } },
            // Las fotos van en su propio almacén y no se pueden deshacer: aparte, para quien quiere irse sin dejar nada.
            { label: t('Borrar todo y también las fotos', 'Delete everything, photos too'), destructive: true, onSelect: () => { navigate('home'); void resetData(); void import('../lib/photos').then((m) => m.deleteAllPhotos()).catch(() => alert(t('Los datos se han borrado, pero las fotos no. Bórralas desde Fotos de progreso.', 'Your data was deleted, but not the photos. Delete them from Progress photos.'))) } },
          ]} />
      )}
      {/* Fuera de las pantallas: también se abren desde «Ayuda y novedades». */}
      {feedback && <FeedbackSheet kind={feedback} onClose={() => setFeedback(undefined)} />}
      {news && <NewsSheet onClose={() => setNews(false)} />}
      {glossary && <GlossarySheet onClose={() => setGlossary(false)} />}
      {toast}
      {askNode}
    </div>
    </>
  )
}

// MARK: Medidas

/** Anotar el ciclo menstrual: apagado de serie; al apagarlo se borran las fechas. */
function CycleSettings() {
  const { cycleTracking, cycleStarts = [] } = useData().settings
  const [date, setDate] = useState(dayKey())
  const [askNode, ask] = useAsk()
  const add = () => updateSettings({ cycleStarts: cleanCycle([...cycleStarts, new Date(`${date}T00:00:00`).getTime()]) })
  return (
    <>
      {askNode}
      <div className="list">
        <label className="list-row">
          <span className="grow">
            {t('Anotar el ciclo menstrual', 'Track menstrual cycle')}
            <span className="small muted" style={{ display: 'block' }}>{t('Opcional. Progreso lo compara con cómo rindes.', 'Optional. Progress compares it with how you perform.')}</span>
          </span>
          <input type="checkbox" className="toggle" checked={cycleTracking === true} onChange={(e) => {
            if (!e.target.checked && cycleStarts.length) return ask(t('¿Borrar las fechas apuntadas?', 'Delete the logged dates?'), t('Borrar', 'Delete'), () => updateSettings({ cycleTracking: undefined, cycleStarts: undefined }))
            updateSettings(e.target.checked ? { cycleTracking: true } : { cycleTracking: undefined, cycleStarts: undefined })
          }} />
        </label>
        {cycleTracking && (
          <>
            <label className="list-row">
              <span className="grow">{t('Empezó el periodo', 'Period started')}</span>
              <input type="date" value={date} max={dayKey()} onChange={(e) => setDate(e.target.value)} />
              <button className="btn secondary btn-sm" disabled={!date || date > dayKey()} onClick={add}>{t('Apuntar', 'Log')}</button>
            </label>
            {[...cycleStarts].reverse().slice(0, 4).map((x) => (
              <div key={x} className="list-row">
                <span className="grow">{day(x)}</span>
                <button className="btn plain btn-sm" onClick={() => updateSettings({ cycleStarts: cleanCycle(cycleStarts.filter((y) => y !== x)) })}>{t('Quitar', 'Remove')}</button>
              </div>
            ))}
          </>
        )}
      </div>
      {cycleTracking && <p className="list-footer">{t('Es un dato de salud: se guarda solo en tu móvil y en las copias que exportes; no va en los resúmenes para amigos.', 'This is health data: it stays on your phone and in backups you export; it is not included in summaries for friends.')}</p>}
    </>
  )
}

/** Resultado de la prueba del aviso con el móvil bloqueado, al volver a la app. */
function LockScreenTestResult() {
  const test = useLockScreenTest()
  const [, setNow] = useState(0)
  // Se vuelve a pintar al volver a la app (el resultado se ve entonces).
  useEffect(() => {
    const onVisible = () => setNow(Date.now())
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])
  if (!test || Date.now() < test.endAt + 1500 || test.pageAt === undefined) return null
  return <Status className="list-row small" style={{ display: 'block' }}>{testVerdict(test)}</Status>
}

function testVerdict(test: LockScreenTest): ReactNode {
  const late = (at: number) => Math.max(0, Math.round((at - test.endAt) / 1000))
  const tips = t('En Samsung: Ajustes → Aplicaciones → Chrome (o Samsung Internet) → Batería → «Sin restricciones». Y en Ajustes → Batería → Límites de uso en segundo plano, quítalo de «Aplicaciones en suspensión» y «en suspensión profunda». Comprueba también que las notificaciones del navegador están permitidas.',
    'On Samsung: Settings → Apps → Chrome (or Samsung Internet) → Battery → "Unrestricted". And in Settings → Battery → Background usage limits, remove it from "Sleeping apps" and "Deep sleeping apps". Also check that notifications are allowed for the browser.')
  if (!test.pageHidden && test.notifiedAt === undefined) {
    return t('El descanso terminó con la app a la vista: bloquea el móvil justo después de tocar «Probar» y vuelve a intentarlo.', 'The rest ended with the app on screen: lock the phone right after tapping "Test" and try again.')
  }
  if (test.notifiedAt !== undefined && late(test.notifiedAt) <= 3) {
    return <>✓ {t('La notificación salió a su hora.', 'The notification fired on time.')} {late(test.pageAt!) > 3 ? t('(La cuenta atrás de la pantalla bloqueada se paró: el aviso lo dio el plan B.)', '(The lock-screen countdown stopped: the backup path sent the alert.)') : ''} {t('Si no la viste, revisa que las notificaciones del navegador estén permitidas y se muestren en la pantalla bloqueada.', 'If you did not see it, check that browser notifications are allowed and shown on the lock screen.')}</>
  }
  const delay = late(test.notifiedAt ?? test.pageAt!)
  return <>{t(`El móvil congeló la app al bloquearlo: el aviso salió con ${delay} s de retraso (al volver a abrirla).`, `The phone froze the app when locked: the alert came ${delay} s late (when you reopened it).`)} {tips}</>
}

const FEATURE_OPTIONS: { id: Feature; label: () => string }[] = [
  { id: 'food', label: () => t('Comidas', 'Food') },
  { id: 'friends', label: () => t('Retos con amigos', 'Friend challenges') },
  { id: 'photos', label: () => t('Fotos de progreso', 'Progress photos') },
  { id: 'wod', label: () => t('Entreno del día', 'Workout of the day') },
  { id: 'calculators', label: () => t('Calculadoras', 'Calculators') },
]

const measureFields: { key: keyof Omit<Measurement, 'id' | 'date'>; label: string; unit?: string }[] = [
  { key: 'weight', get label() { return t('Peso', 'Weight') } },
  { key: 'bodyFat', get label() { return t('Grasa corporal', 'Body fat') }, unit: '%' },
  { key: 'waist', get label() { return t('Cintura', 'Waist') }, unit: 'cm' },
  { key: 'chest', get label() { return t('Pecho', 'Chest') }, unit: 'cm' },
  { key: 'shoulders', get label() { return t('Hombros', 'Shoulders') }, unit: 'cm' },
  { key: 'arm', get label() { return t('Brazo', 'Arm') }, unit: 'cm' },
  { key: 'forearm', get label() { return t('Antebrazo', 'Forearm') }, unit: 'cm' },
  { key: 'thigh', get label() { return t('Muslo', 'Thigh') }, unit: 'cm' },
  { key: 'calf', get label() { return t('Gemelo', 'Calf') }, unit: 'cm' },
  { key: 'neck', get label() { return t('Cuello', 'Neck') }, unit: 'cm' },
  { key: 'hip', get label() { return t('Cadera', 'Hip') }, unit: 'cm' },
]

function measurementSummary(m: Measurement, unit: Unit) {
  return measureFields
    .filter((f) => m[f.key] !== undefined)
    .map((f) => `${f.label} ${f.key === 'weight' ? weight(m.weight!, unit) : `${num(Math.round(m[f.key]! * 10) / 10)} ${f.unit}`}`)
    .join(' · ')
}

/** Gráfica de cualquier medida con al menos 2 registros; el peso, con su tendencia (media de 7 días). */
function MeasureChart({ list, unit }: { list: Measurement[]; unit: Unit }) {
  // La gráfica necesita 2 registros; para poner una meta basta con uno.
  const fields = measureFields.filter((f) => list.filter((m) => m[f.key] !== undefined).length >= (f.key === 'weight' ? 2 : 1))
  const [key, setKey] = useState(fields[0]?.key)
  const field = fields.find((f) => f.key === key) ?? fields[0]
  if (!field) return null
  const isWeight = field.key === 'weight'
  const points = list.filter((m) => m[field.key] !== undefined).map((m) => ({ x: m.date, y: isWeight ? fromKg(m.weight!, unit) : m[field.key]! })).sort((a, b) => a.x - b.x)
  const trend = isWeight && points.length >= 3 ? rollingAverage(points) : undefined
  const perWeek = isWeight ? weeklyTrend(points) : undefined
  const u = field.unit ?? unit
  const change = points[points.length - 1].y - points[0].y
  return (
    <Card title={field.label} icon={Scale}>
      {fields.length > 1 && (
        <div className="chip-row">
          {fields.map((f) => <Chip key={f.key} label={f.label} active={f.key === field.key} onClick={() => setKey(f.key)} />)}
        </div>
      )}
      {points.length >= 2 ? (
        <>
          <LineChart points={points} trend={trend} />
          <span className="small muted bold">{`${change >= 0 ? '+' : '−'}${num(Math.abs(change))} ${u} ${t('desde el', 'since')} ${shortDay(points[0].x)}`}</span>
        </>
      ) : (
        <span className="small muted">{`${num(points[0].y)} ${u} · ${shortDay(points[0].x)}. ${t('Con otro registro verás la gráfica.', 'One more entry and you will see the chart.')}`}</span>
      )}
      {field.key !== 'weight' && <MeasureGoalRow key={field.key} field={field.key} label={field.label} unit={u} list={list} />}
      {trend && (
        <span className="small muted">
          {t('La línea naranja es la media de 7 días: el peso sube y baja cada día por el agua y la sal, la tendencia es lo que cuenta.', 'The orange line is the 7-day average: weight goes up and down daily with water and salt; the trend is what matters.')}
          {perWeek !== undefined && ` ${t(`Ahora: ${perWeek >= 0 ? '+' : '−'}${num(Math.abs(perWeek))} ${u} por semana.`, `Now: ${perWeek >= 0 ? '+' : '−'}${num(Math.abs(perWeek))} ${u} a week.`)}`}
        </span>
      )}
    </Card>
  )
}

/** Meta de una medida (el peso tiene la suya en Progreso, con fecha y ritmo). */
function MeasureGoalRow({ field, label, unit, list }: { field: BodyMeasureKey; label: string; unit: string; list: Measurement[] }) {
  const goals = useData().settings.measureGoals
  const goal = goals?.[field]
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const st = goal && measureGoalStatus(goal, field, list)
  const current = [...list].sort((a, b) => b.date - a.date).find((m) => m[field] !== undefined)?.[field]
  const value = parseDecimal(text)
  const [min, max] = MEASURE_RANGE[field]
  const valid = value !== null && value >= min && value <= max && value !== current
  const open = () => { setText(goal ? editable(goal.value) : ''); setEditing(true) }
  const save = () => {
    if (!valid || current === undefined) return
    updateSettings({ measureGoals: { ...goals, [field]: { value, from: current, createdAt: Date.now() } } })
    setEditing(false)
  }
  const remove = () => {
    withUndo(t('Meta quitada', 'Goal removed'), () => update((d) => { delete d.settings.measureGoals?.[field] }))
    setEditing(false)
  }
  return (
    <>
      {goal && st && (
        <div className="measure-goal">
          <span className="small bold">{t('Meta', 'Goal')}: {num(goal.value)} {unit}</span>
          <span className="small muted">{st.done ? t('✓ Conseguida', '✓ Reached') : t(`Faltan ${num(Math.round(st.left * 10) / 10)} ${unit}`, `${num(Math.round(st.left * 10) / 10)} ${unit} to go`)}</span>
          <span className="measure-goal-bar" role="meter" aria-label={t('Meta', 'Goal')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(st.progress * 100)}>
            <span style={{ width: `${st.progress * 100}%` }} />
          </span>
        </div>
      )}
      <button className="btn secondary btn-sm" onClick={open}><Target size={16} /> {goal ? t('Cambiar la meta', 'Change the goal') : t('Poner meta', 'Set a goal')}</button>
      {editing && (
        <Sheet title={`${t('Meta', 'Goal')}: ${label}`} onClose={() => setEditing(false)}
          left={<button className="nav-btn" onClick={() => setEditing(false)}>{t('Cancelar', 'Cancel')}</button>}
          right={<button className="nav-btn bold" disabled={!valid} onClick={save}>{t('Guardar', 'Save')}</button>}>
          <div className="list">
            <label className="list-row">
              <span className="grow">{label}</span>
              <input inputMode="decimal" placeholder="—" aria-label={`${t('Meta', 'Goal')} (${unit})`} style={{ textAlign: 'right', width: 90 }} value={text} onChange={(e) => setText(e.target.value)} />
              <span className="muted" style={{ width: 28 }}>{unit}</span>
            </label>
          </div>
          {current !== undefined && <p className="list-footer" style={{ margin: 0 }}>{t(`Ahora: ${num(current)} ${unit}.`, `Now: ${num(current)} ${unit}.`)}</p>}
          {goal && <button className="btn secondary danger" onClick={remove}>{t('Quitar la meta', 'Remove the goal')}</button>}
        </Sheet>
      )}
    </>
  )
}

export function MeasurementsScreen() {
  const data = useData()
  const unit = data.settings.unit
  const list = [...data.measurements].sort((a, b) => b.date - a.date)
  const [adding, setAdding] = useState(false)
  const [selected, setSelected] = useState<Measurement>()
  const [editing, setEditing] = useState<Measurement>()
  const [all, setAll] = useState(false)

  return (
    <>
      <NavBar showBack title={t('Medidas', 'Measurements')} right={<button className="nav-btn bold" onClick={() => setAdding(true)}>{t('Añadir', 'Add')}</button>} />
      <div className="screen with-nav">
        {list.length === 0 ? (
          <Empty icon={Scale} title={t('Sin medidas', 'No measurements')} message={t('Registra tu peso y medidas para ver cómo cambia tu cuerpo.', 'Log your weight and measurements to see how your body changes.')}
            action={<button className="btn primary" onClick={() => setAdding(true)}>{t('Añadir medida', 'Add measurement')}</button>} />
        ) : (
          <>
            <MeasureChart list={list} unit={unit} />
            <h2 className="list-header">{t('Registros', 'Entries')}</h2>
            <div className="list">
              {(all ? list : list.slice(0, 8)).map((m) => (
                <button key={m.id} className="list-row" onClick={() => setSelected(m)}>
                  <span className="grow">
                    <span className="bold" style={{ display: 'block' }}>{day(m.date)}</span>
                    <span className="small muted">{measurementSummary(m, unit)}</span>
                  </span>
                </button>
              ))}
            </div>
            {list.length > 8 && <button className="btn secondary btn-sm" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t('Ver menos', 'Show less') : t(`Ver los ${list.length} registros`, `Show all ${list.length} entries`)}</button>}
          </>
        )}
      </div>
      {adding && <MeasurementEditor unit={unit} onClose={() => setAdding(false)} />}
      {editing && <MeasurementEditor unit={unit} entry={editing} onClose={() => setEditing(undefined)} />}
      {selected && (
        <ActionSheet onClose={() => setSelected(undefined)} options={[{
          label: t('Editar registro', 'Edit entry'), onSelect: () => setEditing(selected),
        }, {
          label: t('Eliminar registro', 'Delete entry'), destructive: true,
          onSelect: () => withUndo(t('Medida eliminada', 'Measurement deleted'), () => {
            update((d) => {
              d.measurements = d.measurements.filter((m) => m.id !== selected.id)
              // El peso que dominadas y fondos copiaron de esta medida se quita con ella (si no, un 180 por 80 inflaba las marcas).
              if (selected.weight !== undefined) forgetBodyweight(d, selected.weight)
            })
            fillBodyweights()
          }),
        }]} />
      )}
    </>
  )
}

function MeasurementEditor({ unit, entry, onClose }: { unit: Unit; entry?: Measurement; onClose: () => void }) {
  // Al editar, lo que no se toca se guarda tal cual (pasar a libras y volver cambiaba los decimales).
  const [initial] = useState(() => Object.fromEntries(entry
    ? measureFields.flatMap((f) => { const v = entry[f.key]; return v === undefined ? [] : [[f.key, editable(f.key === 'weight' ? Math.round(fromKg(v, unit) * 10) / 10 : v)]] })
    : []) as Record<string, string>)
  const [date, setDate] = useState(() => dayKey(entry?.date))
  const [values, setValues] = useState(initial)
  // Una medida de 0 o negativa no se guarda (perímetros negativos al pegar un «-»), y fuera de lo posible
  // (1000000000 kg, 250 % de grasa) tampoco: rompía las gráficas y la meta de peso.
  const parsed = Object.fromEntries(measureFields.map((f) => { const v = parseDecimal(values[f.key] ?? ''); return [f.key, v !== null && v > 0 ? v : null] }))
  const outOfRange = measureFields.filter((f) => {
    const v = parsed[f.key]
    if (v === null) return !!values[f.key]?.trim()
    const [min, max] = MEASURE_RANGE[f.key]
    const value = f.key === 'weight' ? toKg(v, unit) : v
    return value < min || value > max
  })
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(new Date(`${date}T12:00:00`).getTime()) && date >= '2000-01-01' && date <= dayKey()
  const empty = Object.values(parsed).every((v) => v === null)
  // Grasa estimada con cintura y cuello (y cadera, en mujeres), si no se escribe a mano.
  const { nutrition } = useData().settings
  const estimate = parsed.bodyFat === null && nutrition?.sex && nutrition.heightCm && parsed.waist && parsed.neck
    ? navyBodyFat({ sex: nutrition.sex, heightCm: nutrition.heightCm, waist: parsed.waist, neck: parsed.neck, hip: parsed.hip ?? undefined }) : undefined

  const save = () => {
    update((d) => {
      const sameDay = entry && dayKey(entry.date) === date
      // Hoy: con la hora real, para que sea la pesada más reciente (a las 12:00 quedaba por debajo de la automática del cuestionario).
      const m: Measurement = { id: entry?.id ?? uid(), date: sameDay ? entry.date : date === dayKey(Date.now()) ? Date.now() : Math.min(new Date(`${date}T12:00:00`).getTime(), Date.now()) }
      for (const f of measureFields) {
        const v = parsed[f.key]
        if (entry && values[f.key] === initial[f.key] && entry[f.key] !== undefined) m[f.key] = entry[f.key]
        else if (v !== null) m[f.key] = f.key === 'weight' ? toKg(v, unit) : v
      }
      // Al editar: si borras la grasa, se queda borrada; si era la estimada y cambias cintura, cuello o cadera, se recalcula.
      const cleared = !!initial.bodyFat && !values.bodyFat?.trim()
      const tape = (['waist', 'neck', 'hip'] as const).some((k) => values[k] !== initial[k])
      const wasEstimate = !!entry && entry.bodyFat !== undefined && values.bodyFat === initial.bodyFat && nutrition?.sex && nutrition.heightCm && entry.waist && entry.neck
        && navyBodyFat({ sex: nutrition.sex, heightCm: nutrition.heightCm, waist: entry.waist, neck: entry.neck, hip: entry.hip }) === entry.bodyFat
      if (wasEstimate && tape) {
        const next = m.waist && m.neck ? navyBodyFat({ sex: nutrition.sex!, heightCm: nutrition.heightCm!, waist: m.waist, neck: m.neck, hip: m.hip }) : undefined
        if (next === undefined) delete m.bodyFat
        else m.bodyFat = next
      } else if (m.bodyFat === undefined && estimate !== undefined && !cleared && (!entry || tape)) m.bodyFat = estimate
      // Un peso corregido también se corrige en las dominadas y fondos que lo habían copiado.
      const corrected = entry?.weight !== undefined && m.weight !== entry.weight ? entry.weight : undefined
      const i = d.measurements.findIndex((x) => x.id === m.id)
      if (i >= 0) d.measurements[i] = m
      else d.measurements.push(m)
      // Después de guardar la nueva: cuenta como pesada.
      if (corrected !== undefined) forgetBodyweight(d, corrected)
    })
    // Con el peso ya conocido, las dominadas y fondos que no lo tenían pasan a contarlo.
    fillBodyweights()
    onClose()
  }

  return (
    <Sheet title={entry ? t('Editar medida', 'Edit measurement') : t('Nueva medida', 'New measurement')} onClose={onClose}
      left={<button className="nav-btn" onClick={onClose}>{t('Cancelar', 'Cancel')}</button>}
      right={<button className="nav-btn bold" disabled={empty || !validDate || outOfRange.length > 0} onClick={save}>{t('Guardar', 'Save')}</button>}>
      <div className="list">
        <label className="list-row">
          <span className="grow">{t('Fecha', 'Date')}</span>
          <input type="date" value={date} max={dayKey()} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      <div className="list">
        {measureFields.map((f) => (
          <label key={f.key} className="list-row">
            <span className="grow">{f.label}</span>
            <input inputMode="decimal" placeholder="—" aria-label={`${f.label} (${f.unit ?? unit})`} style={{ textAlign: 'right', width: 90 }} value={values[f.key] ?? ''}
              onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
            <span className="muted" style={{ width: 28 }}>{f.unit ?? unit}</span>
          </label>
        ))}
      </div>
      {(!validDate || outOfRange.length > 0) && (
        <p className="small muted" role="alert" style={{ margin: 0, textAlign: "center" }}>
          {!validDate ? t('Elige una fecha (hoy o antes).', 'Pick a date (today or earlier).')
            : t(`Revisa: ${outOfRange.map((f) => f.label.toLowerCase()).join(', ')}. No parece un valor posible.`, `Check: ${outOfRange.map((f) => f.label.toLowerCase()).join(', ')}. That does not look like a possible value.`)}
        </p>
      )}
      <p className="list-footer" style={{ margin: 0 }}>
        {estimate !== undefined
          ? (nutrition?.sex === 'f'
            ? t(`Grasa corporal estimada: ${editable(estimate)} % (fórmula de la Marina de EE. UU., con cintura, cuello y cadera). Se guardará si no escribes otra. Es orientativa: puede fallar 3-4 puntos.`,
              `Estimated body fat: ${editable(estimate)}% (US Navy formula, from waist, neck and hip). It will be saved unless you type your own. It is approximate: it can be 3-4 points off.`)
            : t(`Grasa corporal estimada: ${editable(estimate)} % (fórmula de la Marina de EE. UU., con cintura y cuello). Se guardará si no escribes otra. Es orientativa: puede fallar 3-4 puntos.`,
              `Estimated body fat: ${editable(estimate)}% (US Navy formula, from waist and neck). It will be saved unless you type your own. It is approximate: it can be 3-4 points off.`))
          : nutrition?.sex && nutrition.heightCm
            ? (nutrition.sex === 'f'
              ? t('Si no sabes tu grasa corporal, apunta cintura, cuello y cadera (en cm) y la estimamos.', 'If you do not know your body fat, enter waist, neck and hip (in cm) and we will estimate it.')
              : t('Si no sabes tu grasa corporal, apunta cintura y cuello (en cm) y la estimamos.', 'If you do not know your body fat, enter waist and neck (in cm) and we will estimate it.'))
            : t('Para estimar la grasa corporal con cintura y cuello necesitamos tu altura y sexo: ponlos en Comidas → Objetivo.', 'To estimate body fat from waist and neck we need your height and sex: set them in Food → Goal.')}
      </p>
    </Sheet>
  )
}

/** Descarga el .ics con los días de entreno: el móvil lo abre con su calendario para añadirlo. */
function addToCalendar(days: number[], time: string) {
  const text = trainingCalendar(days, time, t('Entrenar (Serix)', 'Workout (Serix)'), t('Hoy toca entrenar', 'Time to train today'))
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'serix-entrenos.ics'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

// MARK: Calendario

export function CalendarScreen() {
  const data = useData()
  const sessions = useMemo(() => finishedSessions(data), [data])
  const [month, setMonth] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [selected, setSelected] = useState<number>()
  const byDay = new Map<number, typeof sessions>()
  for (const s of sessions) {
    const k = startOfDay(s.start).getTime()
    byDay.set(k, [...(byDay.get(k) ?? []), s])
  }
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const leading = (month.getDay() + 6) % 7
  const cells: (Date | null)[] = [...Array(leading).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))]
  const trainedThisMonth = cells.filter((d) => d && byDay.has(d.getTime())).length
  const today = startOfDay(Date.now()).getTime()
  const shift = (n: number) => {
    setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1))
    setSelected(undefined)
  }

  return (
    <>
      <NavBar showBack title={t('Calendario', 'Calendar')} />
      <div className="screen with-nav">
        <Card>
          <div className="row between">
            <button className="icon-btn" onClick={() => shift(-1)} aria-label={t('Mes anterior', 'Previous month')}><ChevronLeft size={20} /></button>
            <strong>{monthYear(month)}</strong>
            <button className="icon-btn" onClick={() => shift(1)} aria-label={t('Mes siguiente', 'Next month')}><ChevronRight size={20} /></button>
          </div>
          <div className="calendar">
            {t('LMXJVSD', 'MTWTFSS').split('').map((l, i) => <span key={i} className="tiny muted bold">{l}</span>)}
            {cells.map((d, i) => {
              if (!d) return <span key={`e${i}`} />
              const time = d.getTime()
              const trained = byDay.has(time)
              return (
                <button key={time} className={`day ${trained ? 'trained' : ''} ${time === today ? 'today' : ''} ${selected === time ? 'selected' : ''}`}
                  onClick={() => setSelected(trained ? time : undefined)}>
                  {d.getDate()}
                </button>
              )
            })}
          </div>
          <span className="small muted" style={{ textAlign: 'center' }}>
            {t(`${plural(trainedThisMonth, ['día entrenado', 'días entrenados'], ['', ''])} este mes`, `${plural(trainedThisMonth, ['', ''], ['day', 'days'])} trained this month`)}
          </span>
        </Card>
        {selected !== undefined && byDay.get(selected) ? (
          <>
            <div className="list-header">{day(selected)}</div>
            <div className="list">
              {byDay.get(selected)!.map((s) => <SessionRow key={s.id} session={s} unit={data.settings.unit} onClick={() => navigate('progress', 'session', s.id)} />)}
            </div>
          </>
        ) : (() => {
          // Sin día elegido, los entrenos del mes (lo más reciente arriba).
          const end = new Date(month.getFullYear(), month.getMonth() + 1, 1).getTime()
          const inMonth = sessions.filter((s) => s.start >= month.getTime() && s.start < end).sort((a, b) => b.start - a.start)
          return inMonth.length > 0 && (
            <>
              <div className="list-header">{t('Entrenos del mes', 'Workouts this month')}</div>
              <div className="list">
                {inMonth.map((s) => <SessionRow key={s.id} session={s} unit={data.settings.unit} onClick={() => navigate('progress', 'session', s.id)} />)}
              </div>
            </>
          )
        })()}
      </div>
    </>
  )
}

// MARK: Herramientas

function NumberField({ label, value, onChange, suffix }: { label: string; value: string; onChange: (v: string) => void; suffix: ReactNode }) {
  return (
    <label className="list-row">
      <span className="grow">{label}</span>
      <input inputMode="decimal" placeholder="0" style={{ textAlign: 'right', width: 100, fontSize: 17 }} value={value} onChange={(e) => onChange(e.target.value)} />
      <span className="muted">{suffix}</span>
    </label>
  )
}

export function OneRepMaxScreen() {
  const { unit } = useData().settings
  const [w, setW] = useState('')
  const [reps, setReps] = useState(5)
  const lifted = parseDecimal(w) ?? 0
  // El mismo tope que la calculadora de discos: 999999 kg daba un «1RM» de más de un millón.
  const value = lifted > MAX_PLATE_TARGET ? 0 : e1rm(lifted, reps)
  const hint = (pct: number) =>
    pct >= 95 ? '~2 reps' : pct >= 90 ? '~3-4 reps' : pct >= 85 ? '~5-6 reps' : pct >= 80 ? '~7-8 reps' : pct >= 75 ? '~9-10 reps' : pct >= 70 ? '~11-12 reps' : t('calentamiento / técnica', 'warm-up / technique')
  return (
    <>
      <NavBar showBack title={t('Calculadora de 1RM', '1RM calculator')} />
      <div className="screen with-nav">
        <div className="list">
          <NumberField label={t('Peso levantado', 'Weight lifted')} value={w} onChange={setW} suffix={unit} />
          <div className="list-row reps-row">
            <span className="grow">{t('Repeticiones', 'Reps')}</span>
            <span className="reps-controls">
              <button className="icon-btn" onClick={() => setReps(Math.max(1, reps - 1))}>−</button>
              <strong style={{ minWidth: 28, textAlign: 'center' }}>{reps}</strong>
              <button className="icon-btn" onClick={() => setReps(Math.min(20, reps + 1))}>+</button>
            </span>
          </div>
        </div>
        <p className="list-footer">{t('Fórmula de Epley. Es más fiable con series de 10 repeticiones o menos.', 'Epley formula. It is most reliable with sets of 10 reps or fewer.')}</p>
        {lifted > MAX_PLATE_TARGET && <p className="small muted" role="alert">{t(`Pon un peso de hasta ${MAX_PLATE_TARGET} ${unit}.`, `Enter a weight up to ${MAX_PLATE_TARGET} ${unit}.`)}</p>}
        {value > 0 && (
          <>
            <Card>
              <span className="muted" style={{ textAlign: 'center' }}>{t('1RM estimado', 'Estimated 1RM')}</span>
              <span className="big-number" style={{ textAlign: 'center' }}>{num(value)} {unit}</span>
            </Card>
            <div className="list-header">{t('Porcentajes de trabajo', 'Working percentages')}</div>
            <div className="list">
              {[95, 90, 85, 80, 75, 70, 65, 60, 50].map((pct) => (
                <div key={pct} className="list-row">
                  <strong style={{ width: 52 }}>{pct} %</strong>
                  <span className="grow small muted">{hint(pct)}</span>
                  {/* Hacia abajo, al peso que existe (escalera de pesos, con el salto de tus discos): redondeando, el 95 % salía por encima del propio 1RM. */}
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>{num(fromKg(atMost(toKg((value * pct) / 100, unit), { exerciseId: '', unit, equipment: 'barbell' }), unit))} {unit}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  )
}

const MAX_PLATE_TARGET = 1500

export function PlatesScreen() {
  const { unit } = useData().settings
  const [target, setTarget] = useState('')
  const total = parseDecimal(target) ?? 0
  return (
    <>
      <NavBar showBack title={t('Calculadora de discos', 'Plate calculator')} />
      <div className="screen with-nav">
        <div className="list">
          <NumberField label={t('Peso objetivo', 'Target weight')} value={target} onChange={setTarget} suffix={unit} />
        </div>
        {/* Tope: con un peso absurdo (9999999) se pintaban cientos de miles de discos y la pestaña se colgaba. */}
        {total > MAX_PLATE_TARGET
          ? <p className="small muted" role="alert">{t(`Pon un peso de hasta ${MAX_PLATE_TARGET} ${unit}.`, `Enter a weight up to ${MAX_PLATE_TARGET} ${unit}.`)}</p>
          : total > 0 && <Card title={t('Discos por lado', 'Plates per side')}><PlatesView weightKg={toKg(total, unit)} showTotal={false} /></Card>}
        <PlateInventory />
      </div>
    </>
  )
}


/**
 * Descargar de una vez lo que solo se guarda al usarlo (escáner de códigos, productos del súper y lector
 * de etiquetas), para el gimnasio o el súper sin cobertura. No sale si no hay service worker.
 */
function OfflineRow() {
  const [state, setState] = useState<OfflineProgress>()
  const [busy, setBusy] = useState(false)
  const [toast, showToast] = useToast()
  useEffect(() => { void offlineStatus().then(setState) }, [])
  if (!state) return null
  const ready = state.done >= state.total
  const start = async () => {
    setBusy(true)
    const end = await prepareOffline(setState)
    setBusy(false)
    if (end?.failed) showToast(t('No se pudo descargar todo: prueba con mejor conexión', 'Could not download everything: try with a better connection'))
    else if (end) showToast(t('Listo: todo funciona sin conexión', 'Done: everything works offline'))
  }
  return (
    <>
      <div className="list">
        <Row icon={CloudOff} label={t('Usar sin conexión', 'Use offline')} stacked chevron={false}
          detail={ready ? t('Todo descargado', 'All downloaded') : busy ? `${Math.round((state.done / state.total) * 100)} %` : t('Descargar (~17 MB)', 'Download (~17 MB)')}
          onClick={ready || busy ? undefined : () => void start()} />
      </div>
      <p className="list-footer">{t('Entrenar y apuntar comidas ya funciona sin conexión. Esto añade el escáner, los productos del súper y el lector de etiquetas.', 'Training and food logging already work offline. This adds the scanner, supermarket products and the label reader.')}</p>
      {toast}
    </>
  )
}

/** Pausar la racha por vacaciones, enfermedad o lesión, también desde un día ya pasado (si te acuerdas tarde). */
function PauseRow() {
  const { pauses } = useData().settings
  const [from, setFrom] = useState(dayKey())
  const pause = activePause(pauses)
  const row = useRef<HTMLDivElement>(null)
  // El botón pulsado cambia por otro: el foco se queda en la fila y se dice lo que ha pasado.
  const change = (next: Pause[], said: string) => {
    updateSettings({ pauses: next })
    row.current?.focus({ preventScroll: true })
    announce(said)
  }
  return (
    <div ref={row} tabIndex={-1} className="list-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
      <span>
        {t('Pausa', 'Pause')}
        <span className="small muted" style={{ display: 'block' }}>{pause
          ? t(`En pausa desde el ${shortDay(pause.from)}. Se quita sola al terminar un entreno`, `Paused since ${shortDay(pause.from)}. It ends by itself when you finish a workout`)
          : t('Por vacaciones, enfermedad o lesión: no pierdes la racha ni salen avisos de entrenar', 'For holidays, illness or injury: your streak is safe and you get no reminders to train')}</span>
      </span>
      {pause ? (
        <button className="btn secondary btn-sm" onClick={() => change(endPause(pauses), t('Pausa terminada', 'Pause ended'))}>{t('Reanudar', 'Resume')}</button>
      ) : (
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <label className="row" style={{ gap: 6 }}>
            <span className="small muted">{t('Desde', 'From')}</span>
            <input type="date" className="field" style={{ width: 'auto', padding: '6px 10px' }} value={from} min="2000-01-01" max={dayKey()} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <button className="btn secondary btn-sm grow" disabled={!from || from < '2000-01-01' || from > dayKey()} onClick={() => change(startPause(pauses, new Date(`${from}T12:00:00`).getTime()), t('Racha en pausa', 'Streak paused'))}>{t('Pausar', 'Pause')}</button>
        </div>
      )}
    </div>
  )
}


/** Las palabras del gimnasio que quien empieza no tiene por qué saber. */
function GlossarySheet({ onClose }: { onClose: () => void }) {
  const terms: [string, string][] = [
    [t('Serie', 'Set'), t('Un grupo de repeticiones seguidas, sin parar. Entre una serie y otra descansas.', 'A group of reps in a row without stopping. You rest between sets.')],
    [t('Repetición', 'Rep'), t('Cada vez que haces el movimiento completo una vez (bajar y subir).', 'Each time you do the whole movement once (down and up).')],
    [t('RPE (esfuerzo)', 'RPE (effort)'), t('Del 1 al 10, lo cerca que acabas del límite. RPE 8 = te quedaban 2 repeticiones; RPE 10 = no podías más.', 'From 1 to 10, how close to your limit you finish. RPE 8 = 2 reps left; RPE 10 = you could not do more.')],
    [t('1RM / máximo estimado (e1RM)', '1RM / estimated max (e1RM)'), t('El peso que podrías levantar una sola vez. Se calcula con tus series, no hace falta probarlo.', 'The weight you could lift once. It is worked out from your sets; you do not need to test it.')],
    [t('AMRAP', 'AMRAP'), t('«Tantas como puedas»: el máximo de rondas o repeticiones en un tiempo.', '“As many as you can”: the most rounds or reps in a set time.')],
    [t('EMOM', 'EMOM'), t('Cada minuto en punto haces una tarea, y descansas lo que sobre del minuto.', 'You do a task at the start of every minute and rest for what is left of it.')],
    [t('Lastre / peso extra', 'Added weight'), t('El peso que añades a tu propio cuerpo (con un cinturón o una mochila) en dominadas, fondos, flexiones…', 'The weight you add on top of your own body (with a belt or a backpack) in pull-ups, dips, push-ups…')],
    [t('Peso movido', 'Weight moved'), t('Todo lo que levantas en total: series × repeticiones × peso.', 'Everything you lift in total: sets × reps × weight.')],
    [t('Superserie', 'Superset'), t('Dos ejercicios seguidos sin descansar entre ellos; descansas al acabar la ronda.', 'Two exercises back to back with no rest between them; you rest after the round.')],
    [t('Descarga', 'Deload'), t('Una semana más suave (menos peso o series) para recuperarte y seguir progresando.', 'An easier week (less weight or fewer sets) to recover and keep progressing.')],
    [t('Hidratos', 'Carbs'), t('Hidratos de carbono: pan, arroz, pasta, fruta, patata… Son tu principal fuente de energía.', 'Carbohydrates: bread, rice, pasta, fruit, potato… Your main source of energy.')],
    [t('Top set y back-off', 'Top set and back-off'), t('El top set es tu serie más pesada del día; las back-off son series con menos peso y más repeticiones justo después.', 'The top set is your heaviest set of the day; back-off sets are lighter, higher-rep sets right after it.')],
    [t('Ritmo (pace)', 'Pace'), t('Lo que tardas en hacer un kilómetro: 5:30 min/km es correr cada kilómetro en cinco minutos y medio.', 'How long you take per kilometre: 5:30 min/km means each kilometre in five and a half minutes.')],
    [t('RIR', 'RIR'), t('Repeticiones que te quedaban en reserva al acabar la serie: RIR 2 es lo mismo que RPE 8.', 'Reps in reserve when you finish a set: RIR 2 is the same as RPE 8.')],
    [t('Drop set', 'Drop set'), t('Al acabar la serie quitas peso y sigues sin descansar para sacar más repeticiones.', 'When the set ends you lower the weight and keep going without rest for more reps.')],
    [t('C (calentamiento)', 'W (warm-up)'), t('Las series con una «C» son de calentamiento: van más ligeras y no cuentan en tu volumen ni en tus récords.', 'Sets with a “W” are warm-ups: lighter, and they do not count towards your volume or records.')],
    [t('WOD', 'WOD'), t('El entreno del día: una tanda corta e intensa, distinta cada día.', 'The workout of the day: a short, intense session that changes daily.')],
    [t('Por tiempo', 'For time'), t('Hacer el trabajo marcado lo antes posible: cuenta lo que tardas.', 'Do the set work as fast as you can: your time is the score.')],
    [t('Tabata', 'Tabata'), t('Intervalos de 20 segundos a tope y 10 de descanso, ocho veces seguidas.', 'Intervals of 20 seconds all out and 10 of rest, eight times in a row.')],
    [t('Tempo', 'Tempo'), t('El ritmo de cada repetición, en segundos: 3-1-1 es bajar en 3, parar 1 y subir en 1.', 'The pace of each rep, in seconds: 3-1-1 means 3 down, 1 pause and 1 up.')],
    [t('Isométrico', 'Isometric'), t('Aguantar una postura sin moverte, como la plancha.', 'Holding a position without moving, like a plank.')],
    [t('Déficit', 'Deficit'), t('Comer menos calorías de las que gastas: así se pierde grasa.', 'Eating fewer calories than you burn: that is how you lose fat.')],
    [t('Calentamiento', 'Warm-up'), t('Series ligeras antes de las de verdad, para preparar el músculo y la técnica.', 'Light sets before the real ones, to prepare the muscle and the technique.')],
  ]
  return (
    <Sheet title={t('Glosario', 'Glossary')} onClose={onClose} right={<button className="nav-btn bold" onClick={onClose}>{t('Cerrar', 'Close')}</button>}>
      <div className="list">
        {terms.map(([term, text]) => (
          <div key={term} className="list-row" style={{ display: 'block' }}>
            <strong className="bold">{term}</strong>
            <span className="small muted" style={{ display: 'block' }}>{text}</span>
          </div>
        ))}
      </div>
    </Sheet>
  )
}
