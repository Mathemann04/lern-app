import { chemErrorInfo, chemExamTask } from '../chem/exam/index.ts'
import type { Explanation } from '../explain/texts.ts'
import { mathErrorInfo, mathExamTask } from '../mathExam/index.ts'
import type { ExamTask } from './types.ts'

// Klausuraufgaben aller Fächer (Seiten „Klausuraufgabe N üben" und Probeklausur)
export function examTaskFor(subject: string, task: number, seed: number): ExamTask | null {
  if (subject === 'chemie') return chemExamTask(task, seed)
  if (subject === 'mathe') return mathExamTask(task, seed)
  return null
}

// Name und „Warum ist das falsch?" eines typischen Fehlers, gleich aus welchem Fach
export function examErrorInfo(id: string): { name: string; why?: Explanation } | null {
  return chemErrorInfo(id) ?? mathErrorInfo(id)
}
