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
  // Signifikante Stellen (Schritt 1b-1)
  'phys-mis-fuehrende-null': {
    detailed: T`Nullen vor der ersten Ziffer, die nicht $0$ ist, hängen nur von der Einheit ab und zeigen, wo das Komma steht: $0{,}0036\,\mathrm{km} = 3{,}6\,\mathrm{m}$. Sie wurden nicht gemessen.`,
    short: 'Führende Nullen zeigen nur das Komma.',
  },
  'phys-mis-null-nie': {
    detailed: T`Eine Null kann eine gemessene Ziffer sein wie jede andere: zwischen zwei Ziffern ($3{,}07$) oder am Ende nach dem Komma ($7{,}40$). Nur Nullen vor der ersten Ziffer ungleich $0$ zählen nicht.`,
    short: 'Nullen dazwischen und am Ende nach dem Komma zählen.',
  },
  'phys-mis-endnull-egal': {
    detailed: T`Eine Null am Ende nach dem Komma wurde mitgemessen: $7{,}4\,\mathrm{m}$ ist auf Zehntel genau, $7{,}40\,\mathrm{m}$ auf Hundertstel. Der Wert ist derselbe, die Genauigkeit nicht.`,
    short: 'Eine Null am Ende nach dem Komma macht die Angabe genauer.',
  },
  'phys-mis-komma-tausend': {
    detailed: 'Im Deutschen ist das Komma das Dezimalkomma. Tausender trennt man höchstens mit einem kleinen Abstand, nie mit einem Komma; das tun nur englische Texte.',
    short: 'Das Komma trennt die Nachkommastellen ab.',
  },
  'phys-mis-exakt': {
    detailed: 'Jede Messung hat eine Unsicherheit. Viele Stellen heißen nur, dass genauer gemessen wurde; der wahre Wert liegt trotzdem in einem kleinen Bereich um die Angabe.',
    short: 'Kein Messwert ist exakt.',
  },
  'phys-mis-nachkomma': {
    detailed: T`Wie viele Nachkommastellen eine Angabe hat, hängt von der Einheit ab: $1{,}25\,\mathrm{m}$ hat zwei, $125\,\mathrm{cm}$ keine, und doch ist es dieselbe Messung. Die Genauigkeit zeigen die signifikanten Stellen.`,
    short: 'Nachkommastellen hängen von der Einheit ab.',
  },
  'phys-mis-umrechnen-stellen': {
    detailed: 'Beim Umrechnen mit einem Vorsatz (Meter in Millimeter, Gramm in Kilogramm) wandern nur das Komma oder die Zehnerpotenz. Die gemessenen Ziffern bleiben dieselben; neue kommen nicht dazu, weil nicht genauer gemessen wurde.',
    short: 'Ein Vorsatz verschiebt nur das Komma, nicht die Ziffern.',
  },
  'phys-mis-rechner-ungenau': {
    detailed: 'Der Taschenrechner rechnet viel genauer als jede Messung. Gerundet wird, weil die Angaben nur begrenzt genau sind; mehr Ziffern im Ergebnis wären nicht gemessen.',
    short: 'Gerundet wird wegen der Messung, nicht wegen des Rechners.',
  },
  'phys-mis-fest-runden': {
    detailed: 'Eine feste Zahl von Stellen gibt es nicht. Wie viele Stellen ein Ergebnis bekommt, richtet sich nach den Angaben, aus denen es berechnet wird.',
    short: 'Die Angaben bestimmen die Stellen, keine feste Regel.',
  },
  'phys-mis-genaueste': {
    detailed: 'Ein Produkt ist nur so genau wie sein ungenauester Teil. Eine sehr genaue Angabe hilft nichts, wenn eine andere grob ist.',
    short: 'Der ungenaueste Teil bestimmt die Genauigkeit.',
  },
  'phys-mis-zu-frueh': {
    detailed: 'Jede Rundung ändert den Wert ein wenig. Rechnet man mit dem gerundeten Wert weiter, wandert dieser Fehler ins Ergebnis und kann dessen letzte Stelle verschieben.',
    short: 'Gerundete Zwischenwerte tragen den Fehler weiter.',
  },
  'phys-mis-anzeige': {
    detailed: 'Der Taschenrechner kennt die Genauigkeit der Angaben nicht und zeigt einfach alle Ziffern, die er hat. Die meisten davon wurden nie gemessen.',
    short: 'Die Anzeige weiß nichts über die Genauigkeit.',
  },
  'phys-mis-mehrdeutig': {
    detailed: 'Bei einer ganzen Zahl mit Nullen am Ende sieht man nicht, ob die Nullen gemessen sind oder nur die Stellen bis zum Komma füllen. Eindeutig wird sie erst mit Zehnerpotenz oder einer größeren Einheit.',
    short: 'Nullen am Ende einer ganzen Zahl sind mehrdeutig.',
  },
  'phys-mis-stellen-streichen': {
    detailed: 'Runden ändert eine Zahl nur wenig. Wer Ziffern vor dem Komma streicht oder das Komma verschiebt, ändert ihren Wert um ein Vielfaches; vor dem Komma bleiben Platzhalter oder eine Zehnerpotenz stehen.',
    short: 'Runden darf den Wert nicht vervielfachen.',
  },
  'phys-mis-genaue-zahl': {
    detailed: 'Zahlen in Formeln wie ein Faktor oder eine Hochzahl sind genau festgelegt, nicht gemessen. Sie haben beliebig viele Stellen und begrenzen das Ergebnis nicht.',
    short: 'Genaue Zahlen in Formeln zählen nicht.',
  },
  // Messreihen (Schritt 1b-2a)
  'phys-mis-mittel-messwert': {
    detailed: 'Der Mittelwert entsteht aus allen Messwerten zusammen: Summe durch Anzahl. Dabei kommt meist eine Zahl heraus, die so nie gemessen wurde.',
    short: 'Der Mittelwert ist meist kein Messwert.',
  },
  'phys-mis-mittel-min-max': {
    detailed: 'Die Mitte zwischen dem kleinsten und dem größten Wert hängt nur von zwei Messungen ab. Liegen die übrigen Werte eher oben oder eher unten, verschiebt sich der Mittelwert dorthin.',
    short: 'In den Mittelwert gehen alle Messwerte ein.',
  },
  'phys-mis-mittel-summe': {
    detailed: 'Die Summe ist groß, aber sie wird danach noch durch die Zahl der Messwerte geteilt.',
    short: 'Nach dem Addieren wird noch geteilt.',
  },
  'phys-mis-sigma-spannweite': {
    detailed: T`Der Abstand zwischen dem größten und dem kleinsten Wert hängt nur von zwei Messungen ab, oft von einem Ausreißer. In $\sigma$ gehen die Abweichungen aller Messwerte ein.`,
    short: T`In $\sigma$ gehen alle Messwerte ein, nicht nur die beiden äußeren.`,
  },
  'phys-mis-sigma-wahrer-wert': {
    detailed: T`Den wahren Wert kennt man nicht; aus einer Messreihe allein lässt sich nie sicher sagen, wie weit ihr Mittelwert davon entfernt ist. Überlege, woraus $\sigma$ berechnet wird.`,
    short: T`$\sigma$ wird nur aus den Messwerten berechnet.`,
  },
  'phys-mis-sigma-systematisch': {
    detailed: T`Sind alle Messwerte um denselben Betrag verschoben, verschiebt sich der Mittelwert mit, und die Abweichungen davon bleiben gleich. Eine solche Abweichung findet man nur durch Vergleich mit einem anderen Verfahren oder einem bekannten Wert.`,
    short: T`Eine gleiche Verschiebung aller Werte ändert $\sigma$ nicht.`,
  },
  'phys-mis-abweichungen-mitteln': {
    detailed: 'Mit Vorzeichen gleichen sich die Abweichungen nach oben und nach unten genau aus; ihr Durchschnitt ist immer 0, ganz gleich, wie stark die Werte streuen.',
    short: 'Mit Vorzeichen heben sich die Abweichungen auf.',
  },
  'phys-mis-sigma-einzeln': {
    detailed: T`Jeder Messwert hat seine eigene Abweichung vom Mittelwert, die einen eine größere, die anderen eine kleinere. $\sigma$ ist eine einzige Zahl für die ganze Messreihe.`,
    short: T`$\sigma$ gilt für die ganze Reihe, nicht für jeden Wert.`,
  },
  'phys-mis-quadrat-einheit': {
    detailed: 'Ohne Quadrat hätte eine Summe von Abweichungen schon die Einheit der Messwerte. Erst das Quadrat macht daraus die Einheit zum Quadrat, die Wurzel am Ende macht es rückgängig. Der Grund für das Quadrat liegt woanders.',
    short: 'Die Einheit ist nicht der Grund für das Quadrat.',
  },
  'phys-mis-quadrat-wurzel': {
    detailed: 'Die Wurzel am Ende macht das Quadrat nur rückgängig, damit die Einheit wieder stimmt. Sie ist die Folge des Quadrierens, nicht sein Grund.',
    short: 'Die Wurzel folgt aus dem Quadrat, nicht umgekehrt.',
  },
  'phys-mis-quadrat-klein': {
    detailed: T`Beim Quadrieren wachsen große Zahlen viel stärker als kleine: $3^2 = 9$, aber $1^2 = 1$. Große Abweichungen zählen also stärker.`,
    short: 'Quadrieren betont große Abweichungen.',
  },
  'phys-mis-negativ-fehler': {
    detailed: 'Werte unter dem Mittelwert sind genauso gute Messungen wie Werte darüber; zufällige Abweichungen gehen in beide Richtungen. Weglassen darf man keinen der Werte.',
    short: 'Abweichungen nach unten sind keine Fehler.',
  },
  'phys-mis-erster-wert': {
    detailed: 'In der Summe der Abweichungsquadrate stehen alle Messwerte. Nur der Teiler ist kleiner als ihre Anzahl; weggelassen wird kein Wert.',
    short: 'Alle Messwerte zählen mit.',
  },
  'phys-mis-ausreisser': {
    detailed: 'Für die Standardabweichung zählt jeder Messwert, auch der größte. Nur der Teiler unter der Summe ist um eins kleiner als die Zahl der Werte.',
    short: 'Kein Wert wird weggelassen.',
  },
  'phys-mis-n-groesser': {
    detailed: 'Ein größerer Nenner macht einen Bruch kleiner, nicht größer. Vergleiche, welcher der beiden Teiler größer ist.',
    short: 'Größerer Nenner, kleinerer Bruch.',
  },
  'phys-mis-n-egal': {
    detailed: T`Bei wenigen Messwerten macht der Teiler viel aus: Bei $n = 5$ ist $\frac{5}{4}$ ein Viertel mehr. Erst bei sehr vielen Messwerten wird der Unterschied klein.`,
    short: 'Bei wenigen Werten macht der Teiler viel aus.',
  },
  'phys-mis-sigma-negativ': {
    detailed: T`Die Quadrate sind nie negativ, ihre Summe auch nicht, und die Wurzel daraus ist eine Zahl $\geq 0$. Wo die einzelnen Werte liegen, spielt dafür keine Rolle.`,
    short: T`$\sigma$ ist nie negativ.`,
  },
  'phys-mis-sigma-sinkt': {
    detailed: T`Mehr Messungen zeigen genauer, wie stark die Werte streuen; $\sigma$ pendelt sich dabei auf einen festen Wert ein. Kleiner wird mit mehr Messungen die Unsicherheit des Mittelwerts, nicht die Streuung der einzelnen Werte.`,
    short: T`$\sigma$ pendelt sich ein, statt immer weiter zu sinken.`,
  },
  'phys-mis-sigma-einheit': {
    detailed: T`Die Summe der Abweichungsquadrate hat die Einheit zum Quadrat. Die Wurzel am Ende macht daraus wieder die Einheit der Messwerte.`,
    short: 'Die Wurzel macht das Quadrat der Einheit rückgängig.',
  },
  'phys-mis-wurzel-zuerst': {
    detailed: T`Die Wurzel steht über dem ganzen Bruch $\frac{\sum (x_i - \bar x)^2}{n - 1}$. Wer zuerst die Wurzel zieht und danach teilt, bekommt einen anderen Wert.`,
    short: 'Die Wurzel gehört über den ganzen Bruch.',
  },
  'phys-mis-alle-im-bereich': {
    detailed: T`Zufällig streuende Werte liegen nicht alle nah am Mittelwert; einige weichen stärker ab. Im Bereich $\bar x \pm \sigma$ liegt nur ein Teil von ihnen.`,
    short: T`Nicht alle Werte liegen innerhalb von $\bar x \pm \sigma$.`,
  },
  'phys-mis-wahrer-wert-sicher': {
    detailed: 'Über den wahren Wert gibt es aus einer Messreihe keine sichere Aussage, nur eine wahrscheinliche. Eine Abweichung, die bei jeder Messung gleich ist, sieht man in der Streuung gar nicht.',
    short: 'Sicher ist bei Messungen nichts.',
  },
  'phys-mis-haelfte': {
    detailed: T`Bei zufällig streuenden Werten liegen die meisten nah am Mittelwert. Überlege, ob dann wirklich nur die Hälfte in $\bar x \pm \sigma$ liegt.`,
    short: 'Die meisten Werte liegen nah am Mittelwert.',
  },
  'phys-mis-sigma-verschiebung': {
    detailed: T`$\sigma$ hängt nur von den Abweichungen vom Mittelwert ab. Überlege, was mit dem Mittelwert und mit jeder einzelnen Abweichung passiert, wenn alle Werte um denselben Betrag verschoben sind.`,
    short: T`$\sigma$ hängt nur von den Abweichungen ab.`,
  },
  'phys-mis-mitteln-systematisch': {
    detailed: 'Mitteln gleicht nur Abweichungen aus, die mal nach oben und mal nach unten gehen. Überlege, ob das auch für eine Abweichung gilt, die bei jeder Messung gleich ist.',
    short: 'Mitteln hilft nur gegen zufällige Abweichungen.',
  },
  // Messabweichungen (Schritt 1b-2b)
  'phys-mis-zufall-vermeidbar': {
    detailed: 'Hand, Auge, Gerät und Umgebung sind bei keiner Messung ganz gleich. Sorgfalt und bessere Geräte machen zufällige Abweichungen kleiner, ganz verschwinden sie nie.',
    short: 'Zufällige Abweichungen gibt es bei jeder Messung.',
  },
  'phys-mis-zufall-richtung': {
    detailed: 'Was alle Werte in dieselbe Richtung verschiebt, hat eine feste Ursache und lässt sich vorhersagen. Zufällig nennt man nur, was unregelmäßig nach beiden Seiten streut.',
    short: 'Zufällig heißt: unregelmäßig nach beiden Seiten.',
  },
  'phys-mis-mitteln-nutzlos': {
    detailed: 'Überlege, was mit Abweichungen geschieht, die mal nach oben und mal nach unten gehen, wenn man viele Messwerte zusammen nimmt.',
    short: 'Was geschieht beim Mitteln mit Abweichungen nach beiden Seiten?',
  },
  'phys-mis-streuung-systematisch': {
    detailed: 'Wie weit die Werte untereinander streuen, zeigt die zufällige Abweichung. Eine systematische Abweichung verschiebt alle Werte gemeinsam; man sieht sie nur im Vergleich mit dem wahren Wert.',
    short: 'Streuung: zufällig. Gemeinsame Verschiebung: systematisch.',
  },
  'phys-mis-mittel-wahr': {
    detailed: 'Der Mittelwert gleicht nur zufällige Abweichungen aus. Steckt in allen Werten dieselbe Verschiebung, steckt sie auch im Mittelwert; ob er beim wahren Wert liegt, zeigt erst ein Vergleich, etwa mit einem bekannten Wert.',
    short: 'Eine Verschiebung aller Werte steckt auch im Mittelwert.',
  },
  'phys-mis-sys-unveraenderlich': {
    detailed: 'Eine systematische Abweichung hat eine feste Ursache, sie kann sich aber mit den Bedingungen ändern, etwa wenn sich ein Gerät erwärmt. Manche Geräte zeigen auch bei kleinen Werten zu viel und bei großen zu wenig.',
    short: 'Feste Ursache heißt nicht unveränderlich.',
  },
  'phys-mis-ablesen-zufaellig': {
    detailed: 'Wer immer auf dieselbe falsche Weise abliest, etwa immer von derselben Seite schräg, macht jedes Mal denselben Fehler. Entscheidend ist, ob die Abweichung von Messung zu Messung schwankt oder jedes Mal gleich wirkt.',
    short: 'Entscheidend ist, ob die Abweichung schwankt.',
  },
  'phys-mis-mensch-systematisch': {
    detailed: 'Wer von Hand stoppt, reagiert mal schneller, mal langsamer. Entscheidend ist nicht, wer die Abweichung verursacht, sondern ob sie schwankt oder jedes Mal gleich wirkt.',
    short: 'Entscheidend ist, ob die Abweichung schwankt.',
  },
  'phys-mis-mitteln-vertauscht': {
    detailed: 'Mitteln gleicht aus, was mal nach oben, mal nach unten abweicht. Überlege, welche der beiden Abweichungen so ist und welche in jedem Wert gleich steckt.',
    short: 'Mitteln gleicht nur aus, was nach beiden Seiten abweicht.',
  },
  'phys-mis-korrigieren-zufall': {
    detailed: 'Denselben Betrag von allen Werten abzuziehen verschiebt nur alle Werte gemeinsam. Eine Abweichung, die bei jeder Messung anders ist, bleibt dabei, wie sie ist.',
    short: 'Ein fester Abzug ändert die Streuung nicht.',
  },
  'phys-mis-gauss-max-gross': {
    detailed: 'Die Höhe der Kurve zeigt, wie häufig Werte in einem Bereich vorkommen. Sehr große und sehr kleine Werte sind selten, dort ist die Kurve niedrig.',
    short: 'Am Rand ist die Kurve niedrig: Dort sind Werte selten.',
  },
  'phys-mis-gauss-max-sigma': {
    detailed: T`Bei $\bar x - \sigma$ und $\bar x + \sigma$ liegen die Wendepunkte der Kurve, dort ändert sie ihre Krümmung. Das Maximum liegt dort, wo Werte am häufigsten sind.`,
    short: T`Bei $\bar x \pm \sigma$ liegen die Wendepunkte.`,
  },
  'phys-mis-gauss-hoehe': {
    detailed: 'Die Fläche unter der Kurve steht für die Zahl der Messwerte. Verteilen sich gleich viele Werte über einen breiteren Bereich, muss die Kurve flacher werden.',
    short: 'Gleiche Fläche: breiter heißt flacher.',
  },
  'phys-mis-gauss-flaeche': {
    detailed: 'Die Zahl der Messwerte steckt in der Fläche unter der Kurve, nicht in ihrer Höhe. Eine breite, niedrige Kurve kann genauso viele Werte beschreiben wie eine schmale, hohe.',
    short: 'Die Zahl der Werte steckt in der Fläche.',
  },
  'phys-mis-gauss-lage': {
    detailed: T`Wo die Kurve liegt, zeigt der Mittelwert; wie breit sie ist, zeigt $\sigma$. Beides hängt nicht voneinander ab.`,
    short: T`Lage: Mittelwert. Breite: $\sigma$.`,
  },
  'phys-mis-gauss-drei-sigma': {
    detailed: T`In $\bar x \pm 3\sigma$ liegen fast alle Werte, aber nicht alle. Bei sehr vielen Messungen liegen einige wenige auch weiter draußen.`,
    short: 'Fast alle heißt nicht alle.',
  },
  'phys-mis-gauss-ein-rand': {
    detailed: T`Außerhalb von $\bar x \pm \sigma$ liegen etwa 32 % der Werte, aber auf beiden Seiten zusammen. Rechts über $\bar x + \sigma$ liegt nur ein Teil davon.`,
    short: 'Außerhalb heißt: auf beiden Seiten zusammen.',
  },
  // Skalare und Vektoren (Schritt 1b-3)
  'phys-mis-energie-vektor': {
    detailed: 'Energie hat keine Richtung: Ein Akku speichert gleich viel Energie, wie man ihn auch dreht. Dass Energie von einem Körper auf einen anderen übergeht, beschreibt einen Vorgang, keine Richtung im Raum.',
    short: 'Energie hat keine Richtung: ein Skalar.',
  },
  'phys-mis-temperatur-vektor': {
    detailed: T`Ein Vorzeichen allein macht noch keinen Vektor. $-5\,{}^\circ\mathrm{C}$ heißt nur „unter dem Nullpunkt der Skala“, nicht „in eine Richtung“. Eine Temperatur ist mit Zahl und Einheit vollständig angegeben.`,
    short: 'Vorzeichen ist nicht dasselbe wie Richtung.',
  },
  'phys-mis-masse-vektor': {
    detailed: 'Nach unten zieht die Gewichtskraft, und die ist ein Vektor. Die Masse selbst hat keine Richtung: Ein Körper hat dieselbe Masse auf der Erde, auf dem Mond und in der Schwerelosigkeit.',
    short: 'Die Gewichtskraft hat eine Richtung, die Masse nicht.',
  },
  'phys-mis-zeit-vektor': {
    detailed: 'Dass die Zeit nur vorwärts läuft, ist keine Richtung im Raum. Eine Zeitspanne ist mit Zahl und Einheit vollständig angegeben, etwa 12 Sekunden: ein Skalar.',
    short: 'Die Zeit hat keine Richtung im Raum.',
  },
  'phys-mis-betrag-negativ': {
    detailed: 'Der Betrag ist die Länge des Pfeils, und eine Länge ist nie negativ. Die Richtung steckt in den Vorzeichen der Komponenten: Nach Westen ist die x-Komponente negativ, der Betrag bleibt positiv.',
    short: 'Eine Länge ist nie negativ.',
  },
  'phys-mis-betrag-richtung': {
    detailed: 'Der Betrag sagt nur, wie lang der Pfeil ist. Zwei Vektoren gleicher Länge können in ganz verschiedene Richtungen zeigen und haben trotzdem denselben Betrag.',
    short: 'Der Betrag ist nur die Länge.',
  },
  'phys-mis-betrag-komponenten': {
    detailed: T`Die Komponenten stehen senkrecht aufeinander, der Pfeil ist die Hypotenuse des Dreiecks aus beiden. Seine Länge kommt aus dem Satz des Pythagoras, nicht aus einer Summe; die Summe wäre ein Umweg erst entlang der einen, dann der anderen Achse.`,
    short: 'Länge mit dem Satz des Pythagoras.',
  },
  'phys-mis-geschwindigkeit-skalar': {
    detailed: 'Der Tacho zeigt nur den Betrag der Geschwindigkeit. Die Geschwindigkeit selbst hat auch eine Richtung: Ein Auto, das mit gleichem Tempo eine Kurve fährt, ändert seine Geschwindigkeit.',
    short: 'Der Tacho zeigt nur den Betrag.',
  },
  'phys-mis-kraft-skalar': {
    detailed: 'Eine Kraft wirkt immer in eine Richtung. Ob ein Seil mit 50 Newton nach oben oder zur Seite zieht, macht für den Körper einen großen Unterschied.',
    short: 'Zur Kraft gehört eine Richtung.',
  },
  'phys-mis-reihenfolge': {
    detailed: 'Vektoren addiert man je Achse, und bei einer Summe ist die Reihenfolge egal. Wer dieselben Teilstrecken in anderer Reihenfolge zurücklegt, nimmt einen anderen Weg, kommt aber am selben Punkt an.',
    short: 'Bei einer Summe ist die Reihenfolge egal.',
  },
  'phys-mis-betrag-summe': {
    detailed: 'Die Längen der Teilstrecken zusammen sind der Weg. Die Entfernung vom Start ist der Betrag der Summe der Verschiebungen; sie ist nur dann gleich der Summe der Längen, wenn alle Teilstrecken in dieselbe Richtung zeigen.',
    short: 'Erst die Vektoren addieren, dann die Länge bilden.',
  },
  'phys-mis-immer-pythagoras': {
    detailed: 'Der Satz des Pythagoras gilt nur, wenn die beiden Verschiebungen senkrecht aufeinander stehen. Bei anderen Winkeln rechnet man mit den Komponenten beider Pfeile.',
    short: 'Pythagoras nur beim rechten Winkel.',
  },
  'phys-mis-betrag-differenz': {
    detailed: 'Die längere minus die kürzere Teilstrecke stimmt nur, wenn beide genau gegeneinander zeigen. Bei allen anderen Richtungen bleibt mehr übrig; man rechnet mit den Komponenten.',
    short: 'Abziehen nur bei genau entgegengesetzten Richtungen.',
  },
  'phys-mis-aufheben': {
    detailed: 'Zwei Pfeile heben sich nur auf, wenn sie gleich lang sind und genau entgegengesetzt zeigen. Ist einer länger, bleibt immer ein Rest von mindestens dem Unterschied der Längen.',
    short: 'Aufheben nur bei gleicher Länge.',
  },
  'phys-mis-weg-gleich-verschiebung': {
    detailed: 'Der Weg zählt jedes Stück der Bahn voll, auch Umwege und Strecken zurück. Die Verschiebung misst nur die gerade Verbindung vom Start zum Ende. Gleich sind beide nur, wenn es ohne Umkehr geradeaus geht.',
    short: 'Weg: alle Stücke. Verschiebung: Start bis Ende.',
  },
  'phys-mis-weg-verschiebung-vertauscht': {
    detailed: 'Der Weg zählt alle Stücke der Bahn und kann darum nicht 0 sein, wenn sich etwas bewegt hat. Die Verschiebung verbindet nur Start und Ende; liegen beide am selben Ort, ist sie der Nullvektor.',
    short: 'Der Weg wächst mit jedem Stück der Bahn.',
  },
  'phys-mis-verschiebung-null': {
    detailed: 'Der Nullvektor als Verschiebung heißt nur: Das Ende liegt wieder am Start. Dazwischen kann der Körper eine lange Bahn zurückgelegt haben; das zeigt der Weg.',
    short: 'Nullvektor heißt: zurück am Start.',
  },
  'phys-mis-verschiebung-groesser': {
    detailed: 'Die Verschiebung ist die kürzeste Verbindung vom Start zum Ende, die gerade Strecke. Jede wirkliche Bahn ist mindestens so lang.',
    short: 'Die gerade Strecke ist die kürzeste.',
  },
  'phys-mis-verschiebung-letzte': {
    detailed: 'Die Verschiebung beginnt am Start, nicht dort, wo die letzte Teilstrecke beginnt. Alle Teilstrecken gehören dazu: Hintereinander gesetzt führen sie vom Start zum Ende.',
    short: 'Alle Teilstrecken zählen, vom Start an.',
  },
}
