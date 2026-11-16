import type { BeamFigure } from '../../engine/mech/figure.ts'

// Maße des Balkenbilds (StaticsFigure.tsx): Breite des Bilds und Rand links und rechts neben dem Balken, in Bildpunkten des
// SVG. Eigene Datei, damit die Spielwiese (ui/mech/PlaygroundPage.tsx) damit rechnen kann.
export const STATICS_W = 340
export const STATICS_MARGIN = 52

// Spielwiese: Stelle auf dem Balken (in m) zu einem Punkt im Bild, gegeben als Anteil der Breite von links (0 bis 1)
export function beamXAt(figure: BeamFigure, fraction: number): number {
  const span = figure.beam.x2 - figure.beam.x1
  return figure.beam.x1 + ((fraction * STATICS_W - STATICS_MARGIN) / (STATICS_W - 2 * STATICS_MARGIN)) * span
}
