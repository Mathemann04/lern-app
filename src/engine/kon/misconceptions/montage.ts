import type { MisconceptionName } from '../../quiz/types.ts'

// Denkfehler „Montagegerecht gestalten“ (M15 Schritt 3a): Name (für den Fehlerkatalog) und die falsche Aussage, abgeleitet aus dem Stoff
// (docs/konstruktion/konstruktion-teil2.md, Abschnitt 8). Erklärungen in montageWhy.ts, Rechenfehler in errorRulesMontage.ts.
export const MONTAGE_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Kosten der Montage und Bauweisen
  { id: 'kon-mis-mo-teile-egal', name: 'Zahl der Teile für unwichtig gehalten', wrongText: 'Wie viele Teile und Vorgänge eine Baugruppe hat, spielt für die Kosten der Montage keine Rolle.' },
  { id: 'kon-mis-mo-messen', name: 'Messen und Anreißen nicht mitgezählt', wrongText: 'Messen und Anreißen kosten in der Montage nichts, denn dabei kommt kein Teil dazu.' },
  { id: 'kon-mis-mo-loesbar', name: 'Fehler an nicht lösbaren Verbindungen unterschätzt', wrongText: 'Ein Montagefehler lässt sich an einer Schweißnaht genauso leicht beheben wie an einer Schraube.' },
  { id: 'kon-mis-mo-integral-immer', name: 'Ein Teil statt vieler immer billiger', wrongText: 'Die Integralbauweise ist immer die billigste.' },
  { id: 'kon-mis-mo-bauweise', name: 'Bauweisen vertauscht', wrongText: 'Bei der Integralbauweise wird ein Teil in mehrere zerlegt.' },
  { id: 'kon-mis-mo-baukasten', name: 'Baukasten falsch verstanden', wrongText: 'Ein Baukasten ist ein einziges Teil, das viele Aufgaben übernimmt.' },
  { id: 'kon-mis-mo-werkstoff', name: 'Mehrere Werkstoffe in einem Teil erwartet', wrongText: 'Bei der Integralbauweise bekommt jede Stelle des Teils ihren eigenen Werkstoff.' },
  // Fügen
  { id: 'kon-mis-mo-fase', name: 'Fase nur für das Aussehen', wrongText: 'Eine Fase dient nur dem Aussehen und ändert an der Fügezeit nichts.' },
  { id: 'kon-mis-mo-fase-seite', name: 'Falsches Teil für die bessere Fase gehalten', wrongText: 'Am schnellsten fügt man, wenn nur die Bohrung angefast ist.' },
  { id: 'kon-mis-mo-gleichzeitig', name: 'Zwei Stellen zugleich fügen', wrongText: 'Fügt man zwei Stellen im selben Augenblick, spart das Zeit.' },
  { id: 'kon-mis-mo-fuegeweg', name: 'Langer enger Sitz für günstig gehalten', wrongText: 'Je länger der enge Sitz, desto schneller ist ein Bolzen gefügt.' },
  { id: 'kon-mis-mo-schrauben', name: 'Für jede Stelle eine eigene Schraube', wrongText: 'Montagegerecht ist es, an jeder Stelle eine andere Schraube zu verwenden.' },
  { id: 'kon-mis-mo-werkzeugplatz', name: 'Platz für das Werkzeug vergessen', wrongText: 'Hat die Schraube Platz, hat auch das Werkzeug genug Platz.' },
  { id: 'kon-mis-mo-einpressen', name: 'Schrauben immer für besser gehalten', wrongText: 'Eine Schraubverbindung ist immer besser als ein Presssitz.' },
  { id: 'kon-mis-mo-innennut', name: 'Innennut für gleich gut gehalten', wrongText: 'Eine Nut lässt sich in einer Bohrung genauso leicht herstellen wie außen auf einer Welle.' },
  { id: 'kon-mis-mo-anschlagpunkt', name: 'Heben vergessen', wrongText: 'Über das Heben schwerer Teile muss sich die Konstruktion keine Gedanken machen.' },
  // Poka Yoke
  { id: 'kon-mis-mo-passt-richtig', name: 'Passt, also richtig', wrongText: 'Lässt sich ein Teil anschrauben, dann sitzt es auch richtig.' },
  { id: 'kon-mis-mo-passt-nicht', name: 'Unpassende Lage für gefährlich gehalten', wrongText: 'Gefährlich sind vor allem die Lagen, in denen sich ein Teil gar nicht anschrauben lässt.' },
  { id: 'kon-mis-mo-symmetrie-gut', name: 'Regelmäßiges Bohrbild immer für gut gehalten', wrongText: 'Ein regelmäßiges Bohrbild ist immer die beste Wahl.' },
  { id: 'kon-mis-mo-symmetrie-schlecht', name: 'Symmetrie immer für schlecht gehalten', wrongText: 'Symmetrische Teile sind für die Montage immer schlecht.' },
  { id: 'kon-mis-mo-wenden', name: 'Rückseite vergessen', wrongText: 'Eine flache Platte kann man falsch drehen, aber nicht falsch herum auflegen.' },
  { id: 'kon-mis-mo-versetzt', name: 'Jede Versetzung für sicher gehalten', wrongText: 'Ist eine Bohrung versetzt, passt die Platte immer nur noch in einer Lage.' },
  { id: 'kon-mis-mo-vertauschen', name: 'Vertauschen ähnlicher Teile übersehen', wrongText: 'Verwechseln kann man nur Teile, die genau gleich aussehen.' },
  { id: 'kon-mis-mo-beschriften', name: 'Beschriftung für sicher gehalten', wrongText: 'Ein Aufkleber verhindert einen Montagefehler genauso sicher wie die Form des Teils.' },
  { id: 'kon-mis-mo-endpruefung', name: 'Poka Yoke für eine Prüfung gehalten', wrongText: 'Poka Yoke ist eine Prüfung am Ende der Montage.' },
  { id: 'kon-mis-mo-sorgfalt', name: 'Auf Sorgfalt verlassen', wrongText: 'Montagefehler verschwinden, wenn alle nur sorgfältig genug arbeiten.' },
  { id: 'kon-mis-mo-ohne-preis', name: 'Preis der Lösung vergessen', wrongText: 'Eine montagegerechte Lösung hat keine Nachteile und kostet nichts.' },
  { id: 'kon-mis-mo-kette', name: 'Glieder der Fehlerkette vertauscht', wrongText: 'Am besten greift man bei der Folge des Fehlers ein.' },
]
