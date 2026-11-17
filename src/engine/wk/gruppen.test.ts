import { describe, expect, it } from 'vitest'
import { courseById, isLevelAvailable, partsAvailable } from '../../ui/catalog.ts'
import { cardById, cardsInTopic, isChemExample, isWkExample } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { GuidedStep } from '../guided/types.ts'
import { GENERATED_MIN, QUESTION_NO_MAX, decodeSeed } from '../quiz/numbers.ts'
import { planQuestion } from '../quiz/plan.ts'
import { type Explanation, type MatchQuestion, type OrderQuestion, correctOptionsOf, misconceptionsIn } from '../quiz/types.ts'
import { createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { WK_CALCS, WK_TOPICS, wkCardExample, wkCourseEngine, wkGenerators } from './engine.ts'
import { WK_ERROR_RULES } from './errorRules.ts'
import { findWkTaskWithError } from './focus.ts'
import { BRONZE_ITEMS } from './generators/gruppen.ts'
import { LIGHT_HEAVY_LIMIT, metalById, densityOf } from './materials.ts'
import { ratToNumber } from '../rational.ts'

// Prüfung des Themas „Werkstoffgruppen“ (M5 Schritt 1a): Fragensammlung nach den Regeln von Chemie (chem/bank.test.ts),
// Rechnungen mit Gegenrechnung aus den Angaben der Aufgabe, jeder Fehler mit Katalogbeispiel und auf einer Karte,
// gezieltes Üben, Abwechslung und verbotene richtige Antworten (docs/REGELN-WERKSTOFFKUNDE.md §7).

const COURSE = 'wk-gruppen'
const topic = WK_TOPICS.find((t) => t.bank.course === COURSE)!
const { bank, misconceptions } = topic
const known = new Set(misconceptions.map((m) => m.id))
const live = bank.questions.filter((q) => !bank.retired.includes(q.no))

const MIN_PER_LEVEL = 15

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN(?![A-Z0-9])|\[object|null/)
  for (const segment of parseRichText(text).flat()) {
    // ein Befehl ohne Backslash (z. B. „approx“ aus '\approx' in einem normalen String) setzt sich als Text
    if (segment.kind === 'math') expect(segment.latex, `${context}: Befehl ohne Backslash`).not.toMatch(/(?<!\\)\b(approx|cdot|frac|mathrm|text)\b/)
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
    else expect(segment.text, `${context}: Unicode-Hochzahl außerhalb von $…$`).not.toMatch(/[₀-₉⁰-⁹⁺⁻]/)
  }
}
const expectExplanation = (e: Explanation, context: string) => {
  expectRenderable(e.detailed, `${context} (ausführlich)`)
  expectRenderable(e.short, `${context} (kurz)`)
}
const normalized = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').replace(/[.!?…\s]+$/, '').trim()

// Zahl aus LaTeX wie „2{,}7“, „11\,300“ oder „3{,}7 \cdot 10^{-7}“
function numberIn(latex: string): number {
  const text = latex.replace(/(\d)\\,(?=\d{3}(?!\d))/g, '$1')
  const m = /(-?\d+(?:\{,\}\d+)?)(?:\s*\\cdot\s*10\^\{(-?\d+)\})?/.exec(text)
  if (!m) throw new Error(`Keine Zahl in ${latex}`)
  return Number(m[1].replace('{,}', '.')) * 10 ** Number(m[2] ?? 0)
}
const near = (a: number, b: number, share = 0.012) => Math.abs(a / b - 1) <= share
const correctOf = (step: GuidedStep) => step.choices.find((c) => c.correct)!

describe('Werkstoffgruppen: Fragensammlung', () => {
  it('hat Ids nach den Regeln, eindeutige Nummern und Denkfehler mit Vorsilbe wk-mis-', () => {
    const ids = bank.questions.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^wk-[a-z0-9-]{1,37}$/)
    const nos = bank.questions.map((q) => q.no)
    expect(new Set(nos).size).toBe(nos.length)
    for (const q of bank.questions) {
      expect(q.no, q.id).toBeGreaterThan(0)
      expect(q.no, q.id).toBeLessThanOrEqual(QUESTION_NO_MAX)
      expect(Math.floor(q.no / 100), `${q.id}: Nummer passt zur Stufe`).toBe(q.level)
    }
    for (const m of misconceptions) expect(m.id).toMatch(/^wk-mis-[a-z0-9-]+$/)
    expect(new Set(misconceptions.map((m) => m.id)).size).toBe(misconceptions.length)
  })

  it(`hat in jeder Stufe mindestens ${MIN_PER_LEVEL} Fragen`, () => {
    const { course: entry } = courseById(COURSE)!
    for (const level of entry.levels.filter((l) => isLevelAvailable(entry, l.level))) {
      expect(live.filter((q) => q.level === level.level).length, `Stufe ${level.level}`).toBeGreaterThanOrEqual(MIN_PER_LEVEL)
    }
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

  it('Ergänzungen (Rechnungen, Erklärungen über die Vorlesung hinaus) erst ab Vertiefung', () => {
    for (const q of live) if (q.ref === 'Ergänzung') expect(q.level, q.id).toBeGreaterThanOrEqual(2)
    expect(WK_CALCS.generatorsOf(COURSE, 1)).toEqual([])
  })

  it.each(bank.questions.map((q) => [q.id, q] as const))('%s: Antworten, Denkfehler, Karten und Texte', (id, q) => {
    for (const card of q.cards) expect(cardById(card), `${id}: Karte ${card}`).toBeDefined()
    for (const text of [q.title, q.prompt, q.hint]) expectRenderable(text, id)
    expectExplanation(q.explanation, id)
    expect(q.fact, id).toMatch(/^[a-z0-9-]+$/)
    if (q.kind === 'match') return expectMatch(q, id)
    if (q.kind === 'order') return expectOrder(q, id)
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

  function expectOrder(q: OrderQuestion, id: string) {
    expect(q.items.length, id).toBeGreaterThanOrEqual(4)
    expect(new Set(q.items.map((i) => i.id)).size, id).toBe(q.items.length)
    expect(q.traps.length, id).toBeGreaterThanOrEqual(1)
    const ids = q.items.map((i) => i.id)
    for (const trap of q.traps) {
      expect(known.has(trap.misconception), `${id}: ${trap.misconception}`).toBe(true)
      if (trap.kind === 'swap') expect(ids.indexOf(trap.before), `${id}: ${trap.before} nach ${trap.after}`).toBeGreaterThan(ids.indexOf(trap.after))
    }
    for (const text of [q.first, q.last, ...q.items.map((i) => i.text)]) expectRenderable(text, id)
  }

  function expectMatch(q: MatchQuestion, id: string) {
    expect(q.pairs.length, id).toBeGreaterThanOrEqual(4)
    const rights = new Set(q.pairs.map((p) => p.right))
    expect(rights.size, id).toBeGreaterThanOrEqual(2)
    for (const right of rights) expect(q.pairs.filter((p) => p.right === right).length, `${id}: ${right}`).toBeLessThanOrEqual(q.pairs.length / 2)
    expect(q.traps.length, id).toBeGreaterThanOrEqual(2)
    for (const trap of q.traps) {
      const pair = q.pairs.find((p) => p.id === trap.pair)
      expect(pair, `${id}: ${trap.pair}`).toBeDefined()
      expect(trap.right, `${id}/${trap.pair}`).not.toBe(pair?.right)
      expect(rights.has(trap.right), `${id}/${trap.pair}: ${trap.right}`).toBe(true)
      expect(known.has(trap.misconception), `${id}: ${trap.misconception}`).toBe(true)
    }
    for (const pair of q.pairs) for (const text of [pair.left, pair.right]) expectRenderable(text, `${id}/${pair.id}`)
  }

  it('hat Denkfehler mit Namen, falscher Aussage und Erklärung, und jeder kommt in einer Frage vor', () => {
    const used = new Set(live.flatMap((q) => misconceptionsIn(q)))
    for (const m of misconceptions) {
      expectRenderable(m.name, m.id)
      expectRenderable(m.wrongText, m.id)
      expectExplanation(m.why, m.id)
      expect(used.has(m.id), `${m.id} kommt in keiner Frage vor`).toBe(true)
    }
  })

  it('plant jede Frage in allen Fassungen mit genau den richtigen Antworten', () => {
    for (const q of live) {
      for (let v = 0; v < 5; v++) {
        const task = planQuestion(q, misconceptions, { level: q.level as Level, seed: 500000 + 50 * q.no + v }, v)
        expect(task.steps.length, q.id).toBe(1)
        const step = task.steps[0]
        if (q.kind === 'single') expect(step.choices.filter((c) => c.correct).length, q.id).toBe(1)
      }
    }
  })
})

// Verbotene richtige Antworten (Regeln §7): Denkfehler stehen nur als falsche Antwort da, nie als richtige oder auf Karten
const FORBIDDEN: readonly RegExp[] = [
  /Bronze[^.]*(aus|ist)[^.]*Kupfer (und|mit) Zink/i,
  /Titan (ist|gehört|zählt)[^.;,]*Schwermetall/i,
  /Gusseisen (ist eine Stahlsorte|gehört zu den Nichteisenmetallen)/i,
  /Hartmetall (ist|gehört) (ein Metall\b|zu den Metallen|zu den Nichteisenmetallen|ein [a-z ]*Nichteisenmetall)/i,
  /Leichtmetalle (schwimmen|haben eine kleinere Dichte als Wasser)/i,
  /Eisenzeit (kam )?vor der Bronzezeit/i,
  /Keramik leitet (den )?(elektrischen )?Strom (und Wärme )?gut/i,
  /Zink und Zinn sind Leichtmetalle/i,
]

describe('Werkstoffgruppen: verbotene richtige Antworten', () => {
  it('keine richtige Antwort, Erklärung oder Karte enthält einen Denkfehler als Tatsache', () => {
    const facts: [string, string][] = []
    for (const q of live) {
      if (q.kind === 'single' || q.kind === 'multi') for (const c of correctOptionsOf(q)) facts.push([q.id, c.text])
      facts.push([q.id, q.explanation.detailed])
    }
    for (const card of cardsInTopic(COURSE)) facts.push([card.id, `${card.memo} ${card.note ?? ''}`])
    for (const [id, text] of facts) for (const pattern of FORBIDDEN) expect(text, `${id}: ${pattern}`).not.toMatch(pattern)
    // und jeder Denkfehler der Liste steht wirklich als falsche Aussage da (der Test sucht also nicht ins Leere)
    for (const pattern of FORBIDDEN.slice(0, 3)) expect(misconceptions.some((m) => pattern.test(m.wrongText)), String(pattern)).toBe(true)
  })
})

// ---------------------------------------------------------------- Rechnungen

const calcsAt = (level: Level, count: number) =>
  Array.from({ length: count }, (_, i) => WK_CALCS.generatedCalc(COURSE, { level, seed: GENERATED_MIN + i * 7919 })!).filter(Boolean)

describe('Werkstoffgruppen: Rechnungen', () => {
  it('jeder Schritt: genau eine richtige Antwort, drei oder vier verschiedene, falsche mit Fehler und Text', () => {
    for (const level of [2, 3] as const) {
      for (const calc of calcsAt(level, 300)) {
        for (const step of calc.task.steps) {
          const ctx = `${calc.form} ${step.id}`
          expect(step.choices.filter((c) => c.correct).length, ctx).toBe(1)
          expect(step.choices.length, ctx).toBeGreaterThanOrEqual(3)
          expect(step.choices.length, ctx).toBeLessThanOrEqual(4)
          expect(new Set(step.choices.map((c) => c.content)).size, ctx).toBe(step.choices.length)
          for (const c of step.choices.filter((x) => !x.correct)) {
            expect(WK_ERROR_RULES.some((r) => r.id === c.errorRuleId), ctx).toBe(true)
            expect(c.whyWrong, ctx).toBeDefined()
          }
          for (const text of [step.question, step.hint, ...step.choices.map((c) => c.content)]) expectRenderable(text, ctx)
          expectExplanation(step.explanation, ctx)
          for (const line of Array.isArray(step.established) ? step.established : [step.established ?? 'x']) expectRenderable(`$${line}$`, ctx)
        }
        expectRenderable(calc.task.note ?? 'x', calc.form)
        if (calc.task.functionLatex) expectRenderable(`$${calc.task.functionLatex}$`, calc.form)
        if (calc.task.resultLatex) expectRenderable(`$${calc.task.resultLatex}$`, calc.form)
        if (calc.task.resultNote) expectRenderable(calc.task.resultNote, calc.form)
      }
    }
    expect(WK_CALCS.generatedCalc(COURSE, { level: 1, seed: GENERATED_MIN })).toBeNull()
  })

  it('Dichte: Ergebnis wie die Tabelle, Einteilung wie die Grenze, Volumen aus den Maßen nachgerechnet', () => {
    let shapes = 0
    for (const level of [2, 3] as const) {
      for (const calc of calcsAt(level, 300)) {
        if (!calc.form.startsWith('dichte')) continue
        const metal = metalById(calc.substance)!
        const rho = ratToNumber(densityOf(metal))
        const steps = Object.fromEntries(calc.task.steps.map((s) => [s.id, s]))
        const shown = numberIn(correctOf(steps.dichte).content)
        const unit = /kg\/m\^3/.test(correctOf(steps.dichte).content) ? 1000 : 1
        expect(near(shown / unit, rho), `${calc.form} ${metal.id}: ${shown}`).toBe(true)
        if (steps.umrechnen) expect(near(numberIn(correctOf(steps.umrechnen).content), rho), calc.form).toBe(true)
        expect(correctOf(steps.klasse).content.startsWith(rho < LIGHT_HEAVY_LIMIT ? 'Leichtmetall' : 'Schwermetall'), calc.form).toBe(true)
        if (steps.volumen) {
          shapes++
          const mm = [...(calc.task.note ?? '').matchAll(/(\d+)\\,\\mathrm\{mm\}/g)].map((m) => Number(m[1]))
          const v = calc.form.includes('platte') ? mm[0] * mm[1] * mm[2] : calc.form.includes('wuerfel') ? mm[0] ** 3 : (Math.PI / 4) * mm[0] ** 2 * mm[1]
          expect(near(numberIn(correctOf(steps.volumen).content), v / 1000), `${calc.form}: ${mm}`).toBe(true)
        }
      }
    }
    expect(shapes).toBeGreaterThan(50)
  })

  it('Bronze: Anteil, Zinnmasse und Masse rückwärts aus den Angaben nachgerechnet', () => {
    let reverse = 0
    for (const level of [2, 3] as const) {
      for (const calc of calcsAt(level, 300)) {
        if (!calc.form.startsWith('bronze')) continue
        const [, m, a, b] = /m = ([\d{},\\]+)\\,\\mathrm\{k?g\}, \\quad \\text\{Cu\} : \\text\{Sn\} = (\d+) : (\d+)/.exec(calc.task.functionLatex!)!.map(String)
        const [mass, cu, sn] = [numberIn(m), Number(a), Number(b)]
        const steps = Object.fromEntries(calc.task.steps.map((s) => [s.id, s]))
        expect(correctOf(steps.anteil).content, calc.form).toContain(`\\frac{${sn}}{${cu + sn}}`)
        expect(near(numberIn(correctOf(steps.zinn).content), (mass * sn) / (cu + sn)), calc.form).toBe(true)
        if (steps.rueckwaerts) {
          reverse++
          const stock = numberIn(/\$([^$]*)\$/.exec(steps.rueckwaerts.question)![1])
          expect(near(numberIn(correctOf(steps.rueckwaerts).content), (stock * (cu + sn)) / sn), calc.form).toBe(true)
        }
        expect(level === 3 ? steps.rueckwaerts : undefined, calc.form).toEqual(level === 3 ? expect.anything() : undefined)
      }
    }
    expect(reverse).toBeGreaterThan(20)
    for (const item of BRONZE_ITEMS) for (const [a, b] of item.ratios) expect(a, item.id).toBeGreaterThan(b)
  })

  it('falsche Werte liegen mindestens 6 % neben der Lösung', () => {
    for (const level of [2, 3] as const) {
      for (const calc of calcsAt(level, 200)) {
        for (const step of calc.task.steps) {
          if (step.id === 'klasse' || step.id === 'anteil') continue
          const right = numberIn(correctOf(step).content)
          for (const c of step.choices.filter((x) => !x.correct)) expect(Math.abs(numberIn(c.content) / right - 1), `${calc.form} ${step.id}`).toBeGreaterThanOrEqual(0.055)
        }
      }
    }
  })

  it('jede Fehlerregel kommt in Aufgaben vor, steht auf einer Lernkarte, und Name, Formel und Text lassen sich setzen', () => {
    const seen = new Set<string>()
    for (const level of [2, 3] as const) for (const calc of calcsAt(level, 400)) for (const s of calc.task.steps) for (const c of s.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const rule of WK_ERROR_RULES.filter((r) => r.course === COURSE)) {
      expect(seen.has(rule.id), `${rule.id} kommt nicht vor`).toBe(true)
      expect(onCards.has(rule.id), `${rule.id} auf keiner Karte`).toBe(true)
      expectRenderable(rule.name, rule.id)
      expectRenderable(`$${rule.wrongFormula}$`, rule.id)
      expectExplanation(rule.why, rule.id)
    }
    for (const m of misconceptions) expect(onCards.has(m.id), `${m.id} auf keiner Karte`).toBe(true)
  })

  it('gezielt üben: zu jedem Fehler und Denkfehler gibt es eine Aufgabe, in der er als Antwort steht', () => {
    const rng = createRng('wk-fokus')
    for (const id of [...WK_ERROR_RULES.filter((r) => r.course === COURSE).map((r) => r.id), ...misconceptions.map((m) => m.id)]) {
      const ref = findWkTaskWithError(COURSE, id, [3, 2, 1], rng)
      expect(ref, id).not.toBeNull()
      const decoded = decodeSeed(ref!.seed)
      if (decoded?.kind === 'question') continue
      const task = wkCourseEngine(COURSE).planGuidedTask(ref!, id)
      expect(task.steps.some((s) => s.choices.some((c) => c.errorRuleId === id)), id).toBe(true)
    }
  })

  it('Abwechslung: unter 200 Rechnungen einer Stufe mindestens 60 Formen, keine öfter als 5 %', () => {
    for (const level of [2, 3] as const) {
      const forms = calcsAt(level, 200).map((c) => `${c.form}:${c.substance}`)
      const counts = new Map<string, number>()
      for (const f of forms) counts.set(f, (counts.get(f) ?? 0) + 1)
      expect(counts.size, `Stufe ${level}`).toBeGreaterThanOrEqual(60)
      expect(Math.max(...counts.values()), `Stufe ${level}`).toBeLessThanOrEqual(10)
    }
  })
})

// ---------------------------------------------------------------- Katalogbeispiele (docs/PLAN-M5.md, „Katalog der Rechenfehler“)

describe('Werkstoffgruppen: Katalogbeispiele', () => {
  // Wert der falschen Antwort zu einer Regel in der ersten Aufgabe, in der sie vorkommt
  function wrongValue(rule: string, form: string, stepId: string): { given: GuidedStep; value: number; calc: ReturnType<typeof calcsAt>[number] } {
    for (const level of [2, 3] as const) {
      for (const calc of calcsAt(level, 400)) {
        if (!calc.form.startsWith(form)) continue
        const step = calc.task.steps.find((s) => s.id === stepId)
        const choice = step?.choices.find((c) => c.errorRuleId === rule)
        if (step && choice) return { given: step, value: numberIn(choice.content), calc }
      }
    }
    throw new Error(`${rule} kommt in ${form}/${stepId} nicht vor`)
  }
  const givens = (calc: ReturnType<typeof calcsAt>[number]) => {
    const [m, v] = [...calc.task.functionLatex!.matchAll(/= ([\d{},\\]+)\\,/g)].map((x) => numberIn(x[1]))
    return { m, v }
  }

  it('Kehrwert: V durch m statt m durch V', () => {
    const { value, calc } = wrongValue('wk-dichte-kehrwert', 'dichte:2', 'dichte')
    const { m, v } = givens(calc)
    expect(near(value, v / m)).toBe(true)
  })
  it('Produkt: m mal V', () => {
    const { value, calc } = wrongValue('wk-dichte-produkt', 'dichte:2', 'dichte')
    const { m, v } = givens(calc)
    expect(near(value, m * v)).toBe(true)
  })
  it('kg/m³ nach g/cm³ malgenommen: 1000-mal zu groß', () => {
    const { value, given } = wrongValue('wk-kgm3-richtung', 'dichte:2:kg-m3', 'umrechnen')
    expect(near(value, numberIn(correctOf(given).content) * 1e6)).toBe(true)
  })
  it('Volumen mit dem Faktor einer Länge: 10- oder 100-mal zu groß bzw. zu klein', () => {
    const { value, given } = wrongValue('wk-volumen-faktor', 'dichte:3', 'volumen')
    const ratio = value / numberIn(correctOf(given).content)
    expect(near(ratio, 100) || near(ratio, 10)).toBe(true)
  })
  it('durch eine Million statt durch tausend: tausendmal zu klein', () => {
    const { value, given } = wrongValue('wk-volumen-million', 'dichte:3', 'volumen')
    expect(near(value * 1000, numberIn(correctOf(given).content))).toBe(true)
  })
  it('Kilogramm nicht umgerechnet: tausendmal zu klein', () => {
    const { value, given } = wrongValue('wk-masse-nicht-umgerechnet', 'dichte:2:kg-m3', 'umrechnen')
    expect(near(value * 1000, numberIn(correctOf(given).content))).toBe(true)
  })
  it('Kreisfläche mit dem Durchmesser: viermal zu groß', () => {
    const { value, given } = wrongValue('wk-kreis-durchmesser', 'dichte:3:stab', 'volumen')
    expect(near(value / numberIn(correctOf(given).content), 4)).toBe(true)
  })
  it('Einheit nicht umgerechnet: die Zahl in kg/m³ mit 5 verglichen', () => {
    const { given } = wrongValue('wk-dichte-einheit', 'dichte:2:kg-m3', 'klasse')
    expect(given.choices.find((c) => c.errorRuleId === 'wk-dichte-einheit')!.content).toMatch(/^Schwermetall, denn \$[\d\\,]+ > 5\$$/)
  })
  it('Grenze bei Wasser: Vergleich mit 1', () => {
    const { given } = wrongValue('wk-grenze-wasser', 'dichte:2', 'klasse')
    expect(given.choices.find((c) => c.errorRuleId === 'wk-grenze-wasser')!.content).toMatch(/^Schwermetall, denn \$[\d{},]+ > 1\$$/)
  })
  it('Verhältnis als Anteil: 1/9 statt 1/10 bei 9 : 1', () => {
    const { given } = wrongValue('wk-verhaeltnis-als-anteil', 'bronze', 'anteil')
    const wrong = given.choices.find((c) => c.errorRuleId === 'wk-verhaeltnis-als-anteil')!.content
    const right = correctOf(given).content
    const [, b, sum] = /\\frac\{(\d+)\}\{(\d+)\}/.exec(right)!
    expect(wrong).toContain(`\\frac{${b}}{${Number(sum) - Number(b)}}`)
  })
  it('Anteile vertauscht: Kupferanteil statt Zinnanteil', () => {
    const { given } = wrongValue('wk-anteile-vertauscht', 'bronze', 'anteil')
    const [, b, sum] = /\\frac\{(\d+)\}\{(\d+)\}/.exec(correctOf(given).content)!
    expect(given.choices.find((c) => c.errorRuleId === 'wk-anteile-vertauscht')!.content).toContain(`\\frac{${Number(sum) - Number(b)}}{${sum}}`)
  })
  it('Rückwärts mit dem Anteil malgenommen bzw. nur das Kupfer gerechnet', () => {
    const times = wrongValue('wk-anteil-mal-statt-geteilt', 'bronze:3', 'rueckwaerts')
    const right = numberIn(correctOf(times.given).content)
    const stock = numberIn(/\$([^$]*)\$/.exec(times.given.question)![1])
    expect(near(times.value, (stock * stock) / right)).toBe(true)
    const copper = wrongValue('wk-nur-kupfer', 'bronze:3', 'rueckwaerts')
    expect(near(copper.value, numberIn(correctOf(copper.given).content) - numberIn(/\$([^$]*)\$/.exec(copper.given.question)![1]))).toBe(true)
  })
})

describe('Werkstoffgruppen: Engine und Lernkarten', () => {
  it('wählt nur angekreuzte Unterthemen und nennt ihre Fragen', () => {
    const engine = wkCourseEngine(COURSE, () => 0.5)
    const nos = engine.questionNos(1, new Set(['geschichte']))
    expect(nos.length).toBeGreaterThan(0)
    for (const no of nos) expect(bank.questions.find((q) => q.no === no)?.part).toBe('geschichte')
    expect(engine.resolve({ level: 2, seed: GENERATED_MIN + 5 })).toBe(2)
    expect(engine.resolve({ level: 1, seed: GENERATED_MIN + 5 })).toBeNull()
  })

  it('Karten: Beispiele lassen sich rechnen bzw. setzen, jede Karte im Ordner des Themas', () => {
    const cards = cardsInTopic(COURSE)
    expect(cards.length).toBeGreaterThanOrEqual(5)
    for (const card of cards) {
      for (const text of [card.title, card.memo, card.note ?? 'x', card.when ?? 'x']) expectRenderable(text, card.id)
      for (const formula of card.formulas) expectRenderable(`$${formula}$`, card.id)
      expect(card.examples.length, card.id).toBeGreaterThan(0)
      for (const e of card.examples) {
        if (isWkExample(e)) {
          const calc = wkCardExample(e.wk.course, e.wk.kind, e.wk.level, e.wk.seed, e.wk.sub)
          expect(calc, `${card.id}: ${e.wk.kind}`).not.toBeNull()
          if (e.wk.sub && e.wk.kind !== 'bronze') expect(calc!.form, card.id).toContain(e.wk.sub)
        } else {
          expect(isChemExample(e), card.id).toBe(true)
          if (isChemExample(e)) for (const line of e.lines) expectRenderable(line.label, card.id)
        }
      }
    }
  })
})
