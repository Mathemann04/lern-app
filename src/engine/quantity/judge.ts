import type { Explanation } from '../explain/texts.ts'
import { formatLatex } from './numberDe.ts'
import { type Rational, ratAbs, ratDiv, ratEq, ratMul, ratSign, ratSub, ratToNumber } from '../rational.ts'

// Urteil über eine eingegebene Zahl im freien Modus (docs/CHEMIE.md §7), allgemein (Chemie, später
// Werkstoffkunde und Physik). Reihenfolge: richtig (höchstens 1 % daneben), typischer Fehler (höchstens 1 %
// neben seinem Wert), fast (1 bis 4 % daneben: „Prüfe deine Rundung", zählt nicht als Fehler), sonst falsch.
// Genaue Werte (Teilchenzahlen, Ladungen, Koeffizienten) müssen genau stimmen, ein „fast" gibt es dort nicht.

export const TOLERANCE = 0.01
export const CLOSE = 0.04

export type NumericAnswer = {
  // genauer Wert (mit den Werten der Aufgabe gerechnet)
  readonly value: Rational
  // Einheit als LaTeX hinter dem Feld, z. B. „\mathrm{g/mol}"; leer ohne Einheit
  readonly unit: string
  // genau stimmen (ganze Zahlen wie Protonen oder Ladung) statt Toleranz
  readonly exact?: boolean
  // Werte typischer Fehler (bei Toleranz schon mindestens 6 % neben der Lösung und 3 % auseinander), mit
  // „Warum ist das falsch?"
  readonly wrongs: readonly { readonly rule: string; readonly value: Rational; readonly why?: Explanation }[]
  // kurzer Hinweis unter dem Feld (Text mit Formeln), z. B. „Ladung als Zahl mit Vorzeichen"
  readonly note?: string
  // ebenfalls richtig, z. B. mit dem gerundeten Zwischenergebnis weitergerechnet (e hoch ln K)
  readonly also?: readonly Rational[]
  // Einheit zum Antippen statt der festen unit (Physik, M10 Schritt 1a-3): Jede passende Einheit zählt, die Zahl wird
  // in unit umgerechnet und dann wie sonst geprüft; eine Einheit einer anderen Größe meldet judgeQuantity eigens
  readonly units?: readonly UnitChoice[]
  // eigene Toleranz statt 1 % (Physik, M10 Schritt 1a-3: Temperaturen, deren Nullpunkt willkürlich liegt): richtig
  // höchstens so weit daneben wie der größere der beiden Werte (share relativ zum Wert, absolute als Betrag), „fast“
  // höchstens viermal so weit, ein typischer Fehler höchstens so weit neben seinem Wert
  readonly tolerance?: Tolerance
  // Beträge und Stückzahlen (Konstruktion, M15 Schritt 2): Einheit als Text, z. B. „€ im Jahr“ (KaTeX kennt kein Eurozeichen); die Zahl
  // steht dann ohne Zehnerpotenz mit Abständen bei den Tausendern da. unit bleibt für Stellen, die nur Formeln zeigen
  readonly plain?: string
}

// Tausender mit schmalem Abstand, erst ab fünf Ziffern vor dem Komma (Beträge und Stückzahlen, plain)
export const groupedTex = (tex: string) => tex.replace(/^(-?)(\d{5,})/, (_, sign: string, digits: string) => sign + digits.replace(/\B(?=(\d{3})+$)/g, '\\,'))
// eingetippte Zahl mit ihrer Einheit als Text mit Formel, z. B. „$1{,}85\,\mathrm{g}$“ oder „$17\,600$ € im Jahr“
export const typedNumberTex = (value: Rational, { unit, plain }: Pick<NumericAnswer, 'unit' | 'plain'>) =>
  plain !== undefined ? `$${groupedTex(formatLatex(value, { significant: 12, scientific: false }))}$\u00a0${plain}` : `$${formatLatex(value, { significant: 12 })}${unit ? `\\,${unit}` : ''}$`

export type Tolerance = { readonly share: number; readonly absolute: number }

// Eine Einheit zum Antippen, z. B. „km“ neben „m“ (gleiche Größe) oder „s“ (andere Größe)
export type UnitChoice = {
  // Schlüssel, eindeutig unter den Knöpfen, z. B. „km“
  readonly id: string
  // Einheit als LaTeX, z. B. „\mathrm{km}"
  readonly latex: string
  // in Worten für Vorlesehilfen, z. B. „Kilometer“
  readonly words: string
  // Zahl in dieser Einheit mal factor ergibt die Zahl in unit; null: Einheit einer anderen Größe
  readonly factor: Rational | null
  // bei einer anderen Größe: was nicht passt (Text mit Formeln), z. B. „Gesucht ist eine Länge, $\mathrm{s}$ ist die
  // Einheit einer Zeit.“
  readonly note?: string
}

export type Verdict =
  | { readonly kind: 'correct' }
  | { readonly kind: 'error'; readonly rule: string }
  | { readonly kind: 'close' }
  | { readonly kind: 'wrong' }

// Urteil über Zahl und Einheit: zusätzlich „Einheit einer anderen Größe“ mit Hinweis
export type QuantityVerdict = Verdict | { readonly kind: 'unit'; readonly note: string }

// relativer Abstand |a − b| / |b|; b = 0: 0 nur bei a = 0, sonst unendlich
function distance(a: Rational, b: Rational): number {
  if (ratSign(b) === 0) return ratSign(a) === 0 ? 0 : Infinity
  return ratToNumber(ratAbs(ratDiv(ratSub(a, b), b)))
}

const near = (input: Rational, target: Rational, exact: boolean | undefined, share: number) => (exact ? ratEq(input, target) : distance(input, target) <= share + 1e-12)

// Abstand zum Ziel in Vielfachen der eigenen Toleranz (höchstens 1: richtig bzw. der Fehler, höchstens 4: „fast“)
function gap(input: Rational, target: Rational, { share, absolute }: Tolerance): number {
  const allowed = Math.max(absolute, share * Math.abs(ratToNumber(target)))
  return ratToNumber(ratAbs(ratSub(input, target))) / allowed
}

function judgeWithTolerance(input: Rational, answer: NumericAnswer, tolerance: Tolerance): Verdict {
  const within = (target: Rational, times: number) => gap(input, target, tolerance) <= times + 1e-9
  if ([answer.value, ...(answer.also ?? [])].some((v) => within(v, 1))) return { kind: 'correct' }
  const errors = answer.wrongs.filter((w) => within(w.value, 1))
  const error = errors.reduce<(typeof errors)[number] | undefined>((best, w) => (!best || gap(input, w.value, tolerance) < gap(input, best.value, tolerance) ? w : best), undefined)
  if (error) return { kind: 'error', rule: error.rule }
  if (within(answer.value, CLOSE / TOLERANCE)) return { kind: 'close' }
  return { kind: 'wrong' }
}

export function judgeNumber(input: Rational, answer: NumericAnswer): Verdict {
  if (answer.tolerance && !answer.exact) return judgeWithTolerance(input, answer, answer.tolerance)
  if ([answer.value, ...(answer.also ?? [])].some((v) => near(input, v, answer.exact, TOLERANCE))) return { kind: 'correct' }
  // liegen zwei Fehlerwerte nah beieinander, gewinnt der nächste (bei gleichem Abstand der erste)
  const errors = answer.wrongs.filter((w) => near(input, w.value, answer.exact, TOLERANCE))
  const error = errors.reduce<(typeof errors)[number] | undefined>((best, w) => (!best || distance(input, w.value) < distance(input, best.value) ? w : best), undefined)
  if (error) return { kind: 'error', rule: error.rule }
  if (!answer.exact && near(input, answer.value, false, CLOSE)) return { kind: 'close' }
  return { kind: 'wrong' }
}

// Zahl mit Einheit (Physik, M10 Schritt 1a-3): unit ist die Id einer der Einheiten zum Antippen (answer.units); ohne
// Einheiten zum Antippen zählt nur die Zahl (in der festen Einheit). Erst die Art der Einheit, dann die Zahl in der
// Einheit der Lösung: 750 m und 0,75 km sind beide richtig.
export function judgeQuantity(input: Rational, unit: string | null, answer: NumericAnswer): QuantityVerdict {
  if (!answer.units) return judgeNumber(input, answer)
  const choice = answer.units.find((u) => u.id === unit)
  if (!choice) throw new Error(`Keine Einheit ${unit ?? '(leer)'} zum Antippen`)
  if (!choice.factor) return { kind: 'unit', note: choice.note ?? '' }
  return judgeNumber(ratMul(input, choice.factor), answer)
}
