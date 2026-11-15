import { type Expr, E, PI, add, cos, div, exp, fn, ln, mul, neg, num, pow, sin, sqrt, sub, tan, variable } from '../expr/types.ts'
import { type Rational, ONE, ZERO, isZero, rat, ratAdd, ratDiv, ratMul, ratNeg, ratSign } from '../rational.ts'

// Taylor-Reihen um eine Stelle a (M13 Schritt 3a, Tätigkeit „Grenzwerte“): Ein Term in x heißt hier `Term` und trägt
// neben dem Termbaum (wie er dasteht) seine Reihe in u = x − a bis zur Ordnung ORDER. Die Koeffizienten sind exakt,
// als Bruch mal einer Potenz von π (`Coef`), damit Stellen wie sin(πx) bei x → 1 gehen. Aus der Reihe liest die Engine
// ab, was beim Einsetzen herauskommt: f^{(k)}(a) = k! · c_k. So stimmt jeder Wert im Rechenweg genau; die Tests prüfen
// ihn zusätzlich numerisch an den abgeleiteten Termen.

export const ORDER = 7
export const X = variable('x')

// r · π^p; Summen nur bei gleicher Potenz von π (die Baukästen mischen π nie mit Zahlen)
export type Coef = { readonly r: Rational; readonly p: number }
export type Series = readonly Coef[]

export const C0: Coef = { r: ZERO, p: 0 }
export const cRat = (r: Rational, p = 0): Coef => ({ r, p: isZero(r) ? 0 : p })
export const cIsZero = (c: Coef) => isZero(c.r)
export function cAdd(a: Coef, b: Coef): Coef {
  if (isZero(a.r)) return b
  if (isZero(b.r)) return a
  if (a.p !== b.p) throw new Error('Reihe mischt π mit Zahlen')
  return cRat(ratAdd(a.r, b.r), a.p)
}
export const cMul = (a: Coef, b: Coef): Coef => cRat(ratMul(a.r, b.r), a.p + b.p)
export const cDiv = (a: Coef, b: Coef): Coef => cRat(ratDiv(a.r, b.r), a.p - b.p)
export const cNeg = (a: Coef): Coef => cRat(ratNeg(a.r), a.p)
export const cScale = (k: Rational, a: Coef): Coef => cRat(ratMul(k, a.r), a.p)
export const cEq = (a: Coef, b: Coef) => (cIsZero(a) && cIsZero(b)) || (a.p === b.p && a.r.n === b.r.n && a.r.d === b.r.d)
export const cSign = (a: Coef) => ratSign(a.r)
export const cNumber = (a: Coef) => (Number(a.r.n) / Number(a.r.d)) * Math.PI ** a.p

// Der Wert als Term: 3, \frac{3}{2}, 2\pi, \frac{\pi}{2}, -\frac{1}{\pi}
export function coefExpr(c: Coef): Expr {
  const negative = ratSign(c.r) < 0
  const r = negative ? ratNeg(c.r) : c.r
  const top = c.p > 0 ? (r.n === 1n ? powPi(c.p) : mul(num(r.n), powPi(c.p))) : num(r.n)
  const bottomFactor = c.p < 0 ? powPi(-c.p) : null
  const bottom = r.d === 1n ? bottomFactor : bottomFactor ? mul(num(r.d), bottomFactor) : num(r.d)
  const value = bottom ? div(top, bottom) : top
  return negative ? neg(value) : value
}
const powPi = (p: number): Expr => (p === 1 ? PI : pow(PI, num(p)))

const factorial = (k: number): Rational => {
  let f = 1n
  for (let i = 2n; i <= BigInt(k); i++) f *= i
  return rat(f)
}

const zeros = (): Coef[] => Array.from({ length: ORDER + 1 }, () => C0)
export const sAdd = (a: Series, b: Series): Series => a.map((c, i) => cAdd(c, b[i]))
export const sScale = (k: Rational, a: Series): Series => a.map((c) => cScale(k, c))
export const sNeg = (a: Series): Series => a.map(cNeg)
export function sMul(a: Series, b: Series): Series {
  const out = zeros()
  for (let i = 0; i <= ORDER; i++) for (let j = 0; i + j <= ORDER; j++) out[i + j] = cAdd(out[i + j], cMul(a[i], b[j]))
  return out
}
// Ordnung der Nullstelle (erster Koeffizient ungleich 0); ORDER + 1, wenn alle 0 sind
export const order = (a: Series) => {
  const i = a.findIndex((c) => !cIsZero(c))
  return i < 0 ? ORDER + 1 : i
}
// k-te Ableitung an der Stelle: k! · c_k
export const derivAt = (a: Series, k: number): Coef => cScale(factorial(k), a[k])

// Reihe aus einer Folge c_k = f(k) mit fester Potenz von π je Glied
const fromFn = (f: (k: number) => Rational | null, piPower: (k: number) => number = () => 0): Series =>
  Array.from({ length: ORDER + 1 }, (_, k) => {
    const r = f(k)
    return r ? cRat(r, piPower(k)) : C0
  })

const powRat = (r: Rational, k: number): Rational => {
  let out = ONE
  for (let i = 0; i < k; i++) out = ratMul(out, r)
  return out
}
// Reihen in u mit Faktor s vor u (s darf π sein: piS = 1)
const sinSeries = (s: Rational, piS = 0) => fromFn((k) => (k % 2 === 1 ? ratDiv(ratMul(rat(((k - 1) / 2) % 2 === 0 ? 1 : -1), powRat(s, k)), factorial(k)) : null), (k) => k * piS)
const cosSeries = (s: Rational, piS = 0) => fromFn((k) => (k % 2 === 0 ? ratDiv(ratMul(rat((k / 2) % 2 === 0 ? 1 : -1), powRat(s, k)), factorial(k)) : null), (k) => k * piS)
const expSeries = (s: Rational) => fromFn((k) => ratDiv(powRat(s, k), factorial(k)))
const lnSeries = (s: Rational) => fromFn((k) => (k === 0 ? null : ratMul(rat(k % 2 === 1 ? 1 : -1, k), powRat(s, k))))
const atanSeries = (s: Rational) => fromFn((k) => (k % 2 === 1 ? ratMul(rat(((k - 1) / 2) % 2 === 0 ? 1 : -1, k), powRat(s, k)) : null))
// tan u = u + u³/3 + 2u⁵/15 + 17u⁷/315
const TAN: readonly (Rational | 0)[] = [0, rat(1), 0, rat(1, 3), 0, rat(2, 15), 0, rat(17, 315)]
const tanSeries = (s: Rational, piS = 0) => fromFn((k) => (TAN[k] === 0 ? null : ratMul(TAN[k] as Rational, powRat(s, k))), (k) => k * piS)
// (1 + s u)^q, binomisch
export const binomSeries = (q: Rational, s: Rational) =>
  fromFn((k) => {
    let c = ONE
    for (let i = 0; i < k; i++) c = ratDiv(ratMul(c, ratAdd(q, rat(-i))), rat(i + 1))
    return ratMul(c, powRat(s, k))
  })
// Polynom in x, um a entwickelt: koeffs[i] vor x^i
export function polySeries(coeffs: readonly Rational[], a: Rational): Series {
  const out = zeros()
  coeffs.forEach((c, i) => {
    // (a + u)^i = Σ C(i, k) a^{i−k} u^k
    let binom = ONE
    for (let k = 0; k <= i && k <= ORDER; k++) {
      out[k] = cAdd(out[k], cRat(ratMul(c, ratMul(binom, powRat(a, i - k)))))
      binom = ratDiv(ratMul(binom, rat(i - k)), rat(k + 1))
    }
  })
  return out
}

export type Term = { readonly expr: Expr; readonly s: Series }

// ---------------------------------------------------------------- Bausteine an der Stelle 0 (u = x)

const kx = (k: Rational): Expr => (ratSign(k) < 0 ? neg(kx(ratNeg(k))) : k.n === 1n && k.d === 1n ? X : k.d === 1n ? mul(num(k.n), X) : mul(num(k), X))
export const ZERO_ATOMS = {
  sin: (k: Rational): Term => ({ expr: sin(kx(k)), s: sinSeries(k) }),
  cos: (k: Rational): Term => ({ expr: cos(kx(k)), s: cosSeries(k) }),
  exp: (k: Rational): Term => ({ expr: exp(kx(k)), s: expSeries(k) }),
  // ln(1 + kx)
  ln: (k: Rational): Term => ({ expr: ln(add(num(1), kx(k))), s: lnSeries(k) }),
  tan: (k: Rational): Term => ({ expr: tan(kx(k)), s: tanSeries(k) }),
  atan: (k: Rational): Term => ({ expr: fn('arctan', kx(k)), s: atanSeries(k) }),
  // √(1 + kx)
  sqrt: (k: Rational): Term => ({ expr: sqrt(add(num(1), kx(k))), s: binomSeries(rat(1, 2), k) }),
}

// ---------------------------------------------------------------- Bausteine an einer Stelle a ≠ 0

// x − a bzw. x + |a|
export const shifted = (a: Rational): Expr => (isZero(a) ? X : ratSign(a) > 0 ? sub(X, num(a)) : add(X, num(ratNeg(a))))
// x^n
export const powerAt = (n: number, a: Rational): Term => ({ expr: n === 1 ? X : pow(X, num(n)), s: polySeries([...Array.from({ length: n }, () => ZERO), ONE], a) })
export const constTerm = (c: Rational, a: Rational): Term => ({ expr: num(c), s: polySeries([c], a) })
// ln x bei a = 1, ln(x − a + 1) sonst
export const lnAt = (a: Rational): Term => ({ expr: ln(isZero(ratAdd(a, rat(-1))) ? X : shifted(ratAdd(a, rat(-1)))), s: lnSeries(ONE) })
// e^{x − a}
export const expAt = (a: Rational): Term => ({ expr: pow(E, shifted(a)), s: expSeries(ONE) })
// √x bei a = 1, 4, 9: √(a + u) = √a · √(1 + u/a)
export const sqrtAt = (a: Rational, root: Rational): Term => ({ expr: sqrt(X), s: sScale(root, binomSeries(rat(1, 2), ratDiv(ONE, a))) })
// sin(πx), cos(πx), tan(πx) bei ganzem a; sin(πx/2), cos(πx/2) bei ungeradem a
const piX = (half: boolean): Expr => (half ? div(mul(PI, X), num(2)) : mul(PI, X))
export function piTrigAt(name: 'sin' | 'cos' | 'tan', a: number, half = false): Term {
  const expr = name === 'sin' ? sin(piX(half)) : name === 'cos' ? cos(piX(half)) : tan(piX(half))
  const s = half ? rat(1, 2) : ONE
  if (!half) {
    const sign = rat(a % 2 === 0 ? 1 : -1)
    if (name === 'tan') return { expr, s: tanSeries(s, 1) }
    return { expr, s: sScale(sign, name === 'sin' ? sinSeries(s, 1) : cosSeries(s, 1)) }
  }
  // a ungerade: πa/2 = π/2 + mπ; sin(π/2 + mπ + v) = (−1)^m cos v, cos(…) = −(−1)^m sin v
  if (a % 2 === 0) throw new Error('halbe Winkel nur bei ungeradem a')
  const m = (a - 1) / 2
  const sign = rat(m % 2 === 0 ? 1 : -1)
  if (name === 'sin') return { expr, s: sScale(sign, cosSeries(s, 1)) }
  if (name === 'cos') return { expr, s: sScale(ratNeg(sign), sinSeries(s, 1)) }
  throw new Error('tan(πx/2) hat bei ungeradem a einen Pol')
}

// ---------------------------------------------------------------- Rechnen mit Termen

export const tScale = (k: Rational, t: Term): Term => ({ expr: scaled(k, t.expr), s: sScale(k, t.s) })
export const tMul = (a: Term, b: Term): Term => ({ expr: mul(a.expr, b.expr), s: sMul(a.s, b.s) })
// Summe; Glieder mit negativem Faktor werden als Minus geschrieben
export const tSum = (...parts: readonly Term[]): Term => ({ expr: add(...parts.map((p) => p.expr)), s: parts.slice(1).reduce((acc, p) => sAdd(acc, p.s), parts[0].s) })
export const tNeg = (t: Term): Term => ({ expr: neg(t.expr), s: sNeg(t.s) })

function scaled(k: Rational, e: Expr): Expr {
  if (ratSign(k) < 0) return neg(scaled(ratNeg(k), e))
  if (k.n === 1n && k.d === 1n) return e
  if (k.d === 1n) return mul(num(k.n), e)
  return k.n === 1n ? div(e, num(k.d)) : mul(num(k), e)
}
