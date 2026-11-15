import { checkLimitAnswer, expectedNumber } from '../analysis/limitEngine.ts'
import { type LimitKind, type LimitTask, buildLimitTask } from '../analysis/limitTasks.ts'
import type { ExamEntries, ExamItem, ExamPart, ExamTask } from '../exam/types.ts'
import { evaluate } from '../expr/evaluate.ts'
import type { GuidedStep } from '../guided/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { type Rng, createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { hasChoices, stepItem } from './items.ts'

// Klausuraufgabe „Grenzwert mit L'Hospital" (M13 Schritt 3c; in 15 der 16 Altklausuren, 3 bis 7 Punkte). Wie in den
// Altklausuren meist 0/0 bei x → 0 mit Winkelfunktionen, ln oder e, zwei- oder dreimal L'Hospital; dazu an einer Stelle
// ungleich 0 (auch mit sin(πx), tan(πx)), ∞ − ∞ (auf einen Nenner) und 0 · ∞ (als Bruch); in etwa jeder vierten Aufgabe
// zwei Grenzwerte in a) und b). Nie die Potenzformen 1^∞, 0^0, ∞^0 (in keiner echten Klausur) und keine Pole.
// Die Fragen sind die Schritte der Tätigkeit „Grenzwerte“ (analysis/limitTasks.ts), je 1 Punkt: Art bestimmen, umformen
// (als Bruch, auf einen Nenner), jedes Ableiten, Grenzwert (Ergebnis des Teils, eintippen mit der Tastatur der Grenzwerte).
// Das erneute Einsetzen nach einem Ableiten ist keine eigene Frage (die nächste Frage verriete die Antwort): Die Frage zum
// nächsten Ableiten nennt die Form, ihr Lösungsweg beginnt mit der Begründung.

export const LIMIT_EXAM_TASK = 7

type Pick = { readonly kind: LimitKind; readonly level: Level }
// Art mit ihrer Stufe in der Tätigkeit; times: Gewicht (so oft in der Liste)
const picks = (kind: LimitKind, level: Level, times = 1): Pick[] => Array.from({ length: times }, () => ({ kind, level }))

// ein Grenzwert: meist 0/0 bei x → 0 mit zwei- oder dreimal L'Hospital
export const SINGLE: readonly Pick[] = [
  ...picks('hosp2', 3, 6),
  ...picks('hospMix', 4, 2),
  ...picks('hosp3', 5, 2),
  ...picks('hosp1', 1),
  ...picks('hospAt', 2, 2),
  ...picks('diffRecip', 4, 3),
  ...picks('prodLog', 3),
  ...picks('prodInf', 4, 2),
  ...picks('prodExp', 4),
]
// zwei Grenzwerte: a) einmal L'Hospital (3 Punkte), b) höchstens 4 Punkte, zusammen 6 oder 7 (prodExp auf Stufe 1: einmal
// ableiten)
export const FIRST: readonly Pick[] = [...picks('hosp1', 1), ...picks('hospAt', 2)]
export const SECOND: readonly Pick[] = [...picks('hosp1', 1), ...picks('hospAt', 2), ...picks('hosp2', 3, 2), ...picks('prodInf', 4), ...picks('prodLog', 3), ...picks('prodExp', 1)]
const TWO_SHARE = 0.25
const MAX_POINTS = 7

// erneutes Einsetzen bzw. Prüfen nach einem Ableiten: keine eigene Frage
const RECHECK = /^(einsetzen|art)-\d+$/
const DERIVE = /^ableiten-(\d+)$/

const correctOf = (step: GuidedStep) => step.choices.find((c) => c.correct)!.content.trim()
const isFormula = (content: string) => /^\$[^$]+\$$/.test(content)

// Grenzwert eintippen (Zahl, Bruch, π …) mit der Tastatur der Grenzwerte; geprüft wie im freien Modus der Tätigkeit
function limitEntries(task: LimitTask): ExamEntries {
  const latexOf = (input: readonly (readonly string[])[]) => (input[0]?.[0] ?? '').trim()
  return {
    groups: [{ shape: 'number', label: `${task.lim} \\ldots =`, count: 1 }],
    keyboard: { kind: 'limit' },
    check: (input) => checkLimitAnswer(task, latexOf(input)),
    // genau der Grenzwert, nur nicht fertig ausgerechnet (z. B. ungekürzt): halbe Punkte
    exact: (input) => {
      const latex = latexOf(input)
      const want = expectedNumber(task)
      const parsed = parseLatex(latex)
      if (want === null || !parsed.ok || /x/.test(latex.replace(/\\[a-z]+/g, ''))) return false
      const got = evaluate(parsed.expr, {})
      return Number.isFinite(got) && Math.abs(got - want) <= 1e-9 * Math.max(1, Math.abs(want))
    },
  }
}

// Fragen eines Grenzwerts (Ids mit dem Teil davor, z. B. „a-ableiten-2“)
function limitItems(task: LimitTask, part: string): ExamItem[] {
  const items: ExamItem[] = []
  // Form, die nach dem letzten Ableiten wieder dastand (aus dem ausgelassenen Schritt), und seine Begründung
  let again: { form: string; why: string } | null = null
  for (const step of task.steps) {
    if (RECHECK.test(step.id)) {
      again = { form: /\$([^$]+)\$/.exec(correctOf(step))?.[1] ?? '\\frac{0}{0}', why: step.explanation.short }
      continue
    }
    const id = `${part}-${step.id}`
    const k = Number(DERIVE.exec(step.id)?.[1] ?? 0)
    if (k >= 2 && again) {
      const asked: GuidedStep = {
        ...step,
        question: `Es steht wieder $${again.form}$ da. Leite Zähler und Nenner noch einmal getrennt ab. Was steht dann unter dem Limes?`,
        explanation: { detailed: `${again.why} ${step.explanation.detailed}`, short: step.explanation.short },
      }
      items.push(stepItem(asked, { id, title: step.title, points: 1, paperFirst: true, typed: false }))
      again = null
      continue
    }
    if (step.id !== 'wert') {
      items.push(stepItem(step, { id, title: step.title, points: 1, paperFirst: true, typed: false }))
      continue
    }
    // Grenzwert: Ergebnis des Teils; die Frage nennt nie den Bruch nach dem letzten Ableiten (sie verriete die Antwort davor)
    const question = step.question.includes('\\lim') ? `Lass $x \\to \\infty$ gehen. Was ist der Grenzwert?` : step.question
    const base = stepItem(step, { id, title: step.title, points: 1, final: true, paperFirst: true, typed: false, question })
    // eintippen nur, wenn die Antwort eine Zahl ist (nicht „…, also gegen 0“ beim Vereinfachen)
    if (!isFormula(correctOf(step))) {
      items.push(base)
      continue
    }
    const entries = limitEntries(task)
    items.push({ ...base, build: (chosen, truth) => ({ ...base.build(chosen, truth), entries }) })
  }
  return items
}

function partOf(id: 'a' | 'b', task: LimitTask, prompt: string): ExamPart {
  const items = limitItems(task, id)
  return { id, prompt, points: items.reduce((s, it) => s + it.points, 0), items }
}

const limitOf = (rng: Rng, pick: Pick) => buildLimitTask({ level: pick.level, seed: rng.int(1, 999_999) }, pick.kind)

function tryBuild(rng: Rng, chosen: readonly Pick[]): ExamTask | null {
  if (chosen.length === 1) {
    const t = limitOf(rng, chosen[0])
    return {
      title: 'Grenzwert mit L’Hospital',
      intro: 'Berechne den Grenzwert:',
      givenLatex: t.functionLatex,
      note: 'Ohne Taschenrechner.',
      parts: [partOf('a', t, 'Rechne Schritt für Schritt und begründe jeden Schritt.')],
      form: `lim7|${t.form}`,
    }
  }
  const [ta, tb] = chosen.map((p) => limitOf(rng, p))
  const parts = [partOf('a', ta, `$${ta.functionLatex}$`), partOf('b', tb, `$${tb.functionLatex}$`)]
  if (parts.reduce((s, p) => s + p.points, 0) > MAX_POINTS) return null
  return {
    title: 'Grenzwerte mit L’Hospital',
    intro: 'Berechne die beiden Grenzwerte. Rechne Schritt für Schritt und begründe jeden Schritt.',
    givenLatex: '',
    note: 'Ohne Taschenrechner.',
    parts,
    form: `lim7|${ta.form}|${tb.form}`,
  }
}

// Arten einmal je Nummer, die Versuche ändern nur die Zahlen (sonst kämen Arten, die selten scheitern, öfter)
function chooseKinds(seed: number): Pick[] {
  const rng = createRng(`mathe-klausur-${LIMIT_EXAM_TASK}:${seed}:arten`)
  if (!rng.chance(TWO_SHARE)) return [rng.pick(SINGLE)]
  const a = rng.pick(FIRST)
  let b = rng.pick(SECOND)
  while (b.kind === a.kind) b = rng.pick(SECOND)
  return [a, b]
}

export function buildLimitExam(seed: number): ExamTask {
  const chosen = chooseKinds(seed)
  for (let attempt = 0; attempt < 300; attempt++) {
    const task = tryBuild(createRng(`mathe-klausur-${LIMIT_EXAM_TASK}:${seed}:${attempt}`), chosen)
    if (task && hasChoices(task)) return task
  }
  throw new Error(`Klausuraufgabe Grenzwert: keine Aufgabe zu ${seed}`)
}
