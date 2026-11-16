import { MAX_WRONG, type ChemCalc, type ChemGenerator, type WrongValue } from '../../chem/generators/shared.ts'
import type { Choice } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level } from '../../tasks/taskNumber.ts'
import { wkErrorRule } from '../errorRules.ts'

// Gemeinsame Grundform der Rechnungen in Werkstoffkunde (M5): wie Chemie und Physik (Rechenart, Unterthema part, Anteil je
// Stufe, mögliche Fehler); die falschen Antworten tragen die Erklärungen der Rechenfehler aus errorRules.ts.

export type WkCalc = ChemCalc
export type WkGenerator = ChemGenerator & {
  // Beispiel für eine Lernkarte: Aufgabe dieser Rechenart mit festem Zufall (Untertyp sub, wenn angegeben)
  example?(level: Level, rng: Rng, sub?: string): WkCalc | null
}

export type { WrongValue }

// Antworten eines Schritts: die richtige und bis zu drei falsche, je Inhalt nur einmal und nie gleich der richtigen (die
// erste Regel mit diesem Inhalt gewinnt). focus: Diese Regel ist sicher dabei, wenn sie hier vorkommt. Leer, wenn kein
// Fehler eine andere Antwort ergibt.
export function wkChoices(rng: Rng, correct: { key: string; content: string }, wrong: readonly WrongValue[], focus?: string): Choice[] {
  const seen = new Set([correct.key])
  const distinct = wrong.filter((w) => {
    if (seen.has(w.key)) return false
    seen.add(w.key)
    return true
  })
  if (distinct.length === 0) return []
  const forced = distinct.filter((w) => w.rule === focus).slice(0, 1)
  const others = rng.shuffle(distinct.filter((w) => !forced.includes(w))).slice(0, MAX_WRONG - forced.length)
  const wrongChoices: Choice[] = [...forced, ...others].map((w, i) => ({
    id: `falsch-${i + 1}`,
    content: w.content,
    correct: false,
    errorRuleId: w.rule,
    whyWrong: wkErrorRule(w.rule).why,
  }))
  return rng.shuffle([{ id: 'richtig', content: correct.content, correct: true }, ...wrongChoices])
}
