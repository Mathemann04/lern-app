import type { Explanation } from '../explain/texts.ts'
import type { GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, ONE, ZERO, isZero, rat, ratAdd, ratMul, ratNeg, ratSign } from '../rational.ts'
import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { type PairGeo, type PairScene, CARD_LEITER, nameLeiter, pairSceneFigure, pairSceneOf, pairSeparatedFigure, partStep, solvePair, wholeStep } from './freeBodyPair.ts'
import type { Side } from './freeBodyParts.ts'
import { jointOf } from './freeBodyTasks.ts'
import { type EqSpec, type MomentSpec, type Point, CARD_MEHRTEILIG, MEHRTEILIG_BLOCK, eqLabel, eqName, listText, otherSide, sideWord, sortedUnique } from './gelenkTasks.ts'
import { type Dep, type LLoad, type LModel, type LScene, type LSup, type LUnknown, ENV1, FRAME0, column, compOf, fLabel, gaussPoly, hingeStep, lettersOf, momentSteps, probeStep, solveSum, sumDeps, sumEqL, sumStep, unknownsAtL } from './gelenkLetters.ts'
import { type LetterAnswer, type SUnknown, type Wrong, CARD_BUCHSTABEN, Q, act, answerOf, axis, options, tidy, unknownTerms } from './letterTasks.ts'
import { type Letter, type Poly, LETTER_TEX, ZERO_POLY, force, lenText, pAdd, pEq, pIsZero, pScale, pShift, pSub, pTex, pValue } from './letters.ts'
import { type Pt, axisDir } from './planar.ts'
import type { PlanarFigure } from './planarFigure.ts'

// Tätigkeit „Lagerkräfte“, Baustein „Mehrteilig mit Gelenk“ in Stufe 5 (M11 Schritt 3c-2a, docs/PLAN-M11.md): Stehleiter mit
// Seil, Ergebnis als Term. Zwei Schenkel stehen auf glattem Boden (Füße A und B, nur senkrechte Kräfte), oben im Gelenk G
// verbunden, dazwischen ein waagrechtes Seil von C nach D; senkrechte Lasten F, 2F, 3F auf den Schenkeln. Fünf Unbekannte für
// sechs Gleichungen: ΣF_x = 0 am Ganzen ist von selbst erfüllt (die Lösung prüft das). Rechnung und Schritte wie bei zwei Teilen
// mit Gelenk (gelenkLetters.ts), das Seil als Kraft zwischen den Teilen (LModel.inner); Freikörperbilder und Bilder aus dem
// Freischneiden der Stehleiter (freeBodyPair.ts, Schritt 2c-2b), dasselbe Tragwerk mit Zahlen (F = 1, a = 1 m).

const T = String.raw
const P = (x: number, y: number): Pt => ({ x, y })
const UNIT = 'a' as const
const deg = (x: number, y: number) => ((((Math.atan2(y, x) * 180) / Math.PI) % 360) + 360) % 360
const dist = (p: Pt, q: Pt) => Math.hypot(p.x - q.x, p.y - q.y)

// Anteil der Nummern mit Stehleiter (eigener Zufall je Nummer; die übrigen Nummern bleiben dieselben Aufgaben mit zwei Teilen)
export const LEITER_SHARE = 0.25

// Maße im Raster (ein Schritt = a): Füße A (0, 0) und B (w, 0), Gelenk G (g, h), Seil waagrecht in Höhe r. Nur Höhen, bei denen
// die Enden des Seils und die Lasten auf Sechstel bzw. Viertel von a liegen (genaue Rechnung mit Brüchen). Die schmale Leiter
// (w = 4) hat nur zwei Stellen für Lasten und kommt darum seltener dran (sonst wiederholten sich ihre Formen zu oft)
const SIZES: readonly { readonly w: number; readonly h: number }[] = [
  { w: 4, h: 6 },
  { w: 5, h: 6 },
  { w: 5, h: 6 },
  { w: 6, h: 6 },
  { w: 6, h: 6 },
  { w: 6, h: 4 },
]

type Ladder = { readonly ls: LScene; readonly pgeo: PairGeo; readonly rope: number }

// Gestalt mit Lasten; null, wenn kein Platz für eine Last ist
function makeLadder(geo: Rng): Ladder | null {
  const { w, h } = geo.pick(SIZES)
  const gs: number[] = []
  for (let g = 2; g <= w - 2; g++) gs.push(g)
  const g = geo.pick(gs)
  const rs: number[] = []
  for (let r = 1; r <= h / 2; r++) rs.push(r)
  const r = geo.pick(rs)
  const top = P(g, h)
  const onLeg = (k: Side, y: number) => (k === 0 ? P((g * y) / h, y) : P(w - ((w - g) * y) / h, y))
  const C = onLeg(0, r)
  const D = onLeg(1, r)
  // Lasten an ganzen Schritten in x (ihre Hebelarme sind ganze Vielfache von a), mindestens a weg vom Ende des Seils
  const spots: { readonly part: Side; readonly at: Pt }[] = []
  for (let x = 1; x <= g - 1; x++) spots.push({ part: 0, at: P(x, (h * x) / g) })
  for (let x = g + 1; x <= w - 1; x++) spots.push({ part: 1, at: P(x, (h * (w - x)) / (w - g)) })
  const free = spots.filter((s) => dist(s.at, s.part === 0 ? C : D) >= 1 - 1e-9)
  if (free.length === 0) return null
  const first = geo.pick(free)
  const chosen = [first]
  if (geo.chance(0.4)) {
    const part = geo.chance(0.7) ? otherSide(first.part) : first.part
    const rest = free.filter((s) => s.part === part && s !== first && dist(s.at, first.at) >= 1 - 1e-9)
    if (rest.length > 0) chosen.push(geo.pick(rest))
  }
  const ks = geo.shuffle([1, 2, 3])
  const placed = chosen.map((s, i) => ({ ...s, k: ks[i] })).sort((p, q) => p.at.x - q.at.x)
  const loads: LLoad[] = placed.map((s) => ({ l: { kind: 'force', label: fLabel(s.k), at: s.at, mag: force('F', s.k), dir: axis(270) }, part: s.part }))
  const codes = placed.map((s) => `${s.part}F${s.k}@${s.at.x}`)
  const sups: LSup[] = [
    { s: { kind: 'los', name: 'A', at: P(0, 0), dir: axis(90) }, part: 0 },
    { s: { kind: 'los', name: 'B', at: P(w, 0), dir: axis(90) }, part: 1 },
  ]
  const tag = `w${w}g${g}h${h}r${r}`
  const ls: LScene = {
    plan: 'leiter',
    parts: [[[P(0, 0), top]], [[top, P(w, 0)]]],
    hinge: top,
    sups,
    loads,
    span: null,
    form: `tm-lager|5|${MEHRTEILIG_BLOCK}|leiter|${tag}|${codes.join(',')}`,
  }
  const pgeo = nameLeiter({
    plan: 'leiter',
    segs: ls.parts,
    discs: [null, null],
    joints: [
      { joint: jointOf('kontakt', P(0, 0), axisDir(90), deg(g, h), false, { surface: 'flat' }), part: 0 },
      { joint: jointOf('kontakt', P(w, 0), axisDir(90), deg(g - w, h), false, { surface: 'flat' }), part: 1 },
    ],
    links: [
      { kind: 'gelenk', at: top, name: 'G' },
      { kind: 'seil', a: C, b: D, names: ['C', 'D'] },
    ],
    placed: placed.map((s, i) => ({ load: { kind: 'force', name: fLabel(s.k), at: s.at, magnitude: s.k, dir: axisDir(270) }, part: s.part, code: codes[i] })),
    tag,
  })
  return { ls, pgeo, rope: r }
}

// ---------------------------------------------------------------- genau rechnen

// Seilkraft S: an jedem Schenkel an seinem Ende des Seils, zum anderen Schenkel hin (Zug)
function ropeUnknowns(pgeo: PairGeo): { readonly u: SUnknown; readonly part: Side }[] {
  const link = pgeo.links.find((l) => l.kind === 'seil')
  if (!link || link.kind !== 'seil') return []
  const end = (part: Side, at: Pt, anchor: Pt, name: string): { u: SUnknown; part: Side } => {
    const dir = axis(anchor.x > at.x ? 0 : 180)
    return { u: { kind: 'along', name: 'S', at, dir, support: { kind: 'seil', name, at, dir, anchor } }, part }
  }
  return [end(0, link.a, link.b, link.names[0]), end(1, link.b, link.a, link.names[1])]
}

// sechs Gleichungen (je Schenkel ΣF_x, ΣF_y, ΣM/a um den Ursprung) für fünf Unbekannte: ΣF_x am rechten Schenkel weggelassen
// und danach geprüft (zusammen mit ΣF_x am linken ist sie ΣF_x am Ganzen, von selbst erfüllt); null, wenn das nicht aufgeht
function solveLadder(lm: Omit<LModel, 'values'>): Map<string, Poly> | null {
  const zero = () => [ZERO, ZERO, ZERO, ZERO, ZERO, ZERO]
  const put = (col: Rational[], part: Side, c: readonly Rational[], s: Rational = ONE) => {
    for (let r = 0; r < 3; r++) col[3 * part + r] = ratAdd(col[3 * part + r], ratMul(c[r], s))
  }
  const cols: { readonly name: string; readonly col: Rational[] }[] = []
  for (const { u, part } of lm.sups) {
    const col = zero()
    put(col, part!, column(u))
    cols.push({ name: u.name, col })
  }
  const rope = zero()
  for (const { u, part } of lm.inner) put(rope, part, column(u))
  cols.push({ name: 'S', col: rope })
  for (const u of [lm.gx, lm.gy]) {
    const col = zero()
    put(col, lm.positive, column(u))
    put(col, otherSide(lm.positive), column(u), rat(-1))
    cols.push({ name: u.name, col })
  }
  const B: Poly[] = [ZERO_POLY, ZERO_POLY, ZERO_POLY, ZERO_POLY, ZERO_POLY, ZERO_POLY]
  for (const { l, part } of lm.ls.loads) {
    const a = act(FRAME0, l)
    const m = pAdd(pShift(pScale(a.fy, a.x), 1), pShift(pScale(a.fx, ratNeg(a.y)), 1), a.m)
    const k = part as Side
    B[3 * k] = pSub(B[3 * k], a.fx)
    B[3 * k + 1] = pSub(B[3 * k + 1], a.fy)
    B[3 * k + 2] = pSub(B[3 * k + 2], pShift(m, -1))
  }
  const rows = [0, 1, 2, 4, 5]
  const sol = gaussPoly(
    rows.map((r) => cols.map((c) => c.col[r])),
    rows.map((r) => B[r]),
  )
  if (!sol) return null
  const rest = pSub(B[3], pAdd(...cols.map((c, j) => pScale(sol[j], c.col[3]))))
  if (!pIsZero(rest)) return null
  return new Map(cols.map((c, i) => [c.name, sol[i]]))
}

// ---------------------------------------------------------------- Schritte

// offene Unbekannte einer Gleichung (Namen)
function openNames(lm: LModel, spec: EqSpec): string[] {
  const us = unknownsAtL(lm, spec.body).filter(({ u }) => (spec.kind === 'M' ? u.kind === 'm' || unknownTerms(FRAME0, u, spec.about.at).length > 0 : !isZero(compOf(u, spec.kind))))
  return [...new Set(us.map(({ u }) => u.name))]
}

// eigener Text zu tm-gelenk-am-ganzen: Der allgemeine sagt, am getrennten Teil blieben um G nur seine Lagerkräfte; am Schenkel
// steht aber auch S (Prüfung vom 05.12.2026)
const GELENK_AM_GANZEN: Explanation = {
  detailed: T`An der **ganzen** Leiter ist das Gelenk kein besonderer Punkt: Um $G$ haben dort beide Kräfte am Boden, $F_A$ und $F_B$, einen Hebelarm, also stehen zwei Unbekannte in der Gleichung. Dass das Gelenk kein Moment überträgt, nützt erst am **getrennten Schenkel**: Dort fallen die Gelenkkräfte um $G$ heraus, es bleiben die Kraft am Fuß und die Seilkraft $S$.`,
  short: 'Um $G$ an der ganzen Leiter stehen beide Kräfte am Boden.',
}

// Womit anfangen? An der ganzen Leiter um einen Fuß: Gelenk und Seil sind innen, es bleibt die Kraft am anderen Fuß
function startStep(lm: LModel, spec: MomentSpec, target: SUnknown, rng: Rng): GuidedStep | null {
  const ls = lm.ls
  const G: Point = { name: 'G', at: ls.hinge }
  const feet: Point[] = ls.sups.map((x) => ({ name: x.s.name, at: x.s.at }))
  const cands: EqSpec[] = [
    ...[...feet, G].map((about): EqSpec => ({ body: 'ganz', kind: 'M', about })),
    { body: 'ganz', kind: 'y' },
    { body: 'ganz', kind: 'x' },
    ...([0, 1] as const).flatMap((k): EqSpec[] => [
      { body: k, kind: 'M', about: G },
      { body: k, kind: 'M', about: feet[k] },
    ]),
  ]
  const special: Wrong[] = []
  const general: Wrong[] = []
  for (const c of cands) {
    if (c.body === spec.body && c.kind === 'M' && c.about.name === spec.about.name) continue
    const open = openNames(lm, c)
    const has = open.includes(target.name)
    if (has && open.length === 1) continue
    const inBody = unknownsAtL(lm, c.body).some(({ u }) => u.name === target.name)
    if (c.kind === 'M' && c.body === 'ganz' && c.about.name === 'G') {
      if (has) special.push({ content: eqLabel(c), rule: 'tm-gelenk-am-ganzen', why: GELENK_AM_GANZEN })
    } else if (has) general.push({ content: eqLabel(c), rule: 'tm-zwei-unbekannte' })
    else if (inBody && c.kind === 'M' && c.about.name === target.support.name) general.push({ content: eqLabel(c), rule: 'tm-faellt-heraus' })
    else if (inBody && c.kind !== 'M') general.push({ content: eqLabel(c), rule: 'tm-kommt-nicht-vor' })
  }
  const choices = options(rng, eqLabel(spec), [...special, ...rng.shuffle(general)])
  if (!choices) return null
  const p = spec.about.name
  return {
    id: 'start',
    title: 'Womit anfangen?',
    question: T`Mit welcher Gleichung bekommst du $${target.name}$ in einem Schritt?`,
    choices,
    hint: 'Gesucht ist eine Gleichung, in der nur diese eine Unbekannte steht. An der ganzen Leiter sind Gelenk und Seil innen: Ihre Kräfte heben sich auf.',
    explanation: {
      detailed: T`An der ganzen Leiter heben sich die Kräfte im Gelenk und im Seil auf, es bleiben die Kräfte an den Füßen. Um $${p}$ fällt $F_${p}$ heraus (sie geht durch $${p}$): In $${eqName(spec)}$ steht nur noch $${target.name}$.`,
      short: `${eqLabel(spec)}: nur $${target.name}$ bleibt.`,
    },
    established: T`\text{ganz:}\ ${eqName(spec)}`,
    cards: [CARD_MEHRTEILIG, CARD_LEITER],
  }
}

// Texte der Schritte für zwei Teile auf die Leiter übertragen: Schenkel statt Teil, Leiter statt Tragwerk, das Seil ist wie das
// Gelenk innen (der Reihe nach angewandt; der letzte Satz heißt erst nach den Wörtern davor so)
const LADDER_WORDS: readonly (readonly [RegExp, (m: string, g1?: string) => string])[] = [
  [/am ganzen Tragwerk/g, () => 'an der ganzen Leiter'],
  [/Am ganzen Tragwerk/g, () => 'An der ganzen Leiter'],
  [/am Tragwerk angreift/g, () => 'an der Leiter angreift'],
  [/(linken|rechten|getrennten) Teil\b/g, (_, g1) => `${g1} Schenkel`],
  [/den Teil, an dem/g, () => 'den Schenkel, an dem'],
  [/dieses Teils/g, () => 'dieses Schenkels'],
  [/die Gleichung am Teil\b/g, () => 'die Gleichung am Schenkel'],
  [/die Gelenkkräfte nicht \(sie heben sich auf\)/g, () => 'die Kräfte im Gelenk und im Seil nicht (sie heben sich auf)'],
  [/die Gelenkkräfte heben sich (am Ganzen )?auf/g,(_, g1) => `die Kräfte im Gelenk und im Seil heben sich ${g1 ?? ''}auf`],
  [/nur \*\*über das Gelenk\*\*, und das steckt schon in den Gelenkkräften/g, () => 'nur **über das Gelenk und das Seil**, und das steckt schon in den Gelenkkräften und in $S$'],
  [/An der ganzen Leiter hast du schon drei Gleichungen gerechnet; jede weitere dort folgt aus ihnen\./g, () => T`An der ganzen Leiter hast du schon alle Gleichungen benutzt ($\sum F_x = 0$ ist dort von selbst erfüllt).`],
]

const words = (text: string): string => LADDER_WORDS.reduce((t, [re, to]) => t.replace(re, to), text)

// Texte zu falschen Antworten: dazu der allgemeine Text zur vergessenen Kraft („alle Lasten … und alle Lagerkräfte“) mit den Kräften
// dieses Körpers; am Schenkel gehören Seil und Gelenk dazu, an der ganzen Leiter sind sie innen
const whyWords = (text: string, atLeg: boolean): string =>
  words(text).replace(/ und alle Lagerkräfte\. Geh das Bild/g, () =>
    atLeg ? ', die Kraft am Fuß, die Seilkraft $S$ und die Gelenkkräfte. Geh das Bild' : ' und die Kräfte an beiden Füßen (Gelenk und Seil sind innen). Geh das Bild',
  )

function ladderStep(s: GuidedStep, hint?: string, atLeg = false): GuidedStep {
  return {
    ...s,
    question: words(s.question),
    hint: hint ?? words(s.hint),
    explanation: { ...s.explanation, detailed: words(s.explanation.detailed), short: words(s.explanation.short) },
    choices: s.choices.map((c) => ({ ...c, content: words(c.content), ...(c.whyWrong ? { whyWrong: { detailed: whyWords(c.whyWrong.detailed, atLeg), short: words(c.whyWrong.short) } } : {}) })),
  }
}

// Bild der Aufgabe: Leiter mit Maßketten in a (Füße, Lasten, Gelenk; Höhe des Seils und des Gelenks)
function taskFigure(ls: LScene, scene: PairScene, rope: number): PlanarFigure {
  const fig = pairSceneFigure(scene)
  const xs = [...ls.sups.map((x) => x.s.at.x), ls.hinge.x, ...ls.loads.map((x) => (x.l.kind === 'force' ? x.l.at.x : 0))]
  const dimsX = sortedUnique(xs)
  const dimsY = sortedUnique([0, rope, ls.hinge.y])
  const labels = (vs: readonly number[]) => vs.slice(1).map((v, i) => lenText(Q(v - vs[i]), UNIT))
  return { ...fig, dimsX, dimsY, dimLabelsX: labels(dimsX), dimLabelsY: labels(dimsY) }
}

// ---------------------------------------------------------------- Aufgabe

export type LeiterLetterTask = GuidedTaskBase & {
  readonly statics: PlanarFigure
  readonly resultStatics: PlanarFigure
  readonly pairScene: PairScene
  // Szene mit Buchstaben: Schenkel, Gelenk, Füße als Loslager und Lasten
  readonly letterScene: LScene
  // Seilkraft je Schenkel (an seinem Ende, zum anderen hin)
  readonly rope: readonly { readonly u: SUnknown; readonly part: Side }[]
  readonly positive: Side
  readonly values: ReadonlyMap<string, Poly>
  readonly blocks: readonly string[]
  readonly form: string
  readonly answers: readonly LetterAnswer[]
  readonly letters: readonly Letter[]
}

function attempt(ref: TaskRef, ladder: Ladder, rng: Rng): LeiterLetterTask | null {
  const { ls, pgeo } = ladder
  const scene = pairSceneOf(rng, pgeo, () => ls.form)
  if (!scene) return null
  const positive = scene.positive as Side
  const sups: LUnknown[] = ls.sups.map((x) => ({ u: { kind: 'along', name: `F_${x.s.name}`, at: x.s.at, support: x.s, dir: axis(90) }, part: x.part }))
  const hingeSup = { kind: 'fest', name: 'G', at: ls.hinge } as const
  const gx: SUnknown = { kind: 'fx', name: 'F_{Gx}', at: ls.hinge, support: hingeSup }
  const gy: SUnknown = { kind: 'fy', name: 'F_{Gy}', at: ls.hinge, support: hingeSup }
  const inner = ropeUnknowns(pgeo)
  const base = { ls, positive, sups, inner, gx, gy }
  const values = solveLadder(base)
  if (!values) return null
  // Gegenprobe mit dem Freischneiden der Stehleiter (Zahlen, Gelenkkräfte dort positiv am linken Schenkel)
  const num = solvePair(pgeo.joints, pgeo.links, pgeo.placed)
  if (!num) return null
  num.unknowns.forEach((u, i) => {
    const sign = (u.name === 'F_{Gx}' || u.name === 'F_{Gy}') && positive === 1 ? -1 : 1
    const v = values.get(u.name)
    if (!v || Math.abs(pValue(v, ENV1) - sign * num.values[i]) > 1e-6) throw new Error(`Leiter: Buchstaben und Zahlen passen nicht: ${u.name}`)
  })
  // lesbare Terme, keine Kraft null; Füße drücken, das Seil zieht bei allen Werten der Buchstaben
  for (const v of values.values()) if (!tidy(v) || pIsZero(v)) return null
  for (const name of ['F_A', 'F_B', 'S']) if (!values.get(name)!.every((m) => ratSign(m.coef) > 0)) return null
  const lm: LModel = { ...base, values }

  const steps: GuidedStep[] = []
  const answers: LetterAnswer[] = []
  const index = new Map<string, number>()
  const known = new Map<string, Poly>()
  const used: EqSpec[] = []
  const answer = (u: SUnknown, a: LetterAnswer, deps: readonly Dep[]) => {
    const follow = deps.flatMap((d) => {
      const i = index.get(d.name)
      return i === undefined || isZero(d.slope) ? [] : [{ from: i, slope: d.slope, ...(d.pow !== 0 ? { pow: d.pow } : {}) }]
    })
    index.set(u.name, answers.length)
    answers.push({ ...a, ...(follow.length > 0 ? { follow } : {}) })
    known.set(u.name, a.value)
  }

  // Schenkel, an dem S und die Gelenkkräfte gerechnet werden: der, an dem die Gelenkkräfte gegengleich wirken
  const k = otherSide(positive)
  // erst die Kraft an einem Fuß aus den Momenten um den anderen
  const first = rng.chance(0.5) ? 0 : 1
  const target = sups[first].u
  const other = sups[otherSide(first as Side)].u
  const spec1: MomentSpec = { body: 'ganz', kind: 'M', about: { name: other.support.name, at: other.at } }

  steps.push(wholeStep(rng, scene))
  const start = startStep(lm, spec1, target, rng)
  if (!start) return null
  steps.push(ladderStep({ ...start, cards: [...start.cards, CARD_BUCHSTABEN] }))
  const m1 = momentSteps(lm, spec1, target, known, rng, 1)
  if (!m1) return null
  steps.push(...m1.steps.map((s) => ladderStep(s)))
  answer(target, m1.answer, m1.deps)
  used.push(spec1)

  const ey = sumEqL(lm, 'ganz', 'y', other, known)
  const vy = solveSum(ey)
  if (!pEq(vy, values.get(other.name)!)) throw new Error('Leiter: Summe passt nicht')
  const sy = sumStep(ey, 'y', rng)
  if (!sy) return null
  steps.push(ladderStep(sy.step))
  answer(other, answerOf(other.name, vy, 'force', sy.wrongs), sumDeps(ey))
  used.push({ body: 'ganz', kind: 'y' })
  const last = steps[steps.length - 1]
  const est = last.established === undefined ? [] : Array.isArray(last.established) ? last.established : [last.established as string]
  steps[steps.length - 1] = { ...last, established: [...est, T`\text{ganz:}\ \sum F_x = 0\ \text{von selbst erfüllt}`] }

  steps.push(partStep(rng, scene, k))
  const rope = inner.find((x) => x.part === k)!.u
  const spec2: MomentSpec = { body: k, kind: 'M', about: { name: 'G', at: ls.hinge } }
  const m2 = momentSteps(lm, spec2, rope, known, rng, 2)
  if (!m2) return null
  const side = sideWord(k)
  steps.push(
    ...m2.steps.map((s, i) =>
      ladderStep(
        s,
        i === 0
          ? T`Am ${side} Schenkel zählen seine Lasten, die Kraft am Fuß und die Seilkraft $S$ (sie zieht zum anderen Schenkel hin); die Gelenkkräfte gehen durch $G$. Jeder Anteil mal seinem Hebelarm zu $G$, gegen den Uhrzeigersinn positiv. Die waagrechte Seilkraft hat als Hebelarm den Höhenunterschied zu $G$.`
          : undefined,
        true,
      ),
    ),
  )
  answer(rope, m2.answer, m2.deps)
  used.push(spec2)

  const hs = hingeStep(lm, k, known, rng)
  if (!hs) return null
  steps.push(ladderStep(hs.step, T`Am ${side} Schenkel zeigen die Gelenkkräfte entgegen den positiven Achsen: In den Summen stehen sie mit Minus. Dazu seine Lasten, die Kraft am Fuß und die Seilkraft $S$.`, true))
  for (const [e, w, u] of [
    [hs.ex, hs.wx, gx],
    [hs.ey, hs.wy, gy],
  ] as const) {
    const v = solveSum(e)
    if (!pEq(v, values.get(u.name)!)) throw new Error(`Leiter: Gelenkkraft passt nicht: ${u.name}`)
    answer(u, answerOf(u.name, v, 'force', w), sumDeps(e))
  }
  used.push({ body: k, kind: 'x' }, { body: k, kind: 'y' })
  const pr = probeStep(lm, used, rng)
  if (!pr) return null
  steps.push(ladderStep(pr, undefined, true))
  if (steps.some((s) => s.choices.length < 3)) return null

  const letters = lettersOf(ls)
  const given = [...letters.map((l) => `$${LETTER_TEX[l]}$`), '$a$']
  return {
    ref,
    instruction: 'Berechne die Kräfte an der Stehleiter allgemein (mit Buchstaben)',
    note: T`Stehleiter aus zwei Schenkeln, oben im Gelenk $G$ verbunden, dazwischen ein waagrechtes Seil von $C$ nach $D$. Der Boden ist glatt (ohne Reibung), das Gewicht der Leiter wird vernachlässigt. Gegeben: ${listText(given)}.`,
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    resultQuestion: T`Kräfte an der Stehleiter ($F_A$ und $F_B$ nach oben, $S$ als Zug; $F_{Gx}$ und $F_{Gy}$ am ${sideWord(positive)} Schenkel in positiver Achsrichtung, am anderen gegengleich)`,
    resultText: answers.map((a) => T`$${a.name} = ${pTex(a.value, UNIT)}$`).join(', '),
    statics: taskFigure(ls, scene, ladder.rope),
    resultStatics: pairSeparatedFigure(scene, true),
    pairScene: scene,
    letterScene: ls,
    rope: inner,
    positive,
    values,
    blocks: [MEHRTEILIG_BLOCK],
    form: ls.form,
    answers,
    letters,
  }
}


// Nummer der Stufe 5 mit dem Baustein „mehrteilig“: ein Teil davon (LEITER_SHARE, eigener Zufall je Nummer) ist eine Stehleiter
export function isLeiterRef(ref: TaskRef): boolean {
  const sb = seedBlock(ref.seed)
  if (ref.level !== 5 || sb?.block !== MEHRTEILIG_BLOCK) return false
  return createRng(`tm-lager5-leiter:${sb.s}`).chance(LEITER_SHARE)
}

const cache = new Map<string, LeiterLetterTask>()

export function buildLeiterLetterTask(ref: TaskRef): LeiterLetterTask {
  const key = `${ref.level}:${ref.seed}`
  const hit = cache.get(key)
  if (hit) return hit
  const s = seedBlock(ref.seed)?.s ?? ref.seed
  const base = `tm-lager5:leiter:${s}`
  for (let g = 0; g < 300; g++) {
    const ladder = makeLadder(createRng(`${base}:geo:${g}`))
    if (!ladder) continue
    const rng = createRng(`${base}:rng:${g}`)
    for (let i = 0; i < 4; i++) {
      const task = attempt(ref, ladder, rng)
      if (task) {
        if (cache.size > 200) cache.clear()
        cache.set(key, task)
        return task
      }
    }
  }
  throw new Error(`Keine Stehleiter mit Buchstaben für ${key}`)
}
