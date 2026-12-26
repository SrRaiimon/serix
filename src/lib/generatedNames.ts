// Nombres de rutinas y programas que crea el generador: se guardan en el idioma en que se crearon, así que al
// cambiar de idioma se traducen aquí (es, en, fr, pt). Solo se toca un nombre que sea entero de los del generador
// (una rutina llamada «Casa de Pedro» se queda como está).
export type NameLang = 'es' | 'en' | 'fr' | 'pt'
const COLS: NameLang[] = ['es', 'en', 'fr', 'pt']

// Cada fila: es, en, fr, pt. Las más largas primero (se busca la frase entera de cada trozo).
const PHRASES: string[][] = [
  ['Híbrido PPL + Torso / Pierna', 'PPL + Upper / Lower hybrid', 'Hybride PPL + Haut / Bas du corps', 'Híbrido PPL + Tronco / Perna'],
  ['Torso / Pierna + Cuerpo completo', 'Upper / Lower + Full body', 'Haut / Bas du corps + Corps entier', 'Tronco / Perna + Corpo inteiro'],
  ['Empuje / Tirón / Pierna ×2', 'Push / Pull / Legs ×2', 'Poussée / Tirage / Jambes ×2', 'Empurrar / Puxar / Perna ×2'],
  ['Empuje / Tirón / Pierna', 'Push / Pull / Legs', 'Poussée / Tirage / Jambes', 'Empurrar / Puxar / Perna'],
  ['Torso / Pierna', 'Upper / Lower', 'Haut / Bas du corps', 'Tronco / Perna'],
  ['Cuerpo completo', 'Full body', 'Corps entier', 'Corpo inteiro'],
  ['En casa con mancuernas', 'Home with dumbbells', 'À la maison avec haltères', 'Em casa com halteres'],
  ['HIIT en casa', 'Home HIIT', 'HIIT à la maison', 'HIIT em casa'],
  ['Peso corporal', 'Bodyweight', 'Poids du corps', 'Peso corporal'],
  ['Fuerza 5×5', 'Strength 5×5', 'Force 5×5', 'Força 5×5'],
  ['Press militar', 'Overhead press', 'Développé militaire', 'Press militar'],
  ['Press de banca', 'Bench press', 'Développé couché', 'Supino'],
  ['Peso muerto', 'Deadlift', 'Soulevé de terre', 'Peso morto'],
  ['Sentadilla', 'Squat', 'Squat', 'Agachamento'],
  ['Torso', 'Upper', 'Haut du corps', 'Tronco'],
  ['Pierna', 'Legs', 'Jambes', 'Perna'],
  ['Empuje', 'Push', 'Poussée', 'Empurrar'],
  ['Tirón', 'Pull', 'Tirage', 'Puxar'],
  ['Casa', 'Home', 'Maison', 'Casa'],
  ['Exprés', 'Express', 'Express', 'Expresso'],
  ['Funcional', 'Functional', 'Fonctionnel', 'Funcional'],
  ['Fuerza', 'Strength', 'Force', 'Força'],
  ['HIIT', 'HIIT', 'HIIT', 'HIIT'],
  ['Hipertrofia', 'Hypertrophy', 'Hypertrophie', 'Hipertrofia'],
  ['Definición', 'Fat loss', 'Perte de gras', 'Definição'],
  ['Salud', 'Fitness', 'Forme', 'Saúde'],
]
const DAY: Record<NameLang, string> = { es: 'Día', en: 'Day', fr: 'Jour', pt: 'Dia' }
const DAYS: Record<NameLang, string> = { es: 'días', en: 'days', fr: 'jours', pt: 'dias' }

function translateSegment(seg: string, to: NameLang): string | undefined {
  if (seg === '5/3/1') return seg
  for (const from of COLS) {
    const d = new RegExp(`^${DAY[from]} (\\d+)$`).exec(seg)
    if (d) return `${DAY[to]} ${d[1]}`
    const n = new RegExp(`^(\\d+) ${DAYS[from]}$`).exec(seg)
    if (n) return `${n[1]} ${DAYS[to]}`
  }
  const m = /^(.*?)( [A-C])?$/.exec(seg)!
  const base = m[1], letter = m[2] ?? ''
  const row = PHRASES.find((r) => r.includes(base))
  return row ? row[COLS.indexOf(to)] + letter : undefined
}

/** El nombre en otro idioma, o `undefined` si no es un nombre del generador. */
export function translateGeneratedName(name: string, to: NameLang | boolean): string | undefined {
  const lang: NameLang = to === true ? 'en' : to === false ? 'es' : to
  const out: string[] = []
  for (const p of name.split(' · ')) {
    const r = translateSegment(p, lang)
    if (r === undefined) return undefined
    out.push(r)
  }
  return out.join(' · ')
}
