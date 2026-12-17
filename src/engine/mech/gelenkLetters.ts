import type { GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, ONE, ZERO, isZero, rat, ratAbs, ratAdd, ratDiv, ratEq, ratMul, ratNeg, ratSign, ratSub, ratToNumber } from '../rational.ts'
import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import type { Joint } from './freeBody.ts'
import { type PartsScene, type Side, partsFigure, partsSceneFigure, partsSceneOf, partsStep } from './freeBodyParts.ts'
import { jointOf } from './freeBodyTasks.ts'
import {
  type Body,
  CARD_MEHRTEILIG,
  type EqSpec,
  type GelenkModel,
  MEHRTEILIG_BLOCK,
  type MomentSpec,
  type Point,
  type Stage,
  bestimmtStep,
  bodyTag,
  eqLabel,
  lead,
  listText,
  modelOf,
  otherSide,
  plan,
  sameSpec,
  sideWord,
  sortedUnique,
  startStep,
  supportsText,
  systemStartStep,
  where,
} from './gelenkTasks.ts'
import {
  CARD_BUCHSTABEN,
  type Ctx,
  type LTerm,
  type LetterAnswer,
  type SDir,
  type SFrame,
  type SLine,
  type SLoad,
  type SSupport,
  type SUnknown,
  type Wrong,
  Q,
  act,
  answerOf,
  axis,
  coefOf,
  eqTex,
  lineRes,
  lineStep,
  loadTerms,
  options,
  sloped,
  solveTerms,
  termTex,
  termValue,
  thetaOf,
  tidy,
  unitNum,
  unknownTerms,
  unknownsOf as letterUnknownsOf,
  valueStep,
  wrongEquations,
} from './letterTasks.ts'
import { type Letter, type LetterEnv, type Poly, LETTER_TEX, ZERO_POLY, force, fracTex, lenTex, lenText, pAdd, pEq, pFactorTex, pIsZero, pLetters, pNeg, pScale, pShift, pSub, pTex, pValue } from './letters.ts'
import { type Direction, type PLoad, type Pt, axisDir } from './planar.ts'
import type { FigAngle, PlanarFigure } from './planarFigure.ts'

// Tätigkeit „Lagerkräfte“, Baustein „Mehrteilig mit Gelenk“ in Stufe 5 (M11 Schritt 3c-1, docs/PLAN-M11.md): dieselbe Kette wie
// mit Zahlen in Stufe 4 (gelenkTasks.ts, Schritt 3b), aber alles mit Buchstaben wie in Stufe 5 (letterTasks.ts): Kräfte als
// Vielfache von F, Streckenlast q_0, Moment M_0, Längen als Vielfache von a, schräge Kräfte und Lager mit Steigungsdreiecken
// 3 : 4. Neu ist die Streckenlast über dem Gelenk: Sie wird erst im Gelenk geteilt und dann je Teil ersetzt.
// Gerechnet wird genau (Brüche, rechts Terme); die Reihenfolge der Gleichungen, das Abzählen, das Bild der getrennten Teile
// und die Wahl der ersten Gleichung kommen aus Stufe 4, angewandt auf dasselbe Tragwerk mit Zahlen (F = q_0 = M_0 = 1,
// a = 1 m). Bekannte Größen stehen in späteren Momentengleichungen beim Namen (eingesetzt wird beim Auflösen, Schritt „wert“),
// in den Kräftesummen mit ihrem Term; die Probe steht mit Namen da und geht genau auf.

const T = String.raw
const P = (x: number, y: number): Pt => ({ x, y })
const UNIT = 'a' as const
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9
const sameAt = (a: Pt, b: Pt) => near(a.x, b.x) && near(a.y, b.y)
const sgn = (r: Rational): 1 | -1 => (ratSign(r) < 0 ? -1 : 1)

const CARD_GLEICHGEWICHT = 'tm-gleichgewicht'
const CARD_MOMENT = 'tm-moment'
const CARD_SCHRAEG = 'tm-schraeg'
const CARD_SCHRAEGES_LAGER = 'tm-schraeges-lager'
const CARD_RAHMEN = 'tm-rahmen'
const CARD_STRECKE = 'tm-streckenlast'
const CARD_GELENK = 'tm-gelenk'
// „Streckenlast über dem Gelenk“ steht auf der Karte zu drei Teilen (Freischneiden, Schritt 2c-2a)
const CARD_GELENKE_DREI = 'tm-gelenke-drei'
const SIGN_NOTE = 'Gegen den Uhrzeigersinn positiv.'

// ---------------------------------------------------------------- Gestalten im Raster (ein Schritt = a)

type Seg = readonly [Pt, Pt]
export type LSup = { readonly s: SSupport; readonly part: Side }
// span: Stück der Streckenlast über dem Gelenk (0 links, 1 rechts); part null: Last nur am Ganzen (am eingehängten dritten Teil,
// Schritt 3c-2b, dreiLetters.ts)
export type LLoad = { readonly l: SLoad; readonly part: Side | null; readonly span?: Side }

type Geo = { readonly plan: string; readonly tag: string; readonly parts: readonly [readonly Seg[], readonly Seg[]]; readonly hinge: Pt; readonly sups: readonly LSup[] }

type Far = 'los' | 'losschraeg' | 'pendel' | 'seil'
const FARS: readonly Far[] = ['los', 'los', 'pendel', 'losschraeg', 'seil']

const fest = (at: Pt): SSupport => ({ kind: 'fest', name: '', at })
const los = (at: Pt, dir: SDir = axis(90)): SSupport => ({ kind: 'los', name: '', at, dir })
const clampAt = (at: Pt, wall: 'left' | 'right' | 'down'): SSupport => ({ kind: 'einspannung', name: '', at, wall })

// das einwertige Lager am Ende eines Balkens: Loslager (auch schräg), Pendelstütze nach unten, Seil nach oben (nach außen); ground:
// Höhe des Bodens für eine Pendelstütze, die bis zum Boden reicht
function farSupport(geo: Rng, kind: Far, at: Pt, outward: 1 | -1, ground: number | null): SSupport {
  const [h, v] = geo.pick([
    [3, 4],
    [4, 3],
  ] as const)
  if (kind === 'los') return los(at)
  if (kind === 'losschraeg') return los(at, sloped(h, v, geo.chance(0.5) ? 1 : -1, 1))
  if (kind === 'pendel') {
    const dir = geo.chance(0.35) ? axis(270) : sloped(h, v, geo.chance(0.6) ? outward : outward > 0 ? -1 : 1, -1)
    const u = unitNum(dir)
    const len = ground !== null && at.y - ground > 0.5 ? (at.y - ground) / Math.abs(u.y) : 1.25
    return { kind: 'pendel', name: '', at, dir, anchor: P(at.x + len * u.x, at.y + len * u.y) }
  }
  const dir = geo.chance(0.35) ? axis(90) : sloped(h, v, outward, 1)
  const u = unitNum(dir)
  return { kind: 'seil', name: '', at, dir, anchor: P(at.x + 1.4 * u.x, at.y + 1.4 * u.y) }
}

// Gelenkträger auf drei Lagern: Teil 0 auf zwei Lagern mit Kragarm bis zum Gelenk, Teil 1 bis zum dritten Lager
function geoDrei(geo: Rng): Geo {
  const b = geo.pick([2, 3])
  const g = b + geo.pick([1, 2])
  const L = g + geo.pick([2, 3])
  const festLeft = geo.chance(0.65)
  const far = farSupport(geo, geo.pick(FARS), P(L, 0), 1, null)
  return {
    plan: 'drei',
    tag: `${b}g${g}L${L}`,
    parts: [[[P(0, 0), P(g, 0)]], [[P(g, 0), P(L, 0)]]],
    hinge: P(g, 0),
    sups: [
      { s: festLeft ? fest(P(0, 0)) : los(P(0, 0)), part: 0 },
      { s: festLeft ? los(P(b, 0)) : fest(P(b, 0)), part: 0 },
      { s: far, part: 1 },
    ],
  }
}

// Teil 0 nur im Festlager, im Gelenk an Teil 1 eingehängt; Teil 1 auf zwei Lagern
function geoHaengt(geo: Rng): Geo {
  const g = geo.pick([2, 3])
  const b = g + geo.pick([1, 2])
  const L = b + geo.pick([1, 2])
  const far = farSupport(geo, geo.pick(['los', 'los', 'pendel', 'seil'] as const), P(L, 0), 1, null)
  return {
    plan: 'haengt',
    tag: `${g}b${b}L${L}`,
    parts: [[[P(0, 0), P(g, 0)]], [[P(g, 0), P(L, 0)]]],
    hinge: P(g, 0),
    sups: [
      { s: fest(P(0, 0)), part: 0 },
      { s: los(P(b, 0)), part: 1 },
      { s: far, part: 1 },
    ],
  }
}

// Gelenkträger mit Einspannung links, Teil 1 vom Gelenk bis zum einwertigen Lager
function geoEinspannung(geo: Rng): Geo {
  const g = geo.pick([2, 3])
  const L = g + geo.pick([2, 3])
  const far = farSupport(geo, geo.pick(FARS), P(L, 0), 1, null)
  return {
    plan: 'einspannung',
    tag: `${g}L${L}`,
    parts: [[[P(0, 0), P(g, 0)]], [[P(g, 0), P(L, 0)]]],
    hinge: P(g, 0),
    sups: [
      { s: clampAt(P(0, 0), 'left'), part: 0 },
      { s: far, part: 1 },
    ],
  }
}

// Dreigelenkrahmen: zwei Winkel auf Festlagern, oben im Gelenk verbunden; rechts auch ein schräger Stab oder ein Absatz
function geoRahmen(geo: Rng, right: 'winkel' | 'schraeg' | 'absatz'): Geo {
  const h = geo.pick([2, 3])
  const c = geo.pick([2, 3])
  const w = geo.pick([2, 3])
  const L = c + w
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
  return {
    plan: right === 'absatz' ? 'absatz' : 'rahmen',
    tag: `${h}c${c}w${w}${right}`,
    parts: [left, rightSegs],
    hinge: P(c, h),
    sups: [
      { s: fest(P(0, 0)), part: 0 },
      { s: fest(P(L, yb)), part: 1 },
    ],
  }
}

// Dreigelenkbogen aus zwei schrägen Stäben, beide auf einem Festlager
function geoBogen(geo: Rng): Geo {
  const c = geo.pick([2, 3])
  const h = geo.pick([2, 3])
  const w = geo.pick([2, 3])
  return {
    plan: 'bogen',
    tag: `${c}h${h}w${w}`,
    parts: [[[P(0, 0), P(c, h)]], [[P(c, h), P(c + w, 0)]]],
    hinge: P(c, h),
    sups: [
      { s: fest(P(0, 0)), part: 0 },
      { s: fest(P(c + w, 0)), part: 1 },
    ],
  }
}

// eingespannter Mast, oben im Gelenk ein Riegel mit einem einwertigen Lager am Ende oder ein schräger Stab bis zu einem Loslager
function geoMast(geo: Rng): Geo {
  const h = geo.pick([2, 3])
  const L = geo.pick([2, 3, 4])
  const mast: Seg[] = [[P(0, 0), P(0, h)]]
  const a = { s: clampAt(P(0, 0), 'down'), part: 0 as const }
  if (geo.chance(0.3)) return { plan: 'mast', tag: `${h}L${L}schraeg`, parts: [mast, [[P(0, h), P(L, 0)]]], hinge: P(0, h), sups: [a, { s: los(P(L, 0)), part: 1 }] }
  const far = farSupport(geo, geo.pick(['los', 'pendel', 'pendel', 'seil'] as const), P(L, h), 1, 0)
  return { plan: 'mast', tag: `${h}L${L}`, parts: [mast, [[P(0, h), P(L, h)]]], hinge: P(0, h), sups: [a, { s: far, part: 1 }] }
}

type Plan = { readonly weight: number; readonly make: (geo: Rng) => Geo }

const PLANS: readonly Plan[] = [
  { weight: 3, make: geoDrei },
  { weight: 2, make: geoHaengt },
  { weight: 2, make: geoEinspannung },
  { weight: 3, make: (geo) => geoRahmen(geo, geo.pick(['winkel', 'winkel', 'schraeg'] as const)) },
  // Dreigelenkrahmen auf einem Absatz (Gleichungssystem, wie in der Klausur)
  { weight: 1, make: (geo) => geoRahmen(geo, 'absatz') },
  { weight: 2, make: geoBogen },
  { weight: 2, make: geoMast },
]

function weighted<X extends { readonly weight: number }>(rng: Rng, xs: readonly X[]): X {
  const total = xs.reduce((n, x) => n + x.weight, 0)
  let r = rng.next() * total
  for (const x of xs) {
    r -= x.weight
    if (r < 0) return x
  }
  return xs[xs.length - 1]
}

// gespiegelt (Teil 0 bleibt der linke)
function mirrorGeo(g: Geo): Geo {
  const X = Math.max(...g.parts.flat().flatMap(([a, b]) => [a.x, b.x]))
  const m = (p: Pt) => P(X - p.x, p.y)
  const md = (d: SDir): SDir => ({ ...d, ux: ratNeg(d.ux) })
  const other = (k: Side): Side => (k === 0 ? 1 : 0)
  const ms = (s: SSupport): SSupport => {
    if (s.kind === 'fest') return { ...s, at: m(s.at) }
    if (s.kind === 'einspannung') return { ...s, at: m(s.at), wall: s.wall === 'left' ? 'right' : s.wall === 'right' ? 'left' : 'down' }
    if (s.kind === 'los') return { ...s, at: m(s.at), dir: md(s.dir) }
    return { ...s, at: m(s.at), dir: md(s.dir), anchor: m(s.anchor) }
  }
  const segs = (k: Side) => g.parts[k].map(([a, b]) => [m(a), m(b)] as const)
  return { ...g, parts: [segs(1), segs(0)], hinge: m(g.hinge), sups: g.sups.map((x) => ({ s: ms(x.s), part: other(x.part) })) }
}

// Namen A, B, C von links nach rechts (bei gleichem x von unten nach oben)
function named(sups: readonly LSup[]): LSup[] {
  const order = sups.map((x, i) => ({ x, i })).sort((p, q) => p.x.s.at.x - q.x.s.at.x || p.x.s.at.y - q.x.s.at.y)
  return sups.map((x, i) => ({ ...x, s: { ...x.s, name: 'ABC'[order.findIndex((o) => o.i === i)] } }))
}

// ---------------------------------------------------------------- Lasten

const isH = ([a, b]: Seg) => near(a.y, b.y)
const isV = ([a, b]: Seg) => near(a.x, b.x)
const dist = (p: Pt, q: Pt) => Math.hypot(p.x - q.x, p.y - q.y)
const segLen = ([a, b]: Seg) => dist(a, b)

type Spot = { readonly at: Pt; readonly seg: Seg }

// Gestalt zum Setzen der Lasten: Stäbe je Teil, Gelenke, Lager (seit Schritt 3c-2b auch drei Teile mit zwei Gelenken)
export type PlaceGeo = { readonly parts: readonly (readonly Seg[])[]; readonly hinges: readonly Pt[]; readonly sups: readonly { readonly s: SSupport }[] }
const placeGeo = (g: Geo): PlaceGeo => ({ parts: g.parts, hinges: [g.hinge], sups: g.sups })

// Rasterpunkte eines Teils für Einzellasten: auf waagrechten und senkrechten Stäben jeder ganze Schritt, auf schrägen jeder ganze
// Schritt in x; nicht an einem Gelenk (mindestens a entfernt), nicht an Lagern, nicht in Ecken des Teils
function spotsOf(g: PlaceGeo, part: number): Spot[] {
  const segs = g.parts[part]
  const corners = segs.flatMap(([a, b]) => [a, b]).filter((p, i, all) => all.findIndex((q) => sameAt(p, q)) !== i)
  const sups = g.sups.map((x) => x.s.at)
  const out: Spot[] = []
  for (const seg of segs) {
    const [a, b] = seg
    const pts: Pt[] = []
    if (isV(seg)) for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y) + 1e-9; y++) pts.push(P(a.x, y))
    else for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x) + 1e-9; x++) pts.push(P(x, a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x)))
    for (const p of pts) {
      if (g.hinges.some((h) => dist(p, h) < 1 - 1e-9) || sups.some((s) => sameAt(s, p)) || corners.some((c) => sameAt(c, p))) continue
      if (out.some((o) => sameAt(o.at, p))) continue
      out.push({ at: p, seg })
    }
  }
  return out
}

// slanted: Stellen der schrägen Kräfte, tails: Anfänge ihrer Pfeile (etwa ein Rasterschritt längs der Kraft zurück; seit 3c-2a, damit
// sich Pfeile und Steigungsdreiecke zweier Kräfte nicht überdecken)
// Last mit ihrem Teil (0, 1 oder bei drei Teilen 2)
export type PlacedL = { readonly l: SLoad; readonly part: number; readonly span?: Side }
export type Placing = { readonly loads: PlacedL[]; readonly codes: string[]; readonly taken: Pt[]; readonly lines: { x1: number; x2: number; y: number }[]; fKs: number[]; readonly slanted: Pt[]; readonly tails: Pt[] }

export const fLabel = (k: number) => (k === 1 ? 'F' : `${k}F`)

// eine Last auf einem Teil (false, wenn kein Platz ist)
export function placeOne(geo: Rng, g: PlaceGeo, part: number, pl: Placing): boolean {
  const spots = spotsOf(g, part).filter(
    (s) => pl.taken.every((t) => dist(t, s.at) >= 1 - 1e-9) && pl.slanted.every((t) => dist(t, s.at) >= 2 - 1e-9) && pl.lines.every((l) => !(near(l.y, s.at.y) && s.at.x >= l.x1 - 1e-9 && s.at.x <= l.x2 + 1e-9)),
  )
  const hSegs = g.parts[part].filter(isH)
  const kinds: string[] = []
  if (spots.some((s) => isH(s.seg))) kinds.push('F', 'F', 'F')
  if (spots.some((s) => !isH(s.seg) && !isV(s.seg))) kinds.push('F', 'F')
  if (spots.some((s) => isV(s.seg))) kinds.push('H', 'H')
  // schräge Kräfte mit Steigungsdreieck auf waagrechten Stäben (seit Schritt 3c-2a doppelt so oft und schon ab 2a langen Stäben)
  if (spots.some((s) => isH(s.seg) && segLen(s.seg) >= 2)) kinds.push('Fs', 'Fs')
  if (spots.length > 0) kinds.push('M')
  if (hSegs.length > 0 && pl.lines.length === 0) kinds.push('q', 'q')
  if (kinds.length === 0) return false
  const kind = geo.pick(kinds)
  if (kind === 'q') {
    const seg = geo.pick(hSegs)
    const [a, b] = seg
    const x1 = Math.min(a.x, b.x)
    const x2 = Math.max(a.x, b.x)
    const y = a.y
    const triangle = geo.chance(0.35)
    const lens = (triangle ? [2, 3] : [1, 2, 3]).filter((l) => l <= x2 - x1)
    const starts: { s: number; l: number }[] = []
    for (const l of lens)
      for (let s = x1; s + l <= x2 + 1e-9; s++) {
        const e = s + l
        // nicht über ein Lager hinweg, mindestens a vom Gelenk, keine Einzellast darunter
        if (g.sups.some((x) => near(x.s.at.y, y) && x.s.at.x > s + 1e-9 && x.s.at.x < e - 1e-9)) continue
        if (g.hinges.some((h) => near(h.y, y) && h.x > s - 1 + 1e-9 && h.x < e + 1 - 1e-9)) continue
        if (pl.taken.some((t) => near(t.y, y) && t.x >= s - 1e-9 && t.x <= e + 1e-9)) continue
        // Platz für den Pfeil einer schrägen Kraft auf demselben Stab (wie umgekehrt in roomy)
        if (pl.slanted.some((t) => near(t.y, y) && t.x > s - 1.5 + 1e-9 && t.x < e + 1.5 - 1e-9)) continue
        starts.push({ s, l })
      }
    if (starts.length === 0) return false
    const { s, l } = geo.pick(starts)
    const shape = triangle ? geo.pick(['rise', 'fall'] as const) : 'rect'
    const k = geo.chance(0.8) ? 1 : 2
    pl.loads.push({ l: { kind: 'line', label: k === 1 ? 'q_0' : '2q_0', x1: s, x2: s + l, y, k: rat(k), shape }, part })
    pl.lines.push({ x1: s, x2: s + l, y })
    pl.codes.push(`${part}q${shape}${k}:${s}-${s + l}@${y}`)
    return true
  }
  const pool = spots.filter((s) => (kind === 'H' ? isV(s.seg) : kind === 'M' ? true : kind === 'Fs' ? isH(s.seg) && segLen(s.seg) >= 2 : !isV(s.seg)))
  // schräge Kräfte mit mehr Platz für ihren Pfeil mit Steigungsdreieck (über dem Stab): 2a von anderen Lasten, 1,5a von einer
  // Streckenlast auf demselben Stab; zu Lagern und Gelenk reicht a wie bei allen Lasten (bis Schritt 3c-1 auch dort 2a: dann kamen
  // schräge Kräfte fast nie vor)
  const roomy =
    kind === 'Fs'
      ? pool.filter((s) => pl.taken.every((t) => dist(t, s.at) >= 2 - 1e-9) && pl.lines.every((l) => !near(l.y, s.at.y) || s.at.x <= l.x1 - 1.5 + 1e-9 || s.at.x >= l.x2 + 1.5 - 1e-9))
      : pool
  if (roomy.length === 0) return false
  const spot = geo.pick(roomy)
  const at = spot.at
  pl.taken.push(at)
  if (kind === 'M') {
    const ccw = geo.chance(0.5)
    const k = geo.chance(0.8) ? 1 : 2
    pl.loads.push({ l: { kind: 'moment', label: k === 1 ? 'M_0' : '2M_0', at, mag: pShift(force('M', k), 1), ccw }, part })
    pl.codes.push(`${part}M${ccw ? '+' : '-'}${k}@${at.x},${at.y}`)
    return true
  }
  const k = pl.fKs.shift()
  if (k === undefined) return false
  let dir: SDir
  if (kind === 'H') dir = axis(geo.chance(0.5) ? 0 : 180)
  else if (kind === 'Fs') {
    const [h, v] = geo.pick([
      [3, 4],
      [4, 3],
    ] as const)
    const sx: 1 | -1 = geo.chance(0.5) ? 1 : -1
    // Anfang des Pfeils; laufen zwei schräge Kräfte aufeinander zu, zeigt die zweite in dieselbe Richtung wie die erste
    const tail = (d: SDir): Pt => P(at.x - 1.1 * ratToNumber(d.ux), at.y - 1.1 * ratToNumber(d.uy))
    const clear = (d: SDir) => pl.tails.every((t) => dist(t, tail(d)) >= 1.5 - 1e-9)
    dir = sloped(h, v, sx, -1)
    if (!clear(dir) && clear(sloped(h, v, sx === 1 ? -1 : 1, -1))) dir = sloped(h, v, sx === 1 ? -1 : 1, -1)
    pl.slanted.push(at)
    pl.tails.push(tail(dir))
  } else dir = axis(geo.chance(0.15) ? 90 : 270)
  pl.loads.push({ l: { kind: 'force', label: fLabel(k), at, mag: force('F', k), dir }, part })
  pl.codes.push(`${part}${kind}${Math.round(thetaOf(dir))}@${at.x},${at.y}`)
  return true
}

// Streckenlast über dem Gelenk (nur rechteckig): liegt das Gelenk auf einem waagrechten Stab, der auf beiden Seiten weitergeht
function placeSpan(geo: Rng, g: Geo, pl: Placing): boolean {
  const y = g.hinge.y
  const sideSeg = (k: Side) => g.parts[k].find((s) => isH(s) && (sameAt(s[0], g.hinge) || sameAt(s[1], g.hinge)))
  const s0 = sideSeg(0)
  const s1 = sideSeg(1)
  if (!s0 || !s1) return false
  const lefts = [1, 2].filter((l) => l <= segLen(s0))
  const rights = [1, 2].filter((l) => l <= segLen(s1))
  const opts: { a: number; b: number }[] = []
  for (const a of lefts)
    for (const b of rights) {
      const x1 = g.hinge.x - a
      const x2 = g.hinge.x + b
      if (g.sups.some((x) => near(x.s.at.y, y) && x.s.at.x > x1 + 1e-9 && x.s.at.x < x2 - 1e-9)) continue
      opts.push({ a, b })
    }
  if (opts.length === 0) return false
  const { a, b } = geo.pick(opts)
  const x1 = g.hinge.x - a
  const x2 = g.hinge.x + b
  const k = geo.chance(0.8) ? 1 : 2
  const label = k === 1 ? 'q_0' : '2q_0'
  pl.loads.push({ l: { kind: 'line', label, x1, x2: g.hinge.x, y, k: rat(k), shape: 'rect' }, part: 0, span: 0 })
  pl.loads.push({ l: { kind: 'line', label, x1: g.hinge.x, x2, y, k: rat(k), shape: 'rect' }, part: 1, span: 1 })
  pl.lines.push({ x1, x2, y })
  pl.codes.push(`span${k}:${x1}-${x2}`)
  return true
}

// zwei oder drei Lasten, jeder Teil mindestens eine (die Streckenlast über dem Gelenk zählt für beide)
function placeLoads(geo: Rng, g: Geo): Placing | null {
  const pl: Placing = { loads: [], codes: [], taken: [], lines: [], fKs: geo.shuffle([1, 2, 3]), slanted: [], tails: [] }
  const span = geo.chance(0.45) && placeSpan(geo, g, pl)
  const count = geo.pick([2, 2, 3])
  const order: Side[] = span ? [] : geo.shuffle([0, 1] as Side[])
  while (order.length + (span ? 1 : 0) < count) order.push(geo.chance(0.5) ? 0 : 1)
  for (const part of order) {
    let ok = false
    for (let i = 0; i < 6 && !ok; i++) ok = placeOne(geo, placeGeo(g), part, pl)
    if (!ok) return null
  }
  return pl
}

// ---------------------------------------------------------------- Szene

type LScene = {
  readonly plan: string
  readonly parts: readonly [readonly Seg[], readonly Seg[]]
  readonly hinge: Pt
  readonly sups: readonly LSup[]
  readonly loads: readonly LLoad[]
  // die ganze Streckenlast über dem Gelenk (Bild der Aufgabe), sonst null
  readonly span: SLine | null
  readonly form: string
}

// Richtung als Zahl (ohne Winkel im Bild: Steigungsdreiecke setzt decorate)
const numDir = (d: SDir): Direction => ({ theta: thetaOf(d), given: null })
export const ENV1: LetterEnv = { F: 1, G: 1, q: 1, M: 1, L: 1 }

export function jointOfSup(s: SSupport, into: number): Joint {
  if (s.kind === 'fest') return { ...jointOf('fest', s.at, axisDir(90), into, false), name: s.name }
  if (s.kind === 'einspannung') return { ...jointOf('einspannung', s.at, axisDir(90), into, false, { wall: s.wall }), name: s.name }
  if (s.kind === 'los') {
    const tilt = Math.round((Math.atan2(Math.abs(ratToNumber(s.dir.ux)), ratToNumber(s.dir.uy)) * 180) / Math.PI)
    return { ...jointOf('los', s.at, numDir(s.dir), into, false, { tilt }), name: s.name }
  }
  return { ...jointOf(s.kind, s.at, numDir(s.dir), into, false, { anchor: s.anchor }), name: s.name }
}

export function numLoad(l: SLoad): PLoad {
  if (l.kind === 'line') return { kind: 'line', name: l.label, x1: l.x1, x2: l.x2, y: l.y, q0: ratToNumber(l.k), shape: l.shape }
  if (l.kind === 'moment') return { kind: 'moment', name: l.label, at: l.at, m: pValue(l.mag, ENV1) * (l.ccw ? 1 : -1) }
  if (l.kind === 'rope') return { kind: 'rope', name: l.label, at: l.at, magnitude: pValue(l.mag, ENV1), dir: numDir(l.dir), pulley: l.pulley }
  return { kind: 'force', name: l.label, at: l.at, magnitude: pValue(l.mag, ENV1), dir: numDir(l.dir) }
}

// Richtung ins Teil hinein (Zeichnen der Lager): längs des Stabs, der am Lager endet
export function intoOf(parts: readonly (readonly Seg[])[], at: Pt): number {
  const seg = parts.flat().find(([a, b]) => sameAt(a, at) || sameAt(b, at))
  if (!seg) return 90
  const far = sameAt(seg[0], at) ? seg[1] : seg[0]
  return ((((Math.atan2(far.y - at.y, far.x - at.x) * 180) / Math.PI) % 360) + 360) % 360
}

// dasselbe Tragwerk mit Zahlen (F = q_0 = M_0 = 1, a = 1 m) für Abzählen, Freischneiden, Reihenfolge und Bilder
function numericScene(ls: LScene, rng: Rng): PartsScene | null {
  return partsSceneOf(
    rng,
    {
      plan: ls.plan,
      parts: ls.parts,
      hinge: ls.hinge,
      joints: ls.sups.map((x) => ({ joint: jointOfSup(x.s, intoOf(ls.parts, x.s.at)), part: x.part })),
      loads: ls.loads.map((x) => ({ load: numLoad(x.l), part: x.part as Side })),
    },
    () => ls.form,
  )
}

// ---------------------------------------------------------------- genau rechnen

export type LUnknown = { readonly u: SUnknown; readonly part: Side | null }

// Unbekannte mit Buchstaben, Namen wie im Modell mit Zahlen (gelenkTasks.ts): Lager, dann F_Gx, F_Gy
function letterUnknowns(ls: LScene): { readonly sups: readonly LUnknown[]; readonly gx: SUnknown; readonly gy: SUnknown } {
  const sups: LUnknown[] = []
  for (const x of ls.sups) for (const u of letterUnknownsOf({ shape: 'rahmen', members: [], supports: [x.s], loads: [], unit: UNIT, scale: ONE })) sups.push({ u, part: x.part })
  const g: SSupport = { kind: 'fest', name: 'G', at: ls.hinge }
  return { sups, gx: { kind: 'fx', name: 'F_{Gx}', at: ls.hinge, support: g }, gy: { kind: 'fy', name: 'F_{Gy}', at: ls.hinge, support: g } }
}

// Beitrag einer Unbekannten mit dem Wert 1 zu ΣF_x, ΣF_y und ΣM/a um den Ursprung
export function column(u: SUnknown): [Rational, Rational, Rational] {
  const x = Q(u.at.x)
  const y = Q(u.at.y)
  if (u.kind === 'fx') return [ONE, ZERO, ratNeg(y)]
  if (u.kind === 'fy') return [ZERO, ONE, x]
  if (u.kind === 'm') return [ZERO, ZERO, ONE]
  const d = u.dir!
  return [d.ux, d.uy, ratSub(ratMul(x, d.uy), ratMul(y, d.ux))]
}

// Gauß-Jordan mit Brüchen, rechts Terme; null, wenn das System nicht eindeutig lösbar ist
export function gaussPoly(A0: readonly (readonly Rational[])[], B0: readonly Poly[]): Poly[] | null {
  const n = A0.length
  const A = A0.map((r) => [...r])
  const B = [...B0]
  for (let c = 0; c < n; c++) {
    let p = c
    while (p < n && isZero(A[p][c])) p++
    if (p === n) return null
    ;[A[c], A[p]] = [A[p], A[c]]
    ;[B[c], B[p]] = [B[p], B[c]]
    for (let r = 0; r < n; r++) {
      if (r === c || isZero(A[r][c])) continue
      const k = ratDiv(A[r][c], A[c][c])
      A[r] = A[r].map((v, j) => ratSub(v, ratMul(k, A[c][j])))
      B[r] = pSub(B[r], pScale(B[c], k))
    }
  }
  return B.map((b, i) => pScale(b, ratDiv(ONE, A[i][i])))
}

export const FRAME0: SFrame = { shape: 'rahmen', members: [], supports: [], loads: [], unit: UNIT, scale: ONE }

// sechs Gleichungen (je Teil ΣF_x, ΣF_y, ΣM/a um den Ursprung); Gelenkkräfte positiv am Teil positive, am anderen gegengleich
function solveLetters(ls: LScene, positive: Side): Map<string, Poly> | null {
  const { sups, gx, gy } = letterUnknowns(ls)
  const cols: { readonly u: SUnknown; readonly col: Rational[] }[] = []
  for (const { u, part } of sups) {
    const c = column(u)
    const col = [ZERO, ZERO, ZERO, ZERO, ZERO, ZERO]
    for (let r = 0; r < 3; r++) col[3 * part! + r] = c[r]
    cols.push({ u, col })
  }
  for (const u of [gx, gy]) {
    const c = column(u)
    const col = [ZERO, ZERO, ZERO, ZERO, ZERO, ZERO]
    for (let r = 0; r < 3; r++) {
      col[3 * positive + r] = c[r]
      col[3 * otherSide(positive) + r] = ratNeg(c[r])
    }
    cols.push({ u, col })
  }
  if (cols.length !== 6) return null
  const B: Poly[] = [ZERO_POLY, ZERO_POLY, ZERO_POLY, ZERO_POLY, ZERO_POLY, ZERO_POLY]
  for (const { l, part } of ls.loads) {
    const a = act(FRAME0, l)
    const m = pAdd(pShift(pScale(a.fy, a.x), 1), pShift(pScale(a.fx, ratNeg(a.y)), 1), a.m)
    const k = part as Side
    B[3 * k] = pSub(B[3 * k], a.fx)
    B[3 * k + 1] = pSub(B[3 * k + 1], a.fy)
    B[3 * k + 2] = pSub(B[3 * k + 2], pShift(m, -1))
  }
  const A = [0, 1, 2, 3, 4, 5].map((r) => cols.map((c) => c.col[r]))
  const sol = gaussPoly(A, B)
  if (!sol) return null
  return new Map(cols.map((c, i) => [c.u.name, c.u.kind === 'm' ? pShift(sol[i], 1) : sol[i]]))
}

// ---------------------------------------------------------------- Modell mit Buchstaben

export type LModel = {
  readonly ls: LScene
  // Teil, an dem die Gelenkkräfte in positive Achsrichtung zeigen
  readonly positive: Side
  readonly sups: readonly LUnknown[]
  // weitere Verbindung zwischen den Teilen (Seil der Stehleiter, Schritt 3c-2a): je Teil eine Unbekannte mit demselben Namen, an
  // ihrem Ende und zum anderen Teil hin gerichtet; am Ganzen heben sie sich auf
  readonly inner: readonly { readonly u: SUnknown; readonly part: Side }[]
  readonly gx: SUnknown
  readonly gy: SUnknown
  readonly values: ReadonlyMap<string, Poly>
}

const isForceU = (u: SUnknown) => u.kind !== 'm'
// Name des Gelenks im Modell (G; am eingehängten dritten Teil H, Schritt 3c-2b)
const hingeName = (lm: LModel) => lm.gx.support.name

export function unknownsAtL(lm: LModel, body: Body): { readonly u: SUnknown; readonly s: 1 | -1 }[] {
  const out: { u: SUnknown; s: 1 | -1 }[] = []
  for (const { u, part } of lm.sups) if (body === 'ganz' || body === part) out.push({ u, s: 1 })
  if (body !== 'ganz') {
    for (const { u, part } of lm.inner) if (part === body) out.push({ u, s: 1 })
    const s = lm.positive === body ? 1 : -1
    out.push({ u: lm.gx, s }, { u: lm.gy, s })
  }
  return out
}

const bodyLoadsL = (lm: LModel, body: Body): SLoad[] => lm.ls.loads.filter((x) => body === 'ganz' || x.part === body).map((x) => x.l)

// bekannte Größe als Last mit ihrem Term; in der Gleichung steht sie beim Namen (known), eingesetzt wird beim Auflösen
function knownLoad(u: SUnknown, s: 1 | -1, v: Poly): SLoad {
  if (u.kind === 'm') return { kind: 'moment', label: u.name, at: u.at, mag: v, ccw: s > 0, known: true }
  if (u.kind === 'fx') return { kind: 'force', label: u.name, at: u.at, mag: v, dir: axis(s > 0 ? 0 : 180), known: true }
  if (u.kind === 'fy') return { kind: 'force', label: u.name, at: u.at, mag: v, dir: axis(s > 0 ? 90 : 270), known: true }
  const d = u.dir!
  return { kind: 'force', label: u.name, at: u.at, mag: v, dir: s > 0 ? d : { ...d, ux: ratNeg(d.ux), uy: ratNeg(d.uy) }, known: true }
}

// Beitrag einer bekannten Größe mit dem Wert 1 zur Momentensumme um p (Hebelarm in a; ein Moment zählt 1)
function knownCoef(u: SUnknown, s: 1 | -1, p: Pt): Rational {
  if (u.kind === 'm') return rat(s)
  const ts = loadTerms(FRAME0, knownLoad(u, s, force('F', 1)), 0, p)
  return ts.reduce((acc, t) => (t.kind === 'load' ? ratAdd(acc, ratMul(rat(t.sign), ratMul(t.lever, t.frac))) : acc), ZERO)
}

export type Dep = { readonly name: string; readonly slope: Rational; readonly pow: number }

type MomentEqL = { readonly eq: LTerm[]; readonly f: SFrame; readonly inserted: SUnknown[]; readonly deps: readonly { readonly u: SUnknown; readonly c: Rational }[] }

// Momentengleichung: offene Unbekannte (Gelenkkräfte am anderen Teil mit Minus), dann die Lasten des Körpers, dann die
// eingesetzten bekannten Größen
function momentEqL(lm: LModel, spec: MomentSpec, known: ReadonlyMap<string, Poly>): MomentEqL {
  const loads: SLoad[] = [...bodyLoadsL(lm, spec.body)]
  const inserted: SUnknown[] = []
  const deps: { u: SUnknown; c: Rational }[] = []
  const open: LTerm[] = []
  const p = spec.about.at
  for (const { u, s } of unknownsAtL(lm, spec.body)) {
    const v = known.get(u.name)
    if (v !== undefined) {
      const c = knownCoef(u, s, p)
      if (isZero(c)) continue
      deps.push({ u, c })
      if (!pIsZero(v)) {
        loads.push(knownLoad(u, s, v))
        inserted.push(u)
      }
      continue
    }
    for (const t of unknownTerms(FRAME0, u, p)) open.push(s < 0 && t.kind === 'unknown' ? { ...t, sign: (t.sign * -1) as 1 | -1 } : t)
  }
  const f: SFrame = { ...FRAME0, loads }
  return { eq: [...open, ...loads.flatMap((l, i) => loadTerms(f, l, i, p))], f, inserted, deps }
}

// Folgefehler aus einer Momentengleichung: d(Ergebnis)/d(eingesetzte Größe), mit Länge hoch pow (Moment ↔ Kraft)
function momentDeps(me: MomentEqL, target: SUnknown): Dep[] {
  const coef = me.eq.reduce((acc, t) => ratAdd(acc, coefOf(t)), ZERO)
  return me.deps.map((d) => ({ name: d.u.name, slope: ratDiv(ratNeg(d.c), coef), pow: (isForceU(d.u) ? 1 : 0) - (isForceU(target) ? 1 : 0) }))
}

// Kräftesumme: Glied mit Vorzeichen, Term und Anteil (Steigungsdreieck); known: eingesetzte Größe, load: Nummer der Last
type STerm = { readonly sign: 1 | -1; readonly mag: Poly; readonly frac: Rational; readonly known?: SUnknown; readonly load?: number }
type SumEqL = { readonly target: SUnknown; readonly k: Rational; readonly terms: STerm[]; readonly deps: readonly { readonly u: SUnknown; readonly k: Rational }[] }

const sValue = (t: STerm) => pScale(t.mag, ratMul(rat(t.sign), t.frac))

export function compOf(u: SUnknown, ax: 'x' | 'y'): Rational {
  if (u.kind === 'm') return ZERO
  if (u.kind === 'fx') return ax === 'x' ? ONE : ZERO
  if (u.kind === 'fy') return ax === 'y' ? ONE : ZERO
  return ax === 'x' ? u.dir!.ux : u.dir!.uy
}

export function sumEqL(lm: LModel, body: Body, ax: 'x' | 'y', target: SUnknown, known: ReadonlyMap<string, Poly>): SumEqL {
  let k: Rational | null = null
  const terms: STerm[] = []
  const deps: { u: SUnknown; k: Rational }[] = []
  for (const { u, s } of unknownsAtL(lm, body)) {
    const c = ratMul(compOf(u, ax), rat(s))
    if (isZero(c)) continue
    if (u.name === target.name) {
      k = c
      continue
    }
    const v = known.get(u.name)
    if (v === undefined) throw new Error(`Summe mit zwei Unbekannten: ${u.name}`)
    deps.push({ u, k: c })
    if (!pIsZero(v)) terms.push({ sign: sgn(c), mag: v, frac: ratAbs(c), known: u })
  }
  lm.ls.loads.forEach((x, i) => {
    if (body !== 'ganz' && x.part !== body) return
    const l = x.l
    if (l.kind === 'moment') return
    if (l.kind === 'line') {
      if (ax === 'y') terms.push({ sign: -1, mag: lineRes(FRAME0, l).force, frac: ONE, load: i })
      return
    }
    const c = ax === 'x' ? l.dir.ux : l.dir.uy
    if (!isZero(c)) terms.push({ sign: sgn(c), mag: l.mag, frac: ratAbs(c), load: i })
  })
  if (!k) throw new Error(`${target.name} nicht in der Summe`)
  return { target, k, terms, deps }
}

export const solveSum = (e: SumEqL, terms: readonly STerm[] = e.terms): Poly => pScale(pAdd(...terms.map(sValue)), ratDiv(rat(-1), e.k))
export const sumDeps = (e: SumEqL): Dep[] => e.deps.map((d) => ({ name: d.u.name, slope: ratDiv(ratNeg(d.k), e.k), pow: 0 }))

function sumTex(e: SumEqL, terms: readonly STerm[] = e.terms): string {
  const kk = ratAbs(e.k)
  const head = `${ratSign(e.k) < 0 ? '{-}' : ''}${e.target.name}${ratEq(kk, ONE) ? '' : `\\cdot ${fracTex(kk)}`}`
  const rest = terms.map((t) => `${t.sign < 0 ? ' - ' : ' + '}${t.known ? pFactorTex(t.mag, UNIT) : pTex(t.mag, UNIT, true)}${ratEq(t.frac, ONE) ? '' : `\\cdot ${fracTex(t.frac)}`}`).join('')
  return `${head}${rest} = 0`
}

// falsche Werte einer Kräftesumme aus typischen Fehlern (wie Stufe 4); special: zur Aufgabe passende zuerst
function sumWrongs(e: SumEqL, ax: 'x' | 'y', rng: Rng): { readonly special: Wrong[]; readonly general: Wrong[]; readonly extra: Wrong[] } {
  const special: Wrong[] = []
  const general: Wrong[] = []
  const w = (terms: readonly STerm[], rule: string): Wrong => ({ content: '', rule, value: solveSum(e, terms) })
  const ts = e.terms
  const slanted = (t: STerm) => !ratEq(t.frac, ONE)
  for (const i of rng.shuffle(ts.map((_, k) => k))) {
    const t = ts[i]
    if (t.known && slanted(t)) {
      special.push(w(ax === 'y' ? ts.map((x, k) => (k === i ? { ...x, frac: ONE } : x)) : ts.filter((_, k) => k !== i), 'tm-lager-senkrecht'))
      break
    }
  }
  for (const i of rng.shuffle(ts.map((_, k) => k))) {
    if (slanted(ts[i])) {
      special.push(w(ts.map((x, k) => (k === i ? { ...x, frac: ratSub(rat(7, 5), x.frac) } : x)), 'tm-komponenten-vertauscht'))
      break
    }
  }
  const loadIdx = ts.map((_, k) => k).filter((k) => ts[k].load !== undefined)
  const drop = (i: number) => w(ts.filter((_, k) => k !== i), ax === 'x' && slanted(ts[i]) ? 'tm-fx-vergessen' : 'tm-last-vergessen')
  const tilt = (i: number) => w(ts.map((x, k) => (k === i ? { ...x, frac: ONE } : x)), 'tm-nicht-zerlegt')
  for (const i of rng.shuffle(loadIdx)) {
    general.push(drop(i))
    break
  }
  if (ax === 'y')
    for (const i of rng.shuffle(loadIdx))
      if (slanted(ts[i])) {
        general.push(tilt(i))
        break
      }
  const knownIdx = ts.map((_, k) => k).filter((k) => ts[k].known !== undefined)
  for (const i of rng.shuffle(knownIdx)) {
    general.push(w(ts.map((x, k) => (k === i ? { ...x, sign: (x.sign * -1) as 1 | -1 } : x)), 'tm-fy-vorzeichen'))
    break
  }
  const forget = (i: number) => w(ts.filter((_, k) => k !== i), 'tm-last-vergessen')
  for (const i of rng.shuffle(knownIdx)) {
    general.push(forget(i))
    break
  }
  const v = solveSum(e)
  if (!pIsZero(v)) general.push({ content: '', rule: 'tm-aufloesen', value: pNeg(v) })
  const extra = [...loadIdx.flatMap((i) => [drop(i), ...(ax === 'y' && slanted(ts[i]) ? [tilt(i)] : [])]), ...knownIdx.map(forget)]
  return { special, general, extra }
}

// ---------------------------------------------------------------- Schritte

const knownText = (us: readonly SUnknown[], known: ReadonlyMap<string, Poly>) =>
  us.length === 0 ? '' : ` Setze ${listText(us.map((u) => T`$${u.name} = ${pTex(known.get(u.name)!, UNIT)}$`))} ein.`
// in der Momentengleichung bleiben schon bekannte Größen beim Namen (kürzer als ihr Term in Klammern, Schritt 3c-1)
const knownNames = (us: readonly SUnknown[]) =>
  us.length === 0 ? '' : us.length === 1 ? T` $${us[0].name}$ kennst du schon, es bleibt beim Namen stehen.` : T` ${listText(us.map((u) => `$${u.name}$`))} kennst du schon, sie bleiben beim Namen stehen.`

// Streckenlast über dem Gelenk: erst teilen, dann je Teil ersetzen
function spanStep(ls: LScene, rng: Rng): GuidedStep | null {
  const whole = ls.span!
  const pieces = ls.loads.filter((x) => x.span !== undefined).sort((a, b) => a.span! - b.span!)
  if (pieces.length !== 2) return null
  const [r0, r1] = pieces.map((x) => lineRes(FRAME0, x.l as SLine))
  const all = lineRes(FRAME0, whole)
  const xL = (x: Rational) => (isZero(x) ? '0' : lenTex(x, UNIT))
  const two = (a: Poly, xa: Rational, b: Poly, xb: Rational) => T`links $F_{q1} = ${pTex(a, UNIT)}$ bei $x = ${xL(xa)}$, rechts $F_{q2} = ${pTex(b, UNIT)}$ bei $x = ${xL(xb)}$`
  const one = (side: string) => T`$F_q = ${pTex(all.force, UNIT)}$ bei $x = ${xL(all.x)}$, ganz am ${side} Teil`
  const g = Q(ls.hinge.x)
  // q_0 selbst als Kraft genommen (ohne die Länge des Stücks)
  const bare = pShift(force('q', whole.k), -1)
  // die ganze Ersatzkraft sitzt an dem Teil, über dem ihre Mitte liegt (genau über dem Gelenk: Zufall); der Zufall wird immer
  // gezogen, damit die Nummern dieselben Aufgaben bleiben
  const coin = rng.chance(0.5)
  const side = ratSign(ratSub(all.x, g)) < 0 ? 'linken' : ratSign(ratSub(all.x, g)) > 0 ? 'rechten' : coin ? 'linken' : 'rechten'
  const wrongs: Wrong[] = [
    { content: one(side), rule: 'tm-frei-strecke-gelenk' },
    ...rng.shuffle<Wrong>([
      // Stücke richtig, Ersatzkräfte aber am Rand: im Gelenk bzw. an den äußeren Enden der Last
      { content: two(r0.force, g, r1.force, g), rule: 'tm-strecke-ort' },
      { content: two(bare, r0.x, bare, r1.x), rule: 'tm-strecke-q0' },
      { content: two(r0.force, Q(whole.x1), r1.force, Q(whole.x2)), rule: 'tm-strecke-ort' },
    ]),
  ]
  const choices = options(rng, two(r0.force, r0.x, r1.force, r1.x), wrongs)
  if (!choices) return null
  const l0 = ratSub(g, Q(whole.x1))
  const l1 = ratSub(Q(whole.x2), g)
  return {
    id: 'ersatz',
    title: 'Streckenlast über dem Gelenk',
    question: T`Die Streckenlast reicht über das Gelenk. Wie ersetzt du sie für die Rechnung an den getrennten Teilen? ($x$ vom linken Ende)`,
    choices,
    hint: 'Erst im Gelenk teilen: Jeder Teil bekommt sein Stück der Streckenlast und dafür eine eigene Ersatzkraft in der Mitte seines Stücks.',
    explanation: {
      detailed: T`Links vom Gelenk ist die Streckenlast ${T`$${lenTex(l0, UNIT)}$`} lang, rechts ${T`$${lenTex(l1, UNIT)}$`}: $F_{q1} = ${whole.label}\cdot ${lenTex(l0, UNIT)} = ${pTex(r0.force, UNIT)}$ in der Mitte des linken Stücks ($x = ${xL(r0.x)}$), $F_{q2} = ${whole.label}\cdot ${lenTex(l1, UNIT)} = ${pTex(r1.force, UNIT)}$ in der Mitte des rechten ($x = ${xL(r1.x)}$). Am ganzen Tragwerk dürftest du sie zu $F_q = ${pTex(all.force, UNIT)}$ zusammenfassen, an den getrennten Teilen nur Stück für Stück.`,
      short: two(r0.force, r0.x, r1.force, r1.x),
    },
    established: [T`F_{q1} = ${pTex(r0.force, UNIT)},\ x_{q1} = ${xL(r0.x)}`, T`F_{q2} = ${pTex(r1.force, UNIT)},\ x_{q2} = ${xL(r1.x)}`],
    cards: [CARD_STRECKE, CARD_GELENKE_DREI, CARD_BUCHSTABEN],
  }
}

function equationCards(lm: LModel, loads: readonly SLoad[], target: SUnknown | null): string[] {
  const cards = [CARD_MOMENT, CARD_MEHRTEILIG, CARD_BUCHSTABEN]
  if (lm.ls.parts.flat().some(([a, b]) => !near(a.y, 0) || !near(b.y, 0))) cards.push(CARD_RAHMEN)
  if (target && target.kind === 'along' && target.dir!.slope) cards.push(CARD_SCHRAEGES_LAGER)
  if (loads.some((l) => l.kind === 'force' && l.dir.slope !== null)) cards.push(CARD_SCHRAEG)
  return cards
}

function momentStep(lm: LModel, spec: MomentSpec, me: MomentEqL, target: SUnknown, wrongs: readonly Wrong[], correctValue: Poly | undefined, rng: Rng, id: string): GuidedStep | null {
  const choices = options(rng, `$${eqTex(me.eq, UNIT)}$`, wrongs, correctValue)
  if (!choices) return null
  const p = spec.about.name
  const part = spec.body !== 'ganz'
  const hn = hingeName(lm)
  const notes: string[] = []
  if (me.f.loads.some((l) => l.kind === 'line')) notes.push('Die Streckenlast steht mit ihrer Ersatzkraft da.')
  if (me.inserted.length > 0) notes.push('Schon bekannte Größen stehen beim Namen da; eingesetzt wird beim Auflösen.')
  const extra = notes.length > 0 ? ` ${notes.join(' ')}` : ''
  return {
    id,
    title: 'Gleichung aufstellen',
    question: T`Welche Gleichung ist $\sum M^{(${p})} = 0$ ${where(spec.body)}?${knownNames(me.inserted)} ${SIGN_NOTE}`,
    choices,
    hint: part
      ? T`Am getrennten Teil zählen nur seine eigenen Lasten und Lagerkräfte; die Gelenkkräfte gehen durch $${hn}$. Jeder Anteil mal seinem Hebelarm zu $${p}$, gegen den Uhrzeigersinn positiv. Einheitenprobe: Jedes Glied ist Kraft mal Länge.`
      : T`Am ganzen Tragwerk zählen alle Lasten und Lagerkräfte, die Gelenkkräfte nicht (sie heben sich auf). Jeder Anteil mal seinem Hebelarm zu $${p}$, gegen den Uhrzeigersinn positiv. Einheitenprobe: Jedes Glied ist Kraft mal Länge.`,
    explanation: {
      detailed: T`${part ? `Nur was am ${sideWord(spec.body as Side)} Teil angreift; die Gelenkkräfte gehen durch $${hn}$ und fallen heraus.` : 'Alles, was am Tragwerk angreift; die Gelenkkräfte heben sich am Ganzen auf.'} Senkrechte Anteile zählen mit ihrem waagrechten Abstand zu $${p}$, waagrechte mit dem Höhenunterschied; gegen den Uhrzeigersinn ist positiv. Jedes Glied hat die Einheit eines Moments, etwa $F a$ oder $q_0\,a^2$.${extra}`,
      short: T`Um $${p}$ ${where(spec.body)}, jeder Anteil mal Hebelarm.`,
    },
    established: T`${bodyTag(spec.body)}\ ${lead(eqTex(me.eq, UNIT))}`,
    cards: equationCards(lm, me.f.loads, target),
  }
}

// falsch: am getrennten Teil eine Last des anderen Teils mitgerechnet
function foreignWrong(lm: LModel, spec: MomentSpec, eq: readonly LTerm[], isM: boolean, rng: Rng): Wrong | null {
  if (spec.body === 'ganz') return null
  const other = otherSide(spec.body)
  for (const x of rng.shuffle(lm.ls.loads.filter((y) => y.part === other && y.span === undefined))) {
    const ts = loadTerms(FRAME0, x.l, -1, spec.about.at)
    if (ts.length === 0) continue
    const terms = [...eq, ...ts]
    return { content: `$${eqTex(terms, UNIT)}$`, rule: 'tm-gelenk-fremde-last', value: solveTerms(terms, isM) ?? undefined, terms }
  }
  return null
}

// Kontext für die falschen Gleichungen aus letterTasks.ts: q = Punkt, von dem aus man den Hebelarm fälschlich misst
function ctxOf(lm: LModel, spec: MomentSpec, me: MomentEqL, target: SUnknown): Ctx {
  return {
    f: me.f,
    unknowns: [target],
    values: lm.values,
    target,
    p: spec.about,
    q: target.kind === 'm' ? { name: hingeName(lm), at: lm.ls.hinge } : { name: target.support.name, at: target.at },
    clamp: target.kind === 'm',
  }
}

export function sumStep(e: SumEqL, ax: 'x' | 'y', rng: Rng): { readonly step: GuidedStep; readonly wrongs: readonly Wrong[] } | null {
  const u = e.target
  const value = solveSum(e)
  const fmt = (v: Poly) => `$${u.name} = ${pTex(v, UNIT)}$`
  const { special, general, extra } = sumWrongs(e, ax, rng)
  const all = [...rng.shuffle(special).slice(0, 2), ...rng.shuffle(general), ...special.slice(2)].map((x) => ({ ...x, content: fmt(x.value!) }))
  const choices = options(rng, fmt(value), all, value)
  if (!choices) return null
  const tex = sumTex(e)
  const known = e.terms.filter((t) => t.known).map((t) => t.known!)
  const insert = known.length > 0 ? ` Setze ${listText(known.map((k) => `$${k.name}$`))} mit Vorzeichen ein.` : ''
  return {
    step: {
      id: `f${ax}`,
      title: ax === 'x' ? 'Waagrechte Kräfte' : 'Senkrechte Kräfte',
      question: T`Aus $\sum F_${ax} = 0$ am ganzen Tragwerk: Wie groß ist $${u.name}$?${insert}`,
      choices,
      hint:
        ax === 'x'
          ? 'Alle waagrechten Anteile am ganzen Tragwerk, nach rechts positiv; die Gelenkkräfte heben sich auf. Schräge Kräfte und schräge Lagerkräfte zählen mit ihrem waagrechten Anteil (Steigungsdreieck, schräge Seite 5).'
          : 'Alle senkrechten Anteile am ganzen Tragwerk, nach oben positiv; die Gelenkkräfte heben sich auf. Eine Streckenlast zählt mit ihrer Ersatzkraft, schräge Kräfte mit ihrem senkrechten Anteil.',
      explanation: { detailed: T`$${tex}$, also $${u.name} = ${pTex(value, UNIT)}$.`, short: T`$${u.name} = ${pTex(value, UNIT)}$` },
      established: [T`\text{ganz:}\ ${tex}`, `${u.name} = ${pTex(value, UNIT)}`],
      cards: [CARD_GLEICHGEWICHT, CARD_BUCHSTABEN, ...(e.terms.some((t) => !ratEq(t.frac, ONE)) || !ratEq(ratAbs(e.k), ONE) ? [CARD_SCHRAEG] : [])],
    },
    wrongs: [...special, ...general, ...extra],
  }
}

// Gelenkkräfte am Teil, an dem sie gegengleich wirken
export function hingeStep(lm: LModel, body: Side, known: ReadonlyMap<string, Poly>, rng: Rng): { readonly step: GuidedStep; readonly ex: SumEqL; readonly ey: SumEqL; readonly wx: readonly Wrong[]; readonly wy: readonly Wrong[] } | null {
  const ex = sumEqL(lm, body, 'x', lm.gx, known)
  const ey = sumEqL(lm, body, 'y', lm.gy, known)
  const gx = solveSum(ex)
  const gy = solveSum(ey)
  const nx = lm.gx.name
  const ny = lm.gy.name
  const fmt = (x: Poly, y: Poly) => T`$${nx} = ${pTex(x, UNIT)},\ ${ny} = ${pTex(y, UNIT)}$`
  const wrongs: Wrong[] = [{ content: fmt(pNeg(gx), pNeg(gy)), rule: 'tm-frei-gleich' }]
  const sx = sumWrongs(ex, 'x', rng)
  const sy = sumWrongs(ey, 'y', rng)
  const fromY = [...sy.special, ...sy.general].filter((w) => w.rule !== 'tm-aufloesen')
  const fromX = [...sx.special, ...sx.general].filter((w) => w.rule !== 'tm-aufloesen')
  for (const w of rng.shuffle(fromY).slice(0, 2)) wrongs.push({ content: fmt(gx, w.value!), rule: w.rule })
  for (const w of rng.shuffle(fromX).slice(0, 1)) wrongs.push({ content: fmt(w.value!, gy), rule: w.rule })
  if (!pIsZero(gx) || !pIsZero(gy)) wrongs.push({ content: fmt(ZERO_POLY, ZERO_POLY), rule: 'tm-gelenk-fremde-last' })
  const choices = options(rng, fmt(gx, gy), [wrongs[0], ...rng.shuffle(wrongs.slice(1))])
  if (!choices) return null
  const side = sideWord(body)
  const tag = side === 'linken' ? 'links' : 'rechts'
  return {
    step: {
      id: 'gelenk',
      title: 'Gelenkkräfte',
      question: T`Wie groß sind die Gelenkkräfte? Rechne am ${side} Teil, an dem $${nx}$ und $${ny}$ gegengleich wirken.`,
      choices,
      hint: T`Am ${side} Teil zeigen die Gelenkkräfte entgegen den positiven Achsen: In den Summen stehen sie mit Minus. Dazu nur die Lasten und Lagerkräfte dieses Teils.`,
      explanation: {
        detailed: T`Am ${side} Teil: $\sum F_x = 0\colon\ ${sumTex(ex)}$ und $\sum F_y = 0\colon\ ${sumTex(ey)}$. Also $${nx} = ${pTex(gx, UNIT)}$ und $${ny} = ${pTex(gy, UNIT)}$, beide am ${sideWord(lm.positive)} Teil in positiver Achsrichtung angenommen.`,
        short: fmt(gx, gy),
      },
      established: [T`\text{${tag}:}\ ${sumTex(ex)}`, T`\text{${tag}:}\ ${sumTex(ey)}`, T`${nx} = ${pTex(gx, UNIT)},\ ${ny} = ${pTex(gy, UNIT)}`],
      cards: [CARD_MEHRTEILIG, CARD_GELENK, CARD_GLEICHGEWICHT, CARD_BUCHSTABEN],
    },
    ex,
    ey,
    // „gleich gerichtet“ zuerst: Bei gleichem Wert gewinnt im freien Modus der erste Fehler
    wx: [{ content: '', rule: 'tm-frei-gleich', value: pNeg(gx) }, ...sx.special, ...sx.general, ...sx.extra],
    wy: [{ content: '', rule: 'tm-frei-gleich', value: pNeg(gy) }, ...sy.special, ...sy.general, ...sy.extra],
  }
}

// zwei Gleichungen mit zwei Unbekannten (Cramer, Beiwerte Brüche, rechts Terme); null, wenn nicht eindeutig
function solveTwo(eqs: readonly (readonly LTerm[])[], names: readonly [string, string]): [Poly, Poly] | null {
  const row = (eq: readonly LTerm[]) => {
    const c = names.map((n) => eq.reduce((acc, t) => (t.kind === 'unknown' && t.name === n ? ratAdd(acc, coefOf(t)) : acc), ZERO))
    return { a: c[0], b: c[1], r: pNeg(pAdd(...eq.map(termValue))) }
  }
  const [p, q] = eqs.map(row)
  const det = ratSub(ratMul(p.a, q.b), ratMul(p.b, q.a))
  if (isZero(det)) return null
  const x = pScale(pSub(pScale(p.r, q.b), pScale(q.r, p.b)), ratDiv(ONE, det))
  const y = pScale(pSub(pScale(q.r, p.a), pScale(p.r, q.a)), ratDiv(ONE, det))
  // Momente geteilt durch Hebelarme in a: Kräfte
  return [pShift(x, -1), pShift(y, -1)]
}

// Probe am Teil, an dem noch keine Momentengleichung gerechnet ist, um eines seiner Lager (wie Stufe 4); mit den Ergebnissen
// heben sich die Glieder jedes Buchstabens genau weg
export function probeStep(lm: LModel, used: readonly EqSpec[], rng: Rng): GuidedStep | null {
  const partEq = used.find((s) => s.kind === 'M' && s.body !== 'ganz')
  if (!partEq || partEq.body === 'ganz') return null
  const k = otherSide(partEq.body)
  const own = unknownsAtL(lm, k)
  const score = (p: Pt) =>
    [lm.gx, lm.gy].filter((u) => !pIsZero(lm.values.get(u.name)!) && unknownTerms(FRAME0, u, p).length > 0).length * 10 + own.filter(({ u }) => unknownTerms(FRAME0, u, p).length === 0).length
  const cand = lm.sups
    .filter((s) => s.part === k)
    .map((s) => s.u.support)
    .filter((s, i, all) => all.indexOf(s) === i)
    .sort((a, b) => score(b.at) - score(a.at) || a.name.localeCompare(b.name))[0]
  if (!cand) return null
  const q: Point = { name: cand.name, at: cand.at }
  const spec: MomentSpec = { body: k, kind: 'M', about: q }
  if (used.some((s) => sameSpec(s, spec))) return null
  const choices = options(
    rng,
    eqLabel(spec),
    rng.shuffle(used.map((s) => ({ content: eqLabel(s), rule: 'tm-probe-gleiche' }))),
  )
  if (!choices) return null
  const terms: LTerm[] = []
  for (const { u, s } of own) for (const t of unknownTerms(FRAME0, u, q.at)) terms.push(s < 0 && t.kind === 'unknown' ? { ...t, sign: (t.sign * -1) as 1 | -1 } : t)
  const loads = bodyLoadsL(lm, k)
  const f: SFrame = { ...FRAME0, loads }
  loads.forEach((l, i) => terms.push(...loadTerms(f, l, i, q.at)))
  // eingesetzt: genau null
  let total: Poly = ZERO_POLY
  for (const t of terms) {
    if (t.kind === 'unknown') {
      const v = lm.values.get(t.name)!
      total = pAdd(total, t.moment ? pScale(v, rat(t.sign)) : pShift(pScale(v, ratMul(rat(t.sign), ratMul(t.lever, t.frac))), 1))
    } else total = pAdd(total, termValue(t))
  }
  if (!pIsZero(total)) throw new Error('Probe geht nicht auf')
  const parts = terms.map((t, i) => termTex(t, i === 0, UNIT))
  const rows: string[] = []
  for (let i = 0; i < parts.length; i += 3) rows.push(parts.slice(i, i + 3).join(''))
  rows[rows.length - 1] += ' = 0'
  const side = sideWord(k)
  return {
    id: 'probe',
    title: 'Probe',
    question: 'Prüfe deine Ergebnisse mit einer Gleichung, die du noch nicht benutzt hast. Welche?',
    choices,
    hint: 'Eine Gleichung, die du schon benutzt hast, geht mit deinen Ergebnissen immer auf und prüft nichts. Am ganzen Tragwerk hast du schon drei Gleichungen gerechnet; jede weitere dort folgt aus ihnen. Nimm den Teil, an dem du noch keine Momentengleichung gerechnet hast.',
    explanation: {
      detailed: T`Am ${side} Teil hast du noch keine Momentengleichung gerechnet: um $${q.name}$ ist $${parts.join('')} = 0$. Setzt du deine Ergebnisse ein, heben sich die Glieder jedes Buchstabens genau weg: $0 = 0$. Die Momente am ganzen Tragwerk prüften hier nur, was du am Ganzen gerechnet hast, nicht die Gleichung am Teil.`,
      short: `Neue Momentengleichung am ${side} Teil.`,
    },
    established: [T`${bodyTag(k)}\ \sum M^{(${q.name})}\colon\ ${lead(rows[0])}`, ...rows.slice(1).map((r) => T`\qquad ${lead(r.trimStart())}`), T`\text{eingesetzt: } 0 = 0\ \checkmark`],
    cards: [CARD_GLEICHGEWICHT, CARD_MEHRTEILIG, CARD_BUCHSTABEN],
  }
}

// Momentengleichung um einen Punkt an einem Körper und Auflösen nach u (Schritte momente-n und wert-n): falsche Gleichungen aus
// typischen Fehlern, am getrennten Teil auch eine Last des anderen Teils; beim Auflösen werden die bekannten Größen eingesetzt
export function momentSteps(
  lm: LModel,
  spec: MomentSpec,
  u: SUnknown,
  known: ReadonlyMap<string, Poly>,
  rng: Rng,
  n: number,
): { readonly steps: readonly GuidedStep[]; readonly answer: LetterAnswer; readonly deps: readonly Dep[] } | null {
  const isM = u.kind === 'm'
  const me = momentEqL(lm, spec, known)
  const value = solveTerms(me.eq, isM)
  if (!value || !pEq(value, lm.values.get(u.name)!)) throw new Error(`Momentengleichung passt nicht: ${u.name}`)
  const c = ctxOf(lm, spec, me, u)
  const fw = foreignWrong(lm, spec, me.eq, isM, rng)
  const base = wrongEquations(c, me.f, me.eq, rng)
  const wrongs = fw && rng.chance(0.7) ? [fw, ...base] : [...base, ...(fw ? [fw] : [])]
  const ms = momentStep(lm, spec, me, u, wrongs, value, rng, `momente-${n}`)
  if (!ms) return null
  const vs = valueStep(c, me.eq, wrongs, rng)
  if (!vs) return null
  const insert = knownText(me.inserted, known)
  const ex = vs.step.explanation
  const wert: GuidedStep = {
    ...vs.step,
    id: `wert-${n}`,
    question: `${vs.step.question}${insert}`,
    explanation: insert ? { ...ex, detailed: `${insert.trim()} ${ex.detailed}` } : ex,
    cards: [...vs.step.cards, CARD_MEHRTEILIG],
  }
  return { steps: [ms, wert], answer: vs.answer, deps: momentDeps(me, u) }
}

// ---------------------------------------------------------------- Bilder

// Steigungsdreieck zu einer Richtung (Winkel θ), wenn sie zu 3 : 4 bzw. 4 : 3 gehört
function slopeAt(theta: number): FigAngle | null {
  const c = Math.abs(Math.cos((theta * Math.PI) / 180))
  const s = Math.abs(Math.sin((theta * Math.PI) / 180))
  if (c < 1e-6 || s < 1e-6) return null
  const h = Math.round(c * 5)
  const v = Math.round(s * 5)
  return { ref: 'h', deg: (Math.atan2(v, h) * 180) / Math.PI, slope: { h, v } }
}

// Steigungsdreiecke an schrägen Kräften, Lagern und Lagerkräften (die Zahlen-Szene hat keine Winkel)
export function decorate(fig: PlanarFigure): PlanarFigure {
  return {
    ...fig,
    loads: fig.loads.map((l) => (l.kind === 'force' ? { ...l, angle: slopeAt(l.theta) } : l)),
    supports: fig.supports.map((s) => {
      if (s.kind === 'los') {
        const a = slopeAt(s.normal)
        return a ? { ...s, slope: { h: a.slope!.v, v: a.slope!.h } } : s
      }
      if (s.kind === 'pendel' || s.kind === 'seil') return { ...s, angle: slopeAt((Math.atan2(s.anchor.y - s.at.y, s.anchor.x - s.at.x) * 180) / Math.PI) }
      return s
    }),
    ...(fig.reactions ? { reactions: fig.reactions.map((r) => (r.kind === 'push' || r.kind === 'pull' ? { ...r, angle: slopeAt(r.theta) } : r)) } : {}),
  }
}

// Bild der Aufgabe: Tragwerk mit Gelenk, die Streckenlast über dem Gelenk in einem Stück, Maßketten in a
function taskFigure(lm: LModel, scene: PartsScene): PlanarFigure {
  const ls = lm.ls
  const loads = scene.loads.flatMap((l, i) => {
    const x = ls.loads[i]
    if (x.span === 1) return []
    if (x.span === 0) return [numLoad(ls.span!)]
    return [l]
  })
  const fig = partsSceneFigure({ ...scene, loads, loadPart: loads.map(() => 0 as Side) })
  const xs: number[] = []
  const ys: number[] = []
  for (const [a, b] of ls.parts.flat()) {
    xs.push(a.x, b.x)
    ys.push(a.y, b.y)
  }
  for (const x of ls.sups) {
    xs.push(x.s.at.x)
    ys.push(x.s.at.y)
  }
  xs.push(ls.hinge.x)
  ys.push(ls.hinge.y)
  for (const { l } of ls.loads) {
    if (l.kind === 'line') xs.push(l.x1, l.x2)
    else if (l.kind === 'force') {
      xs.push(l.at.x)
      if (!isZero(l.dir.ux)) ys.push(l.at.y)
    } else xs.push(l.at.x)
  }
  const tall = ls.parts.flat().some(([a, b]) => !near(a.y, 0) || !near(b.y, 0))
  const dimsX = sortedUnique(xs)
  const dimsY = tall ? sortedUnique(ys) : []
  const labels = (vs: readonly number[]) => vs.slice(1).map((v, i) => lenText(Q(v - vs[i]), UNIT))
  return decorate({ ...fig, dimsX, dimsY, dimLabelsX: labels(dimsX), dimLabelsY: labels(dimsY) })
}

// ---------------------------------------------------------------- Ablauf der Gleichungen

// Zustand der Rechnung: Schritte, Antworten (Folgefehler über index), bekannte Werte, benutzte Gleichungen, Zahl der
// Momentengleichungen (für die Ids); seit Schritt 3c-2b auch für drei Teile (dreiLetters.ts)
export type Run = { readonly steps: GuidedStep[]; readonly answers: LetterAnswer[]; readonly index: Map<string, number>; readonly known: Map<string, Poly>; used: EqSpec[]; n: number }
export const newRun = (): Run => ({ steps: [], answers: [], index: new Map(), known: new Map(), used: [], n: 0 })

// Antwort mit Folgefehlern aus den schon gerechneten Größen; der Wert ist danach bekannt
export function answerIn(run: Run, u: SUnknown, a: LetterAnswer, deps: readonly Dep[]): void {
  const follow = deps.flatMap((d) => {
    const i = run.index.get(d.name)
    return i === undefined || isZero(d.slope) ? [] : [{ from: i, slope: d.slope, ...(d.pow !== 0 ? { pow: d.pow } : {}) }]
  })
  run.index.set(u.name, run.answers.length)
  run.answers.push({ ...a, ...(follow.length > 0 ? { follow } : {}) })
  run.known.set(u.name, a.value)
}

// Zeile unter „Bisher“ an den letzten Schritt anhängen
export function noteIn(run: Run, line: string): void {
  const steps = run.steps
  const last = steps[steps.length - 1]
  const est = last.established === undefined ? [] : Array.isArray(last.established) ? last.established : [last.established as string]
  steps[steps.length - 1] = { ...last, established: [...est, line] }
}

// Gleichungen in der Reihenfolge von plan: Momente mit einer Unbekannten, Kräftesummen am Ganzen, zwei Momentengleichungen mit
// denselben zwei Unbekannten, Gelenkkräfte am Teil, an dem sie gegengleich wirken; false, wenn ein Schritt nicht aufgeht
export function runStages(run: Run, lm: LModel, stages: readonly Stage[], L: (name: string) => SUnknown, rng: Rng): boolean {
  const { steps, known, used } = run
  const values = lm.values
  const { gx, gy } = lm
  for (const st of stages) {
    if (st.kind === 'one' && st.spec.kind === 'M') {
      run.n++
      const u = L(st.target.name)
      const ms = momentSteps(lm, st.spec, u, known, rng, run.n)
      if (!ms) return false
      steps.push(...ms.steps)
      answerIn(run, u, ms.answer, ms.deps)
      used.push(st.spec)
    } else if (st.kind === 'one') {
      const ax = st.spec.kind as 'x' | 'y'
      const u = L(st.target.name)
      const e = sumEqL(lm, 'ganz', ax, u, known)
      const value = solveSum(e)
      if (!pEq(value, values.get(u.name)!)) throw new Error(`Summe passt nicht: ${u.name}`)
      used.push(st.spec)
      if (e.terms.length === 0) {
        noteIn(run, T`${u.name} = 0\ \text{(keine ${ax === 'x' ? 'waagrechte' : 'senkrechte'} Kraft)}`)
        answerIn(run, u, answerOf(u.name, ZERO_POLY, 'force', []), sumDeps(e))
        continue
      }
      const ss = sumStep(e, ax, rng)
      if (!ss) return false
      steps.push(ss.step)
      answerIn(run, u, answerOf(u.name, value, 'force', ss.wrongs), sumDeps(e))
    } else if (st.kind === 'two') {
      const mes = st.specs.map((spec) => momentEqL(lm, spec, known))
      const names = [st.targets[0].name, st.targets[1].name] as const
      const sol = solveTwo(
        mes.map((x) => x.eq),
        names,
      )
      if (!sol || !pEq(sol[0], values.get(names[0])!) || !pEq(sol[1], values.get(names[1])!)) throw new Error('Gleichungssystem passt nicht')
      const wrongPairs: { readonly rule: string; readonly values: readonly [Poly, Poly] }[] = []
      for (let k = 0; k < 2; k++) {
        const spec = st.specs[k]
        const tgt = L(names[1])
        const c = ctxOf(lm, spec, mes[k], tgt)
        const ws = wrongEquations(c, mes[k].f, mes[k].eq, rng)
        const ms = momentStep(lm, spec, mes[k], tgt, ws, undefined, rng, `momente-${run.n + k + 1}`)
        if (!ms) return false
        steps.push(ms)
        for (const w of ws) {
          if (!w.terms || wrongPairs.some((p) => p.rule === w.rule)) continue
          const s2 = solveTwo(
            mes.map((x, j) => (j === k ? w.terms! : x.eq)),
            names,
          )
          if (s2 && !(pEq(s2[0], sol[0]) && pEq(s2[1], sol[1]))) wrongPairs.push({ rule: w.rule, values: s2 })
        }
      }
      const fmt = (a: Poly, b: Poly) => T`$${names[0]} = ${pTex(a, UNIT)},\ ${names[1]} = ${pTex(b, UNIT)}$`
      const wrongs: Wrong[] = [{ content: fmt(pNeg(sol[0]), pNeg(sol[1])), rule: 'tm-aufloesen' }, ...rng.shuffle(wrongPairs).map((p) => ({ content: fmt(p.values[0], p.values[1]), rule: p.rule }))]
      const choices = options(rng, fmt(sol[0], sol[1]), wrongs)
      if (!choices) return false
      steps.push({
        id: 'system',
        title: 'Gleichungssystem lösen',
        question: T`Löse die beiden Gleichungen: Wie groß sind $${names[0]}$ und $${names[1]}$?`,
        choices,
        hint: 'Löse eine Gleichung nach einer Unbekannten auf und setze sie in die andere ein. Einheitenprobe: Beide Ergebnisse sind Kräfte.',
        explanation: {
          detailed: T`Aus $${eqTex(mes[0].eq, UNIT)}$ und $${eqTex(mes[1].eq, UNIT)}$ folgt $${names[0]} = ${pTex(sol[0], UNIT)}$ und $${names[1]} = ${pTex(sol[1], UNIT)}$.`,
          short: fmt(sol[0], sol[1]),
        },
        established: [`${names[0]} = ${pTex(sol[0], UNIT)}`, `${names[1]} = ${pTex(sol[1], UNIT)}`],
        cards: [CARD_GLEICHGEWICHT, CARD_MEHRTEILIG, CARD_BUCHSTABEN],
      })
      st.targets.forEach((t, k) =>
        answerIn(run, 
          L(t.name),
          answerOf(t.name, sol[k], 'force', [{ content: '', rule: 'tm-aufloesen', value: pNeg(sol[k]) }, ...wrongPairs.map((p) => ({ content: '', rule: p.rule, value: p.values[k] }))]),
          [],
        ),
      )
      used.push(...st.specs)
      run.n += 2
    } else {
      const hs = hingeStep(lm, st.body, known, rng)
      if (!hs) return false
      steps.push(hs.step)
      for (const [e, w, u] of [
        [hs.ex, hs.wx, gx],
        [hs.ey, hs.wy, gy],
      ] as const) {
        const v = solveSum(e)
        if (!pEq(v, values.get(u.name)!)) throw new Error(`Gelenkkraft passt nicht: ${u.name}`)
        answerIn(run, u, answerOf(u.name, v, 'force', w), sumDeps(e))
      }
      used.push({ body: st.body, kind: 'x' }, { body: st.body, kind: 'y' })
    }
  }
  return true
}

// ---------------------------------------------------------------- Aufgabe

export type MehrteiligLetterTask = GuidedTaskBase & {
  readonly statics: PlanarFigure
  readonly resultStatics: PlanarFigure
  readonly partsScene: PartsScene
  readonly model: GelenkModel
  // Szene mit Buchstaben: Teile, Gelenk, Lager und Lasten (die Streckenlast über dem Gelenk in zwei Stücken)
  readonly letterScene: LScene
  // genaue Lösung (Einspannmoment als Moment, sonst Kräfte)
  readonly values: ReadonlyMap<string, Poly>
  readonly blocks: readonly string[]
  readonly form: string
  readonly answers: readonly LetterAnswer[]
  readonly letters: readonly Letter[]
}

export type { LScene }

function formOf(g: Geo, flip: boolean, sups: readonly LSup[], codes: readonly string[]): string {
  const dir = (d: SDir) => (d.slope ? `${d.slope.h}${d.slope.v}${ratSign(d.ux)}${ratSign(d.uy)}` : `${Math.round(thetaOf(d))}`)
  const sup = sups.map((x) => (x.s.kind === 'fest' ? 'F' : x.s.kind === 'einspannung' ? 'E' : `${x.s.kind}${dir(x.s.dir)}`)).join(';')
  return `tm-lager|5|${MEHRTEILIG_BLOCK}|${g.plan}|${g.tag}|${flip ? 's' : 'n'}|${sup}|${[...codes].sort().join(',')}`
}

export function lettersOf(ls: LScene): Letter[] {
  const set = new Set<Letter>()
  for (const { l } of ls.loads) for (const x of l.kind === 'line' ? (['q'] as const) : pLetters(l.mag)) set.add(x)
  return (['F', 'G', 'q', 'M'] as const).filter((x) => set.has(x))
}

function makeScene(geo: Rng): LScene | null {
  let g = weighted(geo, PLANS).make(geo)
  const flip = geo.chance(0.5)
  if (flip) g = mirrorGeo(g)
  g = { ...g, sups: named(g.sups) }
  // Pendelstütze und Seil kreuzen keinen Stab (geprüft ab 0,3 Rasterschritten vom eigenen Lagerpunkt)
  for (const x of g.sups)
    if (x.s.kind === 'pendel' || x.s.kind === 'seil') {
      const s = x.s
      const len = dist(s.at, s.anchor)
      for (const [a, b] of g.parts.flat()) {
        for (let d = 0.3; d <= len + 1e-9; d += 0.1) {
          const t = d / len
          const p = P(s.at.x + (s.anchor.x - s.at.x) * t, s.at.y + (s.anchor.y - s.at.y) * t)
          const ab = P(b.x - a.x, b.y - a.y)
          const len2 = ab.x * ab.x + ab.y * ab.y
          const u = Math.max(0, Math.min(1, ((p.x - a.x) * ab.x + (p.y - a.y) * ab.y) / len2))
          if (dist(p, P(a.x + u * ab.x, a.y + u * ab.y)) < 0.15) return null
        }
      }
    }
  const pl = placeLoads(geo, g)
  if (!pl) return null
  const pieces = pl.loads.filter((x) => x.span !== undefined)
  const span: SLine | null = pieces.length === 2 && pieces[0].l.kind === 'line' && pieces[1].l.kind === 'line' ? { ...pieces[0].l, x2: pieces[1].l.x2 } : null
  // Lasten von links nach rechts (die beiden Stücke bleiben beieinander)
  const at = (x: PlacedL) => (x.l.kind === 'line' ? P(x.l.x1, x.l.y) : x.l.kind === 'moment' || x.l.kind === 'force' ? x.l.at : P(0, 0))
  const loads = [...pl.loads].sort((p, q) => at(p).x - at(q).x || at(p).y - at(q).y)
  return { plan: g.plan, parts: g.parts, hinge: g.hinge, sups: g.sups, loads: loads as LLoad[], span, form: formOf(g, flip, g.sups, pl.codes) }
}

function attempt(ref: TaskRef, ls: LScene, rng: Rng): MehrteiligLetterTask | null {
  const scene = numericScene(ls, rng)
  if (!scene) return null
  const m = modelOf(scene)
  if (!m) return null
  const values = solveLetters(ls, scene.positive)
  if (!values) return null
  // Gegenprobe mit den Zahlen aus Stufe 4 (F = q_0 = M_0 = 1, a = 1 m)
  for (const [name, v] of values) if (Math.abs(pValue(v, ENV1) - m.exact.get(name)!) > 1e-6) throw new Error(`Buchstaben und Zahlen passen nicht: ${name}`)
  const { sups, gx, gy } = letterUnknowns(ls)
  const lm: LModel = { ls, positive: scene.positive, sups, inner: [], gx, gy, values }
  // lesbare Terme; null nur bei waagrechten Kräften, wenn waagrecht nichts wirkt
  const sideways = ls.loads.some((x) => x.l.kind === 'force' && !isZero(x.l.dir.ux)) || sups.some(({ u }) => u.kind === 'along' && !isZero(u.dir!.ux))
  // oder wenn sie an einem Körper als einzige waagrecht wirkt (z. B. F_Gx am Teil mit senkrechtem Loslager und senkrechten Lasten)
  const alone = (name: string) =>
    (['ganz', 0, 1] as const).some((body) => {
      const on = (part: Side | null) => body === 'ganz' || part === body
      const xs = [...sups.filter((x) => on(x.part)).map((x) => x.u), ...(body === 'ganz' ? [] : [gx])].filter((u) => !isZero(column(u)[0]))
      return xs.length === 1 && xs[0].name === name && !ls.loads.some((x) => on(x.part) && x.l.kind === 'force' && !isZero(x.l.dir.ux))
    })
  for (const [name, v] of values) {
    if (!tidy(v)) return null
    if (pIsZero(v) && !alone(name) && (sideways || !/x\}$/.test(name))) return null
  }
  // ein Seil zieht bei allen Werten der Buchstaben
  for (const { u } of sups) if (u.support.kind === 'seil' && !values.get(u.name)!.every((x) => ratSign(x.coef) > 0)) return null
  // keine schräge Lagerkraft, deren Wirkungslinie genau durch ein anderes Lager oder das Gelenk geht
  const points = [...ls.sups.map((x) => x.s.at), ls.hinge]
  for (const { u } of sups)
    for (const p of points) {
      const ts = unknownTerms(FRAME0, u, p)
      if (ts.length > 1 && isZero(ts.reduce((acc, t) => ratAdd(acc, coefOf(t)), ZERO))) return null
    }
  const stages = plan(m)
  if (!stages) return null
  const byName = new Map<string, SUnknown>([...sups.map(({ u }) => [u.name, u] as const), [gx.name, gx], [gy.name, gy]])
  const L = (name: string) => byName.get(name)!

  const run = newRun()
  const { steps } = run

  const ab = bestimmtStep(m, rng)
  if (!ab) return null
  steps.push(ab)
  const teile = partsStep(rng, scene)
  if (teile.choices.length < 4) return null
  steps.push({ ...teile, title: 'Im Gelenk trennen' })
  if (ls.span) {
    const ss = spanStep(ls, rng)
    if (!ss) return null
    steps.push(ss)
  } else {
    const line = ls.loads.find((x) => x.l.kind === 'line')
    if (line) {
      const st = lineStep(FRAME0, line.l as SLine, rng)
      if (!st) return null
      steps.push({ ...st, cards: [...st.cards, CARD_MEHRTEILIG] })
    }
  }
  const first = stages[0]
  const start = first.kind === 'one' ? startStep(m, first.spec, first.target, rng) : first.kind === 'two' ? systemStartStep(m, first.specs, first.targets, rng) : null
  if (!start) return null
  steps.push({ ...start, cards: [...start.cards, CARD_BUCHSTABEN] })

  if (!runStages(run, lm, stages, L, rng)) return null
  const { answers } = run
  const pr = probeStep(lm, run.used, rng)
  if (!pr) return null
  steps.push(pr)
  if (steps.some((s) => s.choices.length < 3)) return null

  const resultText = answers.map((a) => T`$${a.name} = ${pTex(a.value, UNIT)}$`).join(', ')
  const rope = sups.some(({ u }) => u.support.kind === 'pendel' || u.support.kind === 'seil')
  const letters = lettersOf(ls)
  const slopes = ls.loads.some((x) => x.l.kind === 'force' && x.l.dir.slope) || ls.sups.some((x) => x.s.kind !== 'fest' && x.s.kind !== 'einspannung' && x.s.dir.slope)
  const given = [...letters.map((l) => `$${LETTER_TEX[l]}$`), '$a$']
  return {
    ref,
    instruction: 'Berechne die Lager- und Gelenkkräfte allgemein (mit Buchstaben)',
    note: `${supportsText(scene)} Gegeben: ${listText(given)}${slopes ? ', Steigungsdreiecke im Bild' : ''}.`,
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    resultQuestion: `Lager- und Gelenkkräfte (Lagerkräfte in positiver Achsrichtung angenommen${rope ? ', $S$ als Zug' : ''}; $F_{Gx}$ und $F_{Gy}$ am ${sideWord(scene.positive)} Teil in positiver Achsrichtung, am anderen gegengleich)`,
    resultText,
    statics: taskFigure(lm, scene),
    resultStatics: decorate(partsFigure(scene, { release: true })),
    partsScene: scene,
    model: m,
    letterScene: ls,
    values,
    blocks: [MEHRTEILIG_BLOCK],
    form: ls.form,
    answers,
    letters,
  }
}

const cache = new Map<string, MehrteiligLetterTask>()

// Nummer mit dem Baustein „mehrteilig“ in Stufe 5; je Gestalt mit Lasten ein paar Versuche (Teil mit Gelenkkräften in
// Achsrichtung, Antworten), dann eine neue
export function buildGelenkLetterTask(ref: TaskRef): MehrteiligLetterTask {
  const k = `${ref.level}:${ref.seed}`
  const hit = cache.get(k)
  if (hit) return hit
  const s = seedBlock(ref.seed)?.s ?? ref.seed
  const base = `tm-lager5:${MEHRTEILIG_BLOCK}:${s}`
  for (let g = 0; g < 400; g++) {
    const ls = makeScene(createRng(`${base}:geo:${g}`))
    if (!ls) continue
    const rng = createRng(`${base}:rng:${g}`)
    for (let i = 0; i < 4; i++) {
      const task = attempt(ref, ls, rng)
      if (task) {
        if (cache.size > 200) cache.clear()
        cache.set(k, task)
        return task
      }
    }
  }
  throw new Error(`Keine mehrteilige Aufgabe mit Buchstaben für ${k}`)
}
