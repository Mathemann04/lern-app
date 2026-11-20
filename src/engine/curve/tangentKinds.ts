import type { GraphFigure } from '../analysis/graph.ts'
import { type Poly, lead, poly, polyAdd, polyAt, polyDeg, polyMul, polyRoots, polyScale, polySub } from '../analysis/signChart.ts'
import type { Explanation } from '../explain/texts.ts'
import type { GuidedStep } from '../guided/types.ts'
import type { Rng } from '../random/rng.ts'
import { type Rational, ONE, ZERO, isInteger, isZero, rat, ratAdd, ratCmp, ratEq, ratMul, ratNeg, ratSign, ratSub } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { ratPolyLatex } from './asymptote.ts'
import { CURVE_CARD } from './curveErrorRules.ts'
import { ratLatex } from './rationalFn.ts'
import {
  type EVal,
  type TFn,
  type TTerm,
  type TangentFamily,
  TANGENT_SHAPES,
  buildShape,
  coefLatex,
  evAdd,
  evDiv,
  evEq,
  evIsZero,
  evLatex,
  evNeg,
  evNumber,
  evOf,
  evRational,
  evRecip,
  evScale,
  evSub,
  expLatex,
  expPlusC,
  factoredLatex,
  fracLatex,
  integrate,
  linLatex,
  lineLatex,
  listText,
  maxDen,
  maxNum,
  pickDistinct,
  plusLatex,
  polyExpTFn,
  polyFromRoots,
  polyTFn,
  quot1Of,
  solveForP,
  termExact,
  termExpr,
} from './tangentFns.ts'
import { type TangentLine, type TangentPoint, tangentGraph } from './tangentGraph.ts'
import { type TouchInput, touchInput } from './touchDrag.ts'
import { type Wrong, choiceStep, derivStep, equationStep, evOk, linX, math, paren, pointLatex, pointStep, powerTimes, sameTerm } from './tangentSteps.ts'

// Weitere Arten der Frage „Tangenten“ (M13 Schritt 7b, docs/PLAN-M13.md „Tangenten: weitere Arten: so gebaut“), ab Stufe 3:
// - „durch“: Tangente durch einen Punkt P außerhalb des Graphen. Berührstelle u gesucht: P in t(x) = f'(u)(x − u) + f(u)
//   einsetzen gibt eine Gleichung in u (bei Polynomen und gebrochen-rationalen Funktionen mit linearem Nenner ein Polynom,
//   bei P(x)·e^{kx} mit P auf der x-Achse auch). Rückwärts gebaut: P liegt auf der Tangente an einer ganzen Stelle, die
//   Gleichung hat nur ganze Lösungen (oder dazu einen Faktor ohne Nullstelle).
// - „parallel“: parallele Tangenten zweier Funktionen, f'(x) = g'(x). Gebaut als f = g + h mit h' aus ganzen Nullstellen;
//   gebrochen-rational: f = (ax + b)/(x − r) und eine Gerade g mit f' = m an r ± s.
// - „parameter“: Funktionenschar f_a = a·u + v; a so wählen, dass die Tangente an einer festen Stelle durch P geht (a ist
//   gewählt, P liegt auf dieser Tangente).
// - „liegt“: Tangente an einer Stelle und „Liegt Q auf der Tangente?“ (Q liegt entweder auf der Tangente oder auf dem
//   Graphen, nie auf beiden).
// Alle Werte exakt (EVal); falsche Antworten nur aus typischen Fehlern (curveErrorRules.ts, „unt-tan-…“).

export type NewKind = 'durch' | 'parallel' | 'parameter' | 'liegt'
export const NEW_KINDS: readonly NewKind[] = ['durch', 'parallel', 'parameter', 'liegt']

export type KindBuilt = {
  readonly instruction: string
  readonly steps: readonly GuidedStep[]
  readonly functionLatex: string
  readonly resultLatex: string
  readonly resultGraph: GraphFigure
  // „durch“ (seit 7d): Bild „Berührstelle ziehen“, zeigt die Oberfläche statt resultGraph
  readonly resultTouch?: TouchInput
  readonly ruleHint: Explanation
  readonly fn: TFn
  readonly g?: TFn
  readonly x0: number | null
  // gegebener Punkt (P bei „durch“ und „parameter“, Q bei „liegt“)
  readonly point?: { readonly x: number; readonly y: EVal; readonly name: string }
  readonly shape: string
  readonly pattern: string
  // Funktion(en) für die Form der Aufgabe
  readonly formLatex: string
}

// ---------------------------------------------------------------- Hilfen

const sgn = (x: number) => (x > 0 ? 'p' : x < 0 ? 'm' : '0')
// Formeln in x als Formeln in u (die Schreibweisen der Funktionen enthalten x nur als Variable)
const inU = (l: string) => l.replace(/x/g, 'u')
const tName = (i: number, n: number) => (n === 1 ? 't' : `t_{${i + 1}}`)
const bName = (i: number, n: number) => (n === 1 ? 'B' : `B_{${i + 1}}`)
const pt = (name: string, x: number, y: EVal) => `${name}\\left(${x} \\mid ${evLatex(y)}\\right)`
// c · v ohne „1 ·“: „3 \cdot 2“, „-\left(-2\right)“, „2 \cdot (x - 1)“ (v negativ in Klammern)
function times(cL: string, v: string): string {
  const vv = v.startsWith('-') ? `\\left(${v}\\right)` : v
  if (cL === '1') return vv
  if (cL === '-1') return `-${vv}`
  if (vv === 'x' && /^-?(\d+)?a$/.test(cL)) return `${cL}x`
  return `${paren(cL)} \\cdot ${vv}`
}
const xsText = (xs: readonly number[], v = 'x') => listText(xs.map((x) => `$${v} = ${x}$`))
const ratsText = (xs: readonly Rational[], v = 'x') => listText(xs.map((x) => `$${v} = ${ratLatex(x)}$`))
const sameRats = (a: readonly Rational[], b: readonly Rational[]) => a.length === b.length && a.every((x) => b.some((y) => ratEq(x, y)))

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b))
// ganze, teilerfremde Zahlen, die höchste positiv (dieselbe Gleichung … = 0)
function normalized(p: Poly): Poly {
  const l = p.reduce((m, c) => (m / gcd(m, c.d)) * c.d, 1n)
  const ints = p.map((c) => (c.n * l) / c.d)
  const g = ints.reduce((m, v) => gcd(m, v), 0n) || 1n
  const s = ratSign(lead(p)) < 0 ? -1n : 1n
  return poly(...ints.map((v) => rat((v * s) / g)))
}
// p : (x − r) (geht auf)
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
function intRoots(p: Poly): { roots: number[]; rest: Poly } {
  let rest = p
  const roots: number[] = []
  for (let r = -12; r <= 12; r++)
    while (polyDeg(rest) >= 1 && isZero(polyAt(rest, rat(r)))) {
      rest = divLinear(rest, r)
      roots.push(r)
    }
  return { roots, rest }
}
const disc = (q: Poly) => ratSub(ratMul(q[1], q[1]), ratMul(rat(4), ratMul(q[2], q[0])))
// alle reellen Nullstellen, wenn sie rational sind (verschieden, aufsteigend); sonst null
function rationalRoots(p: Poly): Rational[] | null {
  if (polyDeg(p) < 1) return null
  const { roots, rest } = intRoots(p)
  if (polyDeg(rest) > 2) return null
  const more = polyRoots(rest)
  if (!more) return null
  const all = [...new Set(roots)].map((r) => rat(r))
  for (const r of more.roots) if (!all.some((a) => ratEq(a, r))) all.push(r)
  return all.sort(ratCmp)
}
const smallRats = (xs: readonly Rational[]) => xs.every((x) => x.d <= 6n && Math.abs(Number(x.n) / Number(x.d)) <= 12)

const poleOf = (fn: TFn): number | null => (fn.f.den && polyDeg(fn.f.den.poly) === 1 ? Number(ratNeg(fn.f.den.poly[0]).n) : null)

// ---------------------------------------------------------------- Tangente durch einen Punkt außerhalb

// Zahl ohne x bei f = P(x)·e^{kx} + c (sonst 0)
const eConst = (fn: TFn): Rational => (fn.f.parts.length === 2 && fn.f.parts[1].k === 0 ? (fn.f.parts[1].poly[0] ?? ZERO) : ZERO)

// P(px | py) liegt auf der Tangente an der Stelle u ⇔ T(u) = 0 (mit dem Nenner bzw. durch e^{ku} geteilt); flip: (u − px).
// Mit e^{kx} nur, wenn P auf der Höhe der Zahl ohne x liegt (sonst ist die Gleichung nicht algebraisch).
function touchPoly(fn: TFn, px: number, py: Rational, flip = false): Poly | null {
  const [first, ...more] = fn.f.parts
  if (fn.d.parts.length !== 1 || first.trig || first.n) return null
  if (more.length > 1 || (more.length === 1 && (first.k === 0 || more[0].k !== 0 || polyDeg(more[0].poly) > 0))) return null
  const fac = flip ? poly(-px, 1) : poly(px, -1)
  const N = first.poly
  const Z = fn.d.parts[0].poly
  if (first.k !== 0) return ratEq(py, eConst(fn)) ? polyAdd(N, polyMul(Z, fac)) : null
  const D: Poly = fn.f.den ? fn.f.den.poly : poly(1)
  if (fn.f.den && (fn.f.den.power !== 1 || polyDeg(D) !== 1 || fn.d.den?.power !== 2)) return null
  return polySub(polyAdd(polyMul(N, D), polyMul(Z, fac)), polyScale(polyMul(D, D), py))
}

// a als Faktor vor etwas (Klammern nur bei einer Summe oder einem Minus vorn): „3u^{2}“, „\frac{3}{(u + 1)^{2}}“, „(u^{2} + 1)e^{u}“
function topLevelSum(l: string): boolean {
  let depth = 0
  for (let i = 0; i < l.length; i++) {
    const ch = l[i]
    if (ch === '{' || ch === '(') depth++
    else if (ch === '}' || ch === ')') depth--
    else if (depth === 0 && i > 0 && (l.startsWith(' + ', i) || l.startsWith(' - ', i))) return true
  }
  return false
}
const factorParen = (l: string) => (l.startsWith('-') || topLevelSum(l) ? `\\left(${l}\\right)` : l)

function throughFn(rng: Rng, level: Level, family: TangentFamily): TFn | null {
  if (family === 'polynome') {
    const cubic = level >= 5 || (level === 4 && rng.chance(0.4))
    if (!cubic) {
      const as = level >= 4 ? [1, -1, 2, -2].map((v) => rat(v)).concat([rat(1, 2), rat(-1, 2)]) : [1, -1, 2, -2, 1, -1].map((v) => rat(v))
      return polyTFn(poly(rng.int(-5, 5), rng.int(-4, 4), rng.pick(as)), 'd2')
    }
    return polyTFn(poly(rng.int(-4, 4), rng.int(-4, 4), rng.int(-3, 3), rng.pick([1, -1, 1, -1, 2])), 'd3')
  }
  if (family === 'gebrochen') return level >= 4 && rng.chance(0.5) ? buildShape(rng, level, 'q2') : buildShape(rng, level, 'q1')
  // A·e^{kx} + c mit P auf der Asymptote y = c (eine Tangente) oder P(x)·e^{kx} mit quadratischem P und P auf der x-Achse (bei
  // linearem P hat die Gleichung nie zwei ganze Lösungen)
  if (level === 3 || rng.chance(level === 4 ? 0.5 : 0.35)) {
    const k = rng.pick([1, -1])
    const c = rng.pick([1, 2, -1, -2, 3, ...(k === 1 ? [] : [0])])
    return expPlusC(rng.pick([1, 2, -1, 3, -2]), k, c)
  }
  const k = level >= 5 ? rng.pick([1, -1, 2, -2]) : rng.pick([1, -1])
  return polyExpTFn(poly(rng.int(-3, 3), rng.int(-3, 3), rng.pick([1, -1])), k, `e12${k}`)
}

type Through = { readonly fn: TFn; readonly px: number; readonly py: EVal; readonly T: Poly; readonly us: readonly number[]; readonly rest: Poly; readonly pole: number | null }

function throughSetup(rng: Rng, level: Level, family: TangentFamily): Through | null {
  const fn = throughFn(rng, level, family)
  if (!fn) return null
  const pole = poleOf(fn)
  const px = rng.int(-3, 3)
  if (px === pole) return null
  let py: EVal = evOf(eConst(fn))
  if (family !== 'efunktion') {
    // P auf der Tangente an einer ganzen Stelle u₁
    const u1 = rng.int(-3, 3)
    if (u1 === px || u1 === pole) return null
    const [y1, m1] = [termExact(fn.f, u1), termExact(fn.d, u1)]
    if (!y1 || !m1) return null
    py = evAdd(y1, evScale(m1, rat(px - u1)))
  }
  const pyR = evRational(py)
  const fpx = termExact(fn.f, px)
  if (!pyR || !fpx || evEq(fpx, py) || !evOk(py) || pyR.d > 4n) return null
  const raw = touchPoly(fn, px, pyR)
  if (!raw || polyDeg(raw) < 1) return null
  const T = normalized(raw)
  const { roots, rest } = intRoots(T)
  if (roots.length === 0 || new Set(roots).size !== roots.length || roots.some((u) => u === pole || Math.abs(u) > 4)) return null
  // keine weiteren reellen Lösungen: Rest eine Zahl oder quadratisch ohne Nullstelle
  if (polyDeg(rest) === 1 || polyDeg(rest) > 2 || (polyDeg(rest) === 2 && ratSign(disc(rest)) >= 0)) return null
  if (maxNum(T) > 60) return null
  return { fn, px, py, T, us: [...roots].sort((a, b) => a - b), rest, pole }
}

function ansatzStep(rng: Rng, s: Through): GuidedStep {
  const { fn, px, py } = s
  const [fU, dU, pyL] = [inU(fn.f.latex), inU(fn.d.latex), evLatex(py)]
  const minusU = (c: string) => (c === '0' ? '(-u)' : `(${c} - u)`)
  const uMinus = (c: number) => (c === 0 ? 'u' : c > 0 ? `(u - ${c})` : `(u + ${-c})`)
  const eq = (lhs: string, slope: string, factor: string, height: string) => `${lhs} = ${plusLatex(`${factorParen(slope)} \\cdot ${factor}`, height)}`
  const correct = eq(pyL, dU, minusU(`${px}`), fU)
  // falsche Bedingung nur, wenn sie an einer der Berührstellen nicht gilt (sonst wäre sie gleichwertig, z. B. bei e^{-x} vertauscht
  // nur mit −1 malgenommen); lhs = slope · factor + height mit exakten Werten an der Stelle u
  const wrongs: Wrong[] = []
  const fails = (holds: (y: EVal, m: EVal, u: number) => boolean) => s.us.some((u) => !holds(termExact(fn.f, u)!, termExact(fn.d, u)!, u))
  if (fails((y, m, u) => evEq(py, evAdd(evScale(m, rat(u - px)), y)))) wrongs.push({ content: math(eq(pyL, dU, uMinus(px), fU)), rule: 'unt-tan-p-order' })
  if (fails((y, m, u) => evEq(py, evAdd(evScale(y, rat(px - u)), m)))) wrongs.push({ content: math(eq(pyL, fU, minusU(`${px}`), dU)), rule: 'unt-tan-swap' })
  const pyR = evRational(py)
  if (pyR && isInteger(pyR) && Number(pyR.n) !== px && fails((y, m, u) => evEq(evOf(rat(px)), evAdd(evScale(m, ratSub(pyR, rat(u))), y))))
    wrongs.push({ content: math(eq(`${px}`, dU, minusU(pyL), fU)), rule: 'unt-tan-p-xy' })
  return choiceStep(rng, {
    id: 'ansatz',
    title: 'Bedingung für die Berührstelle',
    question: `Die Tangente an einer noch unbekannten Stelle $u$ ist $t(x) = f'(u)\\,(x - u) + f(u)$. Welche Gleichung muss $u$ erfüllen, damit sie durch $P$ geht?`,
    correct: math(correct),
    wrongs,
    hint: `$P$ liegt auf $t$, wenn $t(x_P) = y_P$ ist: Setze die $x$-Koordinate von $P$ für $x$ ein und die $y$-Koordinate links.`,
    explanation: {
      detailed: `Die Tangente an der Stelle $u$ hat die Steigung $f'(u)$ und geht durch $\\left(u \\mid f(u)\\right)$: $t(x) = f'(u)\\,(x - u) + f(u)$. $P\\left(${px} \\mid ${pyL}\\right)$ liegt auf ihr, wenn $t(${px}) = ${pyL}$ ist. Mit $f(u) = ${fU}$ und $f'(u) = ${dU}$: $${correct}$.`,
      short: '$P$ in die Tangente an der Stelle $u$ einsetzen.',
    },
    established: [correct],
    card: CURVE_CARD.tanDurch,
  })
}

function touchStep(rng: Rng, s: Through): GuidedStep {
  const { fn, px, py, T, us, rest } = s
  const correct = xsText(us, 'u')
  const wrongs: Wrong[] = []
  const negs = us.map((u) => -u)
  if (!negs.every((u) => us.includes(u))) wrongs.push({ content: xsText([...negs].sort((a, b) => a - b), 'u'), rule: 'unt-root-sign' })
  if (us.length >= 2) {
    // eine Lösung vergessen: genau eine Stelle fällt weg (vorher zog filter je Stelle eine neue Zahl, so fielen manchmal beide oder keine weg;
    // Befund der Prüfung zu 7c). Gleich viele Zahlen gezogen wie vorher, damit die Nummern dieselben Aufgaben bauen
    const draws = us.map(() => rng.int(0, us.length - 1))
    wrongs.push({ content: xsText(us.filter((_, i) => i !== draws[0]), 'u'), rule: 'unt-tan-p-one' })
  }
  wrongs.push({ content: `$u = ${px}$`, rule: 'unt-tan-p-touch' })
  const flipped = touchPoly(fn, px, evRational(py)!, true)
  const fr = flipped ? rationalRoots(flipped) : null
  if (fr && fr.length > 0 && smallRats(fr) && !sameRats(fr, us.map((u) => rat(u)))) wrongs.push({ content: ratsText(fr, 'u'), rule: 'unt-tan-p-order' })
  const TL = inU(ratPolyLatex(T))
  const pole = s.pole
  const prep =
    fn.family === 'gebrochen'
      ? `Mit $${pole === 0 ? 'u^{2}' : `(${inU(linLatex(pole!))})^{2}`}$ malnehmen (an der Polstelle $u = ${pole}$ gibt es keine Tangente), ausmultiplizieren und alles auf eine Seite bringen`
      : fn.family === 'efunktion'
        ? `${isZero(eConst(fn)) ? '' : `Die Zahl $${ratLatex(eConst(fn))}$ steht auf beiden Seiten und fällt weg. `}$${inU(expLatex(fn.f.parts[0].k))}$ ist nie $0$: Durch $${inU(expLatex(fn.f.parts[0].k))}$ teilen, ausmultiplizieren und alles auf eine Seite bringen`
        : 'Ausmultiplizieren und alles auf eine Seite bringen'
  let solve: string
  if (polyDeg(T) === 1) solve = `$${TL} = 0$ hat die Lösung ${correct}.`
  else if (polyDeg(rest) === 0) {
    const guess = polyDeg(T) >= 3 ? ` Eine Lösung raten (Teiler der Zahl ohne $u$), dann Polynomdivision.` : ''
    solve = `$${TL} = 0$.${guess} Zerlegen: $${inU(factoredLatex(lead(T), us))} = 0$, also ${correct}.`
  } else
    solve = `$${TL} = 0$. Eine Lösung raten (Teiler der Zahl ohne $u$), dann Polynomdivision: $${inU(factoredLatex(ONE, us))}\\left(${inU(ratPolyLatex(rest))}\\right) = 0$. Der zweite Faktor hat keine Nullstelle (Diskriminante kleiner als $0$), also nur ${correct}.`
  const count = us.length === 1 ? 'Eine Lösung: Es gibt genau eine Tangente durch $P$.' : `${us.length === 2 ? 'Zwei' : 'Drei'} Lösungen: ${us.length === 2 ? 'zwei' : 'drei'} Tangenten durch $P$.`
  return choiceStep(rng, {
    id: 'beruehrstellen',
    title: 'Berührstellen',
    question: 'Löse die Gleichung nach $u$. An welchen Stellen berühren die Tangenten durch $P$ den Graphen?',
    correct,
    wrongs,
    hint: 'Fasse zu einer Gleichung $\\ldots = 0$ in $u$ zusammen und löse sie. Jede Lösung ist eine Berührstelle, meist gibt es mehr als eine.',
    explanation: { detailed: `${prep} (wenn nötig mit einer Zahl malnehmen): ${solve} ${count}`, short: 'Jede Lösung $u$ ist eine Berührstelle.' },
    established: [us.map((u) => `u = ${u}`).join(',\\quad ')],
    card: CURVE_CARD.tanDurch,
  })
}

type Line = { readonly m: EVal; readonly b: EVal }
const linesText = (ls: readonly Line[], one = false) => listText(ls.map((l, i) => `$${one ? 't' : tName(i, ls.length)}(x) = ${lineLatex(l.m, l.b)}$`))
const sameLine = (a: Line, b: Line) => evEq(a.m, b.m) && evEq(a.b, b.b)

function throughLinesStep(rng: Rng, s: Through, ys: readonly EVal[], ms: readonly EVal[], lines: readonly Line[]): GuidedStep {
  const { fn, px, py, us } = s
  const wrongs: Wrong[] = []
  // mehrere falsche Geraden: nicht zweimal dieselbe und nicht genau die richtigen (Zufall bei u = 0)
  const addLines = (ls: readonly Line[], rule: string) => {
    const doubled = ls.some((l, i) => ls.findIndex((k) => sameLine(k, l)) !== i)
    const same = ls.every((l) => lines.some((k) => sameLine(k, l)))
    if (!doubled && !same) wrongs.push({ content: linesText(ls), rule })
  }
  addLines(us.map((u, i) => ({ m: ms[i], b: evAdd(ys[i], evScale(ms[i], rat(u))) })), 'unt-tan-eq-sign')
  addLines(us.map((_, i) => ({ m: ms[i], b: ys[i] })), 'unt-tan-eq-intercept')
  addLines(us.map((u, i) => ({ m: ys[i], b: evSub(ms[i], evScale(ys[i], rat(u))) })), 'unt-tan-swap')
  const mp = termExact(fn.d, px)
  if (mp && !evIsZero(mp)) {
    const l = { m: mp, b: evSub(py, evScale(mp, rat(px))) }
    if (evOk(l.b) && !lines.some((k) => sameLine(k, l))) wrongs.push({ content: linesText([l], true), rule: 'unt-tan-p-slope' })
  }
  if (lines.length >= 2) wrongs.push({ content: linesText([lines[0]], true), rule: 'unt-tan-p-one' })
  const each = us.map((u, i) => `$u = ${u}$: $f(${u}) = ${evLatex(ys[i])}$, $f'(${u}) = ${evLatex(ms[i])}$, also $${tName(i, us.length)}(x) = ${lineLatex(lines[i].m, lines[i].b)}$`)
  return choiceStep(rng, {
    id: 'tangenten-p',
    title: 'Tangenten durch P',
    question: `Wie ${us.length === 1 ? 'lautet die Tangente' : 'lauten die Tangenten'} durch $P$?`,
    correct: linesText(lines),
    wrongs,
    hint: 'Für jede Berührstelle $u$: Höhe $f(u)$ und Steigung $f\'(u)$ in $t(x) = f\'(u)\\,(x - u) + f(u)$ einsetzen. Die Steigung kommt von der Berührstelle, nicht von $P$.',
    explanation: {
      detailed: `${each.join('. ')}. Probe: ${listText(us.map((_, i) => `$${tName(i, us.length)}(${px}) = ${evLatex(py)}$`))}, jede Tangente geht durch $P$.`,
      short: 'Je Berührstelle $u$: $t(x) = f\'(u)\\,(x - u) + f(u)$.',
    },
    established: lines.map((l, i) => `${tName(i, lines.length)}(x) = ${lineLatex(l.m, l.b)}`),
    card: CURVE_CARD.tanDurch,
  })
}

function buildThrough(rng: Rng, level: Level, family: TangentFamily): KindBuilt | null {
  const s = throughSetup(rng, level, family)
  if (!s) return null
  const { fn, px, py, us } = s
  const ys = us.map((u) => termExact(fn.f, u))
  const ms = us.map((u) => termExact(fn.d, u))
  if (!ys.every(evOk) || !ms.every(evOk) || ms.some(evIsZero)) return null
  const lines: Line[] = us.map((u, i) => ({ m: ms[i], b: evSub(ys[i], evScale(ms[i], rat(u))) }))
  if (!lines.every((l) => evOk(l.b))) return null
  const steps = [derivStep(rng, fn), ansatzStep(rng, s), touchStep(rng, s), throughLinesStep(rng, s, ys, ms, lines)]
  const n = us.length
  const pyL = evLatex(py)
  const graphLines: TangentLine[] = lines.map((l, i) => ({ m: evNumber(l.m), b: evNumber(l.b), label: tName(i, n) }))
  const points: TangentPoint[] = [...us.map((u, i) => ({ x: u, y: evNumber(ys[i]), label: bName(i, n) })), { x: px, y: evNumber(py), label: 'P' }]
  const mp = termExact(fn.d, px)
  // nur, wenn diese Gerade keine der Tangenten ist (f' kann bei x_P denselben Wert haben wie an einer Berührstelle)
  const pLine = mp && !evIsZero(mp) ? { m: mp, b: evSub(py, evScale(mp, rat(px))) } : null
  const mistake = mp && pLine && !lines.some((l) => sameLine(l, pLine)) ? { line: { m: evNumber(mp), b: evNumber(py) - evNumber(mp) * px }, caption: `Rot: die Gerade durch $P$ mit der Steigung $f'(${px})$. Sie berührt den Graphen nicht: $P$ ist kein Punkt des Graphen, die Steigung gehört zur Berührstelle.` } : undefined
  const caption = n === 1 ? 'Durch $P$ geht genau eine Tangente; sie berührt den Graphen in $B$.' : `Durch $P$ gehen ${n === 2 ? 'zwei' : 'drei'} Tangenten; jede berührt den Graphen in ihrem eigenen Punkt.`
  const resultGraph = tangentGraph(fn, graphLines, points, caption, mistake ? { mistake } : {})
  const touches = us.map((u, i) => ({ u, y: evNumber(ys[i]), m: evNumber(ms[i]), b: evNumber(lines[i].b), name: tName(i, n), pointName: bName(i, n), latex: `${tName(i, n)}(x) = ${lineLatex(lines[i].m, lines[i].b)}` }))
  return {
    instruction: `Bestimme alle Tangenten an den Graphen von $f$, die durch den Punkt $P\\left(${px} \\mid ${pyL}\\right)$ gehen. $P$ liegt nicht auf dem Graphen.`,
    steps,
    functionLatex: `f(x) = ${fn.f.latex}`,
    resultLatex: `\\begin{gathered}${[`f'(x) = ${fn.d.latex}`, ...us.map((u, i) => `${pt(bName(i, n), u, ys[i])}\\colon\\ ${tName(i, n)}(x) = ${lineLatex(lines[i].m, lines[i].b)}`)].join(' \\\\ ')}\\end{gathered}`,
    resultGraph,
    resultTouch: touchInput(resultGraph, fn.f, fn.d, { x: px, y: evNumber(py), latex: pt('P', px, py) }, touches),
    ruleHint: {
      short: 'Tangente an der unbekannten Stelle $u$: $t(x) = f\'(u)\\,(x - u) + f(u)$; $P$ einsetzen und nach $u$ auflösen.',
      detailed: 'Weil $P$ nicht auf dem Graphen liegt, ist die Berührstelle unbekannt. Nenne sie $u$: Die Tangente dort ist $t(x) = f\'(u)\\,(x - u) + f(u)$. $P$ liegt auf ihr, wenn $t(x_P) = y_P$ ist. Diese Gleichung in $u$ lösen; jede Lösung gibt eine Tangente.',
    },
    fn,
    x0: null,
    point: { x: px, y: py, name: 'P' },
    shape: fn.shape,
    pattern: `D${n}${sgn(px)}${polyDeg(s.T)}`,
    formLatex: fn.f.latex,
  }
}

// ---------------------------------------------------------------- parallele Tangenten

type Parallel = { readonly fn: TFn; readonly g: TFn; readonly gWrongs: readonly { readonly latex: string; readonly rule: string }[]; readonly gHow: string; readonly xs: readonly number[]; readonly solve: string; readonly onlyF: { readonly xs?: readonly Rational[]; readonly text?: string } | null; readonly gKind: string; readonly hd?: Poly; readonly hc?: Rational }

function nonZero(rng: Rng, lo: number, hi: number): number {
  const v = rng.int(lo, hi - 1)
  return v >= 0 ? v + 1 : v
}

// f'(x) = 0 lösen (der Fehler „g vergessen“): Stellen, „keine Stelle“ oder null, wenn die Lösungen nicht rational sind
function onlyFOf(fd: Poly): Parallel['onlyF'] {
  const rr = rationalRoots(fd)
  if (!rr) return null
  if (rr.length === 0) return { text: 'keine Stelle' }
  return smallRats(rr) ? { xs: rr } : null
}

function parallelSetup(rng: Rng, level: Level, family: TangentFamily): Parallel | null {
  if (family === 'gebrochen') {
    const [m, s, a, r] = [rng.pick([1, -1, 2, -2, 3]), rng.pick([1, 2]), rng.pick([1, 2, -1, 3]), rng.int(-2, 2)]
    const z = m * s * s
    const b = -a * r - z
    if (b === 0 || Math.abs(b) > 12) return null
    const fn = quot1Of(a, b, r)
    if (!fn) return null
    const g = polyTFn(poly(rng.int(-4, 4), m), 'gl')
    const den = r === 0 ? 'x^{2}' : `(${linLatex(r)})^{2}`
    const xs = [r - s, r + s]
    return {
      fn,
      g,
      gWrongs: isZero(g.polyF![0]) ? [] : [{ latex: ratPolyLatex(polyAdd(poly(m), poly(g.polyF![0]))), rule: 'unt-tan-d-const' }],
      gHow: `Eine Gerade hat überall dieselbe Steigung: $g'(x) = ${m}$.`,
      xs,
      solve: `Parallel heißt: gleiche Steigung. $f'(x) = g'(x)$: $${fn.d.latex} = ${m}$. Mit $${den}$ malnehmen${m === 1 ? '' : ` und durch $${m}$ teilen`}: $${den} = ${s * s}$, also $${linLatex(r)} = ${s}$ oder $${linLatex(r)} = ${-s}$: ${xsText(xs)}.`,
      onlyF: { text: 'keine Stelle' },
      gKind: 'l',
    }
  }
  if (family === 'efunktion') {
    const k = level >= 4 ? rng.pick([1, -1, 2, -2]) : rng.pick([1, -1])
    const roots = level === 3 && rng.chance(0.4) ? [rng.int(-3, 3)] : pickDistinct(rng, 2, -3, 3)
    if (!roots) return null
    const ld = rng.pick([1, -1, 2])
    const Q = polyFromRoots(rat(ld), roots)
    const P = solveForP(Q, k)
    if (maxDen(P) > (level >= 4 ? 2 : 1) || maxNum(P) > 20) return null
    const c = rng.pick([1, 2, -1, 3, -2])
    const fP = polyAdd(P, poly(c))
    if (polyDeg(fP) < 1) return null
    const fn = polyExpTFn(fP, k, `pe${polyDeg(fP)}`)
    const g = polyExpTFn(poly(c), k, 'ge')
    const eL = expLatex(k)
    return {
      fn,
      g,
      gWrongs: k !== 1 ? [{ latex: `${coefLatex(rat(c))}${eL}`, rule: 'unt-tan-d-chain' }] : [],
      gHow: `Kettenregel: $\\left(e^{kx}\\right)' = k\\,e^{kx}$, also $g'(x) = ${g.d.latex}$.`,
      xs: [...roots].sort((u, v) => u - v),
      solve: `Parallel heißt: gleiche Steigung. $f'(x) = g'(x)$: $${fn.d.latex} = ${g.d.latex}$. Alles auf eine Seite, $${eL}$ ausklammern: $${polyDeg(Q) === 0 ? ratPolyLatex(Q) : `\\left(${ratPolyLatex(Q)}\\right)`}${eL} = 0$. $${eL}$ ist nie $0$: $${ratPolyLatex(Q)} = ${factoredLatex(rat(ld), roots)} = 0$, also ${xsText([...roots].sort((u, v) => u - v))}.`,
      onlyF: onlyFOf(fn.d.parts[0].poly),
      gKind: 'e',
      hd: Q,
      hc: rat(ld),
    }
  }
  // Polynome: g Gerade (Stufe 3), Parabel oder kubisch; f = g + h mit h' aus ganzen Nullstellen
  const gDeg = level === 3 ? rng.pick([1, 1, 2]) : level === 4 ? rng.pick([1, 2]) : rng.pick([2, 3, 1])
  const gPoly =
    gDeg === 1 ? poly(rng.int(-5, 5), nonZero(rng, -4, 4)) : gDeg === 2 ? poly(rng.int(-4, 4), rng.int(-4, 4), nonZero(rng, -2, 2)) : poly(rng.int(-3, 3), rng.int(-3, 3), rng.int(-2, 2), rng.pick([1, -1]))
  const roots = level === 3 && rng.chance(0.3) ? [rng.int(-3, 3)] : pickDistinct(rng, 2, -3, 4)
  if (!roots) return null
  const base = polyFromRoots(ONE, roots)
  const M = integrate(base, ZERO).reduce((m, c) => (m / gcd(m, c.d)) * c.d, 1n)
  const c = rat(Number(M) * (rng.chance(0.3) ? 2 : 1) * (rng.chance(0.4) ? -1 : 1))
  const hd = polyScale(base, c)
  const fPoly = polyAdd(integrate(hd, rat(rng.int(-4, 4))), gPoly)
  if (polyDeg(fPoly) < 2 || maxNum(fPoly) > 40 || !fPoly.every(isInteger)) return null
  const fn = polyTFn(fPoly, `d${polyDeg(fPoly)}`)
  const g = polyTFn(gPoly, `g${gDeg}`)
  const xs = [...roots].sort((u, v) => u - v)
  const fdL = fn.d.latex
  const gdL = g.d.latex
  const hdL = ratPolyLatex(hd)
  const diff = `${polyDeg(fn.d.parts[0].poly) === 0 ? fdL : `\\left(${fdL}\\right)`} - ${polyDeg(gPoly) <= 1 ? paren(gdL) : `\\left(${gdL}\\right)`}`
  const solved = roots.length === 1 ? `$${hdL} = 0$ hat die Lösung ${xsText(xs)}.` : `$${hdL} = ${factoredLatex(c, roots)} = 0$, also ${xsText(xs)}.`
  return {
    fn,
    g,
    gWrongs: g.dWrongs.filter((w) => !sameTerm(w.term, g.d)).map((w) => ({ latex: w.term.latex, rule: w.rule })),
    gHow: gDeg === 1 ? `Eine Gerade hat überall dieselbe Steigung: $g'(x) = ${gdL}$.` : `Potenzregel: $g'(x) = ${gdL}$.`,
    xs,
    solve: `Parallel heißt: gleiche Steigung. $f'(x) = g'(x) \\;\\Leftrightarrow\\; f'(x) - g'(x) = 0$: $${diff} = ${hdL}$. ${solved}`,
    onlyF: onlyFOf(fn.d.parts[0].poly),
    gKind: `p${gDeg}`,
    hd,
    hc: c,
  }
}

function parallelDerivStep(rng: Rng, p: Parallel): GuidedStep {
  const { fn, g } = p
  const both = (fd: string, gd: string) => `f'(x) = ${fd},\\quad g'(x) = ${gd}`
  const wrongs: Wrong[] = [
    ...fn.dWrongs.filter((w) => !sameTerm(w.term, fn.d)).map((w) => ({ content: math(both(w.term.latex, g.d.latex)), rule: w.rule })),
    ...p.gWrongs.map((w) => ({ content: math(both(fn.d.latex, w.latex)), rule: w.rule })),
  ]
  return choiceStep(rng, {
    id: 'ableitungen',
    title: 'Ableitungen',
    question: 'Bestimme die Ableitungen $f\'(x)$ und $g\'(x)$.',
    correct: math(both(fn.d.latex, g.d.latex)),
    wrongs,
    hint: fn.dHint,
    explanation: { detailed: `${fn.dHow} Für $g$: ${p.gHow}`, short: fn.dHint },
    established: [both(fn.d.latex, g.d.latex)],
    card: CURVE_CARD.tanAbleiten,
  })
}

function parallelSolveStep(rng: Rng, p: Parallel, line: boolean): GuidedStep {
  const xs = p.xs.map((x) => rat(x))
  const wrongs: Wrong[] = []
  const add = (ws: readonly Rational[] | null, rule: string) => {
    if (ws && ws.length > 0 && !sameRats(ws, xs)) wrongs.push({ content: ratsText([...ws].sort(ratCmp)), rule })
  }
  add(xs.map((x) => ratNeg(x)), 'unt-root-sign')
  if (xs.length >= 2) add([xs[rng.int(0, xs.length - 1)]], 'unt-tan-par-missing')
  if (xs.length >= 2 && xs.some((x) => isZero(x))) add(xs.filter((x) => !isZero(x)), 'unt-x-lost')
  if (p.hd && polyDeg(p.hd) === 1 && !isZero(p.hd[0])) add([ratNeg(p.hd[0])], 'unt-tan-par-divide')
  if (p.onlyF?.text) wrongs.push({ content: p.onlyF.text, rule: 'unt-tan-par-only-f' })
  else if (p.onlyF?.xs) add(p.onlyF.xs, 'unt-tan-par-only-f')
  return choiceStep(rng, {
    id: 'stellen-par',
    title: 'Stellen mit parallelen Tangenten',
    question: line ? 'An welchen Stellen ist die Tangente an den Graphen von $f$ parallel zur Geraden $g$?' : 'An welchen Stellen haben die Graphen von $f$ und $g$ parallele Tangenten?',
    correct: xsText(p.xs),
    wrongs,
    hint: 'Parallele Geraden haben dieselbe Steigung. Löse also $f\'(x) = g\'(x)$, nicht $f\'(x) = 0$.',
    explanation: { detailed: p.solve, short: 'Parallel: $f\'(x) = g\'(x)$.' },
    established: [p.xs.map((x) => `x = ${x}`).join(',\\quad ')],
    card: CURVE_CARD.tanParallel,
  })
}

function parallelSlopeStep(rng: Rng, p: Parallel, ms: readonly EVal[]): GuidedStep {
  const { fn, xs } = p
  const text = (vs: readonly EVal[]) => listText(xs.map((x, i) => `bei $x = ${x}$: $m = ${evLatex(vs[i])}$`))
  const wrongs: Wrong[] = []
  if (ms.some((m) => !evIsZero(m))) wrongs.push({ content: text(xs.map(() => [])), rule: 'unt-tan-par-zero' })
  const fs = xs.map((x) => termExact(fn.f, x))
  if (fs.every((v): v is EVal => v !== null) && fs.some((v, i) => !evEq(v, ms[i]))) wrongs.push({ content: text(fs), rule: 'unt-tan-swap' })
  const minus = xs.map((x) => termExact(fn.d, -x))
  if (xs.some((x) => x !== 0) && minus.every((v): v is EVal => v !== null)) wrongs.push({ content: text(minus), rule: 'unt-tan-y-minus' })
  const times = xs.map((x) => powerTimes(fn, x, true) ?? termExact(fn.d, x))
  if (fn.polyF && times.every((v): v is EVal => v !== null)) wrongs.push({ content: text(times), rule: 'unt-tan-power-times' })
  return choiceStep(rng, {
    id: 'steigung',
    title: 'Gemeinsame Steigung',
    question: 'Welche Steigung haben die parallelen Tangenten an diesen Stellen?',
    correct: text(ms),
    wrongs,
    hint: 'Setze jede Stelle in $f\'$ ein (oder in $g\'$: An diesen Stellen kommt dasselbe heraus).',
    explanation: {
      detailed: `${listText(xs.map((x, i) => `$f'(${x}) = g'(${x}) = ${evLatex(ms[i])}$`))}. Die beiden Tangenten an einer Stelle haben dieselbe Steigung, sind aber verschiedene Geraden: Sie liegen parallel nebeneinander.`,
      short: 'Steigung $m = f\'(x_0) = g\'(x_0)$.',
    },
    established: xs.map((x, i) => `x = ${x}\\colon\\ m = ${evLatex(ms[i])}`),
    card: CURVE_CARD.tanParallel,
  })
}

function buildParallel(rng: Rng, level: Level, family: TangentFamily): KindBuilt | null {
  const p = parallelSetup(rng, level, family)
  if (!p) return null
  const { fn, g, xs } = p
  if (new Set(xs).size !== xs.length || xs.some((x) => Math.abs(x) > 4)) return null
  const ms = xs.map((x) => termExact(fn.d, x))
  const fs = xs.map((x) => termExact(fn.f, x))
  const gs = xs.map((x) => termExact(g.f, x))
  if (!ms.every(evOk) || !fs.every(evOk) || !gs.every(evOk)) return null
  // Gegenprobe der Konstruktion: f' = g' an jeder Stelle, und die Graphen haben dort verschiedene Punkte
  if (xs.some((x, i) => { const gd = termExact(g.d, x); return !gd || !evEq(ms[i], gd) || evEq(fs[i], gs[i]) })) return null
  const line = p.gKind === 'l' || p.gKind === 'p1'
  const steps = [parallelDerivStep(rng, p), parallelSolveStep(rng, p, line), parallelSlopeStep(rng, p, ms)]
  const graphLines: TangentLine[] = []
  const points: TangentPoint[] = []
  xs.forEach((x, i) => {
    const m = evNumber(ms[i])
    for (const y of [evNumber(fs[i]), evNumber(gs[i])]) {
      graphLines.push({ m, b: y - m * x, short: x })
      points.push({ x, y })
    }
  })
  const instruction = line
    ? 'An welchen Stellen ist die Tangente an den Graphen von $f$ parallel zur Geraden $g$? Gib dort die Steigung an.'
    : 'An welchen Stellen haben die Graphen von $f$ und $g$ parallele Tangenten? Gib dort die Steigung an.'
  return {
    instruction,
    steps,
    functionLatex: `f(x) = ${fn.f.latex},\\quad g(x) = ${g.f.latex}`,
    resultLatex: `\\begin{gathered}${[`f'(x) = ${fn.d.latex},\\quad g'(x) = ${g.d.latex}`, ...xs.map((x, i) => `x = ${x}\\colon\\ m = f'(${x}) = g'(${x}) = ${evLatex(ms[i])}`)].join(' \\\\ ')}\\end{gathered}`,
    resultGraph: tangentGraph(fn, graphLines, points, line ? 'An diesen Stellen hat der Graph von $f$ dieselbe Steigung wie die Gerade $g$: Die Tangente ist parallel zu $g$.' : 'An diesen Stellen haben $f$ und $g$ dieselbe Steigung: Die Tangenten an beide Graphen sind parallel.', { second: g, focus: true, margin: 2 }),
    ruleHint: {
      short: 'Parallele Tangenten: gleiche Steigung, also $f\'(x) = g\'(x)$.',
      detailed: 'Zwei Geraden sind parallel, wenn sie dieselbe Steigung haben. Die Tangente an $f$ hat die Steigung $f\'(x)$, die an $g$ die Steigung $g\'(x)$. Löse also $f\'(x) = g\'(x)$ (bei einer Geraden $g$ ist $g\'$ ihre Steigung) und setze die Stellen in $f\'$ ein.',
    },
    fn,
    g,
    x0: null,
    shape: `${fn.shape}${p.gKind}`,
    pattern: `P${xs.length}${p.gKind}${xs.map(sgn).join('')}`,
    formLatex: `${fn.f.latex};${g.f.latex}`,
  }
}

// ---------------------------------------------------------------- Funktionenschar mit Parameter

// f_a = a · u + v; Schreibweisen mit dem Buchstaben a bzw. mit einem Wert
type ParamFn = {
  readonly shape: string
  readonly family: TangentFamily
  readonly u: TTerm
  readonly du: TTerm
  readonly v: TTerm
  readonly dv: TTerm
  readonly latex: string
  readonly dLatex: string
  // falsche Ableitungen (mit dem Buchstaben a)
  readonly dWrongs: readonly { readonly latex: string; readonly rule: string }[]
  readonly dHow: string
  // die Funktion mit einem Wert für a
  readonly at: (a: Rational) => TFn
}

const T = (parts: TTerm['parts'], den?: TTerm['den']): TTerm => ({ parts, ...(den ? { den } : {}), latex: '' })
const mono = (c: Rational, n: number): Poly => poly(...Array.from({ length: n }, () => ZERO), c)
// Glieder absteigend nach der Hochzahl zu einer Summe (jedes Glied mit eigenem Vorzeichen)
const joinTerms = (ts: readonly string[]) => ts.reduce((acc, t) => (acc === '' ? t : plusLatex(acc, t)), '')
// Polynom V mit a · x^n an seinem Platz
function polyWithA(V: Poly, n: number, aBody: string): string {
  const terms: [number, string][] = []
  V.forEach((c, k) => {
    if (!isZero(c)) terms.push([k, ratPolyLatex(mono(c, k))])
  })
  terms.push([n, aBody])
  return joinTerms(terms.sort((p, q) => q[0] - p[0]).map(([, t]) => t))
}
const xPow = (n: number) => (n === 0 ? '' : n === 1 ? 'x' : `x^{${n}}`)

function concreteFn(family: TangentFamily, shape: string, f: TTerm, d: TTerm, polyF?: Poly): TFn {
  return { family, shape, f, d, dWrongs: [], dHow: '', dHint: '', crit: null, solve: '', solveWrongs: [], x0s: [], expr: termExpr(f), ...(polyF ? { polyF } : {}) }
}

function paramFn(rng: Rng, level: Level, family: TangentFamily): ParamFn | null {
  if (family === 'polynome') {
    const n = rng.pick([2, 3, 1, 2])
    const top = rng.pick([2, 3])
    const V = poly(...Array.from({ length: Math.max(top, n) + 1 }, (_, k) => (k === n ? 0 : k === top && k !== n ? rng.pick([1, -1, 2]) : rng.int(-4, 4))))
    if (polyDeg(polyAdd(V, mono(ONE, n))) < 2 || polyDeg(V) < 1) return null
    const dV: Poly = V.slice(1).map((c, k) => ratMul(c, rat(k + 1)))
    const dvPoly = dV.length === 0 ? [ZERO] : dV
    const aD = n === 1 ? 'a' : `${n === 2 ? '2' : '3'}a${xPow(n - 1)}`
    const dLatex = polyWithA(poly(...dvPoly), n - 1, aD)
    const withOne = ratPolyLatex(polyAdd(poly(...dvPoly), mono(rat(n), n - 1)))
    const dWrongs = [
      { latex: xPow(n), rule: 'unt-tan-a-wrt' },
      { latex: withOne, rule: 'unt-tan-a-drop' },
      ...(isZero(V[0]) ? [] : [{ latex: plusLatex(dLatex, ratLatex(V[0])), rule: 'unt-tan-d-const' }]),
    ]
    return {
      shape: `a${n}${polyDeg(V)}`,
      family,
      u: T([{ poly: mono(ONE, n), k: 0 }]),
      du: T([{ poly: mono(rat(n), n - 1), k: 0 }]),
      v: T([{ poly: V, k: 0 }]),
      dv: T([{ poly: poly(...dvPoly), k: 0 }]),
      latex: polyWithA(V, n, `a${xPow(n)}`),
      dLatex,
      dWrongs,
      dHow: `Abgeleitet wird nach $x$; $a$ ist eine feste Zahl und bleibt als Faktor stehen: $\\left(a${xPow(n)}\\right)' = ${aD}$. Die übrigen Glieder mit der Potenzregel, die Zahl ohne $x$ fällt weg. Zusammen: $f_a'(x) = ${dLatex}$.`,
      at: (a) => {
        const F = polyAdd(V, mono(a, n))
        const tf = polyTFn(F, 'a')
        return concreteFn('polynome', 'a', tf.f, tf.d, F)
      },
    }
  }
  if (family === 'efunktion') {
    const k = level >= 4 ? rng.pick([1, -1, 2, -2]) : rng.pick([1, -1])
    const eL = expLatex(k)
    if (level >= 4 && rng.chance(0.4)) {
      // f_a = c · e^{kx} + a · x
      const c = rng.pick([1, 2, -1, 3])
      const cE = `${coefLatex(rat(c))}${eL}`
      const dcE = `${coefLatex(rat(c * k))}${eL}`
      const dLatex = plusLatex(dcE, 'a')
      return {
        shape: `ax${k}`,
        family,
        u: T([{ poly: poly(0, 1), k: 0 }]),
        du: T([{ poly: poly(1), k: 0 }]),
        v: T([{ poly: poly(c), k }]),
        dv: T([{ poly: poly(c * k), k }]),
        latex: plusLatex(cE, 'ax'),
        dLatex,
        dWrongs: [
          { latex: 'x', rule: 'unt-tan-a-wrt' },
          { latex: plusLatex(dcE, '1'), rule: 'unt-tan-a-drop' },
          ...(k !== 1 ? [{ latex: plusLatex(cE, 'a'), rule: 'unt-tan-d-chain' }] : []),
        ],
        dHow: `Abgeleitet wird nach $x$; $a$ ist eine feste Zahl: $(a\\,x)' = a$. Kettenregel: $\\left(${cE}\\right)' = ${dcE}$. Zusammen: $f_a'(x) = ${dLatex}$.`,
        at: (a) => {
          const f = T([{ poly: poly(c), k }, { poly: poly(ZERO, a), k: 0 }])
          const d = T([{ poly: poly(c * k), k }, { poly: poly(a), k: 0 }])
          return concreteFn('efunktion', 'ax', { ...f, latex: plusLatex(cE, ratPolyLatex(poly(ZERO, a))) }, { ...d, latex: plusLatex(dcE, ratLatex(a)) })
        },
      }
    }
    // f_a = a · e^{kx} + V(x)
    const V = rng.chance(0.5) ? poly(rng.int(-4, 4), nonZero(rng, -3, 3)) : poly(rng.int(-3, 3), rng.int(-3, 3), rng.pick([1, -1]))
    const dV: Poly = V.slice(1).map((c, j) => ratMul(c, rat(j + 1)))
    const aE = `a\\,${eL}`
    const daE = `${k === 1 ? '' : k === -1 ? '-' : k}a\\,${eL}`
    const dLatex = plusLatex(daE, ratPolyLatex(poly(...dV)))
    const dWrongs = [
      { latex: eL, rule: 'unt-tan-a-wrt' },
      { latex: plusLatex(`${coefLatex(rat(k))}${eL}`, ratPolyLatex(poly(...dV))), rule: 'unt-tan-a-drop' },
      ...(k !== 1 ? [{ latex: plusLatex(aE, ratPolyLatex(poly(...dV))), rule: 'unt-tan-d-chain' }] : []),
      ...(isZero(V[0]) ? [] : [{ latex: plusLatex(dLatex, ratLatex(V[0])), rule: 'unt-tan-d-const' }]),
    ]
    return {
      shape: `ae${polyDeg(V)}${k}`,
      family,
      u: T([{ poly: poly(1), k }]),
      du: T([{ poly: poly(k), k }]),
      v: T([{ poly: V, k: 0 }]),
      dv: T([{ poly: poly(...dV), k: 0 }]),
      latex: plusLatex(aE, ratPolyLatex(V)),
      dLatex,
      dWrongs,
      dHow: `Abgeleitet wird nach $x$; $a$ ist eine feste Zahl und bleibt als Faktor stehen. Kettenregel: $\\left(a\\,${eL}\\right)' = ${daE}$. Die übrigen Glieder mit der Potenzregel, die Zahl ohne $x$ fällt weg. Zusammen: $f_a'(x) = ${dLatex}$.`,
      at: (a) => {
        const f = T([{ poly: poly(a), k }, { poly: V, k: 0 }])
        const d = T([{ poly: poly(ratMul(a, rat(k))), k }, { poly: poly(...dV), k: 0 }])
        return concreteFn('efunktion', 'ae', { ...f, latex: plusLatex(`${coefLatex(a)}${eL}`, ratPolyLatex(V)) }, { ...d, latex: plusLatex(`${coefLatex(ratMul(a, rat(k)))}${eL}`, ratPolyLatex(poly(...dV))) })
      },
    }
  }
  // gebrochen-rational: f_a = V + a/(x − r) oder (x + a)/(x − r)
  const r = rng.int(-2, 2)
  const D = poly(-r, 1)
  const den = linLatex(r)
  const den2 = r === 0 ? 'x^{2}' : `(${den})^{2}`
  if (rng.chance(0.5)) {
    const V = poly(rng.int(-4, 4), nonZero(rng, -3, 3))
    const m = V[1]
    const dLatex = plusLatex(ratLatex(m), `-${fracLatex('a', den2)}`)
    return {
      shape: `ag1${sgn(r)}`,
      family,
      u: T([{ poly: poly(1), k: 0 }], { poly: D, power: 1 }),
      du: T([{ poly: poly(-1), k: 0 }], { poly: D, power: 2 }),
      v: T([{ poly: V, k: 0 }]),
      dv: T([{ poly: poly(m), k: 0 }]),
      latex: plusLatex(ratPolyLatex(V), fracLatex('a', den)),
      dLatex,
      dWrongs: [
        { latex: fracLatex('1', den), rule: 'unt-tan-a-wrt' },
        { latex: plusLatex(ratLatex(m), `-${fracLatex('1', den2)}`), rule: 'unt-tan-a-drop' },
        ...(isZero(V[0]) ? [] : [{ latex: plusLatex(dLatex, ratLatex(V[0])), rule: 'unt-tan-d-const' }]),
      ],
      dHow: `Abgeleitet wird nach $x$; $a$ ist eine feste Zahl und bleibt als Faktor stehen: $\\left(${fracLatex('a', den)}\\right)' = -${fracLatex('a', den2)}$ (wie $\\left(\\frac{1}{x}\\right)' = -\\frac{1}{x^{2}}$). Zusammen: $f_a'(x) = ${dLatex}$.`,
      at: (a) => {
        const f = T([{ poly: polyAdd(poly(a), polyMul(V, D)), k: 0 }], { poly: D, power: 1 })
        const d = T([{ poly: polyAdd(poly(ratNeg(a)), polyScale(polyMul(D, D), m)), k: 0 }], { poly: D, power: 2 })
        const fr = (c: Rational, bottom: string) => (ratSign(c) < 0 ? `-${fracLatex(ratLatex(ratNeg(c)), bottom)}` : fracLatex(ratLatex(c), bottom))
        return concreteFn('gebrochen', 'ag1', { ...f, latex: plusLatex(ratPolyLatex(V), fr(a, den)) }, { ...d, latex: plusLatex(ratLatex(m), fr(ratNeg(a), den2)) })
      },
    }
  }
  // (x + a)/(x − r): f' = (−a − r)/(x − r)²
  const top = 'x + a'
  const dTop = r === 0 ? 'a' : r > 0 ? `a + ${r}` : `a - ${-r}`
  const dLatex = `-${fracLatex(dTop, den2)}`
  return {
    shape: `ag2${sgn(r)}`,
    family,
    u: T([{ poly: poly(1), k: 0 }], { poly: D, power: 1 }),
    du: T([{ poly: poly(-1), k: 0 }], { poly: D, power: 2 }),
    v: T([{ poly: poly(0, 1), k: 0 }], { poly: D, power: 1 }),
    dv: T([{ poly: poly(-r), k: 0 }], { poly: D, power: 2 }),
    latex: fracLatex(top, den),
    dLatex,
    dWrongs: [
      { latex: fracLatex('1', den), rule: 'unt-tan-a-wrt' },
      { latex: r === 0 ? '0' : r > 0 ? `-${fracLatex(`${r}`, den2)}` : fracLatex(`${-r}`, den2), rule: 'unt-tan-a-drop' },
      { latex: fracLatex(dTop, den2), rule: 'unt-tan-d-quot-sign' },
    ],
    dHow: `Quotientenregel mit $u = x + a$, $u' = 1$ ($a$ ist eine feste Zahl), $v = ${den}$, $v' = 1$: Zähler $${r === 0 ? 'x' : `(${den})`} - (x + a) =${r === 0 ? '-a' : r > 0 ? `-a - ${r}` : `-a + ${-r}`}$, also $f_a'(x) = ${dLatex}$.`,
    at: (a) => {
      const f = T([{ poly: poly(a, 1), k: 0 }], { poly: D, power: 1 })
      const z = ratSub(rat(-r), a)
      const d = T([{ poly: poly(z), k: 0 }], { poly: D, power: 2 })
      return concreteFn('gebrochen', 'ag2', { ...f, latex: fracLatex(ratPolyLatex(poly(a, 1)), den) }, { ...d, latex: ratSign(z) < 0 ? `-${fracLatex(ratLatex(ratNeg(z)), den2)}` : fracLatex(ratLatex(z), den2) })
    },
  }
}

// a · A + B mit dem Buchstaben a
type ALin = { readonly a: EVal; readonly b: EVal }
const aLatex = (l: ALin) => (evIsZero(l.a) ? evLatex(l.b) : lineLatex(l.a, l.b, 'a'))
const aAt = (l: ALin, a: Rational) => evAdd(evScale(l.a, a), l.b)
// a aus a · A + B = y (null, wenn A eine Summe oder 0 ist)
function solveA(l: ALin, y: EVal): EVal | null {
  if (evIsZero(l.a)) return null
  return evDiv(evSub(y, l.b), l.a)
}

function buildParameter(rng: Rng, level: Level, family: TangentFamily): KindBuilt | null {
  const pf = paramFn(rng, level, family)
  if (!pf) return null
  const pole = pf.u.den ? Number(ratNeg(pf.u.den.poly[0]).n) : null
  const x0 = rng.int(-2, 2)
  const px = rng.int(-3, 3)
  if (px === x0 || x0 === pole || px === pole) return null
  const ex = (t: TTerm, x: number) => termExact(t, x)
  const [U0, dU0, V0, dV0] = [ex(pf.u, x0), ex(pf.du, x0), ex(pf.v, x0), ex(pf.dv, x0)]
  if (!U0 || !dU0 || !V0 || !dV0) return null
  const Y: ALin = { a: U0, b: V0 }
  const M: ALin = { a: dU0, b: dV0 }
  // P liegt auf t: a · (U'(x₀)(px − x₀) + U(x₀)) + V'(x₀)(px − x₀) + V(x₀) = py
  const lin = (d: number): ALin => ({ a: evAdd(evScale(dU0, rat(d)), U0), b: evAdd(evScale(dV0, rat(d)), V0) })
  const S = lin(px - x0)
  if (evIsZero(S.a) || S.a.length !== 1) return null
  const as = level >= 5 ? [1, -1, 2, -2, 3, -3].map((v) => rat(v)).concat([rat(1, 2), rat(-1, 2), rat(3, 2)]) : [1, -1, 2, -2, 3, -3, 4].map((v) => rat(v))
  const a = family === 'gebrochen' ? rat(rng.pick([1, -1, 2, -2, 3, -3, 4])) : rng.pick(as)
  const py = aAt(S, a)
  const y0 = aAt(Y, a)
  const m = aAt(M, a)
  if (!evOk(py) || !evOk(y0) || !evOk(m) || evIsZero(m)) return null
  const b = evSub(y0, evScale(m, rat(x0)))
  if (!evOk(b)) return null
  const fn = pf.at(a)
  // g2 mit a = −r wäre konstant
  if (pf.shape.startsWith('ag2') && ratEq(a, rat(-pole!))) return null
  const aVal = evOf(a)
  const pyL = evLatex(py)

  // Schritt 1: Ableitung mit a
  const derivA = choiceStep(rng, {
    id: 'ableitung-a',
    title: 'Ableitung mit Parameter',
    question: 'Bestimme $f_a\'(x)$. Der Parameter $a$ ist eine feste Zahl.',
    correct: math(`f_a'(x) = ${pf.dLatex}`),
    wrongs: pf.dWrongs.map((w) => ({ content: math(`f_a'(x) = ${w.latex}`), rule: w.rule })),
    hint: 'Abgeleitet wird nach $x$. $a$ behandelst du wie eine Zahl: Als Faktor bleibt $a$ stehen, allein (ohne $x$) fällt es weg.',
    explanation: { detailed: pf.dHow, short: '$a$ wie eine feste Zahl behandeln.' },
    established: [`f_a'(x) = ${pf.dLatex}`],
    card: CURVE_CARD.tanParameter,
  })

  // Schritt 2: Höhe und Steigung an x₀ mit a
  const pc = (y: ALin, mm: ALin) => math(`f_a(${x0}) = ${aLatex(y)},\\quad f_a'(${x0}) = ${aLatex(mm)}`)
  const pointWrongs: Wrong[] = []
  if (!(evEq(Y.a, M.a) && evEq(Y.b, M.b))) pointWrongs.push({ content: pc(M, Y), rule: 'unt-tan-swap' })
  if (x0 !== 0) {
    const [u1, du1, v1, dv1] = [ex(pf.u, -x0), ex(pf.du, -x0), ex(pf.v, -x0), ex(pf.dv, -x0)]
    if (u1 && du1 && v1 && dv1) pointWrongs.push({ content: pc({ a: u1, b: v1 }, { a: du1, b: dv1 }), rule: 'unt-tan-y-minus' })
  }
  pointWrongs.push({ content: pc(Y, { a: [], b: evAdd(dU0, dV0) }), rule: 'unt-tan-a-drop' })
  const pointA = choiceStep(rng, {
    id: 'punkt-a',
    title: 'Höhe und Steigung mit Parameter',
    question: `Berechne $f_a(${x0})$ und $f_a'(${x0})$. Das Ergebnis enthält noch $a$.`,
    correct: pc(Y, M),
    wrongs: pointWrongs,
    hint: 'Setze $x_0$ in $f_a$ und in $f_a\'$ ein; $a$ bleibt als Buchstabe stehen.',
    explanation: { detailed: `Mit $x = ${x0}$: $f_a(${x0}) = ${aLatex(Y)}$ und $f_a'(${x0}) = ${aLatex(M)}$.`, short: 'Höhe aus $f_a$, Steigung aus $f_a\'$.' },
    established: [`f_a(${x0}) = ${aLatex(Y)},\\quad f_a'(${x0}) = ${aLatex(M)}`],
    card: CURVE_CARD.tanParameter,
  })

  // Schritt 3: a bestimmen
  const aWrongs: Wrong[] = []
  const addA = (v: EVal | null, rule: string) => {
    if (v && evOk(v) && !evEq(v, aVal)) aWrongs.push({ content: `$a = ${evLatex(v)}$`, rule })
  }
  const [uP, vP] = [ex(pf.u, px), ex(pf.v, px)]
  if (uP && vP) addA(solveA({ a: uP, b: vP }, py), 'unt-tan-p-touch')
  addA(solveA(lin(x0 - px), py), 'unt-tan-p-order')
  if (!evIsZero(S.b)) addA(evDiv(evAdd(py, S.b), S.a), 'unt-tan-a-sign')
  if (x0 !== 0) addA(solveA(lin(px), py), 'unt-tan-eq-intercept')
  // ohne „+ 0“, wenn f_a(x₀) = 0 ist
  const plusY = (head: string) => (evIsZero(Y.a) && evIsZero(Y.b) ? head : plusLatex(head, aLatex(Y)))
  const setIn = plusY(times(aLatex(M), `${px - x0}`))
  const tA = plusY(times(aLatex(M), x0 === 0 ? 'x' : `(${linX(x0)})`))
  const aStep = choiceStep(rng, {
    id: 'parameter',
    title: 'Parameter bestimmen',
    question: `Für welches $a$ geht die Tangente an der Stelle $x_0 = ${x0}$ durch $P\\left(${px} \\mid ${pyL}\\right)$?`,
    correct: `$a = ${evLatex(aVal)}$`,
    wrongs: aWrongs,
    hint: 'Stelle die Tangente mit $a$ auf: $t(x) = f_a\'(x_0)\\,(x - x_0) + f_a(x_0)$. Setze dann $P$ ein ($x = x_P$, $t(x_P) = y_P$) und löse nach $a$.',
    explanation: {
      detailed: `Tangente: $t(x) = ${tA}$. $P$ einsetzen: $${pyL} = ${setIn}$. Zusammenfassen: $${aLatex(S)} = ${pyL}$, also $a = ${evLatex(aVal)}$.`,
      short: '$P$ in die Tangente mit $a$ einsetzen, nach $a$ lösen.',
    },
    established: [`a = ${evLatex(aVal)}`],
    card: CURVE_CARD.tanParameter,
  })

  // Schritt 4: Tangente mit diesem a
  const eqStep = equationStep(rng, x0, y0, m)
  const steps = [derivA, pointA, aStep, eqStep]
  const aSub = `f_{${evLatex(aVal)}}`
  const caption = `Mit $a = ${evLatex(aVal)}$ geht die Tangente an der Stelle $x_0 = ${x0}$ durch $P$.`
  return {
    instruction: `Gegeben ist die Funktionenschar $f_a$ mit einer Zahl $a \\ne 0$. Bestimme $a$ so, dass die Tangente an den Graphen von $f_a$ an der Stelle $x_0 = ${x0}$ durch den Punkt $P\\left(${px} \\mid ${pyL}\\right)$ geht, und gib diese Tangente an.`,
    steps,
    functionLatex: `f_a(x) = ${pf.latex}`,
    resultLatex: `\\begin{gathered}${[`f_a'(x) = ${pf.dLatex}`, `a = ${evLatex(aVal)}\\colon\\ ${aSub}(x) = ${fn.f.latex}`, `${pointLatex('B', x0, y0)},\\ m = ${evLatex(m)}`, `t(x) = ${lineLatex(m, b)}`].join(' \\\\ ')}\\end{gathered}`,
    resultGraph: tangentGraph(fn, [{ m: evNumber(m), b: evNumber(b), label: 't' }], [{ x: x0, y: evNumber(y0), label: 'B' }, { x: px, y: evNumber(py), label: 'P' }], caption),
    ruleHint: {
      short: 'Tangente mit $a$ aufstellen, $P$ einsetzen, nach $a$ lösen.',
      detailed: 'Leite $f_a$ nach $x$ ab ($a$ bleibt eine Zahl). An der Stelle $x_0$: Höhe $f_a(x_0)$ und Steigung $f_a\'(x_0)$, beide mit $a$. Die Tangente $t(x) = f_a\'(x_0)\\,(x - x_0) + f_a(x_0)$ soll durch $P$ gehen: $t(x_P) = y_P$ ist eine Gleichung für $a$.',
    },
    fn,
    x0,
    point: { x: px, y: py, name: 'P' },
    shape: pf.shape,
    pattern: `A${sgn(x0)}${sgn(px)}${ratSign(a) < 0 ? 'm' : 'p'}${isInteger(a) ? '' : 'f'}`,
    formLatex: pf.latex,
  }
}

// ---------------------------------------------------------------- Liegt ein Punkt auf der Tangente?

function buildOnLine(rng: Rng, level: Level, family: TangentFamily): KindBuilt | null {
  const shapes = TANGENT_SHAPES[level][family]
  const total = shapes.reduce((s, [, w]) => s + w, 0)
  let r = rng.next() * total
  const shape = shapes.find(([, w]) => (r -= w) < 0)?.[0] ?? shapes[0][0]
  const fn = buildShape(rng, level, shape)
  if (!fn) return null
  const options = fn.x0s.filter((v) => !(fn.crit ?? []).some((c) => c.x === v))
  if (options.length === 0) return null
  const x0 = rng.pick(options)
  const y0 = termExact(fn.f, x0)
  const m = termExact(fn.d, x0)
  if (!evOk(y0) || !evOk(m) || evIsZero(m)) return null
  const b = evSub(y0, evScale(m, rat(x0)))
  if (!evOk(b)) return null
  const qx = rng.int(-3, 4)
  if (qx === x0) return null
  const fv = termExact(fn.f, qx)
  const tAt = (x: number, mm: EVal, bb: EVal) => evAdd(evScale(mm, rat(x)), bb)
  const tv = tAt(qx, m, b)
  const small = (v: EVal | null): v is EVal => evOk(v) && Math.abs(evNumber(v)) <= 120
  if (!small(fv) || !small(tv) || evEq(fv, tv)) return null
  const on = rng.chance(0.5)
  const qy = on ? tv : fv
  const qyL = evLatex(qy)
  const yes = (name: string) => `Ja: $${name}(${qx}) = ${qyL}$`
  const no = (name: string, v: EVal) => `Nein: $${name}(${qx}) = ${evLatex(v)} \\ne ${qyL}$`
  const verdict = (name: string, v: EVal) => (evEq(v, qy) ? yes(name) : no(name, v))
  const wrongs: Wrong[] = [{ content: verdict('f', fv), rule: 'unt-tan-q-graph' }]
  if (x0 !== 0) {
    wrongs.push({ content: verdict('t', tAt(qx, m, evAdd(y0, evScale(m, rat(x0))))), rule: 'unt-tan-eq-sign' })
    wrongs.push({ content: verdict('t', tAt(qx, m, y0)), rule: 'unt-tan-eq-intercept' })
  }
  if (on) wrongs.push({ content: 'Nein: Auf der Tangente liegt nur der Berührpunkt $B$', rule: 'unt-tan-q-only-b' })
  const inv = evRecip(m)
  if (!on && x0 === 0 && inv) wrongs.push({ content: verdict('t', tAt(qx, evNeg(inv), evAdd(y0, evScale(inv, rat(x0))))), rule: 'unt-tan-eq-normal' })
  const calc = plusLatex(times(evLatex(m), `${qx}`), evLatex(b))
  const steps = [
    derivStep(rng, fn),
    pointStep(rng, fn, x0, y0, m),
    equationStep(rng, x0, y0, m),
    choiceStep(rng, {
      id: 'liegt',
      title: 'Punkt auf der Tangente?',
      question: `Liegt der Punkt $Q\\left(${qx} \\mid ${qyL}\\right)$ auf der Tangente?`,
      correct: on ? yes('t') : no('t', tv),
      wrongs,
      hint: 'Setze die $x$-Koordinate von $Q$ in die Tangente $t$ ein (nicht in $f$) und vergleiche mit der $y$-Koordinate von $Q$.',
      explanation: {
        detailed: `$t(${qx}) = ${evIsZero(b) ? times(evLatex(m), `${qx}`) : calc} = ${evLatex(tv)}$. ${on ? `Das ist die $y$-Koordinate von $Q$: $Q$ liegt auf der Tangente (aber nicht auf dem Graphen, denn $f(${qx}) = ${evLatex(fv)}$).` : `Die $y$-Koordinate von $Q$ ist aber $${qyL}$: $Q$ liegt nicht auf der Tangente, nur auf dem Graphen.`}`,
        short: 'Punktprobe mit der Tangente: $t(x_Q) = y_Q$?',
      },
      established: [on ? `t(${qx}) = ${qyL}\\colon\\ Q \\text{ liegt auf } t` : `t(${qx}) = ${evLatex(tv)} \\ne ${qyL}\\colon\\ Q \\text{ liegt nicht auf } t`],
      card: CURVE_CARD.tangente,
    }),
  ]
  const [yn, mn, bn] = [evNumber(y0), evNumber(m), evNumber(b)]
  const mistake =
    x0 !== 0
      ? { line: { m: mn, b: yn + mn * x0 }, caption: `Rot: $t(x) = m\\,(x + ${x0 < 0 ? `(${x0})` : x0}) + f(${x0})$ mit dem falschen Vorzeichen geht nicht durch $B$.` }
      : { line: { m: -1 / mn, b: yn }, caption: 'Rot: die Normale mit der Steigung $-\\frac{1}{m}$. Sie steht senkrecht auf der Tangente, berührt den Graphen also nicht.' }
  return {
    instruction: `Bestimme die Tangente an den Graphen von $f$ an der Stelle $x_0 = ${x0}$ und prüfe, ob der Punkt $Q\\left(${qx} \\mid ${qyL}\\right)$ auf ihr liegt.`,
    steps,
    functionLatex: `f(x) = ${fn.f.latex}`,
    resultLatex: `\\begin{gathered}${[`f'(x) = ${fn.d.latex}`, `${pointLatex('B', x0, y0)},\\ m = ${evLatex(m)}`, `t(x) = ${lineLatex(m, b)}`, on ? `t(${qx}) = ${qyL}\\colon\\ Q \\text{ liegt auf } t` : `t(${qx}) = ${evLatex(tv)} \\ne ${qyL}\\colon\\ Q \\text{ liegt nicht auf } t`].join(' \\\\ ')}\\end{gathered}`,
    resultGraph: tangentGraph(
      fn,
      [{ m: mn, b: bn, label: 't' }],
      [{ x: x0, y: yn, label: 'B' }, { x: qx, y: evNumber(qy), label: 'Q' }],
      on ? '$Q$ liegt auf der Tangente, aber nicht auf dem Graphen.' : '$Q$ liegt auf dem Graphen, aber nicht auf der Tangente: Ob ein Punkt auf $t$ liegt, entscheidet nur $t(x_Q)$.',
      { mistake, ...(fn.periodic ? { margin: 0.6 } : {}) },
    ),
    ruleHint: {
      short: 'Tangente: $t(x) = f\'(x_0)\\,(x - x_0) + f(x_0)$; $Q$ liegt auf $t$, wenn $t(x_Q) = y_Q$.',
      detailed: 'Bestimme die Tangente wie immer: Höhe $f(x_0)$, Steigung $f\'(x_0)$, Punkt-Steigungs-Form. Ob $Q$ auf ihr liegt, zeigt die Punktprobe mit $t$: $x_Q$ in $t$ einsetzen und mit $y_Q$ vergleichen.',
    },
    fn,
    x0,
    point: { x: qx, y: qy, name: 'Q' },
    shape: fn.shape,
    pattern: `L${on ? 'on' : 'off'}${sgn(x0)}`,
    formLatex: fn.f.latex,
  }
}

export function buildNewKind(rng: Rng, level: Level, family: TangentFamily, kind: NewKind): KindBuilt | null {
  switch (kind) {
    case 'durch':
      return buildThrough(rng, level, family)
    case 'parallel':
      return buildParallel(rng, level, family)
    case 'parameter':
      return buildParameter(rng, level, family)
    case 'liegt':
      return buildOnLine(rng, level, family)
  }
}
