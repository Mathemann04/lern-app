import { itemsOf, truthOf } from '../../exam/grade.ts'
import type { MockExam } from '../../exam/mock.ts'
import type { ExamTask } from '../../exam/types.ts'
import { type Rng, createRng } from '../../random/rng.ts'
import { konExamTask } from './index.ts'

// Probeklausur Konstruktion 1 (M15 Schritt 9, Plan „Klausurmodus“): zuerst nur der Teil „Fertigungsverfahren“, Aufgaben 1 bis 6 in der
// Reihenfolge des Bauplans, 45 Minuten und 45 Punkte (die Hälfte der echten Klausur); die ganze kommt, wenn alle zwölf Aufgaben da sind.
// Jede Aufgabe hat feste Punkte, die Summe stimmt also immer. Alle sechs liegen auf einem Tisch: Was die eine sagt, darf eine andere
// nicht beantworten (sheetTells). Passt eine nicht zu den früheren, wird sie neu gezogen.

export type KonMockSpec = { readonly key: string; readonly minutes: number; readonly points: number; readonly blocks: readonly number[] }

export const KON_FV_MOCK: KonMockSpec = { key: 'konstruktion-fv', minutes: 45, points: 45, blocks: [1, 2, 3, 4, 5, 6] }

export const KON_MOCKS: readonly KonMockSpec[] = [KON_FV_MOCK]

// ---------------------------------------------------------------- Verrät eine Aufgabe eine andere?

// alles, was vor der Abgabe auf dem Blatt steht: Angaben, Fragen und Antworten zur Wahl (nicht die Stichpunkte offener Fragen)
function visibleText(task: ExamTask): string {
  const truth = truthOf(task)
  return [
    task.intro, task.note,
    ...task.parts.flatMap((p) => [
      p.prompt,
      ...p.items.flatMap((x) => {
        const { build } = truth.get(x.id)!
        return [x.question, ...(build.open || build.sequence ? [] : build.options.map((o) => o.content))]
      }),
    ]),
  ].join('\n')
}

type Sheet = {
  readonly text: string
  // Gibt es eine Frage, deren Id so aussieht?
  readonly has: (id: RegExp) => boolean
  // Texte der Teile mit solchen Fragen (Angabe und Fragen)
  readonly part: (id: RegExp) => string
  // richtige Antwort der ersten Frage mit so einer Id
  readonly right: (id: RegExp) => string
  readonly lists: readonly { readonly right: string; readonly all: readonly string[] }[]
}

const sheets = new WeakMap<ExamTask, Sheet>()
function sheetOf(task: ExamTask): Sheet {
  const known = sheets.get(task)
  if (known) return known
  const truth = truthOf(task)
  const items = itemsOf(task)
  const contentOf = (id: string) => {
    const { build } = truth.get(id)!
    return build.options.find((o) => o.id === build.correct)!.content
  }
  const sheet: Sheet = {
    text: visibleText(task),
    has: (id) => items.some((x) => id.test(x.id)),
    part: (id) => task.parts.filter((p) => p.items.some((x) => id.test(x.id))).map((p) => [p.prompt, ...p.items.map((x) => x.question)].join('\n')).join('\n'),
    right: (id) => {
      const found = items.find((x) => id.test(x.id))
      return found ? contentOf(found.id) : ''
    },
    lists: items.flatMap(({ id }) => {
      const { build } = truth.get(id)!
      return build.open || build.sequence ? [] : [{ right: contentOf(id), all: build.options.map((o) => o.content) }]
    }),
  }
  sheets.set(task, sheet)
  return sheet
}

// Umformverfahren aus der DIN-Frage, wie sie auch in Aufgabe 6 heißen können: Dort steht „Umformen“ darüber
const FORMING = ['schmied', 'walz', 'fließpress', 'stauch', 'tiefzieh', 'drahtzieh', 'kragenzieh', 'streckzieh', 'abkant', 'rohr', 'verdreh']
// Bauteile, die in Aufgabe 3 (Werkstoff gesucht) und in Aufgabe 4 (Werkstoff gegeben) vorkommen können
const PARTS = ['motorsäge', 'getriebe', 'felge', 'turbine', 'bett', 'ständer', 'rad']

type Rule = { readonly tasks: readonly [number, number]; readonly tells: (a: Sheet, b: Sheet) => boolean }
const RULES: readonly Rule[] = [
  // Die sechs Hauptgruppen nennen: Aufgabe 6 heißt „Umformen“
  { tasks: [1, 6], tells: (a) => a.has(/-din-nennen$/) },
  // Untergruppen des Umformens (Druck, Zug …) stehen bei den Spannungen zur Wahl
  { tasks: [1, 6], tells: (a, b) => b.has(/^c-spannung/) && /Hauptgruppe „Umformen“ weiter/.test(a.text) },
  { tasks: [1, 6], tells: (a, b) => FORMING.some((w) => a.part(/-din-/).toLowerCase().includes(w) && b.text.toLowerCase().includes(w)) },
  // „Nenne drei Anlässe“: Eine geänderte Stückzahl wäre einer
  { tasks: [1, 2], tells: (a, b) => a.has(/^b-anlaesse$/) && b.has(/^b-zweite$/) },
  // Grenzstückzahl nur einmal rechnen; „verteilt sich auf alle Stücke“ ist die Antwort in Aufgabe 5
  { tasks: [2, 5], tells: (a, b) => b.has(/^b-grenze$/) || (b.has(/^b-stueck$/) && /verteil/.test(a.text)) },
  // Skizze der Sandform: Einguss und Speiser gehören zur Lösung
  { tasks: [3, 4], tells: (a, b) => b.has(/^b-skizze$/) && /Speiser|Einguss/.test(a.text) },
  // Speisung und Schwindung: dass ein Speiser nachfüllt, ist die Antwort
  { tasks: [3, 4], tells: (a, b) => a.has(/^b-(speisung|phasen)$/) && /Speiser/.test(b.text) },
  // Kaltlauf: Die Schmelze wird fest, bevor die Form voll ist
  { tasks: [3, 4], tells: (a, b) => a.right(/^b-fehler-name$/) === 'Kaltlauf' && /erstarrt die Schmelze|dünne/.test(b.text) },
  // dasselbe Bauteil, einmal mit gesuchtem, einmal mit gegebenem Werkstoff
  { tasks: [3, 4], tells: (a, b) => PARTS.some((w) => a.part(/^a-werkstoff$/).toLowerCase().includes(w) && b.part(/^d-wahl$/).toLowerCase().includes(w)) },
  // Kernverfahren nennen: Ein Bindemittel, das Sand verklebt, wäre auch eines
  { tasks: [4, 5], tells: (a, b) => a.has(/-kerne$/) && /Sand|Kern/.test(b.text) },
]

// richtige Antworten, die überall vorkommen können („Stelle 2“, „besser“, eine Zahl)
const COMMON = /^(Stelle|Teil|Bild|Fall) \d|^.{0,7}$/

function listsTell(a: Sheet, b: Sheet): boolean {
  return a.lists.some(({ right, all }) => {
    if (COMMON.test(right)) return false
    if (b.lists.some((l) => {
      const both = all.filter((x) => l.all.includes(x))
      return both.length === 1 && both[0] === right
    })) return true
    // steht die richtige Antwort allein in einem Text der anderen Aufgabe?
    return b.text.includes(right) && all.filter((x) => b.text.includes(x)).length === 1
  })
}

// Beantwortet eine der beiden Aufgaben (mit ihren Nummern) eine Frage der anderen?
export function sheetTells(no: number, task: ExamTask, otherNo: number, other: ExamTask): boolean {
  if (no > otherNo) return sheetTells(otherNo, other, no, task)
  const [a, b] = [sheetOf(task), sheetOf(other)]
  return RULES.some((r) => r.tasks[0] === no && r.tasks[1] === otherNo && r.tells(a, b)) || listsTell(a, b) || listsTell(b, a)
}

// ---------------------------------------------------------------- Probeklausur bauen

export const KON_MOCK_ID_MAX = 99_999
// so oft wird eine Aufgabe neu gezogen, bis sie zu den früheren passt; sonst beginnt die ganze Klausur von vorn
const DRAWS = 60
const ROUNDS = 40

const cache = new Map<string, MockExam>()

function drawAll(spec: KonMockSpec, rng: Rng): { seed: number; task: ExamTask }[] | null {
  const picked: { block: number; seed: number; task: ExamTask }[] = []
  for (const block of spec.blocks) {
    const fits = (task: ExamTask) => picked.every((p) => !sheetTells(p.block, p.task, block, task))
    let found: { seed: number; task: ExamTask } | null = null
    for (let i = 0; i < DRAWS && !found; i++) {
      const seed = rng.int(1, 999_999)
      const task = konExamTask(block, seed)!
      if (fits(task)) found = { seed, task }
    }
    if (!found) return null
    picked.push({ block, ...found })
  }
  return picked
}

// Probeklausur Nummer id: dieselbe Nummer ergibt dieselben Aufgaben
export function konMockExam(spec: KonMockSpec, id: number): MockExam {
  const cacheKey = `${spec.key}:${id}`
  const hit = cache.get(cacheKey)
  if (hit) return hit
  const rng = createRng(`probeklausur-${spec.key}:${id}`)
  for (let round = 0; round < ROUNDS; round++) {
    const picked = drawAll(spec, rng)
    if (!picked) continue
    const exam: MockExam = { id, minutes: spec.minutes, tasks: picked.map((t, i) => ({ no: i + 1, block: spec.blocks[i], seed: t.seed, task: t.task })) }
    if (cache.size > 100) cache.clear()
    cache.set(cacheKey, exam)
    return exam
  }
  throw new Error(`Probeklausur ${spec.key}: keine Klausur zur Nummer ${id}`)
}

// grobe Form einer Aufgabe: welche Arten von Teilen sie hat, ohne Bauteile und Zahlen (z. B. „a-skizze,b-anlaesse,c-wirkung“)
const coarse = (task: ExamTask) => [...new Set(itemsOf(task).map((x) => x.id.replace(/-\d+$/, '')))].join(',')
export const konMockForms = (exam: MockExam): string[] => exam.tasks.map((t) => `${t.block}|${coarse(t.task)}`)

// Neue Nummer: unter einigen zufälligen die mit den wenigsten Formen aus den letzten drei Probeklausuren (wie in Mathe)
export function pickKonMockId(
  spec: KonMockSpec,
  recent: readonly number[],
  random: () => number = Math.random,
  candidates = 6,
  known: ReadonlyMap<number, readonly string[]> = new Map(),
): number {
  const used = new Set(recent.slice(0, 3).flatMap((id) => known.get(id) ?? konMockForms(konMockExam(spec, id))))
  let best = { id: 1 + Math.floor(random() * KON_MOCK_ID_MAX), overlap: Infinity }
  for (let i = 0; i < candidates && best.overlap > 0; i++) {
    const id = 1 + Math.floor(random() * KON_MOCK_ID_MAX)
    if (recent.includes(id)) continue
    const overlap = konMockForms(konMockExam(spec, id)).filter((f) => used.has(f)).length
    if (overlap < best.overlap) best = { id, overlap }
  }
  return best.id
}
