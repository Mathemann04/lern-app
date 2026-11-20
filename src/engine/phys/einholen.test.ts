import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { findError } from '../errorCatalog.ts'
import { parseLatexEquation } from '../parse/latex.ts'
import { judgeNumber, judgeQuantity } from '../quantity/judge.ts'
import { readNumber } from '../quantity/numberDe.ts'
import { type Calc, calcForm } from '../quiz/calc.ts'
import { GENERATED_MAX, GENERATED_MIN } from '../quiz/numbers.ts'
import { ratDiv, ratToNumber } from '../rational.ts'
import { createRng } from '../random/rng.ts'
import { varietyStats } from '../tasks/variety.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, physCardExample, physCourseEngine, physGenerators, physTopic } from './engine.ts'
import { PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { EINHOLEN_LEVEL_RULES, FAHRPLAN_RULES, PAIRS, STARTERS, meetRoot } from './generators/einholen.ts'
import { endOf, positionAt, velocityAt } from './motion.ts'

// M10 Schritt 2b-1: Baustein „Einholen und Treffen“ der Tätigkeit „Bewegungen“ (Rechenarten „einholen“ und „fahrplan“).
// Gegenrechnung: Die Angaben werden aus dem Aufgabentext gelesen (Abstand, Geschwindigkeiten in km/h oder m/s, späterer Start,
// Beschleunigung, Uhrzeiten) und mit eigenen Formeln nachgerechnet, ebenso die Werte der typischen Fehler im letzten Schritt.
// Formeln und Ortsfunktionen zum Auswählen werden mit dem Formel-Leser eingelesen und ausgewertet: Die richtigen Ortsfunktionen
// treffen sich zur nachgerechneten Zeit, die falschen nicht. Dazu Schritte und Texte, Fehler auf Karten, gezielt üben, Bild,
// frei, Abwechslung, Fragen und die Katalogbeispiele.

const COURSE = 'phys-bewegung'
const PART = 'einholen'
const LEVELS: readonly Level[] = [1, 2, 3]

const num = (text: string) => Number(text.replace(/\{,\}/g, '.'))
const near = (a: number, b: number, rel = 1e-6) => Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b), 1e-9)
const NUM = /\$(-?[\d{},]+)\\,\\mathrm\{([a-zA-Z/^0-9]+)\}\$/g

function numbersIn(text: string): { value: number; unit: string }[] {
  return [...text.matchAll(NUM)].map((m) => ({ value: num(m[1]), unit: m[2] }))
}

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|@|#/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

// erste Zahl einer Antwort (bei „t = 0,25 h = 15 min“ die Stunden)
function firstValueOf(content: string): number {
  const m = /= (-?[\d{},]+)(?: \\cdot 10\^\{(-?\d+)\})?\\,\\mathrm/.exec(content)
  if (!m) throw new Error(`Keine Zahl in ${content}`)
  return num(m[1]) * 10 ** Number(m[2] ?? 0)
}
const shownClose = (shown: number, exact: number) => Math.abs(shown - exact) <= 0.006 * Math.abs(exact) + 1e-9

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((53 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === PART
const kindOf = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.kind

function calcs(level: Level, count: number, focus?: string, kind?: string): Calc[] {
  const out: Calc[] = []
  for (let i = 0; out.length < count && i < count * 40; i++) {
    const ref = refAt(level, i)
    if (!ofPart(ref) || (kind && kindOf(ref) !== kind)) continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref, focus)!)
  }
  return out
}

// Formel (rechte Seite) mit Werten auswerten; Zeichen v_\mathrm{X} werden zu v_X, \Delta x zu D
function rhsValue(tex: string, env: Readonly<Record<string, number>>): number {
  const clean = tex.replace(/_\\mathrm\{([A-Z])\}/g, '_$1').replace(/\\Delta x/g, 'D').replace(/\(t\)/g, '')
  const rhs = clean.slice(clean.indexOf(' = ') + 3)
  const parsed = parseLatexEquation(`y = ${rhs}`)
  if (!parsed.ok || !parsed.rhs) throw new Error(`Formel nicht lesbar: ${tex}`)
  return evaluate(parsed.rhs, env)
}
// Formeln einer Antwort; zwei Ortsfunktionen stehen untereinander in einem aligned
const formulas = (content: string) =>
  [...content.matchAll(/\$([^$]+)\$/g)].flatMap((m) =>
    m[1].includes(String.raw`\begin{aligned}`)
      ? m[1]
          .replace(/\\begin\{aligned\}|\\end\{aligned\}/g, '')
          .split(String.raw`\\`)
          .map((line) => line.replace('&=', '=').trim())
      : [m[1]],
  )

// ---------------------------------------------------------------- Gegenrechnung

type Check = {
  readonly result: number
  // Werte typischer Fehler im letzten Schritt
  readonly wrong: Readonly<Record<string, number>>
  // Zeichen und Werte für die Formeln zum Auswählen
  readonly env: Readonly<Record<string, number>>
  // Treffen: Zeit und Ort in den Einheiten der Rechnung, Faktor für die Zeit im Bild (km/h-Aufgaben in Minuten)
  readonly tMeet: number
  readonly xMeet: number
  readonly tFactor: number
  // Startorte im Bild: erster und zweiter Körper; späterer Start des zweiten (Einheit der Rechnung)
  readonly x1: number
  readonly x2: number
  readonly t0: number
  // nur Fahrplan: Uhrzeit als Text, falsche Uhrzeiten typischer Fehler
  readonly clock?: string
  readonly wrongClock?: Readonly<Record<string, string>>
}

const clockText = (minutes: number) => `${Math.floor(minutes / 60)}:${String(Math.round(minutes) % 60).padStart(2, '0')} Uhr`

function recompute(calc: Calc): Check {
  const note = calc.task.note!
  const parts = calc.form.split(':')
  if (parts[0] === 'fahrplan') return recomputePlan(calc)
  const level = Number(parts[1])
  if (level === 3) return recomputeStart(calc)
  const p = PAIRS.find((x) => x.id === calc.substance)!
  const kmh = p.unit === 'kmh'
  const conv = (q: { value: number; unit: string }) => (q.unit === 'min' ? q.value / 60 : q.unit === 'km/h' && !kmh ? q.value / 3.6 : q.value)
  const n = numbersIn(note).map(conv)
  const factor = kmh ? 60 : 1
  if (level === 1) {
    const [, , mode, ask] = parts
    const toward = mode === 'treffen'
    const va = toward ? n[1] : n[2]
    const vb = toward ? n[2] : n[0]
    const d = toward ? n[0] : n[1]
    const env = { [`v_${p.a.idx}`]: va, [`v_${p.b.idx}`]: vb, d }
    if (ask === 'geschwindigkeit') {
      const t = toward ? n[2] : n[2]
      const [d2, known] = toward ? [n[0], n[1]] : [n[1], n[0]]
      const want = toward ? d2 / t - known : d2 / t + known
      const wrong: Record<string, number> = toward ? { 'phys-ein-relativ-differenz': d2 / t + known, 'phys-ein-nur-einer': d2 / t, 'phys-bew-kehrwert': t / d2 - known } : { 'phys-ein-relativ-summe': d2 / t - known, 'phys-ein-nur-einer': d2 / t, 'phys-bew-kehrwert': t / d2 + known }
      const vA = toward ? known : want
      return { result: want, wrong, env: { [`v_${(toward ? p.a : p.b).idx}`]: known, d: d2, t }, tMeet: t, xMeet: vA * t, tFactor: factor, x1: 0, x2: d2, t0: 0 }
    }
    const rel = toward ? va + vb : va - vb
    const t = d / rel
    const base = { env, tMeet: t, xMeet: va * t, tFactor: factor, x1: 0, x2: d, t0: 0 }
    if (ask === 'zeit') return { ...base, result: t, wrong: toward ? { 'phys-ein-relativ-differenz': d / Math.abs(va - vb), 'phys-ein-nur-einer': d / va, 'phys-bew-kehrwert': rel / d } : { 'phys-ein-relativ-summe': d / (va + vb), 'phys-ein-nur-einer': d / va, 'phys-bew-kehrwert': rel / d } }
    if (ask === 'weg-a') return { ...base, result: va * t, wrong: { 'phys-ein-anderer-koerper': vb * t } }
    if (ask === 'weg-b') return { ...base, result: vb * t, wrong: { 'phys-ein-anderer-koerper': va * t } }
    const t1 = n[3]
    return { ...base, env: { ...env, t: t1 }, result: d - rel * t1, wrong: toward ? { 'phys-ein-relativ-differenz': d - Math.abs(va - vb) * t1, 'phys-ein-nur-einer': d - va * t1 } : { 'phys-ein-relativ-summe': d - (va + vb) * t1, 'phys-ein-nur-einer': d - va * t1 } }
  }
  // Vertiefung
  const [, , config, ask] = parts
  const [first, second] = config === 'spaeter' ? [p.b, p.a] : [p.a, p.b]
  const raw = numbersIn(note)
  let d = 0
  let v1: number
  let v2: number
  let t0 = 0
  let rawT0 = 0
  let rawV: { index: 1 | 2; value: number } | null = null
  const speed = (q: { value: number; unit: string }, index: 1 | 2) => {
    if (q.unit === 'km/h' && !kmh) rawV = { index, value: q.value }
    return conv(q)
  }
  if (config === 'treffen' || config === 'treffen-spaeter') {
    d = raw[0].value
    v1 = speed(raw[1], 1)
    v2 = speed(raw[2], 2)
    if (config === 'treffen-spaeter') {
      t0 = conv(raw[3])
      rawT0 = raw[3].value
    }
  } else if (config === 'vorsprung') {
    v2 = speed(raw[0], 2)
    d = raw[1].value
    v1 = speed(raw[2], 1)
  } else {
    v1 = speed(raw[0], 1)
    t0 = conv(raw[1])
    rawT0 = raw[1].value
    v2 = speed(raw[2], 2)
  }
  const tOf = (x: { v1: number; v2: number; t0: number }) =>
    config === 'treffen' ? d / (x.v1 + x.v2) : config === 'treffen-spaeter' ? (d + x.v2 * x.t0) / (x.v1 + x.v2) : config === 'vorsprung' ? d / (x.v1 - x.v2) : (x.v2 * x.t0) / (x.v2 - x.v1)
  const t = tOf({ v1, v2, t0 })
  const s2 = config === 'spaeter' ? 0 : d
  const env = { [`v_${first.idx}`]: v1, [`v_${second.idx}`]: v2, d, t_0: t0 }
  const base = { env, tMeet: t, xMeet: v1 * t, tFactor: factor, x1: 0, x2: s2, t0 }
  // Fehler beim Umrechnen der Angaben
  const slips: Record<string, number> = {}
  if (kmh && t0 > 0) {
    slips['phys-zeit-dezimal'] = tOf({ v1, v2, t0: rawT0 / 100 })
    slips['phys-bew-nicht-umgerechnet'] = tOf({ v1, v2, t0: rawT0 })
  }
  const rv = rawV as { index: 1 | 2; value: number } | null
  if (rv) {
    const swap = (value: number) => (rv.index === 1 ? { v1: value, v2, t0 } : { v1, v2: value, t0 })
    slips['phys-bew-nicht-umgerechnet'] = tOf(swap(rv.value))
    slips['phys-bew-kmh-mal'] = tOf(swap(rv.value * 3.6))
  }
  if (ask === 'zeit') return { ...base, result: t, wrong: slips }
  if (ask === 'ort') return { ...base, result: v1 * t, wrong: config === 'spaeter' ? { 'phys-ein-zeitversatz-vergessen': v2 * t } : { 'phys-ein-anderer-koerper': v2 * (t - t0) } }
  if (ask === 'weg-b') return { ...base, result: v2 * (t - t0), wrong: { 'phys-ein-anderer-koerper': v1 * t, ...(t0 > 0 ? { 'phys-ein-zeitversatz-vergessen': v2 * t } : {}) } }
  return { ...base, result: t - t0, wrong: { 'phys-ein-falsche-uhr': t, 'phys-ein-zeitversatz-vorzeichen': t + t0 } }
}

function recomputeStart(calc: Calc): Check {
  const note = calc.task.note!
  const st = STARTERS.find((x) => x.id === calc.substance)!
  const ask = calc.form.split(':')[3]
  const order = [...st.scene.matchAll(/\{(v|a|d|start)\}/g)].map((m) => m[1]).filter((k) => k !== 'start' || !note.includes('Im selben Augenblick'))
  const raw = numbersIn(note)
  const val: Record<string, { value: number; unit: string }> = {}
  order.forEach((k, i) => (val[k] = raw[i]))
  const v = val.v.unit === 'km/h' ? val.v.value / 3.6 : val.v.value
  const a = val.a.value
  const tau = val.start?.value ?? 0
  const d = val.d?.value ?? 0
  expect(val.a.unit).toBe('m/s^2')
  const h = a / 2
  const c0 = st.mode === 'ampel' ? 0 : d
  const cv = st.mode === 'entgegen' ? -v : v
  // eigene Rechnung: h (t − τ)² = c0 + cv t
  const A = h
  const B = -(2 * h * tau + cv)
  const C = h * tau * tau - c0
  const disc = Math.sqrt(B * B - 4 * A * C)
  const [r1, r2] = [(-B + disc) / (2 * A), (-B - disc) / (2 * A)]
  const t = r1
  const x = c0 + cv * t
  const env = { t }
  const base = { env, tMeet: t, xMeet: x, tFactor: 1, x1: c0, x2: 0, t0: tau }
  if (ask === 'zeit') return { ...base, result: t, wrong: { [r2 < -1e-9 ? 'phys-quad-negative-zeit' : 'phys-ein-start-loesung']: r2, 'phys-quad-nenner': 2 * r1, 'phys-quad-minus-b': -r2 } }
  if (ask === 'ort') return { ...base, result: x, wrong: { ...(tau > 0 ? { 'phys-ein-zeitversatz-vergessen': h * t * t } : {}), ...(st.mode === 'vorsprung' ? { 'phys-bew-startort': v * t } : {}), ...(st.mode === 'entgegen' ? { 'phys-ein-anderer-koerper': v * t } : {}) } }
  if (ask === 'geschwindigkeit') return { ...base, result: a * (t - tau), wrong: { ...(st.mode !== 'entgegen' ? { 'phys-ein-gleich-schnell': v } : {}), ...(tau > 0 ? { 'phys-ein-zeitversatz-vergessen': a * t } : {}) } }
  const ts = tau + v / a
  const gap = c0 + v * ts - h * (ts - tau) ** 2
  return { ...base, result: gap, wrong: { ...(c0 !== 0 ? { 'phys-bew-startort': gap - c0 } : {}), 'phys-bew-halb-vergessen': c0 + v * ts - a * (ts - tau) ** 2, 'phys-ein-nur-einer': c0 + v * ts } }
}

function recomputePlan(calc: Calc): Check {
  const note = calc.task.note!
  const p = PAIRS.find((x) => x.id === calc.substance)!
  const [, , mode, ask] = calc.form.split(':')
  const clocks = [...note.matchAll(/(\d{1,2}):(\d\d) Uhr/g)].map((m) => Number(m[1]) * 60 + Number(m[2]))
  const raw = numbersIn(note).map((q) => q.value)
  const toward = mode === 'treffen'
  const [v1, d, v2] = toward ? raw : [raw[0], 0, raw[1]]
  const [first, second] = toward ? [p.a, p.b] : [p.b, p.a]
  const tau = (clocks[1] - clocks[0]) / 60
  const t = toward ? (d + v2 * tau) / (v1 + v2) : (v2 * tau) / (v2 - v1)
  const base = { env: { [`v_${first.idx}`]: v1, [`v_${second.idx}`]: v2, d, t_0: tau }, tMeet: t, xMeet: v1 * t, tFactor: 60, x1: 0, x2: d, t0: tau }
  if (ask === 'uhrzeit') return { ...base, result: Number.NaN, wrong: {}, clock: `um ${clockText(clocks[0] + Math.round(t * 60))}`, wrongClock: { 'phys-ein-falsche-uhr': `um ${clockText(clocks[1] + Math.round(t * 60))}` } }
  return { ...base, result: v1 * t, wrong: { 'phys-ein-anderer-koerper': v2 * (t - tau) } }
}

describe('Einholen und Treffen: Gegenrechnung', () => {
  it.each(LEVELS)('Stufe %i: Ergebnis und Fehlerwerte des letzten Schritts aus dem Text nachgerechnet; Folgefehler nur aus Antworten davor', (level) => {
    for (const calc of calcs(level, 300)) {
      const where = `${calc.form} ${calc.substance}: ${calc.task.note}`
      const check = recompute(calc)
      const last = calc.task.steps.at(-1)!
      const right = last.choices.find((c) => c.correct)!
      if (check.clock) {
        expect(right.content, where).toBe(check.clock)
        expect(Math.abs(check.tMeet * 60 - Math.round(check.tMeet * 60)), `${where}: ganze Minuten`).toBeLessThan(1e-6)
      } else {
        expect(shownClose(firstValueOf(right.content), check.result), `${where}: ${right.content} statt ${check.result}`).toBe(true)
        if (last.numeric) expect(near(ratToNumber(last.numeric.value), check.result, 1e-6), `${where}: frei ${ratToNumber(last.numeric.value)} statt ${check.result}`).toBe(true)
      }
      const earlier = new Set(calc.task.steps.slice(0, -1).flatMap((s) => s.choices.map((c) => c.errorRuleId)))
      for (const c of last.choices.filter((x) => !x.correct)) {
        const rule = c.errorRuleId!
        if (check.wrongClock && rule in check.wrongClock) expect(c.content, `${where}: ${rule}`).toBe(check.wrongClock[rule])
        else if (rule in check.wrong) {
          if (!check.clock) expect(shownClose(firstValueOf(c.content), check.wrong[rule]), `${where}: ${rule} ${c.content} statt ${check.wrong[rule]}`).toBe(true)
        } else expect(earlier.has(rule), `${where}: ${rule} kommt vorher nicht vor`).toBe(true)
      }
    }
  })

  it('Formeln und Ortsfunktionen zum Auswählen: die richtige liefert das Ergebnis, die falschen nicht', () => {
    let checked = 0
    for (const level of LEVELS) {
      for (const calc of calcs(level, 200)) {
        const check = recompute(calc)
        const where = `${calc.form} ${calc.substance}`
        for (const step of calc.task.steps) {
          if (step.id === 'formel' || step.id === 'gleichsetzen') {
            // Grundlagen und Vertiefung: allgemeine Formeln mit den Werten der Aufgabe
            const want = calc.form.includes('geschwindigkeit') || calc.form.includes('abstand') ? check.result : check.tMeet
            for (const c of step.choices) {
              const value = rhsValue(formulas(c.content)[0], check.env)
              if (c.correct) expect(near(value, want, 1e-9), `${where}: ${c.content} gibt ${value} statt ${want}`).toBe(true)
              else expect(near(value, want, 0.01), `${where}: falsche Formel ${c.content} gibt dasselbe`).toBe(false)
            }
            checked++
          }
          if (step.id === 'ortsfunktionen') {
            // die richtigen Ortsfunktionen treffen sich zur nachgerechneten Zeit am nachgerechneten Ort, die falschen nicht
            const env = { ...check.env, t: check.tMeet }
            const plain = calc.form.startsWith('fahrplan')
            for (const c of step.choices) {
              const [f1, f2] = formulas(c.content).map((f) => (plain ? f.replace(/\\,\\mathrm\{\\tfrac\{km\}\{h\}\}|\\,\\mathrm\{km\}|\\,\\mathrm\{h\}/g, '').replace(/ \\cdot /g, '\\,') : f))
              const [y1, y2] = [rhsValue(f1, env), rhsValue(f2, env)]
              if (c.correct) {
                expect(near(y1, y2, 1e-9), `${where}: ${c.content} trifft sich nicht`).toBe(true)
                expect(near(y1, check.xMeet, 1e-9), `${where}: Ort ${y1} statt ${check.xMeet}`).toBe(true)
              } else expect(near(y1, y2, 1e-3), `${where}: ${c.content} trifft sich auch`).toBe(false)
            }
            checked++
          }
          if (step.id === 'gleichung') {
            // Klausurniveau: die richtige Gleichung hat die Treffzeit als Lösung, die falschen nicht
            for (const c of step.choices) {
              const tex = formulas(c.content)[0].replace(/ = 0$/, '')
              const parsed = parseLatexEquation(`y = ${tex}`)
              if (!parsed.ok || !parsed.rhs) throw new Error(tex)
              const value = evaluate(parsed.rhs, { t: check.tMeet })
              const scale = Math.max(...[...tex.matchAll(/(\d+(?:\{,\}\d+)?)/g)].map((m) => num(m[1])))
              if (c.correct) expect(Math.abs(value), `${where}: ${tex}`).toBeLessThan(1e-6 * scale * Math.max(1, check.tMeet ** 2))
              else expect(Math.abs(value), `${where}: falsche Gleichung ${tex} hat dieselbe Lösung`).toBeGreaterThan(1e-3)
            }
            checked++
          }
          if (step.id === 'loesungen') {
            const right = step.choices.find((c) => c.correct)!.content
            const [t1] = [...right.matchAll(/approx (-?[\d{},]+)/g)].map((m) => num(m[1]))
            expect(shownClose(t1, check.tMeet), `${where}: ${right}`).toBe(true)
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(400)
  })

  it('Klausurniveau: die andere Lösung liegt vor dem Start des Anfahrenden (zwischen 0 und t₀, bei 0 oder negativ)', () => {
    for (const calc of calcs(3, 200, undefined, 'einholen')) {
      const roots = calc.task.steps.find((s) => s.id === 'loesungen')
      if (!roots) continue
      const right = roots.choices.find((c) => c.correct)!.content
      const [t1, t2] = [...right.matchAll(/approx (-?[\d{},]+)/g)].map((m) => num(m[1]))
      const { t0 } = recompute(calc)
      expect(t1, calc.form).toBeGreaterThan(t0)
      expect(t2, calc.form).toBeLessThanOrEqual(t0 + 1e-9)
    }
  })

  it('Klausurniveau: Situationen glaubhaft (Anfahrender beim Treffen nicht schneller als sein Höchstwert)', () => {
    for (const calc of calcs(3, 300, undefined, 'einholen')) {
      const st = STARTERS.find((x) => x.id === calc.substance)!
      const fig = calc.task.resultMotion!
      const check = recompute(calc)
      expect(velocityAt(fig.second!.pieces, check.tMeet), calc.form).toBeLessThanOrEqual(st.vmax + 1e-9)
    }
  })
})

describe('Einholen und Treffen: Schritte und Fehler', () => {
  it.each(LEVELS)('Stufe %i: jeder Schritt mit genau einer richtigen Antwort, drei bis vier verschiedenen, falsche mit Fehler und Text; Texte lassen sich setzen', (level) => {
    let longest = 0
    for (const calc of calcs(level, 250)) {
      const t = calc.task
      expectRenderable(t.note ?? '', calc.form)
      expect(t.note!, calc.form).not.toMatch(/\{(v|a|d|start)\}/)
      expect(t.note!.trim().endsWith('?'), calc.form).toBe(true)
      longest = Math.max(longest, t.note!.length)
      for (const step of t.steps) {
        expect(step.choices.filter((c) => c.correct), `${calc.form} ${step.id}`).toHaveLength(1)
        expect(step.choices.length, `${calc.form} ${step.id}`).toBeGreaterThanOrEqual(3)
        expect(step.choices.length).toBeLessThanOrEqual(4)
        expect(new Set(step.choices.map((c) => c.content)).size).toBe(step.choices.length)
        for (const c of step.choices) {
          expectRenderable(c.content, calc.form)
          if (c.correct) continue
          expect(PHYS_ERROR_RULES.some((r) => r.id === c.errorRuleId), `${c.errorRuleId}`).toBe(true)
          expect(c.whyWrong?.detailed).toBeTruthy()
        }
        expectRenderable(step.question, calc.form)
        expectRenderable(step.hint, calc.form)
        expectRenderable(step.explanation.detailed, calc.form)
        expectRenderable(step.explanation.short, calc.form)
        for (const card of step.cards) expect(cardById(card), card).toBeDefined()
      }
      expect(latexProblem(t.resultLatex!, { checkUgly: false }), calc.form).toBeNull()
      if (t.resultNote) expectRenderable(t.resultNote, calc.form)
      // die Rechenart „einholen“ endet mit einer Zahl (frei), der Fahrplan mit der Uhrzeit oder dem Ort
      if (calc.form.startsWith('einholen')) {
        expect(t.steps.filter((s) => s.numeric).length, calc.form).toBe(1)
        expect(t.steps.at(-1)!.numeric, calc.form).toBeDefined()
      }
      // ab Vertiefung beginnt jede Aufgabe mit den Ortsfunktionen (Fahrplan: erst der spätere Start)
      if (level > 1) expect(['ortsfunktionen', 'zeitversatz'], calc.form).toContain(t.steps[0].id)
    }
    // am Handy noch lesbar
    expect(longest).toBeLessThan(520)
  })

  it('jede Fehlerregel des Bausteins kommt vor und steht auf einer Lernkarte der Bewegungen; Name, Formel und Text der neuen lassen sich setzen', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const calc of calcs(level, 600)) for (const step of calc.task.steps) for (const c of step.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
    const errors = new Set(physGenerators(COURSE).filter((g) => g.part === PART).flatMap((g) => g.errors))
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const id of errors) expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
    for (const id of seen) {
      expect(errors.has(id), `${id} fehlt in der Liste der Rechenart`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte der Bewegungen`).toBe(true)
    }
    const fresh = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-ein-'))
    expect(fresh.length).toBe(12)
    for (const rule of fresh) {
      expect(rule.course).toBe(COURSE)
      expect(onCards.has(rule.id), rule.id).toBe(true)
      expect(findError(rule.id)?.name).toBe(rule.name)
      expectRenderable(rule.name, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
      expectRenderable(rule.why.detailed, rule.id)
      expectRenderable(rule.why.short, rule.id)
    }
  })

  it('gezielt üben: jeder Fehler des Bausteins findet eine Aufgabe, in der er unter den Antworten steht', () => {
    for (const rule of [...new Set([...Object.values(EINHOLEN_LEVEL_RULES).flat(), ...FAHRPLAN_RULES])]) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`fokus-einholen:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(calc.task.steps.some((s) => s.choices.some((c) => c.errorRuleId === rule)), rule).toBe(true)
    }
  })

  it('mit einem Fehler im Fokus steht er sicher unter den Antworten, wo er in der Stufe vorkommt', () => {
    const cases: [Level, string, readonly string[]][] = [...LEVELS.map((l) => [l, 'einholen', EINHOLEN_LEVEL_RULES[l]] as [Level, string, readonly string[]]), [3, 'fahrplan', FAHRPLAN_RULES]]
    for (const [level, kind, rules] of cases) {
      for (const rule of rules) {
        const list = calcs(level, 12, rule, kind)
        const found = list.filter((calc) => calc.task.steps.some((s) => s.choices.some((c) => c.errorRuleId === rule))).length
        expect(found, `${level} ${kind} ${rule}`).toBe(list.length)
      }
    }
  })

  it('ohne Fokus gibt jede Nummer eine Aufgabe (keine Situation, deren Zahlen nie passen)', () => {
    for (const level of LEVELS) {
      let built = 0
      for (let i = 0; i < 3000; i++) {
        const ref = refAt(level, i)
        if (!ofPart(ref)) continue
        expect(PHYS_CALCS.generatedCalc(COURSE, ref), `${level}-${ref.seed}`).not.toBeNull()
        built++
      }
      expect(built).toBeGreaterThan(400)
    }
  })

  it('jede Situation kommt in jeder ihrer Stufen und Fragen vor', () => {
    const generator = physGenerators(COURSE).find((g) => g.kind === 'einholen')!
    const plan = physGenerators(COURSE).find((g) => g.kind === 'fahrplan')!
    const rng = createRng('situationen-einholen')
    for (const p of PAIRS) {
      for (const ask of ['zeit', 'weg-a', 'weg-b', 'geschwindigkeit', 'abstand']) expect(generator.example!(1, rng, `${p.id}:${ask}`), `${p.id}:${ask}`).not.toBeNull()
      const configs = p.mode === 'treffen' ? ['treffen', 'treffen-spaeter'] : ['vorsprung', 'spaeter']
      for (const c of configs) for (const ask of ['zeit', 'ort']) expect(generator.example!(2, rng, `${p.id}:${c}:${ask}`), `${p.id}:${c}:${ask}`).not.toBeNull()
      if (p.timetable) for (const ask of ['uhrzeit', 'ort']) expect(plan.example!(3, rng, `${p.id}:${ask}`), `${p.id}:${ask}`).not.toBeNull()
    }
    for (const st of STARTERS) {
      const asks = st.mode === 'entgegen' ? ['zeit', 'ort', 'geschwindigkeit'] : ['zeit', 'ort', 'geschwindigkeit', 'abstand']
      for (const ask of asks) for (const u of ['kmh', 'ms']) expect(generator.example!(3, rng, `${st.id}:${ask}:${u}`), `${st.id}:${ask}:${u}`).not.toBeNull()
    }
  })

  it('Indizes der beiden Körper sind verschieden', () => {
    for (const p of PAIRS) expect(p.a.idx, p.id).not.toBe(p.b.idx)
    for (const st of STARTERS) expect(st.c.idx, st.id).not.toBe(st.s.idx)
  })
})

// Katalogbeispiele (docs/PLAN-M10.md, „Katalog der typischen Fehler“, seit Schritt 2b-1)
describe('Einholen und Treffen: Katalogbeispiele', () => {
  const r1 = (x: number) => Math.round(x * 10) / 10
  const r2 = (x: number) => Math.round(x * 100) / 100
  it('Auto 120 km/h hinter Lkw 80 km/h, 2 km: 3 min, addiert 0,6 min', () => {
    expect(r1((2 / (120 - 80)) * 60)).toBe(3)
    expect(r1((2 / (120 + 80)) * 60)).toBe(0.6)
  })
  it('Güterzug 80 km/h und ICE 200 km/h, 14 km entgegen: 3 min; abgezogen 7 min; nur der Güterzug 10,5 min; Strecken 4 km und 10 km', () => {
    expect(r1((14 / (80 + 200)) * 60)).toBe(3)
    expect(r1((14 / (200 - 80)) * 60)).toBe(7)
    expect(r1((14 / 80) * 60)).toBe(10.5)
    expect(r1(80 * (14 / 280))).toBe(4)
    expect(r1(200 * (14 / 280))).toBe(10)
  })
  it('Auto 3 min nach dem Lkw: Einholen 9 min nach dem Lkw, Fahrzeit des Autos 6 min; mit t + t₀ geht die Probe bei t = t₀ nicht auf', () => {
    const t = (120 * (3 / 60)) / (120 - 80)
    expect(r1(t * 60)).toBe(9)
    expect(r1(t * 60 - 3)).toBe(6)
    expect(120 * (3 / 60 - 3 / 60)).toBe(0)
    expect(120 * (3 / 60 + 3 / 60)).not.toBe(0)
  })
  it('(t − 4)² ist nicht t² − 16; Radfahrer 5 m/s, Motorrad 1,5 m/s² vier Sekunden später: 13,5 s, die Lösung 1,19 s liegt vor dem Start', () => {
    expect((7 - 4) ** 2).not.toBe(7 * 7 - 16)
    expect((7 - 4) ** 2).toBe(7 * 7 - 2 * 4 * 7 + 16)
    const t = meetRoot(0, 5, 0.75, 4)
    expect(r1(t)).toBe(13.5)
    const other = (11 - Math.sqrt(121 - 4 * 0.75 * 12)) / 1.5
    expect(r2(other)).toBe(1.19)
    expect(other).toBeLessThan(4)
    expect(Math.abs(0.75 * (other - 4) ** 2 - 5 * other)).toBeLessThan(1e-9)
  })
  it('Auto aus dem Stand holt Lkw mit 15 m/s ein: dann 30 m/s, nicht 15 m/s; größter Abstand bei gleicher Geschwindigkeit', () => {
    for (const a of [1.5, 2, 3]) {
      const t = meetRoot(0, 15, a / 2, 0)
      expect(r1(a * t)).toBe(30)
      const ts = 15 / a
      const gap = (x: number) => 15 * x - (a / 2) * x * x
      expect(gap(ts)).toBeGreaterThan(gap(ts - 0.1))
      expect(gap(ts)).toBeGreaterThan(gap(ts + 0.1))
      expect(gap(t)).toBeCloseTo(0, 9)
    }
  })
})

describe('Einholen und Treffen: Bild „Bewegung abspielen“ mit zwei Körpern passt zur Aufgabe', () => {
  it.each(LEVELS)('Stufe %i: zwei Körper, Start und späterer Start wie im Text, Treffpunkt auf beiden Bahnen, Ende nach dem Treffen', (level) => {
    for (const calc of calcs(level, 200)) {
      const fig = calc.task.resultMotion!
      const where = `${calc.form} ${calc.substance}: ${calc.task.note}`
      const check = recompute(calc)
      expect(fig.second, where).toBeDefined()
      expect(fig.meet, where).toBeDefined()
      expect(fig.vertical, where).toBeUndefined()
      const second = fig.second!
      const meet = fig.meet!
      expect(fig.idx, where).not.toBe(second.idx)
      // Treffzeit im Bild (km/h-Aufgaben in Minuten) und Treffort
      expect(near(meet.t, check.tMeet * check.tFactor, 1e-6), `${where}: Treffen bei ${meet.t} statt ${check.tMeet * check.tFactor}`).toBe(true)
      expect(near(meet.x, check.xMeet, 1e-6), `${where}: Ort ${meet.x} statt ${check.xMeet}`).toBe(true)
      expect(near(positionAt(fig.pieces, meet.t), meet.x, 1e-6), `${where}: erster nicht am Treffpunkt`).toBe(true)
      expect(near(positionAt(second.pieces, meet.t), meet.x, 1e-6), `${where}: zweiter nicht am Treffpunkt`).toBe(true)
      // Startorte; späterer Start: Wer losfährt, steht bis t₀; wer erst bei t₀ an der Stelle vorbeikommt, ist vorher schon unterwegs
      expect(near(fig.pieces[0].x0, check.x1, 1e-9), where).toBe(true)
      const passing = calc.form.startsWith('einholen:2:spaeter')
      if (check.t0 > 0) {
        const t0 = check.t0 * check.tFactor
        expect(Math.abs(positionAt(second.pieces, t0) - check.x2), `${where}: bei t₀ nicht am Startpunkt`).toBeLessThan(1e-9 * Math.max(1, Math.abs(check.xMeet)))
        const linear = !calc.form.startsWith('einholen:3')
        if (passing) {
          expect(velocityAt(second.pieces, t0 * 0.5), where).toBeGreaterThan(0)
          expect(second.pieces[0].x0, where).toBeLessThan(check.x2)
          expect(fig.caption, where).toContain('vorbeikommt')
        } else {
          expect(velocityAt(second.pieces, t0 * 0.5), where).toBe(0)
          expect(near(second.pieces[0].x0, check.x2, 1e-9), where).toBe(true)
          if (linear) expect(fig.caption, where).toContain('steht bis')
        }
      } else expect(near(second.pieces[0].x0, check.x2, 1e-9), where).toBe(true)
      // Bildunterschrift je Fall: gleich schnell nur beim Einholen aus dem Stand, Gegenverkehr unter der Zeitachse
      const against = second.pieces.some((p) => p.v0 < 0)
      if (calc.form.startsWith('einholen:3')) expect(fig.caption.includes('gleich schnell'), where).toBe(!calc.form.includes(':entgegen'))
      if (against) expect(fig.caption, where).toContain('unter der Zeitachse')
      expect(fig.words, where).not.toMatch(/von (des|der|dem) \S+ Start/)
      // beide über dieselbe Zeit, das Bild läuft über den Treffpunkt hinaus
      expect(near(endOf(fig.pieces), endOf(second.pieces), 1e-9), where).toBe(true)
      expect(endOf(fig.pieces), where).toBeGreaterThan(meet.t)
      // Beschleunigung nur beim Anfahren aus dem Stand (Klausurniveau, Rechenart „einholen“)
      const accel = calc.form.startsWith('einholen:3')
      expect(fig.aUnit !== undefined, where).toBe(accel)
      if (accel) expect(second.pieces.at(-1)!.a, where).toBeGreaterThan(0)
      else for (const p of [...fig.pieces, ...second.pieces]) expect(p.a, where).toBe(0)
      expectRenderable(fig.caption, where)
      expect(fig.words, where).not.toMatch(/undefined|NaN|\{,\}/)
      for (const m of fig.marks) expect(m.label, where).not.toMatch(/undefined|NaN|\\|\{/)
    }
  })
})

describe('Einholen und Treffen: freier Modus', () => {
  const engine = physCourseEngine(COURSE)
  it.each(LEVELS)('Stufe %i: jede Rechnung „einholen“ frei, der Fahrplan nicht; Lösung in jeder passenden Einheit richtig, jeder Fehlerwert ist sein Fehler, gerundet richtig', (level) => {
    let seen = 0
    for (let i = 0; i < 1200; i++) {
      const ref = { level, seed: GENERATED_MIN + ((91 + i * 104729) % (GENERATED_MAX - GENERATED_MIN)) }
      if (!ofPart(ref)) continue
      const where = `${level}-${ref.seed}`
      if (kindOf(ref) === 'fahrplan') {
        expect(engine.hasFreeTask(ref), where).toBe(false)
        continue
      }
      seen++
      expect(engine.hasFreeTask(ref), where).toBe(true)
      const answer = engine.prepareFree(ref).quantity!.answer
      const units = answer.units ?? []
      for (const u of units.filter((x) => x.factor)) expect(judgeQuantity(ratDiv(answer.value, u.factor!), u.id, answer).kind, `${where} in ${u.id}`).toBe('correct')
      for (const u of units.filter((x) => !x.factor)) expect(judgeQuantity(answer.value, u.id, answer).kind, `${where} in ${u.id}`).toBe('unit')
      expect(answer.wrongs.length, where).toBeGreaterThan(0)
      for (const w of answer.wrongs) expect(judgeNumber(w.value, answer), `${where}: ${w.rule}`).toEqual({ kind: 'error', rule: w.rule })
      const content = engine.planGuidedTask(ref).steps.at(-1)!.choices.find((c) => c.correct)!.content
      const m = /= (-?[\d{},]+)\\,\\mathrm\{[^}]*\}(?: = [^$]*)?\$$/.exec(content)!
      expect(judgeNumber(readNumber(m[1].replace('{,}', ','))!, answer).kind, `${where}: gerundet ${m[1]}`).toBe('correct')
    }
    expect(seen).toBeGreaterThan(80)
  })
})

describe('Einholen und Treffen: Abwechslung, Katalog, Karten, Fragen', () => {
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
    expect(course.parts!.find((p) => p.id === PART)!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-einholen')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS) {
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set([PART]))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe(PART)
        else expect(physTopic(COURSE)!.bank.questions.find((q) => seed >= 500000 && q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe(PART)
      }
    }
  })

  it('Karten des Bausteins: Beispiele lassen sich bauen, gehören zur Karte und zeigen zwei Körper', () => {
    for (const id of ['phys-treffen', 'phys-ortsfunktionen-gleichsetzen', 'phys-einholen-anfahren']) {
      const card = cardById(id)!
      expect(card.topic).toBe(COURSE)
      expectRenderable(card.memo, id)
      expectRenderable(card.note!, id)
      for (const f of card.formulas) expect(latexProblem(f, { checkUgly: false }), `${id}: ${f}`).toBeNull()
      for (const e of card.examples) {
        if (!('phys' in e)) throw new Error('Physik-Karte ohne Physik-Beispiel')
        const calc = physCardExample(e.phys.course, e.phys.kind, e.phys.level, e.phys.seed, e.phys.sub)!
        expect(calc, id).not.toBeNull()
        expect(calc.task.cards, id).toContain(id)
        expect(calc.task.resultMotion?.second, id).toBeDefined()
      }
    }
  })

  it('Fragen des Bausteins: Nummern ab 61 je Stufe, Zahlen nachgerechnet', () => {
    const { bank } = physTopic(COURSE)!
    const own = bank.questions.filter((q) => q.part === PART)
    expect(own.length).toBeGreaterThanOrEqual(12)
    for (const q of own) expect(q.no % 100, q.id).toBeGreaterThanOrEqual(61)
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(4)
    const r1 = (x: number) => Math.round(x * 10) / 10
    // 15 und 20 km/h entgegen: 35 km je Stunde; falsch 5, 20, 17,5 und 15
    expect(15 + 20).toBe(35)
    expect(20 - 15).toBe(5)
    expect((15 + 20) / 2).toBe(17.5)
    // 20 km/h hinter 5 km/h: 15 km; falsch 25, 12,5
    expect(20 - 5).toBe(15)
    expect(20 + 5).toBe(25)
    expect((20 + 5) / 2).toBe(12.5)
    // 6 km, 4 und 2 km/h: nach 1 h, 4 km vom Start der schnelleren; falsch 3 h (Unterschied), 1,5 h (nur die schnellere)
    expect(6 / (4 + 2)).toBe(1)
    expect(4 * (6 / (4 + 2))).toBe(4)
    expect(6 / (4 - 2)).toBe(3)
    expect(6 / 4).toBe(1.5)
    // Ampel, Lkw 15 m/s: Auto beim Einholen 30 m/s, egal wie stark es beschleunigt; falsch √2 · 15 = 21,2
    for (const a of [1, 2.5, 4]) expect(r1(a * meetRoot(0, 15, a / 2, 0))).toBe(30)
    expect(r1(15 * Math.SQRT2)).toBe(21.2)
    // Radfahrer 5 m/s, Motorrad 1,5 m/s² vier Sekunden später: 13,5 s und 1,2 s
    expect(r1(meetRoot(0, 5, 0.75, 4))).toBe(13.5)
    expect(r1((11 - Math.sqrt(121 - 36)) / 1.5)).toBe(1.2)
    // vorderer Läufer schneller: x₁ = v₁ t, x₂ = d + v₂ t mit v₂ > v₁ gibt t = d / (v₁ − v₂) < 0
    expect(30 / (3 - 3.75)).toBe(-40)
  })
})
