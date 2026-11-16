import { describe, expect, it } from 'vitest'
import { GENERATED_MIN } from '../quiz/numbers.ts'
import { parseDecimal, rat, ratToNumber } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { COUNT_RULES, countOf, displayOf, isAmbiguous, maskWith, measured, measuredLatex, rangeOf, roundTo, roundToDecimals, sigDigits, valueOf } from './digits.ts'
import { PHYS_CALCS } from './engine.ts'
import { CONVERTED, READINGS, ROUND_SITUATIONS, convertWrongs, powerWrongs, roundWrongs } from './generators/stellen.ts'
import type { PhysCalc } from './generators/shared.ts'

// M10 Schritt 1b-1: Baustein „Signifikante Stellen“ (Zählen, Genauigkeit einer Angabe, Ergebnis runden). Gegenrechnung mit
// Kommazahlen und eigenen Formeln je Situation (unabhängig von digits.ts), Katalogbeispiele der Fehler, Bild „Zahlenstrahl“
// passt zur Aufgabe, Aufbau je Stufe. Allgemeines (Schritte, Texte, Karten, Abwechslung) prüft einheiten.test.ts.

const COURSE = 'phys-einheiten'
const LEVELS: readonly Level[] = [1, 2, 3]

// Aufgaben des Bausteins je Stufe
function stellenCalcs(level: Level, count: number): PhysCalc[] {
  const out: PhysCalc[] = []
  for (let i = 0; out.length < count && i < count * 20; i++) {
    const ref = { level, seed: GENERATED_MIN + i * 6007 }
    if (PHYS_CALCS.generatorOf(COURSE, ref)?.part !== 'stellen') continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref)!)
  }
  return out
}
const ALL = new Map(LEVELS.map((level) => [level, stellenCalcs(level, 300)]))
const calcsOf = (level: Level, kind: string) => ALL.get(level)!.filter((c) => c.form.startsWith(`${kind}:`))

// schmale Abstände zwischen Tausendergruppen weg („11\\,950“ → „11950“)
const ungroup = (tex: string) => tex.replace(/(\d)\\,(?=\d)/g, '$1')

// Zahl aus LaTeX wie „6{,}9 \cdot 10^{3}“ oder „13“ (am Anfang eines Texts)
function numberAt(tex: string): number {
  const m = /^\s*([\d{},\\]+?)(?: \\cdot 10\^\{(-?\d+)\})?(?:\\,|$|\s)/.exec(ungroup(tex))
  if (!m) throw new Error(`Keine Zahl in ${tex}`)
  return ratToNumber(parseDecimal(m[1].replace(/\{,\}/g, ',').replace(/\\,/g, ''))!) * 10 ** Number(m[2] ?? 0)
}
// Zahl als Text wie im Messwert („0,0450“, „3,00e8“) aus LaTeX
const valueText = (tex: string) => {
  const m = /^\s*([\d{},\\]+?)(?: \\cdot 10\^\{(-?\d+)\})?(?:\\,|$|\s)/.exec(ungroup(tex))!
  return m[1].replace(/\{,\}/g, ',').replace(/\\,/g, '') + (m[2] ? `e${m[2]}` : '')
}
const near = (a: number, b: number, rel = 1e-9) => Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b), 1e-300)

// signifikante Stellen, unabhängig gezählt: führende Nullen samt Komma abstreifen, dann Ziffern zählen
const sigCount = (text: string) => text.split('e')[0].replace(/^0*,?0*/, '').replace(',', '').length

// Formeln je Situation mit Kommazahlen, in der Reihenfolge der Angaben im Text
const FLOAT: Readonly<Record<string, (v: readonly number[]) => number>> = {
  rechteck: ([l, b]) => l * b,
  dichte: ([m, v]) => m / v,
  lauf: ([s, t]) => s / t,
  anfahren: ([t, v]) => v / t,
  schieben: ([m, a]) => m * a,
  heben: ([f, s]) => f * s,
  motor: ([w, t]) => w / t,
  ball: ([m, v]) => m * v,
  kofferkraft: ([m, g]) => m * g,
  radweg: ([t, v]) => v * t,
  bauteil: ([rho, v]) => rho * v,
  zug: ([s, v]) => s / v,
  deckel: ([r]) => Math.PI * r * r,
  pendel: ([t]) => 1 / t,
  wagen: ([m, v]) => 0.5 * m * v * v,
  wuerfel: ([a, m]) => (m / a ** 3) * 1000,
  sprint: ([m, s, t]) => 0.5 * m * (s / t) ** 2,
  winde: ([f, s, t]) => (f * s) / t,
  kiste: ([m, a, g]) => (m * g) / a,
  karussell: ([r, t]) => (2 * Math.PI * r) ** 2 / t ** 2 / r,
  drehwelle: ([t]) => (2 * Math.PI) / t,
  fallversuch: ([s, t]) => (2 * s) / t ** 2,
  kugeldichte: ([r, m]) => m / ((4 / 3) * Math.PI * r ** 3),
  bremsweg: ([v, t]) => 0.5 * v * t,
  hubarbeit: ([m, h, g]) => m * g * h,
  dosenvolumen: ([r, h]) => Math.PI * r * r * h,
  schuss: ([m, v, t]) => (m * v) / t,
}

// Angaben „$x = 4{,}2\,\mathrm{m}$“ im Text der Aufgabe
const givenValues = (note: string) => [...note.matchAll(/\$[^$=]+ = ([^$]+?)\$/g)].map((m) => m[1]).filter((t) => /\\mathrm/.test(t))

describe('Signifikante Stellen: Daten', () => {
  it('alle Messwerte sind eindeutig (keine ganze Zahl mit Nullen am Ende)', () => {
    const texts = [...READINGS.flatMap((r) => r.values), ...CONVERTED.flatMap((c) => c.values), ...ROUND_SITUATIONS.flatMap((s) => s.vars.flatMap((v) => v.values))]
    for (const t of texts) expect(isAmbiguous(measured(t)), t).toBe(false)
  })

  it('Zählen wie von Hand: bekannte Beispiele', () => {
    const table: Readonly<Record<string, number>> = {
      '0,0450': 3, '12,50': 4, '8,05': 3, '0,0072': 2, '120,0': 4, '100,00': 5, '3,0': 2, '0,0008': 1, '1,2030': 5, '3,00e8': 3, '5,3e-7': 2, '102,5': 4, '0,0805': 3,
    }
    for (const [text, n] of Object.entries(table)) {
      expect(sigDigits(measured(text)), text).toBe(n)
      expect(sigCount(text), text).toBe(n)
    }
  })

  it('jede Situation zum Runden hat eine Gegenrechnung, Angaben mit verschieden vielen Stellen kommen vor', () => {
    for (const s of ROUND_SITUATIONS) {
      expect(FLOAT[s.id], s.id).toBeDefined()
      if (s.vars.length > 1) expect(new Set(s.vars.flatMap((v) => v.values.map(sigCount))).size, s.id).toBeGreaterThan(1)
    }
  })
})

describe('Signifikante Stellen: Gegenrechnung', () => {
  it('Zählen: richtige Antwort gleich der unabhängigen Zählung', () => {
    for (const level of LEVELS)
      for (const calc of calcsOf(level, 'stellen-zaehlen')) {
        const step = calc.task.steps.find((s) => s.id === 'zaehlen')!
        const text = valueText(/von \$(.+)\$ sind signifikant/.exec(step.question)![1])
        const n = sigCount(text)
        const right = step.choices.find((c) => c.correct)!
        expect(right.content, calc.form).toMatch(new RegExp(`: ${n} Stellen?$`))
      }
  })

  it('Zählen auf Klausurniveau: Umrechnen ändert die Ziffern nicht, nur Komma und Zehnerpotenz', () => {
    for (const calc of calcsOf(3, 'stellen-zaehlen')) {
      const conv = CONVERTED.find((c) => c.id === calc.substance)!
      const [stepConv, stepCount] = calc.task.steps
      const given = valueText(/von \$(.+)\$ sind signifikant/.exec(stepCount.question)![1])
      const original = valueText(/Wie schreibst du \$(.+)\$ in/.exec(stepConv.question)![1])
      expect(sigCount(given), calc.form).toBe(sigCount(original))
      expect(near(numberAt(given.replace(',', '{,}')), numberAt(original.replace(',', '{,}')) * 10 ** conv.shift, 1e-12), calc.form).toBe(true)
    }
  })

  it('Genauigkeit: Grenzen = Angabe ± eine halbe Einheit der letzten Stelle (auch umgerechnet)', () => {
    for (const level of LEVELS)
      for (const calc of calcsOf(level, 'genauigkeit')) {
        const text = valueText(calc.task.functionLatex!)
        const shift = level === 3 ? CONVERTED.find((c) => c.id === calc.substance)!.shift : 0
        const [mant, e = '0'] = text.split('e')
        const decimals = (mant.split(',')[1] ?? '').length
        const half = 0.5 * 10 ** (Number(e) - decimals + shift)
        const v = numberAt(calc.task.functionLatex!) * 10 ** shift
        const right = calc.task.steps[0].choices.find((c) => c.correct)!.content
        const [lo, hi] = right.split(' bis ').map((t) => numberAt(t.replace(/^\$/, '')))
        expect(near(lo, v - half, 1e-9), `${calc.form} ${right}`).toBe(true)
        expect(near(hi, v + half, 1e-9), `${calc.form} ${right}`).toBe(true)
      }
  })

  it('Runden: Anzeige gleich der Rechnung mit Kommazahlen, Ergebnis mit so vielen Stellen wie die ungenaueste Angabe', () => {
    for (const level of LEVELS)
      for (const calc of calcsOf(level, 'runden')) {
        const s = ROUND_SITUATIONS.find((x) => x.id === calc.substance)!
        const given = givenValues(calc.task.note!)
        expect(given.length, calc.form).toBe(s.vars.length)
        const values = given.map(numberAt)
        const exact = FLOAT[s.id](values)
        const n = Math.min(...given.map((t) => sigCount(valueText(t))))
        // ohne Zwischenergebnis steht die Anzeige im Text
        if (!s.middle) {
          const shown = numberAt(/Der Taschenrechner zeigt \$([^$]+)\$/.exec(calc.task.note!)![1])
          expect(near(shown, exact, 1e-7), `${calc.form}: Anzeige ${shown}, gerechnet ${exact}`).toBe(true)
        }
        const result = calc.task.steps.at(-1)!
        const right = result.choices.find((c) => c.correct)!.content.replace(/^\$/, '')
        expect(near(numberAt(right), Number(exact.toPrecision(n)), 1e-9), `${calc.form}: ${right} statt ${exact.toPrecision(n)}`).toBe(true)
        // so viele Ziffern wie die ungenaueste Angabe
        expect(sigCount(valueText(right)), `${calc.form}: ${right}`).toBe(n)
        if (level >= 2) expect(calc.task.steps[0].choices.find((c) => c.correct)!.content, calc.form).toMatch(new RegExp(`^${n} signifikante Stellen`))
      }
  })

  it('keine falsche Antwort ist gleichwertig: gleicher Wert mit gleich vielen Stellen nur, wenn ohne Zehnerpotenz mehrdeutig', () => {
    for (const level of LEVELS)
      for (const calc of ALL.get(level)!)
        for (const step of calc.task.steps) {
          if (!['ergebnis', 'potenz', 'umrechnen'].includes(step.id)) continue
          const right = step.choices.find((c) => c.correct)!.content.replace(/^\$/, '')
          for (const c of step.choices.filter((x) => !x.correct)) {
            const w = c.content.replace(/^\$/, '')
            const text = valueText(w)
            const ambiguous = !text.includes(',') && !text.includes('e') && text.endsWith('0')
            const same = near(numberAt(w), numberAt(right), 1e-12) && sigCount(text) === sigCount(valueText(right))
            expect(same && !ambiguous, `${calc.form} ${step.id}: ${c.content} gleichwertig zu ${right}`).toBe(false)
          }
        }
  })

  it('Runden: Grundlagen und Vertiefung ohne Zehnerpotenz, Klausurniveau auch mit; zu früh gerundet ist oft eine Falle', () => {
    for (const level of [1, 2] as const) for (const calc of calcsOf(level, 'runden')) expect(calc.task.resultLatex, calc.form).not.toContain('10^')
    const exam = calcsOf(3, 'runden')
    expect(exam.filter((c) => c.form.includes(':potenz')).length).toBeGreaterThan(exam.length * 0.15)
    expect(exam.filter((c) => c.form.endsWith(':falle')).length).toBeGreaterThan(exam.length * 0.2)
    for (const calc of exam.filter((c) => c.form.endsWith(':falle'))) {
      const result = calc.task.steps.at(-1)!
      // die Falle steht als falsche Antwort da, wenn genug Platz ist (höchstens drei falsche)
      const rules = result.choices.map((c) => c.errorRuleId).filter(Boolean)
      if (rules.length < 3) expect(rules, calc.form).toContain('phys-runden-zu-frueh')
    }
  })
})

describe('Signifikante Stellen: Aufbau je Stufe', () => {
  it('Zählen: Grundlagen eine Art von Nullen, Vertiefung mindestens zwei; Klausurniveau erst umrechnen', () => {
    for (const calc of calcsOf(1, 'stellen-zaehlen')) {
      expect(calc.task.steps.map((s) => s.id)).toEqual(['zaehlen'])
      expect(calc.form.split(':')[2], calc.form).toMatch(/^[fze]$/)
    }
    for (const calc of calcsOf(2, 'stellen-zaehlen')) {
      expect(calc.form.split(':')[2].length, calc.form).toBeGreaterThanOrEqual(2)
      expect(calc.task.steps[0].id).toBe('zaehlen')
    }
    expect(calcsOf(2, 'stellen-zaehlen').some((c) => c.task.steps.some((s) => s.id === 'potenz'))).toBe(true)
    for (const calc of calcsOf(3, 'stellen-zaehlen')) expect(calc.task.steps.map((s) => s.id)).toEqual(['umrechnen', 'zaehlen'])
  })

  it('Runden: Grundlagen nur das Ergebnis, ab Vertiefung erst die Zahl der Stellen', () => {
    for (const calc of calcsOf(1, 'runden')) expect(calc.task.steps.map((s) => s.id)).toEqual(['ergebnis'])
    for (const level of [2, 3] as const) for (const calc of calcsOf(level, 'runden')) expect(calc.task.steps.map((s) => s.id)).toEqual(['stellen', 'ergebnis'])
    for (const calc of calcsOf(3, 'runden')) expect(calc.task.note, calc.form).toMatch(/zeigt der Taschenrechner/)
  })

  it('alle drei Rechenarten kommen in jeder Stufe vor, auf Klausurniveau mit Zwischenergebnis', () => {
    for (const level of LEVELS) for (const kind of ['stellen-zaehlen', 'genauigkeit', 'runden']) expect(calcsOf(level, kind).length, `${level} ${kind}`).toBeGreaterThan(10)
    for (const calc of calcsOf(3, 'runden')) expect(ROUND_SITUATIONS.find((s) => s.id === calc.substance)!.middle, calc.substance).toBeDefined()
  })
})

describe('Signifikante Stellen: Bild „Zahlenstrahl“ passt zur Aufgabe', () => {
  it('Genauigkeit: Bereich gleich der richtigen Antwort, die Angabe in der Mitte', () => {
    for (const level of LEVELS)
      for (const calc of calcsOf(level, 'genauigkeit')) {
        const step = calc.task.steps[0]
        const line = step.numberLine!
        const [lo, hi] = step.choices.find((c) => c.correct)!.content.split(' bis ').map((t) => numberAt(t.replace(/^\$/, '')))
        expect(near(line.range!.from, lo, 1e-9) && near(line.range!.to, hi, 1e-9), calc.form).toBe(true)
        expect(near(line.mark.at, (lo + hi) / 2, 1e-9), calc.form).toBe(true)
        expect(line.from < line.range!.from && line.range!.to < line.to).toBe(true)
        expect(line.ticks.filter((t) => t.major)).toHaveLength(3)
      }
  })

  it('Runden: Anzeige zwischen den Nachbarn, Ziel ist die richtige Antwort und der nähere Nachbar', () => {
    for (const level of LEVELS)
      for (const calc of calcsOf(level, 'runden')) {
        const step = calc.task.steps.at(-1)!
        const line = step.numberLine!
        const right = numberAt(step.choices.find((c) => c.correct)!.content.replace(/^\$/, ''))
        expect(near(line.target!.at, right, 1e-9), calc.form).toBe(true)
        expect(line.from <= line.mark.at && line.mark.at <= line.to, calc.form).toBe(true)
        expect(near(line.half!.at, (line.from + line.to) / 2, 1e-12), calc.form).toBe(true)
        const nearer = line.mark.at >= line.half!.at ? line.to : line.from
        expect(near(line.target!.at, nearer, 1e-9), calc.form).toBe(true)
        expect(line.words).toContain(line.target!.label)
      }
  })

  it('Zählen hat kein Bild; der Zahlenstrahl hängt nur an den Schritten Genauigkeit und Ergebnis', () => {
    for (const level of LEVELS)
      for (const calc of ALL.get(level)!) for (const step of calc.task.steps) if (step.numberLine) expect(['bereich', 'ergebnis'], calc.form).toContain(step.id)
  })
})

// Katalogbeispiele (docs/PLAN-M10.md, „Katalog der typischen Fehler“): Jeder Fehler ergibt genau diesen Wert
describe('Signifikante Stellen: Katalogbeispiele', () => {
  const count = (text: string, rule: (typeof COUNT_RULES)[number]) => countOf(maskWith(measured(text), rule))
  const tex = (m: ReturnType<typeof measured> | null) => (m ? measuredLatex(m) : '')
  const ruleValue = (list: readonly { rule: string; value: ReturnType<typeof measured> }[], rule: string) => tex(list.find((w) => w.rule === rule)?.value ?? null)

  it('führende Nullen mitgezählt: 0,0450 kg hat dann 5 Stellen', () => expect(count('0,0450', 'phys-stellen-fuehrend')).toBe(5))
  it('Null am Ende nicht gezählt: 12,50 mm hat dann 3 Stellen', () => expect(count('12,50', 'phys-stellen-endnull')).toBe(3))
  it('Null zwischen Ziffern nicht gezählt: 8,05 mm hat dann 2 Stellen', () => expect(count('8,05', 'phys-stellen-zwischennull')).toBe(2))
  it('Nachkommastellen gezählt: 0,0450 kg hat dann 4 Stellen', () => expect(count('0,0450', 'phys-stellen-nachkomma')).toBe(4))
  it('Zehnerpotenz: Null angehängt, Vorzeichen, verzählt (0,0450 = 4,50 · 10⁻²)', () => {
    const wrong = powerWrongs(measured('0,0450'), -1)
    expect(ruleValue(wrong, 'phys-stellen-angehaengt')).toBe('4{,}500 \\cdot 10^{-2}')
    expect(ruleValue(wrong, 'phys-potenz-vorzeichen')).toBe('4{,}50 \\cdot 10^{2}')
    expect(ruleValue(wrong, 'phys-potenz-verzaehlt')).toBe('4{,}50 \\cdot 10^{-3}')
    expect(ruleValue(wrong, 'phys-stellen-endnull')).toBe('4{,}5 \\cdot 10^{-2}')
  })
  it('Umrechnen: 2,50 km in m ohne Zehnerpotenz ist mehrdeutig (2500 m), richtig 2,50 · 10³ m', () => {
    const wrong = convertWrongs(measured('2,50'), 3, 1)
    expect(ruleValue(wrong, 'phys-runden-mehrdeutig')).toBe('2500')
    expect(ruleValue(wrong, 'phys-vorsatz-falsch')).toBe('2{,}50 \\cdot 10^{4}')
  })
  it('Genauigkeit 4,30 m: ganze Einheit 4,29 bis 4,31, abgeschnitten 4,30 bis 4,31, falsche Stelle 4,25 bis 4,35', () => {
    const m = measured('4,30')
    const pair = (rule: Parameters<typeof rangeOf>[1]) => {
      const r = rangeOf(m, rule)
      return [ratToNumber(r.lo), ratToNumber(r.hi)]
    }
    expect(pair('richtig')).toEqual([4.295, 4.305])
    expect(pair('phys-genauigkeit-ganz')).toEqual([4.29, 4.31])
    expect(pair('phys-genauigkeit-abgeschnitten')).toEqual([4.3, 4.31])
    expect(pair('phys-genauigkeit-stelle')).toEqual([4.25, 4.35])
    // ohne Null am Ende eine Stelle zu fein
    const r = rangeOf(measured('4,3'), 'phys-genauigkeit-stelle')
    expect([ratToNumber(r.lo), ratToNumber(r.hi)]).toEqual([4.295, 4.305])
  })
  it('Runden: 4,2 m · 3,15 m zeigt 13,23; genaueste 13,2; richtig 13', () => {
    const display = displayOf(rat(1323, 100))
    expect(measuredLatex(display)).toBe('13{,}23')
    const wrong = roundWrongs({ display, n: 2, max: 3, decimals: 1, early: null, exact: false })
    expect(ruleValue(wrong, 'phys-runden-anzeige')).toBe('13{,}23')
    expect(ruleValue(wrong, 'phys-runden-genaueste')).toBe('13{,}2')
    expect(measuredLatex(roundTo(valueOf(display), 2))).toBe('13')
  })
  it('Nachkommastellen: 0,145 kg · 6,2 m/s = 0,899 ergibt 0,9 statt 0,90', () => {
    expect(measuredLatex(roundToDecimals(rat(899, 1000), 1)!)).toBe('0{,}9')
    expect(measuredLatex(roundTo(rat(899, 1000), 2))).toBe('0{,}90')
  })
  it('Abgeschnitten: 3,15 m · 4,4 m = 13,86 ergibt 13 statt 14', () => {
    const wrong = roundWrongs({ display: displayOf(rat(1386, 100)), n: 2, max: 3, decimals: 1, early: null, exact: false })
    expect(ruleValue(wrong, 'phys-runden-abgeschnitten')).toBe('13')
    expect(measuredLatex(roundTo(rat(1386, 100), 2))).toBe('14')
  })
  it('Zu früh gerundet und mehrdeutig: Würfel 2,50 cm, 122 g ergibt 7,82 · 10³ statt 7,81 · 10³ kg/m³, ohne Zehnerpotenz 7810', () => {
    const s = ROUND_SITUATIONS.find((x) => x.id === 'wuerfel')!
    const values = [measured('2,50'), measured('122')].map(valueOf)
    const v = s.middle!.compute(values)
    expect(ratToNumber(v)).toBe(15.625)
    const early = roundTo(s.middle!.then(valueOf(roundTo(v, 3)), values), 3)
    const display = displayOf(s.middle!.then(v, values))
    expect(measuredLatex(display)).toBe('7808')
    const wrong = roundWrongs({ display, n: 3, max: 3, decimals: 0, early, exact: false })
    expect(ruleValue(wrong, 'phys-runden-zu-frueh')).toBe('7{,}82 \\cdot 10^{3}')
    expect(ruleValue(wrong, 'phys-runden-mehrdeutig')).toBe('7810')
    expect(measuredLatex(roundTo(valueOf(display), 3))).toBe('7{,}81 \\cdot 10^{3}')
  })
  it('Genaue Zahl mitgezählt: f = 1 / 2,4 s ergibt 0,4 Hz statt 0,42 Hz', () => {
    const display = displayOf(rat(10, 24))
    const wrong = roundWrongs({ display, n: 2, max: 2, decimals: 1, early: null, exact: true })
    expect(ruleValue(wrong, 'phys-runden-genaue-zahl')).toBe('0{,}4')
    expect(measuredLatex(roundTo(valueOf(display), 2))).toBe('0{,}42')
  })
})
