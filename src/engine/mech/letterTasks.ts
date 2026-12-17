import type { Explanation } from '../explain/texts.ts'
import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, ONE, ZERO, isZero, rat, ratAbs, ratAdd, ratDiv, ratEq, ratMul, ratNeg, ratSign, ratSub, ratToNumber } from '../rational.ts'
import type { TaskRef } from '../tasks/taskNumber.ts'
import { mechErrorRule } from './errorRules.ts'
import { nounOfShape, withCutStep } from './lagerFrei.ts'
import { type MistakeValue, type StaticsMistake, mistakeCaption, mistakeRng, pickMistake } from './mistake.ts'
import { type MechBlock, frameTaskBlocks } from './frameTasks.ts'
import {
  type Dim,
  type LenUnit,
  type Letter,
  type LetterEnv,
  type Poly,
  LETTER_TEX,
  ZERO_POLY,
  force,
  fracTex,
  lenTex,
  lenText,
  pAdd,
  pCoef,
  pDim,
  pEq,
  pFactorTex,
  pIsZero,
  pLetters,
  pNeg,
  pScale,
  pShift,
  pSub,
  pTex,
  pValue,
  pWithout,
} from './letters.ts'
import { type Direction, type Frame, type FrameShape, type PLoad, type PSupport, type Pt, solveFrame } from './planar.ts'
import { type FigAngle, type PlanarFigure, frameFigure } from './planarFigure.ts'

// Tätigkeit „Lagerkräfte“, Stufe 5 „Profi“ (M11 Schritt 1b-2c, docs/PLAN-M11.md): alles mit Buchstaben. Lasten sind
// Vielfache von F, G, q_0 und M_0, Längen Vielfache von a oder Bruchteile von l; schräge Kräfte und Lager haben
// Steigungsdreiecke 3 : 4 (genaue Brüche wie in den Stufen 1 bis 3). Drei Arten von Aufgaben:
// - allgemein: alle Lagerkräfte als Term (Ersatzkraft, Gleichung wählen, Momentengleichung, auflösen, Kräfte, Probe);
// - grenzfall: Ein Loslager kann nur drücken, ein Seil nur ziehen. Wie groß darf eine Last höchstens (bzw. muss sie
//   mindestens) sein, damit das Lager nicht abhebt bzw. das Seil gespannt bleibt?
// - ueberlagern: zwei Lastfälle getrennt rechnen und die Lagerkräfte addieren.
// Ergebnisse und falsche Antworten rechnet die Engine genau (letters.ts); die Einheiten passen nur bei den richtigen
// (Einheitenprobe).

export type LetterKind = 'allgemein' | 'grenzfall' | 'ueberlagern'

type Slope = { readonly h: number; readonly v: number }
// Richtung als Einheitsvektor mit genauen Anteilen; slope: Steigungsdreieck (sonst achsparallel)
export type SDir = { readonly ux: Rational; readonly uy: Rational; readonly slope: Slope | null }

// known: schon berechnete Größe, in Gleichungen beim Namen (label) statt mit ihrem Term mag (Schritt 3c-1)
type SForce = { readonly kind: 'force'; readonly label: string; readonly at: Pt; readonly mag: Poly; readonly dir: SDir; readonly known?: true }
export type SLine = { readonly kind: 'line'; readonly label: string; readonly x1: number; readonly x2: number; readonly y: number; readonly k: Rational; readonly shape: 'rect' | 'rise' | 'fall' }
type SMoment = { readonly kind: 'moment'; readonly label: string; readonly at: Pt; readonly mag: Poly; readonly ccw: boolean; readonly known?: true }
type SRope = { readonly kind: 'rope'; readonly label: string; readonly at: Pt; readonly mag: Poly; readonly dir: SDir; readonly pulley: Pt }
export type SLoad = SForce | SLine | SMoment | SRope

export type SSupport =
  | { readonly kind: 'fest'; readonly name: string; readonly at: Pt }
  | { readonly kind: 'einspannung'; readonly name: string; readonly at: Pt; readonly wall: 'left' | 'right' | 'down' }
  | { readonly kind: 'los'; readonly name: string; readonly at: Pt; readonly dir: SDir }
  | { readonly kind: 'pendel' | 'seil'; readonly name: string; readonly at: Pt; readonly dir: SDir; readonly anchor: Pt }

// Koordinaten in Rasterschritten; ein Schritt ist scale mal die Längeneinheit (a: 1, l: 1/N bei N Schritten)
export type SFrame = {
  readonly shape: FrameShape
  readonly members: readonly (readonly [Pt, Pt])[]
  readonly supports: readonly SSupport[]
  readonly loads: readonly SLoad[]
  readonly unit: LenUnit
  readonly scale: Rational
}

export type SUnknown = { readonly kind: 'fx' | 'fy' | 'm' | 'along'; readonly name: string; readonly at: Pt; readonly support: SSupport; readonly dir?: SDir }

// Antwort im freien Modus (letterFree.ts): Term, Einheit, typische Fehler; follow: Folgewert aus anderen Kästchen
// (richtiger Wert + Summe slope · Länge^pow · (Eingabe − richtiger Wert des Kästchens from); pow: Moment aus einer Kraft und
// umgekehrt, etwa M_A aus F_B, seit Schritt 3c-1)
export type LetterAnswer = {
  readonly name: string
  readonly value: Poly
  readonly dim: Dim
  readonly wrongs: readonly { readonly rule: string; readonly value: Poly; readonly why?: Explanation }[]
  readonly follow?: readonly { readonly from: number; readonly slope: Rational; readonly pow?: number }[]
  // Grenze aus dem eingetippten Term des Kästchens from: dort gleich null gesetzt und nach letter aufgelöst (Grenzfall)
  readonly limitFollow?: { readonly from: number; readonly letter: Letter }
}

export type LetterTask = GuidedTaskBase & {
  readonly kind: LetterKind
  readonly statics: PlanarFigure
  readonly resultStatics: PlanarFigure
  readonly frame: SFrame
  readonly unknowns: readonly SUnknown[]
  // genaue Lösung (Einspannmoment als Moment, sonst Kräfte)
  readonly values: ReadonlyMap<string, Poly>
  readonly target: { readonly name: string; readonly about: string; readonly probe: string }
  readonly names: readonly { readonly name: string; readonly at: Pt }[]
  readonly blocks: readonly MechBlock[]
  readonly form: string
  readonly answers: readonly LetterAnswer[]
  readonly letters: readonly Letter[]
  // Grenzfall: Last, Grenze und ob sie höchstens (max) oder mindestens (min) so groß sein darf
  readonly limit?: { readonly letter: Letter; readonly bound: Poly; readonly sense: 'max' | 'min'; readonly reaction: string }
  // Überlagern: Lasten je Lastfall (Nummern in frame.loads) und die gesuchte Größe je Lastfall
  readonly cases?: readonly { readonly loads: readonly number[]; readonly value: Poly }[]
}

const T = String.raw
const P = (x: number, y: number): Pt => ({ x, y })
const key = (p: Pt) => `${p.x}|${p.y}`
// Rasterpunkte sind ganze oder halbe Schritte, Ersatzkräfte auch bei Dritteln
export const Q = (x: number): Rational => rat(Math.round(x * 6), 6)
const sgn = (r: Rational): 1 | -1 => (ratSign(r) < 0 ? -1 : 1)

// ---------------------------------------------------------------- Richtungen

export const axis = (theta: 0 | 90 | 180 | 270): SDir =>
  theta === 0 ? { ux: ONE, uy: ZERO, slope: null } : theta === 90 ? { ux: ZERO, uy: ONE, slope: null } : theta === 180 ? { ux: rat(-1), uy: ZERO, slope: null } : { ux: ZERO, uy: rat(-1), slope: null }

// Steigungsdreieck waagrecht h, senkrecht v (3 : 4 oder 4 : 3, schräge Seite 5), Vorzeichen der Anteile sx, sy
export const sloped = (h: number, v: number, sx: 1 | -1, sy: 1 | -1): SDir => ({ ux: rat(sx * h, 5), uy: rat(sy * v, 5), slope: { h, v } })

export const thetaOf = (d: SDir) => {
  const t = (Math.atan2(ratToNumber(d.uy), ratToNumber(d.ux)) * 180) / Math.PI
  return t < 0 ? t + 360 : t
}
const numDir = (d: SDir): Direction => ({ theta: thetaOf(d), given: null })
export const unitNum = (d: SDir) => ({ x: ratToNumber(d.ux), y: ratToNumber(d.uy) })

// ---------------------------------------------------------------- Bausteine einer Nummer

// wie Stufe 4: der Baustein der Nummer und meist ein bis zwei weitere, die zu ihm passen
export const letterTaskBlocks = (ref: TaskRef): readonly MechBlock[] => frameTaskBlocks(ref)

// ---------------------------------------------------------------- Tragwerk erzeugen

type Layout = {
  readonly shape: FrameShape
  readonly variant: string
  readonly members: readonly (readonly [Pt, Pt])[]
  readonly main: Pt
  readonly wall?: 'left' | 'right' | 'down'
  readonly second: Pt
  readonly beams: readonly { readonly x1: number; readonly x2: number; readonly y: number }[]
  readonly posts: readonly { readonly x: number; readonly h: number }[]
  readonly unit: LenUnit
  readonly scale: Rational
  // Festlager liegt innen, dahinter ein Kragarm (Lasten dort heben das andere Lager an)
  readonly overhang: boolean
}

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i)

function layoutBalken(geo: Rng, clamp: boolean, kind: LetterKind, allowL: boolean): Layout {
  // Bruchteile von l: nur der einfache Balken ohne Kragarm
  if (allowL && kind !== 'grenzfall' && geo.chance(0.4)) {
    const N = geo.pick([2, 3, 4, 4])
    const members = [[P(0, 0), P(N, 0)] as const]
    const beams = [{ x1: 0, x2: N, y: 0 }]
    const base = { shape: 'balken' as const, members, beams, posts: [], unit: 'l' as const, scale: rat(1, N), overhang: false }
    if (clamp) {
      const left = geo.chance(0.5)
      return { ...base, variant: `bl${N}${left ? 'l' : 'r'}`, main: P(left ? 0 : N, 0), wall: left ? 'left' : 'right', second: P(left ? N : 0, 0) }
    }
    const festLeft = geo.chance(0.6)
    return { ...base, variant: `bl${N}`, main: P(festLeft ? 0 : N, 0), second: P(festLeft ? N : 0, 0) }
  }
  const L = geo.pick([3, 4, 4, 5, 5, 6])
  const members = [[P(0, 0), P(L, 0)] as const]
  const beams = [{ x1: 0, x2: L, y: 0 }]
  const base = { shape: 'balken' as const, members, beams, posts: [], unit: 'a' as const, scale: ONE }
  if (clamp) {
    const left = geo.chance(0.5)
    return { ...base, variant: left ? 'bl' : 'br', main: P(left ? 0 : L, 0), wall: left ? 'left' : 'right', second: P(left ? L : 0, 0), overhang: false }
  }
  const festLeft = geo.chance(0.6)
  // Grenzfall: meist ein Kragarm hinter dem Festlager
  if (geo.chance(kind === 'grenzfall' ? 0.85 : 0.35)) {
    const over = geo.pick(L >= 4 ? [1, 1, 2] : [1])
    const beyondFest = kind === 'grenzfall' || geo.chance(0.5)
    // Kragarm links, wenn er hinter dem linken Festlager liegt oder hinter dem linken Loslager
    const left = beyondFest === festLeft
    const xa = left ? over : 0
    const xb = left ? L : L - over
    return { ...base, variant: `b${xa}-${xb}`, main: P(festLeft ? xa : xb, 0), second: P(festLeft ? xb : xa, 0), overhang: beyondFest }
  }
  return { ...base, variant: `b0-${L}`, main: P(festLeft ? 0 : L, 0), second: P(festLeft ? L : 0, 0), overhang: false }
}

function layoutWinkel(geo: Rng, clamp: boolean, kind: LetterKind): Layout {
  const h = geo.pick([1, 2, 2, 3])
  const base = { shape: 'winkel' as const, unit: 'a' as const, scale: ONE }
  if (clamp || (kind !== 'grenzfall' && geo.chance(0.5))) {
    const L = geo.pick([2, 3, 3, 4])
    const right = geo.chance(0.5)
    const x0 = right ? 0 : L
    const xe = right ? L : 0
    return {
      ...base,
      variant: `w1${right ? 'r' : 'l'}`,
      members: [
        [P(x0, 0), P(x0, h)],
        [P(x0, h), P(xe, h)],
      ],
      main: P(x0, 0),
      wall: clamp ? 'down' : undefined,
      second: P(xe, h),
      beams: [{ x1: 0, x2: L, y: h }],
      posts: [{ x: x0, h }],
      overhang: false,
    }
  }
  const L = geo.pick([3, 4, 4, 5])
  const festLeft = geo.chance(0.6)
  let xa = 0
  let xb = L
  let overhang = false
  if (geo.chance(kind === 'grenzfall' ? 0.7 : 0.3)) {
    overhang = kind === 'grenzfall' || geo.chance(0.5)
    const left = overhang === festLeft
    if (left) xa = 1
    else xb = L - 1
  }
  const xp = geo.chance(0.5) ? 0 : L
  return {
    ...base,
    variant: `w2${xp === 0 ? 'l' : 'r'}${xa}-${xb}`,
    members: [
      [P(0, 0), P(L, 0)],
      [P(xp, 0), P(xp, h)],
    ],
    main: P(festLeft ? xa : xb, 0),
    second: P(festLeft ? xb : xa, 0),
    beams: [{ x1: 0, x2: L, y: 0 }],
    posts: [{ x: xp, h }],
    overhang,
  }
}

function layoutRahmen(geo: Rng): Layout {
  const L = geo.pick([2, 3, 3, 4])
  const h = geo.pick([1, 2, 2, 3])
  const festLeft = geo.chance(0.6)
  return {
    shape: 'rahmen',
    variant: 'r',
    members: [
      [P(0, 0), P(0, h)],
      [P(0, h), P(L, h)],
      [P(L, h), P(L, 0)],
    ],
    main: P(festLeft ? 0 : L, 0),
    second: P(festLeft ? L : 0, 0),
    beams: [{ x1: 0, x2: L, y: h }],
    posts: [
      { x: 0, h },
      { x: L, h },
    ],
    unit: 'a',
    scale: ONE,
    overhang: false,
  }
}

function pointsOf(l: Layout): { readonly beam: Pt[]; readonly post: Pt[] } {
  const beam = l.beams.flatMap((b) => range(b.x1, b.x2).map((x) => P(x, b.y)))
  const post = l.posts.flatMap((p) => range(1, p.h).map((y) => P(p.x, y)))
  const seen = new Set(beam.map(key))
  return { beam, post: post.filter((p) => !seen.has(key(p))) }
}

function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy)
}

// Läuft die Strecke von p nach q (ab start) durch ein Teil des Tragwerks oder an ihm entlang?
function clashes(members: readonly (readonly [Pt, Pt])[], p: Pt, q: Pt, start = 0.3): boolean {
  const len = Math.hypot(q.x - p.x, q.y - p.y)
  for (let i = 0; i <= 24; i++) {
    const d = start + ((len - start) * i) / 24
    const s = P(p.x + ((q.x - p.x) * d) / len, p.y + ((q.y - p.y) * d) / len)
    if (members.some(([a, b]) => distToSegment(s, a, b) < 0.1)) return true
  }
  return false
}

type SecondKind = 'los' | 'losSchraeg' | 'pendel' | 'seil'

function secondSupport(geo: Rng, kind: SecondKind, p: Pt, name: string, outward: 1 | -1): SSupport {
  if (kind === 'los') return { kind: 'los', name, at: p, dir: axis(90) }
  const [h, v] = geo.pick([
    [3, 4],
    [4, 3],
  ])
  if (kind === 'losSchraeg') return { kind: 'los', name, at: p, dir: sloped(h, v, geo.chance(0.5) ? 1 : -1, 1) }
  const sx = geo.chance(0.5) ? 1 : -1
  if (kind === 'pendel') {
    const dir = geo.chance(0.3) ? axis(270) : sloped(h, v, sx, -1)
    const u = unitNum(dir)
    const len = p.y > 0 ? p.y / Math.abs(u.y) : 1.2
    return { kind: 'pendel', name, at: p, dir, anchor: P(p.x + len * u.x, p.y + len * u.y) }
  }
  const dir = geo.chance(0.3) ? axis(90) : sloped(h, v, outward, 1)
  const u = unitNum(dir)
  return { kind: 'seil', name, at: p, dir, anchor: P(p.x + 1.4 * u.x, p.y + 1.4 * u.y) }
}

type Gen = { readonly frame: SFrame; readonly layout: Layout; readonly names: { name: string; at: Pt }[] }

function genFrame(geo: Rng, ing: ReadonlySet<MechBlock>, main: MechBlock, kind: LetterKind): Gen | null {
  const clamp = ing.has('einspannung')
  const shape: FrameShape = ing.has('rahmen') ? (clamp ? 'winkel' : geo.pick(['winkel', 'winkel', 'rahmen'] as const)) : 'balken'
  const simple = !ing.has('schraeglager') && !ing.has('seil')
  const layout = shape === 'balken' ? layoutBalken(geo, clamp, kind, simple) : shape === 'winkel' ? layoutWinkel(geo, clamp, kind) : layoutRahmen(geo)
  const mainName = layout.main.x < layout.second.x ? 'A' : 'B'
  const secondName = mainName === 'A' ? 'B' : 'A'
  let second: SecondKind | null = null
  if (!clamp) {
    if (ing.has('schraeglager')) second = kind === 'grenzfall' || geo.chance(0.5) ? 'losSchraeg' : 'pendel'
    else if (ing.has('seil') && shape !== 'rahmen' && geo.chance(main === 'seil' ? 0.6 : 0.4)) second = 'seil'
    else second = 'los'
  }
  const supports: SSupport[] = clamp
    ? [{ kind: 'einspannung', name: mainName, at: layout.main, wall: layout.wall ?? 'down' }]
    : [{ kind: 'fest', name: mainName, at: layout.main }, secondSupport(geo, second!, layout.second, secondName, layout.second.x >= layout.main.x ? 1 : -1)]
  if (!clamp) {
    const s = supports[1]
    if (s.kind !== 'fest' && s.kind !== 'einspannung') {
      const u = unitNum(s.dir)
      const lever = Math.abs((s.at.x - layout.main.x) * u.y - (s.at.y - layout.main.y) * u.x)
      if (lever < 0.9) return null
      if ((s.kind === 'pendel' || s.kind === 'seil') && clashes(layout.members, s.at, s.anchor)) return null
    }
  }
  const ropeLoad = ing.has('seil') && second !== 'seil'
  const pts = pointsOf(layout)
  const taken = new Set<string>([key(layout.main)])
  if (!clamp) taken.add(key(layout.second))
  const free = (list: readonly Pt[]) => list.filter((p) => !taken.has(key(p)))
  const loads: SLoad[] = []
  // verschiedene Vielfache von F, damit jede Kraft im Bild und in den Texten ihren eigenen Namen hat
  const fKs = geo.shuffle([1, 2, 3])
  const nextF = () => fKs.shift()
  const fLabel = (k: number) => (k === 1 ? 'F' : `${k}F`)
  const xs = layout.members.flat().map((p) => p.x)
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2
  // Streckenlast auf einem waagrechten Teil
  if (ing.has('streckenlast')) {
    const b = geo.pick(layout.beams)
    const span = b.x2 - b.x1
    const triangle = span >= 2 && geo.chance(0.4)
    const len = geo.pick(range(triangle ? 2 : 1, span))
    const x1 = geo.pick(range(b.x1, b.x2 - len))
    const k = geo.chance(0.8) ? 1 : 2
    loads.push({ kind: 'line', label: k === 1 ? 'q_0' : '2q_0', x1, x2: x1 + len, y: b.y, k: rat(k), shape: triangle ? (geo.chance(0.5) ? 'rise' : 'fall') : 'rect' })
    // keine Einzellast unter der Streckenlast (Pfeile und Namen lägen übereinander)
    for (const x of range(x1, x1 + len)) taken.add(key(P(x, b.y)))
  }
  if (ing.has('einzelmoment')) {
    const spots = free([...pts.beam, ...pts.post])
    if (spots.length === 0) return null
    const p = geo.pick(spots)
    taken.add(key(p))
    const k = geo.chance(0.8) ? 1 : 2
    loads.push({ kind: 'moment', label: k === 1 ? 'M_0' : '2M_0', at: p, mag: pShift(force('M', k), 1), ccw: geo.chance(0.5) })
  }
  if (ropeLoad) {
    const candidates = free(shape === 'balken' ? pts.beam : [...pts.post, ...pts.beam.filter((p) => p.y > 0)])
    if (candidates.length === 0) return null
    const p = geo.pick(candidates)
    taken.add(key(p))
    const sx: 1 | -1 = p.x >= cx ? 1 : -1
    const onBeam = p.y === 0 || pts.beam.some((b) => key(b) === key(p))
    const [h, v] = geo.pick([
      [3, 4],
      [4, 3],
    ])
    const dir = !onBeam && geo.chance(0.5) ? axis(sx > 0 ? 0 : 180) : sloped(h, v, sx, 1)
    const u = unitNum(dir)
    const reach = shape === 'balken' ? 2.4 : 1.6
    const pulley = P(p.x + reach * u.x, p.y + reach * u.y)
    if (clashes(layout.members, p, pulley) || clashes(layout.members, P(pulley.x + sx * 0.2, pulley.y), P(pulley.x + sx * 0.2, pulley.y - 0.9), 0)) return null
    loads.push({ kind: 'rope', label: 'G', at: p, mag: force('G', 1), dir, pulley })
  }
  if (ing.has('einzelkraft')) {
    const spots = free([...pts.beam, ...pts.post])
    if (spots.length === 0) return null
    const p = geo.pick(spots)
    taken.add(key(p))
    const [h, v] = geo.pick([
      [3, 4],
      [4, 3],
    ])
    const k = nextF()!
    loads.push({ kind: 'force', label: fLabel(k), at: p, mag: force('F', k), dir: sloped(h, v, geo.chance(0.5) ? 1 : -1, geo.chance(0.85) ? -1 : 1) })
  }
  if (ing.has('rahmen')) {
    const spots = free(pts.post)
    if (spots.length === 0) return null
    const p = geo.pick(spots)
    taken.add(key(p))
    const k = nextF()!
    loads.push({ kind: 'force', label: fLabel(k), at: p, mag: force('F', k), dir: axis(geo.chance(0.5) ? 0 : 180) })
  }
  // Grenzfall: eine Last F am Ende des Kragarms (hinter dem Festlager)
  if (kind === 'grenzfall' && layout.overhang && fKs.length > 0) {
    const ends = free(pts.beam.filter((p) => p.y === 0 && (p.x === Math.min(...xs) || p.x === Math.max(...xs))))
    const end = ends.find((p) => Math.abs(p.x - layout.main.x) < Math.abs(p.x - layout.second.x))
    if (end) {
      taken.add(key(end))
      const k = nextF()!
      loads.push({ kind: 'force', label: fLabel(k), at: end, mag: force('F', k), dir: axis(270) })
    }
  }
  const between = (p: Pt) => (p.x - layout.main.x) * (layout.second.x - layout.main.x) > 0 && Math.abs(p.x - layout.main.x) < Math.abs(layout.second.x - layout.main.x)
  if (kind === 'grenzfall') {
    // Grenzfall: Gibt es noch keine Kraft F, zieht eine Kraft F neben dem zweiten Lager nach oben (sie hebt es an)
    if (!loads.some((l) => l.kind === 'force' && pLetters(l.mag).includes('F'))) {
      const spots = free(pts.beam).filter(between)
      if (spots.length === 0) return null
      const p = [...spots].sort((a, b) => Math.abs(a.x - layout.second.x) - Math.abs(b.x - layout.second.x))[0]
      taken.add(key(p))
      const k = nextF()!
      loads.push({ kind: 'force', label: fLabel(k), at: p, mag: force('F', k), dir: axis(90) })
    }
    // ein Gewicht G im Feld zwischen den Lagern hält dagegen (außer am Seil über die Rolle hängt schon G)
    if (!ropeLoad) {
      const spots = free(pts.beam).filter(between)
      if (spots.length === 0) return null
      const p = geo.pick(spots)
      taken.add(key(p))
      loads.push({ kind: 'force', label: 'G', at: p, mag: force('G', 1), dir: axis(270) })
    }
  } else {
    // senkrechte Kräfte als Handwerkszeug, zusammen zwei bis vier Lasten
    const want = geo.pick([2, 3, 3, 4])
    const upDown = loads.some((l) => l.kind === 'line' || ((l.kind === 'force' || l.kind === 'rope') && !isZero(l.dir.uy)))
    const vertical = Math.min(Math.max(main === 'einzelkraft' || !upDown ? 1 : 0, want - loads.length), fKs.length)
    for (const p of geo.shuffle(free(pts.beam)).slice(0, vertical)) {
      taken.add(key(p))
      const k = nextF()!
      loads.push({ kind: 'force', label: fLabel(k), at: p, mag: force('F', k), dir: axis(geo.chance(0.15) ? 90 : 270) })
    }
  }
  if (loads.length === 0) return null
  const at = (l: SLoad) => (l.kind === 'line' ? P(l.x1, l.y) : l.at)
  const sorted = [...loads].sort((p, q) => at(p).x - at(q).x || at(p).y - at(q).y)
  const names = [
    { name: mainName, at: layout.main },
    { name: secondName, at: layout.second },
  ].sort((a, b) => a.name.localeCompare(b.name))
  return { frame: { shape, members: layout.members, supports, loads: sorted, unit: layout.unit, scale: layout.scale }, layout, names }
}

// ---------------------------------------------------------------- genau rechnen

const lenOf = (f: SFrame, d: Rational) => ratMul(ratAbs(d), f.scale)

// Ersatzkraft einer Streckenlast (nach unten) und ihr Angriffspunkt
export function lineRes(f: SFrame, l: SLine): { readonly force: Poly; readonly x: Rational } {
  const len = Q(l.x2 - l.x1)
  const amount = ratMul(l.k, ratMul(len, f.scale))
  if (l.shape === 'rect') return { force: force('q', amount), x: ratDiv(ratAdd(Q(l.x1), Q(l.x2)), rat(2)) }
  const third = ratDiv(len, rat(3))
  return { force: force('q', ratDiv(amount, rat(2))), x: l.shape === 'rise' ? ratSub(Q(l.x2), third) : ratAdd(Q(l.x1), third) }
}

export type Action = { readonly fx: Poly; readonly fy: Poly; readonly x: Rational; readonly y: Rational; readonly m: Poly }

export function act(f: SFrame, l: SLoad): Action {
  if (l.kind === 'moment') return { fx: ZERO_POLY, fy: ZERO_POLY, x: Q(l.at.x), y: Q(l.at.y), m: l.ccw ? l.mag : pNeg(l.mag) }
  if (l.kind === 'line') {
    const r = lineRes(f, l)
    return { fx: ZERO_POLY, fy: pNeg(r.force), x: r.x, y: Q(l.y), m: ZERO_POLY }
  }
  return { fx: pScale(l.mag, l.dir.ux), fy: pScale(l.mag, l.dir.uy), x: Q(l.at.x), y: Q(l.at.y), m: ZERO_POLY }
}

// Moment einer Last um p (gegen den Uhrzeigersinn positiv)
function momentOf(f: SFrame, l: SLoad, p: Pt): Poly {
  const a = act(f, l)
  const dx = ratMul(ratSub(a.x, Q(p.x)), f.scale)
  const dy = ratMul(ratSub(a.y, Q(p.y)), f.scale)
  return pAdd(pShift(pScale(a.fy, dx), 1), pShift(pScale(a.fx, ratNeg(dy)), 1), a.m)
}

export function unknownsOf(f: SFrame): SUnknown[] {
  const out: SUnknown[] = []
  for (const s of f.supports) {
    if (s.kind === 'fest' || s.kind === 'einspannung') {
      out.push({ kind: 'fx', name: `F_{${s.name}x}`, at: s.at, support: s })
      out.push({ kind: 'fy', name: `F_{${s.name}y}`, at: s.at, support: s })
      if (s.kind === 'einspannung') out.push({ kind: 'm', name: `M_${s.name}`, at: s.at, support: s })
    } else out.push({ kind: 'along', name: s.kind === 'los' ? `F_${s.name}` : 'S', at: s.at, support: s, dir: s.dir })
  }
  return out
}

// Beitrag einer Unbekannten mit dem Wert 1 zu ΣF_x, ΣF_y und ΣM/L um den Ursprung (das Einspannmoment als M/L)
function column(f: SFrame, u: SUnknown): [Rational, Rational, Rational] {
  const x = ratMul(Q(u.at.x), f.scale)
  const y = ratMul(Q(u.at.y), f.scale)
  if (u.kind === 'fx') return [ONE, ZERO, ratNeg(y)]
  if (u.kind === 'fy') return [ZERO, ONE, x]
  if (u.kind === 'm') return [ZERO, ZERO, ONE]
  const d = u.dir!
  return [d.ux, d.uy, ratSub(ratMul(x, d.uy), ratMul(y, d.ux))]
}

// Gleichgewicht genau gelöst (Gauß-Jordan mit Brüchen, rechts Terme); null, wenn das Tragwerk beweglich ist
export function solveExact(f: SFrame, unknowns: readonly SUnknown[] = unknownsOf(f)): Map<string, Poly> | null {
  if (unknowns.length !== 3) return null
  const cols = unknowns.map((u) => column(f, u))
  const A = [0, 1, 2].map((r) => cols.map((c) => c[r]))
  let fx: Poly = ZERO_POLY
  let fy: Poly = ZERO_POLY
  let m: Poly = ZERO_POLY
  for (const l of f.loads) {
    const a = act(f, l)
    fx = pAdd(fx, a.fx)
    fy = pAdd(fy, a.fy)
    m = pAdd(m, momentOf(f, l, P(0, 0)))
  }
  const B: Poly[] = [pNeg(fx), pNeg(fy), pShift(pNeg(m), -1)]
  for (let c = 0; c < 3; c++) {
    let p = c
    while (p < 3 && isZero(A[p][c])) p++
    if (p === 3) return null
    ;[A[c], A[p]] = [A[p], A[c]]
    ;[B[c], B[p]] = [B[p], B[c]]
    for (let r = 0; r < 3; r++) {
      if (r === c || isZero(A[r][c])) continue
      const k = ratDiv(A[r][c], A[c][c])
      A[r] = A[r].map((v, j) => ratSub(v, ratMul(k, A[c][j])))
      B[r] = pSub(B[r], pScale(B[c], k))
    }
  }
  const out = new Map<string, Poly>()
  unknowns.forEach((u, i) => {
    const v = pScale(B[i], ratDiv(ONE, A[i][i]))
    out.set(u.name, u.kind === 'm' ? pShift(v, 1) : v)
  })
  return out
}

// Zahlenwerte einsetzen: das Tragwerk der Stufe 4 (planar.ts) mit Zahlen statt Buchstaben (Bild und Gegenprobe)
export function numericFrame(f: SFrame, env: LetterEnv): Frame {
  const k = ratToNumber(f.scale) * env.L
  const S = (p: Pt) => P(p.x * k, p.y * k)
  const loads: PLoad[] = f.loads.map((l): PLoad => {
    if (l.kind === 'line') return { kind: 'line', name: l.label, x1: l.x1 * k, x2: l.x2 * k, y: l.y * k, q0: ratToNumber(l.k) * env.q, shape: l.shape }
    if (l.kind === 'moment') return { kind: 'moment', name: l.label, at: S(l.at), m: pValue(l.mag, env) * (l.ccw ? 1 : -1) }
    if (l.kind === 'rope') return { kind: 'rope', name: l.label, at: S(l.at), magnitude: pValue(l.mag, env), dir: numDir(l.dir), pulley: S(l.pulley) }
    return { kind: 'force', name: l.label, at: S(l.at), magnitude: pValue(l.mag, env), dir: numDir(l.dir) }
  })
  const supports: PSupport[] = f.supports.map((s): PSupport => {
    if (s.kind === 'fest') return { ...s, at: S(s.at) }
    if (s.kind === 'einspannung') return { ...s, at: S(s.at) }
    if (s.kind === 'los') return { kind: 'los', name: s.name, at: S(s.at), dir: numDir(s.dir) }
    return { kind: s.kind, name: s.name, at: S(s.at), dir: numDir(s.dir), anchor: S(s.anchor) }
  })
  return { shape: f.shape, members: f.members.map(([a, b]) => [S(a), S(b)] as const), supports, loads }
}

export { solveFrame }

// ---------------------------------------------------------------- Gleichungen als Liste von Gliedern

// Glied einer Momentengleichung (Hebelarme in der Längeneinheit): Unbekannte mit Hebelarm und Anteil (frac, 1 bei
// achsparallelen Kräften), Last als Hebelarm mal Betrag mal Anteil (bare: ohne Hebelarm, typischer Fehler), Einzelmoment
export type LTerm =
  | { readonly kind: 'unknown'; readonly sign: 1 | -1; readonly lever: Rational; readonly frac: Rational; readonly name: string; readonly moment?: true; readonly comp?: 'x' | 'y' }
  | { readonly kind: 'load'; readonly sign: 1 | -1; readonly lever: Rational; readonly mag: Poly; readonly frac: Rational; readonly src: number; readonly comp: 'x' | 'y'; readonly bare?: true; readonly name?: string }
  | { readonly kind: 'moment'; readonly sign: 1 | -1; readonly mag: Poly; readonly src: number; readonly name?: string }

// Beitrag eines Glieds als Moment (Unbekannte: null)
export function termValue(t: LTerm): Poly {
  if (t.kind === 'moment') return pScale(t.mag, rat(t.sign))
  if (t.kind === 'load') return pScale(t.bare ? t.mag : pShift(pScale(t.mag, t.lever), 1), ratMul(rat(t.sign), t.frac))
  return ZERO_POLY
}
export const coefOf = (t: LTerm): Rational => (t.kind === 'unknown' ? ratMul(rat(t.sign), t.moment ? ONE : ratMul(t.lever, t.frac)) : ZERO)

export function termTex(t: LTerm, first: boolean, unit: LenUnit): string {
  let body: string
  if (t.kind === 'unknown') {
    body = t.moment ? t.name : `${lenTex(t.lever, unit)}\\,${t.name}${ratEq(t.frac, ONE) ? '' : `\\cdot ${fracTex(t.frac)}`}`
  } else if (t.kind === 'load') {
    // bekannte Größe (name, Schritt 3c-1) wie eine Unbekannte beim Namen; gerechnet wird mit ihrem Term mag
    const frac = ratEq(t.frac, ONE) ? '' : `\\cdot ${fracTex(t.frac)}`
    if (t.name) body = t.bare ? `${t.name}${frac}` : `${lenTex(t.lever, unit)}\\,${t.name}${frac}`
    else body = t.bare ? `${pFactorTex(t.mag, unit)}${frac}` : `${lenTex(t.lever, unit)}\\cdot ${pFactorTex(t.mag, unit)}${frac}`
  } else body = t.name ?? pFactorTex(t.mag, unit)
  return t.sign < 0 ? (first ? `-${body}` : ` - ${body}`) : first ? body : ` + ${body}`
}

export const eqTex = (terms: readonly LTerm[], unit: LenUnit) => (terms.length === 0 ? '0 = 0' : `${terms.map((t, i) => termTex(t, i === 0, unit)).join('')} = 0`)

// Wert der Unbekannten aus einer Gleichung (null, wenn sie fehlt); moment: gesucht ist ein Moment
export function solveTerms(terms: readonly LTerm[], isMoment: boolean): Poly | null {
  const c = terms.reduce((acc, t) => ratAdd(acc, coefOf(t)), ZERO)
  if (isZero(c)) return null
  const rest = pAdd(...terms.map(termValue))
  const v = pScale(rest, ratDiv(rat(-1), c))
  return isMoment ? v : pShift(v, -1)
}

const near0 = (v: number) => Math.abs(v) < 1e-9

// Glieder einer Unbekannten um p (Anteile in x und y je mit eigenem Hebelarm)
export function unknownTerms(f: SFrame, u: SUnknown, p: Pt): LTerm[] {
  const dx = u.at.x - p.x
  const dy = u.at.y - p.y
  if (u.kind === 'm') return [{ kind: 'unknown', sign: 1, lever: ONE, frac: ONE, name: u.name, moment: true }]
  if (u.kind === 'fx') return near0(dy) ? [] : [{ kind: 'unknown', sign: dy > 0 ? -1 : 1, lever: lenOf(f, Q(dy)), frac: ONE, name: u.name }]
  if (u.kind === 'fy') return near0(dx) ? [] : [{ kind: 'unknown', sign: dx > 0 ? 1 : -1, lever: lenOf(f, Q(dx)), frac: ONE, name: u.name }]
  const d = u.dir!
  const out: LTerm[] = []
  if (!near0(dx) && !isZero(d.uy)) out.push({ kind: 'unknown', sign: (dx > 0 ? 1 : -1) * sgn(d.uy) > 0 ? 1 : -1, lever: lenOf(f, Q(dx)), frac: ratAbs(d.uy), name: u.name, comp: 'y' })
  if (!near0(dy) && !isZero(d.ux)) out.push({ kind: 'unknown', sign: (dy > 0 ? -1 : 1) * sgn(d.ux) > 0 ? 1 : -1, lever: lenOf(f, Q(dy)), frac: ratAbs(d.ux), name: u.name, comp: 'x' })
  return out
}

// Glieder einer Last um p; Streckenlast mit ihrer Ersatzkraft
export function loadTerms(f: SFrame, l: SLoad, src: number, p: Pt): LTerm[] {
  if (l.kind === 'moment') return [{ kind: 'moment', sign: l.ccw ? 1 : -1, mag: l.mag, src, ...(l.known ? { name: l.label } : {}) }]
  if (l.kind === 'line') {
    const r = lineRes(f, l)
    const dx = ratSub(r.x, Q(p.x))
    return isZero(dx) ? [] : [{ kind: 'load', sign: ratSign(dx) > 0 ? -1 : 1, lever: lenOf(f, dx), mag: r.force, frac: ONE, src, comp: 'y' }]
  }
  const dx = l.at.x - p.x
  const dy = l.at.y - p.y
  const d = l.dir
  const out: LTerm[] = []
  const name = l.kind === 'force' && l.known ? { name: l.label } : {}
  if (!near0(dx) && !isZero(d.uy)) out.push({ kind: 'load', sign: (dx > 0 ? 1 : -1) * sgn(d.uy) > 0 ? 1 : -1, lever: lenOf(f, Q(dx)), mag: l.mag, frac: ratAbs(d.uy), src, comp: 'y', ...name })
  if (!near0(dy) && !isZero(d.ux)) out.push({ kind: 'load', sign: (dy > 0 ? -1 : 1) * sgn(d.ux) > 0 ? 1 : -1, lever: lenOf(f, Q(dy)), mag: l.mag, frac: ratAbs(d.ux), src, comp: 'x', ...name })
  return out
}

// ---------------------------------------------------------------- Antworten

export const choice = (id: string, content: string, correct: boolean, rule?: string, why?: Explanation): Choice =>
  rule ? { id, content, correct, errorRuleId: rule, whyWrong: why ?? mechErrorRule(rule).why } : { id, content, correct }

export type Wrong = { readonly content: string; readonly rule: string; readonly why?: Explanation; readonly value?: Poly; readonly how?: string; readonly load?: number; readonly terms?: readonly LTerm[] }

// richtige Antwort und bis zu drei falsche, ohne doppelte; null, wenn weniger als drei Antworten zusammenkommen
export function options(rng: Rng, correct: string, wrongs: readonly Wrong[], correctValue?: Poly, max = 3): Choice[] | null {
  const seen = new Set([correct])
  const picked: Wrong[] = []
  for (const w of wrongs) {
    if (seen.has(w.content)) continue
    if (correctValue && w.value && pEq(w.value, correctValue)) continue
    seen.add(w.content)
    picked.push(w)
    if (picked.length === max) break
  }
  if (picked.length < 2) return null
  return rng.shuffle([choice('richtig', correct, true), ...picked.map((w, i) => choice(`falsch-${i}`, w.content, false, w.rule, w.why))])
}

const CARD_GLEICHGEWICHT = 'tm-gleichgewicht'
const CARD_MOMENT = 'tm-moment'
const CARD_LAGER = 'tm-lager'
const CARD_SCHRAEG = 'tm-schraeg'
const CARD_STRECKE = 'tm-streckenlast'
const CARD_SCHRAEGES_LAGER = 'tm-schraeges-lager'
const CARD_ROLLE = 'tm-rolle'
const CARD_RAHMEN = 'tm-rahmen'
export const CARD_BUCHSTABEN = 'tm-buchstaben'
export const CARD_GRENZFALL = 'tm-grenzfall'
export const CARD_UEBERLAGERN = 'tm-ueberlagern'

const SIGN_NOTE = 'Gegen den Uhrzeigersinn positiv.'

export type Ctx = {
  readonly f: SFrame
  readonly unknowns: readonly SUnknown[]
  readonly values: ReadonlyMap<string, Poly>
  readonly target: SUnknown
  readonly p: { readonly name: string; readonly at: Pt }
  readonly q: { readonly name: string; readonly at: Pt }
  readonly clamp: boolean
}

const unitOf = (c: Ctx) => c.f.unit
const isMomentU = (u: SUnknown) => u.kind === 'm'
const val = (c: Ctx, name: string) => c.values.get(name) ?? ZERO_POLY
const inclinedU = (u: SUnknown) => u.kind === 'along' && u.dir!.slope !== null
const hasRope = (f: SFrame) => f.loads.some((l) => l.kind === 'rope')
const hasSlanted = (f: SFrame) => f.loads.some((l) => (l.kind === 'force' || l.kind === 'rope') && l.dir.slope !== null)
const tall = (f: SFrame) => f.shape !== 'balken'
const pointOf = (f: SFrame, l: SLoad): { x: Rational; y: Rational } => (l.kind === 'line' ? { x: lineRes(f, l).x, y: Q(l.y) } : { x: Q(l.at.x), y: Q(l.at.y) })

function momentEquation(c: Ctx, f: SFrame = c.f): LTerm[] {
  const terms: LTerm[] = []
  for (const u of c.unknowns) {
    const ts = unknownTerms(f, u, c.p.at)
    if (u !== c.target && ts.length > 0) throw new Error('Momentenpunkt mit zwei Unbekannten')
    terms.push(...ts)
  }
  f.loads.forEach((l, i) => terms.push(...loadTerms(f, l, i, c.p.at)))
  return terms
}

function loadWords(l: SLoad): { readonly of: string; readonly subject: string } {
  if (l.kind === 'line') {
    const word = l.shape === 'rect' ? 'Streckenlast' : 'Dreieckslast'
    return { of: `der ${word}`, subject: `die Ersatzkraft der ${word}` }
  }
  if (l.kind === 'moment') return { of: T`des Moments $${l.label}$`, subject: T`das Moment $${l.label}$` }
  return { of: T`von $${l.label}$`, subject: T`$${l.label}$` }
}

// ---------------------------------------------------------------- Schritte

export function lineStep(f: SFrame, load: SLine, rng: Rng): GuidedStep | null {
  const u = f.unit
  const res = lineRes(f, load)
  const len = lenOf(f, Q(load.x2 - load.x1))
  const xL = (x: Rational) => (isZero(x) ? '0' : lenTex(ratMul(x, f.scale), u))
  const fmt = (fq: Poly, x: Rational) => T`$F_q = ${pTex(fq, u)}$ bei $x = ${xL(x)}$`
  const q0 = force('q', load.k)
  const bare = pShift(q0, -1)
  const wrongs: Wrong[] = [{ content: fmt(bare, res.x), rule: 'tm-strecke-q0' }]
  if (load.shape === 'rect') {
    wrongs.push({ content: fmt(res.force, Q(load.x1)), rule: 'tm-strecke-ort' })
    wrongs.push({ content: fmt(res.force, Q(load.x2)), rule: 'tm-strecke-ort' })
  } else {
    const mid = ratDiv(ratAdd(Q(load.x1), Q(load.x2)), rat(2))
    const third = ratDiv(Q(load.x2 - load.x1), rat(3))
    const low = load.shape === 'rise' ? ratAdd(Q(load.x1), third) : ratSub(Q(load.x2), third)
    wrongs.push({ content: fmt(pScale(res.force, rat(2)), res.x), rule: 'tm-dreieck-voll' })
    wrongs.push({ content: fmt(res.force, mid), rule: 'tm-dreieck-mitte' })
    wrongs.push({ content: fmt(res.force, low), rule: 'tm-dreieck-seite' })
  }
  const choices = options(rng, fmt(res.force, res.x), rng.shuffle(wrongs))
  if (!choices) return null
  const qTex = load.label
  const formula = load.shape === 'rect' ? T`F_q = ${qTex}\cdot ${lenTex(len, u)} = ${pTex(res.force, u)}` : T`F_q = \tfrac{1}{2}\cdot ${qTex}\cdot ${lenTex(len, u)} = ${pTex(res.force, u)}`
  return {
    id: 'ersatz',
    title: 'Streckenlast ersetzen',
    question: T`Ersetze die Streckenlast durch eine Einzelkraft: Wie groß ist sie, und wo greift sie an? ($x$ vom linken Ende)`,
    choices,
    hint: load.shape === 'rect' ? 'Fläche unter der Last: Höhe mal Länge; Angriff in ihrer Mitte.' : 'Fläche des Dreiecks: halbe Höhe mal Länge; Angriff ein Drittel der Länge vom hohen Ende.',
    explanation: {
      detailed:
        load.shape === 'rect'
          ? T`$${formula}$, Angriff in der Mitte der Last bei $x = ${xL(res.x)}$. Einheitenprobe: $q_0$ ist eine Kraft je Länge, erst mal einer Länge wird daraus eine Kraft.`
          : T`$${formula}$, Angriff ein Drittel der Länge vom hohen Ende bei $x = ${xL(res.x)}$. Einheitenprobe: $q_0$ ist eine Kraft je Länge, erst mal einer Länge wird daraus eine Kraft.`,
      short: T`$F_q = ${pTex(res.force, u)}$ bei $x = ${xL(res.x)}$`,
    },
    established: [formula, `x_q = ${xL(res.x)}`],
    cards: [CARD_STRECKE, CARD_BUCHSTABEN],
  }
}

function whichStep(c: Ctx, rng: Rng): GuidedStep | null {
  const name = c.target.name
  const p = c.p.name
  const q = c.q.name
  const hasX = c.target.kind === 'along' && !isZero(c.target.dir!.ux)
  const hasY = c.target.kind === 'along' && !isZero(c.target.dir!.uy)
  const wrongs: Wrong[] = c.clamp
    ? [
        { content: T`$\sum F_y = 0$`, rule: 'tm-kommt-nicht-vor' },
        { content: T`$\sum M^{(${q})} = 0$`, rule: 'tm-zwei-unbekannte', why: { detailed: T`Um ${q} haben die Kräfte der Einspannung einen Hebelarm: In der Gleichung stünde $${name}$ zusammen mit $F_{${p}y}$${c.q.at.y !== c.p.at.y ? T` und $F_{${p}x}$` : ''}. Rechne um den Punkt, durch den die beiden Kräfte der Einspannung gehen.`, short: 'Um das freie Ende stehen mehrere Unbekannte da.' } },
        { content: T`$\sum F_x = 0$`, rule: 'tm-kommt-nicht-vor' },
      ]
    : [
        { content: T`$\sum F_y = 0$`, rule: hasY ? 'tm-zwei-unbekannte' : 'tm-kommt-nicht-vor' },
        { content: T`$\sum M^{(${q})} = 0$`, rule: 'tm-faellt-heraus' },
        { content: T`$\sum F_x = 0$`, rule: hasX ? 'tm-zwei-unbekannte' : 'tm-kommt-nicht-vor' },
      ]
  const choices = options(rng, T`$\sum M^{(${p})} = 0$`, wrongs)
  if (!choices) return null
  return {
    id: 'welche',
    title: 'Gleichung wählen',
    question: T`Mit welcher Gleichung bekommst du $${name}$ in einem Schritt?`,
    choices,
    hint: c.clamp ? T`Durch welchen Punkt gehen $F_{${p}x}$ und $F_{${p}y}$? Um diesen Punkt haben sie keinen Hebelarm.` : T`Durch welchen Punkt gehen die beiden anderen Unbekannten $F_{${p}x}$ und $F_{${p}y}$?`,
    explanation: {
      detailed: T`Durch ${p} gehen $F_{${p}x}$ und $F_{${p}y}$, ihre Hebelarme sind null. In $\sum M^{(${p})} = 0$ bleibt nur $${name}$ als Unbekannte.`,
      short: T`Um ${p} fallen die Kräfte ${c.clamp ? 'der Einspannung' : 'des Festlagers'} heraus.`,
    },
    established: T`\sum M^{(${p})} = 0`,
    cards: [CARD_GLEICHGEWICHT, c.clamp ? CARD_LAGER : CARD_MOMENT],
  }
}

// falsche Momentengleichungen aus typischen Fehlern (mit how und load wie in Stufe 4)
export function wrongEquations(c: Ctx, f: SFrame, eq: readonly LTerm[], rng: Rng): Wrong[] {
  const u = f.unit
  const special: Wrong[] = []
  const general: Wrong[] = []
  const correct = eqTex(eq, u)
  const isM = isMomentU(c.target)
  const add = (list: Wrong[], terms: readonly LTerm[], rule: string, how?: string, load?: number) => {
    const tex = eqTex(terms, u)
    if (tex === correct) return
    list.push({ content: `$${tex}$`, rule, value: solveTerms(terms, isM) ?? undefined, ...(how ? { how } : {}), ...(load !== undefined ? { load } : {}), terms })
  }
  const replace = (i: number, ts: readonly LTerm[]) => [...eq.slice(0, i), ...ts, ...eq.slice(i + 1)]
  const idx = eq.map((_, i) => i)
  const loadIdx = idx.filter((i) => eq[i].kind !== 'unknown')
  const p = c.p.at
  const pn = c.p.name
  const inEq = T`in $\sum M^{(${pn})} = 0$`
  const componentWords = (comp: 'x' | 'y', of: string) => {
    const word = comp === 'y' ? 'senkrechten' : 'waagrechten'
    return { of: `des ${word} Anteils ${of}`, subject: `den ${word} Anteil ${of}` }
  }
  const part = (t: LTerm): { readonly of: string; readonly subject: string } => {
    if (t.kind === 'unknown') {
      const two = eq.filter((x) => x.kind === 'unknown' && x.name === t.name).length > 1
      return two && t.comp ? componentWords(t.comp, T`von $${t.name}$`) : { of: T`von $${t.name}$`, subject: T`$${t.name}$` }
    }
    const words = loadWords(f.loads[t.src])
    if (t.kind === 'load' && eq.filter((x) => x.kind === 'load' && x.src === t.src).length > 1) return componentWords(t.comp, words.of)
    return words
  }
  const srcOf = (t: LTerm) => (t.kind === 'unknown' ? undefined : t.src)
  // Kraft eines schrägen Lagers senkrecht angesetzt
  if (inclinedU(c.target)) {
    const dx = c.target.at.x - p.x
    if (!near0(dx)) {
      const rest = eq.filter((t) => t.kind !== 'unknown')
      const up = ratSign(c.target.dir!.uy) >= 0 ? 1 : -1
      const kind = c.target.support.kind
      const how =
        kind === 'pendel'
          ? T`${inEq} die Kraft $${c.target.name}$ der Pendelstütze senkrecht ansetzt statt längs der Stütze`
          : kind === 'seil'
            ? T`${inEq} die Seilkraft $${c.target.name}$ senkrecht ansetzt statt längs des Seils`
            : T`${inEq} die Lagerkraft $${c.target.name}$ senkrecht ansetzt statt quer zur schrägen Gleitfläche`
      add(special, [{ kind: 'unknown', sign: (dx > 0 ? 1 : -1) * up > 0 ? 1 : -1, lever: lenOf(f, Q(dx)), frac: ONE, name: c.target.name }, ...rest], 'tm-lager-senkrecht', how)
    }
  }
  // Anteile vertauscht (3/5 statt 4/5)
  for (const i of rng.shuffle(idx)) {
    const t = eq[i]
    if ((t.kind === 'load' || t.kind === 'unknown') && !ratEq(t.frac, ONE)) {
      const w = part(t)
      const at = w.subject.startsWith('den ') ? `beim ${w.subject.slice(4)}` : `bei ${w.subject}`
      add(special, replace(i, [{ ...t, frac: ratSub(rat(7, 5), t.frac) }]), 'tm-komponenten-vertauscht', T`${inEq} ${at} die Seiten des Steigungsdreiecks vertauscht`, srcOf(t))
      break
    }
  }
  // waagrechter Anteil ohne Moment
  for (const i of rng.shuffle(loadIdx)) {
    const t = eq[i]
    if (t.kind === 'load' && t.comp === 'x') {
      add(special, replace(i, []), 'tm-waagrecht-ohne-moment', `das Moment des waagrechten Anteils ${loadWords(f.loads[t.src]).of} weglässt`, t.src)
      break
    }
  }
  // schräge Last nicht zerlegt: ganzer Betrag mit dem waagrechten Abstand
  for (const s of rng.shuffle([...new Set(loadIdx.map((i) => eq[i]).flatMap((t) => (t.kind === 'load' && !ratEq(t.frac, ONE) ? [t.src] : [])))])) {
    const l = f.loads[s]
    if (l.kind !== 'force') continue
    const dx = l.at.x - p.x
    if (near0(dx)) continue
    const sy = ratSign(l.dir.uy)
    const others = eq.filter((t) => !(t.kind === 'load' && t.src === s))
    const first = eq.findIndex((t) => t.kind === 'load' && t.src === s)
    const term: LTerm = { kind: 'load', sign: (dx > 0 ? 1 : -1) * (sy === 0 ? 1 : sy) > 0 ? 1 : -1, lever: lenOf(f, Q(dx)), mag: l.mag, frac: ONE, src: s, comp: 'y', ...(l.known ? { name: l.label } : {}) }
    add(special, [...others.slice(0, first), term, ...others.slice(first)], 'tm-nicht-zerlegt', T`${inEq} die schräge Kraft $${l.label}$ nicht zerlegt und mit ihrem ganzen Betrag ansetzt`, s)
    break
  }
  // Gewicht über die Rolle senkrecht am Tragwerk angesetzt
  const ropeIdx = f.loads.findIndex((l) => l.kind === 'rope')
  if (ropeIdx >= 0) {
    const l = f.loads[ropeIdx]
    if (l.kind === 'rope' && !near0(l.at.x - p.x)) {
      const dx = l.at.x - p.x
      const others = eq.filter((t) => !(t.kind === 'load' && t.src === ropeIdx))
      const first = Math.max(0, eq.findIndex((t) => t.kind === 'load' && t.src === ropeIdx))
      const term: LTerm = { kind: 'load', sign: dx > 0 ? -1 : 1, lever: lenOf(f, Q(dx)), mag: l.mag, frac: ONE, src: ropeIdx, comp: 'y' }
      add(special, [...others.slice(0, first), term, ...others.slice(first)], 'tm-seil-umlenkung', T`${inEq} das Gewicht $${l.label}$ senkrecht am Tragwerk ansetzt statt in Seilrichtung`, ropeIdx)
    }
  }
  if (c.clamp && loadIdx.length > 0) add(special, eq.filter((t) => !(t.kind === 'unknown' && t.moment)), 'tm-einspannung-ohne-moment')
  // Drehsinn: ein Glied mit falschem Vorzeichen (bevorzugt eines mit Plus)
  const plus = loadIdx.filter((i) => eq[i].kind !== 'unknown' && eq[i].sign > 0)
  const flip = plus.length > 0 ? plus : loadIdx
  if (flip.length > 0) {
    const i = rng.pick(flip)
    const t = eq[i]
    if (t.kind !== 'unknown') add(general, replace(i, [{ ...t, sign: (t.sign * -1) as 1 | -1 }]), 'tm-drehsinn', T`${inEq} den Drehsinn ${part(t).of} vertauscht`, t.src)
  }
  // Hebelarm zum anderen Punkt
  for (const i of rng.shuffle(loadIdx)) {
    const t = eq[i]
    if (t.kind !== 'load' || t.comp !== 'y') continue
    const x = pointOf(f, f.loads[t.src]).x
    const wrong = lenOf(f, ratSub(x, Q(c.q.at.x)))
    if (isZero(wrong) || ratEq(wrong, t.lever)) continue
    add(general, replace(i, [{ ...t, lever: wrong }]), 'tm-hebelarm', `den Hebelarm ${part(t).of} von ${c.q.name} aus misst statt von ${pn}`, t.src)
    break
  }
  // Kraft ohne Hebelarm: Die Einheiten passen nicht mehr
  for (const i of rng.shuffle(loadIdx)) {
    const t = eq[i]
    if (t.kind !== 'load') continue
    add(general, replace(i, [{ ...t, bare: true }]), 'tm-ohne-hebelarm', `${part(t).subject} ohne Hebelarm in die Momentensumme nimmt`, t.src)
    break
  }
  // Einzelmoment mit Abstand malgenommen
  for (const i of loadIdx) {
    const t = eq[i]
    if (t.kind !== 'moment') continue
    const l = f.loads[t.src]
    if (l.kind !== 'moment' || near0(l.at.x - p.x)) continue
    add(general, replace(i, [{ kind: 'load', sign: t.sign, lever: lenOf(f, Q(l.at.x - p.x)), mag: t.mag, frac: ONE, src: t.src, comp: 'y', ...(t.name ? { name: t.name } : {}) }]), 'tm-moment-mal-abstand', T`das Einzelmoment $${l.label}$ mit seinem Abstand zu ${pn} malnimmt`, t.src)
  }
  const s = rng.shuffle(special)
  return [...s.slice(0, 2), ...rng.shuffle([...general, ...s.slice(2)])]
}

function equationStep(c: Ctx, eq: readonly LTerm[], rng: Rng): { readonly step: GuidedStep; readonly wrongs: readonly Wrong[] } | null {
  const p = c.p.name
  const u = unitOf(c)
  const wrongs = wrongEquations(c, c.f, eq, rng)
  const correctValue = solveTerms(eq, isMomentU(c.target))!
  const choices = options(rng, `$${eqTex(eq, u)}$`, wrongs, correctValue)
  if (!choices) return null
  const notes: string[] = []
  if (c.f.loads.some((l) => l.kind === 'line')) notes.push('Die Streckenlast steht mit ihrer Ersatzkraft da.')
  if (hasRope(c.f)) notes.push('Das Seil über die Rolle zieht mit $G$ in Seilrichtung.')
  const cards = [CARD_MOMENT, CARD_GLEICHGEWICHT, CARD_BUCHSTABEN]
  if (tall(c.f)) cards.push(CARD_RAHMEN)
  if (inclinedU(c.target)) cards.push(CARD_SCHRAEGES_LAGER)
  if (hasRope(c.f)) cards.push(CARD_ROLLE)
  if (hasSlanted(c.f)) cards.push(CARD_SCHRAEG)
  const extra = notes.length > 0 ? ` ${notes.join(' ')}` : ''
  return {
    step: {
      id: 'momente',
      title: 'Gleichung aufstellen',
      question: T`Welche Gleichung ist $\sum M^{(${p})} = 0$? ${SIGN_NOTE}`,
      choices,
      hint: T`Jeder Anteil einer Kraft mal seinem Hebelarm zu ${p}, Vorzeichen aus dem Drehsinn um ${p}. Schräge Kräfte zerlegst du mit dem Steigungsdreieck (schräge Seite 5). Ein Einzelmoment zählt ohne Hebelarm. Einheitenprobe: Jedes Glied ist ein Moment, also Kraft mal Länge.${extra}`,
      explanation: {
        detailed: T`Um ${p} hat jeder Anteil seinen eigenen Hebelarm: Senkrechte Anteile zählen mit dem waagrechten Abstand, waagrechte mit dem Höhenunterschied ($M^{(${p})} = (x - x_${p})\,F_y - (y - y_${p})\,F_x$). Gegen den Uhrzeigersinn ist positiv. Jedes Glied hat die Einheit eines Moments: Kraft mal Länge wie $F\cdot ${u}$ oder $q_0\,${u}^2$, oder ein Einzelmoment wie $M_0$.${extra}`,
        short: T`Jeder Anteil mal seinem Hebelarm zu ${p}, Vorzeichen aus dem Drehsinn.`,
      },
      established: eqTex(eq, u),
      cards,
    },
    wrongs,
  }
}

export function signMeaning(u: SUnknown, v: Poly): string {
  // Bei Termen hängt das Vorzeichen von den Buchstaben ab: nur ein Hinweis, wenn alle Glieder negativ sind
  if (v.length === 0 || v.some((m) => ratSign(m.coef) > 0)) return ''
  if (u.kind === 'm') return ' Das Minus heißt: Das Moment dreht andersherum als angenommen, also im Uhrzeigersinn.'
  if (u.kind === 'along' && u.support.kind === 'pendel') return ' Das Minus heißt: Die Pendelstütze wird nicht gezogen, sondern gedrückt.'
  return ' Das Minus heißt: Die Kraft zeigt andersherum als angenommen.'
}

// „Warum ist das falsch?“ zur Einheitenprobe mit der Längeneinheit der Aufgabe
export function einheitWhy(u: LenUnit): Explanation {
  return {
    detailed: T`Mach die **Einheitenprobe**: In einer Kraft hat jedes Glied die Einheit einer Kraft, also $F$, $q_0$ **mal** einer Länge ($q_0\,${u}$) und $M_0$ **durch** eine Länge ($\frac{M_0}{${u}}$). In einem Moment kommt in jedem Glied eine Länge dazu ($F${u}$, $q_0\,${u}^2$, $M_0$). Passt ein Glied nicht, fehlt irgendwo ein Hebelarm oder eine Länge, oder es steht eine zu viel.`,
    short: 'Einheitenprobe: Jedes Glied muss dieselbe Einheit haben.',
  }
}

// ein Glied verliert seine Länge oder bekommt eine dazu (Einheitenprobe): q_0 a → q_0, M_0/a → M_0
export function unitSlip(v: Poly): Poly | null {
  const i = v.findIndex((m) => m.letter === 'q' || m.letter === 'M')
  if (i < 0) return null
  const m = v[i]
  return [...v.slice(0, i), { ...m, pow: m.letter === 'q' ? m.pow - 1 : m.pow + 1 }, ...v.slice(i + 1)]
}

export const answerOf = (name: string, value: Poly, dim: Dim, wrongs: readonly Wrong[], follow?: LetterAnswer['follow']): LetterAnswer => ({
  name,
  value,
  dim,
  wrongs: wrongs.flatMap((w) => (w.value && !pEq(w.value, value) ? [{ rule: w.rule, value: w.value, ...(w.why ? { why: w.why } : {}) }] : [])),
  ...(follow ? { follow } : {}),
})

export function valueStep(c: Ctx, eq: readonly LTerm[], wrongEqs: readonly Wrong[], rng: Rng, displayName = c.target.name): { readonly step: GuidedStep; readonly answer: LetterAnswer; readonly wrongs: readonly Wrong[] } | null {
  const u = unitOf(c)
  const isM = isMomentU(c.target)
  const value = solveTerms(eq, isM)!
  const fmt = (v: Poly) => `$${displayName} = ${pTex(v, u)}$`
  const wrongs: Wrong[] = [{ content: fmt(pNeg(value)), rule: 'tm-aufloesen', value: pNeg(value) }]
  const coef = eq.reduce((acc, t) => ratAdd(acc, coefOf(t)), ZERO)
  if (!isM) {
    // nicht durch den Hebelarm geteilt: Es bleibt ein Moment stehen
    const v = pShift(pScale(value, coef), 1)
    wrongs.push({ content: fmt(v), rule: 'tm-nicht-geteilt', value: v })
  }
  const slip = unitSlip(value)
  if (slip) wrongs.push({ content: fmt(slip), rule: 'tm-einheit', value: slip, why: einheitWhy(u) })
  for (const w of rng.shuffle([...wrongEqs])) if (w.value) wrongs.push({ content: fmt(w.value), rule: w.rule, value: w.value })
  const choices = options(rng, fmt(value), [wrongs[0], ...rng.shuffle(wrongs.slice(1))], value)
  if (!choices) return null
  const answer = answerOf(displayName, value, isM ? 'moment' : 'force', wrongs)
  const step: GuidedStep = {
    id: 'wert',
    title: 'Auflösen',
    question: T`Löse nach $${displayName}$ auf.`,
    choices,
    hint: 'Bring die bekannten Glieder auf die andere Seite und teile durch alles, was vor der Unbekannten steht, auch durch die Länge. Einheitenprobe: Eine Kraft hat die Einheit von $F$, also $q_0$ mit einer Länge und $M_0$ durch eine Länge.',
    explanation: {
      detailed: T`Aus $${eqTex(eq, u)}$ folgt $${displayName} = ${pTex(value, u)}$.${signMeaning(c.target, value)} Einheitenprobe: Jedes Glied ist ${isM ? 'ein Moment (Kraft mal Länge)' : 'eine Kraft'}.`,
      short: T`$${displayName} = ${pTex(value, u)}$`,
    },
    established: `${displayName} = ${pTex(value, u)}`,
    cards: [CARD_GLEICHGEWICHT, CARD_BUCHSTABEN],
  }
  return { step, answer, wrongs }
}

// Glied einer Kräftesumme
type FTerm = { readonly sign: 1 | -1; readonly mag: Poly; readonly frac: Rational; readonly src: number | 'lager' }
const fValue = (t: FTerm) => pScale(t.mag, ratMul(rat(t.sign), t.frac))

function forceTerms(c: Ctx, ax: 'x' | 'y'): FTerm[] {
  const out: FTerm[] = []
  for (const u of c.unknowns) {
    if (u.kind !== 'along') continue
    const k = ax === 'x' ? u.dir!.ux : u.dir!.uy
    if (!isZero(k)) out.push({ sign: sgn(k), mag: val(c, u.name), frac: ratAbs(k), src: 'lager' })
  }
  c.f.loads.forEach((l, i) => {
    if (l.kind === 'moment') return
    if (l.kind === 'line') {
      if (ax === 'y') out.push({ sign: -1, mag: lineRes(c.f, l).force, frac: ONE, src: i })
      return
    }
    const k = ax === 'x' ? l.dir.ux : l.dir.uy
    if (!isZero(k)) out.push({ sign: sgn(k), mag: l.mag, frac: ratAbs(k), src: i })
  })
  return out
}

function sumTex(name: string, terms: readonly FTerm[], unit: LenUnit): string {
  return `${name}${terms.map((t) => `${t.sign < 0 ? ' - ' : ' + '}${t.src === 'lager' ? pFactorTex(t.mag, unit) : pTex(t.mag, unit, true)}${ratEq(t.frac, ONE) ? '' : `\\cdot ${fracTex(t.frac)}`}`).join('')} = 0`
}
const solveSum = (terms: readonly FTerm[]) => pNeg(pAdd(...terms.map(fValue)))

function forceStep(c: Ctx, ax: 'x' | 'y', rng: Rng, targetBox: number): { readonly step: GuidedStep; readonly answer: LetterAnswer } | null {
  const u = unitOf(c)
  const name = `F_{${c.p.name}${ax}}`
  const terms = forceTerms(c, ax)
  const value = solveSum(terms)
  const fmt = (v: Poly) => `$${name} = ${pTex(v, u)}$`
  const wrongs: Wrong[] = []
  const alt = (ts: readonly FTerm[], rule: string) => {
    const v = solveSum(ts)
    wrongs.push({ content: fmt(v), rule, value: v })
  }
  const lagerIdx = terms.findIndex((t) => t.src === 'lager')
  const lager = lagerIdx >= 0 ? terms[lagerIdx] : null
  const special: Wrong[] = []
  if (lager && !ratEq(lager.frac, ONE)) alt(ax === 'y' ? terms.map((t, i) => (i === lagerIdx ? { ...t, frac: ONE } : t)) : terms.filter((_, i) => i !== lagerIdx), 'tm-lager-senkrecht')
  const ropeAt = c.f.loads.findIndex((l) => l.kind === 'rope')
  if (ropeAt >= 0) {
    const rope = c.f.loads[ropeAt]
    if (rope.kind === 'rope') {
      const rest = terms.filter((t) => t.src !== ropeAt)
      alt(ax === 'y' ? [...rest, { sign: -1, mag: rope.mag, frac: ONE, src: ropeAt }] : rest, 'tm-seil-umlenkung')
    }
  }
  for (const i of rng.shuffle(terms.map((_, k) => k))) {
    const t = terms[i]
    if (!ratEq(t.frac, ONE)) {
      alt(
        terms.map((x, k) => (k === i ? { ...x, frac: ratSub(rat(7, 5), x.frac) } : x)),
        'tm-komponenten-vertauscht',
      )
      break
    }
  }
  special.push(...wrongs.splice(0))
  const loadIdx = terms.map((_, k) => k).filter((k) => terms[k].src !== 'lager')
  for (const i of rng.shuffle(loadIdx)) {
    alt(
      terms.filter((_, k) => k !== i),
      ax === 'x' && !ratEq(terms[i].frac, ONE) ? 'tm-fx-vergessen' : 'tm-last-vergessen',
    )
    break
  }
  if (ax === 'y')
    for (const i of rng.shuffle(loadIdx)) {
      if (ratEq(terms[i].frac, ONE)) continue
      alt(
        terms.map((x, k) => (k === i ? { ...x, frac: ONE } : x)),
        'tm-nicht-zerlegt',
      )
      break
    }
  if (lager && !pIsZero(lager.mag)) alt(terms.map((t, i) => (i === lagerIdx ? { ...t, sign: (t.sign * -1) as 1 | -1 } : t)), 'tm-fy-vorzeichen')
  if (!pIsZero(value)) wrongs.push({ content: fmt(pNeg(value)), rule: 'tm-aufloesen', value: pNeg(value) })
  const choices = options(rng, fmt(value), [...rng.shuffle(special).slice(0, 2), ...rng.shuffle(wrongs), ...special.slice(2)], value)
  if (!choices) return null
  const extra: Wrong[] = loadIdx.flatMap((i) => {
    const out: Wrong[] = [{ content: '', rule: ax === 'x' && !ratEq(terms[i].frac, ONE) ? 'tm-fx-vergessen' : 'tm-last-vergessen', value: solveSum(terms.filter((_, k) => k !== i)) }]
    if (ax === 'y' && !ratEq(terms[i].frac, ONE)) out.push({ content: '', rule: 'tm-nicht-zerlegt', value: solveSum(terms.map((x, k) => (k === i ? { ...x, frac: ONE } : x))) })
    return out
  })
  const follow = lager ? [{ from: targetBox, slope: ratMul(rat(-lager.sign), lager.frac) }] : undefined
  const answer = answerOf(name, value, 'force', [...special, ...wrongs, ...extra], follow)
  const tex = sumTex(name, terms, u)
  const insert = lager ? T` Setze $${c.target.name}$ mit Vorzeichen ein.` : ''
  const step: GuidedStep = {
    id: `f${ax}`,
    title: ax === 'x' ? 'Waagrechte Kräfte' : 'Senkrechte Kräfte',
    question: T`Aus $\sum F_${ax} = 0$: Wie groß ist $${name}$?${insert}`,
    choices,
    hint:
      ax === 'x'
        ? 'Alle waagrechten Anteile: nach rechts positiv. Eine schräge Kraft zählt mit ihrem waagrechten Anteil, eine schräge Lagerkraft auch.'
        : 'Alle senkrechten Anteile: nach oben positiv. Lasten nach unten negativ, eine Streckenlast mit ihrer Ersatzkraft, schräge Kräfte mit ihrem senkrechten Anteil.',
    explanation: { detailed: T`$${tex}$, also $${name} = ${pTex(value, u)}$.`, short: T`$${name} = ${pTex(value, u)}$` },
    established: [tex, `${name} = ${pTex(value, u)}`],
    cards: [CARD_GLEICHGEWICHT, ...(lager && !ratEq(lager.frac, ONE) ? [CARD_SCHRAEGES_LAGER] : []), ...(hasSlanted(c.f) ? [CARD_SCHRAEG] : [])],
  }
  return { step, answer }
}

// Probe: neue Momentengleichung um den anderen Punkt; mit den Ergebnissen fallen die Glieder jedes Buchstabens weg
function probeStep(c: Ctx, rng: Rng): GuidedStep | null {
  const q = c.q.name
  const p = c.p.name
  const u = unitOf(c)
  const choices = options(rng, T`$\sum M^{(${q})} = 0$`, [
    { content: T`$\sum M^{(${p})} = 0$`, rule: 'tm-probe-gleiche' },
    { content: T`$\sum F_y = 0$`, rule: 'tm-probe-gleiche' },
    { content: T`$\sum F_x = 0$`, rule: 'tm-probe-gleiche' },
  ])
  if (!choices) return null
  const terms: LTerm[] = []
  for (const x of c.unknowns) terms.push(...unknownTerms(c.f, x, c.q.at))
  c.f.loads.forEach((l, i) => terms.push(...loadTerms(c.f, l, i, c.q.at)))
  // eingesetzt: Unbekannte mit ihrem Wert
  let total: Poly = ZERO_POLY
  for (const t of terms) {
    if (t.kind === 'unknown') {
      const v = val(c, t.name)
      total = pAdd(total, t.moment ? pScale(v, rat(t.sign)) : pShift(pScale(v, ratMul(rat(t.sign), ratMul(t.lever, t.frac))), 1))
    } else total = pAdd(total, termValue(t))
  }
  if (!pIsZero(total)) throw new Error('Probe geht nicht auf')
  const tex = eqTex(terms, u)
  const rows: string[] = []
  const parts = terms.map((t, i) => termTex(t, i === 0, u))
  for (let i = 0; i < parts.length; i += 3) rows.push(parts.slice(i, i + 3).join(''))
  rows[rows.length - 1] += ' = 0'
  const letters = pLetters(pAdd(...terms.filter((t) => t.kind !== 'unknown').map(termValue)))
  const each = letters.map((l) => `$${LETTER_TEX[l]}$`)
  const listText = each.length <= 1 ? each.join('') : `${each.slice(0, -1).join(', ')} und ${each[each.length - 1]}`
  return {
    id: 'probe',
    title: 'Probe',
    question: 'Mit welcher Gleichung prüfst du die Ergebnisse?',
    choices,
    hint: 'Eine Gleichung, die du schon benutzt hast, geht mit deinen Ergebnissen immer auf und prüft nichts. Nimm eine neue, zum Beispiel die Momente um einen anderen Punkt.',
    explanation: {
      detailed: T`Um ${q} hast du noch keine Gleichung gerechnet: $${tex}$. Setzt du deine Ergebnisse ein, heben sich die Glieder mit ${listText} jeweils ganz weg. Die Probe geht auf, egal wie groß die Lasten sind.`,
      short: 'Neue Momentengleichung um den anderen Punkt.',
    },
    established: [T`\sum M^{(${q})}\colon\ ${rows[0]}`, ...rows.slice(1).map((r) => T`\qquad ${r.trimStart()}`), T`\text{eingesetzt: } 0 = 0\ \checkmark`],
    cards: [CARD_GLEICHGEWICHT, CARD_BUCHSTABEN],
  }
}

// ---------------------------------------------------------------- Grenzfall

type Limit = { readonly letter: Letter; readonly bound: Poly; readonly sense: 'max' | 'min' }

// Last, deren Größe offen ist: Ihr Buchstabe wirkt in der Lagerkraft R gegen alle anderen; Grenze aus R = 0
function limitOf(R: Poly, rng: Rng): Limit | null {
  const candidates: Limit[] = []
  for (const letter of ['F', 'G'] as const) {
    const c = pCoef(R, letter)
    if (isZero(c)) continue
    const rest = pWithout(R, letter)
    if (rest.length === 0 || rest.length !== R.length - 1) continue
    // alle übrigen Glieder mit dem anderen Vorzeichen (sonst gäbe es Werte, bei denen das Lager nie bzw. immer abhebt)
    if (!rest.every((m) => ratSign(m.coef) === -ratSign(c))) continue
    const bound = pScale(rest, ratDiv(rat(-1), c))
    candidates.push({ letter, bound, sense: ratSign(c) < 0 ? 'max' : 'min' })
  }
  if (candidates.length === 0) return null
  return candidates.find((x) => x.letter === 'F') && rng.chance(0.75) ? candidates.find((x) => x.letter === 'F')! : rng.pick(candidates)
}

const limitTex = (lim: Limit, bound: Poly, unit: LenUnit, flipped = false) => {
  const le = (lim.sense === 'max') !== flipped
  return `${LETTER_TEX[lim.letter]} ${le ? '\\le' : '\\ge'} ${pTex(bound, unit)}`
}

function conditionStep(c: Ctx, rng: Rng): GuidedStep | null {
  const R = c.target.name
  const s = c.target.support
  const fy = `F_{${c.p.name}y}`
  const seil = s.kind === 'seil'
  // nennt die Regel, aber nicht die Bedingung selbst (das wäre die Antwort des Schritts)
  const flipWhy: Explanation = seil
    ? { detailed: T`$S$ ist als Zug angesetzt, und ein Seil kann **nur ziehen**. Ein negatives $S$ hieße: Das Seil müsste drücken; es würde schlaff. Welche Werte von $S$ sind also möglich, solange es gespannt ist?`, short: 'Ein Seil kann nur ziehen.' }
    : { detailed: T`$${R}$ ist drückend angesetzt, und ein Lager, auf dem das Tragwerk nur aufliegt, kann **nur drücken**. Ein negatives $${R}$ hieße: Das Lager müsste ziehen; das kann es nicht, das Tragwerk hebt ab. Welche Werte von $${R}$ sind also möglich, solange es aufliegt?`, short: 'Ein Auflager kann nur drücken.' }
  const wrongs: Wrong[] = [
    { content: T`$${R} \le 0$`, rule: 'tm-abheben-vorzeichen', why: flipWhy },
    { content: T`$${fy} \ge 0$`, rule: 'tm-grenze-anderes-lager' },
    { content: T`$${fy} \le 0$`, rule: 'tm-grenze-anderes-lager' },
  ]
  const choices = options(rng, T`$${R} \ge 0$`, wrongs)
  if (!choices) return null
  return {
    id: 'bedingung',
    title: 'Bedingung',
    question: seil ? T`Das Seil kann nur ziehen. Welche Bedingung muss gelten, damit es gespannt bleibt?` : T`Das Lager in ${s.name} kann nur drücken. Welche Bedingung muss gelten, damit das Tragwerk dort nicht abhebt?`,
    choices,
    hint: seil ? T`$S$ ist als Zug angesetzt, vom Tragwerk weg zum Seil. Ein Seil kann nicht drücken.` : T`$${R}$ ist so angesetzt, dass es gegen das Tragwerk drückt. Was hieße ein negatives Ergebnis?`,
    explanation: {
      detailed: seil
        ? T`$S$ ist als Zug angesetzt. Käme $S < 0$ heraus, müsste das Seil drücken: Es würde schlaff, das Modell gilt nicht mehr. Solange $S \ge 0$ ist, bleibt es gespannt. Das Festlager in ${c.p.name} hält in jede Richtung; dort gibt es keine Bedingung.`
        : T`$${R}$ ist drückend angesetzt. Käme $${R} < 0$ heraus, müsste das Lager ziehen, das kann es nicht: Das Tragwerk hebt ab. Solange $${R} \ge 0$ ist, liegt es auf. Das Festlager in ${c.p.name} hält in jede Richtung; dort gibt es keine Bedingung.`,
      short: T`$${R} \ge 0$`,
    },
    established: T`${R} \ge 0`,
    cards: [CARD_GRENZFALL],
  }
}

function limitStep(c: Ctx, lim: Limit, wrongR: readonly Wrong[], rng: Rng): { readonly step: GuidedStep; readonly answer: LetterAnswer } | null {
  const u = unitOf(c)
  const R = c.target.name
  const Rv = val(c, R)
  const sym = LETTER_TEX[lim.letter]
  const fmt = (b: Poly, flipped = false) => `$${limitTex(lim, b, u, flipped)}$`
  const wrongs: Wrong[] = [{ content: fmt(lim.bound, true), rule: 'tm-grenze-umgedreht', value: lim.bound }]
  // Grenze aus der Kraft im Festlager (falsches Lager)
  const fy = val(c, `F_{${c.p.name}y}`)
  const cf = pCoef(fy, lim.letter)
  if (!isZero(cf)) {
    const b = pScale(pWithout(fy, lim.letter), ratDiv(rat(-1), cf))
    if (!pIsZero(b) && !pEq(b, lim.bound)) wrongs.push({ content: fmt(b), rule: 'tm-grenze-anderes-lager', value: b })
  }
  // Grenzen aus falschen Werten von R (Fehler in der Momentengleichung oder beim Auflösen)
  for (const w of wrongR) {
    if (!w.value || pDim(w.value) !== 'force') continue
    const cw = pCoef(w.value, lim.letter)
    if (isZero(cw) || ratSign(cw) !== ratSign(pCoef(Rv, lim.letter))) continue
    const b = pScale(pWithout(w.value, lim.letter), ratDiv(rat(-1), cw))
    if (pIsZero(b) || pEq(b, lim.bound) || b.some((m) => ratSign(m.coef) < 0)) continue
    wrongs.push({ content: fmt(b), rule: w.rule, value: b, ...(w.why ? { why: w.why } : {}) })
  }
  const choices = options(rng, fmt(lim.bound), [wrongs[0], ...rng.shuffle(wrongs.slice(1))])
  if (!choices) return null
  const word = lim.sense === 'max' ? 'höchstens' : 'mindestens'
  const c0 = pCoef(Rv, lim.letter)
  const rest = pWithout(Rv, lim.letter)
  const flipNote = ratSign(c0) < 0 ? T` Beim Teilen durch die negative Zahl vor $${sym}$ dreht sich das Ungleichheitszeichen um.` : ''
  const answer = { ...answerOf(`${sym}_{\\${lim.sense}}`, lim.bound, pDim(lim.bound) ?? 'force', wrongs.slice(1)), limitFollow: { from: 0, letter: lim.letter } }
  const step: GuidedStep = {
    id: 'grenze',
    title: 'Grenze',
    question: T`Wie groß ${lim.sense === 'max' ? 'darf' : 'muss'} $${sym}$ ${word} sein?`,
    choices,
    hint: T`Setze $${R}$ aus der Momentengleichung in die Bedingung ein und löse die Ungleichung nach $${sym}$ auf. Teilst du durch eine negative Zahl, dreht sich das Zeichen um.`,
    explanation: {
      detailed: T`$${R} = ${pTex(Rv, u)} \ge 0$. Bring die Glieder ohne $${sym}$ auf die andere Seite: $${pTex(force(lim.letter, c0), u)} \ge ${pTex(pNeg(rest), u)}$.${flipNote} Also $${limitTex(lim, lim.bound, u)}$. Im Grenzfall ist $${R} = 0$.`,
      short: T`$${limitTex(lim, lim.bound, u)}$`,
    },
    established: [`${R} = ${pTex(Rv, u)} \\ge 0`, limitTex(lim, lim.bound, u)],
    cards: [CARD_GRENZFALL, CARD_BUCHSTABEN],
  }
  return { step, answer }
}

// ---------------------------------------------------------------- Überlagern

// Lastfälle mit Worten (docs/MECHANIK.md: M^{(A)} meint in der App den Bezugspunkt, darum keine hochgestellte Zahl)
// (klein, damit Name und Kästchen im freien Modus auch am Handy nebeneinander passen)
const caseName = (name: string, k: 1 | 2) => `${name}\\,{\\scriptsize\\text{(Lastfall ${k})}}`

function sub(f: SFrame, idx: readonly number[]): SFrame {
  return { ...f, loads: idx.map((i) => f.loads[i]) }
}

// Lasten in zwei Lastfälle: nach Buchstaben (F zuerst), sonst die erste Last gegen die übrigen
function splitCases(f: SFrame, rng: Rng): readonly [number[], number[]] | null {
  const lettersOf = (l: SLoad): Letter[] => (l.kind === 'line' ? ['q'] : pLetters(l.mag))
  const idx = f.loads.map((_, i) => i)
  const withF = idx.filter((i) => lettersOf(f.loads[i]).includes('F'))
  const others = idx.filter((i) => !withF.includes(i))
  if (withF.length > 0 && others.length > 0) return [withF, others]
  if (idx.length < 2) return null
  const cut = rng.int(1, idx.length - 1)
  return [idx.slice(0, cut), idx.slice(cut)]
}

function caseText(f: SFrame, idx: readonly number[]): string {
  const names = idx.map((i) => {
    const l = f.loads[i]
    return l.kind === 'line' ? (l.shape === 'rect' ? 'die Streckenlast' : 'die Dreieckslast') : l.kind === 'rope' ? T`das Gewicht $${l.label}$` : l.kind === 'moment' ? T`das Moment $${l.label}$` : T`$${l.label}$`
  })
  return names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}`
}

function caseStep(c: Ctx, k: 1 | 2, idx: readonly number[], figure: PlanarFigure, rng: Rng): { readonly step: GuidedStep; readonly value: Poly; readonly wrongs: readonly Wrong[] } | null {
  const u = unitOf(c)
  const f = sub(c.f, idx)
  const cc: Ctx = { ...c, f }
  const eq = momentEquation(cc, f)
  const isM = isMomentU(c.target)
  const value = solveTerms(eq, isM)
  if (!value || pIsZero(value)) return null
  const name = c.target.name
  const fmt = (v: Poly) => `$${name} = ${pTex(v, u)}$`
  const eqWrongs = wrongEquations(cc, f, eq, rng).filter((w) => w.value)
  const wrongs: Wrong[] = [{ content: fmt(pNeg(value)), rule: 'tm-aufloesen', value: pNeg(value) }, ...eqWrongs.map((w) => ({ ...w, content: fmt(w.value!) }))]
  const slip = unitSlip(value)
  if (slip) wrongs.push({ content: fmt(slip), rule: 'tm-einheit', value: slip, why: einheitWhy(u) })
  const choices = options(rng, fmt(value), [...rng.shuffle(wrongs)], value)
  if (!choices) return null
  return {
    step: {
      id: `lastfall-${k}`,
      title: `Lastfall ${k}`,
      question: T`Lastfall ${k}: nur ${caseText(c.f, idx)}. Wie groß ist $${name}$ in diesem Lastfall?`,
      choices,
      hint: T`Rechne, als gäbe es nur diese Lasten: Momente um ${c.p.name}, dann auflösen.`,
      explanation: {
        detailed: T`Nur mit den Lasten von Lastfall ${k}: $\sum M^{(${c.p.name})} = 0\colon\ ${eqTex(eq, u)}$, also $${name} = ${pTex(value, u)}$ in Lastfall ${k}.`,
        short: T`Lastfall ${k}: $${name} = ${pTex(value, u)}$`,
      },
      established: [T`\text{Lastfall ${k}: }${eqTex(eq, u)}`, T`\text{Lastfall ${k}: }${name} = ${pTex(value, u)}`],
      cards: [CARD_UEBERLAGERN, CARD_MOMENT],
      statics: figure,
    },
    value,
    wrongs,
  }
}

function sumStep(c: Ctx, v1: Poly, v2: Poly, rng: Rng): { readonly step: GuidedStep; readonly answer: LetterAnswer } | null {
  const u = unitOf(c)
  const name = c.target.name
  const total = pAdd(v1, v2)
  const fmt = (v: Poly) => `$${name} = ${pTex(v, u)}$`
  const forgot: Explanation = {
    detailed: T`Beim Überlagern zählen **alle** Lastfälle: Unter allen Lasten ist $${name}$ die Summe aus $${name}$ in Lastfall 1 und $${name}$ in Lastfall 2. Das gilt, weil die Gleichgewichtsbedingungen in den Lasten linear sind.`,
    short: 'Alle Lastfälle addieren.',
  }
  const minus: Explanation = {
    detailed: T`Die Ergebnisse der Lastfälle werden **addiert**, jedes mit seinem eigenen Vorzeichen. Zeigt die Lagerkraft in einem Lastfall andersherum, steckt das Minus schon in dessen Ergebnis; abziehen darfst du nichts.`,
    short: 'Lastfälle addieren, nicht abziehen.',
  }
  const wrongs: Wrong[] = [
    { content: fmt(v1), rule: 'tm-lastfall-vergessen', value: v1, why: forgot },
    { content: fmt(v2), rule: 'tm-lastfall-vergessen', value: v2, why: forgot },
    { content: fmt(pSub(v1, v2)), rule: 'tm-lastfall-vorzeichen', value: pSub(v1, v2), why: minus },
    { content: fmt(pSub(v2, v1)), rule: 'tm-lastfall-vorzeichen', value: pSub(v2, v1), why: minus },
  ]
  const choices = options(rng, fmt(total), rng.shuffle(wrongs), total)
  if (!choices) return null
  const answer = answerOf(name, total, isMomentU(c.target) ? 'moment' : 'force', wrongs, [
    { from: 0, slope: ONE },
    { from: 1, slope: ONE },
  ])
  return {
    step: {
      id: 'summe',
      title: 'Überlagern',
      question: T`Beide Lastfälle zusammen: Wie groß ist $${name}$?`,
      choices,
      hint: 'Die Lagerkräfte hängen linear von den Lasten ab: Die Ergebnisse der Lastfälle werden mit ihren Vorzeichen addiert.',
      explanation: {
        detailed: T`Lastfall 1 gibt $${name} = ${pTex(v1, u)}$, Lastfall 2 gibt $${name} = ${pTex(v2, u)}$. Zusammen: $${name} = ${pFactorTex(v1, u, false)} + ${pFactorTex(v2, u, false)} = ${pTex(total, u)}$.`,
        short: T`$${name} = ${pTex(total, u)}$`,
      },
      established: `${name} = ${pFactorTex(v1, u)} + ${pFactorTex(v2, u)} = ${pTex(total, u)}`,
      cards: [CARD_UEBERLAGERN],
    },
    answer,
  }
}

// ---------------------------------------------------------------- Typischen Fehler zeigen (wie Schritt 1b-2b)

// Stelle, an der die Werte für Tests als Zahlen stehen
const MISTAKE_ENV: LetterEnv = { F: 1.3, G: 0.7, q: 1.1, M: 2.3, L: 1.7 }

// Falsche Ersatzkräfte der Streckenlast: das Tragwerk mit einer Einzelkraft an ihrer Stelle, wie sie jemand mit dem Fehler
// in alle Gleichungen einsetzt
function letterErsatz(f: SFrame, i: number): { readonly rule: string; readonly how: string; readonly frame: SFrame }[] {
  const line = f.loads[i]
  if (line.kind !== 'line') return []
  const res = lineRes(f, line)
  const as = (mag: Poly, x: Rational): SFrame => ({
    ...f,
    loads: f.loads.map((l, j): SLoad => (j === i ? { kind: 'force', label: 'F_q', at: P(ratToNumber(x), line.y), mag, dir: axis(270) } : l)),
  })
  const out = [{ rule: 'tm-strecke-q0', how: T`$${line.label}$ als Ersatzkraft nimmt, ohne mit der Länge malzunehmen`, frame: as(pShift(force('q', line.k), -1), res.x) }]
  if (line.shape === 'rect') {
    out.push({ rule: 'tm-strecke-ort', how: 'die Ersatzkraft am linken Ende der Streckenlast ansetzt statt in ihrer Mitte', frame: as(res.force, Q(line.x1)) })
    out.push({ rule: 'tm-strecke-ort', how: 'die Ersatzkraft am rechten Ende der Streckenlast ansetzt statt in ihrer Mitte', frame: as(res.force, Q(line.x2)) })
  } else {
    const middle = { rule: 'tm-dreieck-mitte', how: 'die Ersatzkraft der Dreieckslast in ihrer Mitte ansetzt statt ein Drittel vom hohen Ende', frame: as(res.force, ratDiv(ratAdd(Q(line.x1), Q(line.x2)), rat(2))) }
    out.push(middle, middle)
    const third = ratDiv(Q(line.x2 - line.x1), rat(3))
    const low = line.shape === 'rise' ? ratAdd(Q(line.x1), third) : ratSub(Q(line.x2), third)
    out.push({ rule: 'tm-dreieck-seite', how: 'die Ersatzkraft der Dreieckslast ein Drittel vom niedrigen Ende ansetzt statt vom hohen', frame: as(res.force, low) })
    out.push({ rule: 'tm-dreieck-voll', how: 'bei der Dreieckslast die ganze Fläche Höhe mal Länge als Ersatzkraft nimmt statt der halben', frame: as(pScale(res.force, rat(2)), res.x) })
  }
  return out
}

// Moment einer Unbekannten mit dem Wert v um den Punkt at
function unknownMoment(f: SFrame, u: SUnknown, v: Poly, at: Pt): Poly {
  return pAdd(...unknownTerms(f, u, at).map((t) => (t.kind !== 'unknown' ? ZERO_POLY : t.moment ? pScale(v, rat(t.sign)) : pShift(pScale(v, ratMul(rat(t.sign), ratMul(t.lever, t.frac))), 1))))
}

// Ein typischer Fehler mit seinem Ergebnis: aus der Momentengleichung bzw. einem Lastfall (die Kräftegleichungen richtig
// weitergerechnet) oder eine falsche Ersatzkraft der Streckenlast. Die Erklärung sagt, was ihn aufdeckt: die
// Einheitenprobe, die Probe um den anderen Punkt, oder (bei der falschen Ersatzkraft) keine Probe.
function letterMistake(ref: TaskRef, c: Ctx, wrongs: readonly Wrong[], withErsatz: boolean): StaticsMistake | undefined {
  const u = c.f.unit
  const value = val(c, c.target.name)
  const moment = wrongs.filter((w) => w.value !== undefined && w.how !== undefined && !pEq(w.value, value))
  const lineAt = c.f.loads.findIndex((l) => l.kind === 'line')
  const ersatz =
    !withErsatz || lineAt < 0
      ? []
      : letterErsatz(c.f, lineAt).flatMap((m) => {
          const sol = solveExact(m.frame, c.unknowns)
          return sol && !pEq(sol.get(c.target.name)!, value) ? [{ ...m, sol }] : []
        })
  const picked = pickMistake(mistakeRng(ref), moment, ersatz)
  if (!picked) return undefined
  const wrongOf = new Map<string, Poly>()
  if (picked.kind === 'ersatz') for (const [k, v] of picked.item.sol) wrongOf.set(k, v)
  else {
    const w = picked.item.value!
    const shift = pSub(w, value)
    const d = c.target.dir
    for (const x of c.unknowns) {
      const v = val(c, x.name)
      wrongOf.set(x.name, x === c.target ? w : d && x.kind === 'fx' ? pSub(v, pScale(shift, d.ux)) : d && x.kind === 'fy' ? pSub(v, pScale(shift, d.uy)) : v)
    }
  }
  const rank = (x: SUnknown) => (x === c.target ? 0 : x.kind === 'fy' ? 1 : x.kind === 'fx' ? 2 : 3)
  const changed = [...c.unknowns].sort((a, b) => rank(a) - rank(b)).filter((x) => x === c.target || !pEq(wrongOf.get(x.name)!, val(c, x.name)))
  const values: MistakeValue[] = changed.map((x) => ({
    name: x.name,
    wrong: pValue(wrongOf.get(x.name)!, MISTAKE_ENV),
    right: pValue(val(c, x.name), MISTAKE_ENV),
    // kleine Brüche, weil die Werte im Fließtext stehen
    wrongTex: pTex(wrongOf.get(x.name)!, u, true),
    rightTex: pTex(val(c, x.name), u, true),
  }))
  const fy = changed.some((x) => x.kind === 'fy')
  const fx = changed.some((x) => x.kind === 'fx')
  const via = fy && fx ? T`$\sum F_y = 0$ und $\sum F_x = 0$` : fx ? T`$\sum F_x = 0$` : T`$\sum F_y = 0$`
  let caption = mistakeCaption({ how: picked.item.how!, kind: picked.kind, values, via, probe: null, withProbe: false })
  // Probe um den anderen Punkt mit den Werten des Fehlers und den richtigen Lasten
  let rest: Poly = pAdd(...c.f.loads.map((l) => momentOf(c.f, l, c.q.at)))
  for (const x of c.unknowns) rest = pAdd(rest, unknownMoment(c.f, x, wrongOf.get(x.name)!, c.q.at))
  const wrongTarget = wrongOf.get(c.target.name)!
  const expected: Dim = isMomentU(c.target) ? 'moment' : 'force'
  let probe: StaticsMistake['probe']
  if (pDim(wrongTarget) !== expected)
    caption += T` Schon die Einheitenprobe zeigt den Fehler: $${pTex(wrongTarget, u, true)}$ hat nicht die Einheit ${expected === 'moment' ? 'eines Moments' : 'einer Kraft'}.`
  else if (picked.kind === 'moment' && !pIsZero(rest)) {
    probe = { point: c.q.name, rest: pValue(rest, MISTAKE_ENV) }
    caption += T` Die Probe $\sum M^{(${c.q.name})} = 0$ geht damit nicht auf: Übrig bleibt $${pTex(rest, u, true)}$.`
  } else if (picked.kind === 'ersatz') caption += ' Die Probe merkt das nicht: Sie rechnet mit derselben falschen Ersatzkraft und geht trotzdem auf.'
  const load = picked.kind === 'ersatz' ? lineAt : picked.item.load
  return { rule: picked.item.rule, kind: picked.kind, values, ...(load !== undefined ? { load } : {}), ...(probe ? { probe } : {}), caption }
}

// ---------------------------------------------------------------- Bilder

export const slopeAngle = (d: SDir): FigAngle | null => (d.slope ? { ref: 'h', deg: (Math.atan2(d.slope.v, d.slope.h) * 180) / Math.PI, slope: d.slope } : null)

// Bild mit Buchstaben: Maßkette in a bzw. l, Steigungsdreiecke an schrägen Kräften und Lagern
function letterFigure(f: SFrame, names: readonly { readonly name: string; readonly at: Pt }[], values?: ReadonlyMap<string, Poly>, only?: readonly number[]): PlanarFigure {
  const env: LetterEnv = { F: 1, G: 1, q: 1, M: 1, L: 1 / ratToNumber(f.scale) }
  const shown = only ? sub(f, only) : f
  const frame = numericFrame(shown, env)
  const sol = values ? solveFrame(frame) : null
  const base = frameFigure(frame, names, values && sol ? sol : undefined)
  const loads = base.loads.map((l, i) => {
    const s = shown.loads[i]
    if ((l.kind === 'force' || l.kind === 'rope') && (s.kind === 'force' || s.kind === 'rope')) return { ...l, angle: slopeAngle(s.dir) }
    return l
  })
  const supports = base.supports.map((s, i) => {
    const o = shown.supports[i]
    if (s.kind === 'los' && o.kind === 'los' && o.dir.slope) return { ...s, slope: { h: o.dir.slope.v, v: o.dir.slope.h } }
    if ((s.kind === 'pendel' || s.kind === 'seil') && (o.kind === 'pendel' || o.kind === 'seil')) return { ...s, angle: slopeAngle(o.dir) }
    return s
  })
  const reactions = base.reactions?.map((r) => {
    const u = unknownsOf(f).find((x) => x.name === r.label)
    return u?.kind === 'along' ? { ...r, angle: slopeAngle(u.dir!) } : r
  })
  const labelOf = (d: number) => lenText(ratMul(rat(Math.round(d * 2), 2), f.scale), f.unit)
  const dims = (xs: readonly number[]) => xs.slice(1).map((x, i) => labelOf(x - xs[i]))
  return { ...base, loads, supports, ...(reactions ? { reactions } : {}), dimLabelsX: dims(base.dimsX), dimLabelsY: dims(base.dimsY) }
}

// ---------------------------------------------------------------- Aufgabe

const SHAPE_WORD: Readonly<Record<FrameShape, string>> = { balken: 'Der Balken', winkel: 'Der Winkel', rahmen: 'Der Rahmen' }
const SHAPE_SUBJECT: Readonly<Record<FrameShape, string>> = { balken: 'der Balken', winkel: 'der Winkel', rahmen: 'der Rahmen' }

function supportText(f: SFrame, names: readonly { name: string }[], kind: LetterKind): string {
  const s = f.supports
  const who = SHAPE_WORD[f.shape]
  if (s[0].kind === 'einspannung') {
    const free = names.find((n) => n.name !== s[0].name)!.name
    return `${who} ist in ${s[0].name} eingespannt, ${free} ist das freie Ende.`
  }
  const a = s[0].name
  const b = s[1]
  const only = kind === 'grenzfall' ? (b.kind === 'seil' ? ' Das Seil kann nur ziehen.' : ' Dort liegt er nur auf: Das Lager kann nur drücken.') : ''
  if (b.kind === 'los') {
    if (!b.dir.slope) return `${who} ist in ${a} fest gelagert und liegt in ${b.name} auf einem Loslager.${only}`
    return `${who} ist in ${a} fest gelagert und liegt in ${b.name} auf einem Loslager mit schräger Gleitfläche (Steigungsdreieck im Bild).${only}`
  }
  if (b.kind === 'pendel') return `${who} ist in ${a} fest gelagert und wird in ${b.name} von einer Pendelstütze gehalten${b.dir.slope ? ' (Steigungsdreieck im Bild)' : ''}.`
  if (b.kind === 'seil') return `${who} ist in ${a} fest gelagert und hängt in ${b.name} an einem Seil.${only}`
  return `${who} ist in ${a} fest gelagert.`
}

function givenText(f: SFrame, letters: readonly Letter[], kind: LetterKind, lim?: Limit): string {
  const shown = letters.filter((l) => !(kind === 'grenzfall' && lim && l === lim.letter)).map((l) => `$${LETTER_TEX[l]}$`)
  shown.push(f.unit === 'a' ? '$a$' : 'die Länge $l$')
  const list = shown.length <= 1 ? shown.join('') : `${shown.slice(0, -1).join(', ')} und ${shown[shown.length - 1]}`
  const rope = f.loads.some((l) => l.kind === 'rope') ? ' Das Gewicht $G$ hängt an einem Seil über eine feste Rolle.' : ''
  return `Gegeben: ${list}.${rope}`
}

function formOf(f: SFrame, layout: Layout, blocks: readonly MechBlock[], kind: LetterKind, extra: string): string {
  const dirForm = (d: SDir) => (d.slope ? `${d.slope.h}${d.slope.v}${ratSign(d.ux)}${ratSign(d.uy)}` : `${Math.round(thetaOf(d))}`)
  const sup = f.supports
    .map((s) => (s.kind === 'fest' ? `F${s.at.x},${s.at.y}` : s.kind === 'einspannung' ? `E${s.at.x},${s.at.y}${s.wall}` : `${s.kind}${s.at.x},${s.at.y}:${dirForm(s.dir)}`))
    .join(';')
  const loads = f.loads
    .map((l) => {
      if (l.kind === 'line') return `${l.shape}${l.x1}-${l.x2}@${l.y}`
      if (l.kind === 'moment') return `M${l.at.x},${l.at.y}${l.ccw ? '+' : '-'}`
      return `${l.kind === 'rope' ? 'G' : l.label}${l.at.x},${l.at.y}:${dirForm(l.dir)}`
    })
    .join(';')
  return `tm-lager|5|${kind}|${[...blocks].sort().join('+')}|${layout.variant}|${f.unit}|${sup}|${loads}|${extra}`
}

// Ergebnisse sollen lesbar bleiben: kleine Nenner, nicht zu viele Glieder
export const tidy = (v: Poly) => v.length <= 4 && v.every((m) => m.coef.d <= 24n && ratToNumber(ratAbs(m.coef)) <= 24)

function lettersOfFrame(f: SFrame): Letter[] {
  const set = new Set<Letter>()
  for (const l of f.loads) for (const x of l.kind === 'line' ? (['q'] as const) : pLetters(l.mag)) set.add(x)
  return (['F', 'G', 'q', 'M'] as const).filter((x) => set.has(x))
}

function kindOf(ref: TaskRef, blocks: readonly MechBlock[]): LetterKind {
  const rng = createRng(`tm-lager5-art:${ref.seed}`)
  const r = rng.next()
  if (blocks.includes('einspannung')) return r < 0.55 ? 'allgemein' : 'ueberlagern'
  return r < 0.4 ? 'allgemein' : r < 0.7 ? 'grenzfall' : 'ueberlagern'
}

function attempt(ref: TaskRef, blocks: readonly MechBlock[], main: MechBlock, kind: LetterKind, geo: Rng, rng: Rng): LetterTask | null {
  const gen = genFrame(geo, new Set(blocks), main, kind)
  if (!gen) return null
  const { frame: f, layout, names } = gen
  const unknowns = unknownsOf(f)
  const values = solveExact(f, unknowns)
  if (!values) return null
  if (![...values.values()].every(tidy)) return null
  const clamp = f.supports[0].kind === 'einspannung'
  const pName = f.supports[0].name
  const p = { name: pName, at: f.supports[0].at }
  const qn = names.find((n) => n.name !== pName)!
  const q = { name: qn.name, at: qn.at }
  const target = clamp ? unknowns.find((u) => u.kind === 'm')! : unknowns.find((u) => u.kind === 'along')!
  const c: Ctx = { f, unknowns, values, target, p, q, clamp }
  const u = f.unit
  const R = val(c, target.name)
  if (pIsZero(R) || pIsZero(val(c, `F_{${pName}y}`))) return null
  // ein Seil kann nur ziehen: außerhalb des Grenzfalls muss es bei allen Werten der Buchstaben gespannt sein (wie Stufe 4)
  const rope = target.support.kind === 'seil'
  const taut = (v: Poly) => v.length > 0 && v.every((m) => ratSign(m.coef) > 0)
  if (rope && kind !== 'grenzfall' && !taut(R)) return null
  const letters = lettersOfFrame(f)
  const steps: GuidedStep[] = []
  const answers: LetterAnswer[] = []
  const line = f.loads.find((l): l is SLine => l.kind === 'line')
  let lim: Limit | null = null
  let cases: { loads: number[]; value: Poly }[] | undefined
  // falsche Werte der gesuchten Größe mit Beschreibung (für „Typischen Fehler zeigen“)
  let mistakeWrongs: Wrong[] = []
  if (kind === 'grenzfall') {
    lim = limitOf(R, rng)
    if (!lim || !tidy(lim.bound)) return null
  }
  if (line && kind !== 'ueberlagern') {
    const ls = lineStep(f, line, rng)
    if (!ls) return null
    steps.push(ls)
  }
  if (kind === 'ueberlagern') {
    const split = splitCases(f, rng)
    if (!split) return null
    const results: { loads: number[]; value: Poly }[] = []
    for (const k of [1, 2] as const) {
      const idx = split[k - 1]
      const cs = caseStep(c, k, idx, letterFigure(f, names, undefined, idx), rng)
      if (!cs) return null
      if (rope && !taut(cs.value)) return null
      steps.push(cs.step)
      answers.push(answerOf(caseName(target.name, k), cs.value, isMomentU(target) ? 'moment' : 'force', cs.wrongs))
      results.push({ loads: idx, value: cs.value })
      // ein Fehler im Lastfall ändert die ganze Lagerkraft um dieselbe Differenz
      for (const w of cs.wrongs)
        if (w.value && w.how)
          mistakeWrongs.push({ ...w, value: pAdd(R, pSub(w.value, cs.value)), how: `im Lastfall ${k} ${w.how}`, ...(w.load !== undefined ? { load: idx[w.load] } : {}) })
    }
    if (!pEq(pAdd(results[0].value, results[1].value), R)) throw new Error('Überlagern passt nicht zur Lösung')
    const ss = sumStep(c, results[0].value, results[1].value, rng)
    if (!ss) return null
    steps.push(ss.step)
    answers.push(ss.answer)
    cases = results
  } else {
    const w = whichStep(c, rng)
    if (!w) return null
    steps.push(w)
    const eq = momentEquation(c)
    const solved = solveTerms(eq, isMomentU(target))
    if (!solved || !pEq(solved, R)) throw new Error('Momentengleichung passt nicht zur Lösung')
    const es = equationStep(c, eq, rng)
    if (!es) return null
    steps.push(es.step)
    mistakeWrongs = [...es.wrongs]
    const vs = valueStep(c, eq, es.wrongs, rng)
    if (!vs) return null
    steps.push(vs.step)
    answers.push(vs.answer)
    if (kind === 'grenzfall') {
      const cs = conditionStep(c, rng)
      if (!cs) return null
      steps.push(cs)
      const ls = limitStep(c, lim!, vs.wrongs, rng)
      if (!ls) return null
      steps.push(ls.step)
      answers.push(ls.answer)
    }
  }
  if (kind !== 'grenzfall') {
    const targetBox = kind === 'ueberlagern' ? 2 : 0
    const fy = forceStep(c, 'y', rng, targetBox)
    if (!fy) return null
    steps.push(fy.step)
    answers.push(fy.answer)
    if (forceTerms(c, 'x').length === 0) {
      const last = steps[steps.length - 1]
      steps[steps.length - 1] = { ...last, established: [...(Array.isArray(last.established) ? last.established : []), T`F_{${pName}x} = 0\ \text{(keine waagrechte Kraft)}`] }
      answers.push(answerOf(`F_{${pName}x}`, ZERO_POLY, 'force', []))
    } else {
      const fx = forceStep(c, 'x', rng, targetBox)
      if (!fx) return null
      steps.push(fx.step)
      answers.push(fx.answer)
    }
    if (kind === 'allgemein') {
      const pr = probeStep(c, rng)
      if (!pr) return null
      steps.push(pr)
    }
  }
  const cards = [...new Set(steps.flatMap((st) => st.cards))]
  const order = [target, ...unknowns.filter((x) => x !== target)]
  const resultParts = order.map((x) => T`$${x.name} = ${pTex(val(c, x.name), u)}$`)
  const support = f.supports[1]
  const assumed =
    support?.kind === 'pendel' || support?.kind === 'seil'
      ? 'Festlager in positiver Achsrichtung, $S$ als Zug angenommen'
      : support?.kind === 'los' && support.dir.slope
        ? T`Festlager in positiver Achsrichtung, $${target.name}$ senkrecht zur Gleitfläche angenommen`
        : 'in positiver Achsrichtung angenommen'
  const figure = letterFigure(f, names, values)
  const mistake = letterMistake(ref, c, mistakeWrongs, kind !== 'ueberlagern')
  const resultStatics = mistake ? { ...figure, mistake } : figure
  const sym = lim ? LETTER_TEX[lim.letter] : ''
  const instruction =
    kind === 'grenzfall'
      ? target.support.kind === 'seil'
        ? T`Wie groß ${lim!.sense === 'max' ? 'darf' : 'muss'} $${sym}$ ${lim!.sense === 'max' ? 'höchstens' : 'mindestens'} sein, damit das Seil gespannt bleibt?`
        : T`Wie groß ${lim!.sense === 'max' ? 'darf' : 'muss'} $${sym}$ ${lim!.sense === 'max' ? 'höchstens' : 'mindestens'} sein, damit ${SHAPE_SUBJECT[f.shape]} in ${target.support.name} nicht abhebt?`
      : kind === 'ueberlagern'
        ? 'Berechne die Lagerkräfte allgemein: Überlagere zwei Lastfälle'
        : 'Berechne die Lagerkräfte allgemein (mit Buchstaben)'
  const resultText =
    kind === 'grenzfall'
      ? T`$${target.name} = ${pTex(R, u)} \ge 0$ gilt für $${limitTex(lim!, lim!.bound, u)}$. Im Grenzfall $${sym} = ${pTex(lim!.bound, u)}$ ist $${target.name} = 0$.`
      : resultParts.join(', ')
  const extra = kind === 'grenzfall' ? `${lim!.letter}${lim!.sense}` : kind === 'ueberlagern' ? cases!.map((x) => x.loads.join('')).join('/') : ''
  return {
    ref,
    kind,
    instruction,
    note: `${supportText(f, names, kind)} ${givenText(f, letters, kind, lim ?? undefined)}`,
    steps,
    cards,
    resultQuestion: kind === 'grenzfall' ? undefined : `Lagerkräfte (${assumed})`,
    resultText,
    statics: letterFigure(f, names),
    resultStatics,
    frame: f,
    unknowns,
    values,
    target: { name: target.name, about: pName, probe: q.name },
    names,
    blocks,
    form: formOf(f, layout, blocks, kind, extra),
    answers,
    letters: [...letters, ...(lim && !letters.includes(lim.letter) ? [lim.letter] : [])],
    ...(lim ? { limit: { ...lim, reaction: target.name } } : {}),
    ...(cases ? { cases } : {}),
  }
}

const cache = new Map<string, LetterTask>()

function mainOf(ref: TaskRef): { readonly main: MechBlock; readonly s: number } {
  const blocks = letterTaskBlocks(ref)
  return { main: blocks[0], s: ref.seed }
}

export function buildLetterTask(ref: TaskRef): LetterTask {
  const k = `${ref.level}:${ref.seed}`
  const hit = cache.get(k)
  if (hit) return hit
  const blocks = letterTaskBlocks(ref)
  const { main } = mainOf(ref)
  const first = kindOf(ref, blocks)
  // Geht eine Art mit diesen Bausteinen nicht auf, kommt die nächste dran
  const kinds: LetterKind[] = [first, ...(['allgemein', 'ueberlagern', 'grenzfall'] as const).filter((x) => x !== first)]
  for (const kind of kinds) {
    if (kind === 'grenzfall' && blocks.includes('einspannung')) continue
    const base = `tm-lager5:${ref.seed}:${kind}`
    for (let g = 0; g < 400; g++) {
      const found = attempt(ref, blocks, main, kind, createRng(`${base}:geo:${g}`), createRng(`${base}:rng:${g}`))
      if (found) {
        // beginnt mit dem Freischneiden (Schritt 2d-3, eigener Zufall)
        const task = withCutStep(found, nounOfShape(found.frame.shape))
        if (cache.size > 200) cache.clear()
        cache.set(k, task)
        return task
      }
    }
  }
  throw new Error(`Keine Aufgabe für ${k}`)
}

// Werte als Zahl (Tests)
export const polyValue = pValue
export { ratToNumber }
