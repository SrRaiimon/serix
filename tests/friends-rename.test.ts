import { test } from 'node:test'
import assert from 'node:assert/strict'
import { settleChallenges } from '../src/lib/friends'
import { mergeData, migrateData } from '../src/lib/store'

const emptyData = () => migrateData({}) as Exclude<ReturnType<typeof migrateData>, 'newer' | undefined>

const day = 86400000

test('reto: un amigo que se cambia el nombre no cuenta dos veces', () => {
  const now = Date.now()
  const c = { id: 'abcd1234', metric: 'sessions' as const, start: now - 10 * day, end: now - day, by: 'yo', target: 60, team: true }
  const friend = (name: string) => ({ id: 'f1', name, at: now, challenges: [{ challenge: c, value: 40 }] })
  const d = { ...emptyData(), challenges: [c], friends: [friend('Ana')] } as never as ReturnType<typeof emptyData>
  d.challenges = settleChallenges(d, [], now)!
  d.friends = [friend('Ana M')] as never
  const rows = settleChallenges(d, [], now)![0].final!
  assert.deepEqual(rows.filter((r) => !r.me).map((r) => [r.name, r.value]), [['Ana M', 40]])
})

test('dos pestañas: el dolor apuntado en una no se pierde al marcar una serie en la otra', () => {
  const base = emptyData()
  const set = { id: 's1', weight: 10, reps: 5, done: false, warmup: false }
  base.sessions = [{ id: 'a', name: 'x', start: 1, exercises: [{ id: 'e', exerciseId: 'x', name: 'x', muscle: 'abs', sets: [set] }] }] as never
  const theirs = structuredClone(base), ours = structuredClone(base)
  ;(theirs.sessions[0].exercises[0] as { pain?: number }).pain = 7
  ours.sessions[0].exercises[0].sets[0].done = true
  const e = mergeData(theirs, ours, base).sessions[0].exercises[0] as { pain?: number; sets: { done: boolean }[] }
  assert.equal(e.pain, 7)
  assert.equal(e.sets[0].done, true)
})
