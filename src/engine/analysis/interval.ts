import { toLatex } from '../expr/print.ts'
import { type Expr, E, exp, ln, neg, num } from '../expr/types.ts'
import { type Rational, isZero, rat, ratNeg, ratRoot, ratSign, ratToNumber } from '../rational.ts'
import { type Par, type Sc, PARAM_REF, isRat, parIntegers, scAt, scDiv, scEq, scExpr, scValue } from './param.ts'

// Exakte Grenzen von Definitions- und Wertebereichen (M13 Schritt 5a-1, Tätigkeit „Funktionen“): Zahl, e hoch Zahl,
// ln einer Zahl oder ±∞. Intervalle und Vereinigungen davon, geschrieben wie auf den neueren Übungsblättern mit nach
// außen gedrehten Klammern (]a, b[), ℝ und ℝ ohne einzelne Stellen. Seit M13 Schritt 5a-2b auch Grenzen mit Parameter
// (param.ts): eine Zahl wie a, 1 − a, a/2 oder 3/a und ihr Logarithmus (ln a); geordnet wird beim Wert PARAM_REF.

export type Pt =
  | { readonly kind: 'rat'; readonly r: Rational }
  // e^r mit r ≠ 0
  | { readonly kind: 'exp'; readonly r: Rational }
  // ln r mit r > 0, r ≠ 1
  | { readonly kind: 'ln'; readonly r: Rational }
  | { readonly kind: 'inf'; readonly sign: 1 | -1 }
  // Zahl mit Parameter (nie konstant) und ihr Logarithmus (Zahl > 0 für alle Werte des Parameters)
  | { readonly kind: 'par'; readonly v: Par }
  | { readonly kind: 'lnpar'; readonly v: Par }

export const ptRat = (r: Rational): Pt => ({ kind: 'rat', r })
// Zahl mit oder ohne Parameter als Stelle
export const ptSc = (x: Sc): Pt => (isRat(x) ? ptRat(x) : { kind: 'par', v: x })
// Wert einer Stelle als Zahl mit oder ohne Parameter (rat, par), sonst null
export const scOfPt = (p: Pt): Sc | null => (p.kind === 'rat' ? p.r : p.kind === 'par' ? p.v : null)
export const PT_ZERO: Pt = ptRat(rat(0))
export const PLUS_INF: Pt = { kind: 'inf', sign: 1 }
export const MINUS_INF: Pt = { kind: 'inf', sign: -1 }
export const ptExpOf = (r: Rational): Pt => (isZero(r) ? ptRat(rat(1)) : { kind: 'exp', r })
export function ptLnOf(r: Rational): Pt | null {
  if (ratSign(r) <= 0) return null
  return r.n === 1n && r.d === 1n ? PT_ZERO : { kind: 'ln', r }
}

// Wert der Stelle; mit Parameter beim Wert pv (sonst PARAM_REF, an dem die Engine Stellen ordnet)
export function ptValue(p: Pt, pv: number): number {
  switch (p.kind) {
    case 'rat':
      return ratToNumber(p.r)
    case 'exp':
      return Math.exp(ratToNumber(p.r))
    case 'ln':
      return Math.log(ratToNumber(p.r))
    case 'inf':
      return p.sign * Infinity
    case 'par':
      return scValue(p.v, pv)
    case 'lnpar':
      return Math.log(scValue(p.v, pv))
  }
}
export const ptNum = (p: Pt): number => ptValue(p, PARAM_REF)

// Stelle für einen festen Wert des Parameters (genau); null, wenn sie dort nicht definiert ist
export function ptAt(p: Pt, pv: Rational): Pt | null {
  if (p.kind !== 'par' && p.kind !== 'lnpar') return p
  const v = scAt(p.v, pv)
  if (!v) return null
  return p.kind === 'par' ? ptRat(v) : ptLnOf(v)
}

export function ptEq(a: Pt, b: Pt): boolean {
  if (a.kind !== b.kind) return false
  if (a.kind === 'inf' && b.kind === 'inf') return a.sign === b.sign
  if ((a.kind === 'par' && b.kind === 'par') || (a.kind === 'lnpar' && b.kind === 'lnpar')) return scEq(a.v, b.v)
  if (a.kind === 'rat' && b.kind === 'rat') return a.r.n === b.r.n && a.r.d === b.r.d
  if (a.kind === 'exp' && b.kind === 'exp') return a.r.n === b.r.n && a.r.d === b.r.d
  if (a.kind === 'ln' && b.kind === 'ln') return a.r.n === b.r.n && a.r.d === b.r.d
  return false
}

export const isFinitePt = (p: Pt) => p.kind !== 'inf'

// Die Stelle als Term (für Formeln und Tests); ±∞ nicht
export function ptExpr(p: Pt): Expr {
  switch (p.kind) {
    case 'rat':
      return ratSign(p.r) < 0 ? neg(num(ratNeg(p.r))) : num(p.r)
    case 'exp':
      return p.r.n === 1n && p.r.d === 1n ? E : exp(ptExpr(ptRat(p.r)))
    case 'ln':
      return ln(num(p.r))
    case 'inf':
      throw new Error('∞ ist keine Zahl')
    case 'par':
      return scExpr(p.v)
    case 'lnpar': {
      const inv = lnParReciprocal(p.v)
      return inv ? neg(ln(inv)) : ln(scExpr(p.v))
    }
  }
}

// ln(1/u) als −ln u, wenn u ohne Bruch geschrieben wird (ln(1/a) = −ln a)
function lnParReciprocal(v: Par): Expr | null {
  const [n0, n1] = parIntegers(v)
  return n1 === 0n && n0 === 1n ? scExpr(scDiv(rat(1), v)) : null
}

export function ptLatex(p: Pt): string {
  if (p.kind === 'inf') return p.sign > 0 ? '\\infty' : '-\\infty'
  // ln einer ganzen Zahl, ln 1/n als −ln n (wie man es schreibt; M13 Schritt 5a-2a), sonst ln eines Bruchs
  if (p.kind === 'ln') return p.r.d === 1n ? `\\ln ${p.r.n}` : p.r.n === 1n ? `-\\ln ${p.r.d}` : `\\ln${toLatex(num(p.r))}`
  // ln mit Parameter: \ln a, -\ln a, \ln(a + 1), \ln\frac{a}{2}
  if (p.kind === 'lnpar') {
    const inv = lnParReciprocal(p.v)
    if (inv) return `-${toLatex(ln(inv))}`
    const inner = scExpr(p.v)
    return inner.kind === 'div' ? `\\ln${toLatex(inner)}` : toLatex(ln(inner))
  }
  return toLatex(ptExpr(p))
}

// Stelle mit Seite für einseitige Grenzwerte: 3^{-}, \left(\ln 2\right)^{+}, \left(-2\right)^{-}; ±∞ ohne Seite
export function ptSideLatex(p: Pt, side: 1 | -1): string {
  const base = ptLatex(p)
  if (p.kind === 'inf') return base
  const sup = side < 0 ? '^{-}' : '^{+}'
  // natürliche Zahl oder der Parameter allein ohne Klammer: 3^{-}, a^{+}
  return /^(\d+|[a-z])$/.test(base) ? `${base}${sup}` : `\\left(${base}\\right)${sup}`
}

// ---------------------------------------------------------------- Intervalle

export type Interval = { readonly lo: Pt; readonly loIn: boolean; readonly hi: Pt; readonly hiIn: boolean }
// sortiert und ohne Überschneidung
export type IntervalSet = readonly Interval[]

export const ALL: Interval = { lo: MINUS_INF, loIn: false, hi: PLUS_INF, hiIn: false }
export const interval = (lo: Pt, loIn: boolean, hi: Pt, hiIn: boolean): Interval => ({ lo, loIn: loIn && isFinitePt(lo), hi, hiIn: hiIn && isFinitePt(hi) })

export function isAll(s: IntervalSet): boolean {
  return s.length === 1 && s[0].lo.kind === 'inf' && s[0].hi.kind === 'inf'
}

export function sameSet(a: IntervalSet, b: IntervalSet): boolean {
  return a.length === b.length && a.every((i, k) => ptEq(i.lo, b[k].lo) && ptEq(i.hi, b[k].hi) && i.loIn === b[k].loIn && i.hiIn === b[k].hiIn)
}

// Sortieren und Stücke zusammenfassen, die sich überschneiden oder an einer eingeschlossenen Stelle berühren
export function normalizeSet(parts: readonly Interval[]): IntervalSet {
  const sorted = [...parts].sort((a, b) => ptNum(a.lo) - ptNum(b.lo) || (a.loIn === b.loIn ? 0 : a.loIn ? -1 : 1))
  const out: Interval[] = []
  for (const p of sorted) {
    const last = out.at(-1)
    if (!last) {
      out.push(p)
      continue
    }
    const gap = ptNum(p.lo) - ptNum(last.hi)
    const touch = gap === 0 && ptEq(p.lo, last.hi) && (p.loIn || last.hiIn)
    if (gap < 0 || touch) {
      const hiFirst = ptNum(p.hi) > ptNum(last.hi) || (ptEq(p.hi, last.hi) && p.hiIn)
      out[out.length - 1] = hiFirst ? { ...last, hi: p.hi, hiIn: p.hiIn || (ptEq(p.hi, last.hi) && last.hiIn) } : last
    } else {
      out.push(p)
    }
  }
  return out
}

export const inSet = (s: IntervalSet, v: number): boolean => inSetAt(s, v, PARAM_REF)
// mit Parameter beim Wert pv
export function inSetAt(s: IntervalSet, v: number, pv: number): boolean {
  return s.some((i) => {
    const lo = ptValue(i.lo, pv)
    const hi = ptValue(i.hi, pv)
    return (v > lo || (i.loIn && v === lo)) && (v < hi || (i.hiIn && v === hi))
  })
}

// Menge für einen festen Wert des Parameters (genau); null, wenn eine Grenze dort nicht definiert ist
export function setAt(s: IntervalSet, pv: Rational): IntervalSet | null {
  const out: Interval[] = []
  for (const i of s) {
    const lo = ptAt(i.lo, pv)
    const hi = ptAt(i.hi, pv)
    if (!lo || !hi) return null
    out.push({ lo, loIn: i.loIn, hi, hiIn: i.hiIn })
  }
  return out
}

// Stellen aus dem Bereich, die sicher innen liegen (für Gegenproben), je Stück count Stück
export const samplesIn = (s: IntervalSet, count = 4): number[] => samplesInAt(s, PARAM_REF, count)
// mit Parameter beim Wert pv
export function samplesInAt(s: IntervalSet, pv: number, count = 4): number[] {
  const out: number[] = []
  const fractions = [0.13, 0.37, 0.61, 0.86, 0.29, 0.73]
  const steps = [0.35, 1.1, 2.3, 4.1, 0.7, 1.7]
  for (const i of s) {
    const lo = ptValue(i.lo, pv)
    const hi = ptValue(i.hi, pv)
    for (let k = 0; k < count; k++) {
      if (Number.isFinite(lo) && Number.isFinite(hi)) out.push(lo + (hi - lo) * fractions[k % fractions.length])
      else if (Number.isFinite(lo)) out.push(lo + steps[k % steps.length])
      else if (Number.isFinite(hi)) out.push(hi - steps[k % steps.length])
      else out.push([-2.7, -0.6, 0.9, 2.2, -1.3, 1.6][k % 6])
    }
  }
  return out
}

// ---------------------------------------------------------------- Schreibweise

const openLeft = (i: Interval) => (i.loIn ? '\\left[' : '\\left]')
const closeRight = (i: Interval) => (i.hiIn ? '\\right]' : '\\right[')
export const intervalLatex = (i: Interval) => `${openLeft(i)}${ptLatex(i.lo)}, ${ptLatex(i.hi)}${closeRight(i)}`
const pointsLatex = (pts: readonly Pt[]) => `\\left\\{${pts.map(ptLatex).join(', ')}\\right\\}`

// ℝ, ℝ \ {c}, ]a, ∞[ \ {c}, ]a, b[ oder eine Vereinigung
export function setLatex(s: IntervalSet): string {
  if (s.length === 0) return '\\emptyset'
  // Stücke, die nur an einzelnen ausgeschlossenen Stellen getrennt sind: ganzes Intervall ohne diese Stellen
  const holes: Pt[] = []
  for (let k = 1; k < s.length; k++) {
    if (ptEq(s[k - 1].hi, s[k].lo) && !s[k - 1].hiIn && !s[k].loIn) holes.push(s[k].lo)
  }
  if (holes.length === s.length - 1) {
    const whole: Interval = { lo: s[0].lo, loIn: s[0].loIn, hi: s.at(-1)!.hi, hiIn: s.at(-1)!.hiIn }
    const base = isAll([whole]) ? '\\mathbb{R}' : intervalLatex(whole)
    return holes.length === 0 ? base : `${base} \\setminus ${pointsLatex(holes)}`
  }
  return s.map(intervalLatex).join(' \\cup ')
}

// Ganze Zahl oder gekürzter Bruch als Wurzel einer Zahl, sonst null
export const ratSqrt = (r: Rational): Rational | null => (ratSign(r) < 0 ? null : ratRoot(r, 2))
export const ratCbrt = (r: Rational): Rational | null => ratRoot(r, 3)
