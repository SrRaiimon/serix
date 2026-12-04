import { MapPin, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { alternatives } from '../lib/alternatives'
import { uid } from '../lib/format'
import { equipmentInfo, equipmentProfiles, type EquipmentProfile } from '../lib/generator'
import { t } from '../lib/i18n'
import { updateSettings, useData, withUndo, update, type Session } from '../lib/store'
import { editSession, replaceSessionExercise } from '../lib/workout'
import { Chip, useCatalog } from './ui'

// Dónde entrenas (casa, gimnasio, viaje): cada sitio con su material. En el entreno se elige el de hoy
// y se proponen cambios para lo que allí no se puede hacer.

export function PlacesSettings() {
  const places = useData().settings.places ?? []
  const [name, setName] = useState('')
  const [equipment, setEquipment] = useState<EquipmentProfile>('dumbbells')
  const add = () => {
    const clean = name.trim().slice(0, 30)
    if (!clean || places.length >= 6) return
    updateSettings({ places: [...places, { id: uid(), name: clean, equipment }] })
    setName('')
  }
  const remove = (id: string) => withUndo(t('Sitio eliminado', 'Place removed'), () => update((d) => {
    d.settings.places = d.settings.places?.filter((p) => p.id !== id)
    if (!d.settings.places?.length) delete d.settings.places
  }))
  return (
    <>
      <div className="list-header">{t('Dónde entrenas', 'Where you train')}</div>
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
        <div className="place-form">
          <input className="field" placeholder={t('Casa, gimnasio…', 'Home, gym…')} aria-label={t('Nombre del sitio', 'Place name')} maxLength={30} value={name} onChange={(e) => setName(e.target.value)} />
          <select className="select" aria-label={t('Material', 'Equipment')} value={equipment} onChange={(e) => setEquipment(e.target.value as EquipmentProfile)}>
            {equipmentProfiles.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
          <button className="btn small secondary" disabled={!name.trim() || places.length >= 6} onClick={add}>{t('Añadir sitio', 'Add place')}</button>
        </div>
      </div>
      <p className="list-footer">{t('Al entrenar eliges dónde estás y Serix propone cambios para lo que allí no puedas hacer.', 'When training you pick where you are and Serix suggests swaps for what you cannot do there.')}</p>
    </>
  )
}

export function PlaceBar({ session }: { session: Session }) {
  const places = useData().settings.places
  const catalog = useCatalog()
  if (!places?.length) return null
  const place = places.find((p) => p.id === session.placeId)
  const allowed = place && new Set(equipmentInfo(place.equipment).allowed)
  const used = new Set(session.exercises.map((e) => e.exerciseId))
  // Solo lo que aún no has empezado.
  const swaps = !place || !allowed ? [] : session.exercises.flatMap((e) => {
    const equipment = catalog.get(e.exerciseId)?.equipment
    if (!equipment || allowed.has(equipment) || e.sets.some((s) => s.done)) return []
    return [{ e, to: alternatives(catalog, { exerciseId: e.exerciseId, muscle: catalog.get(e.exerciseId)?.muscle ?? e.muscle }, place.equipment, used)[0] }]
  })
  return (
    <div className="place-bar">
      <div className="chip-row wrap" role="group" aria-label={t('Dónde estás', 'Where you are')}>
        <MapPin size={16} aria-hidden="true" />
        {places.map((p) => <Chip key={p.id} label={p.name} active={p.id === session.placeId} onClick={() => editSession(session.id, (s) => { s.placeId = s.placeId === p.id ? undefined : p.id })} />)}
      </div>
      {swaps.map(({ e, to }) => (
        <div key={e.id} className="row between" style={{ gap: 8 }}>
          <span className="small grow">{to ? t(`${e.name} → ${to.name}`, `${e.name} → ${to.name}`) : t(`${e.name}: aquí no tienes con qué`, `${e.name}: no equipment for it here`)}</span>
          {to && <button className="btn small secondary" onClick={() => replaceSessionExercise(session.id, e.id, to)} aria-label={t(`Cambiar ${e.name} por ${to.name}`, `Swap ${e.name} for ${to.name}`)}>{t('Cambiar', 'Swap')}</button>}
        </div>
      ))}
    </div>
  )
}
