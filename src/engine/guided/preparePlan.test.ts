import { describe, expect, it } from 'vitest'
import { PREPARE_MISTAKES } from '../derive/prepare.ts'
import { findError } from '../errorCatalog.ts'
import { toLatex } from '../expr/print.ts'
import { add, div, exp, fn, ln, mul, num, pow, sin, sqrt, x } from '../expr/types.ts'
import { createRng } from '../random/rng.ts'
import { findTaskWithError } from '../tasks/focus.ts'
import { generateDerivativeTask } from '../tasks/derivativeTerms.ts'
import { planGuidedTask, planPrepared } from './plan.ts'

// Vorher umformen (M13 Schritt 4a-3): erst der Schritt „Umformen“, dann die Schritte der umgeformten Funktion

const ref = { level: 3 as const, seed: 1 }
const latexOf = (e: unknown) => toLatex(e as Parameters<typeof toLatex>[0])

describe('Geführt: vorher umformen', () => {
  it('Logarithmengesetze: fragt nur nach dem Logarithmus, danach steht die ganze Funktion unter „Bisher“', () => {
    const f = add(mul(pow(x, num(2)), sin(x)), ln(mul(pow(x, num(3)), exp(mul(num(2), x)))))
    const plan = planPrepared(f, 'ln', ref)
    const [first, second] = plan.steps
    expect(first.title).toBe('Umformen')
    expect(first.question).toContain('\\ln(x^{3}e^{2x})')
    expect(latexOf(first.choices.find((c) => c.correct)!.expr)).toBe('3\\ln x + 2x')
    expect(first.established).toBe('f(x) = x^{2}\\sin x + 3\\ln x + 2x')
    const wrong = first.choices.filter((c) => !c.correct)
    expect(wrong.length).toBeGreaterThanOrEqual(2)
    for (const c of wrong) expect(c.errorRuleId).toMatch(/^umf-ln-/)
    // danach wie bei jeder Summe: Regel wählen, je Summand ein Schritt
    expect(second.id).toBe('regel')
    expect(plan.functionLatex).toBe(`f(x) = ${toLatex(f)}`)
    expect(plan.resultLatex).toBe("f'(x) = \\frac{3}{x} + x^{2}\\cos x + 2x\\sin x + 2")
    expect(plan.cards[0]).toBe('umformen-ln')
    expect(plan.ruleHint.detailed).toContain('Logarithmengesetzen')
  })

  it('Potenzen: Bruch aufteilen und Wurzeln als Potenzen, gezieltes Üben bringt den gesuchten Fehler', () => {
    const f = add(div(add(pow(x, num(2)), mul(num(-3), x), num(2)), sqrt(x)), sin(x))
    const plan = planPrepared(f, 'potenz', ref, 'umf-bruch-nur-erster')
    const first = plan.steps[0]
    expect(latexOf(first.choices.find((c) => c.correct)!.expr)).toBe('x^{\\frac{3}{2}} - 3x^{\\frac{1}{2}} + 2x^{-\\frac{1}{2}}')
    expect(first.choices.some((c) => c.errorRuleId === 'umf-bruch-nur-erster')).toBe(true)
    expect(first.cards).toEqual(['rewrite'])
  })

  // Befund der unabhängigen Prüfung: Ein großer anderer Summand verdeckte den Unterschied, der Schritt fiel weg
  it('vergleicht nur die umgeformten Summanden, auch neben einem großen anderen Summanden', () => {
    const big = mul(div(num(1), num(3)), pow(add(exp(add(mul(num(2), x), num(-2))), num(3)), num(2)), fn('arctan', x))
    const f = add(big, div(num(1), sqrt(add(mul(num(3), x), num(-1)))))
    const first = planPrepared(f, 'potenz', ref).steps[0]
    expect(first.id).toBe('umformen')
    const wrong = first.choices.filter((c) => !c.correct).map((c) => latexOf(c.expr))
    expect(wrong).toEqual(expect.arrayContaining(['(3x - 1)^{\\frac{1}{2}}', '(3x - 1)^{-2}']))
  })

  it('ohne etwas zum Umformen wie bisher', () => {
    const f = add(ln(add(pow(x, num(2)), num(1))), sin(x))
    expect(planPrepared(f, 'ln', ref).steps[0].id).not.toBe('umformen')
  })

  it('kennt jeden Fehler beim Umformen im Katalog des Themas', () => {
    for (const m of PREPARE_MISTAKES) expect(findError(m.id)?.name, m.id).toBe(m.name)
  })

  it.each(PREPARE_MISTAKES.map((m) => m.id))('findet zum gezielten Üben von %s eine Aufgabe mit diesem Fehler', (id) => {
    const found = findTaskWithError(id, [3, 4, 5], createRng(`suche:${id}`))
    expect(found).not.toBeNull()
    const { task } = generateDerivativeTask(found!)
    expect(task.kind === 'function' && task.prepare).toBeTruthy()
    expect(planGuidedTask(found!, id).steps[0].choices.some((c) => c.errorRuleId === id)).toBe(true)
  })
})
