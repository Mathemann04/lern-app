import { type Rational, rat, ratAbs, ratAdd, ratCmp, ratDiv, ratMul, ratSub, ratToNumber } from '../rational.ts'
import { type Measured, displayOf, exponentOf, measuredLatex, pow10, roundTo, valueOf } from './digits.ts'

// Messreihen (M10 Schritt 1b-2a, docs/PHYSIK.md „Grundlagen: Einheiten, Messen, Runden“): Mittelwert, Abweichungen vom
// Mittelwert, Summe der Abweichungsquadrate, Standardabweichung mit n − 1 (wie Vorlesung und Lehrbuch) und das Ergebnis
// x̄ ± k·σ. Die Messwerte sind Dezimalzahlen mit fester Zahl von Nachkommastellen; alles bis auf die Wurzel ist exakt, die
// Wurzel genähert auf 24 gültige Ziffern (genug für jede Rundung, die eine Aufgabe braucht).
// Runden des Ergebnisses: die Unsicherheit auf eine signifikante Stelle, der Mittelwert auf dieselbe Stelle. Die
// Aufgaben nehmen nur Unsicherheiten, bei denen Runden und Aufrunden (Regel mancher Praktika) dasselbe ergeben und deren
// erste Ziffer 3 bis 9 ist (bei 1 und 2 schreiben manche zwei Stellen): So gibt es nur eine richtige Schreibweise
// (docs/ENTSCHEIDUNGEN.md, 19.11.2026).

export type Series = {
  // Messwerte, exakt
  readonly values: readonly Rational[]
  // Nachkommastellen der Messwerte
  readonly decimals: number
}

// Messwerte aus ganzen Zahlen in Einheiten der letzten Stelle: [52, 49] mit 2 Nachkommastellen → 0,52 und 0,49
export const seriesOf = (ints: readonly number[], decimals: number): Series => ({ values: ints.map((i) => ratMul(rat(i), pow10(-decimals))), decimals })

const sum = (xs: readonly Rational[]) => xs.reduce((a, b) => ratAdd(a, b), rat(0))
export const totalOf = (s: Series) => sum(s.values)
export const meanOf = (s: Series) => ratDiv(totalOf(s), rat(s.values.length))
export const deviationsOf = (s: Series) => s.values.map((v) => ratSub(v, meanOf(s)))
// Summe der Abweichungsquadrate Σ(xᵢ − x̄)²
export const squareSumOf = (s: Series) => sum(deviationsOf(s).map((d) => ratMul(d, d)))
// typische Fehler: Beträge statt Quadrate, Messwerte statt Abweichungen quadriert
export const absSumOf = (s: Series) => sum(deviationsOf(s).map(ratAbs))
export const valueSquareSumOf = (s: Series) => sum(s.values.map((v) => ratMul(v, v)))

// ganzzahlige Wurzel (abgerundet)
function isqrt(n: bigint): bigint {
  if (n < 2n) return n
  let x = BigInt(Math.floor(Math.sqrt(Number(n))))
  for (;;) {
    const y = (x + n / x) >> 1n
    if (y >= x && x * x <= n && (x + 1n) * (x + 1n) > n) return x
    x = y
  }
}

// Wurzel, abgerundet auf 24 gültige Ziffern; r ≥ 0
export function sqrtOf(r: Rational): Rational {
  if (r.n === 0n) return r
  const k = 24 - Math.floor(exponentOf(r) / 2)
  const scaled = (r.n * 10n ** BigInt(2 * k)) / r.d
  return ratMul(rat(isqrt(scaled)), pow10(-k))
}

// Standardabweichung √(Σ / (n − 1)); divisor: Teiler (n beim typischen Fehler)
export const sigmaOf = (s: Series, divisor = s.values.length - 1) => sqrtOf(ratDiv(squareSumOf(s), rat(divisor)))

// ---------------------------------------------------------------- Schreiben

// Zahl mit genau d Nachkommastellen (gerundet bei 5 auf oder abgeschnitten), r ≥ 0, d ≥ 0
export function fixedOf(r: Rational, d: number, mode: 'round' | 'cut' = 'round'): Measured {
  const scaled = ratMul(r, pow10(d))
  const n = mode === 'round' ? (2n * scaled.n + scaled.d) / (2n * scaled.d) : scaled.n / scaled.d
  const text = n.toString().padStart(d + 1, '0')
  return { mantissa: d === 0 ? text : `${text.slice(0, text.length - d)},${text.slice(text.length - d)}`, exp: 0 }
}

// Messwert als Text ohne Zehnerpotenz: „0,52“
export const valueText = (r: Rational, d: number) => fixedOf(r, d).mantissa

// Anzeige des Taschenrechners (acht Ziffern) als LaTeX
export const displayLatex = (r: Rational) => measuredLatex(displayOf(r))

// Ergebnis „(1{,}51 \pm 0{,}04)\,\mathrm{s}“
export const resultLatex = (mean: Measured, unc: Measured, unit: string) => `(${measuredLatex(mean)} \\pm ${measuredLatex(unc)})\\,${unit}`

// Liegt r so nah an der Mitte zwischen zwei Werten mit d Nachkommastellen, dass Rundungen der Anzeige entscheiden?
export function nearHalfAt(r: Rational, d: number): boolean {
  const scaled = ratToNumber(ratMul(r, pow10(d)))
  const frac = scaled - Math.floor(scaled)
  return Math.abs(frac - 0.5) < 1e-4
}

// Unsicherheit u > 0 auf eine signifikante Stelle: Stelle (Hochzahl der Ziffer, ≤ 0) und gerundeter Wert. null, wenn die
// Rundung nicht eindeutig ist (erste Ziffer 1 oder 2, Runden und Aufrunden verschieden, zu nah an der Mitte), es nichts zu
// runden gibt oder die Stelle vor dem Komma läge (dann wären Nullen am Ende mehrdeutig)
export function roundedUncertainty(u: Rational): { readonly place: number; readonly value: Measured } | null {
  const place = exponentOf(u)
  if (place > 0) return null
  const d = -place
  const rounded = fixedOf(u, d)
  const cut = fixedOf(u, d, 'cut')
  const digit = Number(rounded.mantissa.replace(',', '').replace(/^0+/, ''))
  // gerundet auf 10 einer kleineren Stelle (0,096 → 0,10) oder erste Ziffer 1, 2
  if (!(digit >= 3 && digit <= 9) || exponentOf(valueOf(rounded)) !== place) return null
  // Runden muss Aufrunden sein; eine Unsicherheit, die schon nur eine Ziffer hat, kommt nicht vor (nichts zu runden)
  if (ratCmp(valueOf(rounded), valueOf(cut)) === 0) return null
  if (nearHalfAt(u, d)) return null
  return { place, value: rounded }
}

// Nachkommastellen, die die Unsicherheit an der Stelle place verlangt
export const decimalsAt = (place: number) => -place

// Ganze Messreihe als Text für die Aufgabe: „$0{,}52$; $0{,}49$; …“
export const seriesListLatex = (s: Series) => s.values.map((v) => `$${measuredLatex({ mantissa: valueText(v, s.decimals), exp: 0 })}$`).join('; ')

// ---------------------------------------------------------------- Bild „Messreihe“

// Bild „Messreihe“ (M10 Schritt 1b-2a): die Messwerte als Punkte über der Nummer der Messung, der Mittelwert als
// waagerechte Linie, die Abweichungen als senkrechte Striche zur Linie und das Band x̄ ± k·σ. Was die Frage des Schritts
// verraten würde (Mittelwert, Band), erscheint erst nach der Antwort (reveal). Die Oberfläche (ui/phys/SeriesChart.tsx)
// zeichnet nur.
export type SeriesFigure = {
  // Messwerte in der Einheit der Aufgabe
  readonly points: readonly { readonly at: number; readonly label: string }[]
  // Ausschnitt der senkrechten Achse
  readonly from: number
  readonly to: number
  readonly ticks: readonly { readonly at: number; readonly label: string }[]
  // Zeichen und Einheit als Text, z. B. „t“ und „s“
  readonly sym: string
  readonly unit: string
  readonly mean?: { readonly at: number; readonly label: string }
  // Abweichungen als Striche vom Mittelwert zu jedem Punkt
  readonly deviations?: boolean
  // Band x̄ ± k·σ (k = 1, 2, 3)
  readonly band?: { readonly from: number; readonly to: number; readonly k: number; readonly label: string }
  // erscheint erst nach der Antwort
  readonly reveal: 'mean' | 'band' | null
  // Beschreibung für Vorlesehilfen, vor und nach der Antwort
  readonly words: string
  readonly solvedWords: string
}

// Zahl mit Dezimalkomma und d Nachkommastellen (Beschriftung)
const label = (x: number, d: number) => x.toFixed(d).replace('.', ',').replace(/^-(0,?0*)$/, '$1')

// gut lesbare Striche (Abstand 1, 2 oder 5 mal 10^k), etwa drei bis sechs im Ausschnitt
function ticksOf(lo: number, hi: number): { at: number; label: string }[] {
  const mag = 10 ** Math.floor(Math.log10(hi - lo))
  // vom größten Abstand abwärts der erste mit mindestens drei Strichen
  const steps = [5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01].map((f) => f * mag)
  const count = (step: number) => Math.floor(hi / step + 1e-9) - Math.ceil(lo / step - 1e-9) + 1
  const step = steps.find((x) => count(x) >= 3)!
  const d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9))
  const out: { at: number; label: string }[] = []
  for (let i = Math.ceil(lo / step - 1e-9); i * step <= hi + 1e-9; i++) out.push({ at: i * step, label: label(i * step, d) })
  return out
}

export type SeriesShow = {
  readonly mean?: boolean
  readonly deviations?: boolean
  // Band mit k·σ; sigma: Standardabweichung
  readonly band?: { readonly k: number; readonly sigma: Rational }
  readonly reveal: 'mean' | 'band' | null
}

// sym, unit: als Text; meanDecimals: Nachkommastellen des Mittelwerts in der Beschriftung
export function seriesFigure(s: Series, sym: string, unit: string, show: SeriesShow, meanDecimals = s.decimals + 1): SeriesFigure {
  const values = s.values.map(ratToNumber)
  const mean = ratToNumber(meanOf(s))
  const band = show.band ? { from: mean - show.band.k * ratToNumber(show.band.sigma), to: mean + show.band.k * ratToNumber(show.band.sigma), k: show.band.k } : null
  const lows = [...values, ...(band ? [band.from] : [])]
  const highs = [...values, ...(band ? [band.to] : [])]
  const lo0 = Math.min(...lows)
  const hi0 = Math.max(...highs)
  const pad = Math.max((hi0 - lo0) * 0.15, 10 ** -s.decimals)
  const from = lo0 - pad
  const to = hi0 + pad
  const bar = `${sym}̄`
  const meanLabel = `${bar} = ${label(mean, meanDecimals)} ${unit}`
  const kName = band ? (band.k === 1 ? 'σ' : `${band.k}σ`) : ''
  const parts: { text: string; hidden: boolean }[] = [{ text: `Messreihe mit ${values.length} Werten zwischen ${label(Math.min(...values), s.decimals)} und ${label(Math.max(...values), s.decimals)} ${unit}`, hidden: false }]
  if (show.mean) parts.push({ text: `Mittelwert ${label(mean, meanDecimals)} ${unit} als Linie`, hidden: show.reveal === 'mean' })
  if (show.deviations) parts.push({ text: 'die Abweichungen als Striche zur Linie, nach oben und nach unten', hidden: show.reveal === 'mean' })
  if (band) parts.push({ text: `Band ${bar} ± ${kName} von ${label(band.from, meanDecimals)} bis ${label(band.to, meanDecimals)} ${unit}`, hidden: show.reveal === 'band' })
  const words = (all: boolean) => `${parts.filter((p) => all || !p.hidden).map((p) => p.text).join('; ')}.`
  return {
    points: values.map((at, i) => ({ at, label: valueText(s.values[i], s.decimals) })),
    from,
    to,
    ticks: ticksOf(from, to),
    sym,
    unit,
    ...(show.mean ? { mean: { at: mean, label: meanLabel } } : {}),
    ...(show.deviations ? { deviations: true } : {}),
    ...(band ? { band: { ...band, label: `${bar} ± ${kName}` } } : {}),
    reveal: show.reveal,
    words: words(false),
    solvedWords: words(true),
  }
}

// alles sichtbar (Lernkarte)
export const seriesAllShown = (f: SeriesFigure): SeriesFigure => ({ ...f, reveal: null, words: f.solvedWords })

// Rundung mit drei gültigen Ziffern wie im Rechenweg (Zwischenergebnisse): für die Prüfung, dass das Ergebnis auch mit dem
// gerundeten σ gleich herauskommt
export const threeDigits = (r: Rational) => valueOf(roundTo(r, 3))
