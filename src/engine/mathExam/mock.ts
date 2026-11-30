import { totalPoints } from '../exam/grade.ts'
import type { MockExam, MockTask } from '../exam/mock.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { mathExamTask } from './index.ts'

// Probeklausuren Mathematik MB1 (Plan M13, „Probeklausur“). Zuerst die Teil-Probeklausur „Nur lineare Algebra“
// (Schritt 2): die sechs Bausteine der linearen Algebra, die jedes Jahr kommen, in der Reihenfolge der Klausur, 45 Minuten
// und genau 50 Punkte (die Hälfte der echten Klausur). Seit Schritt 8b-5 „Nur Analysis“: alle sieben Bausteine der Analysis
// (auch „Graph ablesen“ und „Umkehrfunktion“, die nicht jedes Jahr kommen), ebenso 45 Minuten und genau 50 Punkte.
// Bestanden ist die echte Klausur ab 40 von 100 Punkten (Schätzung des Nutzers), für eine 1,0 braucht man etwa 90
// (Altklausuren). Seit Schritt 9 die ganze Probeklausur (90 Minuten, 100 Punkte, alle 13 Bausteine).

export type MathMockSpec = {
  // Schlüssel der Probeklausur (Adresse #/probeklausur/<key>, Verlauf)
  readonly key: string
  readonly minutes: number
  readonly points: number
  // Nummern der Klausur-Bausteine in der Reihenfolge der Klausur
  readonly blocks: readonly number[]
  // unter allen Wahlen, die genau die Punkte ergeben, eine zufällige statt der ersten (seit „Nur Analysis“: Die sieben
  // Aufgaben haben im Schnitt etwa 54 Punkte, die erste Wahl nähme sonst fast immer bei den letzten Bausteinen die
  // kleinsten Aufgaben, z. B. die Kurvendiskussion mit 11 Punkten). „Nur lineare Algebra“ bleibt bei der ersten Wahl, damit
  // geschriebene Nummern dieselben Aufgaben behalten.
  readonly spread?: boolean
  // Bausteine, die nur eine Aufgabe ziehen (die übrigen gleichen die Punkte aus): „Ableitungen“ braucht zum Bauen etwa
  // 0,12 s, mit zwei oder drei Runden dauerte eine Probeklausur am PC sonst eine halbe Sekunde, am Handy mehrere
  readonly once?: readonly number[]
  // Bausteine, die nicht in jeder Klausur kommen, mit ihrem Anteil an den Altklausuren (ganze Probeklausur, Schritt 9):
  // Die Nummer entscheidet, ob sie dabei sind; die übrigen Bausteine gleichen die Punkte aus
  readonly sometimes?: Readonly<Record<number, number>>
  // so viele neue Nummern probiert „Klausur beginnen“ (Standard 6): Jede wird dafür ganz gebaut, die ganze Probeklausur
  // braucht dafür am PC etwa 0,3 s je Nummer. Ganz ohne Wiederholung geht es dort ohnehin selten (die groben Formen der
  // linearen Algebra haben nur wenige Arten)
  readonly candidates?: number
}

export const MATH_LA_MOCK: MathMockSpec = { key: 'mathe-la', minutes: 45, points: 50, blocks: [8, 9, 10, 11, 12, 13] }

export const MATH_AN_MOCK: MathMockSpec = { key: 'mathe-an', minutes: 45, points: 50, blocks: [1, 2, 3, 4, 5, 6, 7], spread: true, once: [4] }

// Ganze Probeklausur (M13 Schritt 9): alle 13 Bausteine in der Reihenfolge der Klausur, 90 Minuten, genau 100 Punkte.
// „Graph ablesen“ kam in 13 und „Umkehrfunktion“ in 8 der 16 Altklausuren, so oft kommen sie auch hier; so sind es 11 bis
// 13 Aufgaben. Ohne beide haben die übrigen elf im Schnitt etwa 95 Punkte, mit beiden etwa 106.
export const MATH_FULL_MOCK: MathMockSpec = {
  key: 'mathe-ganz',
  minutes: 90,
  points: 100,
  blocks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
  spread: true,
  once: [4],
  sometimes: { 2: 13 / 16, 3: 8 / 16 },
  candidates: 3,
}

// in der Reihenfolge der Klausur-Karte: die ganze zuerst, dann die Hälften (lineare Algebra war zuerst fertig)
export const MATH_MOCKS: readonly MathMockSpec[] = [MATH_FULL_MOCK, MATH_LA_MOCK, MATH_AN_MOCK]

// Bausteine der Probeklausur Nummer id (ohne die, die bei dieser Nummer nicht kommen), mit dem Zufall der Nummer
function blocksOf(spec: MathMockSpec, rng: Rng): number[] {
  const sometimes = spec.sometimes ?? {}
  return spec.blocks.filter((block) => sometimes[block] === undefined || rng.next() < sometimes[block])
}

// echte Klausur: bestanden ab, gesamt, etwa für eine 1,0
export const MATH_PASS = { passTotal: 40, total: 100, best: 90 } as const

// größte Nummer einer Probeklausur
export const MATH_MOCK_ID_MAX = 99_999
// so viele Runden mit je einer weiteren Aufgabe je Baustein, bis die Punkte genau stimmen
const ROUNDS = 8
// so viele Runden ziehen die Bausteine in spec.once nur eine Aufgabe, danach wieder je Runde eine mehr
const ONCE_ROUNDS = 4

// Gebaute Probeklausuren (die Seite baut bei jedem Neuladen neu; die Aufgaben brauchen je bis zu 15 ms)
const cache = new Map<string, MockExam>()

type Candidate = { readonly seed: number; readonly points: number; readonly task: MockTask['task'] }

// höchstens so viele Wahlen sammelt „spread“ (in der zweiten Runde gibt es bei sieben Bausteinen nur 128 Wahlen)
const SPREAD_LIMIT = 2000

// Wahlen je Baustein (Stellen in den Listen), deren Punkte zusammen genau target ergeben, in fester Reihenfolge (die
// erste wie früher), höchstens limit Stück. Die Punkte sind Vielfache von ½, die Summen also exakt.
function exactPicks(lists: readonly (readonly Candidate[])[], target: number, limit: number): number[][] {
  const found: number[][] = []
  const picked: number[] = []
  // kleinste und größte Summe der übrigen Bausteine ab i: Äste, die target nicht mehr erreichen, fallen weg
  const minRest = lists.map((_, i) => lists.slice(i).reduce((s, l) => s + Math.min(...l.map((c) => c.points)), 0))
  const maxRest = lists.map((_, i) => lists.slice(i).reduce((s, l) => s + Math.max(...l.map((c) => c.points)), 0))
  const go = (i: number, sum: number) => {
    if (found.length >= limit) return
    if (i === lists.length) {
      if (sum === target) found.push([...picked])
      return
    }
    if (sum + minRest[i] > target || sum + maxRest[i] < target) return
    for (let k = 0; k < lists[i].length; k++) {
      picked[i] = k
      go(i + 1, sum + lists[i][k].points)
    }
  }
  go(0, 0)
  return found
}

// Probeklausur Nummer id: dieselbe Nummer ergibt dieselben Aufgaben. Je Baustein werden Aufgaben gezogen (Startwerte aus
// der Nummer), Runde für Runde eine mehr, bis eine Wahl genau die Punkte der Probeklausur ergibt (mit spec.spread eine
// zufällige unter allen solchen Wahlen der Runde); die Punkte einer Aufgabe liegen in der Spanne ihres Bausteins. Geht es
// nie genau auf (kam in Tests nicht vor), je Baustein die erste.
export function mathMockExam(spec: MathMockSpec, id: number): MockExam {
  const cacheKey = `${spec.key}:${id}`
  const hit = cache.get(cacheKey)
  if (hit) return hit
  const rng = createRng(`probeklausur-${spec.key}:${id}`)
  const blocks = blocksOf(spec, rng)
  const draw = (block: number): Candidate => {
    const seed = rng.int(1, 999_999)
    const task = mathExamTask(block, seed)!
    return { seed, points: totalPoints(task), task }
  }
  const lists: Candidate[][] = blocks.map(() => [])
  let picked: number[] | null = null
  for (let round = 0; round < ROUNDS && !picked; round++) {
    blocks.forEach((block, i) => {
      if (round === 0 || round >= ONCE_ROUNDS || !spec.once?.includes(block)) lists[i].push(draw(block))
    })
    const found = exactPicks(lists, spec.points, spec.spread ? SPREAD_LIMIT : 1)
    if (found.length > 0) picked = spec.spread ? rng.pick(found) : found[0]
  }
  // Notfall: je Baustein die erste Aufgabe
  const chosen = (picked ?? lists.map(() => 0)).map((k, i) => lists[i][k])
  const exam: MockExam = {
    id,
    minutes: spec.minutes,
    tasks: chosen.map((t, i) => ({ no: i + 1, block: blocks[i], seed: t.seed, task: t.task })),
  }
  cache.set(cacheKey, exam)
  return exam
}

// grobe Form einer Aufgabe: Baustein und die ersten Teile ihrer Form (z. B. „inv8|swap|3“)
const coarse = (t: MockTask) => (t.task.form ?? '').split('|').slice(0, 3).join('|')

// grobe Formen der Aufgaben einer Probeklausur; der Verlauf speichert sie (seit Schritt 8b-5), damit eine neue Nummer
// die letzten drei Probeklausuren nicht neu bauen muss (bei „Nur Analysis“ je etwa 0,3 s am PC)
export const mathMockForms = (exam: MockExam): string[] => exam.tasks.map(coarse)

// Neue Nummer: unter einigen zufälligen die mit den wenigsten groben Formen aus den letzten drei Probeklausuren
// (recent: Nummern, die neueste zuerst; known: gespeicherte grobe Formen je Nummer, die übrigen werden gebaut)
export function pickMathMockId(
  spec: MathMockSpec,
  recent: readonly number[],
  random: () => number = Math.random,
  candidates = 6,
  known: ReadonlyMap<number, readonly string[]> = new Map(),
): number {
  const formsOf = (id: number) => known.get(id) ?? mathMockForms(mathMockExam(spec, id))
  const used = new Set(recent.slice(0, 3).flatMap(formsOf))
  let best = { id: 1 + Math.floor(random() * MATH_MOCK_ID_MAX), overlap: Infinity }
  for (let i = 0; i < candidates && best.overlap > 0; i++) {
    const id = 1 + Math.floor(random() * MATH_MOCK_ID_MAX)
    if (recent.includes(id)) continue
    const overlap = mathMockExam(spec, id).tasks.filter((t) => used.has(coarse(t))).length
    if (overlap < best.overlap) best = { id, overlap }
  }
  return best.id
}
