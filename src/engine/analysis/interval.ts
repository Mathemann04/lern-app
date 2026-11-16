import { toLatex } from '../expr/print.ts'
import { type Expr, E, exp, ln, neg, num } from '../expr/types.ts'
import { type Rational, isZero, rat, ratNeg, ratRoot, ratSign, ratToNumber } from '../rational.ts'

// Exakte Grenzen von Definitions- und Wertebereichen (M13 Schritt 5a-1, Tätigkeit „Funktionen“): Zahl, e hoch Zahl,
// ln einer Zahl oder ±∞. Intervalle und Vereinigungen davon, geschrieben wie auf den neueren Übungsblättern mit nach
// außen gedrehten Klammern (]a, b[), ℝ und ℝ ohne einzelne Stellen.

export type Pt =
  | { readonly kind: 'rat'; readonly r: Rational }
  // e^r mit r ≠ 0
  | { readonly kind: 'exp'; readonly r: Rational }
  // ln r mit r > 0, r ≠ 1
  | { readonly kind: 'ln'; readonly r: Rational }
  | { readonly kind: 'inf'; readonly sign: 1 | -1 }

export const ptRat = (r: Rational): Pt => ({ kind: 'rat', r })
export const PT_ZERO: Pt = ptRat(rat(0))
export const PLUS_INF: Pt = { kind: 'inf', sign: 1 }
export const MINUS_INF: Pt = { kind: 'inf', sign: -1 }
export const ptExpOf = (r: Rational): Pt => (isZero(r) ? ptRat(rat(1)) : { kind: 'exp', r })
export function ptLnOf(r: Rational): Pt | null {
  if (ratSign(r) <= 0) return null
  return r.n === 1n && r.d === 1n ? PT_ZERO : { kind: 'ln', r }
}

export function ptNum(p: Pt): number {
  switch (p.kind) {
    case 'rat':
      return ratToNumber(p.r)
    case 'exp':
      return Math.exp(ratToNumber(p.r))
    case 'ln':
      return Math.log(ratToNumber(p.r))
    case 'inf':
      return p.sign * Infinity
  }
}

export function ptEq(a: Pt, b: Pt): boolean {
  if (a.kind !== b.kind) return false
  if (a.kind === 'inf' && b.kind === 'inf') return a.sign === b.sign
  if (a.kind === 'inf' || b.kind === 'inf') return false
  return a.r.n === b.r.n && a.r.d === b.r.d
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
  }
}

export function ptLatex(p: Pt): string {
  if (p.kind === 'inf') return p.sign > 0 ? '\\infty' : '-\\infty'
  // ln einer ganzen Zahl, ln 1/n als −ln n (wie man es schreibt; M13 Schritt 5a-2a), sonst ln eines Bruchs
  if (p.kind === 'ln') return p.r.d === 1n ? `\\ln ${p.r.n}` : p.r.n === 1n ? `-\\ln ${p.r.d}` : `\\ln${toLatex(num(p.r))}`
  return toLatex(ptExpr(p))
}

// Stelle mit Seite für einseitige Grenzwerte: 3^{-}, \left(\ln 2\right)^{+}, \left(-2\right)^{-}; ±∞ ohne Seite
export function ptSideLatex(p: Pt, side: 1 | -1): string {
  const base = ptLatex(p)
  if (p.kind === 'inf') return base
  const sup = side < 0 ? '^{-}' : '^{+}'
  return /^\d+$/.test(base) ? `${base}${sup}` : `\\left(${base}\\right)${sup}`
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

export function inSet(s: IntervalSet, v: number): boolean {
  return s.some((i) => {
    const lo = ptNum(i.lo)
    const hi = ptNum(i.hi)
    return (v > lo || (i.loIn && v === lo)) && (v < hi || (i.hiIn && v === hi))
  })
}

// Stellen aus dem Bereich, die sicher innen liegen (für Gegenproben), je Stück count Stück
export function samplesIn(s: IntervalSet, count = 4): number[] {
  const out: number[] = []
  const fractions = [0.13, 0.37, 0.61, 0.86, 0.29, 0.73]
  const steps = [0.35, 1.1, 2.3, 4.1, 0.7, 1.7]
  for (const i of s) {
    const lo = ptNum(i.lo)
    const hi = ptNum(i.hi)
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
