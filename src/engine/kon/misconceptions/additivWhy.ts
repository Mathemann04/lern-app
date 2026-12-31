import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler in „Additive Fertigungsverfahren“ (M15 Schritt 9), in zwei Längen: benennt den Fehler und zeigt die Regel,
// nennt aber nicht die richtige Antwort der Frage.
export const ADDITIV_WHY: Readonly<Record<string, Explanation>> = {
  'kon-mis-ad-pulver': {
    detailed: 'In einem Pulverbett können Körner auf zwei Arten zusammenkommen: durch Wärme oder durch einen Klebstoff. Überlege, was hier aus dem Druckkopf oder Strahl kommt.',
    short: 'Körner lassen sich verschmelzen oder verkleben. Was geschieht hier?',
  },
  'kon-mis-ad-harz': {
    detailed: 'Harz wird auf zwei Arten gedruckt: Entweder liegt es schon überall bereit, oder es kommt nur dorthin, wo es gebraucht wird. Überlege, wie es hier ist.',
    short: 'Liegt das Harz schon bereit, oder wird es erst hingesetzt?',
  },
  'kon-mis-ad-duese': {
    detailed: 'Eine Düse haben mehrere Verfahren. Entscheidend ist, was herauskommt und wo es schmilzt: schon in der Düse oder erst auf dem Teil.',
    short: 'Achte darauf, was aus der Düse kommt und wo es schmilzt.',
  },
  'kon-mis-ad-prinzip': {
    detailed: 'Frag dich zwei Dinge: Womit beginnt das Verfahren (Draht, Harz oder Pulver), und was macht den Werkstoff fest (Abkühlen, Licht oder Klebstoff)?',
    short: 'Womit beginnt das Verfahren, und was macht den Werkstoff fest?',
  },
  'kon-mis-ad-stuetzen': {
    detailed: 'Eine Stütze braucht man nur dort, wo unter der neuen Schicht nichts ist. Überlege, was bei diesem Verfahren rings um das Teil liegt.',
    short: 'Was liegt bei diesem Verfahren rings um das Teil?',
  },
  'kon-mis-ad-metall': {
    detailed: 'Geschmolzenes Metall ist schwer und sehr heiß. Loses Pulver hält es kaum fest und leitet die Wärme schlecht ab. Was folgt daraus für einen Überhang?',
    short: 'Loses Pulver hält heißes Metall kaum fest und leitet Wärme schlecht.',
  },
  'kon-mis-ad-gruppe': {
    detailed: 'Für die Einteilung zählt, was vorher da ist. Beim Drucken gibt es noch kein festes Teil, nur Draht, Pulver oder Harz ohne eigene Form.',
    short: 'Vor dem Druck gibt es nur formlosen Stoff, noch kein Teil.',
  },
  'kon-mis-ad-ablauf': {
    detailed: 'Der Drucker kennt nur Bewegungen: wohin die Düse fährt und wie schnell. Überlege, wer aus einem Modell solche Befehle macht und was er dafür braucht.',
    short: 'Der Drucker versteht nur Bewegungsbefehle. Woher kommen sie?',
  },
  'kon-mis-ad-fertig': {
    detailed: 'Nach dem Druck hängt das Teil noch fest, oft mit Stützen, Pulver oder Harz daran. Überlege, was davon beim Einbau stört.',
    short: 'Nach dem Druck hängen oft noch Stützen, Pulver oder Harz am Teil.',
  },
  'kon-mis-ad-serie': {
    detailed: 'Beim Drucken dauert jedes Stück gleich lange, das tausendste wie das erste. Vergleiche das mit einem Verfahren, das ein teures Werkzeug hat, aber schnell ist.',
    short: 'Jedes gedruckte Stück dauert gleich lange, auch das tausendste.',
  },
  'kon-mis-ad-wahl': {
    detailed: 'Lies noch einmal, was von dem Teil verlangt wird: Werkstoff, Oberfläche, Belastung, Kosten. Was davon kann dieses Verfahren nicht?',
    short: 'Vergleiche, was verlangt ist und was das Verfahren kann.',
  },
  'kon-mis-ad-richtung': {
    detailed: 'Jeder neue Strang trifft auf eine Schicht, die schon abgekühlt ist. Überlege, ob er dort so gut haftet, wie er in sich selbst zusammenhält.',
    short: 'Der neue Strang trifft auf eine schon abgekühlte Schicht.',
  },
  'kon-mis-ad-stufe': {
    detailed: 'Denk an den Preis und an die Temperatur beim Drucken: Welche Kunststoffe druckt jeder zu Hause, und welche brauchen eine besondere Maschine?',
    short: 'Welche Kunststoffe druckt jeder zu Hause, und welche nicht?',
  },
  'kon-mis-ad-amorph': {
    detailed: 'Die beiden Wörter beschreiben, wie die Ketten im Kunststoff liegen. „Kristallin“ kommt von Kristall, also von Ordnung; das griechische „amorph“ heißt „ohne Gestalt“.',
    short: '„Kristallin“ kommt von Ordnung, „amorph“ heißt „ohne Gestalt“.',
  },
  'kon-mis-ad-temperatur': {
    detailed: 'Ein Kunststoff, der im Betrieb große Hitze aushält, wird auch in der Düse nicht so leicht weich. Was heißt das für den Drucker?',
    short: 'Was große Hitze aushält, wird auch in der Düse nicht leicht weich.',
  },
  'kon-mis-ad-teuer': {
    detailed: 'Dasselbe Teil hat dieselbe Form und braucht etwa gleich viel Draht. Überleg, was es für das Drucken bedeutet, wenn ein Kunststoff große Hitze aushält.',
    short: 'Dieselbe Form braucht etwa gleich viel Draht.',
  },
  'kon-mis-ad-besser': {
    detailed: 'Bezahlen sollte man nur, was das Teil wirklich braucht. Überleg, was dieses Teil aushalten muss.',
    short: 'Was muss dieses Teil wirklich aushalten?',
  },
  'kon-mis-ad-stueck': {
    detailed: 'Mit der Menge sinken nur Kosten, die einmal anfallen und sich verteilen, zum Beispiel für ein Werkzeug. Überlege, ob der 3D-Druck so etwas hat.',
    short: 'Sinken kann nur, was einmal anfällt und sich auf die Stücke verteilt.',
  },
  'kon-mis-ad-umwandeln': {
    detailed: 'Achte auf das Werkzeug: Wer eins kaufen muss, verteilt seinen Preis auf alle Stücke. Bei wenigen Stücken trägt jedes einen großen Anteil.',
    short: 'Der Preis eines Werkzeugs verteilt sich auf alle Stücke.',
  },
  'kon-mis-ad-schicht': {
    detailed: 'Die Schichtdicke ändert nur, in wie viele Scheiben die gleiche Form geteilt wird. Überlege, was die Düse deshalb öfter oder seltener tun muss.',
    short: 'Die Form bleibt gleich, nur die Zahl der Scheiben ändert sich.',
  },
  'kon-mis-ad-schnell': {
    detailed: 'Stell dir das Teil als Stapel Papier vor. Mit dünnerem Papier brauchst du für dieselbe Höhe mehr Blätter, und jedes Blatt kostet Zeit.',
    short: 'Für dieselbe Höhe braucht man mehr dünne Blätter als dicke.',
  },
  'kon-mis-ad-stufen': {
    detailed: 'An einer Schräge liegt jede Schicht ein Stück neben der darunter, wie bei einer Treppe. Wie hoch ist dort eine Stufe?',
    short: 'Denk an eine Treppe: Wie hoch ist eine Stufe?',
  },
  'kon-mis-ad-genau': {
    detailed: 'Jeder Druck weicht ein wenig vom Maß ab, und beim Abkühlen verzieht sich das Teil etwas. Überleg, was das hier bedeutet.',
    short: 'Jeder Druck weicht ein wenig vom Maß ab.',
  },
}
