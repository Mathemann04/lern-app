import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
import type { GraphFigure } from '../analysis/graph.ts'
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
import { diagramAt } from './diagram.ts'
import { PHYS_CALCS, physCardExample, physCourseEngine, physTopic } from './engine.ts'
import { PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { DIAGRAMME_GENERATORS, DIAGRAMME_PART, FL_LEVEL_RULES, ST_LEVEL_RULES } from './generators/diagramme.ts'
import { SEKANTE_CARDS } from './generators/sekante.ts'

// M10 Schritt 4a-1: Tätigkeit „Diagramme“, Baustein „Steigung und Fläche“. Gegenprobe: Die Strecken des Diagramms werden aus dem Bild
// der Aufgabe gelesen (Linien in Blau, Einheiten aus den Namen der Achsen), die Angaben aus dem Text; daraus rechnet der Test mit
// eigenen Formeln das Ergebnis und jeden falschen Wert des letzten Schritts nach (Katalog der Fehler). Dazu das Bild „Diagramm zum
// Verschieben“ (gefüllte Fläche = Anzeige, Steigungsdreieck = Steigung, in der Aufgabe nichts verraten), Texte, Fehler auf Karten,
// gezielt üben, frei, Abwechslung und Fragen. Seit der unabhängigen Prüfung auch die Zwischenschritte: richtige Zahlen nachgerechnet,
// keine falsche Auswahl (Steigungsdreieck, Teilflächen, Ansatz) gleichwertig zur richtigen.

const T = String.raw
const COURSE = 'phys-diagramme'
const LEVELS: readonly Level[] = [1, 2, 3]
const KINDS = DIAGRAMME_GENERATORS.map((g) => g.kind)
const LEVEL_RULES: Readonly<Record<string, Readonly<Record<Level, readonly string[]>>>> = { steigung: ST_LEVEL_RULES, flaeche: FL_LEVEL_RULES }
const OWN = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-dia-'))
const ERRORS = [...new Set(DIAGRAMME_GENERATORS.flatMap((g) => g.errors))]
const P = 'phys-dia-'

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\^circ\^|\$\{/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((613 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
const kindOf = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.kind

function calcs(level: Level, count: number, kind: string, focus?: string): Calc[] {
  const out: Calc[] = []
  for (let i = 0; out.length < count && i < count * 40; i++) {
    const ref = refAt(level, i)
    if (kindOf(ref) !== kind) continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref, focus)!)
  }
  return out
}
const all = (level: Level, count: number) => KINDS.flatMap((k) => calcs(level, count, k))
const ruleIdsOf = (steps: readonly GuidedStep[]) => [...new Set(steps.flatMap((s) => s.choices.flatMap((c) => (c.errorRuleId ? [c.errorRuleId] : []))))]
const variantOf = (calc: Calc) => calc.form.split(':')[2]

// ---------------------------------------------------------------- Diagramm und Angaben aus Bild und Text

const SI: Readonly<Record<string, number>> = { s: 1, min: 60, h: 3600, m: 1, km: 1000, 'm/s': 1, 'km/h': 1 / 3.6, 'm/s^2': 1 }
const unitOf = (tex: string) => tex.replace(/\\mathrm\{([^}]*)\}/g, '$1').replace(/[{}\s]/g, '')
const num = (text: string) => Number(text.replace(/\{,\}/g, '.'))

type Seg = { readonly t0: number; readonly t1: number; readonly y0: number; readonly y1: number }
type Read = { readonly segs: readonly Seg[]; readonly tu: string; readonly yu: string; readonly tf: number; readonly yf: number }

// Strecken in Blau (nicht gestrichelt) in den Einheiten der Achsen, dazu die Einheiten aus den Namen der Achsen („v in m/s“)
function readGraph(graph: GraphFigure): Read {
  const segs = graph.lines
    .filter((l) => l.color === 'a' && !l.dashed)
    .map((l) => ({ t0: l.from[0], t1: l.to[0], y0: l.from[1], y1: l.to[1] }))
    .sort((a, b) => a.t0 - b.t0)
  const tu = unitOf(graph.axisNames!.x.split('\\text{ in }')[1])
  const yu = unitOf(graph.axisNames!.y.split('\\text{ in }')[1])
  expect(SI[tu], tu).toBeDefined()
  expect(SI[yu], yu).toBeDefined()
  for (let i = 1; i < segs.length; i++) expect(segs[i].t0, 'Strecken lückenlos').toBeCloseTo(segs[i - 1].t1, 9)
  return { segs, tu, yu, tf: SI[tu], yf: SI[yu] }
}
const inSI = (r: Read): Seg[] => r.segs.map((s) => ({ t0: s.t0 * r.tf, t1: s.t1 * r.tf, y0: s.y0 * r.yf, y1: s.y1 * r.yf }))
const slopeOf = (s: Seg) => (s.y1 - s.y0) / (s.t1 - s.t0)
const valueAt = (s: Seg, t: number) => s.y0 + slopeOf(s) * (t - s.t0)

// Fläche mit Vorzeichen bzw. Betrag (abs) zwischen a und b, je Strecke über Nullstellen hinweg genau
function areaOf(segs: readonly Seg[], a: number, b: number, abs = false): number {
  let sum = 0
  for (const s of segs) {
    const lo = Math.max(a, s.t0)
    const hi = Math.min(b, s.t1)
    if (hi <= lo) continue
    const ya = valueAt(s, lo)
    const yb = valueAt(s, hi)
    if (!abs || ya * yb >= 0) sum += abs ? (Math.abs(ya + yb) / 2) * (hi - lo) : ((ya + yb) / 2) * (hi - lo)
    else {
      const tz = lo + (ya / (ya - yb)) * (hi - lo)
      sum += (Math.abs(ya) / 2) * (tz - lo) + (Math.abs(yb) / 2) * (hi - tz)
    }
  }
  return sum
}

// Angaben im Text wie „$t_1 = 6\,\mathrm{s}$“ (in SI, in der Reihenfolge des Texts)
function givens(text: string): { sym: string; si: number }[] {
  const out: { sym: string; si: number }[] = []
  for (const m of text.matchAll(/\$([^$]+)\$/g)) {
    const g = /^(.+?) = (-?[\d{},]+)\\,(.+)$/.exec(m[1].trim())
    if (!g) continue
    const unit = unitOf(g[3])
    if (SI[unit] === undefined) continue
    out.push({ sym: g[1].replace(/\\mathrm\{([^}]*)\}/g, '$1').replace(/[\\{}\s]/g, ''), si: num(g[2]) * SI[unit] })
  }
  return out
}
const given = (text: string, sym: string) => givens(text).filter((x) => x.sym === sym).map((x) => x.si)

// Zahl und Einheit einer Antwort wie „$v = 400\,\mathrm{km/h}$“ bzw. des Ergebnisses
function amountOf(tex: string): { value: number; unit: string } {
  const right = tex.replace(/^\$|\$$/g, '').split(' = ').at(-1)!.trim()
  const m = /^(-?[\d{},]+)\\,(.+)$/.exec(right)
  expect(m, tex).not.toBeNull()
  return { value: num(m![1]), unit: unitOf(m![2]) }
}

// ---------------------------------------------------------------- eigene Rechnung: Ergebnis in SI

function expectedSI(calc: Calc): number {
  const r = readGraph(calc.task.graph!)
  const segs = inSI(r)
  const note = calc.task.note!
  const first = segs[0]
  const last = segs.at(-1)!
  const end = last.t1
  const ts = given(note, 't')
  switch (variantOf(calc)) {
    case 'xt':
    case 'vt':
      expect(segs.length).toBe(1)
      return slopeOf(first)
    case 'abschnitt':
    case 'abschnitt-vt': {
      expect(ts.length, note).toBe(2)
      const s = segs.find((x) => Math.abs(x.t0 - ts[0]) < 1e-6 && Math.abs(x.t1 - ts[1]) < 1e-6)
      expect(s, `${note}: Abschnitt nicht im Bild`).toBeDefined()
      return slopeOf(s!)
    }
    case 'weiter-x': {
      const [X] = given(note, 'x')
      return last.t1 + (X - last.y1) / slopeOf(last)
    }
    case 'weiter-v':
      return last.t1 - last.y1 / slopeOf(last)
    case 'dreieck':
    case 'gesamt':
      return areaOf(segs, 0, end)
    case 'rechteck': {
      const [a] = given(note, 't_1')
      const [b] = given(note, 't_2')
      return areaOf(segs, a, b)
    }
    case 'at':
      return ts.length === 2 ? areaOf(segs, ts[0], ts[1]) : areaOf(segs, 0, end)
    case 'mittel': {
      const T = ts.at(-1)!
      return areaOf(segs, 0, T) / T
    }
    case 'at-v':
      return given(note, 'v_0')[0] + areaOf(segs, 0, end)
    case 'umkehr': {
      const ask = calc.form.split(':')[3]
      if (ask === 'verschiebung') return areaOf(segs, 0, end)
      if (ask === 'weg') return areaOf(segs, 0, end, true)
      return given(note, 'x_0')[0] + areaOf(segs, 0, end)
    }
    case 'wann': {
      // Zeitpunkt, zu dem die Fläche vom Start an D erreicht; nach dem Diagramm gleichförmig mit dem letzten Wert
      const [D] = given(note, 'D')
      const total = areaOf(segs, 0, end)
      expect(D, note).toBeGreaterThan(total)
      return end + (D - total) / last.y1
    }
  }
  throw new Error(`unbekannte Variante ${calc.form}`)
}

// ---------------------------------------------------------------- eigene Rechnung: falsche Werte des letzten Schritts

// je Fehler die Zahlen, die als falsche Antwort im letzten Schritt stehen dürfen (in der Einheit der Antwort)
function wrongCatalog(calc: Calc, uf: number): Record<string, number[]> {
  const r = readGraph(calc.task.graph!)
  const S = inSI(r)
  const note = calc.task.note!
  const shown = (si: number) => si / uf
  const out: Record<string, number[]> = {}
  const add = (rule: string, ...values: number[]) => (out[P + rule] = [...(out[P + rule] ?? []), ...values])
  const last = r.segs.at(-1)!
  switch (variantOf(calc)) {
    case 'xt':
    case 'vt': {
      // Stufe 1: Achsen in den Einheiten der Antwort
      const s = r.segs[0]
      const dy = s.y1 - s.y0
      const dt = s.t1 - s.t0
      add('kehrwert', dt / dy)
      add('flaeche-statt-steigung', dy * dt)
      add('endwert', s.y1 / s.t1)
      add('wert-statt-steigung', s.y1)
      add('vorzeichen', -dy / dt)
      break
    }
    case 'abschnitt':
    case 'abschnitt-vt': {
      const ts = given(note, 't').map((t) => t / r.tf)
      const s = r.segs.find((x) => Math.abs(x.t0 - ts[0]) < 1e-6 && Math.abs(x.t1 - ts[1]) < 1e-6)!
      const f = r.yf / r.tf / uf
      const dy = s.y1 - s.y0
      const dt = s.t1 - s.t0
      add('kehrwert', (dt / dy) * f)
      add('einheit-achse', dy / dt)
      add('zeitversatz', (dy / s.t1) * f)
      add('endwert', (s.y1 / s.t1) * f)
      add('vorzeichen', -(dy / dt) * f)
      break
    }
    case 'weiter-x': {
      const X = given(note, 'x')[0] / r.yf
      const dx = last.y1 - last.y0
      const dt = last.t1 - last.t0
      const v = dx / dt
      const tf = r.tf / uf
      add('startwert', (X / v) * tf, (last.t1 + X / v) * tf)
      add('zeitversatz', ((X - last.y1) / v) * tf, (last.t1 + (X - last.y1) / (dx / last.t1)) * tf)
      add('endwert', (last.t1 + (X - last.y1) / (last.y1 / last.t1)) * tf)
      add('kehrwert', (last.t1 + (X - last.y1) / (dt / dx)) * tf)
      break
    }
    case 'weiter-v': {
      const L = S.at(-1)!
      const a = slopeOf(L)
      const tE = L.t1
      const vE = L.y1
      add('vorzeichen', shown(tE + vE / a))
      add('zeitversatz', shown(-vE / a), shown(tE + vE / Math.abs((L.y1 - L.y0) / L.t1)))
      add('startwert', shown(tE))
      add('endwert', shown(tE + vE / Math.abs(vE / tE)))
      add('einheit-achse', shown(tE + vE / Math.abs(slopeOf(last))))
      break
    }
    case 'dreieck': {
      const s = S[0]
      const v1 = Math.max(Math.abs(s.y0), Math.abs(s.y1))
      const t1 = s.t1 - s.t0
      add('halb-vergessen', shown(v1 * t1))
      add('steigung-statt-flaeche', shown(v1 / t1))
      break
    }
    case 'rechteck': {
      const [a] = given(note, 't_1')
      const [b] = given(note, 't_2')
      const v = valueAt(S.find((s) => s.t0 <= a + 1e-9 && s.t1 >= b - 1e-9)!, a)
      add('steigung-statt-flaeche', shown(v / (b - a)))
      add('zeitversatz', shown(v * b))
      break
    }
    case 'at': {
      const ts = given(note, 't')
      const [a, b] = ts.length === 2 ? ts : [0, S.at(-1)!.t1]
      const acc = valueAt(S.find((s) => s.t0 <= a + 1e-9 && s.t1 >= b - 1e-9)!, (a + b) / 2)
      const dv = acc * (b - a)
      add('vorzeichen', shown(-dv))
      add('zeitversatz', shown(acc * b))
      add('falsche-groesse', shown(0.5 * acc * (b - a) ** 2))
      add('steigung-statt-flaeche', shown(acc / (b - a)))
      break
    }
    case 'gesamt':
    case 'mittel': {
      // Teilflächen in den Einheiten der Achsen (Zeit in s): richtig, erste Schräge als Rechteck, Zeitpunkte statt Spannen, ein Rechteck
      const segs = r.segs
      const mean = (s: Seg) => (s.y0 + s.y1) / 2
      const ramp = segs.findIndex((s) => s.y0 !== s.y1)
      const right = segs.reduce((sum, s) => sum + mean(s) * (s.t1 - s.t0), 0)
      const halb = segs.reduce((sum, s, i) => sum + (i === ramp ? Math.max(s.y0, s.y1) : mean(s)) * (s.t1 - s.t0), 0)
      const zeit = segs.reduce((sum, s) => sum + mean(s) * s.t1, 0)
      const top = Math.max(...segs.map((s) => Math.max(s.y0, s.y1)))
      const end = segs.at(-1)!.t1
      if (variantOf(calc) === 'gesamt') {
        // Antwort in m: Achsenzahl mal Faktor der Geschwindigkeit
        add('halb-vergessen', halb * r.yf)
        add('zeitversatz', zeit * r.yf)
        add('rechteck-ganz', top * end * r.yf)
        add('einheit-achse', right)
      } else {
        // Antwort in der Einheit der Achse
        add('mittel-arithmetisch', segs.reduce((sum, s) => sum + mean(s), 0) / segs.length)
        add('halb-vergessen', halb / end)
        add('zeitversatz', zeit / end)
        add('rechteck-ganz', top)
        // nicht umgerechnet: hier im Ergebnis, oder schon die Fläche (dann zweimal falsch umgerechnet)
        add('einheit-achse', (right / end) * r.yf, right / end / r.yf)
      }
      break
    }
    case 'at-v': {
      const v0 = given(note, 'v_0')[0]
      const dv = areaOf(S, 0, S.at(-1)!.t1)
      add('startwert', shown(dv))
      add('unter-achse', shown(v0 + areaOf(S, 0, S.at(-1)!.t1, true)))
      add('falsche-groesse', shown(v0 + S.reduce((sum, s) => sum + 0.5 * s.y0 * (s.t1 - s.t0) ** 2, 0)))
      add('zeitversatz', shown(v0 + S.reduce((sum, s) => sum + s.y0 * s.t1, 0)))
      break
    }
    case 'umkehr': {
      const ask = calc.form.split(':')[3]
      const end = S.at(-1)!.t1
      const A1 = (areaOf(S, 0, end, true) + areaOf(S, 0, end)) / 2
      const A2 = (areaOf(S, 0, end) - areaOf(S, 0, end, true)) / 2
      const x0 = ask === 'ort' ? given(note, 'x_0')[0] : 0
      const valueOf = (p: number, q: number) => (ask === 'weg' ? p - q : x0 + p + q)
      // Dreiecke als Rechtecke gezählt: je Teil über bzw. unter der Achse die Dreiecke doppelt
      const doubled = (sign: 1 | -1) =>
        S.reduce((sum, s) => {
          if (s.y0 * s.y1 < 0) {
            // Strecke schneidet die Achse: das Dreieck auf der Seite sign als Rechteck
            const tz = s.t0 + (s.y0 / (s.y0 - s.y1)) * (s.t1 - s.t0)
            const [lo, hi, y] = sign * s.y0 > 0 ? [s.t0, tz, s.y0] : [tz, s.t1, s.y1]
            return sum + y * (hi - lo)
          }
          // ganz auf der anderen Seite oder auf der Achse: nichts
          if (sign * s.y0 <= 0 && sign * s.y1 <= 0) return sum
          // Dreieck (ein Ende auf der Achse) als Rechteck, sonst Trapez bzw. Rechteck wie es ist
          return sum + (s.y0 === 0 || s.y1 === 0 ? sign * Math.max(sign * s.y0, sign * s.y1) : (s.y0 + s.y1) / 2) * (s.t1 - s.t0)
        }, 0)
      const W = Math.abs(Math.min(...S.map((s) => Math.min(s.y0, s.y1))))
      add('unter-achse', valueOf(A1, -A2))
      add('halb-vergessen', valueOf(doubled(1), doubled(-1)))
      add('zeitversatz', valueOf(A1, -0.5 * W * end))
      if (ask === 'verschiebung') add('unter-achse', A1 - A2)
      if (ask === 'weg') add('weg-verrechnet', A1 + A2)
      if (ask === 'ort') add('startwert', A1 + A2)
      for (const k of Object.keys(out)) out[k] = out[k].map(shown)
      break
    }
    case 'wann': {
      const [D] = given(note, 'D')
      const V = S.at(-1)!.y1
      const t1 = S[0].t1
      const dx1 = 0.5 * V * t1
      add('halb-vergessen', shown(t1 + (D - V * t1) / V))
      add('einheit-achse', shown(t1 + (D - 0.5 * r.segs.at(-1)!.y1 * t1) / V))
      add('zeitversatz', shown((D - dx1) / V))
      add('rechteck-ganz', shown(D / V))
      add('startwert', shown(t1 + D / V))
      break
    }
  }
  return out
}

describe('Diagramme: Gegenprobe aus Bild und Text', () => {
  it.each(LEVELS)('Stufe %i: Ergebnis aus dem Diagramm mit eigener Rechnung', (level) => {
    for (const calc of all(level, 150)) {
      const { value, unit } = amountOf(calc.task.resultLatex!)
      expect(SI[unit], `${calc.form}: ${unit}`).toBeDefined()
      const expected = expectedSI(calc)
      expect(Math.abs(value * SI[unit] - expected), `${calc.form}: ${calc.task.resultLatex} statt ${expected}`).toBeLessThanOrEqual(0.006 * Math.abs(expected) + 1e-9)
      // letzter Schritt: richtige Antwort = Ergebnis
      const last = calc.task.steps.at(-1)!
      expect(last.choices.find((c) => c.correct)!.content.replace(/\$/g, ''), calc.form).toBe(calc.task.resultLatex)
    }
  })

  it('falsche Werte im letzten Schritt: endlich, nicht 0, mindestens 6 % neben der Lösung, keine doppelt', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 150)) {
        const last = calc.task.steps.at(-1)!
        const right = amountOf(last.choices.find((c) => c.correct)!.content).value
        const values = last.choices.filter((c) => !c.correct).map((c) => amountOf(c.content).value)
        for (const v of values) {
          expect(Number.isFinite(v) && v !== 0, `${calc.form}: ${v}`).toBe(true)
          expect(Math.abs(v - right), `${calc.form}: ${v} zu nah an ${right}`).toBeGreaterThanOrEqual(0.055 * Math.max(Math.abs(v), Math.abs(right)))
          expect(Math.abs(v / right), `${calc.form}: ${v} abwegig neben ${right}`).toBeLessThanOrEqual(100)
        }
        expect(new Set(values).size, calc.form).toBe(values.length)
      }
  })

  it('Katalogbeispiele: jeder falsche Wert im letzten Schritt hat den Wert seines Fehlers (eigene Formeln)', () => {
    const seen = new Set<string>()
    for (const level of LEVELS)
      for (const calc of all(level, 150)) {
        const last = calc.task.steps.at(-1)!
        const uf = SI[amountOf(calc.task.resultLatex!).unit]
        const catalog = wrongCatalog(calc, uf)
        for (const c of last.choices.filter((x) => !x.correct)) {
          const v = amountOf(c.content).value
          const options = catalog[c.errorRuleId!] ?? []
          const hit = options.some((o) => Math.abs(o - v) <= 0.006 * Math.abs(o) + 1e-9)
          expect(hit, `${calc.form} ${c.errorRuleId}: ${v}, erwartet einer von ${options.map((o) => o.toPrecision(4)).join(', ')}`).toBe(true)
          seen.add(`${variantOf(calc)} ${c.errorRuleId}`)
        }
      }
    expect(seen.size).toBeGreaterThan(30)
  })

  it('Zwischenschritte: abgelesenes Steigungsdreieck bzw. Teilflächen passen zum Diagramm', () => {
    for (const level of [2, 3] as const)
      for (const calc of all(level, 100)) {
        const r = readGraph(calc.task.graph!)
        const step = calc.task.steps[0]
        const right = step.choices.find((c) => c.correct)!.content
        if (step.id === 'dreieck') {
          // „Δx = 20 km, Δt = 2 h“: Änderung und Zeitspanne des gefragten Abschnitts
          const ts = given(calc.task.note!, 't').map((t) => t / r.tf)
          const s = r.segs.find((x) => Math.abs(x.t0 - ts[0]) < 1e-6)!
          const parts = right.replace(/\$/g, '').split(',\\quad ')
          expect(amountOf(parts[0]).value, calc.form).toBeCloseTo(s.y1 - s.y0, 9)
          expect(amountOf(parts[1]).value, calc.form).toBeCloseTo(s.t1 - s.t0, 9)
        }
        if (step.id === 'teilflaechen' && variantOf(calc) === 'umkehr') {
          const S = inSI(r)
          const end = S.at(-1)!.t1
          const parts = right.replace(/\$/g, '').split(',\\quad ')
          expect(amountOf(parts[0]).value, calc.form).toBeCloseTo((areaOf(S, 0, end, true) + areaOf(S, 0, end)) / 2, 9)
          expect(amountOf(parts[1]).value, calc.form).toBeCloseTo((areaOf(S, 0, end) - areaOf(S, 0, end, true)) / 2, 9)
        }
      }
  })

  it('Zwischenschritte: jede Zahl der richtigen Antwort nachgerechnet, falsche Zahlen mindestens 6 % daneben', () => {
    const seen = new Set<string>()
    for (const level of LEVELS)
      for (const calc of all(level, 150)) {
        const S = inSI(readGraph(calc.task.graph!))
        const end = S.at(-1)!.t1
        const own: Readonly<Record<string, () => number>> = {
          'weiter-x geschwindigkeit': () => slopeOf(S.at(-1)!),
          'weiter-v beschleunigung': () => slopeOf(S.at(-1)!),
          'at-v flaeche': () => areaOf(S, 0, end),
          'wann anfahren': () => areaOf(S, 0, S[0].t1),
          'mittel verschiebung': () => areaOf(S, 0, end),
        }
        for (const step of calc.task.steps.slice(0, -1)) {
          const right = amountOrNull(step.choices.find((c) => c.correct)!.content)
          if (!right) continue
          const mine = own[`${variantOf(calc)} ${step.id}`]
          if (mine) {
            const expected = mine()
            expect(Math.abs(right.value * SI[right.unit] - expected), `${calc.form} ${step.id}: ${right.value} statt ${expected}`).toBeLessThanOrEqual(0.006 * Math.abs(expected) + 1e-9)
            seen.add(`${variantOf(calc)} ${step.id}`)
          }
          for (const c of step.choices.filter((x) => !x.correct)) {
            const v = amountOrNull(c.content)!.value
            expect(Math.abs(v - right.value), `${calc.form} ${step.id}: ${v} zu nah an ${right.value}`).toBeGreaterThanOrEqual(0.055 * Math.max(Math.abs(v), Math.abs(right.value)))
          }
        }
      }
    expect([...seen].sort()).toEqual(['at-v flaeche', 'mittel verschiebung', 'wann anfahren', 'weiter-v beschleunigung', 'weiter-x geschwindigkeit'])
  })

  it('keine falsche Auswahl ist gleichwertig: Steigungsdreieck, Teilflächen und Ansatz ergeben mit den wahren Werten etwas anderes', () => {
    const seen = new Set<string>()
    for (const level of [2, 3] as const)
      for (const calc of all(level, 200)) {
        const r = readGraph(calc.task.graph!)
        const S = inSI(r)
        const last = S.at(-1)!
        const variant = variantOf(calc)
        for (const step of calc.task.steps) {
          const texts = step.choices.map((c) => ({ tex: c.content.replace(/^\$|\$$/g, ''), correct: c.correct }))
          // je Antwort eine Zahl: Steigung des Dreiecks, Fläche der Rechnung bzw. Abstand der Gleichung bei der wahren Lösung
          let measure: ((tex: string) => number) | null = null
          let holds = false
          if (step.id === 'dreieck') {
            measure = (tex) => {
              const [dy, dt] = tex.split(',\\quad ').map((p) => amountOf(p).value)
              return dy / dt
            }
          } else if (step.id === 'teilflaechen' && variant !== 'umkehr') {
            measure = (tex) => evalTex(tex.split(' = ')[1], [])
          } else if (step.id === 'ansatz') {
            holds = true
            const t = expectedSI(calc)
            const vars: [string, number][] =
              variant === 'weiter-x'
                ? [['t', t / r.tf]]
                : variant === 'weiter-v'
                  ? [[T`v_\mathrm{E}`, last.y1], [T`t_\mathrm{S}`, t], [T`t_\mathrm{E}`, last.t1], ['a', slopeOf(last)]]
                  : [[T`\Delta x_1`, areaOf(S, 0, S[0].t1)], ['t_1', S[0].t1], ['D', given(calc.task.note!, 'D')[0]], ['v', last.y1], ['t', t]]
            measure = (tex) => {
              const [lhs, rhs] = tex.split(' = ')
              const a = evalTex(lhs, vars)
              const b = evalTex(rhs, vars)
              return Math.abs(a - b) / Math.max(1, Math.abs(a), Math.abs(b))
            }
          }
          if (!measure) continue
          seen.add(`${variant} ${step.id}`)
          const right = measure(texts.find((x) => x.correct)!.tex)
          if (holds) expect(right, `${calc.form}: richtige Gleichung gilt nicht`).toBeLessThan(1e-9)
          for (const w of texts.filter((x) => !x.correct)) {
            const v = measure(w.tex)
            if (holds) expect(v, `${calc.form}: ${w.tex} gilt auch bei der Lösung`).toBeGreaterThan(1e-3)
            else expect(Math.abs(v - right), `${calc.form}: ${w.tex} gibt dasselbe wie ${right}`).toBeGreaterThan(0.01 * Math.abs(right))
          }
        }
      }
    expect([...seen].sort()).toEqual(['abschnitt dreieck', 'abschnitt-vt dreieck', 'gesamt teilflaechen', 'wann ansatz', 'weiter-v ansatz', 'weiter-x ansatz'])
  })
})

// Zahl und Einheit, falls die Antwort so aussieht, sonst null (Paare wie das Steigungsdreieck prüft der nächste Test)
function amountOrNull(tex: string): { value: number; unit: string } | null {
  if (tex.includes('\\quad')) return null
  const right = tex.replace(/^\$|\$$/g, '').split(' = ').at(-1)!.trim()
  const m = /^(-?[\d{},]+)\\,(.+)$/.exec(right)
  return m && SI[unitOf(m[2])] !== undefined ? { value: num(m[1]), unit: unitOf(m[2]) } : null
}

// Rechnung bzw. Seite einer Gleichung dieser Tätigkeit auswerten (Zahlen mit Komma, \cdot, \frac, \, als Malzeichen, Klammern);
// vars in dieser Reihenfolge eingesetzt (lange Namen zuerst)
function evalTex(tex: string, vars: readonly (readonly [string, number])[]): number {
  let s = tex.replace(/\{,\}/g, '.').replace(/\\cdot/g, '*')
  for (const [name, value] of vars) s = s.split(name).join(`(${value})`)
  s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))').replace(/\\,/g, '*').replace(/\s+/g, '').replace(/\)\(/g, ')*(')
  expect(/^[\d.+\-*/()e]+$/.test(s), `${tex} → ${s}`).toBe(true)
  return Function(`return ${s}`)() as number
}

// ---------------------------------------------------------------- Bild „Diagramm zum Verschieben“

const shoelace = (pts: readonly (readonly [number, number])[]) => pts.reduce((s, p, i) => s + (p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1]), 0) / 2

describe('Diagramme: Bild „Diagramm zum Verschieben“', () => {
  it('in der Aufgabe nur das Diagramm: keine Fläche, kein Dreieck, nichts über das Gefragte hinaus', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 80)) {
        const g = calc.task.graph!
        expect(g.areas ?? [], calc.form).toHaveLength(0)
        expect(g.lines.every((l) => l.color === 'a' || (l.color === 'muted' && l.dashed)), calc.form).toBe(true)
        expectRenderable(g.caption, calc.form)
        const v = variantOf(calc)
        if (v === 'weiter-x' || v === 'weiter-v' || v === 'wann') {
          // die Lösung liegt hinter dem Diagramm der Aufgabe, erst das Ergebnis zeigt den Weg dorthin
          const r = readGraph(g)
          const { value, unit } = amountOf(calc.task.resultLatex!)
          expect(value * SI[unit], calc.form).toBeGreaterThan(r.segs.at(-1)!.t1 * r.tf)
          const fig = calc.task.resultDiagram!
          expect(Math.abs(fig.diagram.segments.at(-1)!.t1 * r.tf - value * SI[unit]), calc.form).toBeLessThanOrEqual(0.006 * value * SI[unit])
        }
      }
  })

  it('Ergebnis: Steigungsdreieck = Steigung der Anzeige, gefüllte Fläche = Fläche der Anzeige, Regler in seinem Bereich', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 80)) {
        const fig = calc.task.resultDiagram!
        expectRenderable(fig.caption, calc.form)
        expect(fig.from).toBeLessThan(fig.to)
        expect(fig.at).toBeGreaterThanOrEqual(fig.from)
        expect(fig.at).toBeLessThanOrEqual(fig.to)
        expect(fig.mode, calc.form).toBe(calc.form.startsWith('st:') ? 'slope' : 'area')
        const d = fig.diagram
        for (let i = 0; i <= 20; i++) {
          const t = fig.from + ((fig.to - fig.from) * i) / 20
          const state = diagramAt(fig, t)
          for (const line of state.lines) expect(latexProblem(line, { checkUgly: false }), `${calc.form}: ${line}`).toBeNull()
          expectRenderable(state.words, calc.form)
          const view = state.graph.views[0]
          for (const l of state.graph.lines) for (const [x, y] of [l.from, l.to]) expect(x >= view.x0 && x <= view.x1 && y >= view.y0 && y <= view.y1, `${calc.form}: Punkt außerhalb`).toBe(true)
          if (fig.mode === 'slope') {
            const run = state.graph.lines.find((l) => l.label === '\\Delta t')!
            const rise = state.graph.lines.find((l) => l.label?.startsWith('\\Delta ') && l.label !== '\\Delta t')
            const dy = rise ? rise.to[1] - rise.from[1] : 0
            expect((dy / (run.to[0] - run.from[0])) * d.slopeFactor, `${calc.form} t = ${t}`).toBeCloseTo(state.slope, 9)
            if (rise) expect(rise.from[0], 'senkrecht am Ende des Dreiecks').toBeCloseTo(run.to[0], 12)
          } else {
            // Summe der gefüllten Vielecke (über der Achse blau, darunter rot) = Fläche der Anzeige
            const areas = state.graph.areas ?? []
            const filled = areas.reduce((s, a) => s + Math.abs(shoelace(a.points)) * (a.color === 'r' ? -1 : 1), 0)
            expect(filled * d.areaFactor, `${calc.form} t = ${t}`).toBeCloseTo(state.area, 6)
            for (const a of areas) expect(a.points.every(([, y]) => (a.color === 'r' ? y <= 1e-9 : y >= -1e-9)), calc.form).toBe(true)
          }
        }
        // beim Ergebnis der Aufgabe zeigt die Anzeige, was gefragt war
        const v = variantOf(calc)
        const state = diagramAt(fig, fig.at)
        const answer = amountOf(calc.task.resultLatex!).value
        if (['xt', 'vt', 'abschnitt', 'abschnitt-vt'].includes(v)) expect(state.slope, calc.form).toBeCloseTo(answer, 2)
        if (['dreieck', 'rechteck', 'at', 'gesamt'].includes(v)) expect(Math.abs(state.area - answer), calc.form).toBeLessThanOrEqual(0.006 * Math.abs(answer))
        if (v === 'umkehr' && calc.form.includes(':weg:')) expect(Math.abs(state.path - answer), calc.form).toBeLessThanOrEqual(0.006 * answer)
        if (v === 'at-v' || (v === 'umkehr' && calc.form.includes(':ort:'))) expect(Math.abs(fig.start! + state.area - answer), calc.form).toBeLessThanOrEqual(0.006 * Math.abs(answer))
      }
  })
})

// ---------------------------------------------------------------- Fehler, Karten, gezielt üben

describe('Diagramme: Fehler, Karten, gezielt üben', () => {
  it('jeder Fehler kommt vor, steht auf einer Karte der Tätigkeit und im Katalog der Tätigkeit', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const kind of KINDS) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const r of seen) expect(ERRORS, `${r} fehlt in errors`).toContain(r)
    for (const id of ERRORS) {
      expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte`).toBe(true)
      expect(findError(id), id).toBeDefined()
      expect(id.startsWith(P), `${id} gehört nicht zu „Diagramme“`).toBe(true)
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

  it('Texte: Aufgabe endet mit einer Frage, Schritte, Antworten und Erklärungen lesbar, Formeln immer gesetzt', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 100, kind)) {
          const task = calc.task
          expectRenderable(task.note!, calc.form)
          expect(task.note!.trim().endsWith('?'), calc.form).toBe(true)
          expect(task.note!, calc.form).not.toMatch(/ {2}|\( |\$\$|\.\.|undefined/)
          // „x-t-Diagramm“ und Einheiten nie als bloßer Text
          for (const text of [task.note!, ...task.steps.flatMap((st) => [st.question, st.hint, st.explanation.detailed, ...st.choices.map((ch) => ch.content)])]) {
            const plain = text.replace(/\$[^$]*\$/g, '')
            expect(plain, `${calc.form}: ${text}`).not.toMatch(/\b[xva]-t-|\bm\/s|km\/h/)
            expect(text, calc.form).not.toMatch(/(^|[^\\])(mathrm|text|frac|sqrt|quad)\{/)
          }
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

  it('„Warum ist das falsch?“ verrät nicht die richtige Antwort des Schritts', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 80))
        for (const s of calc.task.steps) {
          const right = s.choices.find((c) => c.correct)!.content
          if (!right.startsWith('$') || !right.endsWith('$')) continue
          const rhs = right.slice(1, -1).split('=').slice(1).join('=').trim()
          if (rhs.length < 4) continue
          for (const c of s.choices) if (!c.correct) expect(`${c.whyWrong!.detailed} ${c.whyWrong!.short}`.includes(rhs), `${calc.form} ${s.id} ${c.errorRuleId}`).toBe(false)
        }
  })

  it('Fehler je Stufe: jeder Fehler der Liste einer Stufe kommt in dieser Stufe vor, und jeder, der vorkommt, steht in der Liste', () => {
    for (const level of LEVELS)
      for (const g of DIAGRAMME_GENERATORS) {
        const seen = new Set<string>()
        for (const calc of calcs(level, 300, g.kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
        for (const r of LEVEL_RULES[g.kind][level]) expect(seen.has(r), `${g.kind} Stufe ${level}: ${r} kommt nicht vor`).toBe(true)
        for (const r of seen) expect(LEVEL_RULES[g.kind][level], `${g.kind} Stufe ${level}: ${r} fehlt in der Liste`).toContain(r)
      }
  })

  it('gezielt üben: zu jedem Fehler eine Aufgabe, in der er sicher als Antwort steht, in jeder Stufe seiner Liste', () => {
    for (const rule of ERRORS) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`dia-fokus:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(ruleIdsOf(calc.task.steps), rule).toContain(rule)
    }
    for (const g of DIAGRAMME_GENERATORS)
      for (const level of LEVELS)
        for (const rule of LEVEL_RULES[g.kind][level])
          for (let i = 0; i < 8; i++) {
            const calc = g.generate(level, createRng(`dia-fokus:${g.kind}:${level}:${rule}:${i}`), { level, seed: 0 }, rule)
            expect(calc, `${g.kind} ${level} ${rule}`).not.toBeNull()
            expect(ruleIdsOf(calc!.task.steps), `${g.kind} ${level} ${rule}`).toContain(rule)
          }
  })

  it('Karten: Beispiele lassen sich bauen, gehören zur Karte und zeigen das Bild', () => {
    const ids = ['phys-dia-steigung', 'phys-dia-flaeche', 'phys-dia-verschiebung-weg', 'phys-dia-weiter']
    // seit 4a-2 dazu die Karten von „Sekante und Tangente“ (geprüft in sekante.test.ts)
    expect(cardsInTopic(COURSE).map((c) => c.id).sort()).toEqual([...ids, ...Object.values(SEKANTE_CARDS)].sort())
    for (const id of ids) {
      const card = cardById(id)!
      expect(card.topic).toBe(COURSE)
      expectRenderable(card.memo, id)
      expectRenderable(card.note!, id)
      expectRenderable(card.when!, id)
      expect(`${card.memo} ${card.note}`, id).not.toContain('**')
      for (const f of card.formulas) expect(latexProblem(f, { checkUgly: false }), `${id}: ${f}`).toBeNull()
      for (const e of card.examples) {
        if (!('phys' in e)) throw new Error('Physik-Karte ohne Physik-Beispiel')
        const calc = physCardExample(e.phys.course, e.phys.kind, e.phys.level, e.phys.seed, e.phys.sub)!
        expect(calc, `${id} ${e.phys.sub}`).not.toBeNull()
        expect(calc.form.split(':')[2], id).toBe(e.phys.sub)
        expect(calc.task.cards, id).toContain(id)
        expect(calc.task.resultDiagram, id).toBeDefined()
      }
    }
  })

  it('frei: alle Aufgaben gibt es frei, mit Zahl und Einheit', () => {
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

describe('Diagramme: Abwechslung, Katalog, Fragen', () => {
  it.each(LEVELS)('Stufe %i: viele Formen, keine zu häufig', (level) => {
    const forms: string[] = []
    for (let i = 0; forms.length < 400 && i < 9000; i++) {
      const ref = { level, seed: GENERATED_MIN + ((i * 104729) % (GENERATED_MAX - GENERATED_MIN)) }
      if (PHYS_CALCS.generatorOf(COURSE, ref)) forms.push(calcForm(PHYS_CALCS.generatedCalc(COURSE, ref)!))
    }
    const { distinct } = varietyStats(forms.slice(0, 200))
    const { maxShare } = varietyStats(forms)
    expect(distinct, `${distinct} Formen`).toBeGreaterThanOrEqual(65)
    expect(maxShare).toBeLessThanOrEqual(0.05)
  })

  it('Katalog: Tätigkeit spielbar, Baustein in allen drei Stufen, angekreuzt allein spielbar', () => {
    const { course } = courseById(COURSE)!
    expect(course.levels.every((l) => l.available)).toBe(true)
    expect(course.free).toBe(true)
    expect(course.parts!.find((p) => p.id === DIAGRAMME_PART)!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-diagramme')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS)
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set([DIAGRAMME_PART]))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe(DIAGRAMME_PART)
        else expect(physTopic(COURSE)!.bank.questions.find((q) => q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe(DIAGRAMME_PART)
      }
  })

  it('Fragen: Nummern ab 101 (Hunderter = Stufe), vier je Stufe, Texte lesbar, jeder Denkfehler auf einer Karte und in einer Frage', () => {
    const topic = physTopic(COURSE)!
    const own = topic.bank.questions.filter((q) => q.part === DIAGRAMME_PART)
    expect(own.length).toBe(12)
    expect(new Set(own.map((q) => q.no)).size).toBe(own.length)
    for (const q of own) {
      expect(q.part, q.id).toBe(DIAGRAMME_PART)
      expect(Math.floor(q.no / 100), q.id).toBe(q.level)
      expectRenderable(q.prompt, q.id)
      expectRenderable(q.explanation.detailed, q.id)
      if (q.kind === 'single') for (const o of [q.correct, ...q.wrong]) expectRenderable(o.text, q.id)
      if (q.kind === 'multi') for (const o of [...q.correct, ...q.wrong]) expect(o.text.trim().endsWith('.'), o.text).toBe(true)
      if (q.kind === 'single' || q.kind === 'multi') for (const w of q.wrong) expect(w.why, `${q.id} ${w.id}`).toBeDefined()
    }
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBe(4)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    const mis = topic.misconceptions.map((m) => m.id).filter((id) => id.startsWith('phys-mis-dia-'))
    expect(mis.length).toBe(17)
    for (const id of mis) {
      expect(id.startsWith('phys-mis-dia-'), id).toBe(true)
      expect(onCards.has(id), id).toBe(true)
      expect(topic.misconceptions.find((m) => m.id === id)?.why.detailed, id).toBeTruthy()
      expect(own.some((q) => (q.kind === 'single' || q.kind === 'multi') && q.wrong.some((w) => w.misconception === id)), `${id} kommt in keiner Frage vor`).toBe(true)
    }
  })
})
