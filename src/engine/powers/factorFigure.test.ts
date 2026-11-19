import { describe, expect, it } from 'vitest'
import { POWER_CARD_LIST } from '../explain/powerCards.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { parseLatexEquation } from '../parse/latex.ts'
import { blockSeed } from '../tasks/taskNumber.ts'
import { powerErrorRule } from './errorRules.ts'
import { ex } from './exponent.ts'
import { type FactorFigure, MAX_BOXES, MAX_SUM_BOXES, factorFigure } from './factorFigure.ts'
import { planPowerTask } from './powerEngine.ts'
import { type PowerTask, buildPowerTaskFrom } from './tasks.ts'
import { type PBase, type PNode, baseKey, flatten, intBase, monoEquals, npow, unflatten, valueOf } from './term.ts'

// Bild „Faktoren zählen“ (M13 Schritt 5c-2c): Die Kästchen jeder Tafel werden unabhängig von der Rechnung des Bildes geprüft, mit
// dem exakten Wert des Terms (term.ts) und mit dem Ergebnis der Aufgabe; der typische Fehler mit expr/evaluate.ts.

const LEVELS = [1, 2, 3, 4, 5] as const
const PER_LEVEL = 300

const tasks: { task: PowerTask; fig: FactorFigure | null }[] = LEVELS.flatMap((level) =>
  Array.from({ length: PER_LEVEL }, (_, i) => {
    const task = buildPowerTaskFrom(level, i + 1)
    return { task, fig: factorFigure(task.solution) }
  }),
)
const withFigure = tasks.filter((t): t is { task: PowerTask; fig: FactorFigure } => t.fig !== null)

const ENVS = [0, 1].map((i) => {
  const env: Record<string, number> = { n: 2 }
  'abcpqrstuvwxyz'.split('').forEach((l, j) => (env[l] = 0.65 + ((i * 5 + j * 3) % 17) * 0.09))
  return env
})

const keyOf = (a: PNode) => (a.kind === 'pow' ? baseKey(a.base) : a.kind === 'num' ? `I:${a.value}` : null)

// alle Faktoren mit der Basis einer Tafel durch die eine Potenz der Tafel ersetzt: derselbe exakte Wert
function replacedByPanels(task: PowerTask, fig: FactorFigure): PNode {
  const f = flatten(task.solution.combineStart)
  const keys = new Set(fig.panels.map((p) => p.key))
  const bases = new Map<string, PBase>()
  for (const a of [...f.num, ...f.den]) if (a.kind === 'pow') bases.set(baseKey(a.base), a.base)
  const keep = (list: readonly PNode[]) => list.filter((a) => !keys.has(keyOf(a) ?? ''))
  const panels = fig.panels.map((p) => npow(bases.get(p.key) ?? intBase(BigInt(p.key.slice(2))), ex(p.exponent)))
  return unflatten({ sign: f.sign, num: [...keep(f.num), ...panels], den: keep(f.den) })
}

describe('Bild „Faktoren zählen“', () => {
  it('kommt bei den meisten Aufgaben ohne n vor, nie mit n', () => {
    for (const level of LEVELS) {
      const own = tasks.filter((t) => t.task.level === level)
      const plain = own.filter((t) => !t.task.withN)
      const shown = plain.filter((t) => t.fig !== null)
      if (level === 4) expect(plain.length).toBe(0)
      else expect(shown.length / plain.length, `Stufe ${level}`).toBeGreaterThan(0.75)
      for (const t of own.filter((t) => t.task.withN).slice(0, 40)) {
        expect(t.fig, t.task.latex).toBeNull()
        expect(planPowerTask({ level, seed: blockSeed('potenzgesetze', own.indexOf(t) + 1) }).resultFactors).toBeUndefined()
      }
    }
  })

  it('der geführte Plan hat das Bild der Aufgabe', () => {
    for (const level of [1, 2, 3, 5] as const) {
      for (let s = 1; s <= 20; s++) {
        const plan = planPowerTask({ level, seed: blockSeed('potenzgesetze', s) })
        const task = buildPowerTaskFrom(level, s)
        expect(plan.resultFactors ?? null).toEqual(task.withN ? null : factorFigure(task.solution))
      }
    }
  })

  it('jede Tafel zählt richtig: oben minus unten ist die Hochzahl, der Wert stimmt exakt', () => {
    for (const { task, fig } of withFigure) {
      const context = `${task.level}: ${task.latex}`
      expect(monoEquals(valueOf(replacedByPanels(task, fig)), valueOf(task.solution.combineStart)), context).toBe(true)
      for (const p of fig.panels) {
        const sum = (list: readonly { count: number }[]) => list.reduce((s, g) => s + g.count, 0)
        expect(p.topCount, context).toBe(sum(p.top))
        expect(p.bottomCount, context).toBe(sum(p.bottom))
        expect(p.exponent, context).toBe(p.topCount - p.bottomCount)
        expect(p.pairs, context).toBe(Math.min(p.topCount, p.bottomCount))
        expect(Math.max(p.topCount, p.bottomCount), context).toBeLessThanOrEqual(p.key.startsWith('S:') ? MAX_SUM_BOXES : MAX_BOXES)
        for (const g of [...p.top, ...p.bottom]) {
          expect(g.count, context).toBeGreaterThan(0)
          // orange genau die Potenzen mit negativer Hochzahl
          expect(g.moved, `${context}: ${g.latex}`).toBe(/\^\{-/.test(g.latex))
          expect(latexProblem(g.latex, { checkUgly: false }), g.latex).toBeNull()
        }
        // etwas geschieht: mehrere Potenzen oder eine negative Hochzahl
        expect(p.top.length + p.bottom.length + p.zeros.length >= 2 || [...p.top, ...p.bottom].some((g) => g.moved), context).toBe(true)
      }
    }
  })

  it('die Hochzahl jeder Tafel steht so im Ergebnis der Aufgabe (Buchstaben und Klammern)', () => {
    for (const { task, fig } of withFigure) {
      const result = valueOf(task.solution.result)
      for (const p of fig.panels.filter((p) => !p.key.startsWith('I:'))) {
        const exp = result.powers.get(p.key)?.exp
        expect(exp ? Number(exp.c.n) : 0, `${task.latex}: ${p.nameLatex}`).toBe(p.exponent)
      }
    }
  })

  it('Sätze nennen die Zahlen und die Hochzahl, alle Formeln lassen sich setzen', () => {
    const formulas = (text: string) => [...text.matchAll(/\$([^$]+)\$/g)].map((m) => m[1])
    for (const { task, fig } of withFigure) {
      for (const p of fig.panels) {
        const e = p.exponent
        const name = p.nameLatex
        if (p.topCount > 0 && p.bottomCount > 0) {
          expect(p.startText).toBe(`Oben ${p.topCount}, unten ${p.bottomCount}.`)
          expect(p.endText, task.latex).toContain(`${name}^{${p.topCount} - ${p.bottomCount}}`)
        }
        if (e > 0) expect(p.endText.endsWith(e === 1 ? `${name}$.` : `${name}^{${e}}$.`), `${task.latex}: ${p.endText}`).toBe(true)
        if (e < 0) expect(p.endText, task.latex).toContain(`${name}^{${e}}`)
        if (e === 0) expect(p.endText, task.latex).toContain('= 1$')
        for (const text of [p.startText, p.endText]) {
          expect(text).not.toMatch(/\b1 Faktoren\b|\bundefined\b|NaN/)
          for (const f of formulas(text)) expect(latexProblem(f, { checkUgly: false }), f).toBeNull()
        }
      }
      for (const text of [fig.caption, fig.dropped ?? '']) for (const f of formulas(text)) expect(latexProblem(f, { checkUgly: false }), f).toBeNull()
    }
  })

  it('weggelassene Basen haben wirklich zu viele Faktoren', () => {
    const dropped = withFigure.filter((t) => t.fig.dropped)
    expect(dropped.length).toBeGreaterThan(0)
    for (const { task, fig } of dropped) expect(fig.dropped, task.latex).toMatch(/^Die Potenzen von \$.+\$ haben zu viele Faktoren für das Bild\.$/)
  })

  it('typischer Fehler: falsche Rechnung wirklich falsch, Kästchen passen, Fehler im Katalog', () => {
    const mistakes = withFigure.filter((t) => t.fig.mistake)
    expect(mistakes.length / withFigure.length).toBeGreaterThan(0.2)
    const rules = new Set(mistakes.map((t) => t.fig.mistake!.rule))
    expect([...rules].sort()).toEqual(['pot-geteilt-statt-minus', 'pot-mal-statt-plus', 'pot-minus-uebersehen'])
    for (const { task, fig } of mistakes) {
      const m = fig.mistake!
      const context = `${task.latex}: ${m.wrongLatex}`
      expect(powerErrorRule(m.rule).id).toBe(m.rule)
      const panel = fig.panels.find((p) => p.key === m.key)!
      expect(panel, context).toBeDefined()
      expect(m.boxLatex).toBe(panel.boxLatex)
      expect(m.wrong, context).not.toBe(m.right)
      expect(Math.sign(m.wrong), context).toBe(Math.sign(m.right))
      expect(Math.abs(m.wrong), context).toBeLessThanOrEqual(m.key.startsWith('S:') ? MAX_SUM_BOXES : MAX_BOXES)
      if (m.rule === 'pot-mal-statt-plus') expect(Math.abs(m.wrong), context).toBeGreaterThan(Math.abs(m.right))
      else expect(m.right, context).toBe(panel.exponent)
      // die linke Seite ist richtig gerechnet Basis hoch „richtig“, die rechte Seite (Basis hoch „falsch“) ist es nicht; beim
      // Malnehmen in der unteren Reihe steht links das Produkt im Nenner, also mit positiver Hochzahl
      const parsed = parseLatexEquation(m.wrongLatex)
      if (!parsed.ok || !parsed.lhs) throw new Error(context)
      const { lhs, rhs } = parsed
      const shouldBe = m.rule === 'pot-mal-statt-plus' ? Math.abs(m.right) : m.right
      const rightEq = parseLatexEquation(`${m.wrongLatex.split(' = ')[0]} = ${shouldBe === 1 ? panel.nameLatex : `${panel.nameLatex}^{${shouldBe}}`}`)
      if (!rightEq.ok || !rightEq.lhs) throw new Error(context)
      for (const env of ENVS) {
        const [l, r, ok] = [evaluate(lhs, env), evaluate(rhs, env), evaluate(rightEq.rhs, env)]
        expect(Math.abs(l - ok), context).toBeLessThanOrEqual(1e-9 * Math.max(1, Math.abs(l)))
        expect(Math.abs(l - r), context).toBeGreaterThan(1e-9 * Math.max(1, Math.abs(l)))
      }
      expect(m.text, context).toContain(m.wrongLatex)
      for (const f of [...m.text.matchAll(/\$([^$]+)\$/g)].map((x) => x[1])) expect(latexProblem(f, { checkUgly: false }), f).toBeNull()
    }
  })

  // Fund der unabhängigen Prüfung: Bei mehreren negativen Hochzahlen nannte der Text nur die erste, die falsche Zahl übersieht aber
  // jedes Minus (Stufe 1, Nummer 20: 10^6 · 10^-4 / 10^-1, falsch 6 + 4 − 1 = 9)
  it('„Minus übersehen“ nennt jede Potenz mit negativer Hochzahl, die falsche Zahl übersieht jedes Minus', () => {
    const minus = withFigure.filter((t) => t.fig.mistake?.rule === 'pot-minus-uebersehen')
    expect(minus.some((t) => fig2moved(t.fig).length >= 2)).toBe(true)
    for (const { task, fig } of minus) {
      const m = fig.mistake!
      const panel = fig.panels.find((p) => p.key === m.key)!
      const moved = fig2moved(fig)
      for (const g of moved) expect(m.text, task.latex).toContain(`$${g.latex}$`)
      if (moved.length >= 2) expect(m.text, task.latex).toContain('aller Potenzen mit negativer Hochzahl')
      // jedes Minus übersehen: die Kästchen jeder Gruppe zählen auf der Seite, auf der die Potenz steht
      const sideOf = (g: { moved: boolean }, upper: boolean) => (g.moved ? !upper : upper)
      const written = [...panel.top.map((g) => [g, sideOf(g, true)] as const), ...panel.bottom.map((g) => [g, sideOf(g, false)] as const)]
      expect(written.reduce((s, [g, up]) => s + (up ? g.count : -g.count), 0), task.latex).toBe(m.wrong)
    }
    function fig2moved(f: FactorFigure) {
      const p = f.panels.find((q) => q.key === f.mistake!.key)!
      return [...p.top, ...p.bottom].filter((g) => g.moved)
    }
  })

  it('Lernkarten: „Potenzen mit gleicher Basis“ zeigt „Hochzahlen malgenommen“, „Negative Hochzahl“ Kästchen auf der anderen Seite', () => {
    const figuresOf = (id: string) =>
      POWER_CARD_LIST.find((c) => c.id === id)!.examples.map((e) => {
        const pot = (e as { pot: { level: 1 | 2 | 3 | 4 | 5; family: PowerTask['family']; seed: number } }).pot
        return planPowerTask({ level: pot.level, seed: blockSeed('potenzgesetze', pot.seed) }, undefined, pot.family).resultFactors
      })
    expect(figuresOf('pot-gleiche-basis').some((f) => f?.mistake?.rule === 'pot-mal-statt-plus')).toBe(true)
    expect(figuresOf('pot-negativ').some((f) => f?.panels.some((p) => [...p.top, ...p.bottom].some((g) => g.moved)))).toBe(true)
    for (const id of ['pot-gleiche-basis', 'pot-klammer', 'pot-negativ', 'pot-zahlen']) expect(figuresOf(id).every((f) => f !== undefined), id).toBe(true)
  })
})
