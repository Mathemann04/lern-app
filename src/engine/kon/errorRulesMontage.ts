import type { KonErrorRule } from './errorRules.ts'

// Rechenfehler „Montagegerecht gestalten“ (M15 Schritt 3a). Katalogbeispiele: Fügezeit scharfkantig 5 s, Bohrung angefast 3,5 s; Montage
// aus 4 Teilen zu je 3 s, 6 Schrauben zu je 8 s und einem Messen mit 20 s; Einzelteile 3,00 € und Montage 1,50 € gegen 1,20 €, Werkzeug
// 33 000 €; Platte mit vier Bohrungen im Rechteck (docs/PLAN-M15.md). Der Test montageRechnung.test.ts rechnet jedes Beispiel nach.

const T = String.raw
const course = 'kon-montage'
const rule = (id: string, name: string, wrongFormula: string, detailed: string, short: string): KonErrorRule => ({ id, course, name, wrongFormula, why: { detailed, short } })

export const MONTAGE_ERROR_RULES: readonly KonErrorRule[] = [
  // ---------------------------------------------------------------- Fügezeit
  rule(
    'kon-fuegezeit',
    'Fase am Stift und an der Bohrung vertauscht',
    T`0{,}7 \cdot 5 = 3{,}5`,
    'Zu jeder Fase gehört ihr eigener Anteil. Schau noch einmal nach, welches der beiden Teile hier angefast ist.',
    'Welches Teil ist hier angefast, Stift oder Bohrung?',
  ),
  rule(
    'kon-fuege-abgezogen',
    'Anteil als Ersparnis gelesen',
    T`(1 - 0{,}6) \cdot 5 = 2`,
    'Die Prozentzahl sagt, wie viel Zeit noch gebraucht wird, nicht, wie viel wegfällt.',
    'Die Prozentzahl ist die Zeit, die bleibt.',
  ),
  rule(
    'kon-fuege-mal',
    'Mal und geteilt verwechselt',
    T`\frac{5}{0{,}6} \approx 8{,}33`,
    'Prüfe die Richtung: Mit Fase geht es schneller, ohne Fase langsamer. Deine Zahl ändert sich in die falsche Richtung.',
    'Mit Fase geht es schneller, ohne langsamer. Passt deine Zahl dazu?',
  ),
  rule(
    'kon-fuege-basis',
    'Von der falschen Zeit aus gerechnet',
    T`0{,}6 \cdot 3{,}5 = 2{,}1`,
    'Beide Anteile gelten im Vergleich zu scharfkantigen Teilen. Die gegebene Zeit gehört aber schon zu einer angefasten Ausführung.',
    'Die Anteile beziehen sich immer auf scharfkantige Teile.',
  ),
  rule(
    'kon-fuege-neu',
    'Neue Zeit statt Ersparnis',
    T`0{,}6 \cdot 5 = 3`,
    'Das ist die Zeit mit der besseren Ausführung. Gefragt ist der Unterschied zur alten.',
    'Gefragt ist der Unterschied, nicht die neue Zeit.',
  ),
  rule(
    'kon-fuege-einer',
    'Nur eine Fügestelle gerechnet',
    T`5 - 3 = 2`,
    'Das gilt für eine einzelne Stelle. Wie oft kommt sie in einem Gerät vor?',
    'Wie viele solche Stellen hat das Gerät?',
  ),
  // ---------------------------------------------------------------- Montagezeit
  rule(
    'kon-montage-anzahl',
    'Anzahl der Vorgänge vergessen',
    T`3 + 8 + 20 = 31`,
    'Die Zeit in der Tabelle gilt für einen Vorgang. Jede Zeile zählt so oft, wie ihre Anzahl sagt.',
    'Jede Zeile zählt so oft, wie ihre Anzahl sagt.',
  ),
  rule(
    'kon-montage-neben',
    'Messen, Prüfen oder Umrüsten weggelassen',
    T`4 \cdot 3 + 6 \cdot 8 = 60`,
    'Auch Messen, Prüfen, Wenden und Werkzeug wechseln kosten Zeit, obwohl dabei kein Teil dazukommt. Geh die Tabelle Zeile für Zeile durch.',
    'Auch Vorgänge ohne neues Teil kosten Zeit.',
  ),
  rule(
    'kon-zeit-minuten',
    'Minute mit 100 Sekunden gerechnet',
    T`\frac{150}{100} = 1{,}5`,
    'Eine Minute hat $60$ Sekunden, nicht $100$.',
    'Eine Minute hat $60$ Sekunden.',
  ),
  rule(
    'kon-zeit-stunden',
    'Sekunden durch 60 statt durch 3600 geteilt',
    T`\frac{7200}{60} = 120`,
    'Geteilt durch $60$ hast du Minuten. Bis zur Stunde fehlt noch ein Schritt.',
    'Durch $60$ geteilt sind es erst Minuten.',
  ),
  // ---------------------------------------------------------------- Bauweisen
  rule(
    'kon-bau-ohne-montage',
    'Montage nicht mitgerechnet',
    T`3{,}00 - 1{,}20 = 1{,}80`,
    'Bei mehreren Teilen kommt zu den Teilen noch die Zeit, sie zusammenzusetzen. Auch die kostet Geld.',
    'Auch das Zusammensetzen kostet Geld.',
  ),
  rule(
    'kon-bau-summe',
    'Kosten je Stück addiert statt verglichen',
    T`\frac{33\,000}{4{,}50 + 1{,}20} \approx 5789`,
    'Das Werkzeug bezahlt sich aus dem, was jedes Stück spart. Das ist ein Unterschied, keine Summe.',
    'Das Werkzeug bezahlt sich aus der Ersparnis je Stück.',
  ),
  rule(
    'kon-bau-eine',
    'Nur durch die Kosten einer Bauweise geteilt',
    T`\frac{33\,000}{1{,}20} = 27\,500`,
    'Jedes Stück spart nur, was es weniger kostet als bisher. Dafür brauchst du die Kosten beider Bauweisen.',
    'Für die Ersparnis brauchst du beide Bauweisen.',
  ),
  rule(
    'kon-bau-seite',
    'Seiten der Grenze vertauscht',
    T`6000 < 10\,000 \Rightarrow \text{ein Teil}`,
    'Das Werkzeug muss sich erst bezahlt machen. Überleg, ob die geplante Menge dafür groß genug ist.',
    'Reicht die Menge, um das Werkzeug zu bezahlen?',
  ),
  // ---------------------------------------------------------------- Lagen zählen
  rule(
    'kon-lagen-wenden',
    'Wenden vergessen',
    T`2 \text{ statt } 4`,
    'Eine Platte kann man nicht nur drehen, sondern auch mit der Rückseite nach vorn auflegen. Prüfe beide Seiten.',
    'Die Platte lässt sich auch mit der Rückseite nach vorn auflegen.',
  ),
  rule(
    'kon-lagen-drehen',
    'Drehen vergessen',
    T`2 \text{ statt } 4`,
    'Du hast die Platte nur gewendet. Dreh sie in Gedanken auch weiter und prüfe jedes Mal die Bohrungen.',
    'Dreh die Platte in Gedanken auch weiter.',
  ),
  rule(
    'kon-lagen-alle',
    'Lagen gezählt, die gar nicht passen',
    T`8 \text{ statt } 4`,
    'Nicht jede Drehung passt. In jeder Lage muss jede Bohrung auf einem Gewinde liegen, auch in der Größe.',
    'In jeder Lage muss jede Bohrung auf einem Gewinde liegen.',
  ),
  rule(
    'kon-lagen-eine',
    'Nur an die gedachte Lage gedacht',
    T`1 \text{ statt } 4`,
    'So denkt, wer die Platte schon kennt. Wer sie zum ersten Mal in der Hand hat, dreht und wendet sie. Passt sie dann auch?',
    'Dreh und wende die Platte. Passt sie dann auch?',
  ),
  rule(
    'kon-lagen-richtige',
    'Richtige und falsche Lagen verwechselt',
    T`4 \text{ statt } 3`,
    'Unter den passenden Lagen sind auch richtige. Sortiere sie zuerst aus und zähle dann den Rest.',
    'Sortiere erst die richtigen Lagen aus.',
  ),
  rule(
    'kon-lagen-merkmal',
    'Falsches Merkmal geprüft',
    T`2 \text{ statt } 3`,
    'Lies noch einmal, was bei dieser Platte richtig sitzen muss. Davon hängt ab, welche Lagen falsch sind.',
    'Lies noch einmal, was bei dieser Platte richtig sitzen muss.',
  ),
]
