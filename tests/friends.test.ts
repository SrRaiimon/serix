import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deflateRawSync } from 'node:zlib'
import { alignWeeks, keepNewest, latestBodyWeight, liveChallenges, saveFriend, newerSnapshot, challengeProgress, challengeResult, challengeStatus, cleanChallenge, cleanSnapshot, settleChallenges, trophyCounts, trophyText, decodeSnapshot, encodeSnapshot, friendKey, invitations, mySnapshot, newChallenge, sameWeek, shareReminderDue, standings, WEEKS } from '../src/lib/friends'
import { toBase64Url } from '../src/lib/share'
import { defaultSettings, type AppData } from '../src/lib/store'
import { exercise, session, set } from './helpers'

const now = new Date(2026, 0, 14, 20).getTime() // miércoles
const at = (daysAgo: number, ex: ReturnType<typeof exercise>[]) => {
  const start = now - daysAgo * 86400000
  return session(0, ex, { start, end: start + 3600000 })
}
const sessions = [
  at(1, [exercise('Barbell_Bench_Press_-_Medium_Grip', [set(80, 5), set(80, 5)])]),
  at(9, [exercise('Barbell_Squat', [set(120, 5)]), exercise('Wide-Grip_Barbell_Bench_Press', [set(90, 1)])]),
  at(40, [exercise('Barbell_Deadlift', [set(150, 3)])]),
]
const data: AppData = { version: 1, routines: [], sessions, measurements: [], exerciseNotes: {}, friends: [], challenges: [], customExercises: [], nutrition: { entries: [], foods: [], meals: [] }, settings: { ...defaultSettings, name: '  Ana  ' } }

test('resumen propio: semana, mes, racha y mejores básicos', () => {
  const s = mySnapshot(data, sessions, now)
  assert.equal(s.name, 'Ana')
  assert.deepEqual(s.week, { sessions: 1, volume: 800, sets: 2, minutes: 60 })
  assert.equal(s.month.sessions, 2) // 13 de enero y 5 de enero
  assert.equal(s.total, 3)
  assert.equal(s.streak, 2)
  assert.equal(s.lifts.bench, 93.3) // 80 × 5 → 93,3 (mejor que 90 × 1)
  assert.equal(s.lifts.squat, 140)
  assert.equal(s.lifts.deadlift, 165)
})

test('enlace: ida y vuelta, y valores manipulados acotados', async () => {
  const s = mySnapshot(data, sessions, now)
  assert.deepEqual(await decodeSnapshot(await encodeSnapshot(s)), s)
  const evil = 'j' + toBase64Url(new TextEncoder().encode(JSON.stringify([1, 'x'.repeat(500), now, [-5, 1e12, 'a', 3], [], 9e9, 2, [99999, -1, 'x']])))
  const d = await decodeSnapshot(evil)
  assert.equal(d?.name.length, 40)
  assert.deepEqual(d?.week, { sessions: 0, volume: 1e8, sets: 0, minutes: 3 })
  assert.equal(d?.streak, 1000)
  assert.deepEqual(d?.lifts, { bench: undefined, squat: undefined, deadlift: undefined })
  assert.equal(await decodeSnapshot('zroto'), undefined)
  assert.equal(await decodeSnapshot('j' + toBase64Url(new TextEncoder().encode('[3,"x"]'))), undefined)
})

test('amigos por nombre y semanas comparables', () => {
  assert.equal(friendKey(' Ána '), friendKey('ana'))
  assert.equal(sameWeek(now - 86400000, now), true)
  assert.equal(sameWeek(now - 5 * 86400000, now), false) // el viernes anterior
})

// MARK: Retos y comparativas

const DAY_MS = 86400000

test('progreso de un reto: solo cuenta lo que entra en sus fechas', () => {
  const base = { id: 'abcd12', by: 'Ana', start: now - 10 * DAY_MS, end: now + DAY_MS }
  assert.equal(challengeProgress({ ...base, metric: 'sessions' }, sessions), 2) // la de hace 40 días no
  assert.equal(challengeProgress({ ...base, metric: 'volume' }, sessions), 800 + 600 + 90)
  assert.equal(challengeProgress({ ...base, metric: 'sets' }, sessions), 4)
  const reps = [at(2, [exercise('Pullups', [set(0, 8), set(0, 11), set(0, 15, { warmup: true })])])]
  assert.equal(challengeProgress({ ...base, metric: 'reps', exerciseId: 'Pullups' }, reps), 11) // el calentamiento no cuenta
})

test('series de un grupo muscular', () => {
  const s = [at(1, [exercise('a', [set(50, 10), set(50, 10)], { muscle: 'pectorals' }), exercise('b', [set(50, 10)], { muscle: 'quads' })])]
  const c = { id: 'abcd12', by: 'Ana', start: now - DAY_MS * 5, end: now + DAY_MS, metric: 'sets' as const }
  assert.equal(challengeProgress({ ...c, group: 0 }, s), 2) // pecho
  assert.equal(challengeProgress(c, s), 3)
})

test('clasificación, invitaciones y estado', () => {
  const c = { id: 'abcd12', by: 'Ana', start: now - DAY_MS, end: now + DAY_MS, metric: 'sessions' as const }
  const friend = { ...mySnapshot(data, sessions, now), name: 'Luis', challenges: [{ challenge: c, value: 3 }] }
  const rows = standings(c, 'Tú', 1, [friend], now)
  assert.deepEqual(rows.map((r) => [r.name, r.value]), [['Luis', 3], ['Tú', 1]])
  assert.deepEqual(invitations([friend], [], now).map((x) => x.id), ['abcd12'])
  assert.deepEqual(invitations([friend], [c], now), [])
  assert.deepEqual(invitations([friend], [], now + 2 * DAY_MS), []) // terminado: ya no se invita
  assert.equal(challengeStatus(c, now), 'active')
  assert.equal(challengeStatus(c, now - 2 * DAY_MS), 'upcoming')
})

test('enlace v2: semanas, grupos, récords, peso y retos van y vuelven', async () => {
  const c = newChallenge({ metric: 'reps', exerciseId: 'Pullups', exerciseName: 'Dominadas', by: 'Ana', target: 20 }, 30, now)
  const withChallenge: AppData = { ...data, challenges: [c], measurements: [{ id: 'm', date: now - DAY_MS, weight: 70 }], settings: { ...data.settings, shareBodyWeight: true } }
  const s = mySnapshot(withChallenge, sessions, now)
  assert.equal(s.weeks?.length, WEEKS)
  assert.deepEqual(s.weeks?.at(-1), [1, 800])
  assert.equal(s.bodyWeight, 70)
  assert.equal(s.challenges?.[0].challenge.id, c.id)
  assert.deepEqual(await decodeSnapshot(await encodeSnapshot(s)), s)
  // Sin permiso, el peso no viaja.
  assert.equal(mySnapshot({ ...withChallenge, settings: data.settings }, sessions, now).bodyWeight, undefined)
})

test('retos manipulados se descartan', () => {
  const ok = { id: 'abcd12', metric: 'sessions', start: now, end: now + DAY_MS, by: 'x' }
  assert.ok(cleanChallenge(ok))
  assert.equal(cleanChallenge({ ...ok, id: '<script>' }), undefined)
  assert.equal(cleanChallenge({ ...ok, metric: 'hack' }), undefined)
  assert.equal(cleanChallenge({ ...ok, end: now - 1 }), undefined)
  assert.equal(cleanChallenge({ ...ok, end: now + 400 * DAY_MS }), undefined) // más de un año
  assert.equal(cleanChallenge({ ...ok, metric: 'reps' }), undefined) // sin ejercicio
  assert.equal(cleanChallenge({ ...ok, group: 3 })?.group, undefined) // el grupo solo vale para series
  assert.equal(cleanChallenge({ ...ok, metric: 'sets', group: 99 })?.group, undefined)
})

test('semanas de un amigo alineadas con las tuyas', () => {
  const weeks: [number, number][] = [[1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6], [7, 7], [8, 8]]
  const f = { ...mySnapshot(data, sessions, now), weeks }
  assert.deepEqual(alignWeeks({ ...f, at: now }, now), weeks)
  // Resumen de hace dos semanas: sus 2 semanas más recientes no se conocen.
  assert.deepEqual(alignWeeks({ ...f, at: now - 14 * DAY_MS }, now), [[3, 3], [4, 4], [5, 5], [6, 6], [7, 7], [8, 8], undefined, undefined])
})

test('recordatorio de compartir: domingo o lunes, con amigos y sin compartir esa semana', () => {
  const sunday = new Date(2026, 0, 18, 11).getTime()
  const friend = mySnapshot(data, sessions, now)
  const d = (settings: Partial<AppData['settings']>, friends = [friend]): AppData => ({ ...data, friends, settings: { ...data.settings, ...settings } })
  assert.equal(shareReminderDue(d({}), sunday), true)
  assert.equal(shareReminderDue(d({}), now), false) // miércoles
  assert.equal(shareReminderDue(d({}, []), sunday), false)
  assert.equal(shareReminderDue(d({ friendShareAt: sunday - DAY_MS }), sunday), false)
  assert.equal(shareReminderDue(d({ friendReminderOff: true }), sunday), false)
  assert.equal(shareReminderDue(d({ friendReminderSnooze: sunday + DAY_MS }), sunday), false)
})

// MARK: Trofeos

test('al terminar un reto se guarda la clasificación y da medallas', () => {
  const c = { id: 'trofeo1', by: 'Ana', start: now - 20 * DAY_MS, end: now - 3600000, metric: 'sessions' as const, target: 2 }
  const luis = { ...mySnapshot(data, sessions, now), name: 'Luis', challenges: [{ challenge: c, value: 1 }] }
  const d: AppData = { ...data, friends: [luis], challenges: [c] }
  const settled = settleChallenges(d, sessions, now)!
  assert.deepEqual(settled[0].final, [{ name: 'Ana', value: 2, me: true }, { name: 'Luis', value: 1 }])
  assert.equal(settleChallenges({ ...d, challenges: settled }, sessions, now), undefined) // ya guardado: no cambia
  assert.deepEqual(challengeResult(settled[0]), { place: 1, of: 2, value: 2, medal: 'gold', completed: true })
  assert.deepEqual(trophyCounts(settled), [1, 0, 0, 1])
  assert.equal(trophyText([1, 0, 0, 1]), '🥇1 🎯1')
  // Un resumen tardío de Luis sube su valor; luego su resumen ya no trae el reto y no se pierde.
  const later = settleChallenges({ ...d, challenges: settled, friends: [{ ...luis, challenges: [{ challenge: c, value: 3 }] }] }, sessions, now)!
  assert.equal(challengeResult(later[0])?.medal, 'silver')
  assert.equal(settleChallenges({ ...d, challenges: later, friends: [{ ...luis, challenges: [] }] }, sessions, now), undefined)
})

test('en solitario no hay medalla, pero sí objetivo cumplido', () => {
  const c = { id: 'solo123', by: 'Ana', start: now - 20 * DAY_MS, end: now - 3600000, metric: 'sessions' as const, target: 1 }
  const settled = settleChallenges({ ...data, challenges: [c] }, sessions, now)!
  assert.deepEqual(challengeResult(settled[0]), { place: 1, of: 1, value: 2, medal: undefined, completed: true })
  // Un reto en curso no se cierra.
  assert.equal(settleChallenges({ ...data, challenges: [{ ...c, end: now + DAY_MS }] }, sessions, now), undefined)
})

test('los trofeos viajan en el resumen y se acotan; la clasificación final no viaja', async () => {
  const c = { id: 'trofeo1', by: 'Ana', start: now - 20 * DAY_MS, end: now - 3600000, metric: 'sessions' as const, final: [{ name: 'Ana', value: 2, me: true }, { name: 'Luis', value: 1 }] }
  const s = mySnapshot({ ...data, challenges: [c] }, sessions, now)
  assert.deepEqual(s.trophies, [1, 0, 0, 0])
  const back = await decodeSnapshot(await encodeSnapshot(s))
  assert.deepEqual(back?.trophies, [1, 0, 0, 0])
  assert.equal(back?.challenges?.[0].challenge.final, undefined)
  assert.deepEqual(cleanSnapshot({ ...s, trophies: [-1, 1e9, 'x', 2] })?.trophies, [0, 10000, 0, 2])
  assert.deepEqual(cleanChallenge(c)?.final, c.final) // en la copia de seguridad sí se guarda
})

test('récords recientes: solo mejoras de los últimos 30 días frente a lo anterior', () => {
  const B = 'Barbell_Squat'
  const hist = [
    at(60, [exercise(B, [set(100, 5)])]),
    at(20, [exercise(B, [set(110, 5)])]), // récord
    at(10, [exercise(B, [set(105, 5)])]), // no
    at(5, [exercise('Pullups', [set(10, 8)])]), // primera vez: no es récord
    at(2, [exercise(B, [set(110, 6)])]), // récord (más reps)
  ]
  const s = mySnapshot(data, hist, now)
  assert.deepEqual(s.prs?.map((r) => [r.exerciseId, r.weight, r.reps]), [[B, 110, 6]])
})

test('un enlace viejo no sustituye al resumen más reciente del mismo amigo', () => {
  const snap = (at: number, total: number) => cleanSnapshot({ name: 'Ana', at, week: {}, month: {}, streak: 0, total, lifts: {} })!
  const today = snap(Date.UTC(2026, 10, 16), 30), lastWeek = snap(Date.UTC(2026, 10, 9), 27)
  assert.deepEqual(keepNewest([today], lastWeek), [today])
  assert.equal(newerSnapshot([today], lastWeek), today)
  assert.deepEqual(keepNewest([lastWeek], { ...today, name: 'ana ' }), [{ ...today, name: 'ana ' }])
  assert.equal(newerSnapshot([lastWeek], today), undefined)
})

test('un resumen con fecha de la semana que viene cuenta como de esta (reloj adelantado)', () => {
  const now = new Date(2026, 10, 15, 22).getTime() // domingo por la noche
  const ahead = cleanSnapshot({ name: 'Ana', at: now + 3 * 3600000, week: {}, month: {}, streak: 0, total: 0, lifts: {}, weeks: [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0]] })!
  assert.deepEqual(alignWeeks(ahead, now).map((w) => w?.[0]), [1, 2, 3, 4, 5, 6, 7, 8])
})

test('retos que se comparten: el nuevo entra aunque haya 10 terminados hace poco', () => {
  // Diez terminados en los últimos días (dentro de las dos semanas de gracia) y uno que empieza hoy.
  const done = Array.from({ length: 10 }, (_, i) => ({ id: `fin${i}`, by: 'Ana', start: now - 30 * DAY_MS, end: now - (i + 1) * DAY_MS, metric: 'sessions' as const }))
  const fresh = newChallenge({ metric: 'sessions', by: 'Ana' }, 30, now)
  const live = liveChallenges([...done, fresh], now)
  assert.equal(live.length, 10)
  assert.ok(live.some((c) => c.id === fresh.id))
  // Sobra el terminado más antiguo, y siguen ordenados por fecha de fin.
  assert.ok(!live.some((c) => c.id === 'fin9'))
  assert.deepEqual(live.map((c) => c.end), [...live.map((c) => c.end)].sort((a, b) => a - b))
})

test('guardar un resumen nuevo de un amigo asienta antes los retos terminados', () => {
  // Reto terminado hace tres semanas que nunca se asentó (no se abrió Retos); el resumen nuevo de Luis ya no lo trae.
  const c = { id: 'tarde1', by: 'Ana', start: now - 40 * DAY_MS, end: now - 21 * DAY_MS, metric: 'sessions' as const }
  const luis = { ...mySnapshot(data, sessions, now - 22 * DAY_MS), name: 'Luis', challenges: [{ challenge: c, value: 5 }] }
  const d: AppData = structuredClone({ ...data, friends: [luis], challenges: [c] })
  saveFriend(d, { ...luis, at: now, challenges: [] }, now)
  assert.deepEqual(d.challenges[0].final?.map((r) => r.name), ['Luis', 'Ana'])
  assert.equal(d.friends.length, 1)
  assert.equal(d.friends[0].at, now)
})

test('enlace de amigo: una bomba de compresión no se descomprime (y no tumba la pestaña)', async () => {
  const bomb = 'z' + deflateRawSync(Buffer.alloc(3_000_000, 0x20)).toString('base64url')
  assert.equal(await decodeSnapshot(bomb), undefined)
})

test('retos: los que dejaste no vuelven como invitación, y la clasificación final de un enlace no entra', () => {
  const now = Date.UTC(2026, 2, 10)
  const mk = (id: string) => ({ id, metric: 'sessions' as const, start: now - 86400000, end: now + 5 * 86400000, by: 'Ana' })
  const friend = { name: 'Ana', at: now, challenges: [{ challenge: mk('abcd1'), value: 1 }, { challenge: mk('efgh2'), value: 2 }] } as never
  assert.deepEqual(invitations([friend], [], now).map((c) => c.id).sort(), ['abcd1', 'efgh2'])
  assert.deepEqual(invitations([friend], [], now, ['abcd1']).map((c) => c.id), ['efgh2'])
  // Un enlace con «final» y «me» (trofeo inventado): se descarta al leer el resumen.
  const forged = cleanSnapshot({ name: 'Mal', at: now, week: { sessions: 1, volume: 1, sets: 1, minutes: 1 }, month: { sessions: 1, volume: 1, sets: 1, minutes: 1 },
    challenges: [{ challenge: { ...mk('zzzz9'), final: [{ name: 'Yo', value: 99, me: true }] }, value: 1 }] })
  assert.equal(forged?.challenges?.[0].challenge.final, undefined)
})

test('peso corporal compartido: una medida con fecha futura no cuenta', () => {
  const day = 86400000
  const data = { measurements: [{ id: 'a', date: Date.now() - 3 * day, weight: 80 }, { id: 'f', date: Date.now() + 60 * day, weight: 99 }] } as unknown as AppData
  assert.equal(latestBodyWeight(data), 80)
})

test('amigos con identificador: mismo nombre distinto id no se pisan; mismo id con otro nombre no se duplica', async () => {
  const snap = (name: string, id: string | undefined, at = Date.UTC(2026, 10, 16)) => cleanSnapshot({ name, id, at, week: {}, month: {}, streak: 0, total: 1, lifts: {} })!
  const a = snap('Carlos', 'aaaaaaaa'), b = snap('Carlos', 'bbbbbbbb')
  const two = keepNewest([a], b)
  assert.deepEqual(two.map((f) => [f.name, f.id]), [['Carlos', 'aaaaaaaa'], ['Carlos (2)', 'bbbbbbbb']])
  // Un resumen nuevo de cada uno sustituye al suyo, no al del otro.
  const again = keepNewest(two, snap('Carlos', 'bbbbbbbb', Date.UTC(2026, 10, 20)))
  assert.deepEqual(again.map((f) => [f.name, f.at > Date.UTC(2026, 10, 16)]), [['Carlos', false], ['Carlos (2)', true]])
  // Cambia de nombre: sigue siendo la misma persona.
  assert.deepEqual(keepNewest([a], snap('Charly', 'aaaaaaaa', Date.UTC(2026, 10, 20))).map((f) => f.name), ['Charly'])
  // Sin identificador (enlaces de antes): por nombre, como siempre; y uno con id sustituye al viejo sin id.
  assert.deepEqual(keepNewest([snap('Carlos', undefined)], snap('carlos ', 'cccccccc', Date.UTC(2026, 10, 20))).map((f) => f.id), ['cccccccc'])
  // El identificador viaja en el enlace.
  const mine = { ...data, settings: { ...data.settings, friendId: 'abcd1234' } }
  assert.equal((await decodeSnapshot(await encodeSnapshot(mySnapshot(mine, sessions, now))))?.id, 'abcd1234')
  // Un identificador manipulado se descarta.
  assert.equal(snap('X', '<script>').id, undefined)
})

test('resumen de un amigo: una fecha de 1970 (at = 1) no vale, como la que falta', () => {
  const s = mySnapshot(data, sessions, now)
  assert.equal(cleanSnapshot({ ...s, at: 1 }), undefined)
  assert.equal(cleanSnapshot({ ...s, at: now })?.name, s.name)
})
