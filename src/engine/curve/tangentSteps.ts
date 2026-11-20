import type { Explanation } from '../explain/texts.ts'
import type { Choice, GuidedStep } from '../guided/types.ts'
import type { Rng } from '../random/rng.ts'
import { type Rational, ZERO, rat, ratAdd, ratMul } from '../rational.ts'
import { CURVE_CARD, curveErrorRule } from './curveErrorRules.ts'
import { type EVal, type TFn, type TTerm, evAdd, evEq, evIsZero, evLatex, evNumber, evOf, evRecip, evScale, evSub, evNeg, lineLatex, termExact, termValue } from './tangentFns.ts'

// Gemeinsame Schritte der Frage „Tangenten“ (M13 Schritt 7a, seit 7b ausgelagert): Auswahl mit falschen Antworten aus typischen
// Fehlern, Ableitung, Berührpunkt und Steigung, Tangentengleichung. Benutzt von tangentTasks.ts (Tangente an einer Stelle,
// waagrechte Tangenten) und tangentKinds.ts (Punkt außerhalb, parallele Tangenten, Parameter, Punkt auf der Tangente).

export function weighted<T>(rng: Rng, items: readonly (readonly [T, number])[]): T {
  const total = items.reduce((s, [, w]) => s + w, 0)
  let r = rng.next() * total
  for (const [item, w] of items) {
    r -= w
    if (r < 0) return item
  }
  return items[items.length - 1][0]
}

export type Wrong = { readonly content: string; readonly rule: string }
export const math = (s: string) => `$${s}$`

// verschiedene Fehler zuerst, höchstens drei falsche Antworten; Karten der Fehler dazu; mischt die Reihenfolge
export function choiceStep(rng: Rng, s: { id: string; title: string; question: string; correct: string; wrongs: readonly Wrong[]; hint: string; explanation: Explanation; established: readonly string[]; card: string }): GuidedStep {
  const seen = new Set([s.correct])
  const shuffled = rng.shuffle(s.wrongs)
  const ordered = [...shuffled.filter((w, i) => shuffled.findIndex((v) => v.rule === w.rule) === i), ...shuffled.filter((w, i) => shuffled.findIndex((v) => v.rule === w.rule) !== i)]
  const wrongs: Wrong[] = []
  for (const w of ordered) {
    if (seen.has(w.content) || wrongs.length >= 3) continue
    seen.add(w.content)
    wrongs.push(w)
  }
  const choices: Choice[] = [
    { id: 'richtig', content: s.correct, correct: true },
    ...wrongs.map((w, i) => ({ id: `falsch-${i + 1}`, content: w.content, correct: false, errorRuleId: w.rule, whyWrong: curveErrorRule(w.rule).why })),
  ]
  const cards = [...new Set([s.card, ...wrongs.map((w) => curveErrorRule(w.rule).card)])]
  return { id: s.id, title: s.title, question: s.question, choices: rng.shuffle(choices), hint: s.hint, explanation: s.explanation, established: s.established, cards }
}

// gleich an Stellen, an denen beide definiert sind
export const SAMPLES = [-2.37, -1.41, -0.53, 0.29, 0.83, 1.62, 2.71, 3.33]
export function sameTerm(a: TTerm, b: TTerm): boolean {
  let compared = 0
  for (const x of SAMPLES) {
    const [u, v] = [termValue(a, x), termValue(b, x)]
    if (!Number.isFinite(u) || !Number.isFinite(v)) continue
    compared++
    if (Math.abs(u - v) > 1e-9 * Math.max(1, Math.abs(u))) return false
  }
  return compared > 0
}

export function derivStep(rng: Rng, fn: TFn): GuidedStep {
  const wrongs = fn.dWrongs.filter((w) => !sameTerm(w.term, fn.d)).map((w) => ({ content: math(`f'(x) = ${w.term.latex}`), rule: w.rule }))
  return choiceStep(rng, {
    id: 'ableitung',
    title: 'Ableitung',
    question: 'Bestimme die Ableitung $f\'(x)$.',
    correct: math(`f'(x) = ${fn.d.latex}`),
    wrongs,
    hint: fn.dHint,
    explanation: { detailed: fn.dHow, short: fn.dHint },
    established: [`f'(x) = ${fn.d.latex}`],
    card: CURVE_CARD.tanAbleiten,
  })
}

// Wert mit dem Fehler x^n = n · x (nur Polynome, Stellen außer 0 und 1)
export function powerTimes(fn: TFn, x0: number, deriv: boolean): EVal | null {
  if (!fn.polyF || x0 === 0 || x0 === 1) return null
  const p = deriv ? fn.d.parts[0].poly : fn.polyF
  let v: Rational = ZERO
  p.forEach((c, k) => {
    v = ratAdd(v, ratMul(c, k >= 2 ? rat(k * x0) : k === 1 ? rat(x0) : rat(1)))
  })
  return evOf(v)
}

export const paren = (l: string) => (l.startsWith('-') || l.includes(' ') ? `\\left(${l}\\right)` : l)
export const pointLatex = (name: string, x: number | string, y: EVal) => `${name}\\left(${x} \\mid ${evLatex(y)}\\right)`
export const linX = (r: number) => (r === 0 ? 'x' : r > 0 ? `x - ${r}` : `x + ${-r}`)

export function pointStep(rng: Rng, fn: TFn, x0: number, y0: EVal, m: EVal): GuidedStep {
  const content = (y: EVal, mm: EVal) => math(`${pointLatex('B', x0, y)},\\quad m = ${evLatex(mm)}`)
  const wrongs: Wrong[] = []
  if (!evEq(y0, m)) wrongs.push({ content: content(m, y0), rule: 'unt-tan-swap' })
  for (const w of fn.dWrongs) {
    const wm = termExact(w.term, x0)
    if (wm && !evEq(wm, m) && !sameTerm(w.term, fn.d)) wrongs.push({ content: content(y0, wm), rule: w.rule })
  }
  if (x0 !== 0) {
    const [y, mm] = [termExact(fn.f, -x0), termExact(fn.d, -x0)]
    if (y && mm) wrongs.push({ content: content(y, mm), rule: 'unt-tan-y-minus' })
  }
  if (x0 === 0 && fn.family === 'efunktion')
    for (const mode of ['zero', 'e'] as const) {
      const [y, mm] = [termExact(fn.f, 0, mode), termExact(fn.d, 0, mode)]
      if (y && mm) wrongs.push({ content: content(y, mm), rule: 'unt-tan-e0' })
    }
  const [py, pm] = [powerTimes(fn, x0, false), powerTimes(fn, x0, true)]
  if (py && pm) wrongs.push({ content: content(py, pm), rule: 'unt-tan-power-times' })
  return choiceStep(rng, {
    id: 'punkt',
    title: 'Berührpunkt und Steigung',
    question: `Berechne den Berührpunkt $B$ und die Steigung $m$ der Tangente an der Stelle $x_0 = ${x0}$.`,
    correct: content(y0, m),
    wrongs,
    hint: 'Die Höhe des Berührpunkts ist $f(x_0)$, die Steigung der Tangente ist $f\'(x_0)$: einmal in $f$, einmal in $f\'$ einsetzen.',
    explanation: {
      detailed: `Höhe: $f(${x0}) = ${evLatex(y0)}$, also $${pointLatex('B', x0, y0)}$. Steigung: $m = f'(${x0}) = ${evLatex(m)}$.`,
      short: 'Höhe aus $f$, Steigung aus $f\'$.',
    },
    established: [`${pointLatex('B', x0, y0)},\\quad m = ${evLatex(m)}`],
    card: CURVE_CARD.tangente,
  })
}

export function equationStep(rng: Rng, x0: number, y0: EVal, m: EVal): GuidedStep {
  const b = evSub(y0, evScale(m, rat(x0)))
  const content = (mm: EVal, bb: EVal) => math(`t(x) = ${lineLatex(mm, bb)}`)
  const wrongs: Wrong[] = []
  if (x0 !== 0) {
    wrongs.push({ content: content(m, evAdd(y0, evScale(m, rat(x0)))), rule: 'unt-tan-eq-sign' })
    wrongs.push({ content: content(m, y0), rule: 'unt-tan-eq-intercept' })
  }
  if (!evEq(y0, m)) wrongs.push({ content: content(y0, evSub(m, evScale(y0, rat(x0)))), rule: 'unt-tan-swap' })
  const inv = evRecip(m)
  if (inv) wrongs.push({ content: content(evNeg(inv), evAdd(y0, evScale(inv, rat(x0)))), rule: 'unt-tan-eq-normal' })
  // m · (x − x₀) + f(x₀) ohne „1 ·“ und „+ 0“
  const ml = evLatex(m)
  const factor = ml === '1' ? '' : ml === '-1' ? '-' : `${paren(ml)} \\cdot `
  const yl = evLatex(y0)
  const start = `${factor}${x0 === 0 ? 'x' : `(${linX(x0)})`}${evIsZero(y0) ? '' : yl.startsWith('-') ? ` - ${yl.slice(1)}` : ` + ${yl}`}`
  return choiceStep(rng, {
    id: 'gleichung',
    title: 'Tangentengleichung',
    question: 'Wie lautet die Gleichung der Tangente?',
    correct: content(m, b),
    wrongs,
    hint: 'Punkt-Steigungs-Form: $t(x) = m\\,(x - x_0) + f(x_0)$, dann ausmultiplizieren.',
    explanation: {
      detailed: `Die Tangente hat die Steigung $m$ und geht durch $B$: $t(x) = m\\,(x - x_0) + f(x_0) = ${start} = ${lineLatex(m, b)}$. Probe: $t(${x0}) = ${evLatex(y0)}$.`,
      short: '$t(x) = m\\,(x - x_0) + f(x_0)$.',
    },
    established: [`t(x) = ${lineLatex(m, b)}`],
    card: CURVE_CARD.tangente,
  })
}

export const MAX_VALUE = 400
export const evOk = (v: EVal | null): v is EVal => v !== null && Math.abs(evNumber(v)) <= MAX_VALUE && v.length <= 2 && v.every((t) => t.c.d <= 12n && Math.abs(t.n) <= 3)

