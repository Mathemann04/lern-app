import { derive } from '../derive/derive.ts'
import { wrongAnswers } from '../derive/errorRules.ts'
import { simplify } from '../expr/display.ts'
import { evaluate } from '../expr/evaluate.ts'
import { toLatex } from '../expr/print.ts'
import { type Expr, div, mul } from '../expr/types.ts'
import type { Choice, GuidedStep } from '../guided/types.ts'
import { type Explanation, explainError } from '../explain/texts.ts'
import type { Rng } from '../random/rng.ts'
import { ONE as ONE_R, type Rational, ratToNumber } from '../rational.ts'
import { type ValueFault, valueAt } from './exact.ts'
import { limitErrorRule } from './limitErrorRules.ts'
import { type Coef, type Series, cDiv, cEq, cIsZero, cNeg, cNumber, cRat, coefExpr, derivAt } from './series.ts'

// Gemeinsame Teile der Grenzwert-Baukästen (M13 Schritt 3a): Schritt mit Auswahl, Schreibweisen, L'Hospital Schritt für
// Schritt mit den Werten aus der Reihe (series.ts) und falschen Antworten aus den Fehlerregeln.

export const LIM_CARD = {
  einsetzen: 'lim-einsetzen',
  kuerzen: 'lim-kuerzen',
  hospital: 'lim-hospital',
  unendlich: 'lim-unendlich',
  produkt: 'lim-produkt',
  potenz: 'lim-potenz',
  einseitig: 'lim-einseitig',
  parameter: 'lim-parameter',
} as const

export const math = (latex: string) => `$${latex}$`
export const tex = (e: Expr) => toLatex(e)
export const shown = (e: Expr) => toLatex(simplify(e))
export const fracLatex = (f: Expr, g: Expr) => `\\frac{${toLatex(f)}}{${toLatex(g)}}`
// Bruch nach dem Ableiten: Nenner 1 fällt weg
const isOneExpr = (e: Expr) => e.kind === 'num' && e.value.n === 1n && e.value.d === 1n
export const quotLatex = (f: Expr, g: Expr) => (isOneExpr(g) ? toLatex(f) : fracLatex(f, g))
export const valueLatex = (c: Coef) => toLatex(coefExpr(c))
export const ratLatex = (r: Rational) => valueLatex(cRat(r))

// Stelle: Zahl (auch mit Seite) oder +∞
export type Point = { readonly kind: 'at'; readonly a: Rational; readonly side?: '-' | '+' } | { readonly kind: 'inf' }
export type AtPoint = Extract<Point, { kind: 'at' }>
export const at = (a: Rational, side?: '-' | '+'): AtPoint => ({ kind: 'at', a, ...(side ? { side } : {}) })
export const INF: Point = { kind: 'inf' }
export function toLatexPoint(p: Point): string {
  if (p.kind === 'inf') return '\\infty'
  return `${ratLatex(p.a)}${p.side ? `^${p.side}` : ''}`
}
export const limOf = (p: Point) => `\\lim_{x \\to ${toLatexPoint(p)}}`
export const pointText = (p: Point) => (p.kind === 'inf' ? 'für $x \\to \\infty$' : `bei $x = ${ratLatex(p.a)}$`)

export type Wrong = { readonly content: string; readonly rule: string; readonly why?: Explanation }

export type StepSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly correct: string
  readonly wrongs: readonly Wrong[]
  readonly hint: string
  readonly explanation: Explanation
  readonly established?: readonly string[]
  readonly cards: readonly string[]
}

// Schritt mit Auswahl: richtige Antwort und höchstens drei falsche ohne Doppelte
export function choiceStep(rng: Rng, s: StepSpec): GuidedStep {
  const seen = new Set([s.correct])
  const wrongs: Wrong[] = []
  for (const w of s.wrongs) {
    if (seen.has(w.content) || wrongs.length >= 3) continue
    seen.add(w.content)
    wrongs.push(w)
  }
  const choices: Choice[] = [
    { id: 'richtig', content: s.correct, correct: true },
    ...wrongs.map((w, i) => ({ id: `falsch-${i + 1}`, content: w.content, correct: false, errorRuleId: w.rule, whyWrong: w.why ?? limitErrorRule(w.rule).why })),
  ]
  return {
    id: s.id,
    title: s.title,
    question: s.question,
    choices: rng.shuffle(choices),
    hint: s.hint,
    explanation: s.explanation,
    ...(s.established ? { established: s.established } : {}),
    cards: s.cards,
  }
}

// ---------------------------------------------------------------- numerische Vergleiche

// Stellen nahe an a (beidseitig, außer bei einseitigen Grenzwerten und ∞), an denen Brüche verglichen werden
export function samplePoints(p: Point): number[] {
  if (p.kind === 'inf') return [3.7, 6.1, 9.3, 14.2]
  const a = ratToNumber(p.a)
  const offs = [0.31, 0.47, 0.73, 0.19]
  return p.side === '-' ? offs.map((o) => a - o) : p.side === '+' ? offs.map((o) => a + o) : [a + 0.31, a - 0.47, a + 0.73, a - 0.19]
}

const ratio = (f: Expr, g: Expr, x: number) => evaluate(f, { x }) / evaluate(g, { x })

// Unterscheiden sich zwei Brüche an den Vergleichsstellen deutlich?
export function differentFractions(a: readonly [Expr, Expr], b: readonly [Expr, Expr], pts: readonly number[]): boolean {
  let compared = 0
  for (const x of pts) {
    const u = ratio(a[0], a[1], x)
    const v = ratio(b[0], b[1], x)
    if (!Number.isFinite(u) || !Number.isFinite(v)) continue
    compared++
    if (Math.abs(u - v) > 1e-6 * Math.max(1, Math.abs(u), Math.abs(v))) return true
  }
  return compared === 0
}

// ---------------------------------------------------------------- Einsetzen: welche Form?

export type FormKind = 'zeroZero' | 'infInf'

// „Setze ein: Was steht da?“ bei einer unbestimmten Form; again: nach einer Ableitung („noch einmal L'Hospital“)
// result: was am Ende herauskommt (0, „existiert nicht“, +∞); falsche Antworten, die genau das behaupten, fallen weg
// (sonst wäre eine „falsche“ Antwort im Ergebnis richtig, nur falsch begründet)
export type FormResult = 'zero' | 'one' | 'none' | 'plusInf' | 'other'
// Ergebnis eines endlichen Grenzwerts für die Formschritte (seit M13 Schritt 3c auch 1: dann fällt „0/0 = 1“ weg)
export const formResultOf = (v: Coef): FormResult => (cIsZero(v) ? 'zero' : cEq(v, cRat(ONE_R)) ? 'one' : 'other')
export function indeterminateStep(rng: Rng, o: { id: string; title: string; p: Point; kind: FormKind; again?: boolean; method: string; card: string; values?: string; result?: FormResult }): GuidedStep {
  const zero = o.kind === 'zeroZero'
  const form = zero ? '\\frac{0}{0}' : '\\frac{\\infty}{\\infty}'
  const next = o.again ? "noch einmal L'Hospital" : o.method
  const wrongs: Wrong[] = zero
    ? [
        ...(o.result === 'one' ? [] : [{ content: `${math('\\frac{0}{0} = 1')}, der Grenzwert ist 1`, rule: 'lim-zero-zero-one' }]),
        ...(o.result === 'zero' ? [] : [{ content: 'Der Zähler wird 0, also ist der Grenzwert 0', rule: 'lim-zero-num' }]),
        ...(o.result === 'none' ? [] : [{ content: 'Der Nenner wird 0, also existiert der Grenzwert nicht', rule: 'lim-zero-den' }]),
      ]
    : [
        ...(o.result === 'one' ? [] : [{ content: `${math('\\frac{\\infty}{\\infty} = 1')}, der Grenzwert ist 1`, rule: 'lim-inf-over-inf-one' }]),
        ...(o.result === 'plusInf' ? [] : [{ content: 'Der Zähler wächst schneller, der Grenzwert ist $\\infty$', rule: 'lim-growth-order' }]),
        ...(o.result === 'zero' ? [] : [{ content: 'Der Nenner wächst über alle Grenzen, also ist der Grenzwert 0', rule: 'lim-growth-order' }]),
      ]
  return choiceStep(rng, {
    id: o.id,
    title: o.title,
    question: o.p.kind === 'inf' ? 'Was streben Zähler und Nenner für $x \\to \\infty$ an?' : `Setze $x = ${ratLatex(o.p.a)}$ ein. Was steht da?`,
    correct: `${math(form)}, unbestimmt: ${next}`,
    wrongs,
    hint: zero ? 'Setze die Stelle in Zähler und Nenner getrennt ein. Werden beide 0, ist die Form unbestimmt.' : 'Welchen Wert streben Zähler und Nenner für große $x$ an?',
    explanation: {
      detailed: `${o.values ? `${o.values} ` : ''}Es steht ${math(form)} da. Das ist **unbestimmt**: Der Grenzwert kann jede Zahl sein, je nachdem, wie schnell Zähler und Nenner ${zero ? 'gegen 0 gehen' : 'wachsen'}. Darum: ${next}.`,
      short: `${math(form)} ist unbestimmt: ${next}.`,
    },
    cards: [o.card],
  })
}

// ---------------------------------------------------------------- L'Hospital: Zähler und Nenner getrennt ableiten

export const deriv = (e: Expr): Expr => simplify(derive(e).result)

export function derivStep(rng: Rng, o: { id: string; title: string; p: Point; f: Expr; g: Expr; F: Expr; G: Expr; card: string; extraWrongs?: readonly Wrong[] }): GuidedStep {
  const pts = samplePoints(o.p)
  const right: [Expr, Expr] = [o.F, o.G]
  const candidates: { pair: [Expr, Expr] | null; content: string; rule: string; why?: Explanation }[] = []
  // Quotientenregel auf den ganzen Bruch
  const q = deriv(div(o.f, o.g))
  candidates.push({ pair: [q, mulOne()], content: math(toLatex(q)), rule: 'lim-quotient-rule' })
  // Fehler beim Ableiten des Zählers bzw. des Nenners (aus „Ableiten“)
  for (const [side, e] of [['f', o.f], ['g', o.g]] as const) {
    for (const wa of wrongAnswers(e).slice(0, 3)) {
      const w = simplify(wa.result)
      const pair: [Expr, Expr] = side === 'f' ? [w, o.G] : [o.F, w]
      candidates.push({ pair, content: math(quotLatex(pair[0], pair[1])), rule: wa.errorRule.id, why: explainError(wa) })
    }
  }
  candidates.push({ pair: [o.F, o.g], content: math(quotLatex(o.F, o.g)), rule: 'lim-only-numerator' })
  const wrongs: Wrong[] = [...(o.extraWrongs ?? [])]
  const kept: [Expr, Expr][] = [right]
  // Reihenfolge: Quotientenregel, ein Fehler aus „Ableiten“ und „nur oben abgeleitet“ (abwechselnd vorn), dann der Rest
  const derived = rng.shuffle(candidates.slice(1, -1))
  const onlyTop = candidates[candidates.length - 1]
  const order = rng.chance(0.5) ? [candidates[0], onlyTop, ...derived] : [candidates[0], ...derived.slice(0, 1), onlyTop, ...derived.slice(1)]
  for (const c of order) {
    if (!c.pair || kept.some((k) => !differentFractions(k, c.pair!, pts))) continue
    kept.push(c.pair)
    wrongs.push({ content: c.content, rule: c.rule, ...(c.why ? { why: c.why } : {}) })
  }
  const lim = limOf(o.p)
  return choiceStep(rng, {
    id: o.id,
    title: o.title,
    question: "Leite Zähler und Nenner getrennt ab (L'Hospital). Was steht dann unter dem Limes?",
    correct: math(quotLatex(o.F, o.G)),
    wrongs,
    hint: "L'Hospital: $\\lim \\frac{f}{g} = \\lim \\frac{f'}{g'}$. Zähler und Nenner jeden für sich ableiten, keine Quotientenregel.",
    explanation: {
      detailed: `Zähler: $\\left(${toLatex(o.f)}\\right)' = ${toLatex(o.F)}$. Nenner: $\\left(${toLatex(o.g)}\\right)' = ${toLatex(o.G)}$. Jeder für sich, ohne Quotientenregel.`,
      short: `Zähler und Nenner getrennt abgeleitet.`,
    },
    established: [`= ${lim} ${quotLatex(o.F, o.G)}`],
    cards: [o.card],
  })
}
const mulOne = (): Expr => ({ kind: 'num', value: { n: 1n, d: 1n } })

// ---------------------------------------------------------------- Wert einsetzen

// Letzter Schritt: Setze a in F/G ein (keine unbestimmte Form mehr). fv, gv sind die exakten Werte, next die Werte nach
// einer weiteren (falschen) Ableitung für „L'Hospital ohne unbestimmte Form“
export function valueStep(rng: Rng, o: { id: string; title: string; p: AtPoint; F: Expr; G: Expr; fv: Coef; gv: Coef; next?: { fv: Coef; gv: Coef }; card: string; extra?: readonly Wrong[]; fallback?: readonly Wrong[] }): GuidedStep {
  const v = cDiv(o.fv, o.gv)
  const wrongs: Wrong[] = []
  const values: Coef[] = [v]
  const push = (c: Coef | null, rule: string) => {
    if (!c || values.some((u) => cEq(u, c))) return
    values.push(c)
    wrongs.push({ content: math(valueLatex(c)), rule })
  }
  for (const w of o.extra ?? []) wrongs.push(w)
  if (o.next && !cIsZero(o.next.gv)) push(cDiv(o.next.fv, o.next.gv), 'lim-no-indeterminate')
  for (const [fault, rule] of [
    ['cos0', 'lim-special-value'],
    ['exp0', 'lim-exp-zero'],
    ['ln1', 'lim-ln-one'],
  ] as const) {
    const fv = valueAt(o.F, cRat(o.p.a), fault as ValueFault)
    const gv = valueAt(o.G, cRat(o.p.a), fault as ValueFault)
    if (fv && gv && !cIsZero(gv)) push(cDiv(fv, gv), rule)
  }
  if (!cIsZero(o.fv)) push(cDiv(o.gv, o.fv), 'lim-flip')
  // noch einmal abgeleitet, obwohl keine unbestimmte Form da ist, und dann steht c/0 da
  if (o.next && cIsZero(o.next.gv) && !cIsZero(o.next.fv)) wrongs.push({ content: 'Der Grenzwert existiert nicht', rule: 'lim-no-indeterminate' })
  if (!cIsZero(v)) push(cNeg(v), 'lim-value-sign')
  // zuletzt, also nur, wenn es sonst weniger als drei falsche gibt
  for (const w of o.fallback ?? []) wrongs.push(w)
  const a = ratLatex(o.p.a)
  return choiceStep(rng, {
    id: o.id,
    title: o.title,
    question: `Setze $x = ${a}$ ein. Was ist der Grenzwert?`,
    correct: math(valueLatex(v)),
    wrongs,
    hint: 'Setze die Stelle in Zähler und Nenner ein. Ist der Nenner nicht 0, ist das schon der Grenzwert.',
    explanation: {
      detailed: `Zähler: $${valueLatex(o.fv)}$, Nenner: $${valueLatex(o.gv)} \\ne 0$. Keine unbestimmte Form mehr, also ist der Grenzwert $\\frac{${valueLatex(o.fv)}}{${valueLatex(o.gv)}} = ${valueLatex(v)}$.`,
      short: `$\\frac{${valueLatex(o.fv)}}{${valueLatex(o.gv)}} = ${valueLatex(v)}$.`,
    },
    // „= 3/2 = 3/2“ nur einmal
    established: [`\\frac{${valueLatex(o.fv)}}{${valueLatex(o.gv)}}` === valueLatex(v) || cEq(o.gv, cRat(ONE_R)) ? `= ${valueLatex(v)}` : `= \\frac{${valueLatex(o.fv)}}{${valueLatex(o.gv)}} = ${valueLatex(v)}`],
    cards: [o.card],
  })
}

// ---------------------------------------------------------------- L'Hospital mehrmals

export type Chain = { readonly steps: readonly GuidedStep[]; readonly value: Coef; readonly lastF: Expr; readonly lastG: Expr }

// Zähler f und Nenner g mit Reihen fs, gs um a (beide mit Nullstelle der Ordnung ≥ 1); n Ableitungen bis zum Wert
export function hospitalChain(rng: Rng, o: { p: AtPoint; f: Expr; g: Expr; fs: Series; gs: Series; n: number; card: string; idPrefix?: string }): Chain {
  const steps: GuidedStep[] = []
  let [f, g] = [o.f, o.g]
  const pre = o.idPrefix ?? ''
  const chainResult = formResultOf(cDiv(derivAt(o.fs, o.n), derivAt(o.gs, o.n)))
  for (let k = 1; k <= o.n; k++) {
    const [F, G] = [deriv(f), deriv(g)]
    steps.push(derivStep(rng, { id: `${pre}ableiten-${k}`, title: o.n > 1 ? `L'Hospital, ${k}. Mal` : "L'Hospital", p: o.p, f, g, F, G, card: o.card }))
    const fv = derivAt(o.fs, k)
    const gv = derivAt(o.gs, k)
    if (k < o.n) {
      steps.push(indeterminateStep(rng, { id: `${pre}einsetzen-${k}`, title: 'Wieder einsetzen', p: o.p, kind: 'zeroZero', again: true, method: "L'Hospital", card: o.card, result: chainResult }))
    } else {
      const next = k + 1 < o.fs.length ? { fv: derivAt(o.fs, k + 1), gv: derivAt(o.gs, k + 1) } : undefined
      steps.push(valueStep(rng, { id: `${pre}wert`, title: 'Grenzwert', p: o.p, F, G, fv, gv, ...(next ? { next } : {}), card: o.card }))
    }
    ;[f, g] = [F, G]
  }
  return { steps, value: cDiv(derivAt(o.fs, o.n), derivAt(o.gs, o.n)), lastF: f, lastG: g }
}

export const product = (a: Expr, b: Expr) => mul(a, b)
export const valueNumber = cNumber
