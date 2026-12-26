import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addDays } from '../src/lib/format'
import { activePause, cleanPauses, endPause, startPause } from '../src/lib/pause'
import { streakWeeks } from '../src/lib/stats'
import type { Session } from '../src/lib/store'

// Miércoles a mediodía.
const now = new Date(2026, 5, 17, 12).getTime()
const ago = (days: number) => addDays(new Date(now), -days).getTime()
// Con una hora de duración: una sesión sin series ni tiempo no cuenta para la racha.
const sessions = [28, 35].map((d) => ({ start: ago(d), end: ago(d) + 3600000, exercises: [] }) as unknown as Session)

test('pausa: las semanas en pausa no rompen la racha ni la suman', () => {
  assert.equal(streakWeeks(sessions, now), 0)
  assert.equal(streakWeeks(sessions, now, [{ from: ago(21) }]), 2)
  assert.equal(streakWeeks(sessions, now, [{ from: ago(21), to: ago(7) }]), 2)
  // Una semana sin entrenar ni pausa en medio sí la corta.
  assert.equal(streakWeeks(sessions, now, [{ from: ago(7) }]), 0)
})

test('pausa: reanudar el mismo día la borra y más tarde la cierra en el día anterior', () => {
  const open = startPause(undefined, now, now)
  assert.ok(activePause(open, now))
  assert.deepEqual(endPause(open, now), [])
  const closed = endPause(startPause(undefined, ago(3), now), now)
  assert.equal(activePause(closed, now), undefined)
  assert.ok(activePause(closed, ago(2)))
  assert.deepEqual(cleanPauses([{ from: 5, to: 1 }, { from: 'x' }, null]), [{ from: 5 }])
})
