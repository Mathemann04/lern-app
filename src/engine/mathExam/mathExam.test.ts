import { describe, expect, it } from 'vitest'
import { latexProblem } from '../expr/latexChecks.ts'
import { evaluate } from '../expr/evaluate.ts'
import { parseRichText } from '../explain/richText.ts'
import { entryAnswer, examState, gradeExam, itemsOf, totalPoints, truthOf } from '../exam/grade.ts'
import type { ExamAnswers, ExamTask } from '../exam/types.ts'
import { readResult } from '../linalg/vectorFree.ts'
import { parseLatex } from '../parse/latex.ts'
import { varietyStats } from '../tasks/variety.ts'
import { DET_EXAM_TASK } from './determinant.ts'
import { MATH_EXAM_TASKS, mathErrorInfo, mathExamTask } from './index.ts'
import { INV_EXAM_TASK } from './inverse.ts'
import { rationalOf } from './items.ts'

const SEEDS = Array.from({ length: 80 }, (_, i) => i + 1)
const TASKS = Object.keys(MATH_EXAM_TASKS).map(Number)
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(b))

function laplace(M: readonly (readonly number[])[]): number {
  if (M.length === 1) return M[0][0]
  return M[0].reduce((s, x, j) => (x === 0 ? s : s + (j % 2 === 0 ? 1 : -1) * x * laplace(M.slice(1).map((r) => r.filter((_, k) => k !== j)))), 0)
}

// Wert eines Terms (LaTeX) an der Stelle a
function valueAt(latex: string, a: number): number {
  const parsed = parseLatex(latex.trim())
  if (!parsed.ok) throw new Error(`nicht lesbar: ${latex}`)
  return evaluate(parsed.expr, { a })
}

// erste Matrix in der Angabe, Einträge an der Stelle a
function givenMatrix(task: ExamTask, a = 0): number[][] {
  const body = /\\begin\{pmatrix\}(.*?)\\end\{pmatrix\}/.exec(task.givenLatex)![1]
  return body.split('\\\\').map((r) => r.split('&').map((x) => valueAt(x, a)))
}

// Zahl als LaTeX für die Kästchen, z. B. „-\frac{3}{4}"
function entryLatex(x: number): string {
  const r = rationalOf(x)!
  const n = Number(r.n)
  const d = Number(r.d)
  return d === 1 ? String(n) : `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`
}

const truthAnswers = (task: ExamTask): Record<string, string> => Object.fromEntries([...truthOf(task)].map(([id, t]) => [id, t.option.id]))

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\+ -|- -/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
  }
}

describe.each(TASKS)('Mathe-Klausuraufgabe %i', (no) => {
  it('6 bis 7 Punkte wie in der Klausur, Fragen vollständig und lesbar, alles richtig gibt alle Punkte', () => {
    for (const seed of SEEDS) {
      const task = mathExamTask(no, seed)!
      const max = totalPoints(task)
      expect(max, task.form).toBeGreaterThanOrEqual(6)
      expect(max, task.form).toBeLessThanOrEqual(7)
      for (const part of task.parts) expect(part.items.reduce((s, it) => s + it.points, 0), `${task.form} ${part.id}`).toBe(part.points)
      expectRenderable(task.intro, task.form!)
      expect(latexProblem(task.givenLatex, { checkUgly: false }), task.givenLatex).toBeNull()
      for (const [id, { build }] of truthOf(task)) {
        const item = itemsOf(task).find((x) => x.id === id)!
        expectRenderable(item.question, id)
        expectRenderable(build.explanation.detailed, id)
        expect(build.options.length, `${task.form} ${id}`).toBeGreaterThanOrEqual(3)
        expect(new Set(build.options.map((o) => o.id)).size).toBe(build.options.length)
        for (const o of build.options) {
          expectRenderable(o.content, id)
          // jeder genannte Fehler ist bekannt und hat einen Text
          if (o.errorRuleId) expect(mathErrorInfo(o.errorRuleId)?.why, o.errorRuleId).toBeDefined()
        }
      }
      for (const part of task.parts) expectRenderable(part.prompt, part.id)
      expect(gradeExam(task, truthAnswers(task)).points, task.form).toBe(max)
    }
  })

  it('Eintippen: die richtigen Werte geben alle Punkte, typische Fehler werden als solche erkannt', () => {
    let typed = 0
    let errors = 0
    for (const seed of SEEDS) {
      const task = mathExamTask(no, seed)!
      const answers: Record<string, string> = truthAnswers(task)
      for (const [id, { build, option }] of truthOf(task)) {
        if (!build.entries) continue
        const values = readResult(option.content)!.map((p) => p.values.map(entryLatex))
        answers[id] = entryAnswer(values)
        typed++
        // jede falsche Antwort mit Fehler, eingetippt, wird zu genau dieser Antwort (oder hat denselben Fehler)
        for (const wrong of build.options) {
          const parts = wrong.errorRuleId ? readResult(wrong.content) : null
          if (!parts || parts.length !== build.entries.groups.length) continue
          const state = examState(task, { ...truthAnswers(task), [id]: entryAnswer(parts.map((p) => p.values.map(entryLatex))) }).find((s) => s.item.id === id)!
          expect(state.chosen?.errorRuleId, `${task.form} ${id}: ${wrong.content}`).toBe(wrong.errorRuleId)
          // die Auswertung zeigt das Eingetippte, nicht eine andere Antwort mit demselben Fehler
          expect(state.chosen?.id.startsWith('eingabe:')).toBe(true)
          errors++
        }
      }
      expect(gradeExam(task, answers).points, task.form).toBe(totalPoints(task))
    }
    expect(typed).toBeGreaterThan(SEEDS.length)
    expect(errors).toBeGreaterThan(SEEDS.length)
  })

  it('Abwechslung: mindestens 100 Formen unter 200 Aufgaben, keine über 3 %', () => {
    const forms = Array.from({ length: 200 }, (_, i) => mathExamTask(no, 1000 + i)!.form!)
    const stats = varietyStats(forms)
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})

describe('Klausuraufgabe Inverse', () => {
  it('A mal Inverse ist E, die Lösung erfüllt A x = b, Folgefehler zählen in b) nicht doppelt', () => {
    let systems = 0
    for (const seed of SEEDS) {
      const task = mathExamTask(INV_EXAM_TASK, seed)!
      const A = givenMatrix(task)
      const truth = truthOf(task)
      const X = readResult(truth.get('a-ablesen')!.option.content)![0].values
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) expect(close(A[i].reduce((s, x, k) => s + x * X[3 * k + j], 0), i === j ? 1 : 0), task.form).toBe(true)
      if (!truth.has('b-loesung')) continue
      systems++
      const b = /\\vec b = \\begin\{pmatrix\}(.*?)\\end\{pmatrix\}/.exec(task.givenLatex)![1].split('\\\\').map((x) => valueAt(x, 0))
      const x = readResult(truth.get('b-loesung')!.option.content)![0].values
      for (let i = 0; i < 3; i++) expect(close(A[i].reduce((s, v, k) => s + v * x[k], 0), b[i])).toBe(true)
      // falsche Inverse gewählt, damit richtig weitergerechnet: volle Punkte in b)
      const wrong = truth.get('a-ablesen')!.build.options.find((o) => o.id !== truth.get('a-ablesen')!.option.id)!
      const answers: ExamAnswers = { ...truthAnswers(task), 'a-ablesen': wrong.id }
      const state = examState(task, answers).find((s) => s.item.id === 'b-loesung')!
      const result = gradeExam(task, { ...answers, 'b-loesung': state.build!.expected })
      const b2 = result.parts.find((p) => p.part.id === 'b')!
      expect(b2.points).toBe(1)
      expect(b2.items[0].status).toBe(state.build!.expected === state.build!.correct ? 'richtig' : 'folgefehler')
    }
    expect(systems).toBeGreaterThan(5)
  })
})

describe('Klausuraufgabe Determinante mit Parameter', () => {
  it('Kontrollwert, Nullstellen und Regeln stimmen mit der eigenen Rechnung (Laplace) überein', () => {
    let fives = 0
    for (const seed of SEEDS) {
      const task = mathExamTask(DET_EXAM_TASK, seed)!
      const n = givenMatrix(task).length
      if (n === 5) fives++
      const control = /Zur Kontrolle: \$\\det A = (.*?)\$/.exec(task.parts[0].prompt)![1]
      for (const a of [-2.5, 0.5, 1.75, 4]) expect(close(laplace(givenMatrix(task, a)), valueAt(control, a)), `${task.form} a=${a}`).toBe(true)
      const truth = truthOf(task)
      for (const r of readResult(truth.get('b-nullstellen')!.option.content)![0].values) expect(Math.abs(laplace(givenMatrix(task, r)))).toBeLessThan(1e-9)
      const a0 = Number(/Nun sei \$a = (-?\d+)\$/.exec(task.parts[2].prompt)![1])
      const A0 = givenMatrix(task, a0)
      const d0 = laplace(A0)
      expect(close(readResult(truth.get('c-det')!.option.content)![0].values[0], d0)).toBe(true)
      for (const item of task.parts[2].items.slice(1)) {
        const got = readResult(truth.get(item.id)!.option.content)![0].values[0]
        const lam = /\\det\((-?\d*)A\)/.exec(item.question)
        const pow = /A\^\{(\d)\}/.exec(item.question)
        const want = lam
          ? laplace(A0.map((r) => r.map((x) => x * (lam[1] === '-' ? -1 : lam[1] === '' ? 1 : Number(lam[1])))))
          : item.question.includes('{\\mathsf T}')
            ? laplace(A0[0].map((_, j) => A0.map((r) => r[j])))
            : item.question.includes('^{-1}')
              ? 1 / d0
              : d0 ** Number(pow![1])
        expect(close(got, want), `${task.form} ${item.question}`).toBe(true)
      }
    }
    expect(fives).toBeGreaterThan(10)
  })

  it('eingetippt: ungekürzt halbe Punkte, gerundet keine', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const task = mathExamTask(DET_EXAM_TASK, seed)!
      const d0 = readResult(truthOf(task).get('c-det')!.option.content)![0].values[0]
      const pointsFor = (typed: string) => gradeExam(task, { 'c-det': entryAnswer([[typed]]) }).parts[2].items[0].points
      expect(pointsFor(`\\frac{${2 * d0}}{2}`), task.form).toBe(0.25)
      expect(pointsFor(String(d0 + 0.3 * Math.sign(d0)).replace('.', ',')), task.form).toBe(0)
      expect(pointsFor(String(d0)), task.form).toBe(0.5)
    }
  })

  it('mit einer falschen Determinante in c) weitergerechnet gibt die Regeln trotzdem voll (Folgefehler)', () => {
    for (const seed of SEEDS.slice(0, 30)) {
      const task = mathExamTask(DET_EXAM_TASK, seed)!
      const truth = truthOf(task)
      const wrong = truth.get('c-det')!.build.options.find((o) => o.id !== truth.get('c-det')!.option.id)!
      const answers: Record<string, string> = { ...truthAnswers(task), 'c-det': wrong.id }
      const states = examState(task, answers)
      for (const s of states) if (s.item.id.startsWith('c-regel')) answers[s.item.id] = s.build!.expected
      const c = gradeExam(task, answers).parts.find((p) => p.part.id === 'c')!
      expect(c.points, task.form).toBe(c.part.points - 0.5)
      for (const r of c.items.slice(1)) expect(['folgefehler', 'richtig']).toContain(r.status)
    }
  })
})
