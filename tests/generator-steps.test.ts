import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Catalog, type RawExercise } from '../src/lib/catalog'
import { chestForHam, dayMinutes, fitToTime, thirdExercise, type GeneratedExercise, type Picked } from '../src/lib/generator'
import type { Kind } from '../src/lib/generatorSlots'

const catalog = new Catalog((JSON.parse(readFileSync('public/exercises_es.json', 'utf8')) as { exercises: RawExercise[] }).exercises)
const pick = (id: string, sets: number, kind: Kind = 'accessory'): Picked => ({
  ex: { exercise: catalog.get(id)!, sets, repsMin: 8, repsMax: 12, rest: 90 } as GeneratedExercise, kind,
})
const config = { goal: 'hypertrophy', level: 'intermediate', days: 4, minutes: 60, equipment: 'gym', pullupBar: true } as never

test('fitToTime: recorta series antes de quitar ejercicios, nunca deja menos de uno y respeta el tiempo', () => {
  const day = [pick('Barbell_Bench_Press_-_Medium_Grip', 5, 'compound'), pick('Dumbbell_Flyes', 4), pick('Triceps_Pushdown', 4), pick('Side_Lateral_Raise', 4)]
  const fitted = fitToTime(day, { minutes: 30 })
  assert.ok(fitted.length >= 1)
  assert.ok(dayMinutes(fitted.map((p) => p.ex)) <= 33.01, `${dayMinutes(fitted.map((p) => p.ex))} min`)
  // El primero (el básico del día) nunca sale.
  assert.equal(fitted[0].ex.exercise.id, 'Barbell_Bench_Press_-_Medium_Grip')
})

test('thirdExercise: un día de dos ejercicios gana un tercero a 2 series y los de 4 bajan a 3 si hace falta', () => {
  const day = [pick('Barbell_Squat', 4, 'compound'), pick('Leg_Extensions', 4)]
  const add = (_d: number, slot: string) => (slot === 'calves' ? pick('Standing_Calf_Raises', 3) : undefined)
  thirdExercise([day], config, add as never)
  assert.equal(day.length, 3)
  assert.equal(day[2].ex.sets, 2)
  assert.ok(day[0].ex.sets <= 4)
  // Un día que ya tiene tres no se toca.
  const full = [pick('Barbell_Squat', 4, 'compound'), pick('Leg_Extensions', 3), pick('Standing_Calf_Raises', 3)]
  thirdExercise([full], config, add as never)
  assert.equal(full.length, 3)
})

test('chestForHam: con mucho femoral y un día sin pecho, cambia un femoral de sobra por pecho', () => {
  const legDay = [pick('Barbell_Squat', 4, 'compound'), pick('Romanian_Deadlift', 4, 'compound'), pick('Lying_Leg_Curls', 4)]
  const otherLeg = [pick('Leg_Press', 4, 'compound'), pick('Romanian_Deadlift', 4, 'compound')]
  const torso = [pick('Barbell_Bench_Press_-_Medium_Grip', 3, 'compound'), pick('Seated_Cable_Rows', 4)]
  const add = (_d: number, slot: string) => (slot === 'chestFly' ? pick('Dumbbell_Flyes', 3) : undefined)
  chestForHam([legDay, otherLeg, torso], config, add as never)
  assert.ok(legDay.some((p) => p.ex.exercise.muscle === 'pectorals') || otherLeg.some((p) => p.ex.exercise.muscle === 'pectorals'),
    'ningún día de pierna recibió pecho')
})
