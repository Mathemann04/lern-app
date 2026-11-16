import { type Rational, parseDecimal, rat, ratAdd, ratCmp, ratDiv, ratMul, ratSub, ratToNumber, toDecimalString } from '../rational.ts'

// Signifikante Stellen und Runden (M10 Schritt 1b-1, docs/PHYSIK.md „Grundlagen: Einheiten, Messen, Runden“). Ein Messwert
// steht so da, wie er gemessen wurde: Ziffern mit Komma („0,0450“) und wahlweise eine Zehnerpotenz („3,20 · 10⁻⁴“).
// Regel der Vorlesung: Ziffern ungleich 0 und Nullen zwischen ihnen zählen, führende Nullen nicht, Nullen am Ende nach dem
// Komma schon. Ein Produkt oder ein Quotient bekommt so viele signifikante Stellen wie die ungenaueste Angabe; gerundet wird
// erst am Ende (bei 5 auf). Eine ganze Zahl mit Nullen am Ende („1200“) ist mehrdeutig: Dann schreibt die App eine
// Zehnerpotenz. Alles exakt mit Brüchen.

export type Measured = {
  // Ziffern mit Komma, z. B. „0,0450“ oder „3,20“
  readonly mantissa: string
  // Hochzahl der Zehnerpotenz (0: ohne)
  readonly exp: number
}

// „0,0450“ oder „3,20e-4“ (Daten der Situationen)
export function measured(text: string): Measured {
  const [mantissa, e] = text.split('e')
  if (!/^\d+(,\d+)?$/.test(mantissa) || !/[1-9]/.test(mantissa)) throw new Error(`Kein Messwert: ${text}`)
  return { mantissa, exp: e === undefined ? 0 : Number(e) }
}

export const pow10 = (k: number): Rational => (k >= 0 ? rat(10n ** BigInt(k)) : rat(1n, 10n ** BigInt(-k)))

// Zehnerexponent der ersten Ziffer: 10^e ≤ r < 10^(e+1), r > 0
export function exponentOf(r: Rational): number {
  let e = Math.floor(Math.log10(ratToNumber(r)))
  while (ratCmp(r, pow10(e)) < 0) e--
  while (ratCmp(r, pow10(e + 1)) >= 0) e++
  return e
}

const partsOf = (m: Measured) => {
  const [int, frac = ''] = m.mantissa.split(',')
  return { int, frac, digits: int + frac }
}

export const valueOf = (m: Measured): Rational => ratMul(parseDecimal(m.mantissa)!, pow10(m.exp))

// Stellenwert der letzten Ziffer als Hochzahl: „4,30“ → −2, „2,5 · 10³“ → 2
export const lastPlaceOf = (m: Measured) => m.exp - partsOf(m).frac.length

// Mehrdeutig: ganze Zahl ohne Komma mit Nullen am Ende („1200“)
export const isAmbiguous = (m: Measured) => !m.mantissa.includes(',') && m.mantissa.endsWith('0')

// ---------------------------------------------------------------- Stellen zählen

// Welche Ziffern (ohne Komma, von links) zählt man? richtig: ab der ersten Ziffer ungleich 0 alle
export function significantMask(m: Measured): boolean[] {
  const { digits } = partsOf(m)
  const first = digits.search(/[1-9]/)
  return [...digits].map((_, i) => i >= first)
}

export const COUNT_RULES = ['phys-stellen-fuehrend', 'phys-stellen-endnull', 'phys-stellen-zwischennull', 'phys-stellen-nachkomma'] as const
export type CountRule = (typeof COUNT_RULES)[number]

// So zählt man mit einem typischen Fehler: führende Nullen mit, Nullen am Ende nach dem Komma nicht, Nullen zwischen
// Ziffern nicht, nur die Nachkommastellen
export function maskWith(m: Measured, rule: CountRule): boolean[] {
  const { int, frac, digits } = partsOf(m)
  const sig = significantMask(m)
  if (rule === 'phys-stellen-fuehrend') return [...digits].map(() => true)
  if (rule === 'phys-stellen-nachkomma') return [...digits].map((_, i) => i >= int.length)
  if (rule === 'phys-stellen-endnull') {
    const trailing = frac.length - frac.replace(/0+$/, '').length
    return sig.map((s, i) => s && i < digits.length - trailing)
  }
  const first = digits.search(/[1-9]/)
  const last = digits.length - 1 - [...digits].reverse().join('').search(/[1-9]/)
  return sig.map((s, i) => s && !(i > first && i < last && digits[i] === '0'))
}

export const countOf = (mask: readonly boolean[]) => mask.filter(Boolean).length
export const sigDigits = (m: Measured) => countOf(significantMask(m))

// Arten von Nullen in einem Messwert: führend, zwischen Ziffern, am Ende (nach der letzten Ziffer ungleich 0)
export function zeroKinds(m: Measured): { lead: boolean; middle: boolean; trail: boolean } {
  const { digits } = partsOf(m)
  const first = digits.search(/[1-9]/)
  const last = digits.length - 1 - [...digits].reverse().join('').search(/[1-9]/)
  return { lead: first > 0, middle: digits.slice(first, last + 1).includes('0'), trail: last < digits.length - 1 }
}

// ---------------------------------------------------------------- Schreiben

// Ganzer Teil mit schmalem Abstand je drei Ziffern ab fünf Ziffern („19\,440“), Komma als „{,}“
function plainLatex(mantissa: string): string {
  const [int, frac] = mantissa.split(',')
  const grouped = int.length >= 5 ? int.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,') : int
  return frac === undefined ? grouped : `${grouped}{,}${frac}`
}

const powerLatex = (exp: number) => (exp === 0 ? '' : ` \\cdot 10^{${exp}}`)

// Messwert als LaTeX: „0{,}0450“, „3{,}20 \cdot 10^{-4}“
export const measuredLatex = (m: Measured) => plainLatex(m.mantissa) + powerLatex(m.exp)

// als Text für Bilder und Vorlesehilfen: „0,0450“, „3,20 · 10^-4“
export const measuredText = (m: Measured) => m.mantissa + (m.exp === 0 ? '' : ` · 10^${m.exp}`)

// Messwert mit unterstrichenen Ziffern (mask über die Ziffern ohne Komma): „0{,}0\underline{450}“; das Komma gehört zum
// Strich, wenn beide Nachbarn markiert sind
export function markedLatex(m: Measured, mask: readonly boolean[]): string {
  const { int, frac } = partsOf(m)
  const items: { text: string; marked: boolean }[] = [...int].map((d, i) => ({ text: d, marked: mask[i] }))
  if (frac) {
    items.push({ text: '{,}', marked: mask[int.length - 1] && mask[int.length] })
    ;[...frac].forEach((d, i) => items.push({ text: d, marked: mask[int.length + i] }))
  }
  let out = ''
  let run = ''
  for (const item of items) {
    if (item.marked) run += item.text
    else {
      if (run) out += `\\underline{${run}}`
      run = ''
      out += item.text
    }
  }
  if (run) out += `\\underline{${run}}`
  return out + powerLatex(m.exp)
}

// Ziffern (ohne Komma) mit der ersten an der Stelle 10^e als Messwert: ohne Zehnerpotenz, wenn das eindeutig und gut
// lesbar ist (10⁻³ ≤ Wert < 10⁶), sonst mit
export function writeDigits(digits: string, e: number, scientific = false): Measured {
  const last = e - digits.length + 1
  const ambiguous = last > 0 || (last === 0 && digits.endsWith('0'))
  if (scientific || ambiguous || e < -3 || e >= 6) {
    const mantissa = digits.length > 1 ? `${digits[0]},${digits.slice(1)}` : digits
    return { mantissa, exp: e }
  }
  if (e < 0) return { mantissa: `0,${'0'.repeat(-e - 1)}${digits}`, exp: 0 }
  const int = digits.slice(0, e + 1)
  const frac = digits.slice(e + 1)
  return { mantissa: frac ? `${int},${frac}` : int, exp: 0 }
}

// ---------------------------------------------------------------- Runden

// Auf n signifikante Stellen runden (bei 5 auf) oder abschneiden; r > 0
export function roundTo(r: Rational, n: number, mode: 'round' | 'cut' = 'round', scientific = false): Measured {
  let e = exponentOf(r)
  const scaled = ratMul(r, pow10(n - 1 - e))
  let digits = mode === 'round' ? (2n * scaled.n + scaled.d) / (2n * scaled.d) : scaled.n / scaled.d
  if (digits === 10n ** BigInt(n)) {
    digits /= 10n
    e++
  }
  return writeDigits(digits.toString(), e, scientific)
}

// Auf d Nachkommastellen runden (der Fehler „Nachkommastellen statt signifikanter Stellen“); null, wenn dabei 0 herauskommt
export function roundToDecimals(r: Rational, d: number): Measured | null {
  const scaled = ratMul(r, pow10(d))
  const n = (2n * scaled.n + scaled.d) / (2n * scaled.d)
  if (n === 0n) return null
  const text = n.toString().padStart(d + 1, '0')
  const mantissa = d === 0 ? text : `${text.slice(0, text.length - d)},${text.slice(text.length - d)}`
  return { mantissa, exp: 0 }
}

// Anzeige des Taschenrechners: acht signifikante Stellen, Nullen am Ende weg
export function displayOf(r: Rational): Measured {
  const full = roundTo(r, 8)
  if (full.exp !== 0) return { mantissa: full.mantissa.replace(/,?0+$/, ''), exp: full.exp }
  return { mantissa: full.mantissa.includes(',') ? full.mantissa.replace(/,?0+$/, '') : full.mantissa, exp: 0 }
}

// Zahl der Nachkommastellen eines Messwerts ohne Zehnerpotenz (für den Fehler „Nachkommastellen“)
export const decimalsOf = (m: Measured) => (m.exp === 0 ? partsOf(m).frac.length : null)

// Folgt beim Runden auf n Stellen ein Aufrunden? (dann unterscheidet sich Abschneiden davon)
export const roundsUp = (r: Rational, n: number) => ratCmp(valueOf(roundTo(r, n)), valueOf(roundTo(r, n, 'cut'))) !== 0

// ---------------------------------------------------------------- Genauigkeit einer Angabe

// Zahl mit fester Stelle der letzten Ziffer (Hochzahl last) in der Schreibweise mit Hochzahl exp (0: ohne): Grenzen eines
// Bereichs, z. B. „4{,}295“ oder „2{,}45 \cdot 10^{3}“
export function fixedLatex(r: Rational, last: number, exp = 0): string {
  const mantissa = ratDiv(r, pow10(exp))
  const decimals = Math.max(0, exp - last)
  const text = toDecimalString(mantissa)
  if (text === null) throw new Error('Grenze ist keine Dezimalzahl')
  const [int, frac = ''] = text.split(',')
  if (frac.length > decimals) throw new Error(`Grenze ${text} hat mehr als ${decimals} Nachkommastellen`)
  const padded = decimals > 0 ? `${int},${frac.padEnd(decimals, '0')}` : int
  return plainLatex(padded) + powerLatex(exp)
}

export const fixedText = (latex: string) => latex.replace(/\{,\}/g, ',').replace(/\\,/g, ' ').replace(/ \\cdot 10\^\{(-?\d+)\}/, ' · 10^$1')

// Bereich, in dem der wahre Wert einer gerundeten Angabe liegt, als Grenzen (Werte) und die Stelle der letzten Ziffer
// der Grenzen. rule: wie man ihn mit einem typischen Fehler liest. shift: Hochzahl, um die die Angabe umgerechnet wird
// (2,50 km in m: 3)
export type RangeRule = 'richtig' | 'phys-genauigkeit-ganz' | 'phys-genauigkeit-abgeschnitten' | 'phys-genauigkeit-stelle'

export function rangeOf(m: Measured, rule: RangeRule, shift = 0): { lo: Rational; hi: Rational; last: number } {
  const v = ratMul(valueOf(m), pow10(shift))
  const place = lastPlaceOf(m) + shift
  const unit = pow10(place)
  const half = ratDiv(unit, rat(2))
  if (rule === 'richtig') return { lo: ratSub(v, half), hi: ratAdd(v, half), last: place - 1 }
  if (rule === 'phys-genauigkeit-ganz') return { lo: ratSub(v, unit), hi: ratAdd(v, unit), last: place }
  if (rule === 'phys-genauigkeit-abgeschnitten') return { lo: v, hi: ratAdd(v, unit), last: place }
  // falsche Stelle: Endnull nach dem Komma übersehen (eine Stelle gröber), sonst eine Stelle zu fein
  const coarse = m.mantissa.includes(',') && m.mantissa.endsWith('0')
  const step = coarse ? ratMul(half, rat(10)) : ratDiv(half, rat(10))
  return { lo: ratSub(v, step), hi: ratAdd(v, step), last: coarse ? place : place - 2 }
}
