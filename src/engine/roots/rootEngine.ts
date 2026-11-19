import type { FreeTask } from '../check/freeTask.ts'
import type { Explanation } from '../explain/texts.ts'
import type { Expr } from '../expr/types.ts'
import type { Choice, GuidedStep, GuidedTask } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Level, type TaskRef, blockSeed, randomSeed, seedBlock } from '../tasks/taskNumber.ts'
import { formOfLatex } from '../tasks/variety.ts'
import { type RootStepKind, rootErrorRule } from './errorRules.ts'
import { checkRootAnswer } from './free.ts'
import type { RStep } from './solve.ts'
import { type SExpr, sexprExpr, sexprLatex } from './sumTerm.ts'
import { type AnyRootTask, type RootFamily, ROOT_BLOCK_NAME, buildRootTaskFrom } from './tasks.ts'
import { type Flat, flatExpr, flatLatex } from './term.ts'

// Baustein „Wurzelgesetze“ der Tätigkeit „Terme umformen“ (M13 Schritt 5c-2b): Nummern „wurzelgesetze.2-4711“. Die Oberfläche
// (ui/courseEngines.ts) gibt Nummern mit diesem Baustein hierher, die Potenzgesetze an engine/powers/, alle anderen an die
// Bruch-Engine.

export const ROOT_BLOCK = ROOT_BLOCK_NAME

export const isRootRef = (ref: TaskRef) => seedBlock(ref.seed)?.block === ROOT_BLOCK

export function buildRootTask(ref: TaskRef, family?: RootFamily): AnyRootTask {
  return buildRootTaskFrom(ref.level, seedBlock(ref.seed)?.s ?? ref.seed, family)
}

export const nextRootSeed = (): number => blockSeed(ROOT_BLOCK, randomSeed())
export const rootTaskForm = (ref: TaskRef): string => `wg:${formOfLatex(buildRootTask(ref).latex)}`
export const rootExampleLatex = (ref: TaskRef): string => buildRootTask(ref).latex

// --- Texte ---

const HINTS: Readonly<Record<RootStepKind, string>> = {
  potenz: 'Jede Wurzel ist eine Potenz mit Bruch-Hochzahl: $\\sqrt[n]{a^{m}} = a^{\\frac{m}{n}}$. Die Hochzahl unter der Wurzel kommt in den Zähler, der Wurzelexponent in den Nenner, und das für jeden Faktor unter der Wurzel.',
  zusammenfassen: 'Gleiche Basis: Hochzahlen im Zähler addieren, Hochzahlen im Nenner abziehen. Bruch-Hochzahlen machst du dafür gleichnamig.',
  klammer: 'Jeder Faktor in der Klammer bekommt die Hochzahl außen; bei Potenzen nimmst du die Hochzahlen mal: $\\left(a^{p}\\right)^{q} = a^{p \\cdot q}$.',
  basis: 'Schreibe jede Zahl als Potenz ihrer Primzahl, z. B. $8 = 2^{3}$, und nimm dann die Hochzahlen mal.',
  ergebnis: 'Negative Hochzahl heißt Kehrwert, $a^{-q} = \\frac{1}{a^{q}}$; eine Bruch-Hochzahl ist eine Wurzel, $a^{\\frac{m}{n}} = \\sqrt[n]{a^{m}}$.',
  eine: 'Wurzeln mit gleichem Wurzelexponenten: $\\sqrt[n]{a} \\cdot \\sqrt[n]{b} = \\sqrt[n]{a b}$ und $\\frac{\\sqrt[n]{a}}{\\sqrt[n]{b}} = \\sqrt[n]{\\frac{a}{b}}$. Zahlen vor der Wurzel bleiben davor.',
  ziehen: 'Zerlege die Zahl unter der Wurzel in eine Potenz (bei der Quadratwurzel eine Quadratzahl) und einen Rest. Aus der Potenz ziehst du die Wurzel, der Rest bleibt darunter.',
  erweitern: 'Erweitere Zähler und Nenner mit einer Wurzel, die unter der Wurzel im Nenner eine volle Potenz ergänzt: bei $\\sqrt{b}$ mit $\\sqrt{b}$, bei $\\sqrt[3]{b}$ mit $\\sqrt[3]{b^{2}}$.',
  kuerzen: 'Kürze Zahlen und Buchstaben vor der Wurzel gegen den Nenner. Was unter der Wurzel steht, bleibt. Steht oben eine Summe, teilst du jeden Summanden.',
  gleichartig: 'Gleichartige Wurzeln fasst du zusammen wie gleiche Buchstaben: $c\\sqrt{a} + d\\sqrt{a} = (c + d)\\sqrt{a}$. Gleichartig heißt: gleicher Wurzelexponent, dasselbe darunter und dieselben Buchstaben davor. Zahlen ohne Wurzel fasst du für sich zusammen.',
  ausmultiplizieren: 'Binomische Formeln: $(a \\pm b)^{2} = a^{2} \\pm 2ab + b^{2}$ und $(a + b)(a - b) = a^{2} - b^{2}$, sonst jeder Summand mit jedem. Dabei ist $\\left(c\\sqrt{a}\\right)^{2} = c^{2} a$ und $\\sqrt{a} \\cdot \\sqrt{b} = \\sqrt{a b}$.',
  gegenstueck: 'Erweitere mit dem Gegenstück des Nenners, bei $\\sqrt{a} - \\sqrt{b}$ also mit $\\sqrt{a} + \\sqrt{b}$. Im Nenner gilt dann $(a + b)(a - b) = a^{2} - b^{2}$, ohne Wurzel.',
  ausklammern: 'Aus einer Summe ziehst du die Wurzel nicht gliedweise: $\\sqrt{a + b} \\ne \\sqrt{a} + \\sqrt{b}$. Fasse unter der Wurzel erst zusammen oder klammere den gemeinsamen Faktor aus.',
}

function explanationOf(step: RStep<unknown>): Explanation {
  const result = `$${step.before} = ${step.correct}$`
  switch (step.kind) {
    case 'potenz':
      return {
        detailed: `Jede Wurzel wird zur Potenz mit Bruch-Hochzahl: $\\sqrt[n]{a^{m}} = a^{\\frac{m}{n}}$, für jeden Faktor unter der Wurzel. Steht die Wurzel im Nenner, bleiben ihre Faktoren dort. So wird ${result}.`,
        short: `$\\sqrt[n]{a^{m}} = a^{\\frac{m}{n}}$: ${result}.`,
      }
    case 'zusammenfassen':
      return {
        detailed: `Potenzen mit gleicher Basis: Hochzahlen oben addieren, unten abziehen. ${step.detail ? `Hier: $${step.detail}$.` : ''}`.trim(),
        short: step.detail ? `Hochzahlen: $${step.detail}$.` : 'Oben addieren, unten abziehen.',
      }
    case 'klammer':
      return {
        detailed: `Die Hochzahl außen gilt für jeden Faktor in der Klammer: $(a \\cdot b)^{q} = a^{q} b^{q}$, und bei Potenzen werden die Hochzahlen malgenommen, $\\left(a^{p}\\right)^{q} = a^{p \\cdot q}$. So wird ${result}.`,
        short: `$\\left(a^{p}\\right)^{q} = a^{p \\cdot q}$ für jeden Faktor: ${result}.`,
      }
    case 'basis':
      return {
        detailed: `Erst jede Zahl als Potenz ihrer Primzahl schreiben, z. B. $8 = 2^{3}$, dann die Hochzahlen malnehmen: $8^{q} = \\left(2^{3}\\right)^{q} = 2^{3q}$. So wird ${result}.`,
        short: `Zahl als Potenz, Hochzahlen malnehmen: ${result}.`,
      }
    case 'ergebnis':
      return step.target === 'potenz'
        ? { detailed: `Potenzen mit negativer Hochzahl wandern mit positiver Hochzahl in den Nenner: $a^{-q} = \\frac{1}{a^{q}}$. So wird ${result}.`, short: `$a^{-q} = \\frac{1}{a^{q}}$: ${result}.` }
        : {
            detailed: `Eine Bruch-Hochzahl ist eine Wurzel, $a^{\\frac{m}{n}} = \\sqrt[n]{a^{m}}$; ganze Faktoren kommen vor die Wurzel, negative Hochzahlen in den Nenner, und im Nenner bleibt keine Wurzel stehen. Zahlen werden ausgerechnet. So wird ${result}.`,
            short: `$a^{\\frac{m}{n}} = \\sqrt[n]{a^{m}}$, $a^{-q} = \\frac{1}{a^{q}}$: ${result}.`,
          }
    case 'eine':
      return {
        detailed: `Wurzeln mit gleichem Wurzelexponenten werden malgenommen, indem man die Radikanden malnimmt, und geteilt, indem man sie teilt: $\\sqrt[n]{a} \\cdot \\sqrt[n]{b} = \\sqrt[n]{a b}$, $\\frac{\\sqrt[n]{a}}{\\sqrt[n]{b}} = \\sqrt[n]{\\frac{a}{b}}$. Unter der Wurzel wird gekürzt. So wird ${result}.`,
        short: `$\\sqrt[n]{a} \\cdot \\sqrt[n]{b} = \\sqrt[n]{a b}$: ${result}.`,
      }
    case 'ziehen':
      return {
        detailed: `Zerlege den Radikanden in eine Potenz und einen Rest und ziehe die Wurzel aus der Potenz: $\\sqrt[n]{c^{n} \\cdot a} = c\\sqrt[n]{a}$${step.detail ? `, hier $${step.detail}$` : ''}. Steht unter der Wurzel ein Bruch, ziehst du sie aus Zähler und Nenner einzeln. So wird ${result}.`,
        short: `$\\sqrt[n]{c^{n} a} = c\\sqrt[n]{a}$: ${result}.`,
      }
    case 'erweitern':
      return {
        detailed: `Erweitere Zähler und Nenner mit $${step.detail ?? ''}$. Dann steht unter der Wurzel im Nenner eine volle Potenz, und die Wurzel lässt sich ziehen. So wird ${result}.`,
        short: `Mit $${step.detail ?? ''}$ erweitern: ${result}.`,
      }
    case 'kuerzen':
      return step.detail
        ? {
            detailed: `Im Zähler steht eine Summe: Du teilst jeden Summanden durch $${step.detail}$, ebenso den Nenner. Gekürzt wird nur vor der Wurzel. So wird ${result}.`,
            short: `Jeden Summanden durch $${step.detail}$ teilen: ${result}.`,
          }
        : {
            detailed: `Gekürzt werden nur Zahlen und Buchstaben außerhalb der Wurzel. So wird ${result}.`,
            short: `Außerhalb der Wurzel kürzen: ${result}.`,
          }
    case 'gleichartig':
      return {
        detailed: `Gleichartige Wurzeln (gleicher Wurzelexponent, dasselbe darunter, dieselben Buchstaben davor) fasst du zusammen wie gleiche Buchstaben: Die Zahlen davor werden addiert, die Wurzel bleibt. Zahlen ohne Wurzel fasst du für sich zusammen.${step.detail ? ` Hier: $${step.detail}$.` : ''} So wird ${result}.`,
        short: `$c\\sqrt{a} + d\\sqrt{a} = (c + d)\\sqrt{a}$: ${result}.`,
      }
    case 'ausmultiplizieren':
      return {
        detailed: `Multipliziere mit der binomischen Formel bzw. jeden Summanden mit jedem aus${step.detail ? `: $${step.detail}$` : ''}. Wurzeln nimmst du dabei unter eine Wurzel, $\\sqrt{a} \\cdot \\sqrt{b} = \\sqrt{a b}$, und $\\left(c\\sqrt{a}\\right)^{2} = c^{2} a$. So wird ${result}.`,
        short: `${step.detail ? `$${step.detail}$` : 'Jeder mit jedem'}: ${result}.`,
      }
    case 'gegenstueck':
      return {
        detailed: `Steht im Nenner eine Summe mit Wurzel, erweiterst du mit ihrem Gegenstück, also demselben Term mit dem anderen Vorzeichen in der Mitte${step.detail ? `, hier $${step.detail}$` : ''}. Im Nenner entsteht die dritte binomische Formel $(a + b)(a - b) = a^{2} - b^{2}$, und die Wurzel verschwindet. So wird ${result}.`,
        short: `Mit ${step.detail ? `$${step.detail}$` : 'dem Gegenstück'} erweitern: ${result}.`,
      }
    case 'ausklammern':
      return step.detail
        ? {
            detailed: `Aus einer Summe darfst du die Wurzel nicht gliedweise ziehen. Klammere unter der Wurzel den gemeinsamen Faktor $${step.detail}$ aus; aus ihm ziehst du danach die Wurzel. So wird ${result}.`,
            short: `$${step.detail}$ ausklammern: ${result}.`,
          }
        : {
            detailed: `Aus einer Summe darfst du die Wurzel nicht gliedweise ziehen. Fasse die gleichartigen Summanden unter der Wurzel erst zusammen. So wird ${result}.`,
            short: `Unter der Wurzel zusammenfassen: ${result}.`,
          }
  }
}

// Lernkarte je Schritt (explain/rootCards.ts)
export const ROOT_STEP_CARDS: Readonly<Record<RootStepKind, string>> = {
  potenz: 'wg-als-potenz',
  ergebnis: 'wg-als-potenz',
  zusammenfassen: 'wg-hochzahlen',
  klammer: 'wg-hochzahlen',
  basis: 'wg-hochzahlen',
  eine: 'wg-malnehmen',
  ziehen: 'wg-teilweise',
  erweitern: 'wg-rational',
  kuerzen: 'wg-rational',
  gleichartig: 'wg-summen',
  ausklammern: 'wg-summen',
  ausmultiplizieren: 'wg-binomisch',
  gegenstueck: 'wg-gegenstueck',
}

// Term zum Vergleich (Produkte: Flat, Summen: SExpr)
const wholeExpr = (whole: unknown): Expr => ('num' in (whole as object) ? sexprExpr(whole as SExpr) : flatExpr(whole as Flat))

function guidedStep(step: RStep<unknown>, index: number, rng: Rng, focus?: string): GuidedStep {
  const ordered = rng.shuffle(step.wrongs)
  const first = focus ? ordered.filter((w) => w.rule === focus) : []
  const wrongs = [...first, ...ordered.filter((w) => !first.includes(w))].slice(0, 3)
  const choices: Choice[] = [
    { id: 'richtig', content: `$${step.correct}$`, correct: true, expr: wholeExpr(step.whole) },
    ...wrongs.map((w, i) => ({ id: `falsch-${i + 1}`, content: `$${w.latex}$`, correct: false, expr: wholeExpr(w.whole), errorRuleId: w.rule, whyWrong: rootErrorRule(w.rule).why })),
  ]
  return {
    id: `${index + 1}-${step.id}`,
    title: step.title,
    // die Formel in eine eigene Zeile: dort wird sie am Handy kleiner gesetzt statt mitten im Term umgebrochen
    question: step.question.replace(/: \$/, ':\n$'),
    choices: rng.shuffle(choices),
    hint: HINTS[step.kind],
    explanation: explanationOf(step),
    established: [`= ${step.correct}`],
    cards: [ROOT_STEP_CARDS[step.kind]],
  }
}

export function rootInstruction(task: AnyRootTask): string {
  if (task.kind === 'summe') return 'Vereinfache'
  if (task.target === 'potenz') return 'Schreibe als Potenz'
  if (task.target === 'zahl') return 'Berechne ohne Taschenrechner'
  return task.route === 'potenz' ? 'Vereinfache und schreibe mit einer Wurzel' : 'Vereinfache'
}

export function rootNote(task: AnyRootTask): string {
  if (task.kind === 'summe') {
    const conditions = task.conditions.length > 0 ? `, $${task.conditions.join('$, $')}$` : ''
    const letters = task.letters.length > 0 ? ` Alle Buchstaben stehen für positive Zahlen${conditions}.` : ''
    return `Ziehe die Wurzeln, so weit es geht, und fasse zusammen. Im Nenner soll keine Wurzel stehen.${letters}`
  }
  const letters = task.letters.length > 0 ? ' Alle Buchstaben stehen für positive Zahlen.' : ''
  if (task.target === 'potenz') return `Schreibe das Ergebnis ohne Wurzeln und ohne negative Hochzahlen.${letters}`
  if (task.target === 'zahl') return 'Schreibe das Ergebnis als ganze Zahl oder als gekürzten Bruch.'
  if (task.route === 'potenz') return `Höchstens eine Wurzel, ganze Faktoren davor, im Nenner keine Wurzel.${letters}`
  return `Ziehe die Wurzel, so weit es geht. Im Nenner soll keine Wurzel stehen.${letters}`
}

const SUM_HINTS: Partial<Readonly<Record<RStep['kind'], string>>> = {
  gegenstueck: 'erweitere mit dem Gegenstück des Nenners',
  ausklammern: 'fasse unter der Wurzel zusammen oder klammere aus',
  ausmultiplizieren: 'multipliziere die Klammern aus (binomische Formeln)',
  ziehen: 'ziehe in jedem Summanden die Wurzel, so weit es geht',
  gleichartig: 'fasse gleichartige Wurzeln und die Zahlen zusammen',
  kuerzen: 'kürze jeden Summanden',
}

function ruleHintOf(task: AnyRootTask): Explanation {
  if (task.kind === 'summe') {
    const kinds = [...new Set(task.solution.steps.map((s) => s.kind))]
    const text = kinds
      .map((k) => SUM_HINTS[k] ?? '')
      .filter((x) => x)
      .join(', dann ')
      .replace(/^./, (c) => c.toUpperCase())
    return { detailed: `${text}.`, short: `${text}.` }
  }
  const kinds = new Set(task.solution.steps.map((s) => s.kind))
  const parts: string[] = []
  if (kinds.has('eine')) parts.push('schreibe die Wurzeln als eine Wurzel')
  if (kinds.has('ziehen')) parts.push('ziehe die Wurzel teilweise')
  if (kinds.has('erweitern')) parts.push('mache den Nenner rational, indem du passend erweiterst')
  if (kinds.has('kuerzen')) parts.push('kürze')
  if (kinds.has('potenz')) parts.push('schreibe die Wurzeln als Potenzen mit Bruch-Hochzahl (von innen nach außen)')
  if (kinds.has('klammer')) parts.push('löse die Klammern auf')
  if (kinds.has('basis')) parts.push('schreibe die Zahlen als Potenzen ihrer Primzahl')
  if (kinds.has('zusammenfassen')) parts.push('fasse je Basis zusammen (Bruch-Hochzahlen gleichnamig machen)')
  if (kinds.has('ergebnis')) parts.push(task.target === 'potenz' ? 'schreibe negative Hochzahlen als Bruch' : task.target === 'zahl' ? 'rechne aus' : 'schreibe das Ergebnis mit einer Wurzel')
  const text = parts.join(', dann ').replace(/^./, (c) => c.toUpperCase())
  return { detailed: `${text}.`, short: `${text}.` }
}

// family: nur für Lernkarten (Beispiel einer bestimmten Familie)
export function planRootTask(ref: TaskRef, focus?: string, family?: RootFamily): GuidedTask {
  const task = buildRootTask(ref, family)
  const s = seedBlock(ref.seed)?.s ?? ref.seed
  const steps = (task.solution.steps as readonly RStep<unknown>[]).map((step, i) => guidedStep(step, i, createRng(`wurzelgesetze-geführt:${ref.level}:${s}:${i}`), focus))
  return {
    ref,
    instruction: rootInstruction(task),
    note: rootNote(task),
    expr: wholeExpr(task.root),
    functionLatex: task.latex,
    answerLabel: task.latex,
    steps,
    ruleHint: ruleHintOf(task),
    result: wholeExpr(task.solution.result),
    resultLatex: `${task.latex} = ${rootResultLatex(task)}`,
    cards: [...new Set(steps.flatMap((st) => st.cards))],
  }
}

export const rootResultLatex = (task: AnyRootTask): string => (task.kind === 'summe' ? sexprLatex(task.solution.result) : flatLatex(task.solution.result))

export function prepareRootFree(ref: TaskRef): FreeTask {
  const task = buildRootTask(ref)
  return {
    answerLabel: '=',
    inputLabel: 'Dein Ergebnis',
    keyboard: { kind: 'fraction', letters: [...task.letters], blocks: false, root: true, nthRoot: true },
    check: (latex) => checkRootAnswer(task, latex),
  }
}

// Gezieltes Üben: eine Aufgabe, in der der Fehler im geführten Modus als Antwort vorkommt
export function findRootTaskWithError(errorId: string, levels: readonly Level[], rng: Rng): TaskRef | null {
  for (let round = 0; round < 20; round++) {
    for (const level of levels) {
      for (let i = 0; i < 10; i++) {
        const ref = { level, seed: blockSeed(ROOT_BLOCK, rng.int(1, 999_999)) }
        if (planRootTask(ref, errorId).steps.some((st) => st.choices.some((c) => c.errorRuleId === errorId))) return ref
      }
    }
  }
  return null
}
