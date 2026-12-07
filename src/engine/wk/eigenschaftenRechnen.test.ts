import { describe, expect, it } from 'vitest'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { GuidedStep } from '../guided/types.ts'
import type { Calc } from '../quiz/calc.ts'
import { GENERATED_MIN } from '../quiz/numbers.ts'
import type { Explanation } from '../quiz/types.ts'
import { createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { WK_CALCS, wkCardExample, wkCourseEngine, wkGenerators } from './engine.ts'
import { WK_ERROR_RULES, wkErrorRule } from './errorRules.ts'
import { wkFigureById } from './figures.ts'
import { findWkTaskWithError } from './focus.ts'
import { SLIDE_TASKS, containsNumber, showsSlideTask } from './generators/ekShared.ts'
import { METALS, OTHER_MATERIALS } from './materials.ts'
import { sketchNumber } from './propertySketches.ts'

// Prüfung der Rechnungen im Thema „Eigenschaften und Kennwerte“ (M5 Schritt 5a-2): Jede Antwort wird aus den Werten der
// Aufgabe (functionLatex, unabhängig von den Erzeugern gelesen) und der Kennwerttabelle nachgerechnet, jede falsche gegen die
// Formel ihres Rechenfehlers (das sind die Katalogbeispiele); Bilder passen zur Aufgabe, Wiedemann-Franz bleibt nahe an der
// Tabelle, Zahlen der Folienaufgaben kommen nicht vor, jeder Fehler steht auf einer Karte, gezieltes Üben, Abwechslung.

const COURSE = 'wk-eigenschaften'
const RULES = WK_ERROR_RULES.filter((r) => r.course === COURSE)
const T = String.raw

const calcsAt = (level: Level, count: number): Calc[] => Array.from({ length: count }, (_, i) => WK_CALCS.generatedCalc(COURSE, { level, seed: GENERATED_MIN + i * 977 })!)

const wordInMath = (latex: string) =>
  latex
    .replace(/\\(text|mathrm|operatorname|begin|end)\{[^{}]*\}/g, ' ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .match(/[A-Za-zÄÖÜäöüß]{4,}/)?.[0]

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN(?![A-Z0-9])|\[object|\bnull\b|Infinity/)
  expect((text.match(/(?<!\\)\$/g) ?? []).length % 2, `${context}: ungerade Zahl von $`).toBe(0)
  // Regeln: Einheiten nie als Text mit Hochzahl (g/cm³, 10⁻⁶), Dezimalkomma auch in Formeln
  expect(text, context).not.toMatch(/cm³|mm²|10⁻/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') {
      expect(segment.latex, `${context}: Befehl ohne Backslash`).not.toMatch(/(?<!\\)\b(approx|cdot|frac|mathrm|text|rho|kappa|lambda|alpha|Delta|Omega|circ|vartheta)\b/)
      expect(segment.latex, `${context}: Dezimalpunkt oder Komma ohne Klammern`).not.toMatch(/\d[.]\d|\d,\d/)
      expect(wordInMath(segment.latex), `${context}: Text in der Formel ${segment.latex}`).toBeUndefined()
      expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
    } else expect(segment.text, `${context}: Hochzahl oder Index als Zeichen außerhalb von $…$`).not.toMatch(/[₀-₉⁰-⁹⁺⁻¹²³]/)
  }
}
const expectExplanation = (e: Explanation, context: string) => {
  expectRenderable(e.detailed, `${context} (ausführlich)`)
  expectRenderable(e.short, `${context} (kurz)`)
}

// ---------------------------------------------------------------- Werte lesen

// Zahl am Anfang einer Formel: „4{,}24\,\mathrm{mm^2}“, „2{,}28 \cdot 10^{7}\,\mathrm{S/m}“, „-24\,\%“, „+76\,\%“
function leadingNumber(latex: string): number {
  const m = /^\s*([+-]?\d+(?:\{,\}\d+)?)(?:\s*\\cdot\s*10\^\{(-?\d+)\})?/.exec(latex)
  if (!m) throw new Error(`keine Zahl in ${latex}`)
  return Number(m[1].replace('{,}', '.')) * 10 ** Number(m[2] ?? 0)
}
// Zahl einer Antwort (erste Formel)
const numberOf = (content: string) => leadingNumber(/\$([^$]*)\$/.exec(content)![1])
const unitOf = (content: string) => /\\mathrm\{([^}]*)\}\$?$/.exec(/\$([^$]*)\$/.exec(content)![1])?.[1] ?? ''

// Gegebene Werte aus functionLatex: „l_0 = 600\,\mathrm{mm}, \quad \vartheta_0 = 18\,^\circ\mathrm{C}, …“ → Name → Zahl und Einheit
type Given = ReadonlyMap<string, { readonly value: number; readonly unit: string }>
function givenOf(calc: Calc): Given {
  const map = new Map<string, { value: number; unit: string }>()
  // mehr als zwei Angaben stehen in Zeilen (gathered, Zeilen getrennt durch \\)
  const body = calc.task.functionLatex!.replace(/\\(begin|end)\{gathered\}/g, '').trim()
  for (const part of body.split(/, \\quad | \\\\ /)) {
    const i = part.indexOf(' = ')
    if (i < 0) continue
    const rhs = part.slice(i + 3)
    map.set(part.slice(0, i).trim(), { value: leadingNumber(rhs), unit: /\\mathrm\{([^}]*)\}\s*$/.exec(rhs)?.[1] ?? '' })
  }
  return map
}
function get(g: Given, name: string): number {
  const v = g.get(name)
  if (!v) throw new Error(`kein Wert ${name} in ${[...g.keys()].join(' | ')}`)
  return v.value
}
const unit = (g: Given, name: string) => g.get(name)!.unit

// Kennwerte der Tabelle als Zahl, nach Elementsymbol oder Id
const material = (id: string) => METALS.find((m) => m.id === id) ?? OTHER_MATERIALS.find((m) => m.id === id)
const tableValue = (id: string, key: 'density' | 'alpha' | 'rhoEl' | 'lambda') => Number((material(id) as Record<string, unknown>)[key])
const SHORT_IDS: Readonly<Record<string, string>> = { PE: 'pe', PP: 'pp', PA: 'pa', PVC: 'pvc', Keramik: 'al2o3', Glas: 'glas' }
const idOfIndex = (index: string) => SHORT_IDS[index] ?? index
// Indizes in einer Formel wie \rho_\text{Fe} bzw. \rho_{\text{el},\text{Cu}}
const indices = (calc: Calc, pattern: RegExp) => [...calc.task.functionLatex!.matchAll(pattern)].map((m) => m[1])

const ENERGY: Readonly<Record<string, number>> = { J: 1, kJ: 1e3, MJ: 1e6 }
const TIME: Readonly<Record<string, number>> = { s: 1, min: 60, h: 3600 }
const LENGTH_MM: Readonly<Record<string, number>> = { mm: 1, cm: 10, m: 1000 }
const round3 = (x: number) => Number(x.toPrecision(3))
// Gebiet der Folienaufgaben je Rechenart (unabhängig von den Erzeugern aufgeschrieben)
const SLIDE_TOPICS: Readonly<Record<string, string>> = {
  'ek-masse': 'masse',
  'ek-schwimmt': 'masse',
  'ek-ziel': 'masse',
  'ek-ausdehnung': 'ausdehnung',
  'ek-widerstand': 'leiter',
  'ek-leiter': 'leiter',
  'ek-wand': 'wand',
}
const LORENZ = 2.44e-8

// Erwartete Werte je Schritt: richtig und je Rechenfehler (mehrere Werte möglich); string: Text in der richtigen Antwort
type Expected = { readonly correct: number | string; readonly wrong: Readonly<Record<string, number | readonly number[]>>; readonly exact?: boolean }

function expectedValues(calc: Calc, step: GuidedStep): Expected | null {
  const g = givenOf(calc)
  const [kind, , sub] = calc.form.split(':')
  const key = `${kind}:${sub}:${step.id}`
  // Dichten mit Index (\rho_\text{Fe}) der Reihe nach, ohne \rho_\text{el}
  const rhoOf = (i: number) => {
    const raw = indices(calc, /\\rho_\\text\{([^}]+)\}/g).filter((x) => x !== 'el')[i]
    return [idOfIndex(raw), get(g, T`\rho_\text{${raw}}`)] as const
  }
  const savings = (a: number, b: number): Expected => ({
    correct: ((a - b) / a) * 100,
    wrong: { 'wk-ek-ersparnis-bezug-neu': ((a - b) / b) * 100, 'wk-ek-ersparnis-anteil': (b / a) * 100, 'wk-ek-ersparnis-faktor': (a / b) * 100 },
  })
  switch (key) {
    case 'ek-masse:masse:masse': {
      const [rho, v] = [get(g, T`\rho`), get(g, 'V')]
      return { correct: rho * v, wrong: { 'wk-ek-masse-kehrwert': v / rho, 'wk-ek-masse-dichte-durch-volumen': rho / v } }
    }
    case 'ek-masse:ersparnis:alt':
    case 'ek-masse:ersparnis:neu': {
      const toDm3 = { cm3: 1e-3, dm3: 1, m3: 1000 }[calc.form.split(':')[3] as 'cm3' | 'dm3' | 'm3']
      const v = get(g, 'V') * toDm3
      const [, rho] = rhoOf(step.id === 'alt' ? 0 : 1)
      const m = rho * v
      return { correct: m, wrong: { 'wk-ek-masse-kehrwert': v / rho, 'wk-ek-volumen-einheit': [m * 1000, m / 1000] } }
    }
    case 'ek-masse:ersparnis:ersparnis':
    case 'ek-masse:tausch:ersparnis':
      return savings(rhoOf(0)[1], rhoOf(1)[1])
    case 'ek-masse:tausch:neu': {
      const [a, b] = [rhoOf(0)[1], rhoOf(1)[1]]
      const m = get(g, T`m_\text{alt}`)
      return { correct: (m * b) / a, wrong: { 'wk-ek-dichteverhaeltnis-kehrwert': (m * a) / b, 'wk-ek-nur-volumen': m / a, 'wk-ek-dichte-differenz': m - (a - b) } }
    }
    case 'ek-schwimmt:dichte:dichte': {
      const [m, v] = [get(g, 'm'), get(g, 'V')]
      return { correct: m / v, wrong: { 'wk-ek-dichte-kehrwert': v / m, 'wk-ek-dichte-produkt': m * v } }
    }
    case 'ek-schwimmt:dichte:urteil': {
      const rho = get(g, 'm') / get(g, 'V')
      return { correct: rho < 1 ? 'Es schwimmt' : 'Es sinkt', wrong: {} }
    }
    case 'ek-schwimmt:gleich:faktor': {
      const [a, b] = [rhoOf(0)[1], rhoOf(1)[1]]
      return { correct: a / b, wrong: { 'wk-ek-dichteverhaeltnis-kehrwert': b / a, 'wk-ek-dichte-differenz': a - b } }
    }
    case 'ek-schwimmt:gleich:masse': {
      const [a, b] = [rhoOf(0)[1], rhoOf(1)[1]]
      const mA = numberOf(step.question)
      const f = round3(a / b)
      return { correct: mA / f, wrong: { 'wk-ek-dichteverhaeltnis-kehrwert': mA * f, 'wk-ek-nur-volumen': mA / a, 'wk-ek-dichte-differenz': mA - (a - b) } }
    }
    case 'ek-schwimmt:gleich:urteil':
      return { correct: rhoOf(1)[1] < 1 ? 'Es schwimmt' : 'Es sinkt', wrong: {} }
    case `ek-ziel:${sub}:grenze`: {
      const rho = rhoOf(0)[1]
      const x = Number(sub) / 100
      return { correct: rho * (1 - x), wrong: { 'wk-ek-ersparnis-anteil': rho * x, 'wk-ek-ersparnis-bezug-neu': rho / (1 + x) } }
    }
    case 'ek-ausdehnung:laenge:dl':
    case 'ek-ausdehnung:neu:dl':
    case 'ek-ausdehnung:spanne:sommer':
    case 'ek-ausdehnung:spanne:winter': {
      const inMeters = unit(g, 'l_0') === 'm'
      const l0 = get(g, 'l_0') * (inMeters ? 1000 : 1)
      const a = get(g, T`\alpha`)
      const t0 = get(g, T`\vartheta_0`)
      const t1 = step.id === 'sommer' ? get(g, T`\vartheta_\text{S}`) : step.id === 'winter' ? get(g, T`\vartheta_\text{W}`) : get(g, T`\vartheta_1`)
      const dl = l0 * a * (t1 - t0)
      const wrong: Record<string, number> = { 'wk-ek-dl-temperatur': l0 * a * t1, 'wk-ek-dl-kelvin': l0 * a * (t1 + 273.15) }
      if (inMeters) wrong['wk-ek-dl-meter'] = dl / 1000
      else wrong['wk-ek-dl-ohne-potenz'] = dl * 1e6
      if (dl < 0) wrong['wk-ek-dl-vorzeichen'] = -dl
      return { correct: dl, wrong }
    }
    case 'ek-ausdehnung:neu:neu': {
      const l0 = get(g, 'l_0')
      const dlStep = calc.task.steps.find((s) => s.id === 'dl')!
      const dl = numberOf(dlStep.choices.find((c) => c.correct)!.content) / 1000
      return { correct: l0 + dl, exact: true, wrong: { 'wk-ek-dl-vorzeichen': l0 - dl, 'wk-ek-dl-meter': l0 + dl * 1000, 'wk-ek-dl-nur-aenderung': Math.abs(dl) } }
    }
    case 'ek-ausdehnung:spanne:spanne': {
      const l0 = get(g, 'l_0') * 1000
      const a = get(g, T`\alpha`)
      const [t0, ts, tw] = [get(g, T`\vartheta_0`), get(g, T`\vartheta_\text{S}`), get(g, T`\vartheta_\text{W}`)]
      const span = l0 * a * (ts - tw)
      return { correct: span, wrong: { 'wk-ek-dl-spanne-vorzeichen': l0 * a * (ts - t0 + tw - t0), 'wk-ek-dl-spanne-halb': span / 2, 'wk-ek-dl-meter': span / 1000 } }
    }
    case 'ek-ausdehnung:rueck:dT':
    case 'ek-ausdehnung:rueck:T': {
      const l0 = get(g, 'l_0') * 1000
      const a = get(g, T`\alpha`)
      const s = get(g, 's')
      const t0 = get(g, T`\vartheta_0`)
      const dT = s / (l0 * a)
      if (step.id === 'dT') return { correct: dT, wrong: { 'wk-ek-dl-meter': dT * 1000, 'wk-ek-dl-ohne-potenz': dT * 1e-6, 'wk-ek-dl-umgestellt': s * l0 * a } }
      return { correct: t0 + dT, wrong: { 'wk-ek-dl-rueck-temperatur': dT, 'wk-ek-dl-vorzeichen': t0 - dT, 'wk-ek-dl-kelvin': t0 + dT - 273.15 } }
    }
    case 'ek-widerstand:r:r': {
      const [l, a, rho] = [get(g, 'l'), get(g, 'A'), get(g, T`\rho_\text{el}`)]
      return { correct: (rho * l) / a, wrong: { 'wk-ek-r-kehrwert': a / (rho * l), 'wk-ek-r-produkt': rho * l * a, 'wk-ek-r-vertauscht': (rho * a) / l } }
    }
    case 'ek-widerstand:durchmesser:querschnitt': {
      const d = get(g, 'd')
      return { correct: (Math.PI / 4) * d * d, wrong: { 'wk-ek-kreis-durchmesser': Math.PI * d * d, 'wk-ek-kreis-umfang': Math.PI * d } }
    }
    case 'ek-widerstand:durchmesser:r': {
      const d = get(g, 'd')
      const lGiven = get(g, 'l')
      const l = lGiven * (unit(g, 'l') === 'km' ? 1000 : 1)
      const [rho, dens] = [get(g, T`\rho_\text{el}`), get(g, T`\rho`)]
      const a = (Math.PI / 4) * d * d
      return { correct: (rho * l) / a, wrong: { 'wk-ek-r-kehrwert': a / (rho * l), 'wk-ek-r-dichte': (dens * l) / a, 'wk-ek-r-einheit': (rho * lGiven) / a, 'wk-ek-r-produkt': rho * l * a } }
    }
    case 'ek-widerstand:querschnitt:querschnitt': {
      const [l, r, rho, dens] = [get(g, 'l'), get(g, 'R'), get(g, T`\rho_\text{el}`), get(g, T`\rho`)]
      return { correct: (rho * l) / r, wrong: { 'wk-ek-r-umgestellt': [(r * l) / rho, (rho * r) / l], 'wk-ek-r-dichte': (dens * l) / r } }
    }
    case 'ek-leiter:wechsel:querschnitt':
    case 'ek-leiter:wechsel:aenderung':
    case 'ek-leiter:wechsel:masse': {
      const [from, to] = indices(calc, /\\rho_\{\\text\{el\},\\text\{([A-Za-z]+)\}\}/g)
      const a = get(g, T`A_\text{${from}}`)
      const [rf, rt] = [get(g, T`\rho_{\text{el},\text{${from}}}`), get(g, T`\rho_{\text{el},\text{${to}}}`)]
      const [df, dt] = [tableValue(from, 'density'), tableValue(to, 'density')]
      const ratio = rt / rf
      if (step.id === 'querschnitt') return { correct: a * ratio, wrong: { 'wk-ek-leiter-umgedreht': a / ratio, 'wk-ek-leiter-dichte': (a * dt) / df, 'wk-ek-leiter-gleich': a } }
      if (step.id === 'aenderung') return { correct: (ratio - 1) * 100, wrong: { 'wk-ek-leiter-faktor': ratio * 100, 'wk-ek-ersparnis-bezug-neu': ((ratio - 1) / ratio) * 100, 'wk-ek-leiter-umgedreht': (1 / ratio - 1) * 100 } }
      const m = (ratio * dt) / df
      return { correct: (m - 1) * 100, wrong: { 'wk-ek-leiter-nur-dichte': (dt / df - 1) * 100, 'wk-ek-ersparnis-bezug-neu': ((m - 1) / m) * 100, 'wk-ek-leiter-faktor': m * 100 } }
    }
    case 'ek-wand:waerme:waerme':
    case 'ek-wand:strom:strom':
    case 'ek-wand:strom:waerme': {
      const xGiven = get(g, T`\Delta x`)
      const x = (xGiven * LENGTH_MM[unit(g, T`\Delta x`)]) / 1000
      const [a, lam] = [get(g, 'A'), get(g, T`\lambda`)]
      const [ti, ta] = [get(g, T`\vartheta_\text{i}`), get(g, T`\vartheta_\text{a}`)]
      const [dT, warm] = [Math.abs(ti - ta), Math.max(ti, ta)]
      const flow = (lam * a * dT) / x
      if (step.id === 'strom') {
        const wrong: Record<string, number> = { 'wk-ek-wand-dicke-einheit': (lam * a * dT) / xGiven, 'wk-ek-wand-temperatur': (lam * a * warm) / x, 'wk-ek-wand-dicke-zaehler': lam * a * dT * x }
        if (ti < ta) wrong['wk-ek-wand-vorzeichen'] = -flow
        return { correct: flow, wrong }
      }
      const e = ENERGY[unitOf(step.choices.find((c) => c.correct)!.content)]
      if (sub === 'waerme') {
        const t = get(g, 't')
        return { correct: (flow * t) / e, wrong: { 'wk-ek-wand-dicke-zaehler': (lam * a * dT * t * x) / e, 'wk-ek-wand-temperatur': (((lam * a * warm) / x) * t) / e, 'wk-ek-wand-zeit-vergessen': flow / e } }
      }
      const tGiven = numberOf(step.question)
      const t = tGiven * TIME[/\\mathrm\{(min|h)\}/.exec(step.question)![1]]
      return { correct: (flow * t) / e, wrong: { 'wk-ek-wand-zeit-einheit': (flow * tGiven) / e, 'wk-ek-wand-kilo': (flow * t * 1000) / e, 'wk-ek-wand-zeit-vergessen': flow / e } }
    }
    case 'ek-wand:dicke:strom':
    case 'ek-wand:dicke:dicke': {
      const qGiven = get(g, 'Q')
      const q = qGiven * ENERGY[unit(g, 'Q')]
      const tGiven = get(g, 't')
      const t = tGiven * TIME[unit(g, 't')]
      const flow = q / t
      // Kilo vergessen: ein Faktor 1000 fehlt (bei kJ als J gerechnet, bei MJ nur bis kJ umgerechnet)
      if (step.id === 'strom') return { correct: flow, wrong: { 'wk-ek-wand-zeit-einheit': q / tGiven, 'wk-ek-wand-kilo': q / 1000 / t } }
      const [a, lam] = [get(g, 'A'), get(g, T`\lambda`)]
      const [ti, ta] = [get(g, T`\vartheta_\text{i}`), get(g, T`\vartheta_\text{a}`)]
      const [dT, warm] = [Math.abs(ti - ta), Math.max(ti, ta)]
      const x = ((lam * a * dT) / flow) * 1000
      return { correct: x, wrong: { 'wk-ek-wand-kehrwert': (flow / (lam * a * dT)) * 1000, 'wk-ek-wand-dicke-einheit': x / 1000, 'wk-ek-wand-temperatur': ((lam * a * warm) / flow) * 1000 } }
    }
    case 'ek-wand:vergleich:faktor':
    case 'ek-wand:vergleich:dicke': {
      const [x1, l1, l2] = [get(g, T`\Delta x_\text{1}`), get(g, T`\lambda_\text{1}`), get(g, T`\lambda_\text{2}`)]
      if (step.id === 'faktor') return { correct: l2 / l1, wrong: { 'wk-ek-wand-verhaeltnis': l1 / l2, 'wk-ek-wand-differenz': l2 - l1 } }
      const scale = LENGTH_MM[unitOf(step.choices.find((c) => c.correct)!.content)]
      return { correct: (x1 * l2) / l1 / scale, wrong: { 'wk-ek-wand-verhaeltnis': x1 / (l2 / l1) / scale, 'wk-ek-wand-gleich': x1 / scale } }
    }
    case 'ek-wiedemann:vor:kappa':
    case 'ek-wiedemann:vor:lambda': {
      const rho = get(g, T`\rho_\text{el}`)
      const T0 = get(g, T`\vartheta`) + 273.15
      const kappa = 1 / (rho * 1e-6)
      if (step.id === 'kappa') return { correct: kappa, wrong: { 'wk-ek-wf-einheit': 1 / rho, 'wk-ek-wf-kehrwert': rho * 1e-6 } }
      return { correct: LORENZ * kappa * T0, wrong: { 'wk-ek-wf-celsius': LORENZ * kappa * (T0 - 273.15), 'wk-ek-wf-geteilt': (LORENZ * kappa) / T0, 'wk-ek-wf-kehrwert': LORENZ * rho * 1e-6 * T0 } }
    }
    case 'ek-wiedemann:rueck:kappa':
    case 'ek-wiedemann:rueck:rho': {
      const lam = get(g, T`\lambda`)
      const T0 = get(g, T`\vartheta`) + 273.15
      const kappa = lam / (LORENZ * T0)
      if (step.id === 'kappa') return { correct: kappa, wrong: { 'wk-ek-wf-celsius': lam / (LORENZ * (T0 - 273.15)), 'wk-ek-wf-umgestellt': [lam * LORENZ * T0, (LORENZ * T0) / lam] } }
      return { correct: 1e6 / kappa, wrong: { 'wk-ek-wf-einheit': 1 / kappa, 'wk-ek-wf-kehrwert': kappa * 1e-6 } }
    }
  }
  return null
}

// gezeigt auf drei gültige Ziffern: höchstens eine halbe Einheit der dritten Ziffer daneben
const near = (shown: number, exact: number) => Math.abs(shown - exact) <= 0.0051 * Math.abs(exact) + 1e-12

// ---------------------------------------------------------------- Rechnungen

describe('Eigenschaften: Rechnungen', () => {
  it.each([1, 2, 3] as const)('Stufe %i: genau eine richtige Antwort, Gegenrechnung jeder Antwort, Texte und Bilder', (level) => {
    for (const calc of calcsAt(level, 400)) {
      const { task } = calc
      const context0 = `${level}-${task.ref.seed} ${calc.form}`
      for (const id of [task.resultFigure, ...task.steps.map((s) => s.figure)].filter(Boolean)) expect(wkFigureById(id!), `${context0}: Bild ${id}`).toBeDefined()
      for (const text of [task.instruction, task.note!, ...(task.resultText ? [task.resultText] : []), ...(task.resultNote ? [task.resultNote] : [])]) expectRenderable(text, context0)
      for (const latex of [task.functionLatex!, ...(task.resultLatex ? [task.resultLatex] : [])]) expect(latexProblem(latex, { checkUgly: false }), `${context0}: ${latex}`).toBeNull()
      for (const step of task.steps) {
        const context = `${context0}/${step.id}`
        expect(step.choices.filter((c) => c.correct).length, context).toBe(1)
        expect(step.choices.length, context).toBeGreaterThanOrEqual(3)
        expect(step.choices.length, context).toBeLessThanOrEqual(4)
        expect(new Set(step.choices.map((c) => c.content)).size, context).toBe(step.choices.length)
        for (const c of step.choices.filter((x) => !x.correct)) {
          expect(c.errorRuleId, context).toMatch(/^wk-ek-/)
          expect(c.whyWrong, context).toBeDefined()
        }
        for (const text of [step.title, step.question, step.hint, ...step.choices.map((c) => c.content)]) expectRenderable(text, context)
        expectExplanation(step.explanation, context)
        for (const line of [step.established ?? []].flat()) expect(latexProblem(line, { checkUgly: false }), `${context}: ${line}`).toBeNull()
        expect(step.cards.length, context).toBeGreaterThan(0)
        for (const card of step.cards) expect(cardById(card), `${context}: Karte ${card}`).toBeDefined()
        if (step.id === 'werkstoff') continue
        const expected = expectedValues(calc, step)
        expect(expected, `${context}: unbekannter Schritt`).not.toBeNull()
        for (const c of step.choices) {
          const want = c.correct ? expected!.correct : expected!.wrong[c.errorRuleId!]
          if (typeof expected!.correct === 'string') {
            if (c.correct) expect(c.content, context).toContain(want as string)
            continue
          }
          expect(want, `${context}: ${c.errorRuleId ?? 'richtig'}`).toBeDefined()
          const shown = numberOf(c.content)
          const candidates = [want as number | readonly number[]].flat()
          const ok = candidates.some((w) => (expected!.exact ? Math.abs(shown - w) <= 1e-9 * Math.abs(w) : near(shown, w)))
          expect(ok, `${context}: ${c.errorRuleId ?? 'richtig'} zeigt ${shown}, gerechnet ${candidates.join(' oder ')}`).toBe(true)
        }
        // falsche Zahlen mindestens 6 % neben der richtigen (nur die neue Länge liegt von Natur aus nah, ist aber genau)
        if (typeof expected!.correct === 'number' && !expected!.exact) {
          const right = numberOf(step.choices.find((c) => c.correct)!.content)
          for (const c of step.choices.filter((x) => !x.correct)) expect(Math.abs(numberOf(c.content) / right - 1), `${context}: ${c.errorRuleId}`).toBeGreaterThanOrEqual(0.055)
        }
      }
    }
  })

  it('Urteil „schwimmt oder sinkt“ und Werkstoffwahl: richtig nach der Dichte, falsche Wahl leichter, aber über der Grenze', () => {
    for (const level of [1, 2, 3] as const)
      for (const calc of calcsAt(level, 300)) {
        const step = calc.task.steps.find((s) => s.id === 'werkstoff')
        if (!step) continue
        const limit = numberOf(calc.task.steps[0].choices.find((c) => c.correct)!.content)
        const old = givenOf(calc).values().next().value!.value
        for (const c of step.choices) {
          const rho = numberOf(c.content)
          if (c.correct) expect(rho, calc.form).toBeLessThanOrEqual(limit * 0.97)
          else {
            expect(rho, calc.form).toBeGreaterThanOrEqual(limit * 1.03)
            expect(rho, calc.form).toBeLessThan(old)
          }
        }
      }
  })

  // Zahl wie im Bild (ohne Vorzeichen), nicht als Teil einer längeren Zahl und nicht als Temperatur (die steht in Bildern mit
  // Wänden auch dann, wenn die Aufgabe sie nicht nennt)
  const showsNumber = (text: string, n: string) => new RegExp(`(?<![\\d,])${n.replace(/[.]/g, '\\.')}(?!\\d|,\\d|\\s?°C)`).test(text)

  it('Bilder unter einer Frage zeigen deren Antwort nicht; falsche Urteile „schwimmt oder sinkt“ fallen anders aus (Fachprüfung 5a-2)', () => {
    for (const level of [1, 2, 3] as const)
      for (const calc of calcsAt(level, 300))
        for (const step of calc.task.steps) {
          const context = `${level}-${calc.task.ref.seed} ${calc.form}/${step.id}`
          const right = step.choices.find((c) => c.correct)!
          if (step.id === 'urteil') {
            const floats = right.content.startsWith('Es schwimmt')
            for (const c of step.choices.filter((x) => !x.correct)) expect(c.content.startsWith('Es schwimmt'), `${context}: ${c.content}`).toBe(!floats)
            continue
          }
          if (!step.figure || !right.content.startsWith('$')) continue
          const answer = sketchNumber(Math.abs(numberOf(right.content)))
          // zufällig gleich einer gegebenen Zahl: nicht verraten
          if (showsNumber(calc.task.functionLatex!.replace(/\{,\}/g, ','), answer)) continue
          expect(showsNumber(wkFigureById(step.figure)!.description, answer), `${context}: Bild ${step.figure} zeigt ${answer}`).toBe(false)
        }
  })

  it('Wärmeausdehnung nur, so weit der Werkstoff es aushält: Kunststoffe nicht zu warm, Invar bis 100 °C (Fachprüfung 5a-2)', () => {
    const MAX: Readonly<Record<string, number>> = { pe: 70, pp: 80, pa: 80, pvc: 60, invar: 100 }
    let checked = 0
    for (const level of [1, 2] as const)
      for (const calc of calcsAt(level, 400)) {
        if (!calc.form.startsWith('ek-ausdehnung') || !(calc.substance in MAX)) continue
        checked++
        for (const [name, v] of givenOf(calc)) if (name.includes('vartheta')) expect(v.value, `${calc.form}@${calc.substance}`).toBeLessThanOrEqual(MAX[calc.substance])
      }
    expect(checked).toBeGreaterThan(20)
  })

  it('jede Fehlerregel kommt in Aufgaben vor, steht auf einer Lernkarte, und Name, Formel und Text lassen sich setzen', () => {
    const seen = new Set<string>()
    for (const level of [1, 2, 3] as const) for (const calc of calcsAt(level, 600)) for (const step of calc.task.steps) for (const c of step.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    expect(RULES.length).toBeGreaterThanOrEqual(40)
    for (const rule of RULES) {
      expect(rule.id).toMatch(/^wk-ek-[a-z0-9-]+$/)
      expect(seen.has(rule.id), `${rule.id} kommt nie vor`).toBe(true)
      expect(onCards.has(rule.id), `${rule.id} steht auf keiner Karte`).toBe(true)
      expectRenderable(rule.name, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
      // KaTeX setzt deutsche Anführungszeichen in \text{} auf Lernkarten falsch
      expect(rule.wrongFormula, rule.id).not.toMatch(/[„“]/)
      expectExplanation(rule.why, rule.id)
    }
    for (const g of wkGenerators(COURSE))
      for (const e of g.errors) {
        expect(() => wkErrorRule(e), `${g.kind}: ${e}`).not.toThrow()
        expect(wkErrorRule(e).course, e).toBe(COURSE)
        expect(seen.has(e), `${g.kind}: ${e} kommt nie vor`).toBe(true)
      }
  })

  it('gezielt üben: zu jedem Rechenfehler gibt es eine Aufgabe, in der er als Antwort steht', () => {
    const rng = createRng('eigenschaften-rechnen-fokus')
    for (const rule of RULES) {
      const ref = findWkTaskWithError(COURSE, rule.id, [1, 2, 3], rng)
      expect(ref, rule.id).not.toBeNull()
      const task = wkCourseEngine(COURSE).planGuidedTask(ref!, rule.id)
      expect(task.steps.flatMap((s) => s.choices.map((c) => c.errorRuleId)), rule.id).toContain(rule.id)
    }
  })

  it('Abwechslung: unter 200 Rechnungen einer Stufe mindestens 60 Formen mit Werkstoff, keine öfter als 5 %', () => {
    for (const level of [1, 2, 3] as const) {
      const counts = new Map<string, number>()
      const kinds = new Map<string, number>()
      for (const c of calcsAt(level, 200)) {
        counts.set(`${c.form}:${c.substance}`, (counts.get(`${c.form}:${c.substance}`) ?? 0) + 1)
        kinds.set(c.form, (kinds.get(c.form) ?? 0) + 1)
      }
      expect(counts.size, `Stufe ${level}`).toBeGreaterThanOrEqual(60)
      expect(Math.max(...counts.values()), `Stufe ${level}`).toBeLessThanOrEqual(10)
      // auch ohne Werkstoff viele Formen (Situation, Einheit, Richtung)
      expect(kinds.size, `Stufe ${level}: Formen ohne Werkstoff`).toBeGreaterThanOrEqual(40)
    }
  })

  it('Angaben oben stehen höchstens zu zweit in einer Zeile (am Handy sonst abgeschnitten)', () => {
    for (const level of [1, 2, 3] as const)
      for (const calc of calcsAt(level, 200)) {
        const rows = calc.task.functionLatex!.split(T` \\ `)
        for (const row of rows) expect((row.match(/ = /g) ?? []).length, `${calc.form}: ${row}`).toBeLessThanOrEqual(2)
        if (rows.length > 1) expect(calc.task.functionLatex, calc.form).toMatch(/^\\begin\{gathered\} .* \\end\{gathered\}$/)
      }
  })

  it('Zahlen der Rechenaufgaben auf den Folien kommen nicht zusammen vor', () => {
    for (const level of [1, 2, 3] as const)
      for (const calc of calcsAt(level, 400)) {
        const text = [calc.task.note, calc.task.functionLatex, ...calc.task.steps.map((s) => s.question)].join(' ')
        const topic = SLIDE_TOPICS[calc.form.split(':')[0]]
        for (const slide of SLIDE_TASKS.filter((s) => s.topic === topic))
          expect(slide.numbers.every((n) => containsNumber(text, n)), `${calc.form}: Folie ${slide.topic} ${slide.numbers.join(', ')}`).toBe(false)
      }
    // Die Sperre in den Erzeugern greift: eine Aufgabe mit den Zahlen der Schiene wird verworfen
    const calc = calcsAt(1, 40).find((c) => c.form.startsWith('ek-ausdehnung'))!
    const slideLike = { ...calc, task: { ...calc.task, functionLatex: T`l_0 = 100\,\mathrm{m}, \quad \vartheta_0 = 10\,^\circ\mathrm{C}, \quad \vartheta_1 = 40\,^\circ\mathrm{C}` } }
    expect(showsSlideTask('ek-ausdehnung', slideLike)).toBe(true)
    expect(showsSlideTask('ek-wand', slideLike)).toBe(false)
    expect(containsNumber(T`l_0 = 100\,\mathrm{m}`, '100')).toBe(true)
    expect(containsNumber(T`l_0 = 1000\,\mathrm{m}`, '100')).toBe(false)
    expect(containsNumber(T`0{,}40\,\mathrm{mm}`, '40')).toBe(false)
  })
})

// ---------------------------------------------------------------- Bilder passen zur Aufgabe

describe('Eigenschaften: Bilder zu den Rechnungen', () => {
  it('Stab, Leiter und Wand zeigen beim Ergebnis die Werte der richtigen Antworten', () => {
    for (const level of [1, 2, 3] as const)
      for (const calc of calcsAt(level, 300)) {
        const figure = calc.task.resultFigure ? wkFigureById(calc.task.resultFigure) : undefined
        const answers = calc.task.steps.map((s) => ({ id: s.id, value: s.choices.find((c) => c.correct)!.content }))
        const answer = (id: string) => numberOf(answers.find((a) => a.id === id)!.value)
        if (calc.form.startsWith('ek-ausdehnung')) {
          expect(figure?.kind, calc.form).toBe('rod')
          if (figure?.kind !== 'rod') continue
          expect(figure.values).toBe(true)
          if (calc.form.includes(':rueck:')) {
            expect(figure.gap, calc.form).toBe(get(givenOf(calc), 's'))
            expect(figure.rows[1].temperatureText.replace('−', '-').replace(',', '.')).toContain(String(answer('T')))
          } else {
            const steps = calc.task.steps.filter((s) => ['dl', 'sommer', 'winter'].includes(s.id))
            steps.forEach((s, i) => expect(near(answer(s.id), figure.rows[i + 1].dl), `${calc.form}: ${s.id}`).toBe(true))
            for (const row of figure.rows.slice(1)) expect(row.dl > 0 ? row.dlText : '', calc.form).toMatch(row.dl > 0 ? /^Δl = \+/ : /^$/)
          }
        }
        if (calc.form.startsWith('ek-widerstand') || calc.form.startsWith('ek-leiter')) {
          expect(figure?.kind, calc.form).toBe('conductor')
          if (figure?.kind !== 'conductor') continue
          if (calc.form.startsWith('ek-leiter')) expect(near(answer('querschnitt'), figure.items[1].area!), calc.form).toBe(true)
          else if (calc.form.includes(':querschnitt:')) expect(near(answer('querschnitt'), figure.items[0].area!), calc.form).toBe(true)
          else expect(figure.resistanceText.replace(',', '.'), calc.form).toContain(String(answer('r')))
        }
        if (calc.form.startsWith('ek-wand')) {
          expect(figure?.kind, calc.form).toBe('wall')
          if (figure?.kind !== 'wall') continue
          if (calc.form.includes(':vergleich:')) {
            const x2 = numberOf(answers.find((a) => a.id === 'dicke')!.value) * LENGTH_MM[unitOf(answers.find((a) => a.id === 'dicke')!.value)]
            expect(near(x2, figure.items[1].thickness!), calc.form).toBe(true)
          } else if (calc.form.includes(':dicke:')) expect(near(answer('dicke'), figure.items[0].thickness!), calc.form).toBe(true)
          else {
            const g = givenOf(calc)
            expect([figure.inside, figure.outside]).toEqual([get(g, T`\vartheta_\text{i}`), get(g, T`\vartheta_\text{a}`)])
            if (calc.form.includes(':strom:')) expect(near(answer('strom'), Number(figure.flowText.replace(' W', '').replace(',', '.'))), calc.form).toBe(true)
          }
        }
      }
  })

  it('Bilder unter der Frage verraten das Gesuchte nicht, ungültige Ids ergeben kein Bild', () => {
    for (const level of [1, 2, 3] as const)
      for (const calc of calcsAt(level, 200)) {
        const id = calc.task.steps[0].figure
        if (!id) continue
        expect(id, calc.form).not.toMatch(/werte/)
        const f = wkFigureById(id)
        if (f?.kind === 'rod') expect(f.rows.slice(1).every((r) => r.dlText === 'Δl = ?' || r.dlText === 'Δl = s')).toBe(true)
      }
    for (const id of [
      'wk-stab:Xx,l500,t20,t80',
      'wk-stab:Al,l0,t20,t80',
      'wk-stab:Al,l500,t20',
      'wk-stab:Al,l500,t?,t80,s5',
      'wk-stab:Al,l500,t20,t?',
      'wk-stab:Al,l500,t20,t80,s0.1',
      'wk-leiter:pe,l10,a2,r?',
      'wk-leiter:Cu,l10,a2,r1',
      'wk-leiter:Cu,l?,a?,r1',
      'wk-leiter:Cu.Cu,a10',
      'wk-wand:Cu,x?,i20,o20,a1,q?',
      'wk-wand:holz,x30,i20,o-5,a1,q100',
      'wk-wand:holz.glas,x30,i20,o-5,a2',
    ])
      expect(wkFigureById(id), id).toBeUndefined()
    const rod = wkFigureById('wk-stab:Cu,l9000,t15,t?,s6,werte')
    expect(rod?.kind === 'rod' && rod.rows[1].temperatureText).toBe(`${(15 + 6 / (9000 * 16.5e-6)).toFixed(1).replace('.', ',')} °C`)
  })
})

// ---------------------------------------------------------------- Wiedemann-Franz

describe('Eigenschaften: Wiedemann-Franz', () => {
  it('nur Cu, Al, Mg, Ag, Au; die Formel liegt höchstens 15 % neben der Tabelle', () => {
    for (const calc of calcsAt(3, 400).filter((c) => c.form.startsWith('ek-wiedemann'))) {
      expect(['Cu', 'Al', 'Mg', 'Ag', 'Au'], calc.form).toContain(calc.substance)
      const id = calc.substance
      const result = numberOf(calc.task.steps[1].choices.find((c) => c.correct)!.content)
      const table = calc.form.endsWith(':vor') ? tableValue(id, 'lambda') : tableValue(id, 'rhoEl')
      expect(Math.abs(result / table - 1), `${calc.form} ${id}`).toBeLessThanOrEqual(0.15)
      expect(calc.task.resultNote, calc.form).toMatch(/ungefähr/)
    }
  })
})

// ---------------------------------------------------------------- Lernkarten

describe('Eigenschaften: Karten zum Rechnen', () => {
  it('jede Rechenart hat eine Karte mit Beispielen der Engine, Bilder lassen sich setzen', () => {
    const cards = cardsInTopic(COURSE).filter((c) => c.id.startsWith('wk-ek-rechnen-'))
    expect(cards.map((c) => c.id).sort()).toEqual(['wk-ek-rechnen-ausdehnung', 'wk-ek-rechnen-dichte', 'wk-ek-rechnen-leiter', 'wk-ek-rechnen-waerme'])
    const kinds = new Set<string>()
    for (const card of cards) {
      for (const figure of card.figures ?? []) expect(wkFigureById(figure), `${card.id}: ${figure}`).toBeDefined()
      for (const f of card.formulas) expect(latexProblem(f, { checkUgly: false }), `${card.id}: ${f}`).toBeNull()
      expect(`${card.memo} ${card.note ?? ''}`, card.id).not.toMatch(/\*\*/)
      for (const example of card.examples) {
        expect('wk' in example, card.id).toBe(true)
        if (!('wk' in example)) continue
        const { course, kind, level, seed, sub } = example.wk
        kinds.add(kind)
        const calc = wkCardExample(course, kind, level, seed, sub)
        expect(calc, `${card.id}: ${kind}`).not.toBeNull()
        if (sub) expect(calc!.form, `${card.id}: ${kind} ${sub}`).toContain(`:${sub}`)
      }
    }
    for (const g of wkGenerators(COURSE)) expect(kinds.has(g.kind), `${g.kind} ohne Beispiel auf einer Karte`).toBe(true)
  })
})
