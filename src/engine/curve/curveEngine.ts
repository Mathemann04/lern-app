import type { FreeTask } from '../check/freeTask.ts'
import type { GuidedTaskBase } from '../guided/types.ts'
import { type Level, MAX_SEED, type TaskRef, blockSeed, randomSeed, seedBlock } from '../tasks/taskNumber.ts'
import { type CurveQuestion, CURVE_QUESTIONS, buildCurveTask, curvePlan } from './curveTasks.ts'
import { DISC_FAMILIES } from './discFns.ts'
import { DISC_NUMBER, DISC_QUESTIONS, buildDiscTask, discPlan, discSetsAt } from './discTasks.ts'
import { TANGENT_FAMILIES } from './tangentFns.ts'
import { TANGENT_QUESTION, buildTangentTask, tangentFamilyOf } from './tangentTasks.ts'

// Engine der Tätigkeit „Funktion untersuchen“ (M13 Schritt 6a-1) für die Oberfläche (ui/courseEngines.ts). Nummern tragen die
// Frage, mit der sie beginnen („luecken.3-4711“, „nullstellen.3-4711“, seit 6a-2 „vorzeichen.3-4711“, seit 6b-1
// „asymptoten.3-4711“, seit 7a „tangenten.3-4711“); ab Stufe 3 fragt eine Nummer auch mehrere (curvePlan). Tangenten haben eigene
// Funktionen (tangentTasks.ts: Polynome, gebrochen-rational, mit e-Funktion) und stehen immer allein. Seit 8a-1 die Kurvendiskussion mit
// e und ln: Nummern „diskussion.3-4711“, Funktion und Fragen aus der Nummer (discTasks.ts, discPlan).
// Einen freien Modus gibt es noch nicht: Die Aufgaben gehen auch dort geführt (hasCurveFreeTask), wie bei Definitionsbereich und
// Wertemenge.

const blockOf = (ref: TaskRef) => seedBlock(ref.seed)?.block
export const buildUntersuchenTask = (ref: TaskRef) => {
  const block = blockOf(ref)
  return block === TANGENT_QUESTION ? buildTangentTask(ref) : block === DISC_NUMBER ? buildDiscTask(ref) : buildCurveTask(ref)
}

export const planCurveTask = (ref: TaskRef): GuidedTaskBase => buildUntersuchenTask(ref)
export const curveForm = (ref: TaskRef): string => buildUntersuchenTask(ref).form
export const curveExampleLatex = (ref: TaskRef): string => buildUntersuchenTask(ref).functionLatex
export const hasCurveFreeTask = (): boolean => false

export function prepareCurveFree(): FreeTask {
  throw new Error('„Funktion untersuchen“ gibt es nur geführt')
}

// Ziehen: erst eine angekreuzte Frage (gleich oft), dann Nummern, bis die Fragen der Nummer alle angekreuzt sind. Ohne Auswahl
// zählen alle. Die Fragen zu gebrochen-rationalen Funktionen brauchen „gebrochen“, die Tangenten eine angekreuzte Funktion, die
// die Nummer dann auch hat (sonst gibt es keine Aufgabe; die Oberfläche lässt dann gar nicht erst üben). Die Kurvendiskussion (8a-1) zählt
// je angekreuzter Frage einmal mit (Schlüssel „disk:<Frage>“), wenn es mit den angekreuzten Fragen und e bzw. ln eine Nummer gibt.
export function nextCurveSeed(level: Level, parts?: ReadonlySet<string>, random: () => number = Math.random): number {
  const has = (id: string) => !parts || parts.has(id)
  const families = TANGENT_FAMILIES.filter(has)
  const discFamilies = DISC_FAMILIES.filter(has)
  const discMains = discFamilies.length > 0 ? DISC_QUESTIONS.filter((q) => discSetsAt(level).some((set) => set.includes(q) && set.every(has))) : []
  const chosen: string[] = [...(has('gebrochen') ? CURVE_QUESTIONS.filter(has) : []), ...(has(TANGENT_QUESTION) && families.length > 0 ? [TANGENT_QUESTION] : []), ...discMains.map((q) => `disk:${q}`)]
  const main = chosen.length > 0 ? chosen[Math.floor(random() * chosen.length)] : 'luecken'
  if (main.startsWith('disk:')) {
    const q = main.slice(5)
    // seit 8b-2a bis 4000 Versuche: Mit Randverhalten, Krümmung und Wertemenge fragt in Stufe 5 nur etwa jede neunzigste Nummer allein
    // nach der Monotonie mit e (nach 400 Versuchen fand sich dann in etwa 1 % der Fälle keine; das Ziehen ohne Bauen ist schnell)
    for (let i = 0; i < 4000; i++) {
      const s = 1 + Math.floor(random() * MAX_SEED)
      const plan = discPlan(level, s)
      if (plan.questions.includes(q as never) && plan.questions.every(has) && discFamilies.includes(plan.family)) return blockSeed(DISC_NUMBER, s)
    }
    return blockSeed(DISC_NUMBER, randomSeed())
  }
  for (let i = 0; i < 200; i++) {
    const s = 1 + Math.floor(random() * MAX_SEED)
    if (main === TANGENT_QUESTION ? families.includes(tangentFamilyOf(level, s)) : curvePlan(main as CurveQuestion, level, s).every(has)) return blockSeed(main, s)
  }
  return blockSeed(main, randomSeed())
}
