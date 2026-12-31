import type { Explanation } from '../../explain/texts.ts'
import type { Chosen, ExamItem, ExamItemBuild, ExamOption, ExamTask, KeyPoint, SequenceItem } from '../../exam/types.ts'
import { truthOf } from '../../exam/grade.ts'
import type { Choice, GuidedStep } from '../../guided/types.ts'
import type { NumericAnswer } from '../../quantity/judge.ts'
import { readNumber } from '../../quantity/numberDe.ts'
import type { Calc } from '../../quiz/calc.ts'
import { type Rational, ratSign, ratToNumber } from '../../rational.ts'
import { type Rng, createRng } from '../../random/rng.ts'
import { konGenerators } from '../engine.ts'

// Bausteine der Klausuraufgaben in Konstruktion 1 (M15 Schritt 4, docs/PLAN-M15.md, „Klausurmodus“): Fragen aus den Schritten der
// erzeugten Aufgaben, offene Antworten mit Stichpunkten, Bilder ordnen und Folgefehler (Muster wk/exam/task3.ts).

// ---------------------------------------------------------------- Aufgaben der Themen holen

// Aufgabe einer Art auf dieser Stufe; zieht neu, bis sie brauchbar ist (und zu accept passt). null: nichts gefunden
export function pull(rng: Rng, course: string, kind: string, level: 1 | 2 | 3, accept: (c: Calc) => boolean = () => true): Calc | null {
  const generator = konGenerators(course).find((g) => g.kind === kind)
  if (!generator) throw new Error(`Keine Aufgabenart ${kind} in ${course}`)
  for (let i = 0; i < 60; i++) {
    const calc = generator.generate(level, rng, { level, seed: 0 })
    if (calc && accept(calc)) return calc
  }
  return null
}

export function stepOf(calc: Calc, id: string): GuidedStep {
  const step = calc.task.steps.find((s) => s.id === id)
  if (!step) throw new Error(`Schritt ${id} fehlt in ${calc.form}`)
  return step
}
export const hasStep = (calc: Calc, id: string) => calc.task.steps.some((s) => s.id === id)

// ---------------------------------------------------------------- Zahlen in Antworten

// Zahl einer Antwort, so wie die Schritte sie schreiben („$10\,900$ € im Jahr“ → 10900); null bei Text
export function valueOfContent(content: string): Rational | null {
  const match = /^\$(-?[\d{},\\]+?)(?:\\,\\text\{[^}]*\}(?:\^[23])?|\\,\\%|\^\{?\\circ\}?)?\$/.exec(content)
  return match ? readNumber(match[1].replaceAll('\\,', '').replace('{,}', ',')) : null
}

export const isRational = (v: unknown): v is Rational => typeof v === 'object' && v !== null && typeof (v as Rational).n === 'bigint' && typeof (v as Rational).d === 'bigint'
// eigenes Ergebnis einer früheren Frage als Zahl über null
export function ownValue(chosen: Chosen, id: string): Rational | null {
  const v = chosen(id).value
  return isRational(v) && ratSign(v) > 0 ? v : null
}
// dasselbe mit Vorzeichen (Umformgrad): nur null geht nicht
export function ownSigned(chosen: Chosen, id: string): Rational | null {
  const v = chosen(id).value
  return isRational(v) && ratSign(v) !== 0 ? v : null
}
export function positive(chosen: Chosen, id: string): number | null {
  const v = ownValue(chosen, id)
  return v && ratToNumber(v)
}

// Zahlenschritt ohne eigene Eingabe zum Eintippen ergänzen: Wert, Einheit und die falschen Werte aus den Antworten
export function typable(step: GuidedStep, value: Rational, unit: string): GuidedStep {
  const wrongs = step.choices.flatMap((c) => {
    const v = c.correct ? null : valueOfContent(c.content)
    return v && c.errorRuleId ? [{ rule: c.errorRuleId, value: v, ...(c.whyWrong ? { why: c.whyWrong } : {}) }] : []
  })
  return { ...step, numeric: { value, unit, wrongs } }
}

// ohne die Antwort, die eine spätere Frage ohnehin ausschließt („Warum scheidet … hier aus?“); null: dann blieben zu wenige
export function without(step: GuidedStep, content: string): GuidedStep | null {
  const choices = step.choices.filter((c) => c.correct || c.content !== content)
  return choices.length >= 3 ? { ...step, choices } : null
}

// ---------------------------------------------------------------- Fragen

export type Head = {
  readonly id: string
  readonly points: number
  readonly title?: string
  readonly question?: string
  // Bild zur Frage; ohne Angabe keines (viele Bilder stehen schon oben auf dem Blatt oder beim Teil)
  readonly figure?: string
  // in der Klausur selbst geschrieben: Antworten erst nach „Auf Papier gelöst“ (bei Zahlen immer)
  readonly paper?: boolean
  readonly dependsOn?: readonly string[]
  readonly hideQuestion?: true
}

function optionOf(c: Choice, numeric?: NumericAnswer): ExamOption {
  const value = c.correct && numeric ? numeric.value : valueOfContent(c.content)
  return {
    id: c.content,
    content: c.content,
    ...(value ? { value } : {}),
    ...(c.figure ? { figure: c.figure } : {}),
    ...(c.errorRuleId ? { errorRuleId: c.errorRuleId } : {}),
    ...(!c.correct && c.whyWrong ? { why: c.whyWrong } : {}),
  }
}
const rightOf = (step: GuidedStep) => step.choices.find((c) => c.correct)!
const buildOf = (step: GuidedStep): ExamItemBuild => {
  const right = rightOf(step).content
  return { options: step.choices.map((c) => optionOf(c, step.numeric)), expected: right, correct: right, explanation: step.explanation, ...(step.numeric ? { numeric: step.numeric } : {}) }
}

const frame = (step: GuidedStep, head: Head) => ({
  id: head.id,
  title: head.title ?? step.title,
  question: head.question ?? step.question,
  points: head.points,
  dependsOn: head.dependsOn ?? [],
  ...(head.hideQuestion ? { hideQuestion: true as const } : {}),
  ...((head.paper ?? step.numeric !== undefined) ? { paperFirst: true } : {}),
  ...(head.figure ? { figure: head.figure } : {}),
  cards: step.cards,
})

// Frage aus einem Schritt mit Antworten
export function stepItem(step: GuidedStep, head: Head): ExamItem {
  const build = buildOf(step)
  return { ...frame(step, head), build: () => build }
}

// Fragen aus einem Zuordnen-Schritt: je Zeile eine Frage, die Ziele als Antworten. pick: welche Zeilen, in welcher Reihenfolge
export function rowItems(step: GuidedStep, prefix: string, points: number, ask: (row: string, at: number) => Pick<Head, 'title' | 'question'>, spec: { readonly pick?: readonly string[]; readonly figure?: string; readonly explain?: (answer: string, row: string) => Explanation } = {}): ExamItem[] {
  const { rows, targets } = step.match!
  const picked = spec.pick ? spec.pick.map((id) => rows.find((r) => r.id === id)!) : rows
  return picked.map((row, i): ExamItem => {
    const options = targets.map((t): ExamOption => {
      const trap = t.id === row.answer ? undefined : row.traps.find((x) => x.target === t.id)
      return { id: t.content, content: t.content, ...(trap ? { errorRuleId: trap.errorRuleId, why: trap.whyWrong } : {}) }
    })
    const right = targets.find((t) => t.id === row.answer)!.content
    const build: ExamItemBuild = { options, expected: right, correct: right, explanation: spec.explain?.(row.answer, row.id) ?? step.explanation }
    return {
      id: `${prefix}-${i + 1}`,
      points,
      dependsOn: [],
      cards: step.cards,
      title: step.title,
      question: step.question,
      ...ask(row.content, i),
      ...(spec.figure && i === 0 ? { figure: spec.figure } : {}),
      build: () => build,
    }
  })
}

// ---------------------------------------------------------------- Offene Antworten und Reihenfolgen

export type OpenSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly points: number
  readonly keys: readonly (readonly [id: string, text: string, points: number])[]
  // Musterlösung als Bild, erst beim Vergleichen
  readonly solution?: string
  readonly note?: string
  readonly why: Explanation
  readonly cards: readonly string[]
  readonly figure?: string
  // erscheint erst, wenn diese Fragen beantwortet sind, sonst verriete ihr Text deren Antwort (vorher steht nur der Titel da)
  readonly dependsOn?: readonly string[]
}

export function openItem(spec: OpenSpec): ExamItem {
  const keys = spec.keys.map(([id, text, points]): KeyPoint => ({ id, text, points }))
  const right = 'musterloesung'
  const build: ExamItemBuild = {
    options: [{ id: right, content: keys.map((k) => k.text).join('; ') }],
    expected: right,
    correct: right,
    explanation: spec.why,
    open: { keys, ...(spec.solution ? { figure: spec.solution } : {}), ...(spec.note ? { note: spec.note } : {}) },
  }
  return { id: spec.id, title: spec.title, question: spec.question, points: spec.points, dependsOn: spec.dependsOn ?? [], ...(spec.dependsOn?.length ? { hideQuestion: true as const } : {}), cards: spec.cards, ...(spec.figure ? { figure: spec.figure } : {}), build: () => build }
}

// Bilder oder Sätze ordnen; items in der richtigen Reihenfolge, gezeigt werden sie gemischt mit Buchstaben
export function sequenceItem(rng: Rng, spec: { readonly id: string; readonly title: string; readonly question: string; readonly points: number; readonly items: readonly Omit<SequenceItem, 'label'>[]; readonly why: Explanation; readonly cards: readonly string[] }): ExamItem {
  const order = spec.items.map((x) => x.id)
  let start = rng.shuffle(order)
  while (start.join() === order.join()) start = rng.shuffle(order)
  const items = start.map((id, i): SequenceItem => ({ ...spec.items.find((x) => x.id === id)!, label: String.fromCharCode(65 + i) }))
  const letters = order.map((id) => items.find((x) => x.id === id)!.label).join(', ')
  const build: ExamItemBuild = { options: [{ id: letters, content: letters }], expected: letters, correct: letters, explanation: spec.why, sequence: { items, order } }
  return { id: spec.id, title: spec.title, question: spec.question, points: spec.points, dependsOn: [], cards: spec.cards, build: () => build }
}

// ---------------------------------------------------------------- Folgefehler

// mit den eigenen Antworten weitergerechnet: so viele Antworten mindestens
const MIN_OPTIONS = 4
// eigenes Ergebnis so nah am richtigen (Rundung der eigenen Zwischenwerte): zählt als das richtige. Wo genauer geprüft wird (Biegen: 0,1 mm),
// setzt followItem eine engere Grenze (same)
const SAME_SHARE = 0.03
const near = (a: unknown, b: unknown, share: number) => isRational(a) && isRational(b) && ratSign(b) !== 0 && Math.abs(ratToNumber(a) / ratToNumber(b) - 1) < share

// Frage, die mit früheren Antworten weiterrechnet. own rechnet den Schritt mit den eigenen Antworten (null: damit lässt sich nicht
// weiterrechnen, dann gilt die richtige Rechnung). Zur Wahl stehen das eigene Ergebnis, seine typischen Fehler und das ganz richtige
export function followItem(key: string, step: GuidedStep, head: Head & { readonly dependsOn: readonly string[] }, own: (chosen: Chosen, rng: Rng) => GuidedStep | null, same = SAME_SHARE): ExamItem {
  const truthBuild = buildOf(step)
  const right = truthBuild.options.find((o) => o.id === truthBuild.correct)!
  return {
    ...frame(step, head),
    build: (chosen, truth): ExamItemBuild => {
      if (head.dependsOn.every((d) => chosen(d).id === truth(d).id)) return truthBuild
      const mark = `${key}:${head.id}:${head.dependsOn.map((d) => chosen(d).id).join('|')}`
      const ownStep = own(chosen, createRng(mark))
      if (!ownStep) return truthBuild
      const mine = optionOf(rightOf(ownStep), ownStep.numeric)
      if (mine.id === right.id || near(mine.value, right.value, same)) return truthBuild
      const plain = ({ id, content, value, figure }: ExamOption): ExamOption => ({ id, content, ...(value === undefined ? {} : { value }), ...(figure ? { figure } : {}) })
      const options: ExamOption[] = [plain(mine), plain(right)]
      const add = (o: ExamOption) => {
        if (!options.some((x) => x.id === o.id || near(o.value, x.value, SAME_SHARE))) options.push(o)
      }
      for (const c of ownStep.choices) if (!c.correct) add(optionOf(c))
      for (const o of truthBuild.options) if (options.length < MIN_OPTIONS) add(o)
      return {
        options: createRng(`${mark}:wahl`).shuffle(options),
        expected: mine.id,
        correct: right.id,
        explanation: ownStep.explanation,
        ...(ownStep.numeric ? { numeric: ownStep.numeric } : {}),
        ...(isRational(right.value) && ownStep.numeric ? { correctValue: right.value } : {}),
      }
    },
  }
}

// ---------------------------------------------------------------- Aufgabe zur Nummer

// Steht die richtige Antwort einer Frage als einzige gemeinsame auch in der Liste einer anderen, verriete das Vergleichen der Listen
// sie. Fragen, die erst nach ihr erscheinen, zählen nicht (inhaltliche Prüfung, 29.12.2026)
function listsTell(task: ExamTask): boolean {
  const items = task.parts.flatMap((p) => p.items)
  const truth = truthOf(task)
  const after = (id: string): readonly string[] => items.find((x) => x.id === id)!.dependsOn.flatMap((d) => [d, ...after(d)])
  const lists = items.flatMap(({ id }) => {
    const { build } = truth.get(id)!
    return build.open || build.sequence ? [] : [{ id, before: after(id), right: build.correct, all: build.options.map((o) => o.id) }]
  })
  return lists.some((a) =>
    lists.some((b) => {
      if (a === b || b.before.includes(a.id)) return false
      const both = a.all.filter((x) => b.all.includes(x))
      return both.length === 1 && both[0] === a.right
    }),
  )
}

// Gleiche Nummer, gleiche Aufgabe; attempt darf null liefern (dann mit neuen Zufallszahlen), die letzten 100 bleiben gemerkt
export function examBuilder(no: number, attempt: (rng: Rng, key: string) => ExamTask | null): (seed: number) => ExamTask {
  const cache = new Map<number, ExamTask>()
  return (seed) => {
    const known = cache.get(seed)
    if (known) return known
    const key = `kon-klausur-${no}:${seed}`
    const rng = createRng(key)
    for (let i = 0; i < 80; i++) {
      const task = attempt(rng, key)
      if (task && !listsTell(task)) {
        if (cache.size > 100) cache.clear()
        cache.set(seed, task)
        return task
      }
    }
    throw new Error(`Konstruktion, Klausuraufgabe ${no}: keine Aufgabe zur Nummer ${seed}`)
  }
}

// eine der Arten, so oft wie ihr Gewicht
export function weighted<T extends string>(rng: Rng, weights: Readonly<Record<T, number>>): T {
  const kinds = Object.keys(weights) as T[]
  return rng.pick(kinds.flatMap((k) => Array.from({ length: weights[k] }, () => k)))
}

export const sumPoints = (items: readonly ExamItem[]) => items.reduce((sum, x) => sum + x.points, 0)
