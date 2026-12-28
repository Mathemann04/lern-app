import { stepShowsError } from '../guided/match.ts'
import { GENERATED_MAX, GENERATED_MIN, VARIANTS, questionSeed } from '../quiz/numbers.ts'
import { misconceptionsIn } from '../quiz/types.ts'
import type { Rng } from '../random/rng.ts'
import type { Level, TaskRef } from '../tasks/taskNumber.ts'
import { KON_CALCS, konTopic } from './engine.ts'

// Gezielt üben in Konstruktion (erst beim gezielten Üben geladen, ui/practice.ts), wie in Werkstoffkunde (wk/focus.ts): eine
// Aufgabe, in der der Denkfehler passieren kann, als Wissensfrage oder als erzeugte Aufgabe.

const ATTEMPTS = 80

export function findKonTaskWithError(course: string, errorId: string, levels: readonly Level[], rng: Rng): TaskRef | null {
  const topic = konTopic(course)
  for (const level of levels) {
    const questions = (topic?.bank.questions ?? []).filter((q) => q.level === level && misconceptionsIn(q).includes(errorId))
    if (questions.length > 0) return { level, seed: questionSeed(rng.pick(questions).no, rng.int(0, VARIANTS - 1)) }
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const ref = { level, seed: rng.int(GENERATED_MIN, GENERATED_MAX) }
      if (!KON_CALCS.generatorOf(course, ref)?.errors.includes(errorId)) continue
      const calc = KON_CALCS.generatedCalc(course, ref, errorId)
      if (calc?.task.steps.some((s) => stepShowsError(s, errorId))) return ref
    }
  }
  return null
}
