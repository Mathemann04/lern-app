import { evaluate } from '../expr/evaluate.ts'
import { toLatex } from '../expr/print.ts'
import { substitute } from '../expr/substitute.ts'
import { type Expr, E, add, div, exp, ln, mul, mulDot, neg, num, pow, root, sqrt, variable } from '../expr/types.ts'
import { type Rational, ONE, ZERO, isOne, isZero, rat, ratAbs, ratAdd, ratDiv, ratMul, ratNeg, ratSign, ratSub } from '../rational.ts'
import {
  type Par,
  type Sc,
  PARAM_REF,
  ParamError,
  isPar,
  isRat,
  linParExpr,
  paramEnv,
  paramVar,
  parIntegers,
  scAdd,
  scDiv,
  scExpr,
  scIsMinusOne,
  scIsOne,
  scIsZero,
  scLead,
  scMul,
  scNeg,
  scSign,
  scSub,
  scTerms,
  scValue,
} from './param.ts'
import {
  ALL,
  type Interval,
  type IntervalSet,
  MINUS_INF,
  PLUS_INF,
  PT_ZERO,
  type Pt,
  interval,
  isFinitePt,
  normalizeSet,
  ptEq,
  ptExpOf,
  ptLnOf,
  ptNum,
  ptRat,
  ptSc,
  ratCbrt,
  ratSqrt,
  scOfPt,
} from './interval.ts'

// Funktionen als Verkettung umkehrbarer Bausteine (M13 Schritt 5a-1, Tätigkeit „Funktionen“, Baustein „Umkehrfunktion“):
// von innen nach außen, z. B. 4/(2 + e^{−x}) = Kehrwert ∘ (2 + u) ∘ e^u ∘ (−x). Daraus rechnet die Engine die Formel,
// Definitions- und Wertebereich (exakt über die Stücke, auf denen alles streng monoton ist), die Richtung der Monotonie
// und die Umkehrfunktion Schritt für Schritt von außen nach innen (wie in der Vorlesung: y = f(x) nach x auflösen).
// Seit M13 Schritt 5a-2b dürfen die Zahlen in a·u + b und c/u einen Parameter enthalten (param.ts: a/(1 + e^{−x}), ln(a − x),
// e^{−kx}); höchstens ein Baustein trägt ihn. Ohne Parameter rechnet alles wie bisher mit Brüchen (rational.ts).

export type Unit =
  // a·u + b, a ≠ 0; first: positive Zahl vorn („3 + 2e^{x}“ statt „2e^{x} + 3“); a und b auch mit Parameter
  | { readonly kind: 'lin'; readonly a: Sc; readonly b: Sc; readonly first?: boolean }
  | { readonly kind: 'exp' }
  | { readonly kind: 'ln' }
  | { readonly kind: 'sqrt' }
  | { readonly kind: 'cube' }
  | { readonly kind: 'cbrt' }
  // c/u, c ≠ 0, auch mit Parameter
  | { readonly kind: 'recip'; readonly c: Sc }
  // (a·u + b)/(c·u + d), c ≠ 0, ad − bc ≠ 0
  | { readonly kind: 'mob'; readonly a: Rational; readonly b: Rational; readonly c: Rational; readonly d: Rational }
  // u² nur für u ≥ 0 (branch 1) bzw. u ≤ 0 (branch −1): Parabel mit eingeschränktem Definitionsbereich
  | { readonly kind: 'square'; readonly branch: 1 | -1 }

export const X = variable('x')
export const Y = variable('y')
export const R = (n: number, d = 1) => rat(n, d)

export const lin = (a: Sc, b: Sc = ZERO, first = false): Unit => ({ kind: 'lin', a, b, ...(first ? { first } : {}) })
export const EXP: Unit = { kind: 'exp' }
export const LN: Unit = { kind: 'ln' }
export const SQRT: Unit = { kind: 'sqrt' }
export const CUBE: Unit = { kind: 'cube' }
export const CBRT: Unit = { kind: 'cbrt' }
export const recip = (c: Sc): Unit => ({ kind: 'recip', c })
export const mob = (a: Rational, b: Rational, c: Rational, d: Rational): Unit => ({ kind: 'mob', a, b, c, d })
export const square = (branch: 1 | -1): Unit => ({ kind: 'square', branch })

// ---------------------------------------------------------------- Schreibweise der Funktion

const isNum = (e: Expr): e is Extract<Expr, { kind: 'num' }> => e.kind === 'num'
// a·inner, schön geschrieben: 3x, \frac{x}{2}, -e^{x}, \frac{3x}{2}; mit Parameter kx, -kx, \frac{kx}{2}, \frac{2x}{k}, (a + 1)x
export function scaled(a: Sc, inner: Expr): Expr {
  if (isPar(a)) return parScaled(a, inner)
  const abs = ratAbs(a)
  let body: Expr
  if (isOne(abs)) body = inner
  else if (abs.d === 1n) body = mul(num(abs), inner)
  else if (abs.n === 1n) body = div(inner, num(abs.d))
  else body = div(mul(num(abs.n), inner), num(abs.d))
  return ratSign(a) < 0 ? neg(body) : body
}
function parScaled(a: Par, inner: Expr): Expr {
  const [n0, n1, d0, d1] = parIntegers(a)
  const p = paramVar(a.name)
  // Zahl mal Parameter bzw. Zahl durch Parameter: Zahl vorn, Minus vor alles
  const times = (c: bigint, rest: readonly Expr[]) => (c === 1n ? mul(...rest) : mul(num(c), ...rest))
  if (n0 === 0n && d1 === 0n) {
    const body = times(n1 < 0n ? -n1 : n1, [p, inner])
    const shown = d0 === 1n ? body : div(body, num(d0))
    return n1 < 0n ? neg(shown) : shown
  }
  if (n1 === 0n && d0 === 0n) {
    const body = div(times(n0 < 0n ? -n0 : n0, [inner]), d1 === 1n ? p : mul(num(d1), p))
    return n0 < 0n ? neg(body) : body
  }
  // Summe mit Parameter: in Klammern davor
  return d1 === 0n && d0 === 1n ? mul(linParExpr(n1, n0, p), inner) : mul(scExpr(a), inner)
}

// term + b: „5 - 3e^{-x}“ statt „-3e^{-x} + 5“; mit Parameter „a - x“, „e^{x} + a - 2“
export function withConst(term: Expr, b: Sc, first = false): Expr {
  if (scIsZero(b)) return term
  const negative = term.kind === 'neg' || (isNum(term) && ratSign(term.value) < 0)
  if (isPar(b)) return (negative || first) && scLead(b) > 0 ? add(...scTerms(b), term) : add(term, ...scTerms(b))
  return (negative || first) && ratSign(b) > 0 ? add(num(b), term) : add(term, num(b))
}
// c/inner mit Vorzeichen vor dem Bruch
const recipExpr = (c: Sc, inner: Expr): Expr => {
  if (isPar(c)) return scLead(c) < 0 ? neg(div(scExpr(scNeg(c)), inner)) : div(scExpr(c), inner)
  return ratSign(c) < 0 ? neg(div(num(ratNeg(c)), inner)) : div(num(c), inner)
}

// Formel der Verkettung in x (units von innen nach außen)
export function chainExpr(units: readonly Unit[], start: Expr = X): Expr {
  let e = start
  for (let k = 0; k < units.length; k++) {
    const u = units[k]
    const next = units[k + 1]
    // Kehrwert mit Faktor davor: der Faktor kommt in den Zähler (2 · 3/(x − 1) + 1 = 6/(x − 1) + 1)
    if (u.kind === 'recip' && next?.kind === 'lin') {
      e = withConst(recipExpr(scMul(u.c, next.a), e), next.b, next.first)
      k++
      continue
    }
    e = unitExpr(u, e)
  }
  return e
}

export function unitExpr(u: Unit, inner: Expr): Expr {
  switch (u.kind) {
    case 'lin':
      return withConst(scaled(u.a, inner), u.b, u.first)
    case 'exp':
      return exp(inner)
    case 'ln':
      return ln(inner)
    case 'sqrt':
      return sqrt(inner)
    case 'cube':
      return pow(inner, num(3))
    case 'cbrt':
      return root(inner, 3)
    case 'recip':
      return recipExpr(u.c, inner)
    case 'mob':
      return div(withConst(scaled(u.a, inner), u.b), withConst(scaled(u.c, inner), u.d))
    case 'square':
      return pow(inner, num(2))
  }
}

// Wert der Verkettung (unabhängig von der Formel, für Gegenproben); mit Parameter beim Wert pv
export function chainValue(units: readonly Unit[], x: number, pv: number = PARAM_REF): number {
  let v = x
  for (const u of units) {
    switch (u.kind) {
      case 'lin':
        v = scValue(u.a, pv) * v + scValue(u.b, pv)
        break
      case 'exp':
        v = Math.exp(v)
        break
      case 'ln':
        v = v > 0 ? Math.log(v) : NaN
        break
      case 'sqrt':
        v = v >= 0 ? Math.sqrt(v) : NaN
        break
      case 'cube':
        v = v ** 3
        break
      case 'cbrt':
        v = Math.cbrt(v)
        break
      case 'recip':
        v = v !== 0 ? scValue(u.c, pv) / v : NaN
        break
      case 'mob': {
        const den = rn(u.c) * v + rn(u.d)
        v = den !== 0 ? (rn(u.a) * v + rn(u.b)) / den : NaN
        break
      }
      case 'square':
        v = u.branch * v >= 0 ? v * v : NaN
        break
    }
    if (!Number.isFinite(v)) return NaN
  }
  return v
}
const rn = (r: Rational) => Number(r.n) / Number(r.d)

// ---------------------------------------------------------------- Definitions- und Wertebereich

// Bausteine für die Rechnung mit Bereichen: Der Bruch (au + b)/(cu + d) ist a/c + ((bc − ad)/c)/(cu + d); auch für die
// Grenzwerte an den Rändern (edges.ts, M13 Schritt 5a-2a)
export type Layer =
  | { readonly kind: 'lin'; readonly a: Sc; readonly b: Sc }
  | { readonly kind: 'exp' | 'ln' | 'sqrt' | 'cube' | 'cbrt' }
  | { readonly kind: 'recip'; readonly c: Sc }
  | { readonly kind: 'square'; readonly branch: 1 | -1 }

export function layersOf(u: Unit): Layer[] {
  if (u.kind !== 'mob') return [u]
  return [
    { kind: 'lin', a: u.c, b: u.d },
    { kind: 'recip', c: ratDiv(ratSub(ratMul(u.b, u.c), ratMul(u.a, u.d)), u.c) },
    { kind: 'lin', a: ONE, b: ratDiv(u.a, u.c) },
  ]
}

// Wo ist der Baustein definiert? (in u)
function allowedOf(l: Layer): IntervalSet {
  switch (l.kind) {
    case 'ln':
      return [interval(PT_ZERO, false, PLUS_INF, false)]
    case 'sqrt':
      return [interval(PT_ZERO, true, PLUS_INF, false)]
    case 'recip':
      return [interval(MINUS_INF, false, PT_ZERO, false), interval(PT_ZERO, false, PLUS_INF, false)]
    case 'square':
      return l.branch > 0 ? [interval(PT_ZERO, true, PLUS_INF, false)] : [interval(MINUS_INF, false, PT_ZERO, true)]
    default:
      return [ALL]
  }
}

// Richtung; mit Parameter nur, wenn das Vorzeichen für alle Werte gilt (sonst ParamError)
export function dirOf(l: Layer): 1 | -1 {
  switch (l.kind) {
    case 'lin':
      return scSign(l.a) > 0 ? 1 : -1
    case 'recip':
      return scSign(l.c) > 0 ? -1 : 1
    case 'square':
      return l.branch
    default:
      return 1
  }
}

// Baustein −u (mal −1, nichts dazu)
const isMinusOne = (l: Extract<Layer, { kind: 'lin' }>) => scIsMinusOne(l.a) && scIsZero(l.b)

// a·v + b bzw. c/v mit Parameter: null, wenn das Ergebnis keine Zahl der Form aus param.ts ist
function parCalc(f: () => Sc): Pt | null {
  try {
    return ptSc(f())
  } catch (e) {
    if (e instanceof ParamError) return null
    throw e
  }
}

// Bild einer Stelle (side 1: Grenze von oben genähert, −1: von unten); null, wenn es keine einfache genaue Zahl ist
export function imagePt(l: Layer, p: Pt, side: 1 | -1): Pt | null {
  switch (l.kind) {
    case 'lin': {
      if (p.kind === 'inf') return { kind: 'inf', sign: (p.sign * scSign(l.a)) as 1 | -1 }
      if (p.kind === 'rat' && isRat(l.a) && isRat(l.b)) return ptRat(ratAdd(ratMul(l.a, p.r), l.b))
      const v = scOfPt(p)
      if (v) return parCalc(() => scAdd(scMul(l.a, v), l.b))
      // −ln r = ln(1/r) (Lücke von c/(a − b e^{−x}), M13 Schritt 5a-2a), auch mit Parameter
      if (p.kind === 'ln' && isMinusOne(l)) return ptLnOf(ratDiv(ONE, p.r))
      if (p.kind === 'lnpar' && isMinusOne(l)) return lnParPt(scDiv(ONE, p.v))
      return scIsOne(l.a) && scIsZero(l.b) ? p : null
    }
    case 'exp':
      if (p.kind === 'inf') return p.sign > 0 ? PLUS_INF : PT_ZERO
      if (p.kind === 'rat') return ptExpOf(p.r)
      if (p.kind === 'lnpar') return ptSc(p.v)
      return p.kind === 'ln' ? ptRat(p.r) : null
    case 'ln':
      if (p.kind === 'inf') return p.sign > 0 ? PLUS_INF : null
      if (p.kind === 'rat') return isZero(p.r) ? MINUS_INF : ptLnOf(p.r)
      if (p.kind === 'par') return lnParPt(p.v)
      return p.kind === 'exp' ? ptRat(p.r) : null
    case 'sqrt': {
      if (p.kind === 'inf') return p.sign > 0 ? PLUS_INF : null
      const s = p.kind === 'rat' ? ratSqrt(p.r) : null
      return s ? ptRat(s) : null
    }
    case 'cube':
      if (p.kind === 'inf') return p
      return p.kind === 'rat' ? ptRat(ratMul(p.r, ratMul(p.r, p.r))) : null
    case 'cbrt': {
      if (p.kind === 'inf') return p
      const s = p.kind === 'rat' ? ratCbrt(p.r) : null
      return s ? ptRat(s) : null
    }
    case 'recip': {
      if (p.kind === 'inf') return PT_ZERO
      if (p.kind === 'rat' && isZero(p.r)) return { kind: 'inf', sign: (scSign(l.c) * side) as 1 | -1 }
      if (p.kind === 'rat' && isRat(l.c)) return ptRat(ratDiv(l.c, p.r))
      const v = scOfPt(p)
      if (v) return parCalc(() => scDiv(l.c, v))
      return p.kind === 'exp' && scIsOne(l.c) ? ptExpOf(ratNeg(p.r)) : null
    }
    case 'square':
      if (p.kind === 'inf') return PLUS_INF
      return p.kind === 'rat' ? ptRat(ratMul(p.r, p.r)) : null
  }
}

// ln v mit Parameter: nur für v > 0 bei allen Werten des Parameters (sonst änderte sich der Aufbau mit dem Parameter)
function lnParPt(v: Sc): Pt | null {
  if (isRat(v)) return ptLnOf(v)
  try {
    return scSign(v) > 0 ? { kind: 'lnpar', v } : null
  } catch (e) {
    if (e instanceof ParamError) return null
    throw e
  }
}

// Stelle vor dem Baustein zu einem Wert danach (für Schnittstellen wie u = 0)
function preimagePt(l: Layer, v: Pt): Pt | null {
  switch (l.kind) {
    case 'lin': {
      if (v.kind === 'inf') return { kind: 'inf', sign: (v.sign * scSign(l.a)) as 1 | -1 }
      if (v.kind === 'ln' && isMinusOne(l)) return ptLnOf(ratDiv(ONE, v.r))
      if (v.kind === 'lnpar' && isMinusOne(l)) return lnParPt(scDiv(ONE, v.v))
      if (v.kind === 'rat' && isRat(l.a) && isRat(l.b)) return ptRat(ratDiv(ratSub(v.r, l.b), l.a))
      const w = scOfPt(v)
      return w ? parCalc(() => scDiv(scSub(w, l.b), l.a)) : null
    }
    case 'exp':
      return imagePt({ kind: 'ln' }, v, 1)
    case 'ln':
      return imagePt({ kind: 'exp' }, v, 1)
    case 'sqrt':
      return v.kind === 'rat' && ratSign(v.r) >= 0 ? ptRat(ratMul(v.r, v.r)) : null
    case 'cube':
      return imagePt({ kind: 'cbrt' }, v, 1)
    case 'cbrt':
      return imagePt({ kind: 'cube' }, v, 1)
    case 'recip': {
      if (v.kind === 'rat' && !isZero(v.r) && isRat(l.c)) return ptRat(ratDiv(l.c, v.r))
      const w = scOfPt(v)
      return w && !scIsZero(w) ? parCalc(() => scDiv(l.c, w)) : null
    }
    case 'square': {
      const s = v.kind === 'rat' ? ratSqrt(v.r) : null
      return s ? ptRat(l.branch > 0 ? s : ratNeg(s)) : null
    }
  }
}

function intersect(a: Interval, b: Interval): Interval | null {
  const la = ptNum(a.lo)
  const lb = ptNum(b.lo)
  const lo = la > lb ? { p: a.lo, in: a.loIn } : lb > la ? { p: b.lo, in: b.loIn } : { p: a.lo, in: a.loIn && b.loIn }
  const ha = ptNum(a.hi)
  const hb = ptNum(b.hi)
  const hi = ha < hb ? { p: a.hi, in: a.hiIn } : hb < ha ? { p: b.hi, in: b.hiIn } : { p: a.hi, in: a.hiIn && b.hiIn }
  const l = ptNum(lo.p)
  const h = ptNum(hi.p)
  if (l > h || (l === h && !(lo.in && hi.in)) || l === h) return null
  return interval(lo.p, lo.in, hi.p, hi.in)
}

// Grund einer Grenze des Definitionsbereichs: Logarithmus (>), Wurzel (≥), Nenner (≠) oder vorgegeben
export type Cause = 'ln' | 'sqrt' | 'recip' | 'given' | null

export type Piece = {
  readonly x: Interval
  readonly loCause: Cause
  readonly hiCause: Cause
  // Bild des Stücks und Richtung (1: steigend)
  readonly y: Interval
  readonly dir: 1 | -1
}

export type Analysis = {
  readonly domain: IntervalSet
  readonly range: IntervalSet
  readonly pieces: readonly Piece[]
  // jeder Wert wird höchstens einmal angenommen
  readonly injective: boolean
}

// Definitions- und Wertebereich, exakt; null, wenn eine Grenze keine einfache genaue Zahl ist oder (mit Parameter) ein
// Vorzeichen vom Wert des Parameters abhängt
export function analyze(units: readonly Unit[], given?: Interval): Analysis | null {
  try {
    return analyzeChain(units, given)
  } catch (e) {
    if (e instanceof ParamError) return null
    throw e
  }
}

function analyzeChain(units: readonly Unit[], given?: Interval): Analysis | null {
  type Work = { x: Interval; loCause: Cause; hiCause: Cause; u: Interval; dir: 1 | -1 }
  const start = given ?? ALL
  let pieces: Work[] = [{ x: start, loCause: given && isFinitePt(start.lo) ? 'given' : null, hiCause: given && isFinitePt(start.hi) ? 'given' : null, u: start, dir: 1 }]
  const prefix: Layer[] = []
  const back = (v: Pt): Pt | null => prefix.reduceRight<Pt | null>((acc, l) => (acc ? preimagePt(l, acc) : null), v)
  for (const l of units.flatMap(layersOf)) {
    const next: Work[] = []
    for (const pc of pieces) {
      for (const allowed of allowedOf(l)) {
        const part = intersect(pc.u, allowed)
        if (!part) continue
        // Grenzen in x: unverändert, wo die Grenze in u gleich blieb, sonst zurückgerechnet
        const sameLo = ptEq(part.lo, pc.u.lo) && part.loIn === pc.u.loIn
        const sameHi = ptEq(part.hi, pc.u.hi) && part.hiIn === pc.u.hiIn
        const cause: Cause = l.kind === 'ln' || l.kind === 'sqrt' || l.kind === 'recip' ? l.kind : 'given'
        let xLo: Pt | null
        let xHi: Pt | null
        let loCause: Cause
        let hiCause: Cause
        let loIn: boolean
        let hiIn: boolean
        if (pc.dir > 0) {
          xLo = sameLo ? pc.x.lo : back(part.lo)
          xHi = sameHi ? pc.x.hi : back(part.hi)
          loCause = sameLo ? pc.loCause : cause
          hiCause = sameHi ? pc.hiCause : cause
          loIn = part.loIn
          hiIn = part.hiIn
        } else {
          xLo = sameHi ? pc.x.lo : back(part.hi)
          xHi = sameLo ? pc.x.hi : back(part.lo)
          loCause = sameHi ? pc.loCause : cause
          hiCause = sameLo ? pc.hiCause : cause
          loIn = part.hiIn
          hiIn = part.loIn
        }
        if (!xLo || !xHi) return null
        const a = imagePt(l, part.lo, 1)
        const b = imagePt(l, part.hi, -1)
        if (!a || !b) return null
        const d = dirOf(l)
        const u = d > 0 ? interval(a, part.loIn, b, part.hiIn) : interval(b, part.hiIn, a, part.loIn)
        next.push({ x: interval(xLo, loIn, xHi, hiIn), loCause, hiCause, u, dir: (pc.dir * d) as 1 | -1 })
      }
    }
    pieces = next
    prefix.push(l)
  }
  if (pieces.length === 0) return null
  const sorted = [...pieces].sort((p, q) => ptNum(p.x.lo) - ptNum(q.x.lo))
  const ranges = [...sorted].map((p) => p.u).sort((p, q) => ptNum(p.lo) - ptNum(q.lo))
  let injective = true
  for (let k = 1; k < ranges.length; k++) {
    const gap = ptNum(ranges[k].lo) - ptNum(ranges[k - 1].hi)
    if (gap < 0 || (gap === 0 && ranges[k].loIn && ranges[k - 1].hiIn)) injective = false
  }
  return {
    domain: normalizeSet(sorted.map((p) => p.x)),
    range: normalizeSet(ranges),
    pieces: sorted.map((p) => ({ x: p.x, loCause: p.loCause, hiCause: p.hiCause, y: p.u, dir: p.dir })),
    injective,
  }
}

// ---------------------------------------------------------------- rechte Seite beim Auflösen: (p·t + q)/(r·t + s)

// t ist ein Baustein in y (am Anfang y selbst, nach dem Logarithmieren ln(…), nach dem Quadrieren (…)² …); die Zahlen p, q,
// r, s auch mit Parameter (M13 Schritt 5a-2b)
export type Frac = { readonly p: Sc; readonly q: Sc; readonly r: Sc; readonly s: Sc; readonly t: Expr }
type RatFrac = Frac & { readonly p: Rational; readonly q: Rational; readonly r: Rational; readonly s: Rational }
const isRatFrac = (f: Frac): f is RatFrac => isRat(f.p) && isRat(f.q) && isRat(f.r) && isRat(f.s)

export const atom = (t: Expr): Frac => ({ p: ONE, q: ZERO, r: ZERO, s: ONE, t })
export const FRAC_Y = atom(Y)

const gcdBig = (a: bigint, b: bigint): bigint => {
  let [x, y] = [a < 0n ? -a : a, b < 0n ? -b : b]
  while (y) [x, y] = [y, x % y]
  return x
}
// ganze Zahlen ohne gemeinsamen Teiler
function integerCoefs(f: RatFrac): [bigint, bigint, bigint, bigint] {
  const vals = [f.p, f.q, f.r, f.s]
  const lcm = vals.reduce((acc, v) => (acc * v.d) / gcdBig(acc, v.d), 1n)
  const ints = vals.map((v) => (v.n * lcm) / v.d)
  const g = ints.reduce((acc, v) => gcdBig(acc, v), 0n) || 1n
  return ints.map((v) => v / g) as [bigint, bigint, bigint, bigint]
}

// P·t + Q als Term: positives Glied vorn („4 - 2y“, „y + 2“, „e^{y} - 1“)
function linearExpr(P: bigint, Q: bigint, t: Expr): Expr {
  if (P === 0n) return num(Q)
  const tPart = scaled(rat(P), t)
  return Q === 0n ? tPart : withConst(tPart, rat(Q))
}
const leadsMinus = (P: bigint, Q: bigint) => (P === 0n ? Q < 0n : P < 0n && Q <= 0n)

export function fracExpr(f: Frac): Expr {
  if (!isRatFrac(f)) return parFracExpr(f)
  let [P, Q, Rr, S] = integerCoefs(f)
  if (Rr === 0n) {
    if (S < 0n) [P, Q, S] = [-P, -Q, -S]
    if (S === 1n) return linearExpr(P, Q, f.t)
    if (leadsMinus(P, Q)) return neg(div(linearExpr(-P, -Q, f.t), num(S)))
    return div(linearExpr(P, Q, f.t), num(S))
  }
  // Vorzeichen so, dass möglichst wenige Minus vorn stehen; der Nenner mit positivem Glied vorn
  const score = (a: bigint, b: bigint, c: bigint, d: bigint) => (leadsMinus(a, b) ? 1 : 0) + (leadsMinus(c, d) ? 1 : 0)
  if (score(-P, -Q, -Rr, -S) < score(P, Q, Rr, S)) [P, Q, Rr, S] = [-P, -Q, -Rr, -S]
  if (leadsMinus(Rr, S)) [P, Q, Rr, S] = [-P, -Q, -Rr, -S]
  if (leadsMinus(P, Q) && !leadsMinus(Rr, S)) return neg(div(linearExpr(-P, -Q, f.t), linearExpr(Rr, S, f.t)))
  return div(linearExpr(P, Q, f.t), linearExpr(Rr, S, f.t))
}

// mit Parameter beim Wert pv
export function fracValue(f: Frac, y: number, pv: number = PARAM_REF): number {
  const t = evaluate(f.t, { y, ...paramEnv(pv) })
  const den = scValue(f.r, pv) * t + scValue(f.s, pv)
  return den === 0 ? NaN : (scValue(f.p, pv) * t + scValue(f.q, pv)) / den
}

// Ist f nur der Baustein selbst (ohne Zahl, Faktor, Bruch)?
export const isAtomOnly = (f: Frac) => scIsOne(f.p) && scIsZero(f.q) && scIsZero(f.r) && scIsOne(f.s)

// (f − b)/a
export const fracLin = (f: Frac, a: Sc, b: Sc): Frac => ({ p: scSub(f.p, scMul(b, f.r)), q: scSub(f.q, scMul(b, f.s)), r: scMul(a, f.r), s: scMul(a, f.s), t: f.t })
// c/f
export const fracRecip = (f: Frac, c: Sc): Frac => ({ p: scMul(c, f.r), q: scMul(c, f.s), r: f.p, s: f.q, t: f.t })
// (b − d·f)/(c·f − a): u aus (a·u + b)/(c·u + d) = f
export const fracMob = (f: Frac, a: Sc, b: Sc, c: Sc, d: Sc): Frac => ({
  p: scSub(scMul(b, f.r), scMul(d, f.p)),
  q: scSub(scMul(b, f.s), scMul(d, f.q)),
  r: scSub(scMul(c, f.p), scMul(a, f.r)),
  s: scSub(scMul(c, f.q), scMul(a, f.s)),
  t: f.t,
})

// ---------------------------------------------------------------- rechte Seite mit Parameter (M13 Schritt 5a-2b)

// ganzzahliges Polynom im Parameter: c0 + c1·p
type IP = readonly [bigint, bigint]
const ipLead = ([c0, c1]: IP): number => (c1 !== 0n ? (c1 > 0n ? 1 : -1) : c0 > 0n ? 1 : c0 < 0n ? -1 : 0)
const ipNeg = ([c0, c1]: IP): IP => [-c0, -c1]
const ipIsZero = ([c0, c1]: IP) => c0 === 0n && c1 === 0n

// die vier Zahlen als ganzzahlige Polynome im Parameter, ohne gemeinsamen Teiler (gemeinsamer Nenner mit Parameter wird
// hinübergenommen: (y + 3/a)/2 = (ay + 3)/(2a)); ParamError, wenn dabei ein Quadrat des Parameters entstünde
function parCoefs(f: Frac): { readonly name: Par['name']; readonly ips: [IP, IP, IP, IP] } {
  const vals = [f.p, f.q, f.r, f.s]
  const name = vals.find(isPar)!.name
  // gemeinsamer Nenner: Produkt der verschiedenen Nenner mit Parameter (d0 + p)
  const dens: Rational[] = []
  for (const v of vals) if (isPar(v) && !isZero(v.d1) && !dens.some((d) => d.n === v.d0.n && d.d === v.d0.d)) dens.push(v.d0)
  if (dens.length > 1) throw new ParamError('zwei verschiedene Nenner mit Parameter')
  const den = dens[0]
  // Zähler mal (Nenner / eigener Nenner) als [c0, c1] mit Brüchen
  const polys = vals.map((v): [Rational, Rational] => {
    if (isRat(v)) return den ? [ratMul(v, den), v] : [v, ZERO]
    if (isZero(v.d1)) {
      // (n0 + n1·p)/d0, d0 = 1 nach der Normierung
      if (!den) return [v.n0, v.n1]
      if (!isZero(v.n1)) throw new ParamError('Quadrat des Parameters')
      return [ratMul(v.n0, den), v.n0]
    }
    if (!isZero(v.d1) && !isOne(v.d1)) throw new ParamError('nicht normiert')
    return [v.n0, v.n1]
  })
  const flat = polys.flat()
  const lcm = flat.reduce((acc, v) => (acc * v.d) / gcdBig(acc, v.d), 1n)
  const ints = flat.map((v) => (v.n * lcm) / v.d)
  const g = ints.reduce((acc, v) => gcdBig(acc, v), 0n) || 1n
  const k = ints.map((v) => v / g)
  return { name, ips: [[k[0], k[1]], [k[2], k[3]], [k[4], k[5]], [k[6], k[7]]] }
}

// P·t + Q mit Parameter: „ay - 3“, „a - 2y“, „(a + 1)y“, „2ky + 1“
function parLinearExpr(P: IP, Q: IP, t: Expr, name: Par['name']): Expr {
  const p = paramVar(name)
  const qSc: Sc = Q[1] === 0n ? rat(Q[0]) : scDiv(scAdd(rat(Q[0]), scMul(rat(Q[1]), { kind: 'par', name, n0: ZERO, n1: ONE, d0: ONE, d1: ZERO })), ONE)
  if (ipIsZero(P)) return scExpr(qSc)
  let tPart: Expr
  if (P[1] === 0n) tPart = scaled(rat(P[0]), t)
  else if (P[0] === 0n) tPart = P[1] === 1n ? mul(p, t) : P[1] === -1n ? neg(mul(p, t)) : P[1] > 0n ? mul(num(P[1]), p, t) : neg(mul(num(-P[1]), p, t))
  else tPart = mul(linParExpr(P[1], P[0], p), t)
  return ipIsZero(Q) ? tPart : withConst(tPart, qSc)
}
const ipLeadsMinus = (P: IP, Q: IP) => (ipIsZero(P) ? ipLead(Q) < 0 : ipLead(P) < 0 && ipLead(Q) <= 0)

// wie fracExpr, mit Parameter in den Zahlen
function parFracExpr(f: Frac): Expr {
  const { name, ips } = parCoefs(f)
  let [P, Q, Rr, S] = ips
  const lin = (a: IP, b: IP) => parLinearExpr(a, b, f.t, name)
  if (ipIsZero(Rr)) {
    if (ipLead(S) < 0) [P, Q, S] = [ipNeg(P), ipNeg(Q), ipNeg(S)]
    if (S[1] === 0n && S[0] === 1n) return lin(P, Q)
    const den = S[1] === 0n ? num(S[0]) : linParExpr(S[1], S[0], paramVar(name))
    if (ipLeadsMinus(P, Q)) return neg(div(lin(ipNeg(P), ipNeg(Q)), den))
    return div(lin(P, Q), den)
  }
  const score = (a: IP, b: IP, c: IP, d: IP) => (ipLeadsMinus(a, b) ? 1 : 0) + (ipLeadsMinus(c, d) ? 1 : 0)
  if (score(ipNeg(P), ipNeg(Q), ipNeg(Rr), ipNeg(S)) < score(P, Q, Rr, S)) [P, Q, Rr, S] = [ipNeg(P), ipNeg(Q), ipNeg(Rr), ipNeg(S)]
  if (ipLeadsMinus(Rr, S)) [P, Q, Rr, S] = [ipNeg(P), ipNeg(Q), ipNeg(Rr), ipNeg(S)]
  if (ipLeadsMinus(P, Q) && !ipLeadsMinus(Rr, S)) return neg(div(lin(ipNeg(P), ipNeg(Q)), lin(Rr, S)))
  return div(lin(P, Q), lin(Rr, S))
}

// Umkehrung eines Bausteins: aus „Baustein(I) = f“ wird „I = …“ (richtig)
export function invertUnit(u: Unit, f: Frac): Frac {
  switch (u.kind) {
    case 'lin':
      return fracLin(f, u.a, u.b)
    case 'recip':
      return fracRecip(f, u.c)
    case 'mob':
      return fracMob(f, u.a, u.b, u.c, u.d)
    case 'exp':
      return atom(ln(fracExpr(f)))
    case 'ln':
      return atom(exp(fracExpr(f)))
    case 'sqrt':
      return powerOf(f, 2)
    case 'cube':
      return atom(root(fracExpr(f), 3))
    case 'cbrt':
      return powerOf(f, 3)
    case 'square': {
      const s = sqrt(fracExpr(f))
      return atom(u.branch > 0 ? s : neg(s))
    }
  }
}

// f hoch n; ein Bruch (P·t + Q)/S als (P·t + Q)^n/S^n, damit kein Bruch im Bruch entsteht (ohne Parameter)
function powerOf(f: Frac, n: 2 | 3): Frac {
  if (!isRatFrac(f)) throw new ParamError('Potenz mit Parameter')
  const [P0, Q0, R0, S0] = integerCoefs(f)
  if (R0 !== 0n) {
    // Zahl durch (r·t + s): c^n/(r·t + s)^n
    if (P0 !== 0n) return atom(pow(fracExpr(f), num(n)))
    let [Q, Rr, S] = [Q0, R0, S0]
    if (leadsMinus(Rr, S) && n === 2) [Rr, S] = [-Rr, -S]
    const cn = n === 2 ? Q * Q : Q * Q * Q
    return { p: ZERO, q: rat(cn), r: ONE, s: ZERO, t: pow(linearExpr(Rr, S, f.t), num(n)) }
  }
  let [P, Q] = [P0, Q0]
  let S = S0
  if (S < 0n) [P, Q, S] = [-P, -Q, -S]
  // (−u)² = u², (−u)³ = −u³
  let outer = 1n
  if (leadsMinus(P, Q)) {
    ;[P, Q] = [-P, -Q]
    if (n === 3) outer = -1n
  }
  const base = linearExpr(P, Q, f.t)
  const den = n === 2 ? S * S : S * S * S
  return { p: rat(outer), q: ZERO, r: ZERO, s: rat(den), t: pow(base, num(n)) }
}

// Umkehrfunktion als Term in y (Bausteine von innen nach außen)
export function inverseOf(units: readonly Unit[]): Frac {
  return units.reduceRight((f, u) => invertUnit(u, f), FRAC_Y)
}
export const inYasX = (e: Expr): Expr => substitute(e, 'y', X)

// Bedingung, unter der der Schritt geht (für „Wertemenge über die Umkehrfunktion“), als LaTeX; null ohne Bedingung
export function stepCondition(u: Unit, f: Frac): string | null {
  const t = toLatex(fracExpr(f))
  switch (u.kind) {
    case 'exp':
      return `${t} > 0`
    case 'sqrt':
    case 'square':
      return `${t} \\ge 0`
    case 'recip':
      return `${t} \\ne 0`
    case 'mob':
      return `${toLatex(fracExpr(fracLin(f, rat(1), ratDiv(u.a, u.c))))} \\ne 0`
    default:
      return null
  }
}

// Hinweis auf das Vorzeichen des Parameters, wenn ein Baustein mit ihm die Richtung bestimmt („wegen $k > 0$“)
export function paramNote(u: Unit): string {
  const v = u.kind === 'lin' ? u.a : u.kind === 'recip' ? u.c : null
  return v && isPar(v) ? ` (wegen $${v.name} > 0$)` : ''
}

// ---------------------------------------------------------------- Monotonie in Worten

const steigt = (d: number) => (d > 0 ? 'steigt' : 'fällt')
// Satz je Baustein: wie er die Richtung ändert
function unitPhrase(u: Unit): string {
  switch (u.kind) {
    case 'lin':
      // Faktor mit Parameter: Das Vorzeichen des Parameters entscheidet (M13 Schritt 5a-2b)
      if (isPar(u.a)) return `mal $${toLatex(scExpr(u.a))}$ ${scSign(u.a) < 0 ? 'dreht die Richtung um' : 'ändert die Richtung nicht'}${paramNote(u)}`
      if (ratSign(u.a) < 0) return 'das Minus davor dreht die Richtung um'
      if (isOne(u.a)) return isPar(u.b) ? `plus $${toLatex(scExpr(u.b))}$ ändert die Richtung nicht` : 'plus eine Zahl ändert die Richtung nicht'
      return scIsZero(u.b) ? 'mal eine positive Zahl ändert die Richtung nicht' : 'mal eine positive Zahl und plus eine Zahl ändern die Richtung nicht'
    case 'exp':
      return '$e^{u}$ steigt'
    case 'ln':
      return '$\\ln u$ steigt'
    case 'sqrt':
      return '$\\sqrt{u}$ steigt'
    case 'cube':
      return '$u^3$ steigt'
    case 'cbrt':
      return '$\\sqrt[3]{u}$ steigt'
    case 'recip':
      if (isPar(u.c)) {
        const shown = toLatex(recipExpr(u.c, variable('u')))
        return `$${shown}$ ${scSign(u.c) > 0 ? 'fällt' : 'steigt'} (links und rechts von $u = 0$${paramNote(u).replace(/^ \(/, ', ').replace(/\)$/, '')})`
      }
      return ratSign(u.c) > 0 ? `$\\frac{${toLatex(num(u.c))}}{u}$ fällt (links und rechts von $u = 0$)` : `$-\\frac{${toLatex(num(ratNeg(u.c)))}}{u}$ steigt (links und rechts von $u = 0$)`
    case 'mob': {
      const det = ratSub(ratMul(u.a, u.d), ratMul(u.b, u.c))
      return `der Bruch ${steigt(ratSign(det))} in $u$ (links und rechts der Polstelle)`
    }
    case 'square':
      return u.branch > 0 ? '$u^2$ steigt für $u \\ge 0$' : '$u^2$ fällt für $u \\le 0$'
  }
}

const unitDir = (u: Unit): 1 | -1 => {
  if (u.kind === 'mob') return ratSign(ratSub(ratMul(u.a, u.d), ratMul(u.b, u.c))) > 0 ? 1 : -1
  return layersOf(u).reduce<1 | -1>((d, l) => (d * dirOf(l)) as 1 | -1, 1)
}

// „Von innen nach außen: −x fällt; e^u steigt, also fällt e^{−x}; …“. split: Der Definitionsbereich besteht aus mehreren
// Teilen (Polstelle); ab dem Kehrwert gilt die Richtung dann nur auf jedem Teil
export function monotonyText(units: readonly Unit[], split = false): string {
  const parts: string[] = []
  let d: 1 | -1 = 1
  let shown: Expr = X
  let pole = false
  const where = () => (pole ? ' (auf jedem Teil)' : '')
  for (let k = 0; k < units.length; k++) {
    const u = units[k]
    d = (d * unitDir(u)) as 1 | -1
    if (split && (u.kind === 'recip' || u.kind === 'mob')) pole = true
    // Kehrwert und Faktor danach stehen zusammen in der Formel
    if (u.kind === 'recip' && units[k + 1]?.kind === 'lin') {
      const next = units[k + 1] as Extract<Unit, { kind: 'lin' }>
      d = (d * unitDir(next)) as 1 | -1
      const c = scMul(u.c, next.a)
      shown = chainExpr(units.slice(0, k + 2))
      parts.push(`${unitPhrase(recip(c) as Unit)}, also ${steigt(d)} $${toLatex(shown)}$${where()}`)
      k++
      continue
    }
    shown = chainExpr(units.slice(0, k + 1))
    parts.push(k === 0 ? `$${toLatex(shown)}$ ${steigt(d)}${pole ? ' links und rechts der Polstelle' : ''}${paramNote(u)}` : `${unitPhrase(u)}, also ${steigt(d)} $${toLatex(shown)}$${where()}`)
  }
  return `Von innen nach außen: ${parts.join('; ')}.`
}

// ---------------------------------------------------------------- Hilfen für falsche Antworten

export const valueAt = (e: Expr, y: number) => evaluate(e, { y, ...paramEnv() })
export const mulE = (e: Expr) => mulDot(E, e)
export { E }
