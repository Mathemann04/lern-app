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
import { FALL_LEVEL_RULES } from './generators/fall.ts'
import { endOf, positionAt, startOf, velocityAt } from './motion.ts'

// M10 Schritt 2a-3: Baustein „Freier Fall und senkrechter Wurf“ der Tätigkeit „Bewegungen“ (Rechenart „fall“). Gegenrechnung:
// Die Angaben werden aus dem Aufgabentext gelesen (Höhe, Geschwindigkeit in m/s oder km/h, Richtung des Wurfs, gesuchte Höhe)
// und mit eigenen Formeln nachgerechnet (g = 9,81 m/s², Achse nach oben), ebenso die Werte der typischen Fehler im letzten
// Schritt. Jede Formel zum Auswählen wird mit dem Formel-Leser eingelesen und ausgewertet. Dazu Schritte und Texte, Fehler auf
// Karten, gezielt üben, Bild, frei, Abwechslung, Fragen und die Katalogbeispiele.

const COURSE = 'phys-bewegung'
const PART = 'fall'
const LEVELS: readonly Level[] = [1, 2, 3]
const g = 9.81

const num = (text: string) => Number(text.replace(/\{,\}/g, '.'))
const near = (a: number, b: number, rel = 1e-6) => Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b), 1e-9)
const SPEED: Readonly<Record<string, number>> = { 'm/s': 1, 'km/h': 1 / 3.6 }
const NUM = String.raw`\$(-?[\d{},]+)\\,\\mathrm\{([a-z/^0-9]+)\}\$`

function grab(note: string, before: string, after = ''): { value: number; unit: string } | null {
  const m = new RegExp(`${before}${NUM}${after}`).exec(note)
  return m ? { value: num(m[1]), unit: m[2] } : null
}

// positive Lösung(en) von a t² + b t + c = 0, kleinere zuerst (eigene Rechnung)
function positives(a: number, b: number, c: number): number[] {
  const d = b * b - 4 * a * c
  if (d < 0) return []
  const r = [(-b - Math.sqrt(d)) / (2 * a), (-b + Math.sqrt(d)) / (2 * a)].sort((x, y) => x - y)
  return r.filter((x) => x > 1e-9)
}
const firstPositive = (a: number, b: number, c: number) => positives(a, b, c)[0] ?? Number.NaN

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|@|#/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

function valueOf(content: string): number {
  const m = /= (-?[\d{},]+)(?: \\cdot 10\^\{(-?\d+)\})?(?:\\,\\mathrm\{[^}]*\})?\$$/.exec(content)
  if (!m) throw new Error(`Keine Zahl in ${content}`)
  return num(m[1]) * 10 ** Number(m[2] ?? 0)
}
const shownClose = (shown: number, exact: number) => Math.abs(shown - exact) <= 0.006 * Math.abs(exact) + 1e-9

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((47 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === PART

function calcs(level: Level, count: number, focus?: string): Calc[] {
  const out: Calc[] = []
  for (let i = 0; out.length < count && i < count * 20; i++) {
    const ref = refAt(level, i)
    if (!ofPart(ref)) continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref, focus)!)
  }
  return out
}

// Formel aus einer Antwort einlesen und mit Werten auswerten; null, wenn rechts eine unbekannte Größe steht
function formulaValue(content: string, env: Readonly<Record<string, number>>): { lhs: string; value: number } | null {
  const tex = content.replace(/^\$|\$$/g, '')
  const parsed = parseLatexEquation(tex)
  if (!parsed.ok || !parsed.lhs) throw new Error(`Formel nicht lesbar: ${tex}`)
  try {
    return { lhs: tex.split(' =')[0], value: evaluate(parsed.rhs, { ...env, g }) }
  } catch {
    return null
  }
}

// ---------------------------------------------------------------- Gegenrechnung

type Check = {
  readonly result: number
  // Werte typischer Fehler im letzten Schritt (nicht jeder muss vorkommen)
  readonly wrong: Readonly<Record<string, number>>
  // bekannte Größen für die Formeln zum Auswählen (Namen wie im Formel-Leser)
  readonly env: Readonly<Record<string, number>>
  // Bewegung: Start, Anfangsgeschwindigkeit (Achse nach oben), Ende
  readonly z0: number
  readonly v0: number
  readonly tEnd: number
}

function speedOf(q: { value: number; unit: string }) {
  return q.value * SPEED[q.unit]
}

function recompute(calc: Calc): Check {
  const note = calc.task.note!
  const [, levelText, kind, variant] = calc.form.split(':')
  const level = Number(levelText)
  if (level === 1) {
    const [given, want] = kind.split('-')
    const q = grab(note, given === 'h' ? 'Fallhöhe bis [^$]*' : given === 't' ? 'braucht ' : given === 'v' ? 'trifft mit ' : given === 'v0' ? 'mit ' : given === 'hs' ? 'liegt ' : 'nach ')!
    const x = q.value
    if (['h', 't', 'v'].includes(given)) {
      const h = given === 'h' ? x : given === 't' ? 0.5 * g * x * x : (x * x) / (2 * g)
      const t = Math.sqrt((2 * h) / g)
      const v = g * t
      const all: Record<string, number> = { h, t, v }
      const wrong: Record<string, number> = {
        't-h:phys-bew-halb-vergessen': g * t * t,
        't-h:phys-bew-quadrat-vergessen': 0.5 * g * t,
        't-h:phys-bew-formel-verwechselt': g * t,
        't-v:phys-bew-formel-verwechselt': 0.5 * g * t * t,
        't-v:phys-bew-mal-statt-geteilt': g / t,
        't-v:phys-bew-kehrwert': t / g,
        'h-t:phys-bew-wurzel-vergessen': (2 * h) / g,
        'h-t:phys-bew-halb-vergessen': Math.sqrt(h / g),
        'h-t:phys-bew-kehrwert': Math.sqrt(g / (2 * h)),
        'h-v:phys-bew-wurzel-vergessen': 2 * g * h,
        'h-v:phys-bew-halb-vergessen': Math.sqrt(g * h),
        'v-h:phys-bew-halb-vergessen': (v * v) / g,
        'v-h:phys-bew-quadrat-vergessen': v / (2 * g),
        'v-h:phys-bew-kehrwert': (2 * g) / (v * v),
        'v-t:phys-bew-kehrwert': g / v,
        'v-t:phys-bew-mal-statt-geteilt': v * g,
      }
      const own = Object.fromEntries(Object.entries(wrong).filter(([k]) => k.startsWith(`${kind}:`)).map(([k, val]) => [k.split(':')[1], val]))
      return { result: all[want], wrong: own, env: { [given]: x }, z0: h, v0: 0, tEnd: t }
    }
    const v0 = given === 'v0' ? x : given === 'hs' ? Math.sqrt(2 * g * x) : g * x
    const all: Record<string, number> = { v0, ts: v0 / g, hs: (v0 * v0) / (2 * g), tf: (2 * v0) / g }
    const wrong: Record<string, number> = {
      'v0-ts:phys-bew-kehrwert': g / v0,
      'v0-ts:phys-bew-mal-statt-geteilt': v0 * g,
      'v0-ts:phys-fall-steig-flug': (2 * v0) / g,
      'v0-hs:phys-bew-halb-vergessen': (v0 * v0) / g,
      'v0-hs:phys-bew-quadrat-vergessen': v0 / (2 * g),
      'v0-hs:phys-bew-kehrwert': (2 * g) / (v0 * v0),
      'v0-tf:phys-fall-steig-flug': v0 / g,
      'v0-tf:phys-bew-kehrwert': g / (2 * v0),
      'v0-tf:phys-bew-mal-statt-geteilt': 2 * v0 * g,
      'hs-v0:phys-bew-wurzel-vergessen': 2 * g * x,
      'hs-v0:phys-bew-halb-vergessen': Math.sqrt(g * x),
      'ts-v0:phys-bew-mal-statt-geteilt': g / x,
      'ts-v0:phys-bew-kehrwert': x / g,
      'ts-v0:phys-fall-steig-flug': 0.5 * g * x,
    }
    const own = Object.fromEntries(Object.entries(wrong).filter(([k]) => k.startsWith(`${kind}:`)).map(([k, val]) => [k.split(':')[1], val]))
    const envName: Readonly<Record<string, string>> = { v0: 'v_0', hs: 'h_s', ts: 't_s' }
    return { result: all[want], wrong: own, env: { [envName[given]]: x }, z0: 0, v0, tEnd: want === 'tf' ? (2 * v0) / g : v0 / g }
  }
  if (level === 2) {
    const kmhSlips = (raw: number, f: (v: number) => number): Record<string, number> => ({ 'phys-bew-nicht-umgerechnet': f(raw), 'phys-bew-kmh-mal': f(raw * 3.6) })
    if (['aufprall-v', 'aufprall-t', 'hoehe-aus-v'].includes(kind)) {
      if (kind === 'hoehe-aus-v') {
        const q = grab(note, 'trifft mit ')!
        const v = speedOf(q)
        const h = (v * v) / (2 * g)
        return { result: h, wrong: { 'phys-fall-plus-g': -h, ...(q.unit === 'km/h' ? kmhSlips(q.value, (vv) => (vv * vv) / (2 * g)) : {}) }, env: { z: 0, v_0: 0, v: -v }, z0: h, v0: 0, tEnd: v / g }
      }
      const h = grab(note, 'Fallhöhe bis [^$]*')!.value
      const t = Math.sqrt((2 * h) / g)
      return { result: kind === 'aufprall-v' ? -g * t : t, wrong: {}, env: { z_0: h, z: 0, v_0: 0 }, z0: h, v0: 0, tEnd: t }
    }
    if (kind === 'v0-aus-hoehe') {
      const hs = grab(note, 'soll ')!.value
      const v0 = Math.sqrt(2 * g * hs)
      return { result: v0, wrong: {}, env: { z_0: 0, z: hs, v: 0 }, z0: 0, v0, tEnd: v0 / g }
    }
    const q = grab(note, 'mit ', ' senkrecht')!
    const v0 = speedOf(q)
    const slips = (f: (v: number) => number) => (q.unit === 'km/h' ? kmhSlips(q.value, f) : {})
    if (kind === 'gipfel-t') return { result: v0 / g, wrong: { 'phys-fall-plus-g': -v0 / g, ...slips((v) => v / g) }, env: { z_0: 0, v_0: v0, v: 0 }, z0: 0, v0, tEnd: v0 / g }
    if (kind === 'gipfel-h') return { result: (v0 * v0) / (2 * g), wrong: { 'phys-fall-plus-g': -(v0 * v0) / (2 * g), ...slips((v) => (v * v) / (2 * g)) }, env: { z_0: 0, v_0: v0, v: 0 }, z0: 0, v0, tEnd: v0 / g }
    if (kind === 'flugzeit') return { result: (2 * v0) / g, wrong: { 'phys-fall-plus-g': (-2 * v0) / g, ...slips((v) => (2 * v) / g) }, env: { z_0: 0, z: 0, v_0: v0 }, z0: 0, v0, tEnd: (2 * v0) / g }
    const z = grab(note, '(?:Rückweg|nach oben) ', ' über')!.value
    const s = kind === 'v-zurueck' ? -1 : 1
    const v = s * Math.sqrt(v0 * v0 - 2 * g * z)
    return { result: v, wrong: { 'phys-fall-plus-g': s * Math.sqrt(v0 * v0 + 2 * g * z), ...slips((vv) => s * Math.sqrt(vv * vv - 2 * g * z)) }, env: { z_0: 0, z, v_0: v0 }, z0: 0, v0, tEnd: (v0 - v) / g }
  }
  // Klausurniveau
  if (kind === 'zwei') {
    const q = grab(note, 'mit ', ' senkrecht')!
    const v0 = speedOf(q)
    const zh = grab(note, '(?:zum ersten Mal|auf dem Rückweg) ')!.value
    const [t2, t1] = positives(-g / 2, v0, -zh)
    const back = variant === 'zurueck'
    const right = back ? t1 : t2
    const other = back ? t2 : t1
    const halb = positives(-g, v0, -zh)
    return {
      result: right,
      wrong: { 'phys-quad-andere-loesung': other, 'phys-quad-nenner': 2 * right, 'phys-quad-minus-b': -other, 'phys-bew-formel-gleichfoermig': zh / v0, 'phys-bew-halb-vergessen': (back ? halb[1] : halb[0]) ?? Number.NaN },
      env: {},
      z0: 0,
      v0,
      tEnd: right,
    }
  }
  const q = grab(note, 'mit ', ' senkrecht')!
  const sign = /senkrecht nach unten/.test(note) ? -1 : 1
  const v0 = sign * speedOf(q)
  const h = grab(note, 'Abwurfstelle liegt ')!.value
  if (kind === 'gipfel') {
    const hs = (v0 * v0) / (2 * g)
    const raw: Record<string, number> = q.unit === 'km/h' ? { 'phys-bew-nicht-umgerechnet': h + (q.value * q.value) / (2 * g), 'phys-bew-kmh-mal': h + (q.value * 3.6) ** 2 / (2 * g) } : {}
    return { result: h + hs, wrong: { 'phys-fall-abwurfhoehe-vergessen': hs, 'phys-bew-halb-vergessen': h + (v0 * v0) / g, 'phys-bew-quadrat-vergessen': h + Math.abs(v0) / (2 * g), 'phys-fall-plus-g': h - hs, ...raw }, env: {}, z0: h, v0, tEnd: v0 / g }
  }
  const target = kind === 'marke' ? grab(note, 'nur noch ')!.value : 0
  const c = h - target
  const tA = firstPositive(-g / 2, v0, c)
  const r2 = (-v0 + Math.sqrt(v0 * v0 + 2 * g * c)) / -g
  const tWrong: Record<string, number> = {
    'phys-quad-negative-zeit': r2,
    'phys-quad-nenner': 2 * tA,
    'phys-quad-minus-b': -r2,
    'phys-fall-abwurfhoehe-vergessen': firstPositive(-g / 2, v0, -target),
    'phys-fall-plus-g': firstPositive(g / 2, v0, c),
    'phys-fall-vorzeichen': firstPositive(-g / 2, -v0, c),
    'phys-bew-halb-vergessen': firstPositive(-g, v0, c),
  }
  if (kind !== 'aufprall') return { result: tA, wrong: tWrong, env: {}, z0: h, v0, tEnd: tA }
  const vA = v0 - g * tA
  const carried = Object.fromEntries(Object.entries(tWrong).map(([rule, t]) => [rule, v0 - g * t]))
  return { result: vA, wrong: { ...carried, 'phys-fall-vorzeichen': -vA, 'phys-fall-plus-g': v0 + g * tA, 'phys-bew-ohne-v0': -g * tA }, env: {}, z0: h, v0, tEnd: tA }
}

describe('Freier Fall und senkrechter Wurf: Gegenrechnung', () => {
  it.each(LEVELS)('Stufe %i: Ergebnis gleich der Gegenrechnung aus dem Aufgabentext, Fehlerwerte gleich dem Wert ihres Fehlers', (level) => {
    let checkedWrong = 0
    for (const calc of calcs(level, 300)) {
      const check = recompute(calc)
      const answer = calc.task.steps.at(-1)!.numeric!
      const where = `${calc.form} ${calc.substance}: ${calc.task.note}`
      expect(near(ratToNumber(answer.value), check.result, 1e-6), `${where}: ${ratToNumber(answer.value)} statt ${check.result}`).toBe(true)
      for (const w of answer.wrongs) {
        const expected = check.wrong[w.rule]
        if (expected === undefined) continue
        checkedWrong++
        expect(near(ratToNumber(w.value), expected, 1e-6), `${where}: ${w.rule} ${ratToNumber(w.value)} statt ${expected}`).toBe(true)
      }
      // Aufprall mit Zeit: die Probe ohne Zeit gibt dasselbe
      if (calc.form.startsWith('fall:3:aufprall')) expect(near(check.result, -Math.sqrt(check.v0 * check.v0 + 2 * g * check.z0), 1e-9), where).toBe(true)
    }
    expect(checkedWrong).toBeGreaterThan(level === 2 ? 50 : 200)
  })

  it.each([1, 2] as const)('Stufe %i: jede Formel zum Auswählen mit dem Formel-Leser ausgewertet: die richtige gibt das Ergebnis, keine falsche', (level) => {
    let checked = 0
    for (const calc of calcs(level, 250)) {
      const check = recompute(calc)
      const where = `${calc.form}: ${calc.task.note}`
      const step = calc.task.steps.find((s) => s.id === (level === 1 ? 'formel' : 'umstellen'))!
      for (const c of step.choices) {
        const f = formulaValue(c.content, check.env)
        expect(f, `${where}: ${c.content}`).not.toBeNull()
        checked++
        if (c.correct) expect(near(f!.value, check.result, 1e-6), `${where}: ${c.content} gibt ${f!.value} statt ${check.result}`).toBe(true)
        else expect(Number.isFinite(f!.value) && near(f!.value, check.result, 0.01), `${where}: ${c.content} ist gleichwertig`).toBe(false)
      }
      // Vertiefung: falsche Zahlen beim Einsetzen sind der Wert einer falschen Formel, die zur Wahl stand, oder ein Fehler oben
      if (level === 2) {
        const cand = new Map<string, number[]>()
        for (const c of step.choices) if (!c.correct) cand.set(c.errorRuleId!, [...(cand.get(c.errorRuleId!) ?? []), formulaValue(c.content, check.env)!.value])
        for (const [rule, value] of Object.entries(check.wrong)) cand.set(rule, [...(cand.get(rule) ?? []), value])
        for (const c of calc.task.steps.at(-1)!.choices) {
          if (c.correct) continue
          const list = cand.get(c.errorRuleId!) ?? []
          expect(list.some((v) => shownClose(valueOf(c.content), v)), `${where}: ${c.errorRuleId} ${c.content} statt ${list.join(' oder ')}`).toBe(true)
        }
      }
    }
    expect(checked).toBeGreaterThan(500)
  })

  it('Vertiefung: die richtige Grundformel gilt mit den Werten der Aufgabe, die mit +g nicht', () => {
    let checked = 0
    for (const calc of calcs(2, 200)) {
      const check = recompute(calc)
      const step = calc.task.steps.find((s) => s.id === 'formel')!
      // volle Bewegung: Start z0 mit v0, a = −g, Ende zur Zeit tEnd
      const t = check.tEnd
      const env = { z_0: check.z0, v_0: check.v0, t, z: check.z0 + check.v0 * t - 0.5 * g * t * t, v: check.v0 - g * t, g }
      const holds = (content: string) => {
        const parsed = parseLatexEquation(content.slice(1, -1))
        if (!parsed.ok || !parsed.lhs) throw new Error(content)
        const [l, r] = [evaluate(parsed.lhs, env), evaluate(parsed.rhs, env)]
        return Math.abs(l - r) <= 1e-9 * Math.max(1, Math.abs(l), Math.abs(r))
      }
      for (const c of step.choices) {
        if (c.correct) expect(holds(c.content), `${calc.form}: ${c.content}`).toBe(true)
        if (c.errorRuleId === 'phys-fall-plus-g' || c.errorRuleId === 'phys-bew-formel-gleichfoermig') expect(holds(c.content), `${calc.form}: ${c.content}`).toBe(false)
      }
      checked++
    }
    expect(checked).toBeGreaterThan(150)
  })

  it('Klausurniveau: Ansatz und Lösungen gehören zusammen; die Lösungen lösen die Gleichung', () => {
    let checked = 0
    for (const calc of calcs(3, 250)) {
      const roots = calc.task.steps.find((s) => s.id === 'loesungen')
      if (!roots) continue
      const right = roots.choices.find((c) => c.correct)!.content
      const [t1, t2] = [...right.matchAll(/approx (-?[\d{},]+)/g)].map((m) => num(m[1]))
      const eq = /Löse \$(.*) = 0\$/.exec(roots.question)![1]
      const parsed = parseLatexEquation(`${eq} = 0`)
      if (!parsed.ok || !parsed.lhs) throw new Error(eq)
      // die angezeigten Lösungen (drei gültige Ziffern) machen die Gleichung fast null; seit Schritt 2b-1 zählt dabei auch, wie steil
      // die Parabel dort ist (Rundung auf drei Ziffern verschiebt t um bis zu 0,5 %, bei großer Steigung ändert das den Wert merklich)
      const scale = Math.max(...[...eq.matchAll(/(\d+(?:\{,\}\d+)?)/g)].map((m) => num(m[1])))
      const lhs = parsed.lhs
      const slope = (t: number) => Math.abs(evaluate(lhs, { t: t + 1e-4 }) - evaluate(lhs, { t: t - 1e-4 })) / 2e-4
      for (const t of [t1, t2]) expect(Math.abs(evaluate(lhs, { t })), `${calc.form}: ${eq} mit ${t}`).toBeLessThan(0.03 * scale + slope(t) * 0.006 * Math.abs(t))
      checked++
    }
    expect(checked).toBeGreaterThan(150)
  })
})

describe('Freier Fall und senkrechter Wurf: Schritte und Fehler', () => {
  it.each(LEVELS)('Stufe %i: jeder Schritt mit genau einer richtigen Antwort, drei bis vier verschiedenen, falsche mit Fehler und Text; Texte lassen sich setzen', (level) => {
    for (const calc of calcs(level, 250)) {
      const t = calc.task
      expectRenderable(t.note ?? '', calc.form)
      expect(t.note!.trim().endsWith('?'), calc.form).toBe(true)
      expect(t.note!.length, `${calc.form}: Text zu lang fürs Handy`).toBeLessThan(420)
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
      expect(t.steps.filter((s) => s.numeric).length, calc.form).toBe(1)
      expect(t.steps.at(-1)!.numeric, calc.form).toBeDefined()
      // ab Vertiefung legt der erste Schritt die Achse fest (oder fragt nach dem höchsten Punkt)
      if (level > 1) expect(['achse', 'gipfel'], calc.form).toContain(t.steps[0].id)
      // die Masse ist nur eine ablenkende Angabe
      expect(/Masse/.test(t.note!), calc.form).toBe(calc.form.endsWith(':m'))
    }
  })

  it('jede Fehlerregel des Bausteins kommt vor und steht auf einer Lernkarte der Bewegungen; Name, Formel und Text der neuen lassen sich setzen', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const calc of calcs(level, 500)) for (const step of calc.task.steps) for (const c of step.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
    const errors = new Set(physGenerators(COURSE).filter((g) => g.part === PART).flatMap((g) => g.errors))
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const id of errors) expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
    for (const id of seen) {
      expect(errors.has(id), `${id} fehlt in der Liste der Rechenart`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte der Bewegungen`).toBe(true)
    }
    const fresh = PHYS_ERROR_RULES.filter((r) => /^phys-(fall|quad)-/.test(r.id) || r.id === 'phys-bew-zweite-loesung')
    expect(fresh.length).toBe(10)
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
    for (const rule of [...new Set(Object.values(FALL_LEVEL_RULES).flat())]) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`fokus-fall:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(calc.task.steps.some((s) => s.choices.some((c) => c.errorRuleId === rule)), rule).toBe(true)
    }
  })

  it('mit einem Fehler im Fokus steht er sicher unter den Antworten, wo er in der Stufe vorkommt', () => {
    for (const level of LEVELS) {
      for (const rule of FALL_LEVEL_RULES[level]) {
        const list = calcs(level, 20, rule)
        const found = list.filter((calc) => calc.task.steps.some((s) => s.choices.some((c) => c.errorRuleId === rule))).length
        expect(found, `${level} ${rule}`).toBe(list.length)
      }
    }
    // allein etwa 35 s; im vollen Lauf auf dem Windows-PC unter Last über 120 s (zweimal am 27.11.2026)
  }, 300_000)

  it('ohne Fokus gibt jede Nummer eine Aufgabe (keine Situation, deren Zahlen nie passen)', () => {
    for (const level of LEVELS) {
      let built = 0
      for (let i = 0; i < 4200; i++) {
        const ref = refAt(level, i)
        if (!ofPart(ref)) continue
        expect(PHYS_CALCS.generatedCalc(COURSE, ref), `${level}-${ref.seed}`).not.toBeNull()
        built++
      }
      expect(built).toBeGreaterThan(600)
    }
  })
})

// Katalogbeispiele (docs/PLAN-M10.md, „Katalog der typischen Fehler“, seit Schritt 2a-3)
describe('Freier Fall und senkrechter Wurf: Katalogbeispiele', () => {
  const r1 = (x: number) => Math.round(x * 10) / 10
  const r2 = (x: number) => Math.round(x * 100) / 100
  it('a = +g: Ball mit 12 m/s nach oben, nach 0,5 s 16,9 statt 7,10 m/s; Steigzeit und Flugzeit bei 14 m/s: 1,43 statt 2,85 s', () => {
    expect(r2(12 - g * 0.5)).toBe(7.1)
    expect(r1(12 + g * 0.5)).toBe(16.9)
    expect(r2((2 * 14) / g)).toBe(2.85)
    expect(r2(14 / g)).toBe(1.43)
  })
  it('Vorzeichen nach unten: aus 20 m Höhe −19,8 m/s, nicht +19,8 m/s; Abwurfhöhe vergessen: von 20 m mit 6 m/s nach oben 21,8 statt 1,83 m', () => {
    expect(r1(-Math.sqrt(2 * g * 20))).toBe(-19.8)
    expect(r2((6 * 6) / (2 * g))).toBe(1.83)
    expect(r1(20 + (6 * 6) / (2 * g))).toBe(21.8)
  })
  it('von 25 m mit 8 m/s nach oben: t₁ = 3,22 s, t₂ = −1,58 s; nur durch a geteilt 6,43 s; Minus vor b vergessen 1,58 s', () => {
    const [small, big] = [(-8 + Math.sqrt(64 + 2 * g * 25)) / -g, (-8 - Math.sqrt(64 + 2 * g * 25)) / -g]
    expect(r2(big)).toBe(3.22)
    expect(small).toBeLessThan(0)
    expect(r2(((-8 - Math.sqrt(64 + 2 * g * 25)) / -(g / 2)) / 1)).toBe(6.43)
    expect(r2(-small)).toBe(1.58)
    expect(Math.abs(25 + 8 * big - 0.5 * g * big * big)).toBeLessThan(1e-9)
  })
  it('zwei Lösungen: 12 m/s, 5 m hoch: 0,533 s hinauf, 1,91 s zurück; beim Bremsen von 20 m/s mit 5 m/s² auf 30 m: 2 s, nicht 6 s', () => {
    const [up, back] = positives(-g / 2, 12, -5)
    expect(Math.round(up * 1000) / 1000).toBe(0.533)
    expect(r2(back)).toBe(1.91)
    expect(positives(-2.5, 20, -30)).toEqual([2, 6])
    expect(20 / 5).toBe(4)
  })
})

describe('Freier Fall und senkrechter Wurf: Bild „Bewegung abspielen“ passt zur Aufgabe', () => {
  it.each(LEVELS)('Stufe %i: senkrecht, Achse z, a = −g, Start und Ende wie in der Aufgabe, nichts außerhalb des Bilds', (level) => {
    for (const calc of calcs(level, 200)) {
      const fig = calc.task.resultMotion!
      const where = `${calc.form}: ${calc.task.note}`
      const check = recompute(calc)
      expect(fig.vertical, where).toBe(true)
      expect(fig.xName).toBe('z')
      expect(fig.aUnit).toBe('m/s^2')
      expect(fig.pieces).toHaveLength(1)
      expect(fig.pieces[0].a).toBe(-g)
      expect(startOf(fig.pieces)).toBe(0)
      expect(near(fig.pieces[0].x0, check.z0), `${where}: Start ${fig.pieces[0].x0} statt ${check.z0}`).toBe(true)
      expect(near(fig.pieces[0].v0, check.v0), `${where}: v₀ ${fig.pieces[0].v0} statt ${check.v0}`).toBe(true)
      const end = endOf(fig.pieces)
      expect(near(end, check.tEnd, 1e-6), `${where}: Ende ${end} statt ${check.tEnd}`).toBe(true)
      // am Ende: Boden beim Aufprall, Gipfel mit v = 0
      if (/aufprall|zeit|fall:1:[htv]-|hoehe-aus-v/.test(calc.form)) expect(Math.abs(positionAt(fig.pieces, end)), where).toBeLessThan(1e-6)
      if (/gipfel|-ts|-hs|hs-|ts-/.test(calc.form)) expect(Math.abs(velocityAt(fig.pieces, end)), where).toBeLessThan(1e-6)
      if (fig.ground !== undefined) expect(fig.ground).toBe(0)
      if (fig.platform !== undefined) expect(near(fig.platform, check.z0)).toBe(true)
      expectRenderable(fig.caption, where)
      expect(fig.words, where).not.toMatch(/undefined|NaN|\{,\}/)
      for (const m of fig.marks) expect(m.label, where).not.toMatch(/undefined|NaN|\\|\{/)
    }
  })
})

describe('Freier Fall und senkrechter Wurf: freier Modus', () => {
  const engine = physCourseEngine(COURSE)
  it.each(LEVELS)('Stufe %i: jede Rechnung frei; Lösung in jeder passenden Einheit richtig, jeder Fehlerwert ist sein Fehler, gerundet richtig', (level) => {
    let seen = 0
    for (let i = 0; i < 700; i++) {
      const ref = { level, seed: GENERATED_MIN + ((91 + i * 104729) % (GENERATED_MAX - GENERATED_MIN)) }
      if (!ofPart(ref)) continue
      seen++
      const where = `${level}-${ref.seed}`
      expect(engine.hasFreeTask(ref), where).toBe(true)
      const answer = engine.prepareFree(ref).quantity!.answer
      const units = answer.units ?? []
      for (const u of units.filter((x) => x.factor)) expect(judgeQuantity(ratDiv(answer.value, u.factor!), u.id, answer).kind, `${where} in ${u.id}`).toBe('correct')
      for (const u of units.filter((x) => !x.factor)) expect(judgeQuantity(answer.value, u.id, answer).kind, `${where} in ${u.id}`).toBe('unit')
      expect(answer.wrongs.length, where).toBeGreaterThan(0)
      for (const w of answer.wrongs) expect(judgeNumber(w.value, answer), `${where}: ${w.rule}`).toEqual({ kind: 'error', rule: w.rule })
      const content = engine.planGuidedTask(ref).steps.at(-1)!.choices.find((c) => c.correct)!.content
      const m = /(-?[\d{},]+)\\,\\mathrm\{[^}]*\}\$$/.exec(content)!
      expect(judgeNumber(readNumber(m[1].replace('{,}', ','))!, answer).kind, `${where}: gerundet ${m[1]}`).toBe('correct')
    }
    expect(seen).toBeGreaterThan(80)
  })
})

describe('Freier Fall und senkrechter Wurf: Abwechslung, Katalog, Karten, Fragen', () => {
  it.each(LEVELS)('Stufe %i: viele Formen, keine zu häufig', (level) => {
    const forms: string[] = []
    for (let i = 0; forms.length < 400 && i < 4000; i++) {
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
    const random = createRng('auswahl-fall')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS) {
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set([PART]))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe(PART)
        else expect(physTopic(COURSE)!.bank.questions.find((q) => seed >= 500000 && q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe(PART)
      }
    }
  })

  it('Karten des Bausteins: Beispiele lassen sich bauen, gehören zur Karte und zeigen das senkrechte Bild', () => {
    for (const id of ['phys-freier-fall', 'phys-senkrechter-wurf', 'phys-zeit-quadratisch']) {
      const card = cardById(id)!
      expect(card.topic).toBe(COURSE)
      expectRenderable(card.memo, id)
      for (const f of card.formulas) expect(latexProblem(f, { checkUgly: false }), `${id}: ${f}`).toBeNull()
      for (const e of card.examples) {
        if (!('phys' in e)) throw new Error('Physik-Karte ohne Physik-Beispiel')
        const calc = physCardExample(e.phys.course, e.phys.kind, e.phys.level, e.phys.seed, e.phys.sub)!
        expect(calc.task.cards, id).toContain(id)
        if (e.phys.kind === 'fall') expect(calc.task.resultMotion?.vertical, id).toBe(true)
      }
    }
  })

  it('Fragen des Bausteins: Nummern ab 41 je Stufe, Zahlen nachgerechnet', () => {
    const { bank } = physTopic(COURSE)!
    const own = bank.questions.filter((q) => q.part === PART)
    expect(own.length).toBeGreaterThanOrEqual(10)
    for (const q of own) expect(q.no % 100, q.id).toBeGreaterThanOrEqual(41)
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(3)
    const r1 = (x: number) => Math.round(x * 10) / 10
    // in der ersten Sekunde 4,9 m, nach 2 s 19,6 m, in der zweiten Sekunde allein 14,7 m
    expect(r1(0.5 * g)).toBe(4.9)
    expect(r1(0.5 * g * 4)).toBe(19.6)
    expect(r1(0.5 * g * 4 - 0.5 * g)).toBe(14.7)
    expect(r1(g * 2)).toBe(19.6)
    // aus 5 m 9,9 m/s, aus 20 m 19,8 m/s; falsch: 39,6 (linear), 158 (quadratisch), 14,0 (√2)
    expect(r1(Math.sqrt(2 * g * 5))).toBe(9.9)
    expect(r1(Math.sqrt(2 * g * 20))).toBe(19.8)
    expect(r1(9.9 * 4)).toBe(39.6)
    expect(Math.round(9.9 * 16)).toBe(158)
    expect(r1(9.9 * Math.SQRT2)).toBe(14)
    // Brücke: t₁ ≈ 3,2 s und t₂ ≈ −1,6 s passen zu v₀ = 7,85 m/s und h = 25,1 m
    const v0 = (g * (3.2 - 1.6)) / 2
    const h = (g * 3.2 * 1.6) / 2
    expect(positives(-g / 2, v0, h)).toHaveLength(1)
    expect(r1(firstPositive(-g / 2, v0, h))).toBe(3.2)
    // 12 m/s, 5 m: 0,53 s und 1,9 s, Gipfel nach 1,2 s in 7,3 m
    const [a, b] = positives(-g / 2, 12, -5)
    expect(Math.round(a * 100) / 100).toBe(0.53)
    expect(r1(b)).toBe(1.9)
    expect(r1(12 / g)).toBe(1.2)
    expect(r1(144 / (2 * g))).toBe(7.3)
  })
})
