import type { FreeVerdict } from '../check/freeTask.ts'
import { key } from '../expr/compare.ts'
import { evaluate } from '../expr/evaluate.ts'
import type { Expr } from '../expr/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { isInteger } from '../rational.ts'
import { rootErrorRule } from './errorRules.ts'
import type { RootTask } from './tasks.ts'
import { extractInt, flatExpr } from './term.ts'

// Freier Modus der Wurzelgesetze (M13 Schritt 5c-2b): das Ergebnis eintippen. Gleichwertig heißt: dieselben Werte an Stellen mit
// positiven Buchstaben. Fertig heißt je nach Aufgabe:
// - „Schreibe als Potenz“: keine Wurzel, jede Basis nur einmal, keine negativen Hochzahlen, Zahlen ausgerechnet
// - sonst (Wurzelform): höchstens eine Wurzel, nicht im Nenner, nichts mehr zu ziehen, kein Bruch unter der Wurzel, keine Bruch-
//   oder negativen Hochzahlen, Zahlen ausgerechnet und gekürzt
// Ein falsches Ergebnis, das genau zu einem typischen Fehler passt (die falschen Antworten des geführten Modus), wird benannt.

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

function hasDecimal(e: Expr): boolean {
  if (e.kind === 'num') return e.decimal === true
  return Object.values(e).some((child) => (Array.isArray(child) ? child.some((c) => c && typeof c === 'object' && 'kind' in c && hasDecimal(c as Expr)) : child && typeof child === 'object' && 'kind' in child && hasDecimal(child as Expr)))
}

// --- fertig? ---

type Reason = 'wurzel' | 'negativ' | 'basis' | 'klammer' | 'zahlen' | 'dezimal' | 'nenner' | 'bruchhoch' | 'eine' | 'ziehen' | 'bruchunter' | 'index' | 'kuerzen' | 'hochzahl' | 'form'

const UNFINISHED: Readonly<Record<Reason, string>> = {
  wurzel: 'Schreibe die Wurzeln als Potenzen mit Bruch-Hochzahl: $\\sqrt[n]{a^{m}} = a^{\\frac{m}{n}}$.',
  negativ: 'Schreibe das Ergebnis ohne negative Hochzahlen: $a^{-q} = \\frac{1}{a^{q}}$.',
  basis: 'Fasse die Potenzen mit gleicher Basis zusammen: Jede Basis soll nur einmal vorkommen.',
  klammer: 'Löse die Klammer mit der Hochzahl noch auf.',
  zahlen: 'Rechne die Zahlen aus und kürze sie.',
  dezimal: 'Schreibe das Ergebnis mit Brüchen und Wurzeln, nicht als Kommazahl.',
  nenner: 'Im Nenner steht noch eine Wurzel: Mache den Nenner rational, indem du passend erweiterst.',
  bruchhoch: 'Schreibe Potenzen mit Bruch-Hochzahl als Wurzel: $a^{\\frac{m}{n}} = \\sqrt[n]{a^{m}}$, ganze Faktoren vor die Wurzel.',
  eine: 'Fasse die Wurzeln zu einer Wurzel zusammen.',
  ziehen: 'Unter der Wurzel steckt noch eine Potenz, aus der du die Wurzel ziehen kannst. Ziehe sie, so weit es geht.',
  bruchunter: 'Unter der Wurzel steht ein Bruch: Ziehe die Wurzel aus Zähler und Nenner und mache den Nenner rational.',
  index: 'Wurzelexponent und Hochzahlen unter der Wurzel lassen sich noch kürzen, z. B. $\\sqrt[4]{a^{2}} = \\sqrt{a}$.',
  kuerzen: 'Kürze den Bruch noch.',
  hochzahl: 'Schreibe die Hochzahl als einen gekürzten Bruch, z. B. $a^{\\frac{7}{6}}$ statt $a^{\\frac{14}{12}}$ oder $a^{1 + \\frac{1}{6}}$.',
  form: 'Fasse noch weiter zusammen.',
}

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b))

function constValue(e: Expr): number | null {
  const v = evaluate(e, {})
  return Number.isFinite(v) ? v : null
}

const isWhole = (v: number) => Math.abs(v - Math.round(v)) < 1e-9

// Steht die Hochzahl als Zahl oder gekürzter Bruch da (auch mit Minus)? \\frac{14}{12}, \\frac{6}{6} und 1 + \\frac{1}{6} nicht
function tidyExponent(e: Expr): boolean {
  const x = e.kind === 'neg' ? e.arg : e
  if (x.kind === 'num') return true
  if (x.kind === 'div' && x.num.kind === 'num' && x.den.kind === 'num') {
    const a = x.num.value
    const b = x.den.value
    return isInteger(a) && isInteger(b) && b.n > 1n && gcd(a.n, b.n) === 1n
  }
  return false
}

// Radikand als Produkt aus einer natürlichen Zahl und Buchstaben mit ganzen Hochzahlen; null bei einem Bruch oder anderem
function radicandParts(e: Expr): { num: bigint; letters: Map<string, number>; repeated: boolean; twice: boolean } | 'bruch' | null {
  const letters = new Map<string, number>()
  let n = 1n
  // mehr als eine Zahl, eine Zahl mit Hochzahl oder ein Buchstabe zweimal: noch nicht ausgerechnet
  let repeated = false
  let twice = false
  let numbers = 0
  const walk = (x: Expr): boolean | 'bruch' => {
    if (x.kind === 'num') {
      const r = x.value
      if (!isInteger(r) || r.n <= 0n) return false
      n *= r.n
      if (r.n > 1n && ++numbers > 1) repeated = true
      return true
    }
    if (x.kind === 'var') {
      if (letters.has(x.name)) twice = true
      letters.set(x.name, (letters.get(x.name) ?? 0) + 1)
      return true
    }
    if (x.kind === 'pow' && x.base.kind === 'var') {
      const v = constValue(x.exp)
      if (v === null || !isWhole(v) || v <= 0) return false
      if (letters.has(x.base.name)) twice = true
      if (!tidyExponent(x.exp) || x.exp.kind !== 'num') repeated = true
      letters.set(x.base.name, (letters.get(x.base.name) ?? 0) + Math.round(v))
      return true
    }
    if (x.kind === 'pow' && x.base.kind === 'num') {
      const v = constValue(x.exp)
      const r = x.base.value
      if (v === null || !isWhole(v) || v <= 0 || !isInteger(r)) return false
      n *= r.n ** BigInt(Math.round(v))
      repeated = true
      return true
    }
    if (x.kind === 'mul') {
      for (const f of x.factors) {
        const r = walk(f)
        if (r !== true) return r
      }
      return true
    }
    if (x.kind === 'div') return 'bruch'
    return false
  }
  const r = walk(e)
  if (r === 'bruch') return 'bruch'
  return r ? { num: n, letters, repeated, twice } : null
}

function findProblem(e: Expr, target: RootTask['target']): Reason | null {
  if (hasDecimal(e)) return 'dezimal'
  let problem: Reason | null = null
  const note = (r: Reason) => {
    problem ??= r
  }
  const numbers = { top: [] as bigint[], bottom: [] as bigint[] }
  const letters = { top: new Map<string, number>(), bottom: new Map<string, number>() }
  let roots = 0
  const walk = (x: Expr, side: 'top' | 'bottom') => {
    switch (x.kind) {
      case 'num': {
        const r = x.value
        const abs = r.n < 0n ? -r.n : r.n
        numbers[side].push(abs)
        if (!isInteger(r)) numbers[side === 'top' ? 'bottom' : 'top'].push(r.d)
        return
      }
      case 'var':
        letters[side].set(x.name, (letters[side].get(x.name) ?? 0) + 1)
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
        const v = constValue(x.exp)
        if (v === null) {
          note('form')
          return
        }
        if (v < 0) note('negativ')
        if (!tidyExponent(x.exp)) note('hochzahl')
        if (x.base.kind === 'var') {
          if (!isWhole(v) && target !== 'potenz') note('bruchhoch')
          letters[side].set(x.base.name, (letters[side].get(x.base.name) ?? 0) + 1)
          return
        }
        if (x.base.kind === 'num') {
          if (isWhole(v)) note('zahlen')
          else if (target !== 'potenz') note('bruchhoch')
          else note('zahlen')
          return
        }
        if (x.base.kind === 'root') note(target === 'potenz' ? 'wurzel' : 'form')
        else note('klammer')
        return
      }
      case 'root': {
        if (target === 'potenz') note('wurzel')
        if (side === 'bottom') note('nenner')
        roots++
        if (roots > 1) note('eine')
        const parts = radicandParts(x.arg)
        if (parts === 'bruch') {
          note('bruchunter')
          return
        }
        if (parts === null) {
          note('form')
          return
        }
        if (parts.repeated) note('zahlen')
        if (parts.twice) note('basis')
        const k = x.index
        if (extractInt(parts.num, k).out > 1n || [...parts.letters.values()].some((m) => m >= k)) note('ziehen')
        // Wurzelexponent und alle Hochzahlen mit gemeinsamem Teiler (\sqrt[4]{a^{2}}, \sqrt[6]{8})
        let g = BigInt(k)
        for (const m of parts.letters.values()) g = gcd(g, BigInt(m))
        for (const [, m] of factorPairs(parts.num)) g = gcd(g, BigInt(m))
        if (g > 1n && (parts.letters.size > 0 || parts.num > 1n)) note('index')
        return
      }
      default:
        note('form')
    }
  }
  walk(e, 'top')
  // jede Basis nur einmal, Buchstaben nicht oben und unten zugleich
  for (const side of ['top', 'bottom'] as const) for (const count of letters[side].values()) if (count > 1) note('basis')
  for (const l of letters.top.keys()) if (letters.bottom.has(l)) note('kuerzen')
  const real = (list: bigint[]) => list.filter((v) => v !== 1n)
  const top = real(numbers.top)
  const bottom = real(numbers.bottom)
  if (top.length > 1 || bottom.length > 1) note('zahlen')
  if (top.length === 1 && bottom.length === 1 && gcd(top[0], bottom[0]) !== 1n) note('kuerzen')
  return problem
}

function factorPairs(n: bigint): Array<[bigint, number]> {
  const out: Array<[bigint, number]> = []
  let rest = n
  for (let p = 2n; p * p <= rest; p++) {
    let k = 0
    while (rest % p === 0n) {
      rest /= p
      k++
    }
    if (k > 0) out.push([p, k])
  }
  if (rest > 1n) out.push([rest, 1])
  return out
}

// --- Urteil ---

export function checkRootAnswer(task: RootTask, latex: string): FreeVerdict {
  const parsed = parseLatex(latex)
  if (!parsed.ok) return { kind: 'unreadable', title: 'Das kann ich noch nicht lesen.', message: parsed.message }
  const answer = parsed.expr
  const foreign = [...variablesIn(answer)].filter((v) => !task.letters.includes(v))
  if (foreign.length > 0) {
    return { kind: 'unreadable', title: 'Das kann ich noch nicht lesen.', message: `In der Aufgabe kommt $${foreign[0]}$ nicht vor. Verwende nur die Buchstaben der Aufgabe.` }
  }
  const at = envs(task.letters)
  const result = flatExpr(task.solution.result)
  if (sameValues(answer, result, at)) {
    const problem = findProblem(answer, task.target)
    if (problem) return { kind: 'unfinished', title: 'Richtig gerechnet, aber noch nicht fertig.', message: UNFINISHED[problem] }
    return { kind: 'correct', title: 'Richtig!' }
  }
  const own = flatExpr(task.root)
  if (sameValues(answer, own, at) && key(answer) === key(own)) {
    return { kind: 'wrong', title: 'Das ist die Aufgabe selbst.', message: 'Forme die Aufgabe um, bis sie in der verlangten Form dasteht.' }
  }
  for (const step of task.solution.steps) {
    for (const w of step.wrongs) {
      if (sameValues(answer, flatExpr(w.whole), at)) {
        const rule = rootErrorRule(w.rule)
        return { kind: 'wrong', title: 'Nicht ganz.', error: { id: rule.id, name: rule.name, why: rule.why } }
      }
    }
  }
  if (sameValues(answer, { kind: 'neg', arg: result }, at)) return { kind: 'wrong', title: 'Fast!', message: 'Bis auf das Vorzeichen stimmt es. Prüfe, wo ein Minus hingehört.' }
  return {
    kind: 'wrong',
    title: 'Das stimmt noch nicht.',
    message: 'Rechne noch einmal nach. Wenn du nicht weiterkommst, helfen dir der Tipp, der Lösungsweg oder der geführte Modus.',
  }
}

// nur für Tests: ist dieser Term schon fertig?
export const rootAnswerProblem = (task: RootTask, e: Expr) => findProblem(e, task.target)
