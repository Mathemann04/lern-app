// Aufbau des Verzeichnisses der Aufgaben von „Terme umformen“ nach Bausteinen (scripts/fraction-index.ts,
// fractionIndex.ts, M13 Schritt 5c-1): wie viele Nummern je Stufe erfasst sind. Geschrieben wird mit INDEX_ALPHABET aus
// rearrangeIndexFormat.ts. In Stufe 5 sind es mehr, weil sich dort viele Vorlagen die Nummern teilen (etwa jede 30.
// Aufgabe sind Hyperbelfunktionen).

export const FRACTION_INDEX_LEVELS: Readonly<Record<1 | 2 | 3 | 4 | 5, number>> = { 1: 2000, 2: 2000, 3: 2000, 4: 3000, 5: 10000 }
