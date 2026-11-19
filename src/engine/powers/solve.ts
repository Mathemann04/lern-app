import { type Expr, add, mul, neg, num, pow, variable } from '../expr/types.ts'
import { rat, ratNeg as ratNegOf, ratSign } from '../rational.ts'
import {
  type Exp,
  ONE_EXP,
  expAbs,
  expAdd,
  expDiv,
  expEq,
  expLatex,
  expMul,
  expNeg,
  expSub,
  expSum,
  isConstExp,
  isIntExp,
  isNegativeExp,
  isOneExp,
  isZeroExp,
} from './exponent.ts'
import type { PowerStepKind } from './errorRules.ts'
import {
  type Flat,
  type Mono,
  type PBase,
  type PNode,
  baseKey,
  baseLatex,
  finalNode,
  flatten,
  intBase,
  monoEquals,
  nfrac,
  nneg,
  nnum,
  nodeLatex,
  nparen,
  npow,
  nprod,
  sumBase,
  tidy,
  unflatten,
  valueOf,
} from './term.ts'

// Rechenweg der Potenzgesetze (M13 Schritt 5c-2a), immer in derselben Reihenfolge:
// 1. Ausklammern (Stufe 4 und 5): in einer Summe von Potenzen derselben Basis die kleinste Potenz ausklammern
// 2. Klammern mit Hochzahl auflösen, von innen nach außen
// 3. Zahlen als Potenzen derselben Primzahl schreiben (4³ = 2⁶), wenn sie mit Potenzen dieser Zahl zusammenkommen
// 4. Je Basis die Potenzen zusammenfassen (Hochzahlen oben addieren, unten abziehen); gleiche Klammern kürzen
// 5. Ergebnis: Zahlen ausrechnen und kürzen, negative Hochzahlen in den Nenner, Hochzahl 0 fällt weg
// Jede falsche Antwort ist ein typischer Fehler an genau dieser Stelle; whole ist der ganze Term danach (für den Vergleich im
// freien Modus und die Tests: richtig weitergerechnet ändert sich sein Wert nicht mehr).

export type PWrong = { readonly rule: string; readonly latex: string; readonly whole: PNode }

export type PStep = {
  readonly id: string
  readonly kind: PowerStepKind
  readonly title: string
  // Frage (Text mit Formeln)
  readonly question: string
  // der Teil vorher und nachher (LaTeX)
  readonly before: string
  readonly correct: string
  // Zwischenrechnung nach der Antwort, z. B. „= 7 \cdot 2^{n}“ beim Ausklammern
  readonly extra?: string
  readonly wrongs: readonly PWrong[]
  // ganzer Term nach dem Schritt
  readonly whole: PNode
  // Zusammenfassen: Rechnung der Hochzahlen (LaTeX)
  readonly calc?: string
  // Die Antwort ist schon der ganze Term (Kürzen und zusammenfassen, Gleiche Basis, Ergebnis)
  readonly wholeAnswer?: boolean
}

// combineStart: der Term vor dem Zusammenfassen je Basis (Klammern aufgelöst, Zahlen als Potenzen derselben Primzahl); daraus
// rechnet das Bild „Faktoren zählen“ (factorFigure.ts) seine Kästchen
export type PowerSolution = { readonly steps: readonly PStep[]; readonly result: PNode; readonly combineStart: PNode }

// --- Hilfen ---

function hasParen(n: PNode): boolean {
  switch (n.kind) {
    case 'paren':
      return true
    case 'prod':
      return n.factors.some(hasParen)
    case 'frac':
      return hasParen(n.num) || hasParen(n.den)
    case 'neg':
      return hasParen(n.arg)
    case 'sum':
      return n.terms.some((t) => hasParen(t.node))
    default:
      return false
  }
}

// Ersetzt die erste innerste Klammer (in Leserichtung) durch f(Klammer); null, wenn es keine gibt
function rewriteParen(n: PNode, f: (p: Extract<PNode, { kind: 'paren' }>) => PNode): PNode | null {
  switch (n.kind) {
    case 'paren': {
      const inner = rewriteParen(n.inner, f)
      return inner ? nparen(inner, n.exp) : f(n)
    }
    case 'prod':
      for (let i = 0; i < n.factors.length; i++) {
        const r = rewriteParen(n.factors[i], f)
        if (r) return { kind: 'prod', factors: n.factors.map((g, j) => (j === i ? r : g)) }
      }
      return null
    case 'frac': {
      const top = rewriteParen(n.num, f)
      if (top) return nfrac(top, n.den)
      const bottom = rewriteParen(n.den, f)
      return bottom ? nfrac(n.num, bottom) : null
    }
    case 'neg': {
      const arg = rewriteParen(n.arg, f)
      return arg ? nneg(arg) : null
    }
    default:
      return null
  }
}

function firstParen(n: PNode): Extract<PNode, { kind: 'paren' }> | null {
  let found: Extract<PNode, { kind: 'paren' }> | null = null
  rewriteParen(n, (p) => {
    found = p
    return p
  })
  return found
}

// Auf einen Bruchstrich bringen, auch in jeder Klammer
export function tidyDeep(n: PNode): PNode {
  const inner = (m: PNode): PNode => {
    switch (m.kind) {
      case 'paren':
        return nparen(tidyDeep(m.inner), m.exp)
      case 'prod':
        return nprod(...m.factors.map(inner))
      case 'frac':
        return nfrac(inner(m.num), inner(m.den))
      case 'neg':
        return nneg(inner(m.arg))
      default:
        return m
    }
  }
  return tidy(inner(n))
}

const intPow = (v: bigint, k: Exp): bigint => v ** BigInt(Number(k.c.n))

// Werte gleich, wo beide definiert sind? Nur für die Auswahl falscher Antworten (sie dürfen nie gleichwertig sein); die Tests
// prüfen das unabhängig mit expr/evaluate.ts
function sameValue(a: PNode, b: PNode): boolean {
  try {
    // exakter Vergleich der Werte, unabhängig von der Reihenfolge der Basen (Fund der Prüfung vom 19.11.2026)
    return monoEquals(valueOf(a), valueOf(b))
  } catch {
    return nodeLatex(a) === nodeLatex(b)
  }
}

// --- 1. Ausklammern ---

type SumTerm = { readonly sign: 1 | -1; readonly coef: bigint; readonly base: PBase; readonly exp: Exp }

function sumTerms(n: Extract<PNode, { kind: 'sum' }>): SumTerm[] | null {
  const out: SumTerm[] = []
  for (const t of n.terms) {
    const node = t.node
    if (node.kind === 'pow') out.push({ sign: t.sign, coef: 1n, base: node.base, exp: node.exp })
    else if (node.kind === 'prod' && node.factors.length === 2 && node.factors[0].kind === 'num' && node.factors[1].kind === 'pow')
      out.push({ sign: t.sign, coef: node.factors[0].value, base: node.factors[1].base, exp: node.factors[1].exp })
    else return null
  }
  if (out.some((t) => baseKey(t.base) !== baseKey(out[0].base))) return null
  return out
}

const termNode = (coef: bigint, base: PBase, e: Exp): PNode => {
  const p = isZeroExp(e) ? null : npow(base, e)
  if (!p) return nnum(coef)
  return coef === 1n ? p : nprod(nnum(coef), p)
}

// Klammer nach dem Ausklammern als Summe (LaTeX) und als Term: Summanden c · B^d
function bracketLatex(terms: readonly { sign: 1 | -1; coef: bigint; base: PBase; exp: Exp }[]): string {
  return terms.map((t, i) => (i === 0 ? (t.sign < 0 ? '-' : '') : t.sign < 0 ? ' - ' : ' + ') + nodeLatex(termNode(t.coef, t.base, t.exp))).join('')
}

function bracketExpr(terms: readonly { sign: 1 | -1; coef: bigint; base: PBase; exp: Exp }[]): Expr {
  const parts = terms.map((t) => {
    const b: Expr = t.base.kind === 'letter' ? variable(t.base.name) : t.base.kind === 'int' ? num(t.base.value) : t.base.expr
    const e = t.exp
    const body: Expr = isZeroExp(e) ? num(t.coef) : t.coef === 1n ? (isOneExp(e) ? b : pow(b, expExprOf(e))) : mul(num(t.coef), isOneExp(e) ? b : pow(b, expExprOf(e)))
    return t.sign < 0 ? neg(body) : body
  })
  return add(...parts)
}

const expExprOf = (e: Exp): Expr => {
  if (isConstExp(e)) return num(e.c)
  const nTerm: Expr = e.k.n === 1n && e.k.d === 1n ? variable('n') : mul(num(e.k), variable('n'))
  return e.c.n === 0n ? nTerm : add(nTerm, num(e.c))
}

type Factoring = { readonly factored: PNode; readonly local: string; readonly extra?: string; readonly wrongs: readonly { rule: string; local: string; node: PNode }[]; readonly common: PNode }

function factorSum(s: Extract<PNode, { kind: 'sum' }>): Factoring | null {
  const terms = sumTerms(s)
  if (!terms || terms.length < 2) return null
  if (terms.some((t) => !expEq({ c: rat(0), k: t.exp.k }, { c: rat(0), k: terms[0].exp.k }))) return null
  const min = terms.reduce((m, t) => (ratSign(expSub(t.exp, m).c) < 0 ? t.exp : m), terms[0].exp)
  const base = terms[0].base
  // In der Klammer immer die größte Hochzahl zuerst, damit gleiche Klammern oben und unten gleich aussehen und sich kürzen
  const inner = terms.map((t) => ({ ...t, exp: expSub(t.exp, min) })).sort((p, q) => ratSign(expSub(q.exp, p.exp).c))
  if (inner[0].sign < 0) return null
  const common = npow(base, min)
  const numeric = base.kind === 'int'
  const local = `${nodeLatex(common)}\\left(${bracketLatex(inner)}\\right)`
  let factored: PNode
  let extra: string | undefined
  if (numeric) {
    const value = inner.reduce((v, t) => v + BigInt(t.sign) * t.coef * intPow(base.value, t.exp), 0n)
    if (value <= 0n) return null
    factored = value === 1n ? common : nprod(nnum(value), common)
    extra = nodeLatex(factored)
  } else {
    factored = nprod(common, npow(sumBase(bracketExpr(inner))))
  }
  const wrongs: { rule: string; local: string; node: PNode }[] = []
  // Summe wie ein Produkt: alle Hochzahlen addiert (bei Plus) bzw. abgezogen (bei Minus); nur ohne Zahlen davor
  if (terms.every((t) => t.coef === 1n) && terms.slice(1).every((t) => t.sign === terms[1].sign)) {
    const e = terms[1].sign > 0 ? expSum(terms.map((t) => t.exp)) : terms.slice(1).reduce((acc, t) => expSub(acc, t.exp), terms[0].exp)
    if (!isZeroExp(e)) wrongs.push({ rule: 'pot-summe-hoch', local: nodeLatex(npow(base, e)), node: npow(base, e) })
  }
  // die 1 vergessen: der Summand mit der kleinsten Hochzahl fehlt in der Klammer
  const rest = inner.filter((t) => !isZeroExp(t.exp))
  if (rest.length < inner.length && rest.length > 0) {
    const restNode: PNode =
      rest.length === 1 && rest[0].sign > 0
        ? termNode(rest[0].coef, base, rest[0].exp)
        : numeric
          ? nnum(rest.reduce((v, t) => v + BigInt(t.sign) * t.coef * intPow(base.value, t.exp), 0n))
          : npow(sumBase(bracketExpr(rest)))
    const restLatex = rest.length === 1 && rest[0].sign > 0 ? ` \\cdot ${nodeLatex(termNode(rest[0].coef, base, rest[0].exp))}` : `\\left(${bracketLatex(rest)}\\right)`
    const node = numeric ? nprod(restNode, common) : nprod(common, restNode)
    if (!(restNode.kind === 'num' && restNode.value <= 0n)) wrongs.push({ rule: 'pot-ausklammern-eins', local: `${nodeLatex(common)}${restLatex}`, node })
  }
  // Hochzahlen in der Klammer nicht verkleinert
  const kept = terms.map((t) => (expEq(t.exp, min) ? { ...t, exp: rat0 } : t))
  wrongs.push({ rule: 'pot-ausklammern-hoch', local: `${nodeLatex(common)}\\left(${bracketLatex(kept)}\\right)`, node: nprod(common, npow(sumBase(bracketExpr(kept)))) })
  return { factored, local, extra, wrongs, common }
}

const rat0: Exp = { c: rat(0), k: rat(0) }

// --- 2. Klammern auflösen ---

type RaiseMode = 'correct' | 'pot-klammer-zahl' | 'pot-klammer-zahl-mal' | 'pot-klammer-addiert' | 'pot-klammer-teil' | 'pot-klammer-nenner' | 'pot-klammer-minus' | 'pot-klammer-hoch-hoch'

function raiseAtom(atom: PNode, k: Exp, mode: RaiseMode): PNode | null {
  if (atom.kind === 'num') {
    if (mode === 'pot-klammer-zahl') return atom
    if (!isConstExp(k)) return npow(intBase(atom.value), k)
    if (ratSign(k.c) <= 0 || k.c.d !== 1n) return null
    if (mode === 'pot-klammer-zahl-mal') return nnum(atom.value * k.c.n)
    return nnum(intPow(atom.value, k))
  }
  if (atom.kind !== 'pow') return null
  let e = expMul(atom.exp, k)
  if (!e) return null
  if (mode === 'pot-klammer-addiert' && !isOneExp(atom.exp)) e = expAdd(atom.exp, k)
  // Vorzeichen falsch: das Produkt mit umgedrehtem Vorzeichen, wenn eine der beiden Hochzahlen negativ ist
  if (mode === 'pot-klammer-minus' && isConstExp(atom.exp) && isConstExp(k) && (ratSign(atom.exp.c) < 0 || ratSign(k.c) < 0)) e = expNeg(e)
  // Hochzahlen potenziert: (a^m)^k = a^(m^k), nur für kleine positive m, k mit m^k ≠ m · k
  if (mode === 'pot-klammer-hoch-hoch') {
    const m = isConstExp(atom.exp) && atom.exp.c.d === 1n ? atom.exp.c.n : 0n
    const kk = isConstExp(k) && k.c.d === 1n ? k.c.n : 0n
    // andere Faktoren der Klammer richtig; ändert sich keiner, fällt die Antwort weg (gleich der richtigen)
    if (!(m < 2n || kk < 2n || m ** kk > 30n || m ** kk === m * kk)) e = { c: rat(m ** kk), k: rat(0) }
  }
  if (atom.base.kind === 'int' && atom.base.value < 0n && !isConstExp(e)) return null
  return npow(atom.base, e)
}

function raise(inner: Flat, k: Exp, mode: RaiseMode): Flat | null {
  const first = inner.num[0]
  const up = (list: readonly PNode[], side: 'num' | 'den'): PNode[] | null => {
    const out: PNode[] = []
    for (const atom of list) {
      const keep = (mode === 'pot-klammer-teil' && !(side === 'num' && atom === first)) || (mode === 'pot-klammer-nenner' && side === 'den')
      const r = keep ? atom : raiseAtom(atom, k, mode)
      if (!r) return null
      out.push(r)
    }
    return out
  }
  const top = up(inner.num, 'num')
  const bottom = up(inner.den, 'den')
  if (!top || !bottom) return null
  if (inner.sign < 0 && !(isConstExp(k) && k.c.d === 1n)) return null
  const sign = inner.sign < 0 && isConstExp(k) && k.c.n % 2n !== 0n ? -1 : 1
  return { sign, num: top, den: bottom }
}

function bracketStep(cur: PNode, index: number): PStep | null {
  const paren = firstParen(cur)
  if (!paren) return null
  const inner = flatten(paren.inner)
  const right = raise(inner, paren.exp, 'correct')
  if (!right) throw new Error('Klammer lässt sich nicht auflösen')
  const local = unflatten(right)
  const whole = tidyDeep(rewriteParen(cur, () => local)!)
  const modes: RaiseMode[] = ['pot-klammer-zahl', 'pot-klammer-zahl-mal', 'pot-klammer-addiert', 'pot-klammer-hoch-hoch', 'pot-klammer-teil', 'pot-klammer-nenner', 'pot-klammer-minus']
  const wrongs: PWrong[] = []
  const atoms = inner.num.length + inner.den.length
  for (const mode of modes) {
    if (mode === 'pot-klammer-zahl' && !inner.num.some((a) => a.kind === 'num')) continue
    if (mode === 'pot-klammer-teil' && atoms < 2) continue
    if (mode === 'pot-klammer-nenner' && inner.den.length === 0) continue
    if (mode === 'pot-klammer-zahl-mal' && !(isConstExp(paren.exp) && inner.num.some((a) => a.kind === 'num' && a.value * paren.exp.c.n !== intPow(a.value, paren.exp)))) continue
    const wrong = raise(inner, paren.exp, mode)
    if (!wrong) continue
    const node = unflatten(wrong)
    const latex = nodeLatex(node)
    if (latex === nodeLatex(local) || wrongs.some((w) => w.latex === latex)) continue
    const wrongWhole = tidyDeep(rewriteParen(cur, () => node)!)
    if (sameValue(wrongWhole, whole)) continue
    wrongs.push({ rule: mode, latex, whole: wrongWhole })
  }
  return {
    id: `klammer-${index}`,
    kind: 'klammer',
    title: 'Klammer auflösen',
    question: `Löse die Klammer auf: $${nodeLatex(paren)}$`,
    before: nodeLatex(paren),
    correct: nodeLatex(local),
    wrongs,
    whole,
  }
}

// --- 3. Zahlen als Potenzen einer Primzahl ---

function primePower(v: bigint): { p: bigint; j: number } | null {
  if (v < 2n) return null
  for (const p of [2n, 3n, 5n, 7n]) {
    let rest = v
    let j = 0
    while (rest % p === 0n) {
      rest /= p
      j++
    }
    if (rest === 1n && j > 0) return { p, j }
  }
  return null
}

// Welche Primzahlen brauchen das Umschreiben? Eine Potenz mit einer Zahl als Basis ist dabei, und mindestens eine Zahl ist
// eine höhere Potenz der Primzahl (4, 8, 9, 27 …), und es kommen mindestens zwei Faktoren dieser Primzahl zusammen.
function primesToRewrite(f: Flat): bigint[] {
  const atoms = [...f.num, ...f.den]
  const primes = new Map<bigint, { count: number; composite: boolean; power: boolean }>()
  for (const a of atoms) {
    const v = a.kind === 'num' ? a.value : a.kind === 'pow' && a.base.kind === 'int' && a.base.value > 0n ? a.base.value : null
    if (v === null) continue
    const pp = primePower(v)
    if (!pp) continue
    const entry = primes.get(pp.p) ?? { count: 0, composite: false, power: false }
    entry.count++
    if (pp.j >= 2) entry.composite = true
    if (a.kind === 'pow') entry.power = true
    primes.set(pp.p, entry)
  }
  return [...primes].filter(([, e]) => e.count >= 2 && e.composite && e.power).map(([p]) => p)
}

type BaseMode = 'correct' | 'pot-zahl-basis' | 'pot-klammer-addiert'

function rewriteAtom(a: PNode, primes: readonly bigint[], mode: BaseMode): PNode {
  const v = a.kind === 'num' ? a.value : a.kind === 'pow' && a.base.kind === 'int' ? a.base.value : null
  if (v === null) return a
  const pp = primePower(v)
  if (!pp || !primes.includes(pp.p)) return a
  if (a.kind === 'num') return pp.j === 1 ? a : npow(intBase(pp.p), { c: rat(pp.j), k: rat(0) })
  const e = (a as Extract<PNode, { kind: 'pow' }>).exp
  if (pp.j === 1) return a
  if (mode === 'pot-zahl-basis') return npow(intBase(pp.p), e)
  if (mode === 'pot-klammer-addiert' && !isOneExp(e)) return npow(intBase(pp.p), expAdd(e, { c: rat(pp.j), k: rat(0) }))
  return npow(intBase(pp.p), expMul(e, { c: rat(pp.j), k: rat(0) })!)
}

const mapFlat = (f: Flat, g: (a: PNode) => PNode): Flat => ({ sign: f.sign, num: f.num.map(g), den: f.den.map(g) })

function baseStep(cur: PNode, index: number): PStep | null {
  const f = flatten(cur)
  const primes = primesToRewrite(f)
  if (primes.length === 0) return null
  const whole = unflatten(mapFlat(f, (a) => rewriteAtom(a, primes, 'correct')))
  const wrongs: PWrong[] = []
  for (const mode of ['pot-zahl-basis', 'pot-klammer-addiert'] as const) {
    const node = unflatten(mapFlat(f, (a) => rewriteAtom(a, primes, mode)))
    if (nodeLatex(node) === nodeLatex(whole) || sameValue(node, whole)) continue
    wrongs.push({ rule: mode, latex: nodeLatex(node), whole: node })
  }
  const names = primes.map((p) => `$${p}$`).join(' und ')
  return {
    id: `basis-${index}`,
    kind: 'basis',
    title: 'Gleiche Basis',
    question: `Schreibe die Zahlen als Potenzen von ${names}.`,
    before: nodeLatex(cur),
    correct: nodeLatex(whole),
    wrongs,
    whole,
  }
}

// --- 4. Je Basis zusammenfassen ---

// Basis eines Faktors zum Zusammenfassen (eine Zahl gehört dazu, wenn es Potenzen mit ihr als Basis gibt)
function groupKey(a: PNode, intBases: ReadonlySet<string>): string | null {
  if (a.kind === 'pow') return baseKey(a.base)
  if (a.kind === 'num' && intBases.has(`I:${a.value}`)) return `I:${a.value}`
  return null
}

const atomExp = (a: PNode): Exp => (a.kind === 'pow' ? a.exp : ONE_EXP)
const atomBase = (a: PNode): PBase => (a.kind === 'pow' ? a.base : intBase((a as Extract<PNode, { kind: 'num' }>).value))

function groupLatex(top: readonly PNode[], bottom: readonly PNode[]): string {
  const join = (list: readonly PNode[]) => (list.length === 0 ? '1' : list.map(nodeLatex).join(' \\cdot '))
  return bottom.length === 0 ? join(top) : `\\frac{${join(top)}}{${join(bottom)}}`
}

// Faktoren einer Basis durch einen ersetzen (oben an der ersten Stelle; stehen alle unten, dann unten)
function replaceGroup(f: Flat, key: string, intBases: ReadonlySet<string>, replacement: PNode, side: 'num' | 'den'): Flat {
  const strip = (list: readonly PNode[], put: boolean) => {
    const out: PNode[] = []
    let done = !put
    for (const a of list) {
      if (groupKey(a, intBases) === key) {
        if (!done) {
          out.push(replacement)
          done = true
        }
      } else out.push(a)
    }
    return out
  }
  return { sign: f.sign, num: strip(f.num, side === 'num'), den: strip(f.den, side === 'den') }
}

function combineSteps(start: PNode, firstIndex: number): { steps: PStep[]; flat: Flat; cancelled: string | null } {
  let f = flatten(start)
  // gleiche Klammern (Summen als Basis) oben und unten kürzen
  const cancelled: string[] = []
  const den = [...f.den]
  const top: PNode[] = []
  for (const a of f.num) {
    const i = a.kind === 'pow' && a.base.kind === 'sum' ? den.findIndex((d) => d.kind === 'pow' && baseKey(d.base) === baseKey(a.base) && expEq(d.exp, a.exp)) : -1
    if (i >= 0) {
      cancelled.push(nodeLatex(a))
      den.splice(i, 1)
    } else top.push(a)
  }
  f = { sign: f.sign, num: top, den }
  const intBases = new Set([...f.num, ...f.den].flatMap((a) => (a.kind === 'pow' && a.base.kind === 'int' ? [baseKey(a.base)] : [])))
  const keys: string[] = []
  for (const a of [...f.num, ...f.den]) {
    const key = groupKey(a, intBases)
    if (key && !keys.includes(key)) keys.push(key)
  }
  const steps: PStep[] = []
  const cancelledLatex = cancelled.join(' \\cdot ')
  let note = cancelled.length > 0 ? `Kürze $${cancelledLatex}$ und fasse die Potenzen von` : null
  for (const key of keys) {
    const top = f.num.filter((a) => groupKey(a, intBases) === key)
    const bottom = f.den.filter((a) => groupKey(a, intBases) === key)
    if (top.length + bottom.length < 2) continue
    const base = atomBase([...top, ...bottom][0])
    const m = top.map(atomExp)
    const d = bottom.map(atomExp)
    const side: 'num' | 'den' = top.length > 0 ? 'num' : 'den'
    const exact = side === 'num' ? expSub(expSum(m), expSum(d)) : expSum(d)
    const make = (e: Exp, b: PBase = base) => npow(b, e)
    const before = side === 'den' ? groupLatex(bottom, []) : groupLatex(top, bottom)
    const whole = unflatten(replaceGroup(f, key, intBases, make(exact), side))
    const candidates: { rule: string; e: Exp | null; base?: PBase }[] = []
    const many = side === 'num' ? m : d
    if (many.length >= 2) {
      const product = many.slice(1).reduce<Exp | null>((acc, e) => (acc ? expMul(acc, e) : null), many[0])
      if (product) candidates.push({ rule: 'pot-mal-statt-plus', e: side === 'num' ? expSub(product, expSum(d)) : product })
    }
    if (base.kind === 'int' && base.value > 0n && bottom.length === 0 && top.length >= 2) candidates.push({ rule: 'pot-basen-mal', e: expSum(m), base: intBase(base.value ** BigInt(top.length)) })
    if (top.length === 1 && bottom.length === 1) {
      const q = expDiv(m[0], d[0])
      if (q && isIntExp(q)) candidates.push({ rule: 'pot-geteilt-statt-minus', e: q })
    }
    if (top.length > 0 && bottom.length > 0) {
      candidates.push({ rule: 'pot-nenner-plus', e: expAdd(expSum(m), expSum(d)) })
      candidates.push({ rule: 'pot-falsch-herum', e: expSub(expSum(d), expSum(m)) })
    }
    if ([...m, ...d].some((e) => isConstExp(e) && ratSign(e.c) < 0)) {
      const abs = (list: readonly Exp[]) => expSum(list.map(expAbs))
      candidates.push({ rule: 'pot-minus-uebersehen', e: side === 'num' ? expSub(abs(m), abs(d)) : abs(d) })
    }
    if (side === 'num' && d.some((e) => !isConstExp(e) && e.c.n !== 0n)) {
      // nur der Teil mit n abgezogen, die Zahl dahinter mit falschem Vorzeichen (Hochzahlen ohne n richtig abgezogen)
      const wrongSub = d.map((e) => (isConstExp(e) ? e : { c: ratNegOf(e.c), k: e.k }))
      candidates.push({ rule: 'pot-minus-klammer', e: expSub(expSum(m), expSum(wrongSub)) })
    }
    const wrongs: PWrong[] = []
    const seen = new Set([nodeLatex(make(exact))])
    for (const c of candidates) {
      // nur ganze, nicht absurd große Hochzahlen
      if (!c.e || !isIntExp(c.e) || Math.abs(Number(c.e.c.n)) > 30 || Math.abs(Number(c.e.k.n)) > 6) continue
      const node = make(c.e, c.base ?? base)
      const latex = nodeLatex(node)
      if (seen.has(latex)) continue
      const wrongWhole = unflatten(replaceGroup(f, key, intBases, node, side))
      if (sameValue(wrongWhole, whole)) continue
      seen.add(latex)
      wrongs.push({ rule: c.rule, latex, whole: wrongWhole })
    }
    const name = `$${baseLatex(base)}$`
    // Rechnung der Hochzahlen, z. B. 9 - (-1) = 10 bzw. (n + 1) + (2n - 3) - n = 2n - 2
    const term = (e: Exp) => (isConstExp(e) && ratSign(e.c) >= 0 ? expLatex(e) : `(${expLatex(e)})`)
    const calcParts = side === 'num' ? [...m.map((e, i) => (i === 0 ? expLatex(e) : `+ ${term(e)}`)), ...d.map((e) => `- ${term(e)}`)] : d.map((e, i) => (i === 0 ? expLatex(e) : `+ ${term(e)}`))
    const calc = `${calcParts.join(' ')} = ${expLatex(exact)}`
    const full =nodeLatex(unflatten({ sign: f.sign, num: [...f.num, ...cancelledAtoms(start, cancelled)], den: [...f.den, ...cancelledAtoms(start, cancelled)] }))
    steps.push({
      id: `zusammen-${firstIndex + steps.length}`,
      kind: 'zusammenfassen',
      title: note ? 'Kürzen und zusammenfassen' : `Potenzen von ${name}`,
      question: note
        ? `${note} ${name} zusammen: $${full}$`
        : `Fasse die Potenzen von ${name}${side === 'den' ? ' im Nenner' : ''} zu einer Potenz zusammen: $${before}$`,
      before: note ? full : before,
      correct: note ? nodeLatex(whole) : nodeLatex(make(exact)),
      wrongs: note ? wrongs.map((w) => ({ ...w, latex: nodeLatex(w.whole) })) : wrongs,
      whole,
      calc,
      ...(note ? { wholeAnswer: true } : {}),
    })
    note = null
    f = flatten(whole)
  }
  return { steps, flat: f, cancelled: note ? cancelledLatex : null }
}

function cancelledAtoms(start: PNode, latexes: readonly string[]): PNode[] {
  return flatten(start).num.filter((a) => latexes.includes(nodeLatex(a)))
}

// --- 5. Ergebnis ---

// Endform wie finalNode, mit Abwandlungen für die typischen Fehler: coefDown nimmt die Zahl mit in den Nenner, keepMinus lässt
// das Minus der Hochzahl im Nenner stehen (nur Buchstaben und Klammern)
function buildFinal(value: Mono, opts: { readonly coefDown?: boolean; readonly keepMinus?: boolean } = {}): PNode {
  const sign = ratSign(value.coef) < 0 ? -1 : 1
  const top: PNode[] = []
  const bottom: PNode[] = []
  const p = value.coef.n < 0n ? -value.coef.n : value.coef.n
  const d = value.coef.d * (opts.coefDown ? p : 1n)
  if (p !== 1n && !opts.coefDown) top.push(nnum(p))
  if (d !== 1n) bottom.push(nnum(d))
  for (const { base, exp } of value.powers.values()) {
    if (isZeroExp(exp)) continue
    if (isNegativeExp(exp)) bottom.push(npow(base, opts.keepMinus && base.kind !== 'int' ? exp : expNeg(exp)))
    else top.push(npow(base, exp))
  }
  return unflatten({ sign, num: top, den: bottom })
}

function valueOrNull(n: PNode): Mono | null {
  try {
    return valueOf(n)
  } catch {
    return null
  }
}

const isNegPow = (a: PNode): a is Extract<PNode, { kind: 'pow' }> => a.kind === 'pow' && isNegativeExp(a.exp)

function finalWrongs(f: Flat, result: PNode, signTrap: boolean): PWrong[] {
  const out: PWrong[] = []
  const push = (rule: string, node: PNode | null) => {
    if (node) out.push({ rule, latex: nodeLatex(node), whole: node })
  }
  const finalOf = (g: Flat): PNode | null => {
    const v = valueOrNull(unflatten(g))
    return v ? finalNode(v) : null
  }
  const atoms = [...f.num, ...f.den]
  const value = valueOrNull(unflatten(f))
  // negative Hochzahl als Minus gelesen: die Potenz bleibt, wo sie ist, mit positiver Hochzahl, das Vorzeichen dreht sich
  if (atoms.some(isNegPow)) {
    let sign = f.sign
    const flip = (a: PNode): PNode => {
      if (!isNegPow(a)) return a
      sign = (-sign) as 1 | -1
      return npow(a.base, expNeg(a.exp))
    }
    const num = f.num.map(flip)
    const den = f.den.map(flip)
    push('pot-negativ-minus', finalOf({ sign, num, den }))
  }
  const letterDown = f.num.some((a) => isNegPow(a) && a.base.kind !== 'int')
  // die Zahl davor mit in den Nenner genommen
  if (value && letterDown && value.coef.n !== 1n && value.coef.n !== -1n) push('pot-negativ-zahl', buildFinal(value, { coefDown: true }))
  // in den Nenner, aber das Minus behalten
  if (value && letterDown) push('pot-negativ-bleibt', buildFinal(value, { keepMinus: true }))
  // Hochzahl 0
  if (atoms.some((a) => a.kind === 'pow' && isZeroExp(a.exp))) {
    push('pot-null-null', nnum(0))
    push('pot-null-basis', finalOf(mapFlat(f, (a) => (a.kind === 'pow' && isZeroExp(a.exp) ? npow(a.base, ONE_EXP) : a))))
  }
  // Basis mal Hochzahl bei Zahlen: bⁿ als b · n, b⁻ⁿ als 1/(b · n)
  const timesable = (a: PNode): a is Extract<PNode, { kind: 'pow' }> =>
    a.kind === 'pow' && a.base.kind === 'int' && isConstExp(a.exp) && a.exp.c.d === 1n && !isZeroExp(a.exp) && !isOneExp(a.exp)
  if (atoms.some(timesable)) {
    const into = { num: [] as PNode[], den: [] as PNode[] }
    let sign = f.sign
    for (const side of ['num', 'den'] as const) {
      for (const a of f[side]) {
        if (!timesable(a)) {
          into[side].push(a)
          continue
        }
        const k = a.exp.c.n
        const product = (a.base as Extract<PBase, { kind: 'int' }>).value * (k < 0n ? -k : k)
        if (product < 0n) sign = (-sign) as 1 | -1
        const target = (k < 0n) === (side === 'num') ? 'den' : 'num'
        into[target].push(nnum(product < 0n ? -product : product))
      }
    }
    push('pot-mal-hoch', finalOf({ sign, num: into.num, den: into.den }))
    // einen Faktor zu wenig gezählt: bᵏ als bᵏ⁻¹ (bei negativer Hochzahl im Nenner ebenso)
    const fewer = (a: PNode): PNode => {
      if (!timesable(a) || Math.abs(Number(a.exp.c.n)) < 2) return a
      const k = a.exp.c.n
      return npow(a.base, { c: rat(k > 0n ? k - 1n : k + 1n), k: rat(0) })
    }
    push('pot-verzaehlt', finalOf(mapFlat(f, fewer)))
  }
  // −aⁿ mit (−a)ⁿ verwechselt: das Vorzeichen des Ergebnisses dreht sich
  if (signTrap) push('pot-vorzeichen-basis', result.kind === 'neg' ? result.arg : nneg(result))
  return out
}

// Frage des Ergebnis-Schritts: was noch zu tun ist
function finalQuestion(f: Flat, cancelled: string | null): string {
  const atoms = [...f.num, ...f.den]
  const shown = nodeLatex(unflatten(f))
  const letters = atoms.some((a) => a.kind === 'pow' && (a.base.kind !== 'int' || !isConstExp(a.exp)))
  if (!letters && !cancelled) return `Rechne aus: $${shown}$`
  const todo: string[] = []
  if (cancelled) todo.push(`kürze $${cancelled}$`)
  // Zahlen: mehr als eine, oder eine Zahl als Potenz
  const plain = atoms.filter((a) => a.kind === 'num').length
  const powered = atoms.some((a) => a.kind === 'pow' && a.base.kind === 'int' && isConstExp(a.exp) && !isOneExp(a.exp))
  if (plain >= 2 || powered) todo.push('rechne die Zahlen aus')
  if (atoms.some((a) => a.kind === 'pow' && isZeroExp(a.exp))) todo.push('denk an die Hochzahl $0$')
  if (atoms.some(isNegPow)) todo.push('schreibe ohne negative Hochzahlen')
  const text = todo.length === 0 ? 'Schreibe das Ergebnis' : todo.join(', ').replace(/^./, (c) => c.toUpperCase())
  return `${text}: $${shown}$`
}

// Steht ein Minus vor einer Potenz mit gerader Hochzahl oder eine negative Zahl als Basis?
function hasSignTrap(n: PNode): boolean {
  switch (n.kind) {
    case 'pow':
      return n.base.kind === 'int' && n.base.value < 0n && !isOneExp(n.exp)
    case 'neg':
      return (n.arg.kind === 'pow' && n.arg.base.kind === 'int' && isConstExp(n.arg.exp) && n.arg.exp.c.n % 2n === 0n) || hasSignTrap(n.arg)
    case 'prod':
      return n.factors.some(hasSignTrap)
    case 'frac':
      return hasSignTrap(n.num) || hasSignTrap(n.den)
    case 'paren':
      return hasSignTrap(n.inner)
    default:
      return false
  }
}

// --- Ganzer Rechenweg ---

export function solvePower(root: PNode): PowerSolution {
  const steps: PStep[] = []
  let cur = root
  // 1. Ausklammern
  if (cur.kind === 'frac' && (cur.num.kind === 'sum' || cur.den.kind === 'sum')) {
    let top = cur.num
    let bottom = cur.den
    for (const side of ['num', 'den'] as const) {
      const s = side === 'num' ? top : bottom
      if (s.kind !== 'sum') continue
      const fac = factorSum(s)
      if (!fac) throw new Error('Summe lässt sich nicht ausklammern')
      const rebuild = (part: PNode) => (side === 'num' ? nfrac(part, bottom) : nfrac(top, part))
      const whole = rebuild(fac.factored)
      steps.push({
        id: `ausklammern-${side}`,
        kind: 'ausklammern',
        title: side === 'num' ? 'Im Zähler ausklammern' : 'Im Nenner ausklammern',
        question: `Klammere im ${side === 'num' ? 'Zähler' : 'Nenner'} die Potenz mit der kleinsten Hochzahl aus: $${nodeLatex(s)}$`,
        before: nodeLatex(s),
        correct: fac.local,
        ...(fac.extra && fac.extra !== fac.local ? { extra: fac.extra } : {}),
        wrongs: fac.wrongs.filter((w) => w.local !== fac.local).map((w) => ({ rule: w.rule, latex: w.local, whole: rebuild(w.node) })),
        whole,
      })
      if (side === 'num') top = fac.factored
      else bottom = fac.factored
    }
    cur = nfrac(top, bottom)
  }
  // 2. Klammern
  while (hasParen(cur)) {
    const step = bracketStep(cur, steps.length + 1)
    if (!step) break
    steps.push(step)
    cur = step.whole
  }
  cur = tidyDeep(cur)
  // 3. Zahlen als Potenzen derselben Primzahl
  const based = baseStep(cur, steps.length + 1)
  if (based) {
    steps.push(based)
    cur = based.whole
  }
  // 4. Zusammenfassen
  const combined = combineSteps(cur, steps.length + 1)
  steps.push(...combined.steps)
  const flat = combined.flat
  const before = unflatten(flat)
  // 5. Ergebnis
  const result = finalNode(valueOf(before))
  const needsFinal = nodeLatex(before) !== nodeLatex(result) || combined.cancelled !== null
  if (needsFinal) {
    const wrongs: PWrong[] = []
    const seen = new Set([nodeLatex(result)])
    for (const w of finalWrongs(flat, result, hasSignTrap(root))) {
      if (seen.has(w.latex) || sameValue(w.whole, result)) continue
      seen.add(w.latex)
      wrongs.push(w)
    }
    const shown = combined.cancelled ? cur : before
    steps.push({
      id: 'ergebnis',
      kind: 'ergebnis',
      title: 'Ergebnis',
      question: finalQuestion(flatten(shown), combined.cancelled),
      before: nodeLatex(shown),
      correct: nodeLatex(result),
      wrongs,
      whole: result,
    })
  }
  return { steps, result, combineStart: cur }
}

