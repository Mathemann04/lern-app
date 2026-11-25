import { describe, expect, it } from 'vitest'
import { cardById } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Calc } from '../quiz/calc.ts'
import { GENERATED_MIN } from '../quiz/numbers.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { coolingCurve } from './coolingCurve.ts'
import { WK_CALCS } from './engine.ts'
import { wkFigureById } from './figures.ts'
import { bildCases, structureRule } from './generators/gefuegeBild.ts'
import { EUTECTIC_SYSTEMS } from './generators/hebel.ts'
import { type Diagram, PHASE_SYSTEMS, type PhaseSystem, diagramOf, phaseSystemById, stateAt, temperatureStep } from './phaseDiagram.ts'
import {
  DOT_MAX,
  LAYOUT_COUNT,
  type Structure,
  WRONG_STRUCTURES,
  type WrongStructure,
  coolingStages,
  grainLayout,
  insideDistance,
  layerScales,
  mixtureGrains,
  polygonArea,
  precipitateDots,
  scaled,
  structureAt,
  structureText,
  wrongStructure,
} from './structure.ts'

// Prüfung von Schritt 3b-1: Gefüge im Kreis (structure.ts) mit unabhängiger Gegenprobe (Enden der Konode durch Abtasten der
// Waagrechten, Gefügeanteile aus den Eckwerten des Systems), Flächen im Bild gleich den Anteilen, Gefügekreise an der
// Abkühlkurve, und die Aufgabe „Welches Gefügebild passt?“ (jede Antwort ein Bild, das falsche Bild genau der Fehler seiner
// Regel).

const COURSE = 'wk-hebelgesetz'
const DRAWABLE = PHASE_SYSTEMS.filter((s) => s.type !== 'immiscible')

// Ende der Konode durch Abtasten: so weit nach links bzw. rechts, wie das Feld reicht (Schritt 0,01 %)
function scanEnd(d: Diagram, c0: number, t: number, dir: -1 | 1): number {
  const id = stateAt(d, c0, t)!.field.id
  let c = c0
  while (c + dir * 0.01 > 0 && c + dir * 0.01 < 100 && stateAt(d, c + dir * 0.01, t)?.field.id === id) c += dir * 0.01
  return c + dir * 0.005
}
const leverScan = (d: Diagram, c0: number, t: number) => {
  const [l, r] = [scanEnd(d, c0, t, -1), scanEnd(d, c0, t, 1)]
  return { left: (r - c0) / (r - l), right: (c0 - l) / (r - l) }
}

const gridOf = (s: PhaseSystem) => {
  const out: number[] = []
  for (let t = s.tMin + temperatureStep(s) / 4; t < s.tMax; t += temperatureStep(s) / 4) out.push(t)
  return out
}

describe('Gefüge: Körner im Kreis', () => {
  it('die Körner teilen den Kreis lückenlos, jedes enthält seinen Keim, verkleinerte Schichten bleiben im Korn', () => {
    for (let v = 0; v < LAYOUT_COUNT; v++) {
      const layout = grainLayout(v)
      expect(layout.area).toBeCloseTo(Math.PI, 1)
      expect(layout.grains.reduce((sum, g) => sum + g.area, 0)).toBeCloseTo(layout.area, 9)
      for (const g of layout.grains) {
        expect(insideDistance(g.seed, g.poly)).toBeGreaterThan(0.05)
        for (const k of [0.3, 0.7, 0.95]) {
          expect(polygonArea(scaled(g, k))).toBeCloseTo(k * k * g.area, 9)
          for (const p of scaled(g, k)) expect(insideDistance(p, g.poly)).toBeGreaterThanOrEqual(-1e-9)
        }
      }
    }
  })

  it('Kristallgemisch: die gewählten Körner kommen dem Anteil nahe', () => {
    for (let v = 0; v < LAYOUT_COUNT; v++)
      for (const share of [0.2, 0.35, 0.5, 0.7]) {
        const layout = grainLayout(v)
        const pick = mixtureGrains(layout, share)
        const area = layout.grains.reduce((sum, g, i) => sum + (pick[i] ? g.area : 0), 0)
        expect(Math.abs(area / layout.area - share), `${v}/${share}`).toBeLessThan(0.08)
      }
  })
})

// Fläche im Bild je Schicht und der Ausscheidungen gleich den Anteilen
function expectAreas(st: Structure, context: string) {
  const sum = st.layers.reduce((a, l) => a + l.share, 0)
  if (!st.mixture) expect(sum, context).toBeCloseTo(1, 9)
  for (const l of st.layers) expect(l.share, context).toBeGreaterThanOrEqual(0)
  // die Beschreibung nennt jede Schicht und die Ausscheidungen
  expect((structureText(st).match(/etwa \d+ %/g) ?? []).length, context).toBe(st.mixture ? 2 : st.layers.length === 1 ? (st.precipitates ? 1 : 0) : st.layers.length + (st.precipitates ? 1 : 0))
  for (let v = 0; v < LAYOUT_COUNT; v++) {
    const layout = grainLayout(v)
    const scales = layerScales(st)
    let inner = 0
    for (const [j, l] of st.layers.entries()) {
      const area = layout.grains.reduce((a, g) => a + polygonArea(scaled(g, scales[j])), 0) - inner
      expect(area / layout.area, `${context}: Schicht ${j}`).toBeCloseTo(l.share, 6)
      inner += area
    }
    const dots = precipitateDots(layout, st)
    if (!st.precipitates) {
      expect(dots, context).toHaveLength(0)
      continue
    }
    expect(dots.length, context).toBeGreaterThanOrEqual(12)
    expect(dots[0].r, `${context}: Radius`).toBeLessThanOrEqual(DOT_MAX)
    expect((dots.length * Math.PI * dots[0].r ** 2) / layout.area, context).toBeCloseTo(st.precipitates.share, 9)
    const host = st.precipitates.layer
    for (const dot of dots) {
      const g = layout.grains[dot.grain]
      expect(insideDistance(dot.at, scaled(g, scales[host])), context).toBeGreaterThanOrEqual(dot.r)
      if (host > 0) expect(-insideDistance(dot.at, scaled(g, scales[host - 1])), context).toBeGreaterThanOrEqual(dot.r)
    }
  }
}

describe('Gefüge: Anteile aus dem Diagramm', () => {
  it.each(DRAWABLE.map((s) => [s.id, s] as const))('%s: jede Legierung bei jeder Temperatur, Gegenprobe durch Abtasten', (_id, s) => {
    const d = diagramOf(s)
    for (let c0 = 5; c0 <= 95; c0 += 5) {
      for (const t of gridOf(s)) {
        const st = structureAt(d, c0, t)
        const point = stateAt(d, c0, t)
        if (!point) {
          expect(st).toBeNull()
          continue
        }
        const context = `${s.id} ${c0} % bei ${t}`
        expect(st, context).not.toBeNull()
        expectAreas(st!, context)
        const melt = point.phases.find((p) => p.phase.id === 'S')
        expect(st!.layers.some((l) => l.fill.kind === 'melt'), context).toBe(melt !== undefined)
        if (point.phases.length !== 2 || Math.min(c0 - scanEnd(d, c0, t, -1), scanEnd(d, c0, t, 1) - c0) < 0.5) continue
        const scan = leverScan(d, c0, t)
        if (melt) {
          // Kristalle in der Schmelze: Anteil wie der Hebel aus den abgetasteten Enden
          const solidLeft = point.phases[0].phase.id !== 'S'
          expect(st!.layers[0].share, context).toBeCloseTo(solidLeft ? scan.left : scan.right, 2)
        } else if (st!.layers.length === 1 && st!.layers[0].fill.kind === 'eutectic') {
          // genau eutektisch: nur Eutektikum
          expect(s.type === 'eutectic' || s.type === 'eutecticSolubility' ? s.cE : null, context).toBe(c0)
        } else if (st!.layers.some((l) => l.fill.kind === 'eutectic') && (s.type === 'eutectic' || s.type === 'eutecticSolubility')) {
          // Primärkristalle und Eutektikum aus den Eckwerten
          const [lo, hi] = s.type === 'eutectic' ? [0, 100] : [s.alphaMax, s.betaMax]
          const primary = c0 < s.cE ? (s.cE - c0) / (s.cE - lo) : (c0 - s.cE) / (hi - s.cE)
          expect(st!.layers[0].share, context).toBeCloseTo(primary, 9)
          const e = st!.layers[1].fill
          expect(e.kind === 'eutectic' && e.ratio, context).toBeCloseTo((s.cE - lo) / (hi - lo), 9)
          expect(st!.layers[0].fill.kind === 'phase' && st!.layers[0].fill.phase.id, context).toBe(c0 < s.cE ? point.phases[0].phase.id : point.phases[1].phase.id)
          if (s.type === 'eutectic') expect(st!.precipitates, context).toBeNull()
          else {
            // Ausscheidung in den Primärkristallen: Hebel bei T für die Zusammensetzung an der Grenze bei T_E
            const cP = c0 < s.cE ? lo : hi
            const sec = leverScan(d, cP, t)
            const share = primary * (c0 < s.cE ? sec.right : sec.left)
            if (share > 0.01) expect(st!.precipitates?.share, context).toBeCloseTo(share, 2)
          }
        } else if (st!.precipitates && st!.layers.length === 1) {
          // Mischkristall mit Ausscheidungen: Anteil wie der Hebel
          const left = point.phases[0].phase.id === st!.precipitates.phase.id
          expect(st!.precipitates.share, context).toBeCloseTo(left ? scan.left : scan.right, 2)
        } else if (s.type === 'peritectic' && t < s.tP) {
          // Kern α wie direkt unter T_P (wächst im Festen nicht), zusammen mit den Ausscheidungen so viel α wie der Hebel bei T
          const kept = st!.layers.length === 2 ? st!.layers[0].share : 0
          const below = leverScan(d, c0, s.tP - 0.5).left
          if (st!.layers.length === 2) expect(kept, context).toBeCloseTo(below, 2)
          const pr = st!.precipitates
          const total = kept + (pr ? (pr.phase.id === 'alpha' ? pr.share : -pr.share) : 0)
          expect(total, context).toBeCloseTo(scan.left, pr ? 2 : 1)
        }
      }
    }
  })

  it('unmischbare Stoffe haben kein Gefügebild', () => {
    const s = PHASE_SYSTEMS.find((x) => x.type === 'immiscible')!
    expect(structureAt(diagramOf(s), 30, (s.tMin + s.tMax) / 2)).toBeNull()
  })
})

describe('Gefüge: Kreise an der Abkühlkurve', () => {
  it.each(DRAWABLE.map((s) => [s.id, s] as const))('%s: ein Kreis je Abschnitt, Schmelze nur über dem Ende der Erstarrung', (_id, s) => {
    const d = diagramOf(s)
    for (let c0 = 5; c0 <= 95; c0 += 5) {
      const stages = coolingStages(d, c0)
      const curve = coolingCurve(d, c0)
      expect(stages, `${s.id} ${c0}`).not.toBeNull()
      expect(stages!.length).toBe(curve.pieces.length)
      const lastMelt = curve.pieces.findLastIndex((p) => p.kind === 'halt' || p.field.phases.some((x) => x.id === 'S'))
      for (const [i, stage] of stages!.entries()) {
        const context = `${s.id} ${c0} %, Kreis ${i + 1}`
        expectAreas(stage.structure, context)
        expect(stage.structure.layers.some((l) => l.fill.kind === 'melt'), context).toBe(i <= lastMelt)
        if (stage.halt) {
          // mitten im Haltepunkt: halb umgesetzt
          const melt = stage.structure.layers.at(-1)!
          const before = stage.structure.layers.at(-2)!
          expect(melt.fill.kind, context).toBe('melt')
          if (before.fill.kind === 'eutectic') expect(before.share, context).toBeCloseTo(melt.share, 9)
        }
      }
      // gültige Bilder mit Kreisen: Liste und Kreise passen zu den Stufen
      const figure = wkFigureById(`wk-ak:${s.id},c${c0},gefuege`)
      if (figure?.kind === 'cooling') {
        expect(figure.stages!.map((x) => x.text)).toEqual(stages!.map((x) => structureText(x.structure)))
        expect(figure.description).toContain('Gefüge: 1 nur Schmelze')
      }
    }
  })

  it('mit Nummern zum Antippen gibt es keine Gefügekreise', () => {
    expect(wkFigureById('wk-ak:ab-rand-1,c40,gefuege')).toBeDefined()
    expect(wkFigureById('wk-ak:ab-rand-1,c40,nummern,gefuege')).toBeUndefined()
    expect(wkFigureById('wk-ak:ab-unmischbar-1,c40,gefuege')).toBeUndefined()
  })
})

describe('Gefüge: falsche Bilder', () => {
  it('jedes falsche Gefüge sieht anders aus als das richtige und kommt vor', () => {
    const seen = new Set<string>()
    for (const s of EUTECTIC_SYSTEMS) {
      const d = diagramOf(s)
      for (let c0 = 5; c0 <= 95; c0 += 5)
        for (const t of gridOf(s)) {
          const truth = structureAt(d, c0, t)
          if (!truth) continue
          for (const kind of WRONG_STRUCTURES) {
            const st = wrongStructure(d, c0, t, kind)
            if (!st) continue
            seen.add(kind)
            expect(structureText(st), `${s.id} ${c0} ${t} ${kind}`).not.toBe(structureText(truth))
            if (!st.mixture) expect(st.layers.reduce((a, l) => a + l.share, 0)).toBeCloseTo(1, 9)
          }
        }
    }
    expect([...seen].sort()).toEqual([...WRONG_STRUCTURES].sort())
  })

  it('jedes falsche Gefüge ist genau sein Fehler (Inhalt gegen das richtige Gefüge und die Eckwerte)', () => {
    const phaseIds = (st: Structure) => st.layers.map((l) => (l.fill.kind === 'phase' ? l.fill.phase.id : l.fill.kind))
    const other: Record<string, string> = { alpha: 'beta', beta: 'alpha', A: 'B', B: 'A' }
    for (const s of EUTECTIC_SYSTEMS) {
      if (s.type !== 'eutectic' && s.type !== 'eutecticSolubility') continue
      const d = diagramOf(s)
      for (let c0 = 5; c0 <= 95; c0 += 5)
        for (const t of gridOf(s)) {
          const truth = structureAt(d, c0, t)
          if (!truth) continue
          const shares = truth.layers.map((l) => l.share)
          for (const kind of WRONG_STRUCTURES) {
            const st = wrongStructure(d, c0, t, kind)
            if (!st) continue
            const context = `${s.id} ${c0} % bei ${t}: ${kind}`
            if (kind === 'seite') {
              expect(phaseIds(st), context).toEqual(phaseIds(truth).map((id) => other[id] ?? id))
              expect(st.layers.map((l) => l.share), context).toEqual(shares)
            } else if (kind === 'anteile') {
              expect(st.layers.map((l) => l.share), context).toEqual([...shares].reverse())
              expect(phaseIds(st), context).toEqual(phaseIds(truth))
            } else if (kind === 'koerner') {
              const point = stateAt(d, c0, t)!
              expect(st.mixture!.shares[0], context).toBeCloseTo(point.phases[0].w, 9)
              expect(phaseIds(truth), context).toContain('eutectic')
            } else if (kind === 'schmelze') {
              expect(phaseIds(st), context).toEqual([...phaseIds(truth).slice(0, -1), 'melt'])
              expect(phaseIds(truth).at(-1), context).toBe('eutectic')
            } else if (kind === 'ohne') {
              expect(truth.precipitates!.share, context).toBeGreaterThanOrEqual(0.03)
              expect(st.precipitates, context).toBeNull()
              expect(st.layers, context).toEqual(truth.layers)
            } else if (kind === 'teilchen') {
              expect(s.type, context).toBe('eutectic')
              expect(st.precipitates!.share, context).toBeCloseTo(0.1 * shares[0], 9)
            } else if (kind === 'eutektikum') {
              expect(phaseIds(truth)[1], context).toBe('melt')
              expect(phaseIds(st), context).toEqual(['eutectic', 'melt'])
              expect(st.layers.map((l) => l.share), context).toEqual(shares)
            } else if (kind === 'randfeld') {
              // Gefügehebel bis zur Achse, obwohl die Waagrechte die Legierung nicht erreicht
              expect(s.type === 'eutecticSolubility' && (c0 <= s.alphaMax || c0 >= s.betaMax), context).toBe(true)
              const w = c0 < s.cE ? (s.cE - c0) / s.cE : (c0 - s.cE) / (100 - s.cE)
              expect(st.layers[0].share, context).toBeCloseTo(w, 9)
              expect(phaseIds(st)[1], context).toBe('eutectic')
            } else if (kind === 'fest') {
              expect(phaseIds(st), context).toEqual([phaseIds(truth)[0]])
              expect(phaseIds(truth)[1], context).toBe('melt')
            }
          }
        }
    }
  })

  it('Katalogbeispiel „Eutektikum als einzelne Körner“: A-Körner und B-Körner mit den Phasenanteilen', () => {
    // ab-eutektisch-1: c_E = 60 % B, fest unlöslich; Legierung 30 % B bei 100 °C: 70 % A und 30 % B als Phasen
    const d = diagramOf(phaseSystemById('ab-eutektisch-1')!)
    const st = wrongStructure(d, 30, 100, 'koerner')!
    expect(st.mixture!.phases.map((p) => p.id)).toEqual(['A', 'B'])
    expect(st.mixture!.shares[0]).toBeCloseTo(0.7, 9)
    expect(structureText(structureAt(d, 30, 100)!)).toBe('primäre A-Kristalle (etwa 50 %), dazu Eutektikum (etwa 50 %)')
  })
})

// ---------------------------------------------------------------- Aufgabe

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN(?![A-Z0-9])|\[object|null/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const calcsAt = (level: Level, count: number) =>
  Array.from({ length: count }, (_, i) => WK_CALCS.generatedCalc(COURSE, { level, seed: GENERATED_MIN + i * 977 })!).filter((c) => c.form.startsWith('gefuegebild:'))

function checkTask(calc: Calc, level: Level) {
  const { task } = calc
  const context0 = String(task.ref.seed)
  expect(wkFigureById(task.resultFigure!), `${context0}: Ergebnis`).toBeDefined()
  for (const text of [task.instruction, task.note!, task.resultText!]) expectRenderable(text, context0)
  expect(latexProblem(task.functionLatex!, { checkUgly: false })).toBeNull()
  expect(task.steps.map((s) => s.id)).toEqual(level === 3 ? ['schmelze', 'fest'] : [expect.stringMatching(/^(schmelze|fest)$/)])
  const rand = calc.form.includes(':rand-')
  for (const step of task.steps) {
    const context = `${context0}/${step.id}`
    // Punkt im Diagramm der Frage
    const point = /^wk-zd:([\w-]+),(?:leer,)?p(\d+)@([\d.]+)$/.exec(step.figure!)
    expect(point, context).not.toBeNull()
    expect(step.figure!.includes(',leer,'), context).toBe(level === 3)
    const [, sys, c0, t] = point!
    const d = diagramOf(phaseSystemById(sys)!)
    expect(step.choices.filter((c) => c.correct)).toHaveLength(1)
    expect(step.choices.length).toBeGreaterThanOrEqual(3)
    expect(new Set(step.choices.map((c) => c.figure)).size, context).toBe(step.choices.length)
    for (const c of step.choices) {
      const f = wkFigureById(c.figure!)
      expect(f?.kind, context).toBe('structure')
      expect(c.figure!.startsWith(`wk-gf:${sys},c${c0}@${t}`), context).toBe(true)
      expectRenderable(c.content, context)
      if (f?.kind !== 'structure') continue
      expect(structureText(f.structure), context).toBe(c.content)
      const wrong = /,f-(\w+)/.exec(c.figure!)?.[1]
      if (c.correct) {
        expect(wrong, context).toBeUndefined()
        expect(c.content).toBe(structureText(structureAt(d, Number(c0), Number(t))!))
      } else {
        // Regel passend zur Lage: im Randfeld andere Texte (kein Eutektikum, die Senkrechte schneidet die Solvus)
        expect(c.errorRuleId, context).toBe(structureRule(wrong as WrongStructure, rand))
        expect(c.whyWrong, context).toBeDefined()
        expect(c.errorRuleId, context).not.toBe(rand ? 'wk-hebel-eutektikum-zuerst' : 'wk-hebel-weg-ausscheidung')
        if (rand) expect(c.errorRuleId, context).not.toBe('wk-hebel-gf-sekundaer')
      }
    }
    // Zahl in der Erklärung wie im Bild der richtigen Antwort
    const right = wkFigureById(step.choices.find((c) => c.correct)!.figure!)
    if (right?.kind === 'structure' && right.structure.layers.length === 2) {
      const percent = Math.round(100 * right.structure.layers[0].share)
      expect(step.explanation.detailed, context).toMatch(new RegExp(`(\\\\approx|=) ${percent}\\\\,\\\\%`))
    }
    // Schmelze bzw. fest wie der Punkt
    const melt = stateAt(d, Number(c0), Number(t))!.phases.some((p) => p.phase.id === 'S')
    expect(melt, context).toBe(step.id === 'schmelze')
    for (const text of [step.question, step.hint, step.explanation.detailed, step.explanation.short]) expectRenderable(text, context)
    for (const card of step.cards) expect(cardById(card), card).toBeDefined()
  }
}

describe('Gefügebild wählen', () => {
  it.each([2, 3] as const)('Stufe %i: Antworten sind Gefügebilder, das richtige aus der Engine, die falschen je Fehlerregel', (level) => {
    const calcs = calcsAt(level, 900)
    expect(calcs.length).toBeGreaterThan(20)
    for (const calc of calcs) checkTask(calc, level)
    // Vertiefung nur fest unlöslich, Klausurniveau auch Randlöslichkeit und Randfeld
    const kinds = new Set(calcs.map((c) => phaseSystemById(c.substance!)!.type))
    expect([...kinds].sort()).toEqual(level === 2 ? ['eutectic'] : ['eutectic', 'eutecticSolubility'])
    if (level === 3) expect(calcs.some((c) => c.form.includes(':rand-'))).toBe(true)
  })

  it('jedes eutektische System hat Lagen für beide Fragen', () => {
    for (const s of EUTECTIC_SYSTEMS) expect(bildCases(s).length, s.id).toBeGreaterThan(2)
  })
})
