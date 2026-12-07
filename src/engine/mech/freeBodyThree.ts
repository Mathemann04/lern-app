import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { type FArrow, type Joint, type Variant, correctArrows, figLoad, figReaction, figSupport, jointKey, physSupport, twoSided, wrongVariants } from './freeBody.ts'
import { CARD_GELENK, GAP_PX, PARTS_BLOCK, type PartsBlock } from './freeBodyParts.ts'
import {
  BLOCK_OF,
  CARD_FREI,
  type Cand,
  type CaseKind,
  FREI_BLOCK_IDS,
  P,
  add,
  arrowsPhrase,
  capital,
  cardsOf,
  caseOf,
  choice,
  describe,
  isFreiBlock,
  jointOf,
  mirrorDir,
  mirrorTheta,
  nameLoads,
  pickWrongs,
  slanted,
  specialJoint,
  weighted,
  whatOf,
} from './freeBodyTasks.ts'
import { type PLoad, type Pt, axisDir, loadAction, unit } from './planar.ts'
import { FIGURE_WIDTH, type PlanarFigure, type PlanarLoad, type PlanarReaction, type PlanarSupport, figureScale } from './planarFigure.ts'

// Tätigkeit „Freischneiden“, Stufe 5 (M11 Schritt 2c-2a, docs/PLAN-M11.md): drei Teile in einer Kette, verbunden in zwei
// Gelenken G (links) und H (rechts): Gelenkträger mit zwei Gelenken, eingespannter Mast mit zwei angehängten Balken,
// Dreigelenkrahmen mit angehängtem Balken. Manchmal reicht eine Streckenlast über ein Gelenk; dann bekommt jeder Teil sein
// Stück (typischer Fehler: die ganze Streckenlast vorher durch eine Ersatzkraft ersetzt, die nur an einem Teil sitzt). Vier
// Schritte: das ganze Tragwerk (beide Gelenke zu), dann Teil für Teil von links nach rechts, jeder im Gelenk gegengleich zum
// Teil davor. Statisch bestimmt: neun Unbekannte für neun Gleichungen, keine beinahe bewegliche Lage, ein Seil zieht, eine
// glatte Fläche drückt (solveChain rechnet nach). Gelenkkräfte $F_{Gx}$, $F_{Gy}$ und $F_{Hx}$, $F_{Hy}$ (docs/MECHANIK.md);
// je Gelenk zeigen sie an einem Teil in positive Achsrichtung, am anderen gegengleich (welcher Teil, sagt der Zufall).

export const THREE_LEVEL = 5

type Seg = readonly [Pt, Pt]

// Lager mit dem Teil, an dem es sitzt (0 links, 1 Mitte, 2 rechts)
type TJoint = { readonly joint: Joint; readonly part: number }

// Gestalt ohne Lasten: Stäbe je Teil, Gelenk i verbindet Teil i mit Teil i + 1
type Geo5 = {
  readonly plan: string
  readonly parts: readonly (readonly Seg[])[]
  readonly hinges: readonly Pt[]
  readonly joints: readonly TJoint[]
  readonly tag: string
}

// Last mit ihrem Teil; part −1: Streckenlast über dem Gelenk span
type Placed5 = { readonly load: PLoad; readonly part: number; readonly code: string; readonly span?: number }

export type ThreeScene = {
  readonly plan: string
  readonly parts: readonly (readonly Seg[])[]
  readonly hinges: readonly Pt[]
  readonly hingeNames: readonly string[]
  // Lager mit Namen (A, B, C, D von links nach rechts), nach Namen sortiert; jointPart sagt den Teil
  readonly joints: readonly Joint[]
  readonly jointPart: readonly number[]
  readonly loads: readonly PLoad[]
  // Teil der Last; −1: die Streckenlast über dem Gelenk span
  readonly loadPart: readonly number[]
  readonly span: number | null
  // Lager mit eigenem Baustein (nicht Fest- oder einfaches Loslager)
  readonly specials: readonly Joint[]
  readonly blocks: readonly PartsBlock[]
  // je Gelenk der Teil, an dem die Gelenkkräfte in positive Achsrichtung zeigen; am anderen gegengleich
  readonly positive: readonly number[]
  // Verschiebung von Teil zu Teil im Bild der getrennten Teile (m) und Breite seines Maßstabs (px)
  readonly gap: number
  readonly width: number
  readonly form: string
}

const T = String.raw
const deg = (x: number, y: number) => ((((Math.atan2(y, x) * 180) / Math.PI) % 360) + 360) % 360
const isPlain = (j: Joint) => j.kind === 'fest' || (j.kind === 'los' && j.tilt === 0)
const sameAt = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9
const dist = (p: Pt, q: Pt) => Math.hypot(p.x - q.x, p.y - q.y)
const isH = ([a, b]: Seg) => Math.abs(a.y - b.y) < 1e-9
const isV = ([a, b]: Seg) => Math.abs(a.x - b.x) < 1e-9
const HINGE_NAMES = ['G', 'H'] as const

// ---------------------------------------------------------------- Gestalten

const fixLeft = (x: number, y: number) => jointOf('einspannung', P(x, y), axisDir(0), 0, false, { wall: 'left' })
const plainAt = (kind: 'fest' | 'los', x: number, y: number, inner: boolean) => jointOf(kind, P(x, y), axisDir(90), inner ? 180 : 0, inner)

// Gelenkträger mit zwei Gelenken auf einer Linie: fünf Lagergrößen, verteilt nach einem von fünf Mustern
// (Teil links | Mitte | rechts): Fest- und Loslager | – | Loslager und besonderes Lager; Einspannung | Loslager | besonderes;
// Festlager | zwei Loslager | besonderes; Fest- und Loslager | Loslager | besonderes; Einspannung | – | Loslager und besonderes
function geoGerber(rng: Rng, far: CaseKind): Geo5 {
  const kind = rng.pick(['p1', 'p2', 'p3', 'p4', 'p5'] as const)
  const festLeft = rng.chance(0.65)
  const joints: TJoint[] = []
  let g: number
  let h: number
  let L: number
  if (kind === 'p1' || kind === 'p4') {
    const b = rng.pick([2, 2.5])
    g = b + rng.pick([1, 1.5])
    joints.push({ joint: plainAt(festLeft ? 'fest' : 'los', 0, 0, false), part: 0 }, { joint: plainAt(festLeft ? 'los' : 'fest', b, 0, true), part: 0 })
    if (kind === 'p1') {
      h = g + rng.pick([2.5, 3])
      const c = h + rng.pick([1, 1.5])
      L = c + rng.pick([2, 2.5])
      joints.push({ joint: plainAt('los', c, 0, true), part: 2 })
    } else {
      const m = g + rng.pick([1.5, 2])
      h = m + rng.pick([1, 1.5])
      L = h + rng.pick([2, 2.5])
      joints.push({ joint: plainAt('los', m, 0, true), part: 1 })
    }
  } else if (kind === 'p2') {
    g = rng.pick([2.5, 3])
    const m = g + rng.pick([1.5, 2])
    h = m + rng.pick([1, 1.5])
    L = h + rng.pick([2, 2.5, 3])
    joints.push({ joint: fixLeft(0, 0), part: 0 }, { joint: plainAt('los', m, 0, true), part: 1 })
  } else if (kind === 'p3') {
    g = rng.pick([2.5, 3])
    const m1 = g + rng.pick([1, 1.5])
    const m2 = m1 + rng.pick([2, 2.5])
    h = m2 + rng.pick([1, 1.5])
    L = h + rng.pick([2, 2.5])
    joints.push({ joint: plainAt('fest', 0, 0, false), part: 0 }, { joint: plainAt('los', m1, 0, true), part: 1 }, { joint: plainAt('los', m2, 0, true), part: 1 })
  } else {
    g = rng.pick([2, 2.5, 3])
    h = g + rng.pick([2.5, 3])
    const c = h + rng.pick([1, 1.5])
    L = c + rng.pick([2, 2.5])
    joints.push({ joint: fixLeft(0, 0), part: 0 }, { joint: plainAt('los', c, 0, true), part: 2 })
  }
  const s = specialJoint(rng, far, P(L, 0), 180, false, 1)
  joints.push({ joint: s.joint, part: 2 })
  return {
    plan: 'gerber',
    parts: [[[P(0, 0), P(g, 0)]], [[P(g, 0), P(h, 0)]], [[P(h, 0), P(L, 0)]]],
    hinges: [P(g, 0), P(h, 0)],
    joints,
    tag: `${kind}${festLeft ? 'fl' : 'lf'}g${g}h${h}L${L}${s.tag}${joints.map((j) => j.joint.at.x).join('-')}`,
  }
}

// Eingespannter Mast, oben im Gelenk G ein Balken, im Gelenk H ein zweiter bis zum besonderen Lager; der mittlere Balken
// liegt auf einem Loslager, oder er hängt nur in den Gelenken und der rechte hat zwei Lager
function geoMast3(rng: Rng, far: CaseKind): Geo5 {
  const hm = rng.pick([3, 3.5])
  const mast: Seg[] = [[P(0, 0), P(0, hm)]]
  const a = jointOf('einspannung', P(0, 0), axisDir(90), 90, false, { wall: 'down' })
  const middle = rng.chance(0.55)
  let h: number
  let L: number
  const joints: TJoint[] = [{ joint: a, part: 0 }]
  if (middle) {
    const m = rng.pick([2, 2.5])
    h = m + rng.pick([1, 1.5])
    L = h + rng.pick([2, 2.5])
    joints.push({ joint: plainAt('los', m, hm, true), part: 1 })
  } else {
    h = rng.pick([2.5, 3])
    const c = h + rng.pick([1, 1.5])
    L = c + rng.pick([2, 2.5])
    joints.push({ joint: plainAt('los', c, hm, true), part: 2 })
  }
  const s = specialJoint(rng, far, P(L, hm), 180, false, 1)
  joints.push({ joint: s.joint, part: 2 })
  return {
    plan: 'mast',
    parts: [mast, [[P(0, hm), P(h, hm)]], [[P(h, hm), P(L, hm)]]],
    hinges: [P(0, hm), P(h, hm)],
    joints,
    tag: `${hm}h${h}L${L}${middle ? 'm' : 'r'}${s.tag}${joints.map((j) => j.joint.at.x).join('-')}`,
  }
}

// Dreigelenkrahmen aus zwei Winkeln auf Festlagern, oben im Gelenk G verbunden; an der Ecke des rechten Winkels hängt im
// Gelenk H ein Balken bis zum besonderen Lager
function geoRahmen3(rng: Rng, far: CaseKind): Geo5 {
  const hh = rng.pick([2.5, 3])
  const c = rng.pick([1.5, 2, 2.5])
  const w = c + rng.pick([2, 2.5])
  const L = w + rng.pick([2, 2.5, 3])
  const left: Seg[] = [
    [P(0, 0), P(0, hh)],
    [P(0, hh), P(c, hh)],
  ]
  const mid: Seg[] = [
    [P(c, hh), P(w, hh)],
    [P(w, hh), P(w, 0)],
  ]
  const a = jointOf('fest', P(0, 0), axisDir(90), 90, false)
  const b = jointOf('fest', P(w, 0), axisDir(90), 90, false)
  const s = specialJoint(rng, far, P(L, hh), 180, false, 1)
  return {
    plan: 'rahmen',
    parts: [left, mid, [[P(w, hh), P(L, hh)]]],
    hinges: [P(c, hh), P(w, hh)],
    joints: [
      { joint: a, part: 0 },
      { joint: b, part: 1 },
      { joint: s.joint, part: 2 },
    ],
    tag: `${hh}c${c}w${w}L${L}${s.tag}`,
  }
}

type Plan5 = { readonly weight: number; readonly make: (rng: Rng) => Geo5 }

const PLANS5: readonly Plan5[] = [
  { weight: 4, make: (rng) => geoGerber(rng, rng.pick(['los', 'los', 'pendel', 'losschraeg', 'seil', 'feder', 'auflage', 'schraeg'] as const)) },
  { weight: 2, make: (rng) => geoMast3(rng, rng.pick(['los', 'los', 'pendel', 'losschraeg', 'seil', 'auflage'] as const)) },
  { weight: 2, make: (rng) => geoRahmen3(rng, rng.pick(['los', 'los', 'pendel', 'losschraeg', 'seil', 'feder'] as const)) },
]

// ---------------------------------------------------------------- Lasten

const pointsOf = (pl: Placed5): Pt[] =>
  pl.load.kind === 'line' ? [P(pl.load.x1, pl.load.y), P((pl.load.x1 + pl.load.x2) / 2, pl.load.y), P(pl.load.x2, pl.load.y)] : pl.load.kind === 'rope' ? [] : [pl.load.at]

// Ecken eines Teils: Punkte, an denen zwei seiner Stäbe zusammenstoßen
const cornersOf = (segs: readonly Seg[]) => segs.flatMap(([a, b]) => [a, b]).filter((p, i, all) => all.findIndex((q) => sameAt(p, q)) !== i)

// waagrechter Stab eines Teils, der im Punkt p endet
const hSegAt = (segs: readonly Seg[], p: Pt) => segs.find((s) => isH(s) && (sameAt(s[0], p) || sameAt(s[1], p)))

// Streckenlast über einem Gelenk: Dort stoßen zwei waagrechte Stäbe zusammen; links a, rechts b Meter (a ≠ b, damit die
// Ersatzkraft nicht genau im Gelenk sitzt), nicht über einem Lager, 1 m weg vom anderen Gelenk und 0,5 m von Ecken. Gewählt
// wird unter allen Lagen, die passen
function placeSpan(rng: Rng, geo: Geo5): Placed5 | null {
  const options: { i: number; a: number; b: number }[] = []
  geo.hinges.forEach((h, i) => {
    const left = hSegAt(geo.parts[i], h)
    const right = hSegAt(geo.parts[i + 1], h)
    if (!left || !right) return
    const corners = [...cornersOf(geo.parts[i]), ...cornersOf(geo.parts[i + 1])].filter((c) => !sameAt(c, h) && Math.abs(c.y - h.y) < 1e-9)
    for (const a of [1, 1.5, 2, 2.5])
      for (const b of [1, 1.5, 2, 2.5]) {
        if (a === b) continue
        const x1 = h.x - a
        const x2 = h.x + b
        const fits =
          x1 >= Math.min(left[0].x, left[1].x) - 1e-9 &&
          x2 <= Math.max(right[0].x, right[1].x) + 1e-9 &&
          geo.joints.every((j) => Math.abs(j.joint.at.y - h.y) > 1e-9 || j.joint.at.x <= x1 - 0.25 || j.joint.at.x >= x2 + 0.25) &&
          geo.hinges.every((o, k) => k === i || Math.abs(o.y - h.y) > 1e-9 || o.x <= x1 - 1 || o.x >= x2 + 1) &&
          corners.every((c) => c.x <= x1 - 0.5 || c.x >= x2 + 0.5)
        if (fits) options.push({ i, a, b })
      }
  })
  if (options.length === 0) return null
  const { i, a, b } = rng.pick(options)
  const h = geo.hinges[i]
  return { load: { kind: 'line', name: 'q_0', x1: h.x - a, x2: h.x + b, y: h.y, q0: rng.pick([1, 2]), shape: 'rect' }, part: -1, code: `span${i}:${a}+${b}`, span: i }
}

// Eine Last auf einem Teil: Stellen weg von Lagern (1 m, Festlager 1,25 m, Einspannung 1,5 m), von den Gelenken (1 m), von
// Ecken (0,5 m) und von anderen Lasten (1 m, schräge Kräfte 1,5 m), nie unter einer Streckenlast; eine Streckenlast liegt
// ganz auf einem waagrechten Stab, nicht über einem Lager und 1 m weg von den Gelenken
function placeLoad5(rng: Rng, geo: Geo5, part: number, placed: readonly Placed5[]): Placed5 | null {
  const segs = geo.parts[part]
  const seg = rng.pick(segs)
  const corners = cornersOf(segs)
  const own = geo.joints.filter((j) => j.part === part).map((j) => j.joint)
  const near = (j: Joint) => (j.kind === 'einspannung' ? 1.5 : j.kind === 'fest' ? 1.25 : 1)
  const slants = placed.flatMap((pl) => (pl.load.kind === 'force' && pl.load.dir.given !== null ? [pl.load.at] : []))
  const lines = placed.flatMap((pl) => (pl.load.kind === 'line' ? [pl.load] : []))
  const free = (p: Pt, slant: boolean) =>
    geo.hinges.every((h) => dist(h, p) >= 1 - 1e-9) &&
    own.every((j) => dist(j.at, p) >= (slant ? Math.max(1.5, near(j)) : near(j)) - 1e-9) &&
    corners.every((c) => dist(c, p) >= 0.5 - 1e-9) &&
    placed.every((pl) => pointsOf(pl).every((q) => dist(q, p) >= (slant ? 1.5 : 1) - 1e-9)) &&
    slants.every((q) => dist(q, p) >= 1.5 - 1e-9) &&
    lines.every((l) => Math.abs(l.y - p.y) > 1e-9 || p.x <= l.x1 - 0.5 || p.x >= l.x2 + 0.5)
  const [a, b] = seg
  const len = dist(a, b)
  if (isH(seg)) {
    const y = a.y
    const x1 = Math.min(a.x, b.x)
    const x2 = Math.max(a.x, b.x)
    const kind = rng.pick(len >= 3.5 ? (['F', 'F', 'F', 'Fs', 'Fs', 'M', 'q'] as const) : (['F', 'F', 'F', 'M', 'q'] as const))
    if (kind === 'q') {
      if (lines.length > 0) return null
      const l = rng.pick([1.5, 2])
      const blockers = own.filter((j) => Math.abs(j.at.y - y) < 1e-9).map((j) => j.at.x)
      const hinges = geo.hinges.filter((h) => Math.abs(h.y - y) < 1e-9).map((h) => h.x)
      const others = placed.flatMap(pointsOf).filter((p) => Math.abs(p.y - y) < 1e-9).map((p) => p.x)
      const starts: number[] = []
      for (let s = x1; s + l <= x2 + 1e-9; s += 0.5)
        if (
          blockers.every((x) => x <= s - 0.25 || x >= s + l + 0.25) &&
          hinges.every((x) => x <= s - 1 || x >= s + l + 1) &&
          others.every((x) => x <= s - 0.5 || x >= s + l + 0.5) &&
          corners.every((c) => Math.abs(c.y - y) > 1e-9 || c.x <= s - 0.5 || c.x >= s + l + 0.5) &&
          slants.every((q) => q.x <= s - 1.5 || q.x >= s + l + 1.5)
        )
          starts.push(s)
      if (starts.length === 0) return null
      const s = rng.pick(starts)
      const shape = rng.pick(['rect', 'rect', 'rise', 'fall'] as const)
      return { load: { kind: 'line', name: 'q_0', x1: s, x2: s + l, y, q0: rng.pick([1, 2]), shape }, part, code: `q${shape}${l}@${s - x1}` }
    }
    const xs: number[] = []
    for (let x = x1; x <= x2 + 1e-9; x += 0.5) if (free(P(x, y), kind === 'Fs')) xs.push(Math.round(x * 10) / 10)
    if (xs.length === 0) return null
    const x = rng.pick(xs)
    const at = P(x, y)
    const where = `@${x - x1}`
    if (kind === 'M') {
      const ccw = rng.chance(0.5)
      return { load: { kind: 'moment', name: 'M_0', at, m: ccw ? 2 : -2 }, part, code: `${ccw ? 'M+' : 'M-'}${where}` }
    }
    if (kind === 'Fs') {
      const s = slanted(rng, rng.chance(0.5) ? 1 : -1, -1)
      return { load: { kind: 'force', name: 'F', at, magnitude: rng.pick([2, 3, 4]), dir: s.dir }, part, code: `Fs${s.tag}${where}` }
    }
    return { load: { kind: 'force', name: 'F', at, magnitude: rng.pick([2, 3, 4]), dir: axisDir(270) }, part, code: `F${where}` }
  }
  if (isV(seg)) {
    const y1 = Math.min(a.y, b.y)
    const y2 = Math.max(a.y, b.y)
    const ys: number[] = []
    for (let y = y1; y <= y2 + 1e-9; y += 0.5) if (free(P(a.x, y), false)) ys.push(Math.round(y * 10) / 10)
    if (ys.length === 0) return null
    const y = rng.pick(ys)
    const at = P(a.x, y)
    if (rng.chance(0.3)) {
      const ccw = rng.chance(0.5)
      return { load: { kind: 'moment', name: 'M_0', at, m: ccw ? 2 : -2 }, part, code: `v${ccw ? 'M+' : 'M-'}@${y - y1}` }
    }
    const right = rng.chance(0.5)
    return { load: { kind: 'force', name: 'F', at, magnitude: rng.pick([1, 2, 3]), dir: axisDir(right ? 0 : 180) }, part, code: `${right ? 'Hr' : 'Hl'}@${y - y1}` }
  }
  return null
}

// Lasten: manchmal zuerst eine Streckenlast über einem Gelenk (sie zählt für beide Teile), dann je übriger Teil eine Last,
// manchmal eine mehr; zusammen höchstens vier
function buildLoads5(rng: Rng, geo: Geo5): Placed5[] | null {
  const placed: Placed5[] = []
  const covered = new Set<number>()
  if (rng.chance(0.55)) {
    const s = placeSpan(rng, geo)
    if (s && s.span !== undefined) {
      placed.push(s)
      covered.add(s.span)
      covered.add(s.span + 1)
    }
  }
  const order = rng.shuffle([0, 1, 2]).filter((k) => !covered.has(k))
  if (rng.chance(placed.length > 0 ? 0.4 : 0.25)) order.push(rng.pick([0, 1, 2]))
  for (const part of order) {
    let one: Placed5 | null = null
    for (let i = 0; i < 6 && !one; i++) one = placeLoad5(rng, geo, part, placed)
    if (!one) return null
    placed.push(one)
  }
  return placed
}

// Stück einer Streckenlast links bzw. rechts vom Punkt x (gleiche Höhe q_0, sie ist rechteckig)
export function spanPiece(l: PLoad, x: number, side: 'left' | 'right'): PLoad {
  if (l.kind !== 'line') throw new Error('keine Streckenlast')
  return side === 'left' ? { ...l, x2: x } : { ...l, x1: x }
}

// Lasten je Teil für die Rechnung: die Streckenlast über dem Gelenk in ihre beiden Stücke geteilt
function loadsForSolve(hinges: readonly Pt[], placed: readonly { readonly load: PLoad; readonly part: number; readonly span?: number }[]): { load: PLoad; part: number }[] {
  return placed.flatMap((p) => {
    if (p.part >= 0 || p.span === undefined) return [{ load: p.load, part: p.part }]
    const x = hinges[p.span].x
    return [
      { load: spanPiece(p.load, x, 'left'), part: p.span },
      { load: spanPiece(p.load, x, 'right'), part: p.span + 1 },
    ]
  })
}

// ---------------------------------------------------------------- Gleichgewicht aller Teile

// Unbekannte mit ihrer Spalte in den 3n Gleichungen (je Teil ΣF_x, ΣF_y, ΣM um den Ursprung); die Kräfte im Gelenk i wirken
// für die Rechnung positiv auf Teil i und gegengleich auf Teil i + 1
export type ChainUnknown = { readonly name: string; readonly col: readonly number[]; readonly oneSided: boolean }

export function chainUnknowns(n: number, joints: readonly TJoint[], hinges: readonly Pt[], names: readonly string[] = HINGE_NAMES): ChainUnknown[] {
  const out: ChainUnknown[] = []
  const col = (part: number, fx: number, fy: number, m: number) => {
    const c = new Array<number>(3 * n).fill(0)
    c[3 * part] = fx
    c[3 * part + 1] = fy
    c[3 * part + 2] = m
    return c
  }
  for (const { joint, part } of joints) {
    const s = physSupport(joint)
    if (!s) continue
    const { x, y } = s.at
    if (s.kind === 'fest' || s.kind === 'einspannung') {
      out.push({ name: `F_{${joint.name}x}`, col: col(part, 1, 0, -y), oneSided: false })
      out.push({ name: `F_{${joint.name}y}`, col: col(part, 0, 1, x), oneSided: false })
      if (s.kind === 'einspannung') out.push({ name: `M_${joint.name}`, col: col(part, 0, 0, 1), oneSided: false })
    } else {
      const d = unit(s.dir.theta)
      out.push({ name: correctArrows(joint)[0].label, col: col(part, d.x, d.y, x * d.y - y * d.x), oneSided: !twoSided(joint.kind) })
    }
  }
  hinges.forEach((h, i) => {
    const gx = col(i, 1, 0, -h.y)
    const gy = col(i, 0, 1, h.x)
    gx[3 * (i + 1)] = -1
    gx[3 * (i + 1) + 2] = h.y
    gy[3 * (i + 1) + 1] = -1
    gy[3 * (i + 1) + 2] = -h.x
    out.push({ name: `F_{${names[i]}x}`, col: gx, oneSided: false }, { name: `F_{${names[i]}y}`, col: gy, oneSided: false })
  })
  return out
}

export type ChainSolution = { readonly unknowns: readonly ChainUnknown[]; readonly values: readonly number[]; readonly cond: number }

// 3n Gleichungen mit dem Gauß-Verfahren; cond: Betrag der Determinante, nachdem die Momentenzeilen durch eine typische Länge
// geteilt und alle Spalten auf die Länge 1 gebracht sind (0: beweglich)
export function solveChain(n: number, joints: readonly TJoint[], hinges: readonly Pt[], loads: readonly { readonly load: PLoad; readonly part: number }[]): ChainSolution | null {
  const unknowns = chainUnknowns(n, joints, hinges)
  const N = 3 * n
  if (unknowns.length !== N) return null
  const pts = [...joints.map((j) => j.joint.at), ...hinges]
  const size = Math.max(1, ...pts.map((p) => Math.hypot(p.x, p.y)))
  const rhs = new Array<number>(N).fill(0)
  for (const { load, part } of loads) {
    const a = loadAction(load)
    rhs[3 * part] -= a.fx
    rhs[3 * part + 1] -= a.fy
    rhs[3 * part + 2] -= a.at.x * a.fy - a.at.y * a.fx + a.m
  }
  const A = Array.from({ length: N }, (_, r) => [...unknowns.map((u) => u.col[r]), rhs[r]])
  for (let r = 2; r < N; r += 3) A[r] = A[r].map((v) => v / size)
  const norms = unknowns.map((_, c) => Math.hypot(...A.map((row) => row[c])))
  const M = A.map((row) => row.map((v, c) => (c < N ? v / norms[c] : v)))
  let det = 1
  for (let c = 0; c < N; c++) {
    let p = c
    for (let r = c + 1; r < N; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    if (Math.abs(M[p][c]) < 1e-12) return null
    if (p !== c) {
      ;[M[c], M[p]] = [M[p], M[c]]
      det = -det
    }
    det *= M[c][c]
    for (let r = 0; r < N; r++) {
      if (r === c) continue
      const k = M[r][c] / M[c][c]
      for (let j = c; j <= N; j++) M[r][j] -= k * M[c][j]
    }
  }
  const values = unknowns.map((_, i) => M[i][N] / M[i][i] / norms[i])
  return { unknowns, values, cond: Math.abs(det) }
}

// Mindestwert von cond: darunter wäre das Tragwerk beinahe beweglich. Gemessen an 4000 erzeugten Szenen (26.11.2026) liegen
// Gelenkträger mit drei Teilen auf senkrechten Lagern bauartbedingt niedrig (ab 0,0006), die übrigen Gestalten ab 0,003;
// beinahe bewegliche Lagen kamen nicht vor, wirklich bewegliche gibt solveChain als null zurück
export const THREE_COND_MIN = 0.0003

function validChain(n: number, joints: readonly TJoint[], hinges: readonly Pt[], loads: readonly { readonly load: PLoad; readonly part: number }[]): boolean {
  const sol = solveChain(n, joints, hinges, loads)
  if (!sol || sol.cond < THREE_COND_MIN) return false
  return sol.unknowns.every((u, i) => !u.oneSided || sol.values[i] > 0.2)
}

// ---------------------------------------------------------------- Spiegeln und Szene

function mirror5(geo: Geo5, placed: readonly Placed5[]): { geo: Geo5; placed: Placed5[] } {
  const X = Math.max(...geo.parts.flat().flatMap(([a, b]) => [a.x, b.x]))
  const n = geo.parts.length
  const m = (p: Pt) => P(X - p.x, p.y)
  const mj = (j: Joint): Joint => ({
    ...j,
    at: m(j.at),
    dir: mirrorDir(j.dir),
    into: mirrorTheta(j.into),
    ...(j.anchor ? { anchor: m(j.anchor) } : {}),
    ...(j.wall ? { wall: j.wall === 'left' ? 'right' : j.wall === 'right' ? 'left' : 'down' } : {}),
  })
  const ml = (l: PLoad): PLoad => {
    if (l.kind === 'force') return { ...l, at: m(l.at), dir: mirrorDir(l.dir) }
    if (l.kind === 'moment') return { ...l, at: m(l.at), m: -l.m }
    if (l.kind === 'line') return { ...l, x1: X - l.x2, x2: X - l.x1, shape: l.shape === 'rise' ? 'fall' : l.shape === 'fall' ? 'rise' : 'rect' }
    return { ...l, at: m(l.at), dir: mirrorDir(l.dir), pulley: m(l.pulley) }
  }
  return {
    geo: {
      ...geo,
      parts: [...geo.parts].reverse().map((segs) => segs.map(([a, b]) => [m(a), m(b)] as const)),
      hinges: [...geo.hinges].reverse().map(m),
      joints: geo.joints.map((j) => ({ joint: mj(j.joint), part: n - 1 - j.part })),
    },
    placed: placed.map((p) => ({ ...p, load: ml(p.load), part: p.part < 0 ? -1 : n - 1 - p.part, ...(p.span !== undefined ? { span: n - 2 - p.span } : {}) })),
  }
}

// Punkte für den Ausschnitt (Stäbe, andere Enden von Stützen, Seilen und Federn)
export function extentOf(parts: readonly (readonly Seg[])[], joints: readonly Joint[]): Pt[] {
  return [...parts.flat().flatMap(([a, b]) => [a, b]), ...joints.flatMap((j) => (j.anchor ? [j.anchor] : []))]
}

// Lücke zwischen den getrennten Teilen: Der Maßstab bleibt der des Tragwerks allein, das Bild wird um die Lücken breiter
// (je mindestens GAP_PX Bildpunkte); width ist die Breite, mit der PlanarFigure.tsx den Maßstab rechnet
export function gapAndWidth(points: readonly Pt[], gaps: number): { gap: number; width: number } {
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const s = figureScale(Math.max(1, Math.max(...xs) - Math.min(...xs)), Math.max(...ys) - Math.min(...ys))
  const gap = Math.ceil(GAP_PX / s / 0.25 - 1e-9) * 0.25
  return { gap, width: FIGURE_WIDTH + gaps * s * gap }
}

export function makeThreeScene(rng: Rng): ThreeScene | null {
  const geo0 = weighted(rng, PLANS5).make(rng)
  for (let tries = 0; tries < 25; tries++) {
    const placed0 = buildLoads5(rng, geo0)
    if (!placed0) continue
    const flip = rng.chance(0.5)
    const { geo, placed } = flip ? mirror5(geo0, placed0) : { geo: geo0, placed: placed0 }
    // Namen von links nach rechts (bei gleichem x von unten nach oben)
    const order = geo.joints.map((j, i) => ({ j, i })).sort((p, q) => p.j.joint.at.x - q.j.joint.at.x || p.j.joint.at.y - q.j.joint.at.y)
    const named = geo.joints.map((j, i) => ({ joint: { ...j.joint, name: 'ABCD'[order.findIndex((o) => o.i === i)] }, part: j.part }))
    const loads = nameLoads(placed.map((p) => p.load))
    const forSolve = loadsForSolve(
      geo.hinges,
      loads.map((load, i) => ({ load, part: placed[i].part, ...(placed[i].span !== undefined ? { span: placed[i].span } : {}) })),
    )
    if (!validChain(geo.parts.length, named, geo.hinges, forSolve)) continue
    const sorted = [...named].sort((p, q) => p.joint.name.localeCompare(q.joint.name))
    const specials = sorted.map((j) => j.joint).filter((j) => !isPlain(j))
    const own = new Set(specials.map((j) => BLOCK_OF[caseOf(j)]))
    const blocks: PartsBlock[] = [...FREI_BLOCK_IDS.filter((b) => own.has(b)), PARTS_BLOCK]
    const positive = geo.hinges.map((_, i) => (rng.chance(0.5) ? i : i + 1))
    const spanAt = placed.find((p) => p.span !== undefined)?.span ?? null
    const { gap, width } = gapAndWidth(extentOf(geo.parts, sorted.map((j) => j.joint)), geo.hinges.length)
    // Lage der Lasten vor dem Spiegeln (dazu „s“ bzw. „n“)
    const form = `tm-frei|5|${blocks.join('+')}|${geo.plan}|${geo.tag}|${flip ? 's' : 'n'}|${placed0.map((p) => `${p.part}${p.code}`).sort().join(',')}|${positive.join('')}`
    return {
      plan: geo.plan,
      parts: geo.parts,
      hinges: geo.hinges,
      hingeNames: geo.hinges.map((_, i) => HINGE_NAMES[i]),
      joints: sorted.map((j) => j.joint),
      jointPart: sorted.map((j) => j.part),
      loads,
      loadPart: placed.map((p) => p.part),
      span: spanAt,
      specials,
      blocks,
      positive,
      gap,
      width,
      form,
    }
  }
  return null
}

// ---------------------------------------------------------------- Bilder

const shift = (p: Pt, d: number): Pt => (d === 0 ? p : P(p.x + d, p.y))
const shiftJoint = (j: Joint, d: number): Joint => (d === 0 ? j : { ...j, at: shift(j.at, d), ...(j.anchor ? { anchor: shift(j.anchor, d) } : {}) })
function shiftLoad(l: PLoad, d: number): PLoad {
  if (d === 0) return l
  if (l.kind === 'line') return { ...l, x1: l.x1 + d, x2: l.x2 + d }
  if (l.kind === 'rope') return { ...l, at: shift(l.at, d), pulley: shift(l.pulley, d) }
  return { ...l, at: shift(l.at, d) }
}
const supportsOf = (js: readonly Joint[]) => js.map(figSupport).filter((s): s is PlanarSupport => s !== null)
const segsOf = (segs: readonly Seg[], d = 0) => segs.map(([a, b]) => ({ a: shift(a, d), b: shift(b, d) }))

// Ein Lager anders freigeschnitten (falsches Bild)
type JointChange = { readonly joint: Joint; readonly variant: Variant }
const arrowsOf = (j: Joint, change?: JointChange): readonly FArrow[] => (change && change.joint === j ? change.variant.arrows : correctArrows(j))

// Wie die Gelenkkräfte an einem Teil stehen: richtig (Richtung aus positive), gleich gerichtet wie am Nachbarteil (ganz oder
// nur x bzw. y), mit Moment, fehlen
export type HingeMode = 'richtig' | 'gleich' | 'gleich-x' | 'gleich-y' | 'moment' | 'fehlt'

const hingeLabel = (scene: ThreeScene, i: number, axis: 'x' | 'y') => `F_{${scene.hingeNames[i]}${axis}}`

// Vorzeichen der Gelenkkräfte im Gelenk i am Teil k (+1 in Achsrichtung)
const signAt = (scene: ThreeScene, i: number, k: number): 1 | -1 => (scene.positive[i] === k ? 1 : -1)

function hingeArrows(scene: ThreeScene, i: number, k: number, mode: HingeMode, at: Pt): FArrow[] {
  if (mode === 'fehlt') return []
  const s = signAt(scene, i, k)
  const sx = mode === 'gleich' || mode === 'gleich-x' ? -s : s
  const sy = mode === 'gleich' || mode === 'gleich-y' ? -s : s
  const out: FArrow[] = [
    { kind: 'force', at, theta: sx > 0 ? 0 : 180, style: 'pull', label: hingeLabel(scene, i, 'x'), given: null },
    { kind: 'force', at, theta: sy > 0 ? 90 : 270, style: 'pull', label: hingeLabel(scene, i, 'y'), given: null },
  ]
  if (mode === 'moment') out.push({ kind: 'moment', at, label: `M_${scene.hingeNames[i]}` })
  return out
}

function hingeReactions(arrows: readonly FArrow[], cw: boolean): PlanarReaction[] {
  return arrows.map((a) =>
    a.kind === 'moment'
      ? { at: a.at, kind: 'm', theta: 0, label: a.label, angle: null, ...(cw ? { cw: true } : {}) }
      : { at: a.at, kind: 'pull', theta: a.theta, label: a.label, angle: null, ...(a.theta % 180 === 0 ? { beside: true } : {}) },
  )
}

// Gelenke am Teil k
const hingesOf = (scene: ThreeScene, k: number) => scene.hinges.flatMap((_, i) => (i === k - 1 || i === k ? [i] : []))

// Aufgabe: Tragwerk mit Lagern, Lasten und den Gelenken
export function threeSceneFigure(scene: ThreeScene): PlanarFigure {
  return {
    kind: 'planar',
    members: segsOf(scene.parts.flat()),
    supports: supportsOf(scene.joints),
    loads: scene.loads.map((l) => figLoad(l, false)),
    points: [...scene.joints.map((j) => ({ at: j.at, name: j.name })), ...scene.hinges.map((h, i) => ({ at: h, name: scene.hingeNames[i] }))],
    dimsX: [],
    dimsY: [],
    hinges: scene.hinges,
  }
}

type WholeOpts = { readonly change?: JointChange; readonly drop?: number; readonly keepAll?: boolean; readonly inner?: boolean; readonly compact?: boolean }

// Freikörperbild des ganzen Tragwerks: Lager gelöst, die Gelenke bleiben zu (inner: typischer Fehler, Gelenkkräfte eingezeichnet)
export function wholeFigure3(scene: ThreeScene, opts: WholeOpts = {}): PlanarFigure {
  const kept = (j: Joint) => opts.keepAll === true || (opts.change?.joint === j && opts.change.variant.keep === true)
  const inner: PlanarReaction[] = opts.inner
    ? scene.hinges.flatMap((h, i) => [
        { at: h, kind: 'x' as const, theta: 0, label: hingeLabel(scene, i, 'x'), angle: null },
        { at: h, kind: 'y' as const, theta: 90, label: hingeLabel(scene, i, 'y'), angle: null },
      ])
    : []
  return {
    kind: 'planar',
    members: segsOf(scene.parts.flat()),
    supports: supportsOf(scene.joints.filter(kept)),
    loads: scene.loads.flatMap((l, i) => (i === opts.drop ? [] : [figLoad(l, true)])),
    points: [...scene.joints.map((j) => ({ at: j.at, name: j.name })), ...scene.hinges.map((h, i) => ({ at: h, name: scene.hingeNames[i] }))],
    dimsX: [],
    dimsY: [],
    hinges: scene.hinges,
    reactions: [...scene.joints.flatMap((j) => arrowsOf(j, opts.change).map(figReaction)), ...inner],
    ...(opts.compact ? { compact: true, large: true } : {}),
  }
}

// Wie die Streckenlast über dem Gelenk an einem Teil steht: richtig sein Stück, als Ersatzkraft (sitzt sie auf einem anderen
// Teil, fehlt sie hier ganz)
export type SpanMode = 'teil' | 'ersatz'

// Ersatzkraft der ganzen Streckenlast über dem Gelenk: Betrag q_0 l in der Mitte (Name F_q)
export function spanResultant(scene: ThreeScene): { at: Pt; part: number } | null {
  if (scene.span === null) return null
  const l = scene.loads[scene.loadPart.indexOf(-1)]
  if (l.kind !== 'line') return null
  const x = (l.x1 + l.x2) / 2
  return { at: P(x, l.y), part: x < scene.hinges[scene.span].x ? scene.span : scene.span + 1 }
}

// Lasten des Teils k im Bild (um d verschoben): eigene Lasten, dazu das Stück der Streckenlast über dem Gelenk bzw. der Fehler
export function partLoads(scene: ThreeScene, k: number, d: number, drop?: number, span: SpanMode = 'teil'): PlanarLoad[] {
  const out: PlanarLoad[] = []
  scene.loads.forEach((l, i) => {
    if (i === drop) return
    const part = scene.loadPart[i]
    if (part === k) out.push(figLoad(shiftLoad(l, d), true))
    else if (part === -1 && scene.span !== null && (k === scene.span || k === scene.span + 1)) {
      if (span === 'teil') out.push(figLoad(shiftLoad(spanPiece(l, scene.hinges[scene.span].x, k === scene.span ? 'left' : 'right'), d), true))
      else {
        const r = spanResultant(scene)
        if (r && r.part === k) out.push({ kind: 'force', at: shift(r.at, d), theta: 270, label: 'F_q', angle: null })
      }
    }
  })
  return out
}

type PartOpts = {
  readonly change?: JointChange
  readonly drop?: number
  readonly keepAll?: boolean
  readonly hinge?: { readonly index: number; readonly mode: HingeMode }
  readonly span?: SpanMode
  readonly compact?: boolean
}

const modeAt = (opts: PartOpts, i: number): HingeMode => (opts.hinge && opts.hinge.index === i ? opts.hinge.mode : 'richtig')

// Freikörperbild eines Teils allein
export function partFigure(scene: ThreeScene, k: number, opts: PartOpts = {}): PlanarFigure {
  const own = scene.joints.filter((_, i) => scene.jointPart[i] === k)
  const kept = (j: Joint) => opts.keepAll === true || (opts.change?.joint === j && opts.change.variant.keep === true)
  const reactions: PlanarReaction[] = own.flatMap((j) => arrowsOf(j, opts.change).map(figReaction))
  for (const i of hingesOf(scene, k)) {
    const mode = modeAt(opts, i)
    reactions.push(...hingeReactions(hingeArrows(scene, i, k, mode, scene.hinges[i]), signAt(scene, i, k) < 0))
  }
  return {
    kind: 'planar',
    members: segsOf(scene.parts[k]),
    supports: supportsOf(own.filter(kept)),
    loads: partLoads(scene, k, 0, opts.drop, opts.span),
    points: [...own.map((j) => ({ at: j.at, name: j.name })), ...hingesOf(scene, k).map((i) => ({ at: scene.hinges[i], name: scene.hingeNames[i] }))],
    dimsX: [],
    dimsY: [],
    reactions,
    ...(opts.compact ? { compact: true, large: true } : {}),
  }
}

// Freikörperbild der getrennten Teile (Ergebnis): Teil k um k · gap nach rechts verschoben, mit „Lager lösen“
export function separatedFigure(scene: ThreeScene, release: boolean): PlanarFigure {
  const d = (k: number) => k * scene.gap
  const moved = scene.joints.map((j, i) => shiftJoint(j, d(scene.jointPart[i])))
  const reactions: PlanarReaction[] = []
  scene.joints.forEach((j, i) => {
    const dx = d(scene.jointPart[i])
    for (const a of correctArrows(j)) reactions.push(figReaction({ ...a, at: shift(a.at, dx) }))
  })
  scene.parts.forEach((_, k) => {
    for (const i of hingesOf(scene, k)) reactions.push(...hingeReactions(hingeArrows(scene, i, k, 'richtig', shift(scene.hinges[i], d(k))), signAt(scene, i, k) < 0))
  })
  return {
    kind: 'planar',
    members: scene.parts.flatMap((segs, k) => segsOf(segs, d(k))),
    supports: [],
    loads: scene.parts.flatMap((_, k) => partLoads(scene, k, d(k))),
    points: [
      ...moved.map((j) => ({ at: j.at, name: j.name })),
      ...scene.parts.flatMap((_, k) => hingesOf(scene, k).map((i) => ({ at: shift(scene.hinges[i], d(k)), name: scene.hingeNames[i] }))),
    ],
    dimsX: [],
    dimsY: [],
    reactions,
    width: scene.width,
    ...(release ? { release: supportsOf(moved) } : {}),
  }
}

// Stück des Teils k am Gelenk i mit seinen Gelenkkräften (Bild über der Frage nach dem nächsten Teil)
export function pieceFigure(scene: ThreeScene, i: number, k: number): PlanarFigure {
  const h = scene.hinges[i]
  const seg = scene.parts[k].find(([a, b]) => sameAt(a, h) || sameAt(b, h))
  if (!seg) throw new Error('Gelenk nicht am Ende eines Stabs')
  const far = sameAt(seg[0], h) ? seg[1] : seg[0]
  const end = add(h, deg(far.x - h.x, far.y - h.y), Math.min(1.6, dist(far, h)))
  return {
    kind: 'planar',
    members: [{ a: h, b: end }],
    supports: [],
    loads: [],
    points: [{ at: h, name: scene.hingeNames[i] }],
    dimsX: [],
    dimsY: [],
    reactions: hingeReactions(hingeArrows(scene, i, k, 'richtig', h), signAt(scene, i, k) < 0),
  }
}

// ---------------------------------------------------------------- Texte

const PART_NOM = ['linke', 'mittlere', 'rechte'] as const
const PART_DAT = ['linken', 'mittleren', 'rechten'] as const
const PART_SHORT = ['links', 'Mitte', 'rechts'] as const

export const listText = (xs: readonly string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} und ${xs.at(-1)}` : (xs[0] ?? ''))

// Lasten eines Teils in Worten (mit dem Stück der Streckenlast über dem Gelenk)
function loadWords(scene: ThreeScene, k: number | null, drop?: number, span: SpanMode = 'teil'): string[] {
  const out: string[] = []
  scene.loads.forEach((l, i) => {
    if (i === drop) return
    const part = scene.loadPart[i]
    if (k === null || part === k) out.push(`$${l.name}$`)
    else if (part === -1 && scene.span !== null && (k === scene.span || k === scene.span + 1)) {
      if (span === 'teil') out.push(`$${l.name}$ auf seinem Stück`)
      else if (spanResultant(scene)?.part === k) out.push('$F_q$ (die ganze Streckenlast)')
    }
  })
  return out
}

function describeWhole(scene: ThreeScene, opts: WholeOpts): string {
  const at = scene.joints.map((j) => {
    const v = opts.change && opts.change.joint === j ? opts.change.variant : null
    return `in $${j.name}$ ${describe(v ? v.arrows : correctArrows(j), v?.keep ?? false)}`
  })
  const g = scene.hinges.map((h, i) =>
    opts.inner
      ? `in $${scene.hingeNames[i]}$ ${describe(
          [
            { kind: 'force', at: h, theta: 0, style: 'axis', label: hingeLabel(scene, i, 'x'), given: null },
            { kind: 'force', at: h, theta: 90, style: 'axis', label: hingeLabel(scene, i, 'y'), given: null },
          ],
          false,
        )}`
      : `in $${scene.hingeNames[i]}$ nichts`,
  )
  const loads = loadWords(scene, null, opts.drop)
  return `Ganzes Tragwerk: ${[...at, ...g].join('; ')}${opts.inner ? '' : ' (Gelenke geschlossen)'}; Lasten ${loads.length > 0 ? loads.join(', ') : 'keine'}${opts.keepAll ? ', die Lager sind noch eingezeichnet' : ''}`
}

function describePart(scene: ThreeScene, k: number, opts: PartOpts): string {
  const at = scene.joints.flatMap((j, i) => {
    if (scene.jointPart[i] !== k) return []
    const v = opts.change && opts.change.joint === j ? opts.change.variant : null
    return [`in $${j.name}$ ${describe(v ? v.arrows : correctArrows(j), v?.keep ?? false)}`]
  })
  const g = hingesOf(scene, k).map((i) => {
    const arrows = hingeArrows(scene, i, k, modeAt(opts, i), scene.hinges[i])
    return arrows.length > 0 ? `in $${scene.hingeNames[i]}$ ${describe(arrows, false)}` : `in $${scene.hingeNames[i]}$ nichts`
  })
  const loads = loadWords(scene, k, opts.drop, opts.span)
  return `${capital(PART_NOM[k])}r Teil: ${[...at, ...g].join('; ')}; Lasten ${loads.length > 0 ? loads.join(', ') : 'keine'}${opts.keepAll ? ', die Lager sind noch eingezeichnet' : ''}`
}

// Bedeutung eines Bilds eines Teils für den Vergleich (falsche Bilder nie gleichwertig): je Lager die Wirkungslinien, je
// Gelenk die Art (gegengleich zum schon geschnittenen Nachbarn oder frei), fehlende Last, Streckenlast
function partKey(scene: ThreeScene, k: number, opts: PartOpts): string {
  const joints = scene.joints.flatMap((j, i) =>
    scene.jointPart[i] !== k ? [] : [opts.change && opts.change.joint === j ? jointKey(j, opts.change.variant.arrows, opts.change.variant.keep ?? false) : jointKey(j, correctArrows(j), opts.keepAll === true)],
  )
  const hinges = hingesOf(scene, k).map((i) => `${scene.hingeNames[i]}:${modeAt(opts, i)}`)
  const r = spanResultant(scene)
  const span = opts.span === 'ersatz' && r ? (r.part === k ? 'Fq' : 'ohne') : 'teil'
  const drop = opts.drop !== undefined && scene.loadPart[opts.drop] === -1 ? 'ohne' : null
  return `${joints.join(';')}|${hinges.join(';')}|${drop ? '-' : (opts.drop ?? '-')}|S:${drop ?? span}|${opts.keepAll ? 'K' : ''}`
}

const wholeKey = (scene: ThreeScene, opts: WholeOpts): string =>
  `${scene.joints.map((j) => (opts.change && opts.change.joint === j ? jointKey(j, opts.change.variant.arrows, opts.change.variant.keep ?? false) : jointKey(j, correctArrows(j), opts.keepAll === true))).join(';')}|${opts.inner ? 'innen' : 'zu'}|${opts.drop ?? '-'}|${opts.keepAll ? 'K' : ''}`

const jointPhrase = (j: Joint) => `${arrowsPhrase(j)} in $${j.name}$`

// ---------------------------------------------------------------- Schritte

export const CARD_GELENKE_DREI = 'tm-gelenke-drei'
export const SPAN_RULE = 'tm-frei-strecke-gelenk'

// Fehler, die in Stufe 5 dazukommen (im freien Modus nicht: Dort ist die Streckenlast schon geteilt)
export const THREE_RULES: readonly string[] = [SPAN_RULE]

function wholeStep(rng: Rng, scene: ThreeScene): GuidedStep {
  const make = (o: WholeOpts, rule: string): Cand => ({ content: describeWhole(scene, o), figure: wholeFigure3(scene, { ...o, compact: true }), rule, key: wholeKey(scene, o) })
  const inner = make({ inner: true }, 'tm-frei-innen')
  const cands = (j: Joint) =>
    wrongVariants(j)
      .filter((v) => !v.keep)
      .map((variant) => make({ change: { joint: j, variant } }, variant.rule))
  const special = scene.specials.flatMap(cands)
  const others = scene.joints.filter((j) => !scene.specials.includes(j)).flatMap(cands)
  const drops = scene.loads.map((_, i) => make({ drop: i }, 'tm-frei-vergessen'))
  const keep = make({ keepAll: true }, 'tm-frei-lager-bleibt')
  const wrongs = pickWrongs(rng, [...rng.shuffle(special).slice(0, 2), ...rng.shuffle(others).slice(0, 3), ...drops, keep], [inner])
  const unknowns = scene.joints.reduce((s, j) => s + correctArrows(j).length, 0)
  const list = listText(scene.joints.map(jointPhrase))
  const choices: Choice[] = rng.shuffle([choice('richtig', describeWhole(scene, {}), true, wholeFigure3(scene, { compact: true })), ...wrongs.map((w, i) => choice(`falsch-${i}`, w.content, false, w.figure, w.rule))])
  const spanNote = scene.span !== null ? ' Die Streckenlast über dem Gelenk bleibt am Ganzen eine Last, so wie sie gegeben ist.' : ''
  return {
    id: 'ganz',
    title: 'Ganzes Tragwerk',
    question: 'Welches Freikörperbild des ganzen Tragwerks ist richtig?',
    choices,
    pictureColumns: 1,
    hint: 'Löse das Tragwerk nur dort, wo es mit der Umgebung verbunden ist: an den Lagern. Beide Gelenke sind innen.',
    explanation: {
      detailed: `Am ganzen Tragwerk werden nur die Lager gelöst: ${list}. Die Gelenke $G$ und $H$ bleiben zu; ihre Kräfte wirken zwischen den Teilen und heben sich am Ganzen auf.${spanNote} Das sind ${unknowns === 5 ? 'fünf' : unknowns} unbekannte Lagergrößen, aber nur drei Gleichgewichtsbedingungen: Darum trennt man in beiden Gelenken.`,
      short: `${list}; in $G$ und $H$ nichts`,
    },
    established: [T`\text{ganz: } ${scene.joints.flatMap((j) => correctArrows(j).map((a) => a.label)).join(',\\ ')}`],
    cards: [CARD_FREI, CARD_GELENK],
  }
}

const labelsOf = (scene: ThreeScene, k: number) => [
  ...scene.joints.filter((_, i) => scene.jointPart[i] === k).flatMap((j) => correctArrows(j).map((a) => a.label)),
  ...hingesOf(scene, k).flatMap((i) => [hingeLabel(scene, i, 'x'), hingeLabel(scene, i, 'y')]),
]

// drei falsche Bilder: alle aus must, dann aus pool erst verschiedene Fehler, dann die übrigen (nie zwei gleichwertige)
export function fillWrongs(rng: Rng, must: readonly Cand[], pool: readonly Cand[]): Cand[] {
  const out: Cand[] = []
  const rules = new Set<string>()
  const keys = new Set<string>()
  const take = (c: Cand) => {
    out.push(c)
    rules.add(c.rule)
    keys.add(c.key)
  }
  for (const c of must) if (!keys.has(c.key)) take(c)
  const shuffled = rng.shuffle(pool)
  for (const c of shuffled) if (out.length < 3 && !rules.has(c.rule) && !keys.has(c.key)) take(c)
  for (const c of shuffled) if (out.length < 3 && !keys.has(c.key)) take(c)
  return out
}

// Teil k frei: Gelenke zum schon geschnittenen Teil davor gegengleich, zum Teil danach frei angenommen. from: Gelenk zum schon
// geschnittenen Nachbarn, wenn er nicht links liegt (Schritt 3c-2b: eingehängter dritter Teil links vom mittleren)
export function partStep(rng: Rng, scene: ThreeScene, k: number, from?: number): GuidedStep {
  const make = (o: PartOpts, rule: string): Cand => ({ content: describePart(scene, k, o), figure: partFigure(scene, k, { ...o, compact: true }), rule, key: partKey(scene, k, o) })
  const hinges = hingesOf(scene, k)
  const before = from !== undefined ? [from] : hinges.filter((i) => i === k - 1)
  const hingeCands = hinges.flatMap((i) => [make({ hinge: { index: i, mode: 'moment' } }, 'tm-frei-gelenk-moment'), make({ hinge: { index: i, mode: 'fehlt' } }, 'tm-frei-ein-teil')])
  const sameCands = before.flatMap((i) => (['gleich', 'gleich-x', 'gleich-y'] as const).map((mode) => make({ hinge: { index: i, mode } }, 'tm-frei-gleich')))
  const own = scene.joints.filter((_, i) => scene.jointPart[i] === k)
  const cands = (j: Joint) =>
    wrongVariants(j)
      .filter((v) => !v.keep)
      .map((variant) => make({ change: { joint: j, variant } }, variant.rule))
  const special = own.filter((j) => scene.specials.includes(j)).flatMap(cands)
  const others = own.filter((j) => !scene.specials.includes(j)).flatMap(cands)
  const drops = scene.loads.flatMap((_, i) => (scene.loadPart[i] === k ? [make({ drop: i }, 'tm-frei-vergessen')] : []))
  const spans = scene.span !== null && (k === scene.span || k === scene.span + 1) ? [make({ span: 'ersatz' }, SPAN_RULE)] : []
  const keep = own.length > 0 ? [make({ keepAll: true }, 'tm-frei-lager-bleibt')] : []
  // sicher dabei: die Streckenlast über dem Gelenk als Ersatzkraft und die Gelenkkräfte gleich gerichtet wie am Teil davor;
  // ohne beides ein Fehler am Gelenk
  const must = [...spans, ...sameCands.slice(0, 1)]
  const pool = [...hingeCands, ...sameCands, ...rng.shuffle(special).slice(0, 2), ...rng.shuffle(others).slice(0, 2), ...drops, ...keep]
  const wrongs = must.length > 0 ? fillWrongs(rng, must, pool) : pickWrongs(rng, pool, hingeCands)
  const choices: Choice[] = rng.shuffle([choice('richtig', describePart(scene, k, {}), true, partFigure(scene, k, { compact: true })), ...wrongs.map((w, i) => choice(`falsch-${i}`, w.content, false, w.figure, w.rule))])
  const prev = before[0]
  // Nachbarteil am Gelenk prev (Gelenk i verbindet Teil i und i + 1)
  const nb = prev === k - 1 ? k - 1 : k + 1
  const given = prev !== undefined ? describe(hingeArrows(scene, prev, nb, 'richtig', scene.hinges[prev]), false) : ''
  const question =
    prev !== undefined
      ? `Am ${PART_DAT[nb]} Teil wirken im Gelenk $${scene.hingeNames[prev]}$ die Kräfte ${given}. Welches Freikörperbild des ${PART_DAT[k]} Teils ist richtig?`
      : `Welches Freikörperbild des ${PART_DAT[k]} Teils ist richtig?`
  const js = own.map(jointPhrase)
  const hingeText = hinges.map((i) =>
    i === prev
      ? `in $${scene.hingeNames[i]}$ ${describe(hingeArrows(scene, i, k, 'richtig', scene.hinges[i]), false)}, gegengleich zum ${PART_DAT[nb]} Teil`
      : `in $${scene.hingeNames[i]}$ zwei Kräfte $${hingeLabel(scene, i, 'x')}$ und $${hingeLabel(scene, i, 'y')}$, ihre Richtung frei angenommen`,
  )
  const spanText = spans.length > 0 ? ` Die Streckenlast über dem Gelenk $${scene.hingeNames[scene.span!]}$ teilt sich dort: Auf diesem Teil liegt nur ihr Stück, und nur das gehört in sein Bild.` : ''
  const loads = loadWords(scene, k)
  return {
    id: `teil-${k}`,
    title: `${capital(PART_NOM[k])}r Teil`,
    question,
    ...(prev !== undefined ? { statics: pieceFigure(scene, prev, nb) } : {}),
    choices,
    pictureColumns: 1,
    hint:
      prev !== undefined
        ? `Im Gelenk $${scene.hingeNames[prev]}$ wirkt auf diesen Teil gegengleich, was am ${PART_DAT[nb]} Teil wirkt. Ein Gelenk überträgt zwei Kräfte, aber kein Moment.`
        : 'Der Teil bekommt seine eigenen Lager und Lasten, und in jedem seiner Gelenke zwei Kräfte. Ein Gelenk überträgt kein Moment.',
    explanation: {
      detailed: `Der ${PART_NOM[k]} Teil bekommt ${listText([...js, ...hingeText])}. Kein Moment in den Gelenken, sie lassen die Teile gegeneinander drehen. Dazu seine Lasten: ${loads.length > 0 ? listText(loads) : 'keine'}.${spanText}`,
      short: listText([...js, ...hinges.map((i) => `$${hingeLabel(scene, i, 'x')}$, $${hingeLabel(scene, i, 'y')}$ in $${scene.hingeNames[i]}$`)]),
    },
    established: [T`\text{${PART_SHORT[k]}: } ${labelsOf(scene, k).join(',\\ ')}`],
    cards: [CARD_GELENK, CARD_GELENKE_DREI, ...new Set(own.filter((j) => scene.specials.includes(j)).flatMap(cardsOf))],
  }
}

// ---------------------------------------------------------------- Aufgabe

export type ThreeTask = GuidedTaskBase & {
  readonly statics: PlanarFigure
  readonly resultStatics: PlanarFigure
  readonly threeScene: ThreeScene
  readonly blocks: readonly PartsBlock[]
  readonly form: string
}

// Lager und Gelenke in Worten (Hinweis unter der Aufgabe), ohne Artikel
function noteOf(scene: ThreeScene): string {
  const parts = scene.joints.map((j) => whatOf(j).replace(/^das schräge /, 'schräges ').replace(/^(das|die|der) /, ''))
  const glatt = scene.joints.some((j) => j.kind === 'kontakt' || j.kind === 'kante') ? ' Die Flächen sind glatt (ohne Reibung).' : ''
  return `${capital(listText([...parts, 'Gelenke in $G$ und $H$']))}.${glatt}`
}

function assemble(ref: TaskRef, scene: ThreeScene, rng: Rng): ThreeTask {
  const steps = [wholeStep(rng, scene), ...scene.parts.map((_, k) => partStep(rng, scene, k))]
  const partResult = (k: number) => {
    const js = scene.joints.filter((_, i) => scene.jointPart[i] === k).map(jointPhrase)
    const hs = hingesOf(scene, k).map((i) => `${describe(hingeArrows(scene, i, k, 'richtig', scene.hinges[i]), false)} in $${scene.hingeNames[i]}$`)
    return `${capital(PART_NOM[k])}r Teil: ${listText([...js, ...hs])}`
  }
  return {
    ref,
    instruction: 'Schneide das Tragwerk frei: erst als Ganzes, dann Teil für Teil',
    note: noteOf(scene),
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    resultQuestion: 'Freikörperbilder der drei Teile',
    resultText: `${scene.parts.map((_, k) => partResult(k)).join('. ')}.`,
    statics: threeSceneFigure(scene),
    resultStatics: separatedFigure(scene, true),
    threeScene: scene,
    blocks: scene.blocks,
    form: scene.form,
  }
}

const cache = new Map<string, ThreeTask>()

// Nummer mit dem Baustein „gelenke“; eine Nummer mit einem Baustein der Anschlüsse („seilefedern.5-17“) baut eine Aufgabe, in
// der dieser Baustein vorkommt
export function buildThreeTask(ref: TaskRef): ThreeTask {
  const k = `${ref.level}:${ref.seed}`
  const hit = cache.get(k)
  if (hit) return hit
  const sb = seedBlock(ref.seed)
  const wanted = sb && isFreiBlock(sb.block) ? sb.block : null
  const s = sb?.s ?? ref.seed
  for (let g = 0; g < 300; g++) {
    const rng = createRng(`tm-frei:${ref.level}:${sb?.block ?? PARTS_BLOCK}:${s}:${g}`)
    const scene = makeThreeScene(rng)
    if (!scene || (wanted && !scene.blocks.includes(wanted))) continue
    const task = assemble(ref, scene, rng)
    if (task.steps.some((st) => st.choices.length < 4)) continue
    if (cache.size > 200) cache.clear()
    cache.set(k, task)
    return task
  }
  throw new Error(`Keine Aufgabe mit drei Teilen für ${k}`)
}

export const threeTaskBlocks = (ref: TaskRef): readonly PartsBlock[] => buildThreeTask(ref).blocks
