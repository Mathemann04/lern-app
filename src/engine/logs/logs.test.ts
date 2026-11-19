import { describe, expect, it } from 'vitest'
import { LOG_CARD_LIST } from '../explain/logCards.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseLatex, parseLatexEquation } from '../parse/latex.ts'
import { createRng } from '../random/rng.ts'
import { rat } from '../rational.ts'
import { seedBlock } from '../tasks/taskNumber.ts'
import { nextTermSeed } from '../tasks/termPick.ts'
import { formOfLatex, varietyStats } from '../tasks/variety.ts'
import { LOG_ERROR_RULES, logErrorRule } from './errorRules.ts'
import { checkLogAnswer } from './free.ts'
import { LOG_STEP_CARDS, findLogTaskWithError, planLogTask, prepareLogFree } from './logEngine.ts'
import { type LStep, approxOf, decompose, solveLog } from './solve.ts'
import { type LogTask, TARGET, buildLogTaskFrom, logTaskFamilies } from './tasks.ts'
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

// Abschätzen (5c-3b): Das Ergebnis ist ein Näherungswert, der genaue Wert ist der der Aufgabe
const numberOf = (e: Expr): number => evaluate(e, ENVS[0])
const exactOf = (t: LogTask): Expr => (t.target === 'naeherung' ? tExpr(t.root) : tExpr(t.solution.result))
const isApprox = (step: LStep): boolean => step.kind === 'einsetzen'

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
      const result = exactOf(t)
      if (t.target === 'naeherung') {
        // Näherung mit lg 2 ≈ 0,301 usw.: bis auf 0,002 der genaue Wert, höchstens drei Stellen nach dem Komma
        expect(Math.abs(numberOf(tExpr(t.solution.result)) - numberOf(result)), t.latex).toBeLessThan(0.002)
        expect(tLatex(t.solution.result), t.latex).toMatch(/^-?\d+(\{,\}\d{1,3})?$/)
      } else {
        expect(same(tExpr(t.root), result), t.latex).toBe(true)
        expect(lvEquals(valueOf(t.root)!, valueOf(t.solution.result)!), t.latex).toBe(true)
      }
      for (const step of t.solution.steps) {
        if (isApprox(step)) expect(Math.abs(numberOf(tExpr(step.whole)) - numberOf(result)), `${t.latex}: ${step.id}`).toBeLessThan(0.002)
        else expect(same(tExpr(step.whole), result), `${t.latex}: ${step.id}`).toBe(true)
      }
    }
  })

  it('Abschätzen: Die richtige Ungleichung enthält den Wert, keine falsche', () => {
    for (const t of list) {
      for (const step of t.solution.steps.filter((x) => x.interval)) {
        const v = numberOf(tExpr(t.root))
        const bounds = (latex: string) => latex.split('<').map((x) => x.trim())
        const inside = (latex: string) => {
          const [lo, , hi] = bounds(latex)
          const num = (x: string) => Number(x.replace('{,}', '.'))
          return num(lo) < v && v < num(hi)
        }
        expect(inside(step.correct), `${t.latex}: ${step.correct}`).toBe(true)
        expect(step.wrongs.length, t.latex).toBeGreaterThanOrEqual(2)
        for (const w of step.wrongs) expect(inside(w.latex), `${t.latex}: ${w.latex}`).toBe(false)
        // Vorzeichen deuten: Bei Zahlen unter 1 ist der Logarithmus negativ, und die falsche Antwort mit positivem Vorzeichen ist dabei
        if (v < 0) expect(step.wrongs.map((w) => w.rule), t.latex).toContain('log-sch-vorzeichen')
      }
    }
  })

  it('keine falsche Antwort ist gleichwertig zur richtigen; je Schritt mindestens drei Antworten, keine doppelt', () => {
    for (const t of list) {
      const result = exactOf(t)
      const seen: Expr[] = []
      for (const step of t.solution.steps) {
        expect(step.wrongs.length, `${t.latex}: ${step.id}`).toBeGreaterThanOrEqual(2)
        const latexes = [step.correct, ...step.wrongs.map((w) => w.latex)]
        expect(new Set(latexes).size, `${t.latex}: ${step.id}`).toBe(latexes.length)
        // Abschätzen: eigener Test oben
        if (step.interval) continue
        for (const w of step.wrongs) {
          const e = tExpr(w.whole)
          expect(same(e, result), `${t.latex}: ${step.id} ${w.rule} ${w.latex}`).toBe(false)
          if (t.target === 'naeherung') expect(Math.abs(numberOf(e) - numberOf(result)), `${t.latex}: ${w.latex}`).toBeGreaterThan(0.005)
          // jeder falsche Wert gehört zu genau einem Fehler (sonst nennte der freie Modus einen anderen); beim Einsetzen darf ein Wert
          // wie bei einem früheren Fehler herauskommen, dann nennt der freie Modus den früheren (Test unten)
          if (isApprox(step)) continue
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
      // beim Abschätzen nennt der freie Modus den ersten Fehler mit (fast) demselben Wert, genau oder mit den gegebenen Werten gerechnet
      const wrongs = t.solution.steps.filter((x) => !x.interval).flatMap((x) => x.wrongs)
      const candidates = (x: (typeof wrongs)[number]) => [numberOf(tExpr(x.whole)), approxOf(x.whole, t.base ?? 10)].filter((v): v is number => v !== null)
      const expected = (w: (typeof wrongs)[number]) => (t.target === 'naeherung' ? wrongs.find((x) => candidates(x).some((v) => Math.abs(v - numberOf(tExpr(w.whole))) <= 0.0015))!.rule : w.rule)
      for (const step of t.solution.steps) {
        if (step.interval) continue
        for (const w of step.wrongs) {
          const verdict = checkLogAnswer(t, tLatex(w.whole))
          expect(verdict.kind, `${t.latex}: ${w.latex}`).toBe('wrong')
          expect(verdict.error?.id, `${t.latex}: ${w.latex}`).toBe(expected(w))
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
    const value = (latex: string) => {
      const p = parseLatex(latex)
      if (!p.ok) throw new Error(latex)
      return evaluate(p.expr, ENVS[0])
    }
    for (const rule of LOG_ERROR_RULES) {
      // Abschätzen (5c-3b): Ungleichung, in der der Wert nicht liegt
      if (rule.wrongFormula.includes('<')) {
        const [lo, mid, hi] = rule.wrongFormula.split('<')
        const v = value(mid)
        expect(value(lo) < v && v < value(hi), rule.id).toBe(false)
        expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
        continue
      }
      // Einsetzen (5c-3b): „≈“ mit einem Wert, der nicht stimmt
      if (rule.wrongFormula.includes('\\approx')) {
        const [lhs, rhs] = rule.wrongFormula.split('\\approx')
        expect(Math.abs(value(lhs) - value(rhs)), rule.id).toBeGreaterThan(0.01)
        expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
        continue
      }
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

describe('Logarithmengesetze: Basiswechsel, vertauschte Basen und Abschätzen (M13 Schritt 5c-3b)', () => {
  it('vertauschte Basen wie im Plan: log₂ 9 · log₃ 8 = 6 über ln, Potenzen und Kürzen', () => {
    const root = { k: 'lmul', fs: [llog(2, anum(9)), llog(3, anum(8))] } as const
    const solution = solveLog(root, 'vertauscht', { target: 'e', units: [2, 3] })
    expect(solution.steps.map((s) => s.kind)).toEqual(['wechsel', 'zahlzerlegen', 'kuerzen'])
    expect(solution.steps[0].correct).toBe('\\frac{\\ln 9}{\\ln 2} \\cdot \\frac{\\ln 8}{\\ln 3}')
    expect(solution.steps[1].correct).toBe('\\frac{2 \\ln 3}{\\ln 2} \\cdot \\frac{3 \\ln 2}{\\ln 3}')
    expect(tLatex(solution.result)).toBe('6')
    // Basiswechsel falsch herum und ln a / ln b als ln(a/b) (Plan)
    expect(solution.steps[0].wrongs.map((w) => [w.rule, w.latex])).toEqual([
      ['log-bas-kehrwert', '\\frac{\\ln 2}{\\ln 9} \\cdot \\frac{\\ln 3}{\\ln 8}'],
      ['log-bas-bruch', '\\ln\\frac{9}{2} \\cdot \\ln\\frac{8}{3}'],
      ['log-bas-ln', '\\frac{9}{2} \\cdot \\frac{8}{3}'],
    ])
    expect(solution.steps[2].wrongs.map((w) => w.latex)).toContain('5')
  })

  it('Basiswechsel zur kleinsten Basis: log₄ x = ½ log₂ x, dann zu einem Logarithmus', () => {
    const root = lsum([term(1, llog(4, avar('x'))), term(3, llog(2, avar('y')))])
    const solution = solveLog(root, 'wechsel', { target: 2 })
    expect(solution.steps.map((s) => s.kind)).toEqual(['wechsel', 'hineinziehen', 'zusammenfassen'])
    expect(solution.steps[0].correct).toBe('\\frac{1}{2} \\log_{2} x + 3 \\log_{2} y')
    expect(solution.steps[0].wrongs.map((w) => w.rule)).toEqual(['log-bas-kehrwert', 'log-bas-bruch', 'log-bas-mal', 'log-bas-gleich'])
    expect(tLatex(solution.result)).toBe('\\log_{2}\\left(\\sqrt{x} y^{3}\\right)')
  })

  it('abschätzen wie im Plan: lg 12, lg 1,5 und lg 5 = 1 − lg 2, zuerst mit Zehnerpotenzen eingrenzen', () => {
    const run = (arg: ReturnType<typeof anum>) => solveLog(llog(10, arg), 'abschaetzen', { target: 10, units: [2, 3, 10] })
    const twelve = run(anum(12))
    expect(twelve.steps.map((s) => s.kind)).toEqual(['schaetzen', 'zahlzerlegen', 'einsetzen'])
    expect(twelve.steps[0].correct).toBe('1 < \\lg 12 < 2')
    expect(twelve.steps[1].correct).toBe('2 \\lg 2 + \\lg 3')
    expect(tLatex(twelve.result)).toBe('1{,}079')
    expect(run(anum(rat(3, 2), true)).steps[1].correct).toBe('\\lg 3 - \\lg 2')
    expect(run(anum(5)).steps[1].correct).toBe('1 - \\lg 2')
    expect(tLatex(run(anum(5)).result)).toBe('0{,}699')
    // Vorzeichen deuten: lg 0,6 ist negativ
    const small = run(anum(rat(6, 10), true))
    expect(small.steps[0].correct).toBe('-1 < \\lg 0{,}6 < 0')
    expect(small.steps[0].wrongs.find((w) => w.rule === 'log-sch-vorzeichen')?.latex).toBe('0 < \\lg 0{,}6 < 1')
    expect(small.steps[1].wrongs.find((w) => w.rule === 'log-zz-vorzeichen')?.latex).toBe('1 - \\lg 2 - \\lg 3')
    expect(tLatex(small.result)).toBe('-0{,}222')
  })

  it('zerlegt Zahlen in Bausteine: mit 10 und ohne 5 wird aus 5 der Bruch 10/2', () => {
    const parts = (v: ReturnType<typeof rat>, units: Parameters<typeof decompose>[1]) => decompose(anum(v), units)?.map((p) => [p.unit, Number(p.x.n) / Number(p.x.d)])
    expect(parts(rat(45), [2, 3, 10])).toEqual([
      [2, -1],
      [3, 2],
      [10, 1],
    ])
    expect(parts(rat(100), [2, 10])).toEqual([[10, 2]])
    expect(parts(rat(7), [2, 3, 10])).toBeUndefined()
    expect(parts(rat(1, 9), [2, 3])).toEqual([[3, -2]])
  })

  it('freier Modus beim Abschätzen: Kommazahl bis auf ±0,0015, Zerlegung noch nicht fertig, typische Fehler benannt', () => {
    const root = llog(10, anum(12))
    const t: LogTask = { level: 4, family: 'abschaetzen', root, latex: tLatex(root), solution: solveLog(root, 'abschaetzen', { target: 10, units: [2, 3, 10] }), letters: [], target: 'naeherung', base: 10 }
    for (const input of ['1{,}079', '1,079', '1{,}08', '1{,}0792']) expect(checkLogAnswer(t, input).kind, input).toBe('correct')
    expect(checkLogAnswer(t, '2\\lg 2+\\lg 3').kind).toBe('unfinished')
    expect(checkLogAnswer(t, '2\\cdot 0{,}301+0{,}477').kind).toBe('unfinished')
    expect(checkLogAnswer(t, '\\lg 12')).toMatchObject({ kind: 'unfinished', title: 'Das ist noch die Aufgabe selbst.' })
    expect(checkLogAnswer(t, '0{,}778').error?.id).toBe('log-zz-hochzahl')
    expect(checkLogAnswer(t, '1{,}255').error?.id).toBe('log-ein-tausch')
    expect(checkLogAnswer(t, '-1{,}079').title).toBe('Fast!')
    expect(prepareLogFree({ level: 4, seed: 84_000_001 }).keyboard).toBeDefined()
  })

  it('freier Modus bei vertauschten Basen: Zwischenstand mit Logarithmen ist noch nicht fertig', () => {
    const root = { k: 'lmul', fs: [llog(2, anum(9)), llog(3, anum(8))] } as const
    const t: LogTask = { level: 3, family: 'vertauscht', root, latex: tLatex(root), solution: solveLog(root, 'vertauscht', { target: 'e', units: [2, 3] }), letters: [], target: 'zahl', base: null }
    expect(checkLogAnswer(t, '6').kind).toBe('correct')
    expect(checkLogAnswer(t, '\\frac{2\\ln 3}{\\ln 2}\\cdot\\frac{3\\ln 2}{\\ln 3}')).toMatchObject({ kind: 'unfinished' })
    expect(checkLogAnswer(t, '12').error?.id).toBe('log-bas-ln')
    expect(checkLogAnswer(t, '\\frac{1}{6}').error?.id).toBe('log-bas-kehrwert')
  })

  it('jede neue Familie kommt in ihrer Stufe vor, mit Aufgabe, Hinweis und Tastatur', () => {
    expect(logTaskFamilies(3)).toEqual(expect.arrayContaining(['basiswechsel', 'vertauscht']))
    expect(logTaskFamilies(4)).toEqual(expect.arrayContaining(['abschaetzen', 'vertauschttief', 'basiswechseltief']))
    expect(logTaskFamilies(5)).toEqual(expect.arrayContaining(['abschaetzenprofi', 'vertauschtprofi', 'basiswechselprofi']))
    const families = new Set(all.map((t) => t.family))
    for (const f of ['basiswechsel', 'vertauscht', 'abschaetzen', 'vertauschttief', 'basiswechseltief', 'abschaetzenprofi', 'vertauschtprofi', 'basiswechselprofi']) expect(families, f).toContain(f)
    const estimate = all.find((t) => t.family === 'abschaetzen' && t.base === 10)!
    const plan = planLogTask({ level: 4, seed: 84_000_000 + (tasks.get(4)!.indexOf(estimate) + 1) })
    expect(plan.note).toContain('0{,}301')
    expect(plan.resultLatex).toContain('\\approx')
    const change = all.find((t) => t.family === 'basiswechsel')!
    const changePlan = planLogTask({ level: 3, seed: 84_000_000 + (tasks.get(3)!.indexOf(change) + 1) })
    expect(changePlan.instruction).toBe(`Schreibe als einen Logarithmus zur Basis $${change.base}$`)
  })
})

describe('Basiswechsel und Abschätzen: Funde der unabhängigen Prüfung (19.11.2026)', () => {
  const estimates = all.filter((t) => t.target === 'naeherung')
  const comma = (v: number) => v.toFixed(3).replace('.', '{,}')

  it('jede Abschätz-Aufgabe: Näherung höchstens 0,001 daneben, Taschenrechnerwert richtig, Zerlegung noch nicht fertig', () => {
    expect(estimates.length).toBeGreaterThan(30)
    for (const t of estimates) {
      const exact = numberOf(tExpr(t.root))
      expect(Math.abs(numberOf(tExpr(t.solution.result)) - exact), t.latex).toBeLessThanOrEqual(0.001)
      expect(checkLogAnswer(t, comma(exact)).kind, `${t.latex}: ${comma(exact)}`).toBe('correct')
      const split = t.solution.steps.find((x) => x.kind === 'zahlzerlegen')!
      expect(checkLogAnswer(t, tLatex(split.whole)).kind, `${t.latex}: ${split.correct}`).toBe('unfinished')
    }
    // ln 18³: 3 · 0,693 + 6 · 1,099 = 8,673 lag 0,0019 neben dem genauen Wert 8,671 (Stufe 4, Nummer 246); weitere Nummern
    for (const [level, family] of [[4, 'abschaetzen'], [5, 'abschaetzenprofi']] as const) {
      for (let seed = 201; seed <= 400; seed++) {
        const t = buildLogTaskFrom(level, seed, family)
        expect(Math.abs(numberOf(tExpr(t.solution.result)) - numberOf(tExpr(t.root))), t.latex).toBeLessThanOrEqual(0.001)
      }
    }
  })

  it('falsche Antworten, mit den gegebenen Werten gerechnet, nennt der freie Modus als Fehler', () => {
    for (const t of estimates) {
      for (const step of t.solution.steps.filter((x) => !x.interval)) {
        for (const w of step.wrongs) {
          const v = approxOf(w.whole, t.base ?? 10)
          if (v === null) continue
          const verdict = checkLogAnswer(t, comma(v))
          expect(verdict.kind, `${t.latex}: ${w.rule} ${comma(v)}`).toBe('wrong')
          expect(verdict.error, `${t.latex}: ${w.rule} ${comma(v)}`).toBeDefined()
        }
      }
    }
  })

  it('„Warum ist das falsch?“ verrät nicht die richtige Antwort des Schritts', () => {
    const fresh = all.filter((t) => /^(basiswechsel|vertauscht|abschaetzen)/.test(t.family))
    for (const t of fresh) {
      for (const step of t.solution.steps) {
        if (step.correct.length < 5) continue
        for (const w of step.wrongs) {
          const why = logErrorRule(w.rule).why
          expect(why.detailed.includes(step.correct) || why.short.includes(step.correct), `${t.latex}: ${w.rule} nennt ${step.correct}`).toBe(false)
        }
      }
    }
    // die gemeldeten Beispiele: lg 12 im Abschätzen und beim Zerlegen
    for (const id of ['log-sch-zahl', 'log-zz-hochzahl', 'log-sch-stelle', 'log-zz-faktor']) expect(logErrorRule(id).why.detailed, id).not.toMatch(/12|3\^\{2\} = 9|zweistellig/)
  })
})
