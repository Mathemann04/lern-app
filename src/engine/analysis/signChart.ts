import { type Rational, ONE, ZERO, rat, ratAdd, ratDiv, ratMul, ratNeg, ratRoot, ratSign, ratSub, ratToNumber } from '../rational.ts'
import { type Interval, type IntervalSet, MINUS_INF, PLUS_INF, type Pt, interval, isAll, normalizeSet, ptEq, ptLatex, ptNum, ptRat, setLatex } from './interval.ts'

// Ungleichungen exakt lösen (M13 Schritt 5a-3, Baustein „Definitionsbereich und Wertemenge“): Polynome bis Grad 2 und
// Brüche daraus mit Brüchen als Zahlen, gelöst über das Vorzeichenschema (Nullstellen von Zähler und Nenner, Vorzeichen
// dazwischen). Dazu Schnitt und Vereinigung von Mengen und die Schreibweise einer Lösungsmenge als Ungleichung
// („x < -2 oder x ≥ 1“).

// c0 + c1·x + c2·x², ohne Nullen am Ende (Grad = Länge − 1; das Nullpolynom ist leer)
export type Poly = readonly Rational[]

const trim = (cs: readonly Rational[]): Poly => {
  const out = [...cs]
  while (out.length > 0 && ratSign(out.at(-1)!) === 0) out.pop()
  return out
}
export const poly = (...cs: readonly (number | Rational)[]): Poly => trim(cs.map((c) => (typeof c === 'number' ? rat(c) : c)))
export const polyDeg = (p: Poly): number => p.length - 1
export const coef = (p: Poly, k: number): Rational => p[k] ?? ZERO
export const polyAdd = (p: Poly, q: Poly): Poly => trim(Array.from({ length: Math.max(p.length, q.length) }, (_, k) => ratAdd(coef(p, k), coef(q, k))))
export const polyScale = (p: Poly, c: Rational): Poly => trim(p.map((v) => ratMul(v, c)))
export const polySub = (p: Poly, q: Poly): Poly => polyAdd(p, polyScale(q, rat(-1)))
export function polyMul(p: Poly, q: Poly): Poly {
  const out: Rational[] = Array.from({ length: Math.max(0, p.length + q.length - 1) }, () => ZERO)
  p.forEach((a, i) => q.forEach((b, j) => (out[i + j] = ratAdd(out[i + j], ratMul(a, b)))))
  return trim(out)
}
export const polyAt = (p: Poly, x: Rational): Rational => p.reduceRight((acc, c) => ratAdd(ratMul(acc, x), c), ZERO)
export const polyValue = (p: Poly, x: number): number => p.reduceRight((acc, c) => acc * x + ratToNumber(c), 0)
// führende Zahl (Vorzeichen der Parabel bzw. Steigung)
export const lead = (p: Poly): Rational => p.at(-1) ?? ZERO

// Verschiedene reelle Nullstellen, aufsteigend; null, wenn eine nicht rational ist (die Aufgaben vermeiden das). Doppelte
// Nullstellen stehen einmal da (double: ja).
export function polyRoots(p: Poly): { readonly roots: readonly Rational[]; readonly double: boolean } | null {
  const d = polyDeg(p)
  if (d <= 0) return { roots: [], double: false }
  if (d === 1) return { roots: [ratNeg(ratDiv(p[0], p[1]))], double: false }
  if (d !== 2) return null
  const [c, b, a] = p
  const disc = ratSub(ratMul(b, b), ratMul(rat(4), ratMul(a, c)))
  const s = ratSign(disc)
  if (s < 0) return { roots: [], double: false }
  const two = ratMul(rat(2), a)
  if (s === 0) return { roots: [ratDiv(ratNeg(b), two)], double: true }
  const w = ratRoot(disc, 2)
  if (!w) return null
  const r1 = ratDiv(ratSub(ratNeg(b), w), two)
  const r2 = ratDiv(ratAdd(ratNeg(b), w), two)
  return { roots: ratSign(ratSub(r1, r2)) < 0 ? [r1, r2] : [r2, r1], double: false }
}

export type Rel = 'gt' | 'ge' | 'lt' | 'le' | 'ne'
export const REL_LATEX: Readonly<Record<Rel, string>> = { gt: '>', ge: '\\ge', lt: '<', le: '\\le', ne: '\\ne' }
// umgedrehtes Zeichen (mal eine negative Zahl)
const FLIPPED: Readonly<Record<Rel, Rel>> = { gt: 'lt', ge: 'le', lt: 'gt', le: 'ge', ne: 'ne' }
export const flipRel = (r: Rel): Rel => FLIPPED[r]
// strikt ↔ mit Gleichheit
const TOGGLED: Readonly<Record<Rel, Rel>> = { gt: 'ge', ge: 'gt', lt: 'le', le: 'lt', ne: 'ne' }
export const toggleStrict = (r: Rel): Rel => TOGGLED[r]

const accepts = (rel: Rel, sign: number): boolean => (rel === 'gt' || rel === 'ge' ? sign > 0 : rel === 'lt' || rel === 'le' ? sign < 0 : sign !== 0)

// Lösungsmenge von N(x)/D(x) rel 0 über das Vorzeichenschema; Nennernullstellen gehören nie dazu. null bei irrationalen
// Nullstellen. D = 1 bei Polynomen.
export function solveSign(N: Poly, D: Poly, rel: Rel): IntervalSet | null {
  const zn = polyRoots(N)
  const zd = polyRoots(D)
  if (!zn || !zd) return null
  const crit: { x: Rational; pole: boolean }[] = []
  for (const x of zd.roots) crit.push({ x, pole: true })
  for (const x of zn.roots) if (!crit.some((c) => ratSign(ratSub(c.x, x)) === 0)) crit.push({ x, pole: false })
  crit.sort((a, b) => ratSign(ratSub(a.x, b.x)))
  const signAt = (t: Rational) => ratSign(polyAt(N, t)) * ratSign(polyAt(D, t))
  const parts: Interval[] = []
  // Stücke zwischen den Stellen, Prüfstelle in der Mitte bzw. eine Einheit daneben
  for (let k = 0; k <= crit.length; k++) {
    const lo: Pt = k === 0 ? MINUS_INF : ptRat(crit[k - 1].x)
    const hi: Pt = k === crit.length ? PLUS_INF : ptRat(crit[k].x)
    const t = crit.length === 0 ? ZERO : k === 0 ? ratSub(crit[0].x, ONE) : k === crit.length ? ratAdd(crit[k - 1].x, ONE) : ratDiv(ratAdd(crit[k - 1].x, crit[k].x), rat(2))
    if (accepts(rel, signAt(t))) parts.push(interval(lo, false, hi, false))
  }
  // Nullstellen des Zählers bei ≥ und ≤
  if (rel === 'ge' || rel === 'le') for (const c of crit) if (!c.pole) parts.push(interval(ptRat(c.x), true, ptRat(c.x), true))
  return normalizeSet(parts)
}

// ---------------------------------------------------------------- Mengen

function intersectOne(a: Interval, b: Interval): Interval | null {
  const la = ptNum(a.lo)
  const lb = ptNum(b.lo)
  const lo = la > lb ? { p: a.lo, in: a.loIn } : lb > la ? { p: b.lo, in: b.loIn } : { p: a.lo, in: a.loIn && b.loIn }
  const ha = ptNum(a.hi)
  const hb = ptNum(b.hi)
  const hi = ha < hb ? { p: a.hi, in: a.hiIn } : hb < ha ? { p: b.hi, in: b.hiIn } : { p: a.hi, in: a.hiIn && b.hiIn }
  const l = ptNum(lo.p)
  const h = ptNum(hi.p)
  if (l > h || (l === h && !(lo.in && hi.in))) return null
  return interval(lo.p, lo.in, hi.p, hi.in)
}

export function intersectSets(a: IntervalSet, b: IntervalSet): IntervalSet {
  const out: Interval[] = []
  for (const i of a) for (const j of b) {
    const k = intersectOne(i, j)
    if (k) out.push(k)
  }
  return normalizeSet(out)
}
export const unionSets = (a: IntervalSet, b: IntervalSet): IntervalSet => normalizeSet([...a, ...b])
export const intersectAll = (sets: readonly IntervalSet[]): IntervalSet => sets.reduce((acc, s) => intersectSets(acc, s), [interval(MINUS_INF, false, PLUS_INF, false)] as IntervalSet)

// einzelne Punkte ([a, a]) in der Menge: Aufgaben vermeiden sie
export const hasIsolatedPoint = (s: IntervalSet): boolean => s.some((i) => ptEq(i.lo, i.hi))

// ---------------------------------------------------------------- Schreibweise als Ungleichung

const side = (rel: Rel, p: Pt, v: string) => `${v} ${REL_LATEX[rel]} ${ptLatex(p)}`

// Lösungsmenge als Ungleichung: x > a, a < x \le b, x < a \text{ oder } x \ge b, x \ne a \text{ und } x \ne b; ℝ als
// „x \in ℝ“; sonst x \in Menge
export function inequalityLatex(s: IntervalSet, v = 'x'): string {
  if (s.length === 0) return `${v} \\in \\emptyset`
  if (isAll(s)) return `${v} \\in \\mathbb{R}`
  // ℝ ohne einzelne Stellen
  const holes = s.slice(1).every((i, k) => ptEq(s[k].hi, i.lo) && !s[k].hiIn && !i.loIn)
  if (holes && s.length > 1 && s[0].lo.kind === 'inf' && s.at(-1)!.hi.kind === 'inf') return s.slice(1).map((i) => `${v} \\ne ${ptLatex(i.lo)}`).join(' \\text{ und } ')
  const one = (i: Interval): string => {
    const loInf = i.lo.kind === 'inf'
    const hiInf = i.hi.kind === 'inf'
    if (loInf && hiInf) return `${v} \\in \\mathbb{R}`
    if (loInf) return side(i.hiIn ? 'le' : 'lt', i.hi, v)
    if (hiInf) return side(i.loIn ? 'ge' : 'gt', i.lo, v)
    return `${ptLatex(i.lo)} ${i.loIn ? '\\le' : '<'} ${v} ${i.hiIn ? '\\le' : '<'} ${ptLatex(i.hi)}`
  }
  if (s.length === 1) return one(s[0])
  if (s.length === 2 && s[0].lo.kind === 'inf' && s[1].hi.kind === 'inf') return `${one(s[0])} \\text{ oder } ${one(s[1])}`
  return `${v} \\in ${setLatex(s)}`
}

// Stellen, an denen sich etwas ändert (alle endlichen Grenzen der Mengen), aufsteigend und ohne doppelte
export function boundaryPoints(sets: readonly IntervalSet[]): Pt[] {
  const out: Pt[] = []
  for (const s of sets) for (const i of s) for (const p of [i.lo, i.hi]) if (p.kind !== 'inf' && !out.some((q) => ptEq(p, q))) out.push(p)
  return out.sort((a, b) => ptNum(a) - ptNum(b))
}

// Für das Bild „Zahlengerade“: je Stück zwischen den Stellen (n + 1 Stück), ob es dazugehört, und je Stelle, ob sie dazugehört
export function setPattern(s: IntervalSet, pts: readonly Pt[]): { readonly segments: readonly boolean[]; readonly points: readonly boolean[] } {
  const inside = (v: number) => s.some((i) => {
    const lo = ptNum(i.lo)
    const hi = ptNum(i.hi)
    return v > lo && v < hi
  })
  const at = (p: Pt) => s.some((i) => (ptEq(i.lo, p) && i.loIn) || (ptEq(i.hi, p) && i.hiIn) || (ptNum(i.lo) < ptNum(p) && ptNum(p) < ptNum(i.hi)))
  const vals = pts.map(ptNum)
  const segments = Array.from({ length: pts.length + 1 }, (_, k) => {
    const lo = k === 0 ? vals[0] - 1 : vals[k - 1]
    const hi = k === pts.length ? vals[k - 1] + 1 : vals[k]
    return inside(pts.length === 0 ? 0 : (lo + hi) / 2)
  })
  return { segments, points: pts.map(at) }
}

// ---------------------------------------------------------------- Bild „Zahlengerade“

// Bild „Bedingungen auf der Zahlengerade“ (M13 Schritt 5a-3): je Bedingung eine Zeile mit ihrer Lösung, darunter der
// Definitionsbereich (result). Die Stellen stehen in gleichen Abständen (nicht maßstäblich), wie beim Vorzeichenschema.
// segments: je Stück zwischen den Stellen (n + 1 Stück), ob es dazugehört; points: je Stelle gefüllter Punkt (true, gehört
// dazu), leerer Punkt (false, Grenze, gehört nicht dazu) oder nichts (null, keine Grenze dieser Zeile)
export type SetLinesRow = { readonly label: string; readonly segments: readonly boolean[]; readonly points: readonly (boolean | null)[]; readonly result: boolean }
export type SetLinesFigure = { readonly points: readonly string[]; readonly rows: readonly SetLinesRow[] }

export function setLinesFigure(pts: readonly Pt[], rows: readonly { readonly label: string; readonly set: IntervalSet; readonly result?: boolean }[]): SetLinesFigure | undefined {
  if (pts.length === 0) return undefined
  return {
    points: pts.map(ptLatex),
    rows: rows.map((row) => {
      const { segments, points } = setPattern(row.set, pts)
      const marks = points.map((inside, k) => {
        const left = segments[k]
        const right = segments[k + 1]
        const edge = left !== right || (left && right && !inside) || (!left && !right && inside)
        return edge ? inside : null
      })
      return { label: row.label, segments, points: marks, result: !!row.result }
    }),
  }
}

export { ptRat }
