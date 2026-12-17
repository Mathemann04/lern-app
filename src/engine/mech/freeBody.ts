import { type AngleRef, type Direction, type Frame, type PLoad, type PSupport, type Pt, solveFrame } from './planar.ts'
import type { FigAngle, PlanarLoad, PlanarReaction, PlanarSupport } from './planarFigure.ts'

// Freischneiden (M11 Schritt 2a, docs/PLAN-M11.md): Lager und Kontakte eines ebenen Teils, die Kräfte, die sie auf das Teil
// übertragen, und die typischen Fehler beim Freischneiden als falsche Freikörperbilder. Schreibweise wie in docs/MECHANIK.md:
// Festlager und Einspannung in positiver Achsrichtung ($F_{Ax}$, $F_{Ay}$, $M_A$), Loslager und glatte Berührung senkrecht
// zur Fläche als Druck ($F_B$), Pendelstütze und Seil als Zug ($S$), Feder als Zug ($F_F$). Die Richtung einer Kraft mit
// zwei möglichen Vorzeichen darf man frei annehmen; ein Seil zieht nur, eine glatte Berührung drückt nur.

// Woran freigeschnitten wird; rolle: Seil vom Teil über eine feste Rolle, daran ein Gewicht (eine Last, kein Lager)
export type JointKind = 'fest' | 'los' | 'einspannung' | 'pendel' | 'seil' | 'feder' | 'kontakt' | 'kante' | 'rolle'

export type Joint = {
  readonly kind: JointKind
  readonly name: string
  readonly at: Pt
  // Richtung der einen Kraft: los, kontakt, kante senkrecht zur Fläche, auf das Teil zu (Druck); pendel, seil, feder vom Teil
  // zum anderen Ende (Zug); rolle vom Teil zur Rolle. Bei fest und einspannung ohne Bedeutung
  readonly dir: Direction
  // pendel, seil, feder: anderes Ende; rolle: Mitte der Rolle
  readonly anchor?: Pt
  readonly wall?: 'left' | 'right' | 'down'
  // kontakt: Art der Fläche (waagrechte Auflage, schräge Fläche, senkrechte Wand)
  readonly surface?: 'flat' | 'slope' | 'wall'
  // kontakt an einer Walze (Schritt 2c-2b): die ganze feste Fläche als Strecke (im Bild statt des kurzen Stücks am Punkt)
  readonly face?: readonly [Pt, Pt]
  // Neigung der Gleitfläche bzw. der glatten Fläche gegen die Waagrechte in Grad (los, kontakt), sonst 0
  readonly tilt: number
  // Richtung des Teils vom Punkt aus ins Teil hinein (Grad); inner: Der Punkt liegt mitten im Teil
  readonly into: number
  readonly inner: boolean
}

// Kann die Kraft beide Vorzeichen haben? Dann ist ihre Richtung frei wählbar (Festlager, Loslager, Einspannung,
// Pendelstütze, Feder); Seil, glatte Berührung und die Seilkraft über die Rolle haben eine feste Richtung
export const twoSided = (k: JointKind) => k === 'fest' || k === 'einspannung' || k === 'los' || k === 'pendel' || k === 'feder'

// Wertigkeit: Zahl der übertragenen Größen (rolle ist kein Lager)
export const valence = (k: JointKind) => (k === 'fest' ? 2 : k === 'einspannung' ? 3 : 1)

const norm = (t: number) => ((Math.round(t * 1e6) / 1e6) % 360 + 360) % 360

// ---------------------------------------------------------------- Pfeile im Freikörperbild

// style: push = Spitze am Punkt (drückt), pull = Anfang am Punkt (zieht), axis = in Achsrichtung wie im Skript
export type FArrow =
  | { readonly kind: 'force'; readonly at: Pt; readonly theta: number; readonly style: 'push' | 'pull' | 'axis'; readonly label: string; readonly given: AngleRef | null }
  | { readonly kind: 'moment'; readonly at: Pt; readonly label: string }

const axisArrow = (j: Joint, theta: 0 | 90, label: string): FArrow => ({ kind: 'force', at: j.at, theta, style: 'axis', label, given: null })
const momentArrow = (j: Joint, label: string): FArrow => ({ kind: 'moment', at: j.at, label })
const along = (j: Joint, theta: number, style: 'push' | 'pull', label: string, given: AngleRef | null): FArrow => ({ kind: 'force', at: j.at, theta: norm(theta), style, label, given })

// Name der einen Kraft eines einwertigen Anschlusses
export function forceName(j: Joint): string {
  if (j.kind === 'pendel' || j.kind === 'seil') return 'S'
  if (j.kind === 'feder') return 'F_F'
  if (j.kind === 'rolle') return 'G'
  return `F_${j.name}`
}

// Die Kräfte, die der Anschluss auf das Teil überträgt (richtig freigeschnitten)
export function correctArrows(j: Joint): FArrow[] {
  const n = j.name
  if (j.kind === 'fest') return [axisArrow(j, 0, `F_{${n}x}`), axisArrow(j, 90, `F_{${n}y}`)]
  if (j.kind === 'einspannung') return [axisArrow(j, 0, `F_{${n}x}`), axisArrow(j, 90, `F_{${n}y}`), momentArrow(j, `M_${n}`)]
  const style = j.kind === 'los' || j.kind === 'kontakt' || j.kind === 'kante' ? 'push' : 'pull'
  return [along(j, j.dir.theta, style, forceName(j), j.dir.given)]
}

// Ein falsches Freischneiden an einem Anschluss: Pfeile, typischer Fehler, keep = das Lager steht noch im Bild
export type Variant = { readonly arrows: readonly FArrow[]; readonly rule: string; readonly keep?: boolean }

// Richtung senkrecht zum Teil am Punkt, die der richtigen Kraft am nächsten liegt
export function acrossPart(j: Joint): number {
  const a = norm(j.into + 90)
  const b = norm(j.into - 90)
  const gap = (t: number) => Math.abs(((t - j.dir.theta + 540) % 360) - 180)
  return gap(a) <= gap(b) ? a : b
}

// Winkelangabe zu einer Richtung, die um 90° gedreht ist (die schräge Kraft quer statt längs)
const turned = (g: AngleRef | null): AngleRef | null => (g ? { ref: g.ref === 'h' ? 'v' : 'h', deg: g.deg } : null)

export function wrongVariants(j: Joint): Variant[] {
  const n = j.name
  const two = [axisArrow(j, 0, `F_{${n}x}`), axisArrow(j, 90, `F_{${n}y}`)]
  // Lager noch im Bild: Den Winkel zeigt schon das Lager, der Pfeil braucht keinen zweiten
  const keep: Variant = { arrows: correctArrows(j).map((a) => (a.kind === 'force' ? { ...a, given: null } : a)), rule: 'tm-frei-lager-bleibt', keep: true }
  const name = forceName(j)
  const t = j.dir.theta
  const vertical = Math.abs(Math.sin((t * Math.PI) / 180)) > 0.999
  const out: Variant[] = []
  switch (j.kind) {
    case 'fest':
      out.push({ arrows: [axisArrow(j, 90, `F_{${n}y}`)], rule: 'tm-frei-vergessen' })
      out.push({ arrows: [...two, momentArrow(j, `M_${n}`)], rule: 'tm-frei-moment' })
      out.push({ arrows: [axisArrow(j, 0, `F_{${n}x}`)], rule: 'tm-frei-vergessen' })
      out.push(keep)
      break
    case 'einspannung':
      out.push({ arrows: two, rule: 'tm-frei-einspannung' })
      out.push({ arrows: [axisArrow(j, 90, `F_{${n}y}`), momentArrow(j, `M_${n}`)], rule: 'tm-frei-vergessen' })
      out.push(keep)
      break
    case 'los':
      out.push({ arrows: two, rule: 'tm-frei-zwei' })
      out.push({ arrows: [along(j, t + 90, 'push', name, turned(j.dir.given))], rule: 'tm-frei-richtung' })
      if (!vertical) out.push({ arrows: [axisArrow(j, 90, name)], rule: 'tm-frei-richtung' })
      out.push({ arrows: [...correctArrows(j), momentArrow(j, `M_${n}`)], rule: 'tm-frei-moment' })
      out.push(keep)
      break
    case 'pendel':
    case 'feder':
      out.push({ arrows: two, rule: 'tm-frei-zwei' })
      out.push({ arrows: [along(j, t + 90, 'pull', name, turned(j.dir.given))], rule: 'tm-frei-richtung' })
      if (!vertical) out.push({ arrows: [along(j, t > 180 ? 270 : 90, 'pull', name, null)], rule: 'tm-frei-richtung' })
      out.push(keep)
      break
    case 'seil':
      out.push({ arrows: [along(j, t + 180, 'push', name, j.dir.given)], rule: 'tm-frei-seil-druck' })
      out.push({ arrows: two, rule: 'tm-frei-zwei' })
      out.push({ arrows: [along(j, vertical ? t + 90 : 90, 'pull', name, null)], rule: 'tm-frei-richtung' })
      out.push(keep)
      break
    case 'kontakt':
      out.push({ arrows: [along(j, t + 180, 'pull', name, j.dir.given)], rule: 'tm-frei-eigene' })
      out.push({ arrows: two, rule: 'tm-frei-zwei' })
      out.push({ arrows: [along(j, acrossPart(j), 'push', name, null)], rule: 'tm-frei-ecke' })
      out.push({ arrows: [along(j, t + 90, 'push', name, turned(j.dir.given))], rule: 'tm-frei-richtung' })
      out.push(keep)
      break
    case 'kante':
      out.push({ arrows: [axisArrow(j, 90, name)], rule: 'tm-frei-ecke' })
      out.push({ arrows: [along(j, t + 180, 'pull', name, j.dir.given)], rule: 'tm-frei-eigene' })
      out.push({ arrows: two, rule: 'tm-frei-zwei' })
      out.push(keep)
      break
    case 'rolle':
      out.push({ arrows: [along(j, 270, 'pull', name, null)], rule: 'tm-frei-rolle' })
      out.push({ arrows: [along(j, t + 180, 'push', name, j.dir.given)], rule: 'tm-frei-seil-druck' })
      out.push(keep)
      break
  }
  // nie gleichwertig zur richtigen Lösung und kein Bild doppelt
  const seen = new Set([jointKey(j, correctArrows(j), false)])
  return out.filter((v) => {
    const k = jointKey(j, v.arrows, v.keep ?? false)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

// Derselbe Pfeil im physikalischen Sinn: beide ein Moment, oder beide eine Kraft auf derselben Wirkungslinie (Richtung frei)
// bzw. in dieselbe Richtung (Seil, glatte Berührung, Seil über die Rolle)
export function sameArrow(j: Joint, a: FArrow, b: FArrow): boolean {
  if (a.kind === 'moment' || b.kind === 'moment') return a.kind === b.kind
  const ta = Math.round(norm(a.theta))
  const tb = Math.round(norm(b.theta))
  return twoSided(j.kind) ? ta % 180 === tb % 180 : ta === tb
}

// Stufe 3 (Schritt 2b-1, „Welcher Pfeil ist falsch?“): typische Fehler an einem Anschluss, bei denen genau ein Pfeil falsch
// ist: ersetzt (falsche Richtung, Seil auf Druck, Kraft des Teils selbst) oder dazugekommen (Moment an einem drehbaren
// Lager). Alle übrigen Pfeile sind die richtigen, mit ihren richtigen Namen; arrow ist der falsche
export type Slip = { readonly variant: Variant; readonly arrow: FArrow }

export function singleSlips(j: Joint): Slip[] {
  const right = correctArrows(j)
  const out: Slip[] = []
  for (const v of wrongVariants(j)) {
    if (v.keep) continue
    const extra = v.arrows.filter((a) => !right.some((r) => sameArrow(j, a, r)))
    const kept = v.arrows.filter((a) => right.some((r) => sameArrow(j, a, r) && r.label === a.label))
    if (extra.length !== 1 || kept.length + 1 !== v.arrows.length) continue
    // ersetzt: alle anderen richtigen Pfeile da; dazugekommen: alle richtigen da
    if (kept.length < right.length - 1) continue
    const missing = right.find((r) => !kept.some((a) => sameArrow(j, a, r) && a.label === r.label))
    if (kept.length === right.length - 1 && extra[0].label !== missing?.label) continue
    out.push({ variant: v, arrow: extra[0] })
  }
  return out
}

// Was ein Freischneiden an einem Anschluss physikalisch bedeutet: Kräfte mit Wirkungslinie (Richtung frei) bzw. mit Richtung
// (fest), zwei nicht parallele Kräfte an einem Punkt spannen die Ebene auf, dazu die Momente
export function jointKey(j: Joint, arrows: readonly FArrow[], keep: boolean): string {
  const free = twoSided(j.kind)
  const forces = arrows.filter((a): a is Extract<FArrow, { kind: 'force' }> => a.kind === 'force')
  const lines = [...new Set(forces.map((a) => Math.round(norm(a.theta) % 180)))]
  const moments = arrows.length - forces.length
  let f: string
  if (lines.length >= 2) f = `ebene${forces.length}`
  else f = forces.map((a) => (free ? `L${Math.round(norm(a.theta) % 180)}` : `D${Math.round(norm(a.theta))}`)).sort().join(',')
  return `${f}|m${moments}|${keep ? 'K' : ''}`
}

// ---------------------------------------------------------------- Rechnung (ist das Modell gültig?)

// Lager für die Gleichgewichtsrechnung (planar.ts): glatte Berührung wie ein Loslager, Feder wie eine Pendelstütze
export function physSupport(j: Joint): PSupport | null {
  if (j.kind === 'fest') return { kind: 'fest', name: j.name, at: j.at }
  if (j.kind === 'einspannung') return { kind: 'einspannung', name: j.name, at: j.at, wall: j.wall ?? 'left' }
  if (j.kind === 'los' || j.kind === 'kontakt' || j.kind === 'kante') return { kind: 'los', name: j.name, at: j.at, dir: j.dir }
  if (j.kind === 'pendel' || j.kind === 'feder') return { kind: 'pendel', name: j.name, at: j.at, dir: j.dir, anchor: j.anchor ?? j.at }
  if (j.kind === 'seil') return { kind: 'seil', name: j.name, at: j.at, dir: j.dir, anchor: j.anchor ?? j.at }
  return null
}

// Gültig: statisch bestimmt, ein Seil zieht und eine glatte Berührung drückt (mit Abstand, damit nichts knapp an der
// Grenze liegt); loads mit Beträgen, das Gewicht über die Rolle als Seilkraft
export function validModel(members: readonly (readonly [Pt, Pt])[], joints: readonly Joint[], loads: readonly PLoad[]): boolean {
  const supports = joints.map(physSupport).filter((s): s is PSupport => s !== null)
  const frame: Frame = { shape: 'balken', members, supports, loads }
  const sol = solveFrame(frame)
  // auch nicht beinahe beweglich (Wirkungslinien knapp an einem Punkt vorbei): kein gutes Beispiel
  if (!sol || Math.abs(sol.det) < 0.3) return false
  return sol.unknowns.every((u, i) => {
    const s = u.support
    const one = joints.find((j) => j.name === s.name)
    if (!one || twoSided(one.kind)) return true
    return sol.values[i] > 0.2
  })
}

// ---------------------------------------------------------------- Bilder

const figAngle = (g: AngleRef | null): FigAngle | null => (g ? { ref: g.ref, deg: g.deg } : null)

export function figSupport(j: Joint): PlanarSupport | null {
  // an einer Wand (Schritt 2d-1: Scharnier, Bolzen an der Wand) liegt das Symbol seitlich
  if (j.kind === 'fest') return j.wall === 'left' || j.wall === 'right' ? { kind: 'fest', at: j.at, toward: j.wall === 'left' ? 0 : 180 } : { kind: 'fest', at: j.at }
  if (j.kind === 'einspannung') return { kind: 'einspannung', at: j.at, wall: j.wall ?? 'left' }
  if (j.kind === 'los') return { kind: 'los', at: j.at, normal: j.dir.theta }
  if (j.kind === 'pendel' || j.kind === 'seil' || j.kind === 'feder') return { kind: j.kind, at: j.at, anchor: j.anchor ?? j.at, angle: figAngle(j.dir.given) }
  if (j.kind === 'kontakt')
    return { kind: 'kontakt', at: j.at, normal: j.dir.theta, ...(j.tilt > 0 ? { tilt: { ref: 'h', deg: j.tilt } } : {}), ...(j.face ? { face: { a: j.face[0], b: j.face[1] } } : {}) }
  if (j.kind === 'kante') return { kind: 'kontakt', at: j.at, normal: j.dir.theta, corner: true }
  return null
}

export function figReaction(a: FArrow): PlanarReaction {
  if (a.kind === 'moment') return { at: a.at, kind: 'm', theta: 0, label: a.label, angle: null }
  if (a.style === 'axis') return { at: a.at, kind: a.theta === 0 ? 'x' : 'y', theta: a.theta, label: a.label, angle: null }
  return { at: a.at, kind: a.style, theta: a.theta, label: a.label, angle: figAngle(a.given) }
}

// Last im Bild; cut: Seil über die Rolle durchgeschnitten (Freikörperbild), dann zieht G in Seilrichtung
export function figLoad(l: PLoad, cut: boolean): PlanarLoad {
  if (l.kind === 'force') return { kind: 'force', at: l.at, theta: l.dir.theta, label: l.name, angle: figAngle(l.dir.given) }
  if (l.kind === 'moment') return { kind: 'moment', at: l.at, ccw: l.m > 0, label: l.name }
  if (l.kind === 'line') return { kind: 'line', x1: l.x1, x2: l.x2, y: l.y, q1: l.shape === 'rise' ? 0 : l.q0, q2: l.shape === 'fall' ? 0 : l.q0, label: l.name }
  return cut
    ? { kind: 'force', at: l.at, theta: l.dir.theta, label: l.name, angle: figAngle(l.dir.given) }
    : { kind: 'rope', at: l.at, pulley: l.pulley, theta: l.dir.theta, label: l.name, angle: figAngle(l.dir.given) }
}
