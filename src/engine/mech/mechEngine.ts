import type { FreeTask } from '../check/freeTask.ts'
import type { GuidedTaskBase } from '../guided/types.ts'
import { type Level, type TaskRef, blockSeed, randomSeed } from '../tasks/taskNumber.ts'
import type { StaticsFigure } from './figure.ts'
import { type FrameTask, MECH_BLOCK_IDS, type MechBlock, buildFrameTask, frameTaskBlocks } from './frameTasks.ts'
import { prepareMechFreeTask } from './free.ts'
import { LAGER_BLOCK_IDS, type MechTask, buildLagerTask, lagerTaskBlocks } from './lagerTasks.ts'
import { prepareLetterFreeTask } from './letterFree.ts'
import { type LetterTask, buildLetterTask, letterTaskBlocks } from './letterTasks.ts'

// Engine der Tätigkeit „Lagerkräfte“ (M11) für die Oberfläche (ui/courseEngines.ts). Stufen 1 bis 3 rechnen exakt am
// waagrechten Balken (lagerTasks.ts, Schritt 1a), Stufe 4 mit echten Zahlen an Balken, Winkeln und Rahmen
// (frameTasks.ts, Schritt 1b-1). Nummern mit Baustein („einzelkraft.2-4711“); ab Stufe 2 nimmt eine Aufgabe manchmal
// weitere Bausteine dazu, darum zieht nextSeed so lange, bis alle Bausteine der Aufgabe angekreuzt sind. Freier Modus seit
// Schritt 1b-2a (free.ts): alle gesuchten Größen eintippen. Stufe 5 rechnet mit Buchstaben (letterTasks.ts, Schritt 1b-2c),
// frei als Term (letterFree.ts).

export const buildMechTask = (ref: TaskRef): MechTask | FrameTask | LetterTask => (ref.level === 5 ? buildLetterTask(ref) : ref.level >= 4 ? buildFrameTask(ref) : buildLagerTask(ref))
export const mechTaskBlocks = (ref: TaskRef): readonly MechBlock[] => (ref.level === 5 ? letterTaskBlocks(ref) : ref.level >= 4 ? frameTaskBlocks(ref) : lagerTaskBlocks(ref))

export const planLagerTask = (ref: TaskRef): GuidedTaskBase => buildMechTask(ref)
export const lagerForm = (ref: TaskRef): string => buildMechTask(ref).form
export const lagerExampleFigure = (ref: TaskRef): StaticsFigure => buildMechTask(ref).statics

// Bausteine, die es in der Stufe gibt
const blocksAt = (level: Level): readonly MechBlock[] => (level >= 4 ? MECH_BLOCK_IDS : LAGER_BLOCK_IDS)

export function nextLagerSeed(level: Level, parts?: ReadonlySet<string>): number {
  const all = blocksAt(level)
  const chosen = all.filter((id) => !parts || parts.has(id))
  const pool: readonly MechBlock[] = chosen.length > 0 ? chosen : all
  for (let i = 0; i < 200; i++) {
    const block = pool[Math.floor(Math.random() * pool.length)]
    const seed = blockSeed(block, randomSeed())
    if (mechTaskBlocks({ level, seed }).every((b) => pool.includes(b))) return seed
  }
  return blockSeed(pool[0], randomSeed())
}

export function prepareLagerFree(ref: TaskRef): FreeTask {
  if (ref.level === 5) {
    const task = buildLetterTask(ref)
    return prepareLetterFreeTask(task.answers, task.letters, task.frame.unit)
  }
  return prepareMechFreeTask(ref.level >= 4 ? buildFrameTask(ref).answers : buildLagerTask(ref).answers)
}
