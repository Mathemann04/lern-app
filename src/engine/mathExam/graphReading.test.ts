import { describe, expect, it } from 'vitest'
import type { PV } from '../analysis/waveTasks.ts'
import { entryAnswer, examState, gradeExam, itemsOf, totalPoints, truthOf } from '../exam/grade.ts'
import type { ExamOption, ExamTask } from '../exam/types.ts'
import { cardById } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { parseLatex } from '../parse/latex.ts'
import { ratToNumber } from '../rational.ts'
import { varietyStats } from '../tasks/variety.ts'
import { GRAPH_EXAM_KINDS, GRAPH_EXAM_TASK, pvOf } from './graphReading.ts'
import { mathErrorInfo, mathExamTask } from './index.ts'

// Klausuraufgabe „Graph ablesen“ (M13 Schritt 5b-2a): dieselben Prüfungen wie für die anderen Mathe-Klausuraufgaben
// (mathExam.test.ts), dazu die Gegenprobe am Graphen auf dem Aufgabenblatt: Die richtigen Werte ergeben eine Formel, die durch
// alle gezeichneten Punkte geht, jede falsche Antwort eine andere Kurve. Eintippen (Werte mit π, die Funktionsgleichung in
// jeder gleichwertigen Form), Folgefehler und die Anteile der Arten.

const SEEDS = Array.from({ length: 80 }, (_, i) => i + 1)
const examTask = (seed: number) => mathExamTask(GRAPH_EXAM_TASK, seed)!
const kindOf = (task: ExamTask) => task.form!.split('|')[1]
const truthAnswers = (task: ExamTask): Record<string, string> => Object.fromEntries([...truthOf(task)].map(([id, t]) => [id, t.option.id]))
const slug = (id: string) => id.slice(2)
const num = (v: PV) => ratToNumber(v.q) * Math.pow(Math.PI, v.pi) * Math.pow(Math.LN2, v.ln ?? 0)
const valueOf = (o: ExamOption): number => num((o.value as { wave: PV }).wave)
// rechte Seite einer Antwort wie „$T = \frac{2\pi}{3}$“ bzw. „$f(x) = …$“
const rhsOf = (content: string) => /^\$[^=]+ = (.+)\$$/.exec(content.trim())![1]

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\+ -|- -/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
  }
}

// gezeichnete Punkte des Graphen auf dem Aufgabenblatt
const pointsOf = (task: ExamTask) => task.graph!.curves[0].segments.flat()

// Geht die Formel (Werte je Name) durch alle gezeichneten Punkte?
type Values = Record<string, number>
function oscAt(kind: string, v: Values, x: number) {
  const u = v.omega * x + v.phi
  return v.A * (kind === 'cos' ? Math.cos(u) : Math.sin(u)) + v.b
}
function fits(task: ExamTask, v: Values): boolean {
  const kind = kindOf(task)
  const near = (f: number, y: number) => Math.abs(f - y) <= 1e-6 * Math.max(1, Math.abs(y))
  return pointsOf(task).every(([x, y]) => {
    // r · 2^{ax} + b: beide Formen, mit 2^{ax} und mit e^{kx}
    if (kind === 'exp') return near(v.r * Math.pow(2, v.a * x) + v.b, y) && near(v.r * Math.exp(v.k * x) + v.b, y)
    const f = kind === 'arctan' ? v.r * Math.atan(x - v.a) + v.b : oscAt(kind === 'cos' ? 'cos' : 'sin', v, x)
    return near(f, y)
  })
}

// Werte der Formel aus den Antworten (je Frage die gewählte); T und φ/ω gehen über ω bzw. φ ein
function valuesFrom(task: ExamTask, pick: (id: string) => number): Values {
  const id = (s: string) => itemsOf(task).find((it) => slug(it.id) === s)!.id
  if (kindOf(task) === 'arctan') return { r: pick(id('faktor')), a: pick(id('verschiebung')), b: pick(id('mitte')) }
  if (kindOf(task) === 'exp') return { r: pick(id('startwert')), a: pick(id('verdopplung')), b: pick(id('asymptote')), k: pick(id('exponent')) }
  return { A: pick(id('amplitude')), b: pick(id('ruhelage')), omega: pick(id('kreisfrequenz')), phi: pick(id('phase')) }
}

describe('Klausuraufgabe Graph ablesen', () => {
  it('Punkte wie in der Klausur (3 bis 5), Teile je Art, Fragen vollständig und lesbar, alles richtig gibt alle Punkte', () => {
    const POINTS: Record<string, number> = { cos: 4, sinFree: 5, arctan: 3, exp: 5 }
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const kind = kindOf(task)
      expect(totalPoints(task), task.form).toBe(POINTS[kind])
      for (const part of task.parts) expect(part.items.reduce((s, it) => s + it.points, 0), `${task.form} ${part.id}`).toBe(part.points)
      expect(task.parts.map((p) => p.id).join(''), task.form).toBe(kind === 'arctan' ? 'a' : kind === 'exp' ? 'ab' : 'abc')
      expectRenderable(task.intro, task.form!)
      expectRenderable(task.note, task.form!)
      if (task.givenLatex) expect(latexProblem(task.givenLatex, { checkUgly: false }), task.givenLatex).toBeNull()
      expect(task.givenLatex === '', task.form).toBe(kind === 'sinFree')
      // der Graph ist die Aufgabe; nach der Abgabe mit den Maßen
      expect(task.graph?.ticks, task.form).toBeDefined()
      expect(task.graph!.caption).toMatch(/Kästchen/)
      expect(task.resultGraph!.caption).toMatch(/^Im Bild:/)
      for (const [id, { build }] of truthOf(task)) {
        const item = itemsOf(task).find((x) => x.id === id)!
        // alles schreibt man in der Klausur selbst hin
        expect(item.paperFirst, id).toBe(true)
        expectRenderable(item.question, id)
        expectRenderable(build.explanation.detailed, id)
        expect(build.options.length, `${task.form} ${id}`).toBeGreaterThanOrEqual(3)
        expect(new Set(build.options.map((o) => o.id)).size).toBe(build.options.length)
        expect(build.entries, id).toBeDefined()
        for (const c of item.cards) expect(cardById(c), c).toBeDefined()
        for (const o of build.options) {
          expectRenderable(o.content, id)
          if (o.errorRuleId) expect(mathErrorInfo(o.errorRuleId)?.why, o.errorRuleId).toBeDefined()
          else expect(o.id, `${id}: nur die richtige Antwort ohne Fehler`).toBe(build.correct)
        }
      }
      for (const part of task.parts) expectRenderable(part.prompt, part.id)
      expect(gradeExam(task, truthAnswers(task)).points, task.form).toBe(totalPoints(task))
    }
  })

  // M13 Schritt 5b-3: nach der Abgabe lässt sich die Schwingung aufbauen (Gegenprobe in analysis/waveBuild.test.ts)
  it('Schwingungen: nach der Abgabe „Kurve aufbauen“ bis zur Funktion der Aufgabe, Arkustangens und e-Funktion ohne', () => {
    let built = 0
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const build = task.resultGraph!.build
      if (kindOf(task) === 'arctan' || kindOf(task) === 'exp') expect(build, task.form).toBeUndefined()
      else if (build) {
        built++
        const e = parseLatex(build.stages.at(-1)!.latex)
        if (!e.ok) throw new Error(build.stages.at(-1)!.latex)
        for (const [x, y] of task.graph!.curves[0].segments.flat()) expect(Math.abs(evaluate(e.expr, { x }) - y), task.form).toBeLessThan(1e-9 * Math.max(1, Math.abs(y)))
      }
    }
    expect(built).toBeGreaterThan(SEEDS.length / 2)
  })

  it('Gegenprobe am Graphen: die richtigen Werte ergeben eine Formel durch alle gezeichneten Punkte, jede falsche Antwort nicht', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const kind = kindOf(task)
      const truth = truthOf(task)
      const right = (id: string) => valueOf(truth.get(id)!.option)
      const v = valuesFrom(task, right)
      expect(fits(task, v), task.form).toBe(true)
      if (kind === 'cos' || kind === 'sinFree') {
        expect(v.A, task.form).toBeGreaterThan(0)
        expect(v.omega, task.form).toBeGreaterThan(0)
        expect(v.phi > -Math.PI && v.phi <= Math.PI + 1e-12, task.form).toBe(true)
        // T = 2π/ω, die Laufzeitdifferenz ist φ/ω (bis auf Vielfache von T)
        const T = right('b-periode')
        expect(T * v.omega, task.form).toBeCloseTo(2 * Math.PI, 9)
        const shift = right('c-laufzeit')
        const k = (shift - v.phi / v.omega) / T
        expect(Math.abs(k - Math.round(k)), task.form).toBeLessThan(1e-9)
      }
      // jede falsche Antwort, eingesetzt, verfehlt den Graphen (T über ω = 2π/T, φ/ω über φ = ω · φ/ω)
      for (const [id, { build }] of truth) {
        for (const o of build.options) {
          if (o.id === build.correct || slug(id) === 'funktion') continue
          const wrong = valueOf(o)
          const s = slug(id)
          const pick = (other: string) => {
            if (other === id) return wrong
            if (s === 'periode' && slug(other) === 'kreisfrequenz') return (2 * Math.PI) / wrong
            if (s === 'laufzeit' && slug(other) === 'phase') return v.omega * wrong
            return right(other)
          }
          expect(fits(task, valuesFrom(task, pick)), `${task.form} ${id}: ${o.content}`).toBe(false)
        }
      }
      // Funktionsgleichung (Sinus ohne Form bzw. e-Form): richtig durch alle Punkte, falsch nicht
      const fn = truth.get('c-funktion') ?? truth.get('b-funktion')
      if (fn) {
        for (const o of fn.build.options) {
          const parsed = parseLatex(rhsOf(o.content))
          if (!parsed.ok) throw new Error(o.content)
          const on = pointsOf(task).every(([x, y]) => Math.abs(evaluate(parsed.expr, { x }) - y) <= 1e-6 * Math.max(1, Math.abs(y)))
          expect(on, `${task.form}: ${o.content}`).toBe(o.id === fn.build.correct)
        }
      }
    }
  })

  it('Arten wie in den Altklausuren: meist Kosinus mit Form, seltener Sinus ohne Form und Arkustangens; Falle Ruhelage 0', () => {
    const count: Record<string, number> = {}
    let restZero = 0
    let intAxis = 0
    const N = 400
    for (let seed = 1; seed <= N; seed++) {
      const task = examTask(seed)
      const kind = kindOf(task)
      count[kind] = (count[kind] ?? 0) + 1
      if (kind === 'cos' && valueOf(truthOf(task).get('a-ruhelage')!.option) === 0) restZero++
      if (task.form!.includes(':int:')) intAxis++
    }
    for (const kind of new Set(GRAPH_EXAM_KINDS)) {
      const share = GRAPH_EXAM_KINDS.filter((k) => k === kind).length / GRAPH_EXAM_KINDS.length
      expect(count[kind] / N, kind).toBeGreaterThan(share - 0.07)
      expect(count[kind] / N, kind).toBeLessThan(share + 0.07)
    }
    expect(restZero / count.cos).toBeGreaterThan(0.1)
    expect(intAxis).toBeGreaterThan(N / 20)
  })

  it('Eintippen: richtige Werte (mit π) und die Funktionsgleichung in jeder Form geben alle Punkte, typische Fehler werden erkannt', () => {
    let errors = 0
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const truth = truthOf(task)
      const typed: Record<string, string> = {}
      for (const [id, { build, option }] of truth) {
        if (slug(id) === 'funktion') {
          // als Kosinus geschrieben: sin u = cos(u − π/2); e-Form mit a · ln(2) im Exponenten
          const v = valuesFrom(task, (x) => valueOf(truth.get(x)!.option))
          typed[id] =
            kindOf(task) === 'exp'
              ? entryAnswer([[`${v.r}e^{${v.a}\\ln(2)x}+${v.b}`]])
              : entryAnswer([[`${v.A}\\cos\\left(${v.omega}x+${v.phi - Math.PI / 2}\\right)+${v.b}`]])
        } else typed[id] = entryAnswer([[rhsOf(option.content).replace(/\{,\}/g, '.')]])
        for (const wrong of build.options) {
          if (!wrong.errorRuleId) continue
          const input = slug(id) === 'funktion' ? rhsOf(wrong.content) : rhsOf(wrong.content).replace(/\{,\}/g, '.')
          const state = examState(task, { ...truthAnswers(task), [id]: entryAnswer([[input]]) }).find((s) => s.item.id === id)!
          expect(state.chosen?.errorRuleId, `${task.form} ${id}: ${wrong.content}`).toBe(wrong.errorRuleId)
          errors++
        }
      }
      const graded = gradeExam(task, typed)
      expect(graded.points, `${task.form} ${JSON.stringify(typed)}`).toBe(totalPoints(task))
      // gerundet: falsch, mit Hinweis
      const T = itemsOf(task).find((it) => slug(it.id) === 'periode')
      const exact = T ? valueOf(truth.get(T.id)!.option) : 0
      // (bei ganzzahliger x-Achse ist T oft eine ganze Zahl)
      if (T && Math.abs(Number(exact.toFixed(2)) - exact) > 1e-9) {
        const verdict = truth.get(T.id)!.build.entries!.check([[exact.toFixed(2)]])
        expect(verdict.kind).toBe('wrong')
        expect(verdict.message).toMatch(/genau/)
      }
    }
    expect(errors).toBeGreaterThan(SEEDS.length * 5)
  })

  it('Folgefehler: ω zur eigenen Periode, φ zu eigener Laufzeitdifferenz und Kreisfrequenz, f(x) zu den eigenen Werten', () => {
    let checked = 0
    for (const seed of SEEDS) {
      const task = examTask(seed)
      if (kindOf(task) === 'arctan' || kindOf(task) === 'exp') continue
      const truth = truthOf(task)
      const wrongT = truth.get('b-periode')!.build.options.find((o) => o.errorRuleId)!
      const wrongShift = truth.get('c-laufzeit')!.build.options.find((o) => o.errorRuleId)!
      let answers: Record<string, string> = { ...truthAnswers(task), 'b-periode': wrongT.id, 'c-laufzeit': wrongShift.id }
      // je Frage die erwartete Antwort mit den eigenen Werten davor
      for (const id of ['b-kreisfrequenz', 'c-phase', 'c-funktion']) {
        const state = examState(task, answers).find((s) => s.item.id === id)
        if (!state) continue
        answers = { ...answers, [id]: state.build!.expected }
      }
      const states = examState(task, answers)
      const at = (id: string) => states.find((s) => s.item.id === id)!
      const T = valueOf(wrongT)
      const omega = valueOf(at('b-kreisfrequenz').chosen!)
      expect(omega * T, task.form).toBeCloseTo(2 * Math.PI, 9)
      const phi = valueOf(at('c-phase').chosen!)
      const k = (phi - omega * valueOf(wrongShift)) / (2 * Math.PI)
      expect(Math.abs(k - Math.round(k)), task.form).toBeLessThan(1e-9)
      const graded = gradeExam(task, answers)
      const lost = itemsOf(task).filter((it) => it.id === 'b-periode' || it.id === 'c-laufzeit').reduce((s, it) => s + it.points, 0)
      // c) hat bei Sinus ohne Form ein Ergebnis (final): mit dem Fehler im selben Teil nur die Punkte der Schritte
      expect(graded.points, task.form).toBe(totalPoints(task) - lost)
      expect(at('b-kreisfrequenz').build!.explanation.detailed).toMatch(/Mit deiner Periode/)
      // eingetippt: ω zur eigenen (eingetippten) Periode
      const typedT = entryAnswer([[rhsOf(wrongT.content)]])
      const typedOmega = entryAnswer([[rhsOf(at('b-kreisfrequenz').chosen!.content)]])
      const typed = gradeExam(task, { ...truthAnswers(task), 'b-periode': typedT, 'b-kreisfrequenz': typedOmega })
      const omegaItem = typed.parts.flatMap((p) => p.items).find((r) => r.item.id === 'b-kreisfrequenz')!
      expect(omegaItem.status, task.form).toBe('folgefehler')
      checked++
    }
    expect(checked).toBeGreaterThan(SEEDS.length / 2)
  })

  it('nach einem Fehler ist keine andere Antwort gleichwertig zur erwarteten, und φ steht in ]−π, π] (Befunde der Prüfung)', () => {
    // vorher: Mit falscher Amplitude war „falsche Richtung“ dieselbe Kurve wie die erwartete Gleichung (seed 2389), mit falscher
    // Laufzeitdifferenz „geteilt statt malgenommen“ bis auf 2π der erwartete Phasenwinkel (seed 290); gewählt gab das keine
    // Punkte, eingetippt volle. Mit ω = 4/π stand φ = 16/π da, außerhalb von ]−π, π] (seed 2053)
    const shownValue = (content: string) => {
      const parsed = parseLatex(rhsOf(content))
      if (!parsed.ok) throw new Error(content)
      return parsed.expr
    }
    let followed = 0
    for (const seed of [...SEEDS, 290, 368, 1004, 1459, 2053, 2389]) {
      const task = examTask(seed)
      if (kindOf(task) === 'arctan') continue
      const truth = truthOf(task)
      const T = kindOf(task) === 'exp' ? 1 : valueOf(truth.get('b-periode')!.option)
      const items = itemsOf(task)
      for (const [k, earlier] of items.entries()) {
        for (const wrong of truth.get(earlier.id)!.build.options.filter((o) => o.errorRuleId)) {
          let answers: Record<string, string> = { ...truthAnswers(task), [earlier.id]: wrong.id }
          for (const later of items.slice(k + 1)) {
            const build = examState(task, answers).find((s) => s.item.id === later.id)!.build!
            answers = { ...answers, [later.id]: build.expected }
            if (build.expected === build.correct) continue
            followed++
            const expected = build.options.find((o) => o.id === build.expected)!
            expect(expected.errorRuleId, `${seed} ${wrong.content} → ${later.id}`).toBeUndefined()
            if (slug(later.id) === 'funktion') {
              const e = shownValue(expected.content)
              for (const o of build.options.filter((x) => x !== expected)) {
                const same = pointsOf(task).every(([x]) => Math.abs(evaluate(shownValue(o.content), { x }) - evaluate(e, { x })) < 1e-9)
                expect(same, `${seed} ${wrong.content}: ${o.content} wie ${expected.content}`).toBe(false)
              }
              continue
            }
            const period = slug(later.id) === 'phase' ? 2 * Math.PI : null
            const v = valueOf(expected)
            for (const o of build.options.filter((x) => x !== expected)) {
              const d = valueOf(o) - v
              const same = period === null ? Math.abs(d) < 1e-9 : Math.abs(d / period - Math.round(d / period)) < 1e-9
              expect(same, `${seed} ${wrong.content} → ${later.id}: ${o.content} wie ${expected.content}`).toBe(false)
            }
            if (slug(later.id) === 'phase') {
              const shown = evaluate(shownValue(expected.content), {})
              expect(shown > -Math.PI && shown <= Math.PI + 1e-12, `${seed}: ${expected.content}`).toBe(true)
              expect(Math.abs((shown - v) / (2 * Math.PI) - Math.round((shown - v) / (2 * Math.PI))), expected.content).toBeLessThan(1e-9)
            }
          }
        }
      }
      expect(T).toBeGreaterThan(0)
    }
    expect(followed).toBeGreaterThan(SEEDS.length)
  })

  it('Werte eingetippter Zahlen für spätere Fragen: Brüche mal π hoch −1, 0 oder 1', () => {
    expect(pvOf(Math.PI / 2)).toEqual({ q: { n: 1n, d: 2n }, pi: 1 })
    expect(pvOf(-1.5)).toEqual({ q: { n: -3n, d: 2n }, pi: 0 })
    expect(pvOf(3 / (2 * Math.PI))).toEqual({ q: { n: 3n, d: 2n }, pi: -1 })
    expect(pvOf(1.2345678)).toBeNull()
    // seit 5b-2b: k = a · ln 2
    expect(pvOf(Math.LN2 / 2)).toEqual({ q: { n: 1n, d: 2n }, pi: 0, ln: 1 })
    expect(pvOf(-1 / (3 * Math.LN2))).toEqual({ q: { n: -1n, d: 3n }, pi: 0, ln: -1 })
  })

  // M13 Schritt 5b-2b: r · 2^{ax} + b
  it('r · 2^{ax} + b: r zur eigenen Asymptote, k zum eigenen a, die e-Form zu den eigenen Werten; eintippen nur in e-Form fertig', () => {
    let checked = 0
    for (let seed = 1; seed <= 300 && checked < 25; seed++) {
      const task = examTask(seed)
      if (kindOf(task) !== 'exp') continue
      checked++
      const truth = truthOf(task)
      const right = (id: string) => valueOf(truth.get(id)!.option)
      const b = right('a-asymptote')
      const r = right('a-startwert')
      const a = right('a-verdopplung')
      // Asymptote auf der x-Achse angenommen, dann alles mit den eigenen Werten weiter
      const zero = truth.get('a-asymptote')!.build.options.find((o) => o.errorRuleId === 'fkt-gr-ex-b-zero')!
      let answers: Record<string, string> = { ...truthAnswers(task), 'a-asymptote': zero.id }
      for (const id of ['a-startwert', 'b-exponent', 'b-funktion']) answers = { ...answers, [id]: examState(task, answers).find((x) => x.item.id === id)!.build!.expected }
      let states = examState(task, answers)
      const at = (id: string) => states.find((x) => x.item.id === id)!
      expect(valueOf(at('a-startwert').chosen!), task.form).toBeCloseTo(r + b, 9)
      expect(at('a-startwert').build!.explanation.detailed).toMatch(/Mit deiner Asymptote/)
      const own = parseLatex(rhsOf(at('b-funktion').build!.expected))
      if (!own.ok) throw new Error('nicht lesbar')
      for (const x of [-1.3, 0.4, 2.2]) expect(evaluate(own.expr, { x }), task.form).toBeCloseTo((r + b) * Math.pow(2, a * x), 9)
      expect(gradeExam(task, answers).points, task.form).toBe(totalPoints(task) - 1)
      // falsches Vorzeichen von a, k dazu
      const sign = truth.get('a-verdopplung')!.build.options.find((o) => o.errorRuleId === 'fkt-gr-ex-a-sign')!
      answers = { ...truthAnswers(task), 'a-verdopplung': sign.id }
      for (const id of ['b-exponent', 'b-funktion']) answers = { ...answers, [id]: examState(task, answers).find((x) => x.item.id === id)!.build!.expected }
      states = examState(task, answers)
      expect(valueOf(at('b-exponent').chosen!), task.form).toBeCloseTo(-a * Math.LN2, 9)
      expect(gradeExam(task, answers).points, task.form).toBe(totalPoints(task) - 1)
      // eingetippt: r = f(0) zur eingetippten Asymptote 0 ist Folgefehler
      const typed = gradeExam(task, { ...truthAnswers(task), 'a-asymptote': entryAnswer([['0']]), 'a-startwert': entryAnswer([[String(r + b)]]) })
      expect(typed.parts.flatMap((p) => p.items).find((x) => x.item.id === 'a-startwert')!.status, task.form).toBe('folgefehler')
      // die Gleichung noch mit der Basis 2: richtige Kurve, aber nicht fertig
      const fnEntries = truth.get('b-funktion')!.build.entries!
      expect(fnEntries.check([[`${r}\\cdot 2^{${a}x}+${b}`]]).kind, task.form).toBe('unfinished')
      // … und gibt halbe Punkte (Befund der Prüfung: vorher 0)
      const base2 = gradeExam(task, { ...truthAnswers(task), 'b-funktion': entryAnswer([[`${r}\\cdot 2^{${a}x}+${b}`]]) })
      expect(base2.points, task.form).toBe(totalPoints(task) - 0.5)
      expect(fnEntries.check([[`${r}e^{${a}\\ln(2)x}+${b}`]]).kind, task.form).toBe('correct')
    }
    expect(checked).toBe(25)
  })

  it('keine Frage zeigt das Ergebnis einer früheren Frage desselben Teils', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const truth = truthOf(task)
      for (const part of task.parts)
        for (const [i, earlier] of part.items.entries()) {
          const content = truth.get(earlier.id)!.option.content.trim()
          for (const later of part.items.slice(i + 1)) expect(later.question, `${task.form} ${earlier.id} → ${later.id}`).not.toContain(content)
        }
    }
  })

  it('Abwechslung: mindestens 100 Formen unter 200 Aufgaben, keine über 3 %', () => {
    const forms = Array.from({ length: 200 }, (_, i) => examTask(1000 + i).form!)
    const stats = varietyStats(forms)
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})
