import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { formOfLatex } from '../tasks/variety.ts'
import { ROOT_CARD_LIST } from '../explain/rootCards.ts'
import { ROOT_ERROR_RULES } from './errorRules.ts'
import { checkRootAnswer, rootAnswerProblem } from './free.ts'
import { planRootTask, rootNote } from './rootEngine.ts'
import { solveSum } from './sumSolve.ts'
import { SUM_FAMILIES } from './sumTasks.ts'
import { type SExpr, negate, polyEq, sexprExpr, sexprLatex, sexprValue, sgroup, sletter, sroot, srootOf, sterm, sumValue, svalueEquals } from './sumTerm.ts'
import { type RootSumTask, buildRootTaskFrom, isSumTask, rootTaskFamilies } from './tasks.ts'

// Summen mit Wurzeln (M13 Schritt 5c-2b-2): Jede Aufgabe wird zweimal geprüft, exakt (sumTerm.ts: Glieder mit Bruch-Hochzahlen)
// und unabhängig davon mit Zahlen (expr/evaluate.ts) an Stellen mit positiven, verschiedenen Buchstaben.

const LEVELS = [3, 4, 5] as const
const PER_LEVEL = 400

const ENVS = [0, 1, 2].map((i) => {
  const env: Record<string, number> = {}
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

// Nummer und Aufgabe, nur Summen
const numbered = new Map<number, Array<{ s: number; t: RootSumTask }>>(
  LEVELS.map((level) => [
    level,
    Array.from({ length: PER_LEVEL }, (_, i) => ({ s: i + 1, t: buildRootTaskFrom(level, i + 1) })).flatMap(({ s, t }) => (isSumTask(t) ? [{ s, t }] : [])),
  ]),
)
const sums = new Map<number, RootSumTask[]>(LEVELS.map((level) => [level, numbered.get(level)!.map((x) => x.t)]))
const all = [...sums.values()].flat()

const sq = (n: number) => sterm(1, [srootOf(2, n)])
const solve = (e: SExpr) => solveSum(e)

describe('Summen mit Wurzeln: Beispiele', () => {
  it('fasst gleichartige Wurzeln nach dem Ziehen zusammen: √12 + √27 = 5√3', () => {
    const s = solve({ num: [sq(12), sq(27)], den: null })
    expect(s.steps.map((x) => x.kind)).toEqual(['ziehen', 'gleichartig'])
    expect(s.steps[0].correct).toBe('2\\sqrt{3} + 3\\sqrt{3}')
    expect(sexprLatex(s.result)).toBe('5\\sqrt{3}')
    expect(s.steps[1].wrongs.find((w) => w.rule === 'wg-sum-radikand')?.latex).toBe('5\\sqrt{6}')
  })

  it('rechnet binomische Formeln: (√3 + √2)² = 5 + 2√6, (√5 + 2)(√5 − 2) + √8 = 1 + 2√2', () => {
    const a = solve({ num: [sterm(1, [sgroup([sq(3), sq(2)], 2)])], den: null })
    expect(a.steps.map((x) => x.kind)).toEqual(['ausmultiplizieren', 'gleichartig'])
    expect(a.steps[0].correct).toBe('3 + 2\\sqrt{6} + 2')
    expect(sexprLatex(a.result)).toBe('5 + 2\\sqrt{6}')
    const rules = a.steps[0].wrongs.map((w) => w.rule)
    expect(rules).toEqual(expect.arrayContaining(['wg-bin-gemischt', 'wg-bin-zwei', 'wg-bin-plus']))
    const b = solve({ num: [sterm(1, [sgroup([sq(5), sterm(2)]), sgroup([sq(5), sterm(2, [], -1)])]), sq(8)], den: null })
    expect(b.steps[0].correct).toBe('5 - 4 + \\sqrt{8}')
    expect(sexprLatex(b.result)).toBe('1 + 2\\sqrt{2}')
  })

  it('macht den Nenner mit dem Gegenstück rational und kürzt jeden Summanden', () => {
    const a = solve({ num: [sterm(1)], den: [sq(5), negate(sq(3))] })
    expect(a.steps.map((x) => x.kind)).toEqual(['gegenstueck'])
    expect(sexprLatex(a.result)).toBe('\\frac{\\sqrt{5} + \\sqrt{3}}{2}')
    expect(a.steps[0].detail).toBe('\\sqrt{5} + \\sqrt{3}')
    expect(a.steps[0].wrongs.map((w) => w.latex)).toEqual(['\\frac{\\sqrt{5} - \\sqrt{3}}{2}', '\\frac{\\sqrt{5} + \\sqrt{3}}{8}', '\\frac{1}{2}'])
    const b = solve({ num: [sterm(6)], den: [sterm(3), sq(3)] })
    expect(b.steps.map((x) => x.kind)).toEqual(['gegenstueck', 'kuerzen'])
    expect(sexprLatex(b.result)).toBe('3 - \\sqrt{3}')
    const c = solve({ num: [sq(5), sq(3)], den: [sq(5), negate(sq(3))] })
    expect(c.steps.map((x) => x.kind)).toEqual(['gegenstueck', 'ausmultiplizieren', 'gleichartig', 'kuerzen'])
    expect(sexprLatex(c.result)).toBe('4 + \\sqrt{15}')
    // mit Buchstaben: der Nenner a - b ohne Wurzel
    const la = sterm(1, [srootOf(2, 1, [['a', 1]])])
    const lb = sterm(1, [srootOf(2, 1, [['b', 1]])])
    const d = solve({ num: [la, lb], den: [la, negate(lb)] })
    expect(sexprLatex(d.result)).toBe('\\frac{a + 2\\sqrt{ab} + b}{a - b}')
  })

  it('fasst eine Summe unter der Wurzel zusammen oder klammert aus, nie gliedweise', () => {
    const x2 = (c: number) => sterm(c, [sletter('x', 2)])
    const a = solve({ num: [sterm(1, [sroot(2, [x2(18), x2(32)])])], den: null })
    expect(a.steps.map((x) => x.kind)).toEqual(['ausklammern', 'ziehen'])
    expect(a.steps[0].correct).toBe('\\sqrt{50x^{2}}')
    expect(sexprLatex(a.result)).toBe('5x\\sqrt{2}')
    expect(a.steps[0].wrongs.map((w) => [w.rule, w.latex])).toContainEqual(['wg-aus-gliedweise', '3x\\sqrt{2} + 4x\\sqrt{2}'])
    const b = solve({ num: [sterm(1, [sroot(2, [sterm(4, [sletter('a', 2)]), sterm(4, [sletter('a', 2), sletter('b')])])])], den: null })
    expect(b.steps[0].correct).toBe('\\sqrt{4a^{2}\\left(1 + b\\right)}')
    expect(b.steps[0].detail).toBe('4a^{2}')
    expect(sexprLatex(b.result)).toBe('2a\\sqrt{1 + b}')
    expect(b.steps[0].wrongs.map((w) => w.rule)).toEqual(['wg-aus-gliedweise', 'wg-aus-eins', 'wg-aus-teil'])
  })

  it('vergleicht Wurzeln aus Summen exakt: √(4a²(1 + b)) = 2a√(1 + b), aber nicht 2a + 2a√b', () => {
    const one = (t: ReturnType<typeof sterm>[]) => sexprValue({ num: t, den: null })
    const radicand = [sterm(1), sterm(1, [sletter('b')])]
    const left = one([sterm(1, [sroot(2, [sterm(4, [sletter('a', 2), sgroup(radicand)])])])])
    const right = one([sterm(2, [sletter('a'), sroot(2, [sterm(1, [sgroup(radicand)])])])])
    expect(svalueEquals(left, right)).toBe(true)
    expect(svalueEquals(left, one([sterm(2, [sletter('a')]), sterm(2, [sletter('a'), srootOf(2, 1, [['b', 1]])])]))).toBe(false)
  })
})

describe.each(LEVELS)('Summen mit Wurzeln: Stufe %i', (level) => {
  const list = sums.get(level)!

  it('kommt in der Stufe vor, jede Familie der Stufe mehrmals', () => {
    const families = rootTaskFamilies(level).filter((f) => (SUM_FAMILIES as readonly string[]).includes(f))
    for (const f of families) expect(list.filter((t) => t.family === f).length, f).toBeGreaterThanOrEqual(15)
  })

  it('Ergebnis und jeder Zwischenstand haben den Wert der Aufgabe (exakt und mit Zahlen)', () => {
    for (const t of list) {
      const result = sexprExpr(t.solution.result)
      const value = sexprValue(t.solution.result)
      expect(same(sexprExpr(t.root), result), t.latex).toBe(true)
      expect(svalueEquals(sexprValue(t.root), value), t.latex).toBe(true)
      for (const step of t.solution.steps) {
        expect(same(sexprExpr(step.whole), result), `${t.latex}: ${step.id}`).toBe(true)
        expect(svalueEquals(sexprValue(step.whole), value), `${t.latex}: ${step.id}`).toBe(true)
      }
    }
  })

  it('keine falsche Antwort ist gleichwertig; je Schritt mindestens drei Antworten, keine doppelt', () => {
    for (const t of list) {
      const result = sexprExpr(t.solution.result)
      for (const step of t.solution.steps) {
        expect(step.wrongs.length, `${t.latex}: ${step.id}`).toBeGreaterThanOrEqual(2)
        const latexes = [step.correct, ...step.wrongs.map((w) => w.latex)]
        expect(new Set(latexes).size, `${t.latex}: ${step.id}`).toBe(latexes.length)
        for (const w of step.wrongs) expect(same(sexprExpr(w.whole), result), `${t.latex}: ${step.id} ${w.rule} ${w.latex}`).toBe(false)
      }
    }
  })

  it('jede Familie zeigt ihren Schritt; Ergebnis ohne Wurzel im Nenner und ohne Klammern', () => {
    const own = { gleichartig: 'gleichartig', binomisch: 'ausmultiplizieren', gegenstueck: 'gegenstueck', ausklammern: 'ausklammern' } as const
    for (const t of list) {
      expect(t.solution.steps.map((s) => s.kind), t.latex).toContain(own[t.family])
      const result = sexprLatex(t.solution.result)
      expect(result, t.latex).not.toMatch(/\\left\(/)
      if (t.solution.result.den) expect(sexprLatex({ num: t.solution.result.den, den: null }), t.latex).not.toMatch(/sqrt/)
      if (level === 3) expect(t.letters, t.latex).toEqual([])
      // Fund der unabhängigen Prüfung (19.11.2026): nie Zähler gleich Nenner (Ergebnis 1 oder \frac{p - x}{p - x})
      expect(result, t.latex).not.toBe('1')
      if (t.solution.result.den) expect(polyEq(sumValue(t.solution.result.num), sumValue(t.solution.result.den)), t.latex).toBe(false)
      // das Ergebnis ist auch für den freien Modus fertig (gekürzt, auch mit Buchstaben im Nenner)
      const parsed = parseLatex(result)
      if (!parsed.ok) throw new Error(result)
      expect(rootAnswerProblem(t, parsed.expr), t.latex).toBeNull()
    }
  })

  it('setzt jede Formel lesbar', () => {
    for (const { s, t } of numbered.get(level)!.slice(0, 120)) {
      const plan = planRootTask({ level, seed: 83_000_000 + s })
      expect(plan.functionLatex).toBe(t.latex)
      for (const latex of [plan.functionLatex, plan.resultLatex, ...plan.steps.flatMap((st) => [...(st.established as string[]), ...st.choices.map((c) => c.content.slice(1, -1))])]) {
        expect(latexProblem(latex, { checkUgly: false }), latex).toBeNull()
      }
    }
  })

  it('freier Modus: Ergebnis richtig, falsche Antworten mit demselben Fehler wie geführt, Zwischenstände noch nicht fertig', () => {
    for (const t of list.slice(0, 150)) {
      expect(checkRootAnswer(t, sexprLatex(t.solution.result)).kind, t.latex).toBe('correct')
      let before = t.latex
      for (const step of t.solution.steps) {
        expect(step.correct, `${t.latex}: ${step.id}`).not.toBe(before)
        if (step.correct !== sexprLatex(t.solution.result)) expect(checkRootAnswer(t, step.correct).kind, `${t.latex}: ${step.id} ${step.correct}`).toBe('unfinished')
        before = step.correct
        for (const w of step.wrongs) {
          const verdict = checkRootAnswer(t, w.latex)
          expect(verdict.kind, `${t.latex}: ${w.latex}`).toBe('wrong')
          expect(verdict.error?.id, `${t.latex}: ${w.latex}`).toBe(w.rule)
        }
      }
    }
  })
})

describe('Summen mit Wurzeln: Texte, Bedingungen, freier Modus', () => {
  it('nennt die Bedingung des Gegenstücks, wenn Buchstaben im Nenner stehen', () => {
    const withLetters = all.filter((t) => t.family === 'gegenstueck' && t.letters.length > 0)
    expect(withLetters.length).toBeGreaterThan(10)
    for (const t of withLetters) {
      expect(t.conditions.length, t.latex).toBe(1)
      expect(rootNote(t), t.latex).toContain(`$${t.conditions[0]}$`)
      expect(t.conditions[0]).toMatch(/\\ne/)
    }
  })

  it('kennt alle neuen Fehler in den Aufgaben, jeden im richtigen Schritt', () => {
    const fresh = ROOT_ERROR_RULES.filter((r) => /^wg-(sum|bin|gegen|aus)-|^wg-kuerzen-summand$/.test(r.id))
    expect(fresh.length).toBe(22)
    const used = new Set(all.flatMap((t) => t.solution.steps.flatMap((s) => s.wrongs.map((w) => w.rule))))
    expect(fresh.map((r) => r.id).filter((id) => !used.has(id))).toEqual([])
  })

  it('bringt Abwechslung unter den Summen: viele Formen, keine sehr häufig', () => {
    for (const level of LEVELS) {
      const forms = sums.get(level)!.map((t) => formOfLatex(t.latex))
      const counts = new Map<string, number>()
      for (const f of forms) counts.set(f, (counts.get(f) ?? 0) + 1)
      expect(counts.size / forms.length, `Stufe ${level}`).toBeGreaterThan(0.3)
      expect(Math.max(...counts.values()) / forms.length, `Stufe ${level}`).toBeLessThan(0.08)
    }
  })

  it('erkennt unfertige Ergebnisse im freien Modus', () => {
    const t = all.find((x) => x.family === 'gegenstueck')!
    const problem = (latex: string) => {
      const p = parseLatex(latex)
      if (!p.ok) throw new Error(latex)
      return rootAnswerProblem(t, p.expr)
    }
    expect(problem('\\frac{\\sqrt{5} + \\sqrt{3}}{2}')).toBeNull()
    expect(problem('\\frac{\\sqrt{5}}{2} + \\frac{\\sqrt{3}}{2}')).toBeNull()
    expect(problem('\\frac{1}{\\sqrt{5} - \\sqrt{3}}')).toBe('gegenstueck')
    expect(problem('\\left(\\sqrt{3} + \\sqrt{2}\\right)^{2}')).toBe('ausmultiplizieren')
    expect(problem('2\\sqrt{3} + 3\\sqrt{3}')).toBe('gleichartig')
    expect(problem('\\sqrt{12} + \\sqrt{2}')).toBe('ziehen')
    expect(problem('\\frac{8 + 2\\sqrt{15}}{2}')).toBe('kuerzen')
    expect(problem('\\sqrt{9x^{2} + 16x^{2}}')).toBe('summeunter')
    expect(problem('\\sqrt{4a^{2} + 4a^{2}b}')).toBe('summeunter')
    expect(problem('2a\\sqrt{1 + b}')).toBeNull()
    expect(problem('\\sqrt{4a^{2}\\left(1 + b\\right)}')).toBe('ziehen')
    expect(problem('5 + 2\\sqrt{6}')).toBeNull()
    // Funde der unabhängigen Prüfung (19.11.2026): mit Buchstaben im Nenner gekürzt? eigene Nenner? eine Wurzel allein im Nenner?
    expect(problem('\\frac{8\\sqrt{t} - 8}{2t - 2}')).toBe('kuerzen')
    expect(problem('\\frac{4t\\sqrt{t} - 4t}{t^{2} - t}')).toBe('kuerzen')
    expect(problem('\\frac{6a^{2}\\sqrt{1 + a}}{a}')).toBe('kuerzen')
    expect(problem('\\frac{\\sqrt{p} + \\sqrt{x}}{\\sqrt{p} + \\sqrt{x}}')).toBe('gegenstueck')
    expect(problem('\\frac{p - x}{p - x}')).toBe('kuerzen')
    expect(problem('\\frac{4\\sqrt{t} - 4}{t - 1}')).toBeNull()
    expect(problem('\\frac{2q\\sqrt{q}}{q - t} - \\frac{2q\\sqrt{t}}{q - t}')).toBeNull()
    expect(problem('\\frac{2q\\sqrt{q}}{q - t} - \\frac{2q\\sqrt{t}}{q + t}')).toBe('form')
    expect(problem('3 - \\frac{4}{\\sqrt{2}}')).toBe('nenner')
  })

  it('verrät die Lösung nicht: keine Aufgabe steht so auf einer Karte oder im Katalog, kein Fehlertext nennt das Ergebnis des Schritts', () => {
    const shown = [...ROOT_CARD_LIST.flatMap((c) => [...c.formulas, c.memo, c.note ?? '']), ...ROOT_ERROR_RULES.flatMap((r) => [r.wrongFormula, r.why.detailed, r.why.short])]
    for (const t of all) {
      for (const text of shown) expect(text.includes(`${t.latex} =`), `${t.latex} in ${text}`).toBe(false)
      for (const step of t.solution.steps) {
        const texts = step.wrongs.flatMap((w) => {
          const rule = ROOT_ERROR_RULES.find((r) => r.id === w.rule)!
          return [rule.why.detailed, rule.why.short]
        })
        for (const text of texts) expect(text.includes(`$${step.correct}$`) || text.includes(`= ${step.correct}$`), `${step.correct} in ${text}`).toBe(false)
      }
    }
  })
})
