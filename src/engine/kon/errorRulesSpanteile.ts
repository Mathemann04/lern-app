import type { KonErrorRule } from './errorRules.ts'

// Rechenfehler „Gestaltung spanend gefertigter Teile“ (M15 Schritt 3b). Katalogbeispiele: Welle Ø 40 × 180 mm mit Bund Ø 80 × 20 mm aus
// Rundstahl Ø 80 mm (67,5 % Späne); Gewinde M10, 20 mm lang, Auslauf 7 mm, Kernloch Ø 8,5 mm, Wand 36 mm; Zentrierbohrung bei 640 N
// Gewichtskraft, a = 2 mm, f = 0,3 mm, R_m = 600 N/mm² (2,79 mm). Der Test spanteileRechnung.test.ts rechnet jedes Beispiel nach.

const T = String.raw
const course = 'kon-spanteile'
const rule = (id: string, name: string, wrongFormula: string, detailed: string, short: string): KonErrorRule => ({ id, course, name, wrongFormula, why: { detailed, short } })

export const SPANTEILE_ERROR_RULES: readonly KonErrorRule[] = [
  // ---------------------------------------------------------------- Späne
  rule(
    'kon-span-durchmesser',
    'Durchmesser nicht quadriert',
    T`1 - \frac{80 \cdot 20 + 40 \cdot 180}{80 \cdot 200} = 0{,}45`,
    'Das Volumen eines Zylinders wächst mit dem Quadrat des Durchmessers. Halb so dick heißt nur noch ein Viertel des Volumens.',
    'Beim Volumen zählt der Durchmesser zum Quadrat.',
  ),
  rule(
    'kon-span-rest',
    'Fertigteil statt Späne',
    T`\frac{80^2 \cdot 20 + 40^2 \cdot 180}{80^2 \cdot 200} = 0{,}325`,
    'Das ist der Anteil, der am Teil bleibt. Gefragt ist, was als Späne abfällt.',
    'So viel bleibt übrig. Gefragt ist, was abfällt.',
  ),
  rule(
    'kon-span-laenge',
    'Dicken Bund nicht mitgezählt',
    T`1 - \frac{40^2}{80^2} = 0{,}75`,
    'Du hast gerechnet, als wäre die Welle auf der ganzen Länge dünn. Am Bund fällt aber kein Span an.',
    'Am Bund fällt kein Span an.',
  ),
  rule(
    'kon-span-basis',
    'Durch das Fertigteil geteilt',
    T`\frac{0{,}675}{0{,}325} \approx 2{,}077`,
    'Der Anteil bezieht sich auf das Rohteil, also auf das, was man einkauft. Mehr als das ganze Rohteil kann nie abfallen.',
    'Der Anteil bezieht sich auf das Rohteil.',
  ),
  rule(
    'kon-span-rohteil',
    'Ganzes Rohteil statt der Späne',
    T`7{,}9 \cdot 4 = 31{,}6`,
    'Du hast das ganze Rohteil gerechnet. Ein Teil davon bleibt aber als fertige Welle übrig.',
    'Ein Teil des Rohteils bleibt als Welle übrig.',
  ),
  rule(
    'kon-span-kosten',
    'Zerspanen nicht mitgezählt',
    T`5{,}33 \cdot 1{,}60 \approx 8{,}53`,
    'Du hast nur den Stahl gezählt. Bevor er als Späne auf dem Boden liegt, hat auch das Drehen Geld gekostet.',
    'Auch das Drehen der Späne kostet Geld.',
  ),
  // ---------------------------------------------------------------- Gewindegrundloch
  rule(
    'kon-loch-ohne-auslauf',
    'Auslauf vergessen',
    T`20\,\text{mm}`,
    'So tief muss das nutzbare Gewinde reichen. Darunter braucht der Gewindebohrer aber noch Platz für sein angeschrägtes Ende.',
    'Der Gewindebohrer braucht unter dem Gewinde noch Platz.',
  ),
  rule(
    'kon-loch-abgezogen',
    'Auslauf abgezogen statt dazugezählt',
    T`20 - 7 = 13\,\text{mm}`,
    'Mit deiner Rechnung endet das Kernloch, bevor das Gewinde zu Ende ist. Muss das Loch tiefer oder flacher sein als das Gewinde?',
    'Muss das Loch tiefer oder flacher sein als das Gewinde?',
  ),
  rule(
    'kon-loch-kegel-dabei',
    'Bohrkegel zur Kernlochtiefe gezählt',
    T`20 + 7 + 2{,}55 = 29{,}55\,\text{mm}`,
    'Die Kernlochtiefe misst man nur bis dorthin, wo das Loch seinen vollen Durchmesser hat. Der Kegel darunter zählt nicht mit.',
    'Der Kegel zählt nicht zur Kernlochtiefe.',
  ),
  rule(
    'kon-loch-kegel-vergessen',
    'Bohrkegel vergessen',
    T`20 + 7 = 27\,\text{mm}`,
    'Unter dem zylindrischen Loch steht noch die Spitze, die der Bohrer hinterlässt. Auch sie nimmt Wand weg.',
    'Unter dem Loch steht noch die Spitze des Bohrers.',
  ),
  rule(
    'kon-loch-kegel-nenn',
    'Bohrkegel aus dem Nenndurchmesser',
    T`0{,}3 \cdot 10 = 3\,\text{mm}`,
    'Den Kegel hinterlässt der Bohrer für das Kernloch, nicht der Gewindebohrer. Welchen Durchmesser hat dieser Bohrer?',
    'Welcher Bohrer hinterlässt den Kegel?',
  ),
  rule(
    'kon-loch-kegel-halb',
    'Bohrkegel aus dem Radius',
    T`0{,}3 \cdot 4{,}25 \approx 1{,}28\,\text{mm}`,
    'Die Faustregel mit $0{,}3$ gilt für den ganzen Durchmesser. Du hast nur den halben eingesetzt.',
    'Die Faustregel gilt für den ganzen Durchmesser.',
  ),
  rule(
    'kon-loch-kegel-ganz',
    'Bohrkegel so hoch wie der Durchmesser',
    T`20 + 7 + 8{,}5 = 35{,}5\,\text{mm}`,
    'So hoch ist der Kegel nicht, die Spitze eines Bohrers ist stumpf. In der Aufgabe steht, welcher Teil des Durchmessers zählt.',
    'Die Spitze eines Bohrers ist stumpf.',
  ),
  rule(
    'kon-loch-wand',
    'Verlangte Restwand vergessen',
    T`36 - 7 - 2{,}55 = 26{,}45\,\text{mm}`,
    'So käme die Bohrspitze auf der anderen Seite der Wand heraus. Etwas Wand soll unter ihr stehen bleiben.',
    'So käme die Bohrspitze auf der anderen Seite heraus.',
  ),
  rule(
    'kon-loch-tiefe-rest',
    'Tiefe statt Restwand',
    T`29{,}55\,\text{mm}`,
    'So tief reicht das Loch in die Wand hinein. Gefragt ist, was dahinter noch steht.',
    'Gefragt ist, was hinter dem Loch noch steht.',
  ),
  // ---------------------------------------------------------------- Zentrierbohrung
  rule(
    'kon-zentrier-gewicht',
    'Ganzes Gewicht statt des halben',
    T`1{,}15 \cdot \sqrt{(640 + 900) \cdot \frac{2{,}9}{600}} \approx 3{,}14`,
    'Die Welle liegt auf zwei Spitzen. In die Formel gehört nur die Last, die diese eine Seite trägt.',
    'Die Welle liegt auf zwei Spitzen.',
  ),
  rule(
    'kon-zentrier-masse',
    'Masse statt Gewichtskraft eingesetzt',
    T`F_G = 64\,\text{N}`,
    'Die Formel braucht eine Kraft in Newton. Aus Kilogramm wird sie erst mit der Fallbeschleunigung $g$.',
    'Aus Kilogramm wird erst mit $g$ eine Kraft.',
  ),
  rule(
    'kon-zentrier-faktor',
    'Vorfaktor 1,15 vergessen',
    T`\sqrt{(320 + 900) \cdot \frac{2{,}9}{600}} \approx 2{,}43`,
    'Du hast nach der Wurzel aufgehört. Vor der Wurzel steht in der Formel noch eine Zahl.',
    'Vor der Wurzel steht noch eine Zahl.',
  ),
  rule(
    'kon-zentrier-schnitt',
    'Faktor 2,5 bei der Schnittkraft vergessen',
    T`1{,}15 \cdot \sqrt{(320 + 360) \cdot \frac{2{,}9}{600}} \approx 2{,}08`,
    'In der Klammer steht vor Schnitttiefe, Vorschub und Zugfestigkeit noch ein Faktor. Lies die Formel dort noch einmal.',
    'In der Klammer fehlt noch ein Faktor.',
  ),
  rule(
    'kon-zentrier-nur-gewicht',
    'Schnittkraft weggelassen',
    T`1{,}15 \cdot \sqrt{320 \cdot \frac{2{,}9}{600}} \approx 1{,}43`,
    'Du hast nur das Gewicht gerechnet. Beim Drehen drückt auch der Meißel auf die Spitzen.',
    'Auch der Meißel drückt auf die Spitzen.',
  ),
  rule(
    'kon-zentrier-wurzel',
    'Wurzel vergessen',
    T`1{,}15 \cdot (320 + 900) \cdot \frac{2{,}9}{600} \approx 6{,}78`,
    'Das ist noch die Zahl unter der Wurzel, nur mit dem Vorfaktor. Ihre Einheit wäre $\\text{mm}^2$ statt $\\text{mm}$.',
    'Die Einheit wäre $\\text{mm}^2$ statt $\\text{mm}$.',
  ),
  rule(
    'kon-zentrier-quadrat',
    'Beim Umstellen nicht quadriert',
    T`\frac{3{,}15}{1{,}15} \approx 2{,}74`,
    'Du willst die Wurzel auflösen. Dafür muss man beide Seiten der Gleichung quadrieren.',
    'Eine Wurzel löst man durch Quadrieren auf.',
  ),
  rule(
    'kon-zentrier-abrunden',
    'Zur kleineren Größe abgerundet',
    T`2{,}79 \to 2{,}5`,
    'Die Formel liefert den kleinsten Durchmesser, der die Last noch trägt. Darunter darf man nicht gehen.',
    'Kleiner als berechnet darf die Bohrung nicht sein.',
  ),
  rule(
    'kon-zentrier-gross',
    'Eine Größe zu weit gegangen',
    T`2{,}79 \to 4`,
    'Diese Größe trägt die Last auch, sie ist aber nicht die kleinste, die reicht. Geh die Liste der Reihe nach durch.',
    'Es gibt eine kleinere Größe, die auch reicht.',
  ),
]
