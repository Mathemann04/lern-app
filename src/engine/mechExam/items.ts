import { truthOf } from '../exam/grade.ts'
import type { Chosen, ExamEntries, ExamItem, ExamItemBuild, ExamOption, ExamTask } from '../exam/types.ts'
import type { Explanation } from '../explain/texts.ts'
import type { GuidedStep } from '../guided/types.ts'
import { type MechAnswer, UNIT_DEG, checkMechEntries, isRightValue, readMechEntry } from '../mech/free.ts'
import { type Term, type Wrong, apart } from '../mech/frameTasks.ts'
import { dec } from '../mech/planar.ts'
import { type Rng, createRng } from '../random/rng.ts'

// Bausteine der Klausuraufgaben in Technische Mechanik 1 (M11 Schritt 4a, docs/PLAN-M11.md, „Klausurmodus“): Fragen aus den
// Schritten der geführten Aufgaben (Bilder, Gleichungen) und Werte zum Auswählen oder Eintippen. Folgefehler: Hängt ein Wert
// von früheren Ergebnissen ab und sind sie falsch, rechnet die Engine die Frage mit den eigenen Werten neu. Was man
// in der Klausur hinschreibt oder zeichnet, löst man zuerst auf Papier (paperFirst).

export type Head = {
  readonly id: string
  readonly title: string
  readonly points: number
  // ohne Angabe die Frage des Schritts
  readonly question?: string
  readonly dependsOn?: readonly string[]
  // Der Text der Frage verriete die Antwort einer Frage davor: erst zeigen, wenn sie beantwortet ist
  readonly hide?: boolean
  // nur auswählen, nichts aufzuschreiben: Antworten gleich zeigen
  readonly quick?: boolean
}

const head = (h: Head, question: string, cards: readonly string[]) => ({
  id: h.id,
  title: h.title,
  question: h.question ?? question,
  points: h.points,
  dependsOn: h.dependsOn ?? [],
  ...(h.hide ? { hideQuestion: true as const } : {}),
  ...(h.quick ? {} : { paperFirst: true }),
  cards,
})

// Frage aus einem Schritt mit festen Antworten (Bilder, Gleichung wählen, Gleichung aufstellen); valueOf: was eine Antwort für
// spätere Fragen wert ist, z. B. die Glieder einer Gleichung
export function stepItem(step: GuidedStep, h: Head, valueOf?: (content: string) => unknown): ExamItem {
  const options = step.choices.map((c): ExamOption => {
    const value = valueOf?.(c.content)
    return {
      id: c.content,
      content: c.content,
      ...(value === undefined ? {} : { value }),
      ...(c.statics ? { statics: c.statics } : {}),
      ...(c.errorRuleId ? { errorRuleId: c.errorRuleId } : {}),
      ...(c.whyWrong ? { why: c.whyWrong } : {}),
    }
  })
  const right = step.choices.find((c) => c.correct)!.content
  const build: ExamItemBuild = { options, expected: right, correct: right, explanation: step.explanation }
  return { ...head(h, step.question, step.cards), build: () => build }
}

// Momentengleichung als Frage: Jede Antwort trägt ihre Glieder, damit die Werte danach mit der eigenen Gleichung weiterrechnen
export function equationItem(step: GuidedStep, h: Head, right: readonly Term[], wrongs: readonly Wrong[]): ExamItem {
  const correct = step.choices.find((c) => c.correct)!.content
  return { ...stepItem(step, h, (content) => (content === correct ? right : wrongs.find((w) => w.content === content)?.terms)), wide: true }
}
export const ownTerms = (chosen: Chosen, id: string) => chosen(id).value as readonly Term[] | undefined

// ---------------------------------------------------------------- Werte

// Ein Ergebnis mit seinen typischen Fehlern (answer.wrongs, ohne answer.follow: Folgefehler rechnet own neu) und dem Lösungsweg
export type ValueSpec = { readonly answer: MechAnswer; readonly explanation: Explanation }

const unitTex = (a: MechAnswer) => (a.angle ? UNIT_DEG : String.raw`\,${a.unit}`)
// Anzeige und Wert einer Antwort runden gleich (−3,375 wird −3,38): Weitergerechnet wird mit der Zahl, die dasteht
const shownValue = (a: MechAnswer, v: number) => {
  const f = 10 ** (a.decimals ?? 2)
  return (Math.sign(v) * Math.round(Number((Math.abs(v) * f).toPrecision(12)))) / f || 0
}
const contentOf = (a: MechAnswer, v: number) => `$${a.name} = ${dec(shownValue(a, v), a.decimals ?? 2)}${unitTex(a)}$`
// Winkel müssen sich um mindestens 3° unterscheiden, sonst 2 % wie im geführten Modus
const distinct = (a: MechAnswer, x: number, y: number) => (a.angle ? Math.abs(((x - y + 540) % 360) - 180) >= 3 : apart(x, y))
const optionOf = (a: MechAnswer, v: number, rule?: string, why?: Explanation): ExamOption => {
  const content = contentOf(a, v)
  return { id: content, content, value: shownValue(a, v), ...(rule ? { errorRuleId: rule } : {}), ...(why ? { why } : {}) }
}

// Winkel zwischen 0° und 360° (der Taschenrechner liefert auch negative)
const wrapped = (x: number) => ((x % 360) + 360) % 360

// Kästchen zum Eintippen: eine Zahl mit ihrer Einheit. Ein Winkel zählt auch um volle Umdrehungen verschoben (−30° statt 330°);
// knapp daneben (Rundung) zählt close, richtig, aber nicht ausgerechnet gibt halbe Punkte (exact). also: ein zweiter Wert, der
// ebenso gilt (der wahre, wenn der eigene fast gleich ist). keepsValue: Wer grob rundet, rechnet mit seiner Zahl weiter
export function entriesOf(a: MechAnswer, also?: MechAnswer): ExamEntries {
  const answers: readonly MechAnswer[] = [a, ...(also ? [also] : [])].map((x) => ({ ...x, follow: undefined }))
  const read = (input: readonly (readonly string[])[]) => readMechEntry(input[0]?.[0] ?? '').value
  // Winkel auf die Umdrehung des Ergebnisses y gebracht, damit −284,3° wie 75,7° zählt und 359,9° neben 0,1° liegt
  const inRange = (input: readonly (readonly string[])[], y: MechAnswer) => {
    const x = read(input)
    if (!a.angle || x === null) return input
    const near = y.value + (wrapped(x - y.value + 180) - 180)
    const turned = Math.abs(near - y.value) < 3 ? near : wrapped(x)
    return Math.abs(turned - x) < 1e-6 ? input : [[String(Number(turned.toFixed(4))).replace('.', '{,}')]]
  }
  const right = (input: readonly (readonly string[])[]) =>
    answers.some((y) => {
      const x = read(inRange(input, y))
      return x !== null && isRightValue(y, x)
    })
  const verdicts = (input: readonly (readonly string[])[]) => answers.map((y) => checkMechEntries([y], inRange(input, y)))
  return {
    groups: [{ shape: 'number', label: `${a.name} =`, count: 1, suffix: unitTex(a) }],
    keyboard: { kind: 'vector' },
    check: (input) => {
      const all = verdicts(input)
      return all.find((v) => v.kind === 'correct') ?? all.find((v) => v.kind === 'unfinished') ?? all[0]
    },
    valueOf: read,
    exact: right,
    close: (input) => !right(input) && verdicts(input).some((v) => v.kind === 'unfinished'),
    keepsValue: true,
  }
}

// höchstens drei falsche Werte, alle deutlich verschieden
const MAX_OPTIONS = 4
function wrongOptions(spec: ValueSpec, taken: readonly number[], max: number): ExamOption[] {
  const a = spec.answer
  const values = [...taken]
  const out: ExamOption[] = []
  for (const w of a.wrongs) {
    if (out.length >= max) break
    // ein Winkel über 360° oder unter 0° (Gegenrichtung, arctan des Taschenrechners) steht als Antwort zwischen 0° und 360°
    const v = a.angle ? wrapped(w.value) : w.value
    if (values.some((x) => !distinct(a, v, x))) continue
    values.push(v)
    out.push(optionOf(a, v, w.rule, w.why))
  }
  return out
}
export const wrongCount = (spec: ValueSpec) => wrongOptions(spec, [spec.answer.value], 3).length

// gleiche Antwort, auch mit gleicher Zahl (eingetippt kann sie etwas abweichen, keepsValue)
const sameChoice = (x: ExamOption, y: ExamOption) => x.id === y.id && (typeof x.value !== 'number' || x.value === y.value)

// Wert als Frage. uses: Fragen, mit deren Ergebnissen er rechnet; own rechnet ihn mit den eigenen Antworten neu (null: damit
// lässt sich nicht weiterrechnen, dann gilt der richtige Wert)
export function valueItem(
  key: string,
  h: Head,
  cards: readonly string[],
  truth: ValueSpec,
  uses: readonly string[] = [],
  own: (chosen: Chosen, rng: Rng) => ValueSpec | null = () => null,
): ExamItem {
  const a = truth.answer
  const right = optionOf(a, a.value)
  const truthEntries = entriesOf(a)
  const truthBuild: ExamItemBuild = {
    options: createRng(`${key}:${h.id}:wahl`).shuffle([right, ...wrongOptions(truth, [a.value], MAX_OPTIONS - 1)]),
    expected: right.id,
    correct: right.id,
    explanation: truth.explanation,
    entries: truthEntries,
  }
  return {
    ...head({ ...h, dependsOn: [...new Set([...(h.dependsOn ?? []), ...uses])] }, '', cards),
    build: (chosen, truthful) => {
      if (uses.every((d) => sameChoice(chosen(d), truthful(d)))) return truthBuild
      const mark = `${key}:${h.id}:${uses.map((d) => `${chosen(d).id}${typeof chosen(d).value === 'number' ? `=${chosen(d).value as number}` : ''}`).join('|')}`
      const spec = own(chosen, createRng(mark))
      if (!spec) return truthBuild
      const b = spec.answer
      const mine = optionOf(b, b.value)
      if (mine.id === right.id) return truthBuild
      // fast gleich (grob gerundet weitergerechnet): Nur der eigene Wert steht da, beide zählen. Spätere Fragen rechnen mit ihm weiter
      const same = !distinct(a, b.value, a.value)
      const options = same ? [mine] : [mine, right]
      options.push(...wrongOptions(spec, [b.value, a.value], MAX_OPTIONS - options.length))
      if (options.length < MAX_OPTIONS) options.push(...wrongOptions(truth, [a.value, ...options.map((o) => o.value as number)], MAX_OPTIONS - options.length))
      if (same) return { options: createRng(`${mark}:wahl`).shuffle(options), expected: mine.id, correct: mine.id, explanation: spec.explanation, entries: entriesOf(b, a) }
      return {
        options: createRng(`${mark}:wahl`).shuffle(options),
        expected: mine.id,
        correct: right.id,
        explanation: spec.explanation,
        entries: entriesOf(b),
        correctEntries: truthEntries,
      }
    },
  }
}

// ---------------------------------------------------------------- Aufgabe zur Nummer

// Gleiche Nummer, gleiche Aufgabe; attempt darf null liefern (dann mit neuen Zufallszahlen), die letzten 100 bleiben gemerkt
export function examBuilder(no: number, attempt: (rng: Rng, key: string) => ExamTask | null): (seed: number) => ExamTask {
  const cache = new Map<number, ExamTask>()
  return (seed) => {
    const known = cache.get(seed)
    if (known) return known
    const key = `tm-klausur-${no}:${seed}`
    const rng = createRng(key)
    for (let i = 0; i < 80; i++) {
      const task = attempt(rng, key)
      if (!task) continue
      // jede Frage mit mindestens drei Antworten
      if ([...truthOf(task).values()].some((t) => t.build.options.length < 3)) continue
      if (cache.size > 100) cache.clear()
      cache.set(seed, task)
      return task
    }
    throw new Error(`Mechanik, Klausuraufgabe ${no}: keine Aufgabe zur Nummer ${seed}`)
  }
}

export const sumPoints = (items: readonly ExamItem[]) => items.reduce((sum, x) => sum + x.points, 0)
