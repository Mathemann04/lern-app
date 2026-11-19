import { nextPowerSeed, powerExampleLatex, isPowerRef } from '../powers/powerEngine.ts'
import { isRootRef, nextRootSeed, rootExampleLatex } from '../roots/rootEngine.ts'
import { isLogRef, logExampleLatex, nextLogSeed } from '../logs/logEngine.ts'
import { FRACTION_BLOCKS } from './blocks.ts'
import { FRACTION_COMBOS } from './fractionCombos.ts'
import { fractionExampleLatex, nextFractionSeed } from './fractionPick.ts'
import { LOG_BLOCK_ID, POWER_BLOCK_ID, ROOT_BLOCK_ID } from './termCombos.ts'
import type { Level, TaskRef } from './taskNumber.ts'

// Neue Aufgabe von „Terme umformen“ (seit M13 Schritt 5c-2a mit dem Baustein „Potenzgesetze“ aus engine/powers/, seit 5c-2b mit
// den „Wurzelgesetzen“ aus engine/roots/, seit 5c-3a mit den „Logarithmengesetzen“ aus engine/logs/): Jeder angekreuzte Baustein kommt etwa gleich oft dran. Ein Baustein mit eigener
// Engine hat den Anteil 1 / (angekreuzte Bausteine mit eigener Engine + angekreuzte Bausteine der Brüche in dieser Stufe).

const ALL_BLOCKS: ReadonlySet<string> = new Set(FRACTION_BLOCKS.map((block) => block.id))

const fitsIn = (combo: string, blocks: ReadonlySet<string>) => combo.split('+').every((id) => blocks.has(id))

const OWN: readonly { readonly id: string; readonly next: () => number }[] = [
  { id: POWER_BLOCK_ID, next: nextPowerSeed },
  { id: ROOT_BLOCK_ID, next: nextRootSeed },
  { id: LOG_BLOCK_ID, next: nextLogSeed },
]

export function nextTermSeed(level: Level, blocks?: ReadonlySet<string>, random: () => number = Math.random): number {
  const chosen = blocks ?? ALL_BLOCKS
  const own = OWN.filter((o) => chosen.has(o.id))
  if (own.length === 0) return nextFractionSeed(level, chosen, random)
  const fitting = FRACTION_COMBOS[level].filter((combo) => fitsIn(combo, chosen))
  const fractionBlocks = new Set(fitting.flatMap((combo) => combo.split('+')))
  const total = own.length + fractionBlocks.size
  const pick = random() * total
  if (pick < own.length) return own[Math.floor(pick)].next()
  return nextFractionSeed(level, chosen, random)
}

export function termExampleLatex(ref: TaskRef): string {
  if (isPowerRef(ref)) return powerExampleLatex(ref)
  if (isRootRef(ref)) return rootExampleLatex(ref)
  if (isLogRef(ref)) return logExampleLatex(ref)
  return fractionExampleLatex(ref)
}
