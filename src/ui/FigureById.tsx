import { isKonFigureId, konFigure } from '../engine/kon/figures.ts'
import { isWkFigureId } from '../engine/wk/figures.ts'
import { ChemFigure } from './chem/ChemFigure.tsx'
import type { SpotTap } from './guided/SpotTap.tsx'
import { KonDrawing, KonFigure } from './kon/KonFigure.tsx'
import { WkFigure } from './wk/WkFigure.tsx'

// Bild zu einer Id unter einer Frage, beim Ergebnis oder auf einer Lernkarte (figure, resultFigure, figures): Werkstoffkunde
// („wk-…“, engine/wk/figures.ts), Konstruktion („kon-…“, engine/kon/figures.ts, M15) oder Chemie (engine/chem/figures.ts). tap:
// Stellen zum Antippen („Im Bild antippen“, seit M5 Schritt 2c-1; Bilder der Werkstoffkunde und Konstruktion mit Nummern)
export function FigureById({ id, tap }: { id: string; tap?: SpotTap }) {
  if (isKonFigureId(id)) return <KonFigure id={id} tap={tap} />
  return isWkFigureId(id) ? <WkFigure id={id} tap={tap} /> : <ChemFigure id={id} />
}

// Bild als Antwort oder als Bild zum Ordnen, ohne Rahmen (M15 Schritt 1a; bisher nur Konstruktion): label für Vorlesehilfen
export function FigureChoice({ id, label }: { id: string; label: string }) {
  const figure = isKonFigureId(id) ? konFigure(id) : null
  return figure ? <KonDrawing figure={figure} label={label} /> : null
}
