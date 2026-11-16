import { describe, expect, it } from 'vitest'
import { closeEnough } from '../expr/arbitraries.ts'
import { contains } from '../expr/compare.ts'
import { simplify } from '../expr/display.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { normalize } from '../expr/normalize.ts'
import { equationToLatex, toLatex } from '../expr/print.ts'
import { samplePoints } from '../expr/sample.ts'
import { createRng } from '../random/rng.ts'
import { type DerivativeTask, generateDerivativeTask, templatesForLevel } from './derivativeTerms.ts'
import { LEVELS, blockSeed, formatTaskNumber, parseTaskNumber } from './taskNumber.ts'

const SEEDS_PER_LEVEL = 400

function latexOf(task: DerivativeTask): string {
  return task.kind === 'implicit' ? equationToLatex(task.equation) : toLatex(task.expr)
}

function expectCleanLatex(latex: string, context: string) {
  expect(latexProblem(latex), context).toBeNull()
}

describe.each(LEVELS)('Stufe %i', (level) => {
  const generated = Array.from({ length: SEEDS_PER_LEVEL }, (_, i) => generateDerivativeTask({ level, seed: i + 1 }))

  it('setzt jede Aufgabe sauber', () => {
    for (const g of generated) expectCleanLatex(latexOf(g.task), formatTaskNumber(g.ref))
  })

  it('erzeugt bei gleicher Nummer dieselbe Aufgabe', () => {
    for (const g of generated.slice(0, 50)) {
      expect(latexOf(generateDerivativeTask(g.ref).task)).toBe(latexOf(g.task))
    }
  })

  it('ist abwechslungsreich und nutzt alle Vorlagen', () => {
    const distinct = new Set(generated.map((g) => latexOf(g.task)))
    // Profi-Aufgaben (x^x, arcsin …) haben von Natur aus weniger sinnvolle Formen
    const minShare = level === 5 ? 0.4 : 0.5
    expect(distinct.size).toBeGreaterThan(SEEDS_PER_LEVEL * minShare)
    const usedTemplates = new Set(generated.map((g) => g.template.id))
    expect([...usedTemplates].sort()).toEqual(templatesForLevel(level).map((t) => t.id).sort())
  })

  const functions = generated.flatMap((g) => (g.task.kind === 'function' ? [{ ...g, expr: g.task.expr }] : []))

  it('hängt von x ab und ist auf einem echten Bereich definiert', () => {
    for (const g of functions) {
      expect(contains(g.expr, 'x'), formatTaskNumber(g.ref)).toBe(true)
      const points = samplePoints([g.expr], createRng(g.ref.seed), 20)
      expect(points.length, `${formatTaskNumber(g.ref)}: ${toLatex(g.expr)}`).toBe(20)
    }
  })

  it('Vereinfachen ändert den Wert nicht und sieht sauber aus', () => {
    for (const g of functions) {
      const n = normalize(g.expr)
      const pretty = simplify(g.expr)
      expectCleanLatex(toLatex(pretty), `vereinfacht ${formatTaskNumber(g.ref)}`)
      for (const point of samplePoints([g.expr], createRng(g.ref.seed + 7), 10)) {
        const original = evaluate(g.expr, point)
        expect(closeEnough(original, evaluate(n, point)), `${toLatex(g.expr)} bei ${point.x}`).toBe(true)
        expect(closeEnough(original, evaluate(pretty, point)), `${toLatex(pretty)} bei ${point.x}`).toBe(true)
      }
    }
  })
})

// Fallen (M13 Schritt 4a-2) und Summanden zum Umformen (4a-3) stehen vorher fest: Nummern ohne beides bauen dieselbe Aufgabe
// wie vor den Schritten. Seit 4a-3 haben kette.3-2, produkt.4-1, produkt.4-2 und log.4-2 einen Summanden zum Umformen; an
// ihrer Stelle stehen Nummern ohne (geprüft gegen den Stand davor)
describe('Nummern mit Baustein ohne Falle und ohne Umformen', () => {
  it.each<[string, string]>([
    ['kette.3-1', '(5 - x)e^{-x + 4} - 4e^{x}'],
    ['kette.3-3', 'x^{3}e^{2x} + 1'],
    ['quotient.3-1', '\\frac{5\\ln(x^{3} + 6)}{2x - 8}'],
    ['produkt.4-6', '8\\sin^{5}(6x)'],
    ['produkt.4-8', '3y = \\ln(\\arccos(xy))'],
    ['log.4-4', '-\\frac{\\ln(6x - 5)\\arctan x}{\\sqrt{x^{2} + 9}}'],
    ['winkel.5-1', '-x^{\\arctan(\\ln(\\sin(5x - 6)))}'],
    ['exp.5-2', '2(x + 4)^{e^{\\cos(\\log_{2}(3x + 2))}}'],
  ])('%s', (number, latex) => {
    const [block, rest] = number.split('.')
    const [level, s] = rest.split('-').map(Number)
    const ref = { level: level as 3, seed: blockSeed(block as 'kette', s) }
    expect(latexOf(generateDerivativeTask(ref).task)).toBe(latex)
  })
})

describe('Aufgaben-Nummer', () => {
  it('liest und schreibt Nummern', () => {
    expect(formatTaskNumber({ level: 3, seed: 48213 })).toBe('3-48213')
    expect(parseTaskNumber(' 3-48213 ')).toEqual({ level: 3, seed: 48213 })
    expect(parseTaskNumber('4–7')).toEqual({ level: 4, seed: 7 })
  })

  it('lehnt ungültige Nummern ab', () => {
    for (const text of ['', '6-1', '3-', '3-0', '3-1234567', 'abc', '3 48213']) {
      expect(parseTaskNumber(text), text).toBeNull()
    }
  })
})
