import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import type { Expr } from '../expr/types.ts'
import { ratToNumber } from '../rational.ts'
import { LEVELS, blockSeed } from '../tasks/taskNumber.ts'
import type { GraphFigure } from './graph.ts'
import { LIMIT_BLOCK_IDS, type LimitTask, buildLimitTask } from './limitTasks.ts'
import { cNumber } from './series.ts'

// M13 Schritt 3b: Bilder zu den Grenzwerten passen zur Aufgabe. Jede Stützstelle liegt auf ihrer Kurve, die Kurven sind
// Zähler und Nenner der Aufgabe, der Zoom endet an der Stelle, die Höhen dort stehen im Verhältnis des Grenzwerts, die
// Tangenten haben die Steigungen der Ableitungen; beim Pol stimmen die Seiten mit Bild und Ergebnis überein.

const all: LimitTask[] = LIMIT_BLOCK_IDS.flatMap((block) => LEVELS.flatMap((level) => Array.from({ length: 40 }, (_, i) => buildLimitTask({ level, seed: blockSeed(block, i + 1) }))))
const withGraph = all.filter((t): t is LimitTask & { resultGraph: GraphFigure } => t.resultGraph !== undefined)
const at = (e: Expr, x: number) => evaluate(e, { x })
const pointOf = (t: LimitTask) => {
  if (t.check.p.kind !== 'at') throw new Error('Bild nur an einer Stelle')
  return ratToNumber(t.check.p.a)
}
const derivative = (e: Expr, x: number) => {
  const h = 1e-5
  return (at(e, x + h) - at(e, x - h)) / (2 * h)
}

describe('Grenzwerte: Bilder', () => {
  it('die Aufgaben mit Grenzwert an einer Stelle haben ein Bild (außer 1 hoch unendlich und Produkte)', () => {
    expect(withGraph.length).toBeGreaterThan(400)
    for (const t of all.filter((t) => ['factorLin', 'factorQuad', 'factorCubic', 'direct', 'conjugate', 'conjugateDen', 'paramFactor', 'hosp1', 'hosp2', 'hosp3', 'hospMix', 'hospAt', 'paramHosp', 'diffRecip', 'pole', 'poleQuad', 'poleCancel', 'expPole', 'expFrac', 'arctanPole'].includes(t.kind))) expect(t.resultGraph, `${t.kind} ${t.functionLatex}`).toBeDefined()
  })

  it('jede Stützstelle liegt auf ihrer Kurve, alles ist eine endliche Zahl', () => {
    for (const t of withGraph)
      for (const c of t.resultGraph.curves) {
        expect(c.segments.length, t.functionLatex).toBeGreaterThan(0)
        for (const seg of c.segments)
          for (const [x, y] of seg) {
            expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true)
            expect(Math.abs(at(c.expr, x) - y)).toBeLessThan(1e-9 * Math.max(1, Math.abs(y)))
          }
        for (const v of t.resultGraph.views) expect(v.x1 > v.x0 && v.y1 > v.y0, t.functionLatex).toBe(true)
      }
  })

  it('Hineinzoomen: Zähler durch Nenner ist die Aufgabe, der Zoom endet an der Stelle, die Höhen stehen im Verhältnis des Grenzwerts', () => {
    const zooms = withGraph.filter((t) => t.resultGraph.views.length > 1)
    expect(zooms.length).toBeGreaterThan(200)
    for (const t of zooms) {
      const g = t.resultGraph
      const a = pointOf(t)
      const [f, gg] = [g.curves[0].expr, g.curves[1].expr]
      for (const x of [a + 0.13, a - 0.21, a + 0.37]) {
        const want = at(t.check.expr, x)
        if (Number.isFinite(want)) expect(at(f, x) / at(gg, x), t.functionLatex).toBeCloseTo(want, 6)
      }
      // Ausschnitte werden kleiner und bleiben um a
      for (let k = 1; k < g.views.length; k++) {
        expect(g.views[k].x1 - g.views[k].x0).toBeLessThan(g.views[k - 1].x1 - g.views[k - 1].x0)
        expect((g.views[k].x0 + g.views[k].x1) / 2).toBeCloseTo(a, 9)
      }
      // Markierung der Höhen: die ersten beiden Linien, Verhältnis fast der Grenzwert
      const [mf, mg] = g.lines
      expect(mf.to[1], t.functionLatex).toBeCloseTo(at(f, mf.to[0]), 9)
      // die zweite Linie steht etwas daneben, zeigt aber die Höhe von g an derselben Stelle
      expect(mg.to[1], t.functionLatex).toBeCloseTo(at(gg, mf.to[0]), 9)
      if (t.answer.kind !== 'value') throw new Error('Zoom nur bei einer Zahl')
      const want = cNumber(t.answer.value)
      expect(Math.abs(mf.to[1] / mg.to[1] - want), t.functionLatex).toBeLessThan(0.12 * Math.max(1, Math.abs(want)))
      // Tangenten (einmal L'Hospital): Steigungen der Ableitungen an der Stelle
      const tangents = g.lines.filter((l) => l.dashed)
      for (const [i, l] of tangents.entries()) {
        const slope = (l.to[1] - l.from[1]) / (l.to[0] - l.from[0])
        expect(slope, `${t.functionLatex}: Tangente ${i}`).toBeCloseTo(derivative(i === 0 ? f : gg, a), 4)
        expect(l.from[1] - slope * (l.from[0] - a)).toBeCloseTo(0, 9)
      }
    }
  })

  it('nur einsetzen: Höhen an der Stelle stimmen, der typische Fehler zeigt die Steigungen', () => {
    const direct = withGraph.filter((t) => t.kind === 'direct')
    expect(direct.length).toBeGreaterThan(10)
    for (const t of direct) {
      const g = t.resultGraph
      const a = pointOf(t)
      for (const [i, p] of g.points.entries()) expect(p.at[1], t.functionLatex).toBeCloseTo(at(g.curves[i].expr, a), 9)
      for (const [i, l] of (g.mistake?.lines ?? []).entries()) {
        const slope = (l.to[1] - l.from[1]) / (l.to[0] - l.from[0])
        expect(slope, t.functionLatex).toBeCloseTo(derivative(g.curves[i].expr, a), 4)
      }
    }
  })

  it('Pol: Kurve ist die Aufgabe, links und rechts wie im Ergebnis, Asymptote nur bei unendlich, Lücken bei Zahlen', () => {
    const poles = withGraph.filter((t) => t.check.sides)
    expect(poles.length).toBeGreaterThan(100)
    for (const t of poles) {
      const g = t.resultGraph
      const a = pointOf(t)
      const [left, right] = t.check.sides!
      const c = g.curves[0]
      for (const x of [a - 0.7, a + 0.9]) {
        const want = at(t.check.expr, x)
        if (Number.isFinite(want)) expect(at(c.expr, x)).toBeCloseTo(want, 9)
      }
      // nächste Stützstellen links und rechts der Stelle
      const pts = c.segments.flat()
      const l = pts.filter(([x]) => x < a).sort((u, v) => v[0] - u[0])[0]
      const r = pts.filter(([x]) => x > a).sort((u, v) => u[0] - v[0])[0]
      for (const [side, p] of [
        [left, l],
        [right, r],
      ] as const) {
        if (side.kind === 'inf') expect(Math.sign(p[1]), t.functionLatex).toBe(side.sign)
        else expect(p[1], t.functionLatex).toBeCloseTo(cNumber(side.value), 1)
      }
      expect(g.lines.length > 0, t.functionLatex).toBe(left.kind === 'inf' || right.kind === 'inf')
      const finite = [left, right].filter((s) => s.kind === 'value').map((s) => (s.kind === 'value' ? cNumber(s.value) : 0))
      for (const v of finite) expect(g.points.some((p) => p.hollow && Math.abs(p.at[1] - v) < 1e-9 && p.at[0] === a), t.functionLatex).toBe(true)
    }
  })
})
