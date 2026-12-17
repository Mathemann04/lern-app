import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
import type { GraphFigure } from '../analysis/graph.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { findError } from '../errorCatalog.ts'
import type { GuidedStep } from '../guided/types.ts'
import { type Calc, calcForm } from '../quiz/calc.ts'
import { GENERATED_MAX, GENERATED_MIN } from '../quiz/numbers.ts'
import { createRng } from '../random/rng.ts'
import { varietyStats } from '../tasks/variety.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, physCardExample, physCourseEngine, physTopic } from './engine.ts'
import { PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { type ForceFigure, type Pt, type SceneProp, labelHalf, playFrame, propPoints, spanGeometry, springLabel, tipOf } from './forces.ts'
import { ERSATZ_LEVEL_RULES, FEDER_LEVEL_RULES, FEDERN_GENERATORS } from './generators/federn.ts'
import { stackFigure } from './springs.ts'

// M10 Schritt 3b-3: Baustein „Federn“ der Tätigkeit „Kräfte“. Gegenprobe: Die Angaben werden aus dem Aufgabentext gelesen (bei der
// Kennlinie aus den Punkten des Diagramms, bei der Messreihe aus der Tabelle) und mit eigenen Formeln nachgerechnet: Hookesches
// Gesetz, parallel die Federkonstanten addiert, in Reihe die Auslenkungen. Dazu typische Fehler als Faktor (Einheiten, doppelt,
// halb), Bilder (Ersatzfeder gleich weit gedehnt, Anteile der Federn in Reihe, Kräfte im Verhältnis, Namen frei, in den Schritten
// nichts verraten, Kennlinie geht durch die Punkte), Texte, Fehler auf Karten, gezielt üben, frei, Abwechslung und Fragen.

const COURSE = 'phys-kraefte'
const LEVELS: readonly Level[] = [1, 2, 3]
const KINDS = FEDERN_GENERATORS.map((g) => g.kind)
const LEVEL_RULES: Readonly<Record<string, Readonly<Record<Level, readonly string[]>>>> = { feder: FEDER_LEVEL_RULES, ersatzfeder: ERSATZ_LEVEL_RULES }
const G_EARTH = 9.81
const BORROWED = ['phys-grav-masse-gewicht', 'phys-kb-masse-nicht-kg', 'phys-kb-mal-geteilt', 'phys-kb-grenzfall']
const OWN = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-fed-'))
const ERRORS = [...new Set(FEDERN_GENERATORS.flatMap((g) => g.errors))]

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\^circ/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((307 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
const kindOf = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.kind

function calcs(level: Level, count: number, kind: string, focus?: string): Calc[] {
  const out: Calc[] = []
  for (let i = 0; out.length < count && i < count * 80; i++) {
    const ref = refAt(level, i)
    if (kindOf(ref) !== kind) continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref, focus)!)
  }
  return out
}
const all = (level: Level, count: number) => KINDS.flatMap((k) => calcs(level, count, k))

// ---------------------------------------------------------------- Angaben aus dem Text

// eigene Tabelle der Einheiten (Faktor zur SI-Einheit)
const SI: Readonly<Record<string, number>> = { N: 1, kN: 1000, 'N/m': 1, 'N/cm': 100, 'N/mm': 1000, kg: 1, g: 0.001, m: 1, cm: 0.01, mm: 0.001, 'm/s^2': 1 }
const num = (text: string) => Number(text.replace('{,}', '.'))

// Zahl mit Einheit „0{,}9\,\mathrm{cm}“ in SI; null, wenn es keine ist
function amountOf(text: string): number | null {
  const q = /^(-?[\d{},]+)(?: \\cdot 10\^\{(-?\d+)\})?\\,\\mathrm\{([^}]+)\}$/.exec(text.trim())
  if (!q) return null
  expect(SI[q[3]], `Einheit ${q[3]}`).toBeDefined()
  return num(q[1]) * 10 ** Number(q[2] ?? 0) * SI[q[3]]
}

// Zeichen ohne LaTeX: „D_\mathrm{F}“ → „DF“, „l_0“ → „l0“
const symOf = (tex: string) => tex.replace(/\\mathrm\{([^}]*)\}/g, '$1').replace(/[\\_{}\s]/g, '')

function givens(text: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const seg of text.matchAll(/\$([^$]+)\$/g)) {
    const parts = seg[1].split(' = ')
    if (parts.length < 2) continue
    const value = amountOf(parts.at(-1)!)
    if (value === null) continue
    for (const p of parts.slice(0, -1)) if (!(symOf(p) in out)) out[symOf(p)] = value
  }
  return out
}

// Messreihe: Kräfte in N und Längen (in der Einheit der Tabelle) aus dem array
function tableOf(text: string): { F: number[]; l: number[] } {
  const m = /F \\text\{ in N\} & ([^\\]+) \\\\ \\hline l \\text\{ in (cm|mm)\} & ([^\\]+) \\end/.exec(text)
  expect(m, text).not.toBeNull()
  const cells = (s: string) => s.split('&').map((c) => num(c.trim()))
  return { F: cells(m![1]), l: cells(m![3]).map((l) => l * SI[m![2]]) }
}

// Kennlinie: Steigung zu den Punkten (Kraft in N über Auslenkung in der Einheit der Achse)
function slopesOf(graph: GraphFigure): number[] {
  const unit = /\\mathrm\{(cm|mm)\}/.exec(graph.axisNames!.x)![1]
  return graph.points.filter((p) => !p.label || p.label === 'P').map((p) => p.at[1] / (p.at[0] * SI[unit]))
}

function rawGivens(text: string): Record<string, { readonly n: number; readonly f: number }> {
  const out: Record<string, { n: number; f: number }> = {}
  for (const seg of text.matchAll(/\$([^$]+)\$/g)) {
    const parts = seg[1].split(' = ')
    if (parts.length < 2) continue
    const q = /^([\d{},]+)\\,\\mathrm\{([^}]+)\}$/.exec(parts.at(-1)!.trim())
    if (!q) continue
    for (const p of parts.slice(0, -1)) if (!(symOf(p) in out)) out[symOf(p)] = { n: num(q[1]), f: SI[q[2]] }
  }
  return out
}

function resultOf(latex: string): number {
  const v = amountOf(latex.split(' = ').at(-1)!)
  expect(v, latex).not.toBeNull()
  return v!
}

const par = (a: number, b: number) => a + b
const ser = (a: number, b: number) => (a * b) / (a + b)

// eigene Rechnung je Form (SI)
function expected(calc: Calc): number {
  const g = givens(calc.task.note!)
  const [kind, , variant, ...rest] = calc.form.split(':')
  const F = (g.m ?? 0) * G_EARTH
  if (kind === 'fed') {
    switch (variant) {
      case 'kraft':
        return g.D * g.x
      case 'auslenkung':
        return g.F / g.D
      case 'federkonstante':
        return g.F / g.x
      case 'masse':
        return F / g.D
      case 'laenge':
        if (rest[0] === 'zug') return g.l0 + F / g.D
        if (rest[0] === 'druck') return g.l0 - F / g.D
        return F / Math.abs(g.l - g.l0)
      case 'kennlinie': {
        const [D] = slopesOf(calc.task.graph!)
        return rest[0] === 'kraft' ? D * g.x2 : g.F2 / D
      }
      case 'enden':
        return g.F / g.D
      case 'messreihe': {
        const t = tableOf(calc.task.note!)
        const D = (t.F[2] - t.F[0]) / (t.l[2] - t.l[0])
        const l0 = t.l[0] - t.F[0] / D
        return rest[0] === 'laenge' ? l0 + g['F^*'] / D : D * (g['l^*'] - l0)
      }
      case 'rollen':
        return F / g.D
      case 'kennlinien': {
        const [DA, DB] = slopesOf(calc.task.graph!).sort((a, b) => b - a)
        return g.F / (rest[0] === 'parallel' ? par(DA, DB) : ser(DA, DB))
      }
    }
  }
  switch (variant) {
    case 'parallel-d':
      return par(g.D1, g.D2)
    case 'reihe-d':
      return ser(g.D1, g.D2)
    case 'gleiche':
      return g.F / (rest[0] === 'parallel' ? 2 * g.D : g.D / 2)
    case 'parallel-last':
      return rest[0] === 'weg' ? F / par(g.D1, g.D2) : (g.D1 * F) / par(g.D1, g.D2)
    case 'reihe-last':
      return rest[0] === 'ges' ? F / g.D1 + F / g.D2 : F / g.D1
    case 'anzahl': {
      const n = Number(rest[1])
      return rest[0] === 'parallel' ? F / (n * g.D) : (n * F) / g.D
    }
    case 'gemischt':
      if (rest[0] === 'auto') return (F / 4) * (1 / g.DF + 1 / g.DR)
      return F / (g.D1 + g.D2) + F / g.D3
    case 'zerschneiden': {
      const k = Number(rest[1])
      return rest[0] === 'parallel' ? F / (k * k * g.D) : F / (k * g.D)
    }
    case 'auslegen': {
      const D1 = g.D1 ?? g.DF
      return 1 / (1 / g.Dges - 1 / D1)
    }
  }
  throw new Error(`unbekannte Form ${calc.form}`)
}

// Einheit des Ergebnisses (Faktor zu SI), etwa 1000 bei N/mm
const unitFactorOf = (latex: string) => SI[/\\mathrm\{([^}]+)\}$/.exec(latex.trim())![1]]
const avg = (a: number, b: number) => (a + b) / 2

// Wert jedes typischen Fehlers im letzten Schritt (SI), selbst gerechnet aus den Angaben; mehrere Werte, wo ein Fehler auf zwei
// Wegen dastehen kann (eigener Fehler des Schritts oder aus einem früheren weitergerechnet)
function wrongModel(calc: Calc): Record<string, number[]> {
  const g = givens(calc.task.note!)
  const [kind, , variant, ...rest] = calc.form.split(':')
  const F = (g.m ?? 0) * G_EARTH
  const f = unitFactorOf(calc.task.resultLatex!)
  const r = rawGivens(calc.task.note!)
  if (kind === 'fed') {
    switch (variant) {
      case 'kraft':
        return { 'phys-fed-mal-geteilt': [r.D.n / r.x.n], 'phys-fed-kehrwert': [r.x.n / r.D.n] }
      case 'auslenkung':
        return { 'phys-fed-mal-geteilt': [g.F * r.D.n * f], 'phys-fed-kehrwert': [(r.D.n / g.F) * f] }
      case 'federkonstante':
        return { 'phys-fed-mal-geteilt': [g.F * r.x.n * f], 'phys-fed-kehrwert': [(r.x.n / g.F) * f] }
      case 'masse':
        return { 'phys-fed-mal-geteilt': [F * r.D.n * f], 'phys-fed-kehrwert': [(r.D.n / F) * f] }
      case 'laenge': {
        if (rest[0] === 'zug') return { 'phys-fed-laenge-auslenkung': [F / g.D], 'phys-fed-kehrwert': [g.l0 + (r.D.n / F) * f] }
        if (rest[0] === 'druck') return { 'phys-fed-laenge-auslenkung': [F / g.D], 'phys-fed-druck-plus': [g.l0 + F / g.D], 'phys-fed-kehrwert': [g.l0 - (r.D.n / F) * f] }
        return { 'phys-fed-laenge-auslenkung': [F / g.l], 'phys-fed-kehrwert': [(Math.abs(r.l.n - r.l0.n) / F) * f] }
      }
      case 'kennlinie': {
        const [D] = slopesOf(calc.task.graph!)
        // Einheit der Federkonstante wie im ersten Schritt angezeigt
        const df = unitFactorOf(calc.task.steps[0].choices.find((c) => c.correct)!.content.replace(/\$/g, ''))
        return rest[0] === 'kraft' ? { 'phys-fed-mal-geteilt': [D / df / r.x2.n] } : { 'phys-fed-mal-geteilt': [g.F2 * (D / df) * f] }
      }
      case 'enden':
        return { 'phys-fed-kehrwert': [(r.D.n / g.F) * f] }
      case 'messreihe': {
        const t = tableOf(calc.task.note!)
        const D = (t.F[2] - t.F[0]) / (t.l[2] - t.l[0])
        const l0 = t.l[0] - t.F[0] / D
        // weitergerechnet: Federkonstante aus einer einzigen Zeile (Länge statt Auslenkung)
        const Dw = t.F[2] / t.l[2]
        return rest[0] === 'laenge'
          ? { 'phys-fed-laenge-auslenkung': [g['F^*'] / D, l0 + g['F^*'] / Dw], 'phys-fed-l0-erste-messung': [t.l[0] + g['F^*'] / D] }
          : { 'phys-fed-laenge-auslenkung': [D * g['l^*'], Dw * (g['l^*'] - l0)], 'phys-fed-l0-erste-messung': [D * (g['l^*'] - t.l[0])] }
      }
      case 'kennlinien': {
        const [DA, DB] = slopesOf(calc.task.graph!).sort((a, b) => b - a)
        return { 'phys-fed-parallel-wie-reihe': [g.F / ser(DA, DB)], 'phys-fed-reihe-wie-parallel': [g.F / par(DA, DB)], 'phys-fed-mittelwert': [g.F / avg(DA, DB)] }
      }
    }
    return {}
  }
  switch (variant) {
    case 'parallel-d':
      return { 'phys-fed-parallel-wie-reihe': [ser(g.D1, g.D2)], 'phys-fed-mittelwert': [avg(g.D1, g.D2)] }
    case 'reihe-d':
      return { 'phys-fed-reihe-wie-parallel': [par(g.D1, g.D2)], 'phys-fed-mittelwert': [avg(g.D1, g.D2)], 'phys-fed-kehrwert-vergessen': [f * f * (1 / g.D1 + 1 / g.D2)] }
    case 'gleiche': {
      const Dg = rest[0] === 'parallel' ? 2 * g.D : g.D / 2
      return { 'phys-fed-parallel-wie-reihe': [g.F / (g.D / 2)], 'phys-fed-reihe-wie-parallel': [g.F / (2 * g.D)], 'phys-fed-anzahl-vergessen': [g.F / g.D], 'phys-fed-kehrwert': [(Dg / r.D.f / g.F) * f] }
    }
    case 'parallel-last':
      return rest[0] === 'weg' ? { 'phys-fed-parallel-wie-reihe': [F / ser(g.D1, g.D2)], 'phys-fed-mittelwert': [F / avg(g.D1, g.D2)] } : { 'phys-fed-last-halbiert': [F / 2] }
    case 'reihe-last': {
      if (rest[0] === 'einzeln') return { 'phys-fed-kehrwert': [(r.D1.n / F) * f] }
      const dUnit = /\\mathrm\{(N\/m|N\/cm|N\/mm)\}/.exec(calc.task.note!)![1]
      const u = SI[dUnit]
      return { 'phys-fed-reihe-wie-parallel': [F / par(g.D1, g.D2)], 'phys-fed-mittelwert': [F / avg(g.D1, g.D2)], 'phys-fed-kehrwert-vergessen': [F / (u * u * (1 / g.D1 + 1 / g.D2))] }
    }
    case 'anzahl': {
      const n = Number(rest[1])
      return rest[0] === 'parallel' ? { 'phys-fed-anzahl-vergessen': [F / g.D], 'phys-fed-parallel-wie-reihe': [F / (g.D / n)] } : { 'phys-fed-anzahl-vergessen': [F / g.D], 'phys-fed-reihe-wie-parallel': [F / (n * g.D)] }
    }
    case 'gemischt': {
      if (rest[0] === 'auto') {
        const Dr = ser(g.DF, g.DR)
        return { 'phys-fed-reihe-wie-parallel': [F / 4 / par(g.DF, g.DR)], 'phys-fed-mittelwert': [F / 4 / avg(g.DF, g.DR)], 'phys-fed-kehrwert-vergessen': [F / 4 / (1e6 * (1 / g.DF + 1 / g.DR))], 'phys-fed-anzahl-vergessen': [F / Dr] }
      }
      return {
        'phys-fed-reihe-wie-parallel': [F / (g.D1 + g.D2 + g.D3)],
        'phys-fed-parallel-wie-reihe': [F * (1 / g.D1 + 1 / g.D2 + 1 / g.D3)],
        'phys-fed-gruppen-vertauscht': [F / (ser(g.D1, g.D2) + g.D3)],
      }
    }
    case 'zerschneiden': {
      const k = Number(rest[1])
      return rest[0] === 'parallel'
        ? { 'phys-fed-parallel-wie-reihe': [F / g.D], 'phys-fed-mittelwert': [F / (k * g.D)], 'phys-fed-haelfte-halb': [F / g.D], 'phys-fed-haelfte-gleich': [F / (k * g.D)] }
        : { 'phys-fed-haelfte-halb': [(F * k) / g.D], 'phys-fed-haelfte-gleich': [F / g.D] }
    }
    case 'auslegen': {
      const D1 = g.D1 ?? g.DF
      return { 'phys-fed-umstellen-vorzeichen': [1 / (1 / g.Dges + 1 / D1)], 'phys-fed-mittelwert': [2 * g.Dges - D1], 'phys-fed-kehrwert-vergessen': [f * f * (1 / g.Dges - 1 / D1)] }
    }
  }
  return {}
}

const lastOf = (calc: Calc): GuidedStep => calc.task.steps.at(-1)!
const ruleIdsOf = (steps: readonly GuidedStep[]) => [...new Set(steps.flatMap((s) => s.choices.flatMap((c) => (c.errorRuleId ? [c.errorRuleId] : []))))]
const valueOfChoice = (content: string) => amountOf(content.replace(/^\$|\$$/g, '').split(' = ').at(-1)!)

// Fehler, deren Wert ein fester Faktor der Lösung ist (auch weitergerechnet)
const FACTORS: Readonly<Record<string, readonly number[]>> = {
  'phys-fed-cm-nicht-m': [100, 1000, 0.01, 0.001],
  'phys-fed-einheit-d': [100, 1000, 0.01, 0.001],
  'phys-kb-masse-nicht-kg': [1000],
  'phys-fed-beide-enden-doppelt': [2],
  'phys-fed-beide-enden-halb': [0.5],
  'phys-fed-reihe-kraft-geteilt': [0.5],
  'phys-grav-masse-gewicht': [1 / G_EARTH],
  'phys-kb-mal-geteilt': [1 / (G_EARTH * G_EARTH)],
}

describe('Federn: Gegenprobe aus dem Text', () => {
  it.each(LEVELS)('Stufe %i: Ergebnis aus den Angaben mit eigener Rechnung (Hooke, parallel, in Reihe)', (level) => {
    for (const calc of all(level, 150)) {
      const want = expected(calc)
      const got = resultOf(calc.task.resultLatex!)
      expect(want, calc.form).toBeGreaterThan(0)
      expect(Math.abs(got - want) / want, `${calc.form} ${calc.substance}: ${got} statt ${want}`).toBeLessThan(0.006)
      const right = lastOf(calc).choices.find((c) => c.correct)!
      expect(right.content, calc.form).toBe(`$${calc.task.resultLatex}$`)
    }
  })

  it('falsche Werte im letzten Schritt: positiv, mindestens 6 % neben der Lösung, keine doppelt', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 120)) {
        const right = resultOf(calc.task.resultLatex!)
        const values = lastOf(calc)
          .choices.filter((c) => !c.correct)
          .map((c) => valueOfChoice(c.content)!)
        for (const v of values) {
          expect(v, calc.form).toBeGreaterThan(0)
          expect(Math.abs(v - right) / Math.max(v, right), `${calc.form}: ${v} gegen ${right}`).toBeGreaterThan(0.05)
        }
        expect(new Set(values.map((v) => v.toPrecision(3))).size, calc.form).toBe(values.length)
      }
  })

  it('typische Fehler der Einheiten und Kräfte haben ihren Faktor', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of all(level, 150)) {
        // Länge = Länge ohne Last + Auslenkung, eine von zwei Federn falsch: dort ist ein Fehler kein fester Faktor
        if (/laenge:(zug|druck)|messreihe|kennlinien/.test(calc.form)) continue
        const right = resultOf(calc.task.resultLatex!)
        for (const c of lastOf(calc).choices) {
          const factors = c.errorRuleId ? FACTORS[c.errorRuleId] : undefined
          if (!factors) continue
          const ratio = valueOfChoice(c.content)! / right
          expect(
            factors.some((f) => Math.abs(ratio / f - 1) < 0.012),
            `${calc.form} ${c.errorRuleId}: Faktor ${ratio}`,
          ).toBe(true)
          checked++
        }
      }
    expect(checked).toBeGreaterThan(200)
  })

  it('Zwischenschritte: Gewichtskraft, Ersatzfeder, abgelesene Federkonstanten, Länge ohne Last und ein Stück mit eigener Rechnung', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of all(level, 150)) {
        const g = givens(calc.task.note!)
        const [kind, , variant, ...rest] = calc.form.split(':')
        const F = (g.m ?? 0) * G_EARTH
        const slopes = calc.task.graph ? slopesOf(calc.task.graph).sort((a, b) => b - a) : []
        const table = variant === 'messreihe' ? tableOf(calc.task.note!) : null
        const want = (id: string): number | null => {
          if (id === 'gewicht') return variant === 'gemischt' && rest[0] === 'auto' ? F / 4 : F
          if (id === 'stueck') return Number(rest[1]) * g.D
          if (id === 'feder-a') return slopes[0]
          if (id === 'feder-b') return slopes[1]
          if (id === 'laenge0' && table) {
            const D = (table.F[2] - table.F[0]) / (table.l[2] - table.l[0])
            return table.l[0] - table.F[0] / D
          }
          if (id === 'federkonstante' && table) return (table.F[2] - table.F[0]) / (table.l[2] - table.l[0])
          if (id === 'federkonstante' && variant === 'kennlinie') return slopes[0]
          if (id === 'auslenkung' && variant === 'laenge' && (rest[0] === 'zug' || rest[0] === 'druck')) return F / g.D
          if (id !== 'ersatz') return null
          if (kind === 'fed') return rest[0] === 'parallel' ? par(slopes[0], slopes[1]) : ser(slopes[0], slopes[1])
          switch (variant) {
            case 'gleiche':
              return rest[0] === 'parallel' ? 2 * g.D : g.D / 2
            case 'parallel-last':
              return par(g.D1, g.D2)
            case 'reihe-last':
              return ser(g.D1, g.D2)
            case 'anzahl':
              return rest[0] === 'parallel' ? Number(rest[1]) * g.D : g.D / Number(rest[1])
            case 'gemischt':
              return rest[0] === 'auto' ? ser(g.DF, g.DR) : ser(g.D1 + g.D2, g.D3)
            case 'zerschneiden':
              return Number(rest[1]) ** 2 * g.D
          }
          return null
        }
        for (const st of calc.task.steps.slice(0, -1)) {
          const w = want(st.id)
          if (w === null) continue
          const got = valueOfChoice(st.choices.find((c) => c.correct)!.content)
          expect(got, `${calc.form} ${st.id}`).not.toBeNull()
          expect(Math.abs(got! / w - 1), `${calc.form} ${st.id}: ${got} statt ${w}`).toBeLessThan(0.006)
          checked++
        }
      }
    expect(checked).toBeGreaterThan(300)
  })

  it('Katalogbeispiele: typische Fehler im letzten Schritt haben den Wert ihres Fehlers (eigene Formeln)', () => {
    const seen = new Set<string>()
    for (const level of LEVELS)
      for (const calc of all(level, 200)) {
        const want = wrongModel(calc)
        for (const c of lastOf(calc).choices) {
          if (c.correct || !c.errorRuleId || !(c.errorRuleId in want)) continue
          const got = valueOfChoice(c.content)!
          const candidates = want[c.errorRuleId]
          expect(
            candidates.some((v) => Math.abs(got / v - 1) < 0.012),
            `${calc.form} ${c.errorRuleId}: ${got} statt ${candidates.join(' oder ')}`,
          ).toBe(true)
          seen.add(c.errorRuleId)
        }
      }
    for (const r of ['phys-fed-mal-geteilt', 'phys-fed-kehrwert', 'phys-fed-laenge-auslenkung', 'phys-fed-druck-plus', 'phys-fed-l0-erste-messung', 'phys-fed-parallel-wie-reihe', 'phys-fed-reihe-wie-parallel', 'phys-fed-mittelwert', 'phys-fed-kehrwert-vergessen', 'phys-fed-last-halbiert', 'phys-fed-anzahl-vergessen', 'phys-fed-haelfte-halb', 'phys-fed-haelfte-gleich', 'phys-fed-gruppen-vertauscht', 'phys-fed-umstellen-vorzeichen'])
      expect(seen.has(r), `${r} nie geprüft`).toBe(true)
  })

  it('parallel und in Reihe: die eigene Formel der Ersatzfeder stimmt mit der Summe der Auslenkungen', () => {
    // unabhängig von der Engine: in Reihe trägt jede Feder die ganze Kraft
    const F = 3
    for (const [D1, D2] of [
      [20, 30],
      [50, 25],
      [12, 60],
    ]) {
      expect(F / ser(D1, D2)).toBeCloseTo(F / D1 + F / D2, 12)
      // parallel: gleiche Auslenkung, Kräfte addieren sich zur Last
      const x = F / par(D1, D2)
      expect(D1 * x + D2 * x).toBeCloseTo(F, 12)
    }
  })
})

// ---------------------------------------------------------------- Bilder

type Box = { readonly at: Pt; readonly half: Pt; readonly what: string }
function labelBoxes(fig: ForceFigure): Box[] {
  const out: Box[] = []
  for (const a of fig.arrows) if (!a.hidden && a.length >= 12) out.push({ at: a.label, half: labelHalf(a.tex), what: `Pfeil ${a.id}` })
  for (const p of fig.props) {
    if (p.kind === 'spring' && p.tex) out.push({ at: springLabel(p)!, half: labelHalf(p.tex), what: `Feder ${p.tex}` })
    if (p.kind === 'span' && Math.hypot(p.to.x - p.from.x, p.to.y - p.from.y) >= 12) out.push({ at: spanGeometry(p).label, half: labelHalf(p.tex), what: `Maß ${p.tex}` })
    if (p.kind === 'text') out.push({ at: p.at, half: labelHalf(p.tex), what: `Text ${p.tex}` })
  }
  return out
}
const inView = (fig: ForceFigure, q: Pt) => q.x >= fig.view.x - 0.5 && q.x <= fig.view.x + fig.view.w + 0.5 && q.y >= fig.view.y - 0.5 && q.y <= fig.view.y + fig.view.h + 0.5
const springsOf = (fig: ForceFigure) => fig.props.filter((p): p is Extract<SceneProp, { kind: 'spring' }> => p.kind === 'spring')
const spansOf = (fig: ForceFigure) => fig.props.filter((p): p is Extract<SceneProp, { kind: 'span' }> => p.kind === 'span')
const lengthOfSpan = (p: Extract<SceneProp, { kind: 'span' }>) => Math.hypot(p.to.x - p.from.x, p.to.y - p.from.y)
const lengthOfSpring = (p: Extract<SceneProp, { kind: 'spring' }>) => Math.hypot(p.to.x - p.from.x, p.to.y - p.from.y)

// Federkonstante zu einer Maßlinie x_1, x_\mathrm{F}, x_{12} aus den Angaben
function constantOfSpan(tex: string, g: Record<string, number>): number | null {
  const key = symOf(tex).replace(/^x/, '')
  if (key === '12') return g.D1 + g.D2
  return g[`D${key}`] ?? null
}

describe('Federn: Bild „Ersatzfeder“ und Kennlinie', () => {
  const withFigure = (level: Level, n: number) => all(level, n).filter((c) => c.task.resultForces)

  it('Ergebnis: Last anhängen mit echter Kraft und Auslenkung, Ersatzfeder genauso weit, Federn in Reihe im richtigen Anteil', () => {
    let series = 0
    for (const level of LEVELS)
      for (const calc of withFigure(level, 80)) {
        const fig = calc.task.resultForces!
        const play = fig.play!
        expect(play.load, calc.form).toBeDefined()
        // die Anzeige zeigt die Auslenkung der Aufgabe, wo sie das Ergebnis ist
        if (calc.task.answerLabel === 'x') expect(Math.abs(play.load!.x / resultOf(calc.task.resultLatex!) - 1), calc.form).toBeLessThan(0.006)
        const end = playFrame(fig, 1)
        const boxes = end.props.filter((p): p is Extract<SceneProp, { kind: 'box' }> => p.kind === 'box' && p.main)
        const springs = springsOf(end)
        // Ersatzfeder genau dann, wenn mehrere Federn mitarbeiten; ihre Last endet auf derselben Höhe
        const many = springsOf(fig).filter((s) => !s.tex?.includes('ges')).length > 1 && !calc.form.startsWith('fed:2:enden') && !calc.form.startsWith('fed:3:rollen')
        const eq = springs.find((s) => s.tex === 'D_\\mathrm{ges}')
        expect(eq !== undefined, calc.form).toBe(many)
        if (eq) expect(boxes[0].center.y, calc.form).toBeCloseTo(boxes[1].center.y, 6)
        // Maßlinien der Federn in Reihe: Länge umgekehrt proportional zur Federkonstante
        const g = givens(calc.task.note!)
        const own = spansOf(end).filter((s) => s.tex !== 'x' && constantOfSpan(s.tex, g) !== null)
        if (own.length === 2) {
          series++
          const [a, b] = own
          const want = constantOfSpan(b.tex, g)! / constantOfSpan(a.tex, g)!
          expect(lengthOfSpan(a) / lengthOfSpan(b), `${calc.form} ${a.tex}/${b.tex}`).toBeCloseTo(want, 6)
        }
        // die ganze Maßlinie x ist so lang wie der Weg der Last
        const total = spansOf(end).find((s) => s.tex === 'x')
        if (total && !calc.form.startsWith('fed:2:enden')) expect(lengthOfSpan(total), calc.form).toBeCloseTo(play.travel, 6)
        // Federn bleiben sichtbar lang
        for (const s of springs) expect(lengthOfSpring(s), `${calc.form} ${s.tex}`).toBeGreaterThan(12)
      }
    expect(series).toBeGreaterThan(20)
  })

  it('Kräfte im Verhältnis: Gewichtskraft so lang wie die Federkräfte zusammen, die härtere parallele Feder trägt mehr', () => {
    for (const level of LEVELS)
      for (const calc of withFigure(level, 60)) {
        const fig = calc.task.resultForces!
        const len = (id: string) => fig.arrows.find((a) => a.id === id)?.length
        const gl = len('g')
        if (gl === undefined) continue
        const fs = fig.arrows.filter((a) => /^f\d$/.test(a.id))
        if (fs.length === 1) expect(fs[0].length, calc.form).toBeCloseTo(gl, 6)
        if (fs.length === 2 && fs.every((a) => a.length > 18.5)) expect(fs[0].length + fs[1].length, calc.form).toBeCloseTo(gl, 6)
        if (len('eg') !== undefined) expect(len('ef'), calc.form).toBeCloseTo(len('eg')!, 6)
      }
  })

  it('Namen überdecken sich nicht, alles liegt im Ausschnitt (Anfang und Ende)', () => {
    for (const level of LEVELS)
      for (const calc of withFigure(level, 60))
        for (const fig of [calc.task.resultForces!, playFrame(calc.task.resultForces!, 1), ...calc.task.steps.flatMap((s) => (s.forces ? [s.forces] : []))]) {
          // am Anfang des Anhängens sind die Pfeile noch null lang (die Daten tragen die volle Länge)
          const start = fig.play !== undefined
          const boxes = labelBoxes(start ? { ...fig, arrows: [] } : fig)
          for (let i = 0; i < boxes.length; i++)
            for (let j = i + 1; j < boxes.length; j++) {
              const a = boxes[i]
              const b = boxes[j]
              const apart = Math.abs(a.at.x - b.at.x) >= a.half.x + b.half.x - 1 || Math.abs(a.at.y - b.at.y) >= a.half.y + b.half.y - 1
              expect(apart, `${calc.form}: ${a.what} und ${b.what}`).toBe(true)
            }
          for (const p of fig.props) for (const q of propPoints(p)) expect(inView(fig, q), `${calc.form} ${p.kind}`).toBe(true)
          if (!start) for (const a of fig.arrows) if (a.length > 0) expect(inView(fig, tipOf(a)), `${calc.form} ${a.id}`).toBe(true)
        }
  })

  it('in den Schritten nur das Gegebene: entspannte Federn, keine Maßlinien, kein Abspielen, keine Federkräfte, keine Ersatzfeder', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 80))
        for (const s of calc.task.steps) {
          if (!s.forces) continue
          expect(s.forces.play, calc.form).toBeUndefined()
          expect(spansOf(s.forces).length, calc.form).toBe(0)
          expect(s.forces.props.some((p) => p.kind === 'path'), calc.form).toBe(false)
          for (const a of s.forces.arrows) expect(['g', 'fr', 'fl'], `${calc.form} ${a.id}`).toContain(a.id)
          expect(springsOf(s.forces).some((p) => p.tex === 'D_\\mathrm{ges}'), calc.form).toBe(false)
          // nebeneinander gleich lang (entspannt), bei Federn in Reihe gleiche Stücke
          const lengths = springsOf(s.forces).map(lengthOfSpring)
          if (!calc.form.startsWith('fed:2:enden') && !calc.form.startsWith('fed:3:rollen')) for (const l of lengths) expect(l, calc.form).toBeCloseTo(lengths[0], 6)
        }
  })

  it('Kennlinie: Punkte liegen auf den Geraden, in der Aufgabe ohne den gesuchten Punkt, beim Ergebnis mit ihm', () => {
    let n = 0
    for (const level of [2, 3] as const)
      for (const calc of calcs(level, 200, 'feder').filter((c) => c.task.graph || c.task.resultGraph)) {
        for (const graph of [calc.task.graph, calc.task.resultGraph]) {
          if (!graph) continue
          n++
          expect(graph.axisNames, calc.form).toBeDefined()
          for (const p of graph.points) {
            const onLine = graph.lines.some((l) => {
              const t = (p.at[0] - l.from[0]) / (l.to[0] - l.from[0])
              const y = l.from[1] + t * (l.to[1] - l.from[1])
              return Math.abs(y - p.at[1]) <= 1e-6 * Math.max(1, Math.abs(p.at[1]))
            })
            expect(onLine, `${calc.form} Punkt ${p.label ?? ''}`).toBe(true)
            const v = graph.views[0]
            expect(p.at[0] >= v.x0 && p.at[0] <= v.x1 && p.at[1] >= v.y0 && p.at[1] <= v.y1, `${calc.form} Punkt im Bild`).toBe(true)
          }
        }
        if (calc.task.graph) expect(calc.task.graph.points.some((p) => p.label === 'Q'), calc.form).toBe(false)
        if (calc.form.includes('kennlinie:')) expect(calc.task.resultGraph!.points.some((p) => p.label === 'Q'), calc.form).toBe(true)
        // Messreihe: die Gerade schneidet F = 0 bei der Länge ohne Last
        if (calc.form.includes('messreihe')) {
          const l0 = calc.task.resultGraph!.points.find((p) => p.label === 'l_0')!
          expect(l0.at[1], calc.form).toBe(0)
          expect(calc.task.graph, calc.form).toBeUndefined()
        }
      }
    expect(n).toBeGreaterThan(40)
  })

  it('Bild-Daten: parallel dehnen sich alle gleich weit, in Reihe trägt jede die ganze Kraft', () => {
    const fig = stackFigure({
      stages: [{ items: [{ tex: 'D_1', D: 20 }], xTex: 'x_1' }, { items: [{ tex: 'D_2', D: 60 }], xTex: 'x_2' }],
      F: 3,
      stage: 'done',
      equivalent: 'D_\\mathrm{ges}',
      body: 'die Last',
      load: { x: 3 / 20 + 3 / 60, unit: 'cm', words: 'w', caption: 'c' },
    })
    const end = playFrame(fig, 1)
    const [s1, s2, e] = springsOf(end)
    const [r1, r2, re] = springsOf(fig)
    // Dehnung je Feder im Bild: 3 : 1 wie 1/20 : 1/60, die Ersatzfeder so weit wie beide zusammen
    const d1 = lengthOfSpring(s1) - lengthOfSpring(r1)
    const d2 = lengthOfSpring(s2) - lengthOfSpring(r2)
    expect(d1 / d2).toBeCloseTo(3, 9)
    expect(lengthOfSpring(e) - lengthOfSpring(re)).toBeCloseTo(d1 + d2, 9)
    const par2 = playFrame(stackFigure({ stages: [{ items: [{ tex: 'D_1', D: 40 }, { tex: 'D_2', D: 50 }] }], F: 4, stage: 'done', body: 'b', load: { x: 0.05, unit: 'cm', words: 'w', caption: 'c' } }), 1)
    const [p1, p2] = springsOf(par2)
    expect(lengthOfSpring(p1)).toBeCloseTo(lengthOfSpring(p2), 9)
    const f1 = par2.arrows.find((a) => a.id === 'f1')!
    const f2 = par2.arrows.find((a) => a.id === 'f2')!
    expect(f2.length / f1.length).toBeCloseTo(1.25, 9)
  })
})

// ---------------------------------------------------------------- Fehler, Karten, gezielt üben

describe('Federn: Fehler, Karten, gezielt üben', () => {
  it('jeder Fehler kommt vor, steht auf einer Karte der Tätigkeit und im Katalog der Tätigkeit', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const kind of KINDS) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const r of seen) expect(ERRORS, `${r} fehlt in errors`).toContain(r)
    for (const id of ERRORS) {
      expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte`).toBe(true)
      expect(findError(id), id).toBeDefined()
      expect(id.startsWith('phys-fed-') || BORROWED.includes(id), `${id} gehört nicht zu „Kräfte“`).toBe(true)
    }
    expect(OWN.length).toBe(21)
    for (const rule of OWN) {
      expect(rule.course).toBe(COURSE)
      expect(ERRORS, rule.id).toContain(rule.id)
      expectRenderable(rule.why.detailed, rule.id)
      expectRenderable(rule.why.short, rule.id)
      expectRenderable(rule.name, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
    }
  })

  it('Texte: Aufgabe endet mit einer Frage, Schritte, Antworten und Erklärungen lesbar', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 100, kind)) {
          const task = calc.task
          expectRenderable(task.note!, calc.form)
          expect(task.note!.trim().endsWith('?'), calc.form).toBe(true)
          expect(task.note!, calc.form).not.toMatch(/ {2}|\( |\$\$|\.\./)
          // ein verlorener Rückstrich (\m in einer gewöhnlichen Zeichenkette) ließe „mathrm{“ stehen
          for (const text of [task.note!, task.resultLatex!, ...task.steps.flatMap((st) => [st.question, ...st.choices.map((ch) => ch.content)])]) expect(text, calc.form).not.toMatch(/(^|[^\\])(mathrm|text|frac)\{/)
          if (task.resultNote) expectRenderable(task.resultNote, calc.form)
          expect(latexProblem(task.resultLatex!, { checkUgly: false }), calc.form).toBeNull()
          if (task.resultForces?.play) {
            expectRenderable(task.resultForces.play.caption, calc.form)
            expectRenderable(task.resultForces.play.words, calc.form)
          }
          for (const graph of [task.graph, task.resultGraph]) if (graph) expectRenderable(graph.caption, calc.form)
          for (const s of task.steps) {
            expect(s.choices.length, `${calc.form} ${s.id}`).toBeGreaterThanOrEqual(3)
            expect(s.choices.filter((c) => c.correct).length, `${calc.form} ${s.id}`).toBe(1)
            expect(new Set(s.choices.map((c) => c.content)).size, `${calc.form} ${s.id}`).toBe(s.choices.length)
            expectRenderable(s.question, `${calc.form} ${s.id}`)
            expectRenderable(s.hint, `${calc.form} ${s.id}`)
            expectRenderable(s.explanation.detailed, `${calc.form} ${s.id}`)
            for (const c of s.choices) {
              expectRenderable(c.content, `${calc.form} ${s.id}`)
              if (!c.correct) expectRenderable(c.whyWrong!.detailed, `${calc.form} ${s.id} ${c.errorRuleId}`)
            }
          }
        }
  })

  it('Fehler je Stufe: jeder Fehler der Liste einer Stufe kommt in dieser Stufe vor, und jeder, der vorkommt, steht in der Liste', () => {
    for (const level of LEVELS)
      for (const g of FEDERN_GENERATORS) {
        const seen = new Set<string>()
        for (const calc of calcs(level, 300, g.kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
        for (const r of LEVEL_RULES[g.kind][level]) expect(seen.has(r), `${g.kind} Stufe ${level}: ${r} kommt nicht vor`).toBe(true)
        for (const r of seen) expect(LEVEL_RULES[g.kind][level], `${g.kind} Stufe ${level}: ${r} fehlt in der Liste`).toContain(r)
      }
  })

  it('gezielt üben: zu jedem Fehler eine Aufgabe, in der er sicher als Antwort steht, in jeder Stufe seiner Liste', () => {
    for (const rule of ERRORS) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`fe-fokus:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(ruleIdsOf(calc.task.steps), rule).toContain(rule)
    }
    for (const g of FEDERN_GENERATORS)
      for (const level of LEVELS)
        for (const rule of LEVEL_RULES[g.kind][level])
          for (let i = 0; i < 8; i++) {
            const calc = g.generate(level, createRng(`fe-fokus:${g.kind}:${level}:${rule}:${i}`), { level, seed: 0 }, rule)
            expect(calc, `${g.kind} ${level} ${rule}`).not.toBeNull()
            expect(ruleIdsOf(calc!.task.steps), `${g.kind} ${level} ${rule}`).toContain(rule)
          }
  })

  it('Karten: Beispiele lassen sich bauen, gehören zur Karte und zeigen ein Bild', () => {
    for (const id of ['phys-hooke', 'phys-kennlinie', 'phys-feder-enden', 'phys-ersatzfeder']) {
      const card = cardById(id)!
      expect(card.topic).toBe(COURSE)
      expectRenderable(card.memo, id)
      expectRenderable(card.note!, id)
      expect(`${card.memo} ${card.note}`, id).not.toContain('**')
      for (const f of card.formulas) expect(latexProblem(f, { checkUgly: false }), `${id}: ${f}`).toBeNull()
      for (const e of card.examples) {
        if (!('phys' in e)) throw new Error('Physik-Karte ohne Physik-Beispiel')
        const calc = physCardExample(e.phys.course, e.phys.kind, e.phys.level, e.phys.seed, e.phys.sub)!
        expect(calc, `${id} ${e.phys.sub}`).not.toBeNull()
        expect(calc.form.split(':')[2], id).toBe(e.phys.sub)
        expect(calc.task.cards, id).toContain(id)
        expect(calc.task.resultForces ?? calc.task.resultGraph, id).toBeDefined()
      }
    }
  })

  it('frei: alle Aufgaben des Bausteins gibt es frei, mit Zahl und Einheit', () => {
    const engine = physCourseEngine(COURSE, () => 0.5)
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (let i = 0, n = 0; n < 15 && i < 4000; i++) {
          const ref = refAt(level, i)
          if (kindOf(ref) !== kind) continue
          expect(engine.hasFreeTask(ref), `${kind} ${level}`).toBe(true)
          const free = engine.prepareFree(ref)
          expect(free.quantity, `${kind} ${level}`).toBeDefined()
          n++
        }
  })
})

// ---------------------------------------------------------------- Abwechslung, Katalog, Fragen

describe('Federn: Abwechslung, Katalog, Fragen', () => {
  const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === 'federn'
  it.each(LEVELS)('Stufe %i: viele Formen, keine zu häufig', (level) => {
    const forms: string[] = []
    for (let i = 0; forms.length < 400 && i < 8000; i++) {
      const ref = { level, seed: GENERATED_MIN + ((i * 104729) % (GENERATED_MAX - GENERATED_MIN)) }
      if (ofPart(ref)) forms.push(calcForm(PHYS_CALCS.generatedCalc(COURSE, ref)!))
    }
    const { distinct } = varietyStats(forms.slice(0, 200))
    const { maxShare } = varietyStats(forms)
    expect(distinct, `${distinct} Formen`).toBeGreaterThanOrEqual(65)
    expect(maxShare).toBeLessThanOrEqual(0.05)
  })

  it('Katalog: Baustein in allen drei Stufen, angekreuzt allein spielbar', () => {
    const { course } = courseById(COURSE)!
    expect(course.parts!.find((p) => p.id === 'federn')!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-federn')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS)
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set(['federn']))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe('federn')
        else expect(physTopic(COURSE)!.bank.questions.find((q) => q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe('federn')
      }
  })

  it('Fragen: Nummern ab 1101 (Hunderter = Stufe), mindestens drei je Stufe, Texte lesbar, Denkfehler auf Karten mit Erklärung', () => {
    const topic = physTopic(COURSE)!
    const own = topic.bank.questions.filter((q) => q.part === 'federn')
    expect(own.length).toBe(10)
    for (const q of own) {
      expect(q.no, q.id).toBeGreaterThan(1100)
      expect(q.no % 100, q.id).toBeLessThanOrEqual(10)
      expect(Math.floor(q.no / 100) % 10, q.id).toBe(q.level)
      expectRenderable(q.prompt, q.id)
      expectRenderable(q.explanation.detailed, q.id)
      if (q.kind === 'single') for (const o of [q.correct, ...q.wrong]) expectRenderable(o.text, q.id)
      if (q.kind === 'multi') for (const o of [...q.correct, ...q.wrong]) expect(o.text.trim().endsWith('.'), o.text).toBe(true)
      // jede falsche Antwort hat eine eigene Rückfrage (die allgemeine Erklärung des Denkfehlers verrät manche Antwort)
      if (q.kind === 'single' || q.kind === 'multi') for (const w of q.wrong) expect(w.why, `${q.id} ${w.id}`).toBeDefined()
    }
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(3)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    const mis = [
      'phys-mis-feder-quadrat',
      'phys-mis-laenge-proportional',
      'phys-mis-steil-weich',
      'phys-mis-federkraft-gewicht',
      'phys-mis-federkraft-form',
      'phys-mis-parallel-halb',
      'phys-mis-parallel-weicher',
      'phys-mis-reihe-halb',
      'phys-mis-reihe-haerter',
      'phys-mis-enden-doppelt',
      'phys-mis-enden-aufheben',
      'phys-mis-enden-halb',
      'phys-mis-hooke-jede-feder',
      'phys-mis-hooke-nur-zug',
      'phys-mis-progressiv-weicher',
      'phys-mis-haelfte-weicher',
      'phys-mis-haelfte-gleich',
    ]
    for (const id of mis) {
      expect(onCards.has(id), id).toBe(true)
      expect(topic.misconceptions.find((m) => m.id === id)?.why.detailed, id).toBeTruthy()
      expect(own.some((q) => (q.kind === 'single' || q.kind === 'multi') && q.wrong.some((w) => w.misconception === id)), `${id} kommt in keiner Frage vor`).toBe(true)
    }
  })
})
