import { variablesOf } from '../check/answer.ts'
import type { FreeVerdict, KeyboardSpec } from '../check/freeTask.ts'
import { curveErrorRule } from '../curve/curveErrorRules.ts'
import type { ExamEntries } from '../exam/types.ts'
import type { Explanation } from '../explain/texts.ts'
import { evaluate } from '../expr/evaluate.ts'
import type { Expr } from '../expr/types.ts'
import { isFinishedNumber, readEntry } from '../linalg/vectorFree.ts'
import { parseLatex } from '../parse/latex.ts'

// Eintippen in der Klausuraufgabe „Gebrochen-rationale Funktion untersuchen“ (M13 Schritt 6b-2): Listen von Stellen (die
// ausgeschlossenen Stellen von D_f, Nullstellen, senkrechte Asymptoten), eine Zahl (f(0), Wert an der hebbaren Lücke) und die
// Asymptote für x → ±∞ als Term in x. Erkannt werden die typischen Fehler, die auch als falsche Antworten der Frage dastehen
// (gleiche Werte wie die falsche Antwort). Alle Stellen sind ganze Zahlen; mehrere Zahlen trennt ein Semikolon (das Komma ist das
// Dezimalkomma, MathLive schreibt es als {,}, hier zählt es auch als Trenner).

const KEYBOARD = { kind: 'curve' } as const
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b))

export type ListWrong = { readonly values: readonly number[]; readonly rule: string; readonly why?: Explanation }
export type NumberWrong = { readonly value: number; readonly rule: string; readonly why?: Explanation }
export type TermWrong = { readonly at: (x: number) => number; readonly rule: string; readonly why?: Explanation }

const wrongVerdict = (rule: string, why?: Explanation): FreeVerdict => {
  const r = curveErrorRule(rule)
  return { kind: 'wrong', title: 'Nicht ganz.', error: { id: r.id, name: r.name, why: why ?? r.why }, marks: [[true]] }
}
const OTHER: FreeVerdict = { kind: 'wrong', title: 'Das stimmt noch nicht.', message: 'Rechne noch einmal nach.', marks: [[true]] }
const EMPTY: FreeVerdict = { kind: 'unreadable', title: 'Noch nichts eingetragen.', message: 'Tippe deine Antwort in das Kästchen.', marks: [[true]] }

// „x = “, „u = “ oder „a = “ vor einer Zahl darf stehen (M13 Schritt 7c, Tangenten)
const withoutName = (latex: string) => latex.replace(/^[a-z]\s*=/, '').trim()

// --- Listen von Stellen

// „1; -2“, „\{1, -2\}“ → Zahlen; null: leer; string: nicht lesbar (Grund)
export function readList(raw: string): number[] | string | null {
  const text = raw
    .replace(/\\left|\\right/g, '')
    .replace(/\\[{}]/g, '')
    .replace(/\{,\}/g, ',')
    .replace(/\\[,;:! ]/g, ' ')
    .trim()
  const parts = text
    .split(/[;,]/)
    .map((p) => withoutName(p.trim()))
    .filter((p) => p !== '')
  if (parts.length === 0) return null
  const out: number[] = []
  for (const p of parts) {
    const read = readEntry(p)
    if (read.problem !== null) return read.problem === 'empty' ? 'Trenne mehrere Zahlen mit einem Semikolon, z. B. $1; -2$.' : read.problem
    out.push(read.value!)
  }
  return out
}

// Schlüssel einer Liste: als Menge (D_f, Pole) oder mit Vielfachheit (Nullstellen mit Ordnung)
const keyOf = (xs: readonly number[], multi: boolean) =>
  (multi ? [...xs] : [...new Set(xs.map((x) => Math.round(x * 1e9) / 1e9))])
    .map((x) => Math.round(x * 1e9) / 1e9)
    .sort((a, b) => a - b)
    .join(';')

export type ListEntryOptions = {
  readonly label: string
  readonly suffix?: string
  readonly name: string
  readonly hint: string
  readonly target: readonly number[]
  // Nullstellen: jede so oft, wie ihre Ordnung ist
  readonly multi: boolean
  readonly wrongs: readonly ListWrong[]
  // Wert der Eingabe für spätere Fragen (Folgefehler)
  readonly value?: (xs: readonly number[]) => unknown
}

export function listEntries(o: ListEntryOptions): ExamEntries {
  const read = (input: readonly (readonly string[])[]) => readList(input[0]?.[0] ?? '')
  return {
    groups: [{ shape: 'number', label: o.label, count: 1, name: o.name, ...(o.suffix ? { suffix: o.suffix } : {}) }],
    keyboard: KEYBOARD,
    hint: o.hint,
    check: (input) => {
      const xs = read(input)
      if (xs === null) return EMPTY
      if (typeof xs === 'string') return { kind: 'unreadable', title: 'Das kann ich noch nicht lesen.', message: xs, marks: [[true]] }
      const key = keyOf(xs, o.multi)
      if (key === keyOf(o.target, o.multi)) return { kind: 'correct', title: 'Richtig!' }
      const hit = o.wrongs.find((w) => keyOf(w.values, o.multi) === key)
      return hit ? wrongVerdict(hit.rule, hit.why) : OTHER
    },
    ...(o.value
      ? {
          valueOf: (input) => {
            const xs = read(input)
            return Array.isArray(xs) ? o.value!(xs) : null
          },
        }
      : {}),
  }
}

// --- eine Zahl

export function numberEntries(label: string, target: number, wrongs: readonly NumberWrong[], name?: string): ExamEntries {
  const read = (input: readonly (readonly string[])[]) => readEntry(withoutName(input[0]?.[0] ?? ''))
  return {
    groups: [{ shape: 'number', label, count: 1, ...(name ? { name } : {}) }],
    keyboard: KEYBOARD,
    check: (input) => {
      const r = read(input)
      if (r.problem === 'empty') return EMPTY
      if (r.problem !== null) return { kind: 'unreadable', title: 'Das kann ich noch nicht lesen.', message: r.problem, marks: [[true]] }
      if (close(r.value!, target))
        return isFinishedNumber(r.expr!)
          ? { kind: 'correct', title: 'Richtig!' }
          : { kind: 'unfinished', title: 'Richtig gerechnet, aber noch nicht fertig.', message: 'Kürze den Bruch ganz.', marks: [[true]] }
      const hit = wrongs.find((w) => close(r.value!, w.value))
      return hit ? wrongVerdict(hit.rule, hit.why) : OTHER
    },
    exact: (input) => {
      const r = read(input)
      return r.problem === null && close(r.value!, target)
    },
  }
}

// --- ein Term in x (Asymptote)

// Stellen ohne Pole (die Pole sind ganze Zahlen) und ohne Rundungsprobleme
const SAMPLES = [-3.7, -1.3, 0.6, 2.9, 5.3]

// Tastatur und Stellen für den Vergleich; seit M13 Schritt 7c (Tangenten) auch Ableitungen und Tangenten mit e und Winkelfunktionen
export type TermEntryOptions = { readonly keyboard?: KeyboardSpec; readonly samples?: readonly number[] }

function readTerm(raw: string): Expr | string | null {
  // „y =“, „t(x) =“ oder „f'(x) =“ davor darf stehen
  const latex = raw
    .trim()
    .replace(/^(y|[a-z](_\{?a\}?)?('|\^\{?\\prime\}?)?(\\left)?\(x(\\right)?\))\s*=/, '')
    .trim()
  if (latex === '') return null
  const parsed = parseLatex(latex)
  if (!parsed.ok) return parsed.message
  const other = [...variablesOf(parsed.expr)].find((v) => v !== 'x')
  if (other) return `Erlaubt ist nur $x$. Was soll $${other}$ bedeuten?`
  return parsed.expr
}

export function termEntries(label: string, name: string, target: (x: number) => number, wrongs: readonly TermWrong[], o: TermEntryOptions = {}): ExamEntries {
  const samples = o.samples ?? SAMPLES
  return {
    groups: [{ shape: 'term', label, count: 1, name }],
    keyboard: o.keyboard ?? KEYBOARD,
    check: (input) => {
      const e = readTerm(input[0]?.[0] ?? '')
      if (e === null) return EMPTY
      if (typeof e === 'string') return { kind: 'unreadable', title: 'Das kann ich noch nicht lesen.', message: e, marks: [[true]] }
      const values = samples.map((x) => evaluate(e, { x }))
      if (values.some((v) => !Number.isFinite(v))) return OTHER
      const same = (at: (x: number) => number) => samples.every((x, i) => close(values[i], at(x)))
      if (same(target)) return { kind: 'correct', title: 'Richtig!' }
      const hit = wrongs.find((w) => same(w.at))
      return hit ? wrongVerdict(hit.rule, hit.why) : OTHER
    },
  }
}
