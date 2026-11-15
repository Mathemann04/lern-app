// Technische Mechanik (M11 Schritt 1b-1, docs/PLAN-M11.md): ebenes Tragwerk aus geraden Teilen (Balken, Winkel, Rahmen)
// mit Lagern in beliebiger Richtung (schräges Loslager, Pendelstütze, Seil) und Lasten an beliebigen Punkten. Stufe 4
// rechnet wie die Klausur mit dem Taschenrechner, darum mit Kommazahlen (die Stufen 1 bis 3 rechnen exakt in model.ts).
// Schreibweise wie in docs/MECHANIK.md: x nach rechts, y nach oben, Momente gegen den Uhrzeigersinn positiv,
// M^{(A)} = (x − x_A) F_y − (y − y_A) F_x; Lagerkräfte in positiver Achsrichtung, Pendelstützen und Seile als Zug.

export type Pt = { readonly x: number; readonly y: number }

// Wie ein Winkel gegeben ist: spitz zur Waagrechten ('h') oder zur Senkrechten ('v'), in Grad
export type AngleRef = { readonly ref: 'h' | 'v'; readonly deg: number }

// Richtung: Winkel gegen den Uhrzeigersinn ab der x-Achse (0 ≤ θ < 360) und wie er gegeben ist (null: achsparallel)
export type Direction = { readonly theta: number; readonly given: AngleRef | null }

export type Trig = { readonly fn: 'sin' | 'cos'; readonly deg: number }

const EPS = 1e-9
export const clean = (v: number) => (Math.abs(v) < EPS ? 0 : v)
const rad = (deg: number) => (deg * Math.PI) / 180
const norm360 = (t: number) => ((t % 360) + 360) % 360

export function unit(theta: number): Pt {
  const t = norm360(theta)
  if (t === 0) return { x: 1, y: 0 }
  if (t === 90) return { x: 0, y: 1 }
  if (t === 180) return { x: -1, y: 0 }
  if (t === 270) return { x: 0, y: -1 }
  return { x: Math.cos(rad(t)), y: Math.sin(rad(t)) }
}

// Achsparallele Richtung (0, 90, 180, 270)
export const axisDir = (theta: number): Direction => ({ theta: norm360(theta), given: null })

// Richtung aus einem spitzen Winkel zur Waagrechten bzw. Senkrechten und den Vorzeichen der Anteile
export function angledDir(ref: 'h' | 'v', deg: number, sx: 1 | -1, sy: 1 | -1): Direction {
  const toH = ref === 'h' ? deg : 90 - deg
  const theta = sx > 0 ? (sy > 0 ? toH : 360 - toH) : sy > 0 ? 180 - toH : 180 + toH
  return { theta: norm360(theta), given: { ref, deg } }
}

const sgn = (v: number): -1 | 0 | 1 => (v > EPS ? 1 : v < -EPS ? -1 : 0)

// Anteil einer Richtung in x bzw. y: Vorzeichen und Winkelfunktion des gegebenen Winkels (null: ganz)
export function component(d: Direction, axis: 'x' | 'y'): { readonly sign: -1 | 0 | 1; readonly trig: Trig | null } {
  const u = unit(d.theta)
  const sign = sgn(axis === 'x' ? u.x : u.y)
  if (!d.given || sign === 0) return { sign, trig: null }
  const { ref, deg } = d.given
  const fn = (ref === 'h') === (axis === 'x') ? 'cos' : 'sin'
  return { sign, trig: { fn, deg } }
}

export const trigValue = (t: Trig | null) => (t ? (t.fn === 'sin' ? Math.sin(rad(t.deg)) : Math.cos(rad(t.deg))) : 1)

// ---------------------------------------------------------------- Lasten und Lager

export type PForce = { readonly kind: 'force'; readonly name: string; readonly at: Pt; readonly magnitude: number; readonly dir: Direction }
export type PMoment = { readonly kind: 'moment'; readonly name: string; readonly at: Pt; readonly m: number }
// Streckenlast nach unten auf einem waagrechten Teil in der Höhe y (rise: von 0 bei x1 auf q0 bei x2, fall umgekehrt)
export type PLine = { readonly kind: 'line'; readonly name: string; readonly x1: number; readonly x2: number; readonly y: number; readonly q0: number; readonly shape: 'rect' | 'rise' | 'fall' }
// Gewicht an einem Seil, das über eine feste Rolle zum Tragwerk läuft: Kraft G in Seilrichtung (zur Rolle hin)
export type PRope = { readonly kind: 'rope'; readonly name: string; readonly at: Pt; readonly magnitude: number; readonly dir: Direction; readonly pulley: Pt }
export type PLoad = PForce | PMoment | PLine | PRope

export type PSupport =
  | { readonly kind: 'fest'; readonly name: string; readonly at: Pt }
  | { readonly kind: 'einspannung'; readonly name: string; readonly at: Pt; readonly wall: 'left' | 'right' | 'down' }
  // dir: Richtung der angenommenen Lagerkraft, senkrecht zur Gleitfläche, von ihr weg
  | { readonly kind: 'los'; readonly name: string; readonly at: Pt; readonly dir: Direction }
  // dir: vom Tragwerk zum anderen Ende (Zug), anchor: anderes Ende (Gelenk am Boden bzw. Aufhängung des Seils)
  | { readonly kind: 'pendel' | 'seil'; readonly name: string; readonly at: Pt; readonly dir: Direction; readonly anchor: Pt }

export type FrameShape = 'balken' | 'winkel' | 'rahmen'

export type Frame = {
  readonly shape: FrameShape
  readonly members: readonly (readonly [Pt, Pt])[]
  readonly supports: readonly PSupport[]
  readonly loads: readonly PLoad[]
}

// Ersatzkraft einer Streckenlast: Betrag (nach unten) und Angriffspunkt (Schwerpunkt der Lastfläche)
export function lineResultant(l: PLine): { readonly force: number; readonly at: Pt } {
  const len = l.x2 - l.x1
  if (l.shape === 'rect') return { force: l.q0 * len, at: { x: (l.x1 + l.x2) / 2, y: l.y } }
  return { force: (l.q0 * len) / 2, at: { x: l.shape === 'rise' ? l.x2 - len / 3 : l.x1 + len / 3, y: l.y } }
}

// Kraftwirkung einer Last: Kraft, Angriffspunkt und Moment
export function loadAction(l: PLoad): { readonly fx: number; readonly fy: number; readonly at: Pt; readonly m: number } {
  if (l.kind === 'moment') return { fx: 0, fy: 0, at: l.at, m: l.m }
  if (l.kind === 'line') {
    const r = lineResultant(l)
    return { fx: 0, fy: -r.force, at: r.at, m: 0 }
  }
  const u = unit(l.dir.theta)
  return { fx: l.magnitude * u.x, fy: l.magnitude * u.y, at: l.at, m: 0 }
}

// Moment einer Last um p
export function momentOf(l: PLoad, p: Pt): number {
  const a = loadAction(l)
  return (a.at.x - p.x) * a.fy - (a.at.y - p.y) * a.fx + a.m
}

// ---------------------------------------------------------------- Unbekannte und Lösung

type UnknownBase = { readonly name: string; readonly at: Pt; readonly support: PSupport }
export type Unknown =
  | (UnknownBase & { readonly kind: 'fx' })
  | (UnknownBase & { readonly kind: 'fy' })
  | (UnknownBase & { readonly kind: 'm' })
  | (UnknownBase & { readonly kind: 'along'; readonly dir: Direction })

// Namen wie im Skript: Festlager F_{Ax}, F_{Ay}; Einspannung dazu M_A; Loslager F_B; Pendelstütze und Seil S (Zug)
export function unknownsOf(f: Frame): Unknown[] {
  const out: Unknown[] = []
  for (const s of f.supports) {
    if (s.kind === 'fest' || s.kind === 'einspannung') {
      out.push({ kind: 'fx', name: `F_{${s.name}x}`, at: s.at, support: s })
      out.push({ kind: 'fy', name: `F_{${s.name}y}`, at: s.at, support: s })
      if (s.kind === 'einspannung') out.push({ kind: 'm', name: `M_${s.name}`, at: s.at, support: s })
    } else if (s.kind === 'los') out.push({ kind: 'along', name: `F_${s.name}`, at: s.at, dir: s.dir, support: s })
    else out.push({ kind: 'along', name: 'S', at: s.at, dir: s.dir, support: s })
  }
  return out
}

// Beitrag einer Unbekannten mit dem Wert 1 zu ΣF_x, ΣF_y und ΣM um den Ursprung
function column(u: Unknown): [number, number, number] {
  if (u.kind === 'fx') return [1, 0, -u.at.y]
  if (u.kind === 'fy') return [0, 1, u.at.x]
  if (u.kind === 'm') return [0, 0, 1]
  const d = unit(u.dir.theta)
  return [d.x, d.y, u.at.x * d.y - u.at.y * d.x]
}

export type FrameSolution = { readonly unknowns: readonly Unknown[]; readonly values: readonly number[]; readonly det: number }

// Drei Gleichgewichtsbedingungen, gelöst mit dem Gauß-Verfahren (Spaltenpivot); null, wenn das Tragwerk beweglich ist
export function solveFrame(f: Frame): FrameSolution | null {
  const unknowns = unknownsOf(f)
  if (unknowns.length !== 3) return null
  let fx = 0
  let fy = 0
  let m = 0
  for (const l of f.loads) {
    const a = loadAction(l)
    fx += a.fx
    fy += a.fy
    m += momentOf(l, { x: 0, y: 0 })
  }
  const cols = unknowns.map(column)
  const A = [0, 1, 2].map((row) => [...cols.map((c) => c[row]), -[fx, fy, m][row]])
  const det = cols[0][0] * (cols[1][1] * cols[2][2] - cols[1][2] * cols[2][1]) - cols[1][0] * (cols[0][1] * cols[2][2] - cols[0][2] * cols[2][1]) + cols[2][0] * (cols[0][1] * cols[1][2] - cols[0][2] * cols[1][1])
  if (Math.abs(det) < 1e-6) return null
  for (let c = 0; c < 3; c++) {
    let p = c
    for (let r = c + 1; r < 3; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r
    ;[A[c], A[p]] = [A[p], A[c]]
    for (let r = 0; r < 3; r++) {
      if (r === c) continue
      const k = A[r][c] / A[c][c]
      for (let j = c; j < 4; j++) A[r][j] -= k * A[c][j]
    }
  }
  const values = [0, 1, 2].map((i) => clean(A[i][3] / A[i][i]))
  return { unknowns, values, det }
}

// ---------------------------------------------------------------- Zahlen als LaTeX

// Zahl mit Dezimalkomma, gerundet auf digits Stellen, ohne Nullen am Ende
export function dec(v: number, digits = 2): string {
  const f = 10 ** digits
  const r = Math.round(v * f) / f
  if (r === 0) return '0'
  let s = Math.abs(r).toFixed(digits)
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '')
  return `${r < 0 ? '-' : ''}${s.replace('.', '{,}')}`
}

export const roundTo = (v: number, digits = 2) => Math.round(v * 10 ** digits) / 10 ** digits
export const kNd = (v: number) => `${dec(v)}\\,\\mathrm{kN}`
export const kNmd = (v: number) => `${dec(v)}\\,\\mathrm{kN{\\cdot}m}`
export const md = (v: number) => `${dec(v)}\\,\\mathrm{m}`
export const trigTex = (t: Trig | null) => (t ? `\\${t.fn} ${t.deg}^\\circ` : '')

// Winkel der Richtung (x, y) gegen den Uhrzeigersinn ab der x-Achse, 0 ≤ α < 360
export function polarAngle(x: number, y: number): number {
  const a = (Math.atan2(y, x) * 180) / Math.PI
  return a < 0 ? a + 360 : a
}
