import { MapPin, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { alternatives } from '../lib/alternatives'
import { uid } from '../lib/format'
import { canDoWith, equipmentInfo, equipmentProfiles, type EquipmentProfile, needsLowImpact } from '../lib/generator'
import { plural, t } from '../lib/i18n'
import { updateSettings, useData, withUndo, update, type Session } from '../lib/store'
import { editSession, replaceSessionExercise } from '../lib/workout'
import { Chip, useCatalog } from './ui'

// Dónde entrenas (casa, gimnasio, viaje): cada sitio con su material. En el entreno se elige el de hoy
// y se proponen cambios para lo que allí no se puede hacer.

export function PlacesSettings() {
  const places = useData().settings.places ?? []
  const [name, setName] = useState('')
  // El formulario, al pedirlo: siempre abierto parecía un ajuste pendiente.
  const [adding, setAdding] = useState(false)
  const [equipment, setEquipment] = useState<EquipmentProfile>('dumbbells')
  const add = () => {
    const clean = name.trim().slice(0, 30)
    if (!clean || places.length >= 6) return
    updateSettings({ places: [...places, { id: uid(), name: clean, equipment }] })
    setName('')
    setAdding(false)
  }
  const remove = (id: string) => withUndo(t('Sitio eliminado', 'Place removed'), () => update((d) => {
    d.settings.places = d.settings.places?.filter((p) => p.id !== id)
    if (!d.settings.places?.length) delete d.settings.places
  }))
  return (
    <>
      <h2 className="list-header">{t('Dónde entrenas', 'Where you train')}</h2>
      <div className="list">
        {places.map((p) => (
          <div key={p.id} className="list-row">
            <span className="grow">
              <span style={{ display: 'block' }}>{p.name}</span>
              <span className="small muted">{equipmentInfo(p.equipment).label}</span>
            </span>
            <button className="icon-btn" onClick={() => remove(p.id)} aria-label={t(`Quitar ${p.name}`, `Remove ${p.name}`)}><Trash2 size={18} /></button>
          </div>
        ))}
        {!adding && places.length < 6 && <button className="list-row" onClick={() => setAdding(true)}>{t('Añadir sitio', 'Add place')}</button>}
        {adding && <div className="place-form">
          <input className="field" placeholder={t('Casa, gimnasio…', 'Home, gym…')} aria-label={t('Nombre del sitio', 'Place name')} maxLength={30} value={name} onChange={(e) => setName(e.target.value)} />
          <select className="select" aria-label={t('Material', 'Equipment')} value={equipment} onChange={(e) => setEquipment(e.target.value as EquipmentProfile)}>
            {equipmentProfiles.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
          <button className="btn small secondary" disabled={!name.trim() || places.length >= 6} onClick={add}>{t('Añadir sitio', 'Add place')}</button>
        </div>}
      </div>
      <p className="list-footer">{t('Al entrenar eliges dónde estás y Serix propone cambios para lo que allí no puedas hacer.', 'When training you pick where you are and Serix suggests swaps for what you cannot do there.')}</p>
    </>
  )
}

export function PlaceBar({ session }: { session: Session }) {
  const data = useData()
  const { places, level, pullupBar } = data.settings
  const catalog = useCatalog()
  // Los cambios, plegados: con cuatro o cinco, la cabecera tapaba el entreno.
  const [open, setOpen] = useState(false)
  if (!places?.length) return null
  const place = places.find((p) => p.id === session.placeId)
  const used = new Set(session.exercises.map((e) => e.exerciseId))
  // Solo lo que aún no has empezado.
  const swaps = !place ? [] : session.exercises.flatMap((e) => {
    const known = catalog.get(e.exerciseId)
    const bar = !!pullupBar
    // Sin series (se cambió y solo queda lo de la pareja o la molestia) ya no hay nada que cambiar: salía otro sustituto.
    if (!known || !e.sets.length || canDoWith(known, place.equipment, bar) || e.sets.some((s) => s.done)) return []
    const to = alternatives(catalog, { exerciseId: e.exerciseId, muscle: known.muscle }, place.equipment, used, { level, bar, noImpact: needsLowImpact(data) })[0]
    // Dos ejercicios no se cambian por el mismo.
    if (to) used.add(to.id)
    return [{ e, to }]
  })
  const doable = swaps.filter((x) => x.to).length
  return (
    <div className="place-bar">
      <div className="chip-row wrap" role="group" aria-label={t('Dónde estás', 'Where you are')}>
        <MapPin size={16} aria-hidden="true" />
        {places.map((p) => <Chip key={p.id} label={p.name} active={p.id === session.placeId} onClick={() => editSession(session.id, (s) => { s.placeId = s.placeId === p.id ? undefined : p.id })} />)}
      </div>
      {swaps.length > 0 && (
        <div className="row between" style={{ gap: 8 }}>
          <button className="btn plain btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>{doable > 0
            ? <>{plural(doable, ['cambio', 'cambios'], ['swap', 'swaps'])} {t(`para ${place!.name}`, `for ${place!.name}`)}</>
            : <>{plural(swaps.length, ['ejercicio sin alternativa', 'ejercicios sin alternativa'], ['exercise with no alternative', 'exercises with no alternative'])} {t(`en ${place!.name}`, `at ${place!.name}`)}</>} · {open ? t('Ocultar', 'Hide') : t('Ver', 'View')}</button>
          {swaps.filter((x) => x.to).length > 1 && <button className="btn small secondary" onClick={() => withUndo(t('Ejercicios cambiados', 'Exercises swapped'), () => { for (const { e, to } of swaps) if (to) replaceSessionExercise(session.id, e.id, to) })}>{t('Cambiar todos', 'Swap all')}</button>}
        </div>
      )}
      {open && swaps.map(({ e, to }) => (
        <div key={e.id} className="row between" style={{ gap: 8 }}>
          <span className="small grow">{to ? t(`${e.name} → ${to.name}`, `${e.name} → ${to.name}`) : t(`${e.name}: aquí no tienes con qué`, `${e.name}: no equipment for it here`)}</span>
          {to && <button className="btn small secondary" onClick={() => replaceSessionExercise(session.id, e.id, to)} aria-label={t(`Cambiar ${e.name} por ${to.name}`, `Swap ${e.name} for ${to.name}`)}>{t('Cambiar', 'Swap')}</button>}
        </div>
      ))}
    </div>
  )
}
