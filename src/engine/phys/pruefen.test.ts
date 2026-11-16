import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { parseLatexEquation } from '../parse/latex.ts'
import { GENERATED_MIN } from '../quiz/numbers.ts'
import { createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, physCardExample } from './engine.ts'
import { LAWS, type Law, factorNumber, formulaLatex, lawLatex, qty, substDim } from './formulas.ts'
import { ALL_FORMULAS, BASIS_TASKS, checkPool, formulaPool } from './generators/pruefen.ts'

// M10 Schritt 1a-2, Baustein „Einheiten prüfen“: Jede Formel wird mit Zahlen nachgerechnet (umgestellt und geschrieben,
// wie die App sie zeigt), ihre Einheit unabhängig über „Einheiten wechseln“ geprüft (alle Längen in einer anderen Einheit:
// Wie ändert sich das Ergebnis?), falsche Antworten haben nie die richtige Einheit, jeder typische Fehler hat sein
// Katalogbeispiel.

const COURSE = 'phys-einheiten'
const LEVELS: readonly Level[] = [1, 2, 3]

// Hochzahlen von Meter, Kilogramm, Sekunde und Ampere je Einheit, unabhängig von units.ts nachgeschlagen (Ampere und Volt
// kommen nur in falschen Antworten vor: Formelzeichen A und V als Einheit gelesen)
type Dims = [number, number, number, number]
const BASE: Readonly<Record<string, readonly [number, number, number, number]>> = {
  m: [1, 0, 0, 0],
  kg: [0, 1, 0, 0],
  g: [0, 1, 0, 0],
  s: [0, 0, 1, 0],
  A: [0, 0, 0, 1],
  N: [1, 1, -2, 0],
  J: [2, 1, -2, 0],
  W: [2, 1, -3, 0],
  V: [2, 1, -3, -1],
  Pa: [-1, 1, -2, 0],
  Hz: [0, 0, -1, 0],
  rad: [0, 0, 0, 0],
}

// Einheit in der Kurzschreibweise („N*m^2/kg^2“, „m^3/(kg*s^2)“) → Hochzahlen
function dimsOf(text: string): Dims {
  const [num, den = ''] = text.split('/')
  const out: Dims = [0, 0, 0, 0]
  const add = (part: string, sign: number) => {
    for (const t of part.replace(/^\(|\)$/g, '').split('*')) {
      if (t === '' || t === '1') continue
      const [atom, e = '1'] = t.split('^')
      const d = BASE[atom]
      if (!d) throw new Error(`Einheit ${atom} fehlt in der Tabelle`)
      for (const i of [0, 1, 2, 3]) out[i] += sign * Number(e) * d[i]
    }
  }
  add(num, 1)
  add(den, -1)
  return out
}

// Einheit als LaTeX („\mathrm{kg{\cdot}m^2/s^3}“) → Hochzahlen
const dimsOfTex = (tex: string) => dimsOf(tex.replace(/^\$|\$$/g, '').replace(/\\mathrm\{(.*)\}$/, '$1').replace(/\{\\cdot\}/g, '*').replace(/[{}]/g, ''))

// Hochzahlen der Basisgröße i (0 Länge, 1 Masse, 2 Zeit) einer Größe nach ihrer Einheit
const qtyDims = (id: string): Dims => (qty(id).unit === '' ? [0, 0, 0, 0] : dimsOf(qty(id).unit))

// Formel als LaTeX auswerten: Werte je Zeichen (der Parser benennt Größen wie sie geschrieben sind: „m_1“, „\omega“)
function rhsValue(latex: string, values: Readonly<Record<string, number>>): number {
  const parsed = parseLatexEquation(latex)
  if (!parsed.ok) throw new Error(`${latex}: ${parsed.message}`)
  return evaluate(parsed.rhs, values)
}

// Zufällige Werte für alle Größen eines Gesetzes (nach Zeichen)
function randomValues(law: Law, seed: string): Record<string, number> {
  const rng = createRng(seed)
  const ids = [law.lhs, ...law.rhs.map(([id]) => id)]
  return Object.fromEntries(ids.map((id) => [qty(id).sym, 0.5 + 3 * rng.next()]))
}

// Wie ändert sich die rechte Seite, wenn alle Größen mit Basisgröße i um den Faktor 2^Hochzahl größer werden? Ergebnis:
// die Hochzahl der Basisgröße i in der Einheit der rechten Seite (unabhängig von der Rechnung der Engine)
function scalingExponent(latex: string, law: Law, i: number, seed: string): number {
  const values = randomValues(law, seed)
  const scaled = Object.fromEntries(
    Object.entries(values).map(([symbol, v]) => {
      const id = [law.lhs, ...law.rhs.map(([x]) => x)].find((x) => qty(x).sym === symbol)!
      return [symbol, v * 2 ** qtyDims(id)[i]]
    }),
  )
  return Math.log2(rhsValue(latex, scaled) / rhsValue(latex, values))
}

describe('Einheiten prüfen: Formeln nachgerechnet', () => {
  it.each(ALL_FORMULAS.map((f) => [`${f.law.id}:${f.q}`, f] as const))('%s: umgestellt und geschrieben stimmt die Formel mit Zahlen', (_id, f) => {
    const latex = formulaLatex(f.w)
    for (let k = 0; k < 4; k++) {
      const values = randomValues(f.law, `${f.law.id}:${f.q}:${k}`)
      // gesuchte Größe aus der Formel, dann das Gesetz prüfen: lhs = k · Π rhs^e
      const q = rhsValue(latex, values)
      const all = { ...values, [qty(f.q).sym]: q }
      const lhs = all[qty(f.law.lhs).sym]
      const rhs = factorNumber(f.law.k) * f.law.rhs.reduce((p, [id, e]) => p * all[qty(id).sym] ** e, 1)
      expect(Math.abs(lhs / rhs - 1), latex).toBeLessThan(1e-9)
    }
  })

  it.each(ALL_FORMULAS.map((f) => [`${f.law.id}:${f.q}`, f] as const))('%s: Einheit der rechten Seite unabhängig nachgerechnet', (_id, f) => {
    const latex = formulaLatex(f.w)
    const engine = substDim(f.w)!
    const own = qtyDims(f.q)
    for (const i of [0, 1, 2]) {
      const x = scalingExponent(latex, f.law, i, `${f.law.id}:${f.q}:skala`)
      expect(x, `${latex}, Basisgröße ${i}`).toBeCloseTo(own[i], 9)
      expect(engine[i], `${latex}: Engine, Basisgröße ${i}`).toBe(own[i])
    }
  })

  it('jedes Gesetz: wie in den Unterlagen geschrieben lesbar, Situationen nennen seine Zeichen', () => {
    for (const law of LAWS) {
      expect(parseLatexEquation(lawLatex(law)).ok, law.id).toBe(true)
      for (const context of law.contexts) expect(context, law.id).toMatch(/\$[^$]+\$/)
    }
  })

  it('jede Stufe hat genug Formeln; Klausurniveau hat Formeln zum Prüfen', () => {
    for (const level of LEVELS) expect(formulaPool(level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(20)
    expect(checkPool().length).toBeGreaterThanOrEqual(30)
  })
})

const calcsOf = (level: Level, count: number) =>
  Array.from({ length: count * 6 }, (_, i) => ({ level, seed: GENERATED_MIN + i * 7919 }))
    .filter((ref) => PHYS_CALCS.generatorOf(COURSE, ref)!.part === 'pruefen')
    .slice(0, count)
    .map((ref) => PHYS_CALCS.generatedCalc(COURSE, ref)!)

describe('Einheiten prüfen: Aufgaben', () => {
  it('Stufen: Grundlagen ein Schritt, Vertiefung Einsetzen und Ergebnis, Klausurniveau mit Basiseinheiten oder Formelwahl', () => {
    let withInner = 0
    for (const level of LEVELS)
      for (const calc of calcsOf(level, 120)) {
        const ids = calc.task.steps.map((s) => s.id)
        if (calc.form.startsWith('pruefen-check')) expect(ids.at(-1)).toBe('formel')
        else if (level === 1) expect(ids).toEqual(['ergebnis'])
        else if (level === 2) expect(ids).toEqual(['einsetzen', 'ergebnis'])
        else {
          expect(ids[0]).toBe('einsetzen')
          expect(ids.at(-1)).toBe('ergebnis')
          if (ids.includes('basis')) withInner++
        }
      }
    expect(withInner).toBeGreaterThan(20)
  })

  it('der Zwischenschritt „In Basiseinheiten“ nimmt das Ergebnis nie vorweg und fragt nie nach der gesuchten Einheit', () => {
    const tasks = [...calcsOf(3, 400), ...BASIS_TASKS.filter((b) => b.level === 3).map((b) => physCardExample(COURSE, 'einheit-basis', 3, 1, b.law)!)]
    for (const calc of tasks) {
      const inner = calc.task.steps.find((s) => s.id === 'basis')
      if (!inner) continue
      const result = calc.task.steps.at(-1)!
      const innerAnswer = inner.choices.find((c) => c.correct)!.content
      expect(innerAnswer, calc.form).not.toBe(result.choices.find((c) => c.correct)!.content)
      // beim Zurückführen: Die Erklärung der Zwischeneinheit erwähnt die gesuchte Einheit nicht
      if (calc.form.startsWith('pruefen-basis')) {
        const target = /^1\\,(\\mathrm\{[^}]+\})/.exec(calc.task.functionLatex!)![1]
        expect(inner.question, calc.form).not.toContain(target)
        expect(inner.hint, calc.form).not.toContain(target)
        expect(inner.explanation.detailed, calc.form).not.toContain(target)
      }
    }
  })

  it('jede Aufgabe nennt die Einheit der Konstanten rechts (k, d, G); „Welche Formel kann stimmen?“ erklärt jedes Zeichen', () => {
    for (const level of LEVELS)
      for (const calc of calcsOf(level, 200)) {
        const note = calc.task.note ?? ''
        if (!calc.form.startsWith('pruefen-check')) continue
        const law = LAWS.find((l) => l.id === calc.form.split(':')[2])!
        const q = calc.form.split(':')[3]
        for (const id of [law.lhs, ...law.rhs.map(([x]) => x)].filter((x) => x !== q && qty(x).unit !== '')) expect(note, `${calc.form}: ${id}`).toContain(`$${qty(id).sym}$ für`)
      }
    // gezielt: Federpendel nach T, Fluidreibung nach v, Gravitation nach r
    for (const [sub, sym] of [
      ['federpendel:T', 'k'],
      ['fluidreibung:v', 'd'],
      ['gravitation:r', 'G'],
    ] as const) {
      const calc = physCardExample(COURSE, 'einheit-formel', 3, 1, sub)!
      expect(calc.task.note, sub).toContain(`$${sym}$ für`)
    }
  })

  it('falsche Einheiten haben nie die Einheit der Lösung (außer Gramm statt Kilogramm, das anders geschrieben ist)', () => {
    for (const level of LEVELS)
      for (const calc of calcsOf(level, 150))
        for (const step of calc.task.steps) {
          if (step.id === 'einsetzen' || step.id === 'formel') continue
          const right = dimsOfTex(step.choices.find((c) => c.correct)!.content)
          for (const c of step.choices.filter((x) => !x.correct)) {
            if (c.errorRuleId === 'phys-gramm-statt-kg') {
              expect(c.content).toContain('g')
              expect(c.content).not.toContain('kg')
              continue
            }
            expect(dimsOfTex(c.content), `${calc.form} ${step.id}: ${c.content}`).not.toEqual(right)
          }
        }
  })

  it('Welche Formel kann stimmen: nur die richtige hat die Einheit der gesuchten Größe', () => {
    for (const calc of calcsOf(3, 300)) {
      if (!calc.form.startsWith('pruefen-check')) continue
      const [, , lawId, q] = calc.form.split(':')
      const law = LAWS.find((l) => l.id === lawId)!
      const step = calc.task.steps.at(-1)!
      for (const c of step.choices) {
        const latex = c.content.replace(/^\$|\$$/g, '')
        const fits = [0, 1, 2].every((i) => Math.abs(scalingExponent(latex, law, i, `${lawId}:${q}:prüfen`) - qtyDims(q)[i]) < 1e-9)
        expect(fits, `${calc.form}: ${latex}`).toBe(c.correct)
      }
    }
  })

  it('auf Basiseinheiten zurückführen: Ergebnis wie nachgeschlagen', () => {
    for (const b of BASIS_TASKS) {
      const calc = physCardExample(COURSE, 'einheit-basis', b.level, 1, b.law)!
      expect(calc.form, b.law).toContain(`:${b.law}:`)
      const result = calc.task.steps.at(-1)!
      expect(dimsOfTex(result.choices.find((c) => c.correct)!.content), b.law).toEqual(qtyDims(b.q))
    }
  })
})

// Katalogbeispiele (docs/PLAN-M10.md, „Katalog der typischen Fehler“): Die Engine erzeugt genau diese falsche Antwort
describe('Einheiten prüfen: Katalogbeispiele', () => {
  // alle Antworten mit Regel, die Aufgaben einer Art mit fester Formel über viele Startwerte zeigen
  function contents(kind: string, level: Level, sub: string, rule: string): Set<string> {
    const out = new Set<string>()
    for (let seed = 1; seed <= 80; seed++) {
      const calc = physCardExample(COURSE, kind, level, seed, sub)
      if (!calc) continue
      for (const step of calc.task.steps) for (const c of step.choices) if (c.errorRuleId === rule) out.add(c.content)
    }
    return out
  }
  const T = String.raw
  it('Formelzeichen als Einheit: P = W/t mit W als Watt ergibt W/s', () => {
    expect(contents('einheit-basis', 3, 'leistung-arbeit', 'phys-zeichen-einheit')).toContain(T`$\frac{\mathrm{W}}{\mathrm{s}}$`)
  })
  it('Einheit auf der falschen Seite: ρ = m/V ergibt kg·m³', () => {
    expect(contents('einheit-formel', 1, 'dichte:rho', 'phys-kehrwert-einheit')).toContain(T`$\mathrm{kg{\cdot}m^3}$`)
  })
  it('Quadrat am Meter vergessen: 1 J = 1 kg·m/s²', () => {
    expect(contents('einheit-basis', 2, 'arbeit', 'phys-quadrat-vergessen')).toContain(T`$\mathrm{kg{\cdot}m/s^2}$`)
  })
  it('Hochzahl der Sekunde: 1 W = 1 kg·m²/s²', () => {
    expect(contents('einheit-basis', 3, 'leistung-arbeit', 'phys-hochzahl-zeit')).toContain(T`$\mathrm{kg{\cdot}m^2/s^2}$`)
  })
  it('Gramm statt Kilogramm: 1 N = 1 g·m/s²', () => {
    expect(contents('einheit-basis', 1, 'newton', 'phys-gramm-statt-kg')).toContain(T`$\mathrm{g{\cdot}m/s^2}$`)
  })
  it('Hochzahl nur an einem Teil: E = ½ m v² ergibt kg·m²/s', () => {
    expect(contents('einheit-formel', 2, 'ekin:E', 'phys-potenz-teil')).toContain(T`$\mathrm{kg{\cdot}m^2/s}$`)
  })
  it('Wurzel vergessen: t = √(2h/g) ergibt s²', () => {
    expect(contents('einheit-formel', 2, 'fall:t', 'phys-einheit-wurzel')).toContain(T`$\mathrm{s^2}$`)
  })
  it('Einheit verwechselt: F = m a mit a in m/s ergibt kg·m/s', () => {
    expect(contents('einheit-formel', 1, 'newton:F', 'phys-einheit-verwechselt')).toContain(T`$\mathrm{kg{\cdot}m/s}$`)
  })
  it('Formel mit Größe auf der falschen Seite: t = √(2g/h)', () => {
    expect(contents('formel-pruefen', 3, 'fall:t', 'phys-formel-bruch')).toContain(T`$t = \sqrt{\frac{2 g}{h}}$`)
  })
  it('Formel ohne Wurzel: t = 2h/g', () => {
    expect(contents('formel-pruefen', 3, 'fall:t', 'phys-formel-potenz')).toContain(T`$t = \frac{2 h}{g}$`)
  })
})
