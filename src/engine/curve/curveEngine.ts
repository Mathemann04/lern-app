import type { FreeTask } from '../check/freeTask.ts'
import type { GuidedTaskBase } from '../guided/types.ts'
import { type Level, MAX_SEED, type TaskRef, blockSeed, randomSeed } from '../tasks/taskNumber.ts'
import { type CurveQuestion, CURVE_QUESTIONS, buildCurveTask, curvePlan } from './curveTasks.ts'

// Engine der Tätigkeit „Funktion untersuchen“ (M13 Schritt 6a-1) für die Oberfläche (ui/courseEngines.ts). Nummern tragen die
// Frage, mit der sie beginnen („luecken.3-4711“, „nullstellen.3-4711“, seit 6a-2 „vorzeichen.3-4711“, seit 6b-1
// „asymptoten.3-4711“); ab Stufe 3 fragt eine Nummer auch mehrere (curvePlan).
// Einen freien Modus gibt es noch nicht: Die Aufgaben gehen auch dort geführt (hasCurveFreeTask), wie bei Definitionsbereich und
// Wertemenge.

export const planCurveTask = (ref: TaskRef): GuidedTaskBase => buildCurveTask(ref)
export const curveForm = (ref: TaskRef): string => buildCurveTask(ref).form
export const curveExampleLatex = (ref: TaskRef): string => buildCurveTask(ref).functionLatex
export const hasCurveFreeTask = (): boolean => false

export function prepareCurveFree(): FreeTask {
  throw new Error('„Funktion untersuchen“ gibt es nur geführt')
}

// Ziehen: erst eine angekreuzte Frage (gleich oft), dann Nummern, bis die Fragen der Nummer alle angekreuzt sind. Ohne Auswahl
// zählen alle; „gebrochen“ (die einzige Funktion bisher) muss angekreuzt sein, sonst gibt es keine Aufgabe (die Oberfläche lässt
// dann gar nicht erst üben).
export function nextCurveSeed(level: Level, parts?: ReadonlySet<string>, random: () => number = Math.random): number {
  const chosen = CURVE_QUESTIONS.filter((q) => !parts || parts.has(q))
  const main: CurveQuestion = chosen.length > 0 ? chosen[Math.floor(random() * chosen.length)] : 'luecken'
  for (let i = 0; i < 200; i++) {
    const s = 1 + Math.floor(random() * MAX_SEED)
    if (curvePlan(main, level, s).every((q) => !parts || parts.has(q))) return blockSeed(main, s)
  }
  return blockSeed(main, randomSeed())
}
