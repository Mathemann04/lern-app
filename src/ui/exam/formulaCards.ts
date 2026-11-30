// Formelsammlung der Probeklausur (S9b): Lernkarten, deren Formeln darin stehen, in dieser Reihenfolge. Nur Karten mit
// Rechenformeln und Konstanten, keine Wissenskarten (deren Merksätze wären in der Klausur schon die Antwort, z. B. die
// Ionenladungen je Hauptgruppe). Ein Test prüft, dass es jede Karte gibt und sie Formeln hat.
export const FORMULA_CARDS: readonly string[] = [
  'atombau-kernsymbol',
  'atombau-ionen',
  'atombau-licht',
  'stoffmenge-mol',
  'stoffmenge-n-m-m',
  'loesungen-konzentration',
  'loesungen-ansetzen',
  'loesungen-massenanteil',
  'loesungen-massenkonzentration',
  'loesungen-volumenanteil',
  'loesungen-ppm',
  'loesungen-molvolumen',
  'loesungen-gasgesetz',
  'ionen-born-haber',
  'met-bindungsordnung',
  'gg-mwg',
  'en-reaktionsenthalpie',
  'en-entropie',
  'en-freie-enthalpie',
  'en-grenztemperatur',
  'en-freie-enthalpie-k',
]

// Formelsammlung Mathematik MB1, lineare Algebra (M13 Schritt 2): wie die Formelsammlung, die in der Klausur erlaubt ist,
// nur Formeln (Längen, Produkte, Flächen, Abstände, Determinanten, Inverse), keine Rechenwege
export const MATH_LA_FORMULA_CARDS: readonly string[] = [
  'vec-laenge',
  'vec-skalar',
  'vec-winkel',
  'vec-projektion',
  'vec-kreuz',
  'vec-flaeche',
  'vec-spat',
  'vec-volumen',
  'gl-gerade',
  'gl-ebene',
  'gl-koordinatenform',
  'gl-hesse',
  'gl-abstand-ebene',
  'gl-abstand-gerade',
  'gl-abstand-windschief',
  'gl-schnittwinkel',
  'mat-produkt',
  'det-zwei',
  'det-sarrus',
  'det-entwickeln',
  'det-regeln',
  'inv-formel',
  'inv-regeln',
  'cramer-regel',
]

// Formelsammlung Mathematik MB1, Analysis (M13 Schritt 8b-5): Ableitungen der Grundfunktionen und die Regeln, Umformen mit
// ln, L’Hospital und wer schneller wächst, e und ln umkehren, Tangentengleichung; keine Rechenwege (Kurvendiskussion,
// Asymptoten, Skizze, Graph ablesen), deren Merksätze wären in der Klausur schon die Antwort
export const MATH_AN_FORMULA_CARDS: readonly string[] = [
  'power',
  'rewrite',
  'constant-factor',
  'sum',
  'product',
  'quotient',
  'chain',
  'exp',
  'ln',
  'exp-base',
  'log-base',
  'sin-cos',
  'tan',
  'arcsin-arccos',
  'arctan',
  'hyperbolic',
  'umformen-ln',
  'lim-hospital',
  'lim-unendlich',
  'fkt-exp-ln',
  'unt-tangente',
]

// Formelsammlung je Probeklausur in Mathe (Schlüssel wie in MATH_MOCKS); ein Test prüft, dass jede eine hat. Die ganze
// Probeklausur (M13 Schritt 9) hat beide, in der Reihenfolge der Klausur: erst Analysis, dann lineare Algebra
export const MATH_FORMULA_CARDS: Readonly<Record<string, readonly string[]>> = {
  'mathe-ganz': [...MATH_AN_FORMULA_CARDS, ...MATH_LA_FORMULA_CARDS],
  'mathe-la': MATH_LA_FORMULA_CARDS,
  'mathe-an': MATH_AN_FORMULA_CARDS,
}
