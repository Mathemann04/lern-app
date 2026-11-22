import { isWkFigureId } from '../engine/wk/figures.ts'
import { ChemFigure } from './chem/ChemFigure.tsx'
import type { SpotTap } from './guided/SpotTap.tsx'
import { WkFigure } from './wk/WkFigure.tsx'

// Bild zu einer Id unter einer Frage, beim Ergebnis oder auf einer Lernkarte (figure, resultFigure, figures): Werkstoffkunde
// („wk-…“, engine/wk/figures.ts) oder Chemie (engine/chem/figures.ts). tap: Stellen zum Antippen („Im Bild antippen“, seit M5
// Schritt 2c-1; bisher nur Bilder der Werkstoffkunde mit Nummern)
export function FigureById({ id, tap }: { id: string; tap?: SpotTap }) {
  return isWkFigureId(id) ? <WkFigure id={id} tap={tap} /> : <ChemFigure id={id} />
}
