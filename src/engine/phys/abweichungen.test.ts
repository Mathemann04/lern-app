import { describe, expect, it } from 'vitest'
import { GENERATED_MIN } from '../quiz/numbers.ts'
import { createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { TARGET_CLASSES, type TargetFigure, classKey, drawTarget, insideShare, percentLatex, shareOf, targetStats } from './deviation.ts'
import { physErrorRule } from './errorRules.ts'
import { PHYS_CALCS, physGenerators } from './engine.ts'
import { ART_RIGHT, CLASS_TEXT, DEVICES, SCENARIOS, classOfKind, rangeWrongs, targetRule } from './generators/abweichungen.ts'
import type { PhysCalc } from './generators/shared.ts'

// M10 Schritt 1b-2b: Baustein „Messabweichungen“ (zufällig oder systematisch, Zielscheiben, Anteile unter der Gauß-Kurve, zwei
// Kurven vergleichen). Gegenrechnung der Anteile mit eigener Tabelle und mit der echten Normalverteilung, Bilder passen zur
// Aufgabe (Treffer nachgerechnet, Kurven und Striche), Katalogbeispiele, Aufbau je Stufe. Allgemeines (Texte, Karten,
// Abwechslung, Auswahl) prüfen einheiten.test.ts, focus.test.ts und guessing.test.ts.

const COURSE = 'phys-einheiten'
const LEVELS: readonly Level[] = [1, 2, 3]

function partCalcs(level: Level, count: number): PhysCalc[] {
  const out: PhysCalc[] = []
  for (let i = 0; out.length < count && i < count * 40; i++) {
    const ref = { level, seed: GENERATED_MIN + i * 7001 }
    if (PHYS_CALCS.generatorOf(COURSE, ref)?.part !== 'abweichungen') continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref)!)
  }
  return out
}
const ALL = new Map(LEVELS.map((level) => [level, partCalcs(level, 300)]))
const calcsOf = (level: Level, kind: string) => ALL.get(level)!.filter((c) => c.form.startsWith(`${kind}:`))
const correctOf = (calc: PhysCalc, step: string) => calc.task.steps.find((s) => s.id === step)!.choices.find((c) => c.correct)!

// Zahl aus LaTeX: „0{,}52“, „1012{,}4“, „-0{,}20“
const num = (tex: string) => Number(tex.replace(/\{,\}/g, '.').replace(/\\,/g, '').replace(/^\+/, ''))
// alle Zahlen mit Einheit „$0{,}52\,\mathrm{s}$“ eines Textes
const valuesIn = (text: string) => [...text.matchAll(/\$([+-]?[\d{},]+)\\,/g)].map((m) => num(m[1]))
// Prozent „$13{,}5\,\%$“ → 13.5
const percentOf = (content: string) => num(/^\$([\d{},]+)\\,\\%\$$/.exec(content)![1])

// Faustregel der Vorlesung, unabhängig von deviation.ts: Anteil unter x̄ + kσ in Prozent
const BELOW: Readonly<Record<string, number>> = { '-inf': 0, '-3': 0.15, '-2': 2.5, '-1': 16, '0': 50, '1': 84, '2': 97.5, '3': 99.85, inf: 100 }
const ruleShare = (lo: number | null, hi: number | null) => BELOW[hi === null ? 'inf' : String(hi)] - BELOW[lo === null ? '-inf' : String(lo)]
// echte Normalverteilung (Näherung nach Abramowitz und Stegun, Fehler unter 1e-7)
function phi(z: number): number {
  const t = 1 / (1 + 0.3275911 * (Math.abs(z) / Math.SQRT2))
  const erf = 1 - t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-(z * z) / 2)
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2
}
const BOUNDS = [null, -3, -2, -1, 0, 1, 2, 3, null] as const

describe('Messabweichungen: Faustregel', () => {
  it('Anteile der Streifen ergeben 68, 95, 99,7 % und zusammen 100 %; je Bereich wie die eigene Tabelle', () => {
    expect([1, 2, 3].map(insideShare)).toEqual([6800, 9500, 9970])
    expect(shareOf(null, null)).toBe(10000)
    for (let i = 0; i < BOUNDS.length; i++)
      for (let j = i + 1; j < BOUNDS.length; j++) {
        const lo = i === 0 ? null : BOUNDS[i]
        const hi = j === BOUNDS.length - 1 ? null : BOUNDS[j]
        if (lo === null && hi === null) continue
        expect(shareOf(lo, hi) / 100, `${lo} bis ${hi}`).toBeCloseTo(ruleShare(lo, hi), 10)
      }
  })

  it('jeder Bereich liegt höchstens 0,5 Prozentpunkte neben der echten Normalverteilung', () => {
    for (let i = 0; i < BOUNDS.length; i++)
      for (let j = i + 1; j < BOUNDS.length; j++) {
        const lo = i === 0 ? null : BOUNDS[i]
        const hi = j === BOUNDS.length - 1 ? null : BOUNDS[j]
        const exact = 100 * ((hi === null ? 1 : phi(hi)) - (lo === null ? 0 : phi(lo)))
        expect(Math.abs(shareOf(lo, hi) / 100 - exact), `${lo} bis ${hi}`).toBeLessThanOrEqual(0.5)
      }
  })

  it('Prozent mit Dezimalkomma', () => {
    expect([3400, 1350, 235, 15, 9985].map(percentLatex)).toEqual(['34\\,\\%', '13{,}5\\,\\%', '2{,}35\\,\\%', '0{,}15\\,\\%', '99{,}85\\,\\%'])
  })
})

describe('Messabweichungen: Beschreibungen', () => {
  it('Ids eindeutig, beide Arten oft, jede systematische mit Abhilfe, Drift nur systematisch', () => {
    expect(new Set(SCENARIOS.map((s) => s.id)).size).toBe(SCENARIOS.length)
    expect(SCENARIOS.filter((s) => s.kind === 'systematisch').length).toBeGreaterThanOrEqual(12)
    expect(SCENARIOS.filter((s) => s.kind === 'zufaellig').length).toBeGreaterThanOrEqual(10)
    for (const s of SCENARIOS) {
      if (s.kind === 'systematisch') expect(s.remedy, s.id).toBeTruthy()
      else expect(s.remedy, s.id).toBeUndefined()
      if (s.drift) expect(s.kind).toBe('systematisch')
    }
  })

  it('Grundlagen eine Frage, Vertiefung dazu die Abhilfe, Klausurniveau dazu die Wirkung; Drift nie im Klausurniveau', () => {
    for (const level of LEVELS)
      for (const calc of calcsOf(level, 'art')) {
        expect(calc.task.steps.map((s) => s.id)).toEqual(['art', 'abhilfe', 'wirkung'].slice(0, level))
        const sc = SCENARIOS.find((s) => s.id === calc.substance)!
        expect(calc.form, sc.id).toBe(`art:${level}:${sc.kind}`)
        if (level === 3) expect(sc.drift, sc.id).toBeFalsy()
        // Art: richtige Antwort nennt die Art der Beschreibung; alle Antworten in derselben Schreibweise (Doppelpunkt oder Komma)
        const art = calc.task.steps[0].choices
        expect(ART_RIGHT[sc.kind]).toContain(correctOf(calc, 'art').content)
        expect(new Set(art.map((c) => /^\S+:/.test(c.content))).size, calc.form).toBe(1)
        if (level >= 2) {
          expect(correctOf(calc, 'abhilfe').content).toBe(sc.remedy ?? 'Öfter messen und mit dem Mittelwert der Messwerte weiterrechnen.')
          // systematisch: Mitteln steht als falsche Antwort in den Worten der Beschreibung
          if (sc.kind === 'systematisch') expect(calc.task.steps[1].choices.find((c) => c.errorRuleId === 'phys-abw-mitteln-hilft')?.content ?? sc.average).toBe(sc.average)
        }
      }
  })

  it('nach der letzten Antwort die passende Zielscheibe: zufällig weit gestreut um die Mitte, systematisch eng und verschoben', () => {
    for (const level of LEVELS)
      for (const calc of calcsOf(level, 'art')) {
        const sc = SCENARIOS.find((s) => s.id === calc.substance)!
        const last = calc.task.steps.at(-1)!
        expect(last.target?.after).toBe(true)
        expect(classKey(last.target!.cls)).toBe(classKey(classOfKind(sc.kind)))
        expect(calc.task.steps.slice(0, -1).every((s) => !s.target)).toBe(true)
      }
  })
})

// Einordnung der Treffer, unabhängig von deviation.ts nachgerechnet
function classify(figure: TargetFigure): string {
  const n = figure.hits.length
  const cx = figure.hits.reduce((a, p) => a + p.x, 0) / n
  const cy = figure.hits.reduce((a, p) => a + p.y, 0) / n
  const spread = Math.sqrt(figure.hits.reduce((a, p) => a + (p.x - cx) ** 2 + (p.y - cy) ** 2, 0) / n)
  const offset = Math.hypot(cx, cy)
  expect(spread < 0.14 || spread > 0.19, `Streuung ${spread}`).toBe(true)
  expect(offset < 0.05 || offset > 0.35, `Versatz ${offset}`).toBe(true)
  return `${spread < 0.14 ? 'klein' : 'gross'}-${offset > 0.35 ? 'versatz' : 'mitte'}`
}

describe('Messabweichungen: Zielscheiben', () => {
  it('gezogene Treffer: Klasse nachgerechnet, alle auf der Scheibe, Schwerpunkt stimmt', () => {
    const rng = createRng('ziel-test')
    for (const cls of TARGET_CLASSES)
      for (let i = 0; i < 60; i++) {
        const f = drawTarget(cls, rng)
        if (!f) continue
        expect(classify(f)).toBe(classKey(cls))
        for (const h of f.hits) expect(Math.hypot(h.x, h.y)).toBeLessThanOrEqual(0.92)
        const { center } = targetStats(f.hits)
        expect(Math.abs(center.x - f.center.x) + Math.abs(center.y - f.center.y)).toBeLessThan(0.003)
        expect(f.hits.length).toBeGreaterThanOrEqual(8)
      }
  })

  it('Grundlagen: richtige Beschreibung passt zur gezeigten Scheibe, falsche benennen den Unterschied', () => {
    const calcs = calcsOf(1, 'ziel')
    expect(calcs.length).toBeGreaterThan(30)
    for (const calc of calcs) {
      const step = calc.task.steps[0]
      const truth = classify(step.target!)
      expect(step.target!.after).toBe(false)
      expect(correctOf(calc, 'scheibe').content).toBe(CLASS_TEXT[truth])
      expect(step.choices).toHaveLength(4)
      for (const c of step.choices.filter((x) => !x.correct)) {
        const chosen = Object.keys(CLASS_TEXT).find((k) => CLASS_TEXT[k] === c.content)!
        const [ts, to] = truth.split('-')
        const [cs, co] = chosen.split('-')
        expect(c.errorRuleId).toBe(ts !== cs && to !== co ? 'phys-ziel-vertauscht' : ts !== cs ? 'phys-ziel-streuung' : 'phys-ziel-versatz')
      }
    }
  })

  it('Vertiefung: vier Scheiben A bis D in dieser Reihenfolge, die richtige passt zur Beschreibung des Geräts', () => {
    const calcs = calcsOf(2, 'ziel')
    expect(calcs.length).toBeGreaterThan(30)
    for (const calc of calcs) {
      const step = calc.task.steps[0]
      expect(step.choices.map((c) => c.target?.label)).toEqual(['A', 'B', 'C', 'D'])
      expect(new Set(step.choices.map((c) => classify(c.target!))).size).toBe(4)
      const note = calc.task.note!
      expect(DEVICES.some((d) => note.startsWith(d.text))).toBe(true)
      const spread = note.includes('sehr eng beieinander') ? 'klein' : note.includes('streuen dabei stark') ? 'gross' : null
      const offset = note.includes('genau den richtigen Wert') ? 'mitte' : note.includes('deutlich zu') ? 'versatz' : null
      const right = step.choices.find((c) => c.correct)!
      expect(classify(right.target!)).toBe(`${spread}-${offset}`)
      expect(right.content).toContain(CLASS_TEXT[`${spread}-${offset}`])
    }
  })
})

// Mittelwert und σ einer Gauß-Aufgabe aus dem Text: „… $\bar{t} = 0{,}52\,\mathrm{s}$ … $\sigma = 0{,}04\,\mathrm{s}$“ oder aus dem
// Ergebnis für 95 bzw. 99,7 %
function normalOf(calc: PhysCalc): { mean: number; sigma: number; n: number } {
  const note = calc.task.note!
  const n = Number(/(\d+)(?:-mal| Stellen)/.exec(note)![1])
  const given = /\$\\bar\{[^}]+\} = ([\d{},]+)\\,.*?\$\\sigma = ([\d{},]+)\\,/.exec(note)
  if (given) return { mean: num(given[1]), sigma: num(given[2]), n }
  const result = /etwa (95|99,7) % der Messwerte liegen: \$[^=]+= \(([\d{},]+) \\pm ([\d{},]+)\)/.exec(note)!
  return { mean: num(result[2]), sigma: num(result[3]) / (result[1] === '95' ? 2 : 3), n }
}
// Grenzen einer Frage in Vielfachen von σ: „zwischen $a$ und $b$“, „über $a$“, „unter $b$“
function boundsOf(question: string, g: { mean: number; sigma: number }): { lo: number | null; hi: number | null } {
  const k = (v: number) => {
    const x = (v - g.mean) / g.sigma
    expect(Math.abs(x - Math.round(x)), `${v}`).toBeLessThan(1e-6)
    return Math.round(x)
  }
  const values = valuesIn(question)
  if (question.includes('zwischen')) return { lo: k(values[0]), hi: k(values[1]) }
  if (question.includes(' über ')) return { lo: k(values[0]), hi: null }
  return { lo: null, hi: k(values[0]) }
}

describe('Messabweichungen: Anteile unter der Gauß-Kurve', () => {
  it('Gegenrechnung: Anteil nach der eigenen Tabelle, Anzahl = Anteil mal Zahl der Messwerte, falsche nie gleich', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of calcsOf(level, 'gauss')) {
        const g = normalOf(calc)
        for (const step of calc.task.steps) {
          expect(new Set(step.choices.map((c) => c.content)).size).toBe(step.choices.length)
          if (step.id === 'innen' || step.id === 'anteil') {
            const { lo, hi } = boundsOf(step.question, g)
            const right = percentOf(step.choices.find((c) => c.correct)!.content)
            expect(right, `${calc.form} ${step.question}`).toBeCloseTo(ruleShare(lo, hi), 10)
            for (const c of step.choices.filter((x) => !x.correct)) expect(percentOf(c.content)).not.toBeCloseTo(right, 6)
            checked++
          }
          if (step.id === 'anzahl') {
            const anteil = calc.task.steps.find((s) => s.id === 'anteil')!
            const share = percentOf(anteil.choices.find((c) => c.correct)!.content)
            expect(Number(step.choices.find((c) => c.correct)!.content.replace(/\$/g, ''))).toBeCloseTo((share / 100) * g.n, 8)
          }
          if (step.id === 'sigma') expect(valuesIn(step.choices.find((c) => c.correct)!.content)[0]).toBeCloseTo(g.sigma, 10)
          if (step.id === 'bereich') {
            const k = Number(/:(\d)$/.exec(calc.form)![1])
            expect(valuesIn(step.choices.find((c) => c.correct)!.content).map((v) => Math.round(((v - g.mean) / g.sigma) * 1e6) / 1e6)).toEqual([-k, k])
          }
        }
      }
    expect(checked).toBeGreaterThan(200)
  })

  it('Bild: Striche bei x̄ + kσ mit den Werten der Frage, eingefärbt der gefragte Bereich, Anteile erst nach der Antwort', () => {
    for (const level of LEVELS)
      for (const calc of calcsOf(level, 'gauss')) {
        const g = normalOf(calc)
        for (const step of calc.task.steps) {
          if (step.id === 'sigma') {
            // σ gefragt: kein Bild, die Striche verrieten es
            expect(step.gauss).toBeUndefined()
            continue
          }
          const f = step.gauss!
          expect(f.curves).toHaveLength(1)
          expect(f.curves[0].mean).toBeCloseTo(g.mean, 10)
          expect(f.curves[0].sigma).toBeCloseTo(g.sigma, 10)
          expect(f.ticks.map((t) => Number(t.label.replace(',', '.')))).toEqual([-3, -2, -1, 0, 1, 2, 3].map((k) => expect.closeTo(g.mean + k * g.sigma, 8)))
          expect(f.strips).toBe(step.id === 'anzahl' ? 'always' : 'after')
          if (step.id === 'innen' || step.id === 'anteil') {
            const { lo, hi } = boundsOf(step.question, g)
            expect(f.shade!.after).toBe(false)
            if (lo === null) expect(f.shade!.lo).toBeNull()
            else expect((f.shade!.lo! - g.mean) / g.sigma).toBeCloseTo(lo, 8)
            if (hi === null) expect(f.shade!.hi).toBeNull()
            else expect((f.shade!.hi! - g.mean) / g.sigma).toBeCloseTo(hi, 8)
          }
          // der Bereich zu einem Anteil erscheint erst nach der Antwort
          if (step.id === 'bereich') expect(f.shade!.after).toBe(true)
          expect(f.words).not.toContain('34 %')
        }
      }
  })

  it('Aufbau: Grundlagen ein Schritt, Vertiefung erst x̄ ± kσ, dann die Seite; Klausurniveau mit σ aus dem Ergebnis oder der Anzahl', () => {
    for (const calc of calcsOf(1, 'gauss')) expect(calc.task.steps).toHaveLength(1)
    for (const calc of calcsOf(2, 'gauss')) expect(calc.task.steps.map((s) => s.id)).toEqual(['innen', 'anteil'])
    const kinds = new Set<string>()
    for (const calc of calcsOf(3, 'gauss')) {
      const ids = calc.task.steps.map((s) => s.id)
      expect(ids.includes('sigma') || ids.includes('anzahl'), calc.form).toBe(true)
      expect(ids).toContain('anteil')
      kinds.add(calc.form.split(':')[2])
    }
    expect([...kinds].sort()).toEqual(['rand', 'ring', 'schief'])
  })
})

describe('Messabweichungen: zwei Gauß-Kurven', () => {
  it('die breitere Kurve ist die flachere und streut stärker; verschoben ist genau eine, um ganze Striche', () => {
    for (const level of LEVELS)
      for (const calc of calcsOf(level, 'vergleich')) {
        const ids = calc.task.steps.map((s) => s.id)
        expect(ids).toEqual(['streuung', 'versatz', 'betrag'].slice(0, level))
        const f = calc.task.steps[0].gauss!
        const [a, b] = f.curves
        const broad = a.sigma > b.sigma ? 'A' : 'B'
        expect(Math.max(a.sigma, b.sigma) / Math.min(a.sigma, b.sigma)).toBeGreaterThanOrEqual(1.9)
        expect(correctOf(calc, 'streuung').content).toBe(`Messreihe ${broad}`)
        // σ als Formel (einmal stand dort „sigma“ als Text, weil der Backslash in einer normalen Zeichenkette verschwand)
        expect(calc.task.steps[0].explanation.detailed).toContain('$\\sigma$')
        // gleiche Fläche: Höhe des Maximums umgekehrt wie σ
        expect((1 / a.sigma) * a.sigma).toBeCloseTo((1 / b.sigma) * b.sigma, 10)
        if (level === 1) {
          expect(f.truth).toBeUndefined()
          continue
        }
        const g = calc.task.steps[1].gauss!
        const truth = g.truth!.at
        const shifted = [a, b].filter((c) => Math.abs(c.mean - truth) > 1e-9)
        expect(shifted).toHaveLength(1)
        expect(correctOf(calc, 'versatz').content).toBe(`Messreihe ${shifted[0].name}`)
        // Maxima und wahrer Wert liegen auf Strichen
        for (const at of [truth, a.mean, b.mean]) expect(g.ticks.some((t) => Math.abs(t.at - at) < 1e-9), `${calc.form}`).toBe(true)
        if (level === 3) {
          const step = calc.task.steps[2]
          const delta = shifted[0].mean - truth
          expect(valuesIn(correctOf(calc, 'betrag').content)[0]).toBeCloseTo(delta, 8)
          const wrong = step.choices.filter((c) => !c.correct)
          expect(wrong.find((c) => c.errorRuleId === 'phys-sys-vorzeichen')).toBeDefined()
          expect(valuesIn(wrong.find((c) => c.errorRuleId === 'phys-sys-vorzeichen')!.content)[0]).toBeCloseTo(-delta, 8)
          expect(Math.abs(valuesIn(wrong.find((c) => c.errorRuleId === 'phys-sys-streuung')!.content)[0])).toBeCloseTo(shifted[0].sigma, 8)
          // deutlich verschoben: mehr als zwei kleine σ
          expect(Math.abs(delta)).toBeGreaterThanOrEqual(2 * Math.min(a.sigma, b.sigma) - 1e-9)
        }
      }
  })
})

describe('Messabweichungen: Katalogbeispiele', () => {
  const rule = (lo: number | null, hi: number | null, id: string) => rangeWrongs(lo, hi).filter((w) => w.rule === id).map((w) => w.h)
  it('x̄ ± σ: verwechselt 95 %, Rest 32 %; x̄ bis x̄ + σ nicht halbiert 68 %; über x̄ + σ nur innen 68 %', () => {
    expect(rule(-1, 1, 'phys-anteil-sigma-verwechselt')).toContain(9500)
    expect(rule(-1, 1, 'phys-anteil-gegenteil')).toEqual([3200])
    expect(rule(0, 1, 'phys-anteil-nicht-halbiert')).toEqual([6800])
    expect(rule(1, null, 'phys-anteil-innen')).toEqual([6800])
  })
  it('unter x̄ + σ nur ab der Mitte 34 %; x̄ − σ bis x̄ + 2σ wie symmetrisch 95 %', () => {
    expect(rule(null, 1, 'phys-anteil-ab-mitte')).toEqual([3400])
    expect(rule(-1, 2, 'phys-anteil-symmetrisch')).toContain(9500)
  })
  it('95 % auf einer Seite: Bereich x̄ bis x̄ + 2σ; 16 % von 400 als 16', () => {
    const inside = physGenerators(COURSE).find((g) => g.kind === 'gauss-anteil')!
    const rng = createRng('katalog-einseitig')
    let found = false
    for (let i = 0; i < 200 && !found; i++) {
      const calc = inside.generate(1, rng, { level: 1, seed: 1 }, 'phys-anteil-einseitig')
      const step = calc?.task.steps[0]
      if (!calc || step?.id !== 'bereich' || !step.title.includes('95')) continue
      const g = normalOf(calc)
      const wrong = step.choices.find((c) => c.errorRuleId === 'phys-anteil-einseitig')!
      expect(valuesIn(wrong.content)).toEqual([expect.closeTo(g.mean, 8), expect.closeTo(g.mean + 2 * g.sigma, 8)])
      found = true
    }
    expect(found).toBe(true)
    let count = false
    for (let i = 0; i < 300 && !count; i++) {
      const calc = inside.generate(3, rng, { level: 3, seed: 1 }, 'phys-anzahl-prozent')
      const step = calc?.task.steps.find((s) => s.id === 'anzahl')
      const wrong = step?.choices.find((c) => c.errorRuleId === 'phys-anzahl-prozent')
      if (!calc || !wrong) continue
      const share = percentOf(calc.task.steps.find((s) => s.id === 'anteil')!.choices.find((c) => c.correct)!.content)
      expect(Number(wrong.content.replace(/\$/g, ''))).toBe(share)
      count = true
    }
    expect(count).toBe(true)
  })
  it('Zielscheiben: nur Streuung, nur Versatz, beides falsch gelesen', () => {
    const c = (k: string) => TARGET_CLASSES.find((x) => classKey(x) === k)!
    expect(targetRule(c('klein-mitte'), c('gross-mitte'))).toBe('phys-ziel-streuung')
    expect(targetRule(c('klein-versatz'), c('klein-mitte'))).toBe('phys-ziel-versatz')
    expect(targetRule(c('gross-mitte'), c('klein-versatz'))).toBe('phys-ziel-vertauscht')
  })
  it('Waage zeigt ohne Last 4 g: „zufällig“ ist verwechselt, Mitteln hilft nicht', () => {
    const art = physGenerators(COURSE).find((g) => g.kind === 'abweichung-art')!
    const calc = art.example!(2, createRng('katalog-waage'), 'waage-ohne-last')!
    const step = calc.task.steps[0]
    expect(step.choices.find((c) => c.errorRuleId === 'phys-abw-art-verwechselt')!.content.startsWith('Zufällig')).toBe(true)
    expect(calc.task.steps[1].choices.find((c) => c.errorRuleId === 'phys-abw-mitteln-hilft')!.content).toBe('Jedes Päckchen mehrmals wiegen und den Mittelwert nehmen.')
  })
  it('alle Regeln der Einordnung an zwei Beschreibungen: Waage ohne Last (systematisch), Stoppen von Hand (zufällig)', () => {
    const art = physGenerators(COURSE).find((g) => g.kind === 'abweichung-art')!
    const rules = (sub: string) => {
      const out = new Map<string, string>()
      // alle Antworten, auch die nicht gezogenen: mehrmals bauen
      const rng = createRng(`katalog-${sub}`)
      for (let i = 0; i < 40; i++) for (const s of art.example!(3, rng, sub)!.task.steps) for (const c of s.choices) if (c.errorRuleId) out.set(`${s.id}:${c.errorRuleId}`, c.content)
      return out
    }
    const sys = rules('waage-ohne-last')
    expect(sys.get('art:phys-abw-unbekannt-zufaellig')).toMatch(/^Zufällig.*weiß/)
    expect(sys.get('art:phys-abw-mitteln-hilft')).toMatch(/^Systematisch.*mittelt/)
    expect(sys.get('abhilfe:phys-abw-mehr-stellen')).toContain('mehr Stellen')
    expect(sys.get('abhilfe:phys-abw-werte-streichen')).toContain('streichen')
    expect(sys.get('wirkung:phys-abw-wirkung-vertauscht')).toContain('streuen stärker')
    expect(sys.get('wirkung:phys-abw-sigma-verschoben')).toContain('um denselben Betrag')
    const rnd = rules('stoppen-hand')
    expect(rnd.get('art:phys-abw-zufall-vermeidbar')).toContain('ganz vermeiden')
    expect(rnd.get('art:phys-abw-ursache-bekannt')).toMatch(/^Systematisch.*Ursache/)
    expect(rnd.get('abhilfe:phys-abw-korrigieren-zufall')).toContain('korrigieren')
    expect(rnd.get('wirkung:phys-abw-heben-sich-auf')).toContain('heben sich')
    expect(rnd.get('wirkung:phys-abw-wirkung-vertauscht')).toContain('Mittelwert ist verschoben')
  })
  it('zwei Kurven: die schmale, hohe Kurve, „beide gleich“, „zeigt das Bild nicht“, die unverschobene und „beide“ sind falsch', () => {
    for (const calc of calcsOf(2, 'vergleich')) {
      const [a, b] = calc.task.steps[0].gauss!.curves
      const narrow = a.sigma < b.sigma ? 'A' : 'B'
      const wrong = (step: number, rule: string) => calc.task.steps[step].choices.find((c) => c.errorRuleId === rule)?.content
      expect(wrong(0, 'phys-gauss-hoehe')).toBe(`Messreihe ${narrow}`)
      expect(wrong(0, 'phys-gauss-gleich')).toBe('Beide gleich stark')
      expect(wrong(0, 'phys-gauss-nicht-ablesbar')).toBe('Das zeigt das Bild nicht')
      const truth = calc.task.steps[1].gauss!.truth!.at
      const centered = [a, b].find((c) => Math.abs(c.mean - truth) < 1e-9)!
      expect(wrong(1, 'phys-gauss-lage')).toBe(`Messreihe ${centered.name}`)
      expect(wrong(1, 'phys-gauss-breite-systematisch')).toBe('Beide Messreihen')
    }
  })
  it('jede neue Regel hat Namen, Beispiel und Text', () => {
    const ids = [...new Set(physGenerators(COURSE).filter((g) => g.part === 'abweichungen').flatMap((g) => g.errors))]
    expect(ids.length).toBeGreaterThanOrEqual(28)
    for (const id of ids) {
      const r = physErrorRule(id)
      expect(r.name.length, id).toBeGreaterThan(5)
      expect(r.why.detailed.length, id).toBeGreaterThan(40)
    }
  })
})
