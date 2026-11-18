import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseRichText } from '../explain/richText.ts'
import { FUNCTION_CARD_LIST } from '../explain/functionCards.ts'
import { parseLatex } from '../parse/latex.ts'
import { LEVELS, type Level, blockSeed } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { CBRT, EXP, LN, R, SQRT, type Unit, analyze, chainExpr, lin, mob, recip } from './chain.ts'
import { DOMAIN_ERROR_IDS, EDGE_ERROR_IDS, FUNCTION_ERROR_RULES, GRAPH_ERROR_IDS } from './functionErrorRules.ts'
import { inSet, ptNum, samplesIn, setLatex } from './interval.ts'
import { INVERSE_FAMILIES, type InverseTask, buildInverseTask, hasNestedFrac } from './inverseTasks.ts'

// Baustein „Umkehrfunktion“ (M13 Schritt 5a-1): Jede Umkehrfunktion wird unabhängig mit Kommazahlen nachgerechnet
// (f^{-1}(f(x)) = x und f(f^{-1}(y)) = y an der angezeigten Funktion), Definitions- und Wertebereich an Stellen innen und
// außen geprüft, jede falsche Antwort stammt aus einem Fehler des Katalogs und ist nie gleichwertig, die Abwechslung erfüllt
// die Kennzahlen aus docs/PLAN-M2b.md.

const cache = new Map<Level, InverseTask[]>()
function tasks(level: Level): InverseTask[] {
  let list = cache.get(level)
  if (!list) {
    list = Array.from({ length: 200 }, (_, i) => buildInverseTask({ level, seed: blockSeed('umkehr', i + 1) }))
    cache.set(level, list)
  }
  return list
}

const close = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))
const at = (e: Expr, x: number) => evaluate(e, { x })

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\+ -|- -/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind !== 'math') continue
    expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
  }
}

// Antwort „$L = R$“ als zwei Terme in x und y; null bei Antworten, die keine solche Gleichung sind (Bereiche, ±)
function equationOf(content: string): { readonly inverse: boolean; readonly lhs: Expr; readonly rhs: Expr } | null {
  const m = /^\$([^$]*)\$$/.exec(content)
  if (!m || /\\pm|\\quad|D_|W_|\\text/.test(m[1])) return null
  const parts = m[1].split(' = ')
  if (parts.length !== 2) return null
  const inverse = parts[0] === 'f^{-1}(x)'
  const lhs = inverse ? null : parseLatex(parts[0])
  const rhs = parseLatex(parts[1])
  if (!rhs.ok || (lhs && !lhs.ok)) return null
  return { inverse, lhs: lhs && lhs.ok ? lhs.expr : rhs.expr, rhs: rhs.expr }
}
// Gilt die Gleichung für den Punkt (x0 | f(x0))? Bei f^{-1}(x) = R: R(f(x0)) = x0 (nur x eingesetzt)
function holdsAt(eq: NonNullable<ReturnType<typeof equationOf>>, x0: number, y0: number): boolean | null {
  const [l, r] = eq.inverse ? [x0, evaluate(eq.rhs, { x: y0 })] : [evaluate(eq.lhs, { x: x0, y: y0 }), evaluate(eq.rhs, { x: x0, y: y0 })]
  if (!Number.isFinite(l) || !Number.isFinite(r)) return null
  return close(l, r)
}

describe('Bereiche und Verkettung (chain.ts)', () => {
  const cases: [Unit[], string, string][] = [
    [[lin(R(-1)), EXP, lin(R(1), R(2)), recip(R(4))], String.raw`\mathbb{R}`, String.raw`\left]0, 2\right[`],
    [[lin(R(1), R(-1)), recip(R(3)), lin(R(1), R(2))], String.raw`\mathbb{R} \setminus \left\{1\right\}`, String.raw`\mathbb{R} \setminus \left\{2\right\}`],
    [[lin(R(1), R(2)), LN, recip(R(3))], String.raw`\left]-2, \infty\right[ \setminus \left\{-1\right\}`, String.raw`\mathbb{R} \setminus \left\{0\right\}`],
    [[lin(R(1), R(-2)), SQRT, lin(R(1), R(1))], String.raw`\left[2, \infty\right[`, String.raw`\left[1, \infty\right[`],
    [[mob(R(1), R(1), R(1), R(-2)), LN], String.raw`\left]-\infty, -1\right[ \cup \left]2, \infty\right[`, String.raw`\mathbb{R} \setminus \left\{0\right\}`],
    [[lin(R(1), R(-1)), recip(R(1)), EXP], String.raw`\mathbb{R} \setminus \left\{1\right\}`, String.raw`\left]0, \infty\right[ \setminus \left\{1\right\}`],
    [[EXP, lin(R(-1), R(1)), recip(R(1))], String.raw`\mathbb{R} \setminus \left\{0\right\}`, String.raw`\left]-\infty, 0\right[ \cup \left]1, \infty\right[`],
    [[EXP, lin(R(1), R(-8)), CBRT], String.raw`\mathbb{R}`, String.raw`\left]-2, \infty\right[`],
    [[LN, lin(R(1), R(-1)), SQRT], String.raw`\left[e, \infty\right[`, String.raw`\left[0, \infty\right[`],
    [[EXP, lin(R(1), R(2)), LN], String.raw`\mathbb{R}`, String.raw`\left]\ln 2, \infty\right[`],
  ]
  it('rechnet Definitions- und Wertebereich exakt', () => {
    for (const [units, d, w] of cases) {
      const a = analyze(units)!
      const name = String.raw`${chainExpr(units).kind}`
      expect(a, name).not.toBeNull()
      expect(setLatex(a.domain), name).toBe(d)
      expect(setLatex(a.range), name).toBe(w)
      expect(a.injective).toBe(true)
    }
  })
})

describe.each(LEVELS)('Umkehrfunktion, Stufe %i', (level) => {
  it('Umkehrfunktion, Definitions- und Wertebereich stimmen (Kommazahlen an der angezeigten Funktion)', () => {
    for (const t of tasks(level)) {
      const name = `${t.functionLatex} (${t.ref.seed})`
      const D = t.analysis.domain
      const W = t.analysis.range
      for (const x of samplesIn(D, 5)) {
        const y = at(t.expr, x)
        expect(Number.isFinite(y), name).toBe(true)
        expect(inSet(W, y), `${name}: f(${x}) = ${y}`).toBe(true)
        expect(close(at(t.result, y), x), `${name}: f^{-1}(f(${x}))`).toBe(true)
      }
      for (const y of samplesIn(W, 5)) {
        const x = at(t.result, y)
        expect(inSet(D, x), `${name}: f^{-1}(${y}) = ${x}`).toBe(true)
        expect(close(at(t.expr, x), y), `${name}: f(f^{-1}(${y}))`).toBe(true)
      }
      // außerhalb: f nicht definiert (ohne vorgegebenen Bereich); Werte außerhalb von W nimmt f nicht an
      for (let k = -60; k <= 60; k++) {
        const x = k * 0.173 + 0.0123
        if (!t.given && !inSet(D, x)) expect(Number.isFinite(at(t.expr, x)), `${name}: f(${x})`).toBe(false)
        const y = k * 0.261 + 0.0071
        if (!inSet(W, y)) {
          const back = at(t.result, y)
          const hit = Number.isFinite(back) && inSet(D, back) && close(at(t.expr, back), y)
          expect(hit, `${name}: ${y} liegt nicht in W`).toBe(false)
        }
      }
    }
  })

  it('Schritte: eine richtige Antwort, mindestens drei Antworten, Fehler aus dem Katalog, nie gleichwertig', () => {
    const known = new Set(FUNCTION_ERROR_RULES.map((r) => r.id))
    for (const t of tasks(level)) {
      const name = `${t.functionLatex} (${t.ref.seed})`
      expect(t.steps.length, name).toBeGreaterThanOrEqual(2)
      for (const s of t.steps) {
        expect(s.choices.filter((c) => c.correct), `${name}: ${s.id}`).toHaveLength(1)
        expect(s.choices.length, `${name}: ${s.id}`).toBeGreaterThanOrEqual(3)
        expect(new Set(s.choices.map((c) => c.content)).size, `${name}: ${s.id}`).toBe(s.choices.length)
        const right = s.choices.find((c) => c.correct)!
        expect(hasNestedFrac(right.content), `${name}: ${right.content}`).toBe(false)
        const points = samplesIn(t.analysis.domain, 4).map((x0) => [x0, at(t.expr, x0)] as const)
        const rightEq = equationOf(right.content)
        // die richtige Gleichung gilt für jeden Punkt des Graphen
        if (rightEq) for (const [x0, y0] of points) expect(holdsAt(rightEq, x0, y0), `${name}: ${s.id} ${right.content} bei x = ${x0}`).toBe(true)
        for (const c of s.choices) {
          if (c.correct) continue
          expect(known.has(c.errorRuleId!), `${name}: ${c.errorRuleId}`).toBe(true)
          expect(c.whyWrong, name).toBeDefined()
          const eq = equationOf(c.content)
          if (!eq || !rightEq) continue
          // eine falsche Gleichung verfehlt mindestens einen Punkt des Graphen
          expect(points.some(([x0, y0]) => holdsAt(eq, x0, y0) !== true), `${name}: ${s.id} ${c.content} gleichwertig zu ${right.content}`).toBe(true)
        }
      }
    }
  })

  it('Texte und Formeln sind lesbar', () => {
    for (const t of tasks(level).slice(0, 80)) {
      const name = `${t.functionLatex} (${t.ref.seed})`
      expect(latexProblem(t.functionLatex), name).toBeNull()
      expect(latexProblem(t.resultLatex), name).toBeNull()
      expectRenderable(t.instruction, name)
      if (t.resultNote) expectRenderable(t.resultNote, name)
      for (const s of t.steps) {
        for (const text of [s.question, s.hint, s.explanation.detailed, s.explanation.short, ...s.choices.map((c) => c.content)]) expectRenderable(text, `${name}: ${s.id}`)
        for (const line of [s.established ?? []].flat()) expect(latexProblem(line, { checkUgly: false }), `${name}: ${line}`).toBeNull()
      }
    }
  })

  it('Abwechslung: mindestens 100 Formen unter 200 Aufgaben, keine über 3 %', () => {
    const stats = varietyStats(tasks(level).map((t) => t.form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })

  it('jede Familie der Stufe kommt vor', () => {
    const seen = new Set(tasks(level).map((t) => t.family))
    for (const f of INVERSE_FAMILIES[level]) expect(seen.has(f), f).toBe(true)
  })
})

describe('Fehler und Lernkarten', () => {
  it('jeder Fehler des Katalogs kommt in Aufgaben vor und steht auf einer Karte', () => {
    const used = new Set(LEVELS.flatMap((level) => tasks(level).flatMap((t) => t.steps.flatMap((s) => s.choices.map((c) => c.errorRuleId)))))
    const onCards = new Set(FUNCTION_CARD_LIST.flatMap((c) => c.errors))
    for (const r of FUNCTION_ERROR_RULES) {
      // Fehler am Rand: bisher nur in der Klausuraufgabe (edges.test.ts)
      // Fehler am Rand: bisher nur in der Klausuraufgabe (edges.test.ts); Bedingungen und Ungleichungen: nur im Baustein
      // „Definitionsbereich und Wertemenge“ (domainTasks.test.ts)
      // Graph ablesen: nur im Baustein „Graph ablesen“ (waveTasks.test.ts)
      if (!EDGE_ERROR_IDS.has(r.id) && !DOMAIN_ERROR_IDS.has(r.id) && !GRAPH_ERROR_IDS.has(r.id)) expect(used.has(r.id), r.id).toBe(true)
      expect(onCards.has(r.id), r.id).toBe(true)
    }
    for (const id of onCards) expect(FUNCTION_ERROR_RULES.some((r) => r.id === id), id).toBe(true)
  })

  it('jede Karte der Aufgaben gibt es, die Beispiele bauen ihre Familie', () => {
    const cards = new Set(FUNCTION_CARD_LIST.map((c) => c.id))
    for (const level of LEVELS) for (const t of tasks(level)) for (const id of t.cards) expect(cards.has(id), id).toBe(true)
    for (const card of FUNCTION_CARD_LIST) {
      for (const e of card.examples) {
        if (!('fkt' in e)) throw new Error('Beispiel ohne Aufgabe')
        // Beispiele der Bausteine „Definitionsbereich und Wertemenge“ und „Graph ablesen“ prüfen domainTasks.test.ts und
        // waveTasks.test.ts
        if (e.fkt.family === 'bereiche' || e.fkt.family === 'ablesen') continue
        const t = buildInverseTask({ level: e.fkt.level, seed: blockSeed('umkehr', e.fkt.seed) }, e.fkt.family)
        expect(t.family).toBe(e.fkt.family)
      }
    }
  })

  it('„Definitionsbereich aus der Formel“ (D = ℝ) nur, wenn die Formel der Umkehrfunktion wirklich überall definiert ist', () => {
    let offered = 0
    for (const level of LEVELS) {
      for (const t of tasks(level)) {
        const step = t.steps.find((s) => s.id === 'bereiche')
        if (!step?.choices.some((c) => c.errorRuleId === 'fkt-domain-formula')) continue
        offered++
        // dichtes Raster (bis |x| = 15, weiter draußen wird e^{x²} zu groß für Kommazahlen) und genau an den Grenzen von W_f
        // (dort fehlt eine Formel oft nur an einer Stelle)
        const xs = [...Array.from({ length: 6001 }, (_, k) => -15 + k * 0.005 + 0.0003), ...t.analysis.range.flatMap((i) => [i.lo, i.hi]).filter((p) => p.kind !== 'inf').map(ptNum)]
        for (const x of xs) expect(Number.isFinite(evaluate(t.result, { x })), `${t.functionLatex}: ${t.resultLatex} bei x = ${x}`).toBe(true)
      }
    }
    expect(offered).toBeGreaterThan(50)
  })

  it('Fehlertexte sind lesbar und verraten kein Ergebnis', () => {
    for (const r of FUNCTION_ERROR_RULES) {
      expect(latexProblem(r.wrongFormula, { checkUgly: false }), r.id).toBeNull()
      expectRenderable(r.name, r.id)
      expectRenderable(r.why.detailed, r.id)
      expectRenderable(r.why.short, r.id)
    }
  })
})
