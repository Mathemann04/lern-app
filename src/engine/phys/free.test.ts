import { describe, expect, it } from 'vitest'
import type { GuidedStep } from '../guided/types.ts'
import { judgeNumber, judgeQuantity } from '../quantity/judge.ts'
import { readNumber } from '../quantity/numberDe.ts'
import { GENERATED_MAX, GENERATED_MIN, decodeSeed, questionSeed } from '../quiz/numbers.ts'
import { type Rational, parseDecimal, ratDiv, ratMul } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, physCardExample, physCourseEngine, physGenerators } from './engine.ts'
import { physErrorRule } from './errorRules.ts'
import { hasPhysFree } from './free.ts'
import { kindOf, physNumeric, unitChoices } from './quantity.ts'
import { unit } from './units.ts'

// Freier Modus der Physik (M10 Schritt 1a-3): Rechnungen mit Zahl als Ergebnis haben im letzten Schritt die Antwort zum
// Eintippen, die anderen keine. Die Lösung (auch so gerundet, wie sie als Antwort dasteht) gilt in jeder passenden Einheit
// als richtig, jeder Fehlerwert als sein Fehler, eine Einheit einer anderen Größe wird ausdrücklich genannt. Dazu: Auswahl
// der Aufgaben im freien Modus, Temperaturen mit eigener Toleranz.

const COURSE = 'phys-einheiten'
const LEVELS: readonly Level[] = [1, 2, 3]
const SAMPLES = 400
const engine = physCourseEngine(COURSE)

// Nummern erzeugter Rechnungen (10000 bis 499999)
const refs = (level: Level, count: number) => Array.from({ length: count }, (_, i) => ({ level, seed: GENERATED_MIN + ((7919 * i) % (GENERATED_MAX - GENERATED_MIN)) }))

// Zahl und Einheit (LaTeX) aus einer Antwort wie „$2{,}5 \cdot 10^{5}\,\mathrm{\mu A}$“; null bei etwas anderem
function quantityOf(content: string): { value: Rational; unit: string } | null {
  const m = /^\$(.+?)\\,(.+)\$$/.exec(content.trim())
  if (!m) return null
  const text = m[1]
    .replace(/\{,\}/g, ',')
    .replace(/\\cdot\s*10\^\{(-?\d+)\}/, 'e$1')
    .replace(/\s+/g, '')
  const value = readNumber(text)
  return value ? { value, unit: m[2].trim() } : null
}

const resultOf = (steps: readonly GuidedStep[]) => steps.at(-1)!

describe('Freier Modus der Physik: Antwort zum Eintippen', () => {
  for (const level of LEVELS) {
    it(`Stufe ${level}: nur Rechenarten mit free haben eine Zahl als Ergebnis, im letzten Schritt`, () => {
      for (const ref of refs(level, SAMPLES)) {
        const generator = PHYS_CALCS.generatorOf(COURSE, ref)!
        const task = PHYS_CALCS.generatedCalc(COURSE, ref)!.task
        const where = `${level}-${ref.seed} ${generator.kind}`
        expect(hasPhysFree(task), where).toBe(generator.free === true)
        if (!generator.free) expect(task.steps.some((s) => s.numeric), where).toBe(false)
        expect(engine.hasFreeTask(ref), where).toBe(generator.free === true)
      }
    })

    it(`Stufe ${level}: Lösung in jeder passenden Einheit richtig, auch gerundet; jeder Fehlerwert ist sein Fehler`, () => {
      for (const ref of refs(level, SAMPLES)) {
        if (!engine.hasFreeTask(ref)) continue
        const task = PHYS_CALCS.generatedCalc(COURSE, ref)!.task
        const step = resultOf(task.steps)
        const answer = step.numeric!
        const where = `${level}-${ref.seed} ${step.id}`
        const units = answer.units ?? []
        const same = units.filter((u) => u.factor)
        // genaue Lösung in der Einheit der Lösung und umgerechnet in jede passende Einheit zum Antippen
        if (units.length === 0) expect(judgeQuantity(answer.value, null, answer).kind, where).toBe('correct')
        for (const u of same) expect(judgeQuantity(ratDiv(answer.value, u.factor!), u.id, answer).kind, `${where} in ${u.id}`).toBe('correct')
        // die Lösung so, wie sie als richtige Antwort dasteht (gerundet), in ihrer Einheit
        const shown = quantityOf(step.choices.find((c) => c.correct)!.content)
        if (shown) {
          const id = units.length > 0 ? units.find((u) => u.latex === shown.unit)?.id : null
          expect(id, `${where}: Einheit ${shown.unit} unter den Knöpfen`).not.toBeUndefined()
          expect(judgeQuantity(shown.value, id ?? null, answer).kind, `${where}: ${shown.unit}`).toBe('correct')
        }
        // weitere richtige Werte (gerundetes Zwischenergebnis, Abnahme mit Vorzeichen)
        for (const v of answer.also ?? []) expect(judgeNumber(v, answer).kind, `${where}: auch richtig`).toBe('correct')
        // jeder Fehlerwert ist sein Fehler, in jeder passenden Einheit, und hat einen Text
        expect(answer.wrongs.length, where).toBeGreaterThan(0)
        for (const w of answer.wrongs) {
          expect(judgeNumber(w.value, answer), `${where}: ${w.rule}`).toEqual({ kind: 'error', rule: w.rule })
          for (const u of same) expect(judgeQuantity(ratDiv(w.value, u.factor!), u.id, answer), `${where}: ${w.rule} in ${u.id}`).toEqual({ kind: 'error', rule: w.rule })
          expect(w.why?.detailed, `${where}: ${w.rule}`).toBe(physErrorRule(w.rule).why.detailed)
        }
        // die falschen Antworten der Auswahl: eingetippt ein typischer Fehler; richtig nur, was auf drei gültige Ziffern gerundet
        // gleich ist (273 statt 273,15) oder bei eng beieinander liegenden Messwerten innerhalb der Toleranz (die Mitte zwischen
        // kleinstem und größtem Wert statt des Mittelwerts, Schritt 1b-2a)
        for (const c of step.choices.filter((x) => !x.correct)) {
          const q = quantityOf(c.content)
          if (!q) continue
          const id = units.length > 0 ? (units.find((u) => u.latex === q.unit)?.id ?? null) : null
          if (units.length > 0 && id === null) continue
          const verdict = judgeQuantity(q.value, id, answer)
          if (verdict.kind === 'correct') expect(['phys-temp-273', 'phys-mittel-min-max'], `${where}: ${c.content}`).toContain(c.errorRuleId)
          else expect(verdict.kind, `${where}: ${c.content}`).toBe('error')
        }
        // Einheiten anderer Größen: ausdrücklich genannt, mit beiden Namen
        for (const u of units.filter((x) => !x.factor)) {
          const verdict = judgeQuantity(answer.value, u.id, answer)
          expect(verdict.kind, `${where}: ${u.id}`).toBe('unit')
          expect(verdict.kind === 'unit' && verdict.note, `${where}: ${u.id}`).toMatch(/^Gesucht ist (eine|ein) .+, \$.+\$ ist die Einheit (einer|eines) .+\.$/)
        }
        if (units.length > 0) {
          expect(new Set(units.map((u) => u.id)).size, where).toBe(units.length)
          expect(same.length, where).toBeGreaterThanOrEqual(2)
        }
      }
    })
  }

  it('Bild „drei Skalen“ nur, wenn es keinen Zwischenschritt verrät; Tipp aus dem ersten Schritt', () => {
    let pictures = 0
    for (const level of LEVELS)
      for (const ref of refs(level, 300)) {
        if (!engine.hasFreeTask(ref)) continue
        const free = engine.prepareFree(ref)
        const plan = engine.planGuidedTask(ref)
        expect(free.quantity, `${level}-${ref.seed}`).toBeDefined()
        expect(plan.ruleHint?.short, `${level}-${ref.seed}`).toBe(plan.steps[0].hint)
        const thermo = free.quantity!.thermo
        if (thermo) {
          pictures++
          expect(thermo.shown, `${level}-${ref.seed}`).toHaveLength(1)
          expect(thermo.asked, `${level}-${ref.seed}`).not.toBeNull()
        }
      }
    expect(pictures).toBeGreaterThan(0)
  })

  it('Rückmeldungen: richtig, „fast“ (zählt nicht als Fehler), typischer Fehler mit Namen, falsche Einheit, falsch', () => {
    const ref = refs(3, 2000).find((r) => PHYS_CALCS.generatorOf(COURSE, r)?.kind === 'vorsatz-formel')!
    const free = engine.prepareFree(ref)
    const answer = free.quantity!.answer
    const si = answer.units!.find((u) => u.factor && u.latex === answer.unit)!
    const other = answer.units!.find((u) => !u.factor)!
    expect(free.checkQuantity!(answer.value, si.id)).toEqual({ kind: 'correct', title: 'Richtig!' })
    expect(free.checkQuantity!(ratMul(answer.value, parseDecimal('1,02')!), si.id).kind).toBe('unfinished')
    const wrong = answer.wrongs[0]
    const verdict = free.checkQuantity!(wrong.value, si.id)
    expect(verdict.kind).toBe('wrong')
    expect(verdict.error?.id).toBe(wrong.rule)
    expect(verdict.error?.name).toBe(physErrorRule(wrong.rule).name)
    const unitVerdict = free.checkQuantity!(answer.value, other.id)
    expect(unitVerdict.title).toBe('Falsche Einheit.')
    expect(unitVerdict.message).toMatch(/^Gesucht ist/)
    expect(free.checkQuantity!(ratMul(answer.value, parseDecimal('1,5')!), si.id).title).toBe('Das stimmt noch nicht.')
  })

  it('Wissensfragen und Rechnungen ohne Zahl als Ergebnis gibt es nicht frei', () => {
    expect(engine.hasFreeTask({ level: 1, seed: questionSeed(101, 0) })).toBe(false)
    const ref = refs(2, 400).find((r) => PHYS_CALCS.generatorOf(COURSE, r)?.kind === 'einheit-formel')!
    expect(engine.hasFreeTask(ref)).toBe(false)
    expect(() => engine.prepareFree(ref)).toThrow()
  })
})

describe('Freier Modus der Physik: Auswahl der Aufgaben', () => {
  let seq = 0
  const seeded = physCourseEngine(COURSE, () => ((seq = (seq * 9301 + 49297) % 233280) / 233280))

  it('zieht frei nur Rechnungen mit Zahl als Ergebnis, aus den angekreuzten Bausteinen', () => {
    for (const level of LEVELS) {
      expect(seeded.hasFree(level)).toBe(true)
      for (let i = 0; i < 60; i++) {
        const seed = seeded.nextSeed(level, undefined, undefined, true)
        expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })?.free, `${level}-${seed}`).toBe(true)
        const only = seeded.nextSeed(level, undefined, new Set(['temperatur']), true)
        expect(PHYS_CALCS.generatorOf(COURSE, { level, seed: only })?.part, `${level}-${only}`).toBe('temperatur')
      }
    }
  })

  it('„Einheiten prüfen“ allein hat nichts zum Eintippen: frei geht es geführt mit diesem Baustein weiter, nie mit einem anderen', () => {
    const parts = new Set(['pruefen'])
    for (const level of LEVELS)
      for (let i = 0; i < 60; i++) {
        const seed = seeded.nextSeed(level, undefined, parts, true)
        const decoded = decodeSeed(seed)
        // eine Rechnung des Bausteins oder eine seiner Wissensfragen
        if (decoded?.kind === 'generated') expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })?.part, `${level}-${seed}`).toBe('pruefen')
        else expect(decoded?.kind === 'question' && seeded.questionNos(level, parts).includes(decoded.no), `${level}-${seed}`).toBe(true)
        expect(seeded.hasFreeTask({ level, seed }), `${level}-${seed}`).toBe(false)
      }
  })

  it('jede Rechenart mit Zahl als Ergebnis ist frei, die anderen nicht', () => {
    const free = physGenerators(COURSE)
      .filter((g) => g.free)
      .map((g) => g.kind)
    expect(free.sort()).toEqual(['mittelwert', 'standardabweichung', 'temp-differenz', 'temp-fahrenheit', 'temp-kelvin', 'temp-kette', 'umrechnen', 'vorsatz-ablesen', 'vorsatz-formel', 'vorsatz-potenz', 'vorsatz-wechsel'])
  })
})

describe('Einheiten zum Antippen und Toleranz', () => {
  it('passende Einheiten rechnen um, andere Größen tragen beide Namen', () => {
    const units = unitChoices('m', ['m', 'km', 's', 'm/s'])
    expect(units.map((u) => u.id)).toEqual(['m', 'km', 's', 'm/s'])
    const answer = physNumeric(parseDecimal('750')!, [], String.raw`\mathrm{m}`, { units })
    expect(judgeQuantity(parseDecimal('750')!, 'm', answer).kind).toBe('correct')
    expect(judgeQuantity(parseDecimal('0,75')!, 'km', answer).kind).toBe('correct')
    expect(judgeQuantity(parseDecimal('0,75')!, 'm', answer).kind).toBe('wrong')
    expect(judgeQuantity(parseDecimal('750')!, 's', answer)).toEqual({ kind: 'unit', note: String.raw`Gesucht ist eine Länge, $\mathrm{s}$ ist die Einheit einer Zeit.` })
    expect(judgeQuantity(parseDecimal('750')!, 'm/s', answer)).toEqual({ kind: 'unit', note: String.raw`Gesucht ist eine Länge, $\mathrm{m/s}$ ist die Einheit einer Geschwindigkeit.` })
    expect(unitChoices('J', ['N'], 'eine Arbeit')[0].note).toBe(String.raw`Gesucht ist eine Arbeit, $\mathrm{N}$ ist die Einheit einer Kraft.`)
    expect(unitChoices('Hz', ['kHz'])[0].words).toBe('Kilohertz')
  })

  it('kennt die Namen der Größen zu allen Einheiten der Formeln mit Vorsätzen', () => {
    for (const u of ['W', 'J', 'N', 'Hz', 's', 'kg', 'm', 'm/s', 'm/s^2', 'Pa', 'K', 'rad/s']) expect(kindOf(unit(u)), u).not.toBeNull()
    expect(kindOf(unit('Hz'))?.nom).toBe('eine Frequenz')
    expect(kindOf(unit('rad/s'))?.nom).toBe('eine Winkelgeschwindigkeit')
  })

  it('Temperaturen: richtig bis 0,5 % oder 0,05 Grad, ein vergessenes „+ 32“ ist auch bei 600 °C ein Fehler', () => {
    // die Bremsscheibe mit 600 °C (Situation „bremse“), gebaut wie ein Beispiel auf einer Lernkarte; nicht über die
    // Nummern gesucht, die sich mit jedem neuen Baustein verschieben
    const task = Array.from({ length: 40 }, (_, seed) => physCardExample(COURSE, 'temp-fahrenheit', 3, seed, 'bremse')?.task).find((t) => t?.functionLatex?.startsWith('600\\,'))
    expect(task, '600 °C kommt auf Klausurniveau vor').toBeDefined()
    const answer = resultOf(task!.steps).numeric!
    const d = (t: string) => parseDecimal(t)!
    expect(judgeNumber(d('1112'), answer).kind).toBe('correct')
    // auf drei gültige Ziffern gerundet
    expect(judgeNumber(d('1110'), answer).kind).toBe('correct')
    expect(judgeNumber(d('1080'), answer)).toEqual({ kind: 'error', rule: 'phys-temp-32-vergessen' })
    expect(judgeNumber(d('1100'), answer).kind).toBe('close')
    // nahe 0 °C zählt der feste Betrag: −0,15 °C (273 K) ist mit 0 °C gerechnet der Fehler „273 statt 273,15“
    const minus = physNumeric(d('-0,15'), [{ rule: 'phys-temp-273', value: d('0') }], String.raw`{}^\circ\mathrm{C}`, { tolerance: answer.tolerance })
    expect(judgeNumber(d('-0,15'), minus).kind).toBe('correct')
    expect(judgeNumber(d('-0,2'), minus).kind).toBe('correct')
    expect(judgeNumber(d('0'), minus)).toEqual({ kind: 'error', rule: 'phys-temp-273' })
    expect(judgeNumber(d('-0,3'), minus).kind).toBe('close')
  })

  it('Temperaturänderung: sinkt die Temperatur, zählt die Änderung auch mit Vorzeichen; steigt sie, nur positiv', () => {
    let falling = 0
    let rising = 0
    for (const level of [2, 3] as const)
      for (const ref of refs(level, 600)) {
        if (PHYS_CALCS.generatorOf(COURSE, ref)?.kind !== 'temp-differenz') continue
        const task = PHYS_CALCS.generatedCalc(COURSE, ref)!.task
        const answer = resultOf(task.steps).numeric!
        const negative = ratMul(answer.value, parseDecimal('-1')!)
        const sinks = resultOf(task.steps).question.includes('sinkt')
        if (sinks) falling++
        else rising++
        expect(judgeNumber(answer.value, answer).kind, `${level}-${ref.seed}`).toBe('correct')
        expect(judgeNumber(negative, answer).kind, `${level}-${ref.seed}`).toBe(sinks ? 'correct' : 'wrong')
      }
    expect(falling).toBeGreaterThan(0)
    expect(rising).toBeGreaterThan(0)
  })

  it('Kette über Celsius: mit der auf drei gültige Ziffern gerundeten Temperatur in Grad Celsius weitergerechnet ist richtig', () => {
    // 250 K = −23,15 °C = −9,67 °F; gerundet −23,2 °C ergibt −9,76 °F
    const ref = refs(3, 4000).find((r) => {
      if (PHYS_CALCS.generatorOf(COURSE, r)?.kind !== 'temp-kette') return false
      return PHYS_CALCS.generatedCalc(COURSE, r)!.task.functionLatex!.startsWith('250\\,\\mathrm{K}')
    })
    expect(ref, '250 K kommt auf Klausurniveau vor').toBeDefined()
    const answer = resultOf(PHYS_CALCS.generatedCalc(COURSE, ref!)!.task.steps).numeric!
    expect(judgeNumber(parseDecimal('-9,67')!, answer).kind).toBe('correct')
    expect(judgeNumber(parseDecimal('-9,76')!, answer).kind).toBe('correct')
    expect(judgeNumber(parseDecimal('-9,55')!, answer).kind).toBe('close')
    // mit 273 statt 273,15: −23 °C, also −9,4 °F
    expect(judgeNumber(parseDecimal('-9,4')!, answer)).toEqual({ kind: 'error', rule: 'phys-temp-273' })
  })
})
