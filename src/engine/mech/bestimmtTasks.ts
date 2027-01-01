import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { mechErrorRule } from './errorRules.ts'
import { type Analysis, type KLink, type KStructure, type KSupport, type MechanismKind, type Motion, type Vec, analyze, mechanismKind, moveOf, poleOf, supportValence } from './kinematics.ts'
import { type Pt, dec, polarAngle } from './planar.ts'
import type { FigAngle, PlanarFigure, PlanarSupport, Wobble, WobbleBar, WobblePart } from './planarFigure.ts'

// Baustein „Statische Bestimmtheit“ der Tätigkeit „Lagerkräfte“ (M11 Schritt 3a, docs/PLAN-M11.md, docs/MECHANIK.md). Jede
// Aufgabe zeigt ein Tragwerk ohne Lasten (die Bestimmtheit hängt nur von Lagern und Verbindungen ab) und fragt, ob es statisch
// bestimmt ist. Stufe 1: ein Teil abzählen (f = 3 − a) und deuten. Stufe 2: ein Teil mit f = 0, auch Ausnahmefälle (alle
// Lagerkräfte parallel, alle Wirkungslinien durch einen Punkt). Stufe 3: zwei Teile mit Gelenk, n, z und a einzeln abzählen,
// f = 3n − a − z. Stufe 4: mehrteilig mit Ausnahmefällen (Lager und Gelenk auf einer Geraden, ein Teil nicht gehalten) und
// Zugband. Stufe 5: Gelenkträger entwerfen (nur im Lehrbuch: wie viele Gelenke, wo dürfen sie hin?) oder quer durch alles,
// auch drei Teile und „beweglich trotz f < 0“. Das Urteil rechnet kinematics.ts aus dem Gleichungssystem (Rang), nie die
// Vorlage; das Bild zum Ergebnis kann zeigen, wie ein bewegliches Tragwerk wackelt (wobble).

const T = String.raw

export const BESTIMMT_BLOCK = 'bestimmt'
export const isBestimmtRef = (ref: TaskRef) => seedBlock(ref.seed)?.block === BESTIMMT_BLOCK

const R = {
  lagerGezaehlt: 'tm-bestimmt-lager-gezaehlt',
  wertigkeit: 'tm-bestimmt-wertigkeit',
  einspannung: 'tm-bestimmt-einspannung',
  unbestimmt: 'tm-bestimmt-unbestimmt',
  verschieblich: 'tm-bestimmt-verschieblich',
  abzaehlen: 'tm-bestimmt-abzaehlen',
  grad: 'tm-bestimmt-grad',
  sonderfall: 'tm-bestimmt-sonderfall',
  falscherFall: 'tm-bestimmt-falscher-fall',
  keinSonderfall: 'tm-bestimmt-kein-sonderfall',
  teile: 'tm-bestimmt-teile',
  gelenkUebersehen: 'tm-bestimmt-gelenk-uebersehen',
  zDoppelt: 'tm-bestimmt-z-doppelt',
  gelenkMoment: 'tm-bestimmt-gelenk-moment',
  einteilig: 'tm-bestimmt-einteilig',
  zVergessen: 'tm-bestimmt-z-vergessen',
  pendelstab: 'tm-bestimmt-pendelstab',
  gelenkWackelt: 'tm-bestimmt-gelenk-wackelt',
  gelenkeZahl: 'tm-bestimmt-gelenke-zahl',
  gelenkeLage: 'tm-bestimmt-gelenke-lage',
} as const
export const BESTIMMT_R = R
export const BESTIMMT_RULES: readonly string[] = Object.values(R)
export const CARD_BESTIMMT = 'tm-bestimmt'
export const CARD_KINEMATISCH = 'tm-kinematisch'
export const CARD_GERBER = 'tm-gerber'

// ---------------------------------------------------------------- Gestalten

export type BShape = 'balken' | 'winkel' | 'rahmen' | 'gelenktraeger' | 'dreigelenkrahmen' | 'dreigelenkbogen' | 'durchlauftraeger'
const NOUN: Readonly<Record<BShape, string>> = {
  balken: 'Balken',
  winkel: 'Winkel',
  rahmen: 'Rahmen',
  gelenktraeger: 'Gelenkträger',
  dreigelenkrahmen: 'Dreigelenkrahmen',
  dreigelenkbogen: 'Dreigelenkbogen',
  durchlauftraeger: 'Durchlaufträger',
}

type Seg = readonly [Pt, Pt]
type Draft = { readonly shape: BShape; readonly parts: readonly (readonly Seg[])[]; readonly supports: readonly KSupport[]; readonly links: readonly KLink[]; readonly tag: string }

const P = (x: number, y: number): Pt => ({ x, y })
const UP: Vec = { x: 0, y: 1 }
const fest = (part: number, at: Pt): KSupport => ({ kind: 'fest', part, at })
const los = (part: number, at: Pt, normal: Vec = UP): KSupport => ({ kind: 'los', part, at, normal })
const einsp = (part: number, at: Pt, wall: 'left' | 'right' | 'down'): KSupport => ({ kind: 'einspannung', part, at, wall })
const pendel = (part: number, at: Pt, anchor: Pt): KSupport => ({ kind: 'pendel', part, at, anchor })
const seil = (part: number, at: Pt, anchor: Pt): KSupport => ({ kind: 'seil', part, at, anchor })
const gelenk = (at: Pt, a: number, b: number): KLink => ({ kind: 'gelenk', at, parts: [a, b] })

// Stellen auf 0,5 m von lo bis hi
const grid = (lo: number, hi: number): number[] => (hi < lo - 1e-9 ? [] : Array.from({ length: Math.floor((hi - lo) * 2 + 1e-9) + 1 }, (_, k) => lo + k / 2))

// eine Stelle auf 0,5 m von lo bis hi; gibt es keine, verwirft buildBestimmtTask diesen Versuch
const NO_SPOT = new Error('keine Stelle')
function spot(rng: Rng, lo: number, hi: number): number {
  const g = grid(lo, hi)
  if (g.length === 0) throw NO_SPOT
  return rng.pick(g)
}

// Stütze bzw. Seil senkrecht oder schräg mit Steigung 3 : 4 (dx 1,5 m, dy 2 m)
function strutAnchor(rng: Rng, at: Pt, down: boolean, slant: boolean): Pt {
  const dy = down ? -2 : 2
  if (!slant) return P(at.x, at.y + dy)
  return P(at.x + (rng.chance(0.5) ? 1.5 : -1.5), at.y + dy)
}

// Lager einer Art an einer Stelle eines Balkens oder an einem Fuß; end: Ende des Balkens (für die Einspannung: Wand)
function supportOf(rng: Rng, kind: string, part: number, at: Pt, wall: 'left' | 'right' | 'down', slant: boolean): KSupport {
  if (kind === 'f') return fest(part, at)
  if (kind === 'l') return los(part, at)
  if (kind === 'e') return einsp(part, at, wall)
  if (kind === 'p') return pendel(part, at, strutAnchor(rng, at, true, slant))
  if (kind === 's') return seil(part, at, strutAnchor(rng, at, false, slant))
  throw new Error(`Lagerart ${kind}`)
}

// ein Teil (Stufen 1 und 2): Balken, Winkel oder Rahmen mit Lagern der Arten kinds (f fest, l los, e Einspannung, p
// Pendelstütze, s Seil)
function singleDraft(rng: Rng, shape: 'balken' | 'winkel' | 'rahmen', kinds: string, slant: boolean): Draft | null {
  const ks = [...kinds]
  if (shape === 'balken') {
    const L = rng.pick([4, 5, 6, 7, 8])
    let xs: number[]
    if (ks.length === 1) xs = [ks[0] === 'e' ? 0 : rng.pick([0, L / 2])]
    else if (ks.length === 2) xs = [ks[0] !== 'e' && rng.chance(0.3) ? 1 : 0, ks[1] !== 'e' && rng.chance(0.3) ? L - 1 : L]
    else xs = [0, rng.pick(grid(1.5, L - 1.5)), L]
    // eine Einspannung nur am Ende (Wand), höchstens eine
    if (ks.filter((k) => k === 'e').length > 1) return null
    const supports = ks.map((k, i) => supportOf(rng, k, 0, P(xs[i], 0), xs[i] === 0 ? 'left' : 'right', slant))
    if (supports.some((s) => s.kind === 'einspannung' && s.at.x !== 0 && s.at.x !== L)) return null
    return { shape, parts: [[[P(0, 0), P(L, 0)]]], supports, links: [], tag: `b${L}:${xs.join(',')}` }
  }
  if (shape === 'winkel') {
    const w = rng.pick([3, 4, 5])
    const h = rng.pick([2, 2.5, 3])
    const spots = [P(0, 0), P(w, h)]
    if (ks.length > 2) return null
    // Einspannung nur am Fuß
    if (ks[1] === 'e') return null
    const supports = ks.map((k, i) => supportOf(rng, k, 0, spots[i], 'down', slant))
    return { shape, parts: [[[P(0, 0), P(0, h)], [P(0, h), P(w, h)]]], supports, links: [], tag: `w${w}x${h}` }
  }
  const w = rng.pick([4, 5, 6])
  const h = rng.pick([2, 2.5, 3])
  const spots = [P(0, 0), P(w, 0), P(w / 2, h)]
  // drittes Lager nur als senkrechtes Seil oben in der Mitte; an den Füßen kein Seil (die Decke läge auf oder in dem Rahmen)
  if (ks.length === 3 && ks[2] !== 's') return null
  if (ks.slice(0, 2).includes('s')) return null
  const supports = ks.map((k, i) => {
    if (i === 2) return seil(0, spots[2], P(w / 2, h + 2))
    return supportOf(rng, k, 0, spots[i], 'down', slant)
  })
  return { shape, parts: [[[P(0, 0), P(0, h)], [P(0, h), P(w, h)], [P(w, h), P(w, 0)]]], supports, links: [], tag: `r${w}x${h}` }
}

// Stufe 1: Rezepte nach f (Arten der Lager in der Reihenfolge der Stellen)
const S1: Readonly<Record<string, readonly (readonly [BShapeOne, string])[]>> = {
  '0': [
    ['balken', 'fl'],
    ['balken', 'lf'],
    ['balken', 'e'],
    ['balken', 'fp'],
    ['balken', 'fs'],
    ['balken', 'pf'],
    ['winkel', 'fl'],
    ['winkel', 'lf'],
    ['winkel', 'e'],
    ['winkel', 'fs'],
    ['rahmen', 'fl'],
    ['rahmen', 'e'],
  ],
  '-1': [
    ['balken', 'ff'],
    ['balken', 'el'],
    ['balken', 'ep'],
    ['balken', 'fll'],
    ['balken', 'lfl'],
    ['winkel', 'ff'],
    ['winkel', 'el'],
    ['rahmen', 'ff'],
    ['rahmen', 'el'],
  ],
  '-2': [
    ['balken', 'ef'],
    ['balken', 'ffl'],
    ['winkel', 'ef'],
    ['rahmen', 'ef'],
  ],
  '1': [
    ['balken', 'f'],
    ['balken', 'll'],
    ['balken', 'ss'],
    ['balken', 'lp'],
    ['winkel', 'f'],
    ['winkel', 'll'],
    ['rahmen', 'll'],
  ],
}
type BShapeOne = 'balken' | 'winkel' | 'rahmen'

function draft1(rng: Rng): Draft | null {
  const f = rng.pick(['0', '0', '0', '0', '-1', '-1', '-1', '-1', '-2', '-2', '1', '1', '1'])
  const [shape, kinds] = rng.pick(S1[f])
  return singleDraft(rng, shape, kinds, rng.chance(0.4))
}

// Stufe 2: f = 0; regelmäßig, alle Lagerkräfte parallel oder alle Wirkungslinien durch einen Punkt
function draft2(rng: Rng): Draft | null {
  const kind = rng.pick(['regel', 'regel', 'regel', 'regel', 'parallel', 'parallel', 'parallel', 'punkt', 'punkt', 'punkt'])
  if (kind === 'regel') {
    const pick = rng.int(0, 5)
    if (pick <= 3) return singleDraft(rng, rng.pick(['balken', 'balken', 'winkel', 'rahmen']), rng.pick(['fl', 'fp', 'fs', 'pf']), true)
    const L = rng.pick([4, 6, 8])
    if (pick === 4) {
      // zwei Loslager und eine schräge Pendelstütze in der Mitte
      const m = rng.pick(grid(1.5, L - 1.5))
      return { shape: 'balken', parts: [[[P(0, 0), P(L, 0)]]], supports: [los(0, P(0, 0)), pendel(0, P(m, 0), P(m + (rng.chance(0.5) ? 1.5 : -1.5), -2)), los(0, P(L, 0))], links: [], tag: `b${L}:llp${m}` }
    }
    // zwei schräge Stützen und ein Loslager knapp neben dem Schnittpunkt ihrer Wirkungslinien
    const m = rng.pick(grid(1, L - 1).filter((x) => Math.abs(x - L / 2) >= 1))
    const out = rng.chance(0.5) ? 1 : -1
    return { shape: 'balken', parts: [[[P(0, 0), P(L, 0)]]], supports: [pendel(0, P(0, 0), P(-1.5 * out, -2)), los(0, P(m, 0)), pendel(0, P(L, 0), P(L + 1.5 * out, -2))], links: [], tag: `b${L}:plp${m}${out}` }
  }
  if (kind === 'parallel') {
    const pick = rng.int(0, 3)
    if (pick === 3) {
      const d = singleDraft(rng, 'rahmen', 'lls', false)
      return d && { ...d, tag: `${d.tag}:par` }
    }
    const L = rng.pick([5, 6, 7, 8])
    const m = rng.pick(grid(1.5, L - 1.5))
    const mid = pick === 0 ? los(0, P(m, 0)) : pick === 1 ? pendel(0, P(m, 0), P(m, -2)) : seil(0, P(m, 0), P(m, 2))
    const ends = rng.chance(0.5) ? [los(0, P(0, 0)), los(0, P(L, 0))] : [los(0, P(0, 0)), seil(0, P(L, 0), P(L, 2))]
    return { shape: 'balken', parts: [[[P(0, 0), P(L, 0)]]], supports: [ends[0], mid, ends[1]], links: [], tag: `b${L}:par${pick}${m}` }
  }
  const pick = rng.int(0, 3)
  if (pick === 0) {
    // Festlager und ein Loslager an der Wand auf derselben Höhe: dreht sich um das Festlager
    const L = rng.pick([4, 5, 6, 7, 8])
    const xa = rng.chance(0.35) ? 1 : 0
    return { shape: 'balken', parts: [[[P(0, 0), P(L, 0)]]], supports: [fest(0, P(xa, 0)), los(0, P(L, 0), { x: -1, y: 0 })], links: [], tag: `b${L}:fw${xa}` }
  }
  const w = rng.pick([3, 4, 5])
  const h = rng.pick([2, 2.5, 3])
  const arm: Seg[] = [
    [P(0, 0), P(0, h)],
    [P(0, h), P(w, h)],
  ]
  if (pick === 1) {
    // Winkel mit Festlager am Fuß und einem Seil, das genau auf den Fuß zeigt
    return { shape: 'winkel', parts: [arm], supports: [fest(0, P(0, 0)), seil(0, P(w, h), P(1.5 * w, 1.5 * h))], links: [], tag: `w${w}x${h}:fs-durch` }
  }
  if (pick === 2) {
    // Winkel mit Festlager am Ende des Arms und einer Pendelstütze am Fuß, die genau auf dieses Festlager zeigt
    return { shape: 'winkel', parts: [arm], supports: [pendel(0, P(0, 0), P(-w / 2, -h / 2)), fest(0, P(w, h))], links: [], tag: `w${w}x${h}:pf-durch` }
  }
  // zwei schräge Stützen und ein Loslager genau unter bzw. über dem Schnittpunkt ihrer Wirkungslinien
  const L = rng.pick([4, 6, 8])
  const out = rng.chance(0.5) ? 1 : -1
  return { shape: 'balken', parts: [[[P(0, 0), P(L, 0)]]], supports: [pendel(0, P(0, 0), P(-1.5 * out, -2)), los(0, P(L / 2, 0)), pendel(0, P(L, 0), P(L + 1.5 * out, -2))], links: [], tag: `b${L}:plp-mitte${out}` }
}

// zwei Teile mit einem Gelenk: Gelenkträger (Balken), Dreigelenkrahmen oder -bogen (Füße unten)
function gerber2(L: number, g: number): Pick<Draft, 'parts' | 'links'> {
  return { parts: [[[P(0, 0), P(g, 0)]], [[P(g, 0), P(L, 0)]]], links: [gelenk(P(g, 0), 0, 1)] }
}
function frame2(rng: Rng, arch: boolean): { readonly parts: readonly (readonly Seg[])[]; readonly links: readonly KLink[]; readonly w: number; readonly h: number; readonly tag: string } {
  const w = rng.pick(arch ? [4, 6] : [4, 5, 6])
  const h = rng.pick([2, 2.5, 3])
  if (arch) {
    const r = rng.pick([1, 1.5])
    const top = P(w / 2, h + r)
    return { parts: [[[P(0, 0), P(0, h)], [P(0, h), top]], [[top, P(w, h)], [P(w, h), P(w, 0)]]], links: [gelenk(top, 0, 1)], w, h, tag: `bogen${w}x${h}+${r}` }
  }
  const g = rng.pick(grid(1.5, w - 1.5))
  const G = P(g, h)
  return { parts: [[[P(0, 0), P(0, h)], [P(0, h), G]], [[G, P(w, h)], [P(w, h), P(w, 0)]]], links: [gelenk(G, 0, 1)], w, h, tag: `rahmen${w}x${h}g${g}` }
}

// Füße eines Dreigelenkrahmens bzw. -bogens: Arten links und rechts
function feet(kinds: string, w: number): KSupport[] {
  const one = (k: string, part: number, at: Pt): KSupport => (k === 'f' ? fest(part, at) : k === 'l' ? los(part, at) : einsp(part, at, 'down'))
  return [one(kinds[0], 0, P(0, 0)), one(kinds[1], 1, P(w, 0))]
}

// Gelenkträger mit Lagern: Rezept als Liste [Art, Teil, Stelle] mit Stellen relativ zu L und g
type GSpot = readonly [string, 0 | 1 | 2, (L: number, g: number, rng: Rng) => number]
const end0 = () => 0
const endL = (L: number) => L
const in0 = (_L: number, g: number, rng: Rng) => rng.pick(grid(1, g - 1))
const in1 = (L: number, g: number, rng: Rng) => rng.pick(grid(g + 1, L - 1))
const GERBER: Readonly<Record<string, readonly (readonly GSpot[])[]>> = {
  '0': [
    [
      ['e', 0, end0],
      ['l', 1, endL],
    ],
    [
      ['f', 0, end0],
      ['l', 0, in0],
      ['l', 1, endL],
    ],
    [
      ['l', 0, end0],
      ['f', 0, in0],
      ['l', 1, endL],
    ],
  ],
  '1': [
    [
      ['f', 0, end0],
      ['l', 1, endL],
    ],
    [['e', 0, end0]],
  ],
  '-1': [
    [
      ['e', 0, end0],
      ['f', 1, endL],
    ],
    [
      ['e', 0, end0],
      ['l', 1, in1],
      ['l', 1, endL],
    ],
    [
      ['f', 0, end0],
      ['l', 0, in0],
      ['f', 1, endL],
    ],
  ],
  '-2': [
    [
      ['e', 0, end0],
      ['e', 1, endL],
    ],
  ],
}

function gerberDraft(rng: Rng, recipe: readonly GSpot[], tag: string): Draft | null {
  const L = rng.pick([6, 7, 8])
  const g = rng.pick(grid(2, L - 2))
  const supports = recipe.map(([k, part, at]) => {
    const x = at(L, g, rng)
    const wall = x === 0 ? 'left' : 'right'
    return k === 'f' ? fest(part, P(x, 0)) : k === 'l' ? los(part, P(x, 0)) : einsp(part, P(x, 0), wall)
  })
  // Lager nicht näher als 1 m am Gelenk und aneinander
  const xs = supports.map((s) => s.at.x)
  if (xs.some((x) => Math.abs(x - g) < 1)) return null
  if (xs.some((x, i) => xs.some((y, j) => j !== i && Math.abs(x - y) < 1))) return null
  return { shape: 'gelenktraeger', ...gerber2(L, g), supports, tag: `g${L}g${g}:${tag}:${xs.join(',')}` }
}

function frameDraft(rng: Rng, kinds: string): Draft {
  const arch = rng.chance(0.45)
  const fr = frame2(rng, arch)
  return { shape: arch ? 'dreigelenkbogen' : 'dreigelenkrahmen', parts: fr.parts, links: fr.links, supports: feet(kinds, fr.w), tag: `${fr.tag}:${kinds}` }
}

const FRAME: Readonly<Record<string, readonly string[]>> = { '0': ['ff'], '1': ['fl', 'lf'], '-1': ['ef', 'fe'], '-2': ['ee'] }

// Stufe 3: zwei Teile mit Gelenk, ohne Ausnahmefälle
function draft3(rng: Rng): Draft | null {
  const f = rng.pick(['0', '0', '0', '0', '1', '1', '-1', '-1', '-1', '-2'])
  if (rng.chance(0.5) && GERBER[f]) {
    const recipe = rng.pick(GERBER[f])
    return gerberDraft(rng, recipe, `${f}:${recipe.map((r) => r[0]).join('')}`)
  }
  return frameDraft(rng, rng.pick(FRAME[f]))
}

// Dreigelenkrahmen bzw. -bogen mit Zugband zwischen den Stielen (Pendelstab, z = 1)
function tieDraft(rng: Rng, kinds: string): Draft {
  const d = frameDraft(rng, kinds)
  const h = d.parts[0][0][1].y
  const w = d.parts[1][1][1].x
  const t = rng.pick(grid(0.5, h - 0.5))
  return { ...d, links: [...d.links, { kind: 'stab', a: P(0, t), b: P(w, t), parts: [0, 1] }], tag: `${d.tag}:zug${t}` }
}

// drei Teile mit zwei Gelenken: Balken 0 … g1 … g2 … L, Lager als [Art, Stelle]; die Teile folgen aus den Stellen
function chainDraft(L: number, hinges: readonly number[], spots: readonly (readonly [string, number])[], shape: BShape, tag: string): Draft | null {
  const cuts = [0, ...hinges, L]
  const partOf = (x: number) => {
    for (let i = 0; i < cuts.length - 1; i++) if (x >= cuts[i] - 1e-9 && x <= cuts[i + 1] + 1e-9) return i
    return -1
  }
  if (spots.some(([, x]) => hinges.some((g) => Math.abs(g - x) < 1e-9))) return null
  const parts = cuts.slice(0, -1).map((x, i) => [[P(x, 0), P(cuts[i + 1], 0)] as Seg])
  const links = hinges.map((g, i) => gelenk(P(g, 0), i, i + 1))
  const supports = spots.map(([k, x]) => {
    const part = partOf(x)
    return k === 'f' ? fest(part, P(x, 0)) : k === 'l' ? los(part, P(x, 0)) : einsp(part, P(x, 0), x === 0 ? 'left' : 'right')
  })
  return { shape, parts, links, supports, tag }
}

// Stufe 4: mehrteilig, auch Ausnahmefälle und Zugband
function draft4(rng: Rng): Draft | null {
  const kind = rng.pick(['gerade', 'gerade', 'teil', 'teil', 'zug', 'zug', 'regel', 'regel', 'drei', 'neg', 'neg', 'pos'])
  if (kind === 'gerade') {
    // zwei Festlager und ein Gelenk dazwischen auf einer Geraden
    const L = rng.pick([6, 7, 8])
    const g = rng.pick(grid(2.5, L - 2.5))
    const xa = rng.chance(0.3) ? 1 : 0
    const xb = rng.chance(0.3) ? L - 1 : L
    return { shape: 'gelenktraeger', ...gerber2(L, g), supports: [fest(0, P(xa, 0)), fest(1, P(xb, 0))], tag: `g${L}g${g}:gerade:${xa},${xb}` }
  }
  if (kind === 'teil') {
    // alle Lager am einen Teil, das andere hängt nur am Gelenk
    const L = rng.pick([7, 8, 9])
    const g = spot(rng, 4, L - 2)
    const x1 = spot(rng, 1, g - 2)
    const recipe = rng.chance(0.5) ? [fest(0, P(0, 0)), los(0, P(x1, 0)), los(0, P(g - 1, 0))] : [einsp(0, P(0, 0), 'left'), los(0, P(spot(rng, 1, g - 1), 0))]
    const xs = recipe.map((s) => s.at.x)
    if (xs.some((x) => Math.abs(x - g) < 1) || xs.some((x, i) => xs.some((y, j) => j !== i && Math.abs(x - y) < 1))) return null
    return { shape: 'gelenktraeger', ...gerber2(L, g), supports: recipe, tag: `g${L}g${g}:teil:${recipe.map((s) => s.kind[0]).join('')}${xs.join(',')}` }
  }
  if (kind === 'zug') return tieDraft(rng, rng.pick(['fl', 'lf', 'fl', 'ff']))
  if (kind === 'regel') {
    if (rng.chance(0.5)) {
      const recipe = rng.pick(GERBER['0'])
      return gerberDraft(rng, recipe, `0:${recipe.map((r) => r[0]).join('')}`)
    }
    return frameDraft(rng, 'ff')
  }
  if (kind === 'drei') {
    // drei Teile, jedes gehalten: Einspannung, je ein Loslager im mittleren und im letzten Teil (bzw. Festlager und Loslager vorn)
    const L = rng.pick([9, 10, 11, 12])
    const g1 = spot(rng, 2.5, 4)
    const g2 = spot(rng, g1 + 3, L - 2.5)
    const mid = spot(rng, g1 + 1, g2 - 1)
    const spots: [string, number][] = rng.chance(0.5)
      ? [
          ['e', 0],
          ['l', mid],
          ['l', L],
        ]
      : [
          ['f', 0],
          ['l', g1 - 1],
          ['l', mid],
          ['l', L],
        ]
    return chainDraft(L, [g1, g2], spots, 'gelenktraeger', `drei${L}:${g1},${g2}:${spots.map((s) => s.join('')).join(',')}`)
  }
  if (kind === 'neg') {
    if (rng.chance(0.5)) {
      const recipe = rng.pick(GERBER['-1'])
      return gerberDraft(rng, recipe, `-1:${recipe.map((r) => r[0]).join('')}`)
    }
    return frameDraft(rng, rng.pick([...FRAME['-1'], ...FRAME['-2']]))
  }
  if (rng.chance(0.5)) {
    const recipe = rng.pick(GERBER['1'])
    return gerberDraft(rng, recipe, `1:${recipe.map((r) => r[0]).join('')}`)
  }
  return frameDraft(rng, rng.pick(FRAME['1']))
}

// Stufe 5, quer: drei Teile, beweglich trotz f < 0, Zugband mit Einspannung
function draft5(rng: Rng): Draft | null {
  const kind = rng.pick(['teilneg', 'teilneg', 'gerade3', 'gerade3', 'teil3', 'regel3', 'regel3', 'unbestimmt3', 'zug'])
  const L = rng.pick([9, 10, 11, 12])
  if (kind === 'teilneg') {
    // ein Teil mit Einspannung und Festlager bzw. zwei Festlagern und Loslager, das andere hängt nur am Gelenk: f < 0, trotzdem beweglich
    const g = spot(rng, 4.5, L - 2.5)
    const spots: [string, number][] = rng.chance(0.5)
      ? [
          ['e', 0],
          ['f', spot(rng, 1.5, g - 1)],
        ]
      : [
          ['f', 0],
          ['l', spot(rng, 1.5, g - 2)],
          ['f', g - 1],
        ]
    return chainDraft(L, [g], spots, 'gelenktraeger', `teilneg${L}:${g}:${spots.map((s) => s.join('')).join(',')}`)
  }
  if (kind === 'gerade3') {
    // Festlager vorn, zwei Gelenke im ersten Feld, drei Loslager dahinter: Festlager und beide Gelenke auf einer Geraden
    const g1 = spot(rng, 1.5, 2.5)
    const g2 = spot(rng, g1 + 1.5, g1 + 2.5)
    const x1 = spot(rng, g2 + 1, g2 + 2)
    const x2 = spot(rng, x1 + 2, L - 2)
    return chainDraft(L, [g1, g2], [
      ['f', 0],
      ['l', x1],
      ['l', x2],
      ['l', L],
    ], 'gelenktraeger', `gerade3${L}:${g1},${g2}:${x1},${x2}`)
  }
  if (kind === 'teil3') {
    // Einspannung und Loslager im ersten Teil, Loslager im mittleren, das letzte hängt nur am Gelenk
    const g1 = spot(rng, 3, 4.5)
    const g2 = spot(rng, g1 + 2.5, L - 2)
    const x0 = spot(rng, 1, g1 - 1)
    const mid = spot(rng, g1 + 1, g2 - 1)
    return chainDraft(L, [g1, g2], [
      ['e', 0],
      ['l', x0],
      ['l', mid],
    ], 'gelenktraeger', `teil3${L}:${g1},${g2}:${x0},${mid}`)
  }
  if (kind === 'regel3' || kind === 'unbestimmt3') {
    const g1 = spot(rng, 2.5, 4)
    const g2 = spot(rng, g1 + 3, L - 2.5)
    const mid = spot(rng, g1 + 1, g2 - 1)
    const last = spot(rng, g2 + 1, L)
    const spots: [string, number][] = kind === 'regel3' ? [['e', 0], ['l', mid], ['l', last]] : [['e', 0], ['l', mid], ['f', last]]
    return chainDraft(L, [g1, g2], spots, 'gelenktraeger', `${kind}${L}:${g1},${g2}:${mid},${last}`)
  }
  return tieDraft(rng, rng.pick(['ef', 'fe', 'ff']))
}

// ---------------------------------------------------------------- Gelenkträger entwerfen (Stufe 5, nur im Lehrbuch)

type Design = { readonly beam: Draft; readonly good: Draft; readonly bad: readonly Draft[]; readonly g: number }

function designDraft(rng: Rng): Design | null {
  const clamped = rng.chance(0.4)
  const spans = clamped ? [rng.pick([4, 5, 6]), rng.pick([4, 5, 6])] : [rng.pick([4, 5, 6]), rng.pick([4, 5, 6]), rng.pick([4, 5, 6])]
  const xs = [0]
  for (const s of spans) xs.push(xs[xs.length - 1] + s)
  const L = xs[xs.length - 1]
  const spots: [string, number][] = xs.map((x, i) => [i === 0 ? (clamped ? 'e' : 'f') : 'l', x])
  const a = spots.reduce((sum, [k]) => sum + (k === 'e' ? 3 : k === 'f' ? 2 : 1), 0)
  const g = a - 3
  // mögliche Stellen der Gelenke: volle Meter, mindestens 1 m vom Lager und 2 m voneinander (sonst stoßen im Bild die Namen an)
  const cands = spans.flatMap((s, i) => Array.from({ length: s - 1 }, (_, k) => xs[i] + k + 1))
  const combos: number[][] = []
  const rec = (start: number, acc: number[]) => {
    if (acc.length === g) {
      combos.push([...acc])
      return
    }
    for (let i = start; i < cands.length; i++) if (acc.length === 0 || cands[i] - acc[acc.length - 1] >= 2) rec(i + 1, [...acc, cands[i]])
  }
  rec(0, [])
  const tagOf = (hs: readonly number[]) => `entwurf${clamped ? 'e' : 'f'}:${spans.join(',')}:${hs.join(',')}`
  const drafts = combos.map((hs) => chainDraft(L, hs, spots, 'gelenktraeger', tagOf(hs))).filter((d): d is Draft => d !== null)
  const good = drafts.filter((d) => isRigid(analyze(structOf(d))))
  const bad = drafts.filter((d) => !isRigid(analyze(structOf(d))))
  if (good.length === 0 || bad.length < 3) return null
  const beam = chainDraft(L, [], spots, 'durchlauftraeger', `entwurf${clamped ? 'e' : 'f'}:${spans.join(',')}`)
  if (!beam) return null
  return { beam, good: rng.pick(good), bad: rng.shuffle(bad).slice(0, 3), g }
}

const isRigid = (an: Analysis) => an.mobility === 0 && an.redundancy === 0
const structOf = (d: Draft): KStructure => ({ parts: d.parts, supports: d.supports, links: d.links })

// ---------------------------------------------------------------- Spiegeln und Namen

export type Built = {
  readonly struct: KStructure
  readonly shape: BShape
  // Namen der Lager (A, B, …) und der Gelenke (G, H; Pendelstäbe ohne Namen), in der Reihenfolge von struct
  readonly supportNames: readonly string[]
  readonly linkNames: readonly (string | null)[]
  readonly analysis: Analysis
  readonly kind: MechanismKind | null
  readonly tag: string
  readonly mirrored: boolean
}

function mirrorDraft(d: Draft): Draft {
  const W = Math.max(...d.parts.flat().flatMap(([a, b]) => [a.x, b.x]))
  const m = (p: Pt): Pt => ({ x: W - p.x, y: p.y })
  const supports = d.supports.map((s): KSupport => {
    if (s.kind === 'los') return { ...s, at: m(s.at), normal: { x: -s.normal.x, y: s.normal.y } }
    if (s.kind === 'einspannung') return { ...s, at: m(s.at), wall: s.wall === 'left' ? 'right' : s.wall === 'right' ? 'left' : 'down' }
    if (s.kind === 'pendel' || s.kind === 'seil') return { ...s, at: m(s.at), anchor: m(s.anchor) }
    return { ...s, at: m(s.at) }
  })
  const links = d.links.map((l): KLink => (l.kind === 'gelenk' ? { ...l, at: m(l.at) } : { ...l, a: m(l.a), b: m(l.b) }))
  return { ...d, parts: d.parts.map((segs) => segs.map(([a, b]) => [m(a), m(b)] as Seg)), supports, links }
}

const byPos = (a: Pt, b: Pt) => a.x - b.x || a.y - b.y

function build(d: Draft, mirrored: boolean): Built {
  const dd = mirrored ? mirrorDraft(d) : d
  const order = dd.supports.map((s, i) => [s, i] as const).sort((p, q) => byPos(p[0].at, q[0].at))
  const supportNames: string[] = []
  order.forEach(([, i], k) => {
    supportNames[i] = 'ABCDEF'[k]
  })
  const hinges = dd.links.map((l, i) => [l, i] as const).filter(([l]) => l.kind === 'gelenk').sort((p, q) => byPos((p[0] as Extract<KLink, { kind: 'gelenk' }>).at, (q[0] as Extract<KLink, { kind: 'gelenk' }>).at))
  const linkNames: (string | null)[] = dd.links.map(() => null)
  hinges.forEach(([, i], k) => {
    linkNames[i] = 'GHK'[k]
  })
  const struct = structOf(dd)
  const analysis = analyze(struct)
  const kind = analysis.mobility > 0 ? mechanismKind(struct, analysis) : null
  return { struct, shape: dd.shape, supportNames, linkNames, analysis, kind, tag: dd.tag, mirrored }
}

// ---------------------------------------------------------------- Urteil

export type Verdict =
  | { readonly kind: 'bestimmt' }
  | { readonly kind: 'unbestimmt'; readonly k: number }
  | { readonly kind: 'verschieblich' }
  | { readonly kind: 'beweglich'; readonly why: 'parallel' | 'punkt' | 'gerade' | 'teil' }

export function verdictOf(b: Built): Verdict | null {
  const an = b.analysis
  if (an.mobility === 0) return an.redundancy === 0 ? { kind: 'bestimmt' } : { kind: 'unbestimmt', k: an.redundancy }
  if (an.mobility !== 1) return null
  // f > 0 ohne weitere Ausnahme: Es fehlen genau f Reaktionen
  if (an.f > 0 && an.mobility === an.f && an.redundancy === 0) return { kind: 'verschieblich' }
  if (b.kind === null || b.kind === 'andere') return null
  return { kind: 'beweglich', why: b.kind }
}

const sameVerdict = (a: Verdict, b: Verdict) => a.kind === b.kind && (a.kind !== 'unbestimmt' || (b.kind === 'unbestimmt' && a.k === b.k)) && (a.kind !== 'beweglich' || (b.kind === 'beweglich' && a.why === b.why))

const WHY_TEXT: Readonly<Record<'parallel' | 'punkt' | 'gerade' | 'teil', string>> = {
  parallel: 'Alle Lagerkräfte sind parallel',
  punkt: 'Alle Wirkungslinien gehen durch einen Punkt',
  // genau: zwei Teile hängen nur an Gelenkpunkten (Festlager oder Gelenk), und diese liegen auf einer Geraden; ein Loslager oder eine
  // Einspannung gehört nicht dazu (bei jedem Gelenkträger liegen sonst alle Lager und Gelenke auf einer Geraden)
  gerade: 'Zwei Teile hängen nur an Festlagern und Gelenken auf einer Geraden',
  teil: 'Ein Teil ist nicht gehalten',
}

// short: hinter einer Formel mit Doppelpunkt (Stufe 3) ohne zweiten Satz
export function verdictText(v: Verdict, short = false): string {
  if (v.kind === 'bestimmt') return 'statisch und kinematisch bestimmt'
  if (v.kind === 'unbestimmt') return `${v.k}-fach statisch unbestimmt`
  if (v.kind === 'verschieblich') return short ? 'verschieblich, es fehlen Reaktionen' : 'verschieblich: Es fehlen Reaktionen, es kann sich bewegen'
  return `kinematisch unbestimmt: ${WHY_TEXT[v.why]}`
}

// ---------------------------------------------------------------- Texte zum Tragwerk

const SUPPORT_WORD: Readonly<Record<KSupport['kind'], string>> = { fest: 'Festlager', los: 'Loslager', einspannung: 'Einspannung', pendel: 'Pendelstütze', seil: 'Seil' }

function lagerList(b: Built): string {
  return b.struct.supports
    .map((s, i) => [s, b.supportNames[i]] as const)
    .sort((p, q) => p[1].localeCompare(q[1]))
    .map(([s, name]) => `${SUPPORT_WORD[s.kind]} in $${name}$ (${supportValence(s)})`)
    .join(', ')
}
const aSum = (b: Built) =>
  b.struct.supports
    .map((s, i) => [s, b.supportNames[i]] as const)
    .sort((p, q) => p[1].localeCompare(q[1]))
    .map(([s]) => supportValence(s))
    .join(' + ')
// „a = 2 + 1 = 3“, bei einem einzigen Lager nur „a = 3“
const aTex = (b: Built) => (b.struct.supports.length > 1 ? `a = ${aSum(b)} = ${b.analysis.a}` : `a = ${b.analysis.a}`)
const hingeNames = (b: Built) => b.linkNames.filter((n): n is string => n !== null)
const ties = (b: Built) => b.struct.links.filter((l) => l.kind === 'stab').length
const fTex = (b: Built) => {
  const { n, a, z, f } = b.analysis
  return n === 1 ? T`f = 3 - ${a} = ${f}` : T`f = 3\cdot ${n} - ${a} - ${z} = ${f}`
}

const near = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9

// Wie es sich bewegt, in Worten (nur für bewegliche Tragwerke)
function motionText(b: Built): string {
  const an = b.analysis
  const mode = an.mode!
  const noun = NOUN[b.shape]
  if (an.n === 1) {
    const pole = poleOf(mode[0])
    if (!pole) {
      const m = mode[0]
      const way = Math.abs(m.v) < 1e-9 ? 'waagrecht' : Math.abs(m.u) < 1e-9 ? 'senkrecht' : 'schräg'
      return `Der ${noun} kann sich ${way} verschieben.`
    }
    const at = b.struct.supports.findIndex((s) => near(s.at, pole))
    return at >= 0 ? `Der ${noun} kann sich um $${b.supportNames[at]}$ drehen.` : `Der ${noun} kann sich um den Schnittpunkt der Wirkungslinien drehen.`
  }
  if (b.kind === 'teil') {
    const mover = mode.findIndex((m) => Math.abs(m.u) + Math.abs(m.v) + Math.abs(m.w) > 1e-12)
    const k = b.struct.links.findIndex((l) => l.kind === 'gelenk' && l.parts.includes(mover) && near(l.at, poleOf(mode[mover])!))
    return `Das Teil am Gelenk $${b.linkNames[k]}$ hat kein eigenes Lager, das es hält: Es kann sich um $${b.linkNames[k]}$ drehen.`
  }
  const hs = hingeNames(b)
  if (b.kind === 'gerade' && an.f <= 0) {
    // ausweichen kann nur das Gelenk zwischen zwei bewegten Teilen; die übrigen Punkte sind ihre Drehpunkte
    const moved = (i: number) => Math.abs(mode[i].u) + Math.abs(mode[i].v) + Math.abs(mode[i].w) > 1e-12
    const inner = b.struct.links.flatMap((l, i) => (l.kind === 'gelenk' && moved(l.parts[0]) && moved(l.parts[1]) ? [b.linkNames[i]!] : []))
    const points = b.struct.links.length > 1 ? 'Das Festlager und die Gelenke' : `Die Festlager und das Gelenk $${hs[0]}$`
    return `${points} liegen auf einer Geraden, und die beiden Teile dazwischen hängen nur an ihnen: Das Gelenk $${inner[0]}$ kann ein kleines Stück ausweichen (beweglich im Kleinen).`
  }
  return `Der ${noun} kann im Gelenk ${hs.map((h) => `$${h}$`).join(' und ')} einknicken.`
}

// ---------------------------------------------------------------- Bild

const deg = (v: Vec) => polarAngle(v.x, v.y)
const gcd = (a: number, b: number): number => (b < 1e-9 ? a : gcd(b, a % b))

function strutAngle(at: Pt, anchor: Pt): FigAngle | null {
  const dx = Math.abs(anchor.x - at.x)
  const dy = Math.abs(anchor.y - at.y)
  if (dx < 1e-9 || dy < 1e-9) return null
  const k = gcd(Math.round(dx * 4), Math.round(dy * 4))
  return { ref: 'h', deg: (Math.atan2(dy, dx) * 180) / Math.PI, slope: { h: Math.round(dx * 4) / k, v: Math.round(dy * 4) / k } }
}

function figSupport(s: KSupport): PlanarSupport {
  if (s.kind === 'fest') return { kind: 'fest', at: s.at }
  if (s.kind === 'los') return { kind: 'los', at: s.at, normal: deg(s.normal) }
  if (s.kind === 'einspannung') return { kind: 'einspannung', at: s.at, wall: s.wall }
  return { kind: s.kind, at: s.at, anchor: s.anchor, angle: strutAngle(s.at, s.anchor) }
}

const sortedUnique = (xs: readonly number[]) => [...new Set(xs.map((v) => Math.round(v * 1000) / 1000))].sort((a, b) => a - b)

// Ausschlag der Bewegung: höchstens 12 % der Größe des Tragwerks (höchstens 0,6 m), Drehung höchstens 0,2 (gut 11°)
export function wobbleOf(b: Pick<Built, 'struct' | 'analysis'>, memberParts: readonly number[], hingeParts: readonly number[]): Wobble {
  const mode = b.analysis.mode!
  const pts = b.struct.parts.flat().flatMap(([p, q]) => [p, q])
  const span = Math.max(Math.max(...pts.map((p) => p.x)) - Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.y)) - Math.min(...pts.map((p) => p.y)))
  const target = Math.min(0.6, 0.12 * span)
  let biggest = 0
  b.struct.parts.forEach((segs, i) => {
    for (const [p, q] of segs) for (const x of [p, q]) biggest = Math.max(biggest, Math.hypot(moveOf(mode[i], x).x, moveOf(mode[i], x).y))
  })
  const turns = Math.max(...mode.map((m) => Math.abs(m.w)))
  const k = Math.min(target / biggest, turns > 0 ? 0.2 / turns : Infinity)
  const part = (m: Motion, i: number): WobblePart => {
    const pole = poleOf(m)
    return {
      members: memberParts.map((p, j) => (p === i ? j : -1)).filter((j) => j >= 0),
      hinges: hingeParts.map((p, j) => (p === i ? j : -1)).filter((j) => j >= 0),
      pole,
      turn: pole ? m.w * k : 0,
      shift: pole ? P(0, 0) : P(m.u * k, m.v * k),
    }
  }
  const bars: WobbleBar[] = []
  for (const s of b.struct.supports) if (s.kind === 'pendel' || s.kind === 'seil') bars.push({ a: s.anchor, pa: null, b: s.at, pb: s.part, ...(s.kind === 'seil' ? { rope: true } : {}) })
  for (const l of b.struct.links) if (l.kind === 'stab') bars.push({ a: l.a, pa: l.parts[0], b: l.b, pb: l.parts[1] })
  return { parts: mode.map(part), bars }
}

// Hilfslinien zum Ergebnis: Wirkungslinien durch ihren gemeinsamen Punkt bzw. die Gerade durch Lager und Gelenk
function guidesOf(b: Built): { a: Pt; b: Pt }[] {
  const mode = b.analysis.mode
  // nur bei den Ausnahmefällen (genug Reaktionen, trotzdem beweglich)
  if (!mode || b.analysis.f > 0) return []
  if (b.kind === 'punkt') {
    const pole = poleOf(mode[0])!
    const out: { a: Pt; b: Pt }[] = []
    for (const s of b.struct.supports) {
      const from = s.kind === 'pendel' || s.kind === 'seil' ? s.anchor : s.at
      if (near(from, pole)) continue
      out.push({ a: from, b: pole })
    }
    return out
  }
  if (b.kind === 'gerade' && b.analysis.f <= 0) {
    const poles = mode.map(poleOf).filter((p): p is Pt => p !== null)
    const all = [...poles, ...b.struct.links.flatMap((l) => (l.kind === 'gelenk' ? [l.at] : []))].sort(byPos)
    const a = all[0]
    const z = all[all.length - 1]
    const L = Math.hypot(z.x - a.x, z.y - a.y)
    const u = { x: (z.x - a.x) / L, y: (z.y - a.y) / L }
    return [{ a: P(a.x - 0.6 * u.x, a.y - 0.6 * u.y), b: P(z.x + 0.6 * u.x, z.y + 0.6 * u.y) }]
  }
  return []
}

export function structFigure(b: Built, opts: { readonly compact?: boolean; readonly result?: boolean } = {}): PlanarFigure {
  const members: { a: Pt; b: Pt }[] = []
  const memberParts: number[] = []
  b.struct.parts.forEach((segs, i) => {
    for (const [p, q] of segs) {
      members.push({ a: p, b: q })
      memberParts.push(i)
    }
  })
  const hinges: Pt[] = []
  const hingeParts: number[] = []
  const points: { at: Pt; name: string }[] = []
  for (const [i, l] of b.struct.links.entries()) {
    if (l.kind === 'gelenk') {
      hinges.push(l.at)
      hingeParts.push(l.parts[0])
      points.push({ at: l.at, name: b.linkNames[i]! })
    } else {
      members.push({ a: l.a, b: l.b })
      memberParts.push(-1)
      hinges.push(l.a, l.b)
      hingeParts.push(l.parts[0], l.parts[1])
    }
  }
  b.struct.supports.forEach((s, i) => points.push({ at: s.at, name: b.supportNames[i] }))
  const xs = [...members.flatMap((m) => [m.a.x, m.b.x]), ...b.struct.supports.map((s) => s.at.x)]
  const ys = members.flatMap((m) => [m.a.y, m.b.y])
  const tall = ys.some((y) => Math.abs(y) > 1e-9)
  const fig: PlanarFigure = {
    kind: 'planar',
    members,
    supports: b.struct.supports.map(figSupport),
    loads: [],
    points,
    dimsX: opts.compact ? [] : sortedUnique(xs),
    dimsY: opts.compact || !tall ? [] : sortedUnique(ys),
    ...(hinges.length > 0 ? { hinges } : {}),
    // als Antwort größer (lange Träger mit Gelenken, sonst stoßen die Namen aneinander)
    ...(opts.compact ? { compact: true, large: true } : {}),
    title: `Bild des ${NOUN[b.shape]}s`,
  }
  if (!opts.result) return fig
  const guides = guidesOf(b)
  return {
    ...fig,
    ...(b.analysis.mode ? { wobble: wobbleOf(b, memberParts, hingeParts) } : {}),
    ...(guides.length > 0 ? { guides } : {}),
  }
}

// ---------------------------------------------------------------- Schritte

const choice = (id: string, content: string, correct: boolean, rule?: string): Choice =>
  rule ? { id, content, correct, errorRuleId: rule, whyWrong: mechErrorRule(rule).why } : { id, content, correct }

type Cand = { readonly content: string; readonly rule: string }

// richtige Antwort und bis zu drei falsche mit verschiedenem Inhalt (in der Reihenfolge der Kandidaten)
function options(rng: Rng, right: string, cands: readonly Cand[]): Choice[] {
  const seen = new Set([right])
  const wrongs: Cand[] = []
  for (const c of cands) {
    if (seen.has(c.content) || wrongs.length >= 3) continue
    seen.add(c.content)
    wrongs.push(c)
  }
  return rng.shuffle([choice('richtig', right, true), ...wrongs.map((w, i) => choice(`falsch-${i}`, w.content, false, w.rule))])
}

function lagerStep(rng: Rng, b: Built, cards: readonly string[]): GuidedStep {
  const ss = b.struct.supports
  const a = b.analysis.a
  const cands: Cand[] = []
  const nf = ss.filter((s) => s.kind === 'fest').length
  const ne = ss.filter((s) => s.kind === 'einspannung').length
  const n1 = ss.filter((s) => supportValence(s) === 1).length
  if (ne > 0) cands.push({ content: T`$a = ${a - ne}$`, rule: R.einspannung })
  if (ss.length !== a) cands.push({ content: T`$a = ${ss.length}$`, rule: R.lagerGezaehlt })
  if (nf > 0) cands.push({ content: T`$a = ${a - nf}$`, rule: R.wertigkeit })
  if (n1 > 0) cands.push({ content: T`$a = ${a + n1}$`, rule: R.wertigkeit })
  cands.push(...rng.shuffle([{ content: T`$a = ${a + 1}$`, rule: R.wertigkeit }, ...(a > 1 ? [{ content: T`$a = ${a - 1}$`, rule: R.wertigkeit }] : []), { content: T`$a = ${a + 2}$`, rule: R.wertigkeit }]))
  return {
    id: 'lager',
    title: 'Lagerreaktionen',
    question: 'Wie viele Lagerreaktionen hat das Tragwerk?',
    choices: options(rng, T`$a = ${a}$`, cands.filter((c) => !c.content.includes('= 0$') && !c.content.includes('= -'))),
    hint: 'Zähl je Lager, wie viele Kräfte und Momente es überträgt: Wie viele Bewegungen verhindert es?',
    explanation: { detailed: `${lagerList(b)}. Zusammen $${aTex(b)}$.`, short: T`$a = ${a}$` },
    established: [aTex(b)],
    cards: [...cards],
  }
}

function teileStep(rng: Rng, b: Built): GuidedStep {
  const n = b.analysis.n
  const m = b.struct.parts.flat().length
  const cands: Cand[] = [{ content: T`$n = 1$`, rule: R.gelenkUebersehen }]
  if (m !== n && m !== 1) cands.push({ content: T`$n = ${m}$`, rule: R.teile })
  cands.push({ content: T`$n = ${n + 1}$`, rule: R.teile }, { content: T`$n = ${n + 2}$`, rule: R.teile })
  const hs = hingeNames(b)
  return {
    id: 'teile',
    title: 'Teile',
    question: 'Aus wie vielen Teilen besteht das Tragwerk?',
    choices: options(rng, T`$n = ${n}$`, cands),
    hint: 'Ein Teil ist ein starres Stück, das sich nur als Ganzes bewegen kann. Wo trennt ein Gelenk zwei Stücke?',
    explanation: {
      detailed: `Das Gelenk ${hs.map((h) => `$${h}$`).join(' und ')} teilt das Tragwerk in $n = ${n}$ starre Teile. Die Stäbe eines Teils, die ohne Gelenk aneinanderstoßen, bilden zusammen ein Teil.`,
      short: T`$n = ${n}$`,
    },
    established: [T`n = ${n}`],
    cards: [CARD_BESTIMMT],
  }
}

function zwischenStep(rng: Rng, b: Built): GuidedStep {
  const z = b.analysis.z
  const hs = hingeNames(b)
  return {
    id: 'zwischen',
    title: 'Zwischenreaktionen',
    question: T`Wie viele Zwischenreaktionen überträgt das Gelenk $${hs[0]}$?`,
    choices: options(rng, T`$z = ${z}$`, [
      { content: T`$z = ${2 * z}$`, rule: R.zDoppelt },
      { content: T`$z = ${z + 1}$`, rule: R.gelenkMoment },
      { content: T`$z = 0$`, rule: R.zVergessen },
    ]),
    hint: 'Was überträgt ein Gelenk: Kräfte, ein Moment? Zähl je Verbindung, nicht je Teil.',
    explanation: {
      detailed: T`Das Gelenk $${hs[0]}$ überträgt zwei Kräfte (waagrecht und senkrecht), aber kein Moment. Auf beide Teile wirken sie gegengleich: Es sind dieselben zwei Unbekannten, $z = ${z}$.`,
      short: T`$z = ${z}$`,
    },
    established: [T`z = ${z}`],
    cards: [CARD_BESTIMMT],
  }
}

// Erklärung des Urteils (mit Bewegung, wenn beweglich)
function verdictWhy(b: Built, v: Verdict): string {
  const { f } = b.analysis
  const count = `$${fTex(b)}$`
  if (v.kind === 'bestimmt') {
    const extra = b.analysis.n === 1 ? (b.struct.supports.length === 3 ? 'Die Wirkungslinien der Lagerkräfte sind nicht alle parallel und gehen nicht alle durch einen Punkt.' : '') : 'Jedes Teil wird von seinen Lagern und den Gelenken zu schon festen Teilen ganz gehalten.'
    return `${count}: so viele Unbekannte wie Gleichungen. ${extra} Nichts kann sich bewegen: statisch und kinematisch bestimmt.`.replace('  ', ' ')
  }
  if (v.kind === 'unbestimmt') return `${count}: ${['eine', 'zwei', 'drei'][-f - 1] ?? `$${-f}$`} Unbekannte mehr als Gleichungen, und nichts kann sich bewegen: ${v.k}-fach statisch unbestimmt. Das Gleichgewicht allein liefert nicht alle Lagerkräfte.`
  if (v.kind === 'verschieblich') return `${count}: Es ${f === 1 ? 'fehlt eine Reaktion' : `fehlen ${f} Reaktionen`}, das Tragwerk ist verschieblich. ${motionText(b)}`
  const reason = f === 0 ? 'so viele Unbekannte wie Gleichungen' : 'sogar mehr Unbekannte als Gleichungen'
  return `${count}: ${reason}. Trotzdem: ${WHY_TEXT[v.why]}. ${motionText(b)} Das Tragwerk ist kinematisch unbestimmt und taugt so nicht.`
}

// Woher a, n und z kommen, in Worten (kurze Fragen, quickQuestions.ts: Dort fehlen die Schritte davor)
export function countWhy(b: Built): string {
  const { n, z } = b.analysis
  const lager = `${lagerList(b)}: $${aTex(b)}$.`
  if (n === 1) return lager
  const hs = hingeNames(b)
  const names = hs.map((h) => `$${h}$`).join(' und ')
  const gelenk = hs.length === 1 ? `das Gelenk ${names} überträgt zwei Kräfte` : `die Gelenke ${names} übertragen je zwei Kräfte`
  const tie = ties(b) > 0 ? ', das Zugband nur eine längs des Stabs (es zählt nicht als Teil)' : ''
  return `${lager} ${{ 2: 'Zwei', 3: 'Drei' }[n] ?? n} starre Teile: $n = ${n}$; ${gelenk}${tie}: $z = ${z}$.`
}

// Stufe 1: f = 3 − a deuten
function urteil1(rng: Rng, b: Built, truth: Verdict): GuidedStep {
  const { a, f } = b.analysis
  const cands: Cand[] = []
  const t = (v: Verdict, rule: string) => cands.push({ content: verdictText(v), rule })
  if (truth.kind === 'bestimmt') {
    t({ kind: 'unbestimmt', k: 1 }, R.abzaehlen)
    t({ kind: 'verschieblich' }, R.abzaehlen)
    t({ kind: 'unbestimmt', k: 2 }, R.abzaehlen)
  } else if (truth.kind === 'verschieblich') {
    t({ kind: 'unbestimmt', k: f }, R.unbestimmt)
    t({ kind: 'bestimmt' }, R.abzaehlen)
    t({ kind: 'unbestimmt', k: f + 1 }, R.unbestimmt)
  } else if (truth.kind === 'unbestimmt') {
    t({ kind: 'verschieblich' }, R.verschieblich)
    t({ kind: 'bestimmt' }, R.abzaehlen)
    t({ kind: 'unbestimmt', k: truth.k === 1 || rng.chance(0.5) ? truth.k + 1 : truth.k - 1 }, R.grad)
  }
  return {
    id: 'urteil',
    title: 'Abzählen',
    question: T`Ein Teil hat drei Gleichgewichtsbedingungen. Mit $a = ${a}$ ist $f = 3 - a = ${f}$. Was heißt das?`,
    choices: options(rng, verdictText(truth), cands),
    hint: '$f$ vergleicht Gleichungen und Unbekannte: Was heißt es, wenn mehr Unbekannte als Gleichungen da sind, was, wenn es weniger sind?',
    explanation: { detailed: verdictWhy(b, truth), short: verdictText(truth) },
    established: [T`${fTex(b)}`, T`\text{${verdictText(truth).split(':')[0]}}`],
    cards: [CARD_BESTIMMT],
  }
}

// Stufe 2: f = 0, aber vielleicht beweglich
function urteil2(rng: Rng, b: Built, truth: Verdict): GuidedStep {
  const cands: Cand[] = []
  const t = (v: Verdict, rule: string) => cands.push({ content: verdictText(v), rule })
  const par: Verdict = { kind: 'beweglich', why: 'parallel' }
  const pkt: Verdict = { kind: 'beweglich', why: 'punkt' }
  if (truth.kind === 'bestimmt') {
    t(par, R.keinSonderfall)
    t(pkt, R.keinSonderfall)
  } else {
    t({ kind: 'bestimmt' }, R.sonderfall)
    t(sameVerdict(truth, par) ? pkt : par, R.falscherFall)
  }
  t({ kind: 'unbestimmt', k: 1 }, R.abzaehlen)
  return {
    id: 'urteil',
    title: 'Ausnahmefälle',
    question: T`Abzählen ergibt $${fTex(b)}$. Ist das Tragwerk damit sicher bestimmt?`,
    choices: options(rng, verdictText(truth), cands),
    hint: 'Verfolge die Wirkungslinie jeder Lagerkraft im Bild: Sind alle parallel? Gehen alle durch einen Punkt?',
    explanation: { detailed: verdictWhy(b, truth), short: verdictText(truth) },
    established: [T`\text{${verdictText(truth).split(':')[0]}}`],
    cards: [CARD_BESTIMMT, CARD_KINEMATISCH],
  }
}

// Stufe 3: f = 3n − a − z aufstellen und deuten
function urteil3(rng: Rng, b: Built, truth: Verdict): GuidedStep {
  const { n, a, z, f } = b.analysis
  const simple = (g: number): Verdict => (g === 0 ? { kind: 'bestimmt' } : g < 0 ? { kind: 'unbestimmt', k: -g } : { kind: 'verschieblich' })
  const line = (tex: string, v: Verdict) => `$${tex}$: ${verdictText(v, true)}`
  const f1 = 3 - a - z
  const f2 = 3 * n - a
  const cands: Cand[] = [
    { content: line(T`f = 3 - ${a} - ${z} = ${f1}`, simple(f1)), rule: R.einteilig },
    { content: line(T`f = 3\cdot ${n} - ${a} = ${f2}`, simple(f2)), rule: R.zVergessen },
  ]
  if (truth.kind === 'bestimmt') cands.push({ content: T`$f = 0$, aber das Gelenk macht es beweglich`, rule: R.gelenkWackelt })
  if (truth.kind === 'verschieblich') cands.push({ content: line(T`f = ${f}`, { kind: 'unbestimmt', k: f }), rule: R.unbestimmt })
  if (truth.kind === 'unbestimmt') cands.push({ content: line(T`f = ${f}`, { kind: 'verschieblich' }), rule: R.verschieblich })
  return {
    id: 'urteil',
    title: 'Abzählen',
    question: T`Mit $n = ${n}$, $a = ${a}$ und $z = ${z}$: Was ergibt das Abzählen?`,
    choices: options(rng, line(fTex(b), truth), cands),
    hint: 'Jedes Teil hat drei Gleichgewichtsbedingungen; Zwischenreaktionen sind Unbekannte wie die Lagerreaktionen.',
    explanation: { detailed: verdictWhy(b, truth), short: verdictText(truth) },
    established: [T`${fTex(b)}`, T`\text{${verdictText(truth).split(':')[0]}}`],
    cards: [CARD_BESTIMMT],
  }
}

// Stufen 4 und 5: n, a und z zusammen abzählen
function abzaehlenStep(rng: Rng, b: Built): GuidedStep {
  const { n, a, z } = b.analysis
  const ss = b.struct.supports
  const nl = b.struct.links.filter((l) => l.kind === 'gelenk').length
  const nt = ties(b)
  const tex = (n1: number, a1: number, z1: number) => T`$n = ${n1},\ a = ${a1},\ z = ${z1}$`
  const m = b.struct.parts.flat().length
  const ne = ss.filter((s) => s.kind === 'einspannung').length
  const nf = ss.filter((s) => s.kind === 'fest').length
  const first: Cand[] = []
  if (nt > 0) first.push({ content: tex(n + nt, a, z), rule: R.pendelstab })
  if (ne > 0) first.push({ content: tex(n, a - ne, z), rule: R.einspannung })
  const rest: Cand[] = [
    { content: tex(n, a, z + 2 * nl + nt), rule: R.zDoppelt },
    { content: tex(n, a, z + nl), rule: R.gelenkMoment },
    ...(m !== n ? [{ content: tex(m, a, z), rule: R.teile }] : []),
    ...(ss.length !== a ? [{ content: tex(n, ss.length, z), rule: R.lagerGezaehlt }] : []),
    ...(nf > 0 ? [{ content: tex(n, a - nf, z), rule: R.wertigkeit }] : []),
    { content: tex(1, a, 0), rule: R.gelenkUebersehen },
  ]
  const tieWord = nt > 0 ? ' Das Zugband ist ein Pendelstab: Es zählt als Verbindung mit einer Kraft längs des Stabs.' : ''
  return {
    id: 'abzaehlen',
    title: 'Abzählen',
    question: 'Wie viele Teile $n$, Lagerreaktionen $a$ und Zwischenreaktionen $z$ hat das Tragwerk?',
    choices: options(rng, tex(n, a, z), [...first, ...rng.shuffle(rest)]),
    hint: 'Teile sind die starren Stücke zwischen den Gelenken. Lagerreaktionen zählt man je Lager, Zwischenreaktionen je Verbindung.',
    explanation: {
      detailed: `${n} Teile. Lager: ${lagerList(b)}, zusammen $a = ${a}$. Verbindungen: ${nl === 1 ? 'ein Gelenk mit zwei Kräften' : `${nl} Gelenke mit je zwei Kräften`}${nt > 0 ? ' und ein Zugband mit einer' : ''}, zusammen $z = ${z}$.${tieWord}`,
      short: tex(n, a, z),
    },
    established: [T`n = ${n},\ a = ${a},\ z = ${z}`],
    cards: [CARD_BESTIMMT],
  }
}

function urteil4(rng: Rng, b: Built, truth: Verdict): GuidedStep {
  const { f } = b.analysis
  const cands: Cand[] = []
  const t = (v: Verdict, rule: string) => cands.push({ content: verdictText(v), rule })
  const ger: Verdict = { kind: 'beweglich', why: 'gerade' }
  const teil: Verdict = { kind: 'beweglich', why: 'teil' }
  if (truth.kind === 'bestimmt') {
    t(rng.chance(0.5) ? ger : teil, R.keinSonderfall)
    t({ kind: 'verschieblich' }, R.gelenkWackelt)
    t({ kind: 'unbestimmt', k: 1 }, R.abzaehlen)
  } else if (truth.kind === 'unbestimmt') {
    t({ kind: 'verschieblich' }, R.verschieblich)
    t({ kind: 'bestimmt' }, R.abzaehlen)
    t({ kind: 'unbestimmt', k: truth.k === 1 || rng.chance(0.5) ? truth.k + 1 : truth.k - 1 }, R.grad)
  } else if (truth.kind === 'verschieblich') {
    t({ kind: 'unbestimmt', k: f }, R.unbestimmt)
    t({ kind: 'bestimmt' }, R.abzaehlen)
    t({ kind: 'unbestimmt', k: f + 1 }, R.unbestimmt)
  } else {
    t(f === 0 ? { kind: 'bestimmt' } : { kind: 'unbestimmt', k: -f }, R.sonderfall)
    t(truth.why === 'gerade' ? teil : ger, R.falscherFall)
    t(f === 0 ? { kind: 'unbestimmt', k: 1 } : { kind: 'bestimmt' }, R.abzaehlen)
  }
  return {
    id: 'urteil',
    title: 'Urteil',
    question: T`Damit ist $${fTex(b)}$. Was gilt für das Tragwerk?`,
    choices: options(rng, verdictText(truth), cands),
    hint: 'Erst die Zahl, dann der Blick aufs Bild: Hängt ein Teil nur an einem Gelenk? Liegen Lager und Gelenk auf einer Geraden?',
    explanation: { detailed: verdictWhy(b, truth), short: verdictText(truth) },
    established: [T`\text{${verdictText(truth).split(':')[0]}}`],
    cards: [CARD_BESTIMMT, CARD_KINEMATISCH],
  }
}

// ---------------------------------------------------------------- Aufgabe

export type BestimmtTask = GuidedTaskBase & {
  readonly statics: PlanarFigure
  readonly resultStatics: PlanarFigure
  readonly built: Built
  readonly verdict: Verdict
  // Stufe 5 „Gelenkträger entwerfen“: Zahl der Gelenke und die gezeigten Entwürfe (richtig zuerst)
  readonly design: { readonly g: number; readonly good: Built; readonly bad: readonly Built[] } | null
  readonly blocks: readonly string[]
  readonly form: string
}

// Form: Gestalt mit allen Stäben, Lagern (Art, Stelle, Richtung) und Verbindungen; gespiegelt heißt andere Koordinaten
const ptKey = (p: Pt) => `${p.x},${p.y}`
function signature(s: KStructure): string {
  const parts = s.parts.map((segs) => segs.map(([a, b]) => `${ptKey(a)}-${ptKey(b)}`).join(';')).join('|')
  const sups = s.supports
    .map((x) => `${x.kind}@${ptKey(x.at)}${x.kind === 'los' ? `n${x.normal.x},${x.normal.y}` : x.kind === 'pendel' || x.kind === 'seil' ? `>${ptKey(x.anchor)}` : ''}`)
    .sort()
    .join(';')
  const links = s.links.map((l) => (l.kind === 'gelenk' ? `g@${ptKey(l.at)}` : `s${ptKey(l.a)}-${ptKey(l.b)}`)).sort().join(';')
  return `${parts}#${sups}#${links}`
}
const formOf = (level: number, b: Built) => `tm-lager|${level}|${BESTIMMT_BLOCK}|${b.shape}|${signature(b.struct)}`

function assemble(ref: TaskRef, rng: Rng, b: Built, truth: Verdict): BestimmtTask {
  const level = ref.level
  const noun = NOUN[b.shape]
  const steps: GuidedStep[] =
    level === 1
      ? [lagerStep(rng, b, [CARD_BESTIMMT]), urteil1(rng, b, truth)]
      : level === 2
        ? [lagerStep(rng, b, [CARD_BESTIMMT]), urteil2(rng, b, truth)]
        : level === 3
          ? [teileStep(rng, b), zwischenStep(rng, b), lagerStep(rng, b, [CARD_BESTIMMT]), urteil3(rng, b, truth)]
          : [abzaehlenStep(rng, b), urteil4(rng, b, truth)]
  const moving = truth.kind === 'verschieblich' || truth.kind === 'beweglich'
  return {
    ref,
    instruction: `Prüfe, ob der ${noun} statisch bestimmt ist`,
    note: `Lasten spielen dafür keine Rolle, darum zeigt das Bild keine.${ties(b) > 0 ? ' Der Stab zwischen den Stielen mit einem Gelenk an jedem Ende ist ein Zugband.' : ''}`,
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    resultQuestion: `Ist der ${noun} statisch bestimmt?`,
    resultText: truth.kind === 'beweglich' ? `kinematisch unbestimmt (beweglich): ${WHY_TEXT[truth.why]}` : verdictText(truth),
    resultNote: moving ? `$${fTex(b)}$. ${motionText(b)} Tipp auf „So wackelt es“.` : `$${fTex(b)}$.`,
    statics: structFigure(b),
    resultStatics: structFigure(b, { result: true }),
    built: b,
    verdict: truth,
    design: null,
    blocks: [BESTIMMT_BLOCK],
    form: formOf(level, b),
  }
}

function hingeWords(b: Built): string {
  const xs = b.struct.links.flatMap((l, i) => (l.kind === 'gelenk' ? [[b.linkNames[i]!, l.at.x] as const] : [])).sort((p, q) => p[1] - q[1])
  return xs.map(([name, x]) => `$${name}$ bei $${dec(x)}\\,\\mathrm{m}$`).join(', ')
}

function assembleDesign(ref: TaskRef, rng: Rng, d: Design, mirrored: boolean): BestimmtTask | null {
  const beam = build(d.beam, mirrored)
  const good = build(d.good, mirrored)
  const bad = d.bad.map((x) => build(x, mirrored))
  if (!isRigid(good.analysis) || bad.some((x) => isRigid(x.analysis) || x.analysis.f !== 0)) return null
  const lager = lagerStep(rng, beam, [CARD_GERBER])
  const g = d.g
  const word = (k: number) => (k === 1 ? '1 Gelenk' : `${k} Gelenke`)
  const anzahl: GuidedStep = {
    id: 'anzahl',
    title: 'Zahl der Gelenke',
    question: T`Ohne Gelenke ist der Träger mit $a = ${beam.analysis.a}$ ${-beam.analysis.f}-fach statisch unbestimmt. Wie viele Gelenke braucht er, damit er statisch bestimmt wird?`,
    choices: options(rng, word(g), [g - 1, g + 1, g + 2].filter((k) => k >= 1).map((k) => ({ content: word(k), rule: R.gelenkeZahl }))),
    hint: 'Ein Gelenk macht aus einem Teil zwei: Wie viele Gleichungen kommen dazu, wie viele Unbekannte?',
    explanation: {
      detailed: T`Jedes Gelenk bringt ein Teil mehr (drei Gleichungen) und zwei Zwischenreaktionen: unterm Strich eine Gleichung mehr. Mit $g$ Gelenken ist $f = 3\,(g + 1) - ${beam.analysis.a} - 2g = g - ${beam.analysis.a - 3}$, also braucht der Träger $g = a - 3 = ${g}$ Gelenke.`,
      short: word(g),
    },
    established: [T`g = a - 3 = ${g}`],
    cards: [CARD_GERBER],
  }
  const goodFig = structFigure(good, { compact: true })
  const lage: GuidedStep = {
    id: 'lage',
    title: 'Lage der Gelenke',
    question: 'Wohin dürfen die Gelenke? Welcher Gelenkträger ist statisch bestimmt und wackelt nicht?',
    choices: rng.shuffle([
      { id: 'richtig', content: `Gelenke ${hingeWords(good)}`, correct: true, statics: goodFig },
      ...bad.map((x, i) => ({ id: `falsch-${i}`, content: `Gelenke ${hingeWords(x)}`, correct: false, statics: structFigure(x, { compact: true }), errorRuleId: R.gelenkeLage, whyWrong: mechErrorRule(R.gelenkeLage).why })),
    ]),
    pictureColumns: 1,
    hint: 'Geh vom festen Ende aus Teil für Teil: Ist jedes Teil mit seinen Lagern und den Gelenken zu schon festen Teilen ganz gehalten?',
    explanation: {
      detailed: `Mit den Gelenken ${hingeWords(good)} hält jedes Teil: Lager und Gelenke zu schon festen Teilen lassen ihm keine Bewegung. Bei den anderen Entwürfen stimmt die Zahl, aber ein Teil ist nicht ganz gehalten und wackelt; prüf sie Teil für Teil vom festen Ende her.`,
      short: `Gelenke ${hingeWords(good)}`,
    },
    established: [T`\text{Gelenke: }${hingeWords(good).replaceAll('$', '').replaceAll(' bei ', T`\text{ bei }`)}`],
    cards: [CARD_GERBER],
  }
  const steps = [lager, anzahl, lage]
  return {
    ref,
    instruction: 'Mach aus dem Durchlaufträger einen statisch bestimmten Gelenkträger',
    note: 'Nur im Lehrbuch: Gelenkträger entwerfen. Lasten spielen dafür keine Rolle.',
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    resultQuestion: 'Statisch bestimmter Gelenkträger',
    resultText: `${word(g)}: ${hingeWords(good)}`,
    resultNote: `$${fTex(good)}$, und nichts wackelt.`,
    statics: structFigure(beam),
    resultStatics: structFigure(good),
    built: good,
    verdict: { kind: 'bestimmt' },
    design: { g, good, bad },
    blocks: [BESTIMMT_BLOCK],
    form: `${formOf(ref.level, beam)}|${signature(good.struct).split('#')[2]}`,
  }
}

const DRAFTS: Readonly<Record<1 | 2 | 3 | 4 | 5, (rng: Rng) => Draft | null>> = { 1: draft1, 2: draft2, 3: draft3, 4: draft4, 5: draft5 }

// passt das Urteil zur Stufe? Stufe 1 und 3 ohne Ausnahmefälle, Stufe 2 nur f = 0 (ein Teil), ab Stufe 4 alles
function fits(level: number, v: Verdict, b: Built): boolean {
  if (level === 1 || level === 3) return v.kind !== 'beweglich' && b.analysis.f >= -3
  if (level === 2) return b.analysis.f === 0 && (v.kind === 'bestimmt' || (v.kind === 'beweglich' && (v.why === 'parallel' || v.why === 'punkt')))
  return v.kind !== 'beweglich' || v.why === 'gerade' || v.why === 'teil'
}

const cache = new Map<string, BestimmtTask>()

export function buildBestimmtTask(ref: TaskRef): BestimmtTask {
  const level = Math.min(5, Math.max(1, ref.level)) as 1 | 2 | 3 | 4 | 5
  const key = `${level}:${ref.seed}`
  const hit = cache.get(key)
  if (hit) return hit
  const s = seedBlock(ref.seed)?.s ?? ref.seed
  for (let g = 0; g < 80; g++) {
    const rng = createRng(`tm-bestimmt:${level}:${s}:${g}`)
    let task: BestimmtTask | null = null
    if (level === 5 && rng.chance(0.4)) {
      const d = designDraft(rng)
      if (d) task = assembleDesign(ref, rng, d, rng.chance(0.5))
    } else {
      let d: Draft | null = null
      try {
        d = DRAFTS[level](rng)
      } catch (e) {
        if (e !== NO_SPOT) throw e
      }
      if (!d) continue
      const b = build(d, rng.chance(0.5))
      const v = verdictOf(b)
      if (!v || !fits(level, v, b)) continue
      task = assemble(ref, rng, b, v)
    }
    if (!task || task.steps.some((st) => st.choices.length < 4)) continue
    if (cache.size > 300) cache.clear()
    cache.set(key, task)
    return task
  }
  throw new Error(`Keine Aufgabe „Statische Bestimmtheit“ für ${key}`)
}
