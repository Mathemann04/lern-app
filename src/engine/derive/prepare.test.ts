import { describe, expect, it } from 'vitest'
import { compareValues, numericDerivative } from '../check/numeric.ts'
import { evaluate } from '../expr/evaluate.ts'
import { toLatex } from '../expr/print.ts'
import { samplePoints } from '../expr/sample.ts'
import { type Expr, add, div, exp, ln, mul, neg, num, pow, root, sin, sqrt, sub, x } from '../expr/types.ts'
import { createRng } from '../random/rng.ts'
import { derive } from './derive.ts'
import { type PrepareKind, prepare, prepareMistakes } from './prepare.ts'

// Vorher umformen (M13 Schritt 4a-3): Logarithmengesetze und Potenzen. Das Umgeformte hat überall denselben Wert, seine
// Ableitung passt zur numerischen Ableitung der Aufgabe, falsche Umformungen unterscheiden sich deutlich.

const x2 = pow(x, num(2))
const x3 = pow(x, num(3))
const lin = add(mul(num(2), x), num(1))

function expectSameValues(f: Expr, g: Expr, context: string) {
  let compared = 0
  for (let i = -40; i <= 40; i++) {
    const at = { x: i / 4 + 0.013 }
    const fv = evaluate(f, at)
    if (!Number.isFinite(fv)) continue
    compared++
    expect(Math.abs(evaluate(g, at) - fv), `${context} bei ${at.x}`).toBeLessThanOrEqual(1e-9 * Math.max(1, Math.abs(fv)))
  }
  expect(compared, context).toBeGreaterThanOrEqual(10)
}

describe('Vorher umformen: Logarithmengesetze', () => {
  it.each<[Expr, string, string[]]>([
    [ln(mul(x3, exp(mul(num(2), x)))), '3\\ln x + 2x', ['ln-produkt', 'ln-potenz', 'ln-e']],
    [ln(div(sqrt(x), add(x2, num(4)))), '\\frac{1}{2}\\ln x - \\ln(x^{2} + 4)', ['ln-quotient', 'ln-wurzel']],
    [ln(mul(num(3), x)), '\\ln 3 + \\ln x', ['ln-produkt']],
    [neg(ln(div(pow(lin, num(3)), exp(add(x, num(2)))))), '-3\\ln(2x + 1) + x + 2', ['ln-quotient', 'ln-potenz', 'ln-e']],
    [mul(num(4), ln(root(mul(x, exp(x)), 3))), '\\frac{4}{3}\\ln x + \\frac{4}{3}x', ['ln-wurzel', 'ln-produkt', 'ln-e']],
    [add(sin(x), ln(sqrt(add(x2, num(1))))), '\\sin x + \\frac{1}{2}\\ln(x^{2} + 1)', ['ln-wurzel']],
  ])('%#: zerlegt richtig', (f, expected, laws) => {
    const done = prepare(f, 'ln')!
    expect(toLatex(done.result)).toBe(expected)
    expect([...done.laws].sort()).toEqual([...laws].sort())
    expectSameValues(f, done.result, toLatex(f))
  })

  it('lässt Summen und einfache Logarithmen stehen', () => {
    expect(prepare(ln(add(x2, num(1))), 'ln')).toBeNull()
    expect(prepare(add(ln(x), mul(x, ln(mul(x, exp(x))))), 'ln')).toBeNull()
  })
})

describe('Vorher umformen: Wurzeln und Brüche als Potenzen', () => {
  it.each<[Expr, string]>([
    [div(num(5), x3), '5x^{-3}'],
    [div(num(4), sqrt(x)), '4x^{-\\frac{1}{2}}'],
    [div(num(3), mul(num(2), sqrt(x))), '\\frac{3}{2}x^{-\\frac{1}{2}}'],
    [mul(num(2), x, sqrt(x)), '2x^{\\frac{3}{2}}'],
    [div(add(x2, mul(num(-3), x), num(2)), sqrt(x)), 'x^{\\frac{3}{2}} - 3x^{\\frac{1}{2}} + 2x^{-\\frac{1}{2}}'],
    [div(sub(x3, num(4)), x2), 'x - 4x^{-2}'],
    [div(num(5), pow(lin, num(3))), '5(2x + 1)^{-3}'],
    [neg(div(num(2), sqrt(pow(x, num(5))))), '-2x^{-\\frac{5}{2}}'],
  ])('%#: schreibt als Potenz', (f, expected) => {
    const done = prepare(f, 'potenz')!
    expect(toLatex(done.result)).toBe(expected)
    expectSameValues(f, done.result, toLatex(f))
  })

  it('lässt dritte Wurzeln stehen (x^{1/3} gilt nur für x ≥ 0) und Potenzen ohne Bruch', () => {
    expect(prepare(add(root(x, 3), x3), 'potenz')).toBeNull()
    expect(prepare(div(sin(x), x2), 'potenz')).toBeNull()
  })
})

describe('Vorher umformen: falsche Umformungen', () => {
  const tasks: Array<[Expr, PrepareKind]> = [
    [add(ln(div(mul(x3, sqrt(lin)), exp(mul(num(3), x)))), sin(x)), 'ln'],
    [add(ln(sqrt(mul(x, add(x2, num(9))))), x2), 'ln'],
    [add(div(add(x2, mul(num(-3), x), num(2)), sqrt(x)), div(num(1), mul(num(4), x3))), 'potenz'],
    [add(mul(num(3), x2, sqrt(x)), div(num(7), sqrt(x3))), 'potenz'],
  ]
  it.each(tasks)('%#: verschieden von der richtigen und voneinander, mit eigener Ableitung', (f, kind) => {
    const done = prepare(f, kind)!
    const wrong = prepareMistakes(f, kind)
    expect(new Set(wrong.map((w) => w.mistake.id)).size).toBeGreaterThanOrEqual(2)
    const points = samplePoints([f, done.result], createRng('umformen-test'), 30)
    for (const w of wrong) {
      const { compared, differing } = compareValues(done.result, w.result, points)
      expect(compared, w.mistake.id).toBeGreaterThanOrEqual(5)
      expect(differing / compared, w.mistake.id).toBeGreaterThanOrEqual(0.25)
      expect(w.mistake.kind).toBe(kind)
    }
    // die Ableitung der richtigen Umformung ist die Ableitung der Aufgabe
    const df = derive(done.result).result
    let checked = 0
    for (const p of points) {
      const approx = numericDerivative(f, p.x)
      const exact = evaluate(df, p)
      if (approx === null || !Number.isFinite(exact) || Math.abs(exact) > 1e6) continue
      checked++
      expect(Math.abs(exact - approx)).toBeLessThanOrEqual(1e-5 * Math.max(1, Math.abs(exact)))
    }
    expect(checked).toBeGreaterThanOrEqual(5)
  })
})
