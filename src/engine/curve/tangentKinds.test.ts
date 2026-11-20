import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseRichText } from '../explain/richText.ts'
import { parseLatex } from '../parse/latex.ts'
import { type Level, blockSeed } from '../tasks/taskNumber.ts'
import { CURVE_ERROR_RULES } from './curveErrorRules.ts'
import { TANGENT_FAMILIES, evNumber, termValue } from './tangentFns.ts'
import { NEW_KINDS, type NewKind } from './tangentKinds.ts'
import { type TangentTask, buildTangentTask } from './tangentTasks.ts'

// Tests der weiteren Arten der Frage „Tangenten“ (M13 Schritt 7b). Die Gegenprobe rechnet nicht mit der Engine: Sie liest die
// angezeigten Funktionen und Antworten mit dem Parser ein und prüft sie mit Kommazahlen (Ableitung als Differenzenquotient).

const PER = 60
const LEVELS_7B: readonly Level[] = [3, 4, 5]
const tasksOf = (level: Level, family: (typeof TANGENT_FAMILIES)[number], kind: NewKind, count = PER): TangentTask[] =>
  Array.from({ length: count }, (_, i) => buildTangentTask({ level, seed: blockSeed('tangenten', i + 1) }, family, kind))

function parse(latex: string): Expr {
  const r = parseLatex(latex)
  if (!r.ok) throw new Error(`nicht lesbar: ${latex} (${r.message})`)
  return r.expr
}
const val = (e: Expr, vars: Record<string, number>) => evaluate(e, vars)
const close = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))
const dx = (g: (x: number) => number, x: number, h = 1e-4) => (8 * (g(x + h) - g(x - h)) - (g(x + 2 * h) - g(x - 2 * h))) / (12 * h)
const SAMPLES = [-2.71, -1.83, -0.62, 0.37, 1.29, 2.43, 3.17]
const numberOf = (latex: string) => val(parse(latex), {})
const mathOf = (content: string) => {
  const m = content.match(/^\$(.*)\$$/)
  if (!m) throw new Error(`keine Formel: ${content}`)
  return m[1]
}
const rhs = (latex: string, name: string) => {
  const prefix = `${name} = `
  if (!latex.startsWith(prefix)) throw new Error(`unerwartet: ${latex}`)
  return latex.slice(prefix.length)
}
// „$x = 1$ und $x = 3$“ → Zahlen
const listed = (content: string, v: string) => [...content.matchAll(new RegExp(`\\$${v} = (.*?)\\$`, 'g'))].map((m) => numberOf(m[1]))
// „$t_{1}(x) = …$ und $t_{2}(x) = …$“ → Geraden
const linesOf = (content: string) => [...content.matchAll(/\$t(?:_\{\d\})?\(x\) = (.*?)\$/g)].map((m) => parse(m[1]))
const fn1 = (e: Expr, name = 'x') => (x: number) => val(e, { [name]: x })

function checkTexts(t: TangentTask, id: string) {
  const texts = [t.instruction, ...t.steps.flatMap((s) => [s.question, s.hint, s.explanation.detailed, s.explanation.short, ...s.choices.map((c) => c.content)])]
  for (const text of texts) {
    expect(text, id).not.toMatch(/undefined|NaN|\[object|null/)
    expect(text, id).not.toMatch(/[+-] -|(?<![\d.])1 \\cdot|\+ 0\$/)
    for (const seg of parseRichText(text).flat()) if (seg.kind === 'math') expect(latexProblem(seg.latex, { checkUgly: false }), `${id}: ${seg.latex}`).toBeNull()
  }
  for (const l of [t.functionLatex, t.resultLatex!, ...t.steps.flatMap((s) => (Array.isArray(s.established) ? s.established : []))]) expect(latexProblem(l, { checkUgly: false }), `${id}: ${l}`).toBeNull()
  for (const step of t.steps) {
    expect(step.choices.length, `${id} ${step.id}`).toBeGreaterThanOrEqual(3)
    expect(step.choices.filter((c) => c.correct).length, `${id} ${step.id}`).toBe(1)
    expect(new Set(step.choices.map((c) => c.content)).size, `${id} ${step.id}`).toBe(step.choices.length)
    for (const c of step.choices) if (!c.correct) expect(CURVE_ERROR_RULES.some((r) => r.id === c.errorRuleId), `${id} ${c.errorRuleId}`).toBe(true)
  }
}

// Ableitung: richtige gleich dem Differenzenquotienten, jede falsche weicht ab
function checkDerivative(f: (x: number) => number, correct: (x: number) => number, wrongs: readonly ((x: number) => number)[], id: string) {
  const xs = SAMPLES.filter((x) => Number.isFinite(f(x)) && Math.abs(f(x)) < 1e5)
  for (const x of xs) expect(close(correct(x), dx(f, x), 1e-5), `${id} f'(${x})`).toBe(true)
  for (const w of wrongs) expect(xs.some((x) => !close(w(x), dx(f, x), 1e-4)), id).toBe(true)
}

const correctOf = (t: TangentTask, id: string) => t.steps.find((s) => s.id === id)!.choices.find((c) => c.correct)!.content
const wrongsOf = (t: TangentTask, id: string) => t.steps.find((s) => s.id === id)!.choices.filter((c) => !c.correct).map((c) => c.content)

describe.each(LEVELS_7B)('Tangenten 7b, Stufe %i', (level) => {
  const cases = TANGENT_FAMILIES.flatMap((family) => NEW_KINDS.map((kind) => [`${family} ${kind}`, family, kind] as const))

  it.each(cases)('%s: Antworten stimmen mit den angezeigten Funktionen', (_name, family, kind) => {
    for (const t of tasksOf(level, family, kind)) {
      const id = `${t.functionLatex} (${t.ref.seed})`
      expect(t.kind, id).toBe(kind)
      checkTexts(t, id)
      if (kind === 'parallel') {
        const [fL, gL] = t.functionLatex.replace(/^f\(x\) = /, '').split(',\\quad g(x) = ')
        const [f, g] = [fn1(parse(fL)), fn1(parse(gL))]
        for (const x of SAMPLES) if (Number.isFinite(f(x))) expect(close(f(x), termValue(t.fn.f, x)) && close(g(x), termValue(t.g!.f, x)), id).toBe(true)
        const both = (c: string) => mathOf(c).split(',\\quad ').map((p, i) => fn1(parse(rhs(p, i === 0 ? "f'(x)" : "g'(x)"))))
        const [fd, gd] = both(correctOf(t, 'ableitungen'))
        checkDerivative(f, fd, [], id)
        checkDerivative(g, gd, [], id)
        for (const w of wrongsOf(t, 'ableitungen')) {
          const [wf, wg] = both(w)
          expect(SAMPLES.some((x) => Number.isFinite(f(x)) && (!close(wf(x), dx(f, x), 1e-4) || !close(wg(x), dx(g, x), 1e-4))), `${id} ${w}`).toBe(true)
        }
        const xs = listed(correctOf(t, 'stellen-par'), 'x')
        for (const x of xs) expect(close(dx(f, x), dx(g, x), 1e-5), `${id} x = ${x}`).toBe(true)
        // jeder Vorzeichenwechsel von f' − g' zwischen −10 und 10 liegt an einer genannten Stelle (oder an einem Pol)
        let prev: number | null = null
        for (let i = -1000; i <= 1000; i++) {
          const x = i / 100 + 0.003
          const v = dx(f, x, 1e-5) - dx(g, x, 1e-5)
          if (!Number.isFinite(v) || Math.abs(f(x)) > 1e6) {
            prev = null
            continue
          }
          if (prev !== null && Math.sign(v) !== Math.sign(prev) && Math.abs(v) > 1e-9 && Math.abs(prev) > 1e-9) expect(Math.abs(f(x)) > 1e3 || xs.some((r) => Math.abs(r - x) < 0.02), `${id} Wechsel bei ${x}`).toBe(true)
          prev = v
        }
        for (const w of wrongsOf(t, 'stellen-par')) {
          const ws = listed(w, 'x')
          const same = ws.length === xs.length && ws.every((x) => xs.some((y) => close(x, y)))
          expect(same, `${id} ${w}`).toBe(false)
        }
        const slopes = [...correctOf(t, 'steigung').matchAll(/bei \$x = (-?\d+)\$: \$m = (.*?)\$/g)]
        expect(slopes.length, id).toBe(xs.length)
        for (const m of slopes) expect(close(numberOf(m[2]), dx(f, Number(m[1])), 1e-5), `${id} ${m[0]}`).toBe(true)
        continue
      }
      if (kind === 'parameter') {
        const fa = parse(t.functionLatex.replace(/^f_a\(x\) = /, ''))
        const at = (a: number) => (x: number) => val(fa, { x, a })
        const correctD = parse(rhs(mathOf(correctOf(t, 'ableitung-a')), "f_a'(x)"))
        for (const a of [1.7, -0.6]) checkDerivative(at(a), (x) => val(correctD, { x, a }), [], id)
        for (const w of wrongsOf(t, 'ableitung-a')) {
          const e = parse(rhs(mathOf(w), "f_a'(x)"))
          expect([1.7, -0.6].some((a) => SAMPLES.some((x) => Number.isFinite(at(a)(x)) && !close(val(e, { x, a }), dx(at(a), x), 1e-4))), `${id} ${w}`).toBe(true)
        }
        const x0 = t.x0!
        const P = t.point!
        const readPoint = (c: string) => {
          const [y, m] = mathOf(c).split(',\\quad ')
          return [parse(y.replace(/^f_a\(-?\d+\) = /, '')), parse(m.replace(/^f_a'\(-?\d+\) = /, ''))]
        }
        const [Y, M] = readPoint(correctOf(t, 'punkt-a'))
        for (const a of [1.7, -0.6, 2.3]) {
          expect(close(val(Y, { a }), at(a)(x0)), `${id} f_a(x0)`).toBe(true)
          expect(close(val(M, { a }), dx(at(a), x0), 1e-5), `${id} f_a'(x0)`).toBe(true)
        }
        for (const w of wrongsOf(t, 'punkt-a')) {
          const [wy, wm] = readPoint(w)
          expect([1.7, -0.6, 2.3].some((a) => !close(val(wy, { a }), at(a)(x0)) || !close(val(wm, { a }), dx(at(a), x0), 1e-5)), `${id} ${w}`).toBe(true)
        }
        // mit dem gefundenen a geht die Tangente an x₀ durch P; mit jedem falschen nicht
        const through = (a: number) => close(at(a)(x0) + dx(at(a), x0) * (P.x - x0), evNumber(P.y), 1e-5)
        const aOf = (c: string) => numberOf(c.match(/^\$a = (.*)\$$/)![1])
        const a = aOf(correctOf(t, 'parameter'))
        expect(through(a), `${id} a = ${a}`).toBe(true)
        for (const w of wrongsOf(t, 'parameter')) expect(through(aOf(w)), `${id} ${w}`).toBe(false)
        // die Funktion mit diesem a ist die der Aufgabe
        for (const x of SAMPLES) if (Number.isFinite(at(a)(x))) expect(close(at(a)(x), termValue(t.fn.f, x)), id).toBe(true)
        const line = parse(rhs(mathOf(correctOf(t, 'gleichung')), 't(x)'))
        expect(close(val(line, { x: x0 }), at(a)(x0)), `${id} t(x0)`).toBe(true)
        expect(close(val(line, { x: P.x }), evNumber(P.y), 1e-6), `${id} t(xP)`).toBe(true)
        continue
      }
      const f = fn1(parse(t.functionLatex.replace(/^f\(x\) = /, '')))
      for (const x of SAMPLES) if (Number.isFinite(termValue(t.fn.f, x)) && Math.abs(termValue(t.fn.f, x)) < 1e6) expect(close(f(x), termValue(t.fn.f, x)), id).toBe(true)
      const d = parse(rhs(mathOf(correctOf(t, 'ableitung')), "f'(x)"))
      checkDerivative(f, fn1(d), wrongsOf(t, 'ableitung').map((w) => fn1(parse(rhs(mathOf(w), "f'(x)")))), id)
      if (kind === 'durch') {
        const P = t.point!
        const [px, py] = [P.x, evNumber(P.y)]
        expect(Number.isFinite(f(px)) && close(f(px), py), `${id} P auf dem Graphen`).toBe(false)
        // g(u) = 0 ⇔ Tangente an u geht durch P
        const g = (u: number) => f(u) + dx(f, u) * (px - u) - py
        const side = (c: string) => {
          const l = mathOf(c)
          const at = l.indexOf(' = ')
          return { lhs: numberOf(l.slice(0, at)), rhs: parse(l.slice(at + 3)) }
        }
        const us = listed(correctOf(t, 'beruehrstellen'), 'u')
        expect(us.length, id).toBeGreaterThan(0)
        for (const u of us) expect(Math.abs(g(u)), `${id} u = ${u}`).toBeLessThan(1e-5 * Math.max(1, Math.abs(py), Math.abs(f(u))))
        // keine weitere Berührstelle zwischen −10 und 10 (Vorzeichenwechsel von g)
        let prev: number | null = null
        for (let i = -1000; i <= 1000; i++) {
          const x = i / 100 + 0.003
          const v = g(x)
          if (!Number.isFinite(v) || Math.abs(f(x)) > 1e6) {
            prev = null
            continue
          }
          if (prev !== null && Math.sign(v) !== Math.sign(prev)) expect(Math.abs(f(x)) > 1e3 || us.some((r) => Math.abs(r - x) < 0.02), `${id} Wechsel bei ${x}`).toBe(true)
          prev = v
        }
        const ansatz = side(correctOf(t, 'ansatz'))
        expect(close(ansatz.lhs, py), id).toBe(true)
        for (const u of us) expect(close(val(ansatz.rhs, { u }), py, 1e-6), `${id} Ansatz bei u = ${u}`).toBe(true)
        for (const u of [-1.37, 0.41, 2.29]) if (Number.isFinite(f(u))) expect(close(val(ansatz.rhs, { u }), f(u) + dx(f, u) * (px - u), 1e-5), `${id} Ansatz bei ${u}`).toBe(true)
        for (const w of wrongsOf(t, 'ansatz')) {
          const s = side(w)
          expect([-1.37, 0.41, 2.29].some((u) => Number.isFinite(f(u)) && !close(val(s.rhs, { u }) - s.lhs, g(u), 1e-5)), `${id} ${w}`).toBe(true)
          // nicht gleichwertig: gilt an mindestens einer Berührstelle nicht (Fund der unabhängigen Prüfung: bei e^{-x} vertauscht = −1 · richtig)
          expect(us.some((u) => !close(val(s.rhs, { u }), s.lhs, 1e-6)), `${id} gleichwertig: ${w}`).toBe(true)
        }
        for (const w of wrongsOf(t, 'beruehrstellen')) {
          const ws = listed(w, 'u')
          expect(ws.length === us.length && ws.every((u) => us.some((v) => close(u, v))), `${id} ${w}`).toBe(false)
        }
        const lines = linesOf(correctOf(t, 'tangenten-p'))
        expect(lines.length, id).toBe(us.length)
        lines.forEach((l, i) => {
          const u = us[i]
          expect(close(val(l, { x: px }), py, 1e-6), `${id} t durch P`).toBe(true)
          expect(close(val(l, { x: u }), f(u), 1e-6), `${id} t berührt bei ${u}`).toBe(true)
          expect(close(val(l, { x: u + 1 }) - val(l, { x: u }), dx(f, u), 1e-5), `${id} Steigung bei ${u}`).toBe(true)
        })
        // jede falsche Antwort: nicht genau die richtigen Geraden (als Menge), keine Gerade doppelt
        const sameLine = (a: Expr, b: Expr) => [-1, 0, 1, 2].every((x) => close(val(a, { x }), val(b, { x }), 1e-6))
        for (const w of wrongsOf(t, 'tangenten-p')) {
          const ws = linesOf(w)
          expect(ws.some((l, i) => ws.findIndex((k) => sameLine(k, l)) !== i), `${id} doppelt: ${w}`).toBe(false)
          expect(ws.length === lines.length && ws.every((l) => lines.some((k) => sameLine(k, l))), `${id} ${w}`).toBe(false)
        }
      } else {
        // liegt: Tangente an x₀, Q liegt genau auf einer von t und f
        const x0 = t.x0!
        const line = parse(rhs(mathOf(correctOf(t, 'gleichung')), 't(x)'))
        expect(close(val(line, { x: x0 }), f(x0)), `${id} t(x0)`).toBe(true)
        expect(close(val(line, { x: x0 + 1 }) - val(line, { x: x0 }), dx(f, x0), 1e-5), `${id} Steigung`).toBe(true)
        const Q = t.point!
        const [onT, onF] = [close(val(line, { x: Q.x }), evNumber(Q.y)), close(f(Q.x), evNumber(Q.y))]
        expect(onT !== onF, id).toBe(true)
        const answer = correctOf(t, 'liegt')
        expect(answer.startsWith(onT ? 'Ja:' : 'Nein:'), `${id} ${answer}`).toBe(true)
      }
    }
  })

  it.each(cases)('%s: Bild passt zur Aufgabe', (_name, family, kind) => {
    for (const t of tasksOf(level, family, kind, 25)) {
      const id = `${t.functionLatex} (${t.ref.seed})`
      const g = t.resultGraph!
      for (const [ci, c] of g.curves.entries()) {
        const fn = ci === 0 ? t.fn : t.g!
        for (const seg of c.segments) for (const [x, y] of seg.filter((_, i) => i % 20 === 0)) expect(close(y, termValue(fn.f, x), 1e-6), id).toBe(true)
      }
      expect(g.curves.length, id).toBe(kind === 'parallel' ? 2 : 1)
      const slope = (l: (typeof g.lines)[number]) => (l.to[1] - l.from[1]) / (l.to[0] - l.from[0])
      const f = (x: number) => termValue(t.fn.f, x)
      const tangents = g.lines.filter((l) => l.label?.startsWith('t'))
      if (kind === 'durch') {
        const P = t.point!
        expect(tangents.length, id).toBeGreaterThan(0)
        for (const l of tangents) expect(close(l.from[1] + slope(l) * (P.x - l.from[0]), evNumber(P.y), 1e-6), `${id} ${l.label}`).toBe(true)
        expect(g.points.some((p) => p.label === 'P'), id).toBe(true)
        const wrong = g.mistake?.lines[0]
        if (wrong) {
          // geht durch P, ist aber keine der Tangenten (Fund der unabhängigen Prüfung: f'(x_P) = f'(u) bei symmetrischem f')
          expect(close(wrong.from[1] + slope(wrong) * (P.x - wrong.from[0]), evNumber(P.y), 1e-6), id).toBe(true)
          for (const l of tangents) expect(close(slope(l), slope(wrong), 1e-9), `${id} rote Gerade = ${l.label}`).toBe(false)
        }
      } else if (kind === 'parallel') {
        // jeder kurze Strich ist die Tangente an f oder g an einer der Stellen (Steigung f'(x₀) = g'(x₀))
        const xs = listed(correctOf(t, 'stellen-par'), 'x')
        const strokes = g.lines.filter((k) => !k.dashed)
        expect(strokes.length, id).toBeGreaterThan(0)
        for (const l of strokes) {
          const through = (x: number, y: number) => close(l.from[1] + slope(l) * (x - l.from[0]), y, 1e-6) && close(slope(l), dx(f, x), 1e-5)
          expect(xs.some((x) => through(x, f(x)) || through(x, termValue(t.g!.f, x))), id).toBe(true)
        }
      } else {
        const x0 = t.x0!
        const line = tangents.find((l) => l.label === 't')!
        expect(line, id).toBeDefined()
        expect(close(line.from[1] + slope(line) * (x0 - line.from[0]), f(x0), 1e-6), id).toBe(true)
        expect(close(slope(line), dx(f, x0), 1e-5), id).toBe(true)
        if (kind === 'parameter') expect(close(line.from[1] + slope(line) * (t.point!.x - line.from[0]), evNumber(t.point!.y), 1e-6), id).toBe(true)
      }
    }
  })
})

describe('Tangenten 7b: Texte vieler Nummern', () => {
  // mehr Nummern als oben, nur die Schreibweise (Fund der unabhängigen Prüfung: „+ 0“ erst ab Nummer 137)
  it.each(LEVELS_7B)('Stufe %i: kein „+ -“, „1 \\cdot“, „+ 0“', (level) => {
    for (const family of TANGENT_FAMILIES)
      for (const kind of NEW_KINDS)
        for (const t of tasksOf(level, family, kind, 250)) {
          const texts = [t.instruction, ...t.steps.flatMap((s) => [s.question, s.explanation.detailed, ...s.choices.map((c) => c.content)])]
          for (const text of texts) expect(text, `${t.functionLatex} (${t.ref.seed})`).not.toMatch(/[+-] -|(?<![\d.])1 \\cdot|\+ 0(?![\d,.])|undefined|NaN/)
        }
  })
})

describe('Tangenten 7b: Arten und Bausteine', () => {
  it('jede neue Art kommt ab Stufe 3 ohne Vorgabe vor, in Stufe 1 und 2 keine', () => {
    for (const level of [1, 2, 3, 4, 5] as const) {
      const kinds = new Set(Array.from({ length: 300 }, (_, i) => buildTangentTask({ level, seed: blockSeed('tangenten', i + 1) }).kind))
      for (const k of NEW_KINDS) expect(kinds.has(k), `${level} ${k}`).toBe(level >= 3)
    }
  })

  it('durch: meist zwei Tangenten, auch eine; mit jeder Funktion', () => {
    for (const family of TANGENT_FAMILIES) {
      const counts = new Set(LEVELS_7B.flatMap((level) => tasksOf(level, family, 'durch', 40).map((t) => listed(correctOf(t, 'beruehrstellen'), 'u').length)))
      expect(counts.has(1), family).toBe(true)
      if (family !== 'efunktion') expect(counts.has(2), family).toBe(true)
    }
  })
})
