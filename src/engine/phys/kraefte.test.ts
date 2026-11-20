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
    const own = PHYS_ERROR_RULES.filter((r) => r.course === COURSE)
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
