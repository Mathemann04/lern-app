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
import { CIRCLE_R, LEAVE, MIN_CIRCLE_ARROW, bodyAt, circleAt, circleForces, circleReadout, circleView, spinState, vLimitOf } from './circular.ts'
import { PHYS_CALCS, physCardExample, physCourseEngine, physTopic } from './engine.ts'
import { PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { type ForceArrow, type ForceCircle, type ForceFigure, type Pt, labelHalf, tipOf } from './forces.ts'
import { KREIS_GENERATORS, KV_LEVEL_RULES, ZP_LEVEL_RULES } from './generators/kreis.ts'

// M10 Schritt 3d-2: Baustein „Kreisbewegung“ der Tätigkeit „Kräfte“. Gegenprobe: Die Angaben werden aus dem Aufgabentext gelesen und mit
// eigenen Formeln nachgerechnet; jeder falsche Wert im letzten Schritt hat den Wert seines Fehlers. Dazu das Bild „Kreisbewegung“ (in den
// Schritten nur Bahn, Körper, Radius und v; beim Ergebnis die Kraft zur Mitte im Verhältnis, mitbewegt mit der Zentrifugalkraft, Summe 0;
// reicht die Kraft nicht, rutscht bzw. reißt es genau über der Grenze; fester Ausschnitt; Abspielen), Texte, Fehler auf Karten, gezielt
// üben, frei, Abwechslung und Fragen.

const COURSE = 'phys-kraefte'
const LEVELS: readonly Level[] = [1, 2, 3]
const KINDS = KREIS_GENERATORS.map((g) => g.kind)
const LEVEL_RULES: Readonly<Record<string, Readonly<Record<Level, readonly string[]>>>> = { zentripetal: ZP_LEVEL_RULES, kurve: KV_LEVEL_RULES }
const G = 9.81
const BORROWED = [
  'phys-kb-masse-nicht-kg',
  'phys-kb-grenzfall',
  'phys-bew-nicht-umgerechnet',
  'phys-bew-wurzel-vergessen',
  'phys-bew-faktor-linear',
  'phys-bew-faktor-kehrwert',
  'phys-bew-faktor-quadrat',
  'phys-rol-gleit-statt-haft',
  'phys-rb-mu-vergessen',
]
const OWN = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-kr-'))
const ERRORS = [...new Set(KREIS_GENERATORS.flatMap((g) => g.errors))]

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\^circ\^|\$\{/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((613 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
const kindOf = (ref: { level: Level; seed: number }) => {
  const g = PHYS_CALCS.generatorOf(COURSE, ref)
  return g?.part === 'kreis' ? g.kind : undefined
}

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

const SI: Readonly<Record<string, number>> = { N: 1, kN: 1000, kg: 1, g: 0.001, t: 1000, m: 1, 'm/s': 1, 'km/h': 1 / 3.6, 'm/s^2': 1, s: 1, 'U/min': 1 / 60 }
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
  return /^-?[\d{},]+$/.test(t) ? num(t) : null
}
// Zeichen ohne LaTeX: „\mu_\mathrm{H}“ → „muH“, „F_\mathrm{S,max}“ → „FS,max“, „\mu_{\mathrm{H},1}“ → „muH,1“
const symOf = (tex: string) => tex.replace(/\\mathrm\{([^}]*)\}/g, '$1').replace(/[\\_{}\s]/g, '')
// Angaben „$Zeichen = Wert$“; Geschwindigkeit in km/h und Masse auch als angezeigte Zahl (vk, mShown)
function givens(text: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const seg of text.matchAll(/\$([^$]+)\$/g)) {
    const parts = seg[1].split(' = ')
    if (parts.length !== 2) continue
    const value = amountOf(parts[1])
    if (value === null) continue
    const key = symOf(parts[0])
    if (!(key in out)) out[key] = value
    if ((key === 'v' || key === 'v1') && parts[1].includes('km/h')) out.vk = num(parts[1].split('\\,')[0])
    if (key === 'm') out.mShown = num(parts[1].split('\\,')[0])
    if (key === 'n') out.nShown = num(parts[1].split('\\,')[0])
  }
  return out
}
const resultOf = (latex: string) => amountOf(latex.split(' = ').at(-1)!)!
const lastOf = (calc: Calc): GuidedStep => calc.task.steps.at(-1)!
const ruleIdsOf = (steps: readonly GuidedStep[]) => [...new Set(steps.flatMap((s) => s.choices.flatMap((c) => (c.errorRuleId ? [c.errorRuleId] : []))))]
const valueOfChoice = (content: string) => amountOf(content.replace(/^\$|\$$/g, '').split(' = ').at(-1)!)

type Parsed = { readonly kind: string; readonly variant: string; readonly a1?: string; readonly a2?: string; readonly a3?: string; readonly g: Record<string, number>; readonly note: string }
function parsed(calc: Calc): Parsed {
  const [kind, , variant, a1, a2, a3] = calc.form.split(':')
  return { kind, variant, a1, a2, a3, g: givens(calc.task.note!), note: calc.task.note! }
}
const radiusOf = (g: Record<string, number>) => g.r ?? g.d / 2
// Geschwindigkeit im Umlauf: aus der Umlaufzeit oder der Drehzahl
const orbitSpeed = (g: Record<string, number>) => (g.T !== undefined ? (2 * Math.PI * radiusOf(g)) / g.T : 2 * Math.PI * radiusOf(g) * g.n)
// Faktor aus dem Text der Faktorfrage
function factorOf(note: string): number {
  if (note.includes('doppelt so groß')) return 2
  if (note.includes('dreimal so groß')) return 3
  if (note.includes('$1{,}5$-mal so groß')) return 1.5
  if (note.includes('halb so groß')) return 0.5
  throw new Error(`kein Faktor in ${note}`)
}

// erwartetes Ergebnis mit eigenen Formeln (in SI; Drehzahl in Umdrehungen je Sekunde, Faktor ohne Einheit)
function expected(calc: Calc): number {
  const p = parsed(calc)
  const g = p.g
  switch (`${p.kind}:${p.variant}`) {
    case 'kr:beschleunigung':
      return (g.v * g.v) / g.r
    case 'kr:kraft':
    case 'kr-k:haftkraft':
    case 'kr-k:fahrgast':
      return (g.m * g.v * g.v) / g.r
    case 'kr:umlauf': {
      const v = orbitSpeed(g)
      expect(p.a1, calc.form).toBe(g.T !== undefined ? 'T' : 'n')
      expect(p.a3 === 'd', calc.form).toBe(g.d !== undefined)
      return p.a2 === 'a' ? (v * v) / radiusOf(g) : (g.m * v * v) / radiusOf(g)
    }
    case 'kr:seilmax':
      return Math.sqrt((g['FS,max'] * g.r) / g.m)
    case 'kr:faktor': {
      const k = factorOf(p.note)
      return p.a1 === 'v' ? k * k : p.a1 === 'r' ? 1 / k : k
    }
    case 'kr:reissen':
      return 2 * Math.PI * Math.sqrt((g.m * g.r) / g['FS,max'])
    case 'kr:mitbewegt': {
      const v = 2 * Math.PI * g.r * g.n
      return (g.m * v * v) / g.r
    }
    case 'kr-k:vmax':
      return Math.sqrt(g.muH * G * g.r)
    case 'kr-k:radius':
      return (g.v * g.v) / (g.muH * G)
    case 'kr-k:mu':
      return (g.v * g.v) / (G * g.r)
    case 'kr-k:scheibe':
      return p.a1 === 'n' ? Math.sqrt((g.muH * G) / g.r) / (2 * Math.PI) : (g.muH * G) / (2 * Math.PI * g.n) ** 2
    case 'kr-k:nass':
      return g.v1 * Math.sqrt(g['muH,2'] / g['muH,1'])
  }
  throw new Error(`unbekannte Form ${calc.form}`)
}

// Werte der Fehler im letzten Schritt, je Regel (eigene Formeln)
function wrongValues(calc: Calc): Record<string, number[]> {
  const p = parsed(calc)
  const g = p.g
  const out: Record<string, number[]> = {}
  const add = (rule: string, v: number) => (out[rule] ??= []).push(v)
  switch (`${p.kind}:${p.variant}`) {
    case 'kr:beschleunigung':
      add('phys-kr-v-statt-v2', g.v / g.r)
      add('phys-kr-mal-r', g.v * g.v * g.r)
      add('phys-kr-kehrwert', g.r / (g.v * g.v))
      break
    case 'kr:kraft':
    case 'kr-k:haftkraft':
    case 'kr-k:fahrgast':
      add('phys-kr-v-statt-v2', (g.m * g.v) / g.r)
      add('phys-kr-mal-r', g.m * g.v * g.v * g.r)
      add('phys-kr-gewicht', g.m * G)
      add('phys-kr-kehrwert', (g.m * g.r) / (g.v * g.v))
      add('phys-kb-masse-nicht-kg', (g.mShown * g.v * g.v) / g.r)
      break
    case 'kr:umlauf': {
      const r = radiusOf(g)
      const v = orbitSpeed(g)
      const m = p.a2 === 'a' ? 1 : g.m
      const f = (vv: number, rr: number) => (m * vv * vv) / rr
      add('phys-kr-v-statt-v2', (m * v) / r)
      add('phys-kr-mal-r', m * v * v * r)
      add('phys-kr-durchmesser', f(2 * v, 2 * r))
      if (g.T !== undefined) {
        add('phys-kr-2pi-vergessen', f(r / g.T, r))
        add('phys-kr-kehrwert', f(g.T / (2 * Math.PI * r), r))
      } else {
        add('phys-kr-2pi-vergessen', f(r * g.n, r))
        add('phys-kr-drehzahl-minuten', f(2 * Math.PI * r * g.nShown, r))
      }
      add('phys-kb-masse-nicht-kg', (g.mShown * v * v) / r)
      break
    }
    case 'kr:seilmax': {
      const F = g['FS,max']
      add('phys-bew-wurzel-vergessen', (F * g.r) / g.m)
      add('phys-kr-mal-r', Math.sqrt(F / (g.m * g.r)))
      add('phys-kr-kehrwert', Math.sqrt((g.m * g.r) / F))
      add('phys-kb-masse-nicht-kg', Math.sqrt((F * g.r) / g.mShown))
      break
    }
    case 'kr:faktor': {
      const k = factorOf(p.note)
      if (p.a1 === 'v') {
        add('phys-bew-faktor-linear', k)
        add('phys-bew-faktor-kehrwert', 1 / (k * k))
      } else if (p.a1 === 'r') {
        add('phys-bew-faktor-kehrwert', k)
        add('phys-bew-faktor-quadrat', 1 / (k * k))
      } else {
        add('phys-bew-faktor-kehrwert', 1 / k)
        add('phys-bew-faktor-quadrat', k * k)
      }
      break
    }
    case 'kr:reissen': {
      const F = g['FS,max']
      add('phys-kr-2pi-vergessen', Math.sqrt((g.m * g.r) / F))
      add('phys-bew-wurzel-vergessen', (2 * Math.PI * g.m * g.r) / F)
      add('phys-kr-kehrwert', 2 * Math.PI * Math.sqrt(F / (g.m * g.r)))
      add('phys-kb-masse-nicht-kg', 2 * Math.PI * Math.sqrt((g.mShown * g.r) / F))
      break
    }
    case 'kr:mitbewegt': {
      const v = 2 * Math.PI * g.r * g.n
      const F = (g.m * v * v) / g.r
      add('phys-kr-beide-systeme', 2 * F)
      add('phys-kr-v-statt-v2', (g.m * v) / g.r)
      add('phys-kr-2pi-vergessen', (g.m * (g.r * g.n) ** 2) / g.r)
      add('phys-kr-drehzahl-minuten', (g.m * (2 * Math.PI * g.r * g.nShown) ** 2) / g.r)
      break
    }
    case 'kr-k:vmax':
      add('phys-bew-wurzel-vergessen', g.muH * G * g.r)
      add('phys-rol-gleit-statt-haft', Math.sqrt(g.muG * G * g.r))
      add('phys-kr-masse-nicht-gekuerzt', Math.sqrt(g.muH * g.m * G * g.r))
      add('phys-kr-mal-r', Math.sqrt((g.muH * G) / g.r))
      break
    case 'kr-k:radius':
      add('phys-kr-v-statt-v2', g.v / (g.muH * G))
      add('phys-kr-wie-bremsweg', (g.v * g.v) / (2 * g.muH * G))
      add('phys-kr-kehrwert', (g.muH * G) / (g.v * g.v))
      add('phys-bew-nicht-umgerechnet', (g.vk * g.vk) / (g.muH * G))
      break
    case 'kr-k:mu':
      add('phys-kr-v-statt-v2', g.v / (G * g.r))
      add('phys-kr-kehrwert', (G * g.r) / (g.v * g.v))
      add('phys-kr-mal-r', (g.v * g.v * g.r) / G)
      add('phys-bew-nicht-umgerechnet', (g.vk * g.vk) / (G * g.r))
      break
    case 'kr-k:scheibe':
      if (p.a1 === 'n') {
        const n = Math.sqrt((g.muH * G) / g.r) / (2 * Math.PI)
        add('phys-kr-2pi-vergessen', Math.sqrt((g.muH * G) / g.r))
        add('phys-bew-wurzel-vergessen', (g.muH * G) / g.r / (2 * Math.PI))
        add('phys-kr-kehrwert', Math.sqrt(g.r / (g.muH * G)) / (2 * Math.PI))
        add('phys-kr-drehzahl-minuten', n / 60)
      } else {
        const r = (g.muH * G) / (2 * Math.PI * g.n) ** 2
        add('phys-kr-2pi-vergessen', (g.muH * G) / (g.n * g.n))
        add('phys-kr-v-statt-v2', (g.muH * G) / (2 * Math.PI * g.n))
        add('phys-kr-kehrwert', (2 * Math.PI * g.n) ** 2 / (g.muH * G))
        add('phys-kr-drehzahl-minuten', r / 3600)
      }
      break
    case 'kr-k:nass': {
      const q = g['muH,2'] / g['muH,1']
      add('phys-bew-faktor-linear', g.v1 * q)
      add('phys-bew-faktor-kehrwert', g.v1 / Math.sqrt(q))
      add('phys-bew-faktor-quadrat', g.v1 * q * q)
      break
    }
  }
  return out
}

describe('Kreisbewegung: Gegenprobe aus dem Text', () => {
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
            options.some((v) => Math.abs(got - v) <= 0.006 * Math.abs(v) + 1e-9),
            `${calc.form} ${c.errorRuleId}: ${got}, erwartet ${options.map((v) => v.toPrecision(4)).join(' oder ')}`,
          ).toBe(true)
          checked++
        }
      }
    expect(checked).toBeGreaterThan(800)
  })

  it('Zwischenschritte: Bahngeschwindigkeit aus Umlaufzeit oder Drehzahl mit eigener Rechnung', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of all(level, 120)) {
        const st = calc.task.steps.find((s) => s.id === 'geschwindigkeit')
        if (!st) continue
        const g = parsed(calc).g
        const right = valueOfChoice(st.choices.find((c) => c.correct)!.content)!
        const want = calc.form.startsWith('kr:3:mitbewegt') ? 2 * Math.PI * g.r * g.n : orbitSpeed(g)
        expect(Math.abs(right - want) / want, calc.form).toBeLessThan(0.006)
        checked++
      }
    expect(checked).toBeGreaterThan(40)
  })

  it('Richtung: Beschleunigung zur Mitte, Zentrifugalkraft nach außen; Kraft zur Mitte nennt das, was hält', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of all(level, 120)) {
        const dir = calc.task.steps.find((s) => s.id === 'richtung')
        if (!dir) continue
        const right = dir.choices.find((c) => c.correct)!.content
        expect(right, calc.form).toBe(calc.form.includes('fahrgast') ? 'Nach außen, von der Kurvenmitte weg.' : 'Zur Mitte des Kreises.')
        checked++
      }
    expect(checked).toBeGreaterThan(40)
  })
})

// ---------------------------------------------------------------- Bild

const RAD = Math.PI / 180
const vec = (a: ForceArrow): Pt => ({ x: Math.cos(a.angle * RAD) * a.length, y: Math.sin(a.angle * RAD) * a.length })
const circleOf = (calc: Calc): ForceCircle => calc.task.resultForces!.circle!

function boxesOverlap(a: ForceArrow, b: ForceArrow): boolean {
  const ha = labelHalf(a.tex)
  const hb = labelHalf(b.tex)
  return Math.abs(a.label.x - b.label.x) < ha.x + hb.x - 1 && Math.abs(a.label.y - b.label.y) < ha.y + hb.y - 1
}
function inView(view: ForceFigure['view'], p: Pt) {
  return p.x >= view.x - 1 && p.x <= view.x + view.w + 1 && p.y >= view.y - 1 && p.y <= view.y + view.h + 1
}

describe('Kreisbewegung: Bild „Kreisbewegung“', () => {
  it('in den Schritten nur das Gegebene: kein Regler, keine Kräfte, Körper auf dem Kreis', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 60))
        for (const st of calc.task.steps) {
          if (!st.forces) continue
          expect(st.forces.circle, calc.form).toBeUndefined()
          expect(st.forces.arrows.length, `${calc.form} ${st.id}`).toBe(0)
          expect(st.forces.props.some((p) => p.kind === 'motion' && p.tex === 'v'), calc.form).toBe(true)
          expect(st.forces.props.some((p) => p.kind === 'motion' && p.tex === 'a_r'), calc.form).toBe(false)
        }
  })

  it('Ergebnis: Regler bei der Geschwindigkeit der Aufgabe, die Kraft reicht gerade, Kraft zur Mitte im Verhältnis', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const calc of all(level, 80)) {
        const circle = circleOf(calc)
        expect(circle, calc.form).toBeDefined()
        expect(circle.v, calc.form).toBeGreaterThan(0)
        expect(circle.v, calc.form).toBeLessThanOrEqual(circle.max)
        const f = circleForces(circle.spec, circle.v)
        expect(f.state, calc.form).toBe('kreist')
        // Aufgaben an der Grenze: Haftreibung bzw. Schnur reicht genau
        if (/vmax|radius|:mu|scheibe|nass|seilmax|reissen/.test(calc.form)) expect(Math.abs(f.need / f.limit - 1), calc.form).toBeLessThan(1e-6)
        const fig = circleAt(circle, circle.v, 'aussen')
        const arrows = fig.arrows
        expect(arrows.map((a) => a.id), calc.form).toEqual(['f'])
        // zur Mitte: vom Körper rechts (Winkel 0) nach links
        expect(arrows[0].angle, calc.form).toBe(180)
        expect(arrows[0].tex, calc.form).toBe(circle.spec.forceTex)
        expect(Math.abs(arrows[0].length - 40), calc.form).toBeLessThan(1e-6)
        expect(fig.props.some((p) => p.kind === 'motion' && p.tex === 'a_r'), calc.form).toBe(true)
        checked++
      }
    expect(checked).toBeGreaterThan(150)
  })

  it('mitbewegt: Zentrifugalkraft gestrichelt nach außen, gleich lang, die Summe ist 0, kein Pfeil für v', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 60)) {
        const circle = circleOf(calc)
        const fig = circleAt(circle, circle.v, 'innen')
        const fz = fig.arrows.find((a) => a.id === 'fz')!
        expect(fz.inertial, calc.form).toBe(true)
        expect(fz.angle, calc.form).toBe(0)
        const sum = fig.arrows.reduce((s, a) => ({ x: s.x + vec(a).x, y: s.y + vec(a).y }), { x: 0, y: 0 })
        expect(Math.hypot(sum.x, sum.y), calc.form).toBeLessThan(1e-6)
        expect(fig.props.some((p) => p.kind === 'motion'), calc.form).toBe(false)
      }
  })

  it('Regler: Längen wachsen mit v², über der Grenze rutscht bzw. reißt es, darunter kreist es', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 50)) {
        const circle = circleOf(calc)
        const spec = circle.spec
        const ref = circleAt(circle, circle.v, 'innen').arrows.find((a) => a.id === 'fz')!.length
        for (let i = 1; i <= 10; i++) {
          const v = (circle.max * i) / 10
          const fz = circleAt(circle, v, 'innen').arrows.find((a) => a.id === 'fz')!
          const want = (ref * v * v) / (circle.v * circle.v)
          expect(Math.abs(fz.length - Math.max(MIN_CIRCLE_ARROW, want)), `${calc.form} v = ${v}`).toBeLessThan(1e-6)
          for (const frame of ['aussen', 'innen'] as const) {
            const r = circleReadout(circle, v, frame)
            for (const line of r.lines) expect(latexProblem(line, { checkUgly: false }), `${calc.form}: ${line}`).toBeNull()
            expect(r.words, calc.form).not.toMatch(/undefined|NaN|\$/)
          }
        }
        const lim = vLimitOf(spec)
        if (Number.isFinite(lim)) {
          expect(circleForces(spec, lim * 0.999).state, calc.form).toBe('kreist')
          expect(circleForces(spec, lim * 1.001).state, calc.form).toBe(spec.scene === 'seil' ? 'reisst' : 'rutscht')
          expect(lim * 1.001, calc.form).toBeLessThan(circle.max)
          const over = circleAt(circle, lim * 1.2, 'aussen')
          if (spec.scene === 'seil') {
            expect(over.arrows.length, calc.form).toBe(0)
            expect(over.props.some((p) => p.kind === 'rope'), calc.form).toBe(false)
          } else expect(over.arrows[0].tex, calc.form).toBe('F_\\mathrm{RH,max}')
        } else expect(circleForces(spec, circle.max).state, calc.form).toBe('kreist')
        expect(circleReadout(circle, 0, 'aussen').state).toBe('ruht')
      }
  })

  it('Abspielen: ein ganzer Umlauf, über der Grenze tangential weg (nicht nach außen)', () => {
    let leaving = 0
    for (const level of LEVELS)
      for (const calc of all(level, 40)) {
        const circle = circleOf(calc)
        expect(spinState(circle, circle.v, 0)).toEqual({ theta: 0, leave: 0 })
        expect(spinState(circle, circle.v, 1)).toEqual({ theta: 360, leave: 0 })
        const half = spinState(circle, circle.v, 0.25)
        const fig = circleAt(circle, circle.v, 'aussen', half)
        // nach einer Viertelrunde oben, die Kraft zeigt nach unten zur Mitte
        expect(fig.arrows[0].angle, calc.form).toBe(270)
        const lim = vLimitOf(circle.spec)
        if (!Number.isFinite(lim)) continue
        const v = lim * 1.2
        const pos = spinState(circle, v, 1)
        expect(pos.theta, calc.form).toBe(0)
        expect(pos.leave, calc.form).toBe(LEAVE)
        const p = bodyAt(pos)
        // Beginn tangential (nach oben, Bewegung gegen den Uhrzeigersinn), nicht längs des Radius
        const q = bodyAt({ ...pos, leave: 0.01 })
        expect(Math.abs(q.x - CIRCLE_R), calc.form).toBeLessThan(1e-4)
        expect(q.y, calc.form).toBeCloseTo(0.01, 6)
        const spec = circle.spec
        if (spec.scene === 'seil' || spec.muG === undefined) {
          // ohne Kraft geradeaus längs der Tangente
          expect(p.x, calc.form).toBeCloseTo(CIRCLE_R, 9)
          expect(p.y, calc.form).toBeCloseTo(LEAVE, 9)
        } else {
          // die Gleitreibung krümmt die Bahn schwächer als den Kreis: Radius im Verhältnis m v²/r zu μ_G m g, die Bahn bleibt außerhalb
          const need = (spec.m * v * v) / spec.r
          expect(pos.bend! / CIRCLE_R, calc.form).toBeCloseTo(need / (spec.muG * spec.m * G), 9)
          expect(pos.bend!, calc.form).toBeGreaterThan(CIRCLE_R)
          let last = CIRCLE_R
          for (let k = 1; k <= 10; k++) {
            const d = Math.hypot(bodyAt({ ...pos, leave: (LEAVE * k) / 10 }).x, bodyAt({ ...pos, leave: (LEAVE * k) / 10 }).y)
            expect(d, calc.form).toBeGreaterThan(last)
            last = d
          }
        }
        expect(circleAt(circle, v, 'aussen', pos).arrows.length, calc.form).toBe(0)
        leaving++
      }
    expect(leaving).toBeGreaterThan(40)
  })

  it('fester Ausschnitt: bei jeder Geschwindigkeit, in beiden Sichten, rundherum und beim Verlassen liegen Pfeile und Namen im Bild', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 20)) {
        const circle = circleOf(calc)
        const view = circleView(circle)
        expect(calc.task.resultForces!.view, calc.form).toEqual(view)
        for (let i = 0; i <= 6; i++) {
          const v = (circle.max * i) / 6
          const figs = [circleAt(circle, v, 'innen'), ...[0, 30, 75, 135, 200, 290].map((t) => circleAt(circle, v, 'aussen', { theta: t, leave: 0 })), circleAt(circle, v, 'aussen', spinState(circle, v, 1))]
          for (const fig of figs)
            for (const ar of fig.arrows) expect(inView(view, ar.from) && inView(view, tipOf(ar)) && inView(view, ar.label), `${calc.form} ${ar.id} bei v = ${v}`).toBe(true)
        }
      }
  })

  it('Namen überdecken sich nicht (Ergebnis bei der Geschwindigkeit der Aufgabe, beide Sichten)', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 60)) {
        const circle = circleOf(calc)
        for (const frame of ['aussen', 'innen'] as const) {
          const arrows = circleAt(circle, circle.v, frame).arrows
          for (let i = 0; i < arrows.length; i++) for (let j = i + 1; j < arrows.length; j++) expect(boxesOverlap(arrows[i], arrows[j]), `${calc.form} ${frame}`).toBe(false)
        }
      }
  })
})

// ---------------------------------------------------------------- Fehler, Karten, gezielt üben

describe('Kreisbewegung: Fehler, Karten, gezielt üben', () => {
  it('jeder Fehler kommt vor, steht auf einer Karte der Tätigkeit und im Katalog der Tätigkeit', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const kind of KINDS) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const r of seen) expect(ERRORS, `${r} fehlt in errors`).toContain(r)
    for (const id of ERRORS) {
      expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte`).toBe(true)
      expect(findError(id), id).toBeDefined()
      expect(id.startsWith('phys-kr-') || BORROWED.includes(id), `${id} gehört nicht zu „Kreisbewegung“`).toBe(true)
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
          for (const text of [task.note!, task.resultLatex!, ...task.steps.flatMap((st) => [st.question, ...st.choices.map((ch) => ch.content)])]) expect(text, calc.form).not.toMatch(/(^|[^\\])(mathrm|text|frac|mu|sqrt|pi)\{/)
          expectRenderable(task.resultForces!.circle!.caption, calc.form)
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
          if (!right.startsWith('$') || !right.endsWith('$')) continue
          const rhs = right.slice(1, -1).split('=').slice(1).join('=').trim()
          if (rhs.length < 4 || /\d\{,\}|\\,\\mathrm/.test(rhs)) continue
          for (const c of s.choices) if (!c.correct) expect(c.whyWrong!.detailed.includes(rhs), `${calc.form} ${s.id} ${c.errorRuleId}`).toBe(false)
        }
  })

  it('Fehler je Stufe: jeder Fehler der Liste einer Stufe kommt in dieser Stufe vor, und jeder, der vorkommt, steht in der Liste', () => {
    for (const level of LEVELS)
      for (const g of KREIS_GENERATORS) {
        const seen = new Set<string>()
        for (const calc of calcs(level, 300, g.kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
        for (const r of LEVEL_RULES[g.kind][level]) expect(seen.has(r), `${g.kind} Stufe ${level}: ${r} kommt nicht vor`).toBe(true)
        for (const r of seen) expect(LEVEL_RULES[g.kind][level], `${g.kind} Stufe ${level}: ${r} fehlt in der Liste`).toContain(r)
      }
  })

  it('gezielt üben: zu jedem Fehler eine Aufgabe, in der er sicher als Antwort steht, in jeder Stufe seiner Liste', () => {
    for (const rule of ERRORS) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`kr-fokus:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(ruleIdsOf(calc.task.steps), rule).toContain(rule)
    }
    for (const g of KREIS_GENERATORS)
      for (const level of LEVELS)
        for (const rule of LEVEL_RULES[g.kind][level])
          for (let i = 0; i < 8; i++) {
            const calc = g.generate(level, createRng(`kr-fokus:${g.kind}:${level}:${rule}:${i}`), { level, seed: 0 }, rule)
            expect(calc, `${g.kind} ${level} ${rule}`).not.toBeNull()
            expect(ruleIdsOf(calc!.task.steps), `${g.kind} ${level} ${rule}`).toContain(rule)
          }
  })

  it('Karten: Beispiele lassen sich bauen, gehören zur Karte und zeigen ein Bild', () => {
    for (const id of ['phys-zentripetalkraft', 'phys-kreis-umlauf', 'phys-zentrifugalkraft', 'phys-kurvenfahrt']) {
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
        expect(calc.task.resultForces?.circle, id).toBeDefined()
      }
    }
  })

  it('frei: alle Aufgaben des Bausteins gibt es frei, mit Zahl (und Einheit, wo es eine gibt)', () => {
    const engine = physCourseEngine(COURSE, () => 0.5)
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (let i = 0, n = 0; n < 15 && i < 6000; i++) {
          const ref = refAt(level, i)
          if (kindOf(ref) !== kind) continue
          expect(engine.hasFreeTask(ref), `${kind} ${level}`).toBe(true)
          expect(engine.prepareFree(ref).quantity, `${kind} ${level}`).toBeDefined()
          n++
        }
  })
})

// ---------------------------------------------------------------- Abwechslung, Katalog, Fragen

describe('Kreisbewegung: Abwechslung, Katalog, Fragen', () => {
  const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === 'kreis'
  it.each(LEVELS)('Stufe %i: viele Formen, keine zu häufig', (level) => {
    const forms: string[] = []
    for (let i = 0; forms.length < 400 && i < 9000; i++) {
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
    expect(course.parts!.find((p) => p.id === 'kreis')!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-kreis')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS)
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set(['kreis']))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe('kreis')
        else expect(physTopic(COURSE)!.bank.questions.find((q) => q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe('kreis')
      }
  })

  it('Fragen: Nummern ab 1141 (Hunderter = Stufe), vier je Stufe, Texte lesbar, Denkfehler auf Karten mit Erklärung', () => {
    const topic = physTopic(COURSE)!
    const own = topic.bank.questions.filter((q) => q.part === 'kreis')
    expect(own.length).toBe(12)
    expect(new Set(topic.bank.questions.map((q) => q.no)).size).toBe(topic.bank.questions.length)
    for (const q of own) {
      expect(q.no % 100, q.id).toBeGreaterThan(40)
      expect(q.no % 100, q.id).toBeLessThanOrEqual(50)
      expect(Math.floor(q.no / 100) % 10, q.id).toBe(q.level)
      expectRenderable(q.prompt, q.id)
      expectRenderable(q.explanation.detailed, q.id)
      if (q.kind === 'single') for (const o of [q.correct, ...q.wrong]) expectRenderable(o.text, q.id)
      if (q.kind === 'multi') for (const o of [...q.correct, ...q.wrong]) expect(o.text.trim().endsWith('.'), o.text).toBe(true)
      if (q.kind === 'single' || q.kind === 'multi') for (const w of q.wrong) expect(w.why, `${q.id} ${w.id}`).toBeDefined()
    }
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBe(4)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    const mis = topic.misconceptions.filter((m) => m.id.startsWith('phys-mis-kreis-')).map((m) => m.id)
    expect(mis.length).toBe(13)
    for (const id of mis) {
      expect(onCards.has(id), id).toBe(true)
      expect(topic.misconceptions.find((m) => m.id === id)?.why.detailed, id).toBeTruthy()
      expect(own.some((q) => (q.kind === 'single' || q.kind === 'multi') && q.wrong.some((w) => w.misconception === id)), `${id} kommt in keiner Frage vor`).toBe(true)
    }
  })
})
