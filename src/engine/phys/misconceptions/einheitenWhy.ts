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
}
