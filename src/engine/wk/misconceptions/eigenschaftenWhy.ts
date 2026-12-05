import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler im Thema „Eigenschaften und Kennwerte“ (Ids wie in eigenschaften.ts). Der Text nennt
// den Fehler und die Regel, verrät aber nie wörtlich die Antwort einer Frage, in der der Denkfehler vorkommt; wo das nicht geht,
// steht an der Antwort ein eigener Text (why in bank/eigenschaften*.ts).

const T = String.raw

export const EIGENSCHAFTEN_WHY: Readonly<Record<string, Explanation>> = {
  'wk-mis-ek-gruppe-verwechselt': {
    detailed: 'Jede der vier Gruppen hat ihre eigene Leitfrage: Eignet sich der Werkstoff für ein Fertigungsverfahren? Wie verhält er sich unter dem Einfluss der Umgebung? Wie verhält er sich unter äußerer Last? Welche messbare Stoffgröße hat er? Prüfe, welche dieser Fragen die Eigenschaft beantwortet.',
    short: 'Prüfe die Leitfrage der Gruppe.',
  },
  'wk-mis-ek-umformen-mechanisch': {
    detailed: 'Dass beim Umformen Kräfte wirken, macht die Umformbarkeit noch nicht zu einer Eigenschaft unter Last im Einsatz. Sie sagt, ob sich der Werkstoff für ein bestimmtes Fertigungsverfahren eignet, genau wie Gießen, Zerspanen und Schweißen.',
    short: 'Umformen ist ein Fertigungsverfahren.',
  },
  'wk-mis-ek-chemisch-physikalisch': {
    detailed: 'Rosten und Verzundern sind chemische Reaktionen mit der Umgebung, etwa mit Wasser oder Sauerstoff. Physikalische Eigenschaften sind dagegen messbare Stoffgrößen wie Dichte, Wärmeausdehnung oder Leitfähigkeit, die sich ohne Reaktion zeigen.',
    short: 'Beständigkeit betrifft Reaktionen mit der Umgebung.',
  },
  'wk-mis-ek-physikalisch-mechanisch': {
    detailed: 'Mechanisch-technologische Eigenschaften beschreiben, wie ein Werkstoff unter äußerer Last reagiert. Dichte und Wärmeausdehnung sind dagegen Stoffgrößen, die man ganz ohne Last messen kann.',
    short: 'Dichte und Ausdehnung brauchen keine Last.',
  },
  'wk-mis-ek-umformen-schmelzen': {
    detailed: 'Beim Umformen bleibt der Werkstoff fest: Er wird plastisch in eine neue Form gebracht, etwa durch Walzen oder Tiefziehen. Mit einer Schmelze arbeitet das Gießen; beim Schweißen schmilzt der Werkstoff nur örtlich an der Naht.',
    short: 'Umformen geschieht im festen Zustand.',
  },
  'wk-mis-ek-verfahren-verwechselt': {
    detailed: 'Beim Zerspanen, etwa Bohren, Drehen oder Fräsen, trennt ein Werkzeug Späne ab. Wird der Werkstoff ohne Späne plastisch in eine neue Form gebracht, heißt das Umformen.',
    short: 'Zerspanen trennt Späne ab.',
  },
  'wk-mis-ek-eine-eigenschaft': {
    detailed: 'Ein Bauteil muss viele Anforderungen zugleich erfüllen: Es muss sich fertigen lassen, der Umgebung standhalten, die Last tragen und oft auch leicht sein oder Wärme leiten. Erst alle Eigenschaften zusammen entscheiden, ob ein Werkstoff passt.',
    short: 'Erst alle Eigenschaften zusammen entscheiden.',
  },
  'wk-mis-ek-begriffe-mechanisch': {
    detailed: 'Die vier Begriffe meinen Verschiedenes: Festigkeit ist die höchste Spannung vor dem Versagen, Härte der Widerstand gegen das Eindringen eines härteren Körpers, Elastizität die Fähigkeit, nach dem Entlasten die alte Form wieder anzunehmen, und Zähigkeit die Energie, die bis zum Bruch durch bleibende Verformung aufgenommen wird.',
    short: 'Festigkeit, Härte, Elastizität und Zähigkeit sind verschiedene Eigenschaften.',
  },
  'wk-mis-ek-haerte-festigkeit': {
    detailed: 'Härte sagt, wie gut ein Werkstoff dem Eindringen eines härteren Körpers widersteht; das zählt etwa beim Verschleiß. Festigkeit ist die höchste Spannung, die er vor dem Versagen erträgt. Beides hängt oft zusammen, ist aber nicht dasselbe.',
    short: 'Härte ist Widerstand gegen Eindringen, Festigkeit eine Spannung.',
  },
  'wk-mis-ek-zaehigkeit-haerte': {
    detailed: 'Zähigkeit ist die Energie, die ein Werkstoff vor dem Bruch durch bleibende Verformung aufnimmt. Härte ist der Widerstand gegen das Eindringen. Ein sehr harter Werkstoff kann spröde sein und ohne Vorwarnung brechen.',
    short: 'Hart heißt nicht zäh.',
  },
  'wk-mis-ek-steif-zaeh': {
    detailed: 'Steif heißt: großer E-Modul, wenig elastische Verformung unter Last. Zäh heißt: viel Energieaufnahme durch bleibende Verformung vor dem Bruch. Keramik ist ein Gegenbeispiel: sehr steif, aber spröde.',
    short: 'Steif und zäh sind verschiedene Eigenschaften.',
  },
  'wk-mis-ek-festigkeit-bruch': {
    detailed: 'Ein Bauteil versagt nicht erst beim Bruch: Auch eine bleibende Verformung macht es oft unbrauchbar. Deshalb gibt es Festigkeitswerte für beide Grenzen, für den Beginn des Fließens und für die höchste Spannung vor dem Bruch.',
    short: 'Versagen ist Bruch oder bleibende Verformung.',
  },
  'wk-mis-ek-hart-oder-zaeh': {
    detailed: 'Härte und Zähigkeit lassen sich in einem Bauteil vereinen, wenn Rand und Kern verschieden sind. Ein Zahnrad bekommt zum Beispiel eine harte Randschicht und behält einen zähen Kern.',
    short: 'Rand und Kern dürfen verschieden sein.',
  },
  'wk-mis-ek-elastisch-bleibend': {
    detailed: 'Elastisch heißt umkehrbar: Nimmt man die Last weg, verschwindet die Verformung ganz. Eine Verformung, die nach dem Entlasten bleibt, heißt plastisch oder bleibend.',
    short: 'Elastische Verformung geht ganz zurück.',
  },
  'wk-mis-ek-zaeh-elastisch': {
    detailed: 'Elastisch aufgenommene Energie gibt der Werkstoff beim Entlasten wieder ab, wie eine Feder. Zähigkeit meint die Energie, die er bis zum Bruch durch bleibende Verformung schluckt.',
    short: 'Zähigkeit kommt aus bleibender Verformung.',
  },
  'wk-mis-ek-verschleiss-zaehigkeit': {
    detailed: 'Verschleiß ist Abtrag an der Oberfläche, wenn harte Teilchen oder ein Gegenstück in sie eindringen und sie abreiben. Dagegen hilft eine große Härte. Zähigkeit schützt vor einem anderen Versagen, dem Bruch bei Stößen.',
    short: 'Gegen Verschleiß hilft Härte.',
  },
  'wk-mis-ek-kunststoff-schwimmt': {
    detailed: 'Ob etwas schwimmt, entscheidet allein die Dichte im Vergleich zu Wasser. Kunststoffe liegen ungefähr bei Wasser, manche darunter, manche darüber. Vergleiche die Dichte des einzelnen Kunststoffs mit der von Wasser.',
    short: 'Nicht jeder Kunststoff ist leichter als Wasser.',
  },
  'wk-mis-ek-leichtmetall-schwimmt': {
    detailed: T`Leicht heißt hier nur: leichter als die Grenze von $5\,\mathrm{g/cm^3}$ zwischen Leicht- und Schwermetallen. Wasser hat knapp $1\,\mathrm{g/cm^3}$; auch die leichtesten üblichen Metalle liegen deutlich darüber.`,
    short: 'Auch Leichtmetalle sind schwerer als Wasser.',
  },
  'wk-mis-ek-titan-schwer': {
    detailed: T`Die Einteilung in Leicht- und Schwermetalle richtet sich nur nach der Dichte, mit der Grenze bei $5\,\mathrm{g/cm^3}$. Wie fest ein Metall ist, spielt dafür keine Rolle. Vergleiche die Dichte von Titan mit der Grenze.`,
    short: 'Die Einteilung richtet sich nur nach der Dichte.',
  },
  'wk-mis-ek-masse-kehrwert': {
    detailed: 'Masse ist Dichte mal Volumen. Bei gleichem Volumen wächst die Masse also im selben Verhältnis wie die Dichte: Der dichtere Werkstoff ergibt das schwerere Teil.',
    short: 'Gleiches Volumen: Massen wie die Dichten.',
  },
  'wk-mis-ek-differenz-verhaeltnis': {
    detailed: T`Die Frage „wievielmal?“ fragt nach einem Verhältnis, also nach einem Quotienten. Der Unterschied der Dichten in $\mathrm{g/cm^3}$ sagt nur, um wie viel Gramm je Kubikzentimeter der eine schwerer ist.`,
    short: 'Wievielmal heißt teilen, nicht abziehen.',
  },
  'wk-mis-ek-dichte-groesse': {
    detailed: 'Die Dichte ist Masse durch Volumen und eine Eigenschaft des Stoffs. Ein großes Stück ist schwerer, hat aber auch mehr Volumen; der Quotient bleibt gleich. Deshalb hängt auch das Schwimmen eines massiven Körpers nicht von seiner Größe ab.',
    short: 'Die Dichte hängt nicht von der Größe des Stücks ab.',
  },
  'wk-mis-ek-keramik-schwer': {
    detailed: T`Keramik ist hart und spröde, aber nicht besonders dicht: Technische Keramik liegt meist bei $3$ bis $4\,\mathrm{g/cm^3}$, Stahl bei knapp $8\,\mathrm{g/cm^3}$. Härte und Dichte sind verschiedene Eigenschaften.`,
    short: T`Technische Keramik liegt meist bei $3$ bis $4\,\mathrm{g/cm^3}$.`,
  },
  'wk-mis-ek-reihe-dichte': {
    detailed: T`An einer Stelle stimmt die Reihenfolge nicht. Vergleiche die Dichten der beiden vertauschten Werkstoffe; als Anhalt: Leichtmetalle liegen unter $5\,\mathrm{g/cm^3}$, technische Keramik bei $3$ bis $4\,\mathrm{g/cm^3}$, Kunststoffe ungefähr bei Wasser.`,
    short: 'Vergleiche die Dichten aus der Tabelle.',
  },
  'wk-mis-ek-dichte-festigkeit': {
    detailed: 'Die Dichte sagt nur, wie schwer ein Teil bei gegebenem Volumen wird. Wie fest es ist, ist eine andere Eigenschaft: Titan ist leicht und sehr fest, Blei schwer und weich.',
    short: 'Dichte und Festigkeit sind verschiedene Eigenschaften.',
  },
  'wk-mis-ek-bezug-neu': {
    detailed: 'Eine Ersparnis gibt man immer bezogen auf den Ausgangszustand an: Wie viel Prozent der alten Masse fallen weg? Bezieht man auf die neue, kleinere Masse, kommt ein viel zu großer Wert heraus, der sogar über 100 % liegen kann.',
    short: 'Ersparnis bezieht sich auf den alten Werkstoff.',
  },
  'wk-mis-ek-anteil-statt-ersparnis': {
    detailed: 'Das Verhältnis neue Masse durch alte Masse sagt, wie viel übrig bleibt. Die Ersparnis ist der Teil, der wegfällt: 100 % minus dieser Anteil.',
    short: 'Ersparnis ist 100 % minus der verbleibende Anteil.',
  },
  'wk-mis-ek-faktor-aenderung': {
    detailed: 'Ein Faktor sagt, wievielmal so groß etwas ist; eine Änderung sagt, um wie viel es größer wird. Das 1,5-Fache ist eine Zunahme um 50 %, nicht um 150 %. Ziehe vom Faktor 1 ab, bevor du in Prozent umrechnest.',
    short: 'Faktor minus 1 ergibt die Änderung.',
  },
  'wk-mis-ek-atome-wachsen': {
    detailed: 'Die Atome selbst bleiben gleich groß. Bei höherer Temperatur schwingen sie stärker um ihre Plätze und brauchen dafür mehr Abstand voneinander; deshalb wächst das ganze Teil.',
    short: 'Die Atome schwingen stärker, sie wachsen nicht.',
  },
  'wk-mis-ek-kunststoff-wenig': {
    detailed: 'Kunststoffe dehnen sich beim Erwärmen besonders stark aus, ihr Ausdehnungskoeffizient ist um ein Vielfaches größer als der von Metallen. Bei Rohren und Profilen aus Kunststoff muss man das einplanen.',
    short: 'Kunststoff dehnt sich besonders stark aus.',
  },
  'wk-mis-ek-keramik-viel': {
    detailed: 'Keramik verträgt hohe Temperaturen, aber daraus folgt keine große Ausdehnung. Ihr Ausdehnungskoeffizient ist klein, meist kleiner als der von Metallen.',
    short: 'Keramik dehnt sich wenig aus.',
  },
  'wk-mis-ek-reihe-ausdehnung': {
    detailed: 'An einer Stelle stimmt die Reihenfolge nicht. Vergleiche die Ausdehnungskoeffizienten der beiden vertauschten Werkstoffe; als Anhalt: Kunststoffe dehnen sich um ein Vielfaches stärker als Metalle, Keramik meist schwächer, Invar fast gar nicht.',
    short: 'Vergleiche die Ausdehnungskoeffizienten.',
  },
  'wk-mis-ek-dicht-dehnt': {
    detailed: 'Dichte und Wärmeausdehnung sind verschiedene Eigenschaften. Magnesium hat die kleinste Dichte und dehnt sich trotzdem stärker aus als Kupfer oder Eisen, Wolfram ist sehr dicht und dehnt sich kaum.',
    short: 'Die Dichte sagt nichts über die Ausdehnung.',
  },
  'wk-mis-ek-kalt-dehnt': {
    detailed: 'Wärme lässt die Atome stärker schwingen und den Abstand wachsen; beim Abkühlen geschieht das Umgekehrte. Ein Metallteil wird also beim Erwärmen länger und beim Abkühlen kürzer.',
    short: 'Erwärmen: länger, abkühlen: kürzer.',
  },
  'wk-mis-ek-durchhang-winter': {
    detailed: 'Der Draht zwischen zwei Masten wird bei Wärme länger, der Abstand der Masten bleibt aber gleich. Ein längerer Draht zwischen denselben Punkten hängt tiefer durch.',
    short: 'Länger werdender Draht hängt tiefer.',
  },
  'wk-mis-ek-laenge-egal': {
    detailed: T`Jedes Stück eines Stabs verlängert sich gleich stark. Ein doppelt so langer Stab hat doppelt so viele solche Stücke: $\Delta l = l_0\,\alpha\,\Delta T$ wächst mit der Anfangslänge $l_0$.`,
    short: T`$\Delta l$ wächst mit der Länge $l_0$.`,
  },
  'wk-mis-ek-kelvin-plus': {
    detailed: 'Kelvin und Grad Celsius haben gleich große Schritte, nur der Nullpunkt ist verschoben. Beim Umrechnen einer Temperatur kommt 273,15 dazu; bei einem Unterschied fällt diese Verschiebung heraus.',
    short: 'Ein Unterschied ist in K und °C gleich groß.',
  },
  'wk-mis-ek-vorzeichen': {
    detailed: T`Die Temperaturänderung ist Endtemperatur minus Anfangstemperatur: $\Delta T = T_\text{nachher} - T_\text{vorher}$. Beim Erwärmen ist die Endtemperatur höher, die Änderung also positiv, und der Stab wird länger.`,
    short: 'Erwärmen gibt ein positives ΔT.',
  },
  'wk-mis-ek-bohrung-kleiner': {
    detailed: 'Beim Erwärmen wächst ein Bauteil in alle Richtungen gleich, als würde man es vergrößert kopieren. Ein Loch darin wird mit vergrößert, so als bestünde es aus demselben Werkstoff.',
    short: 'Ein Loch wächst beim Erwärmen mit.',
  },
  'wk-mis-ek-atomruempfe-wandern': {
    detailed: 'Die Atomrümpfe eines Metalls sitzen fest auf ihren Gitterplätzen. Den Strom tragen die freien Elektronen, die sich zwischen ihnen bewegen.',
    short: 'Die Atomrümpfe bleiben an ihrem Platz.',
  },
  'wk-mis-ek-reihe-leitfaehigkeit': {
    detailed: 'An einer Stelle stimmt die Reihenfolge nicht. Vergleiche die Leitfähigkeiten der beiden vertauschten Metalle; die Dichte hilft dabei nicht, denn es kommt auf die freien Elektronen an.',
    short: 'Vergleiche die Leitfähigkeiten.',
  },
  'wk-mis-ek-widerstand-leitet': {
    detailed: T`Die elektrische Leitfähigkeit ist der Kehrwert des spezifischen Widerstands: $\kappa = 1/\rho_\text{el}$. Ein großer Widerstand heißt also schlechte Leitung.`,
    short: T`$\kappa = 1/\rho_\text{el}$.`,
  },
  'wk-mis-ek-schwer-leitet': {
    detailed: 'Wie gut ein Metall Strom leitet, hängt von seinen freien Elektronen ab, nicht von seiner Dichte. Aluminium ist leicht und leitet gut, Blei ist schwer und leitet schlecht.',
    short: 'Die Dichte sagt nichts über die Leitfähigkeit.',
  },
  'wk-mis-ek-isolator-etwas': {
    detailed: 'Zwischen Metallen und Isolatoren wie Kunststoff oder Keramik liegen viele Zehnerpotenzen. Deshalb schützen Griffe und Ummantelungen aus Kunststoff vor einem Stromschlag.',
    short: 'Isolatoren leiten um viele Zehnerpotenzen schlechter.',
  },
  'wk-mis-ek-rho-verwechselt': {
    detailed: T`Die Vorlesung nutzt $\rho$ für zwei Größen. Die Dichte $\rho$ in $\mathrm{g/cm^3}$ sagt, wie schwer etwas ist; der spezifische Widerstand $\rho_\text{el}$ in $\Omega\,\mathrm{mm^2/m}$ sagt, wie schlecht es Strom leitet. Achte auf die Einheit.`,
    short: 'Gleicher Buchstabe, verschiedene Größen.',
  },
  'wk-mis-ek-dick-widerstand': {
    detailed: T`Ein dickerer Draht bietet dem Strom mehr Platz: Der Widerstand $R = \rho_\text{el}\,l/A$ sinkt, wenn der Querschnitt $A$ wächst.`,
    short: 'Mehr Querschnitt, weniger Widerstand.',
  },
  'wk-mis-ek-lang-widerstand': {
    detailed: T`Ein längerer Draht ist ein längerer Weg für den Strom: Der Widerstand $R = \rho_\text{el}\,l/A$ wächst mit der Länge $l$.`,
    short: 'Mehr Länge, mehr Widerstand.',
  },
  'wk-mis-ek-al-weniger-querschnitt': {
    detailed: T`Aluminium leitet schlechter als Kupfer, sein spezifischer Widerstand ist größer. Damit $R = \rho_\text{el}\,l/A$ gleich bleibt, muss der Querschnitt mit $\rho_\text{el}$ wachsen. Leichter wird die Leitung trotzdem, weil die Dichte viel kleiner ist.`,
    short: 'Schlechterer Leiter braucht mehr Querschnitt.',
  },
  'wk-mis-ek-querschnitt-vergessen': {
    detailed: 'Bei gleichem Widerstand haben die Leitungen nicht dasselbe Volumen: Der schlechtere Leiter braucht mehr Querschnitt. Die Masse ist Dichte mal Volumen, also kommen beide Verhältnisse ins Spiel, das der spezifischen Widerstände und das der Dichten.',
    short: 'Auch der Querschnitt ändert sich.',
  },
  'wk-mis-ek-mm2-umrechnen': {
    detailed: T`Ein Meter hat 1000 Millimeter, ein Quadratmeter also $1000 \cdot 1000 = 10^6$ Quadratmillimeter. Bei Flächen zählt der Faktor im Quadrat: $1\,\mathrm{mm^2} = 10^{-6}\,\mathrm{m^2}$.`,
    short: 'Bei Flächen zählt der Faktor im Quadrat.',
  },
  'wk-mis-ek-elektrisch-gegen-waerme': {
    detailed: 'Bei Metallen tragen die freien Elektronen sowohl den Strom als auch einen großen Teil der Wärme. Darum gehen gute elektrische und gute Wärmeleitung Hand in Hand; das sagt auch das Gesetz von Wiedemann-Franz.',
    short: 'Bei Metallen gehen beide Leitfähigkeiten zusammen.',
  },
  'wk-mis-ek-reihe-waerme': {
    detailed: 'An einer Stelle stimmt die Reihenfolge nicht. Bei den reinen Metallen folgt die Wärmeleitfähigkeit derselben Reihenfolge wie die elektrische Leitfähigkeit; Glas, Holz und Kunststoff liegen weit unter allen Metallen.',
    short: 'Gleiche Reihenfolge wie bei der elektrischen Leitfähigkeit.',
  },
  'wk-mis-ek-edelstahl-eisen': {
    detailed: 'Edelstahl besteht zwar vor allem aus Eisen, enthält aber viel Chrom und Nickel. Diese Legierungselemente stören die Wärmeleitung stark; Edelstahl leitet Wärme viel schlechter als reines Eisen.',
    short: 'Legierungselemente stören die Wärmeleitung stark.',
  },
  'wk-mis-ek-isolator-waerme': {
    detailed: 'Kunststoffe und Holz leiten Wärme sehr schlecht, ihre Wärmeleitfähigkeit liegt um Zehnerpotenzen unter der von Metallen. Deshalb nimmt man sie für Griffe und zum Dämmen.',
    short: 'Kunststoff und Holz leiten Wärme sehr schlecht.',
  },
  'wk-mis-ek-metall-kaelter': {
    detailed: 'Dinge, die lange im selben Raum liegen, haben dieselbe Temperatur. Die Hand spürt aber, wie schnell ihr Wärme entzogen wird: Ein guter Wärmeleiter führt sie schnell ab und fühlt sich deshalb kalt an.',
    short: 'Gleiche Temperatur, verschieden schnelle Wärmeleitung.',
  },
  'wk-mis-ek-dicke-wand': {
    detailed: T`Je dicker die Wand, desto länger der Weg der Wärme: Im Wärmestrom $Q = \lambda\,A\,\frac{\Delta T}{\Delta x}\,t$ steht die Dicke $\Delta x$ im Nenner.`,
    short: T`Die Dicke $\Delta x$ steht im Nenner.`,
  },
  'wk-mis-ek-temperatur-statt-differenz': {
    detailed: T`Wärme fließt nur, wo ein Temperaturunterschied besteht, und ein Stab wächst nur um so viel, wie sich seine Temperatur ändert. In beiden Formeln steht deshalb der Unterschied $\Delta T$, nicht die Temperatur selbst.`,
    short: 'Hier zählt der Unterschied ΔT.',
  },
  'wk-mis-ek-wf-alle': {
    detailed: 'Wiedemann-Franz beruht darauf, dass dieselben freien Elektronen Strom und Wärme tragen. Das gilt nur für Metalle. In Keramik und Kunststoff gibt es kaum freie Elektronen; Wärme wird dort über die Schwingungen der Atome weitergegeben.',
    short: 'Nur Metalle haben die freien Elektronen.',
  },
  'wk-mis-ek-wf-differenz': {
    detailed: T`In $\lambda = L\,\kappa\,T$ steht die absolute Temperatur selbst, kein Unterschied. Einen Unterschied $\Delta T$ braucht man bei der Wärmeausdehnung und beim Wärmestrom durch eine Wand.`,
    short: 'Hier steht die Temperatur selbst.',
  },
  'wk-mis-ek-kelvin-minus': {
    detailed: T`Von Grad Celsius in Kelvin addiert man $273{,}15$: $T = \vartheta + 273{,}15$. Kelvin-Werte sind deshalb immer größer als die Celsius-Werte derselben Temperatur.`,
    short: 'In Kelvin wird addiert, nicht abgezogen.',
  },
  'wk-mis-ek-wf-celsius': {
    detailed: T`In $\lambda = L\,\kappa\,T$ steht die Temperatur selbst, nicht ein Unterschied, und dafür braucht man die absolute Temperatur in Kelvin: $T = \vartheta + 273{,}15$. Mit Grad Celsius ergäbe sich bei $0\,^\circ\mathrm{C}$ eine Wärmeleitfähigkeit von $0$.`,
    short: 'Absolute Temperatur in Kelvin.',
  },
}
