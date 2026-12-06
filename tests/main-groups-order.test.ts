import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MAIN_GROUPS } from '../src/lib/labels'

// Los retos de series por grupo viajan en los enlaces con el índice de MAIN_GROUPS: si el orden cambia, un reto enviado con la
// versión anterior apuntaría a otro grupo. Este test falla a propósito para que el cambio sea consciente (grupos nuevos, al final).
test('MAIN_GROUPS: el orden de los grupos no cambia (va en los enlaces de los retos)', () => {
  assert.deepEqual(MAIN_GROUPS.slice(0, 9).map(([[es]]) => es), ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Tríceps', 'Cuádriceps', 'Isquiotibiales', 'Glúteos', 'Abdomen'])
})
