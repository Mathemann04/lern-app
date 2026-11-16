import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { compareValues, numericDerivative } from '../check/numeric.ts'
import { derive } from '../derive/derive.ts'
import { cardById, cardForRule } from '../explain/cards.ts'
import { FALLBACK_MARKER } from '../explain/texts.ts'
import { parseRichText } from '../explain/richText.ts'
import { isStableAt } from '../expr/arbitraries.ts'
import { evaluate } from '../expr/evaluate.ts'
import { sampleEnvs, samplePoints } from '../expr/sample.ts'
import { substitute } from '../expr/substitute.ts'
import { type Equation, type Expr, E, PI, add, cos, div, eq, exp, fn, ln, mul, mulDot, neg, num, pow, sin, sqrt, tan, x, y } from '../expr/types.ts'
import { createRng } from '../random/rng.ts'
import { generateDerivativeTask } from '../tasks/derivativeTerms.ts'
import { numericImplicitDerivative } from '../check/curve.ts'
import { implicitCurvePoints } from '../derive/implicit.ts'
import { planForExpression, planGuidedTask, planImplicit, planSecond } from './plan.ts'
import type { GuidedStep, GuidedTask } from './types.ts'

const correctChoice = (step: GuidedStep) => step.choices.find((c) => c.correct)!

// Alle Texte eines Schritts mit Formeln
function texts(step: GuidedStep): string[] {
  return [
    step.question,
    step.hint,
    step.explanation.detailed,
    step.explanation.short,
    ...step.choices.flatMap((c) => [c.content, c.caption ?? '', c.whyWrong?.detailed ?? '', c.whyWrong?.short ?? '']),
  ].filter((t) => t !== '')
}

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null/)
  for (const paragraph of parseRichText(text)) {
    for (const segment of paragraph) {
      if (segment.kind !== 'math') continue
      expect(
        () => katex.renderToString(segment.latex, { throwOnError: true, strict: 'error' }),
        `${context}: ${segment.latex}`,
      ).not.toThrow()
    }
  }
}

describe('Beispiel aus dem Plan: 4x³ − 2/x + √x', () => {
  const f = add(mul(num(4), pow(x, num(3))), neg(div(num(2), x)), sqrt(x))
  const plan = planForExpression(f, { level: 1, seed: 1 })

  it('fragt erst nach der Regel, dann nach jedem Summanden', () => {
    expect(plan.steps.map((s) => s.title)).toEqual(['Regel wählen', 'Summand 1 von 3', 'Summand 2 von 3', 'Summand 3 von 3'])
    expect(plan.steps[1].question).toBe('Leite den Summanden $4x^{3}$ ab.')
  })

  it('hat die richtigen Antworten', () => {
    expect(plan.steps.map((s) => correctChoice(s).content)).toEqual([
      'Summenregel',
      '$12x^{2}$',
      '$\\frac{2}{x^{2}}$',
      '$\\frac{1}{2\\sqrt{x}}$',
    ])
    expect(plan.resultLatex).toBe("f'(x) = 12x^{2} + \\frac{1}{2\\sqrt{x}} + \\frac{2}{x^{2}}")
  })

  it('bietet bei der Regelwahl Produkt-, Quotienten- und Kettenregel als falsch an', () => {
    expect(plan.steps[0].choices.filter((c) => !c.correct).map((c) => c.content).sort()).toEqual([
      'Kettenregel',
      'Produktregel',
      'Quotientenregel',
    ])
  })

  it('erklärt den Faktor und die Potenzregel', () => {
    expect(plan.steps[1].explanation.short).toContain('4 \\cdot 3x^{2}')
    expect(plan.steps[1].explanation.detailed).toContain('Faktorregel')
    expect(plan.steps[1].explanation.detailed).toContain('3 \\cdot x^{3 - 1}')
    expect(plan.steps[2].explanation.detailed).toContain('2x^{-1}')
  })

  it('nennt zu jedem Schritt die passenden Lernkarten', () => {
    expect(plan.steps.map((s) => s.cards)).toEqual([
      plan.steps[0].choices.map((c) => cardForRule(c.rule!)!.id),
      ['constant-factor', 'power'],
      ['constant-factor', 'rewrite', 'power'],
      ['rewrite', 'power'],
    ])
    expect(plan.cards).toEqual(['sum', 'constant-factor', 'power', 'rewrite'])
  })

  it('erklärt einen vergessenen Faktor konkret', () => {
    const wrong = plan.steps[1].choices.find((c) => c.errorRuleId === 'factor-forgotten')
    expect(wrong?.content).toBe('$3x^{2}$')
    expect(wrong?.whyWrong?.short).toContain('Faktor $4$ vergessen')
  })
})

describe('Beispiel aus dem Plan: x² eˣ (Produktregel)', () => {
  const plan = planForExpression(mul(pow(x, num(2)), exp(x)), { level: 2, seed: 1 })

  it('fragt nach Regel, u\', v\' und dem Einsetzen', () => {
    expect(plan.steps.map((s) => s.title)).toEqual(['Regel wählen', 'Ersten Faktor ableiten', 'Zweiten Faktor ableiten', 'Einsetzen'])
    expect(plan.steps.map((s) => correctChoice(s).content)).toEqual([
      'Produktregel',
      '$2x$',
      '$e^{x}$',
      '$2x \\cdot e^{x} + x^{2} \\cdot e^{x}$',
    ])
    expect(plan.resultLatex).toBe("f'(x) = (x^{2} + 2x)e^{x}")
  })

  it('bietet beim Einsetzen die typischen Fehler der Produktregel an', () => {
    const wrong = plan.steps[3].choices.filter((c) => !c.correct)
    expect(wrong.map((c) => c.content).sort()).toEqual(['$2x \\cdot e^{x} - x^{2} \\cdot e^{x}$', '$2x \\cdot e^{x}$'])
    expect(plan.steps[3].explanation.detailed).toContain('Zusammengefasst')
    expect(plan.steps[3].established).toBe("f'(x) = 2x \\cdot e^{x} + x^{2} \\cdot e^{x}")
  })
})

describe('Kettenregel: sin(3x)', () => {
  const plan = planForExpression(sin(mul(num(3), x)), { level: 2, seed: 1 })

  it('fragt nach äußerer und innerer Ableitung, dann nach dem Zusammensetzen', () => {
    expect(plan.steps.map((s) => s.title)).toEqual(['Regel wählen', 'Äußere Ableitung', 'Innere Ableitung', 'Zusammensetzen'])
    expect(plan.steps.map((s) => correctChoice(s).content)).toEqual(['Kettenregel', '$\\cos u$', '$3$', '$\\cos(3x) \\cdot 3$'])
    expect(plan.steps[1].variable).toBe('u')
  })

  it('zeigt beim Zusammensetzen die Fehler der Kettenregel', () => {
    const ids = plan.steps[3].choices.filter((c) => !c.correct).map((c) => c.errorRuleId!)
    expect(ids).toHaveLength(3)
    for (const id of ids) expect(id).toMatch(/^chain-/)
  })

  it('nimmt einen Faktor davor in die eingesetzte Formel mit', () => {
    const withFactor = planForExpression(mul(num(4), sin(mul(num(3), x))), { level: 2, seed: 1 })
    const last = withFactor.steps.at(-1)!
    expect(last.question).toContain('Der Faktor $4$ davor bleibt stehen.')
    expect(correctChoice(last).content).toBe('$4 \\cdot \\cos(3x) \\cdot 3$')
    const ids = last.choices.filter((c) => !c.correct).map((c) => c.errorRuleId!)
    expect(ids).toHaveLength(3)
    for (const id of ids) expect(id).toMatch(/^(chain-|factor-forgotten)/)
  })
})

describe('Regelwahl: gleichwertige Wege gelten nie als falsch', () => {
  it('bietet beim Bruch die Produktregel nicht als falsch an', () => {
    const plan = planForExpression(div(ln(x), pow(x, num(2))), { level: 3, seed: 1 })
    expect(correctChoice(plan.steps[0]).content).toBe('Quotientenregel')
    expect(plan.steps[0].choices.map((c) => c.content)).not.toContain('Produktregel')
  })

  it('bietet bei sin² x die Produktregel nicht als falsch an', () => {
    const plan = planForExpression(pow(sin(x), num(2)), { level: 3, seed: 1 })
    expect(correctChoice(plan.steps[0]).content).toBe('Kettenregel')
    expect(plan.steps[0].choices.map((c) => c.content)).not.toContain('Produktregel')
  })

  it('zeigt bei −3x² sin x den Faktor in der Regel zum Einsetzen', () => {
    const plan = planForExpression(neg(mul(num(3), pow(x, num(2)), sin(x))), { level: 2, seed: 1 })
    expect(correctChoice(plan.steps[0]).content).toBe('Produktregel')
    expect(plan.steps[0].explanation.detailed).toContain('Der Faktor $-3$ davor bleibt stehen.')
    expect(plan.steps[3].question).toContain("-3 \\cdot (u' \\cdot v + u \\cdot v')")
  })
})

// Befund der Durchsicht vom 14.11.2026: Bei (ln x)² standen Summen- und Quotientenregel zur Wahl, die dort niemand nimmt
describe('Regelwahl: typische Verwechslungen statt beliebiger Regeln (M13 Schritt 4a-1)', () => {
  const ruleChoices = (f: Expr) => planForExpression(f, { level: 2, seed: 1 }).steps[0].choices

  it('(ln x)²: Potenzregel allein, ohne innere Ableitung', () => {
    const choices = ruleChoices(pow(ln(x), num(2)))
    expect(choices.find((c) => c.correct)!.content).toBe('Kettenregel')
    const power = choices.find((c) => c.content === 'Potenzregel')!
    expect(power.caption).toBe("$\\left(x^{2}\\right)' = 2x$")
    expect(power.whyWrong!.detailed).toContain('innere Ableitung')
    expect(choices.map((c) => c.content)).not.toContain('Summenregel')
  })

  it('e^{x²}: Regel der e-Funktion allein und die Potenzregel', () => {
    const choices = ruleChoices(exp(pow(x, num(2))))
    expect(choices.map((c) => c.content).sort()).toEqual(['Kettenregel', 'Potenzregel', 'Regel für $e^{x}$'])
    expect(choices.find((c) => c.content === 'Potenzregel')!.whyWrong!.short).toContain('Hochzahl')
  })

  it('x² e^{3x}: die Kettenregel kommt erst später, die Faktorregel passt nicht', () => {
    const choices = ruleChoices(mul(pow(x, num(2)), exp(mul(num(3), x))))
    expect(choices.find((c) => c.correct)!.content).toBe('Produktregel')
    expect(choices.find((c) => c.content === 'Kettenregel')!.whyWrong!.detailed).toContain('erst später: für $e^{3x}$')
    expect(choices.find((c) => c.content === 'Faktorregel')!.whyWrong!.detailed).toContain('feste Zahlen')
  })

  it('x² sin x: Faktorregel und Kettenregel als Verwechslung', () => {
    const choices = ruleChoices(mul(pow(x, num(2)), sin(x)))
    expect(choices.map((c) => c.content).sort()).toEqual(['Faktorregel', 'Kettenregel', 'Produktregel'])
    expect(choices.find((c) => c.content === 'Kettenregel')!.whyWrong!.detailed).toContain('nur malgenommen')
  })

  // Befunde der Durchsicht von Schritt 4a-1: nie eine Regel als falsch, die hier auch zum Ergebnis führt
  it('cos(x + 2) und (x − 9)²: bei innerer Ableitung 1 ist die äußere Regel allein nicht falsch', () => {
    for (const f of [fn('cos', add(x, num(2))), pow(add(x, num(-9)), num(2))]) {
      const choices = ruleChoices(f)
      expect(choices.find((c) => c.correct)!.content).toBe('Kettenregel')
      expect(choices.filter((c) => !c.correct).map((c) => c.rule)).not.toContain(f.kind === 'pow' ? 'power' : 'cos')
      expect(choices.filter((c) => !c.correct).length).toBeGreaterThanOrEqual(1)
    }
  })

  it('tanh x · tanh x: die Kettenregel (tanh² x) ist nicht falsch', () => {
    const choices = ruleChoices(mul(fn('tanh', x), fn('tanh', x)))
    expect(choices.find((c) => c.correct)!.content).toBe('Produktregel')
    expect(choices.map((c) => c.content)).not.toContain('Kettenregel')
  })

  it('(2x + 5)^{x + 2} · ln((x + 2)^4): spätere Regeln nur für Teile, die in der Aufgabe stehen', () => {
    const f = mul(pow(add(mul(num(2), x), num(5)), add(x, num(2))), ln(pow(add(x, num(2)), num(4))))
    for (const c of ruleChoices(f).filter((c) => !c.correct)) expect(c.whyWrong!.detailed).not.toContain('\\ln(2x + 5)')
  })
})

describe('Zweite Ableitung (M13 Schritt 4a-1)', () => {
  const plan = planSecond(mul(x, exp(mul(num(2), x))), { level: 3, seed: 1 })

  it('fragt erst nach f\', dann nach f\'\'', () => {
    expect(plan.steps.map((s) => s.title)).toEqual(['Erste Ableitung', 'Zweite Ableitung'])
    expect(plan.answerLabel).toBe("f''(x)")
    expect(plan.instruction).toBe('Bilde die zweite Ableitung')
    expect(correctChoice(plan.steps[0]).content).toBe('$(2x + 1)e^{2x}$')
    expect(plan.steps[0].established).toBe("f'(x) = (2x + 1)e^{2x}")
    expect(plan.steps[1].question).toContain("$f'(x) = (2x + 1)e^{2x}$")
    expect(plan.resultLatex).toBe("f''(x) = (4x + 4)e^{2x}")
  })

  it('hat in jedem Schritt typische Fehler als falsche Antworten', () => {
    for (const step of plan.steps) {
      expect(step.choices.filter((c) => !c.correct).length, step.title).toBeGreaterThanOrEqual(1)
      for (const wrong of step.choices.filter((c) => !c.correct)) expect(wrong.errorRuleId, step.title).toBeTruthy()
    }
  })
})

describe('Fallen wie in der Klausur (M13 Schritt 4a-2)', () => {
  const ids = (step: GuidedStep) => step.choices.filter((c) => !c.correct).map((c) => c.errorRuleId)
  const allTexts = (plan: GuidedTask) => plan.steps.flatMap(texts)

  it('Konstante als Summand: 0, stehen gelassen oder wie x abgeleitet', () => {
    const plan = planForExpression(add(mul(x, exp(x)), ln(num(3))), { level: 4, seed: 1 })
    const step = plan.steps.at(-1)!
    expect(step.question).toContain('\\ln 3')
    expect(correctChoice(step).content).toBe('$0$')
    expect(step.choices.map((c) => c.content).sort()).toEqual(['$0$', '$\\frac{1}{3}$', '$\\ln 3$'])
    const derived = step.choices.find((c) => c.errorRuleId === 'abl-konstante-abgeleitet')!
    expect(derived.whyWrong!.detailed).toContain('feste Zahl, etwa $1{,}10$')
    expect(derived.whyWrong!.detailed).not.toContain(FALLBACK_MARKER)
    for (const text of allTexts(plan)) expectRenderable(text, 'ln 3')
  })

  it('e^π als Summand: stehen gelassen ist etwas anderes als wie x abgeleitet', () => {
    const step = planForExpression(add(sin(x), exp(PI)), { level: 3, seed: 2 }).steps.at(-1)!
    expect(step.choices.map((c) => c.content).sort()).toEqual(['$0$', '$\\pi e^{\\pi - 1}$', '$e^{\\pi}$'])
  })

  it('Konstante als Faktor: die Frage nennt sie nicht, eine falsche Antwort leitet sie wie x ab', () => {
    const f = mulDot(pow(PI, num(2)), mul(x, exp(x)))
    for (let seed = 1; seed <= 5; seed++) {
      const plan = planForExpression(f, { level: 3, seed })
      expect(plan.steps.map((st) => st.title)).toEqual(['Regel wählen', 'Ersten Faktor ableiten', 'Zweiten Faktor ableiten', 'Einsetzen'])
      const assemble = plan.steps[3]
      expect(assemble.question).not.toContain('\\pi')
      // die Frage nennt nur die Regel, keine falsche Gleichung f'(x) = u'v + uv' (Befund der unabhängigen Prüfung)
      expect(assemble.question).toContain("Was ist $f'(x)$?")
      expect(assemble.question).not.toContain("$f'(x) =")
      expect(correctChoice(assemble).content).toContain('\\pi^{2}')
      expect(ids(assemble)).toContain('abl-konstanter-faktor-abgeleitet')
      const wrong = assemble.choices.find((c) => c.errorRuleId === 'abl-konstanter-faktor-abgeleitet')!
      expect(wrong.content).toContain('2\\pi')
      expect(wrong.whyWrong!.detailed).toContain('Faktorregel')
      // falsch heißt deutlich verschieden von der Ableitung
      const points = samplePoints([f], createRng('faktor'), 20)
      expect(compareValues(correctChoice(assemble).expr!, wrong.expr!, points).differing).toBeGreaterThan(10)
      expect(plan.steps[0].explanation.detailed).toContain('feste Zahl')
    }
  })

  it('Konstante als Faktor eines Summanden: der Fehler steht beim Summanden', () => {
    const plan = planForExpression(add(pow(x, num(3)), mulDot(ln(num(5)), cos(x))), { level: 3, seed: 1 })
    const step = plan.steps.at(-1)!
    expect(ids(step)).toContain('abl-konstanter-faktor-abgeleitet')
    expect(step.explanation.detailed).toContain('feste Zahl, etwa $1{,}61$')
  })

  it('x^e und x^π: Potenzregel, mit den typischen Verwechslungen', () => {
    const plan = planForExpression(add(pow(x, E), sin(x)), { level: 3, seed: 1 })
    const step = plan.steps[1]
    expect(correctChoice(step).content).toBe('$ex^{e - 1}$')
    expect(ids(step)).toHaveLength(3)
    expect(ids(step)).toEqual(expect.arrayContaining(['abl-potenz-wie-exponentialfunktion', 'abl-x-hoch-e-wie-e-funktion']))
    expect(ids(step).filter((id) => id?.startsWith('power-exponent-not-'))).toHaveLength(1)
    expect(step.explanation.detailed).toContain('feste Zahl, etwa $2{,}72$')
    const pi = planForExpression(add(pow(x, PI), sin(x)), { level: 3, seed: 1 }).steps[1]
    expect(ids(pi).sort()).toEqual(['abl-potenz-wie-exponentialfunktion', 'power-exponent-not-multiplied', 'power-exponent-not-reduced'])
    for (const text of [...texts(step), ...texts(pi)]) expectRenderable(text, 'x^e')
  })

  it('cos² x neben cos(x²) und cosh: die Falle geht vor, wenn ein anderer Fehler denselben Wert gibt', () => {
    // (cos² x)' = −sin(2x) wie „innere Ableitung eingesetzt“ bei cos(x²); gezeigt wird die Falle mit ihrer Erklärung
    for (const name of ['cos', 'cosh'] as const) {
      for (let seed = 1; seed <= 5; seed++) {
        const plan = planForExpression(add(pow(fn(name, x), num(2)), fn(name, pow(x, num(2)))), { level: 3, seed })
        const misread = plan.steps[2].choices.find((c) => c.errorRuleId === 'abl-quadrat-im-argument')
        expect(misread, `${name} ${seed}`).toBeDefined()
        expect(misread!.whyWrong!.detailed).toContain('Schreibweise')
      }
    }
  })

  it('sin² x neben sin(x²): je die Verwechslung mit der anderen Schreibweise', () => {
    const plan = planForExpression(add(pow(sin(x), num(2)), sin(pow(x, num(2)))), { level: 3, seed: 1 })
    expect(ids(plan.steps[1])).toContain('notation-power-on-name')
    expect(ids(plan.steps[2])).toContain('abl-quadrat-im-argument')
    const misread = plan.steps[2].choices.find((c) => c.errorRuleId === 'abl-quadrat-im-argument')!
    expect(misread.content).toBe('$2\\sin x \\cdot \\cos x$')
    expect(misread.whyWrong!.detailed).toContain('Schreibweise')
  })

  it('Tangens: Klammer bei 1 + tan² und das Minus wie bei tanh', () => {
    const step = planForExpression(add(x, mul(num(3), tan(mul(num(3), x)))), { level: 3, seed: 1 }).steps.at(-1)!
    expect(ids(step)).toContain('abl-tan-klammer')
    const bracket = step.choices.find((c) => c.errorRuleId === 'abl-tan-klammer')!
    expect(bracket.whyWrong!.detailed).toContain('Klammer')
    expect(derive(tan(x)).rule).toBe('tan')
  })

  it('Regelwahl bei einer Summe: Regeln, die erst für einen Summanden kommen', () => {
    const rule = planForExpression(add(mul(x, exp(x)), ln(num(3))), { level: 4, seed: 1 }).steps[0]
    const product = rule.choices.find((c) => c.content === 'Produktregel')!
    expect(product.correct).toBe(false)
    expect(product.whyWrong!.detailed).toContain('erst später: für $xe^{x}$')
    expect(rule.choices.length).toBeGreaterThanOrEqual(3)
  })
})

describe('Bessere falsche Antworten in den Rechenschritten (M13 Schritt 4a-2)', () => {
  const RARE = ['power-exponent-not-reduced', 'constant-summand-kept', 'exp-power-rule', 'exp-base-power-rule', 'chain-outer-wrong-argument', 'chain-inner-derivative-substituted', 'chain-times-inner-function']

  it('Fehler im Handwerkszeug ((x)\' = x, (x + 4)\' = 5) nur, wenn der Schritt selbst danach fragt', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const plan = planForExpression(add(mul(add(x, num(4)), pow(num(2), x)), sin(x)), { level: 3, seed })
      const summand = plan.steps[1]
      expect(summand.question).toContain('(x + 4) \\cdot 2^{x}')
      for (const c of summand.choices) expect(['constant-summand-kept', 'power-exponent-not-reduced'], `${seed}: ${c.content}`).not.toContain(c.errorRuleId)
    }
    // fragt der Schritt nach x − 9, sind es genau diese Fehler
    const quotient = planForExpression(div(add(x, num(-9)), exp(x)), { level: 3, seed: 1 })
    expect(quotient.steps[1].choices.filter((c) => !c.correct).map((c) => c.errorRuleId).sort()).toEqual(['constant-summand-kept', 'power-exponent-not-reduced'])
  })

  it('seltene Fehler nur, wenn es nicht genug typische gibt', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const plan = planForExpression(add(mul(add(mul(num(5), x), num(-8)), cos(ln(mul(num(2), x)))), x), { level: 4, seed })
      for (const c of plan.steps[1].choices) expect(RARE, `${seed}: ${c.content}`).not.toContain(c.errorRuleId)
      // innere Ableitung vergessen ist der häufigste Fehler und fehlt nie
      expect(plan.steps[1].choices.map((c) => c.errorRuleId)).toContain('chain-inner-forgotten')
    }
  })
})

describe('Stufe 4: gröberer Rechenweg', () => {
  it('fragt bei der Kettenregel nur die innere Ableitung einzeln ab', () => {
    const task = fn('tan', add(pow(x, num(2)), num(1)))
    const plan = planForExpression(task, { level: 4, seed: 1 })
    expect(plan.steps.map((s) => s.title)).toEqual(['Regel wählen', 'Innere Ableitung', 'Zusammensetzen'])
    expect(plan.steps[2].question).toContain('Die äußere Funktion ist $\\tan u$')
    // Fehler der äußeren Ableitung erscheinen jetzt beim Zusammensetzen (seit M13 Schritt 4a-2 auch 1 - tan² wie bei tanh)
    const ids = Array.from({ length: 20 }, (_, i) => planForExpression(task, { level: 4, seed: i + 1 }))
      .flatMap((p) => p.steps[2].choices.map((c) => c.errorRuleId))
    expect(ids).toContain('tan-sin-cos-swapped')
    expect(ids).toContain('abl-tan-wie-tanh')
    // die Klammer bei 1 + tan² ist eine Falle der Klausur und kommt immer
    expect(ids.filter((id) => id === 'abl-tan-klammer')).toHaveLength(20)
  })

  it('bietet beim Bruch Regeln an, die erst später drankommen, und die Faktorregel (M13 Schritt 4a-1)', () => {
    const plan = planForExpression(div(exp(pow(x, num(2))), add(x, num(3))), { level: 4, seed: 1 })
    expect(plan.steps[0].choices.map((c) => c.content).sort()).toEqual(['Faktorregel', 'Kettenregel', 'Quotientenregel', 'Summenregel'])
    const later = plan.steps[0].choices.find((c) => c.content === 'Kettenregel')!
    expect(later.whyWrong!.detailed).toContain('erst später: für $e^{x^{2}}$')
  })

  it('verwendet in verschachtelten Schritten u nicht doppelt', () => {
    // Beispiel aus dem Plan: u ist der Zähler, also darf u im Nenner-Schritt nicht für etwas anderes stehen
    const f = div(mul(pow(x, num(2)), exp(mul(num(-3), x))), sqrt(add(pow(x, num(2)), num(1))))
    const plan = planForExpression(f, { level: 4, seed: 1 })
    const denominator = plan.steps.find((s) => s.title === 'Nenner ableiten')!
    const formulas = texts(denominator).flatMap((t) => parseRichText(t).flat().flatMap((seg) => (seg.kind === 'math' ? [seg.latex] : [])))
    for (const latex of formulas) expect(latex).not.toMatch(/(?<![a-zA-Z\\])u(?![a-zA-Z])/)
    expect(plan.resultLatex).toBe("f'(x) = \\frac{(-3x^{4} + x^{3} - 3x^{2} + 2x)e^{-3x}}{(x^{2} + 1)^{\\frac{3}{2}}}")
    expect(plan.ruleHint.short).toContain('Ein Bruch')
  })
})

// Ableitung von subject nach variable, an einer Stelle; als x geschrieben für die Prüfhilfen
const asX = (e: Expr, variable: string) => substitute(e, variable, x)

const isImplicit = (plan: GuidedTask) => plan.answerLabel === "y'"

describe.each([1, 2, 3, 4, 5] as const)('alle Aufgaben der Stufe %i', (level) => {
  const plans: GuidedTask[] = Array.from({ length: 200 }, (_, i) => planGuidedTask({ level, seed: i + 1 }))

  it('beginnen (fast immer) mit der Regelwahl', () => {
    // implizites Ableiten (Stufe 5) hat keine Regelwahl
    const explicit = plans.filter((p) => !isImplicit(p))
    const withRule = explicit.filter((p) => p.steps[0].title === 'Regel wählen').length
    // Ab Stufe 4 kann sie fehlen, wenn jede Regel irgendwo im Term gebraucht wird
    expect(withRule / explicit.length).toBeGreaterThanOrEqual(level < 4 ? 1 : 0.9)
  })

  it('haben in jedem Schritt eine richtige und 1 bis 3 falsche Antworten', () => {
    for (const plan of plans) {
      for (const step of plan.steps) {
        const context = `${level}-${plan.ref.seed} ${step.title}`
        expect(step.choices.filter((c) => c.correct), context).toHaveLength(1)
        expect(step.choices.length, context).toBeGreaterThanOrEqual(2)
        expect(step.choices.length, context).toBeLessThanOrEqual(4)
        expect(new Set(step.choices.map((c) => c.id)).size, context).toBe(step.choices.length)
        expect(new Set(step.choices.map((c) => c.content)).size, context).toBe(step.choices.length)
      }
    }
  })

  it('richtige Antworten stimmen mit der numerischen Ableitung überein, falsche nicht', () => {
    let checked = 0
    for (const plan of plans) {
      // Ableitungsschritte; das Logarithmieren prüft ein eigener Test
      // implizit prüft ein eigener Test (dort hängt y von x ab)
      for (const step of plan.steps.filter((s) => s.subject && !isImplicit(plan))) {
        const context = `${level}-${plan.ref.seed} ${step.title}`
        const variable = step.variable ?? 'x'
        const subject = asX(step.subject!, variable)
        const correct = asX(correctChoice(step).expr!, variable)
        const points = samplePoints([subject, correct], createRng(`plan:${plan.ref.seed}`), 30)
        for (const p of points) {
          if (!isStableAt(subject, p.x)) continue
          const approx = numericDerivative(subject, p.x)
          if (approx === null) continue
          checked++
          const exact = evaluate(correct, p)
          expect(Math.abs(exact - approx), context).toBeLessThanOrEqual(1e-5 * Math.max(1, Math.abs(exact)))
        }
        for (const wrong of step.choices.filter((c) => !c.correct)) {
          const { compared, differing } = compareValues(correct, asX(wrong.expr!, variable), points)
          // Konstanten: Ableitung 0 ist überall gleich; dort zählt der Vergleich mit der Zahl selbst
          if (compared === 0) {
            expect(evaluate(wrong.expr!, {}), context).not.toBe(0)
            continue
          }
          expect(differing / compared, `${context} ${wrong.content}`).toBeGreaterThanOrEqual(0.25)
        }
      }
    }
    expect(checked).toBeGreaterThan(plans.length * 20)
  })

  it('haben setzbare Texte und zu jeder falschen Antwort eine eigene Erklärung', () => {
    for (const plan of plans) {
      for (const step of plan.steps) {
        const context = `${level}-${plan.ref.seed} ${step.title}`
        for (const text of texts(step)) expectRenderable(text, context)
        if (step.established) expectRenderable(`$${step.established}$`, context)
        for (const wrong of step.choices.filter((c) => !c.correct)) {
          expect(wrong.whyWrong?.detailed, context).toBeTruthy()
          expect(wrong.whyWrong?.short, context).toBeTruthy()
          expect(wrong.whyWrong?.detailed, `${context} ${wrong.errorRuleId}`).not.toContain(FALLBACK_MARKER)
        }
      }
    }
  })

  it('verraten beim Einsetzen in „Warum ist das falsch?" weder die Lösung noch das Endergebnis', () => {
    for (const plan of plans) {
      const last = plan.steps.at(-1)!
      if (!last.id.startsWith('einsetzen')) continue
      const solution = correctChoice(last).content.slice(1, -1)
      const result = plan.resultLatex.replace("f'(x) = ", '')
      for (const wrong of last.choices.filter((c) => !c.correct)) {
        for (const text of [wrong.whyWrong!.detailed, wrong.whyWrong!.short]) {
          expect(text, `${level}-${plan.ref.seed} ${wrong.errorRuleId}`).not.toContain(solution)
          expect(text, `${level}-${plan.ref.seed} ${wrong.errorRuleId}`).not.toContain(`$${result}$`)
        }
      }
    }
  })

  it('zeigen in jedem Schritt passende Lernkarten, ohne bei der Regelwahl die Antwort zu verraten', () => {
    for (const plan of plans) {
      for (const step of plan.steps) {
        const context = `${level}-${plan.ref.seed} ${step.title}`
        expect(step.cards.length, context).toBeGreaterThan(0)
        for (const id of step.cards) expect(cardById(id), context).toBeDefined()
        if (step.id === 'regel') {
          // jede angebotene Regel hat ihre Karte, nicht nur die richtige
          expect(step.cards, context).toEqual(step.choices.map((c) => cardForRule(c.rule!)!.id))
        } else if (step.subject) {
          const rule = derive(step.subject!, step.variable, undefined, isImplicit(plan) ? 'y' : undefined).rule
          expect(step.cards, context).toContain(cardForRule(rule)!.id)
          // Die Aufgabe kennt alle Karten ihrer Schritte (außer den falschen Regeln der Regelwahl)
          expect(plan.cards, context).toEqual(expect.arrayContaining([...step.cards]))
        }
      }
    }
  })

  it('sind bei gleicher Nummer gleich (auch die Reihenfolge der Antworten)', () => {
    for (const plan of plans.slice(0, 30)) {
      const again = planGuidedTask(plan.ref)
      expect(again.steps.map((s) => s.choices.map((c) => c.content))).toEqual(plan.steps.map((s) => s.choices.map((c) => c.content)))
    }
  })

  it('stellen die richtige Antwort nicht immer an dieselbe Stelle', () => {
    const positions = new Set(plans.flatMap((p) => p.steps.map((s) => s.choices.findIndex((c) => c.correct))))
    expect(positions.size).toBeGreaterThanOrEqual(3)
  })
})

describe('Erklärung bei einem vergessenen Teiler', () => {
  it('zeigt die Faktorregel mit Bruch, ohne das Ergebnis zu verraten', () => {
    const plan = planForExpression(add(div(pow(x, num(2)), num(3)), x), { level: 1, seed: 2 })
    const wrong = plan.steps[1].choices.find((c) => c.errorRuleId === 'factor-forgotten')
    expect(wrong?.whyWrong?.short).toBe("Faktor $3$ vergessen: $\\left(\\frac{x^{2}}{3}\\right)' = \\frac{\\left(x^{2}\\right)'}{3}$.")
    expectRenderable(wrong!.whyWrong!.detailed, 'Teiler')
  })
})

describe('Stufe 5: logarithmisches Ableiten', () => {
  // f(x) = x^{sin x}
  const plan = planForExpression(pow(x, sin(x)), { level: 5, seed: 3 })

  it('fragt nach Regel, Logarithmieren, Ableiten der rechten Seite und Zusammensetzen', () => {
    expect(plan.steps.map((s) => s.title)).toEqual(['Regel wählen', 'Logarithmieren', 'Ableiten', 'Zusammensetzen'])
    expect(correctChoice(plan.steps[1]).content).toBe('$\\sin x \\cdot \\ln x$')
    expect(plan.resultLatex).toBe("f'(x) = x^{\\sin x}\\left(\\cos x \\cdot \\ln x + \\frac{\\sin x}{x}\\right)")
  })

  it('bietet bei der Regelwahl Potenzregel und die Regel für a^x als falsch an, nie die Kettenregel', () => {
    const wrong = plan.steps[0].choices.filter((c) => !c.correct).map((c) => c.rule)
    expect(wrong).toEqual(expect.arrayContaining(['power', 'expBase']))
    expect(wrong).not.toContain('chain')
    expect(correctChoice(plan.steps[0]).rule).toBe('logarithmic')
  })

  it('zeigt beim Zusammensetzen die typischen Fehler des logarithmischen Ableitens', () => {
    expect(plan.steps[3].choices.filter((c) => !c.correct).map((c) => c.errorRuleId).sort()).toEqual([
      'logarithmic-as-exponential',
      'logarithmic-factor-forgotten',
      'logarithmic-power-rule',
    ])
  })

  it('Logarithmieren: richtig ist ln f, die falschen Antworten unterscheiden sich davon', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const ref = { level: 5 as const, seed }
      const { task } = generateDerivativeTask(ref)
      if (task.kind !== 'function' || task.expr.kind !== 'pow') continue
      const step = planGuidedTask(ref).steps.find((s) => s.id === 'logarithmieren')
      if (!step) continue
      const lnF = ln(task.expr)
      const points = samplePoints([task.expr], createRng(`ln:${seed}`), 30)
      const right = compareValues(lnF, correctChoice(step).expr!, points)
      expect(right.compared, `5-${seed}`).toBeGreaterThanOrEqual(8)
      expect(right.differing, `5-${seed}`).toBe(0)
      expect(step.choices.length, `5-${seed}`).toBeGreaterThanOrEqual(3)
      for (const wrong of step.choices.filter((c) => !c.correct)) {
        const { compared, differing } = compareValues(lnF, wrong.expr!, points)
        expect(differing / compared, `5-${seed} ${wrong.content}`).toBeGreaterThanOrEqual(0.25)
      }
    }
  })
})

describe('Stufe 5: implizites Ableiten', () => {
  const circle = planImplicit(eq(add(pow(x, num(2)), pow(y, num(2))), num(25)), { level: 5, seed: 1 })

  it('fragt nach einem Term mit y, der Ableitung beider Seiten und y\'', () => {
    expect(circle.steps.map((s) => s.title)).toEqual(['Term ableiten', 'Beide Seiten ableiten', "Nach $y'$ auflösen"])
    expect(circle.steps.map((s) => correctChoice(s).content)).toEqual(["$2yy'$", "$2x + 2yy' = 0$", '$-\\frac{x}{y}$'])
    expect(circle.steps.map((s) => s.established)).toEqual(["\\left(y^{2}\\right)' = 2yy'", "2x + 2yy' = 0", "y' = -\\frac{x}{y}"])
    expect(circle.resultLatex).toBe("y' = -\\frac{x}{y}")
    expect(circle.instruction).toBe('Leite implizit ab')
  })

  it('zeigt typische Fehler beim Ableiten und beim Auflösen', () => {
    const [term, sides, solve] = circle.steps
    expect(term.choices.map((c) => c.errorRuleId)).toEqual(expect.arrayContaining(['implicit-y-constant']))
    expect(sides.choices.filter((c) => !c.correct).length).toBe(3)
    expect(solve.choices.filter((c) => !c.correct).map((c) => c.content).sort()).toEqual(['$-\\frac{y}{x}$', '$\\frac{x}{y}$'])
  })

  const plans = Array.from({ length: 300 }, (_, i) => ({ level: 5 as const, seed: i + 1 }))
    .filter((ref) => generateDerivativeTask(ref).task.kind === 'implicit')
    .map((ref) => ({ plan: planGuidedTask(ref), equation: (generateDerivativeTask(ref).task as { equation: Equation }).equation }))

  it('Term ableiten: richtig ist die Ableitung mit y = y(x), numerisch geprüft', () => {
    // d/dt Term(x + t, y + t·y') bei t = 0 ist die Ableitung nach x, wenn y von x abhängt
    let checked = 0
    for (const { plan } of plans) {
      const step = plan.steps[0]
      const term = step.subject!
      const right = correctChoice(step).expr!
      const points = sampleEnvs([term, right], createRng(`term:${plan.ref.seed}`), 20, ['x', 'y', "y'"])
      for (const p of points) {
        const along = (t: number) => evaluate(term, { x: p.x + t, y: p.y + t * p["y'"] })
        const quotient = (h: number) => (along(h) - along(-h)) / (2 * h)
        const approx = (4 * quotient(5e-5) - quotient(1e-4)) / 3
        const exact = evaluate(right, p)
        if (!Number.isFinite(approx) || !Number.isFinite(exact) || Math.abs(exact) > 1e4) continue
        expect(Math.abs(exact - approx), `5-${plan.ref.seed}`).toBeLessThanOrEqual(1e-5 * Math.max(1, Math.abs(exact)))
        checked++
      }
      for (const wrong of step.choices.filter((c) => !c.correct)) {
        const { compared, differing } = compareValues(right, wrong.expr!, points)
        expect(differing / compared, `5-${plan.ref.seed} ${wrong.content}`).toBeGreaterThanOrEqual(0.25)
      }
    }
    expect(checked).toBeGreaterThan(plans.length * 10)
  })

  it('y\' auflösen: richtig stimmt auf der Kurve mit der Steigung überein, falsch nicht', () => {
    for (const { plan, equation } of plans) {
      const step = plan.steps[2]
      const points = implicitCurvePoints(equation, `plan:${plan.ref.seed}`, 20)
      let compared = 0
      for (const p of points) {
        const slope = numericImplicitDerivative(equation, p.x, p.y)
        if (slope === null) continue
        const exact = evaluate(correctChoice(step).expr!, p)
        expect(Math.abs(exact - slope), `5-${plan.ref.seed}`).toBeLessThanOrEqual(1e-5 * Math.max(1, Math.abs(exact)))
        compared++
      }
      expect(compared, `5-${plan.ref.seed}`).toBeGreaterThanOrEqual(8)
      for (const wrong of step.choices.filter((c) => !c.correct)) {
        const result = compareValues(correctChoice(step).expr!, wrong.expr!, points)
        expect(result.differing / result.compared, `5-${plan.ref.seed} ${wrong.content}`).toBeGreaterThanOrEqual(0.25)
      }
    }
  })
})
