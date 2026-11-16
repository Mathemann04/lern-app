import { type Derivation, derive } from '../derive/derive.ts'
import { DEPENDENT, deriveImplicit, implicitCurvePoints } from '../derive/implicit.ts'
import { prepare as prepareExpr } from '../derive/prepare.ts'
import { contains } from '../expr/compare.ts'
import { evaluate } from '../expr/evaluate.ts'
import { equationToLatex, toLatex } from '../expr/print.ts'
import { samplePoints } from '../expr/sample.ts'
import {
  type Equation,
  type Expr,
  E,
  PI,
  add,
  cos,
  div,
  eq,
  exp,
  fn,
  ln,
  log,
  mul,
  mulDot,
  neg,
  num,
  pow,
  root,
  scale,
  sin,
  sqrt,
  tan,
  x,
  y,
} from '../expr/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { rat } from '../rational.ts'
import type { DerivativeTask } from './derivativeTerms.ts'
import {
  type DerivBlock,
  type DerivEntry,
  type DerivFnBlock,
  type DerivPrepare,
  type DerivTrap,
  derivativePlan,
  derivativePrepare,
  derivativeTrap,
} from './derivativeRecipes.ts'
import type { Level } from './taskNumber.ts'

// Baukasten der Aufgaben zum Ableiten mit Bausteinen (M13 Schritt 4a-1): Zu einer Nummer „kette.3-4711“ wählt
// derivativePlan einen Bauplan und die Funktionen (derivativeRecipes.ts), hier entsteht daraus der Term. Ob die Aufgabe
// genau diese Bausteine und diese Tiefe hat, liest derivativeProfile am Rechenweg der Engine ab; passt etwas nicht (oder ist
// die Aufgabe nicht sauber definiert, zu lang oder entartet wie e^{ln x}), wird mit demselben Zufall neu gebaut.

// ------------------------------------------------------------------ Bausteine einer Aufgabe am Rechenweg ablesen

export type DerivProfile = {
  readonly blocks: ReadonlySet<DerivBlock>
  // Tiefe: wie viele Regeln (Produkt, Quotient, Kette, logarithmisch) höchstens ineinander stecken
  readonly depth: number
  // in jeder Kette steht innen ein Term ohne Funktion (linear wie 3x − 1)
  readonly linearInners: boolean
}

const FN_OF_RULE: Partial<Record<string, DerivFnBlock>> = {
  rewrite: 'potenzen',
  exp: 'exp',
  expBase: 'exp',
  ln: 'log',
  logBase: 'log',
  sin: 'winkel',
  cos: 'winkel',
  tan: 'winkel',
  cot: 'winkel',
  arcsin: 'arkus',
  arccos: 'arkus',
  arctan: 'arkus',
  sinh: 'hyperbel',
  cosh: 'hyperbel',
  tanh: 'hyperbel',
  arsinh: 'hyperbel',
  arcosh: 'hyperbel',
  artanh: 'hyperbel',
}

type Walk = { blocks: Set<DerivBlock>; linearInners: boolean }

// Tiefe eines Teilbaums; sammelt Bausteine. implicit: Ketten mit y innen (y², e^y, sin y) gehören zum impliziten Ableiten.
function walk(d: Derivation, acc: Walk, implicit: boolean): number {
  const fnBlock = FN_OF_RULE[d.rule]
  if (fnBlock) acc.blocks.add(fnBlock)
  switch (d.rule) {
    case 'power': {
      // x selbst (Hochzahl 1) ist Handwerkszeug
      const e = d.parts.exponent
      if (!(e && e.kind === 'num' && e.value.n === 1n && e.value.d === 1n)) acc.blocks.add('potenzen')
      return 0
    }
    case 'product':
    case 'quotient': {
      acc.blocks.add(d.rule === 'product' ? 'produkt' : 'quotient')
      return 1 + Math.max(...d.children.map((c) => walk(c, acc, implicit)))
    }
    case 'chain': {
      const [outer, inner] = d.children
      const outerDepth = walk(outer, acc, implicit)
      // implizit: y², e^y, sin y gehören zum impliziten Ableiten, nicht zur Kettenregel
      if (implicit && d.parts.inner?.kind === 'var' && d.parts.inner.name === DEPENDENT) return outerDepth
      acc.blocks.add('kette')
      // innen ohne Funktion: linear wie 3x − 1
      if (hasFunctionNode(inner)) acc.linearInners = false
      return 1 + Math.max(outerDepth, walk(inner, acc, implicit))
    }
    case 'logarithmic': {
      // Der Weg über e^{v ln u} ist das Verfahren selbst; es zählen nur Basis und Hochzahl
      acc.blocks.add('logarithmisch')
      const parts = [d.parts.u!, d.parts.v!].map((p) => walk(derive(p, d.variable), acc, implicit))
      return 1 + Math.max(...parts)
    }
    default:
      return d.children.length === 0 ? 0 : Math.max(...d.children.map((c) => walk(c, acc, implicit)))
  }
}

// Steckt im Teilbaum eine Funktion (auch eine schon gezählte)?
function hasFunctionNode(d: Derivation): boolean {
  if (FN_OF_RULE[d.rule] || d.rule === 'chain' || d.rule === 'product' || d.rule === 'quotient' || d.rule === 'logarithmic') return true
  if (d.rule === 'power') {
    const e = d.parts.exponent
    return !(e && e.kind === 'num' && e.value.n === 1n && e.value.d === 1n)
  }
  return d.children.some(hasFunctionNode)
}

export function derivativeProfile(task: DerivativeTask): DerivProfile {
  const acc: Walk = { blocks: new Set(), linearInners: true }
  let depth: number
  if (task.kind === 'implicit') {
    acc.blocks.add('implizit')
    const d = deriveImplicit(task.equation)
    depth = Math.max(walk(d.left, acc, true), walk(d.right, acc, true))
  } else if (task.kind === 'second') {
    acc.blocks.add('zweite')
    const first = derive(task.expr)
    depth = Math.max(walk(first, acc, false), walk(derive(first.result), acc, false))
  } else {
    // vor dem Ableiten umgeformt (M13 Schritt 4a-3): Tiefe und Bausteine der umgeformten Funktion, dazu der Baustein der
    // Gesetze (Logarithmus bzw. Potenzen); was im Logarithmus steht (x³, e^{2x}), wird nicht abgeleitet
    const prepared = task.prepare ? prepareExpr(task.expr, task.prepare) : null
    depth = walk(derive(prepared?.result ?? task.expr), acc, false)
    if (prepared) acc.blocks.add(task.prepare === 'ln' ? 'log' : 'potenzen')
  }
  return { blocks: acc.blocks, depth, linearInners: acc.linearInners }
}

const FN_SET = new Set<DerivBlock>(['potenzen', 'exp', 'log', 'winkel', 'arkus', 'hyperbel'])

// Stufe aus der Tiefe: 1 Einstieg (höchstens eine Funktion und eine Regel, in der Kette innen linear), 2 Grundlagen (sonst
// Tiefe höchstens 1), 3 Tiefe 2, 4 Tiefe 3, 5 Tiefe 4 und mehr
export function levelOfProfile(p: DerivProfile): Level {
  if (p.depth <= 1) {
    const fns = [...p.blocks].filter((b) => FN_SET.has(b)).length
    const rules = p.blocks.size - fns
    return fns <= 1 && rules <= 1 && p.linearInners ? 1 : 2
  }
  return Math.min(p.depth + 1, 5) as Level
}

// ------------------------------------------------------------------ Teile

const sign = (rng: Rng) => (rng.chance(0.5) ? 1 : -1)
const times = (c: number, e: Expr): Expr => scale(rat(c), e)
const xPow = (n: number): Expr => (n === 1 ? x : pow(x, num(n)))

// kx + b für innen in einer Kette: nie nur x; negatives k nur, wo es üblich ist (e^{-2x}); offset: nie ohne b, sonst wäre
// (3x)^4 einfach 81x^4. Die innere Ableitung ist nie 1 (x + b): Sonst gäbe die Regel der äußeren Funktion allein schon das
// Ergebnis, und die Kettenregel wäre unsichtbar (Durchsicht M13 Schritt 4a-1)
function linInner(rng: Rng, negative = false, offset = false): Expr {
  for (;;) {
    const minus = negative && rng.chance(0.35)
    // bei e^{…} höchstens 3x (e^{6x + 4} ist fast überall winzig oder riesig)
    const k = (minus ? -1 : 1) * (minus && rng.chance(0.25) ? 1 : rng.int(2, negative ? 3 : 6))
    const b = !offset && rng.chance(0.4) ? 0 : sign(rng) * rng.int(1, 9)
    if (Math.abs(k) === 1 && b === 0) continue
    // (3 − 2x)^4, \ln(5 − 2x) und (3 − x)^4 statt (−2x + 3)^4
    if (b > 0 && rng.chance(offset ? 0.45 : 0.2)) return add(num(b), neg(rng.chance(0.3) ? x : times(Math.abs(k), x)))
    return b === 0 ? times(k, x) : add(times(k, x), num(b))
  }
}

// Faktor oder Teil eines Bruchs: x, x + b, kx + b oder b − x
function linFactor(rng: Rng, withOffset = false): Expr {
  if (!withOffset && rng.chance(0.3)) return x
  if (rng.chance(0.12)) return add(num(rng.int(1, 9)), neg(rng.chance(0.6) ? x : times(rng.int(2, 4), x)))
  const k = rng.chance(0.5) ? 1 : rng.int(2, 5)
  const b = sign(rng) * rng.int(1, 9)
  return add(times(k, x), num(b))
}

// Polynom ohne lineare Form: x² + c, kx² − c, x³ − kx …
function poly(rng: Rng): Expr {
  const c = rng.int(1, 9)
  const k = rng.int(2, 5)
  return rng.pick<() => Expr>([
    () => add(xPow(2), num(c)),
    () => add(xPow(2), num(-c)),
    () => add(times(k, xPow(2)), num(sign(rng) * c)),
    () => add(xPow(2), times(sign(rng) * k, x)),
    () => add(xPow(3), times(sign(rng) * k, x)),
    () => add(xPow(3), num(sign(rng) * c)),
    () => add(num(1), neg(xPow(2))),
    () => add(xPow(2), x, num(sign(rng) * c)),
  ])()
}

// Wo eine Funktion steht: als Summand, als Faktor, im Zähler oder Nenner, als Basis oder Hochzahl einer Potenz mit x,
// innen in einer Kette; twice: Ableitung ohne neue Regel (zweite Ableitung in Stufe 1)
type Where = 'term' | 'factor' | 'num' | 'den' | 'base' | 'expo' | 'inner' | 'twice'

const BASES = [2, 3, 10]

// Funktion eines Bausteins mit x darin (ohne Regel)
function atomX(rng: Rng, block: DerivFnBlock, where: Where): Expr {
  switch (block) {
    case 'potenzen': {
      const n = rng.int(2, 5)
      switch (where) {
        case 'term':
          return rng.pick<() => Expr>([
            () => xPow(rng.int(2, 6)),
            () => xPow(rng.int(2, 6)),
            () => div(num(rng.int(1, 9)), xPow(rng.int(1, 3))),
            () => sqrt(x),
            () => root(x, 3),
            () => root(xPow(2), 3),
            () => pow(x, num(...rng.pick<[number, number]>([[3, 2], [2, 3], [5, 2], [1, 3], [4, 3], [3, 4]]))),
          ])()
        case 'twice':
          return rng.chance(0.75) ? xPow(rng.int(2, 6)) : div(num(rng.int(1, 9)), xPow(rng.int(1, 2)))
        case 'factor':
        case 'num':
          return rng.chance(0.7) ? xPow(n) : rng.chance(0.7) ? sqrt(x) : root(x, 3)
        case 'den':
          return rng.chance(0.4) ? xPow(n) : rng.chance(0.2) ? sqrt(x) : poly(rng)
        case 'base':
          return rng.chance(0.75) ? add(xPow(2), num(rng.int(1, 5))) : add(num(1), div(num(rng.int(1, 3)), x))
        case 'expo':
          return rng.pick([xPow(2), xPow(3), sqrt(x), div(num(1), x)])
        case 'inner':
          return rng.chance(0.75) ? poly(rng) : rng.chance(0.6) ? xPow(rng.int(2, 3)) : sqrt(x)
      }
      break
    }
    case 'exp':
      if (where !== 'base' && rng.chance(where === 'twice' ? 0.35 : 0.2)) return pow(num(rng.pick(BASES)), x)
      return exp(x)
    case 'log':
      if (where !== 'twice' && where !== 'base' && rng.chance(0.2)) return log(num(rng.pick([2, 10])), x)
      return ln(x)
    case 'winkel':
      if (where === 'twice' || where === 'base') return rng.chance(0.5) ? sin(x) : cos(x)
      return rng.pick([sin(x), sin(x), cos(x), cos(x), tan(x)])
    case 'arkus':
      if (where === 'base') return rng.chance(0.6) ? fn('arctan', x) : fn('arccos', x)
      return rng.pick([fn('arctan', x), fn('arctan', x), fn('arcsin', x), fn('arccos', x)])
    case 'hyperbel':
      if (where === 'twice' || where === 'base') return rng.chance(0.5) ? fn('sinh', x) : fn('cosh', x)
      if (where === 'term' && rng.chance(0.18)) return fn(rng.pick(['arsinh', 'artanh', 'arcosh'] as const), x)
      return rng.pick([fn('sinh', x), fn('cosh', x), fn('tanh', x)])
  }
  throw new Error('unbekannter Baustein')
}

// Familie des äußersten Teils (für entartete Verkettungen wie e^{ln x} oder √(x²))
type Family = 'exp' | 'log' | 'trig' | 'arc' | 'hyp' | 'area' | 'pow' | 'other'
function family(e: Expr): Family {
  switch (e.kind) {
    case 'neg':
      return family(e.arg)
    case 'mul': {
      const rest = e.factors.filter((f) => contains(f, 'x') || contains(f, 'y'))
      return rest.length === 1 ? family(rest[0]) : 'other'
    }
    case 'pow':
      if (!contains(e.base, 'x') && !contains(e.base, 'y')) return 'exp'
      return 'pow'
    case 'root':
      return 'pow'
    case 'log':
      return 'log'
    case 'fn':
      switch (e.name) {
        case 'ln':
          return 'log'
        case 'sin':
        case 'cos':
        case 'tan':
        case 'cot':
          return 'trig'
        case 'arcsin':
        case 'arccos':
        case 'arctan':
          return 'arc'
        case 'sinh':
        case 'cosh':
        case 'tanh':
          return 'hyp'
        default:
          return 'area'
      }
    default:
      return 'other'
  }
}

const DEGENERATE: ReadonlyArray<readonly [Family, Family]> = [
  ['exp', 'log'],
  ['log', 'exp'],
  ['arc', 'trig'],
  ['trig', 'arc'],
  ['hyp', 'area'],
  ['area', 'hyp'],
  ['pow', 'exp'],
]

// Außen eine Funktion des Bausteins, innen inner (Kette). twice: nur Funktionen, deren Ableitungen ohne neue Regel auskommen
function outerOf(rng: Rng, block: DerivFnBlock, inner: Expr, twice = false): Expr {
  const innerFamily = family(inner)
  let core = inner
  // natürlicher und nicht entartet: √(e^{2x} + 1), ln(e^x + 1), (e^x + 2)^3, ln(cos x + 2)
  const shift = (from: number) => add(core, num(rng.int(from, 4)))
  switch (block) {
    case 'potenzen': {
      if (innerFamily === 'exp' || innerFamily === 'pow') core = shift(1)
      const n = rng.pick([2, 2, 3, 3, 4, 5])
      if (twice || rng.chance(0.6)) return pow(core, num(n))
      if (innerFamily === 'trig' || innerFamily === 'arc') core = shift(2)
      return rng.chance(0.75) ? sqrt(core) : root(core, 3)
    }
    case 'exp':
      if (innerFamily === 'log') core = shift(1)
      return !twice && rng.chance(0.15) ? pow(num(rng.pick(BASES)), core) : exp(core)
    case 'log':
      if (innerFamily === 'exp') core = shift(1)
      if (innerFamily === 'trig' && rng.chance(0.6)) core = shift(2)
      return rng.chance(0.15) ? log(num(rng.pick([2, 10])), core) : ln(core)
    case 'winkel':
      if (twice) return rng.chance(0.5) ? sin(core) : cos(core)
      return rng.pick([sin(core), sin(core), cos(core), cos(core), tan(core)])
    case 'arkus':
      return rng.pick([fn('arctan', core), fn('arctan', core), fn('arcsin', core), fn('arccos', core)])
    case 'hyperbel':
      if (twice) return fn(rng.chance(0.5) ? 'sinh' : 'cosh', core)
      return rng.pick([fn('sinh', core), fn('sinh', core), fn('cosh', core), fn('cosh', core), fn('tanh', core), fn('tanh', core), fn('arsinh', core), fn('arcosh', core)])
  }
}

// Reihenfolge der Faktoren wie üblich: x und Klammern wie (x + 1) zuerst, dann x-Potenzen, e-Funktionen und die übrigen
const isLinear = (e: Expr): boolean =>
  e.kind === 'var' || (e.kind === 'add' && e.terms.every((t) => t.kind === 'num' || t.kind === 'var' || (t.kind === 'mul' && t.factors.length === 2 && t.factors[0].kind === 'num' && t.factors[1].kind === 'var') || (t.kind === 'neg' && isLinear(t.arg))))
function factorRank(e: Expr): number {
  if (isLinear(e)) return -1
  const f = family(e)
  if (f === 'pow' || f === 'other') return 0
  if (f === 'exp') return 1
  return 2
}
const ranked = (factors: readonly Expr[]) => [...factors].sort((a, b) => factorRank(a) - factorRank(b))
function product(rng: Rng, a: Expr, b: Expr): Expr {
  const [p, q] = factorRank(a) === factorRank(b) ? (rng.chance(0.5) ? [a, b] : [b, a]) : factorRank(a) < factorRank(b) ? [a, b] : [b, a]
  return mul(p, q)
}

// Hat der Term schon eine Zahl davor oder ein Minus?
const hasCoef = (e: Expr) => e.kind === 'neg' || (e.kind === 'mul' && e.factors[0].kind === 'num')

// positiver Vorfaktor wie 3 oder ½ (manchmal); bei einem Bruch in den Zähler: \frac{3x}{\ln x} statt 3 · \frac{x}{\ln x}
function coef(rng: Rng, e: Expr, chance = 0.35): Expr {
  if (!rng.chance(chance) || hasCoef(e)) return e
  const c = rng.chance(0.15) ? rat(1, rng.int(2, 4)) : rat(rng.int(2, 9))
  if (e.kind === 'div') {
    if (c.d !== 1n || hasCoef(e.num)) return e
    return e.num.kind === 'num' ? div(num(e.num.value.n * c.n), e.den) : div(scale(c, e.num), e.den)
  }
  return scale(c, e)
}

// manchmal mit Minus davor
const signed = (rng: Rng, e: Expr, chance = 0.3): Expr => (rng.chance(chance) && e.kind !== 'neg' ? neg(e) : e)

// Summand dazu, der keinen neuen Baustein bringt: lineares Glied, Zahl oder eine Funktion schon gewählter Bausteine
// c mal eine Funktion; bei einem Bruch mit Zahl oben in den Zähler: \frac{54}{x^2} statt 6 \cdot \frac{9}{x^2}
const timesAtom = (c: number, a: Expr): Expr => (a.kind === 'div' && a.num.kind === 'num' && a.num.value.d === 1n ? div(num(c * Number(a.num.value.n)), a.den) : times(c, a))

function extra(rng: Rng, e: Expr, blocks: readonly DerivFnBlock[], chance: number, where: Where = 'term'): Expr {
  if (!rng.chance(chance)) return e
  const choices: Array<() => Expr> = [() => times(rng.int(2, 9), x), () => num(rng.int(1, 9))]
  if (blocks.length > 0) choices.push(() => timesAtom(rng.int(1, 6), atomX(rng, rng.pick(blocks), where)))
  const term = rng.pick(choices)()
  return rng.chance(0.5) ? add(e, term) : add(e, neg(term))
}

// Summe aus Funktionen der Bausteine (mindestens eine je Baustein), dazu manchmal lineares Glied und Zahl
function sumOf(rng: Rng, blocks: readonly DerivFnBlock[], where: Where, minTerms = 2): Expr {
  const terms: Expr[] = []
  const seen = new Set<string>()
  // derselbe Summand nur einmal (auch nicht \frac{6}{x} und \frac{9}{x}); x^4 und x^2 sind verschieden
  const push = (block: DerivFnBlock) => {
    for (let i = 0; i < 6; i++) {
      const a = atomX(rng, block, where)
      const k = toLatex(a.kind === 'div' && a.num.kind === 'num' ? div(num(1), a.den) : a)
      if (seen.has(k)) continue
      seen.add(k)
      terms.push(signed(rng, coef(rng, a, 0.5), terms.length === 0 ? 0.15 : 0.4))
      return
    }
  }
  for (const b of blocks) push(b)
  // mehr Summanden; gibt ein Baustein keine neue Funktion her (z. B. nur e^x), bleibt es bei weniger
  for (let i = 0; i < 8 && (terms.length < minTerms || (terms.length < 3 && rng.chance(0.3))); i++) push(rng.pick(blocks))
  if (terms.length < minTerms) terms.push(times(sign(rng) * rng.int(2, 9), x))
  // Funktionen in zufälliger Reihenfolge, dann das lineare Glied und die Zahl
  const ordered = rng.shuffle(terms)
  if (rng.chance(0.4)) ordered.push(times(sign(rng) * rng.int(1, 9), x))
  if (rng.chance(0.4)) ordered.push(num(sign(rng) * rng.int(1, 12)))
  return add(...ordered)
}

// ------------------------------------------------------------------ Baupläne

type Ctx = { readonly rng: Rng; readonly fill: readonly DerivFnBlock[]; readonly level: Level; readonly combo: readonly DerivBlock[] }

const fx = (expr: Expr): DerivativeTask => ({ kind: 'function', expr })
const second = (expr: Expr): DerivativeTask => ({ kind: 'second', expr })

// Rahmen um den Kern: Vorfaktor, manchmal ein Minus, und ein Summand ohne neuen Baustein, seltener in hohen Stufen
function frame(c: Ctx, core: Expr): Expr {
  const p = c.level <= 2 ? 0.45 : c.level === 3 ? 0.25 : 0.15
  return extra(c.rng, signed(c.rng, coef(c.rng, core, p), 0.15), c.fill, p)
}

// Funktion des Bausteins als Kette mit linearem Innerem
const chainLin = (c: Ctx, block: DerivFnBlock, twice = false) => outerOf(c.rng, block, linInner(c.rng, block === 'exp', block === 'potenzen'), twice)
// Kette in Kette: f(g(kx + b))
const chain2 = (c: Ctx, f: DerivFnBlock, g: DerivFnBlock) => outerOf(c.rng, f, chainLin(c, g))
const chain3 = (c: Ctx, f: DerivFnBlock, g: DerivFnBlock, h: DerivFnBlock) => outerOf(c.rng, f, chain2(c, g, h))

// Basis und Hochzahl mit x
const powerTower = (_c: Ctx, base: Expr, exponent: Expr): Expr => pow(base, exponent)
const linBase = (rng: Rng): Expr =>
  rng.pick<() => Expr>([() => x, () => x, () => add(x, num(rng.int(1, 6))), () => add(times(rng.int(2, 4), x), num(rng.int(1, 5)))])()
const linExpo = (rng: Rng): Expr =>
  rng.pick<() => Expr>([
    () => x,
    () => x,
    () => times(rng.int(2, 5), x),
    () => add(x, num(sign(rng) * rng.int(1, 4))),
    () => add(times(rng.int(2, 3), x), num(sign(rng) * rng.int(1, 4))),
    () => neg(x),
  ])()

// Funktion des Bausteins in Basis oder Hochzahl (die e-Funktion nur oben: (e^x)^x wäre einfach e^{x²}); oben manchmal mit
// Faktor oder Zahl dazu (x^{2\sin x}, x^{e^x + 1})
function towerWith(c: Ctx, block: DerivFnBlock): Expr {
  const { rng } = c
  const up = block === 'exp' || (block === 'potenzen' ? rng.chance(0.7) : rng.chance(0.55))
  if (!up) return powerTower(c, atomX(rng, block, 'base'), linExpo(rng))
  const atom = atomX(rng, block, 'expo')
  const variant = rng.next()
  const exponent = variant < 0.25 ? timesAtom(rng.int(2, 5), atom) : variant < 0.44 ? add(atom, num(sign(rng) * rng.int(1, 4))) : atom
  return powerTower(c, linBase(rng), exponent)
}

// x^x und Verwandte, manchmal zwei davon
function plainTower(rng: Rng): Expr {
  const one = () => coef(rng, pow(linBase(rng), linExpo(rng)), 0.25)
  return rng.chance(0.2) ? add(one(), signed(rng, one(), 0.5)) : one()
}

// --- implizit: Gleichungen in x und y

// Funktion des Bausteins mit y darin (y², e^y, sin y …)
function atomY(rng: Rng, block: DerivFnBlock): Expr {
  switch (block) {
    case 'potenzen':
      return rng.pick([pow(y, num(2)), pow(y, num(2)), pow(y, num(3)), sqrt(y)])
    case 'exp':
      return rng.chance(0.85) ? exp(y) : pow(num(2), y)
    case 'log':
      return ln(y)
    case 'winkel':
      return rng.pick([sin(y), cos(y), tan(y)])
    case 'arkus':
      return rng.chance(0.7) ? fn('arctan', y) : fn('arcsin', y)
    case 'hyperbel':
      return rng.pick([fn('sinh', y), fn('cosh', y), fn('tanh', y)])
  }
}
const atomXImplicit = (rng: Rng, block: DerivFnBlock): Expr => (block === 'potenzen' ? xPow(rng.int(2, 3)) : atomX(rng, block, 'factor'))

// Gleichung aus Summanden: verteilt auf beide Seiten, rechts oft eine Zahl
function equationOf(rng: Rng, terms: readonly Expr[]): Equation {
  const withSigns = terms.map((t, i) => signed(rng, hasCoef(t) || !rng.chance(0.4) ? t : times(rng.int(2, 9), t), i > 0 ? 0.3 : 0))
  const shuffled = rng.shuffle(withSigns)
  const constant = num(rng.int(1, 9))
  const split = rng.chance(0.55) ? shuffled.length : rng.int(1, shuffled.length)
  const left = shuffled.slice(0, split)
  const right = shuffled.slice(split)
  if (right.length === 0 || rng.chance(0.4)) right.push(constant)
  return eq(add(...left), add(...right))
}

function implicit1(c: Ctx): DerivativeTask {
  const { rng } = c
  const f = c.fill[0]
  const terms: Expr[] = [atomY(rng, f)]
  if (rng.chance(0.65)) terms.push(atomXImplicit(rng, f))
  if (rng.chance(0.4)) terms.push(rng.chance(0.5) ? x : y)
  if (terms.length === 1) terms.push(rng.chance(0.5) ? times(rng.int(1, 4), x) : x)
  return { kind: 'implicit', equation: equationOf(rng, terms) }
}

function implicitProduct(c: Ctx): DerivativeTask {
  const { rng } = c
  const f = c.fill[0]
  // y vor einer Funktion (y \arccos x), aber x² y wie üblich
  const productTerm = rng.pick<() => Expr>([
    () => mul(x, y),
    () => mul(x, atomY(rng, f)),
    () => (f === 'potenzen' ? mul(atomXImplicit(rng, f), y) : mul(y, atomXImplicit(rng, f))),
  ])()
  const terms: Expr[] = [productTerm, rng.chance(0.6) ? atomY(rng, f) : atomXImplicit(rng, f)]
  if (rng.chance(0.3)) terms.push(rng.chance(0.5) ? x : y)
  return { kind: 'implicit', equation: equationOf(rng, terms) }
}

function implicitTwo(c: Ctx): DerivativeTask {
  const { rng } = c
  const [f, g] = rng.chance(0.5) ? c.fill : [c.fill[1], c.fill[0]]
  const terms: Expr[] = [atomY(rng, f), atomXImplicit(rng, g)]
  if (rng.chance(0.35)) terms.push(rng.chance(0.5) ? atomY(rng, g) : atomXImplicit(rng, f))
  if (rng.chance(0.3)) terms.push(rng.chance(0.5) ? x : y)
  return { kind: 'implicit', equation: equationOf(rng, terms) }
}

// f(k·xy) mit Summanden ohne neuen Baustein, so tief wie verlangt: depth 1 (sin(xy)), 2 (e^{sin(xy)}), 3 (x · e^{sin(xy)})
function implicitNested(c: Ctx, depth: 1 | 2 | 3): DerivativeTask {
  const { rng } = c
  const k = rng.chance(0.6) ? 1 : rng.int(2, 3)
  const xy = k === 1 ? mul(x, y) : mul(num(k), x, y)
  let core = outerOf(rng, c.fill[0], xy)
  if (depth >= 2) core = outerOf(rng, c.fill[1], core)
  if (depth === 3) core = mul(x, core)
  const first = rng.pick<Expr>([x, y, times(rng.int(2, 4), x), times(rng.int(2, 4), y)])
  const others: Expr[] = [first]
  // der andere Buchstabe, nie derselbe doppelt (3y + y)
  if (rng.chance(0.3)) others.push(contains(first, 'x') ? y : x)
  const left = rng.chance(0.5) ? [core] : [core, ...others.splice(0, 1)]
  const right = others.length > 0 ? others : [num(rng.int(1, 6))]
  return { kind: 'implicit', equation: rng.chance(0.5) ? eq(add(...left), add(...right)) : eq(add(...right), add(...left)) }
}

// Rahmen bei der zweiten Ableitung: Vorfaktor, Minus, lineares Glied oder Zahl (keine Funktion, die neue Regeln bräuchte)
function twiceFrame(c: Ctx, core: Expr): Expr {
  return extra(c.rng, signed(c.rng, coef(c.rng, core, 0.4), 0.2), [], 0.45)
}

// ln x bzw. arctan x mit Potenzen, linearem Glied und Zahl daneben (zweite Ableitung, Stufe 2)
function withPolyTerms(rng: Rng, core: Expr, needPower: boolean): Expr {
  const terms: Expr[] = [signed(rng, coef(rng, core, 0.5), 0.2)]
  const power = needPower ? rng.chance(0.7) : rng.chance(0.5)
  if (power) terms.push(signed(rng, coef(rng, xPow(rng.int(2, 4)), 0.5), 0.4))
  if (!power || rng.chance(0.4)) terms.push(times(sign(rng) * rng.int(1, 9), x))
  if (rng.chance(0.35)) terms.push(num(sign(rng) * rng.int(1, 9)))
  return add(...rng.shuffle(terms.slice(0, 2)), ...terms.slice(2))
}

// Logarithmus vom Logarithmus: ln(ln x), ln(ln x + 2), log_2(ln x), ln(log_3 x)
function logOfLog(rng: Rng): Expr {
  const inner = rng.chance(0.75) ? ln(x) : log(num(rng.pick([2, 3, 10])), x)
  const shifted = rng.chance(0.4) ? add(inner, num(sign(rng) * rng.int(1, 5))) : inner
  return rng.chance(0.8) ? ln(shifted) : log(num(rng.pick([2, 10])), shifted)
}

// Zwei verschiedene Funktionen desselben Bausteins (sin x · cos x), nie zweimal dieselbe: tanh x · tanh x ist tanh² x und
// ginge auch mit der Kettenregel
function twoOf(rng: Rng, f: DerivFnBlock): [Expr, Expr] {
  const a = atomX(rng, f, 'factor')
  for (let i = 0; i < 30; i++) {
    const b = atomX(rng, f, 'factor')
    if (toLatex(b) !== toLatex(a)) return [a, b]
  }
  return [a, linFactor(rng)]
}

// Bruch aus zwei Teilen, eins davon oben, eins unten
function fraction(rng: Rng, a: Expr, b: Expr): Expr {
  return rng.chance(0.5) ? div(a, b) : div(b, a)
}

const BUILDERS: Readonly<Record<string, (c: Ctx) => DerivativeTask>> = {
  // --- Stufe 1
  'l1-summe': (c) => fx(sumOf(c.rng, c.fill, 'term')),
  'l1-kette': (c) => fx(frame(c, chainLin(c, c.fill[0]))),
  'l1-produkt': (c) => {
    const f = c.fill[0]
    const same = (f === 'winkel' || f === 'hyperbel' || f === 'arkus') && c.rng.chance(0.3)
    const core = same ? product(c.rng, ...twoOf(c.rng, f)) : product(c.rng, linFactor(c.rng, f === 'potenzen'), atomX(c.rng, f, 'factor'))
    return fx(frame(c, core))
  },
  'l1-quotient': (c) => {
    const f = c.fill[0]
    const a = atomX(c.rng, f, c.rng.chance(0.5) ? 'num' : 'den')
    const b = f === 'potenzen' ? linFactor(c.rng, true) : linFactor(c.rng)
    return fx(frame(c, fraction(c.rng, a, b)))
  },
  'l1-logarithmisch': (c) => fx(frame(c, plainTower(c.rng))),
  'l1-logarithmisch-f': (c) => fx(frame(c, towerWith(c, c.fill[0]))),
  'l1-implizit': implicit1,
  'l1-zweite': (c) => second(sumOf(c.rng, c.fill, 'twice')),
  // --- Stufe 2
  'l2-summe': (c) => fx(sumOf(c.rng, c.fill, 'term')),
  'l2-summe3': (c) => fx(sumOf(c.rng, c.fill, 'term', 3)),
  'l2-produkt': (c) => fx(frame(c, product(c.rng, atomX(c.rng, c.fill[0], 'factor'), atomX(c.rng, c.fill[1], 'factor')))),
  'l2-quotient': (c) => fx(frame(c, div(atomX(c.rng, c.fill[0], 'num'), atomX(c.rng, c.fill[1], 'den')))),
  'l2-kette': (c) => fx(frame(c, outerOf(c.rng, c.fill[0], atomX(c.rng, c.fill[1], 'inner')))),
  'l2-kette-selbst': (c) => fx(frame(c, c.fill[0] === 'log' ? logOfLog(c.rng) : outerOf(c.rng, 'potenzen', poly(c.rng)))),
  'l2-logarithmisch': (c) => fx(frame(c, powerTower(c, atomX(c.rng, c.fill[0] === 'exp' ? c.fill[1] : c.fill[0], 'base'), atomX(c.rng, c.fill[0] === 'exp' ? c.fill[0] : c.fill[1], 'expo')))),
  'l2-implizit': implicitProduct,
  'l2-implizit-2f': implicitTwo,
  // manchmal mit einer Funktion desselben Bausteins daneben: (2x + 3)^4 + 3x^2, e^{2x + 1} - 4e^x
  'l2-zweite-kette': (c) => second(twiceFrame(c, extra(c.rng, chainLin(c, c.fill[0], true), c.fill, 0.3, 'twice'))),
  'l2-zweite-produkt': (c) => second(twiceFrame(c, product(c.rng, linFactor(c.rng), atomX(c.rng, c.fill[0], 'twice')))),
  'l2-zweite-2f': (c) => second(sumOf(c.rng, c.fill, 'twice')),
  'l2-zweite-log': (c) => second(withPolyTerms(c.rng, ln(x), true)),
  'l2-zweite-arkus': (c) => second(withPolyTerms(c.rng, fn('arctan', x), false)),
  // --- Stufe 3
  'l3-produkt-kette': (c) => fx(frame(c, product(c.rng, atomX(c.rng, c.fill[0], 'factor'), chainLin(c, c.fill[1])))),
  'l3-produkt-kette-lin': (c) => fx(frame(c, product(c.rng, linFactor(c.rng), chainLin(c, c.fill[0])))),
  'l3-produkt-kette-poly': (c) => fx(frame(c, product(c.rng, linFactor(c.rng), outerOf(c.rng, c.fill[0], poly(c.rng))))),
  'l3-quotient-kette': (c) => fx(frame(c, fraction(c.rng, chainLin(c, c.fill[0]), atomX(c.rng, c.fill[1], c.rng.chance(0.5) ? 'num' : 'den')))),
  'l3-quotient-kette-poly': (c) => fx(frame(c, fraction(c.rng, outerOf(c.rng, c.fill[0], poly(c.rng)), linFactor(c.rng)))),
  'l3-kette-kette': (c) => fx(frame(c, chain2(c, c.fill[0], c.fill[1]))),
  'l3-kette-kette-poly': (c) => fx(frame(c, outerOf(c.rng, c.fill[0], outerOf(c.rng, c.fill[1], atomX(c.rng, 'potenzen', 'inner'))))),
  'l3-kette-produkt': (c) => fx(frame(c, outerOf(c.rng, c.fill[0], product(c.rng, linFactor(c.rng), atomX(c.rng, c.fill[1], 'factor'))))),
  'l3-kette-quotient': (c) => fx(frame(c, outerOf(c.rng, c.fill[0], div(linFactor(c.rng, c.rng.chance(0.5)), linFactor(c.rng, true))))),
  'l3-produkt3': (c) => fx(frame(c, mul(...ranked(c.fill.map((b) => atomX(c.rng, b, 'factor')))))),
  'l3-produkt3-lin': (c) => fx(frame(c, mul(linFactor(c.rng), ...ranked(c.fill.map((b) => atomX(c.rng, b, 'factor')))))),
  'l3-quotient-produkt': (c) => fx(frame(c, fraction(c.rng, product(c.rng, linFactor(c.rng), atomX(c.rng, c.fill[0], 'factor')), atomX(c.rng, c.fill[1], 'den')))),
  // unten nur Funktionen, die man nicht vereinfacht: ((2x + 1)^3)^x wäre (2x + 1)^{3x}, (e^{2x})^x wäre e^{2x²}
  'l3-logarithmisch': (c) => {
    const f = c.fill[0]
    const down = f !== 'potenzen' && f !== 'exp' && c.rng.chance(0.35)
    return fx(frame(c, down ? powerTower(c, chainLin(c, f), linExpo(c.rng)) : powerTower(c, linBase(c.rng), chainLin(c, f))))
  },
  'l3-implizit': (c) => implicitNested(c, 1),
  'l3-zweite': (c) => second(twiceFrame(c, product(c.rng, linFactor(c.rng), chainLin(c, c.fill[0], true)))),
  'l3-zweite-poly': (c) =>
    second(
      twiceFrame(
        c,
        c.rng.chance(0.55) ? outerOf(c.rng, c.fill[0], c.rng.chance(0.6) ? xPow(2) : poly(c.rng), true) : product(c.rng, xPow(c.rng.int(2, 3)), chainLin(c, c.fill[0], true)),
      ),
    ),
  // gedämpfte Schwingung und ähnliche: e^{-2x} sin(3x)
  'l3-zweite-2f': (c) => second(twiceFrame(c, product(c.rng, chainLin(c, c.fill[0], true), chainLin(c, c.fill[1], true)))),
  // --- Stufe 4
  'l4-kette3': (c) => fx(frame(c, chain3(c, c.fill[0], c.fill[1], c.fill[2]))),
  'l4-produkt-kette2': (c) => fx(frame(c, product(c.rng, atomX(c.rng, c.fill[0], 'factor'), chain2(c, c.fill[1], c.fill[2])))),
  'l4-produkt-kette2-lin': (c) => fx(frame(c, product(c.rng, linFactor(c.rng), chain2(c, c.fill[0], c.fill[1])))),
  'l4-quotient-kette2': (c) => fx(frame(c, fraction(c.rng, chain2(c, c.fill[1], c.fill[2]), atomX(c.rng, c.fill[0], c.rng.chance(0.5) ? 'num' : 'den')))),
  'l4-quotient-kette2-lin': (c) => fx(frame(c, fraction(c.rng, chain2(c, c.fill[0], c.fill[1]), linFactor(c.rng)))),
  'l4-quotient-produkt-kette': (c) => {
    const top = product(c.rng, atomX(c.rng, c.fill[0], 'factor'), chainLin(c, c.fill[1]))
    const bottom = c.rng.chance(0.5) ? poly(c.rng) : sqrt(add(xPow(2), num(c.rng.int(1, 9))))
    return fx(frame(c, div(top, bottom)))
  },
  'l4-kette-produkt-kette': (c) => fx(frame(c, outerOf(c.rng, c.fill[0], product(c.rng, linFactor(c.rng), chainLin(c, c.fill[1]))))),
  'l4-logarithmisch': (c) => fx(frame(c, powerTower(c, linBase(c.rng), chain2(c, c.fill[0], c.fill[1])))),
  'l4-logarithmisch-produkt': (c) => fx(frame(c, product(c.rng, powerTower(c, linBase(c.rng), linExpo(c.rng)), chain2(c, c.fill[0], c.fill[1])))),
  'l4-implizit': (c) => implicitNested(c, 2),
  'l4-zweite': (c) => second(twiceFrame(c, outerOf(c.rng, c.fill[0], chainLin(c, c.fill[1], true), true))),
  'l4-zweite-poly': (c) => second(twiceFrame(c, product(c.rng, chainLin(c, c.fill[0], true), outerOf(c.rng, c.fill[1], c.rng.chance(0.6) ? xPow(2) : poly(c.rng), true)))),
  // --- Stufe 5
  'l5-kette4': (c) => fx(frame(c, outerOf(c.rng, c.fill[0], chain3(c, c.fill[1], c.fill[2], c.fill[3])))),
  'l5-produkt-kette3': (c) => fx(frame(c, product(c.rng, linFactor(c.rng), chain3(c, c.fill[0], c.fill[1], c.fill[2])))),
  'l5-produkt-kette3-f': (c) => fx(frame(c, product(c.rng, atomX(c.rng, c.fill[0], 'factor'), chain3(c, c.fill[1], c.fill[2], c.fill[3])))),
  'l5-quotient-kette3': (c) => fx(frame(c, fraction(c.rng, chain3(c, c.fill[0], c.fill[1], c.fill[2]), linFactor(c.rng)))),
  'l5-kette-produkt-kette2': (c) => fx(frame(c, outerOf(c.rng, c.fill[0], product(c.rng, linFactor(c.rng), chain2(c, c.fill[1], c.fill[2]))))),
  'l5-logarithmisch': (c) => fx(frame(c, powerTower(c, linBase(c.rng), chain3(c, c.fill[0], c.fill[1], c.fill[2])))),
  'l5-implizit': (c) => implicitNested(c, 3),
  'l5-zweite': (c) => second(twiceFrame(c, outerOf(c.rng, c.fill[0], outerOf(c.rng, c.fill[1], c.rng.chance(0.5) ? xPow(c.rng.int(2, 3)) : poly(c.rng), true), true))),
}

// ------------------------------------------------------------------ Fallen wie in der Klausur (M13 Schritt 4a-2)

// Feste Zahlen, die wie Funktionen aussehen (in jeder Klausur als Falle): ln 3, π², e^π, √2, arctan √π …
const TRAP_CONSTANTS: ReadonlyArray<() => Expr> = [
  () => ln(num(2)),
  () => ln(num(3)),
  () => ln(num(5)),
  () => ln(PI),
  () => pow(PI, num(2)),
  () => pow(PI, num(3)),
  () => exp(PI),
  () => exp(num(2)),
  () => sqrt(num(2)),
  () => sqrt(num(3)),
  () => sqrt(PI),
  () => fn('arctan', sqrt(PI)),
  () => fn('arctan', num(2)),
]
export const trapConstant = (rng: Rng): Expr => rng.pick(TRAP_CONSTANTS)()

const isPlainNumber = (e: Expr) => e.kind === 'num' || (e.kind === 'neg' && e.arg.kind === 'num')

// Summand mit der Konstanten als Faktor: eine Zahl davor wird ersetzt (3x² → π² · x²), ein Minus bleibt. Immer mit Malpunkt,
// damit die Konstante abgesetzt ist (e^{2} \cdot x statt e^{2}x, \arctan(\sqrt{\pi}) \cdot \cosh x)
function timesConstant(t: Expr, c: Expr): Expr {
  if (t.kind === 'neg') return neg(timesConstant(t.arg, c))
  if (t.kind === 'mul' && t.factors[0].kind === 'num') return mulDot(c, mul(...t.factors.slice(1)))
  // \frac{6}{x^2} → \frac{\ln 3}{x^2}
  if (t.kind === 'div' && t.num.kind === 'num') return div(c, t.den)
  return mulDot(c, t)
}

// Summand dazu: manchmal mit Zahl davor, manchmal mit Minus
const trapSummand = (rng: Rng, e: Expr, chance = 0.35): Expr => signed(rng, coef(rng, e, chance), 0.4)

// Die Falle in eine gebaute Aufgabe einbauen; null, wenn es hier nicht geht (dann wird neu gebaut)
function withTrap(c: Ctx, task: DerivativeTask, trap: DerivTrap): DerivativeTask | null {
  if (task.kind !== 'function') return null
  const { rng } = c
  const terms = task.expr.kind === 'add' ? [...task.expr.terms] : [task.expr]
  const has = (b: DerivBlock) => c.combo.includes(b)
  switch (trap) {
    case 'konstante': {
      // statt einer reinen Zahl als Summand: …, + ln 3 am Ende
      const rest = terms.filter((t) => !isPlainNumber(t))
      return fx(add(...rest, signed(rng, trapConstant(rng), 0.4)))
    }
    case 'faktor': {
      // ein Summand mit x bekommt die Konstante als Faktor; ist die Aufgabe keine Summe, die ganze Aufgabe
      const candidates = terms.map((t, i) => (contains(t, 'x') ? i : -1)).filter((i) => i >= 0)
      const i = rng.pick(candidates)
      terms[i] = timesConstant(terms[i], trapConstant(rng))
      return fx(add(...terms))
    }
    case 'x-hoch-e': {
      // x^e und x^π (Potenzregel mit festem Exponenten); ohne Potenzen π^x (Exponentialfunktion mit der Basis π)
      const power = has('potenzen') && (!has('exp') || rng.chance(0.7))
      const term = power ? pow(x, rng.chance(0.65) ? E : PI) : pow(PI, x)
      const added = trapSummand(rng, term)
      return fx(rng.chance(0.5) ? add(added, ...terms) : add(...terms, added))
    }
    case 'quadrat': {
      // sin² x neben sin(x²): beide als Summanden, in zufälliger Reihenfolge
      const names = [...(has('winkel') ? (['sin', 'cos'] as const) : []), ...(has('hyperbel') ? (['sinh', 'cosh'] as const) : [])]
      const name = rng.pick(names)
      const pair = rng.shuffle([pow(fn(name, x), num(2)), fn(name, pow(x, num(2)))]).map((t, k) => (k === 0 ? coef(rng, t, 0.3) : trapSummand(rng, t, 0.3)))
      return fx(add(...terms, ...pair))
    }
    case 'tangens': {
      // Tangens mit innerer Ableitung (Klammer bei 1 + tan²), ohne Kettenregel tan x
      const inner = has('kette') ? linInner(rng) : x
      return fx(add(...terms, trapSummand(rng, fn('tan', inner))))
    }
  }
}

// ------------------------------------------------------------------ Vorher umformen (M13 Schritt 4a-3)

// Faktor im Logarithmus, dessen Logarithmus einfach wird: x³, √x, e^{2x}, (2x + 1)³, √(x² + 4), 3. Gerade Potenzen von x
// nicht: ln(x²) = 2 ln x gilt nur für x > 0 (der Definitionsbereich würde kleiner)
type LnFactor = 'x' | 'e' | 'lin' | 'quad' | 'zahl'
function lnFactor(c: Ctx, kind: LnFactor): Expr {
  const { rng } = c
  switch (kind) {
    case 'x':
      return rng.pick<() => Expr>([() => x, () => xPow(3), () => xPow(3), () => xPow(5), () => sqrt(x), () => sqrt(xPow(3))])()
    case 'e':
      // e^{x²} nur mit Potenzen (abgeleitet braucht x² die Potenzregel)
      return exp(c.combo.includes('potenzen') && rng.chance(0.3) ? add(xPow(2), num(sign(rng) * rng.int(1, 5))) : linInner(rng, true))
    case 'lin': {
      const l = linInner(rng, false, true)
      return rng.pick<() => Expr>([() => l, () => pow(l, num(rng.pick([3, 3, 4, 5]))), () => sqrt(l), () => root(l, 3)])()
    }
    case 'quad': {
      const q = add(xPow(2), num(rng.int(1, 9)))
      return rng.chance(0.5) ? q : rng.chance(0.7) ? sqrt(q) : pow(q, num(rng.int(2, 3)))
    }
    case 'zahl':
      return num(rng.pick([2, 3, 4, 5, 7]))
  }
}

// Reihenfolge im Produkt wie üblich: Zahl, x-Potenz, Klammer, e-Funktion (3x^3\sqrt{2x + 1}e^{2x})
const LN_FACTOR_ORDER: readonly LnFactor[] = ['zahl', 'x', 'lin', 'quad', 'e']
const inOrder = (pairs: Array<[LnFactor, Expr]>) => [...pairs].sort((a, b) => LN_FACTOR_ORDER.indexOf(a[0]) - LN_FACTOR_ORDER.indexOf(b[0])).map(([, e]) => e)

// Logarithmus eines Produkts, eines Bruchs oder einer Wurzel daraus: \ln(x^3e^{2x}), \ln\frac{\sqrt{x}}{x^2 + 4}, \ln\sqrt{xe^{x}}
function lnToSplit(c: Ctx): Expr {
  const { rng } = c
  const has = (b: DerivBlock) => c.combo.includes(b)
  const kinds: LnFactor[] = ['x', 'e', ...(has('kette') ? (['lin'] as const) : []), ...(has('kette') && has('potenzen') ? (['quad'] as const) : [])]
  const [a, b, d] = rng.shuffle(kinds)
  const factor = (k: LnFactor): [LnFactor, Expr] => [k, lnFactor(c, k)]
  const shape = rng.pick(['produkt', 'produkt', 'bruch', 'bruch', 'wurzel', 'zahl'] as const)
  switch (shape) {
    case 'produkt':
      return ln(mul(...inOrder([factor(a), factor(b), ...(d && rng.chance(0.25) ? [factor(d)] : [])])))
    case 'zahl':
      return ln(mul(...inOrder([factor('zahl'), factor(a), ...(rng.chance(0.5) ? [factor(b)] : [])])))
    case 'bruch': {
      const top = d && rng.chance(0.35) ? mul(...inOrder([factor(a), factor(d)])) : lnFactor(c, a)
      return ln(div(top, lnFactor(c, b)))
    }
    case 'wurzel': {
      const inner = rng.chance(0.6) ? mul(...inOrder([factor(a), factor(b)])) : div(lnFactor(c, a), lnFactor(c, b))
      return ln(rng.chance(0.75) ? sqrt(inner) : root(inner, 3))
    }
  }
}

// Wurzeln und Brüche, die man als Potenz schreibt: \frac{5}{x^3}, \frac{4}{\sqrt{x}}, \frac{1}{3x^2}, 2x\sqrt{x},
// \frac{x^2 - 3x + 2}{\sqrt{x}} (aufteilen), mit Kettenregel \frac{5}{(2x + 1)^3}
function powersToWrite(c: Ctx): Expr {
  const { rng } = c
  const n = rng.int(2, 4)
  const k = rng.int(1, 9)
  const options: Array<() => Expr> = [
    () => div(num(k), xPow(n)),
    () => div(num(k), sqrt(x)),
    () => div(num(k), sqrt(xPow(rng.pick([3, 5])))),
    // Zahl im Nenner, gekürzt (nie \frac{5}{5x^2} oder \frac{2}{4\sqrt{x}}; Befund der unabhängigen Prüfung)
    () => {
      const [top, bottom] = rng.pick([[1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [2, 5], [3, 2], [3, 4], [3, 5], [4, 3], [4, 5], [5, 2], [5, 3], [5, 4]])
      return div(num(top), mul(num(bottom), rng.chance(0.5) ? xPow(n) : sqrt(x)))
    },
    () => mul(...(rng.chance(0.4) ? [num(rng.int(2, 6))] : []), rng.chance(0.5) ? x : xPow(rng.int(2, 3)), sqrt(x)),
    () => div(add(xPow(2), times(sign(rng) * rng.int(1, 6), x), num(sign(rng) * rng.int(1, 9))), sqrt(x)),
    () => div(add(xPow(3), rng.chance(0.5) ? times(sign(rng) * rng.int(1, 6), x) : num(sign(rng) * rng.int(1, 9))), xPow(rng.int(1, 2))),
  ]
  if (c.combo.includes('kette')) options.push(() => div(num(k), pow(linInner(rng, false, true), num(n))), () => div(num(k), sqrt(linInner(rng, false, true))))
  return rng.pick(options)()
}

// Den Summanden zum Umformen in eine gebaute Aufgabe einbauen (vor einer Zahl am Ende); null, wenn es hier nicht geht
function withPrepare(c: Ctx, task: DerivativeTask, kind: DerivPrepare): DerivativeTask | null {
  if (task.kind !== 'function') return null
  const { rng } = c
  const terms = task.expr.kind === 'add' ? [...task.expr.terms] : [task.expr]
  const summand = signed(rng, kind === 'ln-zerlegen' ? lnToSplit(c) : powersToWrite(c), 0.3)
  const numbers = terms.length > 1 && isPlainNumber(terms.at(-1)!) ? terms.splice(-1) : []
  const expr = rng.chance(0.5) ? add(summand, ...terms, ...numbers) : add(...terms, summand, ...numbers)
  return { kind: 'function', expr, prepare: kind === 'ln-zerlegen' ? 'ln' : 'potenz' }
}

// Hat die umgeformte Funktion überall dort, wo die Aufgabe definiert ist, denselben Wert? Sonst verkleinerte das Umformen den
// Definitionsbereich (ln((x − 1)(x + 2)) ist auch für x < −2 definiert, ln(x − 1) + ln(x + 2) nicht)
function sameOnDomain(f: Expr, g: Expr): boolean {
  let defined = 0
  for (const p of TAME_GRID) {
    const fv = evaluate(f, p)
    if (!Number.isFinite(fv)) continue
    defined++
    const gv = evaluate(g, p)
    if (!Number.isFinite(gv) || Math.abs(fv - gv) > 1e-8 * Math.max(1, Math.abs(fv))) return false
  }
  return defined >= 20
}

// ------------------------------------------------------------------ Prüfen und bauen

// Höchstlänge der Aufgabe und des Ergebnisses (LaTeX-Zeichen) je Stufe; das Handy verkleinert lange Formeln (FitWidth)
const MAX_TASK = [0, 64, 72, 80, 92, 104]
// Aufgaben zum Umformen dürfen etwas länger sein: Der Summand im Logarithmus wird danach kurz
const PREPARE_EXTRA = 16
const MAX_RESULT = [0, 150, 190, 230, 300, 360]

// Steckt eine entartete Verkettung im Term (e^{ln …}, ln(e^{…}), sin(arcsin …), √(x²), (e^x)^3 …)?
function degenerate(e: Expr): boolean {
  const inner = (outer: Family, arg: Expr) => DEGENERATE.some(([a, b]) => a === outer && b === family(arg))
  switch (e.kind) {
    case 'fn':
      return inner(family(e), e.arg) || degenerate(e.arg)
    case 'log':
      return inner('log', e.arg) || degenerate(e.arg)
    case 'root':
      return inner('pow', e.arg) || degenerate(e.arg)
    case 'pow':
      if (!contains(e.base, 'x') && !contains(e.base, 'y')) return inner('exp', e.exp) || degenerate(e.exp)
      return (contains(e.exp, 'x') || contains(e.exp, 'y') ? false : inner('pow', e.base)) || degenerate(e.base) || degenerate(e.exp)
    case 'add':
      return e.terms.some(degenerate)
    case 'mul':
      return e.factors.some(degenerate)
    case 'neg':
      return degenerate(e.arg)
    case 'div':
      return degenerate(e.num) || degenerate(e.den)
    default:
      return false
  }
}

const sameSet = (a: ReadonlySet<DerivBlock>, b: readonly DerivBlock[]) => a.size === b.length && b.every((x) => a.has(x))

// Winkelfunktion einer hohen Potenz wie \sin((3x − 8)^5) oder von etwas mit sinh oder cosh wie \tan(\sqrt{\sinh(6x)}):
// schwingt wild und kommt so nirgends vor
const hasHyperbolic = (e: Expr): boolean => {
  switch (e.kind) {
    case 'fn':
      return e.name === 'sinh' || e.name === 'cosh' || hasHyperbolic(e.arg)
    case 'log':
    case 'root':
    case 'neg':
      return hasHyperbolic(e.arg)
    case 'pow':
      return hasHyperbolic(e.base) || hasHyperbolic(e.exp)
    case 'add':
      return e.terms.some(hasHyperbolic)
    case 'mul':
      return e.factors.some(hasHyperbolic)
    case 'div':
      return hasHyperbolic(e.num) || hasHyperbolic(e.den)
    default:
      return false
  }
}
// kx + b als Zahlen (k, b), sonst null
function linearCoeffs(e: Expr): { k: number; b: number } | null {
  const value = (n: Expr) => (n.kind === 'num' ? Number(n.value.n) / Number(n.value.d) : null)
  switch (e.kind) {
    case 'var':
      return e.name === 'x' ? { k: 1, b: 0 } : null
    case 'neg': {
      const inner = linearCoeffs(e.arg)
      return inner && { k: -inner.k, b: -inner.b }
    }
    case 'mul': {
      if (e.factors.length !== 2) return null
      const c = value(e.factors[0])
      return c !== null && e.factors[1].kind === 'var' ? { k: c, b: 0 } : null
    }
    case 'add': {
      let k = 0
      let b = 0
      for (const t of e.terms) {
        const c = value(t) ?? (t.kind === 'neg' ? value(t.arg) && -value(t.arg)! : null)
        if (c !== null) {
          b += c
          continue
        }
        const lin = linearCoeffs(t)
        if (!lin) return null
        k += lin.k
        b += lin.b
      }
      return { k, b }
    }
    default:
      return null
  }
}

// Wie schnell wächst ein Term für große x? 0 beschränkt (sin, arctan, Zahl), 1 langsam (ln, Wurzel), 2 linear, 3 schnell
// (Potenzen ab x², e hoch etwas Wachsendes, sinh, cosh, tan)
function growth(e: Expr): number {
  switch (e.kind) {
    case 'num':
    case 'const':
      return 0
    case 'var':
      return 2
    case 'neg':
      return growth(e.arg)
    case 'add':
      return Math.max(...e.terms.map(growth))
    case 'mul':
      return Math.max(...e.factors.map(growth))
    case 'div':
      // der Nenner bremst eher, er macht nichts schneller
      return growth(e.num)
    case 'root':
      return Math.min(growth(e.arg), 1)
    case 'log':
      return Math.min(growth(e.arg), 1)
    case 'fn':
      switch (e.name) {
        case 'sin':
        case 'cos':
        case 'tanh':
        case 'arctan':
        case 'arcsin':
        case 'arccos':
          return 0
        case 'sinh':
        case 'cosh':
        case 'tan':
        case 'cot':
          return 3
        default:
          return Math.min(growth(e.arg), 1)
      }
    case 'pow': {
      if (!contains(e.base, 'x')) {
        // e^{…}: e^{±x}, e^{2x + 1} gelten noch als linear, e^{x²}, e^{3x} als schnell
        const inner = growth(e.exp)
        if (inner <= 1) return inner
        const lin = linearCoeffs(e.exp)
        return lin && Math.abs(lin.k) <= 2 && Math.abs(lin.b) <= 3 ? 2 : 3
      }
      const n = e.exp.kind === 'num' ? Number(e.exp.value.n) / Number(e.exp.value.d) : 2
      return n >= 2 ? 3 : growth(e.base)
    }
  }
}

// e hoch etwas Schnelles im Argument einer Winkelfunktion: \sin(e^{x^2 + 3x}) schwingt wild
function fastExp(e: Expr): boolean {
  switch (e.kind) {
    case 'pow':
      if (!contains(e.base, 'x') && contains(e.exp, 'x') && growth(e) >= 3) return true
      return fastExp(e.base) || fastExp(e.exp)
    case 'fn':
    case 'log':
    case 'root':
    case 'neg':
      return fastExp(e.arg)
    case 'add':
      return e.terms.some(fastExp)
    case 'mul':
      return e.factors.some(fastExp)
    case 'div':
      return fastExp(e.num) || fastExp(e.den)
    default:
      return false
  }
}

// Kommt die Funktion im Term vor?
function hasFn(e: Expr, name: string): boolean {
  switch (e.kind) {
    case 'fn':
      return e.name === name || hasFn(e.arg, name)
    case 'log':
      return hasFn(e.base, name) || hasFn(e.arg, name)
    case 'root':
    case 'neg':
      return hasFn(e.arg, name)
    case 'pow':
      return hasFn(e.base, name) || hasFn(e.exp, name)
    case 'add':
      return e.terms.some((t) => hasFn(t, name))
    case 'mul':
      return e.factors.some((f) => hasFn(f, name))
    case 'div':
      return hasFn(e.num, name) || hasFn(e.den, name)
    default:
      return false
  }
}

// Logarithmus von tanh (auch verschoben): fast überall winzig, die Ableitung riesig
const logOfTanh = (arg: Expr): boolean =>
  (arg.kind === 'fn' && arg.name === 'tanh') || (arg.kind === 'add' && arg.terms.some((t) => t.kind === 'fn' && t.name === 'tanh'))

function wild(e: Expr): boolean {
  switch (e.kind) {
    case 'fn':
      if (e.name === 'ln' && logOfTanh(e.arg)) return true
      // \arccos(\sqrt{\tanh(3x + 6)}): \tanh ist schnell fast 1, dann rechnet die Zahlendarstellung nur noch in Stufen
      if ((e.name === 'arcsin' || e.name === 'arccos') && hasFn(e.arg, 'tanh')) return true
      if (e.name === 'sin' || e.name === 'cos' || e.name === 'tan') {
        if (hasHyperbolic(e.arg) || fastExp(e.arg)) return true
        if (e.arg.kind === 'pow' && e.arg.base.kind === 'add') {
          const n = e.arg.exp.kind === 'num' ? Number(e.arg.exp.value.n) / Number(e.arg.exp.value.d) : 0
          if (n >= 3) return true
        }
      }
      return wild(e.arg)
    case 'log':
      return logOfTanh(e.arg) || wild(e.arg)
    case 'root':
    case 'neg':
      return wild(e.arg)
    case 'pow':
      return wild(e.base) || wild(e.exp)
    case 'add':
      return e.terms.some(wild)
    case 'mul':
      return e.factors.some(wild)
    case 'div':
      return wild(e.num) || wild(e.den)
    default:
      return false
  }
}

// Werte, mit denen man rechnen und vergleichen kann: an genug Stellen weder winzig noch riesig (sonst lassen sich typische
// Fehler nicht sicher von der Lösung unterscheiden, und es entstehen Schritte ohne falsche Antwort, z. B. bei e^{x(6x + 4)^2})
// Dazu definiert nahe 0 (nicht erst für x > 9 wie bei \ln(\tanh((x − 9)^3))).
// Gezählt auf einem festen Raster von −10 bis 10 (nicht an wenigen Zufallsstellen, sonst rutschen Aufgaben wie
// 8e^{x^3 + 6}\sinh(6x + 8) mit Glück durch): Von den Stellen, an denen alles definiert ist, liegen mindestens 30 % bei
// |x| ≤ 6 und haben dort brauchbare Werte.
const informative = (v: number) => Math.abs(v) >= 1e-4 && Math.abs(v) <= 1e10
const TAME_GRID = Array.from({ length: 161 }, (_, i) => ({ x: -10 + i * 0.125 + 0.0137 }))
function tame(terms: readonly Expr[]): boolean {
  let defined = 0
  let good = 0
  for (const p of TAME_GRID) {
    const values = terms.map((t) => evaluate(t, p))
    if (values.some(Number.isNaN)) continue
    defined++
    if (Math.abs(p.x) <= 6 && values.every(informative)) good++
  }
  return defined > 0 && good >= defined * 0.3
}

// Gegenprobe beim Bauen: An genug Stellen passt der Differenzenquotient zur Ableitung der Engine (bei wild schwingenden
// Funktionen wie \cos(e^{2x}) für x > 0 klappt das kaum, solche Aufgaben fallen weg)
function agrees(f: Expr, df: Expr, points: readonly Record<string, number>[]): boolean {
  let ok = 0
  for (const p of points) {
    const h = 1e-4 * Math.max(1, Math.abs(p.x))
    const approx = (evaluate(f, { x: p.x + h }) - evaluate(f, { x: p.x - h })) / (2 * h)
    const exact = evaluate(df, p)
    if (Number.isFinite(approx) && Number.isFinite(exact) && Math.abs(exact) <= 1e8 && Math.abs(approx - exact) <= 1e-3 * Math.max(1, Math.abs(exact))) ok++
  }
  return ok >= points.length * 0.4
}

// Ist die Aufgabe brauchbar? Bausteine und Stufe wie geplant, auf einem echten Bereich definiert, nicht zu lang
export function isGoodDerivative(task: DerivativeTask, entry: DerivEntry, level: Level, rng: Rng): boolean {
  const term = task.kind === 'implicit' ? null : task.expr
  // Vorher umformen (M13 Schritt 4a-3): Abgeleitet wird die umgeformte Funktion (work); sie gilt im ganzen Definitionsbereich
  // der Aufgabe. Ohne Umformen ist work die Aufgabe selbst, und alles läuft wie vorher
  const prepared = task.kind === 'function' && task.prepare ? prepareExpr(task.expr, task.prepare) : null
  if (task.kind === 'function' && task.prepare && (!prepared || !sameOnDomain(task.expr, prepared.result))) return false
  const work = prepared?.result ?? term
  if (term && (degenerate(work!) || wild(term) || (prepared && wild(work!)))) return false
  if (task.kind === 'implicit' && (degenerate(task.equation.lhs) || degenerate(task.equation.rhs))) return false
  const latex = task.kind === 'implicit' ? equationToLatex(task.equation) : toLatex(task.expr)
  if (latex.length > MAX_TASK[level] + (prepared ? PREPARE_EXTRA : 0)) return false
  let profile
  try {
    profile = derivativeProfile(task)
  } catch {
    return false
  }
  if (!sameSet(profile.blocks, entry.combo) || levelOfProfile(profile) !== level) return false
  if (task.kind === 'implicit') return goodImplicit(task.equation, level)
  const first = derive(work!)
  const results = task.kind === 'second' ? [first.result, derive(first.result).result] : [first.result]
  if (toLatex(results.at(-1)!).length > MAX_RESULT[level]) return false
  const points = samplePoints(prepared ? [term!, work!, ...results] : [term!, ...results], rng, 20)
  // auch jeder Summand für sich (bei e^{(2x + 7)(5x - 5)^3} + 3e^x trägt sonst der zweite die Werte, der erste Schritt nicht)
  const summands = work!.kind === 'add' ? work!.terms : []
  if (points.length < 20 || !tame([term!, ...(prepared ? [work!] : []), ...summands, ...results])) return false
  // die Ableitung der umgeformten Funktion passt auch zur Aufgabe selbst
  if (!agrees(term!, first.result, points) || (task.kind === 'second' && !agrees(first.result, results[1], points))) return false
  // Die (zweite) Ableitung ist nicht überall 0
  return points.some((p) => Math.abs(evaluate(results.at(-1)!, p)) > 1e-6)
}

function goodImplicit(equation: Equation, level: Level): boolean {
  const d = deriveImplicit(equation)
  if (!d.result || toLatex(d.result).length > MAX_RESULT[level]) return false
  // y' hängt von x oder y ab (sonst ist die Kurve eine Gerade)
  if (!contains(d.result, 'x') && !contains(d.result, DEPENDENT)) return false
  const points = implicitCurvePoints(equation, 'bauen', 10)
  if (points.length < 10) return false
  // auf der Kurve nicht überall dieselbe Steigung (x² = x²y ist nur die Gerade y = 1)
  const slopes = points.map((p) => evaluate(d.result!, p)).filter(Number.isFinite)
  return slopes.length >= 8 && Math.max(...slopes) - Math.min(...slopes) > 1e-6 * Math.max(1, ...slopes.map(Math.abs))
}

// trap: Falle der Aufgabe (M13 Schritt 4a-2), null ohne Falle; prepare: Summand zum Umformen (M13 Schritt 4a-3)
export type BlockDerivativeTask = {
  readonly task: DerivativeTask
  readonly entry: DerivEntry
  readonly trap: DerivTrap | null
  readonly prepare: DerivPrepare | null
}

const MAX_TRIES = 400

// Aufgabe zur Nummer mit Hauptbaustein: Bauplan aus derivativePlan, dann bauen, bis die Prüfung passt (eigener Zufall).
// Die Falle steht vorher fest (derivativeTrap, eigener Zufall); ohne Falle entsteht dieselbe Aufgabe wie vor Schritt 4a-2.
export function buildBlockDerivative(main: DerivBlock, level: Level, s: number): BlockDerivativeTask {
  const entry = derivativePlan(main, level, s)
  if (!entry) throw new Error(`Kein Bauplan für ${main} in Stufe ${level}`)
  const trap = derivativeTrap(entry, main, level, s)
  // Umformen steht wie die Falle vorher fest, nur bei Nummern ohne Falle (seit M13 Schritt 4a-3)
  const prepare = derivativePrepare(entry, main, level, s)
  return { task: buildFromEntry(entry, createRng(`ableiten:${main}:${level}:${s}`), trap, prepare), entry, trap, prepare }
}

// Aufgabe zu einem Bauplan mit Belegung (auch für Tests, die jede Belegung bauen), wahlweise mit Falle oder Summand zum
// Umformen
export function buildFromEntry(entry: DerivEntry, rng: Rng, trap: DerivTrap | null = null, prepare: DerivPrepare | null = null): DerivativeTask {
  const level = entry.recipe.level
  const build = BUILDERS[entry.recipe.id]
  const ctx: Ctx = { rng, fill: entry.fill, level, combo: entry.combo }
  let last: DerivativeTask | null = null
  for (let i = 0; i < MAX_TRIES; i++) {
    const built = build(ctx)
    const task = trap ? withTrap(ctx, built, trap) : prepare ? withPrepare(ctx, built, prepare) : built
    if (!task) continue
    last = task
    if (isGoodDerivative(task, entry, level, rng)) return task
  }
  throw new Error(
    `Keine Aufgabe für ${entry.recipe.id} (${entry.fill.join(', ')}${trap ? `, Falle ${trap}` : ''}${prepare ? `, umformen ${prepare}` : ''}) nach ${MAX_TRIES} Versuchen: ${last ? describe(last) : ''}`,
  )
}

const describe = (task: DerivativeTask) => (task.kind === 'implicit' ? equationToLatex(task.equation) : toLatex(task.expr))

export const BUILDER_IDS = Object.keys(BUILDERS)
