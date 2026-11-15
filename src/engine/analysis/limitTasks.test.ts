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
