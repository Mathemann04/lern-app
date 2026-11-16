import { isWkFigureId } from '../engine/wk/figures.ts'
import { ChemFigure } from './chem/ChemFigure.tsx'
import { WkFigure } from './wk/WkFigure.tsx'

// Bild zu einer Id unter einer Frage, beim Ergebnis oder auf einer Lernkarte (figure, resultFigure, figures): Werkstoffkunde
// („wk-…“, engine/wk/figures.ts) oder Chemie (engine/chem/figures.ts)
export function FigureById({ id }: { id: string }) {
  return isWkFigureId(id) ? <WkFigure id={id} /> : <ChemFigure id={id} />
}
