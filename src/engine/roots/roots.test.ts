import { describe, expect, it } from 'vitest'
import { ROOT_CARD_LIST } from '../explain/rootCards.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseLatex, parseLatexEquation } from '../parse/latex.ts'
import { createRng } from '../random/rng.ts'
import { rat } from '../rational.ts'
import { seedBlock } from '../tasks/taskNumber.ts'
import { nextTermSeed } from '../tasks/termPick.ts'
import { formOfLatex, varietyStats } from '../tasks/variety.ts'
import { ROOT_ERROR_RULES } from './errorRules.ts'
import { checkRootAnswer, rootAnswerProblem } from './free.ts'
import { ROOT_STEP_CARDS, findRootTaskWithError, planRootTask, prepareRootFree } from './rootEngine.ts'
import { MAX_ROOT_INDEX, type RStep, anyRoot, maxRootIndex, solveRoot } from './solve.ts'
import { type AnyRootTask, type RootTask, buildRootTaskFrom, isProductTask } from './tasks.ts'
import { type Flat, flat, flatExpr, flatLatex, fnum, fparen, fpow, froot, powerForm, rootForm, valEquals, valueOf } from './term.ts'

// Wurzelgesetze (M13 Schritt 5c-2b): Jede Aufgabe wird unabhängig von der exakten Rechnung (term.ts) mit expr/evaluate.ts
// nachgerechnet, an Stellen mit positiven Buchstaben.

const LEVELS = [1, 2, 3, 4, 5] as const
const PER_LEVEL = 200

const ENVS = [0, 1, 2].map((i) => {
  const env: Record<string, number> = {}
  'abcpqrstuvwxyz'.split('').forEach((l, j) => (env[l] = 0.55 + ((i * 5 + j * 3) % 17) * 0.11))
  return env
})

function same(a: Expr, b: Expr): boolean {
  return ENVS.every((env) => {
    const u = evaluate(a, env)
    const v = evaluate(b, env)
    return Number.isFinite(u) && Number.isFinite(v) && (u === 0 || v === 0 ? u === v : Math.abs(u - v) <= 1e-9 * Math.max(Math.abs(u), Math.abs(v)))
  })
}

const tasks = new Map<number, AnyRootTask[]>(LEVELS.map((level) => [level, Array.from({ length: PER_LEVEL }, (_, i) => buildRootTaskFrom(level, i + 1))]))
const all = [...tasks.values()].flat()
// Schritte jeder Art von Aufgabe (Produkte und Summen, sums.test.ts prüft die Summen)
const stepsOf = (t: AnyRootTask): readonly RStep<unknown>[] => t.solution.steps

const taskOf = (root: Flat, route: 'potenz' | 'wurzel', target: 'potenz' | 'wurzel' | 'zahl', letters: string[] = []): RootTask => ({
  kind: 'produkt',
  level: 2,
  family: 'alspotenz',
  root,
  latex: flatLatex(root),
  route,
  target,
  solution: solveRoot(root, route, target),
  letters,
})

describe('Wurzelgesetze: Grundlagen', () => {
  it('schreibt die Endformen wie im Skript: Nenner ohne Wurzel, ganze Faktoren vor der Wurzel', () => {
    const v = (t: Flat) => flatLatex(rootForm(valueOf(t)))
    expect(v(flat([fnum(6)], [froot(2, [fnum(3)])]))).toBe('2\\sqrt{3}')
    expect(v(flat([froot(2, [fnum(72)])]))).toBe('6\\sqrt{2}')
    expect(v(flat([fpow('a', rat(7, 6))]))).toBe('a\\sqrt[6]{a}')
    expect(v(flat([fnum(1)], [froot(3, [fpow('x')])]))).toBe('\\frac{\\sqrt[3]{x^{2}}}{x}')
    expect(v(flat([froot(2, [fnum(2)]), froot(3, [fnum(3)])]))).toBe('\\sqrt[6]{72}')
    expect(flatLatex(powerForm(valueOf(flat([fpow('a', rat(-1, 2)), fpow('b', rat(2, 3))]))))).toBe('\\frac{b^{\\frac{2}{3}}}{a^{\\frac{1}{2}}}')
  })

  it('rechnet Beispiele exakt: Wurzelweg und Potenzweg', () => {
    const a = solveRoot(flat([froot(2, [fnum(8)]), froot(2, [fnum(6)])], [froot(2, [fnum(3)])]), 'wurzel', 'wurzel')
    expect(a.steps.map((s) => s.kind)).toEqual(['eine', 'ziehen'])
    expect(a.steps[0].correct).toBe('\\sqrt{16}')
    expect(flatLatex(a.result)).toBe('4')
    const b = solveRoot(flat([fnum(6)], [froot(2, [fnum(12)])]), 'wurzel', 'wurzel')
    expect(b.steps.map((s) => s.kind)).toEqual(['ziehen', 'erweitern', 'kuerzen'])
    expect(flatLatex(b.result)).toBe('\\sqrt{3}')
    const c = solveRoot(flat([fnum(2)], [froot(3, [fnum(4)])]), 'wurzel', 'wurzel')
    expect(c.steps[0].detail).toBe('\\sqrt[3]{2}')
    expect(c.steps[0].wrongs.map((w) => w.rule)).toContain('wg-erw-wieq')
    expect(flatLatex(c.result)).toBe('\\sqrt[3]{2}')
    const d = solveRoot(flat([froot(2, [fpow('a'), froot(2, [fpow('a')])])], [froot(4, [fpow('a')])]), 'potenz', 'potenz')
    expect(d.steps.map((s) => s.kind)).toEqual(['potenz', 'zusammenfassen', 'potenz', 'zusammenfassen'])
    expect(flatLatex(d.result)).toBe('a^{\\frac{1}{2}}')
    const e = solveRoot(flat([fpow(8, rat(2, 3)), fpow(9, rat(-1, 2))], [fpow(16, rat(3, 4))]), 'potenz', 'zahl')
    expect(e.steps.map((s) => s.kind)).toEqual(['basis', 'zusammenfassen', 'ergebnis'])
    expect(flatLatex(e.result)).toBe('\\frac{1}{6}')
    const f = solveRoot(flat([fparen([froot(3, [fpow('a', 2), fpow('b')])], [], 6)], [fpow('a', 3)]), 'potenz', 'potenz')
    expect(f.steps.map((s) => s.kind)).toEqual(['potenz', 'klammer', 'zusammenfassen'])
    expect(flatLatex(f.result)).toBe('ab^{2}')
  })
})

describe.each(LEVELS)('Wurzelgesetze: Stufe %i', (level) => {
  const everything = tasks.get(level)!
  // Produkte und Brüche (5c-2b-1); Summen mit Wurzeln prüft sums.test.ts
  const list = everything.filter(isProductTask)

  it('Ergebnis und jeder Zwischenstand haben den Wert der Aufgabe (Gegenprobe mit Zahlen)', () => {
    for (const t of list) {
      const result = flatExpr(t.solution.result)
      expect(same(flatExpr(t.root), result), t.latex).toBe(true)
      for (const step of t.solution.steps) expect(same(flatExpr(step.whole), result), `${t.latex}: ${step.id}`).toBe(true)
    }
  })

  it('keine falsche Antwort ist gleichwertig zur richtigen; je Schritt mindestens drei Antworten, keine doppelt', () => {
    for (const t of list) {
      const result = flatExpr(t.solution.result)
      for (const step of t.solution.steps) {
        expect(step.wrongs.length, `${t.latex}: ${step.id}`).toBeGreaterThanOrEqual(2)
        const latexes = [step.correct, ...step.wrongs.map((w) => w.latex)]
        expect(new Set(latexes).size, `${t.latex}: ${step.id}`).toBe(latexes.length)
        for (const w of step.wrongs) expect(same(flatExpr(w.whole), result), `${t.latex}: ${step.id} ${w.rule} ${w.latex}`).toBe(false)
      }
    }
  })

  it('Ergebnis in der verlangten Form: als Potenz ohne Wurzel, sonst höchstens eine Wurzel und keine im Nenner', () => {
    for (const t of list) {
      const result = t.solution.result
      const latex = flatLatex(result)
      expect(latex, t.latex).not.toMatch(/\^\{-/)
      if (t.target === 'potenz') expect(anyRoot(result), t.latex).toBe(false)
      else {
        expect(result.bot.some((f) => f.kind === 'root'), t.latex).toBe(false)
        expect((latex.match(/\\sqrt/g) ?? []).length, t.latex).toBeLessThanOrEqual(1)
        expect(latex, t.latex).not.toMatch(/\^\{\\frac/)
        expect(latex).toBe(flatLatex(rootForm(valueOf(result))))
      }
      if (t.target === 'zahl') expect(anyRoot(result)).toBe(false)
      expect(valEquals(valueOf(result), valueOf(t.root)), t.latex).toBe(true)
    }
  })

  it('setzt jede Formel lesbar', () => {
    for (const [i, t] of everything.slice(0, 80).entries()) {
      const plan = planRootTask({ level, seed: 83_000_000 + i + 1 })
      expect(plan.functionLatex).toBe(t.latex)
      for (const latex of [plan.functionLatex, plan.resultLatex, ...plan.steps.flatMap((s) => [...(s.established as string[]), ...s.choices.map((c) => c.content.slice(1, -1))])]) {
        expect(latexProblem(latex, { checkUgly: false }), latex).toBeNull()
      }
    }
  })

  it(`bringt Abwechslung: unter ${PER_LEVEL} Aufgaben mindestens 100 Formen, keine öfter als 3 %`, () => {
    const stats = varietyStats(everything.map((t) => formOfLatex(t.latex)))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })

  it('freier Modus: das Ergebnis ist richtig, falsche Antworten sind falsch und mit demselben Fehler benannt wie geführt', () => {
    for (const t of list.slice(0, 100)) {
      expect(checkRootAnswer(t, flatLatex(t.solution.result)).kind, t.latex).toBe('correct')
      for (const step of t.solution.steps) {
        for (const w of step.wrongs) {
          const verdict = checkRootAnswer(t, w.latex)
          expect(verdict.kind, `${t.latex}: ${w.latex}`).toBe('wrong')
          expect(verdict.error?.id, `${t.latex}: ${w.latex}`).toBe(w.rule)
        }
      }
    }
  })

  it('freier Modus: jeder Zwischenstand ist richtig gerechnet, aber noch nicht fertig; kein Schritt ändert nur die Schreibweise', () => {
    for (const t of list) {
      let before = t.latex
      for (const step of t.solution.steps) {
        expect(step.correct.replace(/ \\cdot /g, ''), `${t.latex}: ${step.id}`).not.toBe(before.replace(/ \\cdot /g, ''))
        if (step.correct !== flatLatex(t.solution.result)) expect(checkRootAnswer(t, step.correct).kind, `${t.latex}: ${step.id} ${step.correct}`).toBe('unfinished')
        before = step.correct
      }
    }
  })

  it(`keine Wurzel mit einem Wurzelexponenten über ${MAX_ROOT_INDEX}; ein Minus der Hochzahl als Fehler nur, wo eins dasteht`, () => {
    for (const t of list) {
      for (const step of t.solution.steps) {
        for (const latex of [step.correct, ...step.wrongs.map((w) => w.latex)]) expect(maxRootIndex(latex), `${t.latex}: ${latex}`).toBeLessThanOrEqual(MAX_ROOT_INDEX)
        if (step.wrongs.some((w) => w.rule.startsWith('wg-erg-negativ'))) expect(step.before, `${t.latex}: ${step.id}`).toMatch(/\^\{-/)
      }
    }
  })
})

describe('Wurzelgesetze: typische Fehler', () => {
  it('jeder Fehler kommt in den Aufgaben vor und gehört zu seinem Schritt', () => {
    const used = new Set(all.flatMap((t) => stepsOf(t).flatMap((s) => s.wrongs.map((w) => w.rule))))
    expect(ROOT_ERROR_RULES.map((r) => r.id).filter((id) => !used.has(id))).toEqual([])
    for (const t of all) for (const s of stepsOf(t)) for (const w of s.wrongs) expect(ROOT_ERROR_RULES.find((r) => r.id === w.rule)?.step, `${w.rule} in ${s.kind}`).toBe(s.kind)
  })

  it('jedes Beispiel aus dem Katalog ist wirklich falsch, lesbar und erklärt', () => {
    for (const rule of ROOT_ERROR_RULES) {
      const parsed = parseLatexEquation(rule.wrongFormula)
      if (!parsed.ok || !parsed.lhs) throw new Error(`${rule.id}: ${rule.wrongFormula}`)
      const { lhs, rhs } = parsed
      expect(ENVS.some((env) => Math.abs(evaluate(lhs, env) - evaluate(rhs, env)) > 1e-6), rule.id).toBe(true)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
      expect(rule.why.detailed.length, rule.id).toBeGreaterThan(40)
    }
  })

  it('erkennt im freien Modus typische Fehler und unfertige Ergebnisse', () => {
    const t = taskOf(flat([fnum(6)], [froot(2, [fnum(12)])]), 'wurzel', 'wurzel')
    expect(checkRootAnswer(t, '\\sqrt{3}').kind).toBe('correct')
    expect(checkRootAnswer(t, '\\frac{3}{\\sqrt{3}}').kind).toBe('unfinished')
    expect(checkRootAnswer(t, '\\frac{6\\sqrt{3}}{6}').kind).toBe('unfinished')
    expect(checkRootAnswer(t, '\\frac{\\sqrt{12}}{2}').kind).toBe('unfinished')
    expect(checkRootAnswer(t, '3^{\\frac{1}{2}}').kind).toBe('unfinished')
    expect(checkRootAnswer(t, '\\frac{6}{4\\sqrt{3}}').error?.id).toBe('wg-teil-quadrat')
    const u = taskOf(flat([froot(2, [fpow('a')]), froot(3, [fpow('a', 2)])]), 'potenz', 'potenz', ['a'])
    expect(checkRootAnswer(u, 'a^{\\frac{7}{6}}').kind).toBe('correct')
    expect(checkRootAnswer(u, 'a\\sqrt[6]{a}').kind).toBe('unfinished')
    expect(checkRootAnswer(u, 'a^{\\frac{1}{2}}a^{\\frac{2}{3}}').kind).toBe('unfinished')
    expect(checkRootAnswer(u, 'a^{\\frac{3}{5}}').error?.id).toBe('wg-zus-bruch')
    expect(checkRootAnswer(u, 'b^{\\frac{7}{6}}').kind).toBe('unreadable')
    // Funde der unabhängigen Prüfung (19.11.2026): ungekürzte Hochzahlen und Zahlen unter der Wurzel sind noch nicht fertig
    expect(checkRootAnswer(u, 'a^{\\frac{14}{12}}').kind).toBe('unfinished')
    expect(checkRootAnswer(u, 'a^{1+\\frac{1}{6}}').kind).toBe('unfinished')
    expect(checkRootAnswer(u, 'a^{7/6}').kind).toBe('correct')
    const z = taskOf(flat([froot(2, [fnum(2)]), froot(2, [fnum(3)])]), 'wurzel', 'wurzel')
    expect(checkRootAnswer(z, '\\sqrt{6}').kind).toBe('correct')
    expect(checkRootAnswer(z, '\\sqrt{2\\cdot 3}').kind).toBe('unfinished')
    const w = taskOf(flat([froot(2, [fpow('a')]), froot(3, [fpow('a')])]), 'potenz', 'wurzel', ['a'])
    expect(checkRootAnswer(w, '\\sqrt[6]{a^{5}}').kind).toBe('correct')
    expect(checkRootAnswer(w, 'a^{\\frac{5}{6}}').kind).toBe('unfinished')
    expect(checkRootAnswer(w, '\\sqrt[12]{a^{10}}').kind).toBe('unfinished')
    expect(checkRootAnswer(w, 'a^{\\frac{6}{6}}\\sqrt[6]{a^{-1}}').kind).toBe('unfinished')
  })

  it('zählt Wurzeln mit kürzbarem Wurzelexponenten und Brüche unter der Wurzel als unfertig', () => {
    const t = taskOf(flat([froot(2, [fnum(8)])], [froot(2, [fnum(6)])]), 'wurzel', 'wurzel')
    const problem = (latex: string) => {
      const p = parseLatex(latex)
      if (!p.ok) throw new Error(latex)
      return rootAnswerProblem(t, p.expr)
    }
    expect(problem('\\frac{2\\sqrt{3}}{3}')).toBeNull()
    expect(problem('\\sqrt{\\frac{4}{3}}')).toBe('bruchunter')
    expect(problem('\\frac{2}{\\sqrt{3}}')).toBe('nenner')
    expect(problem('\\sqrt[4]{4}')).toBe('index')
  })
})

describe('Wurzelgesetze: Lernkarten und Oberfläche', () => {
  it('jeder Fehler steht auf genau einer Karte, und jede Karte gehört zu einem Schritt', () => {
    for (const rule of ROOT_ERROR_RULES) expect(ROOT_CARD_LIST.filter((c) => c.errors.includes(rule.id)).length, rule.id).toBe(1)
    for (const card of ROOT_CARD_LIST) expect(Object.values(ROOT_STEP_CARDS), card.id).toContain(card.id)
    // die Fehler einer Karte kommen in den Schritten vor, die diese Karte zeigen
    for (const rule of ROOT_ERROR_RULES) expect(ROOT_CARD_LIST.find((c) => c.errors.includes(rule.id))!.id, rule.id).toBe(ROOT_STEP_CARDS[rule.step])
  })

  it('zeigt auf jeder Karte Beispiele, in denen die Regel der Karte vorkommt', () => {
    for (const card of ROOT_CARD_LIST) {
      for (const e of card.examples) {
        if (!('wg' in e)) throw new Error(card.id)
        const plan = planRootTask({ level: e.wg.level, seed: 83_000_000 + e.wg.seed }, undefined, e.wg.family)
        expect(plan.steps.some((s) => s.cards.includes(card.id)), `${card.id}: ${plan.functionLatex}`).toBe(true)
      }
    }
  })

  it('findet zu jedem Fehler eine Aufgabe zum gezielten Üben', () => {
    const rng = createRng('wurzelgesetze-fokus')
    for (const rule of ROOT_ERROR_RULES) {
      const ref = findRootTaskWithError(rule.id, [...LEVELS], rng)
      expect(ref, rule.id).not.toBeNull()
      expect(seedBlock(ref!.seed)?.block).toBe('wurzelgesetze')
    }
  })

  it('zieht Wurzelgesetze allein oder etwa so oft wie einen der angekreuzten Bausteine', () => {
    const only = new Set(['wurzelgesetze'])
    for (const level of LEVELS) expect(seedBlock(nextTermSeed(level, only))?.block).toBe('wurzelgesetze')
    const draw = createRng('wurzelgesetze-mischung')
    const random = () => draw.next()
    const mixed = new Set(['wurzelgesetze', 'potenzgesetze', 'zahlenbrueche', 'doppelbrueche'])
    const draws = Array.from({ length: 400 }, () => nextTermSeed(1, mixed, random))
    const share = (block: string) => draws.filter((s) => seedBlock(s)?.block === block).length / draws.length
    expect(share('wurzelgesetze')).toBeGreaterThan(0.15)
    expect(share('wurzelgesetze')).toBeLessThan(0.4)
    expect(share('potenzgesetze')).toBeGreaterThan(0.15)
    expect(draws.some((s) => seedBlock(s) === null)).toBe(true)
  })

  it('freier Modus: Tastatur mit den Buchstaben der Aufgabe, Quadratwurzel und n-ter Wurzel', () => {
    const s = tasks.get(3)!.findIndex(isProductTask) + 1
    const free = prepareRootFree({ level: 3, seed: 83_000_000 + s })
    expect(free.keyboard).toMatchObject({ kind: 'fraction', root: true, nthRoot: true })
    const plan = planRootTask({ level: 3, seed: 83_000_000 + s })
    expect(plan.note).toContain('positive Zahlen')
  })
})
