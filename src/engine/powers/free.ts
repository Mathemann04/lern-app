import type { FreeVerdict } from '../check/freeTask.ts'
import { key } from '../expr/compare.ts'
import { normalize } from '../expr/normalize.ts'
import { evaluate } from '../expr/evaluate.ts'
import { toLatex } from '../expr/print.ts'
import { type Expr, asRational } from '../expr/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { isInteger } from '../rational.ts'
import { EXP_LETTER } from './exponent.ts'
import { powerErrorRule } from './errorRules.ts'
import type { PowerTask } from './tasks.ts'
import { nodeExpr } from './term.ts'

// Freier Modus der Potenzgesetze (M13 Schritt 5c-2a): das Ergebnis eintippen. Gleichwertig heißt: dieselben Werte an Stellen mit
// positiven Buchstaben und natürlichem n. Fertig heißt wie im Skript: jede Basis nur einmal, keine negativen Hochzahlen und keine
// Hochzahl 0, Zahlen ausgerechnet und gekürzt, keine Klammer mit Hochzahl um ein Produkt, keine Dezimalzahl. Ein falsches
// Ergebnis, das genau zu einem typischen Fehler passt (die falschen Antworten des geführten Modus, richtig weitergerechnet),
// wird benannt.

const LETTER_VALUES = [1.37, 0.71, 1.93, 2.47, 0.53, 1.61, 0.87]
const N_VALUES = [2, 3, 5]

function envs(letters: readonly string[]): Record<string, number>[] {
  return N_VALUES.map((n, i) => {
    const env: Record<string, number> = { [EXP_LETTER]: n }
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
    // relativ vergleichen: Ergebnisse wie 1/(3^{4n + 12} u^3) sind sehr klein (Fund der Prüfung vom 19.11.2026)
    if (u === 0 || v === 0 ? u !== v : Math.abs(u - v) > 1e-9 * Math.max(Math.abs(u), Math.abs(v))) return false
    compared++
  }
  return compared > 0
}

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

type Problem = { readonly reason: 'basis' | 'gleicheBasis' | 'negativ' | 'null' | 'zahlen' | 'klammer' | 'dezimal' | 'summe' | 'form'; readonly detail?: string }

const UNFINISHED: Readonly<Record<Problem['reason'], (detail?: string) => string>> = {
  basis: (d) => `Fasse die Potenzen ${d ? `von $${d}$ ` : ''}zu einer Potenz zusammen: Jede Basis soll nur einmal vorkommen.`,
  gleicheBasis: () => 'Schreibe die Zahlen als Potenzen derselben Primzahl, z. B. $4^{n} = 2^{2n}$, und fasse sie zusammen.',
  negativ: () => 'Schreibe das Ergebnis ohne negative Hochzahlen: $a^{-k} = \\frac{1}{a^{k}}$.',
  null: () => 'Eine Potenz mit der Hochzahl $0$ ist $1$. Lass sie weg.',
  zahlen: () => 'Rechne die Zahlen aus und kürze sie.',
  klammer: () => 'Löse die Klammer mit der Hochzahl noch auf.',
  dezimal: () => 'Schreibe das Ergebnis als Bruch, nicht als Kommazahl.',
  summe: () => 'Klammere in den Summen die kleinste Potenz aus und kürze, bis keine Summe mehr dasteht.',
  form: () => 'Fasse noch weiter zusammen.',
}

// Ist eine Hochzahl für jedes natürliche n negativ bzw. 0? Wie isNegativeExp in exponent.ts: Hochzahl c + k · n mit k ≤ 0 und
// c + k < 0 (abgelesen an n = 0 und n = 1)
function signOfExponent(e: Expr): 'neg' | 'zero' | 'other' {
  const c = evaluate(e, { [EXP_LETTER]: 0 })
  const k = evaluate(e, { [EXP_LETTER]: 1 }) - c
  if (Math.abs(c) < 1e-12 && Math.abs(k) < 1e-12) return 'zero'
  if (k <= 1e-12 && c + k < -1e-12) return 'neg'
  return 'other'
}

function hasDecimal(e: Expr): boolean {
  if (e.kind === 'num') return e.decimal === true
  return Object.values(e).some((child) => (Array.isArray(child) ? child.some((c) => c && typeof c === 'object' && 'kind' in c && hasDecimal(c as Expr)) : child && typeof child === 'object' && 'kind' in child && hasDecimal(child as Expr)))
}

function findProblem(e: Expr, sumsAllowed: boolean): Problem | null {
  if (hasDecimal(e)) return { reason: 'dezimal' }
  const bases = new Map<string, number>()
  const numbers = { top: [] as bigint[], bottom: [] as bigint[] }
  const numberBases: bigint[] = []
  let problem: Problem | null = null
  const note = (p: Problem) => {
    problem ??= p
  }
  // Summen in Normalform, damit (x + 1) und (1 + x) dieselbe Basis sind
  const addBase = (b: Expr) => {
    const k = key(b.kind === 'add' ? normalize(b) : b)
    bases.set(k, (bases.get(k) ?? 0) + 1)
    if ((bases.get(k) ?? 0) === 2) note({ reason: 'basis', detail: toLatex(b) })
  }
  const walk = (x: Expr, side: 'top' | 'bottom') => {
    switch (x.kind) {
      case 'num': {
        const r = x.value
        if (!isInteger(r)) {
          numbers[side].push(r.n < 0n ? -r.n : r.n)
          numbers[side === 'top' ? 'bottom' : 'top'].push(r.d)
        } else numbers[side].push(r.n < 0n ? -r.n : r.n)
        return
      }
      case 'var':
        addBase(x)
        return
      case 'add':
        if (!sumsAllowed) note({ reason: 'summe' })
        addBase(x)
        return
      case 'neg':
        walk(x.arg, side)
        return
      case 'mul':
        x.factors.forEach((f) => walk(f, side))
        return
      case 'div':
        walk(x.num, side)
        walk(x.den, side === 'top' ? 'bottom' : 'top')
        return
      case 'pow': {
        const s = signOfExponent(x.exp)
        if (s === 'neg') note({ reason: 'negativ' })
        if (s === 'zero') note({ reason: 'null' })
        if (x.base.kind === 'num') {
          // Zahl mit fester Hochzahl ausrechnen; mit n darf sie stehen bleiben (2ⁿ)
          if (asRational(x.exp)) note({ reason: 'zahlen' })
          else {
            addBase(x.base)
            numberBases.push(x.base.value.n < 0n ? -x.base.value.n : x.base.value.n)
          }
          return
        }
        if (x.base.kind === 'mul' || x.base.kind === 'div' || x.base.kind === 'pow' || x.base.kind === 'neg') {
          note({ reason: 'klammer' })
          return
        }
        addBase(x.base)
        return
      }
      default:
        note({ reason: 'form' })
    }
  }
  walk(e, 'top')
  // mehr als eine Zahl oben oder unten (außer 1), oder Zahlen oben und unten mit gemeinsamem Teiler
  const real = (list: bigint[]) => list.filter((v) => v !== 1n)
  const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b))
  const top = real(numbers.top)
  const bottom = real(numbers.bottom)
  if (top.length > 1 || bottom.length > 1 || (top.length === 1 && bottom.length === 1 && gcd(top[0], bottom[0]) !== 1n)) note({ reason: 'zahlen' })
  // eine Zahl, die noch zu einer Potenz wie 2ⁿ gehört (\frac{23 \cdot 2^{n - 1}}{2})
  const shared = numberBases.find((b) => [...top, ...bottom].some((v) => gcd(v, b) !== 1n))
  if (shared !== undefined) note({ reason: 'basis', detail: `${shared}` })
  // zwei Zahlen-Basen mit n und gemeinsamem Primfaktor (2^{3n} und 4^{n}): erst als Potenzen derselben Primzahl schreiben
  const pair = numberBases.find((b, i) => numberBases.some((c, j) => j !== i && gcd(b, c) !== 1n))
  if (pair !== undefined) note({ reason: 'gleicheBasis' })
  return problem
}

// Steht eine Summe als Faktor oder Basis da (Hochzahlen wie n - 1 zählen nicht)?
function hasSum(e: Expr): boolean {
  switch (e.kind) {
    case 'add':
      return true
    case 'mul':
      return e.factors.some(hasSum)
    case 'div':
      return hasSum(e.num) || hasSum(e.den)
    case 'neg':
      return hasSum(e.arg)
    case 'pow':
      return hasSum(e.base)
    default:
      return false
  }
}

// --- Urteil ---

export function checkPowerAnswer(task: PowerTask, latex: string): FreeVerdict {
  const parsed = parseLatex(latex)
  if (!parsed.ok) return { kind: 'unreadable', title: 'Das kann ich noch nicht lesen.', message: parsed.message }
  const answer = parsed.expr
  const allowed = new Set([...task.letters, ...(task.withN ? [EXP_LETTER] : [])])
  const foreign = [...variablesIn(answer)].filter((v) => !allowed.has(v))
  if (foreign.length > 0) {
    return { kind: 'unreadable', title: 'Das kann ich noch nicht lesen.', message: `In der Aufgabe kommt $${foreign[0]}$ nicht vor. Verwende nur die Buchstaben der Aufgabe.` }
  }
  const at = envs(task.letters)
  const result = nodeExpr(task.solution.result)
  if (sameValues(answer, result, at)) {
    const problem = findProblem(answer, hasSum(result))
    if (problem) return { kind: 'unfinished', title: 'Richtig gerechnet, aber noch nicht fertig.', message: UNFINISHED[problem.reason](problem.detail) }
    return { kind: 'correct', title: 'Richtig!' }
  }
  // Der Term der Aufgabe selbst
  if (sameValues(answer, nodeExpr(task.root), at) && key(answer) === key(nodeExpr(task.root))) {
    return { kind: 'wrong', title: 'Das ist die Aufgabe selbst.', message: 'Forme die Aufgabe um, bis jede Basis nur noch einmal vorkommt.' }
  }
  for (const step of task.solution.steps) {
    for (const w of step.wrongs) {
      if (sameValues(answer, nodeExpr(w.whole), at)) {
        const rule = powerErrorRule(w.rule)
        return { kind: 'wrong', title: 'Nicht ganz.', error: { id: rule.id, name: rule.name, why: rule.why } }
      }
    }
  }
  const minus: Expr = { kind: 'neg', arg: result }
  if (sameValues(answer, minus, at)) return { kind: 'wrong', title: 'Fast!', message: 'Bis auf das Vorzeichen stimmt es. Prüfe, wo ein Minus hingehört.' }
  return {
    kind: 'wrong',
    title: 'Das stimmt noch nicht.',
    message: 'Rechne noch einmal nach. Wenn du nicht weiterkommst, helfen dir der Tipp, der Lösungsweg oder der geführte Modus.',
  }
}
