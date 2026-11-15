import type { Explanation } from '../explain/texts.ts'
import type { ExamTask } from '../exam/types.ts'
import { vectorErrorRule } from '../linalg/errorRules.ts'
import { DET_EXAM_TASK, buildDetExam } from './determinant.ts'
import { INV_EXAM_TASK, buildInverseExam } from './inverse.ts'
import { LGS_EXAM_TASK, buildLgsExam } from './lgsParam.ts'
import { MATRIX_EXAM_TASK, buildMatrixExam } from './matrices.ts'
import { VEC_EXAM_TASK, buildVectorExam } from './vectors.ts'
import { GEO_EXAM_TASK, buildGeometryExam } from './geometry.ts'

// Klausuraufgaben Mathematik MB1 zum Üben (M13, #/klausur/mathe/aufgabe/<N>); die Nummern sind die der Bausteine im
// Klausur-Überblick (ui/catalog.ts, exam am Fach), ein Test vergleicht beides
export const MATH_EXAM_TASKS: Readonly<Record<number, (seed: number) => ExamTask>> = {
  [INV_EXAM_TASK]: buildInverseExam,
  [VEC_EXAM_TASK]: buildVectorExam,
  [LGS_EXAM_TASK]: buildLgsExam,
  [GEO_EXAM_TASK]: buildGeometryExam,
  [MATRIX_EXAM_TASK]: buildMatrixExam,
  [DET_EXAM_TASK]: buildDetExam,
}

export const mathExamTask = (task: number, seed: number): ExamTask | null => MATH_EXAM_TASKS[task]?.(seed) ?? null

// Name und „Warum ist das falsch?" eines typischen Fehlers für die Auswertung
export function mathErrorInfo(id: string): { name: string; why?: Explanation } | null {
  try {
    const rule = vectorErrorRule(id)
    return { name: rule.name, why: rule.why }
  } catch {
    return null
  }
}
