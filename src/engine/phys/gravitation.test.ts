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
import { KRAEFTE_BORROWED, PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { type ForceFigure, type SceneProp, tipOf } from './forces.ts'
import { GESETZ_LEVEL_RULES, GEWICHT_LEVEL_RULES, GRAVITATION_GENERATORS, PAIRS, groupedLatex } from './generators/gravitation.ts'
import { valueLatex } from './motion.ts'

// M10 Schritt 3a-3: Baustein „Gewicht und Gravitation“ der Tätigkeit „Kräfte“. Gegenprobe: Die Angaben werden aus dem
// Aufgabentext gelesen (Zeichen, Zahl mit Zehnerpotenz oder Tausendergruppen, Einheit), in SI umgerechnet und mit eigenen
// Formeln und eigenen Konstanten nachgerechnet. Dazu falsche Werte, Bilder, Texte, Fehler auf Karten, gezielt üben,
// Abwechslung und Fragen.

const COURSE = 'phys-kraefte'
const LEVELS: readonly Level[] = [1, 2, 3]
const KINDS = GRAVITATION_GENERATORS.map((g) => g.kind)
const LEVEL_RULES: Readonly<Record<string, Readonly<Record<Level, readonly string[]>>>> = { gewicht: GEWICHT_LEVEL_RULES, gravitationsgesetz: GESETZ_LEVEL_RULES }
// eigene Konstante (die Aufgabe nennt sie; der Test liest sie auch aus dem Text und vergleicht)
const G_OWN = 6.67e-11

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|Infinity|\[object|null|\{m1\}|\{m2\}/)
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

// ---------------------------------------------------------------- Angaben aus dem Text

// eigene Tabelle der Einheiten (Faktor zur SI-Einheit)
const SI: Readonly<Record<string, number>> = { kg: 1, t: 1000, g: 0.001, N: 1, kN: 1000, 'm/s^2': 1, m: 1, cm: 0.01, km: 1000, 'm^3/(kg{\\cdot}s^2)': 1 }
// Zahl wie „5{,}97 \cdot 10^{24}“, „384\,400“ oder „0{,}75“
function num(text: string, exp?: string): number {
  return Number(text.replace(/\\,/g, '').replace('{,}', '.')) * 10 ** Number(exp ?? 0)
}
const symOf = (tex: string) => tex.trim().replace(/\\mathrm\{([^}]*)\}/g, '$1').replace(/[_{}\s]/g, '')

// alle Angaben „Zeichen = Zahl Einheit“ (in SI); bei gleichem Zeichen zählt die erste
function givens(text: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const m of text.matchAll(/\$([^$=]+?) = (-?\d+(?:\\,\d{3})*(?:\{,\}\d+)?)(?: \\cdot 10\^\{(-?\d+)\})?\\,\\mathrm\{([^$]+?)\}\$/g)) {
    const sym = symOf(m[1])
    const unit = m[4]
    expect(SI[unit], `Einheit ${unit} in ${text}`).toBeDefined()
    if (!(sym in out)) out[sym] = num(m[2], m[3]) * SI[unit]
  }
  return out
}

// dieselben Angaben, wie sie dastehen (Zahl und Einheit), für Fehler wie „Masse nicht in kg“
function rawGivens(text: string): Record<string, { num: number; unit: string }> {
  const out: Record<string, { num: number; unit: string }> = {}
  for (const m of text.matchAll(/\$([^$=]+?) = (-?\d+(?:\\,\d{3})*(?:\{,\}\d+)?)(?: \\cdot 10\^\{(-?\d+)\})?\\,\\mathrm\{([^$]+?)\}\$/g)) {
    const sym = symOf(m[1])
    if (!(sym in out)) out[sym] = { num: num(m[2], m[3]), unit: m[4] }
  }
  return out
}

// Ergebnis „Zeichen = Zahl Einheit“ in SI
function valueOf(latex: string): number {
  const m = /= (-?[\d{},]+)(?: \\cdot 10\^\{(-?\d+)\})?\\,\\mathrm\{([^}]+)\}$/.exec(latex.replace(/\$/g, ''))
  expect(m, latex).not.toBeNull()
  return num(m![1], m![2]) * SI[m![3]]
}
// Zahl ohne Einheit („k = 0{,}882“)
function plainOf(latex: string): number {
  const m = /= (-?[\d{},]+)(?: \\cdot 10\^\{(-?\d+)\})?$/.exec(latex.replace(/\$/g, ''))
  expect(m, latex).not.toBeNull()
  return num(m![1], m![2])
}

const close = (a: number, b: number, share = 0.006) => Math.abs(a - b) <= share * Math.max(Math.abs(a), Math.abs(b))
const FRACTION_WORDS: Readonly<Record<string, number>> = { 'halb so groß': 2, 'ein Drittel': 3, 'ein Viertel': 4, 'ein Neuntel': 9, 'ein Sechzehntel': 16, 'ein Fünfundzwanzigstel': 25 }

// die Fallbeschleunigung eines anderen Himmelskörpers als der Erde (Name im Index)
const otherG = (g: Record<string, number>) => Object.entries(g).find(([k]) => k.startsWith('g') && k !== 'gErde' && k !== 'g')![1]

// eigene Rechnung je Form (Werte in SI)
function expected(calc: Calc): number {
  const note = calc.task.note!
  const g = givens(note)
  const [, , lvText, variant] = `x:${calc.form}`.split(':')
  const lv = Number(lvText)
  const kind = calc.form.startsWith('grav:') ? (['F', 'm', 'K', 'mK', 'hin', 'zurueck', 'quer', 'heben', 'radius', 'durchmesser'].includes(variant) ? 'gewicht' : 'gesetz') : ''
  if (/\$G = /.test(note)) expect(close(g.G, G_OWN, 1e-9), note).toBe(true)
  if (kind === 'gewicht') {
    if (variant === 'F') return g.m * g.g
    if (variant === 'm') return g.FG / g.g
    if (variant === 'K') return g.m * otherG(g)
    if (variant === 'mK') return Object.entries(g).find(([k]) => k.startsWith('FG,'))![1] / otherG(g)
    if (variant === 'heben') return (g.mErde * g.gErde) / otherG(g)
    if (variant === 'radius' || variant === 'durchmesser') {
      const R = variant === 'radius' ? g.R : g.D / 2
      return ((G_OWN * g.M) / (R * R)) * g.m
    }
    // umrechnen: F_A gegeben, dazu g_A und g_B
    const [fKey, F] = Object.entries(g).find(([k]) => k.startsWith('FG,'))!
    const a = `g${fKey.slice(3)}`
    const b = Object.keys(g).find((k) => k.startsWith('g') && k !== a)!
    expect(g[a], `${a} in ${note}`).toBeDefined()
    return (F / g[a]) * g[b]
  }
  if (lv === 1) return (G_OWN * g.m1 * g.m2) / (g.r * g.r)
  if (variant === 'oberflaeche') {
    const r = g.d + g.D1 / 2 + g.D2 / 2
    return (G_OWN * g.m1 * g.m2) / (r * r)
  }
  if (variant === 'hoehe') return (G_OWN * g.m * g.M) / (g.R + g.h) ** 2
  if (variant === 'hoehe-gewicht') return g['FG,0'] * (g.R / (g.R + g.h)) ** 2
  // bruchteil: k aus den Worten, Höhe in SI
  const k = Object.entries(FRACTION_WORDS).find(([w]) => note.includes(`nur noch ${w}`))![1]
  expect(String(k), calc.form).toBe(calc.form.split(':')[3])
  return g.R * (Math.sqrt(k) - 1)
}

// rechte Seite einer Formel mit Zahlen ausgewertet: Zeichen mit Ort umbenannt (F_G… → F, g_Erde → b, anderes g_… → a)
function formulaValue(content: string, env: Record<string, number>): number {
  const tex = content.replace(/\$/g, '')
  const rhs = tex
    .slice(tex.indexOf(' = ') + 3)
    .replace(/F_\\mathrm\{G[^}]*\}/g, 'F')
    .replace(/g_\\mathrm\{Erde\}/g, 'b')
    .replace(/g_\\mathrm\{[^}]*\}/g, 'a')
  const parsed = parseLatexEquation(`y = ${rhs}`)
  if (!parsed.ok) throw new Error(`Formel nicht lesbar: ${rhs}`)
  return evaluate(parsed.rhs, env)
}

// erlaubte Werte je Fehler und Schritt (in SI; Schritte ohne Einheit als Zahl), aus den Angaben mit eigenen Formeln; auch
// weitergerechnete Fehler früherer Schritte. null: Schritt ohne Zahlen
function candidates(calc: Calc, stepId: string): Record<string, number[]> | null {
  const note = calc.task.note!
  const g = givens(note)
  const raw = rawGivens(note)
  const variant = calc.form.split(':')[2]
  const out: Record<string, number[]> = {}
  const add = (rule: string, ...values: number[]) => (out[rule.startsWith('phys-') ? rule : `phys-grav-${rule}`] ??= []).push(...values)
  const law = (m1: number, m2: number, r: number) => (G_OWN * m1 * m2) / (r * r)
  if (stepId === 'formel' || stepId === 'ansatz') return null
  if (['F', 'K', 'm', 'mK'].includes(variant)) {
    const gb = variant === 'F' || variant === 'm' ? g.g : otherG(g)
    if (variant === 'F' || variant === 'K') {
      add('mal-geteilt', g.m / gb, gb / g.m)
      add('masse-gewicht', g.m)
      add('phys-kb-masse-nicht-kg', raw.m.num * gb)
      add('falsches-g', g.m * 9.81)
    } else {
      const F = g[Object.keys(g).find((k) => k.startsWith('FG'))!]
      add('mal-geteilt', F * gb)
      add('masse-gewicht', F)
      add('kehrwert', gb / F)
      add('falsches-g', F / 9.81)
    }
    return out
  }
  if (['hin', 'zurueck', 'quer'].includes(variant)) {
    const [fKey, FA] = Object.entries(g).find(([k]) => k.startsWith('FG,'))!
    const gA = g[`g${fKey.slice(3)}`]
    const gB = g[Object.keys(g).find((k) => k.startsWith('g') && k !== `g${fKey.slice(3)}`)!]
    const m = FA / gA
    if (stepId === 'masse') {
      add('mal-geteilt', FA * gA)
      add('falsches-g', FA / gB)
      add('masse-gewicht', FA)
    } else if (stepId === 'masse-dort') add('masse-aendert', (m * gB) / gA, (m * gA) / gB)
    else {
      add('gewicht-gleich', FA)
      add('verhaeltnis-kehrwert', (FA * gA) / gB)
      add('mal-geteilt', FA * gA * gB)
      add('falsches-g', FA)
      add('masse-gewicht', FA * gB)
      add('masse-aendert', (m * gB * gB) / gA, m * gA)
    }
    return out
  }
  if (variant === 'heben') {
    const [mE, gE, gB] = [g.mErde, g.gErde, otherG(g)]
    const F = mE * gE
    if (stepId === 'kraft') {
      add('masse-gewicht', mE)
      add('mal-geteilt', mE / gE)
      add('falsches-g', mE * gB)
    } else {
      add('falsches-g', mE)
      add('verhaeltnis-kehrwert', (mE * gB) / gE)
      add('mal-geteilt', F * gB, mE / gE / gB)
      add('masse-gewicht', mE / gB)
    }
    return out
  }
  if (variant === 'radius' || variant === 'durchmesser') {
    const R = variant === 'radius' ? g.R : g.D / 2
    const gOf = (x: number) => (G_OWN * g.M) / (x * x)
    const gAt = gOf(R)
    if (stepId === 'radius') {
      add('durchmesser', g.D)
      add('phys-vorsatz-nicht-umgerechnet', R / 1000)
      return out
    }
    const factor = stepId === 'g' ? 1 : g.m
    add('durchmesser', gOf(2 * R) * factor)
    add('phys-vorsatz-nicht-umgerechnet', gOf(R / 1000) * factor)
    add('nicht-quadriert', ((G_OWN * g.M) / R) * factor)
    add('m-nicht-gekuerzt', gAt * g.m * factor)
    if (stepId === 'gewicht') {
      add('falsches-g', g.m * 9.81)
      add('phys-kb-masse-nicht-kg', raw.m.num * gAt)
    }
    return out
  }
  if (variant === 'kraft' || variant === 'beide') {
    const F = law(g.m1, g.m2, g.r)
    if (stepId === 'gegenkraft') add('schwerer-staerker', (F * g.m1) / g.m2, (F * g.m2) / g.m1)
    else {
      const f = raw.r.unit === 'cm' ? 100 : raw.r.unit === 'km' ? 1000 : 1
      add('nicht-quadriert', (G_OWN * g.m1 * g.m2) / g.r)
      add('summe', (G_OWN * (g.m1 + g.m2)) / (g.r * g.r))
      add('g-statt-G', (9.81 * g.m1 * g.m2) / (g.r * g.r))
      add('phys-vorsatz-nicht-umgerechnet', law(g.m1, g.m2, g.r / f))
    }
    return out
  }
  if (variant === 'oberflaeche') {
    const r = g.d + g.D1 / 2 + g.D2 / 2
    const rs = { oberflaeche: g.d, durchmesser: g.d + g.D1 + g.D2, 'phys-vorsatz-nicht-umgerechnet': r * 100 }
    for (const [rule, x] of Object.entries(rs)) add(rule, stepId === 'abstand' ? x : law(g.m1, g.m2, x))
    if (stepId === 'kraft') add('nicht-quadriert', (G_OWN * g.m1 * g.m2) / r)
    return out
  }
  if (variant === 'hoehe') {
    const r = g.R + g.h
    const rs = { 'hoehe-statt-abstand': g.h, 'hoehe-vergessen': g.R, durchmesser: 2 * g.R + g.h }
    for (const [rule, x] of Object.entries(rs)) add(rule, stepId === 'abstand' ? x : law(g.m, g.M, x))
    if (stepId === 'kraft') {
      add('phys-vorsatz-nicht-umgerechnet', law(g.m, g.M, r / 1000))
      add('nicht-quadriert', (G_OWN * g.m * g.M) / r)
      add('phys-kb-masse-nicht-kg', law(raw.m.num, g.M, r))
    }
    return out
  }
  if (variant === 'hoehe-gewicht') {
    const ks = { 'hoehe-statt-abstand': (g.R / g.h) ** 2, 'nicht-quadriert': g.R / (g.R + g.h), 'verhaeltnis-kehrwert': ((g.R + g.h) / g.R) ** 2 }
    for (const [rule, k] of Object.entries(ks)) add(rule, stepId === 'faktor' ? k : g['FG,0'] * k)
    if (stepId === 'gewicht') add('gewicht-gleich', g['FG,0'])
    return out
  }
  // bruchteil
  const k = Number(calc.form.split(':')[3])
  if (stepId === 'verhaeltnis') {
    add('wurzel-vergessen', k)
    add('verhaeltnis-kehrwert', 1 / Math.sqrt(k))
  } else {
    add('abstand-statt-hoehe', g.R * Math.sqrt(k))
    add('wurzel-vergessen', g.R * (k - 1))
  }
  return out
}

describe('Gewicht und Gravitation: Gegenprobe aus dem Text', () => {
  it.each(LEVELS)('Stufe %i: Ergebnis aus den Angaben nachgerechnet, letzter Schritt frei', (level) => {
    for (const kind of KINDS)
      for (const calc of calcs(level, 200, kind)) {
        const where = `${calc.form} ${calc.substance}: ${calc.task.note}`
        const result = valueOf(calc.task.resultLatex!)
        expect(close(result, expected(calc)), `${where}\n${calc.task.resultLatex} statt ${expected(calc)}`).toBe(true)
        const last = calc.task.steps.at(-1)!
        expect(last.numeric, where).toBeDefined()
        const right = last.choices.find((c) => c.correct)!
        expect(close(valueOf(right.content), result, 1e-9), where).toBe(true)
      }
  })

  it('Zwischenschritte: Masse, Abstand, g, Faktor und Verhältnis passen zur eigenen Rechnung', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 150, kind)) {
          const g = givens(calc.task.note!)
          for (const step of calc.task.steps) {
            const right = step.choices.find((c) => c.correct)!.content
            if (step.id === 'masse' && calc.form === 'grav:2:hin') {
              expect(close(valueOf(right), g['FG,Erde'] / g.gErde), calc.form).toBe(true)
              checked++
            }
            if (step.id === 'abstand' && calc.form === 'grav:2:hoehe') {
              expect(close(valueOf(right), g.R + g.h), calc.form).toBe(true)
              checked++
            }
            if (step.id === 'abstand' && calc.form === 'grav:2:oberflaeche') {
              expect(close(valueOf(right), g.d + g.D1 / 2 + g.D2 / 2), calc.form).toBe(true)
              checked++
            }
            if (step.id === 'g') {
              const R = calc.form.endsWith('durchmesser') ? g.D / 2 : g.R
              expect(close(valueOf(right), (G_OWN * g.M) / (R * R)), calc.form).toBe(true)
              checked++
            }
            if (step.id === 'faktor') {
              expect(close(plainOf(right), (g.R / (g.R + g.h)) ** 2), calc.form).toBe(true)
              checked++
            }
            if (step.id === 'verhaeltnis') {
              expect(close(plainOf(right), Math.sqrt(Number(calc.form.split(':')[3]))), calc.form).toBe(true)
              checked++
            }
          }
        }
    expect(checked).toBeGreaterThan(150)
  })

  it('falsche Werte des letzten Schritts: weit genug weg und passend zu ihrem Fehler', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 200, kind)) {
          const g = givens(calc.task.note!)
          const last = calc.task.steps.at(-1)!
          const right = valueOf(calc.task.resultLatex!)
          for (const c of last.choices.filter((x) => !x.correct)) {
            const wrong = valueOf(c.content)
            expect(close(wrong, right, 0.055), `${calc.form}: ${c.content} zu nah`).toBe(false)
            const ratio = Math.log10(wrong / right)
            if (c.errorRuleId === 'phys-vorsatz-nicht-umgerechnet' && last.id !== 'g') {
              // km statt m: Kraft 10⁶-mal so groß; cm statt m: 10⁴-mal
              expect([4, 6].some((e) => Math.abs(Math.abs(ratio) - e) < 0.01), `${calc.form}: ${c.content}`).toBe(true)
              checked++
            }
            if (c.errorRuleId === 'phys-kb-masse-nicht-kg') {
              expect(Math.abs(Math.abs(ratio) - 3), `${calc.form}: ${c.content}`).toBeLessThan(0.01)
              checked++
            }
            if (c.errorRuleId === 'phys-grav-gewicht-gleich') {
              const given = Object.entries(g).find(([k]) => k.startsWith('FG,'))![1]
              expect(close(wrong, given), `${calc.form}: ${c.content}`).toBe(true)
              checked++
            }
            if (c.errorRuleId === 'phys-grav-schwerer-staerker') {
              expect(Math.abs(Math.abs(ratio) - Math.log10(g.m2 / g.m1)), `${calc.form}: ${c.content}`).toBeLessThan(0.01)
              checked++
            }
            if (c.errorRuleId === 'phys-grav-abstand-statt-hoehe') {
              expect(close(wrong, right + g.R), `${calc.form}: ${c.content}`).toBe(true)
              checked++
            }
          }
        }
    expect(checked).toBeGreaterThan(150)
  })

  it('Antworten: mindestens drei je Schritt, genau eine richtig, alle verschieden, falsche mit Fehler der Physik', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 150, kind)) {
          for (const step of calc.task.steps) {
            expect(step.choices.length, `${calc.form} ${step.id}`).toBeGreaterThanOrEqual(3)
            expect(step.choices.filter((c) => c.correct).length, `${calc.form} ${step.id}`).toBe(1)
            const contents = step.choices.map((c) => c.content)
            expect(new Set(contents).size, `${calc.form} ${step.id}`).toBe(contents.length)
            for (const c of step.choices.filter((x) => !x.correct)) expect(c.errorRuleId, `${calc.form} ${step.id}`).toMatch(/^phys-/)
          }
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
            const unitless = step.id === 'faktor' || step.id === 'verhaeltnis'
            for (const c of step.choices.filter((x) => !x.correct)) {
              const wrong = unitless ? plainOf(c.content) : valueOf(c.content)
              const own = cands[c.errorRuleId!] ?? []
              expect(own.some((v) => close(v, wrong)), `${calc.form} ${step.id}: ${c.content} (${c.errorRuleId}) passt zu keinem eigenen Wert ${own.join(', ')}\n${calc.task.note}`).toBe(true)
              checked++
            }
          }
    expect(checked).toBeGreaterThan(2000)
  })

  it('Formeln zum Auswählen: Die richtige ergibt mit den Zahlen der Aufgabe den eigenen Wert', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 120, kind)) {
          const g = givens(calc.task.note!)
          const variant = calc.form.split(':')[2]
          for (const step of calc.task.steps.filter((st) => st.id === 'formel' || st.id === 'ansatz')) {
            const fKey = Object.keys(g).find((k) => k.startsWith('FG'))
            const asked = variant === 'F' || variant === 'm' ? g.g : variant === 'K' || variant === 'mK' ? otherG(g) : 0
            const env: Record<string, number> = { a: asked, b: 9.81, g: 9.81, G: G_OWN, m: g.m ?? 0, M: g.M ?? 0, R: variant === 'durchmesser' ? g.D / 2 : (g.R ?? 0), h: g.h ?? 0, r: g.r ?? 0, m_1: g.m1 ?? 0, m_2: g.m2 ?? 0, F: fKey ? g[fKey] : 0 }
            const want =
              variant === 'F' || variant === 'K' ? g.m * asked
              : variant === 'm' || variant === 'mK' ? env.F / asked
              : variant === 'radius' || variant === 'durchmesser' ? (G_OWN * g.M) / (env.R * env.R)
              : variant === 'hoehe-gewicht' ? env.F * (g.R / (g.R + g.h)) ** 2
              : (G_OWN * g.m1 * g.m2) / (g.r * g.r)
            const right = step.choices.find((c) => c.correct)!
            expect(close(formulaValue(right.content, env), want, 1e-9), `${calc.form} ${step.id}: ${right.content}`).toBe(true)
            checked++
          }
        }
    expect(checked).toBeGreaterThan(300)
  })

  it('Kugeln im Labor durchdringen sich nie: Abstand der Mittelpunkte größer als beide Radien zusammen', () => {
    // eigene Dichten bzw. Durchmesser (Blei, Stahl, Gusseisen; Bowlingkugeln 21,8 cm)
    const RHO: Readonly<Record<string, number>> = { drehwaage: 11340, stahlkugeln: 7850, kugelhanteln: 7200 }
    const radiusOf = (id: string, m: number) => (id === 'bowling' ? 0.109 : ((3 * m) / (4 * Math.PI * RHO[id])) ** (1 / 3))
    for (const pair of PAIRS.filter((p) => p.id in RHO || p.id === 'bowling'))
      for (const r of pair.r) expect(r.si, `${pair.id} r = ${r.tex}`).toBeGreaterThan(radiusOf(pair.id, Math.max(...pair.m1.map((x) => x.si))) + radiusOf(pair.id, Math.max(...pair.m2.map((x) => x.si))))
  })

  it('jeder Satellit kommt mit jeder seiner Höhen vor (keine Daten, die nie drankommen)', () => {
    const seen = new Set<string>()
    for (const calc of calcs(2, 700, 'gravitationsgesetz')) if (calc.form === 'grav:2:hoehe') seen.add(`${calc.substance}:${givens(calc.task.note!).h / 1000}`)
    const ids = new Set([...seen].map((x) => x.split(':')[0]))
    expect(ids.size, [...ids].join(', ')).toBe(15)
    for (const h of ['iss:400', 'tiangong:380', 'mondfaehre:15', 'mondsonde:50', 'venussonde:250']) expect(seen.has(h), h).toBe(true)
  })

  it('Zahlen: Tausendergruppen, Zehnerpotenzen bis 10²³ und bis 10⁻⁸ mit drei gültigen Ziffern', () => {
    expect(groupedLatex(384400)).toBe('384\\,400')
    expect(groupedLatex(6371)).toBe('6371')
    expect(valueLatex(3.5248e22)).toBe('3{,}52 \\cdot 10^{22}')
    expect(valueLatex(2.4148e-8)).toBe('2{,}41 \\cdot 10^{-8}')
  })
})

// ---------------------------------------------------------------- Bilder

function expectInside(fig: ForceFigure, context: string) {
  const { view } = fig
  const inside = (p: { x: number; y: number }) => p.x >= view.x - 0.5 && p.x <= view.x + view.w + 0.5 && p.y >= view.y - 0.5 && p.y <= view.y + view.h + 0.5
  for (const a of fig.arrows) expect(inside(a.from) && inside(tipOf(a)) && inside(a.label), `${context}: Pfeil ${a.id} im Ausschnitt`).toBe(true)
}
const balls = (fig: ForceFigure) => fig.props.filter((p): p is Extract<SceneProp, { kind: 'ball' }> => p.kind === 'ball')
const spans = (fig: ForceFigure) => fig.props.filter((p): p is Extract<SceneProp, { kind: 'span' }> => p.kind === 'span')

describe('Gewicht und Gravitation: Bilder', () => {
  it('Gewichtskraft am Kraftmesser: Pfeile nach unten im Verhältnis der Kräfte, je Himmelskörper ein Name', () => {
    for (const level of LEVELS)
      for (const calc of calcs(level, 150, 'gewicht')) {
        const fig = calc.task.resultForces!
        expect(fig, calc.form).toBeDefined()
        expectInside(fig, calc.form)
        if (level === 3) {
          // Himmelskörper mit Körper an der Oberfläche: Kraft zum Mittelpunkt, Radius als Maßlinie vom Mittelpunkt bis zum Rand
          const [planet] = balls(fig)
          const [r] = spans(fig)
          expect(fig.arrows[0].angle, calc.form).toBe(270)
          expect(Math.hypot(r.to.x - r.from.x, r.to.y - r.from.y), calc.form).toBeCloseTo(planet.r, 6)
          continue
        }
        const g = givens(calc.task.note!)
        const names = fig.props.filter((p) => p.kind === 'label').map((p) => (p.kind === 'label' ? p.tex : ''))
        for (const a of fig.arrows) expect(a.angle, calc.form).toBe(270)
        expect(names.length, calc.form).toBe(fig.arrows.length)
        if (fig.arrows.length === 2 && Math.min(...fig.arrows.map((a) => a.length)) > 24.5) {
          // gleiche Masse: Verhältnis der g; beim Heben gleiche Kraft
          const [a, b] = fig.arrows
          const want = calc.form === 'grav:2:heben' ? 1 : (g[`g${a.id.slice(3).replace(/^./, (c) => c.toUpperCase())}`] ?? 0) / (g[`g${b.id.slice(3).replace(/^./, (c) => c.toUpperCase())}`] ?? 1)
          if (calc.form !== 'grav:2:heben' && !(want > 0)) continue
          expect(close(a.length / b.length, want, 0.01), `${calc.form}: ${a.length} : ${b.length} statt ${want}`).toBe(true)
        }
      }
  })

  it('zwei Körper: gleich lange Kräfte aufeinander zu, r von Mittelpunkt zu Mittelpunkt, maßstäbliche Bahnen stimmen', () => {
    let scaled = 0
    for (const level of LEVELS)
      for (const calc of calcs(level, 150, 'gravitationsgesetz')) {
        const fig = calc.task.resultForces!
        expectInside(fig, calc.form)
        const [big, small] = balls(fig)
        const r = spans(fig).find((s) => s.tex === 'r')!
        expect(r.from.x, calc.form).toBeCloseTo(big.center.x, 6)
        expect(r.to.x, calc.form).toBeCloseTo(small.center.x, 6)
        const onSmall = fig.arrows.find((a) => a.id === 'f-klein')!
        expect(onSmall.from, calc.form).toEqual(small.center)
        expect(onSmall.angle, calc.form).toBe(180)
        const onBig = fig.arrows.find((a) => a.id === 'f-gross')
        if (onBig) {
          expect(onBig.from, calc.form).toEqual(big.center)
          expect(onBig.angle, calc.form).toBe(0)
          expect(onBig.length, calc.form).toBe(onSmall.length)
        }
        // Maßlinien einer Zeile stoßen aneinander und reichen zusammen von Mittelpunkt zu Mittelpunkt
        const rows = new Map<number, Extract<SceneProp, { kind: 'span' }>[]>()
        for (const s of spans(fig)) rows.set(s.from.y, [...(rows.get(s.from.y) ?? []), s])
        for (const row of rows.values()) {
          const sorted = [...row].sort((x, y) => x.from.x - y.from.x)
          expect(sorted[0].from.x, calc.form).toBeCloseTo(big.center.x, 6)
          expect(sorted.at(-1)!.to.x, calc.form).toBeCloseTo(small.center.x, 6)
          for (let i = 1; i < sorted.length; i++) expect(sorted[i].from.x, calc.form).toBeCloseTo(sorted[i - 1].to.x, 6)
        }
        if (calc.task.resultNote!.includes('maßstäblich.') && !calc.task.resultNote!.includes('nicht maßstäblich')) {
          const g = givens(calc.task.note!)
          const R = g.R
          const h = calc.form.startsWith('grav:3:bruchteil') ? valueOf(calc.task.resultLatex!) : g.h
          expect(close(small.center.x / big.r, (R + h) / R, 0.01), calc.form).toBe(true)
          scaled++
        }
      }
    expect(scaled).toBeGreaterThan(20)
  })
})

// ---------------------------------------------------------------- Fehler, Karten, gezielt üben

const ruleIdsOf = (steps: readonly GuidedStep[]) => steps.flatMap((s) => s.choices.flatMap((c) => (c.errorRuleId ? [c.errorRuleId] : [])))
const OWN = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-grav-'))
const ERRORS = [...new Set(GRAVITATION_GENERATORS.flatMap((g) => g.errors))]

describe('Gewicht und Gravitation: Fehler, Karten, gezielt üben', () => {
  it('jeder Fehler kommt vor, steht auf einer Karte der Tätigkeit und im Katalog der Tätigkeit', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const kind of KINDS) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const r of seen) expect(ERRORS, `${r} fehlt in errors`).toContain(r)
    for (const id of ERRORS) {
      expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte`).toBe(true)
      expect(findError(id), id).toBeDefined()
      expect(id.startsWith('phys-grav-') || id.startsWith('phys-kb-') || KRAEFTE_BORROWED.includes(id), `${id} gehört nicht zu „Kräfte“`).toBe(true)
    }
    expect(OWN.length).toBe(18)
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
          // kein Platzhalter stehen geblieben („$r = {r}$“; in Formeln steht {r} sonst etwa in \frac{…}{r})
          expect(calc.task.note!, calc.form).not.toMatch(/= \{r\}/)
          expect(calc.task.note!.trim().endsWith('?'), calc.form).toBe(true)
          expect(calc.task.note!, calc.form).not.toMatch(/ {2}|\( |\$\$/)
          expectRenderable(calc.task.resultNote!, calc.form)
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
      for (const g of GRAVITATION_GENERATORS) for (const r of LEVEL_RULES[g.kind][level]) expect(seen.has(r), `Stufe ${level}: ${r}`).toBe(true)
    }
  })

  it('gezielt üben: zu jedem Fehler eine Aufgabe, in der er sicher als Antwort steht', () => {
    for (const rule of ERRORS.filter((r) => r.startsWith('phys-grav-'))) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`grav-fokus:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(ruleIdsOf(calc.task.steps), rule).toContain(rule)
    }
    // mit Fokus in jeder Stufe: Der Fehler steht sicher da
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const rule of LEVEL_RULES[kind][level])
          for (const calc of calcs(level, 6, kind, rule)) expect(ruleIdsOf(calc.task.steps), `${kind} ${level} ${rule} ${calc.form}`).toContain(rule)
  })

  it('Karten: Beispiele lassen sich bauen, gehören zur Karte und zeigen ein Bild', () => {
    for (const id of ['phys-masse-gewicht', 'phys-gravitationsgesetz', 'phys-fallbeschleunigung', 'phys-abstand-mittelpunkte']) {
      const card = cardById(id)!
      expect(card.topic).toBe(COURSE)
      expectRenderable(card.memo, id)
      expectRenderable(card.note!, id)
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

  it('frei: alle Aufgaben des Bausteins gibt es frei, mit Zahl und Einheit', () => {
    const engine = physCourseEngine(COURSE, () => 0.5)
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (let i = 0, n = 0; n < 15 && i < 3000; i++) {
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

describe('Gewicht und Gravitation: Abwechslung, Katalog, Fragen', () => {
  const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === 'gravitation'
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
    expect(course.parts!.find((p) => p.id === 'gravitation')!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-gravitation')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS)
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set(['gravitation']))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe('gravitation')
        else expect(physTopic(COURSE)!.bank.questions.find((q) => q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe('gravitation')
      }
  })

  it('Fragen: Nummern 31 bis 40 je Stufe, mindestens zwei je Stufe, Texte lesbar, Denkfehler auf Karten', () => {
    const topic = physTopic(COURSE)!
    const own = topic.bank.questions.filter((q) => q.part === 'gravitation')
    for (const q of own) {
      expect(q.no % 100, q.id).toBeGreaterThanOrEqual(31)
      expect(q.no % 100, q.id).toBeLessThanOrEqual(40)
      expect(Math.floor(q.no / 100), q.id).toBe(q.level)
      expectRenderable(q.prompt, q.id)
      expectRenderable(q.explanation.detailed, q.id)
    }
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(2)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const id of ['phys-mis-masse-ort', 'phys-mis-weltraum-schwerelos', 'phys-mis-abstand-linear', 'phys-mis-r-oberflaeche', 'phys-mis-federwaage-masse', 'phys-mis-g-nur-masse', 'phys-mis-abstand-egal', 'phys-mis-abstand-verkehrt', 'phys-mis-klein-zieht-schwaecher']) {
      expect(onCards.has(id), id).toBe(true)
      expect(topic.misconceptions.find((m) => m.id === id)?.why.detailed, id).toBeTruthy()
    }
  })
})
