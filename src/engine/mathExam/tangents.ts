import { TANGENT_FAMILIES, type TangentFamily } from '../curve/tangentFns.ts'
import { pointLatex } from '../curve/tangentSteps.ts'
import { type TangentKind, type TangentTask, buildTangentTask } from '../curve/tangentTasks.ts'
import type { ExamEntries, ExamItem, ExamPart, ExamTask } from '../exam/types.ts'
import { evaluate } from '../expr/evaluate.ts'
import type { GuidedStep } from '../guided/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { createRng } from '../random/rng.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { type ListWrong, type NumberWrong, type TermWrong, listEntries, numberEntries, termEntries } from './curveEntries.ts'
import { hasChoices, stepItem } from './items.ts'

// Klausuraufgabe „Tangenten“ (M13 Schritt 7c; in 15 der 16 Altklausuren, 2 bis 9 Punkte). Die Aufgabe kommt aus der Frage
// „Tangenten“ der Tätigkeit „Funktion untersuchen“ (curve/tangentTasks.ts, Stufe 4 oder 5): meist waagrechte Tangenten mit
// „Extremum ja oder nein?“ (Falle Sattelpunkt, e^x mal Winkelfunktion mit unendlich vielen Stellen), dazu Tangente an einer Stelle,
// beides zusammen, Tangente durch einen Punkt außerhalb, parallele Tangenten, Funktionenschar und „Liegt Q auf der Tangente?“.
// Die Schritte werden zu Fragen mit Punkten, verteilt auf Teile wie in der Klausur; alles zuerst auf Papier. Eintippen: Ableitung,
// Stellen, Tangente und Parameter.

export const TANGENT_EXAM_TASK = 5

type Pick = { readonly kind: TangentKind; readonly level: Level }
const picks = (kind: TangentKind, level: Level, times = 1): Pick[] => Array.from({ length: times }, () => ({ kind, level }))

// Arten mit Stufe und Gewicht: waagrechte Tangenten am häufigsten (wie in den Altklausuren)
export const EXAM_TANGENT_KINDS: readonly Pick[] = [
  ...picks('waagrecht', 4, 5),
  ...picks('waagrecht', 5, 2),
  ...picks('beides', 5, 3),
  ...picks('durch', 4, 3),
  ...picks('durch', 5),
  ...picks('parallel', 4, 2),
  ...picks('parameter', 4, 2),
  ...picks('parameter', 5),
  ...picks('liegt', 4, 2),
  ...picks('stelle', 4, 2),
]

// Punkte je Schritt (Id der Tätigkeit)
export const POINTS: Readonly<Record<string, number>> = {
  ableitung: 1,
  ableitungen: 1.5,
  'ableitung-a': 1,
  stellen: 1.5,
  art: 1.5,
  tangenten: 1,
  punkt: 1,
  gleichung: 1,
  ansatz: 1.5,
  beruehrstellen: 1.5,
  'tangenten-p': 1.5,
  'stellen-par': 1.5,
  steigung: 1,
  'punkt-a': 1,
  parameter: 1.5,
  liegt: 1,
}

// Ergebnis eines Teils: richtig gibt die vollen Punkte des Teils (es folgt aus den Fragen davor)
const FINAL = new Set(['gleichung', 'stellen', 'beruehrstellen', 'stellen-par', 'parameter'])

// Fragen, die in der Klausur neutral gestellt werden (die der Tätigkeit nennten eine Stelle bzw. die Zahl der Tangenten)
const QUESTIONS: Readonly<Record<string, string>> = {
  art: 'Welche Art hat jede Stelle mit waagrechter Tangente: Hochpunkt, Tiefpunkt oder kein Extremum?',
  'tangenten-p': 'Gib die Gleichung jeder Tangente durch $P$ an.',
  tangenten: 'Wie lauten die Gleichungen der waagrechten Tangenten?',
}

// Ableitungen und Tangenten: Stellen ohne Pole (ganze Zahlen) und mit gut vergleichbaren Werten auch bei e^(±2x)
const TERM_SAMPLES = [-2.7, -1.3, 0.6, 1.9, 3.3]
const TERM_KEYBOARD = { kind: 'derivative', constants: true } as const
const SEMICOLON = 'Mehrere Stellen trennst du mit Semikolon, z. B. $1; -2$.'

const why = (c: GuidedStep['choices'][number]) => (c.whyWrong ? { why: c.whyWrong } : {})
const withEntries = (item: ExamItem, entries: ExamEntries | null): ExamItem =>
  entries ? { ...item, build: (chosen, truth) => ({ ...item.build(chosen, truth), entries }) } : item

// rechte Seite einer Antwort „$t(x) = …$“ als Funktion von x; null, wenn sie nicht lesbar ist oder keine Zahl gibt
function termOf(content: string, lhs: RegExp): ((x: number) => number) | null {
  const m = /^\$([^$]*)\$$/.exec(content.trim())
  if (!m || !lhs.test(m[1])) return null
  const parsed = parseLatex(m[1].replace(lhs, '').trim())
  if (!parsed.ok) return null
  const f = (x: number) => evaluate(parsed.expr, { x })
  return TERM_SAMPLES.every((x) => Number.isFinite(f(x))) ? f : null
}

// Ableitung f'(x) oder Tangente t(x) eintippen; null, wenn die richtige Antwort nicht lesbar ist
function termItemEntries(step: GuidedStep, label: string, name: string, lhs: RegExp): ExamEntries | null {
  const right = step.choices.find((c) => c.correct)!
  const target = termOf(right.content, lhs)
  if (!target) return null
  const wrongs: TermWrong[] = step.choices.flatMap((c) => {
    const at = c.correct || !c.errorRuleId ? null : termOf(c.content, lhs)
    return at ? [{ at, rule: c.errorRuleId!, ...why(c) }] : []
  })
  return termEntries(label, name, target, wrongs, { keyboard: TERM_KEYBOARD, samples: TERM_SAMPLES })
}

// Zahlen nach „x = “ bzw. „u = “ in einer Antwort; null, wenn eine nicht lesbar ist oder keine dasteht
function valuesAfter(content: string, name: string): number[] | null {
  const found = [...content.matchAll(new RegExp(`\\$${name} = ([^$]+)\\$`, 'g'))].map((m) => {
    const parsed = parseLatex(m[1])
    return parsed.ok ? evaluate(parsed.expr, {}) : Number.NaN
  })
  return found.length > 0 && found.every(Number.isFinite) ? found : null
}

// Stellen eintippen (waagrechte Tangenten, Berührstellen, parallele Tangenten); nicht bei unendlich vielen Stellen
function listItemEntries(step: GuidedStep, variable: 'x' | 'u', name: string): ExamEntries | null {
  const right = step.choices.find((c) => c.correct)!
  const target = valuesAfter(right.content, variable)
  if (!target || /n \\in/.test(right.content)) return null
  const wrongs: ListWrong[] = step.choices.flatMap((c) => {
    const values = c.correct || !c.errorRuleId ? null : valuesAfter(c.content, variable)
    return values ? [{ values, rule: c.errorRuleId!, ...why(c) }] : []
  })
  return listEntries({ label: `${variable} =`, name, hint: SEMICOLON, target, multi: false, wrongs })
}

// Parameter a eintippen (eine Zahl)
function numberItemEntries(step: GuidedStep): ExamEntries | null {
  const valueOf = (content: string) => valuesAfter(content, 'a')?.[0] ?? null
  const target = valueOf(step.choices.find((c) => c.correct)!.content)
  if (target === null) return null
  const wrongs: NumberWrong[] = step.choices.flatMap((c) => {
    const v = c.correct || !c.errorRuleId ? null : valueOf(c.content)
    return v === null ? [] : [{ value: v, rule: c.errorRuleId!, ...why(c) }]
  })
  return numberEntries('a =', target, wrongs, 'Parameter')
}

const ENTRIES: Readonly<Record<string, (step: GuidedStep) => ExamEntries | null>> = {
  ableitung: (s) => termItemEntries(s, "f'(x) =", 'Deine Ableitung', /^f'\(x\) =/),
  gleichung: (s) => termItemEntries(s, 't(x) =', 'Deine Tangente', /^t\(x\) =/),
  stellen: (s) => listItemEntries(s, 'x', 'Stellen mit waagrechter Tangente'),
  'stellen-par': (s) => listItemEntries(s, 'x', 'Stellen mit parallelen Tangenten'),
  beruehrstellen: (s) => listItemEntries(s, 'u', 'Berührstellen'),
  parameter: numberItemEntries,
}

function itemOf(step: GuidedStep, part: string): ExamItem {
  const points = POINTS[step.id]
  if (points === undefined) throw new Error(`Klausuraufgabe Tangenten: keine Punkte für ${step.id}`)
  const question = QUESTIONS[step.id]
  const item = stepItem(step, {
    id: `${part}-${step.id}`,
    title: step.title,
    points,
    paperFirst: true,
    typed: false,
    final: FINAL.has(step.id),
    ...(question ? { question } : {}),
  })
  return withEntries(item, ENTRIES[step.id]?.(step) ?? null)
}

const LETTERS = 'abcdef'

// Teile: je Gruppe von Schritten ein Auftrag
function partsOf(t: TangentTask, groups: readonly (readonly [readonly string[], string])[]): ExamPart[] {
  const byId = new Map(t.steps.map((s) => [s.id, s]))
  const used = new Set<string>()
  const parts: ExamPart[] = []
  for (const [ids, prompt] of groups) {
    const steps = ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []))
    if (steps.length === 0) continue
    for (const s of steps) used.add(s.id)
    const id = LETTERS[parts.length]
    const items = steps.map((s) => itemOf(s, id))
    parts.push({ id, prompt, points: items.reduce((sum, it) => sum + it.points, 0), items })
  }
  const missing = t.steps.filter((s) => !used.has(s.id))
  if (missing.length > 0) throw new Error(`Klausuraufgabe Tangenten: Schritte ohne Teil (${missing.map((s) => s.id).join(', ')})`)
  return parts
}

const STELLEN = 'Bestimme alle Stellen, an denen der Graph von $f$ eine waagrechte Tangente hat.'
const ART = 'Entscheide für jede dieser Stellen, ob dort ein Hochpunkt, ein Tiefpunkt oder kein Extremum liegt, und begründe.'
const ART_PERIODIC = 'Liegt an diesen Stellen ein Hoch- oder Tiefpunkt? Begründe.'
const HORIZONTAL = 'Gib die Gleichungen der waagrechten Tangenten an.'
const atPoint = (x0: number | null) => `Bestimme die Gleichung der Tangente an den Graphen von $f$ an der Stelle $x_0 = ${x0}$.`

function examOf(t: TangentTask): ExamTask {
  const periodic = t.fn.periodic !== undefined
  const point = t.point ? pointLatex(t.point.name, t.point.x, t.point.y) : ''
  const common = { title: 'Tangenten', note: 'Ohne Taschenrechner.', resultGraph: t.resultGraph, ...(t.resultTouch ? { resultTouch: t.resultTouch } : {}), form: `tan5|${t.kind}|${t.form}` }
  const fGiven = { intro: 'Gegeben ist die Funktion', givenLatex: t.functionLatex }
  const horizontal: [readonly string[], string][] = [
    [['ableitung', 'stellen'], STELLEN],
    [['art'], periodic ? ART_PERIODIC : ART],
    [['tangenten'], HORIZONTAL],
  ]
  switch (t.kind) {
    case 'stelle':
      return { ...common, ...fGiven, parts: partsOf(t, [[['ableitung', 'punkt', 'gleichung'], atPoint(t.x0)]]) }
    case 'waagrecht':
      return { ...common, ...fGiven, parts: partsOf(t, horizontal) }
    case 'beides':
      return { ...common, ...fGiven, parts: partsOf(t, [...horizontal, [['punkt', 'gleichung'], atPoint(t.x0)]]) }
    case 'liegt':
      return {
        ...common,
        ...fGiven,
        parts: partsOf(t, [
          [['ableitung', 'punkt', 'gleichung'], atPoint(t.x0)],
          [['liegt'], `Prüfe, ob der Punkt $${point}$ auf dieser Tangente liegt.`],
        ]),
      }
    case 'durch':
      return {
        ...common,
        ...fGiven,
        parts: partsOf(t, [
          [['ableitung', 'ansatz', 'beruehrstellen'], `Der Punkt $${point}$ liegt nicht auf dem Graphen von $f$. Bestimme alle Stellen, an denen eine Tangente durch $P$ den Graphen berührt.`],
          [['tangenten-p'], 'Gib die Gleichungen aller Tangenten an den Graphen von $f$ durch $P$ an.'],
        ]),
      }
    case 'parallel': {
      const line = /Geraden \$g\$/.test(t.instruction)
      return {
        ...common,
        intro: line ? 'Gegeben sind die Funktion $f$ und die Gerade $g$:' : 'Gegeben sind die Funktionen',
        givenLatex: t.functionLatex,
        parts: partsOf(t, [
          [
            ['ableitungen', 'stellen-par'],
            line
              ? 'Bestimme alle Stellen, an denen die Tangente an den Graphen von $f$ parallel zur Geraden $g$ ist.'
              : 'Bestimme alle Stellen, an denen die Graphen von $f$ und $g$ parallele Tangenten haben.',
          ],
          [['steigung'], 'Gib die Steigung der parallelen Tangenten an diesen Stellen an.'],
        ]),
      }
    }
    case 'parameter':
      return {
        ...common,
        intro: 'Gegeben ist für eine Zahl $a \\ne 0$ die Funktionenschar',
        givenLatex: t.functionLatex,
        parts: partsOf(t, [
          [['ableitung-a', 'punkt-a', 'parameter'], `Bestimme $a$ so, dass die Tangente an den Graphen von $f_a$ an der Stelle $x_0 = ${t.x0}$ durch den Punkt $${point}$ geht.`],
          [['gleichung'], 'Gib die Gleichung dieser Tangente an.'],
        ]),
      }
  }
}

// Art und Funktion einmal je Nummer (eigener Zufall), die Versuche ändern nur die Zahlen
export function examPick(seed: number): Pick & { readonly family: TangentFamily } {
  const rng = createRng(`mathe-klausur-${TANGENT_EXAM_TASK}:${seed}:art`)
  return { ...rng.pick(EXAM_TANGENT_KINDS), family: rng.pick(TANGENT_FAMILIES) }
}

const cache = new Map<number, ExamTask>()

export function buildTangentExam(seed: number): ExamTask {
  const hit = cache.get(seed)
  if (hit) return hit
  const { kind, level, family } = examPick(seed)
  for (let attempt = 0; attempt < 50; attempt++) {
    const t = buildTangentTask({ level, seed: createRng(`mathe-klausur-${TANGENT_EXAM_TASK}:${seed}:${attempt}`).int(1, 999_999) }, family, kind)
    // ohne passende Form nimmt die Tätigkeit die Tangente an einer Stelle; dann eine andere Nummer der Tätigkeit
    if (t.kind !== kind) continue
    const task = examOf(t)
    if (!hasChoices(task)) continue
    if (cache.size >= 100) cache.delete(cache.keys().next().value!)
    cache.set(seed, task)
    return task
  }
  throw new Error(`Klausuraufgabe Tangenten: keine Aufgabe zu ${seed}`)
}
