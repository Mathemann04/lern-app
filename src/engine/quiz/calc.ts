import type { GuidedTaskBase } from '../guided/types.ts'
import { roundSignificant } from '../quantity/numberDe.ts'
import { createRng, type Rng } from '../random/rng.ts'
import { type Rational, ratToNumber } from '../rational.ts'
import type { Level, TaskRef } from '../tasks/taskNumber.ts'

// Erzeugte Rechnungen der Fächer mit Wissensfragen (Chemie seit S2, Physik seit M10), allgemein: Grundform einer
// Rechenart, falsche Werte mit Toleranz und die Rechnungen hinter den Aufgabennummern (10000 bis 499999, numbers.ts).
// Fachliche Teile (Fehlertexte, Stoffe, Einheiten) stehen in den Fächern (chem/generators/, phys/generators/).

export type Calc = {
  readonly task: GuidedTaskBase
  // Form ohne Zahlen, z. B. „pne:2:symbol:ion"
  readonly form: string
  // Stoff bzw. Zusammenhang, z. B. „Cl" oder „licht-natrium"; kommt nie zweimal hintereinander (tasks/variety.ts)
  readonly substance: string
}

export type CalcGenerator = {
  // fest, nie umbenennen (steckt in den Formen der letzten Aufgaben)
  readonly kind: string
  // Unterthema bzw. Baustein (Id aus parts des Themas in ui/catalog.ts)
  readonly part: string
  // Anteil je Stufe; Stufen ohne Angabe haben diese Rechnung nicht
  readonly weights: Partial<Readonly<Record<Level, number>>>
  // Rechenfehler, die in dieser Rechnung vorkommen können (für gezieltes Üben)
  readonly errors: readonly string[]
  // Rechnung mit Zahlen zum Eintippen (Schritte mit numeric): kommt im freien Modus dran (S8b)
  readonly free?: boolean
  // null: Diese Zufallszahlen ergeben keine brauchbare Aufgabe (der Aufrufer zieht neu)
  generate(level: Level, rng: Rng, ref: TaskRef, focus?: string): Calc | null
}

// Falsche Antwort aus einem Rechenfehler: Wert zum Vergleichen (gleiche Werte zählen einmal) und Inhalt;
// value: bei Zahlen der Wert (für den freien Modus)
export type WrongValue = { readonly rule: string; readonly key: string; readonly content: string; readonly value?: Rational }

// so viele falsche Antworten stehen höchstens neben der richtigen
export const MAX_WRONG = 3

// Liegen zwei Werte mindestens so weit auseinander (relativ)?
const apart = (a: Rational, b: Rational, share: number) => Math.abs(ratToNumber(a) / ratToNumber(b) - 1) >= share

// Falsche Werte bei Ergebnissen mit Toleranz (docs/CHEMIE.md §7): mindestens 6 % neben der Lösung und 3 % auseinander,
// sonst fällt der Fehler für diese Aufgabe weg. latex: Wert mit Einheit (ohne $), auch der Schlüssel zum Vergleichen
export function tolerantWrongs(correct: Rational, wrong: readonly { rule: string; value: Rational }[], latex: (r: Rational) => string): WrongValue[] {
  // verglichen werden die angezeigten Werte (drei gültige Ziffern), nicht die genauen
  const shown = (r: Rational) => roundSignificant(r).value
  const kept: { rule: string; value: Rational }[] = []
  for (const w of wrong) if (apart(shown(w.value), shown(correct), 0.06) && kept.every((k) => apart(shown(w.value), shown(k.value), 0.03))) kept.push(w)
  return kept.map((w) => ({ rule: w.rule, key: latex(w.value), content: `$${latex(w.value)}$`, value: w.value }))
}

// Rechnungen eines Fachs hinter den Nummern: Rechenarten je Thema, Zufall je Nummer mit eigener Vorsilbe (Chemie „chem“,
// Physik „phys“), damit Nummern verschiedener Fächer nie dieselbe Folge ergeben. Gleiche Nummer, gleiche Aufgabe; kommt
// in einer Stufe eine Rechenart dazu, können Nummern dieser Stufe eine andere Aufgabe ergeben.
export type CalcRegistry = {
  // Rechenarten eines Themas in einer Stufe
  generatorsOf(course: string, level: Level): readonly CalcGenerator[]
  // Rechenart hinter einer Nummer (ohne die Aufgabe zu bauen); null, wenn die Stufe keine hat
  generatorOf(course: string, ref: TaskRef): CalcGenerator | null
  // Aufgabe hinter einer Nummer; null, wenn die Stufe keine Rechnung hat. focus: Dieser Rechenfehler steht sicher unter
  // den Antworten, wo er vorkommt.
  generatedCalc(course: string, ref: TaskRef, focus?: string): Calc | null
}

export function calcRegistry(prefix: string, table: Readonly<Record<string, readonly CalcGenerator[]>>): CalcRegistry {
  const generatorsOf = (course: string, level: Level) => (table[course] ?? []).filter((g) => (g.weights[level] ?? 0) > 0)
  const rngOf = (course: string, ref: TaskRef) => createRng(`${prefix}:${course}:${ref.level}:${ref.seed}`)
  function generatorOf(course: string, ref: TaskRef): CalcGenerator | null {
    const list = generatorsOf(course, ref.level)
    if (list.length === 0) return null
    const total = list.reduce((sum, g) => sum + g.weights[ref.level]!, 0)
    let roll = rngOf(course, ref).next() * total
    for (const g of list) {
      roll -= g.weights[ref.level]!
      if (roll < 0) return g
    }
    return list[list.length - 1]
  }
  function generatedCalc(course: string, ref: TaskRef, focus?: string): Calc | null {
    const generator = generatorOf(course, ref)
    if (!generator) return null
    const rng = rngOf(course, ref)
    rng.next()
    // Kommt der gesuchte Fehler in dieser Aufgabe gar nicht vor (z. B. eine Adresse mit fremdem fokus), entsteht sie ohne ihn
    for (const wanted of focus ? [focus, undefined] : [undefined]) {
      for (let attempt = 0; attempt < 100; attempt++) {
        const calc = generator.generate(ref.level, rng, ref, wanted)
        if (calc) return calc
      }
    }
    throw new Error(`Keine Aufgabe zu ${ref.level}-${ref.seed} im Thema ${course}`)
  }
  return { generatorsOf, generatorOf, generatedCalc }
}

// Form für die Abwechslung (tasks/variety.ts): Rechenart, Untertyp und Stoff, nicht die Zahlen; hinter „@" der Stoff,
// der nicht zweimal hintereinander kommt
export const calcForm = (calc: Calc) => `c:${calc.form}:${calc.substance}@${calc.substance}`
