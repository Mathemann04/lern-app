import { type Derivation, PLACEHOLDER, allNodes, derive } from '../derive/derive.ts'
import { type WrongAnswer, constantAsVariable, constantMistakes, symbolicExponent, wrongAnswers } from '../derive/errorRules.ts'
import { type PrepareKind, type PrepareWrong, type Prepared, partsSum, prepare, prepareMistakes } from '../derive/prepare.ts'
import {
  DEPENDENT,
  type ImplicitDerivation,
  deriveImplicit,
  implicitCurvePoints,
  implicitResult,
  implicitWrongAnswers,
  solveMistakes,
} from '../derive/implicit.ts'
import { RULES, type RuleId } from '../derive/rules.ts'
import { cardIdsFor } from '../explain/cards.ts'
import {
  type Explanation,
  EXTRA_RULE_OPTION,
  RULE_OPTIONS,
  type RuleOption,
  explainChainMisread,
  explainFactorMisread,
  explainLaterRule,
  explainOuterOnly,
  explainPrepare,
  explainPrepareMistake,
  hintPrepare,
  prepareRuleHint,
  explainPowerOnExponential,
  explainAssembly,
  explainCalculation,
  explainConstantKept,
  explainError,
  explainLogLawMistake,
  explainLogarithm,
  explainRuleChoice,
  explainWrongPowerTowerChoice,
  explainWrongRuleChoice,
  hintFor,
  hintForAssembly,
  HINT_DIFFERENTIATE_SIDES,
  HINT_SOLVE,
  IMPLICIT_RULE_HINT,
  explainDifferentiateSides,
  explainSolve,
  explainSolveMistake,
  keepFactorNote,
  type LogLawMistake,
} from '../explain/texts.ts'
import { m, prime, tex } from '../explain/format.ts'
import { clearlyDifferent } from '../check/numeric.ts'
import { contains, key } from '../expr/compare.ts'
import { substitute } from '../expr/substitute.ts'
import { equationToLatex, toLatex } from '../expr/print.ts'
import { evaluate } from '../expr/evaluate.ts'
import { samplePoints } from '../expr/sample.ts'
import { type Equation, type Expr, add, asRational, div, ln, mulDot, neg, num, pow, sub, variable } from '../expr/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { isInteger, isOne } from '../rational.ts'
import { generateDerivativeTask } from '../tasks/derivativeTerms.ts'
import type { TaskRef } from '../tasks/taskNumber.ts'
import type { Choice, GuidedStep, GuidedTask } from './types.ts'

// Schrittplaner für den geführten Modus: macht aus dem Rechenweg der Engine eine Folge
// von Bildschirm-Schritten mit Auswahl-Antworten. Falsche Antworten stammen aus den
// Fehlerregeln, jede mit eigener Erklärung. Texte mit Formeln im Format von richText.ts.
//
// Ablauf: zuerst „Welche Regel?", dann je nach Hauptregel
// - Summe: je Summand ein Schritt
// - Produkt, Quotient: u' und v' einzeln, dann in die Regel einsetzen
// - Kette: äußere Ableitung (nach u), innere Ableitung, dann zusammensetzen;
//   ab Stufe 4 gröber: innere Ableitung, dann gleich zusammensetzen
// - u^v (Basis und Exponent mit x, Stufe 5): logarithmieren (ln f = v · ln u), die rechte
//   Seite ableiten, dann mit f malnehmen
// Die Ableitung eines Teils ist immer ein einzelner Schritt, auch wenn darin selbst
// wieder eine Regel steckt (z. B. u = e^{x^2} bei der Produktregel).

const MAX_WRONG_CHOICES = 3

// focus: Id einer Fehlerregel für gezieltes Üben; dieser Fehler erscheint sicher als Antwort,
// wo er passieren kann
export function planGuidedTask(ref: TaskRef, focus?: string): GuidedTask {
  const { task } = generateDerivativeTask(ref)
  if (task.kind === 'implicit') return planImplicit(task.equation, ref, focus)
  if (task.kind === 'second') return planSecond(task.expr, ref, focus)
  return task.prepare ? planPrepared(task.expr, task.prepare, ref, focus) : planForExpression(task.expr, ref, focus)
}

// --- Vorher umformen (M13 Schritt 4a-3): zuerst der Schritt „Umformen“ (Logarithmengesetze bzw. Wurzeln und Brüche als
// Potenzen) mit falschen Antworten aus typischen Fehlern beim Umformen, dann die Schritte für die umgeformte Funktion

const PREPARE_CARD: Record<PrepareKind, string> = { ln: 'umformen-ln', potenz: 'rewrite' }

export function planPrepared(f: Expr, kind: PrepareKind, ref: TaskRef, focus?: string): GuidedTask {
  const prepared = prepare(f, kind)
  const step = prepared && prepareStep(f, kind, prepared, createRng(`umformen:${ref.level}:${ref.seed}`), focus)
  if (!prepared || !step) return planForExpression(f, ref, focus)
  const inner = planForExpression(prepared.result, ref, focus)
  return {
    ...inner,
    expr: f,
    functionLatex: `f(x) = ${toLatex(f)}`,
    steps: [step, ...inner.steps],
    ruleHint: prepareRuleHint(kind, inner.ruleHint),
    cards: [...new Set([PREPARE_CARD[kind], ...inner.cards])],
  }
}

// Gefragt wird nur nach den Summanden, die sich umformen lassen; unter „Bisher“ steht danach die ganze umgeformte Funktion
function prepareStep(f: Expr, kind: PrepareKind, prepared: Prepared, rng: Rng, focus?: string): GuidedStep | null {
  // verschiedene Fehler vor demselben Fehler an anderer Stelle; beim gezielten Üben der gesuchte sicher dabei
  const candidates = prepareMistakes(f, kind)
  const byId = new Map<string, PrepareWrong>()
  for (const c of candidates) if (!byId.has(c.mistake.id)) byId.set(c.mistake.id, c)
  const distinct = rng.shuffle([...byId.values()])
  const ordered = [...distinct, ...rng.shuffle(candidates.filter((c) => !distinct.includes(c)))]
  const focused = ordered.findIndex((c) => c.mistake.id === focus)
  if (focused > 0) ordered.unshift(...ordered.splice(focused, 1))
  const correct = partsSum(prepared.parts)
  const wrong: Choice[] = []
  for (const { mistake, parts } of ordered) {
    const e = partsSum(parts)
    if (wrong.length >= MAX_WRONG_CHOICES || [correct, ...wrong.map((w) => w.expr!)].some((other) => toLatex(other) === toLatex(e))) continue
    wrong.push({ id: `falsch-${wrong.length + 1}`, content: m(e), correct: false, expr: e, errorRuleId: mistake.id, whyWrong: explainPrepareMistake(mistake.id) })
  }
  if (wrong.length === 0) return null
  const what = prepared.parts.map((p) => m(p.from)).join(' und ')
  return {
    id: 'umformen',
    title: 'Umformen',
    question:
      kind === 'ln'
        ? `Forme vor dem Ableiten mit den Logarithmengesetzen um: ${what}. Was steht danach da?`
        : `Schreibe vor dem Ableiten als Potenzen: ${what}. Was steht danach da?`,
    choices: rng.shuffle([{ id: 'richtig', content: m(correct), correct: true, expr: correct }, ...wrong]),
    hint: hintPrepare(kind),
    explanation: explainPrepare(kind, prepared),
    established: `f(x) = ${toLatex(prepared.result)}`,
    cards: [PREPARE_CARD[kind]],
  }
}

// --- Zweite Ableitung (Baustein „Zweite Ableitung“, M13 Schritt 4a-1): erst f', dann f'' als Ableitung von f'. Je ein
// Schritt mit fertigen Ergebnissen zur Auswahl, falsche aus den typischen Fehlern beim jeweiligen Ableiten.
export const SECOND_RULE_HINT: Explanation = {
  detailed: "Die zweite Ableitung ist die Ableitung der ersten Ableitung: $f''(x) = \\bigl(f'(x)\\bigr)'$. Du leitest also zweimal nacheinander ab, beide Male mit denselben Regeln.",
  short: "$f''(x) = \\bigl(f'(x)\\bigr)'$",
}

export function planSecond(f: Expr, ref: TaskRef, focus?: string): GuidedTask {
  const first = derive(f)
  const second = derive(first.result)
  const rngFor = (step: number) => createRng(`zweite:${ref.level}:${ref.seed}:${step}`)
  const steps = [
    derivativeStep(first, { title: 'Erste Ableitung', question: "Leite zuerst einmal ab. Was ist $f'(x)$?", name: "f'(x)", resultOnly: true }, { rng: rngFor(1), focus }),
    derivativeStep(
      second,
      { title: 'Zweite Ableitung', question: `Leite $f'(x) = ${toLatex(first.result)}$ noch einmal ab. Was ist $f''(x)$?`, name: "f''(x)", resultOnly: true },
      { rng: rngFor(2), focus },
    ),
  ]
  return {
    ref,
    expr: f,
    functionLatex: `f(x) = ${toLatex(f)}`,
    instruction: 'Bilde die zweite Ableitung',
    answerLabel: "f''(x)",
    steps,
    ruleHint: SECOND_RULE_HINT,
    result: second.result,
    resultLatex: `f''(x) = ${toLatex(second.result)}`,
    cards: cardIdsFor([...allNodes(first), ...allNodes(second)].map((n) => n.rule)),
  }
}

// Feste Faktoren vor der Hauptregel (−3 bei −3x² sin x) und der Knoten dahinter
export function splitFactors(d: Derivation): { factors: Derivation[]; core: Derivation } {
  const factors: Derivation[] = []
  let core = d
  while (core.rule === 'constantFactor') {
    factors.push(core)
    core = core.children[0]
  }
  return { factors, core }
}

// Hauptregel: die äußerste Regel, Faktoren davor zählen nicht (−3x² sin x → Produktregel)
export function mainRule(d: Derivation): RuleId {
  return splitFactors(d).core.rule
}

// Ab dieser Stufe wird der Rechenweg gröber: Geübtes ist ein einzelner Schritt
const COARSE_FROM_LEVEL = 4

export function planForExpression(f: Expr, ref: TaskRef, focus?: string): GuidedTask {
  const root = derive(f)
  const rngFor = (step: number) => createRng(`geführt:${ref.level}:${ref.seed}:${step}`)
  const rule = ruleStep(root, rngFor(0))
  const coarse = ref.level >= COARSE_FROM_LEVEL
  const steps = [...(rule ? [rule] : []), ...partSteps(root, coarse).map((build, i) => build({ rng: rngFor(i + 1), focus }))]
  const { factors, core } = splitFactors(root)
  return {
    ref,
    expr: f,
    functionLatex: `f(x) = ${toLatex(f)}`,
    instruction: 'Leite ab',
    answerLabel: "f'(x)",
    steps,
    ruleHint: explainRuleChoice(core.rule, factors),
    result: root.result,
    resultLatex: `f'(x) = ${toLatex(root.result)}`,
    cards: cardIdsFor(allNodes(root).map((n) => n.rule)),
  }
}

// Ein Term in einem einzigen Schritt, mit falschen Antworten aus typischen Fehlern irgendwo darin (Klausuraufgabe
// „Ableitungen“, M13 Schritt 4b-1: ein Summand ohne Regeln ineinander, z. B. x^e, ln 3, tan(3x))
export function singleStep(f: Expr, ref: TaskRef, question: string): GuidedStep {
  return derivativeStep(derive(f), { title: 'Ableitung', question }, { rng: createRng(`geführt:${ref.level}:${ref.seed}:1`) })
}

// Fester Faktor, der wie eine Funktion aussieht (ln 3, π², e^π; Falle der Klausur, M13 Schritt 4a-2): Die Fragen nennen ihn
// nicht, sonst verrieten sie, dass er stehen bleibt; die Antworten enthalten ihn, eine falsche leitet ihn wie x ab
export const isTrapFactor = (f: Derivation) => f.rule === 'constantFactor' && !f.parts.divisor && constantAsVariable(f.parts.factor!) !== null

// Die Schritte nach der Regelwahl, je Hauptregel
function partSteps(root: Derivation, coarse: boolean): Array<(ctx: StepContext) => GuidedStep> {
  const { factors: allFactors, core } = splitFactors(root)
  // in den Fragen nur die Faktoren, die keine Falle sind
  const factors = allFactors.filter((f) => !isTrapFactor(f))

  if (root.rule === 'sum') {
    return root.children.map((child, i) => (ctx: StepContext) =>
      derivativeStep(child, { title: `Summand ${i + 1} von ${root.children.length}`, question: `Leite den Summanden ${m(child.input)} ab.` }, ctx),
    )
  }

  if (core.rule === 'product' || core.rule === 'quotient') {
    const [du, dv] = core.children
    const u = toLatex(core.parts.u!)
    const v = toLatex(core.parts.v!)
    const isQuotient = core.rule === 'quotient'
    const names = isQuotient ? `Oben steht $u = ${u}$, unten $v = ${v}$.` : `Die Faktoren sind $u = ${u}$ und $v = ${v}$.`
    // Regel mit Platzhaltern und den Faktoren davor, z. B. -3 \cdot (u' \cdot v + u \cdot v')
    const [U, V, dU, dV] = ['u', 'v', "u'", "v'"].map(variable)
    const pattern = isQuotient ? div(add(mulDot(dU, V), neg(mulDot(U, dV))), pow(V, num(2))) : add(mulDot(dU, V), mulDot(U, dV))
    return [
      (ctx) => derivativeStep(du, { title: isQuotient ? 'Zähler ableiten' : 'Ersten Faktor ableiten', question: `${names} Was ist $u'$?`, name: "u'" }, ctx),
      (ctx) => derivativeStep(dv, { title: isQuotient ? 'Nenner ableiten' : 'Zweiten Faktor ableiten', question: `Was ist $v'$ für $v = ${v}$?`, name: "v'" }, ctx),
      (ctx) =>
        assembleStep(
          root,
          'Einsetzen',
          // Mit einem konstanten Faktor wie π² (Falle) nennt die Frage nur die Regel: f'(x) = u'v + uv' wäre ohne ihn falsch
          allFactors.length > factors.length
            ? `Setze in die ${RULES[core.rule].name} ${tex(`${isQuotient ? '\\left(\\frac{u}{v}\\right)' : '(u \\cdot v)'}' = ${toLatex(pattern)}`)} ein. Was ist $f'(x)$?`
            : `Setze in die ${RULES[core.rule].name} ein: $f'(x) = ${toLatex(withFactors(factors, pattern))}$`,
          ctx,
        ),
    ]
  }

  if (core.rule === 'logarithmic') {
    const [inner] = core.children
    const derivedRight = (ctx: StepContext) =>
      derivativeStep(
        inner,
        {
          title: 'Ableiten',
          question: `Leite beide Seiten ab. Links ergibt sich nach der Kettenregel $\\frac{f'(x)}{f(x)}$. Was ist die Ableitung der rechten Seite ${m(inner.input)}?`,
          name: "\\frac{f'(x)}{f(x)}",
          // unter „Bisher" nur das Ergebnis, die Zeile wird sonst zu lang
          resultOnly: true,
        },
        ctx,
      )
    const assemble = (ctx: StepContext) =>
      assembleStep(
        root,
        'Zusammensetzen',
        `Es gilt $\\frac{f'(x)}{f(x)} = ${toLatex(inner.result)}$. Multipliziere mit $f(x)$.${factors.length > 0 ? ` ${keepFactorNote(factors)}` : ''} Was ist $f'(x)$?`,
        ctx,
      )
    // Mit einem Faktor davor wäre ln f eine Summe; dann gleich mit v · ln u weiter
    return allFactors.length > 0 ? [derivedRight, assemble] : [(ctx) => logarithmStep(core, ctx), derivedRight, assemble]
  }

  if (core.rule === 'chain') {
    const [outer, inner] = core.children
    const innerLatex = toLatex(core.parts.inner!)
    const factorNote = keepFactorNote(factors)
    const innerStep = (ctx: StepContext) =>
      derivativeStep(inner, { title: 'Innere Ableitung', question: `Leite die innere Funktion $${PLACEHOLDER} = ${innerLatex}$ ab.`, name: `${PLACEHOLDER}'` }, ctx)
    if (coarse) {
      return [
        innerStep,
        (ctx) =>
          assembleStep(
            root,
            'Zusammensetzen',
            `Die äußere Funktion ist ${m(core.parts.outer!)} mit $${PLACEHOLDER} = ${innerLatex}$. Kettenregel: äußere Ableitung mal innere Ableitung.${factorNote ? ` ${factorNote}` : ''} Was ist $f'(x)$?`,
            ctx,
            true,
          ),
      ]
    }
    return [
      (ctx) =>
        derivativeStep(
          outer,
          {
            title: 'Äußere Ableitung',
            question: `Setze $${PLACEHOLDER} = ${innerLatex}$. Die äußere Funktion ist dann ${m(core.parts.outer!)}. Leite sie nach $${PLACEHOLDER}$ ab.`,
          },
          ctx,
        ),
      innerStep,
      (ctx) =>
        assembleStep(
          root,
          'Zusammensetzen',
          `Kettenregel: äußere Ableitung mal innere Ableitung, dabei $${PLACEHOLDER} = ${innerLatex}$ wieder einsetzen.${factorNote ? ` ${factorNote}` : ''} Was ist $f'(x)$?`,
          ctx,
        ),
    ]
  }

  return [(ctx) => derivativeStep(root, { title: 'Ableitung', question: `Leite ${m(root.input)} ab.` }, ctx)]
}

// Regeln, die nach einem Umschreiben ebenfalls zum Ziel führen und deshalb nie als falsch gelten:
// u/v = u · v⁻¹ und sin² x = sin x · sin x gehen auch mit der Produktregel
function equivalentRules(core: Derivation): RuleId[] {
  if (core.rule === 'quotient') return ['product']
  // u · u = u² geht auch mit der Kettenregel
  if (core.rule === 'product' && key(core.parts.u!) === key(core.parts.v!)) return ['chain']
  // u^v = e^(v · ln u) geht auch mit der Kettenregel
  if (core.rule === 'logarithmic') return ['chain']
  const outer = core.parts.outer
  if (core.rule === 'chain' && outer?.kind === 'pow' && outer.base.kind === 'var') {
    const n = asRational(outer.exp)
    if (n && isInteger(n) && n.n >= 2n) return ['product']
  }
  return []
}

// „Welche Regel?" Ohne passende falsche Optionen entfällt der Schritt (null).
// Seit M13 Schritt 4a-1 kommen die falschen Antworten bei Kette, Produkt und Bruch aus Verwechslungen, die genau hier
// passieren (typicalMixups); erst wenn davon weniger als zwei passen, Regeln, die im Term gar nicht vorkommen.
function ruleStep(root: Derivation, rng: Rng): GuidedStep | null {
  const { factors, core } = splitFactors(root)
  const correct = core.rule
  // Regeln, die im ganzen Rechenweg vorkommen, und gleichwertige Wege (nie falsch)
  const used = new Set<RuleId>(allNodes(root).map((n) => n.rule))
  const equivalent = new Set<RuleId>(equivalentRules(core))
  const unrelated = (rule: RuleOption) => rule !== correct && !used.has(rule) && !equivalent.has(rule)
  const choice = (rule: RuleId, content: string, caption: string, whyWrong?: Explanation): Choice => ({
    id: whyWrong ? `regel-${rule}` : 'regel-richtig',
    content,
    caption,
    correct: !whyWrong,
    rule,
    ...(whyWrong ? { whyWrong } : {}),
  })
  const plain = (rule: RuleId, whyWrong?: Explanation) => choice(rule, RULES[rule].name, tex(RULES[rule].formula), whyWrong)

  let wrong: Choice[]
  if (correct === 'logarithmic') {
    // Bei u^v die zwei typischen Verwechslungen, dazu höchstens eine Regel für den Aufbau
    const structural = RULE_OPTIONS.filter(unrelated).slice(0, 1)
    wrong = [
      ...structural.map((r) => plain(r, explainWrongRuleChoice(r, correct, root))),
      choice('power', RULES.power.name, tex(RULES.power.formula), explainWrongPowerTowerChoice('power')),
      choice('expBase', 'Regel für $a^x$', tex(RULES.expBase.formula), explainWrongPowerTowerChoice('expBase')),
    ]
  } else if (correct === 'chain' || correct === 'product' || correct === 'quotient') {
    wrong = typicalMixups(root, core).slice(0, MAX_WRONG_CHOICES)
    const taken = new Set(wrong.map((c) => c.rule))
    const fillers = rng.shuffle(RULE_OPTIONS.filter((r) => unrelated(r) && !taken.has(r)))
    while (wrong.length < 2 && fillers.length > 0) {
      const r = fillers.shift()!
      wrong.push(plain(r, explainWrongRuleChoice(r, correct, root)))
    }
  } else if (correct === 'sum') {
    // Summe (seit M13 Schritt 4a-2, mit den Fallen öfter): zuerst Regeln, die erst für einen Summanden drankommen, dann
    // Regeln, die nirgends vorkommen; wie bisher höchstens drei
    wrong = laterRules(root, core).slice(0, MAX_WRONG_CHOICES)
    const taken = new Set(wrong.map((c) => c.rule))
    const fillers = rng.shuffle(RULE_OPTIONS.filter((r) => unrelated(r) && !taken.has(r)))
    while (wrong.length < MAX_WRONG_CHOICES && fillers.length > 0) {
      const r = fillers.shift()!
      wrong.push(plain(r, explainWrongRuleChoice(r, correct, root)))
    }
    if (wrong.length < 2 && !used.has(EXTRA_RULE_OPTION) && !equivalent.has(EXTRA_RULE_OPTION)) {
      wrong.push(plain(EXTRA_RULE_OPTION, explainWrongRuleChoice(EXTRA_RULE_OPTION, correct, root)))
    }
  } else {
    // Falsche Optionen nur aus Regeln, die im ganzen Rechenweg nirgends gebraucht werden
    const options: RuleOption[] = RULE_OPTIONS.filter(unrelated)
    // Bei verschachtelten Termen bleiben oft zu wenige: dann auch die Faktorregel, falls sie nirgends vorkommt
    if (options.length < 2 && !used.has(EXTRA_RULE_OPTION) && !equivalent.has(EXTRA_RULE_OPTION)) options.push(EXTRA_RULE_OPTION)
    wrong = options.map((r) => plain(r, explainWrongRuleChoice(r, correct, root)))
  }
  if (wrong.length === 0) return null
  // Regel und Antwort gemeinsam mischen: Die Karten folgen der Reihenfolge der Antworten
  const choices = rng.shuffle([plain(correct), ...wrong])
  return {
    id: 'regel',
    title: 'Regel wählen',
    question: 'Welche Regel wendest du als Erstes an?',
    choices,
    hint: 'Schau, wie die Teile des ganzen Terms verbunden sind: mit $+$ oder $-$, mit $\\cdot$, als Bruch oder ineinander eingesetzt.',
    explanation: explainRuleChoice(correct, factors),
    // Karten aller angebotenen Regeln, damit die Karten die Antwort nicht verraten
    cards: cardIdsFor(choices.map((c) => c.rule!)),
  }
}

// Verwechslungen bei Kette, Produkt und Bruch, wichtigste zuerst (M13 Schritt 4a-1)
function typicalMixups(root: Derivation, core: Derivation): Choice[] {
  const out: Choice[] = []
  const wrongChoice = (rule: RuleId, content: string, caption: string, whyWrong: Explanation): Choice => ({
    id: `regel-${rule}`,
    content,
    caption,
    correct: false,
    rule,
    whyWrong,
  })
  const has = (rule: RuleId) => out.some((c) => c.rule === rule)
  const correct = core.rule as 'chain' | 'product' | 'quotient'
  if (correct === 'chain') {
    // nur die Regel der äußeren Funktion: (ln x)² wie x², e^{x²} wie e^x
    const outer = core.children[0]
    const atX = substitute(core.parts.outer!, PLACEHOLDER, variable(core.variable))
    const rule: RuleId = outer.rule === 'rewrite' ? 'rewrite' : outer.rule
    // bei innerer Ableitung 1 (x + 2) gibt die äußere Regel allein schon das Ergebnis
    const innerPrime = asRational(core.children[1].result)
    if (cardIdsFor([rule]).length > 0 && !(innerPrime && isOne(innerPrime))) {
      const formula = tex(`\\left(${toLatex(atX)}\\right)' = ${toLatex(derive(atX, core.variable).result)}`)
      const name = rule === 'power' ? RULES.power.name : `Regel für ${m(atX)}`
      out.push(wrongChoice(rule, name, formula, explainOuterOnly(formula, core.parts.inner!)))
    }
    // Potenzregel bei e^{…}: x steht oben
    if ((outer.rule === 'exp' || outer.rule === 'expBase') && !has('power')) {
      const base = core.parts.outer!.kind === 'pow' ? core.parts.outer!.base : variable('e')
      out.push(wrongChoice('power', RULES.power.name, tex(RULES.power.formula), explainPowerOnExponential(base, core.parts.inner!)))
    }
  }
  // Regeln, die erst später drankommen (für einen Teil des Terms, wie er in der Aufgabe steht)
  const equivalent = new Set(equivalentRules(core))
  for (const later of laterRules(root, core)) if (!has(later.rule!) && !equivalent.has(later.rule!)) out.push(later)
  const used = new Set(allNodes(root).map((n) => n.rule))
  // Faktorregel als Verwechslung nur ohne festen Faktor davor (bei 3x² sin x regelt sie die 3, das verwirrte)
  if (correct !== 'chain' && root === core) {
    out.push(wrongChoice('constantFactor', RULES.constantFactor.name, tex(RULES.constantFactor.formula), explainFactorMisread(correct, core.parts.u!, core.parts.v!)))
  }
  if (correct === 'product' && !used.has('chain') && !has('chain') && !equivalent.has('chain')) {
    out.push(wrongChoice('chain', RULES.chain.name, tex(RULES.chain.formula), explainChainMisread(core.parts.u!, core.parts.v!)))
  }
  return out
}

// Regeln, die im Term auch vorkommen, aber erst später (für einen Teil, wie er in der Aufgabe steht), je Regel einmal
function laterRules(root: Derivation, core: Derivation): Choice[] {
  const out: Choice[] = []
  const correct = core.rule
  const equivalent = new Set(equivalentRules(core))
  for (const node of visibleNodes(root)) {
    const rule = node.rule
    if (node === core || node.variable !== root.variable || rule === correct || equivalent.has(rule) || out.some((c) => c.rule === rule)) continue
    if (!(RULE_OPTIONS as readonly RuleId[]).includes(rule)) continue
    out.push({
      id: `regel-${rule}`,
      content: RULES[rule].name,
      caption: tex(RULES[rule].formula),
      correct: false,
      rule,
      whyWrong: explainLaterRule(rule as RuleOption, correct, node.input),
    })
  }
  return out
}

// Knoten mit Teilen, die so in der Aufgabe stehen: beim logarithmischen Ableiten nicht die Teile von v · ln u (die entstehen
// erst beim Logarithmieren)
function visibleNodes(d: Derivation): Derivation[] {
  return [d, ...(d.rule === 'logarithmic' ? [] : d.children.flatMap(visibleNodes))]
}

// Typische Fehler eines Teils. Werden die Werte schnell riesig oder winzig (arctan(cosh^4(4x − 7))), lassen sich die
// falschen Ergebnisse an den üblichen Stellen von −10 bis 10 nicht sicher unterscheiden; dann an Stellen nahe 0
// (M13 Schritt 4a-1, sonst bliebe ein Schritt ohne falsche Antwort)
function typicalWrong(expr: Expr, derivation: Derivation, keep: (answer: WrongAnswer) => boolean = () => true): WrongAnswer[] {
  const usual = wrongAnswers(expr, derivation).filter(keep)
  if (usual.length > 0) return usual
  const rng = createRng(`nahe:${key(expr)}`)
  const near: Array<Record<string, number>> = []
  for (let i = 0; i < 400 && near.length < 60; i++) {
    const at = { [derivation.variable]: (rng.next() * 2 - 1) * 2 }
    if (Number.isFinite(evaluate(expr, at)) && Number.isFinite(evaluate(derivation.result, at))) near.push(at)
  }
  return near.length >= 20 ? wrongAnswers(expr, derivation, near).filter(keep) : usual
}

// --- Bessere falsche Antworten (M13 Schritt 4a-2): Jede falsche Antwort kommt aus einem typischen Fehler, der genau an
// dieser Stelle passieren kann. Fehler im Handwerkszeug ((x)' = x, (x + 4)' = 5 tief in einem Produkt) zählen nur, wenn der
// Schritt selbst danach fragt; Fehler, die in Klausuren oft vorkommen, gehen vor, seltene füllen nur auf.

// Wie typisch ein Fehler ist: 3 sehr oft (innere Ableitung vergessen, Vorzeichen im Zähler der Quotientenregel, Sinus und
// Kosinus, Schreibweise sin² x, die Fallen der Klausur „abl-“), 1 selten oder sofort als falsch zu erkennen (Exponent nicht
// verringert, Konstante bleibt stehen, Potenzregel bei e hoch, äußere Ableitung an der falschen Stelle, innere Ableitung
// eingesetzt, mit der inneren Funktion malgenommen), sonst 2
const VERY_TYPICAL = new Set(['chain-inner-forgotten', 'quotient-numerator-swapped', 'sin-sign', 'cos-sign', 'notation-power-on-name'])
const RARE = new Set([
  'power-exponent-not-reduced',
  'constant-summand-kept',
  'exp-power-rule',
  'exp-base-power-rule',
  'chain-outer-wrong-argument',
  'chain-inner-derivative-substituted',
  'chain-times-inner-function',
])

export function typicality(answer: WrongAnswer): number {
  const id = answer.errorRule.id
  // beim Tangens ist das Minus wie bei tanh eine Verwechslung wie andere auch
  if (id === 'abl-tan-wie-tanh') return 2
  if (id.startsWith('abl-') || VERY_TYPICAL.has(id)) return 3
  // bei x^e liegt e · x^e nahe (Falle der Klausur)
  if (id === 'power-exponent-not-reduced' && symbolicExponent(answer.node)) return 2
  // bei einer Wurzel (Exponent ½) ergibt „1 nur vom Zähler abgezogen“ eine Zahl ohne Wurzel: fällt sofort auf
  if (id === 'power-fraction-numerator-only') {
    const n = answer.node.parts.exponent ? asRational(answer.node.parts.exponent) : null
    return n && n.n === 1n ? 1 : 2
  }
  return RARE.has(id) ? 1 : 2
}

// Ist der Teilterm Handwerkszeug, also linear wie x, 3x, 3x − 1 oder 5 − x?
function isLinearIn(e: Expr, v: string): boolean {
  switch (e.kind) {
    case 'var':
      return e.name === v
    case 'num':
      return true
    case 'neg':
      return isLinearIn(e.arg, v)
    case 'add':
      return e.terms.every((t) => isLinearIn(t, v))
    case 'mul':
      return e.factors.filter((f) => contains(f, v)).length <= 1 && e.factors.every((f) => (contains(f, v) ? isLinearIn(f, v) : asRational(f) !== null))
    default:
      return false
  }
}
export const isHandwork = (node: Derivation) => contains(node.input, node.variable) && isLinearIn(node.input, node.variable)

// Fehler, die an dieser Stelle passieren können: ohne die im Handwerkszeug, außer der Schritt fragt selbst danach (oder
// sonst bliebe nichts übrig)
function atThisPlace(answers: readonly WrongAnswer[], step: Derivation): WrongAnswer[] {
  if (isHandwork(step)) return [...answers]
  const kept = answers.filter((a) => !isHandwork(a.node))
  return kept.length > 0 ? kept : [...answers]
}

// Wählt bis zu MAX_WRONG_CHOICES falsche Antworten, möglichst aus verschiedenen Fehlerregeln. Mit Gewicht (typicality):
// erst die typischen (Gewicht 2 und 3, die mit 3 zuerst), verschiedene Fehler vor demselben Fehler an anderer Stelle, die
// seltenen nur zum Auffüllen
function pickWrong<T extends { readonly answer: WrongAnswer }>(candidates: readonly T[], rng: Rng, focus?: string, weighted = false): T[] {
  const byRule = new Map<string, T>()
  for (const c of candidates) if (!byRule.has(c.answer.errorRule.id)) byRule.set(c.answer.errorRule.id, c)
  const distinct = rng.shuffle([...byRule.values()])
  const rest = rng.shuffle(candidates.filter((c) => !distinct.includes(c)))
  let ordered = [...distinct, ...rest]
  if (weighted) {
    const ranked = ordered.map((c, i) => {
      const w = typicality(c.answer)
      return { c, i, w, group: (w >= 2 ? 0 : 2) + (distinct.includes(c) ? 0 : 1) }
    })
    ordered = ranked.sort((a, b) => a.group - b.group || b.w - a.w || a.i - b.i).map((r) => r.c)
  }
  // Gezieltes Üben: Der gesuchte Fehler kommt sicher mit (gleiche Zufallszüge, nur umsortiert)
  const focused = ordered.findIndex((c) => c.answer.errorRule.id === focus)
  if (focused > 0) ordered.unshift(...ordered.splice(focused, 1))
  return ordered.slice(0, MAX_WRONG_CHOICES)
}

// Was jeder Schritt-Bauer bekommt: eigenen Zufall und den Fehler für gezieltes Üben
type StepContext = {
  readonly rng: Rng
  readonly focus?: string
}

type StepText = {
  readonly title: string
  readonly question: string
  // Name des Ergebnisses für „Bisher", z. B. u'
  readonly name?: string
  // „Bisher" zeigt name = Ergebnis statt name = (Teilterm)' = Ergebnis
  readonly resultOnly?: boolean
}

// Ein Teilterm wird in einem Schritt abgeleitet; die Antworten sind fertig zusammengefasst
function derivativeStep(node: Derivation, { title, question, name, resultOnly }: StepText, { rng, focus }: StepContext): GuidedStep {
  const local = derive(node.input, node.variable, undefined, node.dependent)
  const correct: Choice = { id: 'richtig', content: m(local.result), correct: true, expr: local.result }
  let wrongChoices: Choice[]
  if (local.rule === 'constant') {
    // stehen gelassen, und bei einer Konstanten wie ln 3 auch wie x abgeleitet: (ln 3)' = 1/3 (M13 Schritt 4a-2)
    const derived = constantMistakes(local)
    wrongChoices = [
      {
        id: 'falsch-1',
        content: m(node.input),
        correct: false,
        expr: node.input,
        errorRuleId: 'constant-summand-kept',
        whyWrong: explainConstantKept(node.input),
      },
      ...derived.map((answer) => ({
        id: 'falsch-2',
        content: m(answer.result),
        correct: false,
        expr: answer.result,
        errorRuleId: answer.errorRule.id,
        whyWrong: explainError(answer),
      })),
    ]
  } else {
    const all = local.dependent ? wrongAnswers(node.input, local) : typicalWrong(node.input, local)
    const candidates = (local.dependent ? all : atThisPlace(all, local)).map((answer) => ({ answer }))
    wrongChoices = pickWrong(candidates, rng, focus, !local.dependent).map(({ answer }, i) => ({
      id: `falsch-${i + 1}`,
      content: m(answer.result),
      correct: false,
      expr: answer.result,
      errorRuleId: answer.errorRule.id,
      whyWrong: explainError(answer),
    }))
  }
  const calculation = `${prime(node.input)} = ${toLatex(local.result)}`
  return {
    id: `ableitung-${title}`,
    title,
    question,
    choices: rng.shuffle([correct, ...wrongChoices]),
    hint: hintFor(local),
    subject: node.input,
    variable: node.variable,
    explanation: explainCalculation(local, resultOnly ? name : undefined),
    established: name ? `${name} = ${resultOnly ? toLatex(local.result) : calculation}` : calculation,
    cards: cardIdsFor(allNodes(local).map((n) => n.rule)),
  }
}

// Logarithmieren von f = u^v: ln f = v · ln u. Falsche Antworten aus typischen Fehlern beim
// Logarithmengesetz; nur solche, die sich deutlich von der richtigen unterscheiden (bei x^x wäre
// „vertauscht" dasselbe).
function logarithmStep(core: Derivation, { rng }: StepContext): GuidedStep {
  const { u, v } = core.parts as { u: Expr; v: Expr }
  const right = mulDot(v, ln(u))
  const candidates: Array<[LogLawMistake, Expr]> = [
    ['swapped', mulDot(u, ln(v))],
    ['base-only', pow(ln(u), v)],
    ['sum', add(ln(u), ln(v))],
  ]
  const points = samplePoints([core.input, right], createRng(`logarithmieren:${key(core.input)}`), 40, core.variable)
  const wrong: Array<[LogLawMistake, Expr]> = []
  for (const [mistake, e] of candidates) {
    if (!clearlyDifferent(right, e, points)) continue
    if (wrong.some(([, other]) => !clearlyDifferent(other, e, points))) continue
    wrong.push([mistake, e])
  }
  const choices: Choice[] = [
    { id: 'richtig', content: m(right), correct: true, expr: right },
    ...wrong.map(([mistake, e], i) => ({
      id: `falsch-${i + 1}`,
      content: m(e),
      correct: false,
      expr: e,
      whyWrong: explainLogLawMistake(mistake, u, v),
    })),
  ]
  return {
    id: 'logarithmieren',
    title: 'Logarithmieren',
    question: `Logarithmiere $f(x) = ${toLatex(core.input)}$. Was ist $\\ln f(x)$?`,
    choices: rng.shuffle(choices),
    hint: 'Logarithmengesetz: $\\ln(a^b) = b \\cdot \\ln a$.',
    explanation: explainLogarithm(u, v),
    established: `\\ln f(x) = ${toLatex(right)}`,
    cards: cardIdsFor(['logarithmic']),
  }
}

// Setzt die festen Faktoren wieder vor eine eingesetzte Formel, so wie derive es tut
function withFactors(factors: readonly Derivation[], formula: Expr): Expr {
  return factors.reduceRight((inner, node) => {
    const factor = node.parts.factor!
    if (node.parts.divisor) return div(inner, factor)
    const c = asRational(factor)
    return c && c.n === -1n && c.d === 1n ? neg(inner) : mulDot(factor, inner)
  }, formula)
}

const nodeAt = (d: Derivation, path: readonly number[]): Derivation => path.reduce((n, i) => n.children[i], d)

// Liegt der Knoten im Teilbaum unter `path` (oder ist er es selbst)?
const isWithin = (node: Derivation, path: readonly number[]) => path.every((i, k) => node.path[k] === i)

// Einsetzen in Produkt-, Quotienten- oder Kettenregel. Die Antworten zeigen die eingesetzte
// Formel vor dem Zusammenfassen; die falschen entstehen aus Fehlern an genau dieser Regel.
// withOuter: Bei der Kettenregel zählen auch Fehler beim Ableiten der äußeren Funktion
// (wenn die äußere Ableitung nicht vorher einzeln gefragt wurde).
// Fehler an einem festen Faktor vor der Hauptregel, die beim Einsetzen passieren: vergessen, und seit M13 Schritt 4a-2 eine
// Konstante wie ln 3 wie x abgeleitet (Produktregel mit (ln 3)' = 1/3)
const FACTOR_ERRORS = new Set(['factor-forgotten', 'abl-konstanter-faktor-abgeleitet'])

function assembleStep(root: Derivation, title: string, question: string, { rng, focus }: StepContext, withOuter = false): GuidedStep {
  const { factors, core } = splitFactors(root)
  const formula = withFactors(factors, core.formula)
  const outerPath = [...core.path, 0]
  const fits = (answer: WrongAnswer) =>
    answer.node === core || (withOuter && core.rule === 'chain' && isWithin(answer.node, outerPath)) || (factors.includes(answer.node) && FACTOR_ERRORS.has(answer.errorRule.id))
  const candidates = typicalWrong(root.input, root, fits).flatMap((answer) => {
    if (answer.node === core || (withOuter && core.rule === 'chain' && isWithin(answer.node, outerPath))) {
      return [{ answer, formula: withFactors(factors, nodeAt(answer.derivation, core.path).formula) }]
    }
    if (factors.includes(answer.node) && answer.errorRule.id === 'factor-forgotten') {
      return [{ answer, formula: withFactors(factors.filter((f) => f !== answer.node), core.formula) }]
    }
    if (factors.includes(answer.node) && answer.errorRule.id === 'abl-konstanter-faktor-abgeleitet') {
      // c · (Formel) wird zu c' · Rest + c · (Formel), mit c' wie für x abgeleitet; die Faktoren davor bleiben
      const k = factors.indexOf(answer.node)
      const { factor, rest } = answer.node.parts
      const inner = withFactors(factors.slice(k + 1), core.formula)
      const wrong = add(mulDot(constantAsVariable(factor!)!, rest!), mulDot(factor!, inner))
      return [{ answer, formula: withFactors(factors.slice(0, k), wrong) }]
    }
    return []
  })
  const correct: Choice = { id: 'richtig', content: m(formula), correct: true, expr: formula }
  const wrongChoices = pickWrong(candidates, rng, focus, true).map(({ answer, formula: wrongFormula }, i) => ({
    id: `falsch-${i + 1}`,
    content: m(wrongFormula),
    correct: false,
    expr: wrongFormula,
    errorRuleId: answer.errorRule.id,
    whyWrong: explainError(answer),
  }))
  return {
    id: `einsetzen-${title}`,
    title,
    question,
    choices: rng.shuffle([correct, ...wrongChoices]),
    hint: hintForAssembly(core, withOuter),
    subject: root.input,
    variable: root.variable,
    explanation: explainAssembly(root, factors, core, formula),
    established: `f'(x) = ${toLatex(formula)}`,
    // Regel zum Einsetzen; ab Stufe 4 wird dabei auch die äußere Funktion abgeleitet
    cards: cardIdsFor([
      core.rule,
      ...(withOuter && core.rule === 'chain' ? allNodes(core.children[0]).map((n) => n.rule) : []),
      ...factors.map((f) => f.rule),
    ]),
  }
}

// --- Implizites Ableiten ---
// 1. ein Term mit y (die neue Idee: y hängt von x ab, Faktor y'), 2. beide Seiten ableiten,
// 3. nach y' auflösen. Die abgeleitete Gleichung und y' stehen danach unter „Bisher".

export function planImplicit(equation: Equation, ref: TaskRef, focus?: string): GuidedTask {
  const d = deriveImplicit(equation)
  const result = implicitResult(d)
  const rngFor = (step: number) => createRng(`implizit:${ref.level}:${ref.seed}:${step}`)
  const sides = [d.left, d.right]
  // erster Term mit y; ein einzelnes y wäre zu leicht, dann der ganze Teil
  const terms = sides.flatMap((side) => (side.rule === 'sum' ? side.children : [side]))
  const term = terms.find((t) => contains(t.input, DEPENDENT) && t.input.kind !== 'var') ?? terms.find((t) => contains(t.input, DEPENDENT))!
  const steps = [
    derivativeStep(
      term,
      {
        title: 'Term ableiten',
        question: `In der Gleichung hängt $y$ von $x$ ab. Was ist die Ableitung von ${m(term.input)} nach $x$?`,
      },
      { rng: rngFor(1), focus },
    ),
    sidesStep(d, { rng: rngFor(2), focus }),
    solveStep(d, rngFor(3)),
  ]
  return {
    ref,
    expr: sub(equation.lhs, equation.rhs),
    functionLatex: equationToLatex(equation),
    instruction: 'Leite implizit ab',
    answerLabel: "y'",
    steps,
    ruleHint: IMPLICIT_RULE_HINT,
    result,
    resultLatex: `y' = ${toLatex(result)}`,
    cards: cardIdsFor(sides.flatMap((side) => allNodes(side).map((n) => n.rule))),
  }
}

const equationDifference = (e: Equation) => sub(e.lhs, e.rhs)

// Beide Seiten ableiten: Antworten sind abgeleitete Gleichungen, die falschen aus Fehlerregeln
function sidesStep(d: ImplicitDerivation, { rng, focus }: StepContext): GuidedStep {
  const candidates = implicitWrongAnswers(d.equation, d).map((answer) => ({ answer }))
  const correct: Choice = {
    id: 'richtig',
    content: tex(equationToLatex(d.differentiated)),
    correct: true,
    expr: equationDifference(d.differentiated),
  }
  const wrongChoices = pickWrong(candidates, rng, focus).map(({ answer }, i) => ({
    id: `falsch-${i + 1}`,
    content: tex(equationToLatex(answer.differentiated)),
    correct: false,
    expr: equationDifference(answer.differentiated),
    errorRuleId: answer.errorRule.id,
    whyWrong: explainError(answer),
  }))
  return {
    id: 'beide-seiten',
    title: 'Beide Seiten ableiten',
    question: `Leite beide Seiten von ${tex(equationToLatex(d.equation))} nach $x$ ab.`,
    choices: rng.shuffle([correct, ...wrongChoices]),
    hint: HINT_DIFFERENTIATE_SIDES,
    variable: 'x',
    explanation: explainDifferentiateSides(d),
    established: equationToLatex(d.differentiated),
    cards: cardIdsFor([d.left, d.right].flatMap((side) => allNodes(side).map((n) => n.rule))),
  }
}

// Nach y' auflösen: falsche Antworten aus typischen Fehlern beim Umstellen
function solveStep(d: ImplicitDerivation, rng: Rng): GuidedStep {
  const result = implicitResult(d)
  const points = implicitCurvePoints(d.equation, 'auflösen')
  const choices: Choice[] = [
    { id: 'richtig', content: m(result), correct: true, expr: result },
    ...solveMistakes(d, points).map(({ mistake, result: wrong }, i) => ({
      id: `falsch-${i + 1}`,
      content: m(wrong),
      correct: false,
      expr: wrong,
      whyWrong: explainSolveMistake(mistake),
    })),
  ]
  return {
    id: 'aufloesen',
    title: "Nach $y'$ auflösen",
    question: `Löse ${tex(equationToLatex(d.differentiated))} nach $y'$ auf. Was ist $y'$?`,
    choices: rng.shuffle(choices),
    hint: HINT_SOLVE,
    explanation: explainSolve(d),
    established: `y' = ${toLatex(result)}`,
    cards: cardIdsFor(['dependent']),
  }
}
