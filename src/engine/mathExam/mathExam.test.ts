import { describe, expect, it } from 'vitest'
import { latexProblem } from '../expr/latexChecks.ts'
import { evaluate } from '../expr/evaluate.ts'
import { parseRichText } from '../explain/richText.ts'
import { entryAnswer, examState, gradeExam, itemsOf, totalPoints, truthOf } from '../exam/grade.ts'
import type { ExamAnswers, ExamTask } from '../exam/types.ts'
import { type ResultPart, readResult } from '../linalg/vectorFree.ts'
import { parseLatex } from '../parse/latex.ts'
import { varietyStats } from '../tasks/variety.ts'
import { DET_EXAM_TASK } from './determinant.ts'
import { DERIV_EXAM_TASK } from './derivatives.ts'
import { INVERSE_FN_EXAM_TASK } from './inverseFunction.ts'
import { GRAPH_EXAM_TASK } from './graphReading.ts'
import { RATIONAL_EXAM_TASK } from './rationalFunction.ts'
import { TANGENT_EXAM_TASK } from './tangents.ts'
import { DISC_EXAM_TASK } from './curveDiscussion.ts'
import { MATH_EXAM_TASKS, mathErrorInfo, mathExamTask } from './index.ts'
import { INV_EXAM_TASK } from './inverse.ts'
import { LGS_EXAM_TASK } from './lgsParam.ts'
import { MATRIX_EXAM_TASK } from './matrices.ts'
import { VEC_EXAM_TASK } from './vectors.ts'
import { GEO_EXAM_TASK, objectNames } from './geometry.ts'
import { rationalOf } from './items.ts'
import { FIRST, LIMIT_EXAM_TASK, SECOND, SINGLE } from './limit.ts'

const SEEDS = Array.from({ length: 80 }, (_, i) => i + 1)
// Aufgabe 4 („Ableitungen“, M13 Schritt 4b-1) hat dieselben Prüfungen in derivatives.test.ts, mit Eintippen ganzer Ableitungen;
// eigene Datei, weil das Bauen länger dauert (Tests verschiedener Dateien laufen gleichzeitig). Ebenso Aufgabe 3
// („Umkehrfunktion“, M13 Schritt 5a-2a) in inverseFunction.test.ts, mit Eintippen der Umkehrfunktion und Folgefehlern, und
// Aufgabe 2 („Graph ablesen“, M13 Schritt 5b-2a) in graphReading.test.ts, mit der Gegenprobe am Graphen und Werten mit π, und
// Aufgabe 1 („Gebrochen-rationale Funktion untersuchen“, M13 Schritt 6b-2) in rationalFunction.test.ts, mit Listen zum Eintippen, und
// Aufgabe 5 („Tangenten“, M13 Schritt 7c) in tangents.test.ts, mit der Gegenprobe an der Funktion und Folgefehlern, und
// Aufgabe 6 („Kurvendiskussion“, M13 Schritt 8b-3) in curveDiscussion.test.ts, mit der Gegenprobe der Tätigkeit und Folgefehlern
const TASKS = Object.keys(MATH_EXAM_TASKS)
  .map(Number)
  .filter((no) => no !== DERIV_EXAM_TASK && no !== INVERSE_FN_EXAM_TASK && no !== GRAPH_EXAM_TASK && no !== RATIONAL_EXAM_TASK && no !== TANGENT_EXAM_TASK && no !== DISC_EXAM_TASK)
// Punktespannen wie in den Altklausuren (docs/AUFGABENARTEN.md)
const RANGE: Readonly<Record<number, readonly [number, number]>> = { 7: [3, 7], 8: [5, 7], 9: [9, 12], 10: [7, 13], 11: [5, 12], 12: [5, 12], 13: [5, 8] }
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

// Eingabe zu einem Teil des Ergebnisses: Zahlen als LaTeX, das Zeichen einer Ungleichung als „>“ bzw. „<“
const typedOf = (p: ResultPart) => p.values.map((v, i) => (p.shape === 'inequality' && i === 0 ? (v > 0 ? '>' : '<') : entryLatex(v)))

const rationalParts = (parts: readonly ResultPart[]) => parts.every((p) => p.values.every((v, i) => (p.shape === 'inequality' && i === 0) || rationalOf(v) !== null))

// gleiche Werte bis auf einen Faktor (Ebenengleichungen)
const proportional = (x: readonly number[], y: readonly number[]) => {
  const i = x.findIndex((v) => v !== 0)
  return i >= 0 && x.length === y.length && y[i] !== 0 && x.every((v, j) => Math.abs((v * y[i]) / x[i] - y[j]) < 1e-9)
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
        const read = readResult(option.content)!
        // Wurzeln tippt der Test nicht (nur Brüche); dort bleibt die ausgewählte Antwort
        if (!rationalParts(read)) continue
        const values = read.map(typedOf)
        answers[id] = entryAnswer(values)
        typed++
        // jede falsche Antwort mit Fehler, eingetippt, wird zu genau dieser Antwort (oder hat denselben Fehler)
        for (const wrong of build.options) {
          const parts = wrong.errorRuleId ? readResult(wrong.content) : null
          // nur Antworten, die in dieselben Kästchen passen (z. B. nicht 1 × 1 statt 3 × 3)
          if (!parts || !rationalParts(parts) || parts.length !== build.entries.groups.length || parts.some((p, i) => p.values.length !== values[i].length)) continue
          const state = examState(task, { ...truthAnswers(task), [id]: entryAnswer(parts.map(typedOf)) }).find((s) => s.item.id === id)!
          // zwei falsche Antworten mit demselben Wert (z. B. Vielfache einer Ebenengleichung) lassen sich getippt nicht unterscheiden
          const twin = build.options.find((o) => o.errorRuleId === state.chosen?.errorRuleId && o.id !== wrong.id)
          const sameValue = twin !== undefined && proportional(parts.flatMap((p) => p.values), readResult(twin.content)?.flatMap((p) => p.values) ?? [])
          if (!sameValue) expect(state.chosen?.errorRuleId, `${task.form} ${id}: ${wrong.content}`).toBe(wrong.errorRuleId)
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

  it('keine Frage zeigt das Ergebnis einer früheren Frage desselben Teils (alle Fragen stehen gleichzeitig da)', () => {
    // rechte Seite einer reinen Formel-Antwort, z. B. die Matrix in „A^{-1} = \begin{pmatrix} … \end{pmatrix}“
    const resultOf = (content: string): string | null => {
      const m = /^\$([^$]*)\$$/.exec(content.trim())
      if (!m) return null
      const rhs = m[1].split(' = ').at(-1)!.trim()
      return rhs.replace(/\s/g, '').length >= 8 ? rhs : null
    }
    for (const seed of SEEDS) {
      const task = mathExamTask(no, seed)!
      const truth = truthOf(task)
      for (const part of task.parts)
        for (const [i, earlier] of part.items.entries()) {
          const content = truth.get(earlier.id)!.option.content.trim()
          const result = resultOf(content)
          // auch kurze Werte wie „$t = -2$“ nicht wörtlich
          const short = /^\$[^=$]+ = [^=$]+\$$/.test(content) ? content : null
          for (const later of part.items.slice(i + 1)) {
            if (result) expect(later.question, `${task.form} ${earlier.id} → ${later.id}`).not.toContain(result)
            if (short) expect(later.question, `${task.form} ${earlier.id} → ${later.id}`).not.toContain(short)
          }
        }
    }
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

describe('Klausuraufgabe Vektoren mit Parameter', () => {
  // die drei Vektoren der Angabe an der Stelle t (Parameter t, s oder λ)
  function vectorsAt(task: ExamTask, t: number): number[][] {
    const param = /mit dem Parameter \$(.*?) \\in/.exec(task.intro)![1]
    return [...task.givenLatex.matchAll(/\\begin\{pmatrix\}(.*?)\\end\{pmatrix\}/g)].map((m) =>
      m[1].split('\\\\').map((x) => {
        const parsed = parseLatex(x.trim())
        if (!parsed.ok) throw new Error(x)
        return evaluate(parsed.expr, { [param]: t })
      }),
    )
  }
  const dot3 = (u: number[], v: number[]) => u.reduce((s, x, i) => s + x * v[i], 0)
  const cross3 = (u: number[], v: number[]) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]

  it('Winkel, komplanar, Volumen und Fläche stimmen mit der eigenen Rechnung überein', () => {
    let volumes = 0
    for (const seed of SEEDS) {
      const task = mathExamTask(VEC_EXAM_TASK, seed)!
      const truth = truthOf(task)
      const get = (id: string) => readResult(truth.get(id)!.option.content)!
      // a) spitz bzw. stumpf: Vorzeichen des Skalarprodukts links und rechts der Grenze
      const [rel, bound] = get('a-loesung')[0].values
      const partner = /\$([^$]*)\$ und \$([^$]*)\$ einen (spitzen|stumpfen)/.exec(task.parts[0].prompt)!
      const index = (name: string) => [...task.intro.matchAll(/\$(\\vec [a-z])\$/g)].map((m) => m[1]).indexOf(name)
      const want = partner[3] === 'spitzen' ? 1 : -1
      for (const d of [0.5, 3]) {
        const inside = bound + rel * d
        const outside = bound - rel * d
        expect(Math.sign(dot3(vectorsAt(task, inside)[index(partner[1])], vectorsAt(task, inside)[2])), task.form).toBe(want)
        expect(Math.sign(dot3(vectorsAt(task, outside)[index(partner[1])], vectorsAt(task, outside)[2])), task.form).toBe(-want)
      }
      // kein Wert mit 0° bzw. 180° im Lösungsbereich (Prüfung von M13 Schritt 10, z. B. Nummer 55 und 57): c(t) × x nie 0 dort
      const x0 = vectorsAt(task, 0)[index(partner[1])]
      const cr0 = cross3(x0, vectorsAt(task, 0)[2])
      const cr1 = cross3(x0, vectorsAt(task, 1)[2])
      const k = cr1.findIndex((v, i) => Math.abs(v - cr0[i]) > 1e-12)
      expect(k >= 0 || cr0.some((v) => Math.abs(v) > 1e-12), task.form).toBe(true)
      if (k >= 0) {
        const tp = -cr0[k] / (cr1[k] - cr0[k])
        const parallel = cr0.every((v, i) => Math.abs(v + tp * (cr1[i] - v)) < 1e-9)
        if (parallel) expect(rel * (tp - bound) > 0, `${seed} ${task.form}`).toBe(false)
      }
      // b) komplanar: Spatprodukt 0
      const t0 = get('b-parameter')[0].values[0]
      const [a, b, c] = vectorsAt(task, t0)
      expect(Math.abs(dot3(cross3(a, b), c)), task.form).toBeLessThan(1e-9)
      // c) Volumen an beiden Lösungen
      if (truth.has('c-loesungen')) {
        volumes++
        const V = Number(/V = (\d+)/.exec(task.parts[2].prompt)![1])
        const factor = task.parts[2].prompt.includes('Tetraeder') ? 1 / 6 : 1
        for (const t of get('c-loesungen').map((p) => p.values[0])) {
          const [u, v, w] = vectorsAt(task, t)
          expect(close(factor * Math.abs(dot3(cross3(u, v), w)), V), task.form).toBe(true)
        }
      }
      // Fläche aus a und b
      const last = task.parts.at(-1)!
      const area = last.items.at(-1)!
      const [u, v] = vectorsAt(task, 0)
      const n = cross3(u, v)
      const want2 = Math.hypot(...n) * (last.prompt.includes('Dreiecks') ? 0.5 : 1)
      expect(close(get(area.id)[0].values[0], want2), task.form).toBe(true)
    }
    expect(volumes).toBeGreaterThan(SEEDS.length / 4)
  })
})

describe('Klausuraufgabe Geraden und Ebenen', () => {
  it('jede Nummer ergibt eine Aufgabe (vor M13 Schritt 2 fehlte etwa jede tausendste, z. B. 2307 und 464558)', () => {
    for (const seed of [2307, 464558]) expect(mathExamTask(GEO_EXAM_TASK, seed)!.parts).toHaveLength(2)
  })

  it('zwei Teile mit eigener Angabe, ohne gleiche Namen; voll nur für ein ausgerechnetes Ergebnis', () => {
    const kinds = new Set<string>()
    for (const seed of SEEDS) {
      const task = mathExamTask(GEO_EXAM_TASK, seed)!
      for (const k of task.form!.split('|').filter((x) => /^[a-z]+[A-Z]/.test(x))) kinds.add(k)
      expect(task.parts.map((p) => p.id)).toEqual(['a', 'b'])
      // gleiche Namen (auch Punkte, die erst in einer Frage stehen) nur in einem Teil
      const [namesA, namesB] = task.parts.map((p) => objectNames(`${p.prompt} ${p.items.map((it) => it.question).join(' ')}`))
      expect([...namesB].filter((n) => namesA.has(n)), task.form).toEqual([])
      for (const part of task.parts) {
        expect(part.prompt, task.form).toMatch(/\n\$.+\$$/)
        // die Angabe nimmt keine Antwort vorweg („sind parallel“, „Zeige, dass … parallel“)
        expect(part.prompt, task.form).not.toMatch(/sind parallel\.|Zeige, dass/)
        // Wert von a und Schnittpunkt gefragt: kein einzelnes Ergebnis gibt den ganzen Teil
        if (part.items.some((it) => it.id.endsWith('-a'))) expect(part.items.some((it) => it.final), task.form).toBe(false)
        const finals = part.items.filter((it) => it.final)
        expect(finals.length, task.form).toBeLessThanOrEqual(1)
        for (const it of finals) expect(['abstand', 'schnittpunkt', 'punkt', 'loesungen'].some((x) => it.id.endsWith(x)), it.id).toBe(true)
      }
    }
    expect([...kinds].sort()).toEqual(['distLines', 'distParallel', 'distPointLine', 'distPointPlane', 'meetLinePlane', 'meetLines', 'posLines'])
  })

  // Prüfung von M13 Schritt 10: beim Durchstoßpunkt hatten falsche Gleichungen dieselbe Lösung (Nummer 5: 6k − 7 = −1 und
  // 8k − 9 = −1), und „alles auf eine Seite“ ohne die Seite ließ die Gegenzahl auch gelten (Nummer 39)
  it('nach dem Einsetzen hat keine falsche Gleichung dieselbe Lösung; „alles auf eine Seite“ nennt die Seite', () => {
    // Lösung einer Gleichung in einem Parameter: f(t) = links − rechts ist linear
    const solution = (content: string): number | null => {
      const m = /^\$(.+) = (.+)\$$/.exec(content.trim())
      if (!m) return null
      const letters = new Set(content.replace(/\\[a-z]+/g, '').match(/[a-z]/g) ?? [])
      if (letters.size !== 1) return null
      const param = [...letters][0]
      const sides = [m[1], m[2]].map((s) => parseLatex(s))
      if (!sides.every((p) => p.ok)) return null
      const f = (t: number) => sides.map((p) => (p.ok ? evaluate(p.expr, { [param]: t }) : NaN)).reduce((l, r) => l - r)
      const slope = f(1) - f(0)
      return Math.abs(slope) < 1e-12 ? null : -f(0) / slope
    }
    let checked = 0
    for (const seed of Array.from({ length: 300 }, (_, i) => i + 1)) {
      const task = mathExamTask(GEO_EXAM_TASK, seed)!
      for (const [id, { build, option }] of truthOf(task)) {
        const item = itemsOf(task).find((it) => it.id === id)!
        if (/alles auf eine Seite/.test(item.question)) expect(item.question, `${seed} ${id}`).toMatch(/alles auf die linke Seite|alles auf eine Seite: \$/)
        if (!id.endsWith('einsetzen')) continue
        const right = solution(option.content)
        if (right === null) continue
        for (const o of build.options) {
          if (o.id === option.id) continue
          const s = solution(o.content)
          if (s !== null) expect(Math.abs(s - right) > 1e-9, `${seed} ${id}: ${o.content} wie ${option.content}`).toBe(true)
          checked++
        }
      }
    }
    expect(checked).toBeGreaterThan(50)
  })
})

describe('Klausuraufgabe Grenzwert mit L’Hospital', () => {
  // angezeigte Grenzwerte: bei einem die Angabe, bei zweien die Teile
  const limitsOf = (task: ExamTask) => (task.givenLatex ? [task.givenLatex] : task.parts.map((p) => p.prompt.replace(/^\$|\$$/g, '')))
  // Grenzwert aus der angezeigten Funktion, mit Kommazahlen nahe der Stelle (beidseitig bzw. von der Seite) oder für große x
  function numericLimit(latex: string): number[] {
    const m = /^\\lim_\{x \\to (-?\d+|\\infty)(\^\+)?\} (.+)$/s.exec(latex)
    if (!m) throw new Error(`kein Grenzwert: ${latex}`)
    const parsed = parseLatex(m[3])
    if (!parsed.ok) throw new Error(`nicht lesbar: ${m[3]}`)
    const f = (x: number) => evaluate(parsed.expr, { x })
    if (m[1] === '\\infty') return [1e4, 1e6, 1e8].map(f).filter(Number.isFinite).slice(-1)
    const a = Number(m[1])
    if (m[2]) return [1e-10, 1e-12].map((h) => f(a + h))
    return [1e-3, 3e-4].flatMap((h) => [f(a + h), f(a - h)])
  }
  // Wert der richtigen Antwort zum Grenzwert („$\\frac{3}{2}$“ oder „…, also gegen $0$“)
  function valueOf(content: string): number {
    const formulas = [...content.matchAll(/\$([^$]+)\$/g)].map((x) => x[1])
    const parsed = parseLatex(formulas.at(-1)!)
    if (!parsed.ok) throw new Error(content)
    return evaluate(parsed.expr, {})
  }
  const kindsOf = (task: ExamTask) => task.form!.split('|').slice(1).map((f) => f.split(':')[1])

  it('der Grenzwert stimmt mit einer eigenen Rechnung an der angezeigten Funktion überein; ein Ergebnis je Teil', () => {
    for (const seed of SEEDS) {
      const task = mathExamTask(LIMIT_EXAM_TASK, seed)!
      const truth = truthOf(task)
      const limits = limitsOf(task)
      expect(limits.length, task.form).toBe(task.parts.length)
      for (const [i, part] of task.parts.entries()) {
        const last = part.items.at(-1)!
        expect(last.id, task.form).toBe(`${part.id}-wert`)
        expect(part.items.filter((it) => it.final).map((it) => it.id), task.form).toEqual([last.id])
        // jeder Schritt einen Punkt, alles zuerst auf Papier
        for (const it of part.items) {
          expect(it.points).toBe(1)
          expect(it.paperFirst, it.id).toBe(true)
        }
        const content = truth.get(last.id)!.option.content
        // immer eine Zahl: keine Pole, kein „existiert nicht“
        expect(content, task.form).not.toMatch(/infty|existiert/)
        const want = valueOf(content)
        const got = numericLimit(limits[i])
        expect(got.length, task.form).toBeGreaterThan(0)
        for (const v of got) expect(Math.abs(v - want), `${limits[i]}: ${v} statt ${want}`).toBeLessThan(2e-2 * Math.max(1, Math.abs(want)))
      }
    }
  })

  it('Arten wie in den Altklausuren: meist 0/0 bei x → 0, bis dreimal L’Hospital, Stelle ≠ 0, ∞ − ∞, 0 · ∞, manchmal zwei Grenzwerte', () => {
    const allowed = new Set([...SINGLE, ...FIRST, ...SECOND].map((p) => p.kind))
    const kinds = new Map<string, number>()
    let two = 0
    let three = 0
    const n = 400
    for (let seed = 1; seed <= n; seed++) {
      const task = mathExamTask(LIMIT_EXAM_TASK, seed)!
      const ks = kindsOf(task)
      for (const k of ks) {
        expect(allowed.has(k as never), k).toBe(true)
        kinds.set(k, (kinds.get(k) ?? 0) + 1)
      }
      if (ks.length === 2) {
        two++
        expect(ks[0], task.form).not.toBe(ks[1])
        expect(task.title).toBe('Grenzwerte mit L’Hospital')
      } else expect(task.title).toBe('Grenzwert mit L’Hospital')
      if (itemsOf(task).some((it) => it.id.endsWith('ableiten-3'))) three++
      // das erneute Einsetzen ist keine eigene Frage
      expect(itemsOf(task).some((it) => /-(einsetzen|art)-\d/.test(it.id)), task.form).toBe(false)
    }
    // nie Potenzformen, Pole oder Grenzwerte, bei denen nur ∞/∞ für x → ∞ dasteht
    expect([...kinds.keys()].sort()).toEqual(['diffRecip', 'hosp1', 'hosp2', 'hosp3', 'hospAt', 'hospMix', 'prodExp', 'prodInf', 'prodLog'])
    expect(two / n).toBeGreaterThan(0.15)
    expect(two / n).toBeLessThan(0.35)
    expect(three / n).toBeGreaterThan(0.05)
    // 0/0 an der Stelle 0 mit zwei- oder dreimal L'Hospital am häufigsten
    expect((kinds.get('hosp2') ?? 0) + (kinds.get('hosp3') ?? 0) + (kinds.get('hospMix') ?? 0)).toBeGreaterThan(0.3 * n)
  })

  it('ab dem zweiten Ableiten nennt die Frage die Form, und der Lösungsweg begründet das erneute L’Hospital', () => {
    let seen = 0
    for (const seed of SEEDS) {
      const task = mathExamTask(LIMIT_EXAM_TASK, seed)!
      const truth = truthOf(task)
      for (const it of itemsOf(task)) {
        const k = Number(/-ableiten-(\d)$/.exec(it.id)?.[1] ?? 0)
        if (k < 2) continue
        seen++
        expect(it.question).toMatch(/^Es steht wieder \$\\frac\{(0|\\infty)\}\{(0|\\infty)\}\$ da\./)
        expect(truth.get(it.id)!.build.explanation.detailed, it.id).toMatch(/unbestimmt: noch einmal L'Hospital\. Zähler: /)
      }
      // der Grenzwert nennt nie den Bruch nach dem letzten Ableiten
      for (const part of task.parts) expect(part.items.at(-1)!.question, task.form).not.toContain('\\lim')
    }
    expect(seen).toBeGreaterThan(SEEDS.length / 2)
  })

  // derselbe Wert ungekürzt: Zahlen oben und unten verdoppelt (auch neben π), z. B. \frac{2}{8\pi} statt \frac{1}{4\pi}
  function unreduced(latex: string): string | null {
    const frac = /^(-?)\\frac\{(\d*)(\\pi(?:\^\{\d\})?)?\}\{(\d*)(\\pi(?:\^\{\d\})?)?\}$/.exec(latex)
    if (frac) return `${frac[1]}\\frac{${2 * Number(frac[2] || 1)}${frac[3] ?? ''}}{${2 * Number(frac[4] || 1)}${frac[5] ?? ''}}`
    const pi = /^(-?)(\d*)\\pi$/.exec(latex)
    return pi ? `${pi[1]}\\frac{${2 * Number(pi[2] || 1)}\\pi}{2}` : null
  }

  it('eintippen: Grenzwert mit π richtig, ungekürzt oder mal 1 halbe Punkte, gerundet keine', () => {
    let pis = 0
    let rationals = 0
    for (let seed = 1; seed <= 200; seed++) {
      const task = mathExamTask(LIMIT_EXAM_TASK, seed)!
      const truth = truthOf(task)
      for (const part of task.parts) {
        const id = part.items.at(-1)!.id
        const { build, option } = truth.get(id)!
        if (!build.entries) continue
        const latex = option.content.slice(1, -1)
        const pointsFor = (typed: string) => gradeExam(task, { [id]: entryAnswer([[typed]]) }).parts.find((p) => p.part.id === part.id)!.items.at(-1)!.points
        // richtig getippt (auch mit π) gibt den ganzen Teil (Ergebnis)
        expect(gradeExam(task, { [id]: entryAnswer([[latex]]) }).parts.find((p) => p.part.id === part.id)!.points, `${task.form}: ${latex}`).toBe(part.points)
        // nicht fertig: halbe Punkte (Prüfung vom 15.11.2026: \frac{8}{2\pi} und \frac{16}{3} \cdot 1 galten als fertig)
        expect(pointsFor(`${latex} \\cdot 1`), `${task.form}: ${latex} \\cdot 1`).toBe(0.5)
        const doubled = unreduced(latex)
        if (doubled) expect(pointsFor(doubled), `${task.form}: ${doubled}`).toBe(0.5)
        if (latex.includes('\\pi')) {
          expect(doubled, latex).not.toBeNull()
          pis++
          continue
        }
        const r = rationalOf(valueOf(option.content))!
        if (r.d === 1n) continue
        rationals++
        const [num, den] = [Number(r.n), Number(r.d)]
        expect(pointsFor(`\\frac{${2 * num}}{${2 * den}}`), task.form).toBe(0.5)
        if (num % 2 === 0) expect(pointsFor(`2 \\cdot \\frac{${num / 2}}{${den}}`), task.form).toBe(0.5)
        // gerundet (z. B. 0,33 statt 1/3); abbrechende Dezimalzahlen wie 0,25 sind genau
        const rounded = Math.round((num / den) * 100) / 100
        if (Math.abs(rounded - num / den) > 1e-6) expect(pointsFor(String(rounded).replace('.', ',')), task.form).toBe(0)
      }
    }
    expect(pis).toBeGreaterThan(3)
    expect(rationals).toBeGreaterThan(20)
  })

  it('Fehler beim Ableiten von Zähler und Nenner tragen ihren eigenen Text und haben einen Namen', () => {
    let derived = 0
    for (const seed of SEEDS) {
      const task = mathExamTask(LIMIT_EXAM_TASK, seed)!
      for (const [id, { build }] of truthOf(task)) {
        if (!/-ableiten-\d$/.test(id)) continue
        for (const o of build.options.filter((o) => o.errorRuleId && !o.errorRuleId.startsWith('lim-'))) {
          derived++
          expect(o.why?.detailed.length ?? 0, `${id}: ${o.errorRuleId}`).toBeGreaterThan(10)
          expect(o.why?.detailed, o.errorRuleId).not.toContain('Typischer Fehler:')
          expect(mathErrorInfo(o.errorRuleId!)?.name.length ?? 0).toBeGreaterThan(3)
        }
      }
    }
    expect(derived).toBeGreaterThan(SEEDS.length / 2)
  })
})
