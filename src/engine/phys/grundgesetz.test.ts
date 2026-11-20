import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { findError } from '../errorCatalog.ts'
import type { GuidedStep } from '../guided/types.ts'
import { type Calc, calcForm } from '../quiz/calc.ts'
import { GENERATED_MAX, GENERATED_MIN } from '../quiz/numbers.ts'
import { createRng } from '../random/rng.ts'
import { varietyStats } from '../tasks/variety.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, physCardExample, physCourseEngine, physTopic } from './engine.ts'
import { KRAEFTE_BORROWED, PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { type ForceFigure, labelHalf, tipOf } from './forces.ts'
import { pieceV } from './motion.ts'
import { GRUNDGESETZ_GENERATORS, KB_LEVEL_RULES, KRAFT_FAKTOR_RULES } from './generators/grundgesetz.ts'

const LEVEL_RULES: Readonly<Record<string, Readonly<Record<Level, readonly string[]>>>> = { 'kraft-beschleunigung': KB_LEVEL_RULES, 'kraft-faktor': KRAFT_FAKTOR_RULES }

// M10 Schritt 3a-2: Baustein „Kraft und Beschleunigung“ der Tätigkeit „Kräfte“. Gegenprobe: Die Angaben werden aus dem
// Aufgabentext gelesen (Zeichen, Zahl, Einheit), in SI umgerechnet und mit eigenen Formeln nachgerechnet; das Ergebnis der
// Aufgabe muss passen, die falschen Werte des letzten Schritts müssen zu ihrem Fehler passen. Dazu Bild, Texte, Fehler auf
// Karten, gezielt üben, Abwechslung und Fragen.

const COURSE = 'phys-kraefte'
const LEVELS: readonly Level[] = [1, 2, 3]
const KINDS = GRUNDGESETZ_GENERATORS.map((g) => g.kind)

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|@|#|\{F1\}|\{F2\}/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((97 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
const kindOf = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.kind

function calcs(level: Level, count: number, kind: string, focus?: string): Calc[] {
  const out: Calc[] = []
  for (let i = 0; out.length < count && i < count * 60; i++) {
    const ref = refAt(level, i)
    if (kindOf(ref) !== kind) continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref, focus)!)
  }
  return out
}

// ---------------------------------------------------------------- Angaben aus dem Text

// eigene Tabelle der Einheiten (Faktor zur SI-Einheit)
const SI: Readonly<Record<string, number>> = { kg: 1, t: 1000, g: 0.001, N: 1, kN: 1000, 'm/s': 1, 'km/h': 1 / 3.6, 'm/s^2': 1, s: 1, m: 1 }
const num = (text: string) => Number(text.replace('{,}', '.').replace(',', '.'))

// alle Angaben „Zeichen = Zahl Einheit“ (in SI); bei gleichem Zeichen zählt die erste
function givens(text: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const m of text.matchAll(/\$([^$=]+?) = (-?[\d{},]+)\\,\\mathrm\{([^}]+)\}\$/g)) {
    const sym = m[1].trim().replace(/\\mathrm\{([A-Z])\}/, '$1').replace(/_/, '')
    const unit = m[3]
    expect(SI[unit], `Einheit ${unit} in ${text}`).toBeDefined()
    if (!(sym in out)) out[sym] = num(m[2]) * SI[unit]
  }
  return out
}

// Ergebnis „Zeichen = Zahl Einheit“ in SI
function valueOf(latex: string): number {
  const m = /= (-?[\d{},]+)(?: \\cdot 10\^\{(-?\d+)\})?\\,\\mathrm\{([^}]+)\}$/.exec(latex.replace(/\$/g, ''))
  expect(m, latex).not.toBeNull()
  return num(m![1]) * 10 ** Number(m![2] ?? 0) * SI[m![3]]
}

const close = (a: number, b: number, share = 0.006) => Math.abs(a - b) <= share * Math.max(Math.abs(a), Math.abs(b))

// eigene Rechnung je Form (Werte in SI); a ist immer der Betrag
function expected(calc: Calc): number {
  const g = givens(calc.task.note!)
  const [, lvText, variant, mode, by] = calc.form.split(':')
  const lv = Number(lvText)
  const m = g.m
  const v = g.v ?? 0
  const v0 = g.v0 ?? 0
  const force = g.FA ?? g.FZ ?? g.FS ?? g.F
  if (lv === 1) {
    const a = g.a ?? g['|a|']
    if (variant === 'F') return m * a
    if (variant === 'a') return (g.FB ?? force) / m
    if (variant === 'm') return (g.FB ?? force) / a
    if (variant === 'res-gegen') return (force - (g.FW ?? g.FR)) / m
    if (mode === 'brems') return (g.FB + (g.FW ?? g.FR)) / m
    return (g.F1 + g.F2) / m
  }
  if (lv === 2) {
    const brake = mode === 'brems'
    const accelOf = () => (by === 't' ? Math.abs(v - v0) / g.t : Math.abs(v * v - v0 * v0) / (2 * g.s))
    if (variant === 'kraft') return m * accelOf()
    if (variant === 'masse') return (g.FB ?? force) / accelOf()
    // aus der Kraft: aus dem Stand bis v bzw. von v0 bis zum Stillstand
    const a = (g.FB ?? force) / m
    const speed = brake ? v0 : v
    return by === 't' ? speed / a : (speed * speed) / (2 * a)
  }
  const resist = g.FW ?? g.FR
  if (variant === 'widerstand') {
    const a = (force - resist) / m
    return mode === 't' ? v / a : (v * v) / (2 * a)
  }
  if (variant === 'noetig') {
    const a = mode === 't' ? v / g.t : (v * v) / (2 * g.s)
    return m * a + resist
  }
  if (variant === 'ausrollen') {
    const a = resist / m
    return mode === 't' ? v0 / a : (v0 * v0) / (2 * a)
  }
  return (m * v0 * v0) / (2 * g.s) - resist
}

describe('Kraft und Beschleunigung: Gegenprobe aus dem Text', () => {
  it.each(LEVELS)('Stufe %i: Ergebnis aus den Angaben nachgerechnet, letzter Schritt frei', (level) => {
    for (const calc of calcs(level, 250, 'kraft-beschleunigung')) {
      const where = `${calc.form} ${calc.substance}: ${calc.task.note}`
      const result = valueOf(calc.task.resultLatex!)
      expect(close(result, expected(calc)), `${where}\n${calc.task.resultLatex} statt ${expected(calc)}`).toBe(true)
      const last = calc.task.steps.at(-1)!
      expect(last.numeric, where).toBeDefined()
      const right = last.choices.find((c) => c.correct)!
      expect(close(valueOf(right.content), result, 1e-9), where).toBe(true)
    }
  })

  it('Faktorfragen: neuer Wert = alter Wert mal Faktor aus der eigenen Formel', () => {
    // Hochzahlen je Art nach s_B = m v0²/(2 F_B), t_B = m v0 / F_B, t = m v / F_A, a = F_A / m
    const EXP: Readonly<Record<string, { v: number; m: number; F: number }>> = {
      'bremsweg-v': { v: 2, m: 1, F: -1 },
      'bremsweg-m': { v: 2, m: 1, F: -1 },
      'bremsweg-f': { v: 2, m: 1, F: -1 },
      'bremsweg-vm': { v: 2, m: 1, F: -1 },
      'bremsweg-vf': { v: 2, m: 1, F: -1 },
      'bremszeit-v': { v: 1, m: 1, F: -1 },
      'bremszeit-vm': { v: 1, m: 1, F: -1 },
      'anfahrzeit-m': { v: 1, m: 1, F: -1 },
      'anfahrzeit-mf': { v: 1, m: 1, F: -1 },
      'beschleunigung-m': { v: 0, m: -1, F: 1 },
    }
    let seen = 0
    for (const level of [2, 3] as const)
      for (const calc of calcs(level, 150, 'kraft-faktor')) {
        const note = calc.task.note!
        const kind = calc.form.split(':')[2]
        const old = valueOf(/\$(?:s_\\mathrm\{B\}|t_\\mathrm\{B\}|t|a) = [^$]+\$/.exec(note)![0])
        const pair = (re: RegExp) => {
          const m = re.exec(note)
          return m ? num(m[2]) / num(m[1]) : 1
        }
        const vr = pair(/bei \$([\d{},]+)\\,\\mathrm\{[^}]+\}\$ statt \$([\d{},]+)\\,/)
        const mr = pair(/Masse \$([\d{},]+)\\,\\mathrm\{[^}]+\}\$ statt \$([\d{},]+)\\,/)
        // „bei v2 statt v1“: v2 zuerst; die Hilfsfunktion teilt das zweite durch das erste, also umdrehen
        const fk = /die \$([\d{},]+)\$-mal so groß ist/.exec(note)
        const e = EXP[kind]
        const k = (1 / vr) ** e.v * (1 / mr) ** e.m * (fk ? num(fk[1]) : 1) ** e.F
        const result = valueOf(calc.task.resultLatex!)
        expect(close(result, old * k), `${calc.form}: ${note}\n${result} statt ${old * k}`).toBe(true)
        expect(calc.task.steps.at(-1)!.numeric, calc.form).toBeDefined()
        seen++
      }
    expect(seen).toBe(300)
  })

  it('falsche Werte des letzten Schritts passen zu ihrem Fehler (Einheiten um 3,6 bzw. 1000 daneben)', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of calcs(level, 250, 'kraft-beschleunigung')) {
        const last = calc.task.steps.at(-1)!
        const right = valueOf(calc.task.resultLatex!)
        // mit einem Widerstand als Summand (nötige Antriebs- oder Bremskraft) ist der Fehler kein reiner Faktor
        const additive = /^kb:3:(noetig|bremsen)/.test(calc.form)
        for (const c of last.choices.filter((x) => !x.correct)) {
          const wrong = valueOf(c.content)
          expect(close(wrong, right, 0.055), `${calc.form}: ${c.content} zu nah`).toBe(false)
          if (additive) continue
          const ratio = Math.log(wrong / right)
          if (c.errorRuleId === 'phys-bew-nicht-umgerechnet' || c.errorRuleId === 'phys-bew-kmh-mal') {
            const k = ratio / Math.log(3.6)
            expect(Math.abs(k - Math.round(k)), `${calc.form}: ${c.content}`).toBeLessThan(0.01)
            checked++
          }
          if (c.errorRuleId === 'phys-kb-masse-nicht-kg' || c.errorRuleId === 'phys-vorsatz-nicht-umgerechnet') {
            expect(Math.abs(Math.abs(ratio) - Math.log(1000)), `${calc.form}: ${c.content}`).toBeLessThan(0.01)
            checked++
          }
        }
      }
    expect(checked).toBeGreaterThan(100)
  })

  it('Antworten aus Formeln: keine falsche Formel ist gleich der richtigen, jeder Schritt hat mindestens drei Antworten', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, level === 1 && kind === 'kraft-faktor' ? 0 : 120, kind)) {
          for (const step of calc.task.steps) {
            expect(step.choices.length, `${calc.form} ${step.id}`).toBeGreaterThanOrEqual(3)
            expect(step.choices.filter((c) => c.correct).length, `${calc.form} ${step.id}`).toBe(1)
            const contents = step.choices.map((c) => c.content)
            expect(new Set(contents).size, `${calc.form} ${step.id}`).toBe(contents.length)
            for (const c of step.choices.filter((x) => !x.correct)) expect(c.errorRuleId, `${calc.form} ${step.id}`).toMatch(/^phys-/)
          }
        }
  })
})

// ---------------------------------------------------------------- Bilder

function expectForceFigure(fig: ForceFigure, context: string) {
  const { view } = fig
  const inside = (p: { x: number; y: number }) => p.x >= view.x - 0.5 && p.x <= view.x + view.w + 0.5 && p.y >= view.y - 0.5 && p.y <= view.y + view.h + 0.5
  for (const a of fig.arrows) {
    expect(inside(a.from) && inside(tipOf(a)), `${context}: Pfeil ${a.id} im Ausschnitt`).toBe(true)
    expect([0, 180], `${context}: ${a.id} längs der Fahrt`).toContain(a.angle)
  }
  for (const [i, a] of fig.arrows.entries())
    for (const b of fig.arrows.slice(i + 1)) {
      const ha = labelHalf(a.tex)
      const hb = labelHalf(b.tex)
      const apart = Math.abs(a.label.x - b.label.x) >= ha.x + hb.x - 1 || Math.abs(a.label.y - b.label.y) >= ha.y + hb.y - 1
      expect(apart, `${context}: Namen ${a.id} und ${b.id} überlappen`).toBe(true)
    }
}

describe('Kraft und Beschleunigung: Bilder', () => {
  it('Kräftebild: Pfeile längs der Fahrt, im Verhältnis der Beträge, Richtung wie im Text; Bewegung passt zum Ergebnis', () => {
    for (const level of LEVELS)
      for (const calc of calcs(level, 150, 'kraft-beschleunigung')) {
        const task = calc.task
        const fig = task.resultForces!
        expect(fig, calc.form).toBeDefined()
        expectForceFigure(fig, calc.form)
        const g = givens(task.note!)
        const [, lv, variant, mode] = calc.form.split(':')
        const brake = mode === 'brems' || variant === 'ausrollen' || variant === 'bremsen'
        // Bremskraft und Widerstand zeigen gegen die Fahrt (nach links), Antrieb in Fahrtrichtung
        for (const a of fig.arrows) expect(a.angle, `${calc.form} ${a.id}`).toBe(a.id === 'fb' || a.id === 'fw' || (a.id === 'f' && brake) ? 180 : 0)
        // Längen im Verhältnis der Beträge (wo beide Beträge im Text stehen und über der Mindestlänge liegen)
        if (fig.arrows.length === 2 && lv !== '3') {
          const size = (id: string) => (id === 'fa' ? (g.FA ?? g.FZ ?? g.FS ?? g.F) : id === 'fb' ? g.FB : id === 'fw' ? (g.FW ?? g.FR) : id === 'f1' ? g.F1 : g.F2)
          const [a, b] = fig.arrows
          if (Math.min(a.length, b.length) > 24.5) expect(close(a.length / b.length, size(a.id) / size(b.id), 0.01), calc.form).toBe(true)
        }
        // Ein Schritt mit dem Bild vor dem Ergebnis (Grundlagen mit zwei Kräften, Klausurniveau: Ansatz)
        if (variant.startsWith('res') || lv === '3') expect(task.steps[0].forces, calc.form).toBeDefined()
        if (lv !== '1') {
          const motion = task.resultMotion!
          const piece = motion.pieces[0]
          const end = pieceV(piece, piece.t1)
          expect(brake ? piece.a < 0 : piece.a > 0, calc.form).toBe(true)
          if (brake) expect(Math.abs(end), `${calc.form}: steht am Ende`).toBeLessThan(1e-6 + (g.v ?? 0))
          else expect(close(end, g.v ?? end, 0.002), `${calc.form}: Endgeschwindigkeit`).toBe(true)
          const result = valueOf(task.resultLatex!)
          if (calc.form.endsWith(':t') && (variant === 'bewegung' || lv === '3') && !variant.startsWith('noetig')) expect(close(piece.t1 - piece.t0, result, 0.006), `${calc.form}: Dauer`).toBe(true)
        }
      }
  })
})

// ---------------------------------------------------------------- Fehler, Karten, gezielt üben

const ruleIdsOf = (steps: readonly GuidedStep[]) => steps.flatMap((s) => s.choices.flatMap((c) => (c.errorRuleId ? [c.errorRuleId] : [])))
const OWN = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-kb-'))
const ERRORS = [...new Set(GRUNDGESETZ_GENERATORS.flatMap((g) => g.errors))]

describe('Kraft und Beschleunigung: Fehler, Karten, gezielt üben', () => {
  it('jeder Fehler kommt vor, steht auf einer Karte der Tätigkeit und im Katalog der Tätigkeit', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const kind of KINDS) for (const calc of calcs(level, kind === 'kraft-faktor' && level === 1 ? 0 : 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const r of seen) expect(ERRORS, `${r} fehlt in errors`).toContain(r)
    for (const id of ERRORS) {
      expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte`).toBe(true)
      expect(findError(id), id).toBeDefined()
      expect(id.startsWith('phys-kb-') || id.startsWith('phys-fk-') || KRAEFTE_BORROWED.includes(id), `${id} gehört nicht zu „Kräfte“`).toBe(true)
    }
    for (const rule of OWN) {
      expect(rule.course).toBe(COURSE)
      expect(ERRORS, rule.id).toContain(rule.id)
      expectRenderable(rule.why.detailed, rule.id)
      expectRenderable(rule.name, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
    }
  })

  it('Texte: Aufgabe, Fragen, Antworten, Erklärungen lesbar', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, kind === 'kraft-faktor' && level === 1 ? 0 : 80, kind)) {
          expectRenderable(calc.task.note!, calc.form)
          expect(calc.task.note!.trim().endsWith('?'), calc.form).toBe(true)
          // keine Lücke im Satz (etwa „wenn  gleich bleibt“, wenn nichts gleich bleibt)
          expect(calc.task.note!, calc.form).not.toMatch(/ {2}|wenn +gleich|\( /)
          for (const s of calc.task.steps) {
            expectRenderable(s.question, `${calc.form} ${s.id}`)
            expectRenderable(s.hint, `${calc.form} ${s.id}`)
            expectRenderable(s.explanation.detailed, `${calc.form} ${s.id}`)
            for (const c of s.choices) {
              expectRenderable(c.content, `${calc.form} ${s.id}`)
              if (!c.correct) expectRenderable(c.whyWrong!.detailed, `${calc.form} ${s.id} ${c.errorRuleId}`)
            }
          }
        }
  })

  it('Fehler je Stufe: jeder Fehler der Liste einer Stufe kommt in dieser Stufe vor (sonst fände gezieltes Üben dort nichts)', () => {
    for (const level of LEVELS) {
      const seen = new Set<string>()
      for (const kind of KINDS) for (const calc of calcs(level, kind === 'kraft-faktor' && level === 1 ? 0 : 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
      for (const g of GRUNDGESETZ_GENERATORS) if ((g.weights[level] ?? 0) > 0) for (const r of LEVEL_RULES[g.kind][level]) expect(seen.has(r), `Stufe ${level}: ${r}`).toBe(true)
    }
  })

  it('gezielt üben: zu jedem Fehler eine Aufgabe, in der er sicher als Antwort steht', () => {
    for (const rule of ERRORS) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`kb-fokus:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(ruleIdsOf(calc.task.steps), rule).toContain(rule)
    }
  })

  it('Karten: Beispiele lassen sich bauen, gehören zur Karte und zeigen ein Bild', () => {
    for (const id of ['phys-grundgesetz', 'phys-kraft-bewegung', 'phys-fahrwiderstand', 'phys-kraft-faktor']) {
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
        expect(calc.task.resultForces ?? calc.task.resultMotion, id).toBeDefined()
      }
    }
  })

  it('frei: alle Aufgaben des Bausteins gibt es frei, mit Zahl und Einheit', () => {
    const engine = physCourseEngine(COURSE, () => 0.5)
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (let i = 0, n = 0; n < 15 && i < 3000; i++) {
          const ref = refAt(level, i)
          if (kindOf(ref) !== kind) continue
          expect(engine.hasFreeTask(ref), `${kind} ${level}`).toBe(true)
          const free = engine.prepareFree(ref)
          expect(free.quantity, `${kind} ${level}`).toBeDefined()
          n++
        }
  })
})

// ---------------------------------------------------------------- Abwechslung, Katalog, Fragen

describe('Kraft und Beschleunigung: Abwechslung, Katalog, Fragen', () => {
  const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === 'grundgesetz'
  it.each(LEVELS)('Stufe %i: viele Formen, keine zu häufig', (level) => {
    const forms: string[] = []
    for (let i = 0; forms.length < 400 && i < 6000; i++) {
      const ref = { level, seed: GENERATED_MIN + ((i * 104729) % (GENERATED_MAX - GENERATED_MIN)) }
      if (ofPart(ref)) forms.push(calcForm(PHYS_CALCS.generatedCalc(COURSE, ref)!))
    }
    const { distinct } = varietyStats(forms.slice(0, 200))
    const { maxShare } = varietyStats(forms)
    expect(distinct, `${distinct} Formen`).toBeGreaterThanOrEqual(65)
    expect(maxShare).toBeLessThanOrEqual(0.05)
  })

  it('Katalog: Baustein in allen drei Stufen, angekreuzt allein spielbar, Tätigkeit frei', () => {
    const { course } = courseById(COURSE)!
    expect(course.parts!.find((p) => p.id === 'grundgesetz')!.levels).toEqual([1, 2, 3])
    expect(course.free).toBe(true)
    const random = createRng('auswahl-grundgesetz')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS)
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set(['grundgesetz']))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe('grundgesetz')
        else expect(physTopic(COURSE)!.bank.questions.find((q) => q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe('grundgesetz')
      }
  })

  it('Fragen: Nummern 21 bis 30 je Stufe, mindestens zwei je Stufe, Texte lesbar, Denkfehler auf Karten', () => {
    const topic = physTopic(COURSE)!
    const own = topic.bank.questions.filter((q) => q.part === 'grundgesetz')
    for (const q of own) {
      expect(q.no % 100, q.id).toBeGreaterThanOrEqual(21)
      expect(q.no % 100, q.id).toBeLessThanOrEqual(30)
      expect(Math.floor(q.no / 100), q.id).toBe(q.level)
      expectRenderable(q.prompt, q.id)
      expectRenderable(q.explanation.detailed, q.id)
    }
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(2)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const id of ['phys-mis-kraft-masse', 'phys-mis-masse-hilft', 'phys-mis-masse-egal', 'phys-mis-gleichfoermig-antrieb-null', 'phys-mis-resultierende-groesste', 'phys-mis-betraege-addiert']) {
      expect(onCards.has(id), id).toBe(true)
      expect(topic.misconceptions.find((m) => m.id === id)?.why.detailed, id).toBeTruthy()
    }
  })
})
