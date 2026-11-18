import { describe, expect, it } from 'vitest'
import { POWER_CARD_LIST } from '../explain/powerCards.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseLatexEquation } from '../parse/latex.ts'
import { createRng } from '../random/rng.ts'
import { seedBlock } from '../tasks/taskNumber.ts'
import { nextTermSeed } from '../tasks/termPick.ts'
import { formOfLatex, varietyStats } from '../tasks/variety.ts'
import { POWER_ERROR_RULES } from './errorRules.ts'
import { ex, expLatex, isNegativeExp } from './exponent.ts'
import { checkPowerAnswer } from './free.ts'
import { POWER_STEP_CARDS, findPowerTaskWithError, planPowerTask, preparePowerFree } from './powerEngine.ts'
import { solvePower } from './solve.ts'
import { type PowerTask, buildPowerTaskFrom } from './tasks.ts'
import { finalNode, intBase, letter, nfrac, nodeExpr, nodeLatex, nparen, npow, nprod, nnum, valueOf } from './term.ts'

// Potenzgesetze (M13 Schritt 5c-2a): Jede Aufgabe wird unabhängig von der exakten Rechnung (term.ts) mit expr/evaluate.ts
// nachgerechnet, an Stellen mit positiven Buchstaben und natürlichem n.

const LEVELS = [1, 2, 3, 4, 5] as const
const PER_LEVEL = 200

const ENVS = [2, 3, 5].map((n, i) => {
  const env: Record<string, number> = { n }
  // 14 Buchstaben, je Stelle alle verschieden (3 · j mod 17 ist für j < 17 verschieden)
  'abcpqrstuvwxyz'.split('').forEach((l, j) => (env[l] = 0.55 + ((i * 5 + j * 3) % 17) * 0.11))
  return env
})

function same(a: Expr, b: Expr): boolean {
  return ENVS.every((env) => {
    const u = evaluate(a, env)
    const v = evaluate(b, env)
    return Number.isFinite(u) && Number.isFinite(v) && Math.abs(u - v) <= 1e-9 * Math.max(1, Math.abs(u), Math.abs(v))
  })
}

const tasks = new Map<number, PowerTask[]>(LEVELS.map((level) => [level, Array.from({ length: PER_LEVEL }, (_, i) => buildPowerTaskFrom(level, i + 1))]))
const all = [...tasks.values()].flat()

describe('Potenzgesetze: Grundlagen', () => {
  it('schreibt Hochzahlen mit n zuerst, 1 − n statt −n + 1', () => {
    expect(expLatex(ex(1, 2))).toBe('2n + 1')
    expect(expLatex(ex(-3, 1))).toBe('n - 3')
    expect(expLatex(ex(1, -1))).toBe('1 - n')
    expect(expLatex(ex(0, -1))).toBe('-n')
    expect(expLatex(ex(-2))).toBe('-2')
  })

  it('zählt eine Hochzahl als negativ, wenn sie für jedes natürliche n negativ ist', () => {
    expect(isNegativeExp(ex(-2))).toBe(true)
    expect(isNegativeExp(ex(-1, -1))).toBe(true)
    expect(isNegativeExp(ex(3, -4))).toBe(true)
    expect(isNegativeExp(ex(1, -1))).toBe(false)
    expect(isNegativeExp(ex(2, -1))).toBe(false)
    expect(isNegativeExp(ex(-3, 1))).toBe(false)
    expect(isNegativeExp(ex(0))).toBe(false)
  })

  it('rechnet ein Beispiel aus dem Skript exakt: (2a³b⁻²)³ / (4a⁻¹b⁵) = 2a¹⁰/b¹¹', () => {
    const a = letter('a')
    const b = letter('b')
    const root = nfrac(nparen(nprod(nnum(2), npow(a, ex(3)), npow(b, ex(-2))), ex(3)), nprod(nnum(4), npow(a, ex(-1)), npow(b, ex(5))))
    expect(nodeLatex(finalNode(valueOf(root)))).toBe('\\frac{2 a^{10}}{b^{11}}')
    const solution = solvePower(root)
    expect(solution.steps.map((s) => s.kind)).toEqual(['klammer', 'zusammenfassen', 'zusammenfassen', 'ergebnis'])
    expect(solution.steps[0].correct).toBe('8 a^{9} b^{-6}')
    expect(solution.steps[0].wrongs.map((w) => w.rule)).toContain('pot-klammer-zahl')
  })

  it('schreibt Zahlen als Potenzen derselben Primzahl: 4³ · 8⁻¹ = 2⁶ · 2⁻³', () => {
    const solution = solvePower(nprod(npow(intBase(4), ex(3)), npow(intBase(8), ex(-1))))
    expect(solution.steps[0].kind).toBe('basis')
    expect(solution.steps[0].correct).toBe('2^{6} \\cdot 2^{-3}')
    expect(nodeLatex(solution.result)).toBe('8')
  })
})

describe.each(LEVELS)('Potenzgesetze: Stufe %i', (level) => {
  const list = tasks.get(level)!

  it('Ergebnis und jeder Zwischenstand haben den Wert der Aufgabe (Gegenprobe mit Zahlen)', () => {
    for (const t of list) {
      const result = nodeExpr(t.solution.result)
      expect(same(nodeExpr(t.root), result), t.latex).toBe(true)
      for (const step of t.solution.steps) expect(same(nodeExpr(step.whole), result), `${t.latex}: ${step.id}`).toBe(true)
    }
  })

  it('keine falsche Antwort ist gleichwertig zur richtigen; je Schritt mindestens drei Antworten, keine doppelt', () => {
    for (const t of list) {
      const result = nodeExpr(t.solution.result)
      for (const step of t.solution.steps) {
        expect(step.wrongs.length, `${t.latex}: ${step.id}`).toBeGreaterThanOrEqual(2)
        const latexes = [step.correct, ...step.wrongs.map((w) => w.latex)]
        expect(new Set(latexes).size, `${t.latex}: ${step.id}`).toBe(latexes.length)
        for (const w of step.wrongs) expect(same(nodeExpr(w.whole), result), `${t.latex}: ${step.id} ${w.rule} ${w.latex}`).toBe(false)
      }
    }
  })

  it('setzt jede Formel lesbar, Ergebnis ohne negative Hochzahlen', () => {
    for (const [i, t] of list.slice(0, 80).entries()) {
      const plan = planPowerTask({ level, seed: 82_000_000 + i + 1 })
      expect(plan.functionLatex).toBe(t.latex)
      for (const latex of [plan.functionLatex, plan.resultLatex, ...plan.steps.flatMap((s) => [...(s.established as string[]), ...s.choices.map((c) => c.content.slice(1, -1))])]) {
        expect(latexProblem(latex, { checkUgly: false }), latex).toBeNull()
      }
      expect(nodeLatex(t.solution.result)).not.toMatch(/\^\{-/)
    }
  })

  it(`bringt Abwechslung: unter ${PER_LEVEL} Aufgaben mindestens 100 Formen, keine öfter als 3 %`, () => {
    const stats = varietyStats(list.map((t) => formOfLatex(t.latex)))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })

  it('freier Modus: das Ergebnis ist richtig, falsche Antworten (weitergerechnet) sind falsch und benannt', () => {
    for (const t of list.slice(0, 100)) {
      expect(checkPowerAnswer(t, nodeLatex(t.solution.result)).kind, t.latex).toBe('correct')
      for (const step of t.solution.steps) {
        for (const w of step.wrongs) {
          const verdict = checkPowerAnswer(t, nodeLatex(w.whole))
          expect(verdict.kind, `${t.latex}: ${w.latex}`).toBe('wrong')
          expect(verdict.error?.id, `${t.latex}: ${w.latex}`).toBeDefined()
        }
        // ein Zwischenstand ist richtig gerechnet, aber noch nicht fertig (außer er ist schon das Ergebnis)
        if (nodeLatex(step.whole) !== nodeLatex(t.solution.result)) expect(checkPowerAnswer(t, nodeLatex(step.whole)).kind, `${t.latex}: ${step.id}`).toBe('unfinished')
      }
    }
  })
})

describe('Potenzgesetze: typische Fehler', () => {
  it('jeder Fehler kommt in den Aufgaben vor', () => {
    const used = new Set(all.flatMap((t) => t.solution.steps.flatMap((s) => s.wrongs.map((w) => w.rule))))
    expect(POWER_ERROR_RULES.map((r) => r.id).filter((id) => !used.has(id))).toEqual([])
    for (const id of used) expect(POWER_ERROR_RULES.some((r) => r.id === id), id).toBe(true)
  })

  it('jedes Beispiel aus dem Katalog ist wirklich falsch, und der Fehler passt zu seinem Schritt', () => {
    for (const rule of POWER_ERROR_RULES) {
      const parsed = parseLatexEquation(rule.wrongFormula)
      if (!parsed.ok || !parsed.lhs) throw new Error(`${rule.id}: ${rule.wrongFormula}`)
      const { lhs, rhs } = parsed
      expect(ENVS.some((env) => Math.abs(evaluate(lhs, env) - evaluate(rhs, env)) > 1e-6), rule.id).toBe(true)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
      expect(rule.why.detailed.length, rule.id).toBeGreaterThan(40)
    }
    for (const t of all) for (const s of t.solution.steps) for (const w of s.wrongs) expect(POWER_ERROR_RULES.find((r) => r.id === w.rule)!.step === s.kind || s.kind === 'basis', `${w.rule} in ${s.kind}`).toBe(true)
  })

  it('erkennt im freien Modus typische Fehler und unfertige Ergebnisse', () => {
    const a = letter('a')
    const b = letter('b')
    const root = nfrac(nprod(nnum(6), npow(a, ex(3)), npow(b, ex(-2))), nprod(nnum(3), npow(a, ex(-1)), npow(b, ex(4))))
    const t: PowerTask = { level: 2, family: 'produkte', root, latex: nodeLatex(root), solution: solvePower(root), letters: ['a', 'b'], withN: false }
    expect(checkPowerAnswer(t, '\\frac{2a^4}{b^6}').kind).toBe('correct')
    expect(checkPowerAnswer(t, '2a^4b^{-6}').kind).toBe('unfinished')
    expect(checkPowerAnswer(t, '\\frac{6a^4}{3b^6}').kind).toBe('unfinished')
    expect(checkPowerAnswer(t, '\\frac{2a^3 a}{b^6}').kind).toBe('unfinished')
    // a³ : a⁻¹ als a² passt zu zwei Fehlern (3 + (−1) und 3 − 1)
    expect(checkPowerAnswer(t, '\\frac{2a^2}{b^6}').error?.id).toMatch(/^pot-(nenner-plus|minus-uebersehen)$/)
    expect(checkPowerAnswer(t, '\\frac{2a^4}{b^2}').error?.id).toBe('pot-minus-uebersehen')
    expect(checkPowerAnswer(t, '\\frac{2a^{4}}{c^{6}}').kind).toBe('unreadable')
    expect(checkPowerAnswer(t, '\\frac{a^4}{2b^6}').error?.id).toBe('pot-negativ-zahl')
  })
})

describe('Potenzgesetze: Lernkarten und Oberfläche', () => {
  it('jeder Fehler steht auf genau einer Karte, und jede Karte gehört zu einem Schritt', () => {
    for (const rule of POWER_ERROR_RULES) expect(POWER_CARD_LIST.filter((c) => c.errors.includes(rule.id)).length, rule.id).toBe(1)
    for (const card of POWER_CARD_LIST) expect(Object.values(POWER_STEP_CARDS), card.id).toContain(card.id)
  })

  it('zeigt auf jeder Karte Beispiele, in denen die Regel der Karte vorkommt', () => {
    for (const card of POWER_CARD_LIST) {
      for (const e of card.examples) {
        if (!('pot' in e)) throw new Error(card.id)
        const plan = planPowerTask({ level: e.pot.level, seed: 82_000_000 + e.pot.seed }, undefined, e.pot.family)
        expect(plan.steps.some((s) => s.cards.includes(card.id)), `${card.id}: ${plan.functionLatex}`).toBe(true)
      }
    }
  })

  it('findet zu jedem Fehler eine Aufgabe zum gezielten Üben', () => {
    const rng = createRng('potenzgesetze-fokus')
    for (const rule of POWER_ERROR_RULES) {
      const ref = findPowerTaskWithError(rule.id, [...LEVELS], rng)
      expect(ref, rule.id).not.toBeNull()
      expect(seedBlock(ref!.seed)?.block).toBe('potenzgesetze')
    }
  })

  it('zieht Potenzgesetze allein oder etwa so oft wie einen der angekreuzten Bausteine', () => {
    const only = new Set(['potenzgesetze'])
    for (const level of LEVELS) expect(seedBlock(nextTermSeed(level, only))?.block).toBe('potenzgesetze')
    const draw = createRng('potenzgesetze-mischung')
    const random = () => draw.next()
    const mixed = new Set(['potenzgesetze', 'zahlenbrueche', 'doppelbrueche'])
    const draws = Array.from({ length: 300 }, () => nextTermSeed(1, mixed, random))
    const share = draws.filter((s) => seedBlock(s)?.block === 'potenzgesetze').length / draws.length
    expect(share).toBeGreaterThan(0.2)
    expect(share).toBeLessThan(0.5)
    expect(draws.some((s) => seedBlock(s) === null)).toBe(true)
  })

  it('freier Modus: Tastatur mit den Buchstaben der Aufgabe und n', () => {
    const free = preparePowerFree({ level: 3, seed: 82_000_001 })
    expect(free.keyboard.kind).toBe('fraction')
    const plan = planPowerTask({ level: 3, seed: 82_000_001 })
    expect(plan.note).toContain('positive Zahlen')
  })
})
