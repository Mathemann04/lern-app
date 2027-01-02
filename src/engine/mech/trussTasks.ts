import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { buildAufbauTask } from './trussBuild.ts'
import { buildKnotenTask, knotenBlocks } from './trussJoint.ts'
import type { TrussTask } from './trussKit.ts'
import { buildNullstabTask } from './trussZero.ts'

// Tätigkeit „Fachwerke“ (M11 Schritt 5a): drei Bausteine, je eine Datei

export type FachwerkBlock = 'aufbau' | 'nullstab' | 'knoten'
export const FACHWERK_IDS: readonly FachwerkBlock[] = ['aufbau', 'nullstab', 'knoten']

const blockOf = (ref: TaskRef): FachwerkBlock | null => FACHWERK_IDS.find((id) => id === seedBlock(ref.seed)?.block) ?? null
export const isFachwerkRef = (ref: TaskRef): boolean => blockOf(ref) !== null

// Bausteine der Aufgabe, ohne sie zu bauen
export const fachwerkBlocks = (ref: TaskRef): readonly string[] => (blockOf(ref) === 'knoten' ? knotenBlocks(ref) : [blockOf(ref)!])

export function buildFachwerkTask(ref: TaskRef): TrussTask {
  const block = blockOf(ref)
  if (block === 'aufbau') return buildAufbauTask(ref)
  if (block === 'nullstab') return buildNullstabTask(ref)
  return buildKnotenTask(ref)
}
