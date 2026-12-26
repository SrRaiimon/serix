// Nombres de rutinas y programas que crea el generador: se guardan en el idioma en que se crearon, así que al
// cambiar entre español e inglés se traducen aquí. Solo se toca un nombre que sea entero de los del generador
// (una rutina llamada «Casa de Pedro» se queda como está).
const PHRASES: [es: string, en: string][] = [
  ['Híbrido PPL + Torso / Pierna', 'PPL + Upper / Lower hybrid'],
  ['Torso / Pierna + Cuerpo completo', 'Upper / Lower + Full body'],
  ['Empuje / Tirón / Pierna ×2', 'Push / Pull / Legs ×2'],
  ['Empuje / Tirón / Pierna', 'Push / Pull / Legs'],
  ['Torso / Pierna', 'Upper / Lower'],
  ['Cuerpo completo', 'Full body'],
  ['En casa con mancuernas', 'Home with dumbbells'],
  ['HIIT en casa', 'Home HIIT'],
  ['Peso corporal', 'Bodyweight'],
  ['Fuerza 5×5', 'Strength 5×5'],
  ['Press militar', 'Overhead press'], ['Press de banca', 'Bench press'], ['Peso muerto', 'Deadlift'], ['Sentadilla', 'Squat'],
  ['Torso', 'Upper'], ['Pierna', 'Legs'], ['Empuje', 'Push'], ['Tirón', 'Pull'], ['Casa', 'Home'],
  ['Exprés', 'Express'], ['Funcional', 'Functional'], ['Fuerza', 'Strength'], ['HIIT', 'HIIT'],
  ['Hipertrofia', 'Hypertrophy'], ['Definición', 'Fat loss'], ['Salud', 'Fitness'],
]

function translateSegment(seg: string, toEn: boolean): string | undefined {
  const day = toEn ? /^Día (\d+)$/.exec(seg) : /^Day (\d+)$/.exec(seg)
  if (day) return toEn ? `Day ${day[1]}` : `Día ${day[1]}`
  const days = toEn ? /^(\d+) días$/.exec(seg) : /^(\d+) days$/.exec(seg)
  if (days) return toEn ? `${days[1]} days` : `${days[1]} días`
  if (seg === '5/3/1') return seg
  const m = /^(.*?)( [A-C])?$/.exec(seg)!
  const base = m[1], letter = m[2] ?? ''
  const pair = PHRASES.find(([es, en]) => (toEn ? es : en) === base)
  return pair ? (toEn ? pair[1] : pair[0]) + letter : undefined
}

/** El nombre en el otro idioma, o `undefined` si no es un nombre del generador. */
export function translateGeneratedName(name: string, toEn: boolean): string | undefined {
  const parts = name.split(' · ')
  const out: string[] = []
  for (const p of parts) {
    const r = translateSegment(p, toEn)
    if (r === undefined) return undefined
    out.push(r)
  }
  return out.join(' · ')
}
