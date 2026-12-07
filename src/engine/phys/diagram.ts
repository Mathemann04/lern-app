import type { GraphArea, GraphFigure, GraphLine, GraphPoint, GraphTick, Pt } from '../analysis/graph.ts'
import { plainLatex } from './gravity.ts'
import { unitTex, valueLatex } from './motion.ts'

// Tätigkeit „Diagramme“ (Physik, M10 Schritt 4a-1; docs/PHYSIK.md „Bewegungen geradeaus“: Steigung und Fläche im x-t-, v-t- und
// a-t-Diagramm). Ein Diagramm ist ein Streckenzug über der Zeit mit Ecken auf dem Gitter, damit sich alle Werte genau ablesen
// lassen; bei a(t) eine Treppe (a springt). Zahlen in den Einheiten der Achsen; Steigung und Fläche rechnen die Faktoren in die
// Einheit der Aufgabe um (km/min nach km/h, (km/h)·s nach m).
//
// Bild „Diagramm zum Verschieben“ (ui/phys/DiagramFigure.tsx) als reine Daten: diagramAt rechnet zu jeder Zeit des Reglers das
// Diagramm (FunctionGraph) mit Steigungsdreieck bzw. mit der Fläche bis zum Regler, die Anzeige und einen Satz für Vorlesehilfen.

const T = String.raw

export type DiaKind = 'x' | 'v' | 'a'

// ein gerades Stück von (t0, y0) bis (t1, y1)
export type DiaSegment = { readonly t0: number; readonly t1: number; readonly y0: number; readonly y1: number }

export type Diagram = {
  readonly kind: DiaKind
  // lückenlos in der Zeit (t1 eines Stücks = t0 des nächsten); y springt nur bei a(t)
  readonly segments: readonly DiaSegment[]
  // Einheiten der Achsen in Kurzschreibweise („s“, „min“, „h“; „m“, „km“, „m/s“, „km/h“, „m/s^2“)
  readonly tUnit: string
  readonly yUnit: string
  // Abstand der Gitterlinien
  readonly tStep: number
  readonly yStep: number
  // Steigung in yUnit/tUnit mal slopeFactor ist die Steigung in slopeUnit (x-t: Geschwindigkeit, v-t: Beschleunigung)
  readonly slopeUnit: string
  readonly slopeFactor: number
  // Fläche in yUnit·tUnit mal areaFactor ist die Fläche in areaUnit (v-t: Verschiebung, a-t: Änderung der Geschwindigkeit)
  readonly areaUnit: string
  readonly areaFactor: number
}

// Namen: Größe an der senkrechten Achse, Größe der Steigung und der Fläche
export const Y_NAME: Readonly<Record<DiaKind, string>> = { x: 'x', v: 'v', a: 'a' }
export const SLOPE_NAME: Readonly<Record<DiaKind, string>> = { x: 'v', v: 'a', a: T`\dot a` }
export const AREA_NAME: Readonly<Record<DiaKind, string>> = { x: '', v: T`\Delta x`, a: T`\Delta v` }
// Diagramm in Worten
export const DIA_TEX: Readonly<Record<DiaKind, string>> = { x: T`$x$-$t$-Diagramm`, v: T`$v$-$t$-Diagramm`, a: T`$a$-$t$-Diagramm` }

// ---------------------------------------------------------------- Werte

export const diaStart = (d: Diagram) => d.segments[0].t0
export const diaEnd = (d: Diagram) => d.segments.at(-1)!.t1

// Nummer des Stücks zur Zeit t (am Übergang das spätere, am Ende das letzte)
export function segmentIndexAt(d: Diagram, t: number): number {
  for (let i = 0; i < d.segments.length; i++) if (t < d.segments[i].t1 - 1e-9) return i
  return d.segments.length - 1
}
const lerp = (s: DiaSegment, t: number) => s.y0 + ((s.y1 - s.y0) * (t - s.t0)) / (s.t1 - s.t0)
export const diaValue = (d: Diagram, t: number) => lerp(d.segments[segmentIndexAt(d, t)], Math.min(Math.max(t, diaStart(d)), diaEnd(d)))
export const segSlope = (s: DiaSegment) => (s.y1 - s.y0) / (s.t1 - s.t0)

// Teil eines Stücks zwischen a und b (null, wenn sie sich nicht überlappen)
function clip(s: DiaSegment, a: number, b: number): DiaSegment | null {
  const t0 = Math.max(s.t0, a)
  const t1 = Math.min(s.t1, b)
  return t1 - t0 > 1e-12 ? { t0, t1, y0: lerp(s, t0), y1: lerp(s, t1) } : null
}

// Teile eines Stücks mit gleichem Vorzeichen (geteilt, wo es die Zeitachse schneidet)
function signParts(s: DiaSegment): DiaSegment[] {
  if (s.y0 * s.y1 >= 0) return [s]
  const tz = s.t0 + ((s.t1 - s.t0) * s.y0) / (s.y0 - s.y1)
  return [
    { t0: s.t0, t1: tz, y0: s.y0, y1: 0 },
    { t0: tz, t1: s.t1, y0: 0, y1: s.y1 },
  ]
}

// Fläche zwischen Kurve und Zeitachse von a bis b in den Einheiten der Achsen: mit Vorzeichen (unter der Achse negativ) bzw. als
// Summe der Beträge (Weg)
export function diaArea(d: Diagram, a: number, b: number): number {
  let sum = 0
  for (const s of d.segments) {
    const c = clip(s, a, b)
    if (c) sum += ((c.y0 + c.y1) / 2) * (c.t1 - c.t0)
  }
  return sum
}
export function diaPath(d: Diagram, a: number, b: number): number {
  let sum = 0
  for (const s of d.segments) {
    const c = clip(s, a, b)
    if (c) for (const p of signParts(c)) sum += Math.abs(((p.y0 + p.y1) / 2) * (p.t1 - p.t0))
  }
  return sum
}

// Zeiten, zu denen die Kurve die Zeitachse schneidet (Vorzeichenwechsel innerhalb eines Stücks)
export function zeroCrossings(d: Diagram): number[] {
  return d.segments.flatMap((s) => (s.y0 * s.y1 < 0 ? [s.t0 + ((s.t1 - s.t0) * s.y0) / (s.y0 - s.y1)] : []))
}

// Ecken des Streckenzugs (bei Sprüngen beide Punkte)
export function cornersOf(d: Diagram): Pt[] {
  const out: Pt[] = []
  for (const s of d.segments) {
    const last = out.at(-1)
    if (!last || Math.abs(last[0] - s.t0) > 1e-9 || Math.abs(last[1] - s.y0) > 1e-9) out.push([s.t0, s.y0])
    out.push([s.t1, s.y1])
  }
  return out
}

// ---------------------------------------------------------------- Diagramm der Aufgabe

export const axisName = (name: string, u: string) => T`${name} \text{ in } ${unitTex(u)}`

// Gitterlinien von lo bis hi im Abstand step, ohne 0 (dort liegt die Achse); bei mehr als max Zahlen nur jede zweite beschriftet
export function ticksOf(lo: number, hi: number, step: number, max: number): GraphTick[] {
  const out: GraphTick[] = []
  const first = Math.ceil(lo / step - 1e-9)
  const last = Math.floor(hi / step + 1e-9)
  const every = last - first + 1 > max ? 2 : 1
  for (let k = first; k <= last; k++) {
    if (k === 0) continue
    const at = Number((k * step).toPrecision(10))
    out.push(k % every === 0 ? { at, latex: plainLatex(at, 3) } : { at })
  }
  return out
}

// fester Ausschnitt: ganze Zeit, senkrecht vom kleinsten bis zum größten Wert (mit 0), oben Platz für den Namen der Achse
function viewOf(d: Diagram, extra: readonly number[] = []) {
  const ys = [0, ...d.segments.flatMap((s) => [s.y0, s.y1]), ...extra]
  const lo = Math.min(...ys)
  const hi = Math.max(...ys)
  const span = Math.max(hi - lo, d.yStep)
  const t1 = diaEnd(d)
  return { x0: -t1 * 0.09, x1: t1 * 1.05, y0: lo - span * (lo < 0 ? 0.12 : 0.1), y1: hi + span * 0.3 }
}

// das Diagramm selbst: Streckenzug in Blau mit den Ecken als Punkte, Sprünge gestrichelt, Gitter und Namen der Achsen
export function diaChart(d: Diagram, extra: { readonly lines?: readonly GraphLine[]; readonly points?: readonly GraphPoint[]; readonly areas?: readonly GraphArea[] } = {}): GraphFigure {
  const lines: GraphLine[] = d.segments.map((s) => ({ from: [s.t0, s.y0], to: [s.t1, s.y1], color: 'a' }))
  for (let i = 1; i < d.segments.length; i++) {
    const a = d.segments[i - 1]
    const b = d.segments[i]
    if (Math.abs(a.y1 - b.y0) > 1e-9) lines.push({ from: [b.t0, a.y1], to: [b.t0, b.y0], color: 'muted', dashed: true })
  }
  const points: GraphPoint[] = cornersOf(d).map((at) => ({ at, color: 'a' }))
  const view = viewOf(d)
  const yTop = Math.max(0, ...d.segments.flatMap((s) => [s.y0, s.y1]))
  const yLow = Math.min(0, ...d.segments.flatMap((s) => [s.y0, s.y1]))
  return {
    curves: [],
    lines: [...lines, ...(extra.lines ?? [])],
    points: [...points, ...(extra.points ?? [])],
    ...(extra.areas && extra.areas.length > 0 ? { areas: extra.areas } : {}),
    views: [view],
    caption: '',
    ticks: { x: ticksOf(d.tStep, diaEnd(d), d.tStep, 7), y: ticksOf(yLow, yTop, d.yStep, 7) },
    axisNames: { x: axisName('t', d.tUnit), y: axisName(Y_NAME[d.kind], d.yUnit) },
  }
}

// ---------------------------------------------------------------- Bild „Diagramm zum Verschieben“ (Ergebnis)

export type DiagramFigure = {
  readonly diagram: Diagram
  // slope: Punkt auf der Kurve mit dem Steigungsdreieck seines Stücks; area: Fläche von from bis zum Regler
  readonly mode: 'slope' | 'area'
  // Bereich des Reglers (Zeiten in tUnit); am Anfang steht er bei at (das Ergebnis der Aufgabe)
  readonly from: number
  readonly to: number
  readonly at: number
  // Startwert der Größe, deren Änderung die Fläche ist (x₀ bzw. v₀, in areaUnit): Anzeige „x = x₀ + Δx“
  readonly start?: number
  // Satz unter dem Bild (Text mit Formeln)
  readonly caption: string
}

export type DiagramState = {
  readonly graph: GraphFigure
  // Anzeige als LaTeX-Zeilen
  readonly lines: readonly string[]
  // Satz zum Stück unter dem Regler bzw. zur Fläche (Text mit Formeln), auch für Vorlesehilfen
  readonly words: string
  // Nummer des Stücks unter dem Regler (ab 1)
  readonly section: number
  // Steigung (slopeUnit) bzw. Fläche mit Vorzeichen und Weg (areaUnit) bis zum Regler
  readonly slope: number
  readonly area: number
  readonly path: number
}

const q = (x: number, u: string) => T`${valueLatex(x)}\,${unitTex(u)}`
const timeTex = (d: Diagram, t: number) => T`t = ${plainLatex(t, 2)}\,${unitTex(d.tUnit)}`

// Steigung in Worten: steigt, fällt, waagerecht (je Diagramm, was das heißt)
function slopeWords(kind: DiaKind, m: number): string {
  const sym = SLOPE_NAME[kind]
  if (Math.abs(m) < 1e-12) return kind === 'x' ? T`Waagerecht: $v = 0$, der Körper steht.` : kind === 'v' ? T`Waagerecht: $a = 0$, die Geschwindigkeit bleibt gleich.` : 'Waagerecht: Die Beschleunigung bleibt gleich.'
  if (kind === 'x') return m > 0 ? T`Steigt: $${sym} > 0$, der Körper bewegt sich in Achsrichtung.` : T`Fällt: $${sym} < 0$, der Körper bewegt sich gegen die Achsrichtung zurück.`
  return m > 0 ? T`Steigt: $${sym} > 0$, $v$ nimmt zu.` : T`Fällt: $${sym} < 0$, $v$ nimmt ab.`
}

export function diagramAt(fig: DiagramFigure, tRaw: number): DiagramState {
  const d = fig.diagram
  const t = Math.min(Math.max(tRaw, fig.from), fig.to)
  const y = diaValue(d, t)
  const i = segmentIndexAt(d, t)
  const s = d.segments[i]
  const slope = segSlope(s) * d.slopeFactor
  const marker: GraphPoint = { at: [t, y], color: 'c' }
  const yName = Y_NAME[d.kind]
  if (fig.mode === 'slope') {
    const dt = s.t1 - s.t0
    const dy = s.y1 - s.y0
    const run: GraphLine = { from: [s.t0, s.y0], to: [s.t1, s.y0], color: 'b', dashed: true, label: T`\Delta t`, labelAt: [(s.t0 + s.t1) / 2, s.y0] }
    const rise: GraphLine = { from: [s.t1, s.y0], to: [s.t1, s.y1], color: 'b', dashed: true, label: T`\Delta ${yName}`, labelAt: [s.t1, (s.y0 + s.y1) / 2] }
    const along: GraphLine = { from: [s.t0, s.y0], to: [s.t1, s.y1], color: 'c' }
    const tri: GraphLine[] = Math.abs(dy) > 1e-12 ? [run, rise, along] : [run, along]
    const shown = Math.abs(d.slopeFactor - 1) < 1e-12
    const quotient = T`\frac{${q(dy, d.yUnit)}}{${q(dt, d.tUnit)}}`
    const lines = [
      T`${timeTex(d, t)},\quad ${yName} = ${q(y, d.yUnit)}`,
      T`${SLOPE_NAME[d.kind]} = \frac{\Delta ${yName}}{\Delta t} = ${quotient} = ${shown ? '' : T`${q(dy / dt, `${d.yUnit}/${d.tUnit}`)} = `}${q(slope, d.slopeUnit)}`,
    ]
    return { graph: diaChart(d, { lines: tri, points: [marker] }), lines, words: `Abschnitt ${i + 1}. ${slopeWords(d.kind, slope)}`, section: i + 1, slope, area: 0, path: 0 }
  }
  // Fläche von from bis t, je Teil mit gleichem Vorzeichen ein Vieleck (über der Achse blau, darunter violett)
  const areas: GraphArea[] = []
  for (const seg of d.segments) {
    const c = clip(seg, fig.from, t)
    if (!c) continue
    for (const p of signParts(c)) {
      // Teile ohne Breite (Regler am Anfang) zeichnen nichts
      if (p.t1 - p.t0 < 1e-12) continue
      const mid = (p.y0 + p.y1) / 2
      if (Math.abs(mid) < 1e-12 && Math.abs(p.y0) < 1e-12) continue
      areas.push({ points: [[p.t0, 0], [p.t0, p.y0], [p.t1, p.y1], [p.t1, 0]], color: mid >= 0 ? 'a' : 'r' })
    }
  }
  const area = diaArea(d, fig.from, t) * d.areaFactor
  const path = diaPath(d, fig.from, t) * d.areaFactor
  const name = AREA_NAME[d.kind]
  const lines = [T`${timeTex(d, t)},\quad ${yName} = ${q(y, d.yUnit)}`, T`${name} = ${q(area, d.areaUnit)}`]
  const sign = d.kind === 'v' ? 'Weg' : 'Betrag'
  if (Math.abs(path - Math.abs(area)) > 1e-9 * Math.max(1, path)) lines.push(d.kind === 'v' ? T`\text{Weg } s = ${q(path, d.areaUnit)}` : T`\text{Summe der Beträge} = ${q(path, d.areaUnit)}`)
  if (fig.start !== undefined) {
    const base = d.kind === 'v' ? 'x' : 'v'
    lines.push(T`${base} = ${base}_0 + ${name} = ${q(fig.start, d.areaUnit)} + ${area < 0 ? T`(${q(area, d.areaUnit)})` : q(area, d.areaUnit)} = ${q(fig.start + area, d.areaUnit)}`)
  }
  const below = areas.some((a) => a.color === 'r')
  const words =
    d.kind === 'v'
      ? below
        ? T`Die Fläche unter der Zeitachse zählt negativ: Dort fährt der Körper zurück. Die Verschiebung ist $${valueLatex(area)}\,${unitTex(d.areaUnit)}$, der ${sign} $${valueLatex(path)}\,${unitTex(d.areaUnit)}$.`
        : T`Die Fläche unter $v(t)$ ist die Verschiebung: $${name} = ${valueLatex(area)}\,${unitTex(d.areaUnit)}$.`
      : below
        ? T`Unter der Zeitachse ist $a < 0$: Dort nimmt $v$ ab. Zusammen ändert sich $v$ um $${valueLatex(area)}\,${unitTex(d.areaUnit)}$.`
        : T`Die Fläche unter $a(t)$ ist die Änderung der Geschwindigkeit: $${name} = ${valueLatex(area)}\,${unitTex(d.areaUnit)}$.`
  const guide: GraphLine = { from: [t, 0], to: [t, y], color: 'c', dashed: true }
  return { graph: diaChart(d, { lines: [guide], points: [marker], areas }), lines, words, section: i + 1, slope, area, path }
}
