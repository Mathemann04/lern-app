import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { toLatex } from '../expr/print.ts'
import type { Expr } from '../expr/types.ts'
import { parseRichText } from '../explain/richText.ts'
import { parseLatex } from '../parse/latex.ts'
import { createRng } from '../random/rng.ts'
import { ONE, rat } from '../rational.ts'
import { EXP, analyze, lin, recip } from './chain.ts'
import { checkInverseAnswer } from './functionEngine.ts'
import { type IntervalSet, inSetAt, ptValue, samplesInAt, sameSet, setLatex } from './interval.ts'
import { FKT_CARD, type InverseFamily, type InverseTask, buildInverse } from './inverseTasks.ts'
import { PARAM_REF, param, paramEnv, scSub } from './param.ts'
import { PARAM_CHECKS, paramConsistent, unitsAt } from './paramCheck.ts'

// Funktionen mit Parameter (M13 Schritt 5a-2b): Gegenprobe an der angezeigten Funktion für viele Werte des Parameters, die
// die Engine beim Bauen nicht benutzt (Kommazahlen), dazu Antworten, Karten und Eintippen. Die Grenzwerte an den Rändern prüft
// edges.test.ts, die Klausuraufgabe mathExam/inverseFunction.test.ts.

const FAMILIES: readonly InverseFamily[] = ['logisticPar', 'gapPar', 'negLnPar', 'recipLnPar', 'expRecipPar', 'expDecayK', 'logisticK']
// Werte des Parameters für die Gegenprobe (klein, um 1, groß)
const TRY = [0.21, 0.66, 1.3, PARAM_REF, 5.8, 17]

type Task = Omit<InverseTask, 'ref'>
const cache = new Map<InverseFamily, Task[]>()
function tasks(family: InverseFamily): Task[] {
  let list = cache.get(family)
  if (list) return list
  list = []
  for (let seed = 1; list.length < 100 && seed < 1000; seed++) {
    const t = buildInverse(createRng(`parameter:${family}:${seed}`), 4, family)
    if (t && t.steps.every((s) => s.choices.length >= 3)) list.push(t)
  }
  cache.set(family, list)
  return list
}

function exprOf(latex: string): Expr {
  const parsed = parseLatex(latex)
  if (!parsed.ok) throw new Error(`nicht lesbar: ${latex} (${parsed.message})`)
  return parsed.expr
}
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))
const near = (s: IntervalSet, x: number, pv: number) => s.some((i) => [i.lo, i.hi].some((p) => p.kind !== 'inf' && Math.abs(x - ptValue(p, pv)) < 1e-3))

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\+ -|- -/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
  }
}

describe.each(FAMILIES)('Umkehrfunktion mit Parameter: %s', (family) => {
  it('genug Aufgaben, Parameter in Funktion und Umkehrfunktion', () => {
    const list = tasks(family)
    expect(list.length, family).toBe(100)
    for (const t of list) {
      expect(t.param, t.functionLatex).toBeDefined()
      expect(t.functionLatex, t.functionLatex).toContain(t.param!)
      expect(t.resultLatex, t.functionLatex).toContain(t.param!)
    }
  })

  it('Gegenprobe an der angezeigten Funktion für viele Werte des Parameters: Definitionsbereich, Wertemenge, Umkehrfunktion', () => {
    for (const t of tasks(family)) {
      const f = exprOf(t.functionLatex.replace(/^f\(x\) = /, ''))
      const g = exprOf(t.resultLatex.replace(/^f\^\{-1\}\(x\) = /, ''))
      const D = t.analysis.domain
      const W = t.analysis.range
      for (const pv of TRY) {
        const env = paramEnv(pv)
        const context = `${t.functionLatex} (${t.param} = ${pv})`
        for (let k = -90; k <= 90; k++) {
          const x = k * 0.173 + 0.0041
          if (near(D, x, pv)) continue
          expect(Number.isFinite(evaluate(f, { ...env, x })), `${context}: f(${x}), D = ${setLatex(D)}`).toBe(inSetAt(D, x, pv))
        }
        for (const y of samplesInAt(W, pv, 4)) {
          const x = evaluate(g, { ...env, x: y })
          expect(Number.isFinite(x) && inSetAt(D, x, pv) && close(evaluate(f, { ...env, x }), y), `${context}: ${y} in W = ${setLatex(W)}`).toBe(true)
        }
        for (let k = -70; k <= 70; k++) {
          const y = k * 0.237 + 0.0029
          if (inSetAt(W, y, pv) || near(W, y, pv)) continue
          const x = evaluate(g, { ...env, x: y })
          const hit = Number.isFinite(x) && inSetAt(D, x, pv) && close(evaluate(f, { ...env, x }), y)
          expect(hit, `${context}: ${y} liegt nicht in W = ${setLatex(W)}`).toBe(false)
        }
      }
      // genau dasselbe wie die Rechnung ohne Parameter für die festen Prüfwerte (wie beim Bauen)
      expect(paramConsistent(t.units, t.given, t.analysis, g), t.functionLatex).toBe(true)
    }
  })

  it('Schritte: eine richtige Antwort, mindestens drei, falsche nie gleichwertig, lesbar, Karte „Funktionen mit Parameter“', () => {
    for (const t of tasks(family)) {
      const f = exprOf(t.functionLatex.replace(/^f\(x\) = /, ''))
      for (const s of t.steps) {
        const context = `${t.functionLatex}: ${s.id}`
        expect(s.choices.filter((c) => c.correct), context).toHaveLength(1)
        expect(new Set(s.choices.map((c) => c.content)).size, context).toBe(s.choices.length)
        expect(s.cards, context).toContain(FKT_CARD.parameter)
        for (const text of [s.question, s.hint, s.explanation.detailed, s.explanation.short, ...s.choices.map((c) => c.content)]) expectRenderable(text, context)
        // Auflösen: jede falsche rechte Seite verfehlt die Punkte des Graphen für einen Wert des Parameters
        if (/^aufloesen-/.test(s.id)) {
          const right = s.choices.find((c) => c.correct)!
          const lhsOf = (content: string) => /^\$(.+) = (.+)\$$/.exec(content)
          const parts = lhsOf(right.content)
          if (!parts || !parseLatex(parts[1]).ok) continue
          const lhs = exprOf(parts[1])
          for (const pv of [0.66, PARAM_REF, 5.8]) {
            const env = paramEnv(pv)
            const points = samplesInAt(t.analysis.domain, pv, 3).map((x) => ({ x, y: evaluate(f, { ...env, x }) })).filter((p) => Number.isFinite(p.y))
            const holds = (rhs: Expr) => points.every((p) => close(evaluate(lhs, { ...env, x: p.x }), evaluate(rhs, { ...env, y: p.y })))
            expect(holds(exprOf(parts[2])), `${context} (${pv}): ${right.content}`).toBe(true)
          }
          for (const w of s.choices.filter((c) => !c.correct)) {
            const wp = lhsOf(w.content)
            if (!wp || !parseLatex(wp[2]).ok) continue
            const misses = [0.66, PARAM_REF, 5.8].some((pv) => {
              const env = paramEnv(pv)
              return samplesInAt(t.analysis.domain, pv, 3).some((x) => {
                const y = evaluate(f, { ...env, x })
                const v = evaluate(exprOf(wp[2]), { ...env, y })
                return Number.isFinite(y) && (!Number.isFinite(v) || !close(evaluate(lhs, { ...env, x }), v))
              })
            })
            expect(misses, `${context}: ${w.content}`).toBe(true)
          }
        }
      }
    }
  })

  it('Eintippen: richtig mit dem Buchstaben (auch umgeformt), eine Zahl statt des Parameters ist falsch, typische Fehler erkannt', () => {
    let recognized = 0
    for (const t of tasks(family).slice(0, 40)) {
      const rhs = t.resultLatex.replace(/^f\^\{-1\}\(x\) = /, '')
      expect(checkInverseAnswer(t, rhs).kind, rhs).toBe('correct')
      expect(checkInverseAnswer(t, `\\frac{${rhs} + ${rhs}}{2}`).kind, rhs).toBe('correct')
      // mit einer Zahl statt des Buchstabens: stimmt nicht für jeden Wert
      // nur der Buchstabe allein (nicht das a in \frac)
      const withNumber = rhs.replace(/\\[a-zA-Z]+|./g, (tok) => (tok === t.param ? '2' : tok))
      const verdict = checkInverseAnswer(t, withNumber)
      expect(verdict.kind, withNumber).toBe('wrong')
      // andere Buchstaben gehen nicht
      expect(checkInverseAnswer(t, `${rhs} + b`).kind).toBe('unreadable')
      for (const w of t.wrongInverses.slice(0, 3)) {
        const v = checkInverseAnswer(t, toLatex(w.expr))
        if (v.kind === 'wrong' && v.error) recognized++
      }
    }
    expect(recognized).toBeGreaterThan(20)
  })
})

describe('Parameter: Aufbau hängt nicht vom Wert ab', () => {
  it('eine Lücke bei ln(a − 1) gibt es nur für a > 1: keine Aufgabe', () => {
    const a = param('a')
    // c/(e^{x} + 1 − a): Nenner 0 bei e^{x} = a − 1, also nur für a > 1
    expect(analyze([EXP, lin(ONE, scSub(ONE, a)), recip(rat(2))])).toBeNull()
  })

  it('die Prüfwerte decken kleine und große Werte ab; Bausteine mit festem Wert sind ohne Parameter', () => {
    const values = PARAM_CHECKS.map((v) => Number(v.n) / Number(v.d))
    expect(Math.min(...values)).toBeLessThan(0.2)
    expect(Math.max(...values)).toBeGreaterThan(20)
    expect(values).toContain(1)
    const units = unitsAt([lin(param('k', rat(-1))), EXP, lin(rat(-3), rat(5))], rat(2))!
    expect(units[0]).toEqual({ kind: 'lin', a: rat(-2), b: rat(0) })
    const t = buildInverse(createRng('parameter:fest'), 4, 'expDecayK')!
    const D = analyze(unitsAt(t.units, rat(2))!)!
    expect(sameSet(D.range, t.analysis.range)).toBe(true)
  })
})
