import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { cardById } from '../explain/cards.ts'
import { FUNCTION_CARD_LIST } from '../explain/functionCards.ts'
import { parseRichText } from '../explain/richText.ts'
import { parseLatex } from '../parse/latex.ts'
import { type Rational, rat, ratAbs, ratAdd, ratDiv, ratMul, ratNeg, ratPowInt, ratRoot, ratSign, ratSub, ratToNumber } from '../rational.ts'
import { LEVELS, type Level, blockSeed } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { type DomainTask, buildDomainTask } from './domainTasks.ts'
import { hasFunctionFreeTask, planFunctionTask, prepareFunctionFree } from './functionEngine.ts'
import { DOMAIN_ERROR_IDS, FUNCTION_ERROR_RULES } from './functionErrorRules.ts'
import { type IntervalSet, inSet, ptNum, samplesIn, setLatex } from './interval.ts'
import { inequalityLatex } from './signChart.ts'

// Baustein „Definitionsbereich und Wertemenge“ (M13 Schritt 5a-3): Jeder Definitionsbereich und jede Lösung einer Bedingung
// wird mit Kommazahlen an der angezeigten Funktion nachgerechnet (innen, außen, dicht an jeder Grenze, ganze Grenzen genau),
// jede Wertemenge an Werten der Funktion; jede falsche Antwort stammt aus einem Fehler des Katalogs und ist nie dieselbe
// Menge; die Abwechslung erfüllt die Kennzahlen aus docs/PLAN-M2b.md.

const cache = new Map<Level, DomainTask[]>()
function tasks(level: Level): DomainTask[] {
  let list = cache.get(level)
  if (!list) {
    list = Array.from({ length: 200 }, (_, i) => buildDomainTask({ level, seed: blockSeed('bereiche', i + 1) }))
    cache.set(level, list)
  }
  return list
}

const at = (e: Expr, x: number) => evaluate(e, { x })
// ±∞ ist ein zu großer Wert (e hoch eine riesige Zahl), aber definiert; nicht definiert gibt NaN
const defined = (e: Expr, x: number) => !Number.isNaN(at(e, x))

// Stellen zum Prüfen: Raster, Grenzen der Menge und dicht daneben
function probes(sets: readonly IntervalSet[]): { readonly x: number; readonly exact: boolean }[] {
  const out = Array.from({ length: 900 }, (_, k) => ({ x: -45 + k * 0.1 + 0.0137, exact: false }))
  for (const s of sets) {
    for (const i of s) {
      for (const p of [i.lo, i.hi]) {
        if (p.kind === 'inf') continue
        const v = ptNum(p)
        const eps = 1e-6 * Math.max(1, Math.abs(v))
        out.push({ x: v - eps, exact: false }, { x: v + eps, exact: false })
        // ganze Zahlen genau: Dort rechnen Kommazahlen exakt (Wurzel aus 0 gibt es, Logarithmus von 0 nicht)
        if (p.kind === 'rat' && p.r.d === 1n) out.push({ x: Number(p.r.n), exact: true })
      }
    }
    out.push(...samplesIn(s, 4).map((x) => ({ x, exact: false })))
  }
  return out
}

// Stellen dicht im Definitionsbereich: endliche Stücke gleichmäßig (mit geschlossenen Enden), zu ±∞ und zu offenen
// Grenzen hin immer dichter (Abstände 10^-9 bis 10^6)
function dense(D: IntervalSet): number[] {
  // Abstände 10^-15 bis 10^300: Auch Grenzwerte, denen sich f nur logarithmisch nähert, kommen nah genug
  const steps = Array.from({ length: 1261 }, (_, k) => 10 ** (-15 + k * 0.25))
  const out: number[] = []
  for (const i of D) {
    const lo = ptNum(i.lo)
    const hi = ptNum(i.hi)
    if (i.loIn) out.push(lo)
    if (i.hiIn) out.push(hi)
    const sLo = Math.max(1, Math.abs(lo))
    const sHi = Math.max(1, Math.abs(hi))
    if (Number.isFinite(lo) && Number.isFinite(hi)) {
      for (let k = 1; k < 400; k++) out.push(lo + ((hi - lo) * k) / 400)
      for (const d of steps) if (d * Math.max(sLo, sHi) < (hi - lo) / 2) out.push(lo + d * sLo, hi - d * sHi)
    } else if (Number.isFinite(lo)) for (const d of steps) out.push(lo + d * sLo)
    else if (Number.isFinite(hi)) for (const d of steps) out.push(hi - d * sHi)
    else for (const d of steps) out.push(d, -d)
  }
  return out
}

// Wert eines Terms an einer Stelle, die ein Bruch ist, genau (für Prüfungen genau an einer Grenze wie x = 1/3); 'undef', wo
// er nicht definiert ist; null, wo das Ergebnis keine rationale Zahl ist (dann zählt die Kommazahl)
function exactAt(e: Expr, x: Rational): Rational | 'undef' | null {
  const all = (es: readonly Expr[]) => {
    const vs = es.map((f) => exactAt(f, x))
    return vs.includes('undef') ? 'undef' : vs.includes(null) ? null : (vs as Rational[])
  }
  switch (e.kind) {
    case 'num':
      return e.value
    case 'var':
      if (e.tool?.kind === 'abs') {
        const v = exactAt(e.tool.body, x)
        return v === null || v === 'undef' ? v : ratAbs(v)
      }
      return e.name === 'x' ? x : null
    case 'add': {
      const vs = all(e.terms)
      return Array.isArray(vs) ? vs.reduce((a, b) => ratAdd(a, b), rat(0)) : vs
    }
    case 'mul': {
      const vs = all(e.factors)
      return Array.isArray(vs) ? vs.reduce((a, b) => ratMul(a, b), rat(1)) : vs
    }
    case 'neg': {
      const v = exactAt(e.arg, x)
      return v === null || v === 'undef' ? v : ratNeg(v)
    }
    case 'div': {
      const vs = all([e.num, e.den])
      if (!Array.isArray(vs)) return vs
      return ratSign(vs[1]) === 0 ? 'undef' : ratDiv(vs[0], vs[1])
    }
    case 'pow': {
      const b = exactAt(e.base, x)
      const k = e.exp.kind === 'num' ? e.exp.value : null
      if (b === 'undef') return 'undef'
      if (e.base.kind === 'const' && e.base.name === 'e') {
        const a = exactAt(e.exp, x)
        return a === 'undef' ? 'undef' : a !== null && ratSign(a) === 0 ? rat(1) : null
      }
      return b !== null && k && k.d === 1n ? ratPowInt(b, k.n) : null
    }
    case 'root': {
      const a = exactAt(e.arg, x)
      if (a === null || a === 'undef') return a
      if (ratSign(a) < 0) return 'undef'
      return ratRoot(a, e.index)
    }
    case 'fn': {
      const a = exactAt(e.arg, x)
      if (a === null || a === 'undef') return a
      if (e.name !== 'ln') return null
      if (ratSign(a) <= 0) return 'undef'
      return ratSign(ratSub(a, rat(1))) === 0 ? rat(0) : null
    }
    default:
      return null
  }
}

// Liste von Bedingungen aus einer Antwort („$ {x + 2 \ge 0}$ und $ {5 - x > 0}$“) als Prüfungen an einer Stelle: Term
// definiert und Bedingung erfüllt
const REL = /\\ge|\\le|\\ne|>|</
function conditionsOf(content: string): ((x: number, exact?: Rational) => boolean)[] {
  return parseRichText(content)
    .flat()
    .filter((seg) => seg.kind === 'math')
    .map((seg) => {
      const latex = seg.latex.trim().replace(/^\{|\}$/g, '')
      const m = REL.exec(latex)
      if (!m) throw new Error(`Keine Bedingung: ${latex}`)
      const lhs = parseLatex(latex.slice(0, m.index).trim())
      const rhs = Number(latex.slice(m.index + m[0].length).trim())
      if (!lhs.ok || !Number.isFinite(rhs)) throw new Error(`Nicht lesbar: ${latex}`)
      const rel = m[0] === '\\ge' ? 'ge' : m[0] === '\\le' ? 'le' : m[0] === '\\ne' ? 'ne' : m[0] === '>' ? 'gt' : 'lt'
      const expr = lhs.expr
      return (x: number, exact?: Rational) => {
        const e = exact ? exactAt(expr, exact) : null
        if (e === 'undef') return false
        if (e !== null) return holds(rel, ratToNumber(ratSub(e, rat(rhs))))
        const v = evaluate(expr, { x })
        return Number.isFinite(v) && holds(rel, v - rhs)
      }
    })
}

// gehört der Bruch r zur Menge? (an rationalen Grenzen genau)
const inSetExact = (s: IntervalSet, r: Rational) =>
  s.some((i) => {
    const cmp = (p: (typeof i)['lo']) => (p.kind === 'rat' ? ratSign(ratSub(r, p.r)) : p.kind === 'inf' ? -p.sign : Math.sign(ratToNumber(r) - ptNum(p)))
    const lo = cmp(i.lo)
    const hi = cmp(i.hi)
    return (lo > 0 || (lo === 0 && i.loIn)) && (hi < 0 || (hi === 0 && i.hiIn))
  })

const holds = (rel: string, v: number) => (rel === 'gt' ? v > 0 : rel === 'ge' ? v >= 0 : rel === 'lt' ? v < 0 : rel === 'le' ? v <= 0 : v !== 0)

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\+ -|- -/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind !== 'math') continue
    expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
  }
}

describe.each(LEVELS)('Stufe %i', (level) => {
  it('Definitionsbereich: an jeder Prüfstelle genau dort definiert, wo die Antwort es sagt', () => {
    let checked = 0
    for (const t of tasks(level)) {
      for (const { x } of probes([t.domain])) {
        const want = inSet(t.domain, x)
        // Wertemenge: dicht an einer Polstelle wird e hoch eine riesige Zahl zu groß für Kommazahlen (der Bereich selbst ist in
        // inverseTasks.test.ts geprüft)
        if (t.kind === 'wertemenge' && want && !defined(t.expr, x) && t.domain.some((i) => [i.lo, i.hi].some((p) => p.kind !== 'inf' && Math.abs(ptNum(p) - x) < 1e-4))) continue
        if (defined(t.expr, x) !== want) expect.fail(`${t.functionLatex} bei x = ${x}: ${t.resultLatex}`)
        checked++
      }
    }
    expect(checked).toBeGreaterThan(150000)
  })

  it('jede Bedingung: Lösung an jeder Prüfstelle wie die Rechnung mit Kommazahlen', () => {
    for (const t of tasks(level).filter((t) => t.kind === 'definition')) {
      expect(t.conditions.length).toBeGreaterThan(0)
      for (const c of t.conditions) {
        const rhs = ratToNumber(c.rhs)
        for (const { x, exact } of probes([c.set])) {
          const v = at(c.lhs, x)
          // nur, wo der Term der Bedingung definiert ist (sonst sagt eine innere Bedingung nein)
          if (!Number.isFinite(v)) continue
          const want = holds(c.rel, v - rhs)
          // dicht an einer Grenze kann die Kommazahl auf die falsche Seite runden; genau an ganzen Grenzen nicht
          if (!exact && Math.abs(v - rhs) < 1e-9) continue
          if (inSet(c.set, x) !== want) expect.fail(`${t.functionLatex}: ${c.latex} bei x = ${x}, Lösung ${inequalityLatex(c.set)}`)
        }
      }
    }
  })

  it('Definitionsbereich ist der Schnitt der Lösungen; Bild „Zahlengerade“ passt', () => {
    for (const t of tasks(level).filter((t) => t.kind === 'definition')) {
      for (const { x } of probes([t.domain, ...t.conditions.map((c) => c.set)])) {
        expect(inSet(t.domain, x), `${t.functionLatex} bei ${x}`).toBe(t.conditions.every((c) => inSet(c.set, x)))
      }
      const fig = t.resultSets!
      expect(fig, t.functionLatex).toBeDefined()
      const result = fig.rows.at(-1)!
      expect(result.result).toBe(true)
      expect(fig.rows.length).toBe(t.conditions.length === 1 ? 1 : t.conditions.length + 1)
      // je Stück zwischen den Stellen: markiert genau dann, wenn eine Stelle darin zu D gehört
      const pts = fig.points.length
      expect(result.segments.length).toBe(pts + 1)
      expect(result.segments.some(Boolean)).toBe(true)
    }
  })

  it('Antworten: genau eine richtige, falsche aus dem Katalog, nie gleich der richtigen', () => {
    const ids = new Set(FUNCTION_ERROR_RULES.map((r) => r.id))
    for (const t of tasks(level)) {
      expect(t.steps.length, t.functionLatex).toBeGreaterThan(0)
      for (const s of t.steps) {
        expect(s.choices.length, `${t.functionLatex} ${s.id}`).toBeGreaterThanOrEqual(3)
        expect(s.choices.filter((c) => c.correct).length).toBe(1)
        const contents = s.choices.map((c) => c.content)
        expect(new Set(contents).size, `${t.functionLatex} ${s.id}`).toBe(contents.length)
        for (const c of s.choices) {
          if (c.correct) continue
          expect(c.errorRuleId && (ids.has(c.errorRuleId) || c.errorRuleId.startsWith('lim-')), `${s.id}: ${c.errorRuleId}`).toBeTruthy()
        }
      }
      // Ergebnis = richtige Antwort des letzten Schritts zum Definitionsbereich bzw. zur Wertemenge
      if (t.kind === 'definition') expect(t.steps.at(-1)!.choices.find((c) => c.correct)!.content).toBe(`$D_f = ${setLatex(t.domain)}$`)
      else expect(t.steps.at(-1)!.choices.find((c) => c.correct)!.content).toBe(`$W_f = ${setLatex(t.range!)}$`)
    }
  })

  it('Lösen einer Bedingung: Antwort ist ihre Lösungsmenge als Ungleichung', () => {
    for (const t of tasks(level).filter((t) => t.kind === 'definition')) {
      for (const s of t.steps.filter((s) => s.id.startsWith('loesen-'))) {
        const k = Number(s.id.slice(7)) - 1
        expect(s.choices.find((c) => c.correct)!.content).toBe(`$${inequalityLatex(t.conditions[k].set)}$`)
      }
    }
  })

  it('Wertemenge: Werte der Funktion liegen darin, der Definitionsbereich stimmt', () => {
    const ranged = tasks(level).filter((t) => t.kind === 'wertemenge')
    expect(ranged.length, 'Anteil der Wertemenge').toBeGreaterThan(50)
    for (const t of ranged) {
      const W = t.range!
      for (const x of samplesIn(t.domain, 6)) {
        const y = at(t.expr, x)
        expect(Number.isFinite(y), `${t.functionLatex} bei ${x}`).toBe(true)
        const tol = 1e-6 * Math.max(1, Math.abs(y))
        expect(inSet(W, y) || inSet(W, y + tol) || inSet(W, y - tol), `${t.functionLatex}: f(${x}) = ${y}, ${t.resultLatex}`).toBe(true)
      }
    }
  })

  it('Wertemenge nicht zu groß: Werte kommen jeder Grenze beliebig nah, geschlossene Grenzen werden angenommen', () => {
    for (const t of tasks(level).filter((t) => t.kind === 'wertemenge')) {
      const W = t.range!
      const ys = dense(t.domain).map((x) => at(t.expr, x)).filter((y) => Number.isFinite(y))
      const big = Math.max(1, ...W.flatMap((i) => [i.lo, i.hi]).filter((p) => p.kind !== 'inf').map((p) => Math.abs(ptNum(p)))) + 2
      for (const i of W) {
        const inside = ys.filter((y) => inSet([i], y) || inSet([i], y + 1e-9 * Math.max(1, Math.abs(y))) || inSet([i], y - 1e-9 * Math.max(1, Math.abs(y))))
        expect(inside.length, `${t.functionLatex}: ${t.resultLatex}`).toBeGreaterThan(0)
        const lo = Math.min(...inside)
        const hi = Math.max(...inside)
        if (i.lo.kind === 'inf') expect(lo, `${t.functionLatex}: nach unten unbeschränkt`).toBeLessThan(-big)
        else expect(lo - ptNum(i.lo), `${t.functionLatex}: untere Grenze ${t.resultLatex}`).toBeLessThan(0.25 * Math.max(1, Math.abs(ptNum(i.lo))))
        if (i.hi.kind === 'inf') expect(hi, `${t.functionLatex}: nach oben unbeschränkt`).toBeGreaterThan(big)
        else expect(ptNum(i.hi) - hi, `${t.functionLatex}: obere Grenze ${t.resultLatex}`).toBeLessThan(0.25 * Math.max(1, Math.abs(ptNum(i.hi))))
        for (const [p, closed] of [[i.lo, i.loIn], [i.hi, i.hiIn]] as const) {
          if (closed) expect(ys.some((y) => Math.abs(y - ptNum(p)) < 1e-9 * Math.max(1, Math.abs(y))), `${t.functionLatex}: ${t.resultLatex} wird angenommen`).toBe(true)
        }
      }
    }
  })

  it('Bedingungen: die richtige Liste beschreibt genau D_f, jede falsche eine andere Menge (nachgerechnet an den Formeln)', () => {
    let lists = 0
    for (const t of tasks(level).filter((t) => t.kind === 'definition')) {
      const step = t.steps.find((s) => s.id === 'bedingungen' || s.id === 'bedingung')!
      const sets = [t.domain, ...t.conditions.map((c) => c.set)]
      // dicht an einer Grenze rundet die Kommazahl manchmal auf die falsche Seite: dort nur die genauen Grenzen selbst
      const xs = probes(sets).filter((p) => t.conditions.every((c) => Math.abs(at(c.lhs, p.x) - ratToNumber(c.rhs)) > 1e-9 || !Number.isFinite(at(c.lhs, p.x))))
      const exact = sets.flatMap((s2) => s2.flatMap((i) => [i.lo, i.hi])).flatMap((p) => (p.kind === 'rat' ? [p.r] : []))
      // Grenzen wie ln 2 oder e²: Dort lässt sich mit Kommazahlen nicht entscheiden; eine falsche Liste, die sich nur dort
      // unterscheidet (≥ statt >), prüft die Engine exakt (usable in domainTasks.ts)
      const irrational = sets.some((s2) => s2.some((i) => [i.lo, i.hi].some((p) => p.kind === 'ln' || p.kind === 'exp')))
      for (const c of step.choices) {
        const conds = conditionsOf(c.content)
        const differs = xs.some(({ x }) => conds.every((d) => d(x)) !== inSet(t.domain, x)) || exact.some((r) => conds.every((d) => d(ratToNumber(r), r)) !== inSetExact(t.domain, r))
        if (c.correct) expect(differs, `${t.functionLatex}: ${c.content}`).toBe(false)
        else if (!irrational) expect(differs, `${t.functionLatex}: ${c.content}`).toBe(true)
        lists++
      }
    }
    expect(lists).toBeGreaterThan(100)
  })

  it('„Nullstelle des Nenners mit falschem Vorzeichen“ nur bei Nennern', () => {
    for (const t of tasks(level).filter((t) => t.kind === 'definition')) {
      for (const s of t.steps.filter((s) => s.id.startsWith('loesen-'))) {
        const kind = t.conditions[Number(s.id.slice(7)) - 1].kind
        if (s.choices.some((c) => c.errorRuleId === 'fkt-dom-zero-sign')) expect(kind, `${t.functionLatex} ${s.id}`).toBe('den')
      }
      if (t.conditions.length === 1 && t.conditions[0].kind !== 'den') {
        for (const s of t.steps) expect(s.choices.some((c) => c.errorRuleId === 'fkt-dom-zero-sign'), `${t.functionLatex} ${s.id}`).toBe(false)
      }
    }
  })

  it('Texte lesbar: Aufgabe, Fragen, Antworten, Erklärungen', () => {
    for (const t of tasks(level)) {
      expect(latexProblem(t.functionLatex, { checkUgly: false }), t.functionLatex).toBeNull()
      expect(t.functionLatex).not.toMatch(/\\cdot \\frac|\{\\frac\{[^}]*\}\{[^}]*\}\}\{/)
      for (const s of t.steps) {
        expectRenderable(s.question, `${t.functionLatex} ${s.id}`)
        expectRenderable(s.explanation.detailed, `${t.functionLatex} ${s.id}`)
        expectRenderable(s.explanation.short, `${t.functionLatex} ${s.id}`)
        expectRenderable(s.hint, `${t.functionLatex} ${s.id}`)
        for (const c of s.choices) expectRenderable(c.content, `${t.functionLatex} ${s.id}`)
      }
      if (t.resultSets) for (const row of t.resultSets.rows) expect(latexProblem(row.label, { checkUgly: false }), row.label).toBeNull()
    }
  })

  it('Abwechslung: mindestens 100 Formen unter 200 Aufgaben, keine über 3 %', () => {
    const stats = varietyStats(tasks(level).map((t) => t.form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})

describe('Fehler und Lernkarten', () => {
  it('jeder neue Fehler kommt in Aufgaben vor und steht auf einer Karte; jede Karte der Aufgaben gibt es', () => {
    const used = new Set(LEVELS.flatMap((level) => tasks(level).flatMap((t) => t.steps.flatMap((s) => s.choices.map((c) => c.errorRuleId)))))
    const onCards = new Set(FUNCTION_CARD_LIST.flatMap((c) => c.errors))
    for (const id of DOMAIN_ERROR_IDS) {
      expect(used.has(id), id).toBe(true)
      expect(onCards.has(id), id).toBe(true)
    }
    // auch Karten aus „Grenzwerte“ (Verhalten an den Rändern, Stufe 4)
    for (const level of LEVELS) for (const t of tasks(level)) for (const id of t.cards) expect(cardById(id), id).toBeDefined()
  })

  it('Beispiele der Karten bauen eine Aufgabe ihrer Art', () => {
    let count = 0
    for (const card of FUNCTION_CARD_LIST) {
      for (const e of card.examples) {
        if (!('fkt' in e) || e.fkt.family !== 'bereiche') continue
        const t = buildDomainTask({ level: e.fkt.level, seed: blockSeed('bereiche', e.fkt.seed) }, e.fkt.kind)
        expect(t.kind, card.id).toBe(e.fkt.kind)
        count++
      }
    }
    expect(count).toBeGreaterThanOrEqual(5)
  })

  it('im freien Modus geführt: hasFunctionFreeTask sagt nein, nur die Umkehrfunktion hat eine Eingabe', () => {
    for (const level of LEVELS) {
      expect(hasFunctionFreeTask({ level, seed: blockSeed('bereiche', 5) })).toBe(false)
      expect(hasFunctionFreeTask({ level, seed: blockSeed('umkehr', 5) })).toBe(true)
      expect(() => prepareFunctionFree({ level, seed: blockSeed('bereiche', 5) })).toThrow()
      expect(planFunctionTask({ level, seed: blockSeed('bereiche', 5) }).steps.length).toBeGreaterThan(0)
    }
  })

  it('dieselbe Nummer baut dieselbe Aufgabe', () => {
    for (const level of LEVELS) {
      const a = buildDomainTask({ level, seed: blockSeed('bereiche', 77) })
      const b = buildDomainTask({ level, seed: blockSeed('bereiche', 77) })
      expect(b.functionLatex).toBe(a.functionLatex)
      expect(b.steps.map((s) => s.choices.map((c) => c.content))).toEqual(a.steps.map((s) => s.choices.map((c) => c.content)))
    }
  })
})
