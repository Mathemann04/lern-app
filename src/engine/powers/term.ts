import { toLatex } from '../expr/print.ts'
import { type Expr, div, mul, neg, num, pow, variable } from '../expr/types.ts'
import { type Rational, ONE, isOne, rat, ratDiv, ratMul, ratNeg, ratPowInt, ratSign } from '../rational.ts'
import { type Exp, ONE_EXP, expExpr, expLatex, expMul, expScale, isConstExp, isNegativeExp, isOneExp, isZeroExp } from './exponent.ts'

// Potenzterme (M13 Schritt 5c-2a, Potenzgesetze): die Aufgabe so, wie sie dasteht (Klammern, Bruch, Zahlen als Potenzen), und
// ihr exakter Wert als Produkt aus einer Zahl und Potenzen mit verschiedenen Basen (Mono). Alles ist malgenommen oder
// geteilt; Summen gibt es nur im Zähler oder Nenner der Aufgaben zum Ausklammern (Stufe 4 und 5, solve.ts).

// Basis einer Potenz: Buchstabe (positiv), ganze Zahl (≥ 2, oder negativ und dann in Klammern geschrieben) oder eine Summe
// wie x + 1 bzw. x² − 1 (in Klammern; entsteht beim Ausklammern)
export type PBase =
  | { readonly kind: 'letter'; readonly name: string }
  | { readonly kind: 'int'; readonly value: bigint }
  | { readonly kind: 'sum'; readonly expr: Expr }

export type PNode =
  // natürliche Zahl als Faktor (ohne Hochzahl)
  | { readonly kind: 'num'; readonly value: bigint }
  // Potenz; mit der Hochzahl 1 steht nur die Basis da
  | { readonly kind: 'pow'; readonly base: PBase; readonly exp: Exp }
  | { readonly kind: 'prod'; readonly factors: readonly PNode[] }
  | { readonly kind: 'frac'; readonly num: PNode; readonly den: PNode }
  // Klammer mit Hochzahl, z. B. (2a³b⁻²)³ oder (a²/b)⁻²
  | { readonly kind: 'paren'; readonly inner: PNode; readonly exp: Exp }
  // Minus davor, z. B. −3⁴ (die Hochzahl gehört nur zur 3)
  | { readonly kind: 'neg'; readonly arg: PNode }
  // Summe (nur Ausklammern): Summanden mit Vorzeichen
  | { readonly kind: 'sum'; readonly terms: readonly PTerm[] }

export type PTerm = { readonly sign: 1 | -1; readonly node: PNode }

// --- Bauhelfer ---

export const letter = (name: string): PBase => ({ kind: 'letter', name })
export const intBase = (value: number | bigint): PBase => ({ kind: 'int', value: BigInt(value) })
export const sumBase = (expr: Expr): PBase => ({ kind: 'sum', expr })
export const nnum = (value: number | bigint): PNode => ({ kind: 'num', value: BigInt(value) })
export const npow = (base: PBase, exp: Exp = ONE_EXP): PNode => ({ kind: 'pow', base, exp })
export const nprod = (...factors: PNode[]): PNode => (factors.length === 1 ? factors[0] : { kind: 'prod', factors })
export const nfrac = (numerator: PNode, denominator: PNode): PNode => ({ kind: 'frac', num: numerator, den: denominator })
export const nparen = (inner: PNode, exp: Exp): PNode => ({ kind: 'paren', inner, exp })
export const nneg = (arg: PNode): PNode => ({ kind: 'neg', arg })
export const nsum = (...terms: PTerm[]): PNode => ({ kind: 'sum', terms })

export const baseKey = (b: PBase): string => (b.kind === 'letter' ? `L:${b.name}` : b.kind === 'int' ? `I:${b.value}` : `S:${toLatex(b.expr)}`)
export const sameBase = (a: PBase, b: PBase) => baseKey(a) === baseKey(b)

// --- LaTeX ---

export function baseLatex(b: PBase): string {
  if (b.kind === 'letter') return b.name
  if (b.kind === 'int') return b.value < 0n ? `\\left(${b.value}\\right)` : `${b.value}`
  return `\\left(${toLatex(b.expr)}\\right)`
}

export const powLatex = (b: PBase, e: Exp) => (isOneExp(e) ? baseLatex(b) : `${baseLatex(b)}^{${expLatex(e)}}`)

// Beginnt der Faktor mit einer Ziffer (dann braucht es davor einen Malpunkt)?
function startsWithDigit(n: PNode): boolean {
  switch (n.kind) {
    case 'num':
      return true
    case 'pow':
      return n.base.kind === 'int'
    case 'prod':
      return n.factors.length > 0 && startsWithDigit(n.factors[0])
    case 'paren':
      return false
    default:
      return true
  }
}

export function nodeLatex(n: PNode): string {
  switch (n.kind) {
    case 'num':
      return `${n.value}`
    case 'pow':
      return powLatex(n.base, n.exp)
    case 'prod':
      return n.factors
        .map((f, i) => {
          // Minus vorn ohne Klammer (−3² · 3³), weiter hinten und Summen in Klammern
          const body = f.kind === 'sum' || (f.kind === 'neg' && i > 0) ? `\\left(${nodeLatex(f)}\\right)` : nodeLatex(f)
          if (i === 0) return body
          const prev = n.factors[i - 1]
          const dot = startsWithDigit(f) || f.kind === 'frac' || prev.kind === 'frac' || (prev.kind === 'pow' && prev.base.kind === 'int')
          return `${dot ? ' \\cdot ' : ' '}${body}`
        })
        .join('')
    case 'frac':
      return `\\frac{${nodeLatex(n.num)}}{${nodeLatex(n.den)}}`
    case 'paren':
      return `\\left(${nodeLatex(n.inner)}\\right)^{${expLatex(n.exp)}}`
    case 'neg':
      return `-${nodeLatex(n.arg)}`
    case 'sum':
      return n.terms.map((t, i) => (i === 0 ? (t.sign < 0 ? '-' : '') : t.sign < 0 ? ' - ' : ' + ') + nodeLatex(t.node)).join('')
  }
}

// --- Term für die Gegenprobe (expr/evaluate.ts) ---

function baseExpr(b: PBase): Expr {
  if (b.kind === 'letter') return variable(b.name)
  if (b.kind === 'int') return num(b.value)
  return b.expr
}

export function nodeExpr(n: PNode): Expr {
  switch (n.kind) {
    case 'num':
      return num(n.value)
    case 'pow':
      return isOneExp(n.exp) ? baseExpr(n.base) : pow(baseExpr(n.base), expExpr(n.exp))
    case 'prod':
      return mul(...n.factors.map(nodeExpr))
    case 'frac':
      return div(nodeExpr(n.num), nodeExpr(n.den))
    case 'paren':
      return pow(nodeExpr(n.inner), expExpr(n.exp))
    case 'neg':
      return neg(nodeExpr(n.arg))
    case 'sum': {
      const terms = n.terms.map((t) => (t.sign < 0 ? neg(nodeExpr(t.node)) : nodeExpr(t.node)))
      return terms.length === 1 ? terms[0] : { kind: 'add', terms }
    }
  }
}

// Buchstaben der Aufgabe (ohne n)
export function lettersOf(n: PNode, into: Set<string> = new Set()): Set<string> {
  const fromExpr = (e: Expr) => {
    if (e.kind === 'var') into.add(e.name)
    for (const child of Object.values(e)) if (child && typeof child === 'object' && 'kind' in child) fromExpr(child as Expr)
    if (e.kind === 'add') e.terms.forEach(fromExpr)
    if (e.kind === 'mul') e.factors.forEach(fromExpr)
  }
  switch (n.kind) {
    case 'pow':
      if (n.base.kind === 'letter') into.add(n.base.name)
      if (n.base.kind === 'sum') fromExpr(n.base.expr)
      break
    case 'prod':
      n.factors.forEach((f) => lettersOf(f, into))
      break
    case 'frac':
      lettersOf(n.num, into)
      lettersOf(n.den, into)
      break
    case 'paren':
    case 'neg':
      lettersOf(n.kind === 'paren' ? n.inner : n.arg, into)
      break
    case 'sum':
      n.terms.forEach((t) => lettersOf(t.node, into))
      break
  }
  return into
}

// Kommt n in einer Hochzahl vor?
export function usesN(n: PNode): boolean {
  switch (n.kind) {
    case 'num':
      return false
    case 'pow':
      return !isConstExp(n.exp)
    case 'prod':
      return n.factors.some(usesN)
    case 'frac':
      return usesN(n.num) || usesN(n.den)
    case 'paren':
      return !isConstExp(n.exp) || usesN(n.inner)
    case 'neg':
      return usesN(n.arg)
    case 'sum':
      return n.terms.some((t) => usesN(t.node))
  }
}

// --- Flach: Vorzeichen, Faktoren im Zähler und im Nenner ---

// Faktoren sind Zahlen, Potenzen und Klammern mit Hochzahl (die noch nicht aufgelöst sind) bzw. Summen
export type Flat = { readonly sign: 1 | -1; readonly num: readonly PNode[]; readonly den: readonly PNode[] }

export function flatten(n: PNode): Flat {
  switch (n.kind) {
    case 'prod': {
      const parts = n.factors.map(flatten)
      return {
        sign: parts.reduce((s, p) => (s * p.sign) as 1 | -1, 1 as 1 | -1),
        num: parts.flatMap((p) => p.num),
        den: parts.flatMap((p) => p.den),
      }
    }
    case 'frac': {
      const top = flatten(n.num)
      const bottom = flatten(n.den)
      return { sign: (top.sign * bottom.sign) as 1 | -1, num: [...top.num, ...bottom.den], den: [...top.den, ...bottom.num] }
    }
    case 'neg': {
      const inner = flatten(n.arg)
      return { ...inner, sign: (-inner.sign) as 1 | -1 }
    }
    case 'num':
      return { sign: 1, num: n.value === 1n ? [] : [n], den: [] }
    default:
      return { sign: 1, num: [n], den: [] }
  }
}

// Zahlen vorn, dann die übrigen Faktoren in ihrer Reihenfolge
const ordered = (list: readonly PNode[]) => [...list.filter((f) => f.kind === 'num'), ...list.filter((f) => f.kind !== 'num')]

export function unflatten(f: Flat): PNode {
  const top = ordered(f.num)
  const bottom = ordered(f.den)
  const numerator = top.length === 0 ? nnum(1) : nprod(...top)
  const body = bottom.length === 0 ? numerator : nfrac(numerator, nprod(...bottom))
  return f.sign < 0 ? nneg(body) : body
}

// Ganzer Term auf einen Bruchstrich gebracht (Klammern bleiben als Faktoren)
export const tidy = (n: PNode): PNode => unflatten(flatten(n))

// --- Wert: Zahl mal Potenzen verschiedener Basen ---

// Zahlen mit n in der Hochzahl stehen als Potenzen ihrer Primfaktoren da (2ⁿ · 4ⁿ = 2³ⁿ), Zahlen mit fester Hochzahl in coef
export type Mono = { readonly coef: Rational; readonly powers: ReadonlyMap<string, { readonly base: PBase; readonly exp: Exp }> }

const SMALL_PRIMES = [2n, 3n, 5n, 7n, 11n, 13n]

// Primfaktoren einer natürlichen Zahl (nur kleine Primzahlen; sonst die Zahl selbst)
export function primeFactors(v: bigint): Array<[bigint, number]> {
  const out: Array<[bigint, number]> = []
  let rest = v
  for (const p of SMALL_PRIMES) {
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

function addPower(map: Map<string, { base: PBase; exp: Exp }>, base: PBase, e: Exp) {
  const key = baseKey(base)
  const old = map.get(key)
  map.set(key, { base, exp: old ? { c: ratAddOf(old.exp.c, e.c), k: ratAddOf(old.exp.k, e.k) } : e })
}
const ratAddOf = (a: Rational, b: Rational) => rat(a.n * b.d + b.n * a.d, a.d * b.d)

function cleaned(map: Map<string, { base: PBase; exp: Exp }>): Mono['powers'] {
  for (const [key, p] of map) if (isZeroExp(p.exp)) map.delete(key)
  return map
}

// Zahl mit Hochzahl e (n in e: als Primfaktoren in die Potenzen)
function numberPower(coef: Rational, powers: Map<string, { base: PBase; exp: Exp }>, value: Rational, e: Exp): Rational {
  if (isConstExp(e)) {
    const r = ratPowInt(value, e.c.n)
    if (!r || e.c.d !== 1n) throw new Error(`Zahl ${value.n}/${value.d} hoch ${expLatex(e)} ist nicht ganz`)
    return ratMul(coef, r)
  }
  if (ratSign(value) <= 0) throw new Error('n in der Hochzahl nur bei positiver Basis')
  for (const [p, k] of primeFactors(value.n)) addPower(powers, intBase(p), expScale(e, rat(k)))
  for (const [p, k] of primeFactors(value.d)) addPower(powers, intBase(p), expScale(e, rat(-k)))
  return coef
}

export function valueOf(n: PNode): Mono {
  switch (n.kind) {
    case 'num':
      return { coef: rat(n.value), powers: new Map() }
    case 'pow': {
      const powers = new Map<string, { base: PBase; exp: Exp }>()
      if (n.base.kind === 'int') {
        const coef = numberPower(ONE, powers, rat(n.base.value), n.exp)
        return { coef, powers: cleaned(powers) }
      }
      addPower(powers, n.base, n.exp)
      return { coef: ONE, powers: cleaned(powers) }
    }
    case 'prod':
      return n.factors.map(valueOf).reduce(monoMul, { coef: ONE, powers: new Map() })
    case 'frac':
      return monoMul(valueOf(n.num), monoInv(valueOf(n.den)))
    case 'paren':
      return monoPow(valueOf(n.inner), n.exp)
    case 'neg': {
      const v = valueOf(n.arg)
      return { coef: ratNeg(v.coef), powers: v.powers }
    }
    case 'sum':
      throw new Error('Summen haben keinen Wert als Produkt')
  }
}

export function monoMul(a: Mono, b: Mono): Mono {
  const powers = new Map(a.powers)
  for (const p of b.powers.values()) addPower(powers, p.base, p.exp)
  return { coef: ratMul(a.coef, b.coef), powers: cleaned(powers) }
}

export function monoInv(a: Mono): Mono {
  const powers = new Map<string, { base: PBase; exp: Exp }>()
  for (const [key, p] of a.powers) powers.set(key, { base: p.base, exp: { c: ratNeg(p.exp.c), k: ratNeg(p.exp.k) } })
  return { coef: ratDiv(ONE, a.coef), powers }
}

export function monoPow(a: Mono, e: Exp): Mono {
  const powers = new Map<string, { base: PBase; exp: Exp }>()
  for (const p of a.powers.values()) {
    const scaled = expMul(p.exp, e)
    if (!scaled) throw new Error('n mal n in der Hochzahl')
    addPower(powers, p.base, scaled)
  }
  let coef: Rational = ONE
  if (isConstExp(e)) {
    const r = ratPowInt(a.coef, e.c.n)
    if (!r || e.c.d !== 1n) throw new Error('Zahl hoch Bruch')
    coef = r
  } else {
    if (ratSign(a.coef) < 0) throw new Error('n in der Hochzahl nur bei positiver Zahl')
    coef = numberPower(ONE, powers, a.coef, e)
  }
  return { coef, powers: cleaned(powers) }
}

export function monoEquals(a: Mono, b: Mono): boolean {
  if (a.coef.n !== b.coef.n || a.coef.d !== b.coef.d || a.powers.size !== b.powers.size) return false
  for (const [key, p] of a.powers) {
    const q = b.powers.get(key)
    if (!q || q.exp.c.n !== p.exp.c.n || q.exp.c.d !== p.exp.c.d || q.exp.k.n !== p.exp.k.n || q.exp.k.d !== p.exp.k.d) return false
  }
  return true
}

// Endform: Zahl gekürzt, jede Basis einmal, Potenzen mit negativer Hochzahl im Nenner, Hochzahl 0 fällt weg
export function finalNode(m: Mono): PNode {
  const sign = ratSign(m.coef) < 0 ? -1 : 1
  const top: PNode[] = []
  const bottom: PNode[] = []
  let p = sign < 0 ? -m.coef.n : m.coef.n
  let d = m.coef.d
  // Primfaktoren der Zahl, die zu einer Potenz wie 3ⁿ gehören, in deren Hochzahl: 4 · 3ⁿ⁻¹ / 3 = 4 · 3ⁿ⁻²
  const powers = new Map(m.powers)
  for (const [key, power] of powers) {
    if (power.base.kind !== 'int' || isConstExp(power.exp)) continue
    const prime = power.base.value
    let shift = 0n
    while (p % prime === 0n) {
      p /= prime
      shift++
    }
    while (d % prime === 0n) {
      d /= prime
      shift--
    }
    if (shift !== 0n) powers.set(key, { base: power.base, exp: { c: rat(power.exp.c.n + shift * power.exp.c.d, power.exp.c.d), k: power.exp.k } })
  }
  if (p !== 1n) top.push(nnum(p))
  if (d !== 1n) bottom.push(nnum(d))
  for (const { base, exp } of powers.values()) {
    if (isZeroExp(exp)) continue
    if (isNegativeExp(exp)) bottom.push(npow(base, { c: ratNeg(exp.c), k: ratNeg(exp.k) }))
    else top.push(npow(base, exp))
  }
  return unflatten({ sign, num: top, den: bottom })
}

export const isOneMono = (m: Mono) => isOne(m.coef) && m.powers.size === 0
