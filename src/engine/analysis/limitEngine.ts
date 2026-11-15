import { type FreeTask, type FreeVerdict, NO_SOLUTION_INPUT } from '../check/freeTask.ts'
import { key } from '../expr/compare.ts'
import { evaluate } from '../expr/evaluate.ts'
import type { Expr } from '../expr/types.ts'
import type { GuidedTaskBase } from '../guided/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { ONE, type Rational } from '../rational.ts'
import { type Level, type TaskRef, blockSeed, randomSeed } from '../tasks/taskNumber.ts'
import { limitErrorRule } from './limitErrorRules.ts'
import { LIMIT_BLOCK_IDS, type LimitTask, answerLatex, buildLimitTask } from './limitTasks.ts'
import { cNumber } from './series.ts'

// Engine der Tätigkeit „Grenzwerte“ (M13 Schritt 3a) für die Oberfläche (ui/courseEngines.ts): Aufgaben aus
// limitTasks.ts, Nummern mit Baustein („kuerzen.1-4711“, „hospital.1-4711“, „umformen.1-4711“, „einseitig.1-4711“),
// freier Modus: den Grenzwert eintippen (Zahl, Bruch, π, e hoch …, ±∞) oder „Existiert nicht“.

export const planLimitTask = (ref: TaskRef): GuidedTaskBase => buildLimitTask(ref)
export const limitForm = (ref: TaskRef): string => buildLimitTask(ref).form
export const limitExampleLatex = (ref: TaskRef): string => buildLimitTask(ref).functionLatex

export function nextLimitSeed(_level: Level, parts?: ReadonlySet<string>): number {
  const chosen = LIMIT_BLOCK_IDS.filter((id) => !parts || parts.has(id))
  const block = chosen.length > 0 ? chosen[Math.floor(Math.random() * chosen.length)] : LIMIT_BLOCK_IDS[0]
  return blockSeed(block, randomSeed())
}

// ---------------------------------------------------------------- freier Modus

const INFINITY = /^([+-]?)\\infty$/
const clean = (latex: string) => latex.replace(/\\left|\\right|\\,|\\;|\s/g, '').replace(/^\{(.*)\}$/, '$1')

const numberOf = (e: Expr) => evaluate(e, {})
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))

export function expectedNumber(task: LimitTask): number | null {
  const a = task.answer
  if (a.kind === 'value') return cNumber(a.value)
  if (a.kind === 'exp') return Math.exp(cNumber(a.value))
  return null
}

// Ist die Eingabe fertig ausgerechnet? Zahlen, gekürzte Brüche, π, e hoch Zahl, Wurzeln aus Zahlen, ln einer Zahl,
// mit Vorzeichen und Malpunkt; keine Summe, kein sin 0, kein ungekürzter Bruch
export function isFinishedValue(e: Expr): boolean {
  switch (e.kind) {
    case 'num':
      return true
    case 'const':
      return e.name !== 'i'
    case 'neg':
      return isFinishedValue(e.arg) && e.arg.kind !== 'neg'
    case 'mul': {
      // höchstens eine Zahl (nicht 0 oder 1, selbst fertig), sonst nur fertige Zeichen wie π, e hoch …, Wurzel, ln: 2\\pi und
      // \\frac{1}{6}\\pi, aber nicht 2 \\cdot \\frac{8}{3} oder \\frac{16}{3} \\cdot 1 (M13 Schritt 3c)
      const numbers = e.factors.filter(isPlainNumber)
      if (numbers.length > 1 || e.factors.some((f) => f.kind === 'neg' || f.kind === 'mul')) return false
      if (numbers.length === 1 && numbers[0].kind === 'num' && (numbers[0].value.n === 0n || (numbers[0].value.n === 1n && numbers[0].value.d === 1n))) return false
      return e.factors.every(isFinishedValue)
    }
    case 'div': {
      // Minus im Nenner gehört vor den Bruch; ein Minus im Zähler zählt wie davor (\\frac{-4}{6} ist so wenig gekürzt wie
      // -\\frac{4}{6}, M13 Schritt 3c)
      if (e.den.kind === 'neg') return false
      if (e.num.kind === 'neg') return e.num.arg.kind !== 'neg' && isFinishedValue({ ...e, num: e.num.arg })
      // Zahlen oben und unten ganz und gekürzt, auch neben π (\\frac{4\\pi}{2}, \\frac{8}{2\\pi} sind nicht fertig), Nenner
      // nicht 1, kein Faktor oben und unten zugleich (\\frac{\\pi}{2\\pi}), sonst nur fertige Zeichen
      const top = coefSplit(e.num)
      const bottom = coefSplit(e.den)
      if (!top || !bottom) return false
      const [n, d] = [top.coef, bottom.coef]
      if (n.d !== 1n || d.d !== 1n || n.n <= 0n || d.n <= 0n) return false
      if (bottom.rest.length === 0 && d.n === 1n) return false
      if (gcd(n.n, d.n) !== 1n) return false
      if (top.rest.some((f) => bottom.rest.some((g) => key(f) === key(g)))) return false
      return [...top.rest, ...bottom.rest].every((f) => !isPlainNumber(f) && f.kind !== 'neg' && f.kind !== 'mul' && f.kind !== 'div' && isFinishedValue(f))
    }
    case 'pow':
      return e.base.kind === 'const' && isFinishedValue(e.exp) && e.exp.kind !== 'num' ? true : e.base.kind === 'const' && e.exp.kind === 'num' ? e.exp.value.n !== 0n && !(e.exp.value.n === 1n && e.exp.value.d === 1n) : false
    case 'root':
      return e.arg.kind === 'num' || (e.arg.kind === 'const' && e.arg.name === 'e')
    case 'fn':
      return e.name === 'ln' && e.arg.kind === 'num' && e.arg.value.n > 1n
    default:
      return false
  }
}
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b))
// Zahl (auch mit Minus oder als Bruch aus Zahlen) als Faktor
const isPlainNumber = (e: Expr): boolean => e.kind === 'num' || (e.kind === 'neg' && isPlainNumber(e.arg)) || (e.kind === 'div' && isPlainNumber(e.num) && isPlainNumber(e.den))
// Zahl vorn und die übrigen Faktoren: 4\\pi → 4 und [π], \\pi → 1 und [π], 8 → 8 und []; null bei einer Zahl weiter hinten
function coefSplit(e: Expr): { readonly coef: Rational; readonly rest: readonly Expr[] } | null {
  if (e.kind === 'num') return { coef: e.value, rest: [] }
  if (e.kind !== 'mul') return { coef: ONE, rest: [e] }
  const [first, ...others] = e.factors
  if (others.some((f) => f.kind === 'num')) return null
  return first.kind === 'num' ? { coef: first.value, rest: others } : { coef: ONE, rest: e.factors }
}

// typische Fehler: die falschen Werte der Auswahl im letzten Schritt mit einem einzelnen Wert
function wrongValues(task: LimitTask): { value: number; rule: string; why: { detailed: string; short: string } }[] {
  const out: { value: number; rule: string; why: { detailed: string; short: string } }[] = []
  const last = task.steps[task.steps.length - 1]
  for (const c of last.choices) {
    if (c.correct || !c.errorRuleId || !c.whyWrong) continue
    const m = /^\$([^$]*)\$$/.exec(c.content)
    if (!m) continue
    const parsed = parseLatex(m[1])
    if (!parsed.ok) continue
    const v = numberOf(parsed.expr)
    if (Number.isFinite(v)) out.push({ value: v, rule: c.errorRuleId, why: c.whyWrong })
  }
  return out
}

function errorVerdict(rule: string, why?: { detailed: string; short: string }): FreeVerdict {
  const r = limitErrorRule(rule)
  return { kind: 'wrong', title: 'Noch nicht richtig.', error: { id: rule, name: r.name, why: why ?? r.why } }
}

export function checkLimitAnswer(task: LimitTask, latex: string): FreeVerdict {
  const answer = task.answer
  const input = clean(latex)
  if (input === '') return { kind: 'unreadable', title: 'Gib zuerst einen Wert ein.' }
  if (latex === NO_SOLUTION_INPUT) {
    if (answer.kind === 'none') return { kind: 'correct', title: 'Richtig!', message: 'Linker und rechter Grenzwert sind verschieden, also existiert der Grenzwert nicht.' }
    if (answer.kind === 'inf') return errorVerdict('lim-c-over-zero', { detailed: 'Der Bruch wächst auf **beiden** Seiten in dieselbe Richtung über alle Grenzen. Dann schreibt man den Grenzwert als $+\\infty$ bzw. $-\\infty$ (uneigentlicher Grenzwert). Prüfe das Vorzeichen auf beiden Seiten.', short: 'Beide Seiten gleich: uneigentlicher Grenzwert.' })
    return { kind: 'wrong', title: 'Noch nicht richtig.', message: 'Der Grenzwert existiert hier. Forme um, bis keine unbestimmte Form mehr dasteht.' }
  }
  const inf = INFINITY.exec(input)
  if (inf) {
    const sign = inf[1] === '-' ? -1 : 1
    if (answer.kind === 'inf' && answer.sign === sign) return { kind: 'correct', title: 'Richtig!' }
    if (answer.kind === 'none') return errorVerdict('lim-sides-differ')
    if (answer.kind === 'inf') return errorVerdict('lim-side-sign')
    return { kind: 'wrong', title: 'Noch nicht richtig.', message: 'Der Grenzwert ist eine Zahl. Prüfe, ob wirklich $\\frac{c}{0}$ dasteht, oder forme weiter um.' }
  }
  const parsed = parseLatex(latex)
  if (!parsed.ok) return { kind: 'unreadable', title: 'Das kann ich nicht lesen.', message: parsed.message }
  if (/x/.test(latex.replace(/\\[a-z]+/g, ''))) return { kind: 'unfinished', title: 'Da steht noch $x$.', message: 'Der Grenzwert ist eine Zahl: Lass $x$ gegen die Stelle gehen.' }
  const want = expectedNumber(task)
  const got = numberOf(parsed.expr)
  if (!Number.isFinite(got)) return { kind: 'unreadable', title: 'Das ist keine Zahl.' }
  if (want === null) {
    if (answer.kind === 'none') return { kind: 'wrong', title: 'Noch nicht richtig.', message: 'Prüfe beide Seiten getrennt: Stimmen sie überein?' }
    return errorVerdict('lim-c-over-zero')
  }
  if (close(got, want)) {
    if (!isFinishedValue(parsed.expr)) return { kind: 'unfinished', title: 'Richtig gerechnet, aber noch nicht fertig.', message: 'Fasse zusammen und kürze, bis eine einzelne Zahl dasteht.' }
    return { kind: 'correct', title: 'Richtig!' }
  }
  const known = wrongValues(task).find((w) => close(w.value, got))
  if (known) return errorVerdict(known.rule, known.why)
  return { kind: 'wrong', title: 'Noch nicht richtig.', message: 'Geh die Schritte noch einmal durch: Welche Form steht da, und was folgt daraus?' }
}

export function prepareLimitFree(ref: TaskRef): FreeTask {
  const task = buildLimitTask(ref)
  return {
    answerLabel: `${task.lim} \\ldots =`,
    inputLabel: 'Dein Grenzwert',
    keyboard: { kind: 'limit' },
    noSolution: true,
    noSolutionLabel: 'Existiert nicht',
    check: (latex) => checkLimitAnswer(task, latex),
  }
}

export const limitAnswerLatex = (ref: TaskRef) => answerLatex(buildLimitTask(ref).answer)
