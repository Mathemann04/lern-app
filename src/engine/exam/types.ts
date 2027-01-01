import type { GraphFigure } from '../analysis/graph.ts'
import type { SketchInput } from '../curve/sketch.ts'
import type { DiscSketch } from '../curve/discSketch.ts'
import type { SketchChoice } from '../curve/sketchChoice.ts'
import type { EntryGroup, FreeVerdict, KeyboardSpec } from '../check/freeTask.ts'
import type { Explanation } from '../explain/texts.ts'
import type { StaticsFigure } from '../mech/figure.ts'
import type { NumericAnswer } from '../quantity/judge.ts'
import type { Rational } from '../rational.ts'

// Klausuraufgaben mit Punkten (Plan M4, „Probeklausur", Bewertung): Eine Aufgabe besteht aus Teilen (a, b,
// c …), jeder Teil aus Fragen mit Antworten zur Auswahl. Bis zur Abgabe sagt die App nicht, was stimmt.
// Folgefehler zählen nicht doppelt: Die Antworten einer Frage und die erwartete Antwort hängen von den
// früheren Antworten ab (build), auch über Teile hinweg.

export type ExamOption = {
  // gleich dem angezeigten Wert (zwei Antworten mit demselben Wert gibt es nicht)
  readonly id: string
  // Text mit Formeln
  readonly content: string
  // Wert für spätere Fragen, z. B. eine Zahl (Rational) oder eine Gleichung
  readonly value?: unknown
  // typischer Fehler hinter einer falschen Antwort
  readonly errorRuleId?: string
  // Anteil der Punkte für eine nicht ganz richtige Antwort (z. B. 0,5 für eine ausgeglichene Gleichung,
  // die nicht mit den kleinsten ganzen Zahlen geschrieben ist), mit kurzem Grund
  readonly share?: { readonly value: number; readonly reason: string }
  // Antwort als Bild (Id aus engine/chem/figures.ts), z. B. eine Lewis-Formel; content beschreibt es in Worten
  readonly figure?: string
  // Antwort als Skizze eines Graphen (M13 Schritt 6b-3, Klausuraufgabe 1 e); content beschreibt sie in Worten
  readonly curveSketch?: SketchChoice | DiscSketch
  // Antwort als Freikörperbild (M11 Schritt 4a, Klausuraufgaben der Mechanik); content beschreibt es in Worten
  readonly statics?: StaticsFigure
  // „Warum ist das falsch?" nur für diese Antwort (sonst der Text des Fehlers)
  readonly why?: Explanation
}

// Offene Antwort (M15 Schritt 4, Konstruktion: „Nenne …“, „Begründe …“, „Skizziere …“): Man schreibt auf Papier und hakt nach der Abgabe
// ab, welche Stichpunkte der Musterlösung dastehen. Mehr Stichpunkte, als die Frage Punkte hat, sind erlaubt („Nenne drei von …“):
// Gezählt wird höchstens bis zur Punktzahl der Frage.
export type KeyPoint = {
  // kurz, eindeutig in der Frage (Kleinbuchstaben, Ziffern, Bindestrich)
  readonly id: string
  // Text mit Formeln, sinngemäß genügt
  readonly text: string
  readonly points: number
}
export type OpenAnswer = {
  readonly keys: readonly KeyPoint[]
  // Musterlösung als Bild (Id wie bei figure), z. B. die gesuchte Skizze; erst beim Abhaken zu sehen
  readonly figure?: string
  // was beim Abhaken zu beachten ist, z. B. „Andere sinnvolle Beispiele zählen auch.“
  readonly note?: string
}

// Reihenfolge (M15 Schritt 4: Bilder ordnen): Kacheln mit Buchstaben der Reihe nach antippen. Jede Kachel am richtigen Platz gibt ihren
// Anteil der Punkte.
export type SequenceItem = {
  readonly id: string
  // Buchstabe der Kachel, so steht sie in der Antwort („C, A, B“)
  readonly label: string
  // was der Schritt ist; bei einem Bild erst nach der Abgabe zu sehen, davor nennt seen für Vorlesehilfen nur, was zu sehen ist
  readonly content: string
  readonly figure?: string
  readonly seen?: string
}
export type SequenceAnswer = {
  // in der Reihenfolge, in der sie auf dem Blatt stehen
  readonly items: readonly SequenceItem[]
  // Ids in der richtigen Reihenfolge
  readonly order: readonly string[]
}

export type ExamItemBuild = {
  readonly options: readonly ExamOption[]
  // richtig mit den bisherigen Antworten (Folgefehler)
  readonly expected: string
  // richtig, wenn alle früheren Antworten richtig sind
  readonly correct: string
  // Lösungsweg mit den bisherigen Antworten
  readonly explanation: Explanation
  // Zahl als Antwort (S8c): Im freien Modus tippt man sie ein. Wert und Fehlerwerte mit den bisherigen Antworten
  // (zur erwarteten Antwort), dazu der Wert der ganz richtigen Antwort, wenn er abweicht
  readonly numeric?: NumericAnswer
  readonly correctValue?: Rational
  // Ergebnis in Kästchen mit der Mathe-Tastatur (M13): Im Modus „Eintippen" tippt man es ein. Geprüft wird mit den
  // bisherigen Antworten (zur erwarteten Antwort); correctEntries prüft gegen die ganz richtige, wenn sie abweicht
  readonly entries?: ExamEntries
  readonly correctEntries?: ExamEntries
  // offene Antwort bzw. Reihenfolge: options enthält dann nur die Musterlösung als eine Antwort (expected = correct)
  readonly open?: OpenAnswer
  readonly sequence?: SequenceAnswer
}

// Eingabe in Kästchen (wie im freien Modus der Vektoren): Kästchen, Tastatur, Prüfung und der Wert einer Eingabe für
// spätere Fragen (null: nicht als Wert lesbar, dann rechnen spätere Fragen mit der erwarteten Antwort weiter)
export type ExamEntries = {
  readonly groups: readonly EntryGroup[]
  readonly keyboard: KeyboardSpec
  check(input: readonly (readonly string[])[]): FreeVerdict
  valueOf?(input: readonly (readonly string[])[]): unknown
  // genau die richtigen Werte (auch ungekürzt), nicht nur gerundet: Bedingung für halbe Punkte bei „nicht fertig"
  exact?(input: readonly (readonly string[])[]): boolean
  // knapp daneben, nur zu grob gerundet (M11 Schritt 4a, Rechnen mit dem Taschenrechner): zählt wie eine eingetippte Zahl, die „fast“ stimmt
  close?(input: readonly (readonly string[])[]): boolean
  // Spätere Fragen rechnen mit der eingetippten Zahl weiter, auch wenn sie (fast) stimmt: Grobe Rundung setzt sich sonst fort und
  // kostet Folgepunkte (M11 Schritt 4a)
  readonly keepsValue?: true
  // Hinweis über den Kästchen, wie man eintippt (Text mit Formeln), z. B. mehrere Zahlen mit Semikolon (M13 Schritt 6b-2)
  readonly hint?: string
}

// gewählte Antwort einer früheren Frage
export type Chosen = (itemId: string) => ExamOption

export type ExamItem = {
  // eindeutig in der Aufgabe
  readonly id: string
  readonly title: string
  readonly question: string
  readonly points: number
  // Fragen, deren Antworten hier gebraucht werden (stehen in der Aufgabe weiter vorn)
  readonly dependsOn: readonly string[]
  // Der Text dieser Frage verriete die Antwort einer Frage aus dependsOn: Bis sie beantwortet sind, steht nur der Titel da (M15 Schritt 4)
  readonly hideQuestion?: true
  // Ergebnis des Teils: richtig (auch als Folgefehler) gibt die vollen Punkte des Teils. Nur dort, wo das Ergebnis aus
  // den Fragen davor folgt (z. B. Masse aus Stoffmenge und Molmasse); unabhängige Fragen zählen jede für sich
  readonly final?: boolean
  // In der echten Klausur selbst geschrieben (Salzformel, Lewis-Formel, Gleichung, Massenwirkungsgesetz): Die Antworten
  // erscheinen erst, wenn man die Frage auf Papier gelöst hat und sie aufdeckt (ui/exam/ExamParts.tsx)
  readonly paperFirst?: boolean
  // lange Gleichungen als Antworten: auch am Laptop untereinander, in zwei Spalten wären sie zu klein (M11 Schritt 4a)
  readonly wide?: true
  readonly cards: readonly string[]
  // Bild zu dieser Frage auf dem Aufgabenblatt (Id, ui/FigureById.tsx), z. B. eine Zeichnung mit Nummern (M15 Schritt 4)
  readonly figure?: string
  // Wissensfrage aus einem Thema (Nummer wie beim Üben): falsch beantwortet kommt sie in die Wiederholung (S9b)
  readonly review?: { readonly course: string; readonly seed: number }
  // chosen: Antworten auf diesem Weg; truth: die richtigen Antworten
  build(chosen: Chosen, truth: Chosen): ExamItemBuild
}

export type ExamPart = {
  // „a", „b" …
  readonly id: string
  // Aufgabe des Teils (Text mit Formeln)
  readonly prompt: string
  readonly points: number
  // Solange noch keine Frage des Teils dran ist, steht nur ein Satz statt der einzelnen Fragen da: Schon ihre Zahl verriete etwas
  // (M11 Schritt 4a, Zahl der Lager- und Gelenkkräfte)
  readonly hideItems?: true
  readonly items: readonly ExamItem[]
}

export type ExamTask = {
  readonly title: string
  // Ausgangslage (Text mit Formeln) und Angaben als Formel (leer: keine Formel)
  readonly intro: string
  readonly givenLatex: string
  // Werte, mit denen gerechnet wird
  readonly note: string
  // Graph auf dem Aufgabenblatt (M13 Schritt 5b-2a, „Graph ablesen“) und nach der Abgabe mit den abgelesenen Maßen
  readonly graph?: GraphFigure
  readonly resultGraph?: GraphFigure
  // Bild „Graph entsteht mit“ nach der Abgabe (M13 Schritt 6b-2, gebrochen-rationale Funktion): die ganze Kurve mit allen Merkmalen
  readonly resultSketch?: SketchInput
  // Bild auf dem Aufgabenblatt und Bilder nach der Abgabe als Id (Werkstoffkunde oder Chemie, ui/FigureById.tsx; M5 Schritt 3c:
  // unbeschriftetes Zustandsdiagramm, danach beschriftet mit Punkt und Konode und die Abkühlkurve)
  readonly figure?: string
  readonly resultFigures?: readonly string[]
  // Tragwerk auf dem Aufgabenblatt und nach der Abgabe dazu das richtige Freikörperbild (M11 Schritt 4a)
  readonly statics?: StaticsFigure
  readonly resultStatics?: StaticsFigure
  readonly parts: readonly ExamPart[]
  // Form der Aufgabe für die Abwechslung (M13, Mathe): gleich bei Aufgaben, die sich nur in den Zahlen unterscheiden
  readonly form?: string
}

// Antworten: Frage → gewählte Antwort (Id einer Antwort), eingetippte Zahl „zahl:<Eingabe>" (grade.ts, NUMBER_PREFIX)
// oder Eingabe in Kästchen „eingabe:<JSON>" (ENTRY_PREFIX, M13), abgehakte Stichpunkte „stichpunkte:<Ids>" (OPEN_PREFIX) oder eine
// Reihenfolge „folge:<Ids>" (SEQUENCE_PREFIX, beide M15 Schritt 4)
export type ExamAnswers = Readonly<Record<string, string>>
