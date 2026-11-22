import {
  type GraphColor,
  type GraphCurve,
  type GraphFigure,
  type GraphLine,
  type GraphMistake,
  type GraphPoint,
  type GraphView,
  type Pt,
  type SweepFrame,
  type TouchSweep,
  sampleCurve,
  sampleXs,
} from '../analysis/graph.ts'
import { polyValue } from '../analysis/signChart.ts'
import { type TFn, termValue } from './tangentFns.ts'

// Bild zum Ergebnis der Frage „Tangenten“ (M13 Schritt 7a): der Graph von f mit den Tangenten (an einer Stelle über die ganze
// Breite, waagrechte als kurze Striche) und den Berührpunkten; als typischer Fehler die Gerade mit (x + x₀) bzw. die Normale.
// Seit 7b auch eine zweite Funktion g (parallele Tangenten) und Punkte in der zweiten Farbe (P bzw. Q, durch die die Tangente geht).
// Seit 7d bei der Tangente durch einen Punkt „Berührstelle ziehen“ (graph.sweep: Stellen des Reglers hier, was das Bild an einer
// Stelle zeigt in analysis/touchSweep.ts).
// Zahlen hier nur zum Zeichnen, alle Beschriftungen kommen exakt aus der Aufgabe. Gezeichnet von ui/draw/FunctionGraph.tsx.

// hit: gehört zur Lösung Nummer hit von „Berührstelle ziehen“
export type TangentLine = { readonly m: number; readonly b: number; readonly label?: string; readonly short?: number; readonly color?: GraphColor; readonly hit?: number }
export type TangentPoint = { readonly x: number; readonly y: number; readonly label?: string; readonly color?: GraphColor; readonly hit?: number }
// „Berührstelle ziehen“: der Punkt, durch den die Tangenten gehen, und die Lösungen (ganze Berührstellen) mit Namen und Satz
export type SweepSpec = {
  readonly point: Pt
  readonly pointName: string
  readonly hits: readonly { readonly x0: number; readonly name: string; readonly text: string }[]
  readonly intro: string
  readonly done: string
}

// Polstellen im Bild (Nullstellen des Nenners)
function polesOf(fn: TFn, x0: number, x1: number): number[] {
  const den = fn.f.den
  if (!den) return []
  const out: number[] = []
  for (let x = Math.ceil(x0); x <= x1; x++) if (polyValue(den.poly, x) === 0) out.push(x)
  return out
}

// Gerade y = m x + b im Ausschnitt: Stück zwischen den Rändern (null, wenn sie ihn verfehlt)
function clipLine(m: number, b: number, x0: number, x1: number, y0: number, y1: number): [Pt, Pt] | null {
  let lo = x0
  let hi = x1
  if (m !== 0) {
    const a = (y0 - b) / m
    const c = (y1 - b) / m
    lo = Math.max(lo, Math.min(a, c))
    hi = Math.min(hi, Math.max(a, c))
  } else if (b < y0 || b > y1) return null
  if (hi <= lo) return null
  return [
    [lo, m * lo + b],
    [hi, m * hi + b],
  ]
}

const MARGIN = 2.5
// Abstand der Stellen des Reglers: ein Zwanzigstel, so liegt jede ganze Berührstelle genau auf einer Stelle
export const SWEEP_STEPS_PER_UNIT = 20

// Stellen des Reglers: im Ausschnitt, wo f definiert ist und der Berührpunkt im Bild liegt (nahe einem Pol springt der Regler auf
// den anderen Ast). null, wenn eine Lösung keine Stelle hat (kommt in den Tests nicht vor).
export function touchSweep(fn: TFn, view: GraphView, spec: SweepSpec): TouchSweep | null {
  const frames: SweepFrame[] = []
  for (let k = Math.ceil(view.x0 * SWEEP_STEPS_PER_UNIT); k <= Math.floor(view.x1 * SWEEP_STEPS_PER_UNIT); k++) {
    const x = k / SWEEP_STEPS_PER_UNIT
    const y = termValue(fn.f, x)
    const m = termValue(fn.d, x)
    if (Number.isFinite(y) && Number.isFinite(m) && y >= view.y0 && y <= view.y1) frames.push([x, y, m])
  }
  const hits = spec.hits.map((h) => ({ index: frames.findIndex(([x]) => Math.abs(x - h.x0) < 1e-9), name: h.name, text: h.text }))
  if (frames.length < 2 * SWEEP_STEPS_PER_UNIT || hits.some((h) => h.index < 0)) return null
  // Start an der Stelle unter bzw. über P (typischer Fehler: P für den Berührpunkt gehalten), nie auf einer Lösung
  let start = -1
  frames.forEach(([x], i) => {
    if (hits.some((h) => h.index === i)) return
    if (start < 0 || Math.abs(x - spec.point[0]) < Math.abs(frames[start][0] - spec.point[0])) start = i
  })
  return { frames, point: spec.point, pointName: spec.pointName, hits, start, intro: spec.intro, done: spec.done }
}

export function tangentGraph(
  fn: TFn,
  lines: readonly TangentLine[],
  points: readonly TangentPoint[],
  caption: string,
  mistake?: { readonly line: TangentLine; readonly caption: string },
  margin = MARGIN,
  second?: TFn,
  sweepSpec?: SweepSpec,
): GraphFigure {
  const xs = points.map((p) => p.x)
  let x0 = Math.min(...xs) - margin
  let x1 = Math.max(...xs) + margin
  if (x1 - x0 < 6) {
    const mid = (x0 + x1) / 2
    x0 = mid - 3
    x1 = mid + 3
  }
  const poles = polesOf(fn, x0, x1)
  // Höhe: mittlere 90 % der Werte im Ausschnitt und alle Punkte
  const values = sampleXs(x0, x1)
    .flatMap((x) => [termValue(fn.f, x), ...(second ? [termValue(second.f, x)] : [])])
    .filter((y) => Number.isFinite(y))
    .sort((a, b) => a - b)
  const q = (t: number) => values[Math.min(values.length - 1, Math.max(0, Math.round(t * (values.length - 1))))]
  let y0 = Math.min(q(0.05), ...points.map((p) => p.y))
  let y1 = Math.max(q(0.95), ...points.map((p) => p.y))
  if (y1 - y0 < 4) {
    const mid = (y0 + y1) / 2
    y0 = mid - 2
    y1 = mid + 2
  }
  const pad = (y1 - y0) * 0.12
  y0 -= pad
  y1 += pad
  const limit = 4 * Math.max(Math.abs(y0), Math.abs(y1))
  const segments = sampleCurve(fn.expr, sampleXs(x0, x1), limit, poles)
  const curves: GraphCurve[] = [{ color: 'a', segments, label: 'f', expr: fn.expr }]
  if (second) curves.push({ color: 'b', segments: sampleCurve(second.expr, sampleXs(x0, x1), limit, polesOf(second, x0, x1)), label: 'g', expr: second.expr })
  const graphLines: GraphLine[] = []
  for (const l of lines) {
    const seg = l.short !== undefined ? clipLine(l.m, l.b, Math.max(x0, l.short - 1.2), Math.min(x1, l.short + 1.2), y0, y1) : clipLine(l.m, l.b, x0, x1, y0, y1)
    if (seg) graphLines.push({ from: seg[0], to: seg[1], color: l.color ?? 'r', ...(l.label ? { label: l.label } : {}), ...(l.hit !== undefined ? { hit: l.hit } : {}) })
  }
  for (const p of poles) graphLines.push({ from: [p, y0], to: [p, y1], color: 'muted', dashed: true })
  const graphPoints: GraphPoint[] = points
    .filter((p) => p.y >= y0 && p.y <= y1)
    .map((p) => ({ at: [p.x, p.y], color: p.color ?? 'r', ...(p.label ? { label: p.label } : {}), ...(p.hit !== undefined ? { hit: p.hit } : {}) }))
  let wrong: GraphMistake | undefined
  if (mistake) {
    const seg = clipLine(mistake.line.m, mistake.line.b, x0, x1, y0, y1)
    if (seg) wrong = { lines: [{ from: seg[0], to: seg[1], color: 'bad' }], points: [], caption: mistake.caption }
  }
  const view = { x0, x1, y0, y1 }
  const sweep = sweepSpec ? touchSweep(fn, view, sweepSpec) : null
  return {
    curves,
    lines: graphLines,
    points: graphPoints,
    views: [view],
    caption,
    ...(wrong ? { mistake: wrong } : {}),
    ...(sweep ? { sweep } : {}),
  }
}
