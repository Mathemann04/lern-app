import type { MisconceptionName } from '../../quiz/types.ts'

const T = String.raw

// Typische Denkfehler im Thema „Zugversuch“ (M5 Schritt 4a-1, docs/WERKSTOFFKUNDE.md Kapitel 2 Teil 1, „Denkfehler“): Name
// und falsche Aussage. Die Erklärungen stehen in zugWhy.ts. Denkfehler stehen nur als falsche Antwort da, nie als Tatsache
// (Regeln §7).

export const ZUG_MISCONCEPTIONS: readonly MisconceptionName[] = [
  // Spannung, Dehnung und Hooke
  { id: 'wk-mis-zv-spannung-kraft', name: 'Spannung und Kraft verwechselt', wrongText: 'Spannung und Kraft sind dasselbe.' },
  { id: 'wk-mis-zv-spannung-dehnung', name: 'Spannung und Dehnung verwechselt', wrongText: 'Spannung und Dehnung beschreiben dasselbe.' },
  { id: 'wk-mis-zv-dehnung-einheit', name: 'Dehnung in Millimetern', wrongText: 'Die Dehnung ist die Verlängerung in Millimetern.' },
  { id: 'wk-mis-zv-dehnung-kehrwert', name: 'Dehnung als Anfangslänge durch Verlängerung', wrongText: 'Die Dehnung ist die Anfangslänge geteilt durch die Verlängerung.' },
  { id: 'wk-mis-zv-neue-laenge', name: 'Neue Länge statt Verlängerung', wrongText: 'Die Dehnung ist die neue Länge geteilt durch die Anfangslänge.' },
  { id: 'wk-mis-zv-querschnitt-bruch', name: 'Nennspannung auf den Querschnitt nach dem Bruch bezogen', wrongText: 'Die Nennspannung bezieht sich auf den kleinsten Querschnitt nach dem Bruch.' },
  { id: 'wk-mis-zv-querschnitt-linear', name: 'Querschnitt wachse linear mit dem Durchmesser', wrongText: 'Doppelter Durchmesser heißt doppelter Querschnitt.' },
  { id: 'wk-mis-zv-spannung-mal', name: 'Mehr Querschnitt, mehr Spannung', wrongText: 'Bei gleicher Kraft hat die dickere Probe die größere Spannung.' },
  { id: 'wk-mis-zv-kraftkurve', name: 'Kraft-Verlängerungs-Kurve sei werkstoffeigen', wrongText: 'Die Kraft-Verlängerungs-Kurve hängt nur vom Werkstoff ab, nicht von der Probe.' },
  { id: 'wk-mis-zv-doppelte-laenge', name: 'Doppelte Länge, doppelte Kraft', wrongText: 'Eine doppelt so lange Probe braucht für dieselbe Verlängerung die doppelte Kraft.' },
  { id: 'wk-mis-zv-e-dehnung', name: 'Hoher E-Modul heiße viel Dehnung', wrongText: 'Ein hoher E-Modul bedeutet bei gleicher Spannung mehr Dehnung.' },
  { id: 'wk-mis-zv-e-festigkeit', name: 'E-Modul gleich Festigkeit', wrongText: 'Der E-Modul gibt an, wie fest ein Werkstoff ist.' },
  { id: 'wk-mis-zv-hooke-ueberall', name: 'Hooke bis zur Zugfestigkeit', wrongText: 'Das Hookesche Gesetz gilt bis zur Zugfestigkeit.' },
  { id: 'wk-mis-zv-elastisch-bleibt', name: 'Elastische Dehnung bleibe', wrongText: 'Auch die elastische Dehnung bleibt nach dem Entlasten erhalten.' },
  { id: 'wk-mis-zv-haerte', name: 'Härte gleich Festigkeit', wrongText: 'Härte und Festigkeit sind dasselbe.' },
  // Kennwerte aus der Kurve
  { id: 'wk-mis-zv-lueders-elastisch', name: 'Lüdersbereich sei elastisch', wrongText: 'Im Lüdersbereich verformt sich die Probe elastisch, weil die Spannung gleich bleibt.' },
  { id: 'wk-mis-zv-bleibend-einschnuerung', name: 'Bleibende Verformung beginne mit der Einschnürung', wrongText: 'Die bleibende Verformung beginnt erst mit der Einschnürung.' },
  { id: 'wk-mis-zv-einschnuerung-re', name: 'Einschnürung beginne an der Streckgrenze', wrongText: 'Die Einschnürung beginnt schon an der Streckgrenze.' },
  { id: 'wk-mis-zv-rm-bruch', name: T`$R_m$ sei die Spannung beim Bruch`, wrongText: T`$R_m$ ist die Spannung, bei der die Probe bricht.` },
  { id: 'wk-mis-zv-rm-re', name: 'Zugfestigkeit und Streckgrenze verwechselt', wrongText: T`$R_m$ ist die Spannung, ab der sich die Probe bleibend verformt.` },
  { id: 'wk-mis-zv-schwaecher', name: 'Werkstoff werde nach dem Maximum schwächer', wrongText: T`Nach $R_m$ fällt die Kurve, weil der Werkstoff schwächer wird.` },
  { id: 'wk-mis-zv-rel-ueber', name: T`$R_{eL}$ über $R_{eH}$`, wrongText: T`$R_{eL}$ liegt über $R_{eH}$.` },
  { id: 'wk-mis-zv-rp-gesamt', name: T`$R_{p0,2}$ bei 0,2 % Gesamtdehnung`, wrongText: T`$R_{p0,2}$ ist die Spannung bei 0,2 % Gesamtdehnung.` },
  { id: 'wk-mis-zv-rp-prozent-rm', name: T`$R_{p0,2}$ als 0,2 % von $R_m$`, wrongText: T`$R_{p0,2}$ ist 0,2 % der Zugfestigkeit.` },
  { id: 'wk-mis-zv-ausgepraegt-alle', name: 'Jede Kurve habe eine ausgeprägte Streckgrenze', wrongText: 'Jede σ-ε-Kurve hat am Ende der Hookeschen Geraden eine Spitze.' },
  { id: 'wk-mis-zv-festigkeit-bruch', name: 'Festigkeit nur als Bruchspannung', wrongText: 'Festigkeit meint nur die Spannung, bei der ein Bauteil bricht.' },
  { id: 'wk-mis-zv-gesamt-bleibend', name: 'Gesamte statt bleibender Dehnung', wrongText: T`$A_g$ und $A$ enthalten den elastischen Anteil der Dehnung.` },
  { id: 'wk-mis-zv-ag-a', name: 'Gleichmaßdehnung und Bruchdehnung verwechselt', wrongText: T`Die Bruchdehnung $A$ liest man am Maximum der Kurve ab.` },
  // Kennwerte aus Messwerten und bleibende Dehnung (Schritt 4a-2a)
  { id: 'wk-mis-zv-z-sproede', name: 'Große Brucheinschnürung heiße spröde', wrongText: T`Eine große Brucheinschnürung $Z$ zeigt einen spröden Werkstoff.` },
  { id: 'wk-mis-zv-z-dehnung', name: 'Brucheinschnürung und Bruchdehnung verwechselt', wrongText: T`Die Brucheinschnürung $Z$ gibt an, wie stark sich die Messlänge bis zum Bruch verlängert hat.` },
  { id: 'wk-mis-zv-z-rest', name: 'Brucheinschnürung als Restquerschnitt', wrongText: T`Die Brucheinschnürung $Z$ gibt an, wie viel Prozent des Querschnitts an der Bruchstelle übrig bleiben.` },
  { id: 'wk-mis-zv-z-durchmesser', name: 'Brucheinschnürung als Abnahme des Durchmessers', wrongText: 'Die Brucheinschnürung ist die Abnahme des Durchmessers an der Bruchstelle.' },
  { id: 'wk-mis-zv-z-su', name: T`Brucheinschnürung auf $S_u$ bezogen`, wrongText: T`Die Brucheinschnürung bezieht die Abnahme des Querschnitts auf den Querschnitt $S_u$ nach dem Bruch.` },
  { id: 'wk-mis-zv-verhaeltnis-gross', name: 'Großes Streckgrenzenverhältnis heiße gut umformbar', wrongText: 'Je näher die Streckgrenze an der Zugfestigkeit liegt, desto besser lässt sich ein Werkstoff umformen.' },
  { id: 'wk-mis-zv-verhaeltnis-festigkeit', name: 'Streckgrenzenverhältnis nur als Maß der Festigkeit', wrongText: 'Das Streckgrenzenverhältnis sagt nur etwas über die Festigkeit, nicht über die Umformbarkeit.' },
  { id: 'wk-mis-zv-verhaeltnis-rel', name: T`$R_{eL}$ im Streckgrenzenverhältnis`, wrongText: T`Im Streckgrenzenverhältnis steht bei ausgeprägter Streckgrenze die untere Streckgrenze $R_{eL}$.` },
  { id: 'wk-mis-zv-entlastung-kurve', name: 'Entlastung auf der Kurve zurück', wrongText: 'Beim Entlasten läuft die Probe auf der σ-ε-Kurve zurück bis zum Ursprung.' },
  // Kennwerte aus der Kurve ablesen (Schritt 4a-2b)
  { id: 'wk-mis-zv-e-zaeh', name: 'E-Modul als Maß für Verformbarkeit', wrongText: 'Der E-Modul zeigt, wie weit sich ein Werkstoff bis zum Bruch verformen lässt.' },
  { id: 'wk-mis-zv-ag-lueders', name: 'Gleichmaßdehnung am Ende des Lüdersbereichs', wrongText: T`Die Gleichmaßdehnung $A_g$ liest man am Ende des Lüdersbereichs ab.` },
  { id: 'wk-mis-zv-e-aus-rp', name: 'E-Modul aus Dehngrenze und 0,2 %', wrongText: T`Den E-Modul erhält man, indem man $R_{p0,2}$ durch $0{,}2\,\%$ teilt.` },
  { id: 'wk-mis-zv-e-prozent', name: T`Dehnung in Prozent in $E = \frac{\sigma}{\varepsilon}$`, wrongText: T`In $E = \frac{\sigma}{\varepsilon}$ setzt man die Dehnung in Prozent ein, also $0{,}1$ statt $0{,}001$.` },
  // Maschine und Ablauf (Schritt 4a-2c)
  { id: 'wk-mis-zv-ma-misst-spannung', name: 'Spannung oder Dehnung direkt gemessen', wrongText: T`Die Kraftmesszelle misst die Spannung $\sigma$ in der Probe direkt.` },
  { id: 'wk-mis-zv-ma-kraft-weg', name: 'Kraftmesszelle und Extensometer verwechselt', wrongText: 'Die Kraftmesszelle misst, wie weit sich die Probe verlängert.' },
  { id: 'wk-mis-zv-ma-traversenweg', name: 'Weg der Traverse gleich Verlängerung der Messlänge', wrongText: 'Der Weg der Traverse ist genau die Verlängerung der Messlänge.' },
  { id: 'wk-mis-zv-ma-beide-fahren', name: 'Verwechselt, was beim Ziehen fährt', wrongText: 'Beim Zugversuch fahren beide Traversen auseinander.' },
  { id: 'wk-mis-zv-ma-spannzeug-misst', name: 'Das Spannzeug messe', wrongText: 'Das Spannzeug misst die Kraft, mit der es an der Probe zieht.' },
  { id: 'wk-mis-zv-ma-extenso-vorher', name: 'Extensometer vor dem Einspannen', wrongText: 'Das Extensometer setzt man an, bevor die Probe eingespannt ist.' },
  { id: 'wk-mis-zv-ma-pruefen-spaet', name: 'Schäden erst später prüfen', wrongText: 'Ob die Probe Schäden hat, prüft man erst nach dem Einspannen oder nach dem Versuch.' },
  { id: 'wk-mis-zv-ma-kraft-konstant', name: 'Gleichmäßige Fahrt, gleiche Kraft', wrongText: 'Fährt die Traverse gleichmäßig, bleibt auch die Kraft gleich.' },
  { id: 'wk-mis-zv-ma-schutz', name: 'Aufgabe der Schutztür verkannt', wrongText: 'Die Schutztür schützt die Probe vor Staub und Luftzug.' },
  // Spannung, Dehnung und Kennwerte (Schritt 4a-2c)
  { id: 'wk-mis-zv-steif-fest', name: 'Festerer Stahl sei steifer', wrongText: 'Ein Stahl mit höherer Festigkeit verformt sich unter derselben Last elastisch weniger.' },
  { id: 'wk-mis-zv-a-laenge', name: 'Bruchdehnung hänge nicht von der Messlänge ab', wrongText: T`$A_5$ und $A_{10}$ eines Werkstoffs sind immer gleich groß.` },
  { id: 'wk-mis-zv-wahre-faellt', name: T`Wahre Spannung falle nach $R_m$`, wrongText: T`Nach $R_m$ fällt auch die wahre Spannung $\frac{F}{S}$.` },
  { id: 'wk-mis-zv-umformen-a', name: 'Gleichmäßig längen bis zur Bruchdehnung', wrongText: T`Ein Draht lässt sich bis kurz vor die Bruchdehnung $A$ gleichmäßig längen.` },
  // Proben und Schraubenklassen (Schritt 4b-1)
  { id: 'wk-mis-zv-pr-ganze-probe', name: 'Messlänge sei die ganze Probe', wrongText: T`Die Messlänge $L_0$ ist die ganze Länge der Probe von Kopf zu Kopf.` },
  { id: 'wk-mis-zv-pr-kopf-fest', name: 'Dicke Köpfe machten die Probe fester', wrongText: 'Die Köpfe sind dicker, damit die Probe insgesamt mehr Kraft aushält.' },
  { id: 'wk-mis-zv-pr-flach-5b', name: 'Flachprobe mit fünfmal der Breite', wrongText: 'Bei einer Flachprobe ist die Messlänge fünfmal die Breite.' },
  { id: 'wk-mis-zv-pr-ohne-wurzel', name: 'Messlänge aus dem Querschnitt ohne Wurzel', wrongText: 'Die Messlänge einer Flachprobe ist 5,65 mal ihr Querschnitt.' },
  { id: 'wk-mis-zv-pr-faktor', name: 'Derselbe Faktor vor Durchmesser und Wurzel', wrongText: T`Vor $\sqrt{S_0}$ steht derselbe Faktor wie vor $d_0$, beim kurzen Stab also 5.` },
  { id: 'wk-mis-zv-pr-form-rm', name: 'Form der Probe ändere die Kennwerte', wrongText: 'Eine Flachprobe hat eine andere Zugfestigkeit als eine Rundprobe aus demselben Werkstoff.' },
  { id: 'wk-mis-zv-sk-880', name: 'Klasse 8.8 heiße Streckgrenze 880', wrongText: T`Bei Klasse 8.8 ist die Streckgrenze $880\,\mathrm{N/mm^2}$.` },
  { id: 'wk-mis-zv-sk-erste-streck', name: 'Erste Zahl als Streckgrenze', wrongText: 'Die erste Zahl der Festigkeitsklasse gibt die Streckgrenze in Hundertern an.' },
  { id: 'wk-mis-zv-sk-zweite-dehnung', name: 'Zweite Zahl als Bruchdehnung', wrongText: 'Die zweite Zahl der Festigkeitsklasse gibt die Bruchdehnung in Prozent an.' },
  { id: 'wk-mis-zv-sk-groesse', name: 'Klasse als Größe der Schraube', wrongText: 'Die Festigkeitsklasse sagt, wie dick die Schraube ist.' },
  { id: 'wk-mis-zv-sk-bis-rm', name: 'Schraube bis zur Zugfestigkeit belastbar', wrongText: 'Eine Schraube verformt sich bis zu ihrer Zugfestigkeit nicht bleibend.' },
  { id: 'wk-mis-zv-sk-re-reisst', name: 'Über der Streckgrenze reiße die Schraube', wrongText: 'Liegt die Spannung über der Streckgrenze, reißt die Schraube sofort.' },
  { id: 'wk-mis-zv-kv-steifer', name: 'Dickere Probe mit größerem E-Modul', wrongText: 'Eine dickere Probe aus demselben Werkstoff hat einen größeren E-Modul, weil ihre Kraft-Verlängerungs-Kurve steiler ist.' },
  { id: 'wk-mis-zv-kv-bis-bruch', name: 'Umrechnen bis zum Bruch', wrongText: 'Auch nach der Höchstkraft verlängert sich eine doppelt so lange Probe genau doppelt so weit.' },
  { id: 'wk-mis-zv-kv-dicker-laenger', name: 'Dickere Probe verlängere sich weiter', wrongText: 'Eine dickere Probe verlängert sich bis zur Höchstkraft weiter als eine dünnere gleicher Messlänge.' },
]
