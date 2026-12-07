import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
import type { GraphFigure, GraphLine, Pt } from '../analysis/graph.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { findError } from '../errorCatalog.ts'
import type { GuidedStep } from '../guided/types.ts'
import type { Calc } from '../quiz/calc.ts'
import { GENERATED_MAX, GENERATED_MIN } from '../quiz/numbers.ts'
import { createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, physCardExample, physCourseEngine, physTopic } from './engine.ts'
import { PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { SEKANTE_CARDS, SEKANTE_GENERATORS, SEKANTE_PART, SK_LEVEL_RULES, TG_LEVEL_RULES } from './generators/sekante.ts'
import { secantAt, snapSecant } from './secant.ts'

// M10 Schritt 4a-2: Tätigkeit „Diagramme“, Baustein „Sekante und Tangente“. Gegenprobe: Die Kurve wird aus dem Bild der Aufgabe gelesen
// (Term der Kurve, Einheiten aus den Namen der Achsen, Punkte mit ihren Namen), die Zeitpunkte aus dem Text. Daraus rechnet der Test mit
// eigener Ableitung (Differenzenquotient) und eigenen Formeln das Ergebnis und jeden falschen Wert des letzten Schritts nach. Dazu: Punkte
// liegen auf Gitterpunkten und auf der Kurve bzw. der Tangente, im Klausurniveau der Moment mit dem mittleren Wert durch Absuchen, die
// Geraden der Wahl (Tangente, Sekante, Gerade zum Ursprung, Tangente an anderer Stelle), das Bild „Sekante wird zur Tangente“ bei `at`,
// Texte, Fehler auf Karten, gezielt üben, frei, Karten und Fragen.

const COURSE = 'phys-diagramme'
type L3 = 1 | 2 | 3
const LEVELS: readonly L3[] = [1, 2, 3]
const KINDS = SEKANTE_GENERATORS.map((g) => g.kind)
const LEVEL_RULES: Readonly<Record<string, Readonly<Record<Level, readonly string[]>>>> = { sekante: SK_LEVEL_RULES, tangente: TG_LEVEL_RULES }
const VARIANTS: Readonly<Record<string, Readonly<Record<L3, readonly string[]>>>> = {
  sekante: { 1: ['xt', 'vt'], 2: ['umkehr', 'einheit'], 3: ['mitte', 'ende'] },
  tangente: { 1: ['xt', 'vt'], 2: ['wahl', 'umkehr'], 3: ['zwei', 'anfang'] },
}
const OWN = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-sek-'))
const ERRORS = [...new Set(SEKANTE_GENERATORS.flatMap((g) => g.errors))]

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\^circ\^|\$\{/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((977 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
const kindOf = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.kind

function calcs(level: Level, count: number, kind: string, focus?: string): Calc[] {
  const out: Calc[] = []
  for (let i = 0; out.length < count && i < count * 60; i++) {
    const ref = refAt(level, i)
    if (kindOf(ref) !== kind) continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref, focus)!)
  }
  return out
}
// je Variante gezielt gebaut (wie auf Lernkarten), damit jede sicher vorkommt
function variantCalcs(kind: string, level: Level, sub: string, count: number): Calc[] {
  const g = SEKANTE_GENERATORS.find((x) => x.kind === kind)!
  const out: Calc[] = []
  for (let i = 0; out.length < count && i < count * 3; i++) {
    const calc = g.example!(level, createRng(`sek-test:${kind}:${level}:${sub}:${i}`), sub)
    if (calc) out.push(calc)
  }
  expect(out.length, `${kind} ${level} ${sub}`).toBe(count)
  return out
}
const ruleIdsOf = (steps: readonly GuidedStep[]) => [...new Set(steps.flatMap((s) => s.choices.flatMap((c) => (c.errorRuleId ? [c.errorRuleId] : []))))]
const variantOf = (calc: Calc) => calc.form.split(':')[2]
const typeOf = (calc: Calc) => calc.form.split(':')[0]

// ---------------------------------------------------------------- Kurve, Punkte und Angaben aus Bild und Text

const SI: Readonly<Record<string, number>> = { s: 1, min: 60, h: 3600, m: 1, km: 1000, 'm/s': 1, 'km/h': 1 / 3.6, 'm/s^2': 1 }
const unitOf = (tex: string) => tex.replace(/\\mathrm\{([^}]*)\}/g, '$1').replace(/[{}\s]/g, '')
const num = (text: string) => Number(text.replace(/\{,\}/g, '.'))

type Read = {
  readonly y: (t: number) => number
  readonly slope: (t: number) => number
  readonly tu: string
  readonly yu: string
  readonly end: number
  readonly tStep: number
  readonly yStep: number
  readonly pts: ReadonlyMap<string, Pt>
  readonly graph: GraphFigure
}

const stepOf = (ats: readonly number[]) => {
  const s = [...ats].sort((a, b) => a - b)
  let best = Infinity
  for (let i = 1; i < s.length; i++) best = Math.min(best, s[i] - s[i - 1])
  return best
}

function readGraph(graph: GraphFigure): Read {
  expect(graph.curves).toHaveLength(1)
  const curve = graph.curves[0]
  const y = (t: number) => evaluate(curve.expr, { x: t })
  const tu = unitOf(graph.axisNames!.x.split('\\text{ in }')[1])
  const yu = unitOf(graph.axisNames!.y.split('\\text{ in }')[1])
  expect(SI[tu], tu).toBeDefined()
  expect(SI[yu], yu).toBeDefined()
  const samples = curve.segments.flat()
  for (const [t, v] of samples) expect(v, 'Stützstelle auf der Kurve').toBeCloseTo(y(t), 6)
  const end = samples.at(-1)![0]
  // eigene Ableitung: Differenzenquotient mit fünf Stellen
  const h = end * 1e-4
  const slope = (t: number) => (-y(t + 2 * h) + 8 * y(t + h) - 8 * y(t - h) + y(t - 2 * h)) / (12 * h)
  const pts = new Map<string, Pt>()
  for (const p of graph.points) if (p.label) pts.set(p.label, p.at)
  return { y, slope, tu, yu, end, tStep: stepOf(graph.ticks!.x.map((k) => k.at)), yStep: stepOf(graph.ticks!.y.map((k) => k.at)), pts, graph }
}

// Zeitpunkte aus dem Text, in der Einheit der Zeitachse („$t_1 = 4\,\mathrm{s}$“, „$t = 0$“)
function timesOf(text: string, tu: string): ReadonlyMap<string, number> {
  const out = new Map<string, number>()
  for (const m of text.matchAll(/\$([^$]+)\$/g)) {
    const g = /^(t(?:_\d)?) = (-?[\d{},]+)(?:\\,(.+))?$/.exec(m[1].trim())
    if (!g) continue
    const value = num(g[2])
    if (g[3] === undefined) {
      expect(value, m[1]).toBe(0)
      out.set(g[1], 0)
    } else out.set(g[1], (value * SI[unitOf(g[3])]) / SI[tu])
  }
  return out
}

// Zahl und Einheit einer Antwort wie „$\bar v = 7{,}50\,\mathrm{m/s}$“ bzw. des Ergebnisses
function amountOf(tex: string): { value: number; unit: string } {
  const right = tex.replace(/^\$|\$$/g, '').split(' = ').at(-1)!.trim()
  const m = /^(-?[\d{},]+)\\,(.+)$/.exec(right)
  expect(m, tex).not.toBeNull()
  return { value: num(m![1]), unit: unitOf(m![2]) }
}

const near = (a: number, b: number, rel = 0.006) => Math.abs(a - b) <= rel * Math.abs(b) + 1e-9
const onGrid = (x: number, step: number) => Math.abs(x / step - Math.round(x / step)) < 1e-6

// ---------------------------------------------------------------- eigene Rechnung: Ergebnis und Fehlerwerte des letzten Schritts

type Expected = { readonly answer: number; readonly wrong: Readonly<Record<string, number>> }

// Steigung in den Einheiten der Achsen → Einheit U der Antwort
const slopeIn = (r: Read, U: string) => (m: number) => (m * SI[r.yu]) / SI[r.tu] / SI[U]

function lineOfPoints(r: Read, a: string, b: string): { readonly m: number; readonly A: Pt; readonly B: Pt } {
  const A = r.pts.get(a)!
  const B = r.pts.get(b)!
  expect(A, a).toBeDefined()
  expect(B, b).toBeDefined()
  return { m: (B[1] - A[1]) / (B[0] - A[0]), A, B }
}

// Gerade durch A, B ist die Tangente bei t: Steigung = Steigung der Kurve, Gerade geht durch den Punkt der Kurve; A, B auf Gitterpunkten
function expectTangent(r: Read, a: string, b: string, t: number, form: string) {
  const { m, A, B } = lineOfPoints(r, a, b)
  expect(m, `${form}: Steigung ${a}${b}`).toBeCloseTo(r.slope(t), 6)
  expect(A[1] + m * (t - A[0]), `${form}: Tangente berührt bei t`).toBeCloseTo(r.y(t), 6)
  for (const P of [A, B]) {
    expect(onGrid(P[0], r.tStep) && onGrid(P[1], r.yStep), `${form}: ${a}/${b} auf Gitterpunkten`).toBe(true)
    expect(P[0] >= -1e-9 && P[0] <= r.end + 1e-9, `${form}: ${a}/${b} im Bild`).toBe(true)
  }
  // rote Linie durch A und B ist eingezeichnet
  expect(
    r.graph.lines.some((l) => l.color === 'r' && Math.abs((l.to[1] - l.from[1]) / (l.to[0] - l.from[0]) - m) < 1e-9 && Math.abs(l.from[1] + m * (A[0] - l.from[0]) - A[1]) < 1e-6),
    `${form}: Tangente ${a}${b} eingezeichnet`,
  ).toBe(true)
  return { m, A, B }
}

// Punkt der Kurve mit Namen auf einem Gitterpunkt, zur Zeit t
function expectCurvePoint(r: Read, label: string, t: number, form: string): Pt {
  const P = r.pts.get(label)!
  expect(P, `${form}: ${label}`).toBeDefined()
  expect(P[0], `${form}: ${label} bei t`).toBeCloseTo(t, 9)
  expect(P[1], `${form}: ${label} auf der Kurve`).toBeCloseTo(r.y(t), 6)
  expect(onGrid(P[0], r.tStep) && onGrid(P[1], r.yStep), `${form}: ${label} auf einem Gitterpunkt`).toBe(true)
  return P
}

// Weg zwischen a und b: Summe der Beträge der Änderungen (fein abgetastet)
function pathOf(r: Read, a: number, b: number): number {
  let sum = 0
  const N = 4000
  for (let i = 0; i < N; i++) sum += Math.abs(r.y(a + ((b - a) * (i + 1)) / N) - r.y(a + ((b - a) * i) / N))
  return sum
}

// Moment zwischen a und b, in dem die Steigung gleich m ist (Halbierung; die Kurven sind gekrümmt, ohne Wendepunkt)
function momentOf(r: Read, a: number, b: number, m: number): number {
  let lo = a
  let hi = b
  const sLo = Math.sign(r.slope(lo) - m)
  expect(sLo * Math.sign(r.slope(hi) - m), 'Steigung wechselt über das Mittel').toBe(-1)
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2
    if (Math.sign(r.slope(mid) - m) === sLo) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

// Stelle im ganzen Bild, an der die Kurve die Steigung m hat (auch am Rand)
function touchOf(r: Read, m: number): number {
  const N = 4000
  let best = 0
  for (let i = 1; i <= N; i++) if (Math.abs(r.slope((r.end * i) / N) - m) < Math.abs(r.slope((r.end * best) / N) - m)) best = i
  const lo = (r.end * Math.max(0, best - 1)) / N
  const hi = (r.end * Math.min(N, best + 1)) / N
  return Math.sign(r.slope(lo) - m) * Math.sign(r.slope(hi) - m) < 0 ? momentOf(r, lo, hi, m) : (r.end * best) / N
}

function expected(calc: Calc): Expected {
  const task = calc.task
  const r = readGraph(task.graph!)
  const res = amountOf(task.resultLatex!)
  const U = res.unit
  expect(SI[U], `${calc.form}: Einheit ${U}`).toBeDefined()
  const inU = slopeIn(r, U)
  const times = timesOf(task.note!, r.tu)
  const v = variantOf(calc)
  const form = calc.form
  if (typeOf(calc) === 'sk') {
    const t1 = times.get('t_1')!
    const t2 = times.get('t_2')!
    expect(t1, `${form}: t_1`).toBeDefined()
    expect(t2, `${form}: t_2`).toBeDefined()
    expectCurvePoint(r, 'P_1', t1, form)
    expectCurvePoint(r, 'P_2', t2, form)
    expect(r.graph.lines.filter((l) => l.color === 'r'), `${form}: keine Tangente in der Aufgabe`).toHaveLength(0)
    const y1 = r.y(t1)
    const y2 = r.y(t2)
    const dy = y2 - y1
    const dt = t2 - t1
    const mean = inU(dy / dt)
    if (v === 'mitte') {
      // eigener Moment mit dem mittleren Wert, in der Einheit der Zeitachse
      const tm = momentOf(r, t1, t2, dy / dt)
      const k = SI[r.tu] / SI[U]
      return { answer: tm * k, wrong: { 'phys-sek-mitte-ohne-start': (dt / 2) * k, 'phys-sek-mittel-am-ende': t2 * k } }
    }
    if (v === 'ende') {
      const start = task.note!.includes('aus dem Stand')
      // aus dem Stand: Anfang in Ruhe, gefragt das Ende; bis zum Stillstand: Ende in Ruhe, gefragt der Anfang
      expect(Math.abs(r.slope(start ? t1 : t2)), `${form}: in Ruhe`).toBeLessThan(1e-6 * Math.max(1, Math.abs(r.slope(start ? t2 : t1))))
      const answer = inU(r.slope(start ? t2 : t1))
      return { answer, wrong: { 'phys-sek-sekante-statt-tangente': mean, 'phys-sek-mittel-faktor': mean / 2, 'phys-dia-endwert': inU((2 * y2) / t2), 'phys-dia-kehrwert': inU((2 * dt) / dy) } }
    }
    const wrong: Record<string, number> = {
      'phys-dia-endwert': inU(y2 / t2),
      'phys-dia-kehrwert': inU(dt / dy),
      'phys-dia-zeitversatz': inU(dy / t2),
      'phys-dia-vorzeichen': -mean,
      'phys-sek-tangente-statt-sekante': inU(r.slope(t2)),
      'phys-dia-wert-statt-steigung': y2,
      'phys-dia-weg-verrechnet': inU(pathOf(r, t1, t2) / dt),
      'phys-dia-einheit-achse': dy / dt,
    }
    return { answer: mean, wrong }
  }
  // Tangenten
  if (v === 'zwei') {
    const t1 = times.get('t_1')!
    const t2 = times.get('t_2')!
    const T1 = expectTangent(r, 'A', 'B', t1, form)
    const T2 = expectTangent(r, 'C', 'D', t2, form)
    // Geschwindigkeiten aus den Tangenten in SI, Beschleunigung in U
    const ms = (m: number) => (m * SI[r.yu]) / SI[r.tu]
    const v1 = ms(T1.m)
    const v2 = ms(T2.m)
    const ts1 = t1 * SI[r.tu]
    const ts2 = t2 * SI[r.tu]
    const a = (v2 - v1) / (ts2 - ts1) / SI[U]
    // gleichmäßig: zweite Ableitung überall gleich a
    const h = r.end * 1e-3
    for (const t of [t1, (t1 + t2) / 2, t2]) expect(((r.y(t + h) - 2 * r.y(t) + r.y(t - h)) / (h * h)) * (SI[r.yu] / SI[r.tu] ** 2), `${form}: gleichmäßig`).toBeCloseTo(a * SI[U], 6)
    return {
      answer: a,
      wrong: {
        'phys-dia-endwert': v2 / ts2 / SI[U],
        'phys-dia-zeitversatz': (v2 - v1) / ts2 / SI[U],
        'phys-sek-steigung-als-a': ((r.y(t2) - r.y(t1)) * SI[r.yu]) / (ts2 - ts1) / SI[U],
        'phys-dia-kehrwert': (ts2 - ts1) / (v2 - v1) / SI[U],
        'phys-dia-vorzeichen': -a,
      },
    }
  }
  const t = times.get('t')!
  expect(t, `${form}: t`).toBeDefined()
  const answer = inU(r.slope(t))
  if (v === 'wahl') {
    const P = expectCurvePoint(r, 'P', t, form)
    const named = r.graph.lines.filter((l) => l.color === 'b' && l.label?.startsWith('g_'))
    expect(named, `${form}: drei Geraden`).toHaveLength(3)
    // Namen der Geraden überdecken einander und P nicht
    const spots: Pt[] = [P, ...named.map((l) => l.labelAt!)]
    for (let i = 0; i < spots.length; i++)
      for (let j = i + 1; j < spots.length; j++) {
        const view = r.graph.views[0]
        const far = Math.abs(spots[i][0] - spots[j][0]) >= 0.1 * (view.x1 - view.x0) || Math.abs(spots[i][1] - spots[j][1]) >= 0.1 * (view.y1 - view.y0)
        expect(far, `${form}: Namen ${i} und ${j} zu nah`).toBe(true)
      }
    const mOf = (l: GraphLine) => (l.to[1] - l.from[1]) / (l.to[0] - l.from[0])
    const through = (l: GraphLine, p: Pt) => Math.abs(l.from[1] + mOf(l) * (p[0] - l.from[0]) - p[1]) < 1e-6 * Math.max(1, Math.abs(p[1]))
    const tangent = named.filter((l) => through(l, P) && Math.abs(mOf(l) - r.slope(t)) < 1e-6 * Math.max(1, Math.abs(r.slope(t))))
    expect(tangent, `${form}: genau eine Tangente in P`).toHaveLength(1)
    const wahl = calc.task.steps[0]
    const right = wahl.choices.find((c) => c.correct)!
    expect(right.content.replace(/\$/g, ''), `${form}: richtige Gerade`).toBe(tangent[0].label)
    const wrong: Record<string, number> = { 'phys-dia-kehrwert': inU(1 / r.slope(t)) }
    for (const c of wahl.choices.filter((x) => !x.correct)) {
      const line = named.find((l) => l.label === c.content.replace(/\$/g, ''))!
      expect(line, `${form}: ${c.content}`).toBeDefined()
      const m = mOf(line)
      if (c.errorRuleId === 'phys-dia-endwert') {
        // Gerade vom Ursprung durch P
        expect(through(line, [0, 0]) && through(line, P), `${form}: Gerade zum Ursprung`).toBe(true)
        wrong[c.errorRuleId] = inU(P[1] / P[0])
      } else if (c.errorRuleId === 'phys-sek-sekante-statt-tangente') {
        // Sekante: durch P und einen zweiten Punkt der Kurve
        expect(through(line, P), `${form}: Sekante durch P`).toBe(true)
        let hits = 0
        const f = (x: number) => r.y(x) - (line.from[1] + m * (x - line.from[0]))
        for (let i = 0; i < 2000; i++) {
          const a = (r.end * i) / 2000
          const b = (r.end * (i + 1)) / 2000
          if (Math.abs(a - t) > r.tStep * 0.5 && (Math.sign(f(a)) !== Math.sign(f(b)) || Math.abs(f(a)) < 1e-9)) hits++
        }
        expect(hits, `${form}: Sekante schneidet ein zweites Mal`).toBeGreaterThan(0)
        wrong[c.errorRuleId] = inU(m)
      } else if (c.errorRuleId === 'phys-sek-falsche-stelle') {
        // Tangente an einer anderen Stelle: berührt die Kurve dort, nicht in P
        expect(through(line, P), `${form}: andere Stelle nicht durch P`).toBe(false)
        const s = touchOf(r, m)
        expect(Math.abs(s - t), `${form}: andere Stelle`).toBeGreaterThan(r.tStep)
        expect(line.from[1] + m * (s - line.from[0]), `${form}: berührt bei ${s}`).toBeCloseTo(r.y(s), 6)
        wrong[c.errorRuleId] = inU(m)
      } else throw new Error(`${form}: unbekannte Gerade ${c.errorRuleId}`)
    }
    return { answer, wrong }
  }
  const { A, B } = expectTangent(r, 'A', 'B', t, form)
  const dy = B[1] - A[1]
  const dt = B[0] - A[0]
  if (v === 'anfang') {
    expect(t).toBe(0)
    const E = r.end
    return { answer, wrong: { 'phys-sek-sekante-statt-tangente': inU((r.y(E) - r.y(0)) / E), 'phys-sek-falsche-stelle': inU(r.slope(E)), 'phys-dia-einheit-achse': dy / dt, 'phys-dia-kehrwert': inU(dt / dy) } }
  }
  if (v === 'umkehr') {
    expect(answer, `${form}: zurück`).toBeLessThan(0)
    return { answer, wrong: { 'phys-dia-vorzeichen': -answer, 'phys-dia-endwert': inU(B[1] / B[0]), 'phys-dia-zeitversatz': inU(dy / B[0]), 'phys-dia-kehrwert': inU(dt / dy) } }
  }
  return {
    answer,
    wrong: {
      'phys-dia-wert-statt-steigung': r.y(t),
      'phys-dia-endwert': inU(r.y(t) / t),
      'phys-sek-sekante-statt-tangente': inU((r.y(t) - r.y(0)) / t),
      'phys-dia-kehrwert': inU(dt / dy),
      'phys-dia-vorzeichen': -answer,
    },
  }
}

describe('Sekante und Tangente: Ergebnis und Fehlerwerte nachgerechnet', () => {
  for (const kind of KINDS)
    for (const level of LEVELS)
      for (const sub of VARIANTS[kind][level])
        it(`${kind} Stufe ${level} ${sub}`, () => {
          for (const calc of variantCalcs(kind, level, sub, 40)) {
            expect(variantOf(calc), calc.form).toBe(sub)
            const exp = expected(calc)
            const res = amountOf(calc.task.resultLatex!)
            expect(near(res.value, exp.answer), `${calc.form}: ${res.value} statt ${exp.answer}`).toBe(true)
            const last = calc.task.steps.at(-1)!
            expect(last.numeric, calc.form).toBeDefined()
            const right = amountOf(last.choices.find((c) => c.correct)!.content)
            expect(right.value, calc.form).toBe(res.value)
            for (const c of last.choices) {
              if (c.correct) continue
              const rule = c.errorRuleId!
              const w = amountOf(c.content).value
              expect(exp.wrong[rule], `${calc.form}: Formel für ${rule}`).toBeDefined()
              expect(near(w, exp.wrong[rule]), `${calc.form} ${rule}: ${w} statt ${exp.wrong[rule]}`).toBe(true)
              expect(Number.isFinite(w), calc.form).toBe(true)
              expect(Math.abs(w - right.value), `${calc.form} ${rule}: zu nah an der Lösung`).toBeGreaterThanOrEqual(0.055 * Math.abs(right.value))
            }
            const values = last.choices.map((c) => amountOf(c.content).value)
            expect(new Set(values).size, calc.form).toBe(values.length)
          }
        })
})

// ---------------------------------------------------------------- Bild „Sekante wird zur Tangente“

describe('Sekante und Tangente: Bild', () => {
  it('bei at zeigt das Bild das Ergebnis, Q rückt bis auf P, Kurve wie in der Aufgabe', () => {
    for (const kind of KINDS)
      for (const level of LEVELS)
        for (const sub of VARIANTS[kind][level])
          for (const calc of variantCalcs(kind, level, sub, 12)) {
            const fig = calc.task.resultSecant!
            expect(fig, calc.form).toBeDefined()
            const r = readGraph(calc.task.graph!)
            const res = amountOf(calc.task.resultLatex!)
            const exp = expected(calc)
            const state = secantAt(fig, fig.at)
            // Kurve des Bilds = Kurve der Aufgabe
            const shown = readGraph(state.graph)
            for (let i = 0; i <= 10; i++) expect(shown.y((r.end * i) / 10), calc.form).toBeCloseTo(r.y((r.end * i) / 10), 6)
            expect(fig.from).toBe(0)
            expect(fig.to, calc.form).toBeCloseTo(r.end, 9)
            for (const t of fig.run) expect(t >= fig.from && t <= fig.to, calc.form).toBe(true)
            expect(fig.run[0], calc.form).not.toBe(fig.run[1])
            expect(snapSecant(fig, fig.at + (fig.to - fig.from) * 0.005), calc.form).toBe(fig.at)
            expectRenderable(fig.caption, calc.form)
            expectRenderable(state.words, calc.form)
            for (const line of state.lines) expect(latexProblem(line, { checkUgly: false }), `${calc.form}: ${line}`).toBeNull()
            const v = variantOf(calc)
            if (typeOf(calc) === 'sk' && v !== 'mitte') {
              expect(fig.mode).toBe('secant')
              if (v === 'ende') {
                // Q am anderen Ende: Sekante = Mittel, Tangente in P = gefragte Geschwindigkeit
                expect(near(state.tangent, exp.answer), calc.form).toBe(true)
                expect(near(state.slope * 2, exp.answer), calc.form).toBe(true)
              } else expect(near(state.slope, exp.answer), calc.form).toBe(true)
              // Q an P: aus der Sekante wird die Tangente
              const touch = secantAt(fig, fig.t0)
              expect(touch.touching, calc.form).toBe(true)
              expect(touch.slope, calc.form).toBeCloseTo(touch.tangent, 9)
            } else if (v === 'mitte') {
              expect(fig.mode).toBe('tangent')
              expect(fig.chord, calc.form).toBeDefined()
              expect(fig.at, calc.form).toBeCloseTo((res.value * SI[res.unit]) / SI[r.tu], 2)
              expect(state.parallel, calc.form).toBe(true)
              expect(secantAt(fig, fig.chord![0]).parallel, calc.form).toBe(false)
              expect(secantAt(fig, fig.chord![1]).parallel, calc.form).toBe(false)
            } else if (v === 'zwei') {
              expect(fig.mode).toBe('tangent')
              // Tangente am zweiten Zeitpunkt: Geschwindigkeit v₂
              const t2 = timesOf(calc.task.note!, r.tu).get('t_2')!
              expect(fig.at, calc.form).toBeCloseTo(t2, 9)
              expect(state.tangent, calc.form).toBeCloseTo((r.slope(t2) * SI[r.yu]) / SI[r.tu] / SI[fig.curve.slopeUnit], 4)
            } else {
              // Tangenten-Aufgaben: Q liegt auf P, Steigung = Ergebnis
              expect(fig.mode).toBe('secant')
              expect(state.touching, calc.form).toBe(true)
              expect(near(state.slope, exp.answer), calc.form).toBe(true)
              expect(fig.run[1], calc.form).toBe(fig.t0)
            }
          }
  })
})

// ---------------------------------------------------------------- Texte, Fehler, Karten, gezielt üben, frei

describe('Sekante und Tangente: Texte, Fehler, Karten, gezielt üben, frei', () => {
  it('Texte: Aufgabe endet mit einer Frage, Schritte, Antworten und Erklärungen lesbar, Formeln immer gesetzt', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 100, kind)) {
          const task = calc.task
          expectRenderable(task.note!, calc.form)
          expect(task.note!.trim().endsWith('?'), calc.form).toBe(true)
          expect(task.note!, calc.form).not.toMatch(/ {2}|\( |\$\$|\.\.|undefined/)
          for (const text of [task.note!, ...task.steps.flatMap((st) => [st.question, st.hint, st.explanation.detailed, ...st.choices.map((ch) => ch.content)])]) {
            const plain = text.replace(/\$[^$]*\$/g, '')
            expect(plain, `${calc.form}: ${text}`).not.toMatch(/\b[xva]-t-|\bm\/s|km\/h|\bnull\b/)
            expect(text, calc.form).not.toMatch(/(^|[^\\])(mathrm|text|frac|sqrt|quad)\{/)
          }
          expect(latexProblem(task.resultLatex!, { checkUgly: false }), calc.form).toBeNull()
          expectRenderable(task.graph!.caption, calc.form)
          for (const s of task.steps) {
            expect(s.choices.length, `${calc.form} ${s.id}`).toBeGreaterThanOrEqual(3)
            expect(s.choices.filter((c) => c.correct).length, `${calc.form} ${s.id}`).toBe(1)
            expect(new Set(s.choices.map((c) => c.content)).size, `${calc.form} ${s.id}`).toBe(s.choices.length)
            expectRenderable(s.question, `${calc.form} ${s.id}`)
            expectRenderable(s.hint, `${calc.form} ${s.id}`)
            expectRenderable(s.explanation.detailed, `${calc.form} ${s.id}`)
            for (const c of s.choices) {
              expectRenderable(c.content, `${calc.form} ${s.id}`)
              if (!c.correct) {
                expect(c.errorRuleId, `${calc.form} ${s.id}`).toBeDefined()
                expectRenderable(c.whyWrong!.detailed, `${calc.form} ${s.id} ${c.errorRuleId}`)
              }
            }
          }
        }
  })

  it('„Warum ist das falsch?“ verrät nicht die richtige Antwort des Schritts', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 80, kind))
          for (const s of calc.task.steps) {
            const right = s.choices.find((c) => c.correct)!.content
            if (!right.startsWith('$') || !right.endsWith('$')) continue
            const rhs = right.slice(1, -1).split('=').slice(1).join('=').trim()
            if (rhs.length < 4) continue
            for (const c of s.choices) if (!c.correct) expect(`${c.whyWrong!.detailed} ${c.whyWrong!.short}`.includes(rhs), `${calc.form} ${s.id} ${c.errorRuleId}`).toBe(false)
          }
  })

  it('jede Variante kommt in ihrer Stufe vor, alle frei', () => {
    const engine = physCourseEngine(COURSE, () => 0.5)
    for (const kind of KINDS)
      for (const level of LEVELS) {
        const seen = new Set(calcs(level, 200, kind).map(variantOf))
        expect([...seen].sort(), `${kind} ${level}`).toEqual([...VARIANTS[kind][level]].sort())
        for (let i = 0, n = 0; n < 15 && i < 6000; i++) {
          const ref = refAt(level, i)
          if (kindOf(ref) !== kind) continue
          expect(engine.hasFreeTask(ref), `${kind} ${level}`).toBe(true)
          expect(engine.prepareFree(ref).quantity, `${kind} ${level}`).toBeDefined()
          n++
        }
      }
  })

  it('jeder Fehler kommt vor, steht auf einer Karte und im Katalog; eigene Fehler lesbar', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const kind of KINDS) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const r of seen) expect(ERRORS, `${r} fehlt in errors`).toContain(r)
    for (const id of ERRORS) {
      expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte`).toBe(true)
      expect(findError(id), id).toBeDefined()
    }
    expect(OWN.length).toBe(7)
    for (const rule of OWN) {
      expect(rule.course).toBe(COURSE)
      expect(ERRORS, rule.id).toContain(rule.id)
      expectRenderable(rule.why.detailed, rule.id)
      expectRenderable(rule.why.short, rule.id)
      expectRenderable(rule.name, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
    }
  })

  it('Fehler je Stufe: jeder Fehler der Liste kommt in dieser Stufe vor, und jeder, der vorkommt, steht in der Liste', () => {
    for (const level of LEVELS)
      for (const g of SEKANTE_GENERATORS) {
        const seen = new Set<string>()
        for (const calc of calcs(level, 300, g.kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
        for (const r of LEVEL_RULES[g.kind][level]) expect(seen.has(r), `${g.kind} Stufe ${level}: ${r} kommt nicht vor`).toBe(true)
        for (const r of seen) expect(LEVEL_RULES[g.kind][level], `${g.kind} Stufe ${level}: ${r} fehlt in der Liste`).toContain(r)
      }
  })

  it('gezielt üben: zu jedem Fehler eine Aufgabe, in der er sicher als Antwort steht, in jeder Stufe seiner Liste', () => {
    for (const rule of OWN.map((r) => r.id)) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`sek-fokus:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(ruleIdsOf(calc.task.steps), rule).toContain(rule)
    }
    for (const g of SEKANTE_GENERATORS)
      for (const level of LEVELS)
        for (const rule of LEVEL_RULES[g.kind][level])
          for (let i = 0; i < 8; i++) {
            const calc = g.generate(level, createRng(`sek-fokus:${g.kind}:${level}:${rule}:${i}`), { level, seed: 0 }, rule)
            expect(calc, `${g.kind} ${level} ${rule}`).not.toBeNull()
            expect(ruleIdsOf(calc!.task.steps), `${g.kind} ${level} ${rule}`).toContain(rule)
          }
  })

  it('Karten: Beispiele lassen sich bauen, gehören zur Karte und zeigen das Bild', () => {
    for (const id of Object.values(SEKANTE_CARDS)) {
      const card = cardById(id)!
      expect(card, id).toBeDefined()
      expect(card.topic).toBe(COURSE)
      expectRenderable(card.memo, id)
      expectRenderable(card.note!, id)
      expectRenderable(card.when!, id)
      expect(`${card.memo} ${card.note}`, id).not.toContain('**')
      for (const f of card.formulas) expect(latexProblem(f, { checkUgly: false }), `${id}: ${f}`).toBeNull()
      expect(card.examples.length, id).toBeGreaterThan(0)
      for (const e of card.examples) {
        if (!('phys' in e)) throw new Error('Physik-Karte ohne Physik-Beispiel')
        const calc = physCardExample(e.phys.course, e.phys.kind, e.phys.level, e.phys.seed, e.phys.sub)!
        expect(calc, `${id} ${e.phys.sub}`).not.toBeNull()
        expect(calc.form.split(':')[2], id).toBe(e.phys.sub)
        expect(calc.task.cards, id).toContain(id)
        expect(calc.task.resultSecant, id).toBeDefined()
      }
    }
  })
})

// ---------------------------------------------------------------- Katalog und Fragen

describe('Sekante und Tangente: Katalog und Fragen', () => {
  it('Katalog: Baustein in allen drei Stufen, angekreuzt allein spielbar', () => {
    const { course } = courseById(COURSE)!
    expect(course.parts!.find((p) => p.id === SEKANTE_PART)!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-sekante')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS)
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set([SEKANTE_PART]))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe(SEKANTE_PART)
        else expect(physTopic(COURSE)!.bank.questions.find((q) => q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe(SEKANTE_PART)
      }
  })

  it('Fragen: Nummern Stufe · 100 + 11 bis 14, Texte lesbar, jeder Denkfehler auf einer Karte und in einer Frage', () => {
    const topic = physTopic(COURSE)!
    const own = topic.bank.questions.filter((q) => q.part === SEKANTE_PART)
    expect(own.length).toBe(12)
    expect(new Set(topic.bank.questions.map((q) => q.no)).size).toBe(topic.bank.questions.length)
    expect(new Set(topic.bank.questions.map((q) => q.id)).size).toBe(topic.bank.questions.length)
    for (const q of own) {
      expect(Math.floor(q.no / 100), q.id).toBe(q.level)
      expect(q.no % 100 >= 11 && q.no % 100 <= 14, q.id).toBe(true)
      expectRenderable(q.prompt, q.id)
      expectRenderable(q.explanation.detailed, q.id)
      expectRenderable(q.hint, q.id)
      for (const c of q.cards) expect(Object.values(SEKANTE_CARDS) as string[], q.id).toContain(c)
      if (q.kind === 'single') for (const o of [q.correct, ...q.wrong]) expectRenderable(o.text, q.id)
      if (q.kind === 'multi') for (const o of [...q.correct, ...q.wrong]) expect(o.text.trim().endsWith('.'), o.text).toBe(true)
      if (q.kind === 'single' || q.kind === 'multi')
        for (const w of q.wrong) {
          expect(w.why, `${q.id} ${w.id}`).toBeDefined()
          expect(w.misconception, `${q.id} ${w.id}`).toBeDefined()
          expect(topic.misconceptions.some((m) => m.id === w.misconception), `${q.id} ${w.misconception}`).toBe(true)
        }
    }
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBe(4)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    const mis = topic.misconceptions.map((m) => m.id).filter((id) => id.startsWith('phys-mis-sek-'))
    expect(mis.length).toBe(10)
    for (const id of mis) {
      expect(onCards.has(id), id).toBe(true)
      const m = topic.misconceptions.find((x) => x.id === id)!
      expect(m.why.detailed, id).toBeTruthy()
      expectRenderable(m.why.detailed, id)
      expectRenderable(m.name, id)
      expect(own.some((q) => (q.kind === 'single' || q.kind === 'multi') && q.wrong.some((w) => w.misconception === id)), `${id} kommt in keiner Frage vor`).toBe(true)
    }
  })
})
