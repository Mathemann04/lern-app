import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { CURVE_CARD_LIST } from '../explain/curveCards.ts'
import { parseRichText } from '../explain/richText.ts'
import { parseLatex } from '../parse/latex.ts'
import { CURVE_BLOCKS, CURVE_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { type Level, LEVELS, blockSeed, seedBlock } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { CURVE_ERROR_RULES } from './curveErrorRules.ts'
import { curveForm, nextCurveSeed } from './curveEngine.ts'
import { type CurveQuestion, type CurveTask, buildCurveTask, curvePlan } from './curveTasks.ts'
import { analyze, fnValue, sidePoly, writingPoly } from './rationalFn.ts'

// Tests der Tätigkeit „Funktion untersuchen“ (M13 Schritt 6a-1). Die Gegenprobe rechnet nicht mit der Engine, sondern liest die
// angezeigte Funktion und die angezeigten Antworten mit dem Parser ein und prüft sie mit Kommazahlen.

const PER_SET = 200
const SETS: readonly (readonly CurveQuestion[])[] = [['luecken'], ['nullstellen'], ['luecken', 'nullstellen']]
const setsAt = (level: Level) => SETS.filter((qs) => qs.length === 1 || level >= 3)

const tasksOf = (level: Level, qs: readonly CurveQuestion[], count = PER_SET): CurveTask[] =>
  Array.from({ length: count }, (_, i) => buildCurveTask({ level, seed: blockSeed(qs[0], i + 1) }, qs))

function parse(latex: string): Expr {
  const r = parseLatex(latex)
  if (!r.ok) throw new Error(`nicht lesbar: ${latex} (${r.message})`)
  return r.expr
}
const at = (e: Expr, x: number) => evaluate(e, { x })
const close = (a: number, b: number, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))
// Formel aus „$…$“ ohne „f(x) = “ bzw. „D_f = “
const formulaOf = (content: string) => content.replace(/^\$|\$$/g, '').replace(/^f\(x\) = /, '')
const rhs = (t: CurveTask) => parse(t.functionLatex.replace(/^f\(x\) = /, ''))
const SAMPLES = [-7.3, -5.55, -4.1, -2.7, -1.35, -0.45, 0.35, 1.45, 2.65, 3.85, 5.3, 6.9]

// Stellen ohne Wert in der angezeigten Funktion (ganze Zahlen von −9 bis 9; alle Nullstellen sind ganz)
const excludedOf = (f: Expr) => Array.from({ length: 19 }, (_, i) => i - 9).filter((a) => !Number.isFinite(at(f, a)))
const domainSet = (content: string): number[] => {
  const m = /\\left\\\{(.*)\\right\\\}/.exec(content)
  return m ? m[1].split(',').map((s) => Number(s.trim())) : []
}
// Ordnung von |f| ~ c·|x − a|^k nahe a (k > 0 Nullstelle, k < 0 Pol)
function orderAt(f: Expr, a: number): number {
  const [h1, h2] = [1e-2, 1e-3]
  const v1 = Math.abs(at(f, a + h1)) + Math.abs(at(f, a - h1))
  const v2 = Math.abs(at(f, a + h2)) + Math.abs(at(f, a - h2))
  return Math.round(Math.log(v1 / v2) / Math.log(h1 / h2))
}
// „-\frac{A}{B}“ bzw. „\frac{A}{B}“ als Ganzes: Vorzeichen, Zähler und Nenner; sonst null
function fracParts(latex: string): { sign: number; num: string; den: string } | null {
  const sign = latex.startsWith('-') ? -1 : 1
  const rest = latex.replace(/^-/, '')
  if (!rest.startsWith('\\frac{')) return null
  const group = (from: number): number => {
    let depth = 0
    for (let i = from; i < rest.length; i++) {
      if (rest[i] === '{') depth++
      else if (rest[i] === '}' && --depth === 0) return i
    }
    return -1
  }
  const endA = group(5)
  const endB = group(endA + 1)
  return endB === rest.length - 1 ? { sign, num: rest.slice(6, endA), den: rest.slice(endA + 2, endB) } : null
}
// Grenzwert an einer hebbaren Lücke: Mittel der Seiten mit Richardson (Fehler h hoch 4; kleine h verlieren Stellen)
const sides = (f: Expr, a: number, h: number) => (at(f, a + h) + at(f, a - h)) / 2
const limitAt = (f: Expr, a: number) => (4 * sides(f, a, 0.01) - sides(f, a, 0.02)) / 3

describe('Funktion untersuchen: Bausteine und Ziehen', () => {
  it('hat Bausteine mit Nummern und spielbare Mengen je Stufe', () => {
    expect(CURVE_BLOCKS.map((b) => b.id)).toEqual(['gebrochen', 'luecken', 'nullstellen'])
    for (const level of LEVELS) expect(CURVE_PLAYABLE_COMBOS[level]).toContain('gebrochen+luecken')
    expect(CURVE_PLAYABLE_COMBOS[2]).not.toContain('gebrochen+luecken+nullstellen')
    expect(CURVE_PLAYABLE_COMBOS[3]).toContain('gebrochen+luecken+nullstellen')
  })

  it('fragt bis Stufe 2 eine Frage, ab Stufe 3 etwa jede zweite Nummer beide', () => {
    for (let s = 1; s <= 100; s++) expect(curvePlan('luecken', 2, s)).toEqual(['luecken'])
    const both = Array.from({ length: 400 }, (_, i) => curvePlan('nullstellen', 4, i + 1).length === 2).filter(Boolean).length
    expect(both).toBeGreaterThan(150)
    expect(both).toBeLessThan(250)
  })

  it('zieht nur Nummern, deren Fragen angekreuzt sind', () => {
    for (const level of LEVELS) {
      for (let i = 0; i < 40; i++) {
        const only = nextCurveSeed(level, new Set(['gebrochen', 'nullstellen']))
        expect(seedBlock(only)?.block).toBe('nullstellen')
        expect(buildCurveTask({ level, seed: only }).questions).toEqual(['nullstellen'])
      }
    }
    const blocks = new Set(Array.from({ length: 60 }, () => seedBlock(nextCurveSeed(3))?.block))
    expect(blocks).toEqual(new Set(['luecken', 'nullstellen']))
  })

  it('baut dieselbe Nummer immer gleich', () => {
    const ref = { level: 4 as Level, seed: blockSeed('luecken', 4711) }
    expect(buildCurveTask(ref).functionLatex).toBe(buildCurveTask(ref).functionLatex)
    expect(curveForm(ref)).toBe(buildCurveTask(ref).form)
  })
})

describe.each(LEVELS)('Funktion untersuchen, Stufe %i', (level) => {
  it.each(setsAt(level).map((qs) => [qs.join('+'), qs] as const))('%s: Funktion, Lücken und Nullstellen stimmen mit der angezeigten Funktion', (_name, qs) => {
    for (const t of tasksOf(level, qs)) {
      const f = rhs(t)
      const id = `${t.functionLatex} (${t.ref.seed})`
      // Schreibweise = Funktion der Engine
      expect(writingPoly(t.numWriting), id).toEqual(sidePoly(t.fn.num))
      for (const x of SAMPLES) if (Number.isFinite(fnValue(t.fn, x))) expect(close(at(f, x), fnValue(t.fn, x)), id).toBe(true)
      const excluded = excludedOf(f)
      expect(excluded, id).toEqual(t.analysis.gaps.map((g) => g.at))
      for (const g of t.analysis.gaps) {
        const k = orderAt(f, g.at)
        if (g.kind === 'hebbar') expect(k, id).toBeGreaterThanOrEqual(0)
        else expect(k, id).toBe(-g.order)
      }
      // Nullstellen: f = 0 genau dort (ganze Zahlen in D_f), Ordnung numerisch
      const zeros = Array.from({ length: 19 }, (_, i) => i - 9).filter((a) => !excluded.includes(a) && Math.abs(at(f, a)) < 1e-9)
      expect(zeros, id).toEqual(t.analysis.zeros.map((z) => z.at))
      for (const z of t.analysis.zeros) expect(orderAt(f, z.at), id).toBe(z.order)
    }
  })

  it.each(setsAt(level).map((qs) => [qs.join('+'), qs] as const))('%s: richtige Antworten stimmen, falsche nicht', (_name, qs) => {
    for (const t of tasksOf(level, qs)) {
      const f = rhs(t)
      const id = `${t.functionLatex} (${t.ref.seed})`
      for (const step of t.steps) {
        expect(step.choices.length, `${id} ${step.id}`).toBeGreaterThanOrEqual(3)
        expect(step.choices.filter((c) => c.correct).length).toBe(1)
        expect(new Set(step.choices.map((c) => c.content)).size, `${id} ${step.id}`).toBe(step.choices.length)
        for (const c of step.choices) if (!c.correct) expect(CURVE_ERROR_RULES.some((r) => r.id === c.errorRuleId), `${id} ${c.errorRuleId}`).toBe(true)
        const correct = step.choices.find((c) => c.correct)!
        const wrongs = step.choices.filter((c) => !c.correct)
        if (step.id.startsWith('zerlegen')) {
          // Zerlegung = das gegebene Polynom; jede falsche Zerlegung ist ein anderes Polynom
          const given = parse(step.question.match(/\$(.*)\$/)![1])
          const ok = parse(formulaOf(correct.content))
          for (const x of SAMPLES) expect(close(at(ok, x), at(given, x)), `${id} ${correct.content}`).toBe(true)
          for (const w of wrongs) {
            const e = parse(formulaOf(w.content))
            expect(SAMPLES.some((x) => !close(at(e, x), at(given, x))), `${id} ${w.content}`).toBe(true)
          }
        } else if (step.id === 'definition') {
          expect(domainSet(correct.content), id).toEqual(excludedOf(f))
        } else if (step.id === 'kuerzen') {
          const ok = parse(formulaOf(correct.content))
          for (const x of SAMPLES) if (Number.isFinite(at(f, x))) expect(close(at(ok, x), at(f, x)), `${id} ${correct.content}`).toBe(true)
          for (const w of wrongs) {
            const e = parse(formulaOf(w.content))
            expect(SAMPLES.some((x) => Number.isFinite(at(f, x)) && !close(at(e, x), at(f, x))), `${id} ${w.content}`).toBe(true)
          }
        } else if (step.id.startsWith('wert')) {
          const a = Number(step.question.match(/x \\to (-?\d+)/)![1])
          const v = at(parse(formulaOf(correct.content)), 0)
          expect(close(v, limitAt(f, a), 1e-4), `${id} ${correct.content}`).toBe(true)
          // die Erklärung setzt in die angezeigte gekürzte Form ein; „nur in den Zähler eingesetzt“ passt zu dieser Form
          const reduced = step.explanation.detailed.match(/ist \$f\(x\) = (.*?)\$\. Diese Form/)![1]
          expect(close(at(parse(reduced), a), v), `${id} ${reduced}`).toBe(true)
          const parts = fracParts(reduced)
          const inserted = step.explanation.detailed.match(/einsetzen: \$(.*?)\$\./)![1].split(' = ')[0]
          expect(close(at(parse(inserted), 0), v), `${id} ${inserted}`).toBe(true)
          if (parts) expect(close(at(parse(fracParts(inserted)!.num), 0), at(parse(parts.num), a)), `${id} ${inserted}`).toBe(true)
          for (const w of wrongs.filter((c) => c.errorRuleId === 'unt-value-numerator')) {
            expect(parts, `${id}: ohne Nenner kein „nur in den Zähler“`).not.toBeNull()
            expect(close(at(parse(formulaOf(w.content)), 0), parts!.sign * at(parse(parts!.num), a)), `${id} ${w.content}`).toBe(true)
          }
        } else if (step.id.startsWith('luecke')) {
          const a = Number(step.question.match(/x = (-?\d+)/)![1])
          const k = orderAt(f, a)
          expect(correct.content, id).toBe(k >= 0 ? 'hebbare Lücke' : `Pol ${-k}. Ordnung`)
        } else if (step.id === 'nullstellen') {
          const listed = [...correct.content.matchAll(/x = (-?\d+)\$ \((\d)\. Ordnung\)/g)].map((m) => [Number(m[1]), Number(m[2])])
          expect(listed, id).toEqual(t.analysis.zeros.map((z) => [z.at, z.order]))
        }
      }
    }
  })

  it.each(setsAt(level).map((qs) => [qs.join('+'), qs] as const))('%s: Texte und Formeln lassen sich setzen', (_name, qs) => {
    for (const t of tasksOf(level, qs, 60)) {
      expect(latexProblem(t.functionLatex, { checkUgly: false }), t.functionLatex).toBeNull()
      for (const step of t.steps) {
        for (const text of [step.question, step.hint, step.explanation.detailed, step.explanation.short, ...step.choices.map((c) => c.content)]) {
          for (const seg of parseRichText(text).flat()) if (seg.kind === 'math') expect(latexProblem(seg.latex, { checkUgly: false }), text).toBeNull()
        }
      }
    }
  })

  it.each(setsAt(level).map((qs) => [qs.join('+'), qs] as const))('%s: Abwechslung (100 Formen unter 200, keine über 3 %%)', (_name, qs) => {
    const stats = varietyStats(tasksOf(level, qs).map((t) => t.form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})

describe('Funktion untersuchen: typische Fehler und Karten', () => {
  it('jeder Fehler kommt in den Aufgaben vor und steht auf genau einer Karte', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const qs of setsAt(level)) for (const t of tasksOf(level, qs, 120)) for (const s of t.steps) for (const c of s.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
    for (const rule of CURVE_ERROR_RULES) {
      expect(seen.has(rule.id), rule.id).toBe(true)
      const cards = CURVE_CARD_LIST.filter((c) => c.errors.includes(rule.id))
      expect(cards.map((c) => c.id), rule.id).toEqual([rule.card])
    }
    for (const card of CURVE_CARD_LIST) for (const id of card.errors) expect(CURVE_ERROR_RULES.some((r) => r.id === id), id).toBe(true)
  })

  it('jede Karte der Schritte gibt es, und die Beispiele zeigen ihre Karte', () => {
    const ids = new Set(CURVE_CARD_LIST.map((c) => c.id))
    for (const level of LEVELS) for (const qs of setsAt(level)) for (const t of tasksOf(level, qs, 30)) for (const id of t.cards) expect(ids.has(id), id).toBe(true)
    for (const card of CURVE_CARD_LIST) {
      for (const e of card.examples) {
        if (!('unt' in e)) throw new Error('kein Beispiel der Engine')
        const t = buildCurveTask({ level: e.unt.level, seed: blockSeed(e.unt.questions[0], e.unt.seed) }, e.unt.questions)
        expect(t.cards, `${card.id} ${t.functionLatex}`).toContain(card.id)
      }
    }
  })

  it('Lücken und Nullstellen der Engine an Beispielen', () => {
    const an = analyze({ num: { c: 1, lins: [{ root: 1, mult: 2 }, { root: -2, mult: 1 }] }, den: { c: 1, lins: [{ root: 1, mult: 1 }, { root: 3, mult: 2 }] } })
    expect(an.gaps).toEqual([
      { at: 1, kind: 'hebbar', order: 0, numMult: 2, denMult: 1 },
      { at: 3, kind: 'pol', order: 2, numMult: 0, denMult: 2 },
    ])
    expect(an.zeros).toEqual([{ at: -2, order: 1 }])
  })
})
