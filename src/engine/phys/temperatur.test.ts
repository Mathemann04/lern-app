import { describe, expect, it } from 'vitest'
import type { GuidedStep } from '../guided/types.ts'
import { GENERATED_MIN } from '../quiz/numbers.ts'
import { parseDecimal, ratToNumber } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, PHYS_TOPICS, physCardExample } from './engine.ts'
import { CHANGES, SITUATIONS } from './generators/temperatur.ts'
import { type Scale, SCALES, convertTemp, isExactTemp } from './thermo.ts'

// M10 Schritt 1a-2, Baustein „Temperatur“: Umrechnungen gegen eine eigene Rechnung mit Kommazahlen, jede Situation geht
// genau auf, falsche Antworten liegen sichtbar daneben, das Bild „drei Skalen“ passt zur Aufgabe, Katalogbeispiele und die
// Zahlen der Wissensfragen nachgerechnet.

const COURSE = 'phys-einheiten'
const LEVELS: readonly Level[] = [1, 2, 3]
const T = String.raw

// eigene Rechnung mit Kommazahlen (Formeln wie in docs/PHYSIK.md)
function plain(value: number, from: Scale, to: Scale): number {
  const c = from === 'C' ? value : from === 'K' ? value - 273.15 : ((value - 32) * 5) / 9
  return to === 'C' ? c : to === 'K' ? c + 273.15 : (c * 9) / 5 + 32
}

// Zahl und Skala aus einer Antwort wie „$-18\,{}^\circ\mathrm{C}$“ oder „$293{,}15\,\mathrm{K}$“
function readTemp(content: string): { value: number; scale: Scale } {
  const m = /^\$(-?[\d{},]+)\\,(\{\}\^\\circ\\mathrm\{([CF])\}|\\mathrm\{K\})\$$/.exec(content)
  if (!m) throw new Error(`keine Temperatur: ${content}`)
  return { value: ratToNumber(parseDecimal(m[1].replace(/\{,\}/g, ','))!), scale: (m[3] ?? 'K') as Scale }
}

const tempCalcs = (level: Level, count: number) =>
  Array.from({ length: count * 6 }, (_, i) => ({ level, seed: GENERATED_MIN + i * 7919 }))
    .filter((ref) => PHYS_CALCS.generatorOf(COURSE, ref)!.part === 'temperatur')
    .slice(0, count)
    .map((ref) => PHYS_CALCS.generatedCalc(COURSE, ref)!)

const resultSteps = (steps: readonly GuidedStep[]) => steps.filter((s) => s.id !== 'ansatz')

describe('Temperatur: Gegenrechnung', () => {
  it('Umrechnungen zwischen allen Skalen wie mit Kommazahlen gerechnet; Festpunkte', () => {
    for (const text of ['-273,15', '-40', '0', '20', '36,8', '100', '232', '1000', '4,2', '98,6']) {
      const v = parseDecimal(text)!
      for (const from of SCALES) for (const to of SCALES) expect(ratToNumber(convertTemp(v, from, to)), `${text} ${from}→${to}`).toBeCloseTo(plain(ratToNumber(v), from, to), 9)
    }
    expect(ratToNumber(convertTemp(parseDecimal('-40')!, 'C', 'F'))).toBe(-40)
    expect(ratToNumber(convertTemp(parseDecimal('100')!, 'C', 'F'))).toBe(212)
    expect(ratToNumber(convertTemp(parseDecimal('0')!, 'K', 'C'))).toBe(-273.15)
  })

  it('jede Situation geht in allen Skalen genau auf (höchstens zwei Nachkommastellen, keine Rundung nötig)', () => {
    for (const s of SITUATIONS)
      for (const text of s.values) for (const to of SCALES) expect(isExactTemp(convertTemp(parseDecimal(text)!, s.scale, to)), `${s.id} ${text} → ${to}`).toBe(true)
    for (const c of CHANGES)
      for (const pair of c.pairs) for (const text of pair) for (const to of SCALES) expect(isExactTemp(convertTemp(parseDecimal(text)!, c.scale, to)), `${c.id} ${text} → ${to}`).toBe(true)
  })

  it('jede Aufgabe: Ergebnis wie gerechnet, falsche Werte mindestens 0,1 daneben und voneinander verschieden', () => {
    for (const level of LEVELS)
      for (const calc of tempCalcs(level, 150)) {
        const given = /^(-?[\d{},]+)\\,/.exec(calc.task.functionLatex!)!
        const value = ratToNumber(parseDecimal(given[1].replace(/\{,\}/g, ','))!)
        for (const step of resultSteps(calc.task.steps)) {
          const right = readTemp(step.choices.find((c) => c.correct)!.content)
          if (!calc.form.startsWith('temp-differenz')) {
            const from = calc.form.split(':')[2][0] as Scale
            expect(right.value, `${calc.form} ${step.id}`).toBeCloseTo(plain(value, from, right.scale), 6)
          }
          const wrong = step.choices.filter((c) => !c.correct).map((c) => readTemp(c.content).value)
          for (const w of wrong) expect(Math.abs(w - right.value), `${calc.form} ${step.id}`).toBeGreaterThanOrEqual(0.1 - 1e-9)
          expect(new Set(wrong).size).toBe(wrong.length)
        }
      }
  })

  it('Temperaturänderungen: Ergebnis wie gerechnet (Kelvin wie Celsius, Fahrenheit mal 9/5)', () => {
    for (const level of [2, 3] as const)
      for (const calc of tempCalcs(level, 200)) {
        if (!calc.form.startsWith('temp-differenz')) continue
        const values = [...calc.task.functionLatex!.matchAll(/(-?[\d{},]+)\\,/g)].map((m) => ratToNumber(parseDecimal(m[1].replace(/\{,\}/g, ','))!))
        const from = calc.form.split(':')[2][0] as Scale
        const deltaC = Math.abs(plain(values[1], from, 'C') - plain(values[0], from, 'C'))
        const last = readTemp(calc.task.steps.at(-1)!.choices.find((c) => c.correct)!.content)
        expect(last.value, calc.form).toBeCloseTo(last.scale === 'F' ? (deltaC * 9) / 5 : deltaC, 6)
      }
  })
})

describe('Temperatur: Ansatz', () => {
  // Ansatz wie „\frac{9}{5} \cdot (20 + 32)“ als Zahl ausrechnen (Brüche, Malpunkt, Klammern, Dezimalkomma)
  function evalSetup(content: string): number {
    const tex = content
      .replace(/^\$|\$$/g, '')
      .replace(/\{,\}/g, '.')
      .replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '($1/$2)')
      .replace(/\\cdot/g, '*')
    if (!/^[\d.()+\-*/\s]+$/.test(tex)) throw new Error(`Ansatz nicht lesbar: ${content}`)
    return Function(`"use strict"; return (${tex})`)() as number
  }
  it('falsche Ansätze ergeben nie denselben Wert wie der richtige (auch bei 0 °C und 32 °F)', () => {
    let checked = 0
    for (const sub of ['eis', 'kanada', 'hoersaal', 'gefrier', 'fieber-us', 'sibirien'])
      for (let seed = 1; seed <= 20; seed++) {
        const calc = physCardExample(COURSE, 'temp-fahrenheit', 2, seed, sub)!
        const step = calc.task.steps.find((s) => s.id === 'ansatz')!
        const right = evalSetup(step.choices.find((c) => c.correct)!.content)
        for (const c of step.choices.filter((x) => !x.correct)) {
          expect(Math.abs(evalSetup(c.content) - right), `${sub}: ${c.content}`).toBeGreaterThan(1e-9)
          checked++
        }
      }
    expect(checked).toBeGreaterThan(200)
  })
})

describe('Temperatur: Bild „drei Skalen“ passt zur Aufgabe', () => {
  it('jeder Schritt hat das Bild; Lage der Marke, gefragte Skala und Wert stimmen; nach dem Ansatz kein Wert', () => {
    for (const level of LEVELS)
      for (const calc of tempCalcs(level, 150)) {
        const values = [...calc.task.functionLatex!.matchAll(/(-?[\d{},]+)\\,(\{\}\^\\circ\\mathrm\{([CF])\}|\\mathrm\{K\})/g)].map((m) => ({
          value: ratToNumber(parseDecimal(m[1].replace(/\{,\}/g, ','))!),
          scale: (m[3] ?? 'K') as Scale,
        }))
        for (const step of calc.task.steps) {
          const figure = step.thermo
          expect(figure, `${calc.form} ${step.id}`).toBeDefined()
          expect(figure!.marks.length).toBe(values.length)
          for (const [i, m] of figure!.marks.entries()) expect(m.kelvin).toBeCloseTo(plain(values[i].value, values[i].scale, 'K'), 6)
          expect(figure!.reveal).toBe(step.id !== 'ansatz')
          if (step.id === 'ansatz') continue
          const right = readTemp(step.choices.find((c) => c.correct)!.content)
          expect(figure!.asked).toBe(right.scale)
          expect(figure!.shown).not.toContain(right.scale)
          const shownText = figure!.marks.length === 1 ? figure!.marks[0].labels[right.scale] : figure!.span![right.scale]
          expect(shownText.replace('−', '-').replace(',', '.').split(' ')[0], `${calc.form} ${step.id}`).toBe(String(right.value))
          expect(figure!.words).toContain('gesucht')
        }
      }
  })
})

describe('Temperatur: Katalogbeispiele', () => {
  function contents(kind: string, level: Level, sub: string, rule: string, given: string): Set<string> {
    const out = new Set<string>()
    for (let seed = 1; seed <= 120; seed++) {
      const calc = physCardExample(COURSE, kind, level, seed, sub)
      if (!calc || !calc.task.functionLatex!.startsWith(given)) continue
      for (const step of calc.task.steps) for (const c of step.choices) if (c.errorRuleId === rule) out.add(c.content)
    }
    return out
  }
  const c20 = T`20\,{}^\circ\mathrm{C}`
  it('273 statt 273,15: 20 °C = 293 K', () => expect(contents('temp-kelvin', 1, 'hoersaal', 'phys-temp-273', c20)).toContain(T`$293\,\mathrm{K}$`))
  it('Vorzeichen: 20 °C = −253,15 K', () => expect(contents('temp-kelvin', 1, 'hoersaal', 'phys-temp-vorzeichen', c20)).toContain(T`$-253{,}15\,\mathrm{K}$`))
  it('Zahl unverändert: 20 °C = 20 K', () => expect(contents('temp-kelvin', 1, 'hoersaal', 'phys-temp-gleich', c20)).toContain(T`$20\,\mathrm{K}$`))
  it('32 an der falschen Stelle: 9/5 · (20 + 32)', () => expect(contents('temp-fahrenheit', 2, 'hoersaal', 'phys-temp-32-stelle', c20)).toContain(T`$\frac{9}{5} \cdot (20 + 32)$`))
  it('9/5 und 5/9 vertauscht: 5/9 · 20 + 32', () => expect(contents('temp-fahrenheit', 2, 'hoersaal', 'phys-temp-kehrwert', c20)).toContain(T`$\frac{5}{9} \cdot 20 + 32$`))
  it('32 mit falschem Vorzeichen: 9/5 · 20 − 32', () => expect(contents('temp-fahrenheit', 2, 'hoersaal', 'phys-temp-32-vorzeichen', c20)).toContain(T`$\frac{9}{5} \cdot 20 - 32$`))
  it('32 vergessen: 9/5 · 20', () => expect(contents('temp-fahrenheit', 2, 'hoersaal', 'phys-temp-32-vergessen', c20)).toContain(T`$\frac{9}{5} \cdot 20$`))
  it('273,15 zu einer Änderung addiert: 20 °C → 80 °C ergibt 333,15 K', () => expect(contents('temp-differenz', 2, 'werkstueck', 'phys-temp-differenz-273', c20)).toContain(T`$333{,}15\,\mathrm{K}$`))
  it('Temperatur statt Änderung: 20 °C → 80 °C ergibt 353,15 K', () => expect(contents('temp-differenz', 2, 'werkstueck', 'phys-temp-absolut', c20)).toContain(T`$353{,}15\,\mathrm{K}$`))
  it('32 bei einer Änderung: 27 °F Änderung ergibt 5/9 · (27 − 32) ≈ −2,8 °C', () =>
    expect(contents('temp-differenz', 3, 'texas-d', 'phys-temp-differenz-32', '')).toContain(T`$-2{,}8\,{}^\circ\mathrm{C}$`))
})

describe('Temperatur: Wissensfragen nachgerechnet', () => {
  const { bank } = PHYS_TOPICS[0]
  const read = (text: string) => readTemp(text)
  it('Zuordnen Celsius und Kelvin: jedes Paar stimmt', () => {
    const q = bank.questions.find((x) => x.id === 'ph-e-zuordnen-kelvin')!
    if (q.kind !== 'match') throw new Error('Zuordnen erwartet')
    for (const p of q.pairs) expect(plain(read(p.left).value, 'C', 'K'), p.id).toBeCloseTo(read(p.right).value, 9)
  })
  it('Ordnen von kalt nach warm stimmt', () => {
    const q = bank.questions.find((x) => x.id === 'ph-e-ordnen-temperaturen')!
    if (q.kind !== 'order') throw new Error('Ordnen erwartet')
    const kelvin = q.items.map((i) => {
      const t = read(i.text)
      return plain(t.value, t.scale, 'K')
    })
    expect([...kelvin].sort((a, b) => a - b)).toEqual(kelvin)
  })
  it('Faktor der absoluten Temperatur: 313,15 / 293,15 ≈ 1,07', () => {
    expect(Math.round(((40 + 273.15) / (20 + 273.15)) * 100) / 100).toBe(1.07)
    expect(Math.round((40 / 293.15) * 100) / 100).toBe(0.14)
    expect(Math.round((293.15 / 40) * 10) / 10).toBe(7.3)
  })
})
