import type { Choice } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { NumericAnswer } from '../../quantity/judge.ts'
import { type Calc, type CalcGenerator, MAX_WRONG, type WrongValue, tolerantWrongs } from '../../quiz/calc.ts'
import { type Rational, parseDecimal, rat, ratEq } from '../../rational.ts'
import { chemErrorRule } from '../errorRules.ts'

// Gemeinsame Grundform der Chemie-Rechnungen (Plan M4, Teil B „Chemie-Engine", generators/*): Jeder
// Erzeuger baut aus Stufe und Zufall eine geführte Aufgabe, dazu ihre Form (Abwechslung) und den Stoff
// (derselbe Stoff kommt nie zweimal hintereinander, tasks/variety.ts).

// Grundform seit M10 allgemein in quiz/calc.ts (auch für Physik); hier unter den alten Namen
export type ChemCalc = Calc
export type ChemGenerator = CalcGenerator

// Falsche Antwort aus einem Rechenfehler (quiz/calc.ts)
export type { WrongValue }

// Zahlen der Altklausuren, die nicht vorkommen dürfen (docs/CHEMIE.md §9): gegebene Masse eines Stoffs,
// so geschrieben, wie sie in der Aufgabe stünde
// (dazu die Angaben des Übungsblatts und der Rechenbeispiele des Skripts Stöchiometrie: Masse oder Stoffmenge
// desselben Stoffs bzw. dieselbe Probe)
export const EXAM_GIVEN_MASSES: readonly string[] = [
  String.raw`m(\ce{C2H6}) = 6\,\mathrm{g}`,
  String.raw`m(\ce{C3H8}) = 4{,}4\,\mathrm{g}`,
  String.raw`m(\ce{H2O}) = 18\,\mathrm{g}`,
  String.raw`m(\ce{CO2}) = 88\,\mathrm{g}`,
  String.raw`m(\ce{NaCl}) = 5{,}85\,\mathrm{g}`,
  String.raw`n(\ce{O2}) = 0{,}25\,\mathrm{mol}`,
  String.raw`n(\ce{C6H12O6}) = 0{,}1\,\mathrm{mol}`,
  String.raw`m = 9{,}2\,\mathrm{g} \qquad n = 0{,}2\,\mathrm{mol}`,
  String.raw`m(\ce{C6H12O6}) = 10\,\mathrm{g}`,
  String.raw`m(\ce{H2O}) = 1\,\mathrm{g}`,
]
export const usesExamNumbers = (latex: string) => EXAM_GIVEN_MASSES.some((x) => latex.includes(x))
// Lösungen aus den Altklausuren (Stoff, Konzentration in mol/L, Volumen in mL): so nie erzeugen
export const EXAM_SOLUTIONS: readonly (readonly [string, string, number])[] = [
  ['KOH', '0.5', 250],
  ['NaOH', '1', 500],
]
export const usesExamSolution = (id: string, c: Rational, vMl: number) =>
  EXAM_SOLUTIONS.some(([s, cc, v]) => s === id && v === vMl && ratEq(c, parseDecimal(cc)!))

export { MAX_WRONG }

// Antworten eines Schritts: die richtige und bis zu drei falsche, je Wert nur einmal und nie gleich der
// Lösung (die erste Regel mit diesem Wert gewinnt). focus: Diese Regel ist sicher dabei, wenn sie hier
// vorkommt. Leer, wenn kein Rechenfehler eine andere Antwort ergibt.
export function stepChoices(rng: Rng, correct: { key: string; content: string }, wrong: readonly WrongValue[], focus?: string): Choice[] {
  const seen = new Set([correct.key])
  const distinct = wrong.filter((w) => {
    if (seen.has(w.key)) return false
    seen.add(w.key)
    return true
  })
  if (distinct.length === 0) return []
  const forced = distinct.filter((w) => w.rule === focus)
  const others = rng.shuffle(distinct.filter((w) => !forced.includes(w))).slice(0, MAX_WRONG - forced.length)
  const wrongChoices: Choice[] = [...forced, ...others].map((w, i) => ({
    id: `falsch-${i + 1}`,
    content: w.content,
    correct: false,
    errorRuleId: w.rule,
    whyWrong: chemErrorRule(w.rule).why,
  }))
  return rng.shuffle([{ id: 'richtig', content: correct.content, correct: true }, ...wrongChoices])
}

// Falsche Werte bei Ergebnissen mit Toleranz (quiz/calc.ts)
export { tolerantWrongs }

// --- Freier Modus (S8b): Zahl selbst eingeben statt auswählen ---

// Einheit für das Eingabefeld aus der Einheit hinter einer Zahl (ohne den kleinen Abstand davor)
export const unitOf = (latex: string) => latex.replace(/^\s*\\,\s*/, '').trim()

// Antwort mit Toleranz (docs/CHEMIE.md §7) aus der Lösung und den falschen Werten von tolerantWrongs (alle,
// nicht nur die drei gezeigten). unit: Einheit als LaTeX ohne Abstand davor, z. B. „\mathrm{g/mol}"
export function tolerantNumeric(correct: Rational, wrong: readonly WrongValue[], unit: string, note?: string): NumericAnswer {
  const wrongs = wrong.flatMap((w) => (w.value ? [numericWrong(w.rule, w.value)] : []))
  return { value: correct, unit, wrongs, ...(note ? { note } : {}) }
}

// Fehlerwert für den freien Modus mit „Warum ist das falsch?" des Rechenfehlers
export const numericWrong = (rule: string, value: Rational) => ({ rule, value, why: chemErrorRule(rule).why })

// Antwort, die genau stimmen muss (ganze Zahlen wie Protonen, Ladung, Anzahl), aus den Schlüsseln der Antworten
// (ganze Zahlen als Text); falsche Werte gleich der Lösung oder doppelt fallen weg
export function exactNumeric(correctKey: string, wrong: readonly WrongValue[], unit = '', note?: string): NumericAnswer {
  const seen = new Set([correctKey])
  const wrongs = wrong.flatMap((w) => {
    if (seen.has(w.key) || !/^-?\d+$/.test(w.key)) return []
    seen.add(w.key)
    return [numericWrong(w.rule, rat(BigInt(w.key)))]
  })
  return { value: rat(BigInt(correctKey)), unit, exact: true, wrongs, ...(note ? { note } : {}) }
}
