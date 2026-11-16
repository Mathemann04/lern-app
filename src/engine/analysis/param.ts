import { type Expr, add, div, mul, neg, num, variable } from '../expr/types.ts'
import { type Rational, ONE, ZERO, isOne, isZero, rat, ratAbs, ratAdd, ratDiv, ratEq, ratMul, ratNeg, ratSign, ratSub } from '../rational.ts'

// Zahlen mit Parameter (M13 Schritt 5a-2b, Klausuraufgabe „Umkehrfunktion“ wie in älteren Klausuren): In Funktionen wie
// a/(1 + e^{−x}), ln(a − x) oder d − c·e^{−kx} hängen Grenzen, Grenzwerte und die Umkehrfunktion von einem Parameter p > 0 ab.
// Die Engine rechnet mit solchen Zahlen wie mit Brüchen: Jede ist ein Bruch aus zwei linearen Ausdrücken im Parameter,
// (n0 + n1·p)/(d0 + d1·p), z. B. a, −k, 1 − a, a/2, 3/a, (a + 2)/a. Rechnungen, die aus dieser Form herausführen (a²), gehen
// nicht (ParamError); dann baut die Aufgabe eine andere Funktion. Ein Vorzeichen gilt nur, wenn es für alle p > 0 dasselbe
// ist; sonst (1 − a) ist es unbestimmt (ParamError), weil sich der Aufbau der Aufgabe mit dem Parameter ändern könnte.
// Rechnungen ohne Parameter laufen unverändert über rational.ts.

export type ParamName = 'a' | 'k'

export type Par = {
  readonly kind: 'par'
  readonly name: ParamName
  // Zähler n0 + n1·p, Nenner d0 + d1·p; gekürzt und normiert (d1 = 1, oder d1 = 0 und d0 = 1), nie konstant
  readonly n0: Rational
  readonly n1: Rational
  readonly d0: Rational
  readonly d1: Rational
}

// Zahl ohne oder mit Parameter
export type Sc = Rational | Par

export class ParamError extends Error {}

export const isPar = (x: Sc): x is Par => (x as Partial<Par>).kind === 'par'
export const isRat = (x: Sc): x is Rational => !isPar(x)

// Wert, an dem die Engine Stellen ordnet und Zahlen vergleicht (allgemein, keine besondere Zahl); die Tests prüfen alles
// zusätzlich für viele andere Werte des Parameters
export const PARAM_REF = 2.37
// Belegung für evaluate: beide Namen (eine Aufgabe hat höchstens einen Parameter)
export const paramEnv = (p: number = PARAM_REF): Readonly<Record<ParamName, number>> => ({ a: p, k: p })

// Der Parameter selbst (mal einer Zahl)
export const param = (name: ParamName, factor: Rational = ONE): Sc => (isZero(factor) ? ZERO : { kind: 'par', name, n0: ZERO, n1: factor, d0: ONE, d1: ZERO })

// ---------------------------------------------------------------- Polynome im Parameter (für die Rechnung)

type Poly = readonly Rational[]

const trim = (p: Poly): Poly => {
  let n = p.length
  while (n > 0 && isZero(p[n - 1])) n--
  return p.slice(0, n)
}
const degree = (p: Poly) => trim(p).length - 1
const coef = (p: Poly, i: number) => p[i] ?? ZERO
function pAdd(a: Poly, b: Poly): Poly {
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => ratAdd(coef(a, i), coef(b, i)))
}
function pMul(a: Poly, b: Poly): Poly {
  if (a.length === 0 || b.length === 0) return []
  const out: Rational[] = Array.from({ length: a.length + b.length - 1 }, () => ZERO)
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = ratAdd(out[i + j], ratMul(x, y)))))
  return out
}
// Rest von a geteilt durch b (b nicht 0) und der Quotient
function pDivmod(a: Poly, b: Poly): [Poly, Poly] {
  const B = trim(b)
  let r = [...trim(a)]
  const q: Rational[] = Array.from({ length: Math.max(r.length - B.length + 1, 0) }, () => ZERO)
  while (r.length >= B.length && r.length > 0) {
    const shift = r.length - B.length
    const f = ratDiv(r[r.length - 1], B[B.length - 1])
    q[shift] = f
    r = [...trim(r.map((c, i) => (i >= shift && i - shift < B.length ? ratSub(c, ratMul(f, B[i - shift])) : c)))]
  }
  return [trim(q), r]
}
// größter gemeinsamer Teiler, führende Zahl 1
function pGcd(a: Poly, b: Poly): Poly {
  let [x, y] = [trim(a), trim(b)]
  while (y.length > 0) [x, y] = [y, pDivmod(x, y)[1]]
  return x.length === 0 ? [ONE] : x.map((c) => ratDiv(c, x[x.length - 1]))
}

const polysOf = (x: Sc): [Poly, Poly] => (isPar(x) ? [[x.n0, x.n1], [x.d0, x.d1]] : [[x], [ONE]])

function fromPolys(name: ParamName, numP: Poly, denP: Poly): Sc {
  let n = trim(numP)
  let d = trim(denP)
  if (d.length === 0) throw new RangeError('Nenner darf nicht 0 sein')
  if (n.length === 0) return ZERO
  const g = pGcd(n, d)
  if (degree(g) > 0) {
    n = pDivmod(n, g)[0]
    d = pDivmod(d, g)[0]
  }
  if (degree(n) > 1 || degree(d) > 1) throw new ParamError('kein Bruch aus linearen Ausdrücken im Parameter')
  if (degree(n) === 0 && degree(d) === 0) return ratDiv(n[0], d[0])
  const lead = d[d.length - 1]
  const nn = n.map((c) => ratDiv(c, lead))
  const dd = d.map((c) => ratDiv(c, lead))
  return { kind: 'par', name, n0: coef(nn, 0), n1: coef(nn, 1), d0: coef(dd, 0), d1: coef(dd, 1) }
}

function nameOf(x: Sc, y: Sc): ParamName {
  if (isPar(x) && isPar(y) && x.name !== y.name) throw new ParamError('zwei verschiedene Parameter')
  return isPar(x) ? x.name : (y as Par).name
}

// ---------------------------------------------------------------- Rechnen

export function scAdd(x: Sc, y: Sc): Sc {
  if (isRat(x) && isRat(y)) return ratAdd(x, y)
  const [nx, dx] = polysOf(x)
  const [ny, dy] = polysOf(y)
  return fromPolys(nameOf(x, y), pAdd(pMul(nx, dy), pMul(ny, dx)), pMul(dx, dy))
}
export const scNeg = (x: Sc): Sc => (isRat(x) ? ratNeg(x) : { ...x, n0: ratNeg(x.n0), n1: ratNeg(x.n1) })
export const scSub = (x: Sc, y: Sc): Sc => (isRat(x) && isRat(y) ? ratSub(x, y) : scAdd(x, scNeg(y)))
export function scMul(x: Sc, y: Sc): Sc {
  if (isRat(x) && isRat(y)) return ratMul(x, y)
  const [nx, dx] = polysOf(x)
  const [ny, dy] = polysOf(y)
  return fromPolys(nameOf(x, y), pMul(nx, ny), pMul(dx, dy))
}
export function scDiv(x: Sc, y: Sc): Sc {
  if (isRat(x) && isRat(y)) return ratDiv(x, y)
  const [nx, dx] = polysOf(x)
  const [ny, dy] = polysOf(y)
  return fromPolys(nameOf(x, y), pMul(nx, dy), pMul(dx, ny))
}

export const scIsZero = (x: Sc) => isRat(x) && isZero(x)
export const scIsOne = (x: Sc) => isRat(x) && isOne(x)
// ±1 (nur Zahlen ohne Parameter)
export const scIsUnit = (x: Sc) => isRat(x) && isOne(ratAbs(x))
export const scIsMinusOne = (x: Sc) => isRat(x) && isOne(ratNeg(x))
export function scEq(x: Sc, y: Sc): boolean {
  if (isRat(x) && isRat(y)) return ratEq(x, y)
  if (isPar(x) && isPar(y)) return x.name === y.name && ratEq(x.n0, y.n0) && ratEq(x.n1, y.n1) && ratEq(x.d0, y.d0) && ratEq(x.d1, y.d1)
  return false
}

// Vorzeichen von c0 + c1·p für alle p > 0; null, wenn es wechselt (Nullstelle bei einem p > 0)
function linSign(c0: Rational, c1: Rational): -1 | 1 | null {
  if (isZero(c1)) return ratSign(c0) === 0 ? null : (ratSign(c0) as -1 | 1)
  if (isZero(c0)) return ratSign(c1) as -1 | 1
  return ratSign(c0) === ratSign(c1) ? (ratSign(c1) as -1 | 1) : null
}
// Vorzeichen für alle p > 0, null, wenn es vom Parameter abhängt
export function parSign(x: Par): -1 | 1 | null {
  const a = linSign(x.n0, x.n1)
  const b = linSign(x.d0, x.d1)
  return a === null || b === null ? null : ((a * b) as -1 | 1)
}
// Vorzeichen, mit dem gerechnet wird (Richtung, Pole, Grenzen): muss für alle p > 0 gelten
export function scSign(x: Sc): -1 | 0 | 1 {
  if (isRat(x)) return ratSign(x)
  const s = parSign(x)
  if (s === null) throw new ParamError('Vorzeichen hängt vom Parameter ab')
  return s
}
// Vorzeichen nur für die Schreibweise (welches Glied vorn, Minus vor den Bruch): nie ein Fehler
export function scLead(x: Sc): -1 | 0 | 1 {
  if (isRat(x)) return ratSign(x)
  return parSign(x) ?? (ratSign(isZero(x.n1) ? x.n0 : x.n1) as -1 | 1)
}
export const scAbs = (x: Sc): Sc => (scSign(x) < 0 ? scNeg(x) : x)

// Wert für einen Parameter (Kommazahl; ohne Parameter genau wie bisher Zähler durch Nenner)
const rn = (r: Rational) => Number(r.n) / Number(r.d)
export function scValue(x: Sc, p: number = PARAM_REF): number {
  if (isRat(x)) return rn(x)
  const den = rn(x.d0) + rn(x.d1) * p
  return den === 0 ? NaN : (rn(x.n0) + rn(x.n1) * p) / den
}
// genauer Wert für einen Parameter (Bruch); null, wenn der Nenner dort 0 wird
export function scAt(x: Sc, p: Rational): Rational | null {
  if (isRat(x)) return x
  const den = ratAdd(x.d0, ratMul(x.d1, p))
  return isZero(den) ? null : ratDiv(ratAdd(x.n0, ratMul(x.n1, p)), den)
}

// ---------------------------------------------------------------- Schreibweise

const gcdBig = (a: bigint, b: bigint): bigint => {
  let [x, y] = [a < 0n ? -a : a, b < 0n ? -b : b]
  while (y) [x, y] = [y, x % y]
  return x
}

// Zähler und Nenner mit ganzen Zahlen ohne gemeinsamen Teiler: [n0, n1, d0, d1]
export function parIntegers(x: Par): [bigint, bigint, bigint, bigint] {
  const vals = [x.n0, x.n1, x.d0, x.d1]
  const lcm = vals.reduce((acc, v) => (acc * v.d) / gcdBig(acc, v.d), 1n)
  const ints = vals.map((v) => (v.n * lcm) / v.d)
  const g = ints.reduce((acc, v) => gcdBig(acc, v), 0n) || 1n
  return ints.map((v) => v / g) as [bigint, bigint, bigint, bigint]
}

// c1·p + c0 mit ganzen Zahlen, positives Glied vorn: „a + 2“, „3 - a“, „2k“, „-a - 2“
export function linParExpr(c1: bigint, c0: bigint, p: Expr): Expr {
  const pTerm = c1 === 0n ? null : c1 === 1n ? p : c1 === -1n ? neg(p) : c1 > 0n ? mul(num(c1), p) : neg(mul(num(-c1), p))
  const cTerm = c0 === 0n ? null : c0 > 0n ? num(c0) : neg(num(-c0))
  if (!pTerm) return cTerm ?? num(0)
  if (!cTerm) return pTerm
  return c1 < 0n && c0 > 0n ? add(cTerm, pTerm) : add(pTerm, cTerm)
}

export const paramVar = (name: ParamName): Expr => variable(name)

// Die Zahl als Term: ohne Parameter wie bisher (negative Zahlen als −Zahl), mit Parameter z. B. a, -k, 1 - a, \frac{a}{2},
// -\frac{3}{a}, \frac{a + 2}{a}
export function scExpr(x: Sc): Expr {
  if (isRat(x)) return ratSign(x) < 0 ? neg(num(ratNeg(x))) : num(x)
  const [n0, n1, d0, d1] = parIntegers(x)
  const p = paramVar(x.name)
  if (d1 === 0n && d0 === 1n) return linParExpr(n1, n0, p)
  // alles negativ: Minus vor den Bruch
  const allMinus = n1 <= 0n && n0 <= 0n
  const top = allMinus ? linParExpr(-n1, -n0, p) : linParExpr(n1, n0, p)
  const bottom = d1 === 0n ? num(d0) : linParExpr(d1, d0, p)
  return allMinus ? neg(div(top, bottom)) : div(top, bottom)
}

// Summanden der Zahl als Term (zum Anhängen an eine Summe ohne Klammern: „e^{x} + a - 2“)
export function scTerms(x: Sc): Expr[] {
  const e = scExpr(x)
  return e.kind === 'add' ? [...e.terms] : [e]
}

// Parameter einer Zahl (oder null)
export const paramOf = (x: Sc): ParamName | null => (isPar(x) ? x.name : null)

// Bruch mit Parameter aus ganzen Teilen bauen (für Tests und Bausteine): (n0 + n1·p)/(d0 + d1·p)
export function parOf(name: ParamName, n0: number, n1: number, d0 = 1, d1 = 0): Sc {
  return fromPolys(name, [rat(n0), rat(n1)], [rat(d0), rat(d1)])
}
