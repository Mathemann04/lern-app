import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler in „Gestaltung von 3D-Druck-Teilen“ (M15 Schritt 9), in zwei Längen: benennt den Fehler und zeigt die
// Regel, nennt aber nicht die richtige Antwort der Frage.
export const DRUCKTEILE_WHY: Readonly<Record<string, Explanation>> = {
  'kon-mis-dt-winkel': {
    detailed: 'Achte darauf, von wo aus der Winkel gemessen ist. Eine Wand, die gerade nach oben geht, hat gegen das Druckbett 90° und ist leicht zu drucken.',
    short: 'Von wo aus ist der Winkel gemessen? Eine gerade Wand hat 90°.',
  },
  'kon-mis-dt-bruecke': {
    detailed: 'Zähl die Enden, an denen der Strang aufliegt. An beiden Enden gehalten spannt er sich wie ein Seil, an nur einem Ende hängt er frei.',
    short: 'Zähl, an wie vielen Enden der Strang aufliegt.',
  },
  'kon-mis-dt-grenze': {
    detailed: 'Wie weit ein Strang frei trägt, hängt von Drucker, Kunststoff, Kühlung und Schichtdicke ab. Welche Werte gelten für den Drucker aus der Aufgabe?',
    short: 'Welche Werte gelten für diesen Drucker?',
  },
  'kon-mis-dt-immer': {
    detailed: 'Ein kleines Stück trägt sich selbst, weil der Strang schnell fest wird. Vergleiche das Maß mit der Grenze des Druckers.',
    short: 'Ein kleines Stück trägt sich selbst. Vergleiche mit der Grenze.',
  },
  'kon-mis-dt-luft': {
    detailed: 'Der Kunststoff kommt weich aus der Düse. Stell dir vor, was mit einem weichen Strang geschieht, unter dem nichts liegt.',
    short: 'Was macht ein weicher Strang, unter dem nichts liegt?',
  },
  'kon-mis-dt-stuetze': {
    detailed: 'Stützen kosten Zeit und Kunststoff, man muss sie abbrechen, und die Fläche darunter wird rau. Überlege, was man davor versuchen kann.',
    short: 'Stützen kosten Zeit und hinterlassen raue Flächen.',
  },
  'kon-mis-dt-abhilfe': {
    detailed: 'Der Fehler steckt in der Form des Teils, und die bleibt dabei gleich. Überlege, was sich an der Zeichnung ändern lässt.',
    short: 'Die Form des Teils bleibt dabei gleich.',
  },
  'kon-mis-dt-last': {
    detailed: 'Schichten haften aneinander schwächer, als ein durchgehender Strang hält. Überlege, ob die Kraft hier entlang der Schichten wirkt oder sie voneinander abhebt.',
    short: 'Schichten haften schwächer, als ein Strang hält. Wie wirkt die Kraft?',
  },
  'kon-mis-dt-hoehe': {
    detailed: 'Zähl die Schichten: Nach jeder muss der Drucker neu ansetzen und den Kopf anheben. Welches Maß des Teils bestimmt ihre Anzahl?',
    short: 'Welches Maß bestimmt die Anzahl der Schichten?',
  },
  'kon-mis-dt-auflage': {
    detailed: 'Beim Abkühlen zieht sich der Kunststoff zusammen und will sich an den Ecken vom Bett lösen. Überlege, was ihn festhält.',
    short: 'Beim Abkühlen zieht sich der Kunststoff zusammen. Was hält ihn fest?',
  },
  'kon-mis-dt-fuellung': {
    detailed: 'Die Füllung richtet sich danach, was das Teil aushalten muss. Mehr davon kostet Zeit und Kunststoff, weniger kostet Festigkeit.',
    short: 'Die Füllung richtet sich nach der Belastung.',
  },
  'kon-mis-dt-genau': {
    detailed: 'Eine Zahl in der Zeichnung macht den Drucker nicht genauer. Überlege, was an dieser Stelle wirklich etwas ändert.',
    short: 'Eine Zahl in der Zeichnung macht den Drucker nicht genauer.',
  },
  'kon-mis-dt-loch': {
    detailed: 'Der weiche Strang wird in der Kurve nach innen gezogen und beim Ablegen breiter. Überlege, was das mit der Öffnung macht.',
    short: 'Der weiche Strang wird in der Kurve nach innen gezogen.',
  },
  'kon-mis-dt-tropfen': {
    detailed: 'Bei einer liegenden Bohrung wird die Decke immer flacher, je näher man dem höchsten Punkt kommt. Worauf liegen die Stränge dort?',
    short: 'Am höchsten Punkt ist die Decke waagerecht. Worauf liegt sie?',
  },
  'kon-mis-dt-gewinde': {
    detailed: 'Die feinen Gänge eines gedruckten Gewindes sind rau und nutzen sich beim Schrauben schnell ab. Was könnte die Kraft stattdessen aufnehmen?',
    short: 'Gedruckte Gewindegänge nutzen sich schnell ab.',
  },
  'kon-mis-dt-spalt': {
    detailed: 'Weicher Kunststoff verschweißt mit allem, was er berührt. Überlege, was zwei Teile beim Drucken voneinander trennt.',
    short: 'Weicher Kunststoff verschweißt mit allem, was er berührt.',
  },
  'kon-mis-dt-wand': {
    detailed: 'Die Düse legt Bahnen nebeneinander, jede etwa so breit wie die Öffnung. Überlege, wie viele davon in die Wand passen.',
    short: 'Wie viele Bahnen passen in die Wand?',
  },
  'kon-mis-dt-kante': {
    detailed: 'Sieh dir die ersten Schichten über dem Bett an: Unter welchem Winkel beginnt die Rundung ganz unten?',
    short: 'Unter welchem Winkel beginnt die Rundung ganz unten?',
  },
  'kon-mis-dt-innen': {
    detailed: 'Einen Fräser gibt es hier wirklich nicht. Eine Kraft lenkt es in der Ecke aber trotzdem scharf um.',
    short: 'Wie kommt die Kraft um die scharfe Ecke herum?',
  },
  'kon-mis-dt-hohl': {
    detailed: 'Im Pulverbett und im Harzbad ist auch jeder Hohlraum voll. Überlege, was nach dem Druck darin zurückbleibt.',
    short: 'Was bleibt nach dem Druck im Hohlraum zurück?',
  },
  'kon-mis-dt-fein': {
    detailed: 'Schmaler als eine Bahn kann die Düse nicht zeichnen. Vergleiche die Linie der Schrift mit der Breite der Düse.',
    short: 'Schmaler als eine Bahn kann die Düse nicht zeichnen.',
  },
}
