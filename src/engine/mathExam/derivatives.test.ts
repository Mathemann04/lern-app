import { describe, expect, it } from 'vitest'
import { variablesOf } from '../check/answer.ts'
import { derive } from '../derive/derive.ts'
import { entryAnswer, examState, gradeExam, itemsOf, totalPoints, truthOf } from '../exam/grade.ts'
import type { ExamAnswers, ExamTask } from '../exam/types.ts'
import { parseRichText } from '../explain/richText.ts'
import { subterms } from '../expr/compare.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { splitFactors } from '../guided/plan.ts'
import { parseLatex } from '../parse/latex.ts'
import { varietyStats } from '../tasks/variety.ts'
import { DERIV_EXAM_TASK } from './derivatives.ts'
import { mathErrorInfo, mathExamTask } from './index.ts'

// Klausuraufgabe „Ableitungen“ (M13 Schritt 4b-1): dieselben Prüfungen wie für die anderen Mathe-Klausuraufgaben
// (mathExam.test.ts), dazu die Gegenprobe jedes Schritts an der angezeigten Formel und das Eintippen ganzer Ableitungen

const SEEDS = Array.from({ length: 80 }, (_, i) => i + 1)
// Bauen rechnet je Funktion den Rechenweg mit allen typischen Fehlern; auf den Rechnern von GitHub dauert das länger
const SLOW = 240_000

const examTask = (seed: number) => mathExamTask(DERIV_EXAM_TASK, seed)!
const truthAnswers = (task: ExamTask): Record<string, string> => Object.fromEntries([...truthOf(task)].map(([id, t]) => [id, t.option.id]))
const formulaOf = (content: string) => /^\$([^$]+)\$$/.exec(content.trim())?.[1] ?? null

function exprOf(latex: string): Expr {
  const parsed = parseLatex(latex)
  if (!parsed.ok) throw new Error(`nicht lesbar: ${latex} (${parsed.message})`)
  return parsed.expr
}
const functionOf = (prompt: string) => exprOf(formulaOf(prompt)!.replace(/^f\(x\) = /, ''))

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\+ -|- -/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
  }
}

// Stellen zum Vergleichen (fein, damit auch enge Definitionsbereiche wie bei arccos(2x + 8) Stellen haben)
const GRID = Array.from({ length: 641 }, (_, i) => -8 + i * 0.025 + 0.00731)

// Ableitung numerisch, unabhängig von der Engine: zentraler Differenzenquotient mit Richardson-Extrapolation; null an Stellen,
// an denen das nicht stabil ist (Rand des Definitionsbereichs, Pol, riesige Werte)
function slope(f: Expr, at: number, v = 'x'): number | null {
  const q = (h: number) => (evaluate(f, { [v]: at + h }) - evaluate(f, { [v]: at - h })) / (2 * h)
  const h = 1e-3
  const [d1, d2, d4] = [q(h), q(h / 2), q(h / 4)]
  const r1 = (4 * d2 - d1) / 3
  const r2 = (4 * d4 - d2) / 3
  if (![r1, r2].every(Number.isFinite) || Math.abs(r2) > 1e6) return null
  return Math.abs(r1 - r2) <= 1e-7 * Math.max(1, Math.abs(r2)) ? r2 : null
}

const near = (a: number, b: number, tol = 1e-5) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b))

// Der abgeleitete Term einer Frage, wie er in der Frage steht (null: das Ergebnis eines ganzen Teils oder Summanden)
function subjectOf(question: string, slug: string): { expr: Expr; v: string } | null {
  const summand = /^Leite den Summanden \$(.+)\$ ab\.$/.exec(question)
  if (summand) return { expr: exprOf(summand[1]), v: 'x' }
  if (slug === 'aussen') return { expr: exprOf(/ist dann \$([^$]+)\$/.exec(question)![1]), v: 'u' }
  const name = slug === 'u' || slug === 'innen' ? 'u' : slug === 'v' ? 'v' : null
  if (!name) return null
  return { expr: exprOf(new RegExp(`\\$${name} = ([^$]+)\\$`).exec(question)![1]), v: 'x' }
}

const slugOf = (id: string) => id.split('-').slice(-1)[0]
// Konstanten der Fallen (ln 3, π², e^π, √2, arctan 2 …) und x^e, x^π, π^x, wie sie gesetzt werden
const TRAP = /\\ln [235]|\\ln \\pi|\\pi\^\{[23x]\}|e\^\{(\\pi|2)\}|\\sqrt\{([23]|\\pi)\}|\\arctan 2|\\arctan\(\\sqrt\{\\pi\}\)|x\^\{(e|\\pi)\}/
// Ergebnis eines Summanden: „a-2“ (eine Frage) oder „a-1-ergebnis“ (Rechenweg)
const isSummandResult = (id: string) => /^[a-c]-\d+(-ergebnis|-ableitung)?$/.test(id)

describe('Klausuraufgabe Ableitungen', () => {
  it(
    'Punkte wie in der Klausur (5 bis 11), drei Teile, Fragen vollständig und lesbar, alles richtig gibt alle Punkte',
    () => {
      for (const seed of SEEDS) {
        const task = examTask(seed)
        const max = totalPoints(task)
        expect(max, task.form).toBeGreaterThanOrEqual(5)
        expect(max, task.form).toBeLessThanOrEqual(11)
        expect(task.parts.map((p) => p.id)).toEqual(['a', 'b', 'c'])
        expect(task.title).toBe('Ableitungen')
        expect(task.note).toBe('Vereinfachen ist nicht verlangt.')
        for (const part of task.parts) {
          expect(part.items.length, `${task.form} ${part.id}`).toBeGreaterThan(0)
          expect(part.items.reduce((s, it) => s + it.points, 0), `${task.form} ${part.id}`).toBe(part.points)
          expectRenderable(part.prompt, part.id)
          expect(part.prompt).toMatch(/^\$f\(x\) = /)
        }
        expectRenderable(task.intro, task.form!)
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
        }
        expect(gradeExam(task, truthAnswers(task)).points, task.form).toBe(max)
      }
    },
    SLOW,
  )

  it('Gegenprobe: jede richtige Antwort ist die Ableitung des Terms in ihrer Frage, zusammen die Ableitung von f (numerisch)', () => {
    let steps = 0
    let sums = 0
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const truth = truthOf(task)
      for (const part of task.parts) {
        const f = functionOf(part.prompt)
        const correct = (id: string) => exprOf(formulaOf(truth.get(id)!.option.content)!)
        // Schritte: Ableitung des Terms aus der Frage
        for (const item of part.items) {
          const subject = subjectOf(item.question, slugOf(item.id))
          if (!subject) continue
          const answer = correct(item.id)
          let compared = 0
          for (const at of subject.v === 'u' ? GRID.map((x) => x / 4) : GRID) {
            const d = slope(subject.expr, at, subject.v)
            const a = evaluate(answer, { [subject.v]: at })
            if (d === null || !Number.isFinite(a)) continue
            expect(near(a, d), `${task.form} ${item.id}: ${item.question} bei ${at}: ${a} statt ${d}`).toBe(true)
            compared++
          }
          // eine Konstante (ln 3) hat die Ableitung 0
          if (!variablesOf(subject.expr).has(subject.v)) expect(truth.get(item.id)!.option.content, item.id).toBe('$0$')
          expect(compared, `${task.form} ${item.id}`).toBeGreaterThanOrEqual(3)
          steps++
        }
        // ganze Ableitung: das Ergebnis des Teils bzw. die Summe der Summanden (lineare Summanden fragt die App nicht ab: der
        // Unterschied ist dann eine feste Zahl)
        const final = part.items.find((it) => it.final)
        const results = final ? [final.id] : part.items.filter((it) => isSummandResult(it.id)).map((it) => it.id)
        if (!final) sums++
        expect(results.length, `${task.form} ${part.id}`).toBeGreaterThan(0)
        const total = results.map(correct)
        // Unterschied je Stelle, mit der Größe der Werte (nahe einem Pol sind beide groß)
        const gaps: { gap: number; size: number }[] = []
        for (const at of GRID) {
          const d = slope(f, at)
          const a = total.reduce((s, e) => s + evaluate(e, { x: at }), 0)
          if (d === null || !Number.isFinite(a) || Math.abs(d) > 1e4) continue
          gaps.push({ gap: d - a, size: Math.max(1, Math.abs(d), Math.abs(a)) })
        }
        expect(gaps.length, `${task.form} ${part.id}`).toBeGreaterThanOrEqual(3)
        // Vergleich mit der genauesten Stelle (kleinste Werte)
        const ref = gaps.reduce((best, g) => (g.size < best.size ? g : best))
        for (const { gap, size } of gaps) expect(Math.abs(gap - ref.gap) <= 1e-5 * (size + ref.size), `${task.form} ${part.id}: ${part.prompt} (${gap} statt ${ref.gap})`).toBe(true)
        if (final) expect(Math.abs(ref.gap), `${task.form} ${part.id}`).toBeLessThan(1e-5 * ref.size)
      }
    }
    expect(steps).toBeGreaterThan(SEEDS.length * 3)
    expect(sums).toBeGreaterThan(SEEDS.length / 4)
  })

  it('falsche Antworten sind nie gleichwertig zur richtigen', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      for (const [id, { build, option }] of truthOf(task)) {
        const right = exprOf(formulaOf(option.content)!)
        const v = variablesOf(right).has('u') ? 'u' : 'x'
        const points = v === 'u' ? GRID.map((x) => x / 4) : GRID
        for (const wrong of build.options.filter((o) => o.id !== option.id)) {
          const w = exprOf(formulaOf(wrong.content)!)
          const differs = points.some((at) => {
            const a = evaluate(right, { [v]: at })
            const b = evaluate(w, { [v]: at })
            return Number.isFinite(a) && Number.isFinite(b) && !near(a, b, 1e-6)
          })
          expect(differs, `${task.form} ${id}: ${wrong.content} wie ${option.content}`).toBe(true)
        }
      }
    }
  })

  it('wie in der Klausur: Konstante als Falle in jeder Aufgabe, nur Bausteine der Klausur, a) zwei und b), c) drei Regeln ineinander', () => {
    const forbidden = new Set(['sinh', 'cosh', 'tanh', 'arsinh', 'arcosh', 'artanh'])
    const shapes = new Set<string>()
    // dazu Nummern, deren einzige Falle in einem linearen Summanden steht (ln 3 · x)
    for (const seed of [...SEEDS, 91, 478, 690, 874, 914]) {
      const task = examTask(seed)
      const kinds = task.form!.split('|').slice(1)
      expect(kinds.map((k) => k.split(':')[0].slice(0, 3)), task.form).toEqual(['l3-', 'l4-', 'l4-'])
      expect(kinds.some((k) => /:(konstante|faktor|x-hoch-e)$/.test(k)), task.form).toBe(true)
      for (const k of kinds) expect(k, task.form).not.toMatch(/logarithmisch|implizit|zweite|hyperbel/)
      // die Falle wird auch abgefragt: Ihre Konstante steht in einer Frage oder richtigen Antwort desselben Teils (nicht nur in
      // einem linearen Summanden, den die App nicht abfragt; Befund der unabhängigen Prüfung, z. B. Nummer 91)
      const truth = truthOf(task)
      const asked = task.parts.some(
        (part) => TRAP.test(part.prompt) && part.items.some((it) => TRAP.test(it.question) || TRAP.test(truth.get(it.id)!.option.content)),
      )
      expect(asked, `${task.form}: ${task.parts.map((p) => p.prompt).join(' ; ')}`).toBe(true)
      const rules = task.parts.map((part) => {
        const f = functionOf(part.prompt)
        for (const t of subterms(f)) {
          expect(t.kind === 'fn' && forbidden.has(t.name), `${part.prompt}`).toBe(false)
          // nur ln und e hoch: kein log_2, kein 10^x (π^x ist eine Falle)
          expect(t.kind === 'log', part.prompt).toBe(false)
          expect(t.kind === 'pow' && t.base.kind === 'num' && variablesOf(t.exp).has('x'), part.prompt).toBe(false)
        }
        return splitFactors(derive(f)).core.rule
      })
      expect(new Set(rules).size, `${task.form}: ${rules.join(', ')}`).toBeGreaterThan(1)
      for (const r of rules) shapes.add(r)
    }
    expect([...shapes].sort()).toEqual(['chain', 'product', 'quotient', 'sum'])
  })

  it('keine Frage zeigt das Ergebnis einer früheren Frage desselben Teils; Summanden heißen nicht f′(x)', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const truth = truthOf(task)
      for (const part of task.parts) {
        for (const [i, earlier] of part.items.entries()) {
          // wie bei den anderen Aufgaben: Ergebnisse ab 8 Zeichen (kürzere wie $\cos x$ stehen auch als gegebener Teil da)
          const result = formulaOf(truth.get(earlier.id)!.option.content)!
          for (const later of part.items.slice(i + 1)) {
            if (result.replace(/\s/g, '').length >= 8) expect(later.question, `${task.form} ${earlier.id} → ${later.id}`).not.toContain(result)
          }
        }
        // u und v stehen in einer Frage, bevor eine Frage mit ihnen rechnet (auch wenn die Frage nach u' ausgelassen ist)
        for (const [i, item] of part.items.entries()) {
          const before = part.items.slice(0, i + 1).map((it) => it.question).join(' ')
          for (const name of ['u', 'v']) if (item.question.includes(`${name}'`)) expect(before, `${task.form} ${item.id}: ${item.question}`).toContain(`$${name} = `)
        }
        // Rechenweg eines Summanden: Ableitung (Summand)', nicht f'(x), und kein Ergebnis des Teils
        const sum = part.items.some((it) => /^[a-c]-\d/.test(it.id))
        for (const item of part.items) {
          if (!sum) continue
          expect(item.final, item.id).toBeUndefined()
          expect(item.question, item.id).not.toContain("f'(x)")
          expect(truth.get(item.id)!.build.explanation.detailed, item.id).not.toContain("f'(x)")
        }
        if (!sum) expect(part.items.filter((it) => it.final).length, `${task.form} ${part.id}`).toBe(1)
      }
    }
  })

  it(
    'Abwechslung: mindestens 100 Formen unter 200 Aufgaben, keine über 3 %',
    () => {
      const forms = Array.from({ length: 200 }, (_, i) => examTask(i + 1).form!)
      const stats = varietyStats(forms)
      expect(stats.distinct).toBeGreaterThanOrEqual(100)
      expect(stats.maxShare).toBeLessThanOrEqual(0.03)
    },
    SLOW,
  )

  it(
    'Eintippen: richtig auch anders geschrieben gibt alle Punkte, jede falsche Antwort eingetippt wird als ihr Fehler erkannt',
    () => {
      let typed = 0
      let errors = 0
      // dazu Nummern mit Teilen wie e^{(5x − 1)^5}, deren Werte an den üblichen Stellen 0 oder unendlich sind (Befund der
      // unabhängigen Prüfung: dort zählte nur die Form der Engine)
      for (const seed of [...SEEDS.slice(0, 12), 95, 112, 148, 202, 390, 593, 689, 801, 904, 1066]) {
        const task = examTask(seed)
        const exact: Record<string, string> = truthAnswers(task)
        const other: Record<string, string> = truthAnswers(task)
        for (const [id, { build, option }] of truthOf(task)) {
          if (!build.entries) continue
          expect(build.entries.groups.map((g) => g.shape), id).toEqual(['term'])
          expect(build.entries.groups[0].label, id).toMatch(/^(u'|v'|f'\(x\)|\\left\(.+\\right\)') =$/)
          expect(build.entries.keyboard.kind).toBe('derivative')
          expect(build.entries.check([['']]).kind).toBe('unreadable')
          const latex = formulaOf(option.content)!
          exact[id] = entryAnswer([[latex]])
          // gleichwertig, aber anders geschrieben (nur numerisch als gleich zu erkennen); 0 bleibt 0
          other[id] = entryAnswer([[latex === '0' ? latex : `${latex} + \\sin^{2} x + \\cos^{2} x - 1`]])
          typed++
          for (const wrong of build.options.filter((o) => o.errorRuleId)) {
            const state = examState(task, { ...truthAnswers(task), [id]: entryAnswer([[formulaOf(wrong.content)!]]) }).find((s) => s.item.id === id)!
            expect(state.chosen?.errorRuleId, `${task.form} ${id}: ${wrong.content}`).toBe(wrong.errorRuleId)
            // die Erklärung genau dieser Antwort (zwei Antworten können denselben Fehler an verschiedenen Stellen haben)
            expect(state.chosen?.why?.detailed, `${task.form} ${id}: ${wrong.content}`).toBe(wrong.why?.detailed)
            expect(state.chosen?.id.startsWith('eingabe:')).toBe(true)
            errors++
          }
        }
        expect(gradeExam(task, exact).points, task.form).toBe(totalPoints(task))
        expect(gradeExam(task, other).points, task.form).toBe(totalPoints(task))
      }
      expect(typed).toBeGreaterThan(22 * 5)
      expect(errors).toBeGreaterThan(22 * 5)
    },
    SLOW,
  )

  it('Ergebnis des Teils richtig gibt den ganzen Teil, auch nach einem falschen Zwischenschritt; Summanden zählen einzeln', () => {
    let finals = 0
    let sums = 0
    for (const seed of SEEDS.slice(0, 30)) {
      const task = examTask(seed)
      const truth = truthAnswers(task)
      const result = (answers: ExamAnswers, part: string) => gradeExam(task, answers).parts.find((p) => p.part.id === part)!.points
      for (const part of task.parts) {
        const final = part.items.find((it) => it.final)
        const other = part.items.find((it) => !it.final)
        const wrongOf = (id: string) => truthOf(task).get(id)!.build.options.find((o) => o.id !== truth[id])!.id
        if (final && other) {
          // falsches u' oder innere Ableitung, aber f'(x) richtig: volle Punkte
          expect(result({ ...truth, [other.id]: wrongOf(other.id) }, part.id), `${task.form} ${part.id}`).toBe(part.points)
          // f'(x) falsch: nur die Zwischenschritte
          expect(result({ ...truth, [final.id]: wrongOf(final.id) }, part.id)).toBe(part.points - final.points)
          finals++
        }
        if (!final) {
          const item = part.items[0]
          expect(result({ ...truth, [item.id]: wrongOf(item.id) }, part.id)).toBe(part.points - item.points)
          sums++
        }
      }
    }
    expect(finals).toBeGreaterThan(20)
    expect(sums).toBeGreaterThan(5)
  })
})
