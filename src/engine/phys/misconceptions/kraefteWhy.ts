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
  'phys-mis-betraege-addiert': {
    detailed: 'Kräfte sind Vektoren: Nur Kräfte in dieselbe Richtung addiert man einfach. Zeigen zwei Kräfte entgegengesetzt, zieht man ihre Beträge ab; die resultierende Kraft zeigt in Richtung der größeren.',
    short: 'Gegenrichtung: Beträge abziehen.',
  },
  // Gewicht und Gravitation (Schritt 3a-3)
  'phys-mis-masse-ort': {
    detailed: 'Die Masse sagt, wie viel Stoff ein Körper hat und wie träge er ist. Das hängt nicht davon ab, wo er ist. Mit dem Ort ändert sich nur die Gewichtskraft, weil ein anderer Himmelskörper anders stark zieht.',
    short: 'Die Masse ist überall dieselbe.',
  },
  'phys-mis-weltraum-schwerelos': {
    detailed: T`Die Gravitation reicht unendlich weit; sie wird mit dem Abstand vom Mittelpunkt nur schwächer, mit $\frac{1}{r^2}$. Wer in einer Raumstation schwebt, fällt mitsamt der Station ständig um die Erde herum: Alles fällt gleich schnell, darum drückt nichts auf den Boden.`,
    short: 'Die Gewichtskraft wirkt, alles fällt gemeinsam.',
  },
  'phys-mis-abstand-linear': {
    detailed: T`Die Gravitationskraft fällt mit dem Quadrat des Abstands der Mittelpunkte, $F \sim \frac{1}{r^2}$. Ändert sich der Abstand um einen Faktor, ändert sich die Kraft um das Quadrat dieses Faktors, umgekehrt.`,
    short: T`$F \sim \frac{1}{r^2}$, nicht $\frac{1}{r}$.`,
  },
  'phys-mis-r-oberflaeche': {
    detailed: 'Kugeln ziehen so, als säße ihre ganze Masse im Mittelpunkt. Darum steht im Gravitationsgesetz der Abstand der Mittelpunkte: bei einem Satelliten Radius plus Höhe, bei zwei Kugeln die Lücke plus beide Radien.',
    short: 'Abstand der Mittelpunkte.',
  },
  'phys-mis-federwaage-masse': {
    detailed: 'Eine Federwaage misst eine Kraft: Die Gewichtskraft dehnt die Feder. Auf der Erde ist ihre Skala in Kilogramm geeicht, auf einem anderen Himmelskörper zeigt sie darum nicht die Masse. Eine Balkenwaage vergleicht dagegen zwei Gewichtskräfte am selben Ort, da kürzt sich $g$ heraus.',
    short: 'Eine Federwaage misst die Gewichtskraft.',
  },
  'phys-mis-g-nur-masse': {
    detailed: T`An der Oberfläche ist $g = G\,\frac{M}{R^2}$: Es kommt auf die Masse **und** auf den Radius an. Bei gleicher Masse ist man auf einem kleineren Himmelskörper näher am Mittelpunkt, und dort zieht er stärker.`,
    short: T`$g = G\,\frac{M}{R^2}$: auch der Radius zählt.`,
  },
  'phys-mis-abstand-egal': {
    detailed: T`Im Gravitationsgesetz $F = G\,\frac{m_1\,m_2}{r^2}$ steht neben den Massen auch der Abstand $r$ der Mittelpunkte, im Nenner und im Quadrat. Weiter auseinander heißt schwächer.`,
    short: 'Auch der Abstand zählt.',
  },
  'phys-mis-abstand-verkehrt': {
    detailed: T`Gravitation ist keine Feder: Ein Gummiband zieht stärker, je weiter man es dehnt, die Gravitation wird mit dem Abstand schwächer. Der Abstand steht im Nenner, $F \sim \frac{1}{r^2}$.`,
    short: 'Weiter weg heißt schwächer.',
  },
  'phys-mis-klein-zieht-schwaecher': {
    detailed: T`An der Oberfläche ist $g = G\,\frac{M}{R^2}$. Bei gleicher Masse ist die Masse eines kleineren Himmelskörpers dichter gepackt, und man steht näher an seinem Mittelpunkt: Der Radius steht im Nenner.`,
    short: T`Bei gleicher Masse: kleiner $R$, größeres $g$.`,
  },
  // Kräfte addieren und zerlegen (Schritt 3b-1)
  'phys-mis-res-ueber-summe': {
    detailed: T`Die resultierende Kraft ist am größten, wenn beide Kräfte in dieselbe Richtung zeigen; dann ist sie $F_1 + F_2$. Jeder Winkel dazwischen macht sie kleiner, bis $|F_1 - F_2|$ bei entgegengesetzten Kräften.`,
    short: T`Höchstens $F_1 + F_2$.`,
  },
  'phys-mis-falsche-diagonale': {
    detailed: 'Die resultierende Kraft greift am selben Punkt an wie die beiden Kräfte: Sie ist die Diagonale, die vom gemeinsamen Angriffspunkt ausgeht. Die andere Diagonale verbindet die beiden Spitzen; sie gehört zur Differenz der Kräfte.',
    short: 'Die Diagonale vom Angriffspunkt aus.',
  },
  'phys-mis-komponenten-zusaetzlich': {
    detailed: 'Die Komponenten sind die Kraft selbst, nur in zwei Teile zerlegt. Man rechnet entweder mit der schrägen Kraft oder mit ihren beiden Komponenten, nie mit allen dreien zugleich; sonst zählt man dieselbe Kraft doppelt.',
    short: 'Die Komponenten ersetzen die Kraft.',
  },
  'phys-mis-komponente-unwirklich': {
    detailed: 'Beide Komponenten wirken wirklich: Beim Schlitten zieht die waagerechte nach vorn, die senkrechte hebt ihn ein wenig an, sodass er weniger stark auf den Schnee drückt (die Normalkraft wird kleiner).',
    short: 'Auch die senkrechte Komponente wirkt.',
  },
  'phys-mis-steiler-zieht-mehr': {
    detailed: T`Die waagerechte Komponente ist $F\cos\alpha$: Je steiler die Schnur, desto größer $\alpha$ und desto kleiner der Kosinus. Bei gleicher Kraft zieht eine flache Schnur am stärksten vorwärts; eine steile hebt mehr an.`,
    short: T`Vorwärts: $F\cos\alpha$, wird mit $\alpha$ kleiner.`,
  },
  'phys-mis-pythagoras-jeder-winkel': {
    detailed: T`Der Pythagoras gilt nur im rechten Winkel. Bei einem anderen Winkel $\varphi$ zwischen den Kräften kommt $2\,F_1\,F_2\cos\varphi$ dazu: Bei spitzem Winkel ist die resultierende Kraft größer, bei stumpfem kleiner.`,
    short: 'Nur im rechten Winkel.',
  },
  'phys-mis-winkel-krafteck': {
    detailed: 'Je weiter zwei Kräfte auseinanderzeigen, desto mehr ziehen sie gegeneinander: Die resultierende Kraft wird kleiner. Der Winkel im Krafteck (gegenüber der resultierenden Kraft) ist 180° minus der Winkel zwischen den Kräften; nur für ihn gilt „größerer Winkel, längere Seite“.',
    short: 'Größerer Winkel zwischen den Kräften: kleinere resultierende Kraft.',
  },
  'phys-mis-gleichgewicht-gleich-gross': {
    detailed: 'Im Gleichgewicht ergeben die Kräfte als Pfeile addiert den Nullvektor, ihre Beträge können ganz verschieden sein. Jede Kraft ist so groß wie die resultierende der anderen und zeigt ihr entgegen.',
    short: 'Die Pfeile ergeben zusammen den Nullvektor.',
  },
  'phys-mis-straff-entlastet': {
    detailed: T`Ein straff gespanntes Seil ist flach. Ein flaches Seil trägt mit seinem kleinen senkrechten Anteil $F_\mathrm{S}\sin\alpha$ die Last; damit das reicht, muss die Seilkraft groß sein. Darum reißen straff gespannte Leinen leichter.`,
    short: 'Flacher heißt größere Seilkraft.',
  },
  'phys-mis-seilkraft-halbe-last': {
    detailed: T`Die halbe Gewichtskraft je Seil gilt nur, wenn beide senkrecht hängen. Ein schräges Seil trägt senkrecht nur $F_\mathrm{S}\sin\alpha$; die Seilkraft selbst ist $\frac{F_\mathrm{G}}{2\sin\alpha}$, also größer.`,
    short: 'Schräge Seile ziehen stärker.',
  },
  'phys-mis-flach-traegt-mehr': {
    detailed: 'Die waagerechten Anteile beider Seile sind gleich groß. Das steilere Seil hat bei gleichem waagerechtem Anteil den größeren senkrechten Anteil und trägt damit den größeren Teil der Last; seine Kraft ist größer.',
    short: 'Das steilere Seil trägt mehr.',
  },
  'phys-mis-seile-gleich': {
    detailed: 'Gleich groß sind im Gleichgewicht die waagerechten Anteile der beiden Seilkräfte, nicht die Kräfte selbst. Nur bei gleichen Winkeln ziehen beide Seile gleich stark.',
    short: 'Nur die waagerechten Anteile sind gleich.',
  },
  'phys-mis-seil-waagerecht': {
    detailed: T`Ein ganz waagerechtes Seil hat keinen senkrechten Anteil, der die Last tragen könnte. Aus $2\,F_\mathrm{S}\sin\alpha = F_\mathrm{G}$ folgt: Für $\alpha \to 0$ wächst die Seilkraft über alle Grenzen. Ein Seil mit Last hängt immer etwas durch.`,
    short: 'Ohne Durchhang trägt das Seil nichts.',
  },
  'phys-mis-rechner-quadrant': {
    detailed: T`$\arctan$ liefert nur Winkel zwischen $-90^\circ$ und $90^\circ$. Für $\frac{F_y}{F_x}$ ist es gleich, ob beide Komponenten positiv oder beide negativ sind; die Richtungen unterscheiden sich aber um $180^\circ$. Den Quadranten liest man an den Vorzeichen von $F_x$ und $F_y$ ab.`,
    short: 'Den Quadranten an den Vorzeichen ablesen.',
  },
}
