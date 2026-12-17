import { evaluate } from '../expr/evaluate.ts'
import type { Expr } from '../expr/types.ts'

// Graphen als reine Daten (M13 Schritt 3b): Kurven aus Stützstellen (an Polen getrennt), Linien (Tangenten, Asymptoten,
// Markierungen), Punkte (voll oder hohl wie eine Lücke) und Beschriftungen als LaTeX. Die Oberfläche zeichnet sie mit
// ui/draw/FunctionGraph.tsx. Zahlen hier nur zum Zeichnen; alle Werte in Beschriftungen kommen exakt aus der Aufgabe.
// Zoomen: views[0] ist der Ausschnitt am Anfang, „Hineinzoomen“ läuft durch alle Ausschnitte; Teile mit phase k erscheinen,
// wenn der Ausschnitt k erreicht ist (ohne Abspielen sind sie da, wenn das Bild schon beim letzten Ausschnitt startet).

export type GraphColor = 'a' | 'b' | 'r' | 'c' | 'muted' | 'bad'
export type Pt = readonly [number, number]
export type GraphView = { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number }

export type GraphCurve = {
  readonly color: GraphColor
  // Stützstellen, je Stück ohne Pol oder Sprung
  readonly segments: readonly (readonly Pt[])[]
  // Name an der Kurve (LaTeX), z. B. f
  readonly label?: string
  // die Funktion selbst (für Tests: Stützstellen liegen auf ihr)
  readonly expr: Expr
}
// labelAt: Ort des Namens (sonst bei 58 % bzw. 80 % der Breite, bei senkrechten Linien in der Mitte)
// hit: gehört zur Lösung Nummer hit von „Berührstelle ziehen“ (graph.sweep); solange gezogen wird, erst zu sehen, wenn gefunden
// bar: breiter Balken an einer Achse (Wertemenge, M13 Schritt 8b-2a), Punkte mit bar sind seine Enden (liegen nicht auf der Kurve)
export type GraphLine = { readonly from: Pt; readonly to: Pt; readonly color: GraphColor; readonly dashed?: boolean; readonly phase?: number; readonly label?: string; readonly labelAt?: Pt; readonly hit?: number; readonly bar?: boolean }
export type GraphPoint = { readonly at: Pt; readonly color: GraphColor; readonly hollow?: boolean; readonly phase?: number; readonly label?: string; readonly hit?: number; readonly bar?: boolean }
// curves: rote Kurven des Fehlers (M13 Schritt 5b-3: Schwingung um φ statt um φ/ω verschoben)
export type GraphMistake = { readonly lines: readonly GraphLine[]; readonly points: readonly GraphPoint[]; readonly caption: string; readonly curves?: readonly GraphCurve[] }

// Gitterlinie mit fester Lage (M13 Schritt 5b-1, Graph ablesen: Vielfache von π); ohne latex ohne Zahl an der Achse
export type GraphTick = { readonly at: number; readonly latex?: string }

export type GraphFigure = {
  readonly curves: readonly GraphCurve[]
  readonly lines: readonly GraphLine[]
  readonly points: readonly GraphPoint[]
  readonly views: readonly GraphView[]
  // Satz unter dem Bild (Text mit Formeln); nach dem Zoomen der zweite
  readonly caption: string
  readonly zoomedCaption?: string
  readonly playLabel?: string
  readonly mistake?: GraphMistake
  // feste Gitterlinien mit Zahlen als LaTeX (sonst Abstand 1, 2 oder 5 mal eine Zehnerpotenz mit Dezimalzahlen)
  readonly ticks?: { readonly x: readonly GraphTick[]; readonly y: readonly GraphTick[] }
  // „Kurve aufbauen“ (M13 Schritt 5b-3, Graph ablesen): die Kurve entsteht Stufe für Stufe aus cos x bzw. sin x
  readonly build?: GraphBuild
  // „Berührstelle ziehen“ (M13 Schritt 7d, Tangente durch einen Punkt außerhalb): Rechnung in analysis/touchSweep.ts
  readonly sweep?: TouchSweep
  // Namen der Achsen als LaTeX (seit M10 Schritt 3b-3, Kennlinie einer Feder: „x \text{ in cm}“, „F \text{ in N}“), am Ende der Achsen
  readonly axisNames?: { readonly x: string; readonly y: string }
  // Bild „f, f′ und f″ untereinander“ (M13 Schritt 8b-4): eigenes Bild unter diesem (ui/draw/DerivStack.tsx)
  readonly stack?: DerivStack
  // gefüllte Flächen unter einer Kurve (seit M10 Schritt 4a-1, Physik „Diagramme“: Fläche unter v(t) füllt sich), unter allen Linien
  readonly areas?: readonly GraphArea[]
}

// Vieleck, blass gefüllt in der Farbe color (Physik: über der Zeitachse a, darunter r)
export type GraphArea = { readonly points: readonly Pt[]; readonly color: GraphColor }

// ---------------------------------------------------------------- f, f′ und f″ untereinander (M13 Schritt 8b-4)

// Bilder übereinander mit derselben x-Richtung: oben f, darunter f′ und (mit Krümmung) f″. Gestrichelte Linien führen von jedem
// Hoch-, Tief- und Sattelpunkt hinunter zur Nullstelle von f′, von jedem Wendepunkt zur Nullstelle von f″ (dort hat f′ ein
// Extremum). Ein Regler schiebt eine Stelle durch alle Bilder (Satz dazu: analysis/derivStack.ts). Gebaut von curve/discStack.ts;
// Zahlen nur zum Zeichnen, die Sätze an den besonderen Stellen exakt aus der Aufgabe.
export type StackKind = 'f' | 'd1' | 'd2'
// ein Stück der Kurve: Vorzeichen bei f′ und f″ (1 über der Achse, −1 darunter), bei f immer 0
export type StackPiece = { readonly sign: number; readonly segments: readonly (readonly Pt[])[] }
export type StackPanel = {
  readonly kind: StackKind
  // als LaTeX, z. B. f''
  readonly name: string
  // Höhe des Ausschnitts (die Breite ist für alle Bilder dieselbe)
  readonly y0: number
  readonly y1: number
  readonly pieces: readonly StackPiece[]
  readonly points: readonly GraphPoint[]
}
// senkrechte Linie bei x vom oberen Bild bis zum Bild Nummer to (extremum: Hoch- oder Tiefpunkt bis f′, saddle: Sattelpunkt,
// inflection: Wendepunkt bis f″)
export type StackGuide = { readonly x: number; readonly kind: 'extremum' | 'saddle' | 'inflection'; readonly to: number }
// Stelle des Reglers: x und die Werte in den Bildern (in deren Reihenfolge)
export type StackFrame = { readonly x: number; readonly v: readonly number[] }
// besondere Stelle des Reglers (dort rastet er ein): Nummer in frames, Art, Satz mit den exakten Werten
export type StackSpecial = { readonly index: number; readonly kind: StackGuide['kind']; readonly name: string; readonly text: string }
export type DerivStack = {
  readonly x0: number
  readonly x1: number
  readonly panels: readonly StackPanel[]
  readonly guides: readonly StackGuide[]
  // Polstellen (senkrecht gestrichelt durch alle Bilder)
  readonly poles: readonly number[]
  readonly frames: readonly StackFrame[]
  readonly specials: readonly StackSpecial[]
  // halbe Breite der kurzen Tangente an f an der Stelle des Reglers
  readonly tangentHalf: number
  // Satz vor dem ersten Ziehen und Satz unter dem Bild
  readonly intro: string
  readonly caption: string
}

// ---------------------------------------------------------------- Berührstelle ziehen (M13 Schritt 7d)

// Stelle des Reglers: Berührstelle x, Höhe f(x) und Steigung f'(x) (Zahlen nur zum Zeichnen)
export type SweepFrame = readonly [x: number, y: number, m: number]
// eine Lösung: Nummer in frames (genau die Berührstelle), Name der Tangente und Satz mit den exakten Werten
export type SweepHit = { readonly index: number; readonly name: string; readonly text: string }
export type TouchSweep = {
  readonly frames: readonly SweepFrame[]
  // der Punkt, durch den die Tangente gehen soll
  readonly point: Pt
  // als LaTeX (für die Sätze unter dem Bild), z. B. P
  readonly pointName: string
  readonly hits: readonly SweepHit[]
  // Stelle des Reglers am Anfang (die Stelle unter bzw. über dem Punkt: der typische Fehler „P ist der Berührpunkt“)
  readonly start: number
  // Satz, bevor gezogen wird, und Satz, wenn alle Lösungen gefunden sind
  readonly intro: string
  readonly done: string
}

// ---------------------------------------------------------------- Kurve aufbauen (M13 Schritt 5b-3)

// y = A · g(ω(x + s)) + b mit g = cos bzw. sin. Jede Stufe ändert genau einen Wert, in der Reihenfolge A (in y-Richtung
// strecken oder stauchen), ω (in x-Richtung), s (verschieben, erst nach dem Stauchen: so ist s = φ/ω), b (heben). Beim
// Abspielen wandern die Werte von Stufe zu Stufe, ω auf der Logarithmus-Skala (das Stauchen sieht dann gleichmäßig aus).
// Die Kurven dazwischen rechnet buildSegments, die Oberfläche rechnet nichts selbst.
export type BuildBase = 'cos' | 'sin'
export type BuildParams = { readonly A: number; readonly omega: number; readonly shift: number; readonly b: number }
export type BuildStageId = 'start' | 'amplitude' | 'period' | 'shift' | 'lift'
export type BuildStage = {
  readonly id: BuildStageId
  readonly params: BuildParams
  // Funktion dieser Stufe als LaTeX (rechte Seite), z. B. 2\cos\left(3x\right)
  readonly latex: string
  // Überschrift und Satz (Text mit Formeln), der Satz endet mit $y = …$
  readonly title: string
  readonly text: string
  // Hilfslinien und Punkte dieser Stufe (z. B. die Verschiebung), zu sehen, solange das Bild bei dieser Stufe hält
  readonly lines: readonly GraphLine[]
  readonly points: readonly GraphPoint[]
}
export type GraphBuild = {
  readonly base: BuildBase
  // stages[0] ist cos x bzw. sin x, die letzte Stufe die Funktion der Aufgabe; mindestens zwei Stufen
  readonly stages: readonly BuildStage[]
  // Ausschnitt während des Aufbaus (dieselbe x-Richtung, die Höhe reicht für jede Stufe) mit eigenem Gitter
  readonly view: GraphView
  readonly ticks: { readonly x: readonly GraphTick[]; readonly y: readonly GraphTick[] }
}

export const buildValue = (base: BuildBase, p: BuildParams, x: number): number => p.A * (base === 'cos' ? Math.cos : Math.sin)(p.omega * (x + p.shift)) + p.b

// Werte an der Stelle t des Aufbaus (0 = erste Stufe, 1 = zweite, …; dazwischen auf dem Weg)
export function buildParamsAt(build: GraphBuild, t: number): BuildParams {
  const last = build.stages.length - 1
  const c = Math.min(last, Math.max(0, t))
  const i = Math.min(last - 1, Math.floor(c))
  const p = c - i
  const [u, v] = [build.stages[i].params, build.stages[i + 1].params]
  const mix = (a: number, b: number) => a + (b - a) * p
  return { A: mix(u.A, v.A), omega: u.omega * Math.pow(v.omega / u.omega, p), shift: mix(u.shift, v.shift), b: mix(u.b, v.b) }
}

// Kurve an der Stelle t des Aufbaus über die ganze Breite des Ausschnitts
export function buildSegments(build: GraphBuild, t: number): Pt[][] {
  const params = buildParamsAt(build, t)
  const { x0, x1 } = build.view
  const N = 480
  return [Array.from({ length: N + 1 }, (_, i): Pt => {
    const x = x0 + ((x1 - x0) * i) / N
    return [x, buildValue(build.base, params, x)]
  })]
}

// ---------------------------------------------------------------- Stützstellen

const f = (e: Expr, x: number) => evaluate(e, { x })

// Stellen in [x0, x1]: gleichmäßig und zur Stelle a hin immer dichter (fürs Zoomen), ohne a selbst
export function sampleXs(x0: number, x1: number, a?: number): number[] {
  const xs = new Set<number>()
  const N = 240
  for (let i = 0; i <= N; i++) xs.add(x0 + ((x1 - x0) * i) / N)
  if (a !== undefined) {
    const w = Math.max(a - x0, x1 - a)
    for (let k = 1; k <= 160; k++) {
      const d = w * Math.pow(10, -k / 40)
      if (a - d >= x0) xs.add(a - d)
      if (a + d <= x1) xs.add(a + d)
    }
    xs.delete(a)
  }
  return [...xs].sort((u, v) => u - v)
}

// Kurve aus Stützstellen; neues Stück, wo der Wert fehlt, sehr groß wird oder über einen Pol springt
export function sampleCurve(e: Expr, xs: readonly number[], yLimit: number, poles: readonly number[] = []): Pt[][] {
  const segments: Pt[][] = []
  let current: Pt[] = []
  let prevX: number | null = null
  let prevY: number | null = null
  for (const x of xs) {
    const y = f(e, x)
    // Sprung über einen Pol: bekannte Polstelle dazwischen, oder Vorzeichenwechsel zwischen zwei großen Werten
    const jump = prevY !== null && Number.isFinite(y) && Math.sign(y) !== Math.sign(prevY) && Math.min(Math.abs(y), Math.abs(prevY)) > 3 && Math.abs(y - prevY) > 20
    const crossesPole = jump || (prevX !== null && poles.some((p) => (prevX! < p && x > p) || x === p))
    if (!Number.isFinite(y) || Math.abs(y) > yLimit || crossesPole) {
      if (current.length > 1) segments.push(current)
      current = []
      if (Number.isFinite(y) && Math.abs(y) <= yLimit && !poles.includes(x)) current.push([x, y])
    } else current.push([x, y])
    prevX = x
    prevY = Number.isFinite(y) ? y : null
  }
  if (current.length > 1) segments.push(current)
  return segments
}

// größter Betrag der Kurven im Bereich [x0, x1] (für den Ausschnitt), Ausreißer an Polen ausgenommen
function maxAbs(curves: readonly Pt[][][], x0: number, x1: number, cap: number): number {
  let m = 0
  for (const c of curves) for (const s of c) for (const [x, y] of s) if (x >= x0 && x <= x1 && Math.abs(y) <= cap) m = Math.max(m, Math.abs(y))
  return m
}

// ---------------------------------------------------------------- Hineinzoomen (0/0 bei x → a)

export type ZoomInput = {
  readonly f: Expr
  readonly g: Expr
  readonly a: number
  readonly aLatex: string
  // Zahl der Ableitungen bis zum Wert (Ordnung der Nullstellen)
  readonly n: number
  // bei n = 1: f'(a) und g'(a) exakt als LaTeX und als Zahl (für die Tangenten)
  readonly slopes?: { readonly f: number; readonly g: number; readonly fLatex: string; readonly gLatex: string }
  // Grenzwert als LaTeX
  readonly valueLatex: string
}

const ZOOM = 4
const ZOOM_STEPS = 3

export function zoomFigure(o: ZoomInput): GraphFigure {
  const W0 = 2
  const xs = sampleXs(o.a - W0, o.a + W0, o.a)
  const limit = 1e3
  const fc = sampleCurve(o.f, xs, limit)
  const gc = sampleCurve(o.g, xs, limit)
  const views: GraphView[] = []
  for (let k = 0; k <= ZOOM_STEPS; k++) {
    const w = W0 / Math.pow(ZOOM, k)
    // Höhe so, dass beide Kurven im Ausschnitt ganz zu sehen sind (mindestens etwas über der Achse)
    const m = Math.max(maxAbs([fc, gc], o.a - w, o.a + w, k === 0 ? 12 : limit), 1e-9)
    const h = m * 1.25
    views.push({ x0: o.a - w, x1: o.a + w, y0: -h, y1: h })
  }
  const last = views[views.length - 1]
  const lines: GraphLine[] = []
  const points: GraphPoint[] = [{ at: [o.a, 0], color: 'r', phase: ZOOM_STEPS }]
  // Markierung: Höhen von f und g an einer Stelle knapp rechts von a; ihr Verhältnis ist fast der Grenzwert
  const xm = o.a + (last.x1 - o.a) * 0.6
  const [fm, gm] = [f(o.f, xm), f(o.g, xm)]
  lines.push({ from: [xm, 0], to: [xm, fm], color: 'a', phase: ZOOM_STEPS })
  lines.push({ from: [xm + (last.x1 - last.x0) * 0.012, 0], to: [xm + (last.x1 - last.x0) * 0.012, gm], color: 'b', phase: ZOOM_STEPS })
  if (o.slopes) {
    const s = o.slopes
    const [l, r] = [last.x0, last.x1]
    lines.push({ from: [l, s.f * (l - o.a)], to: [r, s.f * (r - o.a)], color: 'a', dashed: true, phase: ZOOM_STEPS, label: `f'(${o.aLatex}) = ${s.fLatex}` })
    lines.push({ from: [l, s.g * (l - o.a)], to: [r, s.g * (r - o.a)], color: 'b', dashed: true, phase: ZOOM_STEPS, label: `g'(${o.aLatex}) = ${s.gLatex}` })
  }
  const zoomed = o.slopes
    ? `Ganz nah an $x = ${o.aLatex}$ sind beide Kurven fast Geraden durch denselben Punkt der Achse. Ihre Höhen stehen im Verhältnis der Steigungen: $\\frac{${o.slopes.fLatex}}{${o.slopes.gLatex}} = ${o.valueLatex}$. Genau das rechnet L’Hospital.`
    : `Ganz nah an $x = ${o.aLatex}$ schmiegen sich beide Kurven an die Achse (erst die ${o.n}. Ableitungen sind nicht 0, darum ${o.n}-mal L’Hospital). Beim Hineinzoomen behalten sie ihre Form: Die Höhen stehen im Verhältnis $${o.valueLatex}$, dem Grenzwert.`
  return {
    curves: [
      { color: 'a', segments: fc, label: 'f', expr: o.f },
      { color: 'b', segments: gc, label: 'g', expr: o.g },
    ],
    lines,
    points,
    views,
    caption: `Blau der Zähler $f$, orange der Nenner $g$. Beide gehen bei $x = ${o.aLatex}$ durch 0: $\\frac{0}{0}$. Zoome hinein.`,
    zoomedCaption: zoomed,
    playLabel: 'Hineinzoomen',
  }
}

// ---------------------------------------------------------------- Einsetzen genügt (kein 0/0)

export type DirectInput = {
  readonly f: Expr
  readonly g: Expr
  readonly a: number
  readonly aLatex: string
  readonly fLatex: string
  readonly gLatex: string
  readonly valueLatex: string
  // falscher Wert mit L'Hospital (Verhältnis der Steigungen), als LaTeX und die Steigungen als Zahlen
  readonly wrong?: { readonly latex: string; readonly fSlope: number; readonly gSlope: number }
}

export function directFigure(o: DirectInput): GraphFigure {
  const W = 2
  const xs = sampleXs(o.a - W, o.a + W)
  const fc = sampleCurve(o.f, xs, 50)
  const gc = sampleCurve(o.g, xs, 50)
  const [fa, ga] = [f(o.f, o.a), f(o.g, o.a)]
  const m = Math.max(maxAbs([fc, gc], o.a - W, o.a + W, 12), Math.abs(fa), Math.abs(ga), 1)
  const view: GraphView = { x0: o.a - W, x1: o.a + W, y0: -m * 1.2, y1: m * 1.2 }
  const tangent = (y: number, s: number, color: GraphColor): GraphLine => ({ from: [o.a - W, y - s * W], to: [o.a + W, y + s * W], color, dashed: true })
  return {
    curves: [
      { color: 'a', segments: fc, label: 'f', expr: o.f },
      { color: 'b', segments: gc, label: 'g', expr: o.g },
    ],
    lines: [
      { from: [o.a, 0], to: [o.a, fa], color: 'a', label: `f(${o.aLatex}) = ${o.fLatex}` },
      { from: [o.a, 0], to: [o.a, ga], color: 'b', label: `g(${o.aLatex}) = ${o.gLatex}` },
    ],
    points: [
      { at: [o.a, fa], color: 'a' },
      { at: [o.a, ga], color: 'b' },
    ],
    views: [view],
    caption: `Blau der Zähler $f$, orange der Nenner $g$. Bei $x = ${o.aLatex}$ haben sie die Höhen $${o.fLatex}$ und $${o.gLatex}$, der Nenner ist nicht 0: Der Grenzwert ist einfach $\\frac{${o.fLatex}}{${o.gLatex}} = ${o.valueLatex}$.`,
    ...(o.wrong
      ? {
          mistake: {
            lines: [tangent(fa, o.wrong.fSlope, 'bad'), tangent(ga, o.wrong.gSlope, 'bad')],
            points: [],
            caption: `L’Hospital ohne $\\frac{0}{0}$ nimmt das Verhältnis der Steigungen (rot): $${o.wrong.latex}$. Die Kurven gehen hier aber nicht durch 0; es zählen die Höhen, nicht die Steigungen.`,
          },
        }
      : {}),
  }
}

// ---------------------------------------------------------------- Pol: links und rechts

export type PoleInput = {
  readonly h: Expr
  readonly a: number
  readonly aLatex: string
  // was links und rechts herauskommt, als LaTeX (z. B. -\infty, 0, \frac{\pi}{2})
  readonly leftLatex: string
  readonly rightLatex: string
  // endliche Werte links bzw. rechts (als hohler Punkt an der Stelle)
  readonly leftValue?: number
  readonly rightValue?: number
  // nach dem Kürzen eine Lücke statt eines Pols? (dann gibt es keine)
  readonly asymptote: boolean
}

export function poleFigure(o: PoleInput): GraphFigure {
  const W = 3
  const xs = sampleXs(o.a - W, o.a + W, o.a)
  const away = xs.filter((x) => Math.abs(x - o.a) > W / 4).map((x) => Math.abs(f(o.h, x))).filter(Number.isFinite)
  const typical = Math.max(1, ...away.sort((u, v) => u - v).slice(0, Math.ceil(away.length * 0.9)))
  const Y = Math.min(typical * 2.5, 40)
  const curve = sampleCurve(o.h, xs, Y * 1.6, [o.a])
  const points: GraphPoint[] = []
  if (o.leftValue !== undefined) points.push({ at: [o.a, o.leftValue], color: 'a', hollow: true })
  if (o.rightValue !== undefined && o.rightValue !== o.leftValue) points.push({ at: [o.a, o.rightValue], color: 'a', hollow: true })
  return {
    curves: [{ color: 'a', segments: curve, expr: o.h }],
    lines: o.asymptote ? [{ from: [o.a, -Y * 1.2], to: [o.a, Y * 1.2], color: 'muted', dashed: true, label: `x = ${o.aLatex}` }] : [],
    points,
    views: [{ x0: o.a - W, x1: o.a + W, y0: -Y, y1: Y }],
    caption: `Links von $x = ${o.aLatex}$ geht die Kurve gegen $${o.leftLatex}$, rechts gegen $${o.rightLatex}$.`,
  }
}
