import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler in „Gestaltung von Schweißverbindungen“ (M15 Schritt 6), in zwei Längen: benennt den Fehler und zeigt
// die Regel, nennt aber nicht die richtige Antwort der Frage.
const e = (detailed: string, short: string): Explanation => ({ detailed, short })
export const SCHWEISSTEILE_WHY: Readonly<Record<string, Explanation>> = {
  'kon-mis-sn-haeufen': e('Jede Naht bringt Wärme mit und zieht sich danach zusammen. Überlege, was an einer Stelle passiert, die das mehrmals abbekommt.', 'Jede Naht bringt Wärme mit und zieht sich danach zusammen.'),
  'kon-mis-sn-gegenueber': e('Verfolge die Wärme: Woher kommt sie, und wohin kann sie in einem dünnen Blech?', 'Verfolge die Wärme im dünnen Blech.'),
  'kon-mis-sn-zugang': e('Der Brenner ist kein dünner Draht. Er muss nah an die Naht und dabei schräg stehen können.', 'Der Brenner muss nah an die Naht und schräg stehen können.'),
  'kon-mis-sn-flaeche': e('Eine Naht ist oft härter als das Blech daneben. Überlege, was das für ein Werkzeug bedeutet, das über beides hinweggeht.', 'Eine Naht ist oft härter als das Blech daneben.'),
  'kon-mis-sn-dicke': e('Dickes Metall leitet viel Wärme weg, dünnes wenig. Überlege, wie heiß beide Seiten der Naht dadurch werden.', 'Dickes Metall leitet viel mehr Wärme weg als dünnes.'),
  'kon-mis-sn-hohl': e('Überlege, was eingeschlossene Luft macht, wenn das ganze Teil heiß wird, und was die Wände dazu sagen.', 'Was macht eingeschlossene Luft, wenn das Teil heiß wird?'),
  'kon-mis-sn-kante': e('Jede Naht kostet Zeit und verzieht das Teil. Frag dich bei jeder Kante, ob sie überhaupt eine braucht.', 'Braucht diese Kante überhaupt eine Naht?'),
  'kon-mis-sn-guss': e('Rechne mit, was das Rohteil kostet und wie viel davon am Ende übrig bleibt.', 'Was kostet das Rohteil, und wie viel davon bleibt übrig?'),
  'kon-mis-sn-absatz': e('Unterscheide zwei Arten von Aufwand: einmal für alle Teile, oder bei jedem Teil von Neuem.', 'Fällt der Aufwand einmal an oder bei jedem Teil?'),
  'kon-mis-sn-dick': e('Zeichne den Querschnitt der Naht auf und mach ihn doppelt so hoch. Achte darauf, was mit seiner Breite geschieht.', 'Wird die Naht dicker, wächst ihr Querschnitt in Höhe und Breite.'),
  'kon-mis-sn-gleich': e('Fläche und Schweißgut hängen verschieden stark an der Nahtdicke. Prüf es mit zwei einfachen Zahlen.', 'Fläche und Schweißgut hängen verschieden stark an der Nahtdicke.'),
  'kon-mis-sn-sicher': e('Eine dicke Naht bringt viel Wärme und viel Schweißgut ins Teil. Überlege, was das beim Abkühlen bewirkt und was es kostet.', 'Viel Schweißgut heißt viel Wärme und viel Verzug.'),
  'kon-mis-sn-richtung': e('Heißer Stahl dehnt sich aus, beim Abkühlen zieht er sich zusammen. Welche Seite ist gerade die längere?', 'Heißer Stahl dehnt sich aus, kalter zieht sich zusammen.'),
  'kon-mis-sn-ablauf': e('Geh der Reihe nach durch: Was ist kalt, was ist heiß, und welche Seite ist dadurch länger?', 'Was ist gerade heiß, und welche Seite ist dadurch länger?'),
  'kon-mis-sn-zurueck': e('Der heiße Bereich konnte sich nicht frei ausdehnen und wurde gestaucht. Überlege, was ihm nachher fehlt.', 'Der heiße Bereich wurde gestaucht. Was fehlt ihm nachher?'),
  'kon-mis-sn-welle': e('Die Naht läuft gleichmäßig über die ganze Länge. Überlege, ob das Teil dann an einer Stelle anders gebogen sein kann als an der nächsten.', 'Die Naht wirkt überall auf der Länge gleich.'),
  'kon-mis-sn-einseitig': e('Jede Naht zieht ihre eigene Seite zusammen. Überlege, ob etwas auf der anderen Seite dagegenhält.', 'Jede Naht zieht ihre eigene Seite zusammen.'),
  'kon-mis-sn-kurz': e('Je länger das Stück ist, das zugleich heiß wird, desto mehr zieht sich nachher auf einmal zusammen.', 'Wie viel Naht ist zugleich heiß?'),
  'kon-mis-sn-teile': e('Jedes Teil wird zugeschnitten, ausgerichtet und angeschweißt. Zähl einmal, wie oft das hier anfällt.', 'Jedes Teil wird zugeschnitten, ausgerichtet und angeschweißt.'),
  'kon-mis-sn-vorteil': e('Prüf das Merkmal an beiden Ausführungen, bevor du dich entscheidest.', 'Prüf das Merkmal an beiden Ausführungen.'),
  'kon-mis-sn-stueck': e('Überlege, wie viele Stücke gebaut werden und was jedes einzelne davon kostet.', 'Wie viele Stücke werden gebaut?'),
  'kon-mis-sn-sorgfalt': e('Mühe und Nacharbeit fallen bei jedem Teil an und gehen auch einmal schief. Gesucht ist eine Lösung, bei der es von selbst klappt.', 'Gesucht ist eine Lösung, bei der es von selbst klappt.'),
}
