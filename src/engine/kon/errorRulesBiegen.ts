import type { KonErrorRule } from './errorRules.ts'

// Rechenfehler „Biegen“ (M15 Schritt 5). Katalogbeispiele: Blech 3 mm, Faktor 0,8, Biegekante längs zur Walzrichtung (3,9 mm); Rückfederung
// mit k_R = 0,97, Teil 90° und Innenradius 12 mm, Blech 2 mm (92,8° und 11,61 mm); U-Profil 40, 60, 40 mm aus 3 mm Blech mit
// v = 6,7 mm (126,6 mm). Der Test biegenRechnung.test.ts rechnet jedes Beispiel nach.

const T = String.raw
const course = 'kon-biegen'
const rule = (id: string, name: string, wrongFormula: string, detailed: string, short: string): KonErrorRule => ({ id, course, name, wrongFormula, why: { detailed, short } })

export const BIEGEN_ERROR_RULES: readonly KonErrorRule[] = [
  // ---------------------------------------------------------------- Kleinster Biegeradius
  rule('kon-radius-walzrichtung', 'Zuschlag für die Walzrichtung vergessen', T`0{,}8 \cdot 3 = 2{,}4`, 'Schau auf das Bild: Die Biegekante läuft in dieselbe Richtung wie die Walzlinien. Dann verträgt das Blech weniger Dehnung und braucht mehr Radius.', 'Längs zur Walzrichtung braucht das Blech mehr Radius.'),
  rule('kon-radius-zuschlag', 'Zuschlag ohne Grund dazugezählt', T`(0{,}8 + 0{,}5) \cdot 3 = 3{,}9`, 'Das wäre der Radius für eine Biegekante längs zur Walzrichtung. Schau im Bild noch einmal, wie sie hier liegt.', 'Der Zuschlag gilt nur längs zur Walzrichtung.'),
  rule('kon-radius-halb-mm', '0,5 mm statt halber Blechdicke', T`0{,}8 \cdot 3 + 0{,}5 = 2{,}9`, 'Der Zuschlag hängt von der Blechdicke ab: dickes Blech braucht mehr als dünnes. Ein fester Wert in Millimetern passt nur zufällig.', 'Der Zuschlag wächst mit der Blechdicke.'),
  rule('kon-radius-geteilt', 'Durch den Faktor geteilt', T`\frac{3}{0{,}8} = 3{,}75`, 'Der Faktor sagt, wie viele Blechdicken der Radius mindestens groß sein muss. Damit nimmt man die Dicke mal.', 'Der Faktor zählt Blechdicken, also malnehmen.'),
  rule('kon-radius-nur-c', 'Faktor schon für den Radius gehalten', T`0{,}8 + 0{,}5 = 1{,}3`, 'Der Faktor hat keine Einheit. Er sagt nur, das Wievielfache der Blechdicke der Radius sein muss.', 'Der Faktor ist noch kein Maß in Millimetern.'),
  // ---------------------------------------------------------------- Rückfederung
  rule('kon-feder-winkel', 'Mit dem Faktor malgenommen statt geteilt', T`90 \cdot 0{,}97 = 87{,}3`, 'Das ist weniger als der Zielwinkel, und beim Loslassen geht das Blech noch weiter zurück. Das Werkzeug muss über das Ziel hinaus biegen.', 'Das Werkzeug muss weiter biegen als bis zum Zielwinkel.'),
  rule('kon-feder-prozent', 'Prozente einfach dazugezählt', T`90 \cdot 1{,}03 = 92{,}7`, 'Zurück federt ein Anteil des Winkels am Werkzeug, nicht des Zielwinkels. Darum genügt es nicht, die fehlenden Prozent auf den Zielwinkel zu schlagen.', 'Der Anteil bezieht sich auf den Winkel am Werkzeug.'),
  rule('kon-feder-kehrwert', 'Rückfederungsfaktor umgedreht', T`\frac{90}{87{,}3} \approx 1{,}03`, 'Der Faktor sagt, welcher Teil des Werkzeugwinkels am Teil übrig bleibt. Mehr als alles kann nicht übrig bleiben.', 'Der Faktor ist nie größer als 1.'),
  rule('kon-feder-anteil', 'Zurückgefederten Teil statt des Rests genommen', T`\frac{90 - 87{,}3}{90} = 0{,}03`, 'Das ist der Anteil, der verloren geht. Der Faktor sagt, welcher Anteil übrig bleibt.', 'Gefragt ist der Anteil, der übrig bleibt.'),
  rule('kon-feder-ziel', 'Mit dem Zielwinkel statt mit der Messung gerechnet', T`\frac{90}{100} = 0{,}9`, 'Der Faktor beschreibt, was bei der Probe passiert ist. Dazu gehören der Winkel am Werkzeug und der gemessene Winkel, nicht das Ziel.', 'Zum Faktor gehören die beiden Winkel der Probe.'),
  rule('kon-feder-radius', 'Radius am Werkzeug größer gemacht', T`\frac{12 + 1}{0{,}97} - 1 \approx 12{,}40`, 'Beim Zurückfedern geht der Bogen auf, sein Radius wächst. Überlege, ob das Werkzeug dann enger oder weiter biegen muss.', 'Beim Zurückfedern wächst der Radius.'),
  rule('kon-feder-mitte', 'Halbe Blechdicke vergessen', T`0{,}97 \cdot 12 = 11{,}64`, 'Der Faktor gilt für den Radius in der Mitte des Blechs. Vom Innenradius bis dorthin fehlt noch die halbe Blechdicke.', 'Der Faktor gilt für den Radius in der Blechmitte.'),
  rule('kon-feder-rest', 'Halbe Blechdicke am Ende nicht abgezogen', T`0{,}97 \cdot (12 + 1) = 12{,}61`, 'Das ist der Radius in der Mitte des Blechs. Am Werkzeug braucht man den Radius innen.', 'Das ist noch der Radius in der Blechmitte.'),
  rule('kon-feder-ganz', 'Ganze statt halbe Blechdicke', T`0{,}97 \cdot (12 + 2) - 2 = 11{,}58`, 'Von der Innenseite bis zur Mitte des Blechs ist es nur die halbe Dicke.', 'Bis zur Mitte ist es nur die halbe Dicke.'),
  // ---------------------------------------------------------------- Zuschnitt
  rule('kon-zuschnitt-plus', 'Ausgleichswert dazugezählt', T`140 + 2 \cdot 6{,}7 = 153{,}4`, 'Das Blech kürzt jede Ecke durch den Bogen ab. Der Zuschnitt ist deshalb kürzer als alle Außenmaße zusammen.', 'Der Bogen kürzt die Ecke ab.'),
  rule('kon-zuschnitt-einmal', 'Ausgleichswert nur einmal abgezogen', T`140 - 6{,}7 = 133{,}3`, 'Den Ausgleichswert gibt es an jeder Biegung. Zähl im Bild, wie oft gebogen wird.', 'Der Ausgleichswert zählt an jeder Biegung.'),
  rule('kon-zuschnitt-ohne', 'Ausgleichswert vergessen', T`40 + 60 + 40 = 140`, 'So zählt jede Ecke doppelt, weil sich dort zwei Außenmaße überdecken. Je Biegung muss noch etwas abgezogen werden.', 'Je Biegung muss noch etwas abgezogen werden.'),
  rule('kon-zuschnitt-schenkel', 'Schenkel statt Biegungen gezählt', T`140 - 3 \cdot 6{,}7 = 119{,}9`, 'Du hast so oft abgezogen, wie es Schenkel gibt. Zwischen den Schenkeln liegen aber weniger Biegungen.', 'Es gibt weniger Biegungen als Schenkel.'),
  rule('kon-zuschnitt-innen', 'Blechdicke zusätzlich abgezogen', T`140 - 4 \cdot 3 - 2 \cdot 6{,}7 = 114{,}6`, 'Der Ausgleichswert ist schon für Außenmaße gemacht, darin steckt die Blechdicke. Wer sie vorher abzieht, zieht sie doppelt ab.', 'Der Ausgleichswert gilt schon für Außenmaße.'),
  rule('kon-zuschnitt-innenmass', 'Mit Innenmaßen gerechnet', T`37 + 54 + 37 - 2 \cdot 6{,}7 = 114{,}6`, 'Der Ausgleichswert gilt für Außenmaße. Innenmaße muss man erst umrechnen: An jeder Ecke kommt eine Blechdicke dazu.', 'Innenmaße erst in Außenmaße umrechnen.'),
]
