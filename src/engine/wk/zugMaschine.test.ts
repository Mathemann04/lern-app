import { describe, expect, it } from 'vitest'
import type { GuidedStep } from '../guided/types.ts'
import { createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { WK_CALCS } from './engine.ts'
import { wkErrorRule } from './errorRules.ts'
import { type MachineFigure, wkFigureById } from './figures.ts'
import { CONFUSABLE, MACHINE_RULES, ZUG_MACHINE_GENERATORS, labelParts, machineMixup } from './generators/zugMaschine.ts'
import {
  BREAK_AT,
  MACHINE_CLAUSES,
  MACHINE_JOBS,
  MACHINE_NAMES,
  MACHINE_PARTS,
  MACHINE_VIEW,
  MARK_RADIUS,
  MIN_MARK_GAP,
  type MachinePart,
  NECK_AT,
  SCREEN_SPEC,
  TRAVEL,
  distanceToPoly,
  inPoly,
  machineLayout,
  numberOrder,
} from './machine.ts'
import { tensilePoint } from './tensile.ts'

// Prüfung von „Maschine und Ablauf“ (M5 Schritt 4a-2c): Bild der Zugprüfmaschine (jedes Teil im Bild, Nummern frei und
// auseinander, Strich von der Nummer zu ihrem Teil, Reihenfolge der Nummern verrät nichts), Ablauf auf Knopfdruck (Traverse und
// Probe passen zusammen, Einschnürung und Bruch zur Kurve auf dem Bildschirm) und die Aufgaben (Nummer im Bild = Teil der
// Zeile bzw. der richtigen Antwort, typische Fehler passend zur Verwechslung).

const layout = machineLayout()
const COURSE = 'wk-zugversuch'
const generator = ZUG_MACHINE_GENERATORS[0]
const figureOf = (id: string) => wkFigureById(id) as MachineFigure

describe('Zugprüfmaschine: Bild', () => {
  it('jedes Teil hat Namen, Umrisse im Bild und (außer der Probe) eine Aufgabe', () => {
    for (const p of MACHINE_PARTS) {
      expect(MACHINE_NAMES[p], p).toBeTruthy()
      if (p !== 'probe') expect(MACHINE_JOBS[p] && MACHINE_CLAUSES[p], p).toBeTruthy()
      for (const poly of layout.parts[p].polys)
        for (const q of poly) {
          expect(q.x, p).toBeGreaterThanOrEqual(0)
          expect(q.x, p).toBeLessThanOrEqual(MACHINE_VIEW.width)
          expect(q.y, p).toBeGreaterThanOrEqual(10)
          expect(q.y, p).toBeLessThanOrEqual(292)
        }
    }
  })

  it('Nummern liegen ganz im Bild, mindestens MIN_MARK_GAP auseinander, und ihr Strich endet am eigenen Teil', () => {
    for (const p of MACHINE_PARTS) {
      const { mark, anchor, polys } = layout.parts[p]
      expect(mark.x - MARK_RADIUS, p).toBeGreaterThanOrEqual(0)
      expect(mark.x + MARK_RADIUS, p).toBeLessThanOrEqual(MACHINE_VIEW.width)
      expect(Math.min(...polys.map((poly) => (inPoly(anchor, poly) ? 0 : distanceToPoly(anchor, poly)))), `${p}: Ende des Strichs`).toBeLessThanOrEqual(1)
      for (const q of MACHINE_PARTS) if (q !== p) expect(Math.hypot(mark.x - layout.parts[q].mark.x, mark.y - layout.parts[q].mark.y), `${p}/${q}`).toBeGreaterThanOrEqual(MIN_MARK_GAP)
    }
  })

  it('Nummer und Strich liegen auf keinem fremden Teil (nur der Motor sitzt im Sockel des Rahmens)', () => {
    for (const p of MACHINE_PARTS) {
      const { mark, anchor } = layout.parts[p]
      for (let t = 0; t <= 0.9; t += 0.05) {
        const pt = { x: mark.x + (anchor.x - mark.x) * t, y: mark.y + (anchor.y - mark.y) * t }
        for (const q of MACHINE_PARTS) {
          if (q === p || (p === 'motor' && q === 'rahmen')) continue
          for (const poly of layout.parts[q].polys) expect(inPoly(pt, poly), `${p} auf ${q}`).toBe(false)
        }
      }
    }
  })

  it('Nummern laufen von oben nach unten, auf gleicher Höhe von links nach rechts', () => {
    const order = numberOrder(MACHINE_PARTS)
    for (let i = 1; i < order.length; i++) {
      const [a, b] = [layout.parts[order[i - 1]].mark, layout.parts[order[i]].mark]
      expect(a.y <= b.y + 12, `${order[i - 1]} vor ${order[i]}`).toBe(true)
      if (Math.abs(a.y - b.y) <= 12) expect(a.x).toBeLessThan(b.x)
    }
  })

  it('Ids: gültige Zusätze ergeben ein Bild, ungültige keins', () => {
    expect(figureOf('wk-zpm').numbered).toEqual(numberOrder(MACHINE_PARTS))
    expect(figureOf('wk-zpm').labeled).toBe(true)
    expect(figureOf('wk-zpm:n-kraftmesszelle.extensometer').numbered).toEqual(['kraftmesszelle', 'extensometer'])
    expect(figureOf('wk-zpm:n-kraftmesszelle.extensometer,namen').labeled).toBe(true)
    expect(figureOf('wk-zpm:h-motor').highlight).toBe('motor')
    expect(figureOf('wk-zpm:ablauf').animated).toBe(true)
    for (const bad of ['wk-zpm:n-extensometer.kraftmesszelle', 'wk-zpm:n-motor.motor', 'wk-zpm:n-tisch', 'wk-zpm:h-motor,namen', 'wk-zpm:ablauf,n-motor', 'wk-zpm:h-motor,ablauf', 'wk-zpm:x'])
      expect(wkFigureById(bad), bad).toBeUndefined()
    // Unterschrift und Vorlesetext verraten bei Nummern und Hervorhebung nicht, welches Teil welches ist
    for (const id of ['wk-zpm:n-fahrtraverse.kraftmesszelle.extensometer.untere-traverse', 'wk-zpm:h-extensometer']) {
      const f = figureOf(id)
      expect(`${f.caption} ${f.description}`, id).not.toMatch(new RegExp(`\\d (${Object.values(MACHINE_NAMES).join('|')})`))
      expect(`${f.caption} ${f.description}`, id).not.toMatch(/hervorgehoben (ist|sind) (der|die|das) [A-Z]/)
    }
  })
})

describe('Zugprüfmaschine: Ablauf auf Knopfdruck', () => {
  const shaftTop = (p: number) => Math.min(...machineLayout(p).parts.probe.polys.flatMap((poly) => poly.filter((q) => q.x > 124 && q.x < 132).map((q) => q.y)))
  it('die Traverse hebt sich gleichmäßig, die Probe wird um denselben Weg länger, die obere Schneide wandert mit', () => {
    let last = -1
    for (let p = 0; p < BREAK_AT; p += 0.05) {
      const l = machineLayout(p)
      expect(l.lift).toBeGreaterThan(last)
      last = l.lift
      expect(l.broken).toBe(false)
      expect(shaftTop(0) - shaftTop(p)).toBeCloseTo(l.lift, 6)
      expect(l.clips[1] - l.clips[0]).toBeGreaterThanOrEqual(machineLayout(0).clips[1] - machineLayout(0).clips[0])
      expect(l.parts.fahrtraverse.polys[0][0].y).toBeCloseTo(72 - l.lift, 6)
    }
    expect(machineLayout(1).lift).toBeCloseTo(TRAVEL, 6)
  })

  it('Einschnürung erst nach dem Maximum der Kurve, Bruch in zwei Stücke mit Spalt', () => {
    expect(machineLayout(NECK_AT - 0.01).neck).toBe(0)
    expect(machineLayout((NECK_AT + BREAK_AT) / 2).neck).toBeGreaterThan(0)
    const broken = machineLayout(1)
    expect(broken.broken).toBe(true)
    expect(broken.parts.probe.polys).toHaveLength(2)
    const [upper, lower] = broken.parts.probe.polys
    expect(Math.min(...lower.map((q) => q.y)) - Math.max(...upper.map((q) => q.y))).toBeGreaterThan(2)
  })

  it('der Bildschirm zeichnet die Kurve mit: am Anfang nichts, an der Einschnürung bis zum Maximum, am Ende bis zum Bruch', () => {
    expect(machineLayout(0).screen.length).toBeLessThanOrEqual(1)
    const rm = tensilePoint(SCREEN_SPEC, 'Rm')!
    const atNeck = machineLayout(NECK_AT).screen
    expect(Math.max(...atNeck.map((c) => c.eps))).toBeLessThanOrEqual(rm.eps + 1e-9)
    const end = machineLayout(1).screen
    expect(Math.max(...end.map((c) => c.eps))).toBeCloseTo(tensilePoint(SCREEN_SPEC, 'bruch')!.eps, 6)
  })
})

// ---------------------------------------------------------------- Aufgaben

const tasksAt = (level: Level, n: number) =>
  Array.from({ length: n }, (_, s) => generator.generate(level, createRng(`maschine-test:${level}:${s}`), { level, seed: 10000 + s })).filter((c) => c !== null)

function checkLabel(step: GuidedStep, level: Level) {
  const fig = figureOf(step.figure!)
  const rows = step.match!.rows
  expect(rows.map((r) => r.answer)).toEqual(fig.numbered)
  expect(rows.length).toBe(level === 1 ? 4 : level === 2 ? 6 : 8)
  rows.forEach((r, i) => expect(r.spot).toBe(String(i + 1)))
  const parts = rows.map((r) => r.answer as MachinePart)
  if (level > 1) expect(parts).not.toContain('probe')
  expect(CONFUSABLE.filter(([a, b]) => parts.includes(a) && parts.includes(b)).length).toBeGreaterThanOrEqual(level === 1 ? 1 : 2)
  if (level === 3) for (const p of ['fahrtraverse', 'untere-traverse', 'kraftmesszelle', 'extensometer'] as const) expect(parts).toContain(p)
  expect(new Set(step.match!.targets.map((t) => t.id))).toEqual(new Set(parts))
  for (const r of rows) {
    expect(r.traps.map((t) => t.target).sort()).toEqual(parts.filter((p) => p !== r.answer).sort())
    for (const t of r.traps) expect(t.errorRuleId).toBe(machineMixup(r.answer as MachinePart, t.target as MachinePart))
  }
}

describe('Zugprüfmaschine: Aufgaben', () => {
  it.each([1, 2, 3] as const)('Stufe %i: jede Aufgabe passt zu ihrem Bild', (level) => {
    const kinds = new Set<string>()
    for (const calc of tasksAt(level, 150)) {
      const step = calc.task.steps[0]
      expect(wkFigureById(calc.task.resultFigure!), calc.form).toBeDefined()
      if (step.match) {
        kinds.add('beschriften')
        checkLabel(step, level)
        expect(figureOf(calc.task.resultFigure!).numbered).toEqual(figureOf(step.figure!).numbered)
        continue
      }
      if (step.id === 'tippen') {
        kinds.add('tippen')
        const fig = figureOf(step.figure!)
        const right = step.choices.find((c) => c.correct)!
        const asked = fig.numbered[Number(right.spot) - 1]
        expect(step.question).toContain(MACHINE_CLAUSES[asked]!)
        expect(step.choices.map((c) => c.spot)).toEqual(fig.numbered.map((_, i) => String(i + 1)))
        for (const c of step.choices.filter((x) => !x.correct)) expect(c.errorRuleId).toBe(machineMixup(asked, fig.numbered[Number(c.spot) - 1]))
        const partners = CONFUSABLE.flatMap(([a, b]) => (a === asked ? [b] : b === asked ? [a] : [])).filter((p) => level === 2 || p !== 'steuerung')
        if (partners.length > 0) expect(partners.some((p) => fig.numbered.includes(p)), asked).toBe(true)
        continue
      }
      kinds.add('teil')
      expect(level).toBe(3)
      const fig = figureOf(step.figure!)
      const asked = fig.highlight!
      const [nameStep, jobStep] = calc.task.steps
      expect(nameStep.choices.find((c) => c.correct)!.content).toBe(MACHINE_NAMES[asked])
      expect(jobStep.choices.find((c) => c.correct)!.content).toBe(MACHINE_JOBS[asked])
      for (const s of [nameStep, jobStep]) {
        expect(new Set(s.choices.map((c) => c.content)).size).toBe(s.choices.length)
        expect(s.choices.length).toBe(4)
      }
    }
    expect([...kinds].sort()).toEqual(level === 3 ? ['beschriften', 'teil'] : ['beschriften', 'tippen'])
  })

  it('jede Teilmenge der Grundlagen enthält ein Paar, das man leicht verwechselt', () => {
    const rng = createRng('teile')
    for (let i = 0; i < 300; i++) {
      const parts = labelParts(1, rng)
      expect(new Set(parts).size).toBe(4)
      expect(parts.includes('fahrtraverse') && parts.includes('untere-traverse') || (parts.includes('kraftmesszelle') && parts.includes('extensometer'))).toBe(true)
    }
  })

  it('Verwechslungen: symmetrisch, jeder Fehler hat einen Text und kommt in einer Aufgabe vor', () => {
    for (const a of MACHINE_PARTS) for (const b of MACHINE_PARTS) if (a !== b) expect(machineMixup(a, b)).toBe(machineMixup(b, a))
    for (const rule of MACHINE_RULES) {
      expect(wkErrorRule(rule).course).toBe(COURSE)
      const ref = { level: 3 as Level, seed: 10000 }
      const calc = generator.generate(3, createRng(`fokus:${rule}`), ref, rule)
      expect(calc, rule).not.toBeNull()
      expect(calc!.task.steps.some((s) => s.match?.rows.some((r) => r.traps.some((t) => t.errorRuleId === rule)) || s.choices.some((c) => c.errorRuleId === rule)), rule).toBe(true)
    }
  })

  it('kommt im Thema in jeder Stufe vor', () => {
    for (const level of [1, 2, 3] as const) expect(WK_CALCS.generatorsOf(COURSE, level).map((g) => g.kind)).toContain('zv-maschine')
  })
})
