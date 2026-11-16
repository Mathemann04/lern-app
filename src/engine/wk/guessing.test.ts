import { describe, expect, it } from 'vitest'
import { GUESS_LOWER, GUESS_MARGIN, lengthStat } from '../quiz/answerLength.ts'
import { GENERATED_MIN, VARIANTS, questionSeed } from '../quiz/numbers.ts'
import { planQuestion } from '../quiz/plan.ts'
import { WK_CALCS, WK_TOPICS } from './engine.ts'

// Ratefallen wie in Chemie und Physik (chem/guessing.test.ts, S12): Je Thema und Stufe darf die richtige Antwort nicht viel
// öfter die längste (oder die kürzeste) sein als bei Zufall. Gemessen an allen Fassungen der Fragen mit einer richtigen
// Antwort und an 300 erzeugten Rechnungen je Stufe; Auswahlen mit längster Antwort unter 30 Zeichen zählen nicht.

type Choices = readonly { readonly content: string; readonly correct: boolean }[]
const MIN_COUNT = 20

function bankChoices(course: string, level: 1 | 2 | 3): Choices[] {
  const topic = WK_TOPICS.find((t) => t.bank.course === course)!
  const out: Choices[] = []
  for (const q of topic.bank.questions) {
    if (q.kind !== 'single' || q.level !== level) continue
    for (let v = 0; v < VARIANTS; v++) out.push(planQuestion(q, topic.misconceptions, { level, seed: questionSeed(q.no, v) }, v).steps[0].choices)
  }
  return out
}

function calcChoices(course: string, level: 1 | 2 | 3): Choices[] {
  const out: Choices[] = []
  for (let s = 0; s < 300; s++) {
    const calc = WK_CALCS.generatedCalc(course, { level, seed: GENERATED_MIN + s * 977 })
    if (calc) for (const step of calc.task.steps) out.push(step.choices)
  }
  return out
}

const percent = (x: number) => `${Math.round(x * 100)} %`

describe('Werkstoffkunde: Ratefallen', () => {
  const cells = WK_TOPICS.flatMap((t) => ([1, 2, 3] as const).flatMap((level) => [[t.bank.course, level, 'Fragen'] as const, [t.bank.course, level, 'Rechnungen'] as const]))
  it.each(cells)('%s, Stufe %i, %s: richtige Antwort nicht zu oft die längste oder kürzeste', (course, level, kind) => {
    const stat = lengthStat(kind === 'Fragen' ? bankChoices(course, level) : calcChoices(course, level))
    if (stat.count < MIN_COUNT) return
    const limit = stat.chance + GUESS_MARGIN
    expect(stat.longest, `längste: ${percent(stat.longest)} bei ${stat.count} Auswahlen, erlaubt ${percent(limit)}`).toBeLessThanOrEqual(limit)
    expect(stat.shortest, `kürzeste: ${percent(stat.shortest)} bei ${stat.count} Auswahlen, erlaubt ${percent(limit)}`).toBeLessThanOrEqual(limit)
    if (kind === 'Rechnungen') return
    const lower = stat.chance - GUESS_LOWER
    expect(stat.longest + stat.shortest, `längste oder kürzeste: ${percent(stat.longest + stat.shortest)}, mindestens ${percent(lower)}`).toBeGreaterThanOrEqual(lower)
  })
})

// Auch die Form verrät nichts (wie chem/guessing.test.ts): „Weil“ am Anfang, Punkt am Ende, groß oder klein
describe('Werkstoffkunde: Form der richtigen Antwort', () => {
  const firstWord = (t: string) => t.trim().split(/[\s,;:]/)[0]
  const endsWithDot = (t: string) => /[.!?]$/.test(t.trim())
  const startCase = (t: string) => (/^[A-ZÄÖÜ]/.test(t.trim()) ? 'groß' : /^[a-zäöü]/.test(t.trim()) ? 'klein' : 'anders')
  it.each(WK_TOPICS.map((t) => [t.bank.course, t] as const))('%s', (_course, topic) => {
    for (const q of topic.bank.questions) {
      if (q.kind !== 'single') continue
      const wrong = q.wrong.map((w) => w.text)
      const right = q.correct.text
      if (wrong.every((w) => firstWord(w) === 'Weil')) expect(firstWord(right), q.id).toBe('Weil')
      if (wrong.every(endsWithDot)) expect(endsWithDot(right), q.id).toBe(true)
      if (!wrong.some(endsWithDot)) expect(endsWithDot(right), q.id).toBe(false)
      for (const c of ['groß', 'klein']) if (wrong.every((w) => startCase(w) === c)) expect(startCase(right), q.id).toBe(c)
    }
  })
})
