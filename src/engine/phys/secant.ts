import type { GraphCurve, GraphFigure, GraphLine, GraphPoint, GraphView, Pt } from '../analysis/graph.ts'
import { type Expr, add, div, mul, num, pow, variable } from '../expr/types.ts'
import { SLOPE_NAME, Y_NAME, axisName, ticksOf } from './diagram.ts'
import { plainLatex, ratOf } from './gravity.ts'
import { unitTex, valueLatex } from './motion.ts'

// Tätigkeit „Diagramme“, Baustein „Sekante und Tangente“ (Physik, M10 Schritt 4a-2; docs/PHYSIK.md „Bewegungen geradeaus“: mittlere
// Geschwindigkeit = Steigung der Sekante, momentane = Steigung der Tangente). Ein gekrümmtes x-t- oder v-t-Diagramm ist eine Parabel
// (gleichmäßig beschleunigt bzw. gleichmäßig wachsende oder sinkende Beschleunigung) oder eine Sättigungskurve y = top · t/(t + τ)
// (Anfahren, die Beschleunigung wird immer kleiner). Zahlen in den Einheiten der Achsen; slopeFactor rechnet die Steigung in die
// Einheit der Aufgabe um (km/min nach km/h, (km/h)/s nach m/s²).
//
// Bild „Sekante wird zur Tangente“ (ui/phys/SecantFigure.tsx) als reine Daten: secantAt rechnet zu jeder Stelle des Reglers das
// Diagramm (FunctionGraph) mit Sekante PQ und Steigungsdreieck bzw. mit der Tangente, die Anzeige und einen Satz für Vorlesehilfen.

const T = String.raw

export type CurveShape =
  // y = Σ c_k t^k
  | { readonly type: 'poly'; readonly c: readonly number[] }
  // y = top · t/(t + tau): beginnt bei 0 mit der Steigung top/tau und nähert sich top
  | { readonly type: 'sat'; readonly top: number; readonly tau: number }

export type CurveDiagram = {
  readonly kind: 'x' | 'v'
  readonly shape: CurveShape
  // gezeigt von t = 0 bis end
  readonly end: number
  // Einheiten der Achsen in Kurzschreibweise, Abstand der Gitterlinien, Einheit der Steigung (wie phys/diagram.ts)
  readonly tUnit: string
  readonly yUnit: string
  readonly tStep: number
  readonly yStep: number
  readonly slopeUnit: string
  readonly slopeFactor: number
  // Kasten an der senkrechten Achse (auf Gitterlinien, mit 0): Geraden enden an seinem Rand
  readonly yLo: number
  readonly yHi: number
}

const r12 = (x: number) => Number(x.toPrecision(12))

function shapeValue(s: CurveShape, t: number): number {
  return s.type === 'poly' ? s.c.reduce((sum, k, i) => sum + k * t ** i, 0) : (s.top * t) / (t + s.tau)
}
export const curveValue = (c: CurveDiagram, t: number) => shapeValue(c.shape, t)
// Steigung in den Einheiten der Achsen (yUnit/tUnit)
export function curveSlope(c: CurveDiagram, t: number): number {
  const s = c.shape
  return s.type === 'poly' ? s.c.slice(1).reduce((sum, k, i) => sum + k * (i + 1) * t ** i, 0) : (s.top * s.tau) / (t + s.tau) ** 2
}
// Krümmung: Vorzeichen der zweiten Ableitung (nach oben gekrümmt +1, nach unten −1)
export function curveBend(c: CurveDiagram, t: number): number {
  const s = c.shape
  const second = s.type === 'poly' ? s.c.slice(2).reduce((sum, k, i) => sum + k * (i + 2) * (i + 1) * t ** i, 0) : (-2 * s.top * s.tau) / (t + s.tau) ** 3
  return Math.abs(second) < 1e-12 ? 0 : Math.sign(second)
}
// Steigung der Sekante zwischen a und b (Einheiten der Achsen)
export const chordSlope = (c: CurveDiagram, a: number, b: number) => (curveValue(c, b) - curveValue(c, a)) / (b - a)

// Kurve mit Kasten: Gitterlinien unter dem kleinsten und über dem größten Wert (mit 0 und den Werten in extra, etwa Punkten einer
// Tangente, die abgelesen werden sollen)
export function makeCurve(base: Omit<CurveDiagram, 'yLo' | 'yHi'>, extra: readonly number[] = []): CurveDiagram {
  const ys = [0, ...extra]
  for (let i = 0; i <= 200; i++) ys.push(shapeValue(base.shape, (base.end * i) / 200))
  const lo = Math.floor(Math.min(...ys) / base.yStep + 1e-9) * base.yStep
  const hi = Math.ceil(Math.max(...ys) / base.yStep - 1e-9) * base.yStep
  return { ...base, yLo: r12(lo), yHi: r12(hi) }
}

// die Kurve als Term in x (für Tests: Stützstellen liegen auf ihr)
export function curveExpr(c: CurveDiagram): Expr {
  const x = variable('x')
  const s = c.shape
  if (s.type === 'sat') return div(mul(num(ratOf(s.top)), x), add(x, num(ratOf(s.tau))))
  const terms: Expr[] = []
  s.c.forEach((k, i) => {
    if (Math.abs(k) < 1e-15) return
    const coef = num(ratOf(k))
    terms.push(i === 0 ? coef : mul(coef, i === 1 ? x : pow(x, num(i))))
  })
  return terms.length === 0 ? num(0) : add(...terms)
}

// Gerade durch p mit der Steigung m (Einheiten der Achsen), abgeschnitten am Kasten [0, end] × [yLo, yHi]; null, wenn sie ihn verfehlt
export function clipLine(c: CurveDiagram, p: Pt, m: number): readonly [Pt, Pt] | null {
  let lo = 0
  let hi = c.end
  if (Math.abs(m) > 1e-12) {
    const ta = p[0] + (c.yLo - p[1]) / m
    const tb = p[0] + (c.yHi - p[1]) / m
    lo = Math.max(lo, Math.min(ta, tb))
    hi = Math.min(hi, Math.max(ta, tb))
  } else if (p[1] < c.yLo - 1e-9 || p[1] > c.yHi + 1e-9) return null
  if (hi - lo < 1e-9) return null
  return [
    [lo, p[1] + m * (lo - p[0])],
    [hi, p[1] + m * (hi - p[0])],
  ]
}

// fester Ausschnitt wie bei den Streckenzügen: ganze Zeit, senkrecht der Kasten, oben Platz für den Namen der Achse
export function curveView(c: CurveDiagram): GraphView {
  const span = Math.max(c.yHi - c.yLo, c.yStep)
  return { x0: -c.end * 0.09, x1: c.end * 1.05, y0: c.yLo - span * (c.yLo < 0 ? 0.12 : 0.1), y1: c.yHi + span * 0.3 }
}

const SAMPLES = 160
export function curveSamples(c: CurveDiagram): Pt[] {
  return Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const t = (c.end * i) / SAMPLES
    return [t, curveValue(c, t)] as Pt
  })
}

// das Diagramm selbst: Kurve in Blau, Gitter und Namen der Achsen, dazu Linien und Punkte
export function curveChart(c: CurveDiagram, extra: { readonly lines?: readonly GraphLine[]; readonly points?: readonly GraphPoint[] } = {}): GraphFigure {
  const curve: GraphCurve = { color: 'a', segments: [curveSamples(c)], expr: curveExpr(c) }
  return {
    curves: [curve],
    lines: [...(extra.lines ?? [])],
    points: [...(extra.points ?? [])],
    views: [curveView(c)],
    caption: '',
    ticks: { x: ticksOf(c.tStep, c.end, c.tStep, 7), y: ticksOf(c.yLo, c.yHi, c.yStep, 7) },
    axisNames: { x: axisName('t', c.tUnit), y: axisName(Y_NAME[c.kind], c.yUnit) },
  }
}

// Gerade als Linie des Diagramms (am Kasten abgeschnitten)
export function lineOf(c: CurveDiagram, p: Pt, m: number, style: Omit<GraphLine, 'from' | 'to'>): GraphLine[] {
  const seg = clipLine(c, p, m)
  return seg ? [{ ...style, from: seg[0], to: seg[1] }] : []
}

// ---------------------------------------------------------------- Bild „Sekante wird zur Tangente“ (Ergebnis)

export type SecantFigure = {
  readonly curve: CurveDiagram
  // secant: P fest bei t0, Q am Regler, Sekante PQ mit Steigungsdreieck (Q auf P: Tangente);
  // tangent: Tangente im Berührpunkt B am Regler, wahlweise mit einer festen Sekante P₁P₂ zum Vergleich
  readonly mode: 'secant' | 'tangent'
  readonly t0: number
  // Bereich des Reglers (Zeiten in tUnit); am Anfang steht er bei at (dem Ergebnis der Aufgabe)
  readonly from: number
  readonly to: number
  readonly at: number
  // Ablauf des Knopfs („Q an P heranführen“ bzw. „Tangente wandern lassen“): von, bis
  readonly run: readonly [number, number]
  // tangent: feste Sekante zwischen zwei Zeitpunkten
  readonly chord?: readonly [number, number]
  // Satz unter dem Bild (Text mit Formeln)
  readonly caption: string
}

export type SecantState = {
  readonly graph: GraphFigure
  // Anzeige als LaTeX-Zeilen
  readonly lines: readonly string[]
  // Satz für Vorlesehilfen (Text mit Formeln)
  readonly words: string
  readonly t: number
  // secant: Q liegt auf P
  readonly touching: boolean
  // in slopeUnit: secant Steigung der Sekante PQ (auf P die der Tangente), tangent Steigung der Tangente
  readonly slope: number
  // Steigung der Tangente in P bzw. in B (slopeUnit)
  readonly tangent: number
  // Steigung der festen Sekante (slopeUnit) und ob die Tangente zu ihr parallel ist
  readonly chord: number | null
  readonly parallel: boolean
}

const clamp = (t: number, fig: SecantFigure) => Math.min(Math.max(t, fig.from), fig.to)
// Einrasten: in der Nähe von P und vom Ergebnis der Aufgabe springt der Regler genau dorthin
const SNAP = 0.015
export function snapSecant(fig: SecantFigure, raw: number): number {
  const t = clamp(raw, fig)
  const span = fig.to - fig.from
  for (const s of [fig.t0, fig.at]) if (Math.abs(t - s) <= SNAP * span) return s
  return t
}

const qty = (x: number, u: string) => T`${valueLatex(x)}\,${unitTex(u)}`
const tTex = (c: CurveDiagram, t: number) => T`${plainLatex(t, 2)}\,${unitTex(c.tUnit)}`
const MEAN: Readonly<Record<CurveDiagram['kind'], string>> = { x: T`\bar v`, v: T`\bar a` }
const WHAT: Readonly<Record<CurveDiagram['kind'], string>> = { x: 'Geschwindigkeit', v: 'Beschleunigung' }

// Steigung mit Einheiten: Quotient in den Einheiten der Achsen, wenn nötig umgerechnet
function slopeChain(c: CurveDiagram, dy: number, dt: number): string {
  const shown = Math.abs(c.slopeFactor - 1) < 1e-12
  const raw = dy / dt
  return T`\frac{${qty(dy, c.yUnit)}}{${qty(dt, c.tUnit)}} = ${shown ? '' : T`${qty(raw, `${c.yUnit}/${c.tUnit}`)} = `}${qty(raw * c.slopeFactor, c.slopeUnit)}`
}

export function secantAt(fig: SecantFigure, raw: number): SecantState {
  const c = fig.curve
  const t = clamp(raw, fig)
  const yName = Y_NAME[c.kind]
  const sym = SLOPE_NAME[c.kind]
  const f = c.slopeFactor
  if (fig.mode === 'secant') {
    const span = fig.to - fig.from
    const touching = Math.abs(t - fig.t0) <= 1e-9 * Math.max(1, span)
    const P: Pt = [fig.t0, curveValue(c, fig.t0)]
    const mP = curveSlope(c, fig.t0)
    const tangent = mP * f
    const pointP: GraphPoint = { at: P, color: 'a', label: 'P' }
    const tangentText = T`\text{Tangente in } P\colon\ ${sym} = ${qty(tangent, c.slopeUnit)}`
    if (touching) {
      return {
        graph: curveChart(c, { lines: lineOf(c, P, mP, { color: 'r' }), points: [pointP] }),
        lines: [T`t_P = ${tTex(c, fig.t0)}`, tangentText],
        words: T`$Q$ liegt auf $P$: Aus der Sekante ist die Tangente geworden. Ihre Steigung ist die ${WHAT[c.kind]} im Moment $t_P$.`,
        t,
        touching,
        slope: tangent,
        tangent,
        chord: null,
        parallel: false,
      }
    }
    const Q: Pt = [t, curveValue(c, t)]
    const [A, B] = Q[0] < P[0] ? [Q, P] : [P, Q]
    const [nA, nB] = Q[0] < P[0] ? ['Q', 'P'] : ['P', 'Q']
    const dy = B[1] - A[1]
    const dt = B[0] - A[0]
    const m = dy / dt
    const run: GraphLine = { from: A, to: [B[0], A[1]], color: 'b', dashed: true, label: T`\Delta t`, labelAt: [(A[0] + B[0]) / 2, A[1]] }
    const rise: GraphLine = { from: [B[0], A[1]], to: B, color: 'b', dashed: true, label: T`\Delta ${yName}`, labelAt: [B[0], (A[1] + B[1]) / 2] }
    const tri = Math.abs(dy) > 1e-9 * Math.max(1, Math.abs(c.yHi - c.yLo)) ? [run, rise] : [run]
    const lines = [...lineOf(c, P, mP, { color: 'r', dashed: true }), ...lineOf(c, P, m, { color: 'c' }), ...tri]
    return {
      graph: curveChart(c, { lines, points: [pointP, { at: Q, color: 'c', label: 'Q' }] }),
      lines: [
        T`t_P = ${tTex(c, fig.t0)},\quad t_Q = ${tTex(c, t)}`,
        T`${MEAN[c.kind]} = \frac{${yName}_${nB} - ${yName}_${nA}}{t_${nB} - t_${nA}} = ${slopeChain(c, dy, dt)}`,
        tangentText,
      ],
      words: T`Die Steigung der Sekante $PQ$ ist die mittlere ${WHAT[c.kind]} zwischen $P$ und $Q$. Je näher $Q$ an $P$ rückt, desto näher kommt sie der Steigung der Tangente in $P$.`,
      t,
      touching,
      slope: m * f,
      tangent,
      chord: null,
      parallel: false,
    }
  }
  // Tangente im Berührpunkt B
  const Bp: Pt = [t, curveValue(c, t)]
  const m = curveSlope(c, t)
  const tangent = m * f
  const lines: GraphLine[] = []
  const points: GraphPoint[] = []
  let chord: number | null = null
  if (fig.chord) {
    const [a, b] = fig.chord
    const P1: Pt = [a, curveValue(c, a)]
    const P2: Pt = [b, curveValue(c, b)]
    const ms = (P2[1] - P1[1]) / (P2[0] - P1[0])
    chord = ms * f
    lines.push(...lineOf(c, P1, ms, { color: 'c' }))
    points.push({ at: P1, color: 'c', label: 'P_1' }, { at: P2, color: 'c', label: 'P_2' })
  }
  lines.push(...lineOf(c, Bp, m, { color: 'r' }))
  points.push({ at: Bp, color: 'r', label: 'B' })
  const parallel = chord !== null && Math.abs(tangent - chord) <= 1e-6 * Math.max(1, Math.abs(chord))
  const out = [T`t_B = ${tTex(c, t)},\quad ${sym} = ${qty(tangent, c.slopeUnit)}`]
  if (chord !== null) out.push(T`\text{Sekante } P_1 P_2\colon\ ${MEAN[c.kind]} = ${qty(chord, c.slopeUnit)}`)
  let words: string
  if (chord !== null)
    words = parallel
      ? T`Die Tangente ist parallel zur Sekante: Bei $t = ${tTex(c, t)}$ ist die momentane ${WHAT[c.kind]} gleich der mittleren zwischen $P_1$ und $P_2$.`
      : T`Hier ist $${sym}$ ${tangent > chord ? 'größer' : 'kleiner'} als $${MEAN[c.kind]}$: Die Tangente ist nicht parallel zur Sekante.`
  else {
    const bend = curveBend(c, t)
    words =
      bend === 0
        ? T`Die Steigung der Tangente ist $${sym}$ in diesem Moment.`
        : T`Die Steigung der Tangente ist $${sym}$ in diesem Moment. Die Kurve ist nach ${bend > 0 ? 'oben' : 'unten'} gekrümmt: Nach rechts wird $${sym}$ ${bend > 0 ? 'größer' : 'kleiner'}.`
  }
  return { graph: curveChart(c, { lines, points }), lines: out, words, t, touching: false, slope: tangent, tangent, chord, parallel }
}
