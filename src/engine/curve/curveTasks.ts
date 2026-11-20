import { type Poly, lead, polyAdd, polyAt, polyMul, polyScale } from '../analysis/signChart.ts'
import type { Explanation } from '../explain/texts.ts'
import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, isInteger, rat, ratDiv, ratEq, ratNeg, ratSign } from '../rational.ts'
import { type Level, type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { formOfLatex } from '../tasks/variety.ts'
import { type Asymptote, type AsyKind, asymptoteLatex, asymptoteOf, isZeroPoly, leadTermLatex, polyDivide, ratPolyLatex, restLeadLatex, splitLatex, termLatex } from './asymptote.ts'
import { CURVE_CARD, curveErrorRule } from './curveErrorRules.ts'
import { asyCrossings, sketchMistake, sketchStages } from './sketch.ts'
import { type SketchVariant, describeSketch, pickSketchWrongs, sketchCandidates, sketchFeatures } from './sketchChoice.ts'
import { type SignPoint, type SignScheme, factorTableLatex, leadTerm, pointLabel, pointsLatex, pointsText, rightSign, sameScheme, schemeLatex, schemeOf, signLatex, signPoints } from './signScheme.ts'
import {
  type Analysis,
  type Gap,
  type Lin,
  type Piece,
  type RationalFn,
  type Side,
  type Writing,
  type Zero,
  analyze,
  canonical,
  domainLatex,
  expanded,
  flippedAt,
  fracLatex,
  multOf,
  needsFactoring,
  outC,
  piecePoly,
  polyLatex,
  ratLatex,
  reducedValue,
  rootsOf,
  samePoly,
  scaledAt,
  sideDeg,
  sidePoly,
  split,
  writingLatex,
  writingPoly,
  xOut,
} from './rationalFn.ts'

// Tätigkeit „Funktion untersuchen“ (M13 Schritt 6a-1, docs/PLAN-M13.md): gebrochen-rationale Funktionen mit den Fragen
// „Definitionsbereich und Lücken“ (Baustein luecken: Definitionsbereich, Art jeder Lücke, hebbar oder Pol mit Ordnung, Wert an
// einer hebbaren Lücke), „Nullstellen mit Ordnung“ (Baustein nullstellen) und seit Schritt 6a-2 „Vorzeichen“ (Baustein
// vorzeichen: Stellen mit N1, P2, H, dann das Vorzeichenschema, signScheme.ts). Vorher werden Zähler und Nenner zerlegt und der
// Bruch gekürzt, wie im Skript: Definitionsbereich aus der ungekürzten Form, Ordnungen nach dem Kürzen. Die Stufe sagt nur,
// wie verschachtelt die Funktion dasteht (zerlegt, quadratisch ausmultipliziert, mit x ausklammern, Nullstelle raten, (a − x),
// gemeinsame Faktoren). Ab Stufe 3 fragt etwa jede zweite Aufgabe mehrere Fragen, wenn sie angekreuzt sind (curvePlan). Seit Schritt
// 6b-1 die Frage „Asymptoten und Randverhalten“ (Baustein asymptoten: senkrechte Asymptoten, Polynomdivision, Asymptote für
// x → ±∞, Annäherung von oben oder unten, asymptote.ts); welcher Gradunterschied kommt, steht je Nummer vorab fest (asyKindOf).
// Falsche Antworten kommen aus den typischen Fehlern (curveErrorRules.ts) an genau dieser Stelle.

// Reihenfolge nur hinten ergänzen: Sie bestimmt die Schlüssel wie „luecken+vorzeichen“ und damit den Zufall der Nummern
export type CurveQuestion = 'luecken' | 'nullstellen' | 'vorzeichen' | 'asymptoten' | 'skizze'
export const CURVE_QUESTIONS: readonly CurveQuestion[] = ['luecken', 'nullstellen', 'vorzeichen', 'asymptoten', 'skizze']

export type CurveTask = GuidedTaskBase & {
  readonly form: string
  readonly functionLatex: string
  readonly fn: RationalFn
  readonly numWriting: Writing
  readonly denWriting: Writing
  readonly analysis: Analysis
  readonly questions: readonly CurveQuestion[]
}

// Welche Fragen eine Nummer stellt, ohne die Aufgabe zu bauen (für das Ziehen mit den angekreuzten Bausteinen): ab Stufe 3 mit
// BOTH_SHARE mehrere. Nummern zu Lücken und Nullstellen fragen dann beide wie seit Schritt 6a-1 (so bleiben ihre Aufgaben gleich),
// Nummern zum Vorzeichen fragen dazu Lücken, Nullstellen oder beide (beide doppelt so oft)
const BOTH_SHARE = 0.5
const WITH_SIGNS: readonly (readonly CurveQuestion[])[] = [['luecken'], ['nullstellen'], ['luecken', 'nullstellen'], ['luecken', 'nullstellen']]
// Nummern zu den Asymptoten (Schritt 6b-1): dazu Lücken, Nullstellen, Vorzeichen, Lücken und Vorzeichen oder alles (wie in der Klausur)
const WITH_ASYMPTOTES: readonly (readonly CurveQuestion[])[] = [['luecken'], ['nullstellen'], ['vorzeichen'], ['luecken', 'vorzeichen'], ['luecken', 'nullstellen', 'vorzeichen']]
// Nummern zur Skizze (Schritt 6b-3): dazu Vorzeichen, Asymptoten, beides oder alles (wie in der Klausur, doppelt so oft)
const WITH_SKETCH: readonly (readonly CurveQuestion[])[] = [['vorzeichen'], ['asymptoten'], ['vorzeichen', 'asymptoten'], ['luecken', 'nullstellen', 'vorzeichen', 'asymptoten'], ['luecken', 'nullstellen', 'vorzeichen', 'asymptoten']]
export function curvePlan(main: CurveQuestion, level: Level, s: number): readonly CurveQuestion[] {
  const rng = createRng(`untersuchen-plan:${main}:${level}:${s}`)
  if (level < 3 || !rng.chance(BOTH_SHARE)) return [main]
  if (main === 'luecken' || main === 'nullstellen') return ['luecken', 'nullstellen']
  const others = rng.pick(main === 'vorzeichen' ? WITH_SIGNS : main === 'skizze' ? WITH_SKETCH : WITH_ASYMPTOTES)
  return CURVE_QUESTIONS.filter((q) => q === main || others.includes(q))
}

// Gradunterschied je Nummer mit Asymptoten (eigener Zufall): bis Stufe 2 alle drei Arten etwa gleich oft, darüber meist schräg wie in
// der Klausur
const ASY_WEIGHTS: Readonly<Record<Level, readonly (readonly [AsyKind, number])[]>> = {
  1: [['null', 35], ['waagrecht', 35], ['schraeg', 30]],
  2: [['null', 25], ['waagrecht', 35], ['schraeg', 40]],
  3: [['null', 20], ['waagrecht', 30], ['schraeg', 50]],
  4: [['null', 15], ['waagrecht', 25], ['schraeg', 60]],
  5: [['null', 15], ['waagrecht', 25], ['schraeg', 60]],
}
export const asyKindOf = (level: Level, s: number): AsyKind => weighted(createRng(`untersuchen-asymptote:${level}:${s}`), ASY_WEIGHTS[level])

// ---------------------------------------------------------------- Funktionen bauen

type Style = 'canonical' | 'scaled' | 'flip' | 'expanded' | 'outC' | 'xOut' | 'split'
type Spec = { readonly fn: RationalFn; readonly numW: Writing; readonly denW: Writing; readonly styles: readonly [Style, Style] }

type Config = {
  // Zahl der verschiedenen Nullstellen des Nenners bzw. eigener des Zählers (ohne gemeinsame)
  readonly den: readonly [number, number]
  readonly num: readonly [number, number]
  readonly maxMult: number
  readonly maxDeg: number
  // Anteil mit gemeinsamen Faktoren und welche Arten (gleich oft, oben öfter, unten öfter); twoShared: Anteil mit zwei
  readonly shared: number
  readonly kinds: readonly ('equal' | 'numMore' | 'denMore')[]
  readonly twoShared: number
  readonly quad: number
  readonly numLeads: readonly number[]
  readonly denLeads: readonly number[]
  readonly rootMax: number
  readonly styles: readonly (readonly [Style, number])[]
  readonly ascending: number
  // mindestens eine Seite muss man zerlegen
  readonly mustFactor: boolean
  // höchster Grad, der nach dem Ausklammern von Zahl und x noch zu zerlegen ist (3: Nullstelle raten, erst ab Stufe 4)
  readonly maxHidden: number
}

const CONFIGS: Readonly<Record<Level, Config>> = {
  1: {
    den: [1, 2], num: [0, 2], maxMult: 2, maxDeg: 3, shared: 0.35, kinds: ['equal'], twoShared: 0, quad: 0,
    numLeads: [1, 1, 2, 3, -1, -2, 4, 5, -3], denLeads: [1, 1, 1, 1, 2],
    rootMax: 5, styles: [['canonical', 6], ['scaled', 2], ['flip', 1]], ascending: 0, mustFactor: false, maxHidden: 2,
  },
  2: {
    den: [1, 2], num: [0, 2], maxMult: 2, maxDeg: 2, shared: 0.5, kinds: ['equal', 'equal', 'numMore', 'denMore'], twoShared: 0, quad: 0.1,
    numLeads: [1, 1, 1, 2, 3, -1, -2], denLeads: [1, 1, 1, 2, -1],
    rootMax: 5, styles: [['canonical', 2], ['expanded', 4], ['outC', 1], ['xOut', 2]], ascending: 0, mustFactor: true, maxHidden: 2,
  },
  3: {
    den: [1, 3], num: [0, 2], maxMult: 2, maxDeg: 3, shared: 0.55, kinds: ['equal', 'numMore', 'denMore'], twoShared: 0, quad: 0.2,
    numLeads: [1, 1, 2, 3, -1, -2, -3], denLeads: [1, 1, 2, -1, 3],
    rootMax: 4, styles: [['canonical', 1], ['expanded', 4], ['outC', 1], ['xOut', 2], ['flip', 1]], ascending: 0.15, mustFactor: true, maxHidden: 2,
  },
  4: {
    den: [1, 3], num: [0, 3], maxMult: 3, maxDeg: 3, shared: 0.7, kinds: ['equal', 'equal', 'numMore', 'denMore'], twoShared: 0, quad: 0.15,
    numLeads: [1, 1, 2, -1, -2, 3], denLeads: [1, 1, 1, 2, -1],
    rootMax: 4, styles: [['canonical', 1], ['expanded', 5], ['split', 2], ['flip', 2], ['outC', 1]], ascending: 0.25, mustFactor: true, maxHidden: 3,
  },
  5: {
    den: [2, 3], num: [1, 3], maxMult: 3, maxDeg: 4, shared: 0.9, kinds: ['equal', 'numMore', 'denMore'], twoShared: 0.5, quad: 0.15,
    numLeads: [1, 2, -1, -2, 3, -3], denLeads: [1, 1, 2, -1],
    rootMax: 3, styles: [['expanded', 5], ['split', 2], ['flip', 2], ['xOut', 2]], ascending: 0.3, mustFactor: true, maxHidden: 3,
  },
}

function pickDistinct(rng: Rng, count: number, max: number, avoid: ReadonlySet<number>): number[] | null {
  const pool = rng.shuffle(Array.from({ length: 2 * max + 1 }, (_, i) => i - max).filter((a) => !avoid.has(a)))
  return pool.length >= count ? pool.slice(0, count) : null
}

function weighted<T>(rng: Rng, items: readonly (readonly [T, number])[]): T {
  const total = items.reduce((s, [, w]) => s + w, 0)
  let r = rng.next() * total
  for (const [item, w] of items) {
    r -= w
    if (r < 0) return item
  }
  return items[items.length - 1][0]
}

const QUADS = [1, 4, 9, 2, 3]
const multPick = (rng: Rng, max: number) => (rng.chance(0.62) ? 1 : max >= 3 && rng.chance(0.3) ? 3 : 2)

// Schreibweise einer Seite im gewünschten Stil; null, wenn er nicht passt
function writeSide(rng: Rng, s: Side, style: Style, cfg: Config): Writing | null {
  const order = rng.chance(cfg.ascending) ? 'asc' : 'desc'
  const nonzero = s.lins.filter((l) => l.root !== 0)
  const hidden = (w: Writing) => w.pieces.every((p) => p.kind !== 'expanded' || hiddenDeg(p) <= cfg.maxHidden)
  let w: Writing | null = null
  switch (style) {
    case 'canonical':
      w = canonical(s)
      break
    case 'scaled':
      w = nonzero.length > 0 ? scaledAt(s, rng.pick(nonzero).root) : null
      break
    case 'flip':
      w = nonzero.some((l) => l.root > 0) ? flippedAt(s, rng.pick(nonzero.filter((l) => l.root > 0)).root) : null
      break
    case 'expanded':
      w = sideDeg(s) >= 2 && sidePoly(s).filter((c) => c.n !== 0n).length >= 2 ? expanded(s, order) : null
      break
    case 'outC':
      w = sideDeg(s) >= 2 && s.c !== 1 && s.lins.length > 0 ? outC(s, order) : null
      break
    case 'xOut':
      w = xOut(s, order)
      if (w && !w.pieces.some((p) => p.kind === 'expanded' && p.lins.length > 0 && sideDegOf(p) >= 2)) w = null
      break
    case 'split':
      w = nonzero.length > 0 ? split(s, rng.pick(nonzero).root, order) : null
      if (w && !needsFactoring(w)) w = null
      break
  }
  return w && hidden(w) ? w : null
}
const sideDegOf = (p: Piece) => (p.kind === 'expanded' ? p.lins.reduce((d, l) => d + l.mult, 0) + (p.quad ? 2 : 0) : 0)
// Grad nach dem Ausklammern einer Potenz von x (was man mit Raten, Vieta oder binomischen Formeln zerlegt)
const hiddenDeg = (p: Piece) => (p.kind === 'expanded' ? p.lins.filter((l) => l.root !== 0).reduce((d, l) => d + l.mult, 0) + (p.quad ? 2 : 0) : 0)

// Klausuraufgabe (M13 Schritt 6b-2): wie Stufe 4 bzw. 5, mit mindestens einer eigenen Nullstelle im Zähler; ein gemeinsamer Faktor
// nur, wenn eine hebbare Lücke gewünscht ist (seit WS 2019/20 kommt keine mehr), sonst höchstens „unten öfter“ (nach dem Kürzen ein Pol)
export type ExamCurve = { readonly hebbar: boolean }
const examConfig = (level: Level, exam: ExamCurve): Config => ({
  ...CONFIGS[level],
  num: [1, CONFIGS[level].num[1]],
  shared: exam.hebbar ? 1 : 0.25,
  kinds: exam.hebbar ? ['equal', 'equal', 'numMore'] : ['denMore'],
  twoShared: 0,
})

function randomSpec(rng: Rng, level: Level, cfg: Config = CONFIGS[level]): Spec | null {
  const denCount = rng.int(cfg.den[0], cfg.den[1])
  const denRoots = pickDistinct(rng, denCount, cfg.rootMax, new Set())
  if (!denRoots) return null
  const den: Lin[] = denRoots.map((root) => ({ root, mult: multPick(rng, cfg.maxMult) }))
  const num: Lin[] = []
  // gemeinsame Faktoren
  if (rng.chance(cfg.shared)) {
    const count = denRoots.length >= 2 && rng.chance(cfg.twoShared) ? 2 : 1
    for (const root of rng.shuffle(denRoots).slice(0, count)) {
      const d = den.find((l) => l.root === root)!
      const kind = rng.pick(cfg.kinds)
      if (kind === 'equal') num.push({ root, mult: d.mult })
      else if (kind === 'numMore') num.push({ root, mult: d.mult + 1 })
      else if (d.mult >= 2) num.push({ root, mult: d.mult - 1 })
      else {
        // unten öfter: Der Nenner bekommt den Faktor zweimal
        den[den.indexOf(d)] = { root, mult: 2 }
        num.push({ root, mult: 1 })
      }
    }
  }
  const own = pickDistinct(rng, rng.int(cfg.num[0], cfg.num[1]), cfg.rootMax, new Set(denRoots))
  if (!own) return null
  for (const root of own) num.push({ root, mult: multPick(rng, cfg.maxMult) })
  const quadSide = rng.chance(cfg.quad) ? (rng.chance(0.5) ? 'num' : 'den') : null
  const numSide: Side = { c: rng.pick(cfg.numLeads), lins: num, ...(quadSide === 'num' ? { quad: rng.pick(QUADS) } : {}) }
  const denSide: Side = { c: rng.pick(cfg.denLeads), lins: den, ...(quadSide === 'den' ? { quad: rng.pick(QUADS) } : {}) }
  if (sideDeg(numSide) > (level === 1 ? 3 : cfg.maxDeg + 1) || sideDeg(denSide) > cfg.maxDeg || sideDeg(denSide) === 0) return null
  // Schreibweisen
  const pickStyle = () => weighted(rng, cfg.styles)
  let numStyle = sideDeg(numSide) === 0 ? 'canonical' : pickStyle()
  let denStyle = pickStyle()
  let numW = writeSide(rng, numSide, numStyle, cfg)
  let denW = writeSide(rng, denSide, denStyle, cfg)
  if (!numW) [numStyle, numW] = ['canonical', canonical(numSide)]
  if (!denW) [denStyle, denW] = ['canonical', canonical(denSide)]
  if (cfg.mustFactor && !needsFactoring(numW) && !needsFactoring(denW)) {
    const w = writeSide(rng, denSide, 'expanded', cfg) ?? null
    if (!w) return null
    ;[denStyle, denW] = ['expanded', w]
  }
  return { fn: { num: numSide, den: denSide }, numW, denW, styles: [numStyle, denStyle] }
}

// ---------------------------------------------------------------- Zerlegen

type Method = 'zahl' | 'x' | 'raten' | 'binom3' | 'binom' | 'vieta' | 'quad'
type Chain = { readonly sentences: readonly string[]; readonly methods: readonly Method[]; readonly guessed: readonly number[]; readonly last: readonly number[] }

const linLatex = (a: number) => (a === 0 ? 'x' : a > 0 ? `x - ${a}` : `x + ${-a}`)
const xPow = (r: number) => (r === 1 ? 'x' : `x^{${r}}`)
const roots = (lins: readonly Lin[]) => lins.flatMap((l) => Array.from({ length: l.mult }, () => l.root))
const lins = (rs: readonly number[]): Lin[] => {
  const out: Lin[] = []
  for (const r of rs) {
    const l = out.find((v) => v.root === r)
    if (l) out[out.indexOf(l)] = { root: r, mult: l.mult + 1 }
    else out.push({ root: r, mult: 1 })
  }
  return out
}
const polyOf = (rs: readonly number[], quad?: number) => sidePoly({ c: 1, lins: lins(rs), ...(quad ? { quad } : {}) })

// Rechenweg beim Zerlegen eines ausmultiplizierten Stücks: Zahl ausklammern, x ausklammern, Nullstelle raten und teilen,
// zum Schluss binomische Formel, Vieta oder x² + q
function factorChain(p: Extract<Piece, { kind: 'expanded' }>): Chain {
  const sentences: string[] = []
  const methods: Method[] = []
  const guessed: number[] = []
  let rest = roots(p.lins)
  let current = polyLatex(piecePoly(p), p.order)
  if (p.k !== 1) {
    const inner = polyLatex(polyOf(rest, p.quad))
    sentences.push(`Zahl vor der höchsten Potenz ausklammern: $${current} = ${p.k === -1 ? '-' : p.k}(${inner})$.`)
    methods.push('zahl')
    current = inner
  }
  const r0 = rest.filter((a) => a === 0).length
  if (r0 > 0) {
    rest = rest.filter((a) => a !== 0)
    const inner = polyLatex(polyOf(rest, p.quad))
    sentences.push(`$${xPow(r0)}$ ausklammern: $${current} = ${xPow(r0)}(${inner})$.`)
    methods.push('x')
    current = inner
  }
  while (rest.length + (p.quad ? 2 : 0) >= 3) {
    const r = [...new Set(rest)].sort((a, b) => Math.abs(a) - Math.abs(b) || b - a)[0]
    const left = [...rest]
    left.splice(left.indexOf(r), 1)
    const q = polyLatex(polyOf(left, p.quad))
    sentences.push(`Nullstelle raten: Für $x = ${r}$ ist $${current} = 0$. Polynomdivision: $(${current}) : (${linLatex(r)}) = ${q}$.`)
    methods.push('raten')
    guessed.push(r)
    rest = left
    current = q
  }
  if (p.quad && rest.length === 0) {
    sentences.push(`$${current}$ ist immer positiv und hat keine Nullstelle; es bleibt so stehen.`)
    methods.push('quad')
  } else if (rest.length === 2) {
    const [a, b] = [...rest].sort((u, v) => u - v)
    const target = writingLatex(canonical({ c: 1, lins: lins(rest) }))
    if (a === -b) {
      sentences.push(`Dritte binomische Formel: $${current} = ${target}$.`)
      methods.push('binom3')
    } else if (a === b) {
      sentences.push(`Binomische Formel: $${current} = ${target}$.`)
      methods.push('binom')
    } else {
      sentences.push(`Vieta: zwei Zahlen mit dem Produkt $${a * b}$ und der Summe $${-(a + b)}$, also $${-a}$ und $${-b}$: $${current} = ${target}$.`)
      methods.push('vieta')
    }
  }
  return { sentences, methods, guessed, last: rest.length === 2 && !p.quad ? rest : [] }
}

const METHOD_HINT: Readonly<Record<Method, string>> = {
  zahl: 'Klammere zuerst die Zahl vor der höchsten Potenz aus.',
  x: 'Klammere zuerst die höchste Potenz von $x$ aus, die in jedem Glied steckt.',
  raten: 'Rate eine Nullstelle $r$ (ein Teiler der Zahl ohne $x$, etwa $\\pm 1$, $\\pm 2$) und teile durch $(x - r)$.',
  binom3: 'Denk an die dritte binomische Formel $a^2 - b^2 = (a - b)(a + b)$.',
  binom: 'Denk an die binomischen Formeln $(a \\pm b)^2 = a^2 \\pm 2ab + b^2$.',
  vieta: 'Suche zwei Zahlen, deren Produkt die Zahl ohne $x$ und deren Summe die Zahl vor $x$ ist.',
  quad: '$x^2 + q$ mit $q > 0$ wird nie $0$.',
}

type Wrong = { readonly content: string; readonly rule: string }
type SideWrong = { readonly side: Side; readonly rule: string }

const expandedPieces = (w: Writing) => w.pieces.filter((p): p is Extract<Piece, { kind: 'expanded' }> => p.kind === 'expanded' && p.lins.length > 0)

// falsche Zerlegungen der Seite: je Fehler die Seite, die herauskäme
function factorWrongs(s: Side, w: Writing): SideWrong[] {
  const out: SideWrong[] = []
  const all = roots(s.lins)
  const replace = (from: readonly number[], to: readonly number[], c = s.c, quad = s.quad): Side => {
    const left = [...all]
    for (const r of from) left.splice(left.indexOf(r), 1)
    return { c, lins: lins([...left, ...to]), ...(quad ? { quad } : {}) }
  }
  for (const p of expandedPieces(w)) {
    const hidden = roots(p.lins)
    const chain = factorChain(p)
    const nonzero = hidden.filter((a) => a !== 0)
    if (nonzero.length > 0) out.push({ side: replace(nonzero, nonzero.map((a) => -a)), rule: 'unt-root-sign' })
    if (chain.last.length === 2) {
      const [a, b] = chain.last
      if (a === -b) out.push({ side: replace([a, b], [Math.abs(a), Math.abs(a)]), rule: 'unt-binom-confused' })
      else if (a === b) out.push({ side: replace([a, b], [a, -a]), rule: 'unt-binom-confused' })
      else {
        const pair = viétaPair(a, b)
        if (pair) out.push({ side: replace([a, b], pair), rule: 'unt-vieta-pair' })
      }
    }
    if (p.quad && Number.isInteger(Math.sqrt(p.quad))) {
      const q = Math.sqrt(p.quad)
      out.push({ side: { ...replace([], [q, -q]), quad: undefined }, rule: 'unt-sum-of-squares' })
    }
    if (hidden.includes(0)) out.push({ side: replace(hidden.filter((a) => a === 0), []), rule: 'unt-x-lost' })
    if (p.k !== 1) out.push({ side: replace([], [], s.c / p.k), rule: 'unt-lead-lost' })
    for (const r of chain.guessed) if (r !== 0) out.push({ side: replace([r], [-r]), rule: 'unt-guess-sign' })
  }
  const correct = sidePoly(s)
  return out.filter((v) => Number.isInteger(v.side.c) && !samePoly(sidePoly(v.side), correct))
}

// zwei ganze Zahlen mit demselben Produkt wie a·b, aber anderer Summe (nicht nur mit umgedrehtem Vorzeichen)
function viétaPair(a: number, b: number): [number, number] | null {
  const q = a * b
  const options: [number, number][] = []
  for (let u = 1; u <= Math.abs(q); u++) {
    if (q % u !== 0) continue
    for (const [x, y] of [[u, q / u], [-u, -q / u]] as [number, number][]) {
      const sum = x + y
      if (sum === a + b || sum === -(a + b) || x > y) continue
      options.push([x, y])
    }
  }
  options.sort((p, r) => Math.abs(p[0] + p[1] - (a + b)) - Math.abs(r[0] + r[1] - (a + b)))
  return options[0] ?? null
}

// ---------------------------------------------------------------- Schritte

const math = (s: string) => `$${s}$`

// verschiedene Fehler zuerst, höchstens drei falsche Antworten; mischt die Reihenfolge
function choiceStep(rng: Rng, s: { id: string; title: string; question: string; correct: string; wrongs: readonly Wrong[]; hint: string; explanation: Explanation; established: readonly string[]; cards: readonly string[] }): GuidedStep {
  const seen = new Set([s.correct])
  const shuffled = rng.shuffle(s.wrongs)
  const ordered = [...shuffled.filter((w, i) => shuffled.findIndex((v) => v.rule === w.rule) === i), ...shuffled.filter((w, i) => shuffled.findIndex((v) => v.rule === w.rule) !== i)]
  const wrongs: Wrong[] = []
  for (const w of ordered) {
    if (seen.has(w.content) || wrongs.length >= 3) continue
    seen.add(w.content)
    wrongs.push(w)
  }
  const choices: Choice[] = [
    { id: 'richtig', content: s.correct, correct: true },
    ...wrongs.map((w, i) => ({ id: `falsch-${i + 1}`, content: w.content, correct: false, errorRuleId: w.rule, whyWrong: curveErrorRule(w.rule).why })),
  ]
  return { id: s.id, title: s.title, question: s.question, choices: rng.shuffle(choices), hint: s.hint, explanation: s.explanation, established: s.established, cards: s.cards }
}

const SIDE_NAME = { num: 'Zähler', den: 'Nenner' } as const

// zerlegt, wie man es aufschreibt: Faktoren, die schon dastanden, bleiben vorn an ihrem Platz (nur x^k ganz vorn), der Rest
// zerlegt dahinter. So verrät die Reihenfolge nicht, welche Zerlegung die richtige ist
function factoredLike(w: Writing, s: Side): Writing {
  const kept = w.pieces.filter((p) => p.kind !== 'expanded')
  let rest: Side = s
  for (const p of kept) {
    if (p.kind === 'lin') {
      const m = multOf(rest, p.root)
      if (m < p.mult || p.k !== 1) return canonical(s)
      rest = { ...rest, lins: rest.lins.map((l) => (l.root === p.root ? { ...l, mult: l.mult - p.mult } : l)).filter((l) => l.mult > 0) }
    } else if (p.kind === 'quad') rest = { ...rest, quad: undefined }
  }
  const tail = canonical(rest)
  const pieces = [...kept, ...tail.pieces]
  const isX = (p: Piece) => p.kind === 'lin' && p.root === 0
  return { c: tail.c, pieces: [...pieces.filter(isX), ...pieces.filter((p) => !isX(p))] }
}

function factorStep(rng: Rng, which: 'num' | 'den', s: Side, w: Writing): GuidedStep {
  const chains = expandedPieces(w).map(factorChain)
  const correct = writingLatex(factoredLike(w, s))
  const given = writingLatex(w)
  return choiceStep(rng, {
    id: `zerlegen-${which === 'num' ? 'zaehler' : 'nenner'}`,
    title: `${SIDE_NAME[which]} zerlegen`,
    question: `Zerlege den ${SIDE_NAME[which]} $${given}$ so weit wie möglich in Faktoren.`,
    correct: math(correct),
    wrongs: factorWrongs(s, w).map((v) => ({ content: math(writingLatex(factoredLike(w, v.side))), rule: v.rule })),
    hint: METHOD_HINT[chains[0]?.methods[0] ?? 'vieta'],
    explanation: { detailed: `${chains.flatMap((c) => c.sentences).join(' ')} Zusammen: $${given} = ${correct}$.`, short: math(`${given} = ${correct}`) },
    established: [`${given} = ${correct}`],
    cards: [CURVE_CARD.zerlegen],
  })
}

const hiddenRoots = (w: Writing) => expandedPieces(w).flatMap((p) => roots(p.lins))
const sameSet = (a: readonly number[], b: readonly number[]) => {
  const [u, v] = [[...new Set(a)].sort((x, y) => x - y), [...new Set(b)].sort((x, y) => x - y)]
  return u.length === v.length && u.every((x, i) => x === v[i])
}

function domainStep(rng: Rng, spec: Spec, an: Analysis): GuidedStep {
  const excl = rootsOf(spec.fn.den)
  const Dl = `D_f = ${domainLatex(excl)}`
  const wrongs: Wrong[] = []
  const add = (set: readonly number[], rule: string) => {
    if (!sameSet(set, excl)) wrongs.push({ content: math(`D_f = ${domainLatex(set)}`), rule })
  }
  const hebbar = an.gaps.filter((g) => g.kind === 'hebbar').map((g) => g.at)
  if (hebbar.length > 0) add(excl.filter((a) => !hebbar.includes(a)), 'unt-dom-cancelled')
  add(excl.map((a) => -a), 'unt-root-sign')
  const numRoots = rootsOf(spec.fn.num)
  if (numRoots.length > 0) add(numRoots, 'unt-dom-numerator')
  const hidden = hiddenRoots(spec.denW)
  const pair = hidden.find((a) => a > 0 && hidden.includes(-a))
  if (pair !== undefined) add(excl.filter((a) => a !== -pair), 'unt-dom-one-root')
  if (spec.fn.den.quad && Number.isInteger(Math.sqrt(spec.fn.den.quad))) add([...excl, Math.sqrt(spec.fn.den.quad), -Math.sqrt(spec.fn.den.quad)], 'unt-sum-of-squares')
  if (hidden.includes(0)) add(excl.filter((a) => a !== 0), 'unt-x-lost')
  const denLatex = writingLatex(canonical(spec.fn.den))
  const places = excl.length === 1 ? `$x = ${excl[0]}$` : `${excl.slice(0, -1).map((a) => `$x = ${a}$`).join(', ')} und $x = ${excl.at(-1)}$`
  const noRoot = spec.fn.den.quad ? ` Der Faktor $x^{2} + ${spec.fn.den.quad}$ wird nie $0$.` : ''
  return choiceStep(rng, {
    id: 'definition',
    title: 'Definitionsbereich',
    question: 'Gib den Definitionsbereich $D_f$ an.',
    correct: math(Dl),
    wrongs,
    hint: 'Der Nenner darf nicht $0$ werden. Lies die Stellen am ungekürzten Bruch ab, jeder Linearfaktor gibt eine.',
    explanation: {
      detailed: `Der Nenner $${denLatex}$ ist $0$ für ${places}.${noRoot} ${excl.length === 1 ? 'Diese Stelle fehlt' : 'Diese Stellen fehlen'} in $D_f$, auch wenn sich ein Faktor später wegkürzt: $${Dl}$.`,
      short: math(Dl),
    },
    established: [Dl],
    cards: [CURVE_CARD.definition],
  })
}

// Wie ein Bruch aus zwei Seiten dasteht (ohne Faktoren zu kürzen): Zahlen gekürzt, Zähler und Nenner mit positiver Zahl, das
// Vorzeichen vor dem Bruch; ohne Nenner steckt es in der Zahl vor den Klammern („-(x + 4)“, nie „-x + 4“)
type Shown = { readonly sign: number; readonly num: Side; readonly den: Side; readonly hasDen: boolean }
function shown(num: Side, den: Side): Shown {
  const g = gcd(Math.abs(num.c), Math.abs(den.c))
  const sign = Math.sign(num.c) * Math.sign(den.c)
  const d: Side = { ...den, c: Math.abs(den.c) / g }
  const hasDen = d.c !== 1 || d.lins.length > 0 || d.quad !== undefined
  return { sign, num: { ...num, c: ((hasDen ? 1 : sign) * Math.abs(num.c)) / g }, den: d, hasDen }
}
function sidesLatex(num: Side, den: Side): string {
  const s = shown(num, den)
  if (!s.hasDen) return writingLatex(canonical(s.num))
  const latex = fracLatex(canonical(s.num), canonical(s.den))
  return s.sign > 0 ? latex : `-${latex}`
}
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))
const fnLatexOf = (f: RationalFn) => sidesLatex(f.num, f.den)
// gleiche Funktion? (über Kreuz malgenommen)
const sameFn = (f: RationalFn, g: RationalFn) => samePoly(polyMul(sidePoly(f.num), sidePoly(g.den)), polyMul(sidePoly(g.num), sidePoly(f.den)))

const setMult = (s: Side, root: number, mult: number): Side => ({ ...s, lins: [...s.lins.filter((l) => l.root !== root), ...(mult > 0 ? [{ root, mult }] : [])] })

function cancelStep(rng: Rng, spec: Spec, an: Analysis): GuidedStep {
  const f = spec.fn
  const red = an.reduced
  const correct = `f(x) = ${fnLatexOf(red)}`
  const wrongs: Wrong[] = []
  const push = (g: RationalFn, rule: string) => {
    if (!sameFn(g, red)) wrongs.push({ content: math(`f(x) = ${fnLatexOf(g)}`), rule })
  }
  for (const a of an.common) {
    const m = multOf(f.num, a)
    const n = multOf(f.den, a)
    if (m !== n) {
      push({ num: setMult(red.num, a, 0), den: setMult(red.den, a, 0) }, 'unt-cancel-power')
      push({ num: setMult(red.num, a, n > m ? n - m : 0), den: setMult(red.den, a, m > n ? m - n : 0) }, 'unt-cancel-side')
    }
    const flips = [spec.numW, spec.denW].filter((w) => w.pieces.some((p) => p.kind === 'lin' && p.root === a && p.k === -1 && p.mult % 2 === 1)).length
    if (flips === 1) push({ num: { ...red.num, c: -red.num.c }, den: red.den }, 'unt-cancel-minus')
  }
  // oben kürzt sich alles weg: 0 statt 1 stehen lassen
  if (red.num.lins.length === 0 && !red.num.quad) wrongs.push({ content: math(`f(x) = \\frac{0}{${writingLatex(canonical({ ...red.den, c: Math.abs(red.den.c) }))}}`), rule: 'unt-cancel-zero' })
  // die Zahl vor den Klammern verloren (oben bzw. unten)
  if (Math.abs(red.num.c) !== 1 || Math.abs(red.den.c) !== 1) push({ num: { ...red.num, c: Math.sign(red.num.c) }, den: { ...red.den, c: Math.sign(red.den.c) } }, 'unt-cancel-lead')
  // (x + a) gegen (x - a) gekürzt
  const opposite = rootsOf(red.num).find((a) => a !== 0 && multOf(red.den, -a) > 0)
  if (opposite !== undefined) push({ num: setMult(red.num, opposite, multOf(red.num, opposite) - 1), den: setMult(red.den, -opposite, multOf(red.den, -opposite) - 1) }, 'unt-cancel-sign')
  // aus Summen gekürzt: (x - p)/(x - q) → p/q
  const single = (s: Side) => s.c === 1 && !s.quad && s.lins.length === 1 && s.lins[0].mult === 1 && s.lins[0].root !== 0
  if (single(red.num) && single(red.den)) wrongs.push({ content: math(`f(x) = ${ratLatex(ratDiv(rat(red.num.lins[0].root), rat(red.den.lins[0].root)))}`), rule: 'unt-cancel-sum' })
  const factorOf = (a: number) => (a === 0 ? 'x' : `(${linLatex(a)})`)
  const factors = an.common.map((a) => `${factorOf(a)}${Math.min(multOf(f.num, a), multOf(f.den, a)) > 1 ? `^{${Math.min(multOf(f.num, a), multOf(f.den, a))}}` : ''}`).join('')
  const excl = rootsOf(f.den).map((a) => `x \\ne ${a}`).join(',\\ ')
  return choiceStep(rng, {
    id: 'kuerzen',
    title: 'Kürzen',
    question: 'Kürze den Bruch so weit wie möglich.',
    correct: math(correct),
    wrongs,
    hint: 'Kürze nur Faktoren, die oben und unten stehen, und jeden nur so oft, wie er auf beiden Seiten vorkommt. $(a - x) = -(x - a)$.',
    explanation: {
      detailed: `Oben und unten steht $${factors}$: kürzen. Das gilt für $x \\in D_f$, also $${excl}$: $${correct}$.`,
      short: math(correct),
    },
    established: [`${correct} \\quad (${excl})`],
    cards: [CURVE_CARD.kuerzen],
  })
}

const gapLabel = (g: Gap) => (g.kind === 'hebbar' ? 'hebbare Lücke' : `Pol ${g.order}. Ordnung`)

function gapStep(rng: Rng, spec: Spec, g: Gap, k: number): GuidedStep {
  const wrongs: Wrong[] = []
  const add = (content: string, rule: string) => {
    if (content !== gapLabel(g)) wrongs.push({ content, rule })
  }
  const denDeg = sideDeg(spec.fn.den)
  if (g.kind === 'hebbar') {
    add(`Pol ${g.denMult}. Ordnung`, 'unt-removable-as-pole')
    add(`Nullstelle ${Math.max(1, g.numMult - g.denMult)}. Ordnung`, 'unt-gap-as-zero')
  } else if (g.numMult > 0) {
    add('hebbare Lücke', 'unt-pole-as-removable')
    add(`Pol ${g.denMult}. Ordnung`, 'unt-order-before-cancel')
    if (g.order >= 2) add('Pol 1. Ordnung', 'unt-order-exponent')
  } else {
    if (g.order >= 2) add('Pol 1. Ordnung', 'unt-order-exponent')
    if (denDeg >= 2 && denDeg <= 4) add(`Pol ${denDeg}. Ordnung`, 'unt-order-degree')
    add(`Nullstelle ${g.order}. Ordnung`, 'unt-den-as-zero')
  }
  const factor = g.at === 0 ? 'x' : `(${linLatex(g.at)})`
  const pow = (k: number) => (k === 1 ? factor : `${factor}^{${k}}`)
  const where = g.numMult === 0 ? `Im Zähler steht $${factor}$ nicht.` : `Der Faktor $${factor}$ steht im Nenner ${times(g.denMult)}, im Zähler ${times(g.numMult)}.`
  const after =
    g.kind === 'hebbar'
      ? ' Er kürzt sich ganz aus dem Nenner weg; die gekürzte Form ist an dieser Stelle definiert: hebbare Lücke.'
      : g.numMult === 0
        ? ` Im Nenner steht $${pow(g.denMult)}$: Pol ${g.order}. Ordnung, ${g.order % 2 === 1 ? 'mit' : 'ohne'} Vorzeichenwechsel.`
        : ` Nach dem Kürzen bleibt $${pow(g.order)}$ im Nenner: Pol ${g.order}. Ordnung, ${g.order % 2 === 1 ? 'mit' : 'ohne'} Vorzeichenwechsel.`
  return choiceStep(rng, {
    id: `luecke-${k + 1}`,
    title: 'Art der Lücke',
    question: `Was liegt bei $x = ${g.at}$ vor?`,
    correct: gapLabel(g),
    wrongs,
    hint: 'Kürze zuerst. Verschwindet der Faktor ganz aus dem Nenner, ist die Lücke hebbar; sonst ist es ein Pol, seine Ordnung ist die Hochzahl, die im Nenner übrig bleibt.',
    explanation: { detailed: `${where}${after}`, short: gapLabel(g) },
    established: [`x = ${g.at}:\\ \\text{${gapLabel(g)}}`],
    cards: [CURVE_CARD.luecken, CURVE_CARD.ordnung],
  })
}
const times = (k: number) => (k === 1 ? 'einmal' : k === 2 ? 'zweimal' : k === 3 ? 'dreimal' : `${k}-mal`)

function valueStep(rng: Rng, spec: Spec, an: Analysis, g: Gap, k: number): GuidedStep | null {
  const v = reducedValue(spec.fn, g.at)
  if (!v) return null
  const red = an.reduced
  // eingesetzt in Zähler und Nenner, wie die gekürzte Form dasteht (Befund der unabhängigen Prüfung)
  const s = shown(red.num, red.den)
  const zv = polyAt(sidePoly(s.num), rat(g.at))
  const nv = polyAt(sidePoly(s.den), rat(g.at))
  const wrongs: Wrong[] = []
  const add = (w: Rational | null, rule: string, text?: string) => {
    if (text) wrongs.push({ content: text, rule })
    else if (w && !ratEq(w, v)) wrongs.push({ content: math(ratLatex(w)), rule })
  }
  add(rat(1), 'unt-value-one')
  add(rat(0), 'unt-value-zero')
  add(null, 'unt-value-none', 'Der Grenzwert existiert nicht.')
  // nur in den Zähler eingesetzt (mit dem Minus davor); ohne Nenner gibt es diesen Fehler nicht
  if (s.hasDen) add(s.sign < 0 ? ratNeg(zv) : zv, 'unt-value-numerator')
  const red1 = fnLatexOf(red)
  const quotient = s.hasDen ? `${s.sign < 0 ? '-' : ''}\\frac{${ratLatex(zv)}}{${ratLatex(nv)}}` : ratLatex(zv)
  const valueLatex = ratLatex(v)
  return choiceStep(rng, {
    id: `wert-${k + 1}`,
    title: 'Wert an der Lücke',
    question: `Gegen welchen Wert geht $f(x)$ für $x \\to ${g.at}$?`,
    correct: math(valueLatex),
    wrongs,
    hint: `Setze $x = ${g.at}$ in die gekürzte Form ein.`,
    explanation: {
      detailed: `Für $x \\ne ${g.at}$ ist $f(x) = ${red1}$. Diese Form ist bei $x = ${g.at}$ definiert; einsetzen: ${quotient === valueLatex ? `$${valueLatex}$` : `$${quotient} = ${valueLatex}$`}. Mit diesem Wert lässt sich die Lücke schließen (stetige Ergänzung).`,
      short: math(`\\lim_{x \\to ${g.at}} f(x) = ${valueLatex}`),
    },
    established: [`\\lim_{x \\to ${g.at}} f(x) = ${valueLatex}`],
    cards: [CURVE_CARD.wert],
  })
}

const ordinal = (k: number) => `${k}. Ordnung`
function zerosText(zs: readonly Zero[]): string {
  if (zs.length === 0) return 'keine Nullstellen'
  const parts = [...zs].sort((a, b) => a.at - b.at).map((z) => `$x = ${z.at}$ (${ordinal(z.order)})`)
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} und ${parts.at(-1)}`
}
const zerosLatex = (zs: readonly Zero[]) =>
  zs.length === 0 ? '\\text{keine Nullstellen}' : `\\text{Nullstellen: } ${[...zs].sort((a, b) => a.at - b.at).map((z) => `x = ${z.at}\\ (\\text{${ordinal(z.order)}})`).join(',\\ ')}`

function zerosStep(rng: Rng, spec: Spec, an: Analysis): GuidedStep {
  const f = spec.fn
  const correct = zerosText(an.zeros)
  const wrongs: Wrong[] = []
  const add = (zs: readonly Zero[], rule: string) => {
    const text = zerosText(zs)
    if (text !== correct) wrongs.push({ content: text, rule })
  }
  const commonZeros = an.common.map((a) => ({ at: a, order: Math.max(1, multOf(f.num, a) - multOf(f.den, a)) }))
  if (commonZeros.length > 0) add([...an.zeros, ...commonZeros], 'unt-gap-as-zero')
  if (an.zeros.some((z) => z.order >= 2)) add(an.zeros.map((z) => ({ at: z.at, order: 1 })), 'unt-order-exponent')
  add(an.zeros.map((z) => ({ at: -z.at, order: z.order })), 'unt-root-sign')
  const denOnly = f.den.lins.filter((l) => multOf(f.num, l.root) === 0)
  if (denOnly.length > 0) add(denOnly.map((l) => ({ at: l.root, order: l.mult })), 'unt-den-as-zero')
  if (hiddenRoots(spec.numW).includes(0) && an.zeros.some((z) => z.at === 0)) add(an.zeros.filter((z) => z.at !== 0), 'unt-x-lost')
  const numLatex = writingLatex(canonical(f.num))
  const fromNum = rootsOf(f.num)
  const out = an.common.length > 0 ? ` ${an.common.map((a) => `$x = ${a}$`).join(' und ')} ${an.common.length === 1 ? 'ist' : 'sind'} auch Nullstelle des Nenners und ${an.common.length === 1 ? 'gehört' : 'gehören'} nicht zu $D_f$: keine Nullstelle.` : ''
  const detailed =
    fromNum.length === 0
      ? `Der Zähler $${numLatex}$ wird nie $0$: keine Nullstellen.`
      : `Nullstellen kommen aus dem Zähler $${numLatex}$: ${fromNum.map((a) => `$x = ${a}$`).join(', ')}.${out} Die Ordnung ist die Hochzahl des Faktors: ${correct}.`
  return choiceStep(rng, {
    id: 'nullstellen',
    title: 'Nullstellen',
    question: 'Gib alle Nullstellen von $f$ mit ihrer Ordnung an.',
    correct,
    wrongs,
    hint: 'Nullstellen kommen aus dem Zähler, aber nur Stellen aus $D_f$ zählen. Die Ordnung ist die Hochzahl des Faktors.',
    explanation: { detailed, short: correct },
    established: [zerosLatex(an.zeros)],
    cards: [CURVE_CARD.nullstellen, CURVE_CARD.ordnung],
  })
}

// ---------------------------------------------------------------- Schnittpunkt mit der y-Achse (Schritt 6b-2)

const yPoint = (v: Rational) => math(`S_y\\left(0 \\mid ${ratLatex(v)}\\right)`)
export const NO_Y_INTERCEPT = 'kein Schnittpunkt, denn $0 \\notin D_f$'
// f(0) exakt (null: 0 gehört nicht zu D_f)
export function yInterceptOf(fn: RationalFn): Rational | null {
  const nv = polyAt(sidePoly(fn.den), rat(0))
  return ratSign(nv) === 0 ? null : ratDiv(polyAt(sidePoly(fn.num), rat(0)), nv)
}
export const yInterceptLatex = (fn: RationalFn) => {
  const v = yInterceptOf(fn)
  return v ? `S_y\\left(0 \\mid ${ratLatex(v)}\\right)` : '\\text{kein Schnittpunkt mit der } y\\text{-Achse}'
}

// Schnittpunkt mit der y-Achse (nach den Nullstellen, wie in der Klausur „Achsenabschnitt“). Eigener Zufall aus der Funktion, damit
// die übrigen Schritte der Nummern bleiben, wie sie vor Schritt 6b-2 waren; null bei weniger als drei Antworten
function interceptStep(spec: Spec, an: Analysis): GuidedStep | null {
  const f = spec.fn
  const rng = createRng(`untersuchen-achse:${fracLatex(spec.numW, spec.denW)}`)
  const v = yInterceptOf(f)
  const zv = polyAt(sidePoly(f.num), rat(0))
  const nv = polyAt(sidePoly(f.den), rat(0))
  const leadQ = ratDiv(lead(sidePoly(f.num)), lead(sidePoly(f.den)))
  // Minus vor dem Bruch: Es gehört zum Zähler
  const minusFront = spec.numW.c === -1 && spec.numW.pieces.length > 0 && !(spec.denW.pieces.length === 0 && spec.denW.c === 1)
  const numName = minusFront ? 'der Zähler (mit dem Minus vor dem Bruch)' : 'der Zähler'
  const wrongs: Wrong[] = []
  let correct: string
  let detailed: string
  let established: string
  if (v) {
    correct = yPoint(v)
    if (!ratEq(leadQ, v)) wrongs.push({ content: yPoint(leadQ), rule: 'unt-yint-lead' })
    if (ratSign(v) !== 0) wrongs.push({ content: yPoint(ratNeg(v)), rule: 'unt-yint-sign' })
    else wrongs.push({ content: NO_Y_INTERCEPT, rule: 'unt-dom-numerator' })
    if (!ratEq(zv, v)) wrongs.push({ content: yPoint(zv), rule: 'unt-yint-numerator' })
    const quotient = ratEq(nv, rat(1)) ? '' : ` = \\frac{${ratLatex(zv)}}{${ratLatex(nv)}}`
    detailed =
      ratSign(v) === 0
        ? `Auf der $y$-Achse ist $x = 0$, und $0$ gehört zu $D_f$. Der Zähler wird dort $0$: $f(0) = 0$. Der Graph geht durch den Ursprung, $S_y\\left(0 \\mid 0\\right)$.`
        : `Auf der $y$-Achse ist $x = 0$, und $0$ gehört zu $D_f$. Mit $x = 0$ wird ${numName} $${ratLatex(zv)}$ und der Nenner $${ratLatex(nv)}$: $f(0)${quotient} = ${ratLatex(v)}$. Schnittpunkt $S_y\\left(0 \\mid ${ratLatex(v)}\\right)$.`
    established = `S_y\\left(0 \\mid ${ratLatex(v)}\\right)`
  } else {
    correct = NO_Y_INTERCEPT
    const gap = an.gaps.find((g) => g.at === 0)
    const hole = gap?.kind === 'hebbar' ? reducedValue(f, 0) : null
    if (hole) wrongs.push({ content: yPoint(hole), rule: 'unt-yint-gap' })
    wrongs.push({ content: yPoint(rat(0)), rule: 'unt-den-as-zero' })
    wrongs.push({ content: yPoint(leadQ), rule: 'unt-yint-lead' })
    if (ratSign(zv) !== 0) wrongs.push({ content: yPoint(zv), rule: 'unt-yint-numerator' })
    detailed =
      gap?.kind === 'hebbar'
        ? `Auf der $y$-Achse ist $x = 0$. Der Nenner wird dort $0$, also $0 \\notin D_f$. Bei $x = 0$ liegt eine hebbare Lücke: Der Kurve fehlt genau dort ein Punkt, sie hat ein Loch auf der $y$-Achse. Also gibt es keinen Schnittpunkt mit der $y$-Achse.`
        : `Auf der $y$-Achse ist $x = 0$. Der Nenner wird dort $0$, also $0 \\notin D_f$: Bei $x = 0$ liegt ein Pol, die $y$-Achse ist eine senkrechte Asymptote. Also gibt es keinen Schnittpunkt mit der $y$-Achse.`
    established = '\\text{kein Schnittpunkt mit der } y\\text{-Achse}'
  }
  const step = choiceStep(rng, {
    id: 'achse',
    title: 'Schnittpunkt mit der y-Achse',
    question: 'Wo schneidet der Graph von $f$ die $y$-Achse?',
    correct,
    wrongs,
    hint: 'Auf der $y$-Achse ist $x = 0$. Prüfe zuerst, ob $0$ zu $D_f$ gehört; dann setze $0$ in Zähler und Nenner ein.',
    explanation: { detailed, short: v ? correct : 'kein Schnittpunkt mit der $y$-Achse' },
    established: [established],
    cards: [CURVE_CARD.achse],
  })
  return step.choices.length >= 3 ? step : null
}

// ---------------------------------------------------------------- Vorzeichen

const isqrt = (q: number) => (Number.isInteger(Math.sqrt(q)) ? Math.sqrt(q) : null)
const replacePoint = (pts: readonly SignPoint[], at: number, p: SignPoint) => pts.map((v) => (v.at === at ? p : v))
const mark = (at: number, m: SignPoint['mark'], order: number): SignPoint => ({ at, mark: m, order, change: order % 2 === 1 })
// x² + q als (x − √q)(x + √q) zerlegt: zwei Stellen mehr, oben Nullstellen, unten Pole (nur, wo noch keine Stelle liegt)
function squaresSplit(spec: Spec, pts: readonly SignPoint[]): SignPoint[] | null {
  for (const [side, m] of [[spec.fn.num, 'N'], [spec.fn.den, 'P']] as const) {
    const q = side.quad ? isqrt(side.quad) : null
    if (q !== null && !pts.some((p) => Math.abs(p.at) === q)) return [...pts, mark(-q, m, 1), mark(q, m, 1)].sort((a, b) => a.at - b.at)
  }
  return null
}

// falsche Listen der Stellen: je Fehler die Stellen, die herauskämen
function pointWrongs(spec: Spec, an: Analysis, pts: readonly SignPoint[]): { readonly points: readonly SignPoint[]; readonly rule: string }[] {
  const out: { points: readonly SignPoint[]; rule: string }[] = []
  const add = (points: readonly SignPoint[], rule: string) => out.push({ points: [...points].sort((a, b) => a.at - b.at), rule })
  add(pts.filter((p) => p.mark !== 'P'), 'unt-sign-pole-forgotten')
  add(pts.map((p) => ({ ...p, at: -p.at })), 'unt-root-sign')
  if (pts.some((p) => p.mark !== 'H' && p.order >= 2)) add(pts.map((p) => (p.mark === 'H' ? p : mark(p.at, p.mark, 1))), 'unt-order-exponent')
  add(pts.map((p) => (p.mark === 'P' ? mark(p.at, 'N', p.order) : p)), 'unt-den-as-zero')
  for (const g of an.gaps) {
    if (g.kind === 'hebbar') {
      add(replacePoint(pts, g.at, mark(g.at, 'P', g.denMult)), 'unt-removable-as-pole')
      add(replacePoint(pts, g.at, mark(g.at, 'N', Math.max(1, g.numMult - g.denMult))), 'unt-gap-as-zero')
    } else if (g.numMult > 0) add(replacePoint(pts, g.at, mark(g.at, 'P', g.denMult)), 'unt-order-before-cancel')
  }
  const squares = squaresSplit(spec, pts)
  if (squares) add(squares, 'unt-sum-of-squares')
  if (hiddenRoots(spec.numW).includes(0) && pts.some((p) => p.at === 0 && p.mark === 'N')) add(pts.filter((p) => p.at !== 0), 'unt-x-lost')
  if (hiddenRoots(spec.denW).includes(0) && pts.some((p) => p.at === 0 && p.mark === 'P')) add(pts.filter((p) => p.at !== 0), 'unt-x-lost')
  const correct = pointsText(pts)
  return out.filter((w) => pointsText(w.points) !== correct)
}

const gapText = (g: Gap) => (g.kind === 'hebbar' ? `$x = ${g.at}$ hebbare Lücke (H)` : `$x = ${g.at}$ Pol ${g.order}. Ordnung (P${g.order})`)
const listText = (parts: readonly string[]) => (parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} und ${parts.at(-1)}`)

function pointsStep(rng: Rng, spec: Spec, an: Analysis, pts: readonly SignPoint[]): GuidedStep {
  const correct = pointsText(pts)
  const zeros = an.zeros.length === 0 ? 'Der Zähler hat keine Nullstelle in $D_f$.' : `Aus dem gekürzten Zähler, nur aus $D_f$: ${listText(an.zeros.map((z) => `$x = ${z.at}$ Nullstelle ${z.order}. Ordnung (N${z.order})`))}.`
  return choiceStep(rng, {
    id: 'stellen',
    title: 'Stellen im Vorzeichenschema',
    question: 'Welche Stellen gehören ins Vorzeichenschema? (N: Nullstelle, P: Pol, H: hebbare Lücke; die Zahl ist die Ordnung.)',
    correct,
    wrongs: pointWrongs(spec, an, pts).map((w) => ({ content: pointsText(w.points), rule: w.rule })),
    hint: 'Ins Vorzeichenschema gehören die Nullstellen des Nenners (Pole und hebbare Lücken) und die Nullstellen des Zählers aus $D_f$. Kürze zuerst: Die Ordnung ist die Hochzahl, die danach übrig bleibt.',
    explanation: {
      detailed: `Aus dem Nenner: ${listText(an.gaps.map(gapText))}. ${zeros} Der Größe nach: ${correct}.`,
      short: correct,
    },
    established: [pointsLatex(pts)],
    cards: [CURVE_CARD.vorzeichen, CURVE_CARD.ordnung],
  })
}

// falsche Vorzeichenschemata: je Fehler das ganze Schema, das herauskäme
function schemeWrongs(spec: Spec, an: Analysis, pts: readonly SignPoint[], correct: SignScheme): { readonly scheme: SignScheme; readonly rule: string }[] {
  const right = correct.signs.at(-1)!
  const out: { scheme: SignScheme; rule: string }[] = []
  const add = (points: readonly SignPoint[], rule: string, start = right) => out.push({ scheme: schemeOf(points, start), rule })
  add(pts, 'unt-sign-lead', right === 1 ? -1 : 1)
  if (pts.some((p) => p.mark !== 'H' && !p.change)) add(pts.map((p) => (p.mark === 'H' ? p : { ...p, change: true })), 'unt-sign-even-change')
  add(pts.filter((p) => p.mark !== 'P'), 'unt-sign-pole-forgotten')
  for (const g of an.gaps) {
    if (g.kind === 'hebbar') add(replacePoint(pts, g.at, mark(g.at, 'P', g.denMult)), 'unt-removable-as-pole')
    else if (g.numMult > 0) add(replacePoint(pts, g.at, mark(g.at, 'P', g.denMult)), 'unt-order-before-cancel')
  }
  const squares = squaresSplit(spec, pts)
  if (squares) add(squares, 'unt-sum-of-squares')
  return out.filter((w) => !sameScheme(w.scheme, correct))
}

const factorAt = (a: number) => (a === 0 ? 'x' : `(${linLatex(a)})`)
function walkText(p: SignPoint, sign: 1 | -1): string {
  const where =
    p.mark !== 'H'
      ? pointLabel(p)
      : p.order === 0
        ? 'H, der Faktor kürzt sich ganz weg'
        : `H, im gekürzten Zähler bleibt $${factorAt(p.at)}${p.order > 1 ? `^{${p.order}}` : ''}$`
  return `bei $x = ${p.at}$ (${where}): ${p.change ? 'VZW' : 'kein VZW'}, $${signLatex(sign)}$`
}

function schemeStep(rng: Rng, spec: Spec, an: Analysis, pts: readonly SignPoint[]): GuidedStep {
  const scheme = schemeOf(pts, rightSign(spec.fn))
  const lead = leadTerm(spec.fn)
  const approx = lead.reduced === lead.quotient ? lead.quotient : `${lead.quotient} = ${lead.reduced}`
  const walk = pts.map((p, k) => walkText(p, scheme.signs[k])).reverse()
  const sign = (s: 1 | -1) => (s === 1 ? 'positiv' : 'negativ')
  const latex = schemeLatex(scheme)
  return choiceStep(rng, {
    id: 'vorzeichen',
    title: 'Vorzeichenschema',
    question: 'Welches Vorzeichenschema hat $f$?',
    correct: math(latex),
    wrongs: schemeWrongs(spec, an, pts, scheme).map((w) => ({ content: math(schemeLatex(w.scheme)), rule: w.rule })),
    hint: 'Beginne ganz rechts mit dem Vorzeichen des Leitterms (höchste Potenz oben durch höchste Potenz unten, mit den Zahlen davor). Nach links wechselt das Vorzeichen nur an Stellen ungerader Ordnung.',
    explanation: {
      detailed: `Ganz rechts, für große $x$, zählen nur die höchsten Potenzen: $f(x) \\approx ${approx}$, ${sign(lead.right)}, also $${signLatex(lead.right)}$. Nach links wechselt das Vorzeichen nur an Stellen ungerader Ordnung: ${walk.join('; ')}. Kontrolle links: Für $x \\to -\\infty$ ist $${lead.reduced}$ ${sign(lead.left)}, wie im Schema. Mit den Faktoren in Zeilen:\n$${factorTableLatex(spec.fn, scheme, an)}$`,
      short: math(latex),
    },
    established: [schemeLatex(scheme, true)],
    cards: [CURVE_CARD.vorzeichen],
  })
}

// ---------------------------------------------------------------- Asymptoten (Schritt 6b-1)

const listOf = (xs: readonly number[]) => listText([...xs].sort((a, b) => a - b).map((a) => `$x = ${a}$`))
const verticalText = (xs: readonly number[]) => (xs.length === 0 ? 'keine senkrechte Asymptote' : listOf(xs))
const verticalLatex = (poles: readonly number[]) =>
  poles.length === 0 ? '\\text{keine senkrechte Asymptote}' : `\\text{senkrechte Asymptote${poles.length > 1 ? 'n' : ''}: } ${poles.map((a) => `x = ${a}`).join(',\\ ')}`
const polesOf = (an: Analysis) => an.gaps.filter((g) => g.kind === 'pol').map((g) => g.at)

// senkrechte Asymptoten (nur, wenn „Definitionsbereich und Lücken“ nicht gefragt ist; sonst stehen die Pole schon fest)
function verticalStep(rng: Rng, spec: Spec, an: Analysis): GuidedStep {
  const poles = polesOf(an)
  const correct = verticalText(poles)
  const wrongs: Wrong[] = []
  const add = (xs: readonly number[], rule: string) => {
    if (!sameSet(xs, poles)) wrongs.push({ content: verticalText([...new Set(xs)]), rule })
  }
  if (an.gaps.some((g) => g.kind === 'hebbar')) add(an.gaps.map((g) => g.at), 'unt-removable-as-pole')
  if (an.zeros.length > 0) add(an.zeros.map((z) => z.at), 'unt-asy-vertical-zeros')
  add(poles.map((a) => -a), 'unt-root-sign')
  if (hiddenRoots(spec.denW).includes(0) && poles.includes(0)) add(poles.filter((a) => a !== 0), 'unt-x-lost')
  const q = spec.fn.den.quad ? isqrt(spec.fn.den.quad) : null
  if (q !== null) add([...poles, q, -q], 'unt-sum-of-squares')
  const gapsText = an.gaps
    .map((g) =>
      g.kind === 'pol'
        ? // ohne Hochzahl: Die Ordnung fragt später das Vorzeichenschema (Befund der unabhängigen Prüfung)
          `Bei $x = ${g.at}$ bleibt der Faktor $${factorAt(g.at)}$ nach dem Kürzen im Nenner: Pol, $\\lvert f(x)\\rvert$ wächst über alle Grenzen.`
        : `Bei $x = ${g.at}$ kürzt sich $${factorAt(g.at)}$ ganz weg: hebbare Lücke, dort ist keine Asymptote.`,
    )
    .join(' ')
  return choiceStep(rng, {
    id: 'senkrecht',
    title: 'Senkrechte Asymptoten',
    question: 'Wo hat $f$ senkrechte Asymptoten?',
    correct,
    wrongs,
    hint: 'Senkrechte Asymptoten liegen an den Polen: Nullstellen des Nenners, deren Faktor sich nicht ganz wegkürzt.',
    explanation: { detailed: `Senkrechte Asymptoten liegen an den Polen. ${gapsText} Also: ${correct}.`, short: correct },
    established: [verticalLatex(poles)],
    cards: [CURVE_CARD.asymptoten, CURVE_CARD.luecken],
  })
}

// Wert einer Zerlegung h + R/N als ein Polynom h·N + R (zwei Zerlegungen sind gleich viel wert, wenn es gleich ist)
const splitValue = (h: Poly, r: Poly, den: Poly) => polyAdd(polyMul(h, den), r)

// Gekürzt und ausmultipliziert, wie es in der Polynomdivision dasteht
const reducedFracLatex = (asy: Asymptote) => `\\frac{${ratPolyLatex(asy.num)}}{${ratPolyLatex(asy.den)}}`
const reducedNote = (spec: Spec, an: Analysis, asy: Asymptote) =>
  an.common.length > 0
    ? `Gekürzt und ausmultipliziert ist $f(x) = ${reducedFracLatex(asy)}$ (für $${rootsOf(spec.fn.den).map((a) => `x \\ne ${a}`).join(',\\ ')}$). `
    : `Ausmultipliziert ist $f(x) = ${reducedFracLatex(asy)}$. `

// Rechenweg der Polynomdivision in Sätzen
function divisionSentences(asy: Asymptote): string {
  const { steps } = polyDivide(asy.num, asy.den)
  const parts = steps.map(
    (st) =>
      `$${leadTermLatex(st.before)} : ${leadTermLatex(asy.den)} = ${termLatex(st.term)}$, mal Nenner: $${termLatex(st.term)} \\cdot (${ratPolyLatex(asy.den)}) = ${ratPolyLatex(st.product)}$, abziehen: Rest $${ratPolyLatex(st.after)}$.`,
  )
  return `Polynomdivision $(${ratPolyLatex(asy.num)}) : (${ratPolyLatex(asy.den)})$:\n${parts.join('\n')}\nDer Rest hat einen kleineren Grad als der Nenner: fertig.`
}

// Polynomdivision f = h + R/N; null, wenn es weniger als zwei typische Fehler gibt (dann steht sie in der Erklärung der Asymptote)
function divisionStep(rng: Rng, spec: Spec, an: Analysis, asy: Asymptote): GuidedStep | null {
  const correct = `f(x) = ${splitLatex(asy.h, asy.rest, asy.den)}`
  const value = splitValue(asy.h, asy.rest, asy.den)
  const wrongs: Wrong[] = []
  for (const [mode, rule] of [['sign', 'unt-div-sign'], ['lead', 'unt-div-lead']] as const) {
    const d = polyDivide(asy.num, asy.den, mode)
    if (!samePoly(splitValue(d.q, d.r, asy.den), value) && !isZeroPoly(d.r)) wrongs.push({ content: math(`f(x) = ${splitLatex(d.q, d.r, asy.den)}`), rule })
  }
  if (ratSign(lead(asy.rest)) < 0) wrongs.push({ content: math(`f(x) = ${splitLatex(asy.h, polyScale(asy.rest, rat(-1)), asy.den)}`), rule: 'unt-div-rest-sign' })
  const step = choiceStep(rng, {
    id: 'division',
    title: 'Polynomdivision',
    question: `${reducedNote(spec, an, asy)}Teile mit Polynomdivision: $(${ratPolyLatex(asy.num)}) : (${ratPolyLatex(asy.den)})$.`,
    correct: math(correct),
    wrongs,
    hint: 'Teile die höchste Potenz des Rests durch die höchste Potenz des Nenners, multipliziere das Ergebnis mit dem ganzen Nenner und ziehe es ab. Wiederhole, bis der Rest einen kleineren Grad hat als der Nenner.',
    explanation: { detailed: `${divisionSentences(asy)} Also $${correct}$.`, short: math(correct) },
    established: [correct],
    cards: [CURVE_CARD.division],
  })
  return step.choices.length >= 3 ? step : null
}

// Leitkoeffizient, wie er vorn steht, wenn eine Seite aufsteigend dasteht (für „vordere Zahlen geteilt“); sonst null
function firstCoef(w: Writing): Rational | null {
  if (w.pieces.length !== 1 || w.pieces[0].kind !== 'expanded' || w.pieces[0].order !== 'asc') return null
  const p = writingPoly(w)
  const k = p.findIndex((c) => ratSign(c) !== 0)
  return k >= 0 && k < p.length - 1 ? p[k] : null
}

const NO_ASYMPTOTE = 'keine Asymptote, $\\lvert f(x)\\rvert \\to \\infty$'

function asymptoteStep(rng: Rng, spec: Spec, an: Analysis, asy: Asymptote, withDivision: boolean): GuidedStep {
  const correct = asymptoteLatex(asy.h)
  const ab = ratDiv(lead(asy.num), lead(asy.den))
  const wrongs: Wrong[] = []
  const add = (h: Poly, rule: string) => {
    if (!samePoly(h, asy.h)) wrongs.push({ content: math(asymptoteLatex(h)), rule })
  }
  // Grade wie in der angezeigten Funktion (ihr Unterschied ist derselbe wie nach dem Kürzen), passend zum Quotienten der Leitterme
  const n = sideDeg(spec.fn.num)
  const m = sideDeg(spec.fn.den)
  const lt = leadTerm(spec.fn)
  const approx = lt.reduced === lt.quotient ? lt.quotient : `${lt.quotient} = ${lt.reduced}`
  let detailed: string
  if (asy.kind === 'null') {
    add([ab], 'unt-asy-degree')
    wrongs.push({ content: NO_ASYMPTOTE, rule: 'unt-asy-swapped' })
    detailed = `Der Zählergrad ${n} ist kleiner als der Nennergrad ${m}: Für große $\\lvert x\\rvert$ wächst der Nenner schneller, $f(x) \\approx ${approx} \\to 0$. Waagrechte Asymptote: die $x$-Achse, $${correct}$.`
  } else if (asy.kind === 'waagrecht') {
    add([], 'unt-asy-degree')
    add([ratDiv(rat(1), ab)], 'unt-asy-inverted')
    const flipped = [spec.numW, spec.denW].some((w) => w.pieces.some((p) => p.kind === 'lin' && p.k < 0))
    if (ratSign(ab) < 0 || flipped) add([ratNeg(ab)], 'unt-asy-lead-sign')
    const fn = firstCoef(spec.numW)
    const fd = firstCoef(spec.denW)
    if (fn || fd) add([ratDiv(fn ?? lead(asy.num), fd ?? lead(asy.den))], 'unt-asy-first-coef')
    detailed = `Zählergrad und Nennergrad sind gleich (${n}): Für große $\\lvert x\\rvert$ zählen nur die höchsten Potenzen, $f(x) \\approx ${approx}$. Waagrechte Asymptote: $${correct}$ (Leitkoeffizient oben durch Leitkoeffizient unten).`
  } else {
    add([rat(0), ab], 'unt-asy-lead-only')
    wrongs.push({ content: math(`y = ${splitLatex(asy.h, asy.rest, asy.den)}`), rule: 'unt-asy-with-rest' })
    add([ab], 'unt-asy-degree')
    add([], 'unt-asy-swapped')
    const division = withDivision ? '' : `${reducedNote(spec, an, asy)}${divisionSentences(asy)} `
    detailed = `Der Zählergrad ${n} ist um $1$ größer als der Nennergrad ${m}: schräge Asymptote. ${division}Aus $f(x) = ${splitLatex(asy.h, asy.rest, asy.den)}$: Der Rest hat einen kleineren Grad als der Nenner und geht für $x \\to \\pm\\infty$ gegen $0$. Also nähert sich $f$ der Geraden $${correct}$.`
  }
  return choiceStep(rng, {
    id: 'asymptote',
    title: 'Asymptote für x gegen unendlich',
    question: 'Welche Asymptote hat $f$ für $x \\to \\pm\\infty$?',
    correct: math(correct),
    wrongs,
    hint: 'Vergleiche Zählergrad und Nennergrad: kleiner gibt $y = 0$, gleich den Quotienten der Leitkoeffizienten, um $1$ größer eine schräge Gerade aus der Polynomdivision (ohne den Rest).',
    explanation: { detailed, short: math(correct) },
    established: [`\\text{${asyName(asy.kind)}: } ${correct}`],
    cards: [CURVE_CARD.asymptoten, ...(asy.kind === 'schraeg' && !withDivision ? [CURVE_CARD.division] : [])],
  })
}
const asyName = (k: AsyKind) => (k === 'schraeg' ? 'schräge Asymptote' : 'waagrechte Asymptote')

const sideWord = (s: 1 | -1) => (s > 0 ? 'oben' : 'unten')
export const approachText = (right: 1 | -1, left: 1 | -1) => `für $x \\to +\\infty$ von ${sideWord(right)}, für $x \\to -\\infty$ von ${sideWord(left)}`
const approachLatex = (right: 1 | -1, left: 1 | -1) => `x \\to +\\infty:\\ \\text{von ${sideWord(right)}},\\quad x \\to -\\infty:\\ \\text{von ${sideWord(left)}}`
// beim Ergebnis in zwei Zeilen (in einer passte es am Handy nicht in die Breite)
const approachLines = (right: 1 | -1, left: 1 | -1) => [`x \\to +\\infty:\\ \\text{von ${sideWord(right)}}`, `x \\to -\\infty:\\ \\text{von ${sideWord(left)}}`]

function approachStep(rng: Rng, spec: Spec, an: Analysis, asy: Asymptote, divisionShown: boolean): GuidedStep {
  const { right, left } = asy
  const flip = (s: 1 | -1) => (s > 0 ? -1 : 1) as 1 | -1
  const correct = approachText(right, left)
  const wrongs: Wrong[] = [
    { content: approachText(flip(right), flip(left)), rule: 'unt-asy-side' },
    { content: approachText(right, flip(left)), rule: 'unt-asy-side-left' },
  ]
  // y = 0: der Leitterm der angezeigten Funktion wie bei der Frage nach der Asymptote; sonst der Leitterm des Rests
  const lt = leadTerm(spec.fn)
  const r = asy.kind === 'null' ? { quotient: lt.quotient, reduced: lt.reduced } : restLeadLatex(asy.rest, asy.den)
  if (asy.kind !== 'null') wrongs.push({ content: approachText(lt.right, lt.left), rule: 'unt-asy-side-from-f' })
  const approx = r.quotient === r.reduced ? r.reduced : `${r.quotient} = ${r.reduced}`
  const asyLatex = asymptoteLatex(asy.h)
  const single = asy.h.filter((c) => ratSign(c) !== 0).length === 1 && ratSign(lead(asy.h)) > 0
  const minusH = single ? ratPolyLatex(asy.h) : `(${ratPolyLatex(asy.h)})`
  const sides = `Für $x \\to +\\infty$ ist das ${right > 0 ? 'positiv: Die Kurve liegt über' : 'negativ: Die Kurve liegt unter'} der Asymptote (von ${sideWord(right)}), für $x \\to -\\infty$ ${left > 0 ? 'positiv: darüber' : 'negativ: darunter'} (von ${sideWord(left)}).`
  const detailed =
    asy.kind === 'null'
      ? `Die Asymptote ist $y = 0$, also entscheidet das Vorzeichen von $f$ selbst. Für große $\\lvert x\\rvert$ ist $f(x) \\approx ${approx}$. ${sides}`
      : `${divisionShown ? '' : `${reducedNote(spec, an, asy)}${divisionSentences(asy)} Also $f(x) = ${splitLatex(asy.h, asy.rest, asy.den)}$.\n`}Der Abstand zur Asymptote ist der Rest der Polynomdivision: $f(x) - ${minusH} = ${splitLatex([], asy.rest, asy.den)}$. Für große $\\lvert x\\rvert$ ist er $\\approx ${approx}$. ${sides}`
  return choiceStep(rng, {
    id: 'annaeherung',
    title: 'Annäherung an die Asymptote',
    question: `Von welcher Seite nähert sich der Graph der Asymptote $${asyLatex}$?`,
    correct,
    wrongs,
    hint: 'Entscheidend ist das Vorzeichen des Rests $f(x) - h(x)$ für große $\\lvert x\\rvert$: Leitterm oben durch Leitterm unten. Positiv heißt von oben. Links ist $x$ negativ.',
    explanation: { detailed, short: correct },
    established: [approachLatex(right, left)],
    cards: [CURVE_CARD.annaeherung, ...(divisionShown ? [] : [CURVE_CARD.division])],
  })
}

function asymptoteSteps(rng: Rng, spec: Spec, an: Analysis, gapsAsked: boolean): GuidedStep[] {
  const asy = asymptoteOf(spec.fn, an)!
  const out: GuidedStep[] = []
  if (!gapsAsked) out.push(verticalStep(rng, spec, an))
  // schräg: erst teilen, dann ablesen; waagrecht: erst die Leitkoeffizienten, dann teilen (für den Rest); y = 0: ohne Teilen. Ohne eigenen
  // Schritt steht die Division in der Erklärung der Asymptote (schräg) bzw. der Annäherung (waagrecht)
  let divisionShown = asy.kind === 'null'
  if (asy.kind === 'schraeg') {
    const div = divisionStep(rng, spec, an, asy)
    if (div) out.push(div)
    out.push(asymptoteStep(rng, spec, an, asy, div !== null))
    divisionShown = true
  } else {
    out.push(asymptoteStep(rng, spec, an, asy, false))
    if (asy.kind === 'waagrecht') {
      const div = divisionStep(rng, spec, an, asy)
      if (div) out.push(div)
      divisionShown = div !== null
    }
  }
  out.push(approachStep(rng, spec, an, asy, divisionShown))
  return out
}

// Bedingungen an Aufgaben mit Asymptoten: gewünschte Art, mindestens ein Pol, einfache Zahlen in der Division (bis Stufe 2 ganze im
// Polynom h), kurze Formeln, und die Kurve schneidet ihre Asymptote nur nah bei den Stellen (sonst zeigte das Bild am Rand die falsche
// Seite)
const MAX_H_NUM = 20
const MAX_DIV_COEF = 120
const MAX_SPLIT_LATEX = 80
const MAX_CROSSING = 8
function asymptoteAcceptable(fn: RationalFn, an: Analysis, kind: AsyKind, level: Level): boolean {
  const asy = asymptoteOf(fn, an)
  if (!asy || asy.kind !== kind || !an.gaps.some((g) => g.kind === 'pol')) return false
  if (asy.h.some((c) => c.d > 3n || (level <= 2 && !isInteger(c)) || Math.abs(Number(c.n)) > MAX_H_NUM)) return false
  const { steps } = polyDivide(asy.num, asy.den)
  for (const st of steps) for (const p of [st.product, st.after]) if (p.some((c) => !isInteger(c) && c.d > 3n) || p.some((c) => Math.abs(Number(c.n)) > MAX_DIV_COEF)) return false
  if (asy.rest.some((c) => !isInteger(c) || Math.abs(Number(c.n)) > MAX_COEF)) return false
  if (splitLatex(asy.h, asy.rest, asy.den).length > MAX_SPLIT_LATEX) return false
  return asyCrossings(asy).every((x) => Math.abs(x) <= MAX_CROSSING)
}

// ---------------------------------------------------------------- Aufgabe

// falsche Skizzen für die Form (nur mit der Frage)
const sketchPattern = (steps: readonly GuidedStep[]) => {
  const st = steps.find((x) => x.id === 'skizze')
  return st ? [`S${st.choices.flatMap((c) => (c.errorRuleId ? [c.errorRuleId.replace('unt-', '')] : [])).sort().join('/')}`] : []
}

// Art der Asymptote und Seiten der Annäherung für die Form (nur mit der Frage)
function asymptotePattern(fn: RationalFn, an: Analysis, questions: readonly CurveQuestion[]): string[] {
  if (!questions.includes('asymptoten')) return []
  const asy = asymptoteOf(fn, an)!
  return [`A${asy.kind[0]}${asy.right > 0 ? '+' : '-'}${asy.left > 0 ? '+' : '-'}`]
}

// ---------------------------------------------------------------- Skizze (Schritt 6b-3)

const branch = (s: 1 | -1) => (s > 0 ? 'oben' : 'unten')
// Merkmal für Merkmal, woran man die passende Skizze erkennt
function sketchExplanation(spec: Spec, an: Analysis): Explanation {
  const f = sketchFeatures(spec.fn, { kind: 'right' }, an)
  const lines = f.points.map((p, k) => {
    if (p.kind === 'hole') return `Hebbare Lücke bei $x = ${p.at}$: Die Kurve läuft ohne Sprung durch, nur der Punkt $\\left(${p.at} \\mid ${ratLatex(p.value)}\\right)$ fehlt (Kringel).`
    const [l, r] = [f.signs[k], f.signs[k + 1]]
    if (p.kind === 'zero')
      return `Nullstelle ${p.order}. Ordnung bei $x = ${p.at}$: ${p.order % 2 === 1 ? 'Die Kurve geht durch die $x$-Achse.' : 'Die Kurve berührt die $x$-Achse nur.'}`
    return `Pol ${p.order}. Ordnung bei $x = ${p.at}$: ${l === r ? `Beide Äste gehen nach ${branch(l)}.` : `Links geht der Ast nach ${branch(l)}, rechts nach ${branch(r)}.`}`
  })
  const asy = asymptoteOf(spec.fn, an)!
  const where = asy.kind === 'null' ? 'die $x$-Achse' : `$ {${f.asymptoteLatex}}$`
  lines.push(`Für $x \\to \\pm\\infty$ nähert sich die Kurve ${where}: ${approachText(f.right, f.left)}.`)
  lines.push(`Ganz rechts liegt die Kurve ${f.signs.at(-1)! > 0 ? 'über' : 'unter'} der $x$-Achse (Vorzeichen des Leitterms). Nur eine der Skizzen hat alle diese Merkmale.`)
  return { detailed: lines.join('\n'), short: 'Pole, Nullstellen mit Ordnung, Asymptote mit Annäherung und Vorzeichen ganz rechts vergleichen.' }
}

function sketchStep(rng: Rng, spec: Spec, an: Analysis): GuidedStep {
  const wrongs = pickSketchWrongs(rng, sketchCandidates(spec.fn, an), spec.fn)
  const variants: SketchVariant[] = [{ kind: 'right' }, ...wrongs]
  const seen = new Set<string>()
  const choices: Choice[] = []
  variants.forEach((v, i) => {
    const content = describeSketch(sketchFeatures(spec.fn, v, an))
    if (seen.has(content)) return
    seen.add(content)
    const curveSketch = { fn: spec.fn, variant: v }
    choices.push(v.kind === 'right' ? { id: 'richtig', content, correct: true, curveSketch } : { id: `falsch-${i}`, content, correct: false, errorRuleId: v.rule, whyWrong: curveErrorRule(v.rule).why, curveSketch })
  })
  const cards = [CURVE_CARD.skizze, ...wrongs.map((v) => (v.kind === 'right' ? CURVE_CARD.skizze : curveErrorRule(v.rule).card))]
  return {
    id: 'skizze',
    title: 'Skizze',
    question: 'Welche Skizze passt zu $f$?',
    choices: rng.shuffle(choices),
    hint: 'Geh die Merkmale durch: Wo liegen Pole und Nullstellen, und ist ihre Ordnung gerade (kein Vorzeichenwechsel) oder ungerade? Welche Asymptote, und von welcher Seite kommt die Kurve? Ganz rechts hat $f$ das Vorzeichen des Leitterms.',
    explanation: sketchExplanation(spec, an),
    established: [],
    cards: [...new Set(cards)],
  }
}

const MAX_LATEX = 72
const MAX_COEF = 60
const MAX_SIGN_POINTS = 4

function stepsOf(rng: Rng, spec: Spec, an: Analysis, questions: readonly CurveQuestion[], level: Level, vertical = false): GuidedStep[] {
  const gaps = questions.includes('luecken')
  const zeros = questions.includes('nullstellen')
  const signs = questions.includes('vorzeichen')
  const asym = questions.includes('asymptoten')
  const sketch = questions.includes('skizze')
  const steps: GuidedStep[] = []
  if (needsFactoring(spec.denW)) steps.push(factorStep(rng, 'den', spec.fn.den, spec.denW))
  if (gaps) steps.push(domainStep(rng, spec, an))
  if (needsFactoring(spec.numW) && (zeros || signs || sketch || an.common.length > 0)) steps.push(factorStep(rng, 'num', spec.fn.num, spec.numW))
  if (gaps) {
    if (an.common.length > 0 && level >= 2) {
      const step = cancelStep(rng, spec, an)
      if (step.choices.length >= 3) steps.push(step)
    }
    an.gaps.forEach((g, k) => {
      steps.push(gapStep(rng, spec, g, k))
      if (g.kind === 'hebbar' && level >= 2) {
        const v = valueStep(rng, spec, an, g, k)
        if (v) steps.push(v)
      }
    })
  }
  if (zeros) {
    steps.push(zerosStep(rng, spec, an))
    // Schnittpunkt mit der y-Achse (Schritt 6b-2, eigener Zufall)
    const y = interceptStep(spec, an)
    if (y) steps.push(y)
  }
  // Asymptoten wie in der Klausur vor dem Vorzeichenschema (Schritt 6b-1); in der Klausuraufgabe auch die senkrechten
  if (asym) steps.push(...asymptoteSteps(rng, spec, an, gaps && !vertical))
  if (signs) {
    // Stellen mit Art und Ordnung, wenn sie nicht schon aus Lücken und Nullstellen feststehen; dann das Schema
    const pts = signPoints(spec.fn, an)
    if (!(gaps && zeros)) steps.push(pointsStep(rng, spec, an, pts))
    steps.push(schemeStep(rng, spec, an, pts))
  }
  // Skizze wählen (Schritt 6b-3) zum Schluss, wenn alle Merkmale feststehen
  if (sketch) steps.push(sketchStep(rng, spec, an))
  return steps
}

const INSTRUCTION: Readonly<Record<string, string>> = {
  luecken: 'Bestimme den Definitionsbereich und die Art jeder Definitionslücke.',
  nullstellen: 'Bestimme die Nullstellen von $f$ mit ihrer Ordnung.',
  'luecken+nullstellen': 'Bestimme Definitionsbereich, Definitionslücken und Nullstellen von $f$.',
  vorzeichen: 'Stelle das Vorzeichenschema von $f$ auf.',
  'luecken+vorzeichen': 'Bestimme Definitionsbereich und Definitionslücken von $f$ und stelle das Vorzeichenschema auf.',
  'nullstellen+vorzeichen': 'Bestimme die Nullstellen von $f$ mit ihrer Ordnung und stelle das Vorzeichenschema auf.',
  'luecken+nullstellen+vorzeichen': 'Bestimme Definitionsbereich, Definitionslücken und Nullstellen von $f$ und stelle das Vorzeichenschema auf.',
  asymptoten: 'Bestimme alle Asymptoten von $f$ und von welcher Seite sich der Graph für $x \\to \\pm\\infty$ nähert.',
  'luecken+asymptoten': 'Bestimme Definitionsbereich, Definitionslücken und Asymptoten von $f$ mit der Annäherung für $x \\to \\pm\\infty$.',
  'nullstellen+asymptoten': 'Bestimme die Nullstellen von $f$ mit ihrer Ordnung und alle Asymptoten mit der Annäherung für $x \\to \\pm\\infty$.',
  'vorzeichen+asymptoten': 'Bestimme alle Asymptoten von $f$ mit der Annäherung für $x \\to \\pm\\infty$ und stelle das Vorzeichenschema auf.',
  'luecken+vorzeichen+asymptoten': 'Bestimme Definitionsbereich, Definitionslücken und Asymptoten von $f$ und stelle das Vorzeichenschema auf.',
  'luecken+nullstellen+vorzeichen+asymptoten': 'Untersuche $f$: Definitionsbereich, Definitionslücken, Nullstellen, Asymptoten und Vorzeichenschema.',
  skizze: 'Welche Skizze zeigt den Graphen von $f$?',
  'vorzeichen+skizze': 'Stelle das Vorzeichenschema von $f$ auf und wähle die passende Skizze.',
  'asymptoten+skizze': 'Bestimme alle Asymptoten von $f$ mit der Annäherung für $x \\to \\pm\\infty$ und wähle die passende Skizze.',
  'vorzeichen+asymptoten+skizze': 'Bestimme alle Asymptoten von $f$, stelle das Vorzeichenschema auf und wähle die passende Skizze.',
  'luecken+nullstellen+vorzeichen+asymptoten+skizze': 'Untersuche $f$: Definitionsbereich, Definitionslücken, Nullstellen, Asymptoten und Vorzeichenschema, dann die Skizze.',
}

function resultLines(spec: Spec, an: Analysis, questions: readonly CurveQuestion[], level: Level, withIntercept: boolean): string[] {
  const lines: string[] = []
  if (questions.includes('luecken')) {
    lines.push(`D_f = ${domainLatex(rootsOf(spec.fn.den))}`)
    for (const g of an.gaps) {
      const v = g.kind === 'hebbar' && level >= 2 ? reducedValue(spec.fn, g.at) : null
      lines.push(`x = ${g.at}:\\ \\text{${gapLabel(g)}}${v ? `,\\ f(x) \\to ${ratLatex(v)}` : ''}`)
    }
  }
  if (questions.includes('nullstellen')) lines.push(zerosLatex(an.zeros), ...(withIntercept ? [yInterceptLatex(spec.fn)] : []))
  if (questions.includes('asymptoten')) {
    const asy = asymptoteOf(spec.fn, an)!
    lines.push(verticalLatex(polesOf(an)), `\\text{${asyName(asy.kind)}: } ${asymptoteLatex(asy.h)}`, ...approachLines(asy.right, asy.left))
  }
  if (questions.includes('vorzeichen')) lines.push(schemeLatex(schemeOf(signPoints(spec.fn, an), rightSign(spec.fn)), true))
  if (questions.includes('skizze')) {
    // Stellen je Art in einer Zeile, wenn sie nicht schon dastehen
    if (!questions.includes('vorzeichen') && !(questions.includes('luecken') && questions.includes('nullstellen'))) {
      const pts = signPoints(spec.fn, an)
      const kinds = [
        ['P', 'Pole'],
        ['N', 'Nullstellen'],
        ['H', 'hebbare Lücken'],
      ] as const
      for (const [mark, name] of kinds) {
        const of = pts.filter((p) => p.mark === mark)
        if (of.length > 0) lines.push(`\\text{${name}: } ${of.map((p) => `x = ${p.at}${mark === 'H' ? '' : `\\ (\\text{${pointLabel(p)}})`}`).join(',\\ ')}`)
      }
    }
    if (!questions.includes('asymptoten')) {
      const asy = asymptoteOf(spec.fn, an)!
      lines.push(`\\text{${asy.kind === 'null' ? 'Asymptote' : asyName(asy.kind)}: } ${asymptoteLatex(asy.h)}`, ...approachLines(asy.right, asy.left))
    }
  }
  return lines
}

function acceptable(spec: Spec, an: Analysis, questions: readonly CurveQuestion[], level: Level, asyKind?: AsyKind): boolean {
  const { fn } = spec
  if (questions.includes('luecken') && (an.gaps.length === 0 || an.gaps.length > 3)) return false
  if (questions.includes('nullstellen') && rootsOf(fn.num).length === 0) return false
  // Vorzeichen: mindestens ein Pol und zwei bis vier Stellen
  if (questions.includes('vorzeichen')) {
    const pts = signPoints(fn, an)
    if (!pts.some((p) => p.mark === 'P') || pts.length < 2 || pts.length > MAX_SIGN_POINTS) return false
  }
  // nach dem Kürzen nicht konstant
  if (sideDeg(an.reduced.num) === 0 && sideDeg(an.reduced.den) === 0) return false
  if ((questions.includes('asymptoten') || questions.includes('skizze')) && !asymptoteAcceptable(fn, an, asyKind ?? 'null', level)) return false
  // Skizze (Schritt 6b-3): mindestens ein Pol, höchstens vier Stellen
  if (questions.includes('skizze')) {
    const pts = signPoints(fn, an)
    if (!pts.some((p) => p.mark === 'P') || pts.length > MAX_SIGN_POINTS) return false
  }
  for (const s of [fn.num, fn.den]) if (sidePoly(s).some((c) => Math.abs(Number(c.n)) > MAX_COEF)) return false
  for (const w of [spec.numW, spec.denW]) for (const p of w.pieces) if (piecePoly(p).some((c) => Math.abs(Number(c.n)) > MAX_COEF)) return false
  if (!samePoly(writingPoly(spec.numW), sidePoly(fn.num)) || !samePoly(writingPoly(spec.denW), sidePoly(fn.den))) throw new Error('Schreibweise passt nicht zur Funktion')
  if (fracLatex(spec.numW, spec.denW).length > MAX_LATEX) return false
  // keine zwei gleichen Faktoren x² + q oben und unten
  return !(fn.num.quad && fn.den.quad)
}

// exam: Funktion wie in der Klausuraufgabe (M13 Schritt 6b-2), dann auch mit „Definitionsbereich und Lücken“ der Schritt „Senkrechte
// Asymptoten“
export function buildCurve(rng: Rng, level: Level, questions: readonly CurveQuestion[], asyKind?: AsyKind, exam?: ExamCurve): Omit<CurveTask, 'ref'> | null {
  const spec = randomSpec(rng, level, exam ? examConfig(level, exam) : CONFIGS[level])
  if (!spec) return null
  const an = analyze(spec.fn)
  if (!acceptable(spec, an, questions, level, asyKind)) return null
  const plain = stepsOf(rng, spec, an, questions, level, exam !== undefined)
  // die Skizze immer aus vier (Schritt 6b-3)
  if (plain.length === 0 || plain.some((s) => s.choices.length < (s.id === 'skizze' ? 4 : 3))) return null
  const asym = questions.includes('asymptoten') || questions.includes('skizze')
  // Bild „Graph entsteht mit“ (Schritt 6a-3): nach jeder Antwort das neue Merkmal, beim Ergebnis die ganze Kurve
  const stages = sketchStages(spec.fn, an, plain, questions)
  const steps = plain.map((s, i) => {
    const stage = stages.steps[i]
    return stage ? { ...s, sketch: { fn: spec.fn, stage, ...(asym ? { asy: true as const } : {}) } } : s
  })
  const mistake = sketchMistake(spec.fn, an, questions)
  const fLatex = fracLatex(spec.numW, spec.denW)
  const key = questions.join('+')
  const pattern = [
    ...an.gaps.map((g) => (g.kind === 'hebbar' ? `H${g.numMult - g.denMult}` : `P${g.order}${g.numMult > 0 ? 'k' : ''}`)),
    ...an.zeros.map((z) => `N${z.order}`),
    ...(questions.includes('vorzeichen') ? [rightSign(spec.fn) > 0 ? 'R+' : 'R-'] : []),
    ...asymptotePattern(spec.fn, an, questions),
    ...sketchPattern(steps),
  ].join(',')
  const withIntercept = plain.some((s) => s.id === 'achse')
  return {
    instruction: `${INSTRUCTION[key]}${withIntercept ? ' Gib auch den Schnittpunkt mit der $y$-Achse an.' : ''}`,
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    functionLatex: `f(x) = ${fLatex}`,
    resultLatex: `\\begin{gathered}${resultLines(spec, an, questions, level, withIntercept).join(' \\\\ ')}\\end{gathered}`,
    resultSketch: { fn: spec.fn, stage: stages.result, ...(mistake ? { mistake } : {}), ...(asym ? { asy: true as const } : {}) },
    ruleHint: {
      short: 'Zerlegen, Definitionsbereich, kürzen, dann Lücken, Nullstellen, Asymptoten und Vorzeichen.',
      detailed: 'Zerlege Zähler und Nenner in Faktoren. Der Definitionsbereich kommt aus dem ungekürzten Nenner. Kürze dann: Verschwindet ein Faktor aus dem Nenner, ist die Lücke hebbar, sonst ist es ein Pol. Nullstellen kommen aus dem gekürzten Zähler, aber nur aus $D_f$; die Ordnung ist die Hochzahl des Faktors. Senkrechte Asymptoten liegen an den Polen; für $x \\to \\pm\\infty$ entscheidet der Gradvergleich, bei schrägen Asymptoten die Polynomdivision, die Seite das Vorzeichen des Rests. Fürs Vorzeichenschema alle Stellen der Größe nach eintragen, rechts mit dem Vorzeichen des Leitterms beginnen und nur an Stellen ungerader Ordnung wechseln.',
    },
    fn: spec.fn,
    numWriting: spec.numW,
    denWriting: spec.denW,
    analysis: an,
    questions,
    form: `${level}:${key}:${spec.styles.join('/')}:${pattern}:${formOfLatex(fLatex.replace(/-/g, 'M').replace(/\+/g, 'P'))}`,
  }
}

export function buildCurveTask(ref: TaskRef, questions?: readonly CurveQuestion[]): CurveTask {
  const own = seedBlock(ref.seed)
  const main: CurveQuestion = CURVE_QUESTIONS.find((q) => q === own?.block) ?? 'luecken'
  const s = own?.s ?? ref.seed
  const qs = questions ?? curvePlan(main, ref.level, s)
  const rng = createRng(`untersuchen:${qs.join('+')}:${ref.level}:${s}`)
  const asyKind = qs.includes('asymptoten') || qs.includes('skizze') ? asyKindOf(ref.level, s) : undefined
  for (let attempt = 0; attempt < 600; attempt++) {
    const t = buildCurve(rng, ref.level, qs, asyKind)
    if (t) return { ref, ...t }
  }
  throw new Error(`Keine Aufgabe „Funktion untersuchen“ (Stufe ${ref.level}, ${ref.seed})`)
}

