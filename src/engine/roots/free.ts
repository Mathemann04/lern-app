import type { FreeVerdict } from '../check/freeTask.ts'
import { key } from '../expr/compare.ts'
import { evaluate } from '../expr/evaluate.ts'
import type { Expr } from '../expr/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { isInteger } from '../rational.ts'
import { rootErrorRule } from './errorRules.ts'
import { sexprExpr } from './sumTerm.ts'
import type { AnyRootTask, RootTask } from './tasks.ts'
import { extractInt, flatExpr } from './term.ts'

// Freier Modus der Wurzelgesetze (M13 Schritt 5c-2b): das Ergebnis eintippen. Gleichwertig heißt: dieselben Werte an Stellen mit
// positiven Buchstaben. Fertig heißt je nach Aufgabe:
// - „Schreibe als Potenz“: keine Wurzel, jede Basis nur einmal, keine negativen Hochzahlen, Zahlen ausgerechnet
// - sonst (Wurzelform): höchstens eine Wurzel, nicht im Nenner, nichts mehr zu ziehen, kein Bruch unter der Wurzel, keine Bruch-
//   oder negativen Hochzahlen, Zahlen ausgerechnet und gekürzt
// - Summen mit Wurzeln (5c-2b-2): Klammern ausmultipliziert, in jedem Summanden die Wurzel gezogen, gleichartige Wurzeln und Zahlen
//   zusammengefasst, keine Wurzel im Nenner, gekürzt, unter einer Wurzel aus einer Summe nichts mehr zusammenzufassen oder zu ziehen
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

type Reason =
  | 'wurzel'
  | 'negativ'
  | 'basis'
  | 'klammer'
  | 'zahlen'
  | 'dezimal'
  | 'nenner'
  | 'bruchhoch'
  | 'eine'
  | 'ziehen'
  | 'bruchunter'
  | 'index'
  | 'kuerzen'
  | 'hochzahl'
  | 'form'
  // Summen mit Wurzeln
  | 'ausmultiplizieren'
  | 'gleichartig'
  | 'summeunter'
  | 'gegenstueck'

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
  ausmultiplizieren: 'Multipliziere die Klammern noch aus.',
  gleichartig: 'Fasse gleichartige Wurzeln und die Zahlen noch zusammen.',
  summeunter: 'Unter der Wurzel steht eine Summe, die sich noch zusammenfassen oder ausklammern lässt. Ziehe danach die Wurzel, so weit es geht.',
  gegenstueck: 'Im Nenner steht noch eine Wurzel: Erweitere mit dem Gegenstück des Nenners.',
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

// --- fertig? Summen mit Wurzeln ---

const hasKind = (e: Expr, kind: Expr['kind']): boolean =>
  e.kind === kind || Object.values(e).some((child) => (Array.isArray(child) ? child.some((c) => c && typeof c === 'object' && 'kind' in c && hasKind(c as Expr, kind)) : child && typeof child === 'object' && 'kind' in child && hasKind(child as Expr, kind)))

// Summanden einer Summe (Minus davor zählt nicht)
function summands(e: Expr): Expr[] {
  if (e.kind === 'add') return e.terms.flatMap(summands)
  if (e.kind === 'neg') return summands(e.arg)
  return [e]
}

// Monom unter einer Wurzel aus einer Summe: Zahl und Buchstaben mit ganzen Hochzahlen
function monomial(e: Expr): { c: bigint; letters: Map<string, number> } | null {
  const letters = new Map<string, number>()
  let c = 1n
  const walk = (x: Expr): boolean => {
    if (x.kind === 'num') {
      if (!isInteger(x.value) || x.value.n <= 0n) return false
      c *= x.value.n
      return true
    }
    if (x.kind === 'var') {
      letters.set(x.name, (letters.get(x.name) ?? 0) + 1)
      return true
    }
    if (x.kind === 'pow' && x.base.kind === 'var') {
      const v = constValue(x.exp)
      if (v === null || !isWhole(v) || v <= 0) return false
      letters.set(x.base.name, (letters.get(x.base.name) ?? 0) + Math.round(v))
      return true
    }
    if (x.kind === 'mul') return x.factors.every(walk)
    return false
  }
  return walk(e) ? { c, letters } : null
}

const lettersKey = (m: ReadonlyMap<string, number>) =>
  [...m]
    .filter(([, e]) => e !== 0)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([l, e]) => `${l}${e}`)
    .join('')

// Wurzel aus einer Summe: nichts mehr zusammenzufassen und kein gemeinsamer Faktor, aus dem sich die Wurzel ziehen lässt
function sumRadicandProblem(arg: Expr, k: number): { problem: Reason | null; key: string } {
  const terms = summands(arg).map(monomial)
  if (terms.some((t) => t === null)) return { problem: 'form', key: '' }
  const list = terms as { c: bigint; letters: Map<string, number> }[]
  const keys = list.map((t) => lettersKey(t.letters))
  if (new Set(keys).size < keys.length) return { problem: 'summeunter', key: '' }
  let g = 0n
  for (const t of list) g = gcd(g, t.c)
  const names = new Set(list.flatMap((t) => [...t.letters.keys()]))
  const minExp = [...names].map((l) => Math.min(...list.map((t) => t.letters.get(l) ?? 0)))
  if (extractInt(g, k).out > 1n || minExp.some((e) => e >= k)) return { problem: 'summeunter', key: '' }
  const signs = (arg.kind === 'add' ? arg.terms : [arg]).map((t) => (t.kind === 'neg' ? '-' : '+'))
  return { problem: null, key: `S${k}:${list.map((t, i) => `${signs[i] ?? '+'}${t.c}${lettersKey(t.letters)}`).sort().join('')}` }
}

// letters: Buchstaben vor der Wurzel; letterDen: eigener Nenner aus Buchstaben (\frac{2q\sqrt{q}}{q - t})
type TermInfo = {
  readonly problem: Reason | null
  readonly key: string
  readonly coef: bigint
  readonly den: bigint
  readonly letters: ReadonlyMap<string, number>
  readonly letterDen: Expr | null
}

// ein Summand: Zahl, Buchstaben mit ganzen Hochzahlen, höchstens eine Wurzel, wahlweise durch eine Zahl geteilt
function analyzeSummand(e: Expr): TermInfo {
  let coef = 1n
  let den = 1n
  const letters = new Map<string, number>()
  const roots: string[] = []
  let problem: Reason | null = null
  let letterDen: Expr | null = null
  const note = (r: Reason) => {
    problem ??= r
  }
  const walk = (x: Expr, below: boolean) => {
    switch (x.kind) {
      case 'num': {
        const r = x.value
        const n = r.n < 0n ? -r.n : r.n
        if (below) den *= n
        else {
          coef *= n
          den *= r.d
        }
        return
      }
      case 'neg':
        walk(x.arg, below)
        return
      case 'var':
        if (below) note('form')
        letters.set(x.name, (letters.get(x.name) ?? 0) + 1)
        return
      case 'mul':
        x.factors.forEach((f) => walk(f, below))
        return
      case 'div':
        if (below) {
          note('form')
          return
        }
        walk(x.num, false)
        if (hasKind(x.den, 'root')) note(hasKind(x.den, 'add') ? 'gegenstueck' : 'nenner')
        else if (x.den.kind === 'num') walk(x.den, true)
        else if (letterDen === null) letterDen = x.den
        else note('form')
        return
      case 'add':
        note('ausmultiplizieren')
        return
      case 'pow': {
        if (x.base.kind === 'add' || (x.base.kind === 'mul' && hasKind(x.base, 'add'))) {
          note('ausmultiplizieren')
          return
        }
        const v = constValue(x.exp)
        if (v === null || x.base.kind !== 'var') {
          note(x.base.kind === 'num' ? 'zahlen' : 'form')
          return
        }
        if (v < 0) note('negativ')
        else if (!isWhole(v)) note('bruchhoch')
        else if (!tidyExponent(x.exp)) note('hochzahl')
        if (below) note('form')
        letters.set(x.base.name, (letters.get(x.base.name) ?? 0) + Math.round(v))
        return
      }
      case 'root': {
        if (below) note('gegenstueck')
        if (x.arg.kind === 'add') {
          const r = sumRadicandProblem(x.arg, x.index)
          if (r.problem) note(r.problem)
          roots.push(r.key)
          return
        }
        if (hasKind(x.arg, 'add')) {
          // Produkt mit einer Summe unter der Wurzel: erst den Faktor davor ziehen, sonst ausmultiplizieren
          const factors = x.arg.kind === 'mul' ? x.arg.factors : [x.arg]
          const outside = factors.filter((f) => f.kind !== 'add')
          const m = outside.length === 0 ? { c: 1n, letters: new Map<string, number>() } : monomial(outside.length === 1 ? outside[0] : { kind: 'mul', factors: outside })
          if (m && (extractInt(m.c, x.index).out > 1n || [...m.letters.values()].some((e) => e >= x.index))) note('ziehen')
          else note('ausmultiplizieren')
          return
        }
        const parts = radicandParts(x.arg)
        if (parts === 'bruch') note('bruchunter')
        else if (parts === null) note('form')
        else {
          if (parts.repeated) note('zahlen')
          if (parts.twice) note('basis')
          const k = x.index
          if (extractInt(parts.num, k).out > 1n || [...parts.letters.values()].some((m) => m >= k)) note('ziehen')
          let g = BigInt(k)
          for (const m of parts.letters.values()) g = gcd(g, BigInt(m))
          for (const [, m] of factorPairs(parts.num)) g = gcd(g, BigInt(m))
          if (g > 1n && (parts.letters.size > 0 || parts.num > 1n)) note('index')
          roots.push(`${k}:${parts.num}${lettersKey(parts.letters)}`)
        }
        return
      }
      default:
        note('form')
    }
  }
  walk(e, false)
  if (roots.length > 1) note('eine')
  if (den > 1n && gcd(coef, den) > 1n) note('kuerzen')
  return { problem, key: `${lettersKey(letters)}|${roots.join(',')}`, coef, den, letters, letterDen }
}

// Zähler und Nenner mit Buchstaben: gemeinsame Zahl, gemeinsamer Buchstabe in allen Summanden oder Zähler ein Vielfaches des Nenners
function cancellable(top: readonly TermInfo[], bottom: Expr, whole: Expr): boolean {
  const lower = summands(bottom).map(analyzeSummand)
  const all = [...top, ...lower]
  let g = 0n
  for (const i of all) g = gcd(g, i.coef)
  if (g > 1n) return true
  const names = new Set(all.flatMap((i) => [...i.letters.keys()]))
  if ([...names].some((l) => all.every((i) => (i.letters.get(l) ?? 0) >= 1))) return true
  // Zähler ein Vielfaches des Nenners: der Bruch ist eine Zahl
  const at = envs([...variablesIn(whole)])
  const values = at.map((env) => evaluate(whole, env))
  return values.every((v) => Number.isFinite(v) && Math.abs(v - values[0]) <= 1e-9 * Math.max(1, Math.abs(v)))
}

function findSumProblem(e: Expr): Reason | null {
  if (hasDecimal(e)) return 'dezimal'
  const x = e.kind === 'neg' ? e.arg : e
  const top = x.kind === 'div' ? x.num : x
  const bottom = x.kind === 'div' ? x.den : null
  if (bottom) {
    if (hasKind(bottom, 'root')) return hasKind(bottom, 'add') ? 'gegenstueck' : 'nenner'
    if (bottom.kind === 'pow' || (bottom.kind === 'mul' && hasKind(bottom, 'add'))) return 'ausmultiplizieren'
    if (bottom.kind === 'neg') return 'form'
  }
  const infos = summands(top).map(analyzeSummand)
  for (const info of infos) if (info.problem) return info.problem
  // Summanden mit eigenem Nenner aus Buchstaben: alle mit demselben, dann wie ein gemeinsamer Bruch
  const own = infos.map((i) => (i.letterDen ? key(i.letterDen) : null))
  if (own.some((d) => d !== null) && (bottom !== null || own.some((d) => d !== own[0]))) return 'form'
  const keys = infos.map((i) => i.key)
  if (new Set(keys).size < keys.length) return 'gleichartig'
  if (bottom && bottom.kind === 'num' && isInteger(bottom.value) && bottom.value.n > 1n) {
    let g = bottom.value.n
    for (const i of infos) g = gcd(g, i.coef)
    if (g > 1n) return 'kuerzen'
  }
  const letterBottom = bottom && bottom.kind !== 'num' ? bottom : (infos[0]?.letterDen ?? null)
  if (letterBottom && cancellable(infos, letterBottom, x)) return 'kuerzen'
  return null
}

// --- Urteil ---

export function checkRootAnswer(task: AnyRootTask, latex: string): FreeVerdict {
  const parsed = parseLatex(latex)
  if (!parsed.ok) return { kind: 'unreadable', title: 'Das kann ich noch nicht lesen.', message: parsed.message }
  const answer = parsed.expr
  const foreign = [...variablesIn(answer)].filter((v) => !task.letters.includes(v))
  if (foreign.length > 0) {
    return { kind: 'unreadable', title: 'Das kann ich noch nicht lesen.', message: `In der Aufgabe kommt $${foreign[0]}$ nicht vor. Verwende nur die Buchstaben der Aufgabe.` }
  }
  const at = envs(task.letters)
  const exprOf = (whole: unknown): Expr => (task.kind === 'summe' ? sexprExpr(whole as Parameters<typeof sexprExpr>[0]) : flatExpr(whole as RootTask['root']))
  const result = exprOf(task.solution.result)
  if (sameValues(answer, result, at)) {
    const problem = task.kind === 'summe' ? findSumProblem(answer) : findProblem(answer, task.target)
    if (problem) return { kind: 'unfinished', title: 'Richtig gerechnet, aber noch nicht fertig.', message: UNFINISHED[problem] }
    return { kind: 'correct', title: 'Richtig!' }
  }
  const own = exprOf(task.root)
  if (sameValues(answer, own, at) && key(answer) === key(own)) {
    return { kind: 'wrong', title: 'Das ist die Aufgabe selbst.', message: 'Forme die Aufgabe um, bis sie in der verlangten Form dasteht.' }
  }
  for (const step of task.solution.steps as ReadonlyArray<{ readonly wrongs: ReadonlyArray<{ readonly rule: string; readonly whole: unknown }> }>) {
    for (const w of step.wrongs) {
      if (sameValues(answer, exprOf(w.whole), at)) {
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
export const rootAnswerProblem = (task: AnyRootTask, e: Expr) => (task.kind === 'summe' ? findSumProblem(e) : findProblem(e, task.target))
