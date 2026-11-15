import { equationToLatex, toLatex } from '../expr/print.ts'
import { taskLatex as fractionLatex } from '../fraction/task.ts'
import { taskFormLatex as rearrangeLatex } from '../rearrange/task.ts'
import { generateDerivativeTask } from './derivativeTerms.ts'
import { generateFractionTask } from './fractionTerms.ts'
import { generateRearrangeTask } from './rearrangeTerms.ts'
import type { TaskRef } from './taskNumber.ts'
import { formOfLatex } from './variety.ts'

// Form einer Aufgabe je Thema (Abwechslung beim Ziehen, tasks/variety.ts)

// zweite Ableitung mit eigenem Vorsatz: f(x) = x³ zweimal ableiten ist eine andere Form als einmal
export function derivativeForm(ref: TaskRef): string {
  const { task } = generateDerivativeTask(ref)
  if (task.kind === 'implicit') return formOfLatex(equationToLatex(task.equation))
  return `${task.kind === 'second' ? "f'': " : ''}${formOfLatex(toLatex(task.expr))}`
}

// Partialbrüche sehen aus wie ein Bruch zum Kürzen, sind aber eine eigene Form
export function fractionForm(ref: TaskRef): string {
  const { task } = generateFractionTask(ref)
  return `${task.kind === 'partial' ? 'zerlegen: ' : ''}${formOfLatex(fractionLatex(task))}`
}

// mit der gesuchten Variable, benannt wie die übrigen Buchstaben; mit Differentialgleichung samt dieser
export function rearrangeForm(ref: TaskRef): string {
  const { task } = generateRearrangeTask(ref)
  return formOfLatex(`${rearrangeLatex(task)} \\to ${task.target}`)
}
