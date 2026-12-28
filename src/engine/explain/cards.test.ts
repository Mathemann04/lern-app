import { describe, expect, it } from 'vitest'
import { numericImplicitDerivative } from '../check/curve.ts'
import { numericDerivative } from '../check/numeric.ts'
import { chemTopic } from '../chem/banks.ts'
import { misconceptionsIn } from '../quiz/types.ts'
import { CHEM_ERROR_RULES } from '../chem/errorRules.ts'
import { findChemTaskWithError } from '../chem/focus.ts'
import { lightValues } from '../chem/generators/light.ts'
import { formatLatex } from '../quantity/numberDe.ts'
import { ERROR_RULES } from '../derive/errorRules.ts'
import { PREPARE_MISTAKES, prepare } from '../derive/prepare.ts'
import { ERRORS_BY_COURSE } from '../errorCatalog.ts'
import { allNodes, derive } from '../derive/derive.ts'
import { deriveImplicit, implicitCurvePoints, implicitResult } from '../derive/implicit.ts'
import type { RuleId } from '../derive/rules.ts'
import { CHECK_POINTS, isStableAt } from '../expr/arbitraries.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { equationToLatex, toLatex } from '../expr/print.ts'
import { type Equation, type Expr, E, add, cos, div, exp, fn, isEquation, ln, log, mul, neg, num, pow, sin, sqrt, sub, tan, x } from '../expr/types.ts'
import { generateDerivativeTask } from '../tasks/derivativeTerms.ts'
import { fracEquals, toFrac } from '../fraction/frac.ts'
import { solveFraction, solveTree } from '../fraction/solve.ts'
import { taskExpr as toExprOf, taskFrac, taskLatex } from '../fraction/task.ts'
import { planFractionTask } from '../guided/fractionPlan.ts'
import { planRearrangeTask } from '../guided/rearrangePlan.ts'
import { createRng } from '../random/rng.ts'
import { holds, samplePoints, withSubstitution } from '../rearrange/check.ts'
import { solveTask } from '../rearrange/isolate.ts'
import { taskLatex as rearrangeTaskLatex } from '../rearrange/task.ts'
import {
  CARDS,
  type CardExample,
  TOPICS,
  cardById,
  cardForRule,
  cardIdsFor,
  cardsInTopic,
  examplesFor,
  isChemExample,
  isFractionExample,
  isRearrangeExample,
  isCurveExample, isTangentExample, isDiscExample, isFunctionExample, isLimitExample, isMechExample, isPhysExample, isPowerExample, isPreparedExample, isRootExample, isLogExample, isVectorExample, isWkExample,
  topicById,
} from './cards.ts'
import { cardExample, workedExample } from './example.ts'
import { parseRichText } from './richText.ts'

// Aufgabe eines Beispiels als Text (Chemie) bzw. als LaTeX (Mathe)
const latexOf = (e: CardExample): string =>
  isPreparedExample(e)
    ? `umformen:${toLatex(e.prepared)}`
    : isVectorExample(e)
    ? `vector:${e.vector.kind}:${e.vector.level}-${e.vector.seed}`
    : isLimitExample(e)
    ? `limit:${e.limit.kind}:${e.limit.level}-${e.limit.seed}`
    : isFunctionExample(e)
    ? `fkt:${e.fkt.family}:${e.fkt.level}-${e.fkt.seed}`
    : isMechExample(e)
    ? `mech:${e.mech.block}:${e.mech.level}-${e.mech.seed}`
    : isPhysExample(e)
    ? `phys:${e.phys.kind}:${e.phys.sub ?? ''}:${e.phys.level}-${e.phys.seed}`
    : isWkExample(e)
    ? `wk:${e.wk.kind}:${e.wk.sub ?? ''}:${e.wk.level}-${e.wk.seed}`
    : isPowerExample(e)
    ? `pot:${e.pot.family}:${e.pot.level}-${e.pot.seed}`
    : isRootExample(e)
    ? `wg:${e.wg.family}:${e.wg.level}-${e.wg.seed}`
    : isCurveExample(e)
    ? `unt:${e.unt.questions.join('+')}:${e.unt.level}-${e.unt.seed}`
    : isTangentExample(e)
    ? `tan:${e.tan.family ?? ''}:${e.tan.kind ?? ''}:${e.tan.level}-${e.tan.seed}`
    : isDiscExample(e)
    ? `disk:${e.disk.family ?? ''}:${(e.disk.questions ?? []).join('+')}:${e.disk.level}-${e.disk.seed}`
    : isLogExample(e)
    ? `log:${e.logs.family}:${e.logs.level}-${e.logs.seed}`
    : isChemExample(e)
    ? e.chemTask
    : isRearrangeExample(e)
      ? rearrangeTaskLatex(e)
      : isFractionExample(e)
        ? taskLatex(e)
        : isEquation(e)
          ? equationToLatex(e)
          : toLatex(e)

// Karten zum Ableiten (Beispiele sind Funktionen bzw. Gleichungen), zu Brüchen und zum Umstellen
// (Mathe: Beispiele rechnet die Engine) und Wissenskarten in Chemie (Beispiele als Text)
const DERIVATIVE_CARDS = cardsInTopic('ableitungen')
// Karten zu den Potenzgesetzen (M13 Schritt 5c-2a) liegen im selben Ordner, haben aber Aufgaben aus engine/powers/ als Beispiele
// … ebenso die Karten zu den Wurzelgesetzen (M13 Schritt 5c-2b) mit Aufgaben aus engine/roots/
// … und die Karten zu den Logarithmengesetzen (M13 Schritt 5c-3a) mit Aufgaben aus engine/logs/
const OWN_ENGINE_CARD = (id: string) => id.startsWith('pot-') || id.startsWith('wg-') || id.startsWith('log-')
const POWER_CARDS = cardsInTopic('brueche').filter((c) => OWN_ENGINE_CARD(c.id))
const FRACTION_CARDS = cardsInTopic('brueche').filter((c) => !OWN_ENGINE_CARD(c.id))
const REARRANGE_CARDS = cardsInTopic('umstellen')
const VECTOR_CARDS = [...cardsInTopic('vektoren'), ...cardsInTopic('geraden'), ...cardsInTopic('matrizen')]
const MATH_CARDS = [...DERIVATIVE_CARDS, ...FRACTION_CARDS, ...POWER_CARDS, ...REARRANGE_CARDS, ...VECTOR_CARDS, ...cardsInTopic('grenzwerte'), ...cardsInTopic('funktionen'), ...cardsInTopic('untersuchen')]
const CHEM_CARDS = CARDS.filter((c) => c.topic.startsWith('chem-'))
// Technische Mechanik (M11): Karten mit Formeln wie in Mathe, Beispiele aus dem Baukasten der Lagerkräfte
const MECH_CARDS = cardsInTopic('mechanik')
// Physik (M10): Karten mit Formeln, Beispiele aus dem Baukasten der Rechnungen (Tests in phys/einheiten.test.ts)
const PHYS_CARDS = CARDS.filter((c) => c.topic.startsWith('phys-'))
// Werkstoffkunde (M5): Wissenskarten wie Chemie, Beispiele als Text oder aus dem Baukasten (Tests in wk/gruppen.test.ts)
const WK_CARDS = CARDS.filter((c) => c.topic.startsWith('wk-'))
// Konstruktion (M15): Wissenskarten mit Beispielen als Text (Tests in kon/giessverfahren.test.ts)
const KON_CARDS = CARDS.filter((c) => c.topic.startsWith('kon-'))
const derivativeExample = (e: CardExample): Expr | Equation => {
  if (isPreparedExample(e) || isChemExample(e) || isVectorExample(e) || isLimitExample(e) || isFunctionExample(e) || isMechExample(e) || isPhysExample(e) || isWkExample(e) || isPowerExample(e) || isRootExample(e) || isLogExample(e) || isCurveExample(e) || isTangentExample(e) || isDiscExample(e) || isFractionExample(e) || isRearrangeExample(e)) throw new Error('Keine Ableitungsaufgabe auf einer Karte zum Ableiten')
  return e
}

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN(?![A-Z0-9])|\[object|null/)
  // Steuerzeichen: ein einfacher Backslash im Text (z. B. „\right“ wird zu Wagenrücklauf und „ight“, „\left“ zu „left“)
  // eslint-disable-next-line no-control-regex
  expect(text, context).not.toMatch(/[\u0000-\u0008\u000b-\u001f]/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), context).toBeNull()
  }
}

// Stimmen zwei Terme an den Prüfstellen überein? Liefert die Zahl der verglichenen Stellen.
function compareAt(a: (at: number) => number | null, b: (at: number) => number | null): number {
  let compared = 0
  for (const at of CHECK_POINTS) {
    const [va, vb] = [a(at), b(at)]
    if (va === null || vb === null || !Number.isFinite(va) || !Number.isFinite(vb)) continue
    expect(Math.abs(va - vb), `x = ${at}: ${va} gegen ${vb}`).toBeLessThanOrEqual(1e-6 * Math.max(1, Math.abs(va)))
    compared++
  }
  return compared
}

const valueOf = (e: Expr) => (at: number) => (isStableAt(e, at) ? evaluate(e, { x: at }) : null)

describe('Lernkarten: Katalog', () => {
  it('hat eindeutige Ids und findet jede Karte wieder', () => {
    const ids = CARDS.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(cardById(id)?.id).toBe(id)
    expect(cardById('gibt-es-nicht')).toBeUndefined()
  })

  // Lernkarten ohne Fettdruck (Fund in M7 Schritt 8b; RichText setzt **…** seit 9a zwar fett, die Karten bleiben schlicht)
  it('schreibt keine Sternchen für Fettdruck', () => {
    for (const card of CARDS)
      for (const text of [card.title, card.memo, card.note, card.when]) expect(text ?? '', card.id).not.toContain('**')
  })

  it('legt jede Karte in einen bestehenden Ordner, keine Ordner-Id ist auch eine Karten-Id', () => {
    for (const card of CARDS) expect(topicById(card.topic), card.id).toBeDefined()
    for (const topic of TOPICS) {
      expect(cardsInTopic(topic.id).length, topic.id).toBeGreaterThan(0)
      expect(cardById(topic.id)).toBeUndefined()
    }
    expect(MATH_CARDS.length + CHEM_CARDS.length + MECH_CARDS.length + PHYS_CARDS.length + WK_CARDS.length + KON_CARDS.length).toBe(CARDS.length)
  })

  it.each(CARDS.map((c) => [c.id, c] as const))('%s: alle Texte und Formeln lassen sich setzen', (id, card) => {
    for (const text of [card.title, card.memo, card.note ?? '', card.when ?? '']) expectRenderable(text, id)
    for (const formula of card.formulas) expect(latexProblem(formula, { checkUgly: false }), id).toBeNull()
    // Mathe-Karten haben immer eine Formel, Wissenskarten (Chemie) nicht unbedingt
    if (MATH_CARDS.includes(card) || MECH_CARDS.includes(card) || PHYS_CARDS.includes(card)) expect(card.formulas.length).toBeGreaterThan(0)
    for (const e of card.examples) {
      if (!isChemExample(e)) continue
      expectRenderable(e.chemTask, id)
      expect(e.lines.length, id).toBeGreaterThan(0)
      for (const line of e.lines) {
        expectRenderable(line.label, id)
        if (line.latex !== undefined) expect(latexProblem(line.latex, { checkUgly: false }), id).toBeNull()
      }
    }
  })

  it('kennt nur bestehende typische Fehler (aller Themen)', () => {
    const known = new Set(Object.values(ERRORS_BY_COURSE).flatMap((list) => list.map((r) => r.id)))
    for (const card of CARDS) for (const id of card.errors) expect(known.has(id), `${card.id}: ${id}`).toBe(true)
  })

  it('zeigt jeden typischen Fehler zu einer Regel mit Karte auf mindestens einer Karte', () => {
    const shown = new Set(CARDS.flatMap((c) => c.errors))
    const missing = ERROR_RULES.filter((r) => cardForRule(r.rule) && !shown.has(r.id)).map((r) => r.id)
    expect(missing).toEqual([])
  })

  it('hat für jede Regel aus den Aufgaben eine Karte, spätestens ab dieser Stufe', () => {
    for (const level of [1, 2, 3, 4, 5] as const) {
      for (let seed = 1; seed <= 150; seed++) {
        const { task } = generateDerivativeTask({ level, seed })
        const trees =
          task.kind === 'implicit'
            ? (({ left, right }) => [left, right])(deriveImplicit(task.equation))
            : task.kind === 'second'
              ? [derive(task.expr), derive(derive(task.expr).result)]
              : [derive(task.expr)]
        for (const node of trees.flatMap(allNodes)) {
          const card = cardForRule(node.rule)
          expect(card, `Stufe ${level}, Aufgabe ${seed}: ${node.rule}`).toBeDefined()
          expect(card!.level, `${card!.id} kommt schon in Stufe ${level} vor`).toBeLessThanOrEqual(level)
        }
      }
    }
  })

  it('verrät in einer Aufgabe kein Ergebnis: Beispiele, die Teil der Aufgabe sind, fallen weg', () => {
    const factorCard = cardById('constant-factor')!
    const task = add(mul(num(4), pow(x, num(3))), neg(div(num(2), x)))
    // seit M13 Schritt 4a-2 mit einer Konstanten wie π² als Faktor
    expect(examplesFor(factorCard, task).map(latexOf)).toEqual(['-2x^{5}', '\\frac{x^{4}}{8}', '\\pi^{2} \\cdot \\sin x'])
    expect(examplesFor(factorCard)).toBe(factorCard.examples)
    // Für jede Karte bleibt mindestens ein Beispiel
    expect(examplesFor(cardById('tan')!, add(mul(num(3), tan(x)), tan(mul(num(2), x)))).length).toBeGreaterThan(0)
  })

  it('ordnet Regeln Karten zu, jede einmal, in der Reihenfolge der Regeln', () => {
    // cot kommt in keiner Aufgabe vor und hat keine Karte
    const rules: RuleId[] = ['product', 'power', 'sin', 'cos', 'power', 'cot', 'constantFactor']
    expect(cardIdsFor(rules)).toEqual(['product', 'power', 'sin-cos', 'constant-factor'])
  })
})

describe('Lernkarten: durchgerechnete Beispiele', () => {
  const examples = DERIVATIVE_CARDS.flatMap((card) => card.examples.filter((e) => !isPreparedExample(e)).map((e) => [card.id, latexOf(e), card, derivativeExample(e)] as const))

  // Vorher umformen (M13 Schritt 4a-3): erst die umgeformte Funktion mit demselben Wert, dann ihr Rechenweg; das Ergebnis passt
  // zur numerischen Ableitung der Aufgabe selbst
  const prepared = DERIVATIVE_CARDS.flatMap((card) => card.examples.filter(isPreparedExample).map((e) => [card.id, latexOf(e), e] as const))
  it('hat Beispiele mit Umformen auf den Karten zum Umformen', () => {
    expect(prepared.map(([id]) => id)).toEqual(expect.arrayContaining(['umformen-ln', 'rewrite']))
  })
  it.each(prepared)('%s: %s', (id, _latex, e) => {
    const done = prepare(e.prepared, e.laws)!
    expect(done, id).not.toBeNull()
    const example = cardExample(e)
    expect(example.lines[0].latex).toBe(`f(x) = ${toLatex(done.result)}`)
    expect(compareAt(valueOf(done.result), valueOf(e.prepared))).toBeGreaterThanOrEqual(3)
    const compared = compareAt(valueOf(example.result), (at) => (isStableAt(e.prepared, at) ? numericDerivative(e.prepared, at) : null))
    expect(compared).toBeGreaterThanOrEqual(3)
    expect(example.lines.at(-1)!.latex.endsWith(` = ${toLatex(derive(done.result).result)}`)).toBe(true)
    for (const line of example.lines) {
      expectRenderable(line.label, id)
      expect(latexProblem(line.latex, { checkUgly: false }), line.latex).toBeNull()
    }
  })

  it('zeigt jeden Fehler beim Umformen auf einer Karte', () => {
    const shown = new Set(CARDS.flatMap((c) => c.errors))
    expect(PREPARE_MISTAKES.filter((m) => !shown.has(m.id)).map((m) => m.id)).toEqual([])
  })

  it('hat je Karte mindestens zwei verschiedene Beispiele', () => {
    for (const card of CARDS) {
      expect(card.examples.length, card.id).toBeGreaterThanOrEqual(2)
      expect(new Set(card.examples.map(latexOf)).size, card.id).toBe(card.examples.length)
    }
  })

  it.each(examples)('%s: %s', (_id, _latex, card, f) => {
    const example = workedExample(f)
    if (isEquation(f)) {
      // Implizit: Regel der Karte auf einer der Seiten, Ergebnis gegen die Steigung auf der Kurve
      const d = deriveImplicit(f)
      expect([d.left, d.right].flatMap(allNodes).some((n) => card.rules.includes(n.rule))).toBe(true)
      let compared = 0
      for (const point of implicitCurvePoints(f, 'karte', 20)) {
        const slope = numericImplicitDerivative(f, point.x, point.y)
        if (slope === null) continue
        const exact = evaluate(example.result, point)
        expect(Math.abs(exact - slope)).toBeLessThanOrEqual(1e-5 * Math.max(1, Math.abs(exact)))
        compared++
      }
      expect(compared).toBeGreaterThanOrEqual(5)
      expect(example.lines.at(-1)!.latex).toBe(`y' = ${toLatex(implicitResult(d))}`)
    } else {
      const d = derive(f)
      // Das Beispiel braucht die Regel der Karte
      expect(allNodes(d).some((n) => card.rules.includes(n.rule))).toBe(true)
      // Ergebnis gegen die numerische Ableitung
      const compared = compareAt(valueOf(example.result), (at) => (isStableAt(f, at) ? numericDerivative(f, at) : null))
      expect(compared).toBeGreaterThanOrEqual(3)
      // Die letzte Zeile endet mit dem Ergebnis
      expect(example.lines.at(-1)!.latex.endsWith(` = ${toLatex(d.result)}`)).toBe(true)
    }
    // Alles lässt sich setzen
    expect(latexProblem(example.functionLatex, { checkUgly: false })).toBeNull()
    for (const line of example.lines) {
      expectRenderable(line.label, card.id)
      expect(latexProblem(line.latex, { checkUgly: false }), line.latex).toBeNull()
    }
  })

  it('zeigt Produkt und Kette mit u und v wie in der Formel', () => {
    const product = workedExample(mul(pow(x, num(2)), exp(x)))
    expect(product.lines.map((l) => l.latex)).toEqual([
      'u = x^{2}, \\quad v = e^{x}',
      "u' = 2x, \\quad v' = e^{x}",
      "f'(x) = 2x \\cdot e^{x} + x^{2} \\cdot e^{x}",
      "f'(x) = (x^{2} + 2x)e^{x}",
    ])
    const chain = workedExample(sin(mul(num(3), x)))
    expect(chain.lines.map((l) => l.latex)).toEqual([
      'u = 3x',
      "\\left(\\sin u\\right)' = \\cos u",
      "u' = \\left(3x\\right)' = 3",
      "f'(x) = \\cos(3x) \\cdot 3",
      "f'(x) = 3\\cos(3x)",
    ])
  })

  it('zeigt bei der Potenzregel den eingesetzten Exponenten', () => {
    expect(workedExample(pow(x, num(5))).lines).toEqual([
      { label: 'Exponent $5$ als Faktor nach vorne, dann $1$ abziehen:', latex: "f'(x) = 5 \\cdot x^{5 - 1} = 5x^{4}" },
    ])
  })
})

describe('Lernkarten: Zusätze stimmen', () => {
  const derivativeOf = (f: Expr) => valueOf(derive(f).result)

  it('Tangens: 1/cos² x = 1 + tan² x', () => {
    expect(compareAt(derivativeOf(tan(x)), valueOf(add(num(1), pow(tan(x), num(2)))))).toBeGreaterThanOrEqual(5)
  })

  it('a^x = e^{x ln a} und log_a x = ln x / ln a', () => {
    expect(compareAt(valueOf(pow(num(5), x)), valueOf(pow(E, mul(x, ln(num(5))))))).toBeGreaterThanOrEqual(5)
    expect(compareAt(valueOf(log(num(5), x)), valueOf(div(ln(x), ln(num(5)))))).toBeGreaterThanOrEqual(3)
  })

  it('Sinus und Kosinus: abgeleitet geht es im Kreis', () => {
    const circle = [sin(x), cos(x), neg(sin(x)), neg(cos(x)), sin(x)]
    for (let i = 0; i < 4; i++) expect(compareAt(derivativeOf(circle[i]), valueOf(circle[i + 1]))).toBeGreaterThanOrEqual(5)
  })

  it('Umkehrfunktion: cos(arcsin x) = √(1 − x²)', () => {
    expect(compareAt(valueOf(cos(fn('arcsin', x))), valueOf(sqrt(sub(num(1), pow(x, num(2))))))).toBeGreaterThanOrEqual(3)
  })

  it('Hyperbelfunktionen: Definition über e^x und (tanh x)\' = 1 − tanh² x', () => {
    const half = (e: Expr) => div(e, num(2))
    expect(compareAt(valueOf(fn('sinh', x)), valueOf(half(sub(exp(x), exp(neg(x))))))).toBeGreaterThanOrEqual(5)
    expect(compareAt(valueOf(fn('cosh', x)), valueOf(half(add(exp(x), exp(neg(x))))))).toBeGreaterThanOrEqual(5)
    expect(compareAt(derivativeOf(fn('tanh', x)), valueOf(sub(num(1), pow(fn('tanh', x), num(2)))))).toBeGreaterThanOrEqual(5)
  })

  it('Arkustangens: Die Ableitung enthält keine Winkelfunktion', () => {
    expect(toLatex(derive(fn('arctan', x)).result)).not.toMatch(/\\(sin|cos|tan)/)
  })
})

describe('Lernkarten: Brüche', () => {
  const examples = FRACTION_CARDS.flatMap((card) => card.examples.map((e) => [card.id, latexOf(e), card, e] as const))

  it('nutzt nur Bruchaufgaben als Beispiele', () => {
    for (const card of FRACTION_CARDS) for (const e of card.examples) expect(isFractionExample(e), card.id).toBe(true)
    for (const card of DERIVATIVE_CARDS) for (const e of card.examples) expect(isFractionExample(e), card.id).toBe(false)
  })

  it.each(examples)('%s: %s', (id, _latex, _card, e) => {
    if (!isFractionExample(e)) throw new Error(id)
    const example = cardExample(e)
    const solution = solveFraction(e)
    expect(example.result).toEqual(solution.result)
    expect(example.lines.at(-1)!.latex).toBe(`= ${toLatex(solution.result)}`)
    // jede Zeile hat den Wert der Aufgabe (außer dem Hauptnenner)
    for (const line of example.lines.filter((l) => l.latex.startsWith('= '))) {
      expect(latexProblem(line.latex, { checkUgly: false }), line.latex).toBeNull()
      expectRenderable(line.label, id)
    }
    expect(latexProblem(example.functionLatex, { checkUgly: false })).toBeNull()
    // Rechenbaum: ganze Zwischenstände mit dem Wert der Aufgabe, Schritte eines Teils mit dem Wert des Teils
    if (e.kind === 'tree') {
      const tree = solveTree(e)
      for (const step of tree.steps.filter((s) => s.kind === 'decimal' || s.kind === 'part')) expect(fracEquals(toFrac(step.expr!)!, tree.value), id).toBe(true)
      for (const stage of tree.stages) for (const step of stage.solution.steps) if (step.expr) expect(fracEquals(toFrac(step.expr)!, stage.solution.value), id).toBe(true)
      return
    }
    // Grenzwert: die Umformungen haben den Wert des Bruchs, erst der letzte Schritt den Grenzwert.
    // Teleskopsumme: Zerlegen hat den Wert des Summanden, dann der Wert der Summe (bei der Reihe ist
    // das, was übrig bleibt, die Teilsumme mit n)
    const ofTask = (kind: string) => (e.kind === 'limit' && kind !== 'limit-insert' && kind !== 'limit-value') || (e.kind === 'telescope' && (kind === 'factor-den' || kind === 'tele-split'))
    const valueOf = (kind: string) => (ofTask(kind) ? taskFrac(e) : solution.value)
    const partialSum = (kind: string) => e.kind === 'telescope' && e.upper.kind === 'infinity' && kind === 'tele-cancel'
    for (const step of solution.steps) if (step.expr && !partialSum(step.kind)) expect(fracEquals(toFrac(step.expr)!, valueOf(step.kind)), id).toBe(true)
  })

  it('zeigt jeden typischen Fehler aus den spielbaren Stufen 1 bis 5 auf einer Karte im Ordner Brüche', () => {
    const shown = new Set(FRACTION_CARDS.flatMap((c) => c.errors))
    const used = new Set<string>()
    for (const level of [1, 2, 3, 4, 5] as const) {
      for (let seed = 1; seed <= 300; seed++) {
        for (const step of planFractionTask({ level, seed }).steps) for (const c of step.choices) if (c.errorRuleId) used.add(c.errorRuleId)
      }
    }
    expect([...used].filter((id) => !shown.has(id))).toEqual([])
    // und umgekehrt: Jeder Fehler auf einer Karte lässt sich dort gezielt üben
    expect([...shown].filter((id) => !used.has(id))).toEqual([])
  })

  it('verrät in einer Aufgabe kein Ergebnis: dieselbe Aufgabe kommt nicht als Beispiel', () => {
    const card = cardById('fraction-add')!
    const [first] = card.examples
    if (!isFractionExample(first)) throw new Error('kein Bruch')
    expect(examplesFor(card, toExprOf(first)).map(latexOf)).not.toContain(latexOf(first))
  })
})

describe('Lernkarten: Chemie', () => {
  it('hat Wissenskarten mit Text-Beispielen, je Karte mindestens zwei', () => {
    expect(CHEM_CARDS.length).toBeGreaterThan(0)
    for (const card of CHEM_CARDS) {
      expect(card.examples.length, card.id).toBeGreaterThanOrEqual(2)
      for (const e of card.examples) expect(isChemExample(e), card.id).toBe(true)
    }
    for (const card of MATH_CARDS) for (const e of card.examples) expect(isChemExample(e), card.id).toBe(false)
  })

  it('zeigt jeden Denkfehler aus den spielbaren Stufen auf einer Karte des Themas', () => {
    for (const card of CHEM_CARDS) {
      const topic = chemTopic(card.topic)
      expect(topic, card.topic).toBeDefined()
    }
    for (const topicId of new Set(CHEM_CARDS.map((c) => c.topic))) {
      const { bank } = chemTopic(topicId)!
      const shown = new Set(cardsInTopic(topicId).flatMap((c) => c.errors))
      const used = new Set(bank.questions.flatMap((q) => misconceptionsIn(q)))
      expect([...used].filter((id) => !shown.has(id)), topicId).toEqual([])
    }
  })

  it('zeigt jeden Rechenfehler auf einer Karte des Themas, und jeder lässt sich gezielt üben (ab S2)', () => {
    for (const rule of CHEM_ERROR_RULES) {
      const shown = cardsInTopic(rule.course).flatMap((c) => c.errors)
      expect(shown, rule.id).toContain(rule.id)
      const found = findChemTaskWithError(rule.course, rule.id, [1, 2, 3], createRng(rule.id))
      expect(found, rule.id).not.toBeNull()
    }
    // auch jeder Denkfehler auf einer Karte führt zu einer Frage
    for (const card of CHEM_CARDS) {
      for (const id of card.errors.filter((e) => e.startsWith('chem-mis-'))) expect(findChemTaskWithError(card.topic, id, [1, 2, 3], createRng(id)), id).not.toBeNull()
    }
  })

  it('rechnet die Zahlen der Karte „Energie des Lichts" wie die Engine', () => {
    const card = cardById('atombau-licht')!
    const text = card.examples.map((e) => (isChemExample(e) ? e.lines.map((l) => l.latex ?? '').join(' ') : '')).join(' ')
    expect(text).toContain(formatLatex(lightValues('energy', 500).correct))
    expect(card.errors).toContain('chem-light-nm')
  })

  it('lässt Text-Beispiele beim Ausschließen von Aufgabenteilen stehen', () => {
    const card = CHEM_CARDS[0]
    expect(examplesFor(card, x)).toEqual(card.examples)
  })
})

describe('Lernkarten: Gleichungen umstellen', () => {
  const examples = REARRANGE_CARDS.flatMap((card) => card.examples.map((e) => [card.id, latexOf(e), e] as const))

  it('nutzt nur Umstell-Aufgaben als Beispiele', () => {
    expect(REARRANGE_CARDS.length).toBeGreaterThan(0)
    for (const card of REARRANGE_CARDS) for (const e of card.examples) expect(isRearrangeExample(e), card.id).toBe(true)
    for (const card of [...DERIVATIVE_CARDS, ...FRACTION_CARDS]) for (const e of card.examples) expect(isRearrangeExample(e), card.id).toBe(false)
  })

  it.each(examples)('%s: %s', (id, _latex, e) => {
    if (!isRearrangeExample(e)) throw new Error(id)
    const example = cardExample(e)
    const solution = solveTask(e)!
    expect(example.result).toEqual(solution.result)
    // Gleichungen mit Zahlen (M6 Schritt 4b-3): zum Schluss die Lösung bzw. die leere Lösungsmenge
    expect(example.lines.length).toBe(solution.steps.length + (e.numeric ? 1 : 0))
    expect(latexProblem(example.functionLatex, { checkUgly: false })).toBeNull()
    for (const line of example.lines) {
      // in der Probe steht die eingesetzte Zahl, auch als 2 \cdot 1
      expect(latexProblem(line.latex, line.label.startsWith('Probe') ? { checkUgly: false } : undefined), line.latex).toBeNull()
      expectRenderable(line.label, id)
    }
    // Gleichungen mit Zahlen (M6 Schritt 4b-3): Die Lösung erfüllt jede Zeile (die Probe und die pq-Formel zeigen andere Zahlen)
    if (e.numeric) {
      if (solution.none) return
      const at = withSubstitution([{ [e.target]: evaluate(solution.result, {}) }], solution.substitution)[0]
      for (const step of solution.steps) if (!['probe', 'pq', 'choose'].includes(step.kind)) expect(holds(step.after, at), id).toBe(true)
      return
    }
    // Gegenprobe durch Einsetzen: jede Zeile hat dieselbe Lösung
    const points = withSubstitution(samplePoints(e, solution.result, createRng(id), 12, solution.requires), solution.substitution)
    expect(points.length).toBeGreaterThanOrEqual(8)
    for (const step of solution.steps) for (const p of points) expect(holds(step.after, p), id).toBe(true)
  })

  it('zeigt jeden typischen Fehler aus den spielbaren Stufen auf einer Karte', () => {
    const shown = new Set(CARDS.flatMap((c) => c.errors))
    const own = new Set(REARRANGE_CARDS.flatMap((c) => c.errors))
    const used = new Set<string>()
    for (const level of [1, 2, 3, 4, 5] as const) {
      for (let seed = 1; seed <= 200; seed++) {
        for (const step of planRearrangeTask({ level, seed }).steps) for (const c of step.choices) if (c.errorRuleId) used.add(c.errorRuleId)
      }
    }
    expect([...used].filter((id) => !shown.has(id))).toEqual([])
    // Fehler des Umstellens stehen im eigenen Ordner, die aus „Brüche" in deren Ordner
    expect([...used].filter((id) => id.startsWith('eq-') && !own.has(id))).toEqual([])
  })
})
