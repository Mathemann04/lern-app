import { nextPowerSeed, powerExampleLatex, isPowerRef } from '../powers/powerEngine.ts'
import { FRACTION_BLOCKS } from './blocks.ts'
import { FRACTION_COMBOS } from './fractionCombos.ts'
import { fractionExampleLatex, nextFractionSeed } from './fractionPick.ts'
import { POWER_BLOCK_ID } from './termCombos.ts'
import type { Level, TaskRef } from './taskNumber.ts'

// Neue Aufgabe von „Terme umformen“ (seit M13 Schritt 5c-2a mit dem Baustein „Potenzgesetze“ aus engine/powers/): Sind die
// Potenzgesetze angekreuzt und dazu Bausteine der Brüche, die in der Stufe vorkommen, kommt jeder angekreuzte Baustein etwa
// gleich oft dran: die Potenzgesetze mit dem Anteil 1 / (1 + Zahl der angekreuzten Bausteine der Brüche in dieser Stufe).

const ALL_BLOCKS: ReadonlySet<string> = new Set(FRACTION_BLOCKS.map((block) => block.id))

const fitsIn = (combo: string, blocks: ReadonlySet<string>) => combo.split('+').every((id) => blocks.has(id))

export function nextTermSeed(level: Level, blocks?: ReadonlySet<string>, random: () => number = Math.random): number {
  const chosen = blocks ?? ALL_BLOCKS
  if (!chosen.has(POWER_BLOCK_ID)) return nextFractionSeed(level, chosen, random)
  const fitting = FRACTION_COMBOS[level].filter((combo) => fitsIn(combo, chosen))
  if (fitting.length === 0) return nextPowerSeed()
  const fractionBlocks = new Set(fitting.flatMap((combo) => combo.split('+')))
  return random() < 1 / (1 + fractionBlocks.size) ? nextPowerSeed() : nextFractionSeed(level, chosen, random)
}

export const termExampleLatex = (ref: TaskRef): string => (isPowerRef(ref) ? powerExampleLatex(ref) : fractionExampleLatex(ref))
