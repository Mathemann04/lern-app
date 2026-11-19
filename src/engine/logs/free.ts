import type { FreeVerdict } from '../check/freeTask.ts'
import { key } from '../expr/compare.ts'
import { evaluate } from '../expr/evaluate.ts'
import { normalize } from '../expr/normalize.ts'
import { type Expr, asRational } from '../expr/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { isInteger, ratRoot } from '../rational.ts'
import { logErrorRule } from './errorRules.ts'
import { approxOf } from './solve.ts'
import { type LogTask, isSwapFamily } from './tasks.ts'
import { type LogBase, logName, tExpr } from './term.ts'

// Freier Modus der Logarithmengesetze (M13 Schritt 5c-3a): das Ergebnis eintippen. Gleichwertig heißt: dieselben Werte an
// Stellen mit positiven Buchstaben. Fertig heißt je nach Auftrag: eine gekürzte Zahl; eine Summe von Logarithmen einzelner
// Buchstaben (zur Basis der Aufgabe, jeder nur einmal) und höchstens einer Zahl; ein einziger Logarithmus ohne Faktor davor;
// ein Term ohne Logarithmus und ohne negative Hochzahlen; beim Abschätzen (5c-3b) eine Kommazahl, die bis auf ±0,0015 zum
// Ergebnis mit den gegebenen Werten passt. Ein falsches Ergebnis, das zu einem typischen Fehler passt (die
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

type Reason = 'einsetzen' | 'loggleich' | 'rechnen' | 'kuerzen' | 'logzahl' | 'zerlegen' | 'vorziehen' | 'gleich' | 'zahlen' | 'zahlform' | 'klammer' | 'basis' | 'einlog' | 'faktor' | 'imlog' | 'auflösen' | 'negativ' | 'doppelt' | 'form'

const UNFINISHED: Readonly<Record<Reason, (base: string) => string>> = {
  einsetzen: () => 'Setze die gegebenen Werte ein und rechne zu einer Kommazahl aus.',
  loggleich: () => 'Schreibe alle Logarithmen mit derselben Basis, die Zahlen als Potenzen, und kürze.',
  rechnen: () => 'Rechne alles zu einer Zahl zusammen.',
  kuerzen: () => 'Kürze den Bruch noch.',
  logzahl: () => 'Rechne die Logarithmen der Zahlen noch aus, z. B. $\\lg 100 = 2$ oder $\\ln e = 1$.',
  zerlegen: () => 'Zerlege Produkte und Brüche im Logarithmus noch in Summen.',
  vorziehen: () => 'Ziehe Hochzahlen und Wurzeln noch als Faktor vor den Logarithmus.',
  gleich: () => 'Fasse gleiche Logarithmen noch zusammen.',
  zahlen: () => 'Fasse die Zahlen noch zu einer zusammen.',
  zahlform: () => 'Rechne die Zahlen ganz aus und kürze die Brüche.',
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

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b))
const absInt = (v: bigint): bigint => (v < 0n ? -v : v)

// ganze Zahl (auch mit Minus) oder null
function intOf(e: Expr): bigint | null {
  if (e.kind === 'num' && isInteger(e.value) && !e.decimal) return e.value.n
  if (e.kind === 'neg' && e.arg.kind === 'num' && isInteger(e.arg.value) && !e.arg.decimal) return -e.arg.value.n
  return null
}

// fertig geschriebene Zahl: ganze Zahl, Kommazahl oder gekürzter Bruch (das Minus vorn, oben oder unten)
function isPlainNumber(e: Expr): boolean {
  if (e.kind === 'num') return true
  if (e.kind === 'neg') return e.arg.kind !== 'neg' && isPlainNumber(e.arg)
  if (e.kind === 'div') {
    const n = intOf(e.num)
    const d = intOf(e.den)
    return n !== null && d !== null && absInt(d) > 1n && gcd(absInt(n), absInt(d)) === 1n
  }
  return false
}

function zahlProblem(e: Expr): Reason | null {
  if (containsLog(e) || containsE(e)) return 'logzahl'
  if (isPlainNumber(e)) return null
  const plain = e.kind === 'neg' ? e.arg : e
  if (plain.kind === 'div' && intOf(plain.num) !== null && intOf(plain.den) !== null) return 'kuerzen'
  return 'rechnen'
}

// Logarithmus in einem Summanden (c · log u, log u / c, -log u) und ob die Zahl davor fertig geschrieben ist
function logPart(e: Expr): { readonly log: Expr; readonly coefOk: boolean } | null {
  if (isLogExpr(e)) return { log: e, coefOk: true }
  if (e.kind === 'neg') return logPart(e.arg)
  if (e.kind === 'mul') {
    const logs = e.factors.filter((f) => !isNumberExpr(f))
    const numbers = e.factors.filter(isNumberExpr)
    const inner = logs.length === 1 ? logPart(logs[0]) : null
    return inner && { log: inner.log, coefOk: inner.coefOk && numbers.length <= 1 && numbers.every(isPlainNumber) }
  }
  if (e.kind === 'div' && isNumberExpr(e.den)) {
    const inner = logPart(e.num)
    const d = intOf(e.den)
    if (!inner) return null
    // \frac{3 \ln x}{2}: Zahl oben und unten gekürzt
    const top = e.num.kind === 'mul' ? e.num.factors.filter(isNumberExpr) : []
    const c = top.length === 1 ? intOf(top[0]) : top.length === 0 ? 1n : null
    return { log: inner.log, coefOk: inner.coefOk && d !== null && d > 1n && c !== null && gcd(absInt(c), d) === 1n }
  }
  return null
}

function summeProblem(e: Expr, base: LogBase): Reason | null {
  const seen = new Set<string>()
  let constants = 0
  for (const s of summands(e)) {
    if (isNumberExpr(s)) {
      if (!isPlainNumber(s)) return 'zahlform'
      constants++
      continue
    }
    const inner = s.kind === 'neg' ? s.arg : s
    if (inner.kind === 'mul' && inner.factors.some((f) => f.kind === 'add')) return 'klammer'
    const part = logPart(s)
    if (!part) return 'form'
    const { log } = part
    if (baseOfLog(log) !== base) return 'basis'
    const arg = argOfLog(log)
    if (isNumberExpr(arg)) return 'logzahl'
    if (arg.kind === 'mul' || arg.kind === 'div') return 'zerlegen'
    if (arg.kind === 'pow' || arg.kind === 'root') return 'vorziehen'
    if (arg.kind !== 'var') return 'form'
    if (seen.has(arg.name)) return 'gleich'
    seen.add(arg.name)
    if (!part.coefOk) return 'zahlform'
  }
  return constants > 1 ? 'zahlen' : null
}

// Produkt und Bruch aus Zahlen, e und Buchstaben: jeder Buchstabe einmal, oben und unten höchstens eine Zahl, gekürzt, keine
// negative Hochzahl, keine Potenz einer Zahl und keine Wurzel aus einer vollen Potenz
function monomialProblem(e: Expr): Reason | null {
  const letters = new Map<string, number>()
  const numbers: Record<'top' | 'bottom', bigint[]> = { top: [], bottom: [] }
  let problem: Reason | null = null
  const walk = (x: Expr, side: 'top' | 'bottom') => {
    switch (x.kind) {
      case 'num':
        if (!isInteger(x.value)) {
          if (x.decimal) return
          numbers[side].push(x.value.n)
          numbers[side === 'top' ? 'bottom' : 'top'].push(x.value.d)
        } else if (x.value.n !== 1n) numbers[side].push(x.value.n)
        return
      case 'const':
        letters.set('e', (letters.get('e') ?? 0) + 1)
        return
      case 'var':
        letters.set(x.name, (letters.get(x.name) ?? 0) + 1)
        return
      case 'mul':
        x.factors.forEach((f) => walk(f, side))
        return
      case 'div':
        walk(x.num, side)
        walk(x.den, side === 'top' ? 'bottom' : 'top')
        return
      case 'root':
        if (x.arg.kind === 'num' && ratRoot(x.arg.value, x.index) !== null) problem ??= 'zahlform'
        walk(x.arg, side)
        return
      case 'pow': {
        const r = asRational(x.exp)
        if (!r) problem ??= 'auflösen'
        else if (r.n < 0n) problem ??= 'negativ'
        if (x.base.kind === 'num') problem ??= 'zahlform'
        walk(x.base, side)
        return
      }
      default:
        problem ??= 'form'
    }
  }
  walk(e, 'top')
  if (problem) return problem
  if ([...letters.values()].some((n) => n > 1) || numbers.top.length > 1 || numbers.bottom.length > 1) return 'doppelt'
  if (numbers.top.length === 1 && numbers.bottom.length === 1 && gcd(numbers.top[0], numbers.bottom[0]) !== 1n) return 'kuerzen'
  return null
}

function einlogProblem(e: Expr, base: LogBase): Reason | null {
  if (summands(e).length > 1) return 'einlog'
  const plain = e.kind === 'neg' ? e.arg : e
  if (!isLogExpr(plain)) return logPart(plain) ? 'faktor' : 'form'
  if (e.kind === 'neg') return 'faktor'
  if (baseOfLog(plain) !== base) return 'basis'
  const arg = argOfLog(plain)
  if (containsLog(arg)) return 'imlog'
  return monomialProblem(arg)
}

function potenzProblem(e: Expr): Reason | null {
  if (containsLog(e)) return 'auflösen'
  return monomialProblem(e)
}

function findProblem(e: Expr, task: LogTask): Reason | null {
  switch (task.target) {
    case 'zahl':
      if (isSwapFamily(task.family) && containsLog(e)) return 'loggleich'
      return zahlProblem(e)
    case 'naeherung':
      if (containsLog(e) || containsE(e)) return 'einsetzen'
      return isPlainNumber(e) ? null : 'rechnen'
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
  if (task.target === 'naeherung') return checkEstimate(task, answer)
  const at = envs(task.letters)
  const result = tExpr(task.solution.result)
  // die Aufgabe selbst, so eingelesen, wie sie dasteht
  const asShown = parseLatex(task.latex)
  if (asShown.ok && key(answer) === key(asShown.expr)) return { kind: 'unfinished', title: 'Das ist noch die Aufgabe selbst.', message: 'Forme sie mit den Logarithmengesetzen um.' }
  if (sameValues(answer, result, at)) {
    const problem = findProblem(answer, task)
    if (problem) return { kind: 'unfinished', title: 'Richtig gerechnet, aber noch nicht fertig.', message: UNFINISHED[problem](logName(task.base ?? 'e')) }
    return { kind: 'correct', title: 'Richtig!' }
  }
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

// Abschätzen (5c-3b): Kommazahl gegen das Ergebnis mit den gegebenen Werten oder den genauen Wert (bis ±0,0015, also auch der Wert vom
// Taschenrechner); falsche Antworten des geführten Modus ebenso, genau oder mit den gegebenen Werten gerechnet (die Werte liegen
// mindestens 0,005 auseinander, tasks.ts)
const TOLERANCE = 0.0015

function checkEstimate(task: LogTask, answer: Expr): FreeVerdict {
  const a = evaluate(answer, {})
  if (!Number.isFinite(a)) return { kind: 'wrong', title: 'Das stimmt noch nicht.', message: 'Rechne noch einmal nach.' }
  const asShown = parseLatex(task.latex)
  if (asShown.ok && key(answer) === key(asShown.expr)) return { kind: 'unfinished', title: 'Das ist noch die Aufgabe selbst.', message: 'Zerlege die Zahl und setze die gegebenen Werte ein.' }
  const r = evaluate(tExpr(task.solution.result), {})
  const exact = evaluate(tExpr(task.root), {})
  if (Math.abs(a - r) <= TOLERANCE || Math.abs(a - exact) <= TOLERANCE) {
    const problem = findProblem(answer, task)
    if (problem) return { kind: 'unfinished', title: 'Richtig gerechnet, aber noch nicht fertig.', message: UNFINISHED[problem](logName(task.base ?? 10)) }
    return { kind: 'correct', title: 'Richtig!' }
  }
  for (const step of task.solution.steps) {
    if (step.interval) continue
    for (const w of step.wrongs) {
      const values = [evaluate(tExpr(w.whole), {}), approxOf(w.whole, task.base ?? 10)]
      if (values.some((v) => v !== null && Math.abs(a - v) <= TOLERANCE)) {
        const rule = logErrorRule(w.rule)
        return { kind: 'wrong', title: 'Nicht ganz.', error: { id: rule.id, name: rule.name, why: rule.why } }
      }
    }
  }
  if (Math.abs(a + r) <= TOLERANCE) return { kind: 'wrong', title: 'Fast!', message: 'Bis auf das Vorzeichen stimmt es. Ist die Zahl im Logarithmus kleiner als $1$, ist das Ergebnis negativ.' }
  return {
    kind: 'wrong',
    title: 'Das stimmt noch nicht.',
    message: 'Rechne noch einmal nach. Wenn du nicht weiterkommst, helfen dir der Tipp, der Lösungsweg oder der geführte Modus.',
  }
}
