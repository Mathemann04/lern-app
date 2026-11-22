import { expect, it } from 'vitest'
import { PHASE_PLOT } from '../../engine/wk/phaseDiagram.ts'
import { FULL_FRAME } from './phaseGeometry.ts'

// Die Engine setzt die Nummern der Linien in Abständen des Bilds (M5 Schritt 2c-2): Ihre Fläche muss die des Bilds sein
it('die Fläche des Diagramms in der Engine passt zum Bild', () => {
  expect(PHASE_PLOT).toEqual({ width: FULL_FRAME.x1 - FULL_FRAME.x0, height: FULL_FRAME.y1 - FULL_FRAME.y0 })
})
