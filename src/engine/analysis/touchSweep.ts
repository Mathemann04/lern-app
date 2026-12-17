import type { GraphView, Pt, TouchSweep } from './graph.ts'

// „Berührstelle ziehen“ (M13 Schritt 7d, docs/PLAN-M13.md „Berührstelle ziehen: so gebaut“): Beim Bild zur Tangente durch einen
// Punkt P außerhalb des Graphen schiebt ein Regler die Berührstelle x₀ über den Graphen. Die Tangente an der Stelle x₀ dreht sich
// mit; eine gestrichelte Strecke bei x = x_P zeigt, wie weit sie an P vorbeigeht. Nur an den Lösungen geht sie durch P, dort rastet
// der Regler ein. Die Stellen des Reglers rechnet die Aufgabe (curve/tangentGraph.ts), hier nur, was das Bild an einer Stelle zeigt;
// die Oberfläche (ui/draw/FunctionGraph.tsx) rechnet nichts selbst.

export type SweepState = {
  // Berührpunkt (x₀ | f(x₀))
  readonly touch: Pt
  // Tangente über die ganze Breite des Ausschnitts (der Rand des Bilds schneidet sie ab)
  readonly tangent: readonly [Pt, Pt]
  // Strecke von P bis zur Tangente bei x = x_P; null, wenn die Tangente durch P geht
  readonly gap: readonly [Pt, Pt] | null
  // Nummer der Lösung in sweep.hits, sonst −1
  readonly hit: number
  // Höhe der Tangente bei x_P minus Höhe von P (positiv: die Tangente liegt über P)
  readonly miss: number
  // Satz unter dem Bild (Text mit Formeln)
  readonly text: string
}

// Zahl als LaTeX mit Dezimalkomma, höchstens zwei Stellen nach dem Komma
export function decimalLatex(v: number): string {
  let s = (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace(/\.?0+$/, '')
  if (s === '-0') s = '0'
  return s.replace('.', '{,}')
}
// Formel in geschweiften Klammern: KaTeX bricht sie nicht um (wie in ui/draw/TangentGraph.tsx)
const unbroken = (tex: string) => '$ {' + tex + '}$'

export function sweepAt(sweep: TouchSweep, index: number, view: GraphView): SweepState {
  const i = Math.min(Math.max(0, Math.round(index)), sweep.frames.length - 1)
  const [x, y, m] = sweep.frames[i]
  const [xP, yP] = sweep.point
  const line = (u: number) => y + m * (u - x)
  const hit = sweep.hits.findIndex((h) => h.index === i)
  const miss = line(xP) - yP
  const tangent: readonly [Pt, Pt] = [
    [view.x0, line(view.x0)],
    [view.x1, line(view.x1)],
  ]
  if (hit >= 0) return { touch: [x, y], tangent, gap: null, hit, miss: 0, text: sweep.hits[hit].text }
  const side = miss > 0 ? 'über' : 'unter'
  const how = Math.abs(miss) < 0.005 ? `knapp ${side}` : `${unbroken(decimalLatex(Math.abs(miss)))} ${side}`
  const P = `$${sweep.pointName}$`
  return {
    touch: [x, y],
    tangent,
    gap: [
      [xP, yP],
      [xP, line(xP)],
    ],
    hit: -1,
    miss,
    text: `Berührstelle ${unbroken(`x_0 = ${decimalLatex(x)}`)}: Die Tangente geht an ${P} vorbei, bei ${unbroken(`x = ${decimalLatex(xP)}`)} liegt sie ${how} ${P}.`,
  }
}

// Einrasten (prev: Stelle bisher, next: gewünschte Stelle):
// - Wer über eine Lösung hinwegschiebt, hält dort an (die erste in Richtung der Bewegung), auch bei schnellen Zügen.
// - Kommt der Regler einer Lösung bis auf SNAP Stellen näher, springt er auf sie. Nur beim Annähern, damit er sich mit den
//   Pfeiltasten auch wieder von ihr wegschieben lässt.
// - drag (mit dem Finger oder der Maus gezogen): Auf einer Lösung bleibt er, bis der Finger mehr als SNAP Stellen weg ist; sonst
//   meldete jedes Wackeln wieder die Stelle unter dem Finger, und der Regler flackerte.
export const SNAP = 3
// seit M13 Schritt 8b-4 auch für den Regler „Stelle“ im Bild f, f′, f″ untereinander (dort sind hits die besonderen Stellen)
export function snapSweep(sweep: { readonly hits: readonly { readonly index: number }[] }, prev: number, next: number, drag = false): number {
  if (next === prev) return next
  const dir = Math.sign(next - prev)
  const hits = sweep.hits.map((h) => h.index)
  const crossed = hits.filter((h) => h !== prev && (h - prev) * dir > 0 && (next - h) * dir >= 0).sort((a, b) => (a - b) * dir)
  if (crossed.length > 0) return crossed[0]
  if (drag && hits.includes(prev) && Math.abs(next - prev) <= SNAP) return prev
  for (const h of hits) {
    const d = Math.abs(next - h)
    if (d <= SNAP && d < Math.abs(prev - h)) return h
  }
  return next
}

// gefundene Lösungen nach einem Schritt des Reglers: die Lösung, auf der er steht, kommt dazu
export function foundAfter(sweep: TouchSweep, found: readonly boolean[], index: number): boolean[] {
  return sweep.hits.map((h, i) => found[i] === true || h.index === index)
}
