import type { GraphCurve, GraphFigure, GraphLine, GraphMistake, GraphView } from '../analysis/graph.ts'
import { type TTerm, termValue } from './tangentFns.ts'

// Bild „Berührstelle ziehen“ (M13 Schritt 7d) zur Tangente durch einen Punkt P außerhalb des Graphen: Der Berührpunkt B lässt
// sich am Graphen entlangziehen (oder mit dem Regler schieben), die Tangente an der Stelle u dreht sich mit. Senkrecht über bzw.
// unter P zeigt eine gestrichelte Strecke, wie weit sie P verfehlt. Trifft sie P (an einer Berührstelle der Aufgabe), bleibt sie
// als gefundene Tangente stehen; „Abfahren“ fährt u einmal von links nach rechts und hält an jeder Berührstelle.
// Als reine Daten: Ausschnitt, Kurve, Pole und Fehler kommen aus dem Bild zum Ergebnis (tangentGraph), die Spur der Stellen u
// rechnet touchFigure erst beim Zeigen. Zahlen hier nur zum Zeichnen; Namen und Gleichungen kommen exakt aus der Aufgabe.
// Oberfläche: ui/draw/TouchGraph.tsx.

// eine Tangente durch P (Berührstelle u, Berührpunkt (u | y), Steigung m, Achsenabschnitt b)
export type TouchTangent = {
  readonly u: number
  readonly y: number
  readonly m: number
  readonly b: number
  // Namen als LaTeX (t_{1}, B_{1}) und die Gleichung „t_{1}(x) = 2x - 1“
  readonly name: string
  readonly pointName: string
  readonly latex: string
  // Strecke im Ausschnitt mit dem Ort des Namens (aus dem Bild zum Ergebnis; fehlt, wenn sie den Ausschnitt verfehlt)
  readonly line?: GraphLine
}

export type TouchInput = {
  readonly f: TTerm
  readonly d: TTerm
  readonly view: GraphView
  readonly curves: readonly GraphCurve[]
  // Pole als gestrichelte Senkrechte
  readonly poles: readonly GraphLine[]
  readonly mistake?: GraphMistake
  // P mit Zahlen zum Zeichnen und als LaTeX „P\left(2 \mid 1\right)“
  readonly p: { readonly x: number; readonly y: number; readonly latex: string }
  readonly tangents: readonly TouchTangent[]
  // Satz unter dem Bild, wenn alle Tangenten gefunden sind
  readonly caption: string
}

// Stelle u der Spur: Berührpunkt (u | y), Steigung m, Abstand der Tangente von P bei x = x_P (positiv: darüber) und die Nummer
// der Tangente, wenn u eine Berührstelle ist (sonst null)
export type TouchState = { readonly u: number; readonly y: number; readonly m: number; readonly miss: number; readonly hit: number | null }

export type TouchFigure = {
  readonly track: readonly TouchState[]
  // je Tangente ihre Nummer in track
  readonly hits: readonly number[]
  // Stelle im ruhenden Bild (keine Berührstelle, die Tangente verfehlt P deutlich)
  readonly start: number
}

// Zahl der Schritte über die Breite des Ausschnitts
export const TOUCH_STEPS = 240
// Ziehen im Bild rastet an einer Berührstelle ein, wenn der Finger höchstens so viele Schritte davon entfernt ist
export const TOUCH_SNAP = 4
// „Abfahren“: Fahrt über die ganze Breite und Halt an jeder Berührstelle
export const TOUCH_TRAVEL_MS = 6000
export const TOUCH_PAUSE_MS = 900

const HINT = 'Zieh den Berührpunkt $B$ am Graphen entlang oder schieb den Regler: Die Tangente an der Stelle $u$ dreht sich mit. Trifft sie $P$, ist eine Tangente durch $P$ gefunden.'
export const touchHint = () => HINT

// aus dem Bild zum Ergebnis: Ausschnitt, Kurve von f, Pole, Fehler; die Tangenten mit ihren Strecken (gleicher Name)
export function touchInput(graph: GraphFigure, f: TTerm, d: TTerm, p: TouchInput['p'], tangents: readonly Omit<TouchTangent, 'line'>[]): TouchInput {
  return {
    f,
    d,
    view: graph.views[0],
    curves: graph.curves,
    poles: graph.lines.filter((l) => l.dashed),
    ...(graph.mistake ? { mistake: graph.mistake } : {}),
    p,
    tangents: tangents.map((t) => {
      const line = graph.lines.find((l) => l.label === t.name)
      return line ? { ...t, line } : t
    }),
    caption: graph.caption,
  }
}

function stateAt(input: TouchInput, u: number, hit: number | null): TouchState | null {
  const { f, d, view, p } = input
  const y = termValue(f, u)
  const m = termValue(d, u)
  // nur Stellen, an denen der Berührpunkt im Bild liegt
  if (!Number.isFinite(y) || !Number.isFinite(m) || y < view.y0 || y > view.y1) return null
  return { u, y, m, miss: y + m * (p.x - u) - p.y, hit }
}

export function touchFigure(input: TouchInput): TouchFigure {
  const { view, tangents } = input
  const w = view.x1 - view.x0
  const step = w / TOUCH_STEPS
  const states: TouchState[] = []
  for (let i = 0; i <= TOUCH_STEPS; i++) {
    const u = view.x0 + i * step
    // Stellen ganz nah an einer Berührstelle fallen weg: Dort steht die Berührstelle selbst
    if (tangents.some((t) => Math.abs(t.u - u) < step / 2)) continue
    const s = stateAt(input, u, null)
    if (s) states.push(s)
  }
  for (const [k, t] of tangents.entries()) {
    const s = stateAt(input, t.u, k)
    if (s) states.push(s)
  }
  const track = states.sort((a, b) => a.u - b.u)
  const hits = tangents.map((_, k) => track.findIndex((s) => s.hit === k))
  // Start: möglichst weit weg von allen Berührstellen und von den Rändern, die Tangente deutlich neben P (ein Zwanzigstel der Höhe;
  // verfehlt sie P nirgends so weit, wenigstens halb so weit wie höchstens)
  const h = view.y1 - view.y0
  const free = track.map((s, i) => [s, i] as const).filter(([s]) => s.hit === null)
  const inner = free.filter(([s]) => s.u >= view.x0 + 0.15 * w && s.u <= view.x1 - 0.15 * w)
  const pool = inner.length > 0 ? inner : free
  const need = Math.min(0.05 * h, 0.5 * Math.max(0, ...pool.map(([s]) => Math.abs(s.miss))))
  let start = pool[0]?.[1] ?? 0
  let best = -Infinity
  for (const [s, i] of pool) {
    if (Math.abs(s.miss) < need) continue
    // Abstand zum oberen und unteren Rand im Verhältnis wie in x (B nicht am Rand, z. B. dicht an einem Pol)
    const score = Math.min(s.u - view.x0, view.x1 - s.u, (w * Math.min(s.y - view.y0, view.y1 - s.y)) / h, ...tangents.map((t) => Math.abs(t.u - s.u)))
    if (score > best + 1e-9) {
      best = score
      start = i
    }
  }
  return { track, hits, start }
}

// nächste Stelle der Spur zu einer Lage u (beim Ziehen im Bild)
export function nearestIndex(fig: TouchFigure, u: number): number {
  let best = 0
  for (const [i, s] of fig.track.entries()) if (Math.abs(s.u - u) < Math.abs(fig.track[best].u - u)) best = i
  return best
}

// Einrasten beim Ziehen: liegt eine Berührstelle höchstens TOUCH_SNAP Schritte entfernt, die Berührstelle
export function snapIndex(fig: TouchFigure, i: number): number {
  let best = i
  for (const h of fig.hits) if (h >= 0 && Math.abs(h - i) <= TOUCH_SNAP && (best === i || Math.abs(h - i) < Math.abs(best - i))) best = h
  return best
}

// „Abfahren“: gleichmäßig von der ersten bis zur letzten Stelle, an jeder Berührstelle TOUCH_PAUSE_MS Halt
export function touchDuration(fig: TouchFigure): number {
  return TOUCH_TRAVEL_MS + fig.hits.filter((h) => h >= 0).length * TOUCH_PAUSE_MS
}

export function touchMoment(fig: TouchFigure, ms: number): number {
  const last = fig.track.length - 1
  if (last <= 0) return 0
  const speed = last / TOUCH_TRAVEL_MS
  let rest = Math.max(0, ms)
  for (const h of [...fig.hits].filter((x) => x >= 0).sort((a, b) => a - b)) {
    const arrive = h / speed
    if (rest < arrive) return Math.min(last, Math.floor(rest * speed + 1e-9))
    if (rest < arrive + TOUCH_PAUSE_MS) return h
    rest -= TOUCH_PAUSE_MS
  }
  return Math.min(last, Math.floor(rest * speed + 1e-9))
}
