import { asRational } from '../expr/types.ts'
import { type WrongAnswer, symbolicExponent } from './errorRules.ts'

// Wie typisch ein Fehler beim Ableiten ist (M13 Schritt 4a-2, seit Schritt 4b-2 eigene Datei, weil auch das Bild
// „Tangente und Steigung“ den typischsten Fehler zeigt): 3 sehr oft (innere Ableitung vergessen, Vorzeichen im Zähler der
// Quotientenregel, Sinus und Kosinus, Schreibweise sin² x, die Fallen der Klausur „abl-“), 1 selten oder sofort als falsch zu
// erkennen (Exponent nicht verringert, Konstante bleibt stehen, Potenzregel bei e hoch, äußere Ableitung an der falschen
// Stelle, innere Ableitung eingesetzt, mit der inneren Funktion malgenommen), sonst 2
const VERY_TYPICAL = new Set(['chain-inner-forgotten', 'quotient-numerator-swapped', 'sin-sign', 'cos-sign', 'notation-power-on-name'])
const RARE = new Set([
  'power-exponent-not-reduced',
  'constant-summand-kept',
  'exp-power-rule',
  'exp-base-power-rule',
  'chain-outer-wrong-argument',
  'chain-inner-derivative-substituted',
  'chain-times-inner-function',
])

export function typicality(answer: WrongAnswer): number {
  const id = answer.errorRule.id
  // beim Tangens ist das Minus wie bei tanh eine Verwechslung wie andere auch
  if (id === 'abl-tan-wie-tanh') return 2
  if (id.startsWith('abl-') || VERY_TYPICAL.has(id)) return 3
  // bei x^e liegt e · x^e nahe (Falle der Klausur)
  if (id === 'power-exponent-not-reduced' && symbolicExponent(answer.node)) return 2
  // bei einer Wurzel (Exponent ½) ergibt „1 nur vom Zähler abgezogen“ eine Zahl ohne Wurzel: fällt sofort auf
  if (id === 'power-fraction-numerator-only') {
    const n = answer.node.parts.exponent ? asRational(answer.node.parts.exponent) : null
    return n && n.n === 1n ? 1 : 2
  }
  return RARE.has(id) ? 1 : 2
}
