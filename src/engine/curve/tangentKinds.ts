import type { GraphFigure } from '../analysis/graph.ts'
import { type Poly, coef, poly, polyAdd, polyAt, polyDeg, polyMul, polyRoots, polyScale, polySub } from '../analysis/signChart.ts'
import type { GuidedStep } from '../guided/types.ts'
import type { Rng } from '../random/rng.ts'
import { type Rational, ONE, ZERO, isInteger, isZero, rat, ratAdd, ratDiv, ratEq, ratMul, ratNeg, ratSign, ratSub, ratToNumber } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { ratPolyLatex } from './asymptote.ts'
import { CURVE_CARD } from './curveErrorRules.ts'
import { ratLatex } from './rationalFn.ts'
import {
  type EVal,
  type FnBasics,
  type TFn,
  type TTerm,
  type TangentFamily,
  allInteger,
  buildShape,
  coefLatex,
  differentiate,
  evAdd,
  evEq,
  evIsZero,
  evLatex,
  evNumber,
  evOf,
  evRational,
  evScale,
  evSub,
  expLatex,
  expLineFn,
  factoredLatex,
  integrate,
  lcm,
  lineLatex,
  linLatex,
  listText,
  maxNum,
  pickDistinct,
  plainFn,
  plusLatex,
  polyBasics,
  polyExpBasics,
  polyFromRoots,
  solveForP,
  termExact,
  termExpr,
  termValue,
} from './tangentFns.ts'
import { type TangentLine, type TangentPoint, tangentGraph } from './tangentGraph.ts'
import { type Wrong, choiceStep, derivStep, equationStep, evOk, interceptOf, linX, math, paren, sameSet, sameTerm, vietaWrong, xsText } from './tangentSteps.ts'

// Weitere Arten der Frage „Tangenten“ (M13 Schritt 7b, docs/PLAN-M13.md „Weitere Tangenten: so gebaut“), ab Stufe 3:
// - „durch“: Tangente durch einen Punkt P außerhalb des Graphen. Die Berührstelle x₀ ist unbekannt: P in die Tangente an der
//   Stelle x₀ einsetzen, die Gleichung nach x₀ lösen (Parabel und Hyperbel: zwei Lösungen; a·e^{kx} + m·x + c mit P auf der
//   Asymptote y = m·x + c: eine Lösung), dann die Tangenten. Seit dem Nachtrag Tangenten (17.12.2026, aus der GitHub-Fassung):
//   auch kubische Polynome und (a·x² + b·x + c)·e^{kx} mit P auf der x-Achse; die Gleichung hat dann den Grad 3, eine ganze
//   Lösung, der Rest nach der Polynomdivision hat keine Nullstelle.
// - „parameter“: f mit einem Parameter a; a so wählen, dass die Tangente an einer festen Stelle durch einen Punkt Q geht.
// - „parallel“: Stellen, an denen die Graphen von f und g parallele Tangenten haben (f' = g'), und die beiden Tangenten an der
//   größten Stelle; bei gebrochen-rationalen Funktionen ist g eine Gerade.
// Jede Aufgabe wird rückwärts gebaut (erst die Lösung, dann P, Q oder g), alle Werte sind exakt; falsche Antworten kommen aus
// den typischen Fehlern (curveErrorRules.ts) an genau dieser Stelle.

export type MoreKind = 'durch' | 'parameter' | 'parallel'

// ab welcher Stufe es die Art mit dieser Funktion gibt
const FROM_LEVEL: Readonly<Record<MoreKind, Readonly<Record<TangentFamily, Level>>>> = {
  durch: { polynome: 3, gebrochen: 3, efunktion: 3 },
  parameter: { polynome: 3, gebrochen: 3, efunktion: 3 },
  parallel: { polynome: 3, gebrochen: 4, efunktion: 4 },
}
export const hasMoreKind = (level: Level, family: TangentFamily, kind: MoreKind): boolean => level >= FROM_LEVEL[kind][family]

export type MoreTask = {
  readonly instruction: string
  readonly steps: readonly GuidedStep[]
  readonly functionLatex: string
  readonly resultLatex: string
  readonly resultGraph: GraphFigure
  readonly ruleHint: { readonly short: string; readonly detailed: string }
  readonly fn: TFn
  readonly x0: number | null
  readonly pattern: string
  // nur für die Tests: zweite Funktion, Punkt P bzw. Q, Parameter, Berührstellen bzw. Stellen gleicher Steigung
  readonly g?: TFn
  readonly point?: { readonly x: number; readonly y: Rational }
  readonly param?: Rational
  readonly touch?: readonly number[]
}

const sign = (x: number) => (x > 0 ? 'p' : x < 0 ? 'm' : '0')
export const toX0 = (latex: string) => latex.replace(/x/g, 'x_0')
const num = (r: Rational) => ratToNumber(r)
const bigAbs = (v: bigint) => (v < 0n ? -v : v)
const gcdBig = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcdBig(b, a % b))

// ganze Zahlen ohne gemeinsamen Teiler, führende Zahl positiv
function normalized(p: Poly): Poly {
  const l = p.reduce((m, c) => lcm(m, c.d), 1n)
  const ints = p.map((c) => (c.n * l) / c.d)
  const g = ints.reduce((a, b) => gcdBig(a, bigAbs(b)), 0n) || 1n
  const s = (ints.at(-1) ?? 1n) < 0n ? -1n : 1n
  return poly(...ints.map((v) => rat((v * s) / g)))
}

// verschiedene ganze Nullstellen (aufsteigend); null, wenn eine nicht ganz ist oder doppelt
function intRoots(p: Poly): number[] | null {
  const r = polyRoots(p)
  if (!r || r.double || !r.roots.every(isInteger)) return null
  return r.roots.map((v) => Number(v.n))
}

// p : (x − r), wenn r eine Nullstelle ist (Horner-Schema)
function divLinear(p: Poly, r: number): Poly {
  const n = polyDeg(p)
  const q: Rational[] = new Array<Rational>(n)
  let carry = ZERO
  for (let k = n; k >= 1; k--) {
    carry = ratAdd(p[k], ratMul(carry, rat(r)))
    q[k - 1] = carry
  }
  return poly(...q)
}
// ganze Nullstellen zwischen −12 und 12 (mit Vielfachheit) und der Rest nach dem Abdividieren
function splitIntRoots(p: Poly): { roots: number[]; rest: Poly } {
  let rest = p
  const roots: number[] = []
  for (let r = -12; r <= 12; r++)
    while (polyDeg(rest) >= 1 && isZero(polyAt(rest, rat(r)))) {
      rest = divLinear(rest, r)
      roots.push(r)
    }
  return { roots, rest }
}
const discOf = (q: Poly) => ratSub(ratMul(q[1], q[1]), ratMul(rat(4), ratMul(q[2], q[0])))
// alle reellen Nullstellen (verschieden, aufsteigend), wenn sie rational sind, mit Nenner bis 4 und Betrag bis 12; sonst null
function smallRationalRoots(p: Poly): Rational[] | null {
  if (polyDeg(p) < 1) return null
  const { roots, rest } = splitIntRoots(p)
  const more = polyDeg(rest) <= 2 ? polyRoots(rest) : null
  if (!more) return null
  const all = [...new Set(roots)].map((v) => rat(v))
  for (const r of more.roots) if (!all.some((v) => ratEq(v, r))) all.push(r)
  if (all.length === 0 || all.some((v) => v.d > 4n || Math.abs(num(v)) > 12)) return null
  return all.sort((u, v) => num(u) - num(v))
}

type RootWrong = { readonly xs: readonly Rational[]; readonly rule: string }

// typische falsche Lösungsmengen: Vorzeichen, eine vergessen, x = 0 verloren, falsch zerlegt (Vieta)
function commonRootWrongs(rng: Rng, roots: readonly number[]): RootWrong[] {
  const xs = roots.map((v) => rat(v))
  const out: RootWrong[] = [{ xs: xs.map(ratNeg), rule: 'unt-root-sign' }]
  if (roots.length >= 2) {
    const drop = roots.find((v) => v !== 0) ?? roots[0]
    out.push({ xs: xs.filter((v) => Number(v.n) !== drop), rule: 'unt-tan-root-missing' })
  }
  if (roots.length >= 2 && roots.includes(0)) out.push({ xs: xs.filter((v) => !isZero(v)), rule: 'unt-x-lost' })
  const vieta = roots.length === 2 ? vietaWrong(rng, roots[0], roots[1]) : null
  if (vieta) out.push({ xs: vieta, rule: 'unt-vieta-pair' })
  return out
}

function rootStep(rng: Rng, s: { id: string; title: string; question: string; roots: readonly number[]; name: string; wrongs: readonly RootWrong[]; hint: string; how: string; card: string }): GuidedStep {
  const xs = s.roots.map((v) => rat(v))
  const wrongs: Wrong[] = s.wrongs.filter((w) => w.xs.length > 0 && !sameSet(w.xs, xs)).map((w) => ({ content: xsText(w.xs, s.name), rule: w.rule }))
  return choiceStep(rng, {
    id: s.id,
    title: s.title,
    question: s.question,
    correct: xsText(xs, s.name),
    wrongs,
    hint: s.hint,
    explanation: { detailed: s.how, short: s.hint },
    established: [s.roots.map((v) => `${s.name} = ${v}`).join(',\\quad ')],
    card: s.card,
  })
}

export type Line = { readonly x0: number; readonly y0: EVal; readonly m: EVal; readonly b: EVal }
export function tangentAt(fn: TFn, x0: number): Line | null {
  const y0 = termExact(fn.f, x0)
  const m = termExact(fn.d, x0)
  if (!evOk(y0) || !evOk(m)) return null
  const b = interceptOf(x0, y0, m)
  return evOk(b) ? { x0, y0, m, b } : null
}
export const linesText = (names: readonly string[], ls: readonly { m: EVal; b: EVal }[]) => listText(ls.map((l, i) => `$${names[i]}(x) = ${lineLatex(l.m, l.b)}$`))
// Antwort „Tangenten an f und g an derselben Stelle“ (parallele Tangenten; seit 7c auch für die Folgefehler der Klausuraufgabe)
export const pairText = (lf: { m: EVal; b: EVal }, lg: { m: EVal; b: EVal }) => `$t_f(x) = ${lineLatex(lf.m, lf.b)}$ und $t_g(x) = ${lineLatex(lg.m, lg.b)}$`
// dieselben Tangenten mit typischen Fehlern: (x + x₀), f(x₀) als Achsenabschnitt, Höhe und Steigung vertauscht
function lineWrongs(names: readonly string[], ls: readonly Line[]): Wrong[] {
  const out: Wrong[] = []
  if (ls.some((l) => l.x0 !== 0)) {
    out.push({ content: linesText(names, ls.map((l) => ({ m: l.m, b: evAdd(l.y0, evScale(l.m, rat(l.x0))) }))), rule: 'unt-tan-eq-sign' })
    out.push({ content: linesText(names, ls.map((l) => ({ m: l.m, b: l.y0 }))), rule: 'unt-tan-eq-intercept' })
  }
  if (ls.some((l) => !evEq(l.y0, l.m))) out.push({ content: linesText(names, ls.map((l) => ({ m: l.y0, b: evSub(l.m, evScale(l.y0, rat(l.x0))) }))), rule: 'unt-tan-swap' })
  return out
}
const lineHow = (names: readonly string[], ls: readonly Line[]) =>
  ls.map((l, i) => `$${names[i]}$: $f(${l.x0}) = ${evLatex(l.y0)}$, $f'(${l.x0}) = ${evLatex(l.m)}$, also $${names[i]}(x) = ${lineLatex(l.m, l.b)}$.`).join(' ')

// ---------------------------------------------------------------- Tangente durch einen Punkt außerhalb

type DurchSpec = {
  readonly fn: TFn
  readonly xP: number
  readonly yP: Rational
  readonly roots: readonly number[]
  // Gleichung für x₀ zusammengefasst (LaTeX) und der Weg zur Lösung
  readonly simplified: string
  readonly how: string
  readonly hint: string
  readonly rootWrongs: readonly RootWrong[]
}

// f = N/D, f' = Z/D²: y_P = f'(x₀)(x_P − x₀) + f(x₀), mal D(x₀)²: N·D + Z·(x_P − x₀) − y_P·D² = 0. Mit den Fehlern: plus
// (x_P + x₀), flip (x₀ − x_P). Bei P(x)·e^{kx} ist N = P, D = 1, Z = P' + k·P (durch e^{kx₀} geteilt, nur mit y_P = 0).
type Bracket = 'minus' | 'plus' | 'flip'
function touchPoly(N: Poly, D: Poly, Z: Poly, xP: number, yP: Rational, bracket: Bracket = 'minus'): Poly {
  const fac = bracket === 'flip' ? poly(-xP, 1) : poly(xP, bracket === 'plus' ? 1 : -1)
  return polySub(polyAdd(polyMul(N, D), polyMul(Z, fac)), polyScale(polyMul(D, D), yP))
}
// Lösungen der Gleichung mit einem typischen Fehler in der Klammer, wenn sie klein und rational sind
function bracketWrongs(N: Poly, D: Poly, Z: Poly, xP: number, yP: Rational): RootWrong[] {
  const out: RootWrong[] = []
  for (const [bracket, rule] of [['plus', 'unt-tan-eq-sign'], ['flip', 'unt-tan-p-order']] as const) {
    const xs = smallRationalRoots(normalized(touchPoly(N, D, Z, xP, yP, bracket)))
    if (xs) out.push({ xs, rule })
  }
  return out
}

function polyDurch(rng: Rng, fn: TFn, N: Poly, D: Poly, Z: Poly, xP: number, yP: Rational, rational: boolean): DurchSpec | null {
  const E = normalized(touchPoly(N, D, Z, xP, yP))
  const roots = intRoots(E)
  if (!roots || roots.length !== 2 || roots.some((v) => Math.abs(v) > 6)) return null
  const simplified = `${toX0(ratPolyLatex(E))} = 0`
  const rootWrongs: RootWrong[] = [...commonRootWrongs(rng, roots), { xs: [rat(xP)], rule: 'unt-tan-point-p' }, ...bracketWrongs(N, D, Z, xP, yP)]
  const start = rational ? `Mit $${toX0(D.length > 1 && !isZero(D[0]) ? `(${linLatex(-num(D[0]))})^{2}` : 'x^{2}')}$ malnehmen (der Nenner fällt weg), ausmultiplizieren` : 'Ausmultiplizieren'
  return {
    fn,
    xP,
    yP,
    roots,
    simplified,
    how: `${start} und alles auf eine Seite bringen: $${simplified}$. Zerlegen (oder $pq$-Formel): $${toX0(factoredLatex(ONE, roots))} = 0$, also ${xsText(roots.map((v) => rat(v)), 'x_0')}.`,
    hint: rational ? 'Mit dem Quadrat des Nenners malnehmen, ausmultiplizieren, zusammenfassen; dann zerlegen oder die $pq$-Formel.' : 'Ausmultiplizieren, alles auf eine Seite, zusammenfassen; dann zerlegen oder die $pq$-Formel.',
    rootWrongs,
  }
}

// Parabel: x₀ = x_P ± s, dazu y_P = f(x_P) − A·s² mit der Zahl A vor x²
function durchParabola(rng: Rng, level: Level): DurchSpec | null {
  const fn = buildShape(rng, level, 'p2')
  if (!fn?.polyF) return null
  const f = fn.polyF
  const xP = rng.int(-3, 3)
  const s = rng.int(1, level >= 4 ? 3 : 2)
  const yP = ratSub(polyAt(f, rat(xP)), ratMul(coef(f, 2), rat(s * s)))
  if (!isInteger(yP) || Math.abs(num(yP)) > 30) return null
  return polyDurch(rng, fn, f, poly(1), differentiate(f), xP, yP, false)
}

// Hyperbel (a·x + b)/(x − r): P so gesucht, dass beide Berührstellen ganz sind
function durchHyperbola(rng: Rng, level: Level): DurchSpec | null {
  const fn = buildShape(rng, level, 'q1')
  if (!fn?.f.den) return null
  const [N, D, Z] = [fn.f.parts[0].poly, fn.f.den.poly, fn.d.parts[0].poly]
  const r = -num(D[0])
  const found: DurchSpec[] = []
  for (let xP = -4; xP <= 5; xP++) {
    if (xP === r) continue
    const fx = evRational(termExact(fn.f, xP) ?? [])
    for (let y = -8; y <= 8; y++) {
      // nicht auf dem Graphen, nicht auf der waagrechten Asymptote (dann gibt es nur eine Lösung)
      if ((fx && ratEq(fx, rat(y))) || ratEq(rat(y), coef(N, 1))) continue
      const spec = polyDurch(rng, fn, N, D, Z, xP, rat(y), true)
      if (spec) found.push(spec)
    }
  }
  return found.length > 0 ? rng.pick(found) : null
}

// a·e^{kx} + m·x + c, P auf der Geraden y = m·x + c: genau eine Berührstelle x₀ = x_P + k
function durchExp(rng: Rng, level: Level): DurchSpec | null {
  const e = expLineFn(rng, level)
  if (!e) return null
  const { fn, a, k, m, c } = e
  const xP = rng.int(-2, 2)
  const x1 = xP + k
  if (x1 === 0 || Math.abs(x1) > 2) return null
  const L = poly(1 + k * xP, -k)
  const ex = toX0(expLatex(k))
  const simplified = `${coefLatex(rat(a))}${ex}\\left(${toX0(ratPolyLatex(L))}\\right) = 0`
  return {
    fn,
    xP,
    yP: rat(m * xP + c),
    roots: [x1],
    simplified,
    how: `Ausmultiplizieren: Die Glieder ohne $e$ heben sich weg, weil $P$ auf der Asymptote $y = ${lineLatex(evOf(rat(m)), evOf(rat(c)))}$ liegt. Es bleibt $${simplified}$. Weil $${ex}$ nie $0$ ist, muss die Klammer $0$ sein: $x_0 = ${x1}$.`,
    hint: 'Ausmultiplizieren und zusammenfassen: Die Glieder ohne $e$ heben sich weg. $e^{kx_0}$ ist nie $0$, also muss der andere Faktor $0$ sein.',
    rootWrongs: [
      { xs: [rat(-x1)], rule: 'unt-root-sign' },
      { xs: [ZERO, rat(x1)].sort((u, v) => num(u) - num(v)), rule: 'unt-tan-exp-zero' },
      { xs: [rat(xP)], rule: 'unt-tan-point-p' },
    ],
  }
}

// Gleichung dritten Grades für x₀ (Nachtrag Tangenten): genau eine ganze Lösung u, der Rest nach der Polynomdivision ist
// quadratisch ohne Nullstelle; also genau eine Tangente durch P
function oneRootDurch(fn: TFn, N: Poly, Z: Poly, xP: number, yP: Rational, exp: number | null): DurchSpec | null {
  const E = normalized(touchPoly(N, poly(1), Z, xP, yP))
  if (polyDeg(E) !== 3 || maxNum(E) > 60) return null
  const { roots, rest } = splitIntRoots(E)
  if (roots.length !== 1 || polyDeg(rest) !== 2 || ratSign(discOf(rest)) >= 0 || Math.abs(roots[0]) > 4) return null
  const u = roots[0]
  const simplified = `${toX0(ratPolyLatex(E))} = 0`
  const factored = `${toX0(factoredLatex(ONE, [u]))}\\left(${toX0(ratPolyLatex(rest))}\\right) = 0`
  const guess = u === 0 ? '$x_0$ ausklammern' : `Eine Lösung raten (ein Teiler der Zahl ohne $x_0$): $x_0 = ${u}$. Polynomdivision durch $${toX0(linLatex(u))}$`
  const start = `${exp === null ? 'Ausmultiplizieren' : `Durch $${toX0(expLatex(exp))}$ teilen (das ist nie $0$), ausmultiplizieren`}, alles auf eine Seite bringen und zusammenfassen (wenn nötig mit einer Zahl malnehmen)`
  const rootWrongs: RootWrong[] = [
    { xs: [rat(-u)], rule: 'unt-root-sign' },
    { xs: [rat(xP)], rule: 'unt-tan-point-p' },
    ...(exp !== null && u !== 0 ? [{ xs: [ZERO, rat(u)].sort((a, b) => num(a) - num(b)), rule: 'unt-tan-exp-zero' }] : []),
    ...bracketWrongs(N, poly(1), Z, xP, yP),
  ]
  return {
    fn,
    xP,
    yP,
    roots: [u],
    simplified,
    how: `${start}: $${simplified}$. ${guess}: $${factored}$. Der zweite Faktor hat keine Nullstelle (Diskriminante $${ratLatex(discOf(rest))} < 0$), also nur $x_0 = ${u}$.`,
    hint: `${exp === null ? 'Ausmultiplizieren' : 'Durch $e^{kx_0}$ teilen, ausmultiplizieren'}, alles auf eine Seite: Die Gleichung hat den Grad $3$. Eine Lösung raten (Teiler der Zahl ohne $x_0$), dann Polynomdivision; prüfe, ob der Rest noch Nullstellen hat.`,
    rootWrongs,
  }
}

// kubisches Polynom: P auf der Tangente an einer ganzen Stelle u, die Gleichung für x₀ hat nur die Lösung u
function durchCubic(rng: Rng, level: Level): DurchSpec | null {
  const f = poly(rng.int(-4, 4), rng.int(-4, 4), rng.int(-3, 3), rng.pick(level >= 5 ? [1, -1, 2, -2] : [1, -1]))
  const fn = plainFn('polynome', 'd3', polyBasics(f))
  const fd = differentiate(f)
  const [u, xP] = [rng.int(-3, 3), rng.int(-3, 3)]
  if (u === xP) return null
  const yP = ratAdd(polyAt(f, rat(u)), ratMul(polyAt(fd, rat(u)), rat(xP - u)))
  if (Math.abs(num(yP)) > 30 || ratEq(polyAt(f, rat(xP)), yP)) return null
  const spec = oneRootDurch(fn, f, fd, xP, yP, null)
  return spec && spec.roots[0] === u ? spec : null
}

// (a·x² + b·x + c)·e^{kx} mit P auf der x-Achse: durch e^{kx₀} geteilt bleibt eine Gleichung dritten Grades
function durchPolyExp(rng: Rng, level: Level): DurchSpec | null {
  const k = level >= 5 ? rng.pick([1, -1, 2, -2]) : rng.pick([1, -1])
  const Q = poly(rng.int(-3, 3), rng.int(-3, 3), rng.pick([1, -1]))
  const xP = rng.int(-3, 3)
  // P liegt nicht auf dem Graphen
  if (isZero(polyAt(Q, rat(xP))) || polyDeg(Q) !== 2) return null
  const fn = plainFn('efunktion', `d2e${k}`, polyExpBasics(Q, k))
  return oneRootDurch(fn, Q, polyAdd(differentiate(Q), polyScale(Q, rat(k))), xP, ZERO, k)
}

// Ansatz „P in die Tangente an der Stelle x₀ eingesetzt“: y_P = slope · (x_P ∓ x₀) + height (slope, height in x₀; seit 7c auch für den
// Folgefehler der Klausuraufgabe mit der eigenen Ableitung)
export function durchEquation(xP: number, yP: Rational, slope: string, plus: boolean, height: string): string {
  const diff = `\\left(${xP === 0 ? (plus ? '' : '-') : `${xP} ${plus ? '+' : '-'} `}x_0\\right)`
  return math(`${ratLatex(yP)} = ${plusLatex(`${factorParen(slope)}${diff}`, height)}`)
}

// Faktor vor einer Klammer: eingeklammert nur bei einer Summe auf oberster Ebene oder einem Minus vorn, nicht um
// „(…)\,e^{x_0}“ oder einen Bruch (Nachtrag Tangenten; vorher stand dort „((…)e^{x_0})(x_P − x_0)“)
export function factorParen(l: string): string {
  let depth = 0
  for (let i = 0; i < l.length; i++) {
    const ch = l[i]
    if (ch === '{' || ch === '(') depth++
    else if (ch === '}' || ch === ')') depth--
    else if (depth === 0 && i > 0 && (l.startsWith(' + ', i) || l.startsWith(' - ', i))) return `\\left(${l}\\right)`
  }
  return l.startsWith('-') ? `\\left(${l}\\right)` : l
}

function buildDurch(rng: Rng, spec: DurchSpec): MoreTask | null {
  const { fn, xP, yP, roots } = spec
  const touches: Line[] = []
  for (const x0 of roots) {
    const l = tangentAt(fn, x0)
    if (!l) return null
    touches.push(l)
  }
  const yl = ratLatex(yP)
  const Y = num(yP)
  const fX = toX0(fn.f.latex)
  const dX = toX0(fn.d.latex)
  const eq = (slope: string, plus: boolean, height: string) => durchEquation(xP, yP, slope, plus, height)
  const correctEq = eq(dX, false, fX)
  // falsche Ansätze nur, wenn sie an einer Berührstelle nicht stimmen (sonst führten sie zur richtigen Lösung)
  const F = (x: number) => termValue(fn.f, x)
  const Dv = (x: number) => termValue(fn.d, x)
  const differs = (h: (x: number) => number) => roots.some((x) => Math.abs(h(x)) > 1e-7 * Math.max(1, Math.abs(Y)))
  const ansatzWrongs: Wrong[] = []
  if (differs((x) => F(x) + Dv(x) * (xP + x) - Y)) ansatzWrongs.push({ content: eq(dX, true, fX), rule: 'unt-tan-eq-sign' })
  if (differs((x) => Dv(x) + F(x) * (xP - x) - Y)) ansatzWrongs.push({ content: eq(fX, false, dX), rule: 'unt-tan-swap' })
  if (differs((x) => F(x) * (xP - x) + F(x) - Y)) ansatzWrongs.push({ content: eq(fX, false, fX), rule: 'unt-tan-no-prime' })
  if (differs((x) => F(x) - Y)) ansatzWrongs.push({ content: math(`${yl} = ${fX}`), rule: 'unt-tan-point-graph' })
  // Nachtrag Tangenten: Klammer (x₀ − x_P) und x_P, y_P vertauscht (nur mit ganzem y_P, sonst stünde ein Bruch in der Klammer)
  const bracketed = (lhs: string, inner: string) => math(`${lhs} = ${plusLatex(`${factorParen(dX)}\\left(${inner}\\right)`, fX)}`)
  if (differs((x) => F(x) + Dv(x) * (x - xP) - Y)) ansatzWrongs.push({ content: bracketed(yl, xP === 0 ? 'x_0' : `x_0 ${xP > 0 ? '-' : '+'} ${Math.abs(xP)}`), rule: 'unt-tan-p-order' })
  if (isInteger(yP) && Y !== xP && differs((x) => F(x) + Dv(x) * (Y - x) - xP))
    ansatzWrongs.push({ content: bracketed(`${xP}`, Y === 0 ? '-x_0' : `${Y} - x_0`), rule: 'unt-tan-p-xy' })
  ansatzWrongs.push({ content: math(`t(x) = f'(${xP})\\,${xP === 0 ? 'x' : `(${linX(xP)})`} + f(${xP})`), rule: 'unt-tan-point-p' })
  const ansatz = choiceStep(rng, {
    id: 'ansatz',
    title: 'Punkt in die Tangente einsetzen',
    question: 'Die Berührstelle $x_0$ ist unbekannt. Welche Gleichung muss $x_0$ erfüllen, damit die Tangente an der Stelle $x_0$ durch $P$ geht?',
    correct: correctEq,
    wrongs: ansatzWrongs,
    hint: 'Schreibe die Tangente an einer unbekannten Stelle $x_0$ auf: $t(x) = f\'(x_0)\\,(x - x_0) + f(x_0)$. Sie geht durch $P$, wenn $t(x_P) = y_P$ ist.',
    explanation: {
      detailed: `Tangente an der Stelle $x_0$: $t(x) = f'(x_0)\\,(x - x_0) + f(x_0)$. $P$ liegt auf ihr, wenn $t(${xP}) = ${yl}$ ist. Mit $f(x_0) = ${fX}$ und $f'(x_0) = ${dX}$: ${correctEq}.`,
      short: '$y_P = f\'(x_0)\\,(x_P - x_0) + f(x_0)$.',
    },
    established: [correctEq.slice(1, -1)],
    card: CURVE_CARD.tanDurch,
  })
  const solve = rootStep(rng, {
    id: 'beruehrstellen',
    title: 'Berührstellen',
    question: 'Löse die Gleichung. An welchen Stellen berühren die Tangenten durch $P$ den Graphen?',
    roots,
    name: 'x_0',
    wrongs: spec.rootWrongs,
    hint: spec.hint,
    how: spec.how,
    card: CURVE_CARD.tanDurch,
  })
  const names = touches.length === 1 ? ['t'] : touches.map((_, i) => `t_${i + 1}`)
  const wrongs = lineWrongs(names, touches)
  const atP = tangentAt(fn, xP)
  if (atP) wrongs.push({ content: math(`t(x) = ${lineLatex(atP.m, atP.b)}`), rule: 'unt-tan-point-p' })
  // Nachtrag Tangenten: Gerade durch P mit der Steigung f'(x_P); nur eine der Tangenten
  const mP = termExact(fn.d, xP)
  if (evOk(mP) && !evIsZero(mP)) {
    const b = evSub(evOf(yP), evScale(mP, rat(xP)))
    if (evOk(b) && !touches.some((l) => evEq(l.m, mP) && evEq(l.b, b))) wrongs.push({ content: math(`t(x) = ${lineLatex(mP, b)}`), rule: 'unt-tan-p-slope' })
  }
  if (touches.length >= 2) {
    const one = touches[rng.int(0, touches.length - 1)]
    wrongs.push({ content: math(`t(x) = ${lineLatex(one.m, one.b)}`), rule: 'unt-tan-p-one' })
  }
  const lines = choiceStep(rng, {
    id: 'tangenten',
    title: touches.length === 2 ? 'Die beiden Tangenten' : 'Die Tangente',
    question: touches.length === 2 ? 'Wie lauten die Gleichungen der beiden Tangenten durch $P$?' : 'Wie lautet die Gleichung der Tangente durch $P$?',
    correct: linesText(names, touches),
    wrongs,
    hint: 'Für jede Berührstelle $x_0$: Höhe $f(x_0)$ und Steigung $f\'(x_0)$, dann $t(x) = f\'(x_0)\\,(x - x_0) + f(x_0)$.',
    explanation: { detailed: `${lineHow(names, touches)} Probe: ${touches.length === 2 ? 'Beide gehen' : 'Sie geht'} durch $P$, z. B. $${names[0]}(${xP}) = ${yl}$.`, short: 'Je Berührstelle: $t(x) = f\'(x_0)\\,(x - x_0) + f(x_0)$.' },
    established: touches.map((l, i) => `${names[i]}(x) = ${lineLatex(l.m, l.b)}`),
    card: CURVE_CARD.tanDurch,
  })
  const steps = [derivStep(rng, fn), ansatz, solve, lines]
  // hit: Nummer der Lösung beim Ziehen der Berührstelle (M13 Schritt 7d); B und die Tangente erscheinen dort erst, wenn gefunden
  const points: TangentPoint[] = [...touches.map((l, i) => ({ x: l.x0, y: evNumber(l.y0), label: touches.length === 1 ? 'B' : `B_${i + 1}`, hit: i })), { x: xP, y: Y, label: 'P', color: 'b' as const }]
  const graphLines: TangentLine[] = touches.map((l, i) => ({ m: evNumber(l.m), b: evNumber(l.b), label: names[i], hit: i }))
  const mistake = atP
    ? { line: { m: evNumber(atP.m), b: evNumber(atP.b) }, caption: `Rot: die Tangente an der Stelle $x_P = ${xP}$. Sie berührt den Graphen in $\\left(${xP} \\mid ${evLatex(atP.y0)}\\right)$, geht aber nicht durch $P$.` }
    : undefined
  const caption = touches.length === 2 ? 'Von $P$ aus gibt es zwei Tangenten an den Graphen; sie berühren ihn in $B_1$ und $B_2$.' : 'Von $P$ aus gibt es genau eine Tangente an den Graphen; sie berührt ihn in $B$.'
  const stellen = listText(touches.map((l) => `$x_0 = ${l.x0}$`))
  const sweep = {
    point: [xP, Y] as const,
    pointName: 'P',
    hits: touches.map((l, i) => ({ x0: l.x0, name: names[i], text: `Berührstelle $x_0 = ${l.x0}$: Die Tangente geht durch $P$, das ist $${names[i]}(x) = ${lineLatex(l.m, l.b)}$.` })),
    intro: 'Zieh die Berührstelle $x_0$ mit dem Regler: Die Tangente an dieser Stelle dreht sich mit. Wo geht sie durch $P$?',
    done: `Gefunden: Nur an ${touches.length === 2 ? `den Stellen ${stellen}` : `der Stelle ${stellen}`} geht die Tangente durch $P$, überall sonst an $P$ vorbei.`,
  }
  return {
    instruction: `Vom Punkt $P\\left(${xP} \\mid ${yl}\\right)$ aus, der nicht auf dem Graphen liegt, sollen Tangenten an den Graphen von $f$ gelegt werden. Bestimme die Berührstellen und die Tangentengleichungen.`,
    steps,
    functionLatex: `f(x) = ${fn.f.latex}`,
    resultLatex: `\\begin{gathered}${[`f'(x) = ${fn.d.latex}`, spec.simplified, roots.map((v) => `x_0 = ${v}`).join(',\\quad '), ...touches.map((l, i) => `${names[i]}(x) = ${lineLatex(l.m, l.b)}`)].join(' \\\\ ')}\\end{gathered}`,
    resultGraph: tangentGraph(fn, graphLines, points, caption, mistake, undefined, undefined, sweep),
    ruleHint: {
      short: 'Tangente durch $P$: $y_P = f\'(x_0)\\,(x_P - x_0) + f(x_0)$ nach $x_0$ lösen.',
      detailed: 'Die Berührstelle $x_0$ ist unbekannt. Schreibe die Tangente an der Stelle $x_0$ allgemein auf und setze $P$ ein: $y_P = f\'(x_0)\\,(x_P - x_0) + f(x_0)$. Löse diese Gleichung nach $x_0$ (oft zwei Lösungen) und stelle für jede Lösung die Tangente auf.',
    },
    fn,
    x0: null,
    pattern: `${roots.length}${sign(xP)}${sign(Y)}`,
    point: { x: xP, y: yP },
    touch: roots,
  }
}

// ---------------------------------------------------------------- Parameter so wählen

// f_a = g + a·h, f_a' = dg + a·dh
type ParWrong = { readonly latex: string; readonly g: TTerm; readonly h: TTerm; readonly rule: string }
type ParFn = {
  readonly family: TangentFamily
  readonly shape: string
  readonly g: TTerm
  readonly h: TTerm
  readonly dg: TTerm
  readonly dh: TTerm
  readonly fLatex: string
  readonly dLatex: string
  readonly dWrongs: readonly ParWrong[]
  readonly dHow: string
  readonly dHint: string
  readonly at: (a: Rational) => TFn
  // a, für das die Funktion zerfällt (z. B. Zähler und Nenner mit gemeinsamem Faktor)
  readonly bad?: (a: Rational) => boolean
  readonly x0s: readonly number[]
  readonly polys?: { readonly g: Poly; readonly h: Poly }
}

const T = (parts: TTerm['parts'], den?: TTerm['den']): TTerm => ({ parts, ...(den ? { den } : {}), latex: '' })
const NONE: TTerm = T([])
// g + a·h als ein Term (beide mit demselben Nenner)
const withA = (g: TTerm, h: TTerm, a: number): TTerm => T([...g.parts, ...h.parts.map((p) => ({ ...p, poly: polyScale(p.poly, rat(Math.round(a * 1000), 1000)) }))], g.den ?? h.den)
const aCoef = (c: Rational) => (c.n === c.d ? 'a' : c.n === -c.d ? '-a' : `${ratLatex(c)}a`)
// H·a + G als LaTeX
export function linALatex(H: Rational, G: Rational): string {
  if (isZero(H)) return ratLatex(G)
  return isZero(G) ? aCoef(H) : plusLatex(aCoef(H), ratLatex(G))
}
const monomial = (c: Rational, k: number): Poly => Array.from({ length: k + 1 }, (_, i) => (i === k ? c : ZERO))
// Polynom g + a·h absteigend, das Glied mit a an seiner Stelle
function parPolyLatex(g: Poly, h: Poly): string {
  const terms: string[] = []
  for (let k = Math.max(g.length, h.length) - 1; k >= 0; k--) {
    const [hc, gc] = [coef(h, k), coef(g, k)]
    if (!isZero(hc)) terms.push(`${aCoef(hc)}${k === 0 ? '' : k === 1 ? 'x' : `x^{${k}}`}`)
    if (!isZero(gc)) terms.push(ratPolyLatex(monomial(gc, k)))
  }
  return terms.length === 0 ? '0' : terms.reduce((acc, t) => plusLatex(acc, t))
}
const powerExpPoly = (p: Poly): Poly => p.map((v, k) => (k === 0 ? ZERO : ratMul(v, rat(k))))
const PAR_HINT = 'Behandle $a$ wie eine feste Zahl: Sie bleibt als Faktor stehen und fällt nur weg, wenn sie allein (ohne $x$) dasteht.'

function parPoly(rng: Rng, level: Level): ParFn | null {
  const hDeg = level === 3 ? rng.pick([1, 2]) : rng.pick([1, 2, 3])
  const hc = rat(rng.pick([1, 1, 2, -1]))
  const gDeg = level === 3 ? rng.pick([2, 3]) : level === 4 ? 3 : rng.pick([3, 4])
  const gs = Array.from({ length: gDeg + 1 }, (_, k) => rat(k === gDeg ? rng.pick([1, -1, 2, -2]) : rng.int(-4, 4)))
  if (hDeg <= gDeg) gs[hDeg] = ZERO
  const g = poly(...gs)
  const h = monomial(hc, hDeg)
  if (gs.filter((c) => !isZero(c)).length < 2 || polyDeg(g) < 2) return null
  const [dg, dh] = [differentiate(g), differentiate(h)]
  const P = (p: Poly) => T([{ poly: p, k: 0 }])
  const wrong = (gw: Poly, hw: Poly, rule: string): ParWrong => ({ latex: parPolyLatex(gw, hw), g: P(gw), h: P(hw), rule })
  const dLatex = parPolyLatex(dg, dh)
  return {
    family: 'polynome',
    shape: `ap${hDeg}${gDeg}`,
    g: P(g),
    h: P(h),
    dg: P(dg),
    dh: P(dh),
    fLatex: parPolyLatex(g, h),
    dLatex,
    dWrongs: [
      wrong(dg, [], 'unt-tan-param-lost'),
      // nach a statt nach x abgeleitet: (g + a·h) nach a ist h
      wrong(h, [], 'unt-tan-a-wrt'),
      wrong(powerExpPoly(g), powerExpPoly(h), 'unt-tan-d-power-exp'),
      wrong(g.slice(1), h.slice(1), 'unt-tan-d-power-factor'),
      ...(isZero(coef(g, 0)) ? [] : [wrong(polyAdd(dg, poly(coef(g, 0))), dh, 'unt-tan-d-const')]),
    ],
    dHow: `$a$ ist eine feste Zahl und bleibt als Faktor stehen: $\\left(a\\,x^{n}\\right)' = a \\cdot n\\,x^{n - 1}$. Jede Potenz mit der Potenzregel, die Zahl ohne $x$ fällt weg: $f'(x) = ${dLatex}$.`,
    dHint: PAR_HINT,
    at: (a) => plainFn('polynome', 'ap', polyBasics(polyAdd(g, polyScale(h, a)))),
    x0s: level === 3 ? [-1, 1, 2] : [-2, -1, 0, 1, 2],
    polys: { g, h },
  }
}

// (x + a)/(x − r) oder (a·x + q)/(x − r)
function parQuot(rng: Rng, level: Level): ParFn | null {
  const ax = rng.chance(level >= 5 ? 0.5 : 0.35)
  const r = rng.int(-3, 3)
  if (ax && r === 0) return null
  const q = rng.pick([1, 2, -1, 3, -2])
  const [gN, hN] = ax ? [poly(q), poly(0, 1)] : [poly(0, 1), poly(1)]
  const D = poly(-r, 1)
  // Zähler der Ableitung von (p·x + q)/(x − r): p·(x − r) − (p·x + q) = −(p·r + q)
  const dK = (N: Poly) => ratNeg(ratAdd(ratMul(coef(N, 1), rat(r)), coef(N, 0)))
  const [G, H] = [dK(gN), dK(hN)]
  const den1 = linLatex(r)
  const den2 = r === 0 ? 'x^{2}' : `(${linLatex(r)})^{2}`
  const signed = (h: Rational, g: Rational, den: string) => {
    const neg = ratSign(h) < 0 || (isZero(h) && ratSign(g) < 0)
    return `${neg ? '-' : ''}\\frac{${linALatex(neg ? ratNeg(h) : h, neg ? ratNeg(g) : g)}}{${den}}`
  }
  const Q = (c: Rational, power: number) => T([{ poly: poly(c), k: 0 }], { poly: D, power })
  const numLatex = ax ? plusLatex('ax', `${q}`) : 'x + a'
  const dLatex = signed(H, G, den2)
  const top = (N: Poly) => (isZero(coef(N, 1)) ? NONE : T([{ poly: poly(coef(N, 1)), k: 0 }]))
  return {
    family: 'gebrochen',
    shape: ax ? 'aq-ax' : 'aq-xa',
    g: T([{ poly: gN, k: 0 }], { poly: D, power: 1 }),
    h: T([{ poly: hN, k: 0 }], { poly: D, power: 1 }),
    dg: Q(G, 2),
    dh: Q(H, 2),
    fLatex: `\\frac{${numLatex}}{${den1}}`,
    dLatex,
    dWrongs: [
      { latex: signed(ratNeg(H), ratNeg(G), den2), g: Q(ratNeg(G), 2), h: Q(ratNeg(H), 2), rule: 'unt-tan-d-quot-sign' },
      { latex: signed(H, G, den1), g: Q(G, 1), h: Q(H, 1), rule: 'unt-tan-d-quot-square' },
      { latex: linALatex(coef(hN, 1), coef(gN, 1)), g: top(gN), h: top(hN), rule: 'unt-tan-d-quot-separate' },
      // nach a statt nach x abgeleitet: 1/(x − r) bzw. x/(x − r)
      { latex: `\\frac{${ratPolyLatex(hN)}}{${den1}}`, g: T([{ poly: hN, k: 0 }], { poly: D, power: 1 }), h: NONE, rule: 'unt-tan-a-wrt' },
    ],
    dHow: `Quotientenregel $\\left(\\frac{u}{v}\\right)' = \\frac{u' \\cdot v - u \\cdot v'}{v^{2}}$; $a$ ist eine feste Zahl. Mit $u = ${numLatex}$, $u' = ${ax ? 'a' : '1'}$, $v = ${den1}$, $v' = 1$: Zähler $${ax ? 'a' : ''}${r === 0 ? 'x' : `(${den1})`} - (${numLatex}) = ${linALatex(H, G)}$, also $f'(x) = ${dLatex}$.`,
    dHint: 'Quotientenregel: $\\frac{u\'v - uv\'}{v^2}$, den Nenner quadrieren. $a$ ist eine feste Zahl.',
    at: (a) => {
      const N = polyAdd(gN, polyScale(hN, a))
      const f = T([{ poly: N, k: 0 }], { poly: D, power: 1 })
      return plainFn('gebrochen', 'aq', {
        f: { ...f, latex: `\\frac{${ratPolyLatex(N)}}{${den1}}` },
        d: { ...T([{ poly: poly(dK(N)), k: 0 }], { poly: D, power: 2 }), latex: signed(ZERO, dK(N), den2) },
        dWrongs: [],
        dHow: '',
        dHint: '',
        expr: termExpr(f),
      })
    },
    bad: (a) => isZero(polyAt(polyAdd(gN, polyScale(hN, a)), rat(r))),
    x0s: [-2, -1, 0, 1, 2, 3].filter((v) => v !== r),
  }
}

// (x + a)·e^{kx} oder a·e^{kx} + q(x); Stelle immer 0
function parExp(rng: Rng, level: Level): ParFn | null {
  const k = level >= 4 ? rng.pick([1, -1, 2, -2]) : rng.pick([1, -1])
  const E = expLatex(k)
  const e = (p: Poly) => ({ poly: p, k })
  if (rng.chance(0.5)) {
    const xk = k === 1 ? 'x' : k === -1 ? '-x' : `${k}x`
    const dLatex = `\\left(${plusLatex(plusLatex(xk, aCoef(rat(k))), '1')}\\right)${E}`
    const dg = T([e(poly(1, k))])
    return {
      family: 'efunktion',
      shape: `ae-p${k}`,
      g: T([e(poly(0, 1))]),
      h: T([e(poly(1))]),
      dg,
      dh: T([e(poly(k))]),
      fLatex: `\\left(x + a\\right)${E}`,
      dLatex,
      dWrongs: [
        { latex: E, g: T([e(poly(1))]), h: NONE, rule: 'unt-tan-d-product-half' },
        { latex: `${coefLatex(rat(k))}\\left(x + a\\right)${E}`, g: T([e(poly(0, k))]), h: T([e(poly(k))]), rule: 'unt-tan-d-product-half' },
        { latex: `${coefLatex(rat(k))}${E}`, g: T([e(poly(k))]), h: NONE, rule: 'unt-tan-d-product-times' },
        ...(k !== 1 ? [{ latex: `\\left(x + a + 1\\right)${E}`, g: T([e(poly(1, 1))]), h: T([e(poly(1))]), rule: 'unt-tan-d-chain' }] : []),
        { latex: `\\left(${plusLatex(xk, '1')}\\right)${E}`, g: dg, h: NONE, rule: 'unt-tan-param-lost' },
      ],
      dHow: `Produktregel $(u \\cdot v)' = u' \\cdot v + u \\cdot v'$ mit $u = x + a$, $u' = 1$ ($a$ ist eine feste Zahl) und $v = ${E}$, $v' = ${coefLatex(rat(k))}${E}$ (Kettenregel): $f'(x) = ${plusLatex(E, `${coefLatex(rat(k))}\\left(x + a\\right)${E}`)}$. Ausklammern: $f'(x) = ${dLatex}$.`,
      dHint: 'Produktregel mit $u = x + a$ und $v = e^{kx}$; $a$ ist eine feste Zahl, also $u\' = 1$. Danach $e^{kx}$ ausklammern.',
      at: (a) => plainFn('efunktion', 'ae', polyExpBasics(poly(a, ONE), k)),
      x0s: [0],
    }
  }
  const q = poly(rng.int(-4, 4), rng.pick([1, -1, 2, -2, 3]), level >= 4 && rng.chance(0.5) ? rng.pick([1, -1]) : 0)
  const dq = differentiate(q)
  const aE = (c: Rational) => `${aCoef(c)}\\,${E}`
  const dLatex = plusLatex(aE(rat(k)), ratPolyLatex(dq))
  const P0 = (p: Poly) => ({ poly: p, k: 0 })
  return {
    family: 'efunktion',
    shape: `ae-s${k}${polyDeg(q)}`,
    g: T([P0(q)]),
    h: T([e(poly(1))]),
    dg: T([P0(dq)]),
    dh: T([e(poly(k))]),
    fLatex: plusLatex(aE(ONE), ratPolyLatex(q)),
    dLatex,
    dWrongs: [
      ...(k !== 1 ? [{ latex: plusLatex(aE(ONE), ratPolyLatex(dq)), g: T([P0(dq)]), h: T([e(poly(1))]), rule: 'unt-tan-d-chain' }] : []),
      { latex: ratPolyLatex(dq), g: T([P0(dq)]), h: NONE, rule: 'unt-tan-param-lost' },
      { latex: E, g: T([e(poly(1))]), h: NONE, rule: 'unt-tan-a-wrt' },
      ...(isZero(coef(q, 0)) || polyAdd(dq, poly(coef(q, 0))).length === 0 ? [] : [{ latex: plusLatex(aE(rat(k)), ratPolyLatex(polyAdd(dq, poly(coef(q, 0))))), g: T([P0(polyAdd(dq, poly(coef(q, 0))))]), h: T([e(poly(k))]), rule: 'unt-tan-d-const' }]),
      { latex: plusLatex(aE(rat(k)), ratPolyLatex(powerExpPoly(q))), g: T([P0(powerExpPoly(q))]), h: T([e(poly(k))]), rule: 'unt-tan-d-power-exp' },
    ],
    dHow: `$a$ ist eine feste Zahl und bleibt als Faktor stehen: $\\left(a\\,${E}\\right)' = ${aE(rat(k))}$ (Kettenregel). $\\left(${ratPolyLatex(q)}\\right)' = ${ratPolyLatex(dq)}$. Zusammen: $f'(x) = ${dLatex}$.`,
    dHint: `${PAR_HINT} Die Ableitung von $e^{kx}$ ist $k\\,e^{kx}$.`,
    at: (a) => {
      const f = T([e(poly(a)), P0(q)])
      const d = T([e(poly(ratMul(a, rat(k)))), P0(dq)])
      const basics: FnBasics = {
        f: { ...f, latex: plusLatex(`${coefLatex(a)}${E}`, ratPolyLatex(q)) },
        d: { ...d, latex: plusLatex(`${coefLatex(ratMul(a, rat(k)))}${E}`, ratPolyLatex(dq)) },
        dWrongs: [],
        dHow: '',
        dHint: '',
        expr: termExpr(f),
      }
      return plainFn('efunktion', 'ae', basics)
    },
    x0s: [0],
  }
}

const PAR_AS = [1.7, -0.6]
const sameParTerm = (g1: TTerm, h1: TTerm, g2: TTerm, h2: TTerm) => PAR_AS.every((a) => sameTerm(withA(g1, h1, a), withA(g2, h2, a)))
const ratValue = (t: TTerm, x: number, mode?: 'zero'): Rational | null => {
  const v = termExact(t, x, mode)
  return v ? evRational(v) : null
}
// Wert mit dem Fehler x^n = n · x
const powerTimesAt = (p: Poly, x0: number): Rational => p.reduce<Rational>((s, c, k) => ratAdd(s, ratMul(c, rat(k >= 2 ? k * x0 : k === 1 ? x0 : 1))), ZERO)

function buildParameter(rng: Rng, level: Level, pf: ParFn): MoreTask | null {
  const x0 = rng.pick(pf.x0s)
  const [G0, H0, G1, H1] = [ratValue(pf.g, x0), ratValue(pf.h, x0), ratValue(pf.dg, x0), ratValue(pf.dh, x0)]
  if (!G0 || !H0 || !G1 || !H1) return null
  const a = rat(rng.pick(level >= 4 ? [-3, -2, -1, 1, 2, 3, 4] : [-2, -1, 1, 2, 3]))
  if (pf.bad?.(a)) return null
  const xQ = rng.pick([-3, -2, -1, 0, 1, 2, 3, 4].filter((v) => v !== x0))
  const dx = rat(xQ - x0)
  const lin = (c1: Rational, c0: Rational, d: Rational) => ratAdd(ratMul(c1, d), c0)
  const [H, G] = [lin(H1, H0, dx), lin(G1, G0, dx)]
  if (isZero(H)) return null
  const yQ = ratAdd(G, ratMul(a, H))
  if (!isInteger(yQ) || Math.abs(num(yQ)) > 30) return null
  const fn = pf.at(a)
  const m = evOf(ratAdd(G1, ratMul(a, H1)))
  const y0 = evOf(ratAdd(G0, ratMul(a, H0)))
  const b = interceptOf(x0, y0, m)
  if (!evOk(y0) || !evOk(m) || !evOk(b) || evIsZero(m)) return null
  // Q liegt nicht auf dem Graphen (sonst führte auch „Q in f eingesetzt“ zum richtigen a)
  const fQ = termExact(fn.f, xQ)
  if (fQ && evEq(fQ, evOf(yQ))) return null
  const yQl = ratLatex(yQ)
  // Schritt 1: Ableitung mit Parameter
  const deriv = choiceStep(rng, {
    id: 'ableitung',
    title: 'Ableitung mit Parameter',
    question: 'Bestimme die Ableitung $f\'(x)$. Der Parameter $a$ ist eine feste Zahl.',
    correct: math(`f'(x) = ${pf.dLatex}`),
    wrongs: pf.dWrongs.filter((w) => !sameParTerm(w.g, w.h, pf.dg, pf.dh)).map((w) => ({ content: math(`f'(x) = ${w.latex}`), rule: w.rule })),
    hint: pf.dHint,
    explanation: { detailed: pf.dHow, short: pf.dHint },
    established: [`f'(x) = ${pf.dLatex}`],
    card: CURVE_CARD.tanAbleiten,
  })
  // Schritt 2: Höhe und Steigung an der Stelle, mit a
  const values = (h0: Rational, g0: Rational, h1: Rational, g1: Rational) => math(`f(${x0}) = ${linALatex(h0, g0)},\\quad f'(${x0}) = ${linALatex(h1, g1)}`)
  const valueWrongs: Wrong[] = [{ content: values(H1, G1, H0, G0), rule: 'unt-tan-swap' }]
  if (!isZero(H1)) valueWrongs.push({ content: values(H0, G0, ZERO, G1), rule: 'unt-tan-param-lost' })
  if (x0 !== 0) {
    const m4 = [ratValue(pf.g, -x0), ratValue(pf.h, -x0), ratValue(pf.dg, -x0), ratValue(pf.dh, -x0)]
    if (m4.every((v) => v !== null)) valueWrongs.push({ content: values(m4[1]!, m4[0]!, m4[3]!, m4[2]!), rule: 'unt-tan-y-minus' })
  }
  if (pf.family === 'efunktion') {
    const z = [ratValue(pf.g, 0, 'zero'), ratValue(pf.h, 0, 'zero'), ratValue(pf.dg, 0, 'zero'), ratValue(pf.dh, 0, 'zero')]
    if (z.every((v) => v !== null)) valueWrongs.push({ content: values(z[1]!, z[0]!, z[3]!, z[2]!), rule: 'unt-tan-e0' })
  }
  if (pf.polys && x0 !== 0 && x0 !== 1) {
    const { g, h } = pf.polys
    valueWrongs.push({ content: values(powerTimesAt(h, x0), powerTimesAt(g, x0), powerTimesAt(differentiate(h), x0), powerTimesAt(differentiate(g), x0)), rule: 'unt-tan-power-times' })
  }
  const valueStep = choiceStep(rng, {
    id: 'werte',
    title: 'Höhe und Steigung mit $a$',
    question: `Berechne $f(${x0})$ und $f'(${x0})$. Das Ergebnis enthält noch $a$.`,
    correct: values(H0, G0, H1, G1),
    wrongs: valueWrongs,
    hint: 'Setze die Stelle in $f$ und in $f\'$ ein; $a$ bleibt als Buchstabe stehen.',
    explanation: {
      detailed: `Höhe: $f(${x0}) = ${linALatex(H0, G0)}$. Steigung: $f'(${x0}) = ${linALatex(H1, G1)}$.`,
      short: 'Höhe aus $f$, Steigung aus $f\'$, mit $a$.',
    },
    established: [values(H0, G0, H1, G1).slice(1, -1)],
    card: CURVE_CARD.tangente,
  })
  // Schritt 3: Q einsetzen und nach a auflösen
  const solveA = (hh: Rational, gg: Rational): Rational | null => (isZero(hh) ? null : ratDiv(ratSub(yQ, gg), hh))
  const aWrongs: { a: Rational | null; rule: string }[] = []
  const [gQ, hQ] = [ratValue(pf.g, xQ), ratValue(pf.h, xQ)]
  if (gQ && hQ) aWrongs.push({ a: solveA(hQ, gQ), rule: 'unt-tan-point-graph' })
  if (x0 !== 0) aWrongs.push({ a: solveA(lin(H1, H0, rat(xQ + x0)), lin(G1, G0, rat(xQ + x0))), rule: 'unt-tan-eq-sign' })
  const dx1 = ratAdd(dx, ONE)
  if (!isZero(dx1) && !isZero(H0)) aWrongs.push({ a: ratDiv(ratSub(ratDiv(yQ, dx1), G0), H0), rule: 'unt-tan-no-prime' })
  if (!isZero(G)) aWrongs.push({ a: ratDiv(ratAdd(yQ, G), H), rule: 'unt-tan-param-solve' })
  aWrongs.push({ a: solveA(lin(H0, H1, dx), lin(G0, G1, dx)), rule: 'unt-tan-swap' })
  // Nachtrag Tangenten: Klammer vertauscht, (x₀ − x_Q)
  aWrongs.push({ a: solveA(lin(H1, H0, ratNeg(dx)), lin(G1, G0, ratNeg(dx))), rule: 'unt-tan-p-order' })
  const dxl = num(dx) < 0 ? `(${num(dx)})` : `${num(dx)}`
  const substituted = `${paren(linALatex(H1, G1))} \\cdot ${dxl}`
  const solveStep = choiceStep(rng, {
    id: 'parameter',
    title: 'Parameter bestimmen',
    question: `Für welches $a$ geht die Tangente an der Stelle $x_0 = ${x0}$ durch $Q\\left(${xQ} \\mid ${yQl}\\right)$?`,
    correct: math(`a = ${ratLatex(a)}`),
    wrongs: aWrongs.filter((w): w is { a: Rational; rule: string } => w.a !== null && w.a.d <= 12n && Math.abs(num(w.a)) <= 60).map((w) => ({ content: math(`a = ${ratLatex(w.a)}`), rule: w.rule })),
    hint: 'Setze $Q$ in die Tangente an der Stelle $x_0$ ein: $y_Q = f\'(x_0)\\,(x_Q - x_0) + f(x_0)$. Das ist eine Gleichung für $a$.',
    explanation: {
      detailed: `$Q$ liegt auf der Tangente, wenn $t(${xQ}) = ${yQl}$ ist: $${yQl} = f'(${x0}) \\cdot (${xQ} - ${paren(`${x0}`)}) + f(${x0})$, also $${yQl} = ${isZero(H0) && isZero(G0) ? substituted : plusLatex(substituted, linALatex(H0, G0))}$. Zusammenfassen: $${yQl} = ${linALatex(H, G)}$, also $a = ${ratLatex(a)}$.`,
      short: '$Q$ in $t(x) = f\'(x_0)\\,(x - x_0) + f(x_0)$ einsetzen, nach $a$ auflösen.',
    },
    established: [`a = ${ratLatex(a)}`],
    card: CURVE_CARD.tanParameter,
  })
  const steps = [deriv, valueStep, solveStep, equationStep(rng, x0, y0, m)]
  const [mn, bn] = [evNumber(m), evNumber(b)]
  return {
    instruction: `Für welchen Wert des Parameters $a$ geht die Tangente an den Graphen von $f$ an der Stelle $x_0 = ${x0}$ durch den Punkt $Q\\left(${xQ} \\mid ${yQl}\\right)$? Gib für diesen Wert die Tangentengleichung an.`,
    steps,
    functionLatex: `f(x) = ${pf.fLatex}`,
    resultLatex: `\\begin{gathered}${[`f'(x) = ${pf.dLatex}`, `a = ${ratLatex(a)}`, `f(x) = ${fn.f.latex}`, `t(x) = ${lineLatex(m, b)}`].join(' \\\\ ')}\\end{gathered}`,
    resultGraph: tangentGraph(
      fn,
      [{ m: mn, b: bn, label: 't' }],
      [
        { x: x0, y: evNumber(y0), label: 'B' },
        { x: xQ, y: num(yQ), label: 'Q', color: 'b' },
      ],
      `Mit $a = ${ratLatex(a)}$ geht die Tangente an der Stelle $x_0 = ${x0}$ durch $Q$.`,
    ),
    ruleHint: {
      short: 'Parameter: $y_Q = f\'(x_0)\\,(x_Q - x_0) + f(x_0)$ mit $a$ aufstellen und nach $a$ lösen.',
      detailed: 'Leite $f$ ab und behandle $a$ dabei wie eine Zahl. Berechne $f(x_0)$ und $f\'(x_0)$ (beide enthalten $a$), setze $Q$ in die Tangente ein: $y_Q = f\'(x_0)\\,(x_Q - x_0) + f(x_0)$. Diese Gleichung nach $a$ auflösen, dann die Tangente mit diesem $a$ aufstellen.',
    },
    fn,
    x0,
    // Stelle, Vorzeichen von a, Q links oder rechts der Stelle, f(x₀) ohne a
    pattern: `${sign(x0)}${sign(num(a))}${sign(xQ - x0)}${isZero(H0) ? 'h' : ''}`,
    point: { x: xQ, y: yQ },
    param: a,
  }
}

// ---------------------------------------------------------------- parallele Tangenten

type ParallelSpec = {
  readonly f: TFn
  readonly g: TFn
  readonly roots: readonly number[]
  // g ist eine Gerade (dann zwei Tangenten an f statt je einer an f und g)
  readonly line: boolean
  readonly how: string
  readonly rootWrongs: readonly RootWrong[]
}

// Schnittstellen von f und g (typischer Fehler f = g statt f' = g'), nur wenn alle ganz sind und zwischen −6 und 6 liegen: Jeder
// Vorzeichenwechsel von f − g zwischen −30 und 30 muss an einer gefundenen Stelle liegen, sonst gibt es diese falsche Antwort nicht
function crossings(f: TFn, g: TFn): Rational[] {
  const out: number[] = []
  for (let x = -6; x <= 6; x++) {
    const [u, v] = [termExact(f.f, x), termExact(g.f, x)]
    if (u && v && evEq(u, v)) out.push(x)
  }
  const h = (x: number) => termValue(f.f, x) - termValue(g.f, x)
  for (let i = -3000; i < 3000; i++) {
    const [a, b] = [i / 100 + 0.0031, (i + 1) / 100 + 0.0031]
    if (Math.sign(h(a)) !== Math.sign(h(b)) && !out.some((r) => r > a - 0.02 && r < b + 0.02)) return []
  }
  return out.map((v) => rat(v))
}

// typische falsche Stellen bei parallelen Tangenten (Nachtrag Tangenten): eine Lösung von f' = g' vergessen (eigener Fehler statt
// „Lösung vergessen“), f'(x) = 0 statt f'(x) = g'(x) gelöst (nur mit kleinen rationalen Lösungen)
function parallelRootWrongs(rng: Rng, roots: readonly number[], onlyF: Poly | null): RootWrong[] {
  const out = commonRootWrongs(rng, roots).map((w) => (w.rule === 'unt-tan-root-missing' ? { ...w, rule: 'unt-tan-par-missing' } : w))
  const zeros = onlyF ? smallRationalRoots(onlyF) : null
  if (zeros) out.push({ xs: zeros, rule: 'unt-tan-par-only-f' })
  return out
}

function parallelPoly(rng: Rng, level: Level): ParallelSpec | null {
  // Nachtrag Tangenten: in Stufe 3 manchmal f' − g' linear, eine Stelle (dann auch „nicht durch die Zahl vor x geteilt“)
  const one = level === 3 && rng.chance(0.35)
  const three = level === 5 && rng.chance(0.5)
  const ab = one ? [rng.pick([-3, -2, -1, 1, 2, 3])] : pickDistinct(rng, 2, -3, 3, three ? [0] : [])
  if (!ab) return null
  const roots = (three ? [0, ...ab] : ab).sort((u, v) => u - v)
  if (Math.max(...roots) === 0) return null
  const base = polyFromRoots(ONE, roots)
  const M = integrate(base, ZERO).reduce((m, c) => lcm(m, c.d), 1n)
  const c = rat(Number(M) * rng.pick([1, -1, 2]))
  const hd = polyScale(base, c)
  const gDeg = level === 3 ? 2 : 3
  const g = poly(...Array.from({ length: gDeg + 1 }, (_, k) => rat(k === gDeg ? rng.pick([1, -1, 2, -2]) : rng.int(-5, 5))))
  const fd = polyAdd(differentiate(g), hd)
  const f = integrate(fd, rat(rng.int(-5, 5)))
  if (!allInteger(f) || polyDeg(f) < 2 || maxNum(f) > 40 || maxNum(g) > 40 || maxNum(fd) > 80 || polyDeg(g) < 1) return null
  const [fn, gn] = [plainFn('polynome', `pp${polyDeg(f)}${polyDeg(g)}`, polyBasics(f)), plainFn('polynome', 'pp', polyBasics(g))]
  const start = `$f'(x) = g'(x)$ heißt $f'(x) - g'(x) = 0$: $${ratPolyLatex(fd)} - \\left(${ratPolyLatex(differentiate(g))}\\right) = ${ratPolyLatex(hd)}`
  const r0 = roots[0]
  return {
    f: fn,
    g: gn,
    roots,
    line: false,
    how: one
      ? `${start} = 0$. Die Zahl auf die andere Seite: $${ratPolyLatex(poly(0, c))} = ${ratLatex(ratMul(c, rat(r0)))}$, durch $${ratLatex(c)}$ teilen: $x = ${r0}$.`
      : `${start} = ${factoredLatex(c, roots)} = 0$. Ein Produkt ist $0$, wenn ein Faktor $0$ ist: ${xsText(roots.map((v) => rat(v)))}.`,
    rootWrongs: [
      ...parallelRootWrongs(rng, roots, fd),
      { xs: crossings(fn, gn), rule: 'unt-tan-parallel-fg' },
      ...(one ? [{ xs: [ratNeg(hd[0])], rule: 'unt-tan-par-divide' }] : []),
    ],
  }
}

// f = P·e^{kx}, g = R·e^{kx}: f' = g' ⇔ (P − R)' + k(P − R) = 0, e^{kx} kürzt sich
function parallelExp(rng: Rng, level: Level): ParallelSpec | null {
  const k = level >= 5 ? rng.pick([1, -1]) : 1
  const roots = pickDistinct(rng, 2, -3, 3)?.sort((u, v) => u - v)
  if (!roots || Math.max(...roots) === 0 || Math.max(...roots) > 2) return null
  const c = rat(rng.pick([1, -1, 2]))
  const Qd = polyFromRoots(c, roots)
  const R = level >= 5 && rng.chance(0.4) ? poly(rng.int(-3, 3), rng.int(-2, 2), rng.pick([1, -1])) : poly(rng.int(-3, 3), rng.pick([1, -1, 2]))
  const P = polyAdd(R, solveForP(Qd, k))
  if (!allInteger(P) || !allInteger(R) || maxNum(P) > 20 || polyDeg(P) < 1 || polyDeg(R) < 1) return null
  const [fn, gn] = [plainFn('efunktion', `pe${k}${polyDeg(P)}${polyDeg(R)}`, polyExpBasics(P, k)), plainFn('efunktion', 'pe', polyExpBasics(R, k))]
  const qf = polyAdd(differentiate(P), polyScale(P, rat(k)))
  const qg = polyAdd(differentiate(R), polyScale(R, rat(k)))
  const diff = polySub(P, R)
  const crossing = polyRoots(diff)
  return {
    f: fn,
    g: gn,
    roots,
    line: false,
    how: `$${fn.d.latex} = ${gn.d.latex}$. Teile durch $${expLatex(k)}$ (das ist nie $0$): $${ratPolyLatex(qf)} = ${ratPolyLatex(qg)}$, also $${ratPolyLatex(Qd)} = ${factoredLatex(c, roots)} = 0$: ${xsText(roots.map((v) => rat(v)))}.`,
    rootWrongs: [
      ...parallelRootWrongs(rng, roots, qf),
      ...(roots.includes(0) ? [] : [{ xs: [ZERO, ...roots.map((v) => rat(v))], rule: 'unt-tan-exp-zero' }]),
      ...(crossing && crossing.roots.length > 0 && crossing.roots.every((v) => v.d <= 4n) ? [{ xs: crossing.roots, rule: 'unt-tan-parallel-fg' }] : []),
    ],
  }
}

// Hyperbel (a·x + b)/(x − r) und Gerade g(x) = m·x + c mit m = z/s²: Stellen r ± s
function parallelLine(rng: Rng, level: Level): ParallelSpec | null {
  const fn = buildShape(rng, level, 'q1')
  if (!fn?.f.den) return null
  const z = num(fn.d.parts[0].poly[0])
  const r = -num(fn.f.den.poly[0])
  const s = rng.pick([1, 2, 3])
  if (z % (s * s) !== 0) return null
  const m = z / (s * s)
  const gp = poly(rng.int(-4, 4), m)
  const gn = plainFn('gebrochen', 'pq', polyBasics(gp))
  const roots = [r - s, r + s]
  const sq = r === 0 ? 'x^{2}' : `(${linLatex(r)})^{2}`
  const N = fn.f.parts[0].poly
  const cross = polyRoots(polySub(N, polyMul(gp, fn.f.den.poly)))
  return {
    f: fn,
    g: gn,
    roots,
    line: true,
    how: `Die Gerade hat überall die Steigung $${m}$. Also $f'(x) = ${m}$: $${fn.d.latex} = ${m}$. Mit $${sq}$ malnehmen und durch $${m}$ teilen: $${sq} = ${s * s}$, also $${linLatex(r)} = ${s}$ oder $${linLatex(r)} = -${s}$: ${xsText(roots.map((v) => rat(v)))}.`,
    rootWrongs: [
      ...parallelRootWrongs(rng, roots, null),
      ...(cross && cross.roots.length > 0 && cross.roots.every((v) => v.d <= 4n) ? [{ xs: cross.roots, rule: 'unt-tan-parallel-fg' }] : []),
    ],
  }
}

function buildParallel(rng: Rng, spec: ParallelSpec): MoreTask | null {
  const { f, g, roots, line } = spec
  const xs = roots.map((v) => rat(v))
  const steps: GuidedStep[] = []
  if (line) steps.push(derivStep(rng, f))
  else {
    const text = (fd: string, gd: string) => `$f'(x) = ${fd}$ und $g'(x) = ${gd}$`
    const wrongs: Wrong[] = [
      ...f.dWrongs.filter((w) => !sameTerm(w.term, f.d)).map((w) => ({ content: text(w.term.latex, g.d.latex), rule: w.rule })),
      ...g.dWrongs.filter((w) => !sameTerm(w.term, g.d)).map((w) => ({ content: text(f.d.latex, w.term.latex), rule: w.rule })),
    ]
    steps.push(
      choiceStep(rng, {
        id: 'ableitungen',
        title: 'Ableitungen',
        question: 'Bestimme die Ableitungen $f\'(x)$ und $g\'(x)$.',
        correct: text(f.d.latex, g.d.latex),
        wrongs,
        hint: f.dHint,
        explanation: { detailed: `$f$: ${f.dHow} $g$: ${g.dHow.replace(/f'\(x\)/g, "g'(x)")}`, short: f.dHint },
        established: [`f'(x) = ${f.d.latex}`, `g'(x) = ${g.d.latex}`],
        card: CURVE_CARD.tanAbleiten,
      }),
    )
  }
  steps.push(
    rootStep(rng, {
      id: 'stellen',
      title: 'Stellen mit gleicher Steigung',
      question: line ? 'An welchen Stellen hat die Tangente an $f$ dieselbe Steigung wie die Gerade $g$?' : 'An welchen Stellen haben die Graphen von $f$ und $g$ dieselbe Steigung?',
      roots,
      name: 'x',
      wrongs: spec.rootWrongs,
      hint: line ? 'Parallel heißt gleiche Steigung: Setze $f\'(x)$ gleich der Steigung der Geraden.' : 'Parallele Tangenten haben dieselbe Steigung: Löse $f\'(x) = g\'(x)$.',
      how: spec.how,
      card: CURVE_CARD.tanParallel,
    }),
  )
  let lines: TangentLine[]
  let points: TangentPoint[]
  let resultLines: string[]
  let caption: string
  if (line) {
    const touches: Line[] = []
    for (const x of roots) {
      const l = tangentAt(f, x)
      if (!l) return null
      touches.push(l)
    }
    const names = ['t_1', 't_2']
    const gLine = { m: termExact(g.d, 0)!, b: termExact(g.f, 0)! }
    // die Gerade g ist selbst keine der Tangenten (sonst wäre sie nicht nur parallel, sondern gleich)
    if (touches.some((l) => evEq(l.b, gLine.b))) return null
    steps.push(
      choiceStep(rng, {
        id: 'tangenten',
        title: 'Die parallelen Tangenten',
        question: 'Wie lauten die Gleichungen der Tangenten an diesen Stellen?',
        correct: linesText(names, touches),
        wrongs: [
          ...lineWrongs(names, touches),
          { content: listText(names.map((n) => `$${n}(x) = ${lineLatex(gLine.m, gLine.b)}$`)), rule: 'unt-tan-parallel-height' },
          // Nachtrag Tangenten: waagrecht statt parallel (die Steigung der Geraden ist nie 0)
          { content: linesText(names, touches.map((l) => ({ m: evOf(ZERO), b: l.y0 }))), rule: 'unt-tan-par-zero' },
        ],
        hint: 'Für jede Stelle: Höhe $f(x_0)$ und Steigung $f\'(x_0)$ (die Steigung der Geraden), dann $t(x) = f\'(x_0)\\,(x - x_0) + f(x_0)$.',
        explanation: { detailed: `${lineHow(names, touches)} Beide haben die Steigung der Geraden $g$, also sind sie zu $g$ parallel.`, short: 'Je Stelle: $t(x) = f\'(x_0)\\,(x - x_0) + f(x_0)$.' },
        established: touches.map((l, i) => `${names[i]}(x) = ${lineLatex(l.m, l.b)}`),
        card: CURVE_CARD.tanParallel,
      }),
    )
    lines = [...touches.map((l, i) => ({ m: evNumber(l.m), b: evNumber(l.b), label: names[i] })), { m: evNumber(gLine.m), b: evNumber(gLine.b), label: 'g', color: 'b' as const }]
    points = touches.map((l, i) => ({ x: l.x0, y: evNumber(l.y0), label: `B_${i + 1}` }))
    resultLines = [`f'(x) = ${f.d.latex}`, roots.map((v) => `x = ${v}`).join(',\\quad '), ...touches.map((l, i) => `${names[i]}(x) = ${lineLatex(l.m, l.b)}`)]
    caption = `An beiden Stellen hat die Tangente an $f$ die Steigung $${evLatex(gLine.m)}$ der Geraden $g$.`
  } else {
    const x1 = Math.max(...roots)
    const [tf, tg] = [tangentAt(f, x1), tangentAt(g, x1)]
    if (!tf || !tg || !evEq(tf.m, tg.m)) return null
    // an keiner Stelle berühren sich die Graphen (dann wären beide Tangenten dieselbe Gerade, nicht parallel)
    if (roots.some((x) => Math.abs(termValue(f.f, x) - termValue(g.f, x)) < 1e-9)) return null
    const text = pairText
    const wrongs: Wrong[] = [
      { content: text(tf, tf), rule: 'unt-tan-parallel-height' },
      { content: text(tg, tg), rule: 'unt-tan-parallel-height' },
    ]
    // Nachtrag Tangenten: waagrecht statt parallel
    if (!evIsZero(tf.m)) wrongs.push({ content: text({ m: evOf(ZERO), b: tf.y0 }, { m: evOf(ZERO), b: tg.y0 }), rule: 'unt-tan-par-zero' })
    if (x1 !== 0) {
      const sh = (l: Line) => ({ m: l.m, b: evAdd(l.y0, evScale(l.m, rat(x1))) })
      wrongs.push({ content: text(sh(tf), sh(tg)), rule: 'unt-tan-eq-sign' })
      wrongs.push({ content: text({ m: tf.m, b: tf.y0 }, { m: tg.m, b: tg.y0 }), rule: 'unt-tan-eq-intercept' })
    }
    steps.push(
      choiceStep(rng, {
        id: 'paar',
        title: 'Die beiden Tangenten',
        question: `Wie lauten die Tangenten an $f$ und an $g$ an ${roots.length === 1 ? 'dieser Stelle' : 'der größten dieser Stellen'}, $x = ${x1}$?`,
        correct: text(tf, tg),
        wrongs,
        hint: 'Beide Tangenten haben dieselbe Steigung $f\'(x_1) = g\'(x_1)$, aber jede geht durch ihren eigenen Punkt: $f(x_1)$ bzw. $g(x_1)$.',
        explanation: {
          detailed: `Gemeinsame Steigung $m = f'(${x1}) = g'(${x1}) = ${evLatex(tf.m)}$. Höhen: $f(${x1}) = ${evLatex(tf.y0)}$ und $g(${x1}) = ${evLatex(tg.y0)}$. Also $t_f(x) = ${lineLatex(tf.m, tf.b)}$ und $t_g(x) = ${lineLatex(tg.m, tg.b)}$: gleiche Steigung, verschiedene Höhe, also parallel.`,
          short: 'Gleiche Steigung, eigene Höhe: $t_f$ durch $\\left(x_1 \\mid f(x_1)\\right)$, $t_g$ durch $\\left(x_1 \\mid g(x_1)\\right)$.',
        },
        established: [`t_f(x) = ${lineLatex(tf.m, tf.b)}`, `t_g(x) = ${lineLatex(tg.m, tg.b)}`],
        card: CURVE_CARD.tanParallel,
      }),
    )
    lines = [
      { m: evNumber(tf.m), b: evNumber(tf.b), label: 't_f' },
      { m: evNumber(tg.m), b: evNumber(tg.b), label: 't_g' },
    ]
    // Punkte an allen Stellen, damit der Ausschnitt sie zeigt; beschriftet nur an der Stelle der Tangenten
    points = [
      { x: x1, y: evNumber(tf.y0) },
      { x: x1, y: evNumber(tg.y0) },
      ...roots.filter((x) => x !== x1).flatMap((x) => [{ x, y: termValue(f.f, x) }, { x, y: termValue(g.f, x) }]),
    ]
    resultLines = [`f'(x) = ${f.d.latex}`, `g'(x) = ${g.d.latex}`, roots.map((v) => `x = ${v}`).join(',\\quad '), `t_f(x) = ${lineLatex(tf.m, tf.b)}`, `t_g(x) = ${lineLatex(tg.m, tg.b)}`]
    caption = `An der Stelle $x = ${x1}$ haben $f$ und $g$ dieselbe Steigung $${evLatex(tf.m)}$: Die Tangenten sind parallel.`
  }
  return {
    instruction: line
      ? 'An welchen Stellen ist die Tangente an den Graphen von $f$ parallel zur Geraden $g$? Bestimme die Gleichungen dieser Tangenten.'
      : 'An welchen Stellen haben die Graphen von $f$ und $g$ parallele Tangenten? Bestimme an der größten dieser Stellen beide Tangentengleichungen.',
    steps,
    functionLatex: `\\begin{gathered}f(x) = ${f.f.latex} \\\\ g(x) = ${g.f.latex}\\end{gathered}`,
    resultLatex: `\\begin{gathered}${resultLines.join(' \\\\ ')}\\end{gathered}`,
    resultGraph: tangentGraph(f, lines, points, caption, undefined, undefined, line ? undefined : g),
    ruleHint: {
      short: 'Parallele Tangenten: gleiche Steigung, $f\'(x) = g\'(x)$.',
      detailed: 'Zwei Geraden sind parallel, wenn sie dieselbe Steigung haben. Die Steigung der Tangente ist die Ableitung: Löse $f\'(x) = g\'(x)$ (bei einer Geraden $g$: $f\'(x) = $ ihre Steigung). An jeder Lösung haben die Tangenten dieselbe Steigung, aber eigene Höhen.',
    },
    fn: f,
    x0: null,
    pattern: `${line ? 'L' : 'G'}${roots.length}${xs.some((x) => isZero(x)) ? '0' : ''}`,
    g,
    touch: roots,
  }
}

// ---------------------------------------------------------------- Auswahl

// Bild zu hoch: Grad 3 und (ax² + bx + c)e^{kx} fallen am Rand oft steil ab, dann stehen P und Berührpunkt in einem schmalen
// Streifen (Nachtrag Tangenten: höchstens SQUEEZE-mal so hoch wie der Abstand der Punkte, mindestens 4)
export const SQUEEZE = 8

export function squeezed(graph: GraphFigure): boolean {
  const view = graph.views[0]
  const ys = graph.points.map((p) => p.at[1])
  const span = Math.max(4, Math.max(...ys) - Math.min(...ys))
  return view.y1 - view.y0 > SQUEEZE * span
}

export function buildMore(rng: Rng, level: Level, family: TangentFamily, kind: MoreKind): MoreTask | null {
  if (kind === 'durch') {
    // Nachtrag Tangenten: ab Stufe 4 auch Gleichungen dritten Grades; die Form einmal je Aufruf, dann bis zu 200 Versuche (sonst
    // überwögen die leicht zu bauenden Formen)
    const third = level >= 4 && rng.chance(level === 4 ? 0.4 : 0.6)
    const make =
      family === 'polynome' ? (third ? durchCubic : durchParabola) : family === 'gebrochen' ? durchHyperbola : third ? durchPolyExp : durchExp
    for (let i = 0; i < 200; i++) {
      const spec = make(rng, level)
      const t = spec ? buildDurch(rng, spec) : null
      if (t && t.steps.every((st) => st.choices.length >= 3) && (!third || !squeezed(t.resultGraph))) return t
    }
    return null
  }
  if (kind === 'parameter') {
    const pf = family === 'polynome' ? parPoly(rng, level) : family === 'gebrochen' ? parQuot(rng, level) : parExp(rng, level)
    return pf ? buildParameter(rng, level, pf) : null
  }
  const spec = family === 'polynome' ? parallelPoly(rng, level) : family === 'gebrochen' ? parallelLine(rng, level) : parallelExp(rng, level)
  return spec ? buildParallel(rng, spec) : null
}
