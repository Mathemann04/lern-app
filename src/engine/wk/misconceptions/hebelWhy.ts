import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler im Thema „Hebelgesetz und Gefüge“ (Ids wie in hebel.ts). Der Text nennt den Fehler
// und die Regel, verrät aber nie wörtlich die Antwort einer Frage, in der der Denkfehler vorkommt; wo das nicht geht, steht
// an der Antwort ein eigener Text (why in bank/hebel.ts).

const T = String.raw

export const HEBEL_WHY: Readonly<Record<string, Explanation>> = {
  'wk-mis-hb-zusammensetzung': {
    detailed: 'Hier sind zwei Dinge vermischt: Wie viel B in einer Phase steckt, liest man direkt an den Enden der Konode ab; dafür braucht man keine Rechnung. Der Hebel beantwortet eine andere Frage.',
    short: 'Die Zusammensetzung der Phasen steht an den Enden der Konode.',
  },
  'wk-mis-hb-einphasig': {
    detailed: 'Ein Hebel braucht zwei Enden mit verschiedenen Phasen. In einem Feld mit nur einer Phase gibt es keine Konode und damit auch keine Arme.',
    short: 'Ohne zweite Phase gibt es keine Konode und keinen Hebel.',
  },
  'wk-mis-hb-eigener-arm': {
    detailed: 'Hier ist die Zuordnung der Arme vertauscht. Prüfe sie an einem Grenzfall: Liegt die Legierung genau auf einem Ende der Konode, besteht sie nur aus der Phase dort. Welcher Arm verschwindet dann, und was hieße das für ihren Anteil?',
    short: 'Prüfe die Zuordnung am Grenzfall: Legierung genau auf einem Ende.',
  },
  'wk-mis-hb-achse': {
    detailed: 'Der Hebel liegt auf der Konode, also nur im Feld mit den beiden Phasen. Seine Enden sind die Grenzen dieses Felds, nicht die Achsen der reinen Stoffe; nur wenn ein Stoff im Festen nichts löst, fällt eine Grenze mit der Achse zusammen.',
    short: 'Der Hebel endet an den Grenzen des Felds, nicht an den Achsen.',
  },
  'wk-mis-hb-temperatur': {
    detailed: 'Die Konode liegt waagrecht, bei einer festen Temperatur. Die Arme sind Abstände der Zusammensetzung auf dieser Waagrechten, gemessen in Prozent B. Abstände der Temperatur spielen für die Anteile keine Rolle.',
    short: 'Die Arme liegen waagrecht und zählen Prozent B, keine Grad.',
  },
  'wk-mis-hb-gleich': {
    detailed: 'Nur genau in der Mitte der Konode wären es zwei gleiche Teile. Sonst bestimmen die beiden verschieden langen Arme, wie viel von jeder Phase da ist.',
    short: 'Die Arme bestimmen die Anteile, gleich sind sie nur in der Mitte.',
  },
  'wk-mis-hb-anteile-fest': {
    detailed: T`Die Legierung behält zwar ihre Zusammensetzung $c_0$, aber die Enden der Konode wandern beim Abkühlen entlang der Grenzlinien des Felds. Damit ändern sich die Arme und mit ihnen die Anteile.`,
    short: 'Die Enden der Konode wandern, also ändern sich die Arme.',
  },
  'wk-mis-hb-probe': {
    detailed: T`Zwei Anteile ergeben zusammen immer $100\,\%$; das gilt bei jeder Legierung und prüft deshalb nichts. Eine Probe muss die Zusammensetzungen der Phasen einbeziehen.`,
    short: 'Eine Probe muss die Zusammensetzungen der Phasen einbeziehen.',
  },
  'wk-mis-hb-verhaeltnis-anteil': {
    detailed: 'Ein Verhältnis vergleicht zwei Teile miteinander, ein Anteil einen Teil mit dem Ganzen. Zwei Anteile ergeben zusammen immer 100 %, zwei Verhältnisse nicht.',
    short: 'Verhältnis: Teil zu Teil. Anteil: Teil zum Ganzen.',
  },
  'wk-mis-hb-ablesen': {
    detailed: 'Ein Ablesefehler verschiebt einen Arm um denselben Betrag, egal wie lang der Arm ist. Überlege, was ein Prozent mehr oder weniger bei einem Arm von zwei Prozent bedeutet.',
    short: 'Derselbe Ablesefehler wiegt bei einem kurzen Arm schwer.',
  },
  'wk-mis-hb-linie-ungueltig': {
    detailed: 'Auf einer Grenzlinie zwischen einem Feld mit einer und einem mit zwei Phasen gilt der Hebel weiter. Überlege, wo die Konode dort endet.',
    short: 'Auf einer gebogenen Grenzlinie gilt der Hebel weiter.',
  },
  'wk-mis-hb-masse-summe': {
    detailed: 'Beim Aufteilen in zwei Phasen kommt keine Masse hinzu und geht keine verloren. Dass beide Phasen B enthalten, steckt schon in ihren Massen.',
    short: 'Beim Aufteilen kommt keine Masse hinzu.',
  },
  'wk-mis-hb-waagrechte': {
    detailed: 'Auf einer Dreiphasen-Waagrechten liegen drei Phasen im Gleichgewicht. Ein Hebel mit zwei Enden kann drei Anteile nicht eindeutig festlegen.',
    short: 'Drei Phasen lassen sich mit einem Hebel nicht eindeutig aufteilen.',
  },
  'wk-mis-hb-prozent-a': {
    detailed: 'Die Achse zählt den Anteil von B. Eine Angabe in Prozent A muss man erst umrechnen. Die β-Mischkristalle liegen rechts von α.',
    short: 'Die Achse zählt B: erst von % A auf % B umrechnen.',
  },
  'wk-mis-hb-eutektikum-phase': {
    detailed: 'Eine Phase ist ein in sich gleichartiger Bestandteil mit eigenem Aufbau. Überlege, wie das Eutektikum auf der Waagrechten entsteht und ob es danach in sich gleichartig ist.',
    short: 'Eine Phase ist in sich gleichartig: Trifft das auf das Eutektikum zu?',
  },
  'wk-mis-hb-phase-gefuege': {
    detailed: 'Phasen und Gefügebestandteile zählen verschiedene Dinge. Überlege, an welchen Stellen im Gefüge die Phase α überall vorkommt.',
    short: 'Überlege, wo die Phase α im Gefüge überall steckt.',
  },
  'wk-mis-hb-ce-ende': {
    detailed: 'Der Hebel für Gefügeanteile verbindet die beiden Gefügebestandteile, nicht die beiden Phasen. Überlege, bei welcher Zusammensetzung der zweite Bestandteil liegt.',
    short: 'Der Gefügehebel verbindet Gefügebestandteile, nicht Phasen.',
  },
  'wk-mis-hb-unter-ueber': {
    detailed: '„Untereutektisch“ beschreibt die Zusammensetzung: weniger B als die eutektische Legierung. Überlege, auf welchen Ast der Liquidus die Senkrechte dann trifft.',
    short: '„Untereutektisch“ heißt weniger B als die eutektische Legierung.',
  },
  'wk-mis-hb-rest-schmelze': {
    detailed: 'Auf der eutektischen Waagrechten erstarrt die ganze Restschmelze. Darunter ist die Legierung vollständig fest.',
    short: 'Auf der Waagrechten erstarrt die letzte Schmelze.',
  },
  // seit Schritt 3a-2
  'wk-mis-hb-summe': {
    detailed: 'In einem Zweiphasenfeld besteht die ganze Legierung aus genau diesen beiden Phasen. Überlege, was das für die Summe ihrer Anteile heißt.',
    short: 'Zwei Phasen machen zusammen die ganze Legierung aus.',
  },
  'wk-mis-hb-arme-seite': {
    detailed: T`Die Arme heißen nach ihrer Lage auf der Konode, wie in der Vorlesung: Prüfe, welcher Arm links vom Drehpunkt $c_0$ liegt, also auf der Seite mit weniger B.`,
    short: 'Die Arme heißen nach ihrer Lage links und rechts vom Drehpunkt.',
  },
  'wk-mis-hb-alles-eutektikum': {
    detailed: T`Ganz aus Eutektikum besteht nur die Legierung mit genau $c_E$. Liegt eine Legierung daneben, wachsen vorher Kristalle einer Seite; überlege, wie viel davon der Gefügehebel ergibt.`,
    short: T`Nur bei genau $c_E$ ist alles Eutektikum.`,
  },
  'wk-mis-hb-enden-fest': {
    detailed: 'Die Enden der Konode liegen immer auf den Grenzen des Felds bei der jeweiligen Temperatur. Unter der eutektischen Temperatur sind das die Solvuslinien; verfolge, wie sie nach unten verlaufen.',
    short: 'Die Enden liegen auf den Solvuslinien und wandern mit der Temperatur.',
  },
  'wk-mis-hb-masse-ganz': {
    detailed: 'Die Zusammensetzung einer Phase gilt nur für diese Phase. Malgenommen wird deshalb mit der Masse dieser Phase, nicht mit der Masse der ganzen Legierung.',
    short: 'Die Zusammensetzung einer Phase gilt nur für die Masse dieser Phase.',
  },
  'wk-mis-hb-eutektikum-zuerst': {
    detailed: 'Das Eutektikum entsteht aus der Restschmelze, die bei der eutektischen Temperatur übrig ist. Überlege, ob es diese Restschmelze schon gibt, wenn die Legierung gerade die Liquidus erreicht.',
    short: 'Das Eutektikum entsteht aus der Restschmelze.',
  },
  'wk-mis-hb-weg-waagrecht': {
    detailed: 'Überlege, welche Größe sich ändert, wenn eine Legierung abkühlt, und welche gleich bleibt. Danach richtet sich, auf welcher Linie im Diagramm ihr Weg liegt.',
    short: 'Welche Größe ändert sich beim Abkühlen, welche bleibt?',
  },
  'wk-mis-hb-sofort': {
    detailed: 'In einem eutektischen System erstarren bei einer einzigen Temperatur nur die reinen Stoffe und die eutektische Zusammensetzung. Prüfe, ob die Legierung dazugehört.',
    short: 'Prüfe, ob die Legierung rein oder genau eutektisch ist.',
  },
  'wk-mis-hb-schmelztemperatur': {
    detailed: 'Die Schmelztemperatur des Grundmetalls gilt nur für den reinen Stoff an der Achse. Für eine Legierung liest man ab, wo ihre eigene Senkrechte die Linien trifft.',
    short: 'Die Schmelztemperatur des reinen Stoffs gilt nur an der Achse.',
  },
  'wk-mis-hb-immer-eutektikum': {
    detailed: 'Ein Eutektikum braucht Restschmelze, die bis zur eutektischen Waagrechten übrig bleibt. Prüfe, ob die Senkrechte der Legierung die Waagrechte überhaupt trifft.',
    short: 'Prüfe, ob die Senkrechte die eutektische Waagrechte trifft.',
  },
  'wk-mis-hb-loeslich-steigt': {
    detailed: 'Wie viel ein Mischkristall lösen kann, zeigt die Solvus. Verfolge sie von der eutektischen Temperatur nach unten: Wird das Feld des Mischkristalls breiter oder schmaler?',
    short: 'Verfolge die Solvus nach unten.',
  },
  'wk-mis-hb-restschmelze-richtung': {
    detailed: 'Wachsende Kristalle nehmen ihren eigenen Stoff aus der Schmelze mit. Überlege, wovon dann in der Schmelze anteilig mehr zurückbleibt.',
    short: 'Was die Kristalle mitnehmen, fehlt danach in der Schmelze.',
  },
  'wk-mis-hb-weg-c0': {
    detailed: T`Nur Schmelze und Kristalle zusammen haben die Zusammensetzung $c_0$. Sind die Kristalle anders zusammengesetzt, kann die Schmelze nicht bei $c_0$ bleiben.`,
    short: T`Nur Schmelze und Kristalle zusammen haben $c_0$.`,
  },
  'wk-mis-hb-at-gleich': {
    detailed: 'Gewichtsprozent zählen die Masse, Atomprozent die Zahl der Atome. Weil Atome verschiedener Elemente verschieden schwer sind, ergeben beide im Allgemeinen verschiedene Zahlen.',
    short: 'Masse und Zahl der Atome sind verschiedene Größen.',
  },
  'wk-mis-hb-at-vertauscht': {
    detailed: 'Die Namen sagen, was gezählt wird: Gewicht steht für die Masse, Atom für die Zahl der Teilchen.',
    short: 'Der Name sagt, was gezählt wird.',
  },
  'wk-mis-hb-at-richtung': {
    detailed: 'Schwere Atome bringen viel Masse mit: Für einen bestimmten Massenanteil braucht man von ihnen weniger Atome als von leichten. Überlege damit, in welche Richtung sich die Zahl beim Umrechnen ändert.',
    short: 'Schwere Atome: viel Masse je Atom.',
  },
  'wk-mis-hb-at-verhaeltnis': {
    detailed: 'Ein Anteil teilt durch das Ganze, also durch die Stoffmenge aller Atome. Geteilt durch den anderen Stoff allein ergibt sich nur ein Verhältnis.',
    short: 'Anteil: durch alle Atome teilen.',
  },
}
