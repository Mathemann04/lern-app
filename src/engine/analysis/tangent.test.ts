import { describe, expect, it } from 'vitest'
import { prepareDerivativeFree } from '../check/derivativeFree.ts'
import { numericDerivative } from '../check/numeric.ts'
import { derive } from '../derive/derive.ts'
import { wrongAnswers } from '../derive/errorRules.ts'
import { findError } from '../errorCatalog.ts'
import { cardsInTopic, examplesFor, isFractionExample, isRearrangeExample, type MathCardExample } from '../explain/cards.ts'
import { cardExample, exampleTangent } from '../explain/example.ts'
import { key } from '../expr/compare.ts'
import { evaluate } from '../expr/evaluate.ts'
import { toLatex } from '../expr/print.ts'
import { type Expr, exp, fn, ln, mul, neg, num, pow, sin, x } from '../expr/types.ts'
import { planGuidedTask } from '../guided/plan.ts'
import type { GuidedTask } from '../guided/types.ts'
import { DERIV_BLOCK_IDS } from '../tasks/derivativeRecipes.ts'
import { type Level, blockSeed, formatTaskNumber } from '../tasks/taskNumber.ts'
import { chooseWindow, panelView, type TangentFigure, type TangentInput, tangentFigure, tangentMistake } from './tangent.ts'

// Bild „Tangente und Steigung“ (M13 Schritt 4b-2): Bild und Aufgabe passen zusammen (oben die Funktion der Aufgabe, unten ihre
// Ableitung, die Tangente berührt und hat die Steigung der numerischen Ableitung, alles nur, wo die Funktion der Aufgabe
// definiert ist), die eigene Ableitung ist genau dort rot, wo sie nicht zur Steigung passt, und dieses Rot ist im Bild zu sehen.

const close = (a: number, b: number, rel: number) => Math.abs(a - b) <= rel * Math.max(1, Math.abs(b))

// Aufgaben quer durch alle Stufen und Bausteine (ohne implizites Ableiten: dort gibt es kein Bild)
function sampleTasks(perBlock: number): GuidedTask[] {
  const out: GuidedTask[] = []
  for (const level of [1, 2, 3, 4, 5] as Level[]) {
    for (const block of DERIV_BLOCK_IDS) {
      for (let s = 1; s <= perBlock; s++) {
        const task = planGuidedTask({ level, seed: blockSeed(block, s) })
        // implizit (mit jedem Baustein der Funktionen möglich): ohne Bild
        if (task.answerLabel !== "y'") out.push(task)
      }
    }
  }
  return out
}
const TASKS = sampleTasks(2)
const number = (task: GuidedTask) => `${formatTaskNumber(task.ref)}: ${task.functionLatex}`
const isSecond = (task: GuidedTask) => task.answerLabel === "f''(x)"
const definedAt = (task: GuidedTask, at: number) => Number.isFinite(evaluate(task.expr, { x: at }))

// Stellen der Stücke einer Kurve (jede fünfte)
const pointsOf = (segments: TangentFigure['top']['segments']) => segments.flatMap((s) => s.filter((_, i) => i % 5 === 0))
// alle Punkte der Stücke, die im Bild unten liegen
const inBottom = (figure: TangentFigure) => (p: readonly [number, number]) => p[1] >= figure.bottom.view.y0 && p[1] <= figure.bottom.view.y1
const redVisible = (figure: TangentFigure) => figure.overlay!.pieces.some((p) => !p.fits && p.points.some(inBottom(figure)))

describe('Bild „Tangente und Steigung“: passt zur Aufgabe', () => {
  it('jede Aufgabe mit f(x) hat das Bild: oben die Funktion der Aufgabe, unten ihr Ergebnis', () => {
    expect(TASKS.length).toBeGreaterThan(80)
    for (const task of TASKS) {
      const input = task.resultTangent
      expect(input, number(task)).toBeDefined()
      expect(key(input!.d), number(task)).toBe(key(task.result))
      if (isSecond(task)) {
        expect(input!.names, number(task)).toEqual(["f'", "f''"])
        expect(key(input!.domain!), number(task)).toBe(key(task.expr))
      } else expect(key(input!.f), number(task)).toBe(key(task.expr))
    }
  })

  it('Kurven, Tangente und Steigung stimmen mit der Funktion und der numerischen Ableitung überein', () => {
    for (const task of TASKS) {
      const input = task.resultTangent!
      const figure = tangentFigure(input)
      expect(figure, number(task)).not.toBeNull()
      const fig = figure!
      expect(fig.x1 - fig.x0, number(task)).toBeGreaterThan(0.15)
      for (const view of [fig.top.view, fig.bottom.view]) {
        expect(Number.isFinite(view.y0) && Number.isFinite(view.y1) && view.y0 < view.y1, number(task)).toBe(true)
      }
      expect(fig.track.length, number(task)).toBeGreaterThanOrEqual(20)
      expect(fig.start >= 0 && fig.start < fig.track.length, number(task)).toBe(true)
      // oben die Funktion der Aufgabe (bei der zweiten Ableitung f', numerisch aus f), Stellen im Ausschnitt
      for (const [px, py] of pointsOf(fig.top.segments)) {
        expect(px >= fig.x0 - 1e-9 && px <= fig.x1 + 1e-9, number(task)).toBe(true)
        const truth = isSecond(task) ? numericDerivative(task.expr, px) : evaluate(task.expr, { x: px })
        if (truth === null || !Number.isFinite(truth)) continue
        expect(close(py, truth, isSecond(task) ? 1e-4 : 1e-9), `${number(task)} oben bei x = ${px}`).toBe(true)
      }
      // unten die Ableitung der Funktion oben (numerisch)
      let checked = 0
      for (const [px, py] of pointsOf(fig.bottom.segments)) {
        const truth = numericDerivative(input.f, px)
        if (truth === null) continue
        checked++
        expect(close(py, truth, 1e-4), `${number(task)} unten bei x = ${px}: ${py} statt ${truth}`).toBe(true)
      }
      // die Tangente berührt die Kurve und hat deren Steigung
      let touching = 0
      for (const [tx, ty, slope] of fig.track) {
        expect(close(ty, evaluate(input.f, { x: tx }), 1e-12), `${number(task)} Tangente bei x = ${tx}`).toBe(true)
        expect(ty >= fig.top.view.y0 && ty <= fig.top.view.y1, `${number(task)}: Berührpunkt im Bild`).toBe(true)
        const truth = numericDerivative(input.f, tx)
        if (truth === null) continue
        touching++
        expect(close(slope, truth, 1e-4), `${number(task)} Steigung bei x = ${tx}: ${slope} statt ${truth}`).toBe(true)
      }
      expect(checked + touching, number(task)).toBeGreaterThan(10)
    }
  })

  // Prüfung vom 16.11.2026: vereinfachte Ableitungen sind oft auch dort definiert, wo f es nicht ist (5/x + 4x³ bei 5 ln x + x⁴)
  it('nichts im Bild, wo die Funktion der Aufgabe nicht definiert ist', () => {
    for (const task of TASKS) {
      const fig = tangentFigure(task.resultTangent!)!
      const drawn = [...fig.top.segments.flat(), ...fig.bottom.segments.flat(), ...fig.track.map(([tx, ty]) => [tx, ty] as const)]
      for (const [px] of drawn) expect(definedAt(task, px), `${number(task)} bei x = ${px}`).toBe(true)
    }
    // die Beispiele der Prüfung: zweite Ableitung von 5 ln x + x⁴ − 7, Kette mit Rand bei 2,37
    for (const n of [
      { level: 2, seed: blockSeed('zweite', 11) },
      { level: 5, seed: blockSeed('kette', 10) },
      { level: 4, seed: blockSeed('kette', 29) },
    ] as const) {
      const task = planGuidedTask(n)
      const fig = tangentFigure(task.resultTangent!)!
      for (const [px] of [...fig.top.segments.flat(), ...fig.bottom.segments.flat()]) expect(definedAt(task, px), `${number(task)} bei x = ${px}`).toBe(true)
    }
  })
})

describe('eigene Ableitung im Bild (freier Modus)', () => {
  it('die richtige Ableitung passt überall, eingetippt wie im freien Modus', () => {
    for (const task of TASKS.filter((_, i) => i % 3 === 0)) {
      const verdict = prepareDerivativeFree(task.ref).check(toLatex(task.result))
      expect(verdict.kind, number(task)).toBe('correct')
      expect(verdict.answer, number(task)).toBeDefined()
      const figure = tangentFigure(task.resultTangent!, { expr: verdict.answer!, wrong: false })!
      expect(figure.overlay!.mismatch, number(task)).toBe(0)
      expect(figure.overlay!.pieces.every((p) => p.fits), number(task)).toBe(true)
      expect(figure.overlay!.missing, number(task)).toBe(0)
      expect(figure.overlay!.caption, number(task)).toContain('überall')
    }
  })

  // Prüfung vom 16.11.2026: x^{-2/3} statt ∛ zählt bei der Prüfung als dritte Wurzel, das Bild zeigte es nur rechts von 0
  it('Hochzahlen mit Nenner 3 wie bei der Prüfung als dritte Wurzel', () => {
    const task = planGuidedTask({ level: 1, seed: blockSeed('potenzen', 125) })
    expect(task.functionLatex).toBe('f(x) = x^{2} + \\sqrt[3]{x}')
    const verdict = prepareDerivativeFree(task.ref).check('2x+\\frac{1}{3}x^{-\\frac{2}{3}}')
    expect(verdict.kind).toBe('correct')
    const figure = tangentFigure(task.resultTangent!, { expr: verdict.answer!, wrong: false })!
    expect(figure.x0).toBeLessThan(0)
    expect(figure.overlay!.missing).toBe(0)
    expect(figure.overlay!.values.every((v) => v !== null)).toBe(true)
  })

  it('eine falsche Ableitung ist genau dort rot, wo sie sichtbar nicht zur numerischen Steigung passt', () => {
    let red = 0
    for (const task of TASKS.filter((_, i) => i % 3 === 1)) {
      const input = task.resultTangent!
      const wrong = wrongAnswers(input.f)[0]
      if (!wrong) continue
      const verdict = prepareDerivativeFree(task.ref).check(toLatex(wrong.result))
      expect(verdict.kind, number(task)).toBe('wrong')
      expect(verdict.answer, number(task)).toBeDefined()
      const figure = tangentFigure(input, { expr: verdict.answer!, wrong: true })!
      const view = figure.bottom.view
      const h = view.y1 - view.y0
      const inside = (v: number) => v >= view.y0 && v <= view.y1
      for (const [i, [tx]] of figure.track.entries()) {
        const u = figure.overlay!.values[i]
        const truth = numericDerivative(input.f, tx)
        if (u === null || truth === null || !inside(u) || !inside(truth)) continue
        // rot nur, wo der Unterschied im Bild zu sehen ist, und umgekehrt
        if (!figure.overlay!.fits[i]) {
          red++
          expect(Math.abs(u - truth), `${number(task)} bei x = ${tx}`).toBeGreaterThan(0.008 * h)
        } else expect(Math.abs(u - truth), `${number(task)} bei x = ${tx}`).toBeLessThan(0.016 * h)
      }
      if (figure.overlay!.mismatch > 0) {
        expect(figure.overlay!.caption, number(task)).toContain('rot, wo sie nicht passt')
        expect(redVisible(figure), number(task)).toBe(true)
      }
    }
    expect(red).toBeGreaterThan(100)
  })

  // Prüfung vom 16.11.2026: Die Höhe unten kam nur von f', ein falsches Vorzeichen lag oft ganz außerhalb
  it('ein falsches Vorzeichen ist immer rot im Bild zu sehen, mit dem Text dazu', () => {
    for (const task of TASKS.filter((_, i) => i % 2 === 0)) {
      const figure = tangentFigure(task.resultTangent!, { expr: neg(task.result), wrong: true })!
      // f' fast überall 0 im Ausschnitt: dort fällt das Vorzeichen nicht auf
      if (figure.overlay!.mismatch === 0) {
        expect(figure.overlay!.caption, number(task)).toContain('fällt der Unterschied kaum auf')
        continue
      }
      expect(redVisible(figure), number(task)).toBe(true)
      expect(figure.overlay!.caption, number(task)).toContain('rot, wo sie nicht passt')
      // die Spur bleibt (der Regler zeigt dieselben Stellen)
      expect(figure.track, number(task)).toEqual(tangentFigure(task.resultTangent!)!.track)
    }
    // Beispiel der Prüfung: (2x − 9)², eingetippt −4(2x − 9)
    const task = planGuidedTask({ level: 1, seed: blockSeed('potenzen', 3) })
    const verdict = prepareDerivativeFree(task.ref).check(toLatex(neg(task.result)))
    const figure = tangentFigure(task.resultTangent!, { expr: verdict.answer!, wrong: true })!
    expect(redVisible(figure), number(task)).toBe(true)
  })

  it('beim impliziten Ableiten gibt es kein Bild und keine gelesene Ableitung', () => {
    const task = planGuidedTask({ level: 2, seed: blockSeed('implizit', 1) })
    expect(task.resultTangent).toBeUndefined()
    expect(prepareDerivativeFree(task.ref).check(toLatex(task.result)).answer).toBeUndefined()
  })
})

describe('typischer Fehler im Bild', () => {
  it('der typischste sichtbare Fehler, mit Namen aus dem Katalog, rot im Bild zu sehen', () => {
    for (const task of TASKS.filter((_, i) => i % 6 === 2)) {
      const input = task.resultTangent!
      const figure = tangentFigure(input)!
      const mistake = tangentMistake(input, figure)
      expect(mistake, number(task)).not.toBeNull()
      expect(findError(mistake!.errorRuleId)?.name, number(task)).toBe(mistake!.name)
      const shown = mistake!.figure
      expect(shown.overlay!.mismatch, number(task)).toBeGreaterThanOrEqual(0.15)
      expect(redVisible(shown), number(task)).toBe(true)
      expect(shown.overlay!.caption, number(task)).toContain(mistake!.name)
      expect(shown.track, number(task)).toEqual(figure.track)
    }
  })

  it('Beispiele der Prüfung: Fehler weit neben f′ sind jetzt im Bild', () => {
    for (const ref of [
      { level: 3, seed: blockSeed('exp', 3) },
      { level: 2, seed: blockSeed('zweite', 19) },
    ] as const) {
      const task = planGuidedTask(ref)
      const input = task.resultTangent!
      const mistake = tangentMistake(input, tangentFigure(input)!)
      expect(mistake, number(task)).not.toBeNull()
      expect(redVisible(mistake!.figure), number(task)).toBe(true)
    }
  })
})

describe('Ausschnitt', () => {
  const windowOf = (f: Expr) => chooseWindow({ f, d: derive(f).result })!

  it('Logarithmus nur rechts von 0, Arkussinus in [−1, 1], Polynome um 0', () => {
    const [a, b] = windowOf(ln(x))
    expect(a).toBeGreaterThanOrEqual(0)
    expect(b - a).toBeGreaterThanOrEqual(2)
    const [c, d] = windowOf(fn('arcsin', x))
    expect(c).toBeGreaterThanOrEqual(-1)
    expect(d).toBeLessThanOrEqual(1)
    expect(windowOf(pow(x, num(2)))).toEqual([-2, 2])
  })

  it('schnell wachsende und schwingende Funktionen in einem schmaleren Ausschnitt', () => {
    expect(windowOf(exp(x))).toEqual([-2, 2])
    const [a, b] = windowOf(exp(mul(num(5), x)))
    expect(b - a).toBeLessThan(2)
    const [c, d] = windowOf(sin(mul(num(8), x)))
    expect(d - c).toBeLessThan(4)
    expect(d - c).toBeGreaterThan(1)
  })

  it('zweite Ableitung: Ausschnitt nur, wo f definiert ist', () => {
    // f = ln x: f' = 1/x und f'' = −1/x² wären auch links von 0 definiert
    const f = ln(x)
    const first = derive(f).result
    const [a] = chooseWindow({ f: first, d: derive(first).result, domain: f })!
    expect(a).toBeGreaterThanOrEqual(0)
  })

  it('Höhe ohne Ausreißer, mit der Achse, wenn sie nah ist', () => {
    const view = panelView([1, 2, 3, 4, 5])
    expect(view.y0).toBeLessThan(0)
    expect(view.y1).toBeGreaterThan(5)
    const flat = panelView([7, 7, 7])
    expect(flat.y0).toBeLessThan(0)
    expect(flat.y1).toBeGreaterThan(7)
    const spike = panelView([...Array.from({ length: 98 }, (_, i) => i / 10), 1e5, 2e5])
    expect(spike.y1).toBeLessThan(20)
  })
})

describe('Lernkarten zum Ableiten', () => {
  it('jedes Beispiel mit f(x) hat das Bild, unten die Ableitung des Beispiels', () => {
    let shown = 0
    for (const card of cardsInTopic('ableitungen')) {
      for (const example of examplesFor(card)) {
        const e = example as MathCardExample
        if (isFractionExample(e) || isRearrangeExample(e)) continue
        const worked = cardExample(e)
        const input: TangentInput | null = exampleTangent(e, worked.result)
        if (!input) continue
        const figure = tangentFigure(input)
        expect(figure, `${card.id}: ${worked.functionLatex}`).not.toBeNull()
        for (const [tx, , slope] of figure!.track) {
          const truth = numericDerivative(input.f, tx)
          if (truth !== null) expect(close(slope, truth, 1e-4), `${card.id} bei x = ${tx}`).toBe(true)
        }
        shown++
      }
    }
    expect(shown).toBeGreaterThan(30)
  })
})
