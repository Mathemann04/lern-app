import type { ExamTask } from '../../exam/types.ts'
import type { Explanation } from '../../explain/texts.ts'
import { WK_ERROR_RULES } from '../errorRules.ts'
import { buildTask3 } from './task3.ts'
import { buildTask9 } from './task9.ts'

// Klausuraufgaben der Werkstoffkunde zum Üben (#/klausur/werkstoffkunde/aufgabe/<N>, M5 ab Schritt 3c: 9, seit 4c: 3); die Nummern und der
// geschätzte Bauplan stehen im Katalog (ui/catalog.ts, examBlocks am Fach)
export const WK_EXAM_TASKS: Readonly<Record<number, (seed: number) => ExamTask>> = { 3: buildTask3, 9: buildTask9 }

export const wkExamTask = (task: number, seed: number): ExamTask | null => WK_EXAM_TASKS[task]?.(seed) ?? null

const RULES = new Map(WK_ERROR_RULES.map((r) => [r.id, r]))

// Name und „Warum ist das falsch?" eines Rechen- oder Ablesefehlers für die Auswertung
export function wkErrorInfo(id: string): { name: string; why?: Explanation } | null {
  const rule = RULES.get(id)
  return rule ? { name: rule.name, why: rule.why } : null
}
