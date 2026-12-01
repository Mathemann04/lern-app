import { type Rational, isZero, rat, ratDiv, ratMul, ratNeg, ratSub, ratToNumber } from '../rational.ts'
import type { Pt } from './planar.ts'

// Statische und kinematische Bestimmtheit ebener Tragwerke (M11 Schritt 3a, docs/MECHANIK.md „Statische Bestimmtheit“).
// Ein Tragwerk besteht aus starren Teilen (je eine Liste von Stäben), Lagern an einem Teil und Verbindungen zwischen zwei
// Teilen (Gelenk: zwei Kräfte; Pendelstab, etwa ein Zugband: eine Kraft längs des Stabs). Abzählen: f = 3n − a − z. Sicher
// entscheidet das Gleichgewicht als Gleichungssystem: Die Matrix A (3n Gleichungen, eine Spalte je Lager- oder Zwischenreaktion)
// hat genau dann vollen Rang 3n, wenn sich nichts bewegen kann. Alles exakt mit Brüchen (Koordinaten in Vielfachen von 1/4 m,
// Richtungen ganzzahlig), darum ohne Rundungsfehler an den Ausnahmefällen.
// Bewegung („So wackelt es“): Eine Lösung q von Aᵀq = 0 sagt je Teil eine kleine Starrkörperbewegung (u, v, w): Der Punkt p
// des Teils verschiebt sich um (u − w·p_y, v + w·p_x). Aᵀq = 0 heißt: In Richtung jeder Lager- und Zwischenreaktion bewegt sich
// nichts (bzw. beide Teile einer Verbindung gleich). Gibt es so ein q ≠ 0, ist das Tragwerk beweglich.

// Richtung mit ganzzahligen Anteilen, z. B. (0, 1) senkrecht nach oben oder (3, 4)
export type Vec = { readonly x: number; readonly y: number }

export type KSupport =
  | { readonly kind: 'fest'; readonly part: number; readonly at: Pt }
  // normal: Richtung der Lagerkraft (senkrecht zur Gleitfläche, auf das Teil zu)
  | { readonly kind: 'los'; readonly part: number; readonly at: Pt; readonly normal: Vec }
  | { readonly kind: 'einspannung'; readonly part: number; readonly at: Pt; readonly wall: 'left' | 'right' | 'down' }
  // anchor: anderes Ende (Gelenk am Boden bzw. Aufhängung an der Decke)
  | { readonly kind: 'pendel' | 'seil'; readonly part: number; readonly at: Pt; readonly anchor: Pt }

export type KLink =
  | { readonly kind: 'gelenk'; readonly at: Pt; readonly parts: readonly [number, number] }
  // Pendelstab zwischen zwei Teilen: a am ersten, b am zweiten Teil
  | { readonly kind: 'stab'; readonly a: Pt; readonly b: Pt; readonly parts: readonly [number, number] }

export type KStructure = {
  readonly parts: readonly (readonly (readonly [Pt, Pt])[])[]
  readonly supports: readonly KSupport[]
  readonly links: readonly KLink[]
}

export const supportValence = (s: KSupport) => (s.kind === 'fest' ? 2 : s.kind === 'einspannung' ? 3 : 1)
export const linkValence = (l: KLink) => (l.kind === 'gelenk' ? 2 : 1)

// Bewegung eines Teils (linear, Vielfaches beliebig): Verschiebung (u, v) des Ursprungs und Drehung w gegen den Uhrzeigersinn
export type Motion = { readonly u: number; readonly v: number; readonly w: number }

export type Analysis = {
  readonly n: number
  readonly a: number
  readonly z: number
  // Abzählkriterium f = 3n − a − z
  readonly f: number
  // Rang der Gleichgewichtsmatrix
  readonly rank: number
  // Zahl der möglichen Bewegungen (3n − Rang) und der überzähligen Reaktionen (a + z − Rang)
  readonly mobility: number
  readonly redundancy: number
  // eine mögliche Bewegung je Teil (nur wenn beweglich); bei mehreren die erste der Basis
  readonly mode: readonly Motion[] | null
}

// Koordinate als Bruch (Vielfache von 1/4 m)
const R = (v: number): Rational => {
  const q = Math.round(v * 4)
  if (Math.abs(q - v * 4) > 1e-9) throw new Error(`Koordinate ${v} ist kein Vielfaches von 1/4`)
  return rat(q, 4)
}
const I = (v: number): Rational => {
  if (!Number.isInteger(v)) throw new Error(`Richtung ${v} ist nicht ganzzahlig`)
  return rat(v)
}

// Spalte der Matrix A für eine Kraft mit Richtung d im Punkt p am Teil part (sign: Gegenkraft am anderen Teil einer Verbindung)
function forceColumn(cols: number, part: number, p: Pt, d: { readonly x: Rational; readonly y: Rational }, out: Rational[], sign: 1 | -1) {
  const s = (r: Rational) => (sign === 1 ? r : ratNeg(r))
  out[3 * part] = s(d.x)
  out[3 * part + 1] = s(d.y)
  // Moment um den Ursprung: p_x·d_y − p_y·d_x
  out[3 * part + 2] = s(ratSub(ratMul(R(p.x), d.y), ratMul(R(p.y), d.x)))
  if (out.length !== cols) throw new Error('Spaltenlänge')
}

const AXES = [
  { x: rat(1), y: rat(0) },
  { x: rat(0), y: rat(1) },
] as const

// Spalten der Gleichgewichtsmatrix: je Lagerreaktion und Zwischenreaktion eine (Länge 3n)
export function equilibriumColumns(s: KStructure): Rational[][] {
  const cols = 3 * s.parts.length
  const blank = () => Array.from({ length: cols }, () => rat(0))
  const out: Rational[][] = []
  for (const sup of s.supports) {
    if (sup.kind === 'fest' || sup.kind === 'einspannung')
      for (const d of AXES) {
        const c = blank()
        forceColumn(cols, sup.part, sup.at, d, c, 1)
        out.push(c)
      }
    if (sup.kind === 'einspannung') {
      const c = blank()
      c[3 * sup.part + 2] = rat(1)
      out.push(c)
    }
    if (sup.kind === 'los') {
      const c = blank()
      forceColumn(cols, sup.part, sup.at, { x: I(sup.normal.x), y: I(sup.normal.y) }, c, 1)
      out.push(c)
    }
    if (sup.kind === 'pendel' || sup.kind === 'seil') {
      const c = blank()
      forceColumn(cols, sup.part, sup.at, { x: ratSub(R(sup.anchor.x), R(sup.at.x)), y: ratSub(R(sup.anchor.y), R(sup.at.y)) }, c, 1)
      out.push(c)
    }
  }
  for (const l of s.links) {
    const [i, j] = l.parts
    if (l.kind === 'gelenk')
      for (const d of AXES) {
        const c = blank()
        forceColumn(cols, i, l.at, d, c, 1)
        const g = blank()
        forceColumn(cols, j, l.at, d, g, -1)
        out.push(c.map((v, k) => (isZero(v) ? g[k] : v)))
      }
    else {
      const d = { x: ratSub(R(l.b.x), R(l.a.x)), y: ratSub(R(l.b.y), R(l.a.y)) }
      const c = blank()
      // Zug: zieht das erste Teil in a zum zweiten hin, das zweite in b zum ersten
      forceColumn(cols, i, l.a, d, c, 1)
      const g = blank()
      forceColumn(cols, j, l.b, d, g, -1)
      out.push(c.map((v, k) => (isZero(v) ? g[k] : v)))
    }
  }
  return out
}

// Gauß-Jordan mit Brüchen: Zeilen in reduzierter Stufenform und die Spalten der Pivots
export function rref(rows: readonly (readonly Rational[])[], width: number): { readonly rows: Rational[][]; readonly pivots: number[] } {
  const m = rows.map((r) => [...r])
  const pivots: number[] = []
  let r = 0
  for (let c = 0; c < width && r < m.length; c++) {
    let p = r
    while (p < m.length && isZero(m[p][c])) p++
    if (p === m.length) continue
    ;[m[r], m[p]] = [m[p], m[r]]
    const lead = m[r][c]
    m[r] = m[r].map((x) => ratDiv(x, lead))
    for (let i = 0; i < m.length; i++) {
      if (i === r || isZero(m[i][c])) continue
      const k = m[i][c]
      m[i] = m[i].map((x, j) => ratSub(x, ratMul(k, m[r][j])))
    }
    pivots.push(c)
    r++
  }
  return { rows: m.slice(0, r), pivots }
}

// Basis der Lösungen von M x = 0 (M mit Zeilen der Länge width)
export function nullSpace(rows: readonly (readonly Rational[])[], width: number): Rational[][] {
  const { rows: red, pivots } = rref(rows, width)
  const free = Array.from({ length: width }, (_, k) => k).filter((k) => !pivots.includes(k))
  return free.map((fc) => {
    const x = Array.from({ length: width }, () => rat(0))
    x[fc] = rat(1)
    pivots.forEach((pc, i) => {
      x[pc] = ratNeg(red[i][fc])
    })
    return x
  })
}

export function analyze(s: KStructure): Analysis {
  const n = s.parts.length
  const a = s.supports.reduce((sum, x) => sum + supportValence(x), 0)
  const z = s.links.reduce((sum, x) => sum + linkValence(x), 0)
  // Zeilen von Aᵀ: je Reaktion eine Zeile der Länge 3n
  const cols = equilibriumColumns(s)
  const { pivots } = rref(cols, 3 * n)
  const rank = pivots.length
  const basis = rank < 3 * n ? nullSpace(cols, 3 * n) : []
  const mode =
    basis.length > 0
      ? Array.from({ length: n }, (_, i) => ({ u: ratToNumber(basis[0][3 * i]), v: ratToNumber(basis[0][3 * i + 1]), w: ratToNumber(basis[0][3 * i + 2]) }))
      : null
  return { n, a, z, f: 3 * n - a - z, rank, mobility: 3 * n - rank, redundancy: a + z - rank, mode }
}

// Verschiebung des Punkts p eines Teils mit der Bewegung m
export const moveOf = (m: Motion, p: Pt): Pt => ({ x: m.u - m.w * p.y, y: m.v + m.w * p.x })

// Drehpunkt (Pol) eines Teils, das sich dreht; null bei reiner Verschiebung
export const poleOf = (m: Motion): Pt | null => (Math.abs(m.w) < 1e-12 ? null : { x: -m.v / m.w, y: m.u / m.w })

const moving = (m: Motion) => Math.abs(m.u) > 1e-12 || Math.abs(m.v) > 1e-12 || Math.abs(m.w) > 1e-12

// Art der Bewegung, wie die Aufgaben sie nennen: Ein Teil: alle Lagerkräfte parallel (es verschiebt sich) oder alle
// Wirkungslinien durch einen Punkt (es dreht sich um ihn). Mehrere Teile: Nur ein Teil bewegt sich und dreht sich um sein
// Gelenk (es ist nicht gehalten) oder mehrere bewegen sich, und ihre Drehpunkte und die Gelenke zwischen ihnen liegen auf einer
// Geraden (beweglich im Kleinen). Sonst „andere“ (die Aufgaben nehmen so ein Tragwerk nicht)
export type MechanismKind = 'parallel' | 'punkt' | 'teil' | 'gerade' | 'andere'

const near = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9
const collinear = (pts: readonly Pt[]) =>
  pts.length < 3 || pts.slice(2).every((p) => Math.abs((pts[1].x - pts[0].x) * (p.y - pts[0].y) - (pts[1].y - pts[0].y) * (p.x - pts[0].x)) < 1e-9)

export function mechanismKind(s: KStructure, an: Analysis): MechanismKind {
  if (!an.mode || an.mobility !== 1) return 'andere'
  if (s.parts.length === 1) return poleOf(an.mode[0]) === null ? 'parallel' : 'punkt'
  const movers = an.mode.map((m, i) => (moving(m) ? i : -1)).filter((i) => i >= 0)
  const poles = movers.map((i) => poleOf(an.mode![i]))
  if (poles.some((p) => p === null)) return 'andere'
  if (movers.length === 1) {
    const pole = poles[0]!
    const hinge = s.links.find((l) => l.kind === 'gelenk' && l.parts.includes(movers[0]) && near(l.at, pole))
    return hinge ? 'teil' : 'andere'
  }
  const inner = s.links.filter((l) => l.kind === 'gelenk' && movers.includes(l.parts[0]) && movers.includes(l.parts[1])).map((l) => (l.kind === 'gelenk' ? l.at : l.a))
  return collinear([...poles.map((p) => p!), ...inner]) ? 'gerade' : 'andere'
}
