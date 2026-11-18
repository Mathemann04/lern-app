import { evaluate } from '../expr/evaluate.ts'
import { toLatex } from '../expr/print.ts'
import { type Expr, add, div, exp, ln, mul, neg, num, pow, sqrt, variable } from '../expr/types.ts'
import type { Explanation } from '../explain/texts.ts'
import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, ONE, ZERO, rat, ratAbs, ratDiv, ratNeg, ratSign, ratSub, ratToNumber } from '../rational.ts'
import { type Level, type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { formOfLatex } from '../tasks/variety.ts'
import { scaled, withConst } from './chain.ts'
import { functionErrorRule } from './functionErrorRules.ts'
import { type IntervalSet, type Pt, MINUS_INF, PLUS_INF, interval, isAll, ptExpOf, ptLatex, ptLnOf, ptRat, sameSet, samplesIn, setLatex } from './interval.ts'
import { FKT_CARD, type RangeTask, RANGE_FAMILIES, buildRangeTask, hasNestedFrac } from './inverseTasks.ts'
import {
  type Poly,
  type Rel,
  REL_LATEX,
  boundaryPoints,
  coef,
  flipRel,
  hasIsolatedPoint,
  inequalityLatex,
  intersectAll,
  intersectSets,
  lead,
  poly,
  polyDeg,
  polyMul,
  polyRoots,
  polyScale,
  polySub,
  setLinesFigure,
  solveSign,
  toggleStrict,
  unionSets,
} from './signChart.ts'

// Baustein „Definitionsbereich und Wertemenge“ der Tätigkeit „Funktionen“ (M13 Schritt 5a-3, docs/PLAN-M13.md). Zwei Arten
// von Aufgaben:
// - Definitionsbereich (Baukasten aus Teilen mit Bedingungen): jede Bedingung aufschreiben (Nenner ≠ 0, Radikand ≥ 0,
//   Argument > 0, Wurzel im Nenner > 0, ln im Nenner: Argument ≠ 1, ln|u|: u ≠ 0), die Ungleichungen lösen (linear,
//   quadratisch, Vorzeichen von Brüchen, mit e und ln), alles schneiden. Die Engine löst exakt (signChart.ts).
// - Wertemenge (Verkettung wie bei der Umkehrfunktion, inverseTasks.ts): Definitionsbereich, dann die Wertemenge über die
//   Ränder (Stufe 4 mit den Grenzwerten) bzw. über die Umkehrfunktion (Stufe 5).
// Falsche Antworten kommen aus den typischen Fehlern (functionErrorRules.ts) an genau dieser Stelle.

export type DomainTask = GuidedTaskBase & {
  readonly kind: 'definition' | 'wertemenge'
  readonly form: string
  readonly functionLatex: string
  readonly expr: Expr
  readonly domain: IntervalSet
  readonly range?: IntervalSet
  // Bedingungen mit ihrer Lösung (für Tests und das Bild)
  readonly conditions: readonly { readonly kind: Kind; readonly latex: string; readonly set: IntervalSet; readonly lhs: Expr; readonly rel: Rel; readonly rhs: Rational }[]
  readonly template: string
}

// ---------------------------------------------------------------- Bedingungen

// Woher eine Bedingung kommt: Wurzel (≥ 0), Logarithmus (> 0), Nenner (≠ 0), Wurzel im Nenner (> 0), Logarithmus im
// Nenner (Argument ≠ 1), Logarithmus eines Betrags (u ≠ 0)
export type Kind = 'sqrt' | 'ln' | 'den' | 'sqrtDen' | 'lnOne' | 'abs'

type SetWrong = { readonly set: IntervalSet; readonly rule: string }
// andere (falsche) Bedingung statt dieser oder vergessen (latex null)
type Alt = { readonly latex: string | null; readonly set: IntervalSet; readonly rule: string }

type Cond = {
  readonly kind: Kind
  readonly latex: string
  // die Bedingung als Rechnung (für Tests): lhs rel rhs
  readonly lhs: Expr
  readonly rel: Rel
  readonly rhs: Rational
  readonly set: IntervalSet
  readonly answer: string
  readonly solveText: string
  readonly solveWrongs: readonly SetWrong[]
  readonly alts: readonly Alt[]
  readonly reason: string
}

const X = variable('x')
const ALL_SET: IntervalSet = [interval(MINUS_INF, false, PLUS_INF, false)]

// Inneres: Polynom (Grad 1 oder 2) oder Bruch aus zwei linearen Polynomen; expr ist die Schreibweise
type Inner = { readonly num: Poly; readonly den: Poly; readonly expr: Expr }

const REASON: Readonly<Record<Kind, string>> = {
  sqrt: 'unter der Wurzel',
  ln: 'Argument des Logarithmus',
  den: 'Nenner',
  sqrtDen: 'Wurzel im Nenner: Der Radikand muss $> 0$ sein, weil die Wurzel auch nicht 0 werden darf',
  lnOne: 'Logarithmus im Nenner: $\\ln u \\ne 0$, also $u \\ne 1$',
  abs: 'Logarithmus eines Betrags: $\\lvert u\\rvert > 0$, also $u \\ne 0$',
}

const condLatex = (lhs: string, rel: Rel, rhs: Rational) => `${lhs} ${REL_LATEX[rel]} ${toLatex(num(rhs))}`
const ratLatex = (v: Rational) => toLatex(ratSign(v) < 0 ? neg(num(ratNeg(v))) : num(v))
// Halbgerade x rel p
function halfLine(rel: Rel, p: Pt): IntervalSet {
  switch (rel) {
    case 'gt':
      return [interval(p, false, PLUS_INF, false)]
    case 'ge':
      return [interval(p, true, PLUS_INF, false)]
    case 'lt':
      return [interval(MINUS_INF, false, p, false)]
    case 'le':
      return [interval(MINUS_INF, false, p, true)]
    case 'ne':
      return [interval(MINUS_INF, false, p, false), interval(p, false, PLUS_INF, false)]
  }
}
// ℝ ohne die Stellen
const without = (pts: readonly Rational[]): IntervalSet => {
  const sorted = [...pts].sort((a, b) => ratSign(ratSub(a, b)))
  const out = []
  let lo: Pt = MINUS_INF
  for (const p of sorted) {
    out.push(interval(lo, false, ptRat(p), false))
    lo = ptRat(p)
  }
  out.push(interval(lo, false, PLUS_INF, false))
  return out
}

// Polynom als Term: c2·x² + c1·x + c0 (constFirst: Zahl vorn, „9 − x²“)
function polyExpr(p: Poly, constFirst = false): Expr {
  const terms: Expr[] = []
  if (ratSign(coef(p, 2)) !== 0) terms.push(scaled(coef(p, 2), pow(X, num(2))))
  if (ratSign(coef(p, 1)) !== 0) terms.push(scaled(coef(p, 1), X))
  const c = coef(p, 0)
  if (terms.length === 0) return num(c)
  const body = terms.length === 1 ? terms[0] : add(...terms)
  if (ratSign(c) === 0) return body
  return constFirst && ratSign(c) > 0 ? add(num(c), ...terms) : add(...terms, ratSign(c) < 0 ? neg(num(ratNeg(c))) : num(c))
}

// x rel z als Rechnung: a·x + b rel rhs ⇔ a·x rel rhs − b ⇔ x rel' z
function linearText(inner: Inner, rel: Rel, rhs: Rational, set: IntervalSet, lhs: string): string {
  const a = coef(inner.num, 1)
  const b = coef(inner.num, 0)
  const right = ratSub(rhs, b)
  const parts = [condLatex(lhs, rel, rhs)]
  if (!(ratSign(b) === 0 && ratSign(ratSub(a, ONE)) === 0)) {
    const ax = toLatex(scaled(a, X))
    if (ratSign(b) !== 0 && ratSign(ratSub(a, ONE)) !== 0) parts.push(`${ax} ${REL_LATEX[rel]} ${ratLatex(right)}`)
  }
  parts.push(inequalityLatex(set))
  const flip = ratSign(a) < 0 && rel !== 'ne' ? ' (Teilen durch eine negative Zahl dreht das Zeichen um.)' : ''
  return `$${[...new Set(parts)].join(' \\;\\Leftrightarrow\\; ')}$${flip}`
}

// Bedingung inner rel rhs (bei Betrag: inner ≠ 0); Text, typische Fehler beim Lösen und beim Aufschreiben
function baseCond(kind: Kind, inner: Inner, rel: Rel, rhs: Rational, lhsLatex = toLatex(inner.expr)): Cond | null {
  const N = polySub(inner.num, polyScale(inner.den, rhs))
  const set = solveSign(N, inner.den, rel)
  if (!set || set.length === 0 || hasIsolatedPoint(set)) return null
  const solveWrongs: SetWrong[] = []
  // falsches Vorzeichen einer Stelle: beim Nenner „Nullstelle des Nenners mit falschem Vorzeichen“, sonst „Grenze mit falschem
  // Vorzeichen“ (Befund der unabhängigen Prüfung: ln|u| hat keinen Nenner)
  const signRule = kind === 'den' ? 'fkt-dom-zero-sign' : 'fkt-ugl-sign'
  let solveText: string
  if (polyDeg(inner.den) === 0 && polyDeg(N) === 1) {
    // linear: a·x + b rel rhs
    const a = coef(N, 1)
    const z = ratDiv(ratNeg(coef(N, 0)), a)
    const relSol = ratSign(a) > 0 ? rel : flipRel(rel)
    solveText = linearText(inner, rel, rhs, set, lhsLatex)
    if (rel !== 'ne') solveWrongs.push({ set: halfLine(flipRel(relSol), ptRat(z)), rule: 'fkt-dom-side' })
    // Zahl ohne Gegenrechnung herübergebracht: (rhs + b)/a statt (rhs − b)/a (bei rhs = 0 das Vorzeichen der Grenze)
    const moved = ratDiv(ratAdd2(rhs, coef(inner.num, 0)), coef(inner.num, 1))
    if (ratSign(ratSub(moved, z)) !== 0) solveWrongs.push({ set: halfLine(relSol, ptRat(moved)), rule: signRule })
    const notDivided = ratNeg(coef(N, 0))
    if (ratSign(ratSub(ratAbs(a), ONE)) !== 0 && ratSign(notDivided) !== 0) solveWrongs.push({ set: halfLine(relSol, ptRat(notDivided)), rule: 'fkt-ugl-factor' })
  } else if (polyDeg(inner.den) === 0 && polyDeg(N) === 2) {
    const roots = polyRoots(N)
    if (!roots || roots.roots.length !== 2) return null
    const [p, q] = roots.roots
    const up = ratSign(lead(N)) > 0
    const zero = `${lhsLatex} = ${ratLatex(rhs)}`
    const factored = ratSign(rhs) === 0 ? ` (zerlegt: $${lhsLatex} = ${toLatex(factoredQuad(N, p, q))}$)` : ''
    if (rel === 'ne') {
      solveText = `$${zero}$ für $x = ${ratLatex(p)}$ und $x = ${ratLatex(q)}$${factored}. Also: $${inequalityLatex(set)}$.`
      solveWrongs.push({ set: without([q]), rule: 'fkt-ugl-one-root' })
      if (ratSign(ratAdd2(p, q)) !== 0) solveWrongs.push({ set: without([ratNeg(p), ratNeg(q)]), rule: signRule })
    } else {
      const outside = up === (rel === 'gt' || rel === 'ge')
      solveText = `$${zero}$ für $x = ${ratLatex(p)}$ und $x = ${ratLatex(q)}$${factored}. Die Parabel ist nach ${up ? 'oben' : 'unten'} geöffnet, also gilt $${condLatex(lhsLatex, rel, rhs)}$ ${outside ? 'außerhalb der Nullstellen' : 'zwischen den Nullstellen'}: $${inequalityLatex(set)}$.`
      const strict = rel === 'gt' || rel === 'lt'
      const inside = [interval(ptRat(p), !strict, ptRat(q), !strict)]
      const out2 = [interval(MINUS_INF, false, ptRat(p), !strict), interval(ptRat(q), !strict, PLUS_INF, false)]
      solveWrongs.push({ set: outside ? inside : out2, rule: 'fkt-ugl-quad-side' })
      solveWrongs.push({ set: outside ? [interval(ptRat(q), !strict, PLUS_INF, false)] : [interval(MINUS_INF, false, ptRat(q), !strict)], rule: 'fkt-ugl-one-root' })
      if (ratSign(ratAdd2(p, q)) !== 0) {
        const [np, nq] = [ratNeg(q), ratNeg(p)]
        solveWrongs.push({ set: outside ? [interval(MINUS_INF, false, ptRat(np), !strict), interval(ptRat(nq), !strict, PLUS_INF, false)] : [interval(ptRat(np), !strict, ptRat(nq), !strict)], rule: 'fkt-ugl-sign' })
      }
    }
  } else if (polyDeg(inner.den) === 1 && polyDeg(N) === 1) {
    // Bruch: Vorzeichenschema
    const z = ratDiv(ratNeg(coef(N, 0)), coef(N, 1))
    const pole = ratDiv(ratNeg(coef(inner.den, 0)), coef(inner.den, 1))
    if (ratSign(ratSub(z, pole)) === 0) return null
    solveText = ratioText(N, inner.den, z, pole, lhsLatex, rel, rhs, set)
    if (rel === 'ge') solveWrongs.push({ set: unionSets(set, [interval(ptRat(pole), true, ptRat(pole), true)]), rule: 'fkt-ugl-pole' })
    const numOnly = solveSign(N, poly(1), rel)
    if (numOnly) solveWrongs.push({ set: numOnly, rule: 'fkt-ugl-num-only' })
    const swapped = solveSign(N, inner.den, flipRel(rel))
    if (swapped) solveWrongs.push({ set: swapped, rule: 'fkt-ugl-chart' })
  } else {
    return null
  }
  const latex = kind === 'abs' ? condLatex(lhsLatex, 'ne', ZERO) : condLatex(lhsLatex, rel, rhs)
  const alt = (rel2: Rel, rhs2: Rational, rule: string): Alt | null => {
    const s = solveSign(polySub(inner.num, polyScale(inner.den, rhs2)), inner.den, rel2)
    return s ? { latex: condLatex(lhsLatex, rel2, rhs2), set: s, rule } : null
  }
  const dropped = (rule: string): Alt => ({ latex: null, set: ALL_SET, rule })
  const alts: (Alt | null)[] = []
  switch (kind) {
    case 'sqrt':
      alts.push(alt('gt', rhs, 'fkt-dom-root-open'), dropped('fkt-dom-forgot'), alt('ne', rhs, 'fkt-dom-cond-kind'))
      break
    case 'ln':
      alts.push(alt('ge', rhs, 'fkt-dom-ln-closed'), dropped('fkt-dom-forgot'), alt('ne', rhs, 'fkt-dom-cond-kind'))
      break
    case 'den':
      alts.push(dropped('fkt-dom-gap'), alt('gt', rhs, 'fkt-dom-cond-kind'), alt('ge', rhs, 'fkt-dom-cond-kind'))
      break
    case 'sqrtDen':
      alts.push(alt('ge', rhs, 'fkt-dom-root-den'), dropped('fkt-dom-forgot'), alt('ne', rhs, 'fkt-dom-cond-kind'))
      break
    case 'lnOne':
      alts.push(alt('ne', ZERO, 'fkt-dom-ln-den-zero'), dropped('fkt-dom-gap'))
      break
    case 'abs':
      alts.push(alt('gt', ZERO, 'fkt-dom-abs'), dropped('fkt-dom-forgot'))
      break
  }
  return { kind, latex, lhs: inner.expr, rel, rhs, set, answer: inequalityLatex(set), solveText, solveWrongs: cleanWrongs(solveWrongs, set), alts: alts.filter((a): a is Alt => a !== null), reason: REASON[kind] }
}

const ratAdd2 = (a: Rational, b: Rational) => ratSub(a, ratNeg(b))

// a(x − p)(x − q) als Term
function factoredQuad(N: Poly, p: Rational, q: Rational): Expr {
  const f = (z: Rational) => (ratSign(z) === 0 ? X : add(X, ratSign(z) > 0 ? neg(num(z)) : num(ratNeg(z))))
  const a = lead(N)
  const prod = mul(f(p), f(q))
  return ratSign(ratSub(a, ONE)) === 0 ? prod : ratSign(ratSub(a, rat(-1))) === 0 ? neg(prod) : mul(num(a), f(p), f(q))
}

// Vorzeichenschema eines Bruchs in Worten
function ratioText(N: Poly, D: Poly, z: Rational, pole: Rational, lhs: string, rel: Rel, rhs: Rational, set: IntervalSet): string {
  const [lo, hi] = ratSign(ratSub(z, pole)) < 0 ? [z, pole] : [pole, z]
  const sgn = (t: number) => (Math.sign(evalPoly(N, t)) * Math.sign(evalPoly(D, t)) > 0 ? '+' : '-')
  const a = ratToNumber(lo)
  const b = ratToNumber(hi)
  const regions = `für $x < ${ratLatex(lo)}$: $${sgn(a - 1)}$, für $${ratLatex(lo)} < x < ${ratLatex(hi)}$: $${sgn((a + b) / 2)}$, für $x > ${ratLatex(hi)}$: $${sgn(b + 1)}$`
  const moved = ratSign(rhs) !== 0 ? `Erst auf eine Seite bringen: $${condLatex(lhs, rel, rhs)} \\Leftrightarrow ${toLatex(div(polyExpr(N), polyExpr(D)))} ${REL_LATEX[rel]} 0$. ` : ''
  return `${moved}Der Zähler ist 0 für $x = ${ratLatex(z)}$, der Nenner für $x = ${ratLatex(pole)}$. Vorzeichen des Bruchs: ${regions}. Die Nullstelle des Nenners gehört nie dazu: $${inequalityLatex(set)}$.`
}
const evalPoly = (p: Poly, x: number) => p.reduceRight((acc, c) => acc * x + ratToNumber(c), 0)

// typische Fehler: nur verschiedene, vom richtigen verschieden, nicht leer, ohne einzelne Punkte
function cleanWrongs(ws: readonly SetWrong[], correct: IntervalSet): SetWrong[] {
  const out: SetWrong[] = []
  for (const w of ws) {
    if (w.set.length === 0 || hasIsolatedPoint(w.set) || sameSet(w.set, correct) || out.some((o) => sameSet(o.set, w.set))) continue
    out.push(w)
  }
  return out
}

// ---------------------------------------------------------------- Bedingungen mit e und ln (Stufe 5)

// Bedingung mit eigener Lösung (verschachtelt): latex, Lösung, Rechnung, Fehler beim Lösen und beim Aufschreiben
// within: wo der Term der Bedingung überhaupt definiert ist (√(1 − ln x): nur für x > 0); Lösung und falsche Lösungen liegen
// darin (sonst wären „1 − ln x ≥ 0“ und „x > 0 und 1 − ln x ≥ 0“ verschiedene Mengen, Befund der unabhängigen Prüfung)
function customCond(kind: Kind, lhs: Expr, rel: Rel, set0: IntervalSet, solveText: string, wrongs0: readonly SetWrong[], alts0: readonly Alt[], within: IntervalSet = ALL_SET): Cond {
  const latex = condLatex(toLatex(lhs), rel, ZERO)
  const set = intersectSets(set0, within)
  const wrongs = wrongs0.map((w) => ({ ...w, set: intersectSets(w.set, within) }))
  const alts = alts0.map((a) => (a.latex ? { ...a, set: intersectSets(a.set, within) } : a))
  return { kind, latex, lhs, rel, rhs: ZERO, set, answer: inequalityLatex(set), solveText, solveWrongs: cleanWrongs(wrongs, set), alts, reason: REASON[kind] }
}
const ptLn = (c: Rational): Pt => ptLnOf(c)!

// ---------------------------------------------------------------- Teile

type Part = { readonly expr: Expr; readonly conds: readonly Cond[] }

const pick = <T>(rng: Rng, xs: readonly T[]): T => xs[rng.int(0, xs.length - 1)]
const sgn = (rng: Rng) => (rng.chance(0.5) ? -1 : 1)
const nz = (rng: Rng, lo: number, hi: number) => {
  let v = 0
  while (v === 0) v = rng.int(lo, hi)
  return v
}

// lineares Inneres a·x + b in verschiedenen Formen
type LinShape = 'x+m' | 'kx+m' | 'm-x' | 'm-kx' | 'x/q+m' | 'kx' | 'x'
const LIN_SHAPES: readonly LinShape[] = ['x+m', 'x+m', 'kx+m', 'm-x', 'm-kx', 'x/q+m', 'kx+m', 'm-x']
function linInner(rng: Rng, shapes: readonly LinShape[] = LIN_SHAPES): Inner {
  const k = rng.int(2, 4)
  const m = rng.int(1, 7) * sgn(rng)
  const am = Math.abs(m)
  let a: Rational
  let b: Rational
  let constFirst = false
  switch (pick(rng, shapes)) {
    case 'x+m':
      ;[a, b] = [ONE, rat(m)]
      break
    case 'kx+m':
      ;[a, b] = [rat(k), rat(m)]
      break
    case 'm-x':
      ;[a, b, constFirst] = [rat(-1), rat(am), true]
      break
    case 'm-kx':
      ;[a, b, constFirst] = [rat(-k), rat(am), true]
      break
    case 'x/q+m':
      ;[a, b] = [rat(1, rng.int(2, 3)), rat(m)]
      break
    case 'kx':
      ;[a, b] = [rat(k * sgn(rng)), ZERO]
      break
    case 'x':
      ;[a, b] = [ONE, ZERO]
      break
  }
  return { num: poly(b, a), den: poly(1), expr: linExprOf(a, b, constFirst) }
}
function linExprOf(a: Rational, b: Rational, constFirst: boolean): Expr {
  return withConst(scaled(a, X), b, constFirst && ratSign(b) > 0)
}

// quadratisches Inneres mit zwei ganzen Nullstellen: x² − c², c² − x², (x − p)(x − q), a·x(x − p)
function quadInner(rng: Rng): Inner {
  const kind = pick(rng, ['diff', 'diff', 'neg', 'neg', 'pq', 'pq', 'pq', 'x', 'scaled'] as const)
  const c = rng.int(1, 5)
  let N: Poly
  let constFirst = false
  switch (kind) {
    case 'diff':
      N = poly(-c * c, 0, 1)
      break
    case 'neg':
      N = poly(c * c, 0, -1)
      constFirst = true
      break
    case 'pq': {
      let p = 0
      let q = 0
      while (p === q || p === -q) [p, q] = [rng.int(-5, 5), rng.int(-5, 5)]
      const s = rng.chance(0.25) ? -1 : 1
      N = polyScale(polyMul(poly(-p, 1), poly(-q, 1)), rat(s))
      constFirst = s < 0 && ratSign(coef(N, 0)) > 0
      break
    }
    case 'x': {
      const p = nz(rng, -6, 6)
      N = polyMul(poly(0, 1), poly(-p, 1))
      break
    }
    case 'scaled': {
      const a = pick(rng, [2, 3, -2])
      const c3 = Math.min(c, 3)
      N = polyScale(poly(-c3 * c3, 0, 1), rat(a))
      constFirst = a < 0
      break
    }
  }
  return { num: N, den: poly(1), expr: polyExpr(N, constFirst) }
}

// Bruch (a·x + b)/(c·x + d) mit verschiedenen Nullstellen
function ratioInner(rng: Rng): Inner {
  for (;;) {
    const z = rng.int(-5, 5)
    const p = rng.int(-5, 5)
    if (z === p) continue
    const a = pick(rng, [1, 1, 1, -1, 2])
    const c = pick(rng, [1, 1, 1, -1])
    const n = poly(-a * z, a)
    const d = poly(-c * p, c)
    // nie lauter Minus oben oder unten
    if ((a < 0 && -a * z <= 0) || (c < 0 && -c * p <= 0)) continue
    const nExpr = linExprOf(rat(a), rat(-a * z), a < 0)
    const dExpr = linExprOf(rat(c), rat(-c * p), c < 0)
    return { num: n, den: d, expr: div(nExpr, dExpr) }
  }
}

// Zahl oder linearer Term im Zähler
function numerator(rng: Rng): Expr {
  switch (pick(rng, ['c', 'c', 'c', 'x', 'lin'] as const)) {
    case 'c':
      return num(nz(rng, -6, 6))
    case 'x':
      return X
    case 'lin':
      return linExprOf(ONE, rat(nz(rng, -5, 5)), false)
  }
}
// k·T + d (Faktor, Verschiebung)
function shell(rng: Rng, e: Expr, kChance = 0.5, dChance = 0.5): Expr {
  const k = rng.chance(kChance) ? pick(rng, [2, 3, -1, -2, 4]) : 1
  const d = rng.chance(dChance) ? nz(rng, -6, 6) : 0
  return withConst(scaled(rat(k), e), rat(d), d > 0 && rng.chance(0.3))
}

// Bruch; eine negative Zahl oben kommt als Minus vor den Bruch („-\frac{6}{x - 2}“)
function fracOf(top: Expr, bottom: Expr): Expr {
  if (top.kind === 'num' && ratSign(top.value) < 0) return neg(div(num(ratNeg(top.value)), bottom))
  return div(top, bottom)
}

const sqrtPart = (inner: Inner): Part | null => {
  const c = baseCond('sqrt', inner, 'ge', ZERO)
  return c ? { expr: sqrt(inner.expr), conds: [c] } : null
}
const lnPart = (inner: Inner): Part | null => {
  const c = baseCond('ln', inner, 'gt', ZERO)
  return c ? { expr: ln(inner.expr), conds: [c] } : null
}
const denPart = (inner: Inner, top: Expr): Part | null => {
  const c = baseCond('den', inner, 'ne', ZERO)
  return c ? { expr: fracOf(top, inner.expr), conds: [c] } : null
}
const absExpr = (body: Expr): Expr => ({ kind: 'var', name: `abs:${toLatex(body)}`, tool: { kind: 'abs', body } })
const lnAbsPart = (inner: Inner): Part | null => {
  const c = baseCond('abs', inner, 'ne', ZERO)
  return c ? { expr: ln(absExpr(inner.expr)), conds: [c] } : null
}

// ---------------------------------------------------------------- Aufgaben je Stufe

type Built = { readonly expr: Expr; readonly conds: readonly Cond[]; readonly template: string }

function plusOrMinus(rng: Rng, a: Expr, b: Expr): Expr {
  const minus = !rng.chance(0.65)
  const [body, negative] = b.kind === 'neg' ? [b.arg, true] : [b, false]
  return minus !== negative ? add(a, neg(body)) : add(a, body)
}
// zwei Teile verbinden: Summe, Differenz oder Produkt
function combine(rng: Rng, p: Part, q: Part, allowProduct = true): { expr: Expr; how: string } {
  const how = allowProduct && rng.chance(0.3) ? 'prod' : 'sum'
  if (how === 'prod') return { expr: mul(p.expr, q.expr), how }
  // Brüche nicht mit einer Zahl davor („3 · 2/(x − 1)“)
  const qx = q.expr.kind !== 'div' && q.expr.kind !== 'neg' && rng.chance(0.4) ? scaled(rat(pick(rng, [2, 3])), q.expr) : q.expr
  return { expr: plusOrMinus(rng, p.expr, qx), how }
}
// ein Teil mit einer linearen Bedingung: Wurzel, Logarithmus oder Nenner
function linPart(rng: Rng, ops: readonly ('sqrt' | 'ln' | 'den')[] = ['sqrt', 'ln', 'den']): Part | null {
  const inner = linInner(rng)
  switch (pick(rng, ops)) {
    case 'sqrt':
      return sqrtPart(inner)
    case 'ln':
      return lnPart(inner)
    case 'den':
      return denPart(inner, num(nz(rng, -6, 6)))
  }
}

const one = (template: string, expr: Expr, conds: readonly Cond[]): Built => ({ template, expr, conds })

function level1(rng: Rng): Built | null {
  const inner = linInner(rng, [...LIN_SHAPES, 'kx', 'x'])
  const t = pick(rng, ['sqrt', 'sqrt', 'ln', 'ln', 'den', 'den', 'xsqrt', 'xln', 'plusx'] as const)
  switch (t) {
    case 'sqrt': {
      const p = sqrtPart(inner)
      return p && one(t, shell(rng, p.expr), p.conds)
    }
    case 'ln': {
      const p = lnPart(inner)
      return p && one(t, shell(rng, p.expr), p.conds)
    }
    case 'den': {
      const p = denPart(inner, numerator(rng))
      return p && one(t, withConst(p.expr, rat(rng.chance(0.4) ? nz(rng, -5, 5) : 0)), p.conds)
    }
    case 'xsqrt': {
      const p = sqrtPart(inner)
      return p && one(t, mul(rng.chance(0.6) ? X : pow(X, num(2)), p.expr), p.conds)
    }
    case 'xln': {
      const p = lnPart(inner)
      return p && one(t, mul(rng.chance(0.6) ? X : pow(X, num(2)), p.expr), p.conds)
    }
    case 'plusx': {
      const p = rng.chance(0.5) ? sqrtPart(inner) : lnPart(inner)
      return p && one(t, plusOrMinus(rng, scaled(rat(pick(rng, [1, 2, 3])), X), p.expr), p.conds)
    }
  }
}

function level2(rng: Rng): Built | null {
  const t = pick(rng, ['sum', 'sum', 'sum', 'quot', 'quot', 'twoDen'] as const)
  switch (t) {
    case 'sum': {
      const p = linPart(rng)
      const q = linPart(rng, ['sqrt', 'ln'])
      if (!p || !q) return null
      const c = combine(rng, p, q, p.conds[0].kind !== 'den')
      return one(`${t}-${c.how}`, c.expr, [...p.conds, ...q.conds])
    }
    case 'quot': {
      const top = linPart(rng, ['sqrt', 'ln'])
      const below = linInner(rng)
      const den = baseCond('den', below, 'ne', ZERO)
      if (!top || !den) return null
      return one(t, div(top.expr, below.expr), [...top.conds, den])
    }
    case 'twoDen': {
      // c/((x − p)(x − q)): ein Nenner, zwei Nullstellen (Satz vom Nullprodukt)
      let p = 0
      let q = 0
      while (p === q) [p, q] = [nz(rng, -6, 6), nz(rng, -6, 6)]
      const N = polyMul(poly(-p, 1), poly(-q, 1))
      const fx = (z: number) => linExprOf(ONE, rat(-z), false)
      const inner: Inner = { num: N, den: poly(1), expr: mul(fx(p), fx(q)) }
      const den = baseCond('den', inner, 'ne', ZERO)
      const top = rng.chance(0.5) ? numerator(rng) : null
      if (!den) return null
      const second = rng.chance(0.5) ? linPart(rng, ['sqrt', 'ln']) : null
      const frac = fracOf(top ?? num(nz(rng, -6, 6)), inner.expr)
      return second ? one(`${t}-plus`, plusOrMinus(rng, frac, second.expr), [den, ...second.conds]) : one(t, frac, [den])
    }
  }
}

function level3(rng: Rng): Built | null {
  const t = pick(rng, ['quad', 'quad', 'quadDen', 'ratio', 'ratio', 'quadPlus', 'quadPlus', 'ratioPlus'] as const)
  const quadOp = (inner: Inner) => (rng.chance(0.5) ? sqrtPart(inner) : lnPart(inner))
  switch (t) {
    case 'quad': {
      const p = quadOp(quadInner(rng))
      return p && one(t, shell(rng, p.expr, 0.4, 0.4), p.conds)
    }
    case 'quadDen': {
      const p = denPart(quadInner(rng), numerator(rng))
      return p && one(t, withConst(p.expr, rat(rng.chance(0.4) ? nz(rng, -5, 5) : 0)), p.conds)
    }
    case 'ratio': {
      const p = quadOp(ratioInner(rng))
      return p && one(t, shell(rng, p.expr, 0.4, 0.4), p.conds)
    }
    case 'quadPlus': {
      const p = quadOp(quadInner(rng))
      const q = linPart(rng)
      if (!p || !q) return null
      const c = combine(rng, p, q, q.conds[0].kind !== 'den')
      return one(`${t}-${c.how}`, c.expr, [...p.conds, ...q.conds])
    }
    case 'ratioPlus': {
      const p = quadOp(ratioInner(rng))
      const q = linPart(rng, ['den', 'sqrt'])
      if (!p || !q) return null
      return one(t, plusOrMinus(rng, p.expr, q.expr), [...p.conds, ...q.conds])
    }
  }
}

function level4(rng: Rng): Built | null {
  const t = pick(rng, ['lnDen', 'lnDen', 'lnDenTop', 'lnDenTop', 'sqrtDen', 'sqrtDenTop', 'sqrtDenQuad', 'lnAbs', 'lnAbs', 'lnAbsQuad'] as const)
  // Logarithmus im Nenner: Argument > 0 und ≠ 1
  const lnDen = (inner: Inner, top: Expr): Part | null => {
    const c1 = baseCond('ln', inner, 'gt', ZERO)
    const c2 = baseCond('lnOne', inner, 'ne', ONE)
    return c1 && c2 ? { expr: fracOf(top, ln(inner.expr)), conds: [c1, c2] } : null
  }
  const sqrtDen = (inner: Inner, top: Expr): Part | null => {
    const c = baseCond('sqrtDen', inner, 'gt', ZERO)
    return c ? { expr: fracOf(top, sqrt(inner.expr)), conds: [c] } : null
  }
  switch (t) {
    case 'lnDen': {
      const p = lnDen(linInner(rng), num(nz(rng, -6, 6)))
      return p && one(t, withConst(p.expr, rat(rng.chance(0.4) ? nz(rng, -5, 5) : 0)), p.conds)
    }
    case 'lnDenTop': {
      // Wurzel oder Logarithmus im Zähler, Logarithmus im Nenner
      const top = linPart(rng, ['sqrt', 'sqrt', 'ln'])
      if (!top) return null
      const p = lnDen(linInner(rng), top.expr)
      return p && one(t, p.expr, [...top.conds, ...p.conds])
    }
    case 'sqrtDen': {
      const p = sqrtDen(linInner(rng), numerator(rng))
      const q = rng.chance(0.6) ? linPart(rng, ['ln', 'den', 'sqrt']) : null
      if (!p) return null
      return q ? one(`${t}-plus`, plusOrMinus(rng, p.expr, q.expr), [...p.conds, ...q.conds]) : one(t, withConst(p.expr, rat(rng.chance(0.4) ? nz(rng, -5, 5) : 0)), p.conds)
    }
    case 'sqrtDenTop': {
      const top = linPart(rng, ['ln', 'sqrt'])
      if (!top) return null
      const p = sqrtDen(linInner(rng), top.expr)
      return p && one(t, p.expr, [...top.conds, ...p.conds])
    }
    case 'sqrtDenQuad': {
      const p = sqrtDen(quadInner(rng), numerator(rng))
      const q = rng.chance(0.5) ? linPart(rng, ['ln', 'den']) : null
      if (!p) return null
      return q ? one(`${t}-plus`, plusOrMinus(rng, p.expr, q.expr), [...p.conds, ...q.conds]) : one(t, p.expr, p.conds)
    }
    case 'lnAbs': {
      const p = lnAbsPart(linInner(rng))
      const q = linPart(rng)
      if (!p || !q) return null
      const c = combine(rng, p, q, q.conds[0].kind !== 'den')
      return one(`${t}-${c.how}`, c.expr, [...p.conds, ...q.conds])
    }
    case 'lnAbsQuad': {
      const p = lnAbsPart(quadInner(rng))
      const q = rng.chance(0.6) ? linPart(rng, ['sqrt', 'ln']) : null
      if (!p) return null
      return q ? one(`${t}-plus`, plusOrMinus(rng, p.expr, q.expr), [...p.conds, ...q.conds]) : one(t, shell(rng, p.expr), p.conds)
    }
  }
}

// Stufe 5: verschachtelt mit e und ln, oft mit einem zweiten Teil
function nested(rng: Rng): { part: Part; name: string } | null {
  const name = pick(rng, ['lnLn', 'sqrtLn', 'sqrtLnK', 'sqrtExp', 'recipExp', 'lnExp', 'lnSqrt'] as const)
  switch (name) {
    case 'lnLn':
    case 'sqrtLn': {
      // ln(ln(L)) bzw. √(ln L): L > 0 und ln L > 0 bzw. ≥ 0, also L > 1 bzw. ≥ 1
      const inner = linInner(rng, ['x+m', 'kx+m', 'm-x', 'x', 'kx+m'])
      const c1 = baseCond('ln', inner, 'gt', ZERO)
      const rel: Rel = name === 'lnLn' ? 'gt' : 'ge'
      const lnL = toLatex(ln(inner.expr))
      const c2base = baseCond(name === 'lnLn' ? 'ln' : 'sqrt', inner, rel, ONE)
      if (!c1 || !c2base) return null
      const L = toLatex(inner.expr)
      const solveText = `Der Logarithmus ist 0 bei 1 und steigt: $${lnL} ${REL_LATEX[rel]} 0 \\;\\Leftrightarrow\\; ${L} ${REL_LATEX[rel]} 1$. ${c2base.solveText}`
      const wrongs: SetWrong[] = [{ set: solveSign(inner.num, poly(1), rel) ?? [], rule: 'fkt-ugl-ln-one' }, ...c2base.solveWrongs]
      const toggled = solveSign(polySub(inner.num, poly(1)), poly(1), toggleStrict(rel)) ?? []
      const alts: Alt[] = [
        { latex: `${lnL} ${REL_LATEX[toggleStrict(rel)]} 0`, set: toggled, rule: name === 'lnLn' ? 'fkt-dom-ln-closed' : 'fkt-dom-root-open' },
        { latex: null, set: ALL_SET, rule: 'fkt-dom-forgot' },
      ]
      const c2 = customCond(name === 'lnLn' ? 'ln' : 'sqrt', ln(inner.expr), rel, c2base.set, solveText, wrongs, alts)
      return { part: { expr: name === 'lnLn' ? ln(ln(inner.expr)) : sqrt(ln(inner.expr)), conds: [c1, c2] }, name }
    }
    case 'sqrtLnK': {
      // √(k − ln x) bzw. √(ln x − k): x > 0, dann ln x ≤ k bzw. ≥ k, also x ≤ e^k bzw. x ≥ e^k
      const k = pick(rng, [1, 2, 3, -1, 1, 2])
      const below = rng.chance(0.6)
      const c1 = baseCond('ln', { num: poly(0, 1), den: poly(1), expr: X }, 'gt', ZERO)
      if (!c1) return null
      const lnx = ln(X)
      const body = below ? withConst(neg(lnx), rat(k), k > 0) : withConst(lnx, rat(-k))
      const rel: Rel = below ? 'le' : 'ge'
      const ek = ptExpOf(rat(k))
      const set = halfLine(rel, ek)
      const xPos = c1.set
      const solveText = `Für $x > 0$ (nur dort gibt es $\\ln x$): $${toLatex(body)} \\ge 0 \\;\\Leftrightarrow\\; \\ln x ${REL_LATEX[rel]} ${k} \\;\\Leftrightarrow\\; x ${REL_LATEX[rel]} ${ptLatex(ek)}$ ($e$ hoch auf beiden Seiten; die e-Funktion steigt, das Zeichen bleibt). Also $${inequalityLatex(intersectSets(set, xPos))}$.`
      const wrongs: SetWrong[] = [
        { set: halfLine(rel, ptRat(rat(k))), rule: 'fkt-ugl-ln-solve' },
        { set: halfLine(flipRel(rel), ek), rule: 'fkt-dom-side' },
        { set: halfLine(rel, ptExpOf(rat(-k))), rule: 'fkt-ugl-sign' },
      ]
      const alts: Alt[] = [{ latex: `${toLatex(body)} > 0`, set: halfLine(rel === 'le' ? 'lt' : 'gt', ek), rule: 'fkt-dom-root-open' }, { latex: null, set: ALL_SET, rule: 'fkt-dom-forgot' }]
      const c2 = customCond('sqrt', body, 'ge', set, solveText, wrongs, alts, xPos)
      return { part: { expr: sqrt(body), conds: [c1, c2] }, name }
    }
    case 'sqrtExp':
    case 'lnExp':
    case 'recipExp': {
      // c − e^{±x} ≥ 0, e^{±x} − c > 0, e^{±x} − c ≠ 0 mit c > 0, c ≠ 1: Lösung über ln c
      const c = pick(rng, [2, 3, 4, 5, 2, 3])
      const minus = rng.chance(0.4)
      const ex = exp(minus ? neg(X) : X)
      const exL = toLatex(ex)
      const cFirst = name === 'recipExp' ? false : rng.chance(0.5)
      const body = cFirst ? withConst(neg(ex), rat(c), true) : withConst(ex, rat(-c))
      // e^{±x} rel c
      const relE: Rel = name === 'recipExp' ? 'ne' : name === 'sqrtExp' ? (cFirst ? 'le' : 'ge') : cFirst ? 'lt' : 'gt'
      const relX = minus ? flipRel(relE) : relE
      const at = minus ? ptLn(ratDiv(ONE, rat(c))) : ptLn(rat(c))
      const set = halfLine(relX, at)
      const kind: Kind = name === 'sqrtExp' ? 'sqrt' : name === 'lnExp' ? 'ln' : 'den'
      const rel: Rel = kind === 'sqrt' ? 'ge' : kind === 'ln' ? 'gt' : 'ne'
      const xStep = minus ? `-x ${REL_LATEX[relE]} \\ln ${c} \\;\\Leftrightarrow\\; ` : ''
      const solveText = `$${toLatex(body)} ${REL_LATEX[rel]} 0 \\;\\Leftrightarrow\\; ${exL} ${REL_LATEX[relE]} ${c} \\;\\Leftrightarrow\\; ${xStep}x ${REL_LATEX[relX]} ${ptLatex(at)}$ (Logarithmus auf beiden Seiten${minus ? '; mal $-1$ dreht das Zeichen' : ''}).`
      const wrongs: SetWrong[] = [{ set: halfLine(relX, ptRat(rat(minus ? -c : c))), rule: 'fkt-dom-exp-solve' }]
      if (relX !== 'ne') wrongs.push({ set: halfLine(flipRel(relX), at), rule: 'fkt-dom-side' })
      if (minus || relX === 'ne') wrongs.push({ set: halfLine(relX, minus ? ptLn(rat(c)) : ptLn(ratDiv(ONE, rat(c)))), rule: relX === 'ne' ? 'fkt-dom-zero-sign' : 'fkt-ugl-sign' })
      const alts: Alt[] =
        kind === 'den'
          ? [{ latex: null, set: ALL_SET, rule: 'fkt-dom-gap' }]
          : [{ latex: `${toLatex(body)} ${kind === 'sqrt' ? '>' : '\\ge'} 0`, set: halfLine(toggleStrict(relX), at), rule: kind === 'sqrt' ? 'fkt-dom-root-open' : 'fkt-dom-ln-closed' }, { latex: null, set: ALL_SET, rule: 'fkt-dom-forgot' }]
      const cond = customCond(kind, body, rel, set, solveText, wrongs, alts)
      const expr = kind === 'sqrt' ? sqrt(body) : kind === 'ln' ? ln(body) : fracOf(num(nz(rng, -6, 6)), body)
      return { part: { expr, conds: [cond] }, name }
    }
    case 'lnSqrt': {
      // ln(√x − c) bzw. ln(c − √x): x ≥ 0, √x > c bzw. < c, also x > c² bzw. x < c²
      const c = pick(rng, [1, 2, 3])
      const above = rng.chance(0.6)
      const c1 = baseCond('sqrt', { num: poly(0, 1), den: poly(1), expr: X }, 'ge', ZERO)
      if (!c1) return null
      const sx = sqrt(X)
      const body = above ? withConst(sx, rat(-c)) : withConst(neg(sx), rat(c), true)
      const rel: Rel = above ? 'gt' : 'lt'
      const sq = ptRat(rat(c * c))
      const set = halfLine(rel, sq)
      const xNonNeg = c1.set
      const solveText = `Für $x \\ge 0$ (nur dort gibt es $\\sqrt{x}$): $${toLatex(body)} > 0 \\;\\Leftrightarrow\\; \\sqrt{x} ${REL_LATEX[rel]} ${c} \\;\\Leftrightarrow\\; x ${REL_LATEX[rel]} ${c * c}$ (beide Seiten sind nicht negativ, Quadrieren erhält das Zeichen). Also $${inequalityLatex(intersectSets(set, xNonNeg))}$.`
      const wrongs: SetWrong[] = [
        { set: halfLine(rel, ptRat(rat(c))), rule: 'fkt-ugl-root-solve' },
        { set: halfLine(flipRel(rel), sq), rule: 'fkt-dom-side' },
      ]
      const alts: Alt[] = [{ latex: `${toLatex(body)} \\ge 0`, set: halfLine(toggleStrict(rel), sq), rule: 'fkt-dom-ln-closed' }, { latex: null, set: ALL_SET, rule: 'fkt-dom-forgot' }]
      const c2 = customCond('ln', body, 'gt', set, solveText, wrongs, alts, xNonNeg)
      return { part: { expr: ln(body), conds: [c1, c2] }, name }
    }
  }
}

function level5(rng: Rng): Built | null {
  const n = nested(rng)
  if (!n) return null
  if (rng.chance(0.45)) {
    const q = rng.chance(0.75) ? linPart(rng) : rng.chance(0.5) ? sqrtPart(quadInner(rng)) : lnPart(quadInner(rng))
    if (!q) return null
    const isFrac = n.part.expr.kind === 'div' || n.part.expr.kind === 'neg'
    const c = combine(rng, n.part, q, q.conds[0].kind !== 'den' && !isFrac)
    return one(`${n.name}-${c.how}`, c.expr, [...n.part.conds, ...q.conds])
  }
  const isFrac = n.part.expr.kind === 'div' || n.part.expr.kind === 'neg'
  return one(n.name, isFrac ? withConst(n.part.expr, rat(rng.chance(0.4) ? nz(rng, -5, 5) : 0)) : shell(rng, n.part.expr, 0.4, 0.4), n.part.conds)
}

const LEVEL_BUILDERS: Readonly<Record<Level, (rng: Rng) => Built | null>> = { 1: level1, 2: level2, 3: level3, 4: level4, 5: level5 }

// ---------------------------------------------------------------- Schritte

const math = (s: string) => `$${s}$`
type WrongChoice = { readonly content: string; readonly rule: string }

// verschiedene Fehler zuerst, höchstens drei falsche Antworten; mischt die Reihenfolge
function choiceStep(rng: Rng, s: { id: string; title: string; question: string; correct: string; wrongs: readonly WrongChoice[]; hint: string; explanation: Explanation; established: readonly string[]; cards: readonly string[] }): GuidedStep {
  const seen = new Set([s.correct])
  const shuffled = rng.shuffle(s.wrongs)
  const ordered = [...shuffled.filter((w, i) => shuffled.findIndex((v) => v.rule === w.rule) === i), ...shuffled.filter((w, i) => shuffled.findIndex((v) => v.rule === w.rule) !== i)]
  const wrongs: WrongChoice[] = []
  for (const w of ordered) {
    if (seen.has(w.content) || wrongs.length >= 3) continue
    seen.add(w.content)
    wrongs.push(w)
  }
  const choices: Choice[] = [
    { id: 'richtig', content: s.correct, correct: true },
    ...wrongs.map((w, i) => ({ id: `falsch-${i + 1}`, content: w.content, correct: false, errorRuleId: w.rule, whyWrong: functionErrorRule(w.rule).why })),
  ]
  return { id: s.id, title: s.title, question: s.question, choices: rng.shuffle(choices), hint: s.hint, explanation: s.explanation, established: s.established, cards: s.cards }
}

const CARD = { bedingungen: 'fkt-bedingungen', ungleichungen: 'fkt-ungleichungen' } as const
// Bedingungen als Text: jede Formel in Klammern, damit KaTeX nicht mitten in ihr umbricht (nur zwischen den Bedingungen)
const condList = (latexes: readonly string[]) => latexes.map((l) => `$ {${l}}$`).join(' und ')
const usable = (s: IntervalSet, D: IntervalSet) => s.length > 0 && !hasIsolatedPoint(s) && !sameSet(s, D)

function domainSteps(rng: Rng, conds: readonly Cond[], D: IntervalSet): GuidedStep[] {
  const steps: GuidedStep[] = []
  const Dl = `D_f = ${setLatex(D)}`
  const reasons = conds.map((c) => `$${c.latex}$ (${c.reason})`).join(', ')
  if (conds.length === 1) {
    const c = conds[0]
    const wrongs: WrongChoice[] = c.alts.filter((a) => a.latex && usable(a.set, D)).map((a) => ({ content: math(a.latex!), rule: a.rule }))
    steps.push(
      choiceStep(rng, {
        id: 'bedingung',
        title: 'Bedingung',
        question: 'Welche Bedingung muss $x$ erfüllen, damit $f(x)$ definiert ist?',
        correct: math(c.latex),
        wrongs,
        hint: 'Unter einer Wurzel $\\ge 0$, im Logarithmus $> 0$, ein Nenner $\\ne 0$.',
        explanation: { detailed: `Bedingung: ${reasons}.`, short: math(c.latex) },
        established: [c.latex],
        cards: [CARD.bedingungen],
      }),
    )
    const dWrongs: WrongChoice[] = [...c.solveWrongs, ...c.alts.filter((a) => a.rule !== 'fkt-dom-cond-kind')].filter((w) => usable(w.set, D)).map((w) => ({ content: math(`D_f = ${setLatex(w.set)}`), rule: w.rule }))
    steps.push(
      choiceStep(rng, {
        id: 'definition',
        title: 'Definitionsbereich',
        question: `Löse $${c.latex}$ und gib den Definitionsbereich an.`,
        correct: math(Dl),
        wrongs: dWrongs,
        hint: 'Löse die Ungleichung Schritt für Schritt; teilst du durch eine negative Zahl, dreht sich das Zeichen um.',
        explanation: { detailed: `${c.solveText} Also $${Dl}$.`, short: math(Dl) },
        established: [Dl],
        cards: [CARD.ungleichungen, CARD.bedingungen],
      }),
    )
    return steps
  }
  // mehrere Bedingungen: aufschreiben, einzeln lösen, schneiden
  const listWrongs: WrongChoice[] = []
  conds.forEach((c, k) => {
    for (const a of c.alts) {
      const sets = conds.map((d, j) => (j === k ? a.set : d.set))
      if (!usable(intersectAll(sets), D)) continue
      const latexes = conds.flatMap((d, j) => (j === k ? (a.latex ? [a.latex] : []) : [d.latex]))
      if (latexes.length === 0 || new Set(latexes).size !== latexes.length) continue
      listWrongs.push({ content: condList(latexes), rule: a.rule })
    }
  })
  const typical = listWrongs.filter((w) => w.rule !== 'fkt-dom-cond-kind')
  steps.push(
    choiceStep(rng, {
      id: 'bedingungen',
      title: 'Bedingungen',
      question: 'Welche Bedingungen muss $x$ erfüllen, damit $f(x)$ definiert ist?',
      correct: condList(conds.map((c) => c.latex)),
      wrongs: typical.length >= 2 ? typical : listWrongs,
      hint: 'Gehe Teil für Teil durch: jede Wurzel, jeder Logarithmus, jeder Nenner gibt eine Bedingung.',
      explanation: { detailed: `Bedingungen: ${reasons}.`, short: condList(conds.map((c) => c.latex)) },
      established: [conds.map((c) => c.latex).join(',\\quad ')],
      cards: [CARD.bedingungen],
    }),
  )
  conds.forEach((c, k) => {
    if (c.solveWrongs.length < 2) return
    steps.push(
      choiceStep(rng, {
        id: `loesen-${k + 1}`,
        title: 'Ungleichung lösen',
        question: `Löse $${c.latex}$.`,
        correct: math(c.answer),
        wrongs: c.solveWrongs.map((w) => ({ content: math(inequalityLatex(w.set)), rule: w.rule })),
        hint: c.solveText.includes('Parabel') ? 'Bestimme die Nullstellen. Wo liegt die Parabel über bzw. unter der $x$-Achse?' : c.solveText.includes('Vorzeichen') ? 'Bestimme die Nullstellen von Zähler und Nenner und das Vorzeichen des Bruchs dazwischen.' : 'Bringe alles ohne $x$ auf die andere Seite; mal oder geteilt durch eine negative Zahl dreht das Zeichen.',
        explanation: { detailed: c.solveText, short: math(c.answer) },
        established: [`${c.latex} \\;\\Leftrightarrow\\; ${c.answer}`],
        cards: [CARD.ungleichungen],
      }),
    )
  })
  // schneiden
  const cutWrongs: WrongChoice[] = []
  const union = conds.reduce<IntervalSet>((acc, c) => unionSets(acc, c.set), [])
  if (usable(union, D)) cutWrongs.push({ content: math(`D_f = ${setLatex(union)}`), rule: 'fkt-dom-union' })
  conds.forEach((c, k) => {
    const dropped = intersectAll(conds.filter((_, j) => j !== k).map((d) => d.set))
    const dropRule = c.alts.find((a) => a.latex === null)?.rule
    for (const w of [...c.alts.filter((a) => a.rule !== 'fkt-dom-cond-kind'), ...c.solveWrongs]) {
      const s = intersectAll(conds.map((d, j) => (j === k ? w.set : d.set)))
      // ergibt der Fehler dasselbe wie „Bedingung vergessen“, sähe man ihn nicht (Befund der unabhängigen Prüfung)
      if (sameSet(s, dropped) && w.rule !== dropRule) continue
      if (usable(s, D)) cutWrongs.push({ content: math(`D_f = ${setLatex(s)}`), rule: w.rule })
    }
  })
  const answers = conds.map((c) => `$ {${c.answer}}$`).join(' und ')
  steps.push(
    choiceStep(rng, {
      id: 'schneiden',
      title: 'Schneiden',
      question: `${conds.length === 2 ? 'Beide' : 'Alle'} Bedingungen müssen gelten. Gib den Definitionsbereich an.`,
      correct: math(Dl),
      wrongs: cutWrongs,
      hint: 'Markiere die Lösungen auf der Zahlengerade untereinander: Zu $D_f$ gehört nur, was in allen Zeilen markiert ist.',
      explanation: { detailed: `${conds.map((c) => `$${c.latex} \\;\\Leftrightarrow\\; ${c.answer}$`).join(', ')}. ${conds.length === 2 ? 'Beide gelten' : 'Alle gelten'} zugleich: ${answers}. Zusammen: $${Dl}$.`, short: math(Dl) },
      established: [Dl],
      cards: [CARD.bedingungen],
    }),
  )
  return steps
}

// ---------------------------------------------------------------- Aufgabe bauen

// Steht in Zähler oder Nenner eines Bruchs wieder ein Bruch (auch unter einer Wurzel oder im ln)? Solche Doppelbrüche
// vermeidet der Baukasten
function fracInFrac(latex: string): boolean {
  const group = (from: number): number => {
    let depth = 0
    for (let i = from; i < latex.length; i++) {
      if (latex[i] === '{') depth++
      else if (latex[i] === '}' && --depth === 0) return i
    }
    return latex.length
  }
  for (let i = latex.indexOf('\\frac'); i !== -1; i = latex.indexOf('\\frac', i + 1)) {
    const a = i + 5
    const endA = group(a)
    const endB = group(endA + 1)
    if (latex.slice(a + 1, endB).includes('\\frac')) return true
  }
  return false
}

const tooWild = (s: IntervalSet) => s.some((i) => [i.lo, i.hi].some((p) => p.kind === 'rat' && (Math.abs(ratToNumber(p.r)) > 30 || p.r.d > 6n)))

export function buildDomain(rng: Rng, level: Level): Omit<DomainTask, 'ref'> | null {
  const built = LEVEL_BUILDERS[level](rng)
  if (!built) return null
  const D = intersectAll(built.conds.map((c) => c.set))
  if (D.length === 0 || hasIsolatedPoint(D) || isAll(D) || tooWild(D) || built.conds.some((c) => tooWild(c.set))) return null
  // keine zwei gleichen Bedingungen
  if (new Set(built.conds.map((c) => c.latex)).size !== built.conds.length) return null
  const fLatex = toLatex(built.expr)
  if (fLatex.length > 72 || hasNestedFrac(fLatex) || fracInFrac(fLatex)) return null
  const values = samplesIn(D, 3).map((x) => evaluate(built.expr, { x }))
  if (values.every((v) => Math.abs(v - values[0]) < 1e-9)) return null
  const steps = domainSteps(rng, built.conds, D)
  const pts = boundaryPoints([...built.conds.map((c) => c.set), D])
  const rows = built.conds.length === 1 ? [{ label: built.conds[0].latex, set: D, result: true }] : [...built.conds.map((c) => ({ label: c.latex, set: c.set })), { label: 'D_f', set: D, result: true }]
  const signs = (fLatex.match(/-/g) ?? []).length
  return {
    kind: 'definition',
    template: built.template,
    instruction: 'Bestimme den Definitionsbereich $D_f$.',
    steps,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    functionLatex: `f(x) = ${fLatex}`,
    expr: built.expr,
    domain: D,
    conditions: built.conds.map((c) => ({ kind: c.kind, latex: c.latex, set: c.set, lhs: c.lhs, rel: c.rel, rhs: c.rhs })),
    resultLatex: `D_f = ${setLatex(D)}`,
    resultSets: setLinesFigure(pts, rows),
    ruleHint: {
      short: 'Bedingungen aufschreiben, einzeln lösen, schneiden.',
      detailed: 'Schreibe für jede Wurzel ($\\ge 0$), jeden Logarithmus ($> 0$) und jeden Nenner ($\\ne 0$) die Bedingung auf, löse sie und nimm die Zahlen, die alle Bedingungen erfüllen.',
    },
    answerLabel: 'D_f',
    form: `${level}:D:${built.template}:${signs}:${formOfLatex(fLatex.replace(/-/g, 'M').replace(/\+/g, 'P'))}`,
  }
}

// Wertemenge (Verkettung): Aufgabe aus inverseTasks.ts
function fromRange(t: RangeTask, level: Level): Omit<DomainTask, 'ref'> {
  const signs = (t.fLatex.match(/-/g) ?? []).length
  return {
    kind: 'wertemenge',
    template: t.family,
    instruction: isAll(t.domain) ? 'Bestimme die Wertemenge $W_f$.' : 'Bestimme Definitionsbereich und Wertemenge von $f$.',
    steps: t.steps,
    cards: [...new Set(t.steps.flatMap((s) => s.cards))],
    functionLatex: `f(x) = ${t.fLatex}`,
    expr: t.expr,
    domain: t.domain,
    range: t.range,
    conditions: [],
    resultLatex: isAll(t.domain) ? `W_f = ${setLatex(t.range)}` : `D_f = ${setLatex(t.domain)},\\quad W_f = ${setLatex(t.range)}`,
    resultMirror: { f: t.expr, domain: t.domain, range: t.range, pieces: t.pieces, features: t.features },
    ruleHint: {
      short: 'Ränder untersuchen, Monotonie nutzen.',
      detailed: 'Bestimme den Definitionsbereich. Untersuche dann, wohin $f$ an den Rändern geht und ob $f$ steigt oder fällt; daraus folgt die Wertemenge. Ein Grenzwert am Rand ist kein Funktionswert.',
    },
    answerLabel: 'W_f',
    form: `${level}:W:${t.family}:${signs}:${formOfLatex(t.fLatex.replace(/-/g, 'M').replace(/\+/g, 'P'))}`,
  }
}

// Anteil der Aufgaben zur Wertemenge je Stufe (der Rest: Definitionsbereich)
const RANGE_SHARE = 0.4

export function buildDomainTask(ref: TaskRef, kind?: 'definition' | 'wertemenge'): DomainTask {
  const rng = createRng(`funktionen:bereiche:${ref.level}:${seedBlock(ref.seed)?.s ?? ref.seed}`)
  const wanted = kind ?? (rng.chance(RANGE_SHARE) ? 'wertemenge' : 'definition')
  for (let attempt = 0; attempt < 400; attempt++) {
    if (wanted === 'wertemenge') {
      const family = pick(rng, RANGE_FAMILIES[ref.level])
      const t = buildRangeTask(rng, ref.level, family)
      if (t && t.steps.length > 0 && t.steps.every((s) => s.choices.length >= 3)) return { ref, ...fromRange(t, ref.level) }
    } else {
      const t = buildDomain(rng, ref.level)
      if (t && t.steps.every((s) => s.choices.length >= 3)) return { ref, ...t }
    }
  }
  throw new Error(`Keine Aufgabe „Definitionsbereich und Wertemenge“ (Stufe ${ref.level}, ${ref.seed})`)
}

export const DOMAIN_CARD_IDS = [CARD.bedingungen, CARD.ungleichungen, FKT_CARD.wertemenge] as const
