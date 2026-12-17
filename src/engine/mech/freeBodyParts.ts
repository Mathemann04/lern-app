import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { type FArrow, type Joint, type Variant, correctArrows, figLoad, figReaction, figSupport, jointKey, physSupport, twoSided, wrongVariants } from './freeBody.ts'
import {
  BLOCK_OF,
  CARD_FREI,
  type Cand,
  type CaseKind,
  FREI_BLOCK_IDS,
  type FreiBlock,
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
import { type PlanarFigure, type PlanarReaction, type PlanarSupport, figureScale } from './planarFigure.ts'

// Tätigkeit „Freischneiden“, Stufe 4 (M11 Schritt 2c-1, docs/PLAN-M11.md): zwei Teile, im Gelenk G verbunden (Gelenkträger,
// Dreigelenkrahmen und -bogen, eingespannter Mast mit angehängtem Balken). Drei Schritte: das Freikörperbild des ganzen
// Tragwerks (das Gelenk bleibt zu, seine Kräfte sind innen), im Gelenk trennen (gegengleiche Kräfte am anderen Teil) und die
// getrennten Teile. Statisch bestimmt: zusammen sechs Unbekannte für sechs Gleichungen, keine beinahe bewegliche Lage, ein
// Seil zieht, eine glatte Fläche drückt (solveParts rechnet nach). Gelenkkräfte heißen $F_{Gx}$, $F_{Gy}$ wie in
// docs/MECHANIK.md; an einem Teil zeigen sie in positive Achsrichtung, am anderen gegengleich (welcher Teil, sagt der Zufall).
// Weil G das Gelenk ist, gibt es hier kein Gewicht G und kein Seil über eine Rolle.

export const PARTS_BLOCK = 'gelenke'
export type PartsBlock = FreiBlock | typeof PARTS_BLOCK

type Seg = readonly [Pt, Pt]
export type Side = 0 | 1

export type PJoint = { readonly joint: Joint; readonly part: Side }
export type PLoadAt = { readonly load: PLoad; readonly part: Side }

// Gestalt ohne Lasten: Stäbe je Teil (0 links, 1 rechts), Gelenk, Lager mit ihrem Teil
export type Geo4 = {
  readonly plan: string
  readonly parts: readonly [readonly Seg[], readonly Seg[]]
  readonly hinge: Pt
  readonly joints: readonly PJoint[]
  readonly tag: string
}

export type PartsScene = {
  readonly plan: string
  readonly parts: readonly [readonly Seg[], readonly Seg[]]
  readonly hinge: Pt
  // Lager mit Namen (A, B, C von links nach rechts), nach Namen sortiert; jointPart sagt den Teil
  readonly joints: readonly Joint[]
  readonly jointPart: readonly Side[]
  readonly loads: readonly PLoad[]
  readonly loadPart: readonly Side[]
  // Lager mit eigenem Baustein (nicht Fest- oder einfaches Loslager); ihre falschen Bilder kommen zuerst
  readonly specials: readonly Joint[]
  readonly blocks: readonly PartsBlock[]
  // Teil, an dem die Gelenkkräfte in positive Achsrichtung zeigen; am anderen gegengleich
  readonly positive: Side
  // Schritt „Im Gelenk trennen“: Teil, nach dessen Gelenkkräften gefragt ist
  readonly asked: Side
  // Verschiebung des rechten Teils im Bild der getrennten Teile bzw. der Ausschnitte am Gelenk (m)
  readonly gap: number
  readonly pieceGap: number
  readonly form: string
}

const T = String.raw
const deg = (x: number, y: number) => ((((Math.atan2(y, x) * 180) / Math.PI) % 360) + 360) % 360
const isPlain = (j: Joint) => j.kind === 'fest' || (j.kind === 'los' && j.tilt === 0)
const sameAt = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9

// ---------------------------------------------------------------- Gestalten

// Gelenkträger mit Einspannung: Teil 1 eingespannt, Teil 2 vom Gelenk bis zu einem einwertigen Lager
export function geoEinspannung(rng: Rng, far: CaseKind): Geo4 {
  const g = rng.pick([3, 3.5, 4])
  const L = g + rng.pick([2.5, 3, 3.5])
  const inner = (far === 'los' || far === 'pendel' || far === 'auflage') && L - g >= 3 && rng.chance(0.3)
  const xs = inner ? L - 1 : L
  const a = jointOf('einspannung', P(0, 0), axisDir(0), 0, false, { wall: 'left' })
  const s = specialJoint(rng, far, P(xs, 0), 180, inner, 1)
  return { plan: 'einspannung', parts: [[[P(0, 0), P(g, 0)]], [[P(g, 0), P(L, 0)]]], hinge: P(g, 0), joints: [{ joint: a, part: 0 }, { joint: s.joint, part: 1 }], tag: `${L}g${g}${s.tag}${inner ? 'i' : ''}` }
}

// Gelenkträger: Teil 1 auf zwei Lagern mit Kragarm bis zum Gelenk, Teil 2 vom Gelenk bis zum dritten Lager
export function geoDrei(rng: Rng, far: CaseKind): Geo4 {
  const b = rng.pick([3, 3.5, 4])
  const g = b + rng.pick([2, 2.5])
  const L = g + rng.pick([2.5, 3, 3.5])
  const festLeft = rng.chance(0.65)
  const a = jointOf(festLeft ? 'fest' : 'los', P(0, 0), axisDir(90), 0, false)
  const mid = jointOf(festLeft ? 'los' : 'fest', P(b, 0), axisDir(90), 180, true)
  const inner = (far === 'los' || far === 'pendel' || far === 'auflage') && rng.chance(0.3)
  const xs = inner ? L - 1 : L
  const s = specialJoint(rng, far, P(xs, 0), 180, inner, 1)
  return {
    plan: 'drei',
    parts: [[[P(0, 0), P(g, 0)]], [[P(g, 0), P(L, 0)]]],
    hinge: P(g, 0),
    joints: [
      { joint: a, part: 0 },
      { joint: mid, part: 0 },
      { joint: s.joint, part: 1 },
    ],
    tag: `${b}g${g}L${L}${festLeft ? 'fl' : 'lf'}${s.tag}${inner ? 'i' : ''}`,
  }
}

// Teil 1 nur im Festlager, Teil 2 auf zwei Lagern; Teil 1 hängt im Gelenk an Teil 2
export function geoHaengt(rng: Rng, far: CaseKind): Geo4 {
  const g = rng.pick([3, 3.5])
  const b = g + rng.pick([2, 2.5])
  const L = b + rng.pick([2, 2.5, 3])
  const a = jointOf('fest', P(0, 0), axisDir(90), 0, false)
  const mid = jointOf('los', P(b, 0), axisDir(90), 180, true)
  const s = specialJoint(rng, far, P(L, 0), 180, false, 1)
  return {
    plan: 'haengt',
    parts: [[[P(0, 0), P(g, 0)]], [[P(g, 0), P(L, 0)]]],
    hinge: P(g, 0),
    joints: [
      { joint: a, part: 0 },
      { joint: mid, part: 1 },
      { joint: s.joint, part: 1 },
    ],
    tag: `${g}b${b}L${L}${s.tag}`,
  }
}

// Dreigelenkrahmen: zwei Winkel auf je einem Festlager, oben im Gelenk verbunden; rechts auch ein schräger Stab oder ein
// Festlager auf einem Absatz
export function geoRahmen(rng: Rng): Geo4 {
  const h = rng.pick([2, 2.5, 3])
  const c = rng.pick([1.5, 2, 2.5])
  const w = rng.pick([1.5, 2, 2.5])
  const L = c + w
  const right = rng.pick(['winkel', 'winkel', 'schraeg', 'absatz'] as const)
  const yb = right === 'absatz' ? 1 : 0
  const left: Seg[] = [
    [P(0, 0), P(0, h)],
    [P(0, h), P(c, h)],
  ]
  const rightSegs: Seg[] =
    right === 'schraeg'
      ? [[P(c, h), P(L, 0)]]
      : [
          [P(c, h), P(L, h)],
          [P(L, h), P(L, yb)],
        ]
  const a = jointOf('fest', P(0, 0), axisDir(90), 90, false)
  const b = jointOf('fest', P(L, yb), axisDir(90), right === 'schraeg' ? deg(c - L, h) : 90, false)
  return { plan: 'rahmen', parts: [left, rightSegs], hinge: P(c, h), joints: [{ joint: a, part: 0 }, { joint: b, part: 1 }], tag: `${h}c${c}w${w}${right}` }
}

// Dreigelenkbogen aus zwei schrägen Stäben (Bock), beide auf einem Festlager
export function geoBogen(rng: Rng): Geo4 {
  const c = rng.pick([2, 2.5, 3])
  const h = rng.pick([2, 2.5, 3])
  const w = rng.pick([2, 2.5, 3])
  const a = jointOf('fest', P(0, 0), axisDir(90), deg(c, h), false)
  const b = jointOf('fest', P(c + w, 0), axisDir(90), deg(-w, h), false)
  return { plan: 'bogen', parts: [[[P(0, 0), P(c, h)]], [[P(c, h), P(c + w, 0)]]], hinge: P(c, h), joints: [{ joint: a, part: 0 }, { joint: b, part: 1 }], tag: `${c}h${h}w${w}` }
}

// Eingespannter Mast, oben im Gelenk ein Balken mit einem einwertigen Lager am anderen Ende, oder ein schräger Stab bis zu
// einem Loslager am Boden
export function geoMast(rng: Rng, far: CaseKind): Geo4 {
  const h = rng.pick([3, 3.5, 4])
  const L = rng.pick([3, 3.5, 4, 4.5])
  const a = jointOf('einspannung', P(0, 0), axisDir(90), 90, false, { wall: 'down' })
  const mast: Seg[] = [[P(0, 0), P(0, h)]]
  if (far === 'los' && rng.chance(0.4)) {
    const b = jointOf('los', P(L, 0), axisDir(90), deg(-L, h), false)
    return { plan: 'mast', parts: [mast, [[P(0, h), P(L, 0)]]], hinge: P(0, h), joints: [{ joint: a, part: 0 }, { joint: b, part: 1 }], tag: `${h}L${L}schraeg` }
  }
  const inner = (far === 'los' || far === 'pendel') && rng.chance(0.3)
  const xs = inner ? L - 1 : L
  const s = specialJoint(rng, far, P(xs, h), 180, inner, 1)
  return { plan: 'mast', parts: [mast, [[P(0, h), P(L, h)]]], hinge: P(0, h), joints: [{ joint: a, part: 0 }, { joint: s.joint, part: 1 }], tag: `${h}L${L}${s.tag}${inner ? 'i' : ''}` }
}

type Plan4 = { readonly weight: number; readonly make: (rng: Rng) => Geo4 }

const PLANS4: readonly Plan4[] = [
  { weight: 3, make: (rng) => geoDrei(rng, rng.pick(['los', 'los', 'pendel', 'losschraeg', 'seil', 'feder', 'auflage', 'schraeg'] as const)) },
  { weight: 2, make: (rng) => geoHaengt(rng, rng.pick(['los', 'los', 'pendel', 'seil', 'feder', 'auflage'] as const)) },
  { weight: 2, make: (rng) => geoEinspannung(rng, rng.pick(['los', 'los', 'pendel', 'losschraeg', 'seil', 'auflage'] as const)) },
  { weight: 2, make: (rng) => geoRahmen(rng) },
  { weight: 2, make: (rng) => geoBogen(rng) },
  { weight: 2, make: (rng) => geoMast(rng, rng.pick(['los', 'los', 'pendel', 'losschraeg', 'seil'] as const)) },
]

// ---------------------------------------------------------------- Lasten

export type Placed = { readonly load: PLoad; readonly part: Side; readonly code: string }

const isH = ([a, b]: Seg) => Math.abs(a.y - b.y) < 1e-9
const isV = ([a, b]: Seg) => Math.abs(a.x - b.x) < 1e-9

// Abstand zweier Punkte
const dist = (p: Pt, q: Pt) => Math.hypot(p.x - q.x, p.y - q.y)

// Eine Last auf einem Teil: Stellen weg von Lagern (1 m, Festlager 1,25 m, Einspannung 1,5 m), vom Gelenk (1,5 m: dort stehen
// im Bild der getrennten Teile schon zwei Pfeile), von Ecken (0,5 m) und von anderen Lasten (1 m, schräge Kräfte 1,5 m); eine
// Streckenlast liegt ganz auf einem waagrechten Stab, nicht über einem Lager und mindestens 1 m vom Gelenk entfernt. Das Bild
// der getrennten Teile ist kleiner als das der Aufgabe (Lücke dazwischen), darum mehr Abstand als in den Stufen 1 bis 3
export function placeLoad(rng: Rng, geo: Geo4, part: Side, placed: readonly Placed[]): Placed | null {
  const segs = geo.parts[part]
  const seg = rng.pick(segs)
  const corners = segs.flatMap(([a, b]) => [a, b]).filter((p, i, all) => all.findIndex((q) => sameAt(p, q)) !== i)
  const own = geo.joints.filter((j) => j.part === part).map((j) => j.joint)
  const supports = own.map((j) => j.at)
  // Abstand zu einem Lager: an einer Einspannung stehen drei Pfeile, an einem Festlager zwei
  const near = (j: Joint) => (j.kind === 'einspannung' ? 1.5 : j.kind === 'fest' ? 1.25 : 1)
  const pointsOf = (pl: Placed): Pt[] => (pl.load.kind === 'line' ? [P(pl.load.x1, pl.load.y), P((pl.load.x1 + pl.load.x2) / 2, pl.load.y), P(pl.load.x2, pl.load.y)] : pl.load.kind === 'rope' ? [] : [pl.load.at])
  const slants = placed.flatMap((pl) => (pl.load.kind === 'force' && pl.load.dir.given !== null ? [pl.load.at] : []))
  const free = (p: Pt, slant: boolean) =>
    dist(p, geo.hinge) >= 1.5 - 1e-9 &&
    own.every((j) => dist(j.at, p) >= (slant ? Math.max(1.5, near(j)) : near(j)) - 1e-9) &&
    corners.every((c) => dist(c, p) >= 0.5 - 1e-9) &&
    placed.every((pl) => pointsOf(pl).every((q) => dist(q, p) >= (slant ? 1.5 : 1) - 1e-9)) &&
    slants.every((q) => dist(q, p) >= 1.5 - 1e-9)
  const [a, b] = seg
  const len = dist(a, b)
  if (isH(seg)) {
    const y = a.y
    const x1 = Math.min(a.x, b.x)
    const x2 = Math.max(a.x, b.x)
    // schräge Kraft nur auf langen Stäben (ihr Pfeil mit Winkel braucht Platz neben den Gelenkkräften)
    const kind = rng.pick(len >= 3.5 ? (['F', 'F', 'F', 'Fs', 'Fs', 'M', 'q', 'q'] as const) : (['F', 'F', 'F', 'M', 'q', 'q'] as const))
    if (kind === 'q') {
      if (placed.some((pl) => pl.load.kind === 'line')) return null
      const l = rng.pick([1.5, 2, 2.5])
      const blockers = supports.filter((p) => Math.abs(p.y - y) < 1e-9).map((p) => p.x)
      const hinge = Math.abs(geo.hinge.y - y) < 1e-9 ? [geo.hinge.x] : []
      const others = placed.flatMap(pointsOf).filter((p) => Math.abs(p.y - y) < 1e-9).map((p) => p.x)
      const starts: number[] = []
      for (let s = x1; s + l <= x2 + 1e-9; s += 0.5)
        if (
          blockers.every((x) => x <= s - 0.25 || x >= s + l + 0.25) &&
          hinge.every((x) => x <= s - 1 || x >= s + l + 1) &&
          others.every((x) => x <= s - 0.5 || x >= s + l + 0.5) &&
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
  // schräger Stab: senkrechte Kraft oder Moment an einer Stelle zwischen den Enden
  const ts = [0.3, 0.4, 0.5, 0.6, 0.7].filter((t) => free(P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t), false) && len * Math.min(t, 1 - t) >= 0.75)
  if (ts.length === 0) return null
  const t = rng.pick(ts)
  const at = P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)
  if (rng.chance(0.25)) {
    const ccw = rng.chance(0.5)
    return { load: { kind: 'moment', name: 'M_0', at, m: ccw ? 1 : -1 }, part, code: `s${ccw ? 'M+' : 'M-'}${t * 10}` }
  }
  return { load: { kind: 'force', name: 'F', at, magnitude: rng.pick([1, 2, 3]), dir: axisDir(270) }, part, code: `sF${t * 10}` }
}

// zwei oder drei Lasten, jeder Teil mindestens eine
function buildPartLoads(rng: Rng, geo: Geo4): Placed[] | null {
  const count = rng.pick([2, 2, 3])
  const order: Side[] = rng.shuffle([0, 1] as Side[])
  if (count === 3) order.push(rng.chance(0.5) ? 0 : 1)
  const placed: Placed[] = []
  for (const part of order) {
    let one: Placed | null = null
    for (let i = 0; i < 6 && !one; i++) one = placeLoad(rng, geo, part, placed)
    if (!one) return null
    placed.push(one)
  }
  return placed
}

// ---------------------------------------------------------------- Gleichgewicht beider Teile

// Unbekannte mit ihrem Teil und ihrer Spalte in den sechs Gleichungen (je Teil ΣF_x, ΣF_y, ΣM um den Ursprung); die
// Gelenkkräfte wirken positiv auf Teil 0 und gegengleich auf Teil 1
export type PartUnknown = { readonly name: string; readonly col: readonly number[]; readonly oneSided: boolean }

export function partsUnknowns(joints: readonly PJoint[], hinge: Pt): PartUnknown[] {
  const out: PartUnknown[] = []
  const col = (part: Side, fx: number, fy: number, m: number) => {
    const c = [0, 0, 0, 0, 0, 0]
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
  const gx = col(0, 1, 0, -hinge.y).map((v, i) => (i >= 3 ? 0 : v))
  const gy = col(0, 0, 1, hinge.x).map((v, i) => (i >= 3 ? 0 : v))
  gx[3] = -1
  gx[5] = hinge.y
  gy[4] = -1
  gy[5] = -hinge.x
  out.push({ name: 'F_{Gx}', col: gx, oneSided: false }, { name: 'F_{Gy}', col: gy, oneSided: false })
  return out
}

export type PartsSolution = { readonly unknowns: readonly PartUnknown[]; readonly values: readonly number[]; readonly cond: number }

// Sechs Gleichungen mit dem Gauß-Verfahren; cond: Betrag der Determinante, nachdem die Momentenzeilen durch eine typische
// Länge geteilt und alle Spalten auf die Länge 1 gebracht sind (0: beweglich, 1: bestens bestimmt)
export function solveParts(joints: readonly PJoint[], hinge: Pt, loads: readonly PLoadAt[]): PartsSolution | null {
  const unknowns = partsUnknowns(joints, hinge)
  if (unknowns.length !== 6) return null
  const pts = [...joints.map((j) => j.joint.at), hinge]
  const size = Math.max(1, ...pts.map((p) => Math.hypot(p.x, p.y)))
  const rhs = [0, 0, 0, 0, 0, 0]
  for (const { load, part } of loads) {
    const a = loadAction(load)
    rhs[3 * part] -= a.fx
    rhs[3 * part + 1] -= a.fy
    rhs[3 * part + 2] -= a.at.x * a.fy - a.at.y * a.fx + a.m
  }
  const A = [0, 1, 2, 3, 4, 5].map((r) => [...unknowns.map((u) => u.col[r]), rhs[r]])
  // Momentenzeilen skalieren (ändert die Lösung nicht)
  for (const r of [2, 5]) A[r] = A[r].map((v) => v / size)
  const norms = unknowns.map((_, c) => Math.hypot(...A.map((row) => row[c])))
  let det = 1
  const M = A.map((row) => row.map((v, c) => (c < 6 ? v / norms[c] : v)))
  for (let c = 0; c < 6; c++) {
    let p = c
    for (let r = c + 1; r < 6; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    if (Math.abs(M[p][c]) < 1e-12) return null
    if (p !== c) {
      ;[M[c], M[p]] = [M[p], M[c]]
      det = -det
    }
    det *= M[c][c]
    for (let r = 0; r < 6; r++) {
      if (r === c) continue
      const k = M[r][c] / M[c][c]
      for (let j = c; j < 7; j++) M[r][j] -= k * M[c][j]
    }
  }
  const values = unknowns.map((_, i) => M[i][6] / M[i][i] / norms[i])
  return { unknowns, values, cond: Math.abs(det) }
}

// Mindestwert von cond: darunter ist das Tragwerk beinahe beweglich (kein gutes Beispiel). Gelenkträger auf senkrechten Lagern
// liegen bauartbedingt niedrig (gemessen ab 0,011, die anderen Gestalten ab 0,05), wirklich bewegliche Lagen bei 0
export const PARTS_COND_MIN = 0.005

function validParts(joints: readonly PJoint[], hinge: Pt, loads: readonly PLoadAt[]): boolean {
  const sol = solveParts(joints, hinge, loads)
  if (!sol || sol.cond < PARTS_COND_MIN) return false
  return sol.unknowns.every((u, i) => !u.oneSided || sol.values[i] > 0.2)
}

// ---------------------------------------------------------------- Spiegeln und Szene

export function mirror(geo: Geo4, placed: readonly Placed[]): { geo: Geo4; placed: Placed[] } {
  const X = Math.max(...geo.parts.flat().flatMap(([a, b]) => [a.x, b.x]))
  const m = (p: Pt) => P(X - p.x, p.y)
  const other = (s: Side): Side => (s === 0 ? 1 : 0)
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
  const segs = (k: Side) => geo.parts[k].map(([a, b]) => [m(a), m(b)] as const)
  return {
    geo: { ...geo, parts: [segs(1), segs(0)], hinge: m(geo.hinge), joints: geo.joints.map((j) => ({ joint: mj(j.joint), part: other(j.part) })) },
    placed: placed.map((p) => ({ ...p, load: ml(p.load), part: other(p.part) })),
  }
}

// Lücke zwischen getrennten Teilen im Bild: zwei waagrechte Gelenkkräfte (je 40 px vom Punkt aus, Namen darunter) und Abstand
export const GAP_PX = 90

// Lücke (m) zwischen zwei Teilen im Bild, damit sie mindestens px Bildpunkte breit ist (Maßstab wie in PlanarFigure.tsx)
function gapFor(points: readonly Pt[], px: number): number {
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const W = Math.max(...xs) - Math.min(...xs)
  const H = Math.max(...ys) - Math.min(...ys)
  for (let d = 0.5; d < 12; d += 0.25) if (figureScale(W + d, H) * d >= px) return d
  return 12
}

// Punkte eines Teils für den Ausschnitt (Stäbe, andere Enden von Stützen, Seilen und Federn)
function extentOf(geo: { readonly parts: readonly (readonly Seg[])[]; readonly joints: readonly PJoint[] }): Pt[] {
  return [...geo.parts.flat().flatMap(([a, b]) => [a, b]), ...geo.joints.flatMap((j) => (j.joint.anchor ? [j.joint.anchor] : []))]
}

// Stück des Teils am Gelenk: vom Gelenk aus längs des Stabs, der dort endet, höchstens 1,6 m lang
function pieceOf(parts: readonly (readonly Seg[])[], hinge: Pt, k: Side): Seg {
  const seg = parts[k].find(([a, b]) => sameAt(a, hinge) || sameAt(b, hinge))
  if (!seg) throw new Error('Gelenk nicht am Ende eines Stabs')
  const far = sameAt(seg[0], hinge) ? seg[1] : seg[0]
  const len = Math.min(1.6, dist(far, hinge))
  return [hinge, add(hinge, deg(far.x - hinge.x, far.y - hinge.y), len)]
}

export function makePartsScene(rng: Rng): PartsScene | null {
  const geo0 = weighted(rng, PLANS4).make(rng)
  for (let tries = 0; tries < 25; tries++) {
    const placed0 = buildPartLoads(rng, geo0)
    if (!placed0) continue
    const flip = rng.chance(0.5)
    const { geo, placed } = flip ? mirror(geo0, placed0) : { geo: geo0, placed: placed0 }
    // Namen von links nach rechts (bei gleichem x von unten nach oben)
    const order = geo.joints.map((j, i) => ({ j, i })).sort((p, q) => p.j.joint.at.x - q.j.joint.at.x || p.j.joint.at.y - q.j.joint.at.y)
    const named = geo.joints.map((j, i) => ({ joint: { ...j.joint, name: 'ABC'[order.findIndex((o) => o.i === i)] }, part: j.part }))
    const loads = nameLoads(placed.map((p) => p.load))
    const loadsAt = loads.map((load, i) => ({ load, part: placed[i].part }))
    // Lage der Lasten vor dem Spiegeln (dazu „s“ bzw. „n“)
    const scene = partsSceneOf(rng, { plan: geo.plan, parts: geo.parts, hinge: geo.hinge, joints: named, loads: loadsAt }, (blocks, positive, asked) =>
      `tm-frei|4|${blocks.join('+')}|${geo.plan}|${geo.tag}|${flip ? 's' : 'n'}|${placed0.map((p) => `${p.part}${p.code}`).sort().join(',')}|${positive}${asked}`,
    )
    if (scene) return scene
  }
  return null
}

// Szene aus einer Gestalt mit Namen und Lasten (auch für echte Dinge aus zwei Teilen, thingParts.ts, Schritt 2d-2a); null, wenn
// sie nicht statisch bestimmt ist, beinahe beweglich, oder ein Seil drückt bzw. eine glatte Fläche zieht. Zufall erst danach:
// Teil mit Gelenkkräften in Achsrichtung, dann der gefragte Teil
export function partsSceneOf(
  rng: Rng,
  geo: { readonly plan: string; readonly parts: readonly [readonly Seg[], readonly Seg[]]; readonly hinge: Pt; readonly joints: readonly PJoint[]; readonly loads: readonly PLoadAt[] },
  formOf: (blocks: readonly PartsBlock[], positive: Side, asked: Side) => string,
): PartsScene | null {
  if (!validParts(geo.joints, geo.hinge, geo.loads)) return null
  const sorted = [...geo.joints].sort((p, q) => p.joint.name.localeCompare(q.joint.name))
  const specials = sorted.map((j) => j.joint).filter((j) => !isPlain(j))
  const own = new Set(specials.map((j) => BLOCK_OF[caseOf(j)]))
  const blocks: PartsBlock[] = [...FREI_BLOCK_IDS.filter((b) => own.has(b)), PARTS_BLOCK]
  const positive: Side = rng.chance(0.5) ? 0 : 1
  const asked: Side = rng.chance(0.5) ? 0 : 1
  const ext = extentOf(geo)
  const pieces = [pieceOf(geo.parts, geo.hinge, 0), pieceOf(geo.parts, geo.hinge, 1)].flat()
  return {
    plan: geo.plan,
    parts: geo.parts,
    hinge: geo.hinge,
    joints: sorted.map((j) => j.joint),
    jointPart: sorted.map((j) => j.part),
    loads: geo.loads.map((l) => l.load),
    loadPart: geo.loads.map((l) => l.part),
    specials,
    blocks,
    positive,
    asked,
    gap: gapFor(ext, GAP_PX),
    pieceGap: gapFor(pieces, GAP_PX),
    form: formOf(blocks, positive, asked),
  }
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

// Gelenkkräfte als Pfeile: Vorzeichen je Richtung (+1 in Achsrichtung, −1 gegengleich), wahlweise mit Moment
type HingeSet = { readonly sx: 1 | -1; readonly sy: 1 | -1; readonly moment: 0 | 1 | -1 } | null

function hingeArrows(at: Pt, set: HingeSet): FArrow[] {
  if (!set) return []
  const out: FArrow[] = [
    { kind: 'force', at, theta: set.sx > 0 ? 0 : 180, style: 'pull', label: 'F_{Gx}', given: null },
    { kind: 'force', at, theta: set.sy > 0 ? 90 : 270, style: 'pull', label: 'F_{Gy}', given: null },
  ]
  if (set.moment !== 0) out.push({ kind: 'moment', at, label: 'M_G' })
  return out
}

function hingeReactions(at: Pt, set: HingeSet): PlanarReaction[] {
  return hingeArrows(at, set).map((a) => (a.kind === 'moment' ? { at, kind: 'm', theta: 0, label: a.label, angle: null, ...(set && set.moment < 0 ? { cw: true } : {}) } : { at, kind: 'pull', theta: a.theta, label: a.label, angle: null, ...(a.theta % 180 === 0 ? { beside: true } : {}) }))
}

// Wie die Gelenkkräfte an den beiden Teilen stehen: richtig gegengleich, typische Fehler
export type HingeMode = 'richtig' | 'gleich' | 'moment' | 'einteil'

function hingeSets(scene: PartsScene, mode: HingeMode): readonly [HingeSet, HingeSet] {
  const pos = { sx: 1, sy: 1, moment: mode === 'moment' ? 1 : 0 } as const
  const neg = { sx: -1, sy: -1, moment: mode === 'moment' ? -1 : 0 } as const
  const other: HingeSet = mode === 'gleich' ? { sx: 1, sy: 1, moment: 0 } : mode === 'einteil' ? null : neg
  return scene.positive === 0 ? [pos, other] : [other, pos]
}

// Aufgabe: Tragwerk mit Lagern, Lasten und dem Gelenk
export function partsSceneFigure(scene: PartsScene): PlanarFigure {
  return {
    kind: 'planar',
    members: segsOf(scene.parts.flat()),
    supports: supportsOf(scene.joints),
    loads: scene.loads.map((l) => figLoad(l, false)),
    points: [...scene.joints.map((j) => ({ at: j.at, name: j.name })), { at: scene.hinge, name: 'G' }],
    dimsX: [],
    dimsY: [],
    hinges: [scene.hinge],
  }
}

type WholeOpts = { readonly change?: JointChange; readonly drop?: number; readonly keepAll?: boolean; readonly inner?: boolean; readonly compact?: boolean }

// Freikörperbild des ganzen Tragwerks: Lager gelöst, das Gelenk bleibt zu (inner: typischer Fehler, Gelenkkräfte eingezeichnet)
export function wholeFigure(scene: PartsScene, opts: WholeOpts = {}): PlanarFigure {
  const kept = (j: Joint) => opts.keepAll === true || (opts.change?.joint === j && opts.change.variant.keep === true)
  const inner: PlanarReaction[] = opts.inner
    ? [
        { at: scene.hinge, kind: 'x', theta: 0, label: 'F_{Gx}', angle: null },
        { at: scene.hinge, kind: 'y', theta: 90, label: 'F_{Gy}', angle: null },
      ]
    : []
  return {
    kind: 'planar',
    members: segsOf(scene.parts.flat()),
    supports: supportsOf(scene.joints.filter(kept)),
    loads: scene.loads.flatMap((l, i) => (i === opts.drop ? [] : [figLoad(l, true)])),
    points: [...scene.joints.map((j) => ({ at: j.at, name: j.name })), { at: scene.hinge, name: 'G' }],
    dimsX: [],
    dimsY: [],
    hinges: [scene.hinge],
    reactions: [...scene.joints.flatMap((j) => arrowsOf(j, opts.change).map(figReaction)), ...inner],
    ...(opts.compact ? { compact: true, large: true } : {}),
  }
}

type PartsOpts = { readonly hinge?: HingeMode; readonly change?: JointChange; readonly drop?: number; readonly keepAll?: boolean; readonly compact?: boolean; readonly release?: boolean }

// Freikörperbild der getrennten Teile: der rechte Teil um gap nach rechts verschoben, an beiden Teilen die Gelenkkräfte
export function partsFigure(scene: PartsScene, opts: PartsOpts = {}): PlanarFigure {
  const sets = hingeSets(scene, opts.hinge ?? 'richtig')
  const d = (k: Side) => (k === 1 ? scene.gap : 0)
  const kept = (j: Joint) => opts.keepAll === true || (opts.change?.joint === j && opts.change.variant.keep === true)
  const moved = scene.joints.map((j, i) => ({ j, at: shiftJoint(j, d(scene.jointPart[i])) }))
  const reactions: PlanarReaction[] = []
  for (const { j, at } of moved) {
    const dx = at.at.x - j.at.x
    for (const a of arrowsOf(j, opts.change)) reactions.push(figReaction({ ...a, at: shift(a.at, dx) }))
  }
  for (const k of [0, 1] as const) reactions.push(...hingeReactions(shift(scene.hinge, d(k)), sets[k]))
  return {
    kind: 'planar',
    members: [...segsOf(scene.parts[0]), ...segsOf(scene.parts[1], scene.gap)],
    supports: supportsOf(moved.filter((m) => kept(m.j)).map((m) => m.at)),
    loads: scene.loads.flatMap((l, i) => (i === opts.drop ? [] : [figLoad(shiftLoad(l, d(scene.loadPart[i])), true)])),
    points: [...moved.map((m) => ({ at: m.at.at, name: m.j.name })), { at: scene.hinge, name: 'G' }, { at: shift(scene.hinge, scene.gap), name: 'G' }],
    dimsX: [],
    dimsY: [],
    reactions,
    ...(opts.compact ? { compact: true, large: true } : {}),
    ...(opts.release ? { release: supportsOf(moved.map((m) => m.at)) } : {}),
  }
}

// Ausschnitte am Gelenk: Stück des linken und des rechten Teils (der rechte um pieceGap verschoben); arrows je Teil (null: ohne
// Pfeile); only: nur ein Teil (Bild als Antwort)
function piecesFigure(scene: PartsScene, sets: readonly [HingeSet | undefined, HingeSet | undefined], compact: boolean): PlanarFigure {
  const members: { a: Pt; b: Pt }[] = []
  const points: { at: Pt; name: string }[] = []
  const reactions: PlanarReaction[] = []
  for (const k of [0, 1] as const) {
    const set = sets[k]
    if (set === undefined) continue
    const d = sets[0] !== undefined && sets[1] !== undefined && k === 1 ? scene.pieceGap : 0
    const [a, b] = pieceOf(scene.parts, scene.hinge, k)
    members.push({ a: shift(a, d), b: shift(b, d) })
    points.push({ at: shift(a, d), name: 'G' })
    reactions.push(...hingeReactions(shift(a, d), set))
  }
  return { kind: 'planar', members, supports: [], loads: [], points, dimsX: [], dimsY: [], reactions, ...(compact ? { compact: true } : {}) }
}

// ---------------------------------------------------------------- Texte

const sideName = (k: Side) => (k === 0 ? 'linke' : 'rechte')
const sideDat = (k: Side) => (k === 0 ? 'linken' : 'rechten')

function partOfLoad(scene: PartsScene, i: number): Side {
  return scene.loadPart[i]
}

const loadList = (scene: PartsScene, k: Side | null, drop?: number) =>
  scene.loads.flatMap((l, i) => (i !== drop && (k === null || partOfLoad(scene, i) === k) ? [`$${l.name}$`] : []))

const listText = (xs: readonly string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} und ${xs.at(-1)}` : (xs[0] ?? ''))

// Was ein ganzes Freikörperbild zeigt, neutral beschrieben (Vorlesehilfen)
function describeWhole(scene: PartsScene, opts: WholeOpts): string {
  const at = scene.joints.map((j) => {
    const v = opts.change && opts.change.joint === j ? opts.change.variant : null
    return `in $${j.name}$ ${describe(v ? v.arrows : correctArrows(j), v?.keep ?? false)}`
  })
  const g = opts.inner ? `in $G$ ${describe(hingeArrows(scene.hinge, { sx: 1, sy: 1, moment: 0 }), false)}` : 'in $G$ nichts (Gelenk geschlossen)'
  const loads = loadList(scene, null, opts.drop)
  return `Ganzes Tragwerk: ${[...at, g].join('; ')}; Lasten ${loads.length > 0 ? loads.join(', ') : 'keine'}${opts.keepAll ? ', die Lager sind noch eingezeichnet' : ''}`
}

// Was ein Bild der getrennten Teile zeigt, je Teil
function describeParts(scene: PartsScene, opts: PartsOpts): string {
  const sets = hingeSets(scene, opts.hinge ?? 'richtig')
  const part = (k: Side) => {
    const at = scene.joints.flatMap((j, i) => {
      if (scene.jointPart[i] !== k) return []
      const v = opts.change && opts.change.joint === j ? opts.change.variant : null
      return [`in $${j.name}$ ${describe(v ? v.arrows : correctArrows(j), v?.keep ?? false)}`]
    })
    const set = sets[k]
    const g = set ? `in $G$ ${describe(hingeArrows(scene.hinge, set), false)}` : 'in $G$ nichts'
    const loads = loadList(scene, k, opts.drop)
    return `${capital(sideName(k))}r Teil: ${[...at, g].join('; ')}; Lasten ${loads.length > 0 ? loads.join(', ') : 'keine'}`
  }
  return `${part(0)}. ${part(1)}${opts.keepAll ? '. Die Lager sind noch eingezeichnet' : ''}`
}

// Bedeutung eines Bilds für den Vergleich (falsche Bilder nie gleichwertig): je Lager die Wirkungslinien, im Gelenk gegengleich
// oder nicht, fehlende Last, Lager noch da
function sceneKey(scene: PartsScene, opts: { change?: JointChange; drop?: number; keepAll?: boolean; hinge?: HingeMode | 'innen' | 'zu' }): string {
  const joints = scene.joints.map((j) => (opts.change && opts.change.joint === j ? jointKey(j, opts.change.variant.arrows, opts.change.variant.keep ?? false) : jointKey(j, correctArrows(j), opts.keepAll === true)))
  return `${joints.join(';')}|G:${opts.hinge ?? 'richtig'}|${opts.drop ?? '-'}|${opts.keepAll ? 'K' : ''}`
}

const HINGE_RULE: Readonly<Record<Exclude<HingeMode, 'richtig'>, string>> = { gleich: 'tm-frei-gleich', moment: 'tm-frei-gelenk-moment', einteil: 'tm-frei-ein-teil' }

// die typischen Fehler am Gelenk (ab Stufe 4; frei seit Schritt 2c-3 in arrowParts.ts, außer „innen“)
export const PARTS_RULES: readonly string[] = ['tm-frei-innen', ...Object.values(HINGE_RULE)]

// Lager in Worten mit ihrem Teil, für Erklärungen: „$F_{Ax}$ und $F_{Ay}$ in $A$“
const jointPhrase = (j: Joint) => `${arrowsPhrase(j)} in $${j.name}$`

// ---------------------------------------------------------------- Schritte

export const CARD_GELENK = 'tm-gelenk'

// falsche Lager-Bilder: erst die besonderen Lager, dann die übrigen (ohne „Lager stehen gelassen“, das kommt fürs ganze Bild)
function jointCands(scene: PartsScene, make: (change: JointChange) => Cand): { special: Cand[]; others: Cand[] } {
  const cands = (j: Joint) =>
    wrongVariants(j)
      .filter((v) => !v.keep)
      .map((variant) => make({ joint: j, variant }))
  return { special: scene.specials.flatMap(cands), others: scene.joints.filter((j) => !scene.specials.includes(j)).flatMap(cands) }
}

export function wholeStep(rng: Rng, scene: PartsScene): GuidedStep {
  const make = (o: WholeOpts, rule: string, key: Parameters<typeof sceneKey>[1]): Cand => ({ content: describeWhole(scene, o), figure: wholeFigure(scene, { ...o, compact: true }), rule, key: sceneKey(scene, key) })
  const inner = make({ inner: true }, 'tm-frei-innen', { hinge: 'innen' })
  const { special, others } = jointCands(scene, (change) => make({ change }, change.variant.rule, { change }))
  const drops = scene.loads.map((_, i) => make({ drop: i }, 'tm-frei-vergessen', { drop: i }))
  const keep = make({ keepAll: true }, 'tm-frei-lager-bleibt', { keepAll: true })
  const wrongs = pickWrongs(rng, [...rng.shuffle(special).slice(0, 2), ...others, ...drops, keep], [inner])
  const unknowns = scene.joints.reduce((s, j) => s + correctArrows(j).length, 0)
  const list = listText(scene.joints.map(jointPhrase))
  const choices: Choice[] = rng.shuffle([choice('richtig', describeWhole(scene, {}), true, wholeFigure(scene, { compact: true })), ...wrongs.map((w, i) => choice(`falsch-${i}`, w.content, false, w.figure, w.rule))])
  return {
    id: 'ganz',
    title: 'Ganzes Tragwerk',
    question: 'Welches Freikörperbild des ganzen Tragwerks ist richtig?',
    choices,
    pictureColumns: 1,
    hint: 'Löse das Tragwerk nur dort, wo es mit der Umgebung verbunden ist: an den Lagern. Was im Gelenk wirkt, wirkt zwischen den beiden Teilen.',
    explanation: {
      detailed: `Am ganzen Tragwerk werden nur die Lager gelöst: ${list}. Das Gelenk $G$ bleibt zu; seine Kräfte wirken zwischen den Teilen, auf jeden eine, gegengleich, und heben sich am Ganzen auf. Das sind ${unknowns === 4 ? 'vier' : unknowns} Unbekannte, aber nur drei Gleichgewichtsbedingungen: Darum trennt man im Gelenk.`,
      short: `${list}; in $G$ nichts`,
    },
    established: [T`\text{ganz: } ${scene.joints.flatMap((j) => correctArrows(j).map((a) => a.label)).join(',\\ ')}`],
    cards: [CARD_FREI, CARD_GELENK],
  }
}

function hingeStep(rng: Rng, scene: PartsScene): GuidedStep {
  const asked = scene.asked
  const given: Side = asked === 0 ? 1 : 0
  const right = hingeSets(scene, 'richtig')
  const g = right[given]!
  const r = right[asked]!
  const options: { set: HingeSet; rule: string | null; key: string }[] = [
    { set: r, rule: null, key: 'richtig' },
    { set: g, rule: 'tm-frei-gleich', key: 'gleich' },
    { set: { sx: g.sx, sy: r.sy, moment: 0 }, rule: 'tm-frei-gleich', key: 'gleich-x' },
    { set: { sx: r.sx, sy: g.sy, moment: 0 }, rule: 'tm-frei-gleich', key: 'gleich-y' },
    { set: { ...r, moment: r.sx > 0 ? 1 : -1 }, rule: 'tm-frei-gelenk-moment', key: 'moment' },
    { set: null, rule: 'tm-frei-ein-teil', key: 'keine' },
  ]
  const content = (set: HingeSet) => (set ? describe(hingeArrows(scene.hinge, set), false) : 'keine Kraft')
  const figureOf = (set: HingeSet) => piecesFigure(scene, asked === 0 ? [set, undefined] : [undefined, set], true)
  const cands: Cand[] = options.slice(1).map((o) => ({ content: content(o.set), figure: figureOf(o.set), rule: o.rule!, key: o.key }))
  const wrongs = pickWrongs(rng, cands)
  const choices: Choice[] = rng.shuffle([choice('richtig', content(r), true, figureOf(r)), ...wrongs.map((w, i) => choice(`falsch-${i}`, w.content, false, w.figure, w.rule))])
  const shown = piecesFigure(scene, given === 0 ? [g, null] : [null, g], false)
  const givenText = describe(hingeArrows(scene.hinge, g), false)
  return {
    id: 'gelenk',
    title: 'Im Gelenk trennen',
    question: `Am ${sideDat(given)} Teil wirken im Gelenk $G$ die Kräfte ${givenText}. Welche Kräfte wirken in $G$ auf den ${sideDat(asked)} Teil?`,
    statics: shown,
    choices,
    hint: 'Wechselwirkung: Was der eine Teil im Gelenk auf den anderen ausübt, übt der andere auf ihn zurück aus. Und ein Gelenk lässt die Teile gegeneinander drehen.',
    explanation: {
      detailed: `Das Gelenk überträgt zwei Kräfte, aber kein Moment, denn es lässt die Teile gegeneinander drehen. Nach dem Wechselwirkungsprinzip wirken auf die beiden Teile gleich große, entgegengesetzte Kräfte: Am ${sideDat(asked)} Teil sind es ${content(r)}. Sie heißen an beiden Teilen gleich, weil sie zu derselben Wechselwirkung gehören: gleicher Betrag, entgegengesetzte Richtung.`,
      short: `gegengleich: ${content(r)}`,
    },
    established: [T`\text{in } G\text{: gegengleich}`],
    cards: [CARD_GELENK],
  }
}

export function partsStep(rng: Rng, scene: PartsScene): GuidedStep {
  const make = (o: PartsOpts, rule: string): Cand => ({ content: describeParts(scene, o), figure: partsFigure(scene, { ...o, compact: true }), rule, key: sceneKey(scene, o) })
  const hinge = (['gleich', 'moment', 'einteil'] as const).map((m) => make({ hinge: m }, HINGE_RULE[m]))
  const { special, others } = jointCands(scene, (change) => make({ change }, change.variant.rule))
  const drops = scene.loads.map((_, i) => make({ drop: i }, 'tm-frei-vergessen'))
  const wrongs = pickWrongs(rng, [...hinge, ...rng.shuffle(special).slice(0, 2), ...others.slice(0, 3), ...drops], hinge)
  const choices: Choice[] = rng.shuffle([choice('richtig', describeParts(scene, {}), true, partsFigure(scene, { compact: true })), ...wrongs.map((w, i) => choice(`falsch-${i}`, w.content, false, w.figure, w.rule))])
  const [s0, s1] = hingeSets(scene, 'richtig')
  const partText = (k: Side) => {
    const js = scene.joints.filter((_, i) => scene.jointPart[i] === k).map(jointPhrase)
    return `am ${sideDat(k)} Teil ${listText([...js, `${describe(hingeArrows(scene.hinge, k === 0 ? s0 : s1), false)} in $G$`])}`
  }
  return {
    id: 'teile',
    title: 'Getrennte Teile',
    question: 'Welches Freikörperbild der beiden Teile ist richtig?',
    choices,
    pictureColumns: 1,
    hint: 'Jeder Teil bekommt seine eigenen Lager und Lasten. Im Gelenk stehen an beiden Teilen gleich große Kräfte mit denselben Namen, gegengleich.',
    explanation: {
      detailed: `Getrennt: ${partText(0)}; ${partText(1)}. Die Lasten bleiben an ihrem Teil. Je Teil drei Gleichgewichtsbedingungen, zusammen sechs, für sechs Unbekannte: Das Tragwerk ist statisch bestimmt.`,
      short: `${partText(0)}; ${partText(1)}`,
    },
    established: [T`\text{links: } ${labelsOf(scene, 0).join(',\\ ')};\ \text{rechts: } ${labelsOf(scene, 1).join(',\\ ')}`],
    cards: [CARD_GELENK, ...new Set(scene.specials.flatMap(cardsOf))],
  }
}

const labelsOf = (scene: PartsScene, k: Side) => [...scene.joints.filter((_, i) => scene.jointPart[i] === k).flatMap((j) => correctArrows(j).map((a) => a.label)), 'F_{Gx}', 'F_{Gy}']

// ---------------------------------------------------------------- Aufgabe

export type PartsTask = GuidedTaskBase & {
  readonly statics: PlanarFigure
  readonly resultStatics: PlanarFigure
  readonly partsScene: PartsScene
  readonly blocks: readonly PartsBlock[]
  readonly form: string
}

// Lager und Gelenk in Worten (Hinweis unter der Aufgabe), ohne Artikel
function noteOf(scene: PartsScene): string {
  const parts = scene.joints.map((j) => whatOf(j).replace(/^das schräge /, 'schräges ').replace(/^(das|die|der) /, ''))
  const glatt = scene.joints.some((j) => j.kind === 'kontakt' || j.kind === 'kante') ? ' Die Flächen sind glatt (ohne Reibung).' : ''
  return `${capital(listText([...parts, 'Gelenk in $G$']))}.${glatt}`
}

// Ergebnis in Worten: je Teil seine Lagerkräfte und die Gelenkkräfte (auch für „Vom echten Ding zum Modell“ frei, thingFree.ts)
export function partsResultText(scene: PartsScene): string {
  const [s0, s1] = hingeSets(scene, 'richtig')
  const partResult = (k: Side, set: HingeSet) =>
    `${capital(sideName(k))}r Teil: ${listText([...scene.joints.filter((_, i) => scene.jointPart[i] === k).map(jointPhrase), `${describe(hingeArrows(scene.hinge, set), false)} in $G$`])}`
  return `${partResult(0, s0)}. ${partResult(1, s1)}.`
}

function assemble(ref: TaskRef, scene: PartsScene, rng: Rng): PartsTask {
  const steps = [wholeStep(rng, scene), hingeStep(rng, scene), partsStep(rng, scene)]
  return {
    ref,
    instruction: 'Schneide das Tragwerk frei: erst als Ganzes, dann im Gelenk getrennt',
    note: noteOf(scene),
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    resultQuestion: 'Freikörperbilder der beiden Teile',
    resultText: partsResultText(scene),
    statics: partsSceneFigure(scene),
    resultStatics: partsFigure(scene, { release: true }),
    partsScene: scene,
    blocks: scene.blocks,
    form: scene.form,
  }
}

const cache = new Map<string, PartsTask>()

// Nummer mit dem Baustein „gelenke“; eine Nummer mit einem Baustein der Anschlüsse („seilefedern.4-17“) baut eine Aufgabe, in
// der dieser Baustein vorkommt
export function buildPartsTask(ref: TaskRef): PartsTask {
  const k = `${ref.level}:${ref.seed}`
  const hit = cache.get(k)
  if (hit) return hit
  const sb = seedBlock(ref.seed)
  const wanted = sb && isFreiBlock(sb.block) ? sb.block : null
  const s = sb?.s ?? ref.seed
  for (let g = 0; g < 200; g++) {
    const rng = createRng(`tm-frei:${ref.level}:${sb?.block ?? PARTS_BLOCK}:${s}:${g}`)
    const scene = makePartsScene(rng)
    if (!scene || (wanted && !scene.blocks.includes(wanted))) continue
    const task = assemble(ref, scene, rng)
    if (task.steps.some((st) => st.choices.length < 4)) continue
    if (cache.size > 200) cache.clear()
    cache.set(k, task)
    return task
  }
  throw new Error(`Keine Aufgabe mit zwei Teilen für ${k}`)
}

export const partsTaskBlocks = (ref: TaskRef): readonly PartsBlock[] => buildPartsTask(ref).blocks
