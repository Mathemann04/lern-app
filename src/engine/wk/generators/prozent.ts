import { elementMolarMass } from '../../chem/molarMass.ts'
import type { GuidedStep } from '../../guided/types.ts'
import { formatLatex } from '../../quantity/numberDe.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratAdd, ratCmp, ratDiv, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type WrongNumber, numberChoices } from './hebel.ts'
import type { WkCalc, WkGenerator } from './shared.ts'
import { ALLOY_NAMES } from './zustand.ts'

// Gewichts- und Atomprozent umrechnen (M5 Schritt 3a-2, docs/WERKSTOFFKUNDE.md Kapitel 5, Schema 10; Falle: die beiden
// verwechselt). Molmassen aus der Chemie-Engine (Werte wie im PSE der App, eine Nachkommastelle), in der Aufgabe genannt. Echte
// Legierungen nur mit ihrem Kurznamen (Gewichtsprozent wie in der Vorlesung), intermetallische Phasen nur mit ihrer Formel.
// - gew-atom (Vertiefung in zwei Schritten: Stoffmenge in 100 g, dann Atomprozent; Klausurniveau in einem Schritt)
// - atom-gew (Klausurniveau): Masse der Atome in 100 mol, dann Gewichtsprozent
// - formel (Klausurniveau): Atomprozent aus der Formel einer intermetallischen Phase, dann Gewichtsprozent
// Nur Paare, bei denen Gewichts- und Atomprozent mindestens 8 % auseinander liegen: Sonst fiele die Hauptfalle weg.

const T = String.raw
const PROZENT = ['wk-hebel-prozent']
const HUNDRED = rat(100)

const NAMES: Readonly<Record<string, string>> = {
  Ag: 'Silber',
  Al: 'Aluminium',
  Bi: 'Bismut',
  C: 'Kohlenstoff',
  Cd: 'Cadmium',
  Cr: 'Chrom',
  Cu: 'Kupfer',
  Fe: 'Eisen',
  Mg: 'Magnesium',
  Ni: 'Nickel',
  Pb: 'Blei',
  Si: 'Silicium',
  Sn: 'Zinn',
  Zn: 'Zink',
}

const molar = (symbol: string) => elementMolarMass(symbol, 'pse')
const pctOf = (r: Rational) => T`${formatLatex(r)}\,\%`
const molOf = (r: Rational) => T`${formatLatex(r)}\,\mathrm{mol}`
const gOf = (r: Rational) => T`${formatLatex(r)}\,\mathrm{g}`
const ce = (symbol: string) => T`\ce{${symbol}}`
// Molmassen ungerundet, wie im PSE der App (eine Nachkommastelle)
const mm = (symbol: string) => formatLatex(molar(symbol), { significant: 6 })
const mLatex = (symbol: string) => T`M(${ce(symbol)}) = ${mm(symbol)}\,\mathrm{g/mol}`

// Anteil (in %) des Stoffs B aus Gewichtsprozent bzw. Atomprozent; byMass: aus Gewichts- in Atomprozent
export function convert(a: string, b: string, xB: Rational, byMass: boolean): Rational {
  const [ma, mb] = [molar(a), molar(b)]
  const xA = ratSub(HUNDRED, xB)
  const [pa, pb] = byMass ? [ratDiv(xA, ma), ratDiv(xB, mb)] : [ratMul(xA, ma), ratMul(xB, mb)]
  return ratDiv(ratMul(HUNDRED, pb), ratAdd(pa, pb))
}

const apart = (x: Rational, y: Rational) => Math.abs(ratToNumber(x) / ratToNumber(y) - 1) >= 0.08

type Pair = { readonly a: string; readonly b: string; readonly x: number }
// Legierungen aus den Kurznamen der Zustandsdiagramme (Gewichtsprozent)
export const MASS_ALLOYS: readonly Pair[] = ALLOY_NAMES.flatMap((al) => al.shares.map((x) => ({ a: al.base, b: al.add, x }))).filter((p) => apart(convert(p.a, p.b, rat(p.x), true), rat(p.x)))
// Legierungen mit runden Atomprozent
export const ATOM_ALLOYS: readonly Pair[] = [...new Set(ALLOY_NAMES.map((al) => `${al.base}-${al.add}`))]
  .flatMap((key) => [5, 10, 20, 30, 40].map((x) => ({ a: key.split('-')[0], b: key.split('-')[1], x })))
  .filter((p) => apart(convert(p.a, p.b, rat(p.x), false), rat(p.x)))

// intermetallische Phasen: Formel, Elemente und Anzahl der Atome (nie 1 : 1, dort fielen Verhältnis und Rest zusammen)
export const PHASES: readonly { readonly formula: string; readonly parts: readonly [string, number][] }[] = [
  { formula: 'Al2Cu', parts: [['Al', 2], ['Cu', 1]] },
  { formula: 'Mg2Si', parts: [['Mg', 2], ['Si', 1]] },
  { formula: 'Al3Ni', parts: [['Al', 3], ['Ni', 1]] },
  { formula: 'Ni3Al', parts: [['Ni', 3], ['Al', 1]] },
  { formula: 'Cu3Sn', parts: [['Cu', 3], ['Sn', 1]] },
  { formula: 'Cu6Sn5', parts: [['Cu', 6], ['Sn', 5]] },
  { formula: 'MgZn2', parts: [['Mg', 1], ['Zn', 2]] },
  { formula: 'Mg2Pb', parts: [['Mg', 2], ['Pb', 1]] },
]

const below100 = (w: WrongNumber) => ratCmp(w.value, HUNDRED) < 0

// ---------------------------------------------------------------- Schritte

// Stoffmenge von B in 100 g Legierung
function amountStep(rng: Rng, p: Pair, focus?: string): GuidedStep {
  const [xB, xA] = [rat(p.x), rat(100 - p.x)]
  const n = ratDiv(xB, molar(p.b))
  const wrong: WrongNumber[] = [
    { rule: 'wk-hebel-at-richtung', value: ratMul(xB, molar(p.b)) },
    { rule: 'wk-hebel-at-molmasse', value: ratDiv(xB, molar(p.a)) },
    { rule: 'wk-hebel-at-masse', value: ratDiv(xA, molar(p.b)) },
  ]
  const formula = T`n_{${ce(p.b)}} = \frac{${p.x}\,\mathrm{g}}{${mm(p.b)}\,\mathrm{g/mol}} \approx ${molOf(n)}`
  return {
    id: 'stoffmenge',
    title: 'Stoffmenge in 100 g',
    question: T`Wie viel Mol ${NAMES[p.b]} $n_{${ce(p.b)}}$ stecken in $100\,\mathrm{g}$ der Legierung?`,
    choices: numberChoices(rng, n, wrong, molOf, focus),
    hint: T`$100\,\mathrm{g}$ der Legierung enthalten so viele Gramm ${NAMES[p.b]}, wie der Kurzname Prozent nennt. Stoffmenge ist Masse durch Molmasse.`,
    explanation: {
      detailed: T`In $100\,\mathrm{g}$ stecken $${p.x}\,\mathrm{g}$ ${NAMES[p.b]}. Durch die Molmasse von ${NAMES[p.b]} geteilt: $${formula}$.`,
      short: `$${formula}$.`,
    },
    established: formula,
    cards: PROZENT,
  }
}

// Atomprozent von B; given: Stoffmengen in 100 g nennt die Frage (nach dem Schritt „stoffmenge“)
function atomStep(rng: Rng, p: Pair, afterAmount: boolean, focus?: string): GuidedStep {
  const [xB, xA] = [rat(p.x), rat(100 - p.x)]
  const [nA, nB] = [ratDiv(xA, molar(p.a)), ratDiv(xB, molar(p.b))]
  const at = convert(p.a, p.b, xB, true)
  const wrong: WrongNumber[] = [
    { rule: 'wk-hebel-at-gleich', value: xB },
    { rule: 'wk-hebel-at-richtung', value: convert(p.a, p.b, xB, false) },
    { rule: 'wk-hebel-at-verhaeltnis', value: ratDiv(ratMul(HUNDRED, nB), nA) },
    { rule: 'wk-hebel-at-anderer', value: ratSub(HUNDRED, at) },
  ].filter(below100)
  const nText = T`n_{${ce(p.a)}} = \frac{${100 - p.x}\,\mathrm{g}}{${mm(p.a)}\,\mathrm{g/mol}} \approx ${molOf(nA)}`
  const formula = T`x_{${ce(p.b)}} = \frac{n_{${ce(p.b)}}}{n_{${ce(p.a)}} + n_{${ce(p.b)}}} = \frac{${formatLatex(nB)}}{${formatLatex(nA)} + ${formatLatex(nB)}} \approx ${pctOf(at)}`
  return {
    id: 'atom',
    title: 'Atomprozent',
    question: afterAmount
      ? T`Für ${NAMES[p.a]} gilt $${nText}$. Wie viel Atomprozent ${NAMES[p.b]} enthält die Legierung?`
      : T`Wie viel Atomprozent ${NAMES[p.b]} enthält die Legierung?`,
    choices: numberChoices(rng, at, wrong, pctOf, focus),
    hint: 'Atomprozent zählen Atome: Stoffmenge des einen Stoffs durch die Stoffmenge aller Atome.',
    explanation: {
      detailed: T`Für $100\,\mathrm{g}$ Legierung: $${nText}$. Der Anteil an allen Atomen ist $${formula}$. ${NAMES[p.b]} hat die ${ratCmp(molar(p.b), molar(p.a)) > 0 ? 'größere' : 'kleinere'} Molmasse, deshalb ist sein Atomanteil ${ratCmp(at, xB) < 0 ? 'kleiner' : 'größer'} als sein Gewichtsanteil.`,
      short: `$${formula}$.`,
    },
    established: formula,
    cards: PROZENT,
  }
}

// Masse der B-Atome in 100 mol Atomen
function massStep(rng: Rng, a: string, b: string, x: Rational, focus?: string): GuidedStep {
  const m = ratMul(x, molar(b))
  const wrong: WrongNumber[] = [
    { rule: 'wk-hebel-at-richtung', value: ratDiv(x, molar(b)) },
    { rule: 'wk-hebel-at-molmasse', value: ratMul(x, molar(a)) },
    { rule: 'wk-hebel-at-masse', value: ratMul(ratSub(HUNDRED, x), molar(b)) },
  ]
  const formula = T`m_{${ce(b)}} = ${formatLatex(x)}\,\mathrm{mol} \cdot ${mm(b)}\,\mathrm{g/mol} ${isExact(m) ? '=' : '\\approx'} ${gOf(m)}`
  return {
    id: 'masse',
    title: 'Masse in 100 mol',
    question: T`Wie schwer sind die ${NAMES[b]}atome $m_{${ce(b)}}$ in $100\,\mathrm{mol}$ Atomen?`,
    choices: numberChoices(rng, m, wrong, gOf, focus),
    hint: T`In $100\,\mathrm{mol}$ Atomen stecken so viele Mol ${NAMES[b]}, wie es Atomprozent sind. Masse ist Stoffmenge mal Molmasse.`,
    explanation: {
      detailed: T`In $100\,\mathrm{mol}$ Atomen sind $${formatLatex(x)}\,\mathrm{mol}$ ${NAMES[b]}. Mal seine Molmasse: $${formula}$.`,
      short: `$${formula}$.`,
    },
    established: formula,
    cards: PROZENT,
  }
}

const isExact = (r: Rational) => formatLatex(r, { significant: 12 }) === formatLatex(r)

// Gewichtsprozent von B aus Atomprozent x
function massShareStep(rng: Rng, a: string, b: string, x: Rational, where: string, focus?: string): GuidedStep {
  const [mA, mB] = [ratMul(ratSub(HUNDRED, x), molar(a)), ratMul(x, molar(b))]
  const w = convert(a, b, x, false)
  const wrong: WrongNumber[] = [
    { rule: 'wk-hebel-at-gleich', value: x },
    { rule: 'wk-hebel-at-richtung', value: convert(a, b, x, true) },
    { rule: 'wk-hebel-at-verhaeltnis', value: ratDiv(ratMul(HUNDRED, mB), mA) },
    { rule: 'wk-hebel-at-anderer', value: ratSub(HUNDRED, w) },
  ].filter(below100)
  const mText = T`m_{${ce(a)}} = ${formatLatex(ratSub(HUNDRED, x))}\,\mathrm{mol} \cdot ${mm(a)}\,\mathrm{g/mol} \approx ${gOf(mA)}`
  const formula = T`w_{${ce(b)}} = \frac{m_{${ce(b)}}}{m_{${ce(a)}} + m_{${ce(b)}}} = \frac{${formatLatex(mB)}}{${formatLatex(mA)} + ${formatLatex(mB)}} \approx ${pctOf(w)}`
  return {
    id: 'gewicht',
    title: 'Gewichtsprozent',
    question: T`Für ${NAMES[a]} gilt $${mText}$. Wie viel Gewichtsprozent ${NAMES[b]} enthält ${where}?`,
    choices: numberChoices(rng, w, wrong, pctOf, focus),
    hint: 'Gewichtsprozent zählen die Masse: Masse des einen Stoffs durch die Masse aller Atome.',
    explanation: {
      detailed: T`Der Anteil an der ganzen Masse ist $${formula}$. ${NAMES[b]} hat die ${ratCmp(molar(b), molar(a)) > 0 ? 'größere' : 'kleinere'} Molmasse, deshalb ist sein Gewichtsanteil ${ratCmp(w, x) > 0 ? 'größer' : 'kleiner'} als sein Atomanteil.`,
      short: `$${formula}$.`,
    },
    established: formula,
    cards: PROZENT,
  }
}

// Atomprozent eines Elements aus der Formel
function formulaStep(rng: Rng, formula: string, own: [string, number], other: [string, number], focus?: string): GuidedStep {
  const x = ratDiv(rat(100 * own[1]), rat(own[1] + other[1]))
  const wrong: WrongNumber[] = [
    { rule: 'wk-hebel-at-verhaeltnis', value: ratDiv(rat(100 * own[1]), rat(other[1])) },
    { rule: 'wk-hebel-at-anderer', value: ratSub(HUNDRED, x) },
  ].filter(below100)
  const result = T`x_{${ce(own[0])}} = \frac{${own[1]}}{${own[1]} + ${other[1]}} ${isExact(x) ? '=' : '\\approx'} ${pctOf(x)}`
  return {
    id: 'atom-formel',
    title: 'Atomprozent aus der Formel',
    question: T`Wie viel Atomprozent ${NAMES[own[0]]} enthält $${ce(formula)}$?`,
    choices: numberChoices(rng, x, wrong, pctOf, focus),
    hint: 'Die Zahlen in der Formel zählen die Atome. Welcher Teil aller Atome ist das gefragte Element?',
    explanation: {
      detailed: T`In einer Formeleinheit $${ce(formula)}$ stecken $${own[1]}$ Atome ${NAMES[own[0]]} unter $${own[1] + other[1]}$ Atomen: $${result}$.`,
      short: `$${result}$.`,
    },
    established: result,
    cards: PROZENT,
  }
}

// ---------------------------------------------------------------- Aufgaben

const enough = (steps: readonly GuidedStep[]) => steps.every((x) => x.choices.length >= 3)
const shows = (steps: readonly GuidedStep[], focus: string | undefined) => !focus || steps.some((x) => x.choices.some((ch) => ch.errorRuleId === focus))
const molarNote = (symbols: readonly string[]) => `Werte aus dem PSE: ${symbols.map((s) => `$${mLatex(s)}$`).join(' und ')}.`

type Sub = 'gew-atom' | 'atom-gew' | 'formel'
const SUBS: readonly Sub[] = ['gew-atom', 'atom-gew', 'formel']

function build(level: Level, rng: Rng, ref: TaskRef, sub: Sub, focus?: string): WkCalc {
  if (sub === 'gew-atom') {
    const p = rng.pick(MASS_ALLOYS)
    const steps = level === 2 ? [amountStep(rng, p, focus), atomStep(rng, p, true, focus)] : [atomStep(rng, p, false, focus)]
    const at = convert(p.a, p.b, rat(p.x), true)
    return {
      task: {
        ref,
        instruction: 'Rechne Gewichtsprozent in Atomprozent um',
        note: `Die Legierung ${p.a}${p.b}${p.x} enthält ${p.x} Gew.-% ${NAMES[p.b]}. ${molarNote([p.a, p.b])}${level === 2 ? '' : ' Rechne mit 100 g Legierung.'}`,
        functionLatex: T`w_{${ce(p.b)}} = ${p.x}\,\%`,
        steps,
        cards: PROZENT,
        resultText: T`${p.a}${p.b}${p.x}: $${p.x}\,\%$ ${NAMES[p.b]} nach der Masse sind $x_{${ce(p.b)}} \approx ${pctOf(at)}$ nach der Zahl der Atome.`,
      },
      form: `prozent:${level}:gew-atom:${p.a}${p.b}${p.x}`,
      substance: `${p.a}${p.b}`,
    }
  }
  if (sub === 'atom-gew') {
    const p = rng.pick(ATOM_ALLOYS)
    const x = rat(p.x)
    const w = convert(p.a, p.b, x, false)
    const where = 'die Legierung'
    return {
      task: {
        ref,
        instruction: 'Rechne Atomprozent in Gewichtsprozent um',
        note: `Eine Legierung aus ${NAMES[p.a]} und ${NAMES[p.b]} enthält ${p.x} At.-% ${NAMES[p.b]}. ${molarNote([p.a, p.b])} Rechne mit 100 mol Atomen.`,
        functionLatex: T`x_{${ce(p.b)}} = ${p.x}\,\%`,
        steps: [massStep(rng, p.a, p.b, x, focus), massShareStep(rng, p.a, p.b, x, where, focus)],
        cards: PROZENT,
        resultText: T`$${p.x}\,\%$ der Atome sind ${NAMES[p.b]}, das sind $w_{${ce(p.b)}} \approx ${pctOf(w)}$ der Masse.`,
      },
      form: `prozent:${level}:atom-gew:${p.a}${p.b}${p.x}`,
      substance: `${p.a}${p.b}`,
    }
  }
  const phase = rng.pick(PHASES)
  const i = rng.chance(0.5) ? 0 : 1
  const [own, other] = [phase.parts[i], phase.parts[1 - i]]
  const x = ratDiv(rat(100 * own[1]), rat(own[1] + other[1]))
  const w = convert(other[0], own[0], x, false)
  return {
    task: {
      ref,
      instruction: 'Atom- und Gewichtsprozent einer intermetallischen Phase',
      note: `Die intermetallische Phase $${ce(phase.formula)}$ hat eine feste Zusammensetzung. ${molarNote([other[0], own[0]])}`,
      functionLatex: ce(phase.formula),
      steps: [formulaStep(rng, phase.formula, own, other, focus), massShareStep(rng, other[0], own[0], x, `$${ce(phase.formula)}$`, focus)],
      cards: PROZENT,
      resultText: T`$${ce(phase.formula)}$: $x_{${ce(own[0])}} \approx ${pctOf(x)}$ der Atome, aber $w_{${ce(own[0])}} \approx ${pctOf(w)}$ der Masse.`,
    },
    form: `prozent:${level}:formel:${phase.formula}:${own[0]}`,
    substance: phase.formula,
  }
}

function percentTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 80 : 5); attempt++) {
    const kind: Sub = (sub as Sub | undefined) ?? (level === 2 ? 'gew-atom' : rng.pick(SUBS))
    const calc = build(level, rng, ref, kind, focus)
    if (!enough(calc.task.steps) || (!shows(calc.task.steps, focus) && attempt < (focus ? 79 : 4))) continue
    return calc
  }
  return null
}

export const PROZENT_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'prozent',
    part: 'prozent',
    weights: { 2: 1, 3: 1 },
    errors: ['wk-hebel-at-gleich', 'wk-hebel-at-richtung', 'wk-hebel-at-molmasse', 'wk-hebel-at-masse', 'wk-hebel-at-verhaeltnis', 'wk-hebel-at-anderer'],
    generate: (level, rng, ref, focus) => percentTask(level, rng, ref, focus),
    example: (level, rng, sub) => percentTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
]
