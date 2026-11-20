import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { findError } from '../errorCatalog.ts'
import { judgeNumber, judgeQuantity } from '../quantity/judge.ts'
import { readNumber } from '../quantity/numberDe.ts'
import { type Calc, calcForm } from '../quiz/calc.ts'
import { GENERATED_MAX, GENERATED_MIN } from '../quiz/numbers.ts'
import { ratDiv, ratToNumber } from '../rational.ts'
import { createRng } from '../random/rng.ts'
import { varietyStats } from '../tasks/variety.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, physCardExample, physCourseEngine, physGenerators, physTopic } from './engine.ts'
import { PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { DEEP_ASKS, JUMPERS, JUMP_ASKS, LEVEL_RULES, MOVERS, ROCKETS, rocketAsks } from './generators/abschnitte.ts'
import { GRENZEN_LEVEL_RULES, VEHICLES, VEHICLE_PAIRS, ZONES } from './generators/grenzen.ts'
import { endOf, pieceV, pieceX, positionAt, sketchValue, velocityAt } from './motion.ts'

// M10 Schritt 2b-2: Baustein „Bewegung in Abschnitten“ der Tätigkeit „Bewegungen“ (Rechenarten „abschnitte“ und „fahrt-grenzen“).
// Gegenrechnung: Die Angaben werden aus dem Aufgabentext gelesen (bei „abschnitte“ als „$t_1 = 12\,\mathrm{s}$“, bei der Fahrt mit
// zwei Grenzen Längen und Höchstgeschwindigkeiten in ihrer Reihenfolge) und mit eigenen Formeln nachgerechnet; verglichen wird mit
// dem genauen Wert des letzten Schritts. Dazu Schritte und Texte, Fehler auf Karten, gezielt üben, Bild (Abschnitte, a-t-Diagramm,
// keine Sprünge in v), Skizzen als Antworten, frei, Abwechslung, Fragen und die Katalogbeispiele.

const COURSE = 'phys-bewegung'
const PART = 'abschnitte'
const LEVELS: readonly Level[] = [1, 2, 3]
const G = 9.81

const num = (text: string) => Number(text.replace(/\{,\}/g, '.'))
const near = (a: number, b: number, rel = 1e-6) => Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b), 1e-9)

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|@|#/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((61 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === PART
const kindOf = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.kind

function calcs(level: Level, count: number, focus?: string, kind?: string): Calc[] {
  const out: Calc[] = []
  for (let i = 0; out.length < count && i < count * 40; i++) {
    const ref = refAt(level, i)
    if (!ofPart(ref) || (kind && kindOf(ref) !== kind)) continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref, focus)!)
  }
  return out
}

// ---------------------------------------------------------------- Angaben aus dem Text

// „$t_1 = 12\,\mathrm{s}$“ → t_1: 12 (in SI; km/h in m/s, km in m)
function givenIn(note: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const m of note.matchAll(/\$(\|?[a-zA-Z](?:_[a-z0-9]+)?\|?) = (-?[\d{},]+)\\,\\mathrm\{([^}]*)\}\$/g)) {
    const value = num(m[2])
    out[m[1]] = m[3] === 'km/h' ? value / 3.6 : m[3] === 'km' ? value * 1000 : value
  }
  return out
}

// Fahrt mit zwei Grenzen: Höchstwerte der Fahrzeuge und Abschnitte (Länge in km, Vorgabe in km/h) in ihrer Reihenfolge
function routeIn(note: string): { vehicles: number[]; sections: { km: number; limit: number }[]; wait: number } {
  const vehicles: number[] = []
  const sections: { km: number; limit: number }[] = []
  for (const m of note.matchAll(/schafft höchstens \$([\d{},]+)\\,\\mathrm\{km\/h\}\$|\(höchstens \$([\d{},]+)\\,\\mathrm\{km\/h\}\$\) (?:und eine? |fahren dieselbe)/g)) vehicles.push(num(m[1] ?? m[2]))
  for (const m of note.matchAll(/\$([\d{},]+)\\,\\mathrm\{(km|m)\}\$ [^($]*\(höchstens \$([\d{},]+)\\,\\mathrm\{km\/h\}\$\)/g)) sections.push({ km: m[2] === 'm' ? num(m[1]) / 1000 : num(m[1]), limit: num(m[3]) })
  const w = /\$t_0 = ([\d{},]+)\\,\\mathrm\{min\}\$/.exec(note)
  return { vehicles, sections, wait: w ? num(w[1]) : 0 }
}

const lastValue = (calc: Calc) => ratToNumber(calc.task.steps.at(-1)!.numeric!.value)

// eigene Rechnung: Ergebnis in der Einheit des letzten Schritts
function recompute(calc: Calc): number {
  const note = calc.task.note!
  const [kind, levelText, a, b] = calc.form.split(':')
  const level = Number(levelText)
  if (kind === 'fahrt-grenzen') {
    const r = routeIn(note)
    const time = (vmax: number) => r.sections.reduce((sum, s) => sum + s.km / Math.min(s.limit, vmax), 0)
    if (level < 3) {
      expect(r.vehicles, note).toHaveLength(1)
      expect(r.sections.length, note).toBe(Number(b))
      const t = time(r.vehicles[0])
      const km = r.sections.reduce((sum, s) => sum + s.km, 0)
      return a === 'zeit' ? t * 60 : km / t
    }
    expect(r.vehicles, note).toHaveLength(2)
    expect(r.sections, note).toHaveLength(3)
    const gap = (time(r.vehicles[1]) - time(r.vehicles[0])) * 60
    return a === 'vorsprung' ? gap - r.wait : gap
  }
  const g = givenIn(note)
  if (level === 1) {
    const variant = a
    if (variant === 'anfahren-fahren') return 0.5 * g.a_1 * g.t_1 ** 2 + g.a_1 * g.t_1 * g.t_2
    if (variant === 'fahren-bremsen') return (b === 'bremsweg' ? 0 : g.v_1 * g.t_1) + g.v_1 ** 2 / (2 * g['|a_2|'])
    if (variant === 'anfahren-bremsen') {
      const v1 = g.a_1 * g.t_1
      return b === 'bremszeit' ? v1 / g['|a_2|'] : v1 ** 2 / (2 * g.a_1) + v1 ** 2 / (2 * g['|a_2|'])
    }
    const v1 = g.a_1 * g.t_1
    return b === 'v' ? v1 + g.a_2 * g.t_2 : 0.5 * g.a_1 * g.t_1 ** 2 + v1 * g.t_2 + 0.5 * g.a_2 * g.t_2 ** 2
  }
  if (level === 2) {
    const v = g.v
    const s1 = g.a_1 !== undefined ? v ** 2 / (2 * g.a_1) : (v / 2) * g.t_1
    const s3 = g['|a_3|'] !== undefined ? v ** 2 / (2 * g['|a_3|']) : (v / 2) * g.t_3
    if (a === 'zeit') return g.t_1 + (g.d - s1 - s3) / v + g.t_3
    const s = s1 + v * g.t_2 + s3
    return a === 'mittel' ? (s / (g.t_1 + g.t_2 + g.t_3)) * 3.6 : s
  }
  if (a === 'fallschirm') {
    const v1 = G * g.t_1
    const s1 = 0.5 * G * g.t_1 ** 2
    if (b === 'bremsen') return (v1 ** 2 - g.v_s ** 2) / (2 * g.s_2)
    if (b === 'hoehe') return s1 + ((v1 + g.v_s) / 2) * g.t_2 + g.v_s * (g.T - g.t_1 - g.t_2)
    const s2 = b === 'zeit-weg' ? g.s_2 : ((v1 + g.v_s) / 2) * g.t_2
    const t2 = b === 'zeit-weg' ? (2 * g.s_2) / (v1 + g.v_s) : g.t_2
    return g.t_1 + t2 + (g.H - s1 - s2) / g.v_s
  }
  if (a === 'rakete') {
    const v1 = g.a_1 * g.t_1
    const z1 = 0.5 * g.a_1 * g.t_1 ** 2
    const zMax = z1 + v1 ** 2 / (2 * G)
    if (b === 'gipfel') return zMax
    if (b === 'steigzeit') return g.t_1 + v1 / G
    if (b === 'aufprall') return -Math.sqrt(2 * G * zMax)
    return g.t_1 + v1 / G + Math.sqrt((2 * zMax) / G)
  }
  // Höchstgeschwindigkeit: k v² − T v + d = 0, die kleinere Lösung
  const k = 1 / (2 * g.a_1) + 1 / (2 * g['|a_3|'])
  const v = (g.T - Math.sqrt(g.T ** 2 - 4 * k * g.d)) / (2 * k)
  return b === 'v' ? v : g.T - v / g.a_1 - v / g['|a_3|']
}

describe('Bewegung in Abschnitten: Gegenrechnung', () => {
  it.each(LEVELS)('Stufe %i: Ergebnis aus den Angaben im Text nachgerechnet', (level) => {
    for (const calc of calcs(level, 300)) {
      const where = `${calc.form} ${calc.substance}: ${calc.task.note}`
      expect(near(lastValue(calc), recompute(calc), 1e-6), `${where}: ${lastValue(calc)} statt ${recompute(calc)}`).toBe(true)
    }
  })

  it('Höchstgeschwindigkeit: die andere Lösung passt nicht in die Fahrzeit, die gewählte schon', () => {
    let checked = 0
    for (const calc of calcs(3, 400)) {
      if (!calc.form.startsWith('abschnitte:3:hoechst')) continue
      const g = givenIn(calc.task.note!)
      const k = 1 / (2 * g.a_1) + 1 / (2 * g['|a_3|'])
      const big = (g.T + Math.sqrt(g.T ** 2 - 4 * k * g.d)) / (2 * k)
      const small = (g.T - Math.sqrt(g.T ** 2 - 4 * k * g.d)) / (2 * k)
      expect(big / g.a_1 + big / g['|a_3|'], calc.form).toBeGreaterThan(g.T)
      expect(small / g.a_1 + small / g['|a_3|'], calc.form).toBeLessThan(g.T)
      checked++
    }
    expect(checked).toBeGreaterThan(20)
  })

  it('Situationen glaubhaft: Fallschirm landet über den Bremsweg hinaus, Bremsen höchstens 7 g, Bahnen nicht schneller als ihr Höchstwert', () => {
    for (const calc of calcs(3, 300)) {
      const g = givenIn(calc.task.note!)
      if (calc.form.startsWith('abschnitte:3:fallschirm')) {
        const v1 = G * g.t_1
        const s2 = g.s_2 ?? ((v1 + g.v_s) / 2) * g.t_2
        const a2 = (v1 ** 2 - g.v_s ** 2) / (2 * s2)
        expect(a2, calc.form).toBeGreaterThan(3)
        expect(a2, calc.form).toBeLessThan(70)
        if (g.H !== undefined) expect(g.H - 0.5 * G * g.t_1 ** 2 - s2, calc.form).toBeGreaterThan(0.3 * g.H - 1e-9)
      }
      if (calc.form.startsWith('abschnitte:3:hoechst')) {
        const m = MOVERS.find((x) => x.id === calc.substance)!
        const v = lastValue(calc)
        const vmax = Math.max(...m.speeds) / (m.kmh ? 3.6 : 1)
        if (calc.form.endsWith(':v')) expect(v, calc.form).toBeLessThan(1.3 * vmax)
      }
    }
  })
})

// ---------------------------------------------------------------- Schritte und Fehler

describe('Bewegung in Abschnitten: Schritte und Fehler', () => {
  it.each(LEVELS)('Stufe %i: jeder Schritt mit genau einer richtigen Antwort, drei bis vier verschiedenen, falsche mit Fehler und Text; Texte lassen sich setzen', (level) => {
    let longest = 0
    for (const calc of calcs(level, 250)) {
      const t = calc.task
      expectRenderable(t.note ?? '', calc.form)
      expect(t.note!.trim().endsWith('?'), calc.form).toBe(true)
      longest = Math.max(longest, t.note!.length)
      for (const step of t.steps) {
        expect(step.choices.filter((c) => c.correct), `${calc.form} ${step.id}`).toHaveLength(1)
        expect(step.choices.length, `${calc.form} ${step.id}`).toBeGreaterThanOrEqual(3)
        expect(step.choices.length).toBeLessThanOrEqual(4)
        expect(new Set(step.choices.map((c) => c.content)).size).toBe(step.choices.length)
        // eine Regel, eine Antwort
        const rules = step.choices.filter((c) => !c.correct).map((c) => c.errorRuleId)
        expect(new Set(rules).size, `${calc.form} ${step.id}: ${rules.join(', ')}`).toBe(rules.length)
        for (const c of step.choices) {
          expectRenderable(c.content, calc.form)
          if (c.correct) continue
          expect(PHYS_ERROR_RULES.some((r) => r.id === c.errorRuleId), `${c.errorRuleId}`).toBe(true)
          expect(c.whyWrong?.detailed).toBeTruthy()
        }
        expectRenderable(step.question, calc.form)
        expectRenderable(step.hint, calc.form)
        expectRenderable(step.explanation.detailed, calc.form)
        expectRenderable(step.explanation.short, calc.form)
        // was der Schritt festhält, wird als Formel gesetzt (Lösungsweg, Lernkarte)
        for (const e of [step.established ?? []].flat()) expect(latexProblem(e, { checkUgly: false }), `${calc.form} ${step.id}: ${e}`).toBeNull()
        for (const card of step.cards) expect(cardById(card), card).toBeDefined()
      }
      expect(latexProblem(t.resultLatex!, { checkUgly: false }), calc.form).toBeNull()
      // jede Aufgabe endet mit einer Zahl (frei)
      expect(t.steps.filter((s) => s.numeric).length, calc.form).toBe(1)
      expect(t.steps.at(-1)!.numeric, calc.form).toBeDefined()
      // ab Vertiefung beginnt „abschnitte“ mit der Skizze oder dem Ansatz
      if (level > 1 && calc.form.startsWith('abschnitte')) expect(['skizze', 'ansatz'], calc.form).toContain(t.steps[0].id)
    }
    expect(longest).toBeLessThan(640)
  })

  it('jede Fehlerregel des Bausteins kommt vor und steht auf einer Lernkarte der Bewegungen; Name, Formel und Text der neuen lassen sich setzen', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const calc of calcs(level, 700)) for (const step of calc.task.steps) for (const c of step.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
    const errors = new Set(physGenerators(COURSE).filter((g) => g.part === PART).flatMap((g) => g.errors))
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const id of errors) expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
    for (const id of seen) {
      expect(errors.has(id), `${id} fehlt in der Liste der Rechenart`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte der Bewegungen`).toBe(true)
    }
    const fresh = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-abs-'))
    expect(fresh.length).toBe(26)
    for (const rule of fresh) {
      expect(rule.course).toBe(COURSE)
      expect(errors.has(rule.id), rule.id).toBe(true)
      expect(onCards.has(rule.id), rule.id).toBe(true)
      expect(findError(rule.id)?.name).toBe(rule.name)
      expectRenderable(rule.name, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
      expectRenderable(rule.why.detailed, rule.id)
      expectRenderable(rule.why.short, rule.id)
    }
  })

  it('gezielt üben: jeder Fehler des Bausteins findet eine Aufgabe, in der er unter den Antworten steht', () => {
    for (const rule of [...new Set([...Object.values(LEVEL_RULES).flat(), ...Object.values(GRENZEN_LEVEL_RULES).flat()])]) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`fokus-abschnitte:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(calc.task.steps.some((s) => s.choices.some((c) => c.errorRuleId === rule)), rule).toBe(true)
    }
  })

  it('mit einem Fehler im Fokus steht er sicher unter den Antworten, wo er in der Stufe vorkommt', () => {
    const cases: [Level, string, readonly string[]][] = [...LEVELS.map((l) => [l, 'abschnitte', LEVEL_RULES[l]] as [Level, string, readonly string[]]), ...LEVELS.map((l) => [l, 'fahrt-grenzen', GRENZEN_LEVEL_RULES[l]] as [Level, string, readonly string[]])]
    for (const [level, kind, rules] of cases) {
      for (const rule of rules) {
        const list = calcs(level, 8, rule, kind)
        const found = list.filter((calc) => calc.task.steps.some((s) => s.choices.some((c) => c.errorRuleId === rule))).length
        expect(found, `${level} ${kind} ${rule}`).toBe(list.length)
      }
    }
  })

  it('ohne Fokus gibt jede Nummer eine Aufgabe (keine Situation, deren Zahlen nie passen)', () => {
    for (const level of LEVELS) {
      let built = 0
      for (let i = 0; i < 3000; i++) {
        const ref = refAt(level, i)
        if (!ofPart(ref)) continue
        expect(PHYS_CALCS.generatedCalc(COURSE, ref), `${level}-${ref.seed}`).not.toBeNull()
        built++
      }
      expect(built).toBeGreaterThan(400)
    }
  })

  it('jede Situation kommt in jeder ihrer Stufen und Fragen vor', () => {
    const abschnitte = physGenerators(COURSE).find((g) => g.kind === 'abschnitte')!
    const grenzen = physGenerators(COURSE).find((g) => g.kind === 'fahrt-grenzen')!
    const rng = createRng('situationen-abschnitte')
    for (const m of MOVERS) {
      const variants = ['anfahren-fahren', ...(m.noBrake ? [] : ['fahren-bremsen', 'anfahren-bremsen']), ...(m.accel2 ? ['zwei-beschleunigungen'] : [])]
      const asks: Record<string, string[]> = { 'anfahren-fahren': ['strecke'], 'fahren-bremsen': ['strecke', 'bremsweg'], 'anfahren-bremsen': ['strecke', 'bremszeit'], 'zwei-beschleunigungen': ['strecke', 'v'] }
      for (const v of variants) for (const ask of asks[v]) expect(abschnitte.example!(1, rng, `${v}:${ask}:${m.id}`), `${v}:${ask}:${m.id}`).not.toBeNull()
      if (m.kmh && !m.noBrake) for (const ask of DEEP_ASKS) expect(abschnitte.example!(2, rng, `${ask}:${m.id}`), `${ask}:${m.id}`).not.toBeNull()
      if (!m.noBrake) for (const ask of ['v', 'dauer']) expect(abschnitte.example!(3, rng, `hoechst:${ask}:${m.id}`), `hoechst:${ask}:${m.id}`).not.toBeNull()
    }
    for (const j of JUMPERS) for (const ask of JUMP_ASKS) expect(abschnitte.example!(3, rng, `fallschirm:${ask}:${j.id}`), `fallschirm:${ask}:${j.id}`).not.toBeNull()
    for (const r of ROCKETS) for (const ask of rocketAsks(r)) expect(abschnitte.example!(3, rng, `rakete:${ask}:${r.id}`), `rakete:${ask}:${r.id}`).not.toBeNull()
    for (const v of VEHICLES) {
      for (const ask of ['zeit', 'mittel']) {
        expect(grenzen.example!(1, rng, `${ask}:2:${v.id}`), `1 ${ask}:${v.id}`).not.toBeNull()
        for (const n of [3, 4]) expect(grenzen.example!(2, rng, `${ask}:${n}:${v.id}`), `2 ${ask}:${n}:${v.id}`).not.toBeNull()
      }
    }
    for (const [a, b] of VEHICLE_PAIRS) for (const ask of ['vorsprung', 'start']) expect(grenzen.example!(3, rng, `${ask}:${a.id}-${b.id}`), `${ask}:${a.id}-${b.id}`).not.toBeNull()
  })

  it('jede Fahrzeugart hat je Fahrzeug Abschnitte unter und über seinem Höchstwert', () => {
    for (const v of VEHICLES) {
      const zones = ZONES.filter((z) => z.domain === v.domain && !(v.avoid ?? []).includes(z.id))
      expect(zones.some((z) => z.limit < v.vmax), v.id).toBe(true)
      expect(zones.some((z) => z.limit > v.vmax), v.id).toBe(true)
    }
  })
})

// ---------------------------------------------------------------- Bild und Skizzen

const vJumps = (pieces: readonly { t0: number; t1: number; v0: number; a: number }[]) => pieces.slice(1).map((p, i) => Math.abs(p.v0 - (pieces[i].v0 + pieces[i].a * (pieces[i].t1 - pieces[i].t0))))

describe('Bewegung in Abschnitten: Bild „Bewegung abspielen“ passt zur Aufgabe', () => {
  it.each(LEVELS)('Stufe %i: Abschnitte, a-t-Diagramm, Ende der Bewegung wie gerechnet; v springt nur bei der Fahrt mit zwei Grenzen', (level) => {
    for (const calc of calcs(level, 200)) {
      const fig = calc.task.resultMotion!
      const where = `${calc.form} ${calc.substance}`
      expect(fig, where).toBeDefined()
      expectRenderable(fig.caption, where)
      expect(fig.words, where).not.toMatch(/undefined|NaN|\{,\}/)
      for (const m of fig.marks) expect(m.label, where).not.toMatch(/undefined|NaN|\\|\{/)
      const [kind, , a, b] = calc.form.split(':')
      if (kind === 'fahrt-grenzen') {
        expect(fig.aUnit, where).toBeUndefined()
        const r = routeIn(calc.task.note!)
        const km = r.sections.reduce((sum, s) => sum + s.km, 0)
        expect(near(positionAt(fig.pieces, endOf(fig.pieces)), km, 1e-9), where).toBe(true)
        if (level < 3) {
          // Treppe: je Abschnitt die kleinere Grenze (km/min mal 60)
          expect(fig.sections, where).toHaveLength(r.sections.length - 1)
          fig.pieces.forEach((p, i) => expect(near(p.v0 * fig.vFactor, Math.min(r.sections[i].limit, r.vehicles[0]), 1e-9), where).toBe(true))
        } else {
          expect(fig.second, where).toBeDefined()
          expect(near(positionAt(fig.second!.pieces, endOf(fig.second!.pieces)), km, 1e-9), where).toBe(true)
          // das spätere Fahrzeug wartet erst am Start
          if (a === 'vorsprung') expect(near(fig.pieces[0].t1, r.wait, 1e-9) && fig.pieces[0].v0 === 0, where).toBe(true)
          if (fig.meet) {
            expect(near(positionAt(fig.pieces, fig.meet.t), fig.meet.x, 1e-6), where).toBe(true)
            expect(near(positionAt(fig.second!.pieces, fig.meet.t), fig.meet.x, 1e-6), where).toBe(true)
          }
        }
        continue
      }
      expect(fig.aPanel, where).toBe(true)
      expect(fig.aUnit, where).toBe('m/s^2')
      expect(fig.sections, where).toEqual(fig.pieces.slice(1).map((p) => p.t0))
      for (const jump of vJumps(fig.pieces)) expect(jump, `${where}: v springt`).toBeLessThan(1e-9)
      const g = givenIn(calc.task.note!)
      if (level === 3 && (a === 'fallschirm' || a === 'rakete')) {
        expect(fig.vertical, where).toBe(true)
        expect(fig.ground, where).toBe(0)
        if (a === 'fallschirm') {
          expect(fig.pieces[0].a, where).toBeCloseTo(-G, 9)
          expect(fig.pieces[1].a, where).toBeGreaterThan(0)
          if (b !== 'bremsen') {
            expect(fig.pieces[2].a, where).toBe(0)
            expect(Math.abs(positionAt(fig.pieces, endOf(fig.pieces))), `${where}: landet nicht am Boden`).toBeLessThan(1e-6)
          }
        } else {
          expect(fig.pieces[1].a, where).toBeCloseTo(-G, 9)
          const end = endOf(fig.pieces)
          if (ROCKETS.find((r) => r.id === calc.substance)!.noLanding) expect(Math.abs(velocityAt(fig.pieces, end)), where).toBeLessThan(1e-6)
          else expect(Math.abs(positionAt(fig.pieces, end)), `${where}: landet nicht am Boden`).toBeLessThan(1e-6)
        }
        continue
      }
      // waagerecht (und der Aufzug): am Ende steht der Körper, wenn gebremst wird; zurückgelegt die gerechnete Strecke
      const last = fig.pieces.at(-1)!
      const xEnd = pieceX(last, last.t1)
      if (calc.form.includes('bremsen') || level >= 2) expect(Math.abs(pieceV(last, last.t1)), where).toBeLessThan(1e-9)
      if ((level === 1 && b === 'strecke') || (level === 2 && (a === 'strecke-a' || a === 'strecke-t'))) expect(near(xEnd, lastValue(calc), 1e-9), where).toBe(true)
      if (level === 2 && a === 'zeit') expect(near(xEnd, g.d, 1e-9), where).toBe(true)
    }
  })

  it('Skizzen als Antworten: die richtige zeigt die Bewegung der Aufgabe, jede falsche weicht ab', () => {
    let checked = 0
    for (const level of [2, 3] as const) {
      for (const calc of calcs(level, 200)) {
        const step = calc.task.steps.find((s) => s.id === 'skizze')
        if (!step) continue
        const fig = calc.task.resultMotion!
        const right = step.choices.find((c) => c.correct)!.motionSketch!
        const signs = (pieces: readonly { a: number }[]) => pieces.map((p) => Math.sign(Math.round(p.a * 1000)))
        for (const c of step.choices) expect(c.motionSketch, calc.form).toBeDefined()
        if (right.axis === 'v') {
          // gleiche Stücke wie das Bild: Werte der v-Kurve stimmen überall
          expect(right.shape, calc.form).toBe('v')
          for (const p of fig.pieces) for (const t of [p.t0, (p.t0 + p.t1) / 2, p.t1]) expect(near(sketchValue(right.pieces.find((q) => t >= q.t0 - 1e-9 && t <= q.t1 + 1e-9)!, 'v', t), velocityAt(fig.pieces, t), 1e-6), calc.form).toBe(true)
        } else {
          expect(right.shape, calc.form).toBe('a')
          // Vorzeichen von a je Abschnitt wie im Bild (Rakete: zweites Stück bis zum Ende)
          expect(signs(right.pieces), calc.form).toEqual(signs(fig.pieces))
        }
        for (const c of step.choices.filter((x) => !x.correct)) {
          const s = c.motionSketch!
          const same = s.shape === right.shape && s.pieces.length === right.pieces.length && s.pieces.every((p, i) => near(p.a, right.pieces[i].a, 1e-9) && near(p.v0, right.pieces[i].v0, 1e-9))
          expect(same, `${calc.form}: ${c.errorRuleId} gleicht der richtigen Skizze`).toBe(false)
        }
        checked++
      }
    }
    expect(checked).toBeGreaterThan(80)
  })
})

// ---------------------------------------------------------------- frei

describe('Bewegung in Abschnitten: freier Modus', () => {
  const engine = physCourseEngine(COURSE)
  it.each(LEVELS)('Stufe %i: jede Rechnung frei; Lösung in jeder passenden Einheit richtig, jeder Fehlerwert ist sein Fehler, gerundet richtig', (level) => {
    let seen = 0
    for (let i = 0; i < 1200; i++) {
      const ref = { level, seed: GENERATED_MIN + ((97 + i * 104729) % (GENERATED_MAX - GENERATED_MIN)) }
      if (!ofPart(ref)) continue
      const where = `${level}-${ref.seed}`
      seen++
      expect(engine.hasFreeTask(ref), where).toBe(true)
      const answer = engine.prepareFree(ref).quantity!.answer
      const units = answer.units ?? []
      for (const u of units.filter((x) => x.factor)) expect(judgeQuantity(ratDiv(answer.value, u.factor!), u.id, answer).kind, `${where} in ${u.id}`).toBe('correct')
      for (const u of units.filter((x) => !x.factor)) expect(judgeQuantity(answer.value, u.id, answer).kind, `${where} in ${u.id}`).toBe('unit')
      expect(answer.wrongs.length, where).toBeGreaterThan(0)
      for (const w of answer.wrongs) expect(judgeNumber(w.value, answer), `${where}: ${w.rule}`).toEqual({ kind: 'error', rule: w.rule })
      const content = engine.planGuidedTask(ref).steps.at(-1)!.choices.find((c) => c.correct)!.content
      const m = /= (-?[\d{},]+)\\,\\mathrm\{[^}]*\}\$$/.exec(content)!
      expect(judgeNumber(readNumber(m[1].replace('{,}', ','))!, answer).kind, `${where}: gerundet ${m[1]}`).toBe('correct')
    }
    expect(seen).toBeGreaterThan(80)
  })
})

// ---------------------------------------------------------------- Abwechslung, Katalog, Karten, Fragen

describe('Bewegung in Abschnitten: Abwechslung, Katalog, Karten, Fragen', () => {
  it.each(LEVELS)('Stufe %i: viele Formen, keine zu häufig', (level) => {
    const forms: string[] = []
    for (let i = 0; forms.length < 400 && i < 8000; i++) {
      const ref = { level, seed: GENERATED_MIN + ((i * 104729) % (GENERATED_MAX - GENERATED_MIN)) }
      if (ofPart(ref)) forms.push(calcForm(PHYS_CALCS.generatedCalc(COURSE, ref)!))
    }
    const { distinct } = varietyStats(forms.slice(0, 200))
    const { maxShare } = varietyStats(forms)
    expect(distinct, `${distinct} Formen`).toBeGreaterThanOrEqual(65)
    expect(maxShare).toBeLessThanOrEqual(0.05)
  })

  it('Katalog: Baustein in allen drei Stufen, angekreuzt allein spielbar', () => {
    const { course } = courseById(COURSE)!
    expect(course.parts!.find((p) => p.id === PART)!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-abschnitte')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS) {
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set([PART]))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe(PART)
        else expect(physTopic(COURSE)!.bank.questions.find((q) => seed >= 500000 && q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe(PART)
      }
    }
  })

  it('Karten des Bausteins: Beispiele lassen sich bauen, gehören zur Karte und zeigen das Bild', () => {
    for (const id of ['phys-abschnitte', 'phys-abschnitte-diagramme', 'phys-abschnitte-senkrecht', 'phys-fahrt-grenzen']) {
      const card = cardById(id)!
      expect(card.topic).toBe(COURSE)
      expectRenderable(card.memo, id)
      expectRenderable(card.note!, id)
      for (const f of card.formulas) expect(latexProblem(f, { checkUgly: false }), `${id}: ${f}`).toBeNull()
      for (const e of card.examples) {
        if (!('phys' in e)) throw new Error('Physik-Karte ohne Physik-Beispiel')
        const calc = physCardExample(e.phys.course, e.phys.kind, e.phys.level, e.phys.seed, e.phys.sub)!
        expect(calc, id).not.toBeNull()
        expect(calc.task.cards, id).toContain(id)
        expect(calc.task.resultMotion, id).toBeDefined()
      }
    }
  })

  it('Fragen des Bausteins: Nummern ab 81 je Stufe, Zahlen nachgerechnet', () => {
    const { bank } = physTopic(COURSE)!
    const own = bank.questions.filter((q) => q.part === PART)
    expect(own.length).toBeGreaterThanOrEqual(12)
    for (const q of own) expect(q.no % 100, q.id).toBeGreaterThanOrEqual(81)
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(4)
    // Bus: 12 m/s am Ende des Anfahrens; falsch 6 (Mittel), 1,2 (Beschleunigung)
    expect(12 / 2).toBe(6)
    expect(12 / 10).toBe(1.2)
    // Traktor 40, erlaubt 100: 40; falsch 70, 60, 140
    expect(Math.min(40, 100)).toBe(40)
    expect([(40 + 100) / 2, 100 - 40, 40 + 100]).toEqual([70, 60, 140])
    // Radfahrerin 20 s mit 5 m/s, 10 s mit 8 m/s: 180 m; falsch 195 (6,5 · 30), 240 (8 · 30), 13, 150 (5 · 30)
    expect(5 * 20 + 8 * 10).toBe(180)
    expect([((5 + 8) / 2) * 30, 8 * 30, 5 + 8, 5 * 30]).toEqual([195, 240, 13, 150])
    // aus dem Stand mit 2 m/s² 10 s: 20 m/s, nicht 25; für 25 m/s bräuchte es 12,5 s
    expect(2 * 10).toBe(20)
    expect(25 / 2).toBe(12.5)
    // U-Bahn: 200 + 1200 + 200 = 1600; falsch 2000, 1200, 1000, 1400
    expect((20 / 2) * 20 + 20 * 60 + (20 / 2) * 20).toBe(1600)
    expect([20 * 100, 20 * 60, 10 * 100, 1200 + 200]).toEqual([2000, 1200, 1000, 1400])
    // Bremsen am Schirm: v wächst von −40 auf −5, also a > 0
    expect(-5 - -40).toBeGreaterThan(0)
  })
})

// ---------------------------------------------------------------- Katalogbeispiele (docs/PLAN-M10.md, seit Schritt 2b-2)

describe('Bewegung in Abschnitten: Katalogbeispiele', () => {
  const r1 = (x: number) => Math.round(x * 10) / 10
  it('1,5 m/s² zwölf Sekunden lang: v₁ = 18 m/s, als Strecke gerechnet 108, als Mittelwert 9; s₁ = 108 m, ohne ½ 216 m', () => {
    expect(1.5 * 12).toBe(18)
    expect(0.5 * 1.5 * 12).toBe(9)
    expect(0.5 * 1.5 * 12 ** 2).toBe(108)
    expect(1.5 * 12 ** 2).toBe(216)
  })
  it('Startwert, Zeit ab Start, Beschleunigung weitergerechnet: v₁ = 18 m/s, dann 20 s gleichförmig', () => {
    const v1 = 18
    const s2 = v1 * 20
    expect(s2).toBe(360)
    expect(v1 * (12 + 20)).toBe(576)
    expect(v1 * 20 + 0.5 * 1.5 * 20 ** 2).toBe(660)
    // zweimal beschleunigen: v₂ = v₁ + a₂ t₂, ohne Startwert nur a₂ t₂
    expect(v1 + 1 * 8).toBe(26)
    expect(1 * 8).toBe(8)
  })
  it('Anfahren, gleichförmig, Bremsen: 20 m/s, 20 s, 60 s, 20 s ergibt 1600 m; ganz mit 20 m/s 2000 m; ganze Strecke durch v gibt 80 s statt 60 s', () => {
    expect(10 * 20 + 20 * 60 + 10 * 20).toBe(1600)
    expect(20 * 100).toBe(2000)
    expect(1600 / 20).toBe(80)
    expect((1600 - 200 - 200) / 20).toBe(60)
  })
  it('Fallschirm: 4 s Fall 39,2 m/s; auf 60 m auf 5 m/s gebremst: a = +12,6 m/s² (nicht −12,6), bis zum Stillstand 12,8 m/s², mit (v − v_s)² 9,8 m/s²', () => {
    const v1 = G * 4
    expect(r1(v1)).toBe(39.2)
    const a2 = (v1 ** 2 - 25) / 120
    expect(r1(a2)).toBe(12.6)
    expect(r1(v1 ** 2 / 120)).toBe(12.8)
    expect(r1((v1 - 5) ** 2 / 120)).toBe(9.8)
    // Bremsdauer mit dem Mittel aus Anfangs- und Endgeschwindigkeit, bis zum Stillstand länger
    expect((2 * 60) / (v1 + 5)).toBeLessThan((2 * 60) / v1)
  })
  it('Rakete 40 m/s² für 1,5 s: Brennschluss bei 45 m in 60 m/s; Gipfel 228 m (ohne z₁ 183 m); Aufprall −67,0 m/s statt −60 m/s; Fall 6,8 s statt 6,1 s', () => {
    const v1 = 40 * 1.5
    const z1 = 0.5 * 40 * 1.5 ** 2
    expect([v1, z1]).toEqual([60, 45])
    const zMax = z1 + v1 ** 2 / (2 * G)
    expect(Math.round(zMax)).toBe(228)
    expect(Math.round(v1 ** 2 / (2 * G))).toBe(183)
    expect(r1(-Math.sqrt(2 * G * zMax))).toBe(-67)
    expect(r1(Math.sqrt((2 * zMax) / G))).toBe(6.8)
    expect(r1(v1 / G)).toBe(6.1)
  })
  it('Höchstgeschwindigkeit: a₁ = 1 m/s², |a₃| = 1 m/s², d = 1200 m, T = 80 s: v = 20 m/s; die andere Lösung 60 m/s bräuchte 120 s nur zum Anfahren und Bremsen', () => {
    const k = 1 / 2 + 1 / 2
    const disc = 80 ** 2 - 4 * k * 1200
    expect((80 - Math.sqrt(disc)) / (2 * k)).toBe(20)
    expect((80 + Math.sqrt(disc)) / (2 * k)).toBe(60)
    expect(60 / 1 + 60 / 1).toBeGreaterThan(80)
  })
  it('Zwei Grenzen: Traktor 40 km/h, 1,2 km Tempo 30 und 1,5 km Tempo 50: 30 und 40 km/h, 4,65 min; nur Vorgaben 4,2 min, nur Höchstwert 4,05 min, größere Grenze 3,6 min', () => {
    const t = (v1: number, v2: number) => (1.2 / v1 + 1.5 / v2) * 60
    expect(r1(t(30, 40) * 100) / 100).toBe(4.65)
    expect(r1(t(30, 50) * 10) / 10).toBe(4.2)
    expect(r1(t(40, 40) * 100) / 100).toBe(4.05)
    expect(r1(t(40, 50) * 10) / 10).toBe(3.6)
  })
  it('Späterer Start: Bus 30 min, Lkw 36 min, Bus 4 min später: 2 min Vorsprung; ohne Start 6 min, falsch herum 10 min', () => {
    expect(36 - (4 + 30)).toBe(2)
    expect(36 - 30).toBe(6)
    expect(36 - 30 + 4).toBe(10)
  })
})
