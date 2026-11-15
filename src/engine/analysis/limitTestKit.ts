import { describe, expect, it } from 'vitest'
import { ERROR_RULES } from '../derive/errorRules.ts'
import { evaluate } from '../expr/evaluate.ts'
import type { Expr } from '../expr/types.ts'
import { ratToNumber } from '../rational.ts'
import { LEVELS, type Level, blockSeed } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { LIMIT_ERROR_RULES } from './limitErrorRules.ts'
import { LIMIT_KINDS, type LimitBlock, type LimitTask, type SideAnswer, buildLimitTask } from './limitTasks.ts'
import { cNumber } from './series.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { parseLatex } from '../parse/latex.ts'

// Wert einer Antwort, die nur eine Formel in x ist (z. B. eine Zerlegung), an der Stelle x; sonst null
function formulaAt(content: string, x: number): number | null {
  const m = /^\$([^$]*)\$$/.exec(content)
  if (!m || /lim|infty|=|\\text/.test(m[1])) return null
  const parsed = parseLatex(m[1])
  if (!parsed.ok) return null
  const v = evaluate(parsed.expr, { x, a: 0.37 })
  return Number.isFinite(v) ? v : null
}

// Wert einer Antwort, die nur eine Zahl ist (z. B. „$\\frac{3}{2}$“, „$e$“), sonst null
function constantOf(content: string): number | null {
  const m = /^\$([^$]*)\$$/.exec(content)
  if (!m || /x|infty/.test(m[1].replace(/\\[a-z]+/g, ''))) return null
  const parsed = parseLatex(m[1])
  if (!parsed.ok) return null
  const v = evaluate(parsed.expr, {})
  return Number.isFinite(v) ? v : null
}

// Behauptet ein Wert (LaTeX: Zahl, ±\\infty) genau das Ergebnis der Aufgabe?
function claimsAnswer(latex: string, task: LimitTask): boolean {
  const a = task.answer
  const inf = /^([+-]?)\\infty$/.exec(latex)
  if (inf) return a.kind === 'inf' && a.sign === (inf[1] === '-' ? -1 : 1)
  const v = constantOf(`$${latex}$`)
  return v !== null && a.kind === 'value' && Math.abs(v - cNumber(a.value)) <= 1e-9 * Math.max(1, Math.abs(v))
}

// Text mit Formeln: lesbar, keine kaputten Formeln, keine Wörter im Formelsatz (außer in \text); seit M13 Schritt 3c kein
// Malpunkt vor einem Minus (−2x − 1 \cdot −e^{−x} statt (−2x − 1) \cdot (−e^{−x}) bei „L'Hospital aufs Produkt“)
function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\+ -|- -|\\cdot -/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind !== 'math') continue
    expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
  }
}

// Prüfungen je Baustein der Tätigkeit „Grenzwerte“ (M13 Schritt 3a), eine Testdatei je Baustein (laufen parallel):
// Jeder Grenzwert wird unabhängig mit Kommazahlen nachgerechnet (Funktion nahe der Stelle bzw. für große x), jede falsche
// Antwort stammt aus einem Fehler des Katalogs, und die Abwechslung erfüllt die Kennzahlen aus docs/PLAN-M2b.md.

const KNOWN = new Set([...LIMIT_ERROR_RULES.map((r) => r.id), ...ERROR_RULES.map((r) => r.id)])
const cache = new Map<string, LimitTask[]>()
// die ersten n Aufgaben einer Stufe (einmal gebaut, für alle Prüfungen)
export function limitTasks(block: LimitBlock, level: Level, n: number): LimitTask[] {
  const key = `${block}${level}`
  let list = cache.get(key) ?? []
  if (list.length < n) {
    list = [...list, ...Array.from({ length: n - list.length }, (_, i) => buildLimitTask({ level, seed: blockSeed(block, list.length + i + 1) }))]
    cache.set(key, list)
  }
  return list.slice(0, n)
}

const valueOf = (task: LimitTask): number => {
  const a = task.answer
  return a.kind === 'value' ? cNumber(a.value) : a.kind === 'exp' ? Math.exp(cNumber(a.value)) : a.kind === 'inf' ? a.sign * Infinity : NaN
}
const f = (e: Expr, x: number) => evaluate(e, { x })

// Grenzwert numerisch: nahe der Stelle (beidseitig bzw. von der Seite) oder für große x; nur endliche Werte
function numericLimit(task: LimitTask): number[] {
  const p = task.check.p
  if (p.kind === 'inf') {
    const values = [1e2, 1e3, 1e4, 1e6, 1e8].map((x) => f(task.check.expr, x)).filter(Number.isFinite)
    return values.slice(-1)
  }
  const a = ratToNumber(p.a)
  const hs = p.side ? [1e-10, 1e-12] : [1e-3, 3e-4]
  if (p.side === '+') return hs.map((h) => f(task.check.expr, a + h))
  if (p.side === '-') return hs.map((h) => f(task.check.expr, a - h))
  return hs.flatMap((h) => [f(task.check.expr, a + h), f(task.check.expr, a - h)])
}

function expectSide(side: SideAnswer, v: number, label: string) {
  if (side.kind === 'inf') {
    expect(Math.sign(v), label).toBe(side.sign)
    expect(Math.abs(v), label).toBeGreaterThan(30)
  } else expect(v, label).toBeCloseTo(cNumber(side.value), 2)
}

export function limitSuite(block: LimitBlock) {
  describe(`Grenzwerte, ${block}: Gegenprobe`, () => {
    for (const level of LEVELS)
      it(`Stufe ${level}: der Grenzwert stimmt numerisch`, () => {
        for (const task of limitTasks(block, level, 200)) {
          const label = `${task.ref.seed} ${task.functionLatex}`
          if (task.check.sides) {
            const p = task.check.p
            if (p.kind !== 'at') throw new Error('einseitig nur an einer Stelle')
            const a = ratToNumber(p.a)
            // nur endliche Werte (e hoch große Zahlen laufen über)
            for (const h of [1e-2, 1e-3, 1e-4]) {
              const [l, r] = [f(task.check.expr, a - h), f(task.check.expr, a + h)]
              if (Number.isFinite(l) && h <= 1e-3) expectSide(task.check.sides[0], l, label)
              if (Number.isFinite(r) && h <= 1e-3) expectSide(task.check.sides[1], r, label)
            }
            continue
          }
          const want = valueOf(task)
          const got = numericLimit(task)
          expect(got.length, label).toBeGreaterThan(0)
          for (const v of got) {
            if (Number.isFinite(want)) expect(Math.abs(v - want), `${label}: ${v}`).toBeLessThan(2e-2 * Math.max(1, Math.abs(want)))
            else expect(Math.sign(v) === Math.sign(want) && Math.abs(v) > 1e3, `${label}: ${v}`).toBe(true)
          }
        }
      })
  })

  describe(`Grenzwerte, ${block}: Schritte`, () => {
    for (const level of LEVELS)
      it(`Stufe ${level}: genau eine richtige Antwort, mindestens drei Antworten, Fehler aus dem Katalog`, () => {
        for (const task of limitTasks(block, level, 200)) {
          expect(new Set(task.steps.map((s) => s.id)).size, task.functionLatex).toBe(task.steps.length)
          for (const step of task.steps) {
            const label = `${task.ref.seed} ${step.id} ${task.functionLatex}`
            expect(step.choices.filter((c) => c.correct).length, label).toBe(1)
            expect(step.choices.length, label).toBeGreaterThanOrEqual(3)
            expect(new Set(step.choices.map((c) => c.content)).size, label).toBe(step.choices.length)
            // keine falsche Formel ist gleichwertig zur richtigen (z. B. (x - 2)(x + 2) und (x + 2)(x - 2))
            const rightContent = step.choices.find((c) => c.correct)!.content
            // (außer „ungeschickt als Bruch“: gleichwertig, aber ein Irrweg beim Rechnen)
            for (const c of step.choices.filter((c) => !c.correct && c.errorRuleId !== 'lim-bad-fraction')) {
              const pts = [0.31, 1.73, -2.41, 3.17].map((x) => [formulaAt(rightContent, x), formulaAt(c.content, x)])
              const comparable = pts.filter(([u, v]) => u !== null && v !== null) as [number, number][]
              if (comparable.length >= 3) expect(comparable.some(([u, v]) => Math.abs(u - v) > 1e-9 * Math.max(1, Math.abs(u))), `${label}: ${c.content} gleich ${rightContent}`).toBe(true)
            }
            // keine falsche Zahl ist gleich der richtigen (z. B. e^{1} und e)
            const right = constantOf(step.choices.find((c) => c.correct)!.content)
            if (right !== null)
              for (const c of step.choices.filter((c) => !c.correct)) {
                const v = constantOf(c.content)
                if (v !== null) expect(Math.abs(v - right) > 1e-9 * Math.max(1, Math.abs(right)), `${label}: ${c.content}`).toBe(true)
              }
            for (const c of step.choices.filter((c) => !c.correct)) {
              expect(KNOWN.has(c.errorRuleId ?? ''), `${label}: ${c.errorRuleId}`).toBe(true)
              expect(c.whyWrong?.detailed.length ?? 0).toBeGreaterThan(10)
              // keine falsche Antwort behauptet das richtige Ergebnis (z. B. „0/0 = 1, der Grenzwert ist 1“, wenn er 1 ist;
              // Prüfung von M13 Schritt 3c)
              const claim = /(?:der Grenzwert ist|also ist der Grenzwert) (-?\d+|\$[^$]+\$)$/.exec(c.content)?.[1]
              if (claim) expect(claimsAnswer(claim.replace(/^\$|\$$/g, ''), task), `${label}: ${c.content}`).toBe(false)
            }
            expect(step.cards.length).toBeGreaterThan(0)
            for (const text of [step.question, step.hint, step.explanation.detailed, step.explanation.short, ...step.choices.map((c) => c.content), ...step.choices.map((c) => c.whyWrong?.detailed ?? '')]) expectRenderable(text, label)
            for (const line of Array.isArray(step.established) ? step.established : []) expectRenderable(`$${line}$`, label)
          }
          expectRenderable(`$${task.functionLatex}$`, task.functionLatex)
          expectRenderable(`$${task.resultLatex}$`, task.functionLatex)
        }
      })
  })

  describe(`Grenzwerte, ${block}: Abwechslung`, () => {
    for (const level of LEVELS)
      it(`Stufe ${level}: 100 Formen unter 200, keine über 3 %, jede Art kommt vor`, () => {
        const list = limitTasks(block, level, 200)
        const stats = varietyStats(list.map((t) => t.form))
        expect(stats.distinct).toBeGreaterThanOrEqual(100)
        expect(stats.maxShare).toBeLessThanOrEqual(0.03)
        expect(new Set(list.map((t) => t.kind))).toEqual(new Set(LIMIT_KINDS[block][level]))
      })
  })
}
