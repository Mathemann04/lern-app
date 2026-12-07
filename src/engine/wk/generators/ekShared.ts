import { tolerantWrongs } from '../../chem/generators/shared.ts'
import type { GuidedStep } from '../../guided/types.ts'
import { formatLatex, roundSignificant } from '../../quantity/numberDe.ts'
import { type Rational, parseDecimal, rat, ratAbs, ratEq, ratMul, ratSign, toDecimalString } from '../../rational.ts'
import type { Rng } from '../../random/rng.ts'
import { METALS, OTHER_MATERIALS } from '../materials.ts'
import { wkChoices } from './shared.ts'

// Gemeinsames der Rechnungen im Thema „Eigenschaften und Kennwerte“ (M5 Schritt 5a-2, generators/ek*.ts): Kennwerte als exakte
// Brüche aus der Tabelle (materials.ts), Zahlen in Formeln, Karten und die Zahlen der Rechenaufgaben auf den Folien, die
// nicht vorkommen dürfen (Regeln §8).

export const T = String.raw
export const COURSE = 'wk-eigenschaften'

// Lernkarten der Rechnungen (explain/wkEigenschaftenCards.ts), dazu die Wissenskarten der Größe
export const CARDS = {
  dichte: ['wk-ek-rechnen-dichte', 'wk-ek-dichte'],
  ausdehnung: ['wk-ek-rechnen-ausdehnung', 'wk-ek-ausdehnung'],
  leiter: ['wk-ek-rechnen-leiter', 'wk-ek-elektrisch'],
  waerme: ['wk-ek-rechnen-waerme', 'wk-ek-waerme'],
} as const

export type Kennwert = 'density' | 'alpha' | 'rhoEl' | 'lambda'

// Name eines Werkstoffs für Sätze („aus Kupfer“, „aus Polyethylen (PE-HD)“)
export function nameOf(id: string): string {
  const m = METALS.find((x) => x.id === id) ?? OTHER_MATERIALS.find((x) => x.id === id)
  if (!m) throw new Error(`Kein Werkstoff ${id}`)
  return m.name
}

// Wert aus der Kennwerttabelle als exakter Bruch (Dichte in g/cm³, α in 10⁻⁶/K, ρ_el in Ω·mm²/m, λ in W/(m·K))
export function kennwert(id: string, key: Kennwert): Rational {
  const metal = METALS.find((x) => x.id === id)
  const other = OTHER_MATERIALS.find((x) => x.id === id)
  const raw = metal ? metal[key] : key === 'rhoEl' ? undefined : other?.[key]
  const value = raw === undefined ? null : parseDecimal(raw)
  if (!value) throw new Error(`Kein Wert ${key} für ${id}`)
  return value
}

export const dec = (text: string) => parseDecimal(text)!
// gerundeter Wert wie gezeigt (drei gültige Ziffern)
export const shown = (r: Rational) => roundSignificant(r).value
// Zahl mit drei gültigen Ziffern; gegebene Werte ungerundet (bis sechs Ziffern)
export const num = (r: Rational) => formatLatex(r)
export const giv = (r: Rational) => formatLatex(r, { significant: 7 })
// exakte Dezimalzahl mit Komma (für Längen wie 2,50116 m)
export const decLatex = (r: Rational) => toDecimalString(r)!.replace(/[.,]/, '{,}')
// „=“, wenn der gezeigte Wert genau stimmt, sonst „≈“
export const rel = (r: Rational) => (ratEq(shown(r), r) ? '=' : T`\approx`)
// Wert mit Einheit (Einheit als LaTeX, z. B. \mathrm{g})
export const withUnit = (r: Rational, unit: string) => T`${num(r)}\,${unit}`
export const givUnit = (r: Rational, unit: string) => T`${giv(r)}\,${unit}`
// Prozent mit Vorzeichen: „+57{,}7\,\%“, „-51{,}5\,\%“
export const signedPercent = (r: Rational) => T`${ratSign(r) < 0 ? '-' : '+'}${num(ratAbs(r))}\,\%`
export const percent = (r: Rational) => T`${num(r)}\,\%`
export const HUNDRED = rat(100)
export const toPercent = (r: Rational) => ratMul(r, HUNDRED)
// Temperatur in °C für Formeln (−5 als „-5“)
export const degree = (t: number) => T`${t < 0 ? '-' : ''}${Math.abs(t)}\,^\circ\mathrm{C}`

export const U = {
  g: T`\mathrm{g}`,
  kg: T`\mathrm{kg}`,
  cm3: T`\mathrm{cm^3}`,
  dm3: T`\mathrm{dm^3}`,
  m3: T`\mathrm{m^3}`,
  gcm3: T`\mathrm{g/cm^3}`,
  mm: T`\mathrm{mm}`,
  cm: T`\mathrm{cm}`,
  m: T`\mathrm{m}`,
  km: T`\mathrm{km}`,
  K: T`\mathrm{K}`,
  perK: T`10^{-6}/\mathrm{K}`,
  mm2: T`\mathrm{mm^2}`,
  m2: T`\mathrm{m^2}`,
  ohm: T`\Omega`,
  rhoEl: T`\Omega\,\mathrm{mm^2/m}`,
  ohmM: T`\Omega\,\mathrm{m}`,
  sm: T`\mathrm{S/m}`,
  lambda: T`\mathrm{W/(m\,K)}`,
  W: T`\mathrm{W}`,
  J: T`\mathrm{J}`,
  kJ: T`\mathrm{kJ}`,
  MJ: T`\mathrm{MJ}`,
  s: T`\mathrm{s}`,
  min: T`\mathrm{min}`,
  h: T`\mathrm{h}`,
  lorenz: T`\mathrm{V^2/K^2}`,
}

// Lorenz-Zahl (Regeln §3): L = 2,44 · 10⁻⁸ V²/K²
export const LORENZ = rat(244, 10_000_000_000)

// Zahlen der Rechenaufgaben auf den Folien von Kapitel 2 (Regeln §8: Die Erzeuger schließen sie aus; eingetragen am
// 07.12.2026 in Spur D mit dem Skript). Je Aufgabe die Werte, die nicht alle zusammen in einer Aufgabe vorkommen dürfen.
// Nur Zahlen, kein Text der Folien. Der Test in eigenschaftenRechnen.test.ts sucht sie in allen erzeugten Aufgaben.
export const SLIDE_TASKS: readonly { readonly topic: string; readonly numbers: readonly string[] }[] = [
  // Masse und Ersparnis: Zylinder aus Stahl mit 250 cm³, danach aus Aluminium
  { topic: 'masse', numbers: ['250', '7{,}85'] },
  { topic: 'masse', numbers: ['250', '2{,}7'] },
  // Schiene: 100 m bei 10 °C, Sommer 40 °C, Winter −5 °C, α = 12 · 10⁻⁶/K
  { topic: 'ausdehnung', numbers: ['100', '10', '40'] },
  { topic: 'ausdehnung', numbers: ['100', '10', '-5'] },
  // Kabel aus Kupfer: 5 m lang, 20 mm² Querschnitt
  { topic: 'leiter', numbers: ['5', '20'] },
  // Hauswand: λ = 0,04 W/(m·K), 10 m², 20 cm, außen 2 °C, innen 22 °C
  { topic: 'wand', numbers: ['0{,}04'] },
  { topic: 'wand', numbers: ['10', '20', '22'] },
]

// Steht in einem Text eine Zahl genau so (nicht als Teil einer längeren Zahl)?
export function containsNumber(text: string, number: string): boolean {
  const escaped = number.replace(/[{}]/g, (c) => `\\${c}`)
  return new RegExp(`(?<![\\d,{}])${escaped}(?![\\d]|\\{,\\})`).test(text)
}

// Gebiet der Folienaufgaben je Rechenart; Wiedemann-Franz hat keine Folienaufgabe
const SLIDE_TOPIC: Readonly<Record<string, string>> = {
  'ek-masse': 'masse',
  'ek-schwimmt': 'masse',
  'ek-ziel': 'masse',
  'ek-ausdehnung': 'ausdehnung',
  'ek-widerstand': 'leiter',
  'ek-leiter': 'leiter',
  'ek-wand': 'wand',
}
// Stehen alle Zahlen einer Folienaufgabe desselben Gebiets in der Aufgabe (Angaben, Text, Fragen der Schritte)?
export function showsSlideTask(kind: string, calc: import('./shared.ts').WkCalc): boolean {
  const topic = SLIDE_TOPIC[kind]
  if (!topic) return false
  const text = [calc.task.note, calc.task.functionLatex, ...calc.task.steps.map((s) => s.question)].join(' ')
  return SLIDE_TASKS.some((slide) => slide.topic === topic && slide.numbers.every((n) => containsNumber(text, n)))
}
// Erzeuger, die eine Aufgabe mit den Zahlen einer Folienaufgabe verwerfen (der Aufrufer zieht neu)
export function avoidingSlideTasks(generators: readonly import('./shared.ts').WkGenerator[]): readonly import('./shared.ts').WkGenerator[] {
  const keep = (kind: string, calc: WkCalcOrNull) => (calc && showsSlideTask(kind, calc) ? null : calc)
  return generators.map((g) => ({
    ...g,
    generate: (level, rng, ref, focus) => keep(g.kind, g.generate(level, rng, ref, focus)),
    ...(g.example ? { example: (level: Parameters<NonNullable<typeof g.example>>[0], rng: Rng, sub?: string) => keep(g.kind, g.example!(level, rng, sub)) } : {}),
  }))
}

// Angaben oben in der Aufgabe (functionLatex, Werte getrennt durch „, \quad“): mehr als zwei in Zeilen zu zweit, wie in der Chemie mit
// gathered; in einer Zeile wurden vier und mehr Werte am Handy abgeschnitten
export function givenRows(latex: string): string {
  const parts = latex.split(T`, \quad `)
  if (parts.length <= 2) return latex
  const rows: string[] = []
  for (let i = 0; i < parts.length; i += 2) rows.push(parts.slice(i, i + 2).join(T`, \quad `))
  return T`\begin{gathered} ${rows.join(T` \\ `)} \end{gathered}`
}
// Erzeuger, deren Aufgaben die Angaben in Zeilen setzen (givenRows)
export function withGivenRows(generators: readonly import('./shared.ts').WkGenerator[]): readonly import('./shared.ts').WkGenerator[] {
  const rows = (calc: WkCalcOrNull): WkCalcOrNull => (calc?.task.functionLatex ? { ...calc, task: { ...calc.task, functionLatex: givenRows(calc.task.functionLatex) } } : calc)
  return generators.map((g) => ({
    ...g,
    generate: (level, rng, ref, focus) => rows(g.generate(level, rng, ref, focus)),
    ...(g.example ? { example: (level: Parameters<NonNullable<typeof g.example>>[0], rng: Rng, sub?: string) => rows(g.example!(level, rng, sub)) } : {}),
  }))
}

// Ergebnis eines Erzeugers: Aufgabe oder null (diese Zufallszahlen taugen nicht, der Aufrufer zieht neu)
export type WkCalcOrNull = import('./shared.ts').WkCalc | null

// Schritt mit einer Zahl als Antwort: richtige und falsche Werte (Rechenfehler), mindestens 6 % auseinander (tolerantWrongs)
export type NumberStepSpec = {
  readonly id: string
  readonly title: string
  readonly question: string
  readonly correct: Rational
  readonly latex: (r: Rational) => string
  readonly wrongs: readonly { readonly rule: string; readonly value: Rational }[]
  readonly hint: string
  readonly detailed: string
  readonly short: string
  readonly established: string
  readonly cards: readonly string[]
  readonly figure?: string
}

export function numberStep(rng: Rng, s: NumberStepSpec, focus?: string): GuidedStep {
  const key = s.latex(s.correct)
  return {
    id: s.id,
    title: s.title,
    question: s.question,
    choices: wkChoices(rng, { key, content: `$${key}$` }, tolerantWrongs(s.correct, s.wrongs, s.latex), focus),
    hint: s.hint,
    explanation: { detailed: s.detailed, short: s.short },
    established: s.established,
    cards: [...s.cards],
    ...(s.figure ? { figure: s.figure } : {}),
  }
}
