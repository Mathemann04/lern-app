import { type FunctionAnswerContext, checkAnswer, oddPowersAsRoots, prepareAnswerCheck, sameFunction } from '../check/answer.ts'
import { derivativeFreeVerdict, needsConstantKeys } from '../check/derivativeFree.ts'
import { type Derivation, derive } from '../derive/derive.ts'
import { ERROR_RULES } from '../derive/errorRules.ts'
import type { RuleId } from '../derive/rules.ts'
import type { ExamEntries, ExamItem, ExamPart, ExamTask } from '../exam/types.ts'
import { m } from '../explain/format.ts'
import { contains, subterms } from '../expr/compare.ts'
import { type Env, evaluate } from '../expr/evaluate.ts'
import { toLatex } from '../expr/print.ts'
import { type Expr, add, asRational } from '../expr/types.ts'
import { planForExpression, singleStep, splitFactors } from '../guided/plan.ts'
import type { GuidedStep } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { buildFromEntry } from '../tasks/derivativeKit.ts'
import { type DerivBlock, type DerivEntry, type DerivRecipe, type DerivTrap, derivEntries, trapsFor } from '../tasks/derivativeRecipes.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { hasChoices, stepItem } from './items.ts'

// Klausuraufgabe „Ableitungen“ (M13 Schritt 4b-1; in allen 16 Altklausuren, 5 bis 11 Punkte): „Bestimme die Ableitungen.
// Vereinfachen ist nicht verlangt.“ mit drei Funktionen in a), b), c), gebaut mit dem Baukasten der Tätigkeit „Ableiten“
// (tasks/derivativeKit.ts). Bausteine wie in der Klausur: Potenzen und Wurzeln, e hoch, ln, Winkelfunktionen (auch tan),
// Arkusfunktionen; Regeln Produkt, Quotient, Kette, bis dreifach ineinander (a) Stufe 3, b) und c) Stufe 4). In jeder Klausur
// steht eine Konstante als Falle da (ln 3, π², x^e …): Eine der drei Funktionen hat sie sicher, eine weitere manchmal eine
// beliebige Falle der Tätigkeit.
//
// Die Fragen sind die Schritte des geführten Modus (guided/plan.ts) im feinen Rechenweg (wie Stufe 3: bei der Kette äußere
// und innere Ableitung einzeln), ohne „Welche Regel?“ (das schreibt man in der Klausur nicht hin, und die Fragen danach
// nennen die Regel). Das Ergebnis f'(x) ist das Ergebnis des Teils (final). Bei einer Summe zählt jeder Summand für sich;
// reine Zahlen und lineare Summanden fragt die App nicht ab. Alles zuerst auf Papier; eintippen lässt sich jede Ableitung
// nach x mit der Tastatur des freien Modus (geprüft wie dort: jede gleichwertige Form zählt, typische Fehler werden erkannt).

export const DERIV_EXAM_TASK = 4

// Bausteine der Klausur (keine Hyperbelfunktionen, nicht logarithmisch oder implizit, keine zweite Ableitung)
export const EXAM_DERIV_BLOCKS: ReadonlySet<DerivBlock> = new Set<DerivBlock>(['potenzen', 'exp', 'log', 'winkel', 'arkus', 'produkt', 'quotient', 'kette'])

// a) etwas leichter (zwei Regeln ineinander), b) und c) wie in der Klausur (drei)
const LEVELS: readonly Level[] = [3, 4, 4]
// Fallen mit einer Konstanten (in jeder Klausur): als Summand, als Faktor, x^e
const CONSTANT_TRAPS: readonly DerivTrap[] = ['konstante', 'faktor', 'x-hoch-e']
const TRAP_WEIGHT: Readonly<Record<DerivTrap, number>> = { konstante: 3, faktor: 2, 'x-hoch-e': 2, quadrat: 1, tangens: 1 }
// Anteil der Aufgaben mit einer zweiten Falle in einer anderen Funktion
const SECOND_TRAP_SHARE = 0.35
const POINTS_RANGE: readonly [number, number] = [5, 11]

const examEntries = (level: Level) => derivEntries(level).filter((e) => e.combo.every((b) => EXAM_DERIV_BLOCKS.has(b)))
const ENTRIES: ReadonlyMap<Level, readonly DerivEntry[]> = new Map(([3, 4] as const).map((l) => [l, examEntries(l)]))
const RECIPES: ReadonlyMap<Level, readonly DerivRecipe[]> = new Map(([3, 4] as const).map((l) => [l, [...new Set(ENTRIES.get(l)!.map((e) => e.recipe))]]))

function weightedTrap(rng: Rng, kinds: readonly DerivTrap[]): DerivTrap | null {
  if (kinds.length === 0) return null
  const total = kinds.reduce((s, k) => s + TRAP_WEIGHT[k], 0)
  let r = rng.next() * total
  for (const k of kinds) {
    r -= TRAP_WEIGHT[k]
    if (r < 0) return k
  }
  return kinds[kinds.length - 1]
}

// --- Punkte je Schritt ---

const NESTING = new Set<RuleId>(['product', 'quotient', 'chain', 'logarithmic'])
// wie viele Regeln Produkt, Quotient, Kette ineinander stecken
function depthOf(d: Derivation): number {
  const below = Math.max(0, ...d.children.map(depthOf))
  return NESTING.has(d.rule) ? 1 + below : below
}

const isNumber = (e: Expr) => !contains(e, 'x') && asRational(e) !== null
// Konstante wie ln 3, π², e^π, arctan 2 (Falle): Ableitung 0
const isConstant = (e: Expr) => !contains(e, 'x') && asRational(e) === null
const isLinear = (e: Expr) => contains(e, 'x') && !contains(derive(e).result, 'x')

const isAssembly = (step: GuidedStep) => step.id.startsWith('einsetzen-')

// Kurzname einer Frage (eindeutig im Teil bzw. im Summanden)
function slugOf(step: GuidedStep): string {
  if (isAssembly(step)) return 'ergebnis'
  switch (step.id) {
    case 'ableitung-Ersten Faktor ableiten':
    case 'ableitung-Zähler ableiten':
      return 'u'
    case 'ableitung-Zweiten Faktor ableiten':
    case 'ableitung-Nenner ableiten':
      return 'v'
    case 'ableitung-Äußere Ableitung':
      return 'aussen'
    case 'ableitung-Innere Ableitung':
      return 'innen'
    case 'ableitung-Ableitung':
      return 'ableitung'
    default:
      return step.id.replace(/[^a-z0-9]+/gi, '-').toLowerCase()
  }
}

// Name vor dem Kästchen beim Eintippen (LaTeX); whole: Name der ganzen Ableitung, z. B. f'(x) oder (Summand)'
function labelOf(slug: string, whole: string): string {
  switch (slug) {
    case 'u':
    case 'innen':
      return "u' ="
    case 'v':
      return "v' ="
    default:
      return `${whole} =`
  }
}

// Stellen zum Prüfen einer eingetippten Ableitung: dicht abgesucht, nur wo die Ableitung aussagekräftige Werte hat. Bei Teilen
// wie e^{(5x − 1)^5} sind die Werte an den üblichen Stellen fast überall 0 oder unendlich; mit zu wenigen Stellen zählte nur die
// Form der Engine (Befund der unabhängigen Prüfung). Gleichmäßig verteilt höchstens CHECK_POINTS; zu wenige (eine Konstante wie
// ln 3 hat die Ableitung 0): die üblichen Stellen dazu
const CHECK_POINTS = 40
function checkPoints(subject: Expr, result: Expr, usual: readonly Env[]): Env[] {
  const found: Env[] = []
  for (let i = 0; i <= 2000; i++) {
    const x = -10 + i * 0.01 + 0.00137
    const v = evaluate(result, { x })
    if (Number.isFinite(evaluate(subject, { x })) && Number.isFinite(v) && Math.abs(v) > 1e-6 && Math.abs(v) < 1e12) found.push({ x })
  }
  if (found.length < 8) return [...usual, ...found]
  if (found.length <= CHECK_POINTS) return found
  return Array.from({ length: CHECK_POINTS }, (_, k) => found[Math.floor((k * (found.length - 1)) / (CHECK_POINTS - 1))])
}

// Ableitung eintippen: geprüft wie im freien Modus (gleichwertig? typischer Fehler?), erst beim ersten Prüfen vorbereitet.
// Passt die Eingabe zu einer falschen Antwort der Frage, zählt deren Fehler mit genau deren Erklärung (zwei Antworten können
// denselben Fehler an verschiedenen Stellen haben; ln 3 stehen gelassen ist im freien Modus „die Funktion selbst“, hier
// „Konstante bleibt stehen“)
function derivativeEntries(step: GuidedStep, label: string): ExamEntries {
  const subject = step.subject!
  const wrongs = step.choices.filter((c) => !c.correct && c.expr && c.errorRuleId && c.whyWrong)
  let context: FunctionAnswerContext | null = null
  return {
    groups: [{ shape: 'term', label, count: 1 }],
    keyboard: needsConstantKeys(subject) ? { kind: 'derivative', constants: true } : { kind: 'derivative' },
    check: (input) => {
      const latex = (input[0]?.[0] ?? '').trim()
      if (latex === '') return { kind: 'unreadable', title: 'Noch nichts eingetragen.', message: 'Tippe die Ableitung in das Kästchen.' }
      if (!context) {
        const base = prepareAnswerCheck(subject)
        context = { ...base, points: checkPoints(subject, base.derivation.result, base.points) }
      }
      const verdict = checkAnswer(context, latex)
      if (verdict.kind === 'correct' || verdict.kind === 'unreadable') return derivativeFreeVerdict(verdict)
      const typed = oddPowersAsRoots(verdict.answer)
      const hit = wrongs.find((c) => sameFunction(c.expr!, typed, context!.points, 3))
      const rule = hit && ERROR_RULES.find((r) => r.id === hit.errorRuleId)
      if (hit && rule) return { kind: 'wrong', title: 'Nicht ganz.', error: { id: rule.id, name: rule.name, why: hit.whyWrong! } }
      return derivativeFreeVerdict(verdict)
    },
  }
}

// Frage aus einem Schritt: alles zuerst auf Papier; eintippen nur Ableitungen nach x (die äußere Ableitung nach u wählt man
// aus)
function itemOf(step: GuidedStep, id: string, points: number, final: boolean, label: string): ExamItem {
  const base = stepItem(step, { id, title: step.title, points, final, paperFirst: true, typed: false })
  if (!step.subject || step.variable !== 'x') return base
  const entries = derivativeEntries(step, label)
  return { ...base, build: (chosen, truth) => ({ ...base.build(chosen, truth), entries }) }
}

// Der Rechenweg einer Funktion bzw. eines Summanden mit Regeln ineinander (Schritte wie im geführten Modus, fein wie in
// Stufe 3). summand: Bei einer Summe heißt die Ableitung (Summand)' statt f'(x) und ist nicht das Ergebnis des Teils.
function planItems(f: Expr, prefix: string, seed: number, summand: Expr | null): ExamItem[] {
  const whole = summand ? `\\left(${toLatex(summand)}\\right)'` : "f'(x)"
  const named = (text: string) => (summand ? text.replaceAll("f'(x)", whole) : text)
  const items: ExamItem[] = []
  // Satz, der u und v nennt, aus einer ausgelassenen Frage nach u' („Die Faktoren sind $u = x$ und $v = …$.“): Er kommt vor
  // die nächste Frage, sonst stünde u nirgends
  let intro: string | null = null
  for (const step of planForExpression(f, { level: 3, seed }).steps) {
    if (step.id === 'regel') continue
    const slug = slugOf(step)
    // ein Teil ohne zwei typische Fehler ist Handwerkszeug (u = x, u = e^x): nicht abgefragt; ohne genug Antworten beim
    // Ergebnis wird neu gebaut
    if (step.choices.length < 3 && !isAssembly(step)) {
      if (slug === 'u') intro = /^(.*?)\s*Was ist \$u'\$\?$/.exec(step.question)?.[1] ?? null
      continue
    }
    const question = intro === null ? step.question : slug === 'v' ? `${intro} Was ist $v'$?` : `${intro} ${step.question}`
    intro = null
    const asked: GuidedStep = { ...step, question: named(question), explanation: { detailed: named(step.explanation.detailed), short: named(step.explanation.short) } }
    // Ergebnis des Teils: die ganze Ableitung (eingesetzt in die Regel oder in einem Schritt), nicht bei einem Summanden
    const final = !summand && (isAssembly(step) || slug === 'ableitung')
    items.push(itemOf(asked, `${prefix}-${slug}`, 1, final, labelOf(slug, whole)))
  }
  return items
}

// Fragen zu einer Funktion (Ids mit dem Teil davor, z. B. „b-innen“, bei Summen mit der Nummer des Summanden: „c-1-u“, „c-2“).
// Eine Summe zählt Summand für Summand: mit Regeln ineinander der ganze Rechenweg, sonst eine Frage (eine Konstante oder ein
// linearer Summand mit einer Konstanten der Falle wie ln 3 · x einen halben Punkt); Zahlen und lineare Summanden ohne Falle wie
// 3x fragt die App nicht ab
function functionItems(expr: Expr, part: string, seed: number): ExamItem[] {
  if (expr.kind !== 'add') return planItems(expr, part, seed, null)
  return expr.terms.flatMap((s, k) => {
    const linear = isLinear(s)
    if (isNumber(s) || (linear && !subterms(s).some(isConstant))) return []
    const prefix = `${part}-${k + 1}`
    if (!isConstant(s) && !linear && depthOf(derive(s)) >= 2) return planItems(s, prefix, seed + k + 1, s)
    const step = singleStep(s, { level: 3, seed: seed + k + 1 }, `Leite den Summanden ${m(s)} ab.`)
    return [itemOf(step, prefix, isConstant(s) || linear ? 0.5 : 1, false, `\\left(${toLatex(s)}\\right)' =`)]
  })
}

// --- Funktionen wählen und bauen ---

type Planned = { readonly level: Level; readonly entry: DerivEntry; readonly trap: DerivTrap | null }

// Baupläne und Fallen einmal je Nummer (die Versuche ändern nur, was gebaut wird): drei verschiedene Baupläne, eine Konstante
// als Falle sicher, manchmal eine zweite Falle
function planFunctions(seed: number, attempt: number): Planned[] {
  const rng = createRng(`mathe-klausur-${DERIV_EXAM_TASK}:${seed}:plan:${attempt}`)
  const used = new Set<string>()
  const entries = LEVELS.map((level) => {
    const recipes = RECIPES.get(level)!.filter((r) => !used.has(r.id))
    const recipe = rng.pick(recipes)
    used.add(recipe.id)
    return { level, entry: rng.pick(ENTRIES.get(level)!.filter((e) => e.recipe === recipe)) }
  })
  const first = rng.int(0, LEVELS.length - 1)
  const second = rng.chance(SECOND_TRAP_SHARE) ? (first + rng.int(1, LEVELS.length - 1)) % LEVELS.length : -1
  return entries.map(({ level, entry }, i) => {
    const kinds = trapsFor(entry.combo)
    const trap = i === first ? weightedTrap(rng, kinds.filter((k) => CONSTANT_TRAPS.includes(k))) : i === second ? weightedTrap(rng, kinds) : null
    return { level, entry, trap }
  })
}

// reine Zahlen als Summand fallen weg (die Konstante einer Falle bleibt): f(x) = g(x) + 4 hätte dieselben Fragen wie g
function withoutNumbers(expr: Expr): Expr {
  if (expr.kind !== 'add') return expr
  const terms = expr.terms.filter((t) => !isNumber(t))
  return terms.length === expr.terms.length ? expr : terms.length === 1 ? terms[0] : add(...terms)
}

// Hauptregel ohne Faktoren davor (für die Abwechslung: nicht dreimal dieselbe)
const shapeOf = (expr: Expr) => splitFactors(derive(expr)).core.rule

// Logarithmen und Potenzen zu einer anderen Basis (log_2 x, 10^x) kommen in der Klausur nicht vor, dort nur ln und e hoch;
// π^x bleibt (Falle)
const otherBase = (expr: Expr) => subterms(expr).some((t) => t.kind === 'log' || (t.kind === 'pow' && t.base.kind === 'num' && contains(t.exp, 'x')))

const PART_TRIES = 8

// Ein Teil zu Bauplan und Falle: neu gebaut (gleicher Bauplan, andere Zahlen und Funktionen), bis die Funktion passt und jede
// Frage genug Antworten hat; avoid: Hauptregel, die schon zweimal dran war. null: geht mit diesem Bauplan nicht
function buildPart(p: Planned, i: number, seed: number, attempt: number, avoid: RuleId | null): { part: ExamPart; shape: RuleId } | null {
  const id = String.fromCharCode(97 + i)
  for (let k = 0; k < PART_TRIES; k++) {
    let built
    try {
      built = buildFromEntry(p.entry, createRng(`mathe-klausur-${DERIV_EXAM_TASK}:${seed}:${attempt}:${i}:${k}`), p.trap, null)
    } catch {
      return null
    }
    if (built.kind !== 'function') return null
    const expr = withoutNumbers(built.expr)
    const shape = shapeOf(expr)
    if (otherBase(expr) || shape === avoid) continue
    const items = functionItems(expr, id, seed * 1000 + attempt * 30 + i * 10 + k)
    const part: ExamPart = { id, prompt: `$f(x) = ${toLatex(expr)}$`, points: items.reduce((s, it) => s + it.points, 0), items }
    if (items.length > 0 && hasChoices({ title: '', intro: '', givenLatex: '', note: '', parts: [part] })) return { part, shape }
  }
  return null
}

function tryBuild(seed: number, attempt: number): ExamTask | null {
  const planned = planFunctions(seed, attempt)
  const parts: ExamPart[] = []
  const shapes: RuleId[] = []
  for (const [i, p] of planned.entries()) {
    const avoid = shapes.length === 2 && shapes[0] === shapes[1] ? shapes[0] : null
    const built = buildPart(p, i, seed, attempt, avoid)
    if (!built) return null
    parts.push(built.part)
    shapes.push(built.shape)
  }
  const total = parts.reduce((s, p) => s + p.points, 0)
  if (total < POINTS_RANGE[0] || total > POINTS_RANGE[1]) return null
  return {
    title: 'Ableitungen',
    intro: 'Bestimme die Ableitungen der drei Funktionen.',
    givenLatex: '',
    note: 'Vereinfachen ist nicht verlangt.',
    parts,
    form: `abl4|${planned.map((p) => `${p.entry.recipe.id}:${p.entry.fill.join(',')}:${p.trap ?? '-'}`).join('|')}`,
  }
}

// Eine Aufgabe wird beim Üben mehrmals gebraucht (Seite, Auswertung, Wiederholung): die letzten merken
const cache = new Map<number, ExamTask>()
const CACHE_SIZE = 100

export function buildDerivativeExam(seed: number): ExamTask {
  const hit = cache.get(seed)
  if (hit) return hit
  for (let attempt = 0; attempt < 100; attempt++) {
    const task = tryBuild(seed, attempt)
    if (!task || !hasChoices(task)) continue
    if (cache.size >= CACHE_SIZE) cache.delete(cache.keys().next().value!)
    cache.set(seed, task)
    return task
  }
  throw new Error(`Klausuraufgabe Ableitungen: keine Aufgabe zu ${seed}`)
}
