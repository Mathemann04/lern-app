import type { GuidedStep } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratAdd, ratEq, ratMul, ratToNumber } from '../../rational.ts'
import type { SheetMetal } from '../bending.ts'
import { numberTex } from '../format.ts'
import { konWhy } from '../misconceptions/index.ts'
import { type KonWrong, ex, konChoices } from './shared.ts'

// Gemeinsame Bausteine der Aufgaben zu „Biegen“ und „Gestaltung von Umformteilen“ (M15 Schritt 5): Ein Rechenschritt, dessen Antworten den
// Rechenweg zeigen („0,8 · 3 = 2,4 mm“). Beim Biegen liegen richtige und falsche Ergebnisse oft nah beieinander, deshalb prüft die freie
// Eingabe enger als sonst (feste Toleranz statt 1 %), und der geführte Modus zeigt immer den Ansatz.

export const f = String.raw
export const r100 = (x: number) => rat(Math.round(x * 100), 100)
export const texOf = (x: number | Rational, digits = 2) => numberTex(typeof x === 'number' ? x : ratToNumber(x), digits)
export const mmTex = (x: number | Rational, digits = 2) => `$${texOf(x, digits)}\\,\\text{mm}$`
export const degTex = (x: number | Rational, digits = 1) => `$${texOf(x, digits)}^\\circ$`

// kaufmännisch gerundet, ohne Umweg über Kommazahlen
export function roundRat(x: Rational, digits: number): Rational {
  const p = 10n ** BigInt(digits)
  const y = ratAdd(ratMul(x, rat(p)), rat(1, 2))
  const floor = y.n >= 0n ? y.n / y.d : -((-y.n + y.d - 1n) / y.d)
  return rat(floor, p)
}

export type WorkUnit = 'mm' | 'grad' | 'faktor'
const UNIT: Readonly<Record<WorkUnit, { readonly tex: string; readonly unit: string; readonly plain?: string }>> = {
  mm: { tex: '\\,\\text{mm}', unit: '\\text{mm}', plain: 'mm' },
  grad: { tex: '^\\circ', unit: '^\\circ', plain: '°' },
  faktor: { tex: '', unit: '' },
}
// richtig bis zu diesem Abstand; ein typischer Fehler muss mehr als doppelt so weit weg liegen
const TOLERANCE = [0.4, 0.06, 0.012] as const
const PLACES = ['auf ganze Zahlen gerundet', 'auf eine Stelle nach dem Komma', 'auf zwei Stellen nach dem Komma'] as const

export type Worked = { readonly setup: string; readonly value: Rational }
export type WorkWrong = Worked & { readonly rule: string; readonly why?: Explanation }
export type WorkSpec = Pick<GuidedStep, 'id' | 'title' | 'question' | 'hint' | 'explanation' | 'cards'> & {
  readonly correct: Worked
  readonly unit: WorkUnit
  readonly digits: 1 | 2
  readonly wrongs: readonly WorkWrong[]
  readonly figure?: string
}

const isRounded = (x: Rational, digits: number) => !ratEq(roundRat(x, digits), x)
// „= 2,4“ oder „≈ 92,8“
export const resultTex = (x: Rational, digits: number, unit: WorkUnit = 'mm') => `${isRounded(x, digits) ? '\\approx' : '='} ${texOf(roundRat(x, digits), digits)}${UNIT[unit].tex}`

// Rechenschritt für beide Arten; null, wenn weniger als drei brauchbare falsche Werte bleiben
export function workStep(rng: Rng, spec: WorkSpec, focus?: string): GuidedStep | null {
  const { correct, unit, digits, wrongs, ...rest } = spec
  const limit = 2.2 * TOLERANCE[digits]
  const kept: WorkWrong[] = []
  const sorted = [...wrongs.filter((w) => w.rule === focus), ...wrongs.filter((w) => w.rule !== focus)]
  for (const w of sorted) {
    const x = ratToNumber(w.value)
    if (x <= 0 || [correct, ...kept].some((k) => Math.abs(ratToNumber(k.value) - x) < limit)) continue
    kept.push(w)
  }
  if (kept.length < 3) return null
  // rundet eine der Antworten, steht überall „≈“, sonst verriete das Zeichen die Lösung
  const approx = [correct, ...kept].some((w) => isRounded(w.value, digits))
  const show = (w: Worked) => `$${w.setup} ${approx ? '\\approx' : '='} ${texOf(roundRat(w.value, digits), digits)}${UNIT[unit].tex}$`
  const { unit: latex, plain } = UNIT[unit]
  return {
    ...rest,
    choices: konChoices(rng, { content: show(correct) }, kept.map((w): KonWrong => ({ content: show(w), mis: w.rule, ...(w.why ? { why: w.why } : {}) })), focus),
    numeric: {
      value: correct.value,
      unit: latex,
      ...(plain ? { plain } : {}),
      note: PLACES[digits],
      tolerance: { share: 0, absolute: TOLERANCE[digits] },
      wrongs: kept.map((w) => ({ rule: w.rule, value: w.value, why: w.why ?? konWhy(w.rule) })),
    },
  }
}

// ---------------------------------------------------------------- Teile und Werkstoffe

// Teile aus Blech, damit sich die Aufgaben nicht nur in Zahlen unterscheiden
export const SHEET_PARTS = ['Halter für eine Lampe', 'Stütze für ein Regal', 'Abdeckung für einen Motor', 'Blende für ein Gehäuse', 'Kabelkanal', 'Träger für einen Lüfter', 'Griffleiste für eine Schublade', 'Halter für einen Sensor', 'Schutzblech für einen Riemen', 'Deckel für einen Schaltkasten'] as const
export const sheetPart = (rng: Rng) => rng.pick(SHEET_PARTS)
export const partSlug = (name: string) => name.toLowerCase().split(' ')[0]

// Beispielwerkstoffe: Streckgrenze in N/mm², E-Modul in N/mm² (Größenordnung aus Tabellenbüchern, in der App als Beispiel genannt)
export const METALS: readonly SheetMetal[] = [
  { id: 'tiefzieh', name: 'weiches Stahlblech', re: 180, e: 210000 },
  { id: 'bau', name: 'Baustahlblech', re: 260, e: 210000 },
  { id: 'hochfest', name: 'hochfestes Stahlblech', re: 700, e: 210000 },
  { id: 'edelstahl', name: 'Edelstahlblech', re: 300, e: 200000 },
  { id: 'alu', name: 'Aluminiumblech', re: 160, e: 70000 },
  { id: 'alufest', name: 'festes Aluminiumblech', re: 250, e: 70000 },
]
export const metalById = (id: string) => METALS.find((m) => m.id === id)!

// Entscheidung mit Ja oder Nein und Grund: vier feste Sätze, damit die Antwort nicht auffällt
export function verdictStep(rng: Rng, ok: boolean, texts: { readonly yes: string; readonly no: string }, wrongs: readonly KonWrong[], compare: { readonly mis: string; readonly why: Explanation }, step: Pick<GuidedStep, 'id' | 'title' | 'question' | 'hint' | 'explanation' | 'cards'> & { readonly figure?: string }, focus?: string): GuidedStep {
  return { ...step, choices: konChoices(rng, { content: ok ? texts.yes : texts.no }, [{ content: ok ? texts.no : texts.yes, ...compare }, ...wrongs], focus) }
}
export const compareWhy = (what: string) => ex(`Vergleiche noch einmal die beiden Zahlen: ${what}`, 'Vergleiche noch einmal die beiden Zahlen.')
