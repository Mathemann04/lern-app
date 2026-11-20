import type { MisconceptionName } from '../../quiz/types.ts'

// Typische Denkfehler der Tätigkeit „Kräfte“ (M10 Schritt 3a): Name und falsche Aussage (für Fehlerstatistik und Lernkarten).
// Die Erklärungen stehen in kraefteWhy.ts. Vorsilbe „phys-mis-“.

export const KRAEFTE_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Freikörperbild und Newtons Axiome (Schritt 3a-1)
  { id: 'phys-mis-fk-eigene-kraefte', name: 'Kräfte, die der Körper ausübt, ins Freikörperbild genommen', wrongText: 'Ins Freikörperbild gehören auch die Kräfte, die der Körper auf andere Körper ausübt.' },
  { id: 'phys-mis-ruhe-keine-kraft', name: 'Auf einen ruhenden Körper wirkt keine Kraft', wrongText: 'Auf einen Körper, der ruht oder frei fliegt, wirkt keine Kraft.' },
  { id: 'phys-mis-bewegung-braucht-kraft', name: 'Bewegung braucht eine Kraft', wrongText: 'Ohne Kraft bleibt ein bewegter Körper nach einiger Zeit von selbst stehen.' },
  { id: 'phys-mis-gleichgewicht-paar', name: 'Kräfte im Gleichgewicht für actio und reactio gehalten', wrongText: 'Gewichtskraft und Normalkraft sind Kraft und Gegenkraft nach dem 3. Axiom.' },
  { id: 'phys-mis-gegenkraft-groesser', name: 'Der schwerere Körper übt die größere Kraft aus', wrongText: 'Bei einem Zusammenstoß übt der schwerere Körper die größere Kraft aus.' },
  { id: 'phys-mis-paar-hebt-auf', name: 'Kraft und Gegenkraft heben sich auf', wrongText: 'Kraft und Gegenkraft heben sich auf; deshalb kann ein Pferd einen Wagen gar nicht anziehen.' },
  { id: 'phys-mis-paar-nur-ruhe', name: 'Kraft und Gegenkraft nur in Ruhe gleich groß', wrongText: 'Kraft und Gegenkraft sind nur gleich groß, solange sich nichts bewegt.' },
  { id: 'phys-mis-traegheitskraft-echt', name: 'Trägheitskraft als echte Kraft von außen', wrongText: 'Im anfahrenden Bus drückt eine Kraft die Fahrgäste nach hinten, auch von außen betrachtet.' },
  { id: 'phys-mis-normal-gleich-gewicht', name: 'Normalkraft immer so groß wie die Gewichtskraft', wrongText: 'Die Normalkraft ist immer so groß wie die Gewichtskraft.' },
  { id: 'phys-mis-reibung-gegen-fahrt', name: 'Reibung zeigt immer gegen die Fahrtrichtung', wrongText: 'Reibung zeigt immer gegen die Fahrtrichtung, auch bei einer Kiste auf dem anfahrenden Lkw.' },
  { id: 'phys-mis-kraft-proportional-v', name: 'Kraft wächst mit der Geschwindigkeit', wrongText: 'Je schneller ein Körper ist, desto größer ist die resultierende Kraft auf ihn.' },
  { id: 'phys-mis-inertialsystem-ruht', name: 'Inertialsystem muss ruhen', wrongText: 'Ein Inertialsystem ist ein Bezugssystem, das ruht.' },
  { id: 'phys-mis-inertial-beschleunigt', name: 'Beschleunigtes System für ein Inertialsystem gehalten', wrongText: 'Auch ein bremsender Zug oder ein Karussell ist ein Inertialsystem.' },
  { id: 'phys-mis-hangabtrieb-eigene-kraft', name: 'Hangabtrieb als eigene Kraft', wrongText: 'Auf einen Körper auf der schiefen Ebene wirkt neben der Gewichtskraft noch die Hangabtriebskraft.' },
  { id: 'phys-mis-res-einzelkraft', name: 'Nur bremsende oder antreibende Kräfte als resultierende gesehen', wrongText: 'Bremsen Luft und Straße ein Auto, zeigt die resultierende Kraft gegen die Fahrt, auch wenn es gleich schnell bleibt.' },
  { id: 'phys-mis-fahrtrichtung', name: 'Nach der Fahrtrichtung statt nach der Beschleunigung geurteilt', wrongText: 'Fährt ein Aufzug nach unten, drückt man immer leichter auf den Boden.' },
  // Kraft und Beschleunigung (Schritt 3a-2)
  { id: 'phys-mis-kraft-masse', name: 'Masse und Kraft verwechselt', wrongText: 'Masse und Kraft sind dasselbe; ein Newton ist ein Kilogramm.' },
  { id: 'phys-mis-masse-hilft', name: 'Mehr Masse beschleunigt oder bremst besser', wrongText: 'Bei gleicher Kraft wird ein schwerer Körper stärker beschleunigt oder gebremst als ein leichter.' },
  { id: 'phys-mis-masse-egal', name: 'Masse spielt bei gleicher Kraft keine Rolle', wrongText: 'Bei gleicher Kraft bekommt jeder Körper dieselbe Beschleunigung, wie beim freien Fall.' },
  { id: 'phys-mis-gleichfoermig-antrieb-null', name: 'Bei gleichbleibender Geschwindigkeit keine Antriebskraft', wrongText: 'Fährt ein Auto gleichmäßig schnell, braucht es keine Antriebskraft mehr.' },
  { id: 'phys-mis-resultierende-groesste', name: 'Größte Kraft für die resultierende gehalten', wrongText: 'Die resultierende Kraft ist die größte der Kräfte, die auf den Körper wirken.' },
  { id: 'phys-mis-betraege-addiert', name: 'Kräfte ohne Richtung addiert', wrongText: 'Die resultierende Kraft ist immer die Summe aller Kräfte, egal wohin sie zeigen.' },
  // Gewicht und Gravitation (Schritt 3a-3)
  { id: 'phys-mis-masse-ort', name: 'Masse hängt vom Ort ab', wrongText: 'Auf dem Mond hat ein Körper weniger Masse als auf der Erde.' },
  { id: 'phys-mis-weltraum-schwerelos', name: 'Im Weltraum wirkt keine Gravitation', wrongText: 'In der Raumstation wirkt keine Gewichtskraft mehr, darum schweben die Astronauten.' },
  { id: 'phys-mis-abstand-linear', name: 'Anziehung fällt einfach mit dem Abstand', wrongText: 'Bei doppeltem Abstand ziehen sich zwei Körper halb so stark an.' },
  { id: 'phys-mis-r-oberflaeche', name: 'Abstand von der Oberfläche statt vom Mittelpunkt', wrongText: 'Im Gravitationsgesetz ist r die Höhe über dem Boden bzw. der Abstand der Oberflächen.' },
  { id: 'phys-mis-federwaage-masse', name: 'Federwaage zeigt überall die Masse', wrongText: 'Eine Federwaage zeigt auf dem Mond dieselbe Masse an wie auf der Erde.' },
  { id: 'phys-mis-g-nur-masse', name: 'g hängt nur von der Masse des Himmelskörpers ab', wrongText: 'Ein Planet mit der Masse der Erde hat an seiner Oberfläche dasselbe g wie die Erde, egal wie groß er ist.' },
  { id: 'phys-mis-abstand-egal', name: 'Anziehung hängt nur von den Massen ab', wrongText: 'Wie stark sich zwei Körper anziehen, hängt nur von ihren Massen ab, nicht von ihrem Abstand.' },
  { id: 'phys-mis-abstand-verkehrt', name: 'Anziehung wächst mit dem Abstand', wrongText: 'Je weiter zwei Körper auseinander sind, desto stärker ziehen sie sich an, wie bei einem gedehnten Gummiband.' },
  { id: 'phys-mis-klein-zieht-schwaecher', name: 'Kleinerer Himmelskörper hat immer das kleinere g', wrongText: 'Ein kleinerer Planet hat an seiner Oberfläche immer das kleinere g, auch wenn er genauso viel Masse hat.' },
  // Kräfte addieren und zerlegen (Schritt 3b-1)
  { id: 'phys-mis-res-ueber-summe', name: 'Resultierende größer als die Summe der Beträge', wrongText: 'Bei einem spitzen Winkel ist die resultierende Kraft zweier Kräfte größer als ihre Summe.' },
  { id: 'phys-mis-falsche-diagonale', name: 'Falsche Diagonale des Kräfteparallelogramms', wrongText: 'Die resultierende Kraft ist die Diagonale von der Spitze der einen Kraft zur Spitze der anderen.' },
  { id: 'phys-mis-komponenten-zusaetzlich', name: 'Komponenten als zusätzliche Kräfte gezählt', wrongText: 'Eine schräge Zugkraft und ihre beiden Komponenten wirken zusammen auf den Körper.' },
  { id: 'phys-mis-komponente-unwirklich', name: 'Senkrechte Komponente bewirkt nichts', wrongText: 'Von einer schrägen Zugkraft wirkt nur der waagerechte Anteil; der senkrechte ist nur ein Rechentrick.' },
  { id: 'phys-mis-steiler-zieht-mehr', name: 'Steilere Schnur zieht stärker vorwärts', wrongText: 'Je steiler die Schnur, desto stärker zieht sie einen Schlitten bei gleicher Kraft vorwärts.' },
  { id: 'phys-mis-pythagoras-jeder-winkel', name: 'Kräfte immer mit dem Pythagoras addiert', wrongText: 'Zwei Kräfte addiert man immer mit dem Pythagoras, egal welchen Winkel sie einschließen.' },
  { id: 'phys-mis-winkel-krafteck', name: 'Winkel zwischen den Kräften und Winkel im Krafteck verwechselt', wrongText: 'Je größer der Winkel zwischen zwei Kräften, desto größer ist ihre resultierende Kraft.' },
  { id: 'phys-mis-gleichgewicht-gleich-gross', name: 'Im Gleichgewicht sind alle Kräfte gleich groß', wrongText: 'Hängt ein Knoten unter drei Kräften in Ruhe, müssen alle drei gleich groß sein.' },
  { id: 'phys-mis-straff-entlastet', name: 'Straffes Seil muss weniger tragen', wrongText: 'Je straffer ein Seil mit einer Last gespannt ist, desto kleiner ist die Kraft darin.' },
  { id: 'phys-mis-seilkraft-halbe-last', name: 'Jedes Seil trägt die halbe Last', wrongText: 'Hängt eine Last an zwei Seilen, ist die Kraft in jedem Seil die halbe Gewichtskraft, egal wie sie geneigt sind.' },
  { id: 'phys-mis-flach-traegt-mehr', name: 'Das flachere Seil trägt mehr', wrongText: 'Von zwei verschieden geneigten Seilen trägt das flachere den größeren Teil der Last.' },
  { id: 'phys-mis-seile-gleich', name: 'Beide Seile ziehen immer gleich stark', wrongText: 'Hängt eine Last an zwei Seilen in Ruhe, ziehen beide Seile gleich stark, auch bei verschiedenen Winkeln.' },
  { id: 'phys-mis-seil-waagerecht', name: 'Seil mit Last lässt sich waagerecht spannen', wrongText: 'Zieht man nur stark genug, bleibt ein Seil mit einer Last in der Mitte ganz waagerecht.' },
  { id: 'phys-mis-rechner-quadrant', name: 'arctan liefert immer die Richtung', wrongText: 'Der Taschenrechner liefert mit arctan aus den Komponenten immer die Richtung der Kraft.' },
]
