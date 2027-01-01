import type { Rng } from '../random/rng.ts'
import { type Rational, ONE, ZERO, isZero, rat, ratAdd, ratDiv, ratMul, ratNeg, ratSign, ratSub, ratToNumber } from '../rational.ts'
import { type Built, wobbleOf } from './bestimmtTasks.ts'
import { type KStructure, type KSupport, type MechanismKind, type Vec, analyze, mechanismKind, poleOf } from './kinematics.ts'
import { lenText } from './letters.ts'
import { type Pt, dec, polarAngle } from './planar.ts'
import type { PlanarFigure, PlanarLoad, PlanarReaction, PlanarSupport } from './planarFigure.ts'

// Ausnahmewinkel (M11 Schritt 3c-3, docs/PLAN-M11.md, docs/MECHANIK.md „Ausnahmewinkel“, nur im Lehrbuch): Ein Tragwerk mit f = 0
// hat eine Pendelstütze oder ein Loslager, deren Winkel φ frei ist. Das Gleichgewicht ist ein Gleichungssystem K·x = b; die
// Spalte der drehbaren Stütze enthält sin φ und cos φ, alle anderen sind Zahlen. Darum ist det K immer s·sin φ + c·cos φ (mal einer
// Hochzahl von a), und det K = 0 gibt tan φ₀ = −c/s: Bei φ₀ ist das Tragwerk beweglich, nahe dabei wird die Stützkraft sehr groß
// (F_B = Zahl/det). Hier stehen Gestalten, genaue Rechnung mit Brüchen und Bilder; die Schritte baut ausnahmeTasks.ts. Dass das
// Tragwerk bei φ₀ wirklich wackelt, prüft für jede Aufgabe der Rang aus kinematics.ts (dort hat die Stütze bei φ₀ ganzzahlige
// Anteile). Alle Koordinaten sind ganze Vielfache von a (1 im Bild).

export type AusnahmeKind = 'fest' | 'drei' | 'haengt' | 'gekoppelt'
// feste Lager: fest, einspannung, los (normal: auf das Tragwerk zu), pendel (anchor: anderes Ende)
export type FixedSupport = KSupport
// drehbare Stütze: pendel (φ gegen die Waagrechte, anderes Ende unten) oder los (Gleitfläche um φ geneigt). side: wohin sich die
// waagrechte Komponente der angesetzten Kraft richtet (Stütze zieht zum anderen Ende, Loslager drückt gegen das Tragwerk)
export type RotSupport = { readonly part: number; readonly at: Pt; readonly kind: 'pendel' | 'los'; readonly side: 1 | -1 }
export type ALoad =
  // k·F in Richtung (dx, dy)
  | { readonly kind: 'force'; readonly part: number; readonly at: Pt; readonly dx: -1 | 0 | 1; readonly dy: -1 | 0; readonly k: number }
  // q_0 auf einem waagrechten Stab
  | { readonly kind: 'line'; readonly part: number; readonly x1: number; readonly x2: number; readonly y: number }
type Seg = readonly [Pt, Pt]
export type Draft = {
  readonly kind: AusnahmeKind
  // mit Artikel im Nominativ: „der Winkel“
  readonly shape: string
  readonly parts: readonly (readonly Seg[])[]
  readonly hinge: Pt | null
  readonly fixed: readonly FixedSupport[]
  readonly rot: RotSupport
  readonly tag: string
}
export type Scene = Draft & {
  readonly load: ALoad
  // Namen wie in allen Aufgaben von links nach rechts
  readonly fixedNames: readonly string[]
  readonly rotName: string
  readonly mirrored: boolean
}

const P = (x: number, y: number): Pt => ({ x, y })
const same = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9
const R = (v: number) => rat(Math.round(v * 4), 4)

// ---------------------------------------------------------------- Ausdrücke k + s·sin φ + c·cos φ

export type Lin = { readonly k: Rational; readonly s: Rational; readonly c: Rational }
export const lin = (k: Rational, s: Rational = ZERO, c: Rational = ZERO): Lin => ({ k, s, c })
export const linAdd = (a: Lin, b: Lin): Lin => lin(ratAdd(a.k, b.k), ratAdd(a.s, b.s), ratAdd(a.c, b.c))
export const linScale = (a: Lin, f: Rational): Lin => lin(ratMul(a.k, f), ratMul(a.s, f), ratMul(a.c, f))
export const linIsZero = (a: Lin) => isZero(a.k) && isZero(a.s) && isZero(a.c)
export const isConst = (a: Lin) => isZero(a.s) && isZero(a.c)
const radOf = (deg: number) => (deg * Math.PI) / 180
export const linAt = (a: Lin, deg: number) => ratToNumber(a.k) + ratToNumber(a.s) * Math.sin(radOf(deg)) + ratToNumber(a.c) * Math.cos(radOf(deg))
// Produkt; mindestens ein Faktor ist eine Zahl (nur die Spalte der drehbaren Stütze enthält φ)
function linMul(a: Lin, b: Lin): Lin {
  if (isConst(a)) return linScale(b, a.k)
  if (isConst(b)) return linScale(a, b.k)
  throw new Error('Produkt zweier Ausdrücke mit φ')
}

// Anteile der angesetzten Einheitskraft der drehbaren Stütze
export const rotForce = (r: RotSupport): { readonly x: Lin; readonly y: Lin } =>
  r.kind === 'pendel' ? { x: lin(ZERO, ZERO, rat(r.side)), y: lin(ZERO, rat(-1)) } : { x: lin(ZERO, rat(r.side)), y: lin(ZERO, ZERO, ONE) }
export function rotDir(r: RotSupport, deg: number): Pt {
  const f = rotForce(r)
  return P(linAt(f.x, deg), linAt(f.y, deg))
}

// ---------------------------------------------------------------- Gleichungssystem

// Zeile: Kräftesumme am Körper oder Momente um einen Punkt (Faktor a); body: Teil oder das ganze Tragwerk
export type RowSpec = { readonly eq: 'x' } | { readonly eq: 'y' } | { readonly eq: 'm'; readonly about: Pt; readonly name: string }
export type SystemRow = RowSpec & { readonly body: number | 'ganz' }
// Spalte: Unbekannte mit Name und Richtung; rot: die drehbare Stütze
export type Column = { readonly name: string; readonly rot: boolean; readonly part: number; readonly at: Pt; readonly x: Lin; readonly y: Lin }
export type System = {
  readonly rows: readonly SystemRow[]
  readonly cols: readonly Column[]
  // Einträge ohne den Faktor a der Momentenzeilen
  readonly entries: readonly (readonly Lin[])[]
  // rechte Seite: Lasten mit umgekehrtem Vorzeichen, in F bzw. q_0 a (Momentenzeilen wieder ohne a)
  readonly rhs: readonly Rational[]
  // Hochzahl von a in det K (Zahl der Momentenzeilen)
  readonly pow: number
  // det K = a^pow · det
  readonly det: Lin
  // Determinante mit der rechten Seite in der Spalte der drehbaren Stütze, ohne a^pow
  readonly detRhs: Rational
}

// Wirkung einer Kraft (fx, fy) in at auf eine Zeile
const momentLin = (at: Pt, about: Pt, x: Lin, y: Lin): Lin => linAdd(linScale(y, R(at.x - about.x)), linScale(x, ratNeg(R(at.y - about.y))))

// Falsche Spalte der drehbaren Stütze: welcher typische Fehler
export type Slip = 'hebel' | 'vorzeichen' | 'anteile' | 'vergessen'
function entryOf(row: SystemRow, col: Column, slip: Slip | null): Lin {
  const swap = (l: Lin): Lin => lin(l.k, l.c, l.s)
  const x = slip === 'anteile' ? swap(col.x) : col.x
  const y = slip === 'anteile' ? swap(col.y) : col.y
  if (row.body !== 'ganz' && row.body !== col.part) return lin(ZERO)
  if (row.eq === 'x') return x
  if (row.eq === 'y') return y
  const dx = R(col.at.x - row.about.x)
  const dy = R(col.at.y - row.about.y)
  if (slip === 'hebel') return linAdd(linScale(y, dy), linScale(x, ratNeg(dx)))
  if (slip === 'vorzeichen') return linAdd(linScale(y, dx), linScale(x, dy))
  // nur der senkrechte Anteil zählt; hat einer der beiden ohnehin keinen Hebelarm: das ganze Moment vergessen
  if (slip === 'vergessen') return isZero(dx) || isZero(dy) ? lin(ZERO) : linScale(y, dx)
  return momentLin(col.at, row.about, x, y)
}

export function entriesOf(rows: readonly SystemRow[], cols: readonly Column[], slip: Slip | null = null): Lin[][] {
  return rows.map((r) => cols.map((c) => entryOf(r, c, c.rot ? slip : null)))
}

// Determinante als Summe der Produkte (Permutationen); minus: alle Vorzeichen richtig, sonst überall plus (typischer Fehler)
const PERMS: Readonly<Record<number, readonly (readonly [readonly number[], 1 | -1])[]>> = {
  2: [
    [[0, 1], 1],
    [[1, 0], -1],
  ],
  3: [
    [[0, 1, 2], 1],
    [[1, 2, 0], 1],
    [[2, 0, 1], 1],
    [[2, 1, 0], -1],
    [[0, 2, 1], -1],
    [[1, 0, 2], -1],
  ],
}
export type DetTerm = { readonly sign: 1 | -1; readonly factors: readonly Lin[]; readonly value: Lin }
export function detTerms(m: readonly (readonly Lin[])[]): DetTerm[] {
  return PERMS[m.length]
    .map(([perm, sign]) => ({ sign, factors: perm.map((c, r) => m[r][c]) }))
    .filter((t) => !t.factors.some(linIsZero))
    .map((t) => ({ ...t, value: linScale(t.factors.reduce(linMul), rat(t.sign)) }))
}
export const detOf = (m: readonly (readonly Lin[])[], allPlus = false): Lin =>
  detTerms(m).reduce((sum, t) => linAdd(sum, allPlus ? linScale(t.value, rat(t.sign)) : t.value), lin(ZERO))

// Resultierende der Last: Kraft (fx, fy) in F bzw. q_0 a, Angriffspunkt
export function loadForce(l: ALoad): { readonly at: Pt; readonly fx: Rational; readonly fy: Rational } {
  if (l.kind === 'force') return { at: l.at, fx: rat(l.dx * l.k), fy: rat(l.dy * l.k) }
  return { at: P((l.x1 + l.x2) / 2, l.y), fx: ZERO, fy: R(-(l.x2 - l.x1)) }
}
export const loadUnit = (l: ALoad) => (l.kind === 'force' ? 'F' : 'q_0\\,a')

function rhsOf(row: SystemRow, l: ALoad): Rational {
  if (row.body !== 'ganz' && row.body !== l.part) return ZERO
  const f = loadForce(l)
  if (row.eq === 'x') return ratNeg(f.fx)
  if (row.eq === 'y') return ratNeg(f.fy)
  return ratNeg(ratSub(ratMul(R(f.at.x - row.about.x), f.fy), ratMul(R(f.at.y - row.about.y), f.fx)))
}

const constDir = (x: Rational, y: Rational) => ({ x: lin(x), y: lin(y) })
function fixedColumns(s: FixedSupport, name: string): Column[] {
  const base = { rot: false, part: s.part, at: s.at }
  if (s.kind === 'los') return [{ ...base, name: `F_${name}`, ...constDir(rat(s.normal.x), rat(s.normal.y)) }]
  if (s.kind === 'pendel') {
    const dx = s.anchor.x - s.at.x
    const dy = s.anchor.y - s.at.y
    // Steigungsdreieck 3 : 4, Länge 2,5
    return [{ ...base, name: `F_${name}`, ...constDir(rat(Math.round(dx * 2), 5), rat(Math.round(dy * 2), 5)) }]
  }
  return [
    { ...base, name: `F_{${name}x}`, ...constDir(ONE, ZERO) },
    { ...base, name: `F_{${name}y}`, ...constDir(ZERO, ONE) },
  ]
}

// Körper, an dem das Gleichungssystem steht, und der Punkt, um den er die erste Momentengleichung nimmt
export function systemOf(s: Scene): System {
  const rotCol: Column = { name: `F_${s.rotName}`, rot: true, part: s.rot.part, at: s.rot.at, ...rotForce(s.rot) }
  let rows: SystemRow[]
  let cols: Column[]
  if (s.kind === 'fest' || s.kind === 'drei') {
    const named = s.fixed.map((f, i) => ({ f, name: s.fixedNames[i] })).sort((a, b) => a.name.localeCompare(b.name))
    const first = named[0]
    rows = [{ eq: 'x', body: 'ganz' }, { eq: 'y', body: 'ganz' }, { eq: 'm', body: 'ganz', about: first.f.at, name: first.name }]
    cols = [...named.flatMap(({ f, name }) => fixedColumns(f, name)), rotCol]
  } else if (s.kind === 'haengt') {
    const body = s.rot.part
    const G = s.hinge!
    rows = [{ eq: 'x', body }, { eq: 'y', body }, { eq: 'm', body, about: G, name: 'G' }]
    cols = [{ name: 'F_{Gx}', rot: false, part: body, at: G, ...constDir(ONE, ZERO) }, { name: 'F_{Gy}', rot: false, part: body, at: G, ...constDir(ZERO, ONE) }, rotCol]
  } else {
    const a = s.fixed.findIndex((f) => f.kind === 'fest')
    const c = s.fixed.findIndex((f) => f.kind !== 'fest')
    rows = [{ eq: 'm', body: 'ganz', about: s.fixed[a].at, name: s.fixedNames[a] }, { eq: 'm', body: s.rot.part, about: s.hinge!, name: 'G' }]
    cols = [...fixedColumns(s.fixed[c], s.fixedNames[c]), rotCol]
  }
  cols = s.kind === 'drei' || s.kind === 'gekoppelt' ? cols.sort((p, q) => p.name.localeCompare(q.name)) : cols
  const entries = entriesOf(rows, cols)
  const rhs = rows.map((r) => rhsOf(r, s.load))
  const replaced = entries.map((r, i) => r.map((e, j) => (cols[j].rot ? lin(rhs[i]) : e)))
  return { rows, cols, entries, rhs, pow: rows.filter((r) => r.eq === 'm').length, det: detOf(entries), detRhs: detOf(replaced).k }
}

// ---------------------------------------------------------------- Ausnahmewinkel

// tan φ₀ = −c/s als Bruch; null: cos φ₀ = 0, also 90°
export type Angle0 = { readonly tan: Rational | null; readonly deg: number }
export function angle0(det: Lin): Angle0 | null {
  if (isZero(det.c)) return null
  if (isZero(det.s)) return { tan: null, deg: 90 }
  const t = ratNeg(ratDiv(det.c, det.s))
  if (ratSign(t) <= 0) return null
  return { tan: t, deg: (Math.atan(ratToNumber(t)) * 180) / Math.PI }
}

// F_B = num · (F bzw. q_0 a) / den(φ) mit ganzen, gekürzten Zahlen und num > 0
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b))
export function forceTerm(sys: System): { readonly num: Rational; readonly den: Lin } {
  const parts = [sys.detRhs, sys.det.s, sys.det.c].filter((v) => !isZero(v))
  const lcm = parts.reduce((m, v) => (m * v.d) / gcd(m, v.d), 1n)
  const ints = parts.map((v) => (v.n * lcm) / v.d)
  const g = ints.reduce((m, v) => gcd(m, v), 0n)
  const f = rat(ratSign(sys.detRhs) < 0 ? -lcm : lcm, g)
  return { num: ratMul(sys.detRhs, f), den: linScale(sys.det, f) }
}
export const forceAt = (t: { readonly num: Rational; readonly den: Lin }, deg: number) => ratToNumber(t.num) / linAt(t.den, deg)

// ---------------------------------------------------------------- Gestalten

const fest = (part: number, x: number, y: number): FixedSupport => ({ kind: 'fest', part, at: P(x, y) })
const los = (part: number, x: number, y: number, normal: Vec = { x: 0, y: 1 }): FixedSupport => ({ kind: 'los', part, at: P(x, y), normal })
const eing = (x: number, y: number, wall: 'left' | 'down'): FixedSupport => ({ kind: 'einspannung', part: 0, at: P(x, y), wall })
const seg = (...pts: Pt[]): Seg[] => pts.slice(1).map((p, i) => [pts[i], p] as const)

// Seite der Stütze so, dass es zwischen 0° und 90° genau einen Ausnahmewinkel gibt: Ihre Wirkungslinie muss durch den Punkt pole
// gehen können (pole: Drehpunkt, um den sich das Teil bei φ₀ dreht)
function rotTo(rng: Rng, part: number, at: Pt, pole: Pt): RotSupport | null {
  const dx = pole.x - at.x
  const dy = pole.y - at.y
  const kind = rng.chance(0.62) ? 'pendel' : 'los'
  if (Math.abs(dy) < 1e-9) return null
  if (Math.abs(dx) < 1e-9) return kind === 'pendel' ? { part, at, kind, side: rng.pick([1, -1]) } : null
  // Stütze nach unten, Loslager nach oben gerichtet
  const down = dy < 0 ? 1 : -1
  const f = kind === 'pendel' ? down : -down
  return { part, at, kind, side: dx * f > 0 ? 1 : -1 }
}

type Raw = Omit<Draft, 'rot'> & { readonly rotAt: Pt; readonly rotPart: number; readonly pole: Pt | null }

function festDraft(rng: Rng): Raw {
  const form = rng.pick(['winkel', 'winkel2', 'absatz', 'stiel', 'stufe', 'haken'])
  const base = { kind: 'fest' as const, hinge: null, rotPart: 0 }
  if (form === 'winkel' || form === 'winkel2') {
    const w = rng.int(2, 5)
    const h = rng.int(2, 4)
    const foot = P(0, 0)
    const end = P(w, h)
    const [a, b] = form === 'winkel' ? [foot, end] : [end, foot]
    return { ...base, shape: 'Winkel', parts: [seg(foot, P(0, h), end)], fixed: [fest(0, a.x, a.y)], rotAt: b, pole: a, tag: `${form}${w}x${h}` }
  }
  if (form === 'absatz') {
    const w = rng.int(2, 5)
    const d = rng.pick([-2, -1, 1, 2])
    const h = Math.max(0, d) + rng.int(2, 3)
    return { ...base, shape: 'Rahmen', parts: [seg(P(0, 0), P(0, h), P(w, h), P(w, d))], fixed: [fest(0, 0, 0)], rotAt: P(w, d), pole: P(0, 0), tag: `absatz${w}x${h}d${d}` }
  }
  if (form === 'stiel') {
    const L = rng.int(4, 6)
    const s = rng.int(2, L - 1)
    const h = rng.int(1, 3)
    return { ...base, shape: 'Träger mit Stiel', parts: [[...seg(P(0, 0), P(L, 0)), ...seg(P(s, 0), P(s, -h))]], fixed: [fest(0, 0, 0)], rotAt: P(s, -h), pole: P(0, 0), tag: `stiel${L}s${s}h${h}` }
  }
  if (form === 'stufe') {
    const w1 = rng.int(1, 3)
    const w2 = rng.int(1, 3)
    const h = rng.pick([1, 2, 3])
    return { ...base, shape: 'geknickte Träger', parts: [seg(P(0, 0), P(w1, 0), P(w1, h), P(w1 + w2, h))], fixed: [fest(0, 0, 0)], rotAt: P(w1 + w2, h), pole: P(0, 0), tag: `stufe${w1}+${w2}h${h}` }
  }
  // Träger, der am Ende nach unten abknickt: Festlager links, Stütze am Fuß
  const w = rng.int(2, 5)
  const h = rng.int(1, 3)
  return { ...base, shape: 'Winkel', parts: [seg(P(0, 0), P(w, 0), P(w, -h))], fixed: [fest(0, 0, 0)], rotAt: P(w, -h), pole: P(0, 0), tag: `haken${w}x${h}` }
}

function dreiDraft(rng: Rng): Raw {
  const form = rng.pick(['winkel', 'rahmen', 'rahmen', 'schraeg', 'schraeg', 'parallel'])
  const base = { kind: 'drei' as const, hinge: null, rotPart: 0 }
  const wall = (x: number, y: number, side: 1 | -1) => los(0, x, y, { x: side, y: 0 })
  if (form === 'winkel') {
    const w = rng.int(2, 5)
    const h = rng.int(2, 4)
    return { ...base, shape: 'Winkel', parts: [seg(P(0, 0), P(0, h), P(w, h))], fixed: [wall(0, h, 1), los(0, w, h)], rotAt: P(0, 0), pole: P(w, h), tag: `dwinkel${w}x${h}` }
  }
  if (form === 'rahmen') {
    const w = rng.int(2, 5)
    const h = rng.int(2, 4)
    const r = rng.int(1, h)
    return { ...base, shape: 'Rahmen', parts: [seg(P(0, 0), P(0, h), P(w, h), P(w, 0))], fixed: [los(0, 0, 0), wall(w, r, -1)], rotAt: P(w, 0), pole: P(0, r), tag: `drahmen${w}x${h}r${r}` }
  }
  if (form === 'schraeg') {
    // Balken auf einem Loslager, einer Stütze mit Steigungsdreieck 3 : 4 (oder 4 : 3) und der drehbaren Stütze
    const [u, v] = rng.pick([[1.5, 2], [2, 1.5]] as const)
    const reach = u === 1.5 ? 3 : 4
    const depth = u === 1.5 ? 4 : 3
    const below = rng.chance(0.5)
    const at = rng.int(0, 1)
    const C = at + reach
    const B = rng.pick([at + 1, at + 2, C + 1, C + 2].filter((x) => x !== C))
    const L = Math.max(C, B) + rng.int(0, 1)
    const strut: FixedSupport = { kind: 'pendel', part: 0, at: P(C, 0), anchor: P(C + (below ? -u : u), -v) }
    return { ...base, shape: 'Balken', parts: [seg(P(0, 0), P(L, 0))], fixed: [los(0, at, 0), strut], rotAt: P(B, 0), pole: P(at, below ? -depth : depth), tag: `dbalken${L}:${at},${C},${B}${below ? 'u' : 'o'}${u}` }
  }
  // zwei senkrechte Lagerkräfte: Ausnahme, wenn auch die Stütze senkrecht steht
  const L = rng.int(4, 6)
  const s = rng.int(1, L - 2)
  const h = rng.int(0, 2)
  const a = s > 1 ? rng.int(0, 1) : 0
  return {
    ...base,
    shape: h > 0 ? 'Träger mit Stiel' : 'Balken',
    parts: [h > 0 ? [...seg(P(0, 0), P(L, 0)), ...seg(P(s, 0), P(s, -h))] : seg(P(0, 0), P(L, 0))],
    fixed: [los(0, a, 0), los(0, L - 1, 0)],
    rotAt: P(s, -h),
    pole: null,
    tag: `parallel${L}a${a}s${s}h${h}`,
  }
}

function haengtDraft(rng: Rng): Raw {
  const form = rng.pick(['wand', 'wand', 'mast', 'mastschraeg', 'traeger'])
  const base = { kind: 'haengt' as const, rotPart: 1 }
  const w = rng.int(2, 4)
  if (form === 'wand') {
    const g = rng.int(1, 3)
    const h = rng.int(1, 3)
    const over = rng.int(0, 1)
    const B = P(g + w, -h)
    return { ...base, shape: 'Gelenkträger', parts: [seg(P(0, 0), P(g, 0)), [...seg(P(g, 0), P(g + w + over, 0)), ...seg(P(g + w, 0), B)]], hinge: P(g, 0), fixed: [eing(0, 0, 'left')], rotAt: B, pole: P(g, 0), tag: `wand${g}+${w}+${over}h${h}` }
  }
  if (form === 'traeger') {
    const c = rng.int(2, 3)
    const g = c + 1
    const h = rng.int(1, 3)
    const B = P(g + w, -h)
    return { ...base, shape: 'Gelenkträger', parts: [seg(P(0, 0), P(g, 0)), seg(P(g, 0), P(g + w, 0), B)], hinge: P(g, 0), fixed: [fest(0, 0, 0), los(0, c, 0)], rotAt: B, pole: P(g, 0), tag: `traeger${c}+${w}h${h}` }
  }
  const h = rng.int(2, 4)
  const g = rng.int(form === 'mast' ? 0 : 1, 2)
  const G = P(g, h)
  const left = g > 0 ? seg(P(0, 0), P(0, h), G) : seg(P(0, 0), G)
  const y = form === 'mast' ? rng.int(0, h - 1) : rng.int(0, h - 1)
  const B = P(g + w, y)
  return { ...base, shape: 'Gelenkrahmen', parts: [left, form === 'mast' ? seg(G, P(g + w, h), B) : seg(G, B)], hinge: G, fixed: [eing(0, 0, 'down')], rotAt: B, pole: G, tag: `${form}${h}g${g}w${w}y${y}` }
}

function gekoppeltDraft(rng: Rng): Raw | null {
  const form = rng.pick(['rahmen', 'rahmen', 'bogen', 'traeger', 'traeger'])
  const base = { kind: 'gekoppelt' as const, rotPart: 1 }
  if (form === 'traeger') {
    // Gelenkträger mit Stiel: Festlager links, Loslager am rechten Teil, die Stütze am Fuß des Stiels
    const g = rng.int(1, 3)
    const c = g + rng.int(1, 3)
    const s = g + rng.int(1, 3)
    if (c === s) return null
    const h = rng.int(1, 3)
    const L = Math.max(c, s)
    return { ...base, shape: 'Gelenkträger', parts: [seg(P(0, 0), P(g, 0)), [...seg(P(g, 0), P(L, 0)), ...seg(P(s, 0), P(s, -h))]], hinge: P(g, 0), fixed: [fest(0, 0, 0), los(1, c, 0)], rotAt: P(s, -h), pole: P(c, 0), tag: `gtraeger${g},${c},${s}h${h}` }
  }
  const h = rng.int(2, 4)
  const g = rng.int(1, 4)
  const w = g + rng.int(1, 3)
  const top = form === 'bogen' ? h + 1 : h
  const r = rng.int(1, h - 1)
  const G = P(g, top)
  // Loslager an der Wand rechts am Stiel: Drehpunkt des rechten Teils auf der Geraden durch A und G, auf der Höhe des Loslagers
  return { ...base, shape: form === 'bogen' ? 'Dreigelenkbogen' : 'Gelenkrahmen', parts: [seg(P(0, 0), P(0, h), G), seg(G, P(w, h), P(w, 0))], hinge: G, fixed: [fest(0, 0, 0), los(1, w, r, { x: -1, y: 0 })], rotAt: P(w, 0), pole: P((g * r) / top, r), tag: `g${form}${h}g${g}w${w}r${r}` }
}

function mirrorRaw(d: Draft): Draft {
  const xs = d.parts.flat().flatMap(([a, b]) => [a.x, b.x])
  const W = Math.max(...xs)
  const m = (p: Pt) => P(W - p.x, p.y)
  const fixed = d.fixed.map((f): FixedSupport => {
    if (f.kind === 'los') return { ...f, at: m(f.at), normal: { x: f.normal.x === 0 ? 0 : -f.normal.x, y: f.normal.y } }
    if (f.kind === 'einspannung') return { ...f, at: m(f.at), wall: f.wall === 'left' ? 'right' : f.wall === 'right' ? 'left' : 'down' }
    if (f.kind === 'pendel' || f.kind === 'seil') return { ...f, at: m(f.at), anchor: m(f.anchor) }
    return { ...f, at: m(f.at) }
  })
  return { ...d, parts: d.parts.map((s) => s.map(([a, b]) => [m(a), m(b)] as const)), hinge: d.hinge && m(d.hinge), fixed, rot: { ...d.rot, at: m(d.rot.at), side: d.rot.side === 1 ? -1 : 1 } }
}

// mögliche Lasten: senkrechte Kräfte auf waagrechten Stäben und an freien Ecken, waagrechte an Stielen und Ecken, Streckenlast
// über einen ganzen waagrechten Stab; nie an einem Lager oder Gelenk
function loadsOf(d: Draft): Omit<Extract<ALoad, { kind: 'force' }>, 'k'>[] {
  const busy = [...d.fixed.map((f) => f.at), d.rot.at, ...(d.hinge ? [d.hinge] : [])]
  const out: Omit<Extract<ALoad, { kind: 'force' }>, 'k'>[] = []
  d.parts.forEach((segs, part) => {
    if (d.kind === 'haengt' && part !== d.rot.part) return
    for (const [a, b] of segs) {
      const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y))
      if (a.x !== b.x && a.y !== b.y) continue
      for (let i = 0; i <= n; i++) {
        const at = P(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)
        if (busy.some((q) => same(q, at))) continue
        if (a.y === b.y) out.push({ kind: 'force', part, at, dx: 0, dy: -1 })
        else for (const dx of [1, -1] as const) out.push({ kind: 'force', part, at, dx, dy: 0 })
      }
    }
  })
  // waagrecht ziehen am freien Ende eines waagrechten Stabs
  d.parts.forEach((segs, part) => {
    if (d.kind === 'haengt' && part !== d.rot.part) return
    for (const [a, b] of segs)
      for (const [at, from] of [[a, b], [b, a]] as const)
        if (a.y === b.y && !busy.some((q) => same(q, at)) && d.parts.flat().filter(([p, q]) => same(p, at) || same(q, at)).length === 1) out.push({ kind: 'force', part, at, dx: at.x > from.x ? 1 : -1, dy: 0 })
  })
  return out.filter((l, i) => out.findIndex((m) => same(m.at, l.at) && m.dx === l.dx && m.dy === l.dy) === i)
}

function pickLoad(rng: Rng, d: Draft): ALoad | null {
  if (!d.tag.startsWith('parallel') && rng.chance(0.25)) {
    // nie bis zu einem Lager an der Wand: Dessen Name steht über dem Stab
    const wall = (p: Pt) => d.fixed.some((f) => f.kind === 'los' && f.normal.x !== 0 && same(f.at, p))
    const beams = d.parts.flatMap((segs, part) => (d.kind === 'haengt' && part !== d.rot.part ? [] : segs.filter(([a, b]) => a.y === b.y && !wall(a) && !wall(b) && Math.abs(a.x - b.x) >= 2).map(([a, b]) => ({ part, x1: Math.min(a.x, b.x), x2: Math.max(a.x, b.x), y: a.y }))))
    if (beams.length > 0) return { kind: 'line', ...rng.pick(beams) }
  }
  // zwei senkrechte Lagerkräfte: Nur eine waagrechte Last braucht die Stütze (sonst wäre ihre Kraft null)
  const all = loadsOf(d).filter((l) => !d.tag.startsWith('parallel') || l.dx !== 0)
  return all.length > 0 ? { ...rng.pick(all), k: rng.pick([1, 1, 2, 3]) } : null
}

export const KINDS: readonly AusnahmeKind[] = ['fest', 'drei', 'haengt', 'gekoppelt']

export function drawScene(rng: Rng, kind: AusnahmeKind): Scene | null {
  const raw = kind === 'fest' ? festDraft(rng) : kind === 'drei' ? dreiDraft(rng) : kind === 'haengt' ? haengtDraft(rng) : gekoppeltDraft(rng)
  if (!raw) return null
  const { rotAt, rotPart, pole, ...rest } = raw
  const rot = rotTo(rng, rotPart, rotAt, pole ?? P(rotAt.x, rotAt.y + 1))
  if (!rot) return null
  const mirrored = rng.chance(0.5)
  const d = mirrored ? mirrorRaw({ ...rest, rot }) : { ...rest, rot }
  const load = pickLoad(rng, d)
  if (!load) return null
  const all = [...d.fixed.map((f) => f.at), d.rot.at]
  const order = all.map((_, i) => i).sort((i, j) => all[i].x - all[j].x || all[i].y - all[j].y)
  const names: string[] = []
  order.forEach((i, k) => {
    names[i] = 'ABCD'[k]
  })
  return { ...d, load, fixedNames: names.slice(0, -1), rotName: names[names.length - 1], mirrored }
}

// ---------------------------------------------------------------- Prüfung mit dem Rang: bei φ₀ beweglich, sonst nicht

// Tragwerk für kinematics.ts: die drehbare Stütze als Loslager mit ganzzahliger Richtung (bei φ₀ gibt es eine)
function structWith(s: Draft, dir: Vec): KStructure {
  return {
    parts: s.parts,
    supports: [...s.fixed, { kind: 'los', part: s.rot.part, at: s.rot.at, normal: dir }],
    links: s.hinge ? [{ kind: 'gelenk', at: s.hinge, parts: [0, 1] }] : [],
  }
}
// ganzzahlige Richtung der Stützkraft bei φ₀
export function dir0(s: Draft, a: Angle0): Vec {
  if (a.tan === null) return { x: 0, y: 1 }
  const p = Number(a.tan.n)
  const q = Number(a.tan.d)
  return s.rot.kind === 'pendel' ? { x: s.rot.side * q, y: -p } : { x: s.rot.side * p, y: q }
}
export type Mechanism = { readonly kind: MechanismKind; readonly built: Pick<Built, 'struct' | 'analysis'>; readonly pole: Pt | null }
export function mechanismAt(s: Draft, a: Angle0): Mechanism | null {
  const struct = structWith(s, dir0(s, a))
  const analysis = analyze(struct)
  if (analysis.f !== 0 || analysis.mobility !== 1) return null
  return { kind: mechanismKind(struct, analysis), built: { struct, analysis }, pole: poleOf(analysis.mode![s.rot.part]) }
}

// ---------------------------------------------------------------- Bilder

const STRUT = 1.5
const rotEnd = (r: RotSupport, deg: number): Pt => {
  const d = rotDir(r, deg)
  return P(r.at.x + STRUT * d.x, r.at.y + STRUT * d.y)
}

function figSupport(s: FixedSupport): PlanarSupport {
  if (s.kind === 'fest') return { kind: 'fest', at: s.at }
  if (s.kind === 'los') return { kind: 'los', at: s.at, normal: polarAngle(s.normal.x, s.normal.y) }
  if (s.kind === 'einspannung') return { kind: 'einspannung', at: s.at, wall: s.wall }
  const dx = Math.abs(s.anchor.x - s.at.x)
  const dy = Math.abs(s.anchor.y - s.at.y)
  return { kind: s.kind, at: s.at, anchor: s.anchor, angle: { ref: 'h', deg: (Math.atan2(dy, dx) * 180) / Math.PI, slope: { h: Math.round(dx * 2), v: Math.round(dy * 2) } } }
}

function rotFig(r: RotSupport, deg: number, name: string | null): PlanarSupport {
  if (r.kind === 'los') return { kind: 'los', at: r.at, normal: 90 - r.side * deg, ...(name ? { angleName: name } : {}) }
  return { kind: 'pendel', at: r.at, anchor: rotEnd(r, deg), angle: deg < 1 ? null : { ref: 'h', deg, ...(name ? { name } : {}) } }
}

function figLoad(l: ALoad): PlanarLoad {
  if (l.kind === 'line') return { kind: 'line', x1: l.x1, x2: l.x2, y: l.y, q1: 1, q2: 1, label: 'q_0' }
  return { kind: 'force', at: l.at, theta: l.dy < 0 ? 270 : l.dx > 0 ? 0 : 180, label: l.k === 1 ? 'F' : `${l.k}F`, angle: null }
}

const sorted = (xs: readonly number[]) => [...new Set(xs)].sort((a, b) => a - b)
const steps = (xs: readonly number[]) => xs.slice(1).map((x, i) => lenText(R(x - xs[i]), 'a'))

function baseFigure(s: Scene, only: number | null): Omit<PlanarFigure, 'supports'> {
  const parts = s.parts.map((segs, i) => (only === null || only === i ? segs : []))
  const members = parts.flat().map(([a, b]) => ({ a, b }))
  const points = [
    ...s.fixed.map((f, i) => ({ at: f.at, name: s.fixedNames[i], part: f.part })),
    { at: s.rot.at, name: s.rotName, part: s.rot.part },
    ...(s.hinge ? [{ at: s.hinge, name: 'G', part: only ?? 0 }] : []),
  ].filter((p) => only === null || p.part === only)
  const load = only === null || s.load.part === only ? [s.load] : []
  const xs = sorted([...members.flatMap((m) => [m.a.x, m.b.x]), ...points.map((p) => p.at.x), ...load.flatMap((l) => (l.kind === 'line' ? [l.x1, l.x2] : [l.at.x]))])
  const ys = sorted([...members.flatMap((m) => [m.a.y, m.b.y]), ...points.map((p) => p.at.y), ...load.flatMap((l) => (l.kind === 'line' ? [] : [l.at.y]))])
  return {
    kind: 'planar',
    members,
    loads: load.map(figLoad),
    points: points.map(({ at, name }) => ({ at, name })),
    dimsX: xs,
    dimsY: ys.length > 1 ? ys : [],
    dimLabelsX: steps(xs),
    ...(ys.length > 1 ? { dimLabelsY: steps(ys) } : {}),
    ...(s.hinge && only === null ? { hinges: [s.hinge] } : {}),
  }
}

// Tragwerk mit der Stütze im Winkel deg; name: Formelzeichen am Winkel (null: Gradzahl)
export function sceneFigure(s: Scene, deg: number, name: string | null): PlanarFigure {
  return { ...baseFigure(s, null), supports: [...s.fixed.map(figSupport), rotFig(s.rot, deg, name)], title: 'Bild des Tragwerks' }
}

// Freikörperbild zum Gleichungssystem: das ganze Tragwerk oder (eingehängtes Teil) nur das Teil mit der Stütze
export function bodyFigure(s: Scene, deg: number): PlanarFigure {
  const only = s.kind === 'haengt' ? s.rot.part : null
  const xy = (at: Pt, n: string): PlanarReaction[] => [
    { at, kind: 'x', theta: 0, label: `F_{${n}x}`, angle: null },
    { at, kind: 'y', theta: 90, label: `F_{${n}y}`, angle: null },
  ]
  const reactions: PlanarReaction[] = []
  if (only !== null) reactions.push(...xy(s.hinge!, 'G'))
  else
    s.fixed.forEach((f, i) => {
      const n = s.fixedNames[i]
      if (f.kind === 'fest') reactions.push(...xy(f.at, n))
      if (f.kind === 'los') reactions.push({ at: f.at, kind: 'push', theta: polarAngle(f.normal.x, f.normal.y), label: `F_${n}`, angle: null })
      if (f.kind === 'pendel') {
        const fig = figSupport(f)
        reactions.push({ at: f.at, kind: 'pull', theta: polarAngle(f.anchor.x - f.at.x, f.anchor.y - f.at.y), label: `F_${n}`, angle: fig.kind === 'pendel' ? fig.angle : null })
      }
    })
  const d = rotDir(s.rot, deg)
  reactions.push({ at: s.rot.at, kind: s.rot.kind === 'los' ? 'push' : 'pull', theta: polarAngle(d.x, d.y), label: `F_${s.rotName}`, angle: { ref: s.rot.kind === 'los' ? 'v' : 'h', deg, name: '\\varphi' } })
  return { ...baseFigure(s, only), supports: [], reactions, title: 'Freikörperbild zum Gleichungssystem' }
}

const along = (from: Pt, to: Pt, extra: number): Pt => {
  const L = Math.hypot(to.x - from.x, to.y - from.y) || 1
  return P(to.x + ((to.x - from.x) * extra) / L, to.y + ((to.y - from.y) * extra) / L)
}

// Hilfslinien bei φ₀: die Wirkungslinien durch ihren gemeinsamen Punkt, parallele Lagerkräfte, die Gerade durch Lager, Gelenk und
// Drehpunkt
export function guidesAt(s: Scene, a: Angle0, m: Mechanism): { a: Pt; b: Pt }[] {
  const rotFrom = s.rot.kind === 'pendel' ? rotEnd(s.rot, a.deg) : s.rot.at
  if (!m.pole) return [...s.fixed.map((f) => f.at), s.rot.at].map((p) => ({ a: P(p.x, p.y - 1.8), b: P(p.x, p.y + 1.2) }))
  const lines = [{ a: rotFrom, b: along(rotFrom, m.pole, 0.5) }]
  if (s.kind === 'drei' || s.kind === 'gekoppelt')
    for (const f of s.fixed) if (f.kind !== 'fest' && !same(f.at, m.pole)) lines.push({ a: f.kind === 'pendel' ? f.anchor : f.at, b: along(f.at, m.pole, 0.5) })
  if (s.kind === 'gekoppelt') {
    const A = s.fixed.find((f) => f.kind === 'fest')!.at
    const pts = [A, s.hinge!, m.pole].sort((p, q) => p.x - q.x || p.y - q.y)
    lines.push({ a: along(pts[2], pts[0], 0.5), b: along(pts[0], pts[2], 0.5) })
  }
  return lines
}

// Tragwerk beim Ausnahmewinkel, mit „So wackelt es“ und Hilfslinien
export function exceptionFigure(s: Scene, a: Angle0, m: Mechanism): PlanarFigure {
  const fig = sceneFigure(s, a.deg, '\\varphi_0')
  const supports = m.built.struct.supports.map((x, i): KSupport => (i < s.fixed.length || s.rot.kind === 'los' ? x : { kind: 'pendel', part: s.rot.part, at: s.rot.at, anchor: rotEnd(s.rot, a.deg) }))
  const memberParts = s.parts.flatMap((segs, i) => segs.map(() => i))
  return {
    ...fig,
    wobble: wobbleOf({ struct: { ...m.built.struct, supports }, analysis: m.built.analysis }, memberParts, s.hinge ? [0] : []),
    guides: guidesAt(s, a, m),
    title: 'Tragwerk beim Ausnahmewinkel',
  }
}

// ---------------------------------------------------------------- Auswahl: gut lesbar und gut geeignet

const crosses = ([p, q]: Seg, [a, b]: Seg): boolean => {
  const side = (u: Pt, v: Pt, w: Pt) => (v.x - u.x) * (w.y - u.y) - (v.y - u.y) * (w.x - u.x)
  return side(p, q, a) * side(p, q, b) <= 1e-9 && side(a, b, p) * side(a, b, q) <= 1e-9
}
const distTo = (p: Pt, [a, b]: Seg) => {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y)
}
// Platz der drehbaren Stütze: kreuzt keinen Stab und kein anderes Lager und läuft nicht an einem Stab entlang
export function roomFor(s: Scene, deg: number): boolean {
  const end = s.rot.kind === 'pendel' ? rotEnd(s.rot, deg) : P(s.rot.at.x - 0.7 * rotDir(s.rot, deg).x, s.rot.at.y - 0.7 * rotDir(s.rot, deg).y)
  const near = P(s.rot.at.x + 0.3 * (end.x - s.rot.at.x), s.rot.at.y + 0.3 * (end.y - s.rot.at.y))
  const line: Seg = [near, end]
  const others: Seg[] = [...s.parts.flat(), ...s.fixed.flatMap((f): Seg[] => (f.kind === 'pendel' ? [[f.at, f.anchor]] : []))]
  if (others.some((o) => crosses(line, o) || distTo(end, o) < 0.45)) return false
  // die Zeichen der festen Lager (Dreieck und Schraffur) auf der Seite, von der sie drücken
  const symbol = (f: FixedSupport): Seg[] => {
    if (f.kind !== 'fest' && f.kind !== 'los') return []
    const n = f.kind === 'los' ? f.normal : { x: 0, y: 1 }
    const c = P(f.at.x - 0.55 * n.x, f.at.y - 0.55 * n.y)
    return [[P(c.x - 0.45 * n.y, c.y - 0.45 * n.x), P(c.x + 0.45 * n.y, c.y + 0.45 * n.x)]]
  }
  if (s.fixed.flatMap(symbol).some((o) => crosses(line, o) || distTo(end, o) < 0.45)) return false
  // waagrechte Last am Stiel: Pfeil und Name nicht in einem Lagerzeichen darüber
  if (s.load.kind === 'force' && s.load.dx !== 0) {
    const { at, dx } = s.load
    if (s.fixed.some((f) => f.kind !== 'einspannung' && f.at.y > at.y && f.at.y - at.y < 1.6 && (at.x - f.at.x) * dx > -0.5 && (at.x - f.at.x) * dx < 2.6)) return false
  }
  return s.fixed.every((f) => Math.hypot(end.x - f.at.x, end.y - f.at.y) > 0.8 && (f.kind !== 'pendel' || Math.hypot(end.x - f.anchor.x, end.y - f.anchor.y) > 0.8))
}

export type Solved = {
  readonly scene: Scene
  readonly sys: System
  readonly angle: Angle0
  readonly mech: Mechanism
  // F_B = num/den(φ)
  readonly force: { readonly num: Rational; readonly den: Lin }
  // Winkel im Bild der Aufgabe (weit weg vom Ausnahmewinkel) und der Winkel nahe daneben
  readonly shown: number
  readonly near: number
}

const WANTED: Readonly<Record<AusnahmeKind, readonly MechanismKind[]>> = { fest: ['punkt'], drei: ['punkt', 'parallel'], haengt: ['teil'], gekoppelt: ['gerade'] }

export function solveScene(rng: Rng, s: Scene): Solved | null {
  const sys = systemOf(s)
  const angle = angle0(sys.det)
  if (!angle || isZero(sys.detRhs)) return null
  if (angle.tan ? angle.deg < 12 || angle.deg > 78 || angle.tan.n > 8n || angle.tan.d > 8n : s.kind !== 'drei') return null
  // Gleitfläche eines Loslagers nicht zu steil
  if (s.rot.kind === 'los' && angle.deg > 65) return null
  const mech = mechanismAt(s, angle)
  if (!mech || !WANTED[s.kind].includes(mech.kind)) return null
  const force = forceTerm(sys)
  if (ratToNumber(force.num) > 60 || Math.abs(ratToNumber(force.den.s)) > 30 || Math.abs(ratToNumber(force.den.c)) > 30) return null
  const shown = [25, 30, 35, 40, 45, 50, 55, 60].filter((d) => Math.abs(d - angle.deg) >= 15 && roomFor(s, d))
  const near = [-4, -3, -2, 2, 3, 4].map((d) => Math.round(angle.deg) + d).filter((d) => d <= 88 && Math.abs(d - angle.deg) >= 1.8 && Math.abs(forceAt(force, d)) >= 5 && Math.abs(forceAt(force, d)) <= 80)
  if (shown.length === 0 || near.length === 0 || !roomFor(s, angle.deg)) return null
  return { scene: s, sys, angle, mech, force, shown: rng.pick(shown), near: rng.pick(near) }
}

// ---------------------------------------------------------------- Stütze drehen (Bild zum Anfassen beim Ergebnis)

// Stützkraft = num · unit / den(φ); start: Winkel im Bild der Aufgabe
export type AngleSweep = { readonly scene: Scene; readonly angle: Angle0; readonly num: Rational; readonly den: Lin; readonly start: number; readonly name: string; readonly unit: string }
export type SweepState = {
  readonly deg: number
  // genau auf dem Ausnahmewinkel
  readonly hit: boolean
  readonly figure: PlanarFigure
  // Stützkraft als Vielfaches der Last; null beim Ausnahmewinkel
  readonly force: number | null
  readonly lines: readonly string[]
  readonly words: string
}
// Schritt des Reglers in Grad; genau eine Stellung (oder die Mitte zwischen zweien) rastet auf φ₀ ein
export const SWEEP_STEP = 0.5
const SNAP = SWEEP_STEP / 2 + 1e-9
// Höhe der Kurve (Vielfaches der Last): gut das Doppelte der Kraft weit weg vom Ausnahmewinkel, darüber läuft sie aus dem Bild
export function sweepLimit(w: AngleSweep): number {
  const far = [0, 90, w.angle.deg - 25, w.angle.deg + 25].filter((d) => d >= 0 && d <= 90 && Math.abs(d - w.angle.deg) >= 12).map((d) => Math.abs(forceAt(w, d)))
  const raw = 2.2 * Math.max(...far)
  return [5, 10, 20, 30, 40, 50, 60, 80, 100].find((v) => v >= raw) ?? Math.ceil(raw / 50) * 50
}
// Kurve der Stützkraft über φ: links und rechts vom Ausnahmewinkel, so weit sie in den Ausschnitt passt
export function sweepCurve(w: AngleSweep): (readonly (readonly [number, number])[])[] {
  const limit = sweepLimit(w)
  const side = (from: number, to: number) => {
    const n = 90
    return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
      .filter((d) => Math.abs(d - w.angle.deg) > 1e-6)
      .map((d) => [d, forceAt(w, d)] as const)
      .filter(([, f]) => Math.abs(f) <= limit)
  }
  // der Zweig endet, wo er den Rand erreicht
  const edge = (sign: 1 | -1): number[] => {
    let lo = 0
    let hi = sign < 0 ? w.angle.deg : 90 - w.angle.deg
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2
      if (Math.abs(forceAt(w, w.angle.deg + sign * mid)) > limit) lo = mid
      else hi = mid
    }
    return [w.angle.deg + sign * hi]
  }
  const left = side(0, edge(-1)[0])
  const right = w.angle.deg < 90 - 1e-6 ? side(edge(1)[0], 90) : []
  return [left, right].filter((b) => b.length > 1)
}
export function sweepAt(w: AngleSweep, raw: number): SweepState {
  const hit = Math.abs(raw - w.angle.deg) <= SNAP
  const deg = hit ? w.angle.deg : raw
  const force = hit ? null : forceAt(w, deg)
  const strut = w.scene.rot.kind === 'pendel'
  const figure: PlanarFigure = { ...sceneFigure(w.scene, deg, '\\varphi'), room: [0, 15, 30, 45, 60, 75, 90].map((d) => rotFig(w.scene.rot, d, '\\varphi')), title: 'Tragwerk mit drehbarer Stütze' }
  const lines = hit
    ? [`\\varphi = \\varphi_0 ${Number.isInteger(w.angle.deg) || Math.abs(w.angle.deg - 45) < 1e-9 ? '=' : '\\approx'} ${dec(deg, 1)}^\\circ`, '\\det K = 0']
    : [`\\varphi = ${dec(deg, 1)}^\\circ`, `${w.name} \\approx ${dec(force!, Math.abs(force!) >= 100 ? 0 : 2)}\\,${w.unit}`]
  const words = hit
    ? 'Das Tragwerk ist beweglich, keine Kraft hält es im Gleichgewicht.'
    : strut
      ? force! > 0
        ? 'Die Stütze zieht.'
        : 'Die Stütze drückt.'
      : force! > 0
        ? 'Das Loslager drückt gegen das Tragwerk.'
        : 'Das Loslager müsste ziehen, das Tragwerk höbe von einer einfachen Auflage ab.'
  return { deg, hit, force, figure, lines, words }
}
