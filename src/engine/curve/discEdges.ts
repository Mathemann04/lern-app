import { type Poly, lead, polyDeg } from '../analysis/signChart.ts'
import { type Rational, isZero, ratNeg, ratSign } from '../rational.ts'
import { ratPolyLatex } from './asymptote.ts'
import { ratLatex } from './rationalFn.ts'
import { differentiate, expLatex } from './tangentFns.ts'

// Randverhalten mit Begründung für die Kurvendiskussion mit e und ln (M13 Schritt 8a-2, docs/PLAN-M13.md „Randverhalten: so
// gebaut“). Je Form der Funktion (discFns.ts) die Grenzwerte an den Rändern von D_f (x → −∞ und x → ∞ bzw. x → 0⁺ und x → ∞,
// bei x/ln x dazu beide Seiten der Lücke 1), der Rechenweg in Worten und falsche Grenzwerte aus typischen Fehlern an genau diesem
// Rand. Steht an einem Rand eine unbestimmte Form (0 · ∞, ∞/∞), gibt es dazu die Begründung (wer schneller wächst) mit falschen
// Begründungen und dem Rechenweg mit L'Hospital. Die Formeln kommen als LaTeX aus discFns.ts; die Tests rechnen alles mit
// Kommazahlen an der angezeigten Funktion nach.

// Grenzwert: endliche ganze Zahl oder ±Infinity
export type LimV = number
export type EdgeAt = 'minus' | 'zero' | 'plus'
// falscher Wert aus einem typischen Fehler (curveErrorRules.ts)
export type EdgeOpt<T> = { readonly value: T; readonly rule: string }

export type DEdge = {
  readonly at: EdgeAt
  readonly value: LimV
  // Rechenweg in Worten (ein Satz bzw. zwei)
  readonly how: string
  readonly faults: readonly EdgeOpt<LimV>[]
}
// Begründung an einem Rand mit unbestimmter Form
export type DReason = {
  readonly at: EdgeAt
  readonly value: LimV
  readonly correct: string
  readonly wrongs: readonly EdgeOpt<string>[]
  // Rechenweg mit L'Hospital (bzw. Kürzen)
  readonly how: string
  // kurz für die Zusammenfassung (LaTeX)
  readonly summary: string
  // eigener Tipp, wo der allgemeine (e-Funktion vor Potenz vor ln x) nicht reicht
  readonly hint?: string
}
// beide Seiten der Lücke bei x = 1 (nur x/ln x)
export type DGap = { readonly left: LimV; readonly right: LimV; readonly how: string; readonly faults: readonly EdgeOpt<readonly [LimV, LimV]>[] }
// slow: die Kurve nähert sich am rechten Rand so langsam, dass erst „Herauszoomen“ es zeigt (ln x gegen eine Potenz)
export type DEdges = { readonly left: DEdge; readonly right: DEdge; readonly gap?: DGap; readonly reason?: DReason; readonly slow?: boolean }

export const inf = (sign: number): LimV => (sign > 0 ? Infinity : -Infinity)
export const limValueLatex = (v: LimV): string => (v === Infinity ? '\\infty' : v === -Infinity ? '-\\infty' : `${v}`)
export const AT_LATEX: Readonly<Record<EdgeAt, string>> = { minus: '-\\infty', zero: '0^{+}', plus: '\\infty' }
export const limLatex = (at: EdgeAt, v: LimV): string => `\\lim_{x \\to ${AT_LATEX[at]}} f(x) = ${limValueLatex(v)}`
const xTo = (at: EdgeAt) => `$x \\to ${AT_LATEX[at]}$`
const paren = (s: string) => (s.startsWith('-') || / [+-] /.test(s) ? `\\left(${s}\\right)` : s)
// Bruch mit Vorzeichen davor: „-\frac{2}{e^{x}}“
const sfrac = (sign: number, top: string, bottom: string) => `${sign < 0 ? '-' : ''}\\frac{${top}}{${bottom}}`
// Zahl als Faktor: 1 → „“, −1 → „-“
const coef = (c: number) => (c === 1 ? '' : c === -1 ? '-' : `${c}`)
const typeLatex = (top: number, form: 'times' | 'quot') => (form === 'times' ? `0 \\cdot ${top > 0 ? '\\infty' : '(-\\infty)'}` : `\\frac{${top > 0 ? '' : '-'}\\infty}{\\infty}`)
const ASYMPTOTE_X = 'Die $x$-Achse ($y = 0$) ist dort waagrechte Asymptote.'

// ---------------------------------------------------------------- Polynom mal e^{kx}

// P(x) · e^{kx} (P linear oder quadratisch); PL ist P, wie es in f steht. An einem Rand geht e^{kx} → ∞ (dann direkt ±∞), am
// anderen e^{kx} → 0: Typ 0 · ∞, die e-Funktion setzt sich durch.
export function polyExpEdges(P: Poly, k: number, PL: string): DEdges {
  const E = expLatex(k)
  const n = polyDeg(P)
  const sLead = ratSign(lead(P))
  let reason: DReason | undefined
  const edge = (d: -1 | 1): DEdge => {
    const at: EdgeAt = d < 0 ? 'minus' : 'plus'
    const ps = sLead * (n % 2 === 0 ? 1 : d)
    if (Math.sign(k) * d > 0) {
      const v = inf(ps)
      const faults: EdgeOpt<LimV>[] = [{ value: 0, rule: 'unt-disk-lim-exp-dir' }]
      // Vorzeichen: x negativ oder Minus vor der höchsten Potenz übersehen
      if (d < 0 || sLead < 0) faults.push({ value: inf(-ps), rule: 'unt-disk-lim-sign' })
      return { at, value: v, how: `Für ${xTo(at)} gehen $${PL} \\to ${limValueLatex(v)}$ und $${E} \\to \\infty$, also $f(x) \\to ${limValueLatex(v)}$.`, faults }
    }
    const T = typeLatex(ps, 'times')
    const m = -k
    // L'Hospital mit f = P / e^{mx}: so oft, wie P Grad hat
    const Em = expLatex(m)
    const dP = differentiate(P)
    const hospital =
      n === 1
        ? `\\lim_{x \\to ${AT_LATEX[at]}} \\frac{${PL}}{${Em}} = \\lim_{x \\to ${AT_LATEX[at]}} ${sfrac(sLead * Math.sign(m), `${Math.abs(Number(lead(P).n))}`, `${coef(Math.abs(m))}${Em}`)} = 0`
        : `\\lim_{x \\to ${AT_LATEX[at]}} \\frac{${PL}}{${Em}} = \\lim_{x \\to ${AT_LATEX[at]}} ${sfrac(Math.sign(m), ratPolyLatex(dP),`${coef(Math.abs(m))}${Em}`)} = \\lim_{x \\to ${AT_LATEX[at]}} ${sfrac(sLead, `${Math.abs(2 * Number(lead(P).n))}`, `${coef(m * m)}${Em}`)} = 0`
    const wrongs: EdgeOpt<string>[] = [
      { value: `$${E} \\to 0$, und $0$ mal etwas ist $0$.`, rule: 'unt-disk-lim-zero-times' },
      { value: `Typ $${T}$. Eine Potenz von $x$ ist stärker als die e-Funktion, also setzt sich $${PL} \\to ${limValueLatex(inf(ps))}$ durch.`, rule: 'unt-disk-lim-growth' },
    ]
    if (n === 1) {
      const dE = `${coef(k)}${E}`
      wrongs.push({ value: `L'Hospital: $\\lim_{x \\to ${AT_LATEX[at]}} ${paren(PL)} \\cdot ${E} = \\lim_{x \\to ${AT_LATEX[at]}} ${Number(lead(P).n)} \\cdot ${paren(dE)} = 0$.`, rule: 'unt-disk-lim-hospital-product' })
    }
    reason = {
      at,
      value: 0,
      correct: `Typ $${T}$. Die e-Funktion ist stärker als jede Potenz von $x$, also setzt sich $${E} \\to 0$ durch.`,
      wrongs,
      how: `$${T}$ ist unbestimmt: Ein Teil geht gegen $0$, der andere über alle Grenzen. Als Bruch geschrieben ist $f(x) = \\frac{${PL}}{${Em}}$, Typ $${typeLatex(ps, 'quot')}$. ${n === 1 ? 'Einmal' : 'Zweimal'} L'Hospital: $${hospital}$. Oben bleibt eine Zahl, unten wächst die e-Funktion weiter: Sie ist stärker als jede Potenz.`,
      summary: `${T}\\colon\\ \\text{e-Funktion vor Potenz}`,
    }
    return {
      at,
      value: 0,
      how: `Für ${xTo(at)} geht $${PL} \\to ${limValueLatex(inf(ps))}$, aber $${E} \\to 0$: Typ $${T}$. Die e-Funktion setzt sich gegen jede Potenz durch, also $f(x) \\to 0$. ${ASYMPTOTE_X}`,
      faults: [
        { value: inf(ps), rule: 'unt-disk-lim-growth' },
        { value: inf(ps), rule: 'unt-disk-lim-exp-dir' },
        { value: inf(-ps), rule: 'unt-disk-lim-exp-negative' },
      ],
    }
  }
  const left = edge(-1)
  const right = edge(1)
  return { left, right, reason }
}

// ---------------------------------------------------------------- c · e^{quadratisch}

// c · e^{p(x)} mit p = s·x² + …: An beiden Rändern geht die Hochzahl gegen s · ∞, kein unbestimmter Ausdruck
export function gaussEdges(c: number, s: number, pL: string): DEdges {
  const v = s < 0 ? 0 : inf(c)
  const edge = (d: -1 | 1): DEdge => {
    const at: EdgeAt = d < 0 ? 'minus' : 'plus'
    const faults: EdgeOpt<LimV>[] = []
    if (s < 0) {
      faults.push({ value: inf(-c), rule: 'unt-disk-lim-exp-negative' }, { value: inf(c), rule: 'unt-disk-lim-exp-dir' })
      if (d < 0) faults.push({ value: inf(c), rule: 'unt-disk-lim-sign' })
    } else {
      faults.push({ value: 0, rule: 'unt-disk-lim-exp-dir' })
      // Minus vor c übersehen, sonst bei x → −∞ das Quadrat negativ genommen
      if (c < 0) faults.push({ value: inf(-c), rule: 'unt-disk-lim-sign' })
      else if (d < 0) faults.push({ value: 0, rule: 'unt-disk-lim-sign' })
    }
    const how = `Für ${xTo(at)} geht die Hochzahl $${pL} \\to ${s < 0 ? '-\\infty' : '\\infty'}$ (das Glied mit $x^{2}$ bestimmt sie), also $e^{${pL}} \\to ${s < 0 ? '0' : '\\infty'}$ und $f(x) \\to ${limValueLatex(v)}$.`
    return { at, value: v, how, faults }
  }
  const right = edge(1)
  return { left: edge(-1), right: s < 0 ? { ...right, how: `${right.how} ${ASYMPTOTE_X.replace('dort', 'an beiden Rändern')}` } : right }
}

// ---------------------------------------------------------------- c · e^{kx} / (e^{kx} + 1)²

export function logisticEdges(c: number, k: number): DEdges {
  const E = expLatex(k)
  const E2 = expLatex(2 * k)
  const Em = expLatex(-k)
  const T = typeLatex(c, 'quot')
  const cAbs = Math.abs(c)
  const rewritten = `${c < 0 ? '-' : ''}\\frac{${cAbs === 1 ? '' : cAbs}${Em}}{\\left(1 + ${Em}\\right)^{2}}`
  const left: DEdge = {
    at: 'minus',
    value: 0,
    how: `Für $x \\to -\\infty$ geht $${E} \\to 0$: Der Zähler geht gegen $0$, der Nenner gegen $1$, also $f(x) \\to 0$.`,
    faults: [],
  }
  const right: DEdge = {
    at: 'plus',
    value: 0,
    how: `Für $x \\to \\infty$ gehen Zähler und Nenner über alle Grenzen: Typ $${T}$. Der Nenner wächst wie $${E2}$, schneller als der Zähler, also $f(x) \\to 0$. Die $x$-Achse ($y = 0$) ist an beiden Rändern waagrechte Asymptote.`,
    faults: [
      { value: inf(c), rule: 'unt-disk-lim-one-part' },
      { value: c, rule: 'unt-disk-lim-quot-one' },
    ],
  }
  const reason: DReason = {
    at: 'plus',
    value: 0,
    correct: `Typ $${T}$. Der Nenner wächst wie $${E2}$, also schneller als der Zähler mit $${E}$: Der Nenner setzt sich durch.`,
    wrongs: [
      { value: 'Der Nenner wächst über alle Grenzen, also geht der Bruch gegen $0$.', rule: 'unt-disk-lim-one-part' },
      { value: `Typ $${T}$: Zähler und Nenner wachsen beide über alle Grenzen, das gibt $1$.`, rule: 'unt-disk-lim-quot-one' },
      { value: `Typ $${T}$. Der Zähler wächst schneller als der Nenner, also setzt sich der Zähler durch.`, rule: 'unt-disk-lim-growth' },
    ],
    how: `$${T}$ ist unbestimmt. Teile Zähler und Nenner durch $${E2}$: $f(x) = ${rewritten}$. Für $x \\to \\infty$ geht $${Em} \\to 0$: Der Zähler geht gegen $0$, der Nenner gegen $1$, also $f(x) \\to 0$.`,
    summary: `${T}\\colon\\ \\text{Nenner vor Zähler}`,
    hint: `$\\frac{\\infty}{\\infty}$ ist unbestimmt: Es kommt darauf an, wer schneller wächst. Von zwei e-Funktionen wächst die mit der größeren Zahl vor $x$ in der Hochzahl schneller, z. B. $e^{2x} = e^{x} \\cdot e^{x}$ schneller als $e^{x}$. Der Nenner $\\left(${E} + 1\\right)^{2}$ wächst wie $${E2}$.`,
  }
  return { left, right, reason }
}

// ---------------------------------------------------------------- (a ln x + b) / x und / √x

// N ist der Zähler a·ln x + b (wie in f), den der Nenner x bzw. \sqrt{x}
export function lnOverPowerEdges(a: number, N: string, den: 'x' | '\\sqrt{x}'): DEdges {
  const v0 = inf(-a)
  const left: DEdge = {
    at: 'zero',
    value: v0,
    how: `Für $x \\to 0^{+}$ geht $\\ln x \\to -\\infty$, also der Zähler $${N} \\to ${limValueLatex(v0)}$, und der Nenner $${den} \\to 0$ (positiv): $f(x) \\to ${limValueLatex(v0)}$. Die $y$-Achse ($x = 0$) ist senkrechte Asymptote.`,
    faults: [
      { value: inf(a), rule: 'unt-disk-lim-ln-zero' },
      { value: 0, rule: 'unt-disk-lim-c-over-zero' },
    ],
  }
  const T = typeLatex(a, 'quot')
  const right: DEdge = {
    at: 'plus',
    value: 0,
    how: `Für $x \\to \\infty$ gehen Zähler und Nenner über alle Grenzen: Typ $${T}$. Jede Potenz von $x$ wächst schneller als $\\ln x$, also $f(x) \\to 0$. ${ASYMPTOTE_X}`,
    faults: [{ value: inf(a), rule: 'unt-disk-lim-growth' }],
  }
  const dTop = sfrac(a, `${Math.abs(a)}`, 'x')
  const hospital =
    den === 'x'
      ? `\\lim_{x \\to \\infty} \\frac{${N}}{x} = \\lim_{x \\to \\infty} \\frac{${dTop}}{1} = 0`
      : `\\lim_{x \\to \\infty} \\frac{${N}}{\\sqrt{x}} = \\lim_{x \\to \\infty} \\frac{${dTop}}{\\frac{1}{2\\sqrt{x}}} = \\lim_{x \\to \\infty} ${sfrac(a, `${2 * Math.abs(a)}`, '\\sqrt{x}')} = 0`
  const reason: DReason = {
    at: 'plus',
    value: 0,
    correct: `Typ $${T}$. Jede Potenz von $x$ wächst schneller als $\\ln x$, also setzt sich der Nenner $${den}$ durch.`,
    wrongs: [
      { value: `Der Nenner $${den}$ wächst über alle Grenzen, also geht der Bruch gegen $0$.`, rule: 'unt-disk-lim-one-part' },
      { value: '$\\ln x$ bleibt für große $x$ beschränkt, also geht der Bruch gegen $0$.', rule: 'unt-disk-lim-ln-bounded' },
      { value: `Typ $${T}$. $\\ln x$ wächst schneller als $${den}$, also setzt sich der Zähler durch.`, rule: 'unt-disk-lim-growth' },
    ],
    how: `$${T}$ ist unbestimmt: Zähler und Nenner wachsen beide. L'Hospital: $${hospital}$. $\\ln x$ wächst zwar über alle Grenzen, aber langsamer als jede Potenz von $x$.`,
    summary: `${T}\\colon\\ \\text{Potenz vor } \\ln x`,
  }
  return { left, right, reason, slow: true }
}

// ---------------------------------------------------------------- a · Potenz · (ln x − c)

// a · U · (ln x − c) mit U = x, x² oder √x; uL ist a·U, L die Klammer ln x − c (bzw. ln x); expanded: f steht ausmultipliziert da
export function powerLnEdges(a: number, U: 'x' | 'x^{2}' | '\\sqrt{x}', uL: string, L: string, c: Rational, expanded = false): DEdges {
  const T = typeLatex(-1, 'times')
  const factored = expanded ? `Ausgeklammert ist $f(x) = ${uL}\\left(${L}\\right)$. ` : ''
  const left: DEdge = {
    at: 'zero',
    value: 0,
    how: `${factored}Für $x \\to 0^{+}$ geht $${uL} \\to 0$ und $${L} \\to -\\infty$: Typ $${T}$. Jede Potenz von $x$ setzt sich gegen $\\ln x$ durch, also $f(x) \\to 0$. Der Punkt $(0 \\mid 0)$ gehört nicht zum Graphen, die Kurve läuft nur auf ihn zu.`,
    faults: [
      { value: inf(-a), rule: 'unt-disk-lim-growth' },
      { value: inf(a), rule: 'unt-disk-lim-edge-pole' },
    ],
  }
  const v1 = inf(a)
  const right: DEdge = {
    at: 'plus',
    value: v1,
    how: `Für $x \\to \\infty$ gehen $${U} \\to \\infty$ und $${L} \\to \\infty$${a === 1 ? '' : `, mit der Zahl $${a}$ davor`}, also $f(x) \\to ${limValueLatex(v1)}$.`,
    faults: a < 0 ? [{ value: inf(-a), rule: 'unt-disk-lim-sign' }] : [],
  }
  const lim = `\\lim_{x \\to 0^{+}}`
  const steps: Record<typeof U, string> = {
    x: `\\frac{${L}}{\\frac{1}{x}} = ${lim} \\frac{\\frac{1}{x}}{-\\frac{1}{x^{2}}} = ${lim} (-x) = 0`,
    'x^{2}': `\\frac{${L}}{\\frac{1}{x^{2}}} = ${lim} \\frac{\\frac{1}{x}}{-\\frac{2}{x^{3}}} = ${lim} \\left(-\\frac{x^{2}}{2}\\right) = 0`,
    '\\sqrt{x}': `\\frac{${L}}{\\frac{1}{\\sqrt{x}}} = ${lim} \\frac{\\frac{1}{x}}{-\\frac{1}{2x\\sqrt{x}}} = ${lim} \\left(-2\\sqrt{x}\\right) = 0`,
  }
  const product = isZero(c) ? `${U}\\ln x` : `${U}\\left(${L}\\right)`
  const atZero = isZero(c) ? '0 \\cdot 0' : `0 \\cdot ${paren(ratLatex(ratNeg(c)))}`
  const reason: DReason = {
    at: 'zero',
    value: 0,
    correct: `Typ $${T}$. Jede Potenz von $x$ ist stärker als $\\ln x$, also setzt sich $${U} \\to 0$ durch.`,
    wrongs: [
      { value: `$${U} \\to 0$, und $0$ mal etwas ist $0$.`, rule: 'unt-disk-lim-zero-times' },
      { value: `Für $x \\to 0^{+}$ geht auch $\\ln x \\to 0$, also $f(x) \\to ${atZero} = 0$.`, rule: 'unt-disk-lim-ln-zero' },
      { value: `Typ $${T}$. $\\ln x$ ist stärker als jede Potenz von $x$, also setzt sich $${L} \\to -\\infty$ durch.`, rule: 'unt-disk-lim-growth' },
    ],
    how: `${factored}$${T}$ ist unbestimmt. Schreibe das Produkt als Bruch und nimm L'Hospital: $${lim} ${product} = ${lim} ${steps[U]}$.${a === 1 ? '' : ` Die Zahl $${a}$ davor ändert daran nichts.`} $\\ln x$ geht zwar gegen $-\\infty$, aber langsamer, als $${U}$ gegen $0$ geht.`,
    summary: `${T}\\colon\\ \\text{Potenz vor } \\ln x`,
  }
  return { left, right, reason }
}

// ---------------------------------------------------------------- a · (ln x − r₁)(ln x − r₂)

// Polynom in u = ln x mit höchstem Glied a·u² und Zahl C ohne u
export function lnPolyEdges(a: number, C: number): DEdges {
  const v = inf(a)
  const head = `${coef(a)}u^{2}`
  const left: DEdge = {
    at: 'zero',
    value: v,
    how: `Mit $u = \\ln x$ ist $f$ ein Polynom in $u$ mit dem höchsten Glied $${head}$. Für $x \\to 0^{+}$ geht $u \\to -\\infty$, also $u^{2} \\to \\infty$ und $f(x) \\to ${limValueLatex(v)}$.`,
    faults: [
      { value: inf(-a), rule: 'unt-disk-lim-sign' },
      { value: C, rule: 'unt-disk-lim-ln-zero' },
    ],
  }
  const right: DEdge = {
    at: 'plus',
    value: v,
    how: `Für $x \\to \\infty$ geht $u = \\ln x \\to \\infty$ (langsam, aber über alle Grenzen), also $f(x) \\to ${limValueLatex(v)}$.`,
    faults: a < 0 ? [{ value: inf(-a), rule: 'unt-disk-lim-sign' }] : [],
  }
  return { left, right }
}

// ---------------------------------------------------------------- a · x / ln x

export function xOverLnEdges(a: number): DEdges {
  const uL = `${coef(a)}x`
  const left: DEdge = {
    at: 'zero',
    value: 0,
    how: `Für $x \\to 0^{+}$ geht der Zähler $${uL} \\to 0$ und der Nenner $\\ln x \\to -\\infty$: eine Zahl nahe $0$ geteilt durch eine betragsmäßig riesige, also $f(x) \\to 0$. Der Punkt $(0 \\mid 0)$ gehört nicht zum Graphen.`,
    faults: [{ value: inf(-a), rule: 'unt-disk-lim-recip-inf' }],
  }
  const v1 = inf(a)
  const T = typeLatex(a, 'quot')
  const right: DEdge = {
    at: 'plus',
    value: v1,
    how: `Für $x \\to \\infty$ gehen Zähler und Nenner über alle Grenzen: Typ $${T}$. Jede Potenz von $x$ wächst schneller als $\\ln x$, also $f(x) \\to ${limValueLatex(v1)}$.`,
    faults: [{ value: 0, rule: 'unt-disk-lim-growth' }, ...(a < 0 ? [{ value: inf(-a), rule: 'unt-disk-lim-sign' }] : [])],
  }
  const gap: DGap = {
    left: inf(-a),
    right: inf(a),
    how: `Für $x \\to 1$ geht der Zähler gegen $${a}$ und der Nenner $\\ln x \\to 0$. Links von $1$ ist $\\ln x < 0$, rechts von $1$ ist $\\ln x > 0$. Also $f(x) \\to ${limValueLatex(inf(-a))}$ für $x \\to 1^{-}$ und $f(x) \\to ${limValueLatex(inf(a))}$ für $x \\to 1^{+}$: Die Gerade $x = 1$ ist senkrechte Asymptote.`,
    faults: [
      { value: [inf(a), inf(-a)], rule: 'unt-disk-lim-gap-side' },
      { value: [inf(a), inf(a)], rule: 'unt-disk-lim-gap-side' },
      { value: [0, 0], rule: 'unt-disk-lim-c-over-zero' },
    ],
  }
  const reason: DReason = {
    at: 'plus',
    value: v1,
    correct: `Typ $${T}$. Jede Potenz von $x$ wächst schneller als $\\ln x$, also setzt sich der Zähler $${uL}$ durch.`,
    wrongs: [
      { value: `Der Zähler $${uL}$ geht gegen $${limValueLatex(v1)}$, also auch der Bruch.`, rule: 'unt-disk-lim-one-part' },
      { value: `$\\ln x$ bleibt für große $x$ beschränkt, also verhält sich $f$ wie $${uL}$.`, rule: 'unt-disk-lim-ln-bounded' },
      { value: `Typ $${T}$. $\\ln x$ wächst schneller als jede Potenz von $x$, also setzt sich der Nenner durch.`, rule: 'unt-disk-lim-growth' },
    ],
    how: `$${T}$ ist unbestimmt: Zähler und Nenner wachsen beide. L'Hospital: $\\lim_{x \\to \\infty} \\frac{${uL}}{\\ln x} = \\lim_{x \\to \\infty} \\frac{${a}}{\\frac{1}{x}} = \\lim_{x \\to \\infty} ${uL} = ${limValueLatex(v1)}$. $\\ln x$ wächst über alle Grenzen, aber langsamer als $x$.`,
    summary: `${T}\\colon\\ \\text{Potenz vor } \\ln x`,
  }
  return { left, right, gap, reason, slow: true }
}
