import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler im Thema „Zugversuch“ (Ids wie in zug.ts). Der Text nennt den Fehler und die Regel,
// verrät aber nie wörtlich die Antwort einer Frage, in der der Denkfehler vorkommt; wo das nicht geht, steht an der Antwort
// ein eigener Text (why in bank/zug.ts).

const T = String.raw

export const ZUG_WHY: Readonly<Record<string, Explanation>> = {
  'wk-mis-zv-spannung-kraft': {
    detailed: T`Kraft und Spannung sind verschiedene Größen: Die Kraft $F$ in Newton hängt davon ab, wie dick die Probe ist. Die Spannung bezieht die Kraft auf die Fläche, die sie trägt. Erst dadurch lassen sich dicke und dünne Proben vergleichen.`,
    short: 'Spannung ist Kraft bezogen auf eine Fläche, nicht die Kraft selbst.',
  },
  'wk-mis-zv-spannung-dehnung': {
    detailed: 'Spannung und Dehnung sind die beiden Achsen der Kurve: Die Spannung sagt, wie stark die Probe belastet ist, die Dehnung, wie stark sie sich dabei verlängert. Wie beide zusammenhängen, hängt vom Werkstoff ab.',
    short: 'Spannung ist die Belastung, Dehnung die Verformung.',
  },
  'wk-mis-zv-dehnung-einheit': {
    detailed: 'Eine Verlängerung in Millimetern hängt davon ab, wie lang die Probe war. Die Dehnung bezieht die Verlängerung deshalb auf eine Länge und hat keine Einheit; meist steht sie in Prozent.',
    short: 'Die Dehnung ist auf eine Länge bezogen und hat keine Einheit.',
  },
  'wk-mis-zv-dehnung-kehrwert': {
    detailed: 'Hier ist der Bruch umgedreht. Prüfe am Beispiel: Ohne Verlängerung gibt es keine Dehnung. Mit der Verlängerung im Nenner käme dann ein unendlich großer Wert heraus.',
    short: 'Grenzfall: ohne Verlängerung keine Dehnung.',
  },
  'wk-mis-zv-neue-laenge': {
    detailed: 'Mit der neuen Länge im Zähler käme ohne jede Verlängerung schon 1 heraus, also 100 %. Die Dehnung soll aber nur den Zuwachs beschreiben: Dafür steht im Zähler nur die Verlängerung.',
    short: 'Ohne Verlängerung gibt es keine Dehnung.',
  },
  'wk-mis-zv-querschnitt-bruch': {
    detailed: T`Die Nennspannung der Kurve bezieht jede Kraft auf den Querschnitt $S_0$ vor dem Versuch. Den Querschnitt nach dem Bruch $S_u$ braucht man nur für die Brucheinschnürung $Z$. Wer durch den dünneren Querschnitt teilt, rechnet die wahre Spannung, nicht die Nennspannung.`,
    short: T`Die Nennspannung bezieht sich auf $S_0$ vor dem Versuch.`,
  },
  'wk-mis-zv-querschnitt-linear': {
    detailed: T`Der Querschnitt eines Rundstabs ist $\frac{\pi d^2}{4}$: Der Durchmesser steht im Quadrat. Verdoppelt man ihn, wächst die Fläche um das Vierfache, nicht um das Doppelte.`,
    short: T`Der Durchmesser steht im Quadrat: $S_0 = \frac{\pi d^2}{4}$.`,
  },
  'wk-mis-zv-spannung-mal': {
    detailed: T`Bei gleicher Kraft verteilt sich die Last in der dickeren Probe auf mehr Fläche. Weil der Querschnitt in $\sigma = \frac{F}{S_0}$ im Nenner steht, sinkt die Spannung, wenn er wächst.`,
    short: 'Der Querschnitt steht im Nenner: mehr Fläche, weniger Spannung.',
  },
  'wk-mis-zv-kraftkurve': {
    detailed: 'Kraft und Verlängerung hängen von der Probe ab: Eine dickere Probe braucht mehr Kraft, eine längere verlängert sich mehr. Werkstoffeigen ist erst die σ-ε-Kurve, in der Kraft und Verlängerung auf Querschnitt und Länge bezogen sind.',
    short: 'Werkstoffeigen ist erst die σ-ε-Kurve, nicht die Kraft-Verlängerungs-Kurve.',
  },
  'wk-mis-zv-doppelte-laenge': {
    detailed: 'Die Länge ändert nichts an der Fläche, die die Kraft trägt. Eine doppelt so lange Probe braucht also dieselbe Kraft für dieselbe Spannung; sie verlängert sich dabei aber doppelt so viel, weil jeder Abschnitt sich gleich dehnt.',
    short: 'Die Länge ändert die Verlängerung, nicht die nötige Kraft.',
  },
  'wk-mis-zv-e-dehnung': {
    detailed: T`Nach $\sigma = E \cdot \varepsilon$ ist $\varepsilon = \frac{\sigma}{E}$: Der E-Modul steht im Nenner. Ein steifer Werkstoff mit großem E-Modul dehnt sich bei derselben Spannung weniger.`,
    short: T`$\varepsilon = \frac{\sigma}{E}$: großes $E$, wenig Dehnung.`,
  },
  'wk-mis-zv-e-festigkeit': {
    detailed: 'Der E-Modul ist die Steigung der Hookeschen Geraden und sagt, wie steif ein Werkstoff ist: wie viel Spannung für eine kleine Dehnung nötig ist. Wie viel Spannung er aushält, sagen Streckgrenze und Zugfestigkeit.',
    short: 'Der E-Modul misst die Steifigkeit, nicht die Festigkeit.',
  },
  'wk-mis-zv-hooke-ueberall': {
    detailed: T`Das Hookesche Gesetz beschreibt die Gerade am Anfang der Kurve, den elastischen Bereich. Dahinter krümmt sich die Kurve, weil sich die Probe zusätzlich bleibend verformt; dort gilt $\sigma = E \cdot \varepsilon$ für die ganze Dehnung nicht mehr.`,
    short: 'Hooke gilt nur auf der Geraden am Anfang.',
  },
  'wk-mis-zv-elastisch-bleibt': {
    detailed: 'Elastisch heißt gerade, dass die Verformung beim Entlasten zurückgeht. Auch nach einer Belastung über die Streckgrenze federt der elastische Anteil zurück, parallel zur Hookeschen Geraden; nur der übrige Teil bleibt.',
    short: 'Der elastische Anteil federt beim Entlasten immer zurück.',
  },
  'wk-mis-zv-haerte': {
    detailed: 'Härte ist der Widerstand gegen das Eindringen eines härteren Körpers in die Oberfläche. Festigkeit ist die höchste Spannung, die ein Werkstoff unter Last aushält, ohne zu versagen. Beides hängt oft zusammen, gemessen wird es aber verschieden.',
    short: 'Härte: Widerstand gegen Eindringen; Festigkeit: ertragene Spannung.',
  },
  'wk-mis-zv-lueders-elastisch': {
    detailed: 'Elastisch ist nur die Gerade, auf der Spannung und Dehnung im gleichen Verhältnis wachsen. Dass die Spannung im Lüdersbereich fast gleich bleibt, zeigt gerade, dass die Probe sich weiter dehnt, ohne mehr Last zu brauchen: Sie fließt.',
    short: 'Gleiche Spannung bei wachsender Dehnung heißt Fließen.',
  },
  'wk-mis-zv-bleibend-einschnuerung': {
    detailed: 'Die bleibende Verformung beginnt an der Streckgrenze. Die Dehnung zwischen Streckgrenze und Maximum ist schon bleibend, nur verteilt sie sich gleichmäßig über die Probe. Die Einschnürung ist erst der letzte Abschnitt.',
    short: 'Bleibend wird die Verformung schon an der Streckgrenze.',
  },
  'wk-mis-zv-einschnuerung-re': {
    detailed: 'Hinter der Streckgrenze verformt sich die Probe bleibend, doch bis zum Maximum der Kurve verteilt sich diese Dehnung auf die ganze Messlänge, und der Werkstoff verfestigt sich. Erst wenn die Verfestigung die Verkleinerung des Querschnitts nicht mehr ausgleicht, schnürt sie sich an einer Stelle ein.',
    short: 'Bis zum Maximum verteilt sich die bleibende Dehnung auf die ganze Probe.',
  },
  'wk-mis-zv-rm-bruch': {
    detailed: T`$R_m$ ist das Maximum der Kurve. Danach schnürt sich die Probe ein, die Nennspannung fällt, und erst dann reißt sie. Die Spannung beim Bruch liegt deshalb tiefer als $R_m$.`,
    short: T`$R_m$ ist das Maximum; der Bruch kommt danach.`,
  },
  'wk-mis-zv-rm-re': {
    detailed: 'Wo die bleibende Verformung beginnt, sagt die Streckgrenze am Ende der Hookeschen Geraden. Die Zugfestigkeit liegt viel weiter rechts, nach der Verfestigung, am höchsten Punkt der Kurve.',
    short: 'Bleibend ab der Streckgrenze; die Zugfestigkeit ist das Maximum.',
  },
  'wk-mis-zv-schwaecher': {
    detailed: T`Die Nennspannung teilt die Kraft immer durch den Querschnitt $S_0$ vom Anfang. In der Einschnürung wird der wirkliche Querschnitt schnell kleiner, die Kraft sinkt. Die wahre Spannung im dünnen Querschnitt steigt dabei bis zum Bruch; der Werkstoff wird nicht schwächer.`,
    short: T`Die Nennspannung fällt, weil sie auf $S_0$ bezogen bleibt.`,
  },
  'wk-mis-zv-rel-ueber': {
    detailed: 'Die Namen sagen es: Die obere Streckgrenze ist die Spitze, an der das Fließen einsetzt; danach fließt die Probe bei der unteren Streckgrenze weiter. „Oben“ heißt hier: höhere Spannung.',
    short: 'Obere Streckgrenze: höhere Spannung.',
  },
  'wk-mis-zv-rp-gesamt': {
    detailed: T`Die 0,2 % in $R_{p0,2}$ sind eine bleibende Dehnung. Senkrecht über $0{,}2\,\%$ gehört ein großer Teil der Dehnung noch zur elastischen Geraden. Deshalb zieht man die Parallele zur Hookeschen Geraden; ihr Abstand zur Geraden ist genau die bleibende Dehnung.`,
    short: 'Die 0,2 % sind bleibend: Parallele zur Geraden.',
  },
  'wk-mis-zv-rp-prozent-rm': {
    detailed: T`Die 0,2 im Namen sind eine Dehnung, keine Spannung: $R_{p0,2}$ ist die Spannung, nach der $0{,}2\,\%$ bleibende Dehnung zurückbleiben. Mit der Zugfestigkeit hat die Zahl nichts zu tun.`,
    short: 'Die 0,2 % sind eine bleibende Dehnung, kein Anteil von $R_m$.',
  },
  'wk-mis-zv-ausgepraegt-alle': {
    detailed: T`Nur manche Werkstoffe zeigen eine ausgeprägte Streckgrenze mit Spitze und Lüdersbereich. Bei vielen geht die Gerade allmählich in die Krümmung über; dann gibt es kein $R_{eH}$, und man bestimmt die Dehngrenze $R_{p0,2}$.`,
    short: 'Viele Kurven gehen ohne Spitze allmählich in die Krümmung über.',
  },
  'wk-mis-zv-festigkeit-bruch': {
    detailed: T`Ein Bauteil versagt nicht erst, wenn es bricht: Hat es sich bleibend verformt, passt es oft nicht mehr. Deshalb sind Streckgrenze und Zugfestigkeit beide Festigkeitswerte.`,
    short: 'Versagen heißt Bruch oder bleibende Verformung.',
  },
  'wk-mis-zv-gesamt-bleibend': {
    detailed: T`$A_g$ und $A$ sind bleibende Dehnungen: Was nach dem Entlasten übrig bleibt. Die Kurve zeigt dagegen die Gesamtdehnung unter Last. Den elastischen Anteil zieht man ab, indem man parallel zur Hookeschen Geraden bis zur ε-Achse zurückgeht (Rückfederungsgerade).`,
    short: T`$A_g$ und $A$ sind bleibend; zurück parallel zur Geraden.`,
  },
  'wk-mis-zv-ag-a': {
    detailed: T`Am Maximum endet die gleichmäßige Dehnung: Dort liest man die Gleichmaßdehnung $A_g$ ab. Die Bruchdehnung $A$ gehört zum Ende der Kurve, nach der Einschnürung; sie ist größer als $A_g$.`,
    short: T`Am Maximum $A_g$, am Ende der Kurve $A$.`,
  },
  // Kennwerte aus Messwerten und bleibende Dehnung (Schritt 4a-2a)
  'wk-mis-zv-z-sproede': {
    detailed: 'Spröde Werkstoffe brechen, ohne sich vorher nennenswert bleibend zu verformen: Die Bruchfläche ist glatt, der Querschnitt bleibt fast gleich. Eine starke Einschnürung zeigt das Gegenteil, viel bleibende Verformung vor dem Bruch.',
    short: 'Spröde Werkstoffe brechen fast ohne Einschnürung.',
  },
  'wk-mis-zv-z-dehnung': {
    detailed: T`Bruchdehnung und Brucheinschnürung sind zwei verschiedene Kennwerte der gebrochenen Probe. Die eine bezieht sich auf eine Länge, die Messlänge, die andere auf eine Fläche an der Bruchstelle. Prüfe am Namen: Was wird beim Einschnüren kleiner?`,
    short: 'Eine Länge oder eine Fläche: Was wird beim Einschnüren kleiner?',
  },
  'wk-mis-zv-z-rest': {
    detailed: 'Der Rest des Querschnitts und seine Abnahme ergänzen sich zu 100 %. Die Brucheinschnürung gibt die Abnahme an: Je stärker sich die Probe einschnürt, desto größer soll der Kennwert werden.',
    short: 'Z wächst mit der Einschnürung: Es ist die Abnahme, nicht der Rest.',
  },
  'wk-mis-zv-z-durchmesser': {
    detailed: T`Die Brucheinschnürung ist auf den Querschnitt bezogen, also auf eine Fläche, und steht in Prozent. Den Querschnitt rechnet man aus dem Durchmesser mit $\frac{\pi d^2}{4}$; eine Abnahme in Millimetern hinge außerdem von der Größe der Probe ab.`,
    short: 'Z ist eine Abnahme der Fläche in Prozent, keine Länge.',
  },
  'wk-mis-zv-z-su': {
    detailed: T`Alle Kennwerte des Zugversuchs beziehen sich auf die Probe vor dem Versuch, mit $S_0$ und $L_0$. Bezogen auf $S_u$ könnte die Einschnürung sogar über 100 % liegen, obwohl nie mehr als der ganze Querschnitt verschwinden kann.`,
    short: T`Bezug ist der Querschnitt $S_0$ vor dem Versuch.`,
  },
  'wk-mis-zv-verhaeltnis-gross': {
    detailed: 'Umformen heißt bleibend verformen, ohne dass das Bauteil reißt. Das geschieht zwischen der Streckgrenze, wo die bleibende Verformung beginnt, und der Zugfestigkeit, wo die Einschnürung beginnt. Liegen beide dicht beieinander, bleibt dafür wenig Spielraum.',
    short: 'Umformen geschieht zwischen Streckgrenze und Zugfestigkeit.',
  },
  'wk-mis-zv-verhaeltnis-festigkeit': {
    detailed: 'Das Streckgrenzenverhältnis vergleicht zwei Festigkeitswerte miteinander, sagt aber nicht, wie fest ein Werkstoff ist: Ein sehr fester und ein weicher Werkstoff können dasselbe Verhältnis haben. Es beschreibt den Abstand zwischen Beginn der bleibenden Verformung und Zugfestigkeit, also den Spielraum beim Umformen.',
    short: 'Das Verhältnis vergleicht zwei Festigkeitswerte; es sagt etwas über das Umformen.',
  },
  'wk-mis-zv-verhaeltnis-rel': {
    detailed: T`Das Streckgrenzenverhältnis vergleicht den Beginn der bleibenden Verformung mit der Zugfestigkeit. Bei ausgeprägter Streckgrenze beginnt sie an der Spitze am Ende der Hookeschen Geraden, nicht erst beim Fließen danach.`,
    short: 'Im Verhältnis steht der Beginn der bleibenden Verformung.',
  },
  'wk-mis-zv-entlastung-kurve': {
    detailed: T`Liefe die Probe beim Entlasten auf der Kurve zurück, bliebe am Ende keine Dehnung übrig, auch nach dem Fließen nicht. Die Entlastung verläuft auf einer Geraden parallel zur Hookeschen Geraden; nur der elastische Teil $\frac{\sigma}{E}$ geht zurück.`,
    short: 'Entlastet wird parallel zur Hookeschen Geraden, nicht auf der Kurve.',
  },
  // Kennwerte aus der Kurve ablesen (Schritt 4a-2b)
  'wk-mis-zv-e-zaeh': {
    detailed: 'Wie weit sich ein Werkstoff bis zum Bruch verformen lässt, sagen Bruchdehnung und Brucheinschnürung; diese Verformung ist fast ganz bleibend. Der E-Modul gehört zum elastischen Teil am Anfang: Er sagt, wie viel Spannung zu einer kleinen Dehnung gehört, die beim Entlasten zurückgeht. Ein steifer Werkstoff kann trotzdem spröde sein.',
    short: 'Verformbarkeit zeigen Bruchdehnung und Einschnürung, nicht der E-Modul.',
  },
  'wk-mis-zv-ag-lueders': {
    detailed: T`Nach dem Lüdersbereich dehnt sich die Probe weiter über die ganze Messlänge und verfestigt sich dabei. Die gleichmäßige Dehnung endet erst, wo die Einschnürung beginnt: am Maximum $R_m$. Dort liest man $A_g$ ab, über die Parallele zur Hookeschen Geraden.`,
    short: T`Die gleichmäßige Dehnung geht bis zum Maximum $R_m$.`,
  },
  'wk-mis-zv-e-aus-rp': {
    detailed: T`$R_{p0,2}$ liegt nicht auf der Hookeschen Geraden: Zu dieser Stelle gehören $0{,}2\,\%$ bleibende Dehnung und dazu der elastische Anteil $\frac{R_{p0,2}}{E}$. Die 0,2 % sind also weder die ganze Dehnung dort noch eine elastische. Für die Steigung braucht man einen Punkt auf der Geraden selbst.`,
    short: 'Für die Steigung einen Punkt auf der Hookeschen Geraden nehmen.',
  },
  'wk-mis-zv-e-prozent': {
    detailed: T`In $E = \frac{\sigma}{\varepsilon}$ steht die Dehnung als Zahl ohne Einheit: $0{,}1\,\% = 0{,}001$. Mit der Prozentzahl im Nenner kommt ein hundertmal zu kleiner E-Modul heraus.`,
    short: T`Dehnung als Zahl: $0{,}1\,\% = 0{,}001$.`,
  },
  // Maschine und Ablauf (Schritt 4a-2c)
  'wk-mis-zv-ma-misst-spannung': {
    detailed: T`Spannung und Dehnung misst kein Gerät direkt: Beide sind bezogene Größen, Kraft je Querschnitt bzw. Verlängerung je Messlänge. Die Maschine misst nur, was sich messen lässt; $S_0$ und $L_0$ bestimmt man vorher an der Probe, der Rest ist Rechnung.`,
    short: T`Spannung und Dehnung entstehen erst in der Rechnung.`,
  },
  'wk-mis-zv-ma-kraft-weg': {
    detailed: T`Kraft und Verlängerung misst je ein eigenes Gerät. Überlege bei jedem, was es dafür erfassen muss: die ganze Zugkraft oder den Abstand zweier Punkte auf der Probe.`,
    short: T`Zwei Größen, zwei Geräte: Welches erfasst was?`,
  },
  'wk-mis-zv-ma-traversenweg': {
    detailed: T`Die Dehnung bezieht sich nur auf die Messlänge $L_0$. Prüfe, ob zwischen dem fahrenden Querbalken und der Messlänge noch etwas liegt, das unter Last nachgeben kann.`,
    short: T`Liegt zwischen Traverse und Messlänge noch mehr?`,
  },
  'wk-mis-zv-ma-beide-fahren': {
    detailed: T`Nur einer der beiden Querbalken fährt; der andere ist fest mit dem Rahmen verbunden und hält das andere Ende der Probe.`,
    short: T`Nur ein Querbalken fährt.`,
  },
  'wk-mis-zv-ma-spannzeug-misst': {
    detailed: 'Das Spannzeug klemmt die Probe an ihren Köpfen fest, damit sie beim Ziehen nicht herausrutscht. Es misst nichts und zieht auch nicht selbst; gezogen wird, indem eine Traverse fährt, gemessen wird mit eigenen Geräten.',
    short: 'Das Spannzeug hält nur fest.',
  },
  'wk-mis-zv-ma-extenso-vorher': {
    detailed: 'Das Extensometer greift mit zwei Schneiden an der Messlänge an. Säße es schon an der losen Probe, verrutschte es beim Einspannen, und die Messlänge stimmte nicht mehr. Erst muss die Probe fest sitzen.',
    short: 'Erst muss die Probe fest sitzen.',
  },
  'wk-mis-zv-ma-pruefen-spaet': {
    detailed: T`Ein Schaden an der Probe wirkt sich auf das ganze Ergebnis aus. Deshalb gehört das Prüfen an die unverformte Probe, ganz an den Anfang, noch vor das Einspannen.`,
    short: T`Prüfen kommt vor allem anderen.`,
  },
  'wk-mis-zv-ma-kraft-konstant': {
    detailed: T`Die Maschine gibt einen gleichmäßigen Weg vor, keine Kraft. Wie viel Kraft dafür nötig ist, bestimmt die Probe. Überlege, was die Probe in diesem Abschnitt des Versuchs gerade tut.`,
    short: T`Vorgegeben ist der Weg; die Kraft folgt aus der Probe.`,
  },
  'wk-mis-zv-ma-schutz': {
    detailed: T`Die Schutztür ist für die Menschen an der Maschine da, nicht für die Probe. Überlege, in welchem Augenblick des Versuchs es im Prüfraum gefährlich werden kann.`,
    short: T`Sie schützt die Menschen, nicht die Probe.`,
  },
  // Spannung, Dehnung und Kennwerte (Schritt 4a-2c)
  'wk-mis-zv-steif-fest': {
    detailed: T`Wie stark sich ein Bauteil elastisch verformt, sagt $\varepsilon = \frac{\sigma}{E}$. Prüfe, ob in dieser Formel eine Festigkeit vorkommt.`,
    short: T`Prüfe $\varepsilon = \frac{\sigma}{E}$: Steckt darin eine Festigkeit?`,
  },
  'wk-mis-zv-a-laenge': {
    detailed: T`Die Dehnung ist zwar auf die Messlänge bezogen. Prüfe aber, ob sich die Probe bis zum Bruch überall gleich dehnt.`,
    short: T`Dehnt sich die Probe bis zum Bruch überall gleich?`,
  },
  'wk-mis-zv-wahre-faellt': {
    detailed: T`Die wahre Spannung teilt durch den gerade vorhandenen Querschnitt $S$, nicht durch $S_0$. In der Einschnürung wird $S$ schnell kleiner. Vergleiche, was schneller abnimmt: die Kraft im Zähler oder der Querschnitt im Nenner.`,
    short: T`Im Nenner steht das schrumpfende $S$.`,
  },
  'wk-mis-zv-umformen-a': {
    detailed: T`Prüfe, bis zu welchem Punkt der Kurve sich ein Draht über seine ganze Länge gleich dehnt, und was danach geschieht.`,
    short: T`Bis wohin dehnt er sich überall gleich?`,
  },
  // Proben und Schraubenklassen (Schritt 4b-1)
  'wk-mis-zv-pr-ganze-probe': {
    detailed: 'Die Köpfe stecken im Spannzeug und sind dicker; dort dehnt sich die Probe kaum. Gemessen wird nur im Teil, in dem der Querschnitt überall gleich ist, zwischen zwei Marken.',
    short: 'Gemessen wird nur im Teil mit gleichem Querschnitt.',
  },
  'wk-mis-zv-pr-kopf-fest': {
    detailed: 'Wie viel Kraft eine Probe trägt, bestimmt ihr dünnster Querschnitt; dicke Köpfe ändern daran nichts.',
    short: 'Der dünnste Querschnitt entscheidet.',
  },
  'wk-mis-zv-pr-ohne-wurzel': {
    detailed: T`Prüfe die Einheit: Ein Querschnitt ist eine Fläche in $\mathrm{mm^2}$, eine Messlänge eine Länge in mm. Aus einer Fläche wird erst über die Wurzel eine Länge.`,
    short: 'Eine Fläche ist keine Länge.',
  },
  'wk-mis-zv-pr-flach-5b': {
    detailed: T`Eine Flachprobe hat keinen Durchmesser, und die Breite allein ersetzt ihn nicht, denn auch die Dicke gehört zum Querschnitt. Bei Flachproben hängt die Messlänge deshalb an $\sqrt{S_0}$.`,
    short: T`Bei Flachproben die Form mit $\sqrt{S_0}$.`,
  },
  'wk-mis-zv-pr-faktor': {
    detailed: T`$\sqrt{S_0}$ ist bei einer Rundprobe kleiner als $d_0$, nämlich $d_0\sqrt{\pi/4}$. Damit beide Formen dieselbe Messlänge ergeben, muss vor der Wurzel ein größerer Faktor stehen als vor $d_0$.`,
    short: T`$\sqrt{S_0}$ ist kleiner als $d_0$.`,
  },
  'wk-mis-zv-pr-form-rm': {
    detailed: 'Zugfestigkeit und Streckgrenze sind Spannungen, Kraft bezogen auf den Querschnitt; sie gehören zum Werkstoff, nicht zur Form der Probe. Vergleichbar wird auch die Bruchdehnung, wenn beide Proben Proportionalstäbe derselben Art sind.',
    short: 'Spannungen gehören zum Werkstoff, nicht zur Probe.',
  },
  'wk-mis-zv-sk-880': {
    detailed: 'Die Klasse x.y ist keine Kommazahl, die man mit 100 malnimmt. Sie besteht aus zwei getrennten Angaben: Die erste nennt die Zugfestigkeit in Hundertern, die zweite das Verhältnis von Streckgrenze zu Zugfestigkeit in Zehnteln.',
    short: 'x.y sind zwei getrennte Angaben.',
  },
  'wk-mis-zv-sk-erste-streck': {
    detailed: 'Die erste Zahl allein gehört zur Zugfestigkeit. Für die Streckgrenze braucht man beide Zahlen, denn sie ist ein Anteil der Zugfestigkeit.',
    short: 'Für die Streckgrenze braucht man beide Zahlen.',
  },
  'wk-mis-zv-sk-zweite-dehnung': {
    detailed: 'Die Festigkeitsklasse nennt zwei Festigkeitswerte, keine Dehnung. Die zweite Zahl gibt an, welchen Anteil der Zugfestigkeit die Streckgrenze erreicht.',
    short: 'Die Klasse nennt Festigkeiten, keine Dehnung.',
  },
  'wk-mis-zv-sk-groesse': {
    detailed: 'Die Größe einer Schraube steht im Kurzzeichen ihres Gewindes, nicht in der Festigkeitsklasse. Die Klasse beschreibt den Werkstoff.',
    short: 'Die Klasse beschreibt den Werkstoff, nicht die Größe.',
  },
  'wk-mis-zv-sk-bis-rm': {
    detailed: T`Bleibend verformt sich eine Schraube schon ab der Streckgrenze $R_e$; die Zugfestigkeit $R_m$ liegt höher. Wer bis $R_m$ belastet, hat eine gelängte Schraube.`,
    short: T`Bleibend schon ab $R_e$.`,
  },
  'wk-mis-zv-sk-re-reisst': {
    detailed: T`An der Streckgrenze beginnt die Schraube zu fließen und sich bleibend zu längen. Reißen kann sie erst, wenn die Spannung die Zugfestigkeit $R_m$ erreicht, die bei Schrauben deutlich höher liegt.`,
    short: T`Fließen ab $R_e$, Bruch erst nach $R_m$.`,
  },
  'wk-mis-zv-kv-steifer': {
    detailed: T`Die dicke Probe braucht für dieselbe Dehnung nur mehr Kraft, weil sie mehr Querschnitt hat. Teilt man durch $S_0$ und $L_0$, haben beide dieselbe Steigung: Der E-Modul gehört zum Werkstoff.`,
    short: 'Der E-Modul gehört zum Werkstoff, nicht zur Probe.',
  },
  'wk-mis-zv-kv-bis-bruch': {
    detailed: 'Bis zur Höchstkraft dehnt sich die Probe über die ganze Messlänge gleich. Danach schnürt sie nur an einer Stelle ein, und dieses Stück wird bei einer längeren Messlänge nicht länger.',
    short: 'Nach der Höchstkraft dehnt sich nur die Einschnürung.',
  },
  'wk-mis-zv-kv-dicker-laenger': {
    detailed: T`Die Verlängerung hängt an der Dehnung und an der Messlänge, $\Delta L = \varepsilon \cdot L_0$, nicht am Querschnitt. Mehr Querschnitt heißt nur: mehr Kraft für dieselbe Dehnung.`,
    short: T`$\Delta L = \varepsilon \cdot L_0$, ohne Querschnitt.`,
  },
  // Werkstoffe vergleichen (Schritt 4b-2)
  'wk-mis-zv-vg-steif-zaeh': {
    detailed: 'Steif heißt: großer E-Modul, steile Gerade am Anfang der Kurve. Zäh heißt: viel Arbeit bis zum Bruch, viel Fläche unter der Kurve. Das steht an zwei verschiedenen Stellen der Kurve; ein Werkstoff kann das eine haben und das andere nicht.',
    short: 'Steigung und Fläche sind zwei verschiedene Merkmale.',
  },
  'wk-mis-zv-vg-fest-dehnung': {
    detailed: 'Wie weit eine Kurve nach rechts reicht, ist die Bruchdehnung: ein Maß für die Verformbarkeit. Die Festigkeit steht in der Höhe der Kurve, im Maximum. Oft ist der festere Werkstoff sogar der weniger dehnbare.',
    short: 'Festigkeit ist die Höhe, nicht die Länge der Kurve.',
  },
  'wk-mis-zv-vg-zaeh-fest': {
    detailed: 'Zähigkeit ist die Arbeit bis zum Bruch, die Fläche unter der Kurve. Ein sehr fester Werkstoff, der früh bricht, kann weniger Fläche haben als ein weicherer, der sich weit dehnt. Festigkeit allein entscheidet es nicht.',
    short: 'Zähigkeit ist Fläche, nicht nur Höhe.',
  },
  'wk-mis-zv-vg-zaeh-hart': {
    detailed: 'Hart heißt: Der Werkstoff widersteht dem Eindringen eines Körpers. Zäh heißt: Er nimmt vor dem Bruch viel Arbeit durch bleibende Verformung auf. Ein Zahnrad braucht beides, darum einen harten Rand und einen zähen Kern.',
    short: 'Hart: widersteht dem Eindringen. Zäh: verformt sich vor dem Bruch.',
  },
  'wk-mis-zv-vg-zaeh-dehnung': {
    detailed: 'Zur Fläche unter der Kurve gehört auch ihre Höhe. Ein Werkstoff, der sich sehr weit dehnt, aber nur wenig Spannung erträgt, nimmt nicht unbedingt mehr Arbeit auf als einer, der fester ist und sich etwas weniger dehnt.',
    short: 'Fläche heißt Höhe und Länge zusammen.',
  },
  'wk-mis-zv-vg-umform-fest': {
    detailed: 'Umformen heißt bleibend verformen, ohne dass das Teil reißt. Dafür zählen eine große Bruchdehnung und eine Streckgrenze weit unter der Zugfestigkeit. Höhere Festigkeit heißt nur, dass man mehr Kraft zum Umformen braucht.',
    short: 'Umformbar: große Bruchdehnung, kleines Streckgrenzenverhältnis.',
  },
  'wk-mis-zv-kl-kunststoff-fest': {
    detailed: 'Die Zugfestigkeit eines Thermoplasts liegt etwa eine Zehnerpotenz unter der eines Stahls. Dafür lässt er sich viel weiter dehnen und ist viel weniger steif.',
    short: 'Thermoplast: etwa ein Zehntel der Festigkeit eines Metalls.',
  },
  'wk-mis-zv-kl-dehnung-steif': {
    detailed: 'Steif heißt: Der Werkstoff dehnt sich bei gegebener Spannung wenig, die Gerade am Anfang ist steil. Ein Werkstoff, der sich bis zum Bruch sehr weit dehnen lässt, ist meist gerade wenig steif: Beim Thermoplast ist die Gerade am flachsten.',
    short: 'Steifigkeit ist die Steigung am Anfang, nicht die Bruchdehnung.',
  },
  'wk-mis-zv-kl-keramik-verformt': {
    detailed: 'Keramik verformt sich bis zum Bruch nur elastisch: Ihre Kurve bleibt eine Gerade, es gibt kein Fließen und keine Einschnürung. Darum heißt sie spröde.',
    short: 'Keramik bricht, ohne zu fließen.',
  },
  'wk-mis-zv-kl-sproede-weich': {
    detailed: 'Spröde sagt nur, dass sich ein Werkstoff vor dem Bruch nicht bleibend verformt. Mit Steifigkeit und Festigkeit hat das nichts zu tun: Keramik ist spröde, aber sehr steif, und ihre Festigkeit liegt in derselben Größenordnung wie die von Metallen.',
    short: 'Spröde heißt: keine bleibende Verformung vor dem Bruch.',
  },
  'wk-mis-zv-br-sproede-einschnuerung': {
    detailed: 'Einschnürung ist bleibende Verformung kurz vor dem Bruch. Ein Sprödbruch kommt ohne sie: Die Bruchfläche ist glatt, der Querschnitt dort kaum kleiner als vorher. Deutlich eingeschnürt ist der Verformungsbruch.',
    short: 'Sprödbruch: glatt, kaum Einschnürung.',
  },
  'wk-mis-zv-br-verformt-glatt': {
    detailed: 'Beim Verformungsbruch hat sich der Werkstoff vorher stark bleibend verformt: Die Probe ist zur Bruchstelle hin deutlich eingeschnürt, die Bruchfläche zerklüftet und viel kleiner als der Querschnitt vorher.',
    short: 'Verformungsbruch: deutliche Einschnürung.',
  },
  'wk-mis-zv-br-warnung': {
    detailed: 'Gerade das fehlt beim Sprödbruch: Das Bauteil verformt sich vorher kaum, der Bruch kommt plötzlich. Ein Verformungsbruch dagegen kündigt sich durch Dehnung und Einschnürung an.',
    short: 'Sprödbruch kommt ohne Vorwarnung.',
  },
  'wk-mis-zv-ws-gleich': {
    detailed: T`Die Nennspannung teilt immer durch $S_0$, die wahre Spannung durch den Querschnitt im Augenblick. Weil die Probe beim Dehnen dünner wird, unterscheiden sie sich; in der Einschnürung sehr deutlich.`,
    short: 'Die Probe wird dünner: Die Spannungen unterscheiden sich.',
  },
  'wk-mis-zv-ws-kleiner': {
    detailed: 'Wird die Probe dünner, verteilt sich dieselbe Kraft auf weniger Fläche: Die Spannung darin ist größer, nicht kleiner. Darum liegt die wahre Spannung über der Nennspannung.',
    short: 'Weniger Fläche, gleiche Kraft: mehr Spannung.',
  },
  'wk-mis-zv-ws-s0': {
    detailed: T`Mit $S_0$ erhält man die Nennspannung. Die wahre Spannung nimmt den Querschnitt, den die Probe in diesem Augenblick wirklich hat.`,
    short: T`Mit $S_0$ ist es die Nennspannung.`,
  },
  'wk-mis-zv-ws-z-prozent': {
    detailed: T`$Z$ ist die Abnahme des Querschnitts, bezogen auf $S_0$. Die Spannung wächst mit dem Kehrwert des Restquerschnitts, $\frac{1}{1 - Z}$: bei $Z = 20\,\%$ auf das $1{,}25$-Fache, also um $25\,\%$, nicht um $20\,\%$.`,
    short: T`Faktor $\frac{1}{1 - Z}$, nicht $1 + Z$.`,
  },
  'wk-mis-zv-gl-gleich': {
    detailed: T`Gleiche Last und gleiche Maße geben gleiche Spannung. Die Dehnung ist aber $\varepsilon = \frac{\sigma}{E}$: Ein Werkstoff mit kleinerem E-Modul dehnt sich unter derselben Spannung weiter.`,
    short: T`Gleiche Spannung, aber $\varepsilon = \frac{\sigma}{E}$.`,
  },
}
