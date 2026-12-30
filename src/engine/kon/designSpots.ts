import type { Explanation } from '../quiz/types.ts'

// Eine Stelle, die es gut und ungünstig gezeichnet gibt, mit Mangel, Abhilfe und Grund (allgemein seit M15 Schritt 3b). Daten je Thema:
// joints.ts (Montage), turnSpots.ts (Drehen und Schleifen); Aufgaben daraus in generators/spots.ts, Kacheln in ui/kon/SpotTiles.tsx.

export type SpotSide = 'gut' | 'schlecht'
export type SpotWrong = readonly [text: string, misconception: string, why?: Explanation]
export type DesignSpot = {
  readonly id: string
  // Worum es geht, ohne den Mangel zu nennen
  readonly name: string
  // Angabe, ohne die man dem Bild nicht ansieht, ob es gut ist (Stückzahl, Glühen), ohne Punkt: steht in jeder Aufgabe mit dieser Stelle
  readonly given?: string
  // Stellen, deren Abhilfe hier auch passte: stehen nie im selben Bild
  readonly apart?: readonly string[]
  // Mangel im Bild (Antwort auf „Was stört hier?“) und Abhilfe, beide ohne Punkt
  readonly flaw: string
  readonly fix: string
  // Warum die gute Ausführung besser ist (Antwort auf „Warum?“), ohne Punkt
  readonly reason: string
  // Denkfehler, wenn man diese Stelle übersieht oder falsch begründet
  readonly mis: string
  readonly why: Explanation
  // falsche Gründe und falsche Abhilfen mit ihrem Denkfehler; ohne eigenen Text gilt der allgemeine
  readonly wrongReasons: readonly SpotWrong[]
  readonly wrongFixes: readonly SpotWrong[]
  // Was man sieht (Vorlesehilfen), ohne zu werten
  readonly seen: Readonly<Record<SpotSide, string>>
}
