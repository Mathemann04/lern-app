import type { FreeTask } from '../check/freeTask.ts'
import type { GuidedTaskBase } from '../guided/types.ts'
import { type Level, type TaskRef, blockSeed, randomSeed } from '../tasks/taskNumber.ts'
import type { StaticsFigure } from './figure.ts'
import { LAGER_BLOCK_IDS, type LagerBlock, buildLagerTask, lagerTaskBlocks } from './lagerTasks.ts'

// Engine der Tätigkeit „Lagerkräfte“ (M11 Schritt 1a) für die Oberfläche (ui/courseEngines.ts). Nummern mit Baustein
// („einzelkraft.2-4711“); in Stufe 2 und 3 nimmt eine Aufgabe manchmal weitere Bausteine dazu, darum zieht nextSeed so
// lange, bis alle Bausteine der Aufgabe angekreuzt sind. Den freien Modus gibt es ab Schritt 1b.

export const planLagerTask = (ref: TaskRef): GuidedTaskBase => buildLagerTask(ref)
export const lagerForm = (ref: TaskRef): string => buildLagerTask(ref).form
export const lagerExampleFigure = (ref: TaskRef): StaticsFigure => buildLagerTask(ref).statics

export function nextLagerSeed(level: Level, parts?: ReadonlySet<string>): number {
  const chosen = LAGER_BLOCK_IDS.filter((id) => !parts || parts.has(id))
  const pool: readonly LagerBlock[] = chosen.length > 0 ? chosen : LAGER_BLOCK_IDS
  for (let i = 0; i < 200; i++) {
    const block = pool[Math.floor(Math.random() * pool.length)]
    const seed = blockSeed(block, randomSeed())
    if (lagerTaskBlocks({ level, seed }).every((b) => pool.includes(b))) return seed
  }
  return blockSeed(pool[0], randomSeed())
}

export function prepareLagerFree(_ref: TaskRef): FreeTask {
  throw new Error('Den freien Modus der Lagerkräfte gibt es ab M11 Schritt 1b.')
}
