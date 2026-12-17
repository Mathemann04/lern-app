import { describe, expect, it } from 'vitest'
import { courseById, partsAvailable } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { GuidedStep } from '../guided/types.ts'
import type { Calc } from '../quiz/calc.ts'
import { GENERATED_MIN, QUESTION_NO_MAX } from '../quiz/numbers.ts'
import { planQuestion } from '../quiz/plan.ts'
import { type Explanation, correctOptionsOf, misconceptionsIn } from '../quiz/types.ts'
import { createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { WK_CALCS, WK_TOPICS, wkCardExample, wkCourseEngine, wkGenerators } from './engine.ts'
import { WK_ERROR_RULES, wkErrorRule } from './errorRules.ts'
import { type LeverFigure, wkFigureById } from './figures.ts'
import { findWkTaskWithError } from './focus.ts'
import { LEVER_SYSTEMS, MIN_ARM, leverCases, structureCases } from './generators/hebel.ts'
import { diagramOf, eutecticStructure, phaseSystemById, stateAt } from './phaseDiagram.ts'

// Prüfung des Themas „Hebelgesetz und Gefüge“ (M5 Schritt 3a-1): Fragensammlung nach den Regeln von Chemie, Rechnungen mit
// unabhängiger Gegenrechnung (Hebel aus den Zahlen des Bilds, Enden der Konode durch Abtasten der Waagrechten im Diagramm,
// Gefügeanteile gegen die Diagramm-Engine), jede falsche Antwort gegen die Formel ihres Rechenfehlers (Katalogbeispiele),
// jeder Fehler auf einer Karte, gezieltes Üben, Abwechslung und verbotene richtige Antworten (Regeln §7).

const COURSE = 'wk-hebelgesetz'
const topic = WK_TOPICS.find((t) => t.bank.course === COURSE)!
const { bank, misconceptions } = topic
const known = new Set(misconceptions.map((m) => m.id))
const live = bank.questions.filter((q) => !bank.retired.includes(q.no))
const RULES = WK_ERROR_RULES.filter((r) => r.course === COURSE)

// seit Schritt 3a-2 fünfzehn Wissensfragen je Stufe (docs/PLAN-M5.md)
const MIN_PER_LEVEL = 15

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN(?![A-Z0-9])|\[object|null/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(segment.latex, `${context}: Befehl ohne Backslash`).not.toMatch(/(?<!\\)\b(approx|cdot|frac|mathrm|text|alpha|beta|max)\b/)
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

describe('Hebelgesetz: Fragensammlung', () => {
  it('hat Ids nach den Regeln, eindeutige Nummern und Denkfehler mit Vorsilbe wk-mis-hb-', () => {
    const ids = bank.questions.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^wk-hb-[a-z0-9-]{1,34}$/)
    for (const q of bank.questions) {
      expect(q.no, q.id).toBeLessThanOrEqual(QUESTION_NO_MAX)
      expect(Math.floor(q.no / 100), `${q.id}: Nummer passt zur Stufe`).toBe(q.level)
    }
    expect(new Set(bank.questions.map((q) => q.no)).size).toBe(bank.questions.length)
    for (const m of misconceptions) expect(m.id).toMatch(/^wk-mis-hb-[a-z0-9-]+$/)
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
    expect(q.ref, id).toMatch(/^(Skript Kapitel 5|Ergänzung)/)
    if (q.kind === 'match') {
      expect(q.pairs.length, id).toBeGreaterThanOrEqual(4)
      const rights = new Set(q.pairs.map((p) => p.right))
      expect(rights.size, `${id}: Ziele eindeutig`).toBe(q.pairs.length)
      expect(q.traps.length, id).toBeGreaterThanOrEqual(2)
      for (const trap of q.traps) {
        expect(known.has(trap.misconception), `${id}: ${trap.misconception}`).toBe(true)
        expect(rights.has(trap.right), `${id}/${trap.pair}`).toBe(true)
        expect(q.pairs.find((p) => p.id === trap.pair)?.right, `${id}/${trap.pair}`).not.toBe(trap.right)
        if (trap.why) expectExplanation(trap.why, `${id}/${trap.pair}`)
      }
      for (const pair of q.pairs) for (const text of [pair.left, pair.right]) expectRenderable(text, id)
      return
    }
    if (q.kind === 'order') {
      expect(q.items.length, id).toBeGreaterThanOrEqual(4)
      const order = q.items.map((i) => i.id)
      expect(q.traps.length, id).toBeGreaterThanOrEqual(1)
      for (const trap of q.traps) {
        expect(known.has(trap.misconception), `${id}: ${trap.misconception}`).toBe(true)
        if (trap.kind === 'swap') expect(order.indexOf(trap.before), `${id}: ${trap.before}`).toBeGreaterThan(order.indexOf(trap.after))
        if (trap.why) expectExplanation(trap.why, id)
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
  /Eutektikum ist eine (eigene,? )?(dritte )?Phase/i,
  /Anteil der Phase α ist gleich dem Anteil der primären/i,
  /Arm zum Ende einer Phase gibt ihren Anteil/i,
  /von jeder immer die Hälfte/i,
  /Hebelgesetz gibt an, wie viel B/i,
  /Gewichtsprozent und Atomprozent sind dieselbe/i,
  /Löslichkeit im Festen steigt beim Abkühlen/i,
  /Jede Legierung eines eutektischen Systems enthält/i,
  /Eutektikum erstarrt als Erstes/i,
  // seit Schritt 3b-2: Festigkeit über der Zusammensetzung
  /macht einen Mischkristall weicher/i,
  /nie fester als das festere/i,
  /Festigkeit am kleinsten/i,
  /steigt .*auch die Bruchdehnung/i,
  /verbessern die elektrische Leitfähigkeit/i,
  /fein oder grob ist, ändert/i,
]

describe('Hebelgesetz: verbotene richtige Antworten', () => {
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

// ---------------------------------------------------------------- Lagen der Legierung

describe('Hebelgesetz: Lagen aus dem Diagramm', () => {
  // Grenze des Felds auf der Waagrechten durch den Punkt, unabhängig von den Linien: in 0,01-%-Schritten abtasten
  function edge(systemId: string, c0: number, t: number, dir: 1 | -1): number {
    const d = diagramOf(phaseSystemById(systemId)!)
    const field = stateAt(d, c0, t)!.field.id
    let c = c0
    while (c + dir * 0.01 > 0 && c + dir * 0.01 < 100 && stateAt(d, c + dir * 0.01, t)?.field.id === field) c += dir * 0.01
    return c + dir * 0.005
  }

  it('Enden der Konode liegen an den Grenzen des Felds (gerundet), Arme mindestens 3 %', () => {
    let count = 0
    for (const s of LEVER_SYSTEMS) {
      for (const lc of leverCases(s)) {
        const { c0, left, right } = lc
        expect(c0 - left.c, `${s.id} ${c0}@${lc.t}`).toBeGreaterThanOrEqual(MIN_ARM)
        expect(right.c - c0, `${s.id} ${c0}@${lc.t}`).toBeGreaterThanOrEqual(MIN_ARM)
        if (lc.below) {
          // knapp unter der Waagrechten: die Eckwerte; ein Stück tiefer liegt der Punkt im Feld α + β
          expect(stateAt(diagramOf(s), c0, lc.t - 1)?.field.id, `${s.id} ${c0}`).toBe('alpha+beta')
          continue
        }
        const [l, r] = [edge(s.id, c0, lc.t, -1), edge(s.id, c0, lc.t, 1)]
        const [lo, hi] = [l < 0.02 ? 0 : l, r > 99.98 ? 100 : r]
        expect(Math.abs(lo - left.c), `${s.id} ${c0}@${lc.t} links`).toBeLessThanOrEqual(0.52)
        expect(Math.abs(hi - right.c), `${s.id} ${c0}@${lc.t} rechts`).toBeLessThanOrEqual(0.52)
        count++
      }
    }
    expect(count).toBeGreaterThan(200)
  })

  it('Gefügeanteile aus den Fällen stimmen mit der Diagramm-Engine überein', () => {
    for (const s of LEVER_SYSTEMS) {
      for (const sc of structureCases(s)) {
        const st = eutecticStructure(diagramOf(s), sc.c0)!
        const w = sc.hypo ? (sc.cE - sc.c0) / (sc.cE - sc.lo) : (sc.c0 - sc.cE) / (sc.hi - sc.cE)
        expect(st.wPrimary, `${s.id} ${sc.c0}`).toBeCloseTo(w, 9)
        expect(st.primary.id, `${s.id} ${sc.c0}`).toBe(sc.primary.id)
      }
    }
  })
})

// ---------------------------------------------------------------- Rechnungen mit Gegenrechnung

const allCalcsAt = (level: Level, count: number) =>
  Array.from({ length: count }, (_, i) => WK_CALCS.generatedCalc(COURSE, { level, seed: GENERATED_MIN + i * 977 })!)
// Rechnungen mit dem Bild „Hebel“ im Ergebnis; Erstarrungsweg und Gewichts- und Atomprozent prüft hebelWeg.test.ts, das
// Gefügebild gefuegeBild.test.ts, die Festigkeit festigkeit.test.ts
const calcsAt = (level: Level, count: number) => allCalcsAt(level, count).filter((c) => !/^(weg|prozent|gefuegebild|festigkeit):/.test(c.form))

const LATEX: Readonly<Record<string, string>> = { S: 'S', alpha: String.raw`\alpha`, beta: String.raw`\beta`, A: String.raw`\mathrm{A}`, B: String.raw`\mathrm{B}` }

// Zahl aus einer Antwort wie „$48{,}6\,\%$“, „$0{,}944$“, „$1{,}21\,\mathrm{kg}$“ oder „etwa $47\,\%$ B“
function numberOf(content: string): number {
  const math = /\$([^$]*)\$/.exec(content)![1]
  return Number(math.replace(/\\,\\%|\\,\\mathrm\{kg\}/g, '').replace('{,}', '.').trim())
}

// gezeigt auf drei gültige Ziffern: höchstens eine halbe Einheit der dritten Ziffer daneben
const near = (shown: number, exact: number) => Math.abs(shown - exact) <= 0.0051 * Math.abs(exact) + 1e-9

function leverOf(calc: Calc): LeverFigure {
  const figure = wkFigureById(calc.task.resultFigure!)
  if (figure?.kind !== 'lever') throw new Error(`${calc.task.ref.seed}: kein Hebel zum Ergebnis`)
  return figure
}

// Erwartete Werte je Schritt: richtig und je Rechenfehler, nur aus den Zahlen des Bilds (und den Eckwerten des Systems)
function expectedValues(calc: Calc, step: GuidedStep): { correct: number | string; wrong: Readonly<Record<string, number | string>> } | null {
  const f = leverOf(calc)
  const [cl, c0, cr] = [f.left.value, f.c0, f.right.value]
  const [a, b] = [c0 - cl, cr - c0]
  const whole = a + b
  const sideOf = (latex: string) => (LATEX[f.left.token] === latex ? 0 : LATEX[f.right.token] === latex ? 1 : -1)
  if (step.id === 'arm-a') return { correct: a, wrong: { 'wk-hebel-arme-seite': b, 'wk-hebel-bis-achse': c0, 'wk-hebel-arm-ganz': whole } }
  if (step.id === 'arm-b') return { correct: b, wrong: { 'wk-hebel-arme-seite': a, 'wk-hebel-bis-achse': 100 - c0, 'wk-hebel-arm-ganz': whole } }
  if (step.id === 'c-beta') return { correct: cr, wrong: { 'wk-hebel-prozent-a': 100 - cr, 'wk-hebel-bis-achse': 100 } }
  if (step.id === 'verhaeltnis') {
    const m = /\\frac\{m_\{(.+?)\}\}\{m_\{(.+?)\}\}/.exec(step.question)!
    const x = sideOf(m[1])
    expect(x, step.question).toBeGreaterThanOrEqual(0)
    const [top, bottom] = x === 0 ? [b, a] : [a, b]
    const [cx, cy] = x === 0 ? [cl, cr] : [cr, cl]
    return { correct: top / bottom, wrong: { 'wk-hebel-arme-vertauscht': bottom / top, 'wk-hebel-anteil-statt-verhaeltnis': top / whole, 'wk-hebel-zusammensetzung': cx / cy } }
  }
  const structure = f.left.token === 'E' || f.right.token === 'E'
  if (structure) {
    const s = phaseSystemById(calc.substance)!
    const [lo, hi] = s.type === 'eutecticSolubility' ? [s.alphaMax, s.betaMax] : [0, 100]
    const hypo = f.right.token === 'E'
    const cE = hypo ? cr : cl
    const arm = Math.abs(cE - c0)
    const span = hypo ? cE - cl : cr - cE
    const axis = hypo ? cE : 100 - cE
    const phaseShares = hypo ? [(100 * (hi - c0)) / (hi - lo), (100 * (c0 - lo)) / (hi - lo)] : [(100 * (c0 - lo)) / (hi - lo), (100 * (hi - c0)) / (hi - lo)]
    if (step.id === 'primaer') {
      const primary = hypo ? f.left : f.right
      const other = primary.token === 'alpha' ? 'β' : primary.token === 'beta' ? 'α' : primary.token === 'A' ? 'B' : 'A'
      return { correct: primary.symbol, wrong: { 'wk-hebel-unter-ueber': other, 'wk-hebel-eutektikum-zuerst': 'Eutektikum' } }
    }
    if (step.id === 'anteil-primaer')
      return {
        correct: (100 * arm) / span,
        wrong: { 'wk-hebel-phase-statt-gefuege': phaseShares[0], 'wk-hebel-bis-achse': (100 * arm) / axis, 'wk-hebel-arme-vertauscht': (100 * (span - arm)) / span, 'wk-hebel-durch-100': arm },
      }
    if (step.id === 'anteil-eutektikum')
      return {
        correct: (100 * (span - arm)) / span,
        wrong: { 'wk-hebel-phase-statt-gefuege': phaseShares[1], 'wk-hebel-arme-vertauscht': (100 * arm) / span, 'wk-hebel-bis-achse': (100 * (axis - arm)) / axis },
      }
  }
  const share = /^anteil-(.+)$/.exec(step.id)
  const mass = step.id === 'masse'
  if (share || mass) {
    const phase = share ? share[1] : calc.task.steps.find((x) => x.id.startsWith('anteil-'))!.id.slice('anteil-'.length)
    const x = f.left.token === phase ? 0 : f.right.token === phase ? 1 : -1
    expect(x, `${calc.task.ref.seed}/${step.id}`).toBeGreaterThanOrEqual(0)
    const [opp, own] = x === 0 ? [b, a] : [a, b]
    if (mass) {
      const m = Number(/m = ([\d{},]+)\\,\\mathrm\{kg\}/.exec(calc.task.functionLatex!)![1].replace('{,}', '.'))
      return { correct: (m * opp) / whole, wrong: { 'wk-hebel-arme-vertauscht': (m * own) / whole, 'wk-hebel-prozent-mal': (100 * m * opp) / whole, 'wk-hebel-verhaeltnis': (m * opp) / own } }
    }
    return {
      correct: (100 * opp) / whole,
      wrong: {
        'wk-hebel-arme-vertauscht': (100 * own) / whole,
        'wk-hebel-verhaeltnis': (100 * opp) / own,
        'wk-hebel-durch-100': opp,
        'wk-hebel-bis-achse': x === 0 ? (100 * (100 - c0)) / (100 - cl) : (100 * a) / (100 - cl),
      },
    }
  }
  return null
}

describe('Hebelgesetz: Rechnungen', () => {
  it.each([1, 2, 3] as const)('Stufe %i: genau eine richtige Antwort, Gegenrechnung jeder Antwort, Bilder und Texte', (level) => {
    for (const calc of calcsAt(level, 300)) {
      const { task } = calc
      const context0 = `${level}-${task.ref.seed}`
      for (const id of [task.resultFigure, ...task.steps.map((s) => s.figure)].filter(Boolean)) expect(wkFigureById(id!), `${context0}: Bild ${id}`).toBeDefined()
      for (const text of [task.instruction, task.note ?? 'x', task.resultText ?? 'x']) expectRenderable(text, context0)
      expect(latexProblem(task.functionLatex!, { checkUgly: false }), context0).toBeNull()
      // Bild passt zur Aufgabe: die Anteile des Ergebnisbilds stehen im Ergebnistext
      const f = leverOf(calc)
      expect(f.shares && f.arms, context0).toBe(true)
      expect(Math.abs(f.wLeft + f.wRight - 100), context0).toBeLessThan(1e-9)
      expect(task.resultText!.replace(/\{,\}/g, ','), context0).toContain(f.wLeftText)
      expect(task.resultText!.replace(/\{,\}/g, ','), context0).toContain(f.wRightText)
      for (const step of task.steps) {
        const context = `${context0}/${step.id}`
        expect(step.choices.filter((c) => c.correct).length, context).toBe(1)
        expect(step.choices.length, context).toBeGreaterThanOrEqual(3)
        expect(step.choices.length, context).toBeLessThanOrEqual(4)
        expect(new Set(step.choices.map((c) => c.content)).size, context).toBe(step.choices.length)
        for (const c of step.choices.filter((x) => !x.correct)) {
          expect(c.errorRuleId, context).toMatch(/^wk-(hebel|zd)-/)
          expect(c.whyWrong, context).toBeDefined()
        }
        for (const text of [step.title, step.question, step.hint, ...step.choices.map((c) => c.content)]) expectRenderable(text, context)
        expectExplanation(step.explanation, context)
        for (const line of [step.established ?? []].flat()) expect(latexProblem(line, { checkUgly: false }), `${context}: ${line}`).toBeNull()
        for (const card of step.cards) expect(cardById(card), `${context}: Karte ${card}`).toBeDefined()
        // Ablesen im Diagramm: die Antwort ist das Ende der Konode im Hebel
        if (step.id.startsWith('konode-')) {
          const phase = step.id.slice('konode-'.length)
          const end = f.left.token === phase ? f.left : f.right
          expect(numberOf(step.choices.find((c) => c.correct)!.content), context).toBe(end.value)
          continue
        }
        const expected = expectedValues(calc, step)
        expect(expected, `${context}: unbekannter Schritt`).not.toBeNull()
        for (const c of step.choices) {
          const want = c.correct ? expected!.correct : expected!.wrong[c.errorRuleId!]
          expect(want, `${context}: ${c.errorRuleId ?? 'richtig'}`).toBeDefined()
          if (typeof want === 'string') expect(c.content, context).toContain(want)
          else {
            const shown = numberOf(c.content)
            expect(near(shown, want), `${context}: ${c.errorRuleId ?? 'richtig'} zeigt ${shown}, gerechnet ${want}`).toBe(true)
          }
        }
        // falsche Zahlen mindestens 6 % neben der richtigen und positiv
        const right = step.choices.find((c) => c.correct)!
        if (typeof expected!.correct === 'number')
          for (const c of step.choices.filter((x) => !x.correct)) {
            const [w, r] = [numberOf(c.content), numberOf(right.content)]
            expect(w, context).toBeGreaterThan(0)
            expect(Math.abs(w / r - 1), `${context}: ${c.errorRuleId}`).toBeGreaterThanOrEqual(0.055)
          }
      }
    }
  })

  it('Massen: die Masse einer Phase ist kleiner als die der Legierung', () => {
    for (const calc of calcsAt(3, 300).filter((c) => c.form.startsWith('masse'))) {
      const m = Number(/m = ([\d{},]+)\\,\\mathrm\{kg\}/.exec(calc.task.functionLatex!)![1].replace('{,}', '.'))
      const step = calc.task.steps.find((s) => s.id === 'masse')!
      expect(numberOf(step.choices.find((c) => c.correct)!.content)).toBeLessThan(m)
    }
  })

  it('jede Fehlerregel kommt in Aufgaben vor, steht auf einer Lernkarte, und Name, Formel und Text lassen sich setzen', () => {
    const seen = new Set<string>()
    for (const level of [1, 2, 3] as const) for (const calc of allCalcsAt(level, 600)) for (const step of calc.task.steps) for (const c of step.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const rule of RULES) {
      expect(seen.has(rule.id), `${rule.id} kommt nie vor`).toBe(true)
      expect(onCards.has(rule.id), `${rule.id} steht auf keiner Karte`).toBe(true)
      expectRenderable(rule.name, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
      expectExplanation(rule.why, rule.id)
    }
    for (const m of misconceptions) expect(onCards.has(m.id), `${m.id} steht auf keiner Karte`).toBe(true)
    // Fehler aus „Zustandsdiagramme lesen“ stehen dort auf einer Karte
    const allCards = new Set(cardsInTopic('wk-zustandsdiagramme').flatMap((c) => c.errors))
    for (const g of wkGenerators(COURSE))
      for (const e of g.errors) {
        expect(() => wkErrorRule(e), `${g.kind}: ${e}`).not.toThrow()
        expect(onCards.has(e) || allCards.has(e), `${g.kind}: ${e} auf keiner Karte`).toBe(true)
      }
  })

  it('gezielt üben: zu jedem Rechenfehler und Denkfehler gibt es eine Aufgabe, in der er als Antwort steht', () => {
    const rng = createRng('hebel-fokus')
    const ids = new Set([...RULES.map((r) => r.id), ...misconceptions.map((m) => m.id), ...wkGenerators(COURSE).flatMap((g) => g.errors)])
    for (const id of ids) {
      const ref = findWkTaskWithError(COURSE, id, [1, 2, 3], rng)
      expect(ref, id).not.toBeNull()
      const task = wkCourseEngine(COURSE).planGuidedTask(ref!, id)
      const errors = task.steps.flatMap((s) => [...s.choices.map((c) => c.errorRuleId), ...(s.match?.rows.flatMap((r) => r.traps.map((t) => t.errorRuleId)) ?? []), ...(s.order?.traps.map((t) => t.errorRuleId) ?? [])])
      expect(errors, id).toContain(id)
    }
  })

  it('Abwechslung: unter 200 Aufgaben einer Stufe mindestens 60 Formen, keine öfter als 5 %', () => {
    for (const level of [1, 2, 3] as const) {
      const counts = new Map<string, number>()
      for (const c of allCalcsAt(level, 200)) counts.set(c.form, (counts.get(c.form) ?? 0) + 1)
      expect(counts.size, `Stufe ${level}`).toBeGreaterThanOrEqual(60)
      expect(Math.max(...counts.values()), `Stufe ${level}: ${[...counts].sort((a, b) => b[1] - a[1])[0]}`).toBeLessThanOrEqual(10)
    }
  })
})

// ---------------------------------------------------------------- Bild „Hebel“

describe('Hebelgesetz: Bild', () => {
  it('rechnet Arme und Anteile über Kreuz und lehnt ungültige Ids ab', () => {
    const f = wkFigureById('wk-hebel:S-alpha,12,30,47,arme,anteile')
    expect(f?.kind).toBe('lever')
    if (f?.kind !== 'lever') return
    expect([f.a, f.b]).toEqual([18, 17])
    expect(f.wLeft).toBeCloseTo((100 * 17) / 35, 9)
    expect(f.wLeftText).toBe('48,6')
    expect(f.wRightText).toBe('51,4')
    expect(f.caption).toContain(String.raw`\frac{b}{a + b}`)
    const plain = wkFigureById('wk-hebel:S-alpha,12,30,47')
    expect(plain?.caption).not.toMatch(/48/)
    expect(plain?.description).not.toMatch(/48|Anteile/)
    for (const id of ['wk-hebel:S-S,10,20,30', 'wk-hebel:S-alpha,30,20,40', 'wk-hebel:S-alpha,10,20', 'wk-hebel:S-E,10,20,30', 'wk-hebel:S-alpha,10,20,30,bunt', 'wk-hebel:X-alpha,10,20,30', 'wk-hebel:S-alpha,10,20,101'])
      expect(wkFigureById(id), id).toBeUndefined()
    const structure = wkFigureById('wk-hebel:alpha-E,15,40,60,anteile')
    expect(structure?.caption).toMatch(/Gefügeanteile/)
    expect(structure?.caption).toContain(String.raw`w_{\alpha,\text{prim}}`)
  })
})

// ---------------------------------------------------------------- Engine und Lernkarten

describe('Hebelgesetz: Engine und Lernkarten', () => {
  it('wählt nur angekreuzte Unterthemen; im Mittel sind zwei von drei neuen Aufgaben Rechnungen', () => {
    const engine = wkCourseEngine(COURSE, createRng('auswahl-hebel').next)
    for (let i = 0; i < 40; i++) {
      const seed = engine.nextSeed(3, undefined, new Set(['massen']))
      const task = engine.planGuidedTask({ level: 3, seed })
      expect(task.steps.some((s) => s.id === 'masse') || ['Masse einer Phase', 'Wie viel B steckt in α?', 'Massen der Phasen prüfen'].includes(task.steps[0].title), `${seed}`).toBe(true)
    }
    const all = Array.from({ length: 600 }, () => engine.nextSeed(2))
    const generated = all.filter((s) => s >= GENERATED_MIN && s < 500000).length / all.length
    expect(generated).toBeGreaterThan(0.58)
    expect(generated).toBeLessThan(0.75)
  })

  it('Karten im Ordner des Themas, Bilder und Beispiele lassen sich setzen', () => {
    const cards = cardsInTopic(COURSE)
    expect(cards.map((c) => c.id).sort()).toEqual(['wk-hebel-festigkeit', 'wk-hebel-gefuege', 'wk-hebel-gefuegebild', 'wk-hebel-gesetz', 'wk-hebel-phasen', 'wk-hebel-prozent', 'wk-hebel-weg'])
    for (const card of cards) {
      for (const figure of card.figures ?? []) expect(['lever', 'cooling', 'strength'], `${card.id}: ${figure}`).toContain(wkFigureById(figure)?.kind)
      expect(`${card.memo} ${card.note ?? ''}`, card.id).not.toMatch(/\*\*/)
      for (const example of card.examples) {
        if (!('wk' in example)) continue
        const { course, kind, level, seed, sub } = example.wk
        expect(wkCardExample(course, kind, level, seed, sub), `${card.id}: ${kind}`).not.toBeNull()
      }
    }
  })
})
