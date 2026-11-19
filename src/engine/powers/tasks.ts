import { type Expr, add, mul, num, variable } from '../expr/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { ratSign } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { type Exp, ONE_EXP, ex } from './exponent.ts'
import { type PowerSolution, type PStep, type PWrong, solvePower } from './solve.ts'
import {
  type PBase,
  type PNode,
  intBase,
  letter,
  lettersOf,
  nfrac,
  nneg,
  nnum,
  nodeLatex,
  nparen,
  npow,
  nprod,
  nsum,
  flatten,
  sumBase,
  unflatten,
  usesN,
  valueOf,
} from './term.ts'

// Aufgaben zu den Potenzgesetzen (M13 Schritt 5c-2a), je Stufe ein Baukasten (Abwechslung wie in docs/PLAN-M2b.md):
// 1 Zahlen: Potenzen einer Zahl malnehmen und teilen, Zahlen als Potenzen derselben Basis (4³ : 2⁵), gleiche Hochzahl
//   (2³ · 5³), negative Basen und Minus davor, Hochzahl 0
// 2 Produkte: Buchstaben mit Zahlen, negative Hochzahlen, eine Klammer mit Hochzahl
// 3 Summen: n in der Hochzahl, Summen wie (x + 1) als Basis, Brüche in der Klammer
// 4 Zerlegen: gleiche Potenz in Summen ausklammern, dann kürzen
// 5 Profi: Klammern in Klammern, Zahlen, n und Ausklammern zusammen
// Jede Aufgabe wird geprüft (Rechenweg mit mindestens zwei Schritten, je Schritt mindestens zwei falsche Antworten,
// handliche Zahlen und Längen); sonst baut der Zufall eine neue.

export type PowerFamily = 'zahlen' | 'umschreiben' | 'hochzahl' | 'vorzeichen' | 'produkte' | 'n' | 'summenbasis' | 'bruchklammer' | 'ausklammern' | 'profi'

export type PowerTask = {
  readonly level: Level
  readonly family: PowerFamily
  readonly root: PNode
  readonly latex: string
  readonly solution: PowerSolution
  readonly letters: readonly string[]
  readonly withN: boolean
}

const LETTERS = ['a', 'b', 'c', 'x', 'y', 'z', 'p', 'q', 'r', 's', 'u', 'v', 'w', 't']

// --- kleine Helfer ---

// Hochzahl ohne n, nie 1 (sonst steht nur die Basis da) außer mit plain
const intExp = (rng: Rng, min: number, max: number, plainShare = 0): Exp => (rng.chance(plainShare) ? ONE_EXP : ex(pickExcept(rng, min, max, [0, 1])))

function pickExcept(rng: Rng, min: number, max: number, except: readonly number[]): number {
  for (;;) {
    const v = rng.int(min, max)
    if (!except.includes(v)) return v
  }
}

const distinctLetters = (rng: Rng, count: number) => rng.shuffle(LETTERS).slice(0, count)

// Faktoren auf Zähler und Nenner verteilen und als Bruch, Produkt oder Produkt zweier Brüche schreiben
function arrange(rng: Rng, top: PNode[], bottom: PNode[], allowTwoFracs = true): PNode {
  if (bottom.length === 0) return nprod(...top)
  if (allowTwoFracs && top.length >= 2 && bottom.length >= 2 && rng.chance(0.25)) {
    const a = rng.int(1, top.length - 1)
    const b = rng.int(1, bottom.length - 1)
    return nprod(nfrac(nprod(...top.slice(0, a)), nprod(...bottom.slice(0, b))), nfrac(nprod(...top.slice(a)), nprod(...bottom.slice(b))))
  }
  return nfrac(top.length === 0 ? nnum(1) : nprod(...top), nprod(...bottom))
}

// --- Stufe 1: Zahlen ---

const SAME_BASES = [2, 2, 2, 3, 3, 5, 10] as const

function sameNumberBase(rng: Rng): PNode {
  const b = rng.pick(SAME_BASES)
  const count = rng.pick([2, 3, 3, 3, 3, 4, 4, 4])
  // Ziel-Hochzahl des Ergebnisses, damit die Zahlen handlich bleiben; die letzte Potenz gleicht aus
  const target = pickExcept(rng, b === 2 ? -5 : -3, b === 2 ? 5 : 3, [0])
  const atoms: { node: PNode; down: boolean }[] = []
  let total = 0
  for (let i = 0; i < count - 1; i++) {
    const down = i > 0 && rng.chance(0.45)
    // manchmal eine Potenz in der Klammer
    if (i > 0 && rng.chance(0.35)) {
      const inner = pickExcept(rng, -3, 4, [0, 1])
      const outer = pickExcept(rng, -3, 3, [0, 1])
      atoms.push({ node: nparen(npow(intBase(b), ex(inner)), ex(outer)), down })
      total += (down ? -1 : 1) * inner * outer
    } else {
      const e = rng.chance(0.1) ? 1 : pickExcept(rng, -6, 7, [0, 1])
      atoms.push({ node: e === 1 ? nnum(b) : npow(intBase(b), ex(e)), down })
      total += (down ? -1 : 1) * e
    }
  }
  const down = rng.chance(0.4)
  const last = (down ? -1 : 1) * (target - total)
  if (Math.abs(last) > 9) return npow(intBase(b), ex(99))
  atoms.push({ node: last === 1 ? nnum(b) : npow(intBase(b), ex(last)), down })
  if (rng.chance(0.2)) atoms.push({ node: npow(intBase(rng.pick([3, 5, 7, 9])), ex(0)), down: rng.chance(0.3) })
  const top = atoms.filter((a) => !a.down).map((a) => a.node)
  return arrange(rng, top.length > 0 ? rng.shuffle(top) : top, atoms.filter((a) => a.down).map((a) => a.node), false)
}

const FAMILIES_OF: Record<number, readonly number[]> = { 2: [2, 4, 8, 16, 32], 3: [3, 9, 27, 81], 5: [5, 25, 125] }

function mixedNumberBase(rng: Rng): PNode {
  const p = rng.pick([2, 2, 3, 5])
  const family = FAMILIES_OF[p]
  const count = rng.pick([2, 3, 3, 3, 4, 4])
  const atoms: { node: PNode; down: boolean }[] = []
  const bases = new Set<number>()
  for (let i = 0; i < count; i++) {
    // mindestens zwei verschiedene Basen, die erste eine höhere Potenz
    const b = i === 0 ? rng.pick(family.slice(1)) : rng.pick(family.filter((v) => i < count - 1 || !bases.has(v) || bases.size > 1))
    bases.add(b)
    // höchstens eine Zahl ohne Hochzahl
    const plain = i > 0 && !atoms.some((a) => a.node.kind === 'num') && rng.chance(0.2)
    const node = plain ? nnum(rng.pick(family.slice(1))) : i > 0 && rng.chance(0.2) ? nparen(npow(intBase(b), intExp(rng, -3, 3)), ex(pickExcept(rng, -2, 3, [0, 1]))) : npow(intBase(b), intExp(rng, -4, 4))
    atoms.push({ node, down: i > 0 && rng.chance(0.5) })
  }
  return arrange(rng, rng.shuffle(atoms.filter((a) => !a.down).map((a) => a.node)), rng.shuffle(atoms.filter((a) => a.down).map((a) => a.node)), false)
}

// Gleiche Hochzahl: a^k · b^k = (ab)^k bzw. a^k / b^k = (a/b)^k, manchmal mit einer Potenz der neuen Basis dazu
const SAME_EXP_PAIRS: readonly (readonly [number, number, 'mul' | 'div'])[] = [
  [2, 5, 'mul'],
  [5, 2, 'mul'],
  [4, 25, 'mul'],
  [2, 3, 'mul'],
  [20, 5, 'mul'],
  [4, 5, 'mul'],
  [6, 3, 'div'],
  [10, 5, 'div'],
  [12, 4, 'div'],
  [15, 5, 'div'],
  [6, 2, 'div'],
  [20, 2, 'div'],
  [25, 5, 'div'],
  [9, 3, 'div'],
  [8, 2, 'div'],
] as const

function sameExponentTask(rng: Rng): { root: PNode; solution: PowerSolution } {
  const [a, b, op] = rng.pick(SAME_EXP_PAIRS)
  const c = op === 'mul' ? a * b : a / b
  const k = rng.pick([-3, -2, 2, 3, 4, -1].filter((e) => c ** Math.abs(e) <= 10_000))
  const extra = rng.pick(['ohne', 'mal', 'mal', 'mal', 'durch', 'durch', 'durch'] as const)
  // Hochzahl der dritten Potenz so, dass das Ergebnis handlich bleibt (c^E mit |E| ≤ 3) und sie nicht 0 oder 1 ist
  const jOf = (target: number) => (extra === 'mal' ? target - k : k - target)
  const targets = [-2, -1, 1, 2, 3].filter((e) => c ** Math.abs(e) <= 1000 && e !== k && jOf(e) !== 0 && jOf(e) !== 1)
  const j = targets.length > 0 ? jOf(rng.pick(targets)) : 0
  const pa = npow(intBase(a), ex(k))
  const pb = npow(intBase(b), ex(k))
  const pc = npow(intBase(c), ex(j))
  const useExtra = extra !== 'ohne' && j !== 0 && j !== 1
  const root = !useExtra
    ? op === 'mul'
      ? nprod(pa, pb)
      : nfrac(pa, pb)
    : op === 'mul'
      ? extra === 'mal'
        ? rng.chance(0.5) ? nprod(pa, pb, pc) : nprod(pc, pa, pb)
        : nfrac(nprod(pa, pb), pc)
      : extra === 'mal'
        ? rng.chance(0.5) ? nprod(nfrac(pa, pb), pc) : nprod(pc, nfrac(pa, pb))
        : nfrac(pa, nprod(pb, pc))
  const pair = op === 'mul' ? nprod(pa, pb) : nfrac(pa, pb)
  const rest = (combined: PNode) => unflatten({ sign: 1, num: [combined, ...(useExtra && extra === 'mal' ? [pc] : [])], den: useExtra && extra === 'durch' ? [pc] : [] })
  const combined = npow(intBase(c), ex(k))
  const whole = rest(combined)
  const wrongs: PWrong[] = []
  const wrong = (rule: string, node: PNode) => {
    if (nodeLatex(node) !== nodeLatex(combined)) wrongs.push({ rule, latex: nodeLatex(node), whole: rest(node) })
  }
  wrong('pot-gleiche-hoch-plus', npow(intBase(c), ex(2 * k)))
  wrong('pot-basen-plus', npow(intBase(op === 'mul' ? a + b : a - b), ex(k)))
  const first: PStep = {
    id: 'hochzahl-1',
    kind: 'hochzahl',
    title: 'Gleiche Hochzahl',
    question: `Diese Potenzen haben dieselbe Hochzahl. Fasse sie zu einer Potenz zusammen: $${nodeLatex(pair)}$`,
    before: nodeLatex(pair),
    correct: nodeLatex(combined),
    wrongs,
    whole,
  }
  const later = solvePower(whole)
  return { root, solution: { steps: [first, ...later.steps], result: later.result, combineStart: later.combineStart } }
}

function signTask(rng: Rng): PNode {
  const b = rng.pick([2, 2, 3])
  const count = rng.int(2, 4)
  if (rng.chance(0.5)) {
    // negative Basis in Klammern, manchmal mit einer Potenz der positiven Zahl
    const atoms = Array.from({ length: count }, (_, i) => ({ node: npow(intBase(-b), ex(pickExcept(rng, -3, 6, [0, 1]))), down: i > 0 && rng.chance(0.5) }))
    return arrange(rng, atoms.filter((a) => !a.down).map((a) => a.node), atoms.filter((a) => a.down).map((a) => a.node), false)
  }
  // Minus vor einer Potenz mit gerader Hochzahl, dazu weitere Potenzen derselben Zahl
  const lead = nneg(npow(intBase(b), ex(rng.pick([2, 4]))))
  const atoms = Array.from({ length: count - 1 }, () => ({ node: rng.chance(0.2) ? nparen(npow(intBase(b), intExp(rng, -2, 3)), ex(pickExcept(rng, -2, 2, [0, 1]))) : npow(intBase(b), intExp(rng, -5, 4)), down: rng.chance(0.5) }))
  const top = atoms.filter((a) => !a.down).map((a) => a.node)
  const bottom = atoms.filter((a) => a.down).map((a) => a.node)
  return bottom.length === 0 ? nprod(lead, ...top) : nfrac(nprod(lead, ...top), nprod(...bottom))
}

// --- Stufe 2: Buchstaben in Produkten ---

function letterMonomial(rng: Rng, names: readonly string[], coef: number | null, minE = -5, maxE = 5): PNode[] {
  const out: PNode[] = []
  if (coef !== null && coef !== 1) out.push(nnum(coef))
  for (const name of names) out.push(npow(letter(name), intExp(rng, minE, maxE, 0.25)))
  return out
}

const COEFS = [2, 3, 4, 5, 6, 8, 9, 10, 12, 15]

function productsTask(rng: Rng): PNode {
  const names = distinctLetters(rng, rng.pick([1, 2, 2, 2, 3]))
  const shape = rng.pick(['bruch', 'bruch', 'produkt', 'klammer', 'klammer', 'zwei'] as const)
  if (shape === 'klammer') {
    const k = rng.pick([2, 3, -1, -2, 2])
    const inner = letterMonomial(rng, names.slice(0, rng.int(1, names.length)), k > 0 && rng.chance(0.6) ? rng.pick([2, 3]) : null, -3, 3)
    const paren = nparen(nprod(...inner), ex(k))
    const rest = letterMonomial(rng, rng.shuffle(names).slice(0, rng.int(1, names.length)), rng.chance(0.5) ? rng.pick(COEFS) : null)
    if (rng.chance(0.5)) return rng.chance(0.5) ? nfrac(paren, nprod(...rest)) : nfrac(nprod(...rest), paren)
    return nprod(...rng.shuffle([paren, ...rest.filter((r) => r.kind !== 'num')]), ...rest.filter((r) => r.kind === 'num'))
  }
  if (shape === 'produkt') {
    const parts = Array.from({ length: rng.int(2, 3) }, () => letterMonomial(rng, rng.shuffle(names).slice(0, rng.int(1, names.length)), rng.chance(0.4) ? rng.pick([2, 3, 4, 5]) : null)).flat()
    return nprod(...parts.filter((p) => p.kind === 'num').slice(0, 1), ...parts.filter((p) => p.kind !== 'num'))
  }
  const top = letterMonomial(rng, rng.shuffle(names).slice(0, rng.int(1, names.length)), rng.chance(0.6) ? rng.pick(COEFS) : null)
  const bottom = letterMonomial(rng, rng.shuffle(names).slice(0, rng.int(1, names.length)), rng.chance(0.5) ? rng.pick(COEFS) : null)
  return arrange(rng, top, bottom, shape === 'zwei')
}

// --- Stufe 3: Summen ---

// Hochzahl mit n: k·n + c
const nExp = (rng: Rng): Exp => ex(rng.int(-4, 4), rng.pick([1, 1, 1, 2, 2, 3, -1]))

const SUM_BASES: readonly ((x: string, y: string) => Expr)[] = [
  (x) => add(variable(x), num(1)),
  (x, y) => add(variable(x), variable(y)),
  (x) => add(mul(num(2), variable(x)), num(1)),
  (x) => add(num(1), variable(x)),
  (x) => add(mul(num(2), variable(x)), num(3)),
  (x, y) => add(variable(x), mul(num(2), variable(y))),
]

function nTask(rng: Rng): PNode {
  const base: PBase = rng.chance(0.65) ? letter(rng.pick(LETTERS)) : intBase(rng.pick([2, 3, 5]))
  const count = rng.int(2, 4)
  const atoms = Array.from({ length: count }, (_, i) => ({ node: npow(base, i === 0 || rng.chance(0.7) ? nExp(rng) : intExp(rng, -3, 4)), down: i > 0 && rng.chance(0.45) }))
  if (base.kind === 'letter' && rng.chance(0.4)) atoms.push({ node: npow(letter(rng.pick(LETTERS.filter((l) => l !== base.name))), intExp(rng, -4, 4)), down: rng.chance(0.5) })
  if (rng.chance(0.25)) {
    const k = rng.pick([2, 3, -1, -2])
    atoms[0] = { node: nparen(npow(base, nExp(rng)), ex(k)), down: false }
  }
  return arrange(rng, atoms.filter((a) => !a.down).map((a) => a.node), atoms.filter((a) => a.down).map((a) => a.node))
}

function sumBaseTask(rng: Rng): PNode {
  const [x, y] = distinctLetters(rng, 2)
  const s = sumBase(rng.pick(SUM_BASES)(x, y))
  const atoms = Array.from({ length: rng.int(2, 3) }, (_, i) => ({ node: npow(s, intExp(rng, -5, 6, 0.15)), down: i > 0 && rng.chance(0.5) }))
  if (rng.chance(0.6)) atoms.push({ node: npow(letter(x), intExp(rng, -4, 4, 0.2)), down: rng.chance(0.5) })
  if (rng.chance(0.3)) atoms.push({ node: npow(letter(x), intExp(rng, -4, 4)), down: rng.chance(0.5) })
  return arrange(rng, atoms.filter((a) => !a.down).map((a) => a.node), atoms.filter((a) => a.down).map((a) => a.node))
}

function fracParenTask(rng: Rng): PNode {
  const names = distinctLetters(rng, rng.pick([1, 2, 2, 3]))
  const top = letterMonomial(rng, names.slice(0, rng.int(1, names.length)), null, -3, 4)
  const bottom = letterMonomial(rng, rng.shuffle(names).slice(0, rng.int(1, names.length)), null, -3, 4)
  const k = rng.pick([-1, -2, -3, 2, 3])
  const paren = nparen(nfrac(nprod(...top), nprod(...bottom)), ex(k))
  const rest = letterMonomial(rng, rng.shuffle(names).slice(0, rng.int(1, names.length)), null)
  const shape = rng.int(0, 3)
  if (shape === 0) return nprod(paren, ...rest)
  if (shape === 1) return nfrac(nprod(...rest), paren)
  if (shape === 2) return nfrac(paren, nprod(...rest))
  // zwei Klammern
  const other = nparen(nprod(...letterMonomial(rng, names.slice(0, rng.int(1, names.length)), null, -3, 3)), ex(rng.pick([2, 3, -1, -2])))
  return rng.chance(0.5) ? nprod(paren, other) : nfrac(paren, other)
}

// --- Stufe 4: Ausklammern ---

// Summe von Potenzen derselben Basis; ascending: kleinste Hochzahl zuerst (nur, wenn alle Summanden ein Plus haben)
function sumOf(base: PBase, exps: readonly Exp[], coefs: readonly number[], signs: readonly (1 | -1)[], ascending = false): PNode {
  const terms = exps.map((e, i) => ({ sign: signs[i], node: coefs[i] === 1 ? npow(base, e) : nprod(nnum(coefs[i]), npow(base, e)) }))
  return nsum(...(ascending && signs.every((s) => s > 0) ? terms.reverse() : terms))
}

function factorTask(rng: Rng, hard = false): PNode {
  const numeric = rng.chance(0.5)
  const base: PBase = numeric ? intBase(rng.pick([2, 2, 3, 3, 5])) : letter(rng.pick(['x', 'a', 'b', 'y', 'z', 'q']))
  const count = rng.chance(hard ? 0.5 : 0.35) ? 3 : 2
  // bei Zahlen kleine Abstände der Hochzahlen (die Klammer wird ausgerechnet)
  const range = base.kind === 'int' ? (base.value === 2n ? [-1, 0, 1, 2, 3] : [-1, 0, 1, 2]) : [-2, -1, 0, 1, 2, 3, 4]
  const ks = rng.shuffle(range).slice(0, count).sort((p, q) => q - p)
  const nk = rng.pick([1, 1, 1, 2])
  const exps = ks.map((k) => ex(k, nk))
  // Zahl vor einer Potenz, nie die Basis selbst (3 · 3ⁿ wäre 3ⁿ⁺¹)
  const coefChoices = base.kind === 'int' ? [2, 3].filter((c) => BigInt(c) !== base.value) : [2, 3, 4]
  const coefs = ks.map(() => (rng.chance(0.25) ? rng.pick(coefChoices) : 1))
  const signs = ks.map((_, i) => (i === 0 ? 1 : rng.chance(0.5) ? 1 : -1)) as (1 | -1)[]
  const top = sumOf(base, exps, coefs, signs, rng.chance(0.3))
  if (numeric) {
    const shape = rng.int(0, 5)
    const j = rng.int(-2, 3)
    if (shape === 0) return nfrac(top, npow(base, ex(j, nk)))
    if (shape === 1) return nfrac(top, nprod(nnum(rng.pick([2, 3, 4, 5, 6, 7, 9, 10])), npow(base, ex(j, nk))))
    if (shape === 2) return nfrac(top, nnum(rng.pick([2, 3, 4, 5, 6, 7, 8, 9, 10])))
    if (shape === 3) return nfrac(top, npow(base, ex(j)))
    // Nenner auch als Summe (manchmal oben und unten getauscht)
    const dk = rng.shuffle([-1, 0, 1, 2]).slice(0, 2).sort((p, q) => q - p)
    const bottom = sumOf(base, dk.map((k) => ex(k, nk)), [1, rng.chance(0.3) ? rng.pick(coefChoices) : 1], [1, rng.chance(0.5) ? 1 : -1], rng.chance(0.3))
    return rng.chance(0.2) ? nfrac(bottom, top) : nfrac(top, bottom)
  }
  // Buchstabe: der Nenner hat dieselbe Klammer, die kleinste Hochzahl ist j bzw. n + j
  const withN = rng.chance(0.5)
  const j = withN ? rng.int(-2, 2) : rng.int(1, 3)
  const kMin = ks[ks.length - 1]
  const dkN = withN ? rng.pick([1, nk]) : 0
  const denExps = ks.map((k) => ex(j + k - kMin, dkN))
  const bottom = sumOf(base, denExps, coefs, signs, rng.chance(0.3))
  return rng.chance(0.2) ? nfrac(bottom, top) : nfrac(top, bottom)
}

// --- Stufe 5: alles zusammen ---

function profiTask(rng: Rng): PNode {
  const kind = rng.pick(['verschachtelt', 'verschachtelt', 'zahlen', 'ausklammern', 'n'] as const)
  const names = distinctLetters(rng, rng.pick([2, 2, 3]))
  if (kind === 'ausklammern') {
    const fac = factorTask(rng, true)
    if (fac.kind === 'frac' && fac.den.kind !== 'sum' && rng.chance(0.6)) {
      const den = fac.den
      return nfrac(fac.num, den.kind === 'pow' ? nparen(npow(den.base, den.exp), ex(rng.pick([2, -1]))) : den)
    }
    return fac
  }
  if (kind === 'zahlen') {
    const p = rng.pick([2, 3])
    const fam = FAMILIES_OF[p]
    const inner = nprod(npow(intBase(rng.pick(fam)), rng.chance(0.5) ? nExp(rng) : intExp(rng, -2, 3)), ...letterMonomial(rng, names.slice(0, 1), null, -3, 3))
    const paren = nparen(inner, ex(rng.pick([2, 3, -1, -2])))
    const other = [npow(intBase(rng.pick(fam)), rng.chance(0.5) ? nExp(rng) : intExp(rng, -3, 3)), ...letterMonomial(rng, names.slice(0, rng.int(1, 2)), null)]
    return rng.chance(0.5) ? nfrac(paren, nprod(...other)) : nfrac(nprod(...other), paren)
  }
  if (kind === 'n') {
    const top = [npow(letter(names[0]), nExp(rng)), npow(letter(names[1]), intExp(rng, -3, 3))]
    const bottom = [npow(letter(names[0]), nExp(rng)), npow(letter(names[1]), nExp(rng))]
    const paren = nparen(nfrac(nprod(...top), nprod(...bottom)), ex(rng.pick([2, -1, -2, 3])))
    const rest = npow(letter(names[0]), nExp(rng))
    return rng.chance(0.5) ? nprod(paren, rest) : nfrac(paren, rest)
  }
  // Klammer in einer Klammer
  const innermost = nparen(nprod(...letterMonomial(rng, names.slice(0, rng.int(1, names.length)), rng.chance(0.4) ? 2 : null, -3, 3)), ex(rng.pick([2, 3, -1, -2])))
  const others = letterMonomial(rng, rng.shuffle(names).slice(0, rng.int(1, names.length)), null, -4, 4)
  const middle = rng.chance(0.5) ? nfrac(innermost, nprod(...others)) : nfrac(nprod(...others), innermost)
  const outer = nparen(middle, ex(rng.pick([-1, -2, 2, 3])))
  const rest = letterMonomial(rng, rng.shuffle(names).slice(0, rng.int(1, 2)), rng.chance(0.4) ? rng.pick([2, 3, 4]) : null)
  return rng.chance(0.5) ? nprod(outer, ...rest) : nfrac(outer, nprod(...rest))
}

// --- Bauen und prüfen ---

const LEVEL_FAMILIES: Record<Level, readonly PowerFamily[]> = {
  1: ['zahlen', 'zahlen', 'zahlen', 'umschreiben', 'umschreiben', 'umschreiben', 'hochzahl', 'vorzeichen'],
  2: ['produkte'],
  3: ['n', 'n', 'summenbasis', 'bruchklammer', 'bruchklammer'],
  4: ['ausklammern'],
  5: ['profi'],
}

export function rootFor(rng: Rng, family: PowerFamily): { root: PNode; solution?: PowerSolution } {
  switch (family) {
    case 'zahlen':
      return { root: sameNumberBase(rng) }
    case 'umschreiben':
      return { root: mixedNumberBase(rng) }
    case 'hochzahl':
      return sameExponentTask(rng)
    case 'vorzeichen':
      return { root: signTask(rng) }
    case 'produkte':
      return { root: productsTask(rng) }
    case 'n':
      return { root: nTask(rng) }
    case 'summenbasis':
      return { root: sumBaseTask(rng) }
    case 'bruchklammer':
      return { root: fracParenTask(rng) }
    case 'ausklammern':
      return { root: factorTask(rng) }
    case 'profi':
      return { root: profiTask(rng) }
  }
}

// Grenzen: Zahlen im Ergebnis, Hochzahlen, Länge
const MAX_COEF: Record<Level, bigint> = { 1: 1000n, 2: 200n, 3: 200n, 4: 200n, 5: 300n }
const MAX_LATEX = 110
const MAX_CHOICE = 90

// Steht in einer Klammer dieselbe Potenz oben und unten (\left(\frac{r^{3} p}{r^{3}}\right)^{-2})? So schreibt das niemand.
function hasSillyParen(n: PNode): boolean {
  switch (n.kind) {
    case 'paren': {
      const f = flatten(n.inner)
      const top = new Set(f.num.map(nodeLatex))
      return f.den.some((d) => top.has(nodeLatex(d))) || hasSillyParen(n.inner)
    }
    case 'prod':
      return n.factors.some(hasSillyParen)
    case 'frac':
      return hasSillyParen(n.num) || hasSillyParen(n.den)
    case 'neg':
      return hasSillyParen(n.arg)
    default:
      return false
  }
}

function acceptable(level: Level, root: PNode, solution: PowerSolution): boolean {
  const steps = solution.steps
  // auch Zwischenstände: nach dem Auflösen einer inneren Klammer kann oben und unten dieselbe Potenz stehen
  if (steps.length < 2 || hasSillyParen(root) || steps.some((s) => hasSillyParen(s.whole))) return false
  if (steps.some((s) => s.wrongs.length < 2)) return false
  const latex = nodeLatex(root)
  if (latex.length > MAX_LATEX) return false
  if (steps.some((s) => s.correct.length > MAX_CHOICE || s.wrongs.some((w) => w.latex.length > MAX_CHOICE))) return false
  const value = valueOf(solution.result)
  const abs = value.coef.n < 0n ? -value.coef.n : value.coef.n
  if (abs > MAX_COEF[level] || value.coef.d > MAX_COEF[level]) return false
  for (const p of value.powers.values()) {
    if (Math.abs(Number(p.exp.c.n)) > 16 || Math.abs(Number(p.exp.k.n)) > 4) return false
  }
  // keine Zahl mit n in der Hochzahl außer Primzahlen (2ⁿ, nicht 4ⁿ und 2ⁿ zugleich): stimmt durch valueOf
  // Ergebnis 0 kommt nie vor; Ergebnis gleich Aufgabe auch nicht
  if (nodeLatex(solution.result) === latex) return false
  // auf Stufe 1 nur Zahlen, ab Stufe 2 Buchstaben
  if (level === 1 && lettersOf(root).size > 0) return false
  if (level >= 2 && level <= 3 && lettersOf(root).size === 0) return false
  // Stufe 3 braucht n, Summen als Basis oder Brüche in Klammern: das liefern die Vorlagen
  return ratSign(value.coef) !== 0
}

export function buildPowerTaskFrom(level: Level, s: number, family?: PowerFamily): PowerTask {
  const rng = createRng(`potenzgesetze:${level}:${s}`)
  // die Familie wird immer gezogen, damit eine Nummer mit und ohne Angabe der Familie dieselbe Aufgabe baut, wenn sie passt
  const picked = rng.pick(LEVEL_FAMILIES[level])
  const chosen = family ?? picked
  for (let attempt = 0; attempt < 400; attempt++) {
    const { root, solution: given } = rootFor(rng, chosen)
    let solution: PowerSolution
    try {
      solution = given ?? solvePower(root)
    } catch {
      continue
    }
    if (!acceptable(level, root, solution)) continue
    return { level, family: chosen, root, latex: nodeLatex(root), solution, letters: [...lettersOf(root)].sort(), withN: usesN(root) }
  }
  throw new Error(`Keine Aufgabe zu den Potenzgesetzen gefunden (Stufe ${level}, ${s})`)
}

export const powerTaskFamilies = (level: Level): readonly PowerFamily[] => [...new Set(LEVEL_FAMILIES[level])]
