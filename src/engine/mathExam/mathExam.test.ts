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
import { LGS_EXAM_TASK } from './lgsParam.ts'
import { MATRIX_EXAM_TASK } from './matrices.ts'
import { rationalOf } from './items.ts'

const SEEDS = Array.from({ length: 80 }, (_, i) => i + 1)
const TASKS = Object.keys(MATH_EXAM_TASKS).map(Number)
// Punktespannen wie in den Altklausuren (docs/AUFGABENARTEN.md)
const RANGE: Readonly<Record<number, readonly [number, number]>> = { 8: [6, 7], 10: [7, 11], 12: [8, 12], 13: [6, 7] }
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
  it('Punkte wie in der Klausur, Fragen vollständig und lesbar, alles richtig gibt alle Punkte', () => {
    for (const seed of SEEDS) {
      const task = mathExamTask(no, seed)!
      const max = totalPoints(task)
      expect(max, task.form).toBeGreaterThanOrEqual(RANGE[no][0])
      expect(max, task.form).toBeLessThanOrEqual(RANGE[no][1])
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
          // nur Antworten, die in dieselben Kästchen passen (z. B. nicht 1 × 1 statt 3 × 3)
          if (!parts || parts.length !== build.entries.groups.length || parts.some((p, i) => p.values.length !== values[i].length)) continue
          const state = examState(task, { ...truthAnswers(task), [id]: entryAnswer(parts.map((p) => p.values.map(entryLatex))) }).find((s) => s.item.id === id)!
          expect(state.chosen?.errorRuleId, `${task.form} ${id}: ${wrong.content}`).toBe(wrong.errorRuleId)
          // die Auswertung zeigt das Eingetippte, nicht eine andere Antwort mit demselben Fehler
          expect(state.chosen?.id.startsWith('eingabe:')).toBe(true)
          errors++
        }
      }
      expect(gradeExam(task, answers).points, task.form).toBe(totalPoints(task))
    }
    // bei Aufgabe 10 sind die meisten Antworten Tabellen (nur zum Auswählen)
    expect(typed).toBeGreaterThan(SEEDS.length / 2)
    expect(errors).toBeGreaterThan(SEEDS.length / 2)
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

describe('Klausuraufgabe Gleichungssystem mit Parameter', () => {
  it('a) zeigt keine Tabelle und keine Zahl auf der Stufe; „genau eine Lösung“ richtig gibt a) voll, auch nach falscher Stufenform', () => {
    const kinds = new Set<string>()
    for (const seed of SEEDS) {
      const task = mathExamTask(LGS_EXAM_TASK, seed)!
      kinds.add(task.form!.split('|')[1])
      const [a, b] = task.parts
      for (const it of a.items) {
        expect(it.question, task.form).not.toContain('\\begin{array}')
        expect(it.question, task.form).not.toMatch(/unter der \$|Es ist/)
      }
      expect(b.items.length, task.form).toBeGreaterThan(0)
      // keine Frage verrät eine frühere Antwort (Rang, Wert von b); alle Antworten erst nach „Auf Papier gelöst“
      for (const it of b.items) expect(it.question, task.form).not.toMatch(/gibt es unendlich viele|zum Beispiel/)
      for (const it of [...a.items, ...b.items]) expect(it.paperFirst, it.id).toBe(true)
      // Determinante zuerst: Die Rang-Frage zeigt die Stufenform beim Sonderwert nicht (sie ist die Antwort davor)
      if (task.form!.includes('lgspDet')) for (const it of b.items.filter((x) => x.id === 'rang')) expect(it.question).not.toContain('\\begin{array}')
      const truth = truthOf(task)
      const answers: Record<string, string> = { ...truthAnswers(task) }
      for (const it of a.items.slice(0, -1)) answers[it.id] = truth.get(it.id)!.build.options.find((o) => o.id !== truth.get(it.id)!.option.id)!.id
      expect(gradeExam(task, answers).parts.find((p) => p.part.id === 'a')!.points, task.form).toBe(a.points)
    }
    expect([...kinds].sort()).toEqual(['lgspDet', 'lgspFull', 'lgspRhs', 'lgspTarget'])
  })
})

// Matrizen aus einer Angabe (Name → Zeilen)
function givenMatrices(latex: string): Map<string, number[][]> {
  const out = new Map<string, number[][]>()
  for (const m of latex.matchAll(/([A-Z]) = \\begin\{pmatrix\}(.*?)\\end\{pmatrix\}/g)) out.set(m[1], m[2].split('\\\\').map((r) => r.split('&').map((x) => valueAt(x, 0))))
  return out
}
const tr = (M: number[][]) => M[0].map((_, j) => M.map((r) => r[j]))
const mul = (A: number[][], B: number[][]) => (A[0].length === B.length ? A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0))) : null)
const plus = (A: number[][], B: number[][]) => (A.length === B.length && A[0].length === B[0].length ? A.map((r, i) => r.map((x, j) => x + B[i][j])) : null)
const inv2 = (A: number[][]) => {
  const D = A[0][0] * A[1][1] - A[0][1] * A[1][0]
  return [
    [A[1][1] / D, -A[0][1] / D],
    [-A[1][0] / D, A[0][0] / D],
  ]
}
const TR = '^{\\mathsf T}'

// eigene Rechnung eines Ausdrucks wie „A^{\mathsf T} B“, „A + B“, „A^{-1}“, „\det A“; null: nicht definiert
function evalExpr(latex: string, M: Map<string, number[][]>): number[][] | null {
  const get = (s: string) => (s.endsWith(TR) ? tr(M.get(s[0])!) : M.get(s)!)
  const square = (s: string) => M.get(s)!.length === M.get(s)![0].length
  if (latex.startsWith('\\det ')) return square(latex.slice(5)) ? [[laplace(M.get(latex.slice(5))!)]] : null
  if (latex.endsWith('^{-1}')) return square(latex[0]) ? inv2(M.get(latex[0])!) : null
  if (latex.includes(' + ')) {
    const [x, y] = latex.split(' + ')
    return plus(get(x), get(y))
  }
  const m = /^([A-Z](?:\^\{\\mathsf T\})?) ?([A-Z](?:\^\{\\mathsf T\})?)$/.exec(latex)!
  return mul(get(m[1]), get(m[2]))
}

// Seite einer Matrizengleichung (2 × 2) als Summe von Gliedern wie „2X“, „-XA“, „(X^{\mathsf T}A)^{\mathsf T}“, „A^{-1}XA“
function sideValue(s: string, M: Map<string, number[][]>): number[][] {
  let sum = [
    [0, 0],
    [0, 0],
  ]
  for (const term of s.replace(/ - /g, ' + -').split(' + ')) {
    const t = term.trim()
    const sign = t.startsWith('-') ? -1 : 1
    let body = t.replace(/^-/, '')
    const k = /^(\d+)/.exec(body)
    if (k) body = body.slice(k[1].length)
    const wrapT = /^\((.*)\)\^\{\\mathsf T\}$/.exec(body)
    const wrapInv = /^\((.*)\)\^\{-1\}$/.exec(body)
    const inner = wrapT?.[1] ?? wrapInv?.[1] ?? body
    const factors = inner.match(/[A-Z](\^\{\\mathsf T\}|\^\{-1\})?/g)!
    let value = factors.map((f) => (f.endsWith('^{-1}') ? inv2(M.get(f[0])!) : f.endsWith(TR) ? tr(M.get(f[0])!) : M.get(f)!)).reduce((p, q) => mul(p, q)!)
    if (wrapT) value = tr(value)
    if (wrapInv) value = inv2(value)
    const factor = sign * (k ? Number(k[1]) : 1)
    sum = plus(sum, value.map((r) => r.map((x) => factor * x)))!
  }
  return sum
}

describe('Klausuraufgabe Matrizen', () => {
  it('Formate und Ergebnisse stimmen mit der eigenen Rechnung überein, Fallen kommen vor, Buchstaben verschieden', () => {
    const traps = new Set<string>()
    for (const seed of SEEDS) {
      const task = mathExamTask(MATRIX_EXAM_TASK, seed)!
      const M = givenMatrices(task.givenLatex)
      expect(M.size, task.form).toBe(3)
      const truth = truthOf(task)
      const [a, b, c, d] = task.parts
      let defined = 0
      for (const it of a.items) {
        const expr = /^Ist \$(.*?)\$ definiert/.exec(it.question)![1]
        const value = evalExpr(expr, M)
        const right = truth.get(it.id)!.option.content
        if (expr.startsWith('\\det') || expr.endsWith('^{-1}')) {
          expect(value, `${task.form} ${expr}`).toBeNull()
          traps.add(expr.startsWith('\\det') ? 'det' : 'inv')
        }
        if (value) {
          defined++
          expect(right, `${task.form} ${expr}`).toBe(`$${expr} \\in \\mathbb{R}^{${value.length} \\times ${value[0].length}}$`)
        } else expect(right, `${task.form} ${expr}`).toBe(`$${expr}$ ist nicht definiert`)
      }
      expect(defined, task.form).toBe(3)
      for (const it of b.items) {
        expect(it.question + it.title, task.form).not.toMatch(/\$[^$]*[A-Z][^$]*\$/)
        const expr = truth.get(it.id)!.option.content.slice(1).split(' = \\begin')[0]
        const got = readResult(truth.get(it.id)!.option.content)![0].values
        expect(got, `${task.form} ${expr}`).toEqual(evalExpr(expr, M)!.flat())
      }
      // c) allgemein, d) ausrechnen; die Fragen in d) nennen die allgemeine Lösung nicht
      expect(c.items.at(-1)!.id).toBe('c-malnehmen')
      for (const it of c.items) expect(it.question, task.form).not.toContain('\n')
      for (const it of d.items) expect(it.question, task.form).not.toMatch(/[A-DF-LN-QS-WYZ]\^\{-1\}|\\det [A-DF-LN-QS-WYZ]/)
      const letters = new Set(c.prompt.match(/\b[A-DF-WYZ]\b/g))
      for (const nm of M.keys()) expect(letters.has(nm), `${task.form}: ${nm}`).toBe(false)
    }
    expect([...traps].sort()).toEqual(['det', 'inv'])
  })

  it('d) rechnet mit den eigenen Antworten weiter: ein früher Fehler kostet nur seine eigenen Punkte', () => {
    let checked = 0
    for (const seed of SEEDS) {
      const task = mathExamTask(MATRIX_EXAM_TASK, seed)!
      const d = task.parts[3]
      const truth = truthOf(task)
      // falsche Determinante (bzw. falsche Klammer), danach alles folgerichtig mit den eigenen Werten
      const first = d.items.find((it) => it.id === 'd-klammer' || it.id === 'd-det')!
      // (nicht 0: Mit det M = 0 gibt es keine Inverse zum Weiterrechnen)
      const wrong = truth.get(first.id)!.build.options.find((o) => o.id !== truth.get(first.id)!.option.id && Array.isArray(o.value) && !(o.value as { n: bigint }[]).every((x) => x.n === 0n))
      if (!wrong) continue
      const answers: Record<string, string> = { ...truthAnswers(task), [first.id]: wrong.id }
      for (const it of d.items.slice(d.items.indexOf(first) + 1)) answers[it.id] = examState(task, answers).find((s) => s.item.id === it.id)!.build!.expected
      const graded = gradeExam(task, answers).parts.find((p) => p.part.id === 'd')!
      // das letzte Ergebnis ist folgerichtig: Wie in der Klausur gibt es dann die Punkte des Teils ohne den einen Fehler
      expect(graded.points, `${task.form} ${first.id}: ${wrong.content}`).toBe(d.points - first.points)
      checked++
    }
    expect(checked).toBeGreaterThan(SEEDS.length / 2)
  })

  it('d) nach „von der falschen Seite malgenommen“ in c) zählt X von derselben Seite als Folgefehler', () => {
    let checked = 0
    for (const seed of SEEDS) {
      const task = mathExamTask(MATRIX_EXAM_TASK, seed)!
      const truth = truthOf(task)
      const side = truth.get('c-malnehmen')!.build.options.find((o) => o.errorRuleId === 'mgl-mult-side')
      if (!side || task.parts[3].items.some((it) => it.id === 'd-produkt-2')) continue
      const answers: Record<string, string> = { ...truthAnswers(task), 'c-malnehmen': side.id }
      const last = task.parts[3].items.at(-1)!
      const state = examState(task, answers).find((s) => s.item.id === last.id)!
      expect(state.build!.expected, task.form).not.toBe(state.build!.correct)
      const graded = gradeExam(task, { ...answers, [last.id]: state.build!.expected })
      expect(graded.parts.find((p) => p.part.id === 'd')!.points, task.form).toBe(task.parts[3].points)
      checked++
    }
    expect(checked).toBeGreaterThan(5)
  })

  it('X erfüllt die Matrizengleichung (eigene Rechnung mit den Matrizen aus c)', () => {
    for (const seed of SEEDS) {
      const task = mathExamTask(MATRIX_EXAM_TASK, seed)!
      const [, , c, d] = task.parts
      const M = givenMatrices(c.prompt)
      const eq = /\\begin\{array\}\{c\} (.*?) \\\\\[12pt\]/.exec(c.prompt)![1]
      const X = readResult(truthOf(task).get(d.items.at(-1)!.id)!.option.content)![0].values
      M.set('X', [X.slice(0, 2), X.slice(2, 4)])
      M.set('E', [
        [1, 0],
        [0, 1],
      ])
      const [lhs, rhs] = eq.split(' = ')
      const L = sideValue(lhs, M)
      const R = sideValue(rhs, M)
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) expect(close(L[i][j], R[i][j]), `${task.form}: ${eq}`).toBe(true)
    }
  })
})
