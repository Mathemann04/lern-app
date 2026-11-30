import type { WkErrorRule } from './errorRules.ts'

// Typische Fehler im Thema „Zugversuch“ (M5 Schritt 4a-1, docs/WERKSTOFFKUNDE.md Kapitel 2 Teil 1, Rechenschema 6 und
// „Denkfehler“; Katalog in docs/PLAN-M5.md). Rechenfehler stehen an den falschen Antworten der Rechnungen
// (generators/zugHooke.ts, zugMesswerte.ts), Ablesefehler an den falschen Stellen beim Antippen in der σ-ε-Kurve
// (generators/zugTippen.ts) und an den falschen Werten beim Ablesen mit Raster (generators/zugAblesen.ts, seit Schritt 4a-2b).
// Der Text nennt den Fehler und die Regel, verrät aber nicht das Ergebnis des Schritts.

const T = String.raw
const ZUG = 'wk-zugversuch'

export const ZUG_ERROR_RULES: readonly WkErrorRule[] = [
  // ---------------------------------------------------------------- Spannung
  {
    id: 'wk-zv-kn',
    course: ZUG,
    name: 'kN und N nicht umgerechnet',
    wrongFormula: T`\sigma = \frac{24\,\mathrm{kN}}{80\,\mathrm{mm^2}} = 0{,}3\,\mathrm{N/mm^2}`,
    why: {
      detailed: T`Kilonewton und Newton sind hier durcheinandergeraten. Spannungen in $\mathrm{N/mm^2}$ gehören zu Kräften in Newton: $1\,\mathrm{kN} = 1000\,\mathrm{N}$. Steht eine Kraft in kN da, wird sie vor dem Teilen umgerechnet; ist eine Kraft in kN gefragt, wird das Ergebnis in Newton am Ende durch 1000 geteilt. Wer das vergisst, liegt um den Faktor 1000 daneben.`,
      short: T`$1\,\mathrm{kN} = 1000\,\mathrm{N}$: Einheit der Kraft umrechnen.`,
    },
  },
  {
    id: 'wk-zv-kehrwert',
    course: ZUG,
    name: 'Querschnitt durch Kraft statt Kraft durch Querschnitt',
    wrongFormula: T`\sigma = \frac{S_0}{F}`,
    why: {
      detailed: T`Spannung ist Kraft je Fläche: $\sigma = \frac{F}{S_0}$, die Kraft steht oben. Wer den Bruch umdreht oder falsch umstellt, bekommt eine Größe mit ganz anderer Einheit. Prüfe die Einheit: Eine Spannung in $\mathrm{N/mm^2}$ hat Newton im Zähler.`,
      short: T`$\sigma = \frac{F}{S_0}$: Kraft oben, Querschnitt unten.`,
    },
  },
  {
    id: 'wk-zv-produkt',
    course: ZUG,
    name: 'Kraft mal Querschnitt statt geteilt',
    wrongFormula: T`\sigma = F \cdot S_0`,
    why: {
      detailed: T`Je größer der Querschnitt, desto kleiner die Spannung bei derselben Kraft, denn die Kraft verteilt sich auf mehr Fläche. Deshalb wird durch $S_0$ geteilt, nicht mit $S_0$ malgenommen.`,
      short: T`Die Kraft verteilt sich auf den Querschnitt: geteilt durch $S_0$.`,
    },
  },
  {
    id: 'wk-zv-kreis-ohne-4',
    course: ZUG,
    name: T`Kreisfläche $\pi d^2$ ohne $/4$`,
    wrongFormula: T`S_0 = \pi\,d_0^2`,
    why: {
      detailed: T`Die Kreisfläche ist $\pi r^2$ mit dem Radius $r = \frac{d}{2}$, also $\frac{\pi d^2}{4}$. Mit dem Durchmesser im Quadrat und ohne den Faktor $\frac{1}{4}$ wird der Querschnitt viermal zu groß, die Spannung viermal zu klein.`,
      short: T`Mit dem Durchmesser: $S_0 = \frac{\pi d_0^2}{4}$.`,
    },
  },
  {
    id: 'wk-zv-kreis-umfang',
    course: ZUG,
    name: 'Umfang statt Fläche',
    wrongFormula: T`S_0 = \pi\,d_0`,
    why: {
      detailed: T`$\pi d$ ist der Umfang des Kreises, eine Länge in $\mathrm{mm}$. Der Querschnitt ist eine Fläche in $\mathrm{mm^2}$; dafür steht der Durchmesser im Quadrat.`,
      short: T`$\pi d$ ist der Umfang; eine Fläche braucht $d^2$.`,
    },
  },
  {
    id: 'wk-zv-kreis-radius',
    course: ZUG,
    name: 'Radius und Durchmesser verwechselt',
    wrongFormula: T`S_0 = \frac{\pi (d_0/2)^2}{4}`,
    why: {
      detailed: T`Es gibt zwei richtige Formeln für die Kreisfläche: $\pi r^2$ mit dem Radius oder $\frac{\pi d^2}{4}$ mit dem Durchmesser. Hier sind sie vermischt: Radius und Durchmesser unterscheiden sich um den Faktor 2, im Quadrat um den Faktor 4. Prüfe, welche Größe in die Formel gehört.`,
      short: T`Entweder $\pi r^2$ oder $\frac{\pi d^2}{4}$, nicht gemischt.`,
    },
  },
  // ---------------------------------------------------------------- Dehnung und Hooke
  {
    id: 'wk-zv-dehnung-zahl',
    course: ZUG,
    name: 'Dehnung als Zahl statt in Prozent',
    wrongFormula: T`\varepsilon = \frac{0{,}1\,\mathrm{mm}}{50\,\mathrm{mm}} = 0{,}002\,\%`,
    why: {
      detailed: T`$\frac{\Delta l}{l_0}$ ergibt eine Zahl ohne Einheit. Gefragt war die Dehnung in Prozent: Dafür wird die Zahl mit $100\,\%$ malgenommen. Ohne das steht vor dem Prozentzeichen ein hundertmal zu kleiner Wert.`,
      short: T`In Prozent: $\frac{\Delta l}{l_0}$ mal $100\,\%$.`,
    },
  },
  {
    id: 'wk-zv-dehnung-kehrwert',
    course: ZUG,
    name: 'Anfangslänge durch Verlängerung',
    wrongFormula: T`\varepsilon = \frac{l_0}{\Delta l}`,
    why: {
      detailed: T`Die Dehnung sagt, um welchen Teil ihrer Anfangslänge sich die Probe verlängert: $\varepsilon = \frac{\Delta l}{l_0}$, die Verlängerung steht oben. Prüfe am Grenzfall: Verlängert sich die Probe kaum, muss auch die Dehnung winzig sein; steht die Verlängerung im Nenner, käme ein riesiger Wert heraus.`,
      short: T`$\varepsilon = \frac{\Delta l}{l_0}$: Verlängerung oben.`,
    },
  },
  {
    id: 'wk-zv-neue-laenge',
    course: ZUG,
    name: 'Neue Länge und Verlängerung verwechselt',
    wrongFormula: T`\varepsilon = \frac{l_0 + \Delta l}{l_0}`,
    why: {
      detailed: T`Die Dehnung rechnet mit der Verlängerung $\Delta l$, nicht mit der neuen Länge $l_0 + \Delta l$. Umgekehrt ist $\Delta l = \varepsilon \cdot l_0$ nur die Verlängerung; die neue Länge wäre $l_0 + \Delta l$. Lies genau, welche der beiden Größen gegeben oder gefragt ist.`,
      short: T`Verlängerung $\Delta l$ und neue Länge $l_0 + \Delta l$ auseinanderhalten.`,
    },
  },
  {
    id: 'wk-zv-e-gpa',
    course: ZUG,
    name: 'E-Modul in GPa nicht umgerechnet',
    wrongFormula: T`\sigma = 210 \cdot 0{,}0015`,
    why: {
      detailed: T`Spannungen stehen in $\mathrm{N/mm^2}$, der E-Modul meist in $\mathrm{GPa}$. Vor dem Rechnen umrechnen: $1\,\mathrm{GPa} = 1000\,\mathrm{N/mm^2}$. Sonst liegt das Ergebnis um den Faktor 1000 daneben.`,
      short: T`$1\,\mathrm{GPa} = 1000\,\mathrm{N/mm^2}$, erst umrechnen.`,
    },
  },
  {
    id: 'wk-zv-dehnung-prozent',
    course: ZUG,
    name: 'Dehnung in Prozent direkt eingesetzt',
    wrongFormula: T`\sigma = 210\,000\,\mathrm{N/mm^2} \cdot 0{,}15`,
    why: {
      detailed: T`In $\sigma = E \cdot \varepsilon$ und $\Delta l = \varepsilon \cdot l_0$ steht die Dehnung als Zahl ohne Einheit. Eine Dehnung in Prozent wird vorher durch 100 geteilt: $0{,}15\,\% = 0{,}0015$. Sonst wird das Ergebnis hundertmal zu groß.`,
      short: T`Prozent erst durch 100 teilen: $0{,}15\,\% = 0{,}0015$.`,
    },
  },
  {
    id: 'wk-zv-hooke-kehrwert',
    course: ZUG,
    name: 'Hookesches Gesetz falsch angewandt',
    wrongFormula: T`\varepsilon = \frac{E}{\sigma}`,
    why: {
      detailed: T`Das Hookesche Gesetz lautet $\sigma = E \cdot \varepsilon$: E-Modul und Dehnung werden malgenommen. Hier wurde stattdessen durch die andere Größe geteilt. Prüfe die Richtung: Mehr Dehnung gibt mehr Spannung, und bei gleicher Spannung dehnt sich ein steiferer Werkstoff (großes $E$) weniger.`,
      short: T`$\sigma = E \cdot \varepsilon$: malnehmen, nicht teilen.`,
    },
  },
  {
    id: 'wk-zv-m-mm',
    course: ZUG,
    name: 'Meter nicht in Millimeter umgerechnet',
    wrongFormula: T`\Delta l = 0{,}001 \cdot 2\,\mathrm{m} = 0{,}002\,\mathrm{mm}`,
    why: {
      detailed: T`Die Länge stand in Metern da, also kommt auch die Verlängerung in Metern heraus. Gefragt war sie in Millimetern: $1\,\mathrm{m} = 1000\,\mathrm{mm}$.`,
      short: T`$1\,\mathrm{m} = 1000\,\mathrm{mm}$: Einheit des Ergebnisses prüfen.`,
    },
  },
  {
    id: 'wk-zv-rm-statt-re',
    course: ZUG,
    name: T`Mit $R_m$ statt mit $R_e$ gerechnet`,
    wrongFormula: T`F_\text{max} = R_m \cdot S_0`,
    why: {
      detailed: T`Soll sich ein Bauteil nicht bleibend verformen, darf die Spannung die Streckgrenze $R_e$ nicht überschreiten. Die Zugfestigkeit $R_m$ liegt höher; bis dorthin hat sich die Probe längst bleibend gedehnt.`,
      short: T`Ohne bleibende Verformung: Grenze ist $R_e$, nicht $R_m$.`,
    },
  },
  {
    id: 'wk-zv-wurzel-vergessen',
    course: ZUG,
    name: 'Wurzel beim Durchmesser vergessen',
    wrongFormula: T`d_0 = \frac{4\,S_0}{\pi}`,
    why: {
      detailed: T`Aus $S_0 = \frac{\pi d_0^2}{4}$ folgt $d_0^2 = \frac{4\,S_0}{\pi}$. Das ist das Quadrat des Durchmessers; der Durchmesser selbst ist die Wurzel daraus. Die Einheit verrät es: $\mathrm{mm^2}$ statt $\mathrm{mm}$.`,
      short: T`$\frac{4\,S_0}{\pi}$ ist $d_0^2$, es fehlt die Wurzel.`,
    },
  },
  {
    id: 'wk-zv-elastisch-rm',
    course: ZUG,
    name: T`Mit $R_m$ statt $R_e$ verglichen`,
    wrongFormula: T`\sigma < R_m \Rightarrow \text{elastisch}`,
    why: {
      detailed: T`Das Hookesche Gesetz gilt nur, solange sich die Probe elastisch verformt, also bis zur Streckgrenze $R_e$. Zwischen $R_e$ und $R_m$ verformt sie sich schon bleibend; dort gilt $\sigma = E \cdot \varepsilon$ nicht mehr.`,
      short: T`Elastisch heißt: unter $R_e$, nicht unter $R_m$.`,
    },
  },
  {
    id: 'wk-zv-vergleich',
    course: ZUG,
    name: 'Spannung und Grenze falsch verglichen',
    wrongFormula: T`\sigma = 180\,\mathrm{N/mm^2} > R_{eH} = 300\,\mathrm{N/mm^2}`,
    why: {
      detailed: 'Die Grenze des elastischen Bereichs ist richtig gewählt, aber der Vergleich stimmt nicht. Setze die Spannung aus dem Schritt davor und die Grenze aus der Aufgabe nebeneinander: Welche Zahl ist größer?',
      short: 'Die Zahlen genau vergleichen: Welche ist größer?',
    },
  },
  {
    id: 'wk-zv-e-festigkeit',
    course: ZUG,
    name: 'E-Modul mit Festigkeit verwechselt',
    wrongFormula: T`\sigma < E \Rightarrow \text{elastisch}`,
    why: {
      detailed: T`Der E-Modul ist die Steigung der Hookeschen Geraden, ein Maß für die Steifigkeit. Er ist keine Grenze der Spannung: Er liegt bei Metallen hundertfach über jeder Festigkeit. Ob die Probe elastisch bleibt, entscheidet die Streckgrenze.`,
      short: 'Der E-Modul sagt, wie steif ein Werkstoff ist, nicht wie fest.',
    },
  },
  // ---------------------------------------------------------------- Stellen der σ-ε-Kurve
  {
    id: 'wk-zv-reh-rel',
    course: ZUG,
    name: 'Obere und untere Streckgrenze verwechselt',
    wrongFormula: T`R_{eH} \leftrightarrow R_{eL}`,
    why: {
      detailed: 'Bei ausgeprägter Streckgrenze liegen zwei Kennwerte dicht beieinander am Anfang der Kurve: die Spitze am Ende der Geraden und die Spannung, bei der die Probe danach fließt. Hier ist der andere der beiden gewählt. Prüfe am Namen des gesuchten Kennwerts, welche der beiden Stellen höher liegen muss.',
      short: 'Zwei Kennwerte dicht beieinander: Prüfe, welcher höher liegt.',
    },
  },
  {
    id: 'wk-zv-rm-bruch',
    course: ZUG,
    name: 'Zugfestigkeit und Spannung beim Bruch verwechselt',
    wrongFormula: T`R_m = \sigma_\text{Bruch}`,
    why: {
      detailed: T`Zugfestigkeit und Bruch sind zwei verschiedene Stellen der Kurve; zwischen ihnen liegt noch ein ganzer Abschnitt. $R_m$ ist deshalb nicht die Spannung beim Bruch. Prüfe, wie die Kurve an der gewählten Stelle weitergeht: Hört sie dort auf, oder folgt noch etwas?`,
      short: 'Zugfestigkeit und Bruch sind verschiedene Stellen: Geht die Kurve danach weiter?',
    },
  },
  {
    id: 'wk-zv-rm-streckgrenze',
    course: ZUG,
    name: 'Streckgrenze und Zugfestigkeit verwechselt',
    wrongFormula: T`R_e \leftrightarrow R_m`,
    why: {
      detailed: 'Streckgrenze und Zugfestigkeit sind beide Festigkeitswerte, liegen aber an ganz verschiedenen Stellen: die eine am Anfang, wo die Probe zu fließen beginnt, die andere erst nach der Verfestigung. Prüfe, ob die gewählte Stelle am Anfang der Kurve liegt oder weit rechts nach der Verfestigung.',
      short: 'Die eine liegt am Anfang, die andere nach der Verfestigung.',
    },
  },
  {
    id: 'wk-zv-rp-gesamt',
    course: ZUG,
    name: T`$R_{p0,2}$ bei 0,2 % Gesamtdehnung abgelesen`,
    wrongFormula: T`R_{p0,2} = \sigma(\varepsilon_\text{gesamt} = 0{,}2\,\%)`,
    why: {
      detailed: T`Die 0,2 % in $R_{p0,2}$ sind eine **bleibende** Dehnung. Man zieht deshalb bei $0{,}2\,\%$ eine Parallele zur Hookeschen Geraden und liest dort ab, wo sie die Kurve schneidet. Senkrecht über $0{,}2\,\%$ gehört dagegen ein großer Teil der Dehnung zum elastischen Anteil, der nach dem Entlasten zurückgeht.`,
      short: 'Die 0,2 % sind bleibend: Parallele zur Hookeschen Geraden.',
    },
  },
  {
    id: 'wk-zv-einschnuerung-re',
    course: ZUG,
    name: 'Einschnürung beginne an der Streckgrenze',
    wrongFormula: T`\text{Einschnürung ab } R_e`,
    why: {
      detailed: 'Hinter der Streckgrenze verformt sich die Probe bleibend, aber diese Dehnung verteilt sich zunächst auf die ganze Messlänge, und der Werkstoff verfestigt sich. An einer einzelnen Stelle schnürt sie sich erst ein, wenn die Verfestigung die Verkleinerung des Querschnitts nicht mehr ausgleicht. Prüfe: Steigt die Nennspannung hinter der gewählten Stelle noch an?',
      short: 'Hinter der Streckgrenze verteilt sich die Dehnung erst auf die ganze Probe.',
    },
  },
  {
    id: 'wk-zv-bleibend-einschnuerung',
    course: ZUG,
    name: 'Bleibende Verformung beginne mit der Einschnürung',
    wrongFormula: T`\text{bleibend ab } R_m`,
    why: {
      detailed: 'Bleibend heißt: Nach dem Entlasten geht die Dehnung nicht mehr ganz zurück. Das beginnt lange vor der Einschnürung; auch die gleichmäßige Dehnung davor bleibt schon. Prüfe: Ab welcher Stelle weicht die Kurve von der Hookeschen Geraden ab?',
      short: 'Bleibend wird die Dehnung lange vor der Einschnürung.',
    },
  },
  {
    id: 'wk-zv-punkt-verwechselt',
    course: ZUG,
    name: 'Andere Stelle der Kurve gewählt',
    wrongFormula: T`\text{Stelle verwechselt}`,
    why: {
      detailed: 'Prüfe, was an der gewählten Stelle geschieht: Endet dort die Hookesche Gerade, hat die Kurve dort einen höchsten Wert, oder hört sie dort auf? Vergleiche das mit dem, was die Frage beschreibt.',
      short: 'Was geschieht an der gewählten Stelle, und passt das zur Frage?',
    },
  },
  // ---------------------------------------------------------------- Bereiche der σ-ε-Kurve
  {
    id: 'wk-zv-bereich-einschnuerung',
    course: ZUG,
    name: 'Gleichmäßige Dehnung und Einschnürung verwechselt',
    wrongFormula: T`A_g \leftrightarrow \text{Einschnürung}`,
    why: {
      detailed: 'Gleichmäßige Dehnung und Einschnürung liegen auf verschiedenen Seiten des Maximums. Während sich die Probe gleichmäßig dehnt, verfestigt sie sich; schnürt sie sich an einer Stelle ein, wird der Querschnitt dort schnell kleiner. Prüfe: Steigt die Nennspannung im gewählten Bereich, oder fällt sie?',
      short: 'Verschiedene Seiten des Maximums: Steigt oder fällt die Spannung im Bereich?',
    },
  },
  {
    id: 'wk-zv-bereich-lueders',
    course: ZUG,
    name: 'Lüdersbereich und elastischer Bereich verwechselt',
    wrongFormula: T`\text{Lüdersbereich} \leftrightarrow \text{elastisch}`,
    why: {
      detailed: 'Elastischer Bereich und Lüdersbereich liegen beide am Anfang der Kurve, verhalten sich aber verschieden: Elastisch wachsen Spannung und Dehnung im gleichen Verhältnis, und alles geht beim Entlasten zurück; beim Fließen wächst nur die Dehnung, und sie bleibt. Prüfe, wie der gewählte Bereich verläuft.',
      short: 'Elastisch wachsen beide im gleichen Verhältnis; beim Fließen nur die Dehnung.',
    },
  },
  {
    id: 'wk-zv-bereich-verwechselt',
    course: ZUG,
    name: 'Bereiche der Kurve verwechselt',
    wrongFormula: T`\text{Bereich verwechselt}`,
    why: {
      detailed: 'Prüfe am gewählten Bereich: Steigt die Spannung, bleibt sie fast gleich oder fällt sie? Und geht die Dehnung dort beim Entlasten zurück oder bleibt sie? Vergleiche das mit dem, was die Frage beschreibt.',
      short: 'Steigt die Spannung, bleibt sie gleich oder fällt sie?',
    },
  },
  // ---------------------------------------------------------------- Kennwerte aus Messwerten (Schritt 4a-2a, generators/zugMesswerte.ts)
  {
    id: 'wk-zv-mw-untere',
    course: ZUG,
    name: 'Kraft der unteren statt der oberen Streckgrenze',
    wrongFormula: T`R_{eH} = \frac{F_{eL}}{S_0}`,
    why: {
      detailed: T`Gemessen sind zwei Kräfte an der Streckgrenze: die an der Spitze am Ende der Hookeschen Geraden und die, bei der die Probe danach fließt. Hier ist die falsche der beiden genommen. Zur oberen Streckgrenze $R_{eH}$ gehört die Kraft mit demselben Index, die höhere der beiden.`,
      short: T`Zu $R_{eH}$ gehört $F_{eH}$, die höhere der beiden Kräfte.`,
    },
  },
  {
    id: 'wk-zv-mw-hoechstkraft',
    course: ZUG,
    name: 'Streckgrenze aus der Höchstkraft',
    wrongFormula: T`R_{eH} = \frac{F_m}{S_0} \ \text{bzw.} \ R_{p0,2} = \frac{F_m}{S_0}`,
    why: {
      detailed: T`Die Höchstkraft $F_m$ gehört zur Zugfestigkeit $R_m$, dem Maximum der Kurve. Streckgrenze und Dehngrenze liegen früher auf der Kurve, und für sie ist eine eigene Kraft gemessen. Nimm die Kraft, die zu dem gesuchten Kennwert gehört.`,
      short: T`$F_m$ gehört zu $R_m$; Streck- und Dehngrenze haben ihre eigene Kraft.`,
    },
  },
  {
    id: 'wk-zv-mw-bruchkraft',
    course: ZUG,
    name: 'Kraft beim Bruch statt Höchstkraft',
    wrongFormula: T`R_m = \frac{F_\text{Bruch}}{S_0}`,
    why: {
      detailed: T`Die Zugfestigkeit $R_m$ gehört zur größten Kraft des Versuchs, der Höchstkraft $F_m$. Beim Bruch ist die Kraft schon wieder gefallen, weil sich die Probe vorher eingeschnürt hat. Mit der Kraft beim Bruch stimmt $R_m$ nicht, und auch ein Verhältnis mit $R_m$ stimmt dann nicht mehr.`,
      short: T`$R_m$ gehört zur Höchstkraft $F_m$, nicht zur Kraft beim Bruch.`,
    },
  },
  {
    id: 'wk-zv-mw-su',
    course: ZUG,
    name: T`$R_m$ auf den Querschnitt nach dem Bruch bezogen`,
    wrongFormula: T`R_m = \frac{F_m}{S_u}`,
    why: {
      detailed: T`Alle Spannungen der σ-ε-Kurve sind Nennspannungen: Kraft geteilt durch den Querschnitt $S_0$ vor dem Versuch. Der kleinste Querschnitt $S_u$ an der Bruchstelle entsteht erst nach der Höchstkraft, in der Einschnürung. Mit $S_u$ käme eine viel zu große Spannung heraus.`,
      short: T`Nennspannungen beziehen sich auf $S_0$, nicht auf $S_u$.`,
    },
  },
  {
    id: 'wk-zv-mw-streckkraft',
    course: ZUG,
    name: 'Zugfestigkeit aus der Kraft an der Streckgrenze',
    wrongFormula: T`R_m = \frac{F_{eH}}{S_0} \ \text{bzw.} \ \frac{F_{p0,2}}{S_0}`,
    why: {
      detailed: 'An der Streckgrenze bzw. Dehngrenze ist die Probe noch lange nicht am Ende; danach verfestigt sich der Werkstoff, und die Kraft steigt weiter. Die Zugfestigkeit gehört zur größten Kraft des ganzen Versuchs.',
      short: 'Die Zugfestigkeit gehört zur größten Kraft des Versuchs.',
    },
  },
  {
    id: 'wk-zv-mw-verh-untere',
    course: ZUG,
    name: T`$R_{eL}$ statt $R_{eH}$ im Streckgrenzenverhältnis`,
    wrongFormula: T`\frac{R_{eL}}{R_m}`,
    why: {
      detailed: T`Das Streckgrenzenverhältnis nimmt bei ausgeprägter Streckgrenze die obere Streckgrenze $R_{eH}$, den Beginn der bleibenden Verformung. Mit der unteren Streckgrenze wird das Verhältnis zu klein, und der Werkstoff wirkt besser umformbar, als er ist.`,
      short: T`Im Verhältnis steht $R_{eH}$, die obere Streckgrenze.`,
    },
  },
  {
    id: 'wk-zv-mw-verh-kehrwert',
    course: ZUG,
    name: 'Streckgrenzenverhältnis umgedreht',
    wrongFormula: T`\frac{R_m}{R_e}`,
    why: {
      detailed: 'Im Streckgrenzenverhältnis steht die Streckgrenze oben und die Zugfestigkeit unten. Weil die Streckgrenze immer unter der Zugfestigkeit liegt, ist es kleiner als 1. Ein Wert über 1 zeigt, dass der Bruch umgedreht ist.',
      short: 'Streckgrenze oben, Zugfestigkeit unten: Das Verhältnis ist kleiner als 1.',
    },
  },
  {
    id: 'wk-zv-mw-a-lu',
    course: ZUG,
    name: T`Verlängerung auf $L_u$ statt auf $L_0$ bezogen`,
    wrongFormula: T`A = \frac{L_u - L_0}{L_u}`,
    why: {
      detailed: T`Dehnungen beziehen die Verlängerung immer auf die Anfangslänge: Die Messlänge $L_0$ vor dem Versuch steht im Nenner, nicht die Länge $L_u$ nach dem Bruch. Mit $L_u$ im Nenner wird die Bruchdehnung zu klein.`,
      short: T`Im Nenner steht die Anfangslänge $L_0$.`,
    },
  },
  {
    id: 'wk-zv-mw-z-durchmesser',
    course: ZUG,
    name: 'Brucheinschnürung mit Durchmessern statt Flächen',
    wrongFormula: T`Z = \frac{d_0 - d_u}{d_0}`,
    why: {
      detailed: T`Die Brucheinschnürung vergleicht Querschnitte, also Flächen: $Z = \frac{S_0 - S_u}{S_0}$. Die Fläche wächst mit dem Quadrat des Durchmessers. Wer nur die Durchmesser vergleicht, bekommt einen zu kleinen Wert.`,
      short: 'Z vergleicht Flächen; die wachsen mit dem Quadrat des Durchmessers.',
    },
  },
  {
    id: 'wk-zv-mw-z-zahl',
    course: ZUG,
    name: 'Brucheinschnürung nicht in Prozent umgerechnet',
    wrongFormula: T`Z = \frac{S_0 - S_u}{S_0} = 0{,}6\,\%`,
    why: {
      detailed: T`$\frac{S_0 - S_u}{S_0}$ ergibt eine Zahl ohne Einheit. Gefragt war $Z$ in Prozent: Dafür wird die Zahl mit $100\,\%$ malgenommen. Ohne das steht vor dem Prozentzeichen ein hundertmal zu kleiner Wert.`,
      short: T`In Prozent: mal $100\,\%$.`,
    },
  },
  {
    id: 'wk-zv-mw-z-su',
    course: ZUG,
    name: T`Abnahme des Querschnitts auf $S_u$ bezogen`,
    wrongFormula: T`Z = \frac{S_0 - S_u}{S_u}`,
    why: {
      detailed: T`Die Brucheinschnürung bezieht die Abnahme des Querschnitts auf den Querschnitt vor dem Versuch, $S_0$, wie alle Kennwerte des Zugversuchs. Mit $S_u$ im Nenner kann $Z$ sogar über $100\,\%$ liegen, obwohl nie mehr als der ganze Querschnitt verschwinden kann.`,
      short: T`Im Nenner steht $S_0$; mehr als $100\,\%$ sind unmöglich.`,
    },
  },
  {
    id: 'wk-zv-mw-z-rest',
    course: ZUG,
    name: 'Restquerschnitt statt Abnahme',
    wrongFormula: T`Z = \frac{S_u}{S_0}`,
    why: {
      detailed: T`$\frac{S_u}{S_0}$ ist der Teil des Querschnitts, der an der Bruchstelle übrig bleibt. Die Brucheinschnürung fragt umgekehrt, um wie viel er abgenommen hat: Im Zähler steht die Differenz $S_0 - S_u$.`,
      short: T`Gesucht ist die Abnahme $S_0 - S_u$, nicht der Rest.`,
    },
  },
  // ---------------------------------------------------------------- Bleibende Dehnung (Schritt 4a-2a, Rechenschema 13)
  {
    id: 'wk-zv-bl-gesamt',
    course: ZUG,
    name: 'Gesamte und bleibende Dehnung gleichgesetzt',
    wrongFormula: T`\varepsilon_\text{bl} = \varepsilon_\text{ges}`,
    why: {
      detailed: T`Unter Last besteht die Dehnung aus einem bleibenden und einem elastischen Anteil. Beim Entlasten federt der elastische Anteil $\frac{\sigma}{E}$ zurück, parallel zur Hookeschen Geraden. Gesamte und bleibende Dehnung unterscheiden sich also um diesen Anteil; prüfe, welche der beiden hier gefragt oder gegeben ist.`,
      short: T`Gesamt und bleibend unterscheiden sich um $\frac{\sigma}{E}$.`,
    },
  },
  {
    id: 'wk-zv-bl-vorzeichen',
    course: ZUG,
    name: 'Elastischen Anteil falsch herum verrechnet',
    wrongFormula: T`\varepsilon_\text{bl} = \varepsilon_\text{ges} + \frac{\sigma}{E}`,
    why: {
      detailed: 'Die Gesamtdehnung unter Last ist die größere: Sie enthält den bleibenden und den elastischen Anteil. Beim Entlasten geht der elastische Anteil zurück, was bleibt, ist kleiner. Prüfe dein Ergebnis daran: Bleibend ist weniger als gesamt.',
      short: 'Gesamt ist immer mehr als bleibend.',
    },
  },
  {
    id: 'wk-zv-bl-elastisch',
    course: ZUG,
    name: 'Elastischen Anteil statt der gesuchten Dehnung angegeben',
    wrongFormula: T`\varepsilon_\text{bl} = \frac{\sigma}{E}`,
    why: {
      detailed: T`$\frac{\sigma}{E}$ ist nur der elastische Anteil, der beim Entlasten zurückfedert. Gefragt ist eine andere Dehnung; den elastischen Anteil braucht man nur, um sie aus der gegebenen zu rechnen.`,
      short: T`$\frac{\sigma}{E}$ ist nur der Teil, der zurückfedert.`,
    },
  },
  // ---------------------------------------------------------------- Kennwerte aus der Kurve ablesen (Schritt 4a-2b, generators/zugAblesen.ts)
  {
    id: 'wk-zv-ab-verzaehlt',
    course: ZUG,
    name: 'Rasterlinien falsch gezählt',
    wrongFormula: T`R_m = 550\,\mathrm{N/mm^2}\ \text{statt}\ 500\,\mathrm{N/mm^2}`,
    why: {
      detailed: 'Zwischen zwei beschrifteten Zahlen liegen weitere Rasterlinien. Bestimme zuerst, wie viel eine Linie wert ist: Abstand zweier beschrifteter Zahlen geteilt durch die Zahl der Zwischenräume. Zähle dann von der nächsten beschrifteten Zahl aus und prüfe, ob du an der richtigen Linie angekommen bist.',
      short: 'Wert einer Rasterlinie bestimmen, dann von der nächsten Zahl aus zählen.',
    },
  },
  {
    id: 'wk-zv-ab-ag-a',
    course: ZUG,
    name: 'Gleichmaßdehnung und Bruchdehnung verwechselt',
    wrongFormula: T`A = A_g`,
    why: {
      detailed: 'Gleichmaßdehnung und Bruchdehnung gehören zu zwei verschiedenen Stellen der Kurve: die eine zum Ende der gleichmäßigen Dehnung, die andere zum Ende der ganzen Kurve. Prüfe, von welcher Stelle aus du zur ε-Achse gegangen bist.',
      short: 'Zwei verschiedene Stellen der Kurve: Von welcher bist du zur Achse gegangen?',
    },
  },
  {
    id: 'wk-zv-ab-e-prozent',
    course: ZUG,
    name: T`Dehnung in Prozent in $E = \frac{\sigma}{\varepsilon}$ eingesetzt`,
    wrongFormula: T`E = \frac{210\,\mathrm{N/mm^2}}{0{,}1}`,
    why: {
      detailed: T`In $E = \frac{\sigma}{\varepsilon}$ steht die Dehnung als Zahl ohne Einheit. Eine Dehnung in Prozent wird vorher durch 100 geteilt: $0{,}1\,\% = 0{,}001$. Sonst kommt ein hundertmal zu kleiner E-Modul heraus.`,
      short: T`Prozent erst durch 100 teilen: $0{,}1\,\% = 0{,}001$.`,
    },
  },
  {
    id: 'wk-zv-ab-plus02',
    course: ZUG,
    name: T`0,2 % bleibende Dehnung bei ausgeprägter Streckgrenze dazugezählt`,
    wrongFormula: T`\varepsilon = 0{,}2\,\% + \frac{R_{eH}}{E}`,
    why: {
      detailed: T`Die 0,2 % gehören zur Dehngrenze $R_{p0,2}$ von Kurven ohne ausgeprägte Streckgrenze. Bei ausgeprägter Streckgrenze endet die Hookesche Gerade an der Spitze $R_{eH}$: Bis dorthin verformt sich die Probe nur elastisch, bleibend ist noch nichts.`,
      short: T`Bis zur Spitze $R_{eH}$ ist alles elastisch.`,
    },
  },
  // ---------------------------------------------------------------- Teile der Maschine (Schritt 4a-2c, generators/zugMaschine.ts)
  {
    id: 'wk-zv-ma-traverse',
    course: ZUG,
    name: 'Fahrtraverse und untere Traverse verwechselt',
    wrongFormula: T`\text{Fahrtraverse} \leftrightarrow \text{untere Traverse}`,
    why: {
      detailed: T`Die Maschine hat zwei Querbalken zwischen den Säulen, aber nur einer bewegt sich, angetrieben vom Motor; der andere sitzt fest und hält das andere Ende der Probe. Überlege, welcher der beiden fährt.`,
      short: T`Nur ein Querbalken fährt, der andere ist fest.`,
    },
  },
  {
    id: 'wk-zv-ma-kraft-weg',
    course: ZUG,
    name: 'Kraftmesszelle und Extensometer verwechselt',
    wrongFormula: T`\text{Kraftmesszelle misst}\ \Delta L`,
    why: {
      detailed: T`Die Maschine misst zwei Größen mit zwei Geräten: die Kraft $F$ und die Verlängerung $\Delta L$. Überlege bei jedem Gerät, was es dafür erfassen muss: die ganze Zugkraft oder den Abstand zweier Punkte auf der Probe.`,
      short: T`Ein Gerät für $F$, eines für $\Delta L$.`,
    },
  },
  {
    id: 'wk-zv-ma-spannzeug',
    course: ZUG,
    name: 'Spannzeug mit einem Messgerät verwechselt',
    wrongFormula: T`\text{Spannzeug misst}\ F`,
    why: {
      detailed: T`Das Spannzeug misst nichts, es klemmt die Probe nur fest. Gemessen wird mit eigenen Geräten. Überlege, welches Teil die Probe hält und welches etwas misst.`,
      short: T`Das Spannzeug hält nur fest.`,
    },
  },
  {
    id: 'wk-zv-ma-rahmen',
    course: ZUG,
    name: 'Lastrahmen mit einer Traverse verwechselt',
    wrongFormula: T`\text{Lastrahmen} \leftrightarrow \text{Traverse}`,
    why: {
      detailed: T`Der Lastrahmen ist das ganze tragende Gestell, das die Prüfkraft aufnimmt; die Traversen sind nur einzelne Querbalken darin, an denen die Probe hängt. Überlege, ob die Stelle ein ganzes Gestell oder einen einzelnen Balken zeigt.`,
      short: T`Lastrahmen: ganzes Gestell; Traverse: ein Querbalken.`,
    },
  },
  {
    id: 'wk-zv-ma-antrieb',
    course: ZUG,
    name: 'Motor und Steuerung verwechselt',
    wrongFormula: T`\text{Motor} \leftrightarrow \text{Steuerung}`,
    why: {
      detailed: T`Der Motor ist der Antrieb, der die Traverse bewegt; die Steuerung ist die Elektronik, die ihn regelt. Überlege, welches Teil bewegt und welches nur sagt, wie.`,
      short: T`Der Motor bewegt, die Steuerung regelt ihn.`,
    },
  },
  {
    id: 'wk-zv-ma-bedienung',
    course: ZUG,
    name: 'Steuerung, Software und Handbedienung verwechselt',
    wrongFormula: T`\text{Software} \leftrightarrow \text{Handbedienung}`,
    why: {
      detailed: T`Steuerung, Software und Handbedienung bedienen alle die Maschine, aber jedes anders: Eines regelt den Antrieb, eines zeichnet auf und wertet aus, mit einem fährt man die Traverse beim Einrichten von Hand. Überlege, welches Teil welche dieser Aufgaben hat.`,
      short: T`Regeln, auswerten, von Hand fahren: Welches Teil macht was?`,
    },
  },
  {
    id: 'wk-zv-ma-verwechselt',
    course: ZUG,
    name: 'Teile der Maschine verwechselt',
    wrongFormula: T`\text{Teil A} \leftrightarrow \text{Teil B}`,
    why: {
      detailed: T`Frage bei jedem Teil: Was tut es im Versuch, und wo muss es dafür sitzen? Gehe die Teile einzeln durch, statt nach dem Aussehen zu raten.`,
      short: T`Aufgabe und Lage jedes Teils prüfen.`,
    },
  },
]
