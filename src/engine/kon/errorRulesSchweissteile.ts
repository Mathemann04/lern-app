import type { KonErrorRule } from './errorRules.ts'

// Rechenfehler „Gestaltung von Schweißverbindungen“ (M15 Schritt 6). Katalogbeispiele: dünne Naht 4 mm dick, 300 mm lang (Tragfläche 1200 mm²,
// Schweißgut 4800 mm³), dicke Naht 10 mm dick, 120 mm lang (dieselbe Tragfläche, Schweißgut 12 000 mm³); ein stehendes Blech, 150 mm lang und
// 12 mm dick, auf einer 250 mm langen Platte; gesparte Naht 1500 mm bei 500 mm in der Minute, 72 € je Stunde, Werkzeug 1800 €.
// Der Test schweissteileRechnung.test.ts rechnet jedes Beispiel nach.

const T = String.raw
const course = 'kon-schweissteile'
const rule = (id: string, name: string, wrongFormula: string, detailed: string, short: string): KonErrorRule => ({ id, course, name, wrongFormula, why: { detailed, short } })

export const SCHWEISSTEILE_ERROR_RULES: readonly KonErrorRule[] = [
  // ---------------------------------------------------------------- Tragfläche
  rule('kon-naht-flaeche-quadrat', 'Nahtdicke bei der Tragfläche quadriert', T`4^2 \cdot 300 = 4800`, 'Die Tragfläche ist ein Rechteck: Dicke der Naht mal ihre Länge. Zweimal zählt die Dicke nur beim Schweißgut.', 'Die Tragfläche ist ein Rechteck aus Dicke und Länge.'),
  rule('kon-naht-flaeche-schenkel', 'Breite der Naht statt ihrer Dicke genommen', T`2 \cdot 4 \cdot 300 = 2400`, 'Die Naht reißt dort, wo sie am dünnsten ist. Dort misst sie nur ihre Dicke und nicht die ganze Breite an der Oberfläche.', 'Es zählt die dünnste Stelle der Naht.'),
  rule('kon-naht-flaeche-halb', 'Tragfläche halbiert', T`\frac{4 \cdot 300}{2} = 600`, 'Halbiert wird nur beim Dreieck im Querschnitt. Die Tragfläche ist ein Rechteck.', 'Die Tragfläche ist kein Dreieck.'),
  rule('kon-naht-seite', 'Nur eine Seite gezählt', T`4 \cdot 150 = 600`, 'Lies nach, wo überall geschweißt wird. Hier ist erst die Hälfte der Nähte gezählt.', 'Hier ist erst die Hälfte der Nähte gezählt.'),
  // ---------------------------------------------------------------- Schweißgut
  rule('kon-naht-volumen-einfach', 'Mit der Tragfläche statt dem Querschnitt gerechnet', T`4 \cdot 300 = 1200`, 'Das ist die Tragfläche. Fürs Schweißgut brauchst du den ganzen Querschnitt der Naht, also das Dreieck.', 'Das ist die Tragfläche, nicht das Schweißgut.'),
  rule('kon-naht-volumen-halb', 'Grundseite des Dreiecks zu kurz angenommen', T`\frac{4 \cdot 4}{2} \cdot 300 = 2400`, 'Die Nahtdicke ist die Höhe des Dreiecks. Seine Grundseite ist doppelt so lang wie die Höhe, nicht gleich lang.', 'Die Grundseite ist doppelt so lang wie die Höhe.'),
  rule('kon-naht-volumen-doppelt', 'Dreieck wie ein Rechteck gerechnet', T`2 \cdot 4 \cdot 4 \cdot 300 = 9600`, 'Grundseite mal Höhe ergibt ein Rechteck. Der Querschnitt der Naht ist aber ein Dreieck.', 'Der Querschnitt ist ein Dreieck, kein Rechteck.'),
  // ---------------------------------------------------------------- Nahtlänge am Bauteil
  rule('kon-naht-umfang', 'Seiten ohne Naht mitgezählt', T`2 \cdot (150 + 12) = 324`, 'Es zählen nur die Kanten, an denen wirklich geschweißt wird. Lies nach, welche das sind.', 'Es zählen nur Kanten, an denen geschweißt wird.'),
  rule('kon-naht-platte', 'Mit der Platte statt dem aufgeschweißten Teil gerechnet', T`2 \cdot 250 = 500`, 'Die Naht läuft dort, wo sich beide Teile berühren. So groß wie die Platte ist diese Stelle nicht.', 'Die Naht läuft nur dort, wo sich beide Teile berühren.'),
  rule('kon-naht-luecken', 'Lücken zwischen den Nahtstücken mitgezählt', T`2 \cdot (4 \cdot 40 + 3 \cdot 50) = 620`, 'In den Lücken liegt keine Naht. Dort trägt nichts, und dort braucht es kein Schweißgut.', 'In den Lücken liegt keine Naht.'),
  rule('kon-naht-stuecke', 'Nur ein Nahtstück gezählt', T`2 \cdot 40 = 80`, 'Auf jeder Seite sitzen mehrere Nahtstücke. Zähl alle zusammen.', 'Auf jeder Seite sitzen mehrere Nahtstücke.'),
  // ---------------------------------------------------------------- nötige und neue Länge
  rule('kon-naht-eine', 'Gesamtlänge statt Länge je Seite', T`\frac{1200}{4} = 300`, 'So lang müssen alle Nähte zusammen sein. Gefragt ist die Naht auf einer Seite.', 'So lang sind alle Nähte zusammen.'),
  rule('kon-naht-laenge-quadrat', 'Durch das Quadrat der Nahtdicke geteilt', T`\frac{1200}{2 \cdot 4^2} = 37{,}5`, 'Durch das Quadrat teilt man, wenn das Schweißgut gegeben ist. Hier ist es die Tragfläche.', 'Gegeben ist die Tragfläche, nicht das Schweißgut.'),
  rule('kon-naht-laenge-mal', 'Malgenommen statt geteilt', T`\frac{1200 \cdot 4}{2} = 2400`, 'Fläche ist Dicke mal Länge. Um auf die Länge zu kommen, musst du zurückrechnen.', 'Von der Fläche zur Länge rechnest du zurück.'),
  rule('kon-naht-laenge-gleich', 'Länge unverändert gelassen', T`L = 120`, 'Bei gleicher Länge trägt die dünnere Naht mit weniger Fläche. Das muss sie an anderer Stelle ausgleichen.', 'Dann trägt die dünnere Naht mit weniger Fläche.'),
  rule('kon-naht-laenge-umgekehrt', 'Verhältnis der Nahtdicken umgedreht', T`\frac{120 \cdot 4}{10} = 48`, 'Damit würde die dünnere Naht auch noch kürzer. Welche Fläche hätte sie dann?', 'Die dünnere Naht würde auch noch kürzer.'),
  rule('kon-naht-laenge-quadratisch', 'Schweißgut statt Tragfläche gleich gelassen', T`\frac{10^2 \cdot 120}{4^2} = 750`, 'So brauchen beide Nähte gleich viel Schweißgut. Gleich bleiben soll aber die Fläche, mit der sie tragen.', 'Gleich bleiben soll die Tragfläche.'),
  rule('kon-naht-platz', 'Platz und Nahtlänge falsch verglichen', T`300 \le 240`, 'Stell die beiden Längen nebeneinander: Welche ist verfügbar, welche wird gebraucht?', 'Welche Länge ist verfügbar, welche wird gebraucht?'),
  // ---------------------------------------------------------------- Vergleich
  rule('kon-naht-anteil', 'Rest statt Ersparnis angegeben', T`\frac{4800}{12000} \cdot 100\,\% = 40\,\%`, 'So viel braucht die dünne Naht noch. Gefragt ist, was wegfällt.', 'So viel braucht sie noch. Gefragt ist, was wegfällt.'),
  rule('kon-naht-bezug', 'Auf die falsche Naht bezogen', T`\frac{12000 - 4800}{4800} \cdot 100\,\% = 150\,\%`, 'Hier ist durch die dünne Naht geteilt. Verglichen wird aber mit der dicken, sie ist das Ganze.', 'Das Ganze ist hier die dicke Naht.'),
  rule('kon-naht-quadrat-ersparnis', 'Längere Naht nicht berücksichtigt', T`\frac{12000 - 4^2 \cdot 120}{12000} \cdot 100\,\% = 84\,\%`, 'Hier ist die dünne Naht so kurz wie die dicke. Damit sie genug trägt, ist sie aber länger.', 'Die dünne Naht ist länger als die dicke.'),
  rule('kon-naht-traegt', 'Zu schwache Naht gewählt', T`4 \cdot 250 = 1000 < 1200`, 'Rechne für diese Naht Dicke mal Länge und vergleiche mit der verlangten Fläche.', 'Rechne Dicke mal Länge und vergleiche.'),
  rule('kon-naht-mehr-gut', 'Naht mit mehr Schweißgut gewählt', T`10^2 \cdot 120 > 4^2 \cdot 300`, 'Diese Naht trägt genug. Vergleiche ihr Schweißgut mit dem der anderen Nähte, die auch genug tragen.', 'Sie trägt genug. Geht es mit weniger Schweißgut?'),
  // ---------------------------------------------------------------- Zeit, Geld, Stückzahl
  rule('kon-schweiss-zeit-umgekehrt', 'Bruch umgedreht', T`\frac{500}{1500} \approx 0{,}33`, 'Eine längere Naht dauert länger. In deiner Rechnung wäre es umgekehrt.', 'Eine längere Naht muss länger dauern.'),
  rule('kon-schweiss-zeit-kanten', 'Zwei Kanten doppelt gezählt', T`2 \cdot \frac{1500}{500} = 6`, 'Die angegebene Länge gilt schon für das ganze Stück, also für beide Kanten zusammen.', 'Die Länge gilt schon für das ganze Stück.'),
  rule('kon-schweiss-zeit-stunde', 'Sekunden statt Minuten', T`60 \cdot \frac{1500}{500} = 180`, 'Die Geschwindigkeit gilt je Minute, also kommen beim Teilen schon Minuten heraus.', 'Beim Teilen kommen schon Minuten heraus.'),
  rule('kon-schweiss-lohn-stunde', 'Minuten mit dem Preis der Stunde malgenommen', T`3 \cdot 72 = 216`, 'Der Preis gilt für eine ganze Stunde. Rechne zuerst aus, was eine Minute kostet.', 'Der Preis gilt für eine ganze Stunde.'),
  rule('kon-schweiss-lohn-ganz', 'Eine ganze Stunde je Stück gerechnet', T`1 \cdot 72 = 72`, 'So viel kostet eine Stunde. Gespart werden je Stück nur wenige Minuten.', 'Gespart werden je Stück nur wenige Minuten.'),
  rule('kon-schweiss-lohn-geteilt', 'Preis durch die Zeit geteilt', T`\frac{72}{3} = 24`, 'Mehr gesparte Zeit muss mehr Geld bringen. Beim Teilen wäre es umgekehrt.', 'Mehr gesparte Zeit muss mehr Geld bringen.'),
  rule('kon-schweiss-lohn-hundert', 'Mit 100 Minuten je Stunde gerechnet', T`\frac{3 \cdot 72}{100} = 2{,}16`, 'Eine Stunde hat keine 100 Minuten.', 'Eine Stunde hat keine 100 Minuten.'),
  rule('kon-schweiss-stueck-lohn', 'Durch den Preis der Stunde geteilt', T`\frac{1800}{72} = 25`, 'Das Werkzeug bezahlt sich über das, was jedes einzelne Stück spart. Der Preis einer Stunde sagt das nicht.', 'Es zählt, was jedes einzelne Stück spart.'),
  rule('kon-schweiss-stueck-mal', 'Malgenommen statt geteilt', T`1800 \cdot 3{,}60 = 6480`, 'Je mehr ein Stück spart, desto früher ist das Werkzeug bezahlt. In deiner Rechnung wäre es umgekehrt.', 'Je mehr ein Stück spart, desto früher ist das Werkzeug bezahlt.'),
  rule('kon-schweiss-stueck-zeit', 'Euro durch Minuten geteilt', T`\frac{1800}{3} = 600`, 'Teile Geld durch Geld. Die Minuten hast du schon in einen Betrag umgerechnet.', 'Teile Geld durch Geld, nicht durch Minuten.'),
  rule('kon-schweiss-seite', 'Stückzahl falsch verglichen', T`900 < 500`, 'Vergleiche beide Stückzahlen: Ist das Werkzeug bei der geplanten schon bezahlt oder noch nicht?', 'Ist das Werkzeug bei dieser Stückzahl schon bezahlt?'),
]
