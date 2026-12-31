import type { ExamTask } from '../../exam/types.ts'
import type { Explanation } from '../../explain/texts.ts'
import { KON_ERROR_RULES } from '../errorRules.ts'
import { KON_MISCONCEPTIONS } from '../misconceptions/index.ts'
import { buildTask1 } from './task1.ts'
import { buildTask2 } from './task2.ts'
import { buildTask3 } from './task3.ts'
import { buildTask4 } from './task4.ts'
import { buildTask5 } from './task5.ts'
import { buildTask6 } from './task6.ts'
import { buildTask7 } from './task7.ts'
import { buildTask9 } from './task9.ts'
import { buildTask10 } from './task10.ts'
import { buildTask11 } from './task11.ts'
import { buildTask12 } from './task12.ts'

// Klausuraufgaben in Konstruktion 1 zum Üben (#/klausur/konstruktion/aufgabe/<N>, M15 ab Schritt 4: 1 bis 4, 10 und 12, seit Schritt 5 auch 9, seit Schritt 6 auch 11, seit Schritt 7 auch 7, seit Schritt 8 auch 6, seit Schritt 9 auch 5); die Nummern
// und der Bauplan stehen im Katalog (ui/catalog.ts, examBlocks am Fach)
export const KON_EXAM_TASKS: Readonly<Record<number, (seed: number) => ExamTask>> = { 1: buildTask1, 2: buildTask2, 3: buildTask3, 4: buildTask4, 5: buildTask5, 6: buildTask6, 7: buildTask7, 9: buildTask9, 10: buildTask10, 11: buildTask11, 12: buildTask12 }

export const konExamTask = (task: number, seed: number): ExamTask | null => KON_EXAM_TASKS[task]?.(seed) ?? null

const RULES = new Map(KON_ERROR_RULES.map((r) => [r.id, r]))
const MISCONCEPTIONS = new Map(Object.values(KON_MISCONCEPTIONS).flatMap((c) => c.names).map((m) => [m.id, m]))

// Name und „Warum ist das falsch?" eines Rechenfehlers für die Auswertung; bei einem Denkfehler nur der Name (die Erklärung steht an
// der Antwort, ExamOption.why)
export function konErrorInfo(id: string): { name: string; why?: Explanation } | null {
  const rule = RULES.get(id)
  if (rule) return { name: rule.name, why: rule.why }
  const mis = MISCONCEPTIONS.get(id)
  return mis ? { name: mis.name } : null
}
