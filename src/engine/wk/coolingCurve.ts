import { type CoolingEvent, type Diagram, type Field, coolingEvents, stateAt } from './phaseDiagram.ts'

// Abkühlkurve als Bild (M5 Schritt 2c-1, docs/WERKSTOFFKUNDE.md Kapitel 5, Schema 7): Temperatur über der Zeit beim
// langsamen Abkühlen einer Legierung c₀, schematisch aus den Ereignissen der Senkrechten (coolingEvents). Die Kurve besteht
// aus Abschnitten: In einem Feld fällt die Temperatur gleichmäßig, und zwar langsamer, wenn dort über einen Bereich etwas
// erstarrt (gemeinsame Schmelze und Kristalle: Die Kristallisationswärme bremst), etwas langsamer bei zwei Arten von
// Mischkristallen (Ausscheidung an der Solvus; so wird der schwache Knick sichtbar; reine Kristalle A + B scheiden nichts aus
// und kühlen wie eine Phase ab); auf einer Waagrechten des Diagramms (Haltepunkt) bleibt
// sie eine Zeit lang stehen. Die Zeit hat keine Einheit, das Bild zeigt keine Zahlen auf der Zeitachse. Knicke liegen an den
// Grenzen zweier Abschnitte, Haltepunkte sind eigene, waagrechte Abschnitte.

// Abkühlrate in Anteilen der gezeigten Temperaturspanne je Zeiteinheit
const RATE_SINGLE = 1
const RATE_SOLIDIFYING = 0.3
const RATE_TWO_SOLIDS = 0.6
// Dauer eines Haltepunkts in Zeiteinheiten (die ganze Spanne in einer Phase dauert eine Einheit)
const HALT_TIME = 0.45

export type CoolingPiece =
  | {
      readonly kind: 'field'
      readonly field: Field
      // Temperaturen am Anfang (oben) und Ende (unten) des Abschnitts
      readonly tHi: number
      readonly tLo: number
      readonly from: number
      readonly to: number
    }
  | { readonly kind: 'halt'; readonly event: CoolingEvent; readonly t: number; readonly from: number; readonly to: number }

export type CoolingCurve = {
  readonly c0: number
  // gezeigte Temperaturspanne (wie im Diagramm)
  readonly tMax: number
  readonly tMin: number
  readonly events: readonly CoolingEvent[]
  // Abschnitte in der Reihenfolge der Zeit; Abschnitt i + 1 im Bild mit Nummern ist pieces[i]
  readonly pieces: readonly CoolingPiece[]
  readonly duration: number
}

// Schmilzt hier etwas über einen Bereich? Gemeinsame Schmelze S neben Kristallen (bei unmischbaren Stoffen getrennte
// Schmelzen: Dort erstarrt jeder Stoff für sich bei seiner Schmelztemperatur, dazwischen kühlt alles gleichmäßig ab)
const solidifying = (f: Field) => f.phases.some((p) => p.id === 'S') && f.phases.length === 2
const twoSolids = (f: Field) => f.phases.length === 2 && f.phases.every((p) => p.id === 'alpha' || p.id === 'beta')

export const coolingRate = (f: Field) => (solidifying(f) ? RATE_SOLIDIFYING : twoSolids(f) ? RATE_TWO_SOLIDS : RATE_SINGLE)

// Abkühlkurve einer Legierung (0 < c₀ < 100) von der oberen bis zur unteren Grenze des Diagramms
export function coolingCurve(d: Diagram, c0: number): CoolingCurve {
  const s = d.system
  const range = s.tMax - s.tMin
  const events = coolingEvents(d, c0)
  const bounds = [s.tMax, ...events.map((e) => e.t), s.tMin]
  const pieces: CoolingPiece[] = []
  let time = 0
  for (let i = 0; i + 1 < bounds.length; i++) {
    const [tHi, tLo] = [bounds[i], bounds[i + 1]]
    const field = stateAt(d, c0, (tHi + tLo) / 2)!.field
    const to = time + (tHi - tLo) / range / coolingRate(field)
    pieces.push({ kind: 'field', field, tHi, tLo, from: time, to })
    time = to
    const e = events[i]
    if (e?.kind === 'halt') {
      pieces.push({ kind: 'halt', event: e, t: e.t, from: time, to: time + HALT_TIME })
      time += HALT_TIME
    }
  }
  return { c0, tMax: s.tMax, tMin: s.tMin, events, pieces, duration: time }
}

// Punkte der Kurve (Zeit, Temperatur) von Anfang bis Ende, ohne doppelte Punkte an den Grenzen
export function curvePoints(curve: CoolingCurve): { readonly time: number; readonly t: number }[] {
  const out: { time: number; t: number }[] = []
  for (const p of curve.pieces) {
    const [a, b] = p.kind === 'field' ? [p.tHi, p.tLo] : [p.t, p.t]
    if (out.length === 0) out.push({ time: p.from, t: a })
    out.push({ time: p.to, t: b })
  }
  return out
}

// Form eines Abschnitts in Worten, wie man sie im Bild sieht (für Vorlesehilfen; verrät kein Feld)
export function pieceShape(curve: CoolingCurve, i: number): string {
  const p = curve.pieces[i]
  if (p.kind === 'halt') return 'waagrecht'
  const rate = coolingRate(p.field)
  return rate === RATE_SINGLE ? 'steil' : rate === RATE_SOLIDIFYING ? 'flach' : 'etwas flacher'
}

// Größe der Kurve im Bild (ui/wk/CoolingCurve.tsx, in Einheiten des Bilds): Die Engine prüft damit, ob nummerierte Abschnitte
// lang genug sind, um ihre Nummern auseinanderzuhalten (figures.ts)
export const COOLING_PLOT = { width: 116, height: 172 } as const
export const MIN_PIECE_LENGTH = 22
// Nummern der Abschnitte: kleinster Abstand zweier Nummern (Kreise mit Radius 9,5 und Flächen zum Antippen mit Radius 12
// dürfen sich nicht überlappen) und Grenzen ihrer Lage relativ zur Kurve (die Kurve beginnt bei x = 0 und tMax bei y = 0)
export const MIN_MARK_GAP = 26
const MARK_OFFSET = 14
const MARK_X = [5, COOLING_PLOT.width - 1] as const
const MARK_Y_MIN = -9

// Lage der Nummer jedes Abschnitts in Einheiten des Bilds, relativ zum Anfang der Kurve: Mitte des Abschnitts, 14 nach rechts
// oben (senkrecht zum Abschnitt; dort verläuft die Kurve nie, sie fällt nach rechts unten); bei einem Haltepunkt 15 darunter,
// eher links (dort ist frei: Die Kurve kommt von links oben und läuft am rechten Ende nach unten weiter)
export function pieceMarks(curve: CoolingCurve): { readonly x: number; readonly y: number }[] {
  const range = curve.tMax - curve.tMin
  const tx = (time: number) => (time / curve.duration) * COOLING_PLOT.width
  const ty = (t: number) => ((curve.tMax - t) / range) * COOLING_PLOT.height
  return curve.pieces.map((p) => {
    const [a, b] = p.kind === 'field' ? [p.tHi, p.tLo] : [p.t, p.t]
    const [x1, y1, x2, y2] = [tx(p.from), ty(a), tx(p.to), ty(b)]
    if (p.kind === 'halt') return { x: x1 + 0.3 * (x2 - x1), y: y1 + 15 }
    const [dx, dy] = [x2 - x1, y2 - y1]
    const len = Math.hypot(dx, dy) || 1
    const x = Math.min(MARK_X[1], Math.max(MARK_X[0], (x1 + x2) / 2 + (dy / len) * MARK_OFFSET))
    const y = Math.max(MARK_Y_MIN, (y1 + y2) / 2 - (dx / len) * MARK_OFFSET)
    return { x, y }
  })
}

// Kleinster Abstand zweier Nummern
export function minMarkGap(curve: CoolingCurve): number {
  const marks = pieceMarks(curve)
  let min = Infinity
  for (const [i, a] of marks.entries()) for (const b of marks.slice(i + 1)) min = Math.min(min, Math.hypot(a.x - b.x, a.y - b.y))
  return min
}

// Länge jedes Abschnitts im Bild
export function pieceLengths(curve: CoolingCurve): number[] {
  const range = curve.tMax - curve.tMin
  return curve.pieces.map((p) => {
    const dx = ((p.to - p.from) / curve.duration) * COOLING_PLOT.width
    const dy = p.kind === 'field' ? ((p.tHi - p.tLo) / range) * COOLING_PLOT.height : 0
    return Math.hypot(dx, dy)
  })
}
