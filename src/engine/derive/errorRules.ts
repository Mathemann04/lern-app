import { clearlyDifferentLists } from '../check/numeric.ts'
import { contains, key } from '../expr/compare.ts'
import { type Env, evaluate } from '../expr/evaluate.ts'
import { finalForm } from '../expr/finalForm.ts'
import { sampleEnvs, samplePoints } from '../expr/sample.ts'
import { substitute } from '../expr/substitute.ts'
import {
  type Expr,
  add,
  asRational,
  cos,
  div,
  exp,
  fn,
  ln,
  mul,
  mulDot,
  neg,
  num,
  pow,
  root,
  sin,
  sqrt,
  sub,
  tan,
  variable,
} from '../expr/types.ts'
import { createRng } from '../random/rng.ts'
import { isInteger, isOne, rat, ratAbs, ratAdd, ratSign, ratSub, ONE } from '../rational.ts'
import { type Derivation, PLACEHOLDER, allNodes, derive, primeOf } from './derive.ts'
import type { RuleId } from './rules.ts'

// Fehlerregeln: typische Denkfehler als falsche Anwendung einer Regel an genau einer
// Stelle. Daraus entstehen die falschen Antwortoptionen und die Fehlerdiagnose.
// Katalog mit Beispielen: docs/PLAN-M1.md, „Katalog der Fehlerregeln".

export type ErrorRule = {
  readonly id: string
  readonly rule: RuleId
  // kurze Bezeichnung, z. B. „Ableitungen multipliziert"; Zeichen wie $y$ als Formel (Text mit $…$)
  readonly name: string
  // der Fehler als Formel (LaTeX), z. B. (u \cdot v)' = u' \cdot v'
  readonly wrongFormula: string
  // falsches Ergebnis an diesem Knoten, oder null, wenn die Regel hier nicht passt
  apply(node: Derivation): Expr | null
}

const X = (node: Derivation) => variable(node.variable)
const childResult = (node: Derivation, index: number) => node.children[index].result

// Exponent der Potenzregel als Zahl
function powerExponent(node: Derivation) {
  return node.parts.exponent ? asRational(node.parts.exponent) : null
}

// Fester Exponent ohne Bruch wie e oder π (x^e, x^π; Falle der Klausur, M13 Schritt 4a-2)
export function symbolicExponent(node: Derivation): Expr | null {
  const e = node.parts.exponent
  if (!e || asRational(e) || contains(e, node.variable) || (node.dependent !== undefined && contains(e, node.dependent))) return null
  return e
}

const POWER_ON_NAME = new Set(['sin', 'cos', 'tan', 'cot', 'sinh', 'cosh', 'tanh'])

// Konstante wie x abgeleitet (M13 Schritt 4a-2, Falle der Klausur): Die Zahl, von der die Konstante abhängt, wird wie x
// behandelt, nur die äußere Regel ohne Kettenregel: (ln 3)' = 1/3, (π²)' = 2π, (e^π)' = π e^{π − 1}, (√2)' = 1/(2√2),
// (arctan √π)' = 1/(1 + π). Für reine Zahlen, π und e allein gibt es den Fehler nicht (null).
const T = 't'
export function constantAsVariable(c: Expr): Expr | null {
  const free = constantOnly
  const at = (pattern: Expr, value: Expr) => finalForm(substitute(derive(pattern, T).result, T, value))
  switch (c.kind) {
    case 'neg': {
      // −ln 5 als Summand: (−ln 5)' = −1/5
      const inner = constantAsVariable(c.arg)
      return inner && finalForm(neg(inner))
    }
    case 'fn':
      return free(c.arg) ? at(fn(c.name, variable(T)), c.arg) : null
    case 'log':
      return free(c.arg) && free(c.base) ? at({ kind: 'log', base: c.base, arg: variable(T) }, c.arg) : null
    case 'root':
      return free(c.arg) ? at(root(variable(T), c.index), c.arg) : null
    case 'pow':
      // Basis wie x: (π²)' = 2π, (e^π)' = π e^{π − 1}; zwei reine Zahlen (2³ = 8) sind keine Falle
      if (!free(c.base) || !free(c.exp) || (asRational(c.base) !== null && asRational(c.exp) !== null)) return null
      return at(pow(variable(T), c.exp), c.base)
    default:
      return null
  }
}

// Enthält der Term nur Zahlen, e und π (keine Buchstaben)?
function constantOnly(e: Expr): boolean {
  switch (e.kind) {
    case 'num':
    case 'const':
      return true
    case 'var':
      return false
    case 'add':
      return e.terms.every(constantOnly)
    case 'mul':
      return e.factors.every(constantOnly)
    case 'neg':
    case 'root':
    case 'fn':
      return constantOnly(e.arg)
    case 'div':
      return constantOnly(e.num) && constantOnly(e.den)
    case 'pow':
      return constantOnly(e.base) && constantOnly(e.exp)
    case 'log':
      return constantOnly(e.base) && constantOnly(e.arg)
  }
}

export const ERROR_RULES: readonly ErrorRule[] = [
  {
    id: 'power-exponent-not-reduced',
    rule: 'power',
    name: 'Exponent nicht verringert',
    wrongFormula: "(x^n)' = n \\cdot x^n",
    apply(node) {
      // auch für x selbst: (x)' = x statt 1; seit M13 Schritt 4a-2 auch für x^e: e · x^e
      const r = powerExponent(node)
      const c = r ? null : symbolicExponent(node)
      if (c) return mul(c, pow(node.parts.base!, c))
      if (!r || r.n === 0n) return null
      return mul(num(r), pow(node.parts.base!, num(r)))
    },
  },
  {
    id: 'power-negative-wrong-direction',
    rule: 'power',
    name: 'Bei negativem Exponenten in die falsche Richtung gezählt',
    wrongFormula: "(x^{-n})' = -n \\cdot x^{-n+1}",
    apply(node) {
      const r = powerExponent(node)
      if (!r || ratSign(r) >= 0) return null
      return mul(num(r), pow(node.parts.base!, num(ratAdd(r, ONE))))
    },
  },
  {
    id: 'power-sign-forgotten',
    rule: 'power',
    name: 'Vorzeichen des negativen Exponenten vergessen',
    wrongFormula: "(x^{-n})' = n \\cdot x^{-n-1}",
    apply(node) {
      const r = powerExponent(node)
      if (!r || ratSign(r) >= 0) return null
      return mul(num(ratAbs(r)), pow(node.parts.base!, num(ratSub(r, ONE))))
    },
  },
  {
    id: 'power-root-factor-forgotten',
    rule: 'power',
    name: 'Bei der Wurzel den Vorfaktor vergessen',
    wrongFormula: "(\\sqrt{x})' = \\frac{1}{\\sqrt{x}}",
    apply(node) {
      const r = powerExponent(node)
      if (!r || r.n !== 1n || r.d === 1n) return null
      return pow(node.parts.base!, num(ratSub(r, ONE)))
    },
  },
  {
    id: 'power-fraction-numerator-only',
    rule: 'power',
    name: 'Bei gebrochenem Exponenten 1 nur vom Zähler abgezogen',
    wrongFormula: "\\left(x^{\\frac{p}{q}}\\right)' = \\frac{p}{q} \\cdot x^{\\frac{p-1}{q}}",
    apply(node) {
      const r = powerExponent(node)
      if (!r || isInteger(r)) return null
      return mul(num(r), pow(node.parts.base!, num(rat(r.n - 1n, r.d))))
    },
  },
  {
    id: 'power-exponent-not-multiplied',
    rule: 'power',
    name: 'Exponent nicht als Faktor nach vorne geholt',
    wrongFormula: "(x^n)' = x^{n-1}",
    apply(node) {
      const r = powerExponent(node)
      // seit M13 Schritt 4a-2 auch für x^e: x^{e − 1}
      const c = r ? null : symbolicExponent(node)
      if (c) return pow(node.parts.base!, sub(c, num(1)))
      if (!r || r.n === 0n || isOne(r)) return null
      return pow(node.parts.base!, num(ratSub(r, ONE)))
    },
  },
  {
    id: 'factor-forgotten',
    rule: 'constantFactor',
    name: 'Faktor vergessen',
    wrongFormula: "(c \\cdot u)' = u'",
    apply(node) {
      const c = node.parts.factor ? asRational(node.parts.factor) : null
      if (c && isOne(ratAbs(c))) return null
      return childResult(node, 0)
    },
  },
  {
    id: 'constant-summand-kept',
    rule: 'sum',
    name: 'Konstanter Summand bleibt stehen',
    wrongFormula: "(u + c)' = u' + c",
    apply(node) {
      const hasConstant = node.children.some((c) => c.rule === 'constant' && !(c.input.kind === 'num' && c.input.value.n === 0n))
      if (!hasConstant) return null
      return add(...node.children.map((c) => (c.rule === 'constant' ? c.input : c.result)))
    },
  },
  {
    id: 'exp-power-rule',
    rule: 'exp',
    name: 'Potenzregel auf die e-Funktion angewendet',
    wrongFormula: "(e^x)' = x \\cdot e^{x-1}",
    apply: (node) => mul(X(node), exp(sub(X(node), num(1)))),
  },
  {
    id: 'sin-sign',
    rule: 'sin',
    name: 'Vorzeichen beim Sinus falsch',
    wrongFormula: "(\\sin x)' = -\\cos x",
    apply: (node) => neg(cos(X(node))),
  },
  {
    id: 'cos-sign',
    rule: 'cos',
    name: 'Minuszeichen beim Kosinus vergessen',
    wrongFormula: "(\\cos x)' = \\sin x",
    apply: (node) => sin(X(node)),
  },
  {
    id: 'ln-like-exp',
    rule: 'ln',
    name: 'Wie die e-Funktion behandelt',
    wrongFormula: "(\\ln x)' = \\ln x",
    apply: (node) => ln(X(node)),
  },
  {
    id: 'ln-reciprocal-of-ln',
    rule: 'ln',
    name: 'Kehrwert des Logarithmus statt Kehrwert von $x$',
    wrongFormula: "(\\ln x)' = \\frac{1}{\\ln x}",
    apply: (node) => div(num(1), ln(X(node))),
  },
  {
    id: 'product-derivatives-multiplied',
    rule: 'product',
    name: 'Ableitungen der Faktoren multipliziert',
    wrongFormula: "(u \\cdot v)' = u' \\cdot v'",
    apply: (node) => mulDot(childResult(node, 0), childResult(node, 1)),
  },
  {
    id: 'product-second-summand-missing',
    rule: 'product',
    name: 'Zweiter Summand der Produktregel fehlt',
    wrongFormula: "(u \\cdot v)' = u' \\cdot v",
    apply: (node) => mulDot(childResult(node, 0), node.parts.v!),
  },
  {
    id: 'product-minus',
    rule: 'product',
    name: 'Minus statt Plus (mit Quotientenregel verwechselt)',
    wrongFormula: "(u \\cdot v)' = u' \\cdot v - u \\cdot v'",
    apply: (node) =>
      add(mulDot(childResult(node, 0), node.parts.v!), neg(mulDot(node.parts.u!, childResult(node, 1)))),
  },
  {
    id: 'quotient-numerator-swapped',
    rule: 'quotient',
    name: 'Reihenfolge im Zähler vertauscht',
    wrongFormula: "\\left(\\frac{u}{v}\\right)' = \\frac{u \\cdot v' - u' \\cdot v}{v^2}",
    apply: ({ parts, children }) =>
      div(add(mulDot(parts.u!, children[1].result), neg(mulDot(children[0].result, parts.v!))), pow(parts.v!, num(2))),
  },
  {
    id: 'quotient-denominator-not-squared',
    rule: 'quotient',
    name: 'Nenner nicht quadriert',
    wrongFormula: "\\left(\\frac{u}{v}\\right)' = \\frac{u' \\cdot v - u \\cdot v'}{v}",
    apply: ({ parts, children }) =>
      div(add(mulDot(children[0].result, parts.v!), neg(mulDot(parts.u!, children[1].result))), parts.v!),
  },
  {
    id: 'quotient-separately',
    rule: 'quotient',
    name: 'Zähler und Nenner einzeln abgeleitet',
    wrongFormula: "\\left(\\frac{u}{v}\\right)' = \\frac{u'}{v'}",
    apply: ({ children }) => div(children[0].result, children[1].result),
  },
  {
    id: 'chain-inner-forgotten',
    rule: 'chain',
    name: 'Innere Ableitung vergessen',
    wrongFormula: "\\bigl(f(g(x))\\bigr)' = f'(g(x))",
    apply: ({ parts, children }) => substitute(children[0].result, PLACEHOLDER, parts.inner!),
  },
  {
    id: 'chain-outer-wrong-argument',
    rule: 'chain',
    name: 'Äußere Ableitung an der falschen Stelle ausgewertet',
    wrongFormula: "\\bigl(f(g(x))\\bigr)' = f'(x) \\cdot g'(x)",
    apply: (node) => mulDot(substitute(childResult(node, 0), PLACEHOLDER, X(node)), childResult(node, 1)),
  },
  {
    id: 'chain-inner-derivative-substituted',
    rule: 'chain',
    name: 'Innere Ableitung in die äußere Ableitung eingesetzt',
    wrongFormula: "\\bigl(f(g(x))\\bigr)' = f'(g'(x))",
    apply: (node) => substitute(childResult(node, 0), PLACEHOLDER, childResult(node, 1)),
  },
  {
    id: 'chain-times-inner-function',
    rule: 'chain',
    name: 'Mit der inneren Funktion statt mit der inneren Ableitung multipliziert',
    wrongFormula: "\\bigl(f(g(x))\\bigr)' = f'(g(x)) \\cdot g(x)",
    apply: ({ parts, children }) => mulDot(substitute(children[0].result, PLACEHOLDER, parts.inner!), parts.inner!),
  },
  {
    id: 'notation-power-on-name',
    rule: 'chain',
    name: 'Potenz am Funktionsnamen als Potenz des Arguments gelesen',
    wrongFormula: "(\\sin^2 x)' = \\bigl(\\sin(x^2)\\bigr)'",
    apply(node) {
      const { input } = node
      if (input.kind !== 'pow' || input.base.kind !== 'fn' || !POWER_ON_NAME.has(input.base.name)) return null
      const n = asRational(input.exp)
      if (!n || !isInteger(n) || ratSign(n) <= 0) return null
      return derive(fn(input.base.name, pow(input.base.arg, input.exp)), node.variable).result
    },
  },
  {
    id: 'exp-base-power-rule',
    rule: 'expBase',
    name: 'Potenzregel auf die Exponentialfunktion angewendet',
    wrongFormula: "(a^x)' = x \\cdot a^{x-1}",
    apply: (node) => mul(X(node), pow(node.parts.base!, sub(X(node), num(1)))),
  },
  {
    id: 'exp-base-ln-forgotten',
    rule: 'expBase',
    name: 'Faktor $\\ln a$ vergessen',
    wrongFormula: "(a^x)' = a^x",
    apply: (node) => pow(node.parts.base!, X(node)),
  },
  {
    id: 'log-base-ln-forgotten',
    rule: 'logBase',
    name: 'Faktor $\\ln a$ im Nenner vergessen',
    wrongFormula: "(\\log_a x)' = \\frac{1}{x}",
    apply: (node) => div(num(1), X(node)),
  },
  {
    id: 'tan-sin-cos-swapped',
    rule: 'tan',
    name: 'Sinus und Kosinus im Nenner vertauscht',
    wrongFormula: "(\\tan x)' = \\frac{1}{\\sin^2 x}",
    apply: (node) => div(num(1), pow(sin(X(node)), num(2))),
  },
  {
    id: 'arctan-sign',
    rule: 'arctan',
    name: 'Vorzeichen im Nenner falsch',
    wrongFormula: "(\\arctan x)' = \\frac{1}{1 - x^2}",
    apply: (node) => div(num(1), sub(num(1), pow(X(node), num(2)))),
  },
  {
    id: 'arctan-arcsin',
    rule: 'arctan',
    name: 'Mit dem Arkussinus verwechselt',
    wrongFormula: "(\\arctan x)' = \\frac{1}{\\sqrt{1 - x^2}}",
    apply: (node) => div(num(1), sqrt(sub(num(1), pow(X(node), num(2))))),
  },
  {
    id: 'logarithmic-power-rule',
    rule: 'logarithmic',
    name: 'Potenzregel angewendet, obwohl der Exponent von $x$ abhängt',
    wrongFormula: "(x^x)' = x \\cdot x^{x-1}",
    apply(node) {
      const { u, v } = node.parts
      return mulDot(v!, pow(u!, sub(v!, num(1))), derive(u!, node.variable).result)
    },
  },
  {
    id: 'logarithmic-as-exponential',
    rule: 'logarithmic',
    name: 'Wie eine Exponentialfunktion abgeleitet',
    wrongFormula: "(x^x)' = x^x \\cdot \\ln x",
    apply(node) {
      const { u, v } = node.parts
      return mulDot(pow(u!, v!), ln(u!), derive(v!, node.variable).result)
    },
  },
  {
    id: 'arccos-sign',
    rule: 'arccos',
    name: 'Minuszeichen beim Arkuskosinus vergessen',
    wrongFormula: "(\\arccos x)' = \\frac{1}{\\sqrt{1 - x^2}}",
    apply: (node) => div(num(1), sqrt(sub(num(1), pow(X(node), num(2))))),
  },
  {
    id: 'cosh-sign',
    rule: 'cosh',
    name: 'Minuszeichen wie beim Kosinus gesetzt',
    wrongFormula: "(\\cosh x)' = -\\sinh x",
    apply: (node) => neg(fn('sinh', X(node))),
  },
  {
    id: 'logarithmic-factor-forgotten',
    rule: 'logarithmic',
    name: 'Am Ende nicht mit der Funktion malgenommen',
    wrongFormula: "(u^v)' = (v \\cdot \\ln u)'",
    // nur die Ableitung von v · ln u, ohne den Faktor u^v
    apply: (node) => node.children[0].result,
  },
  {
    id: 'sinh-sign',
    rule: 'sinh',
    name: 'Minuszeichen beim Sinus hyperbolicus gesetzt',
    wrongFormula: "(\\sinh x)' = -\\cosh x",
    apply: (node) => neg(fn('cosh', X(node))),
  },
  {
    id: 'tanh-like-tan',
    rule: 'tanh',
    name: 'Mit dem Tangens verwechselt',
    wrongFormula: "(\\tanh x)' = \\frac{1}{\\cos^2 x}",
    apply: (node) => div(num(1), pow(cos(X(node)), num(2))),
  },
  {
    id: 'tanh-sinh-cosh-swapped',
    rule: 'tanh',
    name: 'Sinus hyperbolicus statt Kosinus hyperbolicus im Nenner',
    wrongFormula: "(\\tanh x)' = \\frac{1}{\\sinh^2 x}",
    apply: (node) => div(num(1), pow(fn('sinh', X(node)), num(2))),
  },
  {
    id: 'arcsin-arccos',
    rule: 'arcsin',
    name: 'Mit dem Arkuskosinus verwechselt',
    wrongFormula: "(\\arcsin x)' = -\\frac{1}{\\sqrt{1 - x^2}}",
    apply: (node) => neg(div(num(1), sqrt(sub(num(1), pow(X(node), num(2)))))),
  },
  {
    id: 'arcsin-root-sign',
    rule: 'arcsin',
    name: 'Plus statt Minus unter der Wurzel',
    wrongFormula: "(\\arcsin x)' = \\frac{1}{\\sqrt{1 + x^2}}",
    apply: (node) => div(num(1), sqrt(add(num(1), pow(X(node), num(2))))),
  },
  {
    id: 'arsinh-arcosh',
    rule: 'arsinh',
    name: 'Mit dem Areakosinus hyperbolicus verwechselt',
    wrongFormula: "(\\operatorname{arsinh} x)' = \\frac{1}{\\sqrt{x^2 - 1}}",
    apply: (node) => div(num(1), sqrt(sub(pow(X(node), num(2)), num(1)))),
  },
  {
    id: 'arcosh-arsinh',
    rule: 'arcosh',
    name: 'Mit dem Areasinus hyperbolicus verwechselt',
    wrongFormula: "(\\operatorname{arcosh} x)' = \\frac{1}{\\sqrt{x^2 + 1}}",
    apply: (node) => div(num(1), sqrt(add(pow(X(node), num(2)), num(1)))),
  },
  {
    id: 'implicit-y-constant',
    rule: 'dependent',
    name: '$y$ wie eine feste Zahl abgeleitet',
    wrongFormula: "(y^2)' = 0",
    apply: () => num(0),
  },
  {
    id: 'implicit-y-prime-forgotten',
    rule: 'dependent',
    name: 'Innere Ableitung von $y$ vergessen',
    wrongFormula: "(y^2)' = 2y",
    // y abgeleitet, als wäre es x
    apply: () => num(1),
  },
  {
    id: 'implicit-x-as-constant',
    rule: 'product',
    name: '$x$ wie eine feste Zahl behandelt',
    wrongFormula: "(x \\cdot y)' = x \\cdot y'",
    apply(node) {
      // nur beim impliziten Ableiten: Ein Faktor enthält nur x, der andere y
      const dependent = node.dependent
      if (!dependent) return null
      const { u, v } = node.parts
      const [uHasY, vHasY] = [contains(u!, dependent), contains(v!, dependent)]
      if (!uHasY && vHasY) return mulDot(u!, node.children[1].result)
      if (uHasY && !vHasY) return mulDot(node.children[0].result, v!)
      return null
    },
  },
  {
    id: 'implicit-constant-side-kept',
    rule: 'constant',
    name: 'Zahl auf der anderen Seite nicht abgeleitet',
    wrongFormula: "(25)' = 25",
    // nur beim impliziten Ableiten, wenn eine ganze Seite der Gleichung eine Zahl ist
    apply: (node) => (node.dependent && node.path.length === 0 ? node.input : null),
  },
  {
    id: 'artanh-arctan',
    rule: 'artanh',
    name: 'Mit dem Arkustangens verwechselt',
    wrongFormula: "(\\operatorname{artanh} x)' = \\frac{1}{1 + x^2}",
    apply: (node) => div(num(1), add(num(1), pow(X(node), num(2)))),
  },
  // --- Fallen wie in der Klausur (M13 Schritt 4a-2, Vorsilbe „abl-“)
  {
    id: 'abl-konstante-abgeleitet',
    rule: 'constant',
    name: 'Konstante wie $x$ abgeleitet',
    wrongFormula: "(\\ln 3)' = \\frac{1}{3}",
    // nicht beim impliziten Ableiten (dort ist die Zahl auf der anderen Seite eine eigene Regel)
    apply: (node) => (node.dependent ? null : constantAsVariable(node.input)),
  },
  {
    id: 'abl-konstanter-faktor-abgeleitet',
    rule: 'constantFactor',
    name: 'Konstanten Faktor wie $x$ abgeleitet (Produktregel)',
    wrongFormula: "(\\pi^2 \\cdot \\sin x)' = 2\\pi \\cdot \\sin x + \\pi^2 \\cdot \\cos x",
    apply(node) {
      const { factor, rest, divisor } = node.parts
      const derived = divisor || node.dependent ? null : constantAsVariable(factor!)
      return derived ? add(mulDot(derived, rest!), mulDot(factor!, childResult(node, 0))) : null
    },
  },
  {
    id: 'abl-potenz-wie-exponentialfunktion',
    rule: 'power',
    name: 'Potenz mit festem Exponenten wie eine Exponentialfunktion abgeleitet',
    wrongFormula: "(x^{e})' = x^{e} \\cdot \\ln x",
    apply(node) {
      const c = symbolicExponent(node)
      return c ? mulDot(pow(node.parts.base!, c), ln(node.parts.base!)) : null
    },
  },
  {
    id: 'abl-x-hoch-e-wie-e-funktion',
    rule: 'power',
    name: '$x^{e}$ wie die e-Funktion behandelt',
    wrongFormula: "(x^{e})' = x^{e}",
    apply(node) {
      const c = symbolicExponent(node)
      return c && c.kind === 'const' && c.name === 'e' ? pow(node.parts.base!, c) : null
    },
  },
  {
    id: 'abl-quadrat-im-argument',
    rule: 'chain',
    name: 'Potenz im Argument als Potenz der Funktion gelesen',
    wrongFormula: "\\bigl(\\sin(x^2)\\bigr)' = (\\sin^2 x)' = 2\\sin x \\cdot \\cos x",
    apply(node) {
      // sin(x²) wie sin² x abgeleitet: das Gegenstück zu notation-power-on-name
      const { input } = node
      if (input.kind !== 'fn' || !POWER_ON_NAME.has(input.name)) return null
      const arg = input.arg
      if (arg.kind !== 'pow' || arg.base.kind !== 'var' || arg.base.name !== node.variable) return null
      const n = asRational(arg.exp)
      if (!n || !isInteger(n) || n.n < 2n) return null
      return derive(pow(fn(input.name, arg.base), arg.exp), node.variable).result
    },
  },
  {
    id: 'abl-tan-wie-tanh',
    rule: 'tan',
    name: 'Vorzeichen wie beim Tangens hyperbolicus',
    wrongFormula: "(\\tan x)' = 1 - \\tan^2 x",
    apply: (node) => sub(num(1), pow(tan(X(node)), num(2))),
  },
  {
    id: 'abl-tan-klammer',
    rule: 'chain',
    name: 'Bei $1 + \\tan^2$ die Klammer vergessen',
    wrongFormula: "\\bigl(\\tan(3x)\\bigr)' = 1 + \\tan^2(3x) \\cdot 3",
    apply(node) {
      const { outer, inner } = node.parts
      if (outer?.kind !== 'fn' || outer.name !== 'tan' || outer.arg.kind !== 'var' || outer.arg.name !== PLACEHOLDER) return null
      const innerPrime = childResult(node, 1)
      const c = asRational(innerPrime)
      if (c && isOne(c)) return null
      return add(num(1), mulDot(pow(tan(inner!), num(2)), innerPrime))
    },
  },
]

// Eine Konstante allein (Summand ln 3 im geführten Modus): (ln 3)' = 1/3 als falsches Ergebnis. wrongAnswers findet das
// nicht, weil sich die richtige Ableitung 0 nicht an Stellen vergleichen lässt (M13 Schritt 4a-2)
export function constantMistakes(node: Derivation): WrongAnswer[] {
  if (node.rule !== 'constant' || node.dependent) return []
  const formula = constantAsVariable(node.input)
  if (!formula) return []
  const [wrong, kept] = [evaluate(formula, {}), evaluate(node.input, {})]
  // nicht 0 und nicht die Konstante selbst (wie bei e^π: π e^{π − 1} ist etwas anderes als e^π)
  if (!Number.isFinite(wrong) || Math.abs(wrong) < 1e-9 || Math.abs(wrong - kept) <= 1e-9 * Math.max(1, Math.abs(kept))) return []
  const rule = errorRule('abl-konstante-abgeleitet')
  return [{ errorRule: rule, node, derivation: { ...node, formula, result: formula, errorId: rule.id }, result: formula, alsoMatches: [] }]
}

export function errorRule(id: string): ErrorRule {
  const found = ERROR_RULES.find((r) => r.id === id)
  if (!found) throw new Error(`Unbekannte Fehlerregel: ${id}`)
  return found
}

export type WrongAnswer = {
  readonly errorRule: ErrorRule
  // Stelle im richtigen Rechenweg, an der der Fehler passiert
  readonly node: Derivation
  // ganzer Rechenweg mit dem Fehler
  readonly derivation: Derivation
  // falsches Endergebnis
  readonly result: Expr
  // weitere Fehlerregeln, die zum selben Ergebnis führen
  readonly alsoMatches: readonly ErrorRule[]
}

// Alle typischen falschen Ergebnisse einer Aufgabe: je Fehlerregel und Stelle eins.
// Behalten werden nur Ergebnisse, die sich deutlich von der Lösung und voneinander
// unterscheiden. Eine falsche Option ist also nie zufällig doch richtig.
// envs: eigene Prüfstellen, z. B. mit weiteren Buchstaben (Ableitungen beim Umstellen, Stufe 5)
export function wrongAnswers(expr: Expr, correct: Derivation = derive(expr), envs?: readonly Env[]): WrongAnswer[] {
  const rng = createRng(`fehler:${key(expr)}`)
  // Beim impliziten Ableiten hängen die Terme von x, y und y' ab
  const { variable: v, dependent } = correct
  const points = envs
    ? [...envs]
    : dependent
      ? sampleEnvs([expr, correct.result], rng, 60, [v, dependent, primeOf(dependent)])
      : samplePoints([expr, correct.result], rng, 60, v)
  // Werte an den Prüfstellen einmal ausrechnen und dann nur noch Listen vergleichen
  const valuesOf = (e: Expr) => points.map((p) => evaluate(e, p))
  const correctValues = valuesOf(correct.result)
  const kept: Array<WrongAnswer & { alsoMatches: ErrorRule[]; values: number[] }> = []

  for (const node of allNodes(correct)) {
    for (const rule of ERROR_RULES) {
      if (rule.rule !== node.rule) continue
      const target = node.path.join(',')
      let applied = false
      const derivation = derive(
        expr,
        v,
        (candidate) => {
          if (candidate.path.join(',') !== target) return null
          const formula = rule.apply(candidate)
          if (!formula) return null
          applied = true
          return { formula, errorId: rule.id }
        },
        dependent,
        // nur der Weg zur Stelle wird neu gerechnet, der Rest stammt aus dem richtigen Rechenweg
        { tree: correct, path: node.path },
      )
      if (!applied) continue

      const result = derivation.result
      const values = valuesOf(result)
      // Irgendwo definiert sein muss das falsche Ergebnis; ein kleinerer Definitionsbereich
      // ist aber typisch, z. B. 1/\sqrt{1 - x^2} statt 1/(1 + x^2)
      const defined = values.filter((v) => !Number.isNaN(v)).length
      if (defined < 3) continue
      if (!clearlyDifferentLists(correctValues, values)) continue
      const duplicate = kept.find((k) => !clearlyDifferentLists(k.values, values))
      if (duplicate) {
        // Fallen der Klausur gehen vor (M13 Schritt 4a-2): Gibt ein abl-Fehler dieselben Werte wie ein allgemeiner (cos(x²) als
        // cos² x gelesen ist −sin(2x) wie „innere Ableitung eingesetzt“), zählt die Falle mit ihrem Ergebnis und ihrer Erklärung
        if (rule.id.startsWith('abl-') && !duplicate.errorRule.id.startsWith('abl-')) {
          kept[kept.indexOf(duplicate)] = { errorRule: rule, node, derivation, result, alsoMatches: [duplicate.errorRule, ...duplicate.alsoMatches], values }
          continue
        }
        if (duplicate.errorRule.id !== rule.id) duplicate.alsoMatches.push(rule)
        continue
      }
      kept.push({ errorRule: rule, node, derivation, result, alsoMatches: [], values })
    }
  }
  return kept.map(({ values: _values, ...answer }) => answer)
}
