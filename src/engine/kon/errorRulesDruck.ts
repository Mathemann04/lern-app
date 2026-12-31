import type { KonErrorRule } from './errorRules.ts'

// Rechenfehler „Additive Fertigungsverfahren“ und „Gestaltung von 3D-Druck-Teilen“ (M15 Schritt 9). Katalogbeispiele: Teil 36 mm hoch, Schicht 0,2 mm (180
// Schichten), Düse 0,4 mm; Druck 45 min bei 0,2 mm, gesucht bei 0,1 mm (90 min); Toleranz ±0,3 %, mindestens ±0,3 mm, Maß 60 mm; Druck 2 h 30 min zu
// 20 € je Stunde mit 40 g zu 30 € je Kilogramm (51,20 €); Spritzguss: Werkzeug 6000 €, 2 € je Stück gegen 14 € gedruckt (500 Stück); Wand mindestens
// 2,5 mm; Zapfen 5 mm mit 0,5 mm Spalt; Schräge 30 mm weit und 20 mm hoch. Der Test druckRechnung.test.ts rechnet jedes nach.

const T = String.raw
const make = (course: string) => (id: string, name: string, wrongFormula: string, detailed: string, short: string): KonErrorRule => ({ id, course, name, wrongFormula, why: { detailed, short } })
const ad = make('kon-additiv')
const dt = make('kon-druckteile')

export const ADDITIV_ERROR_RULES: readonly KonErrorRule[] = [
  // ---------------------------------------------------------------- Schichten
  ad('kon-schichtzahl-mal', 'Höhe mal Schichtdicke statt geteilt', T`36 \cdot 0{,}2 = 7{,}2`, 'Je dünner die Schicht, desto mehr davon braucht man. Beim Malnehmen kämen bei dünneren Schichten weniger heraus.', 'Dünnere Schichten müssen mehr Schichten ergeben.'),
  ad('kon-schichtzahl-komma', 'Komma um eine Stelle verrutscht', T`\frac{36}{2} = 18`, 'Prüf das Komma: Eine Schicht ist nur Bruchteile eines Millimeters dick. Auf jeden Millimeter Höhe kommen also mehrere Schichten.', 'Auf jeden Millimeter Höhe kommen mehrere Schichten.'),
  ad('kon-schichtzahl-duese', 'Durch die Düse statt durch die Schichtdicke geteilt', T`\frac{36}{0{,}4} = 90`, 'Der Durchmesser der Düse sagt, wie breit ein Strang ist. Für die Höhe zählt, wie dick eine Schicht ist.', 'Die Düse bestimmt die Breite, nicht die Höhe.'),
  ad('kon-schichtzahl-breite', 'Falsches Maß des Teils genommen', T`\frac{50}{0{,}2} = 250`, 'Die Schichten liegen übereinander. Es zählt also nur, wie hoch das Teil auf dem Druckbett steht.', 'Es zählt nur die Höhe auf dem Druckbett.'),
  ad('kon-schichtzahl-umgekehrt', 'Schichtdicke durch Höhe geteilt', T`\frac{0{,}2}{36} \approx 0{,}006`, 'Hier stehen die beiden Zahlen im Bruch vertauscht. Überleg, wie oft die eine in die andere passt.', 'Zähler und Nenner sind vertauscht.'),
  // ---------------------------------------------------------------- Druckzeit
  ad('kon-druckzeit', 'Halbe Schichtdicke, halbe Zeit', T`45 \cdot \frac{0{,}1}{0{,}2} = 22{,}5`, 'Mit dünneren Schichten braucht die Düse für dieselbe Höhe mehr Durchgänge. Die Zeit muss sich also gegenläufig zur Schichtdicke ändern.', 'Dünnere Schichten brauchen mehr Durchgänge, nicht weniger.'),
  ad('kon-druckzeit-gleich', 'Druckzeit unverändert gelassen', T`t = 45`, 'Das Teil bleibt gleich groß, aber die Zahl der Schichten ändert sich. Und jede Schicht kostet Zeit.', 'Die Zahl der Schichten ändert sich, und jede kostet Zeit.'),
  ad('kon-druckzeit-aufschlag', 'Änderung der Schichtdicke in Prozent auf die Zeit gerechnet', T`45 \cdot (1 + 0{,}5) = 67{,}5`, 'Die Änderung der Schichtdicke in Prozent gilt nicht genauso für die Zeit. Vergleiche, wie viele Schichten es vorher und nachher sind.', 'Vergleiche die Zahl der Schichten vorher und nachher.'),
  ad('kon-druckzeit-quadrat', 'Verhältnis zweimal angewendet', T`45 \cdot \left(\frac{0{,}2}{0{,}1}\right)^2 = 180`, 'Die Schichtdicke ändert nur die Höhe einer Schicht, nicht ihre Breite. Das Verhältnis zählt deshalb nur einmal.', 'Das Verhältnis zählt nur einmal.'),
  // ---------------------------------------------------------------- Schicht und Düse
  ad('kon-duese-ganz', 'Schicht so dick wie die Düse', T`h = 0{,}4`, 'Der Strang muss flach auf die Schicht darunter gedrückt werden, sonst haftet er schlecht. Die Faustregel lässt deshalb nur einen Teil des Durchmessers zu.', 'Erlaubt ist nur ein Teil des Durchmessers.'),
  ad('kon-duese-vertauscht', 'Obere und untere Grenze vertauscht', T`0{,}2 \cdot 0{,}4 = 0{,}08`, 'Die Faustregel nennt zwei Grenzen. Lies noch einmal nach, welche für die dünnste und welche für die dickste Schicht gilt.', 'Welche der beiden Grenzen gehört hierher?'),
  ad('kon-duese-geteilt', 'Durchmesser durch den Anteil geteilt', T`\frac{0{,}4}{0{,}75} \approx 0{,}533`, 'Gesucht ist ein Anteil vom Durchmesser. Durch das Teilen wird die Schicht dicker als die Düse.', 'So wäre die Schicht dicker als die Düse.'),
  ad('kon-duese-abzug', 'Anteil abgezogen statt genommen', T`0{,}4 \cdot (1 - 0{,}75) = 0{,}1`, 'Die Prozentzahl sagt schon, wie viel vom Durchmesser gilt. Sie wird nicht noch von 100 % abgezogen.', 'Die Prozentzahl wird nicht von 100 % abgezogen.'),
  // ---------------------------------------------------------------- Toleranz
  ad('kon-toleranz-mindest', 'Mindestwert der Toleranz übersehen', T`0{,}3\,\% \cdot 60 = 0{,}18`, 'In der Angabe stehen zwei Werte: ein Anteil und ein Mindestwert. Genauer als der Mindestwert druckt das Gerät nie.', 'Genauer als der Mindestwert druckt das Gerät nie.'),
  ad('kon-toleranz-immer', 'Immer den Mindestwert genommen', T`T = 0{,}3`, 'Der Mindestwert gilt nur für kleine Maße. Rechne nach, was der Anteil bei dieser Länge ergibt.', 'Was ergibt der Anteil bei dieser Länge?'),
  ad('kon-toleranz-summe', 'Anteil und Mindestwert addiert', T`0{,}18 + 0{,}3 = 0{,}48`, 'Die beiden Werte gelten nicht zusammen, sondern nur der eine oder der andere.', 'Es gilt nur einer der beiden Werte.'),
  ad('kon-toleranz-prozent', 'Komma bei Prozent verrutscht', T`0{,}03 \cdot 60 = 1{,}8`, 'Prozent heißt Hundertstel. Prüf, wie viele Stellen das Komma dafür wandern muss.', 'Prozent heißt Hundertstel, prüf das Komma.'),
  ad('kon-toleranz-grenze-hundert', 'Prozent wie eine gewöhnliche Zahl benutzt', T`\frac{0{,}3}{0{,}5} = 0{,}6`, 'Der Anteil steht in Prozent. Setz zur Probe deine Länge ein: Was ergibt der Anteil davon?', 'Der Anteil steht in Prozent.'),
  ad('kon-toleranz-grenze-umgekehrt', 'Anteil durch Mindestwert geteilt', T`\frac{0{,}5}{0{,}3} \cdot 100 \approx 166{,}7`, 'Hier stehen die beiden Werte im Bruch vertauscht. Setz deine Länge zur Probe in den Anteil ein.', 'Mach die Probe: Setz deine Länge in den Anteil ein.'),
  ad('kon-toleranz-grenze-mal', 'Mindestwert mit dem Anteil malgenommen', T`0{,}3 \cdot 0{,}5 \cdot 100 = 15`, 'Je kleiner der Anteil, desto länger muss das Teil sein, bis er den Mindestwert erreicht. Beim Malnehmen wäre es umgekehrt.', 'Ein kleinerer Anteil muss eine größere Länge ergeben.'),
  ad('kon-spiel-eins', 'Nur eines der beiden Teile berücksichtigt', T`s = 0{,}3`, 'Beide Teile sind gedruckt, und beide weichen ab. Stell dir den ungünstigsten Fall bei jedem der beiden vor.', 'Beide Teile weichen vom Maß ab.'),
  ad('kon-spiel-doppelt', 'Abweichung nach oben und unten zusammengezählt', T`4 \cdot 0{,}3 = 1{,}2`, 'Jedes Teil weicht im ungünstigsten Fall nur in eine Richtung ab: Der Zapfen wird größer, oder das Loch wird kleiner. Beides zugleich in beide Richtungen geht nicht.', 'Jedes Teil weicht nur in eine Richtung ab.'),
  ad('kon-spiel-halb', 'Abweichung halbiert', T`\frac{0{,}3}{2} = 0{,}15`, 'Der Wert hinter dem Zeichen ± gilt schon für jede Richtung einzeln. Er wird nicht noch geteilt.', 'Der Wert hinter ± gilt für jede Richtung einzeln.'),
  // ---------------------------------------------------------------- Kosten
  ad('kon-druckkosten-ohne', 'Werkstoff vergessen', T`2{,}5 \cdot 20 = 50`, 'Bezahlt wird nicht nur die Zeit auf der Maschine. Was wird beim Drucken noch verbraucht?', 'Was wird beim Drucken noch verbraucht?'),
  ad('kon-druckkosten-gramm', 'Preis je Kilogramm auf jedes Gramm angewendet', T`40 \cdot 30 = 1200`, 'Der Preis gilt für ein ganzes Kilogramm. Rechne die Masse zuerst in Kilogramm um.', 'Rechne die Masse zuerst in Kilogramm um.'),
  ad('kon-druckkosten-zeit', 'Minuten wie Hundertstel einer Stunde gelesen', T`2{,}30 \cdot 20 = 46`, 'Eine Stunde hat 60 Minuten, nicht 100. Rechne die Minuten zuerst in einen Teil einer Stunde um.', 'Eine Stunde hat 60 Minuten, nicht 100.'),
  ad('kon-druckkosten-nur', 'Nur den Werkstoff gerechnet', T`0{,}04 \cdot 30 = 1{,}20`, 'Der Werkstoff ist beim Drucken meist der kleinere Posten. Es fehlt, was die Maschine in dieser Zeit kostet.', 'Es fehlt, was die Maschine kostet.'),
  ad('kon-druckkosten-angefangen', 'Auf ganze Stunden gerundet', T`3 \cdot 20 = 60`, 'Von angefangenen Stunden steht nichts in der Aufgabe. Rechne mit der genauen Zeit.', 'Rechne mit der genauen Zeit.'),
  ad('kon-werkzeug-ohne', 'Kosten je Spritzgussteil vergessen', T`\frac{6000}{14} \approx 429`, 'Auch ein Spritzgussteil kostet etwas. Zähl nur, was man mit jedem Stück gegenüber dem Drucken spart.', 'Es zählt nur die Ersparnis je Stück.'),
  ad('kon-werkzeug-summe', 'Kosten je Stück addiert', T`\frac{6000}{14 + 2} = 375`, 'Das Werkzeug bezahlt sich aus dem, was man je Stück spart. Das ist ein Unterschied, keine Summe.', 'Gesucht ist der Unterschied je Stück.'),
  ad('kon-werkzeug-guss', 'Durch die Kosten des Spritzgussteils geteilt', T`\frac{6000}{2} = 3000`, 'So findest du nur, wann die Spritzgussteile so viel gekostet haben wie ihr Werkzeug. Verglichen werden soll aber mit dem Drucken.', 'Verglichen werden soll mit dem Drucken.'),
  ad('kon-werkzeug-gedruckt', 'Werkzeug auch beim Drucken gerechnet', T`6000 + 300 \cdot 14 = 10\,200`, 'Das Werkzeug braucht nur eines der beiden Verfahren. Der Drucker baut das Teil direkt aus den Daten.', 'Der Drucker braucht kein Werkzeug.'),
  ad('kon-werkzeug-weg', 'Werkzeug vergessen', T`300 \cdot 2 = 600`, 'Bevor das erste Teil gespritzt werden kann, muss etwas gekauft werden. Das fehlt in deiner Rechnung.', 'Was muss man vor dem ersten Teil kaufen?'),
  ad('kon-werkzeug-einmal', 'Nur ein Stück gerechnet', T`6000 + 2 = 6002`, 'Die Kosten je Stück fallen für jedes Teil an, nicht nur einmal.', 'Die Kosten je Stück fallen für jedes Teil an.'),
]

export const DRUCKTEILE_ERROR_RULES: readonly KonErrorRule[] = [
  // ---------------------------------------------------------------- Überhangwinkel
  dt('kon-winkel-bezug', 'Winkel zur Senkrechten nicht umgerechnet', T`35`, 'Der angegebene Winkel ist von der Senkrechten aus gemessen, die Grenze gilt aber vom Druckbett aus. Beide Winkel ergänzen sich zu einem rechten Winkel.', 'Die Grenze gilt vom Druckbett aus gemessen.'),
  dt('kon-winkel-gestreckt', 'Von 180° statt von 90° abgezogen', T`180 - 35 = 145`, 'Zwischen Druckbett und Senkrechter liegt ein rechter Winkel, kein gestreckter.', 'Zwischen Druckbett und Senkrechter liegt ein rechter Winkel.'),
  dt('kon-winkel-plus', 'Winkel zu 90° addiert', T`90 + 35 = 125`, 'Die Schräge liegt zwischen Druckbett und Senkrechter. Ihr Winkel ist also kleiner als ein rechter Winkel.', 'Der Winkel muss kleiner als 90° sein.'),
  dt('kon-winkel-tausch', 'Höhe und Weite vertauscht', T`\frac{30}{20} = 1{,}5`, 'Der Tangens ist Gegenkathete durch Ankathete. Vom Winkel am Druckbett aus gesehen liegt die Höhe gegenüber.', 'Die Höhe liegt dem Winkel gegenüber.'),
  dt('kon-winkel-prozent', 'Steigung in Prozent für den Winkel gehalten', T`\frac{20}{30} \cdot 100 \approx 66{,}7`, 'Das ist die Steigung in Prozent, kein Winkel. Zum Winkel kommst du mit der Umkehrung des Tangens.', 'Das ist die Steigung in Prozent, kein Winkel.'),
  dt('kon-winkel-sinus', 'Sinus statt Tangens benutzt', T`\frac{20}{30} \approx 0{,}667`, 'Gegeben sind die beiden Seiten am rechten Winkel, nicht die Länge der Schräge selbst. Dazu gehört der Tangens.', 'Gegeben sind die Seiten am rechten Winkel.'),
  // ---------------------------------------------------------------- Lage: Schichten und Zeit
  dt('kon-winkel-fest', 'Immer mit 45° gerechnet', T`h = w = 20`, 'Gleich hoch wie weit ist eine Schräge nur bei 45°. Setz die Grenze ein, die in der Aufgabe steht.', 'Gleich hoch wie weit gilt nur bei 45°.'),
  dt('kon-lage-mass', 'Maß der anderen Lage genommen', T`\frac{60}{0{,}2} = 300`, 'Achte darauf, welches Maß in dieser Lage nach oben zeigt. Nur in dieser Richtung liegen Schichten übereinander.', 'Welches Maß zeigt in dieser Lage nach oben?'),
  dt('kon-lage-mal', 'Höhe mal Schichtdicke statt geteilt', T`15 \cdot 0{,}2 = 3`, 'Gesucht ist, wie oft eine Schicht in die Höhe passt.', 'Wie oft passt eine Schicht in die Höhe?'),
  dt('kon-lage-duese', 'Durch die Düse statt durch die Schichtdicke geteilt', T`\frac{15}{0{,}4} = 37{,}5`, 'Die Düse bestimmt, wie breit ein Strang ist. Für die Höhe zählt die Schichtdicke.', 'Für die Höhe zählt die Schichtdicke.'),
  dt('kon-lage-summe', 'Schichten beider Lagen addiert', T`300 + 75 = 375`, 'Das Teil wird nur einmal gedruckt, entweder in der einen oder in der anderen Lage. Gefragt ist der Vergleich.', 'Gedruckt wird nur in einer Lage.'),
  // ---------------------------------------------------------------- Wand und Spalt
  dt('kon-wand-krumm', 'Mindestdicke nicht auf ganze Bahnen gebracht', T`s = 2{,}5`, 'Die Düse legt nur ganze Bahnen. Passt keine ganze Zahl von Bahnen in die Wand, bleibt eine Lücke oder es wird zu viel aufgetragen.', 'Die Düse legt nur ganze Bahnen.'),
  dt('kon-wand-ab', 'Auf weniger Bahnen abgerundet', T`6 \cdot 0{,}4 = 2{,}4`, 'So wird die Wand dünner als verlangt. Rechne nach, wie viele Bahnen mindestens nötig sind.', 'So wird die Wand dünner als verlangt.'),
  dt('kon-wand-mehr', 'Eine Bahn mehr als nötig', T`8 \cdot 0{,}4 = 3{,}2`, 'Das hält auch, kostet aber unnötig Zeit und Werkstoff. Gesucht ist die dünnste Wand, die reicht.', 'Gesucht ist die dünnste Wand, die reicht.'),
  dt('kon-wand-schicht', 'Mit der Schichtdicke statt mit der Düse gerechnet', T`13 \cdot 0{,}2 = 2{,}6`, 'Die Schichtdicke zählt nach oben. Wie breit eine Bahn ist, bestimmt die Düse.', 'Die Breite einer Bahn bestimmt die Düse.'),
  dt('kon-bahn-mal', 'Dicke mal Düse statt geteilt', T`6 \cdot 0{,}5 = 3`, 'Gesucht ist, wie oft eine Bahn nebeneinander in die Wand passt.', 'Wie oft passt eine Bahn in die Wand?'),
  dt('kon-bahn-schicht', 'Durch die Schichtdicke geteilt', T`\frac{6}{0{,}2} = 30`, 'Durch die Schichtdicke teilt man, wenn es um die Höhe geht. Bahnen liegen nebeneinander, und ihre Breite kommt von der Düse.', 'Bahnen liegen nebeneinander, nicht übereinander.'),
  dt('kon-bahn-doppelt', 'Beide Seiten doppelt gezählt', T`2 \cdot \frac{6}{0{,}4} = 30`, 'Die Dicke der Wand reicht schon von der einen Seite bis zur anderen. Verdoppelt wird nichts.', 'Die Wanddicke reicht schon von Seite zu Seite.'),
  dt('kon-bahn-eine', 'Eine Bahn zu viel gezählt', T`15 + 1 = 16`, 'Prüf mit deiner Zahl, wie dick die Wand würde.', 'Wie dick würde die Wand mit deiner Zahl?'),
  dt('kon-spalt-einseitig', 'Spalt nur auf einer Seite gerechnet', T`5 + 0{,}5 = 5{,}5`, 'Der Spalt läuft rings um den Zapfen. Im Durchmesser zählt er also öfter als einmal.', 'Der Spalt läuft rings um den Zapfen.'),
  dt('kon-spalt-weg', 'Spalt vergessen', T`d = 5`, 'So berühren sich Zapfen und Loch schon in der Zeichnung und verschmelzen beim Drucken.', 'So verschmelzen Zapfen und Loch beim Drucken.'),
  dt('kon-spalt-minus', 'Spalt abgezogen statt addiert', T`5 - 2 \cdot 0{,}5 = 4`, 'So wäre das Loch kleiner als der Zapfen, der sich darin drehen soll.', 'So wäre das Loch kleiner als der Zapfen.'),
  dt('kon-spalt-mal', 'Spalt dreifach gerechnet', T`5 + 3 \cdot 0{,}5 = 6{,}5`, 'Zähl nach, wie oft der Spalt auf einer Linie quer durch die Mitte vorkommt.', 'Wie oft kommt der Spalt quer durch die Mitte vor?'),
]
