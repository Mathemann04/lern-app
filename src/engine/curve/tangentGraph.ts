import { type GraphColor, type GraphCurve, type GraphFigure, type GraphLine, type GraphMistake, type GraphPoint, type Pt, sampleCurve, sampleXs } from '../analysis/graph.ts'
import { polyValue } from '../analysis/signChart.ts'
import { type TFn, termValue } from './tangentFns.ts'

// Bild zum Ergebnis der Frage „Tangenten“ (M13 Schritt 7a): der Graph von f mit den Tangenten (an einer Stelle über die ganze
// Breite, waagrechte als kurze Striche) und den Berührpunkten; als typischer Fehler die Gerade mit (x + x₀) bzw. die Normale.
// Zahlen hier nur zum Zeichnen, alle Beschriftungen kommen exakt aus der Aufgabe. Gezeichnet von ui/draw/FunctionGraph.tsx. Seit 7b
// auch mit einer zweiten Funktion g (parallele Tangenten) und Geraden in einer anderen Farbe.

export type TangentLine = { readonly m: number; readonly b: number; readonly label?: string; readonly short?: number; readonly color?: GraphColor }
export type TangentPoint = { readonly x: number; readonly y: number; readonly label?: string }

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

// mistake: rote Gerade des typischen Fehlers; margin: Rand links und rechts der Punkte; second: zweite Funktion g; focus: Höhe nur aus den
// Punkten und kurzen Strichen (bei parallelen Tangenten, sonst überwiegen steile Äste von e^x das Bild)
export type TangentGraphOptions = { readonly mistake?: { readonly line: TangentLine; readonly caption: string }; readonly margin?: number; readonly second?: TFn; readonly focus?: boolean }

// Ort für den Namen einer Geraden: möglichst weit weg von den Punkten und anderen Namen, im Bild
function labelSpot(l: TangentLine, view: { x0: number; x1: number; y0: number; y1: number }, avoid: readonly Pt[]): Pt | undefined {
  const [w, h] = [view.x1 - view.x0, view.y1 - view.y0]
  let best: { at: Pt; score: number } | undefined
  for (const t of [0.85, 0.15, 0.7, 0.3, 0.58]) {
    const x = view.x0 + t * w
    const y = l.m * x + l.b
    if (y < view.y0 + 0.1 * h || y > view.y1 - 0.08 * h) continue
    const score = Math.min(1, ...avoid.map(([ax, ay]) => Math.hypot((ax - x) / w, (ay - y) / h)))
    if (!best || score > best.score + 1e-9) best = { at: [x, y], score }
  }
  return best?.at
}

export function tangentGraph(fn: TFn, lines: readonly TangentLine[], points: readonly TangentPoint[], caption: string, opts: TangentGraphOptions = {}): GraphFigure {
  const { mistake, second, focus } = opts
  const margin = opts.margin ?? MARGIN
  const xs = points.map((p) => p.x)
  let x0 = Math.min(...xs) - margin
  let x1 = Math.max(...xs) + margin
  if (x1 - x0 < 6) {
    const mid = (x0 + x1) / 2
    x0 = mid - 3
    x1 = mid + 3
  }
  const poles = polesOf(fn, x0, x1)
  // Höhe: mittlere 90 % der Werte im Ausschnitt (beider Funktionen) und alle Punkte
  const values = sampleXs(x0, x1)
    .flatMap((x) => [termValue(fn.f, x), ...(second ? [termValue(second.f, x)] : [])])
    .filter((y) => Number.isFinite(y))
    .sort((a, b) => a - b)
  const q = (t: number) => values[Math.min(values.length - 1, Math.max(0, Math.round(t * (values.length - 1))))]
  const ends = lines.filter((l) => l.short !== undefined).flatMap((l) => [l.m * (l.short! - 1.2) + l.b, l.m * (l.short! + 1.2) + l.b])
  let y0 = focus ? Math.min(...ends, ...points.map((p) => p.y)) : Math.min(q(0.05), ...points.map((p) => p.y))
  let y1 = focus ? Math.max(...ends, ...points.map((p) => p.y)) : Math.max(q(0.95), ...points.map((p) => p.y))
  if (y1 - y0 < 4) {
    const mid = (y0 + y1) / 2
    y0 = mid - 2
    y1 = mid + 2
  }
  const pad = (y1 - y0) * (focus ? 0.25 : 0.12)
  y0 -= pad
  y1 += pad
  const limit = 4 * Math.max(Math.abs(y0), Math.abs(y1))
  const segments = sampleCurve(fn.expr, sampleXs(x0, x1), limit, poles)
  const curves: GraphCurve[] = [{ color: 'a', segments, label: 'f', expr: fn.expr }]
  if (second) curves.push({ color: 'b', segments: sampleCurve(second.expr, sampleXs(x0, x1), limit, polesOf(second, x0, x1)), label: 'g', expr: second.expr })
  const graphLines: GraphLine[] = []
  const taken: Pt[] = points.map((p) => [p.x, p.y])
  for (const l of lines) {
    const seg = l.short !== undefined ? clipLine(l.m, l.b, Math.max(x0, l.short - 1.2), Math.min(x1, l.short + 1.2), y0, y1) : clipLine(l.m, l.b, x0, x1, y0, y1)
    if (!seg) continue
    const at = l.label && l.short === undefined ? labelSpot(l, { x0, x1, y0, y1 }, taken) : undefined
    if (at) taken.push(at)
    graphLines.push({ from: seg[0], to: seg[1], color: l.color ?? 'r', ...(l.label ? { label: l.label } : {}), ...(at ? { labelAt: at } : {}) })
  }
  for (const p of poles) graphLines.push({ from: [p, y0], to: [p, y1], color: 'muted', dashed: true })
  const graphPoints: GraphPoint[] = points.filter((p) => p.y >= y0 && p.y <= y1).map((p) => ({ at: [p.x, p.y], color: 'r', ...(p.label ? { label: p.label } : {}) }))
  let wrong: GraphMistake | undefined
  if (mistake) {
    const seg = clipLine(mistake.line.m, mistake.line.b, x0, x1, y0, y1)
    if (seg) wrong = { lines: [{ from: seg[0], to: seg[1], color: 'bad' }], points: [], caption: mistake.caption }
  }
  return {
    curves,
    lines: graphLines,
    points: graphPoints,
    views: [{ x0, x1, y0, y1 }],
    caption,
    ...(wrong ? { mistake: wrong } : {}),
  }
}
