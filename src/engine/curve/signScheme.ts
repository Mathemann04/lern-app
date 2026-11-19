import { type Rational, rat, ratDiv, ratNeg, ratSign } from '../rational.ts'
import { type Analysis, type Lin, type RationalFn, type Side, analyze, ratLatex, sideDeg } from './rationalFn.ts'

// Vorzeichenschema einer gebrochen-rationalen Funktion (M13 Schritt 6a-2, Frage „Vorzeichen“), wie im Skript: Unter jeder Stelle
// steht, was dort vorliegt (N1, N2 Nullstelle mit Ordnung, P1 bis P4 Pol mit Ordnung, H hebbare Lücke), und ob f dort das
// Vorzeichen wechselt (VZW nur bei ungerader Ordnung). Man beginnt rechts mit dem Vorzeichen des Leitterms (höchste Potenz oben
// durch höchste Potenz unten) und geht nach links; zur Kontrolle passt das Vorzeichen ganz links zum Leitterm für x → −∞.
// An einer hebbaren Lücke zählt, was nach dem Kürzen im Zähler übrig bleibt (Wert 0 und ungerade Hochzahl: VZW).

export type SignMark = 'N' | 'P' | 'H'
// order: Ordnung der Nullstelle bzw. des Pols; bei einer hebbaren Lücke die Hochzahl, die nach dem Kürzen im Zähler bleibt (0, wenn
// sich der Faktor ganz wegkürzt)
export type SignPoint = { readonly at: number; readonly mark: SignMark; readonly order: number; readonly change: boolean }
// signs: Vorzeichen in den Stücken zwischen den Stellen, von links nach rechts (eins mehr als Stellen)
export type SignScheme = { readonly points: readonly SignPoint[]; readonly signs: readonly (1 | -1)[] }

const point = (at: number, mark: SignMark, order: number): SignPoint => ({ at, mark, order, change: order % 2 === 1 })

export function signPoints(f: RationalFn, an: Analysis = analyze(f)): SignPoint[] {
  return [
    ...an.gaps.map((g) => (g.kind === 'pol' ? point(g.at, 'P', g.order) : point(g.at, 'H', g.numMult - g.denMult))),
    ...an.zeros.map((z) => point(z.at, 'N', z.order)),
  ].sort((a, b) => a.at - b.at)
}

// Vorzeichen für große x: Leitterm oben durch Leitterm unten; die Linearfaktoren haben den Leitterm x, x² + q hat x²
export const rightSign = (f: RationalFn): 1 | -1 => (Math.sign(f.num.c) * Math.sign(f.den.c) > 0 ? 1 : -1)

// Von rechts nach links: an jeder Stelle mit Wechsel dreht sich das Vorzeichen um
export function schemeOf(points: readonly SignPoint[], right: 1 | -1): SignScheme {
  const sorted = [...points].sort((a, b) => a.at - b.at)
  const signs: (1 | -1)[] = [right]
  let s = right
  for (let k = sorted.length - 1; k >= 0; k--) {
    if (sorted[k].change) s = s === 1 ? -1 : 1
    signs.unshift(s)
  }
  return { points: sorted, signs }
}

export const signScheme = (f: RationalFn, an: Analysis = analyze(f)): SignScheme => schemeOf(signPoints(f, an), rightSign(f))

export const sameScheme = (a: SignScheme, b: SignScheme): boolean =>
  a.points.length === b.points.length &&
  a.points.every((p, k) => p.at === b.points[k].at && pointLabel(p) === pointLabel(b.points[k])) &&
  a.signs.every((s, k) => s === b.signs[k])

// ---------------------------------------------------------------- Schreibweise

export const pointLabel = (p: SignPoint): string => (p.mark === 'H' ? 'H' : `${p.mark}${p.order}`)
const SIGN = { 1: '\\oplus', [-1]: '\\ominus' } as const
export const signLatex = (s: 1 | -1): string => SIGN[s]

// „$x = -2$ (P1), $x = 1$ (H), $x = 3$ (N2)“
export function pointsText(points: readonly SignPoint[]): string {
  if (points.length === 0) return 'keine Stellen'
  return points.map((p) => `$x = ${p.at}$ (${pointLabel(p)})`).join(', ')
}
export const pointsLatex = (points: readonly SignPoint[]): string =>
  `\\text{Stellen: } ${points.map((p) => `x = ${p.at}\\ (\\text{${pointLabel(p)}})`).join(',\\ ')}`

// Das Schema als Tabelle: oben die Stellen, darunter f mit ⊕ und ⊖ zwischen den Stellen und N1, P2, H an den Stellen; mit vzw
// eine Zeile „VZW“ bzw. „kein VZW“ darunter (klein, damit die Tabelle am Handy schmal bleibt)
const VZW = '\\begin{smallmatrix}\\text{VZW}\\end{smallmatrix}'
const NO_VZW = '\\begin{smallmatrix}\\text{kein} \\\\ \\text{VZW}\\end{smallmatrix}'
export function schemeLatex(s: SignScheme, vzw = false): string {
  const cols = 2 * s.points.length + 1
  const head = ['x', ...s.points.flatMap((p) => ['', `${p.at}`]), '']
  const row = ['f(x)', ...s.points.flatMap((p, k) => [signLatex(s.signs[k]), `\\text{${pointLabel(p)}}`]), signLatex(s.signs.at(-1)!)]
  const rows = [head.join(' & '), `\\hline ${row.join(' & ')}`]
  if (vzw) rows.push(['', ...s.points.flatMap((p) => ['', p.change ? VZW : NO_VZW]), ''].join(' & '))
  return `\\begin{array}{r|${'c'.repeat(cols)}} ${rows.join(' \\\\ ')} \\end{array}`
}

// Stelle in der Mitte eines Stücks (ganz außen eine Einheit daneben)
export function sampleAt(points: readonly SignPoint[], k: number): number {
  if (points.length === 0) return 0
  if (k === 0) return points[0].at - 1
  if (k === points.length) return points[k - 1].at + 1
  return (points[k - 1].at + points[k].at) / 2
}

const linLabel = (l: Lin): string => {
  const inner = l.root === 0 ? 'x' : l.root > 0 ? `x - ${l.root}` : `x + ${-l.root}`
  if (l.mult === 1) return inner
  return l.root === 0 ? `x^{${l.mult}}` : `(${inner})^{${l.mult}}`
}

// Faktoren in Zeilen (gekürzte Form): eine negative Zahl davor, die Faktoren des Zählers, die des Nenners, darunter f. In einem Stück
// das Vorzeichen des Faktors, an seiner eigenen Nullstelle eine 0, an anderen Stellen nichts
export function factorTableLatex(f: RationalFn, s: SignScheme, an: Analysis = analyze(f)): string {
  const red = an.reduced
  const n = s.points.length
  const pieces = Array.from({ length: n + 1 }, (_, k) => sampleAt(s.points, k))
  const linRow = (l: Lin): string => {
    const cells = [linLabel(l)]
    for (let k = 0; k <= n; k++) {
      cells.push(signLatex(Math.sign(pieces[k] - l.root) ** l.mult > 0 ? 1 : -1))
      if (k < n) cells.push(s.points[k].at === l.root ? '0' : '')
    }
    return cells.join(' & ')
  }
  const constRow = (label: string, sign: 1 | -1): string => [label, ...pieces.flatMap((_, k) => (k < n ? [signLatex(sign), ''] : [signLatex(sign)]))].join(' & ')
  const sideRows = (side: Side): string[] => [
    ...[...side.lins].sort((a, b) => a.root - b.root).map(linRow),
    ...(side.quad ? [constRow(`x^{2} + ${side.quad}`, 1)] : []),
  ]
  const k: Rational = ratDiv(rat(red.num.c), rat(red.den.c))
  const numRows = [...(ratSign(k) < 0 ? [constRow(ratLatex(k), -1)] : []), ...sideRows(red.num)]
  const denRows = sideRows(red.den)
  const head = ['x', ...s.points.flatMap((p) => ['', `${p.at}`]), ''].join(' & ')
  const fRow = ['f(x)', ...s.points.flatMap((p, j) => [signLatex(s.signs[j]), `\\text{${pointLabel(p)}}`]), signLatex(s.signs.at(-1)!)].join(' & ')
  const blocks = [head, ...(numRows.length > 0 ? [numRows.join(' \\\\ ')] : []), denRows.join(' \\\\ '), fRow]
  return `\\begin{array}{r|${'c'.repeat(2 * n + 1)}} ${blocks.join(' \\\\ \\hline ')} \\end{array}`
}

// ---------------------------------------------------------------- Leitterm

const monomial = (c: number, k: number): string => {
  const a = Math.abs(c)
  const body = k === 0 ? `${a}` : `${a === 1 ? '' : a}x${k > 1 ? `^{${k}}` : ''}`
  return `${c < 0 ? '-' : ''}${body}`
}

// Für große x: Leitterm oben durch Leitterm unten, gekürzt („\frac{-x^{3}}{2x^{2}}“ und „-\frac{1}{2}x“), und das Vorzeichen
// links (x → −∞)
export function leadTerm(f: RationalFn): { readonly quotient: string; readonly reduced: string; readonly right: 1 | -1; readonly left: 1 | -1 } {
  const n = sideDeg(f.num)
  const m = sideDeg(f.den)
  const quotient = `\\frac{${monomial(f.num.c, n)}}{${monomial(f.den.c, m)}}`
  const q = ratDiv(rat(f.num.c), rat(f.den.c))
  const d = n - m
  const neg = ratSign(q) < 0
  const a = neg ? ratNeg(q) : q
  const xp = (k: number) => `x${k > 1 ? `^{${k}}` : ''}`
  let reduced: string
  if (d === 0) reduced = ratLatex(q)
  else if (d > 0) reduced = `${neg ? '-' : ''}${a.d === 1n ? (a.n === 1n ? '' : `${a.n}`) : `\\frac{${a.n}}{${a.d}}`}${xp(d)}`
  else reduced = `${neg ? '-' : ''}\\frac{${a.n}}{${a.d === 1n ? '' : a.d}${xp(-d)}}`
  const right = rightSign(f)
  const left = (d % 2 === 0 ? right : -right) as 1 | -1
  return { quotient, reduced, right, left }
}
