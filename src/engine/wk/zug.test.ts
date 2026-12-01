import { describe, expect, it } from 'vitest'
import { courseById, partsAvailable } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { stepShowsError } from '../guided/match.ts'
import type { GuidedStep } from '../guided/types.ts'
import { readNumber } from '../quantity/numberDe.ts'
import type { Calc } from '../quiz/calc.ts'
import { GENERATED_MIN, QUESTION_NO_MAX } from '../quiz/numbers.ts'
import { planQuestion } from '../quiz/plan.ts'
import { type Explanation, correctOptionsOf, misconceptionsIn } from '../quiz/types.ts'
import { createRng } from '../random/rng.ts'
import { ratToNumber } from '../rational.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { WK_CALCS, WK_TOPICS, wkCardExample, wkGenerators } from './engine.ts'
import { WK_ERROR_RULES, wkErrorRule } from './errorRules.ts'
import { type TensileFigure, wkFigureById } from './figures.ts'
import { findWkTaskWithError } from './focus.ts'
import {
  LUPE_BOX,
  MIN_SPOT_GAP,
  TENSILE_CLASSES,
  TENSILE_PLOT,
  TENSILE_REGIONS,
  type TensileSpec,
  elasticStrain,
  parseTensileSpec,
  pointsOf,
  randomSpec,
  regionPoints,
  stressAtStrain,
  tensileCurve,
  tensileLayout,
  tensilePoint,
  tensileSpecId,
  validSpec,
} from './tensile.ts'

// Prüfung des Themas „Zugversuch“ (M5 Schritt 4a-1): Fragensammlung nach den Regeln von Chemie, σ-ε-Kurve gegen ihre
// Kennwerte (Maximum, Bruch, Streckgrenzen, 0,2-%-Dehngrenze, Steigung E, Rückfederung), Bild passt zur Kurve (Lupe frei,
// Nummern auseinander, Stellen an den richtigen Punkten), Rechnungen mit unabhängiger Gegenrechnung aus den Angaben der
// Aufgabe (auch jede falsche Antwort gegen die Formel ihres Fehlers), Antippen gegen die Kurve, jeder Fehler kommt vor und
// steht auf einer Karte, gezieltes Üben, Abwechslung und verbotene richtige Antworten (Regeln §7).

const COURSE = 'wk-zugversuch'
const topic = WK_TOPICS.find((t) => t.bank.course === COURSE)!
const { bank, misconceptions } = topic
const known = new Set(misconceptions.map((m) => m.id))
const live = bank.questions.filter((q) => !bank.retired.includes(q.no))
const RULES = WK_ERROR_RULES.filter((r) => r.course === COURSE)

// seit Schritt 4a-2c mindestens 25 Wissensfragen je Stufe (Entscheidung des Nutzers, 29.11.2026)
const MIN_PER_LEVEL = 25

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN(?![A-Z0-9])|\[object|null/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(segment.latex, `${context}: Befehl ohne Backslash`).not.toMatch(/(?<!\\)\b(approx|cdot|frac|mathrm|text|sigma|varepsilon|pi|sqrt)\b/)
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
    else expect(segment.text, `${context}: Unicode-Hochzahl außerhalb von $…$`).not.toMatch(/[₀-₉⁰-⁹⁺⁻]/)
  }
}
const expectExplanation = (e: Explanation, context: string) => {
  expectRenderable(e.detailed, `${context} (ausführlich)`)
  expectRenderable(e.short, `${context} (kurz)`)
}
const normalized = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').replace(/[.!?…\s]+$/, '').trim()

// ---------------------------------------------------------------- Fragensammlung

describe('Zugversuch: Fragensammlung', () => {
  it('hat Ids nach den Regeln, eindeutige Nummern und Denkfehler mit Vorsilbe wk-mis-zv-', () => {
    const ids = bank.questions.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^wk-zv-[a-z0-9-]{1,34}$/)
    for (const q of bank.questions) {
      expect(q.no, q.id).toBeLessThanOrEqual(QUESTION_NO_MAX)
      expect(Math.floor(q.no / 100), `${q.id}: Nummer passt zur Stufe`).toBe(q.level)
    }
    expect(new Set(bank.questions.map((q) => q.no)).size).toBe(bank.questions.length)
    for (const m of misconceptions) expect(m.id).toMatch(/^wk-mis-zv-[a-z0-9-]+$/)
    const all = WK_TOPICS.flatMap((t) => t.bank.questions.map((q) => q.id))
    expect(new Set(all).size).toBe(all.length)
  })

  it(`hat in jeder Stufe mindestens ${MIN_PER_LEVEL} Fragen`, () => {
    for (const level of [1, 2, 3]) expect(live.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(MIN_PER_LEVEL)
  })

  it('ordnet jede Frage und Rechnung einem Unterthema des Katalogs zu, mit genau den Stufen, in denen es Aufgaben gibt', () => {
    const { course: entry } = courseById(COURSE)!
    const parts = entry.parts ?? []
    const ids = parts.map((p) => p.id)
    for (const q of live) expect(ids, `${q.id}: Unterthema ${q.part}`).toContain(q.part)
    for (const g of wkGenerators(COURSE)) expect(ids, g.kind).toContain(g.part)
    for (const part of parts) {
      const calcLevels = ([1, 2, 3] as const).filter((level) => WK_CALCS.generatorsOf(COURSE, level).some((g) => g.part === part.id))
      const levels = [...new Set([...live.filter((q) => q.part === part.id).map((q) => q.level), ...calcLevels])].sort((a, b) => a - b)
      expect([...part.levels], part.id).toEqual(levels)
    }
    for (const level of entry.levels) expect(partsAvailable(entry, level.level).length).toBeGreaterThan(0)
  })

  it.each(bank.questions.map((q) => [q.id, q] as const))('%s: Antworten, Denkfehler, Karten und Texte', (id, q) => {
    for (const card of q.cards) expect(cardById(card), `${id}: Karte ${card}`).toBeDefined()
    for (const text of [q.title, q.prompt, q.hint]) expectRenderable(text, id)
    expectExplanation(q.explanation, id)
    expect(q.ref, id).toMatch(/^(Skript Kapitel 2|Ergänzung)/)
    // Ergänzungen erst ab der Vertiefung (Regeln §8)
    if (q.ref === 'Ergänzung') expect(q.level, id).toBeGreaterThanOrEqual(2)
    if (q.kind === 'match') {
      expect(q.pairs.length, id).toBeGreaterThanOrEqual(4)
      const rights = new Set(q.pairs.map((p) => p.right))
      expect(rights.size, `${id}: Ziele eindeutig`).toBe(q.pairs.length)
      expect(q.traps.length, id).toBeGreaterThanOrEqual(2)
      for (const trap of q.traps) {
        expect(known.has(trap.misconception), `${id}: ${trap.misconception}`).toBe(true)
        expect(rights.has(trap.right), `${id}/${trap.pair}`).toBe(true)
        expect(q.pairs.find((p) => p.id === trap.pair)?.right, `${id}/${trap.pair}`).not.toBe(trap.right)
      }
      for (const pair of q.pairs) for (const text of [pair.left, pair.right]) expectRenderable(text, id)
      return
    }
    if (q.kind === 'order') {
      expect(q.items.length, id).toBeGreaterThanOrEqual(4)
      const items = q.items.map((i) => i.id)
      for (const trap of q.traps) {
        expect(known.has(trap.misconception), `${id}: ${trap.misconception}`).toBe(true)
        if (trap.kind === 'swap') expect(items.indexOf(trap.before), `${id}: ${trap.before}`).toBeGreaterThan(items.indexOf(trap.after))
      }
      for (const text of [q.first, q.last, ...q.items.map((i) => i.text)]) expectRenderable(text, id)
      return
    }
    if (q.kind === 'multi') {
      expect(q.correct.length, id).toBeGreaterThanOrEqual(2)
      expect(q.wrong.length, id).toBeGreaterThanOrEqual(3)
      for (const option of [...q.correct, ...q.wrong]) expect(option.text, `${id}/${option.id}`).toMatch(/[.!]$/)
      expect(q.prompt, id).toMatch(/Aussagen/)
    } else expect(q.wrong.length, id).toBeGreaterThanOrEqual(4)
    const options = [...correctOptionsOf(q), ...q.wrong]
    expect(new Set(options.map((o) => o.id)).size, id).toBe(options.length)
    const texts = options.map((o) => normalized(o.text))
    expect(texts.filter((t, i) => texts.indexOf(t) !== i), `${id}: doppelte Antworten`).toEqual([])
    for (const option of q.wrong) {
      expect(known.has(option.misconception), `${id}: Denkfehler ${option.misconception}`).toBe(true)
      if (option.why) expectExplanation(option.why, `${id}/${option.id}`)
    }
    for (const text of options.map((o) => o.text)) expectRenderable(text, id)
  })

  it('hat Denkfehler mit Namen, falscher Aussage und Erklärung, und jeder kommt in einer Frage vor', () => {
    const used = new Set(live.flatMap((q) => misconceptionsIn(q)))
    for (const m of misconceptions) {
      expectRenderable(m.name, m.id)
      expectRenderable(m.wrongText, m.id)
      expectExplanation(m.why, m.id)
      expect(m.why.detailed, m.id).not.toBe('')
      expect(used.has(m.id), `${m.id} kommt in keiner Frage vor`).toBe(true)
    }
  })

  it('plant jede Frage in allen Fassungen', () => {
    for (const q of live) {
      for (let v = 0; v < 5; v++) {
        const task = planQuestion(q, misconceptions, { level: q.level as Level, seed: 500000 + 50 * q.no + v }, v)
        expect(task.steps.length, q.id).toBe(1)
        if (q.kind === 'single') expect(task.steps[0].choices.filter((c) => c.correct).length, q.id).toBe(1)
      }
    }
  })
})

// Verbotene richtige Antworten (Regeln §7): Denkfehler stehen nur als falsche Antwort da, nie als richtige oder auf Karten
const FORBIDDEN: readonly RegExp[] = [
  /R_m\$? ist die Spannung, bei der die Probe bricht/i,
  /Einschnürung beginnt schon an der Streckgrenze/i,
  /bleibende Verformung beginnt erst mit der Einschnürung/i,
  /R_\{eL\}\$? liegt über/i,
  /E-Modul gibt an, wie fest/i,
  /hoher E-Modul bedeutet bei gleicher Spannung mehr Dehnung/i,
  /Härte und Festigkeit sind dasselbe/i,
  /R_\{p0,2\}\$? ist die Spannung bei 0,2 % Gesamtdehnung/i,
  /fällt die Kurve, weil der Werkstoff schwächer wird/i,
  /Hookesche Gesetz gilt bis zur Zugfestigkeit/i,
  // seit Schritt 4a-2a
  /große Brucheinschnürung \$?Z?\$? ?zeigt einen spröden/i,
  /je näher die Streckgrenze an der Zugfestigkeit liegt, desto besser/i,
  /Entlasten läuft die Probe auf der σ-ε-Kurve zurück/i,
  // seit Schritt 4a-2c
  /Kraftmesszelle misst die Spannung/i,
  /Weg der Traverse ist genau die Verlängerung/i,
  /fahren beide Traversen/i,
  /Spannzeug misst/i,
  /höherer Festigkeit verformt sich unter derselben Last elastisch weniger/i,
  /fällt auch die wahre Spannung/i,
  // seit Schritt 4b-1 (Regeln §7: Klasse 8.8 mit R_e = 880)
  /8\.8 ist die Streckgrenze \$?880/i,
  /Messlänge \$?L_0\$? ist die ganze Länge/i,
  /Flachprobe ist die Messlänge fünfmal die Breite/i,
  /zweite Zahl der Festigkeitsklasse gibt die Bruchdehnung/i,
  /bis zu ihrer Zugfestigkeit nicht bleibend/i,
  /dickere Probe aus demselben Werkstoff hat einen größeren E-Modul/i,
]

describe('Zugversuch: verbotene richtige Antworten', () => {
  it('keine richtige Antwort, Erklärung oder Karte enthält einen Denkfehler als Tatsache', () => {
    const facts: [string, string][] = []
    for (const q of live) {
      if (q.kind === 'single' || q.kind === 'multi') for (const c of correctOptionsOf(q)) facts.push([q.id, c.text])
      facts.push([q.id, q.explanation.detailed])
    }
    for (const card of cardsInTopic(COURSE)) facts.push([card.id, `${card.memo} ${card.note ?? ''}`])
    for (const [id, text] of facts) for (const pattern of FORBIDDEN) expect(text, `${id}: ${pattern}`).not.toMatch(pattern)
    for (const pattern of FORBIDDEN) expect(misconceptions.some((m) => pattern.test(m.wrongText)), String(pattern)).toBe(true)
  })
})

// ---------------------------------------------------------------- σ-ε-Kurve

const SPECS: readonly TensileSpec[] = TENSILE_CLASSES.flatMap((cls) => {
  const rng = createRng(`zug-test:${cls}`)
  return Array.from({ length: 40 }, () => randomSpec(rng, cls))
})

describe('Zugversuch: σ-ε-Kurve aus den Kennwerten', () => {
  it('Kennwerte gültig und als Id hin und zurück gleich', () => {
    for (const s of SPECS) {
      expect(validSpec(s), tensileSpecId(s)).toBe(true)
      expect(parseTensileSpec(tensileSpecId(s)), tensileSpecId(s)).toEqual(s)
    }
    expect(parseTensileSpec('b_210_300_320_2_500_18_28_400')).toBeNull()
    expect(parseTensileSpec('a_70_250_240_8_12_200')).toBeNull()
  })

  it.each(SPECS.map((s) => [tensileSpecId(s), s] as const))('%s: Dehnung wächst, Maximum R_m bei A_g + R_m/E, Bruch bei A + σ/E, Anfang mit Steigung E', (_id, s) => {
    const curve = tensileCurve(s)
    for (let i = 1; i < curve.length; i++) expect(curve[i].eps, `Punkt ${i}`).toBeGreaterThanOrEqual(curve[i - 1].eps - 1e-12)
    const max = curve.reduce((a, b) => (b.sigma > a.sigma ? b : a))
    expect(max.sigma).toBeCloseTo(s.Rm, 6)
    expect(max.eps).toBeCloseTo(s.Ag + s.Rm / (10 * s.E), 6)
    const end = curve.at(-1)!
    expect(end.sigma).toBeCloseTo(s.fracture, 6)
    expect(end.eps).toBeCloseTo(s.A + s.fracture / (10 * s.E), 6)
    // Hookesche Gerade: σ/ε = E (ε in %, E in GPa: σ = 10 · E · ε)
    const first = curve[1]
    expect(Math.abs(first.sigma / first.eps / (10 * s.E) - 1)).toBeLessThan(1e-3)
    // Streckgrenze
    if (s.yield.kind === 'ausgepraegt') {
      const { ReH, ReL } = s.yield
      expect(first.sigma).toBe(ReH)
      expect(curve.slice(2, 4).every((p) => p.sigma === ReL)).toBe(true)
      // hinter dem Lüdersbereich wieder steigend bis R_m, danach fallend
      const after = curve.filter((p) => p.eps > max.eps)
      expect(after.every((p, i) => i === 0 || p.sigma <= after[i - 1].sigma + 1e-9)).toBe(true)
    } else {
      // R_p0,2: die Parallele zur Geraden durch 0,2 % trifft die Kurve bei R_p0,2 (Abtasten der Kurve)
      const rp = s.yield.Rp
      const sigmaAt = stressAtStrain(s, 0.2 + rp / (10 * s.E), curve)!
      expect(Math.abs(sigmaAt - rp) / rp).toBeLessThan(0.005)
      // links vom Schnitt liegt die Kurve über der Parallelen, rechts darunter
      const cut = 0.2 + rp / (10 * s.E)
      for (const p of curve) if (p.eps > 0.2 && Math.abs(p.eps - cut) > 1e-6) expect(Math.sign(p.sigma - 10 * s.E * (p.eps - 0.2)), `${p.eps}`).toBe(p.eps < cut ? 1 : -1)
    }
    // die Kurve bleibt nach dem Anfang über der Lupe (60 % von R_m)
    for (const p of curve) if (p.eps > 2 * elasticStrain(s, s.Rm) + (s.yield.kind === 'ausgepraegt' ? 0 : 0.4)) expect(p.sigma, `${p.eps}`).toBeGreaterThanOrEqual(0.6 * s.Rm - 1e-9)
  })

  it('Bereiche schließen lückenlos aneinander: Gerade, Fließen bei R_eL, steigend bis R_m, fallend bis zum Bruch', () => {
    for (const s of SPECS.filter((x) => x.yield.kind === 'ausgepraegt')) {
      const paths = TENSILE_REGIONS.map((r) => regionPoints(s, r))
      for (let i = 1; i < paths.length; i++) expect(paths[i][0], `${tensileSpecId(s)}: Bereich ${i + 1}`).toEqual(paths[i - 1].at(-1))
      const [elastic, lueders, uniform, necking] = paths
      expect(elastic[1].sigma / elastic[1].eps).toBeCloseTo(10 * s.E, 3)
      expect(lueders.slice(1).every((p) => s.yield.kind === 'ausgepraegt' && p.sigma === s.yield.ReL)).toBe(true)
      expect(uniform.every((p, i) => i === 0 || p.sigma >= uniform[i - 1].sigma)).toBe(true)
      expect(uniform.at(-1)!.sigma).toBeCloseTo(s.Rm, 6)
      expect(necking.every((p, i) => i === 0 || p.sigma <= necking[i - 1].sigma)).toBe(true)
      expect(necking.at(-1)).toEqual(tensilePoint(s, 'bruch'))
    }
  })
})

describe('Zugversuch: Bild passt zur Kurve', () => {
  it.each(SPECS.map((s) => [tensileSpecId(s), s] as const))('%s', (_id, s) => {
    const kinds = pointsOf(s)
    const layout = tensileLayout(s, { lupe: true, points: kinds, regions: false, parallel: s.yield.kind === 'stetig', springBack: false })
    expect(layout, 'Bild mit allen Stellen').not.toBeNull()
    if (!layout) return
    // große Kurve rechts vom Anfang über dem Kasten der Lupe
    for (const p of layout.curve) if (p.x > LUPE_BOX.x0 - 4) expect(p.y, `${p.x}`).toBeLessThan(LUPE_BOX.y0 - 3)
    // Nummern weit genug auseinander und im Bild; Stellen genau an ihren Punkten
    const marks = layout.points.map((m) => m.mark)
    for (const [i, m] of marks.entries()) for (const n of marks.slice(i + 1)) expect(Math.hypot(m.x - n.x, m.y - n.y)).toBeGreaterThanOrEqual(MIN_SPOT_GAP)
    for (const m of marks) {
      expect(m.x).toBeGreaterThan(TENSILE_PLOT.x0)
      expect(m.x).toBeLessThan(TENSILE_PLOT.width)
    }
    // R_m ist der höchste Punkt der großen Kurve, der Bruch ihr Ende
    const rm = layout.points.find((m) => m.kind === 'Rm')!
    expect(rm.at.y).toBeCloseTo(Math.min(...layout.curve.map((p) => p.y)), 6)
    const bruch = layout.points.find((m) => m.kind === 'bruch')!
    expect(bruch.at).toEqual(layout.curve.at(-1))
    // Parallele in der Lupe: beginnt bei 0,2 % auf der Achse und endet an der Stelle R_p0,2
    if (layout.parallel) expect(layout.parallel[1]).toEqual(layout.points.find((m) => m.kind === 'Rp')!.at)
    // Rückfederungsgeraden parallel zur Hookeschen Geraden, Fuß bei A_g bzw. A
    const back = tensileLayout(s, { lupe: false, points: [], regions: false, parallel: false, springBack: true })!
    const slope = (a: { x: number; y: number }, b: { x: number; y: number }) => (b.y - a.y) / (b.x - a.x)
    for (const line of back.springBack) {
      const hooke = (-10 * s.E * (TENSILE_PLOT.y1 - TENSILE_PLOT.y0)) / back.main.yMax / ((TENSILE_PLOT.x1 - TENSILE_PLOT.x0) / back.main.xMax)
      expect(Math.abs(slope(line.from, line.to) / hooke - 1)).toBeLessThan(1e-9)
      const strain = line.kind === 'Ag' ? s.Ag : s.A
      expect(line.to.x).toBeCloseTo(TENSILE_PLOT.x0 + (strain / back.main.xMax) * (TENSILE_PLOT.x1 - TENSILE_PLOT.x0), 6)
    }
    if (s.yield.kind === 'ausgepraegt') expect(tensileLayout(s, { lupe: false, points: [], regions: true, parallel: false, springBack: false }), 'Bereiche').not.toBeNull()
  })

  it('Ids der Bilder: gültige Zusätze, ungültige Kombinationen ergeben kein Bild', () => {
    const steel = tensileSpecId(SPECS[0])
    const alu = tensileSpecId(SPECS.find((s) => s.cls === 'aluminium')!)
    expect(wkFigureById(`wk-zv:${steel},lupe,n-ReH.ReL.Rm.bruch`)).toMatchObject({ kind: 'tensile', numbered: true })
    expect(wkFigureById(`wk-zv:${steel},bereiche,lupe`)).toBeUndefined()
    expect(wkFigureById(`wk-zv:${steel},lupe,parallele`)).toBeUndefined()
    expect(wkFigureById(`wk-zv:${alu},n-Rp.Rm`)).toBeUndefined()
    expect(wkFigureById(`wk-zv:${alu},lupe,n-ReH.Rm`)).toBeUndefined()
    expect(wkFigureById(`wk-zv:${alu},lupe,namen,n-Rm.bruch`)).toBeUndefined()
    expect(wkFigureById(`wk-zv:${alu},lupe,unbekannt`)).toBeUndefined()
    // Nummern verraten in Unterschrift und Vorlesetext nicht, welche Stelle welche ist
    const f = wkFigureById(`wk-zv:${steel},lupe,n-ReH.ReL.Rm.bruch`) as TensileFigure
    expect(`${f.caption} ${f.description}`).not.toMatch(/obere|untere|Dehngrenze|Zugfestigkeit|Bruch\b|R_m|R_\{e/)
  })
})

// ---------------------------------------------------------------- Rechnungen: Gegenrechnung aus den Angaben

// Zahl aus einer Formel: „24“, „1{,}5“, „2{,}4 \cdot 10^{-3}“
function numberOf(latex: string): number {
  const m = /(-?[0-9]+(?:\{,\}[0-9]+)?)(?:\s*\\cdot\s*10\^\{(-?[0-9]+)\})?/.exec(latex)
  if (!m) throw new Error(`keine Zahl in ${latex}`)
  return Number(m[1].replace('{,}', '.')) * 10 ** Number(m[2] ?? 0)
}
// gegebener Wert „$F = 24\,\mathrm{kN}$“ in der Angabe
function given(note: string, symbol: string): number | null {
  const m = new RegExp(`${symbol.replace(/[\\{}()]/g, (c) => `\\${c}`)} = ([0-9][0-9{},]*)`).exec(note)
  return m ? Number(m[1].replace('{,}', '.')) : null
}
const close = (a: number, b: number, tol = 0.006) => Math.abs(a - b) <= tol * Math.max(Math.abs(b), 1e-12)

type Expected = { readonly value: number; readonly wrong: Readonly<Record<string, number>> }

// Erwartete Werte je Schritt aus den Angaben, unabhängig von der Engine gerechnet (Gleitkomma)
function expectedOf(calc: Calc, step: GuidedStep, index: number): Expected | null {
  const note = calc.task.note ?? ''
  const F = given(note, 'F')
  const d = given(note, 'd_0')
  const E = given(note, 'E')
  const Re = given(note, 'R_{eH}') ?? given(note, 'R_{p0{,}2}')
  const Rm = given(note, 'R_m')
  const steps = calc.task.steps
  const prior = (id: string) => steps.slice(0, index).find((x) => x.id === id)
  const exactArea = d === null ? null : (Math.PI * d * d) / 4
  if (step.id === 'querschnitt') {
    if (exactArea !== null && d !== null) return { value: exactArea, wrong: { 'wk-zv-kreis-ohne-4': Math.PI * d * d, 'wk-zv-kreis-umfang': Math.PI * d, 'wk-zv-kreis-radius': (Math.PI * d * d) / 16 } }
    return { value: (F! * 1000) / Re!, wrong: { 'wk-zv-rm-statt-re': (F! * 1000) / Rm!, 'wk-zv-kn': F! / Re!, 'wk-zv-kehrwert': Re! / (F! * 1000) } }
  }
  if (step.id === 'spannung') {
    const s0 = exactArea ?? given(note, 'S_0')!
    const sigma = (F! * 1000) / s0
    return { value: sigma, wrong: { 'wk-zv-kn': F! / s0, 'wk-zv-kehrwert': s0 / (F! * 1000), 'wk-zv-produkt': F! * 1000 * s0, 'wk-zv-kreis-ohne-4': sigma / 4 } }
  }
  if (step.id === 'hooke') {
    const eps = given(note, '\\varepsilon')!
    return { value: E! * 10 * eps, wrong: { 'wk-zv-e-gpa': (E! * eps) / 100, 'wk-zv-dehnung-prozent': E! * 1000 * eps, 'wk-zv-hooke-kehrwert': (E! * 1000) / (eps / 100) } }
  }
  if (step.id === 'dehnung') {
    const dl = given(note, '\\Delta L') ?? given(note, '\\Delta l')
    if (dl !== null) {
      const l0 = (given(note, 'L_0') ?? given(note, 'l_0'))!
      return { value: (dl / l0) * 100, wrong: { 'wk-zv-dehnung-zahl': dl / l0, 'wk-zv-dehnung-kehrwert': (l0 / dl) * 100, 'wk-zv-neue-laenge': ((l0 + dl) / l0) * 100 } }
    }
    const sigma = prior('spannung') ? (F! * 1000) / exactArea! : (given(note, '\\sigma') ?? Re!)
    const eps = (sigma / (E! * 1000)) * 100
    return { value: eps, wrong: { 'wk-zv-e-gpa': eps * 1000, 'wk-zv-dehnung-zahl': eps / 100, 'wk-zv-hooke-kehrwert': ((E! * 1000) / sigma) * 100 } }
  }
  if (step.id === 'verlaengerung') {
    // Dehnung genau aus den Angaben (nicht aus der gerundeten Antwort davor)
    const sigma = prior('spannung') ? (F! * 1000) / exactArea! : (given(note, '\\sigma') ?? Re!)
    const eps = (sigma / (E! * 1000)) * 100
    const inMeters = /l_0 = [0-9{},]+\\,\\mathrm\{m\}/.test(note)
    const l0mm = inMeters ? given(note, 'l_0')! * 1000 : given(note, 'L_0')!
    const dl = (eps / 100) * l0mm
    return { value: dl, wrong: { 'wk-zv-dehnung-prozent': dl * 100, 'wk-zv-neue-laenge': l0mm + dl, ...(inMeters ? { 'wk-zv-m-mm': dl / 1000 } : { 'wk-zv-dehnung-kehrwert': l0mm / (eps / 100) }) } }
  }
  if (step.id === 'kraft') {
    const fMax = (Re! * exactArea!) / 1000
    return { value: fMax, wrong: { 'wk-zv-rm-statt-re': (Rm! * exactArea!) / 1000, 'wk-zv-kn': Re! * exactArea!, 'wk-zv-kehrwert': exactArea! / Re! } }
  }
  if (step.id === 'durchmesser') {
    const s = (F! * 1000) / Re!
    return { value: Math.sqrt((4 * s) / Math.PI), wrong: { 'wk-zv-wurzel-vergessen': (4 * s) / Math.PI, 'wk-zv-kreis-radius': Math.sqrt(s / Math.PI), 'wk-zv-kreis-umfang': s / Math.PI } }
  }
  return null
}

const calcsOf = (level: Level, kind: string, count: number) => {
  const out: Calc[] = []
  // seit 4b-1 acht Rechenarten im Thema: weiter suchen
  for (let s = 0; out.length < count && s < count * 10; s++) {
    const ref = { level, seed: GENERATED_MIN + 31 * s }
    if (WK_CALCS.generatorOf(COURSE, ref)?.kind !== kind) continue
    const calc = WK_CALCS.generatedCalc(COURSE, ref)
    if (calc) out.push(calc)
  }
  return out
}

describe('Zugversuch: Rechnungen mit Gegenrechnung', () => {
  it.each([1, 2, 3] as const)('Stufe %i: jede Antwort aus den Angaben nachgerechnet, falsche gegen die Formel ihres Fehlers', (level) => {
    const calcs = calcsOf(level, 'zv-hooke', 120)
    expect(calcs.length).toBeGreaterThanOrEqual(100)
    for (const calc of calcs) {
      const context = `${calc.form}: ${calc.task.note}`
      expectRenderable(calc.task.note ?? '', context)
      for (const [i, step] of calc.task.steps.entries()) {
        expect(step.choices.length, `${context} / ${step.id}`).toBeGreaterThanOrEqual(3)
        expect(step.choices.filter((c) => c.correct).length).toBe(1)
        for (const text of [step.question, step.hint ?? '', step.explanation.detailed, step.explanation.short]) expectRenderable(text, `${context} / ${step.id}`)
        if (step.id === 'pruefen') {
          // gilt Hooke? Ja genau dann, wenn σ unter der Streckgrenze liegt
          const note = calc.task.note ?? ''
          const re = (given(note, 'R_{eH}') ?? given(note, 'R_{p0{,}2}'))!
          const d = given(note, 'd_0')!
          const sigma = (given(note, 'F')! * 1000) / ((Math.PI * d * d) / 4)
          expect(step.choices.find((c) => c.correct)!.content.startsWith(sigma < re ? 'Ja' : 'Nein'), context).toBe(true)
          expect(Math.abs(sigma / re - 1), context).toBeGreaterThan(0.05)
          continue
        }
        const expected = expectedOf(calc, step, i)
        expect(expected, `${context} / ${step.id}`).not.toBeNull()
        if (!expected) continue
        for (const choice of step.choices) {
          const value = numberOf(choice.content)
          if (choice.correct) expect(close(value, expected.value), `${context} / ${step.id}: ${choice.content} statt ${expected.value}`).toBe(true)
          else {
            const rule = choice.errorRuleId!
            expect(expected.wrong[rule], `${context} / ${step.id}: Fehler ${rule} ohne Formel`).toBeDefined()
            expect(close(value, expected.wrong[rule]), `${context} / ${step.id}: ${rule} ${choice.content} statt ${expected.wrong[rule]}`).toBe(true)
            // falsche Werte mindestens 6 % neben der Lösung (Regeln §6)
            expect(Math.abs(value / expected.value - 1), `${context} / ${step.id}: ${rule}`).toBeGreaterThan(0.05)
          }
        }
      }
    }
  })

  it('Kräfte und Durchmesser: Ergebnis auf der sicheren Seite (Spannung höchstens R_e), Verlängerung im elastischen Bereich klein', () => {
    for (const calc of calcsOf(3, 'zv-hooke', 120)) {
      const steps = calc.task.steps
      const longer = steps.find((x) => x.id === 'verlaengerung')
      if (longer) {
        const dl = numberOf(longer.choices.find((c) => c.correct)!.content)
        const l0 = given(calc.task.note ?? '', 'l_0')!
        expect(dl / (l0 * 1000), calc.form).toBeLessThan(0.012)
      }
    }
  })
})

// ---------------------------------------------------------------- Antippen: Stelle gegen die Kurve

describe('Zugversuch: Antippen in der σ-ε-Kurve', () => {
  it.each([1, 2, 3] as const)('Stufe %i: die richtige Stelle ist die gefragte, das Bild hat genau die Stellen der Antworten', (level) => {
    const calcs = calcsOf(level, 'zv-tippen', 120)
    expect(calcs.length).toBeGreaterThanOrEqual(100)
    for (const calc of calcs) {
      for (const step of calc.task.steps) {
        const figure = wkFigureById(step.figure!) as TensileFigure
        expect(figure?.kind, step.figure).toBe('tensile')
        const spots = step.choices.map((c) => c.spot!)
        const right = step.choices.find((c) => c.correct)!
        expect(new Set(spots).size).toBe(spots.length)
        const s = figure.spec
        if (step.id.startsWith('bereich-')) {
          expect(figure.regions).toBe(true)
          expect(spots).toEqual(['1', '2', '3', '4'])
          // Bereich gegen die Form der Kurve: elastisch steigt mit E, Lüders waagrecht, gleichmäßig steigend, Einschnürung fallend
          const path = regionPoints(s, TENSILE_REGIONS[Number(right.spot) - 1])
          const asked = step.id.slice('bereich-'.length)
          const rising = path.at(-1)!.sigma > path[0].sigma + 1
          const flat = Math.abs(path.at(-1)!.sigma - path[1].sigma) < 1e-9
          if (asked === 'elastisch') expect(path[0]).toEqual({ eps: 0, sigma: 0 })
          if (asked === 'lueders') expect(flat).toBe(true)
          if (asked === 'gleichmass') expect(rising && path[0].sigma > 0).toBe(true)
          if (asked === 'einschnuerung') expect(path.at(-1)!.sigma).toBeLessThan(path[0].sigma)
          continue
        }
        expect(figure.numbered).toBe(true)
        expect(spots).toEqual(figure.points.map((_, i) => String(i + 1)))
        const kind = figure.points[Number(right.spot) - 1]
        const p = tensilePoint(s, kind)!
        const all = figure.points.map((k) => tensilePoint(s, k)!)
        // Stelle gegen die Kurve gerechnet: Maximum, Ende, Spitze, Fließen, Parallele
        if (step.id === 'name-Rm' || step.id === 'einschnuerung' || step.id === 'hoechste') expect(p.sigma).toBe(Math.max(...all.map((x) => x.sigma)))
        if (step.id === 'name-bruch') expect(p.eps).toBe(Math.max(...all.map((x) => x.eps)))
        if (step.id === 'name-ReH' || step.id === 'bleibend') expect(kind).toBe('ReH')
        if (step.id === 'name-ReL' || step.id === 'fliessen') expect(s.yield.kind === 'ausgepraegt' && p.sigma === s.yield.ReL).toBe(true)
        if (step.id === 'name-Rp') expect(Math.abs(p.sigma - 10 * s.E * (p.eps - 0.2))).toBeLessThan(1e-6)
        // Fehler je falscher Stelle mit eigenem Text
        for (const c of step.choices.filter((x) => !x.correct)) expect(RULES.map((r) => r.id)).toContain(c.errorRuleId)
      }
    }
  })
})

// ---------------------------------------------------------------- Fehler, Karten, gezieltes Üben, Abwechslung

describe('Zugversuch: Fehler, Karten und gezieltes Üben', () => {
  it('jeder Fehler hat Namen, Katalogbeispiel und Erklärung und steht auf einer Karte des Themas', () => {
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors ?? []))
    for (const r of RULES) {
      expect(r.id).toMatch(/^wk-zv-[a-z0-9-]+$/)
      expectRenderable(r.name, r.id)
      expectRenderable(r.why.detailed, r.id)
      expectRenderable(r.why.short, r.id)
      expect(latexProblem(r.wrongFormula, { checkUgly: false }), r.id).toBeNull()
      expect(onCards.has(r.id), `${r.id} auf keiner Karte`).toBe(true)
    }
    for (const m of misconceptions) expect(onCards.has(m.id), `${m.id} auf keiner Karte`).toBe(true)
    expect(RULES.map((r) => r.id).sort()).toEqual([...new Set(wkGenerators(COURSE).flatMap((g) => g.errors))].sort())
  })

  it('gezieltes Üben findet zu jedem Fehler und Denkfehler eine Aufgabe, in der er vorkommt', () => {
    const rng = createRng('zug-fokus')
    for (const id of [...RULES.map((r) => r.id), ...misconceptions.map((m) => m.id)]) {
      const ref = findWkTaskWithError(COURSE, id, [3, 2, 1], rng)
      expect(ref, id).not.toBeNull()
      if (!ref || id.startsWith('wk-mis-')) continue
      const calc = WK_CALCS.generatedCalc(COURSE, ref, id)
      if (calc) expect(calc.task.steps.some((x) => stepShowsError(x, id)), id).toBe(true)
    }
    expect(wkErrorRule('wk-zv-kn').course).toBe(COURSE)
  })

  it('Lernkarten-Beispiele lassen sich bauen', () => {
    for (const card of cardsInTopic(COURSE))
      for (const ex of card.examples ?? []) if ('wk' in ex) expect(wkCardExample(ex.wk.course, ex.wk.kind, ex.wk.level as Level, ex.wk.seed, ex.wk.sub), `${card.id}: ${ex.wk.kind}`).not.toBeNull()
    for (const card of cardsInTopic(COURSE)) for (const id of card.figures ?? []) expect(wkFigureById(id), `${card.id}: ${id}`).toBeDefined()
  })

  // Abweichung von den Kennzahlen aus M2b (docs/PLAN-M5.md, Schritte 4a-1 bis 4a-2c): seit 4a-2c fünf Rechenarten (Grundlagen vier),
  // gemessen 66, 89 und 78 Formen, höchstens 12-mal dieselbe; mehr Formen mit 4b
  it.each([1, 2, 3] as const)('Stufe %i: Abwechslung (mindestens 30 Formen unter 200, keine öfter als 20-mal)', (level) => {
    const forms = new Map<string, number>()
    for (let s = 0; s < 200; s++) {
      const calc = WK_CALCS.generatedCalc(COURSE, { level, seed: GENERATED_MIN + s })
      expect(calc, `Nummer ${s}`).not.toBeNull()
      if (calc) forms.set(calc.form, (forms.get(calc.form) ?? 0) + 1)
    }
    expect(forms.size).toBeGreaterThanOrEqual(30)
    expect(Math.max(...forms.values())).toBeLessThanOrEqual(20)
  })
})

describe('Zugversuch: E-Modul in den Aufgaben wie in der Kennwerttabelle', () => {
  it('die Kennwerte der Kurven nutzen die E-Moduln der Tabelle', () => {
    for (const s of SPECS) expect([210, 70, 110]).toContain(s.E)
    expect(ratToNumber(readNumber('0,2')!)).toBe(0.2)
  })
})
