import { describe, expect, it } from 'vitest'
import { inSetAt, ptValue, sameSet, samplesInAt } from '../analysis/interval.ts'
import { inverseRangesContent } from '../analysis/inverseTasks.ts'
import { PARAM_REF, paramEnv } from '../analysis/param.ts'
import { entryAnswer, examState, gradeExam, itemsOf, totalPoints, truthOf } from '../exam/grade.ts'
import type { ExamAnswers, ExamTask } from '../exam/types.ts'
import { cardById } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { varietyStats } from '../tasks/variety.ts'
import { mathErrorInfo, mathExamTask } from './index.ts'
import { EXAM_FAMILIES, INVERSE_FN_EXAM_TASK, setOf } from './inverseFunction.ts'

// Klausuraufgabe „Umkehrfunktion“ (M13 Schritt 5a-2a): dieselben Prüfungen wie für die anderen Mathe-Klausuraufgaben
// (mathExam.test.ts), dazu die Gegenprobe an der angezeigten Funktion (Definitionsbereich, Wertemenge, Umkehrfunktion mit
// Kommazahlen), Eintippen der Umkehrfunktion und Folgefehler bei Definitions- und Wertebereich von f^{-1}. Die Grenzwerte an
// den Rändern prüft analysis/edges.test.ts. Seit Schritt 5a-2b auch mit Parameter: Gegenprobe für mehrere Werte des Parameters.

const SEEDS = Array.from({ length: 80 }, (_, i) => i + 1)
const examTask = (seed: number) => mathExamTask(INVERSE_FN_EXAM_TASK, seed)!
const truthAnswers = (task: ExamTask): Record<string, string> => Object.fromEntries([...truthOf(task)].map(([id, t]) => [id, t.option.id]))
const formulaOf = (content: string) => /^\$([^$]+)\$$/.exec(content.trim())?.[1] ?? null
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))

function exprOf(latex: string): Expr {
  const parsed = parseLatex(latex)
  if (!parsed.ok) throw new Error(`nicht lesbar: ${latex} (${parsed.message})`)
  return parsed.expr
}
const functionOf = (task: ExamTask) => exprOf(task.givenLatex.replace(/^f\(x\) = /, ''))
// Parameter der Aufgabe (aus der Angabe) und die Werte, für die nachgeprüft wird
const paramOf = (task: ExamTask): string | null => /Parameter \$([ak]) > 0\$/.exec(task.intro)?.[1] ?? null
const valuesOf = (task: ExamTask) => (paramOf(task) ? [0.31, 1.4, PARAM_REF, 7.5] : [PARAM_REF])
const inverseOf = (content: string) => exprOf(formulaOf(content)!.replace(/^f\^\{-1\}\(x\) = /, ''))
const slug = (id: string) => id.slice(2)
const itemBySlug = (task: ExamTask, name: string) => itemsOf(task).find((it) => slug(it.id) === name) ?? null

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\+ -|- -/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
  }
}

const PROMPTS = {
  definition: 'Bestimme den maximalen Definitionsbereich $D_f$.',
  rand: 'Untersuche das Verhalten von $f$ an den Rändern des Definitionsbereichs.',
  monotonie: 'Untersuche $f$ auf Monotonie und Umkehrbarkeit.',
  wertemenge: 'Bestimme die Wertemenge $W_f$.',
  umkehrfunktion: 'Bestimme die Umkehrfunktion $f^{-1}$.',
  bereiche: 'Gib Definitions- und Wertebereich von $f^{-1}$ an.',
}

describe('Klausuraufgabe Umkehrfunktion', () => {
  it('Punkte wie in der Klausur (4 bis 12), Teile wie in den Altklausuren, Fragen vollständig und lesbar, alles richtig gibt alle Punkte', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const max = totalPoints(task)
      expect(max, task.form).toBeGreaterThanOrEqual(4)
      expect(max, task.form).toBeLessThanOrEqual(12)
      expect(task.title).toBe('Umkehrfunktion')
      expect(task.note).toBe('Ohne Taschenrechner.')
      expect(task.givenLatex).toMatch(/^f\(x\) = /)
      expect(latexProblem(task.givenLatex, { checkUgly: false }), task.givenLatex).toBeNull()
      expect(task.parts.map((p) => p.id)).toEqual(task.parts.map((_, i) => String.fromCharCode(97 + i)))
      // Reihenfolge wie in der Klausur; Definitionsbereich und Wertemenge nur, wenn sie nicht ganz ℝ sind
      const prompts = task.parts.map((p) => p.prompt)
      const expected = Object.values(PROMPTS).filter((p) => prompts.includes(p))
      expect(prompts, task.form).toEqual(expected)
      for (const required of [PROMPTS.rand, PROMPTS.monotonie, PROMPTS.umkehrfunktion, PROMPTS.bereiche]) expect(prompts).toContain(required)
      for (const part of task.parts) {
        expect(part.items.length).toBeGreaterThan(0)
        expect(part.items.reduce((s, it) => s + it.points, 0), `${task.form} ${part.id}`).toBe(part.points)
        expect(part.items.every((it) => it.id.startsWith(`${part.id}-`)), part.id).toBe(true)
      }
      for (const [id, { build }] of truthOf(task)) {
        const item = itemsOf(task).find((x) => x.id === id)!
        expectRenderable(item.question, id)
        expectRenderable(build.explanation.detailed, id)
        expect(item.paperFirst, id).toBe(true)
        expect(build.options.length, `${task.form} ${id}`).toBeGreaterThanOrEqual(3)
        expect(new Set(build.options.map((o) => o.id)).size).toBe(build.options.length)
        for (const o of build.options) {
          expectRenderable(o.content, id)
          if (o.errorRuleId) expect(mathErrorInfo(o.errorRuleId)?.why, o.errorRuleId).toBeDefined()
        }
        for (const c of item.cards) expect(cardById(c), `${id}: ${c}`).toBeDefined()
      }
      // Ergebnis nur bei der Umkehrfunktion
      expect(itemsOf(task).filter((it) => it.final).map((it) => slug(it.id))).toEqual(['umkehrfunktion'])
      expect(gradeExam(task, truthAnswers(task)).points, task.form).toBe(max)
    }
  })

  it('Gegenprobe an der angezeigten Funktion: Definitionsbereich, Wertemenge, Umkehrfunktion, Bereiche von f⁻¹', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const truth = truthOf(task)
      const f = functionOf(task)
      const optionOf = (name: string) => {
        const item = itemBySlug(task, name)
        return item ? truth.get(item.id)!.option : null
      }
      const D = optionOf('definition') ? setOf(optionOf('definition')!)! : null
      const W = optionOf('wertemenge') ? setOf(optionOf('wertemenge')!)! : null
      const g = inverseOf(optionOf('umkehrfunktion')!.content)
      const domain = D ?? [{ lo: { kind: 'inf', sign: -1 }, loIn: false, hi: { kind: 'inf', sign: 1 }, hiIn: false } as const]
      // mit Parameter für mehrere Werte (Grenzen mit Parameter bei diesem Wert)
      for (const pv of valuesOf(task)) {
        const env = paramEnv(pv)
        const where = `${task.givenLatex} (Parameter ${pv})`
        // D: f ist genau dort definiert (Raster, ohne Stellen nah an einem Rand)
        if (D) {
          for (let k = -80; k <= 80; k++) {
            const x = k * 0.137 + 0.0071
            const near = D.some((i) => [i.lo, i.hi].some((p) => p.kind !== 'inf' && Math.abs(x - ptValue(p, pv)) < 1e-3))
            if (near) continue
            expect(Number.isFinite(evaluate(f, { ...env, x })), `${where}: f(${x}), D = ${optionOf('definition')!.content}`).toBe(inSetAt(D, x, pv))
          }
        }
        // Umkehrfunktion: f^{-1}(f(x)) = x im Definitionsbereich
        for (const x of samplesInAt(domain, pv, 4)) {
          const y = evaluate(f, { ...env, x })
          if (!Number.isFinite(y) || Math.abs(y) > 1e6) continue
          expect(close(evaluate(g, { ...env, x: y }), x), `${where}: f^{-1}(f(${x}))`).toBe(true)
        }
        // W: jede Zahl in W kommt heraus (f(f^{-1}(y)) = y), Zahlen außerhalb nicht
        if (W) {
          for (const y of samplesInAt(W, pv, 4)) {
            const x = evaluate(g, { ...env, x: y })
            expect(Number.isFinite(x) && (!D || inSetAt(D, x, pv)) && close(evaluate(f, { ...env, x }), y), `${where}: ${y} in W`).toBe(true)
          }
          for (let k = -60; k <= 60; k++) {
            const y = k * 0.211 + 0.0037
            if (inSetAt(W, y, pv) || W.some((i) => [i.lo, i.hi].some((p) => p.kind !== 'inf' && Math.abs(y - ptValue(p, pv)) < 1e-3))) continue
            const x = evaluate(g, { ...env, x: y })
            const hit = Number.isFinite(x) && (!D || inSetAt(D, x, pv)) && close(evaluate(f, { ...env, x }), y)
            expect(hit, `${where}: ${y} liegt nicht in W`).toBe(false)
          }
        }
      }
      // Bereiche von f^{-1}: getauscht
      const ranges = optionOf('bereiche')!
      if (D && W) expect(ranges.content).toBe(inverseRangesContent(W, D))
    }
  })

  it('falsche Antworten sind nie gleichwertig zur richtigen', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      for (const [id, { build, option }] of truthOf(task)) {
        const wrongs = build.options.filter((o) => o.id !== option.id)
        if (slug(id) === 'umkehrfunktion') {
          const g = inverseOf(option.content)
          const W = setOf(truthOf(task).get(itemBySlug(task, 'wertemenge')?.id ?? '')?.option ?? { id: '', content: '' })
          for (const w of wrongs) {
            const latex = formulaOf(w.content)!.replace(/^f\^\{-1\}\(x\) = /, '')
            const h = exprOf(latex)
            // für jeden Wert des Parameters verschieden
            for (const pv of valuesOf(task)) {
              const env = paramEnv(pv)
              const ys = W ? samplesInAt(W, pv, 4) : [-2.7, -0.6, 0.9, 2.2, -1.3, 1.6]
              const differs = ys.some((y) => {
                const a = evaluate(g, { ...env, x: y })
                // „nicht getauscht“ steht in y: als Funktion von x nirgends gleich
                const b = evaluate(h, { ...env, x: y })
                return Number.isFinite(a) && (!Number.isFinite(b) || !close(a, b))
              })
              expect(differs, `${task.form} ${id} (Parameter ${pv}): ${w.content}`).toBe(true)
            }
          }
        }
        if (slug(id) === 'definition' || slug(id) === 'wertemenge') {
          const right = setOf(option)!
          for (const w of wrongs) expect(sameSet(setOf(w)!, right), `${task.form} ${id}: ${w.content}`).toBe(false)
        }
      }
    }
  })

  it('keine Frage zeigt das Ergebnis einer früheren Frage desselben Teils', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const truth = truthOf(task)
      for (const part of task.parts)
        for (const [i, earlier] of part.items.entries()) {
          const content = truth.get(earlier.id)!.option.content.trim()
          const formula = formulaOf(content)
          const rhs = formula ? formula.split(' = ').at(-1)!.trim() : null
          for (const later of part.items.slice(i + 1)) {
            if (rhs && rhs.replace(/\s/g, '').length >= 8) expect(later.question, `${task.form} ${earlier.id} → ${later.id}`).not.toContain(rhs)
            expect(later.question).not.toContain(content)
          }
        }
    }
  })

  it('Abwechslung: mindestens 100 Formen unter 200 Aufgaben, keine über 3 %; alle Familien, oft mit Lücke', () => {
    const tasks = Array.from({ length: 200 }, (_, i) => examTask(1000 + i))
    const stats = varietyStats(tasks.map((t) => t.form!))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
    const families = new Set(tasks.map((t) => t.form!.split('|')[1].split(':')[1]))
    expect([...families].sort()).toEqual([...new Set(EXAM_FAMILIES)].sort())
    // die Falle der Klausur: eine Lücke im Definitionsbereich (Frage zur Lücke)
    const withGap = tasks.filter((t) => itemBySlug(t, 'luecke')).length
    expect(withGap / tasks.length).toBeGreaterThan(0.35)
  })

  it('Eintippen: richtige Umkehrfunktion (auch anders geschrieben) gibt alle Punkte, typische Fehler werden erkannt', () => {
    let errors = 0
    // dazu Nummern, bei denen eine falsche Antwort auch aus einem Fehler beim Auflösen kommt (58: (2 − x)/(x + 1) ist Kehrwert
    // und vertauschter Bruch; 96: −1/ln x ist Spiegelbild und Kehrwert): Es zählt der Fehler, den die Antwort nennt
    for (const seed of [...SEEDS, 96]) {
      const task = examTask(seed)
      const truth = truthOf(task)
      const item = itemBySlug(task, 'umkehrfunktion')!
      const { build, option } = truth.get(item.id)!
      expect(build.entries!.groups).toEqual([{ shape: 'term', label: 'f^{-1}(x) =', count: 1, name: 'Deine Umkehrfunktion' }])
      // mit Parameter: seine Taste auf der Tastatur
      expect(build.entries!.keyboard).toEqual(paramOf(task) ? { kind: 'inverse', param: paramOf(task) } : { kind: 'inverse' })
      expect(build.entries!.check([['']]).kind).toBe('unreadable')
      const rhs = formulaOf(option.content)!.replace(/^f\^\{-1\}\(x\) = /, '')
      for (const typed of [rhs, `\\frac{${rhs} + ${rhs}}{2}`]) {
        const answers: ExamAnswers = { ...truthAnswers(task), [item.id]: entryAnswer([[typed]]) }
        expect(gradeExam(task, answers).points, `${task.form}: ${typed}`).toBe(totalPoints(task))
      }
      for (const wrong of build.options.filter((o) => o.errorRuleId)) {
        const typed = formulaOf(wrong.content)!.replace(/^f\^\{-1\}\(x\) = /, '')
        const state = examState(task, { ...truthAnswers(task), [item.id]: entryAnswer([[typed]]) }).find((s) => s.item.id === item.id)!
        expect(state.chosen?.errorRuleId, `${task.form}: ${wrong.content}`).toBe(wrong.errorRuleId)
        expect(state.chosen?.id.startsWith('eingabe:')).toBe(true)
        errors++
      }
    }
    expect(errors).toBeGreaterThan(40)
  })

  it('mit Parameter (M13 Schritt 5a-2b): gut ein Drittel, Angabe mit a > 0 bzw. k > 0, Buchstabe in den Antworten', () => {
    const tasks = Array.from({ length: 200 }, (_, i) => examTask(2000 + i))
    const withParam = tasks.filter((t) => paramOf(t))
    expect(withParam.length / tasks.length).toBeGreaterThan(0.25)
    expect(withParam.length / tasks.length).toBeLessThan(0.5)
    for (const task of withParam) {
      const p = paramOf(task)!
      expect(task.intro).toBe(`Gegeben ist für einen Parameter $${p} > 0$ die Funktion`)
      expect(task.givenLatex, task.form).toContain(p)
      const truth = truthOf(task)
      // die Umkehrfunktion enthält den Parameter; die Karte „Funktionen mit Parameter“ steht bei jeder Frage
      expect(truth.get(itemBySlug(task, 'umkehrfunktion')!.id)!.option.content, task.form).toContain(p)
      for (const item of itemsOf(task)) expect(item.cards, `${task.form} ${item.id}`).toContain('fkt-parameter')
    }
    for (const task of tasks.filter((t) => !paramOf(t))) {
      expect(task.intro).toBe('Gegeben ist die Funktion')
      for (const item of itemsOf(task)) expect(item.cards).not.toContain('fkt-parameter')
    }
  })

  it('Folgefehler: mit eigenem D_f und W_f weitergerechnet gibt Definitions- und Wertebereich von f⁻¹ voll', () => {
    let checked = 0
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const def = itemBySlug(task, 'definition')
      const range = itemBySlug(task, 'wertemenge')
      const ranges = itemBySlug(task, 'bereiche')!
      if (!def && !range) continue
      expect(ranges.dependsOn).toEqual([def?.id, range?.id].filter(Boolean))
      const truth = truthOf(task)
      const part = task.parts.find((p) => p.items.includes(ranges))!
      for (const source of [def, range].filter((x) => x !== null)) {
        const right = truth.get(source.id)!.option
        const wrong = truth.get(source.id)!.build.options.find((o) => o.id !== right.id)!
        const answers: Record<string, string> = { ...truthAnswers(task), [source.id]: wrong.id }
        const state = examState(task, answers).find((s) => s.item.id === ranges.id)!
        const ownD = source === def ? setOf(wrong)! : setOf(truth.get(def?.id ?? '')?.option ?? { id: '', content: '' })
        const ownW = source === range ? setOf(wrong)! : setOf(truth.get(range?.id ?? '')?.option ?? { id: '', content: '' })
        expect(state.build!.expected, `${task.form}: ${wrong.content}`).not.toBe(state.build!.correct)
        if (ownD && ownW) expect(state.build!.expected).toBe(inverseRangesContent(ownW, ownD))
        // mit dem eigenen Ergebnis weitergerechnet: voll; die ganz richtige Antwort: auch voll
        const result = (id: string) => gradeExam(task, { ...answers, [ranges.id]: id }).parts.find((p) => p.part.id === part.id)!.points
        expect(result(state.build!.expected), `${task.form}`).toBe(part.points)
        expect(result(state.build!.correct)).toBe(part.points)
        const other = state.build!.options.find((o) => o.id !== state.build!.expected && o.id !== state.build!.correct)!
        expect(result(other.id)).toBe(0)
        checked++
      }
    }
    expect(checked).toBeGreaterThan(SEEDS.length / 2)
  })

  it('Ergebnis des Teils: richtige Umkehrfunktion gibt den ganzen Teil, auch nach einem falschen Schritt beim Auflösen', () => {
    for (const seed of SEEDS.slice(0, 30)) {
      const task = examTask(seed)
      const truth = truthAnswers(task)
      const final = itemBySlug(task, 'umkehrfunktion')!
      const part = task.parts.find((p) => p.items.includes(final))!
      const step = part.items[0]
      expect(step.final).toBeUndefined()
      const wrongOf = (id: string) => truthOf(task).get(id)!.build.options.find((o) => o.id !== truth[id])!.id
      const result = (answers: ExamAnswers) => gradeExam(task, answers).parts.find((p) => p.part.id === part.id)!.points
      expect(result({ ...truth, [step.id]: wrongOf(step.id) }), task.form).toBe(part.points)
      expect(result({ ...truth, [final.id]: wrongOf(final.id) }), task.form).toBe(part.points - final.points)
    }
  })
})
