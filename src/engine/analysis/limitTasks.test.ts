import { describe, expect, it } from 'vitest'
import { derive } from '../derive/derive.ts'
import { simplify } from '../expr/display.ts'
import { evaluate } from '../expr/evaluate.ts'
import type { Expr } from '../expr/types.ts'
import { createRng } from '../random/rng.ts'
import { blockSeed } from '../tasks/taskNumber.ts'
import { buildLimitTask, zeroAt, zeroOrder1, zeroOrder2, zeroOrder3 } from './limitTasks.ts'
import { type Series, cNumber, derivAt } from './series.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { ERROR_RULES } from '../derive/errorRules.ts'
import { LEVELS } from '../tasks/taskNumber.ts'
import { LIMIT_ERROR_RULES } from './limitErrorRules.ts'
import { LIMIT_BLOCK_IDS } from './limitTasks.ts'

// M13 Schritt 3a: Reihen der Bausteine (aus ihnen kommen alle Werte im Rechenweg) gegen die Ableitungen der Engine.
// Prüfungen je Baustein in limitTasks.<baustein>.test.ts.

// k! · c_k gegen die k-te Ableitung der Engine an der Stelle
function checkSeries(expr: Expr, s: Series, a: number) {
  let e = expr
  for (let k = 0; k <= 3; k++) {
    expect(evaluate(e, { x: a }), `${k}. Ableitung`).toBeCloseTo(cNumber(derivAt(s, k)), 6)
    e = simplify(derive(e).result)
  }
}

describe('Grenzwerte: Reihen', () => {
  it('die Reihen der Bausteine an der Stelle 0 stimmen', () => {
    const rng = createRng('reihen')
    for (let i = 0; i < 150; i++) for (const z of [zeroOrder1(rng), zeroOrder2(rng), zeroOrder3(rng)]) checkSeries(z.t.expr, z.t.s, 0)
  })
  it('die Reihen der Bausteine an anderen Stellen stimmen (auch mit π)', () => {
    const rng = createRng('reihen-a')
    for (let i = 0; i < 150; i++)
      for (const a of [1, 2, -1, 4]) {
        const z = zeroAt(rng, a)
        checkSeries(z.t.expr, z.t.s, a)
      }
  })
})

describe('Grenzwerte: Fehler und Lernkarten', () => {
  const all = LIMIT_BLOCK_IDS.flatMap((block) => LEVELS.flatMap((level) => Array.from({ length: 30 }, (_, i) => buildLimitTask({ level, seed: blockSeed(block, i + 1) }))))
  it('jeder Fehler kommt vor und steht auf einer Karte, jedes Katalogbeispiel ist gültiges LaTeX', () => {
    const used = new Set<string>()
    for (const task of all) for (const step of task.steps) for (const c of step.choices) if (c.errorRuleId) used.add(c.errorRuleId)
    expect(LIMIT_ERROR_RULES.map((r) => r.id).filter((id) => !used.has(id))).toEqual([])
    const onLimitCards = new Set(cardsInTopic('grenzwerte').flatMap((c) => c.errors))
    const onDerivativeCards = new Set(cardsInTopic('ableitungen').flatMap((c) => c.errors))
    for (const id of used) {
      if (id.startsWith('lim-')) expect(onLimitCards.has(id), id).toBe(true)
      else {
        expect(ERROR_RULES.some((r) => r.id === id), id).toBe(true)
        expect(onDerivativeCards.has(id), id).toBe(true)
      }
    }
    for (const rule of LIMIT_ERROR_RULES) {
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
      expect([...(rule.wrongFormula + rule.why.detailed)].some((ch) => ch.charCodeAt(0) < 32), rule.id).toBe(false)
    }
  })
  // Seit M13 Schritt 10: zwei Beispiele zeigten den richtigen Grenzwert ($x \ln x \to 0$, $\frac{1}{x} - \frac{1}{\sin x} \to 0$)
  it('jedes Katalogbeispiel mit Endwert zeigt einen falschen Grenzwert (numerisch nahe der Stelle)', () => {
    // Funktion des Beispiels, Stelle nahe dem Grenzwert, angezeigter Wert; der Ausschnitt sichert, dass es dasselbe Beispiel ist
    const cases: Record<string, { part: string; f: (x: number) => number; at: number; shown: number }> = {
      'lim-zero-zero-one': { part: String.raw`\frac{\sin(2x)}{x}`, f: (x) => Math.sin(2 * x) / x, at: 1e-4, shown: 1 },
      'lim-zero-num': { part: String.raw`\frac{e^{x} - 1}{x}`, f: (x) => Math.expm1(x) / x, at: 1e-4, shown: 0 },
      'lim-exp-minus-infinity': { part: String.raw`e^{\frac{1}{x}}`, f: (x) => Math.exp(1 / x), at: -1e-2, shown: -Infinity },
      'lim-arctan-side': { part: String.raw`\arctan t`, f: (t) => Math.atan(t), at: -1e6, shown: Math.PI / 2 },
      'lim-zero-times-inf': { part: String.raw`x \sin\frac{2}{x}`, f: (x) => x * Math.sin(2 / x), at: 1e5, shown: 0 },
      'lim-inf-minus-inf': { part: String.raw`\frac{1}{e^{x} - 1}`, f: (x) => 1 / x - 1 / Math.expm1(x), at: 1e-4, shown: 0 },
      'lim-one-power-infinity': { part: String.raw`(1 + 2x)^{\frac{1}{x}}`, f: (x) => (1 + 2 * x) ** (1 / x), at: 1e-6, shown: 1 },
      'lim-exp-exponent-zero': { part: String.raw`0^+} e^{\frac{1}{x}}`, f: (x) => Math.exp(1 / x), at: 1e-2, shown: 1 },
      'lim-growth-order': { part: String.raw`\frac{x^3}{e^x}`, f: (x) => x ** 3 / Math.exp(x), at: 100, shown: Infinity },
      'lim-inf-over-inf-one': { part: String.raw`\frac{\ln x}{x}`, f: (x) => Math.log(x) / x, at: 1e8, shown: 1 },
    }
    for (const [id, c] of Object.entries(cases)) {
      const rule = LIMIT_ERROR_RULES.find((r) => r.id === id)
      expect(rule?.wrongFormula, id).toContain(c.part)
      const near = c.f(c.at)
      if (Number.isFinite(c.shown)) expect(Math.abs(near - c.shown), id).toBeGreaterThan(0.1)
      else expect(Math.abs(near), id).toBeLessThan(1e3)
    }
  })
  it('jede Karte der Aufgaben liegt im Ordner Grenzwerte, die Beispiele der Karten lassen sich bauen', () => {
    for (const task of all) for (const id of [...task.cards, ...task.steps.flatMap((s) => s.cards)]) expect(cardById(id)?.topic, id).toBe('grenzwerte')
    for (const card of cardsInTopic('grenzwerte'))
      for (const e of card.examples) {
        if (!('limit' in e)) throw new Error(card.id)
        const t = buildLimitTask({ level: e.limit.level, seed: blockSeed(e.limit.block, e.limit.seed) }, e.limit.kind)
        expect(t.kind).toBe(e.limit.kind)
      }
  })
})

describe('Grenzwerte: Nummern', () => {
  it('baut dieselbe Aufgabe zur selben Nummer', () => {
    expect(buildLimitTask({ level: 3, seed: blockSeed('hospital', 42) })).toEqual(buildLimitTask({ level: 3, seed: blockSeed('hospital', 42) }))
  })
})
