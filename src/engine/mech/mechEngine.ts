import type { FreeTask } from '../check/freeTask.ts'
import type { GuidedTaskBase } from '../guided/types.ts'
import { FREI_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { type Level, type TaskRef, blockSeed, randomSeed, seedBlock } from '../tasks/taskNumber.ts'
import { prepareArrowTask } from './arrowFree.ts'
import type { StaticsFigure } from './figure.ts'
import { FREI_BLOCK_IDS, type FreiBlock, type FreiTask, buildFreiTask, freiTaskBlocks, isFreiBlock } from './freeBodyTasks.ts'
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
// frei als Term (letterFree.ts). Dieselbe Engine baut die Tätigkeit „Freischneiden“ (Schritt 2a, freeBodyTasks.ts; Stufe 3
// „Welcher Pfeil ist falsch?“ seit Schritt 2b-1; frei „Pfeile setzen“ seit Schritt 2b-2, arrowFree.ts).

// Nummern mit einem Baustein des Freischneidens (Schritt 2a) bauen eine Aufgabe zum Freischneiden (auch für Lernkarten)
const isFreiRef = (ref: TaskRef) => {
  const sb = seedBlock(ref.seed)
  return sb !== null && isFreiBlock(sb.block)
}
export const buildMechTask = (ref: TaskRef): MechTask | FrameTask | LetterTask | FreiTask =>
  isFreiRef(ref) ? buildFreiTask(ref) : ref.level === 5 ? buildLetterTask(ref) : ref.level >= 4 ? buildFrameTask(ref) : buildLagerTask(ref)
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

// ---------------------------------------------------------------- Freischneiden (Schritt 2a)

export const planFreiTask = (ref: TaskRef): GuidedTaskBase => buildFreiTask(ref)
export const freiForm = (ref: TaskRef): string => buildFreiTask(ref).form
export const freiExampleFigure = (ref: TaskRef): StaticsFigure => buildFreiTask(ref).statics

// Erst ein angekreuzter Baustein (jeder gleich oft), dann eine Nummer. Stufen 1 und 2 üben genau diesen Baustein; in Stufe 3
// nimmt eine Aufgabe manchmal einen zweiten dazu (Schritt 2b-1), darum dort ziehen, bis alle ihre Bausteine angekreuzt sind
export function nextFreiSeed(level: Level, parts?: ReadonlySet<string>): number {
  const playable = FREI_BLOCK_IDS.filter((b) => FREI_PLAYABLE_COMBOS[level].includes(b))
  const all: readonly FreiBlock[] = playable.length > 0 ? playable : FREI_BLOCK_IDS
  const chosen = all.filter((b) => !parts || parts.has(b))
  const pool = chosen.length > 0 ? chosen : all
  const draw = () => blockSeed(pool[Math.floor(Math.random() * pool.length)], randomSeed())
  if (level !== 3) return draw()
  for (let i = 0; i < 200; i++) {
    const seed = draw()
    if (freiTaskBlocks({ level, seed }).every((b) => pool.includes(b))) return seed
  }
  return draw()
}

// Freier Modus seit Schritt 2b-2: „Pfeile setzen“ (arrowFree.ts)
export const prepareFreiFree = (ref: TaskRef): FreeTask => prepareArrowTask(buildFreiTask(ref))
