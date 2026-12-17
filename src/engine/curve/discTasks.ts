import { type GraphCurve, type GraphFigure, type GraphLine, type GraphPoint, type GraphView, sampleCurve, sampleXs } from '../analysis/graph.ts'
import type { GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { isZero, ratNeg } from '../rational.ts'
import { type Level, type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { formOfLatex } from '../tasks/variety.ts'
import { CURVE_CARD } from './curveErrorRules.ts'
import { type DCurv, type DInfl, type XVal, xv, yv } from './discCurv.ts'
import { type DEdges, type DGap, type DReason, type LimV, AT_LATEX, limLatex, limValueLatex } from './discEdges.ts'
import { type DGlobal, type DRange, type RInterval, extremaFacts, globalLatex, globalText, rangeLatex, rangeOf, rangeText } from './discRange.ts'
import { critFacts, discSketchStep } from './discSketch.ts'
import { type StackInput, discStack } from './discStack.ts'
import {
  type DCrit,
  type DFn,
  type DZero,
  type DiscFamily,
  type DiscShape,
  type Domain,
  type XPoint,
  DISC_FAMILIES,
  DISC_SHAPES,
  buildDiscShape,
  half,
  pointsText,
  qeFlip,
  qeLatex,
  xEq,
  xLatex,
  xNum,
  xr,
} from './discFns.ts'
import { type Art, type EVal, evNumber, listText } from './tangentFns.ts'
import { type Wrong, choiceStep, math, weighted } from './tangentSteps.ts'

// Kurvendiskussion mit e und ln in der Tätigkeit „Funktion untersuchen“ (M13 Schritt 8a-1, docs/PLAN-M13.md „Kurvendiskussion: so
// gebaut“): Definitionsbereich und Nullstellen, Monotonie und Extrema ($f'$ ausrechnen bzw. ab Stufe 4 nachweisen, $f'(x) = 0$,
// Vorzeichen von $f'$, Hoch- und Tiefpunkte). Nummern „diskussion.3-4711“: Funktion (e oder ln) und Fragen stehen je Nummer vorab fest
// (eigener Zufall, discPlan), damit das Ziehen die angekreuzten Bausteine berücksichtigen kann, ohne die Aufgabe zu bauen. Die
// Funktionen kommen aus discFns.ts, falsche Antworten aus den typischen Fehlern an genau dieser Stelle (curveErrorRules.ts).
// Seit Schritt 8a-2 auch das Randverhalten mit Begründung (discEdges.ts, „Randverhalten: so gebaut“), seit 8b-1 Krümmung und
// Wendepunkte (discCurv.ts, „Krümmung und Wendepunkte: so gebaut“), seit 8b-2a Wertemenge und globale Extrema (discRange.ts,
// „Wertemenge und globale Extrema: so gebaut“), seit 8b-2b die passende Skizze (discSketch.ts, „Skizze wählen bei e und ln: so gebaut“).

export const DISC_NUMBER = 'diskussion'
// seit 8a-2 auch „asymptoten“ (Randverhalten mit Begründung, discEdges.ts), seit 8b-1 „kruemmung“ (discCurv.ts), seit 8b-2a
// „wertemenge“ (Wertemenge und globale Extrema, discRange.ts), seit 8b-2b „skizze“ (passende Skizze aus vier, discSketch.ts)
export type DiscQuestion = 'luecken' | 'nullstellen' | 'asymptoten' | 'monotonie' | 'kruemmung' | 'wertemenge' | 'skizze'
export const DISC_QUESTIONS: readonly DiscQuestion[] = ['luecken', 'nullstellen', 'asymptoten', 'monotonie', 'kruemmung', 'wertemenge', 'skizze']
type SetId = 'N' | 'DN' | 'M' | 'NM' | 'DNM'
const SETS: Readonly<Record<SetId, readonly DiscQuestion[]>> = {
  N: ['nullstellen'],
  DN: ['luecken', 'nullstellen'],
  M: ['monotonie'],
  NM: ['nullstellen', 'monotonie'],
  DNM: ['luecken', 'nullstellen', 'monotonie'],
}
const EDGES_ONLY: readonly DiscQuestion[] = ['asymptoten']
const withEdges = (qs: readonly DiscQuestion[]): DiscQuestion[] => DISC_QUESTIONS.filter((q) => q === 'asymptoten' || qs.includes(q))
// Randverhalten (8a-2): Anteil der Nummern mit dieser Frage; bis Stufe 2 steht sie allein, ab Stufe 3 meist zu den anderen dazu
const EDGE_SHARE: Readonly<Record<Level, number>> = { 1: 0.25, 2: 0.25, 3: 0.3, 4: 0.45, 5: 0.45 }
const EDGE_ALONE = 0.2
// Stufe 1 und 2 ein Merkmal (Definitionsbereich nur mit den Nullstellen), ab Stufe 3 mehrere, ab Stufe 4 meist alles wie in der Klausur
const PLAN_WEIGHTS: Readonly<Record<Level, readonly (readonly [SetId, number])[]>> = {
  1: [['N', 2], ['DN', 2], ['M', 3]],
  2: [['N', 2], ['DN', 2], ['M', 3]],
  3: [['N', 1], ['DN', 2], ['M', 2], ['NM', 2], ['DNM', 1]],
  4: [['N', 1], ['DN', 1], ['M', 1], ['NM', 1], ['DNM', 4]],
  5: [['N', 1], ['DN', 1], ['M', 1], ['NM', 1], ['DNM', 4]],
}
// Krümmung (8b-1): Anteil der Nummern mit dieser Frage; bis Stufe 2 allein, ab Stufe 3 meist nach der Monotonie (wie in der Klausur)
const CURV_ONLY: readonly DiscQuestion[] = ['kruemmung']
const CURV_SHARE: Readonly<Record<Level, number>> = { 1: 0.25, 2: 0.25, 3: 0.3, 4: 0.4, 5: 0.45 }
const CURV_ALONE = 0.25
const withCurv = (qs: readonly DiscQuestion[]): DiscQuestion[] => [...qs, 'kruemmung']
// Wertemenge und globale Extrema (8b-2a): Anteil der Nummern mit dieser Frage; bis Stufe 2 allein, ab Stufe 3 meist nach der Monotonie
// (in der Klausur kommt sie nach Extrema und Krümmung)
const RANGE_ONLY: readonly DiscQuestion[] = ['wertemenge']
const RANGE_SHARE: Readonly<Record<Level, number>> = { 1: 0.25, 2: 0.25, 3: 0.3, 4: 0.35, 5: 0.4 }
const RANGE_ALONE = 0.25
const withRange = (qs: readonly DiscQuestion[]): DiscQuestion[] => [...qs, 'wertemenge']
const withMono = (qs: readonly DiscQuestion[]) => qs.includes('monotonie')
// Skizze (8b-2b): Anteil der Nummern mit dieser Frage; bis Stufe 2 allein, ab Stufe 3 auch zum Schluss einer Untersuchung mit
// Nullstellen, Randverhalten und Monotonie (wie in der Klausur)
const SKETCH_ONLY: readonly DiscQuestion[] = ['skizze']
const SKETCH_SHARE: Readonly<Record<Level, number>> = { 1: 0.2, 2: 0.2, 3: 0.25, 4: 0.3, 5: 0.3 }
const SKETCH_ALONE = 0.3
const withSketch = (qs: readonly DiscQuestion[]): DiscQuestion[] => [...qs, 'skizze']
const fullStudy = (qs: readonly DiscQuestion[]) => qs.includes('nullstellen') && qs.includes('asymptoten') && qs.includes('monotonie')
// Mengen von Fragen, die eine Nummer der Stufe fragen kann (für die Bausteine in tasks/blocks.ts)
export const discSetsAt = (level: Level): readonly (readonly DiscQuestion[])[] => {
  const base = PLAN_WEIGHTS[level].map(([id]) => SETS[id])
  const old = [...base, EDGES_ONLY, ...(level >= 3 ? base.map(withEdges) : [])]
  const curv = [...old, CURV_ONLY, ...(level >= 3 ? old.filter(withMono).map(withCurv) : [])]
  const range = [...curv, RANGE_ONLY, ...(level >= 3 ? curv.filter(withMono).map(withRange) : [])]
  return [...range, SKETCH_ONLY, ...(level >= 3 ? range.filter(fullStudy).map(withSketch) : [])]
}

export type DiscPlan = { readonly family: DiscFamily; readonly questions: readonly DiscQuestion[] }
// Funktion und Fragen einer Nummer, ohne die Aufgabe zu bauen (für das Ziehen mit den angekreuzten Bausteinen). Randverhalten,
// Krümmung, Wertemenge und Skizze ziehen danach eigens: Nummern ohne sie bauen dieselbe Aufgabe wie vor Schritt 8a-2, 8b-1, 8b-2a
// bzw. 8b-2b.
export function discPlan(level: Level, s: number): DiscPlan {
  const rng = createRng(`untersuchen-diskussion:${level}:${s}`)
  const family = rng.pick(DISC_FAMILIES)
  const base = SETS[weighted(rng, PLAN_WEIGHTS[level])]
  let questions: readonly DiscQuestion[] = rng.next() >= EDGE_SHARE[level] ? base : level <= 2 || rng.next() < EDGE_ALONE ? EDGES_ONLY : withEdges(base)
  if (rng.next() < CURV_SHARE[level]) {
    const alone = level <= 2 || !withMono(questions) || rng.next() < CURV_ALONE
    questions = alone ? CURV_ONLY : withCurv(questions)
  }
  if (rng.next() < RANGE_SHARE[level]) {
    const alone = level <= 2 || !withMono(questions) || rng.next() < RANGE_ALONE
    questions = alone ? RANGE_ONLY : withRange(questions)
  }
  if (rng.next() < SKETCH_SHARE[level]) {
    // ab Stufe 3 meist zum Schluss einer ganzen Untersuchung (fragt die Nummer weniger, dann Definitionsbereich, Nullstellen,
    // Randverhalten und Monotonie)
    const alone = level <= 2 || rng.next() < SKETCH_ALONE
    questions = alone ? SKETCH_ONLY : withSketch(fullStudy(questions) ? questions : withEdges(SETS.DNM))
  }
  return { family, questions }
}

export type DiscTask = GuidedTaskBase & {
  readonly form: string
  readonly functionLatex: string
  readonly fn: DFn
  readonly family: DiscFamily
  readonly questions: readonly DiscQuestion[]
}

// ---------------------------------------------------------------- Definitionsbereich und Nullstellen

export const DOMAIN_LATEX: Readonly<Record<Domain, string>> = {
  R: '\\mathbb{R}',
  pos: '\\left]0, \\infty\\right[',
  pos1: '\\left]0, 1\\right[ \\cup \\left]1, \\infty\\right[',
}

const wrongsOf = <T>(opts: readonly { readonly value: T; readonly rule: string }[], text: (v: T) => string, correct: string): Wrong[] =>
  opts.map((o) => ({ content: text(o.value), rule: o.rule })).filter((w) => w.content !== correct)

function domainStep(rng: Rng, fn: DFn): GuidedStep {
  const D = DOMAIN_LATEX[fn.domain]
  const text = (d: string) => math(`D_f = ${d}`)
  const correct = text(D)
  return choiceStep(rng, {
    id: 'definition',
    title: 'Definitionsbereich',
    question: 'Gib den Definitionsbereich $D_f$ an.',
    correct,
    wrongs: wrongsOf(fn.domWrongs, text, correct),
    hint:
      fn.family === 'efunktion'
        ? '$e$ hoch eine Zahl lässt sich für jede Zahl ausrechnen. Ausgeschlossen ist nur, wo ein Nenner $0$ wird.'
        : '$\\ln x$ gibt es nur für $x > 0$. Steht $\\ln x$ im Nenner, fehlt zusätzlich die Stelle mit $\\ln x = 0$.',
    explanation: { detailed: fn.domHow, short: correct },
    established: [`D_f = ${D}`],
    card: CURVE_CARD.diskBereich,
  })
}

const ORDER = ['', 'einfach', 'doppelt']
const sortZ = (zs: readonly DZero[]) => [...zs].sort((a, b) => xNum(a.x) - xNum(b.x))
export const discZerosText = (zs: readonly DZero[]): string =>
  zs.length === 0 ? 'keine Nullstellen' : listText(sortZ(zs).map((z) => `$x = ${xLatex(z.x)}$ (${ORDER[z.order]})`))
// Nullstellen für den Auftrag: „die Nullstelle $x = 1$ (einfach)“ bzw. „keine Nullstellen“
const zerosFacts = (zs: readonly DZero[]): string => (zs.length === 0 ? 'keine Nullstellen' : `die Nullstelle${zs.length > 1 ? 'n' : ''} ${discZerosText(zs)}`)
const zerosLatex = (zs: readonly DZero[]) =>
  zs.length === 0 ? '\\text{keine Nullstellen}' : `\\text{Nullstellen: } ${sortZ(zs).map((z) => `x = ${xLatex(z.x)}\\ (\\text{${ORDER[z.order]}})`).join(',\\ ')}`

function zerosStep(rng: Rng, fn: DFn, zeros: readonly DZero[]): GuidedStep {
  const correct = discZerosText(zeros)
  return choiceStep(rng, {
    id: 'nullstellen',
    title: 'Nullstellen',
    question: 'Gib alle Nullstellen von $f$ mit ihrer Ordnung an.',
    correct,
    wrongs: wrongsOf(fn.zeroWrongs, discZerosText, correct),
    hint: '$e$ hoch etwas ist nie $0$. Ein Produkt ist $0$, wenn ein Faktor $0$ ist, ein Bruch, wenn sein Zähler $0$ ist. $\\ln x = c$ heißt $x = e^{c}$, und nur Stellen aus $D_f$ zählen.',
    explanation: { detailed: fn.zeroHow, short: correct },
    established: [zerosLatex(zeros)],
    card: CURVE_CARD.diskBereich,
  })
}

// ---------------------------------------------------------------- Ableitung und Stellen

function derivStep(rng: Rng, fn: DFn, level: Level): GuidedStep {
  const proof = level >= 4
  const text = (s: string) => math(`f'(x) = ${s}`)
  const correct = text(fn.ansatz)
  return choiceStep(rng, {
    id: 'ableitung',
    title: proof ? '$f\'$ nachweisen' : 'Ableitung',
    question: proof ? `Welcher Ansatz führt zu $f'(x) = ${fn.dLatex}$?` : 'Leite $f$ ab. Welcher Ansatz stimmt?',
    correct,
    wrongs: wrongsOf(fn.ansatzWrongs, text, correct),
    hint: fn.dHint,
    explanation: { detailed: fn.dHow, short: math(`f'(x) = ${fn.dLatex}`) },
    established: [`f'(x) = ${fn.dLatex}`],
    card: CURVE_CARD.diskAbleiten,
  })
}

const critXs = (fn: DFn) => fn.crit.map((c) => c.x)

function solveStep(rng: Rng, fn: DFn): GuidedStep {
  const correct = pointsText(critXs(fn))
  return choiceStep(rng, {
    id: 'stellen',
    title: 'Stellen mit $f\'(x) = 0$',
    question: 'Für welche $x$ ist $f\'(x) = 0$?',
    correct,
    wrongs: wrongsOf(fn.solveWrongs, pointsText, correct),
    hint: 'Ein Produkt ist $0$, wenn ein Faktor $0$ ist, ein Bruch, wenn sein Zähler $0$ ist. $e$ hoch etwas ist nie $0$, und $\\ln x = c$ heißt $x = e^{c}$.',
    explanation: { detailed: fn.solveHow, short: correct },
    established: [fn.crit.length === 0 ? '\\text{keine Stelle}' : fn.crit.map((c) => `x = ${xLatex(c.x)}`).join(',\\quad ')],
    card: CURVE_CARD.diskMonotonie,
  })
}

// ---------------------------------------------------------------- Monotonie

type Cut = { readonly x: XPoint; readonly kind: 'crit' | 'gap' }
// Stücke zwischen den Schnitten (Stellen mit f' = 0, Lücke bei 1) mit Richtung: 1 steigend, −1 fallend
export type Mono = { readonly start: XPoint | null; readonly cuts: readonly Cut[]; readonly dirs: readonly number[] }
type Piece = { readonly lo: XPoint | null; readonly hi: XPoint | null; readonly loClosed: boolean; readonly hiClosed: boolean; readonly dir: number }

export function monoOf(fn: DFn): Mono {
  const cuts: Cut[] = [...fn.crit.map((c): Cut => ({ x: c.x, kind: 'crit' })), ...(fn.domain === 'pos1' ? [{ x: xr(1), kind: 'gap' as const }] : [])].sort((a, b) => xNum(a.x) - xNum(b.x))
  const start = fn.domain === 'R' ? null : xr(0)
  const bounds = [start === null ? -Infinity : 0, ...cuts.map((c) => xNum(c.x)), Infinity]
  const dirs = bounds.slice(0, -1).map((lo, i) => {
    const hi = bounds[i + 1]
    const t = lo === -Infinity ? (hi === Infinity ? 0 : hi - 1) : hi === Infinity ? lo + 1 : (lo + hi) / 2
    return Math.sign(fn.dValue(t))
  })
  return { start, cuts, dirs }
}

// Stücke mit gleicher Richtung über eine Stelle mit f' = 0 hinweg (Sattelpunkt) zusammengefasst
export function piecesOf(m: Mono): Piece[] {
  const out: Piece[] = []
  m.dirs.forEach((dir, i) => {
    const lo = i === 0 ? m.start : m.cuts[i - 1].x
    const hi = i < m.cuts.length ? m.cuts[i].x : null
    const loClosed = i > 0 && m.cuts[i - 1].kind === 'crit'
    const hiClosed = i < m.cuts.length && m.cuts[i].kind === 'crit'
    const prev = out.at(-1)
    if (prev && prev.dir === dir && prev.hiClosed && loClosed) out[out.length - 1] = { ...prev, hi, hiClosed }
    else out.push({ lo, hi, loClosed, hiClosed, dir })
  })
  return out
}

const boundLatex = (p: XPoint | null, side: 'lo' | 'hi') => (p === null ? (side === 'lo' ? '-\\infty' : '\\infty') : xLatex(p))
function intervalLatex(p: Piece, domain: Domain): string {
  if (p.lo === null && p.hi === null) return '\\mathbb{R}'
  if (domain === 'pos' && p.lo && isZero(p.lo.r) && p.hi === null) return DOMAIN_LATEX.pos
  return `\\left${p.loClosed ? '[' : ']'}${boundLatex(p.lo, 'lo')}, ${boundLatex(p.hi, 'hi')}\\right${p.hiClosed ? ']' : '['}`
}
const DIR_WORD = (dir: number) => (dir > 0 ? 'steigend' : 'fallend')
// „streng monoton steigend auf $(-\infty, -1]$, streng monoton fallend auf $[-1, \infty)$“
export function monoText(ps: readonly Piece[], domain: Domain): string {
  const groups = new Map<number, string[]>()
  for (const p of ps) groups.set(p.dir, [...(groups.get(p.dir) ?? []), `$${intervalLatex(p, domain)}$`])
  return [...groups].map(([dir, ivs]) => `streng monoton ${DIR_WORD(dir)} auf ${ivs.join(' und auf ')}`).join(', ')
}
// je Richtung eine Zeile (eine Zeile mit beiden ragte am Handy heraus)
function monoLatex(ps: readonly Piece[], domain: Domain): string[] {
  const groups = new Map<number, string[]>()
  for (const p of ps) groups.set(p.dir, [...(groups.get(p.dir) ?? []), intervalLatex(p, domain)])
  return [...groups].map(([dir, ivs]) => `\\text{${DIR_WORD(dir)} auf } ${ivs.join('\\text{ und }')}`)
}

// typische Fehler: Richtungen vertauscht, Stellen mit falschem Vorzeichen bzw. ln x = m als x = m, Rand von D_f übersehen,
// Vorzeichenwechsel bei x = 0 aus e^{kx}, Richtungswechsel am Sattelpunkt
export function monoWrongs(fn: DFn, m: Mono): { readonly mono: Mono; readonly rule: string }[] {
  const out: { mono: Mono; rule: string }[] = [{ mono: { ...m, dirs: m.dirs.map((d) => -d) }, rule: 'unt-disk-mono-swapped' }]
  const moved = (f: (x: XPoint) => XPoint | null, rule: string) => {
    const cuts = m.cuts.map((c) => (c.kind === 'crit' ? { ...c, x: f(c.x) } : c))
    if (cuts.some((c) => c.x === null)) return
    const xs = cuts.map((c) => xNum(c.x!))
    const low = fn.domain === 'R' ? -Infinity : 0
    if (xs.some((x, i) => x <= (i === 0 ? low : xs[i - 1]) + 1e-9) || cuts.every((c, i) => xEq(c.x!, m.cuts[i].x))) return
    out.push({ mono: { ...m, cuts: cuts as Cut[] }, rule })
  }
  if (fn.family === 'efunktion') {
    moved((x) => (x.q === 0 ? xr(ratNeg(x.r)) : null), 'unt-root-sign')
    // e^{kx} wechselt angeblich bei x = 0 das Vorzeichen: Schnitt bei 0, rechts davon alles umgedreht
    if (!m.cuts.some((c) => isZero(c.x.r))) {
      const i = m.cuts.filter((c) => xNum(c.x) < 0).length
      out.push({ mono: { start: m.start, cuts: [...m.cuts.slice(0, i), { x: xr(0), kind: 'crit' }, ...m.cuts.slice(i)], dirs: [...m.dirs.slice(0, i + 1), ...m.dirs.slice(i).map((d) => -d)] }, rule: 'unt-tan-exp-zero' })
    }
  } else {
    moved((x) => (x.q !== 0 && x.r.n === 1n && x.r.d === 1n ? xr(half(x.q)) : null), 'unt-disk-ln-solve')
    out.push({ mono: { ...m, start: null }, rule: 'unt-disk-mono-domain' })
    const gap = m.cuts.findIndex((c) => c.kind === 'gap')
    if (gap >= 0 && m.dirs[gap] === m.dirs[gap + 1]) out.push({ mono: { start: m.start, cuts: m.cuts.filter((_, i) => i !== gap), dirs: m.dirs.filter((_, i) => i !== gap) }, rule: 'unt-disk-mono-domain' })
  }
  // am Sattelpunkt die Richtung gewechselt
  m.cuts.forEach((c, i) => {
    if (c.kind === 'crit' && m.dirs[i] === m.dirs[i + 1]) out.push({ mono: { ...m, dirs: m.dirs.map((d, j) => (j <= i ? -d : d)) }, rule: 'unt-disk-mono-saddle' })
  })
  return out
}

function monoStep(rng: Rng, fn: DFn, m: Mono): GuidedStep {
  const correct = monoText(piecesOf(m), fn.domain)
  const wrongs: Wrong[] = monoWrongs(fn, m)
    .map((w) => ({ content: monoText(piecesOf(w.mono), fn.domain), rule: w.rule }))
    .filter((w) => w.content !== correct)
  const ps = piecesOf(m)
  const lines = ps.map((p) => `Auf $${intervalLatex(p, fn.domain)}$ ist $f'${p.dir > 0 ? ' > 0' : ' < 0'}$: $f$ ${p.dir > 0 ? 'steigt' : 'fällt'}.`)
  const saddle = fn.crit.some((c) => c.art === 'sattel') ? ' Am Sattelpunkt wechselt $f\'$ das Vorzeichen nicht, das Stück geht darüber hinweg.' : ''
  const gap = fn.domain === 'pos1' ? ' Bei $x = 1$ ist $f$ nicht definiert: Dort endet ein Stück, auch wenn die Richtung gleich bleibt.' : ''
  return choiceStep(rng, {
    id: 'monotonie',
    title: 'Monotonie',
    question: 'Auf welchen Intervallen ist $f$ streng monoton steigend bzw. fallend?',
    correct,
    wrongs,
    hint: '$f\' > 0$: $f$ steigt, $f\' < 0$: $f$ fällt. Teile $D_f$ an den Stellen mit $f\'(x) = 0$ (und an Lücken) und prüfe das Vorzeichen von $f\'$ in jedem Stück.',
    explanation: { detailed: `${fn.signHow} ${lines.join(' ')}${saddle}${gap} Die Stellen mit $f'(x) = 0$ gehören zu beiden Stücken.`, short: correct },
    established: monoLatex(ps, fn.domain),
    card: CURVE_CARD.diskMonotonie,
  })
}

// ---------------------------------------------------------------- Extrema

export const ART_NAME: Readonly<Record<Exclude<Art, 'sattel'>, string>> = { hoch: 'Hochpunkt', tief: 'Tiefpunkt' }
const ART_LETTER: Readonly<Record<Art, string>> = { hoch: 'H', tief: 'T', sattel: 'S' }
const pointLatex = (name: string, x: XPoint, y: EVal) => `${name}\\left(${xLatex(x)} \\mid ${qeLatex(y)}\\right)`
// Hoch-, Tief- oder Sattelpunkt (Stelle, Art, Höhe)
export type Ext = { readonly x: XPoint; readonly art: Art; readonly y: EVal }
export function extremaText(es: readonly Ext[]): string {
  const real = es.filter((e) => e.art !== 'sattel')
  const saddles = es.filter((e) => e.art === 'sattel')
  if (real.length === 0) return `keine Extrema${saddles.length > 0 ? ` (bei ${listText(saddles.map((s) => `$x = ${xLatex(s.x)}$`))} ein Sattelpunkt)` : ''}`
  return listText(real.map((e) => `${ART_NAME[e.art as 'hoch']} $${pointLatex(ART_LETTER[e.art], e.x, e.y)}$`))
}

// richtige Hoch-, Tief- und Sattelpunkte und die falschen Antworten mit ihren Punkten (für die Folgefehler der Klausuraufgabe 6);
// „keine Extrema“ ohne den Satz zu Sattelpunkten
export const extremaOf = (fn: DFn): Ext[] => fn.crit.map((c) => ({ x: c.x, art: c.art, y: c.y }))
export function extremaVariants(fn: DFn): { readonly content: string; readonly exts: readonly Ext[]; readonly rule: string }[] {
  const es = extremaOf(fn)
  const correct = extremaText(es)
  const out: { content: string; exts: readonly Ext[]; rule: string }[] = []
  const add = (list: readonly Ext[], rule: string) => {
    const t = extremaText(list)
    if (t !== correct) out.push({ content: t, exts: list, rule })
  }
  const real = es.some((e) => e.art !== 'sattel')
  if (real) {
    add(es.map((e) => ({ ...e, art: e.art === 'hoch' ? 'tief' : e.art === 'tief' ? 'hoch' : e.art })), 'unt-tan-art-swapped')
    add(es.map((e) => ({ ...e, y: [] })), 'unt-disk-height-derivative')
    add(es.map((e) => ({ ...e, y: qeFlip(e.y) })), 'unt-disk-height-exp')
    if (fn.family === 'lnfunktion') add(es.map((e) => (e.x.q !== 0 ? { ...e, x: xr(half(e.x.q)) } : e)), 'unt-disk-ln-solve')
    const none = es.map((e) => ({ ...e, art: 'sattel' as const }))
    out.push({ content: extremaText(none).replace(/ \(bei .*\)$/, ''), exts: none, rule: 'unt-tan-art-none' })
  }
  es.forEach((e, i) => {
    if (e.art === 'sattel') for (const art of ['tief', 'hoch'] as const) add(es.map((f, j) => (j === i ? { ...f, art } : f)), 'unt-tan-art-saddle')
  })
  return out
}

function extremaStep(rng: Rng, fn: DFn): GuidedStep {
  const es = extremaOf(fn)
  const correct = extremaText(es)
  const wrongs: Wrong[] = extremaVariants(fn).map((v) => ({ content: v.content, rule: v.rule }))
  const lines = es.map((e) => {
    if (e.art === 'sattel') return `Bei $x = ${xLatex(e.x)}$ wechselt $f'$ das Vorzeichen nicht: Sattelpunkt, kein Extremum.`
    return `Bei $x = ${xLatex(e.x)}$ wechselt $f'$ von ${e.art === 'hoch' ? '$+$ nach $-$: Hochpunkt' : '$-$ nach $+$: Tiefpunkt'}, Höhe $f\\left(${xLatex(e.x)}\\right) = ${qeLatex(e.y)}$.`
  })
  return choiceStep(rng, {
    id: 'extrema',
    title: 'Extrema',
    question: 'Bestimme Art und Lage der Extrema.',
    correct,
    wrongs,
    hint: 'Wechselt $f\'$ von $+$ nach $-$, liegt ein Hochpunkt vor, von $-$ nach $+$ ein Tiefpunkt, ohne Wechsel keiner. Die Höhe ist $f(x_0)$: in $f$ einsetzen, nicht in $f\'$.',
    explanation: { detailed: lines.join(' '), short: correct },
    established: es.map((e) => (e.art === 'sattel' ? `x = ${xLatex(e.x)}\\colon\\ \\text{Sattelpunkt}` : `${pointLatex(ART_LETTER[e.art], e.x, e.y)}\\colon\\ \\text{${ART_NAME[e.art as 'hoch']}}`)),
    card: CURVE_CARD.diskMonotonie,
  })
}

// ---------------------------------------------------------------- Randverhalten (Schritt 8a-2)

// zwei Grenzwerte als zwei Formeln, damit die Zeile am Handy zwischen ihnen umbrechen kann; jede in Klammern, sonst bricht KaTeX
// nach dem Gleichheitszeichen um
const braced = (latex: string) => '$' + '{' + latex + '}' + '$'
export const pairContent = (e: DEdges, v: readonly [LimV, LimV]) => `${braced(limLatex(e.left.at, v[0]))} und ${braced(limLatex(e.right.at, v[1]))}`
const pairLatex = (e: DEdges) => `${limLatex(e.left.at, e.left.value)},\\quad ${limLatex(e.right.at, e.right.value)}`
const gapContent = (v: readonly [LimV, LimV]) => `${braced(`\\lim_{x \\to 1^{-}} f(x) = ${limValueLatex(v[0])}`)} und ${braced(`\\lim_{x \\to 1^{+}} f(x) = ${limValueLatex(v[1])}`)}`
const gapLatex = (g: DGap) => `\\lim_{x \\to 1^{-}} f(x) = ${limValueLatex(g.left)},\\quad \\lim_{x \\to 1^{+}} f(x) = ${limValueLatex(g.right)}`

// Falsche Paare wie in analysis/edges.ts: derselbe Fehler an beiden Rändern, an denen er vorkommt, und an je einem allein (mit den
// Werten für die Folgefehler der Klausuraufgabe 6)
export function pairVariants(e: DEdges): { readonly value: readonly [LimV, LimV]; readonly rule: string }[] {
  const correct = [e.left.value, e.right.value] as const
  const out: { value: readonly [LimV, LimV]; rule: string }[] = []
  const push = (a: LimV, b: LimV, rule: string) => {
    if (a !== correct[0] || b !== correct[1]) out.push({ value: [a, b], rule })
  }
  for (const rule of new Set([...e.left.faults, ...e.right.faults].map((f) => f.rule))) {
    const fa = e.left.faults.find((f) => f.rule === rule)
    const fb = e.right.faults.find((f) => f.rule === rule)
    push(fa ? fa.value : correct[0], fb ? fb.value : correct[1], rule)
    if (fa && fb) {
      push(fa.value, correct[1], rule)
      push(correct[0], fb.value, rule)
    }
  }
  return out
}
const pairWrongs = (e: DEdges): Wrong[] => pairVariants(e).map((v) => ({ content: pairContent(e, v.value), rule: v.rule }))

// Asymptoten (LaTeX-Zeilen, kurz: Sie stehen auch im Ergebniskasten am Handy)
const asymptoteX = (x: number) => `\\text{Asymptote } x = ${x}`
export function edgeAsymptotes(e: DEdges): string[] {
  const out: string[] = []
  const flat = [e.left, e.right].filter((d) => d.at !== 'zero' && d.value === 0)
  if (flat.length > 0) out.push(`\\text{Asymptote } y = 0 \\text{ für } x \\to ${flat.length === 2 ? '\\pm\\infty' : AT_LATEX[flat[0].at]}`)
  if (e.left.at === 'zero' && !Number.isFinite(e.left.value)) out.push(asymptoteX(0))
  return out
}

const EDGE_HINT: Readonly<Record<DiscFamily, string>> = {
  efunktion: 'Schau zuerst, wohin jeder Teil geht: $e^{u} \\to \\infty$ für $u \\to \\infty$ und $e^{u} \\to 0$ für $u \\to -\\infty$. Steht dann $0 \\cdot \\infty$ da, setzt sich die e-Funktion gegen jede Potenz von $x$ durch.',
  lnfunktion: 'Schau zuerst, wohin jeder Teil geht: $\\ln x \\to -\\infty$ für $x \\to 0^{+}$ und $\\ln x \\to \\infty$ für $x \\to \\infty$. Steht dann $0 \\cdot \\infty$ oder $\\frac{\\infty}{\\infty}$ da, setzt sich jede Potenz von $x$ gegen $\\ln x$ durch.',
}

function edgeStep(rng: Rng, fn: DFn, e: DEdges): GuidedStep {
  const correct = pairContent(e, [e.left.value, e.right.value])
  return choiceStep(rng, {
    id: 'rand',
    title: 'Grenzwerte an den Rändern',
    question: fn.domain === 'R' ? 'Wohin geht $f(x)$ für $x \\to -\\infty$ und für $x \\to \\infty$?' : 'Wohin geht $f(x)$ am linken Rand von $D_f$ ($x \\to 0^{+}$) und für $x \\to \\infty$?',
    correct,
    wrongs: pairWrongs(e),
    hint: EDGE_HINT[fn.family],
    explanation: { detailed: `${e.left.how} ${e.right.how}`, short: correct },
    established: [pairLatex(e), ...edgeAsymptotes(e)],
    card: CURVE_CARD.diskRand,
  })
}

function reasonStep(rng: Rng, r: DReason): GuidedStep {
  return choiceStep(rng, {
    id: 'begruendung',
    title: 'Begründung',
    question: `Warum ist $${limLatex(r.at, r.value)}$?`,
    correct: r.correct,
    wrongs: r.wrongs.map((w) => ({ content: w.value, rule: w.rule })),
    hint: r.hint ?? '$0 \\cdot \\infty$ und $\\frac{\\infty}{\\infty}$ sind unbestimmt: Es kommt darauf an, welcher Teil schneller wächst. Die e-Funktion wächst schneller als jede Potenz von $x$, jede Potenz von $x$ schneller als $\\ln x$.',
    explanation: { detailed: r.how, short: r.correct },
    established: [r.summary],
    card: CURVE_CARD.diskRand,
  })
}

function gapStep(rng: Rng, g: DGap): GuidedStep {
  const correct = gapContent([g.left, g.right])
  return choiceStep(rng, {
    id: 'luecke',
    title: 'Verhalten an der Lücke',
    question: 'Wohin geht $f(x)$ links und rechts der Lücke $x = 1$?',
    correct,
    wrongs: g.faults.map((f) => ({ content: gapContent(f.value), rule: f.rule })).filter((w) => w.content !== correct),
    hint: 'Der Zähler geht gegen eine Zahl, der Nenner $\\ln x$ gegen $0$: Der Bruch wird betragsmäßig riesig. Das Vorzeichen kommt aus Zähler und Nenner zusammen; $\\ln x$ ist links von $1$ negativ, rechts positiv.',
    explanation: { detailed: g.how, short: correct },
    established: [gapLatex(g), asymptoteX(1)],
    card: CURVE_CARD.diskRand,
  })
}

// ---------------------------------------------------------------- Krümmung und Wendepunkte (Schritt 8b-1)

// Stellen als Text: „$x = e^{2}$“, „$x = -\frac{\sqrt{2}}{2}$ und $x = \frac{\sqrt{2}}{2}$“; leer: „keine Stelle“
export const valsText = (xs: readonly XVal[]): string => (xs.length === 0 ? 'keine Stelle' : listText([...xs].sort((a, b) => a.num - b.num).map((p) => `$x = ${p.latex}$`)))

function deriv2Step(rng: Rng, fn: DFn, c: DCurv, level: Level): GuidedStep {
  const proof = level >= 4
  const text = (s: string) => math(`f''(x) = ${s}`)
  const correct = text(c.ansatz)
  return choiceStep(rng, {
    id: 'ableitung2',
    title: proof ? "$f''$ nachweisen" : 'Zweite Ableitung',
    question: proof ? `Welcher Ansatz führt von $f'(x) = ${fn.dLatex}$ zu $f''(x) = ${c.ddLatex}$?` : `Leite $f'(x) = ${fn.dLatex}$ noch einmal ab. Welcher Ansatz stimmt?`,
    correct,
    wrongs: wrongsOf(c.ansatzWrongs, text, correct),
    hint: c.ddHint,
    explanation: { detailed: c.ddHow, short: math(`f''(x) = ${c.ddLatex}`) },
    established: [`f''(x) = ${c.ddLatex}`],
    card: CURVE_CARD.diskAbleiten,
  })
}

// Stellen mit Vorzeichenwechsel von f' (Hoch- und Tiefpunkte; für den Fehler „f' statt f''“)
export const turnXs = (fn: DFn): XVal[] => fn.crit.filter((c) => c.art !== 'sattel').map((c) => xv(c.x))

function inflXsStep(rng: Rng, fn: DFn, c: DCurv): GuidedStep {
  const xs = c.zeros.map((z) => z.x)
  const correct = valsText(xs)
  const wrongs: Wrong[] = [...c.solveWrongs.map((o) => ({ content: valsText(o.value), rule: o.rule })), { content: valsText(fn.crit.map((cr) => xv(cr.x))), rule: 'unt-disk-curv-fprime' }].filter((w) => w.content !== correct)
  return choiceStep(rng, {
    id: 'wendestellen',
    title: "Stellen mit $f''(x) = 0$",
    question: "Für welche $x$ ist $f''(x) = 0$?",
    correct,
    wrongs,
    hint: 'Wie bei $f\'(x) = 0$: Ein Produkt ist $0$, wenn ein Faktor $0$ ist, ein Bruch, wenn sein Zähler $0$ ist. $e$ hoch etwas ist nie $0$, $\\ln x = c$ heißt $x = e^{c}$.',
    explanation: { detailed: c.solveHow, short: correct },
    established: [xs.length === 0 ? "\\text{keine Stelle mit } f''(x) = 0" : xs.map((x) => `x = ${x.latex}`).join(',\\quad ')],
    card: CURVE_CARD.diskKruemmung,
  })
}

// Stücke von D_f zwischen den Wendestellen (und der Lücke bei 1) mit Krümmung: 1 links, −1 rechts
export type CPart = { readonly lo: XVal | null; readonly hi: XVal | null; readonly loClosed: boolean; readonly hiClosed: boolean; readonly dir: number }
const ZERO_V: XVal = { latex: '0', num: 0 }
const ONE_V: XVal = { latex: '1', num: 1 }
// Stücke an den Schnitten (geschlossen an Wendestellen, offen an der Lücke); Richtung aus value in der Mitte jedes Stücks oder vorgegeben
function partsOf(fn: DFn, cuts: readonly XVal[], value: (x: number) => number, dirs?: readonly number[]): CPart[] {
  const all = [...cuts.map((x) => ({ x, closed: true })), ...(fn.domain === 'pos1' ? [{ x: ONE_V, closed: false }] : [])].sort((a, b) => a.x.num - b.x.num)
  const bounds = [fn.domain === 'R' ? null : { x: ZERO_V, closed: false }, ...all, null]
  return bounds.slice(0, -1).map((lo, i) => {
    const hi = bounds[i + 1]
    const [a, b] = [lo ? lo.x.num : -Infinity, hi ? hi.x.num : Infinity]
    const t = a === -Infinity ? (b === Infinity ? 0 : b - 1) : b === Infinity ? a + 1 : (a + b) / 2
    return { lo: lo?.x ?? null, hi: hi?.x ?? null, loClosed: lo?.closed ?? false, hiClosed: hi?.closed ?? false, dir: dirs ? dirs[i] : Math.sign(value(t)) }
  })
}
const partLatex = (p: CPart): string =>
  p.lo === null && p.hi === null ? '\\mathbb{R}' : `\\left${p.loClosed ? '[' : ']'}${p.lo ? p.lo.latex : '-\\infty'}, ${p.hi ? p.hi.latex : '\\infty'}\\right${p.hiClosed ? ']' : '['}`
const CURV_WORD = (dir: number) => (dir > 0 ? 'linksgekrümmt' : 'rechtsgekrümmt')
const groupParts = (ps: readonly CPart[]) => {
  const groups = new Map<number, string[]>()
  for (const p of ps) groups.set(p.dir, [...(groups.get(p.dir) ?? []), partLatex(p)])
  return [...groups]
}
// „linksgekrümmt auf $(-\infty, 1]$, rechtsgekrümmt auf $[1, \infty)$“
export const curvText = (ps: readonly CPart[]): string => groupParts(ps).map(([dir, ivs]) => `${CURV_WORD(dir)} auf ${ivs.map((iv) => `$${iv}$`).join(' und auf ')}`).join(', ')
// je Intervall eine Zeile, bei langen Grenzen wie ln(2 − √3) das Intervall in einer eigenen Zeile (sonst ragte es am Handy aus dem
// Ergebniskasten)
const LONG_INTERVAL = 40
const curvLatex = (ps: readonly CPart[]): string[] =>
  groupParts(ps).flatMap(([dir, ivs]) => ivs.flatMap((iv) => (iv.length > LONG_INTERVAL ? [`\\text{${CURV_WORD(dir)} auf}`, iv] : [`\\text{${CURV_WORD(dir)} auf } ${iv}`])))
export const curvPartsOf = (fn: DFn, c: DCurv): CPart[] => partsOf(fn, c.infl.map((p) => p.x), c.ddValue)

// typische Fehler: links und rechts vertauscht, f' statt f'', über den Rand von D_f hinaus, Vorzeichen von (ln x)³ übersehen (links der
// Lücke umgedreht), Wendestellen aus den falschen Lösungen von f''(x) = 0 mit derselben Krümmung (mit den Stücken für die Folgefehler
// der Klausuraufgabe 6)
export function curvVariants(fn: DFn, c: DCurv, ps: readonly CPart[]): { readonly parts: readonly CPart[]; readonly rule: string }[] {
  const out: { parts: readonly CPart[]; rule: string }[] = [
    { parts: ps.map((p) => ({ ...p, dir: -p.dir })), rule: 'unt-disk-curv-swapped' },
    { parts: partsOf(fn, turnXs(fn), fn.dValue), rule: 'unt-disk-curv-fprime' },
  ]
  if (fn.domain !== 'R') out.push({ parts: ps.map((p, i) => (i === 0 ? { ...p, lo: null, loClosed: false } : p)), rule: 'unt-disk-curv-domain' })
  if (fn.domain === 'pos1') out.push({ parts: ps.map((p) => (p.hi !== null && p.hi.num <= 1 ? { ...p, dir: -p.dir } : p)), rule: 'unt-disk-curv-gap' })
  const xs = c.infl.map((p) => p.x)
  const left = (vs: readonly XVal[]) => vs.filter((v) => v.num < 1).length
  for (const o of c.solveWrongs) {
    const moved = [...o.value].sort((a, b) => a.num - b.num)
    if (moved.length !== xs.length || moved.length === 0) continue
    if (moved.some((v, i) => (i > 0 && v.num <= moved[i - 1].num + 1e-9) || (fn.domain !== 'R' && v.num <= 0) || (fn.domain === 'pos1' && Math.abs(v.num - 1) < 1e-9))) continue
    if (fn.domain === 'pos1' && left(moved) !== left(xs)) continue
    out.push({ parts: partsOf(fn, moved, c.ddValue, ps.map((p) => p.dir)), rule: o.rule })
  }
  return out
}
const curvWrongs = (fn: DFn, c: DCurv, ps: readonly CPart[]): Wrong[] => curvVariants(fn, c, ps).map((w) => ({ content: curvText(w.parts), rule: w.rule }))

function curvStep(rng: Rng, fn: DFn, c: DCurv, ps: readonly CPart[]): GuidedStep {
  const correct = curvText(ps)
  const lines = ps.map((p) => `Auf $${partLatex(p)}$ ist $f''${p.dir > 0 ? ' > 0' : ' < 0'}$: $f$ ist ${CURV_WORD(p.dir)}.`)
  const gapIdx = ps.findIndex((p) => p.hi === ONE_V)
  const gap = gapIdx >= 0 && ps[gapIdx].dir !== ps[gapIdx + 1].dir ? ' Bei $x = 1$ wechselt die Krümmung auch, aber $1$ gehört nicht zu $D_f$: Dort ist kein Wendepunkt.' : ''
  const none = c.infl.length === 0 ? " $f''$ wechselt nirgends das Vorzeichen: Es gibt keine Wendepunkte." : ' Die Wendestellen selbst gehören zu beiden Stücken (dort ist $f\'\' = 0$).'
  return choiceStep(rng, {
    id: 'kruemmung',
    title: 'Krümmung',
    question: 'Auf welchen Intervallen ist $f$ linksgekrümmt bzw. rechtsgekrümmt?',
    correct,
    wrongs: curvWrongs(fn, c, ps).filter((w) => w.content !== correct),
    hint: "$f'' > 0$: $f$ ist linksgekrümmt (eine Linkskurve, wenn man den Graphen von links nach rechts entlangfährt), $f'' < 0$: rechtsgekrümmt. Teile $D_f$ an den Stellen mit $f''(x) = 0$ (und an Lücken) und prüfe das Vorzeichen von $f''$ in jedem Stück.",
    explanation: { detailed: `${c.signHow} ${lines.join(' ')}${gap}${none}`, short: correct },
    established: curvLatex(ps),
    card: CURVE_CARD.diskKruemmung,
  })
}

const inflName = (i: number, n: number) => (n === 1 ? 'W' : `W_{${i + 1}}`)
const inflPointLatex = (p: DInfl, name: string) => `${name}\\left(${p.x.latex} \\mid ${p.y.latex}\\right)`
// „Wendepunkt $W\left(e^{2} \mid \frac{e^{2}}{2}\right)$“, zwei mit W₁ und W₂
export function inflText(ps: readonly DInfl[]): string {
  if (ps.length === 0) return 'keine Wendepunkte'
  const s = [...ps].sort((a, b) => a.x.num - b.x.num)
  return `${s.length === 1 ? 'Wendepunkt' : 'Wendepunkte'} ${listText(s.map((p, i) => `$${inflPointLatex(p, inflName(i, s.length))}$`))}`
}
const inflLatex = (ps: readonly DInfl[]): string[] => ps.map((p, i) => `${inflPointLatex(p, inflName(i, ps.length))}\\colon\\ \\text{Wendepunkt}`)

function inflStep(rng: Rng, fn: DFn, c: DCurv): GuidedStep {
  const correct = inflText(c.infl)
  const wrongs: Wrong[] = [
    ...c.inflWrongs.map((o) => ({ content: inflText(o.value), rule: o.rule })),
    { content: inflText(c.infl.map((p) => ({ ...p, y: ZERO_V }))), rule: 'unt-disk-infl-height' },
    { content: inflText(fn.crit.map((cr) => ({ x: xv(cr.x), y: yv(cr.y) }))), rule: 'unt-disk-curv-fprime' },
  ].filter((w) => w.content !== correct)
  const lines = c.infl.map((p) => `Bei $x = ${p.x.latex}$ wechselt $f''$ das Vorzeichen: Wendepunkt, Höhe $f\\left(${p.x.latex}\\right) = ${p.y.latex}$.`)
  return choiceStep(rng, {
    id: 'wendepunkte',
    title: 'Wendepunkte',
    question: 'Bestimme die Wendepunkte von $f$.',
    correct,
    wrongs,
    hint: "Ein Wendepunkt liegt dort, wo $f''$ das Vorzeichen wechselt (die Krümmung wechselt). Die Höhe ist $f(x_0)$: in $f$ einsetzen, nicht in $f''$.",
    explanation: { detailed: lines.join(' '), short: correct },
    established: inflLatex(c.infl),
    card: CURVE_CARD.diskKruemmung,
  })
}

// ---------------------------------------------------------------- Wertemenge und globale Extrema (Schritt 8b-2a)

function globalStep(rng: Rng, r: DRange): GuidedStep {
  const correct = globalText(r.global)
  return choiceStep(rng, {
    id: 'global',
    title: 'Globale Extrema',
    question: 'Welche globalen Extrema hat $f$?',
    correct,
    wrongs: r.globalWrongs.map((w) => ({ content: globalText(w.value), rule: w.rule })),
    hint: 'Ein Hoch- oder Tiefpunkt ist zunächst nur lokal. Global ist er, wenn $f$ nirgends größer bzw. kleiner wird: Vergleiche seine Höhe mit den Grenzwerten an allen Rändern von $D_f$ (auch an Lücken). Einen Grenzwert erreicht $f$ am Rand selbst nie; als Wert zählt er nur, wenn $f$ ihn an einer anderen Stelle annimmt.',
    explanation: { detailed: r.globalHow, short: correct },
    established: globalLatex(r.global),
    card: CURVE_CARD.diskWertemenge,
  })
}

function rangeStep(rng: Rng, r: DRange): GuidedStep {
  const correct = rangeText(r.parts)
  return choiceStep(rng, {
    id: 'wertemenge',
    title: 'Wertemenge',
    question: 'Gib die Wertemenge $W_f$ an.',
    correct,
    wrongs: r.rangeWrongs.map((w) => ({ content: rangeText(w.value), rule: w.rule })),
    hint: 'Die Wertemenge reicht vom kleinsten bis zum größten Wert von $f$. Werte in Hoch- und Tiefpunkten nimmt $f$ an (Klammer nach innen). Einen Grenzwert an einem Rand erreicht $f$ dort nie (Klammer nach außen), außer $f$ nimmt ihn an einer anderen Stelle an, etwa in einem Tiefpunkt. Bei einer Lücke jedes Stück von $D_f$ für sich.',
    explanation: { detailed: r.rangeHow, short: correct },
    established: [`W_f = ${rangeLatex(r.parts)}`],
    card: CURVE_CARD.diskWertemenge,
  })
}

// Grenzwerte an allen Rändern als Text für den Auftrag (Stufe 1): „$\lim_{x \to -\infty} f(x) = -\infty$ und …“
const limitsFacts = (e: DEdges): string =>
  listText([limLatex(e.left.at, e.left.value), ...(e.gap ? [`\\lim_{x \\to 1^{-}} f(x) = ${limValueLatex(e.gap.left)}`, `\\lim_{x \\to 1^{+}} f(x) = ${limValueLatex(e.gap.right)}`] : []), limLatex(e.right.at, e.right.value)].map(braced))

// ---------------------------------------------------------------- Bild

// Breiten des zweiten Ausschnitts („Herauszoomen“) zur Auswahl, wenn sich die Kurve am rechten Rand nur langsam nähert (ln x gegen
// eine Potenz); bei ln x durch √x braucht es oft das 64-Fache
const WIDE = [16, 64, 256, 1024]

// Graph von f, beim Ergebnis: Nullstellen N, mit Monotonie die steigenden Stücke blau, die fallenden orange und Hoch- und Tiefpunkte.
// Mit Randverhalten (8a-2) die Asymptoten violett gestrichelt, ein Kringel, wo die Kurve auf einen Punkt zuläuft, der nicht dazugehört,
// und bei langsamer Annäherung „Herauszoomen“. Zahlen hier nur zum Zeichnen, die Beschriftungen kommen exakt aus der Aufgabe.
// zeros: null, wenn nicht nach Nullstellen gefragt ist. Mit Krümmung (8b-1) färbt sie die Kurve: linksgekrümmte Stücke blau,
// rechtsgekrümmte orange, dazu die Wendepunkte W.
// Mit der Wertemenge (8b-2a) liegt $W_f$ als blaugrüner Balken an der $y$-Achse (voller Punkt: Wert wird angenommen, leerer: nur
// angenähert), die Höhe der globalen Extrema gestrichelt bis zur Achse.
export type CurvPicture = { readonly parts: readonly CPart[]; readonly infl: readonly DInfl[] }
export type RangePicture = { readonly parts: readonly RInterval[]; readonly global: DGlobal }
export function discGraph(
  fn: DFn,
  zerosAsked: readonly DZero[] | null,
  crit: readonly DCrit[],
  mono: Mono | null,
  edges: DEdges | null = null,
  curv: CurvPicture | null = null,
  range: RangePicture | null = null,
  stackOf: Omit<StackInput, 'fn' | 'view'> | null = null,
): GraphFigure {
  const zeros = zerosAsked ?? []
  const infl = curv?.infl ?? []
  // Ausschnitt nach den gefragten Stellen; mit Randverhalten nach allen Nullstellen und Extremstellen, damit man sieht, wie die
  // Kurve zu den Rändern hinläuft
  // (mit Krümmung ebenso: sonst fehlte bei der Glocke ohne Monotonie oben die Spitze)
  const seen = edges || curv || range ? { zs: fn.zeros ?? [], cs: fn.crit } : { zs: zeros, cs: crit }
  const xs = [...seen.zs.map((z) => xNum(z.x)), ...seen.cs.map((c) => xNum(c.x)), ...infl.map((p) => p.x.num), ...(fn.domain === 'pos1' ? [1] : [])]
  let x0: number
  let x1: number
  if (fn.domain === 'R') {
    x0 = Math.min(0, ...xs) - 2.5
    x1 = Math.max(0, ...xs) + 2.5
    if (x1 - x0 < 6) {
      const mid = (x0 + x1) / 2
      x0 = mid - 3
      x1 = mid + 3
    }
  } else {
    x1 = Math.max(3, 1.6 * Math.max(1, ...xs))
    // mit Randverhalten etwas Platz links der y-Achse für die Asymptote x = 0 bzw. den Kringel bei (0 | 0), mit der Wertemenge
    // mehr für den Balken an der y-Achse
    x0 = range ? -0.08 * x1 : edges ? -0.05 * x1 : 0
  }
  const ys = [0, ...seen.cs.map((c) => evNumber(c.y)), ...infl.map((p) => p.y.num)]
  const [lo, hi] = [Math.min(...ys), Math.max(...ys)]
  const span = Math.max(1, hi - lo)
  // Höhe eines Ausschnitts aus den Werten darin, mit 0 und den Hoch- und Tiefpunkten
  const heightOf = (a: number, b: number): [number, number] => {
    const values = sampleXs(a, b)
      .map((x) => fn.value(x))
      .filter((y) => Number.isFinite(y))
      .sort((u, v) => u - v)
    const q = (t: number) => values[Math.min(values.length - 1, Math.max(0, Math.round(t * (values.length - 1))))] ?? 0
    const clamp = (v: number) => Math.min(hi + span, Math.max(lo - span, v))
    const pad = Math.max(0.3, 0.2 * span)
    return [Math.min(lo, clamp(q(0.1))) - pad, Math.max(hi, clamp(q(0.9))) + pad]
  }
  const [y0, y1] = heightOf(x0, x1)
  const views: GraphView[] = [{ x0, x1, y0, y1 }]
  if (edges?.slow) {
    // so weit hinaus, bis f am rechten Rand höchstens halb so weit von 0 weg ist (bzw. doppelt so weit beim Wachsen)
    const near = Math.abs(fn.value(x1))
    const far = (k: number) => Math.abs(fn.value(k * x1))
    const k = WIDE.find((w) => (edges.right.value === 0 ? far(w) <= 0.5 * near : far(w) >= 2 * near)) ?? WIDE[WIDE.length - 1]
    const [w0, w1] = heightOf(k * x0, k * x1)
    views.push({ x0: k * x0, x1: k * x1, y0: w0, y1: w1 })
  }
  const [X0, X1] = [Math.min(...views.map((v) => v.x0)), Math.max(...views.map((v) => v.x1))]
  const [Y0, Y1] = [Math.min(...views.map((v) => v.y0)), Math.max(...views.map((v) => v.y1))]
  const limit = 4 * Math.max(Math.abs(Y0), Math.abs(Y1))
  // Stützstellen; mit Randverhalten bei ln dicht an 0, beim Herauszoomen auch draußen
  const base = edges && fn.domain !== 'R' ? sampleXs(x0, x1, 0) : sampleXs(x0, x1)
  const samples = views.length > 1 ? [...new Set([...base, ...sampleXs(X0, X1)])].sort((a, b) => a - b) : base
  const poles = fn.domain === 'pos1' ? [1] : []
  const curves: GraphCurve[] = []
  // Stücke zum Färben: mit Krümmung nach f'', sonst mit Monotonie nach f'
  const band = curv
    ? { start: fn.domain === 'R' ? -Infinity : 0, cuts: curv.parts.slice(1).map((p) => p.lo!.num), dirs: curv.parts.map((p) => p.dir) }
    : mono
      ? { start: mono.start === null ? -Infinity : 0, cuts: mono.cuts.map((c) => xNum(c.x)), dirs: mono.dirs }
      : null
  if (band) {
    const bounds = [X0, ...band.cuts.filter((x) => x > X0 && x < X1), X1]
    const ms = [band.start, ...band.cuts]
    for (let i = 0; i + 1 < bounds.length; i++) {
      const [a, b] = [bounds[i], bounds[i + 1]]
      const mid = (a + b) / 2
      const k = ms.filter((v) => v < mid).length - 1
      const dir = band.dirs[Math.max(0, k)]
      const pts = [a, ...samples.filter((x) => x > a && x < b), b]
      // ohne Namen an der Kurve: Er stieß oft an H oder T, die Farben erklärt der Satz darunter
      curves.push({ color: dir > 0 ? 'a' : 'b', segments: sampleCurve(fn.expr, pts, limit, poles), expr: fn.expr })
    }
  } else curves.push({ color: 'a', segments: sampleCurve(fn.expr, samples, limit, poles), label: 'f', expr: fn.expr })
  const lines: GraphLine[] = poles.map((p) => ({ from: [p, Y0], to: [p, Y1], color: edges ? 'r' : 'muted', dashed: true }))
  const same = (a: number, b: number) => Math.abs(a - b) < 1e-9
  const points: GraphPoint[] = [
    // eine Nullstelle, die zugleich Hoch-, Tief- oder Wendepunkt ist, nur einmal (als H, T bzw. W); ein Sattelpunkt als S
    ...zeros.filter((z) => !crit.some((c) => xEq(c.x, z.x)) && !infl.some((p) => same(p.x.num, xNum(z.x)))).map((z): GraphPoint => ({ at: [xNum(z.x), 0], color: 'c', label: 'N' })),
    ...crit.map((c): GraphPoint => ({ at: [xNum(c.x), evNumber(c.y)], color: 'r', label: ART_LETTER[c.art] })),
    ...infl.filter((p) => !crit.some((c) => same(xNum(c.x), p.x.num))).map((p): GraphPoint => ({ at: [p.x.num, p.y.num], color: 'c', label: 'W' })),
  ].filter((p) => p.at[1] >= y0 && p.at[1] <= y1)
  const arts = crit.map((c) => c.art)
  const extra = arts.includes('hoch') || arts.includes('tief') ? ' An Hoch- und Tiefpunkten wechselt $f\'$ das Vorzeichen.' : arts.includes('sattel') ? ' Am Sattelpunkt ist $f\'= 0$, aber $f$ steigt bzw. fällt weiter.' : ''
  const sentences: string[] = []
  if (curv) {
    const turns = arts.includes('hoch') || arts.includes('tief') ? ' $H$ und $T$ sind Hoch- und Tiefpunkte.' : ''
    const gap = fn.domain === 'pos1' && curv.parts.some((p, i) => p.hi?.num === 1 && !p.hiClosed && curv.parts[i + 1]?.dir !== p.dir) ? ' Bei $x = 1$ wechselt die Krümmung ohne Wendepunkt (Lücke).' : ''
    sentences.push(`Blau: $f$ ist linksgekrümmt ($f'' > 0$), orange: rechtsgekrümmt ($f'' < 0$). ${infl.length > 0 ? 'In den Wendepunkten $W$ wechselt die Krümmung.' : '$f$ hat keine Wendepunkte.'}${gap}${turns}`)
  } else if (mono) sentences.push(`Blau: $f$ steigt ($f' > 0$), orange: $f$ fällt ($f' < 0$).${extra}`)
  else if (zeros.length > 0) sentences.push('Der Graph von $f$ mit den Nullstellen $N$.')
  else if (zerosAsked) sentences.push('Der Graph von $f$: Er schneidet die $x$-Achse nicht.')
  let zoomedCaption: string | undefined
  if (edges) {
    const marks = edgeMarks(fn, edges, xs, [X0, X1], [Y0, Y1])
    lines.push(...marks.lines)
    points.push(...marks.points)
    sentences.push(marks.caption)
    if (views.length > 1) {
      const v = edges.right.value
      zoomedCaption =
        v === 0
          ? 'Weit draußen sieht man es: Die Kurve kommt der $x$-Achse immer näher, obwohl $\\ln x$ selbst über alle Grenzen wächst. Nur langsamer als jede Potenz von $x$.'
          : `Weit draußen sieht man es: $f$ ${v > 0 ? 'wächst' : 'fällt'} immer weiter, langsamer als ${v > 0 ? '$x$' : '$-x$'}, aber über alle Grenzen.`
    }
  }
  if (range) {
    // bei ln knapp links neben der y-Achse: Auf ihr läge sonst der Kringel bei (0 | 0) mitten im Balken, obwohl 0 oft zu W_f gehört
    const marks = rangeMarks(range, points, [Y0, Y1], fn.domain === 'R' ? 0 : x0 / 2)
    lines.push(...marks.lines)
    points.push(...marks.points)
    sentences.push(marks.caption)
  }
  // f, f′ und f″ untereinander (8b-4) mit derselben x-Richtung wie der erste Ausschnitt
  const stack = stackOf ? discStack({ fn, view: views[0], ...stackOf }) : null
  return { curves, lines, points, views, caption: sentences.join(' '), ...(zoomedCaption ? { zoomedCaption, playLabel: 'Herauszoomen' } : {}), ...(stack ? { stack } : {}) }
}

// Wertemenge als Balken an der y-Achse (bei x = at) mit vollen bzw. leeren Punkten an den endlichen Grenzen (nicht doppelt zu einem
// Punkt, der schon dort liegt), die Höhe der globalen Extrema gestrichelt bis zum Balken, dazu der Satz unter dem Bild
function rangeMarks(r: RangePicture, have: readonly GraphPoint[], [Y0, Y1]: readonly [number, number], at: number) {
  const lines: GraphLine[] = []
  const points: GraphPoint[] = []
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-9
  for (const iv of r.parts) {
    const [a, b] = [Math.max(iv.lo.num, Y0), Math.min(iv.hi.num, Y1)]
    if (b > a) lines.push({ from: [at, a], to: [at, b], color: 'c', bar: true })
    for (const bd of [iv.lo, iv.hi])
      if (Number.isFinite(bd.num) && bd.num >= Y0 && bd.num <= Y1 && !have.some((p) => near(p.at[0], at) && near(p.at[1], bd.num))) points.push({ at: [at, bd.num], color: 'c', hollow: !bd.closed, bar: true })
  }
  const globals = [r.global.max, r.global.min].filter((g) => g !== null && g.x !== null)
  for (const g of globals) lines.push({ from: [xNum(g!.x!), g!.num], to: [at, g!.num], color: 'muted', dashed: true })
  const ends = r.parts.flatMap((iv) => [iv.lo, iv.hi]).filter((b) => Number.isFinite(b.num))
  const kinds = [ends.some((b) => b.closed) ? 'voller Punkt: Der Wert wird angenommen' : '', ends.some((b) => !b.closed) ? 'leerer Punkt: Die Kurve kommt ihm nur beliebig nahe' : ''].filter((k) => k !== '')
  const which = r.global.max && r.global.min ? 'der globalen Extrema' : r.global.max ? 'des globalen Maximums' : 'des globalen Minimums'
  const caption = `Blaugrün an der $y$-Achse: die Wertemenge $W_f = ${rangeLatex(r.parts)}$${kinds.length > 0 ? ` (${kinds.join('; ')})` : ''}.${globals.length > 0 ? ` Gestrichelt: die Höhe ${which}.` : ' $f$ hat keine globalen Extrema.'}`
  return { lines, points, caption }
}

// Asymptoten (violett gestrichelt) und Kringel an den Rändern, dazu der Satz unter dem Bild. xs: Stellen, an denen etwas passiert
function edgeMarks(fn: DFn, e: DEdges, xs: readonly number[], [X0, X1]: readonly [number, number], [Y0, Y1]: readonly [number, number]) {
  const lines: GraphLine[] = []
  const points: GraphPoint[] = []
  const said: string[] = []
  const flat = [e.left, e.right].filter((d) => d.at !== 'zero' && d.value === 0)
  if (flat.length === 2) lines.push({ from: [X0, 0], to: [X1, 0], color: 'r', dashed: true })
  else if (flat.length === 1) {
    // nur auf der Seite der Annäherung, ab der letzten Stelle, an der etwas passiert
    const mid = fn.domain === 'R' ? 0 : 1
    lines.push(flat[0].at === 'plus' ? { from: [Math.max(mid, ...xs), 0], to: [X1, 0], color: 'r', dashed: true } : { from: [X0, 0], to: [Math.min(mid, ...xs), 0], color: 'r', dashed: true })
  }
  if (flat.length > 0) said.push(`die $x$-Achse als waagrechte Asymptote für $x \\to ${flat.length === 2 ? '\\pm\\infty' : AT_LATEX[flat[0].at]}$`)
  if (e.left.at === 'zero') {
    if (Number.isFinite(e.left.value)) {
      points.push({ at: [0, 0], color: 'r', hollow: true })
      said.push('der Kringel bei $(0 \\mid 0)$: Dorthin läuft die Kurve, der Punkt selbst gehört nicht dazu')
    } else {
      lines.push({ from: [0, Y0], to: [0, Y1], color: 'r', dashed: true })
      said.push('die $y$-Achse als senkrechte Asymptote')
    }
  }
  if (e.gap) said.push('die Gerade $x = 1$ als senkrechte Asymptote')
  const limits = `An den Rändern: $f(x) \\to ${limValueLatex(e.left.value)}$ für $x \\to ${AT_LATEX[e.left.at]}$ und $f(x) \\to ${limValueLatex(e.right.value)}$ für $x \\to \\infty$.`
  return { lines, points, caption: said.length > 0 ? `${limits} Violett: ${listText(said)}.` : limits }
}

// ---------------------------------------------------------------- Aufgabe

// Formen je Stufe, wenn nach der Krümmung gefragt ist (8b-1; eigene Gewichte, weil (x² + bx + c)e^{±x} nur mit Sattelpunkt in Stufe 5
// und x(ln x − c) nur in Stufe 1 Wendestellen bzw. genug falsche Ansätze haben; diese Nummern sind neu, die alten bleiben)
const CURV_SHAPES: Readonly<Record<Level, Readonly<Record<DiscFamily, readonly (readonly [DiscShape, number])[]>>>> = {
  1: { efunktion: [['elin', 3], ['egauss', 1]], lnfunktion: [['lquot', 2], ['lpoly', 1], ['lsqrtlog', 1], ['lsqrt', 1], ['lxlog', 1]] },
  2: { efunktion: [['elin', 3], ['egauss', 1]], lnfunktion: [['lquot', 2], ['lpoly', 1], ['lsqrtlog', 1], ['lsqrt', 1]] },
  3: { efunktion: [['elin', 2], ['egauss', 2]], lnfunktion: [['lquot', 1], ['lpoly', 1], ['lsqrt', 1], ['lsqrtlog', 1]] },
  4: { efunktion: [['elin', 2], ['egauss', 1], ['elogi', 1]], lnfunktion: [['lquot', 1], ['lpoly', 1], ['lsqrt', 1], ['lsqrtlog', 1], ['lx2log', 1], ['linv', 1]] },
  5: { efunktion: [['equad', 3], ['egauss', 1], ['elogi', 1], ['elin', 1]], lnfunktion: [['lx2log', 2], ['linv', 2], ['lsqrt', 1], ['lsqrtlog', 1], ['lpoly', 1]] },
}

const sgn =(v: number) => (v > 0 ? 'p' : v < 0 ? 'm' : '0')

function buildDisc(rng: Rng, level: Level, fn: DFn, questions: readonly DiscQuestion[]): Omit<DiscTask, 'ref'> | null {
  const has = (q: DiscQuestion) => questions.includes(q)
  const steps: GuidedStep[] = []
  const result: string[] = []
  if (has('luecken')) {
    steps.push(domainStep(rng, fn))
    result.push(`D_f = ${DOMAIN_LATEX[fn.domain]}`)
  }
  let zeros: readonly DZero[] = []
  if (has('nullstellen')) {
    if (!fn.zeros) return null
    zeros = fn.zeros
    steps.push(zerosStep(rng, fn, zeros))
    result.push(zerosLatex(zeros))
  }
  // Randverhalten (8a-2): Grenzwerte an den äußeren Rändern, ab Stufe 2 die Begründung am Rand mit unbestimmter Form, bei x/ln x die Lücke
  const edges = has('asymptoten') ? fn.edges : null
  let reasoned = false
  if (edges) {
    steps.push(edgeStep(rng, fn, edges))
    result.push(pairLatex(edges))
    if (level >= 2 && edges.reason) {
      steps.push(reasonStep(rng, edges.reason))
      reasoned = true
    }
    if (edges.gap) {
      steps.push(gapStep(rng, edges.gap))
      result.push(gapLatex(edges.gap))
    }
    result.push(...edgeAsymptotes(edges), ...(edges.gap ? [asymptoteX(1)] : []))
  }
  let mono: Mono | null = null
  if (has('monotonie')) {
    if (fn.crit.length === 0) return null
    mono = monoOf(fn)
    if (level >= 2) steps.push(derivStep(rng, fn, level))
    steps.push(solveStep(rng, fn), monoStep(rng, fn, mono))
    steps.push(extremaStep(rng, fn))
    result.push(`f'(x) = ${fn.dLatex}`, ...monoLatex(piecesOf(mono), fn.domain))
    for (const c of fn.crit) result.push(c.art === 'sattel' ? `x = ${xLatex(c.x)}\\colon\\ \\text{Sattelpunkt}` : `${pointLatex(ART_LETTER[c.art], c.x, c.y)}\\colon\\ \\text{${ART_NAME[c.art as 'hoch']}}`)
  }
  // Krümmung und Wendepunkte (8b-1): f'' ab Stufe 2 (ab Stufe 4 nachweisen), Stellen mit f''(x) = 0, Krümmung, Wendepunkte
  const curv = has('kruemmung') ? fn.curv : null
  let parts: CPart[] = []
  if (has('kruemmung')) {
    if (!curv) return null
    parts = curvPartsOf(fn, curv)
    if (level >= 2) steps.push(deriv2Step(rng, fn, curv, level))
    steps.push(inflXsStep(rng, fn, curv), curvStep(rng, fn, curv, parts))
    if (curv.infl.length > 0) steps.push(inflStep(rng, fn, curv))
    result.push(`f''(x) = ${curv.ddLatex}`, ...curvLatex(parts), ...(curv.infl.length > 0 ? inflLatex(curv.infl) : ['\\text{keine Wendepunkte}']))
  }
  // Wertemenge und globale Extrema (8b-2a): Grenzwerte aus der Frage „asymptoten“, sonst ab Stufe 2 ein eigener Schritt (ohne
  // Begründung), in Stufe 1 im Auftrag; Hoch- und Tiefpunkte aus der Frage „monotonie“, sonst im Auftrag
  const range = has('wertemenge') ? rangeOf(fn) : null
  if (has('wertemenge') && !range) return null
  // Skizze (8b-2b): braucht die Nullstellen genau (im Auftrag, wenn nicht gefragt)
  const sketch = has('skizze')
  if (sketch && !fn.zeros) return null
  let ownLimits = false
  if ((range || sketch) && !edges && level >= 2) {
    ownLimits = true
    steps.push(edgeStep(rng, fn, fn.edges))
    result.push(pairLatex(fn.edges))
    if (fn.edges.gap) {
      steps.push(gapStep(rng, fn.edges.gap))
      result.push(gapLatex(fn.edges.gap))
    }
  }
  if (range) {
    steps.push(globalStep(rng, range), rangeStep(rng, range))
    result.push(...globalLatex(range.global), `W_f = ${rangeLatex(range.parts)}`)
  }
  // Skizze zum Schluss (8b-2b): vier Skizzen, drei mit je einem typischen Fehler; ohne drei deutlich verschiedene eine andere Funktion
  let sketchStep: GuidedStep | null = null
  if (sketch) {
    sketchStep = discSketchStep(rng, fn)
    if (!sketchStep) return null
    steps.push(sketchStep)
  }
  if (steps.some((s) => s.choices.length < 3)) return null
  const sentences: string[] = []
  if (has('luecken')) sentences.push('Bestimme den Definitionsbereich von $f$ und die Nullstellen mit ihrer Ordnung.')
  else if (has('nullstellen')) sentences.push('Bestimme die Nullstellen von $f$ mit ihrer Ordnung.')
  if (edges) {
    const where = has('luecken') ? 'an den Rändern von $D_f$' : `an den Rändern des Definitionsbereichs $D_f = ${DOMAIN_LATEX[fn.domain]}$`
    sentences.push(level >= 2 ? `Untersuche das Verhalten von $f$ ${where} und begründe es.` : `Bestimme die Grenzwerte von $f$ ${where}.`)
  }
  if (has('monotonie') && curv)
    // beide zusammen in einem Satz (zweimal „Zeige, dass“ hintereinander las sich holprig)
    sentences.push(
      level >= 4
        ? `Zeige, dass $f'(x) = ${fn.dLatex}$ und $f''(x) = ${curv.ddLatex}$ ist, und untersuche $f$ auf Monotonie, Extrema, Krümmung und Wendepunkte.`
        : level >= 2
          ? 'Leite $f$ zweimal ab und untersuche $f$ auf Monotonie, Extrema, Krümmung und Wendepunkte.'
          : 'Untersuche $f$ auf Monotonie, Extrema, Krümmung und Wendepunkte.',
    )
  else if (has('monotonie'))
    sentences.push(level >= 4 ? `Zeige, dass $f'(x) = ${fn.dLatex}$ ist, und untersuche $f$ auf Monotonie und Extrema.` : level >= 2 ? 'Leite $f$ ab und untersuche $f$ auf Monotonie und Extrema.' : 'Untersuche $f$ auf Monotonie und Extrema.')
  else if (curv) {
    // ohne Monotonie steht f' im Auftrag (wie „zur Kontrolle“ in der Klausur)
    sentences.push(`Es ist $f'(x) = ${fn.dLatex}$. ${level >= 4 ? `Zeige, dass $f''(x) = ${curv.ddLatex}$ ist, und untersuche $f$ auf Krümmung und Wendepunkte.` : level >= 2 ? "Bestimme $f''$ und untersuche $f$ auf Krümmung und Wendepunkte." : 'Untersuche $f$ auf Krümmung und Wendepunkte.'}`)
  }
  if (range) {
    // was nicht gefragt ist, nennt der Auftrag: Hoch- und Tiefpunkte ohne die Monotonie, die Grenzwerte in Stufe 1
    const facts = [...(has('monotonie') ? [] : [`$f$ hat ${extremaFacts(range.extrema)}`]), ...(edges || ownLimits ? [] : [`es gilt ${limitsFacts(fn.edges)}`])]
    const ask = `Bestimme ${ownLimits ? 'die Grenzwerte an den Rändern von $D_f$, ' : ''}die globalen Extrema und die Wertemenge von $f$.`
    sentences.push(facts.length > 0 ? `Es ist bekannt: ${facts.join(', und ')}. ${ask}` : ask)
  }
  if (sketch) {
    // was nicht gefragt ist (und nicht schon der Satz zur Wertemenge nennt), nennt der Auftrag: Nullstellen, Hoch- und Tiefpunkte,
    // in Stufe 1 die Grenzwerte
    const has1 = [...(has('nullstellen') ? [] : [zerosFacts(fn.zeros!)]), ...(has('monotonie') || range ? [] : [critFacts(fn.crit)])]
    const facts = [...(has1.length > 0 ? [`$f$ hat ${listText(has1)}`] : []), ...(edges || ownLimits || range ? [] : [`es gilt ${limitsFacts(fn.edges)}`])]
    const ask =
      ownLimits && !range
        ? 'Bestimme die Grenzwerte an den Rändern von $D_f$ und wähle die passende Skizze des Graphen von $f$.'
        : `Wähle ${sentences.length > 0 ? 'zum Schluss ' : ''}die passende Skizze des Graphen von $f$.`
    sentences.push(facts.length > 0 ? `Es ist bekannt: ${facts.join(', und ')}. ${ask}` : ask)
  }
  const limCode = (v: LimV) => (v === 0 ? 'z' : v === Infinity ? 'p' : v === -Infinity ? 'm' : 'c')
  const pattern = [
    ...zeros.map((z) => `N${sgn(xNum(z.x) - 1)}${z.order}`),
    ...(edges ? [`R${limCode(edges.left.value)}${limCode(edges.right.value)}${reasoned ? 'B' : ''}`] : []),
    ...(mono ? fn.crit.map((c) => `${ART_LETTER[c.art]}${sgn(c.x.q !== 0 ? c.x.q : xNum(c.x))}`) : []),
    ...(curv ? [`K${parts.map((p) => (p.dir > 0 ? 'l' : 'r')).join('')}W${curv.infl.map((p) => sgn(p.x.num - (fn.domain === 'R' ? 0 : 1))).join('')}`] : []),
    ...(range ? [`V${range.parts.map((iv) => [iv.lo, iv.hi].map((b) => (b.closed ? 'c' : Number.isFinite(b.num) ? 'o' : 'i')).join('')).join('')}${range.global.max ? 'M' : ''}${range.global.min ? 'm' : ''}${ownLimits ? 'L' : ''}`] : []),
    // Skizze: die Fehler der falschen Skizzen
    ...(sketchStep ? [`S${sketchStep.choices.flatMap((c) => (c.errorRuleId ? [c.errorRuleId.replace('unt-disk-', '')] : [])).sort().join('/')}${ownLimits ? 'L' : ''}`] : []),
  ].join('')
  const form = `${level}:disk:${questions.join('+')}:${fn.family}:${fn.shape}:${pattern}:${formOfLatex(fn.latex.replace(/-/g, 'M').replace(/\+/g, 'P'))}`
  const notes = level === 1 ? [...(has('monotonie') ? [`$f'(x) = ${fn.dLatex}$`] : []), ...(curv ? [`$f''(x) = ${curv.ddLatex}$`] : [])] : []
  return {
    instruction: sentences.join(' '),
    ...(notes.length > 0 ? { note: `Zur Kontrolle: ${notes.join(' und ')}.` } : {}),
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    functionLatex: `f(x) = ${fn.latex}`,
    resultLatex: `\\begin{gathered}${result.join(' \\\\ ')}\\end{gathered}`,
    // mit der Skizze der ganze Graph: Nullstellen, Hoch- und Tiefpunkte, Monotonie in zwei Farben, Ränder
    resultGraph: discGraph(
      fn,
      has('nullstellen') || sketch ? fn.zeros : null,
      mono || range || sketch ? fn.crit : [],
      mono ?? (sketch && !curv ? monoOf(fn) : null),
      edges ?? (range || sketch ? fn.edges : null),
      curv ? { parts, infl: curv.infl } : null,
      range,
      // f, f′ und f″ untereinander (8b-4), wenn nach der Monotonie oder der Krümmung gefragt ist
      mono || curv ? { crit: mono ? fn.crit : null, curv } : null,
    ),
    ruleHint: {
      short: `$e$ hoch etwas ist nie $0$, $\\ln x$ gibt es nur für $x > 0$.${edges ? ' Am Rand setzt sich die e-Funktion gegen jede Potenz durch, jede Potenz gegen $\\ln x$.' : ''} Monotonie über das Vorzeichen von $f'$, Extrema über seinen Vorzeichenwechsel.${curv ? " Krümmung über das Vorzeichen von $f''$, Wendepunkte über seinen Vorzeichenwechsel." : ''}${range ? ' Globale Extrema und Wertemenge: Hoch- und Tiefpunkte mit den Grenzwerten an den Rändern vergleichen.' : ''}${sketch ? ' Skizze: Nullstellen, Hoch- und Tiefpunkte und Ränder vergleichen.' : ''}`,
      detailed: `Definitionsbereich: $\\ln x$ braucht $x > 0$, Nenner dürfen nicht $0$ werden. Nullstellen: Ein Produkt ist $0$, wenn ein Faktor $0$ ist; $e$ hoch etwas ist nie $0$; $\\ln x = c$ heißt $x = e^{c}$.${edges ? ' Randverhalten: erst jeden Teil für sich; steht dann $0 \\cdot \\infty$ oder $\\frac{\\infty}{\\infty}$ da, entscheidet, was schneller wächst: die e-Funktion vor jeder Potenz von $x$, jede Potenz vor $\\ln x$.' : ''} Monotonie: $f' > 0$ heißt steigend, $f' < 0$ fallend; an einem Vorzeichenwechsel von $f'$ liegt ein Hoch- oder Tiefpunkt, die Höhe kommt aus $f$.${curv ? " Krümmung: $f'' > 0$ heißt linksgekrümmt, $f'' < 0$ rechtsgekrümmt; wo $f''$ das Vorzeichen wechselt, liegt ein Wendepunkt, die Höhe kommt aus $f$." : ''}${range ? ' Wertemenge: vom kleinsten bis zum größten Wert; Werte in Hoch- und Tiefpunkten gehören dazu (Klammer nach innen), Grenzwerte an den Rändern nur, wenn $f$ sie an einer anderen Stelle annimmt (sonst Klammer nach außen). Ein Hoch- oder Tiefpunkt ist global, wenn kein Grenzwert darüber bzw. darunter liegt.' : ''}${sketch ? ' Skizze: An einfachen Nullstellen geht die Kurve durch die $x$-Achse, an doppelten berührt sie sie. Hinter dem äußersten Hoch- oder Tiefpunkt kehrt sie nicht mehr um, sondern läuft direkt auf ihren Grenzwert zu.' : ''}`,
    },
    form,
    fn,
    family: fn.family,
    questions,
  }
}

// für die Klausuraufgabe 6 (mathExam/curveDiscussion.ts, M13 Schritt 8b-3): Aufgabe mit fester Form und festen Fragen; null, wenn die
// gezogenen Zahlen nicht passen (dann zieht die Klausuraufgabe neu)
export function buildDiscFor(rng: Rng, level: Level, shape: DiscShape, questions: readonly DiscQuestion[]): Omit<DiscTask, 'ref'> | null {
  const fn = buildDiscShape(rng, level, shape)
  return fn ? buildDisc(rng, level, fn, questions) : null
}

export function buildDiscTask(ref: TaskRef, family?: DiscFamily, questions?: readonly DiscQuestion[]): DiscTask {
  const own = seedBlock(ref.seed)
  const s = own?.s ?? ref.seed
  const plan = discPlan(ref.level, s)
  const fam = family ?? plan.family
  const qs = questions ?? plan.questions
  const rng = createRng(`untersuchen:diskussion:${fam}:${qs.join('+')}:${ref.level}:${s}`)
  const shapes = qs.includes('kruemmung') ? CURV_SHAPES[ref.level][fam] : DISC_SHAPES[ref.level][fam]
  for (let attempt = 0; attempt < 600; attempt++) {
    const shape: DiscShape = weighted(rng, shapes)
    const fn = buildDiscShape(rng, ref.level, shape)
    if (!fn) continue
    const t = buildDisc(rng, ref.level, fn, qs)
    if (t) return { ref, ...t }
  }
  throw new Error(`Keine Kurvendiskussion (${fam}, ${qs.join('+')}, Stufe ${ref.level}, ${ref.seed})`)
}
