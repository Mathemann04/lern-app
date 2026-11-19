import type { Explanation } from '../explain/texts.ts'

// Typische Rechenfehler der Physik (M10, Katalog in docs/PLAN-M10.md, „Katalog der typischen Fehler“). Vorsilbe „phys-“,
// Denkfehler der Wissensfragen „phys-mis-“ (misconceptions/). Der Text nennt den Fehler und die Regel, verrät aber nicht
// das Ergebnis des Schritts. Je Tätigkeit steht course dabei (Fehlerstatistik in errorCatalog.ts).

export type PhysErrorRule = {
  readonly id: string
  // Tätigkeit (Id aus ui/catalog.ts)
  readonly course: string
  // kurzer Name (Text mit Formeln)
  readonly name: string
  // Katalogbeispiel als Formel (LaTeX)
  readonly wrongFormula: string
  readonly why: Explanation
}

const T = String.raw
const EINHEITEN = 'phys-einheiten'

export const PHYS_ERROR_RULES: readonly PhysErrorRule[] = [
  // ---------------------------------------------------------------- Einheiten umrechnen
  {
    id: 'phys-faktor-falsch-herum',
    course: EINHEITEN,
    name: 'Umrechnungsfaktor falsch herum',
    wrongFormula: T`72\,\mathrm{\frac{km}{h}} \cdot \frac{1\,\mathrm{km}}{1000\,\mathrm{m}}`,
    why: {
      detailed: T`Ein Umrechnungsfaktor hat den Wert 1, und er muss so stehen, dass sich die **alte** Einheit wegkürzt: Steht sie in der Größe oben, gehört sie im Faktor nach unten, und umgekehrt. Falsch herum kürzt sich nichts, die alte Einheit steht dann sogar doppelt da. Prüfe vor dem Rechnen: Welche Einheit soll verschwinden, und steht sie im Faktor auf der anderen Seite des Bruchstrichs?`,
      short: 'Die alte Einheit muss sich wegkürzen: im Faktor auf die andere Seite des Bruchstrichs.',
    },
  },
  {
    id: 'phys-faktor-nicht-potenziert',
    course: EINHEITEN,
    name: 'Faktor nicht potenziert (Fläche, Volumen, quadrierte Zeit)',
    wrongFormula: T`2{,}5\,\mathrm{cm^2} \cdot \frac{1\,\mathrm{m}}{100\,\mathrm{cm}}`,
    why: {
      detailed: T`Steht die Einheit in einer Potenz wie $\mathrm{cm^2}$, $\mathrm{cm^3}$ oder $\mathrm{min^2}$, muss sie sich ganz wegkürzen. Ein Faktor der Länge kürzt aber nur **ein** $\mathrm{cm}$ weg. Darum kommt der ganze Faktor in dieselbe Potenz: bei Flächen ins Quadrat, bei Volumen hoch drei, bei $\mathrm{min^2}$ ins Quadrat. Dann wird auch die Zahl im Faktor potenziert.`,
      short: T`Bei $\mathrm{cm^2}$, $\mathrm{cm^3}$ oder $\mathrm{min^2}$ kommt der ganze Faktor in dieselbe Potenz.`,
    },
  },
  {
    id: 'phys-zwischeneinheit',
    course: EINHEITEN,
    name: 'Zwischeneinheit vergessen: Stunde nur in Minuten umgerechnet',
    wrongFormula: T`1\,\mathrm{h} = 60\,\mathrm{s}`,
    why: {
      detailed: T`Eine Stunde hat 60 **Minuten**, eine Minute 60 Sekunden. Von Stunden nach Sekunden geht es also über die Minuten: zweimal mal 60. Wer nur einmal mit 60 rechnet, ist erst bei den Minuten angekommen.`,
      short: 'Von Stunden zu Sekunden: zweimal mal 60.',
    },
  },
  {
    id: 'phys-zeit-dezimal',
    course: EINHEITEN,
    name: 'Zeit wie im Zehnersystem umgerechnet',
    wrongFormula: T`1\,\mathrm{h} = 100\,\mathrm{min}`,
    why: {
      detailed: T`Stunden, Minuten und Sekunden zählen nicht in Zehnerschritten: Eine Stunde hat 60 Minuten, eine Minute 60 Sekunden. Deshalb ist zum Beispiel eine halbe Stunde 30 Minuten und nicht 50. Vorsätze wie Kilo oder Milli gibt es bei Minuten und Stunden nicht.`,
      short: 'Zeit zählt in Sechzigern, nicht in Zehnern.',
    },
  },
  {
    id: 'phys-2pi-vergessen',
    course: EINHEITEN,
    name: T`$2\pi$ vergessen: eine Umdrehung als $1\,\mathrm{rad}$`,
    wrongFormula: T`1\,\mathrm{U} = 1\,\mathrm{rad}`,
    why: {
      detailed: T`Ein Radiant ist der Winkel, bei dem der Bogen so lang ist wie der Radius. Eine ganze Umdrehung ist der ganze Umfang $2\pi r$, also $2\pi$ Radiant, etwa $6{,}28\,\mathrm{rad}$. Wer Umdrehungen in Radiant umrechnet, muss mit $2\pi$ malnehmen.`,
      short: T`Eine Umdrehung sind $2\pi\,\mathrm{rad}$.`,
    },
  },
  {
    id: 'phys-grad-statt-rad',
    course: EINHEITEN,
    name: 'Grad und Radiant verwechselt',
    wrongFormula: T`1\,\mathrm{U} = 360\,\mathrm{rad}`,
    why: {
      detailed: T`Eine Umdrehung sind $360^\circ$, aber nur $2\pi$ Radiant. Grad und Radiant sind verschiedene Einheiten für den Winkel: Ein Radiant ist ungefähr $57{,}3^\circ$. In physikalischen Formeln mit Winkelgeschwindigkeit steht der Winkel immer in Radiant.`,
      short: T`Eine Umdrehung sind $360^\circ$ oder $2\pi\,\mathrm{rad}$.`,
    },
  },
  {
    id: 'phys-vorsatz-falsch',
    course: EINHEITEN,
    name: 'Vorsatz falsch übersetzt: Zehnerpotenz daneben',
    wrongFormula: T`1\,\mathrm{km} = 100\,\mathrm{m}`,
    why: {
      detailed: T`Jeder Vorsatz steht für eine feste Zehnerpotenz: Kilo für $10^{3}$, Hekto für $10^{2}$, Zenti für $10^{-2}$, Milli für $10^{-3}$, Mikro für $10^{-6}$. Ein Kilometer sind also 1000 Meter, ein Meter 100 Zentimeter oder 1000 Millimeter. Zähle die Nullen nach, bevor du den Faktor hinschreibst.`,
      short: T`Vorsatz nachschlagen: Kilo $10^{3}$, Zenti $10^{-2}$, Milli $10^{-3}$.`,
    },
  },
  {
    id: 'phys-faktor-vergessen',
    course: EINHEITEN,
    name: 'Einen Faktor der Kette vergessen',
    wrongFormula: T`72\,\mathrm{\frac{km}{h}} = 72\,000\,\mathrm{\frac{m}{h}} \ \text{statt}\ \mathrm{\frac{m}{s}}`,
    why: {
      detailed: T`In einer zusammengesetzten Einheit wie $\mathrm{km/h}$ müssen **alle** Teile umgerechnet werden: der Kilometer in Meter **und** die Stunde in Sekunden. Für jeden Teil kommt ein eigener Faktor in die Kette. Zum Schluss prüfen: Steht genau die gesuchte Einheit da, ohne Rest der alten?`,
      short: 'Jeder Teil der Einheit braucht seinen Faktor.',
    },
  },
  {
    id: 'phys-liter',
    course: EINHEITEN,
    name: 'Liter mit Kubikmeter oder Kubikzentimeter verwechselt',
    wrongFormula: T`1\,\mathrm{m^3} = 1\,000\,000\,\mathrm{L}`,
    why: {
      detailed: T`Ein Liter ist ein Kubikdezimeter: ein Würfel mit $10\,\mathrm{cm}$ Kante. Darum sind $1\,\mathrm{L} = 1000\,\mathrm{cm^3}$ und $1\,\mathrm{m^3} = 1000\,\mathrm{L}$. Eine Million passt zwischen Kubikmeter und Kubikzentimeter, nicht zwischen Kubikmeter und Liter.`,
      short: T`$1\,\mathrm{L} = 1\,\mathrm{dm^3} = 1000\,\mathrm{cm^3}$, $1\,\mathrm{m^3} = 1000\,\mathrm{L}$.`,
    },
  },
  // ---------------------------------------------------------------- Vorsätze und Zehnerpotenzen
  {
    id: 'phys-vorsatz-vorzeichen',
    course: EINHEITEN,
    name: 'Hochzahl mit falschem Vorzeichen',
    wrongFormula: T`4{,}7\,\mathrm{\mu s} = 4{,}7 \cdot 10^{6}\,\mathrm{s}`,
    why: {
      detailed: T`Vorsätze für kleine Teile (Milli, Mikro, Nano, Piko) haben eine **negative** Hochzahl, Vorsätze für Vielfache (Kilo, Mega, Giga) eine positive. Eine Mikrosekunde ist ein Millionstel einer Sekunde, also $10^{-6}\,\mathrm{s}$. Prüfe mit dem Gefühl: Wird die Zahl in der kleineren Einheit größer und in der größeren kleiner?`,
      short: 'Milli, Mikro, Nano: negative Hochzahl.',
    },
  },
  {
    id: 'phys-vorsatz-nachbar',
    course: EINHEITEN,
    name: 'Benachbarten Vorsatz genommen (µ und m, n und µ)',
    wrongFormula: T`4{,}7\,\mathrm{\mu s} = 4{,}7 \cdot 10^{-3}\,\mathrm{s}`,
    why: {
      detailed: T`Die gebräuchlichen Vorsätze liegen je drei Zehnerpotenzen auseinander: Milli $10^{-3}$, Mikro $10^{-6}$, Nano $10^{-9}$, Piko $10^{-12}$; nach oben Kilo $10^{3}$, Mega $10^{6}$, Giga $10^{9}$. Das Zeichen µ ist Mikro, das kleine m ist Milli. Wer die beiden verwechselt, liegt um den Faktor 1000 daneben.`,
      short: T`Mikro ist $10^{-6}$, Milli $10^{-3}$: Faktor 1000 Unterschied.`,
    },
  },
  {
    id: 'phys-gross-klein',
    course: EINHEITEN,
    name: 'Großes M (Mega) und kleines m (Milli) verwechselt',
    wrongFormula: T`5\,\mathrm{MW} = 5 \cdot 10^{-3}\,\mathrm{W}`,
    why: {
      detailed: T`Bei Vorsätzen zählt die Groß- und Kleinschreibung: Das große M ist Mega ($10^{6}$), das kleine m ist Milli ($10^{-3}$). Zwischen beiden liegt der Faktor eine Milliarde. Auch Kilo schreibt man klein (k), Giga und Tera groß.`,
      short: T`M ist Mega ($10^{6}$), m ist Milli ($10^{-3}$).`,
    },
  },
  {
    id: 'phys-vorsatz-richtung',
    course: EINHEITEN,
    name: 'Beim Wechsel des Vorsatzes falsch herum gerechnet',
    wrongFormula: T`0{,}045\,\mathrm{GW} = 0{,}045 \cdot 10^{-3}\,\mathrm{MW}`,
    why: {
      detailed: T`Wird die Einheit kleiner (Giga zu Mega, Meter zu Millimeter), muss die Zahl größer werden, denn es passen mehr kleine Einheiten hinein. Wird die Einheit größer, wird die Zahl kleiner. Am sichersten geht es über die Zehnerpotenzen: erst den alten Vorsatz durch seine Zehnerpotenz ersetzen, dann durch die des neuen teilen.`,
      short: 'Kleinere Einheit, größere Zahl.',
    },
  },
  {
    id: 'phys-potenz-addiert',
    course: EINHEITEN,
    name: 'Hochzahlen beim Teilen addiert',
    wrongFormula: T`\frac{10^{3}}{10^{-3}} = 10^{0}`,
    why: {
      detailed: T`Beim Malnehmen von Zehnerpotenzen werden die Hochzahlen addiert, beim Teilen wird die Hochzahl des Nenners **abgezogen**: $\frac{10^{a}}{10^{b}} = 10^{a - b}$. Eine negative Hochzahl im Nenner wird so zu einer positiven: Durch ein Tausendstel teilen heißt mal tausend nehmen.`,
      short: T`Teilen: Hochzahlen abziehen, $\frac{10^{a}}{10^{b}} = 10^{a - b}$.`,
    },
  },
  {
    id: 'phys-vorsatz-nicht-umgerechnet',
    course: EINHEITEN,
    name: 'Einen Vorsatz vor dem Einsetzen nicht umgerechnet',
    wrongFormula: T`P = \frac{1{,}8\,\mathrm{kJ}}{30\,\mathrm{ms}} = \frac{1800\,\mathrm{J}}{30\,\mathrm{s}}`,
    why: {
      detailed: T`Bevor Werte in eine Formel kommen, gehören **alle** Vorsätze in Zehnerpotenzen umgerechnet (oder alle Größen in SI-Einheiten). Bleibt ein Milli oder Kilo stehen, liegt das Ergebnis um einen Faktor 1000 oder mehr daneben, obwohl die Formel stimmt.`,
      short: 'Vor dem Einsetzen jeden Vorsatz umrechnen.',
    },
  },
  // ---------------------------------------------------------------- Einheiten prüfen (Schritt 1a-2)
  {
    id: 'phys-zeichen-einheit',
    course: EINHEITEN,
    name: 'Formelzeichen als Einheit gelesen ($m$ als Meter, $W$ als Watt)',
    wrongFormula: T`P = \frac{W}{t}:\quad [P] = \frac{\mathrm{W}}{\mathrm{s}}`,
    why: {
      detailed: T`Manche Formelzeichen sehen aus wie Einheiten: $m$ steht für eine Masse (Einheit $\mathrm{kg}$), nicht für den Meter; $s$ für eine Strecke (Einheit $\mathrm{m}$), nicht für die Sekunde; $W$ für die Arbeit (Einheit $\mathrm{J}$), nicht für das Watt. Beim Einsetzen kommt für jedes Zeichen die Einheit der Größe hinein, für die es steht. Formelzeichen schreibt man schräg, Einheiten gerade.`,
      short: 'Für ein Formelzeichen kommt die Einheit seiner Größe hinein, nicht derselbe Buchstabe.',
    },
  },
  {
    id: 'phys-kehrwert-einheit',
    course: EINHEITEN,
    name: 'Einheit auf der falschen Seite des Bruchstrichs eingesetzt',
    wrongFormula: T`\rho = \frac{m}{V}:\quad [\rho] = \mathrm{kg} \cdot \mathrm{m^3}`,
    why: {
      detailed: T`Steht eine Größe in der Formel im Nenner, steht auch ihre Einheit im Nenner. Hier ist eine Einheit auf die andere Seite des Bruchstrichs geraten, als wäre malgenommen statt geteilt worden (oder umgekehrt). Übertrage die Formel Zeichen für Zeichen: Was oben steht, bleibt oben, was unten steht, bleibt unten.`,
      short: 'Was in der Formel unten steht, kommt auch bei den Einheiten nach unten.',
    },
  },
  {
    id: 'phys-quadrat-vergessen',
    course: EINHEITEN,
    name: 'Quadrat am Meter vergessen',
    wrongFormula: T`1\,\mathrm{J} = 1\,\mathrm{kg{\cdot}m/s^2}`,
    why: {
      detailed: T`Kommt derselbe Baustein mehrmals vor, werden seine Hochzahlen addiert, zum Beispiel $\mathrm{s} \cdot \mathrm{s} = \mathrm{s^2}$. Meter verstecken sich auch in abgeleiteten Einheiten wie dem Newton oder in einer Fläche. Zähle für jede Basiseinheit alle Hochzahlen zusammen, auch die, die in Newton, Joule oder Watt stecken.`,
      short: T`Hochzahlen desselben Bausteins addieren, auch die versteckten in $\mathrm{N}$, $\mathrm{J}$, $\mathrm{W}$.`,
    },
  },
  {
    id: 'phys-hochzahl-zeit',
    course: EINHEITEN,
    name: 'Hochzahl der Sekunde um eins daneben',
    wrongFormula: T`1\,\mathrm{W} = 1\,\mathrm{kg{\cdot}m^2/s^2}`,
    why: {
      detailed: T`Sekunden stecken oft an mehreren Stellen: in einer Geschwindigkeit, in einer abgeleiteten Einheit und in einer Zeit, die im Nenner steht. Zähle die Hochzahlen der Sekunde einzeln zusammen, im Zähler plus, im Nenner minus, und vergiss keine Stelle.`,
      short: 'Alle Sekunden zählen: im Zähler plus, im Nenner minus.',
    },
  },
  {
    id: 'phys-gramm-statt-kg',
    course: EINHEITEN,
    name: 'Gramm statt Kilogramm als Basiseinheit',
    wrongFormula: T`1\,\mathrm{N} = 1\,\mathrm{g{\cdot}m/s^2}`,
    why: {
      detailed: T`Die SI-Basiseinheit der Masse ist das Kilogramm, nicht das Gramm (es ist die einzige Basiseinheit mit Vorsatz). Abgeleitete Einheiten wie Newton oder Joule sind mit dem Kilogramm festgelegt; mit Gramm wären sie tausendmal zu klein.`,
      short: 'Basiseinheit der Masse ist das Kilogramm.',
    },
  },
  {
    id: 'phys-potenz-teil',
    course: EINHEITEN,
    name: 'Hochzahl nur an einem Teil der Einheit',
    wrongFormula: T`\left(\mathrm{m/s}\right)^{2} = \mathrm{m^2/s}`,
    why: {
      detailed: T`Steht eine Größe im Quadrat, kommt ihre ganze Einheit ins Quadrat: jeder Baustein, oben wie unten. Die Hochzahl der Klammer wird mit jeder Hochzahl darin malgenommen, zum Beispiel $\left(\mathrm{kg/m}\right)^{2} = \mathrm{kg^2/m^2}$.`,
      short: T`Die Hochzahl gilt für jeden Baustein der Einheit, auch im Nenner.`,
    },
  },
  {
    id: 'phys-einheit-wurzel',
    course: EINHEITEN,
    name: 'Wurzel bei den Einheiten vergessen',
    wrongFormula: T`t = \sqrt{\frac{2h}{g}}:\quad [t] = \mathrm{s^2}`,
    why: {
      detailed: T`Die Wurzel wirkt auch auf die Einheiten: Unter der Wurzel halbieren sich alle Hochzahlen, aus $\mathrm{m^4}$ wird $\mathrm{m^2}$. Ohne die Wurzel bliebe die Einheit im Quadrat stehen.`,
      short: 'Unter der Wurzel halbieren sich die Hochzahlen.',
    },
  },
  {
    id: 'phys-einheit-verwechselt',
    course: EINHEITEN,
    name: 'Einheit einer Größe verwechselt (Geschwindigkeit und Beschleunigung, Kraft und Energie)',
    wrongFormula: T`F = m a:\quad [F] = \mathrm{kg} \cdot \mathrm{m/s}`,
    why: {
      detailed: T`Ähnliche Größen haben verschiedene Einheiten: eine Geschwindigkeit $\mathrm{m/s}$, eine Beschleunigung $\mathrm{m/s^2}$ (Geschwindigkeit je Sekunde); eine Kraft $\mathrm{N}$, eine Energie $\mathrm{J}$, eine Leistung $\mathrm{W}$. Lies nach, wofür jedes Zeichen steht, und nimm die Einheit genau dieser Größe.`,
      short: T`Jede Größe hat ihre eigene Einheit: $v$ in $\mathrm{m/s}$, $a$ in $\mathrm{m/s^2}$.`,
    },
  },
  {
    id: 'phys-formel-bruch',
    course: EINHEITEN,
    name: 'Formel mit einer Größe auf der falschen Seite des Bruchstrichs',
    wrongFormula: T`t = \sqrt{\frac{2g}{h}}`,
    why: {
      detailed: T`Steht eine Größe auf der falschen Seite des Bruchstrichs, dreht sich auch ihre Einheit um; links und rechts stehen dann verschiedene Einheiten, und die Formel kann nicht stimmen. Prüfe jede Formel: Einheiten einsetzen, zusammenfassen, mit der Einheit der gesuchten Größe vergleichen.`,
      short: 'Einheiten einsetzen: Links und rechts muss dieselbe Einheit herauskommen.',
    },
  },
  {
    id: 'phys-formel-potenz',
    course: EINHEITEN,
    name: 'Formel mit vergessenem Quadrat oder vergessener Wurzel',
    wrongFormula: T`t = \frac{2h}{g}`,
    why: {
      detailed: T`Fehlt ein Quadrat oder eine Wurzel, ändern sich die Hochzahlen der Einheit: Rechts kommt eine Einheit im Quadrat heraus oder eine, der eine Hochzahl fehlt. Setze die Einheiten ein und vergleiche mit der Einheit der gesuchten Größe.`,
      short: 'Ohne Quadrat oder Wurzel passen die Hochzahlen der Einheit nicht mehr.',
    },
  },
  // ---------------------------------------------------------------- Temperatur (Schritt 1a-2)
  {
    id: 'phys-temp-273',
    course: EINHEITEN,
    name: 'Mit $273$ statt $273{,}15$ umgerechnet',
    wrongFormula: T`20\,^\circ\mathrm{C} = 293\,\mathrm{K}`,
    why: {
      detailed: T`Der absolute Nullpunkt liegt bei $-273{,}15\,^\circ\mathrm{C}$. Zwischen Kelvin und Grad Celsius liegen deshalb genau $273{,}15$, nicht $273$. Mit $273$ liegt das Ergebnis um $0{,}15\,\mathrm{K}$ daneben; beim groben Rechnen fällt das kaum auf, beim genauen Umrechnen schon.`,
      short: T`Umrechnen mit $273{,}15$, nicht mit $273$.`,
    },
  },
  {
    id: 'phys-temp-vorzeichen',
    course: EINHEITEN,
    name: T`$273{,}15$ abgezogen statt addiert (oder umgekehrt)`,
    wrongFormula: T`20\,^\circ\mathrm{C} = -253{,}15\,\mathrm{K}`,
    why: {
      detailed: T`Kelvin zählt vom absoluten Nullpunkt an, und der liegt $273{,}15$ Grad unter $0\,^\circ\mathrm{C}$. Von Grad Celsius nach Kelvin wird die Zahl also größer, von Kelvin nach Grad Celsius kleiner. Probe: Temperaturen in Kelvin sind nie negativ.`,
      short: 'Celsius nach Kelvin: Zahl wird größer; Kelvin sind nie negativ.',
    },
  },
  {
    id: 'phys-temp-gleich',
    course: EINHEITEN,
    name: 'Zahl unverändert übernommen (Kelvin wie Grad Celsius)',
    wrongFormula: T`20\,^\circ\mathrm{C} = 20\,\mathrm{K}`,
    why: {
      detailed: T`Ein Kelvin ist zwar genauso groß wie ein Grad Celsius, aber die Skalen beginnen an verschiedenen Stellen: $0\,\mathrm{K}$ ist der absolute Nullpunkt, $0\,^\circ\mathrm{C}$ der Gefrierpunkt des Wassers. Eine Temperatur hat deshalb in Kelvin eine andere Zahl. Gleich ist die Zahl nur bei einer Temperaturänderung.`,
      short: 'Gleich große Schritte, aber verschobener Nullpunkt.',
    },
  },
  {
    id: 'phys-temp-32-stelle',
    course: EINHEITEN,
    name: T`$32$ an der falschen Stelle verrechnet`,
    wrongFormula: T`\vartheta_F = \frac{9}{5} \cdot (20 + 32)`,
    why: {
      detailed: T`Die $32$ ist der Abstand der Nullpunkte: $0\,^\circ\mathrm{C}$ sind $32\,^\circ\mathrm{F}$. Nach Fahrenheit rechnet man erst die Grade um (mal $\frac{9}{5}$) und zählt danach $32$ dazu. Zurück nach Celsius zieht man zuerst $32$ ab und rechnet dann die Grade um (mal $\frac{5}{9}$).`,
      short: T`Nach Fahrenheit: erst mal $\frac{9}{5}$, dann $+\,32$; zurück: erst $-\,32$, dann mal $\frac{5}{9}$.`,
    },
  },
  {
    id: 'phys-temp-kehrwert',
    course: EINHEITEN,
    name: T`$\frac{9}{5}$ und $\frac{5}{9}$ vertauscht`,
    wrongFormula: T`\vartheta_F = \frac{5}{9} \cdot 20 + 32`,
    why: {
      detailed: T`Zwischen Gefrier- und Siedepunkt des Wassers liegen $100$ Grad Celsius, aber $180$ Grad Fahrenheit. Ein Grad Fahrenheit ist also kleiner, und dieselbe Temperaturspanne hat in Fahrenheit die größere Zahl: Nach Fahrenheit nimmt man mit $\frac{9}{5}$ mal, zurück nach Celsius mit $\frac{5}{9}$.`,
      short: T`Fahrenheit-Grade sind kleiner: nach Fahrenheit mal $\frac{9}{5}$, nach Celsius mal $\frac{5}{9}$.`,
    },
  },
  {
    id: 'phys-temp-32-vorzeichen',
    course: EINHEITEN,
    name: T`$32$ mit falschem Vorzeichen`,
    wrongFormula: T`\vartheta_F = \frac{9}{5} \cdot 20 - 32`,
    why: {
      detailed: T`$0\,^\circ\mathrm{C}$ sind $32\,^\circ\mathrm{F}$: Am Gefrierpunkt hat die Fahrenheit-Skala schon $32$ Grad. Nach Fahrenheit kommt die $32$ deshalb dazu, nach Celsius wird sie zuerst abgezogen.`,
      short: T`$0\,^\circ\mathrm{C} = 32\,^\circ\mathrm{F}$: nach Fahrenheit $+\,32$, nach Celsius $-\,32$.`,
    },
  },
  {
    id: 'phys-temp-32-vergessen',
    course: EINHEITEN,
    name: T`$32$ vergessen`,
    wrongFormula: T`\vartheta_F = \frac{9}{5} \cdot 20`,
    why: {
      detailed: T`Die beiden Skalen haben verschiedene Nullpunkte: $0\,^\circ\mathrm{C}$ sind $32\,^\circ\mathrm{F}$. Beim Umrechnen einer Temperatur gehört die $32$ deshalb dazu; nur bei einer Temperaturänderung fällt sie weg.`,
      short: T`Bei Temperaturen gehört die $32$ dazu, nur bei Änderungen nicht.`,
    },
  },
  {
    id: 'phys-temp-differenz-273',
    course: EINHEITEN,
    name: T`$273{,}15$ bei einer Temperaturänderung verrechnet`,
    wrongFormula: T`\Delta\vartheta = 60\,^\circ\mathrm{C}:\quad \Delta T = 333{,}15\,\mathrm{K}`,
    why: {
      detailed: T`Eine Temperaturänderung ist ein Abstand auf der Skala. Weil ein Kelvin so groß ist wie ein Grad Celsius, hat die Änderung in beiden Einheiten dieselbe Zahl. Die $273{,}15$ verschieben nur den Nullpunkt; bei einer Differenz heben sie sich weg.`,
      short: T`Bei Temperaturänderungen fällt $273{,}15$ weg.`,
    },
  },
  {
    id: 'phys-temp-differenz-32',
    course: EINHEITEN,
    name: T`$32$ bei einer Temperaturänderung verrechnet`,
    wrongFormula: T`\Delta\vartheta_F = 27:\quad \Delta\vartheta = \frac{5}{9} \cdot (27 - 32) \approx -2{,}8`,
    why: {
      detailed: T`Bei einer Temperaturänderung zählt nur, wie groß die Grade sind, nicht, wo der Nullpunkt liegt. Die $32$ verschiebt nur den Nullpunkt und fällt bei Differenzen weg; umgerechnet wird nur mit dem Faktor zwischen den Gradgrößen.`,
      short: T`Bei Temperaturänderungen fällt $32$ weg.`,
    },
  },
  {
    id: 'phys-temp-absolut',
    course: EINHEITEN,
    name: 'Eine Temperatur statt der Änderung umgerechnet',
    wrongFormula: T`20\,^\circ\mathrm{C} \to 80\,^\circ\mathrm{C}:\quad \Delta T = 353{,}15\,\mathrm{K}`,
    why: {
      detailed: T`Gefragt ist, um wie viel sich die Temperatur ändert, nicht, wie warm es am Anfang oder am Ende ist. Bilde zuerst die Differenz aus End- und Anfangstemperatur und rechne dann nur diese Änderung um.`,
      short: 'Erst die Differenz bilden, dann die Änderung umrechnen.',
    },
  },
  // ---------------------------------------------------------------- Signifikante Stellen (Schritt 1b-1)
  {
    id: 'phys-stellen-fuehrend',
    course: EINHEITEN,
    name: 'Führende Nullen mitgezählt',
    wrongFormula: T`\underline{0{,}0450}\,\mathrm{kg}:\ 5\ \text{Stellen}`,
    why: {
      detailed: T`Nullen vor der ersten Ziffer, die nicht $0$ ist, zeigen nur, wo das Komma steht. Sie hängen von der Einheit ab ($0{,}0036\,\mathrm{km} = 3{,}6\,\mathrm{m}$) und sagen nichts über die Genauigkeit, darum zählen sie nicht. Zähle erst ab der ersten Ziffer ungleich $0$.`,
      short: 'Führende Nullen zeigen nur das Komma und zählen nicht.',
    },
  },
  {
    id: 'phys-stellen-endnull',
    course: EINHEITEN,
    name: 'Null am Ende nach dem Komma nicht gezählt oder weggelassen',
    wrongFormula: T`\underline{12{,}5}0\,\mathrm{mm}:\ 3\ \text{Stellen}`,
    why: {
      detailed: T`Eine Null am Ende nach dem Komma steht nur da, weil sie gemessen wurde: $7{,}4\,\mathrm{m}$ heißt „auf Zehntel genau“, $7{,}40\,\mathrm{m}$ „auf Hundertstel genau“. Darum zählt sie mit, und beim Umschreiben darf sie nicht verloren gehen.`,
      short: 'Nullen am Ende nach dem Komma wurden gemessen und zählen.',
    },
  },
  {
    id: 'phys-stellen-zwischennull',
    course: EINHEITEN,
    name: 'Null zwischen Ziffern nicht gezählt',
    wrongFormula: T`\underline{8}{,}0\underline{5}\,\mathrm{mm}:\ 2\ \text{Stellen}`,
    why: {
      detailed: T`Eine Null zwischen zwei anderen Ziffern ist eine gemessene Ziffer wie jede andere: In $3{,}07$ sagt sie, dass keine Zehntel da sind. Sie zählt also mit.`,
      short: 'Nullen zwischen anderen Ziffern zählen mit.',
    },
  },
  {
    id: 'phys-stellen-nachkomma',
    course: EINHEITEN,
    name: 'Nachkommastellen statt signifikanter Stellen gezählt',
    wrongFormula: T`0{,}\underline{0450}\,\mathrm{kg}:\ 4\ \text{Stellen}`,
    why: {
      detailed: T`Signifikante Stellen zählt man ab der ersten Ziffer, die nicht $0$ ist, auch vor dem Komma. Die Zahl der Nachkommastellen hängt dagegen von der Einheit ab: $1{,}25\,\mathrm{m}$ hat zwei Nachkommastellen, $125\,\mathrm{cm}$ keine, und beide haben drei signifikante Stellen.`,
      short: 'Signifikant zählt ab der ersten Ziffer ungleich 0, nicht ab dem Komma.',
    },
  },
  {
    id: 'phys-stellen-angehaengt',
    course: EINHEITEN,
    name: 'Null angehängt, die nicht gemessen wurde',
    wrongFormula: T`0{,}0450\,\mathrm{kg} = 4{,}500 \cdot 10^{-2}\,\mathrm{kg}`,
    why: {
      detailed: T`Jede Ziffer behauptet, dass sie gemessen wurde. Eine angehängte Null macht die Angabe zehnmal genauer, als sie ist. Beim Umschreiben (Zehnerpotenz, andere Einheit) bleiben genau die signifikanten Ziffern stehen, nicht mehr und nicht weniger.`,
      short: 'Keine Nullen anhängen: Sie täuschen Genauigkeit vor.',
    },
  },
  {
    id: 'phys-potenz-vorzeichen',
    course: EINHEITEN,
    name: 'Hochzahl der Zehnerpotenz mit falschem Vorzeichen',
    wrongFormula: T`0{,}0450 = 4{,}50 \cdot 10^{2}`,
    why: {
      detailed: T`Zahlen unter $1$ haben eine negative Hochzahl, Zahlen ab $10$ eine positive. Prüfe mit dem Gefühl: Ist die Zahl kleiner als $1$, muss auch $10^{\ldots}$ kleiner als $1$ sein.`,
      short: 'Zahlen unter 1: negative Hochzahl.',
    },
  },
  {
    id: 'phys-potenz-verzaehlt',
    course: EINHEITEN,
    name: 'Komma um eine Stelle verzählt',
    wrongFormula: T`0{,}0450 = 4{,}50 \cdot 10^{-3}`,
    why: {
      detailed: T`Die Hochzahl sagt, um wie viele Stellen das Komma wandert, bis genau eine Ziffer ungleich $0$ davorsteht. Zähle die Stellen einzeln nach und prüfe dann, ob ausgeschrieben wieder die Angabe herauskommt.`,
      short: 'Hochzahl = Zahl der Stellen, um die das Komma wandert.',
    },
  },
  {
    id: 'phys-genauigkeit-ganz',
    course: EINHEITEN,
    name: 'Genauigkeit: eine ganze statt einer halben Einheit',
    wrongFormula: T`4{,}30\,\mathrm{m}:\ 4{,}29\,\mathrm{m}\ \text{bis}\ 4{,}31\,\mathrm{m}`,
    why: {
      detailed: T`Gerundet wird zur nächsten Zahl mit dieser letzten Stelle. Ein Wert, der eine ganze Einheit der letzten Stelle daneben liegt, wäre schon zur Nachbarzahl gerundet worden. Der wahre Wert liegt darum höchstens eine **halbe** Einheit der letzten Stelle darüber oder darunter.`,
      short: 'Eine halbe Einheit der letzten Stelle, keine ganze.',
    },
  },
  {
    id: 'phys-genauigkeit-abgeschnitten',
    course: EINHEITEN,
    name: 'Angabe wie abgeschnitten gelesen (Bereich nur nach oben)',
    wrongFormula: T`4{,}30\,\mathrm{m}:\ 4{,}30\,\mathrm{m}\ \text{bis}\ 4{,}31\,\mathrm{m}`,
    why: {
      detailed: T`Eine gerundete Angabe kann auch aus einem etwas kleineren Wert entstanden sein, der aufgerundet wurde. Der Bereich reicht darum nach unten und nach oben, je eine halbe Einheit der letzten Stelle.`,
      short: 'Gerundet heißt: nach unten und nach oben je eine halbe Einheit.',
    },
  },
  {
    id: 'phys-genauigkeit-stelle',
    course: EINHEITEN,
    name: 'Bereich an der falschen Stelle abgelesen',
    wrongFormula: T`4{,}30\,\mathrm{m}:\ 4{,}25\,\mathrm{m}\ \text{bis}\ 4{,}35\,\mathrm{m}`,
    why: {
      detailed: T`Die Genauigkeit liest man an der **letzten angegebenen Ziffer** ab, auch wenn sie eine Null am Ende ist. Eine Stelle weiter links macht die Angabe ungenauer, eine Stelle weiter rechts genauer, als sie ist.`,
      short: 'Die letzte angegebene Ziffer bestimmt den Bereich, auch eine Null.',
    },
  },
  {
    id: 'phys-runden-anzeige',
    course: EINHEITEN,
    name: 'Anzeige des Taschenrechners übernommen',
    wrongFormula: T`A = 4{,}2\,\mathrm{m} \cdot 3{,}15\,\mathrm{m} = 13{,}23\,\mathrm{m^2}`,
    why: {
      detailed: T`Der Taschenrechner rechnet mit den Zahlen, nicht mit ihrer Genauigkeit. Das Ergebnis kann nicht genauer sein als die Angaben: Es bekommt so viele signifikante Stellen wie die ungenaueste Angabe.`,
      short: 'Nicht alle Ziffern der Anzeige: so viele wie die ungenaueste Angabe.',
    },
  },
  {
    id: 'phys-runden-genaueste',
    course: EINHEITEN,
    name: 'Nach der genauesten statt nach der ungenauesten Angabe gerundet',
    wrongFormula: T`A = 4{,}2\,\mathrm{m} \cdot 3{,}15\,\mathrm{m} = 13{,}2\,\mathrm{m^2}`,
    why: {
      detailed: T`Ein Produkt oder ein Quotient ist nur so genau wie sein ungenauester Teil. Die genaueste Angabe hilft nichts, wenn eine andere nur wenige Stellen hat: Maßgeblich ist die Angabe mit den wenigsten signifikanten Stellen.`,
      short: 'Die ungenaueste Angabe bestimmt die Stellen.',
    },
  },
  {
    id: 'phys-runden-nachkomma',
    course: EINHEITEN,
    name: 'Nachkommastellen statt signifikanter Stellen übernommen',
    wrongFormula: T`p = 0{,}145\,\mathrm{kg} \cdot 6{,}2\,\mathrm{m/s} = 0{,}9\,\mathrm{kg{\cdot}m/s}`,
    why: {
      detailed: T`Bei Produkten und Quotienten zählen die signifikanten Stellen der Angaben, nicht ihre Nachkommastellen. Nachkommastellen hängen von der Einheit ab und sagen nichts darüber, wie genau ein Produkt ist.`,
      short: 'Signifikante Stellen zählen, nicht Nachkommastellen.',
    },
  },
  {
    id: 'phys-runden-abgeschnitten',
    course: EINHEITEN,
    name: 'Abgeschnitten statt gerundet',
    wrongFormula: T`A = 3{,}15\,\mathrm{m} \cdot 4{,}4\,\mathrm{m} = 13\,\mathrm{m^2}`,
    why: {
      detailed: T`Runden heißt: Ist die erste Ziffer, die wegfällt, eine $5$ oder größer, wird die letzte Ziffer, die bleibt, um eins erhöht; sonst bleibt sie. Einfach abschneiden macht das Ergebnis zu klein.`,
      short: 'Ab 5 aufrunden, nicht abschneiden.',
    },
  },
  {
    id: 'phys-runden-zu-frueh',
    course: EINHEITEN,
    name: 'Zwischenergebnis zu früh gerundet',
    wrongFormula: T`V = 15{,}6\,\mathrm{cm^3}:\ \rho = 7{,}82 \cdot 10^{3}\,\mathrm{kg/m^3}`,
    why: {
      detailed: T`Wer ein Zwischenergebnis schon rundet, trägt den Rundungsfehler in die nächste Rechnung; das Endergebnis kann dann in der letzten Stelle danebenliegen. Rechne mit allen Ziffern weiter (im Taschenrechner stehen lassen) und runde erst am Ende.`,
      short: 'Erst am Ende runden, Zwischenergebnisse mit allen Ziffern.',
    },
  },
  {
    id: 'phys-runden-mehrdeutig',
    course: EINHEITEN,
    name: 'Ganze Zahl mit Nullen am Ende: mehrdeutig',
    wrongFormula: T`\rho = 7810\,\mathrm{kg/m^3}`,
    why: {
      detailed: T`Bei einer ganzen Zahl mit Nullen am Ende sieht man nicht, ob die Nullen gemessen sind oder nur die Stellen bis zum Komma füllen. Mit Zehnerpotenz ist eindeutig, wie viele Stellen gelten.`,
      short: 'Nullen am Ende einer ganzen Zahl sind mehrdeutig: Zehnerpotenz schreiben.',
    },
  },
  {
    id: 'phys-runden-genaue-zahl',
    course: EINHEITEN,
    name: 'Genaue Zahl der Formel als Angabe gezählt',
    wrongFormula: T`f = \frac{1}{2{,}4\,\mathrm{s}} = 0{,}4\,\mathrm{Hz}`,
    why: {
      detailed: T`Zahlen wie $1$, $2$, $\frac{1}{2}$ oder $\frac{4}{3}$ in einer Formel sind genau, sie wurden nicht gemessen. Sie haben beliebig viele Stellen und begrenzen das Ergebnis nicht; es zählen nur die gemessenen Angaben. Auch $\pi$ nimmt man mit allen Ziffern des Taschenrechners.`,
      short: 'Genaue Zahlen in Formeln zählen nicht.',
    },
  },
  // ---------------------------------------------------------------- Messreihen (Schritt 1b-2a)
  {
    id: 'phys-mittel-n-minus-1',
    course: EINHEITEN,
    name: 'Mittelwert durch $n - 1$ geteilt',
    wrongFormula: T`\bar t = \frac{2{,}60\,\mathrm{s}}{4} = 0{,}65\,\mathrm{s}`,
    why: {
      detailed: T`Der Mittelwert ist die Summe aller Messwerte geteilt durch ihre Anzahl $n$. Durch $n - 1$ teilt man erst bei der Standardabweichung. Prüfe dein Ergebnis: Der Mittelwert liegt immer zwischen dem kleinsten und dem größten Messwert.`,
      short: 'Mittelwert: Summe durch die Anzahl $n$.',
    },
  },
  {
    id: 'phys-mittel-min-max',
    course: EINHEITEN,
    name: 'Mitte zwischen kleinstem und größtem Wert genommen',
    wrongFormula: T`\bar t = \frac{0{,}49\,\mathrm{s} + 0{,}58\,\mathrm{s}}{2} = 0{,}535\,\mathrm{s}`,
    why: {
      detailed: 'Die Mitte zwischen dem kleinsten und dem größten Wert hängt nur von zwei Messungen ab; alle anderen gehen nicht ein, und ein einzelner Ausreißer verschiebt sie stark. Für den Mittelwert addierst du alle Messwerte und teilst durch ihre Anzahl.',
      short: 'Alle Messwerte addieren, nicht nur die beiden äußeren.',
    },
  },
  {
    id: 'phys-mittel-wert-vergessen',
    course: EINHEITEN,
    name: 'Einen Messwert beim Addieren vergessen',
    wrongFormula: T`\bar t = \frac{2{,}09\,\mathrm{s}}{5} = 0{,}418\,\mathrm{s}`,
    why: {
      detailed: 'In der Summe fehlt ein Messwert, geteilt wurde aber durch alle. Dann liegt der Mittelwert meist unter allen Messwerten, und das kann nicht sein. Zähle nach: Die Summe hat so viele Summanden, wie es Messwerte gibt.',
      short: 'So viele Summanden, wie es Messwerte gibt.',
    },
  },
  {
    id: 'phys-sigma-ohne-quadrat',
    course: EINHEITEN,
    name: 'Abweichungen ohne Quadrat addiert',
    wrongFormula: T`\sum (t_i - \bar t) = 0`,
    why: {
      detailed: 'Abweichungen nach oben und nach unten heben sich genau auf: Ihre Summe ist beim Mittelwert immer $0$ und sagt nichts darüber, wie stark die Werte streuen. Darum wird jede Abweichung erst quadriert; dann zählt jede positiv.',
      short: 'Die Abweichungen heben sich auf: erst quadrieren.',
    },
  },
  {
    id: 'phys-sigma-betraege',
    course: EINHEITEN,
    name: 'Beträge statt Quadrate addiert',
    wrongFormula: T`\sum |t_i - \bar t| = 0{,}12\,\mathrm{s}`,
    why: {
      detailed: 'Beträge machen die Abweichungen zwar positiv, aber für die Standardabweichung werden sie quadriert: So zählen große Abweichungen stärker. Die Summe hat dann die Einheit zum Quadrat; die Wurzel am Ende macht daraus wieder die Einheit der Messwerte.',
      short: 'Die Abweichungen werden quadriert, nicht nur positiv gemacht.',
    },
  },
  {
    id: 'phys-sigma-werte-quadriert',
    course: EINHEITEN,
    name: 'Messwerte statt Abweichungen quadriert',
    wrongFormula: T`\sum t_i^2 = 1{,}357\,\mathrm{s^2}`,
    why: {
      detailed: 'Quadriert werden die Abweichungen vom Mittelwert, nicht die Messwerte selbst. Sonst hängt die Zahl davon ab, wie groß die Messwerte sind, und nicht davon, wie weit sie auseinanderliegen. Ziehe zuerst von jedem Messwert den Mittelwert ab.',
      short: 'Erst den Mittelwert abziehen, dann quadrieren.',
    },
  },
  {
    id: 'phys-sigma-durch-n',
    course: EINHEITEN,
    name: 'Durch $n$ statt durch $n - 1$ geteilt',
    wrongFormula: T`\sigma = \sqrt{\frac{0{,}0050\,\mathrm{s^2}}{5}} \approx 0{,}0316\,\mathrm{s}`,
    why: {
      detailed: 'Für die Standardabweichung einer Messreihe teilt man die Summe der Abweichungsquadrate durch $n - 1$ (so in Vorlesung und Lehrbuch). Der Mittelwert stammt aus denselben Messwerten und liegt ihnen deshalb besonders nah; mit $n$ würde die Streuung zu klein geschätzt.',
      short: 'Bei $\\sigma$ durch $n - 1$ teilen.',
    },
  },
  {
    id: 'phys-sigma-ohne-wurzel',
    course: EINHEITEN,
    name: 'Wurzel vergessen',
    wrongFormula: T`\frac{0{,}0050\,\mathrm{s^2}}{4} = 0{,}00125\,\mathrm{s^2}`,
    why: {
      detailed: 'Ohne Wurzel steht noch das Quadrat da: Die Einheit wäre die Einheit der Messwerte zum Quadrat. Die Standardabweichung hat die Einheit der Messwerte selbst, darum ziehst du am Ende die Wurzel aus dem ganzen Bruch.',
      short: 'Am Ende die Wurzel ziehen.',
    },
  },
  {
    id: 'phys-sigma-klammer',
    course: EINHEITEN,
    name: 'Wurzel nur über der Summe (Klammer vergessen)',
    wrongFormula: T`\frac{\sqrt{0{,}0050\,\mathrm{s^2}}}{4} \approx 0{,}0177\,\mathrm{s}`,
    why: {
      detailed: 'Die Wurzel gehört über den ganzen Bruch: erst durch $n - 1$ teilen, dann aus dem Ergebnis die Wurzel ziehen. Im Taschenrechner dafür eine Klammer setzen: $\\sqrt{(\\text{Summe} : (n - 1))}$.',
      short: 'Die Wurzel gehört über den ganzen Bruch.',
    },
  },
  {
    id: 'phys-sigma-mittlere-abweichung',
    course: EINHEITEN,
    name: 'Mittlere Abweichung statt Standardabweichung',
    wrongFormula: T`\frac{0{,}12\,\mathrm{s}}{5} = 0{,}024\,\mathrm{s}`,
    why: {
      detailed: 'Der Mittelwert der Beträge der Abweichungen ist ein anderes Maß für die Streuung. Die Standardabweichung quadriert die Abweichungen, teilt ihre Summe durch $n - 1$ und zieht dann die Wurzel.',
      short: 'Quadrate, durch $n - 1$, Wurzel.',
    },
  },
  {
    id: 'phys-unsicherheit-alle-ziffern',
    course: EINHEITEN,
    name: 'Alle Ziffern der Anzeige übernommen',
    wrongFormula: T`t = (0{,}52 \pm 0{,}035355339)\,\mathrm{s}`,
    why: {
      detailed: 'Die Unsicherheit ist selbst nur ungefähr bekannt. Sie bekommt eine signifikante Stelle, und der Mittelwert endet an derselben Stelle; alle weiteren Ziffern der Anzeige wären geraten.',
      short: 'Unsicherheit auf eine Stelle, Mittelwert auf dieselbe Stelle.',
    },
  },
  {
    id: 'phys-unsicherheit-wert-zu-genau',
    course: EINHEITEN,
    name: 'Mittelwert genauer angegeben als die Unsicherheit',
    wrongFormula: T`t = (0{,}520 \pm 0{,}04)\,\mathrm{s}`,
    why: {
      detailed: 'Die letzte Stelle des Mittelwerts gehört an dieselbe Stelle wie die Ziffer der Unsicherheit. Ziffern dahinter sind durch die Messung nicht gedeckt, denn schon die Stelle davor ist unsicher.',
      short: 'Der Mittelwert endet an der Stelle der Unsicherheit.',
    },
  },
  {
    id: 'phys-unsicherheit-null-fehlt',
    course: EINHEITEN,
    name: 'Null am Ende des Mittelwerts weggelassen',
    wrongFormula: T`t = (0{,}5 \pm 0{,}04)\,\mathrm{s}`,
    why: {
      detailed: 'Der Taschenrechner lässt Nullen am Ende weg. Im Ergebnis zeigt die letzte Stelle aber, wie genau der Mittelwert bekannt ist: Endet er vor der Stelle der Unsicherheit, füllst du mit Nullen bis dorthin auf.',
      short: 'Mit Nullen bis zur Stelle der Unsicherheit auffüllen.',
    },
  },
  {
    id: 'phys-unsicherheit-wert-zu-grob',
    course: EINHEITEN,
    name: 'Mittelwert zu grob gerundet',
    wrongFormula: T`l = (124{,}4 \pm 0{,}06)\,\mathrm{mm}`,
    why: {
      detailed: 'Der Mittelwert ist genauer bekannt als nur bis zu dieser Stelle. Er wird auf dieselbe Stelle gerundet wie die Unsicherheit, nicht gröber; sonst geht Information aus der Messung verloren.',
      short: 'Auf die Stelle der Unsicherheit runden, nicht gröber.',
    },
  },
  {
    id: 'phys-unsicherheit-abgeschnitten',
    course: EINHEITEN,
    name: 'Abgeschnitten statt gerundet',
    wrongFormula: T`t = (0{,}52 \pm 0{,}03)\,\mathrm{s}`,
    why: {
      detailed: 'Wer Ziffern einfach weglässt, rundet immer ab. Schau auf die erste Ziffer, die wegfällt: Ab einer $5$ wird aufgerundet. Eine zu kleine Unsicherheit täuscht eine genauere Messung vor.',
      short: 'Runden, nicht abschneiden.',
    },
  },
  {
    id: 'phys-unsicherheit-messstelle',
    course: EINHEITEN,
    name: 'Unsicherheit auf die letzte Stelle der Messwerte gerundet',
    wrongFormula: T`l = (124{,}36 \pm 0{,}01)\,\mathrm{mm}`,
    why: {
      detailed: 'Wie viele Stellen die Unsicherheit bekommt, hängt nicht von der Anzeige der Messwerte ab, sondern von ihr selbst: eine signifikante Stelle. Streuen die Werte weniger als die letzte angezeigte Stelle, steht die Unsicherheit weiter hinten, und der Mittelwert bekommt diese Stelle auch.',
      short: 'Die Unsicherheit bekommt eine signifikante Stelle, egal wie die Messwerte angezeigt werden.',
    },
  },
  {
    id: 'phys-unsicherheit-faktor',
    course: EINHEITEN,
    name: 'Faktor vor $\\sigma$ verwechselt',
    wrongFormula: T`95\,\%:\quad t = (0{,}52 \pm 0{,}04)\,\mathrm{s}`,
    why: {
      detailed: T`Im Bereich $\bar x \pm \sigma$ liegen etwa 68 % der Messwerte, in $\bar x \pm 2\sigma$ etwa 95 %, in $\bar x \pm 3\sigma$ etwa 99,7 %. Prüfe, welchen Anteil die Aufgabe verlangt, und nimm $\sigma$ mal den passenden Faktor.`,
      short: T`68 %: $\sigma$, 95 %: $2\sigma$, 99,7 %: $3\sigma$.`,
    },
  },
]

const BY_ID = new Map(PHYS_ERROR_RULES.map((r) => [r.id, r]))

export function physErrorRule(id: string): PhysErrorRule {
  const rule = BY_ID.get(id)
  if (!rule) throw new Error(`Unbekannter Rechenfehler ${id}`)
  return rule
}
