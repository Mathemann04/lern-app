import { describe, expect, it } from 'vitest'
import { compareValues } from '../check/numeric.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { equationToLatex, toLatex } from '../expr/print.ts'
import { sampleEnvs, samplePoints } from '../expr/sample.ts'
import {
  type Equation,
  type Expr,
  E,
  PI,
  add,
  eq,
  cos,
  div,
  exp,
  fn,
  ln,
  log,
  mul,
  num,
  pow,
  sin,
  sqrt,
  sub,
  tan,
  x,
  y,
} from '../expr/types.ts'
import { createRng } from '../random/rng.ts'
import { generateDerivativeTask } from '../tasks/derivativeTerms.ts'
import { LEVELS, blockSeed, formatTaskNumber } from '../tasks/taskNumber.ts'
import { allNodes, derive } from './derive.ts'
import { deriveImplicit, implicitWrongAnswers } from './implicit.ts'
import { ERROR_RULES, wrongAnswers } from './errorRules.ts'
import { PREPARE_MISTAKES, type PrepareKind, prepareMistakes } from './prepare.ts'

const x2 = pow(x, num(2))

// Die Beispiele aus dem Fehlerkatalog in docs/PLAN-M1.md
describe('Fehlerkatalog: Beispiele', () => {
  it.each<[string, Expr, string]>([
    ['power-exponent-not-reduced', pow(x, num(3)), '3x^{3}'],
    ['power-negative-wrong-direction', pow(x, num(-2)), '-\\frac{2}{x}'],
    ['power-sign-forgotten', div(num(1), x), '\\frac{1}{x^{2}}'],
    ['power-root-factor-forgotten', sqrt(x), '\\frac{1}{\\sqrt{x}}'],
    ['power-fraction-numerator-only', pow(x, num(2, 3)), '\\frac{2}{3}\\sqrt[3]{x}'],
    ['power-exponent-not-multiplied', pow(x, num(3)), 'x^{2}'],
    ['factor-forgotten', mul(num(5), pow(x, num(3))), '3x^{2}'],
    ['constant-summand-kept', add(x2, num(5)), '2x + 5'],
    ['exp-power-rule', exp(x), 'xe^{x - 1}'],
    ['sin-sign', sin(x), '-\\cos x'],
    ['cos-sign', cos(x), '\\sin x'],
    ['ln-like-exp', ln(x), '\\ln x'],
    ['ln-reciprocal-of-ln', ln(x), '\\frac{1}{\\ln x}'],
    ['product-derivatives-multiplied', mul(x2, exp(x)), '2xe^{x}'],
    ['product-second-summand-missing', mul(x2, sin(x)), '2x\\sin x'],
    ['product-minus', mul(x2, exp(x)), '(-x^{2} + 2x)e^{x}'],
    ['quotient-numerator-swapped', div(sin(x), x), '\\frac{\\sin x - x\\cos x}{x^{2}}'],
    ['quotient-denominator-not-squared', div(sin(x), x), '\\frac{x\\cos x - \\sin x}{x}'],
    ['quotient-separately', div(sin(x), x), '\\cos x'],
    ['chain-inner-forgotten', sin(mul(num(3), x)), '\\cos(3x)'],
    ['chain-outer-wrong-argument', sin(mul(num(3), x)), '3\\cos x'],
    ['chain-inner-derivative-substituted', sin(x2), '\\cos(2x)'],
    ['chain-times-inner-function', exp(x2), 'x^{2}e^{x^{2}}'],
    ['notation-power-on-name', pow(sin(x), num(2)), '2x\\cos(x^{2})'],
    ['exp-base-power-rule', pow(num(2), x), 'x \\cdot 2^{x - 1}'],
    ['exp-base-ln-forgotten', pow(num(2), x), '2^{x}'],
    ['log-base-ln-forgotten', log(num(2), x), '\\frac{1}{x}'],
    ['tan-sin-cos-swapped', tan(x), '\\frac{1}{\\sin^{2} x}'],
    ['arctan-sign', fn('arctan', x), '\\frac{1}{1 - x^{2}}'],
    ['arctan-arcsin', fn('arctan', x), '\\frac{1}{\\sqrt{1 - x^{2}}}'],
    ['logarithmic-power-rule', pow(x, x), 'x^{x}'],
    ['logarithmic-as-exponential', pow(x, x), 'x^{x}\\ln x'],
    ['arccos-sign', fn('arccos', x), '\\frac{1}{\\sqrt{1 - x^{2}}}'],
    ['cosh-sign', fn('cosh', x), '-\\sinh x'],
    ['logarithmic-factor-forgotten', pow(x, x), '\\ln x + 1'],
    ['sinh-sign', fn('sinh', x), '-\\cosh x'],
    ['tanh-like-tan', fn('tanh', x), '\\frac{1}{\\cos^{2} x}'],
    ['tanh-sinh-cosh-swapped', fn('tanh', x), '\\frac{1}{\\sinh^{2} x}'],
    ['arcsin-arccos', fn('arcsin', x), '-\\frac{1}{\\sqrt{1 - x^{2}}}'],
    ['arcsin-root-sign', fn('arcsin', x), '\\frac{1}{\\sqrt{x^{2} + 1}}'],
    ['arsinh-arcosh', fn('arsinh', x), '\\frac{1}{\\sqrt{x^{2} - 1}}'],
    ['arcosh-arsinh', fn('arcosh', x), '\\frac{1}{\\sqrt{x^{2} + 1}}'],
    ['artanh-arctan', fn('artanh', x), '\\frac{1}{x^{2} + 1}'],
    // Fallen wie in der Klausur (M13 Schritt 4a-2); x^e und x^π auch bei den alten Potenzfehlern
    ['abl-konstante-abgeleitet', add(x2, ln(num(3))), '2x + \\frac{1}{3}'],
    ['abl-konstanter-faktor-abgeleitet', mul(pow(PI, num(2)), sin(x)), '2\\pi\\sin x + \\pi^{2}\\cos x'],
    ['abl-potenz-wie-exponentialfunktion', pow(x, E), 'x^{e}\\ln x'],
    ['abl-x-hoch-e-wie-e-funktion', pow(x, E), 'x^{e}'],
    ['abl-quadrat-im-argument', sin(x2), '2\\sin x \\cdot \\cos x'],
    ['abl-tan-wie-tanh', tan(x), '1 - \\tan^{2} x'],
    ['abl-tan-klammer', tan(mul(num(3), x)), '3\\tan^{2}(3x) + 1'],
    ['power-exponent-not-reduced', pow(x, E), 'ex^{e}'],
    ['power-exponent-not-multiplied', pow(x, PI), 'x^{\\pi - 1}'],
  ])('%s', (id, expr, expected) => {
    const answers = wrongAnswers(expr).filter((w) => w.errorRule.id === id || w.alsoMatches.some((r) => r.id === id))
    expect(answers.map((w) => toLatex(w.result))).toContain(expected)
  })

  // Implizites Ableiten: die abgeleitete Gleichung mit dem Fehler
  it.each<[string, Equation, string]>([
    ['implicit-y-constant', eq(add(x2, pow(y, num(2))), num(4)), '2x = 0'],
    ['implicit-y-prime-forgotten', eq(add(mul(x, y), exp(y)), num(5)), "x + y + y'e^{y} = 0"],
    ['implicit-x-as-constant', eq(add(mul(x, y), exp(y)), num(5)), "xy' + y'e^{y} = 0"],
    ['implicit-constant-side-kept', eq(add(x2, pow(y, num(2))), num(4)), "2x + 2yy' = 4"],
  ])('%s', (id, equation, expected) => {
    const answers = implicitWrongAnswers(equation).filter((w) => w.errorRule.id === id || w.alsoMatches.some((r) => r.id === id))
    expect(answers.map((w) => equationToLatex(w.differentiated))).toContain(expected)
  })

  it('deckt jede Fehlerregel mit einem Beispiel ab', () => {
    // Schutz davor, eine neue Regel ohne Beispiel hinzuzufügen
    expect(ERROR_RULES.length).toBe(54)
  })

  it('setzt Zeichen in den Namen als Formel: kein einzelnes x, y oder „ln a" als Text', () => {
    for (const rule of ERROR_RULES) {
      for (const segment of parseRichText(rule.name).flat()) {
        if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), rule.id).toBeNull()
        else expect(segment.text, rule.id).not.toMatch(/(^|\s)([xy]|ln)(\s|$)/)
      }
    }
  })
})

// Fehler beim Umformen vor dem Ableiten (M13 Schritt 4a-3, Katalog in docs/PLAN-M1.md): je Fehler die falsch umgeformten
// Summanden, wie sie im Schritt „Umformen“ als Antwort stehen
describe('Fehlerkatalog: Umformen', () => {
  const x3 = pow(x, num(3))
  it.each<[string, Expr, PrepareKind, string]>([
    ['umf-ln-produkt-mal', ln(mul(x3, exp(mul(num(2), x)))), 'ln', '3\\ln x \\cdot 2x'],
    ['umf-ln-quotient-geteilt', ln(div(x3, add(x2, num(1)))), 'ln', '\\frac{3\\ln x}{\\ln(x^{2} + 1)}'],
    ['umf-ln-quotient-plus', ln(div(x3, add(x2, num(1)))), 'ln', '3\\ln x + \\ln(x^{2} + 1)'],
    ['umf-ln-potenz-hoch', ln(mul(x3, exp(mul(num(2), x)))), 'ln', '(\\ln x)^{3} + 2x'],
    ['umf-ln-wurzel-faktor', ln(sqrt(add(x2, num(1)))), 'ln', '2\\ln(x^{2} + 1)'],
    ['umf-ln-summe-zerlegt', ln(sqrt(add(x2, num(4)))), 'ln', '\\frac{1}{2}\\ln(x^{2}) + \\frac{1}{2}\\ln 4'],
    ['umf-potenz-vorzeichen', div(num(5), x3), 'potenz', '5x^{3}'],
    ['umf-potenz-wurzel-kehrwert', div(num(2), sqrt(x3)), 'potenz', '2x^{-\\frac{2}{3}}'],
    ['umf-potenz-produkt-mal', mul(num(3), x, sqrt(x)), 'potenz', '3x^{\\frac{1}{2}}'],
    ['umf-potenz-zahl-nenner', div(num(1), mul(num(3), x2)), 'potenz', '3x^{-2}'],
    ['umf-bruch-nur-erster', div(add(x2, mul(num(-3), x), num(2)), sqrt(x)), 'potenz', 'x^{\\frac{3}{2}} - 3x + 2'],
  ])('%s', (id, f, kind, expected) => {
    const wrong = prepareMistakes(f, kind).filter((w) => w.mistake.id === id)
    expect(wrong.map((w) => toLatex(add(...w.parts.map((p) => p.to))))).toContain(expected)
  })

  it('deckt jeden Fehler beim Umformen mit einem Beispiel ab', () => {
    expect(PREPARE_MISTAKES.length).toBe(11)
    for (const m of PREPARE_MISTAKES) expect(latexProblem(m.wrongFormula, { checkUgly: false }), m.id).toBeNull()
  })
})

describe('falsche Ergebnisse aller Aufgaben', () => {
  const seen = new Set<string>()

  describe.each(LEVELS)('Stufe %i', (level) => {
    it('sind nie zufällig richtig, untereinander verschieden und meist zahlreich', () => {
      let tasks = 0
      let withTwoOrMore = 0
      for (let seed = 1; seed <= 150; seed++) {
        const { task } = generateDerivativeTask({ level, seed })
        if (task.kind !== 'function') continue
        tasks++
        const correct = derive(task.expr)
        const answers = wrongAnswers(task.expr, correct)
        // Ergebnisse sauber gesetzt; eingesetzte Formeln dürfen „+ 0" oder „1 · …" zeigen
        for (const r of [correct.result, ...answers.map((w) => w.result)]) {
          expect(latexProblem(toLatex(r)), `${level}-${seed}`).toBeNull()
        }
        for (const node of allNodes(correct)) {
          expect(latexProblem(toLatex(node.formula), { checkUgly: false }), `${level}-${seed}`).toBeNull()
        }
        if (answers.length >= 2) withTwoOrMore++
        // Gegenprobe mit eigenen, unabhängigen Prüfstellen
        const points = samplePoints([task.expr, correct.result], createRng(`gegenprobe:${seed}`), 60)
        for (const [i, w] of answers.entries()) {
          seen.add(w.errorRule.id)
          for (const r of w.alsoMatches) seen.add(r.id)
          const vsCorrect = compareValues(correct.result, w.result, points)
          const context = `${level}-${seed}: ${toLatex(task.expr)} → ${toLatex(w.result)} (${w.errorRule.id})`
          expect(vsCorrect.compared, context).toBeGreaterThanOrEqual(8)
          expect(vsCorrect.differing / vsCorrect.compared, context).toBeGreaterThanOrEqual(0.25)
          for (const other of answers.slice(i + 1)) {
            const vsOther = compareValues(w.result, other.result, points)
            expect(vsOther.differing, `${context} gleicht ${toLatex(other.result)}`).toBeGreaterThan(0)
          }
        }
      }
      expect(withTwoOrMore / tasks).toBeGreaterThanOrEqual(0.9)
    })
  })

  it('implizites Ableiten: falsche abgeleitete Gleichungen unterscheiden sich von der richtigen', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const { task } = generateDerivativeTask({ level: 5, seed })
      if (task.kind !== 'implicit') continue
      const correct = deriveImplicit(task.equation)
      const answers = implicitWrongAnswers(task.equation, correct)
      expect(answers.length, `5-${seed}`).toBeGreaterThanOrEqual(3)
      const points = sampleEnvs([task.equation.lhs, task.equation.rhs], createRng(`gegenprobe:${seed}`), 40, ['x', 'y', "y'"])
      const difference = (e: Equation) => sub(e.lhs, e.rhs)
      for (const w of answers) {
        seen.add(w.errorRule.id)
        for (const r of w.alsoMatches) seen.add(r.id)
        const context = `5-${seed}: ${equationToLatex(w.differentiated)} (${w.errorRule.id})`
        expect(latexProblem(equationToLatex(w.differentiated), { checkUgly: false }), context).toBeNull()
        const vsCorrect = compareValues(difference(correct.differentiated), difference(w.differentiated), points)
        expect(vsCorrect.differing / vsCorrect.compared, context).toBeGreaterThanOrEqual(0.25)
      }
    }
  })

  // Die Fallen der Klausur stehen nur in Aufgaben mit Baustein ab Stufe 3 (M13 Schritt 4a-2)
  // Rechnet 720 Aufgaben mit allen falschen Antworten durch: allein etwa 45 s, auf den GitHub-Rechnern neben den anderen
  // Testdateien zeitweise über 60 s (16.11.2026 auf main und in #184 rot). Deshalb eigene Zeitgrenze wie bei anderen
  // schweren Tests; der Test selbst bleibt unverändert.
  it('Fallen: falsche Ergebnisse sind nie zufällig richtig', () => {
    let traps = 0
    for (const level of [3, 4, 5] as const) {
      for (const main of ['potenzen', 'winkel', 'kette', 'produkt', 'exp', 'hyperbel'] as const) {
        for (let s = 1; s <= 40; s++) {
          const ref = { level, seed: blockSeed(main, s) }
          const { task } = generateDerivativeTask(ref)
          if (task.kind !== 'function') continue
          const correct = derive(task.expr)
          const answers = wrongAnswers(task.expr, correct)
          const points = samplePoints([task.expr, correct.result], createRng(`gegenprobe:${formatTaskNumber(ref)}`), 60)
          for (const w of answers) {
            if (!w.errorRule.id.startsWith('abl-') && !w.alsoMatches.some((r) => r.id.startsWith('abl-'))) continue
            traps++
            seen.add(w.errorRule.id)
            for (const r of w.alsoMatches) seen.add(r.id)
            const context = `${formatTaskNumber(ref)}: ${toLatex(task.expr)} → ${toLatex(w.result)} (${w.errorRule.id})`
            expect(latexProblem(toLatex(w.result)), context).toBeNull()
            const vsCorrect = compareValues(correct.result, w.result, points)
            expect(vsCorrect.compared, context).toBeGreaterThanOrEqual(8)
            expect(vsCorrect.differing / vsCorrect.compared, context).toBeGreaterThanOrEqual(0.25)
          }
        }
      }
    }
    expect(traps).toBeGreaterThan(50)
    // seit M13 Schritt 8b-2a 300 s: auf dem Windows-PC allein etwa 50 s, im vollen Lauf über 180 s
  }, 300_000)

  it('nutzt jede Fehlerregel in mindestens einer Aufgabe', () => {
    const unused = ERROR_RULES.map((r) => r.id).filter((id) => !seen.has(id))
    expect(unused).toEqual([])
  })
})
