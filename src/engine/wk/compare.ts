import type { Rng } from '../random/rng.ts'
import { type AxisScale, niceScale } from './specimen.ts'
import { type CurvePoint, type TensileClass, type TensileSpec, type Xy, lupeScale, stressAtPlastic, tensileCurve, tensilePoint, yieldStrength } from './tensile.ts'

// Werkstoffe vergleichen im Zugversuch (M5 Schritt 4b-2, docs/WERKSTOFFKUNDE.md Kapitel 2 Teil 1, Rechenschemata 10 und 14):
// - Zwei Kurven A und B (Schema 10): fester heißt höheres Maximum R_m, steifer steilere Hookesche Gerade (größeres E), besser
//   umformbar mehr Bruchdehnung und kleineres Streckgrenzenverhältnis, zäher mehr Fläche unter der Kurve (Arbeit je Volumen bis
//   zum Bruch). Urteile nur, wenn der Unterschied deutlich ist (verdictOf).
// - Drei Werkstoffklassen schematisch (ohne Zahlen): Keramik steil und spröde (Gerade bis zum Bruch), Metall mittel mit Fließen,
//   Verfestigung und Einschnürung, Thermoplast flach, wenig fest, mit sehr großer Dehnung. E: Keramik > Metall > Thermoplast,
//   Bruchdehnung umgekehrt; die Zugfestigkeit des Thermoplasts liegt etwa eine Zehnerpotenz unter der des Metalls (Keramik gegen
//   Metall nie als Reihenfolge, Regeln §5).
// - Spröd- und Verformungsbruch als Bild (glatt ohne Einschnürung gegen deutliche Einschnürung).
// - Nenn- und wahre Spannung: σ = F/S₀ gegen σ_w = F/S mit dem Querschnitt im Augenblick. Bis zum Maximum dehnt sich die Probe
//   gleichmäßig bei gleichem Volumen (S = S₀/(1 + ε), σ_w = σ · (1 + ε)); in der Einschnürung schrumpft der kleinste Querschnitt
//   bis S_u = S₀ · (1 − Z), die wahre Spannung steigt dabei bis zum Bruch (Modell der App: glatt von σ_w bei R_m bis σ_B/(1 − Z)).
// Lage aller Teile der Bilder rechnen die Layout-Funktionen hier, damit Tests sie prüfen können (gezeichnet von
// ui/wk/CompareCharts.tsx; Ids „wk-vg“, „wk-wkl“, „wk-bruch“, „wk-ws“ in figures.ts).

// ---------------------------------------------------------------- Zwei Kurven A und B

export type Criterion = 'fest' | 'steif' | 'umform' | 'zaeh'
export const CRITERIA: readonly Criterion[] = ['fest', 'steif', 'umform', 'zaeh']
export type Verdict = 'A' | 'B' | 'gleich'

// Fläche unter der σ-ε-Kurve bis zum Bruch: Arbeit je Volumen in J/cm³ (σ in N/mm², ε als Zahl; 1 N/mm² = 1 J/cm³)
export function toughness(s: TensileSpec): number {
  const c = tensileCurve(s)
  let sum = 0
  for (let i = 1; i < c.length; i++) sum += ((c[i].sigma + c[i - 1].sigma) / 2) * ((c[i].eps - c[i - 1].eps) / 100)
  return sum
}

// Streckgrenzenverhältnis R_eH/R_m bzw. R_p0,2/R_m
export const yieldRatio = (s: TensileSpec) => yieldStrength(s) / s.Rm

// Wie deutlich ein Unterschied sein muss, damit die App urteilt: R_m 10 %, Bruchdehnung und Fläche 20 %, Verhältnis 0,03
export const FEST_GAP = 1.1
export const DEHN_GAP = 1.2
export const ZAEH_GAP = 1.2
export const RATIO_GAP = 0.03

const larger = (a: number, b: number, gap: number): 'A' | 'B' | null => (a >= gap * b ? 'A' : b >= gap * a ? 'B' : null)

// Urteil je Kriterium; null, wenn es nicht eindeutig ist (dann fragt keine Aufgabe danach). Umformbar nur, wenn Bruchdehnung und
// Streckgrenzenverhältnis dasselbe sagen.
export function verdictOf(a: TensileSpec, b: TensileSpec, c: Criterion): Verdict | null {
  if (c === 'fest') return larger(a.Rm, b.Rm, FEST_GAP)
  if (c === 'steif') return a.E === b.E ? 'gleich' : a.E > b.E ? 'A' : 'B'
  if (c === 'zaeh') return larger(toughness(a), toughness(b), ZAEH_GAP)
  const byA = larger(a.A, b.A, DEHN_GAP)
  const [ra, rb] = [yieldRatio(a), yieldRatio(b)]
  if (!byA || Math.abs(ra - rb) < RATIO_GAP) return null
  return byA === (ra < rb ? 'A' : 'B') ? byA : null
}

// Maße des Bilds „zwei Kurven“ und „Nenn- und wahre Spannung“ (SVG-Einheiten)
export const CURVES_PLOT = { width: 360, height: 250, x0: 50, x1: 336, y0: 22, y1: 212 } as const
export const MIN_LABEL_GAP = 18

export type CompareView = 'ganz' | 'anfang'
export type ChartCurve = {
  readonly name: string
  readonly points: readonly Xy[]
  // Fläche unter der Kurve als Vieleck (bis zur ε-Achse), nur in der ganzen Ansicht
  readonly area: readonly Xy[]
  // Lage des Namens
  readonly label: Xy
  // Bruchstelle (×), nur wenn sie im Bild liegt
  readonly end: Xy | null
}
export type CompareLayout = { readonly view: CompareView; readonly x: AxisScale; readonly y: AxisScale; readonly curves: readonly ChartCurve[] }

const toPlot = (x: AxisScale, y: AxisScale) => (p: CurvePoint): Xy => ({
  x: CURVES_PLOT.x0 + (p.eps / x.max) * (CURVES_PLOT.x1 - CURVES_PLOT.x0),
  y: CURVES_PLOT.y1 - (p.sigma / y.max) * (CURVES_PLOT.y1 - CURVES_PLOT.y0),
})

// Kurve bis zum rechten Rand (das letzte Stück endet genau am Rand)
function clipRight(points: readonly CurvePoint[], xMax: number): CurvePoint[] {
  const out: CurvePoint[] = []
  for (const p of points) {
    if (p.eps <= xMax) {
      out.push(p)
      continue
    }
    const prev = out[out.length - 1]
    if (prev) out.push({ eps: xMax, sigma: prev.sigma + ((p.sigma - prev.sigma) * (xMax - prev.eps)) / (p.eps - prev.eps) })
    break
  }
  return out
}

// Namen auseinanderrücken: liegen zwei näher als MIN_LABEL_GAP, wandert der untere nach unten
function spread(labels: Xy[]): Xy[] {
  if (labels.length === 2 && Math.hypot(labels[0].x - labels[1].x, labels[0].y - labels[1].y) < MIN_LABEL_GAP) {
    const lower = labels[0].y >= labels[1].y ? 0 : 1
    const upper = 1 - lower
    labels[lower] = { x: labels[lower].x, y: labels[upper].y + MIN_LABEL_GAP }
  }
  return labels
}

// Ganze Kurven (Bruch je mit ×, Name rechts darüber) oder großer Anfang (beide Hookeschen Geraden und der Beginn des Fließens;
// ε wie die Lupe der weicheren Kurve, σ bis 1,3 · größere Streckgrenze; Name am rechten Ende der Kurve im Bild)
export function compareLayout(specs: readonly TensileSpec[], view: CompareView): CompareLayout {
  const curves = specs.map((s) => tensileCurve(s))
  const x = view === 'ganz' ? niceScale(Math.max(...specs.map((s) => tensilePoint(s, 'bruch')!.eps))) : niceScale(Math.max(...specs.map((s) => lupeScale(s).xMax)) / 1.08)
  const y = view === 'ganz' ? niceScale(Math.max(...specs.map((s) => s.Rm)) * 1.02) : niceScale(1.3 * Math.max(...specs.map(yieldStrength)) / 1.08)
  const map = toPlot(x, y)
  const shown = curves.map((c) => (view === 'ganz' ? c : clipRight(c, x.max)))
  const labels = spread(
    shown.map((c, i) => {
      const last = map(c[c.length - 1])
      if (view === 'ganz') return { x: last.x + 9, y: last.y - 9 }
      // im Anfang: links über dem Ende der Kurve am Rand (oder über ihrem Ende, wenn sie vorher bricht)
      return { x: Math.min(last.x - 10, CURVES_PLOT.x1 - 10), y: last.y - 10 - (i === 0 ? 0 : 0) }
    }),
  )
  return {
    view,
    x,
    y,
    curves: specs.map((s, i) => {
      const points = shown[i].map(map)
      const brk = map(tensilePoint(s, 'bruch')!)
      const area = view === 'ganz' ? [...points, map({ eps: tensilePoint(s, 'bruch')!.eps, sigma: 0 }), map({ eps: 0, sigma: 0 })] : []
      return { name: String.fromCharCode(65 + i), points, area, label: labels[i], end: view === 'ganz' ? brk : null }
    }),
  }
}

// Zwei erfundene Werkstoffe A und B, deren Urteile in allen gefragten Kriterien eindeutig sind (null, wenn es nach vielen Versuchen
// nicht klappt). Gruppen gemischt: zwei Stähle (gleich steif), Stahl und Aluminium, Titan und Aluminium usw.
export function comparePair(rng: Rng, randomSpec: (rng: Rng, cls: TensileClass) => TensileSpec, classes: readonly TensileClass[], need: readonly Criterion[]): [TensileSpec, TensileSpec] | null {
  for (let attempt = 0; attempt < 60; attempt++) {
    const a = randomSpec(rng, rng.pick(classes))
    const b = randomSpec(rng, rng.pick(classes))
    if (need.every((c) => verdictOf(a, b, c) !== null)) return [a, b]
  }
  return null
}

// ---------------------------------------------------------------- Drei Werkstoffklassen (schematisch)

export type MaterialClass = 'keramik' | 'metall' | 'kunststoff'
export const MATERIAL_CLASSES: readonly MaterialClass[] = ['keramik', 'metall', 'kunststoff']
export const MATERIAL_CLASS_NAMES: Readonly<Record<MaterialClass, string>> = { keramik: 'Keramik', metall: 'Metall', kunststoff: 'Thermoplast' }
// Buchstabe in der Id („wk-wkl:kmt“: Kurve 1 Keramik, 2 Metall, 3 Thermoplast)
export const CLASS_LETTER: Readonly<Record<MaterialClass, string>> = { keramik: 'k', metall: 'm', kunststoff: 't' }

// Formen je Fassung (0 bis 3) in Einheiten von 0 bis 1 (x: Dehnung, 1 = rechter Rand; y: Spannung, 1 = oberer Rand)
type ClassShape = {
  readonly keramik: { readonly x: number; readonly y: number }
  readonly metall: { readonly yieldX: number; readonly yieldY: number; readonly maxX: number; readonly maxY: number; readonly breakX: number; readonly breakY: number }
  readonly kunststoff: { readonly yieldX: number; readonly yieldY: number; readonly flowY: number; readonly breakX: number; readonly breakY: number }
}
export const CLASS_SHAPES: readonly ClassShape[] = [
  { keramik: { x: 0.04, y: 0.74 }, metall: { yieldX: 0.06, yieldY: 0.5, maxX: 0.36, maxY: 0.88, breakX: 0.5, breakY: 0.66 }, kunststoff: { yieldX: 0.11, yieldY: 0.12, flowY: 0.1, breakX: 0.94, breakY: 0.13 } },
  { keramik: { x: 0.035, y: 0.86 }, metall: { yieldX: 0.07, yieldY: 0.46, maxX: 0.4, maxY: 0.8, breakX: 0.56, breakY: 0.6 }, kunststoff: { yieldX: 0.12, yieldY: 0.11, flowY: 0.085, breakX: 0.97, breakY: 0.1 } },
  { keramik: { x: 0.045, y: 0.66 }, metall: { yieldX: 0.065, yieldY: 0.55, maxX: 0.32, maxY: 0.92, breakX: 0.46, breakY: 0.7 }, kunststoff: { yieldX: 0.1, yieldY: 0.13, flowY: 0.11, breakX: 0.9, breakY: 0.14 } },
  { keramik: { x: 0.04, y: 0.8 }, metall: { yieldX: 0.06, yieldY: 0.42, maxX: 0.44, maxY: 0.84, breakX: 0.6, breakY: 0.62 }, kunststoff: { yieldX: 0.13, yieldY: 0.1, flowY: 0.08, breakX: 0.96, breakY: 0.11 } },
]

// Schematische Kurve einer Klasse (x, y von 0 bis 1), vom Ursprung bis zum Bruch
export function classCurve(c: MaterialClass, variant: number): { x: number; y: number }[] {
  const s = CLASS_SHAPES[variant]
  if (c === 'keramik') return [{ x: 0, y: 0 }, { x: s.keramik.x, y: s.keramik.y }]
  if (c === 'metall') {
    const m = s.metall
    const pts = [{ x: 0, y: 0 }, { x: m.yieldX, y: m.yieldY }]
    for (let i = 1; i <= 24; i++) {
      const t = i / 24
      pts.push({ x: m.yieldX + (m.maxX - m.yieldX) * t, y: m.yieldY + (m.maxY - m.yieldY) * (1 - (1 - t) ** 2) })
    }
    for (let i = 1; i <= 14; i++) {
      const t = i / 14
      pts.push({ x: m.maxX + (m.breakX - m.maxX) * t, y: m.maxY - (m.maxY - m.breakY) * t * t })
    }
    return pts
  }
  const k = s.kunststoff
  // flache Gerade bis zum Fließen, leichter Abfall (die Probe schnürt ein), lange Verstreckung bei fast gleicher Spannung, am Ende
  // leicht steigend bis zum Bruch
  const pts = [{ x: 0, y: 0 }]
  for (let i = 1; i <= 8; i++) {
    const t = i / 8
    pts.push({ x: k.yieldX * t, y: k.yieldY * (1 - (1 - t) ** 3) * 0.6 + k.yieldY * t * 0.4 })
  }
  pts.push({ x: k.yieldX + 0.06, y: k.flowY })
  for (let i = 1; i <= 10; i++) {
    const t = i / 10
    pts.push({ x: k.yieldX + 0.06 + (k.breakX - k.yieldX - 0.06) * t, y: k.flowY + (k.breakY - k.flowY) * t ** 3 })
  }
  return pts
}

// Steigung am Anfang (E schematisch), Ende (Bruchdehnung) und höchste Spannung einer schematischen Kurve
export const classSlope = (c: MaterialClass, variant: number) => {
  const pts = classCurve(c, variant)
  return pts[1].y / pts[1].x
}
export const classBreak = (c: MaterialClass, variant: number) => classCurve(c, variant).at(-1)!
export const classMax = (c: MaterialClass, variant: number) => Math.max(...classCurve(c, variant).map((p) => p.y))

export const CLASSES_PLOT = { width: 340, height: 220, x0: 34, x1: 322, y0: 20, y1: 196 } as const
export type ClassesLayout = { readonly curves: readonly { readonly cls: MaterialClass; readonly points: readonly Xy[]; readonly end: Xy; readonly label: Xy }[] }

// Kurven in Bildkoordinaten, je mit Bruch (×) und Lage des Namens bzw. der Nummer (rechts neben dem Bruch, beim Thermoplast darüber)
export function classesLayout(order: readonly MaterialClass[], variant: number): ClassesLayout {
  const { x0, x1, y0, y1 } = CLASSES_PLOT
  const map = (p: { x: number; y: number }): Xy => ({ x: x0 + p.x * (x1 - x0), y: y1 - p.y * (y1 - y0) })
  return {
    curves: order.map((cls) => {
      const points = classCurve(cls, variant).map(map)
      const end = points[points.length - 1]
      const label = cls === 'kunststoff' ? { x: end.x - 6, y: end.y - 16 } : { x: end.x + 14, y: end.y - 4 }
      return { cls, points, end, label }
    }),
  }
}

// ---------------------------------------------------------------- Spröd- und Verformungsbruch

export type FractureKind = 'sproede' | 'verformt'
export const FRACTURE_NAMES: Readonly<Record<FractureKind, string>> = { sproede: 'Sprödbruch', verformt: 'Verformungsbruch' }
// kleinster Radius an der Bruchstelle als Anteil des Radius vorher (verformt: Brucheinschnürung Z = 1 − 0,6² = 64 %)
export const FRACTURE_NECK: Readonly<Record<FractureKind, number>> = { sproede: 1, verformt: 0.6 }
export const fractureZ = (k: FractureKind) => Math.round((1 - FRACTURE_NECK[k] ** 2) * 100)

// Halbe Breite der gebrochenen Probe über dem Abstand t von der Bruchstelle (t = 0 an der Bruchfläche, t = 1 weit weg), in
// Einheiten des Radius vorher: spröde überall 1, verformt glatt eingeschnürt auf den kleinsten Radius
export function fractureRadius(k: FractureKind, t: number): number {
  const r = FRACTURE_NECK[k]
  if (r === 1) return 1
  const s = Math.min(1, Math.max(0, t / 0.55))
  return r + (1 - r) * (1 - (1 - s) ** 2)
}

// ---------------------------------------------------------------- Nenn- und wahre Spannung

export type TruePoint = { readonly eps: number; readonly nominal: number; readonly true: number }

// Bruchspannung als wahre Spannung: σ_B/(1 − Z), Z als Zahl
const trueAtBreak = (s: TensileSpec, z: number) => s.fracture / (1 - z)
// wahre Spannung am Maximum: R_m · (1 + ε) mit der Gesamtdehnung am Maximum
const trueAtMax = (s: TensileSpec) => s.Rm * (1 + tensilePoint(s, 'Rm')!.eps / 100)
// Anteil der Strecke in der Einschnürung: am Anfang flach, damit die Kurve am Maximum nicht abknickt
const neckShare = (u: number) => (u + u * u) / 2

// Passt die Brucheinschnürung Z (als Zahl) zur Kurve? Die wahre Spannung muss beim Bruch deutlich über der am Maximum liegen
export const trueValid = (s: TensileSpec, z: number) => z > 0 && z < 0.9 && trueAtBreak(s, z) >= 1.08 * trueAtMax(s)

// Wahre Spannung in der Einschnürung bei u (0 am Maximum, 1 beim Bruch)
export function trueInNeck(s: TensileSpec, z: number, u: number): { nominal: number; true: number; eps: number; area: number } {
  const ep = s.Ag + (s.A - s.Ag) * u
  const nominal = stressAtPlastic(s, ep)
  const t = trueAtMax(s) + (trueAtBreak(s, z) - trueAtMax(s)) * neckShare(u)
  // kleinster Querschnitt als Anteil von S₀: S/S₀ = σ/σ_w
  return { nominal, true: t, eps: ep + nominal / (10 * s.E), area: nominal / t }
}

// Nenn- und wahre Spannung über der Gesamtdehnung in %, vom Ursprung bis zum Bruch
export function trueStressCurve(s: TensileSpec, z: number): TruePoint[] {
  const top = tensilePoint(s, 'Rm')!
  const before = tensileCurve(s).filter((p) => p.eps < top.eps - 1e-9)
  const pts: TruePoint[] = [...before, top].map((p) => ({ eps: p.eps, nominal: p.sigma, true: p.sigma * (1 + p.eps / 100) }))
  for (let i = 1; i <= 40; i++) {
    const n = trueInNeck(s, z, i / 40)
    pts.push({ eps: n.eps, nominal: n.nominal, true: n.true })
  }
  return pts
}

export const Z_RANGE: Readonly<Record<TensileClass, readonly [number, number]>> = { baustahl: [55, 70], verguetung: [45, 60], aluminium: [25, 45], titan: [25, 40] }

// Brucheinschnürung in ganzen Prozent, die zur Kurve passt (im Bereich der Gruppe); null, wenn keine passt
export function pickZ(rng: Rng, s: TensileSpec): number | null {
  const [lo, hi] = Z_RANGE[s.cls]
  const ok = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((z) => trueValid(s, z / 100))
  return ok.length > 0 ? rng.pick(ok) : null
}

export type TrueLayout = {
  readonly x: AxisScale
  readonly y: AxisScale
  readonly nominal: readonly Xy[]
  readonly true: readonly Xy[]
  // Stelle in der Einschnürung (u in %), auf beiden Kurven
  readonly mark: { readonly nominal: Xy; readonly true: Xy; readonly values: { readonly nominal: number; readonly true: number; readonly eps: number } } | null
  readonly labels: { readonly nominal: Xy; readonly true: Xy }
}

export function trueLayout(s: TensileSpec, z: number, markU: number | null): TrueLayout {
  const pts = trueStressCurve(s, z)
  const x = niceScale(pts[pts.length - 1].eps)
  const y = niceScale(Math.max(...pts.map((p) => p.true)))
  const map = toPlot(x, y)
  const nominal = pts.map((p) => map({ eps: p.eps, sigma: p.nominal }))
  const truePts = pts.map((p) => map({ eps: p.eps, sigma: p.true }))
  let mark: TrueLayout['mark'] = null
  if (markU !== null) {
    const n = trueInNeck(s, z, markU)
    mark = { nominal: map({ eps: n.eps, sigma: n.nominal }), true: map({ eps: n.eps, sigma: n.true }), values: { nominal: n.nominal, true: n.true, eps: n.eps } }
  }
  const endN = nominal[nominal.length - 1]
  const endT = truePts[truePts.length - 1]
  return { x, y, nominal, true: truePts, mark, labels: { nominal: { x: endN.x - 4, y: endN.y + 18 }, true: { x: endT.x - 4, y: endT.y - 10 } } }
}
