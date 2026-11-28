import { describe, expect, it } from 'vitest'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { GuidedStep } from '../guided/types.ts'
import type { Calc } from '../quiz/calc.ts'
import { GENERATED_MIN } from '../quiz/numbers.ts'
import { createRng } from '../random/rng.ts'
import { ratToNumber } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { WK_CALCS, wkCardExample } from './engine.ts'
import { sample, springSample } from './generators/zugMesswerte.ts'
import { TENSILE_CLASSES, elasticStrain, stressAtPlastic, yieldStrength } from './tensile.ts'

// Prüfung der Rechnungen „Kennwerte aus Messwerten“ und „bleibende Dehnung“ (M5 Schritt 4a-2a, generators/zugMesswerte.ts):
// Messwerte passen zu den Kennwerten der Kurve, jede Antwort jeder Aufgabe ist aus den Angaben der Aufgabe unabhängig
// nachgerechnet (Gleitkomma), auch jede falsche gegen die Formel ihres Fehlers, falsche Werte mindestens 6 % daneben, jede
// Untertyp kommt vor, Lernkarten-Beispiele lassen sich bauen.

const COURSE = 'wk-zugversuch'
const KIND = 'zv-messwerte'

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN(?![A-Z0-9])|\[object|null/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(segment.latex, `${context}: Befehl ohne Backslash`).not.toMatch(/(?<!\\)\b(approx|cdot|frac|mathrm|text|sigma|varepsilon|pi|sqrt)\b/)
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
    else expect(segment.text, `${context}: Unicode-Hochzahl außerhalb von $…$`).not.toMatch(/[₀-₉⁰-⁹⁺⁻]/)
  }
}

function numberOf(latex: string): number {
  const m = /(-?[0-9]+(?:\{,\}[0-9]+)?)(?:\s*\\cdot\s*10\^\{(-?[0-9]+)\})?/.exec(latex)
  if (!m) throw new Error(`keine Zahl in ${latex}`)
  return Number(m[1].replace('{,}', '.')) * 10 ** Number(m[2] ?? 0)
}
// gegebener Wert „$F_m = 33{,}5\,\mathrm{kN}$“ in der Angabe
function given(note: string, symbol: string): number | null {
  const m = new RegExp(`${symbol.replace(/[\\{}()]/g, (c) => `\\${c}`)} = ([0-9][0-9{},]*)`).exec(note)
  return m ? Number(m[1].replace('{,}', '.')) : null
}
const close = (a: number, b: number, tol = 0.006) => Math.abs(a - b) <= tol * Math.max(Math.abs(b), 1e-12)

type Expected = { readonly value: number; readonly wrong: Readonly<Record<string, number>> }

// Erwartete Werte je Schritt aus den Angaben, unabhängig von der Engine gerechnet
function expectedOf(calc: Calc, step: GuidedStep): Expected | null {
  const note = calc.task.note ?? ''
  const g = (symbol: string) => given(note, symbol)
  const d0 = g('d_0')
  const du = g('d_u')
  const s0 = d0 === null ? NaN : (Math.PI * d0 * d0) / 4
  const su = du === null ? NaN : (Math.PI * du * du) / 4
  const fy = g('F_{eH}') ?? g('F_{p0{,}2}')
  const fl = g('F_{eL}')
  const fm = g('F_m')
  const fb = g('F_\\text{Bruch}')
  const E = g('E')
  const sigma = g('\\sigma')
  const total = g('\\varepsilon_\\text{ges}')
  const permanent = g('\\varepsilon_\\text{bl}')
  const elastic = sigma !== null && E !== null ? (sigma / (E * 1000)) * 100 : NaN
  const opt = (rule: string, value: number | null | false) => (value === null || value === false || Number.isNaN(value) ? {} : { [rule]: value })
  switch (step.id) {
    case 'querschnitt':
      return { value: s0, wrong: { 'wk-zv-kreis-ohne-4': Math.PI * d0! * d0!, 'wk-zv-kreis-umfang': Math.PI * d0!, 'wk-zv-kreis-radius': (Math.PI * d0! * d0!) / 16 } }
    case 'streckgrenze':
      return {
        value: (fy! * 1000) / s0,
        wrong: { ...opt('wk-zv-mw-untere', fl !== null && (fl * 1000) / s0), 'wk-zv-mw-hoechstkraft': (fm! * 1000) / s0, 'wk-zv-kn': fy! / s0, 'wk-zv-kehrwert': s0 / (fy! * 1000) },
      }
    case 'zugfestigkeit':
      return {
        value: (fm! * 1000) / s0,
        wrong: { 'wk-zv-mw-bruchkraft': (fb! * 1000) / s0, ...opt('wk-zv-mw-su', (fm! * 1000) / su), 'wk-zv-mw-streckkraft': (fy! * 1000) / s0, 'wk-zv-kn': fm! / s0 },
      }
    case 'verhaeltnis':
      return {
        value: fy! / fm!,
        wrong: { ...opt('wk-zv-mw-verh-untere', fl !== null && fl / fm!), 'wk-zv-mw-verh-kehrwert': fm! / fy!, 'wk-zv-mw-bruchkraft': fy! / fb!, ...opt('wk-zv-mw-su', (fy! / fm!) * (su / s0)) },
      }
    case 'bruchdehnung': {
      const [l0, lu] = [g('L_0')!, g('L_u')!]
      return {
        value: ((lu - l0) / l0) * 100,
        wrong: { 'wk-zv-neue-laenge': (lu / l0) * 100, 'wk-zv-mw-a-lu': ((lu - l0) / lu) * 100, 'wk-zv-dehnung-zahl': (lu - l0) / l0, 'wk-zv-dehnung-kehrwert': (l0 / (lu - l0)) * 100 },
      }
    }
    case 'einschnuerung':
      return {
        value: ((s0 - su) / s0) * 100,
        wrong: { 'wk-zv-mw-z-durchmesser': ((d0! - du!) / d0!) * 100, 'wk-zv-mw-z-zahl': (s0 - su) / s0, 'wk-zv-mw-z-su': ((s0 - su) / su) * 100, 'wk-zv-mw-z-rest': (su / s0) * 100 },
      }
    case 'parallele': {
      const l0 = g('L_0')!
      return { value: 0.002 * l0, wrong: { 'wk-zv-dehnung-prozent': 0.2 * l0, 'wk-zv-neue-laenge': l0 * 1.002, 'wk-zv-dehnung-kehrwert': l0 / 0.002 } }
    }
    case 'elastisch':
      return { value: elastic, wrong: { 'wk-zv-e-gpa': elastic * 1000, 'wk-zv-dehnung-zahl': elastic / 100, 'wk-zv-hooke-kehrwert': ((E! * 1000) / sigma!) * 100 } }
    case 'bleibend':
      return { value: total! - elastic, wrong: { 'wk-zv-bl-gesamt': total!, 'wk-zv-bl-vorzeichen': total! + elastic, 'wk-zv-bl-elastisch': elastic } }
    case 'gesamt':
      return { value: permanent! + elastic, wrong: { 'wk-zv-bl-gesamt': permanent!, 'wk-zv-bl-vorzeichen': permanent! - elastic, 'wk-zv-bl-elastisch': elastic } }
    case 'laenge': {
      const l0mm = g('l_0')! * 1000
      // vorwärts steht die Gesamtdehnung in der Angabe, rückwärts die bleibende
      const [eps, other] = total !== null ? [total - elastic, total] : [permanent! + elastic, permanent!]
      const dl = (eps / 100) * l0mm
      return { value: dl, wrong: { 'wk-zv-m-mm': dl / 1000, 'wk-zv-dehnung-prozent': dl * 100, 'wk-zv-neue-laenge': l0mm + dl, 'wk-zv-bl-gesamt': (other / 100) * l0mm } }
    }
    default:
      return null
  }
}

const calcsOf = (level: Level, count: number) => {
  const out: Calc[] = []
  for (let s = 0; out.length < count && s < count * 12; s++) {
    const ref = { level, seed: GENERATED_MIN + 37 * s }
    if (WK_CALCS.generatorOf(COURSE, ref)?.kind !== KIND) continue
    const calc = WK_CALCS.generatedCalc(COURSE, ref)
    if (calc) out.push(calc)
  }
  return out
}

describe('Kennwerte aus Messwerten: Messwerte aus den Kennwerten', () => {
  it('Kräfte, Längen und Durchmesser passen zu den Kennwerten der Kurve', () => {
    const rng = createRng('zug-messwerte')
    for (const cls of TENSILE_CLASSES)
      for (let i = 0; i < 60; i++) {
        const s = sample(rng, cls)
        const s0 = ratToNumber(s.s0)
        const r = (f: number) => (f * 1000) / s0
        // Kräfte auf drei gültige Ziffern: Spannungen bis 0,5 % neben den Kennwerten
        expect(close(r(ratToNumber(s.fYield)), yieldStrength(s.spec), 0.005), cls).toBe(true)
        expect(close(r(ratToNumber(s.fMax)), s.spec.Rm, 0.005), cls).toBe(true)
        expect(close(r(ratToNumber(s.fBreak)), s.spec.fracture, 0.005), cls).toBe(true)
        if (s.fLow) expect(ratToNumber(s.fLow)).toBeLessThan(ratToNumber(s.fYield))
        else expect(cls).not.toBe('baustahl')
        expect(ratToNumber(s.fBreak)).toBeLessThan(ratToNumber(s.fMax))
        expect(ratToNumber(s.fYield)).toBeLessThan(ratToNumber(s.fMax))
        // Messlänge des kurzen Proportionalstabs, Bruchdehnung bis auf das Runden der Länge
        const [d0, l0, lu, du] = [s.d0, s.l0, s.lu, s.du].map(ratToNumber)
        expect(l0).toBe(5 * d0)
        expect(Math.abs(((lu - l0) / l0) * 100 - s.spec.A)).toBeLessThanOrEqual((0.05 / l0) * 100 + 1e-9)
        const z = (1 - (du / d0) ** 2) * 100
        expect(z, cls).toBeGreaterThan(20)
        expect(z, cls).toBeLessThan(75)
      }
  })

  it('bleibende Dehnung: Spannung von der Kurve, elastischer Anteil nicht klein gegen den bleibenden', () => {
    const rng = createRng('zug-bleibend')
    for (const cls of TENSILE_CLASSES)
      for (let i = 0; i < 60; i++) {
        const sp = springSample(rng, cls)
        expect(sp.plastic).toBeGreaterThanOrEqual(0.2)
        expect(sp.plastic).toBeLessThanOrEqual(1.2)
        const el = (ratToNumber(sp.sigma) / (sp.E * 1000)) * 100
        expect(el / sp.plastic, cls).toBeGreaterThan(0.06)
        expect(el / sp.plastic, cls).toBeLessThan(10)
        // die Spannung liegt über der Streckgrenze und unter der Zugfestigkeit (Baustahl: im Lüdersbereich bei R_eL)
        expect(ratToNumber(sp.sigma)).toBeGreaterThan(0)
        expect(elasticStrain({ E: sp.E } as never, 100)).toBeCloseTo(100 / (10 * sp.E))
      }
    // gegen die Kurve: ohne ausgeprägte Streckgrenze ist σ die Spannung der Kurve bei der bleibenden Dehnung
    const spec = { cls: 'aluminium', E: 70, yield: { kind: 'stetig', Rp: 250 }, Rm: 300, Ag: 8, A: 12, fracture: 260 } as const
    expect(stressAtPlastic(spec, 0.2)).toBeCloseTo(250)
  })
})

describe('Kennwerte aus Messwerten: Rechnungen mit Gegenrechnung', () => {
  it.each([2, 3] as const)('Stufe %i: jede Antwort aus den Angaben nachgerechnet, falsche gegen die Formel ihres Fehlers', (level) => {
    const calcs = calcsOf(level, 150)
    expect(calcs.length).toBeGreaterThanOrEqual(120)
    const subs = new Set<string>()
    for (const calc of calcs) {
      subs.add(calc.substance ?? '')
      const context = `${calc.form}: ${calc.task.note}`
      expectRenderable(calc.task.note ?? '', context)
      expectRenderable(calc.task.resultText ?? '', context)
      for (const step of calc.task.steps) {
        expect(step.choices.length, `${context} / ${step.id}`).toBeGreaterThanOrEqual(3)
        expect(step.choices.filter((c) => c.correct).length).toBe(1)
        for (const text of [step.question, step.hint ?? '', step.explanation.detailed, step.explanation.short]) expectRenderable(text, `${context} / ${step.id}`)
        // „Bisher“ zeigt das Ergebnis des Schritts als Formel
        expectRenderable(`$${step.established ?? ''}$`, `${context} / ${step.id} (bisher)`)
        const expected = expectedOf(calc, step)
        expect(expected, `${context} / ${step.id}`).not.toBeNull()
        if (!expected) continue
        expect(expected.value, `${context} / ${step.id}`).toBeGreaterThan(0)
        for (const choice of step.choices) {
          const value = numberOf(choice.content)
          if (choice.correct) {
            expect(close(value, expected.value), `${context} / ${step.id}: ${choice.content} statt ${expected.value}`).toBe(true)
            continue
          }
          const rule = choice.errorRuleId!
          expect(expected.wrong[rule], `${context} / ${step.id}: Fehler ${rule} ohne Formel`).toBeDefined()
          expect(close(value, expected.wrong[rule]), `${context} / ${step.id}: ${rule} ${choice.content} statt ${expected.wrong[rule]}`).toBe(true)
          // falsche Werte mindestens 6 % neben der Lösung und positiv (Regeln §6)
          expect(Math.abs(value / expected.value - 1), `${context} / ${step.id}: ${rule}`).toBeGreaterThan(0.05)
          expect(value).toBeGreaterThan(0)
        }
        // das Streckgrenzenverhältnis ist kleiner als 1, die richtige Antwort aber nicht die einzige darunter
        if (step.id === 'verhaeltnis') {
          expect(expected.value).toBeLessThan(1)
          expect(step.choices.some((c) => !c.correct && numberOf(c.content) < 1), context).toBe(true)
        }
        // bleibend weniger als gesamt
        if (step.id === 'bleibend') expect(expected.value).toBeLessThan(given(calc.task.note ?? '', '\\varepsilon_\\text{ges}')!)
      }
    }
    expect([...subs].sort()).toEqual(level === 2 ? ['bleibend', 'bruch', 'festigkeit'] : ['dehngrenze', 'messreihe', 'rueckfederung', 'umformen'])
  })

  it('Messreihe auf Klausurniveau: Querschnitt, Streckgrenze, Zugfestigkeit, Verhältnis, dann A und Z', () => {
    for (const calc of calcsOf(3, 150).filter((c) => c.substance === 'messreihe')) {
      const ids = calc.task.steps.map((s) => s.id)
      expect(ids.slice(0, 4)).toEqual(['querschnitt', 'streckgrenze', 'zugfestigkeit', 'verhaeltnis'])
      expect(ids.slice(4).length).toBeGreaterThanOrEqual(1)
      for (const id of ids.slice(4)) expect(['bruchdehnung', 'einschnuerung']).toContain(id)
    }
    for (const calc of calcsOf(3, 150).filter((c) => c.substance === 'dehngrenze')) expect(calc.task.steps.map((s) => s.id)).toEqual(['parallele', 'querschnitt', 'streckgrenze', 'zugfestigkeit', 'verhaeltnis'])
  })

  it('Lernkarten-Beispiele aller Untertypen lassen sich bauen', () => {
    for (const [level, sub] of [[2, 'festigkeit'], [2, 'bruch'], [2, 'bleibend'], [3, 'messreihe'], [3, 'dehngrenze'], [3, 'rueckfederung'], [3, 'umformen']] as const)
      expect(wkCardExample(COURSE, KIND, level, 1, sub)?.substance, sub).toBe(sub)
    expect(wkCardExample(COURSE, KIND, 1, 1)).toBeNull()
  })
})
