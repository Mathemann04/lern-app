import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { CURVE_CARD_LIST } from '../explain/curveCards.ts'
import { parseRichText } from '../explain/richText.ts'
import { parseLatex } from '../parse/latex.ts'
import { type Level, LEVELS, blockSeed } from '../tasks/taskNumber.ts'
import { CURVE_ERROR_RULES } from './curveErrorRules.ts'
import { type CurveQuestion, type CurveTask, buildCurveTask } from './curveTasks.ts'
import { BRANCH_VISIBLE, END_SHARE, NARROW, type SketchMark, type SketchStage, ZOOM_FACTORS, edgeGap, sketchFigure, zoomCaption, zoomViews } from './sketch.ts'
import { asymptoteOf } from './asymptote.ts'

// Tests des Bilds „Graph entsteht mit“ (M13 Schritt 6a-3, Asymptoten seit 6b-1, Schnittpunkt mit der y-Achse seit 6b-2). Die Gegenprobe liest die angezeigte Funktion mit dem Parser ein und
// rechnet mit Kommazahlen: Stellen, Ordnungen, Wert am Kringel, Vorzeichen der Felder, Kurve und Ausschnitt. Dazu: Kein Merkmal
// erscheint vor dem Schritt, der danach fragt.

const PER_SET = 120
const SETS: readonly (readonly CurveQuestion[])[] = [
  ['luecken'],
  ['nullstellen'],
  ['vorzeichen'],
  ['luecken', 'nullstellen'],
  ['luecken', 'vorzeichen'],
  ['nullstellen', 'vorzeichen'],
  ['luecken', 'nullstellen', 'vorzeichen'],
  ['asymptoten'],
  ['luecken', 'asymptoten'],
  ['vorzeichen', 'asymptoten'],
  ['luecken', 'nullstellen', 'vorzeichen', 'asymptoten'],
  // Schritt 6b-3: Skizze (beim Ergebnis mit Asymptote)
  ['skizze'],
  ['vorzeichen', 'asymptoten', 'skizze'],
]
const setsAt = (level: Level) => SETS.filter((qs) => qs.length === 1 || level >= 3)
const tasksOf = (level: Level, qs: readonly CurveQuestion[], count = PER_SET): CurveTask[] =>
  Array.from({ length: count }, (_, i) => buildCurveTask({ level, seed: blockSeed(qs[0], i + 1) }, qs))

function parse(latex: string): Expr {
  const r = parseLatex(latex)
  if (!r.ok) throw new Error(`nicht lesbar: ${latex} (${r.message})`)
  return r.expr
}
const at = (e: Expr, x: number) => evaluate(e, { x })
const shown = (t: CurveTask) => parse(t.functionLatex.replace(/^f\(x\) = /, ''))
const INTS = Array.from({ length: 19 }, (_, i) => i - 9)
const excludedOf = (f: Expr) => INTS.filter((a) => !Number.isFinite(at(f, a)))
function orderAt(f: Expr, a: number): number {
  const [h1, h2] = [1e-2, 1e-3]
  const v1 = Math.abs(at(f, a + h1)) + Math.abs(at(f, a - h1))
  const v2 = Math.abs(at(f, a + h2)) + Math.abs(at(f, a - h2))
  return Math.round(Math.log(v1 / v2) / Math.log(h1 / h2))
}
const sides = (f: Expr, a: number, h: number) => (at(f, a + h) + at(f, a - h)) / 2
const limitAt = (f: Expr, a: number) => (4 * sides(f, a, 0.01) - sides(f, a, 0.02)) / 3
// alle Stellen der angezeigten Funktion: Pole mit Ordnung, hebbare Lücken mit Grenzwert, Nullstellen mit Ordnung
function numericMarks(f: Expr): { at: number; kind: 'pole' | 'hole' | 'zero'; order: number; value?: number }[] {
  const excluded = excludedOf(f)
  const zeros = INTS.filter((a) => !excluded.includes(a) && Math.abs(at(f, a)) < 1e-9)
  return [
    ...excluded.map((a) => (orderAt(f, a) < 0 ? { at: a, kind: 'pole' as const, order: -orderAt(f, a) } : { at: a, kind: 'hole' as const, order: 0, value: limitAt(f, a) })),
    ...zeros.map((a) => ({ at: a, kind: 'zero' as const, order: orderAt(f, a) })),
  ].sort((u, v) => u.at - v.at)
}
const markOrder = (m: SketchMark) => (m.kind === 'pole' || m.kind === 'zero' ? m.order : 0)
const SKETCH_STEPS = /^(definition|luecke-\d|wert-\d|nullstellen|stellen|vorzeichen|senkrecht|asymptote|annaeherung|achse)$/
const lineAt = (coefs: readonly number[], x: number) => coefs.reduceRight((acc, c) => acc * x + c, 0)

function texts(stage: SketchStage): string[] {
  return [stage.caption]
}
function expectTypeset(text: string) {
  for (const seg of parseRichText(text).flat()) if (seg.kind === 'math') expect(latexProblem(seg.latex, { checkUgly: false }), text).toBeNull()
}

describe.each(LEVELS)('Bild „Graph entsteht mit“, Stufe %i', (level) => {
  it.each(setsAt(level).map((qs) => [qs.join('+'), qs] as const))('%s: Merkmale erst nach dem Schritt, der danach fragt', (_name, qs) => {
    for (const t of tasksOf(level, qs)) {
      const ctx = `${t.functionLatex} (${t.steps.map((s) => s.id).join(', ')})`
      let poleOrHoleAt = new Set<number>()
      let zerosKnown = false
      let signsKnown = false
      let asyKnown = false
      let approachKnown = false
      let yKnown = false
      let valued = new Set<number>()
      // f(0) der angezeigten Funktion (Schnittpunkt mit der y-Achse, Schritt 6b-2): im Bild nur mit 0 in D_f und f(0) ≠ 0
      const f0 = at(shown(t), 0)
      const yPoint = Number.isFinite(f0) && Math.abs(f0) > 1e-9
      let before: SketchStage | null = null
      for (const step of t.steps) {
        // Bild genau bei den Schritten, die ein Merkmal klären (bei den Stellen nur, wenn eine neue dazukommt)
        const known = before ? before.marks.length : 0
        const adds =
          step.id === 'achse'
            ? yPoint
            : step.id !== 'stellen' || t.analysis.gaps.length + t.analysis.zeros.length > known || (before?.marks.some((m) => m.kind === 'excluded' || (m.kind === 'pole' && m.order === 0)) ?? false)
        expect(step.sketch !== undefined, `${ctx}: ${step.id}`).toBe(SKETCH_STEPS.test(step.id) && adds)
        if (step.id.startsWith('luecke-') || step.id === 'stellen') poleOrHoleAt = new Set([...poleOrHoleAt, ...t.analysis.gaps.filter((_, k) => step.id === 'stellen' || step.id === `luecke-${k + 1}`).map((g) => g.at)])
        if (step.id.startsWith('wert-')) valued = new Set([...valued, t.analysis.gaps[Number(step.id.slice(5)) - 1].at])
        if (step.id === 'nullstellen' || step.id === 'stellen') zerosKnown = true
        if (step.id === 'vorzeichen') signsKnown = true
        if (step.id === 'senkrecht') poleOrHoleAt = new Set([...poleOrHoleAt, ...t.analysis.gaps.filter((g) => g.kind === 'pol').map((g) => g.at)])
        if (step.id === 'asymptote') asyKnown = true
        if (step.id === 'annaeherung') approachKnown = true
        if (step.id === 'achse') yKnown = true
        const stage = step.sketch?.stage
        if (!stage) continue
        expect(stage.curve, ctx).toBe(false)
        expect(step.sketch!.mistake, ctx).toBeUndefined()
        expect(stage.signs !== null, ctx).toBe(signsKnown)
        // Asymptote erst nach ihrer Frage, die Enden der Kurve erst nach der Frage zur Annäherung (Schritt 6b-1)
        expect(stage.asymptote !== undefined, ctx).toBe(asyKnown)
        expect(stage.approach !== undefined, ctx).toBe(approachKnown)
        // Schnittpunkt mit der y-Achse erst nach seiner Frage, auf der Höhe f(0)
        expect(stage.yAxis !== undefined, ctx).toBe(yKnown && yPoint)
        if (stage.yAxis) expect(Math.abs(stage.yAxis.value - f0), ctx).toBeLessThan(1e-9 * Math.max(1, Math.abs(f0)))
        expect(step.sketch!.asy === true, ctx).toBe(qs.includes('asymptoten') || qs.includes('skizze'))
        for (const m of stage.marks) {
          if (m.kind === 'pole' || m.kind === 'hole') expect(poleOrHoleAt.has(m.at), `${ctx}: Art bei ${m.at} zu früh`).toBe(true)
          if (m.kind === 'hole' && m.value !== null) expect(valued.has(m.at), `${ctx}: Höhe bei ${m.at} zu früh`).toBe(true)
          if (m.kind === 'zero') expect(zerosKnown, ctx).toBe(true)
        }
        // was einmal im Bild ist, bleibt (Art und Höhe gehen nicht verloren)
        if (before)
          for (const m of before.marks) {
            const now = stage.marks.find((n) => n.at === m.at)
            expect(now, `${ctx}: ${m.at} verschwunden`).toBeDefined()
            if (m.kind !== 'excluded') expect(now!.kind, ctx).toBe(m.kind)
            if (m.kind === 'hole' && m.value !== null) expect(now!.kind === 'hole' && now!.value, ctx).toBe(m.value)
          }
        // Neues ist hervorgehoben; nur das Schema und „keine Nullstelle“ bringen keine neue Stelle
        if (step.id === 'asymptote') expect(stage.freshAsy, ctx).toBe('line')
        else if (step.id === 'annaeherung') expect(stage.freshAsy, ctx).toBe('ends')
        else if (step.id === 'achse') expect(stage.freshY, ctx).toBe(true)
        else if (step.id !== 'vorzeichen' && !(step.id === 'nullstellen' && t.analysis.zeros.length === 0)) expect(stage.fresh.length, ctx).toBeGreaterThan(0)
        for (const x of stage.fresh) expect(stage.marks.some((m) => m.at === x), ctx).toBe(true)
        for (const text of texts(stage)) expectTypeset(text)
        before = stage
      }
      const result = t.resultSketch!
      expect(result.stage.curve, ctx).toBe(true)
      expect(result.stage.signs !== null, ctx).toBe(qs.includes('vorzeichen'))
      // die Asymptote beim Ergebnis mit ihrer Frage oder der Skizze (Schritt 6b-3)
      expect(result.stage.asymptote !== undefined, ctx).toBe(qs.includes('asymptoten') || qs.includes('skizze'))
      expect(result.stage.yAxis !== undefined, ctx).toBe(yKnown && yPoint)
      expectTypeset(result.stage.caption)
      if (result.mistake) expectTypeset(result.mistake.caption)
    }
  })

  it.each(setsAt(level).map((qs) => [qs.join('+'), qs] as const))('%s: Stellen, Ordnungen, Kringel und Felder stimmen mit der angezeigten Funktion', (_name, qs) => {
    for (const t of tasksOf(level, qs)) {
      const f = shown(t)
      const ctx = t.functionLatex
      const truth = numericMarks(f)
      const result = t.resultSketch!.stage
      // beim Ergebnis alle Stellen mit Art, Ordnung und Wert am Kringel
      expect(result.marks.map((m) => [m.at, m.kind, markOrder(m)]), ctx).toEqual(truth.map((m) => [m.at, m.kind, m.order]))
      for (const m of result.marks)
        if (m.kind === 'hole') {
          const v = truth.find((n) => n.at === m.at)!.value!
          expect(Math.abs(m.value! - v), `${ctx}: Kringel bei ${m.at}`).toBeLessThan(1e-4 * Math.max(1, Math.abs(v)))
        }
      // Definitionsbereich: grau gestrichelt genau die Stellen ohne Wert
      const def = t.steps.find((s) => s.id === 'definition')
      if (def) expect(def.sketch!.stage.marks.filter((m) => m.kind === 'excluded').map((m) => m.at), ctx).toEqual(excludedOf(f))
      // Felder: Vorzeichen von f in der Mitte jedes Felds (außen eine Einheit daneben)
      const signs = result.signs ?? t.steps.find((s) => s.id === 'vorzeichen')?.sketch?.stage.signs ?? null
      if (signs) {
        const cuts = signs.points.map((p) => p.at)
        const mids = [cuts[0] - 1, ...cuts.slice(1).map((c, k) => (cuts[k] + c) / 2), cuts.at(-1)! + 1]
        expect(mids.map((x) => Math.sign(at(f, x))), ctx).toEqual(signs.signs)
      }
    }
  })

  it.each(setsAt(level).map((qs) => [qs.join('+'), qs] as const))('%s: Kurve auf f, jeder Ast zu sehen, an Polen über den Rand', (_name, qs) => {
    let withHidden = 0
    const tasks = tasksOf(level, qs, 60)
    for (const t of tasks) {
      const f = shown(t)
      const ctx = t.functionLatex
      const fig = sketchFigure(t.fn, qs.includes('asymptoten'))
      const { x0, x1, y0, y1 } = fig.view
      expect(y0, ctx).toBe(-y1)
      const marks = t.resultSketch!.stage.marks
      // alle Stellen und die y-Achse im Bild, mit Rand; Kringel deutlich im Bild
      for (const m of marks) {
        expect(m.at - x0, ctx).toBeGreaterThanOrEqual(1.5)
        expect(x1 - m.at, ctx).toBeGreaterThanOrEqual(1.5)
        if (m.kind === 'hole') expect(Math.abs(m.value!), ctx).toBeLessThanOrEqual(y1 / 1.3)
      }
      expect(x0 < 0 && x1 > 0, ctx).toBe(true)
      // Stützstellen auf f; kein Stück über einen Pol hinweg
      const poles = marks.filter((m) => m.kind === 'pole').map((m) => m.at)
      expect(fig.poles, ctx).toEqual(poles)
      for (const seg of fig.curve) {
        for (const [x, y] of seg) {
          const v = at(f, x)
          if (Number.isFinite(v)) expect(Math.abs(v - y), `${ctx} bei ${x}`).toBeLessThanOrEqual(1e-7 * Math.max(1, Math.abs(v)))
        }
        const [a, b] = [seg[0][0], seg.at(-1)![0]]
        expect(poles.some((p) => a < p && p < b), ctx).toBe(false)
      }
      // je Ast: zu sehen, oder als ganz darüber bzw. darunter gemeldet (dann wirklich nirgends im Bild)
      const cuts = [x0, ...poles, x1]
      for (let k = 0; k + 1 < cuts.length; k++) {
        const [a, b] = [cuts[k], cuts[k + 1]]
        const pts = fig.curve.flat().filter(([x]) => x > a && x < b)
        const visible = pts.filter(([, y]) => Math.abs(y) <= y1)
        const hidden = fig.hidden.find((h) => h.from === a && h.to === b)
        const grid = Array.from({ length: 200 }, (_, i) => a + ((b - a) * (i + 0.5)) / 200)
        const share = grid.filter((x) => Math.abs(at(f, x)) <= y1).length / grid.length
        if (hidden) {
          // nur schmale Äste dürfen ganz außerhalb liegen
          withHidden++
          expect(b - a, ctx).toBeLessThan(NARROW * (x1 - x0))
          expect(visible.length, ctx).toBe(0)
          for (const x of grid) expect(Math.sign(at(f, x)) * hidden.side, ctx).toBe(1)
          expect(share, ctx).toBe(0)
        } else {
          expect(visible.length, `${ctx}: Ast ${a}..${b}`).toBeGreaterThan(0)
          // ein breiter Ast mindestens auf einem guten Teil seiner Breite
          if (b - a >= NARROW * (x1 - x0)) expect(share, `${ctx}: Ast ${a}..${b}`).toBeGreaterThanOrEqual(BRANCH_VISIBLE * 0.75)
        }
      }
      // am Pol läuft die Kurve über den Rand: Das Stück mit dem polnächsten sichtbaren Punkt endet zum Pol hin außerhalb des Bildes
      for (const p of poles)
        for (const side of [-1, 1]) {
          // nur der Ast direkt neben dem Pol (ein ganz verdeckter Ast hat keinen sichtbaren Punkt)
          const k = cuts.indexOf(p)
          const [a, b] = side > 0 ? [p, cuts[k + 1]] : [cuts[k - 1], p]
          const seg = fig.curve
            .filter((s) => s.every(([x]) => x > a && x < b) && s.some(([, y]) => Math.abs(y) <= y1))
            .sort((u, v) => Math.min(...u.map(([x]) => Math.abs(x - p))) - Math.min(...v.map(([x]) => Math.abs(x - p))))[0]
          if (!seg) continue
          const end = side > 0 ? seg[0] : seg.at(-1)!
          expect(Math.abs(end[1]), `${ctx}: Pol ${p}`).toBeGreaterThan(y1)
        }
    }
    // mit Asymptote (6b-1): Sie ist f für große x nah, an beiden Rändern im Bild, und in den Enden liegt die Kurve auf der Seite der
    // Annäherung und ist dort zu sehen
    for (const t of tasks) {
      if (!qs.includes('asymptoten')) break
      const f = shown(t)
      const ctx = t.functionLatex
      const fig = sketchFigure(t.fn, true)
      const { x0, x1, y1 } = fig.view
      const coefs = t.resultSketch!.stage.asymptote!.coefs
      for (const X of [1e4, -1e4]) expect(Math.abs(at(f, X) - lineAt(coefs, X)), ctx).toBeLessThan(0.05)
      expect(Math.abs(lineAt(coefs, x0)), ctx).toBeLessThan(y1)
      expect(Math.abs(lineAt(coefs, x1)), ctx).toBeLessThan(y1)
      const approach = t.steps.find((s) => s.id === 'annaeherung')!.sketch!.stage.approach!
      const w = x1 - x0
      for (const [side, from, to] of [[approach.left, x0, x0 + END_SHARE * w], [approach.right, x1 - END_SHARE * w, x1]] as const) {
        const pts = fig.curve.flat().filter(([x]) => x >= from && x <= to)
        expect(pts.some(([, y]) => Math.abs(y) <= y1), `${ctx}: Ende ${from}..${to} zu sehen`).toBe(true)
        for (const [x, y] of pts) expect(Math.sign(y - lineAt(coefs, x)), `${ctx}: Seite bei ${x}`).toBe(side)
      }
    }
    // Äste ganz außerhalb des Bildes sind die Ausnahme (über alle Aufgaben etwa 8 %)
    expect(withHidden, `${level} ${qs.join('+')}`).toBeLessThanOrEqual(tasks.length * 0.25)
  })

  it.each(setsAt(level).map((qs) => [qs.join('+'), qs] as const))('%s: typischer Fehler im Bild', (_name, qs) => {
    for (const t of tasksOf(level, qs, 80)) {
      const f = shown(t)
      const ctx = t.functionLatex
      const mistake = t.resultSketch!.mistake
      const truth = numericMarks(f)
      const oddPole = truth.some((m) => m.kind === 'pole' && m.order % 2 === 1)
      const hole = truth.find((m) => m.kind === 'hole')
      const asyStep = t.steps.find((s) => s.id === 'asymptote')
      const asyLine = asyStep?.sketch?.stage.asymptote
      if (asyLine && asyLine.coefs.length === 2 && asyLine.coefs[0] !== 0) {
        // schräge Asymptote nur aus den Leittermen: gleiche Steigung, aber f kommt dieser Geraden nicht nahe
        expect(mistake?.kind, ctx).toBe('lead-only')
        if (mistake?.kind !== 'lead-only') continue
        expect(mistake.wrong.coefs, ctx).toEqual([0, asyLine.coefs[1]])
        for (const X of [1e4, -1e4]) expect(Math.abs(at(f, X) - lineAt(mistake.wrong.coefs, X)), ctx).toBeGreaterThan(Math.abs(asyLine.coefs[0]) / 2)
        expect(CURVE_ERROR_RULES.some((r) => r.id === mistake.rule), ctx).toBe(true)
      } else if (qs.includes('vorzeichen') && oddPole) {
        expect(mistake?.kind, ctx).toBe('pole-forgotten')
        if (mistake?.kind !== 'pole-forgotten') continue
        expect(CURVE_ERROR_RULES.some((r) => r.id === mistake.rule), ctx).toBe(true)
        // der rechteste Pol ungerader Ordnung fehlt im falschen Schema, sonst ist es dasselbe
        const pole = truth.filter((m) => m.kind === 'pole' && m.order % 2 === 1).at(-1)!
        expect(mistake.at, ctx).toBe(pole.at)
        const right = t.resultSketch!.stage.signs!
        expect(mistake.wrong.points.map((p) => p.at), ctx).toEqual(right.points.map((p) => p.at).filter((a) => a !== pole.at))
        // rot sind genau die Felder links vom Pol, und dort liegt die Kurve auf der anderen Seite
        const cuts = right.points.map((p) => p.at)
        right.signs.forEach((s, k) => {
          const x = k === 0 ? cuts[0] - 0.5 : k === cuts.length ? cuts.at(-1)! + 0.5 : (cuts[k - 1] + cuts[k]) / 2
          const wrongSign = mistake.wrong.signs[mistake.wrong.points.filter((p) => p.at < x).length]
          expect(wrongSign !== s, `${ctx}: Feld ${k}`).toBe(x < pole.at)
          if (wrongSign !== s) expect(Math.sign(at(f, x)), ctx).toBe(-wrongSign)
        })
      } else if (hole) {
        expect(mistake?.kind, ctx).toBe('hole-as-pole')
        expect(mistake?.kind === 'hole-as-pole' ? mistake.at : null, ctx).toBe(hole.at)
        expect(CURVE_ERROR_RULES.some((r) => r.id === mistake?.rule), ctx).toBe(true)
        // dort bleibt f beschränkt (kein Pol)
        expect(Math.abs(at(f, hole.at + 1e-4)), ctx).toBeLessThan(1e3 * Math.max(1, Math.abs(hole.value!)))
      } else expect(mistake, ctx).toBeUndefined()
    }
  })
})

// Herauszoomen (Schritt 6b-3): Der Ausschnitt wird viermal und sechzehnmal so breit um dieselbe Mitte, die Asymptote bleibt im Bild,
// und am rechten Rand liegt die Kurve immer näher an ihr, auf derselben Seite (gerechnet an der angezeigten Funktion)
describe.each(LEVELS)('Herauszoomen, Stufe %i', (level) => {
  it.each(setsAt(level).filter((qs) => qs.includes('asymptoten') || qs.includes('skizze')).map((qs) => [qs.join('+'), qs] as const))('%s', (_name, qs) => {
    for (const t of tasksOf(level, qs, 120)) {
      const ctx = `${t.functionLatex} (${t.ref.seed})`
      expect(t.resultSketch?.asy, ctx).toBe(true)
      const views = zoomViews(t.fn)
      expect(views[0], ctx).toEqual(sketchFigure(t.fn, true).view)
      const w = views[0].x1 - views[0].x0
      const mid = (views[0].x0 + views[0].x1) / 2
      views.forEach((v, k) => {
        expect(v.x1 - v.x0, ctx).toBeCloseTo(w * ZOOM_FACTORS[k], 6)
        expect((v.x0 + v.x1) / 2, ctx).toBeCloseTo(mid, 6)
        expect(v.y0, ctx).toBe(-v.y1)
      })
      const f = shown(t)
      const asy = asymptoteOf(t.fn)!
      const line = (x: number) => asy.h.reduceRight((acc, c) => acc * x + Number(c.n) / Number(c.d), 0)
      const gaps = views.map((v) => {
        // die Asymptote an beiden Rändern im Bild
        expect(Math.abs(line(v.x0)), ctx).toBeLessThanOrEqual(v.y1)
        expect(Math.abs(line(v.x1)), ctx).toBeLessThanOrEqual(v.y1)
        const d = at(f, v.x1) - line(v.x1)
        expect(Math.abs(edgeGap(t.fn, v) - d), ctx).toBeLessThan(1e-9 * Math.max(1, Math.abs(d)))
        return d
      })
      // auf derselben Seite; ganz außen näher als im ersten Ausschnitt, sonst sagt der Satz das nicht
      for (let k = 1; k < gaps.length; k++) expect(Math.sign(gaps[k]), ctx).toBe(Math.sign(gaps[0]))
      const caption = zoomCaption(t.fn)
      expectTypeset(caption)
      expect(caption, ctx).toContain(gaps[0] > 0 ? 'über' : 'unter')
      expect(caption.includes('waren es noch'), ctx).toBe(Math.abs(gaps.at(-1)!) < Math.abs(gaps[0]))
      expect(Math.abs(gaps.at(-1)!), ctx).toBeLessThan(Math.abs(gaps[1]))
    }
  })
})

describe('Bild „Graph entsteht mit“ auf den Lernkarten', () => {
  it('jedes Beispiel der Karten hat das Bild mit Kurve', () => {
    for (const card of CURVE_CARD_LIST)
      for (const ex of card.examples ?? []) {
        if (!('unt' in ex)) continue
        const { questions, level, seed } = ex.unt
        const t = buildCurveTask({ level, seed: blockSeed(questions[0], seed) }, questions)
        expect(t.resultSketch?.stage.curve, card.id).toBe(true)
        expect(sketchFigure(t.fn, questions.includes('asymptoten')).curve.length, card.id).toBeGreaterThan(0)
      }
  })
})
