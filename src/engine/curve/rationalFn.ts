import { type Poly, coef, poly, polyAt, polyMul, polyScale } from '../analysis/signChart.ts'
import { type Rational, isZero, rat, ratDiv, ratEq, ratNeg, ratSign } from '../rational.ts'

// Gebrochen-rationale Funktionen exakt (M13 Schritt 6a-1, Tätigkeit „Funktion untersuchen“): Zähler und Nenner als Produkt aus
// einer ganzen Zahl, Linearfaktoren (x − a)^m mit ganzen Nullstellen und höchstens einem Faktor x² + q ohne Nullstelle. Daraus
// rechnet die Engine Definitionslücken (hebbar oder Pol mit Ordnung), Nullstellen mit Ordnung, die gekürzte Form und den Wert
// an einer hebbaren Lücke. Wie die Funktion dasteht (zerlegt, ausmultipliziert, teilweise zerlegt, mit (a − x) …), ist eine
// eigene Schreibweise (Writing); ihr Wert ist immer genau der Wert der Seite (writingPoly, Test).

export type Lin = { readonly root: number; readonly mult: number }
// c · Π (x − a)^m · (x² + q), q > 0
export type Side = { readonly c: number; readonly lins: readonly Lin[]; readonly quad?: number }
export type RationalFn = { readonly num: Side; readonly den: Side }

const linPoly = (a: number): Poly => poly(-a, 1)
export function powPoly(p: Poly, k: number): Poly {
  let out = poly(1)
  for (let i = 0; i < k; i++) out = polyMul(out, p)
  return out
}
const linsPoly = (lins: readonly Lin[]): Poly => lins.reduce((p, l) => polyMul(p, powPoly(linPoly(l.root), l.mult)), poly(1))
export const sidePoly = (s: Side): Poly => polyScale(polyMul(linsPoly(s.lins), s.quad ? poly(s.quad, 0, 1) : poly(1)), rat(s.c))
export const multOf = (s: Side, a: number): number => s.lins.find((l) => l.root === a)?.mult ?? 0
export const rootsOf = (s: Side): number[] => s.lins.map((l) => l.root).sort((a, b) => a - b)
export const sideDeg = (s: Side): number => s.lins.reduce((d, l) => d + l.mult, 0) + (s.quad ? 2 : 0)
export const samePoly = (p: Poly, q: Poly): boolean => p.length === q.length && p.every((c, k) => ratEq(c, coef(q, k)))
export const fnValue = (f: RationalFn, x: number): number => {
  const v = (s: Side) => s.c * s.lins.reduce((acc, l) => acc * (x - l.root) ** l.mult, 1) * (s.quad ? x * x + s.quad : 1)
  return v(f.num) / v(f.den)
}

// ---------------------------------------------------------------- Lücken, Pole, Nullstellen

// Stelle, an der der Nenner 0 ist: hebbar (der Faktor kürzt sich ganz weg) oder Pol mit Ordnung (Hochzahl, die im Nenner übrig
// bleibt); numMult und denMult: wie oft (x − a) vor dem Kürzen oben und unten steht
export type Gap = { readonly at: number; readonly kind: 'hebbar' | 'pol'; readonly order: number; readonly numMult: number; readonly denMult: number }
export type Zero = { readonly at: number; readonly order: number }
export type Analysis = {
  readonly gaps: readonly Gap[]
  readonly zeros: readonly Zero[]
  // vollständig gekürzt (Faktoren, die oben und unten stehen, so oft wie möglich weg)
  readonly reduced: RationalFn
  // Nullstellen des Zählers, die auch Nullstellen des Nenners sind
  readonly common: readonly number[]
}

export function analyze(f: RationalFn): Analysis {
  const gaps: Gap[] = rootsOf(f.den).map((a) => {
    const n = multOf(f.den, a)
    const m = multOf(f.num, a)
    return m >= n ? { at: a, kind: 'hebbar', order: 0, numMult: m, denMult: n } : { at: a, kind: 'pol', order: n - m, numMult: m, denMult: n }
  })
  const zeros = rootsOf(f.num)
    .filter((a) => multOf(f.den, a) === 0)
    .map((a) => ({ at: a, order: multOf(f.num, a) }))
  const cut = (s: Side, other: Side): Lin[] => s.lins.map((l) => ({ root: l.root, mult: l.mult - Math.min(l.mult, multOf(other, l.root)) })).filter((l) => l.mult > 0)
  const reduced: RationalFn = { num: { ...f.num, lins: cut(f.num, f.den) }, den: { ...f.den, lins: cut(f.den, f.num) } }
  return { gaps, zeros, reduced, common: rootsOf(f.num).filter((a) => multOf(f.den, a) > 0) }
}

// Wert der gekürzten Form an der Stelle a (an einer hebbaren Lücke: der Grenzwert); null, wenn der Nenner dort 0 bleibt
export function reducedValue(f: RationalFn, a: number): Rational | null {
  const { reduced } = analyze(f)
  const d = polyAt(sidePoly(reduced.den), rat(a))
  return isZero(d) ? null : ratDiv(polyAt(sidePoly(reduced.num), rat(a)), d)
}

// ---------------------------------------------------------------- Schreibweisen

// Ein Faktor, wie er dasteht: Linearfaktor (k·(x − a))^m (k = 1 normal, −1 als (a − x), sonst ausmultipliziert wie 2x − 6), ein
// Faktor x² + q oder ein ausmultipliziertes Stück k · Π (x − a)^m · (x² + q) (Terme absteigend oder aufsteigend)
export type Piece =
  | { readonly kind: 'lin'; readonly root: number; readonly mult: number; readonly k: number }
  | { readonly kind: 'quad'; readonly q: number }
  | { readonly kind: 'expanded'; readonly k: number; readonly lins: readonly Lin[]; readonly quad?: number; readonly order: 'desc' | 'asc' }
export type Writing = { readonly c: number; readonly pieces: readonly Piece[] }

export function piecePoly(p: Piece): Poly {
  if (p.kind === 'lin') return powPoly(poly(-p.k * p.root, p.k), p.mult)
  if (p.kind === 'quad') return poly(p.q, 0, 1)
  return polyScale(polyMul(linsPoly(p.lins), p.quad ? poly(p.quad, 0, 1) : poly(1)), rat(p.k))
}
export const writingPoly = (w: Writing): Poly => w.pieces.reduce((acc, p) => polyMul(acc, piecePoly(p)), poly(w.c))

const intOf = (r: Rational): number => Number(r.n / r.d)

// Polynom mit ganzen Zahlen als LaTeX: „2x^{3} - x + 5“ bzw. aufsteigend „6 + x - x^{2}“
export function polyLatex(p: Poly, order: 'desc' | 'asc' = 'desc'): string {
  const ks = p.map((_, k) => k).filter((k) => !isZero(p[k]))
  if (ks.length === 0) return '0'
  if (order === 'desc') ks.reverse()
  return ks
    .map((k, i) => {
      const c = intOf(p[k])
      const a = Math.abs(c)
      const body = k === 0 ? `${a}` : `${a === 1 ? '' : a}x${k > 1 ? `^{${k}}` : ''}`
      return i === 0 ? `${c < 0 ? '-' : ''}${body}` : ` ${c < 0 ? '-' : '+'} ${body}`
    })
    .join('')
}

const isMonomial = (p: Piece) => p.kind === 'lin' && p.root === 0 && p.k === 1

function pieceLatex(p: Piece, alone: boolean): string {
  if (isMonomial(p)) return p.kind === 'lin' && p.mult > 1 ? `x^{${p.mult}}` : 'x'
  const inner = p.kind === 'lin' ? polyLatex(poly(-p.k * p.root, p.k), p.k === -1 ? 'asc' : 'desc') : p.kind === 'quad' ? polyLatex(piecePoly(p)) : polyLatex(piecePoly(p), p.order)
  const power = p.kind === 'lin' && p.mult > 1 ? `^{${p.mult}}` : ''
  return alone && !power ? inner : `(${inner})${power}`
}

export function writingLatex(w: Writing): string {
  if (w.pieces.length === 0) return `${w.c}`
  const alone = w.pieces.length === 1 && w.c === 1
  const prefix = w.c === 1 ? '' : w.c === -1 ? '-' : `${w.c}`
  return prefix + w.pieces.map((p) => pieceLatex(p, alone)).join('')
}

// zerlegt: Zahl, x^k, Linearfaktoren aufsteigend, x² + q zuletzt
export function canonical(s: Side): Writing {
  const zero = s.lins.filter((l) => l.root === 0)
  const others = s.lins.filter((l) => l.root !== 0).sort((a, b) => a.root - b.root)
  const pieces: Piece[] = [...zero, ...others].map((l) => ({ kind: 'lin', root: l.root, mult: l.mult, k: 1 }))
  if (s.quad) pieces.push({ kind: 'quad', q: s.quad })
  return { c: s.c, pieces }
}

// Muss man ein Stück noch zerlegen? (ausmultipliziert mit einer Nullstelle; x² + q allein hat keine)
export const needsFactoring = (w: Writing): boolean => w.pieces.some((p) => p.kind === 'expanded' && p.lins.length > 0)

// ganz ausmultipliziert, die Zahl mit hinein
export function expanded(s: Side, order: 'desc' | 'asc' = 'desc'): Writing {
  if (sideDeg(s) === 0) return { c: s.c, pieces: [] }
  return { c: 1, pieces: [{ kind: 'expanded', k: s.c, lins: s.lins, quad: s.quad, order }] }
}

// Zahl vor der Klammer, Rest ausmultipliziert: „2(x^{2} - 4)“
export const outC = (s: Side, order: 'desc' | 'asc' = 'desc'): Writing => ({ c: s.c, pieces: [{ kind: 'expanded', k: 1, lins: s.lins, quad: s.quad, order }] })

// x^r vor der Klammer (Zahl auch), Rest ausmultipliziert: „x(x^{2} - 4)“; null ohne Nullstelle 0
export function xOut(s: Side, order: 'desc' | 'asc' = 'desc'): Writing | null {
  const r = multOf(s, 0)
  const rest = s.lins.filter((l) => l.root !== 0)
  if (r === 0 || (rest.length === 0 && !s.quad)) return null
  return { c: s.c, pieces: [{ kind: 'lin', root: 0, mult: r, k: 1 }, { kind: 'expanded', k: 1, lins: rest, quad: s.quad, order }] }
}

// ein Linearfaktor vorn, der Rest ausmultipliziert: „(x + 1)(x^{2} - x - 6)“
export function split(s: Side, root: number, order: 'desc' | 'asc' = 'desc'): Writing | null {
  const l = s.lins.find((v) => v.root === root)
  if (!l || root === 0) return null
  const rest = s.lins.map((v) => (v.root === root ? { root, mult: v.mult - 1 } : v)).filter((v) => v.mult > 0)
  if (rest.reduce((d, v) => d + v.mult, 0) + (s.quad ? 2 : 0) < 2) return null
  return { c: s.c, pieces: [{ kind: 'lin', root, mult: 1, k: 1 }, { kind: 'expanded', k: 1, lins: rest, quad: s.quad, order }] }
}

// Zerlegt, aber ein Faktor anders geschrieben: mit der Zahl ausmultipliziert (2x − 6) bzw. als (a − x) mit dem Minus der Zahl;
// null, wenn das nicht geht
export function scaledAt(s: Side, root: number): Writing | null {
  const base = canonical(s)
  const l = s.lins.find((v) => v.root === root)
  if (!l || root === 0 || l.mult !== 1 || Math.abs(s.c) < 2) return null
  return { c: 1, pieces: base.pieces.map((p) => (p.kind === 'lin' && p.root === root ? { ...p, k: s.c } : p)) }
}
export function flippedAt(s: Side, root: number): Writing | null {
  const base = canonical(s)
  const l = s.lins.find((v) => v.root === root)
  if (!l || root === 0) return null
  const c = s.c * (l.mult % 2 === 1 ? -1 : 1)
  // nie zwei Minus („-(2 - x)“): Bei ungerader Hochzahl nimmt (a − x) das Minus der Zahl mit
  if (l.mult % 2 === 1 && s.c > 0) return null
  return { c, pieces: base.pieces.map((p) => (p.kind === 'lin' && p.root === root ? { ...p, k: -1 } : p)) }
}

// ---------------------------------------------------------------- Zahlen und Mengen als LaTeX

export function ratLatex(v: Rational): string {
  const a = ratSign(v) < 0 ? ratNeg(v) : v
  const body = a.d === 1n ? `${a.n}` : `\\frac{${a.n}}{${a.d}}`
  return ratSign(v) < 0 ? `-${body}` : body
}

// ℝ ohne die Stellen: „\mathbb{R} \setminus \left\{-2, 3\right\}“
export function domainLatex(excluded: readonly number[]): string {
  const xs = [...new Set(excluded)].sort((a, b) => a - b)
  return xs.length === 0 ? '\\mathbb{R}' : `\\mathbb{R} \\setminus \\left\\{${xs.join(', ')}\\right\\}`
}

// Bruch aus zwei Schreibweisen; Nenner 1 fällt weg, ein Minus im Zähler mit Zahl −1 kommt vor den Bruch
export function fracLatex(num: Writing, den: Writing): string {
  if (den.pieces.length === 0 && den.c === 1) return writingLatex(num)
  if (num.c === -1 && num.pieces.length > 0) return `-\\frac{${writingLatex({ ...num, c: 1 })}}{${writingLatex(den)}}`
  return `\\frac{${writingLatex(num)}}{${writingLatex(den)}}`
}
