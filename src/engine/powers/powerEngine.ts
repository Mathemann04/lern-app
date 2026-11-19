import type { FreeTask } from '../check/freeTask.ts'
import type { Explanation } from '../explain/texts.ts'
import type { Choice, GuidedStep, GuidedTask } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Level, type TaskRef, blockSeed, randomSeed, seedBlock } from '../tasks/taskNumber.ts'
import { formOfLatex } from '../tasks/variety.ts'
import { type PowerStepKind, powerErrorRule } from './errorRules.ts'
import { factorFigure } from './factorFigure.ts'
import { checkPowerAnswer } from './free.ts'
import type { PStep } from './solve.ts'
import { type PowerFamily, type PowerTask, buildPowerTaskFrom } from './tasks.ts'
import { nodeExpr, nodeLatex } from './term.ts'

// Baustein „Potenzgesetze“ der Tätigkeit „Terme umformen“ (M13 Schritt 5c-2a): Nummern „potenzgesetze.2-4711“. Die Oberfläche
// (ui/courseEngines.ts) gibt Nummern mit diesem Baustein hierher, alle anderen an die Bruch-Engine.

export const POWER_BLOCK = 'potenzgesetze'

export const isPowerRef = (ref: TaskRef) => seedBlock(ref.seed)?.block === POWER_BLOCK

export function buildPowerTask(ref: TaskRef, family?: PowerFamily): PowerTask {
  return buildPowerTaskFrom(ref.level, seedBlock(ref.seed)?.s ?? ref.seed, family)
}

export const nextPowerSeed = (): number => blockSeed(POWER_BLOCK, randomSeed())
export const powerForm = (ref: TaskRef): string => `pot:${formOfLatex(buildPowerTask(ref).latex)}`
export const powerExampleLatex = (ref: TaskRef): string => buildPowerTask(ref).latex

// --- Texte ---

const HINTS: Readonly<Record<PowerStepKind, string>> = {
  klammer: 'Jeder Faktor in der Klammer bekommt die Hochzahl außen. Zahlen werden potenziert, bei Potenzen nimmst du die Hochzahlen mal: $\\left(a^{m}\\right)^{k} = a^{m \\cdot k}$.',
  basis: 'Schreibe jede Zahl als Potenz der Primzahl, z. B. $8 = 2^{3}$. Steht die Zahl schon mit Hochzahl da, nimm die Hochzahlen mal.',
  zusammenfassen: 'Gleiche Basis: Hochzahlen im Zähler addieren, Hochzahlen im Nenner abziehen, $\\frac{a^{m} \\cdot a^{k}}{a^{j}} = a^{m + k - j}$. Das Minus einer negativen Hochzahl rechnet mit.',
  ergebnis: 'Eine negative Hochzahl bedeutet den Kehrwert: $a^{-k} = \\frac{1}{a^{k}}$. Die Hochzahl $0$ ergibt $1$. Zahlen ausrechnen und kürzen.',
  ausklammern: 'Klammere die Potenz mit der kleinsten Hochzahl aus. In der Klammer stehen dann die Potenzen mit den Differenzen der Hochzahlen, und für den ausgeklammerten Summanden eine $1$.',
  hochzahl: 'Gleiche Hochzahl: Basen malnehmen bzw. teilen, die Hochzahl bleibt, $a^{k} \\cdot b^{k} = (a \\cdot b)^{k}$.',
}

function explanationOf(step: PStep): Explanation {
  switch (step.kind) {
    case 'klammer':
      return {
        detailed: `Die Hochzahl außen gilt für jeden Faktor in der Klammer, auch für Zahlen und für den Nenner: $(a \\cdot b)^{k} = a^{k} b^{k}$, $\\left(\\frac{a}{b}\\right)^{k} = \\frac{a^{k}}{b^{k}}$. Bei Potenzen werden die Hochzahlen malgenommen: $\\left(a^{m}\\right)^{k} = a^{m \\cdot k}$. So wird $${step.before} = ${step.correct}$.`,
        short: `$\\left(a^{m}\\right)^{k} = a^{m \\cdot k}$ für jeden Faktor: $${step.before} = ${step.correct}$.`,
      }
    case 'basis':
      return {
        detailed: 'Erst jede Zahl als Potenz der Primzahl schreiben, z. B. $4 = 2^{2}$, $27 = 3^{3}$, dann die Klammer auflösen: $4^{k} = \\left(2^{2}\\right)^{k} = 2^{2k}$. Jetzt haben alle Potenzen dieselbe Basis und lassen sich zusammenfassen.',
        short: 'Zahl als Potenz der Primzahl, Hochzahlen malnehmen: $4^{k} = 2^{2k}$.',
      }
    case 'zusammenfassen':
      return {
        detailed: `Potenzen mit gleicher Basis: Hochzahlen im Zähler addieren, Hochzahlen im Nenner abziehen. ${step.calc ? `Hier: $${step.calc}$.` : ''}`.trim(),
        short: step.calc ? `Hochzahlen: $${step.calc}$.` : 'Oben addieren, unten abziehen.',
      }
    case 'ergebnis':
      return {
        detailed: `Potenzen mit negativer Hochzahl wandern mit positiver Hochzahl in den Nenner, $a^{-k} = \\frac{1}{a^{k}}$; eine Potenz mit der Hochzahl $0$ ist $1$; Zahlen werden ausgerechnet und gekürzt. Das ergibt $${step.correct}$.`,
        short: `$a^{-k} = \\frac{1}{a^{k}}$, $a^{0} = 1$: $${step.correct}$.`,
      }
    case 'ausklammern':
      return {
        detailed: `Die kleinste Potenz steckt in jedem Summanden. Ausklammern heißt durch sie teilen: In der Klammer stehen die Potenzen mit den Differenzen der Hochzahlen, und wo der ganze Summand ausgeklammert ist, eine $1$. Probe durch Ausmultiplizieren: $${step.correct} = ${step.before}$.`,
        short: `Kleinste Potenz ausklammern: $${step.before} = ${step.correct}$.`,
      }
    case 'hochzahl':
      return {
        detailed: `Bei gleicher Hochzahl nimmt man die Basen mal bzw. teilt sie, die Hochzahl bleibt: $a^{k} \\cdot b^{k} = (a \\cdot b)^{k}$ und $\\frac{a^{k}}{b^{k}} = \\left(\\frac{a}{b}\\right)^{k}$. So wird $${step.before} = ${step.correct}$.`,
        short: `$a^{k} b^{k} = (a b)^{k}$: $${step.before} = ${step.correct}$.`,
      }
  }
}

// Lernkarte je Schritt (explain/powerCards.ts)
export const POWER_STEP_CARDS: Readonly<Record<PowerStepKind, string>> = {
  klammer: 'pot-klammer',
  basis: 'pot-zahlen',
  zusammenfassen: 'pot-gleiche-basis',
  ergebnis: 'pot-negativ',
  ausklammern: 'pot-ausklammern',
  hochzahl: 'pot-zahlen',
}

// Zeilen für „Bisher“: der Teil vorher und nachher, dann der ganze Term
function establishedOf(step: PStep): string[] {
  const wholeLatex = nodeLatex(step.whole)
  if (step.kind === 'basis' || step.kind === 'ergebnis' || step.wholeAnswer) return [`= ${step.correct}`]
  const lines = [`${step.before} = ${step.correct}${step.extra ? ` = ${step.extra}` : ''}`]
  if (wholeLatex !== step.correct && wholeLatex !== step.extra) lines.push(`\\Rightarrow\\; ${wholeLatex}`)
  return lines
}

function guidedStep(step: PStep, index: number, rng: Rng, focus?: string): GuidedStep {
  const ordered = rng.shuffle(step.wrongs)
  const first = focus ? ordered.filter((w) => w.rule === focus) : []
  const wrongs = [...first, ...ordered.filter((w) => !first.includes(w))].slice(0, 3)
  const choices: Choice[] = [
    { id: 'richtig', content: `$${step.correct}$`, correct: true, expr: nodeExpr(step.whole) },
    ...wrongs.map((w, i) => ({ id: `falsch-${i + 1}`, content: `$${w.latex}$`, correct: false, expr: nodeExpr(w.whole), errorRuleId: w.rule, whyWrong: powerErrorRule(w.rule).why })),
  ]
  return {
    id: `${index + 1}-${step.id}`,
    title: step.title,
    // die Formel in eine eigene Zeile: dort wird sie am Handy kleiner gesetzt statt mitten im Term umgebrochen
    question: step.question.replace(/: \$/, ':\n$'),
    choices: rng.shuffle(choices),
    hint: HINTS[step.kind],
    explanation: explanationOf(step),
    established: establishedOf(step),
    cards: [POWER_STEP_CARDS[step.kind]],
  }
}

// Nur Zahlen (Stufe 1): ausrechnen; mit Buchstaben oder n: vereinfachen
export function powerInstruction(task: PowerTask): string {
  return task.letters.length === 0 && !task.withN ? 'Berechne ohne Taschenrechner' : 'Vereinfache'
}

export function powerNote(task: PowerTask): string {
  if (task.letters.length === 0 && !task.withN) return 'Schreibe das Ergebnis als ganze Zahl oder als gekürzten Bruch.'
  if (task.letters.length === 0) return 'Schreibe das Ergebnis ohne negative Hochzahlen. $n$ steht für eine natürliche Zahl.'
  return `Schreibe das Ergebnis ohne negative Hochzahlen. Alle Buchstaben stehen für positive Zahlen${task.withN ? ', $n$ für eine natürliche Zahl' : ''}.`
}

function ruleHintOf(task: PowerTask): Explanation {
  const kinds = new Set(task.solution.steps.map((s) => s.kind))
  const parts: string[] = []
  if (kinds.has('ausklammern')) parts.push('klammere in Summen die kleinste Potenz aus')
  if (kinds.has('hochzahl')) parts.push('fasse Potenzen mit gleicher Hochzahl zusammen')
  if (kinds.has('klammer')) parts.push('löse die Klammern auf')
  if (kinds.has('basis')) parts.push('schreibe die Zahlen als Potenzen derselben Primzahl')
  parts.push('fasse je Basis die Potenzen zusammen (oben addieren, unten abziehen)')
  parts.push('schreibe negative Hochzahlen als Bruch')
  const text = parts.join(', dann ').replace(/^./, (c) => c.toUpperCase())
  return { detailed: `${text}.`, short: `${text}.` }
}

// family: nur für Lernkarten (Beispiel einer bestimmten Familie)
export function planPowerTask(ref: TaskRef, focus?: string, family?: PowerFamily): GuidedTask {
  const task = buildPowerTask(ref, family)
  const s = seedBlock(ref.seed)?.s ?? ref.seed
  const steps = task.solution.steps.map((step, i) => guidedStep(step, i, createRng(`potenzgesetze-geführt:${ref.level}:${s}:${i}`), focus))
  const resultLatex = nodeLatex(task.solution.result)
  // Bild „Faktoren zählen“ nur ohne n (Kästchen lassen sich nur für feste Hochzahlen zählen)
  const factors = task.withN ? null : factorFigure(task.solution)
  return {
    ref,
    instruction: powerInstruction(task),
    note: powerNote(task),
    expr: nodeExpr(task.root),
    functionLatex: task.latex,
    answerLabel: task.latex,
    steps,
    ruleHint: ruleHintOf(task),
    result: nodeExpr(task.solution.result),
    resultLatex: `${task.latex} = ${resultLatex}`,
    ...(factors ? { resultFactors: factors } : {}),
    cards: [...new Set(steps.flatMap((st) => st.cards))],
  }
}

export function preparePowerFree(ref: TaskRef): FreeTask {
  const task = buildPowerTask(ref)
  return {
    answerLabel: '=',
    inputLabel: 'Dein Ergebnis',
    keyboard: { kind: 'fraction', letters: [...task.letters, ...(task.withN ? ['n'] : [])], blocks: false, root: false },
    check: (latex) => checkPowerAnswer(task, latex),
  }
}

// Gezieltes Üben: eine Aufgabe, in der der Fehler im geführten Modus als Antwort vorkommt
export function findPowerTaskWithError(errorId: string, levels: readonly Level[], rng: Rng): TaskRef | null {
  for (let round = 0; round < 20; round++) {
    for (const level of levels) {
      for (let i = 0; i < 10; i++) {
        const ref = { level, seed: blockSeed(POWER_BLOCK, rng.int(1, 999_999)) }
        if (planPowerTask(ref, errorId).steps.some((st) => st.choices.some((c) => c.errorRuleId === errorId))) return ref
      }
    }
  }
  return null
}
