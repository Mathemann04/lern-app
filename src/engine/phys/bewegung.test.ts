import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { findError } from '../errorCatalog.ts'
import type { GuidedTaskBase } from '../guided/types.ts'
import { judgeNumber, judgeQuantity } from '../quantity/judge.ts'
import { readNumber } from '../quantity/numberDe.ts'
import { type Calc, calcForm } from '../quiz/calc.ts'
import { GENERATED_MAX, GENERATED_MIN, QUESTION_NO_MAX } from '../quiz/numbers.ts'
import { misconceptionsIn } from '../quiz/types.ts'
import { ratDiv, ratToNumber } from '../rational.ts'
import { createRng } from '../random/rng.ts'
import { varietyStats } from '../tasks/variety.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, physCardExample, physCourseEngine, physGenerators, physTopic } from './engine.ts'
import { PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { GLEICH_LEVEL_RULES, MITTEL_LEVEL_RULES, decimalSlip, givenOf, solveInverse, solveRight, solveSwapped } from './generators/gleichfoermig.ts'
import { displacementOf, endOf, pathOf, positionAt, startOf } from './motion.ts'

// M10 Schritt 2a-1: Tätigkeit „Bewegungen“, Baustein „Gleichförmige Bewegung“ mit den Rechenarten „gleichfoermig“ und
// „mittlere-geschwindigkeit“. Gegenrechnung: Die Werte werden aus dem Aufgabentext gelesen und mit einer eigenen Tabelle der
// Einheiten in SI nachgerechnet, ebenso die Werte der typischen Fehler im letzten Schritt. Dazu: Schritte und Texte, jede
// Fehlerregel kommt vor und steht auf einer Karte, Katalogbeispiele, Bild passt zur Aufgabe, freier Modus, gezielt üben,
// Abwechslung je Stufe, Fragensammlung.

const COURSE = 'phys-bewegung'
const LEVELS: readonly Level[] = [1, 2, 3]
const T = String.raw

// Faktoren zur SI-Einheit, unabhängig von units.ts
const SI: Readonly<Record<string, number>> = { 'km/h': 1 / 3.6, 'm/s': 1, 'mm/s': 0.001, 'cm/s': 0.01, km: 1000, m: 1, cm: 0.01, mm: 0.001, h: 3600, min: 60, s: 1 }
const KIND: Readonly<Record<string, 'len' | 'time' | 'speed'>> = { 'km/h': 'speed', 'm/s': 'speed', 'mm/s': 'speed', 'cm/s': 'speed', km: 'len', m: 'len', cm: 'len', mm: 'len', h: 'time', min: 'time', s: 'time' }

type Q = { readonly value: number; readonly unit: string; readonly si: number; readonly kind: 'len' | 'time' | 'speed' }
const num = (text: string) => Number(text.replace(/\{,\}/g, '.'))

// Größen im Text in der Reihenfolge, in der sie stehen: „$84\,\mathrm{km/h}$“, „$84\,\mathrm{\tfrac{km}{h}}$“
function quantities(text: string): Q[] {
  const out: Q[] = []
  for (const m of text.matchAll(/\$(-?[\d{},]+)\\,\\mathrm\{(\\tfrac\{km\}\{h\}|[a-z/]+)\}\$/g)) {
    const unit = m[2].startsWith('\\tfrac') ? 'km/h' : m[2]
    const value = num(m[1])
    out.push({ value, unit, si: value * SI[unit], kind: KIND[unit] })
  }
  return out
}
const ofKind = (qs: readonly Q[], kind: Q['kind']) => qs.filter((q) => q.kind === kind)
const kilometers = (text: string) => [...text.matchAll(/Kilometer \$([\d{},]+)\$/g)].map((m) => num(m[1]))
const clocks = (text: string) => [...text.matchAll(/(\d{1,2}):(\d{2}) Uhr/g)].map((m) => Number(m[1]) * 60 + Number(m[2]))

// Einheit einer Antwort zum Eintippen („\mathrm{km/h}“)
const unitOfAnswer = (tex: string) => /\\mathrm\{([^}]*)\}/.exec(tex)![1]

const near = (a: number, b: number, rel = 1e-6) => Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b), 1e-9)

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|@|#/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

// seit Schritt 2a-2 hat die Tätigkeit zwei Bausteine: Hier nur „Gleichförmige Bewegung“ (Beschleunigen und Bremsen in
// beschleunigt.test.ts)
const PART = 'gleichfoermig'
const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === PART

function calcs(level: Level, count: number, focus?: string): Calc[] {
  const out: Calc[] = []
  for (let i = 0; out.length < count && i < count * 20; i++) {
    const ref = { level, seed: GENERATED_MIN + ((31 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) }
    if (!ofPart(ref)) continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref, focus)!)
  }
  return out
}

// Gegenrechnung in SI: das Ergebnis und die Werte der typischen Fehler im letzten Schritt (soweit hier nachgerechnet)
type StepCheck = { readonly correct: number; readonly wrong: Readonly<Record<string, number>>; readonly scale?: number }
type Check = {
  readonly result: number
  readonly wrong: Readonly<Record<string, number>>
  readonly also?: { readonly mean?: number; readonly tempo?: number; readonly x0?: number; readonly x1?: number; readonly duration?: number }
  // frühere Schritte mit Zahlen (Schritt-Id): richtiger Wert und Werte der Fehler, in den Einheiten der Aufgabe
  readonly steps?: Readonly<Record<string, StepCheck>>
}

function recompute(calc: Calc): Check {
  const t = calc.task
  const note = t.note!
  const qs = quantities(note)
  const [kind, levelText, variant] = calc.form.split(':')
  const level = Number(levelText)
  if (kind === 'gleichfoermig' && level < 3) {
    const [len] = ofKind(qs, 'len')
    const [time] = ofKind(qs, 'time')
    const [speed] = ofKind(qs, 'speed')
    // Grundlagen: in den Einheiten der Aufgabe (passend), Vertiefung: in SI
    const val = (q: Q | undefined) => (q ? (level === 1 ? q.value : q.si) : 0)
    const raw = (q: Q | undefined) => q?.value ?? 0
    if (note.includes('Wie lange braucht')) {
      // Kilometer mit km/h passen zueinander: unumgerechnet stimmt die Zahl in Stunden, falsch ist nur die Einheit
      const unconverted = len.unit === 'km' && speed.unit === 'km/h' ? 'phys-bew-einheit-ergebnis' : 'phys-bew-nicht-umgerechnet'
      const wrong: Record<string, number> = level === 1 ? { 'phys-bew-kehrwert': raw(speed) / raw(len), 'phys-bew-mal-statt-geteilt': raw(len) * raw(speed) } : { [unconverted]: raw(len) / raw(speed), 'phys-bew-kehrwert': val(speed) / val(len) }
      if (level === 2 && speed.unit === 'km/h') wrong['phys-bew-kmh-mal'] = len.si / (speed.value * 3.6)
      if (level === 2 && len.unit === 'km') wrong['phys-vorsatz-falsch'] = (len.value * 100) / speed.si
      if (level === 2 && len.unit === 'cm') wrong['phys-vorsatz-falsch'] = len.value / 10 / speed.si
      return { result: val(len) / val(speed), wrong, also: { duration: len.si / speed.si } }
    }
    if (note.includes('Wie weit kommt')) {
      const wrong: Record<string, number> = level === 1 ? { 'phys-bew-kehrwert': raw(time) / raw(speed), 'phys-bew-mal-statt-geteilt': raw(speed) / raw(time) } : { 'phys-bew-nicht-umgerechnet': raw(speed) * raw(time) }
      if (level === 2 && speed.unit === 'km/h') wrong['phys-bew-kmh-mal'] = speed.value * 3.6 * time.si
      if (level === 2 && time.unit === 'min') wrong['phys-zeit-dezimal'] = speed.si * time.value * 100
      return { result: val(speed) * val(time), wrong, also: { duration: time.si } }
    }
    const wrong: Record<string, number> = level === 1 ? { 'phys-bew-kehrwert': raw(time) / raw(len), 'phys-bew-mal-statt-geteilt': raw(len) * raw(time) } : { 'phys-bew-nicht-umgerechnet': raw(len) / raw(time), 'phys-bew-kehrwert': val(time) / val(len) }
    if (level === 2 && time.unit === 'min') wrong['phys-zeit-dezimal'] = len.si / (time.value * 100)
    if (level === 2 && len.unit === 'km') wrong['phys-vorsatz-falsch'] = (len.value * 100) / time.si
    if (level === 2 && len.unit === 'cm') wrong['phys-vorsatz-falsch'] = len.value / 10 / time.si
    return { result: val(len) / val(time), wrong, also: { duration: time.si } }
  }
  if (kind === 'gleichfoermig') {
    // Kilometer und Uhrzeiten: Achse zu größeren Kilometern, Zeiten in Stunden, Orte in Kilometern (der Satz zur Achse
    // nennt den Nullpunkt und die Startzeit noch einmal: ohne ihn gelesen)
    const plain = note.replace(/Die Achse zeigt[^.]*\./, '')
    const km = kilometers(plain)
    const clock = clocks(plain)
    const [speed] = ofKind(qs, 'speed')
    if (variant === 'geschwindigkeit') {
      const h = (clock[1] - clock[0]) / 60
      const dx = km[1] - km[0]
      const slip = Math.floor((clock[1] - clock[0]) / 60) + ((clock[1] - clock[0]) % 60) / 100
      return {
        result: dx / h,
        wrong: { 'phys-bew-differenz-vertauscht': -dx / h, 'phys-zeit-dezimal': dx / slip, 'phys-bew-ort-statt-verschiebung': km[1] / h, 'phys-bew-startzeit': dx / (clock[1] / 60) },
        also: { x0: km[0], x1: km[1], duration: clock[1] - clock[0] },
      }
    }
    expect(note, calc.form).toContain('Die Achse zeigt in Richtung der größeren Kilometer')
    const v = /in Richtung der größeren Kilometer\./.test(plain) ? speed.value : -speed.value
    expect(/in Richtung der (größeren|kleineren) Kilometer\./.test(plain), calc.form).toBe(true)
    if (variant === 'ort') {
      const minutes = clock[1] - clock[0]
      const slip = Math.floor(minutes / 60) + (minutes % 60) / 100
      const x1 = km[0] + (v * minutes) / 60
      return {
        result: x1,
        wrong: { 'phys-bew-vorzeichen': km[0] - (v * minutes) / 60, 'phys-bew-startort': (v * minutes) / 60, 'phys-zeit-dezimal': km[0] + v * slip, 'phys-bew-startzeit': km[0] + (v * clock[1]) / 60 },
        also: { x0: km[0], x1, duration: minutes },
      }
    }
    // zeit: Minuten bis zum zweiten Kilometer
    const h = (km[1] - km[0]) / v
    expect(h, `${calc.form}: Zeit nach dem Start`).toBeGreaterThan(0)
    return {
      result: h * 60,
      wrong: { 'phys-zeit-dezimal': h * 100, 'phys-bew-einheit-ergebnis': h },
      also: { x0: km[0], x1: km[1], duration: h * 60 },
      steps: { umstellen: { correct: h, wrong: { 'phys-bew-vorzeichen': -h, 'phys-bew-startort': km[1] / v, 'phys-bew-kehrwert': v / (km[1] - km[0]) } } },
    }
  }
  // mittlere Geschwindigkeit: in den Einheiten der Aufgabe (km/h bzw. m/s), Pausen in Minuten oder Sekunden
  const lens = ofKind(qs, 'len')
  const times = ofKind(qs, 'time')
  const speeds = ofKind(qs, 'speed')
  const speedUnit = speeds[0]?.unit ?? (lens[0].unit === 'km' ? 'km/h' : lens[0].unit === 'mm' ? 'mm/s' : 'm/s')
  const tu = speedUnit === 'km/h' ? 3600 : 1
  const xu = SI[speedUnit] * tu
  const inX = (q: Q) => q.si / xu
  const inT = (q: Q) => q.si / tu
  if (level === 1) {
    const s = lens.map(inX)
    const ts = times.map(inT)
    const S = s.reduce((a, b) => a + b, 0)
    const Tt = ts.reduce((a, b) => a + b, 0)
    const vs = s.map((x, i) => x / ts[i])
    return { result: S / Tt, wrong: { 'phys-bew-mittel-der-geschwindigkeiten': vs.reduce((a, b) => a + b, 0) / vs.length, 'phys-bew-kehrwert': Tt / S }, also: { mean: S / Tt } }
  }
  const pause = times.length > 0 ? inT(times[0]) : 0
  const pauseSlip = times.length > 0 && times[0].unit === 'min' ? times[0].value / 100 : null
  const vs = speeds.map((q) => q.value)
  if (note.includes('Rest der Strecke')) {
    const [S, s1] = lens.map(inX)
    const [vB, v1] = vs
    const total = S / vB
    const t2 = total - s1 / v1 - pause
    const wrong: Record<string, number> = { 'phys-bew-mittel-der-geschwindigkeiten': 2 * vB - v1, 'phys-bew-restzeit': (S - s1) / total, 'phys-bew-ganze-strecke': S / t2 }
    if (pause > 0) wrong['phys-bew-wartezeit'] = (S - s1) / (total - s1 / v1)
    const rest: Record<string, number> = { 'phys-bew-restzeit': total, 'phys-bew-kehrwert': total - v1 / s1 - pause }
    if (pause > 0) rest['phys-bew-wartezeit'] = total - s1 / v1
    if (pauseSlip !== null) rest['phys-zeit-dezimal'] = total - s1 / v1 - pauseSlip
    return {
      result: (S - s1) / t2,
      wrong,
      steps: { gesamtzeit: { correct: total, wrong: { 'phys-bew-mal-statt-geteilt': S * vB, 'phys-bew-kehrwert': vB / S } }, restzeit: { correct: t2, wrong: rest } },
    }
  }
  if (note.includes('zurück')) {
    const [s1, s2] = lens.map(inX)
    const [v1, v2] = vs
    const drive = s1 / v1 + s2 / v2
    const total = drive + pause
    const wrong: Record<string, number> = { 'phys-bew-verschiebung-statt-weg': Math.abs(s1 - s2) / total, 'phys-bew-mittel-der-geschwindigkeiten': (v1 + v2) / 2 }
    if (pause > 0) wrong['phys-bew-wartezeit'] = (s1 + s2) / drive
    if (pauseSlip !== null) wrong['phys-zeit-dezimal'] = (s1 + s2) / (drive + pauseSlip)
    const dx = s1 - s2
    const totalWrong: Record<string, number> = pause > 0 ? { 'phys-bew-wartezeit': drive, 'phys-bew-mal-statt-geteilt': s1 * v1 + s2 * v2 + pause } : { 'phys-bew-mal-statt-geteilt': s1 * v1 + s2 * v2, 'phys-bew-kehrwert': v1 / s1 + v2 / s2 }
    if (pauseSlip !== null) totalWrong['phys-zeit-dezimal'] = drive + pauseSlip
    const vWrong: Record<string, number> = { 'phys-bew-weg-statt-verschiebung': (s1 + s2) / total, 'phys-bew-mittel-der-geschwindigkeiten': (v1 + v2) / 2 }
    if (dx !== 0) vWrong['phys-bew-differenz-vertauscht'] = -dx / total
    if (dx !== 0 && pause > 0) vWrong['phys-bew-wartezeit'] = dx / drive
    return {
      result: (s1 + s2) / total,
      wrong,
      also: { mean: dx / total, tempo: (s1 + s2) / total },
      steps: {
        gesamtzeit: { correct: total, wrong: totalWrong },
        verschiebung: { correct: dx, wrong: { 'phys-bew-weg-statt-verschiebung': s1 + s2, 'phys-bew-differenz-vertauscht': -dx, 'phys-bew-rueckweg-vergessen': s1 }, scale: s1 + s2 },
        geschwindigkeit: { correct: dx / total, wrong: vWrong, scale: (s1 + s2) / total },
      },
    }
  }
  const s = lens.map(inX)
  const S = s.reduce((a, b) => a + b, 0)
  const drive = s.reduce((a, x, i) => a + x / vs[i], 0)
  const wrong: Record<string, number> = {
    'phys-bew-mittel-der-geschwindigkeiten': vs.reduce((a, b) => a + b, 0) / vs.length,
    'phys-bew-mal-statt-geteilt': S / (s.reduce((a, x, i) => a + x * vs[i], 0) + pause),
    'phys-bew-kehrwert': S / (s.reduce((a, x, i) => a + vs[i] / x, 0) + pause),
  }
  if (pause > 0) wrong['phys-bew-wartezeit'] = S / drive
  if (pauseSlip !== null) wrong['phys-zeit-dezimal'] = S / (drive + pauseSlip)
  const totalWrong: Record<string, number> = { 'phys-bew-wartezeit': drive, 'phys-bew-mal-statt-geteilt': s.reduce((a, x, i) => a + x * vs[i], 0) + pause }
  if (pauseSlip !== null) totalWrong['phys-zeit-dezimal'] = drive + pauseSlip
  return { result: S / (drive + pause), wrong, also: { mean: S / (drive + pause) }, steps: pause > 0 ? { gesamtzeit: { correct: drive + pause, wrong: totalWrong } } : {} }
}

// Wert der Antwort zum Eintippen in der Einheit, in der die Gegenrechnung rechnet
function answerValue(calc: Calc, value: number): number {
  const [kind, level] = calc.form.split(':')
  const u = unitOfAnswer(calc.task.steps.at(-1)!.numeric!.unit)
  // Vertiefung der gleichförmigen Bewegung rechnet in SI, sonst in den Einheiten der Aufgabe (wie die Antwort)
  if (kind === 'gleichfoermig' && level === '2') return value * SI[u]
  return value
}

describe('Bewegungen: Gegenrechnung', () => {
  it.each(LEVELS)('Stufe %i: Ergebnis gleich der Gegenrechnung aus dem Aufgabentext, Fehlerwerte gleich dem Wert ihres Fehlers', (level) => {
    let checkedWrong = 0
    for (const calc of calcs(level, 300)) {
      const step = calc.task.steps.at(-1)!
      const answer = step.numeric!
      const check = recompute(calc)
      const where = `${calc.form} ${calc.substance}: ${calc.task.note}`
      expect(near(answerValue(calc, ratToNumber(answer.value)), check.result, 1e-6), `${where}: ${ratToNumber(answer.value)} statt ${check.result}`).toBe(true)
      for (const w of answer.wrongs) {
        const expected = check.wrong[w.rule]
        if (expected === undefined) continue
        checkedWrong++
        expect(near(answerValue(calc, ratToNumber(w.value)), expected, 1e-6), `${where}: ${w.rule}`).toBe(true)
      }
    }
    expect(checkedWrong).toBeGreaterThan(300)
  })

  it.each(LEVELS)('Stufe %i: frühere Schritte mit Zahlen (Gesamtzeit, Restzeit, Verschiebung, Geschwindigkeit): richtige Antwort und Fehlerwerte nachgerechnet', (level) => {
    // Zahl einer Antwort wie „$\\Delta t = 3{,}17\\,\\mathrm{h}$“ (angezeigt mit drei gültigen Ziffern)
    const valueOf = (content: string) => {
      const m = /= (-?[\d{},]+)(?: \\cdot 10\^\{(-?\d+)\})?\\,\\mathrm\{[^}]*\}\$$/.exec(content)
      return m ? num(m[1]) * 10 ** Number(m[2] ?? 0) : null
    }
    let checked = 0
    for (const calc of calcs(level, 300)) {
      const check = recompute(calc)
      for (const step of calc.task.steps) {
        const expected = check.steps?.[step.id]
        if (!expected) continue
        const scale = expected.scale ?? Math.abs(expected.correct)
        const close = (a: number, b: number) => Math.abs(a - b) <= 0.006 * Math.max(Math.abs(b), scale)
        for (const c of step.choices) {
          const value = valueOf(c.content)
          expect(value, `${calc.form} ${step.id}: ${c.content}`).not.toBeNull()
          const target = c.correct ? expected.correct : expected.wrong[c.errorRuleId!]
          expect(target, `${calc.form} ${step.id}: kein Wert für ${c.errorRuleId}`).toBeDefined()
          expect(close(value!, target!), `${calc.form} ${step.id} ${c.errorRuleId ?? 'richtig'}: ${value} statt ${target}`).toBe(true)
          checked++
        }
      }
    }
    if (level > 1) expect(checked).toBeGreaterThan(150)
  })

  it('Klausurniveau, Hin und zurück: die mittlere Geschwindigkeit im Ergebnis gleich der Gegenrechnung', () => {
    let seen = 0
    for (const calc of calcs(3, 300)) {
      if (!calc.form.startsWith('mittel:3:rueckweg')) continue
      seen++
      const check = recompute(calc)
      const shown = quantities(calc.task.resultNote!.replace(/\\bar v = /, ''))
      const value = Number(/\\bar v = (-?[\d{},]+)/.exec(calc.task.resultNote!)![1].replace('{,}', '.'))
      expect(Math.abs(value - check.also!.mean!), calc.task.note).toBeLessThanOrEqual(0.006 * Math.max(Math.abs(check.also!.tempo!), 1e-9))
      void shown
    }
    expect(seen).toBeGreaterThan(20)
  })
})

describe('Bewegungen: Schritte und Fehler', () => {
  it.each(LEVELS)('Stufe %i: jeder Schritt mit genau einer richtigen Antwort, drei bis vier verschiedenen, falsche mit Fehler und Text; Texte lassen sich setzen', (level) => {
    for (const calc of calcs(level, 200)) {
      const t: GuidedTaskBase = calc.task
      expectRenderable(t.note ?? '', calc.form)
      expect(t.note!.trim().endsWith('?'), calc.form).toBe(true)
      for (const step of t.steps) {
        expect(step.choices.filter((c) => c.correct)).toHaveLength(1)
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
      // der Schritt mit der Zahl ist der letzte
      expect(t.steps.filter((s) => s.numeric).length, calc.form).toBe(1)
      expect(t.steps.at(-1)!.numeric, calc.form).toBeDefined()
    }
  })

  it('Formeln zum Auswählen: die richtige gibt mit den Werten der Aufgabe das Ergebnis, die falschen nicht', () => {
    // Formeln als Funktionen der Größen s, t, v (nachgeschrieben, nicht aus dem Erzeuger)
    const formulas: Readonly<Record<string, (x: { s: number; t: number; v: number; a: number }) => number>> = {
      [T`t = \frac{s}{v}`]: (x) => x.s / x.v,
      [T`t = \frac{v}{s}`]: (x) => x.v / x.s,
      [T`t = s \cdot v`]: (x) => x.s * x.v,
      [T`s = v \cdot t`]: (x) => x.v * x.t,
      [T`s = \frac{v}{t}`]: (x) => x.v / x.t,
      [T`s = \frac{t}{v}`]: (x) => x.t / x.v,
      [T`v = \frac{s}{t}`]: (x) => x.s / x.t,
      [T`v = \frac{t}{s}`]: (x) => x.t / x.s,
      [T`v = s \cdot t`]: (x) => x.s * x.t,
    }
    let checked = 0
    for (const level of [1, 2] as const) {
      for (const calc of calcs(level, 150)) {
        if (!calc.form.startsWith('gleichfoermig')) continue
        const qs = quantities(calc.task.note!)
        const check = recompute(calc)
        // Grundlagen in den Einheiten der Aufgabe (sie passen zueinander), Vertiefung in SI
        const pick = (kind: Q['kind']) => (level === 1 ? ofKind(qs, kind)[0]?.value : ofKind(qs, kind)[0]?.si) ?? 0
        const x = { s: pick('len'), t: pick('time'), v: pick('speed'), a: 1 }
        const wanted = calc.task.answerLabel as 's' | 't' | 'v'
        const resultSi = check.result
        const filled = { ...x, [wanted]: 0 }
        for (const step of calc.task.steps.filter((s) => s.id === 'formel' || s.id === 'umstellen')) {
          for (const c of step.choices) {
            const tex = c.content.slice(1, -1)
            const f = formulas[tex]
            if (!f || !tex.startsWith(`${wanted} =`)) continue
            checked++
            const value = f(filled)
            if (c.correct) expect(near(value, resultSi, 1e-6), `${calc.form}: ${tex}`).toBe(true)
            else expect(near(value, resultSi, 0.01), `${calc.form}: ${tex} ist gleichwertig`).toBe(false)
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(200)
  })

  it('jede Fehlerregel der Bewegungen kommt in Aufgaben vor und steht auf einer Lernkarte; Name, Formel und Text lassen sich setzen', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const calc of calcs(level, 400)) for (const step of calc.task.steps) for (const c of step.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    const own = new Set(physGenerators(COURSE).filter((g) => g.part === PART).flatMap((g) => g.errors))
    const rules = PHYS_ERROR_RULES.filter((r) => r.course === COURSE && own.has(r.id))
    expect(rules.length).toBeGreaterThanOrEqual(15)
    for (const rule of rules) {
      expect(seen.has(rule.id), `${rule.id} kommt nicht vor`).toBe(true)
      expect(findError(rule.id)?.name).toBe(rule.name)
      expectRenderable(rule.name, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
      expectRenderable(rule.why.detailed, rule.id)
      expectRenderable(rule.why.short, rule.id)
    }
    // auch die Fehler aus „Einheiten und Messwerte“, die hier vorkommen, stehen auf einer Karte der Bewegungen
    for (const id of seen) expect(onCards.has(id), `${id} steht auf keiner Karte der Bewegungen`).toBe(true)
  })

  it('gezielt üben: jeder Fehler der Bewegungen findet eine Aufgabe, in der er unter den Antworten steht', () => {
    const rules = [...new Set([...Object.values(GLEICH_LEVEL_RULES).flat(), ...Object.values(MITTEL_LEVEL_RULES).flat()])]
    for (const rule of rules) {
      const rng = createRng(`fokus:${rule}`)
      const ref = findPhysTaskWithError(COURSE, rule, [2, 1, 3], rng)
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(calc.task.steps.some((s) => s.choices.some((c) => c.errorRuleId === rule)), rule).toBe(true)
    }
    // Denkfehler: eine Frage, in der er steht
    for (const m of physTopic(COURSE)!.misconceptions) expect(findPhysTaskWithError(COURSE, m.id, [1, 2, 3], createRng(m.id)), m.id).not.toBeNull()
  })

  it('mit einem Fehler im Fokus steht er sicher unter den Antworten, wo er in der Stufe vorkommt', () => {
    for (const level of LEVELS) {
      for (const rule of [...GLEICH_LEVEL_RULES[level], ...MITTEL_LEVEL_RULES[level]]) {
        let found = 0
        for (const calc of calcs(level, 40, rule)) if (calc.task.steps.some((s) => s.choices.some((c) => c.errorRuleId === rule))) found++
        expect(found, `${level} ${rule}`).toBeGreaterThan(0)
      }
    }
  })
})

// Katalogbeispiele (docs/PLAN-M10.md, „Katalog der typischen Fehler“): Jeder Fehler ergibt genau diesen Wert
describe('Bewegungen: Katalogbeispiele', () => {
  const none = { s: 0, t: 0, v: 0 }
  it('Kehrwert und mal statt geteilt: 21 km mit 84 km/h', () => {
    expect(solveRight('t', { ...none, s: 21, v: 84 })).toBe(0.25)
    expect(solveInverse('t', { ...none, s: 21, v: 84 })).toBe(4)
    expect(solveSwapped('t', { ...none, s: 21, v: 84 })).toBe(1764)
  })
  it('nicht umgerechnet: 850 m durch 72 km/h ergibt 11,8 statt 42,5 s; km/h mal 3,6: 72 km/h als 259 m/s', () => {
    const s850 = givenOf(850, 'm')
    const v72 = givenOf(72, 'km/h')
    expect(Math.round(solveRight('t', { ...none, s: s850.value, v: v72.value }) * 10) / 10).toBe(11.8)
    expect(Math.round(solveRight('t', { ...none, s: s850.si, v: v72.si }) * 10) / 10).toBe(42.5)
    expect(v72.slips).toEqual([{ rule: 'phys-bew-kmh-mal', si: 72 * 3.6 }])
    expect(Math.round(v72.slips[0].si)).toBe(259)
  })
  it('Zeit wie im Zehnersystem und Vorsatz: 45 min als 0,45 h, 2,5 min als 250 s, 1,2 km als 120 m', () => {
    expect(decimalSlip(45)).toBe(0.45)
    expect(decimalSlip(72)).toBe(1.12)
    expect(givenOf(2.5, 'min').slips).toEqual([{ rule: 'phys-zeit-dezimal', si: 250 }])
    expect(givenOf(1.2, 'km').slips).toEqual([{ rule: 'phys-vorsatz-falsch', si: 120 }])
  })
  it('Vorzeichen, Startort, Startzeit: Lkw um 10:12 Uhr bei Kilometer 142 mit 84 km/h zu kleineren Kilometern, gefragt für 10:57 Uhr', () => {
    const h = 45 / 60
    expect(142 - 84 * h).toBe(79)
    expect(142 + 84 * h).toBe(205)
    expect(-84 * h).toBe(-63)
    expect(10 + 57 / 60).toBeCloseTo(10.95, 9)
    expect(142 - 84 * decimalSlip(45)).toBeCloseTo(104.2, 9)
  })
  it('Mittelwert der Geschwindigkeiten, Pause, Weg und Verschiebung, Rest der Strecke (Zahlen des Katalogs)', () => {
    expect((60 + 120) / 2).toBe(90)
    expect(120 / (60 / 60 + 60 / 120)).toBe(80)
    expect(Math.round((40 / (70 / 60)) * 10) / 10).toBe(34.3)
    expect(24 / 1.5).toBe(16)
    const t2 = 120 / 100 - 50 / 80
    expect(Math.round((70 / t2) * 10) / 10).toBe(121.7)
    expect(Math.round((70 / 1.2) * 10) / 10).toBe(58.3)
    expect(Math.round((120 / t2) * 10) / 10).toBe(208.7)
  })
  it('die Katalogformeln der Bewegungen lassen sich setzen', () => {
    for (const rule of PHYS_ERROR_RULES.filter((r) => r.course === COURSE)) expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
  })
})

describe('Bewegungen: Bild „Bewegung abspielen“ passt zur Aufgabe', () => {
  it.each(LEVELS)('Stufe %i: Stücke schließen aneinander an, Ende und Dauer wie in der Aufgabe, Mittelwert ist die Steigung vom Start zum Ende', (level) => {
    for (const calc of calcs(level, 200)) {
      const fig = calc.task.resultMotion!
      expect(fig, calc.form).toBeDefined()
      const where = `${calc.form}: ${calc.task.note}`
      expect(startOf(fig.pieces)).toBe(0)
      for (let i = 1; i < fig.pieces.length; i++) {
        const a = fig.pieces[i - 1]
        const b = fig.pieces[i]
        expect(near(a.t1, b.t0, 1e-9), where).toBe(true)
        expect(Math.abs(a.x0 + a.v0 * (a.t1 - a.t0) - b.x0), where).toBeLessThan(1e-9 * Math.max(1, Math.abs(b.x0)))
      }
      for (const p of fig.pieces) expect(p.t1).toBeGreaterThan(p.t0)
      const check = recompute(calc)
      const tSi = endOf(fig.pieces) * SI[fig.tUnit]
      const dxSi = displacementOf(fig.pieces) * SI[fig.xUnit]
      // Geschwindigkeit im Bild mal vFactor in der Einheit vUnit
      for (const p of fig.pieces) expect(near(p.v0 * fig.vFactor * SI[fig.vUnit], (p.v0 * SI[fig.xUnit]) / SI[fig.tUnit], 1e-9), where).toBe(true)
      const [kind] = calc.form.split(':')
      if (kind === 'gleichfoermig' && level < 3) {
        expect(fig.pieces).toHaveLength(1)
        expect(near(tSi, check.also!.duration!, 1e-6), `${where}: Dauer`).toBe(true)
      } else if (kind === 'gleichfoermig') {
        expect(near(positionAt(fig.pieces, 0), check.also!.x0!, 1e-9), where).toBe(true)
        expect(near(positionAt(fig.pieces, endOf(fig.pieces)), check.also!.x1!, 1e-6), where).toBe(true)
        expect(near(endOf(fig.pieces), check.also!.duration!, 1e-6), where).toBe(true)
        expect(fig.clock, where).toBe(clocks(calc.task.note!.replace(/Die Achse zeigt[^.]*\./, ''))[0])
        expect(fig.xUnit).toBe('km')
      } else {
        expect(fig.secant).toBe(true)
        if (check.also?.mean !== undefined) {
          // Steigung vom Start zum Ende in der Einheit der Aufgabe
          const unit = unitOfAnswer(calc.task.steps.at(-1)!.numeric!.unit)
          const scale = Math.max(Math.abs(check.also.mean), check.also.tempo ?? 0, 1e-9)
          expect(Math.abs(dxSi / tSi / SI[unit] - check.also.mean), `${where}: mittlere Geschwindigkeit`).toBeLessThanOrEqual(1e-6 * scale)
        }
        if (check.also?.tempo !== undefined) {
          const unit = unitOfAnswer(calc.task.steps.at(-1)!.numeric!.unit)
          expect(near((pathOf(fig.pieces) * SI[fig.xUnit]) / tSi / SI[unit], check.also.tempo, 1e-6), `${where}: mittleres Tempo`).toBe(true)
        }
      }
      expectRenderable(fig.caption, where)
      expect(fig.words, where).not.toMatch(/undefined|NaN|\{,\}/)
      for (const m of fig.marks) expect(m.label, where).not.toMatch(/undefined|NaN|\\|\{/)
    }
  })
})

describe('Bewegungen: freier Modus', () => {
  const engine = physCourseEngine(COURSE)
  it.each(LEVELS)('Stufe %i: jede Rechnung frei; Lösung in jeder passenden Einheit richtig, jeder Fehlerwert ist sein Fehler', (level) => {
    for (let i = 0; i < 150; i++) {
      const ref = { level, seed: GENERATED_MIN + ((77 + i * 104729) % (GENERATED_MAX - GENERATED_MIN)) }
      if (!ofPart(ref)) continue
      expect(engine.hasFreeTask(ref), `${level}-${ref.seed}`).toBe(true)
      const free = engine.prepareFree(ref)
      const answer = free.quantity!.answer
      const where = `${level}-${ref.seed}`
      const units = answer.units ?? []
      if (units.length === 0) expect(judgeQuantity(answer.value, null, answer).kind, where).toBe('correct')
      for (const u of units.filter((x) => x.factor)) expect(judgeQuantity(ratDiv(answer.value, u.factor!), u.id, answer).kind, `${where} in ${u.id}`).toBe('correct')
      for (const u of units.filter((x) => !x.factor)) expect(judgeQuantity(answer.value, u.id, answer).kind, `${where} in ${u.id}`).toBe('unit')
      expect(answer.wrongs.length, where).toBeGreaterThan(0)
      for (const w of answer.wrongs) expect(judgeNumber(w.value, answer), `${where}: ${w.rule}`).toEqual({ kind: 'error', rule: w.rule })
      // die gerundete Lösung (wie in der Auswahl) zählt
      const task = engine.planGuidedTask(ref)
      const content = task.steps.at(-1)!.choices.find((c) => c.correct)!.content
      const m = /(-?[\d{},]+)\\,\\mathrm\{[^}]*\}\$$/.exec(content)!
      const rounded = readNumber(m[1].replace('{,}', ','))!
      expect(judgeNumber(rounded, answer).kind, `${where}: gerundet ${m[1]}`).toBe('correct')
    }
  })
})

describe('Bewegungen: Nummern, Auswahl, Abwechslung', () => {
  const engine = physCourseEngine(COURSE, () => 0.5)

  it('dieselbe Nummer gibt dieselbe Aufgabe; Stufe passt; drei von vier neuen Aufgaben sind Rechnungen', () => {
    for (const level of LEVELS) {
      const ref = { level, seed: GENERATED_MIN + 4711 }
      const text = (x: unknown) => JSON.stringify(x, (_, v: unknown) => (typeof v === 'bigint' ? v.toString() : v))
      expect(text(engine.planGuidedTask(ref))).toBe(text(engine.planGuidedTask(ref)))
      expect(engine.resolve(ref)).toBe(level)
      const random = createRng(`auswahl:${level}`)
      const e = physCourseEngine(COURSE, () => random.next())
      let calcCount = 0
      for (let i = 0; i < 200; i++) {
        const seed = e.nextSeed(level, undefined, new Set(['gleichfoermig']))
        if (seed > QUESTION_NO_MAX && seed < 500000) calcCount++
      }
      expect(calcCount).toBeGreaterThan(110)
    }
  })

  // Kennzahlen wie bei „Einheiten und Messwerte“ (docs/PLAN-M2b.md, für Physik je Baustein und Stufe)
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

  it('Beispiel auf der Seite der Tätigkeit: die Aufgabe mit Frage', () => {
    for (const level of LEVELS) {
      const text = engine.exampleText({ level, seed: GENERATED_MIN + 99 })
      expectRenderable(text, 'Beispiel')
      expect(text.trim().endsWith('?')).toBe(true)
    }
  })
})

describe('Bewegungen: Katalog und Lernkarten', () => {
  it('Katalog: Baustein mit genau den Stufen, in denen es Aufgaben gibt', () => {
    const { course } = courseById(COURSE)!
    for (const part of course.parts!) {
      const levels = LEVELS.filter((level) => physGenerators(COURSE).some((g) => g.part === part.id && (g.weights[level] ?? 0) > 0))
      expect(part.levels, part.id).toEqual(levels)
    }
    expect(course.levels.map((l) => l.level)).toEqual([1, 2, 3])
    for (const l of course.levels) for (const ex of l.examples) expect(latexProblem(ex, { checkUgly: false })).toBeNull()
  })

  it('jede Karte: Beispiele lassen sich bauen und gehören zur Karte', () => {
    const cards = cardsInTopic(COURSE)
    expect(cards.length).toBeGreaterThanOrEqual(3)
    for (const card of cards) {
      expect(card.examples.length, card.id).toBeGreaterThanOrEqual(2)
      for (const e of card.examples) {
        if (!('phys' in e)) throw new Error('Physik-Karte ohne Physik-Beispiel')
        const calc = physCardExample(e.phys.course, e.phys.kind, e.phys.level, e.phys.seed, e.phys.sub)
        expect(calc, `${card.id}: ${e.phys.kind} ${e.phys.sub}`).not.toBeNull()
        // die Situation der Karte (Fahrzeug, Person, Strecke) steckt im Untertyp
        expect(e.phys.sub!.split(':'), card.id).toContain(calc!.substance)
        expect(calc!.task.cards, card.id).toContain(card.id)
        expect(calc!.task.resultMotion, card.id).toBeDefined()
      }
    }
  })

  it('jeder Denkfehler der Fragen steht auf einer Karte der Bewegungen und hat eine Erklärung', () => {
    const topic = physTopic(COURSE)!
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    const used = new Set(topic.bank.questions.flatMap(misconceptionsIn))
    for (const m of topic.misconceptions) {
      expect(used.has(m.id), `${m.id} kommt in keiner Frage vor`).toBe(true)
      expect(onCards.has(m.id), `${m.id} steht auf keiner Karte`).toBe(true)
      expectRenderable(m.why.detailed, m.id)
      expectRenderable(m.why.short, m.id)
      expectRenderable(m.wrongText, m.id)
      expectRenderable(m.name, m.id)
      expect(m.id.startsWith('phys-mis-')).toBe(true)
    }
    for (const id of used) expect(topic.misconceptions.some((m) => m.id === id), id).toBe(true)
  })
})

describe('Bewegungen: Fragensammlung', () => {
  const { bank } = physTopic(COURSE)!
  it('Ids und Nummern eindeutig, Nummer passt zur Stufe, Ids eindeutig über alle Physik-Fragen', () => {
    const ids = bank.questions.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
    const other = physTopic('phys-einheiten')!.bank.questions.map((q) => q.id)
    for (const id of ids) {
      expect(id).toMatch(/^[a-z0-9-]{1,40}$/)
      expect(other).not.toContain(id)
    }
    const nos = bank.questions.map((q) => q.no)
    expect(new Set(nos).size).toBe(nos.length)
    for (const q of bank.questions) expect(Math.floor(q.no / 100) % 10, q.id).toBe(q.level)
    for (const level of LEVELS) expect(bank.questions.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(3)
  })

  it.each(bank.questions.map((q) => [q.id, q] as const))('%s: Antworten, Karten und Texte', (id, q) => {
    expectRenderable(q.prompt, id)
    expectRenderable(q.hint, id)
    expectRenderable(q.explanation.detailed, id)
    expectRenderable(q.explanation.short, id)
    for (const card of q.cards) expect(cardById(card), card).toBeDefined()
    if (q.kind === 'single') {
      expect(q.wrong.length).toBeGreaterThanOrEqual(4)
      for (const o of [q.correct, ...q.wrong]) expectRenderable(o.text, id)
    }
    if (q.kind === 'multi') {
      expect(q.correct.length).toBeGreaterThanOrEqual(2)
      expect(q.wrong.length).toBeGreaterThanOrEqual(3)
      for (const o of [...q.correct, ...q.wrong]) expect(o.text.trim().endsWith('.'), o.text).toBe(true)
    }
    if (q.kind === 'match') {
      expect(q.pairs.length).toBeGreaterThanOrEqual(4)
      expect(q.traps.length).toBeGreaterThanOrEqual(2)
      for (const trap of q.traps) {
        const pair = q.pairs.find((p) => p.id === trap.pair)!
        expect(pair.right).not.toBe(trap.right)
        expect(q.pairs.some((p) => p.right === trap.right)).toBe(true)
      }
    }
    if (q.kind === 'order') {
      expect(q.items.length).toBeGreaterThanOrEqual(4)
      for (const trap of q.traps) if (trap.kind === 'swap') expect(q.items.findIndex((i) => i.id === trap.before)).toBeGreaterThan(q.items.findIndex((i) => i.id === trap.after))
    }
  })

  it('Reihenfolge der Geschwindigkeiten stimmt nachgerechnet; die Zahlen der Fragen stimmen', () => {
    const order = bank.questions.find((q) => q.id === 'ph-b-ordnen-tempo')!
    if (order.kind !== 'order') throw new Error('Ordnen erwartet')
    const values = order.items.map((i) => quantities(i.text)[0].si)
    expect([...values].sort((a, b) => a - b)).toEqual(values)
    // die Tauschfallen tauschen zwei, deren Zahlen andersherum stehen als ihre Werte
    for (const trap of order.traps) {
      if (trap.kind !== 'swap') continue
      const before = quantities(order.items.find((i) => i.id === trap.before)!.text)[0]
      const after = quantities(order.items.find((i) => i.id === trap.after)!.text)[0]
      expect(before.si).toBeGreaterThan(after.si)
      expect(before.value).toBeLessThan(after.value)
    }
    // größte Geschwindigkeit
    const fastest = bank.questions.find((q) => q.id === 'ph-b-schnellste')!
    if (fastest.kind !== 'single') throw new Error('Einfachauswahl erwartet')
    const si = (text: string) => {
      const m = /\$([\d{},]+)\\,\\mathrm\{([a-z/]+)\}\$/.exec(text)!
      const f: Readonly<Record<string, number>> = { 'm/s': 1, 'km/h': 1 / 3.6, 'km/min': 1000 / 60, 'm/min': 1 / 60 }
      return num(m[1]) * f[m[2]]
    }
    for (const w of fastest.wrong) expect(si(w.text)).toBeLessThan(si(fastest.correct.text))
    // Pause: 40 km in 70 min
    expect(Math.round((40 / (70 / 60)) * 10) / 10).toBe(34.3)
    // Hin und zurück: 24 km in 1,5 h
    expect(24 / (12 / 24 + 12 / 12)).toBe(16)
    // Kilometer und Uhrzeiten: −30 km in 0,5 h
    expect(-30 / 0.5).toBe(-60)
  })
})
