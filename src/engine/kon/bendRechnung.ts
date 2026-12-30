import { expect } from 'vitest'
import type { GuidedStep } from '../guided/types.ts'
import { ratToNumber } from '../rational.ts'
import { checkEquations, formulasIn, num, valueOf } from './texCheck.ts'
import { type LEVELS, byKind } from './topicSuite.ts'

// Gemeinsames für biegenRechnung.test.ts und umformteileRechnung.test.ts (M15 Schritt 5), nur für Tests: Aufgaben sammeln, Zahlen aus dem
// Text lesen, jede Antwort mit Rechenweg nachrechnen.

type Level = (typeof LEVELS)[number]
export const near = (a: number, b: number, tolerance: number, context: string) => expect(Math.abs(a - b), `${context}: ${a} statt ${b}`).toBeLessThanOrEqual(tolerance)
export const value = (s: GuidedStep) => ratToNumber(s.numeric!.value)
export const stepIn = (steps: readonly GuidedStep[], id: string) => steps.find((s) => s.id === id)
// Zahl hinter einem Stichwort
export function after(text: string, before: RegExp): number {
  const m = new RegExp(`${before.source}\\$?(-?[\\d{},]*\\d\\}?)`).exec(text)
  expect(m, `${before} fehlt in „${text}“`).not.toBeNull()
  return num(m!.at(-1)!)
}
export function tasksOf(course: string, kinds: readonly string[], count: number) {
  const tasks = kinds.flatMap((kind) => byKind(course, kind, [1, 2, 3], count).map(({ calc, level }) => ({ kind, level, task: calc.task, form: calc.form })))
  return (kind: string, level?: Level) => tasks.filter((t) => t.kind === kind && (level === undefined || t.level === level))
}

// Rechenschritt: Jede Antwort „Ansatz = Ergebnis“ stimmt in sich, die richtige trägt den Wert des Schritts, die falschen einen anderen.
// Rückgabe: Zahl der nachgerechneten Antworten
export function checkStep(s: GuidedStep, own: number, tolerance: number, context: string): number {
  const at = `${context} ${s.id}`
  near(value(s), own, tolerance, at)
  let checked = 0
  for (const c of s.choices) {
    const tex = formulasIn(c.content)[0]
    checked += checkEquations([tex], `${at} „${c.content}“`)
    const shown = valueOf(tex.split(/=|\\approx/).at(-1)!)
    expect(shown, `${at}: ${c.content}`).not.toBeNull()
    const slack = 0.5 * 10 ** -(/\{,\}(\d+)/.exec(tex.split(/=|\\approx/).at(-1)!)?.[1].length ?? 0) + 1e-9
    if (c.correct) near(shown!, own, slack, `${at} richtig`)
    // weiter weg, als die freie Eingabe gelten lässt
    else expect(Math.abs(shown! - own), `${at}: ${c.content} ist auch richtig`).toBeGreaterThan(1.5 * s.numeric!.tolerance!.absolute!)
  }
  return checked
}
