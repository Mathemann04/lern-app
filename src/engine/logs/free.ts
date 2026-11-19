import type { FreeVerdict } from '../check/freeTask.ts'
import { key } from '../expr/compare.ts'
import { evaluate } from '../expr/evaluate.ts'
import { normalize } from '../expr/normalize.ts'
import { type Expr, asRational } from '../expr/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { isInteger } from '../rational.ts'
import { logErrorRule } from './errorRules.ts'
import type { LogTask } from './tasks.ts'
import { type LogBase, logName, tExpr } from './term.ts'

// Freier Modus der Logarithmengesetze (M13 Schritt 5c-3a): das Ergebnis eintippen. Gleichwertig heißt: dieselben Werte an
// Stellen mit positiven Buchstaben. Fertig heißt je nach Auftrag: eine gekürzte Zahl; eine Summe von Logarithmen einzelner
// Buchstaben (zur Basis der Aufgabe, jeder nur einmal) und höchstens einer Zahl; ein einziger Logarithmus ohne Faktor davor;
// ein Term ohne Logarithmus und ohne negative Hochzahlen. Ein falsches Ergebnis, das zu einem typischen Fehler passt (die
// falschen Antworten des geführten Modus, richtig weitergerechnet), wird benannt.

const LETTER_VALUES = [1.37, 0.71, 1.93, 2.47, 0.53, 1.61, 0.87]

function envs(letters: readonly string[]): Record<string, number>[] {
  return [0, 1, 2].map((i) => {
    const env: Record<string, number> = {}
    letters.forEach((l, j) => (env[l] = LETTER_VALUES[(i * 2 + j) % LETTER_VALUES.length]))
    return env
  })
}

function sameValues(a: Expr, b: Expr, at: readonly Record<string, number>[]): boolean {
  let compared = 0
  for (const env of at) {
    const u = evaluate(a, env)
    const v = evaluate(b, env)
    if (!Number.isFinite(u) || !Number.isFinite(v)) {
      if (Number.isFinite(u) !== Number.isFinite(v)) return false
      continue
    }
    if (u === 0 || v === 0 ? Math.abs(u - v) > 1e-12 : Math.abs(u - v) > 1e-9 * Math.max(Math.abs(u), Math.abs(v))) return false
    compared++
  }
  return compared > 0
}

const definedAt = (e: Expr, at: readonly Record<string, number>[]): boolean => at.some((env) => Number.isFinite(evaluate(e, env)))

function variablesIn(e: Expr, into: Set<string> = new Set()): Set<string> {
  if (e.kind === 'var') into.add(e.name)
  else if (e.kind === 'add') e.terms.forEach((t) => variablesIn(t, into))
  else if (e.kind === 'mul') e.factors.forEach((f) => variablesIn(f, into))
  else if (e.kind === 'neg') variablesIn(e.arg, into)
  else if (e.kind === 'div') {
    variablesIn(e.num, into)
    variablesIn(e.den, into)
  } else if (e.kind === 'pow') {
    variablesIn(e.base, into)
    variablesIn(e.exp, into)
  } else if (e.kind === 'root' || e.kind === 'fn') variablesIn(e.arg, into)
  else if (e.kind === 'log') {
    variablesIn(e.base, into)
    variablesIn(e.arg, into)
  }
  return into
}

// --- fertig? ---

type Reason = 'rechnen' | 'kuerzen' | 'logzahl' | 'zerlegen' | 'vorziehen' | 'gleich' | 'zahlen' | 'klammer' | 'basis' | 'einlog' | 'faktor' | 'imlog' | 'auflösen' | 'negativ' | 'doppelt' | 'form'

const UNFINISHED: Readonly<Record<Reason, (base: string) => string>> = {
  rechnen: () => 'Rechne alles zu einer Zahl zusammen.',
  kuerzen: () => 'Kürze den Bruch noch.',
  logzahl: () => 'Rechne die Logarithmen der Zahlen noch aus, z. B. $\\lg 100 = 2$ oder $\\ln e = 1$.',
  zerlegen: () => 'Zerlege Produkte und Brüche im Logarithmus noch in Summen.',
  vorziehen: () => 'Ziehe Hochzahlen und Wurzeln noch als Faktor vor den Logarithmus.',
  gleich: () => 'Fasse gleiche Logarithmen noch zusammen.',
  zahlen: () => 'Fasse die Zahlen noch zu einer zusammen.',
  klammer: () => 'Löse die Klammer noch auf.',
  basis: (b) => `Schreibe nur Logarithmen zur Basis der Aufgabe ($${b}$).`,
  einlog: () => 'Fasse alles zu einem einzigen Logarithmus zusammen.',
  faktor: () => 'Schreibe den Faktor vor dem Logarithmus noch als Hochzahl in den Logarithmus.',
  imlog: () => 'Im Logarithmus darf kein weiterer Logarithmus stehen.',
  auflösen: () => 'Löse Potenz und Logarithmus noch auf: Im Ergebnis steht kein Logarithmus mehr.',
  negativ: () => 'Schreibe das Ergebnis ohne negative Hochzahlen.',
  doppelt: () => 'Fasse gleiche Buchstaben und die Zahlen noch zusammen.',
  form: () => 'Fasse noch weiter zusammen.',
}

const isLogExpr = (e: Expr): boolean => e.kind === 'log' || (e.kind === 'fn' && e.name === 'ln')

function baseOfLog(e: Expr): LogBase | null {
  if (e.kind === 'fn' && e.name === 'ln') return 'e'
  if (e.kind === 'log') {
    if (e.base.kind === 'const' && e.base.name === 'e') return 'e'
    const r = asRational(e.base)
    return r && isInteger(r) ? Number(r.n) : null
  }
  return null
}

const argOfLog = (e: Expr): Expr => (e.kind === 'fn' || e.kind === 'log' ? e.arg : e)

function containsLog(e: Expr): boolean {
  if (isLogExpr(e) || e.kind === 'fn') return true
  return Object.values(e).some((child) => (Array.isArray(child) ? child.some((c) => c && typeof c === 'object' && 'kind' in c && containsLog(c as Expr)) : child && typeof child === 'object' && 'kind' in child && containsLog(child as Expr)))
}

function containsVar(e: Expr): boolean {
  return variablesIn(e).size > 0 || containsE(e)
}

function containsE(e: Expr): boolean {
  if (e.kind === 'const') return e.name === 'e'
  return Object.values(e).some((child) => (Array.isArray(child) ? child.some((c) => c && typeof c === 'object' && 'kind' in c && containsE(c as Expr)) : child && typeof child === 'object' && 'kind' in child && containsE(child as Expr)))
}

// Summanden mit Vorzeichen
function summands(e: Expr): Expr[] {
  if (e.kind === 'add') return e.terms.flatMap(summands)
  if (e.kind === 'neg' && e.arg.kind === 'add') return e.arg.terms.flatMap(summands).map((t) => ({ kind: 'neg', arg: t }) as Expr)
  return [e]
}

// Zahl ohne Buchstaben und ohne Logarithmus? (auch Brüche, Minus)
const isNumberExpr = (e: Expr): boolean => !containsLog(e) && !containsVar(e)

// Logarithmus in einem Summanden: c · log u, log u / c, -log u
function logPart(e: Expr): Expr | null {
  if (isLogExpr(e)) return e
  if (e.kind === 'neg') return logPart(e.arg)
  if (e.kind === 'mul') {
    const logs = e.factors.filter((f) => !isNumberExpr(f))
    return logs.length === 1 ? logPart(logs[0]) : null
  }
  if (e.kind === 'div' && isNumberExpr(e.den)) return logPart(e.num)
  return null
}

function zahlProblem(e: Expr): Reason | null {
  if (containsLog(e) || containsE(e)) return 'logzahl'
  const plain = e.kind === 'neg' ? e.arg : e
  if (plain.kind === 'num') return null
  if (plain.kind === 'div' && plain.num.kind === 'num' && plain.den.kind === 'num') {
    const r = asRational(plain)
    return r && r.d === (asRational(plain.den)?.n ?? 0n) ? null : 'kuerzen'
  }
  return 'rechnen'
}

function summeProblem(e: Expr, base: LogBase): Reason | null {
  const seen = new Set<string>()
  let constants = 0
  for (const s of summands(e)) {
    if (isNumberExpr(s)) {
      constants++
      continue
    }
    const inner = s.kind === 'neg' ? s.arg : s
    if (inner.kind === 'mul' && inner.factors.some((f) => f.kind === 'add')) return 'klammer'
    const log = logPart(s)
    if (!log) return 'form'
    if (baseOfLog(log) !== base) return 'basis'
    const arg = argOfLog(log)
    if (isNumberExpr(arg)) return 'logzahl'
    if (arg.kind === 'mul' || arg.kind === 'div') return 'zerlegen'
    if (arg.kind === 'pow' || arg.kind === 'root') return 'vorziehen'
    if (arg.kind !== 'var') return 'form'
    if (seen.has(arg.name)) return 'gleich'
    seen.add(arg.name)
  }
  return constants > 1 ? 'zahlen' : null
}

function einlogProblem(e: Expr, base: LogBase): Reason | null {
  if (summands(e).length > 1) return 'einlog'
  const plain = e.kind === 'neg' ? e.arg : e
  if (!isLogExpr(plain)) return logPart(plain) ? 'faktor' : 'form'
  if (e.kind === 'neg') return 'faktor'
  if (baseOfLog(plain) !== base) return 'basis'
  if (containsLog(argOfLog(plain))) return 'imlog'
  return null
}

function potenzProblem(e: Expr): Reason | null {
  if (containsLog(e)) return 'auflösen'
  const letters = new Map<string, number>()
  let problem: Reason | null = null
  let numbers = 0
  const walk = (x: Expr) => {
    switch (x.kind) {
      case 'num':
        if (!(x.value.n === 1n && x.value.d === 1n)) numbers++
        return
      case 'const':
        letters.set('e', (letters.get('e') ?? 0) + 1)
        return
      case 'var':
        letters.set(x.name, (letters.get(x.name) ?? 0) + 1)
        return
      case 'mul':
        x.factors.forEach(walk)
        return
      case 'div':
        walk(x.num)
        walk(x.den)
        return
      case 'root':
        walk(x.arg)
        return
      case 'pow': {
        const r = asRational(x.exp)
        if (!r) problem ??= 'auflösen'
        else if (r.n < 0n) problem ??= 'negativ'
        walk(x.base)
        return
      }
      default:
        problem ??= 'form'
    }
  }
  walk(e)
  if (problem) return problem
  if ([...letters.values()].some((n) => n > 1) || numbers > 2) return 'doppelt'
  return null
}

function findProblem(e: Expr, task: LogTask): Reason | null {
  switch (task.target) {
    case 'zahl':
      return zahlProblem(e)
    case 'summe':
      return summeProblem(e, task.base ?? 'e')
    case 'einlog':
      return einlogProblem(e, task.base ?? 'e')
    case 'potenz':
      return potenzProblem(e)
  }
}

// --- Urteil ---

export function checkLogAnswer(task: LogTask, latex: string): FreeVerdict {
  const parsed = parseLatex(latex)
  if (!parsed.ok) return { kind: 'unreadable', title: 'Das kann ich noch nicht lesen.', message: parsed.message }
  const answer = parsed.expr
  const allowed = new Set(task.letters)
  const foreign = [...variablesIn(answer)].filter((v) => !allowed.has(v))
  if (foreign.length > 0) {
    return { kind: 'unreadable', title: 'Das kann ich noch nicht lesen.', message: `In der Aufgabe kommt $${foreign[0]}$ nicht vor. Verwende nur die Buchstaben der Aufgabe.` }
  }
  const at = envs(task.letters)
  const result = tExpr(task.solution.result)
  if (sameValues(answer, result, at)) {
    const problem = findProblem(answer, task)
    if (problem) return { kind: 'unfinished', title: 'Richtig gerechnet, aber noch nicht fertig.', message: UNFINISHED[problem](logName(task.base ?? 'e')) }
    return { kind: 'correct', title: 'Richtig!' }
  }
  const root = tExpr(task.root)
  if (key(answer) === key(root)) return { kind: 'wrong', title: 'Das ist die Aufgabe selbst.', message: 'Forme die Aufgabe mit den Logarithmengesetzen um.' }
  // falsche Antworten, die an den Prüfstellen nicht definiert sind (ln(x − y), √(ln u)), erkennt die Form
  const normal = key(normalize(answer))
  for (const step of task.solution.steps) {
    for (const w of step.wrongs) {
      const wrong = tExpr(w.whole)
      if (sameValues(answer, wrong, at) || (!definedAt(wrong, at) && key(normalize(wrong)) === normal)) {
        const rule = logErrorRule(w.rule)
        return { kind: 'wrong', title: 'Nicht ganz.', error: { id: rule.id, name: rule.name, why: rule.why } }
      }
    }
  }
  const minus: Expr = { kind: 'neg', arg: result }
  if (task.target !== 'potenz' && sameValues(answer, minus, at)) return { kind: 'wrong', title: 'Fast!', message: 'Bis auf das Vorzeichen stimmt es. Prüfe, wo ein Minus hingehört.' }
  return {
    kind: 'wrong',
    title: 'Das stimmt noch nicht.',
    message: 'Rechne noch einmal nach. Wenn du nicht weiterkommst, helfen dir der Tipp, der Lösungsweg oder der geführte Modus.',
  }
}
