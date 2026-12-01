import { type CurvePoint, type TensileSpec, tensileCurve, tensilePoint } from './tensile.ts'

// Proben und Schraubenklassen im Zugversuch (M5 Schritt 4b-1, docs/WERKSTOFFKUNDE.md Kapitel 2 Teil 1, Rechenschemata 8, 9 und 12):
// - Proportionalstäbe: kurz L₀ = 5 · d₀ = 5,65 · √S₀, lang L₀ = 10 · d₀ = 11,3 · √S₀. Für Rundproben gilt beides (5,65 · √(π/4) ≈ 5,01),
//   für Flachproben nur die Form mit √S₀ und S₀ = a₀ · b₀ (Dicke mal Breite).
// - Festigkeitsklassen von Schrauben „x.y“: R_m = 100 · x und R_e = 10 · x · y in N/mm², das Streckgrenzenverhältnis ist y/10.
// - Kraft und Verlängerung verschiedener Proben aus demselben Werkstoff: Die σ-ε-Kurve ist dieselbe; k-facher Querschnitt gibt
//   k-fache Kraft, k-fache Messlänge k-fache Verlängerung. Das gilt bis zur Höchstkraft; danach schnürt die Probe nur an einer
//   Stelle ein, und die Verlängerung wächst nicht mehr mit der Messlänge (darum A₁₀ < A₅).
// Lage der Kurven im Bild „Kraft und Verlängerung“ rechnet forceLayout, damit Tests sie prüfen können (gezeichnet von
// ui/wk/ForceChart.tsx, Bild „wk-kv:…“ in figures.ts; die Probe selbst zeichnet ui/wk/SpecimenView.tsx, Bild „wk-pr:…“).

// ---------------------------------------------------------------- Proportionalstäbe

export type GaugeKind = 'kurz' | 'lang'
export const GAUGE_KINDS: readonly GaugeKind[] = ['kurz', 'lang']
// Faktor vor d₀ (Rundprobe) und vor √S₀ (als Text, damit die Rechnungen genau damit rechnen)
export const ROUND_FACTOR: Readonly<Record<GaugeKind, number>> = { kurz: 5, lang: 10 }
export const ROOT_FACTOR: Readonly<Record<GaugeKind, string>> = { kurz: '5.65', lang: '11.3' }
// Index der Bruchdehnung (A₅, A₁₀) und Name
export const GAUGE_INDEX: Readonly<Record<GaugeKind, string>> = { kurz: '5', lang: '10' }
export const GAUGE_NAMES: Readonly<Record<GaugeKind, string>> = { kurz: 'kurzer Proportionalstab', lang: 'langer Proportionalstab' }
// zweiter Fall (des …) und Mehrzahl
export const GAUGE_GENITIVE: Readonly<Record<GaugeKind, string>> = { kurz: 'kurzen Proportionalstabs', lang: 'langen Proportionalstabs' }
export const GAUGE_PLURAL: Readonly<Record<GaugeKind, string>> = { kurz: 'kurze Proportionalstäbe', lang: 'lange Proportionalstäbe' }
export const otherGauge = (g: GaugeKind): GaugeKind => (g === 'kurz' ? 'lang' : 'kurz')

export const circleArea = (d: number) => (Math.PI * d * d) / 4
// Messlänge in mm: Rundprobe aus dem Durchmesser, sonst aus dem Querschnitt
export const roundGauge = (d0: number, g: GaugeKind) => ROUND_FACTOR[g] * d0
export const rootGauge = (s0: number, g: GaugeKind) => Number(ROOT_FACTOR[g]) * Math.sqrt(s0)

// ---------------------------------------------------------------- Festigkeitsklassen von Schrauben

export type BoltClass = { readonly x: number; readonly y: number }
// Übliche Klassen für Schrauben aus Stahl (frei zugängliche Norm für Schrauben, Festigkeitsklassen 4.6 bis 12.9)
export const BOLT_CLASSES: readonly BoltClass[] = [
  { x: 4, y: 6 },
  { x: 4, y: 8 },
  { x: 5, y: 6 },
  { x: 5, y: 8 },
  { x: 6, y: 8 },
  { x: 8, y: 8 },
  { x: 9, y: 8 },
  { x: 10, y: 9 },
  { x: 12, y: 9 },
]
// Name wie auf dem Kopf der Schraube (Punkt, kein Dezimalkomma: die Klasse ist ein Kennzeichen, keine Zahl)
export const boltName = (c: BoltClass) => `${c.x}.${c.y}`
export const boltRm = (c: BoltClass) => 100 * c.x
export const boltRe = (c: BoltClass) => 10 * c.x * c.y
export const boltByName = (name: string) => BOLT_CLASSES.find((c) => boltName(c) === name)
// Klassen nach steigender Streckgrenze
export const BOLTS_BY_RE: readonly BoltClass[] = [...BOLT_CLASSES].sort((a, b) => boltRe(a) - boltRe(b))
// schwächste Klasse, deren Streckgrenze die Spannung σ in N/mm² trägt; null, wenn keine reicht
export const weakestBoltFor = (sigma: number) => BOLTS_BY_RE.find((c) => boltRe(c) >= sigma) ?? null

// ---------------------------------------------------------------- Kraft und Verlängerung verschiedener Proben

// Probe: Querschnitt S₀ in mm², Messlänge L₀ in mm; d0 nur bei Rundproben (für die Beschriftung)
export type Probe = { readonly s0: number; readonly l0: number; readonly d0?: number }
export const roundProbe = (d0: number, l0: number): Probe => ({ s0: circleArea(d0), l0, d0 })

// Stelle, an der zwei Proben verglichen werden: Höchstkraft (bei R_m) oder Beginn des Fließens (R_eH bzw. R_p0,2)
export type MarkKind = 'max' | 'streck'
export function markPointOf(s: TensileSpec, kind: MarkKind): CurvePoint {
  const p = kind === 'max' ? tensilePoint(s, 'Rm') : s.yield.kind === 'ausgepraegt' ? tensilePoint(s, 'ReH') : tensilePoint(s, 'Rp')
  return p!
}

export type ForcePoint = { readonly dl: number; readonly f: number }
// Verlängerung in mm und Kraft in kN zu einem Punkt der σ-ε-Kurve (ε in %, σ in N/mm²)
export const forcePoint = (p: CurvePoint, probe: Probe): ForcePoint => ({ dl: (p.eps / 100) * probe.l0, f: (p.sigma * probe.s0) / 1000 })

// σ-ε-Kurve bis zur Höchstkraft (danach gilt das Umrechnen nicht mehr)
export function curveToMax(s: TensileSpec): CurvePoint[] {
  const top = tensilePoint(s, 'Rm')!
  const pts = tensileCurve(s).filter((p) => p.eps < top.eps - 1e-9)
  return [...pts, top]
}

// ---------------------------------------------------------------- Bild „Kraft und Verlängerung“

export const FORCE_PLOT = { width: 360, height: 240, x0: 52, x1: 340, y0: 22, y1: 204 } as const
export type AxisScale = { readonly max: number; readonly step: number }
export type PlotXy = { readonly x: number; readonly y: number }

// Achse mit glatten Strichen: Schritt 1, 2, 2,5 oder 5 mal eine Zehnerpotenz, vier bis acht Striche, etwas Luft über dem größten Wert
export function niceScale(value: number): AxisScale {
  const top = value * 1.08
  const base = 10 ** Math.floor(Math.log10(top / 4))
  for (const m of [1, 2, 2.5, 5, 10, 20]) {
    const step = m * base
    if (top / step <= 8) return { max: Math.ceil(top / step - 1e-9) * step, step }
  }
  return { max: top, step: top / 5 }
}

export type ForceCurveLayout = {
  readonly probe: Probe
  // Kurve in Bildkoordinaten: Kraft über Verlängerung und Spannung über Dehnung (gleich viele Punkte, zum Überblenden)
  readonly force: readonly PlotXy[]
  readonly strain: readonly PlotXy[]
  // Stelle der Aufgabe (Höchstkraft oder Beginn des Fließens) in beiden Ansichten und als Werte
  readonly mark: { readonly force: PlotXy; readonly strain: PlotXy; readonly at: ForcePoint } | null
}
export type ForceLayout = {
  readonly force: { readonly x: AxisScale; readonly y: AxisScale }
  readonly strain: { readonly x: AxisScale; readonly y: AxisScale }
  readonly curves: readonly ForceCurveLayout[]
}

export function forceLayout(s: TensileSpec, probes: readonly Probe[], mark: MarkKind | null): ForceLayout {
  const { x0, x1, y0, y1 } = FORCE_PLOT
  const curve = curveToMax(s)
  const top = curve[curve.length - 1]
  const tops = probes.map((p) => forcePoint(top, p))
  const fx = niceScale(Math.max(...tops.map((t) => t.dl)))
  const fy = niceScale(Math.max(...tops.map((t) => t.f)))
  const sx = niceScale(top.eps)
  const sy = niceScale(top.sigma)
  const at = (x: number, y: number, ax: AxisScale, ay: AxisScale): PlotXy => ({ x: x0 + (x / ax.max) * (x1 - x0), y: y1 - (y / ay.max) * (y1 - y0) })
  const toForce = (p: CurvePoint, probe: Probe) => {
    const q = forcePoint(p, probe)
    return at(q.dl, q.f, fx, fy)
  }
  const toStrain = (p: CurvePoint) => at(p.eps, p.sigma, sx, sy)
  const point = mark ? markPointOf(s, mark) : null
  return {
    force: { x: fx, y: fy },
    strain: { x: sx, y: sy },
    curves: probes.map((probe) => ({
      probe,
      force: curve.map((p) => toForce(p, probe)),
      strain: curve.map(toStrain),
      mark: point ? { force: toForce(point, probe), strain: toStrain(point), at: forcePoint(point, probe) } : null,
    })),
  }
}
