import { describe, expect, it } from 'vitest'
import type { GuidedStep } from '../guided/types.ts'
import type { Calc } from '../quiz/calc.ts'
import { createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { NECK, ZUG_QUESTIONS_4B1 } from './bank/zug3.ts'
import { wkGenerators } from './engine.ts'
import { type ForceFigure, type SpecimenFigure, wkFigureById } from './figures.ts'
import {
  BOLTS_BY_RE,
  BOLT_CLASSES,
  FORCE_PLOT,
  boltRe,
  boltRm,
  circleArea,
  curveToMax,
  forceLayout,
  forcePoint,
  markPointOf,
  niceScale,
  rootGauge,
  roundGauge,
  roundProbe,
  weakestBoltFor,
} from './specimen.ts'
import { TENSILE_CLASSES, randomSpec, tensilePoint, tensileSpecId } from './tensile.ts'

// Prüfung von „Proben und Schraubenklassen“ (M5 Schritt 4b-1): Engine (Proportionalstab rund gleich √S₀-Form, Schraubenklassen,
// Kraft und Verlängerung aus der σ-ε-Kurve), Bilder („wk-pr“, „wk-kv“) und die drei Rechenarten. Jede richtige Antwort wird
// unabhängig aus den Zahlen der Aufgabe nachgerechnet, jede falsche gegen die Formel ihres Fehlers; beim Umrechnen prüft die
// Kurve im Bild das Ergebnis noch einmal (Punkt von Probe B auf ihrer eigenen Kraft-Verlängerungs-Kurve).

const COURSE = 'wk-zugversuch'
const generator = (kind: string) => wkGenerators(COURSE).find((g) => g.kind === kind)!

function calcsOf(kind: string, level: Level, count: number): Calc[] {
  const g = generator(kind)
  const out: Calc[] = []
  for (let s = 0; out.length < count && s < count * 3; s++) {
    const calc = g.generate(level, createRng(`proben-test:${kind}:${level}:${s}`), { level, seed: 10000 + s })
    if (calc) out.push(calc)
  }
  return out
}

// Zahl in deutscher Schreibweise aus LaTeX: „50{,}5“, „3{,}71 \cdot 10^{4}“
function parseDe(text: string): number {
  const m = /(-?\d+(?:\{,\}\d+)?)(?:\s*\\cdot\s*10\^\{(-?\d+)\})?/.exec(text)
  if (!m) throw new Error(`Keine Zahl in ${text}`)
  return Number(m[1].replace('{,}', '.')) * 10 ** Number(m[2] ?? 0)
}
// Wert hinter „<Zeichen> = “ in der Angabe (das erste Vorkommen ab start)
function given(note: string, symbol: string, start = 0): number | null {
  const i = note.indexOf(`${symbol} = `, start)
  return i < 0 ? null : parseDe(note.slice(i + symbol.length + 3))
}
const close = (a: number, b: number, tol = 0.006) => Math.abs(a / b - 1) <= tol
const three = (x: number) => Number(x.toPrecision(3))

function expectStep(step: GuidedStep, expected: number, wrongFormulas: Readonly<Record<string, readonly number[]>>, context: string) {
  const right = step.choices.filter((c) => c.correct)
  expect(right.length, context).toBe(1)
  expect(step.choices.length, context).toBeGreaterThanOrEqual(3)
  const value = parseDe(right[0].content)
  expect(close(value, expected), `${context}: richtig ${value}, nachgerechnet ${expected}`).toBe(true)
  for (const c of step.choices.filter((x) => !x.correct)) {
    const v = parseDe(c.content)
    expect(Math.abs(v / value - 1), `${context}: ${c.errorRuleId} zu nah`).toBeGreaterThan(0.055)
    const formulas = wrongFormulas[c.errorRuleId!] ?? []
    expect(formulas.some((f) => close(v, f)), `${context}: ${c.errorRuleId} ${v} passt zu keiner Formel (${formulas.join(', ')})`).toBe(true)
  }
}

const factorOf = (note: string) => (/kurze[rn]? Proportionalst/.test(note) ? { f: 5, k: 5.65 } : { f: 10, k: 11.3 })
const other = (f: number) => (f === 5 ? { f: 10, k: 11.3 } : { f: 5, k: 5.65 })

// ---------------------------------------------------------------- Engine

describe('Proben: Proportionalstab und Schraubenklassen', () => {
  it('bei Rundproben ergeben 5 · d₀ und 5,65 · √S₀ (bzw. 10 und 11,3) fast dieselbe Messlänge', () => {
    for (const d of [4, 6, 10, 16, 20])
      for (const g of ['kurz', 'lang'] as const) {
        const ratio = rootGauge(circleArea(d), g) / roundGauge(d, g)
        expect(ratio, `${d} ${g}`).toBeGreaterThan(1)
        expect(ratio, `${d} ${g}`).toBeLessThan(1.003)
      }
  })

  it('Klassen: R_m = 100 · x, R_e = 10 · x · y, R_e < R_m, sortiert nach R_e; schwächste ausreichende Klasse', () => {
    for (const c of BOLT_CLASSES) {
      expect(boltRm(c)).toBe(100 * c.x)
      expect(boltRe(c)).toBe(10 * c.x * c.y)
      expect(boltRe(c)).toBeLessThan(boltRm(c))
    }
    for (let i = 1; i < BOLTS_BY_RE.length; i++) expect(boltRe(BOLTS_BY_RE[i])).toBeGreaterThan(boltRe(BOLTS_BY_RE[i - 1]))
    // Werte der frei zugänglichen Norm (Nennwerte) als zweite, unabhängige Liste
    const NORM: Readonly<Record<string, readonly [number, number]>> = { '4.6': [400, 240], '5.8': [500, 400], '8.8': [800, 640], '10.9': [1000, 900], '12.9': [1200, 1080] }
    for (const [name, [rm, re]] of Object.entries(NORM)) {
      const c = BOLT_CLASSES.find((b) => `${b.x}.${b.y}` === name)!
      expect([boltRm(c), boltRe(c)], name).toEqual([rm, re])
    }
    expect(weakestBoltFor(450)).toEqual({ x: 6, y: 8 })
    expect(weakestBoltFor(500)).toEqual({ x: 8, y: 8 })
    expect(weakestBoltFor(2000)).toBeNull()
  })

  it('Kraft und Verlängerung: aus der σ-ε-Kurve, bis zur Höchstkraft, alles im Bild, als σ-ε-Kurve gleich', () => {
    const rng = createRng('proben-kurven')
    for (const cls of TENSILE_CLASSES)
      for (let i = 0; i < 5; i++) {
        const spec = randomSpec(rng, cls)
        const probes = [{ s0: 50, l0: 50 }, roundProbe(12, 60), { s0: 25, l0: 100 }]
        const layout = forceLayout(spec, probes, i % 2 === 0 ? 'max' : 'streck')
        const top = tensilePoint(spec, 'Rm')!
        expect(curveToMax(spec).at(-1)).toEqual(top)
        for (const [j, c] of layout.curves.entries()) {
          for (const p of [...c.force, ...c.strain]) {
            expect(p.x).toBeGreaterThanOrEqual(FORCE_PLOT.x0 - 1e-9)
            expect(p.x).toBeLessThanOrEqual(FORCE_PLOT.x1 + 1e-9)
            expect(p.y).toBeGreaterThanOrEqual(FORCE_PLOT.y0 - 1e-9)
            expect(p.y).toBeLessThanOrEqual(FORCE_PLOT.y1 + 1e-9)
          }
          expect(c.strain).toEqual(layout.curves[0].strain)
          const point = markPointOf(spec, i % 2 === 0 ? 'max' : 'streck')
          expect(c.mark!.at.f).toBeCloseTo((point.sigma * probes[j].s0) / 1000, 9)
          expect(c.mark!.at.dl).toBeCloseTo((point.eps / 100) * probes[j].l0, 9)
        }
        // doppelter Querschnitt: doppelte Kraft an derselben Stelle; vierfache Messlänge: vierfache Verlängerung
        const [a, , c] = layout.curves
        expect(forcePoint(top, { s0: 100, l0: 50 }).f / forcePoint(top, probes[0]).f).toBeCloseTo(2, 9)
        expect(c.mark!.at.dl / a.mark!.at.dl).toBeCloseTo(2, 9)
      }
  })

  it('Frage 331: Zahlen passen zusammen (Proportionalstäbe, Einschnürung gleich lang, A₁₀ < A₅, Antworten verschieden)', () => {
    expect(NECK.lA).toBe(5 * NECK.d0)
    expect(NECK.lB).toBe(10 * NECK.d0)
    expect(NECK.uniformB / NECK.lB).toBeCloseTo(NECK.uniformA / NECK.lA, 12)
    expect(NECK.breakB - NECK.uniformB).toBe(NECK.breakA - NECK.uniformA)
    expect(NECK.a5).toBeCloseTo((100 * NECK.breakA) / NECK.lA, 12)
    expect(NECK.a10).toBeLessThan(NECK.a5)
    const totals = [NECK.breakB, NECK.wrongDouble, NECK.breakA, NECK.wrongNeckOnly]
    expect(new Set(totals).size).toBe(4)
    const q = ZUG_QUESTIONS_4B1.find((x) => x.no === 331)!
    expect(q.prompt).toContain(`d_0 = ${NECK.d0}`)
    expect(q.kind === 'single' && q.correct.text).toContain(`$${NECK.breakB}\\,\\mathrm{mm}$`)
  })

  it('Achsen mit glatten Strichen: vier bis acht Schritte, Ende über dem größten Wert', () => {
    for (const v of [0.07, 0.9, 3.3, 12, 47, 99, 560, 1234]) {
      const s = niceScale(v)
      expect(s.max, String(v)).toBeGreaterThanOrEqual(v)
      expect(s.max / s.step, String(v)).toBeLessThanOrEqual(8 + 1e-9)
      expect(s.max / s.step, String(v)).toBeGreaterThanOrEqual(2)
    }
  })
})

// ---------------------------------------------------------------- Bilder

describe('Proben: Bilder', () => {
  const STEEL = 'b_210_355_330_2_510_18_28_420'
  it('gültige und ungültige Ids', () => {
    for (const id of ['wk-pr:rund', 'wk-pr:beide,namen', 'wk-pr:rund,d10,l?', 'wk-pr:flach,a4,b20,l50.5', `wk-kv:${STEEL},s50x50`, `wk-kv:${STEEL},r10x50,r20x100,max`, `wk-kv:${STEEL},s50x50,s100x50,s50x100,streck`])
      expect(wkFigureById(id), id).toBeDefined()
    for (const id of ['wk-pr:oval', 'wk-pr:rund,a4', 'wk-pr:flach,d10', 'wk-pr:beide,d10', 'wk-pr:flach,a?', 'wk-pr:rund,d10,d12', `wk-kv:${STEEL}`, `wk-kv:${STEEL},s50x50,s1x1,s2x2,s3x3`, 'wk-kv:kaputt,s50x50', `wk-kv:${STEEL},s0x50`, `wk-kv:${STEEL},q50x50`])
      expect(wkFigureById(id), id).toBeUndefined()
  })
  it('Texte verraten keine gesuchten Maße und nennen die gegebenen', () => {
    const f = wkFigureById('wk-pr:rund,d12,l?') as SpecimenFigure
    expect(f.d0).toBe(12)
    expect(f.l0).toBe('?')
    expect(f.description).toMatch(/Durchmesser 12 mm, Messlänge gesucht/)
    const k = wkFigureById(`wk-kv:${STEEL},r10x50,s100x50`) as ForceFigure
    expect(k.probes.map((p) => p.name)).toEqual(['A', 'B'])
    expect(k.probes[0].s0).toBeCloseTo(circleArea(10), 9)
    expect(k.probes[0].label).toMatch(/d_0 = 10/)
    expect(k.probes[1].label).toMatch(/S_0 = 100/)
  })
})

// ---------------------------------------------------------------- Messlänge (Rechenschema 8)

function checkGauge(calc: Calc) {
  const note = calc.task.note ?? ''
  const context = `${calc.form}: ${note}`
  const { f, k } = factorOf(note)
  const o = other(f)
  const [d0, a0, b0, l0g, lu] = [given(note, 'd_0'), given(note, 'a_0'), given(note, 'b_0'), given(note, 'L_0'), given(note, 'L_u')]
  const rootRound = /Rechne mit/.test(note)
  for (const step of calc.task.steps) {
    const sc = `${context} / ${step.id}`
    if (step.id === 'messlaenge') {
      if (a0 && b0) {
        const s0 = a0 * b0
        expectStep(step, k * Math.sqrt(s0), { 'wk-zv-pr-breite': [f * b0], 'wk-zv-pr-ohne-wurzel': [k * s0], 'wk-zv-pr-lang-kurz': [o.k * Math.sqrt(s0)], 'wk-zv-pr-faktor-rund': [f * Math.sqrt(s0)] }, sc)
      } else if (rootRound) {
        const s0 = three(circleArea(d0!))
        expectStep(step, k * Math.sqrt(s0), { 'wk-zv-pr-ohne-wurzel': [k * s0], 'wk-zv-pr-lang-kurz': [o.k * Math.sqrt(s0)], 'wk-zv-pr-faktor-rund': [f * Math.sqrt(s0)], 'wk-zv-pr-wurzel-d': [k * Math.sqrt(d0!)] }, sc)
        expect(close(k * Math.sqrt(s0), f * d0!, 0.01), sc).toBe(true)
      } else expectStep(step, f * d0!, { 'wk-zv-pr-lang-kurz': [o.f * d0!], 'wk-zv-pr-wurzel-d': [f * Math.sqrt(d0!)], 'wk-zv-pr-radius': [(f * d0!) / 2], 'wk-zv-pr-faktor-rund': [k * d0!] }, sc)
    } else if (step.id === 'durchmesser') {
      const l = l0g!
      expectStep(step, l / f, { 'wk-zv-pr-lang-kurz': [l / o.f], 'wk-zv-pr-umgestellt': [l * f], 'wk-zv-pr-wurzel-d': [(l / f) ** 2], 'wk-zv-pr-radius': [(2 * l) / f] }, sc)
    } else if (step.id === 'querschnitt') {
      if (a0 && b0) expectStep(step, a0 * b0, { 'wk-zv-pr-umfang': [2 * (a0 + b0)], 'wk-zv-pr-kreis': [(Math.PI * b0 * b0) / 4], 'wk-zv-pr-breite-quadrat': [b0 * b0] }, sc)
      else if (d0) expectStep(step, circleArea(d0), { 'wk-zv-kreis-ohne-4': [Math.PI * d0 * d0], 'wk-zv-kreis-umfang': [Math.PI * d0], 'wk-zv-kreis-radius': [(Math.PI * d0 * d0) / 16] }, sc)
      else {
        const l = l0g!
        expectStep(step, (l / k) ** 2, { 'wk-zv-pr-ohne-wurzel': [l / k], 'wk-zv-pr-lang-kurz': [(l / o.k) ** 2], 'wk-zv-pr-faktor-rund': [(l / f) ** 2] }, sc)
      }
    } else if (step.id === 'breite') {
      const s0 = three((l0g! / k) ** 2)
      expectStep(step, s0 / a0!, { 'wk-zv-pr-breite': [l0g! / f], 'wk-zv-pr-breite-quadrat': [Math.sqrt(s0)], 'wk-zv-pr-umgestellt': [s0 * a0!] }, sc)
    } else if (step.id === 'bruchdehnung') {
      const l = three(k * Math.sqrt(a0! * b0!))
      const u = lu!
      expectStep(step, ((u - l) / l) * 100, { 'wk-zv-neue-laenge': [(u / l) * 100], 'wk-zv-mw-a-lu': [((u - l) / u) * 100], 'wk-zv-dehnung-zahl': [(u - l) / l], 'wk-zv-dehnung-kehrwert': [(l / (u - l)) * 100] }, sc)
      expect(step.question, sc).toContain(f === 5 ? 'A_{5}' : 'A_{10}')
    } else throw new Error(`Unbekannter Schritt ${step.id}`)
  }
  // Bild der Probe: dieselben Maße wie die Angabe
  const figure = wkFigureById(calc.task.resultFigure!) as SpecimenFigure
  expect(figure.kind, context).toBe('specimen')
  if (d0) expect(figure.d0, context).toBe(d0)
  if (a0) expect([figure.a0, figure.shapes], context).toEqual([a0, ['flach']])
  if (b0) expect(figure.b0, context).toBe(b0)
}

describe('Proben: Messlänge des Proportionalstabs', () => {
  it.each([1, 2, 3] as const)('Stufe %i: jede Antwort aus der Angabe nachgerechnet, falsche gegen ihre Formel, Bild mit denselben Maßen', (level) => {
    const calcs = calcsOf('zv-messlaenge', level, 150)
    expect(calcs.length).toBe(150)
    for (const calc of calcs) checkGauge(calc)
  })
})

// ---------------------------------------------------------------- Schraubenklassen (Rechenschema 9)

const asNumber = (x: number, y: number) => 100 * x + 10 * y

function checkBolt(calc: Calc) {
  const note = calc.task.note ?? ''
  const context = `${calc.form}: ${note}`
  const cls = /(\d+)\.(\d)/.exec(note)
  const [x, y] = cls ? [Number(cls[1]), Number(cls[2])] : [0, 0]
  const rm = cls ? 100 * x : given(note, 'R_m')!
  const re = cls ? 10 * x * y : given(note, 'R_e')!
  const s0 = given(note, 'S_0')
  for (const step of calc.task.steps) {
    const sc = `${context} / ${step.id}`
    if (step.id === 'zugfestigkeit') expectStep(step, rm, { 'wk-zv-sk-zahl': [asNumber(x, y)], 'wk-zv-sk-vertauscht': [re], 'wk-zv-sk-faktor': [10 * x] }, sc)
    else if (step.id === 'streckgrenze') expectStep(step, re, { 'wk-zv-sk-zahl': [asNumber(x, y)], 'wk-zv-sk-vertauscht': [rm], 'wk-zv-sk-faktor': [x * y], 'wk-zv-sk-kehrwert': [(10 * rm) / y] }, sc)
    else if (step.id === 'erste-zahl') expectStep(step, rm / 100, { 'wk-zv-sk-vertauscht': [re / 100], 'wk-zv-sk-faktor': [rm / 10, rm / 1000] }, sc)
    else if (step.id === 'zweite-zahl')
      expectStep(step, (10 * re) / rm, { 'wk-zv-sk-y-streck': [re / 100], 'wk-zv-sk-y-zehntel': [re / rm], 'wk-zv-sk-kehrwert': [(10 * rm) / re], 'wk-zv-sk-y-rest': [(10 * (rm - re)) / rm] }, sc)
    else if (step.id === 'verhaeltnis') expectStep(step, re / rm, { 'wk-zv-sk-y-zehntel': [y], 'wk-zv-sk-kehrwert': [10 / y], 'wk-zv-sk-vertauscht': [x / 10] }, sc)
    else if (step.id === 'kraft') expectStep(step, (re * s0!) / 1000, { 'wk-zv-rm-statt-re': [(rm * s0!) / 1000], 'wk-zv-kn': [re * s0!], 'wk-zv-kehrwert': [re / s0!] }, sc)
    else if (step.id === 'spannung') {
      const f = given(note, 'F')!
      expectStep(step, (1000 * f) / s0!, { 'wk-zv-kn': [f / s0!], 'wk-zv-kehrwert': [s0! / (1000 * f)], 'wk-zv-produkt': [1000 * f * s0!] }, sc)
    } else if (step.id === 'klasse') {
      const sigma = (1000 * given(note, 'F')!) / s0!
      for (const c of step.choices) {
        const m = /Klasse (\d+)\.(\d)/.exec(c.content)!
        const [cx, cy] = [Number(m[1]), Number(m[2])]
        expect(10 * cx * cy >= sigma, `${sc}: ${c.content}`).toBe(c.correct)
        if (c.correct) continue
        // Fehler aus der Klasse: erst R_m, dann die Klasse als Zahl
        const rule = 100 * cx >= sigma ? 'wk-zv-sk-nach-rm' : asNumber(cx, cy) >= sigma ? 'wk-zv-sk-zahl' : 'wk-zv-sk-zu-schwach'
        expect(c.errorRuleId, `${sc}: ${c.content}`).toBe(rule)
      }
      // die richtige ist die schwächste ausreichende Klasse
      const right = step.choices.find((c) => c.correct)!
      const w = weakestBoltFor(sigma)!
      expect(right.content, sc).toBe(`Klasse ${w.x}.${w.y}`)
      expect(sigma / boltRe(w), sc).toBeLessThan(0.98)
    } else throw new Error(`Unbekannter Schritt ${step.id}`)
  }
}

describe('Proben: Festigkeitsklassen von Schrauben', () => {
  it.each([1, 2, 3] as const)('Stufe %i: jede Antwort aus der Klasse bzw. den Kennwerten nachgerechnet, falsche gegen ihre Formel', (level) => {
    const calcs = calcsOf('zv-schraube', level, 150)
    expect(calcs.length).toBe(150)
    for (const calc of calcs) checkBolt(calc)
  })
})

// ---------------------------------------------------------------- Kraft und Verlängerung umrechnen (Rechenschema 12)

function checkConvert(calc: Calc) {
  const note = calc.task.note ?? ''
  const context = `${calc.form}: ${note}`
  const iB = note.indexOf('Probe B')
  const round = note.slice(0, iB).includes('d_0')
  const dA = given(note, 'd_0')
  const dB = round ? given(note, 'd_0', iB) : null
  let [sA, sB, lA, lB] = [0, 0, 0, 0]
  if (calc.form.startsWith('zv-umrechnen:3')) {
    const { f } = factorOf(note)
    ;[sA, sB, lA, lB] = [circleArea(dA!), circleArea(dB!), f * dA!, f * dB!]
  } else {
    sA = round ? circleArea(dA!) : given(note, 'S_0')!
    sB = round ? circleArea(dB!) : given(note, 'S_0', iB)!
    lA = given(note, 'L_0')!
    lB = given(note, 'L_0', iB)!
  }
  const iP = note.indexOf('Probe A', iB)
  const fA = parseDe(note.slice(note.indexOf(' = ', note.indexOf('F_', iP)) + 3))
  const dlA = given(note, '\\Delta L', iP)!
  const [kS, kL] = [sB / sA, lB / lA]
  for (const step of calc.task.steps) {
    const sc = `${context} / ${step.id}`
    if (step.id === 'kraft')
      expectStep(
        step,
        kS * fA,
        {
          'wk-zv-kv-gleich': [fA],
          'wk-zv-kv-umgekehrt': [fA / kS],
          'wk-zv-kv-vertauscht': [kL * fA, fA / kL],
          'wk-zv-kv-beide': [kS * kL * fA],
          'wk-zv-kv-quadrat': [kS * kS * fA, kL * kL * fA],
          'wk-zv-kv-durchmesser': [Math.sqrt(kS) * fA],
        },
        sc,
      )
    else if (step.id === 'verlaengerung')
      expectStep(
        step,
        kL * dlA,
        { 'wk-zv-kv-gleich': [dlA], 'wk-zv-kv-umgekehrt': [dlA / kL], 'wk-zv-kv-vertauscht': [kS * dlA, dlA / kS], 'wk-zv-kv-beide': [kS * kL * dlA], 'wk-zv-kv-quadrat': [kL * kL * dlA, kS * kS * dlA] },
        sc,
      )
    else if (step.id === 'messlaenge') {
      const { f, k } = factorOf(note)
      expectStep(step, f * dB!, { 'wk-zv-pr-lang-kurz': [other(f).f * dB!], 'wk-zv-pr-wurzel-d': [f * Math.sqrt(dB!)], 'wk-zv-pr-radius': [(f * dB!) / 2], 'wk-zv-pr-faktor-rund': [k * dB!] }, sc)
    } else throw new Error(`Unbekannter Schritt ${step.id}`)
  }
  // Gegenprobe mit dem Bild: Die Punkte auf den Kurven von A und B (aus der σ-ε-Kurve) passen zu Angabe und Ergebnis
  const figure = wkFigureById(calc.task.resultFigure!) as ForceFigure
  expect(figure.kind, context).toBe('force')
  expect(figure.probes.length, context).toBe(2)
  const [a, b] = figure.probes
  expect([close(a.s0, sA, 0.001), close(b.s0, sB, 0.001), a.l0, b.l0], context).toEqual([true, true, lA, lB])
  const layout = forceLayout(figure.spec, figure.probes, figure.mark)
  const [ma, mb] = layout.curves.map((c) => c.mark!.at)
  expect(close(ma.f, fA, 0.006) && close(ma.dl, dlA, 0.006), `${context}: A im Bild ${ma.f} kN, ${ma.dl} mm`).toBe(true)
  const force = calc.task.steps.find((s) => s.id === 'kraft')
  if (force) expect(close(mb.f, parseDe(force.choices.find((c) => c.correct)!.content), 0.012), `${context}: F_B im Bild ${mb.f}`).toBe(true)
  const longer = calc.task.steps.find((s) => s.id === 'verlaengerung')
  if (longer) expect(close(mb.dl, parseDe(longer.choices.find((c) => c.correct)!.content), 0.012), `${context}: ΔL_B im Bild ${mb.dl}`).toBe(true)
  // das Bild unter den Schritten zeigt nur Probe A
  for (const step of calc.task.steps) expect((wkFigureById(step.figure!) as ForceFigure).probes.length, context).toBe(1)
  expect(tensileSpecId(figure.spec), context).toBe(calc.task.resultFigure!.split(',')[0].slice(6))
}

describe('Proben: Kraft und Verlängerung umrechnen', () => {
  it.each([1, 2, 3] as const)('Stufe %i: Kraft mit dem Querschnitt, Verlängerung mit der Messlänge; falsche gegen ihre Formel; Bild als Gegenprobe', (level) => {
    const calcs = calcsOf('zv-umrechnen', level, 150)
    expect(calcs.length).toBe(150)
    for (const calc of calcs) checkConvert(calc)
  })
})

// ---------------------------------------------------------------- Abwechslung

describe('Proben: Abwechslung je Rechenart', () => {
  // gemessen unter 200 Aufgaben je Stufe; das Thema als Ganzes prüft zug.test.ts
  const MIN: Readonly<Record<string, readonly [number, number, number]>> = { 'zv-messlaenge': [4, 4, 8], 'zv-schraube': [8, 8, 14], 'zv-umrechnen': [8, 14, 14] }
  it.each(Object.keys(MIN))('%s', (kind) => {
    for (const level of [1, 2, 3] as const) {
      const forms = new Set(calcsOf(kind, level, 200).map((c) => c.form))
      expect(forms.size, `Stufe ${level}`).toBeGreaterThanOrEqual(MIN[kind][level - 1])
    }
  })
})
