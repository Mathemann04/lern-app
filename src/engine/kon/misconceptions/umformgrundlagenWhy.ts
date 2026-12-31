import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler in „Grundlagen der Umformtechnik“ (M15 Schritt 8), in zwei Längen: benennt den Fehler und zeigt die
// Regel oder stellt eine Gegenfrage, nennt aber nicht die richtige Antwort der Frage.
const e = (detailed: string, short: string): Explanation => ({ detailed, short })
export const UMFORM_WHY: Readonly<Record<string, Explanation>> = {
  'kon-mis-um-spannung': e('Stell dir die Stelle vor, die sich gerade verformt. In welche Richtungen wirkt dort eine Kraft?', 'In welche Richtungen wirkt an dieser Stelle eine Kraft?'),
  'kon-mis-um-ziehen': e('Der Name sagt nur, woran man zieht. Prüf, was quer dazu mit dem Werkstoff geschieht.', 'Der Name sagt nur, woran man zieht. Was geschieht quer dazu?'),
  'kon-mis-um-massiv': e('Es zählt, womit man beginnt, nicht wie groß das fertige Teil ist. Wie sieht der Rohling aus?', 'Es zählt, womit man beginnt. Wie sieht der Rohling aus?'),
  'kon-mis-um-serie': e('Vergleiche beide Verfahren Punkt für Punkt: Was wird aus dem Werkstoff, und was muss man anschaffen, bevor das erste Teil entsteht?', 'Was wird aus dem Werkstoff, und was muss man vorher anschaffen?'),
  'kon-mis-um-gekuehlt': e('Kalt und warm meinen hier nur, ob man den Rohling vorher in den Ofen legt. Gekühlt wird nichts.', 'Kalt und warm meinen nur: ohne oder mit Ofen.'),
  'kon-mis-um-verfestigung': e('Bieg eine Büroklammer mehrmals hin und her: Was spürst du an der Biegestelle? Und was macht Hitze mit diesem Effekt?', 'Was spürst du, wenn du eine Büroklammer hin und her biegst?'),
  'kon-mis-um-genau': e('Überlege, was heißes Metall an der Luft macht und was mit seinen Maßen beim Abkühlen geschieht.', 'Was macht heißes Metall an der Luft und beim Abkühlen?'),
  'kon-mis-um-gluehen': e('Überlege, in welchem Zustand der Werkstoff nach dem Umformen ist und was Hitze in seinem Gefüge bewirkt.', 'Was bewirkt Hitze im verformten Gefüge?'),
  'kon-mis-um-kraft': e('Denk an den Schmied: Warum legt er das Eisen ins Feuer, bevor er zuschlägt?', 'Warum legt der Schmied das Eisen ins Feuer?'),
  'kon-mis-um-wahl': e('Für sich genommen kann das ein Vorteil sein. Lies noch einmal, worauf es bei diesem Teil ankommt.', 'Lies noch einmal, worauf es bei diesem Teil ankommt.'),
  'kon-mis-um-quer': e('Achte auf das Werkstück, nicht auf die Walzen: Läuft es hindurch, oder dreht es sich um sich selbst?', 'Läuft das Werkstück hindurch, oder dreht es sich?'),
  'kon-mis-um-schraeg': e('Achte auf zwei Bewegungen des Werkstücks: Drehen und Weiterwandern. Welche davon gibt es hier?', 'Dreht sich das Werkstück, wandert es, oder beides?'),
  'kon-mis-um-drehsinn': e('Leg einen Stift zwischen deine Handflächen und beweg die Hände. Wann rollt er, und wann läuft er gerade mit?', 'Probier es mit einem Stift zwischen den Handflächen.'),
  'kon-mis-um-ballig': e('Das Band drückt mit großer Kraft gegen die Walzen, und die sind nur an ihren Enden gelagert. Was tut ein langer Stab dann?', 'Die Walzen sind nur an ihren Enden gelagert.'),
  'kon-mis-um-faser': e('Vergleiche, was mit den Fasern geschieht: Eine Schneide nimmt Werkstoff weg, eine Rolle schiebt ihn zur Seite.', 'Eine Schneide nimmt Werkstoff weg, eine Rolle schiebt ihn zur Seite.'),
  'kon-mis-um-korn': e('Ein Korn ist ein kleiner Kristall für sich. Sind in seinem Gitter alle Richtungen gleich dicht besetzt?', 'Sind in einem einzelnen Gitter alle Richtungen gleich dicht besetzt?'),
  'kon-mis-um-einkristall': e('In einem Einkristall gibt es keine Nachbarkörner, die etwas ausgleichen könnten. Sitzen die Atome in jeder Richtung gleich dicht?', 'Im Einkristall gibt es keine Nachbarkörner, die etwas ausgleichen.'),
  'kon-mis-um-regellos': e('Viele Körner allein sagen noch nichts. Es kommt darauf an, wie sie zueinander liegen.', 'Es kommt darauf an, wie die Körner zueinander liegen.'),
  'kon-mis-um-texturart': e('Unterscheide zwei Dinge: wie das Gitter in den Körnern liegt und welche Form die Körner haben.', 'Lage der Gitter und Form der Körner sind zwei verschiedene Dinge.'),
  'kon-mis-um-textur-fest': e('Umformen bewirkt zweierlei: Es macht den Werkstoff fester, und es ändert die Lage der Körner. Welches von beiden meint das Wort?', 'Umformen bewirkt zweierlei. Welches davon meint das Wort?'),
  'kon-mis-um-herkunft': e('Überlege für jeden Vorgang, ob er eine Richtung hat: Wohin fließt der Werkstoff dabei?', 'Hat der Vorgang eine Richtung?'),
  'kon-mis-um-oberflaeche': e('In der Metallkunde meint Textur nicht das Aussehen außen, sondern etwas im Inneren.', 'Textur meint hier nicht das Aussehen außen.'),
  'kon-mis-um-zipfel': e('Beim Tiefziehen fließt das Blech von allen Seiten nach innen. Überlege, was geschieht, wenn es nicht von jeder Seite gleich leicht nachkommt.', 'Das Blech fließt von allen Seiten nach innen. Überall gleich leicht?'),
  'kon-mis-um-versetzung': e('Versetzungen müssen wandern können, damit Metall gleitet. Was geschieht, wenn sehr viele davon unterwegs sind?', 'Was geschieht, wenn sehr viele Versetzungen unterwegs sind?'),
  'kon-mis-um-vorzeichen': e('Das Vorzeichen kommt vom Logarithmus: Ist das neue Maß größer oder kleiner als das alte?', 'Ist das neue Maß größer oder kleiner als das alte?'),
  'kon-mis-um-prozent': e('Rechne beides einmal für die Hälfte der Höhe aus: die Änderung in Prozent und den natürlichen Logarithmus.', 'Rechne beides einmal für die halbe Höhe aus.'),
  'kon-mis-um-volumen': e('Metall lässt sich kaum zusammenpressen. Wo wird das Teil größer, wenn es an einer Stelle kleiner wird?', 'Metall lässt sich kaum zusammenpressen.'),
  'kon-mis-um-richtungen': e('Das Teil behält sein Volumen. Können dann alle drei Maße zugleich wachsen oder schrumpfen?', 'Können alle drei Maße zugleich wachsen?'),
  'kon-mis-um-anfang': e('Beim Umformen ändert sich die Fläche ständig. Überlege, welche Fläche die Kraft in diesem Augenblick trägt.', 'Welche Fläche trägt die Kraft in diesem Augenblick?'),
  'kon-mis-um-fliess-gleich': e('Schau dir eine Fließkurve an: Vergleiche den Wert links mit dem Wert rechts.', 'Vergleiche in der Fließkurve den Wert links mit dem rechts.'),
  'kon-mis-um-reibung': e('Reibung wirkt gegen die Bewegung. Woher kommt die Arbeit, die sie in Wärme verwandelt?', 'Woher kommt die Arbeit, die Reibung in Wärme verwandelt?'),
  'kon-mis-um-menge': e('Geh die vier Größen durch: Volumen, Fließspannung, Umformgrad, Wirkungsgrad. Welche davon ändert sich wirklich?', 'Welche der vier Größen ändert sich wirklich?'),
}
