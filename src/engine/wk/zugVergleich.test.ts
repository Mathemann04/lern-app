import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { parseRichText } from '../explain/richText.ts'
import type { GuidedStep } from '../guided/types.ts'
import type { Calc } from '../quiz/calc.ts'
import { createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import {
  CLASS_SHAPES,
  CLASSES_PLOT,
  CRITERIA,
  CURVES_PLOT,
  MATERIAL_CLASSES,
  MATERIAL_CLASS_NAMES,
  MIN_LABEL_GAP,
  type MaterialClass,
  classBreak,
  classMax,
  classSlope,
  classesLayout,
  compareLayout,
  fractureRadius,
  fractureZ,
  pickZ,
  toughness,
  trueInNeck,
  trueLayout,
  trueStressCurve,
  verdictOf,
  yieldRatio,
} from './compare.ts'
import { wkGenerators } from './engine.ts'
import { WK_ERROR_RULES } from './errorRules.ts'
import { VERGLEICH_ERROR_RULES } from './errorRulesVergleich.ts'
import { type ClassesFigure, type CompareFigure, type TrueStressFigure, wkFigureById } from './figures.ts'
import { E_MODULI } from './materials.ts'
import { TENSILE_CLASSES, type TensileSpec, randomSpec, stressAtStrain, tensileCurve, tensilePoint, yieldStrength } from './tensile.ts'

// Prüfung von „Werkstoffe vergleichen“ (M5 Schritt 4b-2): Engine (Fläche unter der Kurve, Urteile, schematische Klassen, Bruchbild,
// wahre Spannung), Bilder („wk-vg“, „wk-wkl“, „wk-bruch“, „wk-ws“) und die vier Rechenarten. Jede richtige Antwort wird unabhängig
// aus den Angaben der Aufgabe (Text oder Kennwerte im Bild) nachgerechnet, jede falsche gegen die Formel bzw. Bedingung ihres Fehlers.

const COURSE = 'wk-zugversuch'
const generator = (kind: string) => wkGenerators(COURSE).find((g) => g.kind === kind)!

function calcsOf(kind: string, level: Level, count: number): Calc[] {
  const g = generator(kind)
  const out: Calc[] = []
  for (let s = 0; out.length < count && s < count * 3; s++) {
    const calc = g.generate(level, createRng(`vergleich-test:${kind}:${level}:${s}`), { level, seed: 10000 + s })
    if (calc) out.push(calc)
  }
  return out
}

function parseDe(text: string): number {
  const m = /(-?\d+(?:\{,\}\d+)?)(?:\s*\\cdot\s*10\^\{(-?\d+)\})?/.exec(text)
  if (!m) throw new Error(`Keine Zahl in ${text}`)
  return Number(m[1].replace('{,}', '.')) * 10 ** Number(m[2] ?? 0)
}
function given(note: string, symbol: string): number | null {
  const i = note.indexOf(`${symbol} = `)
  return i < 0 ? null : parseDe(note.slice(i + symbol.length + 3))
}
const close = (a: number, b: number, tol = 0.006) => Math.abs(a / b - 1) <= tol

// Antworten eines Zahlenschritts: richtige gegen den nachgerechneten Wert, falsche gegen die Formeln ihres Fehlers
function expectNumberStep(step: GuidedStep, expected: number, wrong: Readonly<Record<string, readonly number[]>>, context: string) {
  const right = step.choices.filter((c) => c.correct)
  expect(right.length, context).toBe(1)
  expect(step.choices.length, context).toBeGreaterThanOrEqual(3)
  const value = parseDe(right[0].content)
  expect(close(value, expected), `${context}: richtig ${value}, nachgerechnet ${expected}`).toBe(true)
  for (const c of step.choices.filter((x) => !x.correct)) {
    const v = parseDe(c.content)
    expect(Math.abs(v / value - 1), `${context}: ${c.errorRuleId} zu nah`).toBeGreaterThan(0.055)
    const formulas = wrong[c.errorRuleId!] ?? []
    expect(
      formulas.some((f) => close(v, f)),
      `${context}: ${c.errorRuleId} ${v} passt zu keiner Formel (${formulas.join(', ')})`,
    ).toBe(true)
  }
}

// Alle Formeln eines Texts mit KaTeX streng setzen (rote Felder auf Karten fielen sonst erst im Browser auf)
function expectKatex(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN(?![A-Z0-9])|\[object|null/)
  for (const segment of parseRichText(text).flat())
    if (segment.kind === 'math') expect(() => katex.renderToString(segment.latex, { throwOnError: true, strict: 'error' }), `${context}: ${segment.latex}`).not.toThrow()
}
function expectTexts(calc: Calc) {
  const context = calc.form
  expectKatex(calc.task.note ?? '', context)
  expectKatex(calc.task.resultText ?? '', context)
  for (const step of calc.task.steps) {
    for (const text of [step.question, step.hint, step.explanation.detailed, step.explanation.short, ...step.choices.map((c) => c.content)]) expectKatex(text, `${context} / ${step.id}`)
    for (const line of [step.established ?? []].flat()) expect(() => katex.renderToString(line, { throwOnError: true, strict: 'error' }), `${context}: ${line}`).not.toThrow()
    if (step.figure) expect(wkFigureById(step.figure), step.figure).toBeDefined()
  }
  if (calc.task.resultFigure) expect(wkFigureById(calc.task.resultFigure), calc.task.resultFigure).toBeDefined()
}

const SPECS: readonly TensileSpec[] = TENSILE_CLASSES.flatMap((cls) => {
  const rng = createRng(`vergleich-kennwerte:${cls}`)
  return Array.from({ length: 12 }, () => randomSpec(rng, cls))
})

// ---------------------------------------------------------------- Engine

describe('Werkstoffe vergleichen: Engine', () => {
  it('Fläche unter der Kurve: gleich der Summe über ein feines Raster und zwischen den einfachen Schranken', () => {
    for (const s of SPECS) {
      const end = tensilePoint(s, 'bruch')!.eps
      let grid = 0
      const n = 4000
      for (let i = 1; i <= n; i++) {
        const [a, b] = [(end * (i - 1)) / n, (end * i) / n]
        grid += ((stressAtStrain(s, a)! + stressAtStrain(s, b)!) / 2) * ((b - a) / 100)
      }
      expect(Math.abs(toughness(s) / grid - 1), `${s.cls}`).toBeLessThan(0.01)
      // höchstens R_m mal Dehnung bis zum Bruch, mindestens Streckgrenze mal bleibende Dehnung bis A_g
      expect(toughness(s)).toBeLessThan((s.Rm * end) / 100)
      expect(toughness(s)).toBeGreaterThan((0.6 * yieldStrength(s) * s.A) / 100)
    }
  })

  it('Urteile folgen den Kennwerten: R_m, E, Bruchdehnung mit Streckgrenzenverhältnis, Fläche', () => {
    let checked = 0
    for (const a of SPECS)
      for (const b of SPECS) {
        for (const c of CRITERIA) {
          const v = verdictOf(a, b, c)
          if (v === null) continue
          checked++
          const [x, y] = v === 'B' ? [b, a] : [a, b]
          if (c === 'fest') expect(x.Rm).toBeGreaterThanOrEqual(1.1 * y.Rm)
          if (c === 'steif') expect(v === 'gleich' ? a.E === b.E : x.E > y.E).toBe(true)
          if (c === 'zaeh') expect(toughness(x)).toBeGreaterThanOrEqual(1.2 * toughness(y))
          if (c === 'umform') {
            expect(x.A).toBeGreaterThanOrEqual(1.2 * y.A)
            expect(yieldRatio(x)).toBeLessThan(yieldRatio(y) - 0.029)
          }
        }
      }
    expect(checked).toBeGreaterThan(1000)
  })

  it('drei Werkstoffklassen schematisch: Keramik am steilsten und kürzesten ohne Fließen, Thermoplast am flachsten, weitesten und niedrigsten', () => {
    for (let v = 0; v < CLASS_SHAPES.length; v++) {
      expect(classSlope('keramik', v)).toBeGreaterThan(1.3 * classSlope('metall', v))
      expect(classSlope('metall', v)).toBeGreaterThan(3 * classSlope('kunststoff', v))
      expect(classBreak('kunststoff', v).x).toBeGreaterThan(classBreak('metall', v).x * 1.4)
      expect(classBreak('metall', v).x).toBeGreaterThan(classBreak('keramik', v).x * 5)
      // Zugfestigkeit des Thermoplasts etwa eine Zehnerpotenz unter der des Metalls
      expect(classMax('kunststoff', v)).toBeLessThan(0.2 * classMax('metall', v))
      // Keramik: Gerade bis zum Bruch; Metall: Maximum vor dem Bruch (Einschnürung)
      expect(classMax('keramik', v)).toBe(classBreak('keramik', v).y)
      expect(classMax('metall', v)).toBeGreaterThan(classBreak('metall', v).y)
      for (const order of [MATERIAL_CLASSES, [...MATERIAL_CLASSES].reverse()]) {
        const layout = classesLayout(order, v)
        for (const c of layout.curves) {
          expect(c.label.x).toBeGreaterThan(CLASSES_PLOT.x0)
          expect(c.label.x).toBeLessThan(CLASSES_PLOT.width - 4)
          expect(c.label.y).toBeGreaterThan(8)
        }
        const labels = layout.curves.map((c) => c.label)
        for (const [i, p] of labels.entries()) for (const q of labels.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(26)
      }
    }
  })

  it('Bruchbild: spröde ohne Einschnürung, verformt deutlich eingeschnürt bis zur Bruchstelle', () => {
    for (let t = 0; t <= 1; t += 0.05) expect(fractureRadius('sproede', t)).toBe(1)
    expect(fractureRadius('verformt', 0)).toBeCloseTo(0.6)
    expect(fractureRadius('verformt', 1)).toBeCloseTo(1)
    for (let t = 0.05; t <= 1; t += 0.05) expect(fractureRadius('verformt', t)).toBeGreaterThanOrEqual(fractureRadius('verformt', t - 0.05))
    expect(fractureZ('verformt')).toBe(64)
    expect(fractureZ('sproede')).toBe(0)
  })

  it('wahre Spannung: nie unter der Nennspannung, steigt bis zum Bruch, Querschnitt am Ende S₀ · (1 − Z)', () => {
    const rng = createRng('wahre-engine')
    for (const s of SPECS) {
      const z = pickZ(rng, s)
      expect(z, s.cls).not.toBeNull()
      const pts = trueStressCurve(s, z! / 100)
      for (const p of pts) expect(p.true).toBeGreaterThanOrEqual(p.nominal - 1e-9)
      const top = pts.findIndex((p) => p.nominal === s.Rm)
      for (let i = Math.max(1, top); i < pts.length; i++) expect(pts[i].true, `${s.cls} ${i}`).toBeGreaterThan(pts[i - 1].true)
      // vor der Einschnürung gleiches Volumen: σ_w = σ · (1 + ε)
      for (const p of pts.slice(1, top)) expect(p.true / p.nominal).toBeCloseTo(1 + p.eps / 100, 9)
      const end = trueInNeck(s, z! / 100, 1)
      expect(end.area).toBeCloseTo(1 - z! / 100, 9)
      expect(end.nominal).toBeCloseTo(s.fracture, 9)
      // Bild: alle Punkte im Rahmen, Punkt der Stelle auf beiden Kurven
      const layout = trueLayout(s, z! / 100, 0.5)
      for (const p of [...layout.nominal, ...layout.true]) {
        expect(p.x).toBeGreaterThanOrEqual(CURVES_PLOT.x0 - 1e-9)
        expect(p.x).toBeLessThanOrEqual(CURVES_PLOT.x1)
        expect(p.y).toBeGreaterThanOrEqual(CURVES_PLOT.y0)
      }
      expect(layout.mark!.true.y).toBeLessThan(layout.mark!.nominal.y)
    }
  })

  it('Bild zweier Kurven: Namen im Bild und auseinander, Anfang zeigt beide Geraden mit der Steigung E', () => {
    for (const a of SPECS.slice(0, 24))
      for (const b of SPECS.slice(24)) {
        for (const view of ['ganz', 'anfang'] as const) {
          const layout = compareLayout([a, b], view)
          const [p, q] = layout.curves.map((c) => c.label)
          expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThanOrEqual(MIN_LABEL_GAP - 1e-9)
          for (const c of layout.curves) {
            expect(c.label.x).toBeLessThan(CURVES_PLOT.width - 6)
            expect(c.label.y).toBeGreaterThan(8)
            for (const pt of c.points) expect(pt.x).toBeLessThanOrEqual(CURVES_PLOT.x1 + 1e-9)
          }
        }
        // im Anfang: steilere Gerade (größeres E) liegt bei derselben kleinen Dehnung höher
        const start = compareLayout([a, b], 'anfang')
        const slope = (pts: readonly { x: number; y: number }[]) => (pts[0].y - pts[1].y) / (pts[1].x - pts[0].x)
        if (a.E !== b.E) expect(slope(start.curves[0].points) > slope(start.curves[1].points)).toBe(a.E > b.E)
      }
  })
})

// ---------------------------------------------------------------- Bilder

describe('Werkstoffe vergleichen: Bilder', () => {
  const steel = 'b_210_355_330_2_510_18_28_420'
  const alu = 'a_70_250_300_8_12_260'
  it('gültige Ids ergeben ein Bild, ungültige keins', () => {
    for (const id of [`wk-vg:${steel},${alu}`, `wk-vg:${steel},${alu},anfang,werte`, `wk-vg:${steel},${alu},flaeche`, 'wk-wkl:kmt,v0', 'wk-wkl:tkm,v3,namen', 'wk-bruch:sproede', 'wk-bruch:verformt,namen', 'wk-bruch:beide', `wk-ws:${steel},z60`, `wk-ws:${steel},z60,p50`])
      expect(wkFigureById(id), id).toBeDefined()
    for (const id of [`wk-vg:${steel}`, `wk-vg:${steel},${alu},anfang,flaeche`, `wk-vg:${steel},${alu},lupe`, 'wk-wkl:kkt,v0', 'wk-wkl:kmt,v9', 'wk-wkl:kmt', 'wk-bruch:glatt', 'wk-bruch:beide,namen', `wk-ws:${steel}`, `wk-ws:${steel},z5`, `wk-ws:${steel},z60,p0`])
      expect(wkFigureById(id), id).toBeUndefined()
  })

  it('zwei Kurven: Unterschrift und Vorlesetext nennen die Gruppen nur im Ergebnis (mit Fläche), die Liste auch R_eL', () => {
    for (const extra of ['', ',anfang', ',werte', ',anfang,werte']) {
      const f = wkFigureById(`wk-vg:${steel},${alu}${extra}`) as CompareFigure
      for (const name of ['Baustahl', 'Aluminium', 'Titan', 'Vergütung']) expect(`${f.caption} ${f.description}`, extra).not.toContain(name)
    }
    expect((wkFigureById(`wk-vg:${steel},${alu},flaeche`) as CompareFigure).description).toContain('Aluminiumlegierung')
    expect((wkFigureById(`wk-vg:${steel},${alu},werte`) as CompareFigure).description).toContain('R_eL 330')
  })

  it('nummerierte Klassen verraten in Unterschrift und Beschreibung nicht, welche Kurve welche ist', () => {
    for (const order of ['kmt', 'mtk', 'tkm']) {
      const f = wkFigureById(`wk-wkl:${order},v1`) as ClassesFigure
      for (const name of Object.values(MATERIAL_CLASS_NAMES)) {
        expect(f.description).not.toContain(name)
        expect(f.caption.replace('Keramik, Metall und Thermoplast', '')).not.toContain(name)
      }
    }
  })
})

// ---------------------------------------------------------------- Rechnungen

const rulePredicate: Readonly<Record<string, (y: TensileSpec, x: TensileSpec) => boolean>> = {
  // y: Werkstoff der falschen Antwort, x: der richtige; der Fehler muss auf y führen
  'wk-zv-vg-fest-dehnung': (y, x) => y.A > x.A,
  'wk-zv-vg-fest-steigung': (y, x) => y.E >= x.E,
  'wk-zv-vg-steif-fest': (y, x) => y.Rm > x.Rm,
  'wk-zv-vg-steif-dehnung': (y, x) => y.A > x.A * 1.05 || x.A > y.A * 1.05,
  'wk-zv-vg-umform-fest': (y, x) => y.Rm > x.Rm,
  'wk-zv-vg-umform-verhaeltnis': (y, x) => yieldRatio(y) > yieldRatio(x),
  'wk-zv-vg-zaeh-fest': (y, x) => y.Rm > x.Rm,
  'wk-zv-vg-zaeh-dehnung': (y, x) => y.A > x.A,
  'wk-zv-vg-zaeh-steif': (y, x) => y.E > x.E,
  'wk-zv-vg-merkmal': () => true,
}

describe('Werkstoffe vergleichen: zwei Kurven', () => {
  it.each([1, 2, 3] as const)('Stufe %i: Urteile aus den Kennwerten im Bild, jeder Fehler passt zur falschen Antwort', (level) => {
    const calcs = calcsOf('zv-vergleich', level, 120)
    expect(calcs.length).toBe(120)
    for (const calc of calcs) {
      expectTexts(calc)
      for (const step of calc.task.steps) {
        const figure = wkFigureById(step.figure!) as CompareFigure
        const [a, b] = figure.specs
        const context = `${calc.form} / ${step.id}`
        if (step.id === 'verhaeltnis') {
          expect(figure.values, context).toBe(true)
          const s = step.question.includes('Werkstoff A') ? a : b
          const r = yieldStrength(s) / s.Rm
          expectNumberStep(
            step,
            r,
            { 'wk-zv-mw-verh-kehrwert': [1 / r], 'wk-zv-vg-verh-abstand': [1 - r], ...(s.yield.kind === 'ausgepraegt' ? { 'wk-zv-mw-verh-untere': [s.yield.ReL / s.Rm] } : {}) },
            context,
          )
          continue
        }
        expect(step.choices.length, context).toBe(3)
        if (step.id === 'steif') expect(figure.view, context).toBe('anfang')
        const v = verdictOf(a, b, step.id as 'fest')
        expect(v, context).not.toBeNull()
        const right = step.choices.find((c) => c.correct)!.content
        expect(right, context).toMatch(v === 'gleich' ? /^Beide/ : new RegExp(`^Werkstoff ${v} `))
        for (const c of step.choices.filter((x) => !x.correct)) {
          const rule = c.errorRuleId!
          if (c.content.startsWith('Beide')) {
            expect(['wk-zv-vg-gleich', 'wk-zv-vg-fest-steigung'], context).toContain(rule)
            if (rule === 'wk-zv-vg-fest-steigung') expect(a.E, context).toBe(b.E)
            continue
          }
          const letter = c.content.startsWith('Werkstoff A') ? 'A' : 'B'
          const [y, x] = letter === 'A' ? [a, b] : [b, a]
          expect(rulePredicate[rule]?.(y, x), `${context}: ${rule} passt nicht zu ${letter}`).toBe(true)
        }
        // fester nur, wenn auch die Streckgrenze höher liegt (beide sind Festigkeitswerte)
        if (step.id === 'fest') expect(yieldStrength(v === 'A' ? a : b)).toBeGreaterThan(yieldStrength(v === 'A' ? b : a))
      }
    }
  })

  it('Abwechslung: viele Formen je Stufe, auch gleich steife Paare', () => {
    for (const level of [1, 2, 3] as const) {
      const forms = new Set(calcsOf('zv-vergleich', level, 200).map((c) => c.form))
      expect(forms.size, `Stufe ${level}`).toBeGreaterThanOrEqual(level === 1 ? 20 : 40)
    }
    expect(calcsOf('zv-vergleich', 1, 200).some((c) => c.form.includes('steif-gleich'))).toBe(true)
  })

  it('Abwechslung der übrigen Rechenarten: Klassen, gleiche Last und wahre Spannung', () => {
    const count = (kind: string, level: Level) => new Set(calcsOf(kind, level, 200).map((c) => c.form)).size
    expect(count('zv-klassen', 1)).toBeGreaterThanOrEqual(60)
    expect(count('zv-klassen', 2)).toBeGreaterThanOrEqual(100)
    expect(count('zv-gleiche-last', 3)).toBeGreaterThanOrEqual(20)
    // 13 mögliche: Einschnürung früh oder spät je Gruppe, Bruch mit kleinem oder großem Z (Aluminium und Titan nur klein, Baustahl nur groß)
    expect(count('zv-wahre', 3)).toBeGreaterThanOrEqual(12)
  })
})

describe('Werkstoffe vergleichen: drei Werkstoffklassen', () => {
  it.each([1, 2] as const)('Stufe %i: Kurve und Klasse passen zum Bild, Eigenschaften zur Form der Kurven', (level) => {
    const calcs = calcsOf('zv-klassen', level, 100)
    expect(calcs.length).toBe(100)
    for (const calc of calcs) {
      expectTexts(calc)
      for (const step of calc.task.steps) {
        const figure = wkFigureById(step.figure!) as ClassesFigure
        expect(figure.labeled).toBe(false)
        const right = step.choices.find((c) => c.correct)!.content
        if (step.id.startsWith('klasse')) {
          const cls = (Object.entries(MATERIAL_CLASS_NAMES).find(([, name]) => name === step.title)![0]) as MaterialClass
          expect(right).toBe(`Kurve ${figure.order.indexOf(cls) + 1}`)
          for (const c of step.choices.filter((x) => !x.correct)) {
            const chosen = figure.order[Number(c.content.replace('Kurve ', '')) - 1]
            const pair = [cls, chosen].sort().join('-')
            const expected = pair === 'keramik-metall' ? 'wk-zv-kl-keramik-metall' : pair === 'kunststoff-metall' ? 'wk-zv-kl-metall-kunststoff' : 'wk-zv-kl-keramik-kunststoff'
            expect(c.errorRuleId, `${calc.form}: ${c.content}`).toBe(expected)
          }
          continue
        }
        const PROPERTY_RULES: Readonly<Record<string, string>> = { 'Am steifsten': 'wk-zv-kl-steif', 'Am weitesten dehnbar': 'wk-zv-kl-dehnbar', Spröde: 'wk-zv-kl-sproede', 'Am wenigsten fest': 'wk-zv-kl-fest' }
        for (const c of step.choices.filter((x) => !x.correct)) expect(c.errorRuleId, `${calc.form}: ${step.title}`).toBe(PROPERTY_RULES[step.title])
        // Eigenschaft aus den Kurven selbst: steilste, weiteste, ohne Fließen (Gerade), niedrigste
        const v = figure.variant
        const by = (f: (c: MaterialClass) => number) => [...MATERIAL_CLASSES].sort((p, q) => f(q) - f(p))[0]
        const expected =
          step.title === 'Am steifsten'
            ? by((c) => classSlope(c, v))
            : step.title === 'Am weitesten dehnbar'
              ? by((c) => classBreak(c, v).x)
              : step.title === 'Spröde'
                ? MATERIAL_CLASSES.find((c) => classMax(c, v) === classBreak(c, v).y && classBreak(c, v).x < 0.1)!
                : by((c) => -classMax(c, v))
        expect(right, `${calc.form}: ${step.title}`).toBe(MATERIAL_CLASS_NAMES[expected])
      }
    }
  })
})

describe('Werkstoffe vergleichen: gleiche Last, anderer Werkstoff', () => {
  it('Verlängerung und Durchmesser aus den Angaben nachgerechnet, falsche gegen ihre Formel; E-Moduln aus der Tabelle', () => {
    const calcs = calcsOf('zv-gleiche-last', 3, 150)
    expect(calcs.length).toBe(150)
    for (const calc of calcs) {
      expectTexts(calc)
      const note = calc.task.note!
      const [ea, eb] = [given(note, 'E_A')!, given(note, 'E_B')!]
      expect(Object.values(E_MODULI)).toContain(ea)
      expect(Object.values(E_MODULI)).toContain(eb)
      const [d, la, f, dla] = [given(note, 'd')!, given(note, 'l_A')!, given(note, 'F')!, given(note, '\\Delta l_A')!]
      const lb = given(note, 'l_B') ?? la
      const k = lb / la
      // Δl_A passt zu F, d, l und E (gezeigt auf drei Ziffern)
      expect(close((f * 1000 * la * 1000) / (((Math.PI * d * d) / 4) * ea * 1000), dla, 0.01), calc.form).toBe(true)
      // elastisch: Spannung in A höchstens 90 N/mm², im Stab aus B mit dem neuen Durchmesser höchstens 150 N/mm²
      const sigmaA = (f * 1000) / ((Math.PI * d * d) / 4)
      expect(sigmaA).toBeLessThan(92)
      expect((sigmaA * eb) / (ea * k), calc.form).toBeLessThanOrEqual(152)
      const [lengthen, diameter] = calc.task.steps
      const r = ea / eb
      expectNumberStep(lengthen, dla * r * k, { 'wk-zv-gl-umgekehrt': [(dla * k) / r], 'wk-zv-gl-gleich': [dla * k], 'wk-zv-gl-laenge': [dla * r] }, `${calc.form} Verlängerung`)
      expectNumberStep(
        diameter,
        d * Math.sqrt(r * k),
        { 'wk-zv-gl-ohne-wurzel': [d * r * k], 'wk-zv-gl-umgekehrt': [d * Math.sqrt(k / r)], 'wk-zv-gl-gleich': [d * Math.sqrt(k)], 'wk-zv-gl-laenge': [d * Math.sqrt(r)] },
        `${calc.form} Durchmesser`,
      )
    }
  })
})

describe('Werkstoffe vergleichen: Nenn- und wahre Spannung', () => {
  it('jede Antwort aus den Angaben nachgerechnet; die Werte passen zum Bild der Kurven', () => {
    const calcs = calcsOf('zv-wahre', 3, 150)
    expect(calcs.length).toBe(150)
    let neck = 0
    for (const calc of calcs) {
      expectTexts(calc)
      const note = calc.task.note!
      const d0 = given(note, 'd_0')!
      const s0 = (Math.PI * d0 * d0) / 4
      const figure = wkFigureById(calc.task.resultFigure!) as TrueStressFigure
      if (calc.form.includes('einschnuerung')) {
        neck++
        const [f, d] = [given(note, 'F')!, given(note, 'd')!]
        const s = (Math.PI * d * d) / 4
        const [nominal, truth, percent] = calc.task.steps
        const sn = (f * 1000) / s0
        const sw = (f * 1000) / s
        expectNumberStep(nominal, sn, { 'wk-zv-kn': [f / s0], 'wk-zv-kreis-ohne-4': [(f * 1000) / (Math.PI * d0 * d0)], 'wk-zv-ws-vertauscht': [sw] }, `${calc.form} σ`)
        expectNumberStep(truth, sw, { 'wk-zv-ws-s0': [sn], 'wk-zv-ws-durchmesser': [(sn * d0) / d], 'wk-zv-kreis-ohne-4': [(f * 1000) / (Math.PI * d * d)] }, `${calc.form} σ_w`)
        const q = (d0 / d) ** 2
        expectNumberStep(percent, (q - 1) * 100, { 'wk-zv-ws-prozent-bezug': [(1 - 1 / q) * 100], 'wk-zv-ws-faktor': [q * 100], 'wk-zv-ws-durchmesser': [(d0 / d - 1) * 100] }, `${calc.form} %`)
        // Bild: die Stelle der Kurve hat (bis auf das Runden) dieselben Spannungen
        const at = trueInNeck(figure.spec, figure.z, figure.mark!)
        expect(close(at.nominal, sn, 0.01), calc.form).toBe(true)
        expect(close(at.true, sw, 0.03), calc.form).toBe(true)
        expect(d).toBeLessThan(d0)
      } else {
        const [fu, z] = [given(note, 'F_u')!, given(note, 'Z')! / 100]
        expect(close(z, figure.z, 1e-9)).toBe(true)
        const [area, truth, percent] = calc.task.steps
        const su = s0 * (1 - z)
        expectNumberStep(area, su, { 'wk-zv-ws-z-rest': [s0 * z], 'wk-zv-ws-z-durchmesser': [(Math.PI * (d0 * (1 - z)) ** 2) / 4], 'wk-zv-kreis-ohne-4': [Math.PI * d0 * d0 * (1 - z)] }, `${calc.form} S_u`)
        const sn = (fu * 1000) / s0
        // gerechnet mit dem gezeigten S_u (drei Ziffern)
        const suShown = Number(su.toPrecision(3))
        expect(close(parseDe(area.choices.find((c) => c.correct)!.content), suShown, 1e-9), calc.form).toBe(true)
        expectNumberStep(truth, (fu * 1000) / suShown, { 'wk-zv-ws-s0': [sn], 'wk-zv-ws-mal': [sn * (1 - z)], 'wk-zv-kn': [fu / suShown] }, `${calc.form} σ_w`)
        expectNumberStep(percent, (z / (1 - z)) * 100, { 'wk-zv-ws-prozent-bezug': [z * 100], 'wk-zv-ws-faktor': [100 / (1 - z)] }, `${calc.form} %`)
        // Bild: Bruchkraft passt zur Nennspannung beim Bruch der Kurve
        expect(close(sn, figure.spec.fracture, 0.01), calc.form).toBe(true)
      }
    }
    expect(neck).toBeGreaterThan(40)
    expect(neck).toBeLessThan(110)
  })
})

describe('Werkstoffe vergleichen: Fehler', () => {
  it('jeder neue Fehler steht in der Liste, hat ein Katalogbeispiel, das KaTeX streng setzt, und kommt in einer Rechenart vor', () => {
    const all = new Set(WK_ERROR_RULES.map((r) => r.id))
    const used = new Set(wkGenerators(COURSE).flatMap((g) => g.errors))
    for (const r of VERGLEICH_ERROR_RULES) {
      expect(all.has(r.id)).toBe(true)
      expect(used.has(r.id), r.id).toBe(true)
      expect(() => katex.renderToString(r.wrongFormula, { throwOnError: true, strict: 'error' }), r.id).not.toThrow()
      expectKatex(r.why.detailed, r.id)
      expectKatex(r.why.short, r.id)
    }
  })

  it('die Kurven der Rechnungen nutzen nur Kennwerte, deren Bild sich zeichnen lässt', () => {
    for (const s of SPECS) expect(tensileCurve(s).length).toBeGreaterThan(100)
  })
})
