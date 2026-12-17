import { describe, expect, it } from 'vitest'
import type { GuidedStep } from '../guided/types.ts'
import type { Calc } from '../quiz/calc.ts'
import { GENERATED_MIN } from '../quiz/numbers.ts'
import { createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { WK_CALCS } from './engine.ts'
import { type TensileFigure, wkFigureById } from './figures.ts'
import { readingWrongs, slopeStrains } from './generators/zugAblesen.ts'
import {
  IN_LUPE,
  SLOPE_MAX_LEVEL,
  TENSILE_CLASSES,
  TENSILE_PLOT,
  type TensileSpec,
  pointsOf,
  randomSpec,
  rasterOf,
  startScale,
  stressAtStrain,
  tensileCurve,
  tensileLayout,
  tensilePoint,
  tensileSpecId,
} from './tensile.ts'

// Kennwerte aus der Kurve ablesen (M5 Schritt 4a-2b, generators/zugAblesen.ts): Jede richtige Antwort wird unabhängig von der
// Engine an der abgetasteten Kurve nachgeprüft (Maximum, Ende, Spitze, Fließen, Schnitt der Parallelen, Fuß der
// Rückfederungsgeraden, Punkt der Geraden), jede falsche gegen die Formel ihres Fehlers; Antworten liegen mindestens einen
// Rasterschritt auseinander (Regeln §6). Dazu das Bild: großer Anfang und Raster.

const COURSE = 'wk-zugversuch'

const SPECS: readonly TensileSpec[] = TENSILE_CLASSES.flatMap((cls) => {
  const rng = createRng(`zug-ablesen-${cls}`)
  return Array.from({ length: 12 }, () => randomSpec(rng, cls))
})

// Zahl aus einer Antwort: „510\,\mathrm{N/mm^2}“, „27{,}5\,\%“, „70\,000\,\mathrm{GPa}“, „6{,}29 \cdot 10^{-3}\,\%“
function valueOf(content: string): number {
  const text = content.replace(/\$/g, '').replace(/(\d)\\,(\d)/g, '$1$2')
  const m = /(-?[0-9]+(?:\{,\}[0-9]+)?)(?:\s*\\cdot\s*10\^\{(-?[0-9]+)\})?/.exec(text)
  if (!m) throw new Error(`keine Zahl in ${content}`)
  return Number(m[1].replace('{,}', '.')) * 10 ** Number(m[2] ?? 0)
}

const calcsOf = (level: Level, count: number) => {
  const out: Calc[] = []
  for (let s = 0; out.length < count && s < count * 8; s++) {
    const ref = { level, seed: GENERATED_MIN + 37 * s }
    if (WK_CALCS.generatorOf(COURSE, ref)?.kind !== 'zv-ablesen') continue
    const calc = WK_CALCS.generatedCalc(COURSE, ref)
    if (calc) out.push(calc)
  }
  return out
}

// abgetastete Kurve, unabhängig von tensilePoint gerechnet
function sampled(s: TensileSpec) {
  const curve = tensileCurve(s)
  const top = curve.reduce((a, b) => (b.sigma > a.sigma ? b : a))
  const end = curve.at(-1)!
  // Spitze am Ende der Geraden: höchster Punkt bis zur Dehnung 0,6 % (weit vor der Verfestigung)
  const spike = curve.filter((p) => p.eps < 0.6).reduce((a, b) => (b.sigma > a.sigma ? b : a))
  // Fließen: Spannung kurz hinter der Spitze
  const flow = stressAtStrain(s, spike.eps + 0.3, curve)!
  // Schnitt der Parallelen σ = 10 E (ε − 0,2) mit der Kurve, durch Halbieren
  let [lo, hi] = [0.2, 3]
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2
    if (stressAtStrain(s, mid, curve)! > 10 * s.E * (mid - 0.2)) lo = mid
    else hi = mid
  }
  return { curve, top, end, spike, flow, proof: stressAtStrain(s, lo, curve)! }
}

const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol

describe('Kennwerte ablesen: richtige Antworten an der Kurve nachgeprüft', () => {
  it.each([1, 2, 3] as const)('Stufe %i', (level) => {
    const calcs = calcsOf(level, 90)
    expect(calcs.length).toBeGreaterThanOrEqual(80)
    for (const calc of calcs) {
      const steps = calc.task.steps
      const context = (step: GuidedStep) => `${calc.form} / ${step.id}`
      expect(wkFigureById(calc.task.resultFigure!), calc.form).toBeDefined()
      let established: Record<string, number> = {}
      for (const step of steps) {
        expect(step.choices.length, context(step)).toBeGreaterThanOrEqual(3)
        expect(step.choices.filter((c) => c.correct).length).toBe(1)
        const right = valueOf(step.choices.find((c) => c.correct)!.content)
        const figure = step.figure ? (wkFigureById(step.figure) as TensileFigure) : null
        if (figure) {
          expect(figure.kind, context(step)).toBe('tensile')
          expect(figure.raster, context(step)).toBe(true)
          // Kennwerte mit Namen nur in Grundlagen (Dehnungen dort über die Namen an den Rückfederungsgeraden), die Liste der Werte nie
          // unter der Frage
          expect(figure.labeled, context(step)).toBe(level === 1 && !step.id.startsWith('dehnung-'))
          expect(figure.values, context(step)).toBe(false)
        }
        const s = (figure ?? (wkFigureById(calc.task.resultFigure!) as TensileFigure)).spec
        const k = sampled(s)
        const raster = rasterOf(s, figure?.anfang ?? false)
        if (step.id === 'rm') {
          expect(figure!.anfang).toBe(false)
          expect(near(right, k.top.sigma, 0.5), context(step)).toBe(true)
        } else if (step.id === 'streckgrenze-ReH') {
          expect(figure!.anfang).toBe(true)
          expect(near(right, k.spike.sigma, 0.5), context(step)).toBe(true)
        } else if (step.id === 'streckgrenze-ReL') {
          expect(figure!.anfang).toBe(true)
          expect(near(right, k.flow, 0.5), context(step)).toBe(true)
        } else if (step.id === 'streckgrenze-Rp') {
          expect(figure!.anfang).toBe(true)
          // Parallele eingezeichnet in Grundlagen und Vertiefung, auf Klausurniveau nicht
          expect(figure!.parallel, context(step)).toBe(level !== 3)
          expect(near(right, k.proof, 1), `${context(step)}: ${right} statt ${k.proof}`).toBe(true)
        } else if (step.id === 'dehnung-A' || step.id === 'dehnung-Ag') {
          expect(figure!.anfang).toBe(false)
          expect(figure!.springBack, context(step)).toBe(level === 1)
          const at = step.id === 'dehnung-A' ? k.end : k.top
          expect(near(right, at.eps - at.sigma / (10 * s.E), 0.01), context(step)).toBe(true)
        } else if (step.id === 'gerade') {
          expect(figure!.anfang).toBe(true)
          const eps = valueOf(/varepsilon = ([^\\$]+)/.exec(step.question)![1])
          expect(near(right, stressAtStrain(s, eps)!, right * 0.01), context(step)).toBe(true)
          expect(right, context(step)).toBeLessThanOrEqual(SLOPE_MAX_LEVEL * (s.yield.kind === 'stetig' ? s.yield.Rp : s.yield.ReH) + 1e-9)
          established = { ...established, sigma: right, eps }
        } else if (step.id === 'emodul') {
          // aus dem abgelesenen Punkt davor: E = σ/(ε/100) in N/mm², durch 1000 in GPa
          const e = established.sigma / (established.eps / 100) / 1000
          expect(near(right, e, 1e-9), context(step)).toBe(true)
          expect(right).toBe(s.E)
          established = { ...established, E: right }
          for (const c of step.choices.filter((x) => !x.correct)) {
            const wrong = { 'wk-zv-ab-e-prozent': e / 100, 'wk-zv-e-gpa': e * 1000 }[c.errorRuleId!]
            expect(wrong, `${context(step)}: ${c.errorRuleId}`).toBeDefined()
            expect(near(valueOf(c.content), wrong!, wrong! * 0.006), context(step)).toBe(true)
          }
          continue
        } else if (step.id === 'dehnung-streckgrenze') {
          const re = established.re
          const el = re / (10 * established.E)
          const stetig = s.yield.kind === 'stetig'
          const total = stetig ? 0.2 + el : el
          expect(near(right, total, total * 0.006), context(step)).toBe(true)
          // dieselbe Stelle wie in der Kurve
          const p = tensilePoint(s, stetig ? 'Rp' : 'ReH')!
          expect(near(total, p.eps, 1e-9), context(step)).toBe(true)
          const formulas: Record<string, number> = stetig
            ? { 'wk-zv-bl-elastisch': el, 'wk-zv-bl-gesamt': 0.2, 'wk-zv-dehnung-zahl': total / 100, 'wk-zv-e-gpa': 0.2 + el * 1000 }
            : { 'wk-zv-ab-plus02': 0.2 + el, 'wk-zv-dehnung-zahl': total / 100, 'wk-zv-e-gpa': total * 1000 }
          for (const c of step.choices.filter((x) => !x.correct)) {
            expect(formulas[c.errorRuleId!], `${context(step)}: ${c.errorRuleId}`).toBeDefined()
            expect(near(valueOf(c.content), formulas[c.errorRuleId!], formulas[c.errorRuleId!] * 0.006), context(step)).toBe(true)
          }
          continue
        } else throw new Error(`unbekannter Schritt ${context(step)}`)
        if (step.id.startsWith('streckgrenze-')) established = { ...established, re: right }
        // falsche Antworten: Formel ihres Fehlers, mindestens einen Rasterschritt von der richtigen und voneinander
        const step0 = step.id.startsWith('dehnung-') ? raster.x : raster.y
        const values = step.choices.map((c) => valueOf(c.content))
        for (const [i, a] of values.entries()) for (const b of values.slice(i + 1)) expect(Math.abs(a - b), context(step)).toBeGreaterThanOrEqual(step0 - 1e-9)
        // Stellen der typischen Fehler dieses Schritts: Dort steht nie ein Wert „Linien falsch gezählt“; R_eH und R_eL liegen
        // mindestens einen Rasterschritt auseinander, sonst wäre die Verwechslung noch in der Toleranz
        const flowSpot = s.yield.kind === 'stetig' ? s.yield.Rp : k.flow
        const spots: Record<string, readonly number[]> = {
          rm: [k.end.sigma, flowSpot],
          'streckgrenze-ReH': [k.flow],
          'streckgrenze-ReL': [k.spike.sigma],
          'streckgrenze-Rp': [stressAtStrain(s, 0.2)!],
          'dehnung-A': [k.top.eps - k.top.sigma / (10 * s.E)],
          'dehnung-Ag': [k.end.eps - k.end.sigma / (10 * s.E)],
          gerade: [],
        }
        if (step.id === 'streckgrenze-ReH' || step.id === 'streckgrenze-ReL') expect(k.spike.sigma - k.flow, context(step)).toBeGreaterThanOrEqual(raster.y - 1e-9)
        for (const c of step.choices.filter((x) => x.errorRuleId === 'wk-zv-ab-verzaehlt'))
          // Spielraum: der Fehler „senkrecht über 0,2 %“ steht auf 5 N/mm² gerundet da
          for (const spot of spots[step.id]) expect(Math.abs(valueOf(c.content) - spot), `${context(step)}: ${c.content} an der Stelle ${spot}`).toBeGreaterThanOrEqual(step0 - (step.id.startsWith('dehnung-') ? 0.01 : 2.5))
        for (const c of step.choices.filter((x) => !x.correct)) {
          const v = valueOf(c.content)
          const rule = c.errorRuleId!
          if (rule === 'wk-zv-ab-verzaehlt') {
            const lines = [1, 2].flatMap((n) => [right + n * step0, right - n * step0])
            const side = step.id === 'gerade' ? [right + 10 * s.E * raster.x, right - 10 * s.E * raster.x] : []
            expect([...lines, ...side].some((x) => near(v, x, 1e-6)), `${context(step)}: ${v}`).toBe(true)
          } else if (rule === 'wk-zv-rm-bruch') expect(near(v, k.end.sigma, 0.5), context(step)).toBe(true)
          else if (rule === 'wk-zv-rm-streckgrenze') expect(near(v, s.yield.kind === 'stetig' ? s.yield.Rp : k.flow, 0.5), context(step)).toBe(true)
          else if (rule === 'wk-zv-reh-rel') expect(near(v, step.id === 'streckgrenze-ReH' ? k.flow : k.spike.sigma, 0.5), context(step)).toBe(true)
          else if (rule === 'wk-zv-rp-gesamt') expect(near(v, stressAtStrain(s, 0.2)!, 2.5), context(step)).toBe(true)
          else if (rule === 'wk-zv-ab-ag-a') {
            const other = step.id === 'dehnung-A' ? k.top : k.end
            expect(near(v, other.eps - other.sigma / (10 * s.E), 0.01), context(step)).toBe(true)
          } else throw new Error(`${context(step)}: Fehler ${rule} ohne Formel`)
          // nicht neben der Gesamtdehnung, an der man auch ablesen könnte (Ende der Kurve, Maximum)
          if (step.id === 'dehnung-A') expect(Math.abs(v - k.end.eps), context(step)).toBeGreaterThanOrEqual(step0 - 1e-9)
          if (step.id === 'dehnung-Ag') expect(Math.abs(v - k.top.eps), context(step)).toBeGreaterThanOrEqual(step0 - 1e-9)
        }
      }
    }
  })
})

describe('Kennwerte ablesen: Auswahl der falschen Antworten', () => {
  it('der gesuchte Fehler steht zuerst, höchstens drei, alle auf der Achse und auseinander', () => {
    const rng = createRng('ablesen-auswahl')
    const base = { id: 'x', title: '', question: '', unit: '', hint: '', detailed: '', short: '', established: '', cards: [], figure: '' }
    for (let i = 0; i < 200; i++) {
      const wrong = readingWrongs(rng, { ...base, value: 300, step: 25, max: 400, concept: [{ rule: 'a', value: 210 }, { rule: 'b', value: 220 }, { rule: 'c', value: 360 }] }, 'c')
      expect(wrong[0].rule).toBe('c')
      expect(wrong.length).toBeLessThanOrEqual(3)
      for (const w of wrong) expect(w.value > 0 && w.value <= 400 && Math.abs(w.value - 300) >= 25).toBe(true)
      for (const [j, a] of wrong.entries()) for (const b of wrong.slice(j + 1)) expect(Math.abs(a.value - b.value)).toBeGreaterThanOrEqual(25)
    }
    // ohne Platz auf der Achse fallen die Linien darüber weg
    const top = readingWrongs(rng, { ...base, value: 400, step: 25, max: 400, concept: [] })
    expect(top.every((w) => w.value < 400)).toBe(true)
  })
})

describe('Kennwerte ablesen: Bild mit Raster und großem Anfang', () => {
  it.each(SPECS.map((s) => [tensileSpecId(s), s] as const))('%s', (_id, s) => {
    const kinds = pointsOf(s).filter((k) => IN_LUPE.includes(k))
    const parallel = s.yield.kind === 'stetig'
    const layout = tensileLayout(s, { lupe: false, points: kinds, regions: false, parallel, springBack: false, anfang: true })
    expect(layout, 'großer Anfang mit allen Stellen').not.toBeNull()
    if (!layout) return
    // die Stellen liegen dort, wo sie auch in der Lupe liegen (gleiche Dehnung und Spannung), im großen Rahmen
    const sc = startScale(s)
    for (const m of layout.points) {
      const p = tensilePoint(s, m.kind as never)!
      expect(m.at.x).toBeCloseTo(TENSILE_PLOT.x0 + (p.eps / sc.xMax) * (TENSILE_PLOT.x1 - TENSILE_PLOT.x0), 6)
      expect(m.at.y).toBeCloseTo(TENSILE_PLOT.y1 - (p.sigma / sc.yMax) * (TENSILE_PLOT.y1 - TENSILE_PLOT.y0), 6)
    }
    // die Kurve bleibt unter dem oberen Rand; die Parallele endet an der Stelle R_p0,2
    for (const p of layout.curve) expect(p.y).toBeGreaterThan(TENSILE_PLOT.y0)
    if (parallel) expect(layout.parallel![1]).toEqual(layout.points.find((m) => m.kind === 'Rp')!.at)
    // Raster: höchstens 22 Linien je Achse (am Handy mindestens etwa 10 Pixel Abstand), ganze Teile der Striche
    for (const anfang of [false, true]) {
      const r = rasterOf(s, anfang)
      const scale = anfang ? sc : tensileLayout(s, { lupe: false, points: [], regions: false, parallel: false, springBack: false })!.main
      expect(scale.xMax / r.x).toBeLessThanOrEqual(22 + 1e-9)
      expect(scale.yMax / r.y).toBeLessThanOrEqual(22 + 1e-9)
      expect(Math.abs(scale.xStep / r.x - 2)).toBeLessThan(1e-9)
    }
    // Steigungspunkt auf der Geraden (auf der Kurve), unter SLOPE_MAX_LEVEL · Streckgrenze
    const strains = slopeStrains(s)
    expect(strains.length, 'Dehnung für den Steigungspunkt').toBeGreaterThan(0)
    for (const eps of strains) {
      const l = tensileLayout(s, { lupe: false, points: [], regions: false, parallel: false, springBack: false, anfang: true, slope: eps })!
      expect(l.slope!.sigma).toBe(10 * s.E * eps)
      expect(Math.abs(stressAtStrain(s, eps)! / l.slope!.sigma - 1)).toBeLessThan(0.01)
      expect(wkFigureById(`wk-zv:${tensileSpecId(s)},anfang,raster,namen,e-${eps},werte`)).toBeDefined()
    }
  })

  it('Ids der Bilder: gültige Zusätze, ungültige Kombinationen ergeben kein Bild', () => {
    const steel = tensileSpecId(SPECS[0])
    const alu = tensileSpecId(SPECS.find((s) => s.cls === 'aluminium')!)
    const f = wkFigureById(`wk-zv:${alu},anfang,raster,namen,parallele`) as TensileFigure
    expect(f).toMatchObject({ anfang: true, raster: true, labeled: true, values: false, parallel: true })
    expect(f.points).toEqual(['Rp'])
    expect((wkFigureById(`wk-zv:${alu},anfang,raster,namen,werte`) as TensileFigure).values).toBe(true)
    expect((wkFigureById(`wk-zv:${steel},namen`) as TensileFigure).values).toBe(true)
    expect(wkFigureById(`wk-zv:${steel},anfang,raster,n-ReH.ReL`)).toMatchObject({ numbered: true, anfang: true })
    for (const bad of [
      `wk-zv:${steel},anfang,lupe`,
      `wk-zv:${steel},anfang,rueck`,
      `wk-zv:${steel},anfang,bereiche`,
      `wk-zv:${steel},anfang,n-Rm`,
      `wk-zv:${steel},anfang,parallele`,
      `wk-zv:${steel},raster,werte`,
      `wk-zv:${steel},raster,e-0.1`,
      `wk-zv:${steel},anfang,e-0.1,e-0.2`,
      `wk-zv:${steel},anfang,e-3`,
    ])
      expect(wkFigureById(bad), bad).toBeUndefined()
    // ohne Namen verraten Unterschrift und Vorlesetext keinen Wert
    const plain = wkFigureById(`wk-zv:${steel},raster`) as TensileFigure
    expect(`${plain.caption} ${plain.description}`).not.toMatch(new RegExp(`${SPECS[0].Rm}|R_m`))
  })
})
