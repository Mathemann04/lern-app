import { describe, expect, it } from 'vitest'
import { checkTask } from '../curve/discTestKit.ts'
import { entryAnswer, examState, gradeExam, itemsOf, totalPoints, truthOf } from '../exam/grade.ts'
import type { ExamAnswers, ExamTask } from '../exam/types.ts'
import { parseRichText } from '../explain/richText.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { varietyStats } from '../tasks/variety.ts'
import { DISC_EXAM_POINTS, DISC_EXAM_TASK, discExamSource, examPlan } from './curveDiscussion.ts'
import { mathErrorInfo, mathExamTask } from './index.ts'

// Klausuraufgabe „Kurvendiskussion“ (M13 Schritt 8b-3): dieselben Prüfungen wie für die anderen Mathe-Klausuraufgaben, die Gegenprobe der
// Tätigkeit an der angezeigten Funktion (curve/discTestKit.ts), Folgefehler mit eigener Rechnung an der angezeigten Funktion (Extrema aus
// der eigenen Monotonie, Wendepunkte aus der eigenen Krümmung, globale Extrema und Wertemenge aus den eigenen Grenzwerten und Extrema),
// Eintippen, nichts verraten, Formen wie in den Altklausuren und Abwechslung.

const SEEDS = Array.from({ length: 120 }, (_, i) => i + 1)
const examTask = (seed: number) => mathExamTask(DISC_EXAM_TASK, seed)!
const truthAnswers = (task: ExamTask): Record<string, string> => Object.fromEntries([...truthOf(task)].map(([id, t]) => [id, t.option.id]))
const close = (a: number, b: number, tol = 1e-9) => a === b || (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)))
const itemOf = (task: ExamTask, suffix: string) => itemsOf(task).find((it) => it.id.endsWith(`-${suffix}`)) ?? null
const resultOf = (task: ExamTask, answers: ExamAnswers, id: string) => gradeExam(task, answers).parts.flatMap((p) => p.items).find((r) => r.item.id === id)!

function exprOf(latex: string): Expr {
  const parsed = parseLatex(latex.trim())
  if (!parsed.ok) throw new Error(`nicht lesbar: ${latex} (${parsed.message})`)
  return parsed.expr
}
const num = (latex: string) => (latex.trim() === '\\infty' ? Infinity : latex.trim() === '-\\infty' ? -Infinity : evaluate(exprOf(latex), {}))
const fOf = (task: ExamTask) => exprOf(task.givenLatex.replace(/^f\(x\) = /, ''))
const fAt = (task: ExamTask, x: number) => evaluate(fOf(task), { x })

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\+ -|- -/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
  }
}

// ---------------------------------------------------------------- Texte der Antworten lesen (unabhängig von der Engine)

type Interval = { readonly lo: number; readonly hi: number; readonly loClosed: boolean; readonly hiClosed: boolean }
function intervalOf(latex: string): Interval {
  if (latex.trim() === '\\mathbb{R}') return { lo: -Infinity, hi: Infinity, loClosed: false, hiClosed: false }
  const m = /^\\left([[\]])(.*), (.*)\\right([\][])$/.exec(latex.trim())
  if (!m) throw new Error(`kein Intervall: ${latex}`)
  return { lo: num(m[2]), hi: num(m[3]), loClosed: m[1] === '[', hiClosed: m[4] === ']' }
}
// „streng monoton fallend auf $…$ und auf $…$, streng monoton steigend auf $…$“ bzw. „linksgekrümmt auf …“ → Stücke mit Richtung, sortiert
function piecesOf(content: string, words: readonly [string, string]): (Interval & { dir: number })[] {
  const out: (Interval & { dir: number })[] = []
  for (const group of content.split(/, (?=streng|links|rechts)/)) {
    const dir = group.includes(words[0]) ? 1 : group.includes(words[1]) ? -1 : 0
    expect(dir, content).not.toBe(0)
    for (const m of group.matchAll(/\$([^$]+)\$/g)) out.push({ ...intervalOf(m[1]), dir })
  }
  return out.sort((a, b) => a.lo - b.lo)
}
// Grenzen im Inneren, an denen die Richtung wechselt (beide Seiten geschlossen): Hoch- bzw. Tiefpunkt, Wendepunkt
function turnsOf(pieces: readonly (Interval & { dir: number })[]): { x: number; from: number }[] {
  const out: { x: number; from: number }[] = []
  for (let i = 0; i + 1 < pieces.length; i++) {
    const [a, b] = [pieces[i], pieces[i + 1]]
    expect(close(a.hi, b.lo), `Stücke schließen nicht aneinander: ${a.hi}, ${b.lo}`).toBe(true)
    if (a.hiClosed && b.loClosed && a.dir !== b.dir) out.push({ x: a.hi, from: a.dir })
  }
  return out
}
// Punkte „H\left(x \mid y\right)“ in einer Antwort
function pointsOf(content: string): { name: string; x: number; y: number }[] {
  return [...content.matchAll(/\$([HTW](?:_\{\d\})?)\\left\((.*?) \\mid (.*?)\\right\)\$/g)].map((m) => ({ name: m[1], x: num(m[2]), y: num(m[3]) }))
}
const limitsOf = (content: string): number[] => [...content.matchAll(/f\(x\) = ([^}$]+)\}?\$/g)].map((m) => num(m[1]))

// Wertemenge und globale Extrema aus Höhen von Hoch- und Tiefpunkten (angenommen) und Grenzwerten (nur angenähert)
function rangeFrom(heights: readonly number[], limits: readonly number[]) {
  const all = [...heights, ...limits]
  const [lo, hi] = [Math.min(...all), Math.max(...all)]
  return { lo, hi, loClosed: heights.some((h) => close(h, lo)), hiClosed: heights.some((h) => close(h, hi)) }
}
function rangeOfText(content: string): Interval {
  const m = /^\$W_f = (.*)\$$/.exec(content)
  if (!m) throw new Error(`keine Wertemenge: ${content}`)
  return intervalOf(m[1])
}
function globalOfText(content: string): { max: number | null; min: number | null } {
  const value = (kind: string) => {
    const m = new RegExp(`globales ${kind} \\$(?:f\\\\left\\(.*?\\\\right\\) = )?([^$]+)\\$`).exec(content)
    return m ? num(m[1]) : null
  }
  return { max: value('Maximum'), min: value('Minimum') }
}

// ---------------------------------------------------------------- Tests

describe('Klausuraufgabe Kurvendiskussion', () => {
  it('Punkte wie in der Klausur, Fragen vollständig und lesbar, alles richtig gibt alle Punkte', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const max = totalPoints(task)
      expect(max, task.form).toBeGreaterThanOrEqual(DISC_EXAM_POINTS[0])
      expect(max, task.form).toBeLessThanOrEqual(DISC_EXAM_POINTS[1])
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

  it('Gegenprobe an der angezeigten Funktion (wie in der Tätigkeit), richtige Antworten wie dort', () => {
    for (const seed of SEEDS.slice(0, 80)) {
      const task = examTask(seed)
      const disc = discExamSource(seed)
      expect(task.givenLatex).toBe(disc.functionLatex)
      checkTask(disc)
      const steps = new Map(disc.steps.map((s) => [s.id, s]))
      for (const [id, { option }] of truthOf(task)) {
        const step = steps.get(id.replace(/^[a-f]-/, ''))!
        expect(option.content, id).toBe(step.choices.find((c) => c.correct)!.content)
      }
    }
  })

  it('Teile wie in der Klausur: a) bis c) immer, dazu Krümmung, Wertemenge oder Skizze; f′ und f″ „Zeige, dass“ oder zur Kontrolle', () => {
    const extras = new Map<string, number>()
    const modes = new Map<string, number>()
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const disc = discExamSource(seed)
      const ids = itemsOf(task).map((it) => it.id.replace(/^[a-f]-/, ''))
      expect(ids.slice(0, 2), task.form).toEqual(['definition', 'nullstellen'])
      expect(ids, task.form).toEqual(expect.arrayContaining(['rand', 'ableitung', 'stellen', 'monotonie', 'extrema']))
      expect(task.parts.map((p) => p.id).join(''), task.form).toBe('abcdef'.slice(0, task.parts.length))
      const c = task.parts[2].prompt
      expect(c, task.form).toContain(`$f'(x) = ${disc.fn.dLatex}$`)
      modes.set(c.startsWith('Zeige') ? 'zeigen' : 'kontrolle', (modes.get(c.startsWith('Zeige') ? 'zeigen' : 'kontrolle') ?? 0) + 1)
      if (!c.startsWith('Zeige')) expect(c, task.form).toContain('Zur Kontrolle:')
      const d = task.parts.find((p) => p.items.some((it) => it.id.endsWith('-kruemmung')))
      if (d) expect(d.prompt, task.form).toContain(`$f''(x) = ${disc.fn.curv!.ddLatex}$`)
      for (const x of ['kruemmung', 'wertemenge', 'skizze']) if (ids.includes(x)) extras.set(x, (extras.get(x) ?? 0) + 1)
    }
    // jede Nummer hat mindestens eines dazu, jedes kommt oft vor
    for (const x of ['kruemmung', 'wertemenge', 'skizze']) expect(extras.get(x) ?? 0, x).toBeGreaterThan(SEEDS.length / 4)
    for (const m of ['zeigen', 'kontrolle']) expect(modes.get(m) ?? 0, m).toBeGreaterThan(SEEDS.length / 4)
  })

  it('Formen wie in den Altklausuren: etwa 7 von 16 mit e, davon meist (ax + b)·e^{kx}; Stufe 4 oder 5', () => {
    const count = new Map<string, number>()
    const n = 3000
    for (let seed = 1; seed <= n; seed++) {
      const p = examPlan(seed)
      for (const k of [p.family, p.shape, `L${p.level}`]) count.set(k, (count.get(k) ?? 0) + 1)
    }
    expect(count.get('efunktion')! / n).toBeGreaterThan(0.38)
    expect(count.get('efunktion')! / n).toBeLessThan(0.5)
    expect(count.get('elin')! / count.get('efunktion')!).toBeGreaterThan(0.6)
    expect(count.get('L4')! / n).toBeGreaterThan(0.6)
    for (const shape of ['elin', 'egauss', 'equad', 'lquot', 'lxlog', 'lx2log', 'lsqrt', 'lsqrtlog', 'lpoly']) expect(count.get(shape) ?? 0, shape).toBeGreaterThan(n / 40)
    expect(count.get('elogi') ?? 0).toBe(0)
  })

  it('Folgefehler: Hoch- und Tiefpunkte aus der eigenen Monotonie (mit der Höhe aus f)', () => {
    let follows = 0
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const [mono, extrema] = [itemOf(task, 'monotonie')!, itemOf(task, 'extrema')!]
      const truth = truthOf(task)
      const stellen = truth.get(itemOf(task, 'stellen')!.id)!.option.content
      const zeros = truth.get('a-nullstellen')!.option.content
      // Stellen, deren Höhe ohne neue Rechnung feststeht: Stellen mit f' = 0 und Nullstellen
      const known = [...stellen.matchAll(/\$x = ([^$]+)\$/g), ...zeros.matchAll(/\$x = ([^$]+)\$/g)].map((m) => num(m[1]))
      for (const o of truth.get(mono.id)!.build.options.filter((x) => x.errorRuleId)) {
        const answers = { ...truthAnswers(task), [mono.id]: o.id }
        const build = examState(task, answers).find((s) => s.item.id === extrema.id)!.build!
        const turns = turnsOf(piecesOf(o.content, ['steigend', 'fallend']))
        const ctx = `${task.form}: ${o.content}`
        if (!turns.every((t) => known.some((k) => close(k, t.x)))) {
          expect(build.expected, ctx).toBe(build.correct)
          continue
        }
        // erwartet: an jedem Wechsel ein Hoch- bzw. Tiefpunkt mit der Höhe aus f
        const pts = pointsOf(build.expected)
        expect(pts.length, `${ctx} → ${build.expected}`).toBe(turns.length)
        for (const [i, t] of turns.entries()) {
          expect(close(pts[i].x, t.x), ctx).toBe(true)
          expect(pts[i].name, ctx).toBe(t.from > 0 ? 'H' : 'T')
          expect(close(pts[i].y, fAt(task, t.x), 1e-7), `${ctx}: Höhe bei ${t.x}`).toBe(true)
        }
        if (turns.length === 0) expect(build.expected, ctx).toMatch(/^keine Extrema/)
        if (build.expected !== build.correct) {
          follows++
          const r = resultOf(task, { ...answers, [extrema.id]: build.expected }, extrema.id)
          expect(r.status, ctx).toBe('folgefehler')
          expect(r.points).toBe(extrema.points)
        }
      }
    }
    expect(follows).toBeGreaterThan(SEEDS.length / 2)
  })

  it('Folgefehler: Wendepunkte aus der eigenen Krümmung (mit der Höhe aus f)', () => {
    let follows = 0
    let tasks = 0
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const [curv, infl] = [itemOf(task, 'kruemmung'), itemOf(task, 'wendepunkte')]
      if (!curv || !infl) continue
      tasks++
      const truth = truthOf(task)
      const known = [itemOf(task, 'stellen')!, itemOf(task, 'wendestellen')!, itemOf(task, 'nullstellen')!].flatMap((it) =>
        [...truth.get(it.id)!.option.content.matchAll(/\$x = ([^$]+)\$/g)].map((m) => num(m[1])),
      )
      for (const o of truth.get(curv.id)!.build.options.filter((x) => x.errorRuleId)) {
        const answers = { ...truthAnswers(task), [curv.id]: o.id }
        const build = examState(task, answers).find((s) => s.item.id === infl.id)!.build!
        const turns = turnsOf(piecesOf(o.content, ['linksgekrümmt', 'rechtsgekrümmt']))
        const ctx = `${task.form}: ${o.content}`
        if (!turns.every((t) => known.some((k) => close(k, t.x)))) {
          expect(build.expected, ctx).toBe(build.correct)
          continue
        }
        const pts = pointsOf(build.expected)
        expect(pts.length, `${ctx} → ${build.expected}`).toBe(turns.length)
        for (const [i, t] of turns.entries()) {
          expect(close(pts[i].x, t.x), ctx).toBe(true)
          expect(close(pts[i].y, fAt(task, t.x), 1e-7), `${ctx}: Höhe bei ${t.x}`).toBe(true)
        }
        if (build.expected !== build.correct) {
          follows++
          expect(resultOf(task, { ...answers, [infl.id]: build.expected }, infl.id).status, ctx).toBe('folgefehler')
        }
      }
    }
    expect(tasks).toBeGreaterThan(SEEDS.length / 3)
    expect(follows).toBeGreaterThan(tasks / 2)
  })

  it('Folgefehler: globale Extrema und Wertemenge aus den eigenen Grenzwerten und den eigenen Extrema', () => {
    let follows = 0
    let tasks = 0
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const [glob, range] = [itemOf(task, 'global'), itemOf(task, 'wertemenge')]
      if (!glob || !range) continue
      tasks++
      const truth = truthOf(task)
      const [rand, extrema] = [itemOf(task, 'rand')!, itemOf(task, 'extrema')!]
      const cases = [
        ...truth.get(rand.id)!.build.options.filter((o) => o.errorRuleId).map((o) => ({ [rand.id]: o.id })),
        ...truth.get(extrema.id)!.build.options.filter((o) => o.errorRuleId).map((o) => ({ [extrema.id]: o.id })),
      ]
      for (const change of cases) {
        const answers = { ...truthAnswers(task), ...change }
        const state = examState(task, answers)
        const own = (id: string) => state.find((s) => s.item.id === id)!.chosen!.content
        const heights = pointsOf(own(extrema.id)).map((p) => p.y)
        const limits = limitsOf(own(rand.id))
        const ctx = `${task.form}: ${Object.values(change)[0]}`
        expect(limits.length, ctx).toBe(2)
        const g = state.find((s) => s.item.id === glob.id)!.build!
        const w = state.find((s) => s.item.id === range.id)!.build!
        // ohne Hoch- oder Tiefpunkt (Antwort „keine Extrema“) rechnet die App mit den richtigen weiter
        if (heights.length === 0) {
          expect(g.expected, ctx).toBe(g.correct)
          continue
        }
        const want = rangeFrom(heights, limits)
        const iv = rangeOfText(w.expected)
        expect(close(iv.lo, want.lo) && close(iv.hi, want.hi) && iv.loClosed === want.loClosed && iv.hiClosed === want.hiClosed, `${ctx} → ${w.expected}`).toBe(true)
        const gl = globalOfText(g.expected)
        expect(gl.max === null ? null : close(gl.max, want.hi), `${ctx} → ${g.expected}`).toBe(want.hiClosed ? true : null)
        expect(gl.min === null ? null : close(gl.min, want.lo), `${ctx} → ${g.expected}`).toBe(want.loClosed ? true : null)
        for (const [it, b] of [
          [glob, g],
          [range, w],
        ] as const) {
          if (b.expected === b.correct) continue
          follows++
          expect(resultOf(task, { ...answers, [glob.id]: g.expected, [range.id]: w.expected }, it.id).status, ctx).toBe('folgefehler')
        }
      }
    }
    expect(tasks).toBeGreaterThan(SEEDS.length / 4)
    expect(follows).toBeGreaterThan(tasks)
  })

  it('Eintippen: Nullstellen und Stellen geben die Punkte, jede falsche Antwort eingetippt wird als ihr Fehler erkannt', () => {
    let typed = 0
    let recognized = 0
    // „$x = \frac{5}{2}$ (doppelt) und …“ → „\frac{5}{2}; \frac{5}{2}; …“
    const typedOf = (content: string): string | null => {
      const xs = [...content.matchAll(/\$x = ([^$]+)\$( \(doppelt\))?/g)].flatMap((m) => (m[2] ? [m[1], m[1]] : [m[1]]))
      return xs.length > 0 ? xs.join('; ') : null
    }
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const answers: Record<string, string> = truthAnswers(task)
      for (const [id, { build, option }] of truthOf(task)) {
        if (!build.entries) continue
        expect(['nullstellen', 'stellen', 'wendestellen'], id).toContain(id.replace(/^[a-f]-/, ''))
        const input = typedOf(option.content)!
        expect(build.entries.check([[input]]).kind, `${task.form} ${id}: ${input}`).toBe('correct')
        answers[id] = entryAnswer([[input]])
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
    expect(typed).toBeGreaterThan(SEEDS.length * 2)
    expect(recognized).toBeGreaterThan(SEEDS.length * 2)
  })

  it('keine Antwort zur Auswahl verrät eine frühere Antwort, außer die Frage kommt erst nach ihr', () => {
    for (const seed of SEEDS) {
      const task = examTask(seed)
      const truth = truthOf(task)
      const items = itemsOf(task)
      const before = (id: string): Set<string> => {
        const out = new Set<string>()
        const walk = (x: string) => items.find((it) => it.id === x)!.dependsOn.forEach((d) => (out.has(d) ? null : (out.add(d), walk(d))))
        walk(id)
        return out
      }
      // Intervalle auf der x-Achse, Ränder und Skizzen zeigen D_f (bei e ganz ℝ, bei ln ab 0): diese Fragen kommen erst nach D_f
      // (gefunden von der unabhängigen Prüfung: die Monotonie kam früher)
      for (const it of items.filter((x) => /-(rand|monotonie|kruemmung|global|wertemenge|skizze)$/.test(x.id))) expect(before(it.id).has('a-definition'), `${task.form} ${it.id}`).toBe(true)
      for (const [i, earlier] of items.entries()) {
        const content = truth.get(earlier.id)!.option.content.trim()
        const rhs = /^\$([^$]*)\$$/.exec(content)?.[1].split(' = ').at(-1)?.trim() ?? null
        // Stellen („$x = …$“, auch mit Ordnung), lange rechte Seiten, Höhen von Punkten, Grenzwerte
        const shown = [
          ...(rhs && rhs.replace(/\s/g, '').length >= 8 ? [rhs] : []),
          ...(/^(\$x = [^$]+\$( \((einfach|doppelt)\))?(, | und )?)+$/.test(content) ? [...content.matchAll(/\$x = [^$]+\$/g)].map((m) => m[0]) : []),
          ...[...content.matchAll(/\\mid (.*?)\\right\)\$/g)].map((m) => m[1]).filter((y) => y.replace(/\s/g, '').length >= 4),
          ...[...content.matchAll(/\{(\\lim_\{[^$]*?)\}\$/g)].map((m) => m[1]),
        ]
        for (const later of items.slice(i + 1)) {
          if (before(later.id).has(earlier.id)) continue
          expect(later.question, `${task.form} ${earlier.id} → ${later.id}`).not.toContain(rhs && rhs.length >= 8 ? rhs : '\u0000')
          // was eine Frage zeigt, von der die spätere abhängt, ist schon bekannt (z. B. ein Wendepunkt auf der Nullstelle)
          const known = [...before(later.id)].map((id) => truth.get(id)!.option.content).join(' ')
          for (const o of truth.get(later.id)!.build.options)
            for (const s of shown.filter((x) => !known.includes(x))) expect(o.content, `${task.form} ${earlier.id} → ${later.id}`).not.toContain(s)
        }
      }
    }
  })

  it('Abwechslung: 100 Formen unter 200, keine über 3 %', () => {
    const forms = Array.from({ length: 200 }, (_, i) => examTask(i + 1).form!)
    const stats = varietyStats(forms)
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})
