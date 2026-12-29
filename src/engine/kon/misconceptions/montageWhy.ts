import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler in „Montagegerecht gestalten“ (M15 Schritt 3a), in zwei Längen: benennt den Fehler und zeigt die
// Regel, nennt aber nicht die richtige Antwort der Frage.
export const MONTAGE_WHY: Readonly<Record<string, Explanation>> = {
  'kon-mis-mo-teile-egal': {
    detailed: 'Jedes Teil muss jemand holen, ausrichten und befestigen. Zähl einmal die Handgriffe.',
    short: 'Zähl die Handgriffe, die jedes Teil braucht.',
  },
  'kon-mis-mo-messen': {
    detailed: 'Dabei kommt zwar kein Teil dazu, aber jemand arbeitet und wird bezahlt. Frag bei jedem Vorgang: Vergeht dabei Zeit?',
    short: 'Vergeht bei diesem Vorgang Zeit?',
  },
  'kon-mis-mo-loesbar': {
    detailed: 'Stell dir vor, das falsche Teil muss wieder heraus. Was passiert dabei mit der Verbindung?',
    short: 'Wie bekommt man das falsche Teil wieder heraus?',
  },
  'kon-mis-mo-integral-immer': {
    detailed: 'Das Werkzeug für ein einziges kompliziertes Teil ist teuer. Auf wie viele Stücke verteilt sich dieser Preis hier?',
    short: 'Auf wie viele Stücke verteilt sich das Werkzeug?',
  },
  'kon-mis-mo-bauweise': {
    detailed: 'Die Namen helfen: Integrieren heißt zusammenfassen, differenzieren heißt unterscheiden und trennen.',
    short: 'Integrieren heißt zusammenfassen, differenzieren heißt trennen.',
  },
  'kon-mis-mo-baukasten': {
    detailed: 'Denk an Bausteine aus dem Kinderzimmer: wenige Sorten, die man immer wieder anders zusammensteckt.',
    short: 'Denk an Bausteine, die man immer wieder anders zusammensteckt.',
  },
  'kon-mis-mo-werkstoff': {
    detailed: 'Ein Stück aus einem Guss besteht überall aus demselben Stoff. Geht das hier?',
    short: 'Ein Stück aus einem Guss ist überall aus demselben Stoff.',
  },
  'kon-mis-mo-fase': {
    detailed: 'Beobachte den Augenblick, in dem der Stift auf die Bohrung trifft. Was geschieht dort mit einer Fase und was ohne?',
    short: 'Was geschieht beim Einführen mit und ohne Fase?',
  },
  'kon-mis-mo-fase-seite': {
    detailed: 'Vergleiche die Zahlen: Die eine Fase senkt die Fügezeit auf $70\\,\\%$, die andere auf $60\\,\\%$. Kleiner heißt schneller.',
    short: 'Vergleiche die beiden Prozentzahlen: Kleiner heißt schneller.',
  },
  'kon-mis-mo-gleichzeitig': {
    detailed: 'Probier es mit zwei Stiften und zwei Löchern: Während man auf das eine schaut, steht das andere daneben.',
    short: 'Auf zwei Stellen kann man nicht zugleich schauen.',
  },
  'kon-mis-mo-fuegeweg': {
    detailed: 'Auf dem ganzen engen Stück muss man drücken und gerade halten. Wird das mit der Länge leichter oder schwerer?',
    short: 'Wird das Drücken mit der Länge leichter oder schwerer?',
  },
  'kon-mis-mo-schrauben': {
    detailed: 'Denk an den Arbeitsplatz: Für jede Größe steht dort eine eigene Kiste und liegt ein eigenes Werkzeug.',
    short: 'Jede Größe braucht eine eigene Kiste und ein eigenes Werkzeug.',
  },
  'kon-mis-mo-werkzeugplatz': {
    detailed: 'Eine Schraube muss man auch anziehen. Zeichne den Schlüssel in Gedanken dazu und dreh ihn.',
    short: 'Zeichne den Schlüssel in Gedanken dazu und dreh ihn.',
  },
  'kon-mis-mo-einpressen': {
    detailed: 'Schrauben halten viel und lassen sich lösen. Wird beides hier überhaupt gebraucht?',
    short: 'Wird hier gebraucht, was Schrauben können?',
  },
  'kon-mis-mo-innennut': {
    detailed: 'Stell dir vor, du sollst diese Nut nachmessen und den Ring hineinlegen. An welchem Teil kommst du gut heran?',
    short: 'An welchem Teil kommst du zum Messen gut heran?',
  },
  'kon-mis-mo-anschlagpunkt': {
    detailed: 'Ein Teil mit mehreren hundert Kilogramm muss jemand sicher bewegen. Woran hängt der Kran es an?',
    short: 'Woran hängt der Kran das Teil an?',
  },
  'kon-mis-mo-passt-richtig': {
    detailed: 'Schrauben greifen, sobald die Bohrungen über den Gewinden liegen. Ob das Teil so gemeint war, wissen sie nicht.',
    short: 'Schrauben wissen nicht, ob das Teil so gemeint war.',
  },
  'kon-mis-mo-passt-nicht': {
    detailed: 'In dieser Lage geht keine Schraube hinein. Wer das versucht, merkt es sofort und dreht das Teil um.',
    short: 'Hier geht keine Schraube hinein, das merkt man sofort.',
  },
  'kon-mis-mo-symmetrie-gut': {
    detailed: 'Regelmäßig heißt: Es passt auch gedreht und gewendet. Ist bei diesem Teil jede dieser Lagen richtig?',
    short: 'Regelmäßig passt in vielen Lagen. Sind sie alle richtig?',
  },
  'kon-mis-mo-symmetrie-schlecht': {
    detailed: 'Denk an eine glatte Unterlegscheibe: Muss man bei ihr auf die Lage achten?',
    short: 'Muss man bei einer Unterlegscheibe auf die Lage achten?',
  },
  'kon-mis-mo-wenden': {
    detailed: 'Nimm ein Blatt Papier: Du kannst es drehen, aber auch umdrehen. Was siehst du dann?',
    short: 'Ein Blatt kann man drehen und auch umdrehen.',
  },
  'kon-mis-mo-versetzt': {
    detailed: 'Wende die Platte in Gedanken und dreh sie dabei weiter. Liegen die Bohrungen wirklich nie wieder auf den Gewinden?',
    short: 'Prüf auch die gewendete und zugleich gedrehte Platte.',
  },
  'kon-mis-mo-vertauschen': {
    detailed: 'Den Schrauben ist egal, wie ein Teil sonst aussieht. Vergleiche, was die Gewinde im Gehäuse sehen.',
    short: 'Vergleiche, was die Gewinde im Gehäuse sehen.',
  },
  'kon-mis-mo-beschriften': {
    detailed: 'Eine Beschriftung muss jemand lesen und beachten. Lässt sich das Teil trotzdem falsch einbauen?',
    short: 'Lässt sich das Teil trotz Beschriftung falsch einbauen?',
  },
  'kon-mis-mo-endpruefung': {
    detailed: 'Eine Prüfung findet den Fehler, wenn er schon passiert ist. Such eine Lösung, die früher wirkt.',
    short: 'Eine Prüfung kommt erst nach dem Fehler.',
  },
  'kon-mis-mo-sorgfalt': {
    detailed: 'Auch wer gut arbeitet, ist einmal müde oder abgelenkt. Was hilft auch in diesem Augenblick?',
    short: 'Was hilft auch, wenn jemand gerade abgelenkt ist?',
  },
  'kon-mis-mo-ohne-preis': {
    detailed: 'Überleg, was sich für Fertigung und Lager ändert, wenn ein Teil nicht mehr so ist wie die anderen.',
    short: 'Was ändert sich für Fertigung und Lager?',
  },
  'kon-mis-mo-kette': {
    detailed: 'Frag bei jedem Schritt: Was war vorher da, und was entsteht daraus?',
    short: 'Was war vorher da, und was entsteht daraus?',
  },
}
