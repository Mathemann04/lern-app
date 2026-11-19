import { describe, expect, it } from 'vitest'
import { LOG_CARD_LIST } from '../explain/logCards.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseLatexEquation } from '../parse/latex.ts'
import { createRng } from '../random/rng.ts'
import { rat } from '../rational.ts'
import { seedBlock } from '../tasks/taskNumber.ts'
import { nextTermSeed } from '../tasks/termPick.ts'
import { formOfLatex, varietyStats } from '../tasks/variety.ts'
import { LOG_ERROR_RULES } from './errorRules.ts'
import { checkLogAnswer } from './free.ts'
import { LOG_STEP_CARDS, findLogTaskWithError, planLogTask, prepareLogFree } from './logEngine.ts'
import { solveLog } from './solve.ts'
import { type LogTask, TARGET, buildLogTaskFrom } from './tasks.ts'
import { AE, afrac, anum, apow, aprod, aroot, avar, llog, lsum, tExpr, tLatex, term, valueOf } from './term.ts'
import { lvEquals, lvRational } from './value.ts'

// Logarithmengesetze (M13 Schritt 5c-3a): Jede Aufgabe wird unabhängig von der exakten Rechnung (value.ts) mit expr/evaluate.ts
// nachgerechnet, an Stellen mit positiven Buchstaben.

const LEVELS = [1, 2, 3, 4, 5] as const
const PER_LEVEL = 200

const ENVS = [0, 1, 2].map((i) => {
  const env: Record<string, number> = {}
  // 13 Buchstaben, je Stelle alle verschieden und nie 1 (ln 1 = 0 machte Fehler unsichtbar)
  'abpqrstuvwxyz'.split('').forEach((l, j) => (env[l] = 0.43 + ((i * 7 + j * 3) % 17) * 0.13))
  return env
})

function same(a: Expr, b: Expr): boolean {
  return ENVS.every((env) => {
    const u = evaluate(a, env)
    const v = evaluate(b, env)
    return Number.isFinite(u) && Number.isFinite(v) && Math.abs(u - v) <= 1e-9 * Math.max(1, Math.abs(u), Math.abs(v))
  })
}

const tasks = new Map<number, LogTask[]>(LEVELS.map((level) => [level, Array.from({ length: PER_LEVEL }, (_, i) => buildLogTaskFrom(level, i + 1))]))
const all = [...tasks.values()].flat()

describe('Logarithmengesetze: Grundlagen', () => {
  it('rechnet exakt: Logarithmen von Zahlen, ln e, lg und Brüche aus Logarithmen', () => {
    const v = (l: Parameters<typeof valueOf>[0]) => lvRational(valueOf(l)!)
    expect(v(llog(2, anum(32)))).toEqual(rat(5))
    expect(v(llog(10, anum(rat(1, 1000), true)))).toEqual(rat(-3))
    expect(v(llog(4, anum(8)))).toEqual(rat(3, 2))
    expect(v(llog('e', aroot(3, apow(AE, 2))))).toEqual(rat(2, 3))
    expect(v(llog(10, anum(2)))).toBeNull()
    // lg 2 + lg 5 = 1 (Basis 10 = 2 · 5)
    expect(lvRational(valueOf(lsum([term(1, llog(10, anum(2))), term(1, llog(10, anum(5)))]))!)).toEqual(rat(1))
    // ln(x y) und ln x + ln y sind gleich, ln x · ln y nicht
    const prod = valueOf(llog('e', aprod([avar('x'), avar('y')])))!
    expect(lvEquals(prod, valueOf(lsum([term(1, llog('e', avar('x'))), term(1, llog('e', avar('y')))]))!)).toBe(true)
    expect(lvEquals(prod, valueOf({ k: 'lmul', fs: [llog('e', avar('x')), llog('e', avar('y'))] })!)).toBe(false)
  })

  it('zerlegt ein Beispiel wie im Skript: log₂(8x³ / √y) = 3 + 3 log₂ x − ½ log₂ y', () => {
    const root = llog(2, afrac(aprod([anum(8), apow(avar('x'), 3)]), aroot(2, avar('y'))))
    const solution = solveLog(root, 'zerlegen')
    expect(solution.steps.map((s) => s.kind)).toEqual(['zerlegen', 'vorziehen', 'zahlen'])
    expect(solution.steps[0].correct).toBe('\\log_{2} 8 + \\log_{2} x^{3} - \\log_{2}\\sqrt{y}')
    expect(tLatex(solution.result)).toBe('3 + 3 \\log_{2} x - \\frac{1}{2} \\log_{2} y')
    expect(solution.steps[0].wrongs.map((w) => w.rule)).toEqual(['log-zer-mal', 'log-zer-bruch', 'log-zer-plus'])
  })

  it('fasst zu einem Logarithmus zusammen: 2 ln x − 3 ln y + 1 = ln(e x² / y³)', () => {
    const root = lsum([term(2, llog('e', avar('x'))), term(-3, llog('e', avar('y'))), term(1, { k: 'rat', v: rat(1) })])
    const solution = solveLog(root, 'zusammen')
    expect(solution.steps.map((s) => s.kind)).toEqual(['alslog', 'hineinziehen', 'zusammenfassen'])
    expect(tLatex(solution.result)).toBe('\\ln\\frac{e x^{2}}{y^{3}}')
  })
})

describe.each(LEVELS)('Logarithmengesetze: Stufe %i', (level) => {
  const list = tasks.get(level)!

  it('Ergebnis und jeder Zwischenstand haben den Wert der Aufgabe (exakt und mit Zahlen)', () => {
    for (const t of list) {
      const result = tExpr(t.solution.result)
      expect(same(tExpr(t.root), result), t.latex).toBe(true)
      expect(lvEquals(valueOf(t.root)!, valueOf(t.solution.result)!), t.latex).toBe(true)
      for (const step of t.solution.steps) expect(same(tExpr(step.whole), result), `${t.latex}: ${step.id}`).toBe(true)
    }
  })

  it('keine falsche Antwort ist gleichwertig zur richtigen; je Schritt mindestens drei Antworten, keine doppelt', () => {
    for (const t of list) {
      const result = tExpr(t.solution.result)
      const seen: Expr[] = []
      for (const step of t.solution.steps) {
        expect(step.wrongs.length, `${t.latex}: ${step.id}`).toBeGreaterThanOrEqual(2)
        const latexes = [step.correct, ...step.wrongs.map((w) => w.latex)]
        expect(new Set(latexes).size, `${t.latex}: ${step.id}`).toBe(latexes.length)
        for (const w of step.wrongs) {
          const e = tExpr(w.whole)
          expect(same(e, result), `${t.latex}: ${step.id} ${w.rule} ${w.latex}`).toBe(false)
          // jeder falsche Wert gehört zu genau einem Fehler (sonst nennte der freie Modus einen anderen)
          expect(seen.some((x) => same(x, e)), `${t.latex}: ${w.rule} doppelt`).toBe(false)
          seen.push(e)
        }
      }
    }
  })

  it('setzt jede Formel lesbar, das Ergebnis in der verlangten Form', () => {
    for (const [i, t] of list.slice(0, 80).entries()) {
      const plan = planLogTask({ level, seed: 84_000_000 + i + 1 })
      expect(plan.functionLatex).toBe(t.latex)
      for (const latex of [plan.functionLatex, plan.resultLatex, ...plan.steps.flatMap((s) => [...(s.established as string[]), ...s.choices.map((c) => c.content.slice(1, -1))])]) {
        expect(latexProblem(latex, { checkUgly: false }), latex).toBeNull()
      }
      expect(checkLogAnswer(t, tLatex(t.solution.result)).kind, `${t.latex} = ${tLatex(t.solution.result)}`).toBe('correct')
    }
  })

  it(`bringt Abwechslung: unter ${PER_LEVEL} Aufgaben mindestens 100 Formen, keine öfter als 3 %`, () => {
    const stats = varietyStats(list.map((t) => formOfLatex(t.latex)))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })

  it('freier Modus: das Ergebnis ist richtig, falsche Antworten (weitergerechnet) sind falsch und benannt', () => {
    for (const t of list.slice(0, 100)) {
      expect(checkLogAnswer(t, tLatex(t.solution.result)).kind, t.latex).toBe('correct')
      for (const step of t.solution.steps) {
        for (const w of step.wrongs) {
          const verdict = checkLogAnswer(t, tLatex(w.whole))
          expect(verdict.kind, `${t.latex}: ${w.latex}`).toBe('wrong')
          expect(verdict.error?.id, `${t.latex}: ${w.latex}`).toBe(w.rule)
        }
        // ein Zwischenstand ist richtig gerechnet, aber noch nicht fertig (außer er ist schon das Ergebnis)
        if (tLatex(step.whole) !== tLatex(t.solution.result)) expect(checkLogAnswer(t, tLatex(step.whole)).kind, `${t.latex}: ${tLatex(step.whole)}`).toBe('unfinished')
      }
    }
  })
})

describe('Logarithmengesetze: typische Fehler', () => {
  it('jeder Fehler kommt in den Aufgaben vor', () => {
    const used = new Set(all.flatMap((t) => t.solution.steps.flatMap((s) => s.wrongs.map((w) => w.rule))))
    expect(LOG_ERROR_RULES.map((r) => r.id).filter((id) => !used.has(id))).toEqual([])
  })

  it('jedes Beispiel aus dem Katalog ist wirklich falsch, und der Fehler passt zu seinem Schritt', () => {
    for (const rule of LOG_ERROR_RULES) {
      const parsed = parseLatexEquation(rule.wrongFormula)
      if (!parsed.ok || !parsed.lhs) throw new Error(`${rule.id}: ${rule.wrongFormula}`)
      const { lhs, rhs } = parsed
      expect(ENVS.some((env) => Math.abs(evaluate(lhs, env) - evaluate(rhs, env)) > 1e-6), rule.id).toBe(true)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
      expect(rule.why.detailed.length, rule.id).toBeGreaterThan(40)
    }
    for (const t of all) for (const s of t.solution.steps) for (const w of s.wrongs) expect(LOG_ERROR_RULES.find((r) => r.id === w.rule)!.step, `${w.rule} in ${s.kind}`).toBe(s.kind)
  })

  it('erkennt im freien Modus typische Fehler und unfertige Ergebnisse', () => {
    const root = llog(2, afrac(aprod([anum(8), apow(avar('x'), 3)]), aroot(2, avar('y'))))
    const t: LogTask = { level: 2, family: 'zerlegen', root, latex: tLatex(root), solution: solveLog(root, 'zerlegen'), letters: ['x', 'y'], target: 'summe', base: 2 }
    expect(checkLogAnswer(t, '3+3\\log_{2}(x)-\\frac{1}{2}\\log_{2}(y)').kind).toBe('correct')
    expect(checkLogAnswer(t, '3\\log_{2}(x)+3-\\frac{\\log_{2}(y)}{2}').kind).toBe('correct')
    expect(checkLogAnswer(t, '\\log_{2}8+3\\log_{2}(x)-\\frac{1}{2}\\log_{2}(y)').kind).toBe('unfinished')
    expect(checkLogAnswer(t, '3+\\log_{2}(x^3)-\\frac{1}{2}\\log_{2}(y)').kind).toBe('unfinished')
    expect(checkLogAnswer(t, '3+\\frac{3\\ln x}{\\ln 2}-\\frac{1}{2}\\log_{2}(y)').kind).toBe('unfinished')
    expect(checkLogAnswer(t, '3+3\\log_{2}(x)-2\\log_{2}(y)').error?.id).toBe('log-pot-wurzel')
    expect(checkLogAnswer(t, '4+3\\log_{2}(x)-\\frac{1}{2}\\log_{2}(y)').error?.id).toBe('log-wert-teilen')
    expect(checkLogAnswer(t, '3+3\\log_{2}(z)').kind).toBe('unreadable')
    const sum = lsum([term(2, llog('e', avar('x'))), term(-1, llog('e', avar('y')))])
    const u: LogTask = { level: 3, family: 'zusammen', root: sum, latex: tLatex(sum), solution: solveLog(sum, 'zusammen'), letters: ['x', 'y'], target: 'einlog', base: 'e' }
    expect(checkLogAnswer(u, '\\ln\\frac{x^2}{y}').kind).toBe('correct')
    expect(checkLogAnswer(u, '\\ln(x^2)-\\ln(y)').kind).toBe('unfinished')
    expect(checkLogAnswer(u, '\\ln(x^2y)').error?.id).toBe('log-zus-minus')
    expect(checkLogAnswer(u, '\\ln(2x)-\\ln y').error?.id).toBe('log-hin-faktor')
  })
})

describe('Logarithmengesetze: Lernkarten und Oberfläche', () => {
  it('jeder Fehler steht auf genau einer Karte, und jede Karte gehört zu einem Schritt', () => {
    for (const rule of LOG_ERROR_RULES) expect(LOG_CARD_LIST.filter((c) => c.errors.includes(rule.id)).length, rule.id).toBe(1)
    for (const card of LOG_CARD_LIST) expect(Object.values(LOG_STEP_CARDS), card.id).toContain(card.id)
    // die Fehler einer Karte gehören zu den Schritten dieser Karte
    for (const card of LOG_CARD_LIST) for (const id of card.errors) expect(LOG_STEP_CARDS[LOG_ERROR_RULES.find((r) => r.id === id)!.step], id).toBe(card.id)
  })

  it('zeigt auf jeder Karte Beispiele, in denen die Regel der Karte vorkommt', () => {
    for (const card of LOG_CARD_LIST) {
      for (const e of card.examples) {
        if (!('logs' in e)) throw new Error(card.id)
        const plan = planLogTask({ level: e.logs.level, seed: 84_000_000 + e.logs.seed }, undefined, e.logs.family)
        expect(plan.steps.some((s) => s.cards.includes(card.id)), `${card.id}: ${plan.functionLatex}`).toBe(true)
      }
    }
  })

  it('findet zu jedem Fehler eine Aufgabe zum gezielten Üben', () => {
    const rng = createRng('logarithmengesetze-fokus')
    for (const rule of LOG_ERROR_RULES) {
      const ref = findLogTaskWithError(rule.id, [...LEVELS], rng)
      expect(ref, rule.id).not.toBeNull()
      expect(seedBlock(ref!.seed)?.block).toBe('logarithmengesetze')
    }
  })

  it('zieht Logarithmengesetze allein oder etwa so oft wie einen der angekreuzten Bausteine', () => {
    const only = new Set(['logarithmengesetze'])
    for (const level of LEVELS) expect(seedBlock(nextTermSeed(level, only))?.block).toBe('logarithmengesetze')
    const draw = createRng('logarithmengesetze-mischung')
    const random = () => draw.next()
    const mixed = new Set(['logarithmengesetze', 'potenzgesetze'])
    const draws = Array.from({ length: 300 }, () => nextTermSeed(2, mixed, random))
    const share = draws.filter((s) => seedBlock(s)?.block === 'logarithmengesetze').length / draws.length
    expect(share).toBeGreaterThan(0.35)
    expect(share).toBeLessThan(0.65)
  })

  it('freier Modus: Tastatur mit ln, lg und log_a, wenn das Ergebnis Logarithmen hat', () => {
    for (const level of LEVELS) {
      const ref = { level, seed: 84_000_001 }
      const free = prepareLogFree(ref)
      const t = buildLogTaskFrom(level, 1)
      expect(free.keyboard.kind).toBe('fraction')
      if (free.keyboard.kind === 'fraction') expect(free.keyboard.logs).toBe(t.target === 'summe' || t.target === 'einlog' ? 'log' : t.target === 'potenz' ? 'exp' : undefined)
    }
    expect(planLogTask({ level: 3, seed: 84_000_001 }).note).toContain('positive Zahlen')
  })

  it('jede Familie hat ihr Ziel', () => {
    for (const t of all) expect(t.target).toBe(TARGET[t.family])
  })
})

describe('Logarithmengesetze: Funde der unabhängigen Prüfung (19.11.2026)', () => {
  const taskOf = (root: LogTask['root'], route: Parameters<typeof solveLog>[1], family: LogTask['family'], target: LogTask['target'], letters: string[], base: LogTask['base']): LogTask => ({ level: 3, family, root, latex: tLatex(root), solution: solveLog(root, route), letters, target, base })

  it('lg 0,001 = −2 heißt „nur die Nullen hinter dem Komma gezählt“, nicht „einen Faktor zu wenig“', () => {
    const root = lsum([term(1, llog(10, anum(rat(1, 1000), true))), term(1, llog(4, anum(8)))])
    const [first] = solveLog(root, 'werte').steps
    expect(first.wrongs.find((w) => w.latex === '-2')?.rule).toBe('log-wert-dezimal')
    expect(first.wrongs.map((w) => w.rule)).not.toContain('log-wert-verzaehlt')
  })

  it('freier Modus: Zahlen müssen ausgerechnet und gekürzt sein, gleiche Buchstaben zusammengefasst', () => {
    const sum = taskOf(llog(2, afrac(aprod([anum(8), apow(avar('x'), 3)]), aroot(2, avar('y')))), 'zerlegen', 'zerlegen', 'summe', ['x', 'y'], 2)
    expect(checkLogAnswer(sum, '\\frac{6}{2}+3\\log_{2}(x)-\\frac{1}{2}\\log_{2}(y)').kind).toBe('unfinished')
    expect(checkLogAnswer(sum, '\\sqrt{9}+3\\log_{2}(x)-\\frac{1}{2}\\log_{2}(y)').kind).toBe('unfinished')
    expect(checkLogAnswer(sum, '3+3\\log_{2}(x)-\\frac{2}{4}\\log_{2}(y)').kind).toBe('unfinished')
    expect(checkLogAnswer(sum, '3+\\frac{6\\log_{2}(x)}{2}-\\frac{\\log_{2}(y)}{2}').kind).toBe('unfinished')
    expect(checkLogAnswer(sum, '3+3\\log_{2}(x)-0{,}5\\log_{2}(y)').kind).toBe('correct')
    // e hoch ln: ⅟e · …
    const power = taskOf({ k: 'bpow', base: 'e', exp: lsum([term(2, llog('e', avar('x'))), term(-1, llog('e', avar('y'))), term(1, { k: 'rat', v: rat(1) })]) }, 'umkehr', 'umkehr', 'potenz', ['x', 'y'], 'e')
    expect(tLatex(power.solution.result)).toBe('\\frac{e x^{2}}{y}')
    expect(checkLogAnswer(power, '\\frac{ex^2}{y}').kind).toBe('correct')
    expect(checkLogAnswer(power, '\\frac{2ex^2}{2y}').kind).toBe('unfinished')
    expect(checkLogAnswer(power, 'ex^2y^{-1}').kind).toBe('unfinished')
    expect(checkLogAnswer(power, '\\frac{ex^3}{xy}').kind).toBe('unfinished')
    const one = taskOf(lsum([term(2, llog('e', avar('x'))), term(-1, llog('e', avar('y')))]), 'zusammen', 'zusammen', 'einlog', ['x', 'y'], 'e')
    expect(checkLogAnswer(one, '\\ln\\frac{x^3}{xy}').kind).toBe('unfinished')
    expect(checkLogAnswer(one, '\\ln(x^2y^{-1})').kind).toBe('unfinished')
    expect(checkLogAnswer(one, '\\ln\\frac{3x^2}{3y}').kind).toBe('unfinished')
    expect(checkLogAnswer(one, '\\ln\\frac{x^2}{y}').kind).toBe('correct')
    // die Aufgabe selbst ist noch nicht fertig
    expect(checkLogAnswer(one, one.latex)).toMatchObject({ kind: 'unfinished', title: 'Das ist noch die Aufgabe selbst.' })
  })

  it('freier Modus: ein negativer Bruch zählt mit dem Minus vorn, oben oder unten', () => {
    const t = taskOf(lsum([term(1, llog(10, anum(rat(1, 1000), true))), term(1, llog(4, anum(8)))]), 'werte', 'werte', 'zahl', [], null)
    expect(tLatex(t.solution.result)).toBe('-\\frac{3}{2}')
    for (const input of ['-\\frac{3}{2}', '\\frac{-3}{2}', '\\frac{3}{-2}', '-1{,}5']) expect(checkLogAnswer(t, input).kind, input).toBe('correct')
    expect(checkLogAnswer(t, '\\frac{-6}{4}').kind).toBe('unfinished')
  })

  it('„Potenz aufteilen“ nennt die Regel mit m und k (a und b sind Buchstaben der Aufgaben), die Aufgabe in eigener Zeile', () => {
    for (const s of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
      const plan = planLogTask({ level: 3, seed: 84_000_000 + s })
      for (const step of plan.steps.filter((x) => x.title === 'Potenz aufteilen')) {
        expect(step.question).toContain('^{m + k}')
        expect(step.question).not.toContain('^{a + b}')
        expect(step.question.split('\n').at(-1)).toMatch(/^\$.*\$$/)
      }
    }
  })
})
