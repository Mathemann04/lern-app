import type { Explanation } from '../../quiz/types.ts'

// „Warum ist das falsch?“ je Denkfehler der Tätigkeit „Einheiten und Messwerte“ (Ids wie in einheiten.ts)

const T = String.raw

export const EINHEITEN_WHY: Readonly<Record<string, Explanation>> = {
  'phys-mis-faktor-zahl': {
    detailed: T`Über und unter dem Bruchstrich steht dieselbe Größe, nur in zwei Einheiten geschrieben. Die Zahl allein sagt deshalb nichts über den Wert des Bruchs: Vergleiche, wie groß Zähler und Nenner als Größen sind, nicht ihre Zahlen.`,
    short: 'Zähler und Nenner als Größen vergleichen, nicht ihre Zahlen.',
  },
  'phys-mis-faktor-egal': {
    detailed: T`Gedreht ändert der Faktor die Größe genauso wenig, aber nur eine Richtung kürzt die alte Einheit weg. Falsch herum steht die alte Einheit danach doppelt da, zum Beispiel $\mathrm{km^2/m}$, und die Zahl ist um den Faktor im Quadrat daneben.`,
    short: 'Nur eine Richtung kürzt die alte Einheit weg.',
  },
  'phys-mis-kmh-mal': {
    detailed: T`Ein Meter pro Sekunde ist schneller als ein Kilometer pro Stunde: In einer Stunde schafft man damit $3600\,\mathrm{m}$, also $3{,}6\,\mathrm{km}$. In der größeren Einheit braucht dieselbe Geschwindigkeit eine kleinere Zahl. Prüfe deine Antwort mit dem Gefühl: Wird die Zahl größer oder kleiner?`,
    short: 'In der größeren Einheit steht eine kleinere Zahl.',
  },
  'phys-mis-teil-umgerechnet': {
    detailed: T`Eine Einheit wie $\mathrm{km/h}$ oder $\mathrm{U/min}$ besteht aus zwei Teilen. Gefragt ist eine Einheit, in der beide Teile neu sind, zum Beispiel $\mathrm{m/s}$. Jeder Teil braucht seinen eigenen Faktor; bleibt einer stehen, stimmt weder die Zahl noch die Einheit.`,
    short: 'Jeder Teil der Einheit braucht seinen eigenen Faktor.',
  },
  'phys-mis-zeit-dezimal': {
    detailed: T`Eine Stunde hat 60 Minuten, nicht 100. Ein Zehntel einer Stunde sind deshalb 6 Minuten, und $0{,}3\,\mathrm{h}$ sind $0{,}3 \cdot 60\,\mathrm{min} = 18\,\mathrm{min}$. Die Ziffern nach dem Komma sind keine Minuten.`,
    short: 'Nach dem Komma stehen Bruchteile einer Stunde, keine Minuten: mal 60.',
  },
  'phys-mis-flaeche-linear': {
    detailed: T`Eine Fläche hat zwei Richtungen, Länge und Breite, und in beiden gilt der Faktor der Länge. Darum kommt er bei Flächen ins Quadrat, bei Volumen (drei Richtungen) hoch drei.`,
    short: 'Flächen: Faktor der Länge zum Quadrat; Volumen: hoch drei.',
  },
  'phys-mis-liter': {
    detailed: T`Ein Liter ist der Inhalt eines Würfels mit $10\,\mathrm{cm}$ Kante. Ein Kubikmeter und ein Kubikzentimeter sind Würfel mit $1\,\mathrm{m}$ und $1\,\mathrm{cm}$ Kante, also viel größer bzw. viel kleiner. Zähle nach, wie viele kleine Würfel in einen großen passen.`,
    short: T`Ein Liter ist ein Würfel mit $10\,\mathrm{cm}$ Kante.`,
  },
  'phys-mis-u-rad': {
    detailed: T`Ein Radiant ist der Winkel, bei dem der Bogen so lang ist wie der Radius. Eine ganze Umdrehung ist der ganze Umfang $2\pi r$, also $2\pi\,\mathrm{rad}$, etwa $6{,}28\,\mathrm{rad}$. In Grad sind es $360^\circ$; Grad und Radiant sind verschiedene Einheiten.`,
    short: T`Eine Umdrehung sind $2\pi\,\mathrm{rad}$ oder $360^\circ$.`,
  },
  'phys-mis-quadrat-zeit': {
    detailed: T`In $\mathrm{km/h^2}$ steht die Stunde im Quadrat, also zweimal im Nenner; der Kilometer steht nur einmal da. Jede Einheit bekommt ihren Faktor in der Potenz, in der sie steht.`,
    short: 'Jede Einheit bekommt ihren Faktor in ihrer Potenz.',
  },
  'phys-mis-zahl-ohne-einheit': {
    detailed: T`Eine Größe ist Zahl mal Einheit. Vergleichen lassen sich zwei Größen erst in derselben Einheit: $4\,\mathrm{m/s}$ sind $14{,}4\,\mathrm{km/h}$ und damit schneller als $10\,\mathrm{km/h}$, obwohl 4 kleiner ist als 10.`,
    short: 'Erst in dieselbe Einheit bringen, dann vergleichen.',
  },
  'phys-mis-mikro-milli': {
    detailed: T`µ und m sind zwei verschiedene Vorsätze. Das kleine m ist Milli, ein Tausendstel. Mikro ist noch einmal tausendmal kleiner. Die gebräuchlichen Vorsätze liegen je drei Zehnerpotenzen auseinander.`,
    short: 'Milli ist ein Tausendstel, Mikro noch einmal tausendmal kleiner.',
  },
  'phys-mis-vorzeichen': {
    detailed: T`Ein Millimeter ist ein Tausendstel Meter, also $10^{-3}\,\mathrm{m}$. Vorsätze für Bruchteile (Dezi, Zenti, Milli, Mikro, Nano, Piko) haben negative Hochzahlen, Vorsätze für Vielfache (Kilo, Mega, Giga) positive.`,
    short: 'Bruchteile: negative Hochzahl, Vielfache: positive.',
  },
  'phys-mis-gross-klein': {
    detailed: T`Bei Vorsätzen entscheidet die Schreibweise: Das große M ist Mega ($10^{6}$), das kleine m ist Milli ($10^{-3}$). Groß und klein sind also zwei verschiedene Vorsätze, kein Schreibfehler.`,
    short: T`M ist Mega ($10^{6}$), m ist Milli ($10^{-3}$).`,
  },
  'phys-mis-potenz-teilen': {
    detailed: T`Beim Malnehmen addiert man die Hochzahlen, beim Teilen zieht man die Hochzahl des Nenners ab: $\frac{10^{a}}{10^{b}} = 10^{a - b}$. Eine negative Hochzahl im Nenner wird dabei positiv: Durch ein Tausendstel teilen heißt mal tausend nehmen.`,
    short: T`Teilen: Hochzahlen abziehen, $\frac{10^{a}}{10^{b}} = 10^{a - b}$.`,
  },
  'phys-mis-vorsatz-weglassen': {
    detailed: T`Ein Vorsatz ist ein Faktor wie $10^{3}$ oder $10^{-3}$. Lässt man ihn beim Einsetzen weg, fehlt dieser Faktor in der Rechnung, und das Ergebnis liegt um ihn daneben. Bei verschiedenen Vorsätzen hilft auch das Dranschreiben am Ende nicht.`,
    short: 'Ein Vorsatz ist ein Faktor und gehört in die Rechnung.',
  },
  'phys-mis-kg-gramm': {
    detailed: T`Die SI-Basiseinheit der Masse ist das Kilogramm, als einzige Basiseinheit mit Vorsatz. In Formeln wie $F = m \cdot a$ kommt die Masse deshalb in Kilogramm hinein; Gramm müssen vorher umgerechnet werden.`,
    short: 'SI-Einheit der Masse ist das Kilogramm.',
  },
  // Einheiten prüfen (Schritt 1a-2)
  'phys-mis-celsius-basis': {
    detailed: T`Das Grad Celsius ist eine Alltagsskala, die beim Gefrierpunkt des Wassers beginnt. Die SI-Basiseinheit der Temperatur zählt dagegen vom absoluten Nullpunkt an; nur so sind Temperaturen nie negativ und Verhältnisse sinnvoll.`,
    short: 'Die SI-Basiseinheit zählt vom absoluten Nullpunkt an, nicht vom Gefrierpunkt.',
  },
  'phys-mis-abgeleitet-basis': {
    detailed: T`Einheiten wie Newton, Joule oder Watt lassen sich aus anderen zusammensetzen, zum Beispiel über $F = m a$. Darum heißen sie abgeleitet. Basiseinheiten sind nur die sieben, die für sich festgelegt sind.`,
    short: 'Was sich aus anderen Einheiten zusammensetzen lässt, ist abgeleitet.',
  },
  'phys-mis-stoffmenge-masse': {
    detailed: T`Die Stoffmenge zählt Teilchen: $1\,\mathrm{mol}$ sind etwa $6{,}022 \cdot 10^{23}$ Teilchen. Die Masse sagt, wie schwer etwas ist. Ein Mol Wasserstoff wiegt viel weniger als ein Mol Eisen; die beiden Größen hängen über die molare Masse zusammen, sind aber nicht dasselbe.`,
    short: 'Stoffmenge zählt Teilchen, Masse misst, wie schwer etwas ist.',
  },
  'phys-mis-zeichen-einheit': {
    detailed: T`Ein Formelzeichen steht für eine Größe und wird schräg gesetzt; eine Einheit wird gerade gesetzt. Gleiche Buchstaben bedeuten deshalb nicht dasselbe: Das schräge $s$ ist oft eine Strecke, das gerade $\mathrm{s}$ die Sekunde; das schräge $W$ eine Arbeit, das gerade $\mathrm{W}$ das Watt.`,
    short: 'Schräg ist ein Formelzeichen, gerade eine Einheit.',
  },
  'phys-mis-einheit-beweis': {
    detailed: T`Die Einheiten prüfen nur, ob die Größen richtig zusammengesetzt sind. Zahlen wie $\frac{1}{2}$ oder ein Vorzeichen sehen sie nicht: Mit falschem Zahlfaktor hat eine Formel dieselbe Einheit wie die richtige. Eine falsche Einheit zeigt dagegen sicher einen Fehler.`,
    short: 'Passende Einheiten zeigen nur, dass die Formel stimmen kann.',
  },
  'phys-mis-zahl-einheit': {
    detailed: T`Zahlen wie $\frac{1}{2}$, $2$ oder $2\pi$ sind reine Zahlen ohne Einheit. Die Einheit einer Formel kommt nur von den Größen darin; beim Einsetzen der Einheiten fallen die Zahlen weg.`,
    short: 'Zahlen haben keine Einheit.',
  },
  'phys-mis-summe-einheit': {
    detailed: T`Addieren lassen sich nur gleichartige Größen: Meter und Meter, Sekunden und Sekunden. Eine Länge plus eine Zeit ergibt nichts Sinnvolles, ganz gleich, wie groß die Zahlen sind. Deshalb haben in einer richtigen Formel alle Summanden dieselbe Einheit.`,
    short: 'Nur Gleichartiges lässt sich addieren.',
  },
  'phys-mis-einheit-anpassen': {
    detailed: T`Die Einheit kommt aus der Formel; man darf sie nicht nachträglich zurechtbiegen. Liefert eine Formel für eine Zeit etwas anderes als Sekunden, steckt ein Fehler in der Formel. Dann sucht man den Fehler in der Herleitung, statt am Ende durch etwas zu teilen.`,
    short: 'Eine falsche Einheit zeigt einen Fehler in der Formel.',
  },
  'phys-mis-zahlen-reichen': {
    detailed: T`Zahlen und Einheiten gehören zusammen. Misst man eine Länge in Zentimetern statt in Metern, ändert sich die Zahl. Eine Formel, deren Einheiten nicht aufgehen, liefert dann je nach gewählten Einheiten verschiedene Ergebnisse; richtig eingesetzte Zahlen retten sie nicht.`,
    short: 'Ohne passende Einheiten hilft keine richtige Zahl.',
  },
  // Temperatur (Schritt 1a-2)
  'phys-mis-null-kelvin': {
    detailed: T`Kelvin und Grad Celsius beginnen an verschiedenen Stellen. Der Gefrierpunkt des Wassers liegt bei $0\,{}^\circ\mathrm{C}$, in Kelvin aber bei $273{,}15\,\mathrm{K}$. Zwischen den beiden Nullpunkten liegen $273{,}15$ gleich große Schritte.`,
    short: T`Wasser gefriert bei $273{,}15\,\mathrm{K}$.`,
  },
  'phys-mis-kelvin-negativ': {
    detailed: T`Die Kelvin-Skala beginnt bei der tiefsten möglichen Temperatur. Darunter gibt es nichts mehr, also auch keine negativen Kelvin-Werte. Negative Zahlen gibt es nur auf Skalen mit einem willkürlich gewählten Nullpunkt wie Celsius und Fahrenheit.`,
    short: 'Die Kelvin-Skala beginnt bei der tiefsten möglichen Temperatur.',
  },
  'phys-mis-grad-kelvin': {
    detailed: T`Kelvin ist eine SI-Basiseinheit wie Meter oder Sekunde und wird wie diese ohne Gradzeichen geschrieben. Das Gradzeichen gehört zu den Skalen Celsius und Fahrenheit.`,
    short: 'Kelvin steht ohne Gradzeichen.',
  },
  'phys-mis-differenz-273': {
    detailed: T`Die $273{,}15$ verschieben nur den Nullpunkt. Bei einer Änderung zieht man zwei Temperaturen voneinander ab; die Verschiebung hebt sich dabei weg. Weil ein Kelvin so groß ist wie ein Grad Celsius, bleibt die Zahl der Änderung gleich.`,
    short: T`Bei Änderungen hebt sich $273{,}15$ weg.`,
  },
  'phys-mis-differenz-start': {
    detailed: T`Eine Änderung ist ein Abstand auf der Skala. Weil Kelvin- und Celsius-Schritte überall gleich groß sind, hängt die Zahl der Änderung nicht davon ab, wo sie beginnt.`,
    short: 'Gleich große Schritte überall: Die Änderung hängt nicht vom Start ab.',
  },
  'phys-mis-kelvin-fahrenheit': {
    detailed: T`Der Faktor $\frac{9}{5}$ gehört zu Fahrenheit: Fahrenheit-Grade sind kleiner. Kelvin-Schritte sind genauso groß wie Celsius-Schritte, darum braucht man zwischen Kelvin und Celsius keinen Faktor.`,
    short: T`$\frac{9}{5}$ gehört zu Fahrenheit, nicht zu Kelvin.`,
  },
  'phys-mis-celsius-verhaeltnis': {
    detailed: T`Ein Verhältnis wie „doppelt so warm“ ergibt nur Sinn, wenn der Nullpunkt der Skala die tiefste mögliche Temperatur ist. Der Nullpunkt der Celsius-Skala ist dagegen willkürlich gewählt (Gefrierpunkt des Wassers). Verhältnisse von Temperaturen bildet man deshalb in Kelvin.`,
    short: 'Verhältnisse von Temperaturen nur in Kelvin.',
  },
  'phys-mis-skalen-gemischt': {
    detailed: T`In einer Rechnung müssen alle Temperaturen in derselben Skala stehen. Mischt man Grad Celsius und Kelvin oder rechnet nur eine Temperatur um, vergleicht man Zahlen mit verschiedenen Nullpunkten.`,
    short: 'Alle Temperaturen einer Rechnung in derselben Skala.',
  },
  'phys-mis-fahrenheit-null': {
    detailed: T`Die Fahrenheit-Skala hat einen anderen Nullpunkt als Celsius: Am Gefrierpunkt des Wassers zeigt sie schon $32$ Grad. Null Grad Fahrenheit ist deutlich kälter, etwa $-17{,}8\,{}^\circ\mathrm{C}$.`,
    short: T`Wasser gefriert bei $32\,{}^\circ\mathrm{F}$.`,
  },
  'phys-mis-fahrenheit-grad': {
    detailed: T`Zwischen Gefrier- und Siedepunkt des Wassers liegen $100$ Grad Celsius, aber $180$ Grad Fahrenheit. Ein Grad Fahrenheit ist also nur $\frac{5}{9}$ so groß wie ein Grad Celsius.`,
    short: T`Ein Grad Fahrenheit ist $\frac{5}{9}$ Grad Celsius.`,
  },
}
