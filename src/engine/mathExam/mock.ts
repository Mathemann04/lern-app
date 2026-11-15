import { totalPoints } from '../exam/grade.ts'
import type { MockExam, MockTask } from '../exam/mock.ts'
import { createRng } from '../random/rng.ts'
import { mathExamTask } from './index.ts'

// Probeklausuren Mathematik MB1 (Plan M13, „Probeklausur“). Zuerst die Teil-Probeklausur „Nur lineare Algebra“
// (Schritt 2): die sechs Bausteine der linearen Algebra, die jedes Jahr kommen, in der Reihenfolge der Klausur, 45 Minuten
// und genau 50 Punkte (die Hälfte der echten Klausur). Bestanden ist die echte Klausur ab 40 von 100 Punkten (Schätzung
// des Nutzers), für eine 1,0 braucht man etwa 90 (Altklausuren).

export type MathMockSpec = {
  // Schlüssel der Probeklausur (Adresse #/probeklausur/<key>, Verlauf)
  readonly key: string
  readonly minutes: number
  readonly points: number
  // Nummern der Klausur-Bausteine in der Reihenfolge der Klausur
  readonly blocks: readonly number[]
}

export const MATH_LA_MOCK: MathMockSpec = { key: 'mathe-la', minutes: 45, points: 50, blocks: [8, 9, 10, 11, 12, 13] }

export const MATH_MOCKS: readonly MathMockSpec[] = [MATH_LA_MOCK]

// echte Klausur: bestanden ab, gesamt, etwa für eine 1,0
export const MATH_PASS = { passTotal: 40, total: 100, best: 90 } as const

// größte Nummer einer Probeklausur
export const MATH_MOCK_ID_MAX = 99_999
// so viele Runden mit je einer weiteren Aufgabe je Baustein, bis die Punkte genau stimmen
const ROUNDS = 8

// Gebaute Probeklausuren (die Seite baut bei jedem Neuladen neu; die Aufgaben brauchen je bis zu 15 ms)
const cache = new Map<string, MockExam>()

type Candidate = { readonly seed: number; readonly points: number; readonly task: MockTask['task'] }

// erste Wahl je Baustein (Stellen in den Listen), deren Punkte zusammen genau target ergeben; sonst null
function exactPick(lists: readonly (readonly Candidate[])[], target: number): number[] | null {
  const picked: number[] = []
  const go = (i: number, sum: number): boolean => {
    if (i === lists.length) return sum === target
    for (let k = 0; k < lists[i].length; k++) {
      picked[i] = k
      if (go(i + 1, sum + lists[i][k].points)) return true
    }
    return false
  }
  return go(0, 0) ? picked : null
}

// Probeklausur Nummer id: dieselbe Nummer ergibt dieselben Aufgaben. Je Baustein werden Aufgaben gezogen (Startwerte aus
// der Nummer), Runde für Runde eine mehr, bis eine Wahl genau die Punkte der Probeklausur ergibt; die Punkte einer
// Aufgabe liegen in der Spanne ihres Bausteins. Geht es nie genau auf (kam in Tests nicht vor), je Baustein die erste.
export function mathMockExam(spec: MathMockSpec, id: number): MockExam {
  const cacheKey = `${spec.key}:${id}`
  const hit = cache.get(cacheKey)
  if (hit) return hit
  const rng = createRng(`probeklausur-${spec.key}:${id}`)
  const draw = (block: number): Candidate => {
    const seed = rng.int(1, 999_999)
    const task = mathExamTask(block, seed)!
    return { seed, points: totalPoints(task), task }
  }
  const lists: Candidate[][] = spec.blocks.map(() => [])
  let picked: number[] | null = null
  for (let round = 0; round < ROUNDS && !picked; round++) {
    spec.blocks.forEach((block, i) => lists[i].push(draw(block)))
    picked = exactPick(lists, spec.points)
  }
  // Notfall: je Baustein die erste Aufgabe
  const chosen = (picked ?? lists.map(() => 0)).map((k, i) => lists[i][k])
  const exam: MockExam = {
    id,
    minutes: spec.minutes,
    tasks: chosen.map((t, i) => ({ no: i + 1, block: spec.blocks[i], seed: t.seed, task: t.task })),
  }
  cache.set(cacheKey, exam)
  return exam
}

// grobe Form einer Aufgabe: Baustein und die ersten Teile ihrer Form (z. B. „inv8|swap|3“)
const coarse = (t: MockTask) => (t.task.form ?? '').split('|').slice(0, 3).join('|')

// Neue Nummer: unter einigen zufälligen die mit den wenigsten groben Formen aus den letzten drei Probeklausuren
// (recent: Nummern, die neueste zuerst)
export function pickMathMockId(spec: MathMockSpec, recent: readonly number[], random: () => number = Math.random, candidates = 6): number {
  const used = new Set(recent.slice(0, 3).flatMap((id) => mathMockExam(spec, id).tasks.map(coarse)))
  let best = { id: 1 + Math.floor(random() * MATH_MOCK_ID_MAX), overlap: Infinity }
  for (let i = 0; i < candidates && best.overlap > 0; i++) {
    const id = 1 + Math.floor(random() * MATH_MOCK_ID_MAX)
    if (recent.includes(id)) continue
    const overlap = mathMockExam(spec, id).tasks.filter((t) => used.has(coarse(t))).length
    if (overlap < best.overlap) best = { id, overlap }
  }
  return best.id
}
