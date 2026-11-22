import { stepShowsError } from '../guided/match.ts'
import { GENERATED_MAX, GENERATED_MIN, VARIANTS, questionSeed } from '../quiz/numbers.ts'
import { misconceptionsIn } from '../quiz/types.ts'
import type { Rng } from '../random/rng.ts'
import type { Level, TaskRef } from '../tasks/taskNumber.ts'
import { WK_CALCS, wkTopic } from './engine.ts'

// Gezielt üben in Werkstoffkunde (erst beim gezielten Üben geladen, ui/practice.ts), wie in Chemie (chem/focus.ts): eine
// Aufgabe, in der der Fehler passieren kann. Denkfehler: eine Frage, unter deren falschen Antworten er steht. Rechenfehler:
// eine erzeugte Rechnung, in der er als Antwort vorkommt. levels: zuerst die gewählte Stufe, dann die nächstgelegenen.

const ATTEMPTS = 80

export function findWkTaskWithError(course: string, errorId: string, levels: readonly Level[], rng: Rng): TaskRef | null {
  const topic = wkTopic(course)
  for (const level of levels) {
    const questions = (topic?.bank.questions ?? []).filter((q) => q.level === level && misconceptionsIn(q).includes(errorId))
    if (questions.length > 0) return { level, seed: questionSeed(rng.pick(questions).no, rng.int(0, VARIANTS - 1)) }
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const ref = { level, seed: rng.int(GENERATED_MIN, GENERATED_MAX) }
      if (!WK_CALCS.generatorOf(course, ref)?.errors.includes(errorId)) continue
      const calc = WK_CALCS.generatedCalc(course, ref, errorId)
      if (calc?.task.steps.some((s) => stepShowsError(s, errorId))) return ref
    }
  }
  return null
}
