import type { DrawAngle, DrawArrow, DrawColor, DrawPoint, DrawPolygon, DrawSegment, VectorDrawing } from '../linalg/figures.ts'
import { type Vec, add, norm, sum, unitAt } from './displacement.ts'

// Kräfte addieren und zerlegen (M10 Schritt 3b-1, docs/PHYSIK.md „Kräfte“: Kräfteparallelogramm, Zerlegung, Last an zwei
// Seilen): Winkel in Grad, Vektoren in der Ebene ($x$ nach rechts, $y$ nach oben, Winkel gegen die $x$-Achse gegen den
// Uhrzeigersinn) und die Bilder als Vektor-Bild (linalg/figures.ts, gezeichnet von ui/draw/VectorFigure.tsx):
// „Kräfteparallelogramm“ (zwei Kräfte am gemeinsamen Punkt; „Abspielen“ hängt sie zum Krafteck hintereinander, „Typischen
// Fehler zeigen“ die Summe der Beträge), „Krafteck“ für drei Kräfte und das Gleichgewicht, „Zerlegen“ (Kraft mit ihren
// Komponenten), „Last an zwei Seilen“ (Lageplan mit Knoten, beim Ergebnis das geschlossene Krafteck) und „Umlenkrolle“.
// Die Bilder rechnen in den Einheiten der Aufgabe (N oder kN); die Pfeile stehen im Verhältnis der Beträge.

const T = String.raw

export const mod360 = (x: number) => ((x % 360) + 360) % 360
export const cosd = (d: number) => unitAt(d)[0]
export const sind = (d: number) => unitAt(d)[1]
const RAD = Math.PI / 180
// Richtung eines Vektors gegen die x-Achse, gegen den Uhrzeigersinn, 0° bis unter 360°
export const directionOf = (v: Vec) => mod360(Math.atan2(v[1], v[0]) / RAD)
// was der Taschenrechner mit arctan(F_y / F_x) zeigt: −90° bis 90°
export const rawArctan = (v: Vec) => Math.atan(v[1] / v[0]) / RAD
export const atanDeg = (x: number) => Math.atan(x) / RAD
export const asinDeg = (x: number) => (Math.abs(x) <= 1 ? Math.asin(x) / RAD : NaN)

// Winkel als LaTeX: unter 10° mit zwei, sonst mit einer Nachkommastelle („2{,}86^\circ“, „36{,}9^\circ“, „-53{,}1^\circ“)
export function angleTex(d: number): string {
  const digits = Math.abs(d) < 10 ? 2 : 1
  const text = Math.abs(d).toFixed(digits).replace('.', '{,}')
  return T`${d < 0 && Number(Math.abs(d).toFixed(digits)) !== 0 ? '-' : ''}${text}^\circ`
}
// so, wie der Winkel angezeigt wird (zum Vergleichen)
export const shownAngle = (d: number) => Number(d.toFixed(Math.abs(d) < 10 ? 2 : 1))
// gegebener Winkel in ganzen Grad
export const degTex = (d: number) => T`${d}^\circ`

// Kraft aus Betrag und Richtung (Grad gegen die x-Achse)
export const forceVec = (size: number, deg: number): Vec => {
  const [c, s] = unitAt(deg)
  return [size * c, size * s]
}

export type ForceVec = { readonly v: Vec; readonly tex: string }

const ORIGIN: Vec = [0, 0]
const scale = (v: Vec, k: number): Vec => [v[0] * k, v[1] * k]
const unit = (v: Vec): Vec => scale(v, 1 / norm(v))

// ---------------------------------------------------------------- Bild „Kräfteparallelogramm“

export type ParallelogramSpec = {
  readonly f1: ForceVec
  readonly f2: ForceVec
  // Winkel zwischen den Kräften (Beschriftung, z. B. „\varphi = 60^\circ“); bei 90° zeichnet das Bild ein kleines Quadrat
  readonly phiLabel?: string
  // mit Resultierender, Krafteck zum Abspielen und dem typischen Fehler „Beträge addiert“
  readonly result?: { readonly tex: string; readonly gammaLabel?: string }
  readonly caption: string
}

export function parallelogramDrawing(s: ParallelogramSpec): VectorDrawing {
  const R = add(s.f1.v, s.f2.v)
  const arrows: DrawArrow[] = [
    // der Name von F_1 außen (unter F_1), sonst stünde er über der Resultierenden
    { from: ORIGIN, to: s.f1.v, color: 'a', label: s.f1.tex, labelRight: true },
    { from: ORIGIN, to: s.f2.v, color: 'b', label: s.f2.tex },
  ]
  const segments: DrawSegment[] = []
  const angles: DrawAngle[] = []
  const extent: Vec[] = [ORIGIN, s.f1.v, s.f2.v, R]
  if (s.phiLabel && !s.result?.gammaLabel) angles.push({ at: ORIGIN, u: s.f1.v, v: s.f2.v, color: 'muted', label: s.phiLabel })
  if (!s.result) return { dim: 2, arrows, points: [{ at: ORIGIN }], segments, polygons: [], angles, caption: s.caption, extent, scene: true }
  // Parallelogramm: gestrichelte Parallelen; beim Abspielen gleitet F_2 an die Spitze von F_1 (Krafteck), dann die Resultierende
  segments.push({ from: s.f1.v, to: R, color: 'muted', dashed: true }, { from: s.f2.v, to: R, color: 'muted', dashed: true })
  arrows.push({ from: s.f1.v, to: R, color: 'b', slideFrom: ORIGIN, phase: 1 })
  arrows.push({ from: ORIGIN, to: R, color: 'r', label: s.result.tex, phase: 2 })
  if (s.result.gammaLabel) angles.push({ at: ORIGIN, u: s.f1.v, v: R, color: 'r', label: s.result.gammaLabel, phase: 2 })
  // typischer Fehler: so lang wie die Summe der Beträge, in Richtung der Resultierenden
  const wrongTip = scale(unit(R), norm(s.f1.v) + norm(s.f2.v))
  extent.push(wrongTip)
  return {
    dim: 2,
    arrows,
    points: [{ at: ORIGIN }],
    segments,
    polygons: [],
    angles,
    caption: s.caption,
    extent,
    scene: true,
    mistake: {
      arrows: [{ from: ORIGIN, to: wrongTip, color: 'bad', label: T`F_1 + F_2` }],
      segments: [],
      caption: T`Rot: ein Pfeil so lang wie die Summe der Beträge $F_1 + F_2$. So groß wäre die resultierende Kraft nur, wenn beide Kräfte in dieselbe Richtung zeigten. Hier ist sie die Diagonale des Parallelogramms und kürzer.`,
    },
  }
}

// ---------------------------------------------------------------- Bild „Krafteck“ (drei Kräfte, Gleichgewicht)

const CHAIN_COLORS: readonly DrawColor[] = ['a', 'b', 'c']

export type ChainSpec = {
  // gegebene Kräfte am gemeinsamen Punkt (Farben blau, orange, blaugrün)
  readonly forces: readonly ForceVec[]
  // gesucht: Resultierende (summe) oder die Kraft, die das Gleichgewicht hält (gleichgewicht)
  readonly mode: 'summe' | 'gleichgewicht'
  readonly asked: { readonly tex: string; readonly gammaLabel?: string }
  readonly solved: boolean
  readonly caption: string
}

export function chainDrawing(s: ChainSpec): VectorDrawing {
  const total = sum(s.forces.map((f) => f.v))
  const asked: Vec = s.mode === 'summe' ? total : scale(total, -1)
  const size = Math.max(...s.forces.map((f) => norm(f.v)), norm(asked))
  const arrows: DrawArrow[] = s.forces.map((f, i) => ({ from: ORIGIN, to: f.v, color: CHAIN_COLORS[i], label: f.tex }))
  // x-Achse als Bezug der Winkel
  const segments: DrawSegment[] = [{ from: [-0.25 * size, 0], to: [1.2 * size, 0], color: 'muted', dashed: true, label: 'x', labelAt: 1 }]
  const angles: DrawAngle[] = []
  const extent: Vec[] = [ORIGIN, [-0.25 * size, 0], [1.2 * size, 0], ...s.forces.map((f) => f.v)]
  if (s.solved) {
    // Krafteck rechts neben den Kräften: Beim Abspielen gleiten die Pfeile nacheinander dorthin, jeder an die Spitze des vorigen
    const chain: { v: Vec; color: DrawColor; tex: string }[] = s.forces.map((f, i) => ({ v: f.v, color: CHAIN_COLORS[i], tex: f.tex }))
    if (s.mode === 'gleichgewicht') chain.push({ v: asked, color: 'r', tex: s.asked.tex })
    const corners: Vec[] = [ORIGIN]
    for (const c of chain) corners.push(add(corners.at(-1)!, c.v))
    const starRight = Math.max(1.2 * size, ...s.forces.map((f) => f.v[0]), asked[0])
    const starMid = (Math.max(0, asked[1], ...s.forces.map((f) => f.v[1])) + Math.min(0, asked[1], ...s.forces.map((f) => f.v[1]))) / 2
    const left = Math.min(...corners.map((p) => p[0]))
    const mid = (Math.max(...corners.map((p) => p[1])) + Math.min(...corners.map((p) => p[1]))) / 2
    const P: Vec = [starRight + 0.35 * size - left, starMid - mid]
    chain.forEach((c, i) => {
      const from = add(P, corners[i])
      arrows.push({ from, to: add(from, c.v), color: c.color, label: c.tex, slideFrom: ORIGIN, phase: i + 1 })
      extent.push(from, add(from, c.v))
    })
    const last = chain.length
    if (s.mode === 'summe') arrows.push({ from: P, to: add(P, asked), color: 'r', label: s.asked.tex, phase: last + 1 })
    arrows.push({ from: ORIGIN, to: asked, color: 'r', label: s.asked.tex, ...(s.mode === 'summe' ? { phase: last + 1 } : {}) })
    extent.push(asked)
    if (s.asked.gammaLabel) angles.push({ at: ORIGIN, u: [1, 0], v: asked, color: 'r', label: s.asked.gammaLabel, ccw: true, ...(s.mode === 'summe' ? { phase: last + 1 } : {}) })
  }
  return { dim: 2, arrows, points: [{ at: ORIGIN }], segments, polygons: [], angles, caption: s.caption, extent, scene: true }
}

// ---------------------------------------------------------------- Bild „Zerlegen“

export type ComponentSpec = {
  readonly force: ForceVec
  // Winkel gegen die Waagerechte (x) oder gegen die Senkrechte (y)
  readonly ref: 'x' | 'y'
  readonly angleLabel: string
  readonly names: { readonly x: string; readonly y: string }
  readonly solved: boolean
  readonly caption: string
}

export function componentDrawing(s: ComponentSpec): VectorDrawing {
  const F = s.force.v
  const size = norm(F)
  const sx = Math.sign(F[0]) || 1
  const sy = Math.sign(F[1]) || 1
  const refDir: Vec = s.ref === 'x' ? [sx, 0] : [0, sy]
  // Bezugslinie gestrichelt durch den Angriffspunkt
  const segments: DrawSegment[] = [{ from: scale(refDir, -0.3 * size), to: scale(refDir, 1.15 * size), color: 'muted', dashed: true }]
  const arrows: DrawArrow[] = [{ from: ORIGIN, to: F, color: 'r', label: s.force.tex }]
  const angles: DrawAngle[] = [{ at: ORIGIN, u: scale(refDir, size), v: F, color: 'r', label: s.angleLabel }]
  const extent: Vec[] = [ORIGIN, F, scale(refDir, -0.3 * size), scale(refDir, 1.15 * size), [F[0], 0], [0, F[1]]]
  if (s.solved) {
    arrows.push({ from: ORIGIN, to: [F[0], 0], color: 'a', label: s.names.x, phase: 1 }, { from: ORIGIN, to: [0, F[1]], color: 'b', label: s.names.y, phase: 1 })
    segments.push({ from: [F[0], 0], to: F, color: 'muted', dashed: true, phase: 1 }, { from: [0, F[1]], to: F, color: 'muted', dashed: true, phase: 1 })
  }
  return { dim: 2, arrows, points: [{ at: ORIGIN }], segments, polygons: [], angles, caption: s.caption, extent, scene: true }
}

// ---------------------------------------------------------------- Bild „Last an zwei Seilen“

export type RopesSpec = {
  // Neigung des linken und des rechten Seils gegen die Waagerechte (Grad)
  readonly alpha: number
  readonly beta: number
  readonly labels: { readonly alpha: string; readonly beta: string }
  // Winkel im Text gegen die Waagerechte (x) oder gegen die Senkrechte (y): danach richten sich Bögen und Bezugslinie
  readonly ref?: 'x' | 'y'
  readonly texs: { readonly F1: string; readonly F2: string; readonly FG: string }
  // Beträge (Einheit der Aufgabe); null: Skizze mit Pfeilen ohne Maßstab (Durchhang)
  // ohne Seilkräfte (in den Schritten: ihre Länge verriete die Antwort), nur mit der Gewichtskraft
  readonly weightOnly?: boolean
  readonly forces: { readonly F1: number; readonly F2: number; readonly FG: number } | null
  // mit geschlossenem Krafteck zum Abspielen
  readonly solved: boolean
  // Durchhang-Skizze: Spannweite und Durchhang als Maße
  readonly sag?: { readonly l: string; readonly f: string }
  readonly caption: string
}

const ROPE = 3.6
const LOAD_TOP = -0.35
const LOAD_SIZE = 0.7

export function ropesDrawing(s: RopesSpec): VectorDrawing {
  const K: Vec = [0, 0]
  const d1: Vec = [-cosd(s.alpha), sind(s.alpha)]
  const d2: Vec = [cosd(s.beta), sind(s.beta)]
  const A1 = scale(d1, ROPE)
  const A2 = scale(d2, ROPE)
  const loadCenter: Vec = [0, LOAD_TOP - LOAD_SIZE / 2]
  const segments: DrawSegment[] = [
    { from: K, to: A1, color: 'muted' },
    { from: K, to: A2, color: 'muted' },
    { from: K, to: [0, LOAD_TOP], color: 'muted' },
    // Bezugslinie durch den Knoten: Waagerechte oder Senkrechte nach oben
    s.ref === 'y' ? { from: K, to: [0, Math.max(A1[1], A2[1]) * 0.8], color: 'muted', dashed: true } : { from: [A1[0] * 0.75, 0], to: [A2[0] * 0.75, 0], color: 'muted', dashed: true },
    // Halterungen an den Aufhängepunkten
    { from: add(A1, [-0.35, 0]), to: add(A1, [0.35, 0]), color: 'muted' },
    { from: add(A2, [-0.35, 0]), to: add(A2, [0.35, 0]), color: 'muted' },
  ]
  const half = LOAD_SIZE / 2
  const polygons: DrawPolygon[] = [
    {
      points: [
        [-half, LOAD_TOP],
        [half, LOAD_TOP],
        [half, LOAD_TOP - LOAD_SIZE],
        [-half, LOAD_TOP - LOAD_SIZE],
      ],
      color: 'muted',
    },
  ]
  const points: DrawPoint[] = [{ at: K }, { at: A1 }, { at: A2 }]
  const angles: DrawAngle[] =
    s.ref === 'y'
      ? [
          { at: K, u: [0, 1], v: d1, color: 'muted', label: s.labels.alpha },
          { at: K, u: [0, 1], v: d2, color: 'muted', label: s.labels.beta },
        ]
      : [
          { at: K, u: [-1, 0], v: d1, color: 'muted', label: s.labels.alpha },
          { at: K, u: [1, 0], v: d2, color: 'muted', label: s.labels.beta },
        ]
  const extent: Vec[] = [A1, A2, K, [half, LOAD_TOP - LOAD_SIZE], [-half, LOAD_TOP - LOAD_SIZE]]
  // Pfeile: Seilkräfte am Knoten längs der Seile, Gewichtskraft an der Last; ohne Beträge eine Skizze
  const k = s.forces ? 3 / Math.max(s.forces.F1, s.forces.F2, s.forces.FG) : 1
  const len = s.forces && !s.weightOnly ? { F1: k * s.forces.F1, F2: k * s.forces.F2, FG: k * s.forces.FG } : { F1: 2.2, F2: 2.2, FG: s.weightOnly && s.forces ? 1.8 : 0.9 }
  const v1 = scale(d1, len.F1)
  const v2 = scale(d2, len.F2)
  const vG: Vec = [0, -len.FG]
  const arrows: DrawArrow[] = [
    ...(s.weightOnly
      ? []
      : [
          { from: K, to: v1, color: 'a' as const, label: s.texs.F1 },
          // Name des rechten Seils außen (unter dem Seil), sonst stünde er zwischen den Seilen
          { from: K, to: v2, color: 'b' as const, label: s.texs.F2, labelRight: true as const },
        ]),
    { from: loadCenter, to: add(loadCenter, vG), color: 'c', label: s.texs.FG },
  ]
  extent.push(add(loadCenter, vG))
  if (s.sag) {
    const top = A1[1]
    segments.push({ from: [A1[0], top + 0.45], to: [A2[0], top + 0.45], color: 'muted', label: s.sag.l, labelAt: 0.5 })
    segments.push({ from: [0.25, top], to: [0.25, 0], color: 'muted', dashed: true, label: s.sag.f, labelAt: 0.5 })
    extent.push([A1[0], top + 0.45])
  }
  if (s.solved && s.forces) {
    // geschlossenes Krafteck rechts daneben: F_G, dann F_1, dann F_2 zurück zum Anfang
    const right = Math.max(A2[0], half) + 0.9
    const P: Vec = [right + len.F1 * cosd(s.alpha), Math.max(A1[1], A2[1])]
    const P1 = add(P, vG)
    const P2 = add(P1, v1)
    arrows.push(
      { from: P, to: P1, color: 'c', label: s.texs.FG, slideFrom: loadCenter, phase: 1 },
      { from: P1, to: P2, color: 'a', label: s.texs.F1, slideFrom: K, phase: 2 },
      { from: P2, to: add(P2, v2), color: 'b', label: s.texs.F2, slideFrom: K, phase: 3 },
    )
    extent.push(P, P1, P2)
  }
  return { dim: 2, arrows, points, segments, polygons, angles, caption: s.caption, extent, scene: true }
}

// ---------------------------------------------------------------- Bild „Umlenkrolle“

export type PulleySpec = {
  // Ablenkwinkel: um so viel ändert das Seil an der Rolle seine Richtung (Grad)
  readonly delta: number
  // Last hängt am Seil: das Seilstück zur Last senkrecht nach unten (mit Kiste), sonst kommt das Seil waagerecht an
  readonly hanging?: boolean
  readonly deltaLabel: string
  readonly texs: { readonly s: string; readonly A: string }
  // mit Winkel zwischen den Seilkräften, Krafteck zum Abspielen und der Kraft auf die Achse
  readonly solved?: { readonly phiLabel: string }
  readonly caption: string
}

const PULLEY_R = 0.45
const PULL = 2

export function pulleyDrawing(s: PulleySpec): VectorDrawing {
  // Laufrichtung des Seils vor der Rolle (dIn) und danach (dOut), um delta gedreht. Ohne Last kommt es waagerecht von links,
  // mit hängender Last läuft es danach senkrecht nach unten
  const base = s.hanging ? 270 + s.delta : 0
  const dIn: Vec = unitAt(base)
  const dOut: Vec = unitAt(base - s.delta)
  const circle: Vec[] = Array.from({ length: 24 }, (_, i) => scale(unitAt(i * 15), PULLEY_R))
  const segments: DrawSegment[] = [
    { from: scale(dIn, -2.5), to: scale(dIn, -PULLEY_R), color: 'muted' },
    { from: scale(dOut, PULLEY_R), to: scale(dOut, 2.5), color: 'muted' },
    // Verlängerung des ankommenden Seils: an ihr liegt der Ablenkwinkel
    { from: scale(dIn, PULLEY_R), to: scale(dIn, 1.5), color: 'muted', dashed: true },
  ]
  const pull1: Vec = scale(dIn, -PULL)
  const pull2: Vec = scale(dOut, PULL)
  const arrows: DrawArrow[] = [
    { from: ORIGIN, to: pull1, color: 'a', label: s.texs.s },
    { from: ORIGIN, to: pull2, color: 'b', label: s.texs.s },
  ]
  const angles: DrawAngle[] = [{ at: ORIGIN, u: dIn, v: dOut, color: 'muted', label: s.deltaLabel }]
  const extent: Vec[] = [scale(dIn, -2.5), scale(dOut, 2.5), scale(dIn, 1.5), [PULLEY_R, 0], [-PULLEY_R, 0], [0, PULLEY_R], [0, -PULLEY_R]]
  // die Last am Ende des senkrechten Seilstücks
  const load: Vec[] = [
    [-0.35, -2.5],
    [0.35, -2.5],
    [0.35, -3.1],
    [-0.35, -3.1],
  ]
  if (s.hanging) extent.push(...load)
  if (s.solved) {
    const A = add(pull1, pull2)
    angles.push({ at: ORIGIN, u: pull1, v: pull2, color: 'r', label: s.solved.phiLabel, phase: 1 })
    arrows.push({ from: pull1, to: A, color: 'b', slideFrom: ORIGIN, phase: 1 }, { from: ORIGIN, to: A, color: 'r', label: s.texs.A, phase: 2 })
    extent.push(A)
  }
  const polygons = [{ points: circle, color: 'muted' as const }, ...(s.hanging ? [{ points: load, color: 'muted' as const }] : [])]
  return { dim: 2, arrows, points: [{ at: ORIGIN }], segments, polygons, angles, caption: s.caption, extent, scene: true }
}
