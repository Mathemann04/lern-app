import { describe, expect, it } from 'vitest'
import { courseById, isLevelAvailable, partsAvailable } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { stepShowsError } from '../guided/match.ts'
import type { GuidedStep } from '../guided/types.ts'
import type { Calc } from '../quiz/calc.ts'
import { GENERATED_MIN, QUESTION_NO_MAX, VARIANTS, decodeSeed, questionSeed } from '../quiz/numbers.ts'
import { planQuestion } from '../quiz/plan.ts'
import { type Explanation, type MatchQuestion, type OrderQuestion, correctOptionsOf, misconceptionsIn } from '../quiz/types.ts'
import { createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { KON_CALCS, KON_TOPICS, konCourseEngine, konGenerators } from './engine.ts'
import { findKonTaskWithError } from './focus.ts'
import { PROPERTIES } from './generators/verfahren.ts'
import { BRANCHES, FILLS, METALS, PART_CASES, PROCESSES, REASONS, type ReasonId, excluded, falseReasons, processById, reasonsAgainst, twisted } from './processes.ts'
import { SAND_STEPS } from './sandCasting.ts'

// Prüfung des Themas „Form- und Gießverfahren“ (M15 Schritt 1a) nach dem Muster der Werkstoffkunde (wk/gruppen.test.ts):
// Fragensammlung, erzeugte Aufgaben, Verfahrenswahl ohne strittige Antworten, Denkfehler auf Karten, gezieltes Üben, Abwechslung.

const COURSE = 'kon-giessverfahren'
const LEVELS = [1, 2, 3] as const
const topic = KON_TOPICS.find((t) => t.bank.course === COURSE)!
const { bank, misconceptions } = topic
const known = new Set(misconceptions.map((m) => m.id))
const live = bank.questions.filter((q) => !bank.retired.includes(q.no))

const MIN_PER_LEVEL = 15

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN(?![A-Z0-9])|\[object|null/)
  expect(text, `${context}: Leerzeichen vor Satzzeichen oder doppelt`).not.toMatch(/ [.,;!?](\s|$)| {2}/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
    else expect(segment.text, `${context}: Unicode-Hochzahl außerhalb von $…$`).not.toMatch(/[₀-₉⁰-⁹⁺⁻]/)
  }
}
const expectExplanation = (e: Explanation, context: string) => {
  expectRenderable(e.detailed, `${context} (ausführlich)`)
  expectRenderable(e.short, `${context} (kurz)`)
}
const normalized = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').replace(/[.!?…\s]+$/, '').trim()

describe('Form- und Gießverfahren: Fragensammlung', () => {
  it('hat Ids nach den Regeln, eindeutige Nummern und Denkfehler mit Vorsilbe kon-mis-', () => {
    const ids = bank.questions.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^kon-[a-z0-9-]{1,36}$/)
    const nos = bank.questions.map((q) => q.no)
    expect(new Set(nos).size).toBe(nos.length)
    for (const q of bank.questions) {
      expect(q.no, q.id).toBeGreaterThan(0)
      expect(q.no, q.id).toBeLessThanOrEqual(QUESTION_NO_MAX)
      expect(Math.floor(q.no / 100), `${q.id}: Nummer passt zur Stufe`).toBe(q.level)
    }
    for (const m of misconceptions) expect(m.id).toMatch(/^kon-mis-[a-z0-9-]+$/)
    expect(known.size).toBe(misconceptions.length)
  })

  it(`hat in jeder Stufe mindestens ${MIN_PER_LEVEL} Fragen`, () => {
    const { course: entry } = courseById(COURSE)!
    expect(entry.levels.map((l) => l.level)).toEqual([...LEVELS])
    for (const level of entry.levels) {
      expect(isLevelAvailable(entry, level.level)).toBe(true)
      expect(live.filter((q) => q.level === level.level).length, `Stufe ${level.level}`).toBeGreaterThanOrEqual(MIN_PER_LEVEL)
    }
  })

  it('ordnet jede Frage und Aufgabe einem Unterthema des Katalogs zu, mit genau den Stufen, in denen es Aufgaben gibt', () => {
    const { course: entry } = courseById(COURSE)!
    const parts = entry.parts ?? []
    const ids = parts.map((p) => p.id)
    for (const q of live) expect(ids, `${q.id}: Unterthema ${q.part}`).toContain(q.part)
    for (const g of konGenerators(COURSE)) expect(ids, g.kind).toContain(g.part)
    for (const part of parts) {
      const generated = LEVELS.filter((level) => KON_CALCS.generatorsOf(COURSE, level).some((g) => g.part === part.id))
      const levels = [...new Set([...live.filter((q) => q.part === part.id).map((q) => q.level), ...generated])].sort((a, b) => a - b)
      expect([...part.levels], part.id).toEqual(levels)
    }
    for (const level of entry.levels) expect(partsAvailable(entry, level.level).length).toBeGreaterThan(0)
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

  it('hat Denkfehler mit Namen, falscher Aussage und Erklärung', () => {
    for (const m of misconceptions) {
      expectRenderable(m.name, m.id)
      expectRenderable(m.wrongText, m.id)
      expectExplanation(m.why, m.id)
    }
  })

  it('plant jede Frage in allen Fassungen mit genau einer bzw. allen richtigen Antworten', () => {
    for (const q of live) {
      for (let v = 0; v < VARIANTS; v += 7) {
        const task = planQuestion(q, misconceptions, { level: q.level as Level, seed: questionSeed(q.no, v) }, v)
        expect(task.steps.length, q.id).toBe(1)
        if (q.kind === 'single') expect(task.steps[0].choices.filter((c) => c.correct).length, q.id).toBe(1)
      }
    }
  })
})

// Denkfehler stehen nur als falsche Antwort da, nie als richtige, in Erklärungen oder auf Karten (docs/konstruktion,
// Fehlvorstellungen; Grenzfälle nach der Prüfung vom 28.12.2026)
const FORBIDDEN: readonly RegExp[] = [
  /Aluminium gießt man[^.]*mit der Warmkammer/i,
  /Speiser[^.]*muss vor dem Gussteil (fest|erstarrt)/i,
  /Durch den Speiser gießt man/i,
  /Druckgießen eignet sich für (jedes Metall|Stahl)/i,
  /Schaummodell (zieht man|wird)[^.]*(heraus|aus dem Sand)/i,
  /Kern formt die Außenseite/i,
  /Wachsmodell[^.]*(viele Abgüsse|mehrfach)/i,
]

describe('Form- und Gießverfahren: verbotene richtige Antworten', () => {
  it('keine richtige Antwort, Erklärung oder Karte enthält einen Denkfehler als Tatsache', () => {
    const facts: [string, string][] = []
    for (const q of live) {
      if (q.kind === 'single' || q.kind === 'multi') for (const c of correctOptionsOf(q)) facts.push([q.id, c.text])
      facts.push([q.id, q.explanation.detailed], [q.id, q.explanation.short])
    }
    for (const card of cardsInTopic(COURSE)) facts.push([card.id, `${card.memo} ${card.note ?? ''}`])
    for (const p of PROCESSES) facts.push([p.id, p.sign])
    for (const [id, text] of facts) for (const pattern of FORBIDDEN) expect(text, `${id}: ${pattern}`).not.toMatch(pattern)
    // jedes Muster passt auf eine falsche Aussage der Liste (der Test sucht also nicht ins Leere)
    for (const pattern of FORBIDDEN) expect(misconceptions.some((m) => pattern.test(m.wrongText)), String(pattern)).toBe(true)
  })
})

// ---------------------------------------------------------------- Erzeugte Aufgaben

const STEP = 7919
const tasksAt = (level: Level, count: number): Calc[] =>
  Array.from({ length: count }, (_, i) => KON_CALCS.generatedCalc(COURSE, { level, seed: GENERATED_MIN + i * STEP })!)
const byKind = (kind: string, levels: readonly Level[], count = 400): { calc: Calc; level: Level }[] =>
  levels.flatMap((level) =>
    Array.from({ length: count }, (_, i) => ({ level, seed: GENERATED_MIN + i * STEP }))
      .filter((ref) => KON_CALCS.generatorOf(COURSE, ref)?.kind === kind)
      .map((ref) => ({ calc: KON_CALCS.generatedCalc(COURSE, ref)!, level })),
  )
const correctOf = (step: GuidedStep) => step.choices.find((c) => c.correct)!
const POOL = LEVELS.flatMap((level) => tasksAt(level, 300).map((calc) => ({ level, calc })))

describe('Form- und Gießverfahren: erzeugte Aufgaben', () => {
  it('jeder Schritt: eindeutig, falsche Antworten mit Denkfehler und Erklärung, Texte lassen sich setzen', () => {
    for (const { calc, level } of POOL) {
      expect(calc, `Stufe ${level}`).not.toBeNull()
      expectRenderable(calc.task.instruction, calc.form)
      for (const text of [calc.task.note, calc.task.situation, calc.task.resultQuestion, calc.task.resultText]) if (text !== undefined) expectRenderable(text, calc.form)
      for (const step of calc.task.steps) {
        const ctx = `${calc.form} ${step.id}`
        for (const text of [step.title, step.question, step.hint]) expectRenderable(text, ctx)
        expectExplanation(step.explanation, ctx)
        for (const card of step.cards ?? []) expect(cardById(card), `${ctx}: ${card}`).toBeDefined()
        if (step.match) expectMatchStep(step, ctx)
        else if (step.order) expectOrderStep(step, ctx)
        else expectChoices(step, ctx)
      }
    }
  })

  function expectWrong(errorRuleId: string | undefined, why: Explanation | undefined, ctx: string) {
    expect(known.has(errorRuleId ?? ''), `${ctx}: ${errorRuleId}`).toBe(true)
    expect(why, ctx).toBeDefined()
    expectExplanation(why!, ctx)
  }

  function expectChoices(step: GuidedStep, ctx: string) {
    expect(step.choices.filter((c) => c.correct).length, ctx).toBe(1)
    const spots = step.choices.every((c) => c.spot !== undefined)
    // nach Form und Modell gibt es nur drei Äste
    expect(step.choices.length, ctx).toBe(spots ? 6 : step.id === 'ast' ? 3 : 4)
    expect(new Set(step.choices.map((c) => c.content)).size, ctx).toBe(step.choices.length)
    expect(new Set(step.choices.map((c) => c.id)).size, ctx).toBe(step.choices.length)
    for (const c of step.choices) {
      expectRenderable(c.content, ctx)
      if (!c.correct) expectWrong(c.errorRuleId, c.whyWrong, `${ctx} „${c.content}“`)
    }
  }

  function expectMatchStep(step: GuidedStep, ctx: string) {
    const { rows, targets } = step.match!
    const ids = targets.map((t) => t.id)
    expect(new Set(ids).size, ctx).toBe(ids.length)
    expect(new Set(targets.map((t) => t.content)).size, ctx).toBe(ids.length)
    expect(new Set(rows.map((r) => r.id)).size, ctx).toBe(rows.length)
    expect(rows.length, ctx).toBeGreaterThanOrEqual(3)
    for (const row of rows) {
      expectRenderable(row.content, ctx)
      expect(ids, ctx).toContain(row.answer)
      // zu jedem falschen Ziel eine eigene Rückmeldung
      expect(row.traps.map((t) => t.target).sort(), `${ctx} ${row.id}`).toEqual(ids.filter((id) => id !== row.answer).sort())
      for (const t of row.traps) expectWrong(t.errorRuleId, t.whyWrong, `${ctx} ${row.id}→${t.target}`)
    }
  }

  function expectOrderStep(step: GuidedStep, ctx: string) {
    const { items, start, traps } = step.order!
    const ids = items.map((i) => i.id)
    expect([...start].sort(), ctx).toEqual([...ids].sort())
    expect(start.join(), `${ctx}: Anfang schon richtig`).not.toBe(ids.join())
    for (const trap of traps) {
      expectWrong(trap.errorRuleId, trap.whyWrong, ctx)
      if (trap.kind === 'swap') expect(ids.indexOf(trap.before), `${ctx}: ${trap.before} nach ${trap.after}`).toBeGreaterThan(ids.indexOf(trap.after))
      if (trap.kind === 'swap') expect(ids.indexOf(trap.after), `${ctx}: ${trap.after}`).toBeGreaterThanOrEqual(0)
    }
  }

  it('Bilder ordnen: 5, 7 und 11 Bilder in der Reihenfolge der Schritte, Unterschriften nur in Grundlagen', () => {
    const count = { 1: 5, 2: 7, 3: 11, 4: 0, 5: 0 }
    const all = byKind('sandbilder', LEVELS)
    expect(all.length).toBeGreaterThan(100)
    for (const { calc, level } of all) {
      const order = calc.task.steps[0].order!
      const numbers = order.items.map((i) => SAND_STEPS.find((s) => s.text === i.content)!.n)
      expect(numbers, calc.form).toEqual([...numbers].sort((a, b) => a - b))
      expect(numbers.length, calc.form).toBe(count[level])
      expect(order.captions ?? false, calc.form).toBe(level === 1)
      for (const i of order.items) expect(i.figure, calc.form).toMatch(/^kon-sand:/)
      // Der Platz des Kerns ist ohne den Hinweis nicht eindeutig
      expect(calc.task.note !== undefined, calc.form).toBe(numbers.includes(2))
      // Die Nummern der Erklärung sind die Plätze der gezeigten Bilder
      expect(calc.task.steps[0].explanation.detailed.split('\n').map((l) => Number(/^\d+/.exec(l)![0])), calc.form).toEqual(numbers.map((_, i) => i + 1))
    }
  })

  it('Was kommt als Nächstes: genau der Schritt nach dem Bild', () => {
    const all = byKind('naechstes', [1, 2])
    expect(all.length).toBeGreaterThan(50)
    for (const { calc, level } of all) {
      const step = calc.task.steps[0]
      const n = Number(/,(\d+)$/.exec(step.figure!)![1])
      const next = SAND_STEPS[n]
      expect(next.n, calc.form).toBe(n + 1)
      expect(correctOf(step).content, calc.form).toBe(level === 1 ? next.text : next.seen)
      if (level === 2) expect(correctOf(step).figure, calc.form).toMatch(new RegExp(`,${n + 1}$`))
    }
  })

  it('Verfahren am Bild erkennen: Bild, Name, Ast und Füllung gehören zum selben Verfahren', () => {
    const all = LEVELS.flatMap((level) => ['verloreneform', 'verlorenesmodell', 'dauerform'].flatMap((p) => byKind(`bild-${p}`, [level])))
    expect(all.length).toBeGreaterThan(150)
    for (const { calc } of all) {
      const p = processById(calc.substance as (typeof PROCESSES)[number]['id'])
      const [first, second] = calc.task.steps
      if (first.id === 'bild-erkennen') {
        expect(first.figure, calc.form).toBe(`kon-prinzip:${p.id}`)
        expect(correctOf(first).content, calc.form).toBe(p.name)
      } else {
        expect(first.question, calc.form).toContain(p.name)
        expect(correctOf(first).figure, calc.form).toBe(`kon-prinzip:${p.id}`)
      }
      expect(second.figure, calc.form).toBe(`kon-prinzip:${p.id}`)
      expect(correctOf(second).content, calc.form).toBe(second.id === 'ast' ? BRANCHES[p.branch!].name : FILLS[p.fill].text)
    }
  })

  it('Stranggießen: „nur durch ihr Gewicht“ steht nicht als falsche Antwort da (die Schmelze läuft dort auch durch ihr Gewicht nach)', () => {
    const steps = byKind('bild-dauerform', [1, 2]).flatMap(({ calc }) => calc.task.steps).filter((s) => s.id === 'fuellung' && s.choices.some((c) => c.correct && c.content === FILLS.strang.text))
    expect(steps.length).toBeGreaterThan(0)
    for (const s of steps) {
      expect(s.choices.map((c) => c.content)).not.toContain(FILLS.schwerkraft.text)
      expect(s.choices.length).toBe(4)
    }
  })

  it('Einteilen: jede Zeile auf dem Ast ihres Verfahrens, alle drei Äste kommen vor', () => {
    for (const { calc } of byKind('einteilen', [1, 2])) {
      const { rows } = calc.task.steps[0].match!
      for (const row of rows) expect(row.answer, `${calc.form} ${row.id}`).toBe(processById(row.id as (typeof PROCESSES)[number]['id']).branch)
      expect(new Set(rows.map((r) => r.answer)).size, calc.form).toBe(3)
    }
  })

  it('Vergleichen: jede Aussage nachgerechnet, nur Aussagen ohne „kommt darauf an“', () => {
    const all = ['verloreneform', 'verlorenesmodell', 'dauerform'].flatMap((p) => byKind(`vergleich-${p}`, [2, 3]))
    expect(all.length).toBeGreaterThan(50)
    for (const { calc } of all) {
      const step = calc.task.steps[0]
      const [a, b] = ['a', 'b'].map((side) => PROCESSES.find((p) => `nur ${p.name}` === step.match!.targets.find((t) => t.id === side)!.content)!)
      expect(calc.task.instruction).toBe(`${a.name} und ${b.name}`)
      for (const row of step.match!.rows) {
        const holds = PROPERTIES.find((x) => x.id === row.id)!.holds
        const [ha, hb] = [holds(a), holds(b)]
        expect(ha === null || hb === null, `${calc.form} ${row.id}`).toBe(false)
        expect(row.answer, `${calc.form} ${row.id}`).toBe(ha && hb ? 'beide' : ha ? 'a' : hb ? 'b' : 'keins')
      }
    }
  })
})

// ---------------------------------------------------------------- Verfahren wählen

describe('Form- und Gießverfahren: Verfahren wählen', () => {
  const variants = PART_CASES.flatMap((c) => {
    const t = twisted(c)
    return t ? [[c.id, c] as const, [`${c.id} (geändert)`, t.next] as const] : [[c.id, c] as const]
  })

  it.each(variants)('%s: das beste Verfahren hat keinen Grund gegen sich, mindestens drei scheiden klar aus', (id, c) => {
    expect(reasonsAgainst(c.best, c), id).toEqual([])
    const out = excluded(c)
    expect(out.length, id).toBeGreaterThanOrEqual(3)
    expect(out.map((x) => x.process.id), id).not.toContain(c.best)
    // ein Verfahren ohne klaren Grund steht nie unter den Antworten (sonst wäre die Wahl strittig)
    for (const p of c.skip ?? []) expect(out.map((x) => x.process.id), id).not.toContain(p)
  })

  // unabhängig von reasonsAgainst: Grundregeln der Vorlesung an Werkstoff, Stückzahl und Gestalt nachgeprüft
  it.each(variants)('%s: das beste Verfahren passt zu Werkstoff, Stückzahl und Gestalt', (id, c) => {
    const pressure = ['warmkammer', 'kaltkammer'].includes(c.best)
    if (pressure) expect(METALS[c.metal].high, id).toBe(false)
    if (c.best === 'warmkammer') expect(c.metal, id).toBe('zink')
    if (pressure) expect(c.series, id).toBe('gross')
    if (['kokille', 'niederdruck', 'maschine'].includes(c.best)) expect(c.series, id).not.toBe('einzel')
    if (['hand', 'vollform'].includes(c.best)) expect(c.series, id).toBe('einzel')
    expect(c.best === 'schleuder', id).toBe(c.feature === 'rohr')
    expect(c.best === 'strang', id).toBe(c.feature === 'halbzeug')
    if (c.best === 'feinguss') expect(Math.max(...c.kg), id).toBeLessThan(5)
    if (c.feature === 'riesig') expect(Math.min(...c.kg), id).toBeGreaterThanOrEqual(1000)
  })

  it('Feingießen scheidet wegen der Masse nur weit über 200 kg aus (so weit reicht es laut Vorlesung)', () => {
    const heavy = variants.filter(([, c]) => reasonsAgainst('feinguss', c).includes('gross'))
    expect(heavy.length).toBeGreaterThan(3)
    for (const [id, c] of heavy) expect(Math.min(...c.kg), id).toBeGreaterThanOrEqual(300)
  })

  it('in jeder Aufgabe: falsche Verfahren haben einen Grund gegen sich, von den Gründen stimmt genau einer', () => {
    const reasonOf = (text: string) => (Object.keys(REASONS) as ReasonId[]).filter((r) => REASONS[r].text === text)
    const all = byKind('wahl', [2, 3])
    expect(all.length).toBeGreaterThan(150)
    for (const { calc, level } of all) {
      const base = PART_CASES.find((c) => c.id === calc.form.split(':')[2])!
      expect(calc.task.situation, calc.form).toContain(base.part)
      expect(calc.task.steps.length, calc.form).toBe(level)
      for (const step of calc.task.steps) {
        const c = step.id === 'geaendert' ? twisted(base)!.next : base
        if (step.id.startsWith('ausschluss-')) {
          const p = PROCESSES.find((x) => step.id === `ausschluss-${x.id}`)!
          const against = reasonsAgainst(p.id, c)
          for (const choice of step.choices) {
            const ids = reasonOf(choice.content)
            expect(ids.some((r) => against.includes(r)), `${calc.form} ${p.id}: ${choice.content}`).toBe(choice.correct)
          }
        } else {
          for (const choice of step.choices) {
            const p = PROCESSES.find((x) => x.name === choice.content)!
            expect(p.id === c.best, `${calc.form}: ${p.name}`).toBe(choice.correct)
            if (!choice.correct) expect(reasonsAgainst(p.id, c).length, `${calc.form}: ${p.name}`).toBeGreaterThan(0)
          }
        }
      }
      // Der Grund im zweiten Schritt steht nicht schon in einer Rückmeldung zum gleichen Verfahren
      const names = calc.task.steps[0].choices.map((x) => x.content)
      const asked = PROCESSES.find((p) => calc.task.steps[1].id === `ausschluss-${p.id}`)!
      if (excluded(base).length > 4) expect(names, calc.form).not.toContain(asked.name)
    }
  })

  it('falsche Gründe treffen auf das Verfahren nie zu', () => {
    for (const [id, c] of variants) for (const p of PROCESSES) for (const r of falseReasons(p.id, c)) expect(reasonsAgainst(p.id, c), `${id} ${p.id}: ${r}`).not.toContain(r)
  })
})

// ---------------------------------------------------------------- Denkfehler, gezieltes Üben, Abwechslung

describe('Form- und Gießverfahren: Denkfehler und Abwechslung', () => {
  it('jeder Denkfehler kommt in einer Frage oder Aufgabe vor und steht auf einer Lernkarte', () => {
    const used = new Set(live.flatMap((q) => misconceptionsIn(q)))
    for (const { calc } of POOL) for (const id of known) if (calc.task.steps.some((s) => stepShowsError(s, id))) used.add(id)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const id of known) {
      expect(used.has(id), `${id} kommt nicht vor`).toBe(true)
      expect(onCards.has(id), `${id} auf keiner Karte`).toBe(true)
    }
    for (const id of onCards) expect(known.has(id), id).toBe(true)
  })

  it('eine Adresse mit einem Denkfehler, der in der Aufgabe nicht vorkommt, gibt trotzdem eine Aufgabe', () => {
    const engine = konCourseEngine(COURSE)
    for (const level of LEVELS) for (const [i, m] of misconceptions.entries()) for (let k = 0; k < 6; k++) expect(engine.planGuidedTask({ level, seed: GENERATED_MIN + i * 31 + k * STEP }, m.id).steps.length, m.id).toBeGreaterThan(0)
  })

  it('Verfahren vergleichen: jedes Verfahren des Baums kommt vor', () => {
    const seen = new Set(['verloreneform', 'verlorenesmodell', 'dauerform'].flatMap((p) => byKind(`vergleich-${p}`, [2, 3], 1500)).map(({ calc }) => calc.substance))
    expect([...seen].sort()).toEqual(PROCESSES.filter((p) => p.branch).map((p) => p.id).sort())
  })

  it('jeder Generator nennt genau die Denkfehler, die in seinen Aufgaben vorkommen können', () => {
    for (const g of konGenerators(COURSE)) {
      const seen = new Set<string>()
      for (const { calc } of byKind(g.kind, LEVELS, 2500)) for (const id of known) if (calc.task.steps.some((s) => stepShowsError(s, id))) seen.add(id)
      for (const id of g.errors) expect(known.has(id), `${g.kind}: ${id}`).toBe(true)
      expect(g.errors.filter((id) => !seen.has(id)), `${g.kind}: kommt nie vor`).toEqual([])
    }
  })

  it('gezielt üben: zu jedem Denkfehler gibt es eine Aufgabe, in der er passieren kann', () => {
    const rng = createRng('kon-fokus')
    for (const m of misconceptions) {
      const ref = findKonTaskWithError(COURSE, m.id, [3, 2, 1], rng)
      expect(ref, m.id).not.toBeNull()
      const decoded = decodeSeed(ref!.seed)
      if (decoded?.kind === 'question') {
        expect(misconceptionsIn(bank.questions.find((q) => q.no === decoded.no)!), m.id).toContain(m.id)
        continue
      }
      const task = konCourseEngine(COURSE).planGuidedTask(ref!, m.id)
      expect(task.steps.some((s) => stepShowsError(s, m.id)), m.id).toBe(true)
    }
  })

  it('Abwechslung: unter 200 erzeugten Aufgaben einer Stufe mindestens 100 Formen, keine öfter als 3 %', () => {
    for (const level of LEVELS) {
      const counts = new Map<string, number>()
      for (const c of tasksAt(level, 200)) counts.set(c.form, (counts.get(c.form) ?? 0) + 1)
      expect(counts.size, `Stufe ${level}`).toBeGreaterThanOrEqual(100)
      expect(Math.max(...counts.values()), `Stufe ${level}`).toBeLessThanOrEqual(6)
    }
  })

  it('jede Art erzeugter Aufgaben kommt in ihren Stufen vor, keine überwiegt', () => {
    for (const level of LEVELS) {
      const kinds = Array.from({ length: 1000 }, (_, i) => KON_CALCS.generatorOf(COURSE, { level, seed: GENERATED_MIN + i * STEP })!.kind)
      const expected = KON_CALCS.generatorsOf(COURSE, level).map((g) => g.kind)
      expect([...new Set(kinds)].sort(), `Stufe ${level}`).toEqual([...expected].sort())
      for (const kind of expected) expect(kinds.filter((k) => k === kind).length, `Stufe ${level}: ${kind}`).toBeLessThanOrEqual(500)
    }
  })
})

describe('Form- und Gießverfahren: Engine und Lernkarten', () => {
  it('wählt nur angekreuzte Unterthemen', () => {
    const engine = konCourseEngine(COURSE, () => 0.5)
    const nos = engine.questionNos(1, new Set(['dauerform']))
    expect(nos.length).toBeGreaterThan(0)
    for (const no of nos) expect(bank.questions.find((q) => q.no === no)?.part).toBe('dauerform')
    const random = createRng('kon-unterthemen')
    const picking = konCourseEngine(COURSE, () => random.int(0, 999_999) / 1_000_000)
    for (const level of LEVELS) {
      for (let i = 0; i < 60; i++) {
        const seed = picking.nextSeed(level, undefined, new Set(['dauerform']))
        const decoded = decodeSeed(seed)
        const part = decoded?.kind === 'question' ? bank.questions.find((q) => q.no === decoded.no)?.part : KON_CALCS.generatorOf(COURSE, { level, seed })?.part
        expect(part, `Stufe ${level}, ${seed}`).toBe('dauerform')
      }
    }
  })

  it('Karten: Texte lassen sich setzen, jede hat ein Bild und mindestens zwei Beispiele', () => {
    const cards = cardsInTopic(COURSE)
    expect(cards.length).toBeGreaterThanOrEqual(8)
    for (const card of cards) {
      for (const text of [card.title, card.memo, card.note ?? 'x', card.when ?? 'x']) expectRenderable(text, card.id)
      expect(card.examples.length, card.id).toBeGreaterThanOrEqual(2)
    }
  })
})
