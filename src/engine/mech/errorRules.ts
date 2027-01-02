import type { Explanation } from '../explain/texts.ts'
import { TRUSS_ERROR_RULES } from './trussErrorRules.ts'

// Typische Fehler der Technischen Mechanik (M11, Liste in docs/PLAN-M11.md, „Typische Fehler“). Vorsilbe „tm-“. Der Text
// nennt den Fehler und die Regel, verrät aber nicht das Ergebnis des Schritts. Längen in m, Kräfte in kN.

export type MechErrorRule = {
  readonly id: string
  // kurzer Name (Text mit Formeln)
  readonly name: string
  // Katalogbeispiel als Formel (LaTeX)
  readonly wrongFormula: string
  readonly why: Explanation
}

const T = String.raw

export const MECH_ERROR_RULES: readonly MechErrorRule[] = [
  // ---------------------------------------------------------------- Gleichung wählen
  {
    id: 'tm-zwei-unbekannte',
    name: 'Gleichung mit mehreren Unbekannten gewählt',
    wrongFormula: T`\sum F_y = 0\colon\ F_{Ay} + F_B - 8 = 0`,
    why: {
      detailed: T`In dieser Gleichung stehen **mehrere** Unbekannte. Allein liefert sie keine davon. Nimm eine Momentengleichung um den Punkt, durch den die **anderen** Unbekannten gehen: Ihre Hebelarme sind null, und übrig bleibt nur die gesuchte Kraft.`,
      short: 'Mehrere Unbekannte in einer Gleichung.',
    },
  },
  {
    id: 'tm-faellt-heraus',
    name: 'Momentenpunkt auf der gesuchten Kraft',
    wrongFormula: T`\sum M^{(B)} = 0\ \text{für}\ F_B`,
    why: {
      detailed: T`Die gesuchte Kraft greift **in diesem Punkt** an. Ihr Hebelarm ist null, sie fällt aus der Momentengleichung heraus. Der Momentenpunkt gehört dorthin, wo die **anderen** Unbekannten angreifen.`,
      short: 'Um ihren eigenen Angriffspunkt fällt die Kraft heraus.',
    },
  },
  {
    id: 'tm-kommt-nicht-vor',
    name: 'Gleichung, in der die gesuchte Größe nicht vorkommt',
    wrongFormula: T`\sum F_x = 0\ \text{für}\ F_B`,
    why: {
      detailed: T`Die gesuchte Größe kommt in dieser Gleichung gar nicht vor: Eine senkrechte Kraft hat keinen waagrechten Anteil, und ein Moment steht in keiner Kraftgleichung. Momente stehen nur in Momentengleichungen.`,
      short: 'Die gesuchte Größe steht nicht in dieser Gleichung.',
    },
  },
  // ---------------------------------------------------------------- Momentengleichung
  {
    id: 'tm-drehsinn',
    name: 'Drehsinn vergessen',
    wrongFormula: T`\sum M^{(A)}\colon\ 6\,F_B - 2\cdot 4 + 6 = 0`,
    why: {
      detailed: T`Jedes Moment bekommt sein Vorzeichen aus dem **Drehsinn** um den Momentenpunkt: gegen den Uhrzeigersinn positiv, im Uhrzeigersinn negativ. Eine Kraft nach unten **rechts** vom Punkt dreht im Uhrzeigersinn, **links** davon gegen ihn. Ein Einzelmoment zählt mit seinem eigenen Drehsinn.`,
      short: 'Vorzeichen aus dem Drehsinn: gegen den Uhrzeigersinn positiv.',
    },
  },
  {
    id: 'tm-hebelarm',
    name: 'Hebelarm vom falschen Punkt gemessen',
    wrongFormula: T`\sum M^{(A)}\colon\ 6\,F_B - 4\cdot 4 = 0\ \text{(Abstand zu B)}`,
    why: {
      detailed: T`Der Hebelarm ist der **senkrechte Abstand** der Wirkungslinie zum **Momentenpunkt**, hier also der Abstand zu dem Punkt, um den du rechnest, nicht zum anderen Lager oder die ganze Balkenlänge. Lies ihn an der Maßkette ab.`,
      short: 'Hebelarm zum Momentenpunkt messen.',
    },
  },
  {
    id: 'tm-ohne-hebelarm',
    name: 'Kraft ohne Hebelarm ins Moment genommen',
    wrongFormula: T`\sum M^{(A)}\colon\ M_A - 6 = 0\ \text{statt}\ M_A - 4\cdot 6 = 0`,
    why: {
      detailed: T`Eine Kraft ist noch kein Moment. Ihr Moment um den Momentenpunkt ist Kraft **mal Hebelarm**, dem senkrechten Abstand ihrer Wirkungslinie zum Punkt. Die Einheit hilft: In einer Momentengleichung ist jedes Glied ein Moment, also Kraft mal Länge (etwa kN·m), eine Kraft allein ist keins.`,
      short: 'Moment ist Kraft mal Hebelarm.',
    },
  },
  {
    id: 'tm-nicht-zerlegt',
    name: 'Schräge Kraft nicht zerlegt',
    wrongFormula: T`\sum M^{(A)}\colon\ 6\,F_B - 4\cdot 5 = 0\ \text{statt}\ 4\cdot 4`,
    why: {
      detailed: T`Eine schräge Kraft steht nie mit ihrem ganzen Betrag in einer Gleichung, sondern mit ihren **Anteilen**: In $\sum F_y$ zählt der senkrechte Anteil, in $\sum F_x$ der waagrechte, und in der Momentengleichung jeder Anteil mit seinem eigenen Hebelarm. Am waagrechten Balken liegt der waagrechte Anteil auf der Balkenachse und hat um jeden Punkt der Achse den Hebelarm null. Zerlege die Kraft zuerst: mit dem Steigungsdreieck (waagrechte Seite $h$, senkrechte Seite $v$) $F_x = F\frac{h}{\sqrt{h^2+v^2}}$, $F_y = F\frac{v}{\sqrt{h^2+v^2}}$, mit einem Winkel $\alpha$ zur Waagrechten $F_x = F\cos\alpha$, $F_y = F\sin\alpha$.`,
      short: 'Erst zerlegen: In die Gleichung kommt der passende Anteil.',
    },
  },
  {
    id: 'tm-moment-mal-abstand',
    name: 'Einzelmoment mit einem Abstand malgenommen',
    wrongFormula: T`\sum M^{(A)}\colon\ 6\,F_B - 5\cdot 6 = 0`,
    why: {
      detailed: T`Ein Einzelmoment ist schon ein Moment (ein Kräftepaar). Es zählt um **jeden** Punkt gleich, nur mit seinem Drehsinn, ohne Hebelarm. Wo es am Balken sitzt, ist für die Lagerkräfte egal.`,
      short: 'Ein Einzelmoment hat keinen Hebelarm.',
    },
  },
  {
    id: 'tm-einspannung-ohne-moment',
    name: 'Einspannmoment vergessen',
    wrongFormula: T`\sum M^{(A)}\colon\ -2\cdot 4 = 0`,
    why: {
      detailed: T`Eine Einspannung hält den Balken nicht nur fest, sie verhindert auch das Drehen: Sie überträgt zwei Kräfte **und ein Moment**, das Einspannmoment (Wertigkeit 3). Ohne das Einspannmoment könnte die Momentengleichung gar nicht aufgehen.`,
      short: 'Die Einspannung überträgt auch ein Moment.',
    },
  },
  // ---------------------------------------------------------------- Auflösen
  {
    id: 'tm-aufloesen',
    name: 'Vorzeichen beim Auflösen',
    wrongFormula: T`6\,F_B - 30 = 0\ \Rightarrow\ F_B = -5`,
    why: {
      detailed: T`Bringe die bekannten Glieder mit **umgekehrtem Vorzeichen** auf die andere Seite und teile dann durch die Zahl vor der Unbekannten (mit ihrem Vorzeichen). Ein Vorzeichenfehler dreht die Kraft um. Prüfe mit einer zweiten Gleichung.`,
      short: 'Beim Rüberbringen das Vorzeichen wechseln.',
    },
  },
  {
    id: 'tm-nicht-geteilt',
    name: 'Nicht durch den Hebelarm geteilt',
    wrongFormula: T`6\,F_B = 30\ \Rightarrow\ F_B = 30`,
    why: {
      detailed: T`Vor der Unbekannten steht ihr Hebelarm. Erst wenn du durch ihn teilst, steht die Kraft allein da. Die Einheit hilft: Links steht ein Moment (Kraft mal Länge, etwa kN·m), die gesuchte Kraft hat die Einheit einer Kraft.`,
      short: 'Durch den Hebelarm teilen.',
    },
  },
  // ---------------------------------------------------------------- Kräftegleichungen
  {
    id: 'tm-fy-vorzeichen',
    name: 'Bekannte Lagerkraft mit falschem Vorzeichen eingesetzt',
    wrongFormula: T`\sum F_y\colon\ F_{Ay} - F_B - 8 = 0`,
    why: {
      detailed: T`Jede Lagerkraft steht in der Summe mit dem Vorzeichen ihrer **angenommenen** Richtung: Festlager und Loslager am waagrechten Balken in positiver Achsrichtung, also mit Plus, eine schräge Lagerkraft mit den Vorzeichen ihrer Anteile. Eingesetzt wird ihr Ergebnis **mit** seinem Vorzeichen. Lasten nach unten zählen negativ.`,
      short: 'Angenommene Richtung in der Summe, Ergebnis mit Vorzeichen einsetzen.',
    },
  },
  {
    id: 'tm-last-vergessen',
    name: 'Eine Last in der Summe vergessen',
    wrongFormula: T`\sum F_y\colon\ F_{Ay} + 5 - 4 = 0\ \text{(eine Last fehlt)}`,
    why: {
      detailed: T`In die Kraftsumme gehört **jede** Kraft, die auf das freigeschnittene Teil wirkt: alle Lasten (eine Streckenlast mit ihrer Ersatzkraft, eine schräge Kraft mit ihrem Anteil in dieser Richtung) und alle Lagerkräfte. Geh das Bild von links nach rechts durch.`,
      short: 'Jede Kraft am Teil gehört in die Summe.',
    },
  },
  {
    id: 'tm-fx-vergessen',
    name: 'Waagrechten Anteil vergessen',
    wrongFormula: T`F_{Ax} = 0\ \text{trotz schräger Kraft}`,
    why: {
      detailed: T`Eine schräge Kraft hat einen **waagrechten** Anteil, und der gehört in $\sum F_x$. Aufnehmen müssen ihn die Lager, die waagrechte Kräfte übertragen: das Festlager oder die Einspannung, dazu ein schräges Lager mit seinem waagrechten Anteil (ein Loslager auf waagrechtem Boden überträgt nur eine senkrechte Kraft). Fehlt der Anteil in der Summe, stimmt die waagrechte Lagerkraft nicht.`,
      short: 'Der waagrechte Anteil gehört in die Summe der waagrechten Kräfte.',
    },
  },
  {
    id: 'tm-komponenten-vertauscht',
    name: 'Waagrechten und senkrechten Anteil vertauscht',
    wrongFormula: T`F_x = 4\,\mathrm{kN},\ F_y = 3\,\mathrm{kN}\ \text{bei}\ h = 3,\ v = 4,\ F = 5\,\mathrm{kN}`,
    why: {
      detailed: T`Im Steigungsdreieck gehört die **waagrechte** Seite zum waagrechten Anteil und die **senkrechte** Seite zum senkrechten. Mit Winkeln heißt derselbe Fehler „sin und cos vertauscht“: Er passiert, wenn der Winkel zu einer anderen Achse gemessen ist, als man denkt.`,
      short: 'Waagrechte Seite gehört zum waagrechten Anteil.',
    },
  },
  // ---------------------------------------------------------------- Streckenlast
  {
    id: 'tm-strecke-q0',
    name: 'Streckenlast $q_0$ als Kraft genommen',
    wrongFormula: T`F_q = q_0 = 2\,\mathrm{kN}`,
    why: {
      detailed: T`$q_0$ ist eine Kraft **je Länge** (etwa kN/m), noch keine Kraft. Die Ersatzkraft ist die **Fläche** unter der Last: beim Rechteck Höhe $q_0$ mal belasteter Länge, beim Dreieck die Hälfte davon.`,
      short: 'Ersatzkraft = Fläche unter der Last.',
    },
  },
  {
    id: 'tm-strecke-ort',
    name: 'Ersatzkraft am Rand der Streckenlast angesetzt',
    wrongFormula: T`F_q\ \text{am Anfang der Last statt in der Mitte}`,
    why: {
      detailed: T`Die Ersatzkraft greift im **Schwerpunkt** der Lastfläche an: beim Rechteck in der Mitte der belasteten Länge, beim Dreieck ein Drittel der Länge vom hohen Ende entfernt.`,
      short: 'Angriff im Schwerpunkt der Lastfläche.',
    },
  },
  {
    id: 'tm-dreieck-voll',
    name: 'Dreieckslast wie ein Rechteck gerechnet',
    wrongFormula: T`F_q = q_0\,l\ \text{statt}\ \tfrac{1}{2}\,q_0\,l`,
    why: {
      detailed: T`Unter einer Dreieckslast liegt ein **Dreieck**: Seine Fläche ist nur halb so groß wie die des Rechtecks mit derselben Höhe $q_0$: Ersatzkraft die Hälfte von Höhe mal belasteter Länge.`,
      short: 'Dreieck: halbe Fläche.',
    },
  },
  {
    id: 'tm-dreieck-mitte',
    name: 'Dreieckslast in der Mitte angesetzt',
    wrongFormula: T`x_q = \tfrac{l}{2}\ \text{beim Dreieck}`,
    why: {
      detailed: T`Beim Dreieck liegt der Schwerpunkt nicht in der Mitte, sondern näher am **hohen** Ende: ein Drittel der Länge vom hohen Ende, zwei Drittel vom spitzen Ende.`,
      short: 'Dreieck: ein Drittel vom hohen Ende.',
    },
  },
  {
    id: 'tm-dreieck-seite',
    name: 'Drittel vom falschen Ende gemessen',
    wrongFormula: T`x_q\ \text{ein Drittel vom spitzen Ende}`,
    why: {
      detailed: T`Der Schwerpunkt liegt dort, wo **mehr** Last ist: ein Drittel der Länge vom **hohen** Ende, also zwei Drittel vom spitzen Ende entfernt.`,
      short: 'Ein Drittel vom hohen, nicht vom spitzen Ende.',
    },
  },
  // ---------------------------------------------------------------- Stufe 4: schräge Lager, Seile, Winkel und Rahmen (Schritt 1b-1)
  {
    id: 'tm-lager-senkrecht',
    name: 'Kraft eines schrägen Lagers senkrecht angesetzt',
    wrongFormula: T`\sum M^{(A)}\colon\ 4\,F_B - 3\cdot 6 = 0\ \text{statt}\ 4\,F_B\cos 30^\circ - 3\cdot 6 = 0`,
    why: {
      detailed: T`Ein Loslager überträgt nur eine Kraft **senkrecht zu seiner Gleitfläche**, eine Pendelstütze und ein Seil nur eine Kraft **längs** ihrer Richtung. Ist die Gleitfläche, die Stütze oder das Seil geneigt, ist auch die Lagerkraft schräg: Zerlege sie mit dem Winkel bzw. dem Steigungsdreieck aus dem Bild in ihre Anteile und setze in jede Gleichung den passenden Anteil ein, in die Momentengleichung jeden mit seinem eigenen Hebelarm.`,
      short: 'Die Lagerkraft ist schräg: erst zerlegen.',
    },
  },
  {
    id: 'tm-waagrecht-ohne-moment',
    name: 'Waagrechten Anteil ohne Moment angesetzt',
    wrongFormula: T`\sum M^{(A)}\colon\ 4\,F_B - 2\cdot 6 = 0\ \text{(waagrechte Last in 3 m Höhe fehlt)}`,
    why: {
      detailed: T`Am Winkel oder am Rahmen greifen Kräfte **über oder unter** dem Momentenpunkt an. Dann hat auch ein waagrechter Anteil einen Hebelarm: den senkrechten Abstand seiner Wirkungslinie vom Punkt, also den Höhenunterschied. Sein Moment um den Momentenpunkt $P$ ist $-(y - y_P)\,F_x$; eine Kraft nach rechts **über** dem Punkt dreht im Uhrzeigersinn.`,
      short: 'Auch ein waagrechter Anteil hat einen Hebelarm: die Höhe.',
    },
  },
  {
    id: 'tm-hebelarm-schraeg',
    name: 'Hebelarm schräg gemessen',
    wrongFormula: T`M^{(A)} = -3{,}61\cdot 6\ \text{statt}\ -3\cdot 6`,
    why: {
      detailed: T`Der Hebelarm ist der **senkrechte** Abstand der Wirkungslinie vom Momentenpunkt, nicht die schräge Verbindung vom Punkt zum Angriffspunkt. Für einen senkrechten Anteil ist das der waagrechte Abstand, für einen waagrechten Anteil der Höhenunterschied. Beide liest du an den Maßketten ab.`,
      short: 'Hebelarm senkrecht zur Wirkungslinie messen.',
    },
  },
  {
    id: 'tm-seil-umlenkung',
    name: 'Gewicht am Seil senkrecht am Tragwerk angesetzt',
    wrongFormula: T`G\ \text{senkrecht nach unten am Tragwerk statt in Seilrichtung}`,
    why: {
      detailed: T`Eine feste, reibungsfreie Rolle lenkt das Seil nur um: Die Seilkraft ist auf beiden Seiten gleich groß ($S = G$), wirkt am Tragwerk aber **in Richtung des Seils**, zur Rolle hin, nicht senkrecht nach unten. Schneide das Seil am Tragwerk durch und setze dort $G$ in Seilrichtung an, mit beiden Anteilen.`,
      short: 'Am Tragwerk zieht das Seil in Seilrichtung.',
    },
  },
  {
    id: 'tm-betrag-summe',
    name: 'Anteile addiert statt mit Pythagoras',
    wrongFormula: T`F = \lvert F_x\rvert + \lvert F_y\rvert`,
    why: {
      detailed: T`Die Anteile $F_x$ und $F_y$ einer Lagerkraft stehen **senkrecht** aufeinander. Die ganze Kraft ist die Diagonale des Rechtecks aus beiden, ihr Betrag kommt aus dem Satz des Pythagoras: $F = \sqrt{F_x^2 + F_y^2}$. Er ist immer kleiner als die Summe der Beträge.`,
      short: 'Betrag mit Pythagoras, nicht als Summe.',
    },
  },
  {
    id: 'tm-winkel-vertauscht',
    name: 'Winkel zur falschen Achse',
    wrongFormula: T`\tan\alpha' = \frac{\lvert F_x\rvert}{\lvert F_y\rvert}`,
    why: {
      detailed: T`Der Winkel $\alpha$ wird von der **waagrechten** $x$-Achse aus gemessen. Im Dreieck aus den Anteilen liegt ihm der senkrechte Anteil gegenüber: $\tan\alpha' = \frac{\lvert F_y\rvert}{\lvert F_x\rvert}$. Mit dem Kehrwert bekommst du den Winkel zur Senkrechten.`,
      short: 'Gegenkathete ist der senkrechte Anteil.',
    },
  },
  {
    id: 'tm-winkel-quadrant',
    name: 'Quadrant nicht beachtet',
    wrongFormula: T`\alpha = \alpha'\ \text{obwohl}\ F_x < 0`,
    why: {
      detailed: T`Mit $\arctan$ bekommst du nur den spitzen Winkel $\alpha'$ zur $x$-Achse. In welchem Viertel (Quadranten) die Kraft liegt, sagen die **Vorzeichen** ihrer Anteile: links oben $\alpha = 180^\circ - \alpha'$, links unten $180^\circ + \alpha'$, rechts unten $360^\circ - \alpha'$. Eine kleine Skizze der beiden Anteile zeigt die Richtung.`,
      short: 'Den Quadranten aus den Vorzeichen der Anteile bestimmen.',
    },
  },
  // ---------------------------------------------------------------- Probe
  {
    id: 'tm-probe-gleiche',
    name: 'Probe mit einer schon benutzten Gleichung',
    wrongFormula: T`\text{Probe mit}\ \sum M^{(A)} = 0`,
    why: {
      detailed: T`Eine Gleichung, aus der du schon ein Ergebnis gerechnet hast, geht mit diesem Ergebnis immer auf. Eine echte Probe braucht eine **neue** Gleichung, zum Beispiel eine Momentengleichung um einen anderen Punkt.`,
      short: 'Probe mit einer neuen Gleichung.',
    },
  },
  // ---------------------------------------------------------------- Stufe 5: mit Buchstaben, Grenzfall, Überlagern (Schritt 1b-2c)
  {
    id: 'tm-einheit',
    name: 'Einheiten passen nicht zusammen',
    wrongFormula: T`F_B = \tfrac{3}{4}F + \tfrac{1}{2}q_0`,
    why: {
      detailed: T`Mach die **Einheitenprobe**: In einer Kraft hat jedes Glied die Einheit einer Kraft, also $F$, $q_0$ **mal** einer Länge ($q_0\,a$) und $M_0$ **durch** eine Länge ($\frac{M_0}{a}$). In einem Moment kommt in jedem Glied eine Länge dazu ($F a$, $q_0\,a^2$, $M_0$). Passt ein Glied nicht, fehlt irgendwo ein Hebelarm oder eine Länge, oder es steht eine zu viel.`,
      short: 'Einheitenprobe: Jedes Glied muss dieselbe Einheit haben.',
    },
  },
  {
    id: 'tm-abheben-vorzeichen',
    name: 'Bedingung falsch herum: Ein Auflager drückt, ein Seil zieht',
    wrongFormula: T`F_B \le 0`,
    why: {
      detailed: T`Die Lagerkraft ist so angesetzt, wie das Lager wirken kann: Ein Loslager, auf dem das Tragwerk nur aufliegt, **drückt** dagegen, ein Seil **zieht**. Ein negatives Ergebnis hieße: Das Lager müsste ziehen bzw. das Seil drücken. Das kann es nicht, das Tragwerk hebt ab bzw. das Seil wird schlaff. Solange es aufliegt bzw. gespannt ist, darf die Lagerkraft also nicht negativ werden.`,
      short: 'Ein Auflager kann nur drücken, ein Seil nur ziehen.',
    },
  },
  {
    id: 'tm-grenze-anderes-lager',
    name: 'Bedingung am falschen Lager',
    wrongFormula: T`F_{Ay} \ge 0`,
    why: {
      detailed: T`Das Festlager hält das Tragwerk in **jede** Richtung, auch nach unten: Für seine Kräfte gibt es keine Bedingung, sie dürfen jedes Vorzeichen haben. Abheben kann nur das Lager, das nur drücken kann, und schlaff werden nur ein Seil. Stelle die Bedingung für dessen Kraft auf.`,
      short: 'Das Festlager hält in jede Richtung.',
    },
  },
  {
    id: 'tm-grenze-umgedreht',
    name: 'Ungleichung falsch herum aufgelöst',
    wrongFormula: T`F \ge 3q_0\,a\ \text{statt}\ F \le 3q_0\,a`,
    why: {
      detailed: T`Teilst du eine Ungleichung durch eine **negative** Zahl, dreht sich das Zeichen um. Prüfe es am Bild: Hebt eine größere Last das Tragwerk eher ab, darf sie **höchstens** so groß sein ($\le$). Drückt sie es auf das Lager, muss sie **mindestens** so groß sein ($\ge$).`,
      short: 'Beim Teilen durch eine negative Zahl dreht sich das Zeichen um.',
    },
  },
  {
    id: 'tm-lastfall-vergessen',
    name: 'Einen Lastfall beim Überlagern vergessen',
    wrongFormula: T`F_B = F_B\,\text{(Lastfall 1)}`,
    why: {
      detailed: T`Beim Überlagern zählen **alle** Lastfälle: Die Lagerkraft unter allen Lasten ist die Summe der Lagerkräfte der einzelnen Lastfälle. Das gilt, weil die Gleichgewichtsbedingungen in den Lasten linear sind.`,
      short: 'Alle Lastfälle addieren.',
    },
  },
  {
    id: 'tm-lastfall-vorzeichen',
    name: 'Lastfälle mit falschem Vorzeichen überlagert',
    wrongFormula: T`F_B = F_B\,\text{(Lastfall 1)} - F_B\,\text{(Lastfall 2)}`,
    why: {
      detailed: T`Die Ergebnisse der Lastfälle werden **addiert**, jedes mit seinem eigenen Vorzeichen. Zeigt eine Lagerkraft in einem Lastfall andersherum, steckt das Minus schon in ihrem Ergebnis; abziehen darfst du nichts.`,
      short: 'Lastfälle addieren, nicht abziehen.',
    },
  },
  // ---------------------------------------------------------------- Freischneiden (Schritt 2a): falsche Freikörperbilder
  {
    id: 'tm-frei-zwei',
    name: 'Einwertiges Lager mit zwei Kräften freigeschnitten',
    wrongFormula: T`\text{Loslager in } B\colon\ F_{Bx},\ F_{By}`,
    why: {
      detailed: T`Loslager, Pendelstütze, Seil, Feder und glatte Berührung sind **einwertig**: Sie übertragen nur **eine** Kraft, und ihre Wirkungslinie steht fest (senkrecht zur Gleitfläche bzw. zur Berührfläche oder längs der Stütze, des Seils, der Feder). Eine Kraft in beliebiger Richtung (mit zwei Anteilen) überträgt erst ein Festlager.`,
      short: 'Einwertig: nur eine Kraft mit fester Wirkungslinie.',
    },
  },
  {
    id: 'tm-frei-richtung',
    name: 'Lagerkraft in der falschen Richtung angesetzt',
    wrongFormula: T`\text{Loslager: } F_B\ \text{längs der Gleitfläche}`,
    why: {
      detailed: T`Die Wirkungslinie der einen Kraft gibt das Lager vor: Ein Loslager wirkt **senkrecht zu seiner Gleitfläche**, eine glatte Fläche drückt **senkrecht zur Berührfläche**, eine Pendelstütze, ein Seil und eine Feder wirken **längs** ihrer Richtung. Ist die Fläche oder die Stütze geneigt, ist es auch die Kraft: nicht einfach senkrecht, waagrecht oder quer ansetzen.`,
      short: 'Senkrecht zur Fläche bzw. längs der Stütze.',
    },
  },
  {
    id: 'tm-frei-ecke',
    name: 'An Ecke oder Kante senkrecht zum falschen Teil',
    wrongFormula: T`\text{Ecke an der Wand: } F_B \perp \text{Balken}`,
    why: {
      detailed: T`Liegt eine **Ecke** an einer glatten Fläche an, steht die Kraft **senkrecht zur Fläche**, ganz gleich, wie schräg das Teil steht. Liegt das Teil dagegen auf einer **Kante**, ist das Teil selbst die Berührfläche: Dann steht die Kraft **senkrecht zum Teil**.`,
      short: 'Senkrecht zu der Fläche, nicht zur Ecke.',
    },
  },
  {
    id: 'tm-frei-seil-druck',
    name: 'Seil auf Druck angesetzt',
    wrongFormula: T`S\ \text{drückt auf den Balken}`,
    why: {
      detailed: T`Ein Seil kann nur **ziehen**: Seine Kraft zeigt vom Teil weg das Seil entlang, zur Aufhängung, zur Rolle bzw. zum anderen Teil hin. Ein Pfeil, der auf das Teil drückt, hieße, das Seil schiebt; ein Seil würde dabei schlaff. Das gilt auch für ein Seil über eine Rolle und für ein Seil zwischen zwei Teilen.`,
      short: 'Ein Seil zieht nur.',
    },
  },
  {
    id: 'tm-frei-eigene',
    name: 'Kraft eingezeichnet, die das Teil selbst ausübt',
    wrongFormula: T`F_B\ \text{zeigt in die Unterlage hinein}`,
    why: {
      detailed: T`Ins Freikörperbild gehören nur Kräfte, die **auf** das Teil wirken. Ein Pfeil in die Unterlage hinein ist die Kraft, mit der das Teil auf die Unterlage drückt: Sie wirkt auf die Unterlage. Die Unterlage drückt gegengleich zurück, also aus ihrer Fläche heraus gegen das Teil. Ebenso an der Berührstelle zweier Teile: Das andere Teil drückt auf dieses Teil, nicht umgekehrt.`,
      short: 'Nur Kräfte, die auf das Teil wirken.',
    },
  },
  {
    id: 'tm-frei-vergessen',
    name: 'Kraft im Freikörperbild vergessen',
    wrongFormula: T`\text{Festlager in } A\colon\ \text{nur } F_{Ay}`,
    why: {
      detailed: T`Im Freikörperbild fehlt etwas: eine Last oder eine Kraft bzw. ein Moment eines Lagers. Jede Last bleibt stehen, und jedes Lager wird durch **alle** Kräfte und Momente ersetzt, die es übertragen kann, auch wenn eine davon später null herauskommt.`,
      short: 'Alle Lasten und alle Lagergrößen gehören ins Bild.',
    },
  },
  {
    id: 'tm-frei-einspannung',
    name: 'Einspannung ohne Moment freigeschnitten',
    wrongFormula: T`\text{Einspannung in } A\colon\ F_{Ax},\ F_{Ay}`,
    why: {
      detailed: T`Die Einspannung verhindert auch das **Drehen**: Sie überträgt zwei Kräfte **und** das Einspannmoment (Wertigkeit 3). Ohne das Moment könnte sich das Teil um den Punkt der Einspannung drehen.`,
      short: 'Zur Einspannung gehört ein Moment.',
    },
  },
  {
    id: 'tm-frei-moment',
    name: 'Moment an einem drehbaren Lager angesetzt',
    wrongFormula: T`\text{Festlager in } A\colon\ F_{Ax},\ F_{Ay},\ M_A`,
    why: {
      detailed: T`Festlager, Loslager, Pendelstütze, Seil, Feder und glatte Berührung lassen das Teil **drehen**: Sie übertragen **kein Moment**. Ein Moment überträgt nur ein Lager, das das Drehen verhindert, wie die Einspannung.`,
      short: 'Kein Moment, wo sich das Teil drehen kann.',
    },
  },
  {
    id: 'tm-frei-lager-bleibt',
    name: 'Lager im Freikörperbild stehen gelassen',
    wrongFormula: T`\text{Loslager und } F_B\ \text{zugleich im Bild}`,
    why: {
      detailed: T`Freischneiden heißt: das Lager **entfernen** und durch seine Kräfte ersetzen. Bleibt das Lager im Bild stehen, steckt seine Wirkung doppelt darin, einmal als Lager und einmal als Kraft. Im Freikörperbild steht das Teil frei, nur mit seinen Lasten und den Lagerkräften.`,
      short: 'Lager weg, Kräfte hin.',
    },
  },
  {
    id: 'tm-frei-wertigkeit',
    name: 'Wertigkeit falsch gezählt',
    wrongFormula: T`\text{Loslager: Wertigkeit } 2`,
    why: {
      detailed: T`Die Wertigkeit zählt, was das Lager überträgt: je eine Kraft für jede Richtung, in der es das Verschieben verhindert, und ein Moment, wenn es auch das Drehen verhindert. Überlege, welche Bewegungen das Lager noch zulässt, und zähle nur die verhinderten.`,
      short: 'Je verhinderte Bewegung eine Größe.',
    },
  },
  {
    id: 'tm-frei-rolle',
    name: 'Seilkraft über die Rolle senkrecht angesetzt',
    wrongFormula: T`G\ \text{senkrecht nach unten statt in Seilrichtung}`,
    why: {
      detailed: T`Am Teil zieht das **Seil**, nicht das Gewicht: Die feste Rolle lenkt die Seilkraft nur um. Am Teil wirkt die Kraft $G$ darum **in Richtung des Seils** zur Rolle hin, nicht senkrecht nach unten wie am Gewicht selbst.`,
      short: 'In Seilrichtung, zur Rolle hin.',
    },
  },
  // ---------------------------------------------------------------- Freischneiden Stufe 4 (Schritt 2c-1): zwei Teile mit Gelenk
  {
    id: 'tm-frei-innen',
    name: 'Innere Kräfte am Ganzen eingezeichnet',
    wrongFormula: T`\text{ganzes Tragwerk: } F_{Gx},\ F_{Gy}\ \text{in } G`,
    why: {
      detailed: T`Am Ganzen sind die Verbindungen zwischen seinen Teilen **innen**: ein Gelenk, ein Seil von Teil zu Teil, die Berührstelle zweier Teile. Ihre Kräfte wirken zwischen den Teilen, auf jeden Teil eine, gegengleich. Am Ganzen heben sie sich auf, darum stehen sie nicht in seinem Freikörperbild. Dort stehen nur die Kräfte der Umgebung (Lager, Flächen, Seile zur Umgebung) und die Lasten; die inneren Kräfte erscheinen erst, wenn du die Teile trennst.`,
      short: 'Innere Kräfte gehören nicht ins Bild des Ganzen.',
    },
  },
  {
    id: 'tm-frei-gleich',
    name: 'Kräfte zwischen zwei Teilen gleich gerichtet',
    wrongFormula: T`F_{Gx}\ \text{an beiden Teilen nach rechts}`,
    why: {
      detailed: T`Was der eine Teil auf den anderen ausübt, übt der andere **gegengleich** zurück aus (Wechselwirkung): gleich groß, aber **entgegengesetzt** gerichtet. Das gilt im Gelenk für die waagrechte und für die senkrechte Gelenkkraft (in $G$: $F_{Gx}$ und $F_{Gy}$), an der Berührstelle zweier Walzen für die Kraft, mit der sie sich drücken, und für ein Seil zwischen zwei Teilen, das beide zueinander zieht. Darum heißen die beiden Kräfte gleich. Gleich gerichtet höben sie sich am Ganzen nicht auf, und es bekäme eine Kraft, die es gar nicht gibt.`,
      short: 'Am anderen Teil gegengleich.',
    },
  },
  {
    id: 'tm-frei-gelenk-moment',
    name: 'Moment im Gelenk angesetzt',
    wrongFormula: T`\text{Gelenk } G\colon\ F_{Gx},\ F_{Gy},\ M_G`,
    why: {
      detailed: T`Ein Gelenk lässt die beiden Teile gegeneinander **drehen**: Es überträgt zwei Kräfte, aber **kein Moment** (Wertigkeit 2, wie ein Festlager). Ein Moment überträgt erst eine starre Verbindung, etwa eine Ecke, an der die Teile fest verbunden sind.`,
      short: 'Ein Gelenk überträgt kein Moment.',
    },
  },
  {
    id: 'tm-frei-ein-teil',
    name: 'Kräfte zwischen zwei Teilen nur an einem Teil eingezeichnet',
    wrongFormula: T`F_{Gx},\ F_{Gy}\ \text{nur am linken Teil}`,
    why: {
      detailed: T`Trennst du zwei Teile (im Gelenk, an ihrer Berührstelle oder durch ein Seil zwischen ihnen), entstehen **zwei** Schnittufer: Auf **jeden** der beiden Teile wirken die Kräfte der Verbindung, am einen so, am anderen gegengleich. Fehlen sie an einem Teil, ist er dort gar nicht freigeschnitten, und seine Gleichgewichtsbedingungen gehen nicht auf.`,
      short: 'An beiden Teilen, gegengleich.',
    },
  },
  // ---------------------------------------------------------------- Freischneiden Stufe 5 (Schritt 2c-2a): drei Teile, zwei Gelenke
  {
    id: 'tm-frei-strecke-gelenk',
    name: 'Streckenlast über dem Gelenk vor dem Trennen ersetzt',
    wrongFormula: T`F_q = q_0\,l\ \text{ganz an einem Teil}`,
    why: {
      detailed: T`Reicht eine Streckenlast über ein Gelenk, liegt auf **jedem** der beiden Teile ein Stück von ihr, und jeder Teil bekommt **sein** Stück. Ersetzt du die ganze Streckenlast schon vor dem Trennen durch eine Ersatzkraft, sitzt diese an einem Teil, und der andere verliert seinen Anteil. Darum erst im Gelenk trennen, dann je Teil ersetzen: Am ganzen Tragwerk darfst du sie zusammenfassen, an den getrennten Teilen nur Stück für Stück.`,
      short: 'Erst im Gelenk teilen, dann ersetzen.',
    },
  },
  // ---------------------------------------------------------------- Freischneiden Stufe 5 (Schritt 2c-2b): Walzen und Stehleiter
  {
    id: 'tm-frei-walze',
    name: 'Kraft zwischen zwei Walzen nicht durch die Mittelpunkte',
    wrongFormula: T`F_C\ \text{senkrecht statt längs der Verbindungslinie der Mittelpunkte}`,
    why: {
      detailed: T`Zwei glatte Walzen berühren sich in **einem Punkt**. Die Kraft dort steht **senkrecht zur Berührfläche**, und jede Senkrechte auf einem Kreis geht durch seinen **Mittelpunkt**. Darum liegt die Kraft zwischen zwei Walzen auf der **Verbindungslinie der beiden Mittelpunkte**, ganz gleich, wie die Walzen liegen; senkrecht oder waagrecht ist sie nur, wenn die Mittelpunkte genau über- oder nebeneinander liegen.`,
      short: 'Auf der Linie durch beide Mittelpunkte.',
    },
  },
  // ---------------------------------------------------------------- Vom echten Ding zum Modell (Schritt 2d-1): falsche Modelle
  {
    id: 'tm-frei-modell-reibung',
    name: 'Rauer Boden mit nur einer Kraft modelliert',
    wrongFormula: T`\text{Fuß auf rauem Boden als Loslager}`,
    why: {
      detailed: T`Rau heißt: Es gibt **Reibung**. Der Boden drückt den Fuß nach oben und hält ihn zugleich **längs des Bodens** fest, sonst rutschte er weg. Das sind zwei Kräfte; ein Modell mit nur einer Kraft an dieser Stelle hält den Fuß in einer Richtung nicht: Er rutschte weg oder sänke ein.`,
      short: 'Reibung hält auch längs fest.',
    },
  },
  {
    id: 'tm-frei-modell-gleiten',
    name: 'Festgehalten, obwohl es gleiten kann',
    wrongFormula: T`\text{Rollen als Festlager}`,
    why: {
      detailed: T`Glatt, lose aufgelegt oder auf Rollen heißt: Das Teil kann an dieser Stelle **längs der Fläche gleiten oder rollen**. Dann hält die Stelle es nur **senkrecht zur Fläche**. Ein Lager, das auch längs der Fläche festhält, gibt dem Modell eine Kraft, die es am echten Ding nicht gibt.`,
      short: 'Gleiten: nur senkrecht zur Fläche.',
    },
  },
  {
    id: 'tm-frei-modell-bolzen',
    name: 'Bolzen wie ein Lager mit nur einer Kraft',
    wrongFormula: T`\text{Bolzen als Loslager}`,
    why: {
      detailed: T`Ein **Bolzen** steckt in einer Bohrung, ebenso eine Achse oder der Stift eines Scharniers, das trägt. Er hält das Teil in **jeder Richtung** fest; nur drehen kann es sich um ihn. Ein Lager mit nur einer Kraft ließe das Teil in einer Richtung wegrutschen.`,
      short: 'Bolzen hält in jeder Richtung.',
    },
  },
  {
    id: 'tm-frei-modell-eingespannt',
    name: 'Drehbare Stelle als Einspannung',
    wrongFormula: T`\text{Scharnier als Einspannung}`,
    why: {
      detailed: T`An einem Bolzen, einem Scharnier, einer Achse, an einer glatten Fläche oder an einem Fuß, der nur aufsteht, kann sich das Teil **drehen**. Eine Einspannung verhindert auch das Drehen und überträgt ein **Moment**. Das gibt es an dieser Stelle nicht.`,
      short: 'Kann sich drehen: kein Moment.',
    },
  },
  {
    id: 'tm-frei-modell-moment',
    name: 'Einbetonierte Stelle ohne Moment',
    wrongFormula: T`\text{einbetonierter Turm als Festlager}`,
    why: {
      detailed: T`**Fest einbetoniert oder eingemauert** heißt: Das Teil kann sich dort weder verschieben noch **drehen**. Dann überträgt die Stelle zwei Kräfte und ein **Moment**. Ohne das Moment könnte sich das Teil um diese Stelle drehen: Es kippte um oder klappte herunter.`,
      short: 'Einbetoniert: auch ein Moment.',
    },
  },
  {
    id: 'tm-frei-modell-richtung',
    name: 'Eine Kraft in der falschen Richtung',
    wrongFormula: T`F_B\ \text{längs statt senkrecht zur Gleitfläche}`,
    why: {
      detailed: T`Ein Anschluss mit nur einer Kraft hält in **einer festen Richtung**: eine glatte Fläche, Rollen, eine Gabel oder ein Loslager **senkrecht zu der Fläche, längs der das Teil gleiten kann**; ein Seil, eine Kette oder eine Strebe **längs ihrer selbst**. Im Modell zeigt die Kraft hier in eine andere Richtung.`,
      short: 'Richtung aus Gleitfläche bzw. Seil.',
    },
  },
  {
    id: 'tm-frei-modell-kette',
    name: 'Kette oder Seil, als hielte es in jeder Richtung',
    wrongFormula: T`\text{Kette als Festlager}`,
    why: {
      detailed: T`Eine **Kette** oder ein **Seil** hält nur **in seiner eigenen Richtung**, und nur auf **Zug**: Es überträgt genau eine Kraft längs der Kette. Ein Festlager, ein Gelenk oder eine Einspannung hielte in jeder Richtung fest; das Modell bekäme mehr Lagergrößen, als die Kette aufnehmen kann.`,
      short: 'Kette: eine Kraft längs der Kette.',
    },
  },
  {
    id: 'tm-frei-modell-strebe',
    name: 'Strebe als Seil',
    wrongFormula: T`\text{gedrückte Strebe als Seil}`,
    why: {
      detailed: T`Eine **Strebe** ist ein steifer Stab mit einem Gelenk an jedem Ende, also eine Pendelstütze: Sie kann ziehen und **drücken**. Hier stemmt sie das Teil von unten, sie wird gedrückt. Ein Seil könnte das nicht, es gäbe nach.`,
      short: 'Strebe: Stab, auch Druck.',
    },
  },
  {
    id: 'tm-frei-modell-unbestimmt',
    name: 'Zu viele Lagergrößen',
    wrongFormula: T`\text{oberes Scharnier als Festlager}`,
    why: {
      detailed: T`Mit diesem Lager hätte das Modell **mehr Lagergrößen als Gleichgewichtsbedingungen** (drei in der Ebene): Es wäre statisch unbestimmt. Am echten Ding gibt eine Stelle in einer Richtung nach, die Tür etwa kann im oberen Scharnier nach oben gleiten; in diese Richtung überträgt die Stelle keine Kraft.`,
      short: 'Mehr als drei Lagergrößen.',
    },
  },
  {
    id: 'tm-frei-modell-last',
    name: 'Last an der falschen Stelle',
    wrongFormula: T`G\ \text{am Ende statt in der Mitte}`,
    why: {
      detailed: T`Eine Last greift im Modell dort an, wo sie am echten Ding wirkt: das **Gewicht eines Teils in seinem Schwerpunkt**, bei einem gleichmäßigen Teil in der Mitte; eine Person, ein Auto oder eine Kiste dort, wo sie stehen; eine Last am Haken dort, wo der Haken hängt. Schon eine verschobene Last ändert die Lagerkräfte.`,
      short: 'Last dort, wo sie wirkt.',
    },
  },
  {
    id: 'tm-frei-modell-fehlt',
    name: 'Last im Modell vergessen',
    wrongFormula: T`\text{Gewicht } G\ \text{fehlt}`,
    why: {
      detailed: T`Ins Modell gehört **alles, was auf das Teil wirkt**: jede Person, jede Last und auch das **eigene Gewicht** des Teils, wenn die Aufgabe es nennt. Fehlt eine Last, stimmen später alle Lagerkräfte nicht.`,
      short: 'Alle Lasten gehören hinein.',
    },
  },
  // ---------------------------------------------------------------- Dinge aus mehreren Teilen (Schritt 2d-2a): falsche Modelle
  {
    id: 'tm-frei-modell-starr',
    name: 'Gelenk als feste Verbindung',
    wrongFormula: T`\text{Gelenk } G\ \text{als feste Ecke}`,
    why: {
      detailed: T`Ein **Gelenk** zwischen zwei Teilen (ein Bolzen, ein Scharnier, der Kopf einer Stehleiter) lässt die Teile **gegeneinander drehen**. Es überträgt darum zwei Kräfte, aber **kein Moment**. Als feste Ecke gezeichnet, würden beide Teile zu **einem einzigen starren Teil**, und die Ecke überträgt ein Moment, das es am echten Ding nicht gibt: Das Modell wird **statisch unbestimmt** (bei der Stehleiter ließe sich die Seilkraft nicht mehr bestimmen).`,
      short: 'Gelenk: zwei Kräfte, kein Moment.',
    },
  },
  {
    id: 'tm-frei-modell-verbindung',
    name: 'Verbindung zwischen zwei Teilen vergessen',
    wrongFormula: T`\text{Stehleiter ohne Seil}`,
    why: {
      detailed: T`Ins Modell gehört **jede Verbindung zwischen den Teilen**, auch ein Seil, eine Kette oder ein Gurt. Das Seil einer Stehleiter hält die Schenkel zusammen: Ohne es rutschten die Füße auf dem glatten Boden **auseinander**, das Modell wäre **beweglich**.`,
      short: 'Jede Verbindung gehört hinein.',
    },
  },
  // ---------------------------------------------------------------- frei: Lager selbst wählen (Schritt 2d-2b)
  {
    id: 'tm-frei-modell-einwertig',
    name: 'Falscher Anschluss mit einer Kraft',
    wrongFormula: T`\text{Rollen als Seil}`,
    why: {
      detailed: T`Loslager, glatte Fläche, Seil und Pendelstütze übertragen je **eine Kraft**, aber jedes auf seine Art: Ein Loslager (Rollen, ein Stift, der in seiner Hülse gleiten kann) hält senkrecht zur Gleitfläche, im Modell in **beide Richtungen**; eine glatte Fläche kann nur **drücken**; ein Seil oder eine Kette kann nur **ziehen**, längs seiner selbst; eine Pendelstütze (ein steifer Stab mit einem Gelenk an jedem Ende) zieht oder drückt **längs des Stabs**. Welches davon passt, zeigt das echte Ding: Rollen oder ein gleitender Stift, eine glatte Fläche, ein Seil oder eine Kette, ein steifer Stab? Muss die Stelle das Teil zu sich heranziehen, wie das obere Scharnier einer Tür, passt keine glatte Fläche.`,
      short: 'Rollen, Fläche, Seil oder Stab?',
    },
  },
  // ---------------------------------------------------------------- Statische Bestimmtheit (Schritt 3a): abzählen
  {
    id: 'tm-bestimmt-lager-gezaehlt',
    name: 'Lager statt Lagerreaktionen gezählt',
    wrongFormula: T`\text{Festlager und Loslager: } a = 2`,
    why: {
      detailed: T`Gezählt werden nicht die Lager, sondern die **Lagerreaktionen**: die Kräfte und Momente, die ein Lager überträgt, und ein Lager kann mehr als eine übertragen. Frag bei jedem Lager: In welche Richtungen hält es fest, und hält es auch die Drehung fest?`,
      short: 'Lagerreaktionen zählen, nicht Lager.',
    },
  },
  {
    id: 'tm-bestimmt-wertigkeit',
    name: 'Wertigkeit eines Lagers falsch',
    wrongFormula: T`\text{Festlager einwertig gezählt}`,
    why: {
      detailed: T`Die **Wertigkeit** sagt, wie viele Bewegungen ein Lager verhindert, und so viele Lagerreaktionen überträgt es: Das **Festlager** hält in beiden Richtungen fest, das **Loslager** nur senkrecht zur Gleitfläche, **Pendelstütze** und **Seil** nur längs ihrer selbst, die **Einspannung** hält dazu die Drehung fest. Zähl je Lager die Bewegungen, die es verhindert.`,
      short: 'Je verhinderte Bewegung eine Lagerreaktion.',
    },
  },
  {
    id: 'tm-bestimmt-einspannung',
    name: 'Einspannung ohne Moment gezählt',
    wrongFormula: T`\text{Einspannung: } 2`,
    why: {
      detailed: T`Eine Einspannung verhindert nicht nur das Verschieben in beide Richtungen, sondern auch das **Drehen**. Darum überträgt sie außer den Kräften auch ein **Moment**, und das zählt als eigene Lagerreaktion mit.`,
      short: 'Das Einspannmoment zählt mit.',
    },
  },
  {
    id: 'tm-bestimmt-unbestimmt',
    name: 'Verschieblich „statisch unbestimmt“ genannt',
    wrongFormula: T`f = 1\colon\ \text{statisch unbestimmt}`,
    why: {
      detailed: T`„Statisch unbestimmt“ heißt: **mehr Unbekannte als Gleichungen**, also $f < 0$; dann sind mehr Reaktionen da, als das Gleichgewicht bestimmen kann. Sieh dir das Vorzeichen von $f$ hier an. Manche Unterlagen nennen auch bewegliche Tragwerke „statisch unbestimmt“; die App trennt beides.`,
      short: 'Statisch unbestimmt heißt f < 0.',
    },
  },
  {
    id: 'tm-bestimmt-verschieblich',
    name: 'Statisch unbestimmt „verschieblich“ genannt',
    wrongFormula: T`f = -1\colon\ \text{verschieblich}`,
    why: {
      detailed: T`„Verschieblich“ heißt: **weniger Unbekannte als Gleichungen**, also $f > 0$; dann fehlen Reaktionen, und das Tragwerk kann sich bewegen. Sieh dir das Vorzeichen von $f$ hier an.`,
      short: 'Verschieblich heißt f > 0.',
    },
  },
  {
    id: 'tm-bestimmt-abzaehlen',
    name: 'Ergebnis des Abzählens falsch gedeutet',
    wrongFormula: T`f = 0\colon\ \text{statisch unbestimmt}`,
    why: {
      detailed: T`$f$ ist die Zahl der Gleichungen minus die Zahl der Unbekannten. Überleg, was das Vorzeichen hier sagt: Sind es gleich viele, mehr Unbekannte oder mehr Gleichungen? Und was heißt das für die Lagerkräfte und dafür, ob sich das Tragwerk bewegen kann?`,
      short: 'Was sagt das Vorzeichen von f?',
    },
  },
  {
    id: 'tm-bestimmt-grad',
    name: 'Falscher Grad der Unbestimmtheit',
    wrongFormula: T`f = -2\colon\ \text{1-fach statisch unbestimmt}`,
    why: {
      detailed: T`Der Grad der statischen Unbestimmtheit sagt, **wie viele Reaktionen mehr** da sind, als das Gleichgewicht bestimmen kann. Lies ihn an $f$ ab, ohne das Vorzeichen.`,
      short: 'Wie viele Reaktionen sind zu viel?',
    },
  },
  // ---------------------------------------------------------------- Statische Bestimmtheit: Ausnahmefälle
  {
    id: 'tm-bestimmt-sonderfall',
    name: 'Ausnahmefall übersehen',
    wrongFormula: T`f = 0,\ \text{aber alle Lagerkräfte parallel}`,
    why: {
      detailed: T`Das Abzählen ist nur eine **notwendige** Bedingung. Auch mit genug Reaktionen kann sich ein Tragwerk bewegen: wenn alle Lagerkräfte **parallel** sind (es verschiebt sich quer zu ihnen), wenn alle Wirkungslinien durch **einen Punkt** gehen (es dreht sich um ihn), wenn zwei Teile nur an Festlagern und Gelenken auf **einer Geraden** hängen (das Gelenk dazwischen kann ein Stück ausweichen) oder wenn ein Teil gar **nicht gehalten** ist. Darum nach dem Abzählen immer prüfen, ob etwas wackelt.`,
      short: 'Nach dem Abzählen prüfen, ob etwas wackelt.',
    },
  },
  {
    id: 'tm-bestimmt-falscher-fall',
    name: 'Falschen Ausnahmefall genannt',
    wrongFormula: T`\text{parallel statt durch einen Punkt}`,
    why: {
      detailed: T`Sieh genau hin, **wie** es sich bewegen kann: Sind alle Lagerkräfte parallel, verschiebt es sich quer zu ihnen, ohne sich zu drehen. Gehen alle Wirkungslinien durch einen Punkt, dreht es sich um diesen Punkt. Hängen zwei Teile nur an Festlagern und Gelenken auf einer Geraden, knickt es im Gelenk zwischen ihnen ein kleines Stück ein. Ist ein Teil nicht gehalten, dreht es sich um sein Gelenk, und der Rest bleibt stehen.`,
      short: 'Verschieben, drehen um einen Punkt, einknicken oder ein loses Teil?',
    },
  },
  {
    id: 'tm-bestimmt-kein-sonderfall',
    name: 'Ausnahmefall gesehen, wo keiner ist',
    wrongFormula: T`\text{parallel, obwohl eine Lagerkraft schräg ist}`,
    why: {
      detailed: T`Ein Ausnahmefall liegt nur vor, wenn die Bedingung **genau** erfüllt ist: **alle** Lagerkräfte parallel, **alle** Wirkungslinien durch **denselben** Punkt, zwei Teile, die **nur** an Festlagern und Gelenken auf einer Geraden hängen, ein Teil **ganz ohne** eigenes Lager. Prüf im Bild Teil für Teil, woran es hängt, und verfolge jede Wirkungslinie: Schon ein Lager, das anders hält, etwa ein Loslager quer zur Bewegung oder eine Einspannung, hält das Tragwerk fest.`,
      short: 'Nur genau erfüllt ist es ein Ausnahmefall.',
    },
  },
  // ---------------------------------------------------------------- Statische Bestimmtheit: mehrere Teile
  {
    id: 'tm-bestimmt-teile',
    name: 'Teile falsch gezählt',
    wrongFormula: T`\text{Winkel als zwei Teile}`,
    why: {
      detailed: T`Ein **Teil** ist ein starres Stück, das sich nur als Ganzes bewegen kann. Ein Winkel oder Rahmen ohne Gelenk ist **ein** Teil, auch wenn er aus mehreren Stäben besteht. Gelenke und Lager sind keine Teile; erst ein Gelenk trennt zwei Teile.`,
      short: 'Teile sind die starren Stücke zwischen den Gelenken.',
    },
  },
  {
    id: 'tm-bestimmt-gelenk-uebersehen',
    name: 'Gelenk übersehen',
    wrongFormula: T`n = 1\ \text{trotz Gelenk}`,
    why: {
      detailed: T`Ein Gelenk teilt das Tragwerk: Auf beiden Seiten liegt je ein **eigenes Teil**, und die Teile können sich gegeneinander drehen. Jedes Teil hat seine eigenen drei Gleichgewichtsbedingungen, und die Kräfte im Gelenk kommen als Zwischenreaktionen dazu.`,
      short: 'Ein Gelenk trennt zwei Teile.',
    },
  },
  {
    id: 'tm-bestimmt-z-doppelt',
    name: 'Zwischenreaktionen je Teil gezählt',
    wrongFormula: T`\text{ein Gelenk: } z = 4`,
    why: {
      detailed: T`Zwischenreaktionen zählt man **je Verbindung**, nicht je Teil: Die Kräfte im Gelenk wirken auf beide Teile, aber gegengleich; es sind dieselben Unbekannten, nur einmal gezählt.`,
      short: 'Je Verbindung zählen, nicht je Teil.',
    },
  },
  {
    id: 'tm-bestimmt-gelenk-moment',
    name: 'Gelenk mit Moment gezählt',
    wrongFormula: T`\text{Gelenk: } 3`,
    why: {
      detailed: T`Ein Gelenk lässt die Teile **gegeneinander drehen**. Es überträgt darum Kräfte, aber **kein Moment**.`,
      short: 'Gelenk: kein Moment.',
    },
  },
  {
    id: 'tm-bestimmt-einteilig',
    name: 'Mit 3 statt 3n Gleichungen gerechnet',
    wrongFormula: T`f = 3 - a - z`,
    why: {
      detailed: T`Jedes Teil hat **drei** Gleichgewichtsbedingungen. Bei $n$ Teilen sind es $3n$ Gleichungen: $f = 3n - a - z$.`,
      short: 'n Teile, 3n Gleichungen.',
    },
  },
  {
    id: 'tm-bestimmt-z-vergessen',
    name: 'Zwischenreaktionen vergessen',
    wrongFormula: T`f = 3n - a`,
    why: {
      detailed: T`Trennt man die Teile, kommen die Kräfte in den Verbindungen als **neue Unbekannte** dazu: die Kräfte in jedem Gelenk und in jedem Pendelstab zwischen zwei Teilen. Sie gehören als $z$ in $f = 3n - a - z$.`,
      short: 'Die Kräfte in den Verbindungen sind Unbekannte.',
    },
  },
  {
    id: 'tm-bestimmt-pendelstab',
    name: 'Pendelstab doppelt gezählt',
    wrongFormula: T`\text{Zugband als Teil und als Verbindung}`,
    why: {
      detailed: T`Ein unbelasteter Stab mit einem Gelenk an jedem Ende (Pendelstab, etwa ein Zugband) zählt **entweder** als Verbindung mit einer Kraft längs des Stabs **oder** als eigenes Teil mit seinen beiden Gelenken. Beides gibt dasselbe $f$, nur mischen darf man es nicht.`,
      short: 'Pendelstab: Verbindung oder Teil, nicht beides.',
    },
  },
  {
    id: 'tm-bestimmt-gelenk-wackelt',
    name: 'Gelenk für eine Bewegung gehalten',
    wrongFormula: T`\text{Gelenk, also beweglich}`,
    why: {
      detailed: T`Ein Gelenk allein macht ein Tragwerk nicht beweglich: Halten die Lager beide Teile fest, können sie sich auch im Gelenk nicht gegeneinander drehen. Ob etwas wackelt, sagen das Abzählen und der Blick auf die Ausnahmefälle.`,
      short: 'Ein Gelenk allein wackelt nicht.',
    },
  },
  // ---------------------------------------------------------------- Mehrteilig mit Gelenk (Schritt 3b): rechnen
  {
    id: 'tm-gelenk-am-ganzen',
    name: 'Momente um das Gelenk am ganzen Tragwerk',
    wrongFormula: T`\sum M^{(G)} = 0\ \text{am ganzen Tragwerk für}\ F_C`,
    why: {
      detailed: T`Am **ganzen** Tragwerk ist das Gelenk kein besonderer Punkt: Um $G$ stehen dort Lagerkräfte beider Teile in der Gleichung, also mehrere Unbekannte. Dass das Gelenk kein Moment überträgt, nützt erst am **getrennten Teil**: Dort gehen die Gelenkkräfte durch $G$ und fallen heraus, übrig bleiben nur die Lagerkräfte dieses Teils.`,
      short: 'Um das Gelenk am getrennten Teil, nicht am Ganzen.',
    },
  },
  {
    id: 'tm-gelenk-fremde-last',
    name: 'Kraft des anderen Teils mitgerechnet',
    wrongFormula: T`\sum M^{(G)} = 0\ \text{am rechten Teil mit}\ F_1\ \text{vom linken}`,
    why: {
      detailed: T`Am getrennten Teil zählen nur die Kräfte, die **an diesem Teil** angreifen: seine Lasten, seine Lagerkräfte und die Gelenkkräfte. Was am anderen Teil angreift, wirkt auf diesen nur **über das Gelenk**, und das steckt schon in den Gelenkkräften. Sieh im Freikörperbild des Teils nach, welche Kräfte dort stehen.`,
      short: 'Am Teil nur seine eigenen Kräfte.',
    },
  },
  {
    id: 'tm-gelenk-system',
    name: 'Gleichungen mit weiteren Unbekannten gewählt',
    wrongFormula: T`\sum F_x = 0,\ \sum F_y = 0\ \text{für}\ F_{Bx},\ F_{By}`,
    why: {
      detailed: T`Zwei Unbekannte bekommst du aus zwei Gleichungen, in denen **nur diese beiden** stehen. In mindestens einer der gewählten steht noch eine weitere Unbekannte. Such Momentenpunkte, durch die die übrigen Unbekannten gehen: am ganzen Tragwerk das andere Festlager, am Teil mit den beiden Unbekannten das Gelenk.`,
      short: 'Nur Gleichungen mit genau diesen beiden Unbekannten.',
    },
  },
  // ---------------------------------------------------------------- Gelenkträger entwerfen (Stufe 5, nur im Lehrbuch)
  {
    id: 'tm-bestimmt-gelenke-zahl',
    name: 'Falsche Zahl von Gelenken',
    wrongFormula: T`a = 5\colon\ 3\ \text{Gelenke}`,
    why: {
      detailed: T`Jedes Gelenk macht aus einem Teil zwei: drei Gleichungen mehr, zwei Zwischenreaktionen mehr. Rechne aus, um wie viel jedes Gelenk $f$ ändert, und wie viele Gelenke es braucht, bis $f = 0$ ist. Mit zu wenigen bleibt der Träger statisch unbestimmt, mit zu vielen wird er verschieblich.`,
      short: 'Was ändert ein Gelenk an f?',
    },
  },
  {
    id: 'tm-bestimmt-gelenke-lage',
    name: 'Gelenke an falscher Stelle',
    wrongFormula: T`\text{zwei Gelenke im Endfeld am Festlager}`,
    why: {
      detailed: T`Die Zahl der Gelenke stimmt, aber sie liegen so, dass ein Teil **nicht ganz gehalten** ist, etwa weil es ohne eigenes Lager an einem Gelenk hängt oder weil zwei Teile nur an Gelenken und einem Lager auf **einer Geraden** hängen: Dann wackelt der Träger, und ein anderes Teil hat ein Lager zu viel. Geh vom festen Ende aus Teil für Teil: Jedes Teil muss mit seinen Lagern und den Gelenken zu schon festen Teilen ganz gehalten sein.`,
      short: 'Teil für Teil prüfen, ob es gehalten ist.',
    },
  },
  // ---------------------------------------------------------------- Ausnahmewinkel (Stufe 5, Schritt 3c-3, nur im Lehrbuch)
  {
    id: 'tm-ausnahme-koerper',
    name: 'Körper mit zu vielen Unbekannten gewählt',
    wrongFormula: T`4\ \text{Unbekannte},\ 3\ \text{Gleichungen}`,
    why: {
      detailed: T`Ein Körper hat in der Ebene **drei Gleichungen**. Zähl an ihm alle Unbekannten, auch die zwei Gelenkkräfte, wenn du ihn im Gelenk freischneidest. Erst wenn es genau drei sind und die gesuchte Kraft dabei ist, reicht dieser Körper allein.`,
      short: 'Drei Gleichungen reichen nur für drei Unbekannte.',
    },
  },
  {
    id: 'tm-ausnahme-hebel',
    name: 'Hebelarme der Anteile vertauscht',
    wrongFormula: T`M = F_x\cdot x - F_y\cdot y`,
    why: {
      detailed: T`Der senkrechte Anteil hat den **waagrechten** Abstand als Hebelarm, der waagrechte Anteil den **senkrechten**: $M = x\cdot F_y - y\cdot F_x$. Hier sind die beiden Abstände vertauscht.`,
      short: T`$M = x\cdot F_y - y\cdot F_x$.`,
    },
  },
  {
    id: 'tm-ausnahme-vorzeichen',
    name: 'Drehsinn eines Anteils falsch',
    wrongFormula: T`M = x\cdot F_y + y\cdot F_x`,
    why: {
      detailed: T`Jeder Anteil dreht für sich. Halt den Bezugspunkt in Gedanken fest und schau für **jeden Anteil einzeln**, ob er gegen den Uhrzeigersinn (plus) oder mit ihm (minus) dreht. Hier stimmt das Vorzeichen eines Anteils nicht.`,
      short: 'Drehsinn für jeden Anteil einzeln prüfen.',
    },
  },
  {
    id: 'tm-ausnahme-anteile',
    name: 'Sinus und Kosinus der Stützkraft vertauscht',
    wrongFormula: T`F_x = F\sin\varphi\ \text{bei}\ \varphi\ \text{zur Waagrechten}`,
    why: {
      detailed: T`Welcher Anteil den Kosinus bekommt, hängt davon ab, wo $\varphi$ liegt. Bei einer **Stütze** mit $\varphi$ zur Waagrechten ist der waagrechte Anteil der am Winkel, also Kosinus. Beim **Loslager** steht die Kraft senkrecht zur Gleitfläche: Dort bekommt der senkrechte Anteil den Kosinus. Probe mit $\varphi = 0^\circ$: Liegt die Kraft dann waagrecht oder senkrecht?`,
      short: T`Probe mit $\varphi = 0^\circ$.`,
    },
  },
  {
    id: 'tm-ausnahme-vergessen',
    name: 'Moment eines Anteils vergessen',
    wrongFormula: T`M = x\cdot F_y`,
    why: {
      detailed: T`Die Stützkraft hat einen waagrechten und einen senkrechten Anteil. **Jeder** mit einem Abstand zum Bezugspunkt dreht und gehört in die Momentenzeile. Hier fehlt ein Anteil.`,
      short: 'Beide Anteile können drehen.',
    },
  },
  {
    id: 'tm-ausnahme-det',
    name: 'Vorzeichen in der Determinante falsch',
    wrongFormula: T`\det\begin{pmatrix} p & q \\ r & s \end{pmatrix} = ps + qr`,
    why: {
      detailed: T`In jeder Determinante haben die Produkte feste Vorzeichen: nach rechts unten **plus**, nach links unten **minus**. Dazu kommt das Vorzeichen der Einträge selbst. Hier ist ein Vorzeichen unterwegs verloren gegangen.`,
      short: 'Nach rechts unten plus, nach links unten minus.',
    },
  },
  {
    id: 'tm-ausnahme-produkt',
    name: 'Ein Produkt der Determinante vergessen',
    wrongFormula: T`\det\begin{pmatrix} p & q \\ r & s \end{pmatrix} = ps`,
    why: {
      detailed: T`Weg fällt ein Produkt nur, wenn einer seiner Faktoren **null** ist. Geh alle Produkte der Reihe nach durch und rechne Einträge mit zwei Gliedern ganz aus. Hier fehlt ein Glied, das nicht null ist.`,
      short: 'Nur Produkte mit einer Null fallen weg.',
    },
  },
  {
    id: 'tm-ausnahme-laenge',
    name: 'Länge in der Determinante vergessen',
    wrongFormula: T`2a\,\sin\varphi \to 2\,\sin\varphi`,
    why: {
      detailed: T`In den Momentenzeilen steht bei jedem Hebelarm die Länge $a$. Sie geht als Faktor in jedes Produkt ein und bleibt in $\det K$ stehen. Für den Ausnahmewinkel kürzt sie sich später weg, im Wert der Determinante fehlt sie hier.`,
      short: T`Jede Momentenzeile bringt ein $a$ mit.`,
    },
  },
  {
    id: 'tm-ausnahme-kehrwert',
    name: 'Kehrwert beim Tangens',
    wrongFormula: T`p\,\sin\varphi = q\,\cos\varphi \Rightarrow \tan\varphi = \tfrac{p}{q}`,
    why: {
      detailed: T`Tangens ist **Sinus durch Kosinus**. Teil die Gleichung erst durch $\cos\varphi_0$ und dann durch die Zahl, die beim **Sinus** steht. Hier steht der Bruch auf dem Kopf. Probe: Setz deinen Winkel in $\det K$ ein, es muss null herauskommen.`,
      short: T`$\tan\varphi = \tfrac{\sin\varphi}{\cos\varphi}$; durch die Zahl beim Sinus teilen.`,
    },
  },
  {
    id: 'tm-ausnahme-tan',
    name: 'Sinus oder Kosinus statt Tangens',
    wrongFormula: T`\sin\varphi = \tfrac{q}{p}\,\cos\varphi \Rightarrow \sin\varphi = \tfrac{q}{p}`,
    why: {
      detailed: T`In der Gleichung stehen Sinus **und** Kosinus. Du darfst keinen von beiden einfach weglassen. Teil durch $\cos\varphi_0$, dann bleibt nur noch eine Winkelfunktion übrig: Sinus durch Kosinus.`,
      short: 'Sinus durch Kosinus ergibt den Tangens.',
    },
  },
  {
    id: 'tm-ausnahme-einzeln',
    name: 'Summanden einzeln null gesetzt',
    wrongFormula: T`p\,\sin\varphi - q\,\cos\varphi = 0 \Rightarrow \sin\varphi = 0`,
    why: {
      detailed: T`Einzeln null setzen darfst du nur die Faktoren eines **Produkts**. Hier steht eine Summe: Sie ist null, wenn sich beide Glieder aufheben, nicht wenn eines davon null ist.`,
      short: 'Das geht nur bei einem Produkt, nicht bei einer Summe.',
    },
  },
  {
    id: 'tm-ausnahme-bogenmass',
    name: 'Taschenrechner im Bogenmaß',
    wrongFormula: T`\arctan 2 \approx 1{,}1^\circ`,
    why: {
      detailed: T`Die Zahl gehört zum **Bogenmaß** (RAD). Stell den Taschenrechner auf Grad (DEG). Schnelle Probe: $\tan 45^\circ$ muss $1$ ergeben.`,
      short: 'Taschenrechner auf Grad stellen.',
    },
  },
  {
    id: 'tm-ausnahme-nullstelle',
    name: 'Nullstelle des Kosinus übersehen',
    wrongFormula: T`\cos\varphi = 0 \Rightarrow \varphi = 0^\circ`,
    why: {
      detailed: T`Der Kosinus selbst wird null, auch wenn eine Zahl davorsteht. Denk an den Einheitskreis: Der Kosinus ist der waagrechte Anteil. Bei $0^\circ$ ist er am größten. Bei welchem Winkel bleibt waagrecht nichts übrig?`,
      short: 'Kosinus ist der waagrechte Anteil am Einheitskreis.',
    },
  },
  {
    id: 'tm-ausnahme-linie',
    name: 'Falsche Lage der Wirkungslinien',
    wrongFormula: T`F_B \perp \overline{AB}\ \Rightarrow\ \text{beweglich}`,
    why: {
      detailed: T`Beweglich wird das Tragwerk, wenn die Lagerkräfte eine Bewegung **nicht bremsen** können. Das ist so, wenn es einen Punkt gibt, um den keine von ihnen einen Hebelarm hat, oder wenn alle dieselbe Richtung haben. Verlängere die Wirkungslinien im Bild und schau, was davon hier zutrifft.`,
      short: 'Wirkungslinien im Bild verlängern und vergleichen.',
    },
  },
  {
    id: 'tm-ausnahme-last',
    name: 'Last mit dem Ausnahmewinkel verwechselt',
    wrongFormula: T`\varphi_0\ \text{hängt von}\ F\ \text{ab}`,
    why: {
      detailed: T`Die Last steht nur auf der rechten Seite $\vec b$, nicht in $K$. Wo sie angreift, ist für $\varphi_0$ egal. Ob das Tragwerk beweglich ist, entscheiden allein die **Lager** und ihre Richtungen.`,
      short: T`In $K$ stehen nur die Lager, nicht die Last.`,
    },
  },
  {
    id: 'tm-ausnahme-null',
    name: 'Kraft null statt unendlich groß',
    wrongFormula: T`\det K = 0 \Rightarrow F_B = 0`,
    why: {
      detailed: T`$\det K$ steht im **Nenner** der Stützkraft. Wird ein Nenner null, wird der Bruch nicht null, sondern wächst über jede Grenze. Kein endlicher Wert hält das Gleichgewicht mehr.`,
      short: T`$\det K$ steht im Nenner.`,
    },
  },
  {
    id: 'tm-ausnahme-nenner',
    name: 'Mit der Determinante malgenommen',
    wrongFormula: T`F_B = \det K_B\cdot\det K`,
    why: {
      detailed: T`Nach der Cramerschen Regel wird durch $\det K$ **geteilt**. Probe: Je näher $\varphi$ an $\varphi_0$ liegt, desto größer muss die Kraft werden.`,
      short: T`$F_B = \dfrac{\det K_B}{\det K}$.`,
    },
  },
  {
    id: 'tm-ausnahme-rechts',
    name: 'Last ohne Vorzeichenwechsel nach rechts gebracht',
    wrongFormula: T`F_y - F = 0 \Rightarrow F_y = -F`,
    why: {
      detailed: T`Im Gleichgewicht stehen Lagerkräfte und Lasten auf **derselben** Seite und ergeben null. Kommt die Last nach rechts in $\vec b$, dreht sich ihr Vorzeichen um. Der Betrag stimmt, die Richtung nicht.`,
      short: 'Beim Hinüberbringen dreht sich das Vorzeichen um.',
    },
  },
  // ---------------------------------------------------------------- Fachwerke (Schritt 5a, trussErrorRules.ts)
  ...TRUSS_ERROR_RULES,
]

// Fehler beim Freischneiden, die seit Schritt 2d-3 auch in den Lagerkraft-Aufgaben vorkommen (erster Schritt ab Stufe 3,
// lagerFrei.ts); sie gehören darum auch zum Katalog der Lagerkräfte (errorCatalog.ts), damit der Fortschritt sie dort zeigt
export const LAGER_CUT_RULES: readonly string[] = [
  'tm-frei-vergessen',
  'tm-frei-moment',
  'tm-frei-einspannung',
  'tm-frei-zwei',
  'tm-frei-richtung',
  'tm-frei-seil-druck',
  'tm-frei-rolle',
  'tm-frei-lager-bleibt',
]

// Fehler beim Freischneiden, die seit Schritt 3b im Baustein „Mehrteilig mit Gelenk“ der Lagerkräfte dazukommen (im Gelenk
// trennen, Gelenkkräfte gegengleich); auch sie gehören zum Katalog der Lagerkräfte
export const MEHRTEILIG_CUT_RULES: readonly string[] = ['tm-frei-gleich', 'tm-frei-gelenk-moment', 'tm-frei-ein-teil']

// seit Schritt 3c-1 (Stufe 5 mit Buchstaben): Streckenlast über dem Gelenk erst teilen, dann je Teil ersetzen
export const MEHRTEILIG5_CUT_RULES: readonly string[] = ['tm-frei-strecke-gelenk']

// seit Schritt 3c-2a (Stehleiter mit Buchstaben): Bilder der ganzen Leiter und der Schenkel wie beim Freischneiden (Schritt 2c-2b),
// mit Kräften im Gelenk am Ganzen, falschem Pfeil am Fuß (Berührung) und Seil in falscher Richtung
export const LEITER5_CUT_RULES: readonly string[] = ['tm-frei-innen', 'tm-frei-ecke', 'tm-frei-eigene']

const BY_ID = new Map(MECH_ERROR_RULES.map((r) => [r.id, r]))

export function mechErrorRule(id: string): MechErrorRule {
  const rule = BY_ID.get(id)
  if (!rule) throw new Error(`Unbekannter Fehler ${id}`)
  return rule
}
