import { type Derivation, PLACEHOLDER, allNodes } from '../derive/derive.ts'
import { type ImplicitDerivation, type SolveMistake, implicitResult, sortedEquation } from '../derive/implicit.ts'
import { type WrongAnswer, constantAsVariable, symbolicExponent } from '../derive/errorRules.ts'
import { type PrepareKind, type PrepareLaw, type Prepared } from '../derive/prepare.ts'
import { RULES, type RuleId } from '../derive/rules.ts'
import { evaluate } from '../expr/evaluate.ts'
import { finalForm } from '../expr/finalForm.ts'
import { equationToLatex, toLatex } from '../expr/print.ts'
import { substitute } from '../expr/substitute.ts'
import { type Expr, E, asRational, fn, ln, mulDot, num, pow, variable } from '../expr/types.ts'
import { type Rational, ONE, isInteger, ratSign, ratSub } from '../rational.ts'
import { chain, m, prime, tex } from './format.ts'

// Textbausteine für Erklärungen, Tipps und „Warum ist das falsch?".
// Zwei Stufen: ausführlich (einfache Sprache, Fachbegriffe erklärt) und kurz (nur die Rechnung).
// Alle Formeln kommen aus der Engine, eingesetzt mit den Termen der Aufgabe.

export type Explanation = { readonly detailed: string; readonly short: string }

const numLatex = (r: Rational) => toLatex(num(r))
// Zahl als Faktor vor einem Malpunkt: negative in Klammern
const factorLatex = (r: Rational) => (ratSign(r) < 0 ? `(${numLatex(r)})` : numLatex(r))

export const exponentOf = (node: Derivation) => (node.parts.exponent ? asRational(node.parts.exponent) : null)

// Ungefährer Wert einer festen Zahl wie ln 3 als Formel mit Dezimalkomma: 1{,}10 (Fallen der Klausur, M13 Schritt 4a-2)
export function approxLatex(c: Expr): string {
  const v = evaluate(c, {})
  return v.toFixed(2).replace('.', '{,}')
}

// „$\ln 3$ sieht aus wie eine Funktion, ist aber eine feste Zahl, etwa $1{,}10$: Es kommt kein $x$ darin vor."
const trapNumberSentence = (c: Expr, v: string) =>
  `${m(c)} sieht aus wie eine Funktion, ist aber eine feste Zahl, etwa ${tex(approxLatex(c))}: Es kommt kein $${v}$ darin vor.`

const isMinusOne = (e: Expr) => {
  const c = asRational(e)
  return c !== null && c.n === -1n && c.d === 1n
}

// Knoten ohne feste Faktoren davor: bei 4\cos x der Kosinus
function withoutFactors(node: Derivation): Derivation {
  return node.rule === 'constantFactor' ? withoutFactors(node.children[0]) : node
}

// Potenzregel mit eingesetzten Zahlen: 3 \cdot x^{3 - 1}
export function powerRuleWithNumbers(node: Derivation, n: Rational): string {
  const base = toLatex(node.parts.base!)
  return String.raw`${factorLatex(n)} \cdot ${base}^{${numLatex(n)} - 1}`
}

// --- Rechnung eines Teilbaums erklären ---

export const BASIC_SENTENCE: Partial<Record<RuleId, string>> = {
  exp: 'Die e-Funktion ändert sich beim Ableiten nicht:',
  ln: 'Die Ableitung des natürlichen Logarithmus ist der Kehrwert:',
  sin: 'Die Ableitung des Sinus ist der Kosinus:',
  cos: 'Die Ableitung des Kosinus ist der Sinus mit Minuszeichen:',
  expBase: 'Bei einer Exponentialfunktion mit einer anderen Basis als $e$ kommt der Faktor $\\ln a$ dazu:',
  logBase: 'Beim Logarithmus zu einer anderen Basis als $e$ kommt $\\ln a$ in den Nenner:',
  tan: 'Die Ableitung des Tangens hat den Kosinus im Quadrat im Nenner:',
  arctan: 'Die Ableitung des Arkustangens ist ein Bruch ohne Winkelfunktion:',
  arcsin: 'Die Ableitung des Arkussinus ist ein Bruch mit Wurzel:',
  arccos: 'Die Ableitung des Arkuskosinus ist die des Arkussinus mit Minuszeichen:',
  sinh: 'Die Ableitung des Sinus hyperbolicus ist der Kosinus hyperbolicus:',
  cosh: 'Die Ableitung des Kosinus hyperbolicus ist der Sinus hyperbolicus, ohne Minuszeichen:',
  tanh: 'Die Ableitung des Tangens hyperbolicus hat den Kosinus hyperbolicus im Quadrat im Nenner:',
  arsinh: 'Die Ableitung des Areasinus hyperbolicus ist ein Bruch mit Wurzel:',
  arcosh: 'Die Ableitung des Areakosinus hyperbolicus ist ein Bruch mit Wurzel:',
  artanh: 'Die Ableitung des Areatangens hyperbolicus ist ein Bruch ohne Wurzel:',
}

function factorSentence(node: Derivation): string {
  const { factor, rest, divisor } = node.parts
  if (isMinusOne(factor!)) return `Das Minuszeichen vor ${m(rest!)} bleibt beim Ableiten einfach stehen.`
  // Falle der Klausur: ln 3, π², e^π als Faktor
  if (!divisor && constantAsVariable(factor!)) {
    return `${trapNumberSentence(factor!, node.variable)} Als Faktor bleibt sie beim Ableiten einfach stehen (Faktorregel), abgeleitet wird nur ${m(rest!)}.`
  }
  if (divisor) return `Durch ${m(factor!)} wird nur geteilt. Diese feste Zahl bleibt beim Ableiten stehen (Faktorregel).`
  return `Die Zahl ${m(factor!)} ist ein Faktor: Sie wird mit ${m(rest!)} malgenommen. Nach der Faktorregel bleibt ein solcher Faktor beim Ableiten einfach stehen, abgeleitet wird nur ${m(rest!)}.`
}

function describe(node: Derivation): string[] {
  const { parts } = node
  switch (node.rule) {
    case 'constant':
      return [
        ...(constantAsVariable(node.input) ? [trapNumberSentence(node.input, node.variable)] : []),
        `Eine Zahl ohne $x$ (eine Konstante) ändert sich nicht, wenn sich $x$ ändert. Deshalb ist ihre Ableitung $0$: ${tex(chain(prime(node.input), '0'))}.`,
      ]
    case 'constantFactor':
      return [factorSentence(node), ...node.children.flatMap(describe)]
    case 'rewrite': {
      const equation = tex(chain(node.input, parts.rewritten!))
      const sentence =
        node.input.kind === 'root'
          ? `Schreibe die Wurzel zuerst als Potenz: ${equation}. Eine Wurzel ist eine Potenz mit einem Bruch als Exponent: $\\sqrt[n]{x^m} = x^{\\frac{m}{n}}$.`
          : `Schreibe ${m(node.input)} zuerst als Potenz: ${equation}. Ein $x^n$ im Nenner wird zu $x^{-n}$, also zu einer Potenz mit negativem Exponenten.`
      return [sentence, ...node.children.flatMap(describe)]
    }
    case 'power': {
      const n = exponentOf(node)
      if (node.input.kind === 'var') return [`Die Ableitung von ${m(node.input)} ist $1$.`]
      const c = n ? null : symbolicExponent(node)
      if (c) {
        // x^e, x^π: Falle der Klausur (M13 Schritt 4a-2)
        return [
          `Potenzregel, auch mit dem Exponenten ${m(c)}: Er ist eine feste Zahl, etwa ${tex(approxLatex(c))}. Du holst ihn als Faktor nach vorne und ziehst vom Exponenten $1$ ab: ${tex(chain(prime(node.input), node.result))}.`,
        ]
      }
      if (!n) return [`Potenzregel: ${tex(RULES.power.formula)}.`]
      const sentences = [
        `Potenzregel: Du holst den Exponenten (die Hochzahl) ${tex(numLatex(n))} als Faktor nach vorne und ziehst vom Exponenten $1$ ab: ${tex(chain(prime(node.input), powerRuleWithNumbers(node, n), node.result))}.`,
      ]
      const lowered = numLatex(ratSub(n, ONE))
      if (ratSign(n) < 0) {
        sentences.push(
          `Vorsicht beim negativen Exponenten: Durch das Abziehen wird er kleiner, ${tex(`${numLatex(n)} - 1 = ${lowered}`)}.`,
        )
      } else if (!isInteger(n)) {
        sentences.push(`Mit Brüchen gerechnet: ${tex(`${numLatex(n)} - 1 = ${lowered}`)}.`)
      }
      return sentences
    }
    case 'sum':
      // ohne die Formel (u + v)' = u' + v': u steht bei der Kettenregel schon für die innere Funktion
      return ['Summenregel: Du leitest jeden Summanden einzeln ab.', ...node.children.flatMap(describe)]
    case 'tan': {
      // gleichwertig 1 + tan² (so steht es in den Lösungen der Klausuren, M13 Schritt 4a-2)
      const v = node.variable
      return [
        `${BASIC_SENTENCE.tan} ${tex(chain(prime(node.input), node.result))}.`,
        `Gleichwertig ist ${tex(`1 + \\tan^2 ${v}`)}, denn ${tex(`\\frac{1}{\\cos^2 ${v}} = \\frac{\\cos^2 ${v} + \\sin^2 ${v}}{\\cos^2 ${v}} = 1 + \\tan^2 ${v}`)}.`,
      ]
    }
    case 'exp':
    case 'ln':
    case 'sin':
    case 'cos':
    case 'expBase':
    case 'logBase':
    case 'arctan':
    case 'arcsin':
    case 'arccos':
    case 'sinh':
    case 'cosh':
    case 'tanh':
    case 'arsinh':
    case 'arcosh':
    case 'artanh':
      return [`${BASIC_SENTENCE[node.rule]} ${tex(chain(prime(node.input), node.result))}.`]
    case 'dependent':
      return [`${m(node.input)} hängt von $${node.variable}$ ab. Seine Ableitung heißt ${m(node.result)}: ${tex(chain(prime(node.input), node.result))}.`]
    case 'logarithmic': {
      const [inner] = node.children
      return [
        `Logarithmisches Ableiten: Basis und Exponent hängen von $${node.variable}$ ab. Mit $\\ln(a^b) = b \\cdot \\ln a$ wird der Exponent zum Faktor: ${m(inner.input)}.`,
        `Abgeleitet: ${tex(chain(prime(inner.input), inner.result))}. Dann mit ${m(node.input)} malnehmen: ${tex(chain(prime(node.input), node.formula))}.`,
      ]
    }
    case 'chain': {
      // Ohne den Platzhalter u: Der steht bei der Produktregel schon für den ersten Faktor
      const inner = parts.inner!
      const [outer, innerDerivative] = node.children
      const outerAtInner = substitute(outer.result, PLACEHOLDER, inner)
      return [
        `Kettenregel: Innen steckt ${m(inner)}. Du leitest die äußere Funktion ab und lässt ${m(inner)} darin unverändert stehen: ${m(outerAtInner)}. Dann nimmst du mit der inneren Ableitung ${tex(chain(prime(inner), innerDerivative.result))} mal.`,
        `Eingesetzt: ${tex(chain(prime(node.input), node.formula))}.`,
      ]
    }
    case 'product':
    case 'quotient': {
      // Ohne die Buchstaben u und v: Die sind in verschachtelten Aufgaben oft schon vergeben
      const [a, b] = [toLatex(parts.u!), toLatex(parts.v!)]
      const [da, db] = node.children.map((c) => toLatex(c.result))
      const pattern =
        node.rule === 'product'
          ? `\\left(${a}\\right)' \\cdot ${b} + ${a} \\cdot \\left(${b}\\right)'`
          : `\\frac{\\left(${a}\\right)' \\cdot ${b} - ${a} \\cdot \\left(${b}\\right)'}{\\left(${b}\\right)^2}`
      const how =
        node.rule === 'product'
          ? 'Produktregel: Einmal wird der erste Faktor abgeleitet, einmal der zweite.'
          : 'Quotientenregel: Ableitung von oben mal unten, minus oben mal Ableitung von unten, geteilt durch unten im Quadrat.'
      return [
        `${how} ${tex(chain(prime(node.input), pattern))}.`,
        `Mit ${tex(`\\left(${a}\\right)' = ${da}`)} und ${tex(`\\left(${b}\\right)' = ${db}`)}: ${tex(chain(prime(node.input), node.formula))}.`,
      ]
    }
    default:
      return [`${RULES[node.rule].name}: ${tex(RULES[node.rule].formula)}.`, ...node.children.flatMap(describe)]
  }
}

// lhs: linke Seite für den ganzen Teilbaum, sonst (Teilterm)'
function shortLines(node: Derivation, lhs = prime(node.input)): string[] {
  // Rechnungen mit dem Platzhalter u (äußere Funktion der Kettenregel) nur, wenn sie selbst gefragt sind
  const visible = (n: Derivation) => n.variable === node.variable
  const rewrites = allNodes(node)
    .filter((n) => n.rule === 'rewrite' && visible(n))
    .map((n) => tex(chain(n.input, n.parts.rewritten!)))
  const calculations: string[] = []
  const visit = (n: Derivation) => {
    if (!visible(n)) return
    n.children.forEach(visit)
    if (n.rule === 'rewrite' || (n.rule === 'power' && n.input.kind === 'var' && n !== node)) return
    calculations.push(tex(chain(n === node ? lhs : prime(n.input), n.formula, n.result)))
  }
  visit(node)
  const last = tex(chain(lhs, node.result))
  const lines = [...rewrites, ...calculations]
  if (!lines.at(-1)?.startsWith(`$${lhs}`)) lines.push(last)
  return lines
}

// Warum stimmt das Ergebnis dieses Teilbaums? name: Name des Ergebnisses wie f''(x); dann steht er im Ergebnis statt der
// Klammer um den ganzen Term, die am Handy nicht umbricht (zweite Ableitung, M13 Schritt 4a-1)
export function explainCalculation(node: Derivation, name?: string): Explanation {
  const lhs = name ?? prime(node.input)
  // „Zusammen" nur, wenn mehrere Regeln beteiligt waren; sonst wiederholt es nur den Satz davor
  const summary = allNodes(node).length > 1 ? [`Zusammen: ${tex(chain(lhs, node.result))}.`] : []
  return {
    detailed: [...describe(node), ...summary].join('\n'),
    short: shortLines(node, lhs).join('\n'),
  }
}

// Satz zu festen Faktoren vor der Hauptregel, z. B. „Der Faktor −3 davor bleibt stehen."
export function keepFactorNote(factors: readonly Derivation[]): string {
  return factors
    .map(({ parts }) => {
      if (isMinusOne(parts.factor!)) return 'Das Minuszeichen davor bleibt stehen.'
      if (parts.divisor) return `Der Teiler ${m(parts.factor!)} bleibt stehen.`
      // Falle der Klausur: ln 3, π² sehen aus wie Funktionen (M13 Schritt 4a-2)
      if (constantAsVariable(parts.factor!)) return `Der Faktor ${m(parts.factor!)} davor ist eine feste Zahl, etwa ${tex(approxLatex(parts.factor!))}, und bleibt stehen.`
      return `Der Faktor ${m(parts.factor!)} davor bleibt stehen.`
    })
    .join(' ')
}

// Einsetzen in Produkt-, Quotienten- oder Kettenregel: warum die eingesetzte Formel stimmt
export function explainAssembly(root: Derivation, factors: readonly Derivation[], core: Derivation, formula: Expr): Explanation {
  const formulaLatex = toLatex(formula)
  const resultLatex = toLatex(root.result)
  let rule: string
  if (core.rule === 'chain') {
    const [outer, innerDerivative] = core.children
    const inner = core.parts.inner!
    rule = `Kettenregel: äußere Ableitung mal innere Ableitung. In die äußere Ableitung ${m(outer.result)} setzt du $u = ${toLatex(inner)}$ ein: ${m(substitute(outer.result, PLACEHOLDER, inner))}. Dann nimmst du mit der inneren Ableitung ${m(innerDerivative.result)} mal.`
  } else if (core.rule === 'logarithmic') {
    const [inner] = core.children
    rule = `Links steht $\\ln f(x)$, abgeleitet nach der Kettenregel $\\frac{f'(x)}{f(x)}$. Rechts steht die Ableitung von ${m(inner.input)}, also ${m(inner.result)}. Mal $f(x) = ${toLatex(core.input)}$ genommen, steht links nur noch $f'(x)$.`
  } else if (core.rule === 'quotient') {
    rule = `Quotientenregel: ${tex(RULES.quotient.formula)}. Im Zähler steht zuerst $u' \\cdot v$, davon wird $u \\cdot v'$ abgezogen. Der Nenner wird quadriert.`
  } else {
    rule = `Produktregel: ${tex(RULES.product.formula)}. Du leitest jeweils einen Faktor ab, lässt den anderen unverändert und zählst beides zusammen.`
  }
  const lines = [rule, keepFactorNote(factors), `Eingesetzt: ${tex(`f'(x) = ${formulaLatex}`)}.`]
  if (resultLatex !== formulaLatex) lines.push(`Zusammengefasst: ${tex(`f'(x) = ${resultLatex}`)}.`)
  return {
    detailed: lines.filter((line) => line !== '').join('\n'),
    short: tex(chain("f'(x)", formulaLatex, resultLatex)),
  }
}

// --- Tipps (vor dem Antworten) ---

export function hintFor(node: Derivation): string {
  if (node.rule === 'constant') {
    return constantAsVariable(node.input) ? `Kommt in ${m(node.input)} ein $${node.variable}$ vor?` : 'Ändert sich eine Zahl ohne $x$, wenn sich $x$ ändert?'
  }
  const core = withoutFactors(node)
  const factor = core === node ? '' : isMinusOne(node.parts.factor!) ? ' Das Minuszeichen davor bleibt einfach stehen.' : ' Ein Faktor davor bleibt einfach stehen.'
  switch (core.rule) {
    case 'rewrite':
      return core.input.kind === 'root'
        ? 'Schreibe die Wurzel zuerst als Potenz: $\\sqrt[n]{x^m} = x^{\\frac{m}{n}}$. Dann hilft die Potenzregel.'
        : 'Schreibe den Bruch zuerst als Potenz: $\\frac{1}{x^n} = x^{-n}$. Dann hilft die Potenzregel.'
    case 'power': {
      if (core.input.kind === 'var') return `Schreibe $${core.variable}$ als $${core.variable}^1$ und nutze die Potenzregel.${factor}`
      const c = exponentOf(core) ? null : symbolicExponent(core)
      if (c) return `Potenzregel: ${tex(RULES.power.formula)}. Der Exponent ${m(c)} ist nur eine feste Zahl.${factor}`
      return `Potenzregel: ${tex(RULES.power.formula)}.${factor}`
    }
    case 'exp':
      return `Die e-Funktion hat beim Ableiten eine besondere Eigenschaft.${factor}`
    case 'ln':
      return `Die Ableitung des natürlichen Logarithmus ist ein Bruch.${factor}`
    case 'sin':
    case 'cos':
      return `Sinus und Kosinus gehen beim Ableiten ineinander über. Überlege, wo dabei ein Minuszeichen entsteht.${factor}`
    case 'expBase':
      return `Hier steht $x$ oben im Exponenten, die Basis ist eine Zahl. Was ist anders als bei der e-Funktion?${factor}`
    case 'logBase':
      return `Vergleiche mit $(\\ln x)' = \\frac{1}{x}$. Was kommt bei einer anderen Basis dazu?${factor}`
    case 'tan':
      return `Denk an $\\tan x = \\frac{\\sin x}{\\cos x}$.${factor}`
    case 'arctan':
      return `Die Ableitung des Arkustangens enthält keine Winkelfunktion mehr, sondern einen Bruch.${factor}`
    case 'arcsin':
    case 'arccos':
      return `Die Ableitungen von $\\arcsin$ und $\\arccos$ sind Brüche mit $\\sqrt{1 - ${core.variable}^2}$. Bei einer der beiden steht ein Minus davor.${factor}`
    case 'sinh':
    case 'cosh':
      return `Wie bei Sinus und Kosinus, aber bei den Hyperbelfunktionen entsteht nie ein Minuszeichen.${factor}`
    case 'tanh':
      return `Denk an $\\tanh ${core.variable} = \\frac{\\sinh ${core.variable}}{\\cosh ${core.variable}}$.${factor}`
    case 'arsinh':
    case 'arcosh':
    case 'artanh':
      return `Die Ableitungen der Areafunktionen sind Brüche ohne Hyperbelfunktion. Achte auf das Vorzeichen unter der Wurzel bzw. im Nenner.${factor}`
    case 'logarithmic':
      return `Basis und Exponent hängen von $${core.variable}$ ab. Logarithmiere zuerst: $\\ln(a^b) = b \\cdot \\ln a$.${factor}`
    case 'dependent':
      return `${m(core.input)} hängt von $${core.variable}$ ab. Seine Ableitung schreibt man ${m(core.result)}.${factor}`
    case 'sum': {
      const hasConstant = core.children.some((c) => c.rule === 'constant')
      return `Leite jeden Summanden einzeln ab.${hasConstant ? ' Was passiert mit einer Zahl ohne $x$?' : ''}${factor}`
    }
    case 'chain':
      return `Kettenregel: äußere Ableitung mal innere Ableitung. Innen steckt ${m(core.parts.inner!)}.${factor}`
    default:
      return `Denk an die ${RULES[core.rule].name}: ${tex(RULES[core.rule].formula)}.${factor}`
  }
}

// Tipp zum Einsetzen in Produkt-, Quotienten- oder Kettenregel.
// coarse: Die äußere Ableitung wurde vorher nicht einzeln gefragt (ab Stufe 4).
export function hintForAssembly(core: Derivation, coarse = false): string {
  if (core.rule === 'logarithmic') {
    return `Links steht nach dem Ableiten $\\frac{f'(x)}{f(x)}$. Multipliziere beide Seiten mit $f(x) = ${toLatex(core.input)}$.`
  }
  if (core.rule === 'chain') {
    const inner = toLatex(core.parts.inner!)
    if (coarse) {
      return `Leite die äußere Funktion ${m(core.parts.outer!)} nach $u$ ab, setze darin $u = ${inner}$ ein und multipliziere mit der inneren Ableitung von oben.`
    }
    return `Nimm die äußere Ableitung, setze darin $u = ${inner}$ ein und multipliziere mit der inneren Ableitung. Beide stehen oben unter „Bisher".`
  }
  const order = core.rule === 'quotient' ? ' Achte auf die Reihenfolge im Zähler.' : ''
  return `Setze $u$, $u'$, $v$ und $v'$ in die ${RULES[core.rule].name} ein. Die Ableitungen stehen oben unter „Bisher".${order}`
}

// --- „Welche Regel brauchst du?" ---

export type RuleOption = 'sum' | 'product' | 'quotient' | 'chain' | 'constantFactor'
// Die vier Regeln, die bestimmen, wie ein Term aufgebaut ist
export const RULE_OPTIONS: readonly RuleOption[] = ['sum', 'product', 'quotient', 'chain']
// Ersatz, wenn von den vier zu wenige als falsche Antwort taugen
export const EXTRA_RULE_OPTION: RuleOption = 'constantFactor'

const STRUCTURE: Record<RuleOption, string> = {
  sum: 'eine Summe: Seine Teile (die Summanden) sind mit $+$ oder $-$ verbunden',
  product: 'ein Produkt: Zwei Teile, die beide $x$ enthalten, werden malgenommen',
  quotient: 'ein Bruch, bei dem oben und unten $x$ vorkommt',
  chain: 'eine Verkettung: Eine Funktion ist in eine andere eingesetzt',
  constantFactor: 'eine feste Zahl mal einem Term',
}

const STRUCTURE_SHORT: Record<RuleOption, string> = {
  sum: 'eine Summe',
  product: 'ein Produkt',
  quotient: 'ein Bruch',
  chain: 'eine Verkettung',
  constantFactor: 'eine Zahl mal Term',
}

const NOT_SHORT: Record<RuleOption, string> = {
  sum: 'keine Summe',
  product: 'kein Produkt',
  quotient: 'kein Bruch',
  chain: 'keine Verkettung',
  constantFactor: 'keine Zahl mal Term',
}

export const WHEN_NEEDED: Record<RuleOption, string> = {
  sum: 'Die Summenregel brauchst du, wenn der ganze Term eine Summe ist, z. B. $x^2 + \\sin x$.',
  product:
    'Die Produktregel brauchst du, wenn zwei Teile, die beide $x$ enthalten, malgenommen werden, z. B. $x^2 \\cdot \\sin x$.',
  quotient:
    'Die Quotientenregel brauchst du, wenn der ganze Term ein Bruch ist, bei dem oben und unten $x$ vorkommt, z. B. $\\frac{\\sin x}{x}$.',
  chain:
    'Die Kettenregel brauchst du, wenn eine Funktion in eine andere eingesetzt ist, z. B. $\\sin(3x)$: Dort steckt $3x$ im Sinus.',
  constantFactor:
    'Die Faktorregel brauchst du, wenn eine feste Zahl mit einem Term malgenommen wird, z. B. $4x^3$. Die Zahl bleibt dann einfach stehen.',
}

const isRuleOption = (rule: RuleId): rule is RuleOption => (RULE_OPTIONS as readonly string[]).includes(rule) || rule === EXTRA_RULE_OPTION

export function explainRuleChoice(correct: RuleId, factors: readonly Derivation[] = []): Explanation {
  const rule = RULES[correct]
  if (correct === 'logarithmic') {
    return {
      detailed: `Richtig erkannt: Basis und Exponent hängen beide von $x$ ab. Dann passt weder die Potenzregel noch die Regel für $a^x$. Du logarithmierst zuerst und leitest dann ab: ${tex(rule.formula)}.`,
      short: `Basis und Exponent mit $x$: ${tex(rule.formula)}.`,
    }
  }
  if (!isRuleOption(correct)) return { detailed: `${rule.name}: ${tex(rule.formula)}.`, short: tex(rule.formula) }
  const extra = correct === 'sum' ? ' Du leitest jeden Summanden einzeln ab und zählst die Ergebnisse wieder zusammen.' : ''
  const factor = factors.length > 0 ? `\n${keepFactorNote(factors)} Das regelt die Faktorregel, dafür brauchst du keine eigene Regel.` : ''
  return {
    detailed: `Richtig erkannt: Dein Term ist ${STRUCTURE[correct]}. Dafür gibt es die ${rule.name}: ${tex(rule.formula)}.${extra}${factor}`,
    short: `${STRUCTURE_SHORT[correct].replace(/^\w/, (c) => c.toUpperCase())}: ${tex(rule.formula)}.`,
  }
}

export function explainWrongRuleChoice(chosen: RuleOption, correct: RuleId, root: Derivation): Explanation {
  const correctName = RULES[correct].name
  if (!isRuleOption(correct)) {
    return {
      detailed: `${WHEN_NEEDED[chosen]} Hier passt sie nicht; zuerst brauchst du die Regel „${correctName}".`,
      short: `Hier passt zuerst die Regel „${correctName}".`,
    }
  }
  const notes: string[] = []
  const nodes = allNodes(root)
  if (chosen === 'product' && nodes.some((n) => n.rule === 'constantFactor' && n.parts.factor?.kind === 'num')) {
    notes.push('Eine Zahl vor einem Term, z. B. $4x^3$, ist kein Fall für die Produktregel. Dafür gibt es die einfachere Faktorregel.')
  }
  const innerFraction = nodes.find((n) => n !== root && n.input.kind === 'div')
  if (chosen === 'quotient' && innerFraction) {
    notes.push(`Der Bruch ${m(innerFraction.input)} ist nur ein Teil des Terms. Den leitest du später einzeln ab.`)
  }
  return {
    detailed: [
      `${WHEN_NEEDED[chosen]} Dein Term ist aber ${STRUCTURE[correct]}. Deshalb brauchst du zuerst die ${correctName}.`,
      ...notes,
    ].join('\n'),
    short: `Der ganze Term ist ${STRUCTURE_SHORT[correct]}, ${NOT_SHORT[chosen]}.`,
  }
}

// Regelwahl bei u^v (Basis und Exponent hängen von x ab): die zwei typischen Verwechslungen
export function explainWrongPowerTowerChoice(chosen: 'power' | 'expBase'): Explanation {
  if (chosen === 'power') {
    return {
      detailed: `Die Potenzregel ${tex(RULES.power.formula)} gilt nur, wenn im Exponenten eine feste Zahl steht. Hier hängt auch der Exponent von $x$ ab.`,
      short: 'Der Exponent ist keine feste Zahl.',
    }
  }
  return {
    detailed: `Die Regel ${tex(RULES.expBase.formula)} gilt nur, wenn die Basis eine feste Zahl ist. Hier hängt auch die Basis von $x$ ab.`,
    short: 'Die Basis ist keine feste Zahl.',
  }
}

// --- Regelwahl: typische Verwechslungen (M13 Schritt 4a-1) ---
// Statt beliebiger Regeln, die im Term gar nicht vorkommen, bietet die Regelwahl Verwechslungen an, die genau hier passieren:
// nur die Regel der äußeren Funktion (Kette vergessen), die Potenzregel bei e hoch etwas, eine Regel, die erst später
// drankommt, die Faktorregel bei einem Produkt oder Bruch, die Kettenregel bei einem Produkt.

// Nur die Regel der äußeren Funktion, z. B. die Potenzregel bei (ln x)² oder die Regel für e^x bei e^{x²}
export function explainOuterOnly(rule: string, inner: Expr): Explanation {
  return {
    detailed: `Die Regel ${rule} gilt, wenn direkt $x$ in der Funktion steht. In deinem Term steckt aber ${m(inner)} in der Funktion: Eine Funktion ist in eine andere eingesetzt. Mit dieser Regel allein fehlt die innere Ableitung. Zuerst brauchst du die Kettenregel: äußere Ableitung mal innere Ableitung.`,
    short: `Innen steckt ${m(inner)}, nicht $x$: Kettenregel.`,
  }
}

// Potenzregel bei e^{…} oder a^{…}: x steht in der Hochzahl, nicht in der Basis
export function explainPowerOnExponential(base: Expr, inner: Expr): Explanation {
  return {
    detailed: `Die Potenzregel ${tex(RULES.power.formula)} gilt für eine Potenz mit fester Hochzahl. Hier ist es umgekehrt: Die Basis ${m(base)} ist fest, und in der Hochzahl steht ${m(inner)}. Das ist eine Exponentialfunktion, in die ${m(inner)} eingesetzt ist. Deshalb brauchst du die Kettenregel.`,
    short: 'Die Hochzahl hängt von $x$ ab, nicht die Basis.',
  }
}

// Eine Regel, die im Term auch vorkommt, aber erst später (für einen Teil)
export function explainLaterRule(chosen: RuleOption, correct: RuleId, part: Expr): Explanation {
  const correctName = RULES[correct].name
  const structure = isRuleOption(correct) ? STRUCTURE[correct] : RULES[correct].name
  return {
    detailed: `Die ${RULES[chosen].name} brauchst du hier auch, aber erst später: für ${m(part)}. Als Erstes zählt, wie der ganze Term aufgebaut ist. Er ist ${structure}. Deshalb kommt zuerst die ${correctName}.`,
    short: `Erst später, für ${m(part)}. Zuerst: ${correctName}.`,
  }
}

// Faktorregel bei einem Produkt oder Bruch, als wäre ein Teil eine feste Zahl
export function explainFactorMisread(correct: 'product' | 'quotient', u: Expr, v: Expr): Explanation {
  const what = correct === 'product' ? 'Beide Faktoren' : 'Zähler und Nenner'
  return {
    detailed: `Die Faktorregel gilt nur für feste Zahlen wie $3$ oder $\\frac{1}{2}$: Die bleiben beim Ableiten einfach stehen. Hier hängen aber ${correct === 'product' ? 'beide Faktoren' : 'Zähler und Nenner'} von $x$ ab: ${m(u)} und ${m(v)}. Deshalb brauchst du die ${RULES[correct].name}.`,
    short: `${what} hängen von $x$ ab.`,
  }
}

// Kettenregel bei einem Produkt: malgenommen ist nicht ineinander eingesetzt
export function explainChainMisread(u: Expr, v: Expr): Explanation {
  return {
    detailed: `Bei einer Verkettung ist eine Funktion in eine andere eingesetzt, z. B. $e^{x^2}$. Hier werden ${m(u)} und ${m(v)} aber nur malgenommen: Das ist ein Produkt. Deshalb brauchst du die Produktregel.`,
    short: 'Die Teile werden malgenommen, nicht ineinander eingesetzt.',
  }
}

// Logarithmieren von u^v: welcher Fehler beim Logarithmengesetz ln(a^b) = b · ln a?
export type LogLawMistake = 'swapped' | 'base-only' | 'sum'

const LOG_LAW = '$\\ln(a^b) = b \\cdot \\ln a$'

export function explainLogarithm(u: Expr, v: Expr): Explanation {
  const result = tex(`\\ln f(x) = ${toLatex(mulDot(v, ln(u)))}`)
  return {
    detailed: `Logarithmengesetz ${LOG_LAW}: Der Exponent ${m(v)} kommt als Faktor vor den Logarithmus der Basis ${m(u)}. ${result}. So steht $x$ nicht mehr im Exponenten.`,
    short: `${LOG_LAW}: ${result}.`,
  }
}

export function explainLogLawMistake(mistake: LogLawMistake, u: Expr, v: Expr): Explanation {
  const rule = `Logarithmengesetz: ${LOG_LAW}.`
  const what: Record<LogLawMistake, string> = {
    swapped: `Basis und Exponent sind vertauscht. Vor den Logarithmus kommt der Exponent ${m(v)}, im Logarithmus bleibt die Basis ${m(u)}.`,
    'base-only': 'Der Exponent bleibt nicht oben stehen: Beim Logarithmieren wird er zum Faktor vor dem Logarithmus.',
    sum: 'Das Gesetz $\\ln(a \\cdot b) = \\ln a + \\ln b$ gilt für ein Produkt. Hier steht aber eine Potenz.',
  }
  return { detailed: `${what[mistake]} ${rule}`, short: rule }
}

// --- Implizites Ableiten ---

const IMPLICIT_RULE = tex(RULES.dependent.formula)

const sideLine = (side: Derivation) => tex(chain(prime(side.input), side.result))

// Schritt „Beide Seiten ableiten"
export function explainDifferentiateSides(d: ImplicitDerivation): Explanation {
  return {
    detailed: [
      `Du leitest beide Seiten nach $x$ ab. Dabei hängt $y$ von $x$ ab: Jeder Term mit $y$ bekommt nach der Kettenregel den Faktor $y'$, ${IMPLICIT_RULE}.`,
      `Links: ${sideLine(d.left)}.`,
      `Rechts: ${sideLine(d.right)}.`,
    ].join('\n'),
    short: `${sideLine(d.left)}, ${sideLine(d.right)}.`,
  }
}

export const HINT_DIFFERENTIATE_SIDES =
  "Leite jeden Term nach $x$ ab. Bei Termen mit $y$ kommt nach der Kettenregel der Faktor $y'$ dazu. Vergiss die andere Seite nicht."

// Schritt „Nach y' auflösen"
export function explainSolve(d: ImplicitDerivation): Explanation {
  const result = tex(`y' = ${toLatex(implicitResult(d))}`)
  return {
    detailed: [
      `Bringe alle Terme mit $y'$ auf eine Seite, den Rest auf die andere, und klammere $y'$ aus: ${tex(equationToLatex(sortedEquation(d)))}.`,
      `Dann teilst du durch ${m(d.coefficient)}: ${result}. Im Ergebnis darf $y$ stehen bleiben.`,
    ].join('\n'),
    short: `${tex(equationToLatex(sortedEquation(d)))}, also ${result}.`,
  }
}

export const HINT_SOLVE = "Bringe alle Terme mit $y'$ auf eine Seite und klammere $y'$ aus. Dann teile durch den Faktor vor $y'$."

export function explainSolveMistake(mistake: SolveMistake): Explanation {
  const texts: Record<SolveMistake, Explanation> = {
    sign: {
      detailed: 'Prüfe das Vorzeichen: Ein Term, der auf die andere Seite der Gleichung kommt, wechselt sein Vorzeichen.',
      short: 'Vorzeichen beim Umstellen prüfen.',
    },
    reciprocal: {
      detailed: "Du hast durch die falsche Seite geteilt. Damit $y'$ allein steht, teilst du durch den Faktor vor $y'$.",
      short: "Durch den Faktor vor $y'$ teilen.",
    },
    partial: {
      detailed: "Hier gibt es mehrere Terme mit $y'$. Bring alle auf eine Seite und klammere $y'$ aus allen aus, bevor du teilst.",
      short: "Alle Terme mit $y'$ sammeln.",
    },
  }
  return texts[mistake]
}

// Tipp im freien Modus
export const IMPLICIT_RULE_HINT: Explanation = {
  detailed: `Leite beide Seiten nach $x$ ab. Jeder Term mit $y$ bekommt den Faktor $y'$: ${IMPLICIT_RULE}. Dann löst du nach $y'$ auf.`,
  short: "Beide Seiten nach $x$ ableiten (Terme mit $y$ bekommen den Faktor $y'$), dann nach $y'$ auflösen.",
}

// --- „Warum ist das falsch?" ---

// Kennzeichen des allgemeinen Rückfalltexts (für Tests: geübte Stufen brauchen eigene Texte)
export const FALLBACK_MARKER = 'Typischer Fehler:'

type ErrorContext = {
  readonly node: Derivation
  readonly input: Expr
  readonly correct: Expr
  readonly wrong: Expr
  readonly n: Rational | null
  // Rechnet die Fehlerstelle mit derselben Variablen wie der Schritt? Nein, wenn sie in der
  // äußeren Funktion einer Kettenregel liegt (Platzhalter u), der Schritt aber nach x fragt
  readonly local: boolean
  // „ Richtig ist (x³)' = 3x²." bzw. leer, wenn die Fehlerstelle nicht local ist
  readonly rightIs: string
  // (x³)' = 3x² bzw. die allgemeine Potenzregel
  readonly rightShort: string
}

// Teile von Produkt und Quotient benennen: „Hier ist u = x² und v = eˣ."
// Ohne die Buchstaben u und v: In verschachtelten Aufgaben stehen sie schon für etwas anderes
function partsSentence({ parts, rule }: Derivation): string {
  const [a, b] = [toLatex(parts.u!), toLatex(parts.v!)]
  return rule === 'quotient' ? `Hier steht oben $${a}$ und unten $${b}$.` : `Hier sind die Faktoren $${a}$ und $${b}$.`
}

const PRODUCT_RULE = tex(RULES.product.formula)
const QUOTIENT_RULE = tex(RULES.quotient.formula)
const CHAIN_RULE = tex(RULES.chain.formula)

const ERROR_TEXTS: Record<string, (c: ErrorContext) => Explanation> = {
  'power-exponent-not-reduced': ({ rightIs, rightShort }) => ({
    detailed: `Du hast den Exponenten stehen lassen. Bei der Potenzregel holst du den Exponenten nach vorne und verringerst ihn danach um $1$.${rightIs}`,
    short: `Exponent nicht verringert: ${rightShort}.`,
  }),
  'power-negative-wrong-direction': ({ n, rightIs }) => {
    const step = tex(`${numLatex(n!)} - 1 = ${numLatex(ratSub(n!, ONE))}`)
    return {
      detailed: `Bei einem negativen Exponenten heißt „$1$ abziehen", dass er kleiner wird: ${step}. Du hast in die andere Richtung gezählt.${rightIs}`,
      short: `Der Exponent wird kleiner: ${step}.`,
    }
  },
  'power-sign-forgotten': ({ n, rightIs, rightShort }) => ({
    detailed: `Der Exponent ${tex(numLatex(n!))} kommt mit seinem Minuszeichen nach vorne.${rightIs}`,
    short: `Minuszeichen vergessen: ${rightShort}.`,
  }),
  'power-root-factor-forgotten': ({ node, input, correct, n, local }) => ({
    detailed: `Auch ein Bruch als Exponent kommt bei der Potenzregel als Faktor nach vorne. Du hast den Faktor ${tex(numLatex(n!))} weggelassen.${local ? ` Richtig ist ${tex(chain(prime(input), powerRuleWithNumbers(node, n!), correct))}.` : ''}`,
    short: `Faktor ${tex(numLatex(n!))} vergessen.`,
  }),
  'power-fraction-numerator-only': ({ n, rightIs }) => {
    const step = tex(`${numLatex(n!)} - 1 = ${numLatex(ratSub(n!, ONE))}`)
    return {
      detailed: `Vom Exponenten ziehst du $1$ als ganze Zahl ab: ${step}. Du hast die $1$ nur vom Zähler abgezogen.${rightIs}`,
      short: `$1$ ganz abziehen: ${step}.`,
    }
  },
  'power-exponent-not-multiplied': ({ node, n, rightIs }) => {
    // seit M13 Schritt 4a-2 auch x^e: der Exponent als Formel
    const exponent = n ? numLatex(n) : toLatex(node.parts.exponent!)
    return {
      detailed: `Du hast nur $1$ vom Exponenten abgezogen. Bei der Potenzregel kommt der Exponent ${tex(exponent)} vorher als Faktor nach vorne.${rightIs}`,
      short: `Exponent ${tex(exponent)} als Faktor vergessen.`,
    }
  },
  'factor-forgotten': ({ node, input }) => {
    const { factor, rest, divisor } = node.parts
    // Regel mit den Termen der Aufgabe, ohne das Ergebnis vorwegzunehmen
    const rule = divisor
      ? String.raw`${prime(input)} = \frac{${prime(rest!)}}{${toLatex(factor!)}}`
      : String.raw`${prime(input)} = ${toLatex(factor!)} \cdot ${prime(rest!)}`
    return {
      detailed: `Der Faktor ${m(factor!)} ist beim Ableiten verloren gegangen. Nach der Faktorregel bleibt er stehen: ${tex(rule)}.`,
      short: `Faktor ${m(factor!)} vergessen: ${tex(rule)}.`,
    }
  },
  'constant-summand-kept': ({ node }) => {
    const constants = node.children.filter((c) => c.rule === 'constant').map((c) => c.input)
    const rules = constants.map((c) => tex(chain(prime(c), '0'))).join(' und ')
    return {
      detailed: `Eine Zahl ohne $x$ (eine Konstante) ändert sich nicht, wenn sich $x$ ändert. Beim Ableiten fällt sie deshalb weg: ${rules}.`,
      short: `Konstante fällt weg: ${rules}.`,
    }
  },
  'exp-power-rule': () => ({
    detailed:
      "Die Potenzregel gilt nur, wenn $x$ unten in der Basis steht, z. B. bei $x^3$. Bei der e-Funktion steht $x$ oben im Exponenten. Für sie gilt eine eigene Regel: $(e^x)' = e^x$.",
    short: "Potenzregel passt hier nicht: $(e^x)' = e^x$.",
  }),
  'sin-sign': () => ({
    detailed: "Beim Ableiten des Sinus entsteht kein Minuszeichen: $(\\sin x)' = \\cos x$. Das Minus gehört zur Ableitung des Kosinus: $(\\cos x)' = -\\sin x$.",
    short: "Ohne Minus: $(\\sin x)' = \\cos x$.",
  }),
  'cos-sign': () => ({
    detailed: "Beim Ableiten des Kosinus entsteht ein Minuszeichen: $(\\cos x)' = -\\sin x$. Nur beim Sinus fehlt es: $(\\sin x)' = \\cos x$.",
    short: "Minuszeichen vergessen: $(\\cos x)' = -\\sin x$.",
  }),
  'ln-like-exp': () => ({
    detailed: "Nur die e-Funktion bleibt beim Ableiten unverändert. Der natürliche Logarithmus hat eine andere Ableitung: $(\\ln x)' = \\frac{1}{x}$.",
    short: "$(\\ln x)' = \\frac{1}{x}$, nicht $\\ln x$.",
  }),
  'ln-reciprocal-of-ln': () => ({
    detailed: "Die Ableitung des natürlichen Logarithmus ist der Kehrwert von $x$, nicht der Kehrwert von $\\ln x$: $(\\ln x)' = \\frac{1}{x}$.",
    short: "Kehrwert von $x$: $(\\ln x)' = \\frac{1}{x}$.",
  }),
  'exp-base-power-rule': () => ({
    detailed:
      "Die Potenzregel gilt nur, wenn $x$ unten in der Basis steht, z. B. bei $x^3$. Bei $a^x$ steht $x$ oben im Exponenten. Dafür gilt eine eigene Regel: $(a^x)' = a^x \\cdot \\ln a$.",
    short: "Potenzregel passt hier nicht: $(a^x)' = a^x \\cdot \\ln a$.",
  }),
  'exp-base-ln-forgotten': () => ({
    detailed:
      "Nur die e-Funktion bleibt beim Ableiten unverändert. Bei einer anderen Basis kommt der Faktor $\\ln a$ dazu: $(a^x)' = a^x \\cdot \\ln a$.",
    short: "Faktor $\\ln a$ vergessen: $(a^x)' = a^x \\cdot \\ln a$.",
  }),
  'log-base-ln-forgotten': () => ({
    detailed:
      "Nur beim natürlichen Logarithmus ist die Ableitung einfach $\\frac{1}{x}$. Bei einer anderen Basis kommt $\\ln a$ in den Nenner: $(\\log_a x)' = \\frac{1}{x \\cdot \\ln a}$.",
    short: "$\\ln a$ im Nenner vergessen: $(\\log_a x)' = \\frac{1}{x \\cdot \\ln a}$.",
  }),
  'tan-sin-cos-swapped': () => ({
    detailed:
      "Beim Tangens steht der Kosinus im Nenner, nicht der Sinus: $(\\tan x)' = \\frac{1}{\\cos^2 x}$. Das folgt aus $\\tan x = \\frac{\\sin x}{\\cos x}$ mit der Quotientenregel.",
    short: "Kosinus im Nenner: $(\\tan x)' = \\frac{1}{\\cos^2 x}$.",
  }),
  'arctan-sign': () => ({
    detailed: "Im Nenner steht ein Plus, kein Minus: $(\\arctan x)' = \\frac{1}{1 + x^2}$.",
    short: "Plus im Nenner: $(\\arctan x)' = \\frac{1}{1 + x^2}$.",
  }),
  'arctan-arcsin': () => ({
    detailed:
      "Das ist die Ableitung des Arkussinus: $(\\arcsin x)' = \\frac{1}{\\sqrt{1 - x^2}}$. Beim Arkustangens gibt es keine Wurzel: $(\\arctan x)' = \\frac{1}{1 + x^2}$.",
    short: "Verwechselt mit $\\arcsin$: $(\\arctan x)' = \\frac{1}{1 + x^2}$.",
  }),
  'product-derivatives-multiplied': ({ node }) => ({
    detailed: `Bei der Produktregel werden nicht einfach die beiden Ableitungen malgenommen. Jeder Summand enthält eine Ableitung und einen unveränderten Faktor: ${PRODUCT_RULE}. ${partsSentence(node)}`,
    short: `Nicht $u' \\cdot v'$, sondern ${PRODUCT_RULE}.`,
  }),
  'product-second-summand-missing': ({ node }) => ({
    detailed: `Dir fehlt der zweite Summand $u \\cdot v'$. Die Produktregel hat zwei Summanden: Einmal wird $u$ abgeleitet, einmal $v$: ${PRODUCT_RULE}. ${partsSentence(node)}`,
    short: `Es fehlt $u \\cdot v'$: ${PRODUCT_RULE}.`,
  }),
  'product-minus': ({ node }) => ({
    detailed: `In der Produktregel steht ein Plus, kein Minus: ${PRODUCT_RULE}. Das Minus gehört zur Quotientenregel. ${partsSentence(node)}`,
    short: `Plus statt Minus: ${PRODUCT_RULE}.`,
  }),
  'quotient-numerator-swapped': ({ node }) => ({
    detailed: `Im Zähler kommt zuerst $u' \\cdot v$, erst dann wird $u \\cdot v'$ abgezogen. Wegen des Minuszeichens ist die Reihenfolge wichtig: ${QUOTIENT_RULE}. ${partsSentence(node)}`,
    short: `Zuerst $u' \\cdot v$: ${QUOTIENT_RULE}.`,
  }),
  'quotient-denominator-not-squared': ({ node }) => ({
    detailed: `Der Nenner wird quadriert, unten steht also $v^2$ und nicht nur $v$. Quotientenregel: ${QUOTIENT_RULE}. ${partsSentence(node)}`,
    short: `Nenner quadrieren: ${QUOTIENT_RULE}.`,
  }),
  'quotient-separately': ({ node }) => ({
    detailed: `Einen Bruch darfst du nicht oben und unten einzeln ableiten. Dafür gibt es die Quotientenregel: ${QUOTIENT_RULE}. ${partsSentence(node)}`,
    short: `Nicht $\\frac{u'}{v'}$, sondern ${QUOTIENT_RULE}.`,
  }),
  'chain-inner-forgotten': ({ node }) => ({
    detailed: `Du hast die innere Ableitung vergessen. Die Kettenregel heißt: äußere Ableitung mal innere Ableitung, ${CHAIN_RULE}. Innen steckt hier ${m(node.parts.inner!)}. Mit der Ableitung davon musst du noch malnehmen.`,
    short: `Innere Ableitung fehlt: noch mal ${tex(prime(node.parts.inner!))}.`,
  }),
  'chain-outer-wrong-argument': ({ node }) => ({
    detailed: `In der äußeren Ableitung muss die innere Funktion ${m(node.parts.inner!)} stehen bleiben. Du hast dort stattdessen nur $x$ eingesetzt. Kettenregel: ${CHAIN_RULE}.`,
    short: `In der äußeren Ableitung steht ${m(node.parts.inner!)}, nicht $x$.`,
  }),
  'chain-inner-derivative-substituted': ({ node }) => ({
    detailed: `Du hast die innere Ableitung in die äußere Ableitung eingesetzt. In der äußeren Ableitung bleibt aber die innere Funktion ${m(node.parts.inner!)} stehen; mit der inneren Ableitung wird danach malgenommen: ${CHAIN_RULE}.`,
    short: `Innere Ableitung malnehmen, nicht einsetzen: ${CHAIN_RULE}.`,
  }),
  'chain-times-inner-function': ({ node }) => ({
    detailed: `Du hast mit der inneren Funktion ${m(node.parts.inner!)} malgenommen statt mit ihrer Ableitung. Kettenregel: ${CHAIN_RULE}. Am Ende steht $g'(x)$, nicht $g(x)$.`,
    short: `Mal ${tex(prime(node.parts.inner!))}, nicht mal ${m(node.parts.inner!)}.`,
  }),
  'logarithmic-power-rule': () => ({
    detailed: `Die Potenzregel gilt nur für einen festen Exponenten. Hier hängt der Exponent von $x$ ab, deshalb leitest du logarithmisch ab: ${tex(RULES.logarithmic.formula)}.`,
    short: `Exponent hängt von $x$ ab: ${tex(RULES.logarithmic.formula)}.`,
  }),
  'logarithmic-as-exponential': () => ({
    detailed: `Die Regel $(a^x)' = a^x \\cdot \\ln a$ gilt nur für eine feste Basis. Hier hängt auch die Basis von $x$ ab, deshalb leitest du logarithmisch ab: ${tex(RULES.logarithmic.formula)}.`,
    short: `Basis hängt von $x$ ab: ${tex(RULES.logarithmic.formula)}.`,
  }),
  'logarithmic-factor-forgotten': ({ node }) => ({
    detailed: `Die Ableitung von ${m(node.children[0].input)} ist erst die Ableitung von $\\ln f(x)$, also $\\frac{f'(x)}{f(x)}$. Für $f'(x)$ musst du noch mit ${m(node.input)} malnehmen: ${tex(RULES.logarithmic.formula)}.`,
    short: `Noch mit ${m(node.input)} malnehmen.`,
  }),
  'arccos-sign': () => ({
    detailed: "Beim Arkuskosinus steht ein Minuszeichen vor dem Bruch: $(\\arccos x)' = -\\frac{1}{\\sqrt{1 - x^2}}$. Ohne Minus ist es die Ableitung des Arkussinus.",
    short: "Minus vergessen: $(\\arccos x)' = -\\frac{1}{\\sqrt{1 - x^2}}$.",
  }),
  'arcsin-arccos': () => ({
    detailed: "Das Minuszeichen gehört zum Arkuskosinus. Beim Arkussinus steht keins: $(\\arcsin x)' = \\frac{1}{\\sqrt{1 - x^2}}$.",
    short: "Ohne Minus: $(\\arcsin x)' = \\frac{1}{\\sqrt{1 - x^2}}$.",
  }),
  'arcsin-root-sign': () => ({
    detailed: "Unter der Wurzel steht $1 - x^2$, nicht $1 + x^2$: $(\\arcsin x)' = \\frac{1}{\\sqrt{1 - x^2}}$. Der Arkussinus ist nur für $-1 < x < 1$ ableitbar, dort ist $1 - x^2$ positiv.",
    short: "Minus unter der Wurzel: $(\\arcsin x)' = \\frac{1}{\\sqrt{1 - x^2}}$.",
  }),
  'sinh-sign': () => ({
    detailed: "Beim Sinus hyperbolicus entsteht kein Minuszeichen: $(\\sinh x)' = \\cosh x$. Bei den Hyperbelfunktionen gibt es beim Ableiten überhaupt kein Minus.",
    short: "Ohne Minus: $(\\sinh x)' = \\cosh x$.",
  }),
  'cosh-sign': () => ({
    detailed: "Anders als beim Kosinus entsteht beim Kosinus hyperbolicus kein Minuszeichen: $(\\cosh x)' = \\sinh x$.",
    short: "Ohne Minus: $(\\cosh x)' = \\sinh x$.",
  }),
  'tanh-like-tan': () => ({
    detailed: "Beim Tangens hyperbolicus steht der Kosinus hyperbolicus im Nenner, nicht der Kosinus: $(\\tanh x)' = \\frac{1}{\\cosh^2 x}$.",
    short: "$\\cosh$ statt $\\cos$: $(\\tanh x)' = \\frac{1}{\\cosh^2 x}$.",
  }),
  'tanh-sinh-cosh-swapped': () => ({
    detailed:
      "Im Nenner steht der Kosinus hyperbolicus, nicht der Sinus hyperbolicus: $(\\tanh x)' = \\frac{1}{\\cosh^2 x}$. Das folgt aus $\\tanh x = \\frac{\\sinh x}{\\cosh x}$ mit der Quotientenregel.",
    short: "$\\cosh$ im Nenner: $(\\tanh x)' = \\frac{1}{\\cosh^2 x}$.",
  }),
  'arsinh-arcosh': () => ({
    detailed:
      "Beim Areasinus hyperbolicus steht $x^2 + 1$ unter der Wurzel: $(\\operatorname{arsinh} x)' = \\frac{1}{\\sqrt{x^2 + 1}}$. Mit $x^2 - 1$ ist es die Ableitung des Areakosinus hyperbolicus.",
    short: "Plus unter der Wurzel: $(\\operatorname{arsinh} x)' = \\frac{1}{\\sqrt{x^2 + 1}}$.",
  }),
  'arcosh-arsinh': () => ({
    detailed:
      "Beim Areakosinus hyperbolicus steht $x^2 - 1$ unter der Wurzel: $(\\operatorname{arcosh} x)' = \\frac{1}{\\sqrt{x^2 - 1}}$. Mit $x^2 + 1$ ist es die Ableitung des Areasinus hyperbolicus.",
    short: "Minus unter der Wurzel: $(\\operatorname{arcosh} x)' = \\frac{1}{\\sqrt{x^2 - 1}}$.",
  }),
  'artanh-arctan': () => ({
    detailed:
      "Beim Areatangens hyperbolicus steht $1 - x^2$ im Nenner: $(\\operatorname{artanh} x)' = \\frac{1}{1 - x^2}$. Mit $1 + x^2$ ist es die Ableitung des Arkustangens.",
    short: "Minus im Nenner: $(\\operatorname{artanh} x)' = \\frac{1}{1 - x^2}$.",
  }),
  'implicit-y-constant': () => ({
    detailed: `$y$ ist keine feste Zahl, sondern hängt von $x$ ab. Beim Ableiten eines Terms mit $y$ fällt es deshalb nicht weg, sondern es entsteht nach der Kettenregel der Faktor $y'$: ${IMPLICIT_RULE}.`,
    short: `$y$ hängt von $x$ ab: ${IMPLICIT_RULE}.`,
  }),
  'implicit-y-prime-forgotten': () => ({
    detailed: `Du hast $y$ abgeleitet, als wäre es $x$. Weil $y$ von $x$ abhängt, kommt nach der Kettenregel noch der Faktor $y'$ dazu (die innere Ableitung): ${IMPLICIT_RULE}.`,
    short: `Faktor $y'$ vergessen: ${IMPLICIT_RULE}.`,
  }),
  'implicit-x-as-constant': ({ node }) => ({
    detailed: `Bei ${m(node.input)} hängen beide Faktoren von $x$ ab, auch der mit $y$. Du brauchst die Produktregel: ${PRODUCT_RULE}. ${partsSentence(node)}`,
    short: `Beide Faktoren hängen von $x$ ab: ${PRODUCT_RULE}.`,
  }),
  'implicit-constant-side-kept': ({ input }) => ({
    detailed: `Auch die andere Seite der Gleichung wird abgeleitet. ${m(input)} ist eine feste Zahl, ihre Ableitung ist $0$.`,
    short: `Auch rechts ableiten: ${tex(chain(prime(input), '0'))}.`,
  }),
  // --- Fallen wie in der Klausur (M13 Schritt 4a-2)
  'abl-konstante-abgeleitet': ({ input, node }) => ({
    detailed: `${trapNumberSentence(input, node.variable)} Eine feste Zahl ändert sich nicht, wenn sich $${node.variable}$ ändert, ihre Ableitung ist immer $0$: $(c)' = 0$. Du hast ${m(input)} abgeleitet, als stünde dort $${node.variable}$.`,
    short: `${m(input)} ist eine feste Zahl: $(c)' = 0$.`,
  }),
  'abl-konstanter-faktor-abgeleitet': ({ node }) => {
    const c = node.parts.factor!
    return {
      detailed: `${trapNumberSentence(c, node.variable)} Als Faktor bleibt sie beim Ableiten einfach stehen (Faktorregel): ${tex(RULES.constantFactor.formula)}. Du hast die Produktregel genommen und ${m(c)} dabei wie $${node.variable}$ abgeleitet. Mit der Produktregel ginge es auch, aber dann ist ${tex(`\\left(${toLatex(c)}\\right)' = 0`)}.`,
      short: `${m(c)} ist eine feste Zahl: ${tex(RULES.constantFactor.formula)}.`,
    }
  },
  'abl-potenz-wie-exponentialfunktion': ({ node }) => {
    const c = node.parts.exponent!
    return {
      detailed: `Bei ${m(node.input)} steht $${node.variable}$ unten in der Basis, oben steht die feste Zahl ${m(c)}. Das ist eine Potenz, keine Exponentialfunktion: Es gilt die Potenzregel ${tex(RULES.power.formula)}, auch für einen Exponenten wie ${m(c)}. Die Regel ${tex(RULES.expBase.formula)} gilt nur, wenn $x$ oben im Exponenten steht.`,
      short: `Potenz, keine Exponentialfunktion: ${tex(RULES.power.formula)}.`,
    }
  },
  'abl-x-hoch-e-wie-e-funktion': ({ node }) => ({
    detailed: `${m(node.input)} ist nicht die e-Funktion: Hier steht $${node.variable}$ unten in der Basis, oben die feste Zahl $e$, etwa ${tex(approxLatex(E))}. Unverändert bleibt beim Ableiten nur $e^x$. Für ${m(node.input)} gilt die Potenzregel ${tex(RULES.power.formula)}.`,
    short: `Potenz, nicht $e^x$: ${tex(RULES.power.formula)}.`,
  }),
  'abl-quadrat-im-argument': ({ node }) => {
    const { input } = node
    if (input.kind !== 'fn' || input.arg.kind !== 'pow') throw new Error('abl-quadrat-im-argument erwartet z. B. sin(x²)')
    const v = variable(node.variable)
    const other = pow(fn(input.name, v), input.arg.exp)
    const meant = `\\left(${toLatex(fn(input.name, v))}\\right)^{${toLatex(input.arg.exp)}}`
    return {
      detailed: `Achtung, Schreibweise: Bei ${m(input)} steckt ${m(input.arg)} in der Funktion. Das ist etwas anderes als ${tex(`${toLatex(other)} = ${meant}`)}, wo die Funktion selbst die Potenz hat. Hier brauchst du die Kettenregel mit der inneren Funktion ${m(input.arg)}: ${CHAIN_RULE}.`,
      short: `Bei ${m(input)} steckt ${m(input.arg)} innen: Kettenregel.`,
    }
  },
  'abl-tan-wie-tanh': () => ({
    detailed: "Beim Tangens steht ein Plus: $(\\tan x)' = \\frac{1}{\\cos^2 x} = 1 + \\tan^2 x$. Das Minus gehört zum Tangens hyperbolicus: $(\\tanh x)' = 1 - \\tanh^2 x$.",
    short: "Plus: $(\\tan x)' = 1 + \\tan^2 x$.",
  }),
  'abl-tan-klammer': ({ node }) => ({
    detailed: `Mit $(\\tan u)' = 1 + \\tan^2 u$ wird die ganze Summe $1 + \\tan^2 u$ mit der inneren Ableitung malgenommen, nicht nur $\\tan^2 u$: ${tex("\\bigl(\\tan(g(x))\\bigr)' = \\bigl(1 + \\tan^2(g(x))\\bigr) \\cdot g'(x)")}. Die Klammer darf nicht fehlen. Innen steckt hier ${m(node.parts.inner!)}.`,
    short: `Klammer: ${tex("\\bigl(1 + \\tan^2 u\\bigr) \\cdot u'")}.`,
  }),
  'notation-power-on-name': ({ input }) => {
    // \sin^2 x bedeutet (\sin x)^2: außen die Potenz, innen der Sinus
    if (input.kind !== 'pow' || input.base.kind !== 'fn') throw new Error('notation-power-on-name erwartet z. B. sin² x')
    const written = toLatex(input)
    const meant = `\\left(${toLatex(input.base)}\\right)^{${toLatex(input.exp)}}`
    const misread = fn(input.base.name, pow(input.base.arg, input.exp))
    return {
      detailed: `Achtung, Schreibweise: ${tex(`${written} = ${meant}`)}. Außen steht also die Potenz, innen ${m(input.base)}. Das ist etwas anderes als ${m(misread)}.`,
      short: `${tex(`${written} = ${meant}`)}: außen die Potenz.`,
    }
  },
}

// Erklärung zu einem falschen Ergebnis: Was genau ist an der Fehlerstelle schiefgegangen?
// Das Endergebnis des ganzen Schritts wird nicht verraten, das rechnet man danach selbst.
export function explainError(wrongAnswer: WrongAnswer): Explanation {
  const { node, errorRule } = wrongAnswer
  const formula = errorRule.apply(node)
  const local = node.variable === wrongAnswer.derivation.variable
  const right = tex(chain(prime(node.input), node.result))
  const context: ErrorContext = {
    node,
    input: node.input,
    correct: node.result,
    wrong: formula ? finalForm(formula) : wrongAnswer.result,
    n: exponentOf(node),
    local,
    rightIs: local ? ` Richtig ist ${right}.` : '',
    rightShort: local ? right : tex(RULES.power.formula),
  }
  const specific = ERROR_TEXTS[errorRule.id]?.(context)
  return (
    specific ?? {
      detailed: `${FALLBACK_MARKER} ${errorRule.name}. So sieht er allgemein aus: ${tex(errorRule.wrongFormula)}. Richtig ist hier ${tex(chain(prime(node.input), node.result))}.`,
      short: `${errorRule.name}. Richtig: ${tex(chain(prime(node.input), node.result))}.`,
    }
  )
}

// Erklärung, wenn eine Konstante beim Ableiten stehen gelassen wurde
export function explainConstantKept(constant: Expr): Explanation {
  return {
    detailed: `Eine Zahl ohne $x$ (eine Konstante) fällt beim Ableiten weg, sie bleibt nicht stehen. Ihre Ableitung ist $0$: ${tex(chain(prime(constant), '0'))}.`,
    short: `Konstante: ${tex(chain(prime(constant), '0'))}.`,
  }
}

// --- Vorher umformen (M13 Schritt 4a-3) ---
// Schritt „Umformen“: Logarithmengesetze bzw. Wurzeln und Brüche als Potenzen. Die Erklärungen nennen die Gesetze, die in
// der Aufgabe vorkommen; „Warum ist das falsch?“ nennt den Fehler und das richtige Gesetz, nicht die umgeformte Funktion.

const LAW_SENTENCE: Record<PrepareLaw, string> = {
  'ln-produkt': 'Der Logarithmus eines Produkts ist die Summe der Logarithmen: $\\ln(a \\cdot b) = \\ln a + \\ln b$.',
  'ln-quotient': 'Der Logarithmus eines Bruchs ist die Differenz: $\\ln\\left(\\frac{a}{b}\\right) = \\ln a - \\ln b$.',
  'ln-potenz': 'Ein Exponent kommt als Faktor vor den Logarithmus: $\\ln(a^{k}) = k \\cdot \\ln a$.',
  'ln-wurzel': 'Eine Wurzel ist eine Potenz mit Bruch als Exponent: $\\ln\\sqrt[n]{a} = \\frac{1}{n} \\cdot \\ln a$.',
  'ln-e': '$\\ln$ und $e$ heben sich auf: $\\ln(e^{u}) = u$.',
  'potenz-nenner': 'Ein $x^n$ im Nenner wird zu einer Potenz mit negativem Exponenten: $\\frac{c}{x^{n}} = c \\cdot x^{-n}$.',
  'potenz-wurzel': 'Eine Wurzel ist eine Potenz mit Bruch als Exponent: $\\sqrt[n]{x^{m}} = x^{\\frac{m}{n}}$.',
  'potenz-produkt': 'Bei gleicher Basis werden die Exponenten addiert: $x^{a} \\cdot x^{b} = x^{a + b}$.',
  'bruch-teilen': 'Steht im Nenner nur ein Glied, teilst du jeden Summanden des Zählers einzeln: $\\frac{a + b}{c} = \\frac{a}{c} + \\frac{b}{c}$.',
  'potenz-klammer':
    'Steht oben nur eine Zahl, schreibst du die Klammer im Nenner mit negativem Exponenten: $\\frac{c}{(2x + 1)^{n}} = c \\cdot (2x + 1)^{-n}$. Dann reicht die Kettenregel, die Quotientenregel brauchst du nicht.',
}

export function explainPrepare(kind: PrepareKind, prepared: Prepared): Explanation {
  const intro =
    kind === 'ln'
      ? 'Zerlege den Logarithmus vor dem Ableiten. Dann leitest du nur noch einfache Logarithmen und die Hochzahlen ab, statt Ketten- und Produktregel ineinander.'
      : 'Schreibe Wurzeln und Brüche vor dem Ableiten als Potenzen. Dann reicht die Potenzregel, die Quotientenregel brauchst du nicht.'
  const result = tex(`f(x) = ${toLatex(prepared.result)}`)
  return {
    detailed: [intro, ...prepared.laws.map((l) => LAW_SENTENCE[l]), `Umgeformt: ${result}.`].join('\n'),
    short: result,
  }
}

export function hintPrepare(kind: PrepareKind): string {
  return kind === 'ln'
    ? 'Zerlege den Logarithmus: Aus einem Produkt wird eine Summe, aus einem Bruch eine Differenz, ein Exponent kommt als Faktor nach vorne, und $\\ln(e^{u}) = u$. Ein Logarithmus einer Summe bleibt, wie er ist.'
    : 'Schreibe jede Wurzel und jedes $x$ im Nenner als Potenz: $\\frac{1}{x^{n}} = x^{-n}$ und $\\sqrt[n]{x^{m}} = x^{\\frac{m}{n}}$. Einen Bruch mit nur einem Glied im Nenner teilst du vorher auf.'
}

// Tipp für die ganze Aufgabe im freien Modus: erst umformen, dann die Regel der umgeformten Funktion
export function prepareRuleHint(kind: PrepareKind, inner: Explanation): Explanation {
  const first = kind === 'ln' ? 'Forme zuerst mit den Logarithmengesetzen um.' : 'Schreibe zuerst Wurzeln und Brüche als Potenzen.'
  return { detailed: `${first} Danach: ${inner.detailed}`, short: `${first} ${inner.short}` }
}

const PREPARE_MISTAKE_TEXTS: Record<string, Explanation> = {
  'umf-ln-produkt-mal': {
    detailed: 'Der Logarithmus eines Produkts ist die Summe der Logarithmen, nicht ihr Produkt: $\\ln(a \\cdot b) = \\ln a + \\ln b$. Aus Malnehmen im Logarithmus wird Addieren.',
    short: '$\\ln(a \\cdot b) = \\ln a + \\ln b$, nicht $\\ln a \\cdot \\ln b$.',
  },
  'umf-ln-quotient-geteilt': {
    detailed: 'Der Logarithmus eines Bruchs ist die Differenz der Logarithmen, nicht ihr Bruch: $\\ln\\left(\\frac{a}{b}\\right) = \\ln a - \\ln b$. Aus Teilen im Logarithmus wird Abziehen.',
    short: '$\\ln\\left(\\frac{a}{b}\\right) = \\ln a - \\ln b$, nicht $\\frac{\\ln a}{\\ln b}$.',
  },
  'umf-ln-quotient-plus': {
    detailed: 'Beim Bruch wird der Logarithmus des Nenners abgezogen, nicht addiert: $\\ln\\left(\\frac{a}{b}\\right) = \\ln a - \\ln b$. Addiert wird nur beim Produkt.',
    short: 'Nenner: $- \\ln b$.',
  },
  'umf-ln-potenz-hoch': {
    detailed: 'Der Exponent kommt als Faktor vor den Logarithmus: $\\ln(a^{k}) = k \\cdot \\ln a$. Er bleibt nicht als Hochzahl am Logarithmus stehen; $(\\ln a)^{k}$ ist etwas anderes.',
    short: '$\\ln(a^{k}) = k \\cdot \\ln a$, nicht $(\\ln a)^{k}$.',
  },
  'umf-ln-wurzel-faktor': {
    detailed: 'Eine $n$-te Wurzel ist die Potenz mit dem Exponenten $\\frac{1}{n}$: $\\sqrt[n]{a} = a^{\\frac{1}{n}}$. Vor den Logarithmus kommt deshalb $\\frac{1}{n}$, nicht $n$: $\\ln\\sqrt[n]{a} = \\frac{1}{n} \\cdot \\ln a$.',
    short: '$\\ln\\sqrt[n]{a} = \\frac{1}{n} \\cdot \\ln a$.',
  },
  'umf-ln-summe-zerlegt': {
    detailed: 'Für eine Summe im Logarithmus gibt es kein Gesetz: $\\ln(a + b)$ ist nicht $\\ln a + \\ln b$. Zerlegen darfst du nur Produkte, Brüche, Potenzen und Wurzeln; der Logarithmus einer Summe bleibt stehen und wird mit der Kettenregel abgeleitet.',
    short: '$\\ln(a + b)$ bleibt stehen.',
  },
  'umf-potenz-vorzeichen': {
    detailed: 'Holst du eine Potenz aus dem Nenner nach oben, bekommt ihr Exponent ein Minus: $\\frac{1}{x^{n}} = x^{-n}$. Ohne das Minus stünde die Potenz noch im Nenner.',
    short: '$\\frac{1}{x^{n}} = x^{-n}$.',
  },
  'umf-potenz-wurzel-kehrwert': {
    detailed: 'Bei einer Wurzel steht der Exponent unter der Wurzel im Zähler und die Wurzelzahl im Nenner: $\\sqrt[n]{x^{m}} = x^{\\frac{m}{n}}$. Die Quadratwurzel ist die Wurzel mit $n = 2$.',
    short: '$\\sqrt[n]{x^{m}} = x^{\\frac{m}{n}}$.',
  },
  'umf-potenz-produkt-mal': {
    detailed: 'Bei gleicher Basis werden die Exponenten addiert, nicht malgenommen: $x^{a} \\cdot x^{b} = x^{a + b}$. Malgenommen wird nur bei einer Potenz von einer Potenz, $\\left(x^{a}\\right)^{b} = x^{a \\cdot b}$.',
    short: '$x^{a} \\cdot x^{b} = x^{a + b}$.',
  },
  'umf-potenz-zahl-nenner': {
    detailed: 'Nur die Potenz von $x$ kommt mit negativem Exponenten nach oben. Eine Zahl $a$ im Nenner bleibt ein Teiler: $\\frac{c}{a \\cdot x^{n}} = \\frac{c}{a} \\cdot x^{-n}$.',
    short: 'Die Zahl im Nenner bleibt ein Teiler: $\\frac{c}{a \\cdot x^{n}} = \\frac{c}{a} \\cdot x^{-n}$.',
  },
  'umf-bruch-nur-erster': {
    detailed: 'Beim Aufteilen wird jeder Summand des Zählers durch den Nenner geteilt, nicht nur der erste: $\\frac{a + b}{c} = \\frac{a}{c} + \\frac{b}{c}$.',
    short: '$\\frac{a + b}{c} = \\frac{a}{c} + \\frac{b}{c}$.',
  },
}

export function explainPrepareMistake(id: string): Explanation {
  const text = PREPARE_MISTAKE_TEXTS[id]
  if (!text) throw new Error(`Kein Text zum Fehler beim Umformen: ${id}`)
  return text
}
