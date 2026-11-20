import { describe, expect, it } from 'vitest'
import { entryAnswer, examState, gradeExam, itemsOf, totalPoints, truthOf } from '../exam/grade.ts'
import type { ExamTask } from '../exam/types.ts'
import { parseRichText } from '../explain/richText.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { parseLatex } from '../parse/latex.ts'
import { varietyStats } from '../tasks/variety.ts'
import { mathErrorInfo, mathExamTask } from './index.ts'
import { EXAM_TANGENT_KINDS, TANGENT_EXAM_TASK, examPick } from './tangents.ts'

// Klausuraufgabe „Tangenten“ (M13 Schritt 7c): dieselben Prüfungen wie für die anderen Mathe-Klausuraufgaben (mathExam.test.ts),
// dazu die Gegenprobe an der angezeigten Funktion mit Kommazahlen (Tangente berührt den Graphen, waagrechte Tangenten haben
// f' = 0, Tangenten durch P gehen durch P, parallele Tangenten haben f' = g', mit dem Parameter geht die Tangente durch P),
// Eintippen mit Erkennen der typischen Fehler und die Anteile der Arten wie in den Altklausuren.

const SEEDS = Array.from({ length: 120 }, (_, i) => i + 1)
const examTask = (seed: number) => mathExamTask(TANGENT_EXAM_TASK, seed)!
const truthAnswers = (task: ExamTask): Record<string, string> => Object.fromEntries([...truthOf(task)].map(([id, t]) => [id, t.option.id]))
const kindOf = (task: ExamTask) => task.form!.split('|')[1]
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))

function fnOf(latex: string): (x: number) => number {
  const parsed = parseLatex(latex.trim())
  if (!parsed.ok) throw new Error(`nicht lesbar: ${latex} (${parsed.message})`)
  return (x: number) => evaluate(parsed.expr, { x })
}
const numberOf = (latex: string) => fnOf(latex)(0)
// Ableitung als Differenzenquotient
const slope = (f: (x: number) => number, x: number) => (f(x + 1e-5) - f(x - 1e-5)) / 2e-5
// rechte Seite der richtigen Antwort einer Frage
const answerOf = (task: ExamTask, id: string) => truthOf(task).get(itemsOf(task).find((it) => it.id.endsWith(`-${id}`))!.id)!.option.content
const rhs = (content: string) => /^\$[^=]*= (.*)\$$/.exec(content)![1]
const valuesAfter = (content: string, name: string) => [...content.matchAll(new RegExp(`\\$${name} = ([^$]+)\\$`, 'g'))].map((m) => numberOf(m[1]))
// Punkt P bzw. Q aus dem Text der Teile
function pointOf(task: ExamTask): [number, number] {
  const text = task.parts.map((p) => p.prompt).join(' ')
  const m = /[PQ]\\left\((.*?) \\mid (.*?)\\right\)/.exec(text)!
  return [numberOf(m[1]), numberOf(m[2])]
}
const functions = (task: ExamTask) => task.givenLatex.split(',\\quad').map((s) => s.trim().replace(/^[a-z](_a)?\(x\) = /, ''))
const SAMPLES = [-2.3, -0.7, 0.9, 2.6]

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\+ -|- -/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
  }
}

describe('Klausuraufgabe Tangenten', () => {
  it('Punkte wie in der Klausur, Fragen vollständig und lesbar, alles richtig gibt alle Punkte', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const max = totalPoints(task)
      expect(max, task.form).toBeGreaterThanOrEqual(2)
      expect(max, task.form).toBeLessThanOrEqual(9)
      for (const part of task.parts) {
        expect(part.items.reduce((s, it) => s + it.points, 0), `${task.form} ${part.id}`).toBe(part.points)
        expectRenderable(part.prompt, part.id)
        // höchstens ein Ergebnis je Teil, alles zuerst auf Papier
        expect(part.items.filter((it) => it.final).length).toBeLessThanOrEqual(1)
        for (const it of part.items) expect(it.paperFirst, it.id).toBe(true)
      }
      expectRenderable(task.intro, task.form!)
      expect(latexProblem(task.givenLatex, { checkUgly: false }), task.givenLatex).toBeNull()
      expect(task.resultGraph, task.form).toBeDefined()
      for (const [id, { build }] of truthOf(task)) {
        const item = itemsOf(task).find((x) => x.id === id)!
        expectRenderable(item.question, id)
        expectRenderable(build.explanation.detailed, id)
        expect(build.options.length, `${task.form} ${id}`).toBeGreaterThanOrEqual(3)
        expect(new Set(build.options.map((o) => o.id)).size).toBe(build.options.length)
        for (const o of build.options) {
          expectRenderable(o.content, id)
          if (o.errorRuleId) expect(mathErrorInfo(o.errorRuleId)?.why, o.errorRuleId).toBeDefined()
        }
      }
      expect(gradeExam(task, truthAnswers(task)).points, task.form).toBe(max)
    }
  })

  it('keine Frage zeigt das Ergebnis einer früheren Frage desselben Teils (alle Fragen stehen gleichzeitig da)', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const truth = truthOf(task)
      for (const part of task.parts)
        for (const [i, earlier] of part.items.entries()) {
          const content = truth.get(earlier.id)!.option.content.trim()
          // jede Formel der Antwort mit einem Gleichheitszeichen, z. B. „$x = 2$“ oder „$t(x) = 3x - 1$“
          const shown = [...content.matchAll(/\$([^$]*=[^$]*)\$/g)].map((m) => m[1].split(' = ').at(-1)!.trim())
          for (const later of part.items.slice(i + 1))
            for (const value of shown) expect(later.question, `${task.form} ${earlier.id} → ${later.id}`).not.toContain(`= ${value}$`)
        }
    }
  })

  it('Gegenprobe an der angezeigten Funktion mit Kommazahlen', () => {
    const seen = new Set<string>()
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const kind = kindOf(task)
      seen.add(kind)
      const [fl, gl] = functions(task)
      if (kind === 'parameter') {
        // mit dem gefundenen a geht die Tangente an der Stelle x₀ durch P und berührt den Graphen
        const a = valuesAfter(answerOf(task, 'parameter'), 'a')[0]
        const parsed = parseLatex(fl)
        if (!parsed.ok) throw new Error(fl)
        const f = (x: number) => evaluate(parsed.expr, { x, a })
        const x0 = Number(/x_0 = (-?\d+)/.exec(task.parts[0].prompt)![1])
        const t = fnOf(rhs(answerOf(task, 'gleichung')))
        const [px, py] = pointOf(task)
        expect(close(t(x0), f(x0)), task.form).toBe(true)
        expect(close(slope(t, 0), slope(f, x0)), task.form).toBe(true)
        expect(close(t(px), py), task.form).toBe(true)
        continue
      }
      const f = fnOf(fl)
      if (kind === 'stelle' || kind === 'liegt' || kind === 'beides') {
        const x0 = Number(/x_0 = (-?\d+)/.exec(task.parts.at(kind === 'liegt' ? 0 : -1)!.prompt)![1])
        const t = fnOf(rhs(answerOf(task, 'gleichung')))
        expect(close(t(x0), f(x0)), task.form).toBe(true)
        expect(close(slope(t, 0), slope(f, x0)), task.form).toBe(true)
        if (kind === 'liegt') {
          const [qx, qy] = pointOf(task)
          expect(answerOf(task, 'liegt').startsWith('Ja'), task.form).toBe(close(t(qx), qy))
        }
      }
      if (kind === 'waagrecht' || kind === 'beides') {
        const content = answerOf(task, 'stellen')
        const xs = /n \\in/.test(content) ? [-1, 0, 1].map((n) => numberOf(/x_n = (.*?) \+ n\\pi/.exec(content)![1]) + n * Math.PI) : valuesAfter(content, 'x')
        expect(xs.length, task.form).toBeGreaterThan(0)
        for (const x of xs) expect(Math.abs(slope(f, x)), `${task.form} x = ${x}`).toBeLessThan(1e-5 * Math.max(1, Math.abs(f(x))))
      }
      if (kind === 'durch') {
        const [px, py] = pointOf(task)
        expect(close(f(px), py), task.form).toBe(false)
        const us = valuesAfter(answerOf(task, 'beruehrstellen'), 'u')
        const lines = answerOf(task, 'tangenten-p').match(/= [^$]+/g)!.map((s) => fnOf(s.slice(2)))
        expect(lines.length, task.form).toBe(us.length)
        for (const t of lines) {
          expect(close(t(px), py), task.form).toBe(true)
          expect(us.some((u) => close(t(u), f(u)) && close(slope(t, 0), slope(f, u))), task.form).toBe(true)
        }
      }
      if (kind === 'parallel') {
        const g = fnOf(gl)
        for (const x of valuesAfter(answerOf(task, 'stellen-par'), 'x')) expect(close(slope(f, x), slope(g, x)), `${task.form} x = ${x}`).toBe(true)
      }
      // die richtige Ableitung stimmt an Kommazahlen mit dem Differenzenquotienten überein
      if (kind !== 'parallel') {
        const d = fnOf(rhs(answerOf(task, 'ableitung')))
        for (const x of SAMPLES) if (Number.isFinite(f(x)) && Math.abs(x - Math.round(x)) > 0.1) expect(close(d(x), slope(f, x)), `${task.form} x = ${x}`).toBe(true)
      }
    }
    expect([...seen].sort()).toEqual(['beides', 'durch', 'liegt', 'parallel', 'parameter', 'stelle', 'waagrecht'])
  })

  it('Eintippen: die richtige Antwort gibt alle Punkte, typische Fehler werden als solche erkannt', () => {
    let typed = 0
    let errors = 0
    const entryOf = (content: string) => {
      const formulas = [...content.matchAll(/\$([^$]*)\$/g)].map((m) => m[1].split(' = ').at(-1)!)
      return formulas.length === 1 ? formulas[0] : formulas.join('; ')
    }
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const answers: Record<string, string> = truthAnswers(task)
      for (const [id, { build, option }] of truthOf(task)) {
        if (!build.entries) continue
        answers[id] = entryAnswer([[entryOf(option.content)]])
        typed++
        for (const wrong of build.options) {
          if (!wrong.errorRuleId || !/^\$/.test(wrong.content.trim()) || /keine|nur/.test(wrong.content)) continue
          const state = examState(task, { ...truthAnswers(task), [id]: entryAnswer([[entryOf(wrong.content)]]) }).find((s) => s.item.id === id)!
          expect(state.chosen?.errorRuleId, `${task.form} ${id}: ${wrong.content}`).toBe(wrong.errorRuleId)
          errors++
        }
      }
      expect(gradeExam(task, answers).points, `${task.form} ${JSON.stringify(answers)}`).toBe(totalPoints(task))
    }
    expect(typed).toBeGreaterThan(SEEDS.length * 1.5)
    expect(errors).toBeGreaterThan(SEEDS.length * 3)
  })

  it('Befunde der Prüfung: keine leere Antwort, keine falsche Antwort mit denselben waagrechten Tangenten, Namen vor der Eingabe erlaubt', () => {
    const ysOf = (content: string) => [...new Set([...content.matchAll(/\$y = ([^$]+)\$/g)].map((m) => m[1]))].sort().join('|')
    let named = 0
    for (let seed = 1; seed <= 400; seed++) {
      const task = examTask(seed)
      const answers = truthAnswers(task)
      for (const [id, { build, option }] of truthOf(task)) {
        for (const o of build.options) expect(o.content.trim(), `${task.form} ${id}`).not.toBe('')
        if (id.endsWith('-tangenten'))
          for (const o of build.options) if (o.id !== option.id && /\$y = /.test(o.content)) expect(ysOf(o.content), `${task.form} ${o.content}`).not.toBe(ysOf(option.content))
        if (!build.entries) continue
        // so, wie MathLive es schreibt: „t\left(x\right)=“, „x=-2;x=0“, „a=3“
        const formulas = [...option.content.matchAll(/\$([^$]*)\$/g)].map((m) => m[1].replace(/\(x\)/g, '\\left(x\\right)').replace(/ = /g, '='))
        const typed = formulas.length === 1 ? formulas[0] : formulas.join(';')
        expect(gradeExam(task, { ...answers, [id]: entryAnswer([[typed]]) }).points, `${task.form} ${id}: ${typed}`).toBe(totalPoints(task))
        named++
      }
    }
    expect(named).toBeGreaterThan(500)
  })

  it('Arten wie in den Altklausuren: meist waagrechte Tangenten, jede Art und jede Funktion kommt vor', () => {
    const picks = Array.from({ length: 2000 }, (_, i) => examPick(i))
    const share = (k: string) => picks.filter((p) => p.kind === k).length / picks.length
    expect(share('waagrecht') + share('beides')).toBeGreaterThan(0.35)
    for (const { kind } of EXAM_TANGENT_KINDS) expect(share(kind), kind).toBeGreaterThan(0.04)
    for (const fam of ['polynome', 'gebrochen', 'efunktion']) expect(picks.filter((p) => p.family === fam).length / picks.length, fam).toBeGreaterThan(0.25)
  })

  it('Abwechslung: mindestens 100 Formen unter 200 Aufgaben, keine über 3 %', () => {
    const forms = Array.from({ length: 200 }, (_, i) => examTask(1000 + i).form!)
    const stats = varietyStats(forms)
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})
