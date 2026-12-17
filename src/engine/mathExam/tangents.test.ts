import { describe, expect, it } from 'vitest'
import { entryAnswer, examState, gradeExam, itemsOf, totalPoints, truthOf } from '../exam/grade.ts'
import type { ExamAnswers, ExamTask } from '../exam/types.ts'
import { parseRichText } from '../explain/richText.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { varietyStats } from '../tasks/variety.ts'
import { mathErrorInfo, mathExamTask } from './index.ts'
import { TANGENT_EXAM_TASK, examPick, xsOfContent } from './tangents.ts'

// Klausuraufgabe „Tangenten“ (M13 Schritt 7c): dieselben Prüfungen wie für die anderen Mathe-Klausuraufgaben (mathExam.test.ts),
// dazu die Gegenprobe an der angezeigten Funktion mit Kommazahlen (jede Tangente berührt den Graphen an ihrer Stelle, geht durch P
// bzw. Q, waagrechte Tangenten liegen an Stellen mit f' = 0), Folgefehler (Berührpunkt aus der eigenen Ableitung, Tangente aus dem
// eigenen Berührpunkt, Punktprobe mit der eigenen Tangente, Tangenten an den eigenen Stellen), Eintippen und die Anteile der Arten.

const SEEDS = Array.from({ length: 120 }, (_, i) => i + 1)
const examTask = (seed: number) => mathExamTask(TANGENT_EXAM_TASK, seed)!
const truthAnswers = (task: ExamTask): Record<string, string> => Object.fromEntries([...truthOf(task)].map(([id, t]) => [id, t.option.id]))
const kindOf = (task: ExamTask) => task.form!.split(':')[2]
const close = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))
const itemPoints = (task: ExamTask, answers: ExamAnswers, id: string) => gradeExam(task, answers).parts.flatMap((p) => p.items).find((r) => r.item.id === id)!.points

function exprOf(latex: string): Expr {
  const parsed = parseLatex(latex.trim())
  if (!parsed.ok) throw new Error(`nicht lesbar: ${latex} (${parsed.message})`)
  return parsed.expr
}
// Funktionen der Angabe: f und (parallele Tangenten) g; mit Parameter a
function functionsOf(task: ExamTask): Map<string, Expr> {
  const body = task.givenLatex.replace(/^\\begin\{gathered\}|\\end\{gathered\}$/g, '')
  return new Map(body.split('\\\\').map((line) => {
    const m = /^\s*([fg])\(x\) = (.*)$/.exec(line)!
    return [m[1], exprOf(m[2])] as const
  }))
}
const valueAt = (e: Expr, x: number, a = 0) => evaluate(e, { x, a })
const slopeAt = (e: Expr, x: number, a = 0) => {
  const h = 1e-4
  return (valueAt(e, x + h, a) - valueAt(e, x - h, a)) / (2 * h)
}
// Geraden einer Antwort: „$t_1(x) = …$“, „$t(x) = …$“
function linesOf(content: string): Map<string, Expr> {
  return new Map([...content.matchAll(/\$(t(?:_\w)?)\(x\) = ([^$]+)\$/g)].map((m) => [m[1], exprOf(m[2].replace(/\\cdot/g, '\\cdot '))] as const))
}
const truthContent = (task: ExamTask, id: string) => truthOf(task).get(id)!.option.content
const pointOf = (prompt: string, name: string) => {
  const m = new RegExp(`${name}\\\\left\\((-?\\d+) \\\\mid ([^)]*?)\\\\right\\)`).exec(prompt)!
  return { x: Number(m[1]), y: valueAt(exprOf(m[2]), 0) }
}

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
      expect(max, task.form).toBeGreaterThanOrEqual(3)
      expect(max, task.form).toBeLessThanOrEqual(8)
      expectRenderable(task.intro, task.form!)
      expect(latexProblem(task.givenLatex, { checkUgly: false }), task.givenLatex).toBeNull()
      for (const part of task.parts) {
        expect(part.items.reduce((s, it) => s + it.points, 0)).toBe(part.points)
        expectRenderable(part.prompt, `${task.form} ${part.id}`)
      }
      for (const [id, { build }] of truthOf(task)) {
        const item = itemsOf(task).find((x) => x.id === id)!
        expect(item.paperFirst, id).toBe(true)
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
      expect(task.resultGraph, task.form).toBeDefined()
    }
  })

  it('Gegenprobe an der angezeigten Funktion: Ableitung, Stellen und Tangenten stimmen', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const kind = kindOf(task)
      const fns = functionsOf(task)
      const f = fns.get('f')!
      const ctx = `${task.form}`
      // Parameter: a aus der Antwort einsetzen
      const a = kind === 'parameter' ? valueAt(exprOf(/^\$a = ([^$]+)\$$/.exec(truthContent(task, 'a-parameter'))![1]), 0) : 0
      // die richtige Ableitung stimmt mit dem Differenzenquotienten überein (nicht bei zwei Funktionen)
      if (itemsOf(task).some((it) => it.id === 'a-ableitung')) {
        const d = exprOf(/^\$f'\(x\) = ([^$]+)\$$/.exec(truthContent(task, 'a-ableitung'))![1])
        for (const x of [-1.7, -0.4, 0.9, 2.3]) {
          const want = slopeAt(f, x, a)
          if (Number.isFinite(want) && Math.abs(want) < 1e5) expect(close(valueAt(d, x, a), want, 1e-5), `${ctx} f'(${x})`).toBe(true)
        }
      }
      // Tangente berührt f an der Stelle x0: gleiche Höhe und Steigung
      const touches = (t: Expr, g: Expr, x0: number) => {
        expect(close(valueAt(t, x0), valueAt(g, x0, a)), `${ctx}: Höhe bei ${x0}`).toBe(true)
        expect(close(slopeAt(t, x0), slopeAt(g, x0, a), 1e-5), `${ctx}: Steigung bei ${x0}`).toBe(true)
      }
      if (kind === 'stelle' || kind === 'probe' || kind === 'beides' || kind === 'parameter') {
        const lineId = itemsOf(task).find((it) => it.id.endsWith('-gleichung'))!.id
        const x0 = Number(/x_0 = (-?\d+)/.exec(task.parts.map((p) => p.prompt).join(' '))![1])
        touches(linesOf(truthContent(task, lineId)).get('t')!, f, x0)
        if (kind === 'probe') {
          const Q = pointOf(task.parts[1].prompt, 'Q')
          const on = Math.abs(valueAt(linesOf(truthContent(task, lineId)).get('t')!, Q.x) - Q.y) < 1e-9
          expect(truthContent(task, 'b-probe').includes('nicht'), ctx).toBe(!on)
        }
        if (kind === 'parameter') {
          const Q = pointOf(task.parts[0].prompt, 'Q')
          expect(close(valueAt(linesOf(truthContent(task, lineId)).get('t')!, Q.x), Q.y), `${ctx}: Q`).toBe(true)
        }
      }
      if ((kind === 'waagrecht' || kind === 'beides') && itemsOf(task).some((it) => it.id === 'b-tangenten')) {
        const xs = xsOfContent(truthContent(task, 'a-stellen'))!
        for (const x of xs) expect(Math.abs(slopeAt(f, x)), `${ctx}: f'(${x})`).toBeLessThan(1e-5)
        // keine weitere Stelle mit Vorzeichenwechsel von f' zwischen −10 und 10 (außer an Polen)
        for (let x = -10; x < 10; x += 0.01) {
          const [l, r] = [slopeAt(f, x), slopeAt(f, x + 0.01)]
          if (Number.isFinite(l) && Number.isFinite(r) && Math.abs(l) < 1e4 && Math.abs(r) < 1e4 && Math.sign(l) * Math.sign(r) < 0)
            expect(xs.some((s) => Math.abs(s - x) < 0.03), `${ctx}: Wechsel bei ${x.toFixed(2)}`).toBe(true)
        }
        for (const m of truthContent(task, 'b-tangenten').matchAll(/\$y = ([^$]+)\$ \(bei \$x = (-?\d+)\$\)/g))
          expect(close(valueAt(exprOf(m[1]), 0), valueAt(f, Number(m[2]))), `${ctx}: Höhe bei ${m[2]}`).toBe(true)
      }
      if (kind === 'durch') {
        const P = pointOf(task.parts[0].prompt, 'P')
        const xs = xsOfContent(truthContent(task, 'a-beruehrstellen'))!
        const lines = [...linesOf(truthContent(task, 'b-tangenten')).values()]
        expect(lines.length, ctx).toBe(xs.length)
        lines.forEach((t, i) => {
          touches(t, f, xs[i])
          expect(close(valueAt(t, P.x), P.y), `${ctx}: durch P`).toBe(true)
        })
      }
      if (kind === 'parallel') {
        const g = fns.get('g')!
        const xs = xsOfContent(truthContent(task, 'a-stellen'))!
        for (const x of xs) expect(close(slopeAt(f, x), slopeAt(g, x), 1e-5), `${ctx}: f' = g' bei ${x}`).toBe(true)
        const lines = linesOf(truthContent(task, itemsOf(task).at(-1)!.id))
        if (lines.has('t_f')) {
          const x1 = Math.max(...xs)
          touches(lines.get('t_f')!, f, x1)
          touches(lines.get('t_g')!, g, x1)
        } else [...lines.values()].forEach((t, i) => touches(t, f, xs[i]))
      }
    }
  })

  it('Folgefehler: wer mit einer falschen Antwort richtig weiterrechnet, bekommt die Punkte der späteren Frage', () => {
    const followed = new Map<string, number>()
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const truth = truthAnswers(task)
      for (const item of itemsOf(task)) {
        for (const dep of item.dependsOn) {
          const depBuild = truthOf(task).get(dep)!.build
          for (const wrong of depBuild.options.filter((o) => o.id !== depBuild.correct)) {
            const answers = { ...truth, [dep]: wrong.id }
            const state = examState(task, answers).find((s) => s.item.id === item.id)!
            const build = state.build!
            expect(build.options.some((o) => o.id === build.expected), `${task.form} ${item.id}`).toBe(true)
            if (build.expected === build.correct) continue
            const key = `${kindOf(task)}:${item.id.slice(2)}`
            followed.set(key, (followed.get(key) ?? 0) + 1)
            // weitergerechnet: volle Punkte für die spätere Frage, die frühere zählt nicht
            expect(itemPoints(task, { ...answers, [item.id]: build.expected }, item.id), `${task.form} ${item.id}`).toBe(item.points)
            expect(itemPoints(task, answers, dep), `${task.form} ${dep}`).toBe(0)
            expectRenderable(build.explanation.detailed, item.id)
            // Tangente aus dem eigenen Berührpunkt: geht durch ihn mit seiner Steigung
            if (item.id.endsWith('-gleichung')) {
              const p = /\\left\((-?\d+) \\mid ([^)]*?)\\right\),\\quad m = (.*)\$$/.exec(wrong.content)!
              const t = linesOf(build.expected).get('t')!
              const [x0, y, m] = [Number(p[1]), valueAt(exprOf(p[2]), 0), valueAt(exprOf(p[3]), 0)]
              expect(close(valueAt(t, x0), y), `${task.form}: ${wrong.content} → ${build.expected}`).toBe(true)
              expect(close(valueAt(t, x0 + 1) - valueAt(t, x0), m), `${task.form}: ${wrong.content} → ${build.expected}`).toBe(true)
            }
          }
        }
      }
    }
    // jede Art von Folgefehler kommt vor
    for (const key of ['stelle:punkt', 'stelle:gleichung', 'probe:probe', 'waagrecht:stellen', 'waagrecht:tangenten', 'beides:punkt', 'durch:ansatz', 'durch:tangenten', 'parallel:paar'])
      expect(followed.get(key) ?? 0, `${key} (${[...followed.keys()].join(', ')})`).toBeGreaterThan(0)
  })

  it('Folgefehler fehlen nicht: Tangente nach jedem falschen Berührpunkt, Tangenten nach allen falschen Stellen (auch Brüchen)', () => {
    let checked = 0
    for (const seed of Array.from({ length: 300 }, (_, i) => i + 1)) {
      const task = examTask(seed)
      const truth = truthAnswers(task)
      const family = task.form!.split(':')[3]
      for (const item of itemsOf(task)) {
        const dep = item.dependsOn[0]
        const lines = /-(gleichung|tangenten|paar|probe)$/.test(item.id) && dep !== undefined
        if (!lines) continue
        const depBuild = truthOf(task).get(dep)!.build
        for (const wrong of depBuild.options.filter((o) => o.id !== depBuild.correct)) {
          const build = examState(task, { ...truth, [dep]: wrong.id }).find((s) => s.item.id === item.id)!.build!
          const xs = xsOfContent(wrong.content)
          // ohne Folgefehler nur: Stellen mit e-Funktion, die keine ganzen Zahlen sind (nicht exakt), eine Stelle am Pol (dort gibt es keine
          // Tangente), bei parallelen Tangenten dieselbe größte Stelle
          const f = functionsOf(task).get('f')!
          // Punktprobe: eine andere Tangente mit demselben Wert bei x_Q gibt dieselbe Antwort
          const sameAtQ = (() => {
            if (item.id !== 'b-probe') return false
            const Q = pointOf(task.parts[1].prompt, 'Q')
            return close(valueAt(linesOf(wrong.content).get('t')!, Q.x), valueAt(linesOf(truthContent(task, dep)).get('t')!, Q.x))
          })()
          const allowed =
            sameAtQ ||
            (xs !== null &&
            ((family === 'efunktion' && xs.some((x) => !Number.isInteger(x))) ||
              xs.some((x) => !Number.isFinite(valueAt(f, x))) ||
              (item.id === 'b-paar' && Math.max(...xs) === Math.max(...xsOfContent(truthContent(task, dep))!))))
          if (build.expected === build.correct) expect(allowed, `${task.form} ${dep} = ${wrong.content} → ${item.id}`).toBe(true)
          checked++
        }
      }
    }
    expect(checked).toBeGreaterThan(300)
  })

  it('Folgefehler über drei Fragen: falsche Ableitung → Berührpunkt → Tangente → Punktprobe', () => {
    let chains = 0
    for (let seed = 1; seed <= 400 && chains < 10; seed++) {
      const task = examTask(seed)
      if (kindOf(task) !== 'probe') continue
      const truth = truthAnswers(task)
      const deriv = truthOf(task).get('a-ableitung')!.build
      for (const wrong of deriv.options.filter((o) => o.id !== deriv.correct)) {
        let answers: ExamAnswers = { ...truth, 'a-ableitung': wrong.id }
        for (const id of ['a-punkt', 'a-gleichung', 'b-probe']) {
          const build = examState(task, answers).find((s) => s.item.id === id)!.build!
          answers = { ...answers, [id]: build.expected }
        }
        const result = gradeExam(task, answers)
        expect(result.points, task.form).toBe(totalPoints(task) - 1.5)
        chains++
      }
    }
    expect(chains).toBeGreaterThan(5)
  })

  it('Eintippen: richtige Ableitung, Stellen, Tangente und Parameter geben die Punkte; typische Fehler werden erkannt', () => {
    let typed = 0
    let recognized = 0
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const answers: Record<string, string> = truthAnswers(task)
      for (const [id, { build, option }] of truthOf(task)) {
        if (!build.entries) continue
        const rhs = (content: string) => /^\$[^=$]+ = ([^$]+)\$$/.exec(content)?.[1] ?? null
        const typedOf = (content: string): string | null => {
          if (build.entries!.groups[0].shape === 'term') return rhs(content)
          const xs = xsOfContent(content) ?? (rhs(content) ? [valueAt(exprOf(rhs(content)!), 0)] : null)
          return xs ? xs.join('; ') : null
        }
        const input = typedOf(option.content)
        expect(input, `${task.form} ${id}: ${option.content}`).not.toBeNull()
        answers[id] = entryAnswer([[input!]])
        typed++
        for (const wrong of build.options.filter((o) => o.errorRuleId)) {
          const w = typedOf(wrong.content)
          if (!w) continue
          const state = examState(task, { ...truthAnswers(task), [id]: entryAnswer([[w]]) }).find((s) => s.item.id === id)!
          expect(state.chosen?.errorRuleId, `${task.form} ${id}: ${wrong.content}`).toBe(wrong.errorRuleId)
          recognized++
        }
      }
      expect(gradeExam(task, answers).points, task.form).toBe(totalPoints(task))
    }
    expect(typed).toBeGreaterThan(SEEDS.length)
    expect(recognized).toBeGreaterThan(SEEDS.length)
  })

  it('eingetippte falsche Ableitung: Berührpunkt und Steigung rechnen mit ihr weiter', () => {
    let checked = 0
    for (const seed of SEEDS) {
      const task = examTask(seed)
      if (!itemsOf(task).some((it) => it.id === 'a-punkt')) continue
      const deriv = truthOf(task).get('a-ableitung')!.build
      for (const wrong of deriv.options.filter((o) => o.id !== deriv.correct)) {
        const latex = /^\$f'\(x\) = ([^$]+)\$$/.exec(wrong.content)![1]
        const chosen = examState(task, { ...truthAnswers(task), 'a-ableitung': wrong.id }).find((s) => s.item.id === 'a-punkt')!.build!.expected
        const typed = examState(task, { ...truthAnswers(task), 'a-ableitung': entryAnswer([[latex]]) }).find((s) => s.item.id === 'a-punkt')!.build!.expected
        expect(typed, task.form).toBe(chosen)
        checked++
      }
    }
    expect(checked).toBeGreaterThan(20)
  })

  it('keine Frage zeigt das Ergebnis einer früheren Frage desselben Teils', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const truth = truthOf(task)
      for (const part of task.parts)
        for (const [i, earlier] of part.items.entries()) {
          const content = truth.get(earlier.id)!.option.content.trim()
          const rhs = /^\$([^$]*)\$$/.exec(content)?.[1].split(' = ').at(-1)?.trim() ?? null
          const values = [...content.matchAll(/\$([^$]+)\$/g)].map((m) => m[0])
          for (const later of part.items.slice(i + 1)) {
            if (rhs && rhs.replace(/\s/g, '').length >= 8) expect(later.question, `${task.form} ${earlier.id} → ${later.id}`).not.toContain(rhs)
            // Stellen wie „$x = 2$“ nicht wörtlich
            for (const v of values.filter((s) => /^\$x(_0)? = /.test(s))) expect(later.question, `${task.form} ${earlier.id} → ${later.id}`).not.toContain(v)
          }
        }
    }
  })

  it('keine Antwort zur Auswahl verrät eine frühere Antwort, außer die Frage kommt erst nach ihr (Antworten lassen sich in jeder Reihenfolge aufdecken)', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const truth = truthOf(task)
      const items = itemsOf(task)
      // Fragen, von denen eine Frage (auch über Umwege) abhängt
      const before = (id: string): Set<string> => {
        const out = new Set<string>()
        const walk = (x: string) => items.find((it) => it.id === x)!.dependsOn.forEach((d) => (out.has(d) ? null : (out.add(d), walk(d))))
        walk(id)
        return out
      }
      for (const [i, earlier] of items.entries()) {
        const content = truth.get(earlier.id)!.option.content.trim()
        const rhs = /^\$([^$]*)\$$/.exec(content)?.[1].split(' = ').at(-1)?.trim() ?? null
        const shown = [...(rhs && rhs.replace(/\s/g, '').length >= 8 ? [rhs, rhs.replace(/x/g, 'x_0')] : []), ...(/^(\$x(_0)? = [^$]+\$(, | und )?)+$/.test(content) ? [...content.matchAll(/\$x(_0)? = [^$]+\$/g)].map((m) => m[0]) : [])]
        for (const later of items.slice(i + 1)) {
          if (before(later.id).has(earlier.id)) continue
          for (const o of truth.get(later.id)!.build.options)
            for (const s of shown) expect(o.content, `${task.form} ${earlier.id} → ${later.id}`).not.toContain(s)
        }
      }
    }
  })

  it('Arten wie in den Altklausuren: meist waagrechte Tangenten mit Art, alle anderen kommen vor', () => {
    const count = new Map<string, number>()
    const n = 3000
    for (let seed = 1; seed <= n; seed++) {
      const p = examPick(seed)
      count.set(p.kind, (count.get(p.kind) ?? 0) + 1)
      count.set(p.family, (count.get(p.family) ?? 0) + 1)
    }
    expect(((count.get('waagrecht') ?? 0) + (count.get('beides') ?? 0)) / n).toBeGreaterThan(0.4)
    for (const k of ['stelle', 'probe', 'durch', 'parameter', 'parallel']) expect((count.get(k) ?? 0) / n, k).toBeGreaterThan(0.05)
    for (const fam of ['polynome', 'gebrochen', 'efunktion']) expect((count.get(fam) ?? 0) / n, fam).toBeGreaterThan(0.25)
    // die Art der Nummer ist die der Aufgabe
    for (const seed of SEEDS) expect(kindOf(examTask(seed))).toBe(examPick(seed).kind)
  })

  it('Abwechslung: mindestens 100 Formen unter 200 Aufgaben, keine über 3 %', () => {
    const forms = Array.from({ length: 200 }, (_, i) => examTask(1000 + i).form!)
    const stats = varietyStats(forms)
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})
