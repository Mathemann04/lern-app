import { chemErrorInfo, chemExamTask } from '../chem/exam/index.ts'
import { chemMockExam, pickMockId } from '../chem/exam/mock.ts'
import type { Explanation } from '../explain/texts.ts'
import { konErrorInfo, konExamTask } from '../kon/exam/index.ts'
import { mathErrorInfo, mathExamTask } from '../mathExam/index.ts'
import { MATH_MOCKS, mathMockExam, mathMockForms, pickMathMockId } from '../mathExam/mock.ts'
import { wkErrorInfo, wkExamTask } from '../wk/exam/index.ts'
import type { MockExam } from './mock.ts'
import type { ExamTask } from './types.ts'

// Klausuraufgaben aller Fächer (Seiten „Klausuraufgabe N üben" und Probeklausur)
export function examTaskFor(subject: string, task: number, seed: number): ExamTask | null {
  if (subject === 'chemie') return chemExamTask(task, seed)
  if (subject === 'mathe') return mathExamTask(task, seed)
  if (subject === 'werkstoffkunde') return wkExamTask(task, seed)
  if (subject === 'konstruktion') return konExamTask(task, seed)
  return null
}

// Name und „Warum ist das falsch?" eines typischen Fehlers, gleich aus welchem Fach
export function examErrorInfo(id: string): { name: string; why?: Explanation } | null {
  return chemErrorInfo(id) ?? mathErrorInfo(id) ?? wkErrorInfo(id) ?? konErrorInfo(id)
}

// Probeklausur mit diesem Schlüssel (#/probeklausur/<key>: „chemie“, „mathe-ganz“, „mathe-la“ oder „mathe-an“) und dieser Nummer
export function mockExamFor(key: string, id: number): MockExam | null {
  if (key === 'chemie') return chemMockExam(id)
  const math = MATH_MOCKS.find((m) => m.key === key)
  return math ? mathMockExam(math, id) : null
}

// Nummer einer neuen Probeklausur, die meidet, was in den letzten drei vorkam (recent: die neueste zuerst; known: in Mathe
// die im Verlauf gespeicherten groben Formen je Nummer)
export function pickMockIdFor(key: string, recent: readonly number[], known?: ReadonlyMap<number, readonly string[]>): number {
  const math = MATH_MOCKS.find((m) => m.key === key)
  return math ? pickMathMockId(math, recent, Math.random, math.candidates ?? 6, known) : pickMockId(recent)
}

// grobe Formen der Aufgaben einer Probeklausur für den Verlauf (nur Mathe; Chemie wählt über die Stoffe)
export function mockFormsFor(key: string, exam: MockExam): string[] | null {
  return MATH_MOCKS.some((m) => m.key === key) ? mathMockForms(exam) : null
}
