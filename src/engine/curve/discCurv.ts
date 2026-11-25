import { type Poly, poly, polyRoots, polyValue } from '../analysis/signChart.ts'
import { type Rational, ZERO, rat, ratAdd, ratMul, ratNeg, ratToNumber } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { ratPolyLatex } from './asymptote.ts'
import {
  type Domain,
  type Opt,
  type XPoint,
  PRODUCT_HINT,
  QUOT_HINT,
  half,
  lnFrac,
  lnLin,
  lnSolveWrongs,
  par,
  pointsText,
  polyExpAnsatz,
  polyExpAt,
  polyExpFactored,
  polyExpSolveWrongs,
  productHow,
  qeFlip,
  qeLatex,
  quotHow,
  xLatex,
  xNum,
  xe,
  xr,
} from './discFns.ts'
import { ratLatex } from './rationalFn.ts'
import { type EVal, coefLatex, differentiate, evNumber, evOf, expLatex } from './tangentFns.ts'

// Krümmung und Wendepunkte der Kurvendiskussion mit e und ln (M13 Schritt 8b-1, docs/PLAN-M13.md „Krümmung und Wendepunkte: so
// gebaut“): je Form aus discFns.ts die zweite Ableitung (Ansatz aus f' mit Produkt- oder Quotientenregel, zusammengefasst), die Stellen
// mit f''(x) = 0 und die Wendepunkte mit Höhe, alles exakt. Wendestellen sind nicht immer r·e^q wie die Stellen mit f' = 0: x₀ ± √2/2
// bei der Glockenkurve, ln(2 ± √3) bei e^{kx}/(e^{kx} + 1)², e^{8/3} bei ln x/√x. Darum stehen Stellen und Höhen hier als XVal (LaTeX
// und Kommazahl). Die Bauer werden nur aufgerufen, wenn discFns.ts eine Form baut (keine Werte beim Laden der Datei aus discFns.ts, die
// beiden Dateien importieren sich gegenseitig). Sie ziehen keinen Zufall: Nummern ohne Krümmung bleiben, wie sie waren.

// Zahl als LaTeX und Kommazahl
export type XVal = { readonly latex: string; readonly num: number }
export const xv = (p: XPoint): XVal => ({ latex: xLatex(p), num: xNum(p) })
export const yv = (y: EVal): XVal => ({ latex: qeLatex(y), num: evNumber(y) })
// Punkt (Stelle und Höhe)
export type DInfl = { readonly x: XVal; readonly y: XVal }
const pt = (x: XPoint, y: EVal): DInfl => ({ x: xv(x), y: yv(y) })

export type DCurv = {
  // f'' zusammengefasst, Ansatz beim Ableiten von f' (erste Zeile), falsche Ansätze, Rechenweg, Tipp
  readonly ddLatex: string
  readonly ddValue: (x: number) => number
  readonly ansatz: string
  readonly ansatzWrongs: readonly Opt<string>[]
  readonly ddHow: string
  readonly ddHint: string
  // alle Stellen mit f''(x) = 0 in D_f mit ihrer Höhe (aufsteigend), Rechenweg, falsche Lösungen, Satz zum Vorzeichen von f''
  readonly zeros: readonly DInfl[]
  readonly solveHow: string
  readonly solveWrongs: readonly Opt<readonly XVal[]>[]
  readonly signHow: string
  // falsche Wendepunkte aus typischen Fehlern dieser Form (die allgemeinen kommen in discTasks.ts dazu)
  readonly inflWrongs: readonly Opt<readonly DInfl[]>[]
  // davon die Stellen mit Vorzeichenwechsel von f'': die Wendepunkte (finishCurv)
  readonly infl: readonly DInfl[]
}
export type CurvDraft = Omit<DCurv, 'infl'>

// falsche Stellen aus discFns.ts; „Nullstelle des Nenners“ hat hier einen eigenen Fehler mit f'' statt f'
const asVals = (o: Opt<readonly XPoint[]>): Opt<readonly XVal[]> => ({ value: o.value.map(xv), rule: o.rule === 'unt-tan-den-root' ? 'unt-disk-curv-den' : o.rule })
const flipped = (pts: readonly (readonly [XPoint, EVal])[]): Opt<readonly DInfl[]> => ({ value: pts.map(([x, y]) => pt(x, qeFlip(y))), rule: 'unt-disk-height-exp' })

// Wendestellen weit draußen machen das Bild unbrauchbar (die Kurve schrumpft auf einen Strich)
const MAX_E = 5
const MAX_LN = 25

// Prüft die Stellen mit Kommazahlen (f''(x₀) = 0, Höhe f(x₀), in D_f) und bestimmt die Wendepunkte über das Vorzeichen von f'' links und
// rechts; null, wenn etwas nicht passt (dann fragt die Aufgabe nicht nach der Krümmung)
export function finishCurv(d: CurvDraft | null, value: (x: number) => number, domain: Domain): DCurv | null {
  if (!d) return null
  const xs = d.zeros.map((z) => z.x.num)
  const cuts = [...xs, ...(domain === 'pos1' ? [1] : []), ...(domain === 'R' ? [] : [0])]
  const side = (x: number, dir: -1 | 1) => {
    const others = cuts.filter((c) => (dir < 0 ? c < x - 1e-12 : c > x + 1e-12))
    if (others.length === 0) return domain === 'R' || dir > 0 ? x + dir : x / 2
    return (x + (dir < 0 ? Math.max(...others) : Math.min(...others))) / 2
  }
  const infl: DInfl[] = []
  for (let i = 0; i < d.zeros.length; i++) {
    const { x, y } = d.zeros[i]
    if (i > 0 && x.num <= d.zeros[i - 1].x.num) return null
    if (domain === 'R' ? Math.abs(x.num) > MAX_E : x.num <= 0 || x.num > MAX_LN || (domain === 'pos1' && Math.abs(x.num - 1) < 1e-9)) return null
    const scale = Math.max(1, Math.abs(d.ddValue(side(x.num, -1))), Math.abs(d.ddValue(side(x.num, 1))))
    if (Math.abs(d.ddValue(x.num)) > 1e-9 * scale) return null
    if (Math.abs(value(x.num) - y.num) > 1e-9 * Math.max(1, Math.abs(y.num))) return null
    if (Math.sign(d.ddValue(side(x.num, -1))) !== Math.sign(d.ddValue(side(x.num, 1)))) infl.push(d.zeros[i])
  }
  return { ...d, infl }
}

// ---------------------------------------------------------------- mit e-Funktion

// f = P·e^{kx}, f' = Q·e^{kx}: f'' = R·e^{kx} mit R = Q' + k·Q (Produktregel wie bei f'). Nur mit rationalen Wendestellen: bei
// (x² + bx + c)e^{±x} also nur mit Sattelpunkt (die Diskriminante von R ist die von f plus 8)
export function polyExpCurv(P: Poly, k: number, Q: Poly, level: Level): CurvDraft | null {
  const dQ = differentiate(Q)
  const R = poly(...[0, 1, 2].map((j) => ratAdd(dQ[j] ?? ZERO, ratMul(rat(k), Q[j] ?? ZERO))))
  const rs = polyRoots(R)
  if (!rs || rs.roots.some((r) => r.d > 2n || Math.abs(ratToNumber(r)) > MAX_E)) return null
  const pts: [XPoint, EVal][] = []
  for (const r of rs.roots) {
    const y = polyExpAt(P, k, r)
    // bis Stufe 2 nur ganze Hochzahlen (keine Wurzel aus e)
    if (!y || (level <= 2 && y.some((t) => !Number.isInteger(t.n)))) return null
    pts.push([xr(r), y])
  }
  const ddLatex = polyExpFactored(R, k)
  const an = polyExpAnsatz(Q, k)
  const E = expLatex(k)
  const xs = pts.map(([x]) => x)
  return {
    ddLatex,
    ddValue: (x) => polyValue(R, x) * Math.exp(k * x),
    ansatz: an.correct,
    ansatzWrongs: an.wrongs,
    ddHow: `${an.how} $${E}$ ausklammern und zusammenfassen: $f''(x) = ${ddLatex}$.`,
    ddHint: `Leite $f'$ wie $f$ mit der Produktregel ab. ${PRODUCT_HINT} Die Ableitung von $e^{kx}$ ist $k\\,e^{kx}$.`,
    zeros: pts.map(([x, y]) => pt(x, y)),
    solveHow: `$${E}$ ist nie $0$. Also muss $${ratPolyLatex(R)} = 0$ sein: ${pointsText(xs)}.`,
    solveWrongs: polyExpSolveWrongs(xs, null).map(asVals),
    signHow: `$${E}$ ist immer positiv, das Vorzeichen von $f''$ ist also das von $${ratPolyLatex(R)}$.`,
    inflWrongs: pts.length > 0 ? [flipped(pts)] : [],
  }
}

const SQRT2_HALF = '\\frac{\\sqrt{2}}{2}'

// c·e^{p(x)} mit p = s·(x − x₀)² + top: f' = 2sc(x − x₀)e^{p}, f'' = 2c(2(x − x₀)² + s)e^{p}. Glocke (s = −1): Wendestellen x₀ ± √2/2
// auf der Höhe c·e^{top − 1/2}; s = 1: f'' hat überall das Vorzeichen von c, keine Wendepunkte
export function gaussCurv(c: number, s: number, xc: number, p: Poly, top: number): CurvDraft {
  const E = `e^{${ratPolyLatex(p)}}`
  const dp = differentiate(p)
  const R0 = poly(2 * xc * xc + s, -4 * xc, 2)
  const R0L = ratPolyLatex(R0)
  const ddLatex = `${coefLatex(rat(2 * c))}\\left(${R0L}\\right)${E}`
  const u = ratPolyLatex(poly(-2 * s * c * xc, 2 * s * c))
  const du = `${2 * s * c}`
  const dv = `${par(ratPolyLatex(dp))}${E}`
  const first = `${par(du)} \\cdot ${E}`
  const sq = xc === 0 ? 'x^{2}' : `${par(ratPolyLatex(poly(-xc, 1)))}^{2}`
  const at = (sign: number, centre = xc): XVal => ({
    latex: centre === 0 ? `${sign < 0 ? '-' : ''}${SQRT2_HALF}` : `${centre} ${sign < 0 ? '-' : '+'} ${SQRT2_HALF}`,
    num: centre + sign * Math.SQRT1_2,
  })
  const y = evOf(rat(c), top - 0.5)
  const both = [at(-1), at(1)]
  const bell = s < 0
  const ddValue = (x: number) => 2 * c * (2 * (x - xc) * (x - xc) + s) * Math.exp(polyValue(p, x))
  return {
    ddLatex,
    ddValue,
    ansatz: `${first} + ${par(u)} \\cdot ${dv}`,
    ansatzWrongs: [
      { value: first, rule: 'unt-tan-d-product-half' },
      { value: `${first} + ${par(u)} \\cdot ${E}`, rule: 'unt-disk-d-inner' },
      { value: `${par(du)} \\cdot ${dv}`, rule: 'unt-tan-d-product-times' },
    ],
    ddHow: `${productHow(u, du, E, dv)} $${E}$ ausklammern und zusammenfassen: $f''(x) = ${ddLatex}$.`,
    ddHint: `Leite $f'$ mit der Produktregel ab. ${PRODUCT_HINT} Kettenregel: $\\left(e^{u(x)}\\right)' = u'(x) \\cdot e^{u(x)}$.`,
    zeros: bell ? both.map((x) => ({ x, y: yv(y) })) : [],
    solveHow: bell
      ? `$${E}$ ist nie $0$. Also $${R0L} = 0 \\;\\Leftrightarrow\\; ${sq} = \\frac{1}{2} \\;\\Leftrightarrow\\; x = ${xc === 0 ? '' : `${xc} `}\\pm \\frac{1}{\\sqrt{2}} = ${xc === 0 ? '' : `${xc} `}\\pm ${SQRT2_HALF}$.`
      : `$${E}$ ist nie $0$, und $${R0L} = 0$ hieße $${sq} = -\\frac{1}{2}$. Ein Quadrat ist nie negativ: keine Stelle.`,
    solveWrongs: bell
      ? [{ value: [at(1)], rule: 'unt-disk-curv-pm' }, ...(xc !== 0 ? [{ value: [at(-1, -xc), at(1, -xc)], rule: 'unt-root-sign' }] : [])]
      : [{ value: both, rule: 'unt-disk-curv-square' }],
    signHow: bell
      ? `$${E}$ ist immer positiv, das Vorzeichen von $f''$ ist also das von $${coefLatex(rat(2 * c))}\\left(${R0L}\\right)$.`
      : `$${E}$ ist immer positiv und $${R0L} = 2${sq} + 1$ auch: $f''$ hat überall das Vorzeichen von $${2 * c}$.`,
    inflWrongs: bell
      ? [
          { value: both.map((x) => ({ x, y: yv(qeFlip(y)) })), rule: 'unt-disk-height-exp' },
          { value: [{ x: at(1), y: yv(y) }], rule: 'unt-disk-curv-pm' },
        ]
      : [],
  }
}

// c·e^{kx}/(e^{kx} + 1)²: f' = ck·e^{kx}(1 − e^{kx})/(e^{kx} + 1)³, f'' = ck²·e^{kx}(e^{2kx} − 4e^{kx} + 1)/(e^{kx} + 1)⁴. Mit u = e^{kx}:
// u² − 4u + 1 = 0, u = 2 ± √3, also x = ln(2 ± √3)/k; die Höhe ist dort c/6 (u/(u + 1)² = 1/6)
export function logisticCurv(c: number, k: number): CurvDraft {
  const Ek = expLatex(k)
  const E2 = expLatex(2 * k)
  const den = `\\left(${Ek} + 1\\right)`
  const kEk = `${k === 1 ? '' : k}${Ek}`
  const ck = c * k
  const ck2 = c * k * k
  const ddLatex = `${ck2 < 0 ? '-' : ''}\\frac{${Math.abs(ck2) === 1 ? '' : Math.abs(ck2)}${Ek}\\left(${E2} - 4${Ek} + 1\\right)}{${den}^{4}}`
  const u = `${Ek} - ${E2}`
  const du = `${kEk} - ${2 * k}${E2}`
  const first = `\\left(${du}\\right) \\cdot ${den}^{3}`
  const second = `\\left(${u}\\right) \\cdot 3${den}^{2}`
  const front = ck === 1 ? '' : ck === -1 ? '-' : `${ck} \\cdot `
  const quot = (num: string, d: string) => `${front}\\frac{${num}}{${d}}`
  const lnOf = (sign: string) => `${k === 1 ? '' : `\\frac{1}{${k}}`}\\ln\\left(2 ${sign} \\sqrt{3}\\right)`
  const xs: XVal[] = [
    { latex: lnOf('-'), num: Math.log(2 - Math.sqrt(3)) / k },
    { latex: lnOf('+'), num: Math.log(2 + Math.sqrt(3)) / k },
  ]
  const y = yv(evOf(rat(c, 6)))
  const us: XVal[] = [
    { latex: '2 - \\sqrt{3}', num: 2 - Math.sqrt(3) },
    { latex: '2 + \\sqrt{3}', num: 2 + Math.sqrt(3) },
  ]
  const E = (x: number) => Math.exp(k * x)
  return {
    ddLatex,
    ddValue: (x) => (ck2 * E(x) * (E(x) * E(x) - 4 * E(x) + 1)) / Math.pow(E(x) + 1, 4),
    ansatz: quot(`${first} - ${second} \\cdot ${kEk}`, `${den}^{6}`),
    ansatzWrongs: [
      { value: quot(`${second} \\cdot ${kEk} - ${first}`, `${den}^{6}`), rule: 'unt-tan-d-quot-sign' },
      { value: quot(`${first} - ${second} \\cdot ${kEk}`, `${den}^{3}`), rule: 'unt-tan-d-quot-square' },
      { value: quot(`${first} - ${second}`, `${den}^{6}`), rule: 'unt-disk-d-inner' },
    ],
    ddHow: `Schreibe $f'(x) = ${front}\\frac{${u}}{${den}^{3}}$. ${quotHow(u, du, `${den}^{3}`, `3${den}^{2} \\cdot ${kEk}`)} Zweimal $${den}$ kürzen und $${Ek}$ ausklammern: $f''(x) = ${ddLatex}$.`,
    ddHint: `${QUOT_HINT} Im Zähler $${Ek}\\left(1 - ${Ek}\\right) = ${u}$, den Nenner mit der Kettenregel ableiten.`,
    zeros: xs.map((x) => ({ x, y })),
    solveHow: `$${Ek}$ und der Nenner sind immer positiv. Also $${E2} - 4${Ek} + 1 = 0$. Mit $u = ${Ek}$: $u^{2} - 4u + 1 = 0$, $u = 2 \\pm \\sqrt{3}$, beide positiv. Zurück: $${k === 1 ? '' : k}x = \\ln\\left(2 \\pm \\sqrt{3}\\right)$, also $x = ${lnOf('-')}$ und $x = ${lnOf('+')}$.`,
    solveWrongs: [
      { value: us, rule: 'unt-disk-curv-subst' },
      { value: [xs[1]], rule: 'unt-disk-curv-pm' },
    ],
    signHow: `$${Ek}$ und der Nenner sind immer positiv, das Vorzeichen von $f''$ ist also das von $${c < 0 ? '-' : ''}\\left(${E2} - 4${Ek} + 1\\right)$, mit $u = ${Ek}$ also von $${c < 0 ? '-' : ''}\\left(u^{2} - 4u + 1\\right)$.`,
    inflWrongs: [
      { value: us.map((x) => ({ x, y })), rule: 'unt-disk-curv-subst' },
      { value: [{ x: xs[1], y }], rule: 'unt-disk-curv-pm' },
    ],
  }
}

// ---------------------------------------------------------------- mit ln

// Ableitung von A·ln x (A ganz): „\frac{2}{x}“, „-\frac{1}{x}“; in Produkten mit Klammer
const lnD = (A: number) => (A < 0 ? `-\\frac{${-A}}{x}` : `\\frac{${A}}{x}`)
const lnDPar = (A: number) => (A < 0 ? `\\left(${lnD(A)}\\right)` : lnD(A))

// Quotientenregel für f' = (A·ln x + B)/v mit den häufigsten falschen Ansätzen
function lnQuotAnsatz(A: number, B: number, v: string, dv: string, vSq: string, extra: (first: string, N: string) => readonly Opt<string>[]) {
  const N = lnLin(rat(A), rat(B))
  const first = `${lnDPar(A)} \\cdot ${v}`
  const second = `${par(N)} \\cdot ${dv}`
  return {
    correct: `\\frac{${first} - ${second}}{${vSq}}`,
    wrongs: [
      { value: `\\frac{${second} - ${first}}{${vSq}}`, rule: 'unt-tan-d-quot-sign' },
      { value: `\\frac{${first} - ${second}}{${v}}`, rule: 'unt-tan-d-quot-square' },
      ...extra(first, N),
    ],
    how: quotHow(N, lnD(A), v, dv),
  }
}

// Wendestelle e^{m} (m ganz oder halb) mit Höhe y: falsche Wendepunkte mit x = m und mit verdrehter Hochzahl der Höhe
const lnInflWrongs = (m: number, y: EVal): Opt<readonly DInfl[]>[] => [
  { value: [pt(xr(half(m)), y)], rule: 'unt-disk-ln-solve' },
  { value: [pt(xe(m), qeFlip(y))], rule: 'unt-disk-height-exp' },
]
const lnSolveHow = (num: string, m: number, den: string) =>
  `${den ? `${den} ` : ''}Also $${num} = 0 \\;\\Leftrightarrow\\; \\ln x = ${ratLatex(half(m))} \\;\\Leftrightarrow\\; x = ${xLatex(xe(m))}$.`

// (a·ln x + a·j)/x: f' = (a(1 − j) − a·ln x)/x², f'' = a(2 ln x + 2j − 3)/x³, Wendestelle e^{3/2 − j}, Höhe 3a/2 · e^{j − 3/2}
export function lnQuotCurv(a: number, j: number): CurvDraft {
  const an = lnQuotAnsatz(-a, a * (1 - j), 'x^{2}', '2x', 'x^{4}', () => [{ value: `\\frac{${lnD(-a)}}{2x}`, rule: 'unt-tan-d-quot-separate' }])
  const [A2, B2] = [2 * a, a * (2 * j - 3)]
  const ddLatex = lnFrac(rat(A2), rat(B2), 'x^{3}')
  const m = 1.5 - j
  const y = evOf(rat(3 * a, 2), j - 1.5)
  return {
    ddLatex,
    ddValue: (x) => (x > 0 ? (a * (2 * Math.log(x) + 2 * j - 3)) / (x * x * x) : Number.NaN),
    ansatz: an.correct,
    ansatzWrongs: an.wrongs,
    ddHow: `${an.how} Im Zähler $x$ ausklammern und kürzen: $f''(x) = ${ddLatex}$.`,
    ddHint: `${QUOT_HINT} $(\\ln x)' = \\frac{1}{x}$, $\\left(x^{2}\\right)' = 2x$.`,
    zeros: [pt(xe(m), y)],
    solveHow: lnSolveHow(lnLin(rat(A2), rat(B2)), m, 'Der Nenner $x^{3}$ ist in $D_f$ positiv.'),
    solveWrongs: lnSolveWrongs([m], true).map(asVals),
    signHow: `$x^{3} > 0$ in $D_f$, das Vorzeichen von $f''$ ist also das des Zählers $${lnLin(rat(A2), rat(B2))}$.`,
    inflWrongs: lnInflWrongs(m, y),
  }
}

// a·x·(ln x − c): f' = a·ln x + a(1 − c), f'' = a/x: nie 0, keine Wendepunkte
export function lxLogCurv(a: number, c: number): CurvDraft {
  const B = a * (1 - c)
  const ddLatex = `${a < 0 ? '-' : ''}\\frac{${Math.abs(a)}}{x}`
  const ansatz = `${par(`${a}`)} \\cdot \\frac{1}{x}`
  return {
    ddLatex,
    ddValue: (x) => (x > 0 ? a / x : Number.NaN),
    ansatz,
    // Hier gibt es höchstens einen typischen Fehler (die Zahl stehen gelassen): Ab Stufe 2 fragt die Aufgabe darum mit dieser Form
    // nicht nach der Krümmung (zu wenige Antworten), in Stufe 1 steht f'' zur Kontrolle da
    ansatzWrongs: B === 0 ? [] : [{ value: `${ansatz} ${B < 0 ? '-' : '+'} ${Math.abs(B)}`, rule: 'unt-tan-d-const' }],
    ddHow: `$(\\ln x)' = \\frac{1}{x}$, die Zahl ohne $x$ fällt weg: $f''(x) = ${ddLatex}$.`,
    ddHint: '$(\\ln x)\' = \\frac{1}{x}$, eine Zahl ohne $x$ hat die Ableitung $0$.',
    zeros: [],
    solveHow: `Ein Bruch ist nur $0$, wenn sein Zähler $0$ ist. Der Zähler ist $${a}$: $f''(x) = ${ddLatex}$ wird nie $0$, keine Stelle.`,
    solveWrongs: [{ value: [xv(xr(0))], rule: 'unt-disk-curv-den' }],
    signHow: `$x > 0$ in $D_f$, also hat $f''(x) = ${ddLatex}$ überall das Vorzeichen von $${a}$.`,
    inflWrongs: [],
  }
}

// a·x²·(ln x − c): f' = a·x(2 ln x − 2c + 1), f'' = a(2 ln x − 2c + 3), Wendestelle e^{c − 3/2}, Höhe −3a/2 · e^{2c − 3}
export function lx2LogCurv(a: number, c: number, dLatex: string): CurvDraft {
  const A2 = 2 * a
  const B2 = a * (3 - 2 * c)
  const ddLatex = lnLin(rat(A2), rat(B2))
  // f' wie angezeigt: 2a·x·ln x (c = 1/2) bzw. a·x·(2 ln x + 1 − 2c)
  const simple = c === 0.5
  const u = simple ? `${coefLatex(rat(2 * a))}x` : `${coefLatex(rat(a))}x`
  const du = simple ? `${2 * a}` : `${a}`
  const v = simple ? '\\ln x' : lnLin(rat(2), rat(1 - 2 * c))
  const dv = simple ? '\\frac{1}{x}' : '\\frac{2}{x}'
  const m = c - 1.5
  const y = evOf(rat(-3 * a, 2), 2 * c - 3)
  return {
    ddLatex,
    ddValue: (x) => (x > 0 ? a * (2 * Math.log(x) - 2 * c + 3) : Number.NaN),
    ansatz: `${par(du)} \\cdot ${par(v)} + ${par(u)} \\cdot ${dv}`,
    ansatzWrongs: [
      { value: `${par(du)} \\cdot ${par(v)}`, rule: 'unt-tan-d-product-half' },
      { value: `${par(u)} \\cdot ${dv}`, rule: 'unt-tan-d-product-half' },
      { value: `${par(du)} \\cdot ${dv}`, rule: 'unt-tan-d-product-times' },
    ],
    ddHow: `Ableiten von $f'(x) = ${dLatex}$: ${productHow(u, du, v, dv)} Mit $x \\cdot ${dv} = ${simple ? '1' : '2'}$ zusammengefasst: $f''(x) = ${ddLatex}$.`,
    ddHint: `${PRODUCT_HINT} $(\\ln x)' = \\frac{1}{x}$.`,
    zeros: [pt(xe(m), y)],
    solveHow: lnSolveHow(ddLatex, m, ''),
    solveWrongs: lnSolveWrongs([m], false).map(asVals),
    signHow: `$f''(x) = ${ddLatex}$ wechselt das Vorzeichen, wo $\\ln x = ${ratLatex(half(m))}$ ist; $\\ln x$ wächst.`,
    inflWrongs: lnInflWrongs(m, y),
  }
}

// (a·ln x + a·j)/√x: f' = (a(2 − j) − a·ln x)/(2x√x), f'' = a(3 ln x + 3j − 8)/(4x²√x), Wendestelle e^{(8 − 3j)/3} (Drittel in der
// Hochzahl), Höhe 8a/3 · e^{(3j − 8)/6}
export function lnSqrtCurv(a: number, j: number): CurvDraft {
  const an = lnQuotAnsatz(-a, a * (2 - j), '2x\\sqrt{x}', '3\\sqrt{x}', '4x^{3}', (first, N) => [{ value: `\\frac{${first} - ${par(N)} \\cdot 2\\sqrt{x}}{4x^{3}}`, rule: 'unt-tan-d-product-half' }])
  const [A2, B2] = [3 * a, a * (3 * j - 8)]
  const ddLatex = lnFrac(rat(A2), rat(B2), '4x^{2}\\sqrt{x}')
  const q = rat(8 - 3 * j, 3)
  const eq = (n: Rational) => `e^{${ratLatex(n)}}`
  const x: XVal = { latex: eq(q), num: Math.exp(ratToNumber(q)) }
  const hq = rat(3 * j - 8, 6)
  const hc = rat(8 * a, 3)
  const height = (n: Rational): XVal => ({ latex: `${coefLatex(hc)}${eq(n)}`, num: ratToNumber(hc) * Math.exp(ratToNumber(n)) })
  return {
    ddLatex,
    ddValue: (t) => (t > 0 ? (a * (3 * Math.log(t) + 3 * j - 8)) / (4 * t * t * Math.sqrt(t)) : Number.NaN),
    ansatz: an.correct,
    ansatzWrongs: an.wrongs,
    ddHow: `${an.how} Dabei ist $\\left(2x\\sqrt{x}\\right)' = \\left(2x^{\\frac{3}{2}}\\right)' = 3\\sqrt{x}$ und $v^{2} = 4x^{3}$. Im Zähler $\\sqrt{x}$ ausklammern und kürzen: $f''(x) = ${ddLatex}$.`,
    ddHint: `${QUOT_HINT} $2x\\sqrt{x} = 2x^{\\frac{3}{2}}$, abgeleitet $3\\sqrt{x}$.`,
    zeros: [{ x, y: height(hq) }],
    solveHow: `Der Nenner ist in $D_f$ positiv. Also $${lnLin(rat(A2), rat(B2))} = 0 \\;\\Leftrightarrow\\; \\ln x = ${ratLatex(q)} \\;\\Leftrightarrow\\; x = ${eq(q)}$.`,
    solveWrongs: [
      { value: [{ latex: ratLatex(q), num: ratToNumber(q) }], rule: 'unt-disk-ln-solve' },
      { value: [xv(xr(0))], rule: 'unt-disk-curv-den' },
      { value: [{ latex: eq(ratNeg(q)), num: Math.exp(-ratToNumber(q)) }], rule: 'unt-disk-ln-sign' },
    ],
    signHow: `$4x^{2}\\sqrt{x} > 0$, das Vorzeichen von $f''$ ist also das des Zählers $${lnLin(rat(A2), rat(B2))}$.`,
    inflWrongs: [
      { value: [{ x: { latex: ratLatex(q), num: ratToNumber(q) }, y: height(hq) }], rule: 'unt-disk-ln-solve' },
      { value: [{ x, y: height(ratNeg(hq)) }], rule: 'unt-disk-height-exp' },
    ],
  }
}

// a·√x·(ln x − c): f' = (a·ln x + a(2 − c))/(2√x), f'' = a(c − ln x)/(4x√x), Wendestelle e^{c} (zugleich die Nullstelle), Höhe 0
export function sqrtLogCurv(a: number, c: number): CurvDraft {
  const an = lnQuotAnsatz(a, a * (2 - c), '2\\sqrt{x}', '\\frac{1}{\\sqrt{x}}', '4x', (first, N) => [{ value: `\\frac{${first} - ${par(N)} \\cdot \\frac{2}{\\sqrt{x}}}{4x}`, rule: 'unt-disk-d-sqrt' }])
  const ddLatex = lnFrac(rat(-a), rat(a * c), '4x\\sqrt{x}')
  return {
    ddLatex,
    ddValue: (x) => (x > 0 ? (a * (c - Math.log(x))) / (4 * x * Math.sqrt(x)) : Number.NaN),
    ansatz: an.correct,
    ansatzWrongs: an.wrongs,
    ddHow: `${an.how} Dabei ist $\\left(2\\sqrt{x}\\right)' = \\frac{1}{\\sqrt{x}}$ und $v^{2} = 4x$. Mit $${lnD(a)} \\cdot 2\\sqrt{x} = \\frac{${2 * a}}{\\sqrt{x}}$ alles über $\\sqrt{x}$ und zusammenfassen: $f''(x) = ${ddLatex}$.`,
    ddHint: `${QUOT_HINT} $\\left(2\\sqrt{x}\\right)' = 2 \\cdot \\frac{1}{2\\sqrt{x}} = \\frac{1}{\\sqrt{x}}$.`,
    zeros: [pt(xe(c), [])],
    solveHow: lnSolveHow(lnLin(rat(-a), rat(a * c)), c, 'Der Nenner $4x\\sqrt{x}$ ist in $D_f$ positiv.'),
    solveWrongs: lnSolveWrongs([c], true).map(asVals),
    signHow: `$4x\\sqrt{x} > 0$, das Vorzeichen von $f''$ ist also das des Zählers $${lnLin(rat(-a), rat(a * c))}$.`,
    inflWrongs: [
      { value: [pt(xr(half(c)), [])], rule: 'unt-disk-ln-solve' },
      ...(c !== 0 ? [{ value: [pt(xe(-c), [])], rule: 'unt-disk-ln-sign' }] : []),
    ],
  }
}

// A·(ln x)² + B·ln x + C = a(ln x − r₁)(ln x − r₂): f' = (2A ln x + B)/x, f'' = (2A − B − 2A ln x)/x², Wendestelle e^{1 + (r₁ + r₂)/2},
// Höhe a(1 − d²/4) mit d = r₂ − r₁
export function lnPolyCurv(a: number, A: number, B: number, r1: number, r2: number): CurvDraft {
  const an = lnQuotAnsatz(2 * A, B, 'x', '1', 'x^{2}', () => [{ value: lnD(2 * A), rule: 'unt-tan-d-quot-separate' }])
  const [A2, B2] = [-2 * A, 2 * A - B]
  const ddLatex = lnFrac(rat(A2), rat(B2), 'x^{2}')
  const m = 1 + (r1 + r2) / 2
  const d = r2 - r1
  const y = evOf(rat(a * (4 - d * d), 4))
  return {
    ddLatex,
    ddValue: (x) => (x > 0 ? (2 * A - B - 2 * A * Math.log(x)) / (x * x) : Number.NaN),
    ansatz: an.correct,
    ansatzWrongs: an.wrongs,
    ddHow: `${an.how} Mit $${lnD(2 * A)} \\cdot x = ${2 * A}$: $f''(x) = ${ddLatex}$.`,
    ddHint: `${QUOT_HINT} $(\\ln x)' = \\frac{1}{x}$, $(x)' = 1$.`,
    zeros: [pt(xe(m), y)],
    solveHow: lnSolveHow(lnLin(rat(A2), rat(B2)), m, 'Der Nenner $x^{2}$ ist in $D_f$ positiv.'),
    solveWrongs: lnSolveWrongs([m], true).map(asVals),
    signHow: `$x^{2} > 0$, das Vorzeichen von $f''$ ist also das des Zählers $${lnLin(rat(A2), rat(B2))}$.`,
    inflWrongs: lnInflWrongs(m, y),
  }
}

// a·x/ln x: f' = a(ln x − 1)/(ln x)², f'' = a(2 − ln x)/(x(ln x)³), Wendestelle e² mit Höhe a·e²/2. Bei x = 1 wechselt f'' auch das
// Vorzeichen (über (ln x)³), dort ist aber kein Punkt von f
export function lnInvCurv(a: number): CurvDraft {
  const an = lnQuotAnsatz(a, -a, '(\\ln x)^{2}', '2\\ln x \\cdot \\frac{1}{x}', '(\\ln x)^{4}', (first, N) => [{ value: `\\frac{${first} - ${par(N)} \\cdot 2\\ln x}{(\\ln x)^{4}}`, rule: 'unt-disk-d-inner' }])
  const ddLatex = lnFrac(rat(-a), rat(2 * a), 'x(\\ln x)^{3}')
  const y = evOf(rat(a, 2), 2)
  return {
    ddLatex,
    ddValue: (x) => {
      const l = Math.log(x)
      return x > 0 ? (a * (2 - l)) / (x * l * l * l) : Number.NaN
    },
    ansatz: an.correct,
    ansatzWrongs: an.wrongs,
    ddHow: `${an.how} Im Zähler $\\frac{1}{x}\\ln x$ ausklammern und einmal $\\ln x$ kürzen: $f''(x) = ${ddLatex}$.`,
    ddHint: `${QUOT_HINT} $\\left((\\ln x)^{2}\\right)' = 2\\ln x \\cdot \\frac{1}{x}$ (Kettenregel).`,
    zeros: [pt(xe(2), y)],
    solveHow: `Der Nenner ist in $D_f$ nie $0$. Also $${lnLin(rat(-a), rat(2 * a))} = 0 \\;\\Leftrightarrow\\; \\ln x = 2 \\;\\Leftrightarrow\\; x = e^{2}$.`,
    solveWrongs: [
      { value: [xv(xr(2))], rule: 'unt-disk-ln-solve' },
      { value: [xv(xr(1)), xv(xe(2))], rule: 'unt-disk-curv-den' },
    ],
    signHow: `$x > 0$, aber $(\\ln x)^{3}$ ist links von $1$ negativ und rechts davon positiv: Das Vorzeichen von $f''$ kommt aus dem Zähler $${lnLin(rat(-a), rat(2 * a))}$ und aus $(\\ln x)^{3}$.`,
    inflWrongs: lnInflWrongs(2, y),
  }
}
