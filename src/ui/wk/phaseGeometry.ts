import { type LineKind, type PhaseSystem, temperatureStep } from '../../engine/wk/phaseDiagram.ts'

// Maße und Linienstile des Zustandsdiagramms (M5), gemeinsam für das Diagramm allein (PhaseDiagram.tsx) und neben der
// Abkühlkurve (CoolingCurve.tsx, Schritt 2c-1). Eigene Datei, weil Dateien mit Bildern nur Bilder ausgeben sollen.

// Ausschnitt des Bilds, in den das Diagramm gezeichnet wird (neben der Abkühlkurve schmaler); names: Schriftgröße der Namen
// der Felder
export type Frame = { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number; readonly names: number }
export const FULL_FRAME: Frame = { x0: 46, x1: 328, y0: 20, y1: 192, names: 12.5 }

export const framePx = (f: Frame) => (c: number) => f.x0 + (c / 100) * (f.x1 - f.x0)
export const framePy = (f: Frame, s: PhaseSystem) => (t: number) => f.y1 - ((t - s.tMin) / (s.tMax - s.tMin)) * (f.y1 - f.y0)

const HORIZONTAL: ReadonlySet<LineKind> = new Set(['eutectic', 'peritectic', 'melting'])

// Linien in Farben: Liquidus blau, Solidus violett, Solvus gestrichelt, Waagrechten dunkel; ohne Farben alle gleich
export function lineStyle(kind: LineKind, colored: boolean): { stroke?: string; className?: string; dash?: string } {
  if (!colored || HORIZONTAL.has(kind)) return { className: 'stroke-zinc-700' }
  if (kind === 'liquidus') return { stroke: 'var(--vec-a)' }
  if (kind === 'solidus') return { stroke: 'var(--vec-r)' }
  return { stroke: 'var(--vec-c)', dash: '5 3' }
}

// Striche der Temperaturachse: höchstens neun (Abstand aus der Engine, damit Ablesefragen dasselbe Raster nutzen)
export function temperatureTicks(s: PhaseSystem): number[] {
  const step = temperatureStep(s)
  const ticks: number[] = []
  for (let t = Math.ceil(s.tMin / step) * step; t <= s.tMax; t += step) ticks.push(t)
  return ticks
}
