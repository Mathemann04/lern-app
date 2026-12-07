import type { Explanation } from '../explain/texts.ts'
import type { GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, ONE, ZERO, isZero, ratAdd, ratMul, ratNeg, ratToNumber } from '../rational.ts'
import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import type { Joint } from './freeBody.ts'
import { PARTS_BLOCK, type PartsBlock, type Side, partsSceneOf } from './freeBodyParts.ts'
import { CARD_GELENKE_DREI, type ThreeScene, extentOf, gapAndWidth, partStep, separatedFigure, solveChain, threeSceneFigure } from './freeBodyThree.ts'
import { BLOCK_OF, FREI_BLOCK_IDS, capital, caseOf, whatOf } from './freeBodyTasks.ts'
import { CARD_MEHRTEILIG, type EqSpec, MEHRTEILIG_BLOCK, type MomentSpec, type Point, eqLabel, eqName, listText, modelOf, plan, sideWord, sortedUnique, startStep, systemStartStep } from './gelenkTasks.ts'
import {
  type LModel,
  type LScene,
  type LUnknown,
  type PlaceGeo,
  type PlacedL,
  type Placing,
  ENV1,
  FRAME0,
  answerIn,
  column,
  compOf,
  decorate,
  gaussPoly,
  hingeStep,
  intoOf,
  jointOfSup,
  lettersOf,
  momentSteps,
  newRun,
  numLoad,
  placeOne,
  probeStep,
  runStages,
  solveSum,
  sumDeps,
  unknownsAtL,
} from './gelenkLetters.ts'
import { isLeiterRef } from './leiterLetters.ts'
import {
  CARD_BUCHSTABEN,
  type LetterAnswer,
  type SDir,
  type SLine,
  type SSupport,
  type SUnknown,
  type Wrong,
  Q,
  act,
  answerOf,
  axis,
  coefOf,
  lineStep,
  options,
  sloped,
  thetaOf,
  tidy,
  unknownTerms,
  unknownsOf as letterUnknownsOf,
} from './letterTasks.ts'
import { type Letter, type Poly, LETTER_TEX, ZERO_POLY, lenText, pAdd, pEq, pIsZero, pNeg, pScale, pShift, pSub, pTex, pValue } from './letters.ts'
import { type PLoad, type Pt, axisDir } from './planar.ts'
import type { PlanarFigure } from './planarFigure.ts'

// Tätigkeit „Lagerkräfte“, Baustein „Mehrteilig mit Gelenk“ in Stufe 5 (M11 Schritt 3c-2b, docs/PLAN-M11.md): Gelenkträger und
// Gelenkrahmen aus drei Teilen mit schrägem Loslager, alles mit Buchstaben. Ein äußerer Teil ist eingehängt: Er hängt im Gelenk H
// am mittleren Teil und liegt sonst nur auf dem schrägen Loslager (drei Unbekannte für seine drei Gleichungen). Die beiden anderen
// Teile sind im Gelenk G verbunden und für sich ein Tragwerk wie in Schritt 3c-1 (Gelenkträger mit Fest- und Loslager oder
// Einspannung, eingespannter Mast mit Riegel, Dreigelenkrahmen, auch auf einem Absatz).
// Rechnung wie im Lehrbuch: erst der eingehängte Teil (Momente um H, dann seine Kräftesummen für F_Hx, F_Hy), dann der Rest wie
// bei zwei Teilen (gelenkLetters.ts), am mittleren Teil mit den Kräften aus H als bekannten Größen, am ganzen Tragwerk mit dem
// schrägen Loslager als bekannter Lagerkraft. Für den ersten Teil sieht das Modell mit Buchstaben (LModel) das Tragwerk als zwei
// Seiten mit dem Gelenk H (Rest und eingehängter Teil), für den zweiten als zwei Teile mit dem Gelenk G (der eingehängte Teil nur
// am Ganzen). Die Reihenfolge und die Frage „Wie geht es weiter?“ kommen aus Stufe 4 (gelenkTasks.ts), angewandt auf den Rest mit
// Zahlen und den Kräften aus H als Lasten. Gerechnet wird genau (neun Gleichungen, Brüche, rechts Terme); Gegenprobe mit Zahlen
// über die Kette aus dem Freischneiden (freeBodyThree.ts) und über den Rest aus Stufe 4.

const T = String.raw
const P = (x: number, y: number): Pt => ({ x, y })
const UNIT = 'a' as const
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9

// Anteil der Nummern mit drei Teilen unter denen ohne Stehleiter (eigener Zufall je Nummer; die übrigen bleiben dieselben Aufgaben)
export const DREI_SHARE = 0.3

// ---------------------------------------------------------------- Gestalten im Raster (ein Schritt = a)

type Seg = readonly [Pt, Pt]
export type Part = 0 | 1 | 2
export type DSup = { readonly s: SSupport; readonly part: Part }

// Kette Teil 0 – Teil 1 – Teil 2 von links nach rechts; der eingehängte Teil hung ist außen und hängt im Gelenk H am mittleren
// Teil 1; das Gelenk G verbindet den mittleren mit dem anderen äußeren Teil
export type Geo3 = {
  readonly plan: string
  readonly tag: string
  readonly parts: readonly [readonly Seg[], readonly Seg[], readonly Seg[]]
  readonly g: Pt
  readonly h: Pt
  readonly hung: 0 | 2
  readonly sups: readonly DSup[]
}

const fest = (at: Pt): SSupport => ({ kind: 'fest', name: '', at })
const los = (at: Pt, dir: SDir = axis(90)): SSupport => ({ kind: 'los', name: '', at, dir })
const clampAt = (at: Pt, wall: 'left' | 'right' | 'down'): SSupport => ({ kind: 'einspannung', name: '', at, wall })

// schräges Loslager am Ende des eingehängten Teils (Gleitfläche mit Steigungsdreieck 3 : 4 oder 4 : 3)
function slopedEnd(geo: Rng, at: Pt): SSupport {
  const [h, v] = geo.pick([
    [3, 4],
    [4, 3],
  ] as const)
  return los(at, sloped(h, v, geo.chance(0.5) ? 1 : -1, 1))
}

// Gelenkträger mit zwei Gelenken auf einer Linie: links Fest- und Loslager (fl), eine Einspannung (e) oder nur ein Festlager
// und der mittlere Teil auf zwei Loslagern (f); der mittlere Teil sonst auf einem Loslager; rechts eingehängt
function geoGerber(geo: Rng): Geo3 {
  const kind = geo.pick(['fl', 'fl', 'e', 'f'] as const)
  const sups: DSup[] = []
  let g: number
  let h: number
  if (kind === 'fl') {
    const b = geo.pick([2, 3])
    g = b + geo.pick([1, 2])
    const c = g + geo.pick([1, 2])
    h = c + geo.pick([1, 2])
    const festLeft = geo.chance(0.65)
    sups.push({ s: festLeft ? fest(P(0, 0)) : los(P(0, 0)), part: 0 }, { s: festLeft ? los(P(b, 0)) : fest(P(b, 0)), part: 0 }, { s: los(P(c, 0)), part: 1 })
  } else if (kind === 'e') {
    g = geo.pick([2, 3])
    const c = g + geo.pick([1, 2])
    h = c + geo.pick([1, 2])
    sups.push({ s: clampAt(P(0, 0), 'left'), part: 0 }, { s: los(P(c, 0)), part: 1 })
  } else {
    g = geo.pick([2, 3])
    const b = g + geo.pick([1, 2])
    const c = b + geo.pick([1, 2])
    h = c + geo.pick([1, 2])
    sups.push({ s: fest(P(0, 0)), part: 0 }, { s: los(P(b, 0)), part: 1 }, { s: los(P(c, 0)), part: 1 })
  }
  const L = h + geo.pick([2, 3])
  sups.push({ s: slopedEnd(geo, P(L, 0)), part: 2 })
  return {
    plan: 'gerber',
    tag: `${kind}g${g}h${h}L${L}:${sups.map((x) => x.s.at.x).join('-')}`,
    parts: [[[P(0, 0), P(g, 0)]], [[P(g, 0), P(h, 0)]], [[P(h, 0), P(L, 0)]]],
    g: P(g, 0),
    h: P(h, 0),
    hung: 2,
    sups,
  }
}

// eingespannter Mast, oben im Gelenk G ein Riegel auf einem Loslager, im Gelenk H eingehängt ein waagrechter Riegel oder ein
// schräger Stab bis zum Boden
function geoMast(geo: Rng): Geo3 {
  const hm = geo.pick([2, 3])
  const c = geo.pick([2, 3])
  const h = c + geo.pick([1, 2])
  const L = h + geo.pick([2, 3])
  const slant = geo.chance(0.35)
  const end = slant ? P(L, 0) : P(L, hm)
  return {
    plan: 'mast',
    tag: `${hm}c${c}h${h}L${L}${slant ? 's' : 'w'}`,
    parts: [[[P(0, 0), P(0, hm)]], [[P(0, hm), P(h, hm)]], [[P(h, hm), end]]],
    g: P(0, hm),
    h: P(h, hm),
    hung: 2,
    sups: [
      { s: clampAt(P(0, 0), 'down'), part: 0 },
      { s: los(P(c, hm)), part: 1 },
      { s: slopedEnd(geo, end), part: 2 },
    ],
  }
}

// Gelenkrahmen: Dreigelenkrahmen aus zwei Winkeln auf Festlagern (der rechte auch auf einem Absatz), oben im Gelenk G verbunden;
// an der Ecke des rechten Winkels im Gelenk H eingehängt ein waagrechter Riegel oder ein schräger Stab bis zum Boden
function geoRahmen(geo: Rng): Geo3 {
  const hh = geo.pick([2, 3])
  const c = geo.pick([2, 3])
  const w = c + geo.pick([2, 3])
  const L = w + geo.pick([2, 3])
  const absatz = geo.chance(0.25)
  const yb = absatz ? 1 : 0
  const slant = geo.chance(0.35)
  const end = slant ? P(L, 0) : P(L, hh)
  return {
    plan: absatz ? 'absatz' : 'rahmen',
    tag: `${hh}c${c}w${w}L${L}${slant ? 's' : 'w'}`,
    parts: [
      [
        [P(0, 0), P(0, hh)],
        [P(0, hh), P(c, hh)],
      ],
      [
        [P(c, hh), P(w, hh)],
        [P(w, hh), P(w, yb)],
      ],
      [[P(w, hh), end]],
    ],
    g: P(c, hh),
    h: P(w, hh),
    hung: 2,
    sups: [
      { s: fest(P(0, 0)), part: 0 },
      { s: fest(P(w, yb)), part: 1 },
      { s: slopedEnd(geo, end), part: 2 },
    ],
  }
}

type Plan3 = { readonly weight: number; readonly make: (geo: Rng) => Geo3 }

const PLANS: readonly Plan3[] = [
  { weight: 4, make: geoGerber },
  { weight: 2, make: geoMast },
  { weight: 3, make: geoRahmen },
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

// gespiegelt: Teil 0 bleibt der linke, der eingehängte Teil ist dann links
function mirrorGeo(g: Geo3): Geo3 {
  const X = Math.max(...g.parts.flat().flatMap(([a, b]) => [a.x, b.x]))
  const m = (p: Pt) => P(X - p.x, p.y)
  const md = (d: SDir): SDir => ({ ...d, ux: ratNeg(d.ux) })
  const ms = (s: SSupport): SSupport => {
    if (s.kind === 'fest') return { ...s, at: m(s.at) }
    if (s.kind === 'einspannung') return { ...s, at: m(s.at), wall: s.wall === 'left' ? 'right' : s.wall === 'right' ? 'left' : 'down' }
    if (s.kind === 'los') return { ...s, at: m(s.at), dir: md(s.dir) }
    return { ...s, at: m(s.at), dir: md(s.dir), anchor: m(s.anchor) }
  }
  const segs = (k: Part) => g.parts[k].map(([a, b]) => [m(a), m(b)] as const)
  return { ...g, parts: [segs(2), segs(1), segs(0)], g: m(g.g), h: m(g.h), hung: g.hung === 2 ? 0 : 2, sups: g.sups.map((x) => ({ s: ms(x.s), part: (2 - x.part) as Part })) }
}

// Namen A, B, C, D von links nach rechts (bei gleichem x von unten nach oben)
function named(sups: readonly DSup[]): DSup[] {
  const order = sups.map((x, i) => ({ x, i })).sort((p, q) => p.x.s.at.x - q.x.s.at.x || p.x.s.at.y - q.x.s.at.y)
  return sups.map((x, i) => ({ ...x, s: { ...x.s, name: 'ABCD'[order.findIndex((o) => o.i === i)] } }))
}

// zwei oder drei Lasten wie bei zwei Teilen (placeOne): eine am eingehängten Teil, eine am Rest, manchmal eine dritte irgendwo
function placeLoads(geo: Rng, g: Geo3): Placing | null {
  const pg: PlaceGeo = { parts: g.parts, hinges: [g.g, g.h], sups: g.sups }
  const pl: Placing = { loads: [], codes: [], taken: [], lines: [], fKs: geo.shuffle([1, 2, 3]), slanted: [], tails: [] }
  const rest: Part[] = g.hung === 2 ? [0, 1] : [1, 2]
  const count = geo.pick([2, 3, 3])
  const order: Part[] = [g.hung, geo.pick(rest)]
  while (order.length < count) order.push(geo.pick([0, 1, 2] as const))
  for (const part of order) {
    let ok = false
    for (let i = 0; i < 6 && !ok; i++) ok = placeOne(geo, pg, part, pl)
    if (!ok) return null
  }
  return pl
}

// Szene mit Buchstaben: Gestalt mit Namen, Lasten von links nach rechts, Form
type DScene = { readonly geo: Geo3; readonly loads: readonly PlacedL[]; readonly form: string }

const supCode = (s: SSupport) => {
  const dir = (d: SDir) => (d.slope ? `${d.slope.h}${d.slope.v}${Math.sign(Number(d.ux.n))}` : `${Math.round(thetaOf(d))}`)
  return s.kind === 'fest' ? 'F' : s.kind === 'einspannung' ? 'E' : `${s.kind}${dir(s.dir)}`
}

function makeScene(geo: Rng): DScene | null {
  let g = weighted(geo, PLANS).make(geo)
  const flip = geo.chance(0.5)
  if (flip) g = mirrorGeo(g)
  g = { ...g, sups: named(g.sups) }
  const pl = placeLoads(geo, g)
  if (!pl) return null
  const at = (x: PlacedL) => (x.l.kind === 'line' ? P(x.l.x1, x.l.y) : x.l.kind === 'moment' || x.l.kind === 'force' ? x.l.at : P(0, 0))
  const loads = [...pl.loads].sort((p, q) => at(p).x - at(q).x || at(p).y - at(q).y)
  const form = `tm-lager|5|${MEHRTEILIG_BLOCK}|dreiteilig|${g.plan}|${g.tag}|${flip ? 's' : 'n'}|${g.sups.map((x) => supCode(x.s)).join(';')}|${[...pl.codes].sort().join(',')}`
  return { geo: g, loads, form }
}

// ---------------------------------------------------------------- genau rechnen

type DUnknown = { readonly u: SUnknown; readonly part: Part }

function supUnknowns(g: Geo3): DUnknown[] {
  const out: DUnknown[] = []
  for (const x of g.sups) for (const u of letterUnknownsOf({ ...FRAME0, supports: [x.s] })) out.push({ u, part: x.part })
  return out
}

function hingeUnknowns(name: 'G' | 'H', at: Pt): readonly [SUnknown, SUnknown] {
  const support: SSupport = { kind: 'fest', name, at }
  return [
    { kind: 'fx', name: `F_{${name}x}`, at, support },
    { kind: 'fy', name: `F_{${name}y}`, at, support },
  ]
}

// äußerer Teil am Gelenk G
const outerOf = (g: Geo3): Part => (g.hung === 2 ? 0 : 2)

// neun Gleichungen (je Teil ΣF_x, ΣF_y, ΣM/a um den Ursprung); Kräfte in G am Teil pG in Achsrichtung, am anderen gegengleich;
// Kräfte in H am mittleren Teil in Achsrichtung, am eingehängten gegengleich. null, wenn das Tragwerk beweglich ist
function solveDrei(ds: DScene, sups: readonly DUnknown[], gs: readonly SUnknown[], hs: readonly SUnknown[], pG: Part): Map<string, Poly> | null {
  const g = ds.geo
  const zero = () => Array.from({ length: 9 }, () => ZERO)
  const put = (col: Rational[], part: Part, c: readonly Rational[], s: Rational = ONE) => {
    for (let r = 0; r < 3; r++) col[3 * part + r] = ratAdd(col[3 * part + r], ratMul(c[r], s))
  }
  const cols: { readonly u: SUnknown; readonly col: Rational[] }[] = []
  for (const { u, part } of sups) {
    const col = zero()
    put(col, part, column(u))
    cols.push({ u, col })
  }
  const otherG: Part = pG === 1 ? outerOf(g) : 1
  for (const u of gs) {
    const col = zero()
    put(col, pG, column(u))
    put(col, otherG, column(u), ratNeg(ONE))
    cols.push({ u, col })
  }
  for (const u of hs) {
    const col = zero()
    put(col, 1, column(u))
    put(col, g.hung, column(u), ratNeg(ONE))
    cols.push({ u, col })
  }
  if (cols.length !== 9) return null
  const B: Poly[] = Array.from({ length: 9 }, () => ZERO_POLY)
  for (const { l, part } of ds.loads) {
    const a = act(FRAME0, l)
    const m = pAdd(pShift(pScale(a.fy, a.x), 1), pShift(pScale(a.fx, ratNeg(a.y)), 1), a.m)
    B[3 * part] = pSub(B[3 * part], a.fx)
    B[3 * part + 1] = pSub(B[3 * part + 1], a.fy)
    B[3 * part + 2] = pSub(B[3 * part + 2], pShift(m, -1))
  }
  const sol = gaussPoly(
    Array.from({ length: 9 }, (_, r) => cols.map((c) => c.col[r])),
    B,
  )
  if (!sol) return null
  return new Map(cols.map((c, i) => [c.u.name, c.u.kind === 'm' ? pShift(sol[i], 1) : sol[i]]))
}

// dieselbe Kette mit Zahlen (F = q_0 = M_0 = 1, a = 1 m) wie im Freischneiden mit drei Teilen: Bilder, Freikörperbild des
// eingehängten Teils, Gegenprobe. Gelenke von links nach rechts (Gelenk i zwischen Teil i und i + 1)
function threeSceneOf(ds: DScene, pG: Part): ThreeScene {
  const g = ds.geo
  const joints = g.sups.map((x) => ({ joint: jointOfSup(x.s, intoOf(g.parts, x.s.at)), part: x.part })).sort((p, q) => p.joint.name.localeCompare(q.joint.name))
  const specials = joints.map((j) => j.joint).filter((j) => !(j.kind === 'fest' || (j.kind === 'los' && j.tilt === 0)))
  const own = new Set(specials.map((j) => BLOCK_OF[caseOf(j)]))
  const blocks: PartsBlock[] = [...FREI_BLOCK_IDS.filter((b) => own.has(b)), PARTS_BLOCK]
  const { gap, width } = gapAndWidth(
    extentOf(
      g.parts,
      joints.map((j) => j.joint),
    ),
    2,
  )
  return {
    plan: g.plan,
    parts: g.parts,
    hinges: g.hung === 2 ? [g.g, g.h] : [g.h, g.g],
    hingeNames: g.hung === 2 ? ['G', 'H'] : ['H', 'G'],
    joints: joints.map((j) => j.joint),
    jointPart: joints.map((j) => j.part),
    loads: ds.loads.map((x) => numLoad(x.l)),
    loadPart: ds.loads.map((x) => x.part),
    span: null,
    specials,
    blocks,
    // je Gelenk der Teil mit den Kräften in Achsrichtung: in G pG, in H der mittlere
    positive: g.hung === 2 ? [pG, 1] : [1, pG],
    gap,
    width,
    form: ds.form,
  }
}

// ---------------------------------------------------------------- Texte

type Rule = readonly [RegExp, string]

// Wörter der Schritte für zwei Teile auf drei Teile übertragen (der Reihe nach angewandt)
function relabel(s: GuidedStep, rules: readonly Rule[]): GuidedStep {
  const w = (t: string) => rules.reduce((x, [re, to]) => x.replace(re, to), t)
  const ex = (e: Explanation): Explanation => ({ ...e, detailed: w(e.detailed), short: w(e.short) })
  return {
    ...s,
    title: w(s.title),
    question: w(s.question),
    hint: w(s.hint),
    explanation: ex(s.explanation),
    choices: s.choices.map((c) => ({ ...c, content: w(c.content), ...(c.whyWrong ? { whyWrong: ex(c.whyWrong) } : {}) })),
    ...(s.established !== undefined ? { established: typeof s.established === 'string' ? w(s.established) : (s.established as readonly string[]).map(w) } : {}),
  }
}

// die Seite side heißt der mittlere Teil
const middleRules = (side: Side): Rule[] => [
  [new RegExp(`${sideWord(side)} Teil`, 'g'), 'mittleren Teil'],
  [new RegExp(`\\\\text\\{${side === 0 ? 'links' : 'rechts'}:\\}`, 'g'), T`\text{Mitte:}`],
]

// am mittleren Teil wirken im zweiten Teil der Rechnung auch die (bekannten) Kräfte aus H
// im ersten Teil der Rechnung geht es nur um das Gelenk H: das Beispiel im allgemeinen Text zu tm-frei-gleich nennt dann H
const H_EXAMPLE: Rule = [/\(in \$G\$: \$F_\{Gx\}\$ und \$F_\{Gy\}\$\)/g, '(in $H$: $F_{Hx}$ und $F_{Hy}$)']

// „die Gelenkkräfte“ heißen dort „die Kräfte in G“: Die aus H fallen um G nicht heraus
const KNOWN_H = 'die schon bekannten Kräfte aus $H$'
const KNOWN_H_RULES: readonly Rule[] = [
  // Momente am getrennten Teil und Fehlertexte dazu
  [/zählen nur seine eigenen Lasten und Lagerkräfte;/g, `zählen nur seine eigenen Lasten und Lagerkräfte, am mittleren Teil dazu ${KNOWN_H};`],
  [/Nur was am mittleren Teil angreift;/g, `Nur was am mittleren Teil angreift, dazu ${KNOWN_H};`],
  [/die Gelenkkräfte gehen durch \$G\$/g, 'die Kräfte im Gelenk $G$ gehen durch $G$'],
  [/gehen die Gelenkkräfte durch \$G\$/g, 'gehen die Kräfte im Gelenk $G$ durch $G$'],
  [/übrig bleiben nur die Lagerkräfte dieses Teils\./g, `übrig bleiben nur die Lagerkräfte dieses Teils (am mittleren Teil dazu ${KNOWN_H}).`],
  [/Um \$G\$ stehen dort Lagerkräfte beider Teile in der Gleichung/g, 'Um $G$ stehen dort die unbekannten Lagerkräfte der beiden Teile an $G$ in der Gleichung'],
  // Womit anfangen?
  [/um das Gelenk die Gelenkkräfte heraus/g, 'um das Gelenk $G$ die Kräfte in $G$ heraus'],
  [/um \$G\$ die Gelenkkräfte\./g, 'um $G$ die Kräfte in $G$.'],
  [/am getrennten Teil das Gelenk\./g, 'am getrennten Teil das Gelenk $G$.'],
  [/Das Gelenk überträgt kein Moment\./g, 'Das Gelenk $G$ überträgt kein Moment.'],
  // Gelenkkräfte in G; am mittleren Teil kommen die Kräfte aus H dazu
  [/^Gelenkkräfte$/, 'Gelenkkräfte in G'],
  [/Wie groß sind die Gelenkkräfte\?/g, 'Wie groß sind die Gelenkkräfte in $G$?'],
  [/zeigen die Gelenkkräfte entgegen/g, 'zeigen die Kräfte in $G$ entgegen'],
  [
    /(Am mittleren Teil zeigen[^]*?)Dazu nur die Lasten und Lagerkräfte dieses Teils\./g,
    `$1Dazu die Lasten und Lagerkräfte dieses Teils und ${KNOWN_H}; die sind am mittleren Teil in positiver Achsrichtung angenommen.`,
  ],
]

// Lager in Worten ohne Artikel: „Festlager in $A$“, „schräges Loslager in $D$“
const bare = (j: Joint) => whatOf(j).replace(/^das schräge /, 'schräges ').replace(/^(das|die|der) /, '')

// Erst prüfen: drei Teile, zwei Gelenke
function countStep(ts: ThreeScene, rng: Rng): GuidedStep | null {
  const counts = ts.joints.map((j) => (j.kind === 'fest' ? 2 : j.kind === 'einspannung' ? 3 : 1))
  const a = counts.reduce((n, c) => n + c, 0)
  if (a !== 5) throw new Error('Drei Teile: nicht fünf Lagerreaktionen')
  const verdict = (f: number) => (f === 0 ? 'statisch bestimmt' : f < 0 ? `${-f}-fach statisch unbestimmt` : 'verschieblich')
  const fmt = (n: number, aa: number, z: number, word?: string) => {
    const f = 3 * n - aa - z
    return T`$n = ${n},\ a = ${aa},\ z = ${z}$: $f = ${n === 1 ? '3' : T`3\cdot ${n}`} - ${aa}${z > 0 ? ` - ${z}` : ''} = ${f}$, ${word ?? verdict(f)}`
  }
  const wrongs: Wrong[] = [
    { content: fmt(3, a, 8), rule: 'tm-bestimmt-z-doppelt' },
    { content: fmt(3, a, 6), rule: 'tm-bestimmt-gelenk-moment' },
    { content: fmt(2, a, 2), rule: 'tm-bestimmt-gelenk-uebersehen' },
    { content: fmt(1, a, 0), rule: 'tm-bestimmt-gelenk-uebersehen' },
    { content: fmt(3, a, 0), rule: 'tm-bestimmt-z-vergessen' },
    { content: fmt(3, ts.joints.length, 4), rule: 'tm-bestimmt-lager-gezaehlt' },
    ...(ts.joints.some((j) => j.kind === 'einspannung') ? [{ content: fmt(3, a - 1, 4), rule: 'tm-bestimmt-einspannung' }] : []),
    { content: fmt(3, a, 4, 'statisch unbestimmt'), rule: 'tm-bestimmt-abzaehlen' },
  ]
  const choices = options(rng, fmt(3, a, 4), rng.shuffle(wrongs))
  if (!choices) return null
  const lager = listText(ts.joints.map((j, i) => `${bare(j)} (${counts[i]})`))
  return {
    id: 'abzaehlen',
    title: 'Erst prüfen',
    question: 'Lässt sich das Tragwerk mit dem Gleichgewicht allein berechnen? Zähle Teile $n$, Lagerreaktionen $a$ und Zwischenreaktionen $z$.',
    choices,
    hint: T`Jedes starre Teil zwischen den Gelenken hat drei Gleichgewichtsbedingungen. Zähle je Lager seine Reaktionen (Festlager 2, Loslager 1, Einspannung 3) und je Gelenk zwei Kräfte: $f = 3n - a - z$.`,
    explanation: {
      detailed: T`Drei Teile, in den Gelenken $G$ und $H$ verbunden: $n = 3$. Lagerreaktionen: ${capital(lager)}, zusammen $a = 5$. Jedes Gelenk überträgt zwei Kräfte und kein Moment: $z = 2\cdot 2 = 4$. Also $f = 3\cdot 3 - 5 - 4 = 0$, neun Gleichungen für neun Unbekannte. Ein Ausnahmefall liegt nicht vor (die Lager halten alle drei Teile fest): Das Tragwerk ist statisch bestimmt.`,
      short: T`$f = 3\cdot 3 - 5 - 4 = 0$: statisch bestimmt`,
    },
    established: T`f = 3\cdot 3 - 5 - 4 = 0`,
    cards: ['tm-bestimmt', CARD_GELENKE_DREI],
  }
}

// offene Unbekannte einer Gleichung (Namen)
function openNames(lm: LModel, spec: EqSpec): string[] {
  const us = unknownsAtL(lm, spec.body).filter(({ u }) => (spec.kind === 'M' ? u.kind === 'm' || unknownTerms(FRAME0, u, spec.about.at).length > 0 : !isZero(compOf(u, spec.kind))))
  return [...new Set(us.map(({ u }) => u.name))]
}

// eigener Text zu tm-gelenk-am-ganzen: Der allgemeine nennt G und zwei Teile
const GELENK_AM_GANZEN: Explanation = {
  detailed: T`Am **ganzen** Tragwerk ist das Gelenk $H$ kein besonderer Punkt: Um $H$ haben dort die Lagerkräfte aller drei Teile einen Hebelarm, also stehen mehrere Unbekannte in der Gleichung. Dass das Gelenk kein Moment überträgt, nützt erst am **getrennten Teil**: Dort gehen die Gelenkkräfte durch $H$ und fallen heraus.`,
  short: 'Um $H$ am getrennten Teil, nicht am Ganzen.',
}

// Womit anfangen? Am eingehängten Teil um H: Die Kräfte im Gelenk fallen heraus, es bleibt die Kraft im schrägen Loslager
function firstStep(lm: LModel, hungSide: Side, spec: MomentSpec, target: SUnknown, rng: Rng): GuidedStep | null {
  const H: Point = { name: 'H', at: lm.ls.hinge }
  const D: Point = { name: target.support.name, at: target.at }
  const restPts = lm.sups
    .filter((x) => x.part !== hungSide)
    .map((x) => x.u.support)
    .filter((s, i, all) => all.indexOf(s) === i)
    .map((s): Point => ({ name: s.name, at: s.at }))
  const cands: EqSpec[] = [
    { body: 'ganz', kind: 'M', about: H },
    { body: hungSide, kind: 'M', about: D },
    { body: hungSide, kind: 'x' },
    { body: hungSide, kind: 'y' },
    ...restPts.map((about): EqSpec => ({ body: 'ganz', kind: 'M', about })),
    { body: 'ganz', kind: 'y' },
    { body: 'ganz', kind: 'x' },
  ]
  const special: Wrong[] = []
  const general: Wrong[] = []
  for (const c of cands) {
    const open = openNames(lm, c)
    const has = open.includes(target.name)
    if (has && open.length === 1) continue
    const inBody = unknownsAtL(lm, c.body).some(({ u }) => u.name === target.name)
    if (c.kind === 'M' && c.body === 'ganz' && c.about.name === 'H') {
      if (has) special.push({ content: eqLabel(c), rule: 'tm-gelenk-am-ganzen', why: GELENK_AM_GANZEN })
    } else if (has) general.push({ content: eqLabel(c), rule: 'tm-zwei-unbekannte' })
    else if (inBody && c.kind === 'M' && c.about.name === D.name) general.push({ content: eqLabel(c), rule: 'tm-faellt-heraus' })
    else if (inBody && c.kind !== 'M') general.push({ content: eqLabel(c), rule: 'tm-kommt-nicht-vor' })
  }
  const choices = options(rng, eqLabel(spec), [...special, ...rng.shuffle(general)])
  if (!choices) return null
  const side = hungSide === 0 ? 'linke' : 'rechte'
  return {
    id: 'start',
    title: 'Womit anfangen?',
    question: T`Mit welcher Gleichung bekommst du $${target.name}$ in einem Schritt?`,
    choices,
    hint: 'Gesucht ist eine Gleichung, in der nur diese eine Unbekannte steht. Such den Teil, der nur in einem Gelenk hängt und sonst nur auf einem Loslager liegt: Er hat so viele Unbekannte wie Gleichungen.',
    explanation: {
      detailed: T`Der ${side} Teil hängt nur im Gelenk $H$ am mittleren Teil und liegt sonst nur im schrägen Loslager $${D.name}$: drei Unbekannte für seine drei Gleichungen. Am getrennten Teil gehen die Gelenkkräfte durch $H$, um $H$ bleibt nur $${target.name}$. Am ganzen Tragwerk stünden dagegen fünf Lagerreaktionen in den Gleichungen.`,
      short: `${eqLabel(spec)}: nur $${target.name}$ bleibt.`,
    },
    established: T`\text{${hungSide === 0 ? 'links' : 'rechts'}:}\ ${eqName(spec)}`,
    cards: [CARD_MEHRTEILIG, CARD_GELENKE_DREI, CARD_BUCHSTABEN],
  }
}

// ---------------------------------------------------------------- Bild der Aufgabe

// Tragwerk mit beiden Gelenken, Maßketten in a, Steigungsdreiecke
function taskFigure(ds: DScene, ts: ThreeScene): PlanarFigure {
  const g = ds.geo
  const fig = threeSceneFigure(ts)
  const xs: number[] = []
  const ys: number[] = []
  for (const [a, b] of g.parts.flat()) {
    xs.push(a.x, b.x)
    ys.push(a.y, b.y)
  }
  for (const x of g.sups) {
    xs.push(x.s.at.x)
    ys.push(x.s.at.y)
  }
  xs.push(g.g.x, g.h.x)
  ys.push(g.g.y, g.h.y)
  for (const { l } of ds.loads) {
    if (l.kind === 'line') xs.push(l.x1, l.x2)
    else if (l.kind === 'force') {
      xs.push(l.at.x)
      if (!isZero(l.dir.ux)) ys.push(l.at.y)
    } else if (l.kind === 'moment') xs.push(l.at.x)
  }
  const tall = g.parts.flat().some(([a, b]) => !near(a.y, 0) || !near(b.y, 0))
  const dimsX = sortedUnique(xs)
  const dimsY = tall ? sortedUnique(ys) : []
  const labels = (vs: readonly number[]) => vs.slice(1).map((v, i) => lenText(Q(v - vs[i]), UNIT))
  return decorate({ ...fig, dimsX, dimsY, dimLabelsX: labels(dimsX), dimLabelsY: labels(dimsY) })
}

// ---------------------------------------------------------------- Aufgabe

export type DreiLetterTask = GuidedTaskBase & {
  readonly statics: PlanarFigure
  readonly resultStatics: PlanarFigure
  // dieselbe Kette mit Zahlen (Bilder; Gelenkkräfte je Gelenk am Teil positive in Achsrichtung)
  readonly threeScene: ThreeScene
  // Gestalt mit Buchstaben: Teile, Gelenke G und H, eingehängter Teil, Lager; Lasten mit ihrem Teil
  readonly geo: Geo3
  readonly loads: readonly PlacedL[]
  // Teil, an dem die Kräfte in G in Achsrichtung zeigen (in H: am mittleren Teil)
  readonly positiveG: Part
  // genaue Lösung (Einspannmoment als Moment, sonst Kräfte)
  readonly values: ReadonlyMap<string, Poly>
  readonly blocks: readonly string[]
  readonly form: string
  readonly answers: readonly LetterAnswer[]
  readonly letters: readonly Letter[]
}

const PART_DAT = ['linken', 'mittleren', 'rechten'] as const

function attempt(ref: TaskRef, ds: DScene, rng: Rng): DreiLetterTask | null {
  const g = ds.geo
  const hung = g.hung
  const outer = outerOf(g)
  const sups = supUnknowns(g)
  const [gx, gy] = hingeUnknowns('G', g.g)
  const [hx, hy] = hingeUnknowns('H', g.h)
  // Hebelarm der Kraft im schrägen Loslager um H mindestens a: Liefe ihre Wirkungslinie nah an H vorbei, würde sie unnatürlich groß
  const dSup = g.sups.find((x) => x.part === hung)!.s
  if (dSup.kind !== 'los') return null
  const arm = (g.h.x - dSup.at.x) * ratToNumber(dSup.dir.uy) - (g.h.y - dSup.at.y) * ratToNumber(dSup.dir.ux)
  if (Math.abs(arm) < 1 - 1e-9) return null
  // erst mit G positiv am mittleren Teil: Die Kräfte in H hängen davon nicht ab
  const v0 = solveDrei(ds, sups, [gx, gy], [hx, hy], 1)
  if (!v0) return null

  // der Rest (zwei Teile mit dem Gelenk G) mit Zahlen, die Kräfte aus H als Lasten am mittleren Teil: Reihenfolge der Gleichungen
  // und Frage „Wie geht es weiter?“ wie in Stufe 4; Seite 0 ist der linke der beiden
  const sideOf = (part: Part): Side | null => (part === hung ? null : ((hung === 2 ? part : part - 1) as Side))
  const midSide = sideOf(1)!
  const restParts = (hung === 2 ? [g.parts[0], g.parts[1]] : [g.parts[1], g.parts[2]]) as unknown as readonly [readonly Seg[], readonly Seg[]]
  const hLoads: { load: PLoad; part: Side }[] = []
  for (const u of [hx, hy]) {
    const v = pValue(v0.get(u.name)!, ENV1)
    if (Math.abs(v) < 1e-9) continue
    const theta = u.kind === 'fx' ? (v > 0 ? 0 : 180) : v > 0 ? 90 : 270
    hLoads.push({ load: { kind: 'force', name: u.name, at: g.h, magnitude: Math.abs(v), dir: axisDir(theta) }, part: midSide })
  }
  const scene = partsSceneOf(
    rng,
    {
      plan: g.plan,
      parts: restParts,
      hinge: g.g,
      joints: g.sups.filter((x) => x.part !== hung).map((x) => ({ joint: jointOfSup(x.s, intoOf(g.parts, x.s.at)), part: sideOf(x.part)! })),
      loads: [...ds.loads.filter((x) => x.part !== hung).map((x) => ({ load: numLoad(x.l), part: sideOf(x.part as Part)! })), ...hLoads],
    },
    () => ds.form,
  )
  if (!scene) return null
  const m = modelOf(scene)
  if (!m) return null
  const pG: Part = scene.positive === midSide ? 1 : outer
  const values = new Map(v0)
  if (pG !== 1) for (const u of [gx, gy]) values.set(u.name, pNeg(v0.get(u.name)!))

  // Gegenproben mit Zahlen: Rest aus Stufe 4, ganze Kette aus dem Freischneiden (Kräfte im Gelenk i dort positiv an Teil i)
  for (const [name, v] of m.exact) if (Math.abs(pValue(values.get(name)!, ENV1) - v) > 1e-6) throw new Error(`Drei Teile: Rest mit Zahlen passt nicht: ${name}`)
  const ts = threeSceneOf(ds, pG)
  const chain = solveChain(
    3,
    ts.joints.map((joint, i) => ({ joint, part: ts.jointPart[i] })),
    ts.hinges,
    ts.loads.map((load, i) => ({ load, part: ts.loadPart[i] })),
  )
  if (!chain) return null
  // solveChain nennt die Gelenke der Reihe nach G und H; hier heißt das Gelenk am eingehängten Teil immer H
  chain.unknowns.forEach((u, i) => {
    const hi = ['G', 'H'].findIndex((n) => u.name === `F_{${n}x}` || u.name === `F_{${n}y}`)
    const name = hi >= 0 ? `F_{${ts.hingeNames[hi]}${u.name.at(-2)}}` : u.name
    const sign = hi >= 0 && ts.positive[hi] !== hi ? -1 : 1
    const v = values.get(name)
    if (!v || Math.abs(pValue(v, ENV1) - sign * chain.values[i]) > 1e-6) throw new Error(`Drei Teile: Kette mit Zahlen passt nicht: ${name}`)
  })

  // lesbare Terme, keine Kraft null
  for (const v of values.values()) if (!tidy(v) || pIsZero(v)) return null
  // keine schräge Lagerkraft, deren Wirkungslinie genau durch ein anderes Lager oder ein Gelenk geht
  const points = [...g.sups.map((x) => x.s.at), g.g, g.h]
  for (const { u } of sups)
    for (const p of points) {
      const terms = unknownTerms(FRAME0, u, p)
      if (terms.length > 1 && isZero(terms.reduce((acc, t) => ratAdd(acc, coefOf(t)), ZERO))) return null
    }

  // erster Teil der Rechnung: zwei Seiten mit dem Gelenk H (Rest und eingehängter Teil)
  const hungSide: Side = hung === 2 ? 1 : 0
  const restSide: Side = hungSide === 1 ? 0 : 1
  const side2 = (part: Part): Side => (part === hung ? hungSide : restSide)
  const segsOn = (side: Side) => g.parts.filter((_, k) => side2(k as Part) === side).flat()
  const ls2: LScene = {
    plan: g.plan,
    parts: [segsOn(0), segsOn(1)],
    hinge: g.h,
    sups: g.sups.map((x) => ({ s: x.s, part: side2(x.part) })),
    loads: ds.loads.map((x) => ({ l: x.l, part: side2(x.part as Part) })),
    span: null,
    form: ds.form,
  }
  const lm2: LModel = { ls: ls2, positive: restSide, sups: sups.map((x): LUnknown => ({ u: x.u, part: side2(x.part) })), inner: [], gx: hx, gy: hy, values }
  // zweiter Teil: zwei Teile mit dem Gelenk G; die Kräfte aus H am mittleren Teil, der eingehängte Teil nur am Ganzen
  const ls1: LScene = {
    plan: g.plan,
    parts: restParts,
    hinge: g.g,
    sups: g.sups.filter((x) => x.part !== hung).map((x) => ({ s: x.s, part: sideOf(x.part)! })),
    loads: ds.loads.map((x) => ({ l: x.l, part: sideOf(x.part as Part) })),
    span: null,
    form: ds.form,
  }
  const lm1: LModel = {
    ls: ls1,
    positive: scene.positive,
    sups: sups.map((x): LUnknown => ({ u: x.u, part: sideOf(x.part) })),
    inner: [
      { u: hx, part: midSide },
      { u: hy, part: midSide },
    ],
    gx,
    gy,
    values,
  }
  const rules2 = [...middleRules(restSide), H_EXAMPLE]
  const rules1 = [...middleRules(midSide), ...KNOWN_H_RULES]

  const run = newRun()
  const { steps } = run
  const ab = countStep(ts, rng)
  if (!ab) return null
  steps.push(ab)
  const cut = partStep(rng, ts, hung, hung === 2 ? 1 : 0)
  if (cut.choices.length < 4) return null
  steps.push(relabel({ ...cut, id: 'teil', title: 'Eingehängten Teil freischneiden' }, [H_EXAMPLE]))
  const line = ds.loads.find((x) => x.l.kind === 'line')
  if (line) {
    const st = lineStep(FRAME0, line.l as SLine, rng)
    if (!st) return null
    steps.push({ ...st, cards: [...st.cards, CARD_MEHRTEILIG] })
  }

  // eingehängter Teil: Momente um H für die Kraft im schrägen Loslager, dann seine Kräftesummen für F_Hx und F_Hy
  const dU = sups.find((x) => x.part === hung)!.u
  const spec1: MomentSpec = { body: hungSide, kind: 'M', about: { name: 'H', at: g.h } }
  const first = firstStep(lm2, hungSide, spec1, dU, rng)
  if (!first) return null
  steps.push(first)
  run.n++
  const m1 = momentSteps(lm2, spec1, dU, run.known, rng, run.n)
  if (!m1) return null
  steps.push(...m1.steps.map((s) => relabel(s, rules2)))
  answerIn(run, dU, m1.answer, m1.deps)
  const hs = hingeStep(lm2, hungSide, run.known, rng)
  if (!hs) return null
  steps.push(relabel({ ...hs.step, id: 'gelenk-h', title: 'Gelenkkräfte in H' }, rules2))
  for (const [e, w, u] of [
    [hs.ex, hs.wx, hx],
    [hs.ey, hs.wy, hy],
  ] as const) {
    const v = solveSum(e)
    if (!pEq(v, values.get(u.name)!)) throw new Error(`Drei Teile: Gelenkkraft passt nicht: ${u.name}`)
    answerIn(run, u, answerOf(u.name, v, 'force', w), sumDeps(e))
  }

  // Rest wie bei zwei Teilen; erst die Frage, wie es weitergeht
  const stages = plan(m)
  if (!stages) return null
  const head = stages[0]
  const next = head.kind === 'one' ? startStep(m, head.spec, head.target, rng) : head.kind === 'two' ? systemStartStep(m, head.specs, head.targets, rng) : null
  if (!next) return null
  const knownHint = T` $${dU.name}$, $F_{Hx}$ und $F_{Hy}$ kennst du schon: Am mittleren Teil wirken die Kräfte aus $H$ gegengleich zum eingehängten Teil, am ganzen Tragwerk zählt $${dU.name}$ als bekannte Lagerkraft.`
  steps.push(relabel({ ...next, id: 'weiter', title: 'Wie geht es weiter?', hint: `${next.hint}${knownHint}`, cards: [...next.cards, CARD_GELENKE_DREI, CARD_BUCHSTABEN] }, rules1))
  const byName = new Map<string, SUnknown>([...sups.map(({ u }) => [u.name, u] as const), [gx.name, gx], [gy.name, gy]])
  const from = steps.length
  run.used = []
  if (!runStages(run, lm1, stages, (name) => byName.get(name)!, rng)) return null
  const pr = probeStep(lm1, run.used, rng)
  if (!pr) return null
  steps.push(pr)
  for (let i = from; i < steps.length; i++) steps[i] = relabel(steps[i], rules1)
  if (steps.some((s) => s.choices.length < 3)) return null
  if (run.answers.length !== 9) throw new Error('Drei Teile: nicht neun Antworten')

  const answers = run.answers
  const letters = lettersOf(ls2)
  const given = [...letters.map((l) => `$${LETTER_TEX[l]}$`), '$a$']
  const lager = ts.joints.map(bare)
  return {
    ref,
    instruction: 'Berechne die Lager- und Gelenkkräfte allgemein (mit Buchstaben)',
    note: `${capital(listText([...lager, 'Gelenke in $G$ und $H$']))}. Gegeben: ${listText(given)}, Steigungsdreiecke im Bild.`,
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    resultQuestion: T`Lager- und Gelenkkräfte (Lagerkräfte in positiver Achsrichtung angenommen, $${dU.name}$ senkrecht zur Gleitfläche; $F_{Hx}$ und $F_{Hy}$ am mittleren Teil in positiver Achsrichtung, am eingehängten gegengleich; $F_{Gx}$ und $F_{Gy}$ am ${PART_DAT[pG]} Teil in positiver Achsrichtung, am ${PART_DAT[pG === 1 ? outer : 1]} gegengleich)`,
    resultText: answers.map((a) => T`$${a.name} = ${pTex(a.value, UNIT)}$`).join(', '),
    statics: taskFigure(ds, ts),
    resultStatics: decorate(separatedFigure(ts, true)),
    threeScene: ts,
    geo: g,
    loads: ds.loads,
    positiveG: pG,
    values,
    blocks: [MEHRTEILIG_BLOCK],
    form: ds.form,
    answers,
    letters,
  }
}

// Nummer der Stufe 5 mit dem Baustein „mehrteilig“ ohne Stehleiter: ein Teil davon (DREI_SHARE, eigener Zufall je Nummer) hat
// drei Teile
export function isDreiRef(ref: TaskRef): boolean {
  const sb = seedBlock(ref.seed)
  if (ref.level !== 5 || sb?.block !== MEHRTEILIG_BLOCK || isLeiterRef(ref)) return false
  return createRng(`tm-lager5-drei:${sb.s}`).chance(DREI_SHARE)
}

const cache = new Map<string, DreiLetterTask>()

export function buildDreiLetterTask(ref: TaskRef): DreiLetterTask {
  const key = `${ref.level}:${ref.seed}`
  const hit = cache.get(key)
  if (hit) return hit
  const s = seedBlock(ref.seed)?.s ?? ref.seed
  const base = `tm-lager5:drei:${s}`
  for (let g = 0; g < 400; g++) {
    const ds = makeScene(createRng(`${base}:geo:${g}`))
    if (!ds) continue
    const rng = createRng(`${base}:rng:${g}`)
    for (let i = 0; i < 4; i++) {
      const task = attempt(ref, ds, rng)
      if (task) {
        if (cache.size > 200) cache.clear()
        cache.set(key, task)
        return task
      }
    }
  }
  throw new Error(`Keine Aufgabe mit drei Teilen für ${key}`)
}
