import { isIsolation } from '../lib/isolation'
import { unitFor, exerciseUnit } from '../lib/weightLadder'
import { ChartLine, Info, PencilLine, Plus, Search, SlidersHorizontal, Star, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react'
import { LineChart } from '../components/charts'
import { MuscleMap, MusclePicker } from '../components/MuscleMap'
import { ExerciseNoteField } from '../components/ExerciseNote'
import { CustomExerciseSheet } from '../components/CustomExerciseSheet'
import { RepRecordsCard } from '../components/RepRecords'
import { COMMON_MISTAKES } from '../lib/commonMistakes'
import { ActionSheet, Card, Chip, Empty, LargeTitle, NavBar, Segmented, Sheet, StatBand, Thumb, useCatalog, useProgressive, useToast } from '../components/ui'
import { emptyFilter, loadSteps, type Catalog, type Exercise, type ExerciseFilter, type ExerciseTag } from '../lib/catalog'
import { clock, fromKg, int, num, relative, type Unit } from '../lib/format'
import { bodyPartLabel, bodyPartOrder, categoryKeys, categoryLabel, equipmentLabel, levelLabel, muscleLabel } from '../lib/labels'
import { navigate } from '../lib/router'
import { exerciseHistory, exerciseUsage, type ExerciseUsage } from '../lib/stats'
import { alternatives } from '../lib/alternatives'
import { orderPickerExercises } from '../lib/exercisePicker'
import { equipmentInfo, equipmentProfiles, STAPLES, type EquipmentProfile, needsLowImpact } from '../lib/generator'
import { finishedSessions, update, updateSettings, useData } from '../lib/store'
import { defaultTargetSeconds, defaultTracking, setShortText, trackingOf } from '../lib/tracking'
import { addsLoad } from '../lib/bodyweight'
import { dataLang, plural, t } from '../lib/i18n'

// Las figuras de movimiento pesan bastante: se cargan aparte, al abrir la ficha de un ejercicio.
const MoveFigure = lazy(() => import('../components/MoveFigure').then((m) => ({ default: m.MoveFigure })))

export function toggleFavorite(id: string) {
  update((d) => {
    const favs = d.settings.favorites
    d.settings.favorites = favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id]
  })
}

const TAGS: [ExerciseTag, () => string][] = [
  ['functional', () => t('Funcional', 'Functional')],
  ['home', () => t('En casa', 'At home')],
]

function FilterBar({ filter, setFilter }: { filter: ExerciseFilter; setFilter: (f: ExerciseFilter) => void }) {
  const catalog = useCatalog()
  const { settings } = useData()
  const myGear = equipmentInfo(settings.equipment)
  const [open, setOpen] = useState(false)
  // El filtro guarda una copia de la lista de material: si «Mi material» cambia (aquí, en otra pantalla o en
  // Perfil), se pone al día para que la lista coincida con lo que dice el chip.
  useEffect(() => {
    if (filter.allowedEquipment && filter.allowedEquipment.join() !== myGear.allowed.join()) setFilter({ ...filter, allowedEquipment: myGear.allowed })
  })
  const active = [filter.muscle, filter.equipment, filter.category, filter.allowedEquipment].filter(Boolean).length + (filter.favoritesOnly ? 1 : 0)
  return (
    <>
      <div className="row">
        <label className="search grow">
          <Search size={18} />
          <input
            type="search"
            aria-label={t('Buscar ejercicio', 'Search exercises')} placeholder={t('Buscar ejercicio', 'Search exercises')}
            value={filter.query}
            onChange={(e) => setFilter({ ...filter, query: e.target.value })}
          />
          {filter.query && (
            <button onClick={() => setFilter({ ...filter, query: '' })} aria-label={t('Borrar', 'Clear')}><X size={18} /></button>
          )}
        </label>
        <button className={`icon-btn ${active ? 'on' : ''}`} onClick={() => setOpen(true)} aria-label={active ? t(`Filtros (${active} activos)`, `Filters (${active} on)`) : t('Filtros', 'Filters')}>
          <SlidersHorizontal size={19} />
        </button>
      </div>
      {active > 0 && (
        <div className="chips">
          {filter.allowedEquipment && <Chip active label={t(`Con mi material: ${myGear.label}`, `My equipment: ${myGear.label}`)} icon={X} ariaLabel={t('Quitar filtro: con mi material', 'Remove filter: my equipment')} onClick={() => setFilter({ ...filter, allowedEquipment: undefined })} />}
          {filter.favoritesOnly && <Chip active label={t('Favoritos', 'Favourites')} icon={X} ariaLabel={`${t('Quitar filtro', 'Remove filter')}: ${t('Favoritos', 'Favourites')}`} onClick={() => setFilter({ ...filter, favoritesOnly: false })} />}
          {filter.muscle && <Chip active label={muscleLabel(filter.muscle)} icon={X} ariaLabel={`${t('Quitar filtro', 'Remove filter')}: ${muscleLabel(filter.muscle)}`} onClick={() => setFilter({ ...filter, muscle: undefined })} />}
          {filter.equipment && <Chip active label={equipmentLabel(filter.equipment)} icon={X} ariaLabel={`${t('Quitar filtro', 'Remove filter')}: ${equipmentLabel(filter.equipment)}`} onClick={() => setFilter({ ...filter, equipment: undefined })} />}
          {filter.category && <Chip active label={categoryLabel(filter.category)} icon={X} ariaLabel={`${t('Quitar filtro', 'Remove filter')}: ${categoryLabel(filter.category)}`} onClick={() => setFilter({ ...filter, category: undefined })} />}
        </div>
      )}
      <div className="chips">
        <Chip label={t('Todos', 'All')} active={!filter.bodyPart && !filter.tag} onClick={() => setFilter({ ...filter, bodyPart: undefined, tag: undefined })} />
        {TAGS.map(([tag, label]) => (
          <Chip key={tag} label={label()} active={filter.tag === tag} onClick={() => setFilter({ ...filter, tag: filter.tag === tag ? undefined : tag })} />
        ))}
        <span className="chips-sep" aria-hidden />
        {bodyPartOrder.map((p) => (
          <Chip key={p} label={bodyPartLabel(p)} active={filter.bodyPart === p}
            onClick={(e) => {
              // Que el tipo elegido quede a la vista en la fila de categorías.
              e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
              setFilter({ ...filter, bodyPart: filter.bodyPart === p ? undefined : p })
            }} />
        ))}
      </div>
      {open && (
        <Sheet title={t('Filtros', 'Filters')} onClose={() => setOpen(false)}
          left={<button className="nav-btn" onClick={() => setFilter({ ...emptyFilter, query: filter.query, bodyPart: filter.bodyPart })}>{t('Quitar', 'Clear')}</button>}
          right={<button className="nav-btn bold" onClick={() => setOpen(false)}>{t('Listo', 'Done')}</button>}>
          <div className="list">
            <label className="list-row">
              <span className="grow">
                {t('Solo con mi material', 'Only with my equipment')}
              </span>
              <input type="checkbox" className="toggle" checked={Boolean(filter.allowedEquipment)}
                onChange={(e) => setFilter({ ...filter, allowedEquipment: e.target.checked ? myGear.allowed : undefined })} />
            </label>
            <label className="list-row">
              <span className="grow">
                {t('Mi material', 'My equipment')}
                <small className="muted" style={{ display: 'block' }}>{t('Cambia tu perfil y las sugerencias', 'Changes your profile and suggestions')}</small>
              </span>
              <select className="select" value={settings.equipment} onChange={(e) => updateSettings({ equipment: e.target.value as EquipmentProfile })}>
                {equipmentProfiles.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </label>
            <label className="list-row">
              <Star size={20} color="var(--gold)" />
              <span className="grow">{t('Solo favoritos', 'Favourites only')}</span>
              <input type="checkbox" className="toggle" checked={filter.favoritesOnly}
                onChange={(e) => setFilter({ ...filter, favoritesOnly: e.target.checked })} />
            </label>
            <label className="list-row">
              <span className="grow">{t('Músculo', 'Muscle')}</span>
              <select className="select" value={filter.muscle ?? ''} onChange={(e) => setFilter({ ...filter, muscle: e.target.value || undefined })}>
                <option value="">{t('Todos', 'All')}</option>
                {catalog.muscles.map((m) => <option key={m} value={m}>{muscleLabel(m)}</option>)}
              </select>
            </label>
            <label className="list-row">
              <span className="grow">{t('Equipamiento', 'Equipment')}</span>
              <select className="select" value={filter.equipment ?? ''} onChange={(e) => setFilter({ ...filter, equipment: e.target.value || undefined })}>
                <option value="">{t('Todo', 'All')}</option>
                {catalog.equipments.map((m) => <option key={m} value={m}>{equipmentLabel(m)}</option>)}
              </select>
            </label>
            <label className="list-row">
              <span className="grow">{t('Tipo', 'Type')}</span>
              <select className="select" value={filter.category ?? ''} onChange={(e) => setFilter({ ...filter, category: e.target.value || undefined })}>
                <option value="">{t('Todos', 'All')}</option>
                {categoryKeys.map((m) => <option key={m} value={m}>{categoryLabel(m)}</option>)}
              </select>
            </label>
          </div>
          {/* El dibujo, al final: arriba empujaba las opciones fuera de la primera pantalla. */}
          <MusclePicker value={filter.muscle} onChange={(muscle) => setFilter({ ...filter, muscle })} />
        </Sheet>
      )}
    </>
  )
}

function ExerciseRowContent({ exercise, favorite, thumb = 56, usage, unit }: { exercise: Exercise; favorite: boolean; thumb?: number; usage?: ExerciseUsage; unit?: Unit }) {
  return (
    <>
      <Thumb exerciseId={exercise.id} size={thumb} />
      <span className="grow">
        <span className="bold clamp-2" style={{ fontSize: 15.5 }}>
          {exercise.name}
          {favorite && <Star size={13} fill="currentColor" className="fav-star" aria-label={t('Favorito', 'Favourite')} />}
        </span>
        <span className="small muted clamp-1" style={{ display: 'block' }}>{exercise.custom ? `${t('Propio', 'Custom')} · ` : ''}{muscleLabel(exercise.muscle)} · {equipmentLabel(exercise.equipment)}</span>
      </span>
      {usage && unit && (
        <span className="ex-last">
          <strong>{setShortText(usage.top, trackingOf(usage.exercise), exerciseUnit(exercise.id, unit), addsLoad(usage.exercise)).replace(' × ', '×').replace(/ @[\d,.]+$/, '').replace(/^(\+?[\d.,]+)×/, `$1 ${exerciseUnit(exercise.id, unit)}×`)}</strong>
          <span className="tiny muted">{relative(usage.last)}</span>
        </span>
      )}
    </>
  )
}

/** Uso de cada ejercicio a partir del historial (para «Tus ejercicios» y la última serie en cada fila). */
function useUsage() {
  const data = useData()
  return useMemo(() => exerciseUsage(finishedSessions(data)), [data])
}

// «Con mi material» no cuenta: es la vista normal para quien entrena en casa.
const filtering = (f: ExerciseFilter) => Boolean(f.query.trim() || f.bodyPart || f.tag || f.muscle || f.equipment || f.category || f.favoritesOnly)

/** Al buscar, primero lo que empieza por lo escrito y lo que ya has hecho; el resto, en orden alfabético. */
/** Con texto buscado: lo que mejor encaja primero (ver Catalog.filter) y, a igualdad, los que ya haces y los de siempre. */
function rank(catalog: Catalog, results: Exercise[], query: string, usage: Map<string, ExerciseUsage>): Exercise[] {
  if (!query.trim()) return results
  const relevance = catalog.relevance(query)
  const score = new Map(results.map((e) => [e.id, relevance(e) * 4 + (usage.has(e.id) ? 0 : 2) + (STAPLES.has(e.id) ? 0 : 1)]))
  return [...results].sort((a, b) => score.get(a.id)! - score.get(b.id)!)
}

// El filtro se conserva al volver desde la ficha de un ejercicio. La primera vez, quien no entrena en un
// gimnasio completo ve solo lo que puede hacer con su material.
let savedFilter: ExerciseFilter | undefined

export function ExercisesScreen() {
  const catalog = useCatalog()
  const { settings } = useData()
  const [filter, setFilterState] = useState<ExerciseFilter>(() => savedFilter
    ?? (settings.equipment === 'gym' ? emptyFilter : { ...emptyFilter, allowedEquipment: equipmentInfo(settings.equipment).allowed }))
  const setFilter = (f: ExerciseFilter) => {
    savedFilter = f
    setFilterState(f)
  }
  const usage = useUsage()
  // Sin buscar, los básicos de gimnasio antes que el resto por orden alfabético (lo tuyo ya va aparte, arriba).
  const results = useMemo(() => {
    const list = rank(catalog, catalog.filter(filter, settings.favorites), filter.query, usage)
    return filter.query.trim() ? list : orderPickerExercises(list, new Map())
  }, [catalog, filter, settings.favorites, usage])
  const { shown, sentinel } = useProgressive(results, JSON.stringify(filter))
  const [creating, setCreating] = useState(false)
  // Sin buscar ni filtrar: arriba, los 8 últimos que has hecho (el más reciente primero); el resto de lo tuyo sale en «Todos» con su última serie.
  const mine = useMemo(() => filtering(filter) ? [] : [...usage.entries()].sort((a, b) => b[1].last - a[1].last).slice(0, 8)
    .map(([id, u]) => ({ exercise: catalog.get(id), usage: u }))
    .filter((x): x is { exercise: Exercise; usage: ExerciseUsage } => Boolean(x.exercise) && (!filter.allowedEquipment || filter.allowedEquipment.includes(x.exercise!.equipment))), [filter, usage, catalog])

  // Lo que ya está en «Tus ejercicios» no se repite justo debajo, al principio de la lista.
  const above = new Set(mine.map((x) => x.exercise.id))

  return (
    <>
    {/* Ya no es una pestaña: se llega desde Rutinas o Inicio, así que lleva «Atrás». */}
    <NavBar showBack />
    <div className="screen with-nav">
      <LargeTitle title={t('Ejercicios', 'Exercises')} actions={
        <button className="icon-btn" onClick={() => setCreating(true)} aria-label={t('Crear ejercicio propio', 'Create custom exercise')}><Plus size={22} /></button>
      } />
      {creating && <CustomExerciseSheet initialName={filter.query} onClose={() => setCreating(false)} onSaved={(id) => navigate('exercises', id)} />}
      <FilterBar filter={filter} setFilter={setFilter} />
      {mine.length > 0 && (
        <>
          <div className="list-header">{t('Recientes', 'Recent')}</div>
          <div className="list">
            {mine.map(({ exercise, usage: u }) => (
              <button key={exercise.id} className="list-row" onClick={() => navigate('exercises', exercise.id)}>
                <ExerciseRowContent exercise={exercise} favorite={settings.favorites.includes(exercise.id)} thumb={48} usage={u} unit={settings.unit} />
              </button>
            ))}
          </div>
        </>
      )}
      <div className="list-header">{filtering(filter) ? plural(results.length, ['ejercicio', 'ejercicios'], ['exercise', 'exercises']) : t(`Todos · ${results.length}`, `All · ${results.length}`)}</div>
      {results.length === 0 ? (
        <Empty icon={Search} title={t('Sin resultados', 'No results')} message={t('Prueba con otra palabra o quita algún filtro. ¿No está? Créalo tú.', 'Try another word or remove a filter. Not there? Create it.')}
          action={<button className="btn primary" onClick={() => setCreating(true)}><Plus size={18} /> {t('Crear ejercicio', 'Create exercise')}</button>} />
      ) : (
        <div className="list">
          {shown.filter((e) => !above.has(e.id)).map((e) => (
            <button key={e.id} className="list-row" onClick={() => navigate('exercises', e.id)}>
              <ExerciseRowContent exercise={e} favorite={settings.favorites.includes(e.id)} usage={usage.get(e.id)} unit={settings.unit} />
            </button>
          ))}
        </div>
      )}
      {sentinel}
    </div>
    </>
  )
}

export function ExerciseDetailScreen({ id }: { id: string }) {
  const catalog = useCatalog()
  const exercise = catalog.get(id)
  const { settings } = useData()
  const [addTo, setAddTo] = useState(false)
  const [editing, setEditing] = useState(false)
  const [toast, showToast] = useToast()
  const custom = useData().customExercises.find((c) => c.id === id)
  if (!exercise) return <div className="screen"><NavBar showBack /><Empty icon={Info} title={t('Ejercicio no encontrado', 'Exercise not found')} message="" /></div>
  const fav = settings.favorites.includes(id)
  return (
    <>
      <NavBar showBack right={
        <>
          <button className="icon-btn" onClick={() => toggleFavorite(id)} aria-label={t('Favorito', 'Favourite')}>
            <Star size={19} fill={fav ? 'var(--gold)' : 'none'} color={fav ? 'var(--gold)' : 'var(--text)'} />
          </button>
          {custom && <button className="icon-btn" onClick={() => setEditing(true)} aria-label={t('Editar ejercicio', 'Edit exercise')}><PencilLine size={19} /></button>}
        </>
      } />
      <div className="screen with-nav">
        <ExerciseDetailContent exercise={exercise} actions={
          <button className="btn primary small" style={{ alignSelf: 'flex-start' }} onClick={() => setAddTo(true)}><Plus size={17} /> {t('Añadir a una rutina', 'Add to a routine')}</button>
        } />
      </div>
      {editing && custom && <CustomExerciseSheet existing={custom} onClose={() => setEditing(false)} />}
      {addTo && <AddToRoutine exercise={exercise} onClose={() => setAddTo(false)} onAdded={(name) => showToast(t(`Añadido a ${name}`, `Added to ${name}`))} />}
      {toast}
    </>
  )
}

function AddToRoutine({ exercise, onClose, onAdded }: { exercise: Exercise; onClose: () => void; onAdded: (name: string) => void }) {
  const { routines } = useData()
  if (!routines.length) {
    return <ActionSheet title={t('Aún no tienes rutinas', 'No routines yet')} message={t('Crea una en la pestaña Rutinas.', 'Create one in the Routines tab.')} options={[{ label: t('Ir a Rutinas', 'Go to Routines'), onSelect: () => navigate('routines') }]} onClose={onClose} />
  }
  return (
    <ActionSheet title={t('Añadir a rutina', 'Add to routine')} onClose={onClose} options={routines.map((r) => ({
      label: r.name,
      onSelect: () => {
        update((d) => {
          const tracking = defaultTracking(exercise)
          d.routines.find((x) => x.id === r.id)?.exercises.push({
            exerciseId: exercise.id, name: exercise.name, muscle: exercise.muscle,
            sets: 3, ...(isIsolation(exercise.id) ? { repsMin: 12, repsMax: 15, rest: Math.min(d.settings.defaultRest, 60) } : { repsMin: 8, repsMax: 12, rest: d.settings.defaultRest }), tracking,
            ...(tracking === 'time' ? { targetSeconds: defaultTargetSeconds } : {}),
          })
        })
        onAdded(r.name)
      },
    }))} />
  )
}

/** Pasos del ejercicio: los propios ya van en el ejercicio; los del catálogo se cargan aparte (loadSteps). */
function useInstructions(exercise: Exercise): string[] {
  const [loaded, setLoaded] = useState<{ id: string; list: string[] }>()
  useEffect(() => {
    if (exercise.custom || exercise.instructions.length) return
    let alive = true
    loadSteps().then((all) => {
      const x = all.get(exercise.id)
      if (alive) setLoaded({ id: exercise.id, list: (dataLang() === 'en' && x?.en.length ? x.en : x?.es) ?? [] })
    }).catch(() => { /* sin conexión y sin caché: la ficha sale sin pasos */ })
    return () => { alive = false }
  }, [exercise])
  return exercise.custom || exercise.instructions.length ? exercise.instructions : loaded?.id === exercise.id ? loaded.list : []
}

export function ExerciseDetailContent({ exercise, actions }: { exercise: Exercise; actions?: ReactNode }) {
  const data = useData()
  const unit = unitFor(data.settings.exerciseModes, exercise.id, data.settings.unit)
  const sessions = useMemo(() => finishedSessions(data), [data])
  const points = useMemo(() => exerciseHistory(exercise.id, sessions), [exercise.id, sessions])
  const usage = useMemo(() => exerciseUsage(sessions).get(exercise.id), [sessions, exercise.id])
  // Dominadas, fondos…: el máximo estimado lleva el peso corporal sumado.
  const weighted = points.some((p) => p.addedAtMax !== undefined)
  // Según lo que se registró de verdad (el tipo se puede cambiar a mano en el entrenamiento).
  const timed = points.length > 0 && points.every((p) => p.maxWeight === 0) && points.some((p) => p.maxDuration > 0 || p.maxDistance > 0)
  const tracking = timed ? (points.some((p) => p.maxDistance > 0) ? 'distance_time' : 'time') : points.length ? 'weight_reps' : defaultTracking(exercise)
  // El último paso que empieza por «Consejo» va aparte, como nota de técnica.
  const instructions = useInstructions(exercise)
  const tipIndex = instructions.findIndex((x) => /^(consejo|tip)\s*:/i.test(x))
  const steps = instructions.filter((_, i) => i !== tipIndex)
  const tip = tipIndex >= 0 ? instructions[tipIndex].replace(/^(consejo|tip)\s*:\s*/i, '') : undefined
  const meta = [muscleLabel(exercise.muscle), equipmentLabel(exercise.equipment), !exercise.custom && levelLabel(exercise.level)].filter(Boolean).join(' · ')
  // Técnica e historial por separado: juntas, «Cómo se hace» quedaba debajo de la gráfica y las marcas.
  // Cada ejercicio se abre por la técnica (también al saltar a una alternativa).
  const [chosen, setChosen] = useState<{ id: string; tab: 'how' | 'history' }>()
  const tab = points.length > 0 && chosen?.id === exercise.id ? chosen.tab : 'how'
  return (
    <>
      <header className="ex-head">
        <h1 className="ex-title">{exercise.name}</h1>
        <span className="muted">{exercise.custom ? `${t('Ejercicio propio', 'Custom exercise')} · ` : ''}{meta}</span>
        {actions}
      </header>
      {points.length > 0 && (
        <Segmented value={tab} onChange={(v) => setChosen({ id: exercise.id, tab: v })}
          options={[{ value: 'how', label: t('Técnica', 'Technique') }, { value: 'history', label: t('Historial', 'History') }]} />
      )}
      {tab === 'how' && <Suspense fallback={<div className="move-figure on-stage"><div className="move-figure-placeholder" /></div>}>
        <MoveFigure exercise={exercise} />
      </Suspense>}
      {tab === 'history' && tracking === 'weight_reps' && (
        <Card title={t('Tu historial', 'Your history')}>
          <StatBand items={[
            { value: usage ? setShortText(usage.top, 'weight_reps', unit, addsLoad(usage.exercise)).replace(' × ', '×').replace(/ @[\d,.]+$/, '') : '—', label: usage ? t(`Última vez · ${relative(usage.last).toLowerCase()}`, `Last time · ${relative(usage.last).toLowerCase()}`) : t('Última vez', 'Last time') },
            { value: `${int(fromKg(Math.max(...points.map((p) => p.e1rm)), unit))} ${unit}`, label: weighted ? t('Máx. estimado con tu peso', 'Est. max with bodyweight') : t('Máx. estimado a 1 rep', 'Est. 1-rep max') },
            { value: points.length, label: points.length === 1 ? t('sesión', 'session') : t('sesiones', 'sessions') },
          ]} />
          {points.length >= 2 && (
            <>
              <LineChart points={points.map((p) => ({ x: p.date, y: fromKg(p.e1rm, unit) }))} />
              <span className="small muted">{t(`Máximo estimado a 1 repetición en cada sesión (${unit}): el peso que podrías levantar una vez según tus series.`, `Estimated one-rep max per session (${unit}): the weight you could lift once based on your sets.`)}{weighted ? ` ${t('Incluye tu peso corporal.', 'Includes your bodyweight.')}` : ''}</span>
            </>
          )}
          <button className="btn small secondary" style={{ alignSelf: 'flex-start' }} onClick={() => navigate('progress', 'exercise', exercise.id)}>
            <ChartLine size={16} /> {t('Ver todo tu progreso', 'See all your progress')}
          </button>
        </Card>
      )}
      {tab === 'history' && tracking !== 'weight_reps' && (
        <Card title={t('Tu historial', 'Your history')}>
          <StatBand items={[
            { value: clock(Math.max(...points.map((p) => p.maxDuration))), label: t('Mejor tiempo', 'Best time') },
            ...(tracking === 'distance_time' ? [{ value: `${num(Math.max(...points.map((p) => p.maxDistance)))} km`, label: t('Más distancia', 'Longest distance') }] : []),
            { value: points.length, label: points.length === 1 ? t('sesión', 'session') : t('sesiones', 'sessions') },
          ]} />
          {points.length >= 2 && (
            <>
              <LineChart points={points.map((p) => ({ x: p.date, y: tracking === 'distance_time' ? p.maxDistance : p.maxDuration / 60 }))} />
              <span className="small muted">{tracking === 'distance_time' ? t('Kilómetros por sesión', 'Kilometres per session') : t('Minutos de la serie más larga', 'Minutes of the longest set')}</span>
            </>
          )}
        </Card>
      )}
      {tab === 'history' && tracking === 'weight_reps' && <RepRecordsCard exerciseId={exercise.id} sessions={sessions} unit={unit} />}
      {tab === 'how' && <>
      {steps.length > 0 && (
        <Card title={t('Cómo se hace', 'How to do it')}>
          <ol className="ex-steps">
            {steps.map((step, i) => <li key={i}>{step}</li>)}
          </ol>
          {tip && <p className="ex-tip"><strong>{t('Clave:', 'Key point:')}</strong> {tip}</p>}
          {needsSpotter(exercise) && !/topes|ayud|segurid|spot|safety/i.test(tip ?? '') && (
            <p className="ex-tip"><strong>{t('Seguridad:', 'Safety:')}</strong> {t('con peso alto, usa los topes de seguridad del rack o pide a alguien que te ayude. Si entrenas solo, no pongas los cierres para poder soltar los discos.', 'with heavy weight, use the rack safety bars or ask someone to spot you. If you train alone, leave the collars off so you can tip the plates off.')}</p>
          )}
        </Card>
      )}
      {COMMON_MISTAKES[exercise.id] && (
        <Card title={t('Errores comunes', 'Common mistakes')}>
          <ul className="ex-mistakes">
            {COMMON_MISTAKES[exercise.id]().map((x) => <li key={x}>{x}</li>)}
          </ul>
        </Card>
      )}
      <Card title={t('Músculos', 'Muscles')}>
        <MuscleMap exercise={exercise} />
        <span className="small">
          <strong>{t('Principal', 'Primary')}:</strong> {muscleLabel(exercise.muscle)}
          {exercise.secondaryMuscles.length > 0 && <><br /><strong>{t('Secundarios', 'Secondary')}:</strong> {exercise.secondaryMuscles.map(muscleLabel).join(', ')}</>}
        </span>
      </Card>
      <Alternatives exercise={exercise} />
      <Card title={t('Tu nota', 'Your note')}>
        <ExerciseNoteField exerciseId={exercise.id} />
      </Card>
      </>}
    </>
  )
}

/** Barra pesada sobre el pecho o la espalda: press de banca y sentadilla, donde hace falta un plan para fallar. */
function needsSpotter(e: Exercise): boolean {
  return e.equipment === 'barbell' && /bench press|squat|press de banca|sentadilla/i.test(`${e.nameEs} ${e.nameEn}`)
}

/** Ejercicios parecidos para el mismo músculo que puedes hacer con tu material (por si falta máquina o barra). */
function Alternatives({ exercise }: { exercise: Exercise }) {
  const catalog = useCatalog()
  const data = useData()
  const { settings } = data
  const usage = useUsage()
  const gear = equipmentInfo(settings.equipment)
  const list = useMemo(() => {
    // Primero las que usan material de verdad (mancuernas, máquina…); detrás las bandas y el peso corporal;
    // y al final las de salto o impacto, que no son un sustituto para todo el mundo.
    const own = gear.allowed.filter((x) => x !== 'bodyweight')
    const tier = (e: Exercise) =>
      /salto|saltando|jump|plyo|explosiv/i.test(`${e.nameEs} ${e.nameEn}`) ? 4
        : e.equipment === 'band' && own.length > 1 ? 2
          : e.equipment === 'bodyweight' && own.length > 0 ? 3
            : own.includes(e.equipment) ? 0 : 1
    return alternatives(catalog, { exerciseId: exercise.id, muscle: exercise.muscle }, settings.equipment, new Set(), { level: settings.level, bar: !!settings.pullupBar, noImpact: needsLowImpact(data) })
      .filter((e) => e.equipment !== exercise.equipment || !gear.allowed.includes(exercise.equipment))
      .slice(0, 12)
      .map((e, i) => ({ e, k: tier(e) * 100 + i }))
      .sort((a, b) => a.k - b.k)
      .slice(0, 4)
      .map(({ e }) => e)
  }, [catalog, exercise, settings.equipment, gear])
  if (!list.length) return null
  const canDo = gear.allowed.includes(exercise.equipment)
  return (
    <Card title={canDo ? t('Alternativas', 'Alternatives') : t('Con tu material', 'With your equipment')}>
      <span className="small muted" style={{ marginTop: -6 }}>
        {canDo
          ? t(`Mismo músculo con otro material, por si está ocupado (${gear.label.toLowerCase()}).`, `Same muscle with other equipment, in case it is taken (${gear.label.toLowerCase()}).`)
          : t(`Este necesita ${equipmentLabel(exercise.equipment).toLowerCase()}. Estos trabajan lo mismo con ${gear.label.toLowerCase()}.`, `This one needs ${equipmentLabel(exercise.equipment).toLowerCase()}. These work the same with ${gear.label.toLowerCase()}.`)}
      </span>
      <div className="alt-list">
        {list.map((e) => (
          <button key={e.id} className="row" style={{ textAlign: 'left' }} onClick={() => navigate('exercises', e.id)}>
            <ExerciseRowContent exercise={e} favorite={settings.favorites.includes(e.id)} thumb={40} usage={usage.get(e.id)} unit={settings.unit} />
          </button>
        ))}
      </div>
    </Card>
  )
}

/** Selector de varios ejercicios, en el orden en que se marcan. */
/** Selector de ejercicios del catálogo. Con `single`, al tocar uno se elige y se cierra. */
export function ExercisePicker({ onDone, onClose, single, title }: { onDone: (list: Exercise[]) => void; onClose: () => void; single?: boolean; title?: string }) {
  const catalog = useCatalog()
  const { settings } = useData()
  const [filter, setFilter] = useState<ExerciseFilter>(emptyFilter)
  const [selected, setSelected] = useState<Exercise[]>([])
  const [preview, setPreview] = useState<Exercise>()
  const usage = useUsage()
  // Sin buscar: los usados por fecha, los básicos de gimnasio y el resto, dentro de lo filtrado.
  const results = useMemo(() => {
    const list = rank(catalog, catalog.filter(filter, settings.favorites), filter.query, usage)
    if (filter.query.trim()) return list
    return orderPickerExercises(list, usage)
  }, [catalog, filter, settings.favorites, usage])
  const { shown, sentinel } = useProgressive(results, JSON.stringify(filter))
  const toggle = (e: Exercise) => {
    if (single) {
      onDone([e])
      return onClose()
    }
    setSelected((s) => (s.some((x) => x.id === e.id) ? s.filter((x) => x.id !== e.id) : [...s, e]))
  }
  // Ejercicio propio recién creado: se elige en cuanto el catálogo lo incluye.
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState<string>()
  useEffect(() => {
    const e = created && catalog.get(created)
    if (!e) return
    setCreated(undefined)
    toggle(e)
  }, [catalog, created]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Sheet title={title ?? t('Añadir ejercicios', 'Add exercises')} onClose={onClose} scrollKey={JSON.stringify(filter)}
      left={<button className="nav-btn" onClick={onClose}>{t('Cancelar', 'Cancel')}</button>}
      footer={selected.length > 0 && (
        <button className="btn primary block" onClick={() => { onDone(selected); onClose() }}>
          {selected.length === 1 ? t('Añadir 1 ejercicio', 'Add 1 exercise') : t(`Añadir ${selected.length} ejercicios`, `Add ${selected.length} exercises`)}
        </button>
      )}>
      <div className="sheet-sticky">
        <FilterBar filter={filter} setFilter={setFilter} />
        <span className="small muted row" style={{ gap: 4 }}>
          <span className="grow">{plural(results.length, ['ejercicio', 'ejercicios'], ['exercise', 'exercises'])}{results.length > 0 && <> · <Info size={12} style={{ verticalAlign: -1 }} /> {t('para ver cómo se hace', 'to see how it is done')}</>}</span>
          <button className="link-btn small" style={{ color: 'var(--accent-text)' }} onClick={() => setCreating(true)}><Plus size={13} style={{ verticalAlign: -2 }} /> {t('Crear ejercicio', 'Create exercise')}</button>
        </span>
      </div>
      {creating && <CustomExerciseSheet initialName={filter.query} onClose={() => setCreating(false)} onSaved={setCreated} />}
      <div className="list">
        {shown.map((e) => {
          const index = selected.findIndex((x) => x.id === e.id)
          return (
            <div key={e.id} className="list-row" style={{ gap: 8, paddingRight: 10 }}>
              <button className="row grow" style={{ textAlign: 'left', gap: 10, minWidth: 0 }} onClick={() => toggle(e)}>
                <ExerciseRowContent exercise={e} favorite={settings.favorites.includes(e.id)} thumb={48} usage={usage.get(e.id)} unit={settings.unit} />
                {!single && <span className={`pick-circle ${index >= 0 ? 'active' : ''}`}>{index >= 0 ? index + 1 : ''}</span>}
              </button>
              <button className="set-check" style={{ color: 'var(--text-3)', width: 30 }} onClick={() => setPreview(e)} aria-label={t('Ver ejercicio', 'View exercise')}>
                <Info size={20} />
              </button>
            </div>
          )
        })}
      </div>
      {sentinel}
      {preview && (
        <Sheet title="" onClose={() => setPreview(undefined)} right={<button className="nav-btn bold" onClick={() => setPreview(undefined)}>{t('Cerrar', 'Close')}</button>}>
          <ExerciseDetailContent exercise={preview} />
        </Sheet>
      )}
    </Sheet>
  )
}

export function ExerciseSheet({ exerciseId, onClose }: { exerciseId: string; onClose: () => void }) {
  const exercise = useCatalog().get(exerciseId)
  return (
    <Sheet title="" onClose={onClose} right={<button className="nav-btn bold" onClick={onClose}>{t('Cerrar', 'Close')}</button>}>
      {exercise ? <ExerciseDetailContent exercise={exercise} /> : <p className="muted">{t('Ejercicio no disponible.', 'Exercise not available.')}</p>}
    </Sheet>
  )
}

