import type { GuidedStep } from '../../guided/types.ts'
import { stepShowsError } from '../../guided/match.ts'
import type { NumericAnswer } from '../../quantity/judge.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, isInteger, rat, ratEq, ratToNumber } from '../../rational.ts'
import { COST_CASES, type CostCase } from '../costCases.ts'
import { type CostLine, type Reason, choose, crossover } from '../costs.ts'
import { centNumber, countTex, euroTex, moneyNumber, moneyTex, numberTex, phiNumber, pieceTex, withUnit } from '../format.ts'
import { konWhy } from '../misconceptions/index.ts'
import { type KonWrong, ex, konChoices } from './shared.ts'

// Gemeinsame Schritte der Aufgaben zu „Kosten und Wirtschaftlichkeit“ (M15 Schritt 2): Zahl als Ergebnis (geführt mit typischen Fehlern,
// frei zum Eintippen), Grenzstückzahl, begründete Wahl.

// Vergleich zweier Zahlen: Jeder falsche Wert liegt mindestens 6 % neben der Lösung und 3 % neben den anderen (wie tolerantWrongs)
const FROM_ANSWER = 0.06
const FROM_OTHERS = 0.03
const TOO_BIG = 1e9

// s, min, h, stueckzahl: Montage (Schritt 3a, generators/montage….ts); mm, n, kg, prozent, mm2: Dreh- und Schleifteile (3b, generators/span….ts); mm3: Schweißgut (6, generators/schweissNaht.ts); phi,
// grad: Winkel einer Schräge (9, generators/dtUeberhang.ts); nmm2, kj: Umformgrad, Fließspannung und Umformarbeit (8, generators/um….ts)
export type AmountUnit = 'jahr' | 'stueck' | 'menge' | 'euro' | 'jahre' | 's' | 'min' | 'h' | 'stueckzahl' | 'mm' | 'mm2' | 'mm3' | 'n' | 'kg' | 'prozent' | 'phi' | 'nmm2' | 'kj' | 'grad'
// signed: auch Werte unter null sind brauchbar; tolerance, note: eigene Genauigkeit beim Eintippen
type UnitSpec = { readonly show: (r: Rational) => string; readonly plain?: string; readonly unit: string; readonly signed?: true } & Pick<NumericAnswer, 'tolerance' | 'note'>
const UNITS: Readonly<Record<AmountUnit, UnitSpec>> = {
  jahr: { show: (r) => `${moneyTex(r)} im Jahr`, plain: '€ im Jahr', unit: '\\text{Euro/Jahr}' },
  stueck: { show: (r) => `${pieceTex(r)} je Stück`, plain: '€ je Stück', unit: '\\text{Euro/Stück}' },
  menge: { show: (r) => `${countTex(r)} im Jahr`, plain: 'Stück im Jahr', unit: '\\text{Stück/Jahr}' },
  euro: { show: (r) => moneyTex(r), plain: '€', unit: '\\text{Euro}' },
  jahre: { show: (r) => `$${numberTex(ratToNumber(r), 1)}$ Jahre`, plain: 'Jahre', unit: '\\text{Jahre}' },
  s: { show: (r) => withUnit(ratToNumber(r), 's'), plain: 's', unit: '\\text{s}' },
  min: { show: (r) => withUnit(ratToNumber(r), 'min'), plain: 'min', unit: '\\text{min}' },
  h: { show: (r) => withUnit(ratToNumber(r), 'h'), plain: 'h', unit: '\\text{h}' },
  stueckzahl: { show: (r) => countTex(r), plain: 'Stück', unit: '\\text{Stück}' },
  mm: { show: (r) => withUnit(ratToNumber(r), 'mm'), plain: 'mm', unit: '\\text{mm}' },
  mm2: { show: (r) => `$${numberTex(ratToNumber(r))}\\,\\text{mm}^2$`, plain: 'mm²', unit: '\\text{mm}^2' },
  mm3: { show: (r) => `$${numberTex(ratToNumber(r), 0)}\\,\\text{mm}^3$`, plain: 'mm³', unit: '\\text{mm}^3' },
  n: { show: (r) => withUnit(ratToNumber(r), 'N', ratToNumber(r) >= 100 ? 0 : 1), plain: 'N', unit: '\\text{N}' },
  kg: { show: (r) => withUnit(ratToNumber(r), 'kg'), plain: 'kg', unit: '\\text{kg}' },
  prozent: { show: (r) => withUnit(ratToNumber(r), '%', 1), plain: '%', unit: '\\%' },
  phi: { show: (r) => `$${phiNumber(r)}$`, unit: '', signed: true, tolerance: { share: 0.01, absolute: 0.002 }, note: 'mit Vorzeichen, auf drei Stellen nach dem Komma' },
  nmm2: { show: (r) => `$${numberTex(ratToNumber(r), 1)}\\,\\text{N/mm}^2$`, plain: 'N/mm²', unit: '\\text{N/mm}^2' },
  grad: { show: (r) => `$${numberTex(ratToNumber(r), 1)}^{\\circ}$`, plain: '°', unit: '^{\\circ}' },
  kj: { show: (r) => withUnit(ratToNumber(r), 'kJ'), plain: 'kJ', unit: '\\text{kJ}', tolerance: { share: 0.01, absolute: 0.006 }, note: 'auf zwei Stellen nach dem Komma' },
}
export const showAmount = (unit: AmountUnit, r: Rational | number) => UNITS[unit].show(typeof r === 'number' ? rat(Math.round(r * 100), 100) : r)

// typischer Fehler: Wert, wahlweise mit eigenem Text; content: Antwort, die nur geführt vorkommt (z. B. dieselbe Zahl in €)
export type Amount = { readonly rule: string; readonly value: Rational; readonly why?: Explanation }
export type AmountSpec = Pick<GuidedStep, 'id' | 'title' | 'question' | 'hint' | 'explanation' | 'cards'> & {
  readonly figure?: string
  readonly correct: Rational
  readonly unit: AmountUnit
  readonly wrongs: readonly Amount[]
  readonly textOnly?: readonly KonWrong[]
  // falsche Antworten im geführten Modus auf so viele Euro gerundet (die Frage sagt es dazu), sonst verraten krumme Cent die Lösung
  readonly round?: number
  // andere Schreibweise als die übliche der Einheit, z. B. immer mit zwei Stellen
  readonly show?: (r: Rational) => string
}

// Schritt mit einer Zahl als Ergebnis; null, wenn weniger als drei brauchbare falsche Werte bleiben
export function amountStep(rng: Rng, spec: AmountSpec, focus?: string): GuidedStep | null {
  const { correct, unit, wrongs, textOnly = [], round, show = UNITS[spec.unit].show, ...rest } = spec
  const { plain, unit: latex, signed: under, tolerance, note } = UNITS[unit]
  const value = ratToNumber(correct)
  const kept: Amount[] = []
  for (const w of wrongs) {
    const x = ratToNumber(w.value)
    const signed = under || w.rule === 'kon-grenz-vorzeichen'
    if ((x <= 0 && !signed) || x === 0 || Math.abs(x) > TOO_BIG || (unit === 'stueck' && x < 0.01) || (unit === 'menge' && Math.abs(x) < 1)) continue
    if (Math.abs(x / value - 1) < FROM_ANSWER || kept.some((k) => Math.abs(x / ratToNumber(k.value) - 1) < FROM_OTHERS)) continue
    kept.push(w)
  }
  // auf Cent gerundet ist immer richtig, auch wenn das bei kleinen Beträgen mehr als 1 % ausmacht (0,404 → 0,40)
  const toCent = euros(value)
  const options: KonWrong[] = [...textOnly, ...kept.map((w) => ({ content: show(round ? rat(Math.round(ratToNumber(w.value) / round) * round) : w.value), mis: w.rule, ...(w.why ? { why: w.why } : {}) }))]
  const choices = konChoices(rng, { content: show(correct) }, options, focus)
  if (choices.length < 4) return null
  return {
    ...rest,
    choices,
    numeric: { value: correct, unit: latex, ...(plain === undefined ? {} : { plain }), ...(tolerance ? { tolerance } : {}), ...(note ? { note } : {}), ...(tolerance || ratEq(toCent, correct) ? {} : { also: [toCent] }), wrongs: kept.map((w) => ({ rule: w.rule, value: w.value, why: w.why ?? konWhy(w.rule) })) },
  }
}

export const showsFocus = (steps: readonly GuidedStep[], focus?: string) => !focus || steps.some((s) => stepShowsError(s, focus))
// alle Schritte gelungen und der gesuchte Fehler dabei?
export const complete = (steps: readonly (GuidedStep | null)[], focus?: string): steps is GuidedStep[] => steps.every((s) => s !== null) && showsFocus(steps as readonly GuidedStep[], focus)

export const costCase = (rng: Rng): CostCase => rng.pick(COST_CASES)
export const twoMachines = (c: CostCase, count?: number) => `${c.parts}: Zur Wahl stehen Maschine A (${c.a}) und Maschine B (${c.b}).${count === undefined ? '' : ` Geplant sind ${countTex(count)} im Jahr.`}`

export const equals = (r: Rational) => (isInteger(r) ? '=' : '\\approx')
const cents = (x: number) => rat(Math.round(x), 100)
export const euros = (x: number) => rat(Math.round(x * 100), 100)

// Rechnung der Grenzstückzahl als Formel, z. B. „\frac{26 750 − 10 900}{2,30 − 1,40} ≈ 17 611“
export function crossoverFormula(a: CostLine, b: CostLine): string {
  const limit = crossover(a, b)!
  return `$\\frac{${numberTex(b.fixed)} - ${numberTex(a.fixed)}}{${centNumber(a.unit)} - ${centNumber(b.unit)}} = \\frac{${numberTex(b.fixed - a.fixed)}}{${centNumber(a.unit - b.unit)}} ${equals(limit)} ${numberTex(ratToNumber(limit), 0)}$`
}

// Folgefehler: Grenzstückzahl aus falschen Fixkosten
export type LimitExtra = { readonly rule: string; readonly a: CostLine; readonly b: CostLine }

export function limitStep(rng: Rng, a: CostLine, b: CostLine, spec: { readonly id?: string; readonly names?: readonly [string, string]; readonly figure?: string; readonly hint?: string; readonly extra?: readonly LimitExtra[] }, focus?: string): GuidedStep | null {
  const { id = 'grenze', names = ['A', 'B'], figure, extra = [] } = spec
  const limit = crossover(a, b)!
  const [more, saved] = [b.fixed - a.fixed, a.unit - b.unit]
  const [x, y] = names
  // der allgemeine Text spricht von A und B
  const named = names[0] !== 'A' || names[1] !== 'B'
  const wrongs: Amount[] = rng.shuffle([
    { rule: 'kon-grenz-summe', value: rat(100 * more, a.unit + b.unit), ...(named ? { why: ex(`Entscheidend ist, was ${y} je Stück gegenüber ${x} spart. Das ist der Unterschied der variablen Kosten, nicht ihre Summe.`, 'Unten steht der Unterschied der variablen Kosten.') } : {}) },
    { rule: 'kon-grenz-eine', value: rat(100 * b.fixed, b.unit) },
    { rule: 'kon-grenz-fixsumme', value: rat(100 * (a.fixed + b.fixed), saved), ...(named ? { why: ex(`Die Ersparnis je Stück muss nur ausgleichen, was ${y} im Jahr mehr kostet als ${x}. Gesucht ist also der Unterschied der Fixkosten.`, 'Oben steht der Unterschied der Fixkosten.') } : {}) },
    { rule: 'kon-grenz-vorzeichen', value: rat(-100 * more, saved) },
    { rule: 'kon-grenz-mal', value: rat(more * saved, 100) },
    ...extra.flatMap((e): Amount[] => {
      const value = crossover(e.a, e.b)
      return value ? [{ rule: e.rule, value }] : []
    }),
  ])
  // dieselbe Zahl in Euro: nur geführt, beim Eintippen steht die Einheit schon da
  const unitSlip: KonWrong = { content: euroTex(ratToNumber(limit), 0), mis: 'kon-grenz-einheit' }
  return amountStep(
    rng,
    {
      id,
      title: named ? `Grenzstückzahl ${x} und ${y}` : 'Grenzstückzahl',
      question: `Bei welcher Menge kosten ${x} und ${y} gleich viel?`,
      correct: limit,
      unit: 'menge',
      wrongs,
      textOnly: rng.chance(0.45) || focus === 'kon-grenz-einheit' ? [unitSlip] : [],
      hint: spec.hint ?? `Was kostet ${y} im Jahr mehr, und wie viel spart ${y} dafür bei jedem Stück?`,
      explanation: ex(
        `${y} kostet im Jahr ${euroTex(more)} mehr und spart je Stück $${centNumber(saved)}$\u00a0€. So viele Stücke gleichen das aus: ${crossoverFormula(a, b)} Stück im Jahr.`,
        `Mehrkosten im Jahr durch Ersparnis je Stück: ${crossoverFormula(a, b)}.`,
      ),
      cards: ['kon-grenzstueckzahl'],
      figure,
    },
    focus,
  )
}

export const yearlyTex = (l: CostLine, count: number) => {
  const total = cents(100 * l.fixed + l.unit * count)
  return `$${numberTex(l.fixed)} + ${numberTex(count, 0)} \\cdot ${centNumber(l.unit)} = ${moneyNumber(total)}$\u00a0€`
}
export const costsText = (a: CostLine, b: CostLine, count: number) => `A: ${yearlyTex(a, count)}\nB: ${yearlyTex(b, count)}`

const REASONS: Readonly<Record<string, string>> = {
  'A-kosten': 'Maschine A: Die Menge liegt unter der Grenzstückzahl',
  'B-kosten': 'Maschine B: Die Menge liegt über der Grenzstückzahl',
  'B-kapazitaet': 'Maschine B: A wäre billiger, schafft die Menge aber nicht',
  'A-fix': 'Maschine A: Wer die kleineren Fixkosten hat, ist immer billiger',
  'B-automat': 'Maschine B: Sie spart bei jedem Stück Lohn',
}
export const reasonText = (pick: 'A' | 'B', reason: Reason) => REASONS[`${pick}-${reason}`]

// Wahl mit Begründung; mit Kapazität (a.capacity > 0) steht auch die Kapazität als Grund zur Wahl
export function choiceStep(rng: Rng, a: CostLine, b: CostLine, count: number, figure: string | undefined, focus?: string, spec: Partial<Pick<GuidedStep, 'id' | 'title' | 'question'>> = {}): GuidedStep {
  const right = choose(a, b, count)!
  const key = `${right.pick}-${right.reason}`
  const limit = crossover(a, b)!
  const capacities = a.capacity > 0
  const compare = ex(
    `Vergleiche zwei Zahlen: geplant sind ${countTex(count)}, gleich teuer sind die Maschinen bei ${countTex(limit)}.${capacities ? ' Prüfe danach die Kapazität.' : ''}`,
    `Vergleiche die geplante Menge mit der Grenzstückzahl${capacities ? ', dann mit der Kapazität' : ''}.`,
  )
  const wrong: KonWrong[] = []
  if (key !== 'A-kosten') wrong.push(right.reason === 'kapazitaet' ? { content: REASONS['A-kosten'], mis: 'kon-kapazitaet', why: ex('Das stimmt, ist aber nur die halbe Prüfung. Welche Zeile der Tabelle hast du noch nicht benutzt?', 'Welche Zeile der Tabelle fehlt noch?') } : { content: REASONS['A-kosten'], mis: 'kon-mis-ko-seite', why: compare })
  if (key !== 'B-kosten') wrong.push({ content: REASONS['B-kosten'], mis: 'kon-mis-ko-seite', why: compare })
  // Schafft A die Menge wirklich nicht, ist nur der erste Teil der Antwort falsch
  if (key !== 'B-kapazitaet' && capacities)
    wrong.push(
      count > a.capacity
        ? { content: REASONS['B-kapazitaet'], mis: 'kon-mis-ko-seite', why: ex(`Dass A die Menge nicht schafft, stimmt. Prüfe den ersten Teil der Begründung: Auf welcher Seite der Grenzstückzahl liegen ${countTex(count)}?`, 'Wäre A bei dieser Menge wirklich billiger?') }
        : { content: REASONS['B-kapazitaet'], mis: 'kon-kapazitaet', why: ex('Lies noch einmal in der Tabelle: Wie viele Teile schafft A im Jahr, und wie viele sind geplant?', 'Wie viele Teile schafft A im Jahr?') },
    )
  const usual: KonWrong[] = rng.shuffle([
    { content: REASONS['A-fix'], mis: 'kon-mis-ko-kaufpreis', why: ex('Kleine Fixkosten allein genügen nicht als Grund. Mit jedem Stück kommen die variablen Kosten dazu, und die unterscheiden sich auch.', 'Die variablen Kosten zählen auch.') },
    { content: REASONS['B-automat'], mis: 'kon-mis-ko-automat', why: ex('Lohn spart B bei jeder Menge, auch bei zehn Stück im Jahr. Eine gute Begründung vergleicht die geplante Menge mit etwas.', 'Das gilt auch bei zehn Stück im Jahr.') },
  ])
  const reasonCheck = right.reason === 'kapazitaet' ? ex(`A wäre bei ${countTex(count)} billiger, denn das liegt unter der Grenzstückzahl von ${countTex(limit)}. A schafft im Jahr aber nur ${countTex(a.capacity)}. Es bleibt B.`, `A schafft nur ${countTex(a.capacity)} im Jahr.`) : null
  return {
    id: 'wahl',
    title: 'Empfehlung',
    question: 'Der Betrieb kauft genau eine Maschine. Welche Empfehlung ist richtig begründet?',
    choices: konChoices(rng, { content: REASONS[key] }, [...wrong, ...usual], focus),
    hint: capacities ? 'Zwei Fragen: Auf welcher Seite der Grenzstückzahl liegt die Menge, und schafft die Maschine sie?' : 'Auf welcher Seite der Grenzstückzahl liegt die geplante Menge?',
    explanation: reasonCheck ?? ex(`Bei ${countTex(count)} im Jahr:\n${costsText(a, b, count)}${capacities ? '\nDie billigere Maschine schafft die Menge auch.' : ''}`, `${countTex(count)} liegen ${right.pick === 'A' ? 'unter' : 'über'} der Grenzstückzahl von ${countTex(limit)}.`),
    cards: ['kon-maschinenwahl'],
    figure,
    ...spec,
  }
}
