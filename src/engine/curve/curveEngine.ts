import type { FreeTask } from '../check/freeTask.ts'
import type { GuidedTaskBase } from '../guided/types.ts'
import { type Level, MAX_SEED, type TaskRef, blockSeed, randomSeed, seedBlock } from '../tasks/taskNumber.ts'
import { type CurveQuestion, CURVE_QUESTIONS, buildCurveTask, curvePlan } from './curveTasks.ts'
import { TANGENT_FAMILIES } from './tangentFns.ts'
import { TANGENT_QUESTION, buildTangentTask, tangentFamilyOf } from './tangentTasks.ts'

// Engine der Tätigkeit „Funktion untersuchen“ (M13 Schritt 6a-1) für die Oberfläche (ui/courseEngines.ts). Nummern tragen die
// Frage, mit der sie beginnen („luecken.3-4711“, „nullstellen.3-4711“, seit 6a-2 „vorzeichen.3-4711“, seit 6b-1
// „asymptoten.3-4711“, seit 7a „tangenten.3-4711“); ab Stufe 3 fragt eine Nummer auch mehrere (curvePlan). Tangenten haben eigene
// Funktionen (tangentTasks.ts: Polynome, gebrochen-rational, mit e-Funktion) und stehen immer allein.
// Einen freien Modus gibt es noch nicht: Die Aufgaben gehen auch dort geführt (hasCurveFreeTask), wie bei Definitionsbereich und
// Wertemenge.

const isTangent = (ref: TaskRef) => seedBlock(ref.seed)?.block === TANGENT_QUESTION
export const buildUntersuchenTask = (ref: TaskRef) => (isTangent(ref) ? buildTangentTask(ref) : buildCurveTask(ref))

export const planCurveTask = (ref: TaskRef): GuidedTaskBase => buildUntersuchenTask(ref)
export const curveForm = (ref: TaskRef): string => buildUntersuchenTask(ref).form
export const curveExampleLatex = (ref: TaskRef): string => buildUntersuchenTask(ref).functionLatex
export const hasCurveFreeTask = (): boolean => false

export function prepareCurveFree(): FreeTask {
  throw new Error('„Funktion untersuchen“ gibt es nur geführt')
}

// Ziehen: erst eine angekreuzte Frage (gleich oft), dann Nummern, bis die Fragen der Nummer alle angekreuzt sind. Ohne Auswahl
// zählen alle. Die Fragen zu gebrochen-rationalen Funktionen brauchen „gebrochen“, die Tangenten eine angekreuzte Funktion, die
// die Nummer dann auch hat (sonst gibt es keine Aufgabe; die Oberfläche lässt dann gar nicht erst üben).
export function nextCurveSeed(level: Level, parts?: ReadonlySet<string>, random: () => number = Math.random): number {
  const has = (id: string) => !parts || parts.has(id)
  const families = TANGENT_FAMILIES.filter(has)
  const chosen: string[] = [...(has('gebrochen') ? CURVE_QUESTIONS.filter(has) : []), ...(has(TANGENT_QUESTION) && families.length > 0 ? [TANGENT_QUESTION] : [])]
  const main = chosen.length > 0 ? chosen[Math.floor(random() * chosen.length)] : 'luecken'
  for (let i = 0; i < 200; i++) {
    const s = 1 + Math.floor(random() * MAX_SEED)
    if (main === TANGENT_QUESTION ? families.includes(tangentFamilyOf(level, s)) : curvePlan(main as CurveQuestion, level, s).every(has)) return blockSeed(main, s)
  }
  return blockSeed(main, randomSeed())
}
