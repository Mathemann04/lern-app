import { toLatex } from '../expr/print.ts'
import { type Expr, E, PI, add, cos, div, exp, fn, ln, mul, neg, num, pow, sin, sqrt, sub, variable } from '../expr/types.ts'
import { simplify } from '../expr/display.ts'
import type { GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, ONE, ZERO, isZero, rat, ratAdd, ratMul, ratNeg, ratSign, ratSub, ratToNumber } from '../rational.ts'
import { formOfLatex } from '../tasks/variety.ts'
import { NO_SOLUTION_INPUT } from '../check/freeTask.ts'
import { type Level, type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { exactValue, valueAt } from './exact.ts'
import { type GraphFigure, directFigure, poleFigure, zoomFigure } from './graph.ts'
import {
  type Chain,
  INF,
  LIM_CARD,
  type Point,
  type Wrong,
  at,
  choiceStep,
  deriv,
  derivStep,
  fracLatex,
  hospitalChain,
  indeterminateStep,
  limOf,
  math,
  ratLatex,
  valueLatex,
  valueStep,
  quotLatex,
  type FormResult,
  formResultOf,
} from './limitKit.ts'
import {
  type Coef,
  type Series,
  type Term,
  X,
  ZERO_ATOMS,
  cDiv,
  cEq,
  cIsZero,
  cNumber,
  cNeg,
  cRat,
  cSign,
  coefExpr,
  constTerm,
  derivAt,
  expAt,
  lnAt,
  order,
  piTrigAt,
  polySeries,
  powerAt,
  sAdd,
  sMul,
  sNeg,
  sScale,
  binomSeries,
  sqrtAt,
  tMul,
  tScale,
} from './series.ts'

// Tätigkeit „Grenzwerte“ (M13 Schritt 3a, docs/PLAN-M13.md): vier Bausteine (Einsetzen und Kürzen, L'Hospital, Produkte
// und Differenzen, Einseitig), fünf Stufen. Jede Aufgabe ist ein Grenzwert x → a oder x → ∞; die Werte im Rechenweg
// kommen aus den Reihen um a (series.ts), die Ableitungen aus derive/. Die Tests rechnen jeden Grenzwert numerisch nach.

export type LimitKind =
  | 'factorLin'
  | 'factorQuad'
  | 'factorCubic'
  | 'direct'
  | 'conjugate'
  | 'conjugateDen'
  | 'paramFactor'
  | 'hosp1'
  | 'hospAt'
  | 'infLog'
  | 'hosp2'
  | 'infExp'
  | 'hospMix'
  | 'hosp3'
  | 'paramHosp'
  | 'prodLog'
  | 'prodInf'
  | 'prodExp'
  | 'diffRecip'
  | 'power'
  | 'pole'
  | 'poleQuad'
  | 'expPole'
  | 'arctanPole'
  | 'expFrac'
  | 'poleCancel'

export const LIMIT_BLOCK_IDS = ['kuerzen', 'hospital', 'umformen', 'einseitig'] as const
export type LimitBlock = (typeof LIMIT_BLOCK_IDS)[number]

export const LIMIT_KINDS: Readonly<Record<LimitBlock, Readonly<Record<Level, readonly LimitKind[]>>>> = {
  kuerzen: { 1: ['factorLin', 'direct'], 2: ['factorQuad', 'direct'], 3: ['conjugate', 'factorCubic'], 4: ['conjugateDen', 'factorCubic', 'factorQuad'], 5: ['paramFactor'] },
  hospital: { 1: ['hosp1'], 2: ['hospAt', 'infLog'], 3: ['hosp2', 'hosp2', 'hosp2', 'infExp'], 4: ['hospMix'], 5: ['hosp3', 'paramHosp'] },
  umformen: { 1: ['prodLog', 'prodLog', 'prodExp', 'prodInf'], 2: ['prodInf', 'prodLog', 'prodExp'], 3: ['diffRecip', 'prodExp', 'prodLog'], 4: ['diffRecip', 'prodInf', 'prodExp'], 5: ['power', 'diffRecip'] },
  einseitig: { 1: ['pole'], 2: ['poleQuad'], 3: ['expPole', 'poleQuad', 'poleQuad', 'expFrac'], 4: ['arctanPole', 'expFrac', 'poleQuad'], 5: ['poleCancel', 'poleCancel', 'expFrac'] },
}

// Ergebnis: Zahl, e hoch Zahl, ±∞ oder „existiert nicht“; einseitige Aufgaben mit beiden Seiten
export type LimitAnswer =
  | { readonly kind: 'value'; readonly value: Coef }
  | { readonly kind: 'exp'; readonly value: Coef }
  | { readonly kind: 'inf'; readonly sign: 1 | -1 }
  | { readonly kind: 'none' }

export type SideAnswer = { readonly kind: 'value'; readonly value: Coef } | { readonly kind: 'inf'; readonly sign: 1 | -1 }

export type LimitTask = GuidedTaskBase & {
  readonly kind: LimitKind
  readonly block: LimitBlock
  readonly form: string
  readonly functionLatex: string
  // \lim_{x \to a} allein (Beschriftung im freien Modus)
  readonly lim: string
  readonly answer: LimitAnswer
  // Ergebnis als Term für den freien Modus (isMathTask): Zahl, e hoch Zahl, ±∞ als Zeichen \infty, „existiert nicht“ als
  // NO_SOLUTION_INPUT (so prüft checkLimitAnswer es)
  readonly result: Expr
  // für die Gegenprobe in Tests: die ganze Funktion, die Stelle und bei einseitigen Aufgaben beide Seiten
  readonly check: { readonly expr: Expr; readonly p: Point; readonly sides?: readonly [SideAnswer, SideAnswer] }
}

type Built = {
  readonly steps: readonly GuidedStep[]
  readonly expr: Expr
  readonly p: Point
  readonly answer: LimitAnswer
  readonly sides?: readonly [SideAnswer, SideAnswer]
  readonly cards: readonly string[]
  readonly shape: string
  readonly note?: string
  // Bild zum Ergebnis (M13 Schritt 3b)
  readonly graph?: GraphFigure
}

// ---------------------------------------------------------------- Hilfen

// Bild „Hineinzoomen“ bei 0/0 an der Stelle A: n Ableitungen bis zum Wert, bei n = 1 die Steigungen f'(A), g'(A)
function zoomOf(fx: Expr, gx: Expr, A: Rational, n: number, value: Coef, slopes?: readonly [Coef, Coef]): GraphFigure {
  return zoomFigure({
    f: fx,
    g: gx,
    a: ratToNumber(A),
    aLatex: ratLatex(A),
    n,
    valueLatex: valueLatex(value),
    ...(n === 1 && slopes ? { slopes: { f: cNumber(slopes[0]), g: cNumber(slopes[1]), fLatex: valueLatex(slopes[0]), gLatex: valueLatex(slopes[1]) } } : {}),
  })
}
const sideNum = (s: SideAnswer) => (s.kind === 'value' ? cNumber(s.value) : undefined)
function poleOf(h: Expr, A: Rational, left: SideAnswer, right: SideAnswer): GraphFigure {
  const l = sideNum(left)
  const r = sideNum(right)
  return poleFigure({ h, a: ratToNumber(A), aLatex: ratLatex(A), leftLatex: sideAnswerLatex(left), rightLatex: sideAnswerLatex(right), ...(l !== undefined ? { leftValue: l } : {}), ...(r !== undefined ? { rightValue: r } : {}), asymptote: left.kind === 'inf' || right.kind === 'inf' })
}

const R = (n: number, d = 1) => rat(n, d)
const pickNonZero = (rng: Rng, lo: number, hi: number) => {
  let v = 0
  while (v === 0) v = rng.int(lo, hi)
  return v
}
const smallValue = (c: Coef, max = 30) => {
  const r = c.r
  const abs = (b: bigint) => (b < 0n ? -b : b)
  return abs(r.n) <= BigInt(max) && r.d <= BigInt(max)
}

// Polynom aus Koeffizienten (koeffs[i] vor x^i), höchste Potenz zuerst: x^2 - 3x + 2
export function polyExpr(coeffs: readonly Rational[]): Expr {
  const terms: Expr[] = []
  for (let i = coeffs.length - 1; i >= 0; i--) {
    const c = coeffs[i]
    if (isZero(c)) continue
    const neg_ = ratSign(c) < 0
    const abs = neg_ ? ratNeg(c) : c
    const xPart = i === 0 ? null : i === 1 ? X : pow(X, num(i))
    const body = !xPart ? num(abs) : abs.n === 1n && abs.d === 1n ? xPart : abs.d === 1n ? mul(num(abs.n), xPart) : mul(num(abs), xPart)
    terms.push(neg_ ? neg(body) : body)
  }
  return terms.length === 0 ? num(0) : add(...terms)
}
const polyTerm = (coeffs: readonly Rational[], a: Rational): Term => ({ expr: polyExpr(coeffs), s: polySeries(coeffs, a) })
// Produkt der Linearfaktoren (x − r) mit Faktor lead
function fromRoots(roots: readonly Rational[], lead: Rational = ONE): Rational[] {
  let c: Rational[] = [lead]
  for (const r of roots) {
    const next = Array.from({ length: c.length + 1 }, () => ZERO)
    c.forEach((v, i) => {
      next[i + 1] = ratAdd(next[i + 1], v)
      next[i] = ratSub(next[i], ratMul(v, r))
    })
    c = next
  }
  return c
}
const polyAt = (coeffs: readonly Rational[], x: Rational) => coeffs.reduceRight((acc, c) => ratAdd(ratMul(acc, x), c), ZERO)
// (x − r) als Term, bei r = 0 nur x
const linFactor = (r: Rational): Expr => (isZero(r) ? X : ratSign(r) > 0 ? sub(X, num(r)) : add(X, num(ratNeg(r))))
const factoredLatex = (roots: readonly Rational[], lead: Rational = ONE): string => {
  const parts = roots.map((r) => (isZero(r) ? 'x' : `\\left(${toLatex(linFactor(r))}\\right)`))
  const head = lead.n === 1n && lead.d === 1n ? '' : lead.n === -1n && lead.d === 1n ? '-' : ratLatex(lead)
  // x vorn ohne Klammer, Rest mit Klammern
  return head + parts.join('')
}
// Summen flach halten: (e^{x} - 1) - x wird e^{x} - 1 - x
const flatAdd = (a: Expr, b: Expr): Expr => add(...(a.kind === 'add' ? a.terms : [a]), b)
const minus = (a: Term, b: Term): Term => ({ expr: flatAdd(a.expr, neg(b.expr)), s: sAdd(a.s, sNeg(b.s)) })
const plus = (a: Term, b: Term): Term => ({ expr: flatAdd(a.expr, b.expr), s: sAdd(a.s, b.s) })
const monoTerm = (m: number, n: number): Term => polyTerm([...Array.from({ length: n }, () => ZERO), R(m)], ZERO)

// ---------------------------------------------------------------- Bausteine mit Nullstelle an der Stelle 0

type Zero = { readonly t: Term; readonly name: string }
const k0 = (rng: Rng, max: number) => rng.int(1, max) * (rng.chance(0.25) ? -1 : 1)

export function zeroOrder1(rng: Rng): Zero {
  const k = k0(rng, 4)
  const kk = R(k)
  switch (rng.int(0, 7)) {
    case 0:
      return { t: ZERO_ATOMS.sin(kk), name: 'sin' }
    case 1:
      return { t: ZERO_ATOMS.tan(kk), name: 'tan' }
    case 2:
      return { t: ZERO_ATOMS.atan(kk), name: 'atan' }
    case 3:
      return { t: minus(ZERO_ATOMS.exp(kk), constTerm(ONE, ZERO)), name: 'exp' }
    case 4:
      return { t: ZERO_ATOMS.ln(R(Math.abs(k))), name: 'ln' }
    case 5:
      return { t: minus(ZERO_ATOMS.sqrt(R(Math.abs(k))), constTerm(ONE, ZERO)), name: 'sqrt' }
    case 6: {
      const m = pickNonZero(rng, -4, 4)
      return { t: monoTerm(m, 1), name: 'x' }
    }
    default: {
      const m = pickNonZero(rng, -5, 5)
      return { t: polyTerm([ZERO, R(m), R(rng.chance(0.5) ? 1 : -1)], ZERO), name: 'x2x' }
    }
  }
}

export function zeroOrder2(rng: Rng): Zero {
  const k = rng.int(1, 4)
  const kk = R(k)
  switch (rng.int(0, 7)) {
    case 0:
      return { t: minus(constTerm(ONE, ZERO), ZERO_ATOMS.cos(kk)), name: '1-cos' }
    case 1:
      return { t: minus(minus(ZERO_ATOMS.exp(kk), constTerm(ONE, ZERO)), monoTerm(k, 1)), name: 'exp-1-x' }
    case 2:
      return { t: minus(monoTerm(k, 1), ZERO_ATOMS.ln(kk)), name: 'x-ln' }
    case 3:
      return { t: tMul(monoTerm(1, 1), ZERO_ATOMS.sin(kk)), name: 'xsin' }
    case 4:
      return { t: tMul(monoTerm(1, 1), minus(ZERO_ATOMS.exp(kk), constTerm(ONE, ZERO))), name: 'x(exp-1)' }
    case 5:
      return { t: monoTerm(pickNonZero(rng, -5, 5), 2), name: 'x2' }
    case 6:
      return { t: minus(plus(ZERO_ATOMS.exp(kk), ZERO_ATOMS.exp(R(-k))), constTerm(R(2), ZERO)), name: 'cosh' }
    default:
      return { t: { expr: pow(ZERO_ATOMS.sin(kk).expr, num(2)), s: sMul(ZERO_ATOMS.sin(kk).s, ZERO_ATOMS.sin(kk).s) }, name: 'sin2' }
  }
}

export function zeroOrder3(rng: Rng): Zero {
  const k = rng.int(1, 2)
  const kk = R(k)
  switch (rng.int(0, 6)) {
    case 0:
      return { t: minus(monoTerm(k, 1), ZERO_ATOMS.sin(kk)), name: 'x-sin' }
    case 1:
      return { t: minus(ZERO_ATOMS.tan(kk), monoTerm(k, 1)), name: 'tan-x' }
    case 2:
      return { t: minus(monoTerm(k, 1), ZERO_ATOMS.atan(kk)), name: 'x-atan' }
    case 3:
      return { t: tMul(monoTerm(1, 1), minus(constTerm(ONE, ZERO), ZERO_ATOMS.cos(kk))), name: 'x(1-cos)' }
    case 4:
      return { t: monoTerm(pickNonZero(rng, -4, 4), 3), name: 'x3' }
    case 5:
      return { t: tMul(monoTerm(1, 2), ZERO_ATOMS.sin(kk)), name: 'x2sin' }
    default:
      return { t: minus(ZERO_ATOMS.sin(kk), tMul(monoTerm(k, 1), ZERO_ATOMS.cos(kk))), name: 'sin-xcos' }
  }
}

const ZERO_BY_ORDER: Readonly<Record<number, (rng: Rng) => Zero>> = { 1: zeroOrder1, 2: zeroOrder2, 3: zeroOrder3 }

// Bausteine mit Nullstelle an einer Stelle a ≠ 0 (Ordnung 1)
export function zeroAt(rng: Rng, a: number): Zero {
  const A = R(a)
  const options: (() => Zero)[] = [
    () => ({ t: polyTerm(fromRoots([A, R(pickOther(rng, a))]), A), name: 'quad' }),
    () => ({ t: polyTerm(fromRoots([A]), A), name: 'lin' }),
    () => ({ t: minus(expAt(A), constTerm(ONE, A)), name: 'exp' }),
    () => ({ t: lnAt(A), name: 'ln' }),
    () => ({ t: piTrigAt('sin', a), name: 'sinpi' }),
    () => ({ t: piTrigAt('tan', a), name: 'tanpi' }),
  ]
  if (a === 1) {
    options.push(() => ({ t: minus(sqrtAt(ONE, ONE), constTerm(ONE, A)), name: 'sqrt' }))
    options.push(() => ({ t: piTrigAt('cos', 1, true), name: 'cospi2' }))
    const n = rng.int(2, 4)
    options.push(() => ({ t: minus(powerAt(n, A), constTerm(ONE, A)), name: 'xn-1' }))
  }
  if (a === 4) options.push(() => ({ t: minus(sqrtAt(R(4), R(2)), constTerm(R(2), A)), name: 'sqrt' }))
  return rng.pick(options)()
}
const pickOther = (rng: Rng, a: number) => {
  let b = a
  while (b === a) b = rng.int(-4, 4)
  return b
}
const isPi = (s: Series) => s.some((c) => !cIsZero(c) && c.p !== 0)

// ---------------------------------------------------------------- Einsetzen und Kürzen

function factorBuild(rng: Rng, degNum0: number, degDen0: number, level: Level): Built {
  // manchmal Zähler und Nenner vertauscht (der Grad oben kleiner)
  const swap = degNum0 !== degDen0 && rng.chance(0.35)
  const [degNum, degDen] = swap ? [degDen0, degNum0] : [degNum0, degDen0]
  for (let attempt = 0; ; attempt++) {
    const a = pickNonZero(rng, -4, 5)
    const A = R(a)
    const others = (n: number) => Array.from({ length: n }, () => R(pickNonZero(rng, -5, 5)))
    const rn = others(degNum - 1)
    const rd = others(degDen - 1)
    // nach dem Kürzen darf a weder oben noch unten Nullstelle sein, unten auch nicht nach dem Kürzen
    if ([...rn, ...rd].some((r) => r.n === A.n && r.d === A.d)) continue
    if (rd.some((r) => rn.some((s) => s.n === r.n))) continue
    const leadN = R(rng.chance(level >= 2 ? 0.5 : 0.45) ? rng.pick([2, 3, -1, -2]) : 1)
    const leadD = R(rng.chance(0.4) ? rng.pick([2, -1, 3, -2]) : 1)
    const fC = fromRoots([A, ...rn], leadN)
    const gC = fromRoots([A, ...rd], leadD)
    const p = at(A)
    const f = polyExpr(fC)
    const g = polyExpr(gC)
    const pN = fromRoots(rn, leadN)
    const qN = fromRoots(rd, leadD)
    const v = cDiv(cRat(polyAt(pN, A)), cRat(polyAt(qN, A)))
    if (!smallValue(v, 40)) continue
    const steps: GuidedStep[] = []
    steps.push(indeterminateStep(rng, { id: 'form', title: 'Einsetzen', p, kind: 'zeroZero', result: formResultOf(v), method: `zerlegen und $\\left(${toLatex(linFactor(A))}\\right)$ kürzen`, card: LIM_CARD.einsetzen, values: `Zähler: $${valueLatex(cRat(polyAt(fC, A)))}$, Nenner: $${valueLatex(cRat(polyAt(gC, A)))}$.` }))
    for (const [side, roots, lead, coeffs] of [
      ['zaehler', rn, leadN, fC],
      ['nenner', rd, leadD, gC],
    ] as const) {
      if (roots.length === 0) continue
      const all = [A, ...roots]
      const wrongs: Wrong[] = []
      // falsche Zerlegungen mit anderen Nullstellen (bei ±r wäre „beide umgedreht“ dieselbe Zerlegung)
      const rootsKey = (rs: readonly Rational[]) => rs.map((r) => `${r.n}/${r.d}`).sort().join(',')
      const push = (rs: readonly Rational[]) => {
        if (rootsKey(rs) !== rootsKey(all)) wrongs.push({ content: math(factoredLatex(rs, lead)), rule: 'lim-factor-sign' })
      }
      all.forEach((_, i) => {
        if (!isZero(all[i])) push(all.map((r, j) => (j === i ? ratNeg(r) : r)))
      })
      if (all.length === 2 && !isZero(all[0]) && !isZero(all[1])) push(all.map(ratNeg))
      steps.push(
        choiceStep(rng, {
          id: side,
          title: side === 'zaehler' ? 'Zähler zerlegen' : 'Nenner zerlegen',
          question: `Zerlege den ${side === 'zaehler' ? 'Zähler' : 'Nenner'} $${toLatex(polyExpr(coeffs))}$ in Linearfaktoren.`,
          correct: math(factoredLatex(all, lead)),
          wrongs,
          hint: `$x = ${ratLatex(A)}$ ist eine Nullstelle, also steckt $\\left(${toLatex(linFactor(A))}\\right)$ darin. Den Rest findest du mit der $pq$-Formel, durch Ausklammern oder mit einer Polynomdivision.`,
          explanation: {
            detailed: `$${toLatex(polyExpr(coeffs))} = ${factoredLatex(all, lead)}$. Zur Probe ausmultiplizieren. Die Nullstellen sind ${all.map((r) => `$${ratLatex(r)}$`).join(', ')}.`,
            short: `$${toLatex(polyExpr(coeffs))} = ${factoredLatex(all, lead)}$.`,
          },
          established: [`${side === 'zaehler' ? 'f' : 'g'}(x) = ${factoredLatex(all, lead)}`].map((l) => l.replace(/^[fg]\(x\) = /, `${toLatex(polyExpr(coeffs))} = `)),
          cards: [LIM_CARD.kuerzen],
        }),
      )
    }
    // Kürzen und einsetzen
    const reduced = div(polyExpr(pN), polyExpr(qN))
    const extra: Wrong[] = []
    // aus Summen gekürzt: die Zahlen weggelassen und durch x geteilt
    const cutN = fC.slice(1)
    const cutD = gC.slice(1)
    const wv = cDiv(cRat(polyAt(cutN, A)), cRat(polyAt(cutD, A)))
    if (!cIsZero(cRat(polyAt(cutD, A))) && !cEq(wv, v)) extra.push({ content: math(valueLatex(wv)), rule: 'lim-cancel-sum' })
    // falsch zerlegt (Vorzeichen) und weitergerechnet
    if (rn.length > 0) {
      const flippedN = fromRoots(rn.map(ratNeg), leadN)
      const fv = cDiv(cRat(polyAt(flippedN, A)), cRat(polyAt(qN, A)))
      if (!cEq(fv, v)) extra.push({ content: math(valueLatex(fv)), rule: 'lim-factor-sign' })
    }
    steps.push(
      valueStep(rng, {
        id: 'wert',
        title: 'Kürzen und einsetzen',
        p,
        F: polyExpr(pN),
        G: polyExpr(qN),
        fv: cRat(polyAt(pN, A)),
        gv: cRat(polyAt(qN, A)),
        card: LIM_CARD.kuerzen,
        extra,
        // ins Original eingesetzt: Der Zähler wird 0, also „Grenzwert 0“ (nur, wenn sonst zu wenige falsche da sind)
        ...(cIsZero(v) ? {} : { fallback: [{ content: '$0$', rule: 'lim-zero-num' }] }),
      }),
    )
    // Frage des letzten Schritts mit dem gekürzten Bruch
    const last = steps[steps.length - 1]
    steps[steps.length - 1] = { ...last, question: `Kürze $\\left(${toLatex(linFactor(A))}\\right)$ und setze $x = ${ratLatex(A)}$ ein. Was ist der Grenzwert?`, established: [`= ${limOf(p)} ${toLatex(reduced)}`, ...(last.established as string[])] }
    const graph = zoomOf(f, g, A, 1, v, [polySeries(fC, A)[1], polySeries(gC, A)[1]])
    return { steps, graph, expr: div(f, g), p, answer: { kind: 'value', value: v }, cards: [LIM_CARD.einsetzen, LIM_CARD.kuerzen], shape: `${degNum}${degDen}${ratSign(leadN)}${leadN.n === 1n ? 1 : 'k'}${leadD.n}${a > 0 ? '+' : '-'}${rn.map((r) => ratSign(r)).join('')}/${rd.map((r) => ratSign(r)).join('')}` }
  }
}

// Einsetzen genügt (Stufe 2): Bruch mit e-Funktion, ln, sin oder cos, an der Stelle stetig
function directBuild(rng: Rng): Built {
  for (let attempt = 0; ; attempt++) {
    const a = rng.pick([0, 0, 1, 1, 2])
    const A = R(a)
    const pieces: (() => Expr)[] = [
      () => exp(a === 0 ? X : sub(X, num(a))),
      () => cos(a === 0 ? X : mul(PI, X)),
      () => polyExpr([R(pickNonZero(rng, -4, 4)), ONE]),
      () => (a >= 1 ? ln(X) : ln(add(X, num(1)))),
      () => polyExpr([R(rng.int(1, 5)), ZERO, ONE]),
      () => mul(num(rng.int(2, 4)), exp(a === 0 ? mul(num(2), X) : sub(X, num(a)))),
    ]
    const withConst = (e: Expr, c: number) => (e.kind === 'add' || c === 0 ? e : c > 0 ? add(e, num(c)) : sub(e, num(-c)))
    const f = withConst(rng.pick(pieces)(), rng.int(-3, 3))
    const g = withConst(rng.pick(pieces)(), rng.int(-3, 3))
    const fv = valueAt(f, cRat(A))
    const gv = valueAt(g, cRat(A))
    if (!fv || !gv || cIsZero(gv) || cIsZero(fv)) continue
    const v = cDiv(fv, gv)
    if (!smallValue(v, 20)) continue
    const p = at(A)
    const F = deriv(f)
    const G = deriv(g)
    const fd = valueAt(F, cRat(A))
    const gd = valueAt(G, cRat(A))
    const steps: GuidedStep[] = []
    steps.push(
      choiceStep(rng, {
        id: 'form',
        title: 'Einsetzen',
        question: `Setze $x = ${ratLatex(A)}$ ein. Was steht da?`,
        correct: `${math(`\\frac{${valueLatex(fv)}}{${valueLatex(gv)}}`)}: eine Zahl, keine unbestimmte Form`,
        wrongs: [
          { content: `${math('\\frac{0}{0}')}, unbestimmt: L'Hospital`, rule: 'lim-not-indeterminate' },
          { content: `${math(`\\frac{${valueLatex(fv)}}{0}`)}: Der Grenzwert existiert nicht`, rule: 'lim-not-indeterminate' },
        ],
        hint: 'Setze die Stelle in Zähler und Nenner getrennt ein. Merke: $e^0 = 1$, $\\ln 1 = 0$, $\\cos 0 = 1$, $\\cos \\pi = -1$.',
        explanation: {
          detailed: `Zähler: $${valueLatex(fv)}$, Nenner: $${valueLatex(gv)}$. Der Nenner ist nicht 0, und Zähler und Nenner sind an der Stelle stetig. Also ist der Grenzwert einfach der Wert an der Stelle.`,
          short: `$\\frac{${valueLatex(fv)}}{${valueLatex(gv)}}$, keine unbestimmte Form.`,
        },
        cards: [LIM_CARD.einsetzen],
      }),
    )
    steps.push(valueStep(rng, { id: 'wert', title: 'Grenzwert', p, F: f, G: g, fv, gv, ...(fd && gd ? { next: { fv: fd, gv: gd } } : {}), card: LIM_CARD.einsetzen }))
    if (attempt < 80 && steps[1].choices.length < 3) continue
    const wrong = fd && gd && !cIsZero(gd) && !cEq(cDiv(fd, gd), v) ? { latex: `\\frac{f'(${a})}{g'(${a})} = ${valueLatex(cDiv(fd, gd))}`, fSlope: cNumber(fd), gSlope: cNumber(gd) } : undefined
    const graph = directFigure({ f, g, a, aLatex: ratLatex(A), fLatex: valueLatex(fv), gLatex: valueLatex(gv), valueLatex: valueLatex(v), ...(wrong ? { wrong } : {}) })
    return { steps, graph, expr: div(f, g), p, answer: { kind: 'value', value: v }, cards: [LIM_CARD.einsetzen], shape: `${a}` }
  }
}

// Mit dem Gegenstück erweitern: \frac{\sqrt{x + c} - d}{x - a} bzw. umgekehrt (den)
function conjugateBuild(rng: Rng, den: boolean): Built {
  const d = rng.int(1, 4)
  // u = c + σx unter der Wurzel, manchmal d − √u statt √u − d
  const sigma = rng.chance(0.4) ? -1 : 1
  const rev = rng.chance(0.4)
  let a = 0
  while (a === 0) a = rng.int(-4, 5)
  const c = d * d - sigma * a
  const k = rng.pick([1, 2, 3, -1, -2])
  const A = R(a)
  const p = at(A)
  const u: Expr = sigma > 0 ? polyExpr([R(c), ONE]) : c === 0 ? neg(X) : sub(num(c), X)
  const uL = toLatex(u)
  const root = sqrt(u)
  const rootPart = rev ? sub(num(d), root) : sub(root, num(d))
  const linE = k === 1 ? linFactor(A) : k === -1 ? polyExpr(fromRoots([A], R(-1))) : mul(num(k), linFactor(A))
  const f = den ? linE : rootPart
  const g = den ? rootPart : linE
  // (√u − d)(√u + d) = u − d² = σ(x − a); mit d − √u das Negative
  const s = sigma * (rev ? -1 : 1)
  const v = den ? cRat(R(2 * d * k * s)) : cRat(R(s, 2 * d * k))
  const poly = (coeffs: readonly Rational[]) => toLatex(polyExpr(coeffs))
  const uC = [R(c), R(sigma)]
  const sgn = (cs: readonly Rational[]) => (rev ? cs.map(ratNeg) : cs)
  const right = poly(sgn([ratAdd(uC[0], R(-d * d)), uC[1]]))
  const steps: GuidedStep[] = []
  steps.push(indeterminateStep(rng, { id: 'form', title: 'Einsetzen', p, kind: 'zeroZero', result: formResultOf(v), method: 'mit dem Gegenstück erweitern', card: LIM_CARD.einsetzen }))
  const conj = rev ? `${d} + \\sqrt{${uL}}` : `\\sqrt{${uL}} + ${d}`
  const conjFactor = add(root, num(d))
  steps.push(
    choiceStep(rng, {
      id: 'erweitern',
      title: 'Erweitern',
      question: `Erweitere mit dem Gegenstück $${conj}$. Was steht dann ${den ? 'im Nenner' : 'im Zähler'}?`,
      correct: math(right),
      wrongs: [
        { content: math(poly(sgn([ratAdd(uC[0], R(-d)), uC[1]]))), rule: 'lim-conj-square' },
        { content: math(rev ? `${d * d} - ${2 * d}\\sqrt{${uL}} + ${sigma < 0 ? `\\left(${uL}\\right)` : uL}` : `${uL} - ${2 * d}\\sqrt{${uL}} + ${d * d}`), rule: 'lim-conj-same' },
        { content: math(poly(sgn([ratAdd(uC[0], R(d * d)), uC[1]]))), rule: 'lim-conj-square' },
      ],
      hint: 'Dritte binomische Formel: $(\\sqrt{u} - d)(\\sqrt{u} + d) = u - d^2$.',
      explanation: {
        detailed: `${rev ? `$\\left(${d} - \\sqrt{${uL}}\\right)\\left(${conj}\\right) = ${d * d} - (${uL})` : `$\\left(\\sqrt{${uL}} - ${d}\\right)\\left(${conj}\\right) = ${uL} - ${d * d}`} = ${right}$. Die Wurzel fällt weg, und es entsteht bis aufs Vorzeichen der Faktor $${toLatex(linFactor(A))}$, der auch ${den ? 'im Zähler' : 'im Nenner'} steht.`,
        short: `$${right}$.`,
      },
      established: [`= ${limOf(p)} \\frac{${den ? `${toLatex(linE)} \\cdot \\left(${toLatex(conjFactor)}\\right)` : right}}{${den ? right : `${toLatex(linE)} \\cdot \\left(${toLatex(conjFactor)}\\right)`}}`],
      cards: [LIM_CARD.kuerzen],
    }),
  )
  const kc = k === 1 ? conjFactor : k === -1 ? neg(conjFactor) : mul(num(k), conjFactor)
  const reducedF = den ? kc : num(s)
  const reducedG = den ? num(s) : kc
  const fv = den ? cRat(R(2 * d * k)) : cRat(R(s))
  const gv = den ? cRat(R(s)) : cRat(R(2 * d * k))
  const last = valueStep(rng, { id: 'wert', title: 'Kürzen und einsetzen', p, F: reducedF, G: reducedG, fv, gv, card: LIM_CARD.kuerzen, extra: [{ content: math(valueLatex(den ? cRat(R(d * k * s)) : cRat(R(s, d * k)))), rule: 'lim-conj-square' }] })
  steps.push({ ...last, question: `Kürze $\\left(${toLatex(linFactor(A))}\\right)$ und setze $x = ${a}$ ein. Was ist der Grenzwert?`, established: [`= ${limOf(p)} ${fracLatex(reducedF, reducedG)}`, ...(last.established as string[])] })
  // Steigungen: (√u)' = σ/(2d) an der Stelle, mit d − √u das Negative; k(x − a) hat die Steigung k
  const rootSlope = cRat(R((rev ? -1 : 1) * sigma, 2 * d))
  const linSlope = cRat(R(k))
  const graph = zoomOf(f, g, A, 1, v, den ? [linSlope, rootSlope] : [rootSlope, linSlope])
  return { steps, graph, expr: div(f, g), p, answer: { kind: 'value', value: v }, cards: [LIM_CARD.einsetzen, LIM_CARD.kuerzen], shape: `${den ? 'd' : 'n'}${k}${sigma}${rev ? 'r' : ''}${c > 0 ? '+' : c < 0 ? '-' : '0'}${a > 0 ? '+' : '-'}` }
}

// Parameter so wählen, dass der Grenzwert existiert (Stufe 5): a steht vor x², vor x oder als Zahl im Zähler
function paramFactorBuild(rng: Rng): Built {
  for (let attempt = 0; ; attempt++) {
    const x0 = pickNonZero(rng, -3, 4)
    const A = R(x0)
    const other = pickNonZero(rng, -4, 4)
    if (other === x0) continue
    const lead = rng.pick([1, 1, 2, -1, 3, -2])
    const coeffs = fromRoots([A, R(other)], R(lead))
    const pos = rng.int(0, 2)
    const aVal = coeffs[pos]
    if (isZero(aVal) || coeffs.some((c) => isZero(c))) continue
    const pa = variable('a')
    const xPow = (i: number): Expr | null => (i === 0 ? null : i === 1 ? X : pow(X, num(i)))
    const terms: Expr[] = []
    for (let i = 2; i >= 0; i--) {
      if (i === pos) {
        const xp = xPow(i)
        terms.push(xp ? mul(pa, xp) : pa)
      } else terms.push(polyExpr([...Array.from({ length: i }, () => ZERO), coeffs[i]]))
    }
    const fShown = add(...terms.map((t, j) => (j > 0 && t.kind === 'add' ? t : t)))
    // Nenner: x − x0, k(x − x0) oder (x − x0)(x − e) ausmultipliziert
    const denKind = rng.int(0, 2)
    const e = pickOther(rng, x0)
    if (denKind === 2 && (e === other || e === 0)) continue
    const gC = denKind === 0 ? fromRoots([A]) : denKind === 1 ? fromRoots([A], R(rng.pick([2, -1, 3]))) : fromRoots([A, R(e)])
    const qN = divByRoot(gC, A)
    const pN = fromRoots([R(other)], R(lead))
    const v = cDiv(cRat(polyAt(pN, A)), cRat(polyAt(qN, A)))
    if (!smallValue(v, 24)) continue
    const p = at(A)
    const g = polyExpr(gC)
    // Bedingung: Zähler bei x0 gleich 0
    const pw = (i: number) => x0 ** i
    const known = [0, 1, 2].filter((i) => i !== pos).reduce((acc, i) => acc + Number(coeffs[i].n) * pw(i), 0)
    const factor = pw(pos)
    const parts: string[] = []
    for (let i = 2; i >= 0; i--) {
      const val = i === pos ? factor : Number(coeffs[i].n) * pw(i)
      const body = i === pos ? `${Math.abs(val) === 1 ? '' : Math.abs(val)}a` : `${Math.abs(val)}`
      parts.push(parts.length === 0 ? `${val < 0 ? '-' : ''}${body}` : `${val < 0 ? '-' : '+'} ${body}`)
    }
    const eqLatex = `${parts.join(' ')} = 0`
    const steps: GuidedStep[] = []
    steps.push(
      choiceStep(rng, {
        id: 'bedingung',
        title: 'Bedingung',
        question: `Setze $x = ${x0}$ ein. Der Nenner wird 0. Was muss gelten, damit der Grenzwert existiert?`,
        correct: `Der Zähler muss dort auch 0 werden: $${eqLatex}$`,
        wrongs: [
          { content: 'Der Nenner darf dort nicht 0 werden, das geht für kein $a$', rule: 'lim-param-den' },
          { content: 'Nichts: Der Grenzwert existiert für jedes $a$', rule: 'lim-c-over-zero' },
          { content: `Der Zähler muss dort 1 werden: $${eqLatex.replace('= 0', '= 1')}$`, rule: 'lim-zero-zero-one' },
        ],
        hint: 'Steht beim Einsetzen $\\frac{c}{0}$ mit $c \\ne 0$, wird der Bruch unendlich groß. Nur bei $\\frac{0}{0}$ kann ein endlicher Grenzwert herauskommen.',
        explanation: {
          detailed: `Der Nenner $${toLatex(g)}$ wird bei $x = ${x0}$ zu 0. Ist der Zähler dort nicht 0, steht $\\frac{c}{0}$ da und der Grenzwert ist unendlich. Also muss der Zähler auch 0 werden: $${eqLatex}$.`,
          short: `Zähler bei $x = ${x0}$ gleich 0: $${eqLatex}$.`,
        },
        cards: [LIM_CARD.parameter],
      }),
    )
    const aInt = Number(aVal.n)
    // falsch: Vorzeichen beim Auflösen; Zähler gleich 1 statt 0 gesetzt (als Bruch, wenn nötig)
    const wrongA: Wrong[] = [
      { content: math(`a = ${-aInt}`), rule: 'lim-param-sign' },
      { content: math(`a = ${ratLatex(R(1 - known, factor))}`), rule: 'lim-zero-zero-one' },
    ]
    steps.push(
      choiceStep(rng, {
        id: 'parameter',
        title: 'Parameter',
        question: 'Löse nach $a$ auf.',
        correct: math(`a = ${aInt}`),
        wrongs: wrongA,
        hint: 'Bringe die Zahlen auf die andere Seite und teile durch die Zahl vor $a$.',
        explanation: { detailed: `$${factor === 1 ? '' : factor === -1 ? '-' : factor}a = ${-known}$, also $a = ${aInt}$.`, short: `$a = ${aInt}$.` },
        established: [`a = ${aInt}`],
        cards: [LIM_CARD.parameter],
      }),
    )
    const fC = coeffs
    steps.push(
      choiceStep(rng, {
        id: 'zaehler',
        title: 'Zähler zerlegen',
        question: `Mit $a = ${aInt}$: Zerlege den Zähler $${toLatex(polyExpr(fC))}$.`,
        correct: math(factoredLatex([A, R(other)], R(lead))),
        wrongs: [
          { content: math(factoredLatex([ratNeg(A), R(other)], R(lead))), rule: 'lim-factor-sign' },
          { content: math(factoredLatex([A, R(-other)], R(lead))), rule: 'lim-factor-sign' },
          { content: math(factoredLatex([ratNeg(A), R(-other)], R(lead))), rule: 'lim-factor-sign' },
        ],
        hint: `$x = ${x0}$ ist jetzt Nullstelle des Zählers, also steckt $\\left(${toLatex(linFactor(A))}\\right)$ darin.`,
        explanation: { detailed: `$${toLatex(polyExpr(fC))} = ${factoredLatex([A, R(other)], R(lead))}$.`, short: `$${factoredLatex([A, R(other)], R(lead))}$.` },
        established: [`${toLatex(polyExpr(fC))} = ${factoredLatex([A, R(other)], R(lead))}`],
        cards: [LIM_CARD.kuerzen],
      }),
    )
    const last = valueStep(rng, { id: 'wert', title: 'Kürzen und einsetzen', p, F: polyExpr(pN), G: polyExpr(qN), fv: cRat(polyAt(pN, A)), gv: cRat(polyAt(qN, A)), card: LIM_CARD.kuerzen, extra: [{ content: math(valueLatex(cDiv(cRat(polyAt(fromRoots([R(-other)], R(lead)), A)), cRat(polyAt(qN, A))))), rule: 'lim-factor-sign' }] })
    steps.push({ ...last, question: `Kürze $\\left(${toLatex(linFactor(A))}\\right)$ und setze $x = ${x0}$ ein. Was ist der Grenzwert?`, established: [`= ${limOf(p)} ${fracLatex(polyExpr(pN), polyExpr(qN)).replace(/\\frac\{(.*)\}\{1\}$/, '$1')}`, ...(last.established as string[])] })
    if (attempt < 80 && steps.some((s) => s.choices.length < 3)) continue
    return {
      steps,
      graph: zoomOf(polyExpr(fC), g, A, 1, v, [polySeries(fC, A)[1], polySeries(gC, A)[1]]),
      expr: div(polyExpr(fC), g),
      p,
      answer: { kind: 'value', value: v },
      cards: [LIM_CARD.parameter, LIM_CARD.kuerzen],
      shape: `${lead}${pos}${denKind}${x0 > 0 ? '+' : '-'}${other > 0 ? '+' : '-'}`,
      note: 'Bestimme $a$ so, dass der Grenzwert existiert, und berechne ihn dann.',
      shownExpr: div(fShown, g),
    } as Built & { shownExpr: Expr }
  }
}
const substituteA = (e: Expr, a: number): Expr => {
  const walk = (n: Expr): Expr => {
    if (n.kind === 'var' && n.name === 'a') return a < 0 ? neg(num(-a)) : num(a)
    switch (n.kind) {
      case 'add':
        return { ...n, terms: n.terms.map(walk) }
      case 'mul':
        return { ...n, factors: n.factors.map(walk) }
      case 'neg':
        return { ...n, arg: walk(n.arg) }
      case 'div':
        return { ...n, num: walk(n.num), den: walk(n.den) }
      case 'pow':
        return { ...n, base: walk(n.base), exp: walk(n.exp) }
      default:
        return n
    }
  }
  return walk(e)
}

// ---------------------------------------------------------------- L'Hospital

// Zähler und Nenner aus Bausteinen mit Nullstelle der Ordnung n an der Stelle 0
function hospitalBuild(rng: Rng, n: number, opts: { mixed?: boolean } = {}): Built {
  for (let attempt = 0; ; attempt++) {
    const fo = opts.mixed ? n : n
    const fz = ZERO_BY_ORDER[fo](rng)
    const gz = ZERO_BY_ORDER[n](rng)
    if (fz.name === gz.name) continue
    let f = fz.t
    let g = gz.t
    // Stufe 4/5: manchmal ein Faktor vor einem Teil
    if (opts.mixed && rng.chance(0.4)) f = tScale(R(rng.pick([2, 3, -2])), f)
    if (order(f.s) !== n || order(g.s) !== n) continue
    const v = cDiv(f.s[n], g.s[n])
    if (!smallValue(v, 24)) continue
    if (isPi(f.s) && isPi(g.s)) continue
    const p = at(ZERO)
    const chain = hospitalChain(rng, { p, f: f.expr, g: g.expr, fs: f.s, gs: g.s, n, card: LIM_CARD.hospital })
    if (attempt < 80 && chain.steps.some((s) => s.choices.length < 3)) continue
    const steps = [indeterminateStep(rng, { id: 'form', title: 'Einsetzen', p, kind: 'zeroZero', result: formResultOf(v), method: "L'Hospital", card: LIM_CARD.einsetzen }), ...chain.steps]
    const graph = zoomOf(f.expr, g.expr, ZERO, n, chain.value, [derivAt(f.s, 1), derivAt(g.s, 1)])
    return { steps, graph, expr: div(f.expr, g.expr), p, answer: { kind: 'value', value: chain.value }, cards: [LIM_CARD.hospital], shape: `${fz.name}/${gz.name}${cSign(v) < 0 ? '-' : '+'}` }
  }
}

// An einer Stelle a ≠ 0 (Stufe 2): ln x, e^{x − 1}, sin(πx) …, einmal L'Hospital
function hospitalAtBuild(rng: Rng): Built {
  for (let attempt = 0; ; attempt++) {
    const a = rng.pick([1, 1, 1, 2, -1, 4])
    const A = R(a)
    const fz = zeroAt(rng, a)
    const gz = zeroAt(rng, a)
    if (fz.name === gz.name) continue
    if (isPi(fz.t.s) && isPi(gz.t.s) && rng.chance(0.5)) continue
    if (order(fz.t.s) !== 1 || order(gz.t.s) !== 1) continue
    const v = cDiv(fz.t.s[1], gz.t.s[1])
    if (!smallValue(v, 24)) continue
    const p = at(A)
    const chain = hospitalChain(rng, { p, f: fz.t.expr, g: gz.t.expr, fs: fz.t.s, gs: gz.t.s, n: 1, card: LIM_CARD.hospital })
    if (attempt < 80 && chain.steps.some((s) => s.choices.length < 3)) continue
    const steps = [indeterminateStep(rng, { id: 'form', title: 'Einsetzen', p, kind: 'zeroZero', result: formResultOf(v), method: "L'Hospital", card: LIM_CARD.einsetzen }), ...chain.steps]
    const graph = zoomOf(fz.t.expr, gz.t.expr, A, 1, chain.value, [derivAt(fz.t.s, 1), derivAt(gz.t.s, 1)])
    return { steps, graph, expr: div(fz.t.expr, gz.t.expr), p, answer: { kind: 'value', value: chain.value }, cards: [LIM_CARD.hospital], shape: `${a}${fz.name}/${gz.name}` }
  }
}

// Parameter (Stufe 5): \lim_{x \to 0} \frac{B + a x}{g} mit g der Ordnung 2; nur für ein a gibt es einen endlichen Grenzwert
function paramHospBuild(rng: Rng): Built {
  for (let attempt = 0; ; attempt++) {
    const bz = zeroOrder1(rng)
    if (bz.name === 'x' || bz.name === 'x2x' || bz.name === 'sin' || bz.name === 'tan' || bz.name === 'atan') continue
    const gz = zeroOrder2(rng)
    const B = bz.t
    const c1 = B.s[1]
    if (c1.p !== 0) continue
    const aVal = cNeg(c1)
    const f: Term = { expr: add(B.expr, mul(variable('a'), X)), s: B.s }
    const fs = sAdd(B.s, polySeries([ZERO, aVal.r], ZERO))
    if (order(fs) !== 2 || order(gz.t.s) !== 2) continue
    const v = cDiv(fs[2], gz.t.s[2])
    if (!smallValue(v, 24)) continue
    const p = at(ZERO)
    const aLatex = valueLatex(aVal)
    const fA = { expr: substituteA(f.expr, 0), s: fs }
    const aAbs = aVal.r.n < 0n ? ratNeg(aVal.r) : aVal.r
    const aX = aAbs.n === 1n && aAbs.d === 1n ? X : mul(num(aAbs), X)
    const fWithA = add(B.expr, aVal.r.n < 0n ? neg(aX) : aX)
    const steps: GuidedStep[] = []
    steps.push(indeterminateStep(rng, { id: 'form', title: 'Einsetzen', p, kind: 'zeroZero', result: formResultOf(v), method: "L'Hospital (für jedes $a$)", card: LIM_CARD.einsetzen }))
    const F1 = deriv(f.expr)
    const G1 = deriv(gz.t.expr)
    steps.push(derivStep(rng, { id: 'ableiten-1', title: "L'Hospital, 1. Mal", p, f: f.expr, g: gz.t.expr, F: F1, G: G1, card: LIM_CARD.hospital }))
    const b1 = valueLatex(c1)
    const cond = `${b1} + a = 0`
    steps.push(
      choiceStep(rng, {
        id: 'bedingung',
        title: 'Bedingung',
        question: 'Setze $x = 0$ ein. Der Nenner wird 0. Für welches $a$ kann der Grenzwert endlich sein?',
        correct: `Der Zähler muss auch 0 werden: $${cond}$, also $a = ${aLatex}$`,
        wrongs: [
          { content: `$a = ${valueLatex(c1)}$`, rule: 'lim-param-sign' },
          { content: 'Für jedes $a$, der Nenner ist ja 0', rule: 'lim-c-over-zero' },
          { content: '$a = 0$', rule: 'lim-param-den' },
        ],
        hint: 'Nach dem ersten Ableiten steht $\\frac{\\ldots}{0}$ da. Endlich wird es nur, wenn der Zähler auch 0 wird ($\\frac{0}{0}$).',
        explanation: {
          detailed: `Bei $x = 0$ wird der Zähler $${b1} + a$, der Nenner 0. Ist $${b1} + a \\ne 0$, steht $\\frac{c}{0}$ da: unendlich. Also $${cond}$, $a = ${aLatex}$; dann ist es wieder $\\frac{0}{0}$.`,
          short: `$${cond}$, also $a = ${aLatex}$.`,
        },
        established: [`a = ${aLatex}`],
        cards: [LIM_CARD.parameter],
      }),
    )
    const F1a = deriv(fWithA)
    const F2 = deriv(F1a)
    const G2 = deriv(G1)
    steps.push(derivStep(rng, { id: 'ableiten-2', title: "L'Hospital, 2. Mal", p, f: F1a, g: G1, F: F2, G: G2, card: LIM_CARD.hospital }))
    steps.push(valueStep(rng, { id: 'wert', title: 'Grenzwert', p, F: F2, G: G2, fv: derivAt(fs, 2), gv: derivAt(gz.t.s, 2), next: { fv: derivAt(fs, 3), gv: derivAt(gz.t.s, 3) }, card: LIM_CARD.hospital }))
    if (attempt < 80 && steps.some((s) => s.choices.length < 3)) continue
    void fA
    return {
      steps,
      graph: zoomOf(fWithA, gz.t.expr, ZERO, 2, v),
      expr: div(fWithA, gz.t.expr),
      p,
      answer: { kind: 'value', value: v },
      cards: [LIM_CARD.parameter, LIM_CARD.hospital],
      shape: `${bz.name}/${gz.name}`,
      note: 'Bestimme $a$ so, dass der Grenzwert existiert, und berechne ihn dann.',
      shownExpr: div(f.expr, gz.t.expr),
    } as Built & { shownExpr: Expr }
  }
}

// L'Hospital für x → ∞ mit \frac{\infty}{\infty}, n-mal, dann der Wert 0 (bzw. ∞, wenn oben schneller wächst)
function infChain(rng: Rng, top: Expr, bottom: Expr, n: number, grows: boolean, why: string, firstForm = true): GuidedStep[] {
  const p = INF
  const steps: GuidedStep[] = []
  const result: FormResult = grows ? 'plusInf' : 'zero'
  if (firstForm) steps.push(indeterminateStep(rng, { id: 'form', title: 'Art bestimmen', p, kind: 'infInf', method: "L'Hospital", card: LIM_CARD.unendlich, result }))
  let [F, G] = [top, bottom]
  for (let k = 1; k <= n; k++) {
    const [F2, G2] = [deriv(F), deriv(G)]
    steps.push(derivStep(rng, { id: `ableiten-${k}`, title: n > 1 ? `L'Hospital, ${k}. Mal` : "L'Hospital", p, f: F, g: G, F: F2, G: G2, card: LIM_CARD.hospital }))
    ;[F, G] = [F2, G2]
    if (k < n) steps.push(indeterminateStep(rng, { id: `art-${k}`, title: 'Wieder prüfen', p, kind: 'infInf', again: true, method: "L'Hospital", card: LIM_CARD.unendlich, result }))
  }
  const correct = grows ? '$\\infty$' : '$0$'
  steps.push(
    choiceStep(rng, {
      id: 'wert',
      title: 'Grenzwert',
      question: `Was ergibt ${math(`${limOf(p)} ${quotLatex(F, G)}`)}?`,
      correct,
      wrongs: [
        { content: grows ? '$0$' : '$\\infty$', rule: 'lim-growth-order' },
        { content: '$1$', rule: 'lim-inf-over-inf-one' },
        { content: grows ? 'Der Grenzwert existiert nicht' : '$-\\infty$', rule: grows ? 'lim-growth-order' : 'lim-value-sign' },
      ],
      hint: 'Setze ein großes $x$ ein: Was bleibt oben, was unten?',
      explanation: { detailed: `${why}. Also geht der Bruch gegen ${correct}.`, short: `Der Bruch geht gegen ${correct}.` },
      established: [`= ${correct.replaceAll('$', '')}`],
      cards: [LIM_CARD.unendlich],
    }),
  )
  return steps
}

const plusConst = (e: Expr, c: number): Expr => (c === 0 ? e : c > 0 ? add(e, num(c)) : sub(e, num(-c)))
const timesConst = (c: number, e: Expr): Expr => (c === 1 ? e : c === -1 ? neg(e) : mul(num(c), e))

// k·x, bei k = 1/2 als \frac{x}{2}
const kxOf = (k: number): Expr => (k === 1 ? X : k === 0.5 ? div(X, num(2)) : mul(num(k), X))

// ∞/∞ für x → ∞: Logarithmus gegen Potenz (einmal) bzw. Potenz gegen e-Funktion (n-mal)
function infBuild(rng: Rng, kind: 'log' | 'exp'): Built {
  for (let attempt = 0; ; attempt++) {
    let f: Expr
    let g: Expr
    let n: number
    let flip = false
    let shape: string
    if (kind === 'log') {
      const k = rng.pick([2, 3, 5])
      const fv = rng.int(0, 4)
      f = [ln(X), ln(mul(num(k), X)), plusConst(ln(X), pickNonZero(rng, -4, 4)), ln(plusConst(X, pickNonZero(rng, -3, 5))), mul(num(k), ln(X))][fv]
      const gv = rng.int(0, 6)
      g = [X, pow(X, num(2)), sqrt(X), plusConst(X, pickNonZero(rng, -4, 5)), mul(num(k), X), pow(X, num(3)), plusConst(pow(X, num(2)), pickNonZero(rng, -3, 4))][gv]
      n = 1
      shape = `${fv}${gv}`
    } else {
      n = rng.int(1, 2) + (rng.chance(0.3) ? 1 : 0)
      const k = rng.pick([1, 2, 3, 0.5])
      const fv = rng.int(0, 3)
      f = n === 1 ? [X, mul(num(rng.int(2, 5)), X), plusConst(X, pickNonZero(rng, -4, 4)), plusConst(mul(num(rng.int(2, 5)), X), pickNonZero(rng, -4, 4))][fv] : [pow(X, num(n)), add(pow(X, num(n)), X), plusConst(pow(X, num(n)), pickNonZero(rng, -4, 4)), mul(num(rng.int(2, 5)), pow(X, num(n)))][fv]
      g = exp(kxOf(k))
      flip = n <= 2 && rng.chance(0.3)
      shape = `${n}${fv}${k === 1 ? 1 : k === 0.5 ? 'h' : 'k'}`
    }
    const top = flip ? g : f
    const bottom = flip ? f : g
    const why = kind === 'log' ? 'Nach dem Ableiten steht oben ein Vielfaches von $\\frac{1}{x}$; vereinfacht bleibt ein Term, der für große $x$ gegen 0 geht (der Logarithmus wächst langsamer als jede Potenz)' : flip ? 'Oben bleibt $e^{kx}$, unten nur noch eine Zahl' : 'Oben bleibt nur noch eine Zahl, unten $e^{kx}$, das über alle Grenzen wächst'
    const steps = infChain(rng, top, bottom, n, flip, why)
    if (attempt < 80 && steps.some((s) => s.choices.length < 3)) continue
    const answer: LimitAnswer = flip ? { kind: 'inf', sign: 1 } : { kind: 'value', value: cRat(ZERO) }
    return { steps, expr: div(top, bottom), p: INF, answer, cards: [LIM_CARD.unendlich, LIM_CARD.hospital], shape: `${kind}${shape}${flip ? 'f' : ''}` }
  }
}

// ∞ · 0 für x → ∞: P(x) · e^{-kx} als \frac{P(x)}{e^{kx}}
function prodExpBuild(rng: Rng, level: Level): Built {
  const n = level >= 2 && rng.chance(0.5) ? 2 : 1
  const k = rng.pick([1, 2, 3, 0.5])
  const pv = rng.int(0, 2)
  const P = n === 1 ? [X, mul(num(rng.int(2, 5)), X), plusConst(X, pickNonZero(rng, -4, 4))][pv] : [pow(X, num(2)), add(pow(X, num(2)), X), plusConst(pow(X, num(2)), pickNonZero(rng, -4, 4))][pv]
  const c = rng.pick([1, 1, 2, -1])
  const top = timesConst(c, P.kind === 'add' && c !== 1 ? P : P)
  const kx = kxOf(k)
  const eNeg = exp(neg(kx))
  const ePos = exp(kx)
  const front = c === 1 ? P : c === -1 ? neg(P) : mul(num(c), P)
  const expr = c === -1 ? neg(mul(P, eNeg)) : mul(front, eNeg)
  const p = INF
  const steps: GuidedStep[] = [
    choiceStep(rng, {
      id: 'form',
      title: 'Art bestimmen',
      question: 'Was streben die beiden Faktoren für $x \\to \\infty$ an?',
      correct: `${math('\\infty \\cdot 0')}, unbestimmt: als Bruch schreiben`,
      wrongs: [
        { content: `${math('\\infty \\cdot 0')}: L'Hospital gleich aufs Produkt`, rule: 'lim-hospital-product' },
        { content: `${math('\\infty \\cdot 0 = \\infty')}, der Grenzwert ist $\\infty$`, rule: 'lim-zero-times-inf' },
      ],
      hint: `$e^{-${toLatex(kx)}} = \\frac{1}{e^{${toLatex(kx)}}} \\to 0$ für $x \\to \\infty$.`,
      explanation: { detailed: 'Der Polynom-Faktor wächst über alle Grenzen, $e^{-kx}$ geht gegen 0: $\\infty \\cdot 0$ ist unbestimmt.', short: '$\\infty \\cdot 0$ ist unbestimmt.' },
      cards: [LIM_CARD.produkt],
    }),
  ]
  const asFrac = fracLatex(top, ePos)
  steps.push(
    choiceStep(rng, {
      id: 'bruch',
      title: 'Als Bruch',
      question: 'Wie schreibst du das Produkt geschickt als Bruch?',
      correct: math(asFrac),
      wrongs: [
        { content: math(`\\frac{${toLatex(eNeg)}}{\\frac{1}{${toLatex(front)}}}`), rule: 'lim-bad-fraction' },
        { content: `L'Hospital gleich aufs Produkt: ${math(toLatex(mul(deriv(front), deriv(eNeg))))}`, rule: 'lim-hospital-product' },
      ],
      hint: '$e^{-kx} = \\frac{1}{e^{kx}}$: Das Polynom bleibt oben.',
      explanation: { detailed: `$${toLatex(expr)} = ${asFrac}$. Jetzt steht $\\frac{\\infty}{\\infty}$ da, L'Hospital ist erlaubt.`, short: `$${asFrac}$.` },
      established: [`${limOf(p)} ${toLatex(expr)} = ${limOf(p)} ${asFrac}`],
      cards: [LIM_CARD.produkt],
    }),
  )
  steps.push(...infChain(rng, top, ePos, n, false, 'Oben bleibt nur noch eine Zahl, unten $e^{kx}$, das über alle Grenzen wächst', false))
  return { steps, expr, p, answer: { kind: 'value', value: cRat(ZERO) }, cards: [LIM_CARD.produkt, LIM_CARD.unendlich], shape: `${n}${pv}${c}${k === 1 ? 1 : k === 0.5 ? 'h' : 'k'}` }
}

// (x − a)^k · ln(x − a) für x → a⁺ (0 · ∞): als Bruch \frac{\ln(x − a)}{1/(x − a)^k}
function prodLogBuild(rng: Rng): Built {
  const k = rng.pick([1, 1, 2, 3, 0.5])
  const c = rng.pick([1, 1, 2, 3, -1, -2])
  const a = rng.pick([0, 0, 0, 1, -1, 2])
  const A = R(a)
  const t = linFactor(A)
  const tk = k === 1 ? t : k === 0.5 ? sqrt(t) : pow(t, num(k))
  const factor = timesConst(c, tk)
  const lnPart = a === 0 && rng.chance(0.3) ? ln(mul(num(rng.pick([2, 3])), X)) : ln(t)
  const expr = c === -1 ? neg(mul(tk, lnPart)) : mul(factor, lnPart)
  const p = at(A, '+')
  const recip = div(num(1), factor)
  const aL = ratLatex(A)
  const steps: GuidedStep[] = []
  steps.push(
    choiceStep(rng, {
      id: 'form',
      title: 'Art bestimmen',
      question: `Was streben die beiden Faktoren für $x \\to ${aL}^+$ an?`,
      correct: `${math('0 \\cdot (-\\infty)')}, unbestimmt: als Bruch schreiben`,
      wrongs: [
        { content: `${math('0 \\cdot (-\\infty) = -\\infty')}, der Grenzwert ist $-\\infty$`, rule: 'lim-zero-times-inf' },
        { content: `${math('0 \\cdot (-\\infty)')}: L'Hospital gleich aufs Produkt`, rule: 'lim-hospital-product' },
      ],
      hint: `$${toLatex(tk)} \\to 0$ und $${toLatex(lnPart)} \\to -\\infty$ für $x \\to ${aL}^+$.`,
      explanation: { detailed: 'Ein Faktor geht gegen 0, der andere gegen $-\\infty$: $0 \\cdot \\infty$ ist unbestimmt. Schreibe das Produkt als Bruch, dann geht L\'Hospital.', short: '$0 \\cdot \\infty$ ist unbestimmt.' },
      cards: [LIM_CARD.produkt],
    }),
  )
  const asFrac = fracLatex(lnPart, recip)
  steps.push(
    choiceStep(rng, {
      id: 'bruch',
      title: 'Als Bruch',
      question: 'Wie schreibst du das Produkt geschickt als Bruch?',
      correct: math(asFrac),
      wrongs: [
        { content: math(`\\frac{${toLatex(factor)}}{\\frac{1}{${toLatex(lnPart)}}}`), rule: 'lim-bad-fraction' },
        { content: `L'Hospital gleich aufs Produkt: ${math(toLatex(mul(deriv(factor), deriv(lnPart))))}`, rule: 'lim-hospital-product' },
      ],
      hint: '$f \\cdot g = \\frac{f}{1/g}$. Lass den Faktor oben, der beim Ableiten einfacher wird.',
      explanation: { detailed: `$${toLatex(expr)} = ${asFrac}$: $\\ln$ bleibt oben, denn seine Ableitung ist einfach. Jetzt steht $\\frac{\\infty}{\\infty}$ da (mit Vorzeichen), L'Hospital ist erlaubt.`, short: `$${asFrac}$.` },
      established: [`${limOf(p)} ${toLatex(expr)} = ${limOf(p)} ${asFrac}`],
      cards: [LIM_CARD.produkt],
    }),
  )
  const F = deriv(lnPart)
  const G = deriv(recip)
  steps.push(derivStep(rng, { id: 'ableiten-1', title: "L'Hospital", p, f: lnPart, g: recip, F, G, card: LIM_CARD.hospital }))
  const simple = simplify(div(F, G))
  const wrongSimple = simplify(div(G, F))
  steps.push(
    choiceStep(rng, {
      id: 'wert',
      title: 'Vereinfachen',
      question: `Vereinfache den Doppelbruch. Was bleibt, und wohin geht es für $x \\to ${aL}^+$?`,
      correct: `${math(toLatex(simple))}, also gegen $0$`,
      wrongs: [
        { content: `${math(toLatex(wrongSimple))}, also gegen $${c > 0 ? '-' : '+'}\\infty$`, rule: 'lim-flip' },
        { content: `${math(toLatex(simple))}, also gegen $-\\infty$`, rule: 'lim-zero-times-inf' },
        { content: `${math(toLatex(simple))}, also gegen $1$`, rule: 'lim-inf-over-inf-one' },
      ],
      hint: 'Durch einen Bruch teilst du, indem du mit dem Kehrwert malnimmst.',
      explanation: { detailed: `$${fracLatex(F, G)} = ${toLatex(simple)}$. Für $x \\to ${aL}^+$ geht das gegen $0$.`, short: `$${toLatex(simple)} \\to 0$.` },
      established: [`= ${limOf(p)} \\left(${toLatex(simple)}\\right) = 0`],
      cards: [LIM_CARD.produkt],
    }),
  )
  return { steps, expr, p, answer: { kind: 'value', value: cRat(ZERO) }, cards: [LIM_CARD.produkt, LIM_CARD.hospital], shape: `${k}${c}${a}${lnPart.arg.kind}` }
}

// x · g(k/x) für x → ∞ (∞ · 0): x\sin\frac{k}{x}, x\left(e^{\frac{k}{x}} - 1\right), x\ln\left(1 + \frac{k}{x}\right), x\arctan\frac{k}{x},
// x\tan\frac{k}{x} → k; vorn auch c·x oder x + c (dann ebenfalls k)
function prodInfBuild(rng: Rng, level: Level): Built {
  const k = rng.pick([1, 2, 3, 4, 5]) * (rng.chance(level >= 2 ? 0.3 : 0.15) ? -1 : 1)
  const kOverX = k < 0 ? neg(div(num(-k), X)) : div(num(k), X)
  const variant = rng.int(0, 5)
  const inner = [sin(kOverX), sub(exp(kOverX), num(1)), ln(add(num(1), kOverX)), fn('arctan', kOverX), fn('tan', kOverX), sub(sqrt(add(num(1), kOverX)), num(1))][variant]
  const frontKind = rng.int(0, 2)
  const c = frontKind === 1 ? rng.pick([2, 3, 4]) : frontKind === 2 ? pickNonZero(rng, -3, 4) : 1
  const front = frontKind === 0 ? X : frontKind === 1 ? mul(num(c), X) : plusConst(X, c)
  const expr = mul(front, inner)
  const p = INF
  const recip = div(num(1), front)
  const steps: GuidedStep[] = []
  steps.push(
    choiceStep(rng, {
      id: 'form',
      title: 'Art bestimmen',
      question: 'Was streben die beiden Faktoren für $x \\to \\infty$ an?',
      correct: `${math('\\infty \\cdot 0')}, unbestimmt: als Bruch schreiben`,
      wrongs: [
        { content: `${math('\\infty \\cdot 0 = 0')}, der Grenzwert ist 0`, rule: 'lim-zero-times-inf' },
        { content: `${math('\\infty \\cdot 0 = \\infty')}, der Grenzwert ist $\\infty$`, rule: 'lim-zero-times-inf' },
      ],
      hint: `$\\frac{${Math.abs(k)}}{x} \\to 0$, also geht der zweite Faktor gegen ${['$\\sin 0$', '$e^0 - 1$', '$\\ln 1$', '$\\arctan 0$', '$\\tan 0$', '$\\sqrt{1} - 1$'][variant]} $= 0$.`,
      explanation: { detailed: 'Der erste Faktor wächst über alle Grenzen, der zweite geht gegen 0: $\\infty \\cdot 0$ ist unbestimmt.', short: '$\\infty \\cdot 0$ ist unbestimmt.' },
      cards: [LIM_CARD.produkt],
    }),
  )
  const asFrac = fracLatex(inner, recip)
  steps.push(
    choiceStep(rng, {
      id: 'bruch',
      title: 'Als Bruch',
      question: 'Wie schreibst du das Produkt geschickt als Bruch?',
      correct: math(asFrac),
      wrongs: [
        { content: math(`\\frac{${toLatex(front)}}{\\frac{1}{${toLatex(inner)}}}`), rule: 'lim-bad-fraction' },
        { content: `L'Hospital gleich aufs Produkt: ${math(toLatex(mul(deriv(front), deriv(inner))))}`, rule: 'lim-hospital-product' },
      ],
      hint: '$f \\cdot g = \\frac{g}{1/f}$. Dann steht $\\frac{0}{0}$ da.',
      explanation: { detailed: `$${toLatex(expr)} = ${asFrac}$. Jetzt gehen Zähler und Nenner gegen 0: $\\frac{0}{0}$, L'Hospital ist erlaubt.`, short: `$${asFrac}$.` },
      established: [`${limOf(p)} ${toLatex(expr)} = ${limOf(p)} ${asFrac}`],
      cards: [LIM_CARD.produkt],
    }),
  )
  const F = deriv(inner)
  const G = deriv(recip)
  steps.push(derivStep(rng, { id: 'ableiten-1', title: "L'Hospital", p, f: inner, g: recip, F, G, card: LIM_CARD.hospital }))
  const cv = frontKind === 1 ? c : 1
  // x(√(1 + k/x) − 1) → k/2, alle anderen → k
  const v = cRat(variant === 5 ? R(cv * k, 2) : R(cv * k))
  const wrongs: Wrong[] = [
    { content: '$0$', rule: 'lim-zero-times-inf' },
    { content: math(valueLatex(cRat(R(1, cv * k)))), rule: 'lim-flip' },
    { content: math(valueLatex(cRat(R(-cv * k)))), rule: 'lim-value-sign' },
  ]
  steps.push(
    choiceStep(rng, {
      id: 'wert',
      title: 'Grenzwert',
      question: `Vereinfache und lass $x \\to \\infty$ gehen (dann $\\frac{${Math.abs(k)}}{x} \\to 0$). Was ist der Grenzwert?`,
      correct: math(valueLatex(v)),
      wrongs,
      hint: '$\\frac{k}{x} \\to 0$; setze im Rest 0 dafür ein. Ein Bruch wie $\\frac{x + c}{x}$ geht gegen 1.',
      explanation: { detailed: `Nach dem Vereinfachen bleibt ein Term, in dem nur noch $\\frac{${Math.abs(k)}}{x}$ (und Brüche wie $\\frac{x + c}{x} \\to 1$) steht; $\\frac{${Math.abs(k)}}{x}$ geht gegen 0. Es bleibt $${valueLatex(v)}$.`, short: `$${valueLatex(v)}$.` },
      established: [`= ${valueLatex(v)}`],
      cards: [LIM_CARD.produkt],
    }),
  )
  return { steps, expr, p, answer: { kind: 'value', value: v }, cards: [LIM_CARD.produkt, LIM_CARD.hospital], shape: `${variant}${frontKind}${k < 0 ? '-' : '+'}` }
}

// ∞ − ∞: \frac{1}{f} - \frac{1}{g} mit f, g der Ordnung 1 und gleichem linearem Glied
function diffRecipBuild(rng: Rng, level: Level): Built {
  for (let attempt = 0; ; attempt++) {
    const a = level >= 4 && rng.chance(0.4) ? 1 : 0
    const A = R(a)
    // zwei Bausteine mit demselben linearen Glied k·(x − a), sonst bliebe ∞ übrig
    const k = a === 0 ? rng.pick([1, 1, 2, 3]) : 1
    const kk = R(k)
    const pool: Zero[] =
      a === 0
        ? [
            { t: ZERO_ATOMS.sin(kk), name: 'sin' },
            { t: ZERO_ATOMS.tan(kk), name: 'tan' },
            { t: ZERO_ATOMS.atan(kk), name: 'atan' },
            { t: minus(ZERO_ATOMS.exp(kk), constTerm(ONE, ZERO)), name: 'exp' },
            { t: ZERO_ATOMS.ln(kk), name: 'ln' },
            { t: monoTerm(k, 1), name: 'x' },
            { t: polyTerm([ZERO, kk, ONE], ZERO), name: 'x2x' },
          ]
        : [
            { t: lnAt(A), name: 'ln' },
            { t: minus(expAt(A), constTerm(ONE, A)), name: 'exp' },
            { t: polyTerm([R(-1), ONE], A), name: 'lin' },
            { t: polyTerm([ZERO, R(-1), ONE], A), name: 'x2x' },
            // x ln x und 1 − 1/x haben bei 1 ebenfalls das lineare Glied x − 1
            { t: tMul(powerAt(1, A), lnAt(A)), name: 'xln' },
            { t: { expr: sub(num(1), div(num(1), X)), s: sAdd(polySeries([ONE], A), sNeg(binomSeries(R(-1), ONE))) }, name: 'recip' },
          ]
    const [fz, gz] = rng.shuffle(pool).slice(0, 2)
    const f = fz.t
    const g = gz.t
    // Zähler g − f, Nenner f · g
    const N: Term = minus(g, f)
    const D: Term = tMul(f, g)
    const n = order(D.s)
    if (n !== 2 || order(N.s) < 2) continue
    const v = cDiv(N.s[2], D.s[2])
    if (!smallValue(v, 24)) continue
    const p = at(A)
    const expr = sub(div(num(1), f.expr), div(num(1), g.expr))
    const steps: GuidedStep[] = []
    steps.push(
      choiceStep(rng, {
        id: 'form',
        title: 'Art bestimmen',
        question: `Setze $x = ${a}$ ein (von beiden Seiten). Was steht da?`,
        correct: `${math('\\infty - \\infty')} (bzw. $-\\infty + \\infty$), unbestimmt: auf einen Nenner bringen`,
        wrongs: [
          cIsZero(v) ? { content: `${math('\\infty - \\infty = \\infty')}, der Grenzwert ist $\\infty$`, rule: 'lim-inf-minus-inf' } : { content: `${math('\\infty - \\infty = 0')}, der Grenzwert ist 0`, rule: 'lim-inf-minus-inf' },
          { content: 'Beide Brüche haben einen Pol, also existiert der Grenzwert nicht', rule: 'lim-inf-minus-inf' },
        ],
        hint: 'Beide Nenner werden 0, beide Brüche also betragsmäßig riesig.',
        explanation: { detailed: '$\\infty - \\infty$ ist unbestimmt: Es kommt darauf an, welcher Bruch schneller wächst. Auf einen Nenner gebracht steht $\\frac{0}{0}$ da.', short: '$\\infty - \\infty$ ist unbestimmt.' },
        cards: [LIM_CARD.produkt],
      }),
    )
    const right = fracLatex(N.expr, D.expr)
    steps.push(
      choiceStep(rng, {
        id: 'nenner',
        title: 'Auf einen Nenner',
        question: 'Bringe die beiden Brüche auf einen Nenner.',
        correct: math(right),
        wrongs: [
          { content: math(`\\frac{1}{${toLatex(minus(f, g).expr)}}`), rule: 'lim-common-denominator' },
          { content: math(fracLatex(minus(f, g).expr, D.expr)), rule: 'lim-common-denominator' },
          { content: math(fracLatex(N.expr, plus(f, g).expr)), rule: 'lim-common-denominator' },
        ],
        hint: '$\\frac{1}{u} - \\frac{1}{v} = \\frac{v - u}{u \\cdot v}$.',
        explanation: { detailed: `Hauptnenner ist das Produkt: $\\frac{1}{u} - \\frac{1}{v} = \\frac{v - u}{uv}$ mit $u = ${toLatex(f.expr)}$ und $v = ${toLatex(g.expr)}$. Jetzt steht $\\frac{0}{0}$ da.`, short: `$${right}$.` },
        established: [`${limOf(p)} \\left(${toLatex(expr)}\\right) = ${limOf(p)} ${right}`],
        cards: [LIM_CARD.produkt],
      }),
    )
    const chain: Chain = hospitalChain(rng, { p, f: N.expr, g: D.expr, fs: N.s, gs: D.s, n, card: LIM_CARD.hospital })
    if (attempt < 80 && chain.steps.some((s) => s.choices.length < 3)) continue
    steps.push(...chain.steps)
    const graph = zoomOf(N.expr, D.expr, A, n, v)
    return { steps, graph, expr, p, answer: { kind: 'value', value: v }, cards: [LIM_CARD.produkt, LIM_CARD.hospital], shape: `${a}${fz.name}/${gz.name}${k}` }
  }
}

// 1^∞ (Stufe 5): \lim_{x \to 0} B^{\frac{c}{x^j}} = e^{L}
function powerBuild(rng: Rng): Built {
  for (let attempt = 0; ; attempt++) {
    const variant = rng.int(0, 8)
    const k = rng.pick([1, 2, 3, -1, -2])
    const kk = R(k)
    const one = constTerm(ONE, ZERO)
    let base: Term
    let j = 1
    // Basis gegen 1; bei cos und 1 + kx² geht der Exponent mit \frac{1}{x^2}
    switch (variant) {
      case 0:
        base = polyTerm([ONE, kk], ZERO)
        break
      case 1:
        base = ZERO_ATOMS.cos(R(Math.abs(k)))
        j = 2
        break
      case 2:
        base = plus(ZERO_ATOMS.exp(kk), monoTerm(rng.pick([1, 2, -1]), 1))
        break
      case 3:
        base = minus(one, ZERO_ATOMS.sin(kk))
        break
      case 4:
        base = plus(one, ZERO_ATOMS.sin(kk))
        break
      case 5:
        base = plus(one, ZERO_ATOMS.tan(kk))
        break
      case 6:
        base = polyTerm([ONE, ZERO, kk], ZERO)
        j = 2
        break
      case 7:
        base = minus(constTerm(R(2), ZERO), ZERO_ATOMS.exp(kk))
        break
      default:
        base = polyTerm([ONE, kk, ONE], ZERO)
    }
    const c = rng.pick([1, 1, 2, 3])
    // ln B als Reihe: ln(1 + s) = s − s²/2 + s³/3 − …
    const s = sAdd(base.s, polySeries([R(-1)], ZERO))
    let lnS: Series = s.map(() => cRat(ZERO))
    let power: Series = s
    for (let m = 1; m <= 6; m++) {
      lnS = sAdd(lnS, sScale(R(m % 2 === 1 ? 1 : -1, m), power))
      power = sMul(power, s)
    }
    if (order(lnS) !== j) continue
    // Exponent c/x^j: L = c · lim ln B / x^j
    const L = cDiv(sScale(R(c), lnS)[j], cRat(ONE))
    if (!smallValue(L, 12) || cIsZero(L)) continue
    const xj = j === 1 ? X : pow(X, num(2))
    const expo = div(num(c), xj)
    const expr = pow(base.expr, expo)
    const p = at(ZERO)
    const steps: GuidedStep[] = []
    steps.push(
      choiceStep(rng, {
        id: 'form',
        title: 'Art bestimmen',
        question: 'Was streben Basis und Exponent für $x \\to 0$ an?',
        correct: `${math('1^{\\infty}')}, unbestimmt: als $e^{\\ldots}$ schreiben`,
        wrongs: [
          { content: `${math('1^{\\infty} = 1')}, der Grenzwert ist 1`, rule: 'lim-one-power-infinity' },
          { content: `${math('1^{\\infty} = \\infty')}, der Grenzwert ist $\\infty$`, rule: 'lim-one-power-infinity' },
        ],
        hint: 'Setze $x = 0$ in die Basis ein, und schau, wohin der Exponent geht.',
        explanation: { detailed: 'Die Basis geht gegen 1, der Exponent über alle Grenzen: $1^\\infty$ ist unbestimmt. Schreibe $f^g = e^{g \\ln f}$.', short: '$1^\\infty$ ist unbestimmt.' },
        cards: [LIM_CARD.potenz],
      }),
    )
    const lnB = ln(base.expr)
    const rewrite = `e^{${toLatex(expo)} \\cdot ${toLatex(lnB)}}`
    steps.push(
      choiceStep(rng, {
        id: 'umschreiben',
        title: 'Umschreiben',
        question: 'Schreibe die Potenz mit der e-Funktion.',
        correct: math(rewrite),
        wrongs: [
          { content: math(`e^{${base.expr.kind === 'add' ? `\\left(${toLatex(base.expr)}\\right)` : toLatex(base.expr)} \\cdot \\ln\\left(${toLatex(expo)}\\right)}`), rule: 'lim-exp-swap' },
          { content: math(`${toLatex(expo)} \\cdot e^{${toLatex(lnB)}}`), rule: 'lim-exp-swap' },
        ],
        hint: '$f = e^{\\ln f}$, also $f^g = e^{g \\cdot \\ln f}$.',
        explanation: { detailed: `$f^g = \\left(e^{\\ln f}\\right)^g = e^{g \\ln f}$, hier $${rewrite}$. Die e-Funktion ist stetig: Es reicht, den Grenzwert des Exponenten zu bestimmen.`, short: `$${rewrite}$.` },
        established: [`${toLatex(expr)} = ${rewrite}`],
        cards: [LIM_CARD.potenz],
      }),
    )
    // Exponent als Bruch: \frac{c \ln B}{x^j}
    const top = c === 1 ? lnB : mul(num(c), lnB)
    const topS = sScale(R(c), lnS)
    const bottomS = polySeries([...Array.from({ length: j }, () => ZERO), ONE], ZERO)
    const chain = hospitalChain(rng, { p, f: top, g: xj, fs: topS, gs: bottomS, n: j, card: LIM_CARD.hospital, idPrefix: 'exponent-' })
    if (attempt < 80 && chain.steps.some((s2) => s2.choices.length < 3)) continue
    // Fragen der Kette sprechen vom Exponenten
    steps.push(
      ...chain.steps.map((s2, i) =>
        i === 0
          ? { ...s2, question: `Der Exponent ist $${fracLatex(top, xj)}$ mit $\\frac{0}{0}$. ${s2.question}`, established: [`${limOf(p)} ${fracLatex(top, xj)} ${(s2.established as string[])[0]}`] }
          : s2.id === 'exponent-wert'
            ? { ...s2, question: s2.question.replace('Was ist der Grenzwert?', 'Was ist der Grenzwert des Exponenten?') }
            : s2,
      ),
    )
    const eL = expLatex(L)
    steps.push(
      choiceStep(rng, {
        id: 'wert',
        title: 'Grenzwert',
        question: `Der Exponent geht gegen $${valueLatex(L)}$. Was ist der Grenzwert der Potenz?`,
        correct: math(eL),
        wrongs: [
          { content: math(valueLatex(L)), rule: 'lim-forgot-exp' },
          { content: '$1$', rule: 'lim-one-power-infinity' },
          // Kehrwert nur, wenn er sich vom Exponenten unterscheidet (bei 1 wäre er die Lösung)
          ...(cEq(cDiv(cRat(ONE), L), L) ? [] : [{ content: math(expLatex(cDiv(cRat(ONE), L))), rule: 'lim-flip' }]),
          { content: math(expLatex(cNeg(L))), rule: 'lim-value-sign' },
        ],
        hint: 'Der Grenzwert der Potenz ist $e$ hoch den Grenzwert des Exponenten.',
        explanation: { detailed: `$${limOf(p)} ${toLatex(expr)} = e^{${limOf(p)} ${toLatex(expo)} \\ln\\left(${toLatex(base.expr)}\\right)} = ${eL}$.`, short: `$${eL}$.` },
        established: [`${limOf(p)} ${toLatex(expr)} = ${eL}`],
        cards: [LIM_CARD.potenz],
      }),
    )
    return { steps, expr, p, answer: { kind: 'exp', value: L }, cards: [LIM_CARD.potenz, LIM_CARD.hospital], shape: `${variant}${c}${k > 0 ? '+' : '-'}` }
  }
}

// ---------------------------------------------------------------- Einseitig

const sideAnswerLatex = (s: SideAnswer) => (s.kind === 'inf' ? (s.sign > 0 ? '+\\infty' : '-\\infty') : valueLatex(s.value))
const sameSide = (a: SideAnswer, b: SideAnswer) => (a.kind === 'inf' && b.kind === 'inf' ? a.sign === b.sign : a.kind === 'value' && b.kind === 'value' ? cEq(a.value, b.value) : false)

// sameRule: Fehler für „Er ist ∞“, wenn beide Seiten dieselbe Zahl haben (e-Funktion bzw. Arkustangens)
function sideSteps(rng: Rng, o: { p: Point & { kind: 'at' }; left: SideAnswer; right: SideAnswer; leftWrongs: Wrong[]; rightWrongs: Wrong[]; leftWhy: string; rightWhy: string; card: string; sameRule?: string }): GuidedStep[] {
  const a = ratLatex(o.p.a)
  const steps: GuidedStep[] = []
  for (const [side, value, wrongs, why] of [
    ['-', o.left, o.leftWrongs, o.leftWhy],
    ['+', o.right, o.rightWrongs, o.rightWhy],
  ] as const) {
    steps.push(
      choiceStep(rng, {
        id: side === '-' ? 'links' : 'rechts',
        title: side === '-' ? 'Von links' : 'Von rechts',
        question: `Was ist der ${side === '-' ? 'linksseitige' : 'rechtsseitige'} Grenzwert für $x \\to ${a}^${side}$ (also $x ${side === '-' ? '<' : '>'} ${a}$, ganz nah an $${a}$)?`,
        correct: math(sideAnswerLatex(value)),
        wrongs,
        hint: `Setze eine Zahl knapp ${side === '-' ? 'links' : 'rechts'} von $${a}$ ein, z. B. $${side === '-' ? 'x = ' : 'x = '}${a} ${side === '-' ? '-' : '+'} 0{,}01$, und achte auf die Vorzeichen.`,
        explanation: { detailed: why, short: `$${sideAnswerLatex(value)}$.` },
        established: [`\\lim_{x \\to ${a}^${side}} = ${sideAnswerLatex(value)}`],
        cards: [o.card],
      }),
    )
  }
  const same = sameSide(o.left, o.right)
  const correct = same ? `Er ist $${sideAnswerLatex(o.left)}$${o.left.kind === 'inf' ? ' (uneigentlicher Grenzwert)' : ''}` : 'Er existiert nicht, die Seiten sind verschieden'
  const zeroSides = o.left.kind === 'value' && cIsZero(o.left.value)
  const wrongs: Wrong[] = same
    ? [
        { content: 'Er existiert nicht, die Seiten sind verschieden', rule: 'lim-side-sign' },
        o.left.kind === 'inf' ? { content: '$0$', rule: 'lim-c-over-zero' } : zeroSides ? { content: 'Er ist $-\\infty$', rule: o.sameRule ?? 'lim-exp-minus-infinity' } : { content: 'Er ist $\\infty$', rule: o.sameRule ?? 'lim-exp-minus-infinity' },
      ]
    : [
        { content: `Er ist $${sideAnswerLatex(o.right)}$`, rule: 'lim-sides-differ' },
        { content: `Er ist $${sideAnswerLatex(o.left)}$`, rule: 'lim-sides-differ' },
        { content: '$0$', rule: 'lim-c-over-zero' },
      ]
  steps.push(
    choiceStep(rng, {
      id: 'schluss',
      title: 'Beidseitig',
      question: `Was folgt für $${limOf({ kind: 'at', a: o.p.a })}$?`,
      correct,
      wrongs,
      hint: 'Der Grenzwert existiert nur, wenn beide Seiten gleich sind.',
      explanation: { detailed: same ? 'Beide Seiten stimmen überein, also hat auch der beidseitige Grenzwert diesen Wert.' : 'Linker und rechter Grenzwert sind verschieden, also existiert der (beidseitige) Grenzwert nicht.', short: same ? 'Beide Seiten gleich.' : 'Seiten verschieden: existiert nicht.' },
      cards: [o.card],
    }),
  )
  return steps
}

const flipSide = (s: SideAnswer): SideAnswer => (s.kind === 'inf' ? { kind: 'inf', sign: s.sign > 0 ? -1 : 1 } : { kind: 'value', value: cNeg(s.value) })

// Pol: \frac{p(x)}{q(x)} mit q(a) = 0 und p(a) ≠ 0; quad: Nenner quadratisch oder (x − a)^2
function poleBuild(rng: Rng, quad: boolean, cancel = false): Built {
  for (let attempt = 0; ; attempt++) {
    const a = rng.int(-3, 4)
    const A = R(a)
    // Nenner: Faktoren
    const shape = quad ? rng.int(0, 2) : rng.int(0, 2)
    let gC: Rational[]
    let mult = 1
    let other: number | null = null
    if (!quad) gC = fromRoots([A], R(shape === 0 ? 1 : shape === 1 ? -1 : rng.pick([2, 3, -2])))
    else if (shape === 0) {
      gC = fromRoots([A, A])
      mult = 2
    } else {
      other = pickOther(rng, a)
      gC = fromRoots([A, R(other)], shape === 2 ? R(-1) : ONE)
    }
    // Zähler: Zahl, linear oder quadratisch ohne Nullstelle bei a
    const nShape = cancel ? rng.int(0, 2) : quad ? rng.pick([0, 1, 1, 1, 2, 2, 2, 3]) : rng.pick([0, 1, 1, 1, 2, 2, 2])
    // Zahl über x − a ist die einfachste Form: seltener, sonst kommt sie zu oft
    if (!quad && !cancel && nShape === 0 && shape === 0 && rng.chance(0.6)) continue
    let fC: Rational[] = nShape === 0 ? [R(pickNonZero(rng, -5, 5))] : nShape === 1 ? [R(rng.int(-5, 5)), R(rng.pick([1, 2, -1]))] : [R(rng.int(-4, 4)), R(rng.int(-3, 3)), ONE]
    // Kürzen zuerst (Stufe 5): Zähler (x − a)·lead·(x − b), Nenner (x − a)²·(Rest); nach dem Kürzen ein Pol bei a
    let reducedF = fC
    let reducedG = gC
    if (cancel) {
      const b = pickOther(rng, a)
      if (other !== null && b === other) continue
      reducedF = fromRoots([R(b)], R(rng.pick([1, 2, -1])))
      reducedG = other !== null ? fromRoots([A, R(other)]) : fromRoots([A])
      fC = mulPoly(reducedF, fromRoots([A]))
      gC = mulPoly(reducedG, fromRoots([A]))
      mult = 1
    }
    // Zähler cos(πx) (an ganzen Stellen ±1) oder e^{x − a} (dort 1) statt eines Polynoms
    const special: Expr | null = nShape === 3 ? cos(mul(PI, X)) : nShape === 4 ? exp(a === 0 ? X : sub(X, num(a))) : null
    const fa = special ? (nShape === 3 ? R(a % 2 === 0 ? 1 : -1) : ONE) : polyAt(reducedF, A)
    if (isZero(fa)) continue
    // Vorzeichen des Nenners links und rechts: (x − a)^mult · Rest(a)
    const rest = mult === 2 ? [ONE] : divByRoot(reducedG, A)
    const restA = polyAt(rest, A)
    if (isZero(restA)) continue
    const s = ratSign(fa) * ratSign(restA)
    const left: SideAnswer = { kind: 'inf', sign: (mult === 2 ? s : -s) as 1 | -1 }
    const right: SideAnswer = { kind: 'inf', sign: s as 1 | -1 }
    const p = at(A)
    const f = special ?? polyExpr(fC)
    const g = polyExpr(gC)
    const steps: GuidedStep[] = []
    if (cancel) steps.push(indeterminateStep(rng, { id: 'form', title: 'Einsetzen', p, kind: 'zeroZero', result: 'none', method: `zerlegen und $\\left(${toLatex(linFactor(A))}\\right)$ kürzen`, card: LIM_CARD.kuerzen }))
    steps.push(
      choiceStep(rng, {
        id: cancel ? 'pol' : 'form',
        title: 'Einsetzen',
        question: cancel
          ? `Nach dem Kürzen von $\\left(${toLatex(linFactor(A))}\\right)$ bleibt $${fracLatex(polyExpr(reducedF), polyExpr(reducedG))}$. Setze jetzt $x = ${a}$ ein. Was steht da?`
          : `Setze $x = ${a}$ ein. Was steht da?`,
        correct: `${math(`\\frac{${ratLatex(fa)}}{0}`)}: Der Betrag wächst über alle Grenzen, das Vorzeichen entscheidet`,
        wrongs: [
          { content: `${math(`\\frac{${ratLatex(fa)}}{0} = 0`)}, der Grenzwert ist 0`, rule: 'lim-c-over-zero' },
          { content: `${math('\\frac{0}{0}')}, unbestimmt: L'Hospital`, rule: 'lim-no-indeterminate' },
          { content: `${math(`\\frac{${ratLatex(fa)}}{0} = ${ratLatex(fa)}`)}`, rule: 'lim-c-over-zero' },
        ],
        hint: 'Setze die Stelle in Zähler und Nenner getrennt ein.',
        explanation: { detailed: `Zähler: $${ratLatex(fa)}$, Nenner: 0. Bei $\\frac{c}{0}$ mit $c \\ne 0$ wird der Bruch betragsmäßig beliebig groß; ob $+\\infty$ oder $-\\infty$, hängt vom Vorzeichen des Nenners auf jeder Seite ab.`, short: `$\\frac{${ratLatex(fa)}}{0}$: Pol.` },
        cards: [LIM_CARD.einseitig],
      }),
    )
    const denWhy = mult === 2 ? `$\\left(${toLatex(linFactor(A))}\\right)^2$ ist auf beiden Seiten positiv` : `$${toLatex(linFactor(A))}$ ist links von $${a}$ negativ, rechts positiv`
    const why = (side: SideAnswer, which: string) => `Zähler gegen $${ratLatex(fa)}$, der Faktor ${denWhy}${restA.n === 1n && restA.d === 1n ? '' : `, der Rest des Nenners ist $${ratLatex(restA)}$`}. ${which}: Der Bruch geht gegen $${sideAnswerLatex(side)}$.`
    steps.push(
      ...sideSteps(rng, {
        p,
        left,
        right,
        leftWrongs: [
          { content: math(sideAnswerLatex(flipSide(left))), rule: 'lim-side-sign' },
          { content: '$0$', rule: 'lim-c-over-zero' },
        ],
        rightWrongs: [
          { content: math(sideAnswerLatex(flipSide(right))), rule: 'lim-side-sign' },
          { content: '$0$', rule: 'lim-c-over-zero' },
        ],
        leftWhy: why(left, 'Links'),
        rightWhy: why(right, 'Rechts'),
        card: LIM_CARD.einseitig,
      }),
    )
    const answer: LimitAnswer = sameSide(left, right) ? (left as LimitAnswer) : { kind: 'none' }
    return { steps, graph: poleOf(div(f, g), A, left, right), expr: div(f, g), p, answer, sides: [left, right], cards: [LIM_CARD.einseitig], shape: `${quad ? 'q' : 'l'}${shape}${nShape}${s}${a === 0 ? 0 : a > 0 ? '+' : '-'}${cancel ? 'c' : ''}` }
  }
}
function mulPoly(a: readonly Rational[], b: readonly Rational[]): Rational[] {
  const out = Array.from({ length: a.length + b.length - 1 }, () => ZERO)
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = ratAdd(out[i + j], ratMul(x, y)))))
  return out
}
// Teilt durch (x − r) (r Nullstelle), Horner
function divByRoot(c: readonly Rational[], r: Rational): Rational[] {
  const n = c.length - 1
  const out = Array.from({ length: n }, () => ZERO)
  let carry = ZERO
  for (let i = n; i >= 1; i--) {
    carry = ratAdd(c[i], ratMul(carry, r))
    out[i - 1] = carry
  }
  return out
}

// Nenner im Exponenten bzw. im Argument: x − a, a − x oder (x − a)²; Vorzeichen knapp links und rechts von a
type PoleDen = { readonly expr: Expr; readonly left: 1 | -1; readonly right: 1 | -1; readonly mode: string }
function poleDen(rng: Rng, a: number): PoleDen {
  const A = R(a)
  const r = rng.next()
  if (r < 0.25) return { expr: pow(linFactor(A), num(2)), left: 1, right: 1, mode: 'q' }
  if (a !== 0 && r < 0.5) return { expr: sub(num(a), X), left: 1, right: -1, mode: 'r' }
  return { expr: linFactor(A), left: -1, right: 1, mode: 'l' }
}
const sideWord = (s: 1 | -1) => (s < 0 ? 'negativ' : 'positiv')

// e^{\frac{k}{x - a}}: links 0, rechts ∞ (k > 0); expFrac: \frac{c}{1 + e^{k/(x − a)}}: links c, rechts 0
function expPoleBuild(rng: Rng, frac: boolean): Built {
  const a = rng.int(-2, 3)
  const A = R(a)
  const kShown = pickNonZero(rng, -3, 3)
  const den = poleDen(rng, a)
  const inner = div(num(Math.abs(kShown)), den.expr)
  const expo = kShown < 0 ? neg(inner) : inner
  const e = exp(expo)
  const c = rng.pick([1, 2, 3, 4, 6])
  // Bruch: \frac{c}{1 + e^{…}}, \frac{c e^{…}}{1 + e^{…}} oder \frac{c}{d + e^{…}}; Werte, wenn e^{…} gegen 0 bzw. ∞ geht
  const fk = frac ? rng.int(0, 2) : -1
  const d = rng.pick([2, 3, 4])
  const top = c === 1 ? e : mul(num(c), e)
  const expr = !frac ? (c > 1 && rng.chance(0.6) ? mul(num(c), e) : e) : fk === 0 ? div(num(c), add(num(1), e)) : fk === 1 ? div(top, add(num(1), e)) : div(num(c), add(num(d), e))
  const coef = frac ? c : toLatex(expr).startsWith(String(c)) ? c : 1
  const atZero = fk === 0 ? cRat(R(c)) : fk === 1 ? cRat(ZERO) : cRat(R(c, d))
  const atInf = fk === 1 ? cRat(R(c)) : cRat(ZERO)
  // Exponent links: k/(negativ) → −∞·sign(k)
  const ks = kShown > 0 ? 1 : -1
  const expLeft = (ks * den.left) as 1 | -1
  const expRight = (ks * den.right) as 1 | -1
  const valueOf = (expSign: 1 | -1): SideAnswer => (frac ? { kind: 'value', value: expSign < 0 ? atZero : atInf } : expSign < 0 ? { kind: 'value', value: cRat(ZERO) } : { kind: 'inf', sign: 1 })
  const left = valueOf(expLeft)
  const right = valueOf(expRight)
  const p = at(A)
  const wrongFor = (side: SideAnswer, expSign: 1 | -1): Wrong[] => {
    const other = valueOf((-expSign) as 1 | -1)
    const list: Wrong[] = [{ content: math(sideAnswerLatex(other)), rule: 'lim-side-sign' }]
    // e^0 statt 0 bzw. e^{−∞} als −∞ oder 1
    const withOne = frac ? (fk === 0 ? cRat(R(c, 2)) : fk === 1 ? cRat(R(c, 2)) : cRat(R(c, d + 1))) : cRat(R(coef))
    if (expSign < 0 && !frac) list.push({ content: '$-\\infty$', rule: 'lim-exp-minus-infinity' })
    list.push({ content: math(valueLatex(withOne)), rule: 'lim-exp-exponent-zero' })
    if (frac) list.push({ content: math(valueLatex(cRat(R(-c)))), rule: 'lim-value-sign' })
    return list.filter((w) => w.content !== math(sideAnswerLatex(side)))
  }
  const whyOf = (expSign: 1 | -1, side: SideAnswer, which: string) =>
    `${which} geht der Exponent $${toLatex(expo)}$ gegen $${expSign < 0 ? '-\\infty' : '+\\infty'}$, also $e^{\\ldots} \\to ${expSign < 0 ? '0' : '\\infty'}$. Der Term geht gegen $${sideAnswerLatex(side)}$.`
  const steps: GuidedStep[] = [
    choiceStep(rng, {
      id: 'exponent',
      title: 'Exponent',
      question: `Wohin geht der Exponent $${toLatex(expo)}$ für $x \\to ${a}^-$ (knapp links von $${a}$)?`,
      correct: math(expLeft < 0 ? '-\\infty' : '+\\infty'),
      wrongs: [
        { content: math(expLeft < 0 ? '+\\infty' : '-\\infty'), rule: 'lim-side-sign' },
        { content: '$0$', rule: 'lim-c-over-zero' },
      ],
      hint: `Links von $${a}$ ist $${toLatex(den.expr)}$ ${sideWord(den.left)}.`,
      explanation: { detailed: `Für $x < ${a}$ ist $${toLatex(den.expr)}$ ${sideWord(den.left)} und klein, also ist $${toLatex(expo)}$ betragsmäßig riesig mit Vorzeichen $${expLeft < 0 ? '-' : '+'}$.`, short: `Gegen $${expLeft < 0 ? '-\\infty' : '+\\infty'}$.` },
      cards: [LIM_CARD.einseitig],
    }),
    ...sideSteps(rng, { p, left, right, leftWrongs: wrongFor(left, expLeft), rightWrongs: wrongFor(right, expRight), leftWhy: whyOf(expLeft, left, 'Links'), rightWhy: whyOf(expRight, right, 'Rechts'), card: LIM_CARD.einseitig, sameRule: 'lim-exp-minus-infinity' }),
  ]
  return { steps, graph: poleOf(expr, A, left, right), expr, p, answer: sameSide(left, right) ? (left as LimitAnswer) : { kind: 'none' }, sides: [left, right], cards: [LIM_CARD.einseitig], shape: `${frac ? `f${fk}` : 'e'}${kShown > 0 ? '+' : '-'}${den.mode}${a === 0 ? 0 : a > 0 ? '+' : '-'}${coef === 1 ? '' : 'c'}` }
}

// c · arctan\frac{k}{x - a}: links ∓ cπ/2, rechts ± cπ/2
function arctanPoleBuild(rng: Rng): Built {
  const a = rng.int(-2, 3)
  const A = R(a)
  const k = pickNonZero(rng, -3, 3)
  const c = rng.pick([1, 1, 2, 4])
  const den = poleDen(rng, a)
  const inner = div(num(Math.abs(k)), den.expr)
  const arg = k < 0 ? neg(inner) : inner
  const at_ = fn('arctan', arg)
  const expr0 = c === 1 ? at_ : mul(num(c), at_)
  const half = (s: number): SideAnswer => ({ kind: 'value', value: cRat(R(s * c, 2), 1) })
  const ks = k > 0 ? 1 : -1
  const argLeft = ks * den.left
  const argRight = ks * den.right
  const left = half(argLeft)
  const right = half(argRight)
  const p = at(A)
  const wr = (v: SideAnswer): Wrong[] => [
    { content: math(sideAnswerLatex(flipSide(v))), rule: 'lim-side-sign' },
    { content: math(v.kind === 'value' && cSign(v.value) < 0 ? '-\\infty' : '+\\infty'), rule: 'lim-arctan-side' },
    { content: '$0$', rule: 'lim-arctan-side' },
  ]
  const steps: GuidedStep[] = [
    choiceStep(rng, {
      id: 'argument',
      title: 'Argument',
      question: `Wohin geht $${toLatex(arg)}$ für $x \\to ${a}^-$ (knapp links von $${a}$)?`,
      correct: math(argLeft < 0 ? '-\\infty' : '+\\infty'),
      wrongs: [
        { content: math(argLeft < 0 ? '+\\infty' : '-\\infty'), rule: 'lim-side-sign' },
        { content: '$0$', rule: 'lim-c-over-zero' },
      ],
      hint: `Links von $${a}$ ist $${toLatex(den.expr)}$ ${sideWord(den.left)}.`,
      explanation: { detailed: `Für $x < ${a}$ ist $${toLatex(den.expr)}$ ${sideWord(den.left)} und klein, also geht $${toLatex(arg)}$ gegen $${argLeft < 0 ? '-\\infty' : '+\\infty'}$.`, short: `Gegen $${argLeft < 0 ? '-\\infty' : '+\\infty'}$.` },
      cards: [LIM_CARD.einseitig],
    }),
    ...sideSteps(rng, {
      p,
      left,
      right,
      leftWrongs: wr(left),
      rightWrongs: wr(right),
      leftWhy: `Das Argument geht gegen $${argLeft < 0 ? '-\\infty' : '+\\infty'}$, und $\\arctan t \\to ${argLeft < 0 ? '-' : ''}\\frac{\\pi}{2}$.`,
      sameRule: 'lim-arctan-side',
      rightWhy: `Das Argument geht gegen $${argRight > 0 ? '+\\infty' : '-\\infty'}$, und $\\arctan t \\to ${argRight > 0 ? '' : '-'}\\frac{\\pi}{2}$.`,
      card: LIM_CARD.einseitig,
    }),
  ]
  return { steps, graph: poleOf(expr0, A, left, right), expr: expr0, p, answer: sameSide(left, right) ? (left as LimitAnswer) : { kind: 'none' }, sides: [left, right], cards: [LIM_CARD.einseitig], shape: `${k > 0 ? '+' : '-'}${c}${den.mode}${a === 0 ? 0 : a > 0 ? '+' : '-'}` }
}

// ---------------------------------------------------------------- Aufgabe bauen

const BUILDERS: Readonly<Record<LimitKind, (rng: Rng, level: Level) => Built>> = {
  factorLin: (rng) => factorBuild(rng, rng.chance(0.5) ? 2 : 2, 1, 1),
  factorQuad: (rng, level) => factorBuild(rng, 2, rng.chance(0.3) ? 1 : 2, level),
  factorCubic: (rng, level) => factorBuild(rng, 3, rng.int(1, 2), level),
  direct: (rng) => directBuild(rng),
  conjugate: (rng) => conjugateBuild(rng, false),
  conjugateDen: (rng) => conjugateBuild(rng, rng.chance(0.6)),
  paramFactor: (rng) => paramFactorBuild(rng),
  hosp1: (rng) => hospitalBuild(rng, 1),
  hospAt: (rng) => hospitalAtBuild(rng),
  infLog: (rng) => infBuild(rng, 'log'),
  hosp2: (rng) => hospitalBuild(rng, 2),
  infExp: (rng) => infBuild(rng, 'exp'),
  hospMix: (rng) => (rng.chance(0.5) ? hospitalBuild(rng, 2, { mixed: true }) : hospitalBuild(rng, 3)),
  hosp3: (rng) => hospitalBuild(rng, 3, { mixed: true }),
  paramHosp: (rng) => paramHospBuild(rng),
  prodLog: (rng) => prodLogBuild(rng),
  prodInf: (rng, level) => prodInfBuild(rng, level),
  prodExp: (rng, level) => prodExpBuild(rng, level),
  diffRecip: (rng, level) => diffRecipBuild(rng, level),
  power: (rng) => powerBuild(rng),
  pole: (rng) => poleBuild(rng, false),
  poleQuad: (rng) => poleBuild(rng, true),
  expPole: (rng) => expPoleBuild(rng, false),
  arctanPole: (rng) => arctanPoleBuild(rng),
  expFrac: (rng) => expPoleBuild(rng, true),
  poleCancel: (rng) => poleBuild(rng, rng.chance(0.5), true),
}

const blockOfKind = (kind: LimitKind): LimitBlock => LIMIT_BLOCK_IDS.find((b) => Object.values(LIMIT_KINDS[b]).some((ks) => ks.includes(kind)))!

// e hoch L, bei L = 1 nur e
export const expLatex = (L: Coef) => (cEq(L, cRat(ONE)) ? 'e' : `e^{${valueLatex(L)}}`)

export function answerExpr(answer: LimitAnswer): Expr {
  switch (answer.kind) {
    case 'value':
      return coefExpr(answer.value)
    case 'exp':
      return cEq(answer.value, cRat(ONE)) ? E : pow(E, coefExpr(answer.value))
    case 'inf':
      return answer.sign > 0 ? variable('\\infty') : neg(variable('\\infty'))
    case 'none':
      return variable(NO_SOLUTION_INPUT)
  }
}

export function answerLatex(answer: LimitAnswer): string {
  switch (answer.kind) {
    case 'value':
      return valueLatex(answer.value)
    case 'exp':
      return expLatex(answer.value)
    case 'inf':
      return answer.sign > 0 ? '\\infty' : '-\\infty'
    case 'none':
      return '\\text{existiert nicht}'
  }
}

export function buildLimitTask(ref: TaskRef, kind?: LimitKind): LimitTask {
  const rng = createRng(`grenzwerte:${ref.level}:${ref.seed}`)
  const block = (seedBlock(ref.seed)?.block as LimitBlock | undefined) ?? 'hospital'
  const kinds = LIMIT_KINDS[LIMIT_BLOCK_IDS.includes(block) ? block : 'hospital'][ref.level]
  const chosen = kind ?? rng.pick(kinds)
  const built = BUILDERS[chosen](rng, ref.level) as Built & { shownExpr?: Expr }
  const shownExpr = built.shownExpr ?? built.expr
  const lim = limOf(built.p.kind === 'at' && built.p.side ? built.p : built.p)
  const functionLatex = `${lim} ${needsParens(shownExpr) ? `\\left(${toLatex(shownExpr)}\\right)` : toLatex(shownExpr)}`
  const one = built.sides !== undefined
  const instruction = one ? 'Bestimme den linken und den rechten Grenzwert. Existiert der Grenzwert?' : 'Bestimme den Grenzwert.'
  const resultLatex = `${lim} ${needsParens(built.expr) ? `\\left(${toLatex(built.expr)}\\right)` : toLatex(built.expr)} = ${answerLatex(built.answer)}`
  const ruleHint = { short: built.steps[0].hint, detailed: built.steps.map((s) => s.hint).join(' ') }
  const signs = (toLatex(shownExpr).match(/-/g) ?? []).length
  return {
    ref,
    kind: chosen,
    block: blockOfKind(chosen),
    instruction,
    ...(built.note ? { note: built.note } : {}),
    steps: built.steps,
    cards: built.cards,
    functionLatex,
    expr: shownExpr,
    resultLatex,
    ruleHint,
    answerLabel: lim,
    lim,
    answer: built.answer,
    ...(built.graph ? { resultGraph: built.graph } : {}),
    result: answerExpr(built.answer),
    // Form mit Vorzeichen: x^2 - 4 und x^2 + 4 sind verschiedene Aufgaben (Zahlen zählen nicht)
    form: `${ref.level}:${chosen}:${built.shape}:${signs}:${formOfLatex(functionLatex.replace(/-/g, "M").replace(/\+/g, "P"))}`,
    check: { expr: built.expr, p: built.p, ...(built.sides ? { sides: built.sides } : {}) },
  }
}
const needsParens = (e: Expr) => e.kind === 'add'

// Für Tests: exakter Wert einer Zahl ohne Variable
export const exactOf = exactValue
