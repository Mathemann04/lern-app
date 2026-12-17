import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler der Tätigkeit „Kräfte“ (Ids wie in kraefte.ts). Die Texte nennen die Regel, verraten
// aber nicht die Antwort einer Frage, in der der Denkfehler vorkommt.

const T = String.raw

export const KRAEFTE_WHY: Readonly<Record<string, Explanation>> = {
  'phys-mis-fk-eigene-kraefte': {
    detailed: 'Ein Freikörperbild zeigt nur, was **auf** den freigeschnittenen Körper wirkt: Kräfte, die andere Körper auf ihn ausüben. Was er selbst auf seine Unterlage oder ein Seil ausübt, wirkt auf diese Körper und gehört in deren Bild.',
    short: 'Nur Kräfte auf den Körper, nicht die, die er ausübt.',
  },
  'phys-mis-ruhe-keine-kraft': {
    detailed: 'Auch auf einen ruhenden Körper wirken Kräfte, sie heben sich nur auf. Und auf jeden Körper mit Masse wirkt die Gewichtskraft, ob er ruht, rollt oder fliegt.',
    short: 'Kräfte heben sich in Ruhe auf, sie fehlen nicht.',
  },
  'phys-mis-bewegung-braucht-kraft': {
    detailed: 'Nach dem 1. Axiom (Trägheitsprinzip) behält ein Körper ohne resultierende Kraft seine Geschwindigkeit, nach Betrag und Richtung. Dass Dinge im Alltag stehen bleiben, liegt an Reibung und Luftwiderstand: Das sind Kräfte, die bremsen.',
    short: 'Ohne Kraft ändert sich die Bewegung nicht.',
  },
  'phys-mis-gleichgewicht-paar': {
    detailed: 'Kraft und Gegenkraft nach dem 3. Axiom gehören zur selben Wechselwirkung zweier Körper und wirken auf **verschiedene** Körper. Zwei Kräfte auf denselben Körper, die sich aufheben, sind Gleichgewicht (1. Axiom), kein Paar nach dem 3. Axiom.',
    short: 'Gleichgewicht: ein Körper. actio und reactio: zwei Körper.',
  },
  'phys-mis-gegenkraft-groesser': {
    detailed: T`Nach dem 3. Axiom gilt immer $\vec F_{1 \to 2} = -\vec F_{2 \to 1}$: Beide Körper üben gleich große Kräfte aufeinander aus, egal wie schwer oder schnell sie sind. Unterschiedlich ist nur die Wirkung: Der leichtere Körper wird stärker beschleunigt, $a = F/m$.`,
    short: 'Kraft und Gegenkraft sind immer gleich groß.',
  },
  'phys-mis-paar-hebt-auf': {
    detailed: 'Kraft und Gegenkraft wirken auf verschiedene Körper, darum können sie sich nie aufheben. Ob sich ein Körper bewegt, entscheiden alle Kräfte auf **diesen einen** Körper.',
    short: 'Sie wirken auf verschiedene Körper und heben sich nie auf.',
  },
  'phys-mis-paar-nur-ruhe': {
    detailed: 'Das 3. Axiom gilt immer: in Ruhe, in Bewegung und beim Beschleunigen. Es hängt weder an der Geschwindigkeit noch an der Masse der Körper.',
    short: 'actio gleich reactio gilt immer.',
  },
  'phys-mis-traegheitskraft-echt': {
    detailed: 'Von außen betrachtet (im ruhenden Bezugssystem) gibt es keine Trägheitskraft; dort wirken nur Kräfte, die andere Körper ausüben. Eine Trägheitskraft rechnet nur, wer im beschleunigten System mitfährt (d’Alembert).',
    short: 'Trägheitskräfte gibt es nur im mitbeschleunigten System.',
  },
  'phys-mis-normal-gleich-gewicht': {
    detailed: 'Die Normalkraft ist so groß, wie die Fläche drücken muss. Nur wenn der Körper waagrecht aufliegt, sonst nichts senkrecht zur Fläche wirkt und er nicht senkrecht zur Fläche beschleunigt, ist sie so groß wie die Gewichtskraft. Auf der schiefen Ebene, im beschleunigten Aufzug oder mit einer Last obendrauf ist sie anders.',
    short: 'Die Normalkraft ist so groß wie nötig, nicht immer gleich der Gewichtskraft.',
  },
  'phys-mis-reibung-gegen-fahrt': {
    detailed: 'Reibung wirkt gegen das Rutschen der beiden Berührflächen gegeneinander, nicht gegen die Fahrtrichtung. Frage dich, wohin der Körper relativ zu seiner Unterlage ohne Reibung rutschen würde.',
    short: 'Reibung wirkt gegen das Rutschen auf der Unterlage.',
  },
  'phys-mis-kraft-proportional-v': {
    detailed: T`Nach dem 2. Axiom bestimmt die resultierende Kraft die Beschleunigung, $\sum \vec F = m\,\vec a$, nicht die Geschwindigkeit. Eine Kraft ändert die Geschwindigkeit; wie schnell ein Körper schon ist, spielt dafür keine Rolle.`,
    short: 'Kraft ändert die Geschwindigkeit, sie hängt nicht an ihr.',
  },
  'phys-mis-inertialsystem-ruht': {
    detailed: 'Inertialsysteme sind die Bezugssysteme ohne Beschleunigung. Auch ein System, das sich bewegt, kann eines sein: Entscheidend ist, ob es beschleunigt.',
    short: 'Inertialsystem: unbeschleunigt.',
  },
  'phys-mis-inertial-beschleunigt': {
    detailed: 'Ein Bezugssystem, das bremst, anfährt oder sich dreht, ist beschleunigt. Darin gilt das Trägheitsprinzip nicht ohne Trägheitskräfte: Ein Ball rollt im bremsenden Zug los, ohne dass ein Körper ihn anstößt.',
    short: 'Beschleunigte Systeme sind keine Inertialsysteme.',
  },
  'phys-mis-hangabtrieb-eigene-kraft': {
    detailed: T`Die Hangabtriebskraft ist der Anteil der Gewichtskraft längs der Ebene, $F_\mathrm{H} = F_\mathrm{G} \sin\alpha$. Sie wirkt nicht zusätzlich: Wer sie neben die Gewichtskraft zeichnet, zählt dieselbe Kraft zweimal.`,
    short: 'Der Hangabtrieb ist ein Teil der Gewichtskraft.',
  },
  'phys-mis-fahrtrichtung': {
    detailed: 'Wie stark ein Boden oder eine Waage drückt, hängt an der Beschleunigung, nicht an der Richtung der Fahrt. Fahrt und Beschleunigung können in entgegengesetzte Richtungen zeigen; stelle das 2. Axiom längs der Beschleunigung auf.',
    short: 'Es zählt die Richtung der Beschleunigung.',
  },
  'phys-mis-res-einzelkraft': {
    detailed: 'Die resultierende Kraft ist die Summe aller Kräfte auf den Körper. Wer nur die bremsenden oder nur die antreibenden Kräfte ansieht, übersieht die anderen; ob sie gegen die Fahrt zeigt, verrät erst die Änderung der Geschwindigkeit.',
    short: 'Resultierende: Summe aller Kräfte.',
  },
  // Kraft und Beschleunigung (Schritt 3a-2)
  'phys-mis-kraft-masse': {
    detailed: T`Masse und Kraft sind verschiedene Größen: Die Masse (in $\mathrm{kg}$) sagt, wie träge ein Körper ist; eine Kraft (in $\mathrm{N}$) ändert seine Bewegung. Verbunden sind sie über das 2. Axiom, $1\,\mathrm{N} = 1\,\mathrm{kg{\cdot}m/s^2}$.`,
    short: 'Masse in kg, Kraft in N: verschiedene Größen.',
  },
  'phys-mis-masse-hilft': {
    detailed: T`Masse ist Trägheit: Nach $a = \frac{F_\mathrm{res}}{m}$ ändert dieselbe Kraft die Geschwindigkeit eines schweren Körpers weniger. Er wird schwerer schneller und schwerer langsamer.`,
    short: 'Mehr Masse, weniger Beschleunigung bei gleicher Kraft.',
  },
  'phys-mis-masse-egal': {
    detailed: T`Bei gleicher Kraft hängt die Beschleunigung von der Masse ab, $a = \frac{F_\mathrm{res}}{m}$. Beim freien Fall ist das anders, weil dort die Kraft selbst, die Gewichtskraft $m\,g$, mit der Masse wächst und sich die Masse herauskürzt.`,
    short: 'Nur beim Fall kürzt sich die Masse heraus.',
  },
  'phys-mis-gleichfoermig-antrieb-null': {
    detailed: 'Gleichbleibende Geschwindigkeit heißt nach dem 1. Axiom: Die resultierende Kraft ist $0$, nicht jede einzelne Kraft. Gehe alle Kräfte längs der Fahrt durch, auch die bremsenden.',
    short: 'Die resultierende Kraft ist $0$, nicht jede einzelne.',
  },
  'phys-mis-resultierende-groesste': {
    detailed: 'Die resultierende Kraft ist die Summe aller Kräfte auf den Körper, mit ihren Richtungen; längs einer Geraden also mit Vorzeichen. Eine Gegenkraft wie Reibung oder Fahrwiderstand verkleinert sie.',
    short: 'Resultierende: Summe mit Richtungen.',
  },
  'phys-mis-masse-ort': {
    detailed: 'Die Masse misst, wie viel Stoff ein Körper hat und wie träge er ist. Beides ändert sich nicht, wenn man ihn an einen anderen Ort bringt; mit dem Ort ändert sich nur die Fallbeschleunigung und damit die Gewichtskraft.',
    short: 'Die Masse ist überall gleich.',
  },
  'phys-mis-gewicht-fest': {
    detailed: T`Die Gewichtskraft ist die Kraft, mit der ein Himmelskörper einen Körper anzieht: $F_\mathrm{G} = m\,g$. Die Masse gehört zum Körper, $g$ aber zum Ort; auf dem Mond, auf einem anderen Planeten oder in großer Höhe ist es ein anderes.`,
    short: T`$g$ gehört zum Ort, nicht zum Körper.`,
  },
  'phys-mis-all-schwerelos': {
    detailed: 'Gravitation wirkt zwischen allen Körpern mit Masse, über jede Entfernung, ohne Berührung und ohne Luft; sie wird nur mit wachsendem Abstand schwächer. Wer in einer Raumstation schwebt, fällt mit ihr frei, er ist nicht ohne Gravitation.',
    short: 'Gravitation braucht weder Luft noch Berührung.',
  },
  'phys-mis-abstand-linear': {
    detailed: T`Im Gravitationsgesetz steht der Abstand als $r^2$ im Nenner. Wächst der Abstand um einen Faktor, fällt die Kraft mit dem Quadrat dieses Faktors.`,
    short: T`Die Kraft fällt mit $\frac{1}{r^2}$.`,
  },
  'phys-mis-abstand-oberflaeche': {
    detailed: 'Im Gravitationsgesetz zählt der Abstand der Mittelpunkte der beiden Körper. Für einen Körper über dem Boden ist das der Radius des Himmelskörpers plus die Höhe; die Höhe allein ist kleiner.',
    short: 'Es zählt der Abstand der Mittelpunkte.',
  },
  'phys-mis-g-masse': {
    detailed: T`Die Fallbeschleunigung hängt nur vom anziehenden Himmelskörper ab, $g = G\,\frac{M}{R^2}$, nicht vom fallenden Körper. Ein schwerer Körper erfährt zwar eine größere Gewichtskraft, hat aber im selben Verhältnis mehr Masse zu beschleunigen.`,
    short: T`$g$ hängt nicht von der Masse des fallenden Körpers ab.`,
  },
  'phys-mis-betraege-addiert': {
    detailed: 'Kräfte sind Vektoren: Nur Kräfte in dieselbe Richtung addiert man einfach. Zeigen zwei Kräfte entgegengesetzt, zieht man ihre Beträge ab; die resultierende Kraft zeigt in Richtung der größeren. Schließen zwei Kräfte einen Winkel ein, ist die resultierende Kraft die Diagonale des Kräfteparallelogramms.',
    short: 'Kräfte addieren sich mit ihrer Richtung.',
  },
  // Kräfte addieren und zerlegen (Schritt 3b-1)
  'phys-mis-res-immer-groesser': {
    detailed: 'Wie groß die resultierende Kraft ist, hängt vom Winkel zwischen den Kräften ab. In dieselbe Richtung addieren sich die Beträge, entgegengesetzt heben sie sich teilweise oder ganz auf. Bei großen Winkeln kann die Resultierende kleiner sein als jede einzelne Kraft.',
    short: 'Je größer der Winkel, desto kleiner die Resultierende.',
  },
  'phys-mis-kraefte-pythagoras': {
    detailed: T`Der Satz des Pythagoras gilt nur im rechtwinkligen Dreieck, also nur für zwei Kräfte, die senkrecht aufeinander stehen. Bei jedem anderen Winkel $\varphi$ kommt das Glied $2\,F_1 F_2 \cos\varphi$ dazu; es ist bei spitzen Winkeln positiv und bei stumpfen negativ.`,
    short: 'Pythagoras nur im rechten Winkel.',
  },
  'phys-mis-komponenten-zusaetzlich': {
    detailed: 'Komponenten **ersetzen** eine Kraft: Zusammen wirken sie genauso wie die Kraft selbst. Ebenso ersetzt die resultierende Kraft die einzelnen Kräfte. Wer beides nebeneinander ansetzt, zählt dieselbe Kraft doppelt.',
    short: 'Komponenten ersetzen die Kraft, sie kommen nicht dazu.',
  },
  'phys-mis-quer-wirkungslos': {
    detailed: 'Auch die Komponente quer zur Bewegung wirkt: Sie kann den Körper anheben, ihn fester auf die Unterlage drücken oder zur Seite ziehen. Dadurch ändern sich etwa die Normalkraft und mit ihr die Reibung.',
    short: 'Auch der Anteil quer zur Bewegung wirkt.',
  },
  'phys-mis-krafteck-reihenfolge': {
    detailed: 'Vektoren darf man in beliebiger Reihenfolge addieren. Im Krafteck führt jede Reihenfolge der Pfeile zum selben Endpunkt; der Pfeil vom Anfang zur letzten Spitze ist immer dieselbe resultierende Kraft.',
    short: 'Die Reihenfolge der Pfeile ist egal.',
  },
  'phys-mis-seile-haelfte': {
    detailed: 'Ein schräges Seil trägt nur mit seiner senkrechten Komponente. Damit zwei schräge Seile die Last halten, muss die Kraft in ihnen größer sein als die Hälfte der Gewichtskraft. Sind die Seile verschieden geneigt, tragen sie zudem verschieden viel.',
    short: 'Schräge Seile tragen nur mit ihrer senkrechten Komponente.',
  },
  'phys-mis-flach-weniger': {
    detailed: T`Ein flaches Seil hat nur eine kleine senkrechte Komponente $F_\mathrm{S} \sin\alpha$. Damit sie die Last trotzdem hält, muss die Seilkraft umso größer sein, je kleiner $\alpha$ ist. Darum lässt sich ein Seil mit einer Last nie ganz gerade spannen.`,
    short: 'Flacher heißt: größere Seilkraft.',
  },
  'phys-mis-umlenk-ohne-kraft': {
    detailed: 'An einer festen Rolle ziehen beide Seilstücke, jedes mit der vollen Seilkraft in seine Richtung. Ihre Resultierende drückt auf die Achse und muss von der Halterung aufgenommen werden; wie groß sie ist, hängt vom Winkel zwischen den beiden Seilstücken ab.',
    short: 'Beide Seilstücke ziehen an der Achse.',
  },
  'phys-mis-umlenk-richtung': {
    detailed: 'Jedes Seilstück zieht die Rolle zu sich hin, also von der Rolle weg in Richtung des Seils. Das ankommende Stück zieht darum entgegen der Laufrichtung, das abgehende in seine neue Richtung.',
    short: 'Jedes Seilstück zieht die Rolle zu sich hin.',
  },
  // Seile und Rollen (Schritt 3b-2)
  'phys-mis-rolle-spart-kraft': {
    detailed: 'Eine feste Rolle ohne Masse und Reibung ändert nur die **Richtung** des Seils; die Kraft im Seil ist auf beiden Seiten gleich groß. Kraft spart erst eine lose Rolle, an der die Last an zwei Seilstücken hängt.',
    short: 'Eine feste Rolle lenkt nur um.',
  },
  'phys-mis-seil-ungleich': {
    detailed: 'Ein Seil ohne Masse über eine Rolle ohne Reibung hat überall dieselbe Kraft. Verschieden sind nur die Gewichtskräfte der Lasten; der Unterschied beschleunigt sie.',
    short: 'Das Seil hat überall dieselbe Kraft.',
  },
  'phys-mis-seil-gewicht': {
    detailed: T`Gleich groß sind Seilkraft und Gewichtskraft nur, wenn der Körper ruht oder gleichförmig läuft. Wird er schneller, ist die Summe der Kräfte an ihm $m\,a$, nicht $0$.`,
    short: 'Beim Beschleunigen herrscht kein Gleichgewicht.',
  },
  'phys-mis-seil-summe': {
    detailed: 'Die Kraft in Richtung der Beschleunigung muss die größere sein. Wird der hängende Körper nach unten schneller, ist seine Gewichtskraft größer als die Seilkraft, nicht kleiner.',
    short: 'Die größere Kraft zeigt in Richtung der Beschleunigung.',
  },
  'phys-mis-res-gleich': {
    detailed: T`Die resultierende Kraft ist Masse mal Beschleunigung. Bei gleicher Beschleunigung braucht der schwerere Körper die größere resultierende Kraft.`,
    short: 'Resultierende Kraft ist m mal a.',
  },
  'phys-mis-rolle-a-g': {
    detailed: 'Mit $g$ fällt nur ein Körper, an dem außer der Gewichtskraft nichts zieht. Am Seil wird der hängende Körper zurückgehalten, und er muss den anderen Körper mitbeschleunigen; schneller als im freien Fall wird er nie.',
    short: 'Am Seil fällt nichts frei.',
  },
  'phys-mis-masse-kuerzt': {
    detailed: 'Beim freien Fall kürzt sich die Masse, weil die Gewichtskraft nur den fallenden Körper beschleunigt. Am Seil beschleunigt sie zusätzlich den anderen Körper, dessen Masse sich nicht wegkürzt.',
    short: 'Der andere Körper muss mitbeschleunigt werden.',
  },
  'phys-mis-tisch-masse-egal': {
    detailed: 'Auch ohne Reibung ist ein Körper träge: Um ihn schneller zu machen, braucht es eine Kraft, und ein schwerer Körper braucht mehr. Seine Masse steht darum im Nenner der Beschleunigung.',
    short: 'Auch ohne Reibung ist der Körper träge.',
  },
  'phys-mis-kette-hinten': {
    detailed: 'Jedes Seil zieht nur die Körper hinter sich. Hinten hängt am wenigsten Masse, vorn am meisten; dort ist die Kraft am größten.',
    short: 'Vorn hängt die meiste Masse am Seil.',
  },
  'phys-mis-kette-gleich': {
    detailed: 'Jedes Seil muss die Körper hinter sich beschleunigen und ihre Reibung überwinden. Hinter jedem Seil hängt weniger als hinter dem davor; darum nehmen die Kräfte nach hinten ab.',
    short: 'Je weiter hinten, desto weniger zieht das Seil.',
  },
  'phys-mis-gleich-zurueck': {
    detailed: 'Bei gleich schweren Körpern ist die Seilkraft überall so groß wie jede Gewichtskraft, in jeder Höhe. Es gibt keine Kraft, die sie zurückholt; nach dem 1. Axiom behalten sie ihre Geschwindigkeit.',
    short: 'Keine resultierende Kraft, kein Zurück.',
  },
  'phys-mis-tiefer-schwerer': {
    detailed: 'Die Gewichtskraft hängt nicht davon ab, wie tief ein Körper hängt (auf so kleinen Strecken). Gleich schwere Körper ziehen gleich stark, egal in welcher Höhe.',
    short: 'Die Höhe ändert die Gewichtskraft nicht.',
  },
  'phys-mis-reibung-seil': {
    detailed: T`Haben alle Körper dieselbe Reibungszahl, wirkt die Reibung wie ein Stück zusätzliche Last, verteilt im Verhältnis der Massen. Für die Körper hinter einem Seil gilt $F_\mathrm{S} = m_\mathrm{hinten}\,(a + \mu\,g)$, für die ganze Kette $F = m\,(a + \mu\,g)$.`,
    short: 'Die Reibung verteilt sich wie die Massen.',
  },
  // Federn (Schritt 3b-3)
  'phys-mis-feder-quadrat': {
    detailed: T`Im elastischen Bereich ist die Federkraft proportional zur Auslenkung, $F = D\,x$: Kraft und Auslenkung wachsen im selben Verhältnis. Quadratisch wächst erst die Energie in der Feder.`,
    short: 'Kraft und Auslenkung sind proportional.',
  },
  'phys-mis-laenge-proportional': {
    detailed: 'Proportional zur Kraft ist die **Längenänderung**, nicht die Länge. Eine entspannte Feder hat schon ihre Länge ohne Last; dazu kommt die Auslenkung.',
    short: 'Nur die Längenänderung wächst mit der Kraft.',
  },
  'phys-mis-steil-weich': {
    detailed: T`In der Kennlinie steht die Kraft über der Auslenkung; die Steigung ist die Federkonstante $D$. Steiler heißt: Für dieselbe Auslenkung braucht man mehr Kraft. Das ist die härtere Feder.`,
    short: 'Die Steigung ist die Federkonstante.',
  },
  'phys-mis-federkraft-gewicht': {
    detailed: 'Eine Feder zieht auch waagerecht oder im Weltraum zurück. Die Kraft entsteht im Material: Beim Verformen werden die Atome aus ihrer Lage verschoben, die Kräfte zwischen ihnen ziehen sie zurück.',
    short: 'Die Kraft kommt aus dem Material.',
  },
  'phys-mis-federkraft-form': {
    detailed: 'Die Windungen machen aus einem Draht eine weiche Feder, die sich weit auseinanderziehen lässt; der Draht selbst wird dabei vor allem verdrillt. Die Kraft selbst kommt aus dem Material: zwischen seinen Atomen. Eine Feder aus Stahl ist darum härter als eine gleich geformte aus Kupfer.',
    short: 'Das Material liefert die Kraft.',
  },
  'phys-mis-parallel-halb': {
    detailed: T`Nebeneinander dehnen sich beide Federn gleich weit, jede zieht mit $D_i\,x$. Gleich verteilt ist die Last nur bei gleich harten Federn; sonst trägt die härtere mehr.`,
    short: 'Gleich weit gedehnt, die härtere trägt mehr.',
  },
  'phys-mis-parallel-weicher': {
    detailed: 'Nebeneinander teilen sich die Federn die Last: Jede wird weniger belastet und dehnt sich weniger. Die Anordnung ist härter als jede einzelne Feder.',
    short: 'Nebeneinander wird es härter.',
  },
  'phys-mis-reihe-halb': {
    detailed: 'Die untere Feder hängt an der oberen. Die obere muss also die Last **und** die untere Feder halten: Jede Feder trägt die ganze Last, keine nur die Hälfte.',
    short: 'In Reihe trägt jede die ganze Last.',
  },
  'phys-mis-reihe-haerter': {
    detailed: 'Hintereinander trägt jede Feder die ganze Last und dehnt sich um ihr eigenes Stück; die Stücke addieren sich. Die Anordnung gibt also weiter nach als jede einzelne Feder: Sie ist weicher.',
    short: 'Hintereinander wird es weicher.',
  },
  'phys-mis-enden-doppelt': {
    detailed: 'Auch eine Feder am Haken wird an beiden Enden gezogen: unten von der Last, oben vom Haken. Ihre Spannkraft ist die Kraft an **einem** Ende; die zweite Hand ersetzt nur den Haken.',
    short: 'Die zweite Hand ersetzt nur den Haken.',
  },
  'phys-mis-enden-aufheben': {
    detailed: 'Dass sich die Kräfte aufheben, bedeutet nur: Die Feder als Ganzes wird nicht schneller. Gedehnt wird sie trotzdem, denn beide Kräfte ziehen von ihr weg, an verschiedenen Enden.',
    short: 'Aufheben heißt nicht entspannt.',
  },
  'phys-mis-enden-halb': {
    detailed: 'Die Kraft wird nicht auf die Enden verteilt: An jedem Ende zieht die ganze Kraft. Die Feder ist damit genau so gespannt wie eine Feder am Haken, an der unten dieselbe Kraft zieht.',
    short: 'An jedem Ende die ganze Kraft.',
  },
  'phys-mis-hooke-jede-feder': {
    detailed: 'Das Hookesche Gesetz gilt nur, solange die Kennlinie eine Gerade durch den Ursprung ist. Viele Federn haben eine gekrümmte Kennlinie (progressiv oder degressiv), und jede Feder verlässt die Gerade, wenn man sie überdehnt.',
    short: 'Nur bei einer geraden Kennlinie.',
  },
  'phys-mis-hooke-nur-zug': {
    detailed: 'Eine Druckfeder folgt demselben Gesetz: Die Kraft ist proportional dazu, wie weit man sie zusammendrückt. Nur die Richtung von Kraft und Auslenkung dreht sich um.',
    short: 'Auch beim Zusammendrücken.',
  },
  'phys-mis-progressiv-weicher': {
    detailed: 'Die Steigung der Kennlinie ist die Härte. Wird die Kennlinie steiler, braucht jedes weitere Stück Auslenkung mehr Kraft: Die Feder wird härter (progressiv). Flacher werdend heißt sie degressiv.',
    short: 'Steiler werdend heißt härter werdend.',
  },
  'phys-mis-haelfte-weicher': {
    detailed: 'Die ganze Feder ist wie ihre Stücke in Reihe: Jedes trägt die ganze Kraft und dehnt sich nur um seinen Teil. Ein Stück allein dehnt sich bei derselben Kraft also weniger als die ganze Feder; es ist härter.',
    short: 'Ein Stück dehnt sich weniger: härter.',
  },
  'phys-mis-haelfte-gleich': {
    detailed: 'Die Federkonstante hängt von der Länge ab. Jedes Stück der Feder trägt dieselbe Kraft, dehnt sich aber nur um seinen Teil der ganzen Auslenkung.',
    short: 'Die Länge zählt mit.',
  },
  // Schiefe Ebene (Schritt 3c-1)
  'phys-mis-ebene-steil-normal': {
    detailed: T`Die Normalkraft ist so groß wie der Teil der Gewichtskraft senkrecht zur Ebene, $m\,g\cos\alpha$. Je steiler die Ebene, desto mehr der Gewichtskraft zeigt längs der Ebene und desto weniger drückt auf sie; an einer senkrechten Wand drückt gar nichts mehr.`,
    short: 'Steiler heißt: weniger drückt auf die Ebene.',
  },
  'phys-mis-ebene-ganze-last': {
    detailed: 'Auf der schiefen Ebene trägt die Ebene einen Teil der Last. Längs der Ebene muss man nur den Hangabtrieb halten, einen Teil der Gewichtskraft. Deshalb baut man Rampen: Man spart Kraft, muss aber einen längeren Weg gehen.',
    short: 'Die Ebene trägt einen Teil der Last.',
  },
  'phys-mis-ebene-ziehen-mehr': {
    detailed: 'Bewegung braucht keine Kraft, nur eine Änderung der Bewegung. Bei gleichbleibender Geschwindigkeit ist die Summe der Kräfte $0$, genau wie in Ruhe: Ohne Reibung zieht das Seil in beiden Fällen gerade so stark wie der Hangabtrieb.',
    short: 'Gleichförmig ist wie Ruhe: Summe der Kräfte $0$.',
  },
  'phys-mis-ebene-prozent-grad': {
    detailed: T`Prozent beschreiben ein Verhältnis: um wie viel die Straße auf $100\,\mathrm{m}$ waagerechter Strecke steigt. Daraus wird der Winkel erst über den Tangens, $\tan\alpha = \frac{p}{100\,\%}$; der Winkel ist kleiner als die Prozentzahl.`,
    short: 'Prozent sind ein Verhältnis, kein Winkel.',
  },
  'phys-mis-ebene-prozent-senkrecht': {
    detailed: T`$100\,\%$ Steigung heißt: auf jedem Meter waagerecht ein Meter höher. Höhe und waagerechte Strecke sind dann gleich, der Winkel ist $45^\circ$. Eine senkrechte Wand hätte unendlich viel Prozent Steigung.`,
    short: T`$100\,\%$ heißt gleich hoch wie weit.`,
  },
  'phys-mis-ebene-schwer-rutscht': {
    detailed: T`Der Hangabtrieb ist zwar bei einem schwereren Körper größer, aber die größte Haftreibung wächst genauso mit der Masse. Ob er rutscht, entscheidet der Vergleich $\tan\alpha$ mit $\mu_\mathrm{H}$: Die Masse kürzt sich.`,
    short: 'Die Masse kürzt sich.',
  },
  'phys-mis-ebene-leicht-rutscht': {
    detailed: T`Ein leichter Körper hat zwar weniger Haftreibung, aber auch einen kleineren Hangabtrieb, im selben Verhältnis. Beim Vergleich der beiden kürzt sich die Masse; es entscheiden nur Neigung und Haftreibungszahl.`,
    short: 'Die Masse kürzt sich.',
  },
  'phys-mis-ebene-haft-maximal': {
    detailed: T`$\mu_\mathrm{H}\,F_\mathrm{N}$ ist nur der Höchstwert der Haftreibung. Ruht der Körper, ist die Summe der Kräfte $0$; die Haftreibung ist genau so groß, wie sie sein muss, um dem Hangabtrieb das Gleichgewicht zu halten.`,
    short: T`So groß wie nötig, höchstens $\mu_\mathrm{H}\,F_\mathrm{N}$.`,
  },
  'phys-mis-ebene-glatt-masse': {
    detailed: T`An einem schwereren Körper zieht ein größerer Hangabtrieb, aber er hat auch mehr Masse, die beschleunigt werden muss. In $m\,a = m\,g\sin\alpha$ kürzt sich die Masse.`,
    short: 'Die Masse kürzt sich.',
  },
  'phys-mis-ebene-a-g': {
    detailed: 'Mit der Fallbeschleunigung beschleunigt nur ein frei fallender Körper. Auf der Ebene trägt die Ebene einen Teil der Gewichtskraft; längs der Ebene beschleunigt nur der Hangabtrieb, ein Teil von ihr.',
    short: 'Nur der Hangabtrieb beschleunigt.',
  },
  'phys-mis-ebene-reibung-hinauf': {
    detailed: 'Reibung wirkt gegen die Bewegung relativ zur Unterlage (beim Haften gegen die Bewegung, die ohne sie einsetzen würde). Gleitet der Körper hinauf, zeigt die Gleitreibung hinab.',
    short: 'Reibung wirkt gegen die Bewegung.',
  },
  'phys-mis-ebene-keine-reibung-hinauf': {
    detailed: 'Gleitreibung wirkt, sobald ein Körper über eine raue Unterlage gleitet, in welche Richtung auch immer. Sie bremst ihn beim Hinaufgleiten zusätzlich zum Hangabtrieb.',
    short: 'Wer gleitet, wird gebremst.',
  },
  'phys-mis-ebene-hoehe-flach': {
    detailed: T`Auf einer flachen Rampe bremst der Hangabtrieb schwächer, dafür ist der Weg bis zur gleichen Höhe länger. Rechnet man die Höhe aus, $h = s\sin\alpha$, kürzt sich der Winkel heraus.`,
    short: 'Der Winkel kürzt sich heraus.',
  },
  'phys-mis-ebene-hoehe-steil': {
    detailed: T`Ein kürzerer Weg heißt nicht mehr Höhe: Auf der steilen Rampe bremst der Hangabtrieb stärker. Rechnet man die Höhe aus, $h = s\sin\alpha$, kürzt sich der Winkel heraus.`,
    short: 'Der Winkel kürzt sich heraus.',
  },
  'phys-mis-ebene-normal-nur-gewicht': {
    detailed: 'Die Normalkraft ist so groß, wie der Körper insgesamt gegen die Ebene drückt. Jede weitere Kraft mit einem Teil senkrecht zur Ebene ändert sie: Drückt sie zur Ebene hin, wird die Normalkraft größer, zieht sie von ihr weg, kleiner.',
    short: 'Jede Kraft quer zur Ebene zählt mit.',
  },
  'phys-mis-ebene-kraft-entlastet': {
    detailed: 'Zerlege die waagerechte Kraft in einen Teil längs der Ebene und einen senkrecht dazu. Der senkrechte Teil zeigt bei einer haltenden Kraft zur Ebene hin, nicht von ihr weg.',
    short: 'Zerlege die waagerechte Kraft.',
  },
  // Reibung (Schritt 3c-2)
  'phys-mis-reibung-flaeche': {
    detailed: T`Die Reibung ist $\mu\,F_\mathrm{N}$; die Auflagefläche kommt darin nicht vor. Auf einer großen Fläche verteilt sich dieselbe Normalkraft nur auf mehr Stellen, jede einzelne drückt schwächer.`,
    short: 'Die Fläche steht nicht in der Formel.',
  },
  'phys-mis-reibung-druck': {
    detailed: T`Auf kleiner Fläche drückt jedes Stück stärker, aber es gibt weniger Stücke. Für die Reibung zählt die ganze Normalkraft, $F_\mathrm{R} = \mu\,F_\mathrm{N}$, und die hängt nicht von der Fläche ab.`,
    short: 'Es zählt die ganze Normalkraft.',
  },
  'phys-mis-reibung-mu-klein': {
    detailed: 'Eine Reibungszahl ist ein Messwert für ein Stoffpaar, keine Größe mit einer Obergrenze. Bei weichem Gummi auf rauem, trockenem Untergrund ist sie größer als 1: Dann kann die Reibung größer werden als die Normalkraft.',
    short: 'Reibungszahlen können größer als 1 sein.',
  },
  'phys-mis-reibung-gleit-groesser': {
    detailed: 'Um einen ruhenden Körper loszureißen, braucht man meist mehr Kraft, als um ihn weitergleiten zu lassen: Die Haftreibungszahl ist meist größer als die Gleitreibungszahl. Darum ruckt ein schwerer Schrank, sobald er losrutscht.',
    short: 'Meist ist die Haftreibung größer.',
  },
  'phys-mis-reibung-immer': {
    detailed: 'Reibung wirkt gegen eine Bewegung oder gegen eine Kraft, die eine Bewegung beginnen will. Zieht oder schiebt nichts längs der Fläche, gibt es auch keine Reibungskraft.',
    short: 'Ohne Zug längs der Fläche keine Reibung.',
  },
  'phys-mis-reibung-haft-immer-max': {
    detailed: T`$\mu_\mathrm{H}\,F_\mathrm{N}$ ist nur der Höchstwert. Die Haftreibung ist immer so groß, wie sie sein muss, damit der Körper ruht: so groß wie die Kraft, die längs der Fläche an ihm zieht.`,
    short: 'Die Haftreibung ist nur so groß wie nötig.',
  },
  'phys-mis-reibung-mu-masse': {
    detailed: T`In $F_\mathrm{R} = \mu\,F_\mathrm{N}$ steckt das Gewicht schon in der Normalkraft. Die Reibungszahl gehört zum Stoffpaar und zum Zustand der Flächen, nicht zur Masse.`,
    short: 'Die Masse steckt in der Normalkraft.',
  },
  'phys-mis-reibung-roll-rutscht': {
    detailed: 'Rollt ein Rad, ohne zu rutschen, ruht die Stelle, mit der es gerade die Straße berührt. Die Rollreibung kommt daher, dass Rad und Unterlage an dieser Stelle ein wenig zusammengedrückt werden und nicht verlustfrei zurückfedern.',
    short: 'Rollreibung kommt von der Verformung.',
  },
  'phys-mis-reibung-roll-rau': {
    detailed: 'Beim Rollen reiben keine Flächen aneinander; die Rollreibung entsteht durch Verformung an der Berührstelle. Sie ist darum viel kleiner als die Gleitreibung, oft um das Zehn- bis Hundertfache.',
    short: 'Rollreibung ist viel kleiner als Gleitreibung.',
  },
  'phys-mis-reibung-roll-groesser': {
    detailed: 'Die Rollreibung ist die kleinste der drei Reibungsarten; deshalb rollt man schwere Lasten auf Rädern. Beim Bremsen mit rollenden Rädern wirkt zwischen Reifen und Straße aber nicht die Rollreibung, sondern Haftreibung: Der Reifen ruht an der Berührstelle.',
    short: 'Rollreibung ist die kleinste.',
  },
  'phys-mis-reibung-stick-uneben': {
    detailed: 'Stick-Slip („Haften und Rutschen“) entsteht, weil die Haftreibung größer ist als die Gleitreibung: Die Stelle haftet, rutscht los, wird langsamer und haftet wieder. Das gibt es auch bei glatten Flächen; Schmieren hilft, weil es den Unterschied verkleinert.',
    short: 'Es liegt am Unterschied von Haft- und Gleitreibung.',
  },
  'phys-mis-reibung-tempo': {
    detailed: T`Die trockene Gleitreibung $\mu_\mathrm{G}\,F_\mathrm{N}$ hängt in guter Näherung nicht von der Geschwindigkeit ab. Mit dem Tempo wächst nur die Reibung in Flüssigkeiten und Gasen.`,
    short: 'Trockene Gleitreibung hängt nicht vom Tempo ab.',
  },
  'phys-mis-reibung-stick-unterschied': {
    detailed: 'Stick-Slip kommt vom Sprung der Reibung beim Losreißen: Je stärker sie von der Haft- auf die Gleitreibung fällt, desto heftiger schnellt der Körper vor. Gegen Stick-Slip wählt man darum Stoffpaare mit kleinem Unterschied.',
    short: 'Ein großer Sprung macht es schlimmer.',
  },
  'phys-mis-reibung-stribeck-sinkt': {
    detailed: 'Trägt der Schmierfilm die Flächen ganz, reibt nur noch der Schmierstoff. Die Reibung in einer zähen Flüssigkeit wächst mit der Geschwindigkeit: Nach dem kleinsten Wert steigt die Stribeck-Kurve wieder an.',
    short: 'Die Reibung im Schmierstoff wächst mit dem Tempo.',
  },
  'phys-mis-reibung-trocken-regel': {
    detailed: 'Dass die Reibung nicht vom Tempo abhängt, gilt nur für trockene Flächen. Im geschmierten Lager baut sich mit dem Tempo ein Schmierfilm auf und verändert die Reibung stark; das zeigt die Stribeck-Kurve.',
    short: 'Die Regel gilt nur trocken.',
  },
  'phys-mis-reibung-misch-getrennt': {
    detailed: 'Mischreibung heißt: Teils trägt schon der Schmierfilm, teils berühren sich die Flächen noch an einzelnen Stellen. Ganz getrennt sind sie erst bei Flüssigkeitsreibung.',
    short: 'Bei Mischreibung berühren sie sich noch.',
  },
  'phys-mis-reibung-bremsweg-laenger': {
    detailed: T`Ein schwerer Wagen ist träger, aber die Reibung, die ihn bremst, wächst im selben Maß mit: $\mu\,m\,g$. Die Verzögerung $a = \mu\,g$ hängt darum nicht von der Masse ab.`,
    short: 'Die Masse kürzt sich.',
  },
  'phys-mis-reibung-bremsweg-kuerzer': {
    detailed: T`Ein schwerer Wagen drückt stärker auf die Straße, und die Reibung wird größer; sie muss aber auch die größere Masse abbremsen. Die Verzögerung $a = \mu\,g$ hängt nicht von der Masse ab.`,
    short: 'Die Masse kürzt sich.',
  },
  'phys-mis-reibung-blockieren': {
    detailed: 'Blockierte Räder rutschen über die Straße; dann wirkt Gleitreibung. Rollende Räder haften an der Berührstelle, und die Haftreibung kann größer sein. Dazu lässt sich ein Auto mit blockierten Rädern nicht lenken.',
    short: 'Rutschende Reifen haben nur Gleitreibung.',
  },
  'phys-mis-reibung-ziehen-schieben': {
    detailed: T`Zerlege die Kraft: Ihr Teil $F\sin\beta$ quer zum Boden zeigt beim Ziehen nach oben und beim Schieben von oben nach unten. Er ändert die Normalkraft einmal nach unten, einmal nach oben, und mit ihr die Reibung.`,
    short: T`Der Teil $F\sin\beta$ zeigt verschieden.`,
  },
  // Aufzug und Trägheitskräfte (Schritt 3d-1)
  'phys-mis-aufzug-gleichfoermig': {
    detailed: 'Die Waage reagiert auf die Beschleunigung, nicht auf die Geschwindigkeit. Bei gleichbleibender Geschwindigkeit heben sich Normalkraft und Gewichtskraft auf (1. Axiom), egal wie schnell und wohin der Aufzug fährt.',
    short: 'Es zählt die Beschleunigung, nicht die Geschwindigkeit.',
  },
  'phys-mis-aufzug-masse': {
    detailed: 'Die Masse eines Körpers ändert sich durch eine Fahrt nicht. Eine Personenwaage misst die Kraft, mit der sie gedrückt wird, und rechnet sie mit $g$ in Kilogramm um; ändert sich die Kraft, ändert sich die Anzeige.',
    short: 'Die Waage misst eine Kraft, nicht die Masse.',
  },
  'phys-mis-aufzug-gewicht': {
    detailed: 'Die Gewichtskraft $m\\,g$ hängt nur von der Masse und vom Ort ab, nicht von der Fahrt. Was sich ändert, ist die Normalkraft, mit der der Boden drückt.',
    short: 'Die Gewichtskraft bleibt, die Normalkraft ändert sich.',
  },
  'phys-mis-aufzug-schwerelos-g': {
    detailed: 'Die Erde zieht auch im freien Fall mit $m\\,g$; genau diese Kraft lässt Person und Kabine fallen. Schwerelos heißt nur: Nichts trägt die Person, die Normalkraft fehlt.',
    short: 'Die Gewichtskraft wirkt weiter, nur trägt nichts.',
  },
  'phys-mis-aufzug-frei-doppelt': {
    detailed: 'Fällt die Kabine, fällt die Person mit. Der Boden muss sie dabei weniger tragen als in Ruhe, nicht mehr; zeigt die Beschleunigung nach unten, wird die Normalkraft kleiner.',
    short: 'Beschleunigung nach unten entlastet den Boden.',
  },
  'phys-mis-traegheit-richtung': {
    detailed: T`Die Trägheitskraft ist $-m\,\vec a$: Sie zeigt entgegen der Beschleunigung. Man wird beim Anfahren nach hinten in den Sitz gedrückt, beim Bremsen nach vorn in den Gurt.`,
    short: 'Die Trägheitskraft zeigt gegen die Beschleunigung.',
  },
  'phys-mis-traegheit-gegenkraft': {
    detailed: 'Eine Gegenkraft nach dem 3. Axiom übt ein Körper auf einen anderen aus. Die Trägheitskraft übt niemand aus; man führt sie nur im beschleunigten System ein, damit sich dort die Kräfte aufheben.',
    short: 'Die Trägheitskraft übt kein Körper aus.',
  },
  'phys-mis-lot-vorn': {
    detailed: 'Im Fahrzeug betrachtet wirkt auf das Lot die Trägheitskraft entgegen der Beschleunigung; in ihre Richtung schlägt es aus. Von außen gesehen bleibt es beim Anfahren erst zurück, bis der Faden es mitzieht.',
    short: 'Ein Lot schlägt gegen die Beschleunigung aus.',
  },
  'phys-mis-lot-senkrecht': {
    detailed: 'Senkrecht hängt ein Lot nur in Ruhe oder bei gleichbleibender Geschwindigkeit. Wird das Fahrzeug beschleunigt, muss der Faden das Lot mitbeschleunigen; dafür muss er schräg ziehen.',
    short: 'Beschleunigt, zieht der Faden schräg.',
  },
  'phys-mis-lot-masse': {
    detailed: T`Gewichtskraft $m\,g$ und Trägheitskraft $m\,a$ wachsen beide mit der Masse; der Winkel hängt nur von ihrem Verhältnis ab, die Masse kürzt sich.`,
    short: 'Die Masse kürzt sich.',
  },
  'phys-mis-ladung-masse': {
    detailed: T`Die Trägheitskraft $m\,a$ und die größte Haftreibung $\mu_\mathrm{H}\,m\,g$ wachsen beide mit der Masse. Ob Ladung rutscht, hängt darum nur von der Beschleunigung und der Haftreibungszahl ab.`,
    short: 'Beide Kräfte wachsen mit der Masse.',
  },
  'phys-mis-gegengewicht-traegheit': {
    detailed: 'Ein Gegengewicht gleicht Gewichtskraft aus, aber keine Trägheit. Beim Anfahren müssen Kabine und Gegengewicht schneller werden; die Kraft dafür wächst mit beiden Massen und kommt vom Motor.',
    short: 'Beschleunigen muss man beide Massen.',
  },
  'phys-mis-reibung-druecken-hilft': {
    detailed: 'Wer schräg von oben schiebt, drückt den Körper zusätzlich auf den Boden. Die Normalkraft wird größer und mit ihr die Reibung; man braucht mehr Kraft, nicht weniger.',
    short: 'Von oben schieben vergrößert die Reibung.',
  },
  // Kreisbewegung (Schritt 3d-2)
  'phys-mis-kreis-unbeschleunigt': {
    detailed: 'Beschleunigung ist jede Änderung der Geschwindigkeit, auch ihrer Richtung. Auf einem Kreis dreht sich die Richtung ständig, auch bei gleichem Tempo; ohne Kraft ginge es geradeaus weiter.',
    short: 'Auch eine Richtungsänderung ist eine Beschleunigung.',
  },
  'phys-mis-kreis-fliegt-aussen': {
    detailed: 'Ohne Kraft bewegt sich ein Körper nach dem 1. Axiom geradeaus weiter, in die Richtung, die seine Geschwindigkeit gerade hat. Die zeigt auf dem Kreis immer längs der Bahn, nicht von der Mitte weg.',
    short: 'Ohne Kraft geht es geradeaus in Richtung der Geschwindigkeit.',
  },
  'phys-mis-kreis-schwung': {
    detailed: 'Schwung, also Trägheit, hält einen Körper nur auf einer geraden Bahn. Jede Kurve braucht eine Kraft, die ihn ständig zur Seite lenkt; fällt sie weg, ist die Kurve sofort zu Ende.',
    short: 'Trägheit hält geradeaus, nicht auf dem Kreis.',
  },
  'phys-mis-kreis-zentrifugal-echt': {
    detailed: 'Von außen betrachtet gibt es nur Kräfte, die andere Körper ausüben. Kein Körper zieht das Auto nach außen; es würde nur ohne Kraft zur Mitte geradeaus weiterfahren. Die Zentrifugalkraft gibt es nur mitbewegt betrachtet, als Trägheitskraft.',
    short: 'Von außen gibt es keine Zentrifugalkraft.',
  },
  'phys-mis-kreis-zusatzkraft': {
    detailed: 'Zentripetalkraft ist ein Name für die Aufgabe, die eine Kraft erfüllt: die Summe der Kräfte zur Mitte. Sie kommt von Haftreibung, Seil, Schienen oder Wand und steht nicht noch einmal extra im Freikörperbild.',
    short: 'Die Zentripetalkraft ist keine eigene, zusätzliche Kraft.',
  },
  'phys-mis-kreis-linear': {
    detailed: 'Die nötige Kraft zur Mitte wächst mit dem Quadrat der Geschwindigkeit. Wer schneller fährt, ändert die Richtung pro Sekunde stärker und hat dabei auch mehr Geschwindigkeit, die er umlenken muss.',
    short: 'Die Geschwindigkeit geht im Quadrat ein.',
  },
  'phys-mis-kreis-gegenkraft': {
    detailed: 'Kraft und Gegenkraft nach dem 3. Axiom wirken auf zwei verschiedene Körper. Zentripetal- und Zentrifugalkraft greifen aber am selben Körper an, und die Zentrifugalkraft gibt es nur mitbewegt betrachtet, als Trägheitskraft.',
    short: 'Gegenkräfte wirken auf verschiedene Körper.',
  },
  'phys-mis-kreis-masse': {
    detailed: 'Mehr Masse braucht zwar mehr Kraft zur Mitte, drückt aber im selben Verhältnis fester auf die Straße und bekommt so mehr Haftreibung. Die Masse kürzt sich heraus; es zählen nur Reibungszahl, Radius und Geschwindigkeit.',
    short: 'Die Masse kürzt sich heraus.',
  },
  'phys-mis-kreis-scheibe-innen': {
    detailed: 'Auf einer Scheibe drehen sich alle Punkte gleich oft pro Sekunde. Außen ist der Kreis größer und der Körper schneller; bei gleicher Drehzahl wächst die nötige Kraft zur Mitte mit dem Abstand von der Achse.',
    short: 'Bei gleicher Drehzahl braucht es außen mehr Kraft.',
  },
  'phys-mis-kreis-rand-weniger': {
    detailed: 'Weniger Kraft bei größerem Radius gilt nur bei gleicher Geschwindigkeit. Auf einem Karussell ist aber die Umlaufzeit gleich: Am Rand ist man schneller, und die nötige Kraft wächst mit dem Abstand von der Achse.',
    short: 'Gleiche Umlaufzeit: außen schneller, mehr Kraft.',
  },
  'phys-mis-kreis-radius': {
    detailed: 'Die größte Geschwindigkeit hängt von der Wurzel aus dem Radius ab, weil die Geschwindigkeit in der nötigen Kraft im Quadrat steht. Doppelter Radius erlaubt darum nur etwa das 1,4-Fache an Geschwindigkeit.',
    short: 'Es zählt die Wurzel aus dem Radius.',
  },
  'phys-mis-kreis-gleich-schnell': {
    detailed: 'Gemeinsam drehen heißt: gleich viele Umdrehungen pro Sekunde, nicht gleiche Geschwindigkeit. Ein Punkt weiter außen legt in jeder Umdrehung einen längeren Weg zurück und ist darum schneller.',
    short: 'Gleiche Drehzahl, aber außen längerer Weg.',
  },
  'phys-mis-kreis-nur-radius': {
    detailed: 'Die nötige Kraft zur Mitte hängt vom Radius und von der Geschwindigkeit ab. Je schneller man durch dieselbe Kurve fährt, desto schneller muss die Richtung der Geschwindigkeit gedreht werden.',
    short: 'Auch das Tempo zählt, nicht nur die Kurve.',
  },
}
