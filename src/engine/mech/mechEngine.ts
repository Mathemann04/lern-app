import type { FreeTask } from '../check/freeTask.ts'
import { AUSNAHME_BLOCK, type AusnahmeTask, buildAusnahmeTask, isAusnahmeRef } from './ausnahmeTasks.ts'
import { BESTIMMT_BLOCK, type BestimmtTask, buildBestimmtTask, isBestimmtRef } from './bestimmtTasks.ts'
import type { GuidedTaskBase } from '../guided/types.ts'
import { FREI_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { type Level, type TaskRef, blockSeed, randomSeed, seedBlock } from '../tasks/taskNumber.ts'
import { prepareArrowTask } from './arrowFree.ts'
import { prepareArrowPartsTask } from './arrowParts.ts'
import type { StaticsFigure } from './figure.ts'
import { type PairTask, buildFiveTask } from './freeBodyPair.ts'
import { PARTS_BLOCK, type PartsTask, buildPartsTask } from './freeBodyParts.ts'
import type { ThreeTask } from './freeBodyThree.ts'
import { FREI_BLOCK_IDS, type FreiTask, buildFreiTask, freiTaskBlocks, isFreiBlock } from './freeBodyTasks.ts'
import { type FrameTask, MECH_BLOCK_IDS, buildFrameTask, frameTaskBlocks } from './frameTasks.ts'
import { prepareMechFreeTask } from './free.ts'
import { type MehrteiligLetterTask, buildGelenkLetterTask } from './gelenkLetters.ts'
import { MEHRTEILIG_BLOCK, type MehrteiligTask, buildMehrteiligTask, isMehrteiligRef } from './gelenkTasks.ts'
import { type LeiterLetterTask, buildLeiterLetterTask, isLeiterRef } from './leiterLetters.ts'
import { type DreiLetterTask, buildDreiLetterTask, isDreiRef } from './dreiLetters.ts'
import { LAGER_BLOCK_IDS, type MechTask, buildLagerTask, lagerTaskBlocks } from './lagerTasks.ts'
import { prepareLetterFreeTask } from './letterFree.ts'
import { type LetterTask, buildLetterTask, letterTaskBlocks } from './letterTasks.ts'
import { type PartsThingTask, buildPartsThingTask } from './thingParts.ts'
import { prepareThingFree, preparePartsThingFree } from './thingFree.ts'
import type { TrussTask } from './trussKit.ts'
import { FACHWERK_IDS, buildFachwerkTask, fachwerkBlocks, isFachwerkRef } from './trussTasks.ts'
import { MODELL_BLOCK, type ThingTask, buildThingTask, isModellRef } from './thingTasks.ts'

// Engine der Tätigkeit „Lagerkräfte“ (M11) für die Oberfläche (ui/courseEngines.ts). Stufen 1 bis 3 rechnen exakt am
// waagrechten Balken (lagerTasks.ts, Schritt 1a), Stufe 4 mit echten Zahlen an Balken, Winkeln und Rahmen
// (frameTasks.ts, Schritt 1b-1). Nummern mit Baustein („einzelkraft.2-4711“); ab Stufe 2 nimmt eine Aufgabe manchmal
// weitere Bausteine dazu, darum zieht nextSeed so lange, bis alle Bausteine der Aufgabe angekreuzt sind. Freier Modus seit
// Schritt 1b-2a (free.ts): alle gesuchten Größen eintippen. Stufe 5 rechnet mit Buchstaben (letterTasks.ts, Schritt 1b-2c),
// frei als Term (letterFree.ts). Dieselbe Engine baut die Tätigkeit „Freischneiden“ (Schritt 2a, freeBodyTasks.ts; Stufe 3
// „Welcher Pfeil ist falsch?“ seit Schritt 2b-1; frei „Pfeile setzen“ seit Schritt 2b-2, arrowFree.ts; Stufe 4 mit zwei Teilen und
// einem Gelenk seit Schritt 2c-1, freeBodyParts.ts; Stufe 5 mit drei Teilen und zwei Gelenken seit Schritt 2c-2a,
// freeBodyThree.ts; „Vom echten Ding zum Modell“ in den Stufen 1 bis 3 seit Schritt 2d-1, thingTasks.ts, in den Stufen 4 und 5
// mit Dingen aus mehreren Teilen seit Schritt 2d-2a, thingParts.ts; frei seit Schritt 2d-2b: erst Lager wählen, dann Pfeile setzen,
// thingFree.ts).

// alle Bausteine des Freischneidens: die Anschlüsse (Stufen 1 bis 3), „Gelenke und mehrere Teile“ (ab Stufe 4) und „Vom echten
// Ding zum Modell“ (Stufen 1 bis 3, Schritt 2d-1)
const FREI_ALL: readonly string[] = [...FREI_BLOCK_IDS, PARTS_BLOCK, MODELL_BLOCK]

// Nummern mit einem Baustein des Freischneidens (Schritt 2a) bauen eine Aufgabe zum Freischneiden (auch für Lernkarten)
const isFreiRef = (ref: TaskRef) => {
  const sb = seedBlock(ref.seed)
  return sb !== null && (isFreiBlock(sb.block) || sb.block === PARTS_BLOCK || sb.block === MODELL_BLOCK)
}

// Freischneiden: Stufen 1 bis 3 ein Teil (freeBodyTasks.ts), Stufe 4 zwei Teile mit Gelenk (freeBodyParts.ts), Stufe 5 drei
// Teile mit zwei Gelenken (freeBodyThree.ts) oder Walzen bzw. Stehleiter (freeBodyPair.ts, Schritt 2c-2b); „Vom echten Ding zum
// Modell“ in den Stufen 1 bis 3 (thingTasks.ts, Schritt 2d-1), in den Stufen 4 und 5 mit Dingen aus mehreren Teilen (thingParts.ts,
// Schritt 2d-2a)
export const buildFrei = (ref: TaskRef): FreiTask | PartsTask | ThreeTask | PairTask | ThingTask | PartsThingTask =>
  isModellRef(ref) ? (ref.level <= 3 ? buildThingTask(ref) : buildPartsThingTask(ref)) : ref.level === 5 ? buildFiveTask(ref) : ref.level === 4 ? buildPartsTask(ref) : buildFreiTask(ref)
const freiBlocksOf = (ref: TaskRef): readonly string[] => (isModellRef(ref) ? [MODELL_BLOCK] : ref.level >= 4 ? buildFrei(ref).blocks : freiTaskBlocks(ref))

// „Mehrteilig mit Gelenk“: Stufe 4 mit Zahlen (Schritt 3b), Stufe 5 mit Buchstaben (Schritt 3c-1), dort ein Teil der Nummern als
// Stehleiter mit Seil (Schritt 3c-2a) oder drei Teile mit schrägem Loslager (Schritt 3c-2b)
const buildMehrteilig5 = (ref: TaskRef): MehrteiligLetterTask | LeiterLetterTask | DreiLetterTask =>
  isLeiterRef(ref) ? buildLeiterLetterTask(ref) : isDreiRef(ref) ? buildDreiLetterTask(ref) : buildGelenkLetterTask(ref)
const buildMehrteilig = (ref: TaskRef): MehrteiligTask | MehrteiligLetterTask | LeiterLetterTask | DreiLetterTask => (ref.level === 5 ? buildMehrteilig5(ref) : buildMehrteiligTask(ref))

export const buildMechTask = (
  ref: TaskRef,
): MechTask | FrameTask | LetterTask | FreiTask | PartsTask | ThreeTask | PairTask | ThingTask | PartsThingTask | BestimmtTask | MehrteiligTask | MehrteiligLetterTask | LeiterLetterTask | DreiLetterTask | AusnahmeTask | TrussTask =>
  isFachwerkRef(ref)
    ? buildFachwerkTask(ref)
    : isFreiRef(ref)
    ? buildFrei(ref)
    : isBestimmtRef(ref)
      ? buildBestimmtTask(ref)
      : isMehrteiligRef(ref)
        ? buildMehrteilig(ref)
        : isAusnahmeRef(ref) ? buildAusnahmeTask(ref) : ref.level === 5 ? buildLetterTask(ref) : ref.level >= 4 ? buildFrameTask(ref) : buildLagerTask(ref)
// „Statische Bestimmtheit“ (Schritt 3a), „Mehrteilig mit Gelenk“ (Schritt 3b) und „Ausnahmewinkel“ (Schritt 3c-3) sind immer allein
export const mechTaskBlocks = (ref: TaskRef): readonly string[] =>
  isBestimmtRef(ref) ? [BESTIMMT_BLOCK] : isMehrteiligRef(ref) ? [MEHRTEILIG_BLOCK] : isAusnahmeRef(ref) ? [AUSNAHME_BLOCK] : ref.level === 5 ? letterTaskBlocks(ref) : ref.level >= 4 ? frameTaskBlocks(ref) : lagerTaskBlocks(ref)

export const planLagerTask = (ref: TaskRef): GuidedTaskBase => buildMechTask(ref)
export const lagerForm = (ref: TaskRef): string => buildMechTask(ref).form
export const lagerExampleFigure = (ref: TaskRef): StaticsFigure => buildMechTask(ref).statics

// Bausteine, die es in der Stufe gibt (die Bestimmtheit in jeder, „Mehrteilig mit Gelenk“ ab Stufe 4, „Ausnahmewinkel“ nur in Stufe 5)
const blocksAt = (level: Level): readonly string[] => [...(level >= 4 ? MECH_BLOCK_IDS : LAGER_BLOCK_IDS), BESTIMMT_BLOCK, ...(level >= 4 ? [MEHRTEILIG_BLOCK] : []), ...(level === 5 ? [AUSNAHME_BLOCK] : [])]

export function nextLagerSeed(level: Level, parts?: ReadonlySet<string>): number {
  const all = blocksAt(level)
  const chosen = all.filter((id) => !parts || parts.has(id))
  const pool: readonly string[] = chosen.length > 0 ? chosen : all
  for (let i = 0; i < 200; i++) {
    const block = pool[Math.floor(Math.random() * pool.length)]
    const seed = blockSeed(block, randomSeed())
    if (mechTaskBlocks({ level, seed }).every((b) => pool.includes(b))) return seed
  }
  return blockSeed(pool[0], randomSeed())
}

// Die Bestimmtheit gibt es nur geführt (abzählen und urteilen ist Auswahl); im freien Modus geht sie geführt (PracticePage.tsx)
export const hasLagerFreeTask = (ref: TaskRef): boolean => !isBestimmtRef(ref)

export function prepareLagerFree(ref: TaskRef): FreeTask {
  if (isMehrteiligRef(ref)) {
    if (ref.level !== 5) return prepareMechFreeTask(buildMehrteiligTask(ref).answers)
    const task = buildMehrteilig5(ref)
    return prepareLetterFreeTask(task.answers, task.letters, 'a')
  }
  if (isAusnahmeRef(ref)) {
    const task = buildAusnahmeTask(ref)
    return { ...prepareMechFreeTask(task.answers), instruction: task.freeInstruction }
  }
  if (ref.level === 5) {
    const task = buildLetterTask(ref)
    return prepareLetterFreeTask(task.answers, task.letters, task.frame.unit)
  }
  return prepareMechFreeTask(ref.level >= 4 ? buildFrameTask(ref).answers : buildLagerTask(ref).answers)
}

// ---------------------------------------------------------------- Freischneiden (Schritt 2a)

export const planFreiTask = (ref: TaskRef): GuidedTaskBase => buildFrei(ref)
export const freiForm = (ref: TaskRef): string => buildFrei(ref).form
export const freiExampleFigure = (ref: TaskRef): StaticsFigure => buildFrei(ref).statics

// Erst ein angekreuzter Baustein, der in der Stufe allein vorkommt (jeder gleich oft; in Stufen 4 und 5 nur „Gelenke“), dann eine
// Nummer. Stufen 1 und 2 üben genau diesen Baustein; ab Stufe 3 nimmt eine Aufgabe manchmal weitere dazu (Schritt 2b-1, in
// Stufe 4 die Bausteine ihrer besonderen Lager), darum dort ziehen, bis alle ihre Bausteine angekreuzt sind
export function nextFreiSeed(level: Level, parts?: ReadonlySet<string>): number {
  const playable = FREI_ALL.filter((b) => FREI_PLAYABLE_COMBOS[level].includes(b))
  const all: readonly string[] = playable.length > 0 ? playable : FREI_BLOCK_IDS
  const chosen = all.filter((b) => !parts || parts.has(b))
  const pool = chosen.length > 0 ? chosen : all
  const draw = () => blockSeed(pool[Math.floor(Math.random() * pool.length)], randomSeed())
  if (level < 3) return draw()
  // ohne angekreuzten spielbaren Baustein wie bisher: jede Aufgabe
  const allowed = (b: string) => !parts || chosen.length === 0 || parts.has(b)
  for (let i = 0; i < 200; i++) {
    const seed = draw()
    if (freiBlocksOf({ level, seed }).every(allowed)) return seed
  }
  return draw()
}

// Freier Modus seit Schritt 2b-2: „Pfeile setzen“ (arrowFree.ts); Stufen 4 und 5 an mehreren Teilen seit Schritt 2c-3
// (arrowParts.ts); „Vom echten Ding zum Modell“ seit Schritt 2d-2b: erst Lager wählen, dann Pfeile setzen (thingFree.ts)
export function prepareFreiFree(ref: TaskRef): FreeTask {
  if (isModellRef(ref)) return ref.level <= 3 ? prepareThingFree(buildThingTask(ref)) : preparePartsThingFree(buildPartsThingTask(ref))
  if (ref.level >= 4) {
    const task = buildFrei(ref)
    if (!('scene' in task) && !('thing' in task)) return prepareArrowPartsTask(task)
  }
  return prepareArrowTask(buildFreiTask(ref))
}

// ---------------------------------------------------------------- Fachwerke (Schritt 5a)

export const planFachwerkTask = (ref: TaskRef): GuidedTaskBase => buildFachwerkTask(ref)
export const fachwerkForm = (ref: TaskRef): string => buildFachwerkTask(ref).form
export const fachwerkExampleFigure = (ref: TaskRef): StaticsFigure => buildFachwerkTask(ref).statics

// Jeder angekreuzte Baustein gleich oft; das Knotenpunktverfahren nimmt ab Stufe 3 manchmal andere dazu, darum ziehen, bis alle
// Bausteine der Aufgabe angekreuzt sind
export function nextFachwerkSeed(level: Level, parts?: ReadonlySet<string>): number {
  const chosen = FACHWERK_IDS.filter((id) => !parts || parts.has(id))
  const pool: readonly string[] = chosen.length > 0 ? chosen : FACHWERK_IDS
  const block = pool[Math.floor(Math.random() * pool.length)]
  for (let i = 0; i < 300; i++) {
    const seed = blockSeed(block, randomSeed())
    if (fachwerkBlocks({ level, seed }).every((b) => pool.includes(b))) return seed
  }
  return blockSeed(block, randomSeed())
}

// Frei: Lagerkräfte und Stabkräfte eintippen; Aufbau und Nullstäbe bestehen aus Auswählen und Antippen und gehen geführt
export const hasFachwerkFreeTask = (ref: TaskRef): boolean => seedBlock(ref.seed)?.block === 'knoten'

export function prepareFachwerkFree(ref: TaskRef): FreeTask {
  const task = buildFachwerkTask(ref)
  return { ...prepareMechFreeTask(task.answers), instruction: task.freeInstruction }
}
