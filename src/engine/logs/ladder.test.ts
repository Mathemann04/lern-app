import { describe, expect, it } from 'vitest'
import { LOG_CARD_LIST } from '../explain/logCards.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { parseLatex, parseLatexEquation } from '../parse/latex.ts'
import { ratToNumber } from '../rational.ts'
import { blockSeed } from '../tasks/taskNumber.ts'
import { LOG_ERROR_RULES } from './errorRules.ts'
import { type Ladder, type LadderFigure, MAX_SPAN, MIN_MISTAKE_GAP, ladderFigure, numberAt, tickLatex } from './ladder.ts'
import { planLogTask } from './logEngine.ts'
import { type LogTask, buildLogTaskFrom } from './tasks.ts'
import { type LogBase, isL, tExpr, termsOf } from './term.ts'

// Bild „Hochzahlen-Leiter“ (M13 Schritt 5c-3c): Jede Leiter wird unabhängig von der Rechnung des Bildes geprüft: Stellen mit
// Math.log aus den Gliedern der Aufgabe, Zahlen an den Pfeilspitzen eingelesen (parse/latex.ts) und an ihrer Stelle verglichen,
// Ergebnis und Rechenweg der Aufgabe, falsche Gleichungen des typischen Fehlers wirklich falsch.

const PER_FAMILY = 400
const tasks: LogTask[] = Array.from({ length: 3 * PER_FAMILY }, (_, i) => buildLogTaskFrom(1, i + 1))
const figures = tasks.map((task) => ({ task, fig: ladderFigure(task) }))
const withFigure = figures.filter((t): t is { task: LogTask; fig: LadderFigure } => t.fig !== null)

const numberOf = (latex: string): number => {
  const p = parseLatex(latex.replace(/\{,\}/g, ','))
  if (!p.ok) throw new Error(`nicht lesbar: ${latex}`)
  return evaluate(p.expr, {})
}
const close = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))
const lnB = (b: LogBase) => (b === 'e' ? 1 : Math.log(b))
// Stelle einer Zahl auf der Leiter, unabhängig von ladder.ts
const posOf = (b: LogBase, x: number) => Math.log(x) / lnB(b)
const numberLatexOf = (v: { n: bigint; d: bigint }) => (v.d === 1n ? `${v.n}` : `${v.n < 0n ? '-' : ''}\\frac{${v.n < 0n ? -v.n : v.n}}{${v.d}}`)
const formulas = (text: string) => [...text.matchAll(/\$([^$]+)\$/g)].map((m) => m[1])

// Glieder der Aufgabe (die Summe bzw. die Hochzahl der Potenz)
function termsOfTask(task: LogTask) {
  const root = task.root
  if (isL(root)) return termsOf(root)
  if (root.k === 'bpow') return termsOf(root.exp)
  throw new Error(task.latex)
}

const allLadders = withFigure.flatMap(({ task, fig }) => fig.ladders.map((l) => ({ task, fig, l })))

describe('Bild „Hochzahlen-Leiter“', () => {
  it('kommt bei fast allen Aufgaben der Stufe 1 vor, nie in den anderen Stufen', () => {
    for (const family of ['werte', 'zahlsumme', 'umkehrzahl'] as const) {
      const own = figures.filter((t) => t.task.family === family)
      const share = own.filter((t) => t.fig !== null).length / own.length
      expect(share, family).toBeGreaterThan(family === 'werte' ? 0.98 : 0.85)
    }
    for (const level of [2, 3, 4, 5] as const) {
      for (let s = 1; s <= 25; s++) {
        expect(ladderFigure(buildLogTaskFrom(level, s))).toBeNull()
        expect(planLogTask({ level, seed: blockSeed('logarithmengesetze', s) }).resultLadder).toBeUndefined()
      }
    }
  })

  it('der geführte Plan hat das Bild der Aufgabe', () => {
    for (let s = 1; s <= 40; s++) {
      const plan = planLogTask({ level: 1, seed: blockSeed('logarithmengesetze', s) })
      expect(plan.resultLadder ?? null).toEqual(ladderFigure(buildLogTaskFrom(1, s)))
    }
  })

  it('Leitern: Stelle 0 dabei, höchstens MAX_SPAN Abschnitte, an jeder ganzen Stelle die Potenz der Basis', () => {
    for (const { task, l } of allLadders) {
      expect(l.lo, task.latex).toBeLessThanOrEqual(0)
      expect(l.hi, task.latex).toBeGreaterThanOrEqual(0)
      expect(l.hi - l.lo, task.latex).toBeGreaterThanOrEqual(2)
      expect(l.hi - l.lo, task.latex).toBeLessThanOrEqual(MAX_SPAN)
      expect(l.ticks.map((t) => t.pos)).toEqual(Array.from({ length: l.hi - l.lo + 1 }, (_, i) => l.lo + i))
      for (const t of l.ticks) {
        const want = l.base === 'e' ? Math.exp(t.pos) : l.base ** t.pos
        expect(close(numberOf(t.latex.replace(/\\,/g, '')), want), `${t.latex} bei ${l.baseLatex}`).toBe(true)
      }
      // alles, was gezeichnet wird, liegt auf der Leiter
      const ps = [...l.rows.flatMap((r) => [r.start, r.length, r.from, r.to]), ...(l.total ? [l.total.to] : [])]
      for (const p of ps) expect(p >= l.lo - 1e-9 && p <= l.hi + 1e-9, `${task.latex}: ${p}`).toBe(true)
    }
    expect(tickLatex(10, -2)).toBe('\\frac{1}{100}')
    expect(tickLatex(10, 4)).toBe('10\\,000')
    expect(tickLatex(10, 5)).toBe('10^{5}')
    expect(tickLatex('e', -1)).toBe('\\frac{1}{e}')
  })

  it('Logarithmen einzeln: je Logarithmus ein Pfeil bis zu seiner Zahl, die Stelle ist der Wert aus dem Rechenweg', () => {
    for (const { task, fig } of withFigure.filter((t) => t.task.family === 'werte')) {
      const rows = fig.ladders.flatMap((l) => l.rows.map((r) => ({ l, r })))
      const logs = termsOfTask(task)
      if (!fig.dropped) expect(rows.length, task.latex).toBe(logs.length)
      for (const { l, r } of rows) {
        expect(l.mode).toBe('count')
        // der Schritt, der diesen Logarithmus ausrechnet
        const step = task.solution.steps.find((s) => s.before === r.label)
        expect(step, `${task.latex}: ${r.label}`).toBeDefined()
        expect(close(r.to, numberOf(step!.correct)), `${task.latex}: ${r.label}`).toBe(true)
        // an der Stelle steht wirklich die Zahl im Logarithmus
        expect(close(numberAt(l.base, r.to), numberOf(r.startTip), 1e-9), `${task.latex}: ${r.startTip}`).toBe(true)
        expect(r.from).toBe(0)
        expect(r.start).toBe(r.to)
      }
    }
  })

  it('Aneinandersetzen: Strecken mit der Zahl davor, Stellen addiert, Zahlen malgenommen, Ende beim Ergebnis', () => {
    for (const { task, fig } of withFigure.filter((t) => t.task.family !== 'werte')) {
      expect(fig.ladders.length).toBe(1)
      const l = fig.ladders[0]
      expect(l.mode).toBe('chain')
      const terms = termsOfTask(task)
      expect(l.rows.length).toBe(terms.length)
      let at = 0
      let product = 1
      terms.forEach((t, i) => {
        const r = l.rows[i]
        const c = ratToNumber(t.c)
        // unabhängig: Länge = c · log_b u bzw. die Zahl selbst
        const own = t.l.k === 'rat' ? c : t.l.k === 'log' && t.l.arg.k === 'num' ? c * posOf(l.base, ratToNumber(t.l.arg.v)) : NaN
        expect(close(r.length, own), `${task.latex}: Glied ${i + 1}`).toBe(true)
        expect(close(r.from, at) && close(r.to, at + own, 1e-9), task.latex).toBe(true)
        at += own
        product *= numberAt(l.base, own)
        // Zahlen an den Spitzen: am Anfang die Zahl im Logarithmus, gestreckt ihre Potenz, aneinander das Produkt
        expect(close(numberAt(l.base, r.start), numberOf(r.startTip), 1e-9), r.startTip).toBe(true)
        expect(close(numberAt(l.base, r.length), numberOf(r.stretchTip), 1e-9), r.stretchTip).toBe(true)
        expect(close(numberOf(r.chainTip), product, 1e-9), `${task.latex}: ${r.chainTip}`).toBe(true)
        expect(r.stretched).toBe(t.l.k !== 'rat' && c !== 1)
      })
      const total = l.total!
      expect(close(total.to, at, 1e-9)).toBe(true)
      expect(close(ratToNumber(total.number), product, 1e-9)).toBe(true)
      // Ergebnis der Aufgabe: beim Zusammenfassen die Stelle, bei der Potenz die Zahl dort
      const result = task.solution.result
      if (task.family === 'zahlsumme') {
        expect(isL(result) && result.k === 'rat', task.latex).toBe(true)
        if (isL(result) && result.k === 'rat') {
          expect(close(total.to, ratToNumber(result.v), 1e-9), task.latex).toBe(true)
          expect(l.endText, task.latex).toContain(`${task.latex} = `)
          expect(l.endText.endsWith(` = ${numberLatexOf(result.v)}$`), `${task.latex}: ${l.endText}`).toBe(true)
        }
      } else {
        // das Ergebnis der Aufgabe (eine Zahl oder ein Bruch) ist die Zahl am Ende der Kette
        expect(close(evaluate(tExpr(result), {}), ratToNumber(total.number), 1e-12), task.latex).toBe(true)
        expect(l.endText).toContain(`${task.latex} = ${total.tip}$`)
      }
    }
  })

  it('Sätze und Namen lassen sich setzen, nichts Unfertiges', () => {
    for (const { task, fig } of withFigure) {
      const texts = [fig.caption, fig.dropped ?? '', fig.mistake?.text ?? '', ...fig.ladders.flatMap((l) => [l.startText, l.endText])]
      const latex = [
        ...(fig.mistake ? [fig.mistake.wrongLatex, ...[...fig.mistake.right, ...fig.mistake.wrong].map((s) => s.tip)] : []),
        ...fig.ladders.flatMap((l) => [...l.ticks.map((t) => t.latex), ...l.rows.flatMap((r) => [r.startLabel, r.label, r.startTip, r.stretchTip, r.chainTip]), ...(l.total ? [l.total.tip] : [])]),
      ]
      for (const text of texts) {
        expect(text, task.latex).not.toMatch(/undefined|NaN|\[object/)
        for (const f of formulas(text)) expect(latexProblem(f), `${task.latex}: ${f}`).toBeNull()
      }
      for (const f of latex) expect(latexProblem(f), `${task.latex}: ${f}`).toBeNull()
    }
  })

  it('Sätze rechnen richtig: jede Gleichung auf allen Seiten gleich, jede genannte Stelle passt zu ihrer Zahl', () => {
    const value = (latex: string) => numberOf(latex.replace(/\\,/g, ''))
    for (const { task, fig } of withFigure) {
      const texts = [
        ...fig.ladders.flatMap((l) => [l.startText, l.endText].map((text) => ({ text, base: l.base }))),
        ...(fig.mistake ? [{ text: fig.mistake.text, base: fig.ladders.find((l) => l.key === fig.mistake!.key)!.base }] : []),
      ]
      for (const { text, base } of texts) {
        for (const f of formulas(text)) {
          const sides = f.split(' = ')
          if (sides.length < 2) continue
          const values = sides.map(value)
          for (const v of values) expect(close(v, values[0], 1e-9), `${task.latex}: ${f}`).toBe(true)
        }
        // „$X$ steht an der Stelle $v$“ und „An der Stelle $v$ steht $X$“
        for (const m of text.matchAll(/\$([^$]+)\$ steht an der Stelle \$([^$]+)\$/g)) {
          expect(close(numberAt(base, value(m[2])), value(m[1].split(' = ')[0]), 1e-9), `${task.latex}: ${m[0]}`).toBe(true)
        }
        for (const m of text.matchAll(/An der Stelle \$([^$]+)\$ steht \$([^$]+)\$/g)) {
          expect(close(numberAt(base, value(m[1])), value(m[2].split(' = ').at(-1)!), 1e-9), `${task.latex}: ${m[0]}`).toBe(true)
        }
      }
      // jeder Satz zum Umdrehen nennt seinen Pfeil, und Zahlen ohne Logarithmus werden erklärt
      for (const l of fig.ladders.filter((x) => x.mode === 'chain')) {
        expect(l.endText).not.toMatch(/^Ein Minus dreht ihn/)
        if (l.rows.some((r) => r.constant)) expect(l.startText, task.latex).toContain('Eine Zahl ohne Logarithmus ist der Pfeil')
        const negative = l.rows.find((r) => !r.constant && r.label.startsWith('-'))
        if (negative) expect(l.endText, task.latex).toContain(`$${negative.label} = `)
      }
    }
  })

  it('typischer Fehler: falsche Gleichung wirklich falsch, richtiges und falsches Ende sichtbar verschieden, Zahlen an ihren Stellen', () => {
    const seen = new Set<string>()
    let count = 0
    for (const { task, fig } of withFigure) {
      const m = fig.mistake
      if (!m) continue
      count++
      seen.add(m.rule)
      expect(LOG_ERROR_RULES.some((r) => r.id === m.rule), m.rule).toBe(true)
      const l = fig.ladders.find((x) => x.key === m.key) as Ladder
      expect(l, task.latex).toBeDefined()
      const rightEnd = m.right.at(-1)!.to
      const wrongEnd = m.wrong.at(-1)!.to
      expect(Math.abs(rightEnd - wrongEnd), task.latex).toBeGreaterThanOrEqual(MIN_MISTAKE_GAP)
      for (const s of [...m.right, ...m.wrong]) {
        expect(s.to >= l.lo - 1e-9 && s.to <= l.hi + 1e-9 && s.from >= l.lo - 1e-9 && s.from <= l.hi + 1e-9, `${task.latex}: ${m.rule}`).toBe(true)
        expect(close(numberAt(l.base, s.to), numberOf(s.tip), 1e-9), `${task.latex}: ${s.tip}`).toBe(true)
      }
      // Pfeile aneinander: jeder beginnt am Ende des vorigen
      for (const segs of [m.right, m.wrong]) segs.forEach((s, i) => expect(s.from).toBe(i === 0 ? 0 : segs[i - 1].to))
      // die falsche Gleichung: linke und rechte Seite verschieden
      const eq = parseLatexEquation(m.wrongLatex.replace(/\{,\}/g, ','))
      expect(eq.ok, m.wrongLatex).toBe(true)
      if (eq.ok && eq.lhs) {
        const [a, b] = [evaluate(eq.lhs, {}), evaluate(eq.rhs, {})]
        expect(Number.isFinite(a) && Number.isFinite(b) && !close(a, b, 1e-6), `${task.latex}: ${m.wrongLatex}`).toBe(true)
        // die linke Seite ist das richtige Ende der Pfeile, die rechte Seite das falsche (beim Ausrechnen: die Stellen)
        if (m.rule.startsWith('log-wert')) {
          expect(close(a, rightEnd, 1e-9) && close(b, wrongEnd, 1e-9), m.wrongLatex).toBe(true)
        } else if (m.rule.startsWith('log-zus')) {
          expect(close(posOf(l.base, numberAt(l.base, rightEnd)), a, 1e-9), m.wrongLatex).toBe(true)
          expect(close(b, wrongEnd, 1e-9), m.wrongLatex).toBe(true)
        } else {
          expect(close(a, numberAt(l.base, rightEnd), 1e-9) && close(b, numberAt(l.base, wrongEnd), 1e-9), m.wrongLatex).toBe(true)
        }
      }
    }
    expect(count / withFigure.length).toBeGreaterThan(0.85)
    for (const rule of ['log-zus-summe', 'log-auf-summe', 'log-zus-minus', 'log-auf-minus', 'log-wert-minus', 'log-wert-wurzel', 'log-wert-kehrwert', 'log-wert-verzaehlt']) {
      expect(seen.has(rule), rule).toBe(true)
    }
  })

  it('Lernkarten: Beispiele der Stufe 1 mit Bild, „Produkt und Bruch“ und „Potenz und Logarithmus“ zeigen „Plus statt mal“', () => {
    const level1 = LOG_CARD_LIST.flatMap((c) => c.examples.map((e) => ({ card: c.id, e }))).filter(({ e }) => 'logs' in e && e.logs.level === 1)
    expect(level1.length).toBeGreaterThanOrEqual(4)
    for (const { e } of level1) {
      if (!('logs' in e)) continue
      const plan = planLogTask({ level: 1, seed: blockSeed('logarithmengesetze', e.logs.seed) }, undefined, e.logs.family)
      expect(plan.resultLadder, JSON.stringify(e)).toBeDefined()
    }
    const ruleOf = (card: string) => {
      const ex = level1.find((x) => x.card === card)!.e
      if (!('logs' in ex)) return undefined
      return planLogTask({ level: 1, seed: blockSeed('logarithmengesetze', ex.logs.seed) }, undefined, ex.logs.family).resultLadder?.mistake?.rule
    }
    expect(ruleOf('log-produkt')).toBe('log-zus-summe')
    expect(ruleOf('log-umkehr')).toBe('log-auf-summe')
  })
})
