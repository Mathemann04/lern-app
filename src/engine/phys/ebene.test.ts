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
import { type ForceFigure, type ForceTilt, type Pt, type SceneProp, labelHalf, playFrame, propPoints, spanGeometry, tipOf } from './forces.ts'
import { EBENE_GENERATORS, HANG_LEVEL_RULES, REIB_LEVEL_RULES } from './generators/ebene.ts'
import { MIN_FORCE, slopeForces, tiltFigure, tiltReadout } from './slope.ts'

// M10 Schritt 3c-1: Baustein „Schiefe Ebene“ der Tätigkeit „Kräfte“. Gegenprobe: Die Angaben werden aus dem Aufgabentext gelesen
// und mit eigenen Formeln nachgerechnet (Zerlegung der Gewichtskraft, Neigung aus Maßen, Grenzwinkel, Gleiten mit Reibung,
// Hinaufziehen, waagerechte Kraft, Hinaufrollen, Messung); jeder falsche Wert im letzten Schritt hat den Wert seines Fehlers (eigene
// Formeln). Dazu das Bild „Schiefe Ebene“ (in den Schritten nur das Gegebene, beim Ergebnis Komponenten, die die Gewichtskraft
// ergeben, Längen im Verhältnis, Haften bis zum Grenzwinkel, fester Ausschnitt), Texte, Fehler auf Karten, gezielt üben, frei,
// Abwechslung und Fragen.

const COURSE = 'phys-kraefte'
const LEVELS: readonly Level[] = [1, 2, 3]
const KINDS = EBENE_GENERATORS.map((g) => g.kind)
const LEVEL_RULES: Readonly<Record<string, Readonly<Record<Level, readonly string[]>>>> = { hangabtrieb: HANG_LEVEL_RULES, rutschen: REIB_LEVEL_RULES }
const G_EARTH = 9.81
const RAD = Math.PI / 180
const sin = (d: number) => Math.sin(d * RAD)
const cos = (d: number) => Math.cos(d * RAD)
const tan = (d: number) => Math.tan(d * RAD)
const BORROWED = [
  'phys-grav-masse-gewicht',
  'phys-kb-masse-nicht-kg',
  'phys-kb-grenzfall',
  'phys-zer-bogenmass',
  'phys-zer-ganze-kraft',
  'phys-bew-halb-vergessen',
  'phys-bew-wurzel-vergessen',
  'phys-bew-quadrat-vergessen',
  'phys-rol-gleit-statt-haft',
  'phys-rol-haft-maximal',
  'phys-rol-haft-gleit',
  'phys-rol-haft-unbegrenzt',
  'phys-rol-haft-gleich-last',
  'phys-rol-reibung-vergessen',
]
const OWN = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-se-'))
const ERRORS = [...new Set(EBENE_GENERATORS.flatMap((g) => g.errors))]

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\^circ\^|\$\{/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((431 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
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
const SI: Readonly<Record<string, number>> = { N: 1, kN: 1000, kg: 1, g: 0.001, t: 1000, m: 1, 'm/s': 1, 'm/s^2': 1, s: 1 }
const num = (text: string) => Number(text.replace('{,}', '.'))

// Wert: „0{,}9\,\mathrm{m}“ in SI, „36{,}9^\circ“ in Grad, „12\,\%“ als Zahl, „0{,}45“ ohne Einheit; null, wenn es keiner ist
function amountOf(text: string): number | null {
  const t = text.trim()
  const unit = /^(-?[\d{},]+)\\,\\mathrm\{([^}]+)\}$/.exec(t)
  if (unit) {
    expect(SI[unit[2]], `Einheit ${unit[2]}`).toBeDefined()
    return num(unit[1]) * SI[unit[2]]
  }
  const deg = /^(-?[\d{},]+)\^\\circ$/.exec(t)
  if (deg) return num(deg[1])
  const pct = /^([\d{},]+)\\,\\%$/.exec(t)
  if (pct) return num(pct[1])
  return /^-?[\d{},]+$/.test(t) ? num(t) : null
}

// Zeichen ohne LaTeX: „\mu_\mathrm{H}“ → „muH“, „\alpha_\mathrm{grenz}“ → „alphagrenz“, „v_0“ → „v0“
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

// Neigung der Aufgabe: gegeben oder aus den Maßen
function angleOf(calc: Calc, g: Record<string, number>): number {
  const [, , variant, kind] = calc.form.split(':')
  if (variant === 'neigung') return kind === 'laenge' ? Math.asin(g.h / g.l) / RAD : kind === 'grund' ? Math.atan(g.h / g.b) / RAD : Math.atan(g.p / 100) / RAD
  if (variant === 'steilste') return Math.asin(g.Fmax / (g.m * G_EARTH)) / RAD
  if (variant === 'grenzwinkel') return kind === 'winkel' ? Math.atan(g.muH) / RAD : g.alphagrenz
  return g.alpha
}

// eigene Lösung je Form
function expected(calc: Calc): number {
  const g = givens(calc.task.note!)
  const [kind, , variant, a1] = calc.form.split(':')
  const al = angleOf(calc, g)
  const FG = g.m * G_EARTH
  if (kind === 'se')
    switch (variant) {
      case 'zerlegen':
        return a1 === 'hang' ? FG * sin(al) : FG * cos(al)
      case 'halten':
        return FG * sin(al)
      case 'neigung':
        return calc.form.endsWith(':hang') ? FG * sin(al) : FG * cos(al)
      case 'steilste':
        return al
      case 'glatt': {
        const a = G_EARTH * sin(al)
        return a1 === 'v' ? Math.sqrt(2 * a * g.l) : Math.sqrt((2 * g.l) / a)
      }
      case 'hinaufziehen': {
        const a = a1 === 'a' ? g.a : (g.v * g.v) / (2 * g.s)
        return g.m * (a + G_EARTH * sin(al))
      }
      case 'waagerecht':
        return a1 === 'f' ? FG * tan(al) : FG / cos(al)
      case 'hinaufrollen':
        return a1 === 's' ? (g.v0 * g.v0) / (2 * G_EARTH * sin(al)) : (g.v0 * g.v0) / (2 * G_EARTH)
    }
  switch (variant) {
    case 'grenzwinkel':
      return a1 === 'winkel' ? al : tan(al)
    case 'haftreibung':
      return FG * sin(al)
    case 'gleiten':
      return G_EARTH * (sin(al) - g.muG * cos(al))
    case 'loslassen':
      return a1 === 'los' ? g.muG * FG * cos(al) : FG * sin(al)
    case 'weg': {
      const a = G_EARTH * (sin(al) - g.muG * cos(al))
      return a1 === 'v' ? Math.sqrt(2 * a * g.l) : Math.sqrt((2 * g.l) / a)
    }
    case 'hinaufziehen': {
      const a = a1 === 'gleich' ? 0 : g.a
      return g.m * (a + G_EARTH * sin(al) + g.muG * G_EARTH * cos(al))
    }
    case 'bergauf':
      return (g.v0 * g.v0) / (2 * G_EARTH * (sin(al) + g.muG * cos(al)))
    case 'messen':
      return tan(al) - (2 * g.l) / (g.t * g.t) / (G_EARTH * cos(al))
  }
  throw new Error(`unbekannte Form ${calc.form}`)
}

// Werte der typischen Fehler im letzten Schritt (eigene Formeln; mehrere, wo ein Fehler auch weitergerechnet vorkommt)
function wrongValues(calc: Calc): Record<string, number[]> {
  const g = givens(calc.task.note!)
  const [kind, , variant, a1, a2] = calc.form.split(':')
  const al = angleOf(calc, g)
  const FG = g.m * G_EARTH
  const out: Record<string, number[]> = {}
  const add = (rule: string, v: number) => (out[rule] ??= []).push(v)
  const unitSlip = (right: number) => {
    add('phys-kb-masse-nicht-kg', right * 1000)
    add('phys-kb-masse-nicht-kg', right / 1000)
  }
  if (kind === 'se')
    switch (variant) {
      case 'zerlegen':
      case 'halten': {
        const hang = variant === 'halten' || a1 === 'hang'
        const f = hang ? sin : cos
        add('phys-se-sin-cos', FG * (hang ? cos(al) : sin(al)))
        add('phys-se-ganze-last', FG)
        add('phys-se-normal-mg', FG)
        add('phys-se-tan', FG * tan(al))
        add('phys-grav-masse-gewicht', g.m * f(al))
        add('phys-zer-bogenmass', FG * (hang ? Math.sin(al) : Math.cos(al)))
        unitSlip(FG * f(al))
        break
      }
      case 'neigung': {
        const hang = a2 === 'hang'
        const comp = (d: number) => FG * (hang ? sin(d) : cos(d))
        const ratio = a1 === 'laenge' ? g.h / g.l : a1 === 'grund' ? g.h / g.b : g.p / 100
        add('phys-se-sin-cos', FG * (hang ? cos(al) : sin(al)))
        add('phys-se-ganze-last', FG)
        add('phys-se-normal-mg', FG)
        add('phys-grav-masse-gewicht', g.m * (hang ? sin(al) : cos(al)))
        // weitergerechnete Winkel
        add('phys-se-mass-sin-tan', comp(a1 === 'laenge' ? Math.atan(ratio) / RAD : Math.asin(ratio) / RAD))
        add('phys-se-mass-seiten', comp(a1 === 'laenge' ? Math.acos(ratio) / RAD : Math.atan(1 / ratio) / RAD))
        if (a1 === 'prozent') add('phys-se-prozent-grad', comp(g.p))
        add('phys-zer-bogenmass', comp(al * RAD))
        unitSlip(comp(al))
        break
      }
      case 'steilste': {
        const r = g.Fmax / FG
        add('phys-se-sin-cos', Math.acos(r) / RAD)
        add('phys-se-tan', Math.atan(r) / RAD)
        add('phys-grav-masse-gewicht', Math.asin(g.Fmax / g.m) / RAD)
        add('phys-zer-bogenmass', al * RAD)
        break
      }
      case 'glatt': {
        const fin = (a: number) => (a1 === 'v' ? Math.sqrt(2 * a * g.l) : Math.sqrt((2 * g.l) / a))
        const a = G_EARTH * sin(al)
        add('phys-bew-halb-vergessen', a1 === 'v' ? Math.sqrt(a * g.l) : Math.sqrt(g.l / a))
        add('phys-bew-wurzel-vergessen', a1 === 'v' ? 2 * a * g.l : (2 * g.l) / a)
        add('phys-se-a-g', fin(G_EARTH))
        add('phys-se-sin-cos', fin(G_EARTH * cos(al)))
        add('phys-se-tan', fin(G_EARTH * tan(al)))
        break
      }
      case 'hinaufziehen': {
        const a = a1 === 'a' ? g.a : (g.v * g.v) / (2 * g.s)
        add('phys-se-hang-vergessen', g.m * a)
        add('phys-se-ganze-last', g.m * (a + G_EARTH))
        add('phys-se-sin-cos', g.m * (a + G_EARTH * cos(al)))
        if (a1 === 'vs') {
          add('phys-bew-halb-vergessen', g.m * ((g.v * g.v) / g.s + G_EARTH * sin(al)))
          add('phys-bew-quadrat-vergessen', g.m * (g.v / (2 * g.s) + G_EARTH * sin(al)))
        }
        unitSlip(g.m * (a + G_EARTH * sin(al)))
        break
      }
      case 'waagerecht': {
        if (a1 === 'f') {
          add('phys-se-waagerecht-laengs', FG * sin(al))
          add('phys-se-sin-cos', FG / tan(al))
          add('phys-se-ganze-last', FG)
          unitSlip(FG * tan(al))
        } else {
          add('phys-se-normal-fest', FG * cos(al))
          add('phys-se-normal-mg', FG)
          add('phys-zer-ganze-kraft', FG * cos(al) + FG * tan(al))
          add('phys-se-waagerecht-laengs', FG * cos(al) + FG * sin(al) * sin(al))
          add('phys-se-sin-cos', 2 * FG * cos(al))
          add('phys-se-ganze-last', FG * cos(al) + FG * sin(al))
          unitSlip(FG / cos(al))
        }
        break
      }
      case 'hinaufrollen': {
        const v2 = g.v0 * g.v0
        if (a1 === 's') {
          add('phys-se-hoehe-strecke', v2 / (2 * G_EARTH))
          add('phys-se-sin-cos', v2 / (2 * G_EARTH * cos(al)))
          add('phys-bew-halb-vergessen', v2 / (G_EARTH * sin(al)))
        } else {
          add('phys-se-hoehe-strecke', v2 / (2 * G_EARTH * sin(al)))
          add('phys-se-sin-cos', v2 / (2 * G_EARTH * tan(al)))
          add('phys-bew-halb-vergessen', v2 / G_EARTH)
        }
        break
      }
    }
  else
    switch (variant) {
      case 'grenzwinkel':
        if (a1 === 'winkel') {
          add('phys-se-normal-mg', Math.asin(g.muH) / RAD)
          add('phys-se-sin-cos', Math.atan(1 / g.muH) / RAD)
          add('phys-rol-gleit-statt-haft', Math.atan(g.muG) / RAD)
          add('phys-zer-bogenmass', al * RAD)
        } else {
          add('phys-se-normal-mg', sin(al))
          add('phys-se-sin-cos', 1 / tan(al))
          add('phys-zer-bogenmass', Math.tan(al))
        }
        break
      case 'haftreibung':
        add('phys-rol-haft-maximal', g.muH * FG * cos(al))
        add('phys-se-sin-cos', FG * cos(al))
        add('phys-se-normal-mg', g.muH * FG)
        add('phys-rol-gleit-statt-haft', g.muG * FG * cos(al))
        add('phys-grav-masse-gewicht', g.m * sin(al))
        unitSlip(FG * sin(al))
        break
      case 'gleiten':
        add('phys-se-normal-mg', G_EARTH * (sin(al) - g.muG))
        add('phys-se-reibung-richtung', G_EARTH * (sin(al) + g.muG * cos(al)))
        add('phys-se-sin-cos', G_EARTH * (cos(al) - g.muG * sin(al)))
        add('phys-rol-reibung-vergessen', G_EARTH * sin(al))
        add('phys-rol-haft-gleit', G_EARTH * (sin(al) - g.muH * cos(al)))
        break
      case 'loslassen':
        if (a1 === 'los') {
          add('phys-rol-haft-gleit', g.muH * FG * cos(al))
          add('phys-se-normal-mg', g.muG * FG)
          add('phys-rol-haft-gleich-last', FG * sin(al))
          unitSlip(g.muG * FG * cos(al))
        } else {
          add('phys-rol-haft-maximal', g.muH * FG * cos(al))
          add('phys-rol-gleit-statt-haft', g.muG * FG * cos(al))
          add('phys-se-sin-cos', FG * cos(al))
          unitSlip(FG * sin(al))
        }
        break
      case 'weg': {
        const fin = (a: number) => (a1 === 'v' ? Math.sqrt(2 * a * g.l) : Math.sqrt((2 * g.l) / a))
        const a = G_EARTH * (sin(al) - g.muG * cos(al))
        add('phys-bew-halb-vergessen', a1 === 'v' ? Math.sqrt(a * g.l) : Math.sqrt(g.l / a))
        add('phys-bew-wurzel-vergessen', a1 === 'v' ? 2 * a * g.l : (2 * g.l) / a)
        add('phys-se-normal-mg', fin(G_EARTH * (sin(al) - g.muG)))
        add('phys-se-reibung-richtung', fin(G_EARTH * (sin(al) + g.muG * cos(al))))
        add('phys-rol-reibung-vergessen', fin(G_EARTH * sin(al)))
        add('phys-rol-haft-gleit', fin(G_EARTH * (sin(al) - g.muH * cos(al))))
        break
      }
      case 'hinaufziehen': {
        const a = a1 === 'gleich' ? 0 : g.a
        add('phys-se-reibung-richtung', g.m * (a + G_EARTH * sin(al) - g.muG * G_EARTH * cos(al)))
        add('phys-se-normal-mg', g.m * (a + G_EARTH * sin(al) + g.muG * G_EARTH))
        add('phys-se-hang-vergessen', g.m * (a + g.muG * G_EARTH * cos(al)))
        add('phys-rol-haft-gleit', g.m * (a + G_EARTH * sin(al) + g.muH * G_EARTH * cos(al)))
        unitSlip(g.m * (a + G_EARTH * sin(al) + g.muG * G_EARTH * cos(al)))
        break
      }
      case 'bergauf': {
        const v2 = g.v0 * g.v0
        add('phys-se-reibung-richtung', v2 / (2 * G_EARTH * (sin(al) - g.muG * cos(al))))
        add('phys-se-hang-vergessen', v2 / (2 * g.muG * G_EARTH * cos(al)))
        add('phys-bew-halb-vergessen', v2 / (G_EARTH * (sin(al) + g.muG * cos(al))))
        add('phys-se-normal-mg', v2 / (2 * G_EARTH * (sin(al) + g.muG)))
        add('phys-rol-haft-gleit', v2 / (2 * G_EARTH * (sin(al) + g.muH * cos(al))))
        break
      }
      case 'messen': {
        const a = (2 * g.l) / (g.t * g.t)
        add('phys-se-mu-ohne-a', tan(al))
        add('phys-se-normal-mg', (G_EARTH * sin(al) - a) / G_EARTH)
        add('phys-se-reibung-richtung', tan(al) + a / (G_EARTH * cos(al)))
        add('phys-bew-halb-vergessen', tan(al) - g.l / (g.t * g.t) / (G_EARTH * cos(al)))
        add('phys-bew-quadrat-vergessen', tan(al) - (2 * g.l) / g.t / (G_EARTH * cos(al)))
        break
      }
    }
  return out
}

describe('Schiefe Ebene: Gegenprobe aus dem Text', () => {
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

  it('Zwischenschritte: Winkel aus den Maßen, Beschleunigung und waagerechte Kraft mit eigener Rechnung', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of all(level, 150)) {
        const g = givens(calc.task.note!)
        const al = angleOf(calc, g)
        const [, , variant, a1] = calc.form.split(':')
        const step = (id: string) => calc.task.steps.find((s) => s.id === id)
        const check = (id: string, want: number) => {
          const s = step(id)
          if (!s) return
          const got = resultOf(s.established as string)
          expect(Math.abs(got - want) / want, `${calc.form} ${id}: ${got} statt ${want}`).toBeLessThan(0.006)
          checked++
        }
        if (variant === 'neigung') check('winkel', al)
        if (variant === 'glatt') check('a', G_EARTH * sin(al))
        if (variant === 'weg') check('a', G_EARTH * (sin(al) - g.muG * cos(al)))
        if (variant === 'messen') check('a', (2 * g.l) / (g.t * g.t))
        if (variant === 'hinaufziehen' && a1 === 'vs') check('a', (g.v * g.v) / (2 * g.s))
        if (variant === 'waagerecht' && a1 === 'n') check('kraft', g.m * G_EARTH * tan(al))
      }
    expect(checked).toBeGreaterThan(120)
  })

  it('Haften oder Rutschen: Entscheidung und Satz beim Ergebnis passen zu tan α und μ_H', () => {
    let checked = 0
    for (const level of [2, 3] as const)
      for (const calc of calcs(level, 200, 'rutschen')) {
        const g = givens(calc.task.note!)
        const [, , variant, a1] = calc.form.split(':')
        if (variant === 'loslassen') {
          expect(tan(g.alpha) > g.muH, calc.form).toBe(a1 === 'los')
          const right = calc.task.steps[0].choices.find((c) => c.correct)!.content
          expect(right.startsWith(a1 === 'los' ? 'Ja' : 'Nein'), calc.form).toBe(true)
          checked++
        }
        if (variant === 'bergauf') {
          expect(tan(g.alpha) > g.muH, calc.form).toBe(a1 === 'zurueck')
          expect(calc.task.resultNote!.includes('nicht liegen'), calc.form).toBe(a1 === 'zurueck')
          checked++
        }
        // wer „rutscht hinab“ liest, muss auch rutschen können
        if (variant === 'gleiten' || variant === 'weg') expect(tan(g.alpha), calc.form).toBeGreaterThan(g.muH)
        if (variant === 'haftreibung') expect(tan(g.alpha), calc.form).toBeLessThan(g.muH)
      }
    expect(checked).toBeGreaterThan(50)
  })
})

// ---------------------------------------------------------------- Bild

type Box = { at: Pt; half: Pt; what: string }
function wedgeLabel(p: Extract<SceneProp, { kind: 'wedge' }>): Pt {
  const mid = ((p.from + p.to) / 2) * RAD
  return { x: p.corner.x + Math.cos(mid) * 52, y: p.corner.y + Math.sin(mid) * 52 }
}
function labelBoxes(fig: ForceFigure): Box[] {
  const out: Box[] = []
  for (const a of fig.arrows) if (!a.hidden && a.length >= 12) out.push({ at: a.label, half: labelHalf(a.tex), what: `Pfeil ${a.id}` })
  for (const p of fig.props) {
    if (p.kind === 'span') out.push({ at: spanGeometry(p).label, half: labelHalf(p.tex), what: `Maß ${p.tex}` })
    if (p.kind === 'motion') out.push({ at: p.label, half: { x: 6, y: 8 }, what: `Bewegung ${p.tex}` })
  }
  return out
}
const inView = (view: ForceFigure['view'], q: Pt) => q.x >= view.x - 0.5 && q.x <= view.x + view.w + 0.5 && q.y >= view.y - 0.5 && q.y <= view.y + view.h + 0.5
const arrowOf = (fig: ForceFigure, id: string) => fig.arrows.find((a) => a.id === id)

// ---------------------------------------------------------------- Formeln zum Auswählen

// Formel einer Antwort lesbar machen: \mu_\mathrm{H} → u_{H}, F_\mathrm{RH} → F_{RH}, \alpha_\mathrm{grenz} → \alpha, \, weg, Prozent als Zahl
const cleanTex = (tex: string) =>
  tex
    .replace(/\\alpha_\\mathrm\{grenz\}/g, '\\alpha')
    .replace(/\\mu_\\mathrm\{([A-Z])\}/g, 'u_{$1}')
    .replace(/_\\mathrm\{([A-Za-z]+)\}/g, '_{$1}')
    .replace(/\\,\\%/g, '')
    .replace(/\\,/g, ' ')

// alle Größen der Aufgabe mit ihren wahren Werten (eigene Rechnung), Winkel im Bogenmaß für den Formel-Leser
function truthEnv(calc: Calc): Record<string, number> {
  const g = givens(calc.task.note!)
  const [kind, , variant, a1] = calc.form.split(':')
  const al = angleOf(calc, g)
  const FG = g.m * G_EARTH
  const env: Record<string, number> = { g: G_EARTH, '\\alpha': al * RAD, m: g.m }
  for (const [key, name] of [['h', 'h'], ['l', 'l'], ['b', 'b'], ['p', 'p'], ['v0', 'v_0'], ['v', 'v'], ['s', 's'], ['t', 't'], ['muH', 'u_H'], ['muG', 'u_G'], ['Fmax', 'F_{max}'], ['a', 'a']] as const)
    if (g[key] !== undefined) env[name] = g[key]
  env.F_H = FG * sin(al)
  env.F_N = variant === 'waagerecht' ? FG / cos(al) : FG * cos(al)
  env['F_{RH}'] = FG * sin(al)
  if (g.muG !== undefined) env['F_{RG}'] = g.muG * FG * cos(al)
  if (kind === 'se') {
    if (variant === 'glatt') env.a = G_EARTH * sin(al)
    if (variant === 'hinaufziehen') env.a = a1 === 'a' ? g.a : (g.v * g.v) / (2 * g.s)
    if (variant === 'hinaufrollen') {
      env.a = -G_EARTH * sin(al)
      env.s = (g.v0 * g.v0) / (2 * G_EARTH * sin(al))
      env.h = (g.v0 * g.v0) / (2 * G_EARTH)
    }
    if (variant === 'halten') env.F_S = env.F = FG * sin(al)
    if (variant === 'hinaufziehen') env.F_S = g.m * (env.a + G_EARTH * sin(al))
    if (variant === 'waagerecht') env.F = FG * tan(al)
  } else {
    if (variant === 'gleiten' || variant === 'weg') env.a = G_EARTH * (sin(al) - g.muG * cos(al))
    if (variant === 'hinaufziehen') {
      env.a = a1 === 'gleich' ? 0 : g.a
      env.F_S = g.m * (env.a + G_EARTH * sin(al) + g.muG * G_EARTH * cos(al))
    }
    if (variant === 'bergauf') {
      env.a = -G_EARTH * (sin(al) + g.muG * cos(al))
      env.s = (g.v0 * g.v0) / (2 * G_EARTH * (sin(al) + g.muG * cos(al)))
    }
    if (variant === 'messen') {
      env.a = (2 * g.l) / (g.t * g.t)
      env.u_G = tan(al) - env.a / (G_EARTH * cos(al))
    }
    if (variant === 'grenzwinkel' && a1 === 'mu') env.u_H = tan(al)
  }
  return env
}

const FORMULA_STEPS = new Set(['formel', 'winkel-formel', 'allgemein', 'normal-formel', 'ansatz'])
const VALUE_STEPS = new Set(['einsetzen', 'winkel', 'kraft', 'a', 'v', 't', 'mu', 'reibung', 'normal'])

// beide Seiten einer Formel mit den wahren Werten
function sides(tex: string, env: Record<string, number>): [number, number] {
  const parsed = parseLatexEquation(cleanTex(tex))
  if (!parsed.ok || !parsed.lhs || !parsed.rhs) throw new Error(`Formel nicht lesbar: ${tex}`)
  return [evaluate(parsed.lhs, env), evaluate(parsed.rhs, env)]
}

// Wert, den eine Formel für die Größe links liefert (Winkel in Grad über die Umkehrfunktion)
function impliedValue(tex: string, env: Record<string, number>): number | null {
  const [lhs, rhs] = cleanTex(tex).split(' = ')
  const parsed = parseLatexEquation(`y = ${rhs}`)
  if (!parsed.ok || !parsed.rhs) return null
  const r = evaluate(parsed.rhs, env)
  if (lhs === '\\sin\\alpha') return Math.asin(r) / RAD
  if (lhs === '\\cos\\alpha') return Math.acos(r) / RAD
  if (lhs === '\\tan\\alpha') return Math.atan(r) / RAD
  return /^[A-Za-z](_\{?[A-Za-z0-9]+\}?)?$/.test(lhs) ? r : null
}

describe('Schiefe Ebene: Formeln, Ansätze und Folgefehler mit dem Formel-Leser nachgerechnet', () => {
  it('die richtige Formel stimmt mit den wahren Werten, keine falsche; falsche Formeln geben die Werte im nächsten Zahlenschritt', () => {
    let right = 0
    let carried = 0
    for (const level of LEVELS)
      for (const calc of all(level, 120)) {
        const env = truthEnv(calc)
        // zweite, beliebige Stelle: Ein Ansatz ist als Formel falsch, wenn er dort anders ausfällt als der richtige (an den Zahlen der
        // Aufgabe liegen manche fast gleich, etwa μ m g und μ m g cos α bei flachem Hang)
        const other: Record<string, number> = Object.fromEntries(Object.entries(env).map(([k, v], i) => [k, v * (1.17 + 0.07 * (i % 5))]))
        other['\\alpha'] = 0.83
        calc.task.steps.forEach((step, i) => {
          if (!FORMULA_STEPS.has(step.id)) return
          const next = calc.task.steps.slice(i + 1).find((s) => VALUE_STEPS.has(s.id))
          const rightTex = step.choices.find((c) => c.correct)!.content.replace(/^\$|\$$/g, '')
          const [rl, rr] = sides(rightTex, other)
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
            if (step.id === 'ansatz') {
              const [wl, wr] = sides(tex, other)
              expect(Math.abs(wl - wr - (rl - rr)), `${calc.form} ansatz: als Formel gleich: ${tex}`).toBeGreaterThan(1e-6 * Math.max(1, Math.abs(wl), Math.abs(wr)))
              continue
            }
            expect(Math.abs(l - r), `${calc.form} ${step.id}: falsch und doch gleich: ${tex}`).toBeGreaterThan(0.004 * Math.max(Math.abs(l), Math.abs(r)))
            // weitergerechnet: Steht der Fehler im nächsten Zahlenschritt, hat er dort den Wert dieser Formel
            const v = impliedValue(tex, env)
            const later = next?.choices.filter((x) => x.errorRuleId === c.errorRuleId) ?? []
            if (v === null || !Number.isFinite(v) || later.length === 0) continue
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
    expect(carried).toBeGreaterThan(300)
  })
})

describe('Schiefe Ebene: Bild mit Neigungsregler', () => {
  const tilts = (level: Level, n: number) => all(level, n).filter((c) => c.task.resultForces?.tilt)

  it('in den Schritten nur das Gegebene: Körper und Gewichtskraft, kein Regler, keine Komponenten', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 80))
        for (const s of calc.task.steps) {
          if (!s.forces) continue
          expect(s.forces.tilt, calc.form).toBeUndefined()
          expect(s.forces.play, calc.form).toBeUndefined()
          expect(s.forces.arrows.map((a) => a.id), calc.form).toEqual(['fg'])
          expect(s.forces.props.some((p) => p.kind === 'path' || p.kind === 'motion'), calc.form).toBe(false)
          // bei der Neigung aus Maßen ist der Winkel noch gesucht
          const wedge = s.forces.props.find((p) => p.kind === 'wedge')!
          if (calc.form.includes(':neigung:')) expect(wedge.kind === 'wedge' && wedge.tex, calc.form).toBe('\\alpha')
        }
  })

  it('Ergebnis: Regler beim Winkel der Aufgabe, Komponenten ergeben die Gewichtskraft, Längen im Verhältnis', () => {
    let n = 0
    for (const level of LEVELS)
      for (const calc of tilts(level, 80)) {
        const tilt = calc.task.resultForces!.tilt!
        const al = angleOf(calc, givens(calc.task.note!))
        expect(Math.abs(tilt.alpha - al), calc.form).toBeLessThan(0.051)
        expect(tilt.min <= tilt.alpha && tilt.alpha <= tilt.max, calc.form).toBe(true)
        const fig = tiltFigure(tilt, tilt.alpha)
        const f = slopeForces(tilt.spec, tilt.alpha)
        const fg = arrowOf(fig, 'fg')!
        const scale = fg.length / f.FG
        const fh = arrowOf(fig, 'fh')
        const fq = arrowOf(fig, 'fq')
        if (fh && fq) {
          const sum = { x: tipOf(fh).x + tipOf(fq).x - fg.from.x, y: tipOf(fh).y + tipOf(fq).y - fg.from.y }
          expect(sum.x, calc.form).toBeCloseTo(tipOf(fg).x, 6)
          expect(sum.y, calc.form).toBeCloseTo(tipOf(fg).y, 6)
          expect(fh.component && fq.component, calc.form).toBe(true)
        }
        // echte Kräfte im Verhältnis, mindestens MIN_FORCE lang (Komponenten genau, kurze fallen weg)
        const shown = (size: number) => Math.max(MIN_FORCE, size * scale)
        expect(arrowOf(fig, 'fn')!.length, calc.form).toBeCloseTo(shown(f.FN), 6)
        expect(arrowOf(fig, 'fn')!.angle, calc.form).toBeCloseTo(90 + tilt.alpha, 9)
        const fr = arrowOf(fig, 'fr')
        if (f.friction && f.friction.size > 0) {
          expect(fr!.length, calc.form).toBeCloseTo(shown(f.friction.size), 6)
          expect(fr!.angle, calc.form).toBeCloseTo(f.friction.up ? tilt.alpha : 180 + tilt.alpha, 9)
        }
        // zu kurze Pfeile (unter 10 Bildpunkten) zeigt das Bild nicht
        if (f.pull !== null) expect(arrowOf(fig, 'fs')!.length, calc.form).toBeCloseTo(shown(f.pull), 6)
        if (f.push !== null) expect(arrowOf(fig, 'fw')!.length, calc.form).toBeCloseTo(shown(f.push), 6)
        for (const a of fig.arrows) expect(a.length, `${calc.form} ${a.id}`).toBeGreaterThanOrEqual(10)
        // Haftreibung so lang wie der Hangabtrieb, Seil beim Festhalten ebenso
        if (f.state === 'haftet' && fr && fh && fh.length >= MIN_FORCE) expect(fr.length, calc.form).toBeCloseTo(fh.length, 6)
        n++
      }
    expect(n).toBeGreaterThan(300)
  })

  it('Bewegungspfeile zeigen, wohin sich der Körper bewegt (Hinablassen hinab, Hinaufziehen hinauf, angestoßen v hinauf und a hinab)', () => {
    let n = 0
    for (const level of LEVELS)
      for (const calc of tilts(level, 80)) {
        const tilt = calc.task.resultForces!.tilt!
        const spec = tilt.spec
        const [, , variant, a1] = calc.form.split(':')
        if (variant === 'halten') {
          expect(spec.still === true, calc.form).toBe(a1 === 'fest')
          expect(spec.down === true, calc.form).toBe(a1 === 'hinab')
        }
        const fig = tiltFigure(tilt, tilt.alpha)
        const motions = fig.props.filter((p): p is Extract<SceneProp, { kind: 'motion' }> => p.kind === 'motion').map((p) => `${p.tex}@${Math.round(p.angle - tilt.alpha)}`)
        const state = slopeForces(spec, tilt.alpha).state
        const want =
          state === 'zug'
            ? spec.still
              ? []
              : spec.down
                ? ['v@180']
                : [`${(spec.a ?? 0) === 0 ? 'v' : 'a'}@0`]
            : state === 'hinauf'
              ? ['v@0', 'a@180']
              : state === 'glatt' || state === 'rutscht'
                ? ['a@180']
                : []
        expect(motions.sort(), calc.form).toEqual(want.sort())
        if (spec.down) expect(tiltReadout(tilt, tilt.alpha).words, calc.form).toContain('hinab')
        n++
      }
    expect(n).toBeGreaterThan(300)
  })

  it('„rutscht nicht“ im Text nur, wenn tan α höchstens μ_H ist', () => {
    let n = 0
    for (const level of LEVELS)
      for (const calc of all(level, 150)) {
        if (!calc.task.note!.includes('rutscht nicht')) continue
        const g = givens(calc.task.note!)
        expect(tan(angleOf(calc, g)), calc.form).toBeLessThanOrEqual(0.85 * g.muH + 1e-9)
        n++
      }
    expect(n).toBeGreaterThan(60)
  })

  it('Regler: bis zum Grenzwinkel haftet der Körper, darüber rutscht er; Anzeige und Abspielen passen dazu', () => {
    let n = 0
    for (const calc of [...calcs(1, 120, 'rutschen'), ...calcs(2, 120, 'rutschen')]) {
      const tilt = calc.task.resultForces!.tilt!
      if (tilt.spec.mode !== 'reibung') continue
      const limit = Math.atan(tilt.spec.muH!) / RAD
      for (let beta = tilt.min; beta <= tilt.max; beta += 0.7) {
        if (Math.abs(beta - limit) < 0.05) continue
        const r = tiltReadout(tilt, beta)
        const fig = tiltFigure(tilt, beta)
        expect(r.state, `${calc.form} ${beta}`).toBe(beta < limit ? 'haftet' : 'rutscht')
        expect(fig.play !== undefined, `${calc.form} ${beta}`).toBe(beta > limit)
        expect(fig.props.some((p) => p.kind === 'motion'), `${calc.form} ${beta}`).toBe(beta > limit)
        for (const line of r.lines) expect(latexProblem(line, { checkUgly: false }), line).toBeNull()
        n++
      }
    }
    expect(n).toBeGreaterThan(1000)
  })

  it('fester Ausschnitt: bei jedem Winkel des Reglers und nach dem Rutschen liegt alles im Bild', () => {
    for (const level of LEVELS)
      for (const calc of tilts(level, 20)) {
        const tilt: ForceTilt = calc.task.resultForces!.tilt!
        const view = calc.task.resultForces!.view
        for (let beta = tilt.min; beta <= tilt.max; beta += 1.3)
          for (const share of [0, 1]) {
            const fig = playFrame(tiltFigure(tilt, beta), share)
            for (const p of fig.props) for (const q of propPoints(p)) expect(inView(view, q), `${calc.form} ${beta} ${p.kind}`).toBe(true)
            for (const a of fig.arrows) expect(inView(view, tipOf(a)) && inView(view, a.from), `${calc.form} ${beta} ${a.id}`).toBe(true)
          }
      }
  })

  it('Namen überdecken sich nicht (Schritte und Ergebnis beim Winkel der Aufgabe)', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 60)) {
        const res = calc.task.resultForces!
        const figs = [res.tilt ? tiltFigure(res.tilt, res.tilt.alpha) : res, ...calc.task.steps.flatMap((s) => (s.forces ? [s.forces] : []))]
        for (const fig of figs) {
          const wedge = fig.props.find((p) => p.kind === 'wedge')
          const boxes = labelBoxes(fig)
          for (let i = 0; i < boxes.length; i++)
            for (let j = i + 1; j < boxes.length; j++) {
              const a = boxes[i]
              const b = boxes[j]
              const apart = Math.abs(a.at.x - b.at.x) >= a.half.x + b.half.x - 1 || Math.abs(a.at.y - b.at.y) >= a.half.y + b.half.y - 1
              expect(apart, `${calc.form}: ${a.what} und ${b.what}`).toBe(true)
            }
          // der Name des Winkels steht nicht unter einem Kraftnamen
          if (wedge?.kind === 'wedge') {
            const at = wedgeLabel(wedge)
            for (const b of boxes) expect(Math.abs(at.x - b.at.x) >= b.half.x + 8 || Math.abs(at.y - b.at.y) >= b.half.y + 6, `${calc.form}: Winkel und ${b.what}`).toBe(true)
          }
        }
      }
  })
})

// ---------------------------------------------------------------- Fehler, Karten, gezielt üben

describe('Schiefe Ebene: Fehler, Karten, gezielt üben', () => {
  it('jeder Fehler kommt vor, steht auf einer Karte der Tätigkeit und im Katalog der Tätigkeit', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const kind of KINDS) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const r of seen) expect(ERRORS, `${r} fehlt in errors`).toContain(r)
    for (const id of ERRORS) {
      expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte`).toBe(true)
      expect(findError(id), id).toBeDefined()
      expect(id.startsWith('phys-se-') || BORROWED.includes(id), `${id} gehört nicht zu „Kräfte“`).toBe(true)
    }
    expect(OWN.length).toBe(16)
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
          for (const text of [task.note!, task.resultLatex!, ...task.steps.flatMap((st) => [st.question, ...st.choices.map((ch) => ch.content)])]) expect(text, calc.form).not.toMatch(/(^|[^\\])(mathrm|text|frac|alpha|sin|cos|tan)\{/)
          if (task.resultNote) expectRenderable(task.resultNote, calc.form)
          if (task.resultForces?.tilt) expectRenderable(task.resultForces.tilt.caption, calc.form)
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
      for (const g of EBENE_GENERATORS) {
        const seen = new Set<string>()
        for (const calc of calcs(level, 300, g.kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
        for (const r of LEVEL_RULES[g.kind][level]) expect(seen.has(r), `${g.kind} Stufe ${level}: ${r} kommt nicht vor`).toBe(true)
        for (const r of seen) expect(LEVEL_RULES[g.kind][level], `${g.kind} Stufe ${level}: ${r} fehlt in der Liste`).toContain(r)
      }
  })

  it('gezielt üben: zu jedem Fehler eine Aufgabe, in der er sicher als Antwort steht, in jeder Stufe seiner Liste', () => {
    for (const rule of ERRORS) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`eb-fokus:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(ruleIdsOf(calc.task.steps), rule).toContain(rule)
    }
    for (const g of EBENE_GENERATORS)
      for (const level of LEVELS)
        for (const rule of LEVEL_RULES[g.kind][level])
          for (let i = 0; i < 8; i++) {
            const calc = g.generate(level, createRng(`eb-fokus:${g.kind}:${level}:${rule}:${i}`), { level, seed: 0 }, rule)
            expect(calc, `${g.kind} ${level} ${rule}`).not.toBeNull()
            expect(ruleIdsOf(calc!.task.steps), `${g.kind} ${level} ${rule}`).toContain(rule)
          }
  })

  it('Karten: Beispiele lassen sich bauen, gehören zur Karte und zeigen ein Bild', () => {
    for (const id of ['phys-schiefe-ebene', 'phys-neigung', 'phys-ebene-reibung', 'phys-ebene-zusatzkraft']) {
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

describe('Schiefe Ebene: Abwechslung, Katalog, Fragen', () => {
  const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === 'ebene'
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
    expect(course.parts!.find((p) => p.id === 'ebene')!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-ebene')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS)
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set(['ebene']))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe('ebene')
        else expect(physTopic(COURSE)!.bank.questions.find((q) => q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe('ebene')
      }
  })

  it('Fragen: Nummern ab 1111 (Hunderter = Stufe), mindestens drei je Stufe, Texte lesbar, Denkfehler auf Karten mit Erklärung', () => {
    const topic = physTopic(COURSE)!
    const own = topic.bank.questions.filter((q) => q.part === 'ebene')
    expect(own.length).toBe(10)
    for (const q of own) {
      expect(q.no % 100, q.id).toBeGreaterThan(10)
      expect(q.no % 100, q.id).toBeLessThanOrEqual(20)
      expect(Math.floor(q.no / 100) % 10, q.id).toBe(q.level)
      expectRenderable(q.prompt, q.id)
      expectRenderable(q.explanation.detailed, q.id)
      if (q.kind === 'single') for (const o of [q.correct, ...q.wrong]) expectRenderable(o.text, q.id)
      if (q.kind === 'multi') for (const o of [...q.correct, ...q.wrong]) expect(o.text.trim().endsWith('.'), o.text).toBe(true)
      if (q.kind === 'single' || q.kind === 'multi') for (const w of q.wrong) expect(w.why, `${q.id} ${w.id}`).toBeDefined()
    }
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(3)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    const mis = topic.misconceptions.filter((m) => m.id.startsWith('phys-mis-ebene-')).map((m) => m.id)
    expect(mis.length).toBe(16)
    for (const id of [...mis, 'phys-mis-hangabtrieb-eigene-kraft', 'phys-mis-normal-gleich-gewicht']) {
      expect(onCards.has(id), id).toBe(true)
      expect(topic.misconceptions.find((m) => m.id === id)?.why.detailed, id).toBeTruthy()
      expect(own.some((q) => (q.kind === 'single' || q.kind === 'multi') && q.wrong.some((w) => w.misconception === id)), `${id} kommt in keiner Frage vor`).toBe(true)
    }
  })
})
