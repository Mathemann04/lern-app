import type { ExamTask } from '../exam/types.ts'
import type { Explanation } from '../explain/texts.ts'
import { MECH_ERROR_RULES } from '../mech/errorRules.ts'
import { multiPartTask } from './multiPart.ts'
import { supportReactionsTask } from './supportReactions.ts'

// Klausuraufgaben in Technische Mechanik 1 (M11 Schritt 4a, docs/PLAN-M11.md): Aufgabe N der vorläufigen Übungsklausur zur
// Nummer seed. Spielbar sind 3 „Lagerreaktionen“ und 4 „Mehrteiliges Tragwerk“; die anderen kommen mit ihren Themen.
const BUILDERS: Readonly<Record<number, (seed: number) => ExamTask>> = { 3: supportReactionsTask, 4: multiPartTask }
export const MECH_EXAM_TASKS: readonly number[] = Object.keys(BUILDERS).map(Number)

export const mechExamTask = (task: number, seed: number): ExamTask | null => BUILDERS[task]?.(seed) ?? null

const RULES = new Map(MECH_ERROR_RULES.map((r) => [r.id, r]))
export function mechErrorInfo(id: string): { name: string; why?: Explanation } | null {
  const rule = RULES.get(id)
  return rule ? { name: rule.name, why: rule.why } : null
}
