import type { ExamItem, ExamOption, ExamPart, ExamTask } from '../exam/types.ts'
import type { GuidedStep } from '../guided/types.ts'
import { type Mat, det } from '../linalg/detTasks.ts'
import { vectorErrorRule } from '../linalg/errorRules.ts'
import { INV_CARD, type JordanCase, inverse, jordanMatrix, jordanOk, jordanSteps, maxDen, signMask } from '../linalg/invTasks.ts'
import { matLatex, productQ } from '../linalg/matrixTasks.ts'
import type { VectorCheck } from '../linalg/vectorFree.ts'
import { ratLatex, vecLatex } from '../linalg/vec.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, isZero, rat, ratEq } from '../rational.ts'
import { entriesOf, hasChoices, stepItem } from './items.ts'

// Klausuraufgabe „Inverse einer 3 × 3-Matrix" (M13 Schritt 1a; in jeder der neun Klausuren, 6 bis 7 Punkte):
// a) A⁻¹ mit dem Gauß-Jordan-Verfahren: Starttabelle (A | E), Spalte für Spalte Nullen unter und über der Diagonale (auch
//    mit Zeilentausch), zuletzt jede Zeile durch ihre Zahl auf der Diagonale. Die Fragen zeigen die Tabelle davor nicht
//    (sie verriete die vorige Antwort); alles wird zuerst auf Papier gerechnet. Die Inverse richtig gibt die vollen Punkte.
// b) manchmal: das Gleichungssystem A x = b mit der eigenen Inversen lösen (Folgefehler zählen nicht doppelt).

export const INV_EXAM_TASK = 8
const NAME = 'A'

const num = (x: Rational) => Number(x.n) / Number(x.d)
const asMat = (flat: readonly Rational[]): Mat | null => (flat.length === 9 ? [flat.slice(0, 3), flat.slice(3, 6), flat.slice(6, 9)] : null)
const col = (v: readonly Rational[]): Mat => v.map((x) => [x])
const transpose = (A: Mat): Mat => A[0].map((_, j) => A.map((r) => r[j]))
const flatCol = (M: Mat) => M.map((r) => r[0])

// Frage zu einem Schritt des Verfahrens, ohne die Tabelle davor
function jordanItem(step: GuidedStep, index: number): ExamItem {
  const id = step.id
  if (id === 'start') return stepItem(step, { id: 'a-start', title: 'Starttabelle', points: 1, paperFirst: true })
  if (id === 'ablesen')
    return stepItem(step, {
      id: 'a-ablesen',
      title: 'Ablesen',
      points: 1,
      final: true,
      paperFirst: true,
      values: true,
      question: `Zum Schluss teilst du jede Zeile durch ihre Zahl auf der Diagonale. Wie lautet $${NAME}^{-1}$?`,
    })
  if (id.startsWith('tausch'))
    return stepItem(step, { id: `a-${id}`, title: 'Zeilen tauschen', points: 1, paperFirst: true, question: step.question.split('\n')[0] })
  // Nullen erzeugen: „Spalte 2: Nullen unter der Diagonale"
  return stepItem(step, { id: `a-${id}-${index}`, title: step.title, points: 1, paperFirst: true, question: `${step.title}. Wie sieht die Tabelle danach aus?` })
}

// b) A x = b mit der eigenen Inversen: x = A⁻¹ b
function systemItem(A: Mat, Ai: Mat, b: readonly Rational[], seed: number): ExamItem {
  const show = (v: readonly Rational[]) => `$\\vec x = ${vecLatex(v)}$`
  const mul = (M: Mat, v: readonly Rational[]) => flatCol(productQ(M, col(v))!)
  const xTrue = mul(Ai, b)
  const answersFor = (M: Mat): { right: readonly Rational[]; wrongs: [readonly Rational[], string][] } => ({
    right: mul(M, b),
    wrongs: [
      [mul(transpose(M), b), 'inv-side'],
      [mul(A, b), 'inv-not-inverted'],
    ],
  })
  return {
    id: 'b-loesung',
    title: 'Lösung',
    question: `Wie lautet die Lösung $\\vec x$?`,
    points: 1,
    dependsOn: ['a-ablesen'],
    cards: [INV_CARD.system],
    build: (chosen) => {
      const own = asMat((chosen('a-ablesen').value as Rational[] | null) ?? []) ?? Ai
      const { right, wrongs } = answersFor(own)
      const options: ExamOption[] = []
      const add = (v: readonly Rational[], rule?: string) => {
        const content = show(v)
        if (options.some((o) => o.id === content)) return
        options.push({ id: content, content, value: v, ...(rule ? { errorRuleId: rule, why: vectorErrorRule(rule).why } : {}) })
      }
      add(right)
      add(xTrue)
      for (const [v, rule] of wrongs) add(v, rule)
      const check = (target: readonly Rational[], known: [readonly Rational[], string][]): VectorCheck => ({
        parts: [{ shape: 'vector', label: '\\vec x =', values: target.map(num) }],
        wrongs: [known.filter(([v]) => !v.every((x, i) => ratEq(x, target[i]))).map(([v, rule]) => ({ values: v.map(num), rule, why: vectorErrorRule(rule).why }))],
      })
      const text = `$\\vec x = ${NAME}^{-1}\\vec b$: Beide Seiten von links mit $${NAME}^{-1}$ malnehmen. Zeile mal Spalte: $\\vec x = ${vecLatex(xTrue)}$.`
      return {
        options: createRng(`b:${seed}`).shuffle(options),
        expected: show(right),
        correct: show(xTrue),
        explanation: { detailed: text, short: text },
        entries: entriesOf(check(right, wrongs), true),
        correctEntries: entriesOf(check(xTrue, []), true),
      }
    },
  }
}

function tryBuild(rng: Rng, seed: number): ExamTask | null {
  const kase: JordanCase = rng.pick(['plain', 'plain', 'swap'] as const)
  const A = jordanMatrix(rng, 4, kase)
  const D = det(A)
  if (isZero(D) || Math.abs(num(D)) > 12) return null
  const Ai = inverse(A)!
  if (maxDen(Ai) > 12 || !jordanOk(A, 36, false)) return null
  const js = jordanSteps(rng, NAME, A, true)
  if (!js || (kase === 'swap') !== js.swaps > 0) return null
  // jede Frage mit mindestens drei Antworten (bei det = ±1 fallen manche Fehler mit der richtigen Inversen zusammen)
  if (js.steps.some((s) => s.choices.length < 3)) return null
  const aItems = js.steps.map((s, i) => jordanItem(s, i))
  const aPoints = aItems.length
  // 6 bis 7 Punkte wie in der Klausur; bei 5 oder 6 Punkten (manchmal) dazu b) mit 1 Punkt
  const withSystem = aPoints === 5 || (aPoints === 6 && rng.chance(0.5))
  if (aPoints + (withSystem ? 1 : 0) < 6 || aPoints > 7) return null
  const partA: ExamPart = { id: 'a', prompt: `Berechne $${NAME}^{-1}$ mit dem Gauß-Jordan-Verfahren.`, points: aPoints, items: aItems }
  const parts: ExamPart[] = [partA]
  let bLatex = ''
  if (withSystem) {
    const x = [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)].map((v) => rat(v))
    if (x.every(isZero)) return null
    const b = flatCol(productQ(A, col(x))!)
    bLatex = `,\\quad \\vec b = ${vecLatex(b)}`
    parts.push({ id: 'b', prompt: `Löse damit das Gleichungssystem $${NAME}\\vec x = \\vec b$.`, points: 1, items: [systemItem(A, Ai, b, seed)] })
  }
  return {
    title: 'Inverse einer Matrix',
    intro: `Gegeben ist die Matrix $${NAME}$${withSystem ? ' und der Vektor $\\vec b$' : ''}:`,
    givenLatex: `${NAME} = ${matLatex(A)}${bLatex}`,
    note: 'Ohne Taschenrechner.',
    parts,
    form: `inv8|${kase}|${aItems.length}|${withSystem ? 'b' : ''}|${signMask(A)}|${ratLatex(D)}`,
  }
}

export function buildInverseExam(seed: number): ExamTask {
  for (let attempt = 0; attempt < 300; attempt++) {
    const task = tryBuild(createRng(`mathe-klausur-${INV_EXAM_TASK}:${seed}:${attempt}`), seed)
    if (task && hasChoices(task)) return task
  }
  throw new Error(`Klausuraufgabe Inverse: keine Aufgabe zu ${seed}`)
}
