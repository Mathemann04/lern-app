import { type Derivation, derive } from '../derive/derive.ts'
import { type WrongAnswer, wrongAnswers } from '../derive/errorRules.ts'
import {
  DEPENDENT,
  type ImplicitDerivation,
  type ImplicitWrongAnswer,
  type SolveMistake,
  deriveImplicit,
  implicitCurvePoints,
  implicitResult,
  implicitWrongAnswers,
  solveMistakes,
} from '../derive/implicit.ts'
import { clearlyDifferent } from './numeric.ts'
import { contains, key } from '../expr/compare.ts'
import { type Env, evaluate } from '../expr/evaluate.ts'
import { normalize } from '../expr/normalize.ts'
import { samplePoints } from '../expr/sample.ts'
import { type Equation, type Expr, asRational, neg, num, pow, root } from '../expr/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { createRng } from '../random/rng.ts'

// Prüft eine frei eingegebene Ableitung: Ist sie gleichwertig zur Lösung (in jeder
// richtigen Form)? Wenn nicht: Passt sie zu einem typischen Fehler aus den Fehlerregeln?
// Gleichwertig heißt: gleiche Normalform, sonst gleiche Werte an vielen Stellen im
// Definitionsbereich der Aufgabe. Beim impliziten Ableiten zählen Stellen auf der Kurve:
// Dort sind auch Formen gleich, die die Gleichung schon benutzen.

export type FunctionAnswerContext = {
  readonly kind: 'function'
  readonly task: Expr
  readonly derivation: Derivation
  readonly wrongAnswers: readonly WrongAnswer[]
  readonly points: readonly Env[]
  // zweite Ableitung (M13 Schritt 4a-1): die Funktion selbst; task ist dann ihre erste Ableitung
  readonly original?: Expr
}

export type ImplicitAnswerContext = {
  readonly kind: 'implicit'
  readonly equation: Equation
  readonly derivation: ImplicitDerivation
  // y' in x und y
  readonly result: Expr
  // typische Fehler beim Ableiten, die zu einem anderen y' führen
  readonly wrongAnswers: readonly ImplicitWrongAnswer[]
  // typische Fehler beim Auflösen nach y'
  readonly mistakes: ReadonlyArray<{ readonly mistake: SolveMistake; readonly result: Expr }>
  // Punkte (x, y) auf der Kurve
  readonly points: readonly Env[]
}

export type AnswerContext = FunctionAnswerContext | ImplicitAnswerContext

export type Verdict =
  | { readonly kind: 'unreadable'; readonly message: string }
  | { readonly kind: 'correct'; readonly answer: Expr }
  // passt zu einem typischen Fehler
  | { readonly kind: 'knownError'; readonly answer: Expr; readonly wrong: WrongAnswer }
  // die Funktion selbst statt ihrer Ableitung
  | { readonly kind: 'functionItself'; readonly answer: Expr }
  // zweite Ableitung gesucht, aber erst die erste eingegeben
  | { readonly kind: 'firstDerivative'; readonly answer: Expr }
  // richtig bis auf das Vorzeichen bzw. einen Zahlenfaktor
  | { readonly kind: 'wrongSign'; readonly answer: Expr }
  | { readonly kind: 'wrongFactor'; readonly answer: Expr }
  // implizit: Fehler beim Auflösen nach y'; y durch einen Term mit x ersetzt
  | { readonly kind: 'solveMistake'; readonly answer: Expr; readonly mistake: SolveMistake }
  | { readonly kind: 'keepY'; readonly answer: Expr }
  | { readonly kind: 'wrong'; readonly answer: Expr }

const POINT_COUNT = 40
// Mindestzahl verglichener Stellen für „richtig"; für typische Fehler mit kleinerem
// Definitionsbereich (z. B. 1/\sqrt{1 - x^2}) reichen weniger
const MIN_COMPARED_CORRECT = 8
const MIN_COMPARED_ERROR = 3
const RELATIVE_TOLERANCE = 1e-7
// Nur aussagekräftige Werte vergleichen (wie in numeric.ts)
const SMALLEST_INFORMATIVE = 1e-6
const LARGEST_INFORMATIVE = 1e12

export function prepareAnswerCheck(task: Expr): FunctionAnswerContext {
  const derivation = derive(task)
  return {
    kind: 'function',
    task,
    derivation,
    wrongAnswers: wrongAnswers(task, derivation),
    points: samplePoints([task, derivation.result], createRng(`prüfen:${key(task)}`), POINT_COUNT),
  }
}

// Zweite Ableitung: geprüft wird die Ableitung von f'; typische Fehler sind die beim Ableiten von f'
export function prepareSecondCheck(f: Expr): FunctionAnswerContext {
  return { ...prepareAnswerCheck(derive(f).result), original: f }
}

export function prepareImplicitCheck(equation: Equation): ImplicitAnswerContext {
  const derivation = deriveImplicit(equation)
  const result = implicitResult(derivation)
  const points = implicitCurvePoints(equation, 'prüfen')
  // nur Fehler, die zu einem eigenen y' führen (auf der Kurve deutlich verschieden)
  const wrongAnswers: ImplicitWrongAnswer[] = []
  // Verschieden in beide Richtungen: Ein Ergebnis 0 hat keine aussagekräftigen Werte zum Vergleichen
  const differ = (a: Expr, b: Expr) => clearlyDifferent(a, b, points) || clearlyDifferent(b, a, points)
  for (const wrong of implicitWrongAnswers(equation, derivation)) {
    const solved = wrong.solved
    if (!solved || asRational(solved) !== null || !differ(result, solved)) continue
    if (wrongAnswers.some((other) => !differ(other.solved!, solved))) continue
    wrongAnswers.push(wrong)
  }
  return { kind: 'implicit', equation, derivation, result, wrongAnswers, mistakes: solveMistakes(derivation, points), points }
}

const close = (a: number, b: number) => Math.abs(a - b) <= RELATIVE_TOLERANCE * Math.max(Math.abs(a), Math.abs(b))

// Hat candidate an allen aussagekräftigen Stellen denselben Wert wie reference?
// Wo reference definiert ist, muss auch candidate definiert sein. Die Normalform allein
// reicht nicht: Sie darf den Definitionsbereich vergrößern (\sqrt{x} \cdot \sqrt{x} → x).
export function sameFunction(reference: Expr, candidate: Expr, points: readonly Env[], minCompared = MIN_COMPARED_CORRECT): boolean {
  let compared = 0
  let differs = false
  for (const point of points) {
    const a = evaluate(reference, point)
    const size = Math.abs(a)
    if (Number.isNaN(a) || size < SMALLEST_INFORMATIVE || size > LARGEST_INFORMATIVE) continue
    const b = evaluate(candidate, point)
    if (Number.isNaN(b)) return false
    compared++
    if (!close(a, b)) differs = true
  }
  if (!differs && compared >= minCompared) return true
  // Gleiche Normalform: gleichwertig, auch wenn Rundungsfehler oder zu wenige Stellen die Zahlen stören
  return key(normalize(reference)) === key(normalize(candidate))
}

// candidate = c · reference mit fester Zahl c? Liefert c oder null.
function constantRatio(reference: Expr, candidate: Expr, points: readonly Env[]): number | null {
  let ratio: number | null = null
  let compared = 0
  for (const point of points) {
    const a = evaluate(reference, point)
    const size = Math.abs(a)
    if (Number.isNaN(a) || size < SMALLEST_INFORMATIVE || size > LARGEST_INFORMATIVE) continue
    const b = evaluate(candidate, point)
    if (!Number.isFinite(b)) return null
    const r = b / a
    if (ratio === null) ratio = r
    else if (!close(ratio, r)) return null
    compared++
  }
  return compared >= MIN_COMPARED_CORRECT ? ratio : null
}

// Alle Buchstaben (Variablen) in einem Term
export function variablesOf(e: Expr, found = new Set<string>()): Set<string> {
  switch (e.kind) {
    case 'var':
      found.add(e.name)
      break
    case 'add':
      e.terms.forEach((t) => variablesOf(t, found))
      break
    case 'mul':
      e.factors.forEach((f) => variablesOf(f, found))
      break
    case 'neg':
    case 'root':
    case 'fn':
      variablesOf(e.arg, found)
      break
    case 'div':
      variablesOf(e.num, found)
      variablesOf(e.den, found)
      break
    case 'pow':
      variablesOf(e.base, found)
      variablesOf(e.exp, found)
      break
    case 'log':
      variablesOf(e.base, found)
      variablesOf(e.arg, found)
      break
  }
  return found
}

export function checkAnswer(context: AnswerContext, latex: string): Verdict {
  const implicit = context.kind === 'implicit'
  // y' gehört nicht ins Ergebnis (links vom Gleichheitszeichen darf es stehen)
  if (implicit && /'|\\prime/.test(latex.split('=').at(-1)!)) {
    return { kind: 'unreadable', message: "Im Ergebnis stehen nur $x$ und $y$, kein $y'$. Löse nach $y'$ auf." }
  }
  const parsed = parseLatex(latex)
  if (!parsed.ok) return { kind: 'unreadable', message: parsed.message }
  const answer = parsed.expr

  const allowed = implicit ? ['x', DEPENDENT] : ['x']
  const unknown = [...variablesOf(answer)].filter((name) => !allowed.includes(name))
  if (unknown.length > 0) {
    const name = unknown[0]
    const capital = allowed.find((v) => v.toUpperCase() === name)
    return {
      kind: 'unreadable',
      message: capital
        ? `Schreibe $${capital}$ bitte klein.`
        : implicit
          ? `Im Ergebnis kommen nur $x$ und $y$ vor. Was soll $${name}$ bedeuten?`
          : `In der Ableitung kommt nur $x$ vor. Was soll $${name}$ bedeuten?`,
    }
  }

  return implicit ? checkImplicit(context, answer) : checkFunction(context, answer)
}

// Hochzahlen mit ungeradem Nenner als Wurzel gelesen: x^{-\frac{2}{3}} wie \frac{1}{\sqrt[3]{x^2}}. Seit M6 Schritt 4c ist
// \sqrt[3]{x} auch für x < 0 definiert, x^{\frac{1}{3}} nicht; wer die Ableitung von \sqrt[3]{x} wie im Buch als Potenz
// schreibt, meint dieselbe Funktion und soll nicht an den Stellen x < 0 scheitern.
export function oddPowersAsRoots(e: Expr): Expr {
  switch (e.kind) {
    case 'num':
    case 'const':
    case 'var':
      return e
    case 'add':
      return { ...e, terms: e.terms.map(oddPowersAsRoots) }
    case 'mul':
      return { ...e, factors: e.factors.map(oddPowersAsRoots) }
    case 'neg':
    case 'root':
    case 'fn':
      return { ...e, arg: oddPowersAsRoots(e.arg) }
    case 'div':
      return { ...e, num: oddPowersAsRoots(e.num), den: oddPowersAsRoots(e.den) }
    case 'log':
      return { ...e, base: oddPowersAsRoots(e.base), arg: oddPowersAsRoots(e.arg) }
    case 'pow': {
      const base = oddPowersAsRoots(e.base)
      const r = asRational(e.exp)
      if (r && r.d > 1n && r.d % 2n === 1n) return pow(root(base, Number(r.d)), num(Number(r.n)))
      return { ...e, base, exp: oddPowersAsRoots(e.exp) }
    }
  }
}

function checkFunction(context: FunctionAnswerContext, answer: Expr): Verdict {
  const { task, derivation, points } = context
  const correct = derivation.result
  // verglichen wird mit Wurzeln statt Hochzahlen wie x^{\frac{1}{3}}; angezeigt bleibt die Eingabe
  const typed = oddPowersAsRoots(answer)
  if (sameFunction(correct, typed, points)) return { kind: 'correct', answer }
  // zweite Ableitung: f' oder f eingetippt sagt mehr als ein typischer Fehler beim Ableiten von f', der zufällig dasselbe
  // ergibt (bei cos x + sin x wäre f' sonst „Vorzeichen beim Sinus falsch“)
  if (context.original) {
    if (sameFunction(task, typed, points)) return { kind: 'firstDerivative', answer }
    if (sameFunction(context.original, typed, points)) return { kind: 'functionItself', answer }
  }
  for (const wrong of context.wrongAnswers) {
    if (sameFunction(wrong.result, typed, points, MIN_COMPARED_ERROR)) return { kind: 'knownError', answer, wrong }
  }
  if (sameFunction(task, typed, points)) return { kind: 'functionItself', answer }
  if (sameFunction(neg(correct), typed, points)) return { kind: 'wrongSign', answer }
  const ratio = constantRatio(correct, typed, points)
  if (ratio !== null && ratio !== 0) return { kind: 'wrongFactor', answer }
  return { kind: 'wrong', answer }
}

// Implizit: verglichen wird auf der Kurve
function checkImplicit(context: ImplicitAnswerContext, answer: Expr): Verdict {
  const { result, points } = context
  if (sameFunction(result, answer, points)) return { kind: 'correct', answer }
  for (const wrong of context.wrongAnswers) {
    if (sameFunction(wrong.solved!, answer, points, MIN_COMPARED_ERROR)) return { kind: 'knownError', answer, wrong }
  }
  for (const { mistake, result: wrong } of context.mistakes) {
    if (!sameFunction(wrong, answer, points, MIN_COMPARED_ERROR)) continue
    return mistake === 'sign' ? { kind: 'wrongSign', answer } : { kind: 'solveMistake', answer, mistake }
  }
  if (sameFunction(neg(result), answer, points)) return { kind: 'wrongSign', answer }
  // y durch einen Term mit x ersetzt: stimmt meist nur auf einem Teil der Kurve
  if (contains(result, DEPENDENT) && !contains(answer, DEPENDENT)) return { kind: 'keepY', answer }
  const ratio = constantRatio(result, answer, points)
  if (ratio !== null && ratio !== 0) return { kind: 'wrongFactor', answer }
  return { kind: 'wrong', answer }
}
