import type { Choice, MatchRow, OrderStepTrap } from '../../guided/types.ts'
import { type Calc, type CalcGenerator, MAX_WRONG } from '../../quiz/calc.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { konWhy } from '../misconceptions/index.ts'

// Gemeinsame Grundform der erzeugten Aufgaben in Konstruktion (M15): wie Werkstoffkunde (quiz/calc.ts); jede falsche Antwort trägt
// einen Denkfehler des Themas (misconceptions/), wenn nötig mit eigener Erklärung.

export type KonCalc = Calc
export type KonGenerator = CalcGenerator

// falsche Antwort: Inhalt (zugleich Schlüssel), Denkfehler, eigene Erklärung, Bild
export type KonWrong = { readonly content: string; readonly mis: string; readonly why?: Explanation; readonly figure?: string }

export const ex = (detailed: string, short: string): Explanation => ({ detailed, short })

// Antworten eines Schritts: die richtige und bis zu max falsche, je Inhalt nur einmal. wrong steht nach Wichtigkeit (die ersten
// gewinnen), gezeigt wird gemischt. focus: Dieser Denkfehler ist sicher dabei, wenn er hier vorkommt.
export function konChoices(rng: Rng, correct: { readonly content: string; readonly figure?: string }, wrong: readonly KonWrong[], focus?: string, max = MAX_WRONG): Choice[] {
  const seen = new Set([correct.content])
  const distinct = wrong.filter((w) => {
    if (seen.has(w.content)) return false
    seen.add(w.content)
    return true
  })
  const forced = distinct.filter((w) => w.mis === focus).slice(0, 1)
  const others = distinct.filter((w) => !forced.includes(w)).slice(0, max - forced.length)
  const wrongs: Choice[] = [...forced, ...others].map((w, i) => ({
    id: `falsch-${i + 1}`,
    content: w.content,
    correct: false,
    errorRuleId: w.mis,
    whyWrong: w.why ?? konWhy(w.mis),
    ...(w.figure ? { figure: w.figure } : {}),
  }))
  return rng.shuffle([{ id: 'richtig', content: correct.content, correct: true, ...(correct.figure ? { figure: correct.figure } : {}) }, ...wrongs])
}

export const rowTrap = (target: string, mis: string, why?: Explanation): MatchRow['traps'][number] => ({ target, errorRuleId: mis, whyWrong: why ?? konWhy(mis) })
export const swapTrap = (before: string, after: string, mis: string): OrderStepTrap => ({ kind: 'swap', before, after, errorRuleId: mis, whyWrong: konWhy(mis) })

export const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
// zwei verschiedene Elemente bzw. eine zufällige Teilmenge in der alten Reihenfolge
export const subset = <T>(rng: Rng, items: readonly T[], count: number): T[] => {
  const chosen = new Set(rng.shuffle(items).slice(0, count))
  return items.filter((x) => chosen.has(x))
}
