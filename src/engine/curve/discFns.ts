import { type Poly, lead, poly, polyAt, polyDeg, polyRoots, polyValue } from '../analysis/signChart.ts'
import { type Expr, E, add, div, ln, mul, num, pow, sqrt, x as X } from '../expr/types.ts'
import type { Rng } from '../random/rng.ts'
import { type Rational, ONE, isInteger, isZero, rat, ratAdd, ratDiv, ratMul, ratNeg, ratSign, ratSub, ratToNumber } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { ratPolyLatex } from './asymptote.ts'
import { type CurvDraft, type DCurv, finishCurv, gaussCurv, lnInvCurv, lnPolyCurv, lnQuotCurv, lnSqrtCurv, logisticCurv, lx2LogCurv, lxLogCurv, polyExpCurv, sqrtLogCurv } from './discCurv.ts'
import { type DEdges, gaussEdges, lnOverPowerEdges, lnPolyEdges, logisticEdges, polyExpEdges, powerLnEdges, xOverLnEdges } from './discEdges.ts'
import { ratLatex } from './rationalFn.ts'
import { type Art, type EVal, coefLatex, differentiate, evOf, expLatex, factoredLatex, listText, polyExpLatex, polyFromRoots, solveForP } from './tangentFns.ts'

// Funktionen der Kurvendiskussion mit e und ln (M13 Schritt 8a-1, docs/PLAN-M13.md „Kurvendiskussion: so gebaut“): die Formen der
// Altklausuren, z. B. (x + c)·e^{kx}, c·e^{quadratisch}, e^{kx}/(e^{kx} + 1)², (ln x + c)/x, (ln x + c)/√x, x·(ln x − c), x²·(ln x − c),
// √x·(ln x − c), Polynome in ln x und x/ln x. Jede Form rechnet ihre Werte exakt: Stellen x = r·e^q (XPoint) und Höhen als Summe c·e^q
// (EVal aus tangentFns.ts, hier auch mit halben Hochzahlen für √e). Die LaTeX-Schreibweise steht je Form von Hand da; die Tests lesen
// sie mit dem Parser ein und prüfen sie mit Kommazahlen gegen die Funktion (value) und ihre Ableitung (dValue).

// ---------------------------------------------------------------- Zahlen mit √e

// Teil e^n mit n > 0, n ein Vielfaches von 1/2: „e“, „e^{2}“, „\sqrt{e}“, „e\sqrt{e}“
function ePart(n: number): string {
  const whole = Math.floor(n)
  const w = whole === 0 ? '' : whole === 1 ? 'e' : `e^{${whole}}`
  return `${w}${n - whole > 0 ? '\\sqrt{e}' : ''}`
}
// ein Glied c · e^n mit c > 0
function qeBody(c: Rational, n: number): string {
  if (n === 0) return ratLatex(c)
  const p = c.n
  const q = c.d
  if (n > 0) return q === 1n ? `${p === 1n ? '' : p}${ePart(n)}` : `\\frac{${p === 1n ? '' : p}${ePart(n)}}{${q}}`
  return `\\frac{${p}}{${q === 1n ? '' : q}${ePart(-n)}}`
}
// Summe c · e^n als LaTeX (n auch halb)
export function qeLatex(a: EVal): string {
  if (a.length === 0) return '0'
  return a
    .map((t, i) => {
      const negative = ratSign(t.c) < 0
      const body = qeBody(negative ? ratNeg(t.c) : t.c, t.n)
      return i === 0 ? `${negative ? '-' : ''}${body}` : ` ${negative ? '-' : '+'} ${body}`
    })
    .join('')
}
// Hochzahlen umgedreht (typischer Fehler e^{-n} statt e^{n})
export const qeFlip = (a: EVal): EVal => a.map((t) => ({ n: t.n === 0 ? 0 : -t.n, c: t.c })).sort((u, v) => v.n - u.n)

// Stelle x = r · e^q (q ein Vielfaches von 1/2; bei q ≠ 0 ist r = 1)
export type XPoint = { readonly r: Rational; readonly q: number }
export const xr = (v: Rational | number): XPoint => ({ r: typeof v === 'number' ? rat(v) : v, q: 0 })
export const xe = (q: number): XPoint => ({ r: ONE, q })
export const xNum = (p: XPoint): number => ratToNumber(p.r) * Math.exp(p.q)
export const xLatex = (p: XPoint): string => qeLatex(evOf(p.r, p.q))
export const xEq = (a: XPoint, b: XPoint): boolean => a.r.n === b.r.n && a.r.d === b.r.d && (a.q === b.q || isZero(a.r))
// halbe Zahl als Bruch
export const half = (v: number): Rational => rat(Math.round(2 * v), 2)

// ---------------------------------------------------------------- Schreibweise

export const LN = '\\ln x'
// Zahl c vor einem Teil: „\ln x“, „-\ln x“, „2\ln x“, „\frac{1}{2}\ln x“
const times = (c: Rational, body: string): string => `${coefLatex(c)}${body}`
// A · ln x + B (A ≠ 0); mit A < 0 und B > 0 als „B − |A| ln x“
export function lnLin(A: Rational, B: Rational, u = LN): string {
  if (isZero(A)) return ratLatex(B)
  if (isZero(B)) return times(A, u)
  if (ratSign(A) < 0 && ratSign(B) > 0) return `${ratLatex(B)} - ${times(ratNeg(A), u)}`
  return `${times(A, u)} ${ratSign(B) < 0 ? '-' : '+'} ${ratLatex(ratSign(B) < 0 ? ratNeg(B) : B)}`
}
// Bruch mit A · ln x + B im Zähler; ein Minus vor beiden Gliedern kommt vor den Bruch
export function lnFrac(A: Rational, B: Rational, den: string, u = LN): string {
  if (ratSign(A) <= 0 && ratSign(B) <= 0 && !(isZero(A) && isZero(B))) return `-\\frac{${lnLin(ratNeg(A), ratNeg(B), u)}}{${den}}`
  return `\\frac{${lnLin(A, B, u)}}{${den}}`
}
// Klammer um Teile mit Rechenzeichen oder Minus vorn
export const par = (s: string): string => (s.startsWith('-') || / [+-] /.test(s) || s.includes(' ') ? `\\left(${s}\\right)` : s)
// ln x − c als Klammer (c = 0: nur ln x)
const lnMinus = (c: Rational) => (isZero(c) ? LN : lnLin(ONE, ratNeg(c)))
// e^{p(x)}
const expPoly = (p: Poly) => `e^{${ratPolyLatex(p)}}`
// c · Faktor ohne Klammer davor: „2x“, „-x“, „\frac{1}{2}x^{2}“
const front = (c: Rational, body: string) => times(c, body)

function pexpr(p: Poly): Expr {
  const terms: Expr[] = []
  p.forEach((c, k) => {
    if (isZero(c)) return
    terms.push(k === 0 ? num(c) : mul(num(c), k === 1 ? X : pow(X, num(k))))
  })
  return terms.length === 0 ? num(0) : terms.length === 1 ? terms[0] : add(...terms)
}
const lnLinExpr = (A: Rational, B: Rational) => (isZero(B) ? mul(num(A), ln(X)) : add(mul(num(A), ln(X)), num(B)))

// ---------------------------------------------------------------- Funktionen

export type DiscFamily = 'efunktion' | 'lnfunktion'
export const DISC_FAMILIES: readonly DiscFamily[] = ['efunktion', 'lnfunktion']
// ℝ, (0, ∞) oder (0, 1) ∪ (1, ∞)
export type Domain = 'R' | 'pos' | 'pos1'
export type DZero = { readonly x: XPoint; readonly order: number }
export type DCrit = { readonly x: XPoint; readonly order: number; readonly art: Art; readonly y: EVal }
// falsche Antwort aus einem typischen Fehler (curveErrorRules.ts)
export type Opt<T> = { readonly value: T; readonly rule: string }

export type DFn = {
  readonly family: DiscFamily
  // Form mit Schreibweise (für die Abwechslung)
  readonly shape: string
  readonly latex: string
  readonly expr: Expr
  readonly value: (x: number) => number
  readonly domain: Domain
  readonly domHow: string
  // falsche Definitionsbereiche (LaTeX nach „D_f =“)
  readonly domWrongs: readonly Opt<string>[]
  // Nullstellen (null: nicht schön, dann fragt die Aufgabe nicht danach), Rechenweg, falsche Antworten
  readonly zeros: readonly DZero[] | null
  readonly zeroHow: string
  readonly zeroWrongs: readonly Opt<readonly DZero[]>[]
  // f' zusammengefasst, Ansatz mit der Regel (erste Zeile), falsche Ansätze, Rechenweg und Tipp
  readonly dLatex: string
  readonly dValue: (x: number) => number
  readonly ansatz: string
  readonly ansatzWrongs: readonly Opt<string>[]
  readonly dHow: string
  readonly dHint: string
  // Stellen mit f'(x) = 0 (aufsteigend), Rechenweg, falsche Lösungen; Satz zum Vorzeichen von f'
  readonly crit: readonly DCrit[]
  readonly solveHow: string
  readonly solveWrongs: readonly Opt<readonly XPoint[]>[]
  readonly signHow: string
  // Randverhalten mit Begründung (M13 Schritt 8a-2, discEdges.ts)
  readonly edges: DEdges
  // Krümmung und Wendepunkte (M13 Schritt 8b-1, discCurv.ts); null, wenn die Wendestellen sich nicht exakt angeben lassen
  readonly curv: DCurv | null
}

type Raw = Omit<DFn, 'crit' | 'curv'> & { readonly crit: readonly { readonly x: XPoint; readonly order: number; readonly y: EVal }[]; readonly curv: CurvDraft | null }

// Testpunkte links und rechts einer Stelle im Definitionsbereich (Nachbarn: andere Stellen, Lücke bei 1, Rand 0)
function sideOf(raw: Raw, x: number, dir: -1 | 1): number {
  const cuts = [...raw.crit.map((c) => xNum(c.x)), ...(raw.domain === 'pos1' ? [1] : []), ...(raw.domain === 'R' ? [] : [0])]
  const others = cuts.filter((c) => (dir < 0 ? c < x - 1e-12 : c > x + 1e-12))
  if (others.length === 0) return raw.domain === 'R' || dir > 0 ? x + dir : x / 2
  const near = dir < 0 ? Math.max(...others) : Math.min(...others)
  return (x + near) / 2
}

// Art jeder Stelle über das Vorzeichen von f' links und rechts; prüft dabei die exakten Werte mit Kommazahlen
function finish(raw: Raw): DFn | null {
  const crit: DCrit[] = []
  for (const c of raw.crit) {
    const x = xNum(c.x)
    const y = c.y.reduce((s, t) => s + ratToNumber(t.c) * Math.exp(t.n), 0)
    if (Math.abs(raw.dValue(x)) > 1e-9 * Math.max(1, Math.abs(raw.value(x)))) return null
    if (Math.abs(raw.value(x) - y) > 1e-9 * Math.max(1, Math.abs(y))) return null
    const [l, r] = [Math.sign(raw.dValue(sideOf(raw, x, -1))), Math.sign(raw.dValue(sideOf(raw, x, 1)))]
    crit.push({ ...c, art: l === r ? 'sattel' : l > 0 ? 'hoch' : 'tief' })
  }
  for (const z of raw.zeros ?? []) if (Math.abs(raw.value(xNum(z.x))) > 1e-9) return null
  crit.sort((a, b) => xNum(a.x) - xNum(b.x))
  return { ...raw, crit, curv: finishCurv(raw.curv, raw.value, raw.domain) }
}

// Stellen als Text: „$x = -1$ und $x = e^{2}$“; leer: „keine Stelle“
export const pointsText = (xs: readonly XPoint[]): string =>
  xs.length === 0 ? 'keine Stelle' : listText([...xs].sort((a, b) => xNum(a) - xNum(b)).map((p) => `$x = ${xLatex(p)}$`))

const EXP_DOM_WRONGS = (zeros: readonly DZero[]): Opt<string>[] => [
  { value: '\\left(0, \\infty\\right)', rule: 'unt-disk-dom-exp-like-ln' },
  { value: '\\mathbb{R} \\setminus \\left\\{0\\right\\}', rule: 'unt-disk-dom-exp-zero' },
  ...zeros.filter((z) => !isZero(z.x.r)).slice(0, 1).map((z) => ({ value: `\\mathbb{R} \\setminus \\left\\{${xLatex(z.x)}\\right\\}`, rule: 'unt-disk-dom-zero' })),
]
const LN_DOM = { zero: '\\mathbb{R} \\setminus \\left\\{0\\right\\}', closed: '\\left[0, \\infty\\right)', positive: '\\left(1, \\infty\\right)' }
const lnDomWrongs = (zero: boolean, closed: boolean): Opt<string>[] => [
  ...(zero ? [{ value: LN_DOM.zero, rule: 'unt-disk-dom-ln-zero' }] : []),
  ...(closed ? [{ value: LN_DOM.closed, rule: 'unt-disk-dom-ln-closed' }] : []),
  { value: LN_DOM.positive, rule: 'unt-disk-dom-ln-positive' },
]
const LN_DOM_HOW = (extra: string) => `$\\ln x$ gibt es nur für $x > 0$.${extra} Also $D_f = \\left(0, \\infty\\right)$.`

export const PRODUCT_HINT = 'Produktregel: $(u \\cdot v)\' = u\' \\cdot v + u \\cdot v\'$, zwei Summanden.'
export const QUOT_HINT = 'Quotientenregel: $\\left(\\frac{u}{v}\\right)\' = \\frac{u\' \\cdot v - u \\cdot v\'}{v^{2}}$, im Zähler zuerst die Ableitung des Zählers.'
export const productHow = (u: string, du: string, v: string, dv: string) => `Produktregel $(u \\cdot v)' = u' \\cdot v + u \\cdot v'$ mit $u = ${u}$, $u' = ${du}$, $v = ${v}$, $v' = ${dv}$.`
export const quotHow = (u: string, du: string, v: string, dv: string) => `Quotientenregel $\\left(\\frac{u}{v}\\right)' = \\frac{u' \\cdot v - u \\cdot v'}{v^{2}}$ mit $u = ${u}$, $u' = ${du}$, $v = ${v}$, $v' = ${dv}$.`

// Nullstellen an den Stellen xs, alle mit derselben Ordnung
const zerosOf = (xs: readonly XPoint[], order = 1): DZero[] => xs.map((x) => ({ x, order }))

// ---------------------------------------------------------------- mit e-Funktion

// Faktor e^{kx} hinter einem Polynom-Teil: „x\,e^{x}“, „(x + 1)e^{x}“
const withExp = (head: string, k: number) => `${head}${/[)}]$/.test(head) ? '' : '\\,'}${expLatex(k)}`
// Polynom mal e^{kx}, zerlegt wie „-(x + 1)e^{-x}“ bzw. ausmultipliziert bei Nullstellen, die keine ganzen Zahlen sind
export function polyExpFactored(Q: Poly, k: number): string {
  const rs = polyRoots(Q)
  const ints = rs && rs.roots.every(isInteger) && (polyDeg(Q) === 1 || rs.roots.length === 2 || rs.double)
  // lauter negative Zahlen: Minus vor die Klammer, „-\left(2x + 1\right)e^{-x}“
  if (!ints) return Q.every((c) => ratSign(c) <= 0) ? `-${polyExpLatex(Q.map((c) => ratNeg(c)), k)}` : polyExpLatex(Q, k)
  const roots = rs.double ? [Number(rs.roots[0].n), Number(rs.roots[0].n)] : rs.roots.map((r) => Number(r.n))
  return withExp(factoredLatex(lead(Q), roots), k)
}
const kxLatex = (k: number) => `${k === 1 ? '' : k === -1 ? '-' : k}x`
const dExpLatex = (k: number) => `${coefLatex(rat(k))}${expLatex(k)}`

// gemeinsame Ansätze für P(x) · e^{kx} (Produktregel) mit den falschen aus typischen Fehlern
export function polyExpAnsatz(P: Poly, k: number, uLatex?: string) {
  const dP = differentiate(P)
  const u = uLatex ?? ratPolyLatex(P)
  const du = ratPolyLatex(dP)
  const v = expLatex(k)
  const dv = dExpLatex(k)
  const correct = `${par(du)} \\cdot ${v} + ${par(u)} \\cdot ${par(dv)}`
  const wrongs: Opt<string>[] = [
    { value: `${par(du)} \\cdot ${v}`, rule: 'unt-tan-d-product-half' },
    { value: `${par(u)} \\cdot ${par(dv)}`, rule: 'unt-tan-d-product-half' },
    { value: `${par(du)} \\cdot ${par(dv)}`, rule: 'unt-tan-d-product-times' },
    { value: `${par(du)} \\cdot ${v} + ${par(u)} \\cdot \\left(${kxLatex(k)}\\right)e^{${kxLatex(k)} - 1}`, rule: 'unt-tan-d-exp-power' },
    ...(k !== 1 ? [{ value: `${par(du)} \\cdot ${v} + ${par(u)} \\cdot ${v}`, rule: 'unt-tan-d-chain' }] : []),
  ]
  return { correct, wrongs, how: productHow(u, du, v, dv) }
}

// gemeinsame Falsch-Antworten für Nullstellen eines Polynoms mal e^{kx}
function polyExpZeroWrongs(zeros: readonly DZero[]): Opt<readonly DZero[]>[] {
  const out: Opt<readonly DZero[]>[] = [{ value: [], rule: 'unt-disk-no-zero' }]
  if (zeros.length === 0) return []
  if (!zeros.some((z) => isZero(z.x.r))) out.push({ value: [...zeros, { x: xr(0), order: 1 }], rule: 'unt-tan-exp-zero' })
  if (zeros.some((z) => !isZero(z.x.r))) out.push({ value: zeros.map((z) => ({ x: xr(ratNeg(z.x.r)), order: z.order })), rule: 'unt-root-sign' })
  if (zeros.some((z) => z.order >= 2)) out.push({ value: zeros.map((z) => ({ x: z.x, order: 1 })), rule: 'unt-order-exponent' })
  return out
}

// Stellen mit f'(x) = 0 für Q(x) · e^{kx}: falsche Lösungen
export function polyExpSolveWrongs(xs: readonly XPoint[], zeros: readonly DZero[] | null): Opt<readonly XPoint[]>[] {
  const out: Opt<readonly XPoint[]>[] = []
  if (xs.length > 0 && !xs.some((p) => isZero(p.r))) out.push({ value: [...xs, xr(0)], rule: 'unt-tan-exp-zero' })
  if (xs.some((p) => !isZero(p.r))) out.push({ value: xs.map((p) => xr(ratNeg(p.r))), rule: 'unt-root-sign' })
  if (zeros && zeros.length > 0) out.push({ value: zeros.map((z) => z.x), rule: 'unt-disk-f-instead' })
  return out
}

// Exakter Wert P(x) · e^{kx} an einer rationalen Stelle (Hochzahl ein Vielfaches von 1/2)
export function polyExpAt(P: Poly, k: number, x: Rational, extra = 0): EVal | null {
  const n = ratToNumber(ratMul(rat(k), x)) + extra
  if (!Number.isInteger(2 * n) || Math.abs(n) > 4) return null
  return evOf(polyAt(P, x), n)
}

// (a·x + b) · e^{kx}
function eLin(rng: Rng, level: Level): DFn | null {
  const k = level >= 3 ? rng.pick([1, -1, 2, -2]) : rng.pick([1, -1, 1, -1, 2, -2])
  const a = level === 1 ? rng.pick([1, 1, -1, 2]) : level === 2 ? rng.pick([1, -1, 2, -2, 3]) : rng.pick([1, -1, 2, -2, 3])
  const b = rng.int(-5, 5)
  const P = poly(b, a)
  const xN = rat(-b, a)
  // f' = (a·k·x + a + b·k) · e^{kx}
  const Q = poly(a + b * k, a * k)
  const xc = ratDiv(rat(-(a + b * k)), rat(a * k))
  if (xN.d > 2n || xc.d > 2n || Math.abs(ratToNumber(xc)) > 4) return null
  const y = polyExpAt(P, k, xc)
  // bis Stufe 2 nur ganze Hochzahlen (kein Wurzel aus e)
  if (!y || (level <= 2 && y.some((t) => !Number.isInteger(t.n)))) return null
  const zeros = zerosOf([xr(xN)])
  // mit a < 0 und b > 0 auch wie (3 - x)·e^{x}
  const ascending = a < 0 && b > 0
  const PL = ascending ? `${b} - ${a === -1 ? '' : -a}x` : ratPolyLatex(P)
  const fLatex = ascending ? `\\left(${PL}\\right)${expLatex(k)}` : polyExpLatex(P, k)
  const an = polyExpAnsatz(P, k, PL)
  const dLatex = polyExpFactored(Q, k)
  return finish({
    family: 'efunktion',
    shape: `elin${k}${a === 1 ? '' : a === -1 ? 'm' : 'a'}${b === 0 ? '0' : ''}${ascending ? 'r' : ''}`,
    latex: fLatex,
    expr: mul(pexpr(P), pow(E, mul(num(k), X))),
    value: (x) => polyValue(P, x) * Math.exp(k * x),
    domain: 'R',
    domHow: `$${expLatex(k)}$ und $${PL}$ lassen sich für jede Zahl $x$ ausrechnen: $D_f = \\mathbb{R}$.`,
    domWrongs: EXP_DOM_WRONGS(zeros),
    zeros,
    zeroHow: `$${expLatex(k)}$ ist nie $0$ (immer positiv). Also ist $f(x) = 0$ nur, wenn $${PL} = 0$ ist: $x = ${ratLatex(xN)}$, eine einfache Nullstelle.`,
    zeroWrongs: polyExpZeroWrongs(zeros),
    dLatex,
    dValue: (x) => polyValue(Q, x) * Math.exp(k * x),
    ansatz: an.correct,
    ansatzWrongs: an.wrongs,
    dHow: `${an.how} $${expLatex(k)}$ ausklammern und zusammenfassen: $f'(x) = ${dLatex}$.`,
    dHint: `${PRODUCT_HINT} Die Ableitung von $e^{kx}$ ist $k\\,e^{kx}$.`,
    crit: [{ x: xr(xc), order: 1, y }],
    solveHow: `$${expLatex(k)}$ ist nie $0$. Also muss $${ratPolyLatex(Q)} = 0$ sein: $x = ${ratLatex(xc)}$.`,
    solveWrongs: polyExpSolveWrongs([xr(xc)], zeros),
    signHow: `$${expLatex(k)}$ ist immer positiv, das Vorzeichen von $f'$ ist also das von $${ratPolyLatex(Q)}$.`,
    edges: polyExpEdges(P, k, PL),
    curv: polyExpCurv(P, k, Q, level),
  })
}

// Q mit f' = Q · e^{kx} für f = P · e^{kx}: Q = P' + k·P
const qOf = (P: Poly, k: number): Poly => poly(...[0, 1, 2].map((j) => ratAdd(differentiate(P)[j] ?? rat(0), ratMul(rat(k), P[j] ?? rat(0)))))

// (x² + b·x + c) · e^{±x} mit zwei Stellen, ab Stufe 5 auch mit Sattelpunkt ((x − s)² + 1) · e^{±x}
function eQuad(rng: Rng, level: Level): DFn | null {
  const k = rng.pick([1, -1])
  const a = level === 1 ? 1 : rng.pick([1, -1])
  const saddle = level >= 5 && rng.chance(0.3)
  let P: Poly
  let zeros: DZero[] | null
  let shift = 0
  let variant: 's' | 'd' | 'q'
  if (saddle) {
    shift = rng.int(-2, 2)
    P = poly(a * (shift * shift + 1), -2 * a * shift, a)
    zeros = []
    variant = 's'
  } else if (rng.chance(0.5)) {
    // doppelte Nullstelle: Mit k = ±1 haben f und f' nur dann beide ganze Nullstellen (Diskriminante von f' = die von f plus 4)
    const r = rng.int(-3, 3)
    P = polyFromRoots(rat(a), [r, r])
    zeros = zerosOf([xr(r)], 2)
    variant = 'd'
  } else {
    // aus f' gebaut (zwei ganze Stellen); die Nullstellen von f sind dann keine schönen Zahlen oder fehlen ganz
    const [u, v] = [rng.int(-3, 3), rng.int(-3, 3)]
    if (u === v) return null
    P = solveForP(polyFromRoots(rat(a * k), [u, v]), k)
    if (P.some((c) => !isInteger(c) || Math.abs(ratToNumber(c)) > 20)) return null
    const pr = polyRoots(P)
    zeros = pr && pr.roots.length === 0 ? [] : null
    variant = 'q'
  }
  const Q = qOf(P, k)
  const rs = polyRoots(Q)
  if (!rs || rs.roots.length === 0 || rs.roots.some((r) => r.d > 2n || Math.abs(ratToNumber(r)) > 5)) return null
  if (saddle !== rs.double) return null
  const crit: { x: XPoint; order: number; y: EVal }[] = []
  for (const r of rs.roots) {
    const y = polyExpAt(P, k, r)
    if (!y) return null
    crit.push({ x: xr(r), order: rs.double ? 2 : 1, y })
  }
  const PL = ratPolyLatex(P)
  const an = polyExpAnsatz(P, k)
  const dLatex = polyExpFactored(Q, k)
  const critText = pointsText(crit.map((c) => c.x))
  return finish({
    family: 'efunktion',
    shape: `equad${k}${a}${variant}`,
    latex: polyExpLatex(P, k),
    expr: mul(pexpr(P), pow(E, mul(num(k), X))),
    value: (x) => polyValue(P, x) * Math.exp(k * x),
    domain: 'R',
    domHow: `$${expLatex(k)}$ und das Polynom lassen sich für jede Zahl $x$ ausrechnen: $D_f = \\mathbb{R}$.`,
    domWrongs: EXP_DOM_WRONGS(zeros ?? []),
    zeros,
    zeroHow:
      zeros === null
        ? ''
        : variant === 'q'
        ? `$${expLatex(k)}$ ist nie $0$, und $${PL} = 0$ hat keine Lösung (die Diskriminante ist negativ): keine Nullstellen.`
        : zeros.length === 0
        ? `$${expLatex(k)}$ ist nie $0$, und $${PL} = ${a < 0 ? '-' : ''}\\left(${shift === 0 ? 'x^{2}' : `${par(ratPolyLatex(poly(-shift, 1)))}^{2}`} + 1\\right)$ auch nicht: keine Nullstellen.`
        : `$${expLatex(k)}$ ist nie $0$. Also ist $f(x) = 0$ nur, wenn $${PL} = ${factoredLatex(rat(a), zeros.flatMap((z) => Array(z.order).fill(Number(z.x.r.n))))} = 0$ ist.`,
    zeroWrongs: polyExpZeroWrongs(zeros ?? []),
    dLatex,
    dValue: (x) => polyValue(Q, x) * Math.exp(k * x),
    ansatz: an.correct,
    ansatzWrongs: an.wrongs,
    dHow: `${an.how} $${expLatex(k)}$ ausklammern und zusammenfassen: $f'(x) = ${dLatex}$.`,
    dHint: `${PRODUCT_HINT} Die Ableitung von $e^{kx}$ ist $k\\,e^{kx}$.`,
    crit,
    solveHow: `$${expLatex(k)}$ ist nie $0$. Also muss $${ratPolyLatex(Q)} = 0$ sein: ${critText}${rs.double ? ' (doppelte Nullstelle von $f\'$)' : ''}.`,
    solveWrongs: polyExpSolveWrongs(crit.map((c) => c.x), zeros),
    signHow: `$${expLatex(k)}$ ist immer positiv, das Vorzeichen von $f'$ ist also das von $${ratPolyLatex(Q)}$.`,
    edges: polyExpEdges(P, k, PL),
    curv: polyExpCurv(P, k, Q, level),
  })
}

// c · e^{s·x² + b·x + n}
function eGauss(rng: Rng, level: Level): DFn | null {
  const s = level <= 2 ? -1 : rng.pick([-1, -1, 1])
  const xc = rng.int(-3, 3)
  const n0 = level >= 4 ? rng.pick([0, 0, 1, -1, 2]) : level >= 2 ? rng.pick([0, 0, 1, -1]) : 0
  const c = level === 1 ? rng.pick([1, 2]) : level === 2 ? rng.pick([1, 2, 3, -1]) : rng.pick([1, 1, 2, 3, -1, -2])
  const p = poly(n0, -2 * s * xc, s)
  const top = ratToNumber(polyAt(p, rat(xc)))
  if (Math.abs(top) > 4) return null
  const dp = differentiate(p)
  const C = rat(c)
  const fLatex = `${coefLatex(C)}${expPoly(p)}`
  const dLatex = `${factoredLatex(rat(2 * s * c), [xc])}${xc === 0 ? '\\,' : ''}${expPoly(p)}`
  const head = `${coefLatex(C)}${expPoly(p)}`
  const pRoots = polyRoots(p)
  const expZeros = pRoots && pRoots.roots.length > 0 ? (pRoots.double ? [pRoots.roots[0]] : pRoots.roots) : []
  const zeroWrongs: Opt<readonly DZero[]>[] = []
  if (expZeros.length > 0 && expZeros.every((r) => r.d <= 2n)) zeroWrongs.push({ value: zerosOf(expZeros.map((r) => xr(r))), rule: 'unt-disk-exp-exponent' })
  zeroWrongs.push({ value: zerosOf([xr(0)]), rule: 'unt-tan-exp-zero' })
  const solveWrongs: Opt<readonly XPoint[]>[] = []
  if (xc !== 0) solveWrongs.push({ value: [xr(xc), xr(0)], rule: 'unt-tan-exp-zero' }, { value: [xr(-xc)], rule: 'unt-root-sign' })
  if (expZeros.length > 0 && expZeros.every((r) => r.d <= 2n) && !(expZeros.length === 1 && Number(expZeros[0].n) === xc)) solveWrongs.push({ value: expZeros.map((r) => xr(r)), rule: 'unt-disk-exp-exponent' })
  return finish({
    family: 'efunktion',
    shape: `egauss${s}${c === 1 ? '' : c < 0 ? 'm' : 'c'}${n0 === 0 ? '' : 'n'}${xc === 0 ? '0' : ''}`,
    latex: fLatex,
    expr: mul(num(C), pow(E, pexpr(p))),
    value: (x) => c * Math.exp(polyValue(p, x)),
    domain: 'R',
    domHow: `Die Hochzahl $${ratPolyLatex(p)}$ lässt sich für jede Zahl $x$ ausrechnen, $e$ hoch eine Zahl auch: $D_f = \\mathbb{R}$.`,
    domWrongs: EXP_DOM_WRONGS([]),
    zeros: [],
    zeroHow: `$e$ hoch eine Zahl ist immer positiv, nie $0$, egal welche Zahl in der Hochzahl steht: keine Nullstellen.`,
    zeroWrongs,
    dLatex,
    dValue: (x) => c * polyValue(dp, x) * Math.exp(polyValue(p, x)),
    ansatz: `${head} \\cdot ${par(ratPolyLatex(dp))}`,
    ansatzWrongs: [
      { value: head, rule: 'unt-disk-d-inner' },
      { value: `${coefLatex(C)}${par(ratPolyLatex(p))}e^{${ratPolyLatex(p)} - 1}`, rule: 'unt-tan-d-exp-power' },
      { value: `${head} \\cdot ${par(ratPolyLatex(poly(-2 * s * xc, s)))}`, rule: 'unt-tan-d-power-factor' },
    ],
    dHow: `Kettenregel $\\left(e^{u(x)}\\right)' = u'(x) \\cdot e^{u(x)}$ mit $u(x) = ${ratPolyLatex(p)}$, $u'(x) = ${ratPolyLatex(dp)}$${c === 1 ? '' : `, die Zahl $${c}$ davor bleibt stehen`}. Zusammengefasst: $f'(x) = ${dLatex}$.`,
    dHint: 'Kettenregel: $\\left(e^{u(x)}\\right)\' = u\'(x) \\cdot e^{u(x)}$, die e-Funktion bleibt, mal die Ableitung der Hochzahl.',
    crit: [{ x: xr(xc), order: 1, y: evOf(C, top) }],
    solveHow: `$${expPoly(p)}$ ist nie $0$. Also $${ratPolyLatex(dp)} = 0$: $x = ${xc}$.`,
    solveWrongs,
    signHow: `$${expPoly(p)}$ ist immer positiv, das Vorzeichen von $f'$ ist also das von $${ratPolyLatex(polyScaleC(dp, c))}$.`,
    edges: gaussEdges(c, s, ratPolyLatex(p)),
    curv: gaussCurv(c, s, xc, p, top),
  })
}
const polyScaleC = (p: Poly, c: number): Poly => p.map((v) => ratMul(v, rat(c)))

// c · e^{kx} / (e^{kx} + 1)² (Hochpunkt bzw. Tiefpunkt bei x = 0)
function eLogistic(rng: Rng): DFn | null {
  const k = rng.pick([1, 1, 2, 3])
  const c = rng.pick([1, 1, 2, 4, -1])
  const Ek = expLatex(k)
  const den = `\\left(${Ek} + 1\\right)`
  const cAbs = Math.abs(c)
  const fLatex = `${c < 0 ? '-' : ''}\\frac{${cAbs === 1 ? '' : cAbs}${Ek}}{${den}^{2}}`
  const ck = c * k
  const dLatex = `${ck < 0 ? '-' : ''}\\frac{${Math.abs(ck) === 1 ? '' : Math.abs(ck)}${Ek}\\left(1 - ${Ek}\\right)}{${den}^{3}}`
  const u = `${coefLatex(rat(c))}${Ek}`
  const du = `${coefLatex(rat(ck))}${Ek}`
  const inner = `${coefLatex(rat(k))}${Ek}`
  const first = `${par(du)} \\cdot ${den}^{2}`
  const second = `${par(u)} \\cdot 2${den} \\cdot ${par(inner)}`
  const value = (x: number) => (c * Math.exp(k * x)) / Math.pow(Math.exp(k * x) + 1, 2)
  return finish({
    family: 'efunktion',
    shape: `elogi${k}${c < 0 ? 'm' : c === 1 ? '' : 'c'}`,
    latex: fLatex,
    expr: div(mul(num(c), pow(E, mul(num(k), X))), pow(add(pow(E, mul(num(k), X)), num(1)), num(2))),
    value,
    domain: 'R',
    domHow: `Der Nenner $${den}^{2}$ ist immer größer als $1$, nie $0$: $D_f = \\mathbb{R}$.`,
    domWrongs: EXP_DOM_WRONGS([]),
    zeros: [],
    zeroHow: `Der Zähler $${u}$ ist nie $0$: keine Nullstellen.`,
    zeroWrongs: [{ value: zerosOf([xr(0)]), rule: 'unt-tan-exp-zero' }],
    dLatex,
    dValue: (x) => (ck * Math.exp(k * x) * (1 - Math.exp(k * x))) / Math.pow(Math.exp(k * x) + 1, 3),
    ansatz: `\\frac{${first} - ${second}}{${den}^{4}}`,
    ansatzWrongs: [
      { value: `\\frac{${second} - ${first}}{${den}^{4}}`, rule: 'unt-tan-d-quot-sign' },
      { value: `\\frac{${first} - ${second}}{${den}^{2}}`, rule: 'unt-tan-d-quot-square' },
      { value: `\\frac{${first} - ${par(u)} \\cdot 2${den}}{${den}^{4}}`, rule: 'unt-disk-d-inner' },
    ],
    dHow: `${quotHow(u, du, `${den}^{2}`, `2${den} \\cdot ${inner}`)} Einmal $${den}$ kürzen und $${Ek}$ ausklammern: $f'(x) = ${dLatex}$.`,
    dHint: `${QUOT_HINT} Den Nenner $v = ${den}^{2}$ mit der Kettenregel ableiten.`,
    crit: [{ x: xr(0), order: 1, y: evOf(rat(c, 4)) }],
    solveHow: `$${Ek}$ und der Nenner sind immer positiv. Also $1 - ${Ek} = 0$, $${Ek} = 1$, $${kxLatex(k)} = \\ln 1 = 0$: $x = 0$.`,
    solveWrongs: [
      { value: [xr(rat(1, k))], rule: 'unt-tan-ln-one' },
      { value: [], rule: 'unt-tan-exp-none' },
    ],
    signHow: `$${Ek}$ und der Nenner sind immer positiv, das Vorzeichen von $f'$ ist also das von $${c * k > 0 ? '' : '-'}\\left(1 - ${Ek}\\right)$.`,
    edges: logisticEdges(c, k),
    curv: logisticCurv(c, k),
  })
}

// ---------------------------------------------------------------- mit ln

const lnValue = (f: (x: number, l: number) => number) => (x: number) => (x > 0 ? f(x, Math.log(x)) : Number.NaN)

// Falsche Stellen: ln x = m mit x = m gelöst, Vorzeichen der Hochzahl verdreht; dazu x = 0 aus einem Nenner
export function lnSolveWrongs(ms: readonly number[], denZero: boolean): Opt<readonly XPoint[]>[] {
  const out: Opt<readonly XPoint[]>[] = [{ value: ms.map((m) => xr(half(m))), rule: 'unt-disk-ln-solve' }]
  if (ms.includes(0) && !ms.includes(1)) out.push({ value: ms.map((m) => xe(m === 0 ? 1 : m)), rule: 'unt-tan-ln-one' })
  if (denZero) out.push({ value: [xr(0)], rule: 'unt-tan-den-root' })
  if (ms.some((m) => m !== 0)) out.push({ value: ms.map((m) => xe(-m)), rule: 'unt-disk-ln-sign' })
  return out
}
// Falsche Nullstellen e^{c}: x = c, x = 0 dazu (außerhalb von D_f) bzw. aus dem Nenner, Vorzeichen verdreht
function lnZeroWrongs(cs: readonly number[], extra: 'outside' | 'den' | null, order = 1): Opt<readonly DZero[]>[] {
  const zs = cs.map((c) => ({ x: xe(c), order }))
  const out: Opt<readonly DZero[]>[] = [{ value: cs.map((c) => ({ x: xr(half(c)), order })), rule: 'unt-disk-ln-solve' }]
  if (cs.includes(0) && !cs.includes(1)) out.push({ value: cs.map((c) => ({ x: xe(c === 0 ? 1 : c), order })), rule: 'unt-tan-ln-one' })
  if (extra === 'outside') out.push({ value: [{ x: xr(0), order: 1 }, ...zs], rule: 'unt-disk-zero-outside' })
  if (extra === 'den') out.push({ value: [{ x: xr(0), order: 1 }], rule: 'unt-den-as-zero' })
  if (cs.some((c) => c !== 0)) out.push({ value: cs.map((c) => ({ x: xe(-c), order })), rule: 'unt-disk-ln-sign' })
  if (order >= 2) out.push({ value: zs.map((z) => ({ ...z, order: 1 })), rule: 'unt-order-exponent' })
  return out
}

// (A·ln x + B) / x mit A = a, B = a·j: Nullstelle e^{-j}, Stelle e^{1-j}
function lQuot(rng: Rng, level: Level): DFn | null {
  const a = level === 1 ? rng.pick([1, 1, -1]) : level === 2 ? rng.pick([1, 1, -1, 2]) : rng.pick([1, -1, 2, 3, -2])
  const j = rng.int(-2, 2)
  const [A, B] = [rat(a), rat(a * j)]
  const N = lnLin(A, B)
  const m = 1 - j
  const fLatex = lnFrac(A, B, 'x')
  const [dA, dB] = [rat(-a), rat(a * (1 - j))]
  const dLatex = lnFrac(dA, dB, 'x^{2}')
  const du = `\\frac{${a}}{x}`
  const first = `${a < 0 ? `\\left(-\\frac{${-a}}{x}\\right)` : du} \\cdot x`
  const second = `${par(N)} \\cdot 1`
  return finish({
    family: 'lnfunktion',
    shape: `lquot${a === 1 ? '' : a < 0 ? 'm' : 'a'}${j === 0 ? '0' : ''}`,
    latex: fLatex,
    expr: div(lnLinExpr(A, B), X),
    value: lnValue((x, l) => (a * l + a * j) / x),
    domain: 'pos',
    domHow: LN_DOM_HOW(' Der Nenner $x$ ist dort nie $0$.'),
    domWrongs: lnDomWrongs(true, false),
    zeros: [{ x: xe(-j), order: 1 }],
    zeroHow: `Ein Bruch ist $0$, wenn sein Zähler $0$ ist: $${N} = 0 \\;\\Leftrightarrow\\; \\ln x = ${-j} \\;\\Leftrightarrow\\; x = ${xLatex(xe(-j))}$.`,
    zeroWrongs: lnZeroWrongs([-j], 'den'),
    dLatex,
    dValue: lnValue((x, l) => (a * (1 - j) - a * l) / (x * x)),
    ansatz: `\\frac{${first} - ${second}}{x^{2}}`,
    ansatzWrongs: [
      { value: `\\frac{${second} - ${first}}{x^{2}}`, rule: 'unt-tan-d-quot-sign' },
      { value: `\\frac{${first} - ${second}}{x}`, rule: 'unt-tan-d-quot-square' },
      { value: a < 0 ? `-\\frac{${-a}}{x}` : du, rule: 'unt-tan-d-quot-separate' },
    ],
    dHow: `${quotHow(N, a < 0 ? `-\\frac{${-a}}{x}` : du, 'x', '1')} Im Zähler ist $${a < 0 ? `-\\frac{${-a}}{x}` : du} \\cdot x = ${a}$: $f'(x) = ${dLatex}$.`,
    dHint: `${QUOT_HINT} $(\\ln x)' = \\frac{1}{x}$.`,
    crit: [{ x: xe(m), order: 1, y: evOf(rat(a), -m) }],
    solveHow: `Der Nenner $x^{2}$ ist nie $0$, also muss der Zähler $0$ sein: $${lnLin(dA, dB)} = 0 \\;\\Leftrightarrow\\; \\ln x = ${m} \\;\\Leftrightarrow\\; x = ${xLatex(xe(m))}$.`,
    solveWrongs: lnSolveWrongs([m], true),
    signHow: `$x^{2} > 0$, das Vorzeichen von $f'$ ist also das des Zählers $${lnLin(dA, dB)}$.`,
    edges: lnOverPowerEdges(a, N, 'x'),
    curv: lnQuotCurv(a, j),
  })
}

// a·x·(ln x − c), auch ausmultipliziert a·x·ln x − a·c·x: Nullstelle e^{c}, Stelle e^{c−1}
function lXLog(rng: Rng, level: Level): DFn | null {
  const a = level === 1 ? rng.pick([1, 1, -1]) : rng.pick([1, 1, 2, -1, 3])
  const c = rng.pick([0, 1, 2, -1])
  const expanded = c !== 0 && rng.chance(0.5)
  const C = rat(c)
  const L = lnMinus(C)
  const fLatex = expanded ? `${front(rat(a), `x${LN}`)} ${-a * c < 0 ? '-' : '+'} ${front(rat(Math.abs(a * c)), 'x')}` : c === 0 ? front(rat(a), `x${LN}`) : `${front(rat(a), 'x')}\\left(${L}\\right)`
  const dLatex = lnLin(rat(a), rat(a * (1 - c)))
  const du = par(`${a}`)
  const ansatz = expanded
    ? `${du} \\cdot ${LN} + ${par(front(rat(a), 'x'))} \\cdot \\frac{1}{x} ${-a * c < 0 ? '-' : '+'} ${Math.abs(a * c)}`
    : `${du} \\cdot ${par(L)} + ${par(front(rat(a), 'x'))} \\cdot \\frac{1}{x}`
  const ansatzWrongs: Opt<string>[] = expanded
    ? [
        { value: `${du} \\cdot ${LN} ${-a * c < 0 ? '-' : '+'} ${Math.abs(a * c)}`, rule: 'unt-tan-d-product-half' },
        { value: `${du} \\cdot \\frac{1}{x} ${-a * c < 0 ? '-' : '+'} ${Math.abs(a * c)}`, rule: 'unt-tan-d-product-times' },
        { value: `${du} \\cdot ${LN} + ${par(front(rat(a), 'x'))} \\cdot \\frac{1}{x} ${-a * c < 0 ? '-' : '+'} ${front(rat(Math.abs(a * c)), 'x')}`, rule: 'unt-tan-d-power-exp' },
      ]
    : [
        { value: `${du} \\cdot ${par(L)}`, rule: 'unt-tan-d-product-half' },
        { value: `${par(front(rat(a), 'x'))} \\cdot \\frac{1}{x}`, rule: 'unt-tan-d-product-half' },
        { value: `${du} \\cdot \\frac{1}{x}`, rule: 'unt-tan-d-product-times' },
      ]
  const m = c - 1
  return finish({
    family: 'lnfunktion',
    shape: `lxlog${a === 1 ? '' : a < 0 ? 'm' : 'a'}${c === 0 ? '0' : ''}${expanded ? 'x' : ''}`,
    latex: fLatex,
    expr: mul(num(a), X, c === 0 ? ln(X) : add(ln(X), num(-c))),
    value: lnValue((x, l) => a * x * (l - c)),
    domain: 'pos',
    domHow: LN_DOM_HOW(''),
    domWrongs: lnDomWrongs(true, true),
    zeros: [{ x: xe(c), order: 1 }],
    zeroHow: `${expanded ? `Ausklammern: $f(x) = ${front(rat(a), 'x')}\\left(${L}\\right)$. ` : ''}Der Faktor $x$ wäre bei $x = 0$ gleich $0$, aber $0$ gehört nicht zu $D_f$. Also $${L} = 0$: $x = ${xLatex(xe(c))}$.`,
    zeroWrongs: lnZeroWrongs([c], 'outside'),
    dLatex,
    dValue: lnValue((_x, l) => a * (l - c + 1)),
    ansatz,
    ansatzWrongs,
    dHow: `${productHow(front(rat(a), 'x'), du, expanded ? LN : L, '\\frac{1}{x}')}${expanded ? ` Die Ableitung von $${front(rat(-a * c), 'x')}$ ist $${-a * c}$.` : ''} Mit $x \\cdot \\frac{1}{x} = 1$: $f'(x) = ${dLatex}$.`,
    dHint: `${PRODUCT_HINT} $(\\ln x)' = \\frac{1}{x}$.`,
    crit: [{ x: xe(m), order: 1, y: evOf(rat(-a), m) }],
    solveHow: `$${dLatex} = 0 \\;\\Leftrightarrow\\; \\ln x = ${m} \\;\\Leftrightarrow\\; x = ${xLatex(xe(m))}$.`,
    solveWrongs: lnSolveWrongs([m], false),
    signHow: `$f'(x) = ${dLatex}$ wechselt das Vorzeichen, wo $\\ln x = ${m}$ ist; $\\ln x$ wächst.`,
    edges: powerLnEdges(a, 'x', front(rat(a), 'x'), L, C, expanded),
    curv: lxLogCurv(a, c),
  })
}

// a·x²·(ln x − c) mit c ganz oder halb: Nullstelle e^{c}, Stelle e^{c − 1/2}
function lX2Log(rng: Rng): DFn | null {
  const a = rng.pick([1, 1, 2, -1])
  const c = rng.pick([0, 1, 0.5, -0.5, 1.5])
  const C = half(c)
  const L = lnMinus(C)
  const fLatex = c === 0 ? front(rat(a), `x^{2}${LN}`) : `${front(rat(a), 'x^{2}')}\\left(${L}\\right)`
  // f' = a·x·(2 ln x − 2c + 1)
  const inner = lnLin(rat(2), ratSub(ONE, ratMul(rat(2), C)))
  const dLatex = c === 0.5 ? front(rat(2 * a), `x${LN}`) : `${front(rat(a), 'x')}\\left(${inner}\\right)`
  const du = front(rat(2 * a), 'x')
  const uL = front(rat(a), 'x^{2}')
  const m = c - 0.5
  return finish({
    family: 'lnfunktion',
    shape: `lx2log${a === 1 ? '' : a < 0 ? 'm' : 'a'}${Number.isInteger(c) ? 'g' : 'h'}`,
    latex: fLatex,
    expr: mul(num(a), pow(X, num(2)), c === 0 ? ln(X) : add(ln(X), num(ratNeg(C)))),
    value: lnValue((x, l) => a * x * x * (l - c)),
    domain: 'pos',
    domHow: LN_DOM_HOW(''),
    domWrongs: lnDomWrongs(true, true),
    zeros: [{ x: xe(c), order: 1 }],
    zeroHow: `Der Faktor $x^{2}$ wäre bei $x = 0$ gleich $0$, aber $0$ gehört nicht zu $D_f$. Also $${L} = 0$: $x = ${xLatex(xe(c))}$.`,
    zeroWrongs: lnZeroWrongs([c], 'outside'),
    dLatex,
    dValue: lnValue((x, l) => a * x * (2 * l - 2 * c + 1)),
    ansatz: `${du} \\cdot ${par(L)} + ${par(uL)} \\cdot \\frac{1}{x}`,
    ansatzWrongs: [
      { value: `${du} \\cdot ${par(L)}`, rule: 'unt-tan-d-product-half' },
      { value: `${du} \\cdot \\frac{1}{x}`, rule: 'unt-tan-d-product-times' },
      { value: `${front(rat(a), 'x')} \\cdot ${par(L)} + ${par(uL)} \\cdot \\frac{1}{x}`, rule: 'unt-tan-d-power-factor' },
    ],
    dHow: `${productHow(uL, du, L, '\\frac{1}{x}')} Mit $x^{2} \\cdot \\frac{1}{x} = x$ und $x$ ausgeklammert: $f'(x) = ${dLatex}$.`,
    dHint: `${PRODUCT_HINT} $(\\ln x)' = \\frac{1}{x}$, $(x^{2})' = 2x$.`,
    crit: [{ x: xe(m), order: 1, y: evOf(rat(-a, 2), 2 * m) }],
    solveHow: `Der Faktor $x$ ist in $D_f$ nie $0$. Also $${inner} = 0 \\;\\Leftrightarrow\\; \\ln x = ${ratLatex(half(m))} \\;\\Leftrightarrow\\; x = ${xLatex(xe(m))}$.`,
    solveWrongs: [{ value: [xr(0), xe(m)], rule: 'unt-disk-zero-outside' }, ...lnSolveWrongs([m], false)],
    signHow: `$${front(rat(a), 'x')}$ hat in $D_f$ ein festes Vorzeichen; das Vorzeichen von $f'$ wechselt mit $${inner}$.`,
    edges: powerLnEdges(a, 'x^{2}', front(rat(a), 'x^{2}'), L, C),
    curv: lx2LogCurv(a, c, dLatex),
  })
}

// (A·ln x + B) / √x mit A = a, B = a·j: Nullstelle e^{−j}, Stelle e^{2−j}
function lSqrt(rng: Rng): DFn | null {
  const a = rng.pick([1, 1, 2, -1, 3])
  const j = rng.int(-2, 2)
  const [A, B] = [rat(a), rat(a * j)]
  const N = lnLin(A, B)
  const m = 2 - j
  const [dA, dB] = [rat(-a), rat(a * (2 - j))]
  const dLatex = lnFrac(dA, dB, '2x\\sqrt{x}')
  const du = a < 0 ? `\\left(-\\frac{${-a}}{x}\\right)` : `\\frac{${a}}{x}`
  const first = `${du} \\cdot \\sqrt{x}`
  const second = `${par(N)} \\cdot \\frac{1}{2\\sqrt{x}}`
  return finish({
    family: 'lnfunktion',
    shape: `lsqrt${a === 1 ? '' : a < 0 ? 'm' : 'a'}${j === 0 ? '0' : ''}`,
    latex: lnFrac(A, B, '\\sqrt{x}'),
    expr: div(lnLinExpr(A, B), sqrt(X)),
    value: lnValue((x, l) => (a * l + a * j) / Math.sqrt(x)),
    domain: 'pos',
    domHow: LN_DOM_HOW(' $\\sqrt{x}$ gibt es für $x \\ge 0$, im Nenner darf es aber nicht $0$ sein.'),
    domWrongs: lnDomWrongs(true, true),
    zeros: [{ x: xe(-j), order: 1 }],
    zeroHow: `Ein Bruch ist $0$, wenn sein Zähler $0$ ist: $${N} = 0 \\;\\Leftrightarrow\\; \\ln x = ${-j} \\;\\Leftrightarrow\\; x = ${xLatex(xe(-j))}$.`,
    zeroWrongs: lnZeroWrongs([-j], 'den'),
    dLatex,
    dValue: lnValue((x, l) => (a * (2 - j) - a * l) / (2 * x * Math.sqrt(x))),
    ansatz: `\\frac{${first} - ${second}}{x}`,
    ansatzWrongs: [
      { value: `\\frac{${second} - ${first}}{x}`, rule: 'unt-tan-d-quot-sign' },
      { value: `\\frac{${first} - ${par(N)} \\cdot \\frac{1}{\\sqrt{x}}}{x}`, rule: 'unt-disk-d-sqrt' },
      { value: `\\frac{${first} - ${second}}{\\sqrt{x}}`, rule: 'unt-tan-d-quot-square' },
    ],
    dHow: `${quotHow(N, du, '\\sqrt{x}', '\\frac{1}{2\\sqrt{x}}')} Dabei ist $v^{2} = x$. Den Zähler auf den Nenner $2\\sqrt{x}$ bringen ($\\frac{${a}}{x}\\sqrt{x} = \\frac{${2 * a}}{2\\sqrt{x}}$) und zusammenfassen: $f'(x) = ${dLatex}$.`,
    dHint: `${QUOT_HINT} $(\\sqrt{x})' = \\frac{1}{2\\sqrt{x}}$.`,
    crit: [{ x: xe(m), order: 1, y: evOf(rat(2 * a), -m / 2) }],
    solveHow: `Der Nenner ist in $D_f$ positiv. Also $${lnLin(dA, dB)} = 0 \\;\\Leftrightarrow\\; \\ln x = ${m} \\;\\Leftrightarrow\\; x = ${xLatex(xe(m))}$.`,
    solveWrongs: lnSolveWrongs([m], true),
    signHow: `$2x\\sqrt{x} > 0$, das Vorzeichen von $f'$ ist also das des Zählers $${lnLin(dA, dB)}$.`,
    edges: lnOverPowerEdges(a, N, '\\sqrt{x}'),
    curv: lnSqrtCurv(a, j),
  })
}

// a·√x·(ln x − c): Nullstelle e^{c}, Stelle e^{c−2}
function lSqrtLog(rng: Rng): DFn | null {
  const a = rng.pick([1, 1, 2, -1])
  const c = rng.pick([0, 1, 2, -1, 3])
  const C = rat(c)
  const L = lnMinus(C)
  const fLatex = c === 0 ? front(rat(a), `\\sqrt{x}${LN}`) : `${front(rat(a), '\\sqrt{x}')}\\left(${L}\\right)`
  const [dA, dB] = [rat(a), rat(a * (2 - c))]
  const dLatex = lnFrac(dA, dB, '2\\sqrt{x}')
  // u = a√x, u' = a/(2√x)
  const duRat = rat(a, 2)
  const sq = (r: Rational) => `${ratSign(r) < 0 ? '-' : ''}\\frac{${ratSign(r) < 0 ? -r.n : r.n}}{${r.d === 1n ? '' : r.d}\\sqrt{x}}`
  const du = sq(duRat)
  const uL = front(rat(a), '\\sqrt{x}')
  const m = c - 2
  return finish({
    family: 'lnfunktion',
    shape: `lsqrtlog${a === 1 ? '' : a < 0 ? 'm' : 'a'}${c === 0 ? '0' : ''}`,
    latex: fLatex,
    expr: mul(num(a), sqrt(X), c === 0 ? ln(X) : add(ln(X), num(-c))),
    value: lnValue((x, l) => a * Math.sqrt(x) * (l - c)),
    domain: 'pos',
    domHow: LN_DOM_HOW(' $\\sqrt{x}$ ginge auch bei $x = 0$, $\\ln x$ aber nicht.'),
    domWrongs: lnDomWrongs(false, true),
    zeros: [{ x: xe(c), order: 1 }],
    zeroHow: `Der Faktor $\\sqrt{x}$ wäre bei $x = 0$ gleich $0$, aber $0$ gehört nicht zu $D_f$. Also $${L} = 0$: $x = ${xLatex(xe(c))}$.`,
    zeroWrongs: lnZeroWrongs([c], 'outside'),
    dLatex,
    dValue: lnValue((x, l) => (a * (l - c + 2)) / (2 * Math.sqrt(x))),
    ansatz: `${par(du)} \\cdot ${par(L)} + ${par(uL)} \\cdot \\frac{1}{x}`,
    ansatzWrongs: [
      { value: `${par(sq(rat(a)))} \\cdot ${par(L)} + ${par(uL)} \\cdot \\frac{1}{x}`, rule: 'unt-disk-d-sqrt' },
      { value: `${par(du)} \\cdot ${par(L)}`, rule: 'unt-tan-d-product-half' },
      { value: `${par(du)} \\cdot \\frac{1}{x}`, rule: 'unt-tan-d-product-times' },
    ],
    dHow: `${productHow(uL, du, L, '\\frac{1}{x}')} Mit $\\sqrt{x} \\cdot \\frac{1}{x} = \\frac{1}{\\sqrt{x}} = \\frac{2}{2\\sqrt{x}}$ auf einen Bruch: $f'(x) = ${dLatex}$.`,
    dHint: `${PRODUCT_HINT} $(\\sqrt{x})' = \\frac{1}{2\\sqrt{x}}$.`,
    crit: [{ x: xe(m), order: 1, y: evOf(rat(-2 * a), m / 2) }],
    solveHow: `Der Nenner ist in $D_f$ positiv. Also $${lnLin(dA, dB)} = 0 \\;\\Leftrightarrow\\; \\ln x = ${m} \\;\\Leftrightarrow\\; x = ${xLatex(xe(m))}$.`,
    solveWrongs: lnSolveWrongs([m], true),
    signHow: `$2\\sqrt{x} > 0$, das Vorzeichen von $f'$ ist also das des Zählers $${lnLin(dA, dB)}$.`,
    edges: powerLnEdges(a, '\\sqrt{x}', front(rat(a), '\\sqrt{x}'), L, C),
    curv: sqrtLogCurv(a, c),
  })
}

// a·(ln x − r₁)(ln x − r₂), ausmultipliziert oder (bei r₁ = 0) als ln x · (ln x − r₂): Nullstellen e^{r₁}, e^{r₂}
function lPoly(rng: Rng, level: Level): DFn | null {
  const a = level <= 2 ? 1 : rng.pick([1, 1, -1, 2])
  const r1 = rng.int(-2, 2)
  const r2 = level >= 4 && rng.chance(0.2) ? r1 : rng.int(-2, 3)
  if (r2 < r1) return null
  const double = r1 === r2
  const [A, B, Cc] = [a, -a * (r1 + r2), a * r1 * r2]
  const U = '(\\ln x)^{2}'
  const factored = r1 === 0 && r2 !== 0 && rng.chance(0.5)
  const L2 = lnMinus(rat(r2))
  let fLatex: string
  if (factored) fLatex = `${front(rat(a), LN)}\\left(${L2}\\right)`
  else {
    const parts = [front(rat(A), U), ...(B === 0 ? [] : [`${B < 0 ? '-' : '+'} ${front(rat(Math.abs(B)), LN)}`]), ...(Cc === 0 ? [] : [`${Cc < 0 ? '-' : '+'} ${Math.abs(Cc)}`])]
    fLatex = parts.join(' ')
  }
  // f' = (2A ln x + B) / x
  const dLatex = lnFrac(rat(2 * A), rat(B), 'x')
  const m = (r1 + r2) / 2
  const sign = (v: number) => (v < 0 ? '-' : '+')
  let ansatz: string
  let ansatzWrongs: Opt<string>[]
  if (factored) {
    const du = a < 0 ? `\\left(-\\frac{${-a}}{x}\\right)` : `\\frac{${a}}{x}`
    ansatz = `${du} \\cdot ${par(L2)} + ${par(front(rat(a), LN))} \\cdot \\frac{1}{x}`
    ansatzWrongs = [
      { value: `${du} \\cdot ${par(L2)}`, rule: 'unt-tan-d-product-half' },
      { value: `${du} \\cdot \\frac{1}{x}`, rule: 'unt-tan-d-product-times' },
    ]
  } else {
    const lin = B === 0 ? '' : ` ${sign(B)} ${Math.abs(B)} \\cdot \\frac{1}{x}`
    ansatz = `${front(rat(2 * A), LN)} \\cdot \\frac{1}{x}${lin}`
    ansatzWrongs = [
      { value: `${front(rat(2 * A), LN)}${lin}`, rule: 'unt-disk-d-inner' },
      { value: `\\frac{${2 * A}}{x}${lin}`, rule: 'unt-disk-ln-square' },
      ...(Cc !== 0 ? [{ value: `${ansatz} ${sign(Cc)} ${Math.abs(Cc)}`, rule: 'unt-tan-d-const' }] : []),
    ]
  }
  const uLin = (r: number) => (r === 0 ? 'u' : `(u ${r < 0 ? '+' : '-'} ${Math.abs(r)})`)
  const exprF = add(mul(num(A), pow(ln(X), num(2))), mul(num(B), ln(X)), num(Cc))
  const zs = double ? [r1] : [r1, r2]
  return finish({
    family: 'lnfunktion',
    shape: `lpoly${a === 1 ? '' : a < 0 ? 'm' : 'a'}${double ? 'd' : ''}${factored ? 'f' : ''}${Cc === 0 ? '0' : ''}`,
    latex: fLatex,
    expr: exprF,
    value: lnValue((_x, l) => A * l * l + B * l + Cc),
    domain: 'pos',
    domHow: LN_DOM_HOW(''),
    domWrongs: lnDomWrongs(true, true),
    zeros: zs.map((r) => ({ x: xe(r), order: double ? 2 : 1 })),
    zeroHow: `Setze $u = \\ln x$: $f = ${a === 1 ? '' : a === -1 ? '-' : a}${double ? (r1 === 0 ? 'u^{2}' : `${uLin(r1)}^{2}`) : `${r1 === 0 ? 'u' : uLin(r1)}${uLin(r2)}`}$. Null für ${listText(zs.map((r) => `$\\ln x = ${r}$`))}, also ${listText(zs.map((r) => `$x = ${xLatex(xe(r))}$`))}${double ? ' (doppelt, der Faktor steht zum Quadrat da)' : ''}.`,
    zeroWrongs: lnZeroWrongs(zs, null, double ? 2 : 1),
    dLatex,
    dValue: lnValue((x, l) => (2 * A * l + B) / x),
    ansatz,
    ansatzWrongs,
    dHow: factored
      ? `${productHow(front(rat(a), LN), a < 0 ? `-\\frac{${-a}}{x}` : `\\frac{${a}}{x}`, L2, '\\frac{1}{x}')} Auf einen Bruch: $f'(x) = ${dLatex}$.`
      : `Kettenregel: $\\left((\\ln x)^{2}\\right)' = 2\\ln x \\cdot \\frac{1}{x}$, dazu $(\\ln x)' = \\frac{1}{x}$${Cc === 0 ? '' : ', die Zahl ohne $x$ fällt weg'}. Auf einen Bruch: $f'(x) = ${dLatex}$.`,
    dHint: factored ? `${PRODUCT_HINT} $(\\ln x)' = \\frac{1}{x}$.` : 'Kettenregel: $\\left((\\ln x)^{2}\\right)\' = 2\\ln x \\cdot \\frac{1}{x}$, äußere mal innere Ableitung.',
    crit: [{ x: xe(m), order: 1, y: evOf(rat(-a * (r2 - r1) * (r2 - r1), 4)) }],
    solveHow: `Der Nenner $x$ ist in $D_f$ positiv. Also $${lnLin(rat(2 * A), rat(B))} = 0 \\;\\Leftrightarrow\\; \\ln x = ${ratLatex(half(m))} \\;\\Leftrightarrow\\; x = ${xLatex(xe(m))}$.`,
    solveWrongs: lnSolveWrongs([m], true),
    signHow: `$x > 0$, das Vorzeichen von $f'$ ist also das des Zählers $${lnLin(rat(2 * A), rat(B))}$.`,
    edges: lnPolyEdges(a, Cc),
    curv: lnPolyCurv(a, A, B, r1, r2),
  })
}

// a·x / ln x: D_f = (0, 1) ∪ (1, ∞), keine Nullstellen, Stelle e
function lInv(rng: Rng): DFn | null {
  const a = rng.pick([1, 1, 2, -1])
  const fLatex = `${a < 0 ? '-' : ''}\\frac{${front(rat(Math.abs(a)), 'x')}}{${LN}}`
  const dLatex = lnFrac(rat(a), rat(-a), '(\\ln x)^{2}')
  const uL = front(rat(a), 'x')
  const first = `${par(`${a}`)} \\cdot ${LN}`
  const second = `${par(uL)} \\cdot \\frac{1}{x}`
  return finish({
    family: 'lnfunktion',
    shape: `linv${a === 1 ? '' : a < 0 ? 'm' : 'a'}`,
    latex: fLatex,
    expr: div(mul(num(a), X), ln(X)),
    value: lnValue((x, l) => (a * x) / l),
    domain: 'pos1',
    domHow: '$\\ln x$ gibt es nur für $x > 0$, und der Nenner $\\ln x$ ist bei $x = 1$ gleich $0$ ($\\ln 1 = 0$). Also $D_f = \\left(0, 1\\right) \\cup \\left(1, \\infty\\right)$.',
    domWrongs: [
      { value: '\\left(0, \\infty\\right)', rule: 'unt-disk-dom-ln-den' },
      { value: '\\mathbb{R} \\setminus \\left\\{0, 1\\right\\}', rule: 'unt-disk-dom-ln-zero' },
      { value: LN_DOM.positive, rule: 'unt-disk-dom-ln-positive' },
    ],
    zeros: [],
    zeroHow: 'Der Zähler wäre nur bei $x = 0$ gleich $0$, aber $0$ gehört nicht zu $D_f$: keine Nullstellen.',
    zeroWrongs: [
      { value: zerosOf([xr(0)]), rule: 'unt-disk-zero-outside' },
      { value: zerosOf([xr(1)]), rule: 'unt-den-as-zero' },
    ],
    dLatex,
    dValue: lnValue((_x, l) => (a * (l - 1)) / (l * l)),
    ansatz: `\\frac{${first} - ${second}}{(\\ln x)^{2}}`,
    ansatzWrongs: [
      { value: `\\frac{${second} - ${first}}{(\\ln x)^{2}}`, rule: 'unt-tan-d-quot-sign' },
      { value: `\\frac{${first} - ${second}}{${LN}}`, rule: 'unt-tan-d-quot-square' },
      { value: `\\frac{${a}}{\\frac{1}{x}}`, rule: 'unt-tan-d-quot-separate' },
    ],
    dHow: `${quotHow(uL, `${a}`, LN, '\\frac{1}{x}')} Mit $x \\cdot \\frac{1}{x} = 1$: $f'(x) = ${dLatex}$.`,
    dHint: `${QUOT_HINT} $(\\ln x)' = \\frac{1}{x}$.`,
    crit: [{ x: xe(1), order: 1, y: evOf(rat(a), 1) }],
    solveHow: `Der Nenner $(\\ln x)^{2}$ ist in $D_f$ positiv. Also $${lnLin(rat(a), rat(-a))} = 0 \\;\\Leftrightarrow\\; \\ln x = 1 \\;\\Leftrightarrow\\; x = e$.`,
    solveWrongs: [
      { value: [xr(1)], rule: 'unt-disk-ln-solve' },
      { value: [xr(1), xe(1)], rule: 'unt-tan-den-root' },
    ],
    signHow: `$(\\ln x)^{2} > 0$ in $D_f$, das Vorzeichen von $f'$ ist also das des Zählers $${lnLin(rat(a), rat(-a))}$.`,
    edges: xOverLnEdges(a),
    curv: lnInvCurv(a),
  })
}

// ---------------------------------------------------------------- Auswahl je Stufe

export type DiscShape = 'elin' | 'equad' | 'egauss' | 'elogi' | 'lquot' | 'lxlog' | 'lx2log' | 'lsqrt' | 'lsqrtlog' | 'lpoly' | 'linv'
export const DISC_SHAPES: Readonly<Record<Level, Readonly<Record<DiscFamily, readonly (readonly [DiscShape, number])[]>>>> = {
  1: { efunktion: [['elin', 2], ['egauss', 1], ['equad', 1]], lnfunktion: [['lquot', 2], ['lxlog', 2], ['lpoly', 1], ['lsqrtlog', 1], ['lsqrt', 1]] },
  2: { efunktion: [['elin', 2], ['egauss', 1], ['equad', 1]], lnfunktion: [['lquot', 2], ['lxlog', 2], ['lpoly', 1], ['lsqrtlog', 1]] },
  3: { efunktion: [['elin', 2], ['equad', 2], ['egauss', 1]], lnfunktion: [['lquot', 1], ['lxlog', 1], ['lpoly', 1], ['lsqrt', 1], ['lsqrtlog', 1]] },
  4: { efunktion: [['elin', 1], ['equad', 2], ['egauss', 1], ['elogi', 1]], lnfunktion: [['lquot', 1], ['lxlog', 1], ['lpoly', 1], ['lsqrt', 1], ['lsqrtlog', 1], ['lx2log', 1], ['linv', 1]] },
  5: { efunktion: [['equad', 3], ['egauss', 1], ['elogi', 1], ['elin', 1]], lnfunktion: [['lx2log', 2], ['linv', 2], ['lsqrt', 1], ['lsqrtlog', 1], ['lpoly', 1], ['lxlog', 1]] },
}

export function buildDiscShape(rng: Rng, level: Level, shape: DiscShape): DFn | null {
  switch (shape) {
    case 'elin':
      return eLin(rng, level)
    case 'equad':
      return eQuad(rng, level)
    case 'egauss':
      return eGauss(rng, level)
    case 'elogi':
      return eLogistic(rng)
    case 'lquot':
      return lQuot(rng, level)
    case 'lxlog':
      return lXLog(rng, level)
    case 'lx2log':
      return lX2Log(rng)
    case 'lsqrt':
      return lSqrt(rng)
    case 'lsqrtlog':
      return lSqrtLog(rng)
    case 'lpoly':
      return lPoly(rng, level)
    case 'linv':
      return lInv(rng)
  }
}
