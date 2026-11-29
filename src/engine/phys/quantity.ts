import type { Explanation } from '../explain/texts.ts'
import { type NumericAnswer, type Tolerance, type UnitChoice, judgeNumber } from '../quantity/judge.ts'
import { ONE, type Rational } from '../rational.ts'
import { physErrorRule } from './errorRules.ts'
import { type Unit, convertValue, dimOf, sameDim, unit, unitLatex, unitWords } from './units.ts'

// Freier Modus der Physik (M10 Schritt 1a-3, docs/PLAN-M10.md „Rechnungen, frei“): das Ergebnis als Zahl mit Einheit.
// Die Zahl kommt über den Ziffernblock der Chemie; die Einheit steht fest, wenn die Aufgabe sie nennt („in m/s“), sonst
// tippt man sie an. Dann zählt jede passende Einheit (750 m und 0,75 km); eine Einheit einer anderen Größe sagt die App
// ausdrücklich („Gesucht ist eine Länge, s ist die Einheit einer Zeit.“). Geprüft wird wie in Chemie (quantity/judge.ts).

// Name einer Größe zu ihrer Einheit (gleiche Dimension): mit Artikel im Nominativ und im Genitiv
const KINDS: readonly { readonly unit: string; readonly nom: string; readonly gen: string }[] = [
  { unit: 'm', nom: 'eine Länge', gen: 'einer Länge' },
  { unit: 'm^2', nom: 'eine Fläche', gen: 'einer Fläche' },
  { unit: 'm^3', nom: 'ein Volumen', gen: 'eines Volumens' },
  { unit: 's', nom: 'eine Zeit', gen: 'einer Zeit' },
  { unit: 'kg', nom: 'eine Masse', gen: 'einer Masse' },
  { unit: 'm/s', nom: 'eine Geschwindigkeit', gen: 'einer Geschwindigkeit' },
  { unit: 'm/s^2', nom: 'eine Beschleunigung', gen: 'einer Beschleunigung' },
  { unit: 'N', nom: 'eine Kraft', gen: 'einer Kraft' },
  // seit Schritt 3b-3 (Federn)
  { unit: 'N/m', nom: 'eine Federkonstante', gen: 'einer Federkonstante' },
  { unit: 'J', nom: 'eine Energie', gen: 'einer Energie' },
  { unit: 'W', nom: 'eine Leistung', gen: 'einer Leistung' },
  { unit: 'Pa', nom: 'ein Druck', gen: 'eines Drucks' },
  { unit: 'Hz', nom: 'eine Frequenz', gen: 'einer Frequenz' },
  { unit: 'kg/m^3', nom: 'eine Dichte', gen: 'einer Dichte' },
  { unit: 'rad', nom: 'ein Winkel', gen: 'eines Winkels' },
  { unit: 'rad/s', nom: 'eine Winkelgeschwindigkeit', gen: 'einer Winkelgeschwindigkeit' },
  { unit: 'rad/s^2', nom: 'eine Winkelbeschleunigung', gen: 'einer Winkelbeschleunigung' },
  { unit: 'K', nom: 'eine Temperatur', gen: 'einer Temperatur' },
  { unit: 'A', nom: 'eine Stromstärke', gen: 'einer Stromstärke' },
  { unit: 'V', nom: 'eine Spannung', gen: 'einer Spannung' },
  { unit: 'kg*m/s', nom: 'ein Impuls', gen: 'eines Impulses' },
  { unit: 'm^3/s', nom: 'ein Durchfluss', gen: 'eines Durchflusses' },
]

// Name der Größe zu einer Einheit; null, wenn die Liste sie nicht kennt
export function kindOf(u: Unit): { readonly nom: string; readonly gen: string } | null {
  const d = dimOf(u).join()
  return KINDS.find((k) => dimOf(unit(k.unit)).join() === d) ?? null
}

// Einheiten zum Antippen für ein Ergebnis in target (Kurzschreibweise wie „m“, „kHz“, „m/s^2“, sie ist auch der Schlüssel
// des Knopfs), in der angegebenen Reihenfolge. Einheiten derselben Größe rechnen in target um, die anderen tragen den
// Hinweis. asked: Name der gesuchten Größe mit Artikel, wenn er genauer ist als der aus der Einheit (z. B. „eine Arbeit“
// statt „eine Energie“).
export function unitChoices(target: string, options: readonly string[], asked?: string): UnitChoice[] {
  const goal = unit(target)
  const wanted = asked ?? kindOf(goal)?.nom
  return options.map((text): UnitChoice => {
    const u = unit(text)
    const base = { id: text, latex: unitLatex(u), words: unitWords(u) }
    if (sameDim(u, goal)) return { ...base, factor: convertValue(ONE, u, goal) }
    const other = kindOf(u)
    if (!wanted || !other) throw new Error(`Kein Name für die Größe zu ${target} oder ${text}`)
    return { ...base, factor: null, note: `Gesucht ist ${wanted}, $${base.latex}$ ist die Einheit ${other.gen}.` }
  })
}

// Toleranz bei Temperaturen (Nullpunkt willkürlich, M10 Schritt 1a-3): richtig bis 0,5 % daneben (so weit liegt höchstens
// ein auf drei gültige Ziffern gerundeter Wert daneben) oder bis 0,05 Grad. Mit 1 % gälte bei 600 °C das vergessene „+ 32“
// (1080 °F statt 1112 °F, 2,9 % daneben) als Rundungsfrage.
export const TEMPERATURE_TOLERANCE: Tolerance = { share: 0.005, absolute: 0.05 }

// Antwort für den freien Modus aus der Lösung und den Werten typischer Fehler (in derselben Einheit unitTex, LaTeX).
// Fehler ohne Zahl fallen weg, ebenso Fehler, die eingetippt als richtig gälten (z. B. 293 K statt 293,15 K bei drei
// gültigen Ziffern), und Fehler, die einem früheren zu nah liegen (der frühere gewinnt). units: Einheiten zum Antippen
// (unitChoices), ohne sie steht unitTex fest hinter dem Feld; tolerance: eigene Toleranz statt 1 %; also: weitere richtige
// Werte (mit gerundetem Zwischenergebnis weitergerechnet, eine Abnahme mit Vorzeichen)
export function physNumeric(
  correct: Rational,
  wrong: readonly { readonly rule: string; readonly value?: Rational }[],
  unitTex: string,
  { units, tolerance, also }: { readonly units?: readonly UnitChoice[]; readonly tolerance?: Tolerance; readonly also?: readonly Rational[] } = {},
): NumericAnswer {
  const answer: NumericAnswer = {
    value: correct,
    unit: unitTex,
    wrongs: [],
    ...(units ? { units } : {}),
    ...(tolerance ? { tolerance } : {}),
    ...(also && also.length > 0 ? { also } : {}),
  }
  const kept: { rule: string; value: Rational; why: Explanation }[] = []
  for (const w of wrong) {
    const value = w.value
    if (!value || judgeNumber(value, answer).kind === 'correct') continue
    if (kept.some((k) => judgeNumber(value, { ...answer, value: k.value }).kind === 'correct')) continue
    kept.push({ rule: w.rule, value, why: physErrorRule(w.rule).why })
  }
  return { ...answer, wrongs: kept }
}
