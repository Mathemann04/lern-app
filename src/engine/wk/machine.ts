import { type CurvePoint, type TensileSpec, parseTensileSpec, tensileCurve, tensilePoint } from './tensile.ts'

// Zugprüfmaschine (M5 Schritt 4a-2c): Teile, ihre Namen und Aufgaben und ihre Lage im Bild. Eigene, schematische Zeichnung von
// vorn nach docs/WERKSTOFFKUNDE.md, Kapitel 2 Teil 1 („Zugversuch“: Lastrahmen, Fahrtraverse und untere Traverse, Motor,
// Steuerung, Software, Handbedienung; Zubehör Kraftmesszelle, Spannzeug, Extensometer, Schutztür), kein Folienbild. Die Engine
// rechnet je Teil die Umrisse (Vielecke in Einheiten des Bilds, MACHINE_VIEW), die Stelle seiner Nummer und den Punkt, auf den
// der Strich von der Nummer zeigt; ui/wk/MachineView.tsx zeichnet daraus. Für den Ablauf auf Knopfdruck hebt progress (0 bis 1)
// die Fahrtraverse und dehnt die Probe; ab NECK_AT schnürt sie ein, ab BREAK_AT ist sie gebrochen. Der Bildschirm der Software
// zeigt dabei die σ-ε-Kurve eines Baustahls aus tensile.ts bis zur gerade erreichten Dehnung.

export type MachinePart =
  | 'rahmen'
  | 'fahrtraverse'
  | 'kraftmesszelle'
  | 'spannzeug'
  | 'probe'
  | 'extensometer'
  | 'untere-traverse'
  | 'motor'
  | 'steuerung'
  | 'software'
  | 'handbedienung'
  | 'schutztuer'

export const MACHINE_PARTS: readonly MachinePart[] = [
  'rahmen',
  'fahrtraverse',
  'kraftmesszelle',
  'spannzeug',
  'probe',
  'extensometer',
  'untere-traverse',
  'motor',
  'steuerung',
  'software',
  'handbedienung',
  'schutztuer',
]

export const isMachinePart = (x: string): x is MachinePart => (MACHINE_PARTS as readonly string[]).includes(x)

export const MACHINE_NAMES: Readonly<Record<MachinePart, string>> = {
  rahmen: 'Lastrahmen',
  fahrtraverse: 'Fahrtraverse',
  kraftmesszelle: 'Kraftmesszelle',
  spannzeug: 'Spannzeug',
  probe: 'Probe',
  extensometer: 'Extensometer',
  'untere-traverse': 'Untere Traverse',
  motor: 'Motor',
  steuerung: 'Steuerung',
  software: 'Software',
  handbedienung: 'Handbedienung',
  schutztuer: 'Schutztür',
}

// Aufgabe jedes Teils: als Nebensatz („Tippe auf das Teil, das …“) und als Antwort („Was macht dieses Teil?“); die Probe hat keine
export const MACHINE_CLAUSES: Readonly<Partial<Record<MachinePart, string>>> = {
  rahmen: 'Traversen und Antrieb trägt und die Prüfkraft aufnimmt',
  fahrtraverse: 'gleichmäßig fährt und dabei an der Probe zieht',
  kraftmesszelle: 'die Kraft $F$ misst',
  spannzeug: 'die Probe an ihren Köpfen festhält',
  extensometer: 'die Verlängerung $\\Delta L$ der Messlänge misst',
  'untere-traverse': 'fest steht und das andere Ende der Probe hält',
  motor: 'die Fahrtraverse antreibt',
  steuerung: 'den Antrieb regelt, etwa wie schnell die Traverse fährt',
  software: 'die Messwerte aufzeichnet und die Kurve auswertet',
  handbedienung: 'die Traverse beim Einrichten von Hand fährt',
  schutztuer: 'vor wegfliegenden Bruchstücken schützt',
}

export const MACHINE_JOBS: Readonly<Partial<Record<MachinePart, string>>> = {
  rahmen: 'Trägt Traversen und Antrieb und nimmt die Prüfkraft auf',
  fahrtraverse: 'Fährt gleichmäßig und zieht dabei an der Probe',
  kraftmesszelle: 'Misst die Kraft $F$, mit der an der Probe gezogen wird',
  spannzeug: 'Hält die Probe an ihren Köpfen fest, ohne zu messen',
  extensometer: 'Misst die Verlängerung $\\Delta L$ zwischen zwei Punkten der Messlänge',
  'untere-traverse': 'Steht fest und hält das andere Ende der Probe',
  motor: 'Treibt die Fahrtraverse an',
  steuerung: 'Regelt den Antrieb, etwa wie schnell die Traverse fährt',
  software: 'Zeichnet Kraft und Verlängerung auf und wertet die Kurve aus',
  handbedienung: 'Fährt die Traverse beim Einrichten von Hand, etwa zum Einspannen',
  schutztuer: 'Schützt vor Bruchstücken, wenn die Probe bricht',
}

// ---------------------------------------------------------------- Geometrie

export type Pt = { readonly x: number; readonly y: number }
export type Poly = readonly Pt[]

export type PartGeometry = {
  // Umrisse des Teils (zugleich die Fläche zum Antippen)
  readonly polys: readonly Poly[]
  // Mitte der Nummer und Punkt am Teil, auf den ihr Strich zeigt (gleich, wenn die Nummer im Teil steht)
  readonly mark: Pt
  readonly anchor: Pt
}

export const MACHINE_VIEW = { width: 360, height: 300 } as const
// Radius der Nummern (wie SpotMark) und kleinster Abstand zweier Nummern
export const MARK_RADIUS = 9.5
export const MIN_MARK_GAP = 26

// Ablauf: Weg der Fahrtraverse bis zum Bruch, Beginn der Einschnürung und Bruch als Anteil des Ablaufs
export const TRAVEL = 12
export const BREAK_AT = 0.9
// Kennwerte des Baustahls auf dem Bildschirm (wie die Lernkarten in explain/wkCards.ts)
export const SCREEN_SPEC: TensileSpec = parseTensileSpec('b_210_355_330_2_510_18_28_420')!
const SCREEN_CURVE: readonly CurvePoint[] = tensileCurve(SCREEN_SPEC)
const EPS_BREAK = tensilePoint(SCREEN_SPEC, 'bruch')!.eps
const EPS_RM = tensilePoint(SCREEN_SPEC, 'Rm')!.eps
export const NECK_AT = (BREAK_AT * EPS_RM) / EPS_BREAK

const rect = (x: number, y: number, w: number, h: number): Poly => [
  { x, y },
  { x: x + w, y },
  { x: x + w, y: y + h },
  { x, y: y + h },
]
const shift = (poly: Poly, dy: number): Poly => poly.map((p) => ({ x: p.x, y: p.y - dy }))
const at = (x: number, y: number): Pt => ({ x, y })

// Mitte des Bilds der Maschine (Probe, Kraftmesszelle, Spannzeug)
export const AXIS_X = 128
const SHAFT_HALF = 3.5
const HEAD_HALF = 7
// Messlänge der Probe: oberes Ende des Schafts (vor dem Versuch) und unteres Ende
const SHAFT_TOP = 138
const SHAFT_BOTTOM = 194
// Schneiden des Extensometers (vor dem Versuch)
const CLIP_TOP = 149.5
const CLIP_BOTTOM = 183.5

export type MachineLayout = {
  readonly progress: number
  // Weg der Fahrtraverse nach oben, Einschnürung (0 bis 1), gebrochen?
  readonly lift: number
  readonly neck: number
  readonly broken: boolean
  readonly parts: Readonly<Record<MachinePart, PartGeometry>>
  // Höhe der beiden Schneiden des Extensometers (für die Zeichnung)
  readonly clips: readonly [number, number]
  // Kurve auf dem Bildschirm bis zur gerade erreichten Dehnung (ε in %, σ in N/mm²)
  readonly screen: readonly CurvePoint[]
}

// Schaft und Köpfe der Probe; mit Einschnürung in der Mitte der Messlänge, gebrochen in zwei Stücken
function probePolys(lift: number, neck: number, broken: boolean): Poly[] {
  const top = SHAFT_TOP - lift
  const mid = SHAFT_BOTTOM - 0.45 * (SHAFT_BOTTOM - top)
  const narrow = SHAFT_HALF - 2.2 * neck
  const r = AXIS_X + SHAFT_HALF
  const headTop = 106 - lift
  // rechte Seite von oben bis zur Einschnürung bzw. von dort nach unten; die linke ist ihr Spiegelbild
  const upperRight: Pt[] = [at(AXIS_X + HEAD_HALF, headTop), at(AXIS_X + HEAD_HALF, top - 4), at(r, top), at(r, mid - 9)]
  const lowerRight: Pt[] = [at(r, mid + 9), at(r, SHAFT_BOTTOM), at(AXIS_X + HEAD_HALF, SHAFT_BOTTOM + 4), at(AXIS_X + HEAD_HALF, 222)]
  const mirror = (pts: readonly Pt[]) => pts.map((q) => at(2 * AXIS_X - q.x, q.y)).reverse()
  if (!broken) {
    const right = [...upperRight, at(AXIS_X + narrow, mid), ...lowerRight]
    return [[...right, ...mirror(right)]]
  }
  // gebrochen: oben und unten je ein Stück, das obere ist mit der Traverse etwas weiter gefahren
  const upper = [...upperRight, at(AXIS_X + narrow, mid - 1.5)]
  const lower = [at(AXIS_X + narrow, mid + 1.5), ...lowerRight]
  return [shift([...upper, ...mirror(upper)], 2), [...lower, ...mirror(lower)]]
}

export function machineLayout(progress = 0): MachineLayout {
  const p = Math.min(1, Math.max(0, progress))
  const reached = Math.min(1, p / BREAK_AT)
  const lift = TRAVEL * reached
  const neck = Math.min(1, Math.max(0, (p - NECK_AT) / (BREAK_AT - NECK_AT)))
  const broken = p >= BREAK_AT
  // Schneiden wandern mit der Probe: die untere bleibt fast stehen, die obere hebt sich anteilig
  const stretch = (y: number) => y - lift * ((SHAFT_BOTTOM - y) / (SHAFT_BOTTOM - SHAFT_TOP))
  const clips: [number, number] = [stretch(CLIP_TOP), stretch(CLIP_BOTTOM)]
  const eps = EPS_BREAK * reached
  const screen = SCREEN_CURVE.filter((c) => c.eps <= eps)
  const gripTop: Poly = [at(112, 104), at(144, 104), at(140, 132), at(116, 132)]
  const gripBottom: Poly = [at(116, 196), at(140, 196), at(144, 224), at(112, 224)]
  const motor: Poly = Array.from({ length: 12 }, (_, i) => at(78 + 11 * Math.cos((i * Math.PI) / 6), 267 + 11 * Math.sin((i * Math.PI) / 6)))
  const parts: Record<MachinePart, PartGeometry> = {
    rahmen: { polys: [rect(40, 18, 176, 16), rect(50, 34, 10, 214), rect(196, 34, 10, 214), rect(36, 248, 184, 38)], mark: at(22, 26), anchor: at(40, 26) },
    fahrtraverse: { polys: [shift(rect(44, 72, 168, 16), lift)], mark: at(232, 80 - lift), anchor: at(212, 80 - lift) },
    kraftmesszelle: { polys: [shift(rect(116, 88, 24, 16), lift)], mark: at(92, 96 - lift), anchor: at(116, 96 - lift) },
    spannzeug: { polys: [shift(gripTop, lift), gripBottom], mark: at(92, 210), anchor: at(114, 210) },
    probe: { polys: probePolys(lift, neck, broken), mark: at(92, 166), anchor: at(AXIS_X - SHAFT_HALF, 166) },
    extensometer: {
      polys: [rect(AXIS_X + SHAFT_HALF, clips[0] - 1.5, 156 - AXIS_X - SHAFT_HALF, 3), rect(AXIS_X + SHAFT_HALF, clips[1] - 1.5, 156 - AXIS_X - SHAFT_HALF, 3), rect(154, clips[0] - 5, 8, clips[1] - clips[0] + 11)],
      mark: at(180, 167),
      anchor: at(162, 167),
    },
    'untere-traverse': { polys: [rect(44, 224, 168, 14)], mark: at(232, 231), anchor: at(212, 231) },
    motor: { polys: [motor], mark: at(108, 267), anchor: at(89, 267) },
    steuerung: { polys: [rect(254, 202, 44, 84)], mark: at(276, 264), anchor: at(276, 264) },
    software: { polys: [rect(252, 34, 98, 64), rect(296, 98, 10, 12), rect(282, 110, 38, 4)], mark: at(265, 47), anchor: at(265, 47) },
    handbedienung: { polys: [rect(318, 138, 26, 46)], mark: at(298, 161), anchor: at(318, 161) },
    schutztuer: { polys: [[at(8, 98), at(34, 106), at(34, 226), at(8, 218)]], mark: at(21, 162), anchor: at(21, 162) },
  }
  return { progress: p, lift, neck, broken, parts, clips, screen }
}

// Liegt der Punkt im Vieleck (Strahlverfahren)?
export function inPoly(pt: Pt, poly: Poly): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = [poly[i], poly[j]]
    if (a.y > pt.y !== b.y > pt.y && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

// Abstand eines Punkts vom Rand eines Vielecks
export function distanceToPoly(pt: Pt, poly: Poly): number {
  let best = Infinity
  for (let i = 0; i < poly.length; i++) {
    const [a, b] = [poly[i], poly[(i + 1) % poly.length]]
    const [dx, dy] = [b.x - a.x, b.y - a.y]
    const t = Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
    best = Math.min(best, Math.hypot(pt.x - (a.x + t * dx), pt.y - (a.y + t * dy)))
  }
  return best
}

// Teile in der Reihenfolge ihrer Nummern: von oben nach unten, auf gleicher Höhe (bis 12 Einheiten) von links nach rechts; so
// verrät die Nummer nicht, welches Teil gemeint ist
export function numberOrder(parts: readonly MachinePart[], layout = machineLayout()): MachinePart[] {
  const key = (q: MachinePart) => layout.parts[q].mark
  return [...parts].sort((a, b) => (Math.abs(key(a).y - key(b).y) > 12 ? key(a).y - key(b).y : key(a).x - key(b).x))
}
