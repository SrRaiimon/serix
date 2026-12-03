import assert from 'node:assert/strict'
import { test } from 'node:test'
import { restAfter } from '../src/lib/groups'

const set = (id: string, extra = {}) => ({ id, done: false, warmup: false, ...extra })

test('descanso tras una cuenta atrás terminada fuera: las mismas reglas que en la lista', () => {
  const plank = { rest: 90, sets: [set('a'), set('b')] }
  assert.equal(restAfter([plank], 'a'), 90)
  assert.equal(restAfter([{ rest: 90, sets: [set('w', { warmup: true }), set('b')] }], 'w'), 60)
  // Última serie del entreno, antes de un drop set y al cambiar de lado: sin descanso.
  assert.equal(restAfter([{ rest: 90, sets: [set('a', { done: true }), set('b')] }], 'b'), undefined)
  assert.equal(restAfter([{ rest: 90, sets: [set('a'), set('d', { kind: 'drop' })] }], 'a'), undefined)
  assert.equal(restAfter([{ rest: 90, sets: [set('l', { side: 'L' }), set('r', { side: 'R' })] }], 'l'), undefined)
  // Dentro de una superserie se pasa al siguiente.
  assert.equal(restAfter([{ ...plank, groupId: 'g' }, { rest: 90, groupId: 'g', sets: [set('c')] }], 'a'), undefined)
})
