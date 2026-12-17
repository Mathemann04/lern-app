import type { Explanation } from '../explain/texts.ts'
import type { Expr } from '../expr/types.ts'
import type { GuidedStep } from '../guided/types.ts'
import type { DragStep } from '../linalg/drag.ts'
import type { StaticsFigure } from '../mech/figure.ts'
import type { ThermoFigure } from '../phys/thermo.ts'
import type { NumericAnswer } from '../quantity/judge.ts'
import type { Rational } from '../rational.ts'

// Freier Modus, für alle Themen gleich: Die Engine eines Themas bereitet eine Aufgabe vor und
// prüft jede Eingabe; die Oberfläche (ui/free/) kennt nur diese Typen. Texte mit $…$-Formeln.

export type FreeVerdict = {
  // correct: richtig und fertig; unfinished: richtig gerechnet, aber noch nicht fertig (zählt nicht
  // als Fehler); unreadable: nicht lesbar (zählt nicht); wrong: falsch
  readonly kind: 'correct' | 'unfinished' | 'unreadable' | 'wrong'
  readonly title: string
  readonly message?: string
  // erkannter typischer Fehler, „Warum ist das falsch?" auf Knopfdruck
  readonly error?: { readonly id: string; readonly name: string; readonly why: Explanation }
  // Erklärung, die gleich zu sehen ist
  readonly explanation?: Explanation
  // Eingabe in Kästchen (FreeTask.entries): je Teil und Eintrag, ob das Kästchen markiert wird (falsch, leer, nicht fertig)
  readonly marks?: readonly (readonly boolean[])[]
  // die gelesene Eingabe als Term (Ableiten, M13 Schritt 4b-2: ihr Graph im Bild „Tangente und Steigung“)
  readonly answer?: Expr
}

// Bildschirm-Tastatur: beim Ableiten alle Funktionen, bei Brüchen die Buchstaben der Aufgabe, bei
// Bausteinen e^x, ln, sin, cos, tan und bei Wurzeln √; beim Umstellen die Buchstaben der Aufgabe
// (bis zu sieben) und bei Wurzeln √
export type KeyboardSpec =
  // constants: Tasten e und π statt y und Komma (Aufgaben mit x^e, π², ln π …, M13 Schritt 4a-2)
  | { readonly kind: 'derivative'; readonly constants?: boolean }
  // nthRoot: auch die Taste für die n-te Wurzel (Wurzelgesetze, M13 Schritt 5c-2b); logs: Tasten ln, lg, log_a und e ('log')
  // bzw. nur e ('exp') bei den Logarithmengesetzen (M13 Schritt 5c-3a)
  | { readonly kind: 'fraction'; readonly letters: readonly string[]; readonly blocks: boolean; readonly root: boolean; readonly imag?: boolean; readonly hyperbolic?: boolean; readonly nthRoot?: boolean; readonly logs?: 'log' | 'exp'; readonly comma?: boolean }
  | { readonly kind: 'rearrange'; readonly letters: readonly string[]; readonly root: boolean; readonly exp?: boolean; readonly trig?: boolean; readonly pi?: boolean }
  // Vektoren (M7): Zahlen, Brüche, Wurzeln, Klammern, Komma
  | { readonly kind: 'vector' }
  // Grenzwerte (M13 Schritt 3a): Zahlen, Brüche, Wurzel, π, e hoch, ln, ∞
  | { readonly kind: 'limit' }
  // Umkehrfunktion (M13 Schritt 5a-1): x, Hochzahlen, Klammern, Wurzel, dritte Wurzel, e hoch, ln; param: Taste für den
  // Parameter der Funktion (M13 Schritt 5a-2b)
  | { readonly kind: 'inverse'; readonly param?: 'a' | 'k' }
  // Funktion untersuchen (M13 Schritt 6b-2, Klausuraufgabe): Zahlen, Brüche, Semikolon für Listen von Stellen, x, Hochzahlen, Klammern;
  // exp: dazu e hoch, ln und Wurzel für Stellen wie e^{2} (Kurvendiskussion, M13 Schritt 8b-3)
  | { readonly kind: 'curve'; readonly exp?: boolean }

// Ein Teil des Ergebnisses, je Eintrag ein Kästchen (M7): Vektor als Spalte, Punkt als Zeile, eine Zahl, zwei Lösungen
// in beliebiger Reihenfolge. label ist LaTeX vor den Kästchen („\overrightarrow{AB} =", „Q", „t")
// Seit Schritt 2: choice (Auswahl unter options, eine Antwort) und inequality (Zeichen < oder > aus options, dann ein
// Kästchen); suffix steht hinter dem Kästchen einer Zahl (z. B. ^\circ). Seit M13 Schritt 4b-1: term (ein breites Kästchen
// für einen ganzen Term, z. B. eine Ableitung; der Name steht darüber)
export type EntryGroup = {
  readonly shape: 'vector' | 'point' | 'number' | 'solutions' | 'choice' | 'inequality' | 'param' | 'equation' | 'matrix' | 'term'
  readonly label: string
  readonly count: number
  readonly options?: readonly string[]
  readonly suffix?: string
  // Parameterform einer Geraden oder Ebene (M7 Schritt 6): Namen der Parameter; Spalten: Stützvektor, dann je Parameter
  // eine Richtung. Koordinatenform (equation): vier Kästchen, Zahl vor x, y, z und rechte Seite
  readonly params?: readonly string[]
  // Matrix (M7 Schritt 8a): Zahl der Spalten, die Kästchen Zeile für Zeile
  readonly cols?: number
  // Name des Kästchens für Vorlesehilfen, wo der übliche nicht passt (term: sonst „Deine Ableitung“; M13 Schritt 5a-2a:
  // „Deine Umkehrfunktion“)
  readonly name?: string
}

export type FreeTask = {
  // vor dem Eingabefeld, z. B. f'(x) = (LaTeX)
  readonly answerLabel: string
  // Name des Eingabefelds für Vorlesehilfen, z. B. „Deine Ableitung"
  readonly inputLabel: string
  readonly keyboard: KeyboardSpec
  check(latex: string): FreeVerdict
  // Gleichungen mit Zahlen (M6 Schritt 4b-3): Knopf „Keine Lösung", er prüft NO_SOLUTION_INPUT
  readonly noSolution?: true
  // Beschriftung dieses Knopfs, ohne Angabe „Keine Lösung" (Grenzwerte: „Existiert nicht")
  readonly noSolutionLabel?: string
  // Eingabe in Kästchen statt in einem Feld (M7, Vektoren): dann prüft checkEntries alle Kästchen zusammen
  readonly entries?: readonly EntryGroup[]
  checkEntries?(input: readonly (readonly string[])[]): FreeVerdict
  // Pfeil ziehen (M7 Schritt 2b): Die Antwort ist eine Stelle im Bild, checkDrag prüft sie (Zieh-Aufgaben ohne
  // eindeutiges Ergebnis). Bei Zieh-Aufgaben mit Ergebnis (Parameter) gibt es entries und dazu das Bild zum Ausprobieren.
  readonly drag?: DragStep
  checkDrag?(at: readonly number[]): FreeVerdict
  // Ziffern-Tipp (M11 Schritt 1b-2a): je gesuchter Größe die Ziffern des Ergebnisses ohne Komma, Einheit und führende
  // Nullen, dazu das Vorzeichen, wie die „Lösungsstellen“ der Übungsblätter; label ist LaTeX, z. B. F_{Ax}
  readonly digits?: readonly { readonly label: string; readonly negative: boolean; readonly digits: string }[]
  // Größe mit Einheit (Physik, M10 Schritt 1a-3): Zahl über den Ziffernblock (ui/numeric/NumberAnswer.tsx), Einheit fest oder
  // zum Antippen (answer.units); label (LaTeX) steht vor der Zahl, z. B. „f =“, leer ohne. thermo: Bild „drei Skalen“ unter der
  // Aufgabe (nur, wenn es keinen Zwischenschritt verrät). checkQuantity prüft Zahl und gewählte Einheit (null: feste Einheit).
  // keyboard und check sind dann ohne Bedeutung.
  readonly quantity?: { readonly label: string; readonly answer: NumericAnswer; readonly thermo?: ThermoFigure }
  checkQuantity?(value: Rational, unit: string | null): FreeVerdict
  // Pfeile setzen (M11 Schritt 2b-2): je Gruppe (Anschluss) Kräfte und Momente aus einer Leiste unter dem Bild; das Bild
  // zeigt sie sofort. checkArrows prüft alle zusammen, marks im Urteil je Gruppe ein Eintrag. keyboard und check sind dann
  // ohne Bedeutung
  readonly arrows?: ArrowSetting
  checkArrows?(choice: ArrowChoice): FreeVerdict
  // Erst wählen, dann Pfeile setzen (M11 Schritt 2d-2b, „Vom echten Ding zum Modell“): vor den Pfeilen je Gruppe (Stelle) genau
  // eine Kachel wählen, unter dem Bild der Aufgabe. checkPicks prüft alle zusammen (marks je Gruppe ein Eintrag); erst wenn es
  // „correct“ meldet, geht es mit arrows weiter (das ist dann noch nicht das Ende der Aufgabe)
  readonly picks?: PickSetting
  checkPicks?(choice: PickChoice): FreeVerdict
  // Arbeitsauftrag im freien Modus, wenn er anders lautet als im geführten (Freischneiden Stufe 3: geführt „Prüfe …“)
  readonly instruction?: string
  // „Lösungsweg aufdecken“ im freien Modus, wenn er anders verläuft als der geführte (Pfeile setzen: je Anschluss ein Schritt)
  readonly solution?: readonly GuidedStep[]
}

// Pfeile setzen (M11 Schritt 2b-2, allgemein, auch für Physik): Eine Möglichkeit ist eine Wirkungslinie (oder ein Moment)
// mit zwei Richtungssinnen. Antippen schaltet wie die Orbital-Kästchen der Chemie: kein Pfeil → erster Sinn → zweiter
// Sinn → kein Pfeil. senses: Richtungen in Grad gegen den Uhrzeigersinn ab der x-Achse (null beim Moment: erst gegen, dann
// im Uhrzeigersinn); word steht auf dem Knopf (Text mit Formeln, z. B. „waagrecht“, „$\parallel$ Seil“, „Moment“), speech und senseWords lesen
// Vorlesehilfen vor („waagrecht in A“, „nach rechts“)
export type ArrowOption = {
  readonly id: string
  readonly word: string
  readonly speech: string
  readonly senses: readonly [number, number] | null
  readonly senseWords: readonly [string, string]
}

// title: Text mit Formeln, z. B. „$A$: Festlager“; section: Überschrift über einer Reihe von Gruppen, z. B. „Linker Teil“
// (Freischneiden mit mehreren Teilen, M11 Schritt 2c-3); sie steht über der ersten Gruppe mit einer neuen Überschrift
export type ArrowGroup = { readonly id: string; readonly title: string; readonly options: readonly ArrowOption[]; readonly section?: string }

// gewählte Pfeile: je Möglichkeit 0 (kein Pfeil), 1 (erster Sinn) oder 2 (zweiter Sinn); fehlt eine, ist sie 0
export type ArrowChoice = Readonly<Record<string, 0 | 1 | 2>>

export type ArrowSetting = {
  readonly groups: readonly ArrowGroup[]
  // Satz über der Leiste (Text mit Formeln)
  readonly prompt: string
  // Bild mit den gewählten Pfeilen (Mechanik: Tragwerk, Lager blass, wo schon ein Pfeil steht; Ausschnitt fest)
  figure(choice: ArrowChoice): StaticsFigure
}

// Erst wählen (M11 Schritt 2d-2b, allgemein gebaut): eine Kachel mit Wort (Text mit Formeln) und kleinem Bild. icon nennt das
// Bild (Mechanik: Lager und Verbindungen, ui/draw/PickPalette.tsx); speech liest Vorlesehilfen vor
export type PickOption = { readonly id: string; readonly word: string; readonly speech: string; readonly icon: string }
// title: Text mit Formeln, z. B. „$A$: der Fuß auf dem rauen Boden“; section: Überschrift über einer Reihe von Gruppen
export type PickGroup = { readonly id: string; readonly title: string; readonly options: readonly PickOption[]; readonly section?: string }
// gewählte Kacheln: je Gruppe die Id der Kachel; fehlt eine Gruppe, ist dort noch nichts gewählt
export type PickChoice = Readonly<Record<string, string>>

export type PickSetting = {
  readonly groups: readonly PickGroup[]
  // Satz über den Kacheln (Text mit Formeln)
  readonly prompt: string
  // Überschrift der Rückmeldung, wenn alles stimmt, und Beschriftung des Knopfs, der zu den Pfeilen weitergeht
  readonly done: string
  readonly next: string
}

// Eingabe des Knopfs „Keine Lösung" (leere Menge)
export const NO_SOLUTION_INPUT = '\\emptyset'
