import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler in „Kosten und Wirtschaftlichkeit“ (M15 Schritt 2), in zwei Längen: benennt den Fehler und
// zeigt die Regel, nennt aber nicht die richtige Antwort der Frage.
export const KOSTEN_WHY: Readonly<Record<string, Explanation>> = {
  'kon-mis-ko-fix-variabel': {
    detailed: 'Mach die Probe: Die Maschine steht einen Monat still. Läuft dieser Betrag trotzdem weiter?',
    short: 'Probe: Läuft der Betrag auch bei Stillstand weiter?',
  },
  'kon-mis-ko-variabel-fix': {
    detailed: 'Mach die Probe: Es entsteht kein einziges Teil. Wird dann dafür noch etwas ausgegeben?',
    short: 'Probe: Kostet es auch etwas, wenn kein Teil entsteht?',
  },
  'kon-mis-ko-fix-sinkt': {
    detailed: 'Miete und Abschreibung wissen nichts davon, wie viele Teile entstehen. Unterscheide den Betrag im ganzen Jahr und den Anteil, der auf ein Teil entfällt.',
    short: 'Unterscheide den Betrag im Jahr und den Anteil je Stück.',
  },
  'kon-mis-ko-var-sinkt': {
    detailed: 'Ein Teil wiegt gleich viel und braucht gleich viel Arbeit, egal, wie viele andere danach kommen. Such den anderen Teil der Kosten.',
    short: 'Jedes Teil braucht gleich viel Material und Arbeit.',
  },
  'kon-mis-ko-stueck-fest': {
    detailed: 'Rechne es mit zwei Mengen aus, zum Beispiel mit einem Stück und mit tausend. Die Miete der Halle bleibt dabei dieselbe.',
    short: 'Rechne es einmal mit 1 Stück und einmal mit 1000 aus.',
  },
  'kon-mis-ko-abschreibung-zahlung': {
    detailed: 'Bezahlt wird die Maschine beim Kauf. Danach kommt keine Rechnung des Herstellers mehr, sie verliert aber Jahr für Jahr an Wert.',
    short: 'Bezahlt wurde schon beim Kauf.',
  },
  'kon-mis-ko-dauer': {
    detailed: 'Derselbe Kaufpreis wird auf die Jahre verteilt. Überlege, was mit den Portionen passiert, wenn es mehr oder weniger werden.',
    short: 'Derselbe Kaufpreis, verteilt auf andere viele Jahre.',
  },
  'kon-mis-ko-zins-kredit': {
    detailed: 'Auch eigenes Geld könnte anderswo Zinsen bringen. Steckt es in der Maschine, entgeht dem Betrieb dieser Ertrag.',
    short: 'Auch eigenes Geld könnte woanders Zinsen bringen.',
  },
  'kon-mis-ko-wert-bleibt': {
    detailed: 'Jedes Jahr wird ein Teil des Kaufpreises abgeschrieben. Um diesen Betrag sinkt, was noch in der Maschine steckt.',
    short: 'Mit jeder Abschreibung steckt weniger Geld in der Maschine.',
  },
  'kon-mis-ko-gerade-null': {
    detailed: 'Schau auf den Anfang der Linie: Dort ist noch kein Teil gefertigt. Halle, Zins und Abschreibung kosten trotzdem schon.',
    short: 'Auch ohne ein einziges Teil kostet die Maschine Geld.',
  },
  'kon-mis-ko-steigung': {
    detailed: 'Trenne zwei Fragen: Wie hoch beginnt die Linie? Und wie viel kommt mit jedem Stück dazu? Nur eine davon hat mit den Fixkosten zu tun.',
    short: 'Wo beginnt die Linie, und wie viel kommt je Stück dazu?',
  },
  'kon-mis-ko-diagramm': {
    detailed: 'Lies zuerst die Achsen: Nach rechts steht die Menge, nach oben stehen die Kosten im Jahr. Dann schau, wohin die Nummer zeigt.',
    short: 'Lies zuerst die Achsen, dann die Nummer.',
  },
  'kon-mis-ko-seite': {
    detailed: 'Prüfe eine Seite mit einer Zahl: Stell dir eine sehr kleine Menge vor. Welche Kosten überwiegen dort?',
    short: 'Prüfe es mit einer sehr kleinen Menge.',
  },
  'kon-mis-ko-gewinn': {
    detailed: 'Für einen Gewinn müsste man den Verkaufspreis kennen. Die Grenzstückzahl vergleicht nur die Kosten zweier Maschinen.',
    short: 'Vom Verkaufspreis ist hier gar nicht die Rede.',
  },
  'kon-mis-ko-kaufpreis': {
    detailed: 'Der Kaufpreis ist nur ein Teil der Rechnung. Lohn, Material und Energie kommen mit jedem Stück dazu.',
    short: 'Mit jedem Stück kommen weitere Kosten dazu.',
  },
  'kon-mis-ko-automat': {
    detailed: 'Der gesparte Lohn muss erst die höheren Kosten im Jahr wieder hereinholen. Überlege, ob die Menge dafür reicht.',
    short: 'Reicht die Menge, um die höheren Kosten im Jahr zu decken?',
  },
  'kon-mis-ko-knapp': {
    detailed: 'Mengen für das nächste Jahr sind geschätzt. Frag dich, was passiert, wenn die Schätzung nur um wenige Prozent danebenliegt.',
    short: 'Die geplante Menge ist nur geschätzt.',
  },
  'kon-mis-ko-verschieben': {
    detailed: 'Denk in zwei Schritten: Was muss B im Jahr mehr hereinholen? Und wie viel spart B je Stück? Ändert sich eins davon, prüfe die Richtung mit einer Zahl.',
    short: 'Was ändert sich: Mehrkosten im Jahr oder Ersparnis je Stück?',
  },
  'kon-mis-ko-gemeinsam': {
    detailed: 'In der Rechnung stehen nur Unterschiede zwischen den Maschinen. Zieh einmal zwei Zahlen voneinander ab, die beide um denselben Betrag gewachsen sind.',
    short: 'In der Rechnung stehen nur Unterschiede.',
  },
}
