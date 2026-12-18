import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseRichText } from '../explain/richText.ts'
import { parseLatex } from '../parse/latex.ts'
import { ratToNumber } from '../rational.ts'
import { type Level, blockSeed } from '../tasks/taskNumber.ts'
import { CURVE_ERROR_RULES } from './curveErrorRules.ts'
import { TANGENT_FAMILIES, evNumber, termValue } from './tangentFns.ts'
import { type MoreKind, hasMoreKind, squeezed } from './tangentKinds.ts'
import { type TangentTask, buildTangentTask } from './tangentTasks.ts'

// Tests der weiteren Tangenten-Arten (M13 Schritt 7b): Tangente durch einen Punkt außerhalb, Parameter so wählen, parallele
// Tangenten. Die Gegenprobe rechnet nicht mit der Engine: Sie liest die angezeigten Funktionen und Antworten mit dem Parser ein
// und prüft sie mit Kommazahlen (Ableitung als Differenzenquotient, Lösungen durch Absuchen nach Vorzeichenwechseln).

const PER = 80
const KINDS: readonly MoreKind[] = ['durch', 'parameter', 'parallel']
const LEVELS_MORE: readonly Level[] = [3, 4, 5]
const tasksOf = (level: Level, family: (typeof TANGENT_FAMILIES)[number], kind: MoreKind, count = PER): TangentTask[] =>
  Array.from({ length: count }, (_, i) => buildTangentTask({ level, seed: blockSeed('tangenten', i + 1) }, family, kind))

function parse(latex: string): Expr {
  const r = parseLatex(latex.replace(/x_0/g, 'x'))
  if (!r.ok) throw new Error(`nicht lesbar: ${latex} (${r.message})`)
  return r.expr
}
type Fx = (x: number) => number
const fnOf = (latex: string, a?: number): Fx => {
  const e = parse(latex)
  return (x) => evaluate(e, a === undefined ? { x } : { x, a })
}
const close = (u: number, v: number, tol = 1e-6) => Math.abs(u - v) <= tol * Math.max(1, Math.abs(u), Math.abs(v))
const deriv = (f: Fx, x: number, h = 1e-4) => (8 * (f(x + h) - f(x - h)) - (f(x + 2 * h) - f(x - 2 * h))) / (12 * h)
const numberOf = (latex: string) => evaluate(parse(latex), {})
const SAMPLES = [-2.71, -1.83, -0.62, 0.37, 1.29, 2.43, 3.17]
const defined = (v: number) => Number.isFinite(v) && Math.abs(v) < 1e5

// Vorzeichenwechsel von h zwischen −10 und 10: jeder liegt an einer genannten Stelle oder an einem Pol von f
function changesOnlyAt(h: Fx, f: Fx, xs: readonly number[], id: string) {
  let prev: number | null = null
  for (let i = -1000; i <= 1000; i++) {
    const x = i / 100 + 0.0037
    const v = h(x)
    if (!defined(f(x)) || !Number.isFinite(v)) {
      prev = null
      continue
    }
    if (prev !== null && Math.sign(v) !== Math.sign(prev) && Math.abs(v) > 1e-9 && Math.abs(prev) > 1e-9) {
      // Pol: f springt dort mit großen Werten über die Achse (kein Schnitt, nur ein Sprung)
      const [a, b] = [f(x - 0.01), f(x)]
      const jump = Math.sign(a) !== Math.sign(b) && Math.abs(a) + Math.abs(b) > 50
      const nearPole = jump || !defined(f(x - 0.02)) || !defined(f(x + 0.02)) || Math.abs(f(x)) > 1e3
      expect(nearPole || xs.some((r) => Math.abs(r - x) < 0.02), `${id}: weitere Lösung bei ${x}`).toBe(true)
    }
    prev = v
  }
}

// Geraden „name(x) = …“ aus einer Antwort
const linesOf = (content: string) => [...content.matchAll(/\$(t(?:_\w)?)\(x\) = (.*?)\$/g)].map((m) => ({ name: m[1], f: fnOf(m[2]) }))
const slopeOf = (l: Fx) => l(1) - l(0)

function checkTexts(t: TangentTask, id: string) {
  const texts = [t.instruction, ...t.steps.flatMap((s) => [s.title, s.question, s.hint, s.explanation.detailed, s.explanation.short, ...s.choices.map((c) => c.content)])]
  for (const text of texts) {
    expect(text, id).not.toMatch(/undefined|NaN|\[object|null/)
    expect(text, id).not.toMatch(/[+-] -|(?<![\d.])1 \\cdot|\+ 0\$|\+ -/)
    for (const seg of parseRichText(text).flat()) if (seg.kind === 'math') expect(latexProblem(seg.latex, { checkUgly: false }), `${id}: ${seg.latex}`).toBeNull()
  }
  for (const l of [t.functionLatex, t.resultLatex!, ...t.steps.flatMap((s) => (Array.isArray(s.established) ? s.established : []))]) expect(latexProblem(l, { checkUgly: false }), `${id}: ${l}`).toBeNull()
}

function checkChoices(t: TangentTask, id: string) {
  for (const step of t.steps) {
    expect(step.choices.length, `${id} ${step.id}`).toBeGreaterThanOrEqual(3)
    expect(step.choices.filter((c) => c.correct).length, `${id} ${step.id}`).toBe(1)
    expect(new Set(step.choices.map((c) => c.content)).size, `${id} ${step.id}`).toBe(step.choices.length)
    for (const c of step.choices) if (!c.correct) expect(CURVE_ERROR_RULES.some((r) => r.id === c.errorRuleId), `${id} ${c.errorRuleId}`).toBe(true)
  }
}
// Inhalt der falschen Antwort mit diesem Fehler in diesem Schritt (oder null)
const ruleChoice = (t: TangentTask, step: string, rule: string) => t.steps.find((s) => s.id === step)?.choices.find((c) => c.errorRuleId === rule)?.content ?? null
const stepOf = (t: TangentTask, id: string) => {
  const s = t.steps.find((st) => st.id === id)
  if (!s) throw new Error(`Schritt ${id} fehlt: ${t.functionLatex}`)
  return { correct: s.choices.find((c) => c.correct)!.content, wrongs: s.choices.filter((c) => !c.correct).map((c) => c.content) }
}

// ---------------------------------------------------------------- Tangente durch einen Punkt

function checkDurch(t: TangentTask, id: string) {
  const f = fnOf(t.functionLatex.replace(/^f\(x\) = /, ''))
  const xP = t.point!.x
  const yP = evNumber(t.point!.y)
  const fd: Fx = (x) => deriv(f, x)
  // P liegt nicht auf dem Graphen und steht so in der Aufgabe
  if (defined(f(xP))) expect(close(f(xP), yP, 1e-9), `${id}: P auf dem Graphen`).toBe(false)
  expect(t.instruction, id).toContain(`P\\left(${xP} \\mid`)
  // Ansatz: stimmt an den Berührstellen; jeder falsche Ansatz (Gleichung für x₀) stimmt an einer nicht
  const roots = t.touch!
  const eqOf = (content: string) => {
    const m = content.match(/^\$(-?[^=]*?) = (.*)\$$/)!
    const [l, r] = [numberOf(m[1]), fnOf(m[2])]
    return (x: number) => r(x) - l
  }
  const a = stepOf(t, 'ansatz')
  const h = eqOf(a.correct)
  for (const x of roots) expect(Math.abs(h(x)), `${id} Ansatz bei ${x}`).toBeLessThan(1e-7 * Math.max(1, Math.abs(yP)))
  for (const w of a.wrongs.filter((c) => c.includes('x_0'))) {
    const hw = eqOf(w)
    expect(roots.some((x) => Math.abs(hw(x)) > 1e-6), `${id} ${w}`).toBe(true)
  }
  // Koordinaten vertauscht: links steht x_P, in der Klammer y_P
  const xy = ruleChoice(t, 'ansatz', 'unt-tan-p-xy')
  if (xy) expect(xy.startsWith(`$${xP} = `) && xy.includes(yP === 0 ? '\\left(-x_0\\right)' : `\\left(${yP} - x_0\\right)`), `${id} ${xy}`).toBe(true)
  // Berührstellen: Die Tangente geht dort durch P; es gibt keine weiteren
  const b = stepOf(t, 'beruehrstellen')
  const xs = [...b.correct.matchAll(/\$x_0 = (.*?)\$/g)].map((m) => numberOf(m[1]))
  expect(xs, id).toEqual([...roots])
  const through: Fx = (x) => f(x) + fd(x) * (xP - x) - yP
  for (const x of xs) expect(Math.abs(through(x)), `${id} x0 = ${x}`).toBeLessThan(1e-5 * Math.max(1, Math.abs(yP), Math.abs(f(x))))
  changesOnlyAt(through, f, xs, id)
  // Tangenten: berühren an einer Berührstelle und gehen durch P; die falschen sind andere Geraden
  const tl = stepOf(t, 'tangenten')
  const lines = linesOf(tl.correct)
  expect(lines.length, id).toBe(roots.length)
  lines.forEach((l, i) => {
    const x0 = roots[i]
    expect(close(l.f(x0), f(x0)), `${id} ${l.name} berührt`).toBe(true)
    expect(close(slopeOf(l.f), fd(x0), 1e-5), `${id} ${l.name} Steigung`).toBe(true)
    expect(close(l.f(xP), yP), `${id} ${l.name} durch P`).toBe(true)
  })
  const sameLine = (u: Fx, v: Fx) => [-1, 0, 2].every((x) => close(u(x), v(x)))
  for (const w of t.steps.find((s) => s.id === 'tangenten')!.choices.filter((c) => !c.correct)) {
    const ls = linesOf(w.content)
    const same = ls.length === lines.length && ls.every((l, i) => sameLine(l.f, lines[i].f))
    expect(same, `${id} ${w.content}`).toBe(false)
    // nur eine der Tangenten (Nachtrag Tangenten): genau eine richtige, obwohl es mehrere gibt
    if (w.errorRuleId === 'unt-tan-p-one') {
      expect(lines.length >= 2 && ls.length === 1 && lines.some((k) => sameLine(k.f, ls[0].f)), `${id} ${w.content}`).toBe(true)
      continue
    }
    // Steigung bei x_P: Gerade durch P mit f'(x_P)
    if (w.errorRuleId === 'unt-tan-p-slope') expect(ls.length === 1 && close(ls[0].f(xP), yP) && close(slopeOf(ls[0].f), fd(xP), 1e-5), `${id} ${w.content}`).toBe(true)
    // jede falsche Antwort geht an P vorbei oder berührt nicht
    expect(ls.some((l) => !close(l.f(xP), yP) || !roots.some((x0) => close(l.f(x0), f(x0)) && close(slopeOf(l.f), fd(x0), 1e-5))), `${id} ${w.content}`).toBe(true)
  }
  // Bild: Tangenten durch P, der rote Fehler nicht
  const g = t.resultGraph!
  for (const l of g.lines.filter((ln) => ln.label?.startsWith('t'))) {
    const s = (l.to[1] - l.from[1]) / (l.to[0] - l.from[0])
    expect(close(l.from[1] + s * (xP - l.from[0]), yP, 1e-6), `${id} Bild ${l.label}`).toBe(true)
  }
  const wrong = g.mistake?.lines[0]
  if (wrong) {
    const s = (wrong.to[1] - wrong.from[1]) / (wrong.to[0] - wrong.from[0])
    expect(close(wrong.from[1] + s * (xP - wrong.from[0]), yP, 1e-6), `${id} Fehler im Bild`).toBe(false)
  }
}

// ---------------------------------------------------------------- Parameter

function checkParameter(t: TangentTask, id: string) {
  const fLatex = t.functionLatex.replace(/^f\(x\) = /, '')
  expect(fLatex, id).toMatch(/a/)
  const a0 = ratToNumber(t.param!)
  const x0 = t.x0!
  const xQ = t.point!.x
  const yQ = evNumber(t.point!.y)
  const fa = (a: number) => fnOf(fLatex, a)
  // Funktion mit eingesetztem a wie in der Engine
  for (const x of SAMPLES) {
    const v = termValue(t.fn.f, x)
    if (defined(v)) expect(close(fa(a0)(x), v), `${id} f(${x})`).toBe(true)
  }
  // Ableitung mit Parameter für zwei Werte von a; falsche weichen ab
  const d = stepOf(t, 'ableitung')
  const dOf = (content: string) => (a: number) => fnOf(content.match(/^\$f'\(x\) = (.*)\$$/)![1], a)
  for (const a of [1.3, -0.7])
    for (const x of SAMPLES) if (defined(fa(a)(x))) expect(close(dOf(d.correct)(a)(x), deriv(fa(a), x), 1e-5), `${id} f'(${x}), a = ${a}`).toBe(true)
  for (const w of d.wrongs) expect([1.3, -0.7].some((a) => SAMPLES.some((x) => defined(fa(a)(x)) && !close(dOf(w)(a)(x), deriv(fa(a), x), 1e-4))), `${id} ${w}`).toBe(true)
  // nach a statt nach x abgeleitet (Nachtrag Tangenten): genau die Ableitung nach a
  const wrt = ruleChoice(t, 'ableitung', 'unt-tan-a-wrt')
  if (wrt) for (const x of SAMPLES) if (defined(fa(1.3)(x))) expect(close(dOf(wrt)(0)(x), (fa(1.3 + 1e-4)(x) - fa(1.3 - 1e-4)(x)) / 2e-4, 1e-5), `${id} ${wrt}`).toBe(true)
  // Höhe und Steigung an x₀ mit a
  const v = stepOf(t, 'werte')
  const m = v.correct.match(/^\$f\((-?\d+)\) = (.*),\\quad f'\((-?\d+)\) = (.*)\$$/)!
  expect(Number(m[1]), id).toBe(x0)
  for (const a of [1.3, -0.7]) {
    expect(close(fnOf(m[2], a)(0), fa(a)(x0)), `${id} f(x0), a = ${a}`).toBe(true)
    expect(close(fnOf(m[4], a)(0), deriv(fa(a), x0), 1e-5), `${id} f'(x0), a = ${a}`).toBe(true)
  }
  // a: Mit diesem a geht die Tangente durch Q, mit den falschen nicht; Q liegt nicht auf dem Graphen
  const tangentAt = (a: number, x: number) => fa(a)(x0) + deriv(fa(a), x0) * (x - x0)
  const p = stepOf(t, 'parameter')
  const aOf = (content: string) => numberOf(content.match(/^\$a = (.*)\$$/)![1])
  expect(close(aOf(p.correct), a0), id).toBe(true)
  expect(close(tangentAt(a0, xQ), yQ, 1e-5), `${id} durch Q`).toBe(true)
  for (const w of p.wrongs) expect(close(tangentAt(aOf(w), xQ), yQ, 1e-5), `${id} ${w}`).toBe(false)
  if (defined(fa(a0)(xQ))) expect(close(fa(a0)(xQ), yQ, 1e-9), `${id} Q auf dem Graphen`).toBe(false)
  // Tangentengleichung
  const line = linesOf(stepOf(t, 'gleichung').correct)[0].f
  expect(close(line(xQ), yQ), `${id} t(xQ)`).toBe(true)
  expect(close(slopeOf(line), deriv(fa(a0), x0), 1e-5), `${id} Steigung`).toBe(true)
  // Bild: die Tangente geht durch Q
  const l = t.resultGraph!.lines.find((ln) => ln.label === 't')!
  const s = (l.to[1] - l.from[1]) / (l.to[0] - l.from[0])
  expect(close(l.from[1] + s * (xQ - l.from[0]), yQ, 1e-6), `${id} Bild`).toBe(true)
}

// ---------------------------------------------------------------- parallele Tangenten

function checkParallel(t: TangentTask, id: string) {
  const m = t.functionLatex.match(/^\\begin\{gathered\}f\(x\) = (.*) \\\\ g\(x\) = (.*)\\end\{gathered\}$/)!
  const [f, g] = [fnOf(m[1]), fnOf(m[2])]
  const line = t.steps.some((s) => s.id === 'tangenten')
  for (const x of SAMPLES) {
    const [u, v] = [termValue(t.fn.f, x), termValue(t.g!.f, x)]
    if (defined(u)) expect(close(f(x), u), `${id} f(${x})`).toBe(true)
    expect(close(g(x), v), `${id} g(${x})`).toBe(true)
  }
  if (line) expect(Math.abs(deriv(g, 0.3) - deriv(g, 2.1)), `${id} g ist eine Gerade`).toBeLessThan(1e-6)
  else {
    // beide Ableitungen; falsche weichen bei f oder g ab
    const d = stepOf(t, 'ableitungen')
    const both = (content: string) => {
      const mm = content.match(/^\$f'\(x\) = (.*)\$ und \$g'\(x\) = (.*)\$$/)!
      return [fnOf(mm[1]), fnOf(mm[2])]
    }
    const [df, dg] = both(d.correct)
    for (const x of SAMPLES) {
      expect(close(df(x), deriv(f, x), 1e-5), `${id} f'(${x})`).toBe(true)
      expect(close(dg(x), deriv(g, x), 1e-5), `${id} g'(${x})`).toBe(true)
    }
    for (const w of d.wrongs) {
      const [wf, wg] = both(w)
      expect(SAMPLES.some((x) => !close(wf(x), deriv(f, x), 1e-4) || !close(wg(x), deriv(g, x), 1e-4)), `${id} ${w}`).toBe(true)
    }
  }
  // Stellen gleicher Steigung, alle zwischen −10 und 10; die falschen sind andere Mengen
  const st = stepOf(t, 'stellen')
  const xs = [...st.correct.matchAll(/\$x = (.*?)\$/g)].map((mm) => numberOf(mm[1]))
  expect(xs, id).toEqual([...t.touch!])
  const diff: Fx = (x) => deriv(f, x) - deriv(g, x)
  for (const x of xs) expect(Math.abs(diff(x)), `${id} x = ${x}`).toBeLessThan(1e-5 * Math.max(1, Math.abs(deriv(f, x))))
  changesOnlyAt(diff, f, xs, id)
  for (const w of st.wrongs) {
    const ws = [...w.matchAll(/\$x = (.*?)\$/g)].map((mm) => numberOf(mm[1]))
    expect(ws.length === xs.length && ws.every((v, i) => close(v, xs[i])), `${id} ${w}`).toBe(false)
  }
  // „f = g gelöst“: genau alle Schnittstellen (Fund der unabhängigen Prüfung: sonst fehlten krumme)
  const fg = t.steps.find((s) => s.id === 'stellen')!.choices.find((c) => c.errorRuleId === 'unt-tan-parallel-fg')
  if (fg) {
    const cs = [...fg.content.matchAll(/\$x = (.*?)\$/g)].map((mm) => numberOf(mm[1]))
    for (const x of cs) expect(Math.abs(f(x) - g(x)), `${id} ${fg.content}`).toBeLessThan(1e-6 * Math.max(1, Math.abs(f(x))))
    changesOnlyAt((x) => f(x) - g(x), f, cs, `${id} f = g`)
  }
  // f'(x) = 0 gelöst (Nachtrag Tangenten): genau alle Nullstellen von f'
  const onlyF = ruleChoice(t, 'stellen', 'unt-tan-par-only-f')
  if (onlyF) {
    const zs = [...onlyF.matchAll(/\$x = (.*?)\$/g)].map((mm) => numberOf(mm[1]))
    for (const x of zs) expect(Math.abs(deriv(f, x)), `${id} ${onlyF}`).toBeLessThan(1e-5)
    changesOnlyAt((x) => deriv(f, x), f, zs, `${id} f' = 0`)
  }
  // nicht durch die Zahl vor x geteilt: nur bei einer Stelle, f' − g' linear
  const divide = ruleChoice(t, 'stellen', 'unt-tan-par-divide')
  if (divide) {
    expect(xs.length, id).toBe(1)
    const c = diff(1) - diff(0)
    expect(close(numberOf(divide.match(/^\$x = (.*)\$$/)![1]), c * xs[0], 1e-6) && Math.abs(c) > 1.5, `${id} ${divide}`).toBe(true)
  }
  // an keiner Stelle dieselbe Tangente: die Graphen berühren sich dort nicht
  for (const x of xs) if (defined(f(x))) expect(close(f(x), g(x), 1e-9), `${id} f = g bei ${x}`).toBe(false)
  if (line) {
    // zwei Tangenten an f mit der Steigung der Geraden, keine ist g selbst
    const tl = stepOf(t, 'tangenten')
    const ls = linesOf(tl.correct)
    expect(ls.length, id).toBe(2)
    ls.forEach((l, i) => {
      expect(close(slopeOf(l.f), slopeOf(g), 1e-9), `${id} ${l.name} parallel`).toBe(true)
      expect(close(l.f(xs[i]), f(xs[i])), `${id} ${l.name} berührt`).toBe(true)
      expect(close(l.f(0), g(0), 1e-9), `${id} ${l.name} ist g`).toBe(false)
    })
  } else {
    const x1 = Math.max(...xs)
    const p = stepOf(t, 'paar')
    const ls = linesOf(p.correct)
    expect(ls.map((l) => l.name), id).toEqual(['t_f', 't_g'])
    const [tf, tg] = [ls[0].f, ls[1].f]
    expect(close(slopeOf(tf), deriv(f, x1), 1e-5) && close(slopeOf(tg), deriv(g, x1), 1e-5), `${id} Steigungen`).toBe(true)
    expect(close(tf(x1), f(x1)) && close(tg(x1), g(x1)), `${id} Berührpunkte`).toBe(true)
    expect(close(tf(0), tg(0)), `${id} verschiedene Geraden`).toBe(false)
    for (const w of p.wrongs) {
      const [wf, wg] = linesOf(w).map((l) => l.f)
      expect(close(wf(x1), f(x1)) && close(wg(x1), g(x1)) && close(slopeOf(wf), slopeOf(tf), 1e-6) && close(slopeOf(wg), slopeOf(tg), 1e-6), `${id} ${w}`).toBe(false)
    }
  }
}

describe.each(LEVELS_MORE)('Weitere Tangenten Stufe %i', (level) => {
  const cases = TANGENT_FAMILIES.flatMap((family) => KINDS.filter((kind) => hasMoreKind(level, family, kind)).map((kind) => [`${family} ${kind}`, family, kind] as const))
  it.each(cases)('%s: Rechnung, Antworten, Texte und Bild stimmen mit den angezeigten Formeln', (_name, family, kind) => {
    for (const t of tasksOf(level, family, kind)) {
      const id = `${t.functionLatex} (${t.ref.seed})`
      expect(t.kind, id).toBe(kind)
      checkChoices(t, id)
      checkTexts(t, id)
      if (kind === 'durch') checkDurch(t, id)
      else if (kind === 'parameter') checkParameter(t, id)
      else checkParallel(t, id)
      // Kurve im Bild auf f
      const f = t.fn
      for (const seg of t.resultGraph!.curves[0].segments) for (const [x, y] of seg.filter((_, i) => i % 25 === 0)) expect(close(y, termValue(f.f, x), 1e-6), id).toBe(true)
    }
  })
})

describe('Weitere Tangenten: Arten je Stufe und Abwechslung', () => {
  it('in Stufe 1 und 2 keine neuen Arten, ab Stufe 3 jede mit Polynomen', () => {
    for (const family of TANGENT_FAMILIES) for (const kind of KINDS) for (const level of [1, 2] as const) expect(hasMoreKind(level, family, kind)).toBe(false)
    for (const level of LEVELS_MORE) for (const kind of KINDS) expect(hasMoreKind(level, 'polynome', kind)).toBe(true)
    for (const kind of KINDS) for (const family of TANGENT_FAMILIES) expect(hasMoreKind(5, family, kind)).toBe(true)
  })

  it('ohne Vorgabe kommen die neuen Arten ab Stufe 3 vor, vorher nicht', () => {
    for (const level of [1, 2, 3, 4, 5] as const) {
      const kinds = new Set(Array.from({ length: 300 }, (_, i) => buildTangentTask({ level, seed: blockSeed('tangenten', i + 1) }).kind))
      for (const kind of [...KINDS, 'probe'] as const) expect(kinds.has(kind), `${level} ${kind}`).toBe(level >= 3 && !(level === 5 && kind === 'probe'))
    }
  })

  it('Tangente durch einen Punkt: Parabel und Hyperbel zwei Lösungen, Gleichung dritten Grades und e-Funktion eine', () => {
    expect(tasksOf(3, 'polynome', 'durch', 40).every((t) => t.touch!.length === 2 && t.fn.polyF!.length === 3)).toBe(true)
    for (const level of LEVELS_MORE) expect(tasksOf(level, 'gebrochen', 'durch', 40).every((t) => t.touch!.length === 2), `${level}`).toBe(true)
    for (const level of [4, 5] as const) {
      // Nachtrag Tangenten: kubische Polynome mit genau einer Tangente, Anteil 40 % bzw. 60 %
      const poly = tasksOf(level, 'polynome', 'durch', 100)
      const cubic = poly.filter((t) => t.fn.polyF!.length === 4)
      expect(poly.every((t) => t.touch!.length === (t.fn.polyF!.length === 4 ? 1 : 2)), `${level}`).toBe(true)
      expect(cubic.length, `${level}`).toBeGreaterThan(level === 4 ? 25 : 45)
      expect(cubic.length, `${level}`).toBeLessThan(level === 4 ? 55 : 75)
      // (a·x² + b·x + c)·e^{kx} mit P auf der x-Achse, sonst a·e^{kx} + m·x + c mit P auf der Asymptote
      const exp = tasksOf(level, 'efunktion', 'durch', 100)
      expect(exp.every((t) => t.touch!.length === 1)).toBe(true)
      const onAxis = exp.filter((t) => t.fn.shape.startsWith('d2e'))
      expect(onAxis.every((t) => evNumber(t.point!.y) === 0)).toBe(true)
      expect(onAxis.length, `${level}`).toBeGreaterThan(level === 4 ? 25 : 45)
      // Bild nicht zu hoch: P und Berührpunkt nicht in einem schmalen Streifen
      for (const t of [...cubic, ...onAxis]) expect(squeezed(t.resultGraph!), t.functionLatex).toBe(false)
    }
    expect(tasksOf(3, 'efunktion', 'durch', 40).every((t) => !t.fn.shape.startsWith('d2e'))).toBe(true)
  })

  it('Nachtrag Tangenten: Gleichung dritten Grades mit Polynomdivision, eine Stelle bei parallelen Tangenten in Stufe 3', () => {
    for (const t of tasksOf(5, 'polynome', 'durch', 60).filter((u) => u.fn.polyF!.length === 4)) {
      const how = t.steps.find((s) => s.id === 'beruehrstellen')!.explanation.detailed
      expect(how, t.functionLatex).toMatch(t.touch![0] === 0 ? /ausklammern/ : /Polynomdivision/)
      expect(how, t.functionLatex).toMatch(/keine Nullstelle/)
    }
    const one = tasksOf(3, 'polynome', 'parallel', 100).filter((t) => t.touch!.length === 1)
    expect(one.length).toBeGreaterThan(20)
    expect(one.every((t) => t.steps.find((s) => s.id === 'paar')!.question.includes('dieser Stelle'))).toBe(true)
  })

  it('je Art und Funktion viele verschiedene Formen', () => {
    for (const level of LEVELS_MORE)
      for (const family of TANGENT_FAMILIES)
        for (const kind of KINDS) {
          if (!hasMoreKind(level, family, kind)) continue
          const forms = new Set(tasksOf(level, family, kind, 40).map((t) => t.form))
          expect(forms.size, `${level} ${family} ${kind}`).toBeGreaterThanOrEqual(20)
        }
  })
})
