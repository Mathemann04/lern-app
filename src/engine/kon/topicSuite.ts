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
import { konErrorRulesOf } from './errorRules.ts'
import { KON_CALCS, KON_TOPICS, konCourseEngine, konGenerators } from './engine.ts'
import { findKonTaskWithError } from './focus.ts'

// Gemeinsame Prüfung eines Themas in Konstruktion (seit M15 Schritt 1b; Vorbild giessverfahren.test.ts): Fragensammlung, erzeugte
// Aufgaben, verbotene Aussagen, Denkfehler auf Karten, gezieltes Üben, Abwechslung. Ein Thema ruft konTopicSuite in seiner Testdatei auf
// und prüft dort nur noch seine eigenen Rechnungen nach. Aufgeteilt auf mehrere Testdateien, damit sie nebeneinander laufen.

export const LEVELS = [1, 2, 3] as const
export const STEP = 7919

export type TopicOptions = {
  readonly course: string
  // Denkfehler, die nirgends als Tatsache stehen dürfen; jedes Muster passt auf eine falsche Aussage der Liste
  readonly forbidden: readonly RegExp[]
  readonly minCards: number
  // Fragen je Stufe; Themen, in denen vor allem gerechnet wird, brauchen weniger (docs/PLAN-M15.md, „Umfang“)
  readonly minQuestions?: number
  // Schritte mit weniger als vier Antworten (Id des Schritts → Anzahl)
  readonly fewer?: Readonly<Record<string, number>>
  // seit Schritt 9: Die Erklärung eines Schritts nimmt die Antwort eines späteren nicht vorweg; Ausnahmen „früher>später“, bei denen das gewollt ist
  readonly quiet?: readonly string[]
}

export function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN(?![A-Z0-9])|\[object/)
  expect(text, `${context}: Leerzeichen vor Satzzeichen oder doppelt`).not.toMatch(/ [.,;!?](\s|$)| {2}/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
    else expect(segment.text, `${context}: Unicode-Hochzahl außerhalb von $…$`).not.toMatch(/[₀-₉⁰-⁹⁺⁻]/)
  }
}
export const expectExplanation = (e: Explanation, context: string) => {
  expectRenderable(e.detailed, `${context} (ausführlich)`)
  expectRenderable(e.short, `${context} (kurz)`)
}
// Wortstämme (erste fünf Buchstaben) ohne Füllwörter: Sagt ein Text dasselbe wie die Antwort, nur anders gebaut?
const FILLER = new Set(['nicht', 'einen', 'einer', 'eines', 'dann', 'denn', 'wird', 'werden', 'sind', 'damit', 'mehr', 'weil', 'diese', 'dieser', 'dieses', 'kommt', 'teil', 'teile'])
const stems = (text: string) => new Set((text.toLowerCase().replace(/\$[^$]*\$/g, ' ').match(/[a-zäöüß]{4,}/g) ?? []).filter((w) => !FILLER.has(w)).map((w) => w.slice(0, 5)))
// mindestens drei Wörter und 60 % der Antwort, die weder in der Frage noch in der gewählten Antwort stehen
export function retells(why: string, answer: string, known: string): boolean {
  const seen = stems(known)
  const fresh = [...stems(answer)].filter((w) => !seen.has(w))
  const said = stems(why)
  const hits = fresh.filter((w) => said.has(w)).length
  return hits >= 3 && hits >= 0.6 * fresh.length
}
const normalized = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').replace(/[.!?…\s]+$/, '').trim()

export const tasksAt = (course: string, level: Level, count: number): Calc[] =>
  Array.from({ length: count }, (_, i) => KON_CALCS.generatedCalc(course, { level, seed: GENERATED_MIN + i * STEP })!)
export const byKind = (course: string, kind: string, levels: readonly Level[], count = 400): { calc: Calc; level: Level }[] =>
  levels.flatMap((level) =>
    Array.from({ length: count }, (_, i) => ({ level, seed: GENERATED_MIN + i * STEP }))
      .filter((ref) => KON_CALCS.generatorOf(course, ref)?.kind === kind)
      .map((ref) => ({ calc: KON_CALCS.generatedCalc(course, ref)!, level })),
  )
export const correctOf = (step: GuidedStep) => step.choices.find((c) => c.correct)!

export function konTopicSuite({ course: COURSE, forbidden, minCards, minQuestions = 15, fewer = {}, quiet }: TopicOptions) {
  const topic = KON_TOPICS.find((t) => t.bank.course === COURSE)!
  const { bank, misconceptions } = topic
  // Denkfehler der Fragen; erzeugte Aufgaben und Karten kennen dazu die Rechenfehler des Themas (errorRules.ts)
  const inBank = new Set(misconceptions.map((m) => m.id))
  const rules = konErrorRulesOf(COURSE)
  const known = new Set([...inBank, ...rules.map((r) => r.id)])
  const live = bank.questions.filter((q) => !bank.retired.includes(q.no))
  const POOL = LEVELS.flatMap((level) => tasksAt(COURSE, level, 300).map((calc) => ({ level, calc })))

  describe(`${COURSE}: Fragensammlung`, () => {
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
      for (const r of rules) expect(r.id).toMatch(/^kon-(?!mis-)[a-z0-9-]+$/)
      expect(known.size).toBe(misconceptions.length + rules.length)
    })

    it(`hat in jeder Stufe mindestens ${minQuestions} Fragen`, () => {
      const { course: entry } = courseById(COURSE)!
      expect(entry.levels.map((l) => l.level)).toEqual([...LEVELS])
      for (const level of entry.levels) {
        expect(isLevelAvailable(entry, level.level)).toBe(true)
        expect(live.filter((q) => q.level === level.level).length, `Stufe ${level.level}`).toBeGreaterThanOrEqual(minQuestions)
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
        expect(inBank.has(option.misconception), `${id}: Denkfehler ${option.misconception}`).toBe(true)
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
        expect(inBank.has(trap.misconception), `${id}: ${trap.misconception}`).toBe(true)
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
        expect(inBank.has(trap.misconception), `${id}: ${trap.misconception}`).toBe(true)
      }
      for (const pair of q.pairs) for (const text of [pair.left, pair.right]) expectRenderable(text, `${id}/${pair.id}`)
    }

    it('hat Denkfehler mit Namen, falscher Aussage und Erklärung', () => {
      for (const r of rules) {
        expectRenderable(r.name, r.id)
        expect(latexProblem(r.wrongFormula, { checkUgly: false }), r.id).toBeNull()
        expectExplanation(r.why, r.id)
      }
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

  describe(`${COURSE}: verbotene richtige Antworten`, () => {
    it('keine richtige Antwort, Erklärung oder Karte enthält einen Denkfehler als Tatsache', () => {
      const facts: [string, string][] = []
      for (const q of live) {
        if (q.kind === 'single' || q.kind === 'multi') for (const c of correctOptionsOf(q)) facts.push([q.id, c.text])
        facts.push([q.id, q.explanation.detailed], [q.id, q.explanation.short])
      }
      for (const { calc } of POOL) for (const s of calc.task.steps) facts.push([calc.form, `${s.explanation.detailed} ${s.explanation.short}`], ...s.choices.filter((c) => c.correct).map((c): [string, string] => [calc.form, c.content]))
      for (const card of cardsInTopic(COURSE)) facts.push([card.id, `${card.memo} ${card.note ?? ''}`])
      for (const [id, text] of facts) for (const pattern of forbidden) expect(text, `${id}: ${pattern}`).not.toMatch(pattern)
      // der Test sucht nicht ins Leere
      for (const pattern of forbidden) expect(misconceptions.some((m) => pattern.test(m.wrongText)), String(pattern)).toBe(true)
    })

    it('„Warum ist das falsch?“ nennt nie die richtige Antwort des Schritts', () => {
      const told = (why: string, answer: string) => normalized(why).includes(normalized(answer))
      for (const q of live) {
        if (q.kind !== 'single' || q.correct.text.length < 8) continue
        for (const w of q.wrong) {
          const why = w.why ?? misconceptions.find((m) => m.id === w.misconception)!.why
          expect(told(`${why.detailed} ${why.short}`, q.correct.text), `${q.id}/${w.id}`).toBe(false)
        }
      }
      for (const { calc } of POOL) {
        for (const s of calc.task.steps) {
          const right = s.choices.find((c) => c.correct)
          if (!right || right.content.length < 8) continue
          for (const c of s.choices) if (c.whyWrong) expect(told(`${c.whyWrong.detailed} ${c.whyWrong.short}`, right.content), `${calc.form} ${s.id} „${c.content}“`).toBe(false)
        }
      }
    })

    it('„Warum ist das falsch?“ erzählt die richtige Antwort auch nicht mit fast denselben Wörtern nach', () => {
      // der Test sucht nicht ins Leere
      expect(retells('Zwischen den Maschinen liegt ein Teil viel länger, als daran gearbeitet wird.', 'Ein Teil liegt länger, als daran gearbeitet wird', 'Was stimmt?')).toBe(true)
      for (const q of live) {
        const whyOf = (w: { misconception: string; why?: Explanation }) => w.why ?? misconceptions.find((m) => m.id === w.misconception)!.why
        if (q.kind === 'single' || q.kind === 'multi') {
          for (const right of correctOptionsOf(q)) for (const w of q.wrong) for (const why of [whyOf(w).detailed, whyOf(w).short]) expect(retells(why, right.text, `${q.prompt} ${w.text}`), `${q.id}/${w.id}: ${right.text}`).toBe(false)
        }
        if (q.kind === 'match') {
          for (const t of q.traps) {
            const pair = q.pairs.find((p) => p.id === t.pair)!
            for (const why of [whyOf(t).detailed, whyOf(t).short]) expect(retells(why, pair.right, `${pair.left} ${t.right}`), `${q.id}: ${pair.left} → ${t.right}`).toBe(false)
          }
        }
      }
      for (const { calc } of POOL) {
        for (const s of calc.task.steps) {
          const right = s.choices.find((c) => c.correct)
          if (!right) continue
          for (const c of s.choices) if (c.whyWrong) for (const why of [c.whyWrong.detailed, c.whyWrong.short]) expect(retells(why, right.content, `${s.question} ${c.content}`), `${calc.form} ${s.id} „${c.content}“: ${why}`).toBe(false)
        }
      }
    })
  })

  describe(`${COURSE}: erzeugte Aufgaben`, () => {
    if (quiet)
      it('die Erklärung eines Schritts verrät die Antwort eines späteren nicht', () => {
        const found = new Set<string>()
        for (const { calc } of POOL) {
          const { steps } = calc.task
          steps.forEach((later, k) => {
            const right = later.choices.find((c) => c.correct)
            if (!right || later.numeric || right.content.replace(/\$[^$]*\$/g, '').trim().length < 12) return
            for (const s of steps.slice(0, k)) {
              if (quiet.includes(`${s.id}>${later.id}`)) continue
              for (const text of [s.explanation.detailed, s.explanation.short])
                if (normalized(text).includes(normalized(right.content)) || retells(text, right.content, later.question)) found.add(`${s.id}>${later.id}: ${right.content}`)
            }
          })
        }
        expect([...found]).toEqual([])
      })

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
      if (spots) expect(step.choices.length, ctx).toBeGreaterThanOrEqual(3)
      else expect(step.choices.length, ctx).toBe(fewer[step.id] ?? 4)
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
  })

  describe(`${COURSE}: Denkfehler und Abwechslung`, () => {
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
      for (const level of LEVELS) for (const [i, id] of [...known].entries()) for (let k = 0; k < 6; k++) expect(engine.planGuidedTask({ level, seed: GENERATED_MIN + i * 31 + k * STEP }, id).steps.length, id).toBeGreaterThan(0)
    })

    it('jeder Generator nennt genau die Denkfehler, die in seinen Aufgaben vorkommen können', () => {
      for (const g of konGenerators(COURSE)) {
        const seen = new Set<string>()
        for (const { calc } of byKind(COURSE, g.kind, LEVELS, 1500)) for (const id of known) if (calc.task.steps.some((s) => stepShowsError(s, id))) seen.add(id)
        for (const id of g.errors) expect(known.has(id), `${g.kind}: ${id}`).toBe(true)
        expect(g.errors.filter((id) => !seen.has(id)), `${g.kind}: kommt nie vor`).toEqual([])
        expect([...seen].filter((id) => !g.errors.includes(id)), `${g.kind}: nicht genannt`).toEqual([])
      }
    })

    it('im freien Modus kommen genau die Aufgabenarten, bei denen es Zahlen einzutippen gibt', () => {
      for (const g of konGenerators(COURSE))
        for (const { calc } of byKind(COURSE, g.kind, LEVELS, 300)) expect(calc.task.steps.some((s) => s.numeric), `${g.kind}: ${calc.form}`).toBe(Boolean(g.free))
    })

    it('gezielt üben: zu jedem Denkfehler gibt es eine Aufgabe, in der er passieren kann', () => {
      const rng = createRng('kon-fokus')
      for (const id of known) {
        const ref = findKonTaskWithError(COURSE, id, [3, 2, 1], rng)
        expect(ref, id).not.toBeNull()
        const decoded = decodeSeed(ref!.seed)
        if (decoded?.kind === 'question') {
          expect(misconceptionsIn(bank.questions.find((q) => q.no === decoded.no)!), id).toContain(id)
          continue
        }
        const task = konCourseEngine(COURSE).planGuidedTask(ref!, id)
        expect(task.steps.some((s) => stepShowsError(s, id)), id).toBe(true)
      }
    })

    it('Abwechslung: unter 200 erzeugten Aufgaben einer Stufe mindestens 100 Formen, keine öfter als 3 %', () => {
      for (const level of LEVELS) {
        const counts = new Map<string, number>()
        for (const c of tasksAt(COURSE, level, 200)) counts.set(c.form, (counts.get(c.form) ?? 0) + 1)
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

  describe(`${COURSE}: Engine und Lernkarten`, () => {
    it('wählt nur angekreuzte Unterthemen', () => {
      const { course: entry } = courseById(COURSE)!
      const random = createRng('kon-unterthemen')
      const picking = konCourseEngine(COURSE, () => random.int(0, 999_999) / 1_000_000)
      for (const { id } of entry.parts ?? []) {
        for (const level of LEVELS) {
          for (let i = 0; i < 20; i++) {
            const seed = picking.nextSeed(level, undefined, new Set([id]))
            const decoded = decodeSeed(seed)
            const part = decoded?.kind === 'question' ? bank.questions.find((q) => q.no === decoded.no)?.part : KON_CALCS.generatorOf(COURSE, { level, seed })?.part
            expect(part, `Stufe ${level}, ${seed}`).toBe(id)
          }
        }
      }
    })

    it('Karten: Texte lassen sich setzen, mindestens zwei Beispiele', () => {
      const cards = cardsInTopic(COURSE)
      expect(cards.length).toBeGreaterThanOrEqual(minCards)
      for (const card of cards) {
        for (const text of [card.title, card.memo, card.note ?? 'x', card.when ?? 'x']) expectRenderable(text, card.id)
        expect(card.examples.length, card.id).toBeGreaterThanOrEqual(2)
      }
    })
  })
}
