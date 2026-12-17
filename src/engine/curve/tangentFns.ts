import { type Poly, poly, polyAdd, polyAt, polyDeg, polyMul, polyScale, polyValue } from '../analysis/signChart.ts'
import { type Expr, E, add, cos, div, mul, num, pow, sin, x as X_VAR } from '../expr/types.ts'
import type { Rng } from '../random/rng.ts'
import { type Rational, ONE, ZERO, isInteger, isZero, rat, ratAdd, ratDiv, ratMul, ratNeg, ratSign, ratToNumber } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { ratPolyLatex } from './asymptote.ts'
import { ratLatex } from './rationalFn.ts'

// Funktionen für die Frage „Tangenten“ (M13 Schritt 7a) der Tätigkeit „Funktion untersuchen“: Polynome, gebrochen-rationale
// Funktionen und Funktionen mit e (auch e hoch mal Sinus oder Kosinus). Jede Funktion wird rückwärts aus ihrer Ableitung gebaut,
// damit die waagrechten Tangenten an ganzen Stellen liegen. Werte an ganzen Stellen sind exakt: Summen c · e^n mit Brüchen c
// (EVal). Die Darstellung als LaTeX steht je Form von Hand da; die Tests lesen sie mit dem Parser ein und prüfen sie gegen die
// Rechnung hier (termValue).

// ---------------------------------------------------------------- Zahlen c · e^n

export type ETerm = { readonly n: number; readonly c: Rational }
// Summe c · e^n, n absteigend, ohne c = 0
export type EVal = readonly ETerm[]

export const evOf = (c: Rational, n = 0): EVal => (isZero(c) ? [] : [{ n, c }])
export function evAdd(a: EVal, b: EVal): EVal {
  const m = new Map<number, Rational>()
  for (const t of [...a, ...b]) m.set(t.n, ratAdd(m.get(t.n) ?? ZERO, t.c))
  return [...m]
    .filter(([, c]) => !isZero(c))
    .sort((u, v) => v[0] - u[0])
    .map(([n, c]) => ({ n, c }))
}
export const evScale = (a: EVal, r: Rational): EVal => (isZero(r) ? [] : a.map((t) => ({ n: t.n, c: ratMul(t.c, r) })))
export const evNeg = (a: EVal): EVal => evScale(a, rat(-1))
export const evSub = (a: EVal, b: EVal): EVal => evAdd(a, evNeg(b))
export const evNumber = (a: EVal): number => a.reduce((s, t) => s + ratToNumber(t.c) * Math.exp(t.n), 0)
export const evEq = (a: EVal, b: EVal): boolean => evSub(a, b).length === 0
export const evIsZero = (a: EVal): boolean => a.length === 0
export const evRational = (a: EVal): Rational | null => (a.length === 0 ? ZERO : a.length === 1 && a[0].n === 0 ? a[0].c : null)
// Kehrwert eines einzelnen Glieds (für die Normale); null bei Summen
export const evRecip = (a: EVal): EVal | null => (a.length === 1 ? [{ n: -a[0].n, c: ratDiv(ONE, a[0].c) }] : null)

const ePow = (n: number) => (n === 1 ? 'e' : `e^{${n}}`)
// ein Glied mit c > 0
function termBody(c: Rational, n: number): string {
  if (n === 0) return ratLatex(c)
  const p = c.n
  const q = c.d
  if (n > 0) {
    if (q === 1n) return `${p === 1n ? '' : p}${ePow(n)}`
    return `\\frac{${p === 1n ? '' : p}${ePow(n)}}{${q}}`
  }
  return `\\frac{${p}}{${q === 1n ? '' : q}${ePow(-n)}}`
}
export function evLatex(a: EVal): string {
  if (a.length === 0) return '0'
  return a
    .map((t, i) => {
      const negative = ratSign(t.c) < 0
      const body = termBody(negative ? ratNeg(t.c) : t.c, t.n)
      return i === 0 ? `${negative ? '-' : ''}${body}` : ` ${negative ? '-' : '+'} ${body}`
    })
    .join('')
}
// a · x als LaTeX (a ≠ 0): „3x“, „-x“, „3e \cdot x“, „\left(e^{2} - 1\right)x“
function coefX(a: EVal): string {
  const r = evRational(a)
  if (r) return r.n === r.d ? 'x' : r.n === -r.d ? '-x' : `${ratLatex(r)}x`
  if (a.length === 1) return `${evLatex(a)} \\cdot x`
  return `\\left(${evLatex(a)}\\right)x`
}
// Gerade m · x + b als LaTeX
export function lineLatex(m: EVal, b: EVal): string {
  if (evIsZero(m)) return evLatex(b)
  const head = coefX(m)
  if (evIsZero(b)) return head
  const tail = evLatex(b)
  return tail.startsWith('-') ? `${head} - ${tail.slice(1)}` : `${head} + ${tail}`
}

// ---------------------------------------------------------------- Terme

export type Trig = 'sin' | 'cos'
// Polynom · e^(k·x + n) · sin x bzw. cos x
export type Part = { readonly poly: Poly; readonly k: number; readonly n?: number; readonly trig?: Trig }
// Summe der Teile, geteilt durch den Nenner hoch power
export type TTerm = { readonly parts: readonly Part[]; readonly den?: { readonly poly: Poly; readonly power: number }; readonly latex: string }

export function termValue(t: TTerm, x: number): number {
  let s = 0
  for (const p of t.parts) s += polyValue(p.poly, x) * Math.exp(p.k * x + (p.n ?? 0)) * (p.trig === 'sin' ? Math.sin(x) : p.trig === 'cos' ? Math.cos(x) : 1)
  return t.den ? s / Math.pow(polyValue(t.den.poly, x), t.den.power) : s
}

// exakter Wert an einer ganzen Stelle (Winkelfunktionen nur bei 0); null, wenn er so nicht geht
export function termExact(t: TTerm, x0: number, eZero?: 'zero' | 'e'): EVal | null {
  let v: EVal = []
  for (const p of t.parts) {
    let c = polyAt(p.poly, rat(x0))
    if (p.trig) {
      if (x0 !== 0) return null
      if (p.trig === 'sin') c = ZERO
    }
    const n = p.k * x0 + (p.n ?? 0)
    // typischer Fehler e^0 = 0 bzw. e^0 = e (nur bei der Stelle 0)
    if (eZero && p.k !== 0 && n === 0) v = evAdd(v, eZero === 'zero' ? [] : evOf(c, 1))
    else v = evAdd(v, evOf(c, n))
  }
  if (!t.den) return v
  const d = polyAt(t.den.poly, rat(x0))
  if (isZero(d)) return null
  let dd = ONE
  for (let i = 0; i < t.den.power; i++) dd = ratMul(dd, d)
  return evScale(v, ratDiv(ONE, dd))
}

function polyExpr(p: Poly): Expr {
  const terms: Expr[] = []
  p.forEach((c, k) => {
    if (isZero(c)) return
    terms.push(k === 0 ? num(c) : mul(num(c), k === 1 ? X_VAR : pow(X_VAR, num(k))))
  })
  return terms.length === 0 ? num(0) : terms.length === 1 ? terms[0] : add(...terms)
}
// Term als Ausdruck der Engine (für Bilder und Tests)
export function termExpr(t: TTerm): Expr {
  const parts = t.parts.map((p) => {
    const fs: Expr[] = [polyExpr(p.poly)]
    if (p.k !== 0 || p.n) fs.push(pow(E, add(mul(num(p.k), X_VAR), num(p.n ?? 0))))
    if (p.trig) fs.push(p.trig === 'sin' ? sin(X_VAR) : cos(X_VAR))
    return fs.length === 1 ? fs[0] : mul(...fs)
  })
  const top = parts.length === 1 ? parts[0] : add(...parts)
  return t.den ? div(top, pow(polyExpr(t.den.poly), num(t.den.power))) : top
}

// ---------------------------------------------------------------- Funktionen

export type TangentFamily = 'polynome' | 'gebrochen' | 'efunktion'
export const TANGENT_FAMILIES: readonly TangentFamily[] = ['polynome', 'gebrochen', 'efunktion']
export type Art = 'hoch' | 'tief' | 'sattel'
// Stelle mit f'(x) = 0: Ordnung der Nullstelle von f' und Art
export type Crit = { readonly x: number; readonly order: number; readonly art: Art }
// e^(kx) mal sin x bzw. cos x: f'(x) = 0 ⇔ tan x = t, also x_n = t·π/4 + n·π; an x_0 liegt firstArt, danach abwechselnd
export type Periodic = { readonly t: 1 | -1; readonly firstArt: 'hoch' | 'tief'; readonly trigEq: string; readonly divided: string }
// falsche Lösungen von f'(x) = 0 aus typischen Fehlern dieser Form (Stellen oder ein Text)
export type SolveWrong = { readonly xs?: readonly Rational[]; readonly text?: string; readonly rule: string }

export type TFn = {
  readonly family: TangentFamily
  readonly shape: string
  readonly f: TTerm
  readonly d: TTerm
  // falsche Ableitungen aus typischen Fehlern
  readonly dWrongs: readonly { readonly term: TTerm; readonly rule: string }[]
  // Rechenweg der Ableitung (Text mit Formeln) und Tipp
  readonly dHow: string
  readonly dHint: string
  // Stellen mit f'(x) = 0 (endlich viele); null: keine (dann nur „Tangente an einer Stelle“)
  readonly crit: readonly Crit[] | null
  readonly periodic?: Periodic
  // f'(x) = 0 lösen: Rechenweg (Text mit Formeln) und Fehler dieser Form
  readonly solve: string
  readonly solveWrongs: readonly SolveWrong[]
  // Stellen für „Tangente an einer Stelle“
  readonly x0s: readonly number[]
  readonly expr: Expr
  // Polynom (für den Fehler x^n = n · x)
  readonly polyF?: Poly
}

// ---------------------------------------------------------------- Polynome

export const polyFromRoots = (c: Rational, roots: readonly number[]): Poly => roots.reduce<Poly>((p, r) => polyMul(p, poly(-r, 1)), poly(c))
export const integrate = (p: Poly, d: Rational): Poly => [d, ...p.map((c, k) => ratDiv(c, rat(k + 1)))]
export const differentiate = (p: Poly): Poly => {
  const out = p.slice(1).map((c, k) => ratMul(c, rat(k + 1)))
  return out.length === 0 ? [ZERO] : out
}
export const lcm = (a: bigint, b: bigint): bigint => {
  const g = (u: bigint, v: bigint): bigint => (v === 0n ? u : g(v, u % v))
  return (a / g(a, b)) * b
}
export const maxNum = (p: Poly) => Math.max(...p.map((c) => Math.abs(Number(c.n))))
export const maxDen = (p: Poly) => Math.max(...p.map((c) => Number(c.d)))
export const allInteger = (p: Poly) => p.every(isInteger)

// Linearfaktor als LaTeX: „x“, „(x - 2)“, „(x + 3)“, mit Hochzahl
function linFactor(r: number, m: number): string {
  const base = r === 0 ? 'x' : r > 0 ? `(x - ${r})` : `(x + ${-r})`
  return m === 1 ? base : `${base}^{${m}}`
}
// c · Π (x − r)^m als LaTeX, Faktoren nach der Stelle geordnet, x zuerst
export function factoredLatex(c: Rational, roots: readonly number[]): string {
  const mult = new Map<number, number>()
  for (const r of roots) mult.set(r, (mult.get(r) ?? 0) + 1)
  const keys = [...mult.keys()].sort((a, b) => (a === 0 ? -1 : b === 0 ? 1 : a - b))
  const body = keys.map((r) => linFactor(r, mult.get(r)!)).join('')
  const lead = c.n === c.d ? '' : c.n === -c.d ? '-' : ratLatex(c)
  return `${lead}${body}`
}

// Ordnung und Art jeder Nullstelle von f' (g: Faktor, der sein Vorzeichen bestimmt) über das Vorzeichen eine halbe Einheit
// links und rechts (die Stellen liegen mindestens 1 auseinander)
function critOf(roots: readonly number[], sign: (x: Rational) => number): Crit[] {
  const xs = [...new Set(roots)].sort((a, b) => a - b)
  return xs.map((x) => {
    const order = roots.filter((r) => r === x).length
    const left = sign(ratAdd(rat(x), rat(-1, 2)))
    const right = sign(ratAdd(rat(x), rat(1, 2)))
    const art: Art = left === right ? 'sattel' : left > 0 ? 'hoch' : 'tief'
    return { x, order, art }
  })
}

export const pickDistinct = (rng: Rng, count: number, lo: number, hi: number, avoid: readonly number[] = []): number[] | null => {
  const pool = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((v) => !avoid.includes(v))
  if (pool.length < count) return null
  return rng.shuffle(pool).slice(0, count)
}

// Wurzel-Muster der Polynome je Form
type PolyPattern = 'p2' | 'p3' | 'p3d' | 'p4e' | 'p4s' | 'p4t' | 'p5' | 'p5s'
function polyRootsOf(rng: Rng, pattern: PolyPattern): number[] | null {
  switch (pattern) {
    case 'p2':
      return pickDistinct(rng, 1, -3, 3, [0])
    case 'p3':
      // die Stelle 0 seltener (sonst überwiegen Funktionen ohne lineares Glied, die sich leichter bauen lassen)
      return pickDistinct(rng, 2, -4, 4, rng.chance(0.6) ? [0] : [])
    case 'p3d': {
      const a = rng.int(-3, 3)
      return [a, a]
    }
    case 'p4e': {
      const s = rng.int(1, 3)
      return [0, s, -s]
    }
    case 'p4s': {
      const ab = pickDistinct(rng, 2, -3, 4)
      return ab ? [ab[0], ab[0], ab[1]] : null
    }
    case 'p4t':
      return pickDistinct(rng, 3, -3, 4)
    case 'p5': {
      const ab = pickDistinct(rng, 2, -2, 3)
      return ab ? [ab[0], ab[0], ab[0], ab[1]] : null
    }
    case 'p5s': {
      const ab = pickDistinct(rng, 2, -3, 3, [0])
      return ab ? [0, 0, ab[0], ab[1]] : null
    }
  }
}

const POLY_LIMITS = { f: 60, d: 120 }

// Ableitung, falsche Ableitungen und Rechenweg (auch für die weiteren Arten aus M13 Schritt 7b)
export type FnBasics = Pick<TFn, 'f' | 'd' | 'dWrongs' | 'dHow' | 'dHint' | 'expr' | 'polyF'>
// Funktion ohne waagrechte Tangenten in der Aufgabe (nur Ableitung, Werte und Bild)
export const plainFn = (family: TangentFamily, shape: string, b: FnBasics): TFn => ({ family, shape, ...b, crit: null, solve: '', solveWrongs: [], x0s: [] })

export function polyBasics(f: Poly): FnBasics {
  const fd = differentiate(f)
  const dLatex = ratPolyLatex(fd)
  const powerExp: Poly = f.map((v, k) => (k === 0 ? ZERO : ratMul(v, rat(k))))
  const powerFactor: Poly = f.slice(1)
  const dWrongs = [
    { term: { parts: [{ poly: powerExp, k: 0 }], latex: ratPolyLatex(powerExp) }, rule: 'unt-tan-d-power-exp' },
    { term: { parts: [{ poly: powerFactor, k: 0 }], latex: ratPolyLatex(powerFactor) }, rule: 'unt-tan-d-power-factor' },
    ...(isZero(f[0] ?? ZERO) ? [] : [{ term: { parts: [{ poly: polyAdd(fd, poly(f[0])), k: 0 }], latex: ratPolyLatex(polyAdd(fd, poly(f[0]))) }, rule: 'unt-tan-d-const' }]),
  ]
  return {
    f: { parts: [{ poly: f, k: 0 }], latex: ratPolyLatex(f) },
    d: { parts: [{ poly: fd, k: 0 }], latex: dLatex },
    dWrongs,
    dHow: `Jede Potenz einzeln mit der Potenzregel $(x^{n})' = n\\,x^{n - 1}$: Hochzahl als Faktor vor, Hochzahl um $1$ kleiner. Die Zahl ohne $x$ fällt weg. Zusammen: $f'(x) = ${dLatex}$.`,
    dHint: 'Potenzregel für jeden Summanden: Hochzahl nach vorn, dann um $1$ verringern. Die Zahl ohne $x$ fällt weg.',
    expr: termExpr({ parts: [{ poly: f, k: 0 }], latex: '' }),
    polyF: f,
  }
}

function polyFn(rng: Rng, level: Level, pattern: PolyPattern): TFn | null {
  const roots = polyRootsOf(rng, pattern)
  if (!roots) return null
  const base = polyFromRoots(ONE, roots)
  // kleinste ganze Zahl M, mit der die Stammfunktion ganze Zahlen hat
  const M = integrate(base, ZERO).reduce((m, c) => lcm(m, c.d), 1n)
  let c: Rational = rat(Number(M) * (rng.chance(0.25) && level >= 2 ? 2 : 1) * (rng.chance(0.4) ? -1 : 1))
  // ab Stufe 4 auch Brüche vor den Potenzen (Nenner bis 4)
  if (level >= 4 && rng.chance(0.4)) c = ratDiv(c, rat(rng.pick([2, 3, 4])))
  const fd = polyScale(base, c)
  const f = integrate(fd, rat(rng.int(-6, 6)))
  if (maxDen(f) > (level >= 4 ? 4 : 1) || maxNum(f) > POLY_LIMITS.f || maxNum(fd) > POLY_LIMITS.d || !allInteger(fd)) return null
  if (!allInteger(f) && f.filter((v) => !isInteger(v)).length > 2) return null
  const crit = critOf(roots, (x) => ratSign(polyAt(fd, x)))
  const basics = polyBasics(f)
  const dLatex = basics.d.latex
  const factored = factoredLatex(c, roots)
  const xs = crit.map((k) => `$x = ${k.x}$`)
  const solve =
    polyDeg(fd) === 1
      ? `$f'(x) = ${dLatex} = ${factored} = 0$ hat die Lösung ${xs[0]}.`
      : `Zerlegen: $f'(x) = ${dLatex} = ${factored}$. Ein Produkt ist $0$, wenn ein Faktor $0$ ist: ${listText(xs)}.`
  // f' linear (c·x + b): beim Auflösen nicht durch c geteilt
  const solveWrongs: SolveWrong[] = polyDeg(fd) === 1 ? [{ xs: [ratNeg(fd[0])], rule: 'unt-tan-lin-divide' }] : []
  return {
    family: 'polynome',
    shape: pattern,
    ...basics,
    crit,
    solve,
    solveWrongs,
    x0s: [-2, -1, 1, 2, 3].filter((v) => !crit.some((k) => k.x === v)),
  }
}

// ---------------------------------------------------------------- gebrochen-rational

export const linLatex = (r: number) => (r === 0 ? 'x' : r > 0 ? `x - ${r}` : `x + ${-r}`)
const fracLatex = (top: string, bottom: string) => `\\frac{${top}}{${bottom}}`
const QUOT_HOW = `Quotientenregel: $\\left(\\frac{u}{v}\\right)' = \\frac{u' \\cdot v - u \\cdot v'}{v^{2}}$.`
const QUOT_HINT = 'Quotientenregel: $\\frac{u\'v - uv\'}{v^2}$, im Zähler zuerst die Ableitung des Zählers. Den Nenner quadrieren, nicht ausmultiplizieren.'

// f = (a·x + b) / (x − r): keine waagrechte Tangente
function quot1(rng: Rng): TFn | null {
  const a = rng.pick([1, 2, 3, -1, -2])
  const b = rng.int(-6, 6)
  const r = rng.int(-3, 3)
  const z = -a * r - b
  if (z === 0 || b === 0) return null
  const N = poly(b, a)
  const D = poly(-r, 1)
  const den = r === 0 ? 'x^{2}' : `(${linLatex(r)})^{2}`
  const f: TTerm = { parts: [{ poly: N, k: 0 }], den: { poly: D, power: 1 }, latex: fracLatex(ratPolyLatex(N), linLatex(r)) }
  const d: TTerm = { parts: [{ poly: poly(z), k: 0 }], den: { poly: D, power: 2 }, latex: fracLatex(`${z}`, den).replace('\\frac{-', '-\\frac{') }
  return {
    family: 'gebrochen',
    shape: 'q1',
    f,
    d,
    dWrongs: [
      { term: { parts: [{ poly: poly(-z), k: 0 }], den: { poly: D, power: 2 }, latex: fracLatex(`${-z}`, den).replace('\\frac{-', '-\\frac{') }, rule: 'unt-tan-d-quot-sign' },
      { term: { parts: [{ poly: poly(z), k: 0 }], den: { poly: D, power: 1 }, latex: fracLatex(`${z}`, linLatex(r)).replace('\\frac{-', '-\\frac{') }, rule: 'unt-tan-d-quot-square' },
      { term: { parts: [{ poly: poly(a), k: 0 }], latex: `${a}` }, rule: 'unt-tan-d-quot-separate' },
    ],
    dHow: `${QUOT_HOW} Mit $u = ${ratPolyLatex(N)}$, $u' = ${a}$, $v = ${linLatex(r)}$, $v' = 1$: Zähler $${coefLatex(rat(a))}${a === 1 || a === -1 ? '' : ' \\cdot '}${r === 0 ? 'x' : `(${linLatex(r)})`} - (${ratPolyLatex(N)}) = ${z}$, also $f'(x) = ${d.latex}$.`,
    dHint: QUOT_HINT,
    crit: null,
    solve: '',
    solveWrongs: [],
    x0s: [-2, -1, 0, 1, 2, 3].filter((v) => v !== r),
    expr: termExpr(f),
  }
}

// f = a·(x² + p·x + q) / (x − r): Extrema bei r ± s mit s² = r² + p·r + q
function quot2(rng: Rng, level: Level): TFn | null {
  const r = rng.int(-3, 3)
  const s = rng.int(1, 3)
  const p = rng.int(-4, 4)
  const q = s * s - r * r - p * r
  if (Math.abs(q) > 20) return null
  const a = level >= 4 ? rng.pick([1, 1, 2, -1, 3]) : rng.pick([1, 1, 1, -1, 2])
  const N = polyScale(poly(q, p, 1), rat(a))
  const D = poly(-r, 1)
  const Z = polyScale(poly(-p * r - q, -2 * r, 1), rat(a))
  const den = r === 0 ? 'x^{2}' : `(${linLatex(r)})^{2}`
  const f: TTerm = { parts: [{ poly: N, k: 0 }], den: { poly: D, power: 1 }, latex: fracLatex(ratPolyLatex(N), linLatex(r)) }
  const d: TTerm = { parts: [{ poly: Z, k: 0 }], den: { poly: D, power: 2 }, latex: fracLatex(ratPolyLatex(Z), den) }
  const Zneg = polyScale(Z, rat(-1))
  const dN = differentiate(N)
  const roots = [r - s, r + s]
  const crit = critOf(roots, (x) => ratSign(polyAt(Z, x)))
  const zLatex = ratPolyLatex(Z)
  const factored = factoredLatex(rat(a), roots)
  return {
    family: 'gebrochen',
    shape: a === 1 ? 'q2' : 'q2a',
    f,
    d,
    dWrongs: [
      { term: { parts: [{ poly: Zneg, k: 0 }], den: { poly: D, power: 2 }, latex: fracLatex(ratPolyLatex(Zneg), den) }, rule: 'unt-tan-d-quot-sign' },
      { term: { parts: [{ poly: Z, k: 0 }], den: { poly: D, power: 1 }, latex: fracLatex(zLatex, linLatex(r)) }, rule: 'unt-tan-d-quot-square' },
      { term: { parts: [{ poly: dN, k: 0 }], latex: ratPolyLatex(dN) }, rule: 'unt-tan-d-quot-separate' },
    ],
    dHow: `${QUOT_HOW} Mit $u = ${ratPolyLatex(N)}$, $u' = ${ratPolyLatex(dN)}$, $v = ${linLatex(r)}$, $v' = 1$: Zähler $(${ratPolyLatex(dN)})(${linLatex(r)}) - (${ratPolyLatex(N)}) = ${zLatex}$, also $f'(x) = ${d.latex}$.`,
    dHint: QUOT_HINT,
    crit,
    solve: `Ein Bruch ist $0$, wenn sein Zähler $0$ ist (der Nenner ist es dort nicht): $${zLatex} = ${factored} = 0$ ergibt ${listText(roots.map((v) => `$x = ${v}$`))}.`,
    solveWrongs: [{ xs: [rat(r - s), rat(r), rat(r + s)], rule: 'unt-tan-den-root' }],
    x0s: [-2, -1, 0, 1, 2, 3].filter((v) => v !== r && !roots.includes(v)),
    expr: termExpr(f),
  }
}

// f = a·(x + p) / (x² + q): Extrema bei −p ± s mit s² = p² + q
function quot3(rng: Rng, level: Level): TFn | null {
  const p = rng.int(-3, 3)
  const s = rng.int(Math.abs(p) + 1, Math.abs(p) + 2)
  const q = s * s - p * p
  if (q <= 0 || q > 16) return null
  const a = level >= 4 ? rng.pick([1, 2, -1, 3, 4]) : rng.pick([1, 2, 4])
  const N = poly(a * p, a)
  const D = poly(q, 0, 1)
  const Z = poly(a * q, -2 * a * p, -a)
  const dLatexDen = `\\left(x^{2} + ${q}\\right)^{2}`
  const f: TTerm = { parts: [{ poly: N, k: 0 }], den: { poly: D, power: 1 }, latex: fracLatex(ratPolyLatex(N), `x^{2} + ${q}`) }
  const d: TTerm = { parts: [{ poly: Z, k: 0 }], den: { poly: D, power: 2 }, latex: fracLatex(ratPolyLatex(Z), dLatexDen) }
  const Zneg = polyScale(Z, rat(-1))
  const roots = [-p - s, -p + s]
  const crit = critOf(roots, (x) => ratSign(polyAt(Z, x)))
  return {
    family: 'gebrochen',
    shape: 'q3',
    f,
    d,
    dWrongs: [
      { term: { parts: [{ poly: Zneg, k: 0 }], den: { poly: D, power: 2 }, latex: fracLatex(ratPolyLatex(Zneg), dLatexDen) }, rule: 'unt-tan-d-quot-sign' },
      { term: { parts: [{ poly: Z, k: 0 }], den: { poly: D, power: 1 }, latex: fracLatex(ratPolyLatex(Z), `x^{2} + ${q}`) }, rule: 'unt-tan-d-quot-square' },
      { term: { parts: [{ poly: poly(a), k: 0 }], den: { poly: poly(0, 2), power: 1 }, latex: fracLatex(`${a}`, '2x').replace('\\frac{-', '-\\frac{') }, rule: 'unt-tan-d-quot-separate' },
    ],
    dHow: `${QUOT_HOW} Mit $u = ${ratPolyLatex(N)}$, $u' = ${a}$, $v = x^{2} + ${q}$, $v' = 2x$: Zähler $${a}(x^{2} + ${q}) - (${ratPolyLatex(N)}) \\cdot 2x = ${ratPolyLatex(Z)}$, also $f'(x) = ${d.latex}$.`,
    dHint: QUOT_HINT,
    crit,
    solve: `Ein Bruch ist $0$, wenn sein Zähler $0$ ist; der Nenner $\\left(x^{2} + ${q}\\right)^{2}$ ist nie $0$: $${ratPolyLatex(Z)} = ${factoredLatex(rat(-a), roots)} = 0$ ergibt ${listText(roots.map((v) => `$x = ${v}$`))}.`,
    solveWrongs: [],
    x0s: [-2, -1, 0, 1, 2].filter((v) => !roots.includes(v)),
    expr: termExpr(f),
  }
}

// ---------------------------------------------------------------- mit e-Funktion

// e^{kx} als LaTeX
export const expLatex = (k: number) => `e^{${k === 1 ? '' : k === -1 ? '-' : k}x}`
// Zahl als Faktor vor etwas: 1 → „“, −1 → „-“
export const coefLatex = (c: Rational) => (c.n === c.d ? '' : c.n === -c.d ? '-' : ratLatex(c))
// Polynom mal e^{kx}
export function polyExpLatex(P: Poly, k: number): string {
  const nonzero = P.filter((c) => !isZero(c)).length
  if (nonzero === 0) return '0'
  if (polyDeg(P) === 0) return `${coefLatex(P[0])}${expLatex(k)}`
  if (nonzero === 1) return `${ratPolyLatex(P)}\\,${expLatex(k)}`
  return `\\left(${ratPolyLatex(P)}\\right)${expLatex(k)}`
}
export const polyExpTerm = (P: Poly, k: number): TTerm => ({ parts: [{ poly: P, k }], latex: polyExpLatex(P, k) })

const PRODUCT_HOW = `Produktregel $(u \\cdot v)' = u' \\cdot v + u \\cdot v'$ mit $v = e^{kx}$, $v' = k\\,e^{kx}$ (Kettenregel).`
const PRODUCT_HINT = 'Produktregel: $u\'v + uv\'$. Die Ableitung von $e^{kx}$ ist $k\\,e^{kx}$; danach $e^{kx}$ ausklammern.'

// f = a·e^{kx} − a·k·x + c: genau eine waagrechte Tangente bei x = 0
function exp0(rng: Rng): TFn | null {
  const k = rng.pick([1, 2, 3, -1, -2])
  const a = rng.pick([1, 2, -1, 3])
  const c = rng.pick([1, 2, -1, -2, 3, 4])
  const ak = a * k
  if (c === ak) return null
  const lin = poly(c, -ak)
  const linLatexF = ratPolyLatex(lin)
  const lead = coefLatex(rat(a))
  const fLatex = `${lead}${expLatex(k)} ${linLatexF.startsWith('-') ? `- ${linLatexF.slice(1)}` : `+ ${linLatexF}`}`
  const f: TTerm = { parts: [{ poly: poly(a), k }, { poly: lin, k: 0 }], latex: fLatex }
  const dPartsLatex = (top: number, rest: number) => `${coefLatex(rat(top))}${expLatex(k)} ${rest < 0 ? `- ${-rest}` : `+ ${rest}`}`
  const d: TTerm = { parts: [{ poly: poly(ak), k }, { poly: poly(-ak), k: 0 }], latex: dPartsLatex(ak, -ak) }
  const dWrongs = [
    ...(k !== 1 ? [{ term: { parts: [{ poly: poly(a), k }, { poly: poly(-ak), k: 0 }], latex: dPartsLatex(a, -ak) }, rule: 'unt-tan-d-chain' }] : []),
    {
      term: { parts: [{ poly: poly(0, ak), k, n: -1 }, { poly: poly(-ak), k: 0 }], latex: `${ratPolyLatex(poly(0, ak))}\\,e^{${k === 1 ? '' : k === -1 ? '-' : k}x - 1} ${-ak < 0 ? `- ${ak}` : `+ ${-ak}`}` },
      rule: 'unt-tan-d-exp-power',
    },
    { term: { parts: [{ poly: poly(ak), k }, { poly: poly(c - ak), k: 0 }], latex: dPartsLatex(ak, c - ak) }, rule: 'unt-tan-d-const' },
  ]
  const crit: Crit[] = [{ x: 0, order: 1, art: a > 0 ? 'tief' : 'hoch' }]
  return {
    family: 'efunktion',
    shape: 'e0',
    f,
    d,
    dWrongs,
    dHow: `Kettenregel: $\\left(e^{kx}\\right)' = k\\,e^{kx}$, die Zahl davor bleibt stehen. $(${ratPolyLatex(poly(0, -ak))})' = ${-ak}$, die Zahl ohne $x$ fällt weg. Zusammen: $f'(x) = ${d.latex}$.`,
    dHint: 'Die Ableitung von $e^{kx}$ ist $k\\,e^{kx}$ (innere Ableitung $k$). Die Zahl ohne $x$ fällt weg.',
    crit,
    solve: `$${d.latex} = 0 \\;\\Leftrightarrow\\; ${expLatex(k)} = 1 \\;\\Leftrightarrow\\; ${k === 1 ? '' : k === -1 ? '-' : k}x = \\ln 1 = 0$, also $x = 0$.`,
    solveWrongs: [
      { xs: [rat(1, k)], rule: 'unt-tan-ln-one' },
      { text: 'keine Stelle', rule: 'unt-tan-exp-none' },
    ],
    x0s: [0],
    expr: termExpr(f),
  }
}

// P(x) mit P' + k·P = Q: P = Q/k − Q'/k² + Q''/k³ − …
export function solveForP(Q: Poly, k: number): Poly {
  let P: Poly = [ZERO]
  let D: Poly = Q
  let sign = 1
  let kp = k
  for (let j = 0; j <= polyDeg(Q); j++) {
    P = polyAdd(P, polyScale(D, rat(sign, kp)))
    D = differentiate(D)
    sign = -sign
    kp *= k
  }
  return P
}

// f = P(x)·e^{kx} mit f' = Q(x)·e^{kx}, Q aus ganzen Nullstellen
function exp1(rng: Rng, level: Level): TFn | null {
  const k = level >= 4 ? rng.pick([1, -1, 1, -1, 2, -2]) : rng.pick([1, -1])
  const quadratic = level >= 3 || rng.chance(0.3)
  let roots: number[] | null
  if (!quadratic) roots = [rng.int(-3, 3)]
  else if (level >= 3 && rng.chance(level >= 5 ? 0.3 : 0.18)) {
    const a = rng.int(-3, 2)
    roots = [a, a]
  } else roots = pickDistinct(rng, 2, -4, 3)
  if (!roots) return null
  const lead = rng.pick([1, 1, -1, 2, k * 2])
  const Q = polyFromRoots(rat(lead), roots)
  const P = solveForP(Q, k)
  if (maxDen(P) > (level >= 4 ? 2 : 1) || maxNum(P) > 30 || maxNum(Q) > 40) return null
  // P darf nicht nur eine Zahl sein und nicht dieselben Nullstellen haben wie Q
  if (polyDeg(P) < 1) return null
  const dP = differentiate(P)
  const basics = polyExpBasics(P, k)
  const crit = critOf(roots, (x) => ratSign(polyAt(Q, x)))
  const solveWrongs: SolveWrong[] = []
  if (!roots.includes(0)) solveWrongs.push({ xs: [...new Set([0, ...roots])].sort((u, v) => u - v).map((v) => rat(v)), rule: 'unt-tan-exp-zero' })
  // Folgefehler „nur u' · v“: Nullstellen von P'
  if (polyDeg(dP) === 1) {
    const z = ratDiv(ratNeg(dP[0]), dP[1])
    if (z.d <= 2n) solveWrongs.push({ xs: [z], rule: 'unt-tan-d-product-half' })
  }
  return {
    family: 'efunktion',
    shape: `e1${roots.length === 1 ? 'l' : roots[0] === roots[1] ? 'd' : 'q'}${k}`,
    ...basics,
    crit,
    solve: `$${expLatex(k)}$ ist nie $0$ (immer positiv). Also muss $${ratPolyLatex(Q)} = ${factoredLatex(rat(lead), roots)} = 0$ sein: ${listText(crit.map((c) => `$x = ${c.x}$`))}.`,
    solveWrongs,
    x0s: level >= 4 ? [0, 1, -1].filter((v) => !roots.includes(v)) : roots.includes(0) ? [1, -1] : [0],
  }
}

// P(x)·e^{kx}: Ableitung (P' + k·P)·e^{kx} mit der Produktregel, falsche Ableitungen und Rechenweg
export function polyExpBasics(P: Poly, k: number): FnBasics {
  const dP = differentiate(P)
  const Q = polyAdd(dP, polyScale(P, rat(k)))
  const f = polyExpTerm(P, k)
  const d = polyExpTerm(Q, k)
  const vLatex = expLatex(k)
  return {
    f,
    d,
    dWrongs: [
      { term: polyExpTerm(dP, k), rule: 'unt-tan-d-product-half' },
      { term: polyExpTerm(polyScale(P, rat(k)), k), rule: 'unt-tan-d-product-half' },
      { term: polyExpTerm(polyScale(dP, rat(k)), k), rule: 'unt-tan-d-product-times' },
      ...(k !== 1 ? [{ term: polyExpTerm(polyAdd(dP, P), k), rule: 'unt-tan-d-chain' }] : []),
    ],
    dHow: `${PRODUCT_HOW} Mit $u = ${ratPolyLatex(P)}$, $u' = ${ratPolyLatex(dP)}$, $v = ${vLatex}$, $v' = ${coefLatex(rat(k))}${vLatex}$: $f'(x) = ${plusLatex(polyExpLatex(dP, k), polyExpLatex(polyScale(P, rat(k)), k))}$. Ausklammern und zusammenfassen: $f'(x) = ${d.latex}$.`,
    dHint: PRODUCT_HINT,
    expr: termExpr(f),
  }
}

// f = a·e^{kx} + m·x + c mit k = ±1 (M13 Schritt 7b): Jede Tangente durch einen Punkt der Geraden y = m·x + c berührt bei
// x₀ = x_P + k, denn f(x₀) + f'(x₀)(x_P − x₀) − (m·x_P + c) = a·e^{kx₀}·(1 + k(x_P − x₀)).
export type ExpLine = { readonly fn: TFn; readonly a: number; readonly k: 1 | -1; readonly m: number; readonly c: number }
export function expLineFn(rng: Rng, level: Level): ExpLine | null {
  const k = rng.pick([1, -1] as const)
  const a = level >= 4 ? rng.pick([1, 2, 3, -1, -2]) : rng.pick([1, 1, 2, -1])
  const m = level >= 4 ? rng.pick([0, 1, -1, 2, -2, 3]) : rng.pick([0, 0, 1, -1])
  const c = rng.pick([0, 1, 2, -1, -2, 3])
  const ak = a * k
  const lin = poly(c, m)
  const linPart = m === 0 && c === 0 ? [] : [{ poly: lin, k: 0 }]
  const mPart = m === 0 ? [] : [{ poly: poly(m), k: 0 }]
  const eL = `${coefLatex(rat(a))}${expLatex(k)}`
  const dE = `${coefLatex(rat(ak))}${expLatex(k)}`
  const withNumber = (head: string, v: number) => (v === 0 ? head : plusLatex(head, `${v}`))
  const f: TTerm = { parts: [{ poly: poly(a), k }, ...linPart], latex: linPart.length === 0 ? eL : plusLatex(eL, ratPolyLatex(lin)) }
  const d: TTerm = { parts: [{ poly: poly(ak), k }, ...mPart], latex: withNumber(dE, m) }
  const kx = k === 1 ? '' : '-'
  const dWrongs: { term: TTerm; rule: string }[] = [
    { term: { parts: [{ poly: poly(0, ak), k, n: -1 }, ...mPart], latex: withNumber(`${ratPolyLatex(poly(0, ak))}\\,e^{${kx}x - 1}`, m) }, rule: 'unt-tan-d-exp-power' },
  ]
  if (k !== 1) dWrongs.push({ term: { parts: [{ poly: poly(a), k }, ...mPart], latex: withNumber(eL, m) }, rule: 'unt-tan-d-chain' })
  if (m !== 0) dWrongs.push({ term: { parts: [{ poly: poly(ak), k }, { poly: poly(0, m), k: 0 }], latex: plusLatex(dE, ratPolyLatex(poly(0, m))) }, rule: 'unt-tan-d-power-exp' })
  if (c !== 0) dWrongs.push({ term: { parts: [{ poly: poly(ak), k }, { poly: poly(m + c), k: 0 }], latex: withNumber(dE, m + c) }, rule: 'unt-tan-d-const' })
  if (dWrongs.length < 2) return null
  const fn = plainFn('efunktion', `e3${k}${m === 0 ? '' : 'm'}${c === 0 ? '' : 'c'}`, {
    f,
    d,
    dWrongs,
    dHow: `Kettenregel: $\\left(e^{kx}\\right)' = k\\,e^{kx}$, die Zahl davor bleibt stehen.${m === 0 ? '' : ` $(${ratPolyLatex(poly(0, m))})' = ${m}$.`}${c === 0 ? '' : ' Die Zahl ohne $x$ fällt weg.'} Zusammen: $f'(x) = ${d.latex}$.`,
    dHint: 'Die Ableitung von $e^{kx}$ ist $k\\,e^{kx}$ (innere Ableitung $k$). Die Zahl ohne $x$ fällt weg.',
    expr: termExpr(f),
  })
  return { fn, a, k, m, c }
}

// f = A·e^{kx}·sin x bzw. cos x: f'(x) = 0 ⇔ tan x = ±1, unendlich viele Stellen
function exp2(rng: Rng): TFn {
  const k = rng.pick([1, -1])
  const g: Trig = rng.pick(['sin', 'cos'])
  const A = rng.pick([1, 2, 3, 4, -1, -2, -3])
  // manchmal eine Zahl dazu (fällt beim Ableiten weg)
  const c0 = rng.pick([0, 0, 0, 1, 2, -1, -3])
  // f' = A e^{kx} (cs · sin x + cc · cos x)
  const cs = g === 'sin' ? k : -1
  const cc = g === 'sin' ? 1 : k
  const trigL = (t: Trig) => `\\${t} x`
  const fLatex = `${coefLatex(rat(A))}${expLatex(k)}${trigL(g)}${c0 === 0 ? '' : c0 > 0 ? ` + ${c0}` : ` - ${-c0}`}`
  const f: TTerm = { parts: [{ poly: poly(A), k, trig: g }, ...(c0 === 0 ? [] : [{ poly: poly(c0), k: 0 }])], latex: fLatex }
  // Klammer mit dem Plus-Glied zuerst; zwei Minus: Minus vor die Klammer
  const inner = (s: number, c: number, Aa: number) => {
    const flip = s < 0 && c < 0
    const [ss, cc2] = flip ? [-s, -c] : [s, c]
    const A2 = flip ? -Aa : Aa
    const first = ss > 0 ? trigL('sin') : trigL('cos')
    const second = ss > 0 ? (cc2 > 0 ? `+ ${trigL('cos')}` : `- ${trigL('cos')}`) : `- ${trigL('sin')}`
    return `${coefLatex(rat(A2))}${expLatex(k)}\\left(${first} ${second}\\right)`
  }
  const term = (s: number, c: number, Aa: number): TTerm => ({ parts: [{ poly: poly(Aa * s), k, trig: 'sin' }, { poly: poly(Aa * c), k, trig: 'cos' }], latex: inner(s, c, Aa) })
  const d = term(cs, cc, A)
  const single = (c: number, t: Trig): TTerm => ({ parts: [{ poly: poly(c), k, trig: t }], latex: `${coefLatex(rat(c))}${expLatex(k)}${trigL(t)}` })
  const gPrime: [Trig, number] = g === 'sin' ? ['cos', 1] : ['sin', -1]
  const dWrongs = [
    { term: single(A * k, g), rule: 'unt-tan-d-product-half' },
    { term: single(A * gPrime[1], gPrime[0]), rule: 'unt-tan-d-product-half' },
    { term: term(g === 'sin' ? k : 1, g === 'sin' ? -1 : k, A), rule: 'unt-tan-d-trig-sign' },
    ...(k !== 1 ? [{ term: term(g === 'sin' ? 1 : -1, 1, A), rule: 'unt-tan-d-chain' }] : []),
    ...(c0 !== 0 ? [{ term: { parts: [...d.parts, { poly: poly(c0), k: 0 }], latex: `${d.latex}${c0 > 0 ? ` + ${c0}` : ` - ${-c0}`}` }, rule: 'unt-tan-d-const' }] : []),
  ]
  // tan x = t: cs·sin x + cc·cos x = 0 ⇔ tan x = −cc/cs
  const t = (-cc / cs) as 1 | -1
  const x0 = (t * Math.PI) / 4
  const h = (xx: number) => A * (cs * Math.sin(xx) + cc * Math.cos(xx))
  const firstArt = h(x0 - 0.3) > 0 && h(x0 + 0.3) < 0 ? 'hoch' : 'tief'
  const innerLatex = d.latex.slice(d.latex.indexOf('\\left(') + 6, d.latex.lastIndexOf('\\right)'))
  return {
    family: 'efunktion',
    shape: `e2${g}${k}${c0 === 0 ? '' : 'c'}`,
    f,
    d,
    dWrongs,
    dHow: `Produktregel $(u \\cdot v)' = u' \\cdot v + u \\cdot v'$ mit $u = ${coefLatex(rat(A))}${expLatex(k)}$, $u' = ${coefLatex(rat(A * k))}${expLatex(k)}$ (Kettenregel) und $v = ${trigL(g)}$. Dazu $(\\sin x)' = \\cos x$ und $(\\cos x)' = -\\sin x$.${c0 === 0 ? '' : ' Die Zahl ohne $x$ fällt weg.'} Ausklammern: $f'(x) = ${d.latex}$.`,
    dHint: 'Produktregel mit $u = e^{kx}$ und $v$ = Winkelfunktion. Achtung: $(\\cos x)\' = -\\sin x$.',
    crit: null,
    periodic: { t, firstArt, trigEq: innerLatex, divided: `\\tan x = ${t}` },
    solve: `$${expLatex(k)}$ ist nie $0$. Also $${innerLatex} = 0$. Teilen durch $\\cos x$ (wo $\\cos x = 0$ ist, wäre $\\sin x = \\pm 1$, keine Lösung): $\\tan x = ${t}$. Der Tangens hat die Periode $\\pi$, also $x_n = ${t > 0 ? '' : '-'}\\frac{\\pi}{4} + n\\pi$ mit $n \\in \\mathbb{Z}$.`,
    solveWrongs: [],
    x0s: [0],
    expr: termExpr(f),
  }
}

// ---------------------------------------------------------------- Auswahl je Stufe

// Formen je Familie und Stufe mit Gewicht; „stelle“: nur Tangente an einer Stelle, „waagrecht“: nur waagrechte Tangenten
export type ShapeId = PolyPattern | 'q1' | 'q2' | 'q3' | 'e0' | 'e1' | 'e2'
export const TANGENT_SHAPES: Readonly<Record<Level, Readonly<Record<TangentFamily, readonly (readonly [ShapeId, number])[]>>>> = {
  1: { polynome: [['p2', 2], ['p3', 2]], gebrochen: [['q1', 1]], efunktion: [['e0', 2], ['e1', 1]] },
  2: { polynome: [['p3', 3], ['p4e', 1], ['p2', 1]], gebrochen: [['q1', 1], ['q2', 2]], efunktion: [['e1', 3], ['e0', 1]] },
  3: { polynome: [['p3', 2], ['p4e', 1], ['p4s', 2], ['p4t', 1]], gebrochen: [['q2', 2], ['q3', 2], ['q1', 1]], efunktion: [['e1', 1]] },
  4: { polynome: [['p4s', 2], ['p4t', 2], ['p3d', 1], ['p3', 1]], gebrochen: [['q2', 2], ['q3', 2]], efunktion: [['e1', 2], ['e2', 1]] },
  5: { polynome: [['p5', 2], ['p5s', 2], ['p4s', 1], ['p4t', 1], ['p3d', 1]], gebrochen: [['q2', 1], ['q3', 1]], efunktion: [['e2', 2], ['e1', 2]] },
}

export function buildShape(rng: Rng, level: Level, shape: ShapeId): TFn | null {
  switch (shape) {
    case 'q1':
      return quot1(rng)
    case 'q2':
      return quot2(rng, level)
    case 'q3':
      return quot3(rng, level)
    case 'e0':
      return exp0(rng)
    case 'e1':
      return exp1(rng, level)
    case 'e2':
      return exp2(rng)
    default:
      return polyFn(rng, level, shape)
  }
}

// a + b als LaTeX, ohne „+ -“
export const plusLatex = (a: string, b: string): string => (b.startsWith('-') ? `${a} - ${b.slice(1)}` : `${a} + ${b}`)

// Liste als Text: „a“, „a und b“, „a, b und c“
export const listText = (parts: readonly string[]): string => (parts.length <= 1 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} und ${parts.at(-1)}`)

