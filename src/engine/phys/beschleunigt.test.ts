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
import { PHYS_CALCS, physCourseEngine, physGenerators, physTopic } from './engine.ts'
import { PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { BESCHL_LEVEL_RULES, FAKTOR_LEVEL_RULES } from './generators/beschleunigt.ts'
import { endOf, positionAt, startOf, velocityAt } from './motion.ts'

// M10 Schritt 2a-2: Baustein „Beschleunigen und Bremsen“ der Tätigkeit „Bewegungen“ (Rechenarten „beschleunigt“ und
// „bremsweg-faktor“). Gegenrechnung: Die Angaben werden aus dem Aufgabentext gelesen (Einheiten, „aus dem Stand“, „bis zum
// Stillstand“, Bremsen mit a < 0) und mit eigenen Formeln in SI nachgerechnet, ebenso die Fehler beim Umrechnen, beim
// Vorzeichen, beim Anhalteweg und bei den Faktorfragen. Jede Formel zum Auswählen wird mit dem Formel-Leser der App eingelesen
// und mit den Werten der Aufgabe ausgewertet: die richtige gibt das Ergebnis, keine falsche. Dazu Schritte und Texte, Fehler
// auf Karten, gezielt üben, Bild, frei, Abwechslung, Fragen.

const COURSE = 'phys-bewegung'
const PART = 'beschleunigt'
const LEVELS: readonly Level[] = [1, 2, 3]

type Sym = 'v0' | 'v' | 'a' | 't' | 's'
type Known = Partial<Record<Sym, number>>
const SYMS: readonly Sym[] = ['v0', 'v', 'a', 't', 's']

// Faktoren zur SI-Einheit, unabhängig von units.ts
const SI: Readonly<Record<string, number>> = { 'km/h': 1 / 3.6, 'm/s': 1, 'm/s^2': 1, km: 1000, m: 1, s: 1, kg: 1 }
const num = (text: string) => Number(text.replace(/\{,\}/g, '.'))
const near = (a: number, b: number, rel = 1e-6) => Math.abs(a - b) <= rel * Math.max(Math.abs(a), Math.abs(b), 1e-9)

type Q = { readonly value: number; readonly unit: string; readonly at: number }
// Größen im Text in der Reihenfolge, in der sie stehen
function quantities(text: string): Q[] {
  return [...text.matchAll(/\$(-?[\d{},]+)\\,\\mathrm\{([a-z/^0-9]+)\}\$/g)].map((m) => ({ value: num(m[1]), unit: m[2], at: m.index }))
}
const ofUnit = (qs: readonly Q[], units: readonly string[]) => qs.filter((q) => units.includes(q.unit))

// Die übrigen Größen aus drei bekannten (eigene Formeln, anders zusammengesetzt als im Erzeuger)
function solve(k: Known): Record<Sym, number> {
  const { v0, v, a, t, s } = k
  const u = SYMS.filter((x) => k[x] === undefined).join(',')
  switch (u) {
    case 'v0,v':
      return { v0: (s! - 0.5 * a! * t! ** 2) / t!, v: (s! + 0.5 * a! * t! ** 2) / t!, a: a!, t: t!, s: s! }
    case 'v0,a':
      return { v0: (2 * s!) / t! - v!, v: v!, a: (2 * (v! * t! - s!)) / t! ** 2, t: t!, s: s! }
    case 'v0,t': {
      const x = Math.sqrt(v! ** 2 - 2 * a! * s!)
      return { v0: x, v: v!, a: a!, t: (2 * s!) / (x + v!), s: s! }
    }
    case 'v0,s':
      return { v0: v! - a! * t!, v: v!, a: a!, t: t!, s: v! * t! - 0.5 * a! * t! ** 2 }
    case 'v,a':
      return { v0: v0!, v: (2 * s!) / t! - v0!, a: (2 * (s! - v0! * t!)) / t! ** 2, t: t!, s: s! }
    case 'v,t': {
      const x = Math.sqrt(v0! ** 2 + 2 * a! * s!)
      return { v0: v0!, v: x, a: a!, t: (2 * s!) / (v0! + x), s: s! }
    }
    case 'v,s':
      return { v0: v0!, v: v0! + a! * t!, a: a!, t: t!, s: v0! * t! + 0.5 * a! * t! ** 2 }
    case 'a,t':
      return { v0: v0!, v: v!, a: (v! ** 2 - v0! ** 2) / (2 * s!), t: (2 * s!) / (v0! + v!), s: s! }
    case 'a,s': {
      const x = (v! - v0!) / t!
      return { v0: v0!, v: v!, a: x, t: t!, s: v0! * t! + 0.5 * x * t! ** 2 }
    }
    case 't,s':
      return { v0: v0!, v: v!, a: a!, t: (v! - v0!) / a!, s: (v! ** 2 - v0! ** 2) / (2 * a!) }
    default:
      throw new Error(`Unbekannte Lage ${u}`)
  }
}

// Angaben einer Rechnung aus dem Text: in SI, wie sie dastehen (nicht umgerechnet) und mit km/h mal 3,6 bzw. 1 km = 100 m
type Read = { readonly brake: boolean; readonly si: Known; readonly raw: Known; readonly kmhSlip: Known | null; readonly kmSlip: Known | null; readonly shown: readonly Sym[] }

function readGiven(note: string, level: Level): Read {
  const brake = /bremst/.test(note)
  const qs = quantities(note)
  const si: Known = {}
  const raw: Known = {}
  const unitOf: Partial<Record<Sym, string>> = {}
  const put = (sym: Sym, q: Q, sign = 1) => {
    si[sym] = sign * q.value * SI[q.unit]
    raw[sym] = sign * q.value
    unitOf[sym] = q.unit
  }
  const speeds = ofUnit(qs, ['km/h', 'm/s'])
  if (level === 1) {
    si.v0 = 0
    raw.v0 = 0
    if (speeds[0]) put('v', speeds[0])
  } else {
    if (/aus dem Stand/.test(note)) {
      si.v0 = 0
      raw.v0 = 0
    }
    if (/bis zum Stillstand/.test(note)) {
      si.v = 0
      raw.v = 0
    }
    for (const q of speeds) {
      const before = note.slice(0, q.at)
      if (/von $/.test(before) || /mit $/.test(before)) put('v0', q)
      else if (/auf $/.test(before)) put('v', q)
      else throw new Error(`Geschwindigkeit ohne Rolle: ${note}`)
    }
  }
  for (const q of ofUnit(qs, ['m/s^2'])) put('a', q, brake ? -1 : 1)
  for (const q of ofUnit(qs, ['s'])) put('t', q)
  for (const q of ofUnit(qs, ['m', 'km'])) put('s', q)
  const slip = (unit: string, factor: number): Known | null => {
    const syms = SYMS.filter((x) => unitOf[x] === unit)
    if (syms.length === 0) return null
    const out = { ...si }
    for (const x of syms) out[x] = raw[x]! * factor
    return out
  }
  return { brake, si, raw, kmhSlip: slip('km/h', 3.6), kmSlip: slip('km', 100), shown: SYMS.filter((x) => si[x] !== undefined) }
}

const WANTED_TEX: Readonly<Record<string, Sym>> = { v_0: 'v0', v: 'v', a: 'a', t: 't', s: 's' }

// gesuchte Größe aus der Frage am Ende (Vertiefung)
function askedOf(note: string): Sym {
  const q = note.slice(note.lastIndexOf('.') + 1)
  if (/Wie lange dauert/.test(q)) return 't'
  if (/Welche Strecke|Wie lang ist der Bremsweg/.test(q)) return 's'
  if (/Wie groß ist die Beschleunigung/.test(q)) return 'a'
  if (/Wie schnell war/.test(q)) return 'v0'
  if (/Wie schnell ist/.test(q)) return 'v'
  throw new Error(`Frage nicht erkannt: ${q}`)
}

// zwei gesuchte Größen (Klausurniveau): „Wie groß sind die Beschleunigung $a$ und die Dauer $t$?“
function askedPair(note: string): [Sym, Sym] {
  const m = /Wie groß sind [^$]*\$([a-z_0-9]+)\$ und [^$]*\$([a-z_0-9]+)\$\?$/.exec(note)!
  return [WANTED_TEX[m[1]], WANTED_TEX[m[2]]]
}

// Zahl einer Antwort wie „$t = 4{,}00\,\mathrm{s}$“
function valueOf(content: string): number {
  const m = /= (-?[\d{},]+)(?: \\cdot 10\^\{(-?\d+)\})?(?:\\,\\mathrm\{[^}]*\})?\$$/.exec(content)
  if (!m) throw new Error(`Keine Zahl in ${content}`)
  return num(m[1]) * 10 ** Number(m[2] ?? 0)
}
// angezeigte Werte haben drei gültige Ziffern
const shownClose = (shown: number, exact: number) => Math.abs(shown - exact) <= 0.006 * Math.abs(exact) + 1e-9

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|@|#/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((31 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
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

// Formel aus einer Antwort einlesen und mit Werten auswerten („$t = \frac{2\,s}{v_0 + v}$“)
function formulaValue(content: string, k: Known): { wanted: Sym; value: number } | null {
  const tex = content.replace(/^\$|\$$/g, '')
  if (content.includes('$, ') || !/^[a-z]_?0? =/.test(tex)) return null
  const parsed = parseLatexEquation(tex)
  if (!parsed.ok || !parsed.lhs) throw new Error(`Formel nicht lesbar: ${tex}`)
  const wanted = WANTED_TEX[tex.split(' =')[0]]
  const env: Record<string, number> = {}
  for (const x of SYMS) if (k[x] !== undefined) env[x === 'v0' ? 'v_0' : x] = k[x]!
  let value: number
  try {
    value = evaluate(parsed.rhs, env)
  } catch {
    // eine gesuchte Größe steht rechts (Formel mit einer weiteren Unbekannten): nicht auswertbar
    return null
  }
  return { wanted, value }
}

// Gegenrechnung einer Rechnung „beschleunigt“: Ergebnis (in SI) und Werte typischer Fehler im letzten Schritt
type Check = {
  readonly result: number
  readonly wrong: Readonly<Record<string, number>>
  readonly known: Known
  readonly full: Record<Sym, number>
  readonly brake: boolean
  readonly read?: Read
  readonly first?: { readonly sym: Sym; readonly value: number; readonly wrong: Readonly<Record<string, number>> }
}

function recompute(calc: Calc): Check {
  const note = calc.task.note!
  const [kind, levelText, variant] = calc.form.split(':')
  const level = Number(levelText) as Level
  if (kind === 'bremsweg-faktor') return recomputeFactor(calc)
  if (variant === 'anhalteweg') {
    const qs = quantities(note)
    const V = ofUnit(qs, ['km/h'])[0].value
    const tR = ofUnit(qs, ['s'])[0].value
    const b = ofUnit(qs, ['m/s^2'])[0].value
    const v0 = V / 3.6
    const sR = v0 * tR
    const sB = (v0 * v0) / (2 * b)
    return {
      result: sR + sB,
      wrong: { 'phys-bew-reaktion-vergessen': sB, 'phys-bew-halb-vergessen': sR + (v0 * v0) / b, 'phys-bew-nicht-umgerechnet': V * tR + (V * V) / (2 * b), 'phys-bew-kmh-mal': 3.6 * V * tR + (3.6 * V) ** 2 / (2 * b) },
      known: { v0, a: -b, v: 0 },
      full: { v0, v: 0, a: -b, t: tR + v0 / b, s: sR + sB },
      brake: true,
    }
  }
  if (variant === 'zeit') {
    // Zeit bis zu einem Ort (seit 2a-3): kleinste positive Lösung von s = v₀ t + ½ a t², als 2s / (v₀ + √(v₀² + 2as))
    const qs = quantities(note)
    const speed = ofUnit(qs, ['km/h', 'm/s'])[0]
    const b = ofUnit(qs, ['m/s^2'])[0].value
    const s = ofUnit(qs, ['m'])[0].value
    const brake = /bremst/.test(note)
    const a = brake ? -b : b
    const v0 = speed.value * SI[speed.unit]
    const first = (vv: number, aa: number) => {
      const d = vv * vv + 2 * aa * s
      return d < 0 ? Number.NaN : (2 * s) / (vv + Math.sqrt(d))
    }
    const t = first(v0, a)
    const other = (-v0 - Math.sqrt(v0 * v0 + 2 * a * s)) / a
    const wrong: Record<string, number> = { 'phys-quad-nenner': 2 * t, 'phys-bew-formel-gleichfoermig': s / v0, [brake ? 'phys-bew-zweite-loesung' : 'phys-quad-negative-zeit']: other, 'phys-bew-halb-vergessen': first(v0, 2 * a) }
    if (brake) wrong['phys-bew-bremsen-positiv'] = first(v0, -a)
    if (speed.unit === 'km/h') {
      wrong['phys-bew-nicht-umgerechnet'] = first(speed.value, a)
      wrong['phys-bew-kmh-mal'] = first(speed.value * 3.6, a)
    }
    return { result: t, wrong, known: { v0, a, s }, full: { v0, a, t, v: v0 + a * t, s }, brake }
  }
  const read = readGiven(note, level)
  expect(read.shown.length, `${calc.form}: drei Angaben in ${note}`).toBe(level === 1 ? 3 : 3)
  const full = solve(read.si)
  const withSlip = (k: Known | null, w: Sym) => (k ? solve(k)[w] : undefined)
  const errorsOf = (w: Sym): Record<string, number> => {
    const out: Record<string, number> = {}
    if (level > 1) {
      if (SYMS.some((x) => read.raw[x] !== read.si[x])) out['phys-bew-nicht-umgerechnet'] = solve(read.raw)[w]
      const kmh = withSlip(read.kmhSlip, w)
      if (kmh !== undefined) out['phys-bew-kmh-mal'] = kmh
      const km = withSlip(read.kmSlip, w)
      if (km !== undefined) out['phys-vorsatz-falsch'] = km
      if (read.brake) out['phys-bew-bremsen-positiv'] = read.si.a !== undefined ? solve({ ...read.si, a: -read.si.a })[w] : -full.a
    }
    return out
  }
  if (level < 3) {
    const w = level === 1 ? WANTED_TEX[calc.task.answerLabel!] : askedOf(note)
    expect(WANTED_TEX[calc.task.answerLabel!], calc.form).toBe(w)
    return { result: full[w], wrong: errorsOf(w), known: read.si, full, brake: read.brake, read }
  }
  const [x, y] = askedPair(note)
  return { result: full[y], wrong: {}, known: read.si, full, brake: read.brake, read, first: { sym: x, value: full[x], wrong: errorsOf(x) } }
}

function recomputeFactor(calc: Calc): Check {
  const note = calc.task.note!
  const id = calc.form.split(':')[2]
  const qs = quantities(note)
  const speeds = ofUnit(qs, ['km/h', 'm/s'])
  const times = ofUnit(qs, ['s'])
  const lens = ofUnit(qs, ['m'])
  const ratio = (list: readonly Q[]) => list[1].value / list[0].value
  // „Auf nasser Straße ist die Verzögerung nur $60\,\%$ so groß.“
  const share = /nur \$(\d+)\\,\\%\$ so groß/.exec(note)
  const accels: readonly Q[] = share ? [{ value: 100, unit: '%', at: 0 }, { value: Number(share[1]), unit: '%', at: 0 }] : []
  // Ergebnis: alter Wert mal Faktor; Fehler mit anderen Hochzahlen
  const of = (old: number, parts: readonly (readonly [number, number])[]) => old * parts.reduce((k, [r, e]) => k * r ** e, 1)
  let old: number
  let right: (readonly [number, number])[]
  let wrong: Record<string, (readonly [number, number])[]>
  switch (id) {
    case 'bremsweg-v':
      old = lens[0].value
      right = [[ratio(speeds), 2]]
      wrong = { 'phys-bew-faktor-linear': [[ratio(speeds), 1]], 'phys-bew-faktor-kehrwert': [[ratio(speeds), -2]] }
      break
    case 'bremszeit-v':
      old = times[0].value
      right = [[ratio(speeds), 1]]
      wrong = { 'phys-bew-faktor-quadrat': [[ratio(speeds), 2]], 'phys-bew-faktor-kehrwert': [[ratio(speeds), -1]] }
      break
    case 'bremsweg-a':
      old = lens[0].value
      right = [[ratio(accels), -1]]
      wrong = { 'phys-bew-faktor-kehrwert': [[ratio(accels), 1]], 'phys-bew-faktor-quadrat': [[ratio(accels), -2]] }
      break
    case 'strecke-t':
      old = lens[0].value
      right = [[ratio(times), 2]]
      wrong = { 'phys-bew-faktor-linear': [[ratio(times), 1]], 'phys-bew-faktor-kehrwert': [[ratio(times), -2]] }
      break
    case 'tempo-s':
      old = speeds[0].value
      right = [[ratio(lens), 0.5]]
      wrong = { 'phys-bew-faktor-linear': [[ratio(lens), 1]], 'phys-bew-faktor-quadrat': [[ratio(lens), 2]] }
      break
    case 'bremsweg-va':
      old = lens[0].value
      right = [
        [ratio(speeds), 2],
        [ratio(accels), -1],
      ]
      wrong = {
        'phys-bew-faktor-linear': [
          [ratio(speeds), 1],
          [ratio(accels), -1],
        ],
        'phys-bew-faktor-kehrwert': [
          [ratio(speeds), 2],
          [ratio(accels), 1],
        ],
        'phys-bew-faktor-quadrat': [
          [ratio(speeds), 2],
          [ratio(accels), -2],
        ],
      }
      break
    default:
      old = times[0].value
      right = [
        [ratio(speeds), 1],
        [ratio(accels), -1],
      ]
      wrong = {
        'phys-bew-faktor-quadrat': [
          [ratio(speeds), 2],
          [ratio(accels), -1],
        ],
        'phys-bew-faktor-kehrwert': [
          [ratio(speeds), 1],
          [ratio(accels), 1],
        ],
      }
  }
  return {
    result: of(old, right),
    wrong: Object.fromEntries(Object.entries(wrong).map(([rule, parts]) => [rule, of(old, parts)])),
    known: {},
    full: { v0: 0, v: 0, a: 0, t: 0, s: 0 },
    brake: id.startsWith('brems'),
  }
}

describe('Beschleunigen und Bremsen: Gegenrechnung', () => {
  it.each(LEVELS)('Stufe %i: Ergebnis gleich der Gegenrechnung aus dem Aufgabentext, Fehlerwerte gleich dem Wert ihres Fehlers', (level) => {
    let checkedWrong = 0
    for (const calc of calcs(level, 300)) {
      const check = recompute(calc)
      const step = calc.task.steps.at(-1)!
      const answer = step.numeric!
      const where = `${calc.form} ${calc.substance}: ${calc.task.note}`
      expect(near(ratToNumber(answer.value), check.result, 1e-6), `${where}: ${ratToNumber(answer.value)} statt ${check.result}`).toBe(true)
      // beim Bremsen zeigt a gegen die Bewegung, sonst in Bewegungsrichtung
      if (!calc.form.startsWith('bremsweg-faktor')) expect(check.full.a < 0, where).toBe(check.brake)
      for (const w of answer.wrongs) {
        const expected = check.wrong[w.rule]
        if (expected === undefined) continue
        checkedWrong++
        expect(near(ratToNumber(w.value), expected, 1e-6), `${where}: ${w.rule} ${ratToNumber(w.value)} statt ${expected}`).toBe(true)
      }
      // Klausurniveau mit zwei Größen: die erste und ihre Fehler beim Umrechnen und beim Vorzeichen
      if (check.first) {
        const first = calc.task.steps.find((s) => s.id === 'einsetzen-1')!
        for (const c of first.choices) {
          const value = valueOf(c.content)
          const target = c.correct ? check.first.value : check.first.wrong[c.errorRuleId!]
          if (target === undefined) continue
          checkedWrong++
          expect(shownClose(value, target), `${where} erste Größe ${c.errorRuleId ?? 'richtig'}: ${value} statt ${target}`).toBe(true)
        }
        expect(first.choices.some((c) => c.correct), where).toBe(true)
      }
    }
    expect(checkedWrong).toBeGreaterThan(level === 1 ? -1 : 150)
  })

  it.each(LEVELS)('Stufe %i: jede Formel zum Auswählen mit dem Formel-Leser ausgewertet: die richtige gibt das Ergebnis, keine falsche', (level) => {
    let checked = 0
    for (const calc of calcs(level, 250)) {
      if (calc.form.startsWith('bremsweg-faktor') || calc.form.includes('anhalteweg') || calc.form.includes(':zeit:')) continue
      const check = recompute(calc)
      const where = `${calc.form}: ${calc.task.note}`
      for (const step of calc.task.steps) {
        // aufgelöste Formeln: Grundlagen schon beim Wählen, sonst beim Umstellen und für die zweite Größe (die Grundformeln
        // beim Wählen prüft der nächste Test)
        if (!(level === 1 ? ['formel'] : ['umstellen', 'formel-2']).includes(step.id)) continue
        // in „formel-2“ ist auch die erste gesuchte Größe bekannt
        const known: Known = step.id === 'formel-2' && check.first ? { ...check.known, [check.first.sym]: check.first.value } : check.known
        for (const c of step.choices) {
          const f = formulaValue(c.content, known)
          expect(f, `${where}: ${c.content}`).not.toBeNull()
          if (!f) continue
          checked++
          if (c.correct) expect(near(f.value, check.full[f.wanted], 1e-6), `${where}: ${c.content} gibt ${f.value} statt ${check.full[f.wanted]}`).toBe(true)
          else expect(Number.isFinite(f.value) && near(f.value, check.full[f.wanted], 0.01), `${where}: ${c.content} ist gleichwertig`).toBe(false)
        }
      }
    }
    expect(checked).toBeGreaterThan(200)
  })

  it.each(LEVELS)('Stufe %i: falsche Zahlen beim Einsetzen sind der Wert ihrer falschen Formel oder ihres früheren Fehlers', (level) => {
    let checked = 0
    const addTo = (map: Map<string, number[]>, rule: string, value: number) => {
      if (!Number.isFinite(value)) return
      if (!map.has(rule)) map.set(rule, [])
      map.get(rule)!.push(value)
    }
    for (const calc of calcs(level, 250)) {
      if (calc.form.startsWith('bremsweg-faktor') || calc.form.includes('anhalteweg') || calc.form.includes(':zeit:')) continue
      const check = recompute(calc)
      const steps = calc.task.steps
      const where = `${calc.form}: ${calc.task.note}`
      // Werte, die eine falsche Antwort haben darf: Fehler beim Umrechnen und beim Vorzeichen, falsch umgestellte Formel
      const cand = new Map<string, number[]>()
      for (const [rule, value] of Object.entries(level === 3 ? check.first!.wrong : check.wrong)) addTo(cand, rule, value)
      const formulas = steps.find((s) => s.id === (level === 1 ? 'formel' : 'umstellen'))
      if (formulas) for (const c of formulas.choices) if (!c.correct) addTo(cand, c.errorRuleId!, formulaValue(c.content, check.known)!.value)
      const insert = steps.find((s) => s.id === (level === 3 ? 'einsetzen-1' : 'einsetzen'))!
      for (const c of insert.choices) {
        const list = cand.get(c.errorRuleId ?? '')
        if (c.correct || !list) continue
        checked++
        expect(list.some((v) => shownClose(valueOf(c.content), v)), `${where}: ${c.errorRuleId} ${c.content} statt ${list.join(' oder ')}`).toBe(true)
      }
      if (level < 3) continue
      // zweite Größe: falsche zweite Formel mit richtiger erster Größe, oder ein Fehler der ersten Größe weitergerechnet
      const x = check.first!.sym
      const read = check.read!
      const second = steps.find((s) => s.id === 'formel-2')!
      const right = second.choices.find((c) => c.correct)!.content
      const candY = new Map<string, number[]>()
      for (const c of second.choices) if (!c.correct) addTo(candY, c.errorRuleId!, formulaValue(c.content, { ...check.known, [x]: check.first!.value })!.value)
      const knownOf = (rule: string): Known =>
        rule === 'phys-bew-nicht-umgerechnet' ? read.raw : rule === 'phys-bew-kmh-mal' ? read.kmhSlip! : rule === 'phys-vorsatz-falsch' ? read.kmSlip! : rule === 'phys-bew-bremsen-positiv' && read.si.a !== undefined ? { ...read.si, a: -read.si.a } : read.si
      for (const [rule, values] of cand) for (const xv of values) addTo(candY, rule, formulaValue(right, { ...knownOf(rule), [x]: xv })!.value)
      // Fehler der ersten Größe aus schon aufgelösten Formeln: mit der angezeigten (gerundeten) Zahl weitergerechnet, darum 3 %
      const loose = new Map<string, number[]>()
      for (const c of insert.choices) if (!c.correct) addTo(loose, c.errorRuleId!, formulaValue(right, { ...knownOf(c.errorRuleId!), [x]: valueOf(c.content) })!.value)
      for (const c of steps.at(-1)!.choices) {
        const list = candY.get(c.errorRuleId ?? '')
        const rough = loose.get(c.errorRuleId ?? '')
        if (c.correct || (!list && !rough)) continue
        checked++
        const value = valueOf(c.content)
        const ok = (list ?? []).some((v) => shownClose(value, v)) || (rough ?? []).some((v) => Math.abs(value - v) <= 0.03 * Math.abs(v))
        expect(ok, `${where}: zweite Größe ${c.errorRuleId} ${c.content} statt ${[...(list ?? []), ...(rough ?? [])].join(' oder ')}`).toBe(true)
      }
    }
    expect(checked).toBeGreaterThan(200)
  })

  it('Formel wählen: Die richtige Grundformel enthält alle Angaben und das Gesuchte, aber nicht die fünfte Größe', () => {
    const symsIn = (tex: string) => new Set(SYMS.filter((x) => new RegExp(x === 'v0' ? 'v_0' : x === 'v' ? 'v(?!_)' : `(?<![a-z\\\\])${x}(?![a-z])`).test(tex.replace(/\\frac|\\cdot|\\,/g, ' '))))
    let checked = 0
    for (const level of [2, 3] as const) {
      for (const calc of calcs(level, 200)) {
        const step = calc.form.includes(':zeit:') ? undefined : calc.task.steps.find((s) => s.id === 'formel')
        if (!step) continue
        const right = step.choices.find((c) => c.correct)!.content.slice(1, -1)
        const read = readGiven(calc.task.note!, level)
        const wanted = level === 2 ? askedOf(calc.task.note!) : askedPair(calc.task.note!)[0]
        const inFormula = symsIn(right)
        for (const x of read.shown) expect(inFormula.has(x), `${calc.form}: ${x} fehlt in ${right}`).toBe(true)
        expect(inFormula.has(wanted), `${calc.form}: ${right}`).toBe(true)
        expect(inFormula.size, `${calc.form}: ${right}`).toBe(4)
        // jede falsche Grundformel enthält die fünfte Größe
        const fifth = SYMS.find((x) => !read.shown.includes(x) && x !== wanted)!
        for (const c of step.choices.filter((x) => x.errorRuleId === 'phys-bew-formel-unbekannte')) expect(symsIn(c.content).has(fifth), `${calc.form}: ${c.content}`).toBe(true)
        checked++
      }
    }
    expect(checked).toBeGreaterThan(150)
  })
})

describe('Beschleunigen und Bremsen: Schritte und Fehler', () => {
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
      // „aus dem Stand“ und „bis zum Stillstand“ fragt der erste Schritt ab, wenn es im Text steht (ab Vertiefung)
      if (level > 1 && !calc.form.includes('anhalteweg') && !calc.form.startsWith('bremsweg-faktor')) {
        const stand = /aus dem Stand|bis zum Stillstand/.test(t.note!)
        expect(t.steps[0].id === 'gegeben', `${calc.form}: ${t.note}`).toBe(stand)
        expect(t.steps.some((s) => s.id === 'achse'), calc.form).toBe(/bremst/.test(t.note!))
      }
    }
  })

  // seit 2a-3: Folgefehler im zweiten Teil nur aus Fehlern, die im ersten Teil als Antwort standen, oder aus Formeln zur Wahl
  it('Klausurniveau, zwei Größen: jeder Fehler im zweiten Teil stand oben als Antwort oder als Formel zur Wahl', () => {
    let checked = 0
    for (const calc of calcs(3, 300)) {
      if (!calc.form.includes(':zwei:')) continue
      const shownRules = new Set(calc.task.steps.filter((s) => s.id === 'einsetzen-1' || s.id === 'formel-2').flatMap((s) => s.choices.map((c) => c.errorRuleId)))
      for (const c of calc.task.steps.at(-1)!.choices) {
        if (c.correct) continue
        checked++
        expect(shownRules.has(c.errorRuleId), `${calc.form}: ${c.errorRuleId} ${c.content}`).toBe(true)
      }
    }
    expect(checked).toBeGreaterThan(100)
  })

  it('jede Fehlerregel des Bausteins kommt vor und steht auf einer Lernkarte der Bewegungen; Name, Formel und Text lassen sich setzen', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const calc of calcs(level, 500)) for (const step of calc.task.steps) for (const c of step.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
    const errors = new Set(physGenerators(COURSE).filter((g) => g.part === PART).flatMap((g) => g.errors))
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const id of errors) expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
    for (const id of seen) {
      expect(errors.has(id), `${id} fehlt in der Liste der Rechenart`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte der Bewegungen`).toBe(true)
    }
    // die Regeln dieses Bausteins: nicht aus „Gleichförmige Bewegung“, nicht die des Falls (Schritt 2a-3, fall.test.ts) und nicht die
    // von „Einholen und Treffen“ (Schritt 2b-1, einholen.test.ts), „Bewegung in Abschnitten“ (Schritt 2b-2, abschnitte.test.ts) und
    // „Bewegungsfunktionen“ (Schritt 2b-3, funktionen.test.ts)
    const old = new Set(physGenerators(COURSE).filter((g) => g.part === 'gleichfoermig').flatMap((g) => g.errors))
    const fresh = PHYS_ERROR_RULES.filter((r) => r.course === COURSE && !old.has(r.id) && !/^phys-(fall|quad|ein|abs|fkt)-/.test(r.id))
    expect(fresh.length).toBeGreaterThanOrEqual(18)
    for (const rule of fresh) {
      expect(errors.has(rule.id), rule.id).toBe(true)
      expect(findError(rule.id)?.name).toBe(rule.name)
      expectRenderable(rule.name, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
      expectRenderable(rule.why.detailed, rule.id)
      expectRenderable(rule.why.short, rule.id)
    }
  })

  it('gezielt üben: jeder Fehler des Bausteins findet eine Aufgabe, in der er unter den Antworten steht', () => {
    const rules = [...new Set([...Object.values(BESCHL_LEVEL_RULES).flat(), ...Object.values(FAKTOR_LEVEL_RULES).flat()])]
    for (const rule of rules) {
      const ref = findPhysTaskWithError(COURSE, rule, [2, 3, 1], createRng(`fokus:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(calc.task.steps.some((s) => s.choices.some((c) => c.errorRuleId === rule)), rule).toBe(true)
    }
  })

  it('mit einem Fehler im Fokus steht er sicher unter den Antworten, wo er in der Stufe vorkommt', () => {
    for (const level of LEVELS) {
      for (const rule of [...new Set([...BESCHL_LEVEL_RULES[level], ...FAKTOR_LEVEL_RULES[level]])]) {
        let found = 0
        for (const calc of calcs(level, 30, rule)) if (calc.task.steps.some((s) => s.choices.some((c) => c.errorRuleId === rule))) found++
        expect(found, `${level} ${rule}`).toBeGreaterThan(0)
      }
    }
  })

  it('ohne Fokus gibt jede Nummer eine Aufgabe (keine Situation, deren Zahlen nie passen)', () => {
    for (const level of LEVELS) {
      let built = 0
      for (let i = 0; i < 4400; i++) {
        const ref = refAt(level, i)
        if (!ofPart(ref)) continue
        expect(PHYS_CALCS.generatedCalc(COURSE, ref), `${level}-${ref.seed}`).not.toBeNull()
        built++
      }
      expect(built).toBeGreaterThan(700)
    }
  })
})

// Katalogbeispiele (docs/PLAN-M10.md, „Katalog der typischen Fehler“, seit Schritt 2a-2)
describe('Beschleunigen und Bremsen: Katalogbeispiele', () => {
  it('aus dem Stand mit 2,5 m/s² für 8 s: ½ vergessen 160 statt 80 m, Quadrat vergessen 10 m; Wurzel vergessen 400 statt 20 m/s', () => {
    expect(0.5 * 2.5 * 8 ** 2).toBe(80)
    expect(2.5 * 8 ** 2).toBe(160)
    expect(0.5 * 2.5 * 8).toBe(10)
    expect(2 * 2.5 * 80).toBe(400)
    expect(Math.sqrt(400)).toBe(20)
  })
  it('Formeln verwechselt, gleichförmig gerechnet: v = ½ a t² gibt 80 statt 20 m/s, s = v · t gibt 160 statt 80 m', () => {
    expect(0.5 * 2.5 * 64).toBe(80)
    expect(2.5 * 8).toBe(20)
    expect(20 * 8).toBe(160)
    expect(((0 + 20) / 2) * 8).toBe(80)
  })
  it('von 20 auf 30 m/s auf 125 m: ohne v₀ 3,6 statt 2,0 m/s², Quadrat der Differenz 0,4 m/s², vertauscht −2,0 m/s²', () => {
    expect((30 ** 2 - 20 ** 2) / (2 * 125)).toBe(2)
    expect(30 ** 2 / (2 * 125)).toBe(3.6)
    expect((30 - 20) ** 2 / (2 * 125)).toBe(0.4)
    expect((20 ** 2 - 30 ** 2) / (2 * 125)).toBe(-2)
  })
  it('Wurzel gliedweise: v₀ = 20 m/s, a = 2,0 m/s², s = 125 m gibt 42,4 statt 30 m/s; Vorzeichen beim Umstellen: v₀ = v + a t', () => {
    expect(Math.sqrt(20 ** 2 + 2 * 2 * 125)).toBe(30)
    expect(Math.round((20 + Math.sqrt(2 * 2 * 125)) * 10) / 10).toBe(42.4)
    expect(30 - 2 * 5).toBe(20)
    expect(30 + 2 * 5).toBe(40)
  })
  it('Bremsen von 72 km/h mit 6,5 m/s²: Bremsweg 30,8 m, mit a > 0 −30,8 m; Bremszeit 3,08 s, mit a > 0 −3,08 s', () => {
    const v0 = 72 / 3.6
    expect(Math.round(((0 - v0 ** 2) / (2 * -6.5)) * 10) / 10).toBe(30.8)
    expect(Math.round(((0 - v0 ** 2) / (2 * 6.5)) * 10) / 10).toBe(-30.8)
    expect(Math.round(((0 - v0) / -6.5) * 100) / 100).toBe(3.08)
  })
  it('Anhalteweg bei 90 km/h, 1,0 s Reaktionszeit, 6,5 m/s²: 25 m + 48,1 m = 73,1 m; ohne Reaktionsweg 48,1 m', () => {
    const v0 = 90 / 3.6
    expect(v0 * 1).toBe(25)
    expect(Math.round((v0 ** 2 / (2 * 6.5)) * 10) / 10).toBe(48.1)
    expect(Math.round((25 + v0 ** 2 / 13) * 10) / 10).toBe(73.1)
  })
  it('Faktorfragen: 50 → 100 km/h bei 14 m: linear 28 statt 56 m; Bremszeit 2,0 s: quadriert 8,0 statt 4,0 s; doppelte Verzögerung falsch herum 28 statt 7 m', () => {
    expect(14 * 2 ** 2).toBe(56)
    expect(14 * 2).toBe(28)
    expect(2 * 2).toBe(4)
    expect(2 * 2 ** 2).toBe(8)
    expect(14 / 2).toBe(7)
  })
})

describe('Beschleunigen und Bremsen: Bild „Bewegung abspielen“ passt zur Aufgabe', () => {
  it.each(LEVELS)('Stufe %i: Stücke schließen an, Pfeil für a, Ende wie in der Aufgabe, Bremsen gegen die Bewegung', (level) => {
    for (const calc of calcs(level, 200)) {
      const fig = calc.task.resultMotion!
      const where = `${calc.form}: ${calc.task.note}`
      expect(fig, where).toBeDefined()
      expect(fig.aUnit, where).toBe('m/s^2')
      expect(startOf(fig.pieces)).toBe(0)
      for (let i = 1; i < fig.pieces.length; i++) {
        const a = fig.pieces[i - 1]
        const b = fig.pieces[i]
        expect(near(a.t1, b.t0, 1e-9), where).toBe(true)
        expect(Math.abs(a.x0 + a.v0 * (a.t1 - a.t0) + 0.5 * a.a * (a.t1 - a.t0) ** 2 - b.x0), where).toBeLessThan(1e-6 * Math.max(1, Math.abs(b.x0)))
      }
      // Geschwindigkeit im Bild in der Einheit der Aufgabe
      expect(fig.vFactor * SI[fig.vUnit], where).toBeCloseTo(1, 9)
      const end = endOf(fig.pieces)
      if (calc.form.startsWith('bremsweg-faktor')) {
        // die neue Situation: bremsen bis zum Stillstand oder anfahren aus dem Stand
        if (calc.form.includes(':brems')) expect(Math.abs(velocityAt(fig.pieces, end)), where).toBeLessThan(1e-9)
        else expect(fig.pieces[0].v0, where).toBe(0)
        continue
      }
      const check = recompute(calc)
      expect(near(end, check.full.t, 1e-6), `${where}: Dauer ${end} statt ${check.full.t}`).toBe(true)
      expect(near(positionAt(fig.pieces, end), check.full.s, 1e-6), `${where}: Strecke`).toBe(true)
      expect(Math.abs(velocityAt(fig.pieces, end) - check.full.v), `${where}: Endgeschwindigkeit`).toBeLessThan(1e-6 * Math.max(1, check.full.v0))
      const last = fig.pieces.at(-1)!
      expect(last.a < 0, where).toBe(check.brake)
      if (calc.form.includes('anhalteweg')) {
        expect(fig.pieces).toHaveLength(2)
        expect(fig.pieces[0].a).toBe(0)
      }
      expectRenderable(fig.caption, where)
      expect(fig.words, where).not.toMatch(/undefined|NaN|\{,\}/)
      for (const m of fig.marks) expect(m.label, where).not.toMatch(/undefined|NaN|\\|\{/)
    }
  })
})

describe('Beschleunigen und Bremsen: freier Modus', () => {
  const engine = physCourseEngine(COURSE)
  it.each(LEVELS)('Stufe %i: jede Rechnung frei; Lösung in jeder passenden Einheit richtig, jeder Fehlerwert ist sein Fehler, gerundet richtig', (level) => {
    let seen = 0
    // seit Schritt 2b-1 teilen sich mehr Bausteine die Nummern: mehr Nummern ansehen
    for (let i = 0; i < 600; i++) {
      const ref = { level, seed: GENERATED_MIN + ((77 + i * 104729) % (GENERATED_MAX - GENERATED_MIN)) }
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
    expect(seen).toBeGreaterThan(100)
  })
})

describe('Beschleunigen und Bremsen: Abwechslung, Katalog, Karten, Fragen', () => {
  // Kennzahlen wie bei „Gleichförmige Bewegung“ (docs/PLAN-M2b.md, für Physik je Baustein und Stufe)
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
    const part = course.parts!.find((p) => p.id === PART)!
    expect(part.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-beschleunigt')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS) {
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set([PART]))
        // Rechnungen der Auswahl gehören zum Baustein (Wissensfragen haben Nummern außerhalb der Rechnungen)
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe(PART)
      }
    }
  })

  it('Karten des Bausteins: Beispiele lassen sich bauen, gehören zur Karte und zeigen das Bild', () => {
    for (const id of ['phys-beschleunigt', 'phys-bremsen', 'phys-bremsweg-faktor']) {
      const card = cardById(id)!
      expect(card.topic).toBe(COURSE)
      expectRenderable(card.memo, id)
      for (const f of card.formulas) expect(latexProblem(f, { checkUgly: false }), `${id}: ${f}`).toBeNull()
    }
  })

  it('Fragen des Bausteins: Nummern ab 21 je Stufe, Zahlen nachgerechnet', () => {
    const { bank } = physTopic(COURSE)!
    const own = bank.questions.filter((q) => q.part === PART)
    expect(own.length).toBeGreaterThanOrEqual(10)
    for (const q of own) expect(q.no % 100, q.id).toBeGreaterThanOrEqual(21)
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(3)
    // 0 auf 100 km/h in 10 s
    expect(Math.round((100 / 3.6 / 10) * 100) / 100).toBe(2.78)
    expect(Math.round((100 / 3.6 / 2 / 10) * 100) / 100).toBe(1.39)
    // Anhalteweg bei doppelter Geschwindigkeit: je 14 m bei 50 km/h
    expect(2 * 14 + 4 * 14).toBe(84)
    // Bremswege nach v₀²/(2|a|), in der Reihenfolge der Frage
    const order = bank.questions.find((q) => q.id === 'ph-b-ordnen-bremsweg')!
    if (order.kind !== 'order') throw new Error('Ordnen erwartet')
    const way = (text: string) => {
      const [v, a] = quantities(text)
      return (v.value / 3.6) ** 2 / (2 * a.value)
    }
    const ways = order.items.map((i) => way(i.text))
    expect([...ways].sort((a, b) => a - b)).toEqual(ways)
    // Fallen: nur nach v/|a| (linear) bzw. nur nach v geordnet stünden sie andersherum
    for (const trap of order.traps) {
      if (trap.kind !== 'swap') continue
      const before = quantities(order.items.find((i) => i.id === trap.before)!.text)
      const after = quantities(order.items.find((i) => i.id === trap.after)!.text)
      const key = trap.misconception === 'phys-mis-bremsweg-linear' ? (q: Q[]) => q[0].value / q[1].value : (q: Q[]) => q[0].value
      expect(key(before), trap.before).toBeLessThan(key(after))
    }
  })
})
