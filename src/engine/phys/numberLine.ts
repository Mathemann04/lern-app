import { type Rational, rat, ratAdd, ratDiv, ratMul, ratSub, ratToNumber } from '../rational.ts'
import { type Measured, exponentOf, fixedLatex, fixedText, lastPlaceOf, measuredText, pow10, rangeOf, roundTo, valueOf } from './digits.ts'

// Bild „Zahlenstrahl“ (M10 Schritt 1b-1): erscheint nach der Antwort. Bei der Genauigkeit einer Angabe zeigt es den Bereich,
// in dem der wahre Wert liegt (eine halbe Einheit der letzten Stelle nach beiden Seiten); beim Runden die Anzeige des
// Taschenrechners zwischen den beiden gerundeten Nachbarn, die Mitte dazwischen und den Nachbarn, auf den gerundet wird.
// Die Engine rechnet alle Stellen exakt; die Oberfläche (ui/phys/NumberLine.tsx) zeichnet nur.

export type NumberLine = {
  // Ausschnitt des Strahls (Zahlen in der Einheit der Aufgabe)
  readonly from: number
  readonly to: number
  // Striche: große mit Beschriftung, kleine je Zehntel einer Einheit der letzten Stelle
  readonly ticks: readonly { readonly at: number; readonly major: boolean; readonly label?: string }[]
  // der Wert der Aufgabe (Angabe bzw. Anzeige)
  readonly mark: { readonly at: number; readonly label: string }
  // Bereich des wahren Werts (Genauigkeit)
  readonly range?: { readonly from: number; readonly to: number; readonly fromLabel: string; readonly toLabel: string }
  // Mitte zwischen den gerundeten Nachbarn (Runden): ab hier wird aufgerundet
  readonly half?: { readonly at: number; readonly label: string }
  // gerundeter Wert (Runden)
  readonly target?: { readonly at: number; readonly label: string }
  // Einheit als Text, z. B. „m²“
  readonly unit: string
  // Beschreibung für Vorlesehilfen
  readonly words: string
}

const SUP: Readonly<Record<string, string>> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
// Text mit Hochzahl als Unicode für die Beschriftung im Bild: „2,45 · 10³“
export const labelText = (text: string) => fixedText(text).replace(/ · 10\^(-?\d+)/, (_, e: string) => ` · 10${[...e].map((c) => SUP[c]).join('')}`)
const measuredLabel = (m: Measured) => labelText(measuredText(m).replace(/ · 10\^(-?\d+)/, ' · 10^$1'))

// Striche von lo bis hi im Abstand step (lo, hi Vielfache von step); große Striche an den Stellen in majors
function ticksOf(lo: Rational, hi: Rational, step: Rational, majors: readonly { at: Rational; label: string }[]) {
  const count = Math.round(ratToNumber(ratDiv(ratSub(hi, lo), step)))
  const ticks: { at: number; major: boolean; label?: string }[] = []
  for (let i = 0; i <= count; i++) {
    const at = ratAdd(lo, ratMul(step, rat(i)))
    const major = majors.find((m) => Math.abs(ratToNumber(ratSub(m.at, at))) < ratToNumber(step) / 2)
    ticks.push(major ? { at: ratToNumber(at), major: true, label: major.label } : { at: ratToNumber(at), major: false })
  }
  return ticks
}

// Genauigkeit: Angabe m (umgerechnet um shift Zehnerpotenzen), Grenzen in der Schreibweise mit Hochzahl exp
export function rangeLine(m: Measured, shift: number, exp: number, unit: string): NumberLine {
  const v = ratMul(valueOf(m), pow10(shift))
  const place = lastPlaceOf(m) + shift
  const one = pow10(place)
  const lo = ratSub(v, one)
  const hi = ratAdd(v, one)
  const range = rangeOf(m, 'richtig', shift)
  const text = (r: Rational, last: number) => labelText(fixedLatex(r, last, exp))
  const vText = text(v, place)
  const fromLabel = text(range.lo, range.last)
  const toLabel = text(range.hi, range.last)
  return {
    from: ratToNumber(lo),
    to: ratToNumber(hi),
    ticks: ticksOf(lo, hi, ratDiv(one, rat(10)), [
      { at: lo, label: text(lo, place) },
      { at: v, label: vText },
      { at: hi, label: text(hi, place) },
    ]),
    mark: { at: ratToNumber(v), label: vText },
    range: { from: ratToNumber(range.lo), to: ratToNumber(range.hi), fromLabel, toLabel },
    unit,
    words: `Zahlenstrahl um ${vText} ${unit}: Der wahre Wert liegt zwischen ${fromLabel} und ${toLabel} ${unit}.`,
  }
}

// Runden: Anzeige r zwischen den Nachbarn mit n signifikanten Stellen
export function roundLine(r: Rational, n: number, display: Measured, unit: string): NumberLine {
  const cut = roundTo(r, n, 'cut', true)
  const lo = valueOf(cut)
  const place = exponentOf(lo) - n + 1
  const one = pow10(place)
  const hi = ratAdd(lo, one)
  const mid = ratAdd(lo, ratDiv(one, rat(2)))
  const rounded = roundTo(r, n)
  const up = ratToNumber(valueOf(rounded)) > ratToNumber(lo)
  const loLabel = measuredLabel(roundTo(lo, n))
  const hiLabel = measuredLabel(roundTo(hi, n))
  const midLabel = labelText(fixedLatex(mid, place - 1, 0))
  const shown = measuredLabel(display)
  return {
    from: ratToNumber(lo),
    to: ratToNumber(hi),
    ticks: ticksOf(lo, hi, ratDiv(one, rat(10)), [
      { at: lo, label: loLabel },
      { at: hi, label: hiLabel },
    ]),
    mark: { at: ratToNumber(r), label: shown },
    half: { at: ratToNumber(mid), label: midLabel },
    target: { at: ratToNumber(up ? hi : lo), label: up ? hiLabel : loLabel },
    unit,
    words: `Zahlenstrahl von ${loLabel} bis ${hiLabel} ${unit}: Die Anzeige ${shown} liegt ${up ? 'auf oder über' : 'unter'} der Mitte ${midLabel}, darum wird auf ${up ? hiLabel : loLabel} ${up ? 'auf' : 'ab'}gerundet.`,
  }
}
