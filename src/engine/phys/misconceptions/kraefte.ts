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
  { id: 'phys-mis-gewicht-fest', name: 'Gewichtskraft überall gleich', wrongText: 'Die Gewichtskraft gehört zum Körper und ist überall gleich groß.' },
  { id: 'phys-mis-all-schwerelos', name: 'Ohne Luft oder im Weltraum keine Gravitation', wrongText: 'Astronauten in der Raumstation schweben, weil dort oben keine Gravitation mehr wirkt.' },
  { id: 'phys-mis-abstand-linear', name: 'Gravitation fällt einfach mit dem Abstand', wrongText: 'Bei doppeltem Abstand ist die Gravitationskraft halb so groß.' },
  { id: 'phys-mis-abstand-oberflaeche', name: 'Abstand von der Oberfläche statt der Mittelpunkte', wrongText: 'Im Gravitationsgesetz ist der Abstand die Höhe über dem Boden.' },
  { id: 'phys-mis-g-masse', name: 'Schwere Körper haben ein größeres g', wrongText: 'Ein schwerer Körper fällt schneller, weil die Erde ihn mit einem größeren $g$ anzieht.' },
  // Kräfte addieren und zerlegen (Schritt 3b-1)
  { id: 'phys-mis-res-immer-groesser', name: 'Resultierende immer größer als jede einzelne Kraft', wrongText: 'Zwei Kräfte zusammen sind immer stärker als jede für sich.' },
  { id: 'phys-mis-kraefte-pythagoras', name: 'Zwei Kräfte immer mit dem Satz des Pythagoras addiert', wrongText: 'Die resultierende Kraft zweier Kräfte ist immer $\\sqrt{F_1^2 + F_2^2}$.' },
  { id: 'phys-mis-komponenten-zusaetzlich', name: 'Komponenten oder Resultierende als zusätzliche Kräfte gezählt', wrongText: 'Eine schräge Kraft und ihre beiden Komponenten wirken zusammen auf den Körper.' },
  { id: 'phys-mis-quer-wirkungslos', name: 'Komponente quer zur Bewegung für wirkungslos gehalten', wrongText: 'Bei einer schrägen Zugkraft zählt nur der Anteil in Fahrtrichtung, der andere bewirkt nichts.' },
  { id: 'phys-mis-krafteck-reihenfolge', name: 'Reihenfolge im Krafteck ändert das Ergebnis', wrongText: 'Hängt man die Kraftpfeile in anderer Reihenfolge aneinander, kommt eine andere resultierende Kraft heraus.' },
  { id: 'phys-mis-seile-haelfte', name: 'Jedes Seil trägt die halbe Last', wrongText: 'Hängt eine Last an zwei Seilen, trägt jedes genau die Hälfte ihrer Gewichtskraft.' },
  { id: 'phys-mis-flach-weniger', name: 'Flaches Seil trägt leichter', wrongText: 'Je flacher ein Seil gespannt ist, desto kleiner ist die Kraft darin.' },
  { id: 'phys-mis-umlenk-ohne-kraft', name: 'Kraft auf eine Umlenkrolle unterschätzt', wrongText: 'Eine feste Rolle lenkt das Seil nur um; ihre Achse trägt höchstens die Seilkraft.' },
  { id: 'phys-mis-umlenk-richtung', name: 'Seilkräfte an der Rolle in Laufrichtung gedacht', wrongText: 'Beide Seilstücke ziehen die Rolle in die Richtung, in die das Seil läuft.' },
  // Seile und Rollen (Schritt 3b-2)
  { id: 'phys-mis-rolle-spart-kraft', name: 'Feste Rolle spart Kraft', wrongText: 'Eine feste Rolle halbiert die Kraft, die man zum Ziehen braucht.' },
  { id: 'phys-mis-seil-ungleich', name: 'Seilkraft auf beiden Seiten der Rolle verschieden', wrongText: 'Auf der Seite der schwereren Last ist die Kraft im Seil größer.' },
  { id: 'phys-mis-seil-gewicht', name: 'Seilkraft gleich der Gewichtskraft des hängenden Körpers', wrongText: 'Das Seil trägt den hängenden Körper, also ist die Seilkraft so groß wie seine Gewichtskraft, auch wenn er schneller wird.' },
  { id: 'phys-mis-seil-summe', name: 'Seilkraft größer als die Gewichtskraft, weil das Seil mehr ziehen muss', wrongText: 'Das Seil muss beide Körper ziehen, darum ist die Seilkraft größer als die Gewichtskraft des hängenden Körpers.' },
  { id: 'phys-mis-res-gleich', name: 'Gleiche Beschleunigung heißt gleiche resultierende Kraft', wrongText: 'Zwei Körper mit derselben Beschleunigung erfahren dieselbe resultierende Kraft.' },
  { id: 'phys-mis-rolle-a-g', name: 'Hängender Körper fällt mit g', wrongText: 'Der hängende Körper fällt mit $g$ oder sogar schneller, wenn er schwer genug ist.' },
  { id: 'phys-mis-masse-kuerzt', name: 'Masse kürzt sich wie beim freien Fall', wrongText: 'Ein schwererer hängender Körper zieht stärker, ist aber auch träger; die Beschleunigung bleibt gleich.' },
  { id: 'phys-mis-tisch-masse-egal', name: 'Ohne Reibung spielt die Masse auf dem Tisch keine Rolle', wrongText: 'Auf einem glatten Tisch ist egal, wie schwer der gezogene Körper ist.' },
  { id: 'phys-mis-kette-hinten', name: 'Hinterstes Seil einer Kette trägt am meisten', wrongText: 'In einer Kette von Körpern ist die Kraft im hintersten Seil am größten.' },
  { id: 'phys-mis-kette-gleich', name: 'In einer Kette ist die Kraft in jedem Seil gleich', wrongText: 'Die Zugkraft wird in einer Kette einfach weitergegeben; jedes Seil überträgt dieselbe Kraft.' },
  { id: 'phys-mis-gleich-zurueck', name: 'Gleich schwere Körper kehren in die Mitte zurück', wrongText: 'Zwei gleich schwere Körper über einer Rolle pendeln nach einem Stoß zurück, bis beide gleich hoch hängen.' },
  { id: 'phys-mis-tiefer-schwerer', name: 'Der tiefer hängende Körper zieht stärker', wrongText: 'Von zwei gleich schweren Körpern über einer Rolle zieht der tiefer hängende stärker.' },
  { id: 'phys-mis-reibung-seil', name: 'Reibung ändert den Anteil der Seilkraft in der Kette', wrongText: 'Mehr Reibung ändert, welchen Anteil der Zugkraft ein Seil in einer Kette mit überall gleicher Reibungszahl überträgt.' },
]
