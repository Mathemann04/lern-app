import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { parseLatexEquation } from '../parse/latex.ts'
import { findError } from '../errorCatalog.ts'
import type { GuidedStep } from '../guided/types.ts'
import type { DrawArrow, VectorDrawing } from '../linalg/figures.ts'
import { type Calc, calcForm } from '../quiz/calc.ts'
import { GENERATED_MAX, GENERATED_MIN } from '../quiz/numbers.ts'
import { createRng } from '../random/rng.ts'
import { varietyStats } from '../tasks/variety.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, physCardExample, physCourseEngine, physTopic } from './engine.ts'
import { KRAEFTE_BORROWED, PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { RESULTIERENDE_LEVEL_RULES, SEILKRAEFTE_LEVEL_RULES, ZERLEGEN_GENERATORS } from './generators/zerlegen.ts'

// M10 Schritt 3b-1: Baustein „Kräfte addieren und zerlegen“ der Tätigkeit „Kräfte“. Gegenprobe: Die Angaben werden aus dem
// Aufgabentext gelesen (Zeichen, Zahl, Einheit bzw. Gradzahl), in SI umgerechnet und mit eigenen Rechnungen nachgeprüft: Kräfte
// als Vektoren addiert, die beiden Gleichungen am Knoten bzw. am Bug selbst gelöst (Cramersche Regel), Winkel mit atan2. Dazu
// jeder falsche Wert gegen seinen Fehler, Formeln und Ansätze eingesetzt, Bilder (Krafteck schließt sich, Pfeile im Verhältnis
// der Beträge, vor dem Ergebnis nichts verraten), Texte, Fehler auf Karten, gezielt üben, frei, Abwechslung und Fragen.

const COURSE = 'phys-kraefte'
const LEVELS: readonly Level[] = [1, 2, 3]
const KINDS = ZERLEGEN_GENERATORS.map((g) => g.kind)
const LEVEL_RULES: Readonly<Record<string, Readonly<Record<Level, readonly string[]>>>> = { resultierende: RESULTIERENDE_LEVEL_RULES, seilkraefte: SEILKRAEFTE_LEVEL_RULES }
// eigene Fallbeschleunigung
const g0 = 9.81
const D = Math.PI / 180
const sin = (d: number) => Math.sin(d * D)
const cos = (d: number) => Math.cos(d * D)
const deg = (x: number) => x / D
const dirOf = (x: number, y: number) => (((deg(Math.atan2(y, x)) % 360) + 360) % 360)
const gap = (a: number, b: number) => {
  const d = Math.abs((((a - b) % 360) + 360) % 360)
  return Math.min(d, 360 - d)
}

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|Infinity|\[object|null|\{F1\}|\{F2\}|\{ANG\}|\{PHI\}/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((131 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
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

const variantOf = (calc: Calc) => calc.form.split(':')[2]

// ---------------------------------------------------------------- Angaben aus dem Text

const SI: Readonly<Record<string, number>> = { N: 1, kN: 1000, kg: 1, g: 0.001, t: 1000, m: 1, cm: 0.01 }
const num = (text: string) => Number(text.replace(/\\,/g, '').replace('{,}', '.'))
// Zeichen ohne Backslash, \mathrm, Index-Zeichen und Leerzeichen: F_\mathrm{S,max} → FS,max, \alpha_1 → alpha1
const symOf = (tex: string) => tex.trim().replace(/\\mathrm\{([^}]*)\}/g, '$1').replace(/[_{}\s\\]/g, '')

// alle Angaben „Zeichen = Zahl Einheit“ (in SI) und „Zeichen = Zahl°“; bei gleichem Zeichen zählt die erste
function givens(text: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const m of text.matchAll(/\$([^$=]+?) = (-?\d+(?:\{,\}\d+)?)\\,\\mathrm\{([^$]+?)\}\$/g)) {
    const sym = symOf(m[1])
    expect(SI[m[3]], `Einheit ${m[3]} in ${text}`).toBeDefined()
    if (!(sym in out)) out[sym] = num(m[2]) * SI[m[3]]
  }
  for (const m of text.matchAll(/\$([^$=]+?) = (\d+)\^\\circ\$/g)) {
    const sym = symOf(m[1])
    if (!(sym in out)) out[sym] = Number(m[2])
  }
  return out
}
// dieselben Angaben als Zahl, wie sie dastehen (für „nicht umgerechnet“)
function rawGivens(text: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const m of text.matchAll(/\$([^$=]+?) = (-?\d+(?:\{,\}\d+)?)\\,\\mathrm\{([^$]+?)\}\$/g)) {
    const sym = symOf(m[1])
    if (!(sym in out)) out[sym] = num(m[2])
  }
  return out
}

// Wert „… = Zahl Einheit“ in SI, „… = Zahl°“ in Grad
function valueOf(latex: string): number {
  const t = latex.replace(/\$/g, '')
  const a = /= (-?[\d{},]+)\^\\circ$/.exec(t)
  if (a) return num(a[1])
  const m = /= (-?[\d{},]+)(?: \\cdot 10\^\{(-?\d+)\})?\\,\\mathrm\{([^}]+)\}$/.exec(t)
  expect(m, latex).not.toBeNull()
  return num(m![1]) * 10 ** Number(m![2] ?? 0) * SI[m![3]]
}

const close = (a: number, b: number, share = 0.006) => Math.abs(a - b) <= share * Math.max(Math.abs(a), Math.abs(b)) + 1e-12

// ---------------------------------------------------------------- eigene Rechnung

type Force = { F: number; a: number }
// Kräfte mit Winkeln gegen die x-Achse aus dem Text (F1 unter alpha bzw. alpha1 …)
function forcesOf(g: Record<string, number>): Force[] {
  if ('alpha1' in g) return [1, 2, 3].filter((i) => `F${i}` in g && `alpha${i}` in g).map((i) => ({ F: g[`F${i}`], a: g[`alpha${i}`] }))
  return [
    { F: g.F1, a: g.alpha },
    { F: g.F2, a: g.beta },
  ]
}
const sumOf = (fs: readonly Force[]) => fs.reduce((s, f) => ({ x: s.x + f.F * cos(f.a), y: s.y + f.F * sin(f.a) }), { x: 0, y: 0 })

// 2×2-Gleichungssystem a·u + b·v = e, c·u + d·v = f mit der Cramerschen Regel
function solve2(a: number, b: number, c: number, d: number, e: number, f: number) {
  const det = a * d - b * c
  return [(e * d - b * f) / det, (a * f - e * c) / det]
}

// Seilkräfte am Knoten (Seil 1 links unter alpha, Seil 2 rechts unter beta gegen die Waagerechte, Last FG)
const knot = (alpha: number, beta: number, FG: number) => solve2(-cos(alpha), cos(beta), sin(alpha), sin(beta), 0, FG)
// zwei Schlepper (Seil 1 links unter alpha, Seil 2 rechts unter beta gegen die Fahrtrichtung, zusammen F geradeaus)
const tow = (alpha: number, beta: number, F: number) => solve2(cos(alpha), cos(beta), sin(alpha), -sin(beta), F, 0)

// Neigung gegen die Waagerechte bei Seilen (alpha) bzw. aus der Neigung gegen die Senkrechte (beta)
const horizontal = (g: Record<string, number>) => ('alpha' in g ? g.alpha : 90 - g.beta)

function sagAngle(calc: Calc, g: Record<string, number>): number {
  return calc.form.split(':')[3] === 'tan' ? deg(Math.atan((2 * g.h) / g.d)) : deg(Math.asin((2 * g.h) / g.L))
}

// Ergebnis (SI) aus den Angaben
function expected(calc: Calc): number {
  const g = givens(calc.task.note!)
  const [, , variant, a3, a4] = calc.form.split(':')
  switch (variant) {
    case 'senkrecht':
      return a3 === 'res' ? Math.hypot(g.F1, g.F2) : Math.sqrt(g.Fres ** 2 - g.F1 ** 2)
    case 'komponente': {
      const h = horizontal(g)
      return a4 === 'x' ? g.F * cos(h) : g.F * sin(h)
    }
    case 'seil': {
      const h = horizontal(g)
      // senkrecht: 2 FS sin(h) = FG
      return a3 === 'seil' ? g.FG / (2 * sin(h)) : 2 * g.FS * sin(h)
    }
    case 'schraeg': {
      const s = sumOf([
        { F: g.F1, a: 0 },
        { F: g.F2, a: g.varphi },
      ])
      return Math.hypot(s.x, s.y)
    }
    case 'komponenten':
    case 'drei':
    case 'gleichgewicht': {
      const s = sumOf(forcesOf(g))
      return Math.hypot(s.x, s.y)
    }
    case 'durchhang':
      return (g.m * g0) / (2 * sin(sagAngle(calc, g)))
    case 'hoechstlast': {
      const FG = 2 * g['FS,max'] * sin(horizontal(g))
      return a3 === 'masse' ? FG / g0 : FG
    }
    case 'unsym':
      return knot(g.alpha, g.beta, g.m * g0)[Number(a3) - 1]
    case 'schlepper':
      return tow(g.alpha, g.beta, g.F)[Number(a3) - 1]
  }
  throw new Error(`unbekannte Form ${calc.form}`)
}

// erlaubte Werte je Fehler und Schritt (SI, Winkel in Grad), aus den Angaben mit eigenen Rechnungen; auch weitergerechnete
// Fehler früherer Schritte. null: Schritt ohne Zahlen
function candidates(calc: Calc, stepId: string): Record<string, number[]> | null {
  const g = givens(calc.task.note!)
  const raw = rawGivens(calc.task.note!)
  const [, , variant, a3, a4] = calc.form.split(':')
  const out: Record<string, number[]> = {}
  const add = (rule: string, v: number) => {
    const id = rule.startsWith('phys-') ? rule : `phys-zl-${rule}`
    ;(out[id] ??= []).push(v)
  }
  if (stepId === 'formel' || stepId === 'ansatz') return null
  if (variant === 'senkrecht') {
    if (a3 === 'res') {
      add('betraege-addiert', g.F1 + g.F2)
      add('betraege-addiert', g.F1 - g.F2)
      add('pythagoras-vorzeichen', Math.sqrt(g.F1 ** 2 - g.F2 ** 2))
    } else {
      add('betraege-addiert', g.Fres - g.F1)
      add('pythagoras-vorzeichen', Math.hypot(g.Fres, g.F1))
    }
    return out
  }
  if (variant === 'komponente' || variant === 'seil' || variant === 'hoechstlast') {
    // Winkel wie gegeben und die Funktion, die zur gesuchten Größe gehört
    const ref = 'alpha' in g ? 'h' : 'v'
    const th = ref === 'h' ? g.alpha : g.beta
    const asked = variant === 'komponente' ? a4 : 'y'
    const right = (ref === 'h') === (asked === 'x') ? cos : sin
    const wrongF = right === cos ? sin : cos
    const radF = right === cos ? Math.cos : Math.sin
    if (variant === 'komponente') {
      add('sin-cos', g.F * wrongF(th))
      add('mal-geteilt', g.F / right(th))
      add('tangens', g.F * Math.tan(th * D))
      add('bogenmass', g.F * radF(th))
      return out
    }
    if (variant === 'seil' && a3 === 'seil') {
      add('sin-cos', g.FG / (2 * wrongF(th)))
      add('winkel-vergessen', g.FG / 2)
      add('zwei-vergessen', g.FG / right(th))
      add('mal-geteilt', (g.FG * right(th)) / 2)
      add('bogenmass', g.FG / (2 * radF(th)))
      return out
    }
    const S = variant === 'seil' ? g.FS : g['FS,max']
    const base: [string, number][] = [
      ['sin-cos', 2 * S * wrongF(th)],
      ['zwei-vergessen', S * right(th)],
      ['mal-geteilt', (2 * S) / right(th)],
      ['winkel-vergessen', 2 * S],
      ['bogenmass', 2 * S * radF(th)],
    ]
    if (stepId === 'masse') {
      const FG = 2 * S * right(th)
      add('phys-grav-masse-gewicht', FG)
      add('phys-grav-mal-geteilt', FG * g0)
      for (const [rule, v] of base) add(rule, v / g0)
    } else for (const [rule, v] of base) add(rule, v)
    return out
  }
  if (variant === 'schraeg') {
    add('kosinussatz-minus', Math.sqrt(g.F1 ** 2 + g.F2 ** 2 - 2 * g.F1 * g.F2 * cos(g.varphi)))
    add('betraege-addiert', g.F1 + g.F2)
    add('pythagoras-schraeg', Math.hypot(g.F1, g.F2))
    add('bogenmass', Math.sqrt(g.F1 ** 2 + g.F2 ** 2 + 2 * g.F1 * g.F2 * Math.cos(g.varphi)))
    return out
  }
  if (variant === 'komponenten' || variant === 'drei' || variant === 'gleichgewicht') {
    const fs = forcesOf(g)
    const k = variant === 'gleichgewicht' ? -1 : 1
    const x = k * fs.reduce((s, f) => s + f.F * cos(f.a), 0)
    const y = k * fs.reduce((s, f) => s + f.F * sin(f.a), 0)
    const xs = { 'sin-cos': k * fs.reduce((s, f) => s + f.F * sin(f.a), 0), vorzeichen: k * fs.reduce((s, f) => s + Math.abs(f.F * cos(f.a)), 0), bogenmass: k * fs.reduce((s, f) => s + f.F * Math.cos(f.a), 0) }
    const ys = { 'sin-cos': k * fs.reduce((s, f) => s + f.F * cos(f.a), 0), vorzeichen: k * fs.reduce((s, f) => s + Math.abs(f.F * sin(f.a)), 0), bogenmass: k * fs.reduce((s, f) => s + f.F * Math.sin(f.a), 0) }
    if (stepId === 'komponente-x' || stepId === 'komponente-y') {
      const own = stepId === 'komponente-x' ? xs : ys
      for (const [rule, v] of Object.entries(own)) add(rule, v)
      if (k === -1) add('gleichgewicht-richtung', stepId === 'komponente-x' ? -x : -y)
      return out
    }
    if (stepId === 'richtung') {
      add('quadrant', deg(Math.atan(y / x)))
      add('quadrant', deg(Math.atan(Math.abs(y / x))))
      add('arctan-kehrwert', deg(Math.atan(x / y)))
      add('arctan-kehrwert', deg(Math.atan(Math.abs(x / y))))
      add('gleichgewicht-richtung', (dirOf(x, y) + 180) % 360)
      return out
    }
    add('betraege-addiert', fs.reduce((s, f) => s + f.F, 0))
    add('komponenten-addiert', Math.abs(x) + Math.abs(y))
    for (const [rule, v] of Object.entries(xs)) add(rule, Math.hypot(v, y))
    for (const [rule, v] of Object.entries(ys)) add(rule, Math.hypot(x, v))
    return out
  }
  if (variant === 'durchhang') {
    const tan = a3 === 'tan'
    const span = tan ? g.d : g.L
    const inv = tan ? Math.atan : Math.asin
    const angle = deg(inv((2 * g.h) / span))
    const FG = g.m * g0
    const massRaw = raw.m
    if (stepId === 'gewicht') {
      add('phys-grav-masse-gewicht', g.m)
      add('phys-grav-mal-geteilt', g.m / g0)
      add('phys-kb-masse-nicht-kg', massRaw * g0)
      return out
    }
    const angles: [string, number][] = [
      ['halbe-spannweite', deg(inv(g.h / span))],
      [tan ? 'arctan-kehrwert' : 'sin-cos', 90 - angle],
      ['phys-vorsatz-nicht-umgerechnet', deg(inv((2 * raw.h) / span))],
    ]
    if (stepId === 'winkel') {
      for (const [rule, v] of angles) add(rule, v)
      return out
    }
    add('sin-cos', FG / (2 * cos(angle)))
    add('winkel-vergessen', FG / 2)
    add('zwei-vergessen', FG / sin(angle))
    add('phys-grav-masse-gewicht', g.m / (2 * sin(angle)))
    add('phys-grav-mal-geteilt', g.m / g0 / (2 * sin(angle)))
    add('phys-kb-masse-nicht-kg', (massRaw * g0) / (2 * sin(angle)))
    for (const [rule, v] of angles) add(rule, FG / (2 * sin(v)))
    return out
  }
  // unsym, schlepper: gefragtes Seil k; im Zähler steht der Winkel des anderen Seils
  const k = Number(a3)
  const own = k === 1 ? g.alpha : g.beta
  const other = k === 1 ? g.beta : g.alpha
  const den = sin(g.alpha + g.beta)
  if (variant === 'unsym') {
    const FG = g.m * g0
    add('seile-vertauscht', (FG * cos(own)) / den)
    add('gleich-angenommen', FG / (sin(g.alpha) + sin(g.beta)))
    add('sin-cos', (FG * sin(other)) / den)
    add('phys-grav-masse-gewicht', (g.m * cos(other)) / den)
    add('bogenmass', (FG * Math.cos(other)) / Math.sin(g.alpha + g.beta))
    return out
  }
  add('seile-vertauscht', (g.F * sin(own)) / den)
  add('gleich-angenommen', g.F / (cos(g.alpha) + cos(g.beta)))
  add('sin-cos', (g.F * cos(other)) / den)
  add('bogenmass', (g.F * Math.sin(other)) / Math.sin(g.alpha + g.beta))
  return out
}

// Formel als Wert: Zeichen in Buchstaben umgeschrieben, Winkel im Bogenmaß
function formulaValue(content: string, env: Record<string, number>): number {
  const tex = content.replace(/\$/g, '')
  const rhs = rewrite(tex.slice(tex.indexOf(' = ') + 3))
  const parsed = parseLatexEquation(`y = ${rhs}`)
  if (!parsed.ok) throw new Error(`Formel nicht lesbar: ${rhs}`)
  return evaluate(parsed.rhs, env)
}
const rewrite = (tex: string) =>
  tex
    .replace(/F_\\mathrm\{S,max\}/g, 'S')
    .replace(/F_\\mathrm\{S\}/g, 'S')
    .replace(/F_\\mathrm\{G\}/g, 'W')
    .replace(/F_\\mathrm\{res\}/g, 'R')
    .replace(/F_1/g, 'P')
    .replace(/F_2/g, 'Q')
    .replace(/\\varphi/g, ' p ')
    .replace(/\\alpha/g, ' a ')
    .replace(/\\beta/g, ' b ')

// Gleichungen eines Ansatzes (aligned, je Zeile „Name: & links = rechts“): Wert links − rechts
function ansatzResiduals(content: string, env: Record<string, number>): number[] {
  const body = content.replace(/\$/g, '').replace('\\begin{aligned}', '').replace('\\end{aligned}', '')
  return body.split('\\\\').map((line) => {
    const eq = rewrite(line.slice(line.indexOf('&') + 1).trim())
    const [l, r] = eq.split(' = ')
    const pl = parseLatexEquation(`y = ${l}`)
    const pr = parseLatexEquation(`y = ${r}`)
    if (!pl.ok || !pr.ok) throw new Error(`Ansatz nicht lesbar: ${eq}`)
    return evaluate(pl.rhs, env) - evaluate(pr.rhs, env)
  })
}

const ruleIdsOf = (steps: readonly GuidedStep[]) => steps.flatMap((s) => s.choices.flatMap((c) => (c.errorRuleId ? [c.errorRuleId] : [])))
const OWN = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-zl-'))
const ERRORS = [...new Set(ZERLEGEN_GENERATORS.flatMap((g) => g.errors))]

describe('Kräfte addieren und zerlegen: Gegenprobe aus dem Text', () => {
  it.each(LEVELS)('Stufe %i: Ergebnis aus den Angaben nachgerechnet, letzter Schritt frei', (level) => {
    for (const kind of KINDS)
      for (const calc of calcs(level, 200, kind)) {
        const where = `${calc.form} ${calc.substance}: ${calc.task.note}`
        const result = valueOf(calc.task.resultLatex!)
        const own = expected(calc)
        expect(close(result, own), `${where}\n${calc.task.resultLatex} statt ${own}`).toBe(true)
        const last = calc.task.steps.at(-1)!
        expect(last.numeric, where).toBeDefined()
        expect(close(valueOf(last.choices.find((c) => c.correct)!.content), result, 1e-9), where).toBe(true)
      }
  })

  it('Zwischenschritte: Komponenten, Richtung, Gewichtskraft und Winkel passen zur eigenen Rechnung', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 150, kind)) {
          const g = givens(calc.task.note!)
          const variant = variantOf(calc)
          for (const step of calc.task.steps) {
            const right = step.choices.find((c) => c.correct)!
            if (['komponenten', 'drei', 'gleichgewicht'].includes(variant)) {
              const s = sumOf(forcesOf(g))
              const k = variant === 'gleichgewicht' ? -1 : 1
              const want = step.id === 'komponente-x' ? k * s.x : step.id === 'komponente-y' ? k * s.y : step.id === 'richtung' ? dirOf(k * s.x, k * s.y) : null
              if (want === null) continue
              if (step.id === 'richtung') expect(gap(valueOf(right.content), want), `${calc.form}: ${right.content} statt ${want}`).toBeLessThan(0.6)
              else expect(close(valueOf(right.content), want), `${calc.form} ${step.id}: ${right.content} statt ${want}`).toBe(true)
              checked++
            }
            if (variant === 'durchhang' && step.id === 'gewicht') {
              expect(close(valueOf(right.content), g.m * g0), calc.form).toBe(true)
              checked++
            }
            if (variant === 'durchhang' && step.id === 'winkel') {
              expect(close(valueOf(right.content), sagAngle(calc, g)), calc.form).toBe(true)
              checked++
            }
            if (variant === 'hoechstlast' && step.id === 'gewicht') {
              expect(close(valueOf(right.content), 2 * g['FS,max'] * sin(horizontal(g))), calc.form).toBe(true)
              checked++
            }
          }
        }
    expect(checked).toBeGreaterThan(400)
  })

  it('Richtung: bei Gleichgewicht der resultierenden Kraft der anderen genau entgegen', () => {
    for (const calc of calcs(3, 200, 'resultierende').filter((c) => variantOf(c) === 'gleichgewicht')) {
      const s = sumOf(forcesOf(givens(calc.task.note!)))
      const dir = calc.task.steps.find((st) => st.id === 'richtung')!
      expect(gap(valueOf(dir.choices.find((c) => c.correct)!.content), dirOf(s.x, s.y)), calc.form).toBeGreaterThan(179.4)
    }
  })

  it('jeder falsche Wert in jedem Zahlen-Schritt passt zu seinem Fehler (eigene Rechnung, auch weitergerechnet)', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 200, kind))
          for (const step of calc.task.steps) {
            const cands = candidates(calc, step.id)
            if (!cands) continue
            const angle = step.id === 'richtung' || step.id === 'winkel'
            for (const c of step.choices.filter((x) => !x.correct)) {
              const wrong = valueOf(c.content)
              const own = cands[c.errorRuleId!] ?? []
              expect(own.some((v) => (angle ? Math.abs(v - wrong) <= 0.0051 * Math.abs(v) + 0.006 : close(v, wrong))), `${calc.form} ${step.id}: ${c.content} (${c.errorRuleId}) passt zu keinem eigenen Wert ${own.join(', ')}\n${calc.task.note}`).toBe(true)
              checked++
            }
          }
    expect(checked).toBeGreaterThan(3000)
  })

  it('falsche Werte weit genug weg; falsche Richtungen zeigen wirklich woandershin', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 200, kind))
          for (const step of calc.task.steps) {
            if (!candidates(calc, step.id)) continue
            const right = valueOf(step.choices.find((c) => c.correct)!.content)
            for (const c of step.choices.filter((x) => !x.correct)) {
              const wrong = valueOf(c.content)
              if (step.id === 'richtung') expect(gap(wrong, right), `${calc.form}: ${c.content}`).toBeGreaterThan(1)
              else if (!step.id.startsWith('komponente')) expect(close(wrong, right, 0.055), `${calc.form} ${step.id}: ${c.content} zu nah an ${right}`).toBe(false)
            }
          }
  })

  it('Formeln zum Auswählen: Die richtige ergibt den eigenen Wert, keine falsche ist gleichwertig', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 120, kind)) {
          const step = calc.task.steps.find((st) => st.id === 'formel')
          if (!step) continue
          const g = givens(calc.task.note!)
          const variant = variantOf(calc)
          const env: Record<string, number> = {
            P: g.F1 ?? 0,
            Q: g.F2 ?? 0,
            R: g.Fres ?? 0,
            F: g.F ?? 0,
            W: g.FG ?? (g.m ?? 0) * g0,
            S: g.FS ?? g['FS,max'] ?? 0,
            p: (g.varphi ?? 0) * D,
            a: (g.alpha ?? 0) * D,
            b: (g.beta ?? 0) * D,
          }
          const [, , , a3] = calc.form.split(':')
          // Wert der gesuchten Größe dieses Schritts (bei Höchstlast die Gewichtskraft, nicht die Masse)
          const want = variant === 'hoechstlast' ? 2 * g['FS,max'] * sin(horizontal(g)) : variant === 'unsym' ? knot(g.alpha, g.beta, g.m * g0)[Number(a3) - 1] : expected(calc)
          const right = step.choices.find((c) => c.correct)!
          expect(close(formulaValue(right.content, env), want, 1e-6), `${calc.form}: ${right.content}`).toBe(true)
          for (const c of step.choices.filter((x) => !x.correct)) expect(close(formulaValue(c.content, env), want, 0.05), `${calc.form}: ${c.content} gleichwertig`).toBe(false)
          checked++
        }
    expect(checked).toBeGreaterThan(400)
  })

  it('Ansatz: Die richtigen Gleichungen gelten für die eigene Lösung, jede falsche verletzt sie', () => {
    let checked = 0
    for (const calc of calcs(3, 300, 'seilkraefte')) {
      const g = givens(calc.task.note!)
      const variant = variantOf(calc)
      const [P, Q] = variant === 'unsym' ? knot(g.alpha, g.beta, g.m * g0) : tow(g.alpha, g.beta, g.F)
      const env = { P, Q, W: (g.m ?? 0) * g0, F: g.F ?? 0, a: g.alpha * D, b: g.beta * D }
      const step = calc.task.steps.find((st) => st.id === 'ansatz')!
      const scale = variant === 'unsym' ? env.W : env.F
      for (const c of step.choices) {
        const worst = Math.max(...ansatzResiduals(c.content, env).map(Math.abs))
        if (c.correct) expect(worst, `${calc.form}: ${c.content}`).toBeLessThan(1e-6 * scale)
        else expect(worst, `${calc.form}: ${c.content} (${c.errorRuleId}) wäre auch erfüllt`).toBeGreaterThan(0.02 * scale)
      }
      checked++
    }
    expect(checked).toBeGreaterThan(250)
  })

  it('Antworten: mindestens drei je Schritt, genau eine richtig, alle verschieden, falsche mit Fehler der Physik', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 150, kind))
          for (const step of calc.task.steps) {
            expect(step.choices.length, `${calc.form} ${step.id}`).toBeGreaterThanOrEqual(3)
            expect(step.choices.filter((c) => c.correct).length, `${calc.form} ${step.id}`).toBe(1)
            const contents = step.choices.map((c) => c.content)
            expect(new Set(contents).size, `${calc.form} ${step.id}`).toBe(contents.length)
            for (const c of step.choices.filter((x) => !x.correct)) expect(findError(c.errorRuleId!), `${calc.form} ${step.id} ${c.errorRuleId}`).toBeDefined()
          }
  })
})

// ---------------------------------------------------------------- Bilder

const vec = (a: DrawArrow) => [a.to[0] - a.from[0], a.to[1] - a.from[1]]
const lengthOf = (a: DrawArrow) => Math.hypot(...vec(a))
const near = (p: readonly number[], q: readonly number[], tol = 1e-6) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= tol
const byLabel = (d: VectorDrawing, label: string) => d.arrows.filter((a) => a.label === label && !a.slideFrom)

describe('Kräfte addieren und zerlegen: Bilder', () => {
  it('Ergebnis: Kräfte im Verhältnis der Beträge, die resultierende Kraft ist die Summe, das Krafteck schließt sich', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 120, kind)) {
          const d = calc.task.resultDrawing!
          expect(d, calc.form).toBeDefined()
          const g = givens(calc.task.note!)
          const variant = variantOf(calc)
          const where = `${calc.form}: ${d.caption}`
          if (variant === 'senkrecht' || variant === 'schraeg') {
            const [f1] = byLabel(d, 'F_1')
            const [f2] = byLabel(d, 'F_2')
            const [res] = byLabel(d, 'F_\\mathrm{res}')
            const sum = [vec(f1)[0] + vec(f2)[0], vec(f1)[1] + vec(f2)[1]]
            expect(near(res.to, sum), where).toBe(true)
            const R = variantOf(calc) === 'senkrecht' && calc.form.includes(':res') ? Math.hypot(g.F1, g.F2) : variant === 'senkrecht' ? g.Fres : expected(calc)
            expect(close(lengthOf(res) / lengthOf(f1), R / g.F1, 0.01), where).toBe(true)
            // Parallelogramm: beide Kräfte gleiten an die Spitze der jeweils anderen und enden an der Spitze der Summe
            const slid = d.arrows.filter((a) => a.slideFrom)
            expect(slid.length, where).toBe(2)
            for (const a of slid) expect(near(a.to, sum), where).toBe(true)
          }
          if (variant === 'komponente') {
            const [F] = byLabel(d, 'F')
            const [x] = byLabel(d, 'F_x')
            const [y] = byLabel(d, 'F_y')
            expect(near([vec(x)[0] + vec(y)[0], vec(x)[1] + vec(y)[1]], vec(F)), where).toBe(true)
            const ownAngle = horizontal(g)
            expect(Math.abs(Math.abs(deg(Math.atan2(vec(F)[1], vec(F)[0]))) - ownAngle), where).toBeLessThan(1e-6)
          }
          if (['komponenten', 'drei', 'gleichgewicht'].includes(variant)) {
            const fs = forcesOf(g)
            const arrows = fs.map((_, i) => byLabel(d, `F_${i + 1}`)[0])
            const res = variant === 'gleichgewicht' ? byLabel(d, 'F_3')[0] : byLabel(d, 'F_\\mathrm{res}')[0]
            const sum = arrows.reduce((s, a) => [s[0] + vec(a)[0], s[1] + vec(a)[1]], [0, 0])
            expect(near(vec(res), variant === 'gleichgewicht' ? [-sum[0], -sum[1]] : sum), where).toBe(true)
            // Pfeile im Verhältnis der Beträge und in Richtung ihrer Winkel
            fs.forEach((f, i) => {
              expect(close(lengthOf(arrows[i]) / lengthOf(arrows[0]), f.F / fs[0].F, 1e-6), where).toBe(true)
              expect(gap(deg(Math.atan2(vec(arrows[i])[1], vec(arrows[i])[0])), f.a), where).toBeLessThan(1e-6)
            })
            // Krafteck daneben: die gleitenden Pfeile liegen Spitze an Fuß, gleich lang wie die Kräfte; die violette Seite führt vom
            // Anfang zur letzten Spitze (Summe) bzw. zurück zum Anfang (Gleichgewicht), parallel zur Kraft am Angriffspunkt
            const chain = d.arrows.filter((a) => a.slideFrom)
            expect(chain.length, where).toBe(fs.length)
            chain.forEach((a, i) => expect(near(vec(a), vec(arrows[i])), where).toBe(true))
            for (let i = 1; i < chain.length; i++) expect(near(chain[i].from, chain[i - 1].to), where).toBe(true)
            const closing = d.arrows.find((a) => a.color === 'r' && !a.label && !a.slideFrom)!
            if (variant === 'gleichgewicht') {
              expect(near(closing.from, chain.at(-1)!.to), where).toBe(true)
              expect(near(closing.to, chain[0].from), where).toBe(true)
            } else {
              expect(near(closing.from, chain[0].from), where).toBe(true)
              expect(near(closing.to, chain.at(-1)!.to), where).toBe(true)
            }
            expect(near(vec(closing), vec(res)), where).toBe(true)
          }
          if (['seil', 'durchhang', 'hoechstlast', 'unsym'].includes(variant)) {
            // Krafteck neben dem Knoten: Gewichtskraft, Seil 1, Seil 2 schließen sich
            const chain = d.arrows.filter((a) => a.slideFrom)
            expect(chain.length, where).toBe(3)
            expect(near(chain[2].to, chain[0].from), where).toBe(true)
            const at = d.arrows.filter((a) => a.label && !a.slideFrom)
            const weight = at.find((a) => a.label === 'F_\\mathrm{G}')!
            const ropes = at.filter((a) => a !== weight)
            const FG = variant === 'hoechstlast' ? 2 * g['FS,max'] * sin(horizontal(g)) : variant === 'seil' ? (calc.form.includes(':last:') ? expected(calc) : g.FG) : g.m * g0
            const own = variant === 'unsym' ? knot(g.alpha, g.beta, FG) : [FG / (2 * sin(variant === 'durchhang' ? sagAngle(calc, g) : horizontal(g))), FG / (2 * sin(variant === 'durchhang' ? sagAngle(calc, g) : horizontal(g)))]
            ropes.forEach((r, i) => expect(close(lengthOf(r) / lengthOf(weight), own[i] / FG, 1e-4), `${where} Seil ${i + 1}`).toBe(true))
          }
          if (variant === 'schlepper') {
            const [f1] = byLabel(d, 'F_1')
            const [f2] = byLabel(d, 'F_2')
            const [F] = byLabel(d, 'F')
            expect(near([vec(f1)[0] + vec(f2)[0], vec(f1)[1] + vec(f2)[1]], vec(F)), where).toBe(true)
          }
          checked++
        }
    expect(checked).toBeGreaterThan(600)
  })

  it('vor dem Ergebnis verrät das Bild nichts: keine gesuchte Kraft, unbekannte Seilkräfte gleich lang, nichts zum Abspielen', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 120, kind)) {
          const d = calc.task.steps[0].drawing!
          expect(d, calc.form).toBeDefined()
          const variant = variantOf(calc)
          expect(d.arrows.some((a) => a.slideFrom || (a.phase ?? 0) > 0), calc.form).toBe(false)
          expect(d.mistake, calc.form).toBeUndefined()
          const labels = d.arrows.map((a) => a.label)
          const asked = calc.task.answerLabel!
          // gesuchte Kraft nicht im Bild (bei Seilen steht sie als Name an einem Pfeil, aber nicht maßstäblich)
          if (!['seil', 'durchhang', 'hoechstlast', 'unsym'].includes(variant)) expect(labels, `${calc.form}: ${asked}`).not.toContain(asked)
          if (['seil', 'unsym', 'hoechstlast'].includes(variant)) {
            const ls = d.arrows.map(lengthOf)
            expect(Math.max(...ls) - Math.min(...ls), calc.form).toBeLessThan(1e-9)
            expect(d.caption, calc.form).toContain('nicht maßstäblich')
          }
          if (variant === 'durchhang') expect(d.arrows.length, calc.form).toBe(0)
          if (variant === 'schlepper') expect(labels, calc.form).toEqual(['F'])
          expectRenderable(d.caption, calc.form)
        }
  })

  it('typischer Fehler im Bild: so lang wie der falsche Wert', () => {
    let checked = 0
    for (const calc of [...calcs(1, 200, 'resultierende'), ...calcs(2, 200, 'resultierende')]) {
      const variant = variantOf(calc)
      if (variant !== 'senkrecht' && variant !== 'schraeg') continue
      const d = calc.task.resultDrawing!
      const g = givens(calc.task.note!)
      const [f1] = byLabel(d, 'F_1')
      const red = d.mistake!.arrows[0]
      const F2 = variant === 'senkrecht' && calc.form.includes(':teil') ? Math.sqrt(g.Fres ** 2 - g.F1 ** 2) : g.F2
      const want = variant === 'senkrecht' ? g.F1 + F2 : Math.sqrt(g.F1 ** 2 + g.F2 ** 2 - 2 * g.F1 * g.F2 * cos(g.varphi))
      expect(close(lengthOf(red) / lengthOf(f1), want / g.F1, 1e-6), calc.form).toBe(true)
      expectRenderable(d.mistake!.caption, calc.form)
      checked++
    }
    expect(checked).toBeGreaterThan(80)
  })
})

// ---------------------------------------------------------------- Fehler, Karten, gezielt üben

describe('Kräfte addieren und zerlegen: Fehler, Karten, gezielt üben', () => {
  it('jeder Fehler kommt vor, steht auf einer Karte der Tätigkeit und im Katalog der Tätigkeit', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const kind of KINDS) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const r of seen) expect(ERRORS, `${r} fehlt in errors`).toContain(r)
    for (const id of ERRORS) {
      expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte`).toBe(true)
      expect(findError(id), id).toBeDefined()
      expect(id.startsWith('phys-zl-') || id.startsWith('phys-grav-') || id.startsWith('phys-kb-') || KRAEFTE_BORROWED.includes(id), `${id} gehört nicht zu „Kräfte“`).toBe(true)
    }
    expect(OWN.length).toBe(20)
    for (const rule of OWN) {
      expect(rule.course).toBe(COURSE)
      expect(ERRORS, rule.id).toContain(rule.id)
      expectRenderable(rule.why.detailed, rule.id)
      expectRenderable(rule.name, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
    }
  })

  it('Texte: Aufgabe, Fragen, Antworten, Erklärungen lesbar; die Aufgabe endet mit der Frage', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 80, kind)) {
          expectRenderable(calc.task.note!, calc.form)
          expect(calc.task.note!.trim().endsWith('?'), calc.form).toBe(true)
          expect(calc.task.note!, calc.form).not.toMatch(/ {2}|\( |\$\$|\{F\}|\{R\}/)
          expectRenderable(calc.task.resultNote!, calc.form)
          expectRenderable(calc.task.resultDrawing!.caption, calc.form)
          for (const s of calc.task.steps) {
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

  it('Fehler je Stufe: jeder Fehler der Liste einer Stufe kommt in dieser Stufe vor (sonst fände gezieltes Üben dort nichts)', () => {
    for (const level of LEVELS) {
      const seen = new Set<string>()
      for (const kind of KINDS) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
      for (const g of ZERLEGEN_GENERATORS) for (const r of LEVEL_RULES[g.kind][level]) expect(seen.has(r), `Stufe ${level}: ${r}`).toBe(true)
    }
  })

  it('gezielt üben: zu jedem Fehler eine Aufgabe, in der er sicher als Antwort steht', () => {
    for (const rule of OWN.map((r) => r.id)) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`zl-fokus:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(ruleIdsOf(calc.task.steps), rule).toContain(rule)
    }
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const rule of LEVEL_RULES[kind][level])
          for (const calc of calcs(level, 6, kind, rule)) expect(ruleIdsOf(calc.task.steps), `${kind} ${level} ${rule} ${calc.form}`).toContain(rule)
  })

  it('Karten: Beispiele lassen sich bauen, gehören zur Karte und zeigen ein Bild', () => {
    for (const id of ['phys-kraft-komponenten', 'phys-kraefteparallelogramm', 'phys-krafteck', 'phys-last-zwei-seile']) {
      const card = cardById(id)!
      expect(card.topic).toBe(COURSE)
      expectRenderable(card.memo, id)
      expectRenderable(card.note!, id)
      for (const f of card.formulas) expect(latexProblem(f, { checkUgly: false }), `${id}: ${f}`).toBeNull()
      for (const e of card.examples) {
        if (!('phys' in e)) throw new Error('Physik-Karte ohne Physik-Beispiel')
        const calc = physCardExample(e.phys.course, e.phys.kind, e.phys.level, e.phys.seed, e.phys.sub)!
        expect(calc, `${id} ${e.phys.sub}`).not.toBeNull()
        expect(calc.form.split(':')[2], id).toBe(e.phys.sub!.split('-')[0])
        expect(calc.task.cards, id).toContain(id)
        expect(calc.task.resultDrawing, id).toBeDefined()
      }
    }
  })

  it('frei: alle Aufgaben des Bausteins gibt es frei, mit Zahl und Einheit', () => {
    const engine = physCourseEngine(COURSE, () => 0.5)
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (let i = 0, n = 0; n < 15 && i < 3000; i++) {
          const ref = refAt(level, i)
          if (kindOf(ref) !== kind) continue
          expect(engine.hasFreeTask(ref), `${kind} ${level}`).toBe(true)
          expect(engine.prepareFree(ref).quantity, `${kind} ${level}`).toBeDefined()
          n++
        }
  })
})

// ---------------------------------------------------------------- Abwechslung, Katalog, Fragen

describe('Kräfte addieren und zerlegen: Abwechslung, Katalog, Fragen', () => {
  const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === 'zerlegen'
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
    expect(course.parts!.find((p) => p.id === 'zerlegen')!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-zerlegen')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS)
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set(['zerlegen']))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe('zerlegen')
        else expect(physTopic(COURSE)!.bank.questions.find((q) => q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe('zerlegen')
      }
  })

  it('Fragen: Nummern 41 bis 50 je Stufe, mindestens zwei je Stufe, Texte lesbar, Denkfehler auf Karten', () => {
    const topic = physTopic(COURSE)!
    const own = topic.bank.questions.filter((q) => q.part === 'zerlegen')
    for (const q of own) {
      expect(q.no % 100, q.id).toBeGreaterThanOrEqual(41)
      expect(q.no % 100, q.id).toBeLessThanOrEqual(50)
      expect(Math.floor(q.no / 100), q.id).toBe(q.level)
      expectRenderable(q.prompt, q.id)
      expectRenderable(q.explanation.detailed, q.id)
    }
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(2)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    const mine = ['phys-mis-res-ueber-summe', 'phys-mis-falsche-diagonale', 'phys-mis-komponenten-zusaetzlich', 'phys-mis-komponente-unwirklich', 'phys-mis-steiler-zieht-mehr', 'phys-mis-pythagoras-jeder-winkel', 'phys-mis-winkel-krafteck', 'phys-mis-gleichgewicht-gleich-gross', 'phys-mis-straff-entlastet', 'phys-mis-seilkraft-halbe-last', 'phys-mis-flach-traegt-mehr', 'phys-mis-seile-gleich', 'phys-mis-seil-waagerecht', 'phys-mis-rechner-quadrant']
    for (const id of mine) {
      expect(onCards.has(id), id).toBe(true)
      expect(topic.misconceptions.find((m) => m.id === id)?.why.detailed, id).toBeTruthy()
    }
  })
})
