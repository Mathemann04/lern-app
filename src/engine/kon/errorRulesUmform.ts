import type { KonErrorRule } from './errorRules.ts'

// Rechenfehler „Grundlagen der Umformtechnik“ (M15 Schritt 8). Katalogbeispiele: Zylinder mit 30 mm Durchmesser, von 40 mm auf 25 mm gestaucht
// (Umformgrad −0,470, Volumen 28 274 mm³), Fließspannung 400 am Anfang und 600 N/mm² am Ende, Wirkungsgrad 0,65 (ideelle Arbeit 6,64 kJ); Draht von
// 4 mm auf 3 mm gezogen; Block, der in zwei Stufen von 60 auf 45 und 30 mm geht. Der Test umformgrundlagenRechnung.test.ts rechnet jedes nach.

const T = String.raw
const course = 'kon-umformgrundlagen'
const rule = (id: string, name: string, wrongFormula: string, detailed: string, short: string): KonErrorRule => ({ id, course, name, wrongFormula, why: { detailed, short } })

export const UMFORM_ERROR_RULES: readonly KonErrorRule[] = [
  // ---------------------------------------------------------------- Umformgrad
  rule('kon-grad-umgedreht', 'Anfang und Ende im Bruch vertauscht', T`\ln\frac{40}{25} \approx 0{,}470`, 'Im Bruch steht das Maß nach dem Umformen oben und das Maß davor unten. Vertauscht man sie, dreht sich das Vorzeichen um.', 'Oben steht das Maß danach, unten das Maß davor.'),
  rule('kon-grad-dehnung', 'Änderung durch Anfangsmaß statt Logarithmus', T`\frac{25 - 40}{40} = -0{,}375`, 'So rechnet man die Dehnung im Zugversuch. Der Umformgrad ist der natürliche Logarithmus aus dem Verhältnis der beiden Maße.', 'Das ist die Dehnung, nicht der Umformgrad.'),
  rule('kon-grad-neu', 'Änderung auf das neue Maß bezogen', T`\frac{25 - 40}{25} = -0{,}6`, 'Hier fehlt der Logarithmus, und geteilt ist durch das Maß nach dem Umformen.', 'Es fehlt der Logarithmus aus dem Verhältnis der Maße.'),
  rule('kon-grad-verhaeltnis', 'Logarithmus vergessen', T`\frac{25}{40} = 0{,}625`, 'Das ist erst das Verhältnis der beiden Maße. Davon brauchst du noch den natürlichen Logarithmus.', 'Es fehlt noch der natürliche Logarithmus.'),
  rule('kon-grad-zehner', 'Zehnerlogarithmus genommen', T`\lg\frac{25}{40} \approx -0{,}204`, 'Auf dem Taschenrechner ist „log“ meist der Zehnerlogarithmus. Für den Umformgrad brauchst du die Taste „ln“.', 'Nimm die Taste „ln“, nicht „log“.'),
  rule('kon-grad-durchmesser', 'Durchmesser statt Querschnitt eingesetzt', T`\ln\frac{4}{3} \approx 0{,}288`, 'Die Länge wächst so stark, wie der Querschnitt schrumpft. Der Querschnitt hängt vom Quadrat des Durchmessers ab.', 'Es zählt der Querschnitt, und der geht mit dem Quadrat des Durchmessers.'),
  // ---------------------------------------------------------------- Maß aus dem Umformgrad
  rule('kon-grad-zurueck-linear', 'Umformgrad wie Prozent benutzt', T`40 \cdot (1 - 0{,}470) = 21{,}2`, 'Der Umformgrad ist kein Prozentsatz. Um den Logarithmus rückgängig zu machen, brauchst du die Funktion „e hoch“.', 'Den Logarithmus macht nur „e hoch“ rückgängig.'),
  rule('kon-grad-zurueck-vorzeichen', 'Vorzeichen des Umformgrads verloren', T`40 \cdot e^{0{,}470} \approx 64`, 'Das Teil wird beim Stauchen niedriger. Prüf das Vorzeichen im Exponenten.', 'Prüf das Vorzeichen im Exponenten.'),
  rule('kon-grad-zurueck-zehner', 'Zehn statt e als Basis', T`40 \cdot 10^{-0{,}470} \approx 13{,}6`, 'Zum natürlichen Logarithmus gehört die Basis e, nicht die Zehn.', 'Zum natürlichen Logarithmus gehört die Basis e.'),
  rule('kon-grad-zurueck-mal', 'Maß mit dem Umformgrad malgenommen', T`40 \cdot 0{,}470 = 18{,}8`, 'Der Umformgrad ist ein Logarithmus. Er lässt sich nicht einfach mit dem alten Maß malnehmen.', 'Den Logarithmus musst du erst rückgängig machen.'),
  // ---------------------------------------------------------------- mehrere Stufen
  rule('kon-stufen-letzte', 'Nur eine Stufe gezählt', T`\ln\frac{30}{45} \approx -0{,}405`, 'Das ist der Umformgrad einer einzelnen Stufe. Gefragt ist die ganze Umformung vom ersten bis zum letzten Maß.', 'Das ist nur eine der Stufen.'),
  rule('kon-stufen-prozent', 'Prozentuale Änderungen addiert', T`\frac{45 - 60}{60} + \frac{30 - 45}{45} \approx -0{,}583`, 'Prozentuale Änderungen darf man nicht addieren, denn jede bezieht sich auf ein anderes Maß. Mit Logarithmen geht es.', 'Prozentuale Änderungen darf man nicht addieren.'),
  rule('kon-stufen-mal', 'Umformgrade malgenommen', T`0{,}288 \cdot 0{,}405 \approx 0{,}117`, 'Umformgrade mehrerer Stufen werden nicht malgenommen. Denk an die Rechenregel für den Logarithmus eines Produkts.', 'Umformgrade nimmt man nicht mal.'),
  rule('kon-stufen-ab', 'Anzahl der Stufen abgerundet', T`\frac{0{,}693}{0{,}3} \approx 2`, 'Eine halbe Stufe gibt es nicht. Mit dieser Zahl wäre der Umformgrad je Stufe größer als erlaubt.', 'So wäre der Umformgrad je Stufe größer als erlaubt.'),
  rule('kon-stufen-mehr', 'Eine Stufe zu viel', T`3 + 1 = 4`, 'So geht es auch, aber es kostet eine Stufe und ein Glühen mehr als nötig. Gefragt ist die kleinste Anzahl.', 'Gefragt ist die kleinste Anzahl.'),
  rule('kon-stufen-dehnung', 'Mit der prozentualen Änderung statt dem Umformgrad gerechnet', T`\frac{0{,}5}{0{,}3} \approx 2`, 'Die Grenze gilt für den Umformgrad. Rechne ihn aus dem Verhältnis der Maße mit dem Logarithmus aus.', 'Die Grenze gilt für den Umformgrad, nicht für Prozent.'),
  rule('kon-stufen-geteilt', 'Malgenommen statt geteilt', T`0{,}693 \cdot 0{,}3 \approx 0{,}208`, 'Je weniger eine Stufe leisten darf, desto mehr Stufen braucht man. In deiner Rechnung wäre es umgekehrt.', 'Darf eine Stufe weniger, braucht man mehr Stufen.'),
  // ---------------------------------------------------------------- drei Richtungen
  rule('kon-richtung-gleich', 'Vorzeichen der dritten Richtung vergessen', T`-0{,}5 + 0{,}1 = -0{,}4`, 'Alle drei Umformgrade zusammen müssen null ergeben. Probier es mit deinem Wert aus.', 'Zusammen müssen alle drei null ergeben.'),
  rule('kon-richtung-halb', 'Auf zwei Richtungen verteilt', T`\frac{0{,}5}{2} = 0{,}25`, 'Verteilt wird nur, wenn das Teil in beiden Richtungen gleich nachgibt. Lies nach, was mit der Breite geschieht.', 'Lies nach, was mit der Breite geschieht.'),
  rule('kon-richtung-eine', 'Eine Richtung übersehen', T`-(-0{,}5) = 0{,}5`, 'Hier fehlt eine Richtung. Auch sie zählt mit ihrem Vorzeichen in die Summe.', 'Hier fehlt eine der Richtungen.'),
  rule('kon-richtung-betrag', 'Vorzeichen beim Addieren verloren', T`0{,}5 + 0{,}1 = 0{,}6`, 'Eine der Richtungen schrumpft, die andere wächst. In der Summe zählen beide mit ihrem Vorzeichen.', 'In der Summe zählt jedes Vorzeichen.'),
  // ---------------------------------------------------------------- Volumen und Maße
  rule('kon-umvol-radius', 'Durchmesser wie einen Radius benutzt', T`\pi \cdot 30^2 \cdot 40 \approx 113\,097`, 'In die Kreisfläche geht der Radius ein, also der halbe Durchmesser. Mit dem ganzen Durchmesser wird das Ergebnis viermal so groß.', 'In die Kreisfläche geht der Radius ein.'),
  rule('kon-umvol-neu', 'Neue Höhe mit altem Durchmesser gerechnet', T`\frac{\pi}{4} \cdot 30^2 \cdot 25 \approx 17\,671`, 'Durchmesser und Höhe müssen zum selben Zeitpunkt gehören: entweder beide vor oder beide nach dem Stauchen.', 'Beide Maße müssen zum selben Zeitpunkt gehören.'),
  rule('kon-umvol-quader', 'Kreis wie ein Quadrat gerechnet', T`30^2 \cdot 40 = 36\,000`, 'Durchmesser mal Durchmesser ist die Fläche eines Quadrats. Der Querschnitt ist aber ein Kreis.', 'Der Querschnitt ist ein Kreis, kein Quadrat.'),
  rule('kon-umvol-mantel', 'Mantelfläche statt Volumen', T`\pi \cdot 30 \cdot 40 \approx 3770`, 'Umfang mal Höhe ergibt die Fläche außen herum. Gefragt ist, was darin steckt.', 'Das ist die Fläche außen herum.'),
  rule('kon-umvol-linear', 'Wurzel beim Durchmesser vergessen', T`30 \cdot \frac{40}{25} = 48`, 'Im selben Maß wie die Höhe abnimmt, wächst der Querschnitt. Der Durchmesser wächst langsamer.', 'So stark wächst der Querschnitt, nicht der Durchmesser.'),
  rule('kon-umvol-gleich', 'Durchmesser unverändert gelassen', T`d_1 = 30`, 'Bleibt der Durchmesser gleich und die Höhe ändert sich, wäre Werkstoff verschwunden oder dazugekommen.', 'Dann hätte sich das Volumen geändert.'),
  rule('kon-umvol-umgekehrt', 'Verhältnis der Höhen umgedreht', T`30 \cdot \sqrt{\frac{25}{40}} \approx 23{,}7`, 'Überleg zuerst ohne Zahlen, ob das Teil an dieser Stelle größer oder kleiner werden muss.', 'Muss das Maß größer oder kleiner werden?'),
  // ---------------------------------------------------------------- Fließspannung
  rule('kon-fliess-ende', 'Nur der Wert am Ende', T`k_f = 600`, 'So viel Widerstand leistet der Werkstoff erst ganz am Schluss. Am Anfang war es weniger.', 'So groß ist sie erst ganz am Schluss.'),
  rule('kon-fliess-anfang', 'Nur der Wert am Anfang', T`k_f = 400`, 'So leicht lässt sich der Werkstoff nur am Anfang verformen. Mit jedem Stück Weg wird er fester.', 'So klein ist sie nur am Anfang.'),
  rule('kon-fliess-summe', 'Zwei Werte addiert, aber nicht halbiert', T`400 + 600 = 1000`, 'Ein Mittelwert liegt immer zwischen den beiden Werten.', 'Ein Mittelwert liegt zwischen den beiden Werten.'),
  rule('kon-fliess-unterschied', 'Unterschied statt Mittelwert', T`600 - 400 = 200`, 'Das ist nur, um wie viel der Werkstoff fester geworden ist.', 'Das ist nur der Zuwachs.'),
  // ---------------------------------------------------------------- Umformarbeit
  rule('kon-umarbeit-dehnung', 'Mit der prozentualen Änderung statt dem Umformgrad', T`\frac{28\,274 \cdot 500 \cdot 0{,}375}{10^6} \approx 5{,}30`, 'In die Arbeit geht der Umformgrad ein, nicht die Änderung geteilt durch das Anfangsmaß.', 'In die Arbeit geht der Umformgrad ein.'),
  rule('kon-umarbeit-grad', 'Umformgrad vergessen', T`\frac{28\,274 \cdot 500}{10^6} \approx 14{,}14`, 'Hier steckt noch nicht darin, wie weit das Teil umgeformt wird.', 'Es fehlt, wie weit das Teil umgeformt wird.'),
  rule('kon-umarbeit-ende', 'Fließspannung am Ende statt Mittelwert', T`\frac{28\,274 \cdot 600 \cdot 0{,}470}{10^6} \approx 7{,}97`, 'So viel Widerstand leistet der Werkstoff nur am Schluss. Für den ganzen Weg brauchst du einen Wert dazwischen.', 'So groß ist die Fließspannung nur am Schluss.'),
  rule('kon-umarbeit-anfang', 'Fließspannung am Anfang statt Mittelwert', T`\frac{28\,274 \cdot 400 \cdot 0{,}470}{10^6} \approx 5{,}32`, 'So wenig Widerstand leistet der Werkstoff nur am Anfang. Für den ganzen Weg brauchst du einen Wert dazwischen.', 'So klein ist die Fließspannung nur am Anfang.'),
  rule('kon-umarbeit-einheit', 'Falsch in Kilojoule umgerechnet', T`\frac{28\,274 \cdot 500 \cdot 0{,}470}{10^3} \approx 6644{,}39`, 'Ein Joule ist ein Newton mal ein Meter, nicht mal ein Millimeter. Beim Umrechnen fehlt noch ein Schritt.', 'Ein Joule ist ein Newton mal ein Meter.'),
  rule('kon-umarbeit-teilen', 'Volumen durch den Umformgrad geteilt', T`\frac{28\,274 \cdot 500}{0{,}470 \cdot 10^6} \approx 30{,}08`, 'Je weiter man umformt, desto mehr Arbeit braucht man. In deiner Rechnung wäre es umgekehrt.', 'Weiter umformen muss mehr Arbeit kosten.'),
  rule('kon-umarbeit-eta-mal', 'Mit dem Wirkungsgrad malgenommen', T`6{,}64 \cdot 0{,}65 \approx 4{,}32`, 'Mit Reibung braucht man mehr Arbeit als ohne. Dein Ergebnis ist kleiner als die ideelle Arbeit.', 'Mit Reibung muss mehr Arbeit herauskommen.'),
  rule('kon-umarbeit-eta-weg', 'Reibung nicht berücksichtigt', T`W = 6{,}64`, 'Das ist noch die ideelle Arbeit. Reibung und das Verschieben im Inneren kosten zusätzlich Arbeit.', 'Das ist noch die ideelle Arbeit.'),
  rule('kon-umarbeit-eta-rest', 'Verlust auf die ideelle Arbeit aufgeschlagen', T`6{,}64 \cdot (1 + 0{,}35) \approx 8{,}96`, 'Der Verlust ist ein Anteil der ganzen Arbeit, nicht der ideellen. Die ideelle Arbeit ist nur der Teil, der ankommt.', 'Der Verlust ist ein Anteil der ganzen Arbeit.'),
  rule('kon-umarbeit-eta-durch', 'Durch den Verlust statt durch den Wirkungsgrad geteilt', T`\frac{6{,}64}{0{,}35} \approx 18{,}97`, 'Geteilt ist hier durch den Anteil, der verloren geht. Welcher Anteil entspricht der ideellen Arbeit?', 'Geteilt ist durch den Anteil, der verloren geht.'),
]
