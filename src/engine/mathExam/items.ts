import type { Explanation } from '../explain/texts.ts'
import { evaluate } from '../expr/evaluate.ts'
import { fromStep } from '../exam/fromStep.ts'
import { truthOf } from '../exam/grade.ts'
import type { ExamEntries, ExamItem, ExamOption, ExamTask } from '../exam/types.ts'
import type { GuidedStep } from '../guided/types.ts'
import { type PartWrong, type VectorCheck, checkVectorEntries, entryGroupsOf, readResult, stepCheck } from '../linalg/vectorFree.ts'
import { ratLatex } from '../linalg/vec.ts'
import { parseLatex } from '../parse/latex.ts'
import { type Rational, rat, ratEq } from '../rational.ts'

// Bausteine der Mathe-Klausuraufgaben (M13): Fragen aus den Schritten der geführten Aufgaben, mit Kästchen zum Eintippen,
// wo die richtige Antwort eine Zahl, ein Vektor, eine Matrix oder Lösungen sind (wie im freien Modus der Vektoren).
// Werte einer Antwort für spätere Fragen (Folgefehler) sind Listen exakter Brüche, eine Matrix Zeile für Zeile.

const KEYBOARD = { kind: 'vector' } as const

const num = (x: Rational) => Number(x.n) / Number(x.d)

// Kommazahl → Bruch mit kleinem Nenner (die Klausur rechnet ohne Taschenrechner, also mit kleinen Brüchen); null sonst
export function rationalOf(x: number, maxDen = 1000): Rational | null {
  if (!Number.isFinite(x)) return null
  for (let d = 1; d <= maxDen; d++) {
    const n = Math.round(x * d)
    if (Math.abs(n / d - x) <= 1e-9 * Math.max(1, Math.abs(x))) return rat(n, d)
  }
  return null
}

// Werte einer Antwort (Text mit Formel) als Brüche, z. B. die Einträge einer Matrix; null: nicht lesbar
export function valuesOfContent(content: string): Rational[] | null {
  const parts = readResult(content)
  if (!parts) return null
  const values = parts.flatMap((p) => p.values.map((v) => rationalOf(v)))
  return values.every((v) => v !== null) ? (values as Rational[]) : null
}

// Werte einer Eingabe in Kästchen als Brüche; null: ein Kästchen ist keine Zahl
export function valuesOfInput(input: readonly (readonly string[])[]): Rational[] | null {
  const out: Rational[] = []
  for (const x of input.flat()) {
    const parsed = parseLatex(x.trim())
    if (!parsed.ok) return null
    const v = rationalOf(evaluate(parsed.expr, {}))
    if (!v) return null
    out.push(v)
  }
  return out
}

// Stimmen die eingetippten Werte genau (als Brüche, Reihenfolge egal) mit denen des Ergebnisses überein?
function exactly(check: VectorCheck, input: readonly (readonly string[])[]): boolean {
  const typed = valuesOfInput(input)
  const target = check.parts.flatMap((p) => p.values.map((v) => rationalOf(v)))
  if (!typed || target.some((t) => t === null) || typed.length !== target.length) return false
  const key = (xs: readonly Rational[]) => xs.map((x) => `${x.n}/${x.d}`).sort().join(',')
  return key(typed) === key(target as Rational[])
}

export const entriesOf = (check: VectorCheck, withValues: boolean): ExamEntries => ({
  groups: entryGroupsOf(check),
  keyboard: KEYBOARD,
  check: (input) => checkVectorEntries(check, input),
  exact: (input) => exactly(check, input),
  ...(withValues ? { valueOf: valuesOfInput } : {}),
})

export type StepItemOptions = {
  readonly id: string
  readonly title: string
  readonly points: number
  readonly final?: boolean
  // in der Klausur selbst hingeschrieben: Antworten erst nach „Auf Papier gelöst"
  readonly paperFirst?: boolean
  readonly question?: string
  // Antworten tragen ihre Werte (für spätere Fragen mit Folgefehlern)
  readonly values?: boolean
  // false: nur zum Auswählen, auch wenn die Antwort in Kästchen passte (z. B. die Bedingung „det A = 0")
  readonly typed?: boolean
  // Name vor den Kästchen statt des Namens aus der Antwort (LaTeX, z. B. „X =“), wenn dieser eine frühere Antwort verriete
  readonly label?: string
}

// Schritt einer geführten Aufgabe → Frage einer Klausuraufgabe; Eintippen, wenn die richtige Antwort in Kästchen passt
export function stepItem(step: GuidedStep, o: StepItemOptions): ExamItem {
  const base = fromStep(step, o.id, o.title, o.points, o.final ?? false, o.question ?? step.question)
  const found = stepCheck(step)
  const check = found && o.label ? { ...found, parts: found.parts.map((p) => ({ ...p, label: o.label! })) } : found
  const entries = check && o.typed !== false ? entriesOf(check, o.values ?? false) : null
  return {
    ...base,
    ...(o.paperFirst ? { paperFirst: true } : {}),
    build: (chosen, truth) => {
      const built = base.build(chosen, truth)
      const options = o.values ? built.options.map((opt) => ({ ...opt, value: valuesOfContent(opt.content) })) : built.options
      return { ...built, options, ...(entries ? { entries } : {}) }
    },
  }
}

// --- Fragen nach einer Zahl, deren Antworten aus früheren Antworten folgen ---

export type NumberWrong = { readonly value: Rational; readonly rule?: string; readonly why?: Explanation }

// Antworten zu einer Zahl: richtig und typische Fehler (ohne doppelte Werte); label ist LaTeX vor dem Wert, z. B. „\det(2A) ="
export function numberOptions(label: string, right: Rational, wrongs: readonly NumberWrong[], extra: Rational | null = null): ExamOption[] {
  const show = (v: Rational) => `$${label} ${ratLatex(v)}$`
  const out: ExamOption[] = [{ id: show(right), content: show(right), value: [right] }]
  const seen: Rational[] = [right]
  // die ganz richtige Zahl, wenn sie wegen eines Folgefehlers nicht die erwartete ist
  if (extra && !ratEq(extra, right)) {
    out.push({ id: show(extra), content: show(extra), value: [extra] })
    seen.push(extra)
  }
  for (const w of wrongs) {
    if (seen.some((s) => ratEq(s, w.value))) continue
    seen.push(w.value)
    out.push({ id: show(w.value), content: show(w.value), value: [w.value], ...(w.rule ? { errorRuleId: w.rule } : {}), ...(w.why ? { why: w.why } : {}) })
  }
  return out
}

// Kästchen für eine Zahl: richtig ist right, erkannt werden die Fehler mit Regel
export function numberEntries(label: string, right: Rational, wrongs: readonly NumberWrong[]): ExamEntries {
  const known: PartWrong[] = wrongs.flatMap((w) => (w.rule && w.why ? [{ values: [num(w.value)], rule: w.rule, why: w.why }] : []))
  return entriesOf({ parts: [{ shape: 'number', label, values: [num(right)] }], wrongs: [known] }, true)
}

// Wert einer früheren Antwort (erste Zahl); fehlt er, die Zahl fallback
export function firstValue(option: ExamOption, fallback: Rational): Rational {
  const v = option.value
  return Array.isArray(v) && v.length > 0 ? (v[0] as Rational) : fallback
}

// Jede Frage hat mit lauter richtigen Antworten mindestens drei Antworten zur Auswahl (sonst fallen bei besonderen Zahlen,
// z. B. det A = 1 oder einer symmetrischen Inversen, typische Fehler mit der richtigen Antwort zusammen)
export const hasChoices = (task: ExamTask, min = 3) => [...truthOf(task).values()].every((t) => t.build.options.length >= min)
