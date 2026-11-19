import { FRACTION_COMBOS } from './fractionCombos.ts'

// Tätigkeit „Terme umformen“: welche Bausteine zusammen in einer Aufgabe vorkommen, je Stufe (reine Daten für die Seiten ohne
// Engine). Die Bruch-Aufgaben stehen im Verzeichnis (fractionCombos.ts, erzeugt von scripts/fraction-index.ts); die
// Potenzgesetze (M13 Schritt 5c-2a, eigene Engine engine/powers/), die Wurzelgesetze (5c-2b, engine/roots/) und die
// Logarithmengesetze (5c-3a, engine/logs/) gibt es in jeder Stufe, immer allein.

export const POWER_BLOCK_ID = 'potenzgesetze'
export const ROOT_BLOCK_ID = 'wurzelgesetze'
export const LOG_BLOCK_ID = 'logarithmengesetze'

// Bausteine mit eigener Engine und eigenen Nummern
export const OWN_ENGINE_BLOCKS: readonly string[] = [POWER_BLOCK_ID, ROOT_BLOCK_ID, LOG_BLOCK_ID]

export const TERM_COMBOS: Readonly<Record<1 | 2 | 3 | 4 | 5, readonly string[]>> = {
  1: [...FRACTION_COMBOS[1], ...OWN_ENGINE_BLOCKS],
  2: [...FRACTION_COMBOS[2], ...OWN_ENGINE_BLOCKS],
  3: [...FRACTION_COMBOS[3], ...OWN_ENGINE_BLOCKS],
  4: [...FRACTION_COMBOS[4], ...OWN_ENGINE_BLOCKS],
  5: [...FRACTION_COMBOS[5], ...OWN_ENGINE_BLOCKS],
}
