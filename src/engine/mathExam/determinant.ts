import type { ExamItem, ExamPart, ExamTask } from '../exam/types.ts'
import { quadAt } from '../linalg/crossTasks.ts'
import {
  CONDITIONS,
  DET_CARD,
  type FKind,
  type ParamDet,
  detConditionStep,
  detOf,
  detRootsStep,
  factorSlips,
  factorValue,
  lamLatex,
  lamPow,
  paramDet,
  pmat,
  powR,
  qLatex,
} from '../linalg/detTasks.ts'
import { vectorErrorRule } from '../linalg/errorRules.ts'
import { ratFactorLatex, ratLatex } from '../linalg/vec.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, ZERO, isZero, rat, ratAdd, ratEq, ratMul, ratNeg, ratSign } from '../rational.ts'
import { type NumberWrong, firstValue, hasChoices, numberEntries, numberOptions, stepItem } from './items.ts'

// Klausuraufgabe „Determinante mit Parameter" (M13 Schritt 1a; in allen 16 Altklausuren, 5 bis 8 Punkte):
// a) det A einer 4 × 4- oder 5 × 5-Matrix mit Parameter a durch Entwickeln nach Zeilen oder Spalten mit vielen Nullen,
//    zuletzt Sarrus; der Kontrollwert steht dabei wie in der Klausur, darum rechnen b) und c) mit ihm weiter.
// b) Für welche a ist A nicht invertierbar (oder: Spalten bzw. Zeilen linear abhängig)? Bedingung und Nullstellen.
// c) Für ein festes a: det A dort, dann am Stück Regeln wie det(λA) = λⁿ det A, det Aᵀ, det A⁻¹, det(Aᵏ) mit dem eigenen
//    Wert aus c) (Folgefehler zählen nicht doppelt).

export const DET_EXAM_TASK = 13
const NAME = 'A'
const PARAM = 'a'

type RuleKind = 'lambda' | Exclude<FKind, 'plain'>

const why = (rule: string) => vectorErrorRule(rule).why

// Regel am Stück für die Matrix A (n × n) mit det A = d: Wert und typische Fehler
function ruleAnswer(kind: RuleKind, n: number, lam: Rational, k: number, d: Rational): { label: string; right: Rational; wrongs: NumberWrong[]; text: string } {
  if (kind === 'lambda') {
    const label = `\\det(${lamLatex(lam)}${NAME}) =`
    const right = ratMul(powR(lam, n), d)
    return {
      label,
      right,
      wrongs: [
        { value: ratMul(lam, d), rule: 'det-scalar-power', why: why('det-scalar-power') },
        {
          value: ratMul(powR(lam, n - 1), d),
          why: {
            detailed: `$${NAME}$ hat $${n}$ Zeilen, aus jeder kommt der Faktor $${ratLatex(lam)}$ einmal heraus: $${lamPow(lam, n)}$, nicht $${lamPow(lam, n - 1)}$.`,
            short: `Der Faktor kommt aus allen $${n}$ Zeilen.`,
          },
        },
        {
          value: ratMul(rat(n), ratMul(lam, d)),
          why: { detailed: `$${lamPow(lam, n)}$ heißt: $${ratLatex(lam)}$ ${n}-mal malnehmen, nicht ${n}-mal addieren.`, short: `Potenz statt Produkt mit ${n}.` },
        },
      ],
      text: `$\\det(\\lambda ${NAME}) = \\lambda^n \\det ${NAME}$ mit $n = ${n}$: $${lamPow(lam, n)} \\cdot ${ratFactorLatex(d)} = ${ratLatex(right)}$.`,
    }
  }
  const f = { name: NAME, kind, k, d }
  const right = factorValue(f)
  const slips: NumberWrong[] = factorSlips(f).map(([value, rule]) => ({ value, rule, why: why(rule) }))
  const text =
    kind === 'T'
      ? `Transponieren ändert die Determinante nicht: $\\det ${NAME}^{\\mathsf T} = \\det ${NAME} = ${ratLatex(right)}$.`
      : kind === 'inv'
        ? `$\\det(${NAME}^{-1}) = \\frac{1}{\\det ${NAME}} = ${ratLatex(right)}$.`
        : `$\\det(${NAME}^{${k}}) = (\\det ${NAME})^{${k}} = ${ratFactorLatex(d)}^{${k}} = ${ratLatex(right)}$.`
  return { label: `${detOf(f)} =`, right, wrongs: slips, text }
}

// Frage zu einer Regel; rechnet mit der eigenen Determinante aus c1 weiter
function ruleItem(rng: Rng, id: string, kind: RuleKind, n: number, lam: Rational, k: number, d0: Rational): ExamItem {
  const order = rng.next()
  const title = kind === 'lambda' ? 'Vielfaches' : kind === 'T' ? 'Transponierte' : kind === 'inv' ? 'Inverse' : 'Potenz'
  const asked = kind === 'lambda' ? `\\det(${lamLatex(lam)}${NAME})` : detOf({ name: NAME, kind, k, d: d0 })
  return {
    id,
    title,
    question: `Wie groß ist $${asked}$?`,
    points: 0.5,
    dependsOn: ['c-det'],
    cards: [DET_CARD.regeln],
    build: (chosen) => {
      const d = firstValue(chosen('c-det'), d0)
      const truth = ruleAnswer(kind, n, lam, k, d0)
      // ein eigener Wert 0 lässt keinen Kehrwert zu (auch nicht bei den typischen Fehlern): dann mit dem richtigen weiter
      const use = isZero(d) ? truth : ruleAnswer(kind, n, lam, k, d)
      const options = numberOptions(use.label, use.right, use.wrongs, truth.right)
      // Reihenfolge fest je Aufgabe, aber nicht nach richtig oder falsch
      const shuffled = createRng(`${id}:${order}`).shuffle(options)
      const show = (v: Rational) => `$${use.label} ${ratLatex(v)}$`
      return {
        options: shuffled,
        expected: show(use.right),
        correct: show(truth.right),
        explanation: { detailed: truth.text, short: truth.text },
        entries: numberEntries(use.label, use.right, use.wrongs),
        correctEntries: numberEntries(truth.label, truth.right, []),
      }
    },
  }
}

// Determinante für ein festes a (aus dem Kontrollwert), mit falsch eingesetztem a als falscher Antwort
function detAtItem(rng: Rng, core: ParamDet, a0: Rational): ExamItem {
  const d0 = quadAt(core.q, a0)
  const label = `\\det ${NAME} =`
  const wrongs: NumberWrong[] = [
    {
      value: quadAt(core.q, ratNeg(a0)),
      why: { detailed: `Eingesetzt wird $${PARAM} = ${ratLatex(a0)}$, mit Vorzeichen.`, short: `$${PARAM} = ${ratLatex(a0)}$ mit Vorzeichen einsetzen.` },
    },
    {
      value: ratNeg(d0),
      why: { detailed: 'Vorzeichen beim Ausrechnen verloren: Rechne die Summanden des Kontrollwerts einzeln aus.', short: 'Vorzeichen prüfen.' },
    },
    {
      // (−3)² als −9 gerechnet
      value: ratSign(a0) < 0 ? quadAt({ ...core.q, q2: ratNeg(core.q.q2) }, a0) : quadAt({ ...core.q, q2: ZERO, q1: ratAdd(core.q.q1, ratMul(rat(2), core.q.q2)) }, a0),
      why: {
        detailed:
          ratSign(a0) < 0
            ? `$(${ratLatex(a0)})^2 = ${ratLatex(ratMul(a0, a0))}$: Das Quadrat einer negativen Zahl ist positiv.`
            : `$${PARAM}^2$ heißt $${PARAM} \\cdot ${PARAM}$, nicht $2${PARAM}$.`,
        short: 'Das Quadrat richtig ausrechnen.',
      },
    },
    {
      value: ratAdd(ratMul(core.q.q2, ratMul(a0, a0)), ratMul(core.q.q1, a0)),
      why: { detailed: `Die Zahl ohne $${PARAM}$ im Kontrollwert gehört auch dazu.`, short: 'Alle Summanden zusammenzählen.' },
    },
  ]
  const options = createRng(`c-det:${rng.next()}`).shuffle(numberOptions(label, d0, wrongs))
  const right = `$${label} ${ratLatex(d0)}$`
  const text = `$${PARAM} = ${ratLatex(a0)}$ in den Kontrollwert eingesetzt: $\\det ${NAME} = ${ratLatex(d0)}$.`
  return {
    id: 'c-det',
    title: 'Einsetzen',
    question: `Wie groß ist $\\det ${NAME}$ für $${PARAM} = ${ratLatex(a0)}$?`,
    points: 0.5,
    dependsOn: [],
    cards: [DET_CARD.parameter],
    build: () => ({ options, expected: right, correct: right, explanation: { detailed: text, short: text }, entries: numberEntries(label, d0, wrongs) }),
  }
}

function tryBuild(rng: Rng): ExamTask | null {
  // in der Klausur meist 4 × 4, zweimal 5 × 5
  const size = rng.pick([4, 4, 5] as const)
  const core = paramDet(rng, NAME, size)
  if (!core || core.steps.some((s) => s.choices.length < 3)) return null
  const [r1, r2] = core.roots
  // a) det A mit Kontrollwert
  const aItems = core.steps.map((step) =>
    step.id === 'methode'
      ? stepItem(step, { id: 'a-methode', title: 'Vorgehen', points: 1 })
      : step.id === 'sarrus'
        ? stepItem(step, { id: 'a-sarrus', title: 'Sarrus', points: 1, paperFirst: true })
        : stepItem(step, {
            id: `a-${step.id}`,
            title: 'Entwickeln',
            points: 1,
            paperFirst: true,
            // beim 5 × 5 nennt die zweite Frage die Unterdeterminante nicht (sie wäre die Antwort der ersten)
            ...(step.id === 'entwickeln-2' ? { question: String.raw`Entwickle die $4 \times 4$-Unterdeterminante $B$ aus der ersten Entwicklung weiter, nach der Zeile oder Spalte mit den meisten Nullen. Was ergibt sich?` } : {}),
          }),
  )
  const partA: ExamPart = {
    id: 'a',
    prompt: `Berechne $\\det ${NAME}$. Entwickle dazu nach Zeilen oder Spalten mit möglichst vielen Nullen.\nZur Kontrolle: $\\det ${NAME} = ${qLatex(core.q)}$.`,
    points: aItems.length,
    items: aItems,
  }
  // b) Bedingung und Nullstellen
  const cond = rng.int(0, CONDITIONS.length - 1)
  const rootPoints = size === 4 ? 1.5 : 1
  const partB: ExamPart = {
    id: 'b',
    prompt: `Für welche Werte von $${PARAM}$ ${CONDITIONS[cond].ask(NAME)}?`,
    points: 0.5 + rootPoints,
    items: [
      stepItem(detConditionStep(rng, NAME, cond), { id: 'b-bedingung', title: 'Bedingung', points: 0.5, typed: false }),
      // ohne „det A = 0“ in der Frage: Das ist die Antwort der Frage davor
      stepItem(detRootsStep(rng, NAME, core), { id: 'b-nullstellen', title: 'Nullstellen', points: rootPoints, final: true, paperFirst: true, question: `Für welche Werte von $${PARAM}$ ist diese Bedingung erfüllt?` }),
    ],
  }
  // c) festes a, dann Regeln am Stück
  const a0 = rng.shuffle([1, -1, 2, -2, 3, -3].map((x) => rat(x))).find((x) => {
    const v = quadAt(core.q, x)
    return !ratEq(x, r1) && !ratEq(x, r2) && !isZero(v) && Math.abs(Number(v.n)) <= 60 && v.d === 1n
  })
  if (!a0) return null
  const d0 = quadAt(core.q, a0)
  const n = size
  const ruleCount = size === 4 ? rng.pick([1, 3]) : 2
  const kinds = rng.shuffle<RuleKind>(['lambda', 'lambda', 'T', 'inv', 'pow']).filter((x, i, all) => all.indexOf(x) === i).slice(0, ruleCount)
  const lam = rng.pick((n === 4 ? [2, -2, 3, -1] : [2, -2, -1]).map((x) => rat(x)))
  const k = rng.pick([2, 3])
  // Zahlen ohne Taschenrechner
  if (kinds.includes('lambda') && Math.abs(Number(ratMul(powR(lam, n), d0).n)) > 2000) return null
  if (kinds.includes('pow') && Math.abs(Number(powR(d0, k).n)) > 2000) return null
  const cItems = [detAtItem(rng, core, a0), ...kinds.map((kind, i) => ruleItem(rng, `c-regel-${i + 1}`, kind, n, lam, k, d0))]
  const partC: ExamPart = {
    id: 'c',
    prompt: `Nun sei $${PARAM} = ${ratLatex(a0)}$. Berechne $\\det ${NAME}$ und daraus mit den Rechenregeln, ohne neu zu entwickeln: ${cItems
      .slice(1)
      .map((it) => it.question.replace(/^Wie groß ist /, '').replace(/\?$/, ''))
      .join(', ')}.`,
    points: cItems.reduce((s, it) => s + it.points, 0),
    items: cItems,
  }
  const parts = [partA, partB, partC]
  const total = parts.reduce((s, p) => s + p.points, 0)
  if (total < 6 || total > 7) return null
  const paramAt = core.A.flatMap((r, i) => r.map((x, j) => (isZero(x.c1) ? '' : `${i}${j}`))).join('')
  return {
    title: 'Determinante mit Parameter',
    intro: `Gegeben ist die Matrix $${NAME}$ mit dem Parameter $${PARAM} \\in \\mathbb{R}$:`,
    givenLatex: `${NAME} = ${pmat(core.A)}`,
    note: 'Ohne Taschenrechner.',
    parts,
    form: `det13|${n}|${cond}|${kinds.map((x) => (x === 'pow' ? `pow${k}` : x)).join(',')}|${paramAt}|${ratSign(d0)}`,
  }
}

// Nur etwa jeder dreißigste Versuch passt (Punkte, Zahlen ohne Taschenrechner, drei Antworten je Frage). Mit 200 Versuchen
// fand die App bei etwa 2 von 1000 Nummern keine Aufgabe (z. B. 229651), dann brach auch die Probeklausur ab (gefunden in
// M13 Schritt 9); frühere Nummern behalten ihre Aufgabe, weil die Versuche in derselben Reihenfolge laufen
const DET_ATTEMPTS = 2000

export function buildDetExam(seed: number): ExamTask {
  for (let attempt = 0; attempt < DET_ATTEMPTS; attempt++) {
    const task = tryBuild(createRng(`mathe-klausur-${DET_EXAM_TASK}:${seed}:${attempt}`))
    if (task && hasChoices(task)) return task
  }
  throw new Error(`Klausuraufgabe Determinante: keine Aufgabe zu ${seed}`)
}
