// Momentos que merecen celebrarse y no ocurren al terminar un entreno: logros de comida, cuerpo y retos, la meta
// de peso, un reto ganado y el final de un bloque. Aquí solo se calculan; Inicio los enseña una vez cada uno.
import { bodyAchievements, challengeAchievements, foodAchievements, type AchievementState } from './achievements'
import { blockWeek } from './block'
import { addDays, startOfWeek } from './format'
import { challengeResult, type Challenge } from './friends'
import { goalStatus, weightGoalStatus, type LiftGoal } from './goals'
import { dayGoalOptions, goalsForDay } from './nutrition'
import { newRecords, records, sessionSets, sessionVolume } from './stats'
import type { AppData, Session } from './store'

export type Moment =
  | { id: string; kind: 'achievement'; achievement: AchievementState }
  | { id: string; kind: 'weight'; kg: number; from: number }
  | { id: string; kind: 'challenge'; challenge: Challenge; value: number; of: number }
  | { id: string; kind: 'block'; cycle: number; workouts: number; sets: number; volume: number; records: number; gains: { name: string; kg: number }[] }

/** Lo que ha dado de sí un bloque ya terminado, o nada si no se entrenó en él. */
export function blockSummary(start: number, end: number, sessions: Session[]) {
  const inside = sessions.filter((s) => s.end !== undefined && s.start >= start && s.start < end)
  if (!inside.length) return undefined
  const before = new Map(records(sessions.filter((s) => s.start < start)).map((r) => [r.exerciseId, r.e1rm]))
  const gains = records(inside)
    .map((r) => ({ name: r.name, kg: before.has(r.exerciseId) ? r.e1rm - before.get(r.exerciseId)! : 0 }))
    .filter((g) => g.kg > 0.5)
    .sort((a, b) => b.kg - a.kg)
    .slice(0, 3)
  return {
    workouts: inside.length,
    sets: inside.reduce((n, s) => n + sessionSets(s), 0),
    volume: inside.reduce((n, s) => n + sessionVolume(s), 0),
    records: inside.reduce((n, s) => n + newRecords(s, sessions).length, 0),
    gains,
  }
}

/** Todo lo conseguido hasta ahora (lo ya visto se descarta aparte, en `pendingMoments`). */
export function moments(data: AppData, now = Date.now()): Moment[] {
  const out: Moment[] = []
  const sessions = data.sessions.filter((s) => s.end !== undefined)
  const goals = data.settings.nutrition
  const food = goals || data.nutrition.entries.length
    ? foodAchievements(data.nutrition.entries, (day) => goals && goalsForDay(goals, data.nutrition.entries, day, dayGoalOptions(data)))
    : []
  const social = data.challenges.length ? challengeAchievements(data.challenges) : []
  for (const a of [...food, ...bodyAchievements(data.measurements, data.settings.firstPhotoAt), ...social]) {
    if (a.unlockedAt !== undefined) out.push({ id: `ach:${a.id}`, kind: 'achievement', achievement: a })
  }
  const weight = data.settings.weightGoal
  if (weight) {
    const weighIns = data.measurements.flatMap((m) => (m.weight !== undefined ? [{ date: m.date, weight: m.weight }] : []))
    if (weightGoalStatus(weight, weighIns, now)?.doneAt !== undefined) out.push({ id: `weight:${weight.createdAt}:${weight.kg}`, kind: 'weight', kg: weight.kg, from: weight.from })
  }
  for (const c of data.challenges) {
    const r = challengeResult(c)
    if (r && r.value > 0 && (c.team ? r.completed : r.medal === 'gold')) out.push({ id: `win:${c.id}`, kind: 'challenge', challenge: c, value: r.value, of: r.of })
  }
  const block = data.settings.block
  const current = blockWeek(block, now)
  if (block && current && current.cycle > 1) {
    const cycle = current.cycle - 1
    const start = addDays(startOfWeek(block.start), (cycle - 1) * block.weeks * 7).getTime()
    const summary = blockSummary(start, addDays(new Date(start), block.weeks * 7).getTime(), sessions)
    if (summary) out.push({ id: `block:${block.start}:${cycle}`, kind: 'block', cycle, ...summary })
  }
  return out
}

/** Meta de fuerza que este entreno acaba de cumplir (antes no lo estaba). */
export function liftGoalsReached(goals: LiftGoal[], session: Session, history: Session[]): LiftGoal[] {
  const before = history.filter((s) => s.id !== session.id && s.end !== undefined && s.start < session.start)
  return goals.filter((g) => goalStatus(g, before, session.start).doneAt === undefined && goalStatus(g, [...before, session], session.start).doneAt !== undefined)
}

const KEY = 'serix-celebrated'
/** Con más de esto de golpe (actualizar la app, restaurar una copia) no se celebra nada: se dan por vistos. */
const FLOOD = 3

function read(): string[] | undefined {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : undefined
  } catch {
    return undefined
  }
}

function write(ids: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids.slice(-200)))
  } catch {
    /* sin almacenamiento: como mucho se vuelve a celebrar */
  }
}

/** El primer momento sin ver. La primera vez que se mira, lo que ya había se da por visto sin celebrarlo. */
export function pendingMoment(all: Moment[]): Moment | undefined {
  const seen = read()
  const fresh = all.filter((m) => !seen?.includes(m.id))
  if (seen === undefined || fresh.length > FLOOD) {
    write([...(seen ?? []), ...fresh.map((m) => m.id)])
    return undefined
  }
  return fresh[0]
}

export function markSeen(id: string) {
  write([...(read() ?? []).filter((x) => x !== id), id])
}
