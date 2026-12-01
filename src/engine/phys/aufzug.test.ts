import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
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
import { type ForceAccel, type ForceArrow, type ForceFigure, type Pt, labelHalf, tipOf } from './forces.ts'
import { AUFZUG_GENERATORS, INERT_LEVEL_RULES, LIFT_LEVEL_RULES } from './generators/aufzug.ts'
import { TRAVEL, accelAt, accelForces, accelReadout, accelView, isVertical, rideState, startYc } from './inertia.ts'

// M10 Schritt 3d-1: Baustein „Aufzug und Trägheitskräfte“ der Tätigkeit „Kräfte“. Gegenprobe: Die Angaben werden aus dem Aufgabentext
// gelesen und mit eigenen Formeln nachgerechnet; jeder falsche Wert im letzten Schritt hat den Wert seines Fehlers. Dazu das Bild
// „Aufzug und Trägheitskraft“ (in den Schritten nur das Gegebene; beim Ergebnis Längen im Verhältnis, von außen ist die Summe der Pfeile
// m a, im beschleunigten System 0; Lot unter tan φ = a/g; Kiste haftet genau bis μ_H g; fester Ausschnitt; Fahrt), Texte, Fehler auf
// Karten, gezielt üben, frei, Abwechslung und Fragen.

const COURSE = 'phys-kraefte'
const LEVELS: readonly Level[] = [1, 2, 3]
const KINDS = AUFZUG_GENERATORS.map((g) => g.kind)
const LEVEL_RULES: Readonly<Record<string, Readonly<Record<Level, readonly string[]>>>> = { aufzug: LIFT_LEVEL_RULES, traegheit: INERT_LEVEL_RULES }
const G = 9.81
const RAD = Math.PI / 180
const BORROWED = [
  'phys-kb-masse-nicht-kg',
  'phys-kb-kehrwert',
  'phys-kb-mal-geteilt',
  'phys-kb-g-eingemischt',
  'phys-kb-grenzfall',
  'phys-bew-mal-statt-geteilt',
  'phys-bew-kehrwert',
  'phys-bew-nicht-umgerechnet',
  'phys-bew-halb-vergessen',
  'phys-bew-quadrat-vergessen',
  'phys-rol-nur-eine-masse',
  'phys-rol-gegengewicht-vergessen',
  'phys-rol-a-g',
  'phys-rol-gleit-statt-haft',
  'phys-rol-haft-unbegrenzt',
  'phys-rol-haft-gleich-last',
  'phys-rol-haft-gleit',
  'phys-rol-haft-maximal',
  'phys-rb-masse-nicht-geteilt',
  'phys-rb-mu-vergessen',
  'phys-rb-bewegt-immer',
  'phys-zer-sin-cos',
  'phys-zer-bogenmass',
  'phys-zer-betraege-addiert',
]
const OWN = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-af-'))
const ERRORS = [...new Set(AUFZUG_GENERATORS.flatMap((g) => g.errors))]

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\^circ\^|\$\{/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((613 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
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

const SI: Readonly<Record<string, number>> = { N: 1, kN: 1000, kg: 1, g: 0.001, t: 1000, m: 1, 'm/s': 1, 'km/h': 1 / 3.6, 'm/s^2': 1, s: 1 }
const num = (text: string) => Number(text.replace('{,}', '.'))
function amountOf(text: string): number | null {
  const t = text.trim()
  const unit = /^(-?[\d{},]+)\\,\\mathrm\{([^}]+)\}$/.exec(t)
  if (unit) {
    expect(SI[unit[2]], `Einheit ${unit[2]}`).toBeDefined()
    return num(unit[1]) * SI[unit[2]]
  }
  const pow = /^(-?[\d{},]+) \\cdot 10\^\{(-?\d+)\}(?:\\,\\mathrm\{([^}]+)\})?$/.exec(t)
  if (pow) return num(pow[1]) * 10 ** Number(pow[2]) * (pow[3] ? SI[pow[3]] : 1)
  const deg = /^(-?[\d{},]+)\^\\circ$/.exec(t)
  if (deg) return num(deg[1])
  return /^-?[\d{},]+$/.test(t) ? num(t) : null
}
// Zeichen ohne LaTeX: „\mu_\mathrm{H}“ → „muH“, „m_\mathrm{A}“ → „mA“, „\varphi“ → „varphi“
const symOf = (tex: string) => tex.replace(/\\mathrm\{([^}]*)\}/g, '$1').replace(/[\\_{}\s]/g, '')
// Angaben „$Zeichen = Wert$“; die Geschwindigkeit in km/h zusätzlich als Zahl (vk)
function givens(text: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const seg of text.matchAll(/\$([^$]+)\$/g)) {
    const parts = seg[1].split(' = ')
    if (parts.length !== 2) continue
    const value = amountOf(parts[1])
    if (value === null) continue
    const key = symOf(parts[0])
    if (!(key in out)) out[key] = value
    if (key === 'v' && parts[1].includes('km/h')) out.vk = num(parts[1].split('\\,')[0])
    if (key === 'm') out.mShown = num(parts[1].split('\\,')[0])
  }
  return out
}
const resultOf = (latex: string) => amountOf(latex.split(' = ').at(-1)!)!
const lastOf = (calc: Calc): GuidedStep => calc.task.steps.at(-1)!
const ruleIdsOf = (steps: readonly GuidedStep[]) => [...new Set(steps.flatMap((s) => s.choices.flatMap((c) => (c.errorRuleId ? [c.errorRuleId] : []))))]
const valueOfChoice = (content: string) => amountOf(content.replace(/^\$|\$$/g, '').split(' = ').at(-1)!)

const aUpOf = (k: string) => k === 'an-auf' || k === 'brems-ab'
const isBrake = (k: string) => k.startsWith('brems')

type Parsed = { readonly kind: string; readonly level: string; readonly variant: string; readonly a1?: string; readonly a2?: string; readonly g: Record<string, number> }
function parsed(calc: Calc): Parsed {
  const [kind, level, variant, a1, a2] = calc.form.split(':')
  return { kind, level, variant, a1, a2, g: givens(calc.task.note!) }
}

// Beschleunigung der Fahrt (Aufzug: aus v und t bzw. s; Lot: aus v und t)
function rideAccel(p: Parsed): number {
  const g = p.g
  return p.a1 && isBrake(p.a1) && p.kind === 'af' ? (g.v * g.v) / (2 * g.s) : g.v / g.t
}

// erwartetes Ergebnis mit eigenen Formeln
function expected(calc: Calc): number {
  const p = parsed(calc)
  const g = p.g
  const sign = (k: string) => (aUpOf(k) ? 1 : -1)
  switch (`${p.kind}:${p.variant}`) {
    case 'af:normal':
    case 'af:seil':
      return g.m * (G + sign(p.a1!) * g.a)
    case 'af:anzeige':
      return (g.m * (G + sign(p.a1!) * g.a)) / G
    case 'af:beschleunigung':
      return Math.abs(g.mA / g.m - 1) * G
    case 'af:fahrt':
      return g.m * (G + sign(p.a1!) * rideAccel(p))
    case 'af:gegengewicht': {
      const a = (Math.abs(g.mG - g.mK) / (g.mG + g.mK)) * G
      expect(p.a1 === 'auf', calc.form).toBe(g.mG > g.mK)
      return g.m * (G + (p.a1 === 'auf' ? a : -a))
    }
    case 'af:max':
      return g.Fmax / g.m - G
    case 'af:notbremse':
      return 1 + (g.v * g.v) / (2 * G * g.s)
    case 'tr:kraft':
      return g.m * g.a
    case 'tr:beschl':
      return g.F / g.m
    case 'tr:lot':
      return p.a1 === 'winkel' ? Math.atan(g.a / G) / RAD : G * Math.tan(g.varphi * RAD)
    case 'tr:ladung':
      return p.a1 === 'amax' ? g.muH * G : p.a1 === 'rutscht' ? g.muG * g.m * G : g.m * g.a
    case 'tr:bremsweg':
      return (g.v * g.v) / (2 * g.muH * G)
    case 'tr:lotseil': {
      const a = g.v / g.t
      return g.m * Math.hypot(G, a)
    }
  }
  throw new Error(`unbekannte Form ${calc.form}`)
}

// Werte der Fehler im letzten Schritt, je Regel (eigene Formeln)
function wrongValues(calc: Calc): Record<string, number[]> {
  const p = parsed(calc)
  const g = p.g
  const out: Record<string, number[]> = {}
  const add = (rule: string, v: number) => (out[rule] ??= []).push(v)
  const lift = (m: number, a: number, k: string | null, up: boolean) => {
    const s = up ? 1 : -1
    add(k && isBrake(k) ? 'phys-af-fahrtrichtung' : 'phys-af-vorzeichen', m * (G - s * a))
    add('phys-af-a-vergessen', m * G)
    add('phys-af-g-vergessen', m * a)
  }
  switch (`${p.kind}:${p.variant}`) {
    case 'af:normal':
      lift(g.m, g.a, p.a1!, aUpOf(p.a1!))
      break
    case 'af:seil':
      lift(g.m, g.a, p.a1!, aUpOf(p.a1!))
      add('phys-kb-masse-nicht-kg', (g.m * (G + (aUpOf(p.a1!) ? g.a : -g.a))) / 1000)
      break
    case 'af:anzeige': {
      const s = aUpOf(p.a1!) ? 1 : -1
      add(isBrake(p.a1!) ? 'phys-af-fahrtrichtung' : 'phys-af-vorzeichen', (g.m * (G - s * g.a)) / G)
      add('phys-af-a-vergessen', g.m)
      add('phys-af-anzeige-newton', g.m * (G + s * g.a))
      break
    }
    case 'af:beschleunigung':
      add('phys-af-gewicht-nicht-abgezogen', (g.mA / g.m) * G)
      add('phys-af-falsche-masse', (Math.abs(g.mA - g.m) / g.mA) * G)
      add('phys-kb-kehrwert', (g.m / Math.abs(g.mA - g.m)) * G)
      break
    case 'af:fahrt': {
      const k = p.a1!
      const up = aUpOf(k)
      const a = rideAccel(p)
      lift(g.m, a, k, up)
      const carried = (rule: string, a2: number) => add(rule, g.m * (G + (up ? a2 : -a2)))
      if (isBrake(k)) {
        carried('phys-bew-halb-vergessen', (g.v * g.v) / g.s)
        carried('phys-bew-quadrat-vergessen', g.v / (2 * g.s))
        if (g.vk) carried('phys-bew-nicht-umgerechnet', (g.vk * g.vk) / (2 * g.s))
      } else {
        carried('phys-bew-mal-statt-geteilt', g.v * g.t)
        carried('phys-bew-kehrwert', g.t / g.v)
        if (g.vk) carried('phys-bew-nicht-umgerechnet', g.vk / g.t)
      }
      break
    }
    case 'af:gegengewicht': {
      const up = p.a1 === 'auf'
      const a = (Math.abs(g.mG - g.mK) / (g.mG + g.mK)) * G
      lift(g.m, a, null, up)
      add('phys-af-kabinenmasse', g.mK * (G + (up ? a : -a)))
      break
    }
    case 'af:max':
      add('phys-af-gewicht-nicht-abgezogen', g.Fmax / g.m)
      add('phys-rb-masse-nicht-geteilt', g.Fmax - g.m * G)
      add('phys-kb-masse-nicht-kg', g.Fmax / g.mShown - G)
      break
    case 'af:notbremse': {
      const a = (g.v * g.v) / (2 * g.s)
      add('phys-af-vielfaches-ohne-gewicht', a / G)
      add('phys-af-fahrtrichtung', 1 - a / G)
      add('phys-bew-halb-vergessen', 1 + (g.v * g.v) / (G * g.s))
      add('phys-bew-quadrat-vergessen', 1 + g.v / (2 * G * g.s))
      break
    }
    case 'tr:kraft':
      add('phys-af-traegheit-gewicht', g.m * G)
      add('phys-kb-mal-geteilt', g.m / g.a)
      add('phys-af-waagerecht-g', g.m * (G + g.a))
      add('phys-kb-masse-nicht-kg', 1000 * g.m * g.a)
      break
    case 'tr:beschl':
      add('phys-kb-mal-geteilt', g.F * g.m)
      add('phys-kb-kehrwert', g.m / g.F)
      add('phys-kb-g-eingemischt', g.F / (g.m * G))
      add('phys-kb-masse-nicht-kg', g.F / g.m / 1000)
      break
    case 'tr:lot':
      if (p.a1 === 'winkel') {
        add('phys-af-sin-statt-tan', Math.asin(g.a / G) / RAD)
        add('phys-af-tan-kehrwert', Math.atan(G / g.a) / RAD)
        add('phys-zer-sin-cos', Math.acos(g.a / G) / RAD)
        add('phys-zer-bogenmass', Math.atan(g.a / G))
      } else {
        add('phys-af-sin-statt-tan', G * Math.sin(g.varphi * RAD))
        add('phys-af-tan-kehrwert', G / Math.tan(g.varphi * RAD))
        add('phys-zer-sin-cos', G * Math.cos(g.varphi * RAD))
        add('phys-zer-bogenmass', G * Math.tan(g.varphi))
      }
      break
    case 'tr:ladung':
      if (p.a1 === 'amax') {
        add('phys-rol-gleit-statt-haft', g.muG * G)
        add('phys-rb-masse-nicht-geteilt', g.muH * g.m * G)
        add('phys-rb-mu-vergessen', G)
      } else if (p.a1 === 'rutscht') {
        add('phys-rol-haft-gleich-last', g.m * g.a)
        add('phys-rol-haft-gleit', g.muH * g.m * G)
      } else {
        add('phys-rol-haft-maximal', g.muH * g.m * G)
        add('phys-rol-gleit-statt-haft', g.muG * g.m * G)
      }
      break
    case 'tr:bremsweg':
      add('phys-bew-halb-vergessen', (g.v * g.v) / (g.muH * G))
      add('phys-bew-quadrat-vergessen', g.v / (2 * g.muH * G))
      add('phys-rb-masse-nicht-geteilt', (g.v * g.v) / (2 * g.muH * g.m * G))
      add('phys-bew-nicht-umgerechnet', (g.vk * g.vk) / (2 * g.muH * G))
      break
    case 'tr:lotseil': {
      const a = g.v / g.t
      add('phys-zer-betraege-addiert', g.m * (G + a))
      add('phys-af-a-vergessen', g.m * G)
      add('phys-kb-masse-nicht-kg', 1000 * g.m * Math.hypot(G, a))
      break
    }
  }
  return out
}

describe('Aufzug und Trägheitskräfte: Gegenprobe aus dem Text', () => {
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

  it('Richtung der Beschleunigung: nach oben genau beim Anfahren nach oben und beim Bremsen nach unten; Entscheidung passt zu μ_H g', () => {
    let dirs = 0
    let decisions = 0
    for (const level of LEVELS)
      for (const calc of all(level, 120)) {
        const p = parsed(calc)
        const dir = calc.task.steps.find((s) => s.id === 'richtung')
        if (dir && p.kind === 'af') {
          const right = dir.choices.find((c) => c.correct)!.content
          expect(right, calc.form).toBe(aUpOf(p.a1!) ? 'Nach oben.' : 'Nach unten.')
          const travelWrong = dir.choices.find((c) => c.errorRuleId === 'phys-af-fahrtrichtung')
          // nach der Fahrtrichtung geurteilt gibt es nur beim Bremsen, dann zeigt es in Fahrtrichtung
          if (travelWrong) expect(isBrake(p.a1!), calc.form).toBe(true)
          dirs++
        }
        const dec = calc.task.steps.find((s) => s.id === 'entscheidung')
        if (dec) {
          const slides = p.g.a > p.g.muH * G
          expect(dec.choices.find((c) => c.correct)!.content.startsWith(slides ? 'Ja' : 'Nein'), calc.form).toBe(true)
          expect(p.a1, calc.form).toBe(slides ? 'rutscht' : 'haftet')
          expect(dec.choices.filter((c) => c.content.startsWith('Ja')).length, calc.form).toBe(2)
          decisions++
        }
      }
    expect(dirs).toBeGreaterThan(60)
    expect(decisions).toBeGreaterThan(20)
  })

  it('Zwischenschritte mit Zahl: richtige und falsche Werte der Beschleunigung, Trägheitskraft und Haftreibung mit eigener Rechnung', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of all(level, 120)) {
        const p = parsed(calc)
        const g = p.g
        for (const st of calc.task.steps.slice(0, -1)) {
          if (!st.established || !st.choices.some((c) => valueOfChoice(c.content) !== null && /\d/.test(c.content))) continue
          const right = valueOfChoice(st.choices.find((c) => c.correct)!.content)
          if (right === null) continue
          let want: number | null = null
          if (st.id === 'beschleunigung') want = p.kind === 'af' && p.variant === 'gegengewicht' ? (Math.abs(g.mG - g.mK) / (g.mG + g.mK)) * G : rideAccel(p)
          if (st.id === 'traegheit') want = g.m * g.a
          if (st.id === 'haftmax') want = g.muH * g.m * G
          if (want === null) continue
          expect(Math.abs(right - want) / want, `${calc.form} ${st.id}`).toBeLessThan(0.006)
          checked++
        }
      }
    expect(checked).toBeGreaterThan(100)
  })
})

// ---------------------------------------------------------------- Bild

const vec = (a: ForceArrow): Pt => ({ x: Math.cos(a.angle * RAD) * a.length, y: Math.sin(a.angle * RAD) * a.length })
const sumOf = (arrows: readonly ForceArrow[]) => arrows.reduce((s, a) => ({ x: s.x + vec(a).x, y: s.y + vec(a).y }), { x: 0, y: 0 })
const accelOf = (calc: Calc): ForceAccel => calc.task.resultForces!.accel!
const MIN = 14

function boxesOverlap(a: ForceArrow, b: ForceArrow): boolean {
  const ha = labelHalf(a.tex)
  const hb = labelHalf(b.tex)
  return Math.abs(a.label.x - b.label.x) < ha.x + hb.x - 1 && Math.abs(a.label.y - b.label.y) < ha.y + hb.y - 1
}
function inView(fig: ForceFigure, p: Pt) {
  return p.x >= fig.view.x - 1 && p.x <= fig.view.x + fig.view.w + 1 && p.y >= fig.view.y - 1 && p.y <= fig.view.y + fig.view.h + 1
}

describe('Aufzug und Trägheitskräfte: Bild „Aufzug und Trägheitskraft“', () => {
  it('in den Schritten nur das Gegebene: kein Regler, nur die Gewichtskraft, das Lot hängt senkrecht', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 60))
        for (const st of calc.task.steps) {
          if (!st.forces) continue
          expect(st.forces.accel, calc.form).toBeUndefined()
          expect(st.forces.arrows.map((a) => a.id), `${calc.form} ${st.id}`).toEqual(['fg'])
          expect(st.forces.props.some((p) => p.kind === 'motion' && p.tex === 'a'), calc.form).toBe(false)
          const rope = st.forces.props.find((p) => p.kind === 'rope')
          if (calc.form.startsWith('tr:2:lot') || calc.form.startsWith('tr:3:lotseil')) {
            expect(rope && rope.kind === 'rope' && Math.abs(rope.points[0].x - rope.points[1].x) < 1e-9, calc.form).toBe(true)
          }
        }
  })

  it('Ergebnis: Regler bei der Beschleunigung der Aufgabe, Längen im Verhältnis der Beträge, von außen Summe der Pfeile = m a', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of all(level, 80)) {
        const accel = accelOf(calc)
        expect(accel, calc.form).toBeDefined()
        expect(accel.a, calc.form).toBeGreaterThanOrEqual(accel.min)
        expect(accel.a, calc.form).toBeLessThanOrEqual(accel.max)
        const fig = accelAt(accel, accel.a, 'aussen')
        const f = accelForces(accel.spec, accel.a)
        const fg = fig.arrows.find((a) => a.id === 'fg')!
        expect(fg.angle).toBe(270)
        // keine Pfeile unter der kleinsten Länge: dann ist die Summe der Pfeile m a im Maßstab von F_G
        if (fig.arrows.every((a) => a.length > MIN + 1e-9)) {
          const sum = sumOf(fig.arrows)
          const lift = isVertical(accel.spec.scene)
          const want = (fg.length * accel.a) / G
          const fx = lift ? 0 : accel.spec.scene === 'kiste' && f.state === 'rutscht' ? (Math.sign(accel.a) * fg.length * f.friction) / f.FG : want
          expect(Math.abs(sum.x - fx), `${calc.form} x`).toBeLessThan(0.05)
          expect(Math.abs(sum.y - (lift ? want : 0)), `${calc.form} y`).toBeLessThan(0.05)
          checked++
        }
      }
    expect(checked).toBeGreaterThan(150)
  })

  it('im beschleunigten System kommt die Trägheitskraft dazu (gestrichelt, gegen a), dann heben sich alle Pfeile auf', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of all(level, 80)) {
        const accel = accelOf(calc)
        const f = accelForces(accel.spec, accel.a)
        const fig = accelAt(accel, accel.a, 'innen')
        const ft = fig.arrows.find((a) => a.id === 'ft')!
        expect(ft.inertial, calc.form).toBe(true)
        const lift = isVertical(accel.spec.scene)
        expect(ft.angle, calc.form).toBe(lift ? (accel.a > 0 ? 270 : 90) : accel.a > 0 ? 180 : 0)
        if (f.state === 'rutscht' || fig.arrows.some((a) => a.length <= MIN + 1e-9)) continue
        const sum = sumOf(fig.arrows)
        expect(Math.hypot(sum.x, sum.y), calc.form).toBeLessThan(0.05)
        checked++
      }
    expect(checked).toBeGreaterThan(150)
  })

  it('Regler: Waage zeigt F_N / g, Lot unter tan φ = a / g, Kiste haftet genau bis μ_H g, Waage 0 im freien Fall', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 50)) {
        const accel = accelOf(calc)
        const spec = accel.spec
        for (let i = 0; i <= 10; i++) {
          const a = accel.min + ((accel.max - accel.min) * i) / 10
          const f = accelForces(spec, a)
          const readout = accelReadout(accel, a, i % 2 === 0 ? 'aussen' : 'innen')
          for (const line of readout.lines) expect(latexProblem(line, { checkUgly: false }), `${calc.form}: ${line}`).toBeNull()
          expect(readout.words, calc.form).not.toMatch(/undefined|NaN/)
          if (spec.scene === 'person') expect(Math.abs(f.reading - Math.max(0, spec.m * (G + a)) / G), calc.form).toBeLessThan(1e-9)
          if (spec.scene === 'lot') {
            const fig = accelAt(accel, a, 'aussen')
            const rope = fig.props.find((p) => p.kind === 'rope')!
            if (rope.kind !== 'rope') throw new Error('Faden fehlt')
            const [s, e] = rope.points
            const phi = Math.atan2(Math.abs(e.x - s.x), s.y - e.y) / RAD
            expect(Math.abs(phi - Math.atan(Math.abs(a) / G) / RAD), calc.form).toBeLessThan(0.01)
            // gegen die Beschleunigung: fährt der Wagen schneller (a > 0, nach rechts), hängt die Kugel links
            if (Math.abs(a) > 0.05) expect(Math.sign(e.x - s.x), calc.form).toBe(-Math.sign(a))
          }
        }
        if (spec.scene === 'kiste') {
          const lim = spec.muH! * G
          expect(accelForces(spec, lim * 0.999).state, calc.form).toBe('haftet')
          expect(accelForces(spec, lim * 1.001).state, calc.form).toBe('rutscht')
          expect(accelForces(spec, -lim * 1.001).state, calc.form).toBe('rutscht')
        }
        if (spec.scene === 'person' && accel.min <= -G) expect(accelForces(spec, -G).state).toBe('schwerelos')
      }
  })

  it('fester Ausschnitt: bei jeder Beschleunigung, in beiden Sichten und während der Fahrt liegen Pfeile und Namen im Bild', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 30)) {
        const accel = accelOf(calc)
        const view = accelView(accel)
        for (let i = 0; i <= 8; i++)
          for (const frame of ['aussen', 'innen'] as const) {
            const a = accel.min + ((accel.max - accel.min) * i) / 8
            const fig = { ...accelAt(accel, a, frame), view }
            for (const ar of fig.arrows) {
              expect(inView(fig, ar.from) && inView(fig, tipOf(ar)), `${calc.form} ${ar.id} bei a = ${a}`).toBe(true)
              expect(inView(fig, ar.label), `${calc.form} Name ${ar.id}`).toBe(true)
            }
          }
        if (accel.ride !== undefined)
          for (let k = 0; k <= 10; k++) {
            const st = rideState(accel, k / 10)
            const fig = { ...accelAt(accel, st.a, 'aussen', st.yc), view }
            for (const ar of fig.arrows) expect(inView(fig, tipOf(ar)) && inView(fig, ar.label), `${calc.form} Fahrt ${k}`).toBe(true)
          }
      }
  })

  it('Namen überdecken sich nicht (Ergebnis bei der Beschleunigung der Aufgabe, beide Sichten)', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 60)) {
        const accel = accelOf(calc)
        for (const frame of ['aussen', 'innen'] as const) {
          const arrows = accelAt(accel, accel.a, frame).arrows
          for (let i = 0; i < arrows.length; i++) for (let j = i + 1; j < arrows.length; j++) expect(boxesOverlap(arrows[i], arrows[j]), `${calc.form} ${frame} ${arrows[i].id}/${arrows[j].id}`).toBe(false)
        }
      }
  })

  it('Bildunterschrift nennt „Fahrt abspielen“ nur, wo es den Knopf gibt; Lasten am Seil ohne Aufzugsschacht', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 80)) {
        const accel = accelOf(calc)
        expect(accel.caption.includes('Fahrt abspielen'), calc.form).toBe(accel.ride !== undefined)
        if (calc.form.startsWith('af:3:max')) {
          expect(accel.spec.scene, calc.form).toBe('last')
          expect(accelAt(accel, accel.a, 'aussen').props.some((p) => p.kind === 'pulley' || p.kind === 'wall'), calc.form).toBe(false)
        }
      }
  })

  it('Fahrt abspielen: beginnt und endet in Ruhe am Anfang bzw. Ende des Schachts, anfahren und bremsen mit dem Betrag der Aufgabe', () => {
    let rides = 0
    for (const level of LEVELS)
      for (const calc of all(level, 60)) {
        const accel = accelOf(calc)
        if (accel.ride === undefined) continue
        const up = accel.spec.travel !== 'ab'
        expect(rideState(accel, 0).yc, calc.form).toBeCloseTo(startYc(accel), 9)
        expect(rideState(accel, 1).yc, calc.form).toBeCloseTo(up ? TRAVEL : 0, 9)
        expect(rideState(accel, 1).a).toBe(0)
        expect(rideState(accel, 0.1).a, calc.form).toBeCloseTo((up ? 1 : -1) * accel.ride, 9)
        expect(rideState(accel, 0.5).a).toBe(0)
        expect(rideState(accel, 0.9).a, calc.form).toBeCloseTo((up ? -1 : 1) * accel.ride, 9)
        let last = rideState(accel, 0).yc
        for (let k = 1; k <= 40; k++) {
          const y = rideState(accel, k / 40).yc
          expect(up ? y >= last - 1e-9 : y <= last + 1e-9, calc.form).toBe(true)
          last = y
        }
        rides++
      }
    expect(rides).toBeGreaterThan(30)
  })
})

// ---------------------------------------------------------------- Fehler, Karten, gezielt üben

describe('Aufzug und Trägheitskräfte: Fehler, Karten, gezielt üben', () => {
  it('jeder Fehler kommt vor, steht auf einer Karte der Tätigkeit und im Katalog der Tätigkeit', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const kind of KINDS) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const r of seen) expect(ERRORS, `${r} fehlt in errors`).toContain(r)
    for (const id of ERRORS) {
      expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte`).toBe(true)
      expect(findError(id), id).toBeDefined()
      expect(id.startsWith('phys-af-') || BORROWED.includes(id), `${id} gehört nicht zu „Aufzug“`).toBe(true)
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
          for (const text of [task.note!, task.resultLatex!, ...task.steps.flatMap((st) => [st.question, ...st.choices.map((ch) => ch.content)])]) expect(text, calc.form).not.toMatch(/(^|[^\\])(mathrm|text|frac|varphi|mu|sin|cos|tan|sqrt)\{/)
          expectRenderable(task.resultForces!.accel!.caption, calc.form)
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

  it('„Warum ist das falsch?“ verrät nicht die richtige Formel des Schritts', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 80))
        for (const s of calc.task.steps) {
          const right = s.choices.find((c) => c.correct)!.content
          if (!right.startsWith('$') || !right.endsWith('$') || /\d/.test(right)) continue
          const rhs = right.slice(1, -1).split('=').slice(1).join('=').trim()
          if (rhs.length < 4) continue
          for (const c of s.choices) if (!c.correct) expect(c.whyWrong!.detailed.includes(rhs), `${calc.form} ${s.id} ${c.errorRuleId}`).toBe(false)
        }
  })

  it('Fehler je Stufe: jeder Fehler der Liste einer Stufe kommt in dieser Stufe vor, und jeder, der vorkommt, steht in der Liste', () => {
    for (const level of LEVELS)
      for (const g of AUFZUG_GENERATORS) {
        const seen = new Set<string>()
        for (const calc of calcs(level, 300, g.kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
        for (const r of LEVEL_RULES[g.kind][level]) expect(seen.has(r), `${g.kind} Stufe ${level}: ${r} kommt nicht vor`).toBe(true)
        for (const r of seen) expect(LEVEL_RULES[g.kind][level], `${g.kind} Stufe ${level}: ${r} fehlt in der Liste`).toContain(r)
      }
  })

  it('gezielt üben: zu jedem Fehler eine Aufgabe, in der er sicher als Antwort steht, in jeder Stufe seiner Liste', () => {
    for (const rule of ERRORS) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`af-fokus:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(ruleIdsOf(calc.task.steps), rule).toContain(rule)
    }
    for (const g of AUFZUG_GENERATORS)
      for (const level of LEVELS)
        for (const rule of LEVEL_RULES[g.kind][level])
          for (let i = 0; i < 8; i++) {
            const calc = g.generate(level, createRng(`af-fokus:${g.kind}:${level}:${rule}:${i}`), { level, seed: 0 }, rule)
            expect(calc, `${g.kind} ${level} ${rule}`).not.toBeNull()
            expect(ruleIdsOf(calc!.task.steps), `${g.kind} ${level} ${rule}`).toContain(rule)
          }
  })

  it('Karten: Beispiele lassen sich bauen, gehören zur Karte und zeigen ein Bild', () => {
    for (const id of ['phys-aufzug', 'phys-aufzug-seil', 'phys-traegheitskraft', 'phys-traegheit-lot']) {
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
        expect(calc.task.resultForces?.accel, id).toBeDefined()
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
          expect(engine.prepareFree(ref).quantity, `${kind} ${level}`).toBeDefined()
          n++
        }
  })
})

// ---------------------------------------------------------------- Abwechslung, Katalog, Fragen

describe('Aufzug und Trägheitskräfte: Abwechslung, Katalog, Fragen', () => {
  const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === 'aufzug'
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
    expect(course.parts!.find((p) => p.id === 'aufzug')!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-aufzug')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS)
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set(['aufzug']))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe('aufzug')
        else expect(physTopic(COURSE)!.bank.questions.find((q) => q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe('aufzug')
      }
  })

  it('Fragen: Nummern ab 1131 (Hunderter = Stufe), vier je Stufe, Texte lesbar, Denkfehler auf Karten mit Erklärung', () => {
    const topic = physTopic(COURSE)!
    const own = topic.bank.questions.filter((q) => q.part === 'aufzug')
    expect(own.length).toBe(12)
    expect(new Set(topic.bank.questions.map((q) => q.no)).size).toBe(topic.bank.questions.length)
    for (const q of own) {
      expect(q.no % 100, q.id).toBeGreaterThan(30)
      expect(q.no % 100, q.id).toBeLessThanOrEqual(40)
      expect(Math.floor(q.no / 100) % 10, q.id).toBe(q.level)
      expectRenderable(q.prompt, q.id)
      expectRenderable(q.explanation.detailed, q.id)
      if (q.kind === 'single') for (const o of [q.correct, ...q.wrong]) expectRenderable(o.text, q.id)
      if (q.kind === 'multi') for (const o of [...q.correct, ...q.wrong]) expect(o.text.trim().endsWith('.'), o.text).toBe(true)
      if (q.kind === 'single' || q.kind === 'multi') for (const w of q.wrong) expect(w.why, `${q.id} ${w.id}`).toBeDefined()
    }
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBe(4)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    const mis = topic.misconceptions.filter((m) => /^phys-mis-(aufzug|traegheit|lot|ladung|gegengewicht)-/.test(m.id)).map((m) => m.id)
    expect(mis.length).toBe(12)
    for (const id of mis) {
      expect(onCards.has(id), id).toBe(true)
      expect(topic.misconceptions.find((m) => m.id === id)?.why.detailed, id).toBeTruthy()
      expect(own.some((q) => (q.kind === 'single' || q.kind === 'multi') && q.wrong.some((w) => w.misconception === id)), `${id} kommt in keiner Frage vor`).toBe(true)
    }
  })
})
