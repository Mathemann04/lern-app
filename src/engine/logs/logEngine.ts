import type { FreeTask } from '../check/freeTask.ts'
import type { Explanation } from '../explain/texts.ts'
import type { Choice, GuidedStep, GuidedTask } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, isOne, ratAbs, ratSign } from '../rational.ts'
import { type Level, type TaskRef, blockSeed, randomSeed, seedBlock } from '../tasks/taskNumber.ts'
import { formOfLatex } from '../tasks/variety.ts'
import { type LogStepKind, logErrorRule } from './errorRules.ts'
import { checkLogAnswer } from './free.ts'
import { ladderFigure } from './ladder.ts'
import { type LStep, knownLine } from './solve.ts'
import { type LogFamily, type LogTask, buildLogTaskFrom, isChangeFamily } from './tasks.ts'
import { isL, ratLatex, tExpr, tLatex, termsOf } from './term.ts'

// Baustein „Logarithmengesetze“ der Tätigkeit „Terme umformen“ (M13 Schritt 5c-3a): Nummern „logarithmengesetze.2-4711“. Die
// Oberfläche (ui/courseEngines.ts) gibt Nummern mit diesem Baustein hierher.

export const LOG_BLOCK = 'logarithmengesetze'

export const isLogRef = (ref: TaskRef) => seedBlock(ref.seed)?.block === LOG_BLOCK

// Die zuletzt gebauten Aufgaben bleiben gemerkt: geführter und freier Modus und die Form fragen dieselbe Nummer mehrmals an
const BUILT = new Map<string, LogTask>()

export function buildLogTask(ref: TaskRef, family?: LogFamily): LogTask {
  const s = seedBlock(ref.seed)?.s ?? ref.seed
  const id = `${ref.level}:${s}:${family ?? ''}`
  const known = BUILT.get(id)
  if (known) return known
  const task = buildLogTaskFrom(ref.level, s, family)
  BUILT.set(id, task)
  if (BUILT.size > 60) BUILT.delete(BUILT.keys().next().value!)
  return task
}

export const nextLogSeed = (): number => blockSeed(LOG_BLOCK, randomSeed())
export const logTaskForm = (ref: TaskRef): string => `log:${formOfLatex(buildLogTask(ref).latex)}`
export const logExampleLatex = (ref: TaskRef): string => buildLogTask(ref).latex

// --- Texte ---

const HINTS: Readonly<Record<LogStepKind, string>> = {
  zerlegen: 'Aus mal wird plus, aus geteilt wird minus: $\\log(u \\cdot v) = \\log u + \\log v$, $\\log\\frac{u}{v} = \\log u - \\log v$. Jeder Faktor im Nenner bekommt ein Minus.',
  vorziehen: 'Eine Hochzahl kommt als Faktor vor den Logarithmus: $\\log u^{k} = k \\cdot \\log u$. Eine Wurzel ist eine Bruch-Hochzahl: $\\log\\sqrt[n]{u^{m}} = \\frac{m}{n}\\log u$.',
  zahlen: 'Schreibe die Zahl als Potenz der Basis, dann ist der Logarithmus ihre Hochzahl: $\\log_{b} b^{k} = k$. Zahlen kleiner als $1$ haben eine negative Hochzahl, Wurzeln eine Bruch-Hochzahl.',
  ausmultiplizieren: 'Der Faktor vor der Klammer gilt für jeden Summanden, auch für die Zahlen: $c\\,(a + b) = c\\,a + c\\,b$.',
  sammeln: 'Gleiche Logarithmen fasst du wie gleichartige Terme zusammen: $a \\log u + b \\log u = (a + b)\\log u$. Die Zahlen rechnest du zusammen.',
  alslog: 'Jede Zahl lässt sich als Logarithmus schreiben: $k = \\log_{b} b^{k}$. Bei $\\lg$ ist die Basis $10$, bei $\\ln$ ist sie $e$.',
  hineinziehen: 'Ein Faktor vor dem Logarithmus wird zur Hochzahl: $k \\cdot \\log u = \\log u^{k}$, ein Bruch zur Wurzel: $\\frac{m}{n}\\log u = \\log\\sqrt[n]{u^{m}}$.',
  zusammenfassen: 'Plus wird zu mal, minus zu geteilt: $\\log u + \\log v - \\log w = \\log\\frac{u \\cdot v}{w}$. Was abgezogen wird, kommt in den Nenner.',
  aufteilen: 'Eine Summe in der Hochzahl wird zum Produkt, eine Differenz zum Bruch: $b^{m + k} = b^{m} \\cdot b^{k}$, $b^{m - k} = \\frac{b^{m}}{b^{k}}$.',
  umkehr: 'Potenz und Logarithmus zur selben Basis heben sich auf: $b^{\\log_{b} u} = u$. Ein Faktor davor wird zur Hochzahl: $b^{k \\log_{b} u} = u^{k}$.',
  wechsel: 'Basiswechsel: $\\log_{a} u = \\frac{\\ln u}{\\ln a}$, allgemein $\\log_{a} u = \\frac{\\log_{b} u}{\\log_{b} a}$. Oben steht der Logarithmus der Zahl, unten der der alten Basis. Ist die alte Basis eine Potenz der neuen, $a = b^{k}$, so ist $\\log_{b} a = k$.',
  zahlzerlegen: 'Zerlege jede Zahl in Potenzen der Bausteine aus der Frage; eine $5$ ist $\\frac{10}{2}$, eine Kommazahl ein Bruch mit einer Zehnerpotenz im Nenner. Dann wird aus mal plus, aus geteilt minus, und die Hochzahlen kommen als Faktor davor. Der Logarithmus der Basis selbst ist $1$.',
  kuerzen: 'Gleiche Logarithmen im Zähler und im Nenner kürzen sich weg wie gleiche Faktoren. Die Zahlen davor bleiben auf ihrer Seite des Bruchstrichs und werden malgenommen.',
  schaetzen: 'Suche die Zehnerpotenzen links und rechts der Zahl: Aus $10^{k} < x < 10^{k + 1}$ folgt $k < \\lg x < k + 1$. Für Zahlen zwischen $0$ und $1$ ist $k$ negativ.',
  einsetzen: 'Setze für jeden Logarithmus den gegebenen Wert ein, nimm ihn mit der Zahl davor mal und rechne die Zahlen mit ihrem Vorzeichen dazu.',
}

const WHY: Readonly<Record<LogStepKind, string>> = {
  zerlegen: 'Der Logarithmus eines Produkts ist die Summe der Logarithmen der Faktoren, der eines Bruchs der Logarithmus des Zählers minus dem des Nenners: $\\log(u \\cdot v) = \\log u + \\log v$, $\\log\\frac{u}{v} = \\log u - \\log v$. Der Grund: Beim Malnehmen von Potenzen addieren sich die Hochzahlen.',
  vorziehen: 'Hochzahlen kommen als Faktor vor den Logarithmus, $\\log u^{k} = k \\cdot \\log u$, und eine Wurzel ist eine Potenz mit Bruch-Hochzahl, $\\sqrt[n]{u^{m}} = u^{\\frac{m}{n}}$.',
  zahlen: 'Der Logarithmus einer Zahl ist die Hochzahl, mit der man die Basis potenzieren muss, um die Zahl zu erhalten: $\\log_{b} b^{k} = k$.',
  ausmultiplizieren: 'Der Faktor vor der Klammer wird mit jedem Summanden in der Klammer malgenommen, auch mit den Zahlen.',
  sammeln: 'Gleiche Logarithmen werden wie gleichartige Terme zusammengefasst, Zahlen zu einer Zahl.',
  alslog: 'Eine Zahl $k$ ist der Logarithmus der Potenz $b^{k}$ der Basis: $k = \\log_{b} b^{k}$. So stehen nur noch Logarithmen da.',
  hineinziehen: 'Ein Faktor vor dem Logarithmus wird zur Hochzahl im Logarithmus, $k \\cdot \\log u = \\log u^{k}$; ein Bruch als Hochzahl ist eine Wurzel.',
  zusammenfassen: 'Logarithmen derselben Basis mit Plus werden zum Logarithmus des Produkts, abgezogene kommen in den Nenner: $\\log u + \\log v - \\log w = \\log\\frac{u \\cdot v}{w}$.',
  aufteilen: 'Eine Summe in der Hochzahl wird zu einem Produkt von Potenzen, eine Differenz zu einem Bruch: $b^{m + k} = b^{m} \\cdot b^{k}$, $b^{m - k} = \\frac{b^{m}}{b^{k}}$.',
  umkehr: 'Potenz und Logarithmus zur selben Basis heben sich auf, $b^{\\log_{b} u} = u$; ein Faktor vor dem Logarithmus wird zur Hochzahl, $b^{k \\log_{b} u} = \\left(b^{\\log_{b} u}\\right)^{k} = u^{k}$.',
  wechsel: 'Aus $u = a^{\\log_{a} u}$ folgt mit dem Logarithmus zur Basis $b$ auf beiden Seiten $\\log_{b} u = \\log_{a} u \\cdot \\log_{b} a$, also $\\log_{a} u = \\frac{\\log_{b} u}{\\log_{b} a}$. Bei $a = b^{k}$ ist $\\log_{b} a = k$, also $\\log_{b^{k}} u = \\frac{1}{k}\\log_{b} u$.',
  zahlzerlegen: 'Mit den Gesetzen wird der Logarithmus einer Zahl zu einer Summe aus Logarithmen ihrer Bausteine: aus mal wird plus, aus geteilt minus, Hochzahlen und Wurzeln kommen als Faktor davor. $\\lg 10 = 1$ und $\\ln e = 1$ werden zu Zahlen.',
  kuerzen: 'Ein Logarithmus wie $\\ln 3$ ist eine feste Zahl ungleich $0$. Steht er im Zähler und im Nenner, kürzt er sich weg; übrig bleiben die Zahlen davor.',
  schaetzen: 'Der Logarithmus wächst mit der Zahl. Liegt die Zahl zwischen zwei benachbarten Zehnerpotenzen, liegt ihr Logarithmus zwischen deren Hochzahlen.',
  einsetzen: 'Mit den gegebenen Näherungswerten wird aus der Zerlegung eine Zahl. Weil die Werte gerundet sind, ist auch das Ergebnis nur auf etwa drei Stellen nach dem Komma genau.',
}

function explanationOf(step: LStep): Explanation {
  if (step.interval) {
    const line = `$${step.interval.because}$, also $${step.correct}$`
    return { detailed: `${WHY[step.kind]} Hier ist ${line}.`, short: `${line}.` }
  }
  const line = `$${step.before} ${step.kind === 'einsetzen' ? '\\approx' : '='} ${step.correct}$`
  return { detailed: `${WHY[step.kind]} So wird ${line}.`, short: line }
}

// Lernkarte je Schritt (explain/logCards.ts)
export const LOG_STEP_CARDS: Readonly<Record<LogStepKind, string>> = {
  zahlen: 'log-zahl',
  alslog: 'log-zahl',
  zerlegen: 'log-produkt',
  zusammenfassen: 'log-produkt',
  vorziehen: 'log-potenz',
  hineinziehen: 'log-potenz',
  ausmultiplizieren: 'log-klammer',
  sammeln: 'log-klammer',
  aufteilen: 'log-umkehr',
  umkehr: 'log-umkehr',
  // seit 5c-3b
  wechsel: 'log-basis',
  kuerzen: 'log-basis',
  zahlzerlegen: 'log-schaetzen',
  schaetzen: 'log-schaetzen',
  einsetzen: 'log-schaetzen',
}

// Zeilen für „Bisher“: beim einzeln Ausrechnen der Logarithmus mit seinem Wert, sonst der ganze Term
// beim Abschätzen die Ungleichung, beim Einsetzen mit ≈; nach der Ungleichung wieder mit der Aufgabe vorn (sonst läse man -1 = …)
function establishedOf(step: LStep, afterInterval: boolean): string[] {
  if (step.interval) return [step.correct]
  if (step.part || afterInterval) return [`${step.before} = ${step.correct}`]
  return [`${step.kind === 'einsetzen' ? '\\approx' : '='} ${step.correct}`]
}

function guidedStep(step: LStep, index: number, rng: Rng, focus?: string, afterInterval = false): GuidedStep {
  const ordered = rng.shuffle(step.wrongs)
  const first = focus ? ordered.filter((w) => w.rule === focus) : []
  const wrongs = [...first, ...ordered.filter((w) => !first.includes(w))].slice(0, 3)
  // beim Abschätzen sind die Antworten Ungleichungen ohne eigenen Term
  const exprOf = (t: LStep['whole']) => (step.interval ? {} : { expr: tExpr(t) })
  const choices: Choice[] = [
    { id: 'richtig', content: `$${step.correct}$`, correct: true, ...exprOf(step.whole) },
    ...wrongs.map((w, i) => ({ id: `falsch-${i + 1}`, content: `$${w.latex}$`, correct: false, ...exprOf(w.whole), errorRuleId: w.rule, whyWrong: logErrorRule(w.rule).why })),
  ]
  return {
    id: `${index + 1}-${step.id}`,
    title: step.title,
    // die Formel in eine eigene Zeile: dort wird sie am Handy kleiner gesetzt statt mitten im Term umgebrochen
    question: step.question.replace(/: \$/, ':\n$'),
    choices: rng.shuffle(choices),
    hint: HINTS[step.kind],
    explanation: explanationOf(step),
    established: establishedOf(step, afterInterval),
    cards: [LOG_STEP_CARDS[step.kind]],
  }
}

export function logInstruction(task: LogTask): string {
  switch (task.target) {
    case 'zahl':
      return 'Berechne ohne Taschenrechner'
    case 'naeherung':
      return 'Berechne näherungsweise ohne Taschenrechner'
    case 'summe':
      return task.family === 'vereinfachen' ? 'Vereinfache' : 'Schreibe als Summe von Logarithmen'
    case 'einlog':
      return isChangeFamily(task.family) ? `Schreibe als einen Logarithmus zur Basis $${task.base}$` : 'Schreibe als einen Logarithmus'
    case 'potenz':
      return 'Vereinfache'
  }
}

export function logNote(task: LogTask): string {
  switch (task.target) {
    case 'zahl':
      return 'Schreibe das Ergebnis als ganze Zahl oder als gekürzten Bruch.'
    case 'naeherung':
      return `Gegeben: ${knownLine(task.base ?? 10)}. Schreibe das Ergebnis als Kommazahl mit drei Stellen nach dem Komma.`
    case 'summe':
      return task.family === 'vereinfachen'
        ? 'Alle Buchstaben stehen für positive Zahlen. Schreibe das Ergebnis als Summe von Logarithmen einzelner Buchstaben, jeden nur einmal.'
        : 'Alle Buchstaben stehen für positive Zahlen. Logarithmen von Zahlen rechnest du aus; am Ende steht jeder Buchstabe in einem eigenen Logarithmus.'
    case 'einlog':
      return isChangeFamily(task.family)
        ? `Alle Buchstaben stehen für positive Zahlen. Wechsle zuerst zur Basis $${task.base}$; am Ende steht ein einziger Logarithmus ohne Faktor davor.`
        : 'Alle Buchstaben stehen für positive Zahlen. Am Ende steht ein einziger Logarithmus ohne Faktor davor.'
    case 'potenz':
      return 'Alle Buchstaben stehen für positive Zahlen. Schreibe das Ergebnis ohne Logarithmus und ohne negative Hochzahlen.'
  }
}

const RULE_HINT_PARTS: Readonly<Record<LogStepKind, string>> = {
  vorziehen: 'ziehe Hochzahlen und Wurzeln als Faktor vor den Logarithmus',
  zerlegen: 'zerlege Produkte und Brüche im Logarithmus in Summen',
  zahlen: 'rechne die Logarithmen der Zahlen aus',
  ausmultiplizieren: 'löse die Klammer auf',
  sammeln: 'fasse gleiche Logarithmen zusammen',
  alslog: 'schreibe die Zahl als Logarithmus',
  hineinziehen: 'schreibe die Faktoren vor den Logarithmen als Hochzahl',
  zusammenfassen: 'fasse zu einem Logarithmus zusammen',
  aufteilen: 'teile die Potenz in ein Produkt bzw. einen Bruch auf',
  umkehr: 'löse Potenz und Logarithmus mit $b^{k \\log_{b} u} = u^{k}$ auf',
  wechsel: 'wechsle die Basis mit $\\log_{a} u = \\frac{\\log_{b} u}{\\log_{b} a}$',
  zahlzerlegen: 'schreibe die Zahlen als Potenzen und zerlege',
  kuerzen: 'kürze gleiche Logarithmen',
  schaetzen: 'grenze mit Zehnerpotenzen ab',
  einsetzen: 'setze die gegebenen Werte ein',
}

function ruleHintOf(task: LogTask): Explanation {
  const kinds = [...new Set(task.solution.steps.map((s) => s.kind))]
  const text = kinds
    .map((k) => RULE_HINT_PARTS[k])
    .join(', dann ')
    .replace(/^./, (c) => c.toUpperCase())
  return { detailed: `${text}.`, short: `${text}.` }
}

// Einzeln ausrechnen: Zeile mit den Werten an Stelle der Logarithmen, z. B. 5 - (-2) + \frac{1}{2}
function valuesLine(task: LogTask): string | null {
  if (task.family !== 'werte' || !isL(task.root)) return null
  const values = task.solution.steps.map((s) => s.correct)
  const terms = termsOf(task.root)
  if (values.length !== terms.length) return null
  return terms
    .map((t, i) => {
      const c: Rational = t.c
      const sign = ratSign(c) < 0 ? (i === 0 ? '-' : ' - ') : i === 0 ? '' : ' + '
      const coef = isOne(ratAbs(c)) ? '' : `${ratLatex(ratAbs(c))} \\cdot `
      const v = values[i]
      return `${sign}${coef}${v.startsWith('-') ? `\\left(${v}\\right)` : v}`
    })
    .join('')
}

// family: nur für Lernkarten (Beispiel einer bestimmten Familie)
export function planLogTask(ref: TaskRef, focus?: string, family?: LogFamily): GuidedTask {
  const task = buildLogTask(ref, family)
  const s = seedBlock(ref.seed)?.s ?? ref.seed
  const steps = task.solution.steps.map((step, i) => guidedStep(step, i, createRng(`logarithmengesetze-geführt:${ref.level}:${s}:${i}`), focus, i > 0 && task.solution.steps[i - 1].interval !== undefined))
  const resultLatex = tLatex(task.solution.result)
  const line = valuesLine(task)
  // Abschätzen: genaue Zerlegung, dann der Näherungswert
  const split = task.target === 'naeherung' ? task.solution.steps.find((st) => st.kind === 'zahlzerlegen') : undefined
  // Bild „Hochzahlen-Leiter“ (5c-3c): nur Stufe 1 (Logarithmen von Zahlen, zusammenfassen, Potenz mit Logarithmen in der Hochzahl)
  const ladder = ref.level === 1 ? ladderFigure(task) : null
  return {
    ref,
    instruction: logInstruction(task),
    note: logNote(task),
    expr: tExpr(task.root),
    functionLatex: task.latex,
    answerLabel: task.latex,
    steps,
    ruleHint: ruleHintOf(task),
    result: tExpr(task.solution.result),
    resultLatex: split ? `${task.latex} = ${split.correct} \\approx ${resultLatex}` : line ? `${task.latex} = ${line} = ${resultLatex}` : `${task.latex} = ${resultLatex}`,
    cards: [...new Set(steps.flatMap((st) => st.cards))],
    ...(ladder ? { resultLadder: ladder } : {}),
  }
}

export function prepareLogFree(ref: TaskRef): FreeTask {
  const task = buildLogTask(ref)
  return {
    answerLabel: '=',
    inputLabel: 'Dein Ergebnis',
    keyboard: {
      kind: 'fraction',
      letters: task.letters,
      blocks: false,
      root: task.target !== 'zahl' && task.target !== 'naeherung',
      nthRoot: task.target !== 'zahl' && task.target !== 'naeherung',
      logs: task.target === 'summe' || task.target === 'einlog' ? 'log' : task.target === 'potenz' ? 'exp' : undefined,
      // Abschätzen: Kommazahl eintippen (5c-3b)
      ...(task.target === 'naeherung' ? { comma: true } : {}),
    },
    check: (latex) => checkLogAnswer(task, latex),
  }
}

// Gezieltes Üben: eine Aufgabe, in der der Fehler im geführten Modus als Antwort vorkommt
export function findLogTaskWithError(errorId: string, levels: readonly Level[], rng: Rng): TaskRef | null {
  for (let round = 0; round < 20; round++) {
    for (const level of levels) {
      for (let i = 0; i < 10; i++) {
        const ref = { level, seed: blockSeed(LOG_BLOCK, rng.int(1, 999_999)) }
        if (planLogTask(ref, errorId).steps.some((st) => st.choices.some((c) => c.errorRuleId === errorId))) return ref
      }
    }
  }
  return null
}
