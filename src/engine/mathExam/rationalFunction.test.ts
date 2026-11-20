import { describe, expect, it } from 'vitest'
import { entryAnswer, examState, gradeExam, itemsOf, totalPoints, truthOf } from '../exam/grade.ts'
import type { ExamTask } from '../exam/types.ts'
import { cardById } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { varietyStats } from '../tasks/variety.ts'
import { readList } from './curveEntries.ts'
import { mathErrorInfo, mathExamTask } from './index.ts'
import { rationalOf } from './items.ts'
import { NO_INTERCEPT_CONTENT, RATIONAL_EXAM_TASK, examPlan } from './rationalFunction.ts'

// Klausuraufgabe „Gebrochen-rationale Funktion untersuchen“ (M13 Schritt 6b-2): dieselben Prüfungen wie für die anderen
// Mathe-Klausuraufgaben (mathExam.test.ts), dazu die Gegenprobe an der angezeigten Funktion mit Kommazahlen (Lücken mit Art und
// Ordnung, Nullstellen mit Ordnung, f(0), Pole, Asymptote, Vorzeichen in jedem Stück), Eintippen von Mengen, Stellen, Zahlen und
// der Asymptote mit Erkennen der typischen Fehler, Folgefehler im Vorzeichenschema und die Anteile wie in den Altklausuren.

const SEEDS = Array.from({ length: 80 }, (_, i) => i + 1)
const examTask = (seed: number) => mathExamTask(RATIONAL_EXAM_TASK, seed)!
const truthAnswers = (task: ExamTask): Record<string, string> => Object.fromEntries([...truthOf(task)].map(([id, t]) => [id, t.option.id]))
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))
const itemOf = (task: ExamTask, id: string) => itemsOf(task).find((it) => it.id === id) ?? null

function exprOf(latex: string): Expr {
  const parsed = parseLatex(latex)
  if (!parsed.ok) throw new Error(`nicht lesbar: ${latex} (${parsed.message})`)
  return parsed.expr
}
const functionOf = (task: ExamTask) => exprOf(task.givenLatex.replace(/^f\(x\) = /, ''))
const at = (e: Expr, x: number) => evaluate(e, { x })
const INTS = Array.from({ length: 21 }, (_, i) => i - 10)
const excludedOf = (f: Expr) => INTS.filter((a) => !Number.isFinite(at(f, a)))
// Ordnung von |f| ~ c·|x − a|^k nahe a (k > 0 Nullstelle, k < 0 Pol)
function orderAt(f: Expr, a: number): number {
  const [h1, h2] = [1e-2, 1e-3]
  const v1 = Math.abs(at(f, a + h1)) + Math.abs(at(f, a - h1))
  const v2 = Math.abs(at(f, a + h2)) + Math.abs(at(f, a - h2))
  return Math.round(Math.log(v1 / v2) / Math.log(h1 / h2))
}
// Zahl als LaTeX für die Kästchen, z. B. „-\frac{3}{4}“
function entryLatex(x: number): string {
  const r = rationalOf(x)!
  const [n, d] = [Number(r.n), Number(r.d)]
  return d === 1 ? String(n) : `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`
}
const zerosOfText = (content: string) => [...content.matchAll(/x = (-?\d+)\$ \((\d+)\. Ordnung\)/g)].map((m) => ({ at: Number(m[1]), order: Number(m[2]) }))
const xsOfText = (content: string) => [...content.matchAll(/x = (-?\d+)\$/g)].map((m) => Number(m[1]))
const yOfContent = (content: string) => {
  const m = /^\$S_y\\left\(0 \\mid (.*)\\right\)\$$/.exec(content)
  return m ? at(exprOf(m[1]), 0) : null
}
const domainOf = (content: string) => {
  const m = /\\left\\\{(.*)\\right\\\}/.exec(content)
  return m ? m[1].split(',').map((x) => Number(x.trim())) : []
}
// Vorzeichenschema: Stellen mit N1, P2, H und die Vorzeichen zwischen den Stellen
function schemeOfContent(content: string): { points: { at: number; label: string }[]; signs: number[] } {
  const body = content.replace(/^\$\\begin\{array\}\{[^}]*\}/, '').replace(/\\end\{array\}\$$/, '')
  const [head, row] = body.split('\\\\').map((l) => l.replace('\\hline', '').split('&').map((c) => c.trim()))
  const sign = (c: string) => (c === '\\oplus' ? 1 : c === '\\ominus' ? -1 : Number.NaN)
  return {
    points: head
      .slice(1)
      .map((c, i) => [c, i + 1] as const)
      .filter((_, i) => i % 2 === 1)
      .map(([c, i]) => ({ at: Number(c), label: row[i].replace(/^\\text\{(.*)\}$/, '$1') })),
    signs: row.slice(1).filter((_, i) => i % 2 === 0).map(sign),
  }
}

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\+ -|- -/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
  }
}

const PROMPTS = [
  'Bestimme den Definitionsbereich von $f$ und die Art jeder Definitionslücke (bei Polen mit Ordnung).',
  'Bestimme die Nullstellen von $f$ mit ihrer Ordnung und den Schnittpunkt des Graphen mit der $y$-Achse.',
  'Bestimme alle Asymptoten von $f$ und gib an, von welcher Seite sich der Graph für $x \\to \\pm\\infty$ der Asymptote nähert.',
  'Stelle das Vorzeichenschema von $f$ auf.',
  'Skizziere den Graphen von $f$ mit allen Asymptoten.',
]

describe('Klausuraufgabe gebrochen-rationale Funktion', () => {
  it('Punkte wie in der Klausur (8 bis 12), Teile a bis e, Fragen vollständig und lesbar, alles richtig gibt alle Punkte', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const max = totalPoints(task)
      expect(max, task.form).toBeGreaterThanOrEqual(8)
      expect(max, task.form).toBeLessThanOrEqual(12)
      expect(task.title).toBe('Gebrochen-rationale Funktion untersuchen')
      expect(task.note).toBe('Ohne Taschenrechner.')
      expect(latexProblem(task.givenLatex, { checkUgly: false }), task.givenLatex).toBeNull()
      expect(task.parts.map((p) => p.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
      expect(task.parts.map((p) => p.prompt)).toEqual(PROMPTS)
      for (const part of task.parts) {
        expect(part.items.reduce((s, it) => s + it.points, 0), `${task.form} ${part.id}`).toBe(part.points)
        expect(part.items.every((it) => it.id.startsWith(`${part.id}-`)), part.id).toBe(true)
        expectRenderable(part.prompt, part.id)
      }
      for (const id of ['a-definition', 'a-luecken', 'b-nullstellen', 'b-achse', 'c-senkrecht', 'c-asymptote', 'c-annaeherung', 'd-vorzeichen', 'e-skizze']) expect(itemOf(task, id), `${task.form} ${id}`).not.toBeNull()
      for (const [id, { build }] of truthOf(task)) {
        const item = itemOf(task, id)!
        expectRenderable(item.question, id)
        expectRenderable(build.explanation.detailed, id)
        expect(item.paperFirst, id).toBe(true)
        expect(item.final, id).toBeUndefined()
        expect(build.options.length, `${task.form} ${id}`).toBeGreaterThanOrEqual(3)
        expect(new Set(build.options.map((o) => o.id)).size).toBe(build.options.length)
        for (const o of build.options) {
          expectRenderable(o.content, id)
          if (o.errorRuleId) expect(mathErrorInfo(o.errorRuleId)?.why, o.errorRuleId).toBeDefined()
        }
        for (const c of item.cards) expect(cardById(c), `${id}: ${c}`).toBeDefined()
      }
      expect(gradeExam(task, truthAnswers(task)).points, task.form).toBe(max)
      // nach der Abgabe die ganze Kurve
      expect(task.resultSketch?.stage.curve, task.form).toBe(true)
    }
  })

  it('Gegenprobe an der angezeigten Funktion: Lücken, Nullstellen, f(0), Pole, Asymptote, Vorzeichenschema', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const f = functionOf(task)
      const ctx = task.givenLatex
      const truth = truthOf(task)
      const right = (id: string) => truth.get(id)!.option.content
      const excluded = excludedOf(f)
      expect(domainOf(right('a-definition')), ctx).toEqual(excluded)
      // Art jeder Lücke: Pol mit Ordnung aus dem Wachstum, sonst hebbar
      const gaps = [...right('a-luecken').matchAll(/\$x = (-?\d+)\$: ([^,]+)/g)].map((m) => [Number(m[1]), m[2]] as const)
      expect(gaps.map(([a]) => a), ctx).toEqual(excluded)
      for (const [a, label] of gaps) expect(label, `${ctx} bei ${a}`).toBe(orderAt(f, a) >= 0 ? 'hebbare Lücke' : `Pol ${-orderAt(f, a)}. Ordnung`)
      // Nullstellen mit Ordnung
      const zeros = INTS.filter((a) => !excluded.includes(a) && Math.abs(at(f, a)) < 1e-9)
      expect(zerosOfText(right('b-nullstellen')), ctx).toEqual(zeros.map((a) => ({ at: a, order: orderAt(f, a) })))
      // f(0)
      const f0 = at(f, 0)
      if (Number.isFinite(f0)) expect(close(yOfContent(right('b-achse'))!, f0), ctx).toBe(true)
      else expect(right('b-achse'), ctx).toBe(NO_INTERCEPT_CONTENT)
      // senkrechte Asymptoten an den Polen
      expect(xsOfText(right('c-senkrecht')), ctx).toEqual(excluded.filter((a) => orderAt(f, a) < 0))
      // Asymptote: f − Asymptote → 0 für x → ±∞, eine Gerade
      const asy = exprOf(right('c-asymptote').replace(/^\$y = |\$$/g, ''))
      for (const X of [1e3, 1e4, 1e5]) for (const x of [X, -X]) expect(Math.abs(at(f, x) - at(asy, x)), ctx).toBeLessThan(200 / X)
      expect(close(at(asy, 3.37) - 2 * at(asy, 2.37) + at(asy, 1.37), 0), ctx).toBe(true)
      // Vorzeichenschema: Stellen wie oben, Vorzeichen von f in jedem Stück
      const scheme = schemeOfContent(right('d-vorzeichen'))
      const pts = scheme.points.map((p) => p.at)
      expect(pts, ctx).toEqual([...excluded, ...zeros].sort((u, v) => u - v))
      const mids = [pts[0] - 1, ...pts.slice(1).map((p, k) => (pts[k] + p) / 2), pts.at(-1)! + 1]
      expect(mids.map((x) => Math.sign(at(f, x))), ctx).toEqual(scheme.signs)
    }
  })

  it('Eintippen: die richtigen Werte geben alle Punkte, typische Fehler werden als solche erkannt', () => {
    let errors = 0
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const answers: Record<string, string> = truthAnswers(task)
      const f = functionOf(task)
      const excluded = excludedOf(f)
      const zeros = INTS.filter((a) => !excluded.includes(a) && Math.abs(at(f, a)) < 1e-9)
      // was man eintippt: Listen mit Semikolon, Zahlen als Bruch, die Asymptote wie in der Antwort
      const typed = (id: string, content: string): string | null => {
        if (id === 'a-definition') return content.startsWith('$D_f = \\mathbb{R} \\setminus') ? domainOf(content).join('; ') : null
        if (id === 'b-nullstellen') return zerosOfText(content).flatMap((z) => Array.from({ length: z.order }, () => z.at)).join('; ') || null
        if (id === 'c-senkrecht') return xsOfText(content).join('; ') || null
        if (id === 'b-achse') return yOfContent(content) === null ? null : entryLatex(yOfContent(content)!)
        if (id === 'a-wert') return content.startsWith('$') ? entryLatex(at(exprOf(content.slice(1, -1)), 0)) : null
        if (id === 'c-asymptote') return content.startsWith('$y = ') ? content.slice(5, -1) : null
        return null
      }
      for (const [id, { build, option }] of truthOf(task)) {
        if (!build.entries) continue
        const text = typed(id, option.content)!
        expect(text, `${task.form} ${id}`).not.toBeNull()
        expect(build.entries.check([[text]]).kind, `${task.form} ${id}: ${text}`).toBe('correct')
        answers[id] = entryAnswer([[text]])
        for (const wrong of build.options) {
          const w = wrong.errorRuleId ? typed(id, wrong.content) : null
          if (w === null) continue
          const state = examState(task, { ...truthAnswers(task), [id]: entryAnswer([[w]]) }).find((s) => s.item.id === id)!
          expect(state.chosen?.errorRuleId, `${task.form} ${id}: ${wrong.content}`).toBe(wrong.errorRuleId)
          expect(state.chosen?.id.startsWith('eingabe:')).toBe(true)
          errors++
        }
      }
      // eingetippt gibt alles richtig alle Punkte
      expect(gradeExam(task, answers).points, task.form).toBe(totalPoints(task))
      // Nullstellen in anderer Reihenfolge und D_f mit Komma und Klammern zählen auch
      const zItem = truthOf(task).get('b-nullstellen')!.build
      expect(zItem.entries!.check([[[...zeros].reverse().flatMap((a) => Array.from({ length: orderAt(f, a) }, () => a)).join(';')]]).kind, task.form).toBe('correct')
      expect(truthOf(task).get('a-definition')!.build.entries!.check([[`\\left\\{${excluded.join('{,}')}\\right\\}`]]).kind, task.form).toBe('correct')
    }
    expect(errors).toBeGreaterThan(SEEDS.length)
  })

  it('Eintippen: ungekürzt halbe Punkte, unlesbar wie offen, Liste mit Semikolon oder Komma', () => {
    expect(readList('1; -2')).toEqual([1, -2])
    expect(readList('\\left\\{3{,}-1\\right\\}')).toEqual([3, -1])
    expect(readList('')).toBeNull()
    expect(typeof readList('1; y')).toBe('string')
    let half = 0
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const item = truthOf(task).get('b-achse')!
      if (!item.build.entries) continue
      const v = yOfContent(item.option.content)!
      const r = rationalOf(v)!
      // zweimal so großer Zähler und Nenner: richtig, aber nicht fertig
      const unreduced = `\\frac{${2 * Number(r.n)}}{${2 * Number(r.d)}}`
      if (v === 0) continue
      const state = examState(task, { ...truthAnswers(task), 'b-achse': entryAnswer([[unreduced]]) }).find((s) => s.item.id === 'b-achse')!
      expect(state.chosen?.share?.value, `${task.form} ${unreduced}`).toBe(0.5)
      half++
      const open = examState(task, { ...truthAnswers(task), 'b-achse': entryAnswer([['y']]) }).find((s) => s.item.id === 'b-achse')!
      expect(open.chosen).toBeNull()
    }
    expect(half).toBeGreaterThan(SEEDS.length / 2)
  })

  it('d) rechnet mit den eigenen Lücken und Nullstellen weiter: eine falsche Ordnung kostet nur ihre eigenen Punkte', () => {
    let follow = 0
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const base = truthAnswers(task)
      const gaps = truthOf(task).get('a-luecken')!.build
      const scheme = itemOf(task, 'd-vorzeichen')!
      for (const wrong of gaps.options.filter((o) => o.errorRuleId)) {
        const answers = { ...base, 'a-luecken': wrong.id }
        const state = examState(task, answers).find((s) => s.item.id === 'd-vorzeichen')!
        if (state.build!.expected === state.build!.correct) continue
        // das Schema aus den eigenen Stellen steht zur Auswahl und gibt d) voll
        expect(state.build!.options.some((o) => o.id === state.build!.expected), task.form).toBe(true)
        const graded = gradeExam(task, { ...answers, 'd-vorzeichen': state.build!.expected })
        expect(graded.points, `${task.form} ${wrong.content}`).toBe(totalPoints(task) - itemOf(task, 'a-luecken')!.points)
        // die ganz richtige Antwort gibt d) auch voll
        expect(gradeExam(task, answers).points).toBe(totalPoints(task) - itemOf(task, 'a-luecken')!.points)
        expect(scheme.points).toBe(2)
        follow++
      }
    }
    expect(follow).toBeGreaterThan(10)
  })

  it('d) rechnet mit den eigenen Nullstellen aus b) weiter, gewählt oder eingetippt; Kommazahlen eingetippt ohne Folgefehler', () => {
    let follow = 0
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const f = functionOf(task)
      const base = truthAnswers(task)
      const max = totalPoints(task)
      const zerosPoints = itemOf(task, 'b-nullstellen')!.points
      const gaps = [...truthOf(task).get('a-luecken')!.option.content.matchAll(/\$x = (-?\d+)\$: ([^,]+)/g)].map((m) => {
        const pole = /^Pol (\d+)\. Ordnung$/.exec(m[2])
        return { at: Number(m[1]), label: pole ? `P${pole[1]}` : 'H', change: pole ? Number(pole[1]) % 2 === 1 : Number.NaN }
      })
      // Schema aus den eigenen Stellen, unabhängig gerechnet: rechts das Vorzeichen von f für große x, nach links Wechsel bei ungerader
      // Ordnung; an einer hebbaren Lücke wie die angezeigte Funktion (Vorzeichen links und rechts daneben)
      const ownScheme = (zeros: readonly { at: number; order: number }[]) => {
        const pts = [
          ...gaps.map((g) => ({ ...g, change: Number.isNaN(g.change) ? Math.sign(at(f, g.at - 1e-3)) !== Math.sign(at(f, g.at + 1e-3)) : g.change })),
          ...zeros.map((z) => ({ at: z.at, label: `N${z.order}`, change: z.order % 2 === 1 })),
        ].sort((u, v) => u.at - v.at)
        const signs = [Math.sign(at(f, 1e6))]
        for (let k = pts.length - 1; k >= 0; k--) signs.unshift(pts[k].change ? -signs[0] : signs[0])
        return { points: pts.map((p) => ({ at: p.at, label: p.label })), signs }
      }
      const check = (answer: string, zeros: readonly { at: number; order: number }[], context: string) => {
        const answers = { ...base, 'b-nullstellen': answer }
        const d = examState(task, answers).find((s) => s.item.id === 'd-vorzeichen')!.build!
        // eine Stelle doppelt (Nullstelle an einer Lücke): kein eigenes Schema, es bleibt das richtige
        if (zeros.some((z) => gaps.some((g) => g.at === z.at))) return expect(d.expected, context).toBe(d.correct)
        expect(schemeOfContent(d.expected), context).toEqual(ownScheme(zeros))
        expect(d.options.some((o) => o.id === d.expected), context).toBe(true)
        // nur die Punkte der Nullstellen fehlen, d) gibt es voll
        expect(gradeExam(task, { ...answers, 'd-vorzeichen': d.expected }).points, context).toBe(max - zerosPoints)
        if (d.expected !== d.correct) follow++
      }
      for (const wrong of truthOf(task).get('b-nullstellen')!.build.options.filter((o) => o.errorRuleId)) {
        const zeros = zerosOfText(wrong.content)
        check(wrong.id, zeros, `${task.form} gewählt ${wrong.content}`)
        // dieselben Nullstellen eingetippt
        if (zeros.length > 0) check(entryAnswer([[zeros.flatMap((z) => Array.from({ length: z.order }, () => z.at)).join('; ')]]), zeros, `${task.form} getippt ${wrong.content}`)
      }
      // eingetippt jede Nullstelle nur einmal (Ordnung vergessen)
      const right = zerosOfText(truthOf(task).get('b-nullstellen')!.option.content)
      if (right.some((z) => z.order >= 2)) check(entryAnswer([[right.map((z) => z.at).join('; ')]]), right.map((z) => ({ at: z.at, order: 1 })), `${task.form} einmal`)
      // eine Kommazahl eingetippt: kein Schema mit Punkt-Zahlen, d) erwartet das richtige
      const d = examState(task, { ...base, 'b-nullstellen': entryAnswer([['\\frac{1}{3}']]) }).find((s) => s.item.id === 'd-vorzeichen')!.build!
      expect(d.expected, task.form).toBe(d.correct)
      for (const o of d.options) expect(o.content, task.form).not.toMatch(/\d\.\d/)
    }
    expect(follow).toBeGreaterThan(SEEDS.length / 2)
  })

  it('keine Frage zeigt das Ergebnis einer früheren Frage desselben Teils', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const truth = truthOf(task)
      for (const part of task.parts)
        for (const [i, earlier] of part.items.entries()) {
          const content = truth.get(earlier.id)!.option.content.trim()
          const m = /^\$([^$]*)\$$/.exec(content)
          const rhs = m ? m[1].split(' = ').at(-1)!.trim() : null
          const short = /^\$[^=$]+ = [^=$]+\$$/.test(content) ? content : null
          for (const later of part.items.slice(i + 1)) {
            if (rhs && rhs.replace(/\s/g, '').length >= 8) expect(later.question, `${task.form} ${earlier.id} → ${later.id}`).not.toContain(rhs)
            if (short) expect(later.question, `${task.form} ${earlier.id} → ${later.id}`).not.toContain(short)
          }
          // die Stellen der Lücken stehen in keiner Frage von a) (sie sind die Antwort zu D_f)
          if (earlier.id === 'a-definition') for (const later of part.items.slice(i + 1)) expect(later.question, later.id).not.toMatch(/x = -?\d|x \\to -?\d/)
        }
    }
  })

  it('wie in den Altklausuren: meist schräge Asymptote und doppelte Nullstelle, selten eine hebbare Lücke, Pole bis 3. Ordnung, oft Nullstelle raten', () => {
    const tasks = Array.from({ length: 200 }, (_, i) => examTask(500 + i))
    const share = (pred: (t: ExamTask) => boolean) => tasks.filter(pred).length / tasks.length
    const content = (t: ExamTask, id: string) => truthOf(t).get(id)?.option.content ?? ''
    expect(share((t) => content(t, 'a-luecken').includes('hebbare'))).toBeGreaterThan(0.08)
    expect(share((t) => content(t, 'a-luecken').includes('hebbare'))).toBeLessThan(0.3)
    expect(share((t) => zerosOfText(content(t, 'b-nullstellen')).some((z) => z.order >= 2))).toBeGreaterThan(0.65)
    expect(share((t) => itemOf(t, 'c-division') !== null && /x/.test(content(t, 'c-asymptote').replace(/^\$y = /, '')))).toBeGreaterThan(0.45)
    expect(share((t) => content(t, 'a-luecken').includes('Pol 3. Ordnung'))).toBeGreaterThan(0)
    expect(share((t) => content(t, 'b-achse') === NO_INTERCEPT_CONTENT)).toBeGreaterThan(0.03)
    const guessed = (t: ExamTask) => ['a-zerlegen', 'b-zerlegen'].some((id) => truthOf(t).get(id)?.build.explanation.detailed.includes('Nullstelle raten'))
    expect(share(guessed)).toBeGreaterThan(0.3)
    // der Plan je Nummer bleibt gleich
    expect(examPlan(7)).toEqual(examPlan(7))
  })

  it('Abwechslung: mindestens 100 Formen unter 200 Aufgaben, keine über 3 %', () => {
    const forms = Array.from({ length: 200 }, (_, i) => examTask(1000 + i).form!)
    const stats = varietyStats(forms)
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})
