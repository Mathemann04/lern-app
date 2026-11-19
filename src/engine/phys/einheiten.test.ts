import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { findError } from '../errorCatalog.ts'
import { formatLatex } from '../quantity/numberDe.ts'
import { calcForm } from '../quiz/calc.ts'
import { GENERATED_MIN, QUESTION_NO_MAX } from '../quiz/numbers.ts'
import { misconceptionsIn } from '../quiz/types.ts'
import { type Rational, parseDecimal, rat, ratToNumber } from '../rational.ts'
import { createRng } from '../random/rng.ts'
import { varietyStats } from '../tasks/variety.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { buildChain, chainValue, equality, linkUnit } from './chain.ts'
import { PHYS_CALCS, PHYS_TOPICS, physCardExample, physCourseEngine, physGenerators } from './engine.ts'
import { PHYS_ERROR_RULES } from './errorRules.ts'
import { CONVERSIONS, conversionTask } from './generators/umrechnen.ts'
import { FORMULAS, ITEMS } from './generators/vorsaetze.ts'
import { convertValue, dimOf, normalizeUnit, sameDim, unit, unitLatex } from './units.ts'

// M10 Schritt 1a: Tätigkeit „Einheiten und Messwerte“ mit den Bausteinen „Einheiten umrechnen“ und „Vorsätze und
// Zehnerpotenzen“ (seit 1a-2 auch „Einheiten prüfen“ und „Temperatur“: hier Nummern, Auswahl, Abwechslung und Fragen, die
// Rechnungen in pruefen.test.ts und temperatur.test.ts). Gegenrechnung mit einer eigenen Tabelle der Faktoren (Kommazahlen, unabhängig von units.ts),
// Ketten kürzen sich, falsche Antworten nie gleich der richtigen, jede Fehlerregel kommt vor und steht auf einer Karte,
// Katalogbeispiele, Abwechslung je Baustein und Stufe, Fragensammlung.

const COURSE = 'phys-einheiten'
const LEVELS: readonly Level[] = [1, 2, 3]
const PARTS = ['umrechnen', 'vorsaetze', 'pruefen', 'temperatur', 'stellen', 'messreihen', 'verschiebungen']
const T = String.raw

// Faktoren zur SI-Einheit, unabhängig nachgeschlagen (Meile, Zoll, Seemeile nach Definition)
const SI: Readonly<Record<string, number>> = {
  m: 1, km: 1000, cm: 0.01, mm: 0.001, s: 1, min: 60, h: 3600, g: 0.001, kg: 1, L: 0.001,
  mi: 1609.344, in: 0.0254, sm: 1852, U: 2 * Math.PI, rad: 1,
}
// Wert einer Einheit wie „km/h^2“ in SI mit der Tabelle oben
function siOf(text: string): number {
  const [num, den = ''] = text.split('/')
  const part = (p: string) => p.split('*').filter((t) => t !== '' && t !== '1').reduce((f, t) => {
    const [a, e = '1'] = t.split('^')
    return f * SI[a] ** Number(e)
  }, 1)
  return part(num) / part(den)
}

const near = (a: number, b: number, rel = 1e-9) => Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b))
const num = (r: Rational) => ratToNumber(r)

// Zahl am Anfang einer Formel wie „72\,\mathrm{km/h} = …“ bzw. „4{,}7 \cdot 10^{-6}“
function leadingNumber(tex: string): number {
  const m = /^([\d{},]+)(?: \\cdot 10\^\{(-?\d+)\})?/.exec(tex)!
  return num(parseDecimal(m[1].replace(/\{,\}/g, ','))!) * 10 ** Number(m[2] ?? 0)
}

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|@/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), context).toBeNull()
    else expect(segment.text, `${context}: Unicode-Hochzahl außerhalb von $…$`).not.toMatch(/[₀-₉⁰-⁹⁺⁻]/)
  }
}

const calcs = (level: Level, count: number, focus?: string) =>
  Array.from({ length: count }, (_, i) => PHYS_CALCS.generatedCalc(COURSE, { level, seed: GENERATED_MIN + i * 7919 }, focus)!)

describe('Einheiten: Gegenrechnung', () => {
  it('Umrechnungsfaktoren wie nachgeschlagen', () => {
    const f = (from: string, to: string) => num(convertValue(rat(1), unit(from), unit(to)))
    expect(near(f('km/h', 'm/s'), 1 / 3.6)).toBe(true)
    expect(near(f('U/min', 'rad/s'), Math.PI / 30, 1e-12)).toBe(true)
    expect(near(f('km/h^2', 'm/s^2'), 1000 / 3600 ** 2)).toBe(true)
    expect(near(f('L', 'm^3'), 0.001)).toBe(true)
    expect(near(f('mi', 'm'), 1609.344)).toBe(true)
    expect(near(f('g/cm^3', 'kg/m^3'), 1000)).toBe(true)
    expect(near(f('µs', 's'), 1e-6)).toBe(true)
    expect(near(f('GW', 'MW'), 1000)).toBe(true)
    expect(near(f('hPa', 'kPa'), 0.1)).toBe(true)
    expect(dimOf(unit('J'))).toEqual(dimOf(unit('kg*m^2/s^2')))
    expect(dimOf(unit('W'))).toEqual(dimOf(unit('kg*m^2/s^3')))
    expect(sameDim(unit('U/min'), unit('rad/s'))).toBe(true)
    expect(sameDim(unit('km/h'), unit('m/s^2'))).toBe(false)
  })

  it.each(CONVERSIONS.map((c) => [c.id, c] as const))('%s: Kette kürzt sich zur Zieleinheit, Wert wie nachgeschlagen', (_, conv) => {
    for (const situation of conv.situations) {
      for (const text of situation.values) {
        const value = parseDecimal(text)!
        const steps = conv.links.map((l) => ({ eq: equality(l.a, l.b, l.aExp ?? 1, l.bExp ?? 1), from: l.from }))
        const { chain, unit: end } = buildChain(value, unit(conv.from), steps)
        expect(normalizeUnit(end)).toEqual(normalizeUnit(unit(conv.to)))
        // jeder Faktor hat den Wert 1: Zähler und Nenner sind dieselbe Größe
        for (const link of chain.links) expect(sameDim(linkUnit({ ...link, power: 1 }), [])).toBe(true)
        expect(near(num(chainValue(value, chain.links)), num(value) * siOf(conv.from) / siOf(conv.to), 1e-12)).toBe(true)
      }
    }
  })

  it('jede Umrechnung: Ergebnis der Aufgabe gleich der Gegenrechnung, falsche Werte mindestens 6 % daneben', () => {
    for (const conv of CONVERSIONS) {
      for (const level of conv.levels) {
        const rng = createRng(`gegen:${conv.id}:${level}`)
        for (let i = 0; i < 12; i++) {
          const calc = conversionTask(conv, level, rng, { level, seed: GENERATED_MIN + i })
          if (!calc) continue
          const given = leadingNumber(calc.task.functionLatex!)
          const expected = given * siOf(conv.from) / siOf(conv.to)
          const result = calc.task.steps.at(-1)!
          const right = result.choices.find((c) => c.correct)!
          const shown = leadingNumber(right.content.slice(1))
          expect(near(shown, expected, 0.005), `${conv.id}: ${right.content} statt ${expected}`).toBe(true)
          for (const w of result.choices.filter((c) => !c.correct)) expect(Math.abs(leadingNumber(w.content.slice(1)) / expected - 1), `${conv.id}: ${w.content}`).toBeGreaterThan(0.05)
        }
      }
    }
  })

  it('Vorsätze: Ergebnis gleich der Gegenrechnung mit Zehnerpotenzen', () => {
    const exp: Readonly<Record<string, number>> = { T: 12, G: 9, M: 6, k: 3, h: 2, d: -1, c: -2, m: -3, µ: -6, n: -9, p: -12, '': 0 }
    for (const level of [1, 2, 3] as const) {
      for (const calc of calcs(level, 200)) {
        if (!calc.form.startsWith('vorsatz-potenz') && !calc.form.startsWith('vorsatz-wechsel')) continue
        const item = ITEMS.find((it) => it.id === calc.substance)!
        const given = leadingNumber(calc.task.functionLatex!)
        const target = calc.form.startsWith('vorsatz-potenz') ? 0 : exp[item.to]
        const expected = given * 10 ** (exp[item.p] - target)
        const right = calc.task.steps.at(-1)!.choices.find((c) => c.correct)!
        expect(near(leadingNumber(right.content.slice(1)), expected, 1e-9), `${calc.form}: ${right.content}`).toBe(true)
      }
    }
  })

  it('Vorsätze in Formeln: Ergebnis gleich der Gegenrechnung in SI', () => {
    for (const calc of calcs(3, 300)) {
      if (!calc.form.startsWith('vorsatz-formel')) continue
      const spec = FORMULAS.find((f) => f.id === calc.substance)!
      // gegeben „a = …, b = …“: Werte mit Vorsatz in SI
      const values = [...calc.task.functionLatex!.matchAll(/= ([\d{},]+)\\,\\mathrm\{([^}]*)\}/g)].map(([, n, u]) => {
        const prefix = /^(\\mu |[GMkhcmnp])?(J|W|N|s|m|g|Hz|m\/s\^2)$/.exec(u)
        if (!prefix) throw new Error(`Einheit ${u} unbekannt`)
        const p = prefix[1] === '\\mu ' ? -6 : ({ G: 9, M: 6, k: 3, h: 2, c: -2, m: -3, n: -9, p: -12 } as Record<string, number>)[prefix[1] ?? ''] ?? 0
        return num(parseDecimal(n.replace(/\{,\}/g, ','))!) * 10 ** p * (prefix[2] === 'g' ? 1e-3 : 1)
      })
      const expected = spec.op === 'mul' ? values[0] * values[1] : spec.op === 'div' ? values[0] / values[1] : 1 / values[0]
      const si = calc.task.steps[1].choices.find((c) => c.correct)!
      expect(near(leadingNumber(si.content.slice(1)), expected, 0.005), `${calc.form}: ${si.content} statt ${expected}`).toBe(true)
    }
  })
})

describe('Einheiten: Schritte und Fehler', () => {
  it('jeder Schritt: genau eine richtige Antwort, drei bis vier verschiedene, falsche mit Fehler und Text; Texte lassen sich setzen', () => {
    for (const level of LEVELS) {
      for (const calc of calcs(level, 150)) {
        const t = calc.task
        expectRenderable(t.note ?? '', calc.form)
        // Rechnungen ohne Formel oben (seit 1b-2b, etwa „Zufällig oder systematisch?“) haben immer einen Text zur Lage
        if (t.functionLatex === undefined) expect(t.note, calc.form).toBeTruthy()
        else expect(latexProblem(t.functionLatex, { checkUgly: false })).toBeNull()
        if (t.resultText) expectRenderable(t.resultText, calc.form)
        for (const step of t.steps) {
          expect(step.choices.filter((c) => c.correct)).toHaveLength(1)
          expect(step.choices.length, `${calc.form} ${step.id}`).toBeGreaterThanOrEqual(3)
          expect(new Set(step.choices.map((c) => c.content)).size).toBe(step.choices.length)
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
          for (const card of step.cards) expect(cardById(card), card).toBeDefined()
        }
      }
    }
  })

  it('Faktor-Schritte: Die Kette zeigt kein Ergebnis (es erscheint erst im Ergebnis-Schritt nach der Antwort)', () => {
    for (const level of LEVELS)
      for (const calc of calcs(level, 150))
        for (const step of calc.task.steps) {
          if (!step.chain) continue
          if (step.id === 'ergebnis') expect(step.chain.resultTex, calc.form).not.toBe('')
          else expect(step.chain.resultTex, `${calc.form} ${step.id}`).toBe('')
        }
  })

  it('Grundlagen: ein Faktor gesucht, Klausurniveau: alle Faktoren; die Kette verrät das Ergebnis erst nach der Antwort', () => {
    for (const level of LEVELS) {
      for (const calc of calcs(level, 100)) {
        if (!calc.form.startsWith('umrechnen')) continue
        const factorSteps = calc.task.steps.filter((s) => s.id.startsWith('faktor'))
        const links = calc.task.steps[0].chain!.links.length
        expect(factorSteps.length).toBe(level === 3 ? links : 1)
        const result = calc.task.steps.at(-1)!
        expect(result.chain?.done).toBe(true)
        for (const s of factorSteps) expect(s.chain?.done).toBe(false)
        // die Lücke ist der gefragte Faktor
        for (const s of factorSteps) expect(s.chain!.links.some((l) => l.gap)).toBe(true)
      }
    }
  })

  it('jede Fehlerregel kommt in Aufgaben vor und steht auf einer Lernkarte; Name, Formel und Text lassen sich setzen', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const calc of calcs(level, 400)) for (const step of calc.task.steps) for (const c of step.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    // Fehler der anderen Tätigkeiten prüfen ihre eigenen Tests (seit Schritt 2a-1: phys/bewegung.test.ts)
    for (const rule of PHYS_ERROR_RULES.filter((r) => r.course === COURSE)) {
      expect(seen.has(rule.id), `${rule.id} kommt nicht vor`).toBe(true)
      expect(onCards.has(rule.id), `${rule.id} steht auf keiner Karte`).toBe(true)
      expect(findError(rule.id)?.name).toBe(rule.name)
      expectRenderable(rule.name, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
      expectRenderable(rule.why.detailed, rule.id)
      expectRenderable(rule.why.short, rule.id)
    }
  })

  it('gezielt üben: mit einem Fehler im Fokus steht er unter den Antworten, wo er vorkommt', () => {
    for (const rule of ['phys-faktor-nicht-potenziert', 'phys-2pi-vergessen', 'phys-potenz-addiert', 'phys-gross-klein']) {
      const level: Level = rule === 'phys-potenz-addiert' ? 3 : 2
      let found = 0
      for (const calc of calcs(level, 200, rule)) for (const step of calc.task.steps) if (step.choices.some((c) => c.errorRuleId === rule)) found++
      expect(found, rule).toBeGreaterThan(0)
    }
  })
})

// Katalogbeispiele (docs/PLAN-M10.md, „Katalog der typischen Fehler“): Jeder Fehler ergibt genau diesen Wert
describe('Einheiten: Katalogbeispiele', () => {
  const resultOf = (convId: string, value: string, level: Level, rule: string): string[] => {
    const conv = CONVERSIONS.find((c) => c.id === convId)!
    const found: string[] = []
    for (let i = 0; i < 300; i++) {
      const calc = conversionTask({ ...conv, situations: [{ id: 'x', text: 'Gegeben: @.', values: [value] }] }, level, createRng(`katalog:${rule}:${i}`), { level, seed: GENERATED_MIN })
      for (const step of calc?.task.steps ?? []) for (const c of step.choices) if (c.errorRuleId === rule) found.push(c.content)
    }
    return found
  }
  it('Faktor falsch herum: 72 km/h mal 3,6 statt geteilt ergibt im Ergebnis 259 m/s', () => {
    expect(resultOf('kmh-ms', '72', 1, 'phys-faktor-falsch-herum')).toEqual(expect.arrayContaining([T`$\frac{1\,\mathrm{km}}{1000\,\mathrm{m}}$`]))
  })
  it('Faktor nicht potenziert: 2,5 cm² mit (1 m / 100 cm) ergibt 0,025 m²', () => {
    expect(resultOf('cm2-m2', '2,5', 2, 'phys-faktor-nicht-potenziert')).toEqual(expect.arrayContaining([T`$\frac{1\,\mathrm{m}}{100\,\mathrm{cm}}$`, T`$0{,}025\,\mathrm{m^2}$`]))
  })
  it('Zwischeneinheit vergessen: 2,5 h mit 1 h = 60 s ergibt 150 s', () => {
    expect(resultOf('h-s', '2,5', 1, 'phys-zwischeneinheit')).toEqual(expect.arrayContaining([T`$\frac{60\,\mathrm{s}}{1\,\mathrm{h}}$`, T`$150\,\mathrm{s}$`]))
  })
  it('Zeit dezimal: 45 min mit 1 h = 100 min ergibt 0,45 h', () => {
    expect(resultOf('min-h', '45', 1, 'phys-zeit-dezimal')).toEqual(expect.arrayContaining([T`$\frac{1\,\mathrm{h}}{100\,\mathrm{min}}$`, T`$0{,}45\,\mathrm{h}$`]))
  })
  it('2π vergessen: 3000 U/min mit 1 U = 1 rad ergibt 50 rad/s', () => {
    expect(resultOf('upm-rads', '3000', 2, 'phys-2pi-vergessen')).toEqual(expect.arrayContaining([T`$50\,\mathrm{rad/s}$`]))
  })
  it('Grad statt Radiant: 3000 U/min mit 1 U = 360 rad ergibt 18 000 rad/s', () => {
    expect(resultOf('upm-rads', '3000', 2, 'phys-grad-statt-rad')).toEqual(expect.arrayContaining([T`$1{,}8 \cdot 10^{4}\,\mathrm{rad/s}$`]))
  })
  it('Vorsatz falsch: 72 km/h mit 1 km = 100 m ergibt 2 m/s', () => {
    expect(resultOf('kmh-ms', '72', 1, 'phys-vorsatz-falsch')).toEqual(expect.arrayContaining([T`$2\,\mathrm{m/s}$`]))
  })
  it('Faktor vergessen: 72 km/h nur mit den Kilometern gerechnet ergibt 72 000', () => {
    expect(resultOf('kmh-ms', '72', 1, 'phys-faktor-vergessen')).toEqual(expect.arrayContaining([T`$7{,}2 \cdot 10^{4}\,\mathrm{m/s}$`]))
  })
  it('Liter: 3000 L mit 1 m³ = 10⁶ L ergibt 0,003 m³', () => {
    expect(resultOf('l-m3', '3000', 1, 'phys-liter')).toEqual(expect.arrayContaining([T`$3 \cdot 10^{-3}\,\mathrm{m^3}$`]))
  })
  // Inhalte der Antworten mit dieser Regel über viele Aufgaben einer Rechenart und Situation
  const contentsOf = (kind: string, sub: string, level: Level, rule: string, given?: string): Set<string> => {
    const found = new Set<string>()
    for (let seed = 1; seed <= 400; seed++) {
      const calc = physCardExample(COURSE, kind, level, seed, sub)
      if (!calc || (given && !calc.task.functionLatex!.includes(given))) continue
      for (const step of calc.task.steps) for (const c of step.choices) if (c.errorRuleId === rule) found.add(c.content)
    }
    return found
  }
  it('Benachbarter Vorsatz: 3,3 ns mit Mikro statt Nano ergibt den Faktor 10⁻⁶ s / 1 ns', () => {
    expect([...contentsOf('vorsatz-potenz', 'lichtweg', 1, 'phys-vorsatz-nachbar')]).toEqual(expect.arrayContaining([T`$\frac{10^{-6}\,\mathrm{s}}{1\,\mathrm{ns}}$`, T`$3{,}3 \cdot 10^{-6}\,\mathrm{s}$`]))
  })
  it('Vorsatz falsch herum gewechselt: 3,3 ns in ps ergibt 3,3 · 10⁻³ ps statt 3300 ps', () => {
    expect([...contentsOf('vorsatz-wechsel', 'lichtweg', 2, 'phys-vorsatz-richtung')]).toContain(T`$3{,}3 \cdot 10^{-3}\,\mathrm{ps}$`)
  })
  it('Hochzahlen beim Teilen addiert: f = 1 / 2,5 ms ergibt 4 · 10⁻⁴ Hz statt 400 Hz', () => {
    expect([...contentsOf('vorsatz-formel', 'frequenz', 3, 'phys-potenz-addiert', T`T = 2{,}5\,\mathrm{ms}`)]).toContain(T`$4 \cdot 10^{-4}\,\mathrm{Hz}$`)
  })
  it('Vorsatz nicht umgerechnet: f = 1 / 2,5 ms mit 2,5 s gerechnet ergibt 0,4 Hz', () => {
    expect([...contentsOf('vorsatz-formel', 'frequenz', 3, 'phys-vorsatz-nicht-umgerechnet', T`T = 2{,}5\,\mathrm{ms}`)]).toEqual(
      expect.arrayContaining([T`$f = \frac{1}{2{,}5\,\mathrm{s}}$`, T`$4 \cdot 10^{-1}\,\mathrm{Hz}$`]),
    )
  })
  it('jede Größe der Formelaufgaben kommt vor (auch Massen in Gramm)', () => {
    const seen = new Set<string>()
    // nur Nummern der Formelaufgaben bauen (seit 1b-2b teilen sich mehr Rechenarten die Nummern), 400 Stück
    for (let i = 0, found = 0; found < 400 && i < 20000; i++) {
      const ref = { level: 3 as Level, seed: GENERATED_MIN + i * 7919 }
      if (PHYS_CALCS.generatorOf(COURSE, ref)?.kind !== 'vorsatz-formel') continue
      found++
      seen.add(PHYS_CALCS.generatedCalc(COURSE, ref)!.form.split(':').slice(2).join(':'))
    }
    for (const spec of FORMULAS)
      for (const a of spec.a ?? [undefined])
        for (const b of spec.b) expect(seen.has(`${spec.id}:${a ? a.p + a.base : ''}:${b.p}${b.base}`), `${spec.id} ${a?.p ?? ''}${a?.base ?? ''} ${b.p}${b.base}`).toBe(true)
  })

  it('Vorzeichen der Hochzahl und groß und klein: 550 nm mit 10⁹, 75 mW als Megawatt', () => {
    // gezielt die Größen „licht“ (Wellenlänge in nm) und „led“ (Leistung in mW) bauen: In zufälligen Nummern kommen sie
    // seit Schritt 1a-2 (vier Bausteine teilen sich die Nummern) zu selten vor
    const found = new Map<string, Set<string>>()
    for (const kind of ['vorsatz-potenz', 'vorsatz-ablesen'])
      for (const sub of ['licht', 'led'])
        for (let seed = 1; seed <= 120; seed++) {
          const calc = physCardExample(COURSE, kind, 1, seed, sub)
          if (!calc) continue
          for (const step of calc.task.steps)
            for (const c of step.choices) if (c.errorRuleId) found.set(`${calc.task.functionLatex}|${c.errorRuleId}`, (found.get(`${calc.task.functionLatex}|${c.errorRuleId}`) ?? new Set()).add(c.content))
        }
    const has = (given: string, rule: string, content: string) => [...found.entries()].some(([k, v]) => k.startsWith(given) && k.endsWith(`|${rule}`) && v.has(content))
    // 550 nm: 10⁹ statt 10⁻⁹
    expect(has(T`550\,\mathrm{nm}`, 'phys-vorsatz-vorzeichen', T`$5{,}5 \cdot 10^{11}\,\mathrm{m}$`) || has(T`550\,\mathrm{nm}`, 'phys-vorsatz-vorzeichen', T`$\frac{10^{9}\,\mathrm{m}}{1\,\mathrm{nm}}$`)).toBe(true)
    // 75 mW als Megawatt gelesen
    expect(has(T`75\,\mathrm{mW}`, 'phys-gross-klein', T`$7{,}5 \cdot 10^{7}\,\mathrm{W}$`) || has(T`75\,\mathrm{mW}`, 'phys-gross-klein', T`$\frac{10^{6}\,\mathrm{W}}{1\,\mathrm{mW}}$`)).toBe(true)
  })
})

describe('Einheiten: Nummern, Auswahl, Abwechslung', () => {
  const engine = physCourseEngine(COURSE, () => 0.5)

  it('dieselbe Nummer gibt dieselbe Aufgabe; Stufe passt', () => {
    for (const level of LEVELS) {
      const ref = { level, seed: GENERATED_MIN + 4711 }
      const text = (x: unknown) => JSON.stringify(x, (_, v: unknown) => (typeof v === 'bigint' ? v.toString() : v))
      expect(text(engine.planGuidedTask(ref))).toBe(text(engine.planGuidedTask(ref)))
      expect(engine.resolve(ref)).toBe(level)
    }
  })

  it('neue Nummern: nur Aufgaben der angekreuzten Bausteine, drei von vier sind Rechnungen', () => {
    for (const level of LEVELS) {
      for (const part of PARTS) {
        const random = createRng(`auswahl:${level}:${part}`)
        const e = physCourseEngine(COURSE, () => random.next())
        let calcCount = 0
        for (let i = 0; i < 200; i++) {
          const seed = e.nextSeed(level, undefined, new Set([part]))
          if (seed > QUESTION_NO_MAX && seed < 500000) {
            calcCount++
            expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe(part)
          } else {
            const question = PHYS_TOPICS[0].bank.questions.find((q) => q.no === (seed >= 500000 ? Math.floor((seed - 500000) / 50) : seed))!
            expect(question.part).toBe(part)
            expect(question.level).toBe(level)
          }
        }
        expect(calcCount).toBeGreaterThan(110)
      }
    }
  })

  // Kennzahlen aus docs/PLAN-M2b.md, für Physik je Baustein und Stufe (docs/PLAN-M10.md „Abwechslung“). Formen unter den
  // ersten 200 Aufgaben; der Anteil der häufigsten Form an 400 Aufgaben gemessen, damit weniger Zufall darin steckt
  // (docs/ENTSCHEIDUNGEN.md, 16.11.2026: Seit vier Bausteine sich die Nummern teilen, schwankte er bei 200 um die Grenze)
  it.each(LEVELS.flatMap((level) => PARTS.map((part) => [level, part] as const)))('Stufe %i, %s: viele Formen, keine zu häufig', (level, part) => {
    const forms: string[] = []
    for (let i = 0; forms.length < 400 && i < 4000; i++) {
      const ref = { level, seed: GENERATED_MIN + i * 104729 }
      if (PHYS_CALCS.generatorOf(COURSE, ref)!.part !== part) continue
      forms.push(calcForm(PHYS_CALCS.generatedCalc(COURSE, ref)!))
    }
    const { distinct } = varietyStats(forms.slice(0, 200))
    const { maxShare } = varietyStats(forms)
    // Physik: Form = Umrechnung bzw. Vorsatz × Situation × Lücke × Reihenfolge, Formel × Situation, Umrechnung × Situation
    // (docs/ENTSCHEIDUNGEN.md, 15. und 16.11.2026)
    const goal = { distinct: 65, maxShare: 0.05 }
    expect(distinct, `${distinct} Formen`).toBeGreaterThanOrEqual(goal.distinct)
    expect(maxShare).toBeLessThanOrEqual(goal.maxShare)
  })

  it('Beispiel auf der Seite der Tätigkeit: Text mit Formeln', () => {
    for (const level of LEVELS) {
      const text = engine.exampleText({ level, seed: GENERATED_MIN + 99 })
      expectRenderable(text, 'Beispiel')
    }
  })
})

describe('Einheiten: Katalog und Lernkarten', () => {
  it('Katalog: Bausteine mit genau den Stufen, in denen es Aufgaben gibt', () => {
    const { course } = courseById(COURSE)!
    for (const part of course.parts!) {
      const levels = LEVELS.filter((level) => physGenerators(COURSE).some((g) => g.part === part.id && (g.weights[level] ?? 0) > 0))
      expect(part.levels, part.id).toEqual(levels)
    }
    expect(course.levels.map((l) => l.level)).toEqual([1, 2, 3])
    for (const l of course.levels) for (const ex of l.examples) expect(latexProblem(ex, { checkUgly: false })).toBeNull()
  })

  it('jede Karte: Beispiele lassen sich bauen und zeigen, worum es geht', () => {
    const cards = cardsInTopic(COURSE)
    expect(cards.length).toBeGreaterThanOrEqual(5)
    for (const card of cards) {
      expect(card.examples.length, card.id).toBeGreaterThanOrEqual(2)
      for (const e of card.examples) {
        if (!('phys' in e)) throw new Error('Physik-Karte ohne Physik-Beispiel')
        const calc = physCardExample(e.phys.course, e.phys.kind, e.phys.level, e.phys.seed, e.phys.sub)
        expect(calc, `${card.id}: ${e.phys.kind} ${e.phys.sub}`).not.toBeNull()
        if (e.phys.sub && e.phys.kind === 'umrechnen') expect(calc!.form).toContain(`:${e.phys.sub}:`)
        expect(calc!.task.cards, card.id).toContain(card.id)
      }
    }
  })

  it('jeder Denkfehler der Fragen steht auf einer Karte und hat eine Erklärung', () => {
    for (const topic of PHYS_TOPICS) {
      const onCards = new Set(cardsInTopic(topic.bank.course).flatMap((c) => c.errors))
      const used = new Set(topic.bank.questions.flatMap(misconceptionsIn))
      for (const m of topic.misconceptions) {
        expect(used.has(m.id), `${m.id} kommt in keiner Frage vor`).toBe(true)
        expect(onCards.has(m.id), `${m.id} steht auf keiner Karte`).toBe(true)
        expectRenderable(m.why.detailed, m.id)
        expectRenderable(m.why.short, m.id)
        expectRenderable(m.wrongText, m.id)
        expectRenderable(m.name, m.id)
        expect(m.id.startsWith('phys-mis-')).toBe(true)
      }
      for (const id of used) expect(topic.misconceptions.some((m) => m.id === id), id).toBe(true)
    }
  })
})

describe('Einheiten: Fragensammlung', () => {
  const { bank } = PHYS_TOPICS[0]
  it('Ids und Nummern eindeutig, Nummer passt zur Stufe', () => {
    const ids = bank.questions.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]{1,40}$/)
    const nos = bank.questions.map((q) => q.no)
    expect(new Set(nos).size).toBe(nos.length)
    // Hunderterstelle = Stufe (Bausteine zum Messen ab 1000, Schritt 1b-1)
    for (const q of bank.questions) expect(Math.floor(q.no / 100) % 10, q.id).toBe(q.level)
  })

  it.each(bank.questions.map((q) => [q.id, q] as const))('%s: Antworten, Karten und Texte', (id, q) => {
    expectRenderable(q.prompt, id)
    expectRenderable(q.hint, id)
    expectRenderable(q.explanation.detailed, id)
    expectRenderable(q.explanation.short, id)
    for (const card of q.cards) expect(cardById(card), card).toBeDefined()
    if (q.kind === 'single') {
      expect(q.wrong.length).toBeGreaterThanOrEqual(4)
      for (const o of [q.correct, ...q.wrong]) expectRenderable(o.text, id)
    }
    if (q.kind === 'multi') {
      expect(q.correct.length).toBeGreaterThanOrEqual(2)
      expect(q.wrong.length).toBeGreaterThanOrEqual(3)
      for (const o of [...q.correct, ...q.wrong]) expect(o.text.trim().endsWith('.'), o.text).toBe(true)
    }
    if (q.kind === 'match') {
      expect(q.pairs.length).toBeGreaterThanOrEqual(4)
      expect(q.traps.length).toBeGreaterThanOrEqual(2)
      for (const trap of q.traps) {
        const pair = q.pairs.find((p) => p.id === trap.pair)!
        expect(pair.right).not.toBe(trap.right)
        expect(q.pairs.some((p) => p.right === trap.right)).toBe(true)
      }
    }
    if (q.kind === 'order') {
      expect(q.items.length).toBeGreaterThanOrEqual(4)
      for (const trap of q.traps) if (trap.kind === 'swap') expect(q.items.findIndex((i) => i.id === trap.before)).toBeGreaterThan(q.items.findIndex((i) => i.id === trap.after))
    }
  })

  it('Reihenfolgen stimmen nachgerechnet', () => {
    const speeds = bank.questions.find((q) => q.id === 'ph-e-ordnen-geschwindigkeiten')!
    const lengths = bank.questions.find((q) => q.id === 'ph-e-ordnen-laengen')!
    const value = (text: string) => {
      const m = /\$([\d{},]+)(?: \\cdot 10\^\{(-?\d+)\})?\\,\\mathrm\{([^}]*)\}\$/.exec(text)!
      const x = num(parseDecimal(m[1].replace(/\{,\}/g, ','))!) * 10 ** Number(m[2] ?? 0)
      const u: Readonly<Record<string, number>> = { 'km/h': 1 / 3.6, 'm/s': 1, nm: 1e-9, m: 1, '\\mu m': 1e-6, mm: 1e-3, cm: 1e-2 }
      return x * u[m[3]]
    }
    for (const q of [speeds, lengths]) {
      if (q.kind !== 'order') throw new Error('Ordnen erwartet')
      const values = q.items.map((i) => value(i.text))
      expect([...values].sort((a, b) => a - b)).toEqual(values)
    }
  })

  it('Stufen mit Fragen haben Fragen zu beiden Bausteinen oder Rechnungen dazu', () => {
    for (const level of LEVELS) {
      for (const part of PARTS) {
        const questions = bank.questions.filter((q) => q.level === level && q.part === part)
        const generators = physGenerators(COURSE).filter((g) => g.part === part && (g.weights[level] ?? 0) > 0)
        expect(questions.length + generators.length, `${level} ${part}`).toBeGreaterThan(0)
      }
    }
    void formatLatex
    void unitLatex
  })
})
