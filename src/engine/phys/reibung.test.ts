import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { parseLatexEquation } from '../parse/latex.ts'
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
import { type ForceFigure, type Pt, arcLabel, labelHalf, tipOf } from './forces.ts'
import { MIN_PULL_ARROW, breakForce, pullAt, pullChart, pullForces, pullReadout, pullView } from './friction.ts'
import { KRAFT_LEVEL_RULES, REIBUNG_GENERATORS, SCHRAEG_LEVEL_RULES } from './generators/reibung.ts'

// M10 Schritt 3c-2: Baustein „Reibung“ der Tätigkeit „Kräfte“. Gegenprobe: Die Angaben werden aus dem Aufgabentext gelesen (bei der
// Messung im Diagramm aus dessen Punkten) und mit eigenen Formeln nachgerechnet; jeder falsche Wert im letzten Schritt hat den Wert
// seines Fehlers. Formeln zum Auswählen werden mit dem Formel-Leser an den wahren Werten ausgewertet. Dazu das Bild „Reibungskraft
// gegen Zugkraft“ (in den Schritten nur das Gegebene; beim Ergebnis Längen im Verhältnis, Regler bei der Kraft der Aufgabe, Haften
// genau bis μ_H F_N, Diagramm mit Sprung, fester Ausschnitt, Namen frei), Texte, Fehler auf Karten, gezielt üben, frei, Abwechslung
// und Fragen.

const COURSE = 'phys-kraefte'
const LEVELS: readonly Level[] = [1, 2, 3]
const KINDS = REIBUNG_GENERATORS.map((g) => g.kind)
const LEVEL_RULES: Readonly<Record<string, Readonly<Record<Level, readonly string[]>>>> = { reibungskraft: KRAFT_LEVEL_RULES, schraeg: SCHRAEG_LEVEL_RULES }
const G_EARTH = 9.81
const RAD = Math.PI / 180
const sin = (d: number) => Math.sin(d * RAD)
const cos = (d: number) => Math.cos(d * RAD)
const BORROWED = [
  'phys-grav-masse-gewicht',
  'phys-kb-masse-nicht-kg',
  'phys-kb-grenzfall',
  'phys-zer-sin-cos',
  'phys-zer-ganze-kraft',
  'phys-zer-bogenmass',
  'phys-bew-halb-vergessen',
  'phys-bew-quadrat-vergessen',
  'phys-bew-nicht-umgerechnet',
  'phys-rol-gleit-statt-haft',
  'phys-rol-haft-maximal',
  'phys-rol-haft-gleit',
  'phys-rol-haft-unbegrenzt',
  'phys-rol-haft-gleich-last',
  'phys-rol-reibung-vergessen',
  'phys-rol-reibung-plus',
]
const OWN = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-rb-'))
const ERRORS = [...new Set(REIBUNG_GENERATORS.flatMap((g) => g.errors))]

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\^circ\^|\$\{/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((577 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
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
const SI: Readonly<Record<string, number>> = { N: 1, kN: 1000, kg: 1, g: 0.001, t: 1000, m: 1, 'm/s': 1, 'km/h': 1 / 3.6, 'm/s^2': 1, s: 1 }
const num = (text: string) => Number(text.replace('{,}', '.'))

function amountOf(text: string): number | null {
  const t = text.trim()
  const unit = /^(-?[\d{},]+)\\,\\mathrm\{([^}]+)\}$/.exec(t)
  if (unit) {
    expect(SI[unit[2]], `Einheit ${unit[2]}`).toBeDefined()
    return num(unit[1]) * SI[unit[2]]
  }
  // mit Zehnerpotenz: „3{,}00 \cdot 10^{-4}“, auch mit Einheit
  const pow = /^(-?[\d{},]+) \\cdot 10\^\{(-?\d+)\}(?:\\,\\mathrm\{([^}]+)\})?$/.exec(t)
  if (pow) return num(pow[1]) * 10 ** Number(pow[2]) * (pow[3] ? SI[pow[3]] : 1)
  const deg = /^(-?[\d{},]+)\^\\circ$/.exec(t)
  if (deg) return num(deg[1])
  return /^-?[\d{},]+$/.test(t) ? num(t) : null
}

// Zeichen ohne LaTeX: „\mu_\mathrm{H}“ → „muH“, „m_\mathrm{W}“ → „mW“, „F_1“ → „F1“, „\beta“ → „beta“
const symOf = (tex: string) => tex.replace(/\\mathrm\{([^}]*)\}/g, '$1').replace(/[\\_{}\s]/g, '')

function givens(text: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const seg of text.matchAll(/\$([^$]+)\$/g)) {
    const parts = seg[1].split(' = ')
    if (parts.length !== 2) continue
    const value = amountOf(parts[1])
    if (value === null) continue
    const key = symOf(parts[0])
    if (!(key in out)) out[key] = value
  }
  return out
}

const resultOf = (latex: string) => amountOf(latex.split(' = ').at(-1)!)!
const lastOf = (calc: Calc): GuidedStep => calc.task.steps.at(-1)!
const ruleIdsOf = (steps: readonly GuidedStep[]) => [...new Set(steps.flatMap((s) => s.choices.flatMap((c) => (c.errorRuleId ? [c.errorRuleId] : []))))]
const valueOfChoice = (content: string) => amountOf(content.replace(/^\$|\$$/g, '').split(' = ').at(-1)!)

// Messung im Diagramm: F_1 am Punkt mit dem Namen, F_2 am hohlen Punkt (in N oder kN wie an den Achsen)
function measuredOf(calc: Calc): { F1: number; F2: number; xMax: number } {
  const graph = calc.task.graph!
  const k = graph.axisNames!.x.includes('kN') ? 1000 : 1
  const top = graph.points.find((p) => p.label)!
  const low = graph.points.find((p) => p.hollow)!
  // die Messung reicht bis zum 1,6-Fachen der Kraft beim Losreißen, aufgerundet auf das Gitter der Reibungskraft
  const step = graph.ticks!.y[0].at * k
  const F1 = top.at[1] * k
  return { F1, F2: low.at[1] * k, xMax: Math.ceil(1.6 * Math.round(F1 / step)) * step }
}

// Einheit der Masse, wie sie im Text steht
function massUnitOf(calc: Calc): 'g' | 'kg' | 't' {
  const m = /\$m = [\d{},]+\\,\\mathrm\{(g|kg|t)\}\$/.exec(calc.task.note!)
  expect(m, calc.form).not.toBeNull()
  return m![1] as 'g' | 'kg' | 't'
}

type Parsed = { kind: string; level: string; variant: string; a1?: string; a2?: string; g: Record<string, number> }
function parsed(calc: Calc): Parsed {
  const [kind, level, variant, a1, a2] = calc.form.split(':')
  return { kind, level, variant, a1, a2, g: givens(calc.task.note!) }
}
// Normalkraft beim schrägen Ziehen (−) bzw. Drücken (+)
const slantFN = (p: Parsed, F: number) => p.g.m * G_EARTH + (p.a1 === 'drueck' ? 1 : -1) * F * sin(p.g.beta)

// eigene Lösung je Form
function expected(calc: Calc): number {
  const p = parsed(calc)
  const g = p.g
  const mg = g.m * G_EARTH
  if (p.kind === 'rb')
    switch (p.variant) {
      case 'gleiten':
        return p.a1 === 'roll' ? g.muR * mg : g.muG * mg
      case 'losreissen':
        return g.muH * mg
      case 'messen':
        return (p.a1 === 'haft' ? g.F1 : g.F2) / mg
      case 'zugkraft':
        return p.a1 === 'haftet' ? g.F : g.muG * mg
      case 'beschleunigen':
        return (g.F - g.muG * mg) / g.m
      case 'ausgleiten': {
        const a = g.muG * G_EARTH
        return p.a1 === 's' ? (g.v0 * g.v0) / (2 * a) : g.v0 / a
      }
      case 'rollwagen':
        return g.muR * (g.mW + g.m) * G_EARTH
      case 'ruck':
        return (g.muH - g.muG) * G_EARTH
      case 'diagramm': {
        const { F1, F2 } = measuredOf(calc)
        return p.a1 === 'haft' ? F1 / mg : p.a1 === 'gleit' ? F2 / mg : (F1 - F2) / g.m
      }
      case 'abs':
        return ((g.v0 * g.v0) / (2 * G_EARTH)) * (1 / g.muG - 1 / g.muH)
    }
  const k = p.a1 === 'drueck' ? -1 : 1
  switch (p.variant) {
    case 'normal':
      return slantFN(p, g.F)
    case 'reibung':
      return g.muG * slantFN(p, g.F)
    case 'beschleunigen':
      return (g.F * cos(g.beta) - g.muG * slantFN(p, g.F)) / g.m
    case 'los':
      return p.a2 === 'haftet' ? g.F * cos(g.beta) : g.muG * slantFN(p, g.F)
    case 'gleichfoermig':
      return (g.muG * mg) / (cos(g.beta) + k * g.muG * sin(g.beta))
    case 'winkel':
      return p.a1 === 'winkel' ? Math.atan(g.muG) / RAD : (g.muG * mg) / Math.sqrt(1 + g.muG * g.muG)
  }
  throw new Error(`unbekannte Form ${calc.form}`)
}

// Werte der typischen Fehler im letzten Schritt (eigene Formeln; mehrere, wo ein Fehler auch weitergerechnet vorkommt)
function wrongValues(calc: Calc): Record<string, number[]> {
  const p = parsed(calc)
  const g = p.g
  const mg = g.m * G_EARTH
  const out: Record<string, number[]> = {}
  const add = (rule: string, v: number) => (out[rule] ??= []).push(v)
  // Masse in g oder t nicht umgerechnet: linear in m um den Faktor 1000 daneben, Größen mit m im Nenner (inverse) andersherum
  const slip = (right: number, inverse = false) => {
    const unit = massUnitOf(calc)
    if (unit === 'kg') return
    add('phys-kb-masse-nicht-kg', (unit === 'g') !== inverse ? right * 1000 : right / 1000)
  }
  const right = expected(calc)
  if (p.kind === 'rb')
    switch (p.variant) {
      case 'gleiten': {
        const mu = p.a1 === 'roll' ? g.muR : g.muG
        if (p.a1 !== 'roll') add('phys-rol-haft-gleit', g.muH * mg)
        add('phys-rb-mu-vergessen', mg)
        add('phys-grav-masse-gewicht', mu * g.m)
        slip(right)
        break
      }
      case 'losreissen':
        add('phys-rol-gleit-statt-haft', g.muG * mg)
        add('phys-rb-mu-vergessen', mg)
        add('phys-grav-masse-gewicht', g.muH * g.m)
        slip(right)
        break
      case 'messen': {
        const [Fr, Fo] = p.a1 === 'haft' ? [g.F1, g.F2] : [g.F2, g.F1]
        add('phys-rb-haft-gleit-vertauscht', Fo / mg)
        add('phys-grav-masse-gewicht', Fr / g.m)
        add('phys-rb-mu-kehrwert', mg / Fr)
        slip(right, true)
        break
      }
      case 'zugkraft':
        if (p.a1 === 'haftet') {
          add('phys-rol-haft-maximal', g.muH * mg)
          add('phys-rol-gleit-statt-haft', g.muG * mg)
          add('phys-grav-masse-gewicht', g.muH * g.m)
        } else {
          add('phys-rol-haft-gleich-last', g.F)
          add('phys-rol-haft-gleit', g.muH * mg)
          add('phys-grav-masse-gewicht', g.muG * g.m)
          slip(right)
        }
        break
      case 'beschleunigen': {
        const FR = g.muG * mg
        add('phys-rol-reibung-vergessen', g.F / g.m)
        add('phys-rol-reibung-plus', (g.F + FR) / g.m)
        add('phys-rb-masse-nicht-geteilt', g.F - FR)
        add('phys-rol-haft-gleit', (g.F - g.muH * mg) / g.m)
        break
      }
      case 'ausgleiten': {
        const vs = p.a1 === 's' ? (a: number, v = g.v0) => (v * v) / (2 * a) : (a: number, v = g.v0) => v / a
        const a = g.muG * G_EARTH
        if (p.a1 === 's') add('phys-bew-halb-vergessen', (g.v0 * g.v0) / a)
        add('phys-bew-nicht-umgerechnet', vs(a, g.v0 * 3.6))
        add('phys-rb-masse-nicht-geteilt', vs(g.muG * mg))
        add('phys-rb-mu-vergessen', vs(G_EARTH))
        add('phys-rb-g-vergessen', vs(g.muG))
        break
      }
      case 'rollwagen': {
        const FN = (g.mW + g.m) * G_EARTH
        add('phys-rb-masse-vergessen', g.muR * g.m * G_EARTH)
        add('phys-rb-masse-vergessen', g.muR * g.mW * G_EARTH)
        add('phys-grav-masse-gewicht', g.muR * (g.mW + g.m))
        add('phys-rb-mu-vergessen', FN)
        slip(right)
        break
      }
      case 'ruck':
        add('phys-rol-reibung-vergessen', g.muH * G_EARTH)
        add('phys-rol-reibung-plus', (g.muH + g.muG) * G_EARTH)
        add('phys-rb-masse-nicht-geteilt', (g.muH - g.muG) * mg)
        break
      case 'diagramm': {
        const { F1, F2 } = measuredOf(calc)
        if (p.a1 === 'a') {
          add('phys-rol-reibung-vergessen', F1 / g.m)
          add('phys-rol-reibung-plus', (F1 + F2) / g.m)
          add('phys-rb-masse-nicht-geteilt', F1 - F2)
        } else {
          const [Fr, Fo] = p.a1 === 'haft' ? [F1, F2] : [F2, F1]
          add('phys-rb-haft-gleit-vertauscht', Fo / mg)
          add('phys-grav-masse-gewicht', Fr / g.m)
          add('phys-rb-mu-kehrwert', mg / Fr)
        }
        slip(right, true)
        break
      }
      case 'abs': {
        const k = (g.v0 * g.v0) / (2 * G_EARTH)
        add('phys-rb-kehrwert-differenz', k / (g.muH - g.muG))
        add('phys-bew-halb-vergessen', 2 * right)
        add('phys-bew-quadrat-vergessen', (g.v0 / (2 * G_EARTH)) * (1 / g.muG - 1 / g.muH))
        add('phys-bew-nicht-umgerechnet', right * 3.6 * 3.6)
        break
      }
    }
  else {
    const push = p.a1 === 'drueck'
    const k = push ? 1 : -1
    const normals = (F: number): [string, number][] => [
      ['phys-rb-normal-fest', mg],
      ['phys-rb-quer-vorzeichen', mg - k * F * sin(g.beta)],
      ['phys-zer-sin-cos', mg + k * F * cos(g.beta)],
    ]
    switch (p.variant) {
      case 'normal':
        for (const [r, v] of normals(g.F)) add(r, v)
        break
      case 'reibung':
        for (const [r, v] of normals(g.F)) add(r, g.muG * v)
        break
      case 'beschleunigen': {
        const FN = slantFN(p, g.F)
        const Fx = g.F * cos(g.beta)
        const FR = g.muG * FN
        add('phys-zer-ganze-kraft', (g.F - FR) / g.m)
        add('phys-rol-reibung-vergessen', Fx / g.m)
        add('phys-rol-reibung-plus', (Fx + FR) / g.m)
        for (const [r, v] of normals(g.F)) add(r, (Fx - g.muG * v) / g.m)
        add('phys-rol-haft-gleit', (Fx - g.muH * FN) / g.m)
        break
      }
      case 'los': {
        const FN = slantFN(p, g.F)
        if (p.a2 === 'haftet') {
          add('phys-zer-ganze-kraft', g.F)
          add('phys-rol-haft-maximal', g.muH * FN)
          add('phys-rol-gleit-statt-haft', g.muG * FN)
        } else {
          add('phys-rol-haft-gleich-last', g.F * cos(g.beta))
          add('phys-rol-haft-gleit', g.muH * FN)
          add('phys-rb-normal-fest', g.muG * mg)
        }
        break
      }
      case 'gleichfoermig': {
        const s = push ? -1 : 1
        add('phys-rb-normal-fest', (g.muG * mg) / cos(g.beta))
        add('phys-rb-quer-vorzeichen', (g.muG * mg) / (cos(g.beta) - s * g.muG * sin(g.beta)))
        add('phys-zer-sin-cos', (g.muG * mg) / (sin(g.beta) + s * g.muG * cos(g.beta)))
        break
      }
      case 'winkel': {
        const mu = g.muG
        const angles: [string, number][] = [
          ['phys-rb-winkel-kehrwert', Math.atan(1 / mu) / RAD],
          ['phys-rb-winkel-45', 45],
          ['phys-rb-winkel-sin', Math.asin(mu) / RAD],
        ]
        const best = Math.atan(mu) / RAD
        if (p.a1 === 'winkel') {
          for (const [r, v] of angles) add(r, v)
          add('phys-zer-bogenmass', Math.atan(mu))
        } else {
          for (const [r, b] of angles) add(r, (mu * mg) / (cos(b) + mu * sin(b)))
          add('phys-rb-normal-fest', (mu * mg) / cos(best))
          add('phys-rb-quer-vorzeichen', (mu * mg) / (cos(best) - mu * sin(best)))
        }
        break
      }
    }
  }
  return out
}

describe('Reibung: Gegenprobe aus dem Text', () => {
  it.each(LEVELS)('Stufe %i: Ergebnis aus den Angaben mit eigener Rechnung', (level) => {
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

  it('Katalogbeispiele: jeder falsche Wert im letzten Schritt hat den Wert seines Fehlers (eigene Formeln)', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of all(level, 150)) {
        const want = wrongValues(calc)
        for (const c of lastOf(calc).choices) {
          if (c.correct) continue
          const got = valueOfChoice(c.content)!
          const options = want[c.errorRuleId!] ?? []
          expect(
            options.some((v) => Math.abs(got - v) <= 0.006 * Math.abs(v) + 0.006),
            `${calc.form} ${c.errorRuleId}: ${got}, erwartet ${options.map((v) => v.toPrecision(4)).join(' oder ')}`,
          ).toBe(true)
          checked++
        }
      }
    expect(checked).toBeGreaterThan(800)
  })

  it('Zwischenschritte: Normalkraft, größte Haftreibung, Gleitreibung, Verzögerung, Ablesen und Winkel mit eigener Rechnung', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of all(level, 150)) {
        const p = parsed(calc)
        const g = p.g
        const mg = g.m * G_EARTH
        const check = (id: string, want: number) => {
          const s = calc.task.steps.find((x) => x.id === id)
          if (!s || s === lastOf(calc)) return
          const got = resultOf(s.established as string)
          expect(Math.abs(got - want) / want, `${calc.form} ${id}: ${got} statt ${want}`).toBeLessThan(0.006)
          checked++
        }
        if (p.kind === 'rb') {
          if (p.variant === 'zugkraft') check('haftmax', g.muH * mg)
          if (p.variant === 'beschleunigen') check('reibung', g.muG * mg)
          if (p.variant === 'ausgleiten') check('a', g.muG * G_EARTH)
          if (p.variant === 'rollwagen') check('normal', (g.mW + g.m) * G_EARTH)
          if (p.variant === 'diagramm') {
            const { F1, F2 } = measuredOf(calc)
            check('ablesen', p.a1 === 'gleit' ? F2 : F1)
            check('ablesen-2', F2)
          }
        } else {
          if (p.variant === 'beschleunigen' || p.variant === 'los') check('normal', slantFN(p, g.F))
          if (p.variant === 'beschleunigen') check('reibung', g.muG * slantFN(p, g.F))
          if (p.variant === 'winkel') check('winkel', Math.atan(g.muG) / RAD)
        }
      }
    expect(checked).toBeGreaterThan(200)
  })

  it('Haften oder Gleiten: Entscheidung passt zum Vergleich mit μ_H F_N, „rutscht los“ im Text nur, wenn der Zug reicht', () => {
    let checked = 0
    for (const level of [2, 3] as const)
      for (const calc of all(level, 200)) {
        const p = parsed(calc)
        const g = p.g
        const decision = calc.task.steps.find((s) => s.id === 'entscheidung')
        if (decision) {
          const moves = p.kind === 'rb' ? p.a1 === 'gleitet' : p.a2 === 'gleitet'
          const FN = p.kind === 'rb' ? g.m * G_EARTH : slantFN(p, g.F)
          const Fx = p.kind === 'rb' ? g.F : g.F * cos(g.beta)
          expect(Fx > g.muH * FN, calc.form).toBe(moves)
          const right = decision.choices.find((c) => c.correct)!.content
          expect(right.startsWith(moves ? 'Ja' : 'Nein'), calc.form).toBe(true)
          // zwei „Ja“ und zwei „Nein“, wo es vier Antworten gibt
          if (decision.choices.length === 4) expect(decision.choices.filter((c) => c.content.startsWith('Ja')).length, calc.form).toBe(2)
          checked++
        }
        if (calc.task.note!.includes('rutscht los.')) {
          const FN = p.kind === 'rb' ? g.m * G_EARTH : slantFN(p, g.F)
          const Fx = p.kind === 'rb' ? g.F : g.F * cos(g.beta)
          expect(Fx, calc.form).toBeGreaterThan(1.1 * g.muH * FN)
        }
      }
    expect(checked).toBeGreaterThan(80)
  })
})

// ---------------------------------------------------------------- Formeln zum Auswählen

// Formel einer Antwort lesbar machen: \mu_\mathrm{H} → u_{H}, F_\mathrm{RH,max} → F_{Rmax}, \Delta s → D, \left( → (
const cleanTex = (tex: string) =>
  tex
    .replace(/F_\\mathrm\{RH,max\}/g, 'F_{Rmax}')
    .replace(/\\mu_\\mathrm\{([A-Z])\}/g, 'u_{$1}')
    .replace(/_\\mathrm\{([A-Za-z]+)\}/g, '_{$1}')
    .replace(/\\Delta s/g, 'D')
    .replace(/\\left\(/g, '(')
    .replace(/\\right\)/g, ')')
    .replace(/\\,/g, ' ')

// alle Größen der Aufgabe mit ihren wahren Werten (eigene Rechnung), Winkel im Bogenmaß für den Formel-Leser
function truthEnv(calc: Calc): Record<string, number> {
  const p = parsed(calc)
  const g = p.g
  const mg = g.m * G_EARTH
  const env: Record<string, number> = { g: G_EARTH, m: g.m }
  for (const [key, name] of [['muH', 'u_H'], ['muG', 'u_G'], ['muR', 'u_R'], ['F1', 'F_1'], ['F2', 'F_2'], ['v0', 'v_0'], ['F', 'F']] as const) if (g[key] !== undefined) env[name] = g[key]
  if (g.beta !== undefined) env['\\beta'] = g.beta * RAD
  const value = expected(calc)
  if (p.kind === 'rb')
    switch (p.variant) {
      case 'gleiten':
      case 'losreissen':
        env.F = value
        break
      case 'messen':
        env[p.a1 === 'haft' ? 'u_H' : 'u_G'] = value
        break
      case 'beschleunigen':
        env['F_{RG}'] = g.muG * mg
        env.a = value
        break
      case 'ruck':
        env.a = value
        break
      case 'diagramm': {
        const { F1, F2 } = measuredOf(calc)
        env['F_{Rmax}'] = F1
        env['F_{RG}'] = F2
        env.a = (F1 - F2) / g.m
        break
      }
      case 'abs':
        env.D = value
        break
    }
  else {
    if (p.variant === 'normal') env['F_N'] = value
    if (p.variant === 'reibung') env['F_{RG}'] = value
    if (p.variant === 'gleichfoermig') env.F = value
    if (p.variant === 'winkel') {
      env['\\beta'] = Math.atan(g.muG)
      env.F = (g.muG * mg) / Math.sqrt(1 + g.muG * g.muG)
    }
  }
  return env
}

const FORMULA_STEPS = new Set(['formel', 'allgemein', 'ansatz', 'bedingung'])
const VALUE_STEPS = new Set(['einsetzen', 'mu', 'winkel', 'kraft', 'a', 's', 't', 'reibung', 'normal', 'haftmax'])

function sides(tex: string, env: Record<string, number>): [number, number] {
  const parsedEq = parseLatexEquation(cleanTex(tex))
  if (!parsedEq.ok || !parsedEq.lhs || !parsedEq.rhs) throw new Error(`Formel nicht lesbar: ${tex}`)
  return [evaluate(parsedEq.lhs, env), evaluate(parsedEq.rhs, env)]
}

// Wert, den eine Formel für die Größe links liefert (Winkel in Grad über die Umkehrfunktion)
function impliedValue(tex: string, env: Record<string, number>): number | null {
  const [lhs, rhs] = cleanTex(tex).split(' = ')
  const parsedEq = parseLatexEquation(`y = ${rhs}`)
  if (!parsedEq.ok || !parsedEq.rhs) return null
  const r = evaluate(parsedEq.rhs, env)
  if (lhs === '\\sin\\beta') return Math.asin(r) / RAD
  if (lhs === '\\tan\\beta') return Math.atan(r) / RAD
  return /^[A-Za-z](_\{?[A-Za-z0-9]+\}?)?$/.test(lhs) ? r : null
}

// Werte der typischen Fehler in Zwischenschritten mit Zahlen (eigene Formeln)
function stepWrongValues(calc: Calc, id: string): Record<string, number[]> | null {
  const p = parsed(calc)
  const g = p.g
  const mg = g.m * G_EARTH
  const out: Record<string, number[]> = {}
  const add = (rule: string, v: number) => (out[rule] ??= []).push(v)
  const unit = massUnitOf(calc)
  const slip = (v: number) => unit !== 'kg' && add('phys-kb-masse-nicht-kg', unit === 'g' ? v * 1000 : v / 1000)
  const k = p.a1 === 'drueck' ? 1 : -1
  const normals = () => {
    add('phys-rb-normal-fest', mg)
    add('phys-rb-quer-vorzeichen', mg - k * g.F * sin(g.beta))
    add('phys-zer-sin-cos', mg + k * g.F * cos(g.beta))
  }
  if (p.kind === 'rb') {
    if (p.variant === 'zugkraft' && id === 'haftmax') {
      add('phys-rol-gleit-statt-haft', g.muG * mg)
      add('phys-grav-masse-gewicht', g.muH * g.m)
      slip(g.muH * mg)
      return out
    }
    if (p.variant === 'beschleunigen' && id === 'reibung') {
      add('phys-rol-haft-gleit', g.muH * mg)
      add('phys-grav-masse-gewicht', g.muG * g.m)
      slip(g.muG * mg)
      return out
    }
    if (p.variant === 'ausgleiten' && id === 'a') {
      add('phys-rb-masse-nicht-geteilt', g.muG * mg)
      add('phys-rb-mu-vergessen', G_EARTH)
      add('phys-rb-g-vergessen', g.muG)
      return out
    }
    if (p.variant === 'rollwagen' && id === 'normal') {
      add('phys-rb-masse-vergessen', g.m * G_EARTH)
      add('phys-rb-masse-vergessen', g.mW * G_EARTH)
      add('phys-grav-masse-gewicht', g.m + g.mW)
      slip((g.m + g.mW) * G_EARTH)
      return out
    }
    if (p.variant === 'diagramm' && (id === 'ablesen' || id === 'ablesen-2')) {
      const { F1, F2, xMax } = measuredOf(calc)
      add('phys-rb-haft-gleit-vertauscht', F1)
      add('phys-rb-haft-gleit-vertauscht', F2)
      add('phys-rb-zugkraft-abgelesen', xMax)
      return out
    }
    return null
  }
  if ((p.variant === 'beschleunigen' || p.variant === 'los') && id === 'normal') {
    normals()
    return out
  }
  if (p.variant === 'beschleunigen' && id === 'reibung') {
    add('phys-rb-normal-fest', g.muG * mg)
    add('phys-rb-quer-vorzeichen', g.muG * (mg - k * g.F * sin(g.beta)))
    add('phys-zer-sin-cos', g.muG * (mg + k * g.F * cos(g.beta)))
    add('phys-rol-haft-gleit', g.muH * slantFN(p, g.F))
    return out
  }
  return null
}

describe('Reibung: Zwischenschritte, Vergleiche, glaubhafte Situationen, Erklärungen', () => {
  it('Zwischenschritte: jeder falsche Wert hat den Wert seines Fehlers (eigene Formeln)', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of all(level, 150))
        for (const step of calc.task.steps) {
          if (step === lastOf(calc)) continue
          const want = stepWrongValues(calc, step.id)
          if (!want) continue
          for (const c of step.choices) {
            if (c.correct) continue
            const got = valueOfChoice(c.content)!
            const options = want[c.errorRuleId!] ?? []
            expect(options.some((v) => Math.abs(got - v) <= 0.006 * Math.abs(v) + 0.006), `${calc.form} ${step.id} ${c.errorRuleId}: ${got}, erwartet ${options.map((v) => v.toPrecision(4)).join(' oder ')}`).toBe(true)
            checked++
          }
        }
    expect(checked).toBeGreaterThan(300)
  })

  it('Vergleiche in Antworten stimmen: „… ist kleiner/größer als …“ gilt mit den Zahlen, auch in falschen Antworten', () => {
    let checked = 0
    const lastValue = (tex: string) => amountOf(tex.split(' = ').at(-1)!)!
    for (const level of [2, 3] as const)
      for (const calc of all(level, 250))
        for (const step of calc.task.steps)
          for (const c of step.choices) {
            const m = /\$([^$]+)\$ ist (kleiner|größer) als (?:die Gewichtskraft )?\$([^$]+)\$/.exec(c.content)
            if (!m) continue
            const [a, b] = [lastValue(m[1]), lastValue(m[3])]
            expect(m[2] === 'kleiner' ? a < b : a > b, `${calc.form} ${step.id}: ${c.content}`).toBe(true)
            checked++
          }
    expect(checked).toBeGreaterThan(300)
  })

  it('„gleitet“ im Text nur, wenn die Kraft längs des Bodens mindestens die Gleitreibung erreicht', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of calcs(level, 200, 'schraeg')) {
        const p = parsed(calc)
        if (!/gleitet über/.test(calc.task.note!) || p.g.F === undefined) continue
        // das Bild zeigt beim Gleiten immer die Gleitreibung, die Kraft längs des Bodens reicht mindestens für gleichförmiges Gleiten
        const res = calc.task.resultForces!
        const fr = res.arrows.find((a) => a.id === 'fr')
        expect(fr, calc.form).toBeDefined()
        if (p.g.muG !== undefined) expect(p.g.F * cos(p.g.beta), calc.form).toBeGreaterThanOrEqual(p.g.muG * slantFN(p, p.g.F) * 0.999)
        checked++
      }
    expect(checked).toBeGreaterThan(100)
  })

  it('„Warum ist das falsch?“ verrät nicht die richtige Antwort des Schritts', () => {
    const plain = (t: string) => t.replace(/\$/g, '').replace(/\\,|\s/g, '')
    for (const level of LEVELS)
      for (const calc of all(level, 150))
        for (const step of calc.task.steps) {
          const right = step.choices.find((c) => c.correct)!.content
          if (!right.startsWith('$') || !right.endsWith('$') || /\d/.test(right)) continue
          const whole = plain(right)
          const rhs = whole.split('=').slice(1).join('=')
          for (const c of step.choices) {
            if (c.correct) continue
            const why = plain(`${c.whyWrong!.detailed} ${c.whyWrong!.short}`)
            expect(why.includes(whole), `${calc.form} ${step.id} ${c.errorRuleId}: nennt ${right}`).toBe(false)
            if (rhs.length >= 6) expect(why.includes(rhs), `${calc.form} ${step.id} ${c.errorRuleId}: nennt ${rhs}`).toBe(false)
          }
        }
  })
})

describe('Reibung: Formeln und Folgefehler mit dem Formel-Leser nachgerechnet', () => {
  it('die richtige Formel stimmt mit den wahren Werten, keine falsche; falsche Formeln geben die Werte im nächsten Zahlenschritt', () => {
    let right = 0
    let carried = 0
    for (const level of LEVELS)
      for (const calc of all(level, 120)) {
        const env = truthEnv(calc)
        calc.task.steps.forEach((step, i) => {
          if (!FORMULA_STEPS.has(step.id) || step.choices.some((c) => !c.content.startsWith('$'))) return
          const next = calc.task.steps.slice(i + 1).find((s) => VALUE_STEPS.has(s.id))
          for (const c of step.choices) {
            const tex = c.content.replace(/^\$|\$$/g, '')
            if (tex.includes('^\\circ')) continue
            const [l, r] = sides(tex, env)
            const scale = Math.max(1, Math.abs(l), Math.abs(r))
            if (c.correct) {
              expect(Math.abs(l - r), `${calc.form} ${step.id}: ${tex}`).toBeLessThan(1e-6 * scale)
              right++
              continue
            }
            expect(Math.abs(l - r), `${calc.form} ${step.id}: falsch und doch gleich: ${tex}`).toBeGreaterThan(0.004 * Math.max(Math.abs(l), Math.abs(r)))
            const v = impliedValue(tex, env)
            const later = next?.choices.filter((x) => x.errorRuleId === c.errorRuleId) ?? []
            if (v === null || !Number.isFinite(v) || later.length === 0 || step.id === 'ansatz') continue
            const values = later.map((x) => valueOfChoice(x.content)!)
            expect(
              values.some((x) => Math.abs(x - v) <= 0.006 * Math.abs(v) + 0.006),
              `${calc.form} ${step.id} → ${next!.id} ${c.errorRuleId}: ${values.join(', ')} statt ${v}`,
            ).toBe(true)
            carried++
          }
        })
      }
    expect(right).toBeGreaterThan(400)
    expect(carried).toBeGreaterThan(250)
  })
})

// ---------------------------------------------------------------- Bild

type Box = { at: Pt; half: Pt; what: string }
function labelBoxes(fig: ForceFigure): Box[] {
  const out: Box[] = fig.arrows.filter((a) => !a.hidden && a.length > 0).map((a) => ({ at: a.label, half: labelHalf(a.tex), what: a.id }))
  for (const p of fig.props) {
    if (p.kind === 'arc') out.push({ at: arcLabel(p), half: labelHalf(p.tex), what: 'Winkel' })
    if (p.kind === 'motion') out.push({ at: p.label, half: { x: 6, y: 8 }, what: `Pfeil ${p.tex}` })
  }
  return out
}
const inView = (view: ForceFigure['view'], q: Pt) => q.x >= view.x - 0.5 && q.x <= view.x + view.w + 0.5 && q.y >= view.y - 0.5 && q.y <= view.y + view.h + 0.5
const arrowOf = (fig: ForceFigure, id: string) => fig.arrows.find((a) => a.id === id)
// eigene Länge eines Pfeils: F_G ist 64 Bildpunkte lang, die anderen im Verhältnis, mindestens MIN_PULL_ARROW
const lengthFor = (size: number, FG: number) => Math.max(MIN_PULL_ARROW, (64 * size) / FG)

describe('Reibung: Bild „Reibungskraft gegen Zugkraft“', () => {
  it('in den Schritten nur das Gegebene: kein Regler, keine Normalkraft, keine Reibung; die Kraft nur, wenn sie im Text steht', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 80)) {
        const g = parsed(calc).g
        for (const s of calc.task.steps) {
          if (!s.forces) continue
          expect(s.forces.pull, calc.form).toBeUndefined()
          for (const a of s.forces.arrows) expect(['fg', 'f'], `${calc.form} ${a.id}`).toContain(a.id)
          if (arrowOf(s.forces, 'f')) expect(g.F, calc.form).toBeDefined()
        }
      }
  })

  it('Ergebnis: Längen im Verhältnis der Beträge, Reibung gegen die Bewegung, Kraft in ihrer Richtung', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of all(level, 100)) {
        const res = calc.task.resultForces!
        const fig = res.pull ? pullAt(res.pull, res.pull.F) : res
        const fg = arrowOf(fig, 'fg')!
        expect(fg.angle, calc.form).toBe(270)
        const fr = arrowOf(fig, 'fr')
        if (fr) expect(fr.angle, calc.form).toBe(180)
        const fn = arrowOf(fig, 'fn')
        if (fn) expect(fn.angle, calc.form).toBe(90)
        if (!res.pull) continue
        const spec = res.pull.spec
        const f = pullForces(spec, res.pull.F)
        expect(fn!.length, calc.form).toBeCloseTo(lengthFor(f.FN, f.FG), 6)
        expect(fr!.length, calc.form).toBeCloseTo(lengthFor(f.friction, f.FG), 6)
        const pull = arrowOf(fig, 'f')!
        expect(pull.length, calc.form).toBeCloseTo(lengthFor(res.pull.F, f.FG), 6)
        expect(pull.angle, calc.form).toBe(spec.beta)
        checked++
      }
    expect(checked).toBeGreaterThan(150)
  })

  it('Regler: startet bei der Kraft der Aufgabe; bis μ_H F_N haftet der Körper (Reibung = Zug längs des Bodens), darüber gleitet er', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of all(level, 100)) {
        const pull = calc.task.resultForces?.pull
        if (!pull) continue
        const p = parsed(calc)
        if (p.g.F !== undefined && p.variant !== 'gleiten') expect(Math.abs(pull.F - p.g.F) / p.g.F, calc.form).toBeLessThan(1e-9)
        const want = p.variant === 'zugkraft' ? p.a1 : p.variant === 'los' ? p.a2 : p.variant === 'beschleunigen' || p.variant === 'ruck' || (p.variant === 'diagramm' && p.a1 === 'a') ? 'gleitet' : 'haftet'
        expect(pullReadout(pull, pull.F).state, calc.form).toBe(want)
        if (p.variant === 'ruck' || (p.variant === 'diagramm' && p.a1 === 'a')) expect(pullForces(pull.spec, pull.F).a, calc.form).toBeCloseTo(expected(calc), 4)
        const spec = pull.spec
        const Fs = (spec.muH * spec.m * G_EARTH) / (cos(spec.beta) + spec.muH * sin(spec.beta))
        expect(breakForce(spec), calc.form).toBeCloseTo(Fs, 6)
        expect(pull.max, calc.form).toBeGreaterThan(1.3 * Fs)
        for (const share of [0.3, 0.7, 0.95, 1.05, 1.4]) {
          const F = Fs * share
          if (F > pull.max) continue
          const f = pullForces(spec, F)
          const FN = spec.m * G_EARTH - F * sin(spec.beta)
          expect(f.FN, calc.form).toBeCloseTo(FN, 6)
          if (share < 1) {
            expect(f.state, calc.form).toBe('haftet')
            expect(f.friction, calc.form).toBeCloseTo(F * cos(spec.beta), 6)
          } else {
            expect(f.state, calc.form).toBe('gleitet')
            expect(f.friction, calc.form).toBeCloseTo(spec.muG * FN, 6)
            expect(f.a, calc.form).toBeCloseTo((F * cos(spec.beta) - spec.muG * FN) / spec.m, 6)
          }
          for (const line of pullReadout(pull, F).lines) expect(latexProblem(line, { checkUgly: false }), line).toBeNull()
        }
        checked++
      }
    expect(checked).toBeGreaterThan(100)
  })

  it('Diagramm: steigt bis zum Höchstwert der Haftreibung, springt auf die Gleitreibung, Punkt auf der Kurve', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of all(level, 60)) {
        const pull = calc.task.resultForces?.pull
        if (!pull) continue
        const k = pull.spec.kN ? 1000 : 1
        const Fs = breakForce(pull.spec)
        const chart = pullChart(pull, pull.F)
        const top = chart.points.find((pt) => pt.label)!
        expect(top.at[0] * k, calc.form).toBeCloseTo(Fs, 3)
        expect(top.at[1] * k, calc.form).toBeCloseTo(Fs * cos(pull.spec.beta), 3)
        const low = chart.points.find((pt) => pt.hollow)!
        expect(low.at[1] * k, calc.form).toBeCloseTo(pull.spec.muG * (pull.spec.m * G_EARTH - Fs * sin(pull.spec.beta)), 3)
        expect(low.at[1], calc.form).toBeLessThan(top.at[1])
        const here = chart.points.at(-1)!
        expect(here.at[0] * k, calc.form).toBeCloseTo(pull.F, 3)
        expect(here.at[1] * k, calc.form).toBeCloseTo(pullForces(pull.spec, pull.F).friction, 3)
        expect(chart.views[0].x1, calc.form).toBeGreaterThan(pull.max / k)
        checked++
      }
    expect(checked).toBeGreaterThan(50)
  })

  it('Messung im Diagramm: die abzulesenden Werte liegen auf dem Gitter, das Diagramm hat keinen Punkt für den Regler', () => {
    let checked = 0
    for (const calc of calcs(3, 200, 'reibungskraft')) {
      if (!calc.form.startsWith('rb:3:diagramm')) continue
      const graph = calc.task.graph!
      const ys = graph.ticks!.y.map((t) => t.at)
      const { F1, F2 } = measuredOf(calc)
      const k = graph.axisNames!.x.includes('kN') ? 1000 : 1
      for (const v of [F1, F2]) expect(ys.some((y) => Math.abs(y * k - v) < 1e-6 * v), `${calc.form}: ${v}`).toBe(true)
      expect(graph.points.length, calc.form).toBe(2)
      checked++
    }
    expect(checked).toBeGreaterThan(20)
  })

  it('fester Ausschnitt: bei jeder Kraft des Reglers liegen Pfeile und Namen im Bild', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 40)) {
        const pull = calc.task.resultForces?.pull
        if (!pull) continue
        const view = pullView(pull)
        expect(calc.task.resultForces!.view, calc.form).toEqual(view)
        for (let i = 0; i <= 10; i++) {
          const fig = pullAt(pull, (pull.max * i) / 10)
          for (const a of fig.arrows) {
            const half = labelHalf(a.tex)
            for (const q of [a.from, tipOf(a), { x: a.label.x - half.x, y: a.label.y - half.y }, { x: a.label.x + half.x, y: a.label.y + half.y }]) expect(inView(view, q), `${calc.form} ${a.id} bei ${i}/10`).toBe(true)
          }
        }
      }
  })

  it('Namen überdecken sich nicht (Schritte und Ergebnis bei der Kraft der Aufgabe)', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 60)) {
        const res = calc.task.resultForces!
        const figs = [res.pull ? pullAt(res.pull, res.pull.F) : res, ...calc.task.steps.flatMap((s) => (s.forces ? [s.forces] : []))]
        for (const fig of figs) {
          const boxes = labelBoxes(fig)
          for (let i = 0; i < boxes.length; i++)
            for (let j = i + 1; j < boxes.length; j++) {
              const a = boxes[i]
              const b = boxes[j]
              const apart = Math.abs(a.at.x - b.at.x) >= a.half.x + b.half.x - 1 || Math.abs(a.at.y - b.at.y) >= a.half.y + b.half.y - 1
              expect(apart, `${calc.form}: ${a.what} und ${b.what}`).toBe(true)
            }
        }
      }
  })
})

// ---------------------------------------------------------------- Fehler, Karten, gezielt üben

describe('Reibung: Fehler, Karten, gezielt üben', () => {
  it('jeder Fehler kommt vor, steht auf einer Karte der Tätigkeit und im Katalog der Tätigkeit', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const kind of KINDS) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const r of seen) expect(ERRORS, `${r} fehlt in errors`).toContain(r)
    for (const id of ERRORS) {
      expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte`).toBe(true)
      expect(findError(id), id).toBeDefined()
      expect(id.startsWith('phys-rb-') || BORROWED.includes(id), `${id} gehört nicht zu „Reibung“`).toBe(true)
    }
    expect(OWN.length).toBe(15)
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
          expect(task.note!, calc.form).not.toMatch(/ {2}|\( |\$\$|\.\.|undefined/)
          for (const text of [task.note!, task.resultLatex!, ...task.steps.flatMap((st) => [st.question, ...st.choices.map((ch) => ch.content)])]) expect(text, calc.form).not.toMatch(/(^|[^\\])(mathrm|text|frac|beta|mu|sin|cos|tan)\{/)
          if (task.resultNote) expectRenderable(task.resultNote, calc.form)
          if (task.resultForces?.pull) expectRenderable(task.resultForces.pull.caption, calc.form)
          if (task.graph) expectRenderable(task.graph.caption, calc.form)
          expect(latexProblem(task.resultLatex!, { checkUgly: false }), calc.form).toBeNull()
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
      for (const g of REIBUNG_GENERATORS) {
        const seen = new Set<string>()
        for (const calc of calcs(level, 300, g.kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
        for (const r of LEVEL_RULES[g.kind][level]) expect(seen.has(r), `${g.kind} Stufe ${level}: ${r} kommt nicht vor`).toBe(true)
        for (const r of seen) expect(LEVEL_RULES[g.kind][level], `${g.kind} Stufe ${level}: ${r} fehlt in der Liste`).toContain(r)
      }
  })

  it('gezielt üben: zu jedem Fehler eine Aufgabe, in der er sicher als Antwort steht, in jeder Stufe seiner Liste', () => {
    for (const rule of ERRORS) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`rb-fokus:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(ruleIdsOf(calc.task.steps), rule).toContain(rule)
    }
    for (const g of REIBUNG_GENERATORS)
      for (const level of LEVELS)
        for (const rule of LEVEL_RULES[g.kind][level])
          for (let i = 0; i < 8; i++) {
            const calc = g.generate(level, createRng(`rb-fokus:${g.kind}:${level}:${rule}:${i}`), { level, seed: 0 }, rule)
            expect(calc, `${g.kind} ${level} ${rule}`).not.toBeNull()
            expect(ruleIdsOf(calc!.task.steps), `${g.kind} ${level} ${rule}`).toContain(rule)
          }
  })

  it('Karten: Beispiele lassen sich bauen, gehören zur Karte und zeigen ein Bild', () => {
    for (const id of ['phys-reibungsarten', 'phys-reibung-zugkraft', 'phys-reibung-bremsen', 'phys-reibung-schraeg']) {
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
        expect(calc.task.resultForces, id).toBeDefined()
      }
    }
  })

  it('frei: alle Aufgaben des Bausteins gibt es frei, mit Zahl (und Einheit, wo es eine gibt)', () => {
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

describe('Reibung: Abwechslung, Katalog, Fragen', () => {
  const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === 'reibung'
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
    expect(course.parts!.find((p) => p.id === 'reibung')!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-reibung')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS)
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set(['reibung']))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe('reibung')
        else expect(physTopic(COURSE)!.bank.questions.find((q) => q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe('reibung')
      }
  })

  it('Fragen: Nummern ab 1121 (Hunderter = Stufe), mindestens vier je Stufe, Texte lesbar, Denkfehler auf Karten mit Erklärung', () => {
    const topic = physTopic(COURSE)!
    const own = topic.bank.questions.filter((q) => q.part === 'reibung')
    expect(own.length).toBe(13)
    expect(new Set(topic.bank.questions.map((q) => q.no)).size).toBe(topic.bank.questions.length)
    for (const q of own) {
      expect(q.no % 100, q.id).toBeGreaterThan(20)
      expect(q.no % 100, q.id).toBeLessThanOrEqual(30)
      expect(Math.floor(q.no / 100) % 10, q.id).toBe(q.level)
      expectRenderable(q.prompt, q.id)
      expectRenderable(q.explanation.detailed, q.id)
      if (q.kind === 'single') for (const o of [q.correct, ...q.wrong]) expectRenderable(o.text, q.id)
      if (q.kind === 'multi') for (const o of [...q.correct, ...q.wrong]) expect(o.text.trim().endsWith('.'), o.text).toBe(true)
      if (q.kind === 'single' || q.kind === 'multi') for (const w of q.wrong) expect(w.why, `${q.id} ${w.id}`).toBeDefined()
    }
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(4)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    // ohne die beiden aus 3a-1 (Reibung gegen die Fahrt, Reibung am Seil)
    const mis = topic.misconceptions.filter((m) => m.id.startsWith('phys-mis-reibung-') && !['phys-mis-reibung-gegen-fahrt', 'phys-mis-reibung-seil'].includes(m.id)).map((m) => m.id)
    expect(mis.length).toBe(21)
    for (const id of mis) {
      expect(onCards.has(id), id).toBe(true)
      expect(topic.misconceptions.find((m) => m.id === id)?.why.detailed, id).toBeTruthy()
      expect(own.some((q) => (q.kind === 'single' || q.kind === 'multi') && q.wrong.some((w) => w.misconception === id)), `${id} kommt in keiner Frage vor`).toBe(true)
    }
  })
})

