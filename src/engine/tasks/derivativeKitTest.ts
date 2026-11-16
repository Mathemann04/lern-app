import katex from 'katex'
import { expect, it } from 'vitest'
import { derivativeFreeVerdict } from '../check/derivativeFree.ts'
import { checkAnswer, prepareSecondCheck } from '../check/answer.ts'
import { numericImplicitDerivative } from '../check/curve.ts'
import { compareValues, numericDerivative } from '../check/numeric.ts'
import { derive, allNodes } from '../derive/derive.ts'
import { constantAsVariable, symbolicExponent } from '../derive/errorRules.ts'
import { prepare, prepareMistakes } from '../derive/prepare.ts'
import { key } from '../expr/compare.ts'
import { deriveImplicit, implicitCurvePoints, implicitResult } from '../derive/implicit.ts'
import { cardById, cardForRule } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { FALLBACK_MARKER } from '../explain/texts.ts'
import { isStableAt } from '../expr/arbitraries.ts'
import { simplify } from '../expr/display.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { equationToLatex, toLatex } from '../expr/print.ts'
import { samplePoints } from '../expr/sample.ts'
import { substitute } from '../expr/substitute.ts'
import { type Expr, fn, num, pow, x } from '../expr/types.ts'
import { planGuidedTask } from '../guided/plan.ts'
import type { GuidedStep } from '../guided/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { createRng } from '../random/rng.ts'
import { prepareDerivativeFree } from '../check/derivativeFree.ts'
import { buildBlockDerivative, buildFromEntry, derivativeProfile, levelOfProfile } from './derivativeKit.ts'
import {
  DERIV_BLOCK_IDS,
  DERIV_PREPARES,
  DERIV_TRAPS,
  type DerivPrepare,
  type DerivTrap,
  derivEntries,
  derivativePlan,
  derivativePrepare,
  derivativeTrap,
  preparesFor,
  trapsFor,
} from './derivativeRecipes.ts'
import type { DerivativeTask } from './derivativeTerms.ts'
import { type Level, blockSeed, formatTaskNumber } from './taskNumber.ts'
import { formOfLatex, varietyStats } from './variety.ts'

// Prüfungen der Aufgaben zum Ableiten mit Bausteinen (M13 Schritt 4a-1), je Stufe eine Testdatei
// (derivativeKit.l1.test.ts …), damit sie nebeneinander laufen

const latexOf = (task: DerivativeTask) => (task.kind === 'implicit' ? equationToLatex(task.equation) : toLatex(task.expr))
const formOf = (task: DerivativeTask) => (task.kind === 'second' ? `f'': ` : '') + formOfLatex(latexOf(task))

// Ableitung von f numerisch gegen die Engine an Stellen im Definitionsbereich
function expectDerivative(f: Expr, result: Expr, context: string) {
  const points = samplePoints([f, result], createRng(`probe:${context}`), 40)
  let checked = 0
  for (const p of points) {
    // winzige Funktionswerte (wie ln(e^{5x} + 1) weit links) rechnet die Zahlendarstellung ungenau
    if (!isStableAt(f, p.x) || Math.abs(evaluate(f, p)) < 1e-4) continue
    const approx = numericDerivative(f, p.x)
    if (approx === null) continue
    const exact = evaluate(result, p)
    if (!Number.isFinite(exact) || Math.abs(exact) > 1e8) continue
    checked++
    expect(Math.abs(exact - approx), `${context} bei x = ${p.x}`).toBeLessThanOrEqual(1e-5 * Math.max(1, Math.abs(exact)))
  }
  expect(checked, context).toBeGreaterThanOrEqual(5)
}

// eingelesen hat die eigene Ausgabe denselben Wert (der freie Modus liest, was die App zeigt)
function expectRoundTrip(e: Expr, context: string) {
  const latex = toLatex(e)
  const parsed = parseLatex(latex)
  expect(parsed.ok, `${context}: ${latex}`).toBe(true)
  if (!parsed.ok) return
  const points = samplePoints([e], createRng(`rund:${context}`), 10, 'x')
  for (const p of points) {
    const a = evaluate(e, p)
    const b = evaluate(parsed.expr, p)
    if (!Number.isFinite(a) || Math.abs(a) > 1e8) continue
    expect(Math.abs(a - b), `${context}: ${latex} bei ${p.x}`).toBeLessThanOrEqual(1e-9 * Math.max(1, Math.abs(a)))
  }
}

function checkTask(task: DerivativeTask, context: string) {
  expect(latexProblem(latexOf(task)), context).toBeNull()
  if (task.kind === 'implicit') {
    const d = deriveImplicit(task.equation)
    const result = implicitResult(d)
    expect(latexProblem(toLatex(result)), context).toBeNull()
    let checked = 0
    for (const p of implicitCurvePoints(task.equation, `test:${context}`, 12)) {
      const approx = numericImplicitDerivative(task.equation, p.x, p.y)
      if (approx === null) continue
      const exact = evaluate(result, p)
      if (!Number.isFinite(exact) || Math.abs(exact) > 1e6) continue
      checked++
      expect(Math.abs(exact - approx), `${context} bei (${p.x}, ${p.y})`).toBeLessThanOrEqual(1e-4 * Math.max(1, Math.abs(exact)))
    }
    expect(checked, context).toBeGreaterThanOrEqual(4)
    return
  }
  const first = derive(task.expr)
  expect(latexProblem(toLatex(first.result)), context).toBeNull()
  expectDerivative(task.expr, first.result, context)
  expectRoundTrip(task.expr, context)
  // Vereinfachen ändert den Wert nicht (die Normalform vergleicht im freien Modus)
  const pretty = simplify(task.expr)
  for (const p of samplePoints([task.expr], createRng(`schoen:${context}`), 8)) {
    const a = evaluate(task.expr, p)
    if (!Number.isFinite(a) || Math.abs(a) > 1e8) continue
    expect(Math.abs(a - evaluate(pretty, p)), `${context} vereinfacht`).toBeLessThanOrEqual(1e-7 * Math.max(1, Math.abs(a)))
  }
  if (task.kind === 'second') {
    const second = derive(first.result)
    expect(latexProblem(toLatex(second.result)), context).toBeNull()
    expectDerivative(first.result, second.result, `${context} (zweite)`)
    expectRoundTrip(first.result, `${context} f'`)
  }
}

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null/)
  for (const paragraph of parseRichText(text)) {
    for (const segment of paragraph) {
      if (segment.kind !== 'math') continue
      expect(() => katex.renderToString(segment.latex, { throwOnError: true, strict: 'error' }), `${context}: ${segment.latex}`).not.toThrow()
    }
  }
}

const asX = (e: Expr, variable: string) => substitute(e, variable, x)

function checkStep(step: GuidedStep, implicit: boolean, context: string) {
  expect(step.choices.filter((c) => c.correct), context).toHaveLength(1)
  expect(step.choices.length, context).toBeGreaterThanOrEqual(2)
  expect(step.choices.length, context).toBeLessThanOrEqual(4)
  expect(new Set(step.choices.map((c) => c.content)).size, context).toBe(step.choices.length)
  for (const text of [step.question, step.hint, step.explanation.detailed, step.explanation.short, ...step.choices.flatMap((c) => [c.content, c.caption ?? '', c.whyWrong?.detailed ?? '', c.whyWrong?.short ?? ''])]) {
    if (text !== '') expectRenderable(text, context)
  }
  for (const wrong of step.choices.filter((c) => !c.correct)) {
    expect(wrong.whyWrong?.detailed, context).toBeTruthy()
    expect(wrong.whyWrong!.detailed, `${context} ${wrong.errorRuleId}`).not.toContain(FALLBACK_MARKER)
  }
  expect(step.cards.length, context).toBeGreaterThan(0)
  for (const id of step.cards) expect(cardById(id), context).toBeDefined()
  if (step.id === 'regel') expect(step.cards, context).toEqual(step.choices.map((c) => cardForRule(c.rule!)!.id))
  // Ableitungsschritte: richtig stimmt mit der numerischen Ableitung, falsch unterscheidet sich deutlich
  if (!step.subject || implicit) return
  const variable = step.variable ?? 'x'
  const subject = asX(step.subject, variable)
  const correct = asX(step.choices.find((c) => c.correct)!.expr!, variable)
  expectDerivative(subject, correct, `${context} ${step.title}`)
  const points = samplePoints([subject, correct], createRng(`schritt:${context}`), 30)
  for (const wrong of step.choices.filter((c) => !c.correct)) {
    const { compared, differing } = compareValues(correct, asX(wrong.expr!, variable), points)
    if (compared === 0) continue
    expect(differing / compared, `${context} ${step.title}: ${wrong.content}`).toBeGreaterThanOrEqual(0.25)
  }
}

// Steckt die Falle sichtbar in der Aufgabe (M13 Schritt 4a-2)?
function trapVisible(task: DerivativeTask, trap: DerivTrap): boolean {
  if (task.kind !== 'function') return false
  const terms = task.expr.kind === 'add' ? task.expr.terms : [task.expr]
  const nodes = allNodes(derive(task.expr))
  // Summand ohne Minus und Zahl davor: −6\cos(x^2) → \cos(x^2)
  const has = (e: Expr) =>
    terms.some((t) => {
      const u = t.kind === 'neg' ? t.arg : t
      return key(u) === key(e) || (u.kind === 'mul' && u.factors.some((f) => key(f) === key(e)))
    })
  switch (trap) {
    case 'konstante':
      return terms.some((t) => constantAsVariable(t) !== null)
    case 'faktor':
      return nodes.some((n) => n.rule === 'constantFactor' && !n.parts.divisor && constantAsVariable(n.parts.factor!) !== null)
    case 'x-hoch-e':
      return nodes.some((n) => (n.rule === 'power' && symbolicExponent(n) !== null) || (n.rule === 'expBase' && n.parts.base?.kind === 'const'))
    case 'quadrat':
      return (['sin', 'cos', 'sinh', 'cosh'] as const).some((name) => has(pow(fn(name, x), num(2))) && has(fn(name, pow(x, num(2)))))
    case 'tangens':
      return nodes.some((n) => n.input.kind === 'fn' && n.input.name === 'tan')
  }
}

// Nummern mit dieser Falle, ohne die Aufgaben zu bauen
function numbersWithTrap(level: Level, trap: DerivTrap, count: number) {
  const found: Array<{ main: (typeof DERIV_BLOCK_IDS)[number]; s: number }> = []
  for (let s = 1; s <= 3000 && found.length < count; s++) {
    for (const main of DERIV_BLOCK_IDS) {
      const entry = derivativePlan(main, level, s)
      if (entry && derivativeTrap(entry, main, level, s) === trap && found.length < count) found.push({ main, s })
    }
  }
  return found
}

// Nummern mit Summand zum Umformen dieser Art (M13 Schritt 4a-3), ohne die Aufgaben zu bauen
function numbersWithPrepare(level: Level, kind: DerivPrepare, count: number) {
  const found: Array<{ main: (typeof DERIV_BLOCK_IDS)[number]; s: number }> = []
  for (let s = 1; s <= 3000 && found.length < count; s++) {
    for (const main of DERIV_BLOCK_IDS) {
      const entry = derivativePlan(main, level, s)
      if (entry && derivativePrepare(entry, main, level, s) === kind && found.length < count) found.push({ main, s })
    }
  }
  return found
}

export function derivativeKitTests(level: Level) {
  const entries = derivEntries(level)

  it(`baut jede Belegung jedes Bauplans (${entries.length}) richtig, sauber gesetzt und mit genau ihren Bausteinen`, () => {
    for (const [i, entry] of entries.entries()) {
      for (const k of [1, 2]) {
        const context = `${entry.recipe.id} (${entry.fill.join(', ')}) #${k}`
        const task = buildFromEntry(entry, createRng(`kit-test:${level}:${i}:${k}`))
        const profile = derivativeProfile(task)
        expect([...profile.blocks].sort(), context).toEqual([...entry.combo].sort())
        expect(levelOfProfile(profile), context).toBe(level)
        checkTask(task, context)
      }
    }
  })

  // Fallen wie in der Klausur (M13 Schritt 4a-2): jede Belegung mit jeder passenden Falle baubar, mit denselben Bausteinen und
  // derselben Stufe, die Falle steht sichtbar in der Aufgabe; jede vierte zusätzlich mit Gegenprobe. Je Falle ein Test, damit
  // keiner auf den langsameren Rechnern von GitHub an die Zeitgrenze kommt
  it.runIf(level >= 3).each(DERIV_TRAPS)('baut jede Belegung mit der Falle %s, Falle sichtbar, Bausteine und Stufe wie ohne', (trap) => {
    let built = 0
    for (const [i, entry] of entries.entries()) {
      if (!trapsFor(entry.combo).includes(trap)) continue
      const context = `${entry.recipe.id} (${entry.fill.join(', ')}), Falle ${trap}`
      const task = buildFromEntry(entry, createRng(`falle-test:${level}:${i}:${trap}`), trap)
      expect(trapVisible(task, trap), `${context}: ${latexOf(task)}`).toBe(true)
      const profile = derivativeProfile(task)
      expect([...profile.blocks].sort(), context).toEqual([...entry.combo].sort())
      expect(levelOfProfile(profile), context).toBe(level)
      if (built++ % 4 === 0) checkTask(task, context)
    }
    expect(built).toBeGreaterThan(5)
  })

  it.runIf(level >= 3)('führt geführt und frei durch Aufgaben mit jeder Falle', () => {
    for (const trap of DERIV_TRAPS) {
      for (const { main, s } of numbersWithTrap(level, trap, 3)) {
        const ref = { level, seed: blockSeed(main, s) }
        const number = formatTaskNumber(ref)
        const { task, trap: built } = buildBlockDerivative(main, level, s)
        expect(built, number).toBe(trap)
        expect(trapVisible(task, trap), `${number}: ${latexOf(task)}`).toBe(true)
        const plan = planGuidedTask(ref)
        for (const step of plan.steps) checkStep(step, false, `${number} ${step.title}`)
        const free = prepareDerivativeFree(ref)
        expect(free.check(toLatex(plan.result!)).kind, number).toBe('correct')
        // x^e, π² …: auf der Tastatur e und π
        if (trap === 'x-hoch-e') expect(free.keyboard, number).toEqual({ kind: 'derivative', constants: true })
      }
    }
  })

  it.runIf(level >= 3)('gibt etwa jeder dritten Aufgabe eine Falle, Nummern ohne Falle bauen dieselbe Aufgabe wie ohne Fallen', () => {
    let traps = 0
    let tasks = 0
    for (const main of DERIV_BLOCK_IDS) {
      for (let s = 1; s <= 300; s++) {
        const entry = derivativePlan(main, level, s)!
        if (trapsFor(entry.combo).length === 0) continue
        tasks++
        if (derivativeTrap(entry, main, level, s)) traps++
      }
    }
    expect(traps / tasks).toBeGreaterThan(0.3)
    expect(traps / tasks).toBeLessThan(0.4)
    for (const main of ['kette', 'produkt', 'winkel'] as const) {
      for (let s = 1; s <= 8; s++) {
        const { task, entry, trap, prepare: kind } = buildBlockDerivative(main, level, s)
        if (trap || kind) continue
        expect(latexOf(task)).toBe(latexOf(buildFromEntry(entry, createRng(`ableiten:${main}:${level}:${s}`))))
      }
    }
  })

  // Vorher umformen (M13 Schritt 4a-3): jede Belegung mit jeder passenden Art baubar, Bausteine und Stufe wie ohne, die
  // Umformung gilt im ganzen Definitionsbereich der Aufgabe, ihre Ableitung passt zur Aufgabe
  it.runIf(level >= 3).each(DERIV_PREPARES)('baut jede Belegung mit Umformen %s, Bausteine und Stufe wie ohne', (kind) => {
    let built = 0
    for (const [i, entry] of entries.entries()) {
      if (!preparesFor(entry.combo).includes(kind)) continue
      const context = `${entry.recipe.id} (${entry.fill.join(', ')}), umformen ${kind}`
      const task = buildFromEntry(entry, createRng(`umformen-test:${level}:${i}:${kind}`), null, kind)
      if (task.kind !== 'function' || !task.prepare) throw new Error(`${context}: keine Aufgabe zum Umformen`)
      const done = prepare(task.expr, task.prepare)
      expect(done, `${context}: ${latexOf(task)}`).not.toBeNull()
      // geführt gibt es den Schritt „Umformen“: mindestens ein typischer Fehler unterscheidet sich deutlich
      expect(prepareMistakes(task.expr, task.prepare).length, `${context}: ${latexOf(task)}`).toBeGreaterThan(0)
      const profile = derivativeProfile(task)
      expect([...profile.blocks].sort(), context).toEqual([...entry.combo].sort())
      expect(levelOfProfile(profile), context).toBe(level)
      if (built++ % 4 === 0) {
        checkTask(task, context)
        expectDerivative(task.expr, derive(done!.result).result, `${context} umgeformt`)
      }
    }
    expect(built).toBeGreaterThan(5)
  })

  it.runIf(level >= 3)('führt geführt und frei durch Aufgaben mit Umformen, erkennt Fehler beim Umformen', () => {
    let named = 0
    let tried = 0
    for (const kind of DERIV_PREPARES) {
      for (const { main, s } of numbersWithPrepare(level, kind, 3)) {
        const ref = { level, seed: blockSeed(main, s) }
        const number = formatTaskNumber(ref)
        const { task, prepare: built } = buildBlockDerivative(main, level, s)
        expect(built, number).toBe(kind)
        if (task.kind !== 'function' || !task.prepare) throw new Error(`${number}: keine Aufgabe zum Umformen`)
        const plan = planGuidedTask(ref)
        expect(plan.steps[0].id, number).toBe('umformen')
        // „Warum ist das falsch?“ verrät die richtige Umformung nicht
        const solution = plan.steps[0].choices.find((c) => c.correct)!.content.slice(1, -1)
        for (const c of plan.steps[0].choices.filter((ch) => !ch.correct)) {
          for (const text of [c.whyWrong!.detailed, c.whyWrong!.short]) expect(text, `${number} ${c.errorRuleId}`).not.toContain(solution)
        }
        expect(plan.steps[0].established, number).toBe(`f(x) = ${toLatex(prepare(task.expr, task.prepare)!.result)}`)
        for (const step of plan.steps) checkStep(step, false, `${number} ${step.title}`)
        const free = prepareDerivativeFree(ref)
        expect(free.check(toLatex(plan.result!)).kind, number).toBe('correct')
        // die Aufgabe selbst ohne Umformen abgeleitet zählt auch
        expect(free.check(toLatex(derive(task.expr).result)).kind, number).toBe('correct')
        // falsch umgeformt und dann richtig abgeleitet: Der Fehler beim Umformen wird genannt (außer ein typischer Fehler beim
        // Ableiten ergibt zufällig dasselbe)
        for (const w of prepareMistakes(task.expr, task.prepare)) {
          const verdict = free.check(toLatex(derive(w.result).result))
          expect(verdict.kind, `${number} ${w.mistake.id}`).toBe('wrong')
          tried++
          if ('error' in verdict && verdict.error?.id === w.mistake.id) named++
        }
      }
    }
    expect(named / tried).toBeGreaterThan(0.8)
  })

  it.runIf(level >= 3)('gibt unter den Nummern ohne Falle etwa jeder dritten einen Summanden zum Umformen', () => {
    let prepared = 0
    let tasks = 0
    for (const main of DERIV_BLOCK_IDS) {
      for (let s = 1; s <= 300; s++) {
        const entry = derivativePlan(main, level, s)!
        if (preparesFor(entry.combo).length === 0 || derivativeTrap(entry, main, level, s)) continue
        tasks++
        if (derivativePrepare(entry, main, level, s)) prepared++
      }
    }
    expect(prepared / tasks).toBeGreaterThan(0.25)
    expect(prepared / tasks).toBeLessThan(0.35)
  })

  it.each(DERIV_BLOCK_IDS)('hat mit Hauptbaustein %s unter 200 Aufgaben mindestens 100 Formen, keine öfter als 3 %%', (main) => {
    const tasks = Array.from({ length: 200 }, (_, i) => buildBlockDerivative(main, level, i + 1))
    for (const t of tasks) expect(t.entry.combo, main).toContain(main)
    const stats = varietyStats(tasks.map((t) => formOf(t.task)))
    expect(stats.distinct, main).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare, main).toBeLessThanOrEqual(0.03)
    // dieselbe Nummer baut dieselbe Aufgabe
    for (const [i, t] of tasks.slice(0, 10).entries()) expect(latexOf(buildBlockDerivative(main, level, i + 1).task)).toBe(latexOf(t.task))
  })

  it('führt geführt durch jede Art von Aufgabe, mit Erklärungen, Karten und typischen Fehlern', () => {
    for (const main of DERIV_BLOCK_IDS) {
      for (const s of [1, 2]) {
        const ref = { level, seed: blockSeed(main, s) }
        const plan = planGuidedTask(ref)
        const implicit = plan.answerLabel === "y'"
        for (const step of plan.steps) checkStep(step, implicit, `${formatTaskNumber(ref)} ${step.title}`)
        expect(plan.cards.length).toBeGreaterThan(0)
        for (const rule of new Set(plan.steps.flatMap((st) => (st.subject ? allNodes(derive(st.subject, st.variable, undefined, implicit ? 'y' : undefined)).map((n) => n.rule) : [])))) {
          expect(cardForRule(rule), `${formatTaskNumber(ref)}: ${rule}`).toBeDefined()
        }
        // frei: das Ergebnis der Engine zählt als richtig
        const free = prepareDerivativeFree(ref)
        expect(free.check(toLatex(plan.result!)).kind, formatTaskNumber(ref)).toBe('correct')
      }
    }
  })

  it('erkennt im freien Modus bei der zweiten Ableitung, wenn erst die erste oder die Funktion selbst dasteht', () => {
    const { task } = buildBlockDerivative('zweite', level, 3)
    if (task.kind !== 'second') throw new Error('keine zweite Ableitung')
    const first = derive(task.expr).result
    const verdict = derivativeFreeVerdict(checkAnswer(prepareSecondCheck(task.expr), toLatex(first)), true)
    expect(verdict.kind).toBe('wrong')
    expect('message' in verdict && verdict.message).toContain('erste Ableitung')
    // auch wenn f' zufällig zu einem typischen Fehler beim zweiten Ableiten passt (Befund der Durchsicht: cos x + sin x)
    for (let s = 1; s <= 10; s++) {
      const built = buildBlockDerivative('zweite', level, s).task
      if (built.kind !== 'second') throw new Error('keine zweite Ableitung')
      const context = prepareSecondCheck(built.expr)
      const number = formatTaskNumber({ level, seed: blockSeed('zweite', s) })
      // richtig nur, wenn f' bzw. f schon gleich f'' ist (wie bei e^x oder sinh x)
      expect(['firstDerivative', 'correct'], number).toContain(checkAnswer(context, toLatex(derive(built.expr).result)).kind)
      expect(['functionItself', 'correct'], number).toContain(checkAnswer(context, toLatex(built.expr)).kind)
    }
  })
}
