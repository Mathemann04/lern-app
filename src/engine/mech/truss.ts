import { type Surd, sqrtRat, surdLatex, surdValue } from '../linalg/vec.ts'
import { type Rational, ZERO, isZero, rat, ratAdd, ratDiv, ratMul, ratNeg, ratSign, ratSub, ratToNumber } from '../rational.ts'
import { nullSpace, rref } from './kinematics.ts'
import { numTex } from './model.ts'
import type { Pt } from './planar.ts'

// Rechenkern der Fachwerke (M11 Schritt 5a, docs/PLAN-M11.md, docs/MECHANIK.md). Alles exakt: Statt der Stabkraft S ist die
// Unbekannte t = S/L (L Länge des Stabs). In den Knotengleichungen steht dann t · (Δx, Δy) mit Brüchen statt Wurzeln, und
// S = t · L ist eine Zahl mal Wurzel. Zug ist positiv: Der Stab zieht beide Knoten zu sich. Koordinaten in m, Vielfache von
// 1/4. Ob ein Fachwerk bestimmt ist, sagt der Rang des Gleichungssystems, nie die Vorlage.

export type TrussRod = readonly [number, number]
// out: wohin das Lager vom Knoten aus zeigt (unten: Boden, links: Wand). Ein Loslager hält quer zu seiner Gleitfläche, also
// gegen out
export type Side = 'down' | 'left' | 'right'
export type TrussSupport = { readonly kind: 'fest' | 'los'; readonly node: number; readonly out: Side; readonly name: string }
// Last an einem Knoten: Anteile in kN (ganze oder halbe Zahlen) bzw. Vielfache von F
export type TrussLoad = { readonly node: number; readonly fx: Rational; readonly fy: Rational }

export type Truss = {
  readonly nodes: readonly Pt[]
  readonly rods: readonly TrussRod[]
  readonly supports: readonly TrussSupport[]
}

export const valence = (s: TrussSupport) => (s.kind === 'fest' ? 2 : 1)
export const reactionsOf = (t: Truss) => t.supports.reduce((n, s) => n + valence(s), 0)

const R = (v: number): Rational => {
  const q = Math.round(v * 4)
  if (Math.abs(q - v * 4) > 1e-9) throw new Error(`Koordinate ${v} ist kein Vielfaches von 1/4`)
  return rat(q, 4)
}

// Lagerkräfte in der Reihenfolge der Lager: Festlager x und y, Loslager in die Richtung ins Fachwerk. Positiv heißt: in
// positiver Achsrichtung (auch beim Loslager)
export type Reaction = { readonly name: string; readonly node: number; readonly axis: 'x' | 'y' }
export const reactionList = (t: Truss): Reaction[] =>
  t.supports.flatMap((s): Reaction[] =>
    s.kind === 'fest'
      ? [
          { name: `F_{${s.name}x}`, node: s.node, axis: 'x' },
          { name: `F_{${s.name}y}`, node: s.node, axis: 'y' },
        ]
      : [{ name: `F_${s.name}`, node: s.node, axis: s.out === 'down' ? 'y' : 'x' }],
  )

// Spalten der Gleichgewichtsmatrix (je Stab t, dann je Lagerkraft), Zeilen x und y je Knoten
function columns(t: Truss): Rational[][] {
  const rows = 2 * t.nodes.length
  const blank = () => Array.from({ length: rows }, () => ZERO)
  const out: Rational[][] = []
  for (const [a, b] of t.rods) {
    const c = blank()
    const dx = ratSub(R(t.nodes[b].x), R(t.nodes[a].x))
    const dy = ratSub(R(t.nodes[b].y), R(t.nodes[a].y))
    c[2 * a] = dx
    c[2 * a + 1] = dy
    c[2 * b] = ratNeg(dx)
    c[2 * b + 1] = ratNeg(dy)
    out.push(c)
  }
  for (const r of reactionList(t)) {
    const c = blank()
    c[2 * r.node + (r.axis === 'x' ? 0 : 1)] = rat(1)
    out.push(c)
  }
  return out
}

export type TrussCount = {
  readonly k: number
  readonly s: number
  readonly a: number
  // f = 2k − s − a
  readonly f: number
  readonly rank: number
  // Zahl der möglichen Bewegungen und der überzähligen Unbekannten
  readonly mobility: number
  readonly redundancy: number
  // eine mögliche Bewegung: je Knoten Verschiebung (nicht normiert)
  readonly mode: readonly Pt[] | null
}

export function countTruss(t: Truss): TrussCount {
  const k = t.nodes.length
  const s = t.rods.length
  const a = reactionsOf(t)
  const cols = columns(t)
  const { pivots } = rref(cols, 2 * k)
  const rank = pivots.length
  const basis = rank < 2 * k ? nullSpace(cols, 2 * k) : []
  const mode = basis.length > 0 ? t.nodes.map((_, i) => ({ x: ratToNumber(basis[0][2 * i]), y: ratToNumber(basis[0][2 * i + 1]) })) : null
  return { k, s, a, f: 2 * k - s - a, rank, mobility: 2 * k - rank, redundancy: s + a - rank, mode }
}

// Stabkraft bzw. Lagerkraft als Zahl mal Wurzel
export type Force = Surd

export type TrussSolution = {
  readonly rods: readonly Force[]
  readonly reactions: readonly Rational[]
  // Summe der äußeren Kräfte (Lasten und Lagerkräfte) je Knoten
  readonly external: readonly { readonly x: Rational; readonly y: Rational }[]
}

export const rodVector = (t: Truss, rod: number, from: number): { readonly dx: Rational; readonly dy: Rational } => {
  const [a, b] = t.rods[rod]
  const to = from === a ? b : a
  return { dx: ratSub(R(t.nodes[to].x), R(t.nodes[from].x)), dy: ratSub(R(t.nodes[to].y), R(t.nodes[from].y)) }
}

export const rodLength = (t: Truss, rod: number): Surd => {
  const { dx, dy } = rodVector(t, rod, t.rods[rod][0])
  return sqrtRat(ratAdd(ratMul(dx, dx), ratMul(dy, dy)))
}

// null, wenn das Fachwerk nicht bestimmt ist
export function solveTruss(t: Truss, loads: readonly TrussLoad[]): TrussSolution | null {
  const rows = 2 * t.nodes.length
  const cols = columns(t)
  if (cols.length !== rows) return null
  const rhs = Array.from({ length: rows }, () => ZERO)
  for (const l of loads) {
    rhs[2 * l.node] = ratSub(rhs[2 * l.node], l.fx)
    rhs[2 * l.node + 1] = ratSub(rhs[2 * l.node + 1], l.fy)
  }
  const m = Array.from({ length: rows }, (_, i) => [...cols.map((c) => c[i]), rhs[i]])
  const { rows: red, pivots } = rref(m, rows)
  if (pivots.length < rows) return null
  const x = red.map((r) => r[rows])
  const s = t.rods.length
  const rods = t.rods.map((_, i): Force => {
    const L = rodLength(t, i)
    return { coef: ratMul(x[i], L.coef), rad: isZero(x[i]) ? 1n : L.rad }
  })
  const reactions = x.slice(s)
  const external = t.nodes.map(() => ({ x: ZERO, y: ZERO }))
  for (const l of loads) external[l.node] = { x: ratAdd(external[l.node].x, l.fx), y: ratAdd(external[l.node].y, l.fy) }
  reactionList(t).forEach((r, i) => {
    external[r.node] = { ...external[r.node], [r.axis]: ratAdd(external[r.node][r.axis], reactions[i]) }
  })
  return { rods, reactions, external }
}

export const isZeroForce = (f: Force) => isZero(f.coef)
export const forceValue = surdValue
export const signOf = (f: Force) => ratSign(f.coef)

// ---------------------------------------------------------------- Nullstab-Regeln

// Regel 1: unbelasteter Knoten mit zwei Stäben, nicht in einer Linie; 2: Knoten mit zwei Stäben, äußere Kraft längs des einen;
// 3: unbelasteter Knoten mit drei Stäben, zwei in einer Linie
export type ZeroRule = 1 | 2 | 3
export type ZeroFind = { readonly rod: number; readonly rule: ZeroRule; readonly node: number; readonly round: number }

export const rodsAt = (t: Truss, node: number): number[] => t.rods.flatMap(([a, b], i) => (a === node || b === node ? [i] : []))
export const otherEnd = (t: Truss, rod: number, node: number) => (t.rods[rod][0] === node ? t.rods[rod][1] : t.rods[rod][0])

const crossOf = (u: { dx: Rational; dy: Rational }, v: { dx: Rational; dy: Rational }) => ratSub(ratMul(u.dx, v.dy), ratMul(u.dy, v.dx))
export const inLine = (t: Truss, node: number, r1: number, r2: number) => isZero(crossOf(rodVector(t, r1, node), rodVector(t, r2, node)))

export const isSupported = (t: Truss, node: number) => t.supports.some((s) => s.node === node)

// Welche Regel greift an diesem Knoten, wenn nur noch die Stäbe active da sind?
export function ruleAt(t: Truss, sol: TrussSolution, loads: readonly TrussLoad[], node: number, active: ReadonlySet<number>): { readonly rule: ZeroRule; readonly rods: readonly number[] } | null {
  const rods = rodsAt(t, node).filter((r) => active.has(r))
  const loaded = loads.some((l) => l.node === node)
  const free = !loaded && !isSupported(t, node)
  if (free) {
    if (rods.length === 2 && !inLine(t, node, rods[0], rods[1])) return { rule: 1, rods }
    if (rods.length === 3) {
      for (let i = 0; i < 3; i++) {
        const [p, q] = rods.filter((_, j) => j !== i)
        if (inLine(t, node, p, q) && !inLine(t, node, p, rods[i])) return { rule: 3, rods: [rods[i]] }
      }
    }
    return null
  }
  if (rods.length === 2 && !inLine(t, node, rods[0], rods[1])) {
    const e = sol.external[node]
    if (isZero(e.x) && isZero(e.y)) return null
    for (const i of [0, 1]) {
      const along = rodVector(t, rods[i], node)
      if (isZero(ratSub(ratMul(along.dx, e.y), ratMul(along.dy, e.x)))) return { rule: 2, rods: [rods[1 - i]] }
    }
  }
  return null
}

// Alle Nullstäbe, die die Regeln finden, Runde für Runde (die einer Runde denkt man sich weg, dann greifen neue Regeln)
export function findZeroRods(t: Truss, sol: TrussSolution, loads: readonly TrussLoad[]): ZeroFind[] {
  const active = new Set(t.rods.map((_, i) => i))
  const found: ZeroFind[] = []
  for (let round = 1; ; round++) {
    const now: ZeroFind[] = []
    for (let n = 0; n < t.nodes.length; n++) {
      const hit = ruleAt(t, sol, loads, n, active)
      if (hit) for (const rod of hit.rods) if (!now.some((f) => f.rod === rod)) now.push({ rod, rule: hit.rule, node: n, round })
    }
    if (now.length === 0) return found
    for (const f of now) active.delete(f.rod)
    found.push(...now)
  }
}

export const zeroRods = (sol: TrussSolution): number[] => sol.rods.flatMap((f, i) => (isZeroForce(f) ? [i] : []))

// Finden die Regeln genau die Nullstäbe der Rechnung? (Zufällige Nullstäbe, etwa durch Symmetrie, sieht man nicht)
export const rulesFindAll = (sol: TrussSolution, found: readonly ZeroFind[]) => {
  const a = zeroRods(sol)
  return a.length === found.length && found.every((f) => a.includes(f.rod))
}

// ---------------------------------------------------------------- Knotenpunktverfahren

// Anteil einer Stabrichtung: p/N mit N² = p² + q² (Steigungsdreieck gekürzt), als LaTeX und Zahl
export type Share = { readonly sign: -1 | 0 | 1; readonly tex: string; readonly value: number }

function primitive(dx: Rational, dy: Rational): [bigint, bigint] {
  const d = dx.d * dy.d
  let p = (dx.n * d) / dx.d
  let q = (dy.n * d) / dy.d
  const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b))
  const g = gcd(p, q)
  p /= g
  q /= g
  return [p, q]
}

// Steigungsdreieck des Stabs vom Knoten aus: waagrecht h, senkrecht v (mit Vorzeichen), schräge Seite als LaTeX
export function slopeOf(t: Truss, rod: number, from: number): { readonly h: number; readonly v: number; readonly hyp: string; readonly hypValue: number } {
  const { dx, dy } = rodVector(t, rod, from)
  const [p, q] = primitive(dx, dy)
  const L = sqrtRat(rat(p * p + q * q))
  return { h: Number(p), v: Number(q), hyp: surdLatex(L), hypValue: surdValue(L) }
}

export function shareOf(t: Truss, rod: number, from: number, axis: 'x' | 'y'): Share {
  const s = slopeOf(t, rod, from)
  const c = axis === 'x' ? s.h : s.v
  const sign = (Math.sign(c) || 0) as -1 | 0 | 1
  const other = axis === 'x' ? s.v : s.h
  if (c === 0) return { sign: 0, tex: '', value: 0 }
  if (other === 0) return { sign, tex: '', value: sign }
  return { sign, tex: String.raw`\tfrac{${Math.abs(c)}}{${s.hyp}}`, value: c / s.hypValue }
}

// Ein Knoten lässt sich auflösen, wenn höchstens zwei Stabkräfte unbekannt sind und eine der beiden Gleichungen nur eine davon
// enthält (so rechnet man ohne Gleichungssystem). Liefert die Reihenfolge: [Achse, Stab]
export type NodePlan = { readonly node: number; readonly steps: readonly { readonly axis: 'x' | 'y'; readonly rod: number }[] }

export function planNode(t: Truss, node: number, known: ReadonlySet<number>): NodePlan | null {
  const open = rodsAt(t, node).filter((r) => !known.has(r))
  if (open.length === 0 || open.length > 2) return null
  const has = (rod: number, axis: 'x' | 'y') => shareOf(t, rod, node, axis).sign !== 0
  if (open.length === 1) {
    const axis = has(open[0], 'y') ? 'y' : 'x'
    return { node, steps: [{ axis, rod: open[0] }] }
  }
  for (const axis of ['y', 'x'] as const) {
    const inEq = open.filter((r) => has(r, axis))
    if (inEq.length !== 1) continue
    const second = open.find((r) => r !== inEq[0])!
    const other = axis === 'y' ? 'x' : 'y'
    if (!has(second, other)) continue
    return { node, steps: [{ axis, rod: inEq[0] }, { axis: other, rod: second }] }
  }
  return null
}

// Anzeige einer Stabkraft: in kN exakt als Dezimalzahl, wenn sie aufgeht, sonst auf zwei Stellen gerundet; mit Buchstaben (F)
// immer genau als Zahl mal Wurzel
const isDecimal = (r: Rational) => {
  let d = r.d
  while (d % 2n === 0n) d /= 2n
  while (d % 5n === 0n) d /= 5n
  return d === 1n && r.d <= 1000n
}
export const isExactDecimal = (f: Force) => (f.rad === 1n || isZero(f.coef)) && isDecimal(f.coef)
export const round2 = (v: number) => Math.round(v * 100 + (v < 0 ? -1e-7 : 1e-7)) / 100

export type TrussUnit = 'kN' | 'F'
export const ratForce = (r: Rational): Force => ({ coef: r, rad: 1n })

export function forceTex(f: Force, unit: TrussUnit): string {
  if (isZero(f.coef)) return '0'
  if (unit === 'kN') {
    const v = isExactDecimal(f) && f.coef.d <= 100n ? numTex(f.coef) : numTex(rat(Math.round(round2(surdValue(f)) * 100), 100))
    return String.raw`${v}\,\mathrm{kN}`
  }
  if (f.rad === 1n && f.coef.n === f.coef.d) return 'F'
  if (f.rad === 1n && f.coef.n === -f.coef.d) return '-F'
  return String.raw`${surdLatex(f)}\,F`
}

export const scaleForce = (f: Force, k: Rational): Force => ({ coef: ratMul(f.coef, k), rad: f.rad })
export const divForce = (a: Rational, b: Force): Force => {
  // a / (c·√r) = a/(c·r) · √r
  return { coef: ratDiv(a, ratMul(b.coef, rat(b.rad))), rad: b.rad }
}
