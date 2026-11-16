import { type Rational, parseDecimal, rat, ratAdd, ratMul, ratSub, ratToNumber, toDecimalString } from '../rational.ts'

// Temperaturskalen (M10 Schritt 1a-2, Baustein „Temperatur“): Kelvin, Grad Celsius und Grad Fahrenheit exakt umrechnen und
// das Bild „drei Skalen“ (ui/phys/ThermoScales.tsx) aus der Aufgabe bauen. T/K = ϑ/°C + 273,15; ϑ_F = 9/5 · ϑ_C + 32.

export type Scale = 'K' | 'C' | 'F'
export const SCALES: readonly Scale[] = ['K', 'C', 'F']

export const ZERO_C = parseDecimal('273,15')!
const NINE_FIFTHS = rat(9, 5)
const FIVE_NINTHS = rat(5, 9)
const THIRTY_TWO = rat(32)

// Temperatur von einer Skala in eine andere, exakt
export function convertTemp(value: Rational, from: Scale, to: Scale): Rational {
  const celsius = from === 'C' ? value : from === 'K' ? ratSub(value, ZERO_C) : ratMul(FIVE_NINTHS, ratSub(value, THIRTY_TWO))
  return to === 'C' ? celsius : to === 'K' ? ratAdd(celsius, ZERO_C) : ratAdd(ratMul(NINE_FIFTHS, celsius), THIRTY_TWO)
}

// Temperaturänderung von einer Skala in eine andere (ohne Nullpunkt): K und °C gleich, °F mal 9/5
export function convertDelta(value: Rational, from: Scale, to: Scale): Rational {
  const celsius = from === 'F' ? ratMul(FIVE_NINTHS, value) : value
  return to === 'F' ? ratMul(NINE_FIFTHS, celsius) : celsius
}

// auf n Nachkommastellen gerundet (halbe nach außen), exakt
export function roundDecimals(r: Rational, n: number): Rational {
  const f = 10n ** BigInt(n)
  const scaled = r.n * f
  const q = (2n * (scaled < 0n ? -scaled : scaled) + r.d) / (2n * r.d)
  return rat(scaled < 0n ? -q : q, f)
}

// Zahl als Text mit Komma: exakt, wenn sie nach höchstens zwei Stellen abbricht, sonst auf eine Stelle gerundet
export function tempNumber(r: Rational): string {
  const exact = toDecimalString(r)
  if (exact !== null && (exact.split(',')[1] ?? '').length <= 2) return exact
  return toDecimalString(roundDecimals(r, 1))!
}

export const isExactTemp = (r: Rational) => {
  const exact = toDecimalString(r)
  return exact !== null && (exact.split(',')[1] ?? '').length <= 2
}

const UNIT_TEX: Readonly<Record<Scale, string>> = { K: String.raw`\mathrm{K}`, C: String.raw`{}^\circ\mathrm{C}`, F: String.raw`{}^\circ\mathrm{F}` }
const UNIT_TEXT: Readonly<Record<Scale, string>> = { K: 'K', C: '°C', F: '°F' }
export const SCALE_NAME: Readonly<Record<Scale, string>> = { K: 'Kelvin', C: 'Grad Celsius', F: 'Grad Fahrenheit' }

// Temperatur als LaTeX: „293{,}15\,\mathrm{K}“, „-18\,{}^\circ\mathrm{C}“
export const tempLatex = (r: Rational, s: Scale) => `${tempNumber(r).replace(',', '{,}')}\\,${UNIT_TEX[s]}`
export const unitTex = (s: Scale) => UNIT_TEX[s]
// als Text fürs Bild: „293,15 K“, „−18 °C“ (Minuszeichen)
export const tempText = (r: Rational, s: Scale) => `${tempNumber(r).replace('-', '−')} ${UNIT_TEXT[s]}`

// --- Bild „drei Skalen“ ---

export type ThermoMark = {
  // Lage auf der Skala (Kelvin, genähert)
  readonly kelvin: number
  // Wert je Skala als Text
  readonly labels: Readonly<Record<Scale, string>>
}

export type ThermoFigure = {
  // eine Temperatur oder (bei einer Änderung) Anfang und Ende
  readonly marks: readonly ThermoMark[]
  // Änderung je Skala als Text (nur bei zwei Marken)
  readonly span?: Readonly<Record<Scale, string>>
  // Skalen, auf denen die Werte schon dastehen
  readonly shown: readonly Scale[]
  // gefragte Skala: dort steht bis zur Antwort ein Fragezeichen; null, wenn alles bekannt ist (Lernkarte, Ergebnis)
  readonly asked: Scale | null
  // false: Der Wert erscheint auch nach der Antwort nicht (er ist die Antwort des nächsten Schritts, z. B. nach dem Ansatz)
  readonly reveal: boolean
  // das Ganze in Worten (Vorlesehilfen)
  readonly words: string
}

// Festpunkte: absoluter Nullpunkt, Wasser gefriert, Wasser siedet (bei Normaldruck)
export const FIXED_POINTS: readonly { readonly name: string; readonly celsius: Rational }[] = [
  { name: 'absoluter Nullpunkt', celsius: ratSub(rat(0), ZERO_C) },
  { name: 'Wasser gefriert', celsius: rat(0) },
  { name: 'Wasser siedet', celsius: rat(100) },
]

export function thermoMark(value: Rational, scale: Scale): ThermoMark {
  const labels = Object.fromEntries(SCALES.map((s) => [s, tempText(convertTemp(value, scale, s), s)])) as Record<Scale, string>
  return { kelvin: ratToNumber(convertTemp(value, scale, 'K')), labels }
}

export function thermoFigure(values: readonly Rational[], scale: Scale, shown: readonly Scale[], asked: Scale | null, reveal = true): ThermoFigure {
  const marks = values.map((v) => thermoMark(v, scale))
  const span =
    values.length === 2
      ? (Object.fromEntries(SCALES.map((s) => [s, deltaText(convertDelta(ratSub(values[1], values[0]), scale, s), s)])) as Record<Scale, string>)
      : undefined
  const known = (s: Scale) => (marks.length === 1 ? marks[0].labels[s] : `${marks[0].labels[s]} bis ${marks[1].labels[s]}, Änderung ${span![s]}`)
  const words = ['Drei Skalen: Kelvin, Grad Celsius, Grad Fahrenheit.', ...shown.map((s) => `${SCALE_NAME[s]}: ${known(s)}.`), asked ? `${SCALE_NAME[asked]}: gesucht.` : ''].filter((x) => x !== '').join(' ')
  return { marks, ...(span ? { span } : {}), shown, asked, reveal, words }
}

// Dasselbe Bild mit allen Werten (Lernkarte, Lösungsweg): nichts mehr gefragt, Vorlesetext mit allen drei Skalen
export function thermoAllKnown(figure: ThermoFigure): ThermoFigure {
  const known = (s: Scale) => (figure.marks.length === 1 ? figure.marks[0].labels[s] : `${figure.marks[0].labels[s]} bis ${figure.marks[1].labels[s]}, Änderung ${figure.span![s]}`)
  return { ...figure, shown: SCALES, asked: null, words: ['Drei Skalen: Kelvin, Grad Celsius, Grad Fahrenheit.', ...SCALES.map((s) => `${SCALE_NAME[s]}: ${known(s)}.`)].join(' ') }
}

// Betrag einer Änderung als Text („60 K“, „108 °F“)
const deltaText = (r: Rational, s: Scale) => tempText(ratToNumber(r) < 0 ? ratMul(rat(-1), r) : r, s)

