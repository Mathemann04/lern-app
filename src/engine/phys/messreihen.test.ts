import { describe, expect, it } from 'vitest'
import { GENERATED_MIN } from '../quiz/numbers.ts'
import { parseDecimal, ratToNumber } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { judgeNumber } from '../quantity/judge.ts'
import { physErrorRule } from './errorRules.ts'
import { PHYS_CALCS } from './engine.ts'
import { SITUATIONS, meanWrongs, resultWrongs, roundResult, sigmaWrongs, squareWrongs } from './generators/messreihen.ts'
import type { PhysCalc } from './generators/shared.ts'
import { absSumOf, meanOf, seriesOf, sigmaOf, squareSumOf, valueSquareSumOf } from './series.ts'

// M10 Schritt 1b-2a: Baustein „Messreihen“ (Mittelwert, Standardabweichung, Ergebnis mit Unsicherheit, ganze Auswertung).
// Gegenrechnung mit Kommazahlen (unabhängig von series.ts), Rundung des Ergebnisses nach beiden Regeln (runden und
// aufrunden), Katalogbeispiele der Fehler, Bild „Messreihe“ passt zur Aufgabe, Aufbau je Stufe, Toleranz beim Eintippen des
// Mittelwerts. Allgemeines (Schritte, Texte, Karten, Abwechslung, Auswahl, freier Modus) prüfen einheiten.test.ts und
// free.test.ts.

const COURSE = 'phys-einheiten'
const LEVELS: readonly Level[] = [1, 2, 3]

function messreihenCalcs(level: Level, count: number): PhysCalc[] {
  const out: PhysCalc[] = []
  for (let i = 0; out.length < count && i < count * 30; i++) {
    const ref = { level, seed: GENERATED_MIN + i * 7001 }
    if (PHYS_CALCS.generatorOf(COURSE, ref)?.part !== 'messreihen') continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref)!)
  }
  return out
}
const ALL = new Map(LEVELS.map((level) => [level, messreihenCalcs(level, 300)]))
const calcsOf = (level: Level, kind: string) => ALL.get(level)!.filter((c) => c.form.startsWith(`${kind}:`))

// Zahl aus LaTeX: „0{,}52“, „12\,700{,}66“, „7{,}5277265 \cdot 10^{-4}“
function num(tex: string): number {
  const m = /^\s*-?([\d{},\\]+?)(?:\s*\\cdot 10\^\{(-?\d+)\})?\s*$/.exec(tex.replace(/(\d)\\,(?=\d)/g, '$1'))
  if (!m) throw new Error(`Keine Zahl: ${tex}`)
  const sign = tex.trim().startsWith('-') ? -1 : 1
  return sign * ratToNumber(parseDecimal(m[1].replace(/\{,\}/g, ','))!) * 10 ** Number(m[2] ?? 0)
}
// Zahl einer Antwort „$0{,}52\,\mathrm{s}$“
const answerNumber = (content: string) => num(content.replace(/^\$/, '').replace(/\\,(\\mathrm|\{\}|\().*$/, ''))
// Ergebnis „$(0{,}52 \pm 0{,}04)\,\mathrm{s}$“ als Texte der beiden Zahlen
function resultParts(content: string): { mean: string; unc: string } {
  const m = /^\$\((.+) \\pm (.+)\)\\,/.exec(content)
  if (!m) throw new Error(`Kein Ergebnis: ${content}`)
  return { mean: m[1].replace(/\{,\}/g, ','), unc: m[2].replace(/\{,\}/g, ',') }
}
// Messwerte aus dem Text der Aufgabe („Messwerte in $\mathrm{s}$: $0{,}52$; $0{,}49$.“)
function valuesOf(calc: PhysCalc): { texts: string[]; numbers: number[] } {
  const m = /Messwerte in \$[^$]+\$: (.+?)\.(?: |$)/.exec(calc.task.note!)
  if (!m) throw new Error(`Keine Messwerte: ${calc.task.note}`)
  const texts = m[1].split('; ').map((t) => t.replace(/\$/g, '').replace(/\{,\}/g, ','))
  return { texts, numbers: texts.map((t) => Number(t.replace(',', '.'))) }
}
const correctOf = (calc: PhysCalc, step: string) => calc.task.steps.find((s) => s.id === step)!.choices.find((c) => c.correct)!.content

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const sigma = (xs: readonly number[]) => Math.sqrt(xs.reduce((a, x) => a + (x - mean(xs)) ** 2, 0) / (xs.length - 1))
const near = (a: number, b: number, rel: number) => Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b), 1e-12)

// Unsicherheit u auf eine Stelle: gerundet und aufgerundet (Regel mancher Praktika) als Zahl, dazu die erste Ziffer
function roundBoth(u: number): { place: number; round: number; ceil: number } {
  const place = Math.floor(Math.log10(u))
  const scaled = u / 10 ** place
  return { place, round: Math.round(scaled), ceil: Math.ceil(scaled - 1e-9) }
}

describe('Messreihen: Daten', () => {
  it('Situationen: Ids eindeutig, Streuung oder große Streuung angegeben, Text mit der Zahl der Messungen', () => {
    expect(new Set(SITUATIONS.map((s) => s.id)).size).toBe(SITUATIONS.length)
    expect(SITUATIONS.length).toBeGreaterThanOrEqual(25)
    for (const s of SITUATIONS) {
      expect(s.spread !== undefined || s.wide !== undefined, s.id).toBe(true)
      expect(s.text, s.id).toContain('#')
      expect(s.center[0], s.id).toBeLessThan(s.center[1])
    }
    expect(SITUATIONS.filter((s) => s.wide).length).toBeGreaterThanOrEqual(3)
    expect(SITUATIONS.filter((s) => s.fine).length).toBeGreaterThanOrEqual(5)
  })

  it('Messwerte mit den Nachkommastellen ihrer Situation, mindestens drei verschiedene, alle positiv', () => {
    for (const level of LEVELS)
      for (const calc of ALL.get(level)!) {
        if (!calc.task.note!.includes('Messwerte in')) continue
        const s = SITUATIONS.find((x) => x.id === calc.substance)!
        const { texts, numbers } = valuesOf(calc)
        for (const t of texts) expect((t.split(',')[1] ?? '').length, `${calc.form} ${t}`).toBe(s.decimals)
        expect(new Set(texts).size, calc.form).toBeGreaterThanOrEqual(3)
        for (const x of numbers) expect(x).toBeGreaterThan(0)
      }
  })
})

describe('Messreihen: Gegenrechnung mit Kommazahlen', () => {
  it('Mittelwert, Summe der Abweichungsquadrate und σ wie nachgerechnet', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of ALL.get(level)!) {
        if (!calc.task.note!.includes('Messwerte in')) continue
        const { numbers } = valuesOf(calc)
        const steps = new Set(calc.task.steps.map((s) => s.id))
        if (steps.has('mittelwert')) expect(near(answerNumber(correctOf(calc, 'mittelwert')), mean(numbers), 1e-9), calc.form).toBe(true)
        if (steps.has('quadrate')) {
          const q = numbers.reduce((a, x) => a + (x - mean(numbers)) ** 2, 0)
          expect(near(answerNumber(correctOf(calc, 'quadrate')), q, 1e-6), `${calc.form} ${correctOf(calc, 'quadrate')}`).toBe(true)
        }
        if (steps.has('sigma')) expect(near(answerNumber(correctOf(calc, 'sigma')), sigma(numbers), 0.005), `${calc.form} ${correctOf(calc, 'sigma')}`).toBe(true)
        checked++
      }
    expect(checked).toBeGreaterThan(300)
  })

  it('Grundlagen σ aus der Summe der Abweichungsquadrate: √(Summe / (n − 1))', () => {
    for (const calc of calcsOf(1, 'sigma')) {
      const q = num(/= ([^$]+?)\\,(?:\\mathrm|\()/.exec(calc.task.note!)![1])
      const n = Number(calc.form.split(':')[2])
      expect(near(answerNumber(correctOf(calc, 'sigma')), Math.sqrt(q / (n - 1)), 0.005), calc.form).toBe(true)
    }
  })

  it('Ergebnis: Unsicherheit auf eine Stelle (Runden gleich Aufrunden, erste Ziffer 3 bis 9), Mittelwert auf dieselbe Stelle', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of ALL.get(level)!) {
        const step = calc.task.steps.find((s) => s.id === 'ergebnis')
        if (!step) continue
        let m: number
        let u: number
        if (calc.task.note!.includes('Messwerte in')) {
          const { numbers } = valuesOf(calc)
          const k = calc.form.startsWith('auswertung') ? Number(calc.form.split(':')[2]) : 1
          m = mean(numbers)
          u = k * sigma(numbers)
          expect(calc.task.note, calc.form).toContain({ 1: '68 %', 2: '95 %', 3: '99,7 %' }[k])
        } else {
          const shown = [...calc.task.note!.matchAll(/= ([^$]+?)\\,(?:\\mathrm|\{\})/g)].map((x) => num(x[1]))
          ;[m, u] = shown
        }
        const r = roundBoth(u)
        expect(r.round, `${calc.form}: ${u}`).toBe(r.ceil)
        expect(r.round, `${calc.form}: ${u}`).toBeGreaterThanOrEqual(3)
        expect(r.round, `${calc.form}: ${u}`).toBeLessThanOrEqual(9)
        expect(r.place, calc.form).toBeLessThanOrEqual(0)
        const parts = resultParts(step.choices.find((c) => c.correct)!.content)
        const decimals = -r.place
        expect(parts.unc, calc.form).toBe((r.round * 10 ** r.place).toFixed(decimals).replace('.', ','))
        expect(parts.mean, calc.form).toBe(m.toFixed(decimals).replace('.', ','))
        checked++
      }
    expect(checked).toBeGreaterThan(150)
  })

  it('keine falsche Antwort ist gleichwertig: andere Zahl oder andere Stellen', () => {
    for (const level of LEVELS)
      for (const calc of ALL.get(level)!)
        for (const step of calc.task.steps) {
          const right = step.choices.find((c) => c.correct)!.content
          for (const c of step.choices.filter((x) => !x.correct)) {
            expect(c.content, calc.form).not.toBe(right)
            if (step.id === 'ergebnis') {
              const [a, b] = [resultParts(right), resultParts(c.content)]
              expect(a.mean === b.mean && a.unc === b.unc, `${calc.form} ${c.content}`).toBe(false)
            } else if (step.id !== 'unsicherheit') expect(answerNumber(c.content), `${calc.form} ${step.id} ${c.content}`).not.toBe(answerNumber(right))
          }
        }
  })
})

describe('Messreihen: frei eintippen', () => {
  it('Mittelwert: richtig nur der Mittelwert selbst, ein einzelner Messwert nie; auf die Stellen der Messwerte gerundet „fast“', () => {
    let checked = 0
    for (const level of [1, 2] as const)
      for (const calc of calcsOf(level, 'mittelwert')) {
        const answer = calc.task.steps[0].numeric!
        const s = SITUATIONS.find((x) => x.id === calc.substance)!
        const { numbers } = valuesOf(calc)
        const m = ratToNumber(answer.value)
        expect(judgeNumber(answer.value, answer).kind).toBe('correct')
        for (const x of numbers) if (Math.abs(x - m) > 0.2 * 10 ** -s.decimals + 1e-12) expect(judgeNumber(parseDecimal(x.toFixed(s.decimals).replace('.', ','))!, answer).kind, `${calc.form} ${x}`).not.toBe('correct')
        // gerundet: richtig oder „fast“, außer der gerundete Wert ist genau ein typischer Fehler (etwa die Mitte zwischen kleinstem
        // und größtem Wert)
        const rounded = parseDecimal(m.toFixed(s.decimals).replace('.', ','))!
        const verdict = judgeNumber(rounded, answer)
        if (verdict.kind === 'error') expect(answer.wrongs.some((w) => Math.abs(ratToNumber(w.value) - ratToNumber(rounded)) <= answer.tolerance!.absolute + 1e-12), calc.form).toBe(true)
        else expect(['correct', 'close'], calc.form).toContain(verdict.kind)
        checked++
      }
    expect(checked).toBeGreaterThan(60)
  })
})

describe('Messreihen: Aufbau je Stufe', () => {
  it('Grundlagen ein Schritt je Aufgabe, Vertiefung Standardabweichung und Ergebnis in zwei, Klausurniveau drei bzw. vier', () => {
    for (const calc of ALL.get(1)!) expect(calc.task.steps, calc.form).toHaveLength(1)
    for (const calc of calcsOf(2, 'sigma')) expect(calc.task.steps.map((s) => s.id)).toEqual(['quadrate', 'sigma'])
    for (const calc of calcsOf(2, 'ergebnis')) expect(calc.task.steps.map((s) => s.id)).toEqual(['unsicherheit', 'ergebnis'])
    for (const calc of calcsOf(3, 'sigma')) expect(calc.task.steps.map((s) => s.id)).toEqual(['mittelwert', 'quadrate', 'sigma'])
    for (const calc of calcsOf(3, 'auswertung')) expect(calc.task.steps.map((s) => s.id)).toEqual(['mittelwert', 'quadrate', 'sigma', 'ergebnis'])
  })

  it('Grundlagen vier oder fünf Messwerte für den Mittelwert, Vertiefung sechs bis acht', () => {
    for (const calc of calcsOf(1, 'mittelwert')) expect([4, 5]).toContain(valuesOf(calc).numbers.length)
    for (const calc of calcsOf(2, 'mittelwert')) expect([6, 7, 8]).toContain(valuesOf(calc).numbers.length)
  })

  it('alle Rechenarten und Fälle der Rundung kommen vor', () => {
    const forms = (level: Level) => new Set(ALL.get(level)!.map((c) => c.form.split(':').slice(0, level === 3 ? 4 : 3).join(':')))
    for (const kind of ['mittelwert', 'sigma', 'ergebnis']) expect([...forms(1)].some((f) => f.startsWith(kind)), kind).toBe(true)
    for (const c of ['ergebnis:2:gleich', 'ergebnis:2:grob', 'ergebnis:2:fein', 'ergebnis:2:null']) expect(forms(2).has(c), c).toBe(true)
    for (const k of [1, 2, 3]) expect([...forms(3)].some((f) => f.startsWith(`auswertung:3:${k}:`)), `k = ${k}`).toBe(true)
    for (const c of ['grob', 'fein', 'null']) expect([...forms(3)].some((f) => f.startsWith('auswertung') && f.endsWith(c)), c).toBe(true)
  })
})

describe('Messreihen: Bild „Messreihe“ passt zur Aufgabe', () => {
  it('Punkte sind die Messwerte, Linie der Mittelwert, Band x̄ ± k·σ; verraten wird nichts vor der Antwort', () => {
    let pictures = 0
    for (const level of LEVELS)
      for (const calc of ALL.get(level)!) {
        const withData = calc.task.note!.includes('Messwerte in')
        for (const step of calc.task.steps) {
          if (!withData || step.id === 'unsicherheit') {
            expect(step.series, `${calc.form} ${step.id}`).toBeUndefined()
            continue
          }
          if (calc.form.startsWith('sigma:1') || (step.id === 'ergebnis' && !calc.form.startsWith('auswertung'))) continue
          const f = step.series!
          expect(f, `${calc.form} ${step.id}`).toBeDefined()
          pictures++
          const { texts, numbers } = valuesOf(calc)
          expect(f.points.map((p) => p.label)).toEqual(texts)
          for (const [i, p] of f.points.entries()) expect(near(p.at, numbers[i], 1e-12)).toBe(true)
          for (const p of f.points) expect(p.at > f.from && p.at < f.to).toBe(true)
          expect(near(f.mean!.at, mean(numbers), 1e-12)).toBe(true)
          if (step.id === 'mittelwert') expect([f.reveal, f.band, f.deviations]).toEqual(['mean', undefined, undefined])
          if (step.id === 'quadrate') expect([f.reveal, f.deviations]).toEqual([null, true])
          if (step.id === 'sigma' || step.id === 'ergebnis') {
            const k = step.id === 'sigma' ? 1 : Number(calc.form.split(':')[2])
            expect(f.reveal).toBe('band')
            expect(f.band!.k).toBe(k)
            expect(near(f.band!.to - f.band!.from, 2 * k * sigma(numbers), 1e-9)).toBe(true)
            expect(f.band!.from >= f.from && f.band!.to <= f.to).toBe(true)
          }
          // vor der Antwort verrät die Beschreibung für Vorlesehilfen weder Mittelwert noch Band
          if (f.reveal === 'mean') expect(f.words).not.toContain('Mittelwert')
          if (f.reveal === 'band') expect(f.words).not.toContain('Band')
          expect(f.ticks.length, calc.form).toBeGreaterThanOrEqual(3)
        }
      }
    expect(pictures).toBeGreaterThan(200)
  })
})

// Katalogbeispiele (docs/PLAN-M10.md, „Katalog der typischen Fehler“): Messreihe 0,52; 0,49; 0,50; 0,58; 0,51 s
describe('Messreihen: Katalogbeispiele', () => {
  const s = seriesOf([52, 49, 50, 58, 51], 2)
  const value = (list: { rule: string; value: { n: bigint; d: bigint } }[], rule: string) => ratToNumber(list.find((w) => w.rule === rule)!.value)
  const formula = (rule: string) => physErrorRule(rule).wrongFormula

  it('Mittelwert 0,52 s; durch n − 1: 0,65 s; Mitte zwischen 0,49 und 0,58: 0,535 s; letzten Wert vergessen: 0,418 s', () => {
    expect(ratToNumber(meanOf(s))).toBeCloseTo(0.52, 12)
    const w = meanWrongs(s)
    expect(value(w, 'phys-mittel-n-minus-1')).toBeCloseTo(0.65, 12)
    expect(value(w, 'phys-mittel-min-max')).toBeCloseTo(0.535, 12)
    expect(value(w, 'phys-mittel-wert-vergessen')).toBeCloseTo(0.418, 12)
    expect(formula('phys-mittel-n-minus-1')).toContain('0{,}65')
    expect(formula('phys-mittel-min-max')).toContain('0{,}535')
    expect(formula('phys-mittel-wert-vergessen')).toContain('0{,}418')
  })

  it('Summe der Abweichungsquadrate 0,0050 s²; ohne Quadrat 0; Beträge 0,12 s; Messwerte quadriert 1,357 s²', () => {
    expect(ratToNumber(squareSumOf(s))).toBeCloseTo(0.005, 12)
    const w = squareWrongs(s)
    expect(value(w, 'phys-sigma-ohne-quadrat')).toBe(0)
    expect(value(w, 'phys-sigma-betraege')).toBeCloseTo(0.12, 12)
    expect(ratToNumber(absSumOf(s))).toBeCloseTo(0.12, 12)
    expect(value(w, 'phys-sigma-werte-quadriert')).toBeCloseTo(1.357, 12)
    expect(ratToNumber(valueSquareSumOf(s))).toBeCloseTo(1.357, 12)
    expect(formula('phys-sigma-betraege')).toContain('0{,}12')
    expect(formula('phys-sigma-werte-quadriert')).toContain('1{,}357')
  })

  it('σ ≈ 0,0354 s; durch n 0,0316 s; ohne Wurzel 0,00125; Klammer 0,0177 s; mittlere Abweichung 0,024 s', () => {
    expect(ratToNumber(sigmaOf(s))).toBeCloseTo(Math.sqrt(0.005 / 4), 15)
    const w = sigmaWrongs(squareSumOf(s), 5, s)
    expect(value(w, 'phys-sigma-durch-n')).toBeCloseTo(0.0316228, 7)
    expect(value(w, 'phys-sigma-ohne-wurzel')).toBeCloseTo(0.00125, 12)
    expect(value(w, 'phys-sigma-klammer')).toBeCloseTo(0.0176777, 7)
    expect(value(w, 'phys-sigma-mittlere-abweichung')).toBeCloseTo(0.024, 12)
    expect(formula('phys-sigma-durch-n')).toContain('0{,}0316')
    expect(formula('phys-sigma-ohne-wurzel')).toContain('0{,}00125')
    expect(formula('phys-sigma-klammer')).toContain('0{,}0177')
    expect(formula('phys-sigma-mittlere-abweichung')).toContain('0{,}024')
  })

  // falsches Ergebnis zu einer Regel, ohne Klammer und Einheit verglichen
  const wrongResult = (series: typeof s, k: number, rule: string, known = false, askedK = false) => {
    const r = roundResult(series, k)!
    return resultWrongs(series, r, String.raw`\mathrm{s}`, known, askedK).find((w) => w.rule === rule)?.latex
  }

  it('Ergebnis (0,52 ± 0,04) s; alle Ziffern, Mittelwert zu genau, abgeschnitten wie im Katalog', () => {
    const r = roundResult(s, 1)!
    expect([r.mean.mantissa, r.unc.mantissa]).toEqual(['0,52', '0,04'])
    for (const rule of ['phys-unsicherheit-alle-ziffern', 'phys-unsicherheit-wert-zu-genau', 'phys-unsicherheit-abgeschnitten']) {
      expect(formula(rule), rule).toContain(wrongResult(s, 1, rule)!.replace(/\\,\\mathrm\{s\}$/, ''))
    }
  })

  it('Null am Ende fehlt: 0,45; 0,54; 0,53; 0,48; 0,50 s ergibt 0,5 statt 0,50', () => {
    const z = seriesOf([45, 54, 53, 48, 50], 2)
    expect(roundResult(z, 1)!.kind).toBe('null')
    expect(formula('phys-unsicherheit-null-fehlt')).toContain(wrongResult(z, 1, 'phys-unsicherheit-null-fehlt')!.replace(/\\,\\mathrm\{s\}$/, ''))
  })

  it('Mittelwert zu grob: Stab 124,28 bis 124,42 mm ergibt (124,4 ± 0,06) statt (124,36 ± 0,06)', () => {
    const g = seriesOf([12428, 12442, 12441, 12432, 12437], 2)
    expect([roundResult(g, 1)!.mean.mantissa, roundResult(g, 1)!.unc.mantissa]).toEqual(['124,36', '0,06'])
    expect(formula('phys-unsicherheit-wert-zu-grob')).toContain(wrongResult(g, 1, 'phys-unsicherheit-wert-zu-grob')!.replace(/\\,\\mathrm\{s\}$/, ''))
  })

  it('Stelle der Messwerte: fast gleiche Werte ergeben (124,358 ± 0,008) mm, nicht (124,36 ± 0,01) mm', () => {
    const f = seriesOf([12436, 12435, 12436, 12437, 12435, 12436], 2)
    const r = roundResult(f, 1)!
    expect([r.kind, r.mean.mantissa, r.unc.mantissa]).toEqual(['fein', '124,358', '0,008'])
    expect(formula('phys-unsicherheit-messstelle')).toContain(wrongResult(f, 1, 'phys-unsicherheit-messstelle')!.replace(/\\,\\mathrm\{s\}$/, ''))
  })

  it('Faktor verwechselt: für 95 % (0,52 ± 0,08) s, mit σ statt 2σ (0,52 ± 0,04) s', () => {
    const k = seriesOf([46, 56, 55, 51, 52], 2)
    const r = roundResult(k, 2)!
    expect([r.mean.mantissa, r.unc.mantissa]).toEqual(['0,52', '0,08'])
    expect(formula('phys-unsicherheit-faktor')).toContain(wrongResult(k, 2, 'phys-unsicherheit-faktor', false, true)!.replace(/\\,\\mathrm\{s\}$/, ''))
  })
})
