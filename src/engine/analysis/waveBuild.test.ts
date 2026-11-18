import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import type { Expr } from '../expr/types.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { parseRichText } from '../explain/richText.ts'
import { parseLatex } from '../parse/latex.ts'
import { LEVELS, type Level, blockSeed } from '../tasks/taskNumber.ts'
import { type BuildStage, type GraphBuild, type GraphFigure, buildParamsAt, buildSegments } from './graph.ts'
import { type WaveTask, buildWaveTask, pvNum } from './waveTasks.ts'

// Bild „Kurve aufbauen“ (M13 Schritt 5b-3). Gegenprobe unabhängig von der Rechnung der Engine: Jede Stufe wird aus ihrem LaTeX
// gelesen und mit A · g(ω(x + s)) + b verglichen (hier selbst gerechnet), die letzte Stufe ist die Funktion der Aufgabe, jede
// Stufe ändert genau einen Wert in der Reihenfolge der Vorlesung, Wörter und Zahlen der Sätze passen zur Kurve, Hilfslinien
// liegen auf der Kurve, der Ausschnitt fasst jede Stufe, der typische Fehler ist A · g(ω(x + φ)) + b und deutlich anders.

const PER_LEVEL = 200
const cache = new Map<Level, WaveTask[]>()
function oscTasks(level: Level): WaveTask[] {
  let list = cache.get(level)
  if (!list) {
    list = Array.from({ length: PER_LEVEL }, (_, i) => buildWaveTask({ level, seed: blockSeed('ablesen', i + 1) })).filter((t) => t.kind === 'cos' || t.kind === 'sin')
    cache.set(level, list)
  }
  return list
}

type Params = { A: number; omega: number; shift: number; b: number }
const trig = (kind: string) => (kind === 'cos' ? Math.cos : Math.sin)
const own = (kind: string, p: Params, x: number) => p.A * trig(kind)(p.omega * (x + p.shift)) + p.b
const at = (e: Expr, x: number) => evaluate(e, { x })
const close = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))
const expr = (latex: string): Expr => {
  const p = parseLatex(latex.replace(/\\tfrac/g, '\\frac'))
  if (!p.ok) throw new Error(`nicht lesbar: ${latex}`)
  return p.expr
}
const num = (latex: string) => evaluate(expr(latex), {})
const formulas = (text: string) =>
  parseRichText(text)
    .flat()
    .filter((s) => s.kind === 'math')
    .map((s) => (s as { latex: string }).latex)
const xsOf = (v: { x0: number; x1: number }, n = 80) => Array.from({ length: n + 1 }, (_, i) => v.x0 + ((v.x1 - v.x0) * i) / n)
const sameCurve = (e: Expr, f: (x: number) => number, xs: readonly number[]) => xs.every((x) => close(at(e, x), f(x), 1e-9))

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\+ -|- -/)
  for (const latex of formulas(text)) expect(latexProblem(latex, { checkUgly: false }), `${context}: ${latex}`).toBeNull()
}

// „$y = a = b$“ am Ende eines Satzes: jede Seite gelesen
const sidesOfY = (text: string) => {
  const f = formulas(text).at(-1)!
  expect(f.startsWith('y = '), f).toBe(true)
  return f.slice(4).split(' = ').map(expr)
}

const stagesOf = (t: WaveTask): readonly BuildStage[] => t.resultGraph.build?.stages ?? []
const ORDER = ['start', 'amplitude', 'period', 'shift', 'lift']

describe('Kurve aufbauen', () => {
  it('es gibt einen Aufbau genau dann, wenn f nicht schon cos x bzw. sin x ist; er beginnt dort und endet bei f', () => {
    for (const level of LEVELS) {
      for (const t of oscTasks(level)) {
        const d = t.data as Extract<WaveTask['data'], { kind: 'cos' | 'sin' }>
        const name = `${t.ref.level}-${t.ref.seed} ${t.resultLatex}`
        const trivial = pvNum(d.A) === 1 && pvNum(d.omega) === 1 && pvNum(d.phi) === 0 && pvNum(d.b) === 0
        const build = t.resultGraph.build
        expect(build === undefined, name).toBe(trivial)
        if (!build) continue
        expect(build.base, name).toBe(t.kind)
        const xs = xsOf(build.view)
        const first = build.stages[0]
        expect(first.id).toBe('start')
        expect(sameCurve(expr(first.latex), (x) => trig(t.kind)(x), xs), `${name}: Start`).toBe(true)
        const last = build.stages.at(-1)!
        // die letzte Stufe ist die Kurve der Aufgabe (gelesen aus ihrem Ergebnis)
        expect(sameCurve(expr(last.latex), (x) => at(t.curve, x), xs), `${name}: Ende`).toBe(true)
        expect(sameCurve(t.curve, (x) => own(t.kind, last.params, x), xs), `${name}: Werte am Ende`).toBe(true)
      }
    }
  })

  it('jede Stufe ist die Formel ihres LaTeX, ändert genau einen Wert und kommt in der Reihenfolge A, ω, φ/ω, b', () => {
    for (const level of LEVELS) {
      for (const t of oscTasks(level)) {
        const stages = stagesOf(t)
        if (stages.length === 0) continue
        const d = t.data as Extract<WaveTask['data'], { kind: 'cos' | 'sin' }>
        const name = `${t.ref.level}-${t.ref.seed} ${t.resultLatex}`
        const xs = xsOf(t.resultGraph.build!.view)
        const ids = stages.map((s) => s.id)
        expect(ids.map((id) => ORDER.indexOf(id)), name).toEqual([...ids.map((id) => ORDER.indexOf(id))].sort((a, b) => a - b))
        expect(new Set(ids).size, name).toBe(ids.length)
        // fehlt eine Stufe, ändert sie nichts
        const expected = { amplitude: pvNum(d.A) !== 1, period: pvNum(d.omega) !== 1, shift: pvNum(d.shift) !== 0, lift: pvNum(d.b) !== 0 }
        for (const [id, needed] of Object.entries(expected)) expect(ids.includes(id as BuildStage['id']), `${name}: ${id}`).toBe(needed)
        const key = { amplitude: 'A', period: 'omega', shift: 'shift', lift: 'b' } as const
        for (let i = 0; i < stages.length; i++) {
          const s = stages[i]
          expect(sameCurve(expr(s.latex), (x) => own(t.kind, s.params, x), xs), `${name}: ${s.id} ${s.latex}`).toBe(true)
          if (i === 0) continue
          const [u, v] = [stages[i - 1].params, s.params]
          const changed = (['A', 'omega', 'shift', 'b'] as const).filter((k) => u[k] !== v[k])
          expect(changed, `${name}: ${s.id}`).toEqual([key[s.id as keyof typeof key]])
        }
        // Werte der Stufen: A, ω, s = φ/ω, b der Aufgabe
        const last = stages.at(-1)!.params
        expect(close(last.A, pvNum(d.A)) && close(last.omega, pvNum(d.omega)) && close(last.shift, pvNum(d.phi) / pvNum(d.omega)) && close(last.b, pvNum(d.b)), name).toBe(true)
      }
    }
  })

  it('Sätze: Richtung und Zahlen passen zur Kurve, die Formel am Ende ist die Stufe', () => {
    let shifted = 0
    for (const level of LEVELS) {
      for (const t of oscTasks(level)) {
        const stages = stagesOf(t)
        if (stages.length === 0) continue
        const name = `${t.ref.level}-${t.ref.seed} ${t.resultLatex}`
        const xs = xsOf(t.resultGraph.build!.view)
        for (const s of stages) {
          const ctx = `${name}: ${s.id} ${s.title} ${s.text}`
          expectRenderable(s.title, ctx)
          expectRenderable(s.text, ctx)
          for (const side of sidesOfY(s.text)) expect(sameCurve(side, (x) => own(t.kind, s.params, x), xs), ctx).toBe(true)
          const values = formulas(s.text).slice(0, -1)
          const p = s.params
          if (s.id === 'start') expect(values.map(num), ctx).toEqual([1, 2 * Math.PI])
          if (s.id === 'amplitude') {
            expect(s.title, ctx).toContain(p.A > 1 ? 'strecken' : 'stauchen')
            expect(s.title, ctx).toContain('$y$-Richtung')
            expect(close(num(values[0]), p.A), ctx).toBe(true)
          }
          if (s.id === 'period') {
            expect(s.title, ctx).toContain(p.omega > 1 ? 'stauchen' : 'strecken')
            expect(s.title, ctx).toContain('$x$-Richtung')
            // Faktor 1/ω in x-Richtung, Periode 2π/ω
            expect(close(num(values[0]), 1 / p.omega), ctx).toBe(true)
            expect(close(num(values[1]), (2 * Math.PI) / p.omega), ctx).toBe(true)
          }
          if (s.id === 'shift') {
            shifted++
            expect(s.title, ctx).toContain(p.shift > 0 ? 'links' : 'rechts')
            expect(close(num(values[0]), Math.abs(p.shift)), ctx).toBe(true)
            expect(values[1].startsWith('\\frac{\\varphi}{\\omega} = '), ctx).toBe(true)
            expect(close(num(values[1].split(' = ')[1]), p.shift), ctx).toBe(true)
            // Hochpunkt (cos) bzw. steigender Durchgang (sin) von x = 0 nach x = −s gewandert
            const f = (x: number) => own(t.kind, p, x)
            const h = 1e-3 / p.omega
            if (t.kind === 'cos') expect(close(f(-p.shift), p.A) && f(-p.shift - h) < p.A && f(-p.shift + h) < p.A, ctx).toBe(true)
            else expect(Math.abs(f(-p.shift)) < 1e-9 && f(-p.shift - h) < 0 && f(-p.shift + h) > 0, ctx).toBe(true)
          }
          if (s.id === 'lift') {
            expect(s.title, ctx).toContain(p.b > 0 ? 'oben' : 'unten')
            expect(close(num(values[0]), Math.abs(p.b)), ctx).toBe(true)
            expect(close(num(values[1].replace('b = ', '')), p.b), ctx).toBe(true)
          }
        }
      }
    }
    expect(shifted).toBeGreaterThan(400)
  })

  it('Hilfslinien liegen auf der Kurve ihrer Stufe und im Bild', () => {
    const seen = { amplitude: 0, period: 0, shift: 0, lift: 0 }
    for (const level of LEVELS) {
      for (const t of oscTasks(level)) {
        const build = t.resultGraph.build
        if (!build) continue
        const v = build.view
        const name = `${t.ref.level}-${t.ref.seed} ${t.resultLatex}`
        for (const s of build.stages) {
          const p = s.params
          const f = (x: number) => own(t.kind, p, x)
          const inside = (x: number, y: number) => x >= v.x0 - 1e-9 && x <= v.x1 + 1e-9 && y >= v.y0 - 1e-9 && y <= v.y1 + 1e-9
          for (const l of s.lines) for (const q of [l.from, l.to]) expect(inside(q[0], q[1]), `${name}: ${s.id}`).toBe(true)
          for (const q of s.points) expect(inside(q.at[0], q.at[1]) && close(f(q.at[0]), q.at[1]), `${name}: ${s.id} Punkt`).toBe(true)
          if (s.id === 'start') expect(s.lines).toEqual([])
          if (s.id === 'amplitude' && s.lines.length > 0) {
            seen.amplitude++
            const [l] = s.lines
            expect(l.label).toBe('A')
            expect(l.from[0] === l.to[0] && l.from[1] === 0 && close(Math.abs(l.to[1]), p.A) && close(f(l.to[0]), l.to[1]), name).toBe(true)
          }
          if (s.id === 'period' && s.lines.length > 0) {
            seen.period++
            const [l] = s.lines
            expect(l.label).toBe('T')
            expect(close(l.to[0] - l.from[0], (2 * Math.PI) / p.omega) && l.from[1] === l.to[1] && close(Math.abs(l.from[1]), p.A), name).toBe(true)
            expect(close(f(l.from[0]), l.from[1]) && close(f(l.to[0]), l.to[1]), name).toBe(true)
          }
          if (s.id === 'shift') {
            seen.shift++
            const [l] = s.lines
            const y = t.kind === 'cos' ? p.A : 0
            expect(l.from, name).toEqual([0, y])
            expect(close(l.to[0], -p.shift) && l.to[1] === y, name).toBe(true)
            // vorher lag derselbe Punkt bei x = 0
            const before = build.stages[build.stages.findIndex((x) => x.id === 'shift') - 1].params
            expect(close(own(t.kind, before, 0), y), name).toBe(true)
          }
          if (s.id === 'lift') {
            seen.lift++
            expect(s.lines.map((l) => [l.from[1], l.to[1], l.dashed, l.label]), name).toEqual([[p.b, p.b, true, 'b']])
          }
        }
      }
    }
    // fast immer passt die Amplitude und eine ganze Periode ins Bild
    const all = LEVELS.flatMap((l) => oscTasks(l).map(stagesOf))
    const count = (id: string) => all.filter((st) => st.some((s) => s.id === id)).length
    expect(seen.amplitude).toBeGreaterThan(count('amplitude') * 0.9)
    expect(seen.period).toBeGreaterThan(count('period') * 0.9)
    expect(seen.shift).toBe(count('shift'))
    expect(seen.lift).toBe(count('lift'))
  })

  it('Ausschnitt: dieselbe x-Richtung, jede Stufe ganz im Bild, Gitter gleichmäßig', () => {
    for (const level of LEVELS) {
      for (const t of oscTasks(level)) {
        const build = t.resultGraph.build
        if (!build) continue
        const name = `${t.ref.level}-${t.ref.seed} ${t.resultLatex}`
        const rv = t.resultGraph.views[0]
        const v = build.view
        expect([v.x0, v.x1], name).toEqual([rv.x0, rv.x1])
        expect(v.y0 <= rv.y0 + 1e-9 && v.y1 >= rv.y1 - 1e-9 && v.y0 < 0 && v.y1 > 0, name).toBe(true)
        const xs = xsOf(v, 600)
        for (const s of build.stages) {
          const ys = xs.map((x) => own(t.kind, s.params, x))
          expect(Math.min(...ys) > v.y0 && Math.max(...ys) < v.y1, `${name}: ${s.id}`).toBe(true)
        }
        expect(build.ticks.x, name).toEqual(t.resultGraph.ticks!.x)
        const ty = build.ticks.y
        const step = ty[1].at - ty[0].at
        for (let i = 1; i < ty.length; i++) expect(close(ty[i].at - ty[i - 1].at, step), name).toBe(true)
        expect(ty[0].at - step < v.y0 && ty.at(-1)!.at + step > v.y1, `${name}: Gitter über die ganze Höhe`).toBe(true)
        for (const k of ty) if (k.latex) expect(close(num(k.latex), k.at), `${name}: ${k.latex}`).toBe(true)
        // die Zahlen an der y-Achse stehen weit genug auseinander (220 px hoch)
        const labelled = ty.filter((k) => k.latex).map((k) => k.at)
        for (let i = 1; i < labelled.length; i++) expect(((labelled[i] - labelled[i - 1]) / (v.y1 - v.y0)) * 220, name).toBeGreaterThanOrEqual(22)
      }
    }
  })

  it('beim Abspielen: an den Stufen genau ihre Kurve, dazwischen wandert nur ein Wert', () => {
    const t = LEVELS.flatMap(oscTasks).filter((x) => stagesOf(x).length === 5).slice(0, 40)
    expect(t.length).toBe(40)
    for (const task of t) {
      const build = task.resultGraph.build as GraphBuild
      build.stages.forEach((s, k) => {
        for (const [x, y] of buildSegments(build, k)[0]) expect(close(y, own(task.kind, s.params, x)), task.resultLatex).toBe(true)
      })
      for (let k = 0; k < build.stages.length - 1; k++) {
        const [u, w] = [build.stages[k].params, build.stages[k + 1].params]
        const m = buildParamsAt(build, k + 0.5)
        expect(close(m.A, (u.A + w.A) / 2) && close(m.shift, (u.shift + w.shift) / 2) && close(m.b, (u.b + w.b) / 2), task.resultLatex).toBe(true)
        expect(close(m.omega, Math.sqrt(u.omega * w.omega)), task.resultLatex).toBe(true)
      }
      // außerhalb bleibt es bei der ersten bzw. letzten Stufe
      expect(buildParamsAt(build, -1)).toEqual(build.stages[0].params)
      expect(buildParamsAt(build, 99)).toEqual(build.stages.at(-1)!.params)
    }
  })

  it('typischer Fehler: um φ statt um φ/ω verschoben, rot und deutlich anders als f', () => {
    let shown = 0
    let hidden = 0
    for (const level of LEVELS) {
      for (const t of oscTasks(level)) {
        const d = t.data as Extract<WaveTask['data'], { kind: 'cos' | 'sin' }>
        const g: GraphFigure = t.resultGraph
        const name = `${t.ref.level}-${t.ref.seed} ${t.resultLatex}`
        const [A, w, phi, b] = [pvNum(d.A), pvNum(d.omega), pvNum(d.phi), pvNum(d.b)]
        const wrong = (x: number) => own(t.kind, { A, omega: w, shift: phi, b }, x)
        const xs = xsOf(g.views[0], 600)
        // größter Unterschied zur richtigen Kurve über das ganze Bild (unabhängig von der Regel der Engine gerechnet)
        const gap = Math.max(...xs.map((x) => Math.abs(wrong(x) - at(t.curve, x))))
        const m = g.mistake
        if (!m) {
          hidden++
          // ohne Fehler-Knopf: kein Phasenwinkel, ω = 1 oder die rote Kurve sähe fast gleich aus (unter einem Achtel Periode)
          if (phi !== 0 && w !== 1) expect(gap, name).toBeLessThan(2 * A * Math.sin(Math.PI / 8) + 1e-9)
          continue
        }
        shown++
        expect(phi !== 0 && w !== 1, name).toBe(true)
        expect(gap, name).toBeGreaterThan(2 * A * Math.sin(Math.PI / 8) * 0.95)
        const [curve] = m.curves!
        expect(curve.color).toBe('bad')
        expect(sameCurve(curve.expr, wrong, xs), name).toBe(true)
        for (const [x, y] of curve.segments.flat()) expect(close(y, wrong(x)), name).toBe(true)
        // Satz: „um |φ| statt um |φ/ω| nach links/rechts“, die rote Gleichung in beiden Schreibweisen, dann die richtige
        expectRenderable(m.caption, name)
        const fs = formulas(m.caption)
        expect(close(num(fs[0]), Math.abs(phi)) && close(num(fs[1]), Math.abs(phi / w)), `${name}: ${m.caption}`).toBe(true)
        expect(m.caption, name).toContain(phi > 0 ? 'nach links' : 'nach rechts')
        const red = fs.find((f) => f.startsWith('y = '))!
        for (const side of red.slice(4).split(' = ')) expect(sameCurve(expr(side), wrong, xs), `${name}: ${red}`).toBe(true)
        const right = fs.filter((f) => f.startsWith('y = ')).at(-1)!
        expect(sameCurve(expr(right.slice(4)), (x) => at(t.curve, x), xs), `${name}: ${right}`).toBe(true)
        // rote Strecke: von x = 0 bis zum Hochpunkt bzw. steigenden Durchgang der roten Kurve bei x = −φ
        for (const q of m.points) expect(close(q.at[0], -phi) && close(wrong(q.at[0]), q.at[1]), name).toBe(true)
        for (const l of m.lines) {
          expect(l.from[0] === 0 && close(l.to[0], -phi) && l.from[1] === l.to[1] && l.label === '\\varphi', name).toBe(true)
          expect(close(l.from[1], t.kind === 'cos' ? b + A : b), name).toBe(true)
        }
      }
    }
    // in vielen Aufgaben zu sehen, aber nicht in allen (φ = 0, ω = 1)
    expect(shown).toBeGreaterThan(250)
    expect(hidden).toBeGreaterThan(100)
  })

  it('Arkustangens und Exponentialfunktion haben keinen Aufbau', () => {
    for (const level of [3, 4, 5] as const) {
      for (let i = 1; i <= PER_LEVEL; i++) {
        const t = buildWaveTask({ level, seed: blockSeed('ablesen', i) })
        if (t.kind === 'arctan' || t.kind === 'exp') expect(t.resultGraph.build, t.resultLatex).toBeUndefined()
      }
    }
  })
})
