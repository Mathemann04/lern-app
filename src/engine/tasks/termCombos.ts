import { FRACTION_COMBOS } from './fractionCombos.ts'

// Tätigkeit „Terme umformen“: welche Bausteine zusammen in einer Aufgabe vorkommen, je Stufe (reine Daten für die Seiten ohne
// Engine). Die Bruch-Aufgaben stehen im Verzeichnis (fractionCombos.ts, erzeugt von scripts/fraction-index.ts); die
// Potenzgesetze (M13 Schritt 5c-2a, eigene Engine engine/powers/) gibt es in jeder Stufe, immer allein.

export const POWER_BLOCK_ID = 'potenzgesetze'

export const TERM_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  1: [...FRACTION_COMBOS[1], POWER_BLOCK_ID],
  2: [...FRACTION_COMBOS[2], POWER_BLOCK_ID],
  3: [...FRACTION_COMBOS[3], POWER_BLOCK_ID],
  4: [...FRACTION_COMBOS[4], POWER_BLOCK_ID],
  5: [...FRACTION_COMBOS[5], POWER_BLOCK_ID],
}
