import { type Rational, ZERO, ratAbs, ratAdd, ratDiv, ratMul, ratNeg, ratSign, ratSub, rat, isZero, ratToNumber } from '../rational.ts'

// Technische Mechanik (M11, docs/PLAN-M11.md): ein gerader, waagrechter Balken mit Lagern und Lasten, exakt gerechnet.
// Schreibweise wie in docs/MECHANIK.md: x nach rechts, y nach oben, Momente gegen den Uhrzeigersinn positiv; Lagerkräfte
// nach dem Punkt benannt (Festlager F_{Ax}, F_{Ay}, Loslager F_B, Einspannung M_A). Unbekannte werden in positiver
// Achsrichtung angenommen; ein negatives Ergebnis heißt nur: Die Kraft zeigt andersherum. Längen in m, Kräfte in kN.

export type PointName = 'A' | 'B'

// Festlager und Loslager (je eines) oder eine Einspannung an einem Ende
export type Supports =
  | { readonly kind: 'festlos'; readonly fest: { readonly name: PointName; readonly x: Rational }; readonly los: { readonly name: PointName; readonly x: Rational } }
  | { readonly kind: 'einspannung'; readonly name: PointName; readonly x: Rational; readonly free: { readonly name: PointName; readonly x: Rational } }

// Einzelkraft mit Komponenten; schräg mit Steigungsdreieck (h waagrecht, v senkrecht, Betrag aus Pythagoras)
export type ForceLoad = {
  readonly kind: 'force'
  readonly name: string
  readonly x: Rational
  readonly fx: Rational
  readonly fy: Rational
  readonly slope?: { readonly h: number; readonly v: number; readonly magnitude: Rational }
}
// Einzelmoment, m gegen den Uhrzeigersinn positiv
export type MomentLoad = { readonly kind: 'moment'; readonly name: string; readonly x: Rational; readonly m: Rational }
// Streckenlast nach unten: Rechteck oder Dreieck (rise: von 0 bei x1 auf q0 bei x2, fall: von q0 bei x1 auf 0 bei x2)
export type LineLoad = {
  readonly kind: 'line'
  readonly name: string
  readonly x1: Rational
  readonly x2: Rational
  readonly q0: Rational
  readonly shape: 'rect' | 'rise' | 'fall'
}
export type Load = ForceLoad | MomentLoad | LineLoad

export type Beam = { readonly length: Rational; readonly supports: Supports; readonly loads: readonly Load[] }

// Ersatzkraft einer Streckenlast: Betrag (nach unten) und Angriffspunkt
export function lineResultant(l: LineLoad): { readonly force: Rational; readonly x: Rational } {
  const len = ratSub(l.x2, l.x1)
  if (l.shape === 'rect') return { force: ratMul(l.q0, len), x: ratDiv(ratAdd(l.x1, l.x2), rat(2)) }
  const force = ratDiv(ratMul(l.q0, len), rat(2))
  // Schwerpunkt des Dreiecks: ein Drittel der Länge vom hohen Ende
  return { force, x: l.shape === 'rise' ? ratSub(l.x2, ratDiv(len, rat(3))) : ratAdd(l.x1, ratDiv(len, rat(3))) }
}

// Kraftwirkung einer Last als Einzelkräfte bzw. Moment (Streckenlast als Ersatzkraft)
export type Action = { readonly fx: Rational; readonly fy: Rational; readonly x: Rational; readonly m: Rational }
export function actionOf(load: Load): Action {
  if (load.kind === 'force') return { fx: load.fx, fy: load.fy, x: load.x, m: ZERO }
  if (load.kind === 'moment') return { fx: ZERO, fy: ZERO, x: load.x, m: load.m }
  const r = lineResultant(load)
  return { fx: ZERO, fy: ratNeg(r.force), x: r.x, m: ZERO }
}

// Moment einer Last um den Punkt bei xp (alle Lasten greifen auf der Balkenachse an: M = (x − x_p) F_y)
export function momentAbout(load: Load, xp: Rational): Rational {
  const a = actionOf(load)
  return ratAdd(ratMul(ratSub(a.x, xp), a.fy), a.m)
}

const sum = (xs: readonly Rational[]) => xs.reduce(ratAdd, ZERO)

export type Reactions =
  | { readonly kind: 'festlos'; readonly festX: Rational; readonly festY: Rational; readonly los: Rational }
  | { readonly kind: 'einspannung'; readonly x: Rational; readonly y: Rational; readonly m: Rational }

export function solve(beam: Beam): Reactions {
  const s = beam.supports
  const fx = sum(beam.loads.map((l) => actionOf(l).fx))
  const fy = sum(beam.loads.map((l) => actionOf(l).fy))
  if (s.kind === 'einspannung') {
    const m = ratNeg(sum(beam.loads.map((l) => momentAbout(l, s.x))))
    return { kind: 'einspannung', x: ratNeg(fx), y: ratNeg(fy), m }
  }
  const lever = ratSub(s.los.x, s.fest.x)
  const los = ratNeg(ratDiv(sum(beam.loads.map((l) => momentAbout(l, s.fest.x))), lever))
  return { kind: 'festlos', festX: ratNeg(fx), festY: ratNeg(ratAdd(fy, los)), los }
}

// Namen der Unbekannten als LaTeX
export function unknownNames(s: Supports) {
  if (s.kind === 'einspannung') return { x: `F_{${s.name}x}`, y: `F_{${s.name}y}`, m: `M_${s.name}` }
  return { x: `F_{${s.fest.name}x}`, y: `F_{${s.fest.name}y}`, los: `F_${s.los.name}` }
}

// ---------------------------------------------------------------- Zahlen als LaTeX

// Zahl mit Dezimalkomma (endliche Dezimalbrüche), sonst als Bruch
export function numTex(r: Rational): string {
  const sign = r.n < 0n ? '-' : ''
  const n = r.n < 0n ? -r.n : r.n
  let d = r.d
  let k = 0
  let scaled = n
  while (d % 2n === 0n || d % 5n === 0n) {
    if (k > 6) break
    if (d % 2n === 0n) {
      d /= 2n
      scaled *= 5n
    } else {
      d /= 5n
      scaled *= 2n
    }
    k++
  }
  if (d === 1n) {
    if (k === 0) return `${sign}${scaled}`
    const digits = scaled.toString().padStart(k + 1, '0')
    const intPart = digits.slice(0, digits.length - k)
    const frac = digits.slice(digits.length - k).replace(/0+$/, '')
    return frac ? `${sign}${intPart}{,}${frac}` : `${sign}${intPart}`
  }
  return `${sign}\\tfrac{${n}}{${r.d}}`
}

export const kN = (r: Rational) => `${numTex(r)}\\,\\mathrm{kN}`
export const kNm = (r: Rational) => `${numTex(r)}\\,\\mathrm{kN{\\cdot}m}`
export const meter = (r: Rational) => `${numTex(r)}\\,\\mathrm{m}`

// Zahl als Text für Bilder (Dezimalkomma)
export const numText = (r: Rational) => {
  const v = ratToNumber(r)
  return (Math.round(v * 100) / 100).toString().replace('.', ',')
}

export const isQuarter = (r: Rational) => 4n % r.d === 0n
export const isHalf = (r: Rational) => 2n % r.d === 0n
export { ratAbs, ratSign, isZero }
