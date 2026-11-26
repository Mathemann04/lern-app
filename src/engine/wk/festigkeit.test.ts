import { describe, expect, it } from 'vitest'
import { cardById } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Calc } from '../quiz/calc.ts'
import { GENERATED_MIN } from '../quiz/numbers.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { WK_CALCS, wkCardExample } from './engine.ts'
import { wkErrorRule } from './errorRules.ts'
import { wkFigureById } from './figures.ts'
import { STRENGTH_RULES, STRENGTH_SYSTEMS, trendAlloys, trendRule, wrongStrengthsOf } from './generators/festigkeit.ts'
import { type Diagram, PHASE_SYSTEMS, type PhaseSystem, coolingEvents, diagramOf, stateAt } from './phaseDiagram.ts'
import {
  type StrengthCurve,
  type StrengthTrend,
  WRONG_STRENGTHS,
  type WrongStrength,
  strengthAt,
  strengthBands,
  strengthCurve,
  strengthShape,
  strengthSlope,
  strengthTrend,
} from './strength.ts'

// Prüfung von Schritt 3b-2: Festigkeit über der Zusammensetzung (strength.ts) mit unabhängiger Gegenprobe: Felder am unteren
// Rand durch Abtasten gegen die Eckwerte, Form der Kurve nach den Regeln der Vorlesung (Mischkristall steigt mit dem gelösten
// Anteil, zwei feste Phasen auf einer Geraden, Eutektikum darüber), jeder falsche Verlauf zeigt genau seinen Fehler, und die
// Aufgabe „Welcher Verlauf passt?“ (Bilder je Fehlerregel, zweiter Schritt gegen die Steigung der Kurve).

const COURSE = 'wk-hebelgesetz'
const bottomField = (d: Diagram, c: number) => stateAt(d, c, d.system.tMin + 0.001 * (d.system.tMax - d.system.tMin))?.field ?? null

// Punkte der Kurve in [lo, hi] liegen auf einer Geraden (bis auf Rundung)
function collinear(curve: StrengthCurve, lo: number, hi: number): boolean {
  const [a, b] = [strengthAt(curve, lo), strengthAt(curve, hi)]
  return curve.points.filter((p) => p.c >= lo && p.c <= hi).every((p) => Math.abs(p.r - (a + ((b - a) * (p.c - lo)) / (hi - lo))) < 1e-9)
}
const increasing = (curve: StrengthCurve, lo: number, hi: number) => {
  const pts = curve.points.filter((p) => p.c >= lo && p.c <= hi)
  return pts.every((p, i) => i === 0 || p.r > pts[i - 1].r)
}
const decreasing = (curve: StrengthCurve, lo: number, hi: number) => {
  const pts = curve.points.filter((p) => p.c >= lo && p.c <= hi)
  return pts.every((p, i) => i === 0 || p.r < pts[i - 1].r)
}
const cEOf = (s: PhaseSystem) => (s.type === 'eutectic' || s.type === 'eutecticSolubility' ? s.cE : null)

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN(?![A-Z0-9])|\[object|null/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

// ---------------------------------------------------------------- Kurve

describe('Festigkeit: Felder am unteren Rand', () => {
  it.each(PHASE_SYSTEMS.map((s) => [s.id, s] as const))('%s: Bänder lückenlos, Feld durch Abtasten, Grenzen wie die Eckwerte', (_id, s) => {
    const d = diagramOf(s)
    const bands = strengthBands(d)
    expect(bands[0].from).toBe(0)
    expect(bands.at(-1)!.to).toBe(100)
    bands.forEach((b, i) => {
      if (i > 0) expect(b.from).toBe(bands[i - 1].to)
      expect(b.solution).toBe(b.field.phases.length === 1)
      for (let c = b.from + 0.2; c < b.to - 0.2; c += 0.5) expect(bottomField(d, c)?.id, `${s.id} bei ${c}`).toBe(b.field.id)
    })
    // Eckwerte: Randfelder bis zur Löslichkeit unten (Solvus bei tMin), Linse ganz Mischkristall, sonst zwei Phasen
    if (s.type === 'eutecticSolubility' || s.type === 'peritectic') {
      expect(bands.map((b) => b.solution)).toEqual([true, false, true])
      expect(bands[0].to).toBeCloseTo(s.alphaMin, 0)
      expect(bands[2].from).toBeCloseTo(s.betaMin, 0)
    } else expect(bands.map((b) => b.solution)).toEqual([s.type === 'lens'])
  })
})

describe('Festigkeit: Verlauf nach den Regeln der Vorlesung', () => {
  it.each(PHASE_SYSTEMS.map((s) => [s.id, s] as const))('%s', (_id, s) => {
    const d = diagramOf(s)
    const curve = strengthCurve(d)!
    const bands = curve.bands
    const cE = cEOf(s)
    expect(strengthAt(curve, 100)).toBe(curve.points.at(-1)!.r)
    expect(strengthAt(curve, 0)).toBe(curve.points[0].r)
    // stetig an den Grenzen der Bänder
    for (const b of bands.slice(1)) expect(strengthAt(curve, b.from - 1e-4)).toBeCloseTo(strengthAt(curve, b.from + 1e-4), 2)
    for (const b of bands) {
      if (b.solution) {
        // Mischkristall: R_m steigt mit dem gelösten Anteil (links ist B gelöst, rechts A)
        if (s.type === 'lens') {
          expect(curve.peak.c, s.id).toBeGreaterThan(5)
          expect(curve.peak.c, s.id).toBeLessThan(95)
          expect(increasing(curve, 0, curve.peak.c - 0.5) && decreasing(curve, curve.peak.c + 0.5, 100), s.id).toBe(true)
          expect(strengthAt(curve, 50)).toBeGreaterThan(Math.max(strengthAt(curve, 0), strengthAt(curve, 100)))
        } else if (b.from === 0) expect(increasing(curve, 0, b.to), `${s.id}: Randfeld links`).toBe(true)
        else expect(decreasing(curve, b.from, 100), `${s.id}: Randfeld rechts`).toBe(true)
        continue
      }
      // zwei feste Phasen: Gerade zwischen den Grenzen, mit Eutektikum über der Geraden und Geraden auf beiden Seiten
      if (cE === null || cE <= b.from || cE >= b.to) {
        expect(collinear(curve, b.from, b.to), s.id).toBe(true)
        continue
      }
      const chordAtE = strengthAt(curve, b.from) + ((strengthAt(curve, b.to) - strengthAt(curve, b.from)) * (cE - b.from)) / (b.to - b.from)
      expect(strengthAt(curve, cE), s.id).toBeGreaterThan(chordAtE + 0.2)
      expect(collinear(curve, b.from, cE) && collinear(curve, cE, b.to), s.id).toBe(true)
      expect(curve.eutectic?.c).toBe(cE)
      expect(curve.peak.c, `${s.id}: das Eutektikum ist der größte Wert`).toBe(cE)
    }
  })
})

describe('Festigkeit: falsche Verläufe', () => {
  // Merkmal des Fehlers, geprüft an der Kurve selbst
  function shows(s: PhaseSystem, w: WrongStrength, curve: StrengthCurve): boolean {
    const bands = curve.bands
    const mixed = bands.find((b) => !b.solution)
    const cE = cEOf(s)
    const chordAt = (c: number) => strengthAt(curve, mixed!.from) + ((strengthAt(curve, mixed!.to) - strengthAt(curve, mixed!.from)) * (c - mixed!.from)) / (mixed!.to - mixed!.from)
    if (w === 'tal') return strengthAt(curve, cE!) < chordAt(cE!) - 0.2
    if (w === 'gerade') return collinear(curve, mixed!.from, mixed!.to)
    if (w === 'mk-sinkt') return bands.filter((b) => b.solution).every((b) => (b.from === 0 ? decreasing(curve, 0, Math.min(b.to, 20)) : increasing(curve, Math.max(b.from, 80), 100)))
    // mk-gerade: im Mischkristall auf der Geraden zwischen den reinen Metallen
    const [r0, r100] = [strengthAt(curve, 0), strengthAt(curve, 100)]
    if (w === 'mk-gerade') return curve.points.filter((p) => bands.some((b) => b.solution && p.c >= b.from && p.c <= b.to)).every((p) => Math.abs(p.r - (r0 + ((r100 - r0) * p.c) / 100)) < 1e-9)
    // wie-mk: glatter Bogen auch im Feld mit zwei Phasen, keine Gerade
    return !collinear(curve, mixed!.from, mixed!.to) && curve.eutectic === null
  }
  it('jeder falsche Verlauf zeigt genau seinen Fehler und sieht anders aus als der richtige', () => {
    const seen = new Set<WrongStrength>()
    for (const s of PHASE_SYSTEMS) {
      const d = diagramOf(s)
      const truth = strengthCurve(d)!
      for (const w of WRONG_STRENGTHS) {
        const curve = strengthCurve(d, w)
        if (!curve) continue
        seen.add(w)
        expect(shows(s, w, curve), `${s.id}: ${w}`).toBe(true)
        expect(shows(s, w, truth), `${s.id}: ${w} zeigt sich nicht schon am richtigen Verlauf`).toBe(false)
        expect(Math.max(...curve.points.map((p, i) => Math.abs(p.r - truth.points[i].r))), `${s.id}: ${w}`).toBeGreaterThan(0.05)
      }
    }
    expect([...seen].sort()).toEqual([...WRONG_STRENGTHS].sort())
  })

  it('in den Aufgaben: alle Verläufe eines Systems mit verschiedener Beschreibung, falsche nur, wo sie gelten', () => {
    for (const s of STRENGTH_SYSTEMS) {
      const d = diagramOf(s)
      const texts = [strengthShape(d), ...wrongStrengthsOf(s).map((w) => strengthShape(d, w))]
      expect(new Set(texts).size, s.id).toBe(texts.length)
      for (const w of wrongStrengthsOf(s)) expect(strengthCurve(d, w), `${s.id}: ${w}`).not.toBeNull()
    }
    expect(strengthCurve(diagramOf(STRENGTH_SYSTEMS.find((s) => s.type === 'lens')!), 'tal')).toBeNull()
  })
})

describe('Festigkeit: etwas mehr B', () => {
  it('die Begründung passt zur Steigung der Kurve und zum Feld am unteren Rand', () => {
    for (const s of STRENGTH_SYSTEMS) {
      const d = diagramOf(s)
      const curve = strengthCurve(d)!
      const alloys = trendAlloys(s)
      expect(alloys.length, s.id).toBeGreaterThanOrEqual(2)
      for (const c0 of alloys) {
        const trend = strengthTrend(d, c0)!
        const up = trend === 'mehr-geloest' || trend === 'mehr-eutektikum'
        expect(strengthSlope(curve, c0), `${s.id} bei ${c0}`).toBe(up ? 1 : -1)
        const field = bottomField(d, c0)!
        const solution = trend === 'mehr-geloest' || trend === 'weniger-geloest'
        expect(field.phases.length === 1, `${s.id} bei ${c0}`).toBe(solution)
        const cE = cEOf(s)
        if (!solution) {
          expect(trend === 'mehr-eutektikum', `${s.id} bei ${c0}`).toBe(c0 < cE!)
          // das Eutektikum entsteht dort wirklich: Die Senkrechte hat einen Haltepunkt auf der eutektischen Waagrechten
          expect(coolingEvents(d, c0).some((e) => e.kind === 'halt' && e.line === 'eutectic'), `${s.id} bei ${c0}`).toBe(true)
        } else {
          expect(trend === 'mehr-geloest', `${s.id} bei ${c0}`).toBe(c0 < 50)
          // Linse: nur nahe den reinen Metallen (die Vorlesung sagt nur, dass das Maximum dazwischen liegt)
          if (s.type === 'lens') expect(c0 <= 15 || c0 >= 85, `${s.id} bei ${c0}`).toBe(true)
        }
      }
    }
  })

  it('Fehlerregeln der falschen Begründungen', () => {
    const trends: StrengthTrend[] = ['mehr-geloest', 'weniger-geloest', 'mehr-eutektikum', 'weniger-eutektikum']
    expect(trendRule('mehr-geloest', 'weniger-geloest')).toBe('wk-hebel-rm-geloest')
    expect(trendRule('mehr-eutektikum', 'weniger-eutektikum')).toBe('wk-hebel-rm-seite')
    expect(trendRule('mehr-geloest', 'mehr-eutektikum')).toBe('wk-hebel-rm-feld')
    expect(trendRule('weniger-eutektikum', 'weniger-geloest')).toBe('wk-hebel-rm-feld')
    for (const t of trends) expect(trendRule(t, 'weicher')).toBe('wk-hebel-rm-mk-sinkt')
  })
})

// ---------------------------------------------------------------- Bild

describe('Festigkeit: Bild', () => {
  it('gültige und ungültige Ids', () => {
    for (const s of PHASE_SYSTEMS) {
      expect(wkFigureById(`wk-rm:${s.id}`)?.kind, s.id).toBe('strength')
      expect(wkFigureById(`wk-rm:${s.id},leer,nur`)?.kind, s.id).toBe('strength')
      for (const w of WRONG_STRENGTHS) expect(wkFigureById(`wk-rm:${s.id},nur,f-${w}`) !== undefined, `${s.id}: ${w}`).toBe(strengthCurve(diagramOf(s), w) !== null)
    }
    const f = wkFigureById('wk-rm:ab-rand-2')
    expect(f?.caption).toMatch(/Eutektikum bei \$c_E = 35\\,\\%\$ B liegt darüber/)
    expect(f?.caption).toMatch(/Mischkristallverfestigung/)
    expect(wkFigureById('wk-rm:ab-linse-1')?.caption).toMatch(/Maximum zwischen den reinen Metallen/)
    // die Beschreibung einer Antwort verrät nicht, ob sie richtig ist
    expect(wkFigureById('wk-rm:ab-rand-2,nur')?.caption).not.toMatch(/Eutektikum|Mischkristall/)
    for (const id of ['wk-rm:ab-rand-2,f-tal', 'wk-rm:ab-linse-1,nur,f-tal', 'wk-rm:ab-rand-2,c4', 'wk-rm:ab-rand-2,c0', 'wk-rm:ab-rand-2,leer,leer', 'wk-rm:ab-rand-2,bunt', 'wk-rm:xx', 'wk-rm:ab-rand-2,nur,f-tal,f-gerade'])
      expect(wkFigureById(id), id).toBeUndefined()
    expect(wkFigureById('wk-rm:ab-rand-2,c50')?.caption).toMatch(/50\\,\\%/)
    expect(wkFigureById('wk-zd:ab-rand-2,leer,s50')?.kind).toBe('phase')
    expect(wkFigureById('wk-zd:ab-rand-2,leer,s0')).toBeUndefined()
  })
})

// ---------------------------------------------------------------- Aufgabe

const calcsAt = (level: Level, count: number) =>
  Array.from({ length: count }, (_, i) => WK_CALCS.generatedCalc(COURSE, { level, seed: GENERATED_MIN + i * 977 })!).filter((c) => c.form.startsWith('festigkeit:'))

function checkTask(calc: Calc, level: Level) {
  const { task } = calc
  const context = `${level}-${task.ref.seed}`
  const s = STRENGTH_SYSTEMS.find((x) => x.id === calc.substance)!
  expect(s, context).toBeDefined()
  const exam = level === 3
  for (const text of [task.instruction, task.note ?? 'x', task.resultText ?? 'x']) expectRenderable(text, context)
  expect(wkFigureById(task.resultFigure!)?.kind, context).toBe('strength')
  const [curveStep, trendStep] = task.steps
  expect(task.steps.length, context).toBe(exam ? 2 : 1)
  expect(curveStep.figure, context).toBe(`wk-zd:${s.id}${exam ? ',leer' : ''}`)
  for (const step of task.steps) {
    expect(step.choices.filter((c) => c.correct).length, context).toBe(1)
    expect(step.choices.length, context).toBeGreaterThanOrEqual(3)
    expect(new Set(step.choices.map((c) => c.content)).size, context).toBe(step.choices.length)
    for (const text of [step.question, step.hint, step.explanation.detailed, step.explanation.short, ...step.choices.map((c) => c.content)]) expectRenderable(text, context)
    for (const c of step.choices.filter((x) => !x.correct)) expect(() => wkErrorRule(c.errorRuleId!), context).not.toThrow()
    expect(wkFigureById(step.figure!), `${context}: ${step.figure}`).toBeDefined()
  }
  // Schritt 1: jede Antwort ein Bild; das richtige ohne Fehler, jedes falsche mit dem Fehler seiner Regel
  for (const c of curveStep.choices) {
    const f = wkFigureById(c.figure!)
    expect(f?.kind, context).toBe('strength')
    if (f?.kind !== 'strength') continue
    expect(f.only && f.system === s.id && f.labeled === !exam, context).toBe(true)
    expect(f.wrong === null, context).toBe(c.correct)
    if (f.wrong) expect(c.errorRuleId, context).toBe(STRENGTH_RULES[f.wrong])
    expect(c.content, context).toBe(strengthShape(diagramOf(s), f.wrong ?? undefined))
  }
  if (!exam) return
  // Schritt 2: markierte Legierung, richtige Begründung gegen die Steigung der Kurve
  const c0 = Number(/s(\d+)$/.exec(trendStep.figure!)![1])
  expect(trendAlloys(s), context).toContain(c0)
  const right = trendStep.choices.find((c) => c.correct)!
  const slope = strengthSlope(strengthCurve(diagramOf(s))!, c0)
  expect(right.content.startsWith(slope > 0 ? '$R_m$ steigt' : '$R_m$ sinkt'), context).toBe(true)
  expect(task.resultFigure, context).toBe(`wk-rm:${s.id},leer,c${c0}`)
}

describe('Welcher Verlauf passt?', () => {
  it.each([2, 3] as const)('Stufe %i: Antworten, Bilder und Begründungen', (level) => {
    const calcs = calcsAt(level, 1500)
    expect(calcs.length).toBeGreaterThan(40)
    for (const calc of calcs) checkTask(calc, level)
    expect(new Set(calcs.map((c) => c.substance)).size).toBe(STRENGTH_SYSTEMS.length)
    expect(new Set(calcs.map((c) => c.form)).size).toBeGreaterThanOrEqual(level === 2 ? 9 : 16)
  })

  it('Lernkarte mit Bildern und Beispielen beider Stufen', () => {
    const card = cardById('wk-hebel-festigkeit')!
    for (const id of card.figures ?? []) expect(wkFigureById(id)?.kind).toBe('strength')
    for (const example of card.examples) {
      if (!('wk' in example)) continue
      const { course, kind, level, seed, sub } = example.wk
      const calc = wkCardExample(course, kind, level, seed, sub)
      expect(calc, `${level}: ${sub}`).not.toBeNull()
      checkTask(calc!, level)
      expect(STRENGTH_SYSTEMS.find((s) => s.id === calc!.substance)?.type).toBe(sub)
    }
  })
})
