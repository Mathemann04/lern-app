import type { Explanation } from '../explain/texts.ts'
import type { Choice, GuidedStep } from '../guided/types.ts'
import type { Rng } from '../random/rng.ts'
import { type Rational, rat } from '../rational.ts'
import { CURVE_CARD, curveErrorRule } from './curveErrorRules.ts'
import { ratLatex } from './rationalFn.ts'
import { type EVal, type TFn, type TTerm, evAdd, evEq, evIsZero, evLatex, evNeg, evNumber, evRecip, evScale, evSub, lineLatex, listText, termValue } from './tangentFns.ts'

// Bausteine der Schritte zur Frage „Tangenten“ (M13 Schritt 7a, seit 7b auch für die weiteren Arten in tangentKinds.ts):
// Auswahl mit falschen Antworten aus typischen Fehlern, Ableitung und Tangentengleichung.

export type Wrong = { readonly content: string; readonly rule: string }
export const math = (s: string) => `$${s}$`

export function weighted<T>(rng: Rng, items: readonly (readonly [T, number])[]): T {
  const total = items.reduce((s, [, w]) => s + w, 0)
  let r = rng.next() * total
  for (const [item, w] of items) {
    r -= w
    if (r < 0) return item
  }
  return items[items.length - 1][0]
}

export type ChoiceInput = { id: string; title: string; question: string; correct: string; wrongs: readonly Wrong[]; hint: string; explanation: Explanation; established: readonly string[]; card: string }

// verschiedene Fehler zuerst, höchstens drei falsche Antworten; Karten der Fehler dazu; mischt die Reihenfolge
export function choiceStep(rng: Rng, s: ChoiceInput): GuidedStep {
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
const SAMPLES = [-2.37, -1.41, -0.53, 0.29, 0.83, 1.62, 2.71, 3.33]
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

export const paren = (l: string) => (l.startsWith('-') || l.includes(' ') ? `\\left(${l}\\right)` : l)
export const pointLatex = (name: string, x: number | string, y: EVal) => `${name}\\left(${x} \\mid ${evLatex(y)}\\right)`
export const linX = (r: number) => (r === 0 ? 'x' : r > 0 ? `x - ${r}` : `x + ${-r}`)

// Achsenabschnitt der Tangente an der Stelle x0 mit Höhe y0 und Steigung m
export const interceptOf = (x0: number, y0: EVal, m: EVal): EVal => evSub(y0, evScale(m, rat(x0)))

// Antwort „Tangentengleichung“ und ihre falschen Antworten mit Steigung und Achsenabschnitt (seit 7c auch für die Folgefehler der
// Klausuraufgabe)
export const lineContent = (m: EVal, b: EVal) => math(`t(x) = ${lineLatex(m, b)}`)
export type LineCandidate = Wrong & { readonly m: EVal; readonly b: EVal }
export function equationCandidates(x0: number, y0: EVal, m: EVal): LineCandidate[] {
  const out: LineCandidate[] = []
  const push = (mm: EVal, bb: EVal, rule: string) => out.push({ content: lineContent(mm, bb), rule, m: mm, b: bb })
  if (x0 !== 0) {
    push(m, evAdd(y0, evScale(m, rat(x0))), 'unt-tan-eq-sign')
    push(m, y0, 'unt-tan-eq-intercept')
  }
  if (!evEq(y0, m)) push(y0, evSub(m, evScale(y0, rat(x0))), 'unt-tan-swap')
  const inv = evRecip(m)
  if (inv) push(evNeg(inv), evAdd(y0, evScale(inv, rat(x0))), 'unt-tan-eq-normal')
  return out
}

export function equationStep(rng: Rng, x0: number, y0: EVal, m: EVal): GuidedStep {
  const b = interceptOf(x0, y0, m)
  const content = lineContent
  const wrongs = equationCandidates(x0, y0, m)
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

// Zahlen, die in Aufgaben vorkommen dürfen (Betrag, Nenner, höchstens zwei Glieder, e hoch höchstens 3)
const MAX_VALUE = 400
export const evOk = (v: EVal | null): v is EVal => v !== null && Math.abs(evNumber(v)) <= MAX_VALUE && v.length <= 2 && v.every((t) => t.c.d <= 12n && Math.abs(t.n) <= 3)

// Stellen als Text „$x = 1$ und $x = 3$“, aufsteigend; name: Name der Unbekannten
export const xsText = (xs: readonly Rational[], name = 'x') => listText([...xs].sort((a, b) => Number(a.n * b.d - b.n * a.d)).map((x) => `$${name} = ${ratLatex(x)}$`))
export const sameSet = (a: readonly Rational[], b: readonly Rational[]) => a.length === b.length && a.every((x) => b.some((y) => x.n === y.n && x.d === y.d))

// zwei andere ganze Zahlen mit demselben Produkt, aber anderer Summe (falsch zerlegt)
export function vietaWrong(rng: Rng, r1: number, r2: number): Rational[] | null {
  const prod = r1 * r2
  if (prod === 0) return null
  const pairs: [number, number][] = []
  for (let a = -12; a <= 12; a++) {
    if (a === 0 || prod % a !== 0) continue
    const b = prod / a
    if (a < b && a + b !== r1 + r2 && Math.abs(b) <= 12) pairs.push([a, b])
  }
  // nicht die Gegenzahlen (das ist schon der Vorzeichenfehler)
  const others = pairs.filter(([a, b]) => !(a === -Math.max(r1, r2) && b === -Math.min(r1, r2)))
  const pick = others.length > 0 ? rng.pick(others) : null
  return pick ? pick.map((v) => rat(v)) : null
}
