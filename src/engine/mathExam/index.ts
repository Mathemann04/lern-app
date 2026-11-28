import { FUNCTION_ERROR_RULES } from '../analysis/functionErrorRules.ts'
import { LIMIT_ERROR_RULES } from '../analysis/limitErrorRules.ts'
import { ERROR_RULES as DERIVE_ERROR_RULES } from '../derive/errorRules.ts'
import type { Explanation } from '../explain/texts.ts'
import type { ExamTask } from '../exam/types.ts'
import { vectorErrorRule } from '../linalg/errorRules.ts'
import { DET_EXAM_TASK, buildDetExam } from './determinant.ts'
import { INV_EXAM_TASK, buildInverseExam } from './inverse.ts'
import { LGS_EXAM_TASK, buildLgsExam } from './lgsParam.ts'
import { MATRIX_EXAM_TASK, buildMatrixExam } from './matrices.ts'
import { VEC_EXAM_TASK, buildVectorExam } from './vectors.ts'
import { GEO_EXAM_TASK, buildGeometryExam } from './geometry.ts'
import { LIMIT_EXAM_TASK, buildLimitExam } from './limit.ts'
import { DERIV_EXAM_TASK, buildDerivativeExam } from './derivatives.ts'
import { INVERSE_FN_EXAM_TASK, buildInverseFunctionExam } from './inverseFunction.ts'
import { GRAPH_EXAM_TASK, buildGraphExam } from './graphReading.ts'
import { RATIONAL_EXAM_TASK, buildRationalExam } from './rationalFunction.ts'
import { TANGENT_EXAM_TASK, buildTangentExam } from './tangents.ts'
import { DISC_EXAM_TASK, buildDiscExam } from './curveDiscussion.ts'
import { CURVE_ERROR_RULES } from '../curve/curveErrorRules.ts'

// Klausuraufgaben Mathematik MB1 zum Üben (M13, #/klausur/mathe/aufgabe/<N>); die Nummern sind die der Bausteine im
// Klausur-Überblick (ui/catalog.ts, exam am Fach), ein Test vergleicht beides
export const MATH_EXAM_TASKS: Readonly<Record<number, (seed: number) => ExamTask>> = {
  [RATIONAL_EXAM_TASK]: buildRationalExam,
  [GRAPH_EXAM_TASK]: buildGraphExam,
  [TANGENT_EXAM_TASK]: buildTangentExam,
  [DISC_EXAM_TASK]: buildDiscExam,
  [INVERSE_FN_EXAM_TASK]: buildInverseFunctionExam,
  [DERIV_EXAM_TASK]: buildDerivativeExam,
  [LIMIT_EXAM_TASK]: buildLimitExam,
  [INV_EXAM_TASK]: buildInverseExam,
  [VEC_EXAM_TASK]: buildVectorExam,
  [LGS_EXAM_TASK]: buildLgsExam,
  [GEO_EXAM_TASK]: buildGeometryExam,
  [MATRIX_EXAM_TASK]: buildMatrixExam,
  [DET_EXAM_TASK]: buildDetExam,
}

export const mathExamTask = (task: number, seed: number): ExamTask | null => MATH_EXAM_TASKS[task]?.(seed) ?? null

// Name und „Warum ist das falsch?" eines typischen Fehlers für die Auswertung: Vektoren, Geraden und Matrizen, Grenzwerte,
// Funktionen (Umkehrfunktion, Bereiche, Ränder, Graph ablesen), gebrochen-rationale Funktionen (Funktion untersuchen) und (beim Ableiten von Zähler und Nenner) Fehler aus „Ableiten“. Deren Text
// hängt an der Stelle; die Antwort trägt ihn selbst (why), hier steht nur der Fehler allgemein.
export function mathErrorInfo(id: string): { name: string; why?: Explanation } | null {
  const limit = LIMIT_ERROR_RULES.find((r) => r.id === id)
  if (limit) return { name: limit.name, why: limit.why }
  const fkt = FUNCTION_ERROR_RULES.find((r) => r.id === id)
  if (fkt) return { name: fkt.name, why: fkt.why }
  const curve = CURVE_ERROR_RULES.find((r) => r.id === id)
  if (curve) return { name: curve.name, why: curve.why }
  const derive = DERIVE_ERROR_RULES.find((r) => r.id === id)
  if (derive) return { name: derive.name, why: { detailed: `${derive.name}. So sieht der Fehler allgemein aus: $${derive.wrongFormula}$.`, short: derive.name } }
  try {
    const rule = vectorErrorRule(id)
    return { name: rule.name, why: rule.why }
  } catch {
    return null
  }
}
