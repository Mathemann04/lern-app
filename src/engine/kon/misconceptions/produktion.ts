import type { MisconceptionName } from '../../quiz/types.ts'

// Denkfehler „Produktion und Verfahrenswahl“ (M15 Schritt 1b): Name (für den Fehlerkatalog) und die falsche Aussage. Quelle der ersten
// drei: docs/konstruktion/konstruktion-teil2.md 1.5, die übrigen aus dem Stoff abgeleitet. Erklärungen in produktionWhy.ts.
export const PRODUKTION_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Wert und Durchlaufzeit (GL 4)
  { id: 'kon-mis-pr-liegen-faellt', name: 'Wert sinkt beim Liegen', wrongText: 'Solange ein Teil im Lager liegt, verliert es an Wert. Die Linie fällt.' },
  { id: 'kon-mis-pr-liegen-waechst', name: 'Wert wächst immer', wrongText: 'Der Wert eines Teils wächst mit der Zeit, auch beim Liegen und beim Transport.' },
  { id: 'kon-mis-pr-durchlauf-arbeit', name: 'Durchlaufzeit mit Bearbeitungszeit verwechselt', wrongText: 'Die Durchlaufzeit ist die Zeit, in der am Teil gearbeitet wird.' },
  { id: 'kon-mis-pr-durchlauf-teil', name: 'Teil der Durchlaufzeit vergessen', wrongText: 'Transport zählt nicht zur Durchlaufzeit.' },
  { id: 'kon-mis-pr-schneller', name: 'Schnellere Maschine als größter Hebel', wrongText: 'Die Durchlaufzeit verkürzt man am besten, indem man schneller zerspant.' },
  { id: 'kon-mis-pr-hebel', name: 'Ersparnis nicht verglichen', wrongText: 'Jede Maßnahme verkürzt die Durchlaufzeit gleich stark.' },
  { id: 'kon-mis-pr-endwert', name: 'Endwert hängt am Warten', wrongText: 'Kürzt man die Liegezeiten, ist das fertige Teil am Ende weniger wert.' },
  { id: 'kon-mis-pr-achsen', name: 'Länge und Höhe verwechselt', wrongText: 'Die Höhe der Treppe zeigt die Durchlaufzeit.' },
  { id: 'kon-mis-pr-start-null', name: 'Linie beginnt bei null', wrongText: 'Vor der ersten Bearbeitung ist ein Teil noch nichts wert. Die Linie beginnt bei null.' },
  { id: 'kon-mis-pr-anteil', name: 'Anteil falsch bezogen', wrongText: 'Den Anteil der Bearbeitung erhält man, wenn man sie durch die Liegezeit teilt.' },
  // Anlässe und Ablauf der Auswahl (GL 6, 7)
  { id: 'kon-mis-pr-anlass-verwechselt', name: 'Anlässe verwechselt', wrongText: 'Braucht man von einem Teil mehr Stück, ist sein Verfahren technisch überholt.' },
  { id: 'kon-mis-pr-anlass-fremd', name: 'Kein Anlass für ein neues Verfahren', wrongText: 'Bekommt ein Produkt einen neuen Namen, muss man das Fertigungsverfahren neu wählen.' },
  { id: 'kon-mis-pr-nur-neu', name: 'Verfahren nur einmal gewählt', wrongText: 'Ein Verfahren wählt man nur einmal, nämlich wenn das Produkt neu ist.' },
  { id: 'kon-mis-pr-preis-zuerst', name: 'Preis vor Technik', wrongText: 'Man nimmt das billigste Verfahren und prüft erst danach, ob es das Teil überhaupt herstellen kann.' },
  { id: 'kon-mis-pr-menge-egal', name: 'Stückzahl nicht beachtet', wrongText: 'Welches Verfahren am besten passt, hängt nicht davon ab, wie viele Teile man braucht.' },
  { id: 'kon-mis-pr-werkzeug-wenig', name: 'Teures Werkzeug für wenige Teile', wrongText: 'Ein teures Werkzeug lohnt sich auch für wenige Teile, weil jedes Teil damit billig wird.' },
  { id: 'kon-mis-pr-ablauf', name: 'Schritte der Auswahl vertauscht', wrongText: 'Zuerst entscheidet man sich für ein Verfahren, danach sammelt man die Anforderungen an das Teil.' },
  // Zeit, Kosten und Qualität (GL 9)
  { id: 'kon-mis-pr-alles-besser', name: 'Alles auf einmal besser', wrongText: 'Zeit, Kosten und Qualität lassen sich fast immer zugleich verbessern.' },
  { id: 'kon-mis-pr-wirkung', name: 'Wirkung einer Maßnahme verwechselt', wrongText: 'Ein zusätzlicher Arbeitsgang macht die Fertigung schneller.' },
  { id: 'kon-mis-pr-qualitaet-max', name: 'Höchste Qualität als Ziel', wrongText: 'Die beste Lösung ist immer die mit der höchsten Qualität.' },
]
