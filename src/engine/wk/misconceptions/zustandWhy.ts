import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler im Thema „Zustandsdiagramme lesen“ (Ids wie in zustand.ts). Der Text nennt den
// Fehler und die Regel, verrät aber nie wörtlich die Antwort einer Frage, in der der Denkfehler vorkommt; wo das nicht geht,
// steht an der Antwort ein eigener Text (why in bank/zustand.ts).

const T = String.raw

export const ZUSTAND_WHY: Readonly<Record<string, Explanation>> = {
  'wk-mis-zd-schnell': {
    detailed: 'Hier wird übergangen, wie schnell abgekühlt wird. Ein Zustandsdiagramm beschreibt nicht jedes Gefüge einer Legierung, sondern den Zustand, den sie unter bestimmten Bedingungen erreicht; die Atome brauchen Zeit, um sich umzuordnen.',
    short: 'Wie schnell abgekühlt wird, spielt eine Rolle.',
  },
  'wk-mis-zd-gueltigkeit': {
    detailed: 'Zustandsdiagramme gelten nur unter festen Bedingungen: bei Normaldruck, im Gleichgewicht, ohne Verunreinigungen und ohne äußere Einflüsse wie Spannungen oder Magnetfelder. Ändert sich eine davon, können sich Linien und Felder verschieben.',
    short: 'Gilt nur bei Normaldruck, im Gleichgewicht und ohne Verunreinigungen.',
  },
  'wk-mis-zd-phase-korn': {
    detailed: 'Viele Körner mit demselben Aufbau, etwa lauter α-Mischkristalle, zählen zusammen nur einmal, auch wenn ihre Gitter verschieden ausgerichtet sind. Die Zahl der Körner sagt nichts über die Zahl der Phasen.',
    short: 'Gleich aufgebaute Körner zählen zusammen nur einmal.',
  },
  'wk-mis-zd-eutektikum-phase': {
    detailed: 'Das Eutektikum ist ein Gefüge: ein feines Gemenge aus zwei festen Phasen, die gleichzeitig aus der Schmelze entstehen. Es ist selbst keine Phase, sondern besteht aus zweien.',
    short: 'Das Eutektikum ist ein Gefüge aus zwei Phasen, keine Phase.',
  },
  'wk-mis-zd-phase-element': {
    detailed: 'Phasen zählt man nicht nach Elementen: In einem Mischkristall stecken zwei Elemente in einem gemeinsamen Gitter, und doch ist er nur eine Phase. Auch eine Schmelze aus zwei mischbaren Metallen ist nur eine.',
    short: 'Ein Mischkristall aus zwei Elementen ist nur eine Phase.',
  },
  'wk-mis-zd-phase-abschnitt': {
    detailed: 'Im Alltag meint „Phase“ oft einen Zeitabschnitt. In der Werkstoffkunde meint das Wort etwas, das man im Gefüge findet, keine Zeitspanne.',
    short: 'Phase meint hier keinen Zeitabschnitt.',
  },
  'wk-mis-zd-phasenregel-2': {
    detailed: T`Die Phasenregel $F = K - P + 2$ gilt, wenn sich Temperatur **und** Druck ändern dürfen. Zustandsdiagramme von Legierungen gelten bei konstantem Druck; dann fällt der Druck als Freiheitsgrad weg: $F = K - P + 1$.`,
    short: T`Bei konstantem Druck: $F = K - P + 1$.`,
  },
  'wk-mis-zd-phasenregel-linie': {
    detailed: T`Keinen Freiheitsgrad gibt es nur, wo drei Phasen zugleich vorliegen, im Zweistoffsystem also auf einer eutektischen oder peritektischen Waagrechten: $F = 2 - 3 + 1 = 0$. Zähle die Phasen im Feld und setze sie in die Phasenregel ein.`,
    short: T`$F = 0$ nur bei drei Phasen, also auf einer Waagrechten.`,
  },
  'wk-mis-zd-kurzname': {
    detailed: 'Im Kurznamen steht vorn das Grundmetall, dahinter das zweite Element mit seinem Anteil in Gewichtsprozent: Die Zahl gehört zum Element direkt davor. Das Grundmetall ist der Rest bis 100 %.',
    short: 'Die Zahl gehört zum Element direkt davor und ist ein Gewichtsanteil.',
  },
  'wk-mis-zd-form-typ': {
    detailed: 'Die Form eines Zustandsdiagramms folgt aus der Mischbarkeit der beiden Stoffe im flüssigen und im festen Zustand. Eine Waagrechte zeigt drei Phasen bei einer festen Temperatur, also eine Lücke in der Löslichkeit im Festen.',
    short: 'Die Form folgt aus der Mischbarkeit; eine Waagrechte zeigt eine Löslichkeitslücke.',
  },
  'wk-mis-zd-unmischbar-linse': {
    detailed: 'Eine Linse entsteht nur, wenn sich zwei Stoffe flüssig und fest vollständig lösen. Unmischbare Stoffe wie Eisen und Blei mischen sich auch beim Abkühlen nicht.',
    short: 'Eine Linse braucht vollständige Mischbarkeit.',
  },
  'wk-mis-zd-gemeinsame-schmelze': {
    detailed: 'Stoffe, die auch flüssig unmischbar sind, bilden keine gemeinsame Schmelze: Sie verhalten sich wie Öl und Wasser, die sich auch beim Rühren wieder trennen.',
    short: 'Unmischbare Stoffe bilden keine gemeinsame Schmelze.',
  },
  'wk-mis-zd-gitter-verschieden': {
    detailed: 'Wie weit sich zwei Metalle im Festen lösen, hängt stark von ihren Gittern ab: Jedes Fremdatom muss im Gitter des anderen Metalls einen Platz finden, und das Gitter muss dabei erhalten bleiben.',
    short: 'Die Löslichkeit im Festen hängt von den Gittern ab.',
  },
  'wk-mis-zd-loeslich-schmelzpunkt': {
    detailed: 'Verschiedene Schmelztemperaturen haben fast alle Metallpaare, auch solche, die sich im Festen kaum lösen. Die Schmelztemperatur erklärt die Löslichkeit im Festen also nicht.',
    short: 'Die Schmelztemperatur erklärt die Löslichkeit nicht.',
  },
  'wk-mis-zd-metalle-immer': {
    detailed: 'Viele Metallpaare lösen sich im Festen nur begrenzt oder gar nicht, etwa Bismut und Cadmium oder Silber und Kupfer. Vollständige Löslichkeit ist also kein Merkmal aller Metalle.',
    short: 'Metalle lösen sich im Festen oft nur begrenzt.',
  },
  'wk-mis-zd-einlagerung': {
    detailed: 'In die Lücken eines Gitters passen nur sehr kleine Atome wie Kohlenstoff oder Stickstoff. Gleich große Metallatome tauschen Plätze: Sie sitzen auf den regulären Gitterplätzen des anderen Metalls (Austauschmischkristall).',
    short: 'Ähnlich große Metallatome tauschen Gitterplätze, statt in Lücken zu sitzen.',
  },
  'wk-mis-zd-randloeslichkeit': {
    detailed: 'Endet die eutektische Waagrechte vor einer Achse, gibt es dort ein Randfeld: Der Stoff dieser Seite löst bis zu einer Grenze etwas vom anderen Stoff in seinem Gitter. Wo die Waagrechte endet, liegt diese größte Löslichkeit.',
    short: 'Ende der Waagrechten vor der Achse heißt: begrenzte Löslichkeit im Festen.',
  },
  'wk-mis-zd-loeslichkeit-steigt': {
    detailed: 'Die Solvus neigt sich nach unten zur Achse hin: Ein Mischkristall kann bei der eutektischen Temperatur am meisten vom zweiten Stoff lösen, beim Abkühlen immer weniger. Was er nicht mehr lösen kann, scheidet er als zweite Phase aus.',
    short: 'Die Löslichkeit im Festen sinkt beim Abkühlen.',
  },
  'wk-mis-zd-achse': {
    detailed: 'In einem Zustandsdiagramm A-B steht senkrecht die Temperatur und waagrecht der Anteil des rechten Stoffs B in Gewichtsprozent, von 0 % (reines A, links) bis 100 % (reines B, rechts). Eine Zeit- oder Druckachse gibt es dort nicht.',
    short: 'Senkrecht Temperatur, waagrecht Anteil von B in Gew.-%.',
  },
  'wk-mis-zd-liquidus-solidus': {
    detailed: 'Die Liquidus ist die obere Linie: Darüber ist alles flüssig. Die Solidus ist die untere: Darunter ist alles fest. Zwischen beiden liegen Schmelze und Kristalle nebeneinander vor.',
    short: 'Über der Liquidus flüssig, unter der Solidus fest, dazwischen beides.',
  },
  'wk-mis-zd-solvus-solidus': {
    detailed: 'Die Solidus trennt die Felder mit Schmelze von den ganz festen Feldern. Die Solvus liegt ganz im Festen: Sie zeigt die Grenze der Löslichkeit eines Mischkristalls und trennt ein Randfeld vom Feld mit zwei Kristallarten.',
    short: 'Solvus: Grenze der Löslichkeit im Festen, keine Grenze zur Schmelze.',
  },
  'wk-mis-zd-mk-gemisch': {
    detailed: 'Die beiden Begriffe sind hier vertauscht. Überleg, was im Mischkristall gemischt ist: nicht zwei Kristallarten, sondern die Atome in einem Gitter. Wie viele Phasen hat dann jedes der beiden Gefüge?',
    short: 'Mischkristall und Kristallgemisch sind vertauscht.',
  },
  'wk-mis-zd-eutektikum-ohne-waagrechte': {
    detailed: 'Eutektikum bildet sich nur, wenn bei der eutektischen Temperatur noch Schmelze da ist, also wenn die Senkrechte der Legierung die eutektische Waagrechte trifft. Legierungen im Randfeld sind vorher schon ganz zu Mischkristallen erstarrt.',
    short: 'Eutektikum nur, wo die Senkrechte die Waagrechte trifft.',
  },
  'wk-mis-zd-ausscheidung-weich': {
    detailed: 'Feine Ausscheidungen im Gitter behindern die Bewegung der Versetzungen. Dadurch wird die Legierung fester und härter; darauf beruht die Ausscheidungshärtung.',
    short: 'Feine Ausscheidungen behindern Versetzungen und machen fester.',
  },
  'wk-mis-zd-erste-kristalle': {
    detailed: 'Im Feld mit Schmelze und Kristallen haben die beiden Phasen verschiedene Zusammensetzungen, die man an den Enden der Konode abliest; die Legierung als Ganzes liegt dazwischen. Die Kristalle sind also anders zusammengesetzt als die Legierung.',
    short: 'Die Phasen liegen an den Enden der Konode, nicht bei der Legierung.',
  },
  'wk-mis-zd-konode-enden': {
    detailed: 'An einem Ende der Konode liegt die Schmelze, am anderen die Kristalle. Welches Ende zu welcher Phase gehört, sagt die Linie, auf der es liegt: Die Liquidus begrenzt das Feld der Schmelze, die Solidus das der Kristalle.',
    short: 'Die Schmelze gehört zur Liquidus, die Kristalle zur Solidus.',
  },
  'wk-mis-zd-rein-zuerst': {
    detailed: 'Bei vollständiger Löslichkeit gibt es keine reinen Kristalle: Schon die ersten Kristalle sind Mischkristalle, in denen beide Stoffe stecken. Sie enthalten nur mehr vom höher schmelzenden Stoff als die Schmelze daneben.',
    short: 'Bei einer Linse sind schon die ersten Kristalle Mischkristalle.',
  },
  'wk-mis-zd-konode-senkrecht': {
    detailed: 'Die Konode gehört zu einer Temperatur und verläuft deshalb waagrecht durch den Punkt, bis zu den Grenzen des Felds. Eine Senkrechte zeigt dagegen, wie sich eine Legierung beim Abkühlen verhält.',
    short: 'Die Konode ist waagrecht: eine Temperatur, zwei Zusammensetzungen.',
  },
  'wk-mis-zd-keine-waerme': {
    detailed: 'Beim Erstarren wird Kristallisationswärme frei. Sie bremst das Abkühlen: Bei fester Temperatur entsteht ein Haltepunkt, über einen Temperaturbereich ein flacherer Abschnitt.',
    short: 'Erstarren gibt Wärme ab und bremst so das Abkühlen.',
  },
  'wk-mis-zd-legierung-intervall': {
    detailed: 'Viele Legierungen erstarren über einen Temperaturbereich, aber nicht alle: Trifft die Senkrechte der Legierung die Liquidus erst auf einer Waagrechten des Diagramms, etwa bei eutektischer Zusammensetzung, erstarrt die ganze Schmelze bei einer Temperatur.',
    short: 'Nicht jede Legierung erstarrt über einen Bereich.',
  },
  'wk-mis-zd-eutektisch-primaer': {
    detailed: 'Primärkristalle wachsen nur, wenn die Senkrechte der Legierung zuerst eine Liquidus schneidet. Eine Legierung genau im eutektischen Punkt trifft die Liquidus erst dort, wo sie auf die Waagrechte stößt: Es gibt keine Primärkristalle.',
    short: 'Bei eutektischer Zusammensetzung gibt es keine Primärkristalle.',
  },
  'wk-mis-zd-eutektikum-hoch': {
    detailed: 'Die eutektische Legierung hat die niedrigste Schmelztemperatur des Systems, tiefer als die beider reinen Stoffe: Die Liquidus fällt von beiden Seiten zum eutektischen Punkt hin ab.',
    short: 'Das Eutektikum hat die niedrigste Schmelztemperatur.',
  },
  'wk-mis-zd-peri-unter': {
    detailed: 'Unter beiden Schmelztemperaturen liegt die eutektische Waagrechte; dazu fällt die Liquidus von beiden Seiten zu einem tiefsten Punkt. Beim Peritektikum hat die Liquidus keinen tiefsten Punkt, die Waagrechte liegt also anders.',
    short: 'Unter beiden Schmelztemperaturen liegt die eutektische Waagrechte.',
  },
  'wk-mis-zd-eu-peri': {
    detailed: T`Eutektikum und Peritektikum sind hier vertauscht: Der Zerfall einer Schmelze bei einer Temperatur in zwei feste Phasen ($S \to \alpha + \beta$) kennzeichnet das Eutektikum, nicht das Peritektikum.`,
    short: T`$S \to \alpha + \beta$ ist das Eutektikum.`,
  },
  'wk-mis-zd-peri-fest': {
    detailed: 'Auf der peritektischen Waagrechten ist noch Schmelze da, und sie nimmt an der Umwandlung teil. Eine Umwandlung ganz ohne Schmelze liefe im festen Zustand ab und läge nicht auf dieser Waagrechten.',
    short: 'Auf der peritektischen Waagrechten ist die Schmelze beteiligt.',
  },
  'wk-mis-zd-intermetallisch-duktil': {
    detailed: 'Dass eine Phase nur aus Metallen besteht, macht sie nicht verformbar. Entscheidend ist, wie leicht sich Versetzungen in ihrem Gitter bewegen, und das hängt vom Gitter ab, nicht nur von den Elementen.',
    short: 'Aus Metallen heißt nicht verformbar: Es kommt auf das Gitter an.',
  },
  'wk-mis-zd-intermetallisch-beliebig': {
    detailed: T`Eine Zusammensetzung, die sich in einem ganzen Bereich ändern kann, ist das Kennzeichen eines Mischkristalls. Intermetallische Phasen verhalten sich eher wie eine chemische Verbindung mit eigener Formel, etwa $\ce{CuAl2}$.`,
    short: 'Beliebige Zusammensetzung kennzeichnet den Mischkristall.',
  },
  // Schritt 2b-2
  'wk-mis-zd-kennwerte': {
    detailed: 'Ein Zustandsdiagramm zeigt nur, welche Phasen bei welcher Zusammensetzung und Temperatur im Gleichgewicht vorliegen. Kennwerte wie die Zugfestigkeit stehen nicht darin; man misst sie in Versuchen wie dem Zugversuch.',
    short: 'Das Zustandsdiagramm zeigt Phasen, keine Festigkeitswerte.',
  },
  'wk-mis-zd-pb-oben': {
    detailed: 'Liegen zwei Schmelzen getrennt übereinander, schwimmt die mit der kleineren Dichte oben, wie Öl auf Wasser. Vergleiche die Dichten der beiden Metalle.',
    short: 'Oben schwimmt die Schmelze mit der kleineren Dichte.',
  },
  'wk-mis-zd-konode-einphasig': {
    detailed: 'In einem Feld mit nur einer Phase steckt die ganze Legierung in dieser einen Phase. Sie hat deshalb genau die Zusammensetzung der Legierung, und es gibt nichts weiter abzulesen.',
    short: 'Eine einzige Phase hat die Zusammensetzung der Legierung.',
  },
  'wk-mis-zd-eutektikum-bereich': {
    detailed: 'Ein Temperaturbereich entsteht nur, wenn die Senkrechte einer Legierung beim Abkühlen zwei verschiedene Linien mit Schmelze darüber trifft. Prüfe, wo die Senkrechte durch den eutektischen Punkt die Liquidus trifft und was danach noch kommt.',
    short: 'Prüfe die Senkrechte durch den eutektischen Punkt: Trifft sie zwei verschiedene Linien?',
  },
  'wk-mis-zd-untereutektisch-temperatur': {
    detailed: 'Die Vorsilben unter- und über- beziehen sich auf die eutektische Zusammensetzung, also auf die Lage der Legierung auf der waagrechten Achse, nicht auf die Temperatur.',
    short: 'Unter- und übereutektisch beschreiben die Zusammensetzung, nicht die Temperatur.',
  },
  'wk-mis-zd-unter-ueber': {
    detailed: T`Die Vorsilbe sagt, auf welcher Seite des eutektischen Punkts die Legierung auf der Achse liegt, gemessen am Anteil von B: Vergleiche $c_0$ mit $c_E$. Davon hängt ab, welche Kristalle zuerst wachsen.`,
    short: T`Vergleiche $c_0$ mit $c_E$ auf der Achse des Anteils von B.`,
  },
  'wk-mis-zd-restschmelze': {
    detailed: T`Die Primärkristalle entziehen der Schmelze vor allem den Stoff, aus dem sie bestehen. Die Restschmelze wandert deshalb entlang der Liquidus, bis sie bei der eutektischen Temperatur den eutektischen Punkt $c_E$ erreicht, und erstarrt dort als Eutektikum.`,
    short: T`Die Restschmelze wandert entlang der Liquidus auf $c_E$ zu.`,
  },
  'wk-mis-zd-primaer-mk': {
    detailed: 'Ein Mischkristall braucht Löslichkeit im Festen: Der eine Stoff muss den anderen in sein Gitter aufnehmen. Lösen sich zwei Stoffe im Festen gar nicht, wie Bismut und Cadmium, erstarren nur Kristalle der reinen Stoffe.',
    short: 'Ohne Löslichkeit im Festen gibt es keine Mischkristalle.',
  },
  'wk-mis-zd-eutektikum-nur-mk': {
    detailed: 'Ein Eutektikum ist jedes feine Gemenge aus zwei festen Phasen, die gleichzeitig aus einer Schmelze entstehen. Welche Phasen das sind, hängt vom System ab: reine Kristalle, Mischkristalle oder auch eine intermetallische Phase.',
    short: 'Ein Eutektikum kann auch eine intermetallische Phase enthalten.',
  },
  'wk-mis-zd-keine-diffusion': {
    detailed: 'Auch im festen Metall wandern Atome, wenn es warm genug ist: Sie springen von Platz zu Platz im Gitter (Diffusion). Je heißer es ist und je länger man wartet, desto weiter kommen sie.',
    short: 'Auch im Festen wandern Atome, wenn es warm genug ist.',
  },
  'wk-mis-zd-atomprozent': {
    detailed: 'Atomprozent zählen Atome, Gewichtsprozent ihre Masse. Sind die Atome verschieden schwer, unterscheiden sich die beiden Anteile: Der Stoff mit den schwereren Atomen hat an der Masse einen größeren Anteil als an der Zahl der Atome.',
    short: 'Verschieden schwere Atome: Anteil an der Masse ungleich Anteil an den Atomen.',
  },
}
