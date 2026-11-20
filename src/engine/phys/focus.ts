import { GENERATED_MAX, GENERATED_MIN, VARIANTS, questionSeed } from '../quiz/numbers.ts'
import { misconceptionsIn } from '../quiz/types.ts'
import type { Rng } from '../random/rng.ts'
import type { Level, TaskRef } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, physTopic } from './engine.ts'

// Gezielt üben in Physik (M10 Schritt 1a-3; erst beim gezielten Üben geladen, ui/practice.ts), wie in Chemie
// (chem/focus.ts): eine Aufgabe, in der der Fehler passieren kann. Denkfehler: eine Frage, unter deren falschen Antworten er
// steht (der Plan zeigt ihn dann sicher). Rechenfehler: eine erzeugte Rechnung, in der er als Antwort vorkommt (mit dem
// Fehler im Fokus steht er dort sicher unter den Antworten). levels: zuerst die gewählte Stufe, dann die nächstgelegenen.

// je Stufe so viele Nummern (billig: gebaut wird nur, wo die Rechenart den Fehler kennt); seit 1b-2a mehr, weil sich die
// Nummern auf mehr Rechenarten verteilen
const ATTEMPTS = 300

export function findPhysTaskWithError(course: string, errorId: string, levels: readonly Level[], rng: Rng): TaskRef | null {
  const topic = physTopic(course)
  for (const level of levels) {
    const questions = (topic?.bank.questions ?? []).filter((q) => q.level === level && !topic!.bank.retired.includes(q.no) && misconceptionsIn(q).includes(errorId))
    if (questions.length > 0) return { level, seed: questionSeed(rng.pick(questions).no, rng.int(0, VARIANTS - 1)) }
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const ref = { level, seed: rng.int(GENERATED_MIN, GENERATED_MAX) }
      if (!PHYS_CALCS.generatorOf(course, ref)?.errors.includes(errorId)) continue
      const calc = PHYS_CALCS.generatedCalc(course, ref, errorId)
      // seit Schritt 3a-1 auch vergessene Kräfte im Freikörperbild (missedRuleId: die Kraft steht immer da)
      if (calc?.task.steps.some((s) => s.choices.some((c) => c.errorRuleId === errorId || c.missedRuleId === errorId))) return ref
    }
  }
  return null
}
