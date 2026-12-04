import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

// El área táctil de 44 px es un ::after invisible (styles.css): si alguien la toca o un contenedor con overflow la
// recorta, los chips y los iconos vuelven a quedarse en 36 px sin que se note a la vista.
const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')

test('zonas táctiles: la regla ::after mantiene 44 × 44 px en los botones pequeños', () => {
  const rule = css.match(/:where\(([^)]*)\)::after \{([^}]*)\}/)
  assert.ok(rule, 'falta la regla :where(...)::after')
  const [, selectors, body] = rule
  for (const s of ['.icon-btn', '.chip', '.btn.small', '.set-check', '.segmented button', '.rpe-help', '.set-label']) {
    assert.ok(selectors.split(',').map((x) => x.trim()).includes(s), `${s} sin área de 44 px`)
  }
  assert.match(body, /width:\s*max\(100%,\s*44px\)/)
  assert.match(body, /height:\s*max\(100%,\s*44px\)/)
})

test('zonas táctiles: la fila de chips de antes de empezar deja sitio vertical al ::after', () => {
  // En varias líneas (nada cortado ni recortado) y con 8 px entre filas: chips de 36 + 8 = 44 px de paso.
  const rule = css.match(/\.workout-pre \{([^}]*)\}/)?.[1] ?? ''
  assert.match(rule, /flex-wrap:\s*wrap/)
  assert.doesNotMatch(rule, /overflow/)
  assert.match(rule, /gap:\s*8px/)
  assert.match(css, /\.workout-pre \.chip \{[^}]*min-height:\s*36px/)
})

test('figura del ejercicio: el tamaño del dibujo no se aplica a los iconos de sus botones', () => {
  // `.move-figure svg { width: 100% }` también cogía el caracol de la velocidad: con la letra grande (zoom), Safari lo
  // estiraba hasta ocupar toda la figura. Toda regla de tamaño de `.move-figure svg` debe excluir los iconos (.lucide).
  const rules = [...css.matchAll(/([^{}]*\.move-figure[^{}]*\bsvg\b[^{}]*)\{([^}]*)\}/g)].filter(([, , body]) => /width|height/.test(body))
  assert.ok(rules.length > 0)
  for (const [, selector] of rules) {
    for (const part of selector.split(',').filter((x) => /\.move-figure[^,]*\bsvg\b/.test(x) && !/move-figure-(speed|paused)/.test(x))) {
      assert.match(part, /svg:not\(\.lucide\)/, `«${part.trim()}» también cambia el tamaño de los iconos`)
    }
  }
})
