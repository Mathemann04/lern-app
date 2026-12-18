import { nextPowerSeed, powerExampleLatex, isPowerRef } from '../powers/powerEngine.ts'
import { isRootRef, nextRootSeed, rootExampleLatex } from '../roots/rootEngine.ts'
import { isLogRef, logExampleLatex, nextLogSeed } from '../logs/logEngine.ts'
import { FRACTION_BLOCKS } from './blocks.ts'
import { FRACTION_COMBOS } from './fractionCombos.ts'
import { fractionExampleLatex, nextFractionSeed } from './fractionPick.ts'
import { LOG_BLOCK_ID, POWER_BLOCK_ID, ROOT_BLOCK_ID } from './termCombos.ts'
import type { Level, TaskRef } from './taskNumber.ts'

// Neue Aufgabe von „Terme umformen“ (seit M14 Schritt 5a Quelle von Bruchrechnung, Potenzen und Wurzeln, Logarithmen; seit M13 Schritt 5c-2a mit dem Baustein „Potenzgesetze“ aus engine/powers/, seit 5c-2b mit
// den „Wurzelgesetzen“ aus engine/roots/, seit 5c-3a mit den „Logarithmengesetzen“ aus engine/logs/): Jeder angekreuzte Baustein kommt etwa gleich oft dran. Ein Baustein mit eigener
// Engine hat den Anteil 1 / (angekreuzte Bausteine mit eigener Engine + angekreuzte Bausteine der Brüche in dieser Stufe).

const ALL_BLOCKS: ReadonlySet<string> = new Set(FRACTION_BLOCKS.map((block) => block.id))

const OWN: readonly { readonly id: string; readonly next: () => number }[] = [
  { id: POWER_BLOCK_ID, next: nextPowerSeed },
  { id: ROOT_BLOCK_ID, next: nextRootSeed },
  { id: LOG_BLOCK_ID, next: nextLogSeed },
]

// Wer wie oft drankommt: die Bausteine mit eigener Engine, die passen, und die angekreuzten Bausteine der Brüche, zu denen es in der
// Stufe passende Aufgaben gibt (Handwerkszeug zählt nicht mit); jeder davon gleich oft. Auch für den Test der Abwechslung je Thema.
export function termShares(level: Level, blocks?: ReadonlySet<string>, fits?: (blocks: readonly string[]) => boolean): { readonly own: readonly string[]; readonly fractionBlocks: number } {
  const chosen = blocks ?? ALL_BLOCKS
  // M14 Schritt 5a: ein Thema mit Handwerkszeug gibt seine Regel mit (fits, ui/catalog.ts fitsSource); sonst alle angekreuzt
  const fitting = fits ?? ((combo: readonly string[]) => combo.every((id) => chosen.has(id)))
  const own = OWN.filter((o) => fitting([o.id])).map((o) => o.id)
  const fractionBlocks = new Set(
    FRACTION_COMBOS[level]
      .map((combo) => combo.split('+'))
      .filter(fitting)
      .flat()
      .filter((id) => chosen.has(id)),
  )
  return { own, fractionBlocks: fractionBlocks.size }
}

export function nextTermSeed(level: Level, blocks?: ReadonlySet<string>, random: () => number = Math.random, fits?: (blocks: readonly string[]) => boolean): number {
  const chosen = blocks ?? ALL_BLOCKS
  const { own, fractionBlocks } = termShares(level, chosen, fits)
  if (own.length === 0) return nextFractionSeed(level, chosen, random, fits)
  const pick = random() * (own.length + fractionBlocks)
  if (pick < own.length) return OWN.find((o) => o.id === own[Math.floor(pick)])!.next()
  return nextFractionSeed(level, chosen, random, fits)
}

export function termExampleLatex(ref: TaskRef): string {
  if (isPowerRef(ref)) return powerExampleLatex(ref)
  if (isRootRef(ref)) return rootExampleLatex(ref)
  if (isLogRef(ref)) return logExampleLatex(ref)
  return fractionExampleLatex(ref)
}
