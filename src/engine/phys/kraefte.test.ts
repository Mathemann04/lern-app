import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { findError } from '../errorCatalog.ts'
import type { GuidedStep } from '../guided/types.ts'
import { type Calc, calcForm } from '../quiz/calc.ts'
import { GENERATED_MAX, GENERATED_MIN } from '../quiz/numbers.ts'
import { misconceptionsIn } from '../quiz/types.ts'
import { createRng } from '../random/rng.ts'
import { varietyStats } from '../tasks/variety.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, physCardExample, physCourseEngine, physTopic } from './engine.ts'
import { PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { type ForceFigure, G, labelHalf, tipOf } from './forces.ts'
import { FREIKOERPER_RULES, GEGENKRAFT_RULES, LEVEL_SCENES, SCENES, buildScene, clash, figureOf } from './generators/freikoerper.ts'
import { bodiesOf, exitDistance, inBody, motionClear } from './forces.ts'

// M10 Schritt 3a-1: Tätigkeit „Kräfte“ mit den Bausteinen „Freikörperbild“ (Rechenart „freikoerper“) und „Newtons Axiome“
// (Rechenart „gegenkraft“, Wissensfragen). Gegenprobe: In jeder Szene ergeben die richtigen Kräfte zusammen m·a (eigene
// Zerlegung mit Winkeln, Beschleunigung aus dem Zustand). Dazu Bild (Pfeile verdecken sich nicht, Namen überlappen nicht und
// liegen im Ausschnitt, Antworten und Pfeile gehören zusammen), Texte, Fehler auf Karten, gezielt üben, Abwechslung, Fragen.

const COURSE = 'phys-kraefte'
const LEVELS: readonly Level[] = [1, 2, 3]
const SCENE_KEYS = Object.keys(SCENES)

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|@|#|⟨|⟩/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((61 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
const kindOf = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.kind

function calcs(level: Level, count: number, kind: string, focus?: string): Calc[] {
  const out: Calc[] = []
  for (let i = 0; out.length < count && i < count * 40; i++) {
    const ref = refAt(level, i)
    if (kindOf(ref) !== kind) continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref, focus)!)
  }
  return out
}

// ---------------------------------------------------------------- Gegenprobe ∑F = m·a

describe('Kräfte: Szenen', () => {
  it.each(SCENE_KEYS)('%s: richtige Kräfte ergeben zusammen m·a, Gewichtskraft m·g senkrecht nach unten', (key) => {
    for (let i = 0; i < 80; i++) {
      const s = buildScene(key, createRng(`fk-szene:${key}:${i}`))
      const right = s.cands.filter((c) => c.correct)
      // eigene Zerlegung (Winkel in Grad, gegen den Uhrzeigersinn ab der x-Achse)
      const sum = right.reduce((acc, c) => ({ x: acc.x + c.size * Math.cos((c.angle * Math.PI) / 180), y: acc.y + c.size * Math.sin((c.angle * Math.PI) / 180) }), { x: 0, y: 0 })
      const scale = s.mass * G
      expect(Math.abs(sum.x - s.mass * s.accel.x), `${key} ${i}: x ${sum.x} statt ${s.mass * s.accel.x}`).toBeLessThan(1e-9 * scale + 1e-9)
      expect(Math.abs(sum.y - s.mass * s.accel.y), `${key} ${i}: y ${sum.y} statt ${s.mass * s.accel.y}`).toBeLessThan(1e-9 * scale + 1e-9)
      const g = right.find((c) => c.id === 'g')!
      expect(g.angle).toBe(270)
      expect(g.size).toBeCloseTo(s.mass * G, 9)
      // jede richtige Kraft hat einen Fehler fürs Vergessen und eine Gegenkraft in Worten; keine Ids doppelt
      for (const c of right) expect(c.rule, `${key} ${c.id}`).toMatch(/vergessen$/)
      expect(new Set(s.cands.map((c) => c.id)).size, key).toBe(s.cands.length)
      // in Ruhe und gleichförmig: Resultierende 0; beschleunigt: nicht 0
      const resting = s.accel.x === 0 && s.accel.y === 0
      expect(s.res.options[0].text.startsWith('Sie ist $0$'), `${key} ${s.variant}`).toBe(resting)
      expect(s.res.options.filter((o) => !o.rule).length).toBe(1)
      expect(s.res.options.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('Gleitreibung: Betrag μ·F_N mit plausibler Reibungszahl; Haftreibung höchstens 1,0 · F_N', () => {
    for (const key of SCENE_KEYS) {
      for (let i = 0; i < 40; i++) {
        const s = buildScene(key, createRng(`fk-reibung:${key}:${i}`))
        const n = s.cands.find((c) => c.correct && c.word === 'Normalkraft')
        for (const f of s.cands.filter((c) => c.correct && /reibung/i.test(c.word))) {
          expect(n, `${key}: Reibung ohne Normalkraft`).toBeDefined()
          expect(f.size / n!.size, `${key} ${f.word}`).toBeLessThanOrEqual(1.0)
          expect(f.size, key).toBeGreaterThan(0)
        }
      }
    }
  })

  it('Gespiegelt: Pfeile und Beschleunigung gespiegelt, Texte ohne Platzhalter', () => {
    for (const key of SCENE_KEYS) {
      const seen = new Set<boolean>()
      for (let i = 0; i < 30; i++) {
        const s = buildScene(key, createRng(`fk-spiegel:${key}:${i}`))
        seen.add(s.mirrored)
        expectRenderable(s.text, key)
        for (const c of s.cands) expectRenderable(c.caption, `${key} ${c.id}`)
        for (const o of s.res.options) expectRenderable(o.text, key)
      }
      expect(seen.size, key).toBe(2)
    }
  })
})

// ---------------------------------------------------------------- Antworten, falsche Pfeile, Gegenkraft

const dirOf = (x: number, y: number) => ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
const gap = (a: number, b: number) => {
  const d = Math.abs((((a - b) % 360) + 360) % 360)
  return Math.min(d, 360 - d)
}

describe('Kräfte: Antworten und falsche Pfeile gegen die Physik der Szene', () => {
  it.each(SCENE_KEYS)('%s: resultierende Kraft zeigt wie a, falsche Antworten anders; Vergleich passt zu den Beträgen', (key) => {
    for (let i = 0; i < 80; i++) {
      const s = buildScene(key, createRng(`fk-res:${key}:${i}`))
      const a = Math.hypot(s.accel.x, s.accel.y)
      const [right, ...wrong] = s.res.options
      if (a === 0) expect(right.angle, `${key} ${s.variant}`).toBeNull()
      else expect(gap(right.angle!, dirOf(s.accel.x, s.accel.y)), `${key} ${s.variant}: ${right.text}`).toBeLessThan(1e-6)
      for (const o of wrong) {
        if (o.angle === undefined) continue
        if (right.angle === null) expect(o.angle, `${key} ${o.text}`).not.toBeNull()
        else if (o.angle !== null) expect(gap(o.angle, right.angle!), `${key} ${o.text}`).toBeGreaterThan(1)
      }
      // Wörter der Antworten passen zur Richtung
      for (const o of s.res.options) {
        if (o.text.includes('senkrecht nach unten')) expect(o.angle).toBe(270)
        if (o.text.includes('senkrecht nach oben')) expect(o.angle).toBe(90)
        if (o.text.includes('waagrecht nach links') || o.text.includes('nach links,')) expect(o.angle).toBe(180)
        if (o.text.includes('waagrecht nach rechts')) expect(o.angle).toBe(0)
        if (o.text.startsWith('Sie ist $0$')) expect(o.angle).toBeNull()
      }
      if (s.compare) {
        const [left, rightValue] = s.compare.values
        const rel = /[<=>]/.exec(s.compare.options[0].text)![0]
        expect(rel, `${key} ${s.variant}`).toBe(left < rightValue - 1e-9 ? '<' : left > rightValue + 1e-9 ? '>' : '=')
      }
    }
  })

  it.each(SCENE_KEYS)('%s: falsche Pfeile liegen, wie ihr Fehler sagt', (key) => {
    for (let i = 0; i < 60; i++) {
      const s = buildScene(key, createRng(`fk-falsch:${key}:${i}`))
      const byId = new Map(s.cands.map((c) => [c.id, c]))
      const g = byId.get('g')!
      const n = s.cands.find((c) => c.correct && c.word === 'Normalkraft')
      for (const c of s.cands.filter((x) => !x.correct)) {
        const ctx = `${key} ${s.variant} ${c.id}`
        switch (c.rule) {
          case 'phys-fk-reibung-richtung': {
            const base = byId.get(c.id.replace(/x$/, ''))!
            expect(base.correct, ctx).toBe(true)
            expect(gap(c.angle, base.angle + 180), ctx).toBeLessThan(1e-9)
            expect(c.from, ctx).toEqual(base.from)
            break
          }
          case 'phys-fk-gegenkraft': {
            // gleich groß, entgegengesetzt, an derselben Stelle wie die Normalkraft
            const own = s.cands.find((x) => x.correct && x.word === 'Normalkraft' && x.from.x === c.from.x && x.from.y === c.from.y)!
            expect(own, ctx).toBeDefined()
            expect(gap(c.angle, own.angle + 180), ctx).toBeLessThan(1e-9)
            expect(c.size, ctx).toBeCloseTo(own.size, 9)
            break
          }
          case 'phys-fk-normal-senkrecht':
            expect(c.angle, ctx).toBe(90)
            expect(gap(n!.angle, 90), ctx).toBeGreaterThanOrEqual(20)
            expect(c.from, ctx).toEqual(n!.from)
            break
          case 'phys-fk-gewicht-schraeg':
            // senkrecht zur Ebene in sie hinein: entgegen der Normalkraft, im Schwerpunkt
            expect(gap(c.angle, n!.angle + 180), ctx).toBeLessThan(1e-9)
            expect(c.from, ctx).toEqual(g.from)
            expect(c.size, ctx).toBeCloseTo(g.size, 9)
            break
          case 'phys-fk-hangabtrieb-doppelt': {
            // längs der Ebene hinab, Betrag m g sin α (α = Winkel der Normalkraft gegen die Senkrechte)
            const alpha = gap(n!.angle, 90)
            expect(gap(c.angle, n!.angle), ctx).toBeCloseTo(90, 9)
            expect(Math.sin((c.angle * Math.PI) / 180), ctx).toBeLessThan(0)
            expect(c.size, ctx).toBeCloseTo(s.mass * G * Math.sin((alpha * Math.PI) / 180), 9)
            break
          }
          case 'phys-fk-traegheitskraft': {
            const a = Math.hypot(s.accel.x, s.accel.y)
            expect(a, ctx).toBeGreaterThan(0)
            expect(gap(c.angle, dirOf(-s.accel.x, -s.accel.y)), ctx).toBeLessThan(1e-6)
            expect(c.size, ctx).toBeCloseTo(s.mass * a, 9)
            break
          }
          case 'phys-fk-bewegungskraft':
            expect(s.moving, ctx).toBe(true)
            break
          default:
            break
        }
      }
    }
  })

  it.each(SCENE_KEYS)('%s: Gegenkraft vertauscht die Körper', (key) => {
    for (let i = 0; i < 30; i++) {
      const s = buildScene(key, createRng(`fk-partner:${key}:${i}`))
      for (const c of s.cands.filter((x) => x.correct)) {
        expect(c.partner, `${key} ${c.id}`).toBeDefined()
        // der freigeschnittene Körper übt die Gegenkraft aus, auf den Körper, der die Kraft ausübt
        expect(c.partner, `${key} ${c.id}`).toContain(s.body.nom.split(' ').at(-1)!)
        const by = c.by!
        expect([by.nom, by.acc, by.dat, by.dat.replace(/^dem /, 'am '), by.dat.replace(/^der /, 'an der ')].some((w) => c.partner!.includes(w.replace(/^(der|die|das|den|dem) /, ''))), `${key} ${c.id}: ${c.partner}`).toBe(true)
      }
    }
  })
})

// ---------------------------------------------------------------- Katalogbeispiele (docs/PLAN-M10.md, seit Schritt 3a-1)

describe('Kräfte: Katalogbeispiele', () => {
  // je Fehler eine Szene, in der er als Antwort vorkommt (falscher Pfeil, vergessene Kraft, Antwort zur Resultierenden oder zum Vergleich)
  const EXAMPLES: Readonly<Record<string, string>> = {
    'phys-fk-gegenkraft': 'liegt',
    'phys-fk-anderer-koerper': 'stapel',
    'phys-fk-ohne-beruehrung': 'haengt',
    'phys-fk-bewegungskraft': 'gleitet',
    'phys-fk-hangabtrieb-doppelt': 'rampe-haftet',
    'phys-fk-normal-senkrecht': 'rampe-haftet',
    'phys-fk-gewicht-schraeg': 'rampe-haftet',
    'phys-fk-reibung-richtung': 'lkw',
    'phys-fk-reibung-ohne-grund': 'liegt',
    'phys-fk-traegheitskraft': 'aufzug',
    'phys-fk-seil-richtung': 'zwei-seile',
    'phys-fk-gewicht-vergessen': 'fliegt',
    'phys-fk-normal-vergessen': 'liegt',
    'phys-fk-reibung-vergessen': 'rampe-haftet',
    'phys-fk-zug-vergessen': 'haengt',
    'phys-fk-res-bewegung': 'gleitet',
    'phys-fk-res-null': 'lkw',
    'phys-fk-res-einzelkraft': 'liegt',
    'phys-fk-res-reibung': 'hinauf',
    'phys-fk-vergleich-gleich': 'aufzug',
    'phys-fk-vergleich-richtung': 'aufzug',
    'phys-fk-vergleich-gegen': 'rolle',
  }
  it.each(Object.entries(EXAMPLES))('%s in der Szene „%s“', (rule, key) => {
    let found = false
    for (let i = 0; i < 40 && !found; i++) {
      const s = buildScene(key, createRng(`fk-katalog:${rule}:${i}`))
      found = [...s.cands.map((c) => c.rule), ...s.res.options.map((o) => o.rule), ...(s.compare?.options.map((o) => o.rule) ?? [])].includes(rule)
    }
    expect(found).toBe(true)
  })
  it('Zahlen: Buch 1,2 kg: F_G = F_N = 11,8 N; Klotz 2 kg auf 30°: F_H = 9,81 N, F_N = 17,0 N; Aufzug 20 kg, a = 1,5 m/s² nach oben: F_N = 226 N', () => {
    expect(1.2 * G).toBeCloseTo(11.77, 2)
    expect(2 * G * Math.sin(Math.PI / 6)).toBeCloseTo(9.81, 2)
    expect(2 * G * Math.cos(Math.PI / 6)).toBeCloseTo(16.99, 2)
    expect(20 * (G + 1.5)).toBeCloseTo(226.2, 1)
    // Rolle: Klotz 4 kg, Gewichtsstück 2 kg, ohne Reibung: a = g/3, F_S = 13,1 N < F_G,2 = 19,6 N
    const a = (2 * G) / 6
    expect(a).toBeCloseTo(3.27, 2)
    expect(2 * (G - a)).toBeCloseTo(13.08, 2)
    expect(2 * (G - a)).toBeLessThan(2 * G)
  })
})

// ---------------------------------------------------------------- Aufgaben „Freikörperbild“

const fkStep = (calc: Calc) => calc.task.steps.find((s) => s.id === 'freikoerper')!

function expectFigure(figure: ForceFigure, context: string) {
  const { view } = figure
  // der Pfeil der Bewegung berührt keinen Kraftpfeil, keinen Namen und keinen Körper
  for (const p of figure.props) if (p.kind === 'motion') expect(motionClear(p, figure.arrows, bodiesOf(figure.props)), `${context}: Pfeil ${p.tex}`).toBe(true)
  const shown = figure.shown ? figure.arrows.filter((a) => figure.shown!.includes(a.id)) : figure.arrows
  for (const a of shown) {
    for (const p of [a.from, tipOf(a)]) {
      expect(p.x, context).toBeGreaterThanOrEqual(view.x)
      expect(p.x, context).toBeLessThanOrEqual(view.x + view.w)
      expect(p.y, context).toBeGreaterThanOrEqual(view.y)
      expect(p.y, context).toBeLessThanOrEqual(view.y + view.h)
    }
    const h = labelHalf(a.tex)
    expect(a.label.x - h.x, `${context} ${a.id}`).toBeGreaterThanOrEqual(view.x - 0.5)
    expect(a.label.x + h.x, `${context} ${a.id}`).toBeLessThanOrEqual(view.x + view.w + 0.5)
  }
  for (let i = 0; i < shown.length; i++)
    for (let j = i + 1; j < shown.length; j++) {
      const [a, b] = [shown[i], shown[j]]
      expect(clash(a, b), `${context}: ${a.id} verdeckt ${b.id}`).toBe(false)
      const ha = labelHalf(a.tex)
      const hb = labelHalf(b.tex)
      const apart = Math.abs(a.label.x - b.label.x) >= ha.x + hb.x - 0.5 || Math.abs(a.label.y - b.label.y) >= ha.y + hb.y - 0.5
      expect(apart, `${context}: Namen ${a.id} und ${b.id} überlappen`).toBe(true)
    }
}

describe('Kräfte: Rechenart „freikoerper“', () => {
  it.each(LEVELS)('Stufe %i: Schritte, Antworten und Pfeile gehören zusammen, Texte lesbar', (level) => {
    for (const calc of calcs(level, 150, 'freikoerper')) {
      const { task } = calc
      const step = fkStep(calc)
      expect(step.multi).toBe(true)
      const figure = step.forces!
      expect(figure.arrows.map((a) => a.id).sort()).toEqual(step.choices.map((c) => c.id).sort())
      expectFigure(figure, calc.form)
      const right = step.choices.filter((c) => c.correct)
      const wrong = step.choices.filter((c) => !c.correct)
      expect(right.length).toBeGreaterThanOrEqual(1)
      expect(wrong.length).toBeGreaterThanOrEqual(1)
      expect(step.choices.length).toBeLessThanOrEqual(7)
      for (const c of right) {
        expect(c.missedRuleId, c.id).toBeDefined()
        expectRenderable(c.whyMissed!.detailed, c.id)
      }
      for (const c of wrong) {
        expect(c.errorRuleId, c.id).toBeDefined()
        expectRenderable(c.whyWrong!.detailed, `${calc.form} ${c.id}`)
      }
      for (const c of step.choices) {
        expectRenderable(c.content, calc.form)
        expectRenderable(c.caption!, calc.form)
      }
      // Ergebnis: das Bild zeigt genau die richtigen Kräfte
      expect([...task.resultForces!.shown!].sort()).toEqual(right.map((c) => c.id).sort())
      expectFigure(task.resultForces!, `${calc.form} Ergebnis`)
      expectRenderable(task.note!, calc.form)
      expectRenderable(task.resultText!, calc.form)
      expectRenderable(step.explanation.detailed, calc.form)
      expectRenderable(step.hint, calc.form)
      // ab Vertiefung die resultierende Kraft, auf Klausurniveau bei Aufzug und Rolle der Vergleich
      const ids = task.steps.map((s) => s.id)
      expect(ids.includes('resultierende')).toBe(level >= 2)
      if (level >= 3 && /^fk:3:(aufzug|rolle):/.test(calc.form)) expect(ids).toContain('vergleich')
      else expect(ids).not.toContain('vergleich')
      for (const s of task.steps.slice(1)) {
        expect(s.choices.filter((c) => c.correct).length, s.id).toBe(1)
        for (const c of s.choices) expectRenderable(c.content, `${calc.form} ${s.id}`)
        for (const c of s.choices.filter((x) => !x.correct)) expect(c.errorRuleId).toBeDefined()
        expectRenderable(s.explanation.detailed, s.id)
        expect(s.forces, s.id).toBeDefined()
      }
    }
  })

  it.each(LEVELS)('Stufe %i: nur Szenen der Stufe', (level) => {
    for (const calc of calcs(level, 80, 'freikoerper')) {
      const key = calc.form.split(':')[2]
      expect(LEVEL_SCENES[level as 1 | 2 | 3]).toContain(key)
    }
  })

  it('Pfeile: Länge im Verhältnis der Beträge (richtige Kräfte, über der Mindestlänge); was im Körper beginnt, ragt heraus', () => {
    for (const key of SCENE_KEYS) {
      for (let i = 0; i < 20; i++) {
        const s = buildScene(key, createRng(`fk-laenge:${key}:${i}`))
        const right = s.cands.filter((c) => c.correct)
        const fig = figureOf(s, right)
        const max = Math.max(...right.map((c) => c.size))
        const longest = Math.max(...fig.arrows.map((a) => a.length))
        const bodies = bodiesOf(s.props)
        const scaled = (c: (typeof right)[number]) => (c.size / max) * (s.longest ?? 64)
        for (const c of right) {
          const a = fig.arrows.find((x) => x.id === c.id)!
          expect(a.angle).toBe(c.angle)
          // länger als nach dem Betrag nur, wenn der Pfeil sonst im Körper endete
          const stretched = a.length > Math.max(24, scaled(c)) + 1e-9
          if (!stretched && a.length > 24.001) expect(a.length / (s.longest ?? 64), `${key} ${c.id}`).toBeCloseTo(c.size / max, 6)
          if (stretched) expect(exitDistance(c.from, c.angle, bodies), `${key} ${c.id}`).toBeGreaterThan(0)
          // die Spitze liegt außerhalb jedes Körpers, in dem der Pfeil beginnt
          for (const b of bodies) if (inBody(c.from, b, -1)) expect(inBody(tipOf(a), b), `${key} ${c.id}`).toBe(false)
        }
        void longest
      }
    }
  })
})

// ---------------------------------------------------------------- Aufgaben „Gegenkraft“

describe('Kräfte: Rechenart „gegenkraft“', () => {
  it.each(LEVELS)('Stufe %i: eine richtige Gegenkraft, Bild mit der Kraft, ab Vertiefung Betrag und Richtung', (level) => {
    for (const calc of calcs(level, 120, 'gegenkraft')) {
      const [first, second] = calc.task.steps
      expect(first.choices.filter((c) => c.correct).length).toBe(1)
      expect(first.choices.length).toBeGreaterThanOrEqual(2)
      expect(new Set(first.choices.map((c) => c.content)).size).toBe(first.choices.length)
      expect(first.forces!.arrows.length).toBe(1)
      expectFigure(first.forces!, calc.form)
      for (const c of first.choices) expectRenderable(c.content, calc.form)
      expectRenderable(first.question, calc.form)
      expectRenderable(first.explanation.detailed, calc.form)
      expect(second !== undefined).toBe(level >= 2)
      if (second) expect(second.choices.filter((c) => c.correct).length).toBe(1)
      expectRenderable(calc.task.resultText!, calc.form)
    }
  })
})

// ---------------------------------------------------------------- Fehler, Karten, gezielt üben

const RULES = [...FREIKOERPER_RULES, ...GEGENKRAFT_RULES]
const ruleIdsOf = (steps: readonly GuidedStep[]) => steps.flatMap((s) => s.choices.flatMap((c) => [c.errorRuleId, c.missedRuleId].filter((x): x is string => x !== undefined)))

describe('Kräfte: Fehler, Karten, gezielt üben', () => {
  it('jeder Fehler der Tätigkeit kommt vor, steht auf einer Karte und im Katalog', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const kind of ['freikoerper', 'gegenkraft']) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    // Fehler von „Kraft und Beschleunigung“ (phys-kb-…, seit 3a-2) prüft grundgesetz.test.ts, die von „Gewicht und Gravitation“
    // (phys-grav-…, seit 3a-3) gravitation.test.ts, die von „Kräfte addieren und zerlegen“ (phys-zer-…, seit 3b-1) zerlegen.test.ts, die von „Seile und Rollen“ (phys-rol-…, seit 3b-2) rollen.test.ts, die von „Federn“ (phys-fed-…, seit 3b-3) federn.test.ts, die von „Schiefe Ebene“ (phys-se-…, seit 3c-1) ebene.test.ts, die von „Reibung“ (phys-rb-…, seit 3c-2) reibung.test.ts, die von „Aufzug und Trägheitskräfte“ (phys-af-…, seit 3d-1) aufzug.test.ts, die von „Kreisbewegung“ (phys-kr-…, seit 3d-2) kreis.test.ts
    const own = PHYS_ERROR_RULES.filter((r) => r.course === COURSE && !r.id.startsWith('phys-kb-') && !r.id.startsWith('phys-grav-') && !r.id.startsWith('phys-zer-') && !r.id.startsWith('phys-rol-') && !r.id.startsWith('phys-fed-') && !r.id.startsWith('phys-se-') && !r.id.startsWith('phys-rb-') && !r.id.startsWith('phys-af-') && !r.id.startsWith('phys-kr-'))
    expect(own.map((r) => r.id).sort()).toEqual([...RULES].sort())
    for (const rule of own) {
      expect(seen.has(rule.id), `${rule.id} kommt nicht vor`).toBe(true)
      expect(onCards.has(rule.id), `${rule.id} steht auf keiner Karte`).toBe(true)
      expect(findError(rule.id)?.name).toBe(rule.name)
      expectRenderable(rule.why.detailed, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
    }
    for (const r of seen) expect(RULES, r).toContain(r)
  })

  it('jeder Denkfehler der Fragen steht auf einer Karte und hat eine Erklärung', () => {
    const topic = physTopic(COURSE)!
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    const used = new Set(topic.bank.questions.flatMap(misconceptionsIn))
    for (const m of topic.misconceptions) {
      expect(used.has(m.id), `${m.id} kommt in keiner Frage vor`).toBe(true)
      expect(onCards.has(m.id), `${m.id} steht auf keiner Karte`).toBe(true)
      expectRenderable(m.why.detailed, m.id)
      expect(findError(m.id)?.name).toBe(m.name)
    }
  })

  it('gezielt üben: zu jedem Fehler eine Aufgabe, in der er sicher als Antwort steht', () => {
    for (const rule of RULES) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`fk-fokus:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(ruleIdsOf(calc.task.steps), rule).toContain(rule)
    }
    for (const m of physTopic(COURSE)!.misconceptions) expect(findPhysTaskWithError(COURSE, m.id, [1, 2, 3], createRng(`fk-fokus:${m.id}`)), m.id).not.toBeNull()
  })

  it('Karten: Beispiele lassen sich bauen, gehören zur Karte und zeigen ein Bild', () => {
    for (const id of ['phys-freikoerperbild', 'phys-kraftarten', 'phys-newton-resultierende', 'phys-actio-reactio']) {
      const card = cardById(id)!
      expect(card.topic).toBe(COURSE)
      expectRenderable(card.memo, id)
      expectRenderable(card.note!, id)
      for (const f of card.formulas) expect(latexProblem(f, { checkUgly: false }), `${id}: ${f}`).toBeNull()
      for (const e of card.examples) {
        if (!('phys' in e)) throw new Error('Physik-Karte ohne Physik-Beispiel')
        const calc = physCardExample(e.phys.course, e.phys.kind, e.phys.level, e.phys.seed, e.phys.sub)!
        expect(calc, `${id} ${e.phys.sub}`).not.toBeNull()
        expect(calc.form.split(':')[2], id).toBe(e.phys.sub)
        expect(calc.task.cards, id).toContain(id)
        expect(calc.task.resultForces ?? calc.task.steps[0].forces, id).toBeDefined()
      }
    }
  })
})

// ---------------------------------------------------------------- Abwechslung, Katalog, Fragen

describe('Kräfte: Abwechslung, Katalog, Fragen', () => {
  it.each(LEVELS.flatMap((level) => [[level, 'freikoerper'] as const, [level, 'gegenkraft'] as const]))('Stufe %i, %s: viele Formen, keine zu häufig', (level, kind) => {
    const forms: string[] = []
    for (let i = 0; forms.length < 400 && i < 8000; i++) {
      const ref = { level, seed: GENERATED_MIN + ((i * 104729) % (GENERATED_MAX - GENERATED_MIN)) }
      if (kindOf(ref) === kind) forms.push(calcForm(PHYS_CALCS.generatedCalc(COURSE, ref)!))
    }
    const { distinct } = varietyStats(forms.slice(0, 200))
    const { maxShare } = varietyStats(forms)
    expect(distinct, `${distinct} Formen`).toBeGreaterThanOrEqual(65)
    expect(maxShare).toBeLessThanOrEqual(0.05)
  })

  it('Katalog: beide Bausteine in allen drei Stufen, angekreuzt allein spielbar', () => {
    const { course } = courseById(COURSE)!
    for (const part of ['freikoerper', 'axiome']) expect(course.parts!.find((p) => p.id === part)!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-kraefte')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const part of ['freikoerper', 'axiome'])
      for (const level of LEVELS)
        for (let i = 0; i < 40; i++) {
          const seed = engine.nextSeed(level, undefined, new Set([part]))
          if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe(part)
          else expect(physTopic(COURSE)!.bank.questions.find((q) => seed >= 500000 && q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe(part)
        }
  })

  it('Fragen: Nummern je Baustein, in jeder Stufe mindestens zwei je Baustein, Texte lesbar', () => {
    const { bank } = physTopic(COURSE)!
    for (const [part, from, to] of [
      ['freikoerper', 1, 10],
      ['axiome', 11, 20],
    ] as const) {
      const own = bank.questions.filter((q) => q.part === part)
      for (const q of own) {
        expect(q.no % 100, q.id).toBeGreaterThanOrEqual(from)
        expect(q.no % 100, q.id).toBeLessThanOrEqual(to)
        expect(Math.floor(q.no / 100), q.id).toBe(q.level)
        expectRenderable(q.prompt, q.id)
        expectRenderable(q.explanation.detailed, q.id)
      }
      for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `${part} Stufe ${level}`).toBeGreaterThanOrEqual(2)
    }
  })
})
