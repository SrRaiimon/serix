import { FLOOR, type Figure, type JointName, type Pose, type Prop } from './figures'

// Geometría de las figuras de movimiento (sin React): cinemática directa, interpolación entre
// posturas y encuadre. La usan el dibujo (components/MoveFigure.tsx) y la comprobación automática
// (scripts/check-figures.mjs).

export const L = { torso: 64, neck: 9, thigh: 53, shin: 49, foot: 18, upper: 34, fore: 31 }

export type Pt = [number, number]
export type Joints = Record<JointName | 'shoulder2' | 'hip2', Pt>

/** Punto a partir de otro, un ángulo (0 arriba, 90 delante, 180 abajo, -90 detrás) y una longitud. */
export function step([x, y]: Pt, angle: number, length: number): Pt {
  const a = (angle * Math.PI) / 180
  return [x + length * Math.sin(a), y - length * Math.cos(a)]
}

// Escorzos (vista de frente: segmentos que apuntan al espectador se ven más cortos) y encogimiento
// de hombros (sube los hombros sin mover la cabeza).
const torsoLen = (pose: Pose) => L.torso * (pose.torsoLen ?? 1)
const thighLen = (pose: Pose) => L.thigh * (pose.thighLen ?? 1)
const shinLen = (pose: Pose) => L.shin * (pose.shinLen ?? 1)
const upperLen = (pose: Pose) => L.upper * (pose.armLen ?? 1)
/** Antebrazo cercano (con su escorzo propio) y lejano. */
const foreLen = (pose: Pose) => L.fore * (pose.foreLen ?? 1) * (pose.armLen ?? 1)
const foreLen2 = (pose: Pose) => L.fore * (pose.armLen ?? 1)

function side(pose: Pose, hip: Pt): Joints {
  const neckBase = step(hip, pose.torso, torsoLen(pose))
  const shoulder = step(hip, pose.torso, torsoLen(pose) + (pose.shrug ?? 0))
  const shoulder2 = step(shoulder, pose.torso - 90, 3)
  const knee = step(hip, pose.thigh, thighLen(pose))
  const ankle = step(knee, pose.shin, shinLen(pose))
  const knee2 = step(hip, pose.thigh2 ?? pose.thigh, thighLen(pose))
  const ankle2 = step(knee2, pose.shin2 ?? pose.shin, shinLen(pose))
  const elbow = step(shoulder, pose.upper, upperLen(pose))
  const elbow2 = step(shoulder2, pose.upper2 ?? pose.upper, upperLen(pose))
  return {
    hip, hip2: hip, shoulder, shoulder2, head: step(neckBase, pose.head ?? pose.torso, L.neck + 12),
    knee, ankle, toe: step(ankle, pose.foot ?? 90, L.foot),
    knee2, ankle2, toe2: step(ankle2, pose.foot2 ?? pose.foot ?? 90, L.foot),
    elbow, wrist: step(elbow, pose.fore, foreLen(pose)),
    elbow2, wrist2: step(elbow2, pose.fore2 ?? pose.fore, foreLen(pose)),
  }
}

/** De frente: el lado «cercano» es el derecho de la imagen y el otro se refleja. */
function front(pose: Pose, pelvis: Pt): Joints {
  const mid = step(pelvis, pose.torso, torsoLen(pose))
  const lift = pose.shrug ?? 0
  const hip: Pt = [pelvis[0] + 10, pelvis[1]]
  const hip2: Pt = [pelvis[0] - 10, pelvis[1]]
  const shoulder: Pt = [mid[0] + 19, mid[1] + 4 - lift]
  const shoulder2: Pt = [mid[0] - 19, mid[1] + 4 - lift]
  const knee = step(hip, pose.thigh, thighLen(pose))
  const ankle = step(knee, pose.shin, shinLen(pose))
  const knee2 = step(hip2, -(pose.thigh2 ?? pose.thigh), thighLen(pose))
  const ankle2 = step(knee2, -(pose.shin2 ?? pose.shin), shinLen(pose))
  const elbow = step(shoulder, pose.upper, upperLen(pose))
  const elbow2 = step(shoulder2, -(pose.upper2 ?? pose.upper), upperLen(pose))
  return {
    hip, hip2, shoulder, shoulder2, head: step(mid, pose.head ?? pose.torso, L.neck + 12),
    knee, ankle, toe: step(ankle, 150, 12), knee2, ankle2, toe2: step(ankle2, -150, 12),
    elbow, wrist: step(elbow, pose.fore, foreLen(pose)), elbow2, wrist2: step(elbow2, -(pose.fore2 ?? pose.fore), foreLen2(pose)),
  }
}

export function place(figure: Figure, pose: Pose): Joints {
  const build = figure.view === 'front' ? front : side
  const probe = build(pose, [0, 0])
  let origin: Pt
  if (figure.anchor) {
    const p = probe[figure.anchor.joint]
    origin = [figure.anchor.at[0] - p[0], figure.anchor.at[1] - p[1]]
  } else {
    // Los pies (y las manos si apoyan) quedan en el suelo; el tobillo cercano no se mueve en horizontal.
    const points = [probe.ankle, probe.ankle2, probe.toe, probe.toe2, ...(figure.hands ? [probe.wrist, probe.wrist2] : [])]
    const lowest = Math.max(...points.map((p) => p[1] + (p === probe.ankle || p === probe.ankle2 ? 5 : 3)))
    origin = [(figure.x ?? 130) - (figure.view === 'front' ? 0 : probe.ankle[0]), FLOOR - lowest]
  }
  const joints = build(pose, [origin[0] + (pose.shift ?? 0), origin[1] - (pose.lift ?? 0)])
  return figure.turn ? turned(joints, figure.anchor?.at ?? joints.hip, figure.turn) : joints
}

/** Gira todas las articulaciones alrededor de un punto (para figuras tumbadas de lado). */
function turned(j: Joints, [cx, cy]: Pt, degrees: number): Joints {
  const a = (degrees * Math.PI) / 180
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  const out = {} as Joints
  for (const [key, [x, y]] of Object.entries(j) as [keyof Joints, Pt][]) {
    out[key] = [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos]
  }
  return out
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t

const ease = (t: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, t)))) / 2

/**
 * Cuánto lleva recorrido el movimiento (0 la primera postura, 1 la segunda) en cada instante del ciclo (0-1).
 * Normalmente es ida y vuelta iguales, con una breve pausa en cada extremo. Si la ida es la bajada con el peso
 * (`lowers`), se baja despacio, se aguanta abajo y se sube más rápido, como se hace de verdad.
 */
export function progressAt(phase: number, lowers = false): number {
  if (lowers) return phase < 0.62 ? ease((phase - 0.04) / 0.44) : 1 - ease((phase - 0.62) / 0.3)
  const raw = phase < 0.5 ? phase * 2 : 2 - phase * 2
  return ease((raw - 0.08) / 0.84)
}

/** Valor que se da por hecho si una postura no indica el campo (para poder interpolar). */
const POSE_DEFAULTS: Partial<Record<keyof Pose, number>> = { lift: 0, shift: 0, shrug: 0, thighLen: 1, torsoLen: 1, shinLen: 1, foot: 90, spin: 0, bend: 0, foreLen: 1, armLen: 1 }

const FALLBACK: Partial<Record<keyof Pose, keyof Pose>> = { thigh2: 'thigh', shin2: 'shin', upper2: 'upper', fore2: 'fore', foot2: 'foot', head: 'torso' }

const ANGLES = new Set<keyof Pose>(['torso', 'head', 'thigh', 'shin', 'thigh2', 'shin2', 'upper', 'fore', 'upper2', 'fore2', 'foot', 'foot2'])

/**
 * Postura intermedia. Los ángulos van por el camino corto (de 180 a -106 son 74° hacia atrás, no
 * 286° pasando por arriba), salvo los que la figura marca como barrido largo.
 */
function blend(a: Pose, b: Pose, t: number, sweep: (keyof Pose)[] = [], side = false): Pose {
  const out: Partial<Record<keyof Pose, number>> = {}
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof Pose>) {
    // Si una postura no indica el lado lejano (o la cabeza), vale lo mismo que el cercano (o el tronco).
    const base = FALLBACK[key]
    const zero = POSE_DEFAULTS[key]
    const from = a[key] ?? (base && a[base]) ?? zero
    let to = b[key] ?? (base && b[base]) ?? zero ?? from
    if (from === undefined || to === undefined) continue
    if (ANGLES.has(key) && !sweep.includes(key)) {
      while (to - from > 180) to -= 360
      while (to - from < -180) to += 360
    }
    out[key] = mix(from, to, t)
  }
  // De perfil, la pierna se interpola por el ángulo de la rodilla y no por el de la espinilla: promediando ángulos
  // absolutos, la rodilla pasaba un instante por una hiperextensión (se doblaba al revés) entre dos posturas buenas.
  if (side) {
    for (const [thigh, shin] of [['thigh', 'shin'], ['thigh2', 'shin2']] as const) {
      if (sweep.includes(shin) || out[thigh] === undefined || out[shin] === undefined) continue
      const ta = a[thigh] ?? (thigh === 'thigh2' ? a.thigh : undefined), sa = a[shin] ?? (shin === 'shin2' ? a.shin : undefined)
      const tb = b[thigh] ?? (thigh === 'thigh2' ? b.thigh : undefined), sb = b[shin] ?? (shin === 'shin2' ? b.shin : undefined)
      if (ta === undefined || sa === undefined || tb === undefined || sb === undefined) continue
      const rel = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180
      const ra = rel(sa - ta), rb = rel(sb - tb)
      // Solo si las dos posturas doblan la rodilla hacia el mismo lado (si no, se respeta lo que dibuja la figura).
      if (ra >= -5 && rb >= -5) out[shin] = out[thigh]! + mix(ra, rb, t)
    }
  }
  return out as Pose
}

/** Punto de referencia de un objeto (y su ángulo) para una postura dada. */
export function propAnchor(prop: Prop, j: Joints, pose: Pose): { x: number; y: number; angle: number } {
  let origin: Pt = prop.at ? j[prop.at] : prop.point ?? [0, 0]
  // Con la muñeca flexionada, lo que se lleva en la mano va con ella.
  if (pose.bend && (prop.at === 'wrist' || prop.at === 'wrist2')) {
    const [ex, ey] = prop.at === 'wrist' ? j.elbow : j.elbow2
    origin = step(origin, (Math.atan2(origin[0] - ex, -(origin[1] - ey)) * 180) / Math.PI + pose.bend, 8)
  }
  const angle = (prop.angle ?? 0) + (prop.rel === 'torso' ? pose.torso : 0)
  const [x, y] = prop.offset ? step(origin, angle, prop.offset) : origin
  return { x, y, angle }
}

/** Barra vista de frente: de mano a mano (y algo más), con un disco en cada extremo. */
export function barFrontEnds(j: Joints): { x0: number; x1: number; y: number } {
  const y = (j.wrist[1] + j.wrist2[1]) / 2
  const left = Math.min(j.wrist[0], j.wrist2[0])
  const right = Math.max(j.wrist[0], j.wrist2[0])
  return { x0: left - 34, x1: right + 34, y }
}

/** En perfil, el asa cercana de la barra hexagonal coincide con la mano. */
export function trapBarCenter(j: Joints): number {
  return j.hip[0] === j.hip2[0] ? j.wrist[0] - 25 : (j.wrist[0] + j.wrist2[0]) / 2
}

/**
 * Pivote de una palanca o una landmine: una barra rígida no cambia de longitud, así que se busca el punto
 * a la misma distancia de la mano al principio y al final, lo más cerca posible del que indica la figura.
 * La landmine se queda en su altura (va anclada al suelo).
 */
const pivotCache = new WeakMap<Prop, Pt>()
export function rigidPivot(figure: Figure, prop: Prop): Pt {
  const cached = pivotCache.get(prop)
  if (cached) return cached
  const [a, b] = figure.frames.map((pose) => { const a = propAnchor(prop, place(figure, pose), pose); return [a.x, a.y] as Pt })
  const p = prop.point!
  const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const len2 = dx * dx + dy * dy
  let out: Pt = p
  if (len2 > 1) {
    // La barra mide lo que mide: si la cuenta sale demasiado lejos, se queda en el punto de la figura.
    if (prop.type === 'landmine' && Math.abs(dx) > 4) {
      const x = mx + (dy * (my - p[1])) / dx
      out = Math.hypot(x - mx, p[1] - my) < 190 ? [x, p[1]] : p
    }
    else {
      // Punto del bisector más cercano al indicado.
      const k = ((p[0] - mx) * -dy + (p[1] - my) * dx) / len2
      out = [mx - dy * k, my + dx * k]
    }
  }
  pivotCache.set(prop, out)
  return out
}

/** Dónde queda la torre de una polea: al lado de la polea, por fuera del cuerpo. */
export function cableTower(prop: Prop, j: Joints): { x: number; top: number } {
  const [px, py] = prop.point!
  return { x: px + (px >= j.hip[0] ? 14 : -14), top: Math.min(py - 6, 96) }
}

/** Torre de peso de una máquina: detrás de todo lo que ocupa el cuerpo en la postura inicial. */
export function machineTower(j: Joints): { x: number; top: number } {
  return { x: Math.min(...Object.values(j).map((p) => p[0])) - 26, top: 84 }
}

/** Centro de la biela de una bicicleta: entre los dos tobillos, porque los pies dan la vuelta en ella. */
export const crankCenter = (j: Joints): Pt => [(j.ankle[0] + j.ankle2[0]) / 2 + 7, (j.ankle[1] + j.ankle2[1]) / 2 + 3]

/** Centro de la sombra en el suelo. */
export function shadowX(figure: Figure, j: Joints): number {
  const pelvisX = figure.view === 'front' ? (j.hip[0] + j.hip2[0]) / 2 : j.hip[0]
  return figure.anchor && figure.view !== 'front' && !figure.turn ? 130 : pelvisX
}

/**
 * Encuadre cuadrado y ceñido al cuerpo en una postura (miniaturas): el de la animación deja sitio para
 * todo el recorrido y el material, y a 40 px el muñeco quedaría diminuto. El material puede salirse.
 */
export function thumbViewBox(j: Joints): string {
  const pts = Object.values(j)
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const pad = 16
  const [x0, x1, y0, y1] = [Math.min(...xs) - pad, Math.max(...xs) + pad, Math.min(...ys) - pad, Math.max(...ys) + pad]
  const side = Math.max(x1 - x0, y1 - y0)
  const r = (n: number) => Math.round(n * 10) / 10
  return `${r((x0 + x1 - side) / 2)} ${r((y0 + y1 - side) / 2)} ${r(side)} ${r(side)}`
}

/**
 * Encuadre automático: recorre la animación entera (posturas intermedias y arco de los saltos),
 * calcula lo que ocupan figura, objetos, suelo y sombra, y devuelve un viewBox centrado. La tarjeta es
 * vertical para quien está de pie y se ensancha (hasta 4:3) para los tumbados o en banco, que en una
 * tarjeta vertical quedaban como una franja con mucho hueco arriba y abajo.
 */
const ASPECT = 260 / 280
const WIDEST = 4 / 3
const fitCache = new WeakMap<Figure, string>()
export function fitViewBox(figure: Figure): string {
  const cached = fitCache.get(figure)
  if (cached) return cached
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  const add = (x: number, y: number, r = 0) => {
    minX = Math.min(minX, x - r); maxX = Math.max(maxX, x + r)
    minY = Math.min(minY, y - r); maxY = Math.max(maxY, y + r)
  }
  for (let i = 0; i <= 12; i++) {
    const t = i / 12
    const pose = poseAt(figure, t)
    const j = place(figure, pose)
    for (const [key, p] of Object.entries(j)) add(p[0], p[1], key === 'head' ? 13 : 10)
    if (figure.machine) { const tower = machineTower(place(figure, figure.frames[0])); add(tower.x - 15, tower.top); add(tower.x + 15, FLOOR) }
    if (!figure.above) {
      const sx = shadowX(figure, j)
      add(sx - (figure.shadow ?? 62), FLOOR + 9); add(sx + (figure.shadow ?? 62), FLOOR + 9)
    }
    for (const prop of figure.props) {
      const { x, y } = propAnchor(prop, j, pose)
      switch (prop.type) {
        case 'plate': add(x, y, prop.size ?? 27); break
        case 'dumbbell': add(x, y, 18); break
        case 'kettlebell': add(x, prop.up ? y - 11 : y + 13, 12); break
        case 'pad': add(x, y, prop.size ?? 8); break
        case 'ball': add(x, y, prop.size ?? 10); break
        case 'platform': add(x, y, 34); break
        case 'grip': add(x, y, 18); break
        case 'smith':
          if (figure.view === 'side') { add(x, prop.y!); add(x, FLOOR); add(x, y, 16); break }
          add(prop.span![0] - 15, prop.y!); add(prop.span![1] + 15, FLOOR); add(x, y, 18); break
        case 'trapBar': if (figure.view === 'front') add(trapBarCenter(j), y, 56); else add(x, y, 26); break
        case 'tire':
        case 'landmine': case 'lever': { const [px, py] = rigidPivot(figure, prop); add(px, py, 8); add(x, y, 16); break }
        case 'strap': add(prop.point![0], prop.point![1], 6); add(x, y); break
        case 'cable': {
          add(prop.point![0], prop.point![1], 6); add(x, y)
          if (!prop.bare) { const tower = cableTower(prop, j); add(tower.x - 15, tower.top); add(tower.x + 15, FLOOR) }
          break
        }
        case 'band': { const [ax, ay] = prop.to ? j[prop.to] : prop.point!; add(ax, ay, prop.to ? 0 : 5); add(x, y); if (!prop.to && !prop.bare && ay < FLOOR - 14) add(ax, FLOOR); break }
        case 'barFront': { if (figure.above) { add(j.wrist[0], j.wrist[1], 44); add(j.wrist2[0], j.wrist2[1], 44); break } const e = barFrontEnds(j); add(e.x0, e.y - 24); add(e.x1, e.y + 24); if (prop.bare) add((e.x0 + e.x1) / 2, -30); break }
        case 'bench': case 'box': case 'bar': case 'seat':
          add(prop.span![0], prop.y! - 6); add(prop.span![1], FLOOR)
          if (prop.back) { add(prop.back[0], prop.back[1]); add(prop.back[0] + 10, prop.back[1] + prop.back[2]) }
          break
        case 'rest': add(x, y, 8); break
        case 'bike': { const [cx, cy] = crankCenter(j); add(cx + 62, FLOOR - 34, 34); add(cx - 40, FLOOR); add(prop.point![0], prop.point![1], 10); add(cx, cy, 24); break }
        case 'rower': add(prop.point![0], prop.point![1], 26); add(prop.span![0], FLOOR); add(prop.span![1], FLOOR); break
        case 'stairs': add(prop.span![0], FLOOR); add(prop.span![1], FLOOR - (prop.size ?? 32) * 2); break
        case 'treadmill': add(prop.span![0], FLOOR); add(prop.span![1], 96); break
        case 'rope': add(j.wrist[0], FLOOR - 200); add((j.wrist[0] + j.wrist2[0]) / 2, FLOOR); break
        case 'sled': add(prop.span![0], prop.y! - 22); add(prop.span![1], FLOOR); break
        case 'yoke': add(x - 34, y - 14); add(x + 34, FLOOR); break
        case 'rickshaw': add(x - 66, y - 6); add(x + 40, FLOOR); break
        case 'farmer': add(x, y, 26); break
        case 'stack': add(prop.point![0] - 20, prop.point![1]); add(prop.point![0] + 20, FLOOR); break
        case 'log': add(x, y, prop.size ?? 21); break
        case 'chains': add(x, FLOOR); break
        case 'benchTop': add(prop.span![0], prop.y! - 18); add(prop.span![1], prop.y! + 18); break
        case 'scott': add(x, y, 22); break
        case 'rail': { const [ax, ay] = prop.point!; const [bx, by] = step([ax, ay], prop.angle ?? 0, prop.offset ?? 80); add(ax, ay, 4); add(bx, by, 4); add((ax + bx) / 2, FLOOR); break }
      }
    }
  }
  const pad = 12
  let w = maxX - minX + pad * 2
  let h = maxY - minY + pad * 2
  // Mismo tamaño mínimo para que las figuras pequeñas no se amplíen de más.
  w = Math.max(w, 200); h = Math.max(h, 200)
  if (w / h > WIDEST) h = w / WIDEST
  else if (w / h < ASPECT) w = h * ASPECT
  const box = `${((minX + maxX) / 2 - w / 2).toFixed(1)} ${((minY + maxY) / 2 - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`
  fitCache.set(figure, box)
  return box
}

/** Postura de la animación en el instante t (0 = inicial, 1 = final). */
export function poseAt(figure: Figure, t: number): Pose {
  if (figure.via) {
    // Por tramos entre las posturas clave. Los apoyos los fijan las propias posturas, no el corrector.
    const stops = [figure.frames[0], ...figure.via, figure.frames[1]]
    const at = Math.min(0.9999, Math.max(0, t)) * (stops.length - 1)
    const i = Math.floor(at)
    return t >= 1 ? stops[stops.length - 1] : withArc(figure, blend(stops[i], stops[i + 1], at - i, figure.sweep, figure.view === 'side'), t)
  }
  const pose = withArc(figure, blend(figure.frames[0], figure.frames[1], t, figure.sweep, figure.view === 'side'), t)
  // Los apoyos se corrigen también en la postura final (en la inicial ya están en su sitio).
  return t <= 0 ? pose : planted(figure, pose, t)
}

// MARK: Apoyos fijos

interface Limb { root: keyof Joints; mid: keyof Joints; end: keyof Joints; tip?: keyof Joints; a: keyof Pose; b: keyof Pose; far: boolean }

/**
 * Cada brazo y pierna: articulación de la raíz, del medio y del extremo, con sus campos de ángulo. En la
 * vista de frente el lado lejano va reflejado (ángulos con el signo cambiado).
 */
export const LIMBS: Limb[] = [
  { root: 'hip', mid: 'knee', end: 'ankle', tip: 'toe', a: 'thigh', b: 'shin', far: false },
  { root: 'hip2', mid: 'knee2', end: 'ankle2', tip: 'toe2', a: 'thigh2', b: 'shin2', far: true },
  { root: 'shoulder', mid: 'elbow', end: 'wrist', a: 'upper', b: 'fore', far: false },
  { root: 'shoulder2', mid: 'elbow2', end: 'wrist2', a: 'upper2', b: 'fore2', far: true },
]

/** Distancia a la que un pie o una mano «está en el mismo sitio» en las dos posturas, y «apoya en el suelo». */
const SAME_SPOT = 8
const ON_FLOOR = 14
const angleOf = (from: Pt, to: Pt) => (Math.atan2(to[0] - from[0], -(to[1] - from[1])) * 180) / Math.PI
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])

interface Fix { limb: Limb; point: keyof Joints; from: Pt; to: Pt; moved: boolean }
const fixCache = new WeakMap<Figure, Fix[]>()

/**
 * Qué extremos no deben patinar en una figura:
 * - en las figuras con `pinBack` (zancadas, sentadilla búlgara), el pie de atrás que toca el suelo en las
 *   dos posturas aunque en sitios distintos: se queda en el de la postura inicial (`moved`);
 * - los que están en el mismo sitio en las dos posturas (manos en el suelo o en un agarre fijo): siguen
 *   la recta entre los dos puntos, sin hacer arcos.
 * El pie cercano de perfil ya lo deja fijo la colocación (place), así que no se toca.
 */
export function plantedPoints(figure: Figure): Fix[] {
  const cached = fixCache.get(figure)
  if (cached) return cached
  if (figure.via) { fixCache.set(figure, []); return [] }
  const [j0, j1] = [place(figure, figure.frames[0]), place(figure, figure.frames[1])]
  const floor = (p: Pt) => FLOOR - p[1] < ON_FLOOR
  const fixes: Fix[] = []
  if (!figure.arc && !figure.turn) {
    for (const limb of LIMBS) {
      const isLeg = !!limb.tip
      if (isLeg && !limb.far && figure.view === 'side' && !figure.anchor) continue
      const points = (isLeg ? [limb.tip!, limb.end] : [limb.end]) as (keyof Joints)[]
      if (!isLeg && figure.straight) { fixes.push({ limb, point: limb.end, from: j0[limb.end], to: j1[limb.end], moved: false }); continue }
      const still = points.find((k) => dist(j0[k], j1[k]) < SAME_SPOT)
      if (still) { fixes.push({ limb, point: still, from: j0[still], to: j1[still], moved: false }); continue }
      // Solo en las figuras que lo piden (zancadas, sentadilla búlgara): en otras la pierna de atrás es la
      // que trabaja y se mueve (patada de glúteo, tijera de halterofilia).
      const grounded = isLeg && limb.far && figure.pinBack ? points.find((k) => floor(j0[k]) && floor(j1[k])) : undefined
      if (grounded) fixes.push({ limb, point: grounded, from: j0[grounded], to: j0[grounded], moved: true })
    }
  }
  fixCache.set(figure, fixes)
  return fixes
}

/**
 * Con solo dos posturas, mover cada articulación por su cuenta hace que un pie o una mano que no debería
 * moverse (el pie de atrás en una sentadilla búlgara, las manos en unas flexiones) patine o haga un
 * arco. Aquí se fijan y la rodilla o el codo se recolocan para llegar (cinemática inversa de dos
 * segmentos, doblando hacia el mismo lado). Si lo que apoya es la punta del pie, el pie mantiene su ángulo.
 */
function planted(figure: Figure, pose: Pose, t: number): Pose {
  // En la postura final solo se corrigen los apoyos que estaban en otro sitio; los demás ya coinciden.
  const fixes = plantedPoints(figure).filter((f) => t < 1 || f.moved)
  if (!fixes.length) return pose
  const out: Record<string, number> = { ...(pose as unknown as Record<string, number>) }
  const sign = (limb: Limb) => (figure.view === 'front' && limb.far ? -1 : 1)
  // Dos pasadas: al recolocar una pierna puede cambiar lo que toca el suelo (y con ello la colocación).
  for (let pass = 0; pass < 2; pass++) {
    const j = place(figure, out as unknown as Pose)
    for (const { limb, point, from, to } of fixes) {
      const target: Pt = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
      const root = j[limb.root]
      const goal: Pt = point === limb.end ? target : [target[0] - (j[point][0] - j[limb.end][0]), target[1] - (j[point][1] - j[limb.end][1])]
      const solved = twoBone(root, j[limb.mid], goal, dist(root, j[limb.mid]), dist(j[limb.mid], j[limb.end]), limb.tip && figure.view === 'side' && !figure.turn ? -1 : undefined)
      if (!solved) continue
      out[limb.a] = sign(limb) * angleOf(root, solved.mid)
      out[limb.b] = sign(limb) * angleOf(solved.mid, solved.end)
    }
  }
  return out as unknown as Pose
}

/** Codo o rodilla para llegar de `root` a `target` con dos segmentos, doblando hacia el lado de `bend`. */
function twoBone(root: Pt, bend: Pt, target: Pt, l1: number, l2: number, forceSide?: number): { mid: Pt; end: Pt } | undefined {
  if (l1 < 1 || l2 < 1) return undefined
  const dx = target[0] - root[0], dy = target[1] - root[1]
  const d = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, Math.hypot(dx, dy)))
  const base = Math.atan2(dy, dx)
  const a = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))))
  // El mismo lado que la postura sin corregir (para que la rodilla no se doble al revés).
  // De perfil, la rodilla siempre hacia delante (forceSide): una postura intermedia ya doblada al revés no la arrastra.
  const side = forceSide ?? (Math.sign(dx * (bend[1] - root[1]) - dy * (bend[0] - root[0])) || 1)
  const ang = base + side * a
  return { mid: [root[0] + l1 * Math.cos(ang), root[1] + l1 * Math.sin(ang)], end: [root[0] + d * Math.cos(base), root[1] + d * Math.sin(base)] }
}

/** En los saltos, la figura describe un arco entre las dos posturas. */
function withArc(figure: Figure, pose: Pose, t: number): Pose {
  return figure.arc ? { ...pose, lift: (pose.lift ?? 0) + figure.arc * Math.sin(Math.PI * t) } : pose
}
