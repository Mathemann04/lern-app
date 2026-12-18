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
const BEWEGUNG = 'phys-bewegung'
const KRAEFTE = 'phys-kraefte'
const DIAGRAMME = 'phys-diagramme'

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
  // ---------------------------------------------------------------- Messabweichungen (Schritt 1b-2b)
  {
    id: 'phys-abw-art-verwechselt',
    course: EINHEITEN,
    name: 'Zufällige und systematische Abweichung verwechselt',
    wrongFormula: T`\text{Waage zeigt ohne Last } 4\,\mathrm{g} \;\Rightarrow\; \text{zufällig}`,
    why: {
      detailed: 'Entscheidend ist, wie die Abweichung von Messung zu Messung aussieht. Zufällig heißt: jedes Mal anders, mal nach oben, mal nach unten, nicht vorhersagbar. Systematisch heißt: Sie hat eine feste Ursache und wirkt bei jeder Messung auf dieselbe Weise, meist in dieselbe Richtung. Lies die Beschreibung noch einmal: Schwankt die Abweichung unregelmäßig, oder wirkt sie jedes Mal gleich?',
      short: 'Zufällig: jedes Mal anders. Systematisch: feste Ursache, vorhersagbar.',
    },
  },
  {
    id: 'phys-abw-unbekannt-zufaellig',
    course: EINHEITEN,
    name: 'Unbekannte Größe der Abweichung für zufällig gehalten',
    wrongFormula: T`\text{Größe vorher unbekannt} \;\Rightarrow\; \text{zufällig}`,
    why: {
      detailed: 'Auch eine systematische Abweichung kennt man oft nicht, bevor man nach ihr sucht. Zufällig ist eine Abweichung erst, wenn sie von Messung zu Messung unregelmäßig schwankt. Wirkt sie jedes Mal auf dieselbe Weise, ist sie systematisch, auch wenn ihre Größe noch unbekannt ist.',
      short: 'Unbekannt heißt nicht zufällig.',
    },
  },
  {
    id: 'phys-abw-mitteln-hilft',
    course: EINHEITEN,
    name: 'Mitteln gegen eine systematische Abweichung',
    wrongFormula: T`\text{viele Messungen mitteln} \;\Rightarrow\; \text{systematische Abweichung weg}`,
    why: {
      detailed: 'Mitteln gleicht nur aus, was mal nach oben und mal nach unten abweicht. Eine systematische Abweichung steckt in jedem Messwert gleich, also auch im Mittelwert, ganz gleich, wie oft man misst.',
      short: 'Mitteln hilft nicht gegen systematische Abweichungen.',
    },
  },
  {
    id: 'phys-abw-zufall-vermeidbar',
    course: EINHEITEN,
    name: 'Zufällige Abweichung für vermeidbar gehalten',
    wrongFormula: T`\text{sorgfältig messen} \;\Rightarrow\; \text{keine zufällige Abweichung}`,
    why: {
      detailed: 'Zufällige Abweichungen gibt es bei jeder Messung: Hand, Auge, Gerät und Umgebung sind nie ganz gleich. Mit Sorgfalt werden sie kleiner, aber sie verschwinden nie ganz.',
      short: 'Zufällige Abweichungen lassen sich nie ganz vermeiden.',
    },
  },
  {
    id: 'phys-abw-ursache-bekannt',
    course: EINHEITEN,
    name: 'Bekannte Ursache für systematisch gehalten',
    wrongFormula: T`\text{Ursache bekannt} \;\Rightarrow\; \text{systematisch}`,
    why: {
      detailed: 'Auch eine zufällige Abweichung kann eine bekannte Ursache haben, etwa die Reaktion beim Stoppen von Hand. Systematisch ist sie erst, wenn sie bei jeder Messung auf dieselbe Weise wirkt. Schwankt sie mal nach oben, mal nach unten, lässt sie sich trotz bekannter Ursache nicht vorhersagen.',
      short: 'Bekannte Ursache heißt nicht systematisch.',
    },
  },
  {
    id: 'phys-abw-mehr-stellen',
    course: EINHEITEN,
    name: 'Mehr Stellen gegen eine systematische Abweichung',
    wrongFormula: T`0{,}05\,\mathrm{mm} \text{ zu viel} \;\Rightarrow\; \text{auf mehr Stellen ablesen}`,
    why: {
      detailed: 'Mehr Stellen zeigen die Werte feiner, aber eine Verschiebung zeigen sie genauso mit: Jeder Wert bleibt so falsch wie vorher, nur mit mehr Ziffern.',
      short: 'Mehr Stellen beseitigen keine Verschiebung.',
    },
  },
  {
    id: 'phys-abw-werte-streichen',
    course: EINHEITEN,
    name: 'Größten und kleinsten Messwert gestrichen',
    wrongFormula: T`\text{größten und kleinsten Wert streichen}`,
    why: {
      detailed: 'Messwerte darf man nicht streichen, nur weil sie groß oder klein sind: Das verfälscht das Ergebnis, und die Ursache der Abweichung bleibt, wie sie ist. Überlege, was die Abweichung von Messung zu Messung tut.',
      short: 'Messwerte nicht einfach streichen.',
    },
  },
  {
    id: 'phys-abw-korrigieren-zufall',
    course: EINHEITEN,
    name: 'Zufällige Abweichung durch Korrigieren beseitigt',
    wrongFormula: T`\text{alle Werte um denselben Betrag korrigieren}`,
    why: {
      detailed: 'Um einen festen Betrag zu korrigieren hilft nur gegen eine Abweichung, die bei jeder Messung gleich ist. Eine zufällige Abweichung ist bei jeder Messung anders; eine Korrektur verschiebt nur alle Werte, und ihre Streuung bleibt, wie sie ist.',
      short: 'Korrigieren hilft nur gegen systematische Abweichungen.',
    },
  },
  {
    id: 'phys-abw-wirkung-vertauscht',
    course: EINHEITEN,
    name: 'Wirkung von zufälliger und systematischer Abweichung vertauscht',
    wrongFormula: T`\text{systematisch} \;\Rightarrow\; \sigma \text{ größer}`,
    why: {
      detailed: T`Eine systematische Abweichung verschiebt alle Werte gemeinsam und damit den Mittelwert; die Abstände der Werte untereinander bleiben, also auch $\sigma$. Eine zufällige Abweichung lässt die Werte stärker streuen; im Mittelwert gleicht sie sich weitgehend aus.`,
      short: 'Systematisch: Mittelwert verschoben. Zufällig: stärkere Streuung.',
    },
  },
  {
    id: 'phys-abw-sigma-verschoben',
    course: EINHEITEN,
    name: 'Standardabweichung mitverschoben',
    wrongFormula: T`\bar m + 4\,\mathrm{g}, \quad \sigma + 4\,\mathrm{g}`,
    why: {
      detailed: T`$\sigma$ hängt nur davon ab, wie weit die Werte von ihrem eigenen Mittelwert abweichen. Eine Verschiebung ist kein Betrag, den man zu $\sigma$ addiert: Wird jeder Wert verschoben, wandert der Mittelwert mit, und die Abweichungen vom Mittelwert bleiben dieselben.`,
      short: T`$\sigma$ misst nur die Abweichungen vom eigenen Mittelwert.`,
    },
  },
  {
    id: 'phys-abw-heben-sich-auf',
    course: EINHEITEN,
    name: T`Streuung hebt sich in $\sigma$ auf`,
    wrongFormula: T`\sum (x_i - \bar x) = 0 \;\Rightarrow\; \sigma \text{ bleibt gleich}`,
    why: {
      detailed: T`Mit Vorzeichen heben sich die Abweichungen tatsächlich auf, darum quadriert man sie für $\sigma$. Größere Abweichungen nach beiden Seiten ergeben größere Quadrate. Nur im Mittelwert gleichen sie sich weitgehend aus.`,
      short: 'Die Quadrate heben sich nicht auf.',
    },
  },
  {
    id: 'phys-ziel-streuung',
    course: EINHEITEN,
    name: 'Streuung der Treffer falsch gelesen',
    wrongFormula: T`\text{Treffer eng beieinander} \;\Rightarrow\; \text{große zufällige Abweichung}`,
    why: {
      detailed: 'Die zufällige Abweichung zeigt sich daran, wie weit die Treffer **untereinander** auseinanderliegen, nicht daran, wo sie liegen. Schau nur auf die Gruppe: Liegen die Treffer eng beieinander oder weit verstreut?',
      short: 'Zufällig: Wie weit liegen die Treffer untereinander auseinander?',
    },
  },
  {
    id: 'phys-ziel-versatz',
    course: EINHEITEN,
    name: 'Versatz der Treffer falsch gelesen',
    wrongFormula: T`\text{Treffer gemeinsam neben der Mitte} \;\Rightarrow\; \text{keine systematische Abweichung}`,
    why: {
      detailed: 'Die systematische Abweichung zeigt sich am Schwerpunkt der Treffer, also am Mittelwert: Liegt er neben der Mitte, dem wahren Wert, sind alle Treffer gemeinsam verschoben. Wie weit die Treffer untereinander streuen, spielt dafür keine Rolle.',
      short: 'Systematisch: Liegt der Schwerpunkt neben der Mitte?',
    },
  },
  {
    id: 'phys-ziel-vertauscht',
    course: EINHEITEN,
    name: 'Streuung und Versatz verwechselt',
    wrongFormula: T`\text{Treffer weit gestreut} \;\Rightarrow\; \text{systematisch}`,
    why: {
      detailed: 'Beantworte zwei Fragen getrennt. Wie weit liegen die Treffer untereinander auseinander? Das ist die zufällige Abweichung. Wie weit liegt ihr Schwerpunkt von der Mitte? Das ist die systematische. Eine Scheibe kann beides zeigen, nur eins davon oder keins.',
      short: 'Streuung: zufällig. Versatz des Schwerpunkts: systematisch.',
    },
  },
  {
    id: 'phys-anteil-sigma-verwechselt',
    course: EINHEITEN,
    name: T`Anteile von $\sigma$, $2\sigma$ und $3\sigma$ verwechselt`,
    wrongFormula: T`\bar x \pm \sigma:\ 95\,\%`,
    why: {
      detailed: T`Merke die drei Bereiche: In $\bar x \pm \sigma$ liegen etwa 68 % der Messwerte, in $\bar x \pm 2\sigma$ etwa 95 %, in $\bar x \pm 3\sigma$ etwa 99,7 %. Zähle zuerst, wie viele $\sigma$ die Grenzen vom Mittelwert entfernt sind.`,
      short: T`68 % in $\bar x \pm \sigma$, 95 % in $\bar x \pm 2\sigma$, 99,7 % in $\bar x \pm 3\sigma$.`,
    },
  },
  {
    id: 'phys-anteil-gegenteil',
    course: EINHEITEN,
    name: 'Anteil des übrigen Bereichs genommen',
    wrongFormula: T`\bar x - \sigma \text{ bis } \bar x + \sigma:\ 32\,\%`,
    why: {
      detailed: 'Das ist der Anteil des übrigen Bereichs: Gefragter Bereich und Rest ergeben zusammen 100 %. Prüfe, welcher Bereich gefragt ist, und rechne mit seinen Grenzen.',
      short: 'Gefragt ist der Bereich selbst, nicht der Rest.',
    },
  },
  {
    id: 'phys-anteil-nicht-halbiert',
    course: EINHEITEN,
    name: 'Beide Seiten gezählt statt einer',
    wrongFormula: T`\bar x \text{ bis } \bar x + \sigma:\ 68\,\%`,
    why: {
      detailed: 'Die Anteile 68 %, 95 % und 99,7 % gelten für beide Seiten des Mittelwerts zusammen. Die Gauß-Kurve ist symmetrisch, auf einer Seite liegt also nur die Hälfte davon.',
      short: 'Die Kurve ist symmetrisch: Eine Seite ist die Hälfte.',
    },
  },
  {
    id: 'phys-anteil-innen',
    course: EINHEITEN,
    name: T`Nur den Bereich $\bar x \pm k\sigma$ gezählt`,
    wrongFormula: T`\text{über } \bar x + \sigma:\ 68\,\%`,
    why: {
      detailed: T`Der gefragte Bereich ist ein anderer als $\bar x \pm k\sigma$. Setze ihn aus Teilen zusammen: Was außerhalb von $\bar x \pm k\sigma$ liegt, teilt sich gleich auf beide Ränder auf, und jede Hälfte der Kurve bis zum Mittelwert enthält 50 %.`,
      short: 'Setze den gefragten Bereich aus Teilen zusammen.',
    },
  },
  {
    id: 'phys-anteil-ab-mitte',
    course: EINHEITEN,
    name: 'Nur ab dem Mittelwert gezählt',
    wrongFormula: T`\text{unter } \bar x + \sigma:\ 34\,\%`,
    why: {
      detailed: 'Der Bereich beginnt nicht beim Mittelwert. Zähle nur, was er wirklich umfasst: Reicht er über den Mittelwert hinaus, gehört der Teil auf der anderen Seite dazu (eine ganze Hälfte sind 50 %); liegt er ganz auf einer Seite, fällt der Teil zwischen Mittelwert und innerer Grenze weg.',
      short: 'Zähle genau die Teile, die der Bereich umfasst.',
    },
  },
  {
    id: 'phys-anteil-einseitig',
    course: EINHEITEN,
    name: 'Bereich nur auf einer Seite des Mittelwerts',
    wrongFormula: T`95\,\%:\ \bar x \text{ bis } \bar x + 2\sigma`,
    why: {
      detailed: T`Die 68 %, 95 % und 99,7 % liegen auf beiden Seiten des Mittelwerts zusammen. Der Bereich reicht darum gleich weit nach unten wie nach oben: von $\bar x - k\sigma$ bis $\bar x + k\sigma$.`,
      short: 'Der Bereich liegt symmetrisch um den Mittelwert.',
    },
  },
  {
    id: 'phys-anteil-symmetrisch',
    course: EINHEITEN,
    name: 'Ungleich weite Grenzen wie gleich weite behandelt',
    wrongFormula: T`\bar x - \sigma \text{ bis } \bar x + 2\sigma:\ 95\,\%`,
    why: {
      detailed: 'Die Grenzen liegen verschieden weit vom Mittelwert entfernt. Teile den Bereich am Mittelwert: Jede Seite bekommt die Hälfte des Anteils für ihren eigenen Abstand, dann addierst du beide.',
      short: 'Am Mittelwert teilen, jede Seite für sich.',
    },
  },
  {
    id: 'phys-anzahl-prozent',
    course: EINHEITEN,
    name: 'Prozentzahl als Anzahl genommen',
    wrongFormula: T`16\,\% \text{ von } 400 \;\Rightarrow\; 16`,
    why: {
      detailed: 'Ein Anteil in Prozent ist noch keine Anzahl. Die Anzahl ist der Anteil mal die Zahl aller Messwerte: Prozentzahl durch 100, mal die Anzahl aller Werte.',
      short: 'Anzahl = Anteil mal Zahl aller Messwerte.',
    },
  },
  {
    id: 'phys-gauss-hoehe',
    course: EINHEITEN,
    name: 'Höhere Kurve für die mit mehr Streuung gehalten',
    wrongFormula: T`\text{höhere Kurve} \;\Rightarrow\; \text{größere Streuung}`,
    why: {
      detailed: 'Beide Kurven beschreiben gleich viele Messwerte, die Fläche darunter ist gleich. Streuen die Werte stärker, verteilt sich diese Fläche über einen breiteren Bereich, und die Kurve wird flacher. Die Streuung liest du an der Breite ab, nicht an der Höhe.',
      short: 'Mehr Streuung: breiter und flacher.',
    },
  },
  {
    id: 'phys-gauss-gleich',
    course: EINHEITEN,
    name: 'Gleich viele Messwerte für gleiche Streuung gehalten',
    wrongFormula: T`n_A = n_B \;\Rightarrow\; \sigma_A = \sigma_B`,
    why: {
      detailed: 'Die Zahl der Messwerte steckt in der Fläche unter der Kurve, die Streuung in ihrer Breite. Gleich viele Messwerte können ganz verschieden stark streuen.',
      short: 'Fläche: Zahl der Werte. Breite: Streuung.',
    },
  },
  {
    id: 'phys-gauss-nicht-ablesbar',
    course: EINHEITEN,
    name: 'Streuung für nicht ablesbar gehalten',
    wrongFormula: T`\text{ohne Zahlen} \;\Rightarrow\; \text{Streuung nicht ablesbar}`,
    why: {
      detailed: T`Die Breite der Gauß-Kurve zeigt die Streuung: Ihre Wendepunkte liegen bei $\bar x - \sigma$ und $\bar x + \sigma$. Welche von zwei Kurven breiter ist, siehst du ohne Rechnung.`,
      short: T`Die Breite der Kurve zeigt $\sigma$.`,
    },
  },
  {
    id: 'phys-gauss-lage',
    course: EINHEITEN,
    name: 'Systematische Abweichung nicht an der Lage abgelesen',
    wrongFormula: T`\text{Maximum beim wahren Wert} \;\Rightarrow\; \text{systematisch}`,
    why: {
      detailed: 'Eine systematische Abweichung verschiebt den Mittelwert und damit das Maximum der Kurve. Vergleiche, wo das Maximum jeder Kurve liegt und wo der wahre Wert. Breite und Höhe zeigen nur die zufällige Streuung.',
      short: 'Systematisch: Maximum neben dem wahren Wert.',
    },
  },
  {
    id: 'phys-gauss-breite-systematisch',
    course: EINHEITEN,
    name: 'Breite für eine systematische Abweichung gehalten',
    wrongFormula: T`\text{breite Kurve} \;\Rightarrow\; \text{systematische Abweichung}`,
    why: {
      detailed: 'Die Breite einer Kurve zeigt, wie stark die Werte zufällig streuen. Eine systematische Abweichung erkennst du nur daran, dass das Maximum neben dem wahren Wert liegt; eine Kurve kann breit sein und trotzdem genau beim wahren Wert liegen.',
      short: 'Breite: zufällig. Lage: systematisch.',
    },
  },
  {
    id: 'phys-sys-vorzeichen',
    course: EINHEITEN,
    name: 'Systematische Abweichung mit falschem Vorzeichen',
    wrongFormula: T`t_\mathrm{w} - \bar t`,
    why: {
      detailed: 'Die systematische Abweichung ist Mittelwert minus wahrer Wert: positiv, wenn das Gerät im Mittel zu viel anzeigt, negativ, wenn es zu wenig anzeigt. Prüfe am Bild, auf welcher Seite des wahren Werts das Maximum liegt.',
      short: 'Abweichung = Mittelwert minus wahrer Wert.',
    },
  },
  {
    id: 'phys-sys-streuung',
    course: EINHEITEN,
    name: 'Streuung als systematische Abweichung genommen',
    wrongFormula: T`\sigma_A \text{ als systematische Abweichung}`,
    why: {
      detailed: 'Wie breit die Kurve ist, zeigt die zufällige Streuung. Die systematische Abweichung ist der Abstand des Maximums, also des Mittelwerts, vom wahren Wert.',
      short: 'Systematisch: Abstand des Maximums vom wahren Wert.',
    },
  },
  // ---------------------------------------------------------------- Skalare und Vektoren (Schritt 1b-3)
  {
    id: 'phys-vek-vorzeichen',
    course: EINHEITEN,
    name: 'Westen oder Süden ohne Minus gezählt',
    wrongFormula: T`3{,}0\,\mathrm{km} \text{ nach Osten}, 1{,}0\,\mathrm{km} \text{ nach Westen}\colon\ s_x = 4{,}0\,\mathrm{km}`,
    why: {
      detailed: T`Osten ist $+x$, Norden ist $+y$. Eine Teilstrecke nach Westen hat darum eine negative $x$-Komponente, eine nach Süden eine negative $y$-Komponente. Wer alle Teilstrecken positiv zählt, tut so, als ginge es nur nach Osten und Norden. Schreibe zu jeder Teilstrecke das Vorzeichen dazu, bevor du je Achse addierst.`,
      short: T`Westen: $-x$, Süden: $-y$.`,
    },
  },
  {
    id: 'phys-vek-achsen-vertauscht',
    course: EINHEITEN,
    name: 'Norden als x-Komponente geschrieben',
    wrongFormula: T`3{,}0\,\mathrm{km} \text{ nach Osten}, 4{,}0\,\mathrm{km} \text{ nach Norden}\colon\ \vec s = \begin{pmatrix} 4{,}0 \\ 3{,}0 \end{pmatrix}\mathrm{km}`,
    why: {
      detailed: T`In der Spalte steht oben die $x$-Komponente (Osten und Westen), unten die $y$-Komponente (Norden und Süden). Vertauscht zeigt der Pfeil in eine ganz andere Richtung. Ordne jede Teilstrecke zuerst ihrer Achse zu.`,
      short: T`Oben $x$ (Osten), unten $y$ (Norden).`,
    },
  },
  {
    id: 'phys-vek-gegenrichtung',
    course: EINHEITEN,
    name: 'Verschiebung vom Ziel zum Start gerechnet',
    wrongFormula: T`\vec s = \begin{pmatrix} -3{,}0 \\ -4{,}0 \end{pmatrix}\mathrm{km} \text{ statt } \begin{pmatrix} 3{,}0 \\ 4{,}0 \end{pmatrix}\mathrm{km}`,
    why: {
      detailed: T`Die Verschiebung zeigt vom Start zum Ziel, also in die Richtung, in die man gegangen ist. Mit beiden Vorzeichen umgedreht beschreibt der Pfeil den Weg zurück. Prüfe an einer Teilstrecke: Geht sie nach Osten, muss sie in der Summe mit Plus stehen.`,
      short: 'Die Verschiebung zeigt vom Start zum Ziel.',
    },
  },
  {
    id: 'phys-vek-sin-cos',
    course: EINHEITEN,
    name: 'sin und cos vertauscht (Winkel von der anderen Achse aus gelesen)',
    wrongFormula: T`5{,}0\,\mathrm{km}, 30^\circ \text{ östlich von Norden}\colon\ s_x = 5{,}0\,\mathrm{km} \cdot \cos 30^\circ`,
    why: {
      detailed: T`Der Kosinus gehört zur Komponente **entlang** der Richtung, von der aus der Winkel gemessen wird, der Sinus zur Komponente senkrecht dazu. Bei „$30^\circ$ östlich von Norden“ liegt der Winkel an der Nord-Richtung, bei „$30^\circ$ nördlich von Osten“ an der Ost-Richtung. Zeichne die Bezugsrichtung und den Winkel ein, bevor du rechnest.`,
      short: 'Kosinus an der Bezugsrichtung, Sinus senkrecht dazu.',
    },
  },
  {
    id: 'phys-vek-gleiche-funktion',
    course: EINHEITEN,
    name: 'Für beide Komponenten dieselbe Winkelfunktion',
    wrongFormula: T`s_x = s \cos\alpha, \quad s_y = s \cos\alpha`,
    why: {
      detailed: T`Die beiden Komponenten sind die Katheten eines rechtwinkligen Dreiecks mit der Teilstrecke als Hypotenuse. Die Kathete am Winkel ist $s \cos\alpha$, die gegenüber $s \sin\alpha$. Mit derselben Funktion für beide wäre der Pfeil nur bei $45^\circ$ richtig.`,
      short: T`Eine Komponente mit $\cos$, die andere mit $\sin$.`,
    },
  },
  {
    id: 'phys-vek-betraege-addiert',
    course: EINHEITEN,
    name: 'Beträge der Teilstrecken addiert (Weg statt Verschiebung)',
    wrongFormula: T`3{,}0\,\mathrm{km} \text{ nach Osten}, 4{,}0\,\mathrm{km} \text{ nach Norden}\colon\ |\vec s| = 7{,}0\,\mathrm{km}`,
    why: {
      detailed: T`Die Längen der Teilstrecken zusammen sind der **Weg**. Die Verschiebung ist die gerade Verbindung vom Start zum Ende; sie ist kürzer, sobald die Teilstrecken nicht alle in dieselbe Richtung zeigen. Vektoren addiert man komponentenweise, erst dann kommt der Betrag.`,
      short: 'Erst die Komponenten addieren, dann den Betrag bilden.',
    },
  },
  {
    id: 'phys-vek-komponenten-addiert',
    course: EINHEITEN,
    name: 'Komponenten addiert statt Pythagoras',
    wrongFormula: T`|\vec s| = |s_x| + |s_y|`,
    why: {
      detailed: T`$s_x$ und $s_y$ stehen senkrecht aufeinander, der Vektor ist die Hypotenuse des Dreiecks aus beiden. Seine Länge kommt aus dem Satz des Pythagoras: $|\vec s| = \sqrt{s_x^2 + s_y^2}$. Die Summe der Komponenten wäre der Umweg erst nach Osten, dann nach Norden.`,
      short: T`$|\vec s| = \sqrt{s_x^2 + s_y^2}$.`,
    },
  },
  {
    id: 'phys-vek-wurzel-vergessen',
    course: EINHEITEN,
    name: 'Wurzel beim Betrag vergessen',
    wrongFormula: T`|\vec s| = s_x^2 + s_y^2`,
    why: {
      detailed: T`$s_x^2 + s_y^2$ ist das **Quadrat** des Betrags, es hätte sogar die Einheit $\mathrm{km^2}$. Erst die Wurzel daraus ist die Länge des Pfeils. Prüfe die Größenordnung: Der Betrag ist nie größer als $|s_x| + |s_y|$.`,
      short: T`Zum Schluss die Wurzel ziehen.`,
    },
  },
  {
    id: 'phys-vek-pythagoras-minus',
    course: EINHEITEN,
    name: 'Minus statt Plus unter der Wurzel',
    wrongFormula: T`|\vec s| = \sqrt{|s_x^2 - s_y^2|}`,
    why: {
      detailed: T`Gesucht ist die Hypotenuse, die längste Seite des Dreiecks aus $s_x$ und $s_y$: $|\vec s| = \sqrt{s_x^2 + s_y^2}$. Mit Minus rechnet man eine Kathete aus Hypotenuse und anderer Kathete aus. Der Betrag muss größer sein als jede einzelne Komponente.`,
      short: 'Hypotenuse: beide Quadrate addieren.',
    },
  },
  {
    id: 'phys-vek-quadrant',
    course: EINHEITEN,
    name: 'Quadrant übersehen',
    wrongFormula: T`\arctan\frac{4{,}0}{-3{,}0} = -53{,}1^\circ\colon\ 53{,}1^\circ \text{ südlich von Osten}`,
    why: {
      detailed: T`Der Taschenrechner gibt mit $\arctan$ nur Winkel zwischen $-90^\circ$ und $90^\circ$, also immer eine Richtung mit Anteil nach Osten. Zeigt der Vektor nach Westen ($s_x < 0$), liegt er auf der anderen Seite. Lies die Himmelsrichtung an den Vorzeichen von $s_x$ und $s_y$ ab und miss den Winkel von dort.`,
      short: 'Den Quadranten an den Vorzeichen der Komponenten ablesen.',
    },
  },
  {
    id: 'phys-vek-winkel-achse',
    course: EINHEITEN,
    name: 'Winkel gegen die falsche Achse',
    wrongFormula: T`\tan\alpha = \frac{|s_x|}{|s_y|}`,
    why: {
      detailed: T`$\tan\alpha = \frac{|s_y|}{|s_x|}$ gibt den Winkel gegen die Ost-West-Linie. Mit dem Kehrwert erhältst du den Winkel gegen die Nord-Süd-Linie, also von der anderen Linie aus gemessen. Zeichne ein, von welcher Linie aus du misst, und welche Komponente dem Winkel gegenüberliegt.`,
      short: T`Gegen die Ost-West-Linie: $\tan\alpha = \frac{|s_y|}{|s_x|}$.`,
    },
  },
  {
    id: 'phys-vek-rueckweg-ohne-minus',
    course: EINHEITEN,
    name: 'Rückweg ohne Minus',
    wrongFormula: T`\vec r = \vec s \text{ statt } \vec r = -\vec s`,
    why: {
      detailed: T`Der Rückweg führt vom Ende zum Start, also genau entgegen der Gesamtverschiebung: $\vec r = -\vec s$. Beide Komponenten wechseln ihr Vorzeichen, der Betrag bleibt gleich.`,
      short: T`Rückweg: $\vec r = -\vec s$.`,
    },
  },
  {
    id: 'phys-vek-rueckweg-halb',
    course: EINHEITEN,
    name: 'Minus nur an einer Komponente',
    wrongFormula: T`\vec r = \begin{pmatrix} -s_x \\ s_y \end{pmatrix}`,
    why: {
      detailed: T`Ein Minus vor dem Vektor gilt für jede Komponente. Dreht man nur eine um, zeigt der Pfeil nicht zurück zum Start, sondern zu einem gespiegelten Punkt.`,
      short: 'Das Minus gilt für beide Komponenten.',
    },
  },
  {
    id: 'phys-vek-differenz-addiert',
    course: EINHEITEN,
    name: 'Fehlende Verschiebung addiert statt abgezogen',
    wrongFormula: T`\vec s_2 = \vec s + \vec s_1`,
    why: {
      detailed: T`Hintereinander gesetzt ergeben die Teilstrecken das Ganze: $\vec s_1 + \vec s_2 = \vec s$. Nach $\vec s_2$ umgestellt wird $\vec s_1$ abgezogen. Prüfe: Die bekannte Teilstrecke plus die gefundene muss genau zum Ziel führen.`,
      short: T`$\vec s_1 + \vec s_2 = \vec s$ nach $\vec s_2$ umstellen.`,
    },
  },
  {
    id: 'phys-vek-differenz-vertauscht',
    course: EINHEITEN,
    name: 'Differenz falsch herum (vom Ziel zurück)',
    wrongFormula: T`\vec s_2 = \vec s_1 - \vec s`,
    why: {
      detailed: T`Der fehlende Pfeil beginnt dort, wo die bekannten Teilstrecken enden, und zeigt zum Ziel: Ziel minus Ende der Kette. Falsch herum zeigt er vom Ziel weg, genau entgegengesetzt.`,
      short: 'Ziel minus Bekanntes, nicht umgekehrt.',
    },
  },
  {
    id: 'phys-vek-betraege-abgezogen',
    course: EINHEITEN,
    name: 'Beträge abgezogen',
    wrongFormula: T`|\vec s_2| = |\vec s| - |\vec s_1|`,
    why: {
      detailed: T`Beträge darf man nur abziehen, wenn alle Pfeile auf einer Linie in dieselbe Richtung zeigen. Sonst rechnet man mit den Komponenten: erst den fehlenden Vektor komponentenweise, dann seinen Betrag.`,
      short: 'Mit Komponenten rechnen, nicht mit Beträgen.',
    },
  },
  {
    id: 'phys-weg-als-verschiebung',
    course: EINHEITEN,
    name: 'Weg gleich dem Betrag der Verschiebung gesetzt',
    wrongFormula: T`12{,}0\,\mathrm{km} \text{ nach Osten}, 5{,}0\,\mathrm{km} \text{ zurück}\colon\ \text{Weg} = 7{,}0\,\mathrm{km}`,
    why: {
      detailed: T`Der Weg zählt jedes Stück der Bahn voll, auch die Stücke zurück und um Ecken. Die Verschiebung misst nur die gerade Verbindung vom Start zum Ende. Gleich sind beide nur, wenn es die ganze Zeit geradeaus in eine Richtung geht.`,
      short: 'Der Weg zählt jede Teilstrecke voll.',
    },
  },
  {
    id: 'phys-weg-rueckweg-vergessen',
    course: EINHEITEN,
    name: 'Rückweg beim Weg nicht mitgezählt',
    wrongFormula: T`12{,}0\,\mathrm{km} \text{ hin}, 5{,}0\,\mathrm{km} \text{ zurück}\colon\ \text{Weg} = 12{,}0\,\mathrm{km}`,
    why: {
      detailed: 'Auch die Strecke zurück wird gefahren, gelaufen oder geflogen und gehört zum Weg. Der Weg ist die Summe aller Teilstrecken, ganz gleich, in welche Richtung sie zeigen.',
      short: 'Zum Weg gehören auch die Strecken zurück.',
    },
  },
  {
    id: 'phys-weg-rueckweg-abgezogen',
    course: EINHEITEN,
    name: 'Rückwege vom Weg abgezogen',
    wrongFormula: T`\text{Weg} = |s_x| + |s_y|`,
    why: {
      detailed: T`Wer die Strecken zurück abzieht, rechnet mit Vorzeichen, also mit Komponenten der Verschiebung. Der Weg ist ein Skalar ohne Richtung: Jede Teilstrecke zählt mit ihrer vollen Länge.`,
      short: 'Beim Weg wird nichts abgezogen.',
    },
  },
  {
    id: 'phys-vek-richtung-letzte',
    course: EINHEITEN,
    name: 'Richtung der letzten Teilstrecke genommen',
    wrongFormula: T`12{,}0\,\mathrm{km} \text{ nach Osten}, 5{,}0\,\mathrm{km} \text{ nach Westen}\colon\ \vec s \text{ nach Westen}`,
    why: {
      detailed: 'Die Verschiebung zeigt vom Start zum Ende, nicht in die Richtung, in die man zuletzt gegangen ist. Addiere die Teilstrecken mit Vorzeichen und lies die Richtung am Vorzeichen der Summe ab.',
      short: 'Richtung: vom Start zum Ende.',
    },
  },
  {
    id: 'phys-vek-nur-letzte',
    course: EINHEITEN,
    name: 'Nur die letzte Teilstrecke als Verschiebung',
    wrongFormula: T`\vec s = \vec s_2`,
    why: {
      detailed: 'Die Verschiebung beginnt am Start, nicht dort, wo die letzte Teilstrecke beginnt. Alle Teilstrecken gehören dazu: Hintereinander gesetzt führen sie vom Start zum Ende.',
      short: 'Alle Teilstrecken zählen, vom Start an.',
    },
  },
  {
    id: 'phys-weg-umfang-pi-r',
    course: EINHEITEN,
    name: T`Umfang als $\pi r$ statt $2\pi r$`,
    wrongFormula: T`U = \pi r`,
    why: {
      detailed: T`Der Umfang eines Kreises ist $2\pi r$ oder $\pi d$; mit $\pi r$ fehlt der Faktor 2. Der Weg auf einem Stück der Bahn ist der passende Anteil des ganzen Umfangs.`,
      short: T`Umfang: $2\pi r$.`,
    },
  },
  {
    id: 'phys-weg-ganze-runde',
    course: EINHEITEN,
    name: 'Ganzer Umfang statt des Bogens',
    wrongFormula: T`\text{Viertelrunde}\colon\ \text{Weg} = 2\pi r`,
    why: {
      detailed: T`$2\pi r$ ist der Weg für eine ganze Runde. Für ein Stück der Runde zählt nur sein Anteil am Umfang. Mit dem Winkel im Bogenmaß: $\text{Weg} = \varphi \cdot r$.`,
      short: 'Nur den Anteil der Runde nehmen.',
    },
  },
  {
    id: 'phys-weg-grad',
    course: EINHEITEN,
    name: 'Bogen mit dem Winkel in Grad gerechnet',
    wrongFormula: T`\varphi = 90^\circ\colon\ \text{Weg} = 90 \cdot r`,
    why: {
      detailed: T`Die Formel $\text{Weg} = \varphi \cdot r$ gilt nur mit dem Winkel im Bogenmaß. Eine ganze Runde sind $2\pi$, nicht 360. Rechne den Winkel erst um oder nimm den Anteil am Umfang $2\pi r$.`,
      short: T`$\varphi \cdot r$ nur im Bogenmaß.`,
    },
  },
  {
    id: 'phys-weg-radius',
    course: EINHEITEN,
    name: 'Radius als Verschiebung genommen',
    wrongFormula: T`|\vec s| = r`,
    why: {
      detailed: 'Der Radius verbindet den Mittelpunkt mit dem Körper. Die Verschiebung verbindet aber zwei Punkte auf dem Kreis, den Start und das Ende. Sie hängt davon ab, wie weit der Körper gekommen ist.',
      short: 'Verschiebung: vom Start zum Ende auf dem Kreis.',
    },
  },
  {
    id: 'phys-weg-durchmesser',
    course: EINHEITEN,
    name: 'Durchmesser als Verschiebung genommen',
    wrongFormula: T`|\vec s| = 2r`,
    why: {
      detailed: T`Den Durchmesser $2r$ erreicht die Verschiebung nur, wenn der Körper genau gegenüber vom Start steht. Prüfe im Bild, wo das Ende liegt, und rechne die Sehne zu genau diesem Winkel aus.`,
      short: 'Der Durchmesser gilt nur genau gegenüber vom Start.',
    },
  },
  // ---------------------------------------------------------------- Bewegungen: gleichförmig (Schritt 2a-1)
  {
    id: 'phys-bew-kehrwert',
    course: BEWEGUNG,
    name: 'Formel falsch herum umgestellt (Kehrwert)',
    wrongFormula: T`s = v \cdot t\colon\ t = \frac{v}{s}`,
    why: {
      detailed: T`Prüfe die Einheit: Der Kehrwert hat auch die Einheit umgedreht, etwa $\frac{\mathrm{m/s}}{\mathrm{m}} = \frac{1}{\mathrm{s}}$ statt einer Zeit oder $\frac{\mathrm{s}}{\mathrm{m}}$ statt einer Geschwindigkeit. Beim Umstellen teilt man beide Seiten durch die Größe, die beim Gesuchten als Faktor steht; was gegeben ist, rutscht dabei nicht von selbst nach oben.`,
      short: 'Einheit prüfen: Der Kehrwert hat die umgedrehte Einheit.',
    },
  },
  {
    id: 'phys-bew-mal-statt-geteilt',
    course: BEWEGUNG,
    name: 'Mal und geteilt verwechselt',
    wrongFormula: T`s = v \cdot t\colon\ t = s \cdot v`,
    why: {
      detailed: T`Steht die gesuchte Größe als Faktor in einem Produkt, teilt man durch den anderen Faktor; steht sie im Nenner, nimmt man mal. Die Einheit verrät den Fehler: $\mathrm{m} \cdot \mathrm{\frac{m}{s}} = \mathrm{\frac{m^2}{s}}$ ist weder eine Zeit noch eine Länge.`,
      short: 'Einheit prüfen: Mal und geteilt geben verschiedene Einheiten.',
    },
  },
  {
    id: 'phys-bew-formel-beschleunigt',
    course: BEWEGUNG,
    name: 'Formel mit Beschleunigung bei gleichbleibender Geschwindigkeit',
    wrongFormula: T`s = \frac{1}{2}\,a\,t^2`,
    why: {
      detailed: T`Gleichförmig heißt: Die Geschwindigkeit bleibt nach Betrag und Richtung gleich, die Beschleunigung ist $a = 0$. Formeln mit $a$ gehören zum Beschleunigen und Bremsen. Hier passen sie nicht: Mit $a = 0$ käme zum Beispiel $s = 0$ heraus, obwohl der Körper fährt.`,
      short: T`Gleichförmig: $a = 0$, keine Formel mit Beschleunigung.`,
    },
  },
  {
    id: 'phys-bew-nicht-umgerechnet',
    course: BEWEGUNG,
    name: 'Einheiten vor dem Einsetzen nicht angeglichen',
    wrongFormula: T`t = \frac{850\,\mathrm{m}}{72\,\mathrm{km/h}} \approx 11{,}8\,\mathrm{s}`,
    why: {
      detailed: T`Erst alle Angaben in SI-Einheiten umrechnen (Meter, Sekunden, Meter pro Sekunde), dann einsetzen. Mit gemischten Einheiten wie Meter und Kilometer pro Stunde kürzen sich die Einheiten nicht, und die Zahl liegt um einen Faktor wie 3,6, 60 oder 1000 daneben.`,
      short: 'Vor dem Einsetzen alles in SI-Einheiten.',
    },
  },
  {
    id: 'phys-bew-kmh-mal',
    course: BEWEGUNG,
    name: T`$\mathrm{km/h}$ mal 3,6 statt durch 3,6`,
    wrongFormula: T`72\,\mathrm{km/h} = 259\,\mathrm{m/s}`,
    why: {
      detailed: T`Es gilt $1\,\mathrm{m/s} = 3{,}6\,\mathrm{km/h}$: Ein Meter pro Sekunde ist schneller als ein Kilometer pro Stunde. In der schnelleren Einheit braucht dieselbe Geschwindigkeit eine kleinere Zahl, darum teilt man von $\mathrm{km/h}$ nach $\mathrm{m/s}$ durch 3,6. Von $\mathrm{m/s}$ nach $\mathrm{km/h}$ nimmt man mal 3,6.`,
      short: T`Von $\mathrm{km/h}$ nach $\mathrm{m/s}$ wird die Zahl kleiner: durch 3,6.`,
    },
  },
  {
    id: 'phys-bew-einheit-ergebnis',
    course: BEWEGUNG,
    name: 'Einheit des Ergebnisses falsch gelesen',
    wrongFormula: T`t = \frac{21\,\mathrm{km}}{84\,\mathrm{km/h}} = 0{,}25\,\mathrm{min}`,
    why: {
      detailed: T`Die Einheiten rechnet man mit wie die Zahlen. Kürze sie im Bruch: Was übrig bleibt, ist die Einheit des Ergebnisses. Eine Zahl wechselt ihre Einheit nur mit einem Umrechnungsfaktor, nie von selbst.`,
      short: 'Einheiten mitrechnen und kürzen.',
    },
  },
  {
    id: 'phys-bew-vorzeichen',
    course: BEWEGUNG,
    name: 'Vorzeichen der Geschwindigkeit nicht nach der Achse gesetzt',
    wrongFormula: T`\text{gegen die Achse: } x(t) = 142\,\mathrm{km} + 84\,\mathrm{\tfrac{km}{h}} \cdot t`,
    why: {
      detailed: T`Auf einer Achse zählt die Richtung: In Richtung der Achse ist $v$ positiv, gegen die Achse negativ. Fährt der Körper gegen die Achse, wird sein Ort mit der Zeit kleiner. Lege zuerst fest, wohin die Achse zeigt, und vergleiche damit die Fahrtrichtung.`,
      short: T`Gegen die Achse ist $v$ negativ.`,
    },
  },
  {
    id: 'phys-bew-startort',
    course: BEWEGUNG,
    name: T`Startort $x_0$ vergessen`,
    wrongFormula: T`x(t) = -84\,\mathrm{\tfrac{km}{h}} \cdot t`,
    why: {
      detailed: T`In $x(t) = x_0 + v\,t$ steht der Körper zur Zeit $t = 0$ am Startort $x_0$, nicht im Nullpunkt der Achse. Nur wenn er im Nullpunkt startet, fällt $x_0$ weg.`,
      short: T`Bei $t = 0$ ist der Körper am Startort $x_0$.`,
    },
  },
  {
    id: 'phys-bew-startzeit',
    course: BEWEGUNG,
    name: T`Startzeit übersehen: Uhrzeit statt Zeitspanne eingesetzt`,
    wrongFormula: T`10{:}57\ \text{Uhr}\colon\ t = 10{,}95\,\mathrm{h}`,
    why: {
      detailed: T`In $x(t) = x_0 + v\,t$ zählt $t$ ab dem Zeitpunkt, an dem der Körper bei $x_0$ ist. Eingesetzt wird darum die Zeitspanne seit diesem Zeitpunkt: Ende minus Start. Die Uhrzeit allein misst die Zeit seit Mitternacht.`,
      short: 'Die Zeit zählt ab dem Start, nicht ab Mitternacht.',
    },
  },
  {
    id: 'phys-bew-ort-statt-verschiebung',
    course: BEWEGUNG,
    name: 'Ort statt Verschiebung genommen',
    wrongFormula: T`\Delta x = x_2`,
    why: {
      detailed: T`Die Verschiebung ist die Änderung des Orts: $\Delta x = x_2 - x_1$, Ende minus Anfang. Der Ort allein hängt davon ab, wo der Nullpunkt der Achse liegt; die Verschiebung nicht.`,
      short: T`$\Delta x = x_2 - x_1$.`,
    },
  },
  {
    id: 'phys-bew-differenz-vertauscht',
    course: BEWEGUNG,
    name: 'Verschiebung als Anfang minus Ende',
    wrongFormula: T`\Delta x = x_1 - x_2`,
    why: {
      detailed: T`Das Zeichen $\Delta$ heißt immer „Ende minus Anfang“. Andersherum kippt das Vorzeichen und damit die Richtung: Aus einer Fahrt gegen die Achse wird eine Fahrt in Richtung der Achse.`,
      short: 'Ende minus Anfang.',
    },
  },
  {
    id: 'phys-bew-rueckweg-vergessen',
    course: BEWEGUNG,
    name: 'Umkehrpunkt statt Ende: Rückweg bei der Verschiebung vergessen',
    wrongFormula: T`11\,\mathrm{m} \text{ hin}, 11\,\mathrm{m} \text{ zurück}\colon\ \Delta x = 11\,\mathrm{m}`,
    why: {
      detailed: 'Die Verschiebung reicht vom Start bis zum Ende, nicht bis zum Umkehrpunkt. Nach dem Umkehren geht es gegen die Achse zurück, und dieser Teil zählt mit dem anderen Vorzeichen.',
      short: 'Die Verschiebung reicht bis zum Ende, nicht bis zum Umkehrpunkt.',
    },
  },
  {
    id: 'phys-bew-mittel-der-geschwindigkeiten',
    course: BEWEGUNG,
    name: 'Mittelwert der Geschwindigkeiten statt Verschiebung durch Zeit',
    wrongFormula: T`\bar v = \frac{v_1 + v_2}{2}`,
    why: {
      detailed: T`Die mittlere Geschwindigkeit ist Verschiebung durch Gesamtzeit: $\bar v = \frac{\Delta x}{\Delta t}$. Der einfache Mittelwert der Geschwindigkeiten stimmt nur, wenn alle Abschnitte gleich lange dauern. Meist dauert der langsame Abschnitt länger und zählt darum mehr.`,
      short: T`$\bar v = \frac{\Delta x}{\Delta t}$, nicht der Mittelwert der Geschwindigkeiten.`,
    },
  },
  {
    id: 'phys-bew-wartezeit',
    course: BEWEGUNG,
    name: 'Pause nicht mitgezählt',
    wrongFormula: T`\Delta t = t_1 + t_2 \text{ ohne die Pause}`,
    why: {
      detailed: 'Die Gesamtzeit läuft auch während einer Pause weiter. Die Pause zählt mit, obwohl der Körper dabei nicht vorankommt; darum ist die mittlere Geschwindigkeit mit Pause kleiner als ohne.',
      short: 'Die Pause gehört zur Gesamtzeit.',
    },
  },
  {
    id: 'phys-bew-weg-statt-verschiebung',
    course: BEWEGUNG,
    name: 'Weg statt Verschiebung durch die Zeit geteilt',
    wrongFormula: T`\bar v = \frac{s_1 + s_2}{\Delta t} \text{ bei Hin- und Rückweg}`,
    why: {
      detailed: T`Die mittlere Geschwindigkeit ist ein Vektor: Verschiebung durch Zeit. Was zurückgefahren wird, zieht man ab, und das Vorzeichen sagt die Richtung. Weg durch Zeit ist das mittlere Tempo, ein Skalar.`,
      short: 'Mittlere Geschwindigkeit: Verschiebung durch Zeit.',
    },
  },
  {
    id: 'phys-bew-verschiebung-statt-weg',
    course: BEWEGUNG,
    name: 'Verschiebung statt Weg fürs mittlere Tempo',
    wrongFormula: T`\text{Tempo} = \frac{|\Delta x|}{\Delta t} \text{ bei Hin- und Rückweg}`,
    why: {
      detailed: 'Das mittlere Tempo ist Weg durch Zeit: Jeder Abschnitt zählt voll, auch der Rückweg. Die Verschiebung misst nur die gerade Verbindung vom Start zum Ende.',
      short: 'Mittleres Tempo: Weg durch Zeit.',
    },
  },
  {
    id: 'phys-bew-restzeit',
    course: BEWEGUNG,
    name: 'Gesamtzeit statt Restzeit',
    wrongFormula: T`v_2 = \frac{s_2}{t_\mathrm{ges}}`,
    why: {
      detailed: T`Für den Rest der Strecke bleibt nur die Zeit, die nach dem ersten Teil (und einer Pause) übrig ist: $t_2 = t_\mathrm{ges} - t_1$. Die ganze Zeit ist schon zum Teil verbraucht.`,
      short: 'Für den Rest bleibt nur die Restzeit.',
    },
  },
  {
    id: 'phys-bew-ganze-strecke',
    course: BEWEGUNG,
    name: 'Ganze Strecke statt Reststrecke',
    wrongFormula: T`v_2 = \frac{s}{t_2}`,
    why: {
      detailed: T`In der Restzeit muss nur noch der Rest der Strecke geschafft werden: $s_2 = s - s_1$. Den ersten Teil hat der Körper schon hinter sich.`,
      short: 'In der Restzeit nur noch der Rest der Strecke.',
    },
  },
  // ---------------------------------------------------------------- Beschleunigen und Bremsen (Schritt 2a-2)
  {
    id: 'phys-bew-halb-vergessen',
    course: BEWEGUNG,
    name: T`Faktor $\frac{1}{2}$ bzw. $2$ vergessen`,
    wrongFormula: T`s = a\,t^2 \text{ statt } s = \frac{1}{2}\,a\,t^2`,
    why: {
      detailed: T`Aus dem Stand wächst die Geschwindigkeit gleichmäßig von $0$ an; im Mittel ist der Körper nur halb so schnell wie am Ende. Die Fläche unter der schrägen $v$-$t$-Geraden ist ein Dreieck, kein Rechteck. Darum steckt in den Formeln der beschleunigten Bewegung ein Faktor $\frac{1}{2}$ oder $2$; prüfe, wo er hingehört.`,
      short: T`Die Fläche unter der $v$-$t$-Geraden ist ein Dreieck.`,
    },
  },
  {
    id: 'phys-bew-quadrat-vergessen',
    course: BEWEGUNG,
    name: 'Quadrat vergessen',
    wrongFormula: T`s = \frac{1}{2}\,a\,t \text{ statt } s = \frac{1}{2}\,a\,t^2`,
    why: {
      detailed: T`Mit der Zeit wächst auch die Geschwindigkeit, darum steht beim Beschleunigen eine Größe im Quadrat. Ohne das Quadrat stimmt die Einheit nicht: $\mathrm{m/s^2} \cdot \mathrm{s}$ ist eine Geschwindigkeit und keine Länge, $\frac{\mathrm{m/s}}{\mathrm{m}}$ keine Beschleunigung.`,
      short: 'Einheit prüfen: Das Quadrat fehlt.',
    },
  },
  {
    id: 'phys-bew-wurzel-vergessen',
    course: BEWEGUNG,
    name: 'Wurzel vergessen',
    wrongFormula: T`v = 2\,a\,s \text{ statt } v = \sqrt{2\,a\,s}`,
    why: {
      detailed: T`Aus der Gleichung kommt erst das Quadrat der gesuchten Größe heraus. Die Einheit zeigt es: $\mathrm{m/s^2} \cdot \mathrm{m} = \mathrm{m^2/s^2}$ ist keine Geschwindigkeit, $\frac{\mathrm{m}}{\mathrm{m/s^2}} = \mathrm{s^2}$ keine Zeit.`,
      short: 'Am Ende fehlt die Wurzel: Einheit prüfen.',
    },
  },
  {
    id: 'phys-bew-formel-verwechselt',
    course: BEWEGUNG,
    name: 'Formeln für Geschwindigkeit und Weg verwechselt',
    wrongFormula: T`v = \frac{1}{2}\,a\,t^2`,
    why: {
      detailed: T`Eine der Formeln liefert die Geschwindigkeit, die andere den Weg. Die Einheit hilft beim Unterscheiden: $\mathrm{m/s^2} \cdot \mathrm{s} = \mathrm{m/s}$ ist eine Geschwindigkeit, $\mathrm{m/s^2} \cdot \mathrm{s^2} = \mathrm{m}$ eine Länge.`,
      short: 'Einheit prüfen: Geschwindigkeit oder Länge?',
    },
  },
  {
    id: 'phys-bew-formel-gleichfoermig',
    course: BEWEGUNG,
    name: 'Formel der gleichförmigen Bewegung beim Beschleunigen',
    wrongFormula: T`\text{aus dem Stand: } s = v \cdot t`,
    why: {
      detailed: T`$s = v \cdot t$ gilt nur, wenn die Geschwindigkeit die ganze Zeit gleich bleibt. Beim Beschleunigen und Bremsen ändert sie sich; dann zählt die mittlere Geschwindigkeit während dieser Zeit, nicht die am Anfang oder am Ende.`,
      short: 'Mit Beschleunigung zählt die mittlere Geschwindigkeit.',
    },
  },
  {
    id: 'phys-bew-formel-unbekannte',
    course: BEWEGUNG,
    name: 'Formel mit einer weiteren Unbekannten gewählt',
    wrongFormula: T`v_0, v, s \text{ gegeben, } t \text{ gesucht: } v = v_0 + a\,t`,
    why: {
      detailed: 'In dieser Formel steht noch eine Größe, die weder gegeben noch gesucht ist. Mit einer Gleichung lässt sich nur eine Unbekannte bestimmen. Frage dich: Welche Größe kenne ich nicht und brauche ich auch nicht? Jede der vier Grundformeln kommt ohne genau eine der fünf Größen aus; nimm die, in der diese fehlt.',
      short: 'Nimm die Formel ohne die Größe, die du nicht kennst und nicht brauchst.',
    },
  },
  {
    id: 'phys-bew-ohne-v0',
    course: BEWEGUNG,
    name: 'Anfangsgeschwindigkeit vergessen',
    wrongFormula: T`v^2 = 2\,a\,s \text{ bei } v_0 \neq 0`,
    why: {
      detailed: T`Ohne $v_0$ gelten die Formeln nur aus dem Stand, wenn $v_0 = 0$ ist. Ist der Körper am Anfang schon unterwegs, gehört seine Anfangsgeschwindigkeit in die Formel.`,
      short: T`Nur aus dem Stand fällt $v_0$ weg.`,
    },
  },
  {
    id: 'phys-bew-wurzel-einzeln',
    course: BEWEGUNG,
    name: 'Wurzel aus einer Summe gliedweise gezogen',
    wrongFormula: T`\sqrt{v_0^2 + 2\,a\,s} = v_0 + \sqrt{2\,a\,s}`,
    why: {
      detailed: T`Die Wurzel einer Summe ist nicht die Summe der Wurzeln: $\sqrt{9 + 16} = 5$, aber $\sqrt{9} + \sqrt{16} = 7$. Rechne erst alles unter der Wurzel zu einer Zahl zusammen und ziehe dann die Wurzel.`,
      short: 'Erst die Summe unter der Wurzel ausrechnen, dann die Wurzel ziehen.',
    },
  },
  {
    id: 'phys-bew-differenz-quadrat',
    course: BEWEGUNG,
    name: 'Quadrat der Differenz statt Differenz der Quadrate',
    wrongFormula: T`v^2 - v_0^2 = (v - v_0)^2`,
    why: {
      detailed: T`$v^2 - v_0^2$ ist nicht $(v - v_0)^2$: Ausmultipliziert ist $(v - v_0)^2 = v^2 - 2\,v\,v_0 + v_0^2$. Quadriere jede Geschwindigkeit für sich und ziehe dann ab.`,
      short: 'Erst quadrieren, dann abziehen.',
    },
  },
  {
    id: 'phys-bew-umstellen-vorzeichen',
    course: BEWEGUNG,
    name: 'Beim Umstellen das Rechenzeichen nicht umgedreht',
    wrongFormula: T`v = v_0 + a\,t\colon\ v_0 = v + a\,t`,
    why: {
      detailed: T`Bringt man einen Summanden auf die andere Seite, zieht man ihn auf beiden Seiten ab (oder zählt ihn dazu): Sein Rechenzeichen dreht sich um. Probe: Setze die umgestellte Formel in die Grundformel ein; es muss auf beiden Seiten dasselbe stehen.`,
      short: 'Auf die andere Seite: Rechenzeichen umdrehen.',
    },
  },
  {
    id: 'phys-bew-start-ende-vertauscht',
    course: BEWEGUNG,
    name: 'Anfangs- und Endgeschwindigkeit vertauscht',
    wrongFormula: T`a = \frac{v_0 - v}{t}`,
    why: {
      detailed: T`$v_0$ ist die Geschwindigkeit am Anfang, $v$ die am Ende. Lies im Text, ob eine Angabe den Anfang oder das Ende beschreibt. Eine Änderung ist immer Ende minus Anfang; andersherum dreht sich das Vorzeichen um, und Anfahren sähe aus wie Bremsen.`,
      short: 'Anfang und Ende nicht verwechseln.',
    },
  },
  {
    id: 'phys-bew-bremsen-positiv',
    course: BEWEGUNG,
    name: T`Beim Bremsen mit $a > 0$ gerechnet`,
    wrongFormula: T`\text{Bremsen in Achsrichtung: } a = +6{,}5\,\mathrm{\tfrac{m}{s^2}}`,
    why: {
      detailed: T`Die Verzögerung im Text ist nur ein Betrag; auf der Achse zählt die Richtung. Überlege, wohin die Änderung der Geschwindigkeit zeigt, wenn der Körper langsamer wird. Mit dem falschen Vorzeichen wird der Körper in der Rechnung schneller statt langsamer: Zeiten und Wege stimmen nicht mehr, oft kommen sie sogar negativ heraus.`,
      short: 'Wohin zeigt die Änderung der Geschwindigkeit?',
    },
  },
  {
    id: 'phys-bew-gleichmaessig-a-null',
    course: BEWEGUNG,
    name: T`„Gleichmäßig“ als $a = 0$ gelesen`,
    wrongFormula: T`\text{mit konstantem } a \text{ bremsen: } a = 0`,
    why: {
      detailed: T`„Gleichmäßig bremsen“ heißt: Die Geschwindigkeit nimmt in jeder Sekunde um gleich viel ab, $a$ bleibt gleich, ist aber nicht $0$. Mit $a = 0$ wäre die Bewegung gleichförmig, und es würde gar nicht gebremst.`,
      short: T`Gleichmäßig: $a$ konstant, nicht $0$.`,
    },
  },
  {
    id: 'phys-bew-stand-a-null',
    course: BEWEGUNG,
    name: T`„Aus dem Stand“ oder „bis zum Stillstand“ als $a = 0$ gelesen`,
    wrongFormula: T`\text{aus dem Stand: } a = 0`,
    why: {
      detailed: T`„Aus dem Stand“ und „bis zum Stillstand“ sagen etwas über eine Geschwindigkeit, am Anfang oder am Ende. Die Beschleunigung ist dabei nicht $0$: Sonst käme der Körper nie in Bewegung bzw. würde nie langsamer.`,
      short: 'Stand und Stillstand betreffen eine Geschwindigkeit.',
    },
  },
  {
    id: 'phys-bew-reaktion-vergessen',
    course: BEWEGUNG,
    name: 'Reaktionsweg vergessen',
    wrongFormula: T`s_A = s_B`,
    why: {
      detailed: T`Während der Reaktionszeit wird noch nicht gebremst: Der Körper fährt gleichförmig mit $v_0$ weiter. Der Anhalteweg besteht aus zwei Abschnitten, Reaktionsweg und Bremsweg.`,
      short: 'Anhalteweg: Reaktionsweg plus Bremsweg.',
    },
  },
  {
    id: 'phys-bew-faktor-linear',
    course: BEWEGUNG,
    name: 'Mit dem Faktor statt mit seinem Quadrat bzw. seiner Wurzel gerechnet',
    wrongFormula: T`2 \cdot v_0\colon\ 2 \cdot s_B`,
    why: {
      detailed: 'Ein Faktor wirkt mit der Hochzahl, mit der die Größe in der Formel steht: Steht sie im Quadrat, zählt das Quadrat des Faktors; steht sie unter einer Wurzel, die Wurzel. Schreibe die Formel der gesuchten Größe auf und lies die Hochzahl ab.',
      short: 'Hochzahl in der Formel ablesen.',
    },
  },
  {
    id: 'phys-bew-faktor-quadrat',
    course: BEWEGUNG,
    name: 'Quadriert, wo die Größe nur einfach vorkommt',
    wrongFormula: T`2 \cdot v_0\colon\ 4 \cdot t_B`,
    why: {
      detailed: 'Steht eine Größe in der Formel nur einfach (Hochzahl 1), wirkt ihr Faktor auch nur einfach. Quadriert wird nur, wo die Formel ein Quadrat hat. Schreibe die Formel der gesuchten Größe auf und lies die Hochzahl ab.',
      short: 'Nur quadrieren, wo die Formel ein Quadrat hat.',
    },
  },
  {
    id: 'phys-bew-faktor-kehrwert',
    course: BEWEGUNG,
    name: 'Faktor falsch herum angewendet',
    wrongFormula: T`2 \cdot |a|\colon\ 2 \cdot s_B`,
    why: {
      detailed: 'Steht eine Größe im Nenner, wirkt ihr Faktor umgekehrt: Wird sie größer, wird das Ergebnis kleiner. Steht sie im Zähler, wirkt er in dieselbe Richtung. Prüfe, wo die Größe in der Formel steht.',
      short: 'Im Nenner wirkt ein Faktor umgekehrt.',
    },
  },
  // ---------------------------------------------------------------- Freier Fall und senkrechter Wurf (Schritt 2a-3)
  {
    id: 'phys-fall-plus-g',
    course: BEWEGUNG,
    name: T`Achse nach oben, aber mit $a = +g$ gerechnet`,
    wrongFormula: T`v = v_0 + g\,t`,
    why: {
      detailed: T`Die Fallbeschleunigung zeigt immer nach unten, beim Steigen wie beim Fallen. Ihr Vorzeichen richtet sich danach, ob sie mit der Achse oder gegen sie zeigt, nicht danach, ob der Körper schneller oder langsamer wird.`,
      short: 'Vorzeichen von $a$: mit oder gegen die Achse?',
    },
  },
  {
    id: 'phys-fall-gipfel-a-null',
    course: BEWEGUNG,
    name: T`Im höchsten Punkt $a = 0$ statt $v = 0$`,
    wrongFormula: T`\text{Gipfel: } a = 0`,
    why: {
      detailed: T`Wäre die Beschleunigung im höchsten Punkt $0$, änderte sich die Geschwindigkeit dort nicht mehr, und der Körper bliebe oben hängen. Die Gewichtskraft wirkt auf dem ganzen Weg gleich. Überlege, welche Größe sich beim Umkehren für einen Augenblick aufhebt.`,
      short: 'Mit $a = 0$ bliebe er oben hängen.',
    },
  },
  {
    id: 'phys-fall-steig-flug',
    course: BEWEGUNG,
    name: 'Steigzeit und Flugzeit verwechselt',
    wrongFormula: T`t_F = \frac{v_0}{g}`,
    why: {
      detailed: 'Die Steigzeit reicht nur bis zum höchsten Punkt, die Flugzeit bis zurück zur Abwurfstelle. Ohne Luftwiderstand dauert der Rückweg so lange wie der Weg hinauf. Lies genau, nach welcher Zeit gefragt ist.',
      short: 'Steigzeit: bis zum Gipfel. Flugzeit: bis zurück.',
    },
  },
  {
    id: 'phys-fall-vorzeichen',
    course: BEWEGUNG,
    name: 'Vorzeichen der Geschwindigkeit nicht nach der Richtung gesetzt (Achse nach oben)',
    wrongFormula: T`\text{nach unten: } v = +14\,\mathrm{m/s}`,
    why: {
      detailed: 'Auf einer Achse zählt das Vorzeichen die Richtung: mit der Achse positiv, gegen sie negativ. Nach einer Wurzel sind beide Vorzeichen möglich; welches passt, sagt die Richtung, in die sich der Körper gerade bewegt.',
      short: 'Vorzeichen nach der Bewegungsrichtung.',
    },
  },
  {
    id: 'phys-fall-abwurfhoehe-vergessen',
    course: BEWEGUNG,
    name: 'Abwurfhöhe vergessen',
    wrongFormula: T`z_0 = 0 \text{ statt } z_0 = h`,
    why: {
      detailed: T`Liegt der Nullpunkt der Achse am Boden, startet der Körper nicht bei $z = 0$. Die Höhe der Abwurfstelle gehört in die Ortsfunktion und zählt auch beim höchsten Punkt über dem Boden mit.`,
      short: 'Die Abwurfhöhe zählt mit.',
    },
  },
  {
    id: 'phys-quad-negative-zeit',
    course: BEWEGUNG,
    name: 'Negative Lösung der quadratischen Gleichung genommen',
    wrongFormula: T`t = -1{,}58\,\mathrm{s}`,
    why: {
      detailed: T`Die Uhr startet beim Abwurf bzw. beim Start, $t = 0$; gesucht ist eine Zeit danach. Eine negative Lösung gehört zu einem Zeitpunkt davor: Die Formel passt dort rechnerisch, der Körper war aber noch gar nicht auf dieser Bahn. Auch ihr Betrag ist keine Lösung.`,
      short: 'Nur Zeiten nach dem Start zählen.',
    },
  },
  {
    id: 'phys-quad-nenner',
    course: BEWEGUNG,
    name: T`In der Lösungsformel nur durch $a$ statt durch $2\,a$ geteilt`,
    wrongFormula: T`t = \frac{-b \pm \sqrt{b^2 - 4\,a\,c}}{a}`,
    why: {
      detailed: T`Die Lösungsformel für $a\,t^2 + b\,t + c = 0$ lautet $t = \frac{-b \pm \sqrt{b^2 - 4\,a\,c}}{2\,a}$. Mit nur $a$ im Nenner werden beide Lösungen doppelt so groß. Probe: Eine Lösung, in die Gleichung eingesetzt, muss $0$ ergeben.`,
      short: T`Im Nenner steht $2\,a$.`,
    },
  },
  {
    id: 'phys-quad-minus-b',
    course: BEWEGUNG,
    name: T`Minus vor $b$ in der Lösungsformel vergessen`,
    wrongFormula: T`t = \frac{b \pm \sqrt{b^2 - 4\,a\,c}}{2\,a}`,
    why: {
      detailed: T`Der Zähler der Lösungsformel beginnt mit $-b$: $t = \frac{-b \pm \sqrt{b^2 - 4\,a\,c}}{2\,a}$. Ohne das Minus kommen beide Lösungen mit falschem Vorzeichen heraus. Achte auch auf das Vorzeichen von $b$ selbst. Probe: Eine Lösung, eingesetzt, muss $0$ ergeben.`,
      short: T`Der Zähler beginnt mit $-b$.`,
    },
  },
  {
    id: 'phys-quad-andere-loesung',
    course: BEWEGUNG,
    name: 'Die andere Lösung genommen (hinauf statt zurück oder umgekehrt)',
    wrongFormula: T`t_1 \text{ statt } t_2`,
    why: {
      detailed: 'Beim Wurf nach oben kommt der Körper zweimal durch jede Höhe unter dem Gipfel: einmal auf dem Weg nach oben (die kleinere Zeit), einmal auf dem Rückweg (die größere). Beide Lösungen sind sinnvoll; welche gesucht ist, sagt die Frage.',
      short: 'Kleinere Zeit hinauf, größere zurück.',
    },
  },
  {
    id: 'phys-bew-zweite-loesung',
    course: BEWEGUNG,
    name: 'Lösung nach dem Stillstand genommen',
    wrongFormula: T`t_1 > t_B = \frac{v_0}{|a|}`,
    why: {
      detailed: T`Beim Bremsen gilt $s = v_0\,t + \frac{1}{2}\,a\,t^2$ nur bis zum Stillstand, also bis $t_B = \frac{v_0}{|a|}$. Die größere Lösung liegt danach: Sie beschriebe einen Körper, der sich nach dem Anhalten mit derselben Beschleunigung rückwärts bewegte. Gesucht ist die Zeit vor dem Stillstand.`,
      short: 'Nur Zeiten bis zum Stillstand zählen.',
    },
  },
  // ---------------------------------------------------------------- Einholen und Treffen (Schritt 2b-1)
  {
    id: 'phys-ein-relativ-summe',
    course: BEWEGUNG,
    name: 'Geschwindigkeiten addiert, obwohl beide in dieselbe Richtung fahren',
    wrongFormula: T`t = \frac{2\,\mathrm{km}}{120\,\mathrm{km/h} + 80\,\mathrm{km/h}} = 0{,}6\,\mathrm{min}`,
    why: {
      detailed: T`Fahren beide in dieselbe Richtung, fährt der Vordere ein Stück davon, während der Hintere aufholt. Der Abstand schrumpft darum nur um den Unterschied der Geschwindigkeiten. Addieren darf man sie nur, wenn sich beide entgegenkommen. Probe: Wäre der Vordere gleich schnell, käme der Hintere nie heran.`,
      short: 'Dieselbe Richtung: nur der Unterschied zählt.',
    },
  },
  {
    id: 'phys-ein-relativ-differenz',
    course: BEWEGUNG,
    name: 'Geschwindigkeiten abgezogen, obwohl beide aufeinander zu fahren',
    wrongFormula: T`t = \frac{14\,\mathrm{km}}{200\,\mathrm{km/h} - 80\,\mathrm{km/h}} = 7\,\mathrm{min}`,
    why: {
      detailed: T`Kommen sich zwei Körper entgegen, verkürzen beide den Abstand: In jeder Zeiteinheit wird er um den Weg des einen und den Weg des anderen kleiner. Die Geschwindigkeiten zählen also zusammen. Abziehen darf man sie nur, wenn beide in dieselbe Richtung fahren.`,
      short: 'Entgegen: beide verkürzen den Abstand.',
    },
  },
  {
    id: 'phys-ein-nur-einer',
    course: BEWEGUNG,
    name: 'Nur die Bewegung eines Körpers berücksichtigt',
    wrongFormula: T`t = \frac{14\,\mathrm{km}}{80\,\mathrm{km/h}} = 10{,}5\,\mathrm{min}`,
    why: {
      detailed: 'Beim Treffen und Einholen bewegen sich beide Körper. Rechnet man nur mit einem, tut man so, als stünde der andere still. Frage dich: Um wie viel ändert sich der Abstand zwischen beiden in jeder Zeiteinheit?',
      short: 'Beide bewegen sich.',
    },
  },
  {
    id: 'phys-ein-zeitversatz-vergessen',
    course: BEWEGUNG,
    name: T`Späteren Start nicht berücksichtigt: $t$ statt $t - t_0$`,
    wrongFormula: T`x_\mathrm{A}(t) = v_\mathrm{A}\,t \text{ statt } v_\mathrm{A}\,(t - t_0)`,
    why: {
      detailed: T`Beide Ortsfunktionen brauchen dieselbe Uhr. Startet ein Körper erst bei $t_0$, ist er zur Zeit $t$ erst $t - t_0$ lang unterwegs. Mit $t$ allein tut man so, als wäre er gleichzeitig gestartet. Probe: Bei $t = t_0$ muss er gerade an seinem Startpunkt sein.`,
      short: T`Wer bei $t_0$ startet, ist $t - t_0$ lang unterwegs.`,
    },
  },
  {
    id: 'phys-ein-zeitversatz-vorzeichen',
    course: BEWEGUNG,
    name: T`Späterer Start mit $t + t_0$ statt $t - t_0$`,
    wrongFormula: T`x_\mathrm{A}(t) = v_\mathrm{A}\,(t + t_0)`,
    why: {
      detailed: T`Wer später startet, ist kürzer unterwegs als die Uhr anzeigt, nicht länger. Probe: Setze $t = t_0$ ein. Die Klammer muss dann $0$ ergeben, denn in diesem Augenblick ist der Körper gerade an seinem Startpunkt.`,
      short: T`Probe: Bei $t = t_0$ muss die Klammer $0$ sein.`,
    },
  },
  {
    id: 'phys-ein-falsche-uhr',
    course: BEWEGUNG,
    name: 'Zeit ab dem Start des anderen Körpers gezählt',
    wrongFormula: T`\text{Auto 3 min später gestartet: Fahrzeit } 9\,\mathrm{min} \text{ statt } 6\,\mathrm{min}`,
    why: {
      detailed: T`Die Uhr in den Ortsfunktionen startet mit dem ersten Körper. Der zweite ist erst ab $t_0$ unterwegs: Seine eigene Fahrzeit ist $t - t_0$, und eine Uhrzeit rechnet man ab dem Zeitpunkt, zu dem $t = 0$ ist. Sag dir bei jeder Zeit dazu, ab wann sie zählt.`,
      short: 'Ab wann zählt diese Zeit?',
    },
  },
  {
    id: 'phys-ein-anderer-koerper',
    course: BEWEGUNG,
    name: 'Strecke des anderen Körpers genommen',
    wrongFormula: T`s_\mathrm{G} = v_\mathrm{I} \cdot t = 10\,\mathrm{km} \text{ statt } 4\,\mathrm{km}`,
    why: {
      detailed: 'Bis zum Treffen fahren beide gleich lange, aber jeder mit seiner eigenen Geschwindigkeit und, wenn einer später startet, auch verschieden lange. Prüfe, nach welchem Körper gefragt ist und von welchem Startpunkt aus gemessen wird.',
      short: 'Welcher Körper, ab welchem Startpunkt?',
    },
  },
  {
    id: 'phys-ein-binom',
    course: BEWEGUNG,
    name: T`Klammer $(t - t_0)^2$ falsch ausmultipliziert`,
    wrongFormula: T`(t - 4)^2 = t^2 - 16`,
    why: {
      detailed: T`Eine Differenz im Quadrat hat drei Glieder: $(t - t_0)^2 = t^2 - 2\,t_0\,t + t_0^2$. Das gemischte Glied $-2\,t_0\,t$ fehlt leicht oder bekommt nur einmal $t_0$; das letzte Glied ist positiv. Probe: Setze eine Zahl für $t$ ein, links und rechts muss dasselbe herauskommen.`,
      short: T`$(t - t_0)^2 = t^2 - 2\,t_0\,t + t_0^2$`,
    },
  },
  {
    id: 'phys-ein-start-loesung',
    course: BEWEGUNG,
    name: 'Lösung beim oder vor dem Start genommen',
    wrongFormula: T`t = 1{,}19\,\mathrm{s} \text{ statt } 13{,}5\,\mathrm{s} \;(t_0 = 4\,\mathrm{s})`,
    why: {
      detailed: T`Die Ortsfunktion eines Körpers, der aus dem Stand anfährt, gilt erst ab seinem Start. Davor steht er; die Parabel beschreibt dort keine echte Bewegung. Eine Lösung vor $t_0$ ist darum kein Treffen, und $t = 0$ ist nur der Augenblick, in dem beide am Nullpunkt sind, bevor einer losfährt.`,
      short: 'Die Parabel gilt erst ab dem Start.',
    },
  },
  {
    id: 'phys-ein-gleich-schnell',
    course: BEWEGUNG,
    name: 'Beim Einholen gleich schnell angenommen',
    wrongFormula: T`v_\mathrm{A} = v_\mathrm{L} = 15\,\mathrm{m/s} \text{ statt } 30\,\mathrm{m/s}`,
    why: {
      detailed: 'Wer von hinten einholt, muss in diesem Augenblick schneller sein als der andere; sonst käme er nicht heran. Gleich schnell sind beide früher: Das ist der Augenblick, in dem der Abstand am größten ist. Die Geschwindigkeit beim Einholen rechnet man aus der Zeit des Einholens.',
      short: 'Beim Einholen ist der Einholende schneller.',
    },
  },
  {
    id: 'phys-ein-abstand-treffpunkt',
    course: BEWEGUNG,
    name: 'Größten Abstand beim Treffpunkt gesucht',
    wrongFormula: T`x_\mathrm{A} = x_\mathrm{L} \;\Rightarrow\; \Delta x = 0`,
    why: {
      detailed: T`Am selben Ort ist der Abstand $0$, also am kleinsten. Überlege, wann der Abstand wächst und wann er schrumpft: Was muss für die beiden Geschwindigkeiten gelten?`,
      short: 'Am Treffpunkt ist der Abstand $0$.',
    },
  },
  {
    id: 'phys-ein-abstand-start',
    course: BEWEGUNG,
    name: 'Größten Abstand beim Anfahren gesucht',
    wrongFormula: T`\Delta x_\text{max} \text{ bei } t = t_0`,
    why: {
      detailed: 'Wer aus dem Stand anfährt, ist am Anfang noch langsamer als der andere. Der Abstand wächst also nach dem Anfahren noch eine Weile weiter. Er hört erst auf zu wachsen, wenn sich das ändert.',
      short: 'Nach dem Anfahren wächst der Abstand noch.',
    },
  },
  // ---------------------------------------------------------------- Bewegung in Abschnitten (Schritt 2b-2)
  {
    id: 'phys-abs-ort-statt-v',
    course: BEWEGUNG,
    name: 'Strecke statt Geschwindigkeit ausgerechnet',
    wrongFormula: T`v_1 = \frac{1}{2} \cdot 1{,}5\,\mathrm{\tfrac{m}{s^2}} \cdot (12\,\mathrm{s})^2 = 108\,\mathrm{\tfrac{m}{s}}`,
    why: {
      detailed: T`$\frac{1}{2}\,a\,t^2$ ist eine Strecke: Die Einheit $\mathrm{m/s^2} \cdot \mathrm{s^2} = \mathrm{m}$ verrät es. Gefragt ist hier, wie schnell der Körper ist. Bei gleichmäßiger Beschleunigung wächst die Geschwindigkeit in jeder Sekunde um $a$.`,
      short: 'Einheit prüfen: Das ist eine Strecke.',
    },
  },
  {
    id: 'phys-abs-mittel-statt-ende',
    course: BEWEGUNG,
    name: 'Mittlere statt End-Geschwindigkeit des Abschnitts',
    wrongFormula: T`v_1 = \frac{1}{2} \cdot 1{,}5\,\mathrm{\tfrac{m}{s^2}} \cdot 12\,\mathrm{s} = 9\,\mathrm{\tfrac{m}{s}}`,
    why: {
      detailed: 'Gefragt ist die Geschwindigkeit am Ende des Abschnitts, nicht die mittlere. Beim Beschleunigen aus dem Stand ist der Körper am Ende schneller als im Mittel; der Endwert ist der Startwert des nächsten Abschnitts.',
      short: 'Gefragt ist der Endwert, nicht der Mittelwert.',
    },
  },
  {
    id: 'phys-abs-a-weiter',
    course: BEWEGUNG,
    name: 'Beschleunigung des vorigen Abschnitts weitergerechnet',
    wrongFormula: T`s_2 = v_1\,t_2 + \frac{1}{2}\,a_1\,t_2^2 \text{ bei gleichbleibender Geschwindigkeit}`,
    why: {
      detailed: T`Jeder Abschnitt hat seine eigene Beschleunigung. Vom vorigen Abschnitt übernimmt man nur die Endwerte, also Ort und Geschwindigkeit, nicht $a$. Lies für jeden Abschnitt neu: Wird der Körper schneller, bleibt er gleich schnell oder wird er langsamer, und wie stark?`,
      short: T`Übernommen werden Ort und Geschwindigkeit, nicht $a$.`,
    },
  },
  {
    id: 'phys-abs-zeit-ab-start',
    course: BEWEGUNG,
    name: 'Zeit ab Start statt Dauer des Abschnitts eingesetzt',
    wrongFormula: T`s_2 = v_1\,(t_1 + t_2) \text{ statt } v_1\,t_2`,
    why: {
      detailed: 'In die Formeln eines Abschnitts gehört seine eigene Dauer: die Zeit seit seinem Beginn, nicht seit dem Start der ganzen Bewegung. Was vorher geschah, steckt schon in den Startwerten des Abschnitts.',
      short: 'Je Abschnitt zählt seine eigene Dauer.',
    },
  },
  {
    id: 'phys-abs-abschnitt-vergessen',
    course: BEWEGUNG,
    name: 'Einen Abschnitt nicht mitgezählt',
    wrongFormula: T`s = s_2 \text{ statt } s_1 + s_2`,
    why: {
      detailed: 'Gefragt ist die ganze Bewegung: Jeder Abschnitt trägt seine Strecke und seine Zeit bei, und alle zählen zusammen. Zähle nach, wie viele Abschnitte die Bewegung hat, und prüfe, ob jeder vorkommt.',
      short: 'Jeder Abschnitt zählt mit.',
    },
  },
  {
    id: 'phys-abs-ganz-gleichfoermig',
    course: BEWEGUNG,
    name: 'Mit der Höchstgeschwindigkeit über die ganze Zeit gerechnet',
    wrongFormula: T`s = v\,(t_1 + t_2 + t_3)`,
    why: {
      detailed: T`Mit der Höchstgeschwindigkeit fährt der Körper nur im gleichförmigen Abschnitt. Beim Anfahren und Bremsen ist er langsamer. Wer überall mit $v$ rechnet, bekommt eine zu große Strecke, eine zu kleine Zeit oder eine zu große mittlere Geschwindigkeit.`,
      short: 'Beim Anfahren und Bremsen ist er langsamer.',
    },
  },
  {
    id: 'phys-abs-ganz-beschleunigt',
    course: BEWEGUNG,
    name: 'Mit der ersten Beschleunigung über die ganze Zeit gerechnet',
    wrongFormula: T`s = \frac{1}{2}\,a_1\,(t_1 + t_2)^2`,
    why: {
      detailed: 'Die Beschleunigung des ersten Abschnitts gilt nur dort. Danach ändert sich die Art der Bewegung. Eine einzige Formel über die ganze Zeit passt nur, wenn die Beschleunigung die ganze Zeit dieselbe bleibt; sonst rechnet man Abschnitt für Abschnitt.',
      short: 'Jeder Abschnitt hat seine eigene Formel.',
    },
  },
  {
    id: 'phys-abs-startwert',
    course: BEWEGUNG,
    name: 'Startwert des Abschnitts nicht übernommen',
    wrongFormula: T`v_2 = a_2\,t_2 \text{ statt } v_1 + a_2\,t_2`,
    why: {
      detailed: 'Ein Abschnitt beginnt mit den Endwerten des vorigen: dort, wo der Körper gerade ist, und so schnell, wie er gerade ist. Nur am Anfang der ganzen Bewegung sind die Startwerte oft $0$. Rechnet man jeden Abschnitt wieder von vorn, fehlt alles, was vorher geschah.',
      short: 'Endwerte des einen sind Startwerte des nächsten.',
    },
  },
  {
    id: 'phys-abs-reststrecke',
    course: BEWEGUNG,
    name: 'Ganze Strecke statt Strecke des Abschnitts',
    wrongFormula: T`t_2 = \frac{d}{v} \text{ statt } \frac{d - s_1 - s_3}{v}`,
    why: {
      detailed: T`Gleichförmig fährt der Körper nur den Teil der Strecke, der nach Anfahren und Bremsen übrig bleibt. Wer die ganze Strecke durch $v$ teilt, tut so, als gäbe es Anfahren und Bremsen nicht.`,
      short: 'Gleichförmig nur auf dem Rest der Strecke.',
    },
  },
  {
    id: 'phys-abs-strecke-statt-ort',
    course: BEWEGUNG,
    name: 'Zurückgelegte Strecke statt Höhe angegeben',
    wrongFormula: T`z_2 = s_1 + s_2 \text{ statt } H - s_1 - s_2`,
    why: {
      detailed: 'Gefragt ist ein Ort auf der Achse, die Höhe über dem Boden, nicht die bisher zurückgelegte Strecke. Wer von oben kommt, ist um die zurückgelegte Strecke tiefer als am Start.',
      short: 'Gefragt ist die Höhe, nicht die Strecke.',
    },
  },
  {
    id: 'phys-abs-diagramm-ort',
    course: BEWEGUNG,
    name: T`Form des $x$-$t$-Diagramms an der $v$-Achse`,
    wrongFormula: T`v(t) \text{ gezeichnet wie } x(t)`,
    why: {
      detailed: T`Im $v$-$t$-Diagramm steht die Geschwindigkeit, nicht der Ort. Der Ort wächst bei einer Fahrt in eine Richtung immer weiter, auch beim Bremsen. Die Geschwindigkeit dagegen nimmt beim Bremsen ab.`,
      short: 'Hier steht die Geschwindigkeit, nicht der Ort.',
    },
  },
  {
    id: 'phys-abs-diagramm-a',
    course: BEWEGUNG,
    name: T`Form des $a$-$t$-Diagramms an der $v$-Achse`,
    wrongFormula: T`v(t) \text{ gezeichnet wie } a(t)`,
    why: {
      detailed: T`Stufen gehören ins $a$-$t$-Diagramm: Die Beschleunigung ist in jedem Abschnitt konstant und darf an den Grenzen springen. Die Geschwindigkeit ändert sich dagegen gleichmäßig und springt nie.`,
      short: 'Stufen hat das Diagramm der Beschleunigung.',
    },
  },
  {
    id: 'phys-abs-diagramm-v',
    course: BEWEGUNG,
    name: T`Form des $v$-$t$-Diagramms an der $a$-Achse`,
    wrongFormula: T`a(t) \text{ gezeichnet wie } v(t)`,
    why: {
      detailed: T`Das $a$-$t$-Diagramm zeigt, wie schnell sich $v$ ändert, nicht $v$ selbst. Ändert sich $v$ gleichmäßig, ist $a$ konstant: eine waagerechte Stufe, keine schräge Gerade.`,
      short: T`Gleichmäßige Änderung von $v$: $a$ ist eine Stufe.`,
    },
  },
  {
    id: 'phys-abs-diagramm-bremsen',
    course: BEWEGUNG,
    name: T`Beim Bremsen steigende $v$-$t$-Gerade`,
    wrongFormula: T`\text{Bremsen: } v \text{ wächst weiter}`,
    why: {
      detailed: T`Beim Bremsen wird der Körper langsamer, bis er steht. Im $v$-$t$-Diagramm läuft die Gerade dabei auf die Zeitachse zu. Eine steigende Gerade hieße: Er wird noch schneller.`,
      short: 'Bremsen heißt langsamer werden.',
    },
  },
  {
    id: 'phys-abs-bremsen-negativ',
    course: BEWEGUNG,
    name: T`Bremsen immer mit $a < 0$, auch beim Fallen`,
    wrongFormula: T`\text{Achse nach oben, Fall gebremst: } a_2 < 0`,
    why: {
      detailed: T`Das Vorzeichen von $a$ hängt nicht am Wort „bremsen“, sondern an der Richtung, in die sich $v$ ändert. Beim Fallen ist $v$ negativ. Überlege: Wenn der Betrag von $v$ kleiner wird, wird $v$ dann größer oder kleiner?`,
      short: T`Wohin ändert sich $v$, wenn der Fall langsamer wird?`,
    },
  },
  {
    id: 'phys-abs-sinken-g',
    course: BEWEGUNG,
    name: T`Beim gleichmäßigen Sinken mit $a = -g$ gerechnet`,
    wrongFormula: T`\text{gleichmäßiges Sinken: } a = -g`,
    why: {
      detailed: T`Gleichmäßig sinken heißt: Die Geschwindigkeit ändert sich nicht mehr, weil der Schirm die Schwerkraft ausgleicht. Was sagt das über die Beschleunigung? Mit $a = -g$ würde der Körper immer schneller.`,
      short: 'Gleichmäßig: Die Geschwindigkeit ändert sich nicht.',
    },
  },
  {
    id: 'phys-abs-brennschluss-a-null',
    course: BEWEGUNG,
    name: T`Nach Brennschluss mit $a = 0$ gerechnet`,
    wrongFormula: T`\text{nach Brennschluss: } a = 0`,
    why: {
      detailed: 'Nach Brennschluss fällt nur der Antrieb weg. Die Schwerkraft wirkt weiter und bremst die Rakete beim Steigen; sie fliegt nicht gleichförmig weiter.',
      short: 'Die Schwerkraft wirkt weiter.',
    },
  },
  {
    id: 'phys-abs-gipfel-brennschluss',
    course: BEWEGUNG,
    name: 'Höchsten Punkt schon beim Brennschluss angenommen',
    wrongFormula: T`z_\text{max} = z_1`,
    why: {
      detailed: T`Beim Brennschluss ist die Rakete schnell nach oben unterwegs. Sie steigt weiter, bis ihre Geschwindigkeit $0$ ist; erst dann ist sie am höchsten Punkt.`,
      short: T`Der Gipfel ist dort, wo $v = 0$ ist.`,
    },
  },
  {
    id: 'phys-abs-symmetrie',
    course: BEWEGUNG,
    name: 'Rückweg wie den Aufstieg nach Brennschluss angenommen',
    wrongFormula: T`v_A = -v_1 \text{ bzw. } t_F = \frac{v_1}{g}`,
    why: {
      detailed: 'Symmetrisch ist nur der Teil ohne Antrieb: Auf derselben Höhe ist die Rakete beim Fallen so schnell wie beim Steigen. Der Boden liegt aber tiefer als die Stelle des Brennschlusses, und den ersten Teil des Aufstiegs hat der Antrieb geschoben. Der Fall bis zum Boden ist darum länger.',
      short: 'Der Boden liegt tiefer als der Brennschluss.',
    },
  },
  {
    id: 'phys-abs-endwert-null',
    course: BEWEGUNG,
    name: 'Bis zum Stillstand gerechnet, obwohl der Abschnitt mit einer Geschwindigkeit endet',
    wrongFormula: T`t_2 = \frac{2\,s_2}{|v_1|} \text{ statt } \frac{2\,s_2}{|v_1| + v_s}`,
    why: {
      detailed: 'Dieser Abschnitt endet nicht im Stillstand, sondern mit der Endgeschwindigkeit aus dem Text. Bei gleichmäßiger Änderung ist die mittlere Geschwindigkeit der Mittelwert aus Anfangs- und Endgeschwindigkeit, und beide gehören in die Formel.',
      short: 'Der Abschnitt endet nicht im Stillstand.',
    },
  },
  {
    id: 'phys-abs-zu-schnell',
    course: BEWEGUNG,
    name: 'Lösung genommen, die nicht in die Fahrzeit passt',
    wrongFormula: T`v = v_1 \text{ mit } \frac{v_1}{a_1} + \frac{v_1}{|a_3|} > T`,
    why: {
      detailed: T`Beide Lösungen erfüllen die Gleichung, aber nur eine passt zur Fahrt. Anfahren und Bremsen dauern zusammen $\frac{v}{a_1} + \frac{v}{|a_3|}$, und das muss in die Fahrzeit $T$ passen. Sonst bliebe für die gleichförmige Fahrt eine negative Zeit.`,
      short: 'Anfahren und Bremsen müssen in die Fahrzeit passen.',
    },
  },
  {
    id: 'phys-abs-groessere-grenze',
    course: BEWEGUNG,
    name: 'Die größere der beiden Grenzen genommen',
    wrongFormula: T`v = \max(v_\text{Vorgabe},\ v_\text{Fahrzeug})`,
    why: {
      detailed: 'Zwei Grenzen gelten zugleich, und beide müssen eingehalten werden: die Vorgabe der Strecke und das, was das Fahrzeug höchstens schafft. Möglich ist nur, was unter beiden liegt.',
      short: 'Beide Grenzen müssen eingehalten werden.',
    },
  },
  {
    id: 'phys-abs-nur-limit',
    course: BEWEGUNG,
    name: 'Nur die Vorgabe der Strecke beachtet',
    wrongFormula: T`v = v_\text{Vorgabe} \text{, auch wenn das Fahrzeug langsamer ist}`,
    why: {
      detailed: 'Die Vorgabe der Strecke ist eine Obergrenze, keine Pflicht. Schafft das Fahrzeug weniger, fährt es dort nur so schnell, wie es kann.',
      short: 'Das Fahrzeug kann nicht schneller als sein Höchstwert.',
    },
  },
  {
    id: 'phys-abs-nur-hoechstwert',
    course: BEWEGUNG,
    name: 'Nur den Höchstwert des Fahrzeugs beachtet',
    wrongFormula: T`v = v_\text{Fahrzeug} \text{, auch wo weniger erlaubt ist}`,
    why: {
      detailed: 'Wo die Strecke eine kleinere Vorgabe macht, darf das Fahrzeug nicht so schnell fahren, wie es könnte. In jedem Abschnitt gelten beide Grenzen.',
      short: 'Auch die Vorgabe der Strecke gilt.',
    },
  },
  {
    id: 'phys-abs-startversatz',
    course: BEWEGUNG,
    name: 'Späteren Start nicht mitgezählt',
    wrongFormula: T`\Delta t = t_\mathrm{B} - t_\mathrm{A} \text{ ohne } t_0`,
    why: {
      detailed: 'Wer später losfährt, kommt auch später an. Auf einer gemeinsamen Uhr, die beim ersten Start beginnt, ist die Ankunftszeit des späteren Fahrzeugs seine Startverspätung plus seine Fahrzeit.',
      short: 'Auf der gemeinsamen Uhr zählt die Startverspätung mit.',
    },
  },
  {
    id: 'phys-abs-startversatz-vorzeichen',
    course: BEWEGUNG,
    name: 'Späteren Start zum Vorsprung dazugezählt',
    wrongFormula: T`\Delta t = t_\mathrm{B} - t_\mathrm{A} + t_0`,
    why: {
      detailed: 'Die Wartezeit vor dem Start verkleinert den Vorsprung des schnelleren Fahrzeugs, sie vergrößert ihn nicht: Diese Zeit verliert es, bevor es überhaupt losfährt.',
      short: 'Die Wartezeit kostet Vorsprung.',
    },
  },

  // ---------------------------------------------------------------- Bewegungsfunktionen (Schritt 2b-3)
  {
    id: 'phys-fkt-hochzahl-nicht-vor',
    course: BEWEGUNG,
    name: 'Beim Ableiten die Hochzahl nicht als Faktor davorgeschrieben',
    wrongFormula: T`(2\,t^3)' = 2\,t^2`,
    why: {
      detailed: T`Beim Ableiten kommt die Hochzahl als Faktor nach vorn, erst dann wird sie um $1$ kleiner: $(c\,t^n)' = n\,c\,t^{n-1}$. Nur die Hochzahl zu verringern reicht nicht. Prüfe jedes Glied: Steht vor dem neuen Glied die alte Hochzahl mal der alten Zahl?`,
      short: T`$(c\,t^n)' = n\,c\,t^{n-1}$: Die Hochzahl kommt als Faktor nach vorn.`,
    },
  },
  {
    id: 'phys-fkt-hochzahl-bleibt',
    course: BEWEGUNG,
    name: 'Beim Ableiten die Hochzahl nicht verringert',
    wrongFormula: T`(2\,t^3)' = 6\,t^3`,
    why: {
      detailed: T`Nach dem Ableiten ist die Hochzahl um $1$ kleiner: $(c\,t^n)' = n\,c\,t^{n-1}$. Bleibt sie gleich, stimmt die Einheit nicht mehr: Aus einem Ort in $\mathrm{m}$ wird beim Ableiten nach der Zeit eine Größe in $\mathrm{m/s}$, also muss eine Potenz von $t$ wegfallen.`,
      short: 'Nach dem Ableiten ist die Hochzahl um 1 kleiner.',
    },
  },
  {
    id: 'phys-fkt-konstante-bleibt',
    course: BEWEGUNG,
    name: 'Beim Ableiten das Glied ohne t stehen gelassen',
    wrongFormula: T`(t^2 + 5)' = 2\,t + 5`,
    why: {
      detailed: T`Ein Glied ohne $t$ ändert sich mit der Zeit nicht; seine Ableitung ist $0$. Beim Ort ist das der Startort: Wo ein Körper startet, sagt nichts darüber, wie schnell er ist. Er fällt beim Ableiten weg.`,
      short: T`Ein Glied ohne $t$ fällt beim Ableiten weg.`,
    },
  },
  {
    id: 'phys-fkt-integriert-statt-abgeleitet',
    course: BEWEGUNG,
    name: 'Integriert statt abgeleitet',
    wrongFormula: T`v(t) = \int x(t)\,\mathrm{d}t`,
    why: {
      detailed: T`Vom Ort zur Geschwindigkeit und von der Geschwindigkeit zur Beschleunigung geht es durch **Ableiten**: $v = \dot x$, $a = \dot v$. Integrieren geht den umgekehrten Weg. Beim Ableiten werden die Hochzahlen kleiner, beim Integrieren größer.`,
      short: T`Von $x$ zu $v$ zu $a$: ableiten.`,
    },
  },
  {
    id: 'phys-fkt-abgeleitet-statt-integriert',
    course: BEWEGUNG,
    name: 'Abgeleitet statt integriert',
    wrongFormula: T`x(t) = \dot v(t) + x_0`,
    why: {
      detailed: T`Von der Beschleunigung zur Geschwindigkeit und von der Geschwindigkeit zum Ort geht es durch **Integrieren**: Die Fläche unter $v(t)$ ist die Verschiebung. Ableiten geht den umgekehrten Weg. Beim Integrieren werden die Hochzahlen größer.`,
      short: T`Von $a$ zu $v$ zu $x$: integrieren.`,
    },
  },
  {
    id: 'phys-fkt-nicht-geteilt',
    course: BEWEGUNG,
    name: 'Beim Integrieren nicht durch die neue Hochzahl geteilt',
    wrongFormula: T`\int 6\,t^2\,\mathrm{d}t = 6\,t^3`,
    why: {
      detailed: T`Beim Integrieren wird die Hochzahl um $1$ größer, und man teilt durch die **neue** Hochzahl: $c\,t^n \to \frac{c}{n + 1}\,t^{n+1}$. Probe: Leite dein Ergebnis ab. Es muss wieder die Funktion ergeben, von der du ausgegangen bist.`,
      short: T`$c\,t^n \to \frac{c}{n + 1}\,t^{n+1}$; Probe durch Ableiten.`,
    },
  },
  {
    id: 'phys-fkt-startwert-vergessen',
    course: BEWEGUNG,
    name: 'Startwert vergessen (Startort bzw. Startgeschwindigkeit)',
    wrongFormula: T`x(t) = v\,t \text{ statt } x(t) = v\,t + x_0`,
    why: {
      detailed: T`Die Geschwindigkeit sagt nur, wie sich der Ort ändert, nicht, wo der Körper startet; ebenso sagt die Beschleunigung nur, wie sich die Geschwindigkeit ändert, nicht, wie schnell er zu Beginn ist. Darum kommt bei jedem Integrieren ein Startwert dazu: zum Ort $x_0$, zur Geschwindigkeit $v_0$, bei einer Geraden durch Messpunkte der Achsenabschnitt. Ohne ihn wäre der Startwert $0$, und das steht nirgends.`,
      short: T`Zu jedem Integrieren gehört ein Startwert ($x_0$ bzw. $v_0$).`,
    },
  },
  {
    id: 'phys-fkt-startwerte-vertauscht',
    course: BEWEGUNG,
    name: 'Startort und Startgeschwindigkeit vertauscht',
    wrongFormula: T`v(t) = \int a\,\mathrm{d}t + x_0`,
    why: {
      detailed: T`Wer zweimal integriert, braucht zwei Startwerte, und jeder gehört zu seiner Größe: Zur Geschwindigkeit kommt die Startgeschwindigkeit $v_0$ (in $\mathrm{m/s}$), zum Ort der Startort $x_0$ (in $\mathrm{m}$). Die Einheiten zeigen, welcher wohin passt.`,
      short: T`$v_0$ zur Geschwindigkeit, $x_0$ zum Ort.`,
    },
  },
  {
    id: 'phys-fkt-konstante-am-start',
    course: BEWEGUNG,
    name: 'Bekannten Ort als Konstante genommen, obwohl er nicht zu t = 0 gehört',
    wrongFormula: T`x(2\,\mathrm{s}) = 10\,\mathrm{m} \Rightarrow C = 10\,\mathrm{m}`,
    why: {
      detailed: T`Die Konstante ist der Ort bei $t = 0$. Ist der Ort zu einer anderen Zeit bekannt, setzt man diese Zeit in $x(t)$ ein und setzt das Ergebnis gleich dem bekannten Ort; erst daraus folgt $C$.`,
      short: T`$C$ ist der Ort bei $t = 0$, nicht bei $t_1$.`,
    },
  },
  {
    id: 'phys-fkt-konstante-vorzeichen',
    course: BEWEGUNG,
    name: 'Konstante mit falschem Vorzeichen bestimmt',
    wrongFormula: T`F(t_1) + C = x_1 \Rightarrow C = x_1 + F(t_1)`,
    why: {
      detailed: T`Aus $F(t_1) + C = x_1$ folgt $C = x_1 - F(t_1)$: Was auf der einen Seite dazugezählt wird, wird auf der anderen abgezogen. Probe: Setze $C$ ein und prüfe, ob bei $t_1$ der bekannte Ort herauskommt.`,
      short: T`$C = x_1 - F(t_1)$; Probe mit dem bekannten Ort.`,
    },
  },
  {
    id: 'phys-fkt-quadrat-vergessen',
    course: BEWEGUNG,
    name: 'Beim Einsetzen die Hochzahl vergessen',
    wrongFormula: T`x(3) = 2 \cdot 3 + 4 \text{ statt } 2 \cdot 3^2 + 4`,
    why: {
      detailed: T`In $x(t)$ steht $t^2$: Die eingesetzte Zeit wird erst ins Quadrat genommen und dann mit der Zahl davor malgenommen. Rechne zuerst die Potenz aus, dann das Produkt, zuletzt die Summe.`,
      short: 'Erst die Potenz, dann mal die Zahl davor.',
    },
  },
  {
    id: 'phys-fkt-quadrat-als-doppelt',
    course: BEWEGUNG,
    name: T`$t^2$ als $2\,t$ gerechnet`,
    wrongFormula: T`3^2 = 6`,
    why: {
      detailed: T`Ein Quadrat heißt: die Zahl mit sich selbst malnehmen, $t^2 = t \cdot t$, nicht $2 \cdot t$. Nur bei $t = 2$ kommt beides auf dasselbe hinaus.`,
      short: T`$t^2 = t \cdot t$, nicht $2 \cdot t$.`,
    },
  },
  {
    id: 'phys-fkt-startort-mitgezaehlt',
    course: BEWEGUNG,
    name: 'Ort statt zurückgelegter Strecke',
    wrongFormula: T`s = x(t_1) \text{ statt } x(t_1) - x(0)`,
    why: {
      detailed: T`$x(t_1)$ sagt, wo der Körper ist, gemessen vom Nullpunkt der Achse. Gestartet ist er aber nicht am Nullpunkt, sondern bei $x(0)$. Die Strecke seit dem Start ist der Unterschied der beiden Orte.`,
      short: T`Strecke = Ort am Ende minus Startort.`,
    },
  },
  {
    id: 'phys-fkt-falsche-funktion',
    course: BEWEGUNG,
    name: 'In die Funktion einer anderen Größe eingesetzt',
    wrongFormula: T`v(t_1) = x(t_1)`,
    why: {
      detailed: T`Jede Größe hat ihre eigene Funktion: $x(t)$ gibt den Ort, $v(t)$ die Geschwindigkeit, $a(t)$ die Beschleunigung. Der Wert der einen ist nicht der Wert der anderen; ein großer Ort heißt nicht, dass der Körper schnell ist. Setze in die Funktion der gesuchten Größe ein, die Einheit zeigt, welche das ist.`,
      short: 'In die Funktion der gesuchten Größe einsetzen.',
    },
  },
  {
    id: 'phys-fkt-mittel-statt-momentan',
    course: BEWEGUNG,
    name: 'Mittlere statt momentaner Geschwindigkeit',
    wrongFormula: T`v(t_1) = \frac{x(t_1) - x(0)}{t_1}`,
    why: {
      detailed: T`Verschiebung durch Zeit gibt die **mittlere** Geschwindigkeit über die ganze Zeitspanne, im $x$-$t$-Diagramm die Steigung der Sekante. Gefragt ist die Geschwindigkeit in einem Augenblick: die Steigung der Tangente, also der Wert der Ableitung $v(t) = \dot x(t)$ zu dieser Zeit.`,
      short: 'Momentan heißt: Ableitung zu dieser Zeit, nicht Mittelwert.',
    },
  },
  {
    id: 'phys-fkt-momentan-statt-mittel',
    course: BEWEGUNG,
    name: 'Momentane statt mittlerer Geschwindigkeit',
    wrongFormula: T`\bar v = v(t_2)`,
    why: {
      detailed: T`Die momentane Geschwindigkeit gilt nur in einem Augenblick. Die mittlere fasst die ganze Zeitspanne zusammen: Verschiebung durch Zeitspanne, im $x$-$t$-Diagramm die Steigung der Sekante zwischen den beiden Punkten.`,
      short: T`$\bar v = \frac{\Delta x}{\Delta t}$ über die ganze Zeitspanne.`,
    },
  },
  {
    id: 'phys-fkt-mittel-der-endwerte',
    course: BEWEGUNG,
    name: 'Mittelwert der Geschwindigkeiten an den Enden genommen',
    wrongFormula: T`\bar v = \frac{v(t_1) + v(t_2)}{2}`,
    why: {
      detailed: T`Der Mittelwert der beiden Geschwindigkeiten an den Enden stimmt nur, wenn die Geschwindigkeit gleichmäßig zunimmt, also bei konstanter Beschleunigung. Steht $t^3$ in $x(t)$, ist $v(t)$ eine Parabel, und dazwischen ist der Körper schneller oder langsamer. Rechne mit $\bar v = \frac{x(t_2) - x(t_1)}{t_2 - t_1}$.`,
      short: T`Nur bei konstantem $a$; sonst $\bar v = \frac{\Delta x}{\Delta t}$.`,
    },
  },
  {
    id: 'phys-fkt-nur-endort',
    course: BEWEGUNG,
    name: 'Nur den Endort statt der Verschiebung genommen',
    wrongFormula: T`\Delta x = x(t_2)`,
    why: {
      detailed: T`Die Verschiebung ist der Unterschied der Orte am Ende und am Anfang der Zeitspanne: $\Delta x = x(t_2) - x(t_1)$. Der Ort allein misst vom Nullpunkt der Achse aus, nicht von dort, wo der Körper bei $t_1$ war.`,
      short: T`$\Delta x = x(t_2) - x(t_1)$.`,
    },
  },
  {
    id: 'phys-fkt-differenz-falsch-herum',
    course: BEWEGUNG,
    name: 'Unterschied falsch herum gebildet',
    wrongFormula: T`\Delta x = x(t_1) - x(t_2)`,
    why: {
      detailed: T`Ein Unterschied ist immer „später minus früher“: $\Delta x = x(t_2) - x(t_1)$ mit $t_2 > t_1$. Falsch herum stimmt der Betrag, aber das Vorzeichen nicht, und gerade das Vorzeichen sagt, ob sich der Körper in Richtung der Achse oder gegen sie bewegt hat.`,
      short: 'Später minus früher.',
    },
  },
  {
    id: 'phys-fkt-durch-endzeit',
    course: BEWEGUNG,
    name: 'Durch die Endzeit statt durch die Zeitspanne geteilt',
    wrongFormula: T`\bar v = \frac{\Delta x}{t_2} \text{ statt } \frac{\Delta x}{t_2 - t_1}`,
    why: {
      detailed: T`Die Verschiebung $\Delta x$ geschieht zwischen $t_1$ und $t_2$, also in der Zeitspanne $t_2 - t_1$. Teilt man durch $t_2$, zählt die Zeit vor $t_1$ mit, in der diese Verschiebung gar nicht stattfand.`,
      short: T`Durch die Zeitspanne $t_2 - t_1$ teilen.`,
    },
  },
  {
    id: 'phys-fkt-koeffizient-als-a',
    course: BEWEGUNG,
    name: T`Zahl vor $t^2$ als Beschleunigung genommen`,
    wrongFormula: T`x(t) = 1{,}5\,t^2 \Rightarrow a = 1{,}5\,\mathrm{m/s^2}`,
    why: {
      detailed: T`In $x(t) = x_0 + v_0\,t + \frac{1}{2}\,a\,t^2$ steht vor $t^2$ nur die **halbe** Beschleunigung. Sicher geht es mit zweimal Ableiten: Aus $c\,t^2$ wird erst $2\,c\,t$, dann $2\,c$.`,
      short: T`Vor $t^2$ steht $\frac{a}{2}$; zweimal ableiten.`,
    },
  },
  {
    id: 'phys-fkt-v-durch-t',
    course: BEWEGUNG,
    name: T`Beschleunigung als $\frac{v}{t}$ gerechnet`,
    wrongFormula: T`a = \frac{v(t_1)}{t_1}`,
    why: {
      detailed: T`$\frac{v}{t}$ ist die mittlere Beschleunigung seit dem Start, und auch das nur, wenn der Körper aus dem Stand losfuhr. Die Beschleunigung zu einer Zeit ist die Ableitung der Geschwindigkeit: $a(t) = \dot v(t)$.`,
      short: T`$a(t) = \dot v(t)$, nicht $\frac{v}{t}$.`,
    },
  },
  {
    id: 'phys-fkt-bedingung-a',
    course: BEWEGUNG,
    name: T`Umkehrpunkt mit $a = 0$ gesucht`,
    wrongFormula: T`\text{Umkehr: } a(t) = 0`,
    why: {
      detailed: T`Im Umkehrpunkt wechselt die Bewegung die Richtung. Die Beschleunigung ist dort meist nicht $0$, sie ist es ja, die den Körper umkehren lässt. Überlege, welche Größe im Umkehrpunkt ihr Vorzeichen wechselt und darum einen Augenblick lang $0$ ist.`,
      short: 'Welche Größe wechselt im Umkehrpunkt das Vorzeichen?',
    },
  },
  {
    id: 'phys-fkt-bedingung-v',
    course: BEWEGUNG,
    name: T`Größte Geschwindigkeit mit $v = 0$ gesucht`,
    wrongFormula: T`v_\text{max}\colon\ v(t) = 0`,
    why: {
      detailed: T`Bei $v = 0$ steht der Körper still, dort ist seine Geschwindigkeit gerade nicht am größten. Am größten ist sie am Gipfel der $v$-$t$-Kurve, wo $v(t)$ aufhört zu wachsen. Überlege, was dort für die Steigung der $v$-$t$-Kurve gilt und welche Größe diese Steigung ist.`,
      short: T`Was gilt am Gipfel der $v$-$t$-Kurve für ihre Steigung?`,
    },
  },
  {
    id: 'phys-fkt-bedingung-x',
    course: BEWEGUNG,
    name: T`Bedingung beim Ort gesucht ($x = 0$)`,
    wrongFormula: T`\text{Umkehr: } x(t) = 0`,
    why: {
      detailed: T`$x = 0$ heißt nur: Der Körper ist am Nullpunkt der Achse, und den hat man selbst gewählt. Ob er dort umkehrt oder seine größte Geschwindigkeit hat, sagt das nicht. Überlege, welche Größe sich in dem gesuchten Augenblick besonders verhält.`,
      short: T`$x = 0$ ist nur der selbst gewählte Nullpunkt.`,
    },
  },
  {
    id: 'phys-fkt-spaetere-umkehr',
    course: BEWEGUNG,
    name: 'Die spätere Umkehr statt der ersten genommen',
    wrongFormula: T`t_\mathrm{U} = t_2 \text{ statt } t_1 < t_2`,
    why: {
      detailed: T`Hat $v(t) = 0$ zwei positive Lösungen, kehrt der Körper zweimal um: bei der kleineren Zeit zum ersten Mal, bei der größeren wieder zurück in die alte Richtung. Gefragt ist die erste, also die kleinere Zeit.`,
      short: 'Zum ersten Mal: die kleinere Zeit.',
    },
  },
  {
    id: 'phys-fkt-weg-gleich-verschiebung',
    course: BEWEGUNG,
    name: 'Weg mit Umkehr wie die Verschiebung gerechnet',
    wrongFormula: T`s = |x(t_2) - x(0)|`,
    why: {
      detailed: T`Kehrt der Körper unterwegs um, hebt sich ein Teil der Verschiebung auf: Was er zurückfährt, zieht sie wieder ab. Der Weg zählt aber jedes Stück voll. Teile darum am Umkehrpunkt und zähle beide Stücke mit ihrem Betrag zusammen.`,
      short: 'Am Umkehrpunkt teilen, beide Stücke zählen.',
    },
  },
  {
    id: 'phys-fkt-weg-ohne-rueckweg',
    course: BEWEGUNG,
    name: 'Nur den Weg bis zur Umkehr gezählt',
    wrongFormula: T`s = |x(t_\mathrm{U}) - x(0)|`,
    why: {
      detailed: T`Nach der Umkehr ist der Körper nicht stehen geblieben; er fährt bis zum Ende der Zeitspanne zurück. Auch dieses Stück gehört zum Weg: $|x(t_2) - x(t_\mathrm{U})|$ kommt dazu.`,
      short: 'Der Rückweg zählt mit.',
    },
  },
  {
    id: 'phys-fkt-ursprungsgerade',
    course: BEWEGUNG,
    name: 'Gerade durch den Nullpunkt angenommen',
    wrongFormula: T`v = \frac{x_\mathrm{B}}{t_\mathrm{B}}`,
    why: {
      detailed: T`Ein Wert durch seine Zeit ist nur dann die Steigung, wenn die Gerade durch den Nullpunkt geht, wenn also der Startwert $0$ ist. Hier ist er es nicht. Die Steigung kommt aus zwei Messpunkten: Unterschied der Werte durch Unterschied der Zeiten.`,
      short: 'Steigung aus zwei Punkten: Unterschied durch Unterschied.',
    },
  },
  {
    id: 'phys-fkt-steigung-kehrwert',
    course: BEWEGUNG,
    name: T`Steigung falsch herum: $\frac{\Delta t}{\Delta x}$`,
    wrongFormula: T`v = \frac{\Delta t}{\Delta x}`,
    why: {
      detailed: T`Die Steigung ist „hoch durch rüber“: Unterschied der Werte auf der senkrechten Achse durch Unterschied der Zeiten auf der waagerechten. Falsch herum hat das Ergebnis die umgedrehte Einheit, etwa $\mathrm{s/m}$ statt $\mathrm{m/s}$.`,
      short: T`Steigung $= \frac{\Delta x}{\Delta t}$; Einheit prüfen.`,
    },
  },
  {
    id: 'phys-fkt-erster-messwert',
    course: BEWEGUNG,
    name: 'Ersten Messwert als Startwert genommen',
    wrongFormula: T`x_0 = x_\mathrm{A} \text{ bei } t_\mathrm{A} \ne 0`,
    why: {
      detailed: T`Der Startwert ist der Wert bei $t = 0$, der Achsenabschnitt der Geraden. Der erste Messpunkt liegt aber später. Von ihm aus geht man auf der Geraden um seine Zeit zurück: $x_0 = x_\mathrm{A} - v\,t_\mathrm{A}$.`,
      short: T`Startwert bei $t = 0$, nicht beim ersten Messpunkt.`,
    },
  },
  {
    id: 'phys-fkt-achsenabschnitt-vorzeichen',
    course: BEWEGUNG,
    name: 'Achsenabschnitt in die falsche Richtung gerechnet',
    wrongFormula: T`x_0 = x_\mathrm{A} + v\,t_\mathrm{A}`,
    why: {
      detailed: T`Von $t_\mathrm{A}$ zurück nach $t = 0$ geht es auf der Geraden rückwärts in der Zeit: Was in dieser Zeit dazukam, wird abgezogen. Aus $x_\mathrm{A} = v\,t_\mathrm{A} + x_0$ folgt $x_0 = x_\mathrm{A} - v\,t_\mathrm{A}$.`,
      short: T`$x_0 = x_\mathrm{A} - v\,t_\mathrm{A}$.`,
    },
  },
  {
    id: 'phys-fkt-steigung-achsenabschnitt-vertauscht',
    course: BEWEGUNG,
    name: 'Steigung und Achsenabschnitt vertauscht',
    wrongFormula: T`x(t) = x_0\,t + v`,
    why: {
      detailed: T`In der Geraden $x(t) = v\,t + x_0$ steht die Steigung vor $t$ und der Achsenabschnitt allein. Die Einheiten zeigen es: $v\,t$ ist in $\mathrm{m/s} \cdot \mathrm{s} = \mathrm{m}$, und $x_0$ ist schon in $\mathrm{m}$.`,
      short: T`$x(t) = v\,t + x_0$: Steigung vor $t$.`,
    },
  },
  // ---------------------------------------------------------------- Kräfte: Freikörperbild (Schritt 3a-1)
  {
    id: 'phys-fk-gegenkraft',
    course: KRAEFTE,
    name: 'Gegenkraft auf die Unterlage ins Freikörperbild gezeichnet',
    wrongFormula: T`F'_\mathrm{N} \text{ im Bild des Buchs}`,
    why: {
      detailed: T`Die Gegenkraft $F'_\mathrm{N}$ übt der Körper auf seine Unterlage aus; sie wirkt auf die Unterlage, nicht auf den Körper. Ins Freikörperbild gehören nur Kräfte **auf** den freigeschnittenen Körper. Kraft und Gegenkraft nach dem 3. Axiom wirken immer auf verschiedene Körper.`,
      short: 'Die Gegenkraft wirkt auf die Unterlage, nicht auf den Körper.',
    },
  },
  {
    id: 'phys-fk-anderer-koerper',
    course: KRAEFTE,
    name: 'Kraft auf einen anderen Körper eingezeichnet',
    wrongFormula: T`F_{\mathrm{G},2} \text{ im Bild von Körper 1}`,
    why: {
      detailed: 'Diese Kraft wirkt auf einen anderen Körper, zum Beispiel die Gewichtskraft der oberen Kiste oder die Seilkraft an der Kabine. Ins Freikörperbild gehören nur Kräfte, die auf den freigeschnittenen Körper wirken; was ein anderer Körper erfährt, kommt in dessen eigenes Bild.',
      short: 'Nur Kräfte auf den freigeschnittenen Körper.',
    },
  },
  {
    id: 'phys-fk-ohne-beruehrung',
    course: KRAEFTE,
    name: 'Kraft von etwas, das den Körper nicht berührt',
    wrongFormula: T`F_\mathrm{Hand} \text{ nach dem Abwurf}`,
    why: {
      detailed: 'Ohne Berührung wirkt auf einen Körper nur die Gewichtskraft. Jede andere Kraft braucht eine Berührstelle: eine Unterlage, ein Seil, eine Stange, eine Wand. Was den Körper nicht berührt (die Hand nach dem Wurf, die Decke über dem Seil, der Motor des Lkw), übt keine Kraft auf ihn aus.',
      short: 'Ohne Berührung wirkt nur die Gewichtskraft.',
    },
  },
  {
    id: 'phys-fk-bewegungskraft',
    course: KRAEFTE,
    name: 'Kraft in Bewegungsrichtung eingezeichnet',
    wrongFormula: T`F_\mathrm{B} \text{ in Bewegungsrichtung}`,
    why: {
      detailed: 'Eine Bewegung braucht keine Kraft, nur eine Änderung der Bewegung (1. Axiom, Trägheitsprinzip). Ein Körper bewegt sich weiter, weil er träge ist. Kein anderer Körper übt eine „Kraft in Bewegungsrichtung“ aus, auch nicht nach einem Wurf.',
      short: 'Bewegung braucht keine Kraft, nur eine Änderung der Bewegung.',
    },
  },
  {
    id: 'phys-fk-hangabtrieb-doppelt',
    course: KRAEFTE,
    name: 'Hangabtrieb zusätzlich zur Gewichtskraft',
    wrongFormula: T`F_\mathrm{G} \text{ und } F_\mathrm{H} \text{ im selben Bild}`,
    why: {
      detailed: T`Die Hangabtriebskraft $F_\mathrm{H} = F_\mathrm{G} \sin\alpha$ ist der Anteil der Gewichtskraft längs der Ebene, keine eigene Kraft. Neben $F_\mathrm{G}$ gezeichnet zählt sie doppelt. Zerlegt wird erst beim Rechnen, und dann statt $F_\mathrm{G}$.`,
      short: 'Der Hangabtrieb ist ein Teil der Gewichtskraft.',
    },
  },
  {
    id: 'phys-fk-normal-senkrecht',
    course: KRAEFTE,
    name: 'Normalkraft senkrecht nach oben statt senkrecht zur Fläche',
    wrongFormula: T`F_\mathrm{N} \uparrow \text{ auf der schiefen Ebene}`,
    why: {
      detailed: '„Normal“ heißt senkrecht zur Fläche: Die Normalkraft steht senkrecht auf der Fläche, die drückt. Auf einer schiefen Ebene zeigt sie darum schräg von der Ebene weg, an einer Wand waagrecht von der Wand weg; senkrecht nach oben nur auf einer waagrechten Unterlage.',
      short: 'Die Normalkraft steht senkrecht auf der Fläche.',
    },
  },
  {
    id: 'phys-fk-gewicht-schraeg',
    course: KRAEFTE,
    name: 'Gewichtskraft senkrecht zur Ebene statt senkrecht nach unten',
    wrongFormula: T`F_\mathrm{G} \perp \text{Ebene}`,
    why: {
      detailed: T`Die Gewichtskraft zeigt immer senkrecht nach unten, zum Erdmittelpunkt, egal wie die Unterlage liegt. Senkrecht zur Ebene zeigt nur ihr Anteil $F_{\mathrm{G},\perp} = F_\mathrm{G} \cos\alpha$.`,
      short: 'Die Gewichtskraft zeigt immer senkrecht nach unten.',
    },
  },
  {
    id: 'phys-fk-reibung-richtung',
    course: KRAEFTE,
    name: 'Reibung in die falsche Richtung',
    wrongFormula: T`F_\mathrm{RG} \text{ in Bewegungsrichtung}`,
    why: {
      detailed: 'Reibung wirkt gegen die Bewegung relativ zur Unterlage: Gleitreibung gegen das Rutschen, Haftreibung gegen das Rutschen, das ohne sie einsetzen würde. Frage dich: Wohin würde der Körper ohne Reibung rutschen? Die Reibung zeigt in die andere Richtung, beim anfahrenden Lkw deshalb sogar in Fahrtrichtung.',
      short: 'Reibung wirkt gegen das (drohende) Rutschen.',
    },
  },
  {
    id: 'phys-fk-reibung-ohne-grund',
    course: KRAEFTE,
    name: 'Reibung, wo keine wirkt',
    wrongFormula: T`F_\mathrm{RH} \text{ beim Buch auf dem Tisch}`,
    why: {
      detailed: T`Die Haftreibung ist nur so groß wie nötig, um ein Rutschen zu verhindern. Zieht oder schiebt nichts längs der Fläche, ist sie $0$. Auf einer glatten Fläche (Reibung vernachlässigbar) gibt es auch keine Gleitreibung.`,
      short: 'Ohne Grund zum Rutschen keine Reibung.',
    },
  },
  {
    id: 'phys-fk-traegheitskraft',
    course: KRAEFTE,
    name: 'Trägheitskraft im ruhenden Bezugssystem',
    wrongFormula: T`F_\mathrm{T} = -m\,a \text{ im Bild von außen}`,
    why: {
      detailed: T`Eine Trägheitskraft $\vec F_\mathrm{T} = -m\,\vec a$ gibt es nur, wenn man im beschleunigten System mitfährt (d’Alembert). Im Freikörperbild von außen wirkt sie nicht: Dort sorgen die echten Kräfte für die Beschleunigung, $\sum \vec F = m\,\vec a$, und die resultierende Kraft zeigt in Richtung der Beschleunigung.`,
      short: 'Trägheitskräfte gibt es nur im mitbeschleunigten System.',
    },
  },
  {
    id: 'phys-fk-seil-richtung',
    course: KRAEFTE,
    name: 'Seilkraft nicht längs des Seils',
    wrongFormula: T`F_\mathrm{S} \uparrow \text{ bei schrägem Seil}`,
    why: {
      detailed: 'Ein Seil kann nur ziehen, und zwar längs des Seils. Jede Seilkraft zeigt darum vom Körper weg in Richtung ihres Seils; bei schrägen Seilen schräg nach oben, nicht senkrecht.',
      short: 'Eine Seilkraft zeigt längs ihres Seils.',
    },
  },
  {
    id: 'phys-fk-gewicht-vergessen',
    course: KRAEFTE,
    name: 'Gewichtskraft vergessen',
    wrongFormula: T`\text{Freikörperbild ohne } F_\mathrm{G}`,
    why: {
      detailed: T`Auf jeden Körper mit Masse wirkt die Gewichtskraft $F_\mathrm{G} = m\,g$, senkrecht nach unten, auch ohne Berührung. Sie fehlt in keinem Freikörperbild auf der Erde.`,
      short: 'Die Gewichtskraft wirkt immer.',
    },
  },
  {
    id: 'phys-fk-normal-vergessen',
    course: KRAEFTE,
    name: 'Kraft einer Fläche vergessen (Normalkraft)',
    wrongFormula: T`\text{Freikörperbild ohne } F_\mathrm{N}`,
    why: {
      detailed: 'Jede Fläche, die den Körper berührt und drückt, übt eine Kraft senkrecht zur Berührfläche aus: die Normalkraft, bei einem Körper obendrauf seine Druckkraft. Gehe um den Körper herum und suche alle Berührstellen.',
      short: 'Jede drückende Fläche liefert eine Kraft.',
    },
  },
  {
    id: 'phys-fk-reibung-vergessen',
    course: KRAEFTE,
    name: 'Reibungskraft vergessen',
    wrongFormula: T`\text{Freikörperbild ohne } F_\mathrm{R}`,
    why: {
      detailed: 'Rutscht der Körper über eine raue Fläche, wirkt Gleitreibung gegen das Rutschen. Liegt er still, obwohl ihn etwas längs der Fläche zieht (Hangabtrieb, anfahrender Lkw), hält ihn die Haftreibung. Beides ist eine Kraft der Fläche längs der Berührfläche.',
      short: 'Rutschen oder drohendes Rutschen: Reibung.',
    },
  },
  {
    id: 'phys-fk-zug-vergessen',
    course: KRAEFTE,
    name: 'Kraft eines Seils oder einer Stange vergessen',
    wrongFormula: T`\text{Freikörperbild ohne } F_\mathrm{S}`,
    why: {
      detailed: 'Ein Seil, das am Körper befestigt ist, zieht längs des Seils; eine Stange, die gegen den Körper drückt, drückt. Beides sind Kräfte an einer Berührstelle und gehören ins Freikörperbild.',
      short: 'Seil und Stange berühren den Körper: Sie üben eine Kraft aus.',
    },
  },
  {
    id: 'phys-fk-res-bewegung',
    course: KRAEFTE,
    name: 'Resultierende Kraft in Bewegungsrichtung angenommen',
    wrongFormula: T`\textstyle\sum \vec F \parallel \vec v`,
    why: {
      detailed: T`Die resultierende Kraft zeigt in Richtung der Beschleunigung, nicht der Bewegung: $\sum \vec F = m\,\vec a$. Bei gleichbleibender Geschwindigkeit ist sie $0$, beim Bremsen zeigt sie gegen die Bewegung.`,
      short: T`$\sum \vec F$ zeigt wie $\vec a$, nicht wie $\vec v$.`,
    },
  },
  {
    id: 'phys-fk-res-null',
    course: KRAEFTE,
    name: 'Resultierende Kraft null, obwohl der Körper beschleunigt',
    wrongFormula: T`\textstyle\sum \vec F = \vec 0 \text{ bei } a \neq 0`,
    why: {
      detailed: T`Ändert sich die Geschwindigkeit nach Betrag oder Richtung (schneller, langsamer, Wurf), gibt es eine Beschleunigung. Nach dem 2. Axiom ist dann $\sum \vec F = m\,\vec a$ nicht $0$. Nur in Ruhe und bei gleichförmiger Bewegung heben sich die Kräfte auf.`,
      short: T`Beschleunigt heißt: $\sum \vec F \neq \vec 0$.`,
    },
  },
  {
    id: 'phys-fk-res-einzelkraft',
    course: KRAEFTE,
    name: 'Eine einzelne Kraft für die resultierende gehalten',
    wrongFormula: T`\textstyle\sum \vec F = \vec F_\mathrm{G}`,
    why: {
      detailed: 'Die resultierende Kraft ist die Summe **aller** Kräfte im Freikörperbild, nicht eine von ihnen. Die Gewichtskraft, eine Seilkraft oder der Hangabtrieb allein sagen nichts; erst zusammen mit den anderen Kräften ergibt sich, ob und wohin der Körper beschleunigt.',
      short: 'Resultierende: Summe aller Kräfte.',
    },
  },
  {
    id: 'phys-fk-res-reibung',
    course: KRAEFTE,
    name: 'Resultierende Kraft gegen die Bewegung, obwohl der Körper nicht bremst',
    wrongFormula: T`\textstyle\sum \vec F \text{ gegen } \vec v \text{ bei } v = \text{konst.}`,
    why: {
      detailed: T`Reibung bremst nur, wenn sie größer ist als die Kräfte, die vorantreiben. Bleibt die Geschwindigkeit gleich oder wächst sie, zeigt die resultierende Kraft nicht gegen die Bewegung: Sie ist $0$ bzw. zeigt in Richtung der Beschleunigung.`,
      short: 'Gegen die Bewegung nur beim Bremsen.',
    },
  },
  {
    id: 'phys-fk-vergleich-gleich',
    course: KRAEFTE,
    name: 'Kräfte gleich groß angenommen, obwohl der Körper beschleunigt',
    wrongFormula: T`F_\mathrm{N} = F_\mathrm{G} \text{ im anfahrenden Aufzug}`,
    why: {
      detailed: T`Gleich groß sind die beiden Kräfte nur, wenn der Körper ruht oder sich gleichförmig bewegt. Beschleunigt er längs der beiden Kräfte, muss nach $\sum \vec F = m\,\vec a$ die Kraft in Richtung der Beschleunigung größer sein. Auch die Seilkraft an einer Rolle ist darum nicht einfach die Gewichtskraft des hängenden Körpers.`,
      short: 'Beschleunigt: Die Kraft in Richtung von a ist größer.',
    },
  },
  {
    id: 'phys-fk-vergleich-richtung',
    course: KRAEFTE,
    name: 'Größer und kleiner nach der Fahrtrichtung statt nach der Beschleunigung',
    wrongFormula: T`F_\mathrm{N} < F_\mathrm{G} \text{ beim Bremsen abwärts}`,
    why: {
      detailed: T`Welche Kraft größer ist, entscheidet die Richtung der Beschleunigung, nicht die der Fahrt; beim Bremsen zeigen die beiden in entgegengesetzte Richtungen. Stelle das 2. Axiom längs der Beschleunigung auf.`,
      short: 'Entscheidend ist die Richtung von a.',
    },
  },
  {
    id: 'phys-fk-vergleich-gegen',
    course: KRAEFTE,
    name: 'Die Kraft gegen die Beschleunigung für die größere gehalten',
    wrongFormula: T`F_\mathrm{S} > F_{\mathrm{G},2} \text{ beim sinkenden Körper}`,
    why: {
      detailed: T`Nach $\sum \vec F = m\,\vec a$ muss die Kraft in Richtung der Beschleunigung größer sein als die Kraft dagegen, sonst gäbe es diese Beschleunigung nicht. Prüfe zuerst, wohin der Körper beschleunigt wird.`,
      short: 'Die Kraft in Richtung von a ist die größere.',
    },
  },
  // ---------------------------------------------------------------- Kräfte: 3. Axiom (Schritt 3a-1)
  {
    id: 'phys-fk-paar-gleichgewicht',
    course: KRAEFTE,
    name: 'Kräfte im Gleichgewicht für Kraft und Gegenkraft gehalten',
    wrongFormula: T`F_\mathrm{G} \text{ als Gegenkraft von } F_\mathrm{N}`,
    why: {
      detailed: 'Zwei Kräfte auf denselben Körper sind nie Kraft und Gegenkraft, auch wenn sie entgegengesetzt zeigen; heben sie sich auf, ist das Gleichgewicht (1. Axiom). Kraft und Gegenkraft nach dem 3. Axiom gehören zur selben Wechselwirkung zweier Körper und wirken auf verschiedene Körper.',
      short: 'Kräfte auf denselben Körper sind kein Paar nach dem 3. Axiom.',
    },
  },
  {
    id: 'phys-fk-paar-andere',
    course: KRAEFTE,
    name: 'Gegenkraft aus einer anderen Wechselwirkung gewählt',
    wrongFormula: T`F'_\mathrm{N} \text{ als Gegenkraft von } F_\mathrm{G}`,
    why: {
      detailed: 'Zu jeder Kraft gehört genau eine Gegenkraft: die derselben Wechselwirkung, mit vertauschten Körpern. Zieht die Erde den Körper an, zieht der Körper die Erde an; drückt der Tisch auf das Buch, drückt das Buch auf den Tisch. Eine Kraft aus einer anderen Paarung ist nicht die Gegenkraft.',
      short: 'Gegenkraft: dieselbe Wechselwirkung, Körper vertauscht.',
    },
  },
  {
    id: 'phys-fk-paar-keine',
    course: KRAEFTE,
    name: 'Keine Gegenkraft angenommen',
    wrongFormula: T`\text{Gegenkraft nur bei Bewegung}`,
    why: {
      detailed: 'Nach dem 3. Axiom gibt es zu jeder Kraft eine Gegenkraft, immer: in Ruhe und in Bewegung, mit und ohne Berührung. Auch ein kleiner Körper zieht die Erde an; die Erde ist nur so schwer, dass man ihre Bewegung nicht merkt.',
      short: 'Zu jeder Kraft gibt es eine Gegenkraft.',
    },
  },
  {
    id: 'phys-fk-paar-richtung',
    course: KRAEFTE,
    name: 'Gegenkraft in dieselbe Richtung',
    wrongFormula: T`\vec F_{2 \to 1} = \vec F_{1 \to 2}`,
    why: {
      detailed: T`Nach dem 3. Axiom gilt $\vec F_{1 \to 2} = -\vec F_{2 \to 1}$: Die Gegenkraft ist gleich groß, zeigt aber genau entgegengesetzt.`,
      short: 'Gegenkraft: entgegengesetzt gerichtet.',
    },
  },
  {
    id: 'phys-fk-paar-betrag',
    course: KRAEFTE,
    name: 'Gegenkraft kleiner oder größer angenommen',
    wrongFormula: T`F_{\text{Erde} \to \text{Ball}} > F_{\text{Ball} \to \text{Erde}}`,
    why: {
      detailed: T`Kraft und Gegenkraft sind immer gleich groß, $|\vec F_{1 \to 2}| = |\vec F_{2 \to 1}|$, auch wenn ein Körper viel schwerer ist oder beschleunigt. Ob und wie stark ein Körper beschleunigt, entscheidet die Summe aller Kräfte auf ihn und seine Masse, nicht dieses Paar.`,
      short: 'Kraft und Gegenkraft sind immer gleich groß.',
    },
  },
  // ---------------------------------------------------------------- Kräfte: Kraft und Beschleunigung (Schritt 3a-2)
  {
    id: 'phys-kb-mal-geteilt',
    course: KRAEFTE,
    name: T`Bei $F = m\,a$ mal und geteilt verwechselt`,
    wrongFormula: T`a = F \cdot m`,
    why: {
      detailed: T`Im 2. Axiom $F = m\,a$ steht die Kraft allein, Masse und Beschleunigung sind Faktoren. Gesucht ist ein Faktor? Dann teilt man die Kraft durch den anderen. Die Einheit zeigt den Fehler: $\mathrm{N} \cdot \mathrm{kg}$ oder $\frac{\mathrm{kg}}{\mathrm{m/s^2}}$ ist weder eine Beschleunigung noch eine Kraft.`,
      short: T`$F = m\,a$: Faktor gesucht, also teilen.`,
    },
  },
  {
    id: 'phys-kb-kehrwert',
    course: KRAEFTE,
    name: T`$F = m\,a$ falsch herum umgestellt (Kehrwert)`,
    wrongFormula: T`a = \frac{m}{F}`,
    why: {
      detailed: T`Aus $F = m\,a$ folgt durch Teilen durch $m$ bzw. durch $a$: Die Kraft steht oben, im Zähler. Andersherum kommt die Einheit verkehrt heraus, etwa $\frac{\mathrm{kg}}{\mathrm{N}} = \frac{\mathrm{s^2}}{\mathrm{m}}$ statt $\mathrm{m/s^2}$. Mehr Kraft muss mehr Beschleunigung geben, mehr Masse weniger.`,
      short: 'Die Kraft gehört in den Zähler.',
    },
  },
  {
    id: 'phys-kb-g-eingemischt',
    course: KRAEFTE,
    name: T`Fallbeschleunigung $g$ eingemischt`,
    wrongFormula: T`F = m\,g \text{ statt } F = m\,a`,
    why: {
      detailed: T`$m\,g$ ist die Gewichtskraft, sie zeigt senkrecht nach unten. Längs einer waagrechten Fahrt zählt das 2. Axiom mit der Beschleunigung der Fahrt: $F_\mathrm{res} = m\,a$. Die Fallbeschleunigung $g$ gehört nur dazu, wo die Gewichtskraft selbst längs der Bewegung wirkt (Fall, Aufzug, schiefe Ebene).`,
      short: T`Längs der Fahrt: $m\,a$, nicht $m\,g$.`,
    },
  },
  {
    id: 'phys-kb-gegen-addiert',
    course: KRAEFTE,
    name: 'Entgegengesetzte Kräfte addiert',
    wrongFormula: T`F_\mathrm{res} = F_\mathrm{A} + F_\mathrm{W}`,
    why: {
      detailed: T`Kräfte längs einer Geraden addiert man mit Vorzeichen: in Fahrtrichtung plus, dagegen minus. Der Widerstand zeigt gegen die Fahrt, er verkleinert die resultierende Kraft. Zeichne beide Kräfte als Pfeile und lies ab, ob sie in dieselbe Richtung zeigen.`,
      short: 'Gegenrichtung: abziehen.',
    },
  },
  {
    id: 'phys-kb-mit-abgezogen',
    course: KRAEFTE,
    name: 'Gleichgerichtete Kräfte abgezogen',
    wrongFormula: T`F_\mathrm{res} = F_1 - F_2 \text{ bei gleicher Richtung}`,
    why: {
      detailed: T`Zeigen zwei Kräfte in dieselbe Richtung, verstärken sie sich: Die resultierende Kraft ist ihre Summe. Abziehen gilt nur für Kräfte in entgegengesetzte Richtungen. Auch Bremskraft und Fahrwiderstand zeigen beide gegen die Fahrt.`,
      short: 'Gleiche Richtung: addieren.',
    },
  },
  {
    id: 'phys-kb-kraft-vergessen',
    course: KRAEFTE,
    name: 'Eine Kraft längs der Bewegung vergessen',
    wrongFormula: T`F_\mathrm{A} = m\,a \text{ trotz } F_\mathrm{W}`,
    why: {
      detailed: T`Im 2. Axiom steht die resultierende Kraft, die Summe **aller** Kräfte längs der Bewegung, nicht eine einzelne. Gehe das Freikörperbild durch: Antrieb, Bremse, Widerstand, Reibung und jede weitere Kraft längs der Fahrt gehören mit Vorzeichen in die Summe.`,
      short: 'Alle Kräfte längs der Bewegung zählen.',
    },
  },
  {
    id: 'phys-kb-masse-nicht-kg',
    course: KRAEFTE,
    name: 'Masse nicht in Kilogramm umgerechnet',
    wrongFormula: T`F = 18\,\mathrm{t} \cdot 2\,\mathrm{m/s^2} = 36\,\mathrm{N}`,
    why: {
      detailed: T`Ein Newton ist $1\,\mathrm{kg{\cdot}m/s^2}$: Die Masse gehört in Kilogramm in die Formel. Es gilt $1\,\mathrm{t} = 1000\,\mathrm{kg}$ und $1\,\mathrm{g} = 10^{-3}\,\mathrm{kg}$. Bleibt die Masse in Tonnen oder Gramm, liegt das Ergebnis um den Faktor 1000 daneben.`,
      short: 'Masse in Kilogramm einsetzen.',
    },
  },
  {
    id: 'phys-kb-widerstand-falsch',
    course: KRAEFTE,
    name: 'Fahrwiderstand mit falschem Vorzeichen',
    wrongFormula: T`F_\mathrm{A} = m\,a - F_\mathrm{W}`,
    why: {
      detailed: T`Der Widerstand zeigt immer gegen die Bewegung. Beim Anfahren muss der Antrieb ihn zusätzlich überwinden, er kommt also zu $m\,a$ dazu; beim Bremsen hilft er mit, die Bremse muss weniger leisten. Schreibe den Ansatz mit Vorzeichen in Fahrtrichtung auf und stelle erst dann um.`,
      short: 'Widerstand zeigt gegen die Bewegung.',
    },
  },
  {
    id: 'phys-kb-masse-vergessen',
    course: KRAEFTE,
    name: 'Masse in der allgemeinen Lösung vergessen',
    wrongFormula: T`t = \frac{v}{F_\mathrm{A} - F_\mathrm{W}}`,
    why: {
      detailed: T`Aus der Kraft wird erst über die Masse eine Beschleunigung: $a = \frac{F_\mathrm{res}}{m}$. Fehlt $m$, stimmt die Einheit nicht: $\frac{\mathrm{m/s}}{\mathrm{N}}$ ist keine Zeit. Ein schwerer Körper braucht bei gleicher Kraft länger.`,
      short: T`$a = \frac{F_\mathrm{res}}{m}$: die Masse nicht vergessen.`,
    },
  },
  {
    id: 'phys-kb-grenzfall',
    course: KRAEFTE,
    name: 'Grenzfall der allgemeinen Lösung falsch gelesen',
    wrongFormula: T`F_\mathrm{A} \to F_\mathrm{W}\colon\ t \to 0`,
    why: {
      detailed: 'Ein Grenzfall prüft die allgemeine Lösung: Sieh nach, wo die Größe steht. Wird ein Nenner klein, wird der Bruch groß; fällt ein Summand weg, bleibt der Rest. Das Ergebnis muss zur Physik passen, etwa zum 1. Axiom: Ohne resultierende Kraft ändert sich die Geschwindigkeit nicht.',
      short: 'Nachsehen, wo die Größe in der Lösung steht.',
    },
  },
  // ---------------------------------------------------------------- Kräfte: Gewicht und Gravitation (Schritt 3a-3)
  {
    id: 'phys-grav-masse-gewicht',
    course: KRAEFTE,
    name: 'Masse und Gewichtskraft verwechselt',
    wrongFormula: T`F_\mathrm{G} = 70\,\mathrm{N} \text{ für } m = 70\,\mathrm{kg}`,
    why: {
      detailed: T`Die Masse (in $\mathrm{kg}$) gehört zum Körper: Sie sagt, wie träge er ist und wie viel Stoff er hat, und sie ist überall gleich. Die Gewichtskraft (in $\mathrm{N}$) ist die Kraft, mit der ein Himmelskörper ihn anzieht: $F_\mathrm{G} = m\,g$. Zwischen beiden steht immer die Fallbeschleunigung $g$ des Orts, darum sind die Zahlen verschieden.`,
      short: T`$F_\mathrm{G} = m\,g$: Zwischen Masse und Gewichtskraft steht $g$.`,
    },
  },
  {
    id: 'phys-grav-g-erde',
    course: KRAEFTE,
    name: T`Mit $g$ der Erde statt mit $g$ des Himmelskörpers gerechnet`,
    wrongFormula: T`F_\mathrm{G} = m \cdot 9{,}81\,\mathrm{m/s^2} \text{ auf dem Mond}`,
    why: {
      detailed: T`Die Fallbeschleunigung hängt vom Himmelskörper ab: Auf dem Mond ist sie viel kleiner als auf der Erde, auf dem Jupiter größer. Für die Gewichtskraft an einem Ort zählt das $g$ dieses Orts. Auch die Gewichtskraft von der Erde gilt dort nicht mehr; gleich bleibt nur die Masse.`,
      short: T`Am anderen Ort mit dessen $g$ rechnen.`,
    },
  },
  {
    id: 'phys-grav-masse-aendert',
    course: KRAEFTE,
    name: 'Masse umgerechnet, als hinge sie vom Ort ab',
    wrongFormula: T`m_\mathrm{Mond} = m \cdot \frac{g_\mathrm{Mond}}{g}`,
    why: {
      detailed: T`Die Masse eines Körpers ist überall gleich: auf der Erde, auf dem Mond und im Weltraum. Sie misst seine Trägheit und die Menge an Stoff, und beides ändert sich nicht, wenn man ihn woandershin bringt. Mit dem Ort ändert sich nur die Gewichtskraft, weil sich $g$ ändert.`,
      short: 'Die Masse ist überall gleich.',
    },
  },
  {
    id: 'phys-grav-gewicht-eingesetzt',
    course: KRAEFTE,
    name: T`Gewichtskraft statt Masse in $F_\mathrm{G} = m\,g$ eingesetzt`,
    wrongFormula: T`F_\mathrm{Mond} = F_\mathrm{G} \cdot g_\mathrm{Mond}`,
    why: {
      detailed: T`In $F_\mathrm{G} = m\,g$ gehört die Masse in Kilogramm. Ist nur die Gewichtskraft auf der Erde bekannt, holt man daraus zuerst die Masse und rechnet erst dann mit dem $g$ des anderen Orts. Die Einheit zeigt den Fehler: $\mathrm{N} \cdot \mathrm{m/s^2}$ ist keine Kraft.`,
      short: 'Erst die Masse, dann mit dem neuen $g$.',
    },
  },
  {
    id: 'phys-grav-r-nicht-quadriert',
    course: KRAEFTE,
    name: 'Abstand nicht quadriert',
    wrongFormula: T`F_\mathrm{G} = G\,\frac{m_1\,m_2}{r}`,
    why: {
      detailed: T`Die Gravitation fällt mit dem **Quadrat** des Abstands der Mittelpunkte: Doppelter Abstand gibt ein Viertel der Kraft, nicht die Hälfte. Das gilt auch für die Fallbeschleunigung eines Himmelskörpers und für jede Faktorfrage dazu. Die Einheit prüft es: Nur mit $r^2$ im Nenner ergibt $G$ in $\mathrm{m^3/(kg{\cdot}s^2)}$ eine Kraft in Newton.`,
      short: T`Der Abstand steht als $r^2$ im Nenner.`,
    },
  },
  {
    id: 'phys-grav-oberflaeche',
    course: KRAEFTE,
    name: 'Abstand der Oberflächen bzw. Höhe statt Abstand der Mittelpunkte',
    wrongFormula: T`r = h`,
    why: {
      detailed: T`Im Gravitationsgesetz ist $r$ der Abstand der **Mittelpunkte** der beiden Körper, nicht der Abstand ihrer Oberflächen und nicht die Höhe über dem Boden. Vom Mittelpunkt eines Himmelskörpers bis zu seiner Oberfläche ist es noch einmal sein Radius. Umgekehrt ist die Höhe über dem Boden kleiner als der Abstand der Mittelpunkte.`,
      short: T`$r$ ist der Abstand der Mittelpunkte.`,
    },
  },
  {
    id: 'phys-grav-luecke-vergessen',
    course: KRAEFTE,
    name: 'Höhe bzw. freien Abstand beim Abstand der Mittelpunkte vergessen',
    wrongFormula: T`r = R \text{ für einen Satelliten}`,
    why: {
      detailed: T`Der Abstand der Mittelpunkte setzt sich aus allen Stücken der Verbindungslinie zusammen: Radius, freier Abstand bzw. Höhe und, bei zwei Kugeln, der zweite Radius. Nur mit den Radien rechnet man so, als lägen die Körper aneinander bzw. als läge der Satellit auf dem Boden.`,
      short: 'Alle Stücke der Verbindungslinie zählen.',
    },
  },
  {
    id: 'phys-grav-summe',
    course: KRAEFTE,
    name: 'Massen addiert statt malgenommen',
    wrongFormula: T`F_\mathrm{G} = G\,\frac{m_1 + m_2}{r^2}`,
    why: {
      detailed: T`Im Gravitationsgesetz stehen die Massen als Produkt: Verdoppelt man eine von beiden, verdoppelt sich die Kraft. Mit der Summe stimmt auch die Einheit nicht: $\frac{\mathrm{m^3}}{\mathrm{kg{\cdot}s^2}} \cdot \frac{\mathrm{kg}}{\mathrm{m^2}} = \mathrm{m/s^2}$ ist eine Beschleunigung, keine Kraft.`,
      short: 'Die Massen werden malgenommen.',
    },
  },
  {
    id: 'phys-grav-g-statt-gamma',
    course: KRAEFTE,
    name: T`Fallbeschleunigung $g$ statt Gravitationskonstante $G$`,
    wrongFormula: T`F_\mathrm{G} = g\,\frac{m_1\,m_2}{r^2}`,
    why: {
      detailed: T`Groß-$G$ ist die Gravitationskonstante, $G = 6{,}674 \cdot 10^{-11}\,\mathrm{m^3/(kg{\cdot}s^2)}$, für alle Körper dieselbe. Klein-$g$ ist die Fallbeschleunigung an einem bestimmten Ort, etwa $9{,}81\,\mathrm{m/s^2}$ an der Erdoberfläche; sie folgt erst aus dem Gravitationsgesetz. Mit $g$ wird die Kraft um viele Zehnerpotenzen zu groß, und die Einheit stimmt nicht.`,
      short: T`Im Gravitationsgesetz steht Groß-$G$.`,
    },
  },
  {
    id: 'phys-grav-r-im-zaehler',
    course: KRAEFTE,
    name: 'Abstand bzw. Radius in den Zähler gesetzt',
    wrongFormula: T`F_\mathrm{G} = G\,m_1\,m_2\,r^2`,
    why: {
      detailed: T`Mit wachsendem Abstand wird die Gravitation schwächer, also steht der Abstand im **Nenner**. Für die Oberfläche eines Himmelskörpers heißt das: Bei gleicher Masse hat ein Himmelskörper mit größerem Radius ein kleineres $g$, weil man weiter von seinem Mittelpunkt entfernt steht.`,
      short: 'Größerer Abstand, schwächere Gravitation: Nenner.',
    },
  },
  {
    id: 'phys-grav-wurzel-vergessen',
    course: KRAEFTE,
    name: 'Wurzel vergessen (Abstand wie die Kraft geändert)',
    wrongFormula: T`\frac{r}{R} = 4 \text{ für ein Viertel der Kraft}`,
    why: {
      detailed: T`Die Kraft fällt mit $\frac{1}{r^2}$. Soll sie auf ein $k$-tel sinken, muss $r^2$ auf das $k$-Fache wachsen, der Abstand $r$ selbst also nur auf das $\sqrt{k}$-Fache. Ohne Wurzel landet der Abstand viel zu weit draußen.`,
      short: T`$r$ wächst nur mit der Wurzel des Faktors.`,
    },
  },
  {
    id: 'phys-grav-falsch-umgestellt',
    course: KRAEFTE,
    name: 'Gravitationsgesetz falsch umgestellt',
    wrongFormula: T`M = \frac{G\,R^2}{g}`,
    why: {
      detailed: 'Stelle Schritt für Schritt um: Was im Nenner steht, bringt man durch Malnehmen auf die andere Seite, einen Faktor durch Teilen. Prüfe danach die Einheit und die Richtung: Mehr Masse muss mehr Anziehung geben, ein größerer Abstand weniger.',
      short: 'Einheit und Richtung prüfen.',
    },
  },
  // Nachtrag Gravitation (18.12.2026): drei Fehler aus der GitHub-Fassung von 3a-3
  {
    id: 'phys-grav-durchmesser',
    course: KRAEFTE,
    name: 'Durchmesser statt Radius genommen',
    wrongFormula: T`R = D`,
    why: {
      detailed: T`Im Gravitationsgesetz zählen alle Abstände vom **Mittelpunkt** aus. Vom Mittelpunkt einer Kugel bis zu ihrer Oberfläche ist es der Radius, also der halbe Durchmesser: $R = \frac{D}{2}$. Mit dem ganzen Durchmesser rechnet man so, als läge die Oberfläche doppelt so weit draußen. Weil der Abstand im Quadrat im Nenner steht, kommen Kraft und Fallbeschleunigung dann viel zu klein heraus.`,
      short: T`Radius = halber Durchmesser: $R = \frac{D}{2}$.`,
    },
  },
  {
    id: 'phys-grav-gewicht-gleich',
    course: KRAEFTE,
    name: 'Gewichtskraft unverändert übernommen',
    wrongFormula: T`F_\mathrm{Mond} = F_\mathrm{G}`,
    why: {
      detailed: T`Die Gewichtskraft gehört nicht zum Körper allein: $F_\mathrm{G} = m\,g$ hängt über $g$ davon ab, wie stark der Himmelskörper an dieser Stelle zieht. Bringt man den Körper woandershin, bleibt nur seine Masse gleich; die Gewichtskraft muss man mit dem $g$ des neuen Orts neu ausrechnen. Prüfe die Richtung: Wo $g$ kleiner ist, ist auch die Gewichtskraft kleiner.`,
      short: 'Gleich bleibt die Masse, nicht die Gewichtskraft.',
    },
  },
  {
    id: 'phys-grav-m-nicht-gekuerzt',
    course: KRAEFTE,
    name: T`Masse des Körpers in $g$ stehen gelassen`,
    wrongFormula: T`g = G\,\frac{m\,M}{R^2}`,
    why: {
      detailed: T`In $m\,g = G\,\frac{m\,M}{R^2}$ steht die Masse $m$ des Körpers auf **beiden** Seiten als Faktor. Teilt man durch $m$, fällt sie ganz heraus: Die Fallbeschleunigung hängt nicht vom fallenden Körper ab, darum fallen dort alle Körper gleich schnell. Auch die Einheit zeigt den Fehler: Mit $m$ im Zähler käme $\mathrm{kg{\cdot}m/s^2}$ heraus, also eine Kraft und keine Beschleunigung.`,
      short: T`Die Masse $m$ des Körpers kürzt sich heraus.`,
    },
  },
  // ---------------------------------------------------------------- Kräfte addieren und zerlegen (Schritt 3b-1)
  {
    id: 'phys-zer-betraege-addiert',
    course: KRAEFTE,
    name: 'Beträge der Kräfte einfach addiert',
    wrongFormula: T`F_1 = 3\,\mathrm{N},\ F_2 = 4\,\mathrm{N} \text{ im rechten Winkel}\colon\ F_\mathrm{R} = 7\,\mathrm{N}`,
    why: {
      detailed: T`Kräfte sind Vektoren: Sie addieren sich mit ihrer Richtung, nicht mit ihren Beträgen. Die Summe der Beträge kommt nur heraus, wenn beide Kräfte in dieselbe Richtung zeigen. Sonst ist die resultierende Kraft die Diagonale des Kräfteparallelogramms und kürzer; im Krafteck ist der direkte Weg vom Anfang zur letzten Spitze kürzer als der Umweg über die einzelnen Pfeile. Rechne mit den Komponenten oder mit dem Winkel zwischen den Kräften.`,
      short: 'Kräfte mit ihrer Richtung addieren: Diagonale des Parallelogramms.',
    },
  },
  {
    id: 'phys-zer-betraege-abgezogen',
    course: KRAEFTE,
    name: 'Beträge der Kräfte abgezogen',
    wrongFormula: T`F_\mathrm{R} = \left|F_1 - F_2\right| \text{ im rechten Winkel}`,
    why: {
      detailed: T`Die Differenz der Beträge gilt nur, wenn die beiden Kräfte genau entgegengesetzt zeigen. Stehen sie im rechten Winkel, heben sie sich überhaupt nicht auf: Die resultierende Kraft ist dann sogar größer als jede einzelne, sie ist die Hypotenuse des rechtwinkligen Dreiecks aus beiden.`,
      short: 'Nur entgegengesetzte Kräfte ziehen sich ab.',
    },
  },
  {
    id: 'phys-zer-wurzel-vergessen',
    course: KRAEFTE,
    name: 'Wurzel beim Betrag vergessen',
    wrongFormula: T`F_\mathrm{R} = F_1^2 + F_2^2`,
    why: {
      detailed: T`$F_x^2 + F_y^2$ ist das **Quadrat** der resultierenden Kraft, es hätte sogar die Einheit $\mathrm{N^2}$. Erst die Wurzel daraus ist die Kraft. Prüfe die Größenordnung: Die resultierende Kraft ist nie größer als die Summe der Beträge der einzelnen Kräfte.`,
      short: 'Zum Schluss die Wurzel ziehen.',
    },
  },
  {
    id: 'phys-zer-rechter-winkel',
    course: KRAEFTE,
    name: 'Gerechnet, als stünden die Kräfte senkrecht aufeinander',
    wrongFormula: T`\varphi = 60^\circ\colon\ F_\mathrm{R} = \sqrt{F_1^2 + F_2^2}`,
    why: {
      detailed: T`Der Satz des Pythagoras und $\tan\gamma = \frac{F_2}{F_1}$ gelten nur, wenn die beiden Kräfte einen rechten Winkel einschließen. Bei jedem anderen Winkel trägt die eine Kraft auch längs der anderen bei; im Kräfteparallelogramm kommt dafür das Glied mit $\cos\varphi$ dazu. Einen rechten Winkel darfst du nur annehmen, wo die Aufgabe ihn nennt.`,
      short: 'Pythagoras nur bei einem rechten Winkel.',
    },
  },
  {
    id: 'phys-zer-kosinus-vorzeichen',
    course: KRAEFTE,
    name: 'Minus statt Plus im Kräfteparallelogramm (Winkel des Kraftecks genommen)',
    wrongFormula: T`F_\mathrm{R} = \sqrt{F_1^2 + F_2^2 - 2\,F_1 F_2 \cos\varphi}`,
    why: {
      detailed: T`Mit Minus ist das der Kosinussatz für den Winkel **im Krafteck**, zwischen $F_1$ und dem an seine Spitze gehängten $F_2$; dieser Winkel ist $180^\circ - \varphi$. Gegeben ist aber der Winkel $\varphi$ zwischen den Kräften am gemeinsamen Angriffspunkt, und mit ihm steht ein Plus da. Probe: Bei $\varphi = 0^\circ$ (gleiche Richtung) müssen sich die Beträge addieren.`,
      short: T`Probe bei $\varphi = 0^\circ$: Die Beträge müssen sich addieren.`,
    },
  },
  {
    id: 'phys-zer-winkel-bezug',
    course: KRAEFTE,
    name: 'Winkel gegen die falsche Bezugsrichtung gemessen',
    wrongFormula: T`\tan\gamma = \frac{F_1}{F_2}`,
    why: {
      detailed: T`Der Tangens ist Gegenkathete durch Ankathete. Gesucht ist der Winkel an der Bezugsrichtung (an $F_1$ bzw. an der $x$-Achse oder der Waagerechten): Was längs dieser Richtung liegt, liegt am Winkel an und gehört in den Nenner. Mit dem Kehrwert bekommst du den Winkel gegen die andere Richtung, die beiden ergänzen sich zu $90^\circ$.`,
      short: 'Die Seite längs der Bezugsrichtung gehört in den Nenner.',
    },
  },
  {
    id: 'phys-zer-sin-statt-tan',
    course: KRAEFTE,
    name: 'Sinus mit zwei Katheten gebildet',
    wrongFormula: T`\sin\gamma = \frac{F_2}{F_1}`,
    why: {
      detailed: T`Der Sinus ist Gegenkathete durch **Hypotenuse**. $F_1$ und $F_2$ sind im Kräfteparallelogramm aber beide Katheten; die Hypotenuse ist die resultierende Kraft. Das Verhältnis der beiden Katheten ist der Tangens.`,
      short: 'Zwei Katheten: Tangens.',
    },
  },
  {
    id: 'phys-zer-komponente-vergessen',
    course: KRAEFTE,
    name: T`Anteil von $F_2$ längs $F_1$ vergessen`,
    wrongFormula: T`\tan\gamma = \frac{F_2 \sin\varphi}{F_1}`,
    why: {
      detailed: T`Liegt $F_1$ auf der $x$-Achse, trägt auch die schräge Kraft $F_2$ zur $x$-Richtung bei, nicht nur zur Querrichtung. Im Nenner muss die ganze $x$-Komponente der resultierenden Kraft stehen, also auch dieser Anteil von $F_2$.`,
      short: T`Auch $F_2$ hat einen Anteil längs $F_1$.`,
    },
  },
  {
    id: 'phys-zer-quadrant',
    course: KRAEFTE,
    name: 'Quadrant übersehen',
    wrongFormula: T`F_x < 0\colon\ \gamma = \arctan\frac{F_y}{F_x}`,
    why: {
      detailed: T`Der Taschenrechner gibt mit $\arctan$ nur Winkel zwischen $-90^\circ$ und $90^\circ$, also immer eine Richtung mit einem Anteil nach rechts. Ist die $x$-Komponente negativ, zeigt die Kraft nach links, und $\gamma$ liegt zwischen $90^\circ$ und $270^\circ$: Dann kommen $180^\circ$ dazu. Lies den Quadranten an den Vorzeichen der beiden Komponenten ab.`,
      short: 'Den Quadranten an den Vorzeichen der Komponenten ablesen.',
    },
  },
  {
    id: 'phys-zer-sin-cos',
    course: KRAEFTE,
    name: 'sin und cos vertauscht',
    wrongFormula: T`\alpha \text{ gegen die Waagerechte}\colon\ F_x = F \sin\alpha`,
    why: {
      detailed: T`Der Kosinus gehört zur Komponente **längs** der Richtung, von der aus der Winkel gemessen wird (sie liegt am Winkel an), der Sinus zur Komponente senkrecht dazu (sie liegt ihm gegenüber). Probe: Bei einem kleinen Winkel ist die Kraft fast parallel zur Bezugsrichtung, die Komponente längs dieser Richtung muss dann fast so groß sein wie die ganze Kraft.`,
      short: 'Kosinus an der Bezugsrichtung, Sinus senkrecht dazu.',
    },
  },
  {
    id: 'phys-zer-winkel-achse',
    course: KRAEFTE,
    name: 'Winkel gegen die Senkrechte wie gegen die Waagerechte genommen',
    wrongFormula: T`\beta \text{ gegen die Senkrechte}\colon\ F_x = F \cos\beta`,
    why: {
      detailed: T`Liegt der Winkel an der **Senkrechten**, ist die senkrechte Komponente die am Winkel anliegende; sie bekommt den Kosinus, die waagerechte liegt ihm gegenüber und bekommt den Sinus. Schau vor dem Rechnen, an welcher Linie der Winkel liegt, oder rechne erst den Winkel gegen die Waagerechte aus: $90^\circ - \beta$.`,
      short: 'Am Winkel liegt die senkrechte Komponente: Kosinus.',
    },
  },
  {
    id: 'phys-zer-ganze-kraft',
    course: KRAEFTE,
    name: 'Ganze Kraft statt ihrer Komponente genommen',
    wrongFormula: T`F_x = F`,
    why: {
      detailed: T`Eine schräge Kraft wirkt in jede Richtung nur mit einem Teil. Ihre Komponente längs einer Richtung ist kleiner als die Kraft selbst, außer sie zeigt genau in diese Richtung. Zerlege die Kraft mit $\cos$ und $\sin$ des Winkels.`,
      short: 'Eine schräge Kraft wirkt nur mit einem Teil.',
    },
  },
  {
    id: 'phys-zer-bogenmass',
    course: KRAEFTE,
    name: 'Taschenrechner im Bogenmaß (RAD statt DEG)',
    wrongFormula: T`\cos 30 = 0{,}154 \text{ (im Bogenmaß gerechnet)}`,
    why: {
      detailed: T`Der Taschenrechner stand auf Bogenmaß (RAD): $30$ hieß für ihn $30\,\mathrm{rad}$, also fast fünf volle Umdrehungen, nicht $30^\circ$. Ebenso gibt $\arctan$ dann einen Winkel in Radiant aus. Stelle ihn auf Grad (DEG). Probe: $\sin 30^\circ = 0{,}5$.`,
      short: 'Taschenrechner auf Grad (DEG) stellen.',
    },
  },
  {
    id: 'phys-zer-komponente-vorzeichen',
    course: KRAEFTE,
    name: 'Richtung der Komponenten nicht beachtet (Vorzeichen)',
    wrongFormula: T`F_x = \left|F_1 \cos\alpha_1\right| + \left|F_2 \cos\alpha_2\right|`,
    why: {
      detailed: T`Komponenten haben ein Vorzeichen: Nach links und nach unten zählen sie negativ. Misst man alle Winkel gegen die $x$-Achse gegen den Uhrzeigersinn, liefern $\cos$ und $\sin$ das Vorzeichen von selbst. Rechnet man mit Beträgen, müssen entgegengesetzte Anteile abgezogen werden, und eine Summe aus lauter positiven Beträgen kann nicht $0$ ergeben.`,
      short: 'Nach links und nach unten zählen Komponenten negativ.',
    },
  },
  {
    id: 'phys-zer-gleichgewicht-vorzeichen',
    course: KRAEFTE,
    name: 'Haltende Kraft nicht umgedreht',
    wrongFormula: T`\vec F_3 = \vec F_1 + \vec F_2`,
    why: {
      detailed: T`Im Gleichgewicht heben sich **alle** Kräfte auf. Die gesuchte Kraft muss die Resultierende der übrigen aufheben: Sie ist gleich groß, zeigt aber genau entgegengesetzt. Ihre Komponenten haben darum die umgekehrten Vorzeichen, ihre Richtung unterscheidet sich um $180^\circ$.`,
      short: 'Die haltende Kraft zeigt der Resultierenden genau entgegen.',
    },
  },
  {
    id: 'phys-zer-faktor-zwei',
    course: KRAEFTE,
    name: 'Nur ein Seil gerechnet (Faktor 2 vergessen)',
    wrongFormula: T`F_\mathrm{S} \sin\alpha = F_\mathrm{G}`,
    why: {
      detailed: T`Die Last hängt an zwei gleichen Seilen, und beide tragen mit: Jedes zieht mit seiner senkrechten Komponente nach oben. Ohne den Faktor 2 trüge ein einziges Seil die ganze Last, und die Seilkraft käme doppelt so groß heraus.`,
      short: 'Beide Seile tragen mit.',
    },
  },
  {
    id: 'phys-zer-last-halbiert',
    course: KRAEFTE,
    name: 'Last gleichmäßig verteilt, Neigung der Seile nicht beachtet',
    wrongFormula: T`2\,F_\mathrm{S} = F_\mathrm{G}`,
    why: {
      detailed: T`Ein schräges Seil trägt nur mit seiner senkrechten Komponente. Damit diese die Last hält, muss die Seilkraft selbst größer sein, umso mehr, je flacher das Seil verläuft. Verschieden geneigte Seile tragen außerdem verschieden viel; ob zwei Seilkräfte gleich groß sind, hängt von ihren Winkeln ab.`,
      short: 'Ein schräges Seil trägt nur mit seiner senkrechten Komponente.',
    },
  },
  {
    id: 'phys-zer-seile-vertauscht',
    course: KRAEFTE,
    name: 'Winkel der beiden Seile vertauscht',
    wrongFormula: T`F_1 = \frac{F_\mathrm{G} \cos\alpha}{\sin(\alpha + \beta)}`,
    why: {
      detailed: T`Beim Auflösen der beiden Gleichgewichtsbedingungen sind die Winkel der Seile durcheinandergeraten. Probe: Das steilere Seil muss die größere Kraft tragen; bei einem fast senkrechten Seil trägt es fast die ganze Last. Prüfe mit dieser Probe, welcher Winkel im Zähler stehen muss.`,
      short: 'Probe: Das steilere Seil trägt mehr.',
    },
  },
  {
    id: 'phys-zer-durchhang-halb',
    course: KRAEFTE,
    name: 'Ganze Spannweite statt der halben genommen',
    wrongFormula: T`\tan\alpha = \frac{f}{l}`,
    why: {
      detailed: T`Hängt die Last in der Mitte, überbrückt jede Seilhälfte waagerecht nur die halbe Spannweite $\frac{l}{2}$ und fällt dabei um den Durchhang $f$. Das rechtwinklige Dreieck einer Seilhälfte hat also die Katheten $f$ und $\frac{l}{2}$.`,
      short: 'Jede Seilhälfte überbrückt nur die halbe Spannweite.',
    },
  },
  {
    id: 'phys-zer-umlenk-winkel',
    course: KRAEFTE,
    name: 'Ablenkwinkel statt Winkel zwischen den Seilkräften genommen',
    wrongFormula: T`\varphi = \delta`,
    why: {
      detailed: T`Der Ablenkwinkel $\delta$ sagt, um wie viel das Seil an der Rolle seine Richtung ändert. Die beiden Seilkräfte auf die Rolle zeigen aber von ihr weg: Das ankommende Seil zieht entgegen seiner Laufrichtung. Überlege, welchen Winkel die beiden Seilkräfte einschlössen, wenn das Seil gar nicht umgelenkt würde.`,
      short: 'Die Seilkräfte zeigen von der Rolle weg.',
    },
  },
  {
    id: 'phys-zer-umlenk-eine-kraft',
    course: KRAEFTE,
    name: 'Nur eine Seilkraft auf die Achse gerechnet',
    wrongFormula: T`F_\mathrm{A} = F_\mathrm{S}`,
    why: {
      detailed: T`An einer Umlenkrolle ziehen **beide** Seilstücke an der Achse, jedes mit der Seilkraft $F_\mathrm{S}$ in seine Richtung. Die Kraft auf die Achse ist ihre Resultierende aus dem Kräfteparallelogramm; je nach Winkel liegt sie zwischen $0$ und $2\,F_\mathrm{S}$.`,
      short: 'Beide Seilstücke ziehen an der Achse.',
    },
  },
  // ---------------------------------------------------------------- Kräfte: Seile und Rollen (Schritt 3b-2)
  {
    id: 'phys-rol-a-g',
    course: KRAEFTE,
    name: T`Hängender Körper fällt frei ($a = g$)`,
    wrongFormula: T`a = g`,
    why: {
      detailed: T`Der hängende Körper fällt nicht frei: Das Seil zieht ihn nach oben, und seine Gewichtskraft muss auch den anderen Körper mitbeschleunigen. Mit $g$ rechnet man nur bei einem Körper, an dem außer der Gewichtskraft nichts zieht.`,
      short: 'Das Seil hält den hängenden Körper zurück.',
    },
  },
  {
    id: 'phys-rol-nur-eine-masse',
    course: KRAEFTE,
    name: 'Nur eine Masse beschleunigt',
    wrongFormula: T`a = \frac{m_2}{m_1}\,g`,
    why: {
      detailed: 'Die antreibende Kraft muss **alle** Körper beschleunigen, die am Seil hängen, denn sie werden gemeinsam schneller. Im Nenner steht darum die Summe aller Massen, nicht die Masse eines einzelnen Körpers.',
      short: 'Alle Massen am Seil werden beschleunigt.',
    },
  },
  {
    id: 'phys-rol-massen-vertauscht',
    course: KRAEFTE,
    name: 'Falsche Masse treibt an',
    wrongFormula: T`a = \frac{m_1}{m_1 + m_2}\,g`,
    why: {
      detailed: 'Angetrieben werden die Körper von der Gewichtskraft des **hängenden** Körpers. Der Körper auf dem Tisch wird nur mitgezogen; seine Gewichtskraft trägt der Tisch.',
      short: 'Es zieht die Gewichtskraft des hängenden Körpers.',
    },
  },
  {
    id: 'phys-rol-gegengewicht-vergessen',
    course: KRAEFTE,
    name: 'Gewichtskraft des anderen Körpers vergessen',
    wrongFormula: T`a = \frac{m_2}{m_1 + m_2}\,g`,
    why: {
      detailed: 'Auch der leichtere Körper hängt und wird von seiner Gewichtskraft nach unten gezogen, auf der anderen Seite der Rolle. Antreibend wirkt nur der **Unterschied** der beiden Gewichtskräfte.',
      short: 'Beide Gewichtskräfte ziehen, gegeneinander.',
    },
  },
  {
    id: 'phys-rol-seil-gewicht',
    course: KRAEFTE,
    name: 'Seilkraft gleich der Gewichtskraft des hängenden Körpers',
    wrongFormula: T`F_\mathrm{S} = m_2\,g`,
    why: {
      detailed: T`So groß wäre die Seilkraft nur, wenn der Körper ruht oder gleichförmig läuft. Wird er schneller, ist die Summe der Kräfte an ihm nicht $0$, sondern $m\,a$: Seilkraft und Gewichtskraft sind dann verschieden groß.`,
      short: 'Er wird schneller, also kein Gleichgewicht.',
    },
  },
  {
    id: 'phys-rol-seil-gesamtmasse',
    course: KRAEFTE,
    name: 'Seilkraft mit der Masse beider Körper',
    wrongFormula: T`F_\mathrm{S} = (m_1 + m_2)\,a`,
    why: {
      detailed: T`Das Seil zieht waagerecht nur am Körper auf dem Tisch; den hängenden Körper treibt seine Gewichtskraft. $(m_1 + m_2)\,a$ ist die resultierende Kraft auf beide Körper zusammen, nicht die Kraft im Seil.`,
      short: 'Das Seil beschleunigt nur den Körper, an dem es allein zieht.',
    },
  },
  {
    id: 'phys-rol-seil-vorzeichen',
    course: KRAEFTE,
    name: 'Richtung der Beschleunigung im Ansatz vertauscht',
    wrongFormula: T`F_\mathrm{S} = m_2\,(g + a)`,
    why: {
      detailed: 'Lege die Achse in die Richtung, in die der Körper schneller wird: Kräfte in diese Richtung zählen positiv, Kräfte dagegen negativ, und ihre Summe ist $m\\,a$. Die Kraft in Richtung der Beschleunigung ist dann die größere.',
      short: 'Die größere Kraft zeigt in Richtung der Beschleunigung.',
    },
  },
  {
    id: 'phys-rol-seil-ohne-g',
    course: KRAEFTE,
    name: 'Gewichtskraft am hängenden Körper vergessen',
    wrongFormula: T`F_\mathrm{S} = m_1\,a`,
    why: {
      detailed: 'An einem hängenden Körper zieht außer dem Seil auch seine Gewichtskraft. Beide gehören in die Summe der Kräfte; das Seil allein beschleunigt ihn nicht.',
      short: 'Am hängenden Körper zieht auch die Gewichtskraft.',
    },
  },
  {
    id: 'phys-rol-reibung-masse',
    course: KRAEFTE,
    name: 'Reibung mit der falschen Masse',
    wrongFormula: T`F_\mathrm{R} = \mu\,m_2\,g`,
    why: {
      detailed: T`Reibung entsteht dort, wo ein Körper aufliegt. Die Normalkraft ist die Kraft, mit der **dieser** Körper auf die Unterlage drückt; nur seine Masse gehört in $\mu\,F_\mathrm{N}$. In einer Kette reibt jeder Körper, der aufliegt.`,
      short: 'Nur aufliegende Körper reiben, jeder mit seiner Masse.',
    },
  },
  {
    id: 'phys-rol-reibung-gesamt',
    course: KRAEFTE,
    name: 'Reibung auch am hängenden Körper',
    wrongFormula: T`F_\mathrm{R} = \mu\,(m_1 + m_2)\,g`,
    why: {
      detailed: 'Der hängende Körper berührt keine Unterlage: An ihm gibt es keine Normalkraft und darum keine Reibung.',
      short: 'Der hängende Körper liegt nirgends auf.',
    },
  },
  {
    id: 'phys-rol-reibung-plus',
    course: KRAEFTE,
    name: 'Reibung mit falschem Vorzeichen',
    wrongFormula: T`m_1\,a = F_\mathrm{S} + \mu\,m_1\,g`,
    why: {
      detailed: 'Reibung wirkt immer gegen die Bewegung. Sie bremst und wird darum von der antreibenden Kraft abgezogen, nicht addiert.',
      short: 'Reibung bremst.',
    },
  },
  {
    id: 'phys-rol-reibung-vergessen',
    course: KRAEFTE,
    name: 'Reibung vergessen',
    wrongFormula: T`a = \frac{m_2\,g}{m_1 + m_2}`,
    why: {
      detailed: 'Der Körper rutscht oder rollt über eine Unterlage mit Reibung. Die Reibungskraft wirkt gegen die Bewegung und gehört in den Ansatz; ohne sie stimmt die Summe der Kräfte nicht.',
      short: 'Die Reibung gehört in die Summe der Kräfte.',
    },
  },
  {
    id: 'phys-rol-gleit-statt-haft',
    course: KRAEFTE,
    name: 'Gleitreibungszahl beim Haften',
    wrongFormula: T`F_\mathrm{H,max} = \mu_\mathrm{G}\,m_1\,g`,
    why: {
      detailed: T`Solange der Körper ruht, entscheidet die Haftreibung: Sie kann höchstens $\mu_\mathrm{H}\,F_\mathrm{N}$ aufbringen. Die Gleitreibungszahl gilt erst, wenn er rutscht.`,
      short: 'Ruht er, gilt die Haftreibungszahl.',
    },
  },
  {
    id: 'phys-rol-anlaufen-immer',
    course: KRAEFTE,
    name: 'Körper setzt sich immer in Bewegung',
    wrongFormula: T`m_2 > 0 \Rightarrow a > 0`,
    why: {
      detailed: 'Ein hängender Körper zieht zwar immer, aber die Haftreibung hält dagegen, bis zu ihrem Höchstwert. Erst wenn die ziehende Kraft größer ist als die größte Haftreibungskraft, rutscht der Körper los.',
      short: 'Die Haftreibung kann ihn festhalten.',
    },
  },
  {
    id: 'phys-rol-anlaufen-massen',
    course: KRAEFTE,
    name: 'Massen statt Kräfte verglichen',
    wrongFormula: T`m_2 > m_1`,
    why: {
      detailed: T`Ob der Körper losrutscht, entscheidet der Vergleich zweier Kräfte: der ziehenden Kraft $m_2\,g$ mit der größten Haftreibungskraft $\mu_\mathrm{H}\,m_1\,g$. Auch ein leichter hängender Körper kann einen schweren auf glatter Unterlage ziehen.`,
      short: 'Kräfte vergleichen, nicht Massen.',
    },
  },
  {
    id: 'phys-rol-haft-gleit',
    course: KRAEFTE,
    name: 'Haftreibungszahl beim Gleiten',
    wrongFormula: T`F_\mathrm{R} = \mu_\mathrm{H}\,m_1\,g`,
    why: {
      detailed: T`Rutscht der Körper, wirkt Gleitreibung mit $\mu_\mathrm{G}$. Die Haftreibungszahl sagt nur, wie viel Kraft nötig ist, damit er überhaupt losrutscht.`,
      short: 'Beim Rutschen gilt die Gleitreibungszahl.',
    },
  },
  {
    id: 'phys-rol-haft-maximal',
    course: KRAEFTE,
    name: T`Haftreibung immer gleich $\mu_\mathrm{H}\,F_\mathrm{N}$`,
    wrongFormula: T`F_\mathrm{H} = \mu_\mathrm{H}\,m_1\,g`,
    why: {
      detailed: T`$\mu_\mathrm{H}\,F_\mathrm{N}$ ist nur der **Höchstwert** der Haftreibung. Ruht der Körper, ist die Summe der Kräfte an ihm $0$: Die Haftreibung ist nur so groß, wie sie dafür sein muss.`,
      short: 'Die Haftreibung ist nur so groß wie nötig.',
    },
  },
  {
    id: 'phys-rol-haft-gleich-last',
    course: KRAEFTE,
    name: 'Gleitreibung gleich der ziehenden Kraft',
    wrongFormula: T`F_\mathrm{R} = m_2\,g`,
    why: {
      detailed: T`Gleich groß wären Reibung und Zug nur, wenn der Körper ruht oder gleichförmig rutscht. Hier wird er schneller; die Gleitreibung hängt nur von $\mu_\mathrm{G}$ und der Normalkraft ab.`,
      short: 'Gleitreibung ist μ_G mal Normalkraft.',
    },
  },
  {
    id: 'phys-rol-haft-unbegrenzt',
    course: KRAEFTE,
    name: 'Haftreibung ohne Höchstwert',
    wrongFormula: T`F_\mathrm{H} > \mu_\mathrm{H}\,F_\mathrm{N}`,
    why: {
      detailed: T`Die Haftreibung passt sich an, aber nur bis zu ihrem Höchstwert $\mu_\mathrm{H}\,F_\mathrm{N}$. Zieht man stärker, kann sie nicht mehr mithalten, und der Körper rutscht.`,
      short: 'Die Haftreibung hat einen Höchstwert.',
    },
  },
  {
    id: 'phys-rol-anteil-umgedreht',
    course: KRAEFTE,
    name: 'Verhältnis der Massen umgedreht',
    wrongFormula: T`F_{\mathrm{S},1} = \frac{m_1 + m_2 + m_3}{m_2 + m_3}\,F`,
    why: {
      detailed: 'Ein Seil zieht den Teil der Kette, der hinter ihm hängt, und ein Teil braucht nur einen Teil der Kraft: Im Verhältnis steht die Masse dahinter oben, die ganze Masse unten. Umgedreht käme eine Seilkraft heraus, die größer ist als die Zugkraft vorn.',
      short: 'Masse dahinter durch ganze Masse.',
    },
  },
  {
    id: 'phys-rol-teilmasse-davor',
    course: KRAEFTE,
    name: 'Masse vor dem Seil statt dahinter',
    wrongFormula: T`F_{\mathrm{S},1} = m_1\,a`,
    why: {
      detailed: T`Ein Seil zieht nur die Körper, die **hinter** ihm hängen. Die Körper davor werden von der Zugkraft vorn gezogen, nicht von diesem Seil.`,
      short: 'Das Seil zieht, was hinter ihm hängt.',
    },
  },
  {
    id: 'phys-rol-nur-naechster',
    course: KRAEFTE,
    name: 'Nur den nächsten Körper gezählt',
    wrongFormula: T`F_{\mathrm{S},1} = m_2\,a`,
    why: {
      detailed: 'Das Seil muss alle Körper hinter sich beschleunigen, auch die, die an weiteren Seilen hängen: Deren Seil zieht am nächsten Körper nach hinten.',
      short: 'Alle Körper dahinter zählen.',
    },
  },
  {
    id: 'phys-rol-teilmasse-dazu',
    course: KRAEFTE,
    name: 'Körper vor dem Seil mitgezählt',
    wrongFormula: T`F_{\mathrm{S},2} = (m_2 + m_3)\,a`,
    why: {
      detailed: 'Der Körper direkt vor dem Seil wird von dem Seil vor ihm gezogen. Ein Seil zieht nur, was hinter ihm hängt.',
      short: 'Der Körper davor gehört nicht dazu.',
    },
  },
  {
    id: 'phys-rol-ganze-kraft',
    course: KRAEFTE,
    name: 'In jedem Seil die ganze Zugkraft',
    wrongFormula: T`F_{\mathrm{S},1} = F`,
    why: {
      detailed: T`Die Zugkraft $F$ beschleunigt die ganze Kette. Jedes Seil muss nur den Teil hinter sich ziehen; je weiter hinten, desto weniger Masse hängt daran und desto kleiner ist die Kraft im Seil.`,
      short: 'Jedes Seil zieht nur einen Teil der Kette.',
    },
  },
  {
    id: 'phys-rol-kette-hinten',
    course: KRAEFTE,
    name: 'Hinterstes Seil trägt am meisten',
    wrongFormula: T`F_{\mathrm{S},2} > F_{\mathrm{S},1}`,
    why: {
      detailed: 'Am hintersten Seil hängt nur der letzte Körper. Weiter vorn muss ein Seil mehr Körper ziehen; dort ist die Kraft am größten.',
      short: 'Vorn hängt mehr Masse am Seil.',
    },
  },
  // ---------------------------------------------------------------- Kräfte: Federn (Schritt 3b-3)
  {
    id: 'phys-fed-mal-geteilt',
    course: KRAEFTE,
    name: T`Bei $F = D\,x$ mal und geteilt verwechselt`,
    wrongFormula: T`x = F \cdot D`,
    why: {
      detailed: T`Im Hookeschen Gesetz $F = D\,x$ steht die Kraft allein, Federkonstante und Auslenkung sind Faktoren. Ist ein Faktor gesucht, teilt man die Kraft durch den anderen; ist die Kraft gesucht, nimmt man beide mal. Die Einheit zeigt den Fehler: $\mathrm{N} \cdot \mathrm{N/m}$ ist keine Länge, $\frac{\mathrm{N/m}}{\mathrm{m}}$ keine Kraft.`,
      short: T`$F = D\,x$: Faktor gesucht, also teilen.`,
    },
  },
  {
    id: 'phys-fed-kehrwert',
    course: KRAEFTE,
    name: T`$F = D\,x$ falsch herum umgestellt (Kehrwert)`,
    wrongFormula: T`x = \frac{D}{F}`,
    why: {
      detailed: T`Aus $F = D\,x$ folgt durch Teilen: Die Kraft steht im Zähler. Andersherum kommt die Einheit verkehrt heraus, etwa $\frac{\mathrm{N/m}}{\mathrm{N}} = \frac{1}{\mathrm{m}}$ statt $\mathrm{m}$. Eine härtere Feder (größeres $D$) dehnt sich bei derselben Kraft **weniger**, eine größere Kraft dehnt sie **mehr**.`,
      short: 'Die Kraft gehört in den Zähler.',
    },
  },
  {
    id: 'phys-fed-cm-nicht-m',
    course: KRAEFTE,
    name: 'Meter und Zentimeter bzw. Millimeter nicht umgerechnet',
    wrongFormula: T`F = 50\,\tfrac{\mathrm{N}}{\mathrm{m}} \cdot 4\,\mathrm{cm} = 200\,\mathrm{N}`,
    why: {
      detailed: T`Die Federkonstante in $\mathrm{N/m}$ gibt die Kraft für einen **Meter** Auslenkung. Eine Auslenkung in Zentimetern oder Millimetern rechnet man vor dem Einsetzen in Meter um, und eine Auslenkung, die in Metern herauskommt, danach wieder in Zentimeter oder Millimeter ($1\,\mathrm{cm} = 0{,}01\,\mathrm{m}$, $1\,\mathrm{mm} = 0{,}001\,\mathrm{m}$). Sonst ist das Ergebnis um den Faktor $100$ bzw. $1000$ falsch.`,
      short: 'Längen zur Einheit von D passend umrechnen.',
    },
  },
  {
    id: 'phys-fed-einheit-d',
    course: KRAEFTE,
    name: T`Federkonstante in $\mathrm{N/cm}$ oder $\mathrm{N/mm}$ wie $\mathrm{N/m}$ eingesetzt`,
    wrongFormula: T`2{,}5\,\tfrac{\mathrm{N}}{\mathrm{cm}} \to 2{,}5\,\tfrac{\mathrm{N}}{\mathrm{m}}`,
    why: {
      detailed: T`Technische Federn gibt man oft in $\mathrm{N/cm}$ oder $\mathrm{N/mm}$ an. $1\,\mathrm{N/cm}$ heißt: $1\,\mathrm{N}$ für jeden Zentimeter, also $100\,\mathrm{N}$ für einen Meter. So ist $1\,\mathrm{N/cm} = 100\,\mathrm{N/m}$ und $1\,\mathrm{N/mm} = 1000\,\mathrm{N/m}$. Rechne alle Angaben in dieselben Einheiten um, bevor du einsetzt.`,
      short: T`$1\,\mathrm{N/cm} = 100\,\mathrm{N/m}$.`,
    },
  },
  {
    id: 'phys-fed-laenge-auslenkung',
    course: KRAEFTE,
    name: 'Länge der Feder und Auslenkung verwechselt',
    wrongFormula: T`D = \frac{F}{l}`,
    why: {
      detailed: T`Im Hookeschen Gesetz steht die **Längenänderung** $x = l - l_0$, nicht die Länge der Feder. Eine entspannte Feder ist schon $l_0$ lang und übt trotzdem keine Kraft aus. Ziehe die Länge ohne Last ab, bevor du $F = D\,x$ verwendest, und zähle sie wieder dazu, wenn die Länge gesucht ist.`,
      short: 'Nur die Längenänderung zählt.',
    },
  },
  {
    id: 'phys-fed-druck-plus',
    course: KRAEFTE,
    name: 'Zusammengedrückte Feder länger gerechnet',
    wrongFormula: T`l = l_0 + x`,
    why: {
      detailed: T`Eine Druckfeder wird unter Last **kürzer**: Die Auslenkung geht von der Länge ohne Last ab. Dazu kommt sie nur, wenn die Feder gedehnt wird.`,
      short: 'Gedrückt wird die Feder kürzer.',
    },
  },
  {
    id: 'phys-fed-beide-enden-doppelt',
    course: KRAEFTE,
    name: 'Kräfte an beiden Enden addiert',
    wrongFormula: T`F_\mathrm{F} = 2\,F`,
    why: {
      detailed: T`Eine Feder dehnt sich nur, wenn an **beiden** Enden gezogen wird; zieht nur eine Hand, wandert die Feder mit. Hängt sie an einer Wand oder an einem Haken, zieht der genauso stark zurück. Gespannt ist die Feder mit der Kraft an **einem** Ende, nicht mit der Summe.`,
      short: 'Gespannt ist die Feder mit der Kraft an einem Ende.',
    },
  },
  {
    id: 'phys-fed-beide-enden-halb',
    course: KRAEFTE,
    name: 'Kraft auf beide Enden verteilt',
    wrongFormula: T`F_\mathrm{F} = \frac{F}{2}`,
    why: {
      detailed: T`Jedes Ende der Feder wird mit der ganzen Kraft gezogen; die Kraft wird nicht auf die Enden verteilt. Die Feder ist genau so gespannt, als hinge ihr eines Ende an einem Haken und am anderen zöge dieselbe Kraft.`,
      short: 'An jedem Ende wirkt die ganze Kraft.',
    },
  },
  {
    id: 'phys-fed-kraefte-aufheben',
    course: KRAEFTE,
    name: 'Kräfte an beiden Enden heben sich auf, die Feder bleibt entspannt',
    wrongFormula: T`F_\mathrm{F} = 0`,
    why: {
      detailed: T`Dass sich die beiden Kräfte aufheben, heißt nur: Die Feder als Ganzes wird nicht beschleunigt. Gedehnt wird sie trotzdem, denn an jedem Ende zieht eine Kraft von der Feder weg. So ist jede ruhende Feder gespannt: Auch eine Feder am Haken wird oben vom Haken und unten von der Last gezogen.`,
      short: 'Ruhen heißt nicht entspannt sein.',
    },
  },
  {
    id: 'phys-fed-l0-erste-messung',
    course: KRAEFTE,
    name: 'Erste Messung für die Länge ohne Last gehalten',
    wrongFormula: T`l_0 = l_1`,
    why: {
      detailed: T`Schon bei der ersten Messung hängt eine Last an der Feder; sie ist also schon gedehnt. Die Länge ohne Last liegt darunter: Ziehe die Auslenkung ab, die diese Last bewirkt. In der Kennlinie ist es die Stelle, an der die Gerade die Achse $F = 0$ schneidet.`,
      short: 'Auch bei der ersten Messung ist die Feder gedehnt.',
    },
  },
  {
    id: 'phys-fed-parallel-wie-reihe',
    course: KRAEFTE,
    name: 'Parallele Federn wie Federn in Reihe gerechnet',
    wrongFormula: T`\frac{1}{D_\mathrm{ges}} = \frac{1}{D_1} + \frac{1}{D_2}\ \text{(parallel)}`,
    why: {
      detailed: T`Nebeneinander (parallel) dehnen sich alle Federn **gleich weit**, und jede trägt einen Teil der Last: Die Kräfte addieren sich, also auch die Federkonstanten. Zwei Federn nebeneinander sind härter als jede allein.`,
      short: 'Parallel: gleiche Auslenkung, Kräfte addieren sich.',
    },
  },
  {
    id: 'phys-fed-reihe-wie-parallel',
    course: KRAEFTE,
    name: 'Federn in Reihe wie parallele Federn addiert',
    wrongFormula: T`D_\mathrm{ges} = D_1 + D_2\ \text{(in Reihe)}`,
    why: {
      detailed: T`Hintereinander (in Reihe) trägt jede Feder die **ganze** Last, und jede dehnt sich um ihr eigenes Stück: Die Auslenkungen addieren sich, also die Kehrwerte der Federkonstanten. Zwei Federn hintereinander sind weicher als jede allein.`,
      short: 'In Reihe: gleiche Kraft, Auslenkungen addieren sich.',
    },
  },
  {
    id: 'phys-fed-mittelwert',
    course: KRAEFTE,
    name: 'Mittelwert der Federkonstanten genommen',
    wrongFormula: T`D_\mathrm{ges} = \frac{D_1 + D_2}{2}`,
    why: {
      detailed: T`Zwei Federn zusammen sind nicht „eine mittlere Feder“. Parallel tragen beide die Last gemeinsam, die Anordnung ist härter als jede einzelne; in Reihe dehnen sich beide, sie ist weicher als jede einzelne. Der Mittelwert liegt dazwischen und passt zu keiner der beiden Anordnungen.`,
      short: 'Parallel härter, in Reihe weicher als jede einzelne.',
    },
  },
  {
    id: 'phys-fed-kehrwert-vergessen',
    course: KRAEFTE,
    name: T`$\frac{1}{D_\mathrm{ges}}$ für $D_\mathrm{ges}$ gehalten`,
    wrongFormula: T`D_\mathrm{ges} = \frac{1}{D_1} + \frac{1}{D_2}`,
    why: {
      detailed: T`Die Summe der Kehrwerte ist erst der Kehrwert der gesuchten Federkonstante, mit der Einheit $\mathrm{m/N}$. Zum Schluss nimmt man davon noch einmal den Kehrwert.`,
      short: 'Zum Schluss den Kehrwert nehmen.',
    },
  },
  {
    id: 'phys-fed-last-halbiert',
    course: KRAEFTE,
    name: 'Last auf parallele Federn gleich verteilt',
    wrongFormula: T`F_{\mathrm{F},1} = \frac{F_\mathrm{G}}{2}`,
    why: {
      detailed: T`Parallele Federn dehnen sich gleich weit; jede zieht mit $D_i\,x$. Die härtere Feder trägt darum den größeren Teil der Last. Gleich verteilt ist die Last nur, wenn beide Federn gleich hart sind.`,
      short: 'Die härtere Feder trägt mehr.',
    },
  },
  {
    id: 'phys-fed-reihe-kraft-geteilt',
    course: KRAEFTE,
    name: 'Last auf Federn in Reihe verteilt',
    wrongFormula: T`x_1 = \frac{F_\mathrm{G}}{2\,D_1}`,
    why: {
      detailed: T`In Reihe hängt die untere Feder an der oberen: Jede Feder trägt die **ganze** Last (die Federn haben keine Masse). Jede dehnt sich darum so weit, wie es die ganze Last mit ihrer eigenen Federkonstante ergibt; die weichere um mehr.`,
      short: 'In Reihe trägt jede Feder die ganze Last.',
    },
  },
  {
    id: 'phys-fed-anzahl-vergessen',
    course: KRAEFTE,
    name: 'Nur eine von mehreren gleichen Federn gezählt',
    wrongFormula: T`D_\mathrm{ges} = D`,
    why: {
      detailed: T`Bei $n$ gleichen Federn nebeneinander trägt jede nur den $n$-ten Teil der Last, die Anordnung ist $n$-mal so hart. Hintereinander dehnt sich jede um dasselbe Stück, die Anordnung ist $n$-mal so weich. Zähle, wie viele Federn wirklich mitarbeiten.`,
      short: 'Alle Federn zählen.',
    },
  },
  {
    id: 'phys-fed-haelfte-halb',
    course: KRAEFTE,
    name: 'Stück einer Feder weicher gerechnet (Federkonstante geteilt)',
    wrongFormula: T`D_\mathrm{halb} = \frac{D}{2}`,
    why: {
      detailed: T`Die ganze Feder besteht aus ihren Stücken **in Reihe**: Jedes trägt dieselbe Kraft und dehnt sich nur um seinen Teil der ganzen Auslenkung. Für dieselbe Kraft dehnt sich ein Stück also weniger weit als die ganze Feder; es ist härter, nicht weicher.`,
      short: 'Ein Stück ist härter als die ganze Feder.',
    },
  },
  {
    id: 'phys-fed-haelfte-gleich',
    course: KRAEFTE,
    name: 'Stück einer Feder so hart wie die ganze Feder',
    wrongFormula: T`D_\mathrm{halb} = D`,
    why: {
      detailed: T`Die Federkonstante hängt auch von der Länge der Feder ab. Die ganze Feder ist wie ihre Stücke in Reihe; jedes Stück dehnt sich bei derselben Kraft nur um seinen Teil der ganzen Auslenkung.`,
      short: 'Die Länge der Feder zählt mit.',
    },
  },
  {
    id: 'phys-fed-gruppen-vertauscht',
    course: KRAEFTE,
    name: 'Falsche Federn zusammengefasst',
    wrongFormula: T`D_\mathrm{ges} = \frac{D_1\,D_2}{D_1 + D_2} + D_3`,
    why: {
      detailed: T`Fasse zuerst die Federn zusammen, die **direkt** nebeneinander zwischen denselben zwei Stangen hängen (parallel) bzw. direkt hintereinander (in Reihe), dann die Ersatzfedern weiter. Prüfe dabei: Dehnen sich zwei Federn gleich weit (parallel) oder tragen sie dieselbe Kraft (in Reihe)?`,
      short: 'Zuerst die direkt parallelen oder direkt hintereinander.',
    },
  },
  {
    id: 'phys-fed-umstellen-vorzeichen',
    course: KRAEFTE,
    name: T`Beim Umstellen von $\frac{1}{D_\mathrm{ges}} = \frac{1}{D_1} + \frac{1}{D_2}$ das Vorzeichen vergessen`,
    wrongFormula: T`\frac{1}{D_2} = \frac{1}{D_\mathrm{ges}} + \frac{1}{D_1}`,
    why: {
      detailed: T`Bringt man $\frac{1}{D_1}$ auf die andere Seite, ändert sich sein Vorzeichen. Probe: In Reihe ist jede einzelne Feder härter als die ganze Anordnung; eine zweite Feder, die weicher herauskommt als $D_\mathrm{ges}$, kann nicht stimmen.`,
      short: 'Auf die andere Seite gebracht, ändert sich das Vorzeichen.',
    },
  },
  // ---------------------------------------------------------------- Kräfte: schiefe Ebene (Schritt 3c-1)
  {
    id: 'phys-se-sin-cos',
    course: KRAEFTE,
    name: 'Schiefe Ebene: sin und cos vertauscht',
    wrongFormula: T`F_\mathrm{H} = m\,g\cos\alpha`,
    why: {
      detailed: T`Sinus und Kosinus sind vertauscht. Der Winkel zwischen der Gewichtskraft und der Senkrechten zur Ebene ist der Neigungswinkel $\alpha$; prüfe, welcher Teil der Gewichtskraft an diesem Winkel liegt und welcher ihm gegenüber. Probe mit einer fast waagerechten Ebene: Dort zieht kaum etwas längs der Ebene, und die Ebene trägt fast die ganze Gewichtskraft. Welche Winkelfunktion ist bei kleinem Winkel fast $0$, welche fast $1$?`,
      short: 'Probe: Auf einer flachen Ebene ist der Hangabtrieb klein.',
    },
  },
  {
    id: 'phys-se-ganze-last',
    course: KRAEFTE,
    name: 'Ganze Gewichtskraft statt Hangabtrieb',
    wrongFormula: T`F = m\,g`,
    why: {
      detailed: 'Auf der schiefen Ebene trägt die Ebene einen Teil der Last. Längs der Ebene wirkt nur der Hangabtrieb, ein Teil der Gewichtskraft; nur er muss gehalten oder überwunden werden. Die ganze Gewichtskraft bräuchte man erst an einer senkrechten Wand.',
      short: 'Längs der Ebene wirkt nur ein Teil der Gewichtskraft.',
    },
  },
  {
    id: 'phys-se-tan',
    course: KRAEFTE,
    name: 'Hangabtrieb mit tan statt sin',
    wrongFormula: T`F_\mathrm{H} = m\,g\tan\alpha`,
    why: {
      detailed: T`Im Dreieck aus der Gewichtskraft und ihren beiden Teilen ist die Gewichtskraft die längste Seite. Ein Teil von ihr ist darum die Gewichtskraft mal einer Winkelfunktion, die nie größer als $1$ wird. Der Tangens wird größer als $1$: Mit ihm wäre der Hangabtrieb an steilen Ebenen größer als die ganze Gewichtskraft.`,
      short: 'Ein Teil kann nicht größer sein als das Ganze.',
    },
  },
  {
    id: 'phys-se-normal-mg',
    course: KRAEFTE,
    name: T`Normalkraft $m\,g$ auch auf der Schräge`,
    wrongFormula: T`F_\mathrm{N} = m\,g`,
    why: {
      detailed: T`Die Normalkraft ist nur auf waagerechtem Boden so groß wie die Gewichtskraft. Auf der Schräge drückt der Körper nur mit einem Teil seiner Gewichtskraft auf die Ebene, dem Teil senkrecht zu ihr; so groß ist dort die Normalkraft. Mit ihr rechnet man auch die Gleitreibung und die größte Haftreibung.`,
      short: 'Auf der Schräge drückt nur ein Teil der Gewichtskraft auf die Ebene.',
    },
  },
  {
    id: 'phys-se-mass-sin-tan',
    course: KRAEFTE,
    name: 'Neigung aus Maßen: sin und tan verwechselt',
    wrongFormula: T`\tan\alpha = \frac{h}{l}`,
    why: {
      detailed: T`Sinus und Tangens sind verwechselt. Höhe $h$, waagerechte Strecke $b$ und Schräge $l$ bilden ein rechtwinkliges Dreieck; die Schräge ist die längste Seite. Beide Winkelfunktionen haben hier die Höhe im Zähler, sie unterscheiden sich im Nenner: beim Sinus die längste Seite, beim Tangens die Seite am Winkel. Schau, welche Strecke gegeben ist: längs der Schräge gemessen oder waagerecht.`,
      short: 'Ist die Strecke längs der Schräge oder waagerecht gemessen?',
    },
  },
  {
    id: 'phys-se-mass-seiten',
    course: KRAEFTE,
    name: 'Neigung aus Maßen: Höhe und Seite am Winkel vertauscht',
    wrongFormula: T`\tan\alpha = \frac{b}{h}`,
    why: {
      detailed: T`Der Neigungswinkel $\alpha$ liegt am Fuß der Rampe, zwischen der waagerechten Strecke und der Schräge. Die Höhe liegt ihm gegenüber, sie ist keine Seite am Winkel. Probe: Eine flache Rampe hat eine kleine Höhe und einen kleinen Winkel; wird die Höhe größer, muss auch der Winkel wachsen.`,
      short: 'Die Höhe liegt dem Winkel gegenüber.',
    },
  },
  {
    id: 'phys-se-prozent-grad',
    course: KRAEFTE,
    name: 'Steigung in Prozent als Winkel in Grad gelesen',
    wrongFormula: T`p = 12\,\% \Rightarrow \alpha = 12^\circ`,
    why: {
      detailed: T`Eine Steigung in Prozent ist kein Winkel, sondern ein Verhältnis zweier Strecken: Höhe durch waagerechte Strecke, mal $100\,\%$. Den Winkel bekommt man daraus erst mit einer Winkelfunktion. Probe: $100\,\%$ Steigung heißt gleich viel hoch wie weit, das sind $45^\circ$, nicht $100^\circ$.`,
      short: 'Prozent ist ein Verhältnis, kein Winkel.',
    },
  },
  {
    id: 'phys-se-a-g',
    course: KRAEFTE,
    name: T`Auf der schiefen Ebene $a = g$ angenommen`,
    wrongFormula: T`a = g`,
    why: {
      detailed: T`Mit $g$ fällt ein Körper nur frei. Auf der Ebene beschleunigt ihn nur der Hangabtrieb, ein Teil der Gewichtskraft; den anderen Teil hält die Ebene. Die Beschleunigung längs der Ebene ist darum kleiner als $g$, außer bei einer senkrechten Wand.`,
      short: 'Nur der Hangabtrieb beschleunigt längs der Ebene.',
    },
  },
  {
    id: 'phys-se-hang-vergessen',
    course: KRAEFTE,
    name: 'Hangabtrieb im Ansatz vergessen',
    wrongFormula: T`m\,a = F_\mathrm{S}`,
    why: {
      detailed: 'Längs der Ebene wirkt immer auch der Hangabtrieb, die Ebene hinab, ob der Körper ruht, hinauf- oder hinabgleitet. Er gehört in die Summe der Kräfte längs der Ebene, zusammen mit Seilkraft und Reibung.',
      short: 'Der Hangabtrieb gehört immer in den Ansatz.',
    },
  },
  {
    id: 'phys-se-waagerecht-laengs',
    course: KRAEFTE,
    name: 'Waagerechte Kraft wie eine Kraft längs der Ebene genommen',
    wrongFormula: T`F = m\,g\sin\alpha`,
    why: {
      detailed: T`Eine waagerechte Kraft zeigt nicht längs der Ebene, sie schließt mit ihr den Winkel $\alpha$ ein. Nur ihr Teil längs der Ebene hält dem Hangabtrieb das Gleichgewicht; der andere Teil drückt den Körper gegen die Ebene. Zerlege sie wie die Gewichtskraft.`,
      short: 'Auch die waagerechte Kraft zerlegen.',
    },
  },
  {
    id: 'phys-se-normal-fest',
    course: KRAEFTE,
    name: 'Normalkraft trotz zusätzlicher Kraft nicht angepasst',
    wrongFormula: T`F_\mathrm{N} = m\,g\cos\alpha \text{ (trotz } F\text{)}`,
    why: {
      detailed: T`Die Normalkraft ist so groß, wie der Körper insgesamt auf die Ebene drückt. Hat eine zusätzliche Kraft einen Teil senkrecht zur Ebene, drückt sie ihn fester an (oder hebt ihn etwas ab); die Normalkraft ändert sich um diesen Teil. Zerlege darum jede Kraft auch senkrecht zur Ebene.`,
      short: 'Jede Kraft quer zur Ebene ändert die Normalkraft.',
    },
  },
  {
    id: 'phys-se-hoehe-strecke',
    course: KRAEFTE,
    name: 'Höhe und Strecke längs der Ebene verwechselt',
    wrongFormula: T`s = \frac{v_0^2}{2\,g}`,
    why: {
      detailed: 'Verwechselt sind die Höhe, um die der Körper steigt, und der Weg, den er dabei längs der Ebene zurücklegt. Beide hängen über den Neigungswinkel zusammen: Der Weg längs der Ebene ist länger als die Höhe, außer an einer senkrechten Wand. Schau, welche der beiden Größen gefragt ist.',
      short: 'Höhe oder Weg längs der Ebene?',
    },
  },
  {
    id: 'phys-se-reibung-richtung',
    course: KRAEFTE,
    name: 'Reibung in die falsche Richtung',
    wrongFormula: T`a = g\,(\sin\alpha + \mu_\mathrm{G}\cos\alpha)\ \text{(beim Hinabgleiten)}`,
    why: {
      detailed: 'Gleitreibung wirkt immer gegen die Bewegung relativ zur Unterlage: Gleitet der Körper die Ebene hinab, zeigt sie hinauf; gleitet er hinauf oder wird er hinaufgezogen, zeigt sie hinab, in dieselbe Richtung wie der Hangabtrieb. Prüfe vor dem Ansatz, wohin sich der Körper bewegt.',
      short: 'Reibung wirkt gegen die Bewegung.',
    },
  },
  {
    id: 'phys-se-rutscht-immer',
    course: KRAEFTE,
    name: 'Auf jeder Schräge rutscht der Körper los',
    wrongFormula: T`\alpha > 0 \Rightarrow \text{rutscht}`,
    why: {
      detailed: T`Der Hangabtrieb zieht zwar bei jeder Neigung, aber die Haftreibung hält dagegen, bis zu ihrem Höchstwert $\mu_\mathrm{H}\,F_\mathrm{N}$. Erst wenn der Hangabtrieb größer ist, also oberhalb des Grenzwinkels, rutscht der Körper los.`,
      short: 'Die Haftreibung hält bis zum Grenzwinkel.',
    },
  },
  {
    id: 'phys-se-schwer-rutscht',
    course: KRAEFTE,
    name: 'Die Masse entscheidet, ob der Körper rutscht',
    wrongFormula: T`m \text{ groß} \Rightarrow \text{haftet bzw. rutscht}`,
    why: {
      detailed: T`Hangabtrieb $m\,g\sin\alpha$ und größte Haftreibung $\mu_\mathrm{H}\,m\,g\cos\alpha$ wachsen beide mit der Masse. Beim Vergleich kürzt sie sich: Es entscheiden nur der Winkel und die Haftreibungszahl. Ein schwerer und ein leichter Körper aus demselben Stoff rutschen bei derselben Neigung los.`,
      short: 'Die Masse kürzt sich beim Vergleich.',
    },
  },
  {
    id: 'phys-se-mu-ohne-a',
    course: KRAEFTE,
    name: T`$\mu_\mathrm{G} = \tan\alpha$ trotz Beschleunigung`,
    wrongFormula: T`\mu_\mathrm{G} = \tan\alpha`,
    why: {
      detailed: T`$\mu = \tan\alpha$ gilt nur, wenn Reibung und Hangabtrieb gleich groß sind: beim Haften am Grenzwinkel oder beim gleichförmigen Rutschen. Wird der Körper schneller, ist der Hangabtrieb größer als die Gleitreibung; die Beschleunigung gehört in den Ansatz.`,
      short: T`$\tan\alpha$ nur ohne Beschleunigung.`,
    },
  },
  // ---------------------------------------------------------------- Kräfte: Reibung (Schritt 3c-2)
  {
    id: 'phys-rb-mu-vergessen',
    course: KRAEFTE,
    name: 'Reibungszahl vergessen',
    wrongFormula: T`F_\mathrm{R} = m\,g`,
    why: {
      detailed: T`Wie stark zwei Flächen aneinander haften oder reiben, sagt die Reibungszahl; sie gehört in jede Reibungskraft. Auf glattem Eis ist sie sehr klein, bei Gummi auf trockenem Beton sogar größer als $1$. Ohne sie tut die Rechnung so, als wäre die Reibung bei jedem Stoffpaar genau so groß wie die Normalkraft.`,
      short: 'Die Reibungszahl gehört in die Reibungskraft.',
    },
  },
  {
    id: 'phys-rb-mu-kehrwert',
    course: KRAEFTE,
    name: 'Reibungszahl als Kehrwert',
    wrongFormula: T`\mu = \frac{m\,g}{F_\mathrm{R}}`,
    why: {
      detailed: 'Prüfe mit einem Grenzfall: Ist die gemessene Reibung sehr klein, etwa auf Eis, muss auch die Reibungszahl klein sein. Was liefert deine Formel dann?',
      short: 'Probe: kleine Reibung, kleine Reibungszahl?',
    },
  },
  {
    id: 'phys-rb-bewegt-immer',
    course: KRAEFTE,
    name: 'Jede Kraft setzt den Körper in Bewegung',
    wrongFormula: T`F > 0 \Rightarrow a > 0`,
    why: {
      detailed: T`Ein ruhender Körper bleibt liegen, solange die Haftreibung dagegenhalten kann: bis zu ihrem Höchstwert $\mu_\mathrm{H}\,F_\mathrm{N}$. Bis dahin ist die Haftreibung so groß wie der Zug, die Summe der Kräfte bleibt $0$. Erst ein Zug über dem Höchstwert reißt ihn los.`,
      short: 'Die Haftreibung hält bis zu ihrem Höchstwert dagegen.',
    },
  },
  {
    id: 'phys-rb-masse-nicht-geteilt',
    course: KRAEFTE,
    name: 'Kraft nicht durch die Masse geteilt',
    wrongFormula: T`a = \mu_\mathrm{G}\,m\,g`,
    why: {
      detailed: T`Nach dem 2. Axiom ist die Beschleunigung die resultierende Kraft geteilt durch die Masse, $a = \frac{F}{m}$. Eine Kraft in Newton ist keine Beschleunigung in $\mathrm{m/s^2}$; die Einheit zeigt den Fehler.`,
      short: T`$a = \frac{F}{m}$: durch die Masse teilen.`,
    },
  },
  {
    id: 'phys-rb-g-vergessen',
    course: KRAEFTE,
    name: T`Fallbeschleunigung $g$ vergessen`,
    wrongFormula: T`a = \mu_\mathrm{G}`,
    why: {
      detailed: T`Eine Reibungszahl hat keine Einheit, eine Beschleunigung schon. Prüfe die Einheit: Woher kommt in der Reibungskraft das $\mathrm{m/s^2}$, und was davon bleibt nach dem Teilen durch die Masse?`,
      short: 'Prüfe die Einheit.',
    },
  },
  {
    id: 'phys-rb-haft-gleit-vertauscht',
    course: KRAEFTE,
    name: 'Haft- und Gleitreibung bei der Messung vertauscht',
    wrongFormula: T`\mu_\mathrm{H} = \frac{F_\mathrm{RG}}{m\,g}`,
    why: {
      detailed: 'Haften und Gleiten gehören zu verschiedenen Abschnitten der Messung: das Haften zur Zeit bis zum Losreißen, das Gleiten zur Zeit danach. Überlege, welcher Wert in welchem Abschnitt gemessen wurde.',
      short: 'Haften bis zum Losreißen, Gleiten danach.',
    },
  },
  {
    id: 'phys-rb-zugkraft-abgelesen',
    course: KRAEFTE,
    name: 'Zugkraft statt Reibungskraft abgelesen',
    wrongFormula: T`F_\mathrm{R} = F_\mathrm{max}`,
    why: {
      detailed: 'Im Diagramm steht die Kraft, mit der gezogen wird, an der waagerechten Achse, die Reibungskraft an der senkrechten. Die gesuchte Reibung liest man an der Höhe der Kurve ab, nicht an der Stelle, bis zu der die Messung reicht.',
      short: 'Die Reibung steht an der senkrechten Achse.',
    },
  },
  {
    id: 'phys-rb-masse-vergessen',
    course: KRAEFTE,
    name: 'Nur eine der Massen genommen',
    wrongFormula: T`F_\mathrm{N} = m\,g \text{ (ohne Wagen)}`,
    why: {
      detailed: 'Überlege, was alles auf den Rädern steht und mit ihnen rollt. Die Normalkraft gehört zu allem, was auf die Räder drückt, und mit ihr die Rollreibung.',
      short: 'Was drückt alles auf die Räder?',
    },
  },
  {
    id: 'phys-rb-abs-vertauscht',
    course: KRAEFTE,
    name: 'Mit ABS Gleitreibung, blockiert Haftreibung',
    wrongFormula: T`a_\mathrm{ABS} = \mu_\mathrm{G}\,g`,
    why: {
      detailed: 'Überlege, ob die Stelle des Reifens, die gerade die Straße berührt, über die Straße rutscht, wenn das Rad rollt, und wenn es blockiert. Welche Reibung wirkt an einer Stelle, die ruht, und welche an einer, die rutscht?',
      short: 'Rutscht die Berührstelle oder nicht?',
    },
  },
  {
    id: 'phys-rb-kehrwert-differenz',
    course: KRAEFTE,
    name: 'Differenz der Kehrwerte als Kehrwert der Differenz',
    wrongFormula: T`\frac{1}{\mu_\mathrm{G}} - \frac{1}{\mu_\mathrm{H}} = \frac{1}{\mu_\mathrm{H} - \mu_\mathrm{G}}`,
    why: {
      detailed: T`Brüche zieht man nicht ab, indem man die Nenner abzieht. Auf einen Nenner gebracht ist $\frac{1}{\mu_\mathrm{G}} - \frac{1}{\mu_\mathrm{H}} = \frac{\mu_\mathrm{H} - \mu_\mathrm{G}}{\mu_\mathrm{G}\,\mu_\mathrm{H}}$. Probe mit Zahlen: $\frac{1}{2} - \frac{1}{4} = \frac{1}{4}$, aber $\frac{1}{4 - 2} = \frac{1}{2}$.`,
      short: 'Auf einen Nenner bringen, nicht die Nenner abziehen.',
    },
  },
  {
    id: 'phys-rb-normal-fest',
    course: KRAEFTE,
    name: 'Normalkraft beim schrägen Ziehen oder Drücken nicht angepasst',
    wrongFormula: T`F_\mathrm{N} = m\,g \text{ (trotz } F\sin\beta\text{)}`,
    why: {
      detailed: T`Die Normalkraft ist so groß, wie der Körper insgesamt auf den Boden drückt. Eine schräge Kraft hat auch einen Teil quer zum Boden, und der ändert, wie stark der Körper auf den Boden drückt; mit der Normalkraft ändert sich die Reibung. Zerlege darum jede schräge Kraft.`,
      short: 'Zerlege die schräge Kraft auch quer zum Boden.',
    },
  },
  {
    id: 'phys-rb-quer-vorzeichen',
    course: KRAEFTE,
    name: 'Teil quer zum Boden mit falschem Vorzeichen',
    wrongFormula: T`F_\mathrm{N} = m\,g + F\sin\beta \text{ (gezogen)}`,
    why: {
      detailed: T`Überlege, wohin der Teil $F\sin\beta$ quer zum Boden zeigt: zum Boden hin oder vom Boden weg? Und drückt der Körper dann stärker oder schwächer auf den Boden als ohne diese Kraft?`,
      short: T`Wohin zeigt der Teil $F\sin\beta$?`,
    },
  },
  {
    id: 'phys-rb-winkel-kehrwert',
    course: KRAEFTE,
    name: T`Günstigster Winkel mit $\tan\beta = \frac{1}{\mu}$`,
    wrongFormula: T`\tan\beta = \frac{1}{\mu_\mathrm{G}}`,
    why: {
      detailed: T`Prüfe die Bedingung mit einem Grenzfall: Ohne Reibung ($\mu = 0$) braucht man den Körper nicht anzuheben und zieht am besten waagerecht, also mit $\beta = 0$. Welchen Winkel liefert deine Bedingung für $\mu = 0$?`,
      short: T`Probe: Ohne Reibung ist waagerecht am besten.`,
    },
  },
  {
    id: 'phys-rb-winkel-sin',
    course: KRAEFTE,
    name: T`Günstigster Winkel mit $\sin\beta = \mu$`,
    wrongFormula: T`\sin\beta = \mu_\mathrm{G}`,
    why: {
      detailed: T`Prüfe die Bedingung mit einem Grenzfall: Mit $\mu = 1$ hieße $\sin\beta = 1$ ein Winkel von $90^\circ$. Dann zöge man senkrecht nach oben, und längs des Bodens zöge gar nichts. Beim Nullsetzen der Ableitung bleiben zwei Winkelfunktionen stehen; beide gehören in die Bedingung.`,
      short: T`Probe mit $\mu = 1$: senkrecht ziehen?`,
    },
  },
  {
    id: 'phys-rb-winkel-45',
    course: KRAEFTE,
    name: T`Günstigster Winkel immer $45^\circ$`,
    wrongFormula: T`\beta = 45^\circ`,
    why: {
      detailed: T`$45^\circ$ ist der günstigste Wurfwinkel, nicht der günstigste Zugwinkel. Wie steil man ziehen sollte, hängt von der Reibung ab: Je kleiner sie ist, desto weniger bringt es, den Körper anzuheben, und desto flacher zieht man am besten.`,
      short: 'Der Winkel hängt von der Reibungszahl ab.',
    },
  },
  // ---------------------------------------------------------------- Kräfte: Aufzug und Trägheitskräfte (Schritt 3d-1)
  {
    id: 'phys-af-fahrtrichtung',
    course: KRAEFTE,
    name: 'Nach der Fahrtrichtung statt nach der Beschleunigung geurteilt',
    wrongFormula: T`\text{fährt nach unten und bremst:}\ F_\mathrm{N} = m\,(g - a)`,
    why: {
      detailed: T`Für die Kräfte zählt die Richtung der **Beschleunigung**, nicht die der Fahrt. Die Beschleunigung zeigt dorthin, wohin sich die Geschwindigkeit ändert: Wird der Aufzug schneller, zeigt sie in Fahrtrichtung, wird er langsamer, zeigt sie gegen die Fahrt. Bestimme erst ihre Richtung, dann das Vorzeichen.`,
      short: 'Die Richtung der Beschleunigung zählt, nicht die der Fahrt.',
    },
  },
  {
    id: 'phys-af-vorzeichen',
    course: KRAEFTE,
    name: 'Vorzeichen der Beschleunigung falsch',
    wrongFormula: T`\text{nach oben beschleunigt:}\ F_\mathrm{N} = m\,(g - a)`,
    why: {
      detailed: T`Lege die Achse nach oben und schreibe das 2. Axiom: Kraft nach oben minus Gewichtskraft ist $m\,a$, mit dem Vorzeichen der Beschleunigung. Zeigt sie nach oben, muss die Kraft von unten **mehr** als die Gewichtskraft liefern, denn sie trägt den Körper und beschleunigt ihn noch dazu; zeigt sie nach unten, weniger.`,
      short: 'Beschleunigung nach oben: Die tragende Kraft ist größer als $m\\,g$.',
    },
  },
  {
    id: 'phys-af-a-wie-traegheit',
    course: KRAEFTE,
    name: 'Beschleunigung mit der Richtung verwechselt, in die man gedrückt wird',
    wrongFormula: T`\text{fährt nach oben an:}\ \vec a\ \text{nach unten}`,
    why: {
      detailed: 'Was man im Aufzug spürt, ist die Trägheitskraft: Fährt er nach oben an, wird man in den Boden gedrückt, fährt er nach unten an, fühlt man sich leichter. Die Trägheitskraft zeigt **entgegen** der Beschleunigung. Die Beschleunigung selbst zeigt dorthin, wohin der Aufzug schneller wird.',
      short: 'Was man spürt, zeigt gegen die Beschleunigung.',
    },
  },
  {
    id: 'phys-af-keine-beschleunigung',
    course: KRAEFTE,
    name: 'Keine Beschleunigung, obwohl sich die Geschwindigkeit ändert',
    wrongFormula: T`a = 0`,
    why: {
      detailed: 'Beschleunigung heißt: Die Geschwindigkeit ändert sich. Beim Anfahren wird der Aufzug schneller, beim Bremsen langsamer; in beiden Fällen ist die Beschleunigung nicht $0$. Nur bei gleichbleibender Geschwindigkeit (oder in Ruhe) ist sie $0$.',
      short: 'Anfahren und Bremsen sind Beschleunigungen.',
    },
  },
  {
    id: 'phys-af-a-vergessen',
    course: KRAEFTE,
    name: 'Beschleunigung vergessen, gerechnet wie in Ruhe',
    wrongFormula: T`F_\mathrm{N} = m\,g`,
    why: {
      detailed: 'So wäre es nur in Ruhe oder bei gleichbleibender Geschwindigkeit. Wird der Körper beschleunigt, heben sich die Kräfte nicht auf: Ihre Summe ist $m\\,a$ (bzw. im beschleunigten System kommt die Trägheitskraft dazu). Die Beschleunigung gehört in den Ansatz.',
      short: 'Mit Beschleunigung heben sich die Kräfte nicht auf.',
    },
  },
  {
    id: 'phys-af-g-vergessen',
    course: KRAEFTE,
    name: 'Gewichtskraft vergessen',
    wrongFormula: T`F_\mathrm{N} = m\,a`,
    why: {
      detailed: 'Auch im beschleunigten Aufzug zieht die Erde den Körper mit $m\\,g$ nach unten. Die Kraft von unten (Boden oder Seil) ist darum um $m\\,a$ größer oder kleiner als die Gewichtskraft; ohne die Gewichtskraft fehlt der größte Teil.',
      short: 'Die Gewichtskraft wirkt immer mit.',
    },
  },
  {
    id: 'phys-af-anzeige-newton',
    course: KRAEFTE,
    name: 'Anzeige der Waage in Kilogramm mit der Kraft in Newton verwechselt',
    wrongFormula: T`m_\mathrm{A} = m\,(g + a)`,
    why: {
      detailed: 'Eine Personenwaage misst eine Kraft, ist aber in Kilogramm beschriftet: Sie teilt die Kraft, mit der sie gedrückt wird, durch $g$. Eine Kraft in Newton ist keine Masse in Kilogramm; die Einheit zeigt den Fehler.',
      short: 'Die Waage zeigt die Kraft geteilt durch $g$.',
    },
  },
  {
    id: 'phys-af-gewicht-nicht-abgezogen',
    course: KRAEFTE,
    name: 'Gewichtskraft nicht abgezogen',
    wrongFormula: T`a = \frac{F}{m}`,
    why: {
      detailed: 'Im 2. Axiom steht die **Summe** der Kräfte: Kraft von unten (Seil oder Boden) minus Gewichtskraft. Nur dieser Unterschied beschleunigt, nach oben oder nach unten. Probe: Ist die Kraft von unten genau so groß wie die Gewichtskraft, darf keine Beschleunigung herauskommen.',
      short: 'Es beschleunigt nur der Unterschied zur Gewichtskraft.',
    },
  },
  {
    id: 'phys-af-falsche-masse',
    course: KRAEFTE,
    name: 'Durch die angezeigte statt durch die wahre Masse geteilt',
    wrongFormula: T`a = \frac{m_\mathrm{A} - m}{m_\mathrm{A}}\,g`,
    why: {
      detailed: 'Die Masse ändert sich im Aufzug nicht; nur die Anzeige der Waage ändert sich. Im 2. Axiom steht die wahre Masse des Körpers, und durch sie wird geteilt.',
      short: 'Geteilt wird durch die wahre Masse.',
    },
  },
  {
    id: 'phys-af-kabinenmasse',
    course: KRAEFTE,
    name: 'Masse der Kabine statt der Person',
    wrongFormula: T`F_\mathrm{N} = m_\mathrm{K}\,(g + a)`,
    why: {
      detailed: 'Die Waage drückt nur auf die Person. Schneide die Person frei: Auf sie wirken ihre eigene Gewichtskraft und die Normalkraft, und beide zusammen beschleunigen nur ihre Masse. Die Masse der Kabine steckt schon in der Beschleunigung.',
      short: 'Freigeschnitten ist die Person, nicht die Kabine.',
    },
  },
  {
    id: 'phys-af-vielfaches-ohne-gewicht',
    course: KRAEFTE,
    name: 'Beim Vielfachen der Gewichtskraft die Gewichtskraft selbst vergessen',
    wrongFormula: T`n = \frac{a}{g}`,
    why: {
      detailed: 'Der Boden muss die Person tragen **und** abbremsen. Teilt man die Normalkraft durch die Gewichtskraft, steckt darin der Anteil fürs Tragen (genau einmal die Gewichtskraft) und der Anteil fürs Bremsen. Probe: Ohne Bremsen muss das Vielfache $1$ sein, nicht $0$.',
      short: 'Ohne Bremsen ist das Vielfache 1.',
    },
  },
  {
    id: 'phys-af-traegheit-richtung',
    course: KRAEFTE,
    name: 'Trägheitskraft in Richtung der Beschleunigung',
    wrongFormula: T`\vec F_\mathrm{T} = m\,\vec a`,
    why: {
      detailed: T`Die Trägheitskraft ist $\vec F_\mathrm{T} = -m\,\vec a$: Sie zeigt **entgegen** der Beschleunigung des Fahrzeugs. Darum wird man beim Anfahren in den Sitz gedrückt und beim Bremsen nach vorn in den Gurt, und ein Lot schlägt entgegen der Beschleunigung aus.`,
      short: 'Die Trägheitskraft zeigt gegen die Beschleunigung.',
    },
  },
  {
    id: 'phys-af-traegheit-gewicht',
    course: KRAEFTE,
    name: 'Trägheitskraft mit der Gewichtskraft verwechselt',
    wrongFormula: T`F_\mathrm{T} = m\,g`,
    why: {
      detailed: T`Die Gewichtskraft $m\,g$ zieht immer senkrecht nach unten, auch im Stand. Die Trägheitskraft gibt es nur im beschleunigten System; sie hängt von der Beschleunigung des Fahrzeugs ab und zeigt ihr entgegen, bei waagerechter Fahrt also waagerecht.`,
      short: 'Die Trägheitskraft kommt von der Beschleunigung, nicht von $g$.',
    },
  },
  {
    id: 'phys-af-waagerecht-g',
    course: KRAEFTE,
    name: 'Fallbeschleunigung in die waagerechte Trägheitskraft gemischt',
    wrongFormula: T`F_\mathrm{T} = m\,(g + a)`,
    why: {
      detailed: 'Im Aufzug zeigen Gewichtskraft und Beschleunigung längs derselben Linie, darum stehen dort $g$ und $a$ zusammen in einer Klammer. Bei waagerechter Fahrt steht die Gewichtskraft senkrecht zur Beschleunigung; längs der Fahrt zählt nur die Beschleunigung.',
      short: 'Waagerecht gehört $g$ nicht dazu.',
    },
  },
  {
    id: 'phys-af-sin-statt-tan',
    course: KRAEFTE,
    name: 'Ausschlag eines Lots mit dem Sinus statt dem Tangens',
    wrongFormula: T`\sin\varphi = \frac{a}{g}`,
    why: {
      detailed: T`Zeichne das Kräftedreieck im Fahrzeug: Gewichtskraft $m\,g$ senkrecht und Trägheitskraft $m\,a$ waagerecht sind die beiden **Katheten**, die Fadenkraft ist die Hypotenuse. Gegenkathete geteilt durch Ankathete ist der Tangens, nicht der Sinus.`,
      short: '$m\\,a$ und $m\\,g$ sind beide Katheten.',
    },
  },
  {
    id: 'phys-af-tan-kehrwert',
    course: KRAEFTE,
    name: 'Tangens des Ausschlags als Kehrwert',
    wrongFormula: T`\tan\varphi = \frac{g}{a}`,
    why: {
      detailed: T`Der Winkel $\varphi$ wird gegen die Senkrechte gemessen. Gegenüber liegt ihm die waagerechte Trägheitskraft, an ihm die senkrechte Gewichtskraft. Probe mit einem Grenzfall: Bei sehr kleiner Beschleunigung hängt das Lot fast senkrecht, $\varphi$ muss also klein sein.`,
      short: 'Probe: kleine Beschleunigung, kleiner Ausschlag?',
    },
  },
  // ---------------------------------------------------------------- Kräfte: Kreisbewegung (Schritt 3d-2)
  {
    id: 'phys-kr-v-statt-v2',
    course: KRAEFTE,
    name: 'Geschwindigkeit nicht quadriert',
    wrongFormula: T`a_r = \frac{v}{r}`,
    why: {
      detailed: T`Die Geschwindigkeit steht in der Zentripetalbeschleunigung **im Quadrat**: Doppelt so schnell heißt viermal so viel Kraft zur Mitte. Ebenso steht $2\pi\,n$ im Quadrat, wenn man die Drehzahl einsetzt. Die Einheit zeigt den Fehler: $\frac{\mathrm{m/s}}{\mathrm{m}} = \frac{1}{\mathrm{s}}$ ist keine Beschleunigung.`,
      short: 'Die Geschwindigkeit steht im Quadrat.',
    },
  },
  {
    id: 'phys-kr-mal-r',
    course: KRAEFTE,
    name: 'Radius auf der falschen Seite des Bruchs',
    wrongFormula: T`a_r = v^2\,r`,
    why: {
      detailed: T`Prüfe, wo der Radius hingehört. In der Zentripetalbeschleunigung steht er im Nenner: Ein größerer Kreis ist eine sanftere Kurve und braucht bei gleicher Geschwindigkeit weniger Kraft zur Mitte. Stellt man nach $v$ um, wandert er darum in den Zähler. Die Einheit zeigt den Fehler.`,
      short: 'Wo steht der Radius? Einheit prüfen.',
    },
  },
  {
    id: 'phys-kr-kehrwert',
    course: KRAEFTE,
    name: 'Formel falsch herum (Kehrwert)',
    wrongFormula: T`a_r = \frac{r}{v^2}`,
    why: {
      detailed: 'Zähler und Nenner sind vertauscht. Prüfe die Einheit, sie kommt dann verkehrt heraus, und mach eine Probe mit dem Gefühl: Schneller im Kreis braucht mehr Kraft zur Mitte, ein größerer Kreis weniger, eine längere Umlaufzeit heißt langsamer.',
      short: 'Zähler und Nenner vertauscht: Einheit prüfen.',
    },
  },
  {
    id: 'phys-kr-nach-aussen',
    course: KRAEFTE,
    name: 'Kraft nach außen, von außen betrachtet',
    wrongFormula: T`\vec a\ \text{nach außen}`,
    why: {
      detailed: 'Von außen betrachtet gibt es keine Kraft nach außen: Kein anderer Körper zieht den Körper vom Kreis weg. Ohne Kraft liefe er geradeaus weiter; damit er auf dem Kreis bleibt, muss ihn eine Kraft ständig **zur Mitte** ziehen. Die Zentrifugalkraft nach außen gibt es nur mitbewegt betrachtet, als Trägheitskraft.',
      short: 'Von außen zeigt die Kraft zur Mitte.',
    },
  },
  {
    id: 'phys-kr-tangential',
    course: KRAEFTE,
    name: 'Beschleunigung oder Kraft längs der Bahn',
    wrongFormula: T`\vec a\ \text{in Bewegungsrichtung}`,
    why: {
      detailed: 'Längs der Bahn ändert sich das Tempo nicht, darum gibt es dort keine Beschleunigung. Was sich ändert, ist die Richtung der Geschwindigkeit: Sie dreht sich ständig zur Mitte hin. Beschleunigung und Kraft zeigen darum quer zur Bewegung zur Mitte; mitbewegt zeigt die Zentrifugalkraft genau entgegen, nach außen.',
      short: 'Bei gleichem Tempo gibt es nichts längs der Bahn.',
    },
  },
  {
    id: 'phys-kr-unbeschleunigt',
    course: KRAEFTE,
    name: 'Gleichförmige Kreisbewegung für unbeschleunigt gehalten',
    wrongFormula: T`|\vec v| = \text{konst.} \Rightarrow \vec a = \vec 0`,
    why: {
      detailed: 'Beschleunigung ist jede Änderung der Geschwindigkeit, auch ihrer **Richtung**. Auf dem Kreis dreht sich die Richtung ständig, auch wenn das Tempo gleich bleibt. Ohne Kraft würde der Körper nach dem 1. Axiom geradeaus weiterfliegen.',
      short: 'Auch eine Richtungsänderung ist eine Beschleunigung.',
    },
  },
  {
    id: 'phys-kr-gewicht',
    course: KRAEFTE,
    name: 'Gewichtskraft oder Normalkraft als Kraft zur Mitte',
    wrongFormula: T`F_\mathrm{zp} = m\,g`,
    why: {
      detailed: 'Gewichtskraft und Normalkraft zeigen senkrecht, nach unten bzw. nach oben, und heben sich auf einer waagerechten Bahn auf. Zur Mitte zeigt keine von beiden. Die Kraft zur Mitte kommt von etwas, das waagerecht zieht oder drückt: Schnur, Haftreibung, Schienen, Sitz oder Wand.',
      short: 'Gewichts- und Normalkraft zeigen senkrecht, nicht zur Mitte.',
    },
  },
  {
    id: 'phys-kr-2pi-vergessen',
    course: KRAEFTE,
    name: T`Umfang ohne $2\pi$`,
    wrongFormula: T`v = \frac{r}{T}`,
    why: {
      detailed: T`In einer Runde legt der Körper den ganzen Umfang zurück, nicht nur einen Radius: Der Umfang ist $2\pi$ mal der Radius. Ebenso gehört zu jeder Umdrehung der Weg $2\pi\,r$.`,
      short: T`Eine Runde ist der Umfang $2\pi\,r$.`,
    },
  },
  {
    id: 'phys-kr-durchmesser',
    course: KRAEFTE,
    name: 'Durchmesser als Radius genommen',
    wrongFormula: T`r = d`,
    why: {
      detailed: T`Der Durchmesser geht einmal ganz durch den Kreis, der Radius nur von der Mitte bis zum Rand: $r = \frac{d}{2}$. In den Formeln der Kreisbewegung steht immer der Radius.`,
      short: 'Der Radius ist der halbe Durchmesser.',
    },
  },
  {
    id: 'phys-kr-drehzahl-minuten',
    course: KRAEFTE,
    name: 'Umdrehungen pro Minute nicht in pro Sekunde umgerechnet',
    wrongFormula: T`n = 30\,\mathrm{U/min} \to 30\,\tfrac{1}{\mathrm{s}}`,
    why: {
      detailed: T`In SI-Einheiten rechnet man mit Umdrehungen pro Sekunde. Eine Minute hat 60 Sekunden, also ist $1\,\mathrm{U/min} = \frac{1}{60}\,\frac{\mathrm{U}}{\mathrm{s}}$. Kommt eine Drehzahl in Umdrehungen pro Sekunde heraus, gibt mal 60 Umdrehungen pro Minute. Sonst liegt das Ergebnis um den Faktor 60 daneben, im Quadrat sogar um 3600.`,
      short: 'Erst in Umdrehungen pro Sekunde umrechnen.',
    },
  },
  {
    id: 'phys-kr-zentrifugal-innen',
    course: KRAEFTE,
    name: 'Zentrifugalkraft zur Mitte gerichtet',
    wrongFormula: T`\vec F_\mathrm{Z}\ \text{zur Mitte}`,
    why: {
      detailed: 'Die Zentrifugalkraft ist eine Trägheitskraft: Sie zeigt **entgegen** der Zentripetalbeschleunigung, also von der Mitte weg. Das spürt man in der Kurve: Man wird gegen die äußere Tür gedrückt, nicht zur Kurvenmitte.',
      short: 'Trägheitskraft: entgegen der Beschleunigung, nach außen.',
    },
  },
  {
    id: 'phys-kr-gegenkraft',
    course: KRAEFTE,
    name: 'Zentrifugalkraft als Gegenkraft nach dem 3. Axiom',
    wrongFormula: T`\vec F_\mathrm{Z}\ \text{als Gegenkraft zu}\ \vec F`,
    why: {
      detailed: 'Kraft und Gegenkraft nach dem 3. Axiom wirken immer auf **zwei verschiedene** Körper. Die Zentrifugalkraft wirkt aber auf denselben Körper wie die Kraft zur Mitte, und es gibt sie nur mitbewegt betrachtet, als Trägheitskraft. Die echte Gegenkraft wirkt auf das, was den Körper hält: Griff, Sitz, Wand oder Schnur.',
      short: 'Gegenkräfte wirken auf zwei verschiedene Körper.',
    },
  },
  {
    id: 'phys-kr-beide-systeme',
    course: KRAEFTE,
    name: 'Von außen und mitbewegt vermischt',
    wrongFormula: T`F - F_\mathrm{Z} = m\,a_r`,
    why: {
      detailed: T`Entscheide dich für eine Sicht. Von außen wirkt nur die echte Kraft zur Mitte; sie ist Masse mal Zentripetalbeschleunigung. Mitbewegt ruht der Körper, die Zentrifugalkraft kommt dazu, und die Summe der Kräfte ist $0$. Beides zugleich zählt die Trägheit doppelt.`,
      short: T`Entweder von außen mit $m\,a_r$ oder mitbewegt mit $F_\mathrm{Z}$.`,
    },
  },
  {
    id: 'phys-kr-wie-bremsweg',
    course: KRAEFTE,
    name: 'Faktor 2 wie beim Bremsweg',
    wrongFormula: T`r_\mathrm{min} = \frac{v^2}{2\,\mu_\mathrm{H}\,g}`,
    why: {
      detailed: T`Die 2 kommt beim Bremsweg aus der Bewegungsgleichung $v^2 = 2\,a\,s$. In der Kurve steht keine Bewegungsgleichung, sondern das 2. Axiom zur Mitte: Masse mal Zentripetalbeschleunigung gleich größte Haftreibung. Dort gibt es keinen Faktor 2.`,
      short: 'In der Kurve gibt es keine 2 wie beim Bremsweg.',
    },
  },
  {
    id: 'phys-kr-masse-nicht-gekuerzt',
    course: KRAEFTE,
    name: 'Masse nicht gekürzt',
    wrongFormula: T`v_\mathrm{max} = \sqrt{\mu_\mathrm{H}\,m\,g\,r}`,
    why: {
      detailed: 'Die Masse steht auf beiden Seiten der Gleichung: in der Zentripetalkraft und in der größten Haftreibung. Sie kürzt sich heraus, darum rutscht ein schweres Auto in derselben Kurve bei derselben Geschwindigkeit wie ein leichtes. Die Einheit zeigt den Fehler: Unter der Wurzel bliebe ein Kilogramm übrig.',
      short: 'Die Masse steht auf beiden Seiten und kürzt sich.',
    },
  },
  // ---------------------------------------------------------------- Diagramme (M10 Schritt 4a-1, Baustein „Steigung und Fläche“)
  {
    id: 'phys-dia-kehrwert',
    course: DIAGRAMME,
    name: 'Steigung falsch herum',
    wrongFormula: T`v = \frac{\Delta t}{\Delta x}`,
    why: {
      detailed: T`Die Steigung ist „hoch durch quer“: Änderung an der senkrechten Achse geteilt durch die Änderung an der Zeitachse. Falsch herum gerechnet kommt auch die Einheit verkehrt heraus, etwa $\mathrm{s/m}$ statt $\mathrm{m/s}$.`,
      short: 'Steigung ist „hoch durch quer“: senkrechte Änderung durch Zeitspanne.',
    },
  },
  {
    id: 'phys-dia-wert-statt-steigung',
    course: DIAGRAMME,
    name: 'Wert abgelesen statt Steigung',
    wrongFormula: T`v = x(t)`,
    why: {
      detailed: T`Hier ist die Steigung gefragt, nicht der Wert an der senkrechten Achse. Im $x$-$t$-Diagramm sagt die Höhe, wo der Körper ist; wie schnell er ist, zeigt erst die Steigung. Im $v$-$t$-Diagramm entsprechend: Die Höhe ist $v$, die Steigung ist $a$.`,
      short: 'Gefragt ist die Steigung, nicht die Höhe der Kurve.',
    },
  },
  {
    id: 'phys-dia-endwert',
    course: DIAGRAMME,
    name: 'Endwerte statt Änderungen',
    wrongFormula: T`v = \frac{x_\mathrm{E}}{t_\mathrm{E}}`,
    why: {
      detailed: T`Für die Steigung braucht man Änderungen: $\Delta x = x_\mathrm{E} - x_\mathrm{A}$ und $\Delta t = t_\mathrm{E} - t_\mathrm{A}$, jeweils „Ende minus Anfang“ des Abschnitts. Die Werte am Ende allein geben die Gerade vom Ursprung zu diesem Punkt, nicht die Kurve selbst.`,
      short: 'Steigung aus Änderungen: Ende minus Anfang, oben und unten.',
    },
  },
  {
    id: 'phys-dia-vorzeichen',
    course: DIAGRAMME,
    name: 'Vorzeichen verloren',
    wrongFormula: T`a = \frac{|\Delta v|}{\Delta t}`,
    why: {
      detailed: T`Fällt die Kurve, ist die Änderung „Ende minus Anfang“ negativ, und mit ihr die Steigung. Ein negatives $v$ heißt: Der Körper bewegt sich gegen die Achsrichtung. Ein negatives $a$ heißt: $v$ nimmt ab. Das Vorzeichen gehört zum Ergebnis.`,
      short: 'Fällt die Kurve, ist die Steigung negativ.',
    },
  },
  {
    id: 'phys-dia-flaeche-statt-steigung',
    course: DIAGRAMME,
    name: 'Fläche statt Steigung',
    wrongFormula: T`a = \Delta v \cdot \Delta t`,
    why: {
      detailed: T`Ein Produkt aus Wert und Zeit ist eine Fläche unter der Kurve, keine Steigung. Die Steigung ist ein Quotient: senkrechte Änderung geteilt durch die Zeitspanne. Prüfe die Einheit: Aus $\mathrm{m/s} \cdot \mathrm{s}$ wird eine Länge.`,
      short: 'Steigung ist ein Quotient, kein Produkt.',
    },
  },
  {
    id: 'phys-dia-steigung-statt-flaeche',
    course: DIAGRAMME,
    name: 'Steigung statt Fläche',
    wrongFormula: T`\Delta x = \frac{v}{\Delta t}`,
    why: {
      detailed: T`Gefragt ist die Fläche unter der Kurve. Der Quotient aus Höhe und Zeitspanne ist die Steigung, eine andere Größe. Prüfe die Einheit: Eine Fläche unter $v(t)$ hat $\mathrm{m/s} \cdot \mathrm{s} = \mathrm{m}$, eine unter $a(t)$ hat $\mathrm{m/s^2} \cdot \mathrm{s} = \mathrm{m/s}$; geteilt durch die Zeit käme $\mathrm{m/s^2}$ bzw. $\mathrm{m/s^3}$ heraus.`,
      short: 'Für die Fläche nicht durch die Zeitspanne teilen: Das gäbe die Steigung.',
    },
  },
  {
    id: 'phys-dia-halb-vergessen',
    course: DIAGRAMME,
    name: 'Dreieck als Rechteck gezählt',
    wrongFormula: T`\Delta x = v_1\,t_1`,
    why: {
      detailed: T`Eine schräge Gerade schließt mit der Zeitachse ein Dreieck ein (bzw. ein Trapez), kein Rechteck. Ein Dreieck ist ein halbes Rechteck: $\frac{1}{2} \cdot \text{Höhe} \cdot \text{Breite}$, ein Trapez mittlere Höhe mal Breite.`,
      short: T`Dreieck: $\frac{1}{2}$ mal Höhe mal Breite.`,
    },
  },
  {
    id: 'phys-dia-startwert',
    course: DIAGRAMME,
    name: 'Anfangswert vergessen',
    wrongFormula: T`x = \Delta x`,
    why: {
      detailed: T`Fläche und Steigungsdreieck geben nur Änderungen. Wo der Körper ist oder wie schnell er ist, hängt auch vom Anfang ab: $x = x_0 + \Delta x$, $v = v_0 + \Delta v$. Geht es von einem Punkt des Diagramms aus weiter, ist dieser Punkt der Anfang.`,
      short: T`Wert = Anfangswert + Änderung.`,
    },
  },
  {
    id: 'phys-dia-unter-achse',
    course: DIAGRAMME,
    name: 'Fläche unter der Achse positiv gezählt',
    wrongFormula: T`\Delta x = A_1 + |A_2|`,
    why: {
      detailed: T`Unter der Zeitachse ist der Wert negativ: Im $v$-$t$-Diagramm bewegt sich der Körper dort zurück, im $a$-$t$-Diagramm nimmt $v$ ab. Diese Flächen zählen für die Änderung negativ.`,
      short: 'Fläche unter der Zeitachse zählt negativ.',
    },
  },
  {
    id: 'phys-dia-weg-verrechnet',
    course: DIAGRAMME,
    name: 'Weg mit Verschiebung verwechselt',
    wrongFormula: T`s = A_1 + A_2`,
    why: {
      detailed: T`Der Weg ist die ganze zurückgelegte Strecke, hin und zurück. Er zählt jede Teilfläche mit ihrem Betrag. Mit Vorzeichen addiert ergibt sich die Verschiebung, also nur, wie weit Anfang und Ende auseinanderliegen.`,
      short: 'Weg: alle Teilflächen als Beträge addieren.',
    },
  },
  {
    id: 'phys-dia-einheit-achse',
    course: DIAGRAMME,
    name: 'Einheiten der Achsen nicht umgerechnet',
    wrongFormula: T`a = \frac{\Delta v}{\Delta t}\ \text{in}\ \frac{\mathrm{km/h}}{\mathrm{s}}`,
    why: {
      detailed: T`Die Zahl aus dem Diagramm hat die Einheiten der Achsen, etwa $\frac{\mathrm{km}}{\mathrm{min}}$ oder $\frac{\mathrm{km/h}}{\mathrm{s}}$. Für die gefragte Einheit muss man umrechnen: $1\,\mathrm{h} = 60\,\mathrm{min}$, $1\,\mathrm{km/h} = \frac{1}{3{,}6}\,\mathrm{m/s}$.`,
      short: 'Einheiten der Achsen in die gefragte Einheit umrechnen.',
    },
  },
  {
    id: 'phys-dia-zeitversatz',
    course: DIAGRAMME,
    name: 'Zeitpunkt und Zeitspanne verwechselt',
    wrongFormula: T`\Delta t = t_2`,
    why: {
      detailed: T`Ein Zeitpunkt ist ein Wert an der Zeitachse, eine Zeitspanne der Abstand zweier Zeitpunkte: $\Delta t = t_2 - t_1$. Beginnt ein Abschnitt nicht bei $t = 0$, ist seine Dauer kürzer als sein Endzeitpunkt. Umgekehrt: Wer eine Dauer ausrechnet, muss den Startzeitpunkt noch dazuzählen.`,
      short: T`Zeitspanne $\Delta t = t_2 - t_1$, nicht der Zeitpunkt.`,
    },
  },
  {
    id: 'phys-dia-mittel-arithmetisch',
    course: DIAGRAMME,
    name: 'Mittelwert der Geschwindigkeiten statt Strecke durch Zeit',
    wrongFormula: T`\bar v = \frac{v_1 + v_2 + v_3}{3}`,
    why: {
      detailed: T`Die mittlere Geschwindigkeit ist Verschiebung durch Zeit, $\bar v = \frac{\Delta x}{\Delta t}$. Der Mittelwert der Geschwindigkeiten zählt jeden Abschnitt gleich, egal wie lange er dauert; ein langer Abschnitt muss aber mehr zählen.`,
      short: T`$\bar v = \frac{\Delta x}{\Delta t}$, nicht der Mittelwert der Geschwindigkeiten.`,
    },
  },
  {
    id: 'phys-dia-rechteck-ganz',
    course: DIAGRAMME,
    name: 'Ganze Fläche als ein Rechteck',
    wrongFormula: T`\Delta x = v_\mathrm{max}\,t`,
    why: {
      detailed: T`Die Kurve ist nicht überall gleich hoch: Beim Anfahren und Bremsen ist der Körper langsamer. Die Fläche muss man an den Ecken in Rechtecke, Dreiecke und Trapeze zerlegen und die Teile addieren.`,
      short: 'Fläche an den Ecken zerlegen: Rechtecke, Dreiecke, Trapeze.',
    },
  },
  {
    id: 'phys-dia-falsche-groesse',
    course: DIAGRAMME,
    name: T`Fläche unter $a(t)$ als Verschiebung`,
    wrongFormula: T`\Delta x = \frac{1}{2}\,a\,\Delta t^2`,
    why: {
      detailed: T`Die Fläche unter $a(t)$ hat die Einheit $\mathrm{m/s^2} \cdot \mathrm{s} = \mathrm{m/s}$: Sie ist die Änderung der Geschwindigkeit. Die Verschiebung ist die Fläche unter $v(t)$, eine Stufe tiefer.`,
      short: T`Fläche unter $a(t)$ ist $\Delta v$, nicht $\Delta x$.`,
    },
  },
  // ---------------------------------------------------------------- Diagramme (M10 Schritt 4a-2, Baustein „Sekante und Tangente“)
  {
    id: 'phys-sek-sekante-statt-tangente',
    course: DIAGRAMME,
    name: 'Mittlerer statt momentaner Wert',
    wrongFormula: T`v(t_2) = \frac{x_2 - x_1}{t_2 - t_1}`,
    why: {
      detailed: 'Eine Sekante verbindet zwei Punkte der Kurve. Ihre Steigung ist der Mittelwert über die ganze Zeitspanne dazwischen. Der Wert in einem einzigen Moment ist die Steigung der Tangente: Sie berührt die Kurve nur an dieser Stelle. Ist die Kurve gekrümmt, sind beide verschieden.',
      short: 'Momentan: Steigung der Tangente. Mittel: Steigung der Sekante.',
    },
  },
  {
    id: 'phys-sek-tangente-statt-sekante',
    course: DIAGRAMME,
    name: 'Momentaner statt mittlerer Wert',
    wrongFormula: T`\bar v = v(t_2)`,
    why: {
      detailed: 'Gefragt ist der Mittelwert über eine Zeitspanne, also die Steigung der Sekante durch die beiden Punkte der Kurve. Die Tangente an einer Stelle gibt nur den Wert in diesem einen Moment. Bei einer gekrümmten Kurve ist er größer oder kleiner als das Mittel.',
      short: 'Mittelwert: Steigung der Sekante, nicht der Tangente.',
    },
  },
  {
    id: 'phys-sek-falsche-stelle',
    course: DIAGRAMME,
    name: 'Tangente an der falschen Stelle',
    wrongFormula: T`v(t_1) = v(t_2)`,
    why: {
      detailed: 'Eine Tangente gehört zu genau einem Punkt der Kurve: Sie berührt die Kurve dort und hat dieselbe Steigung wie sie. Eine Tangente an einer anderen Stelle hat eine andere Steigung, weil sich die Steigung der gekrümmten Kurve von Stelle zu Stelle ändert.',
      short: 'Die Tangente muss die Kurve im gefragten Punkt berühren.',
    },
  },
  {
    id: 'phys-sek-mitte-ohne-start',
    course: DIAGRAMME,
    name: 'Halbe Dauer statt Zeitpunkt in der Mitte',
    wrongFormula: T`t_\mathrm{m} = \frac{t_2 - t_1}{2}`,
    why: {
      detailed: T`$\frac{t_2 - t_1}{2}$ ist die halbe Dauer, also eine Zeitspanne. Gefragt ist ein Zeitpunkt an der Zeitachse: Die halbe Dauer zählt erst ab dem Anfang der Zeitspanne, nicht ab $t = 0$.`,
      short: 'Die halbe Dauer zählt ab dem Anfang der Zeitspanne.',
    },
  },
  {
    id: 'phys-sek-mittel-am-ende',
    course: DIAGRAMME,
    name: 'Mittelwert erst am Ende der Zeitspanne',
    wrongFormula: T`t_\mathrm{m} = t_2`,
    why: {
      detailed: 'Am Ende der Zeitspanne ist der Wert am größten oder am kleinsten, nicht gleich dem Mittel. Ändert er sich gleichmäßig, liegt der Mittelwert zwischen Anfangs- und Endwert, also auch der Zeitpunkt, zu dem er erreicht wird: zwischen Anfang und Ende der Zeitspanne.',
      short: 'Das Mittel wird nicht am Ende der Zeitspanne erreicht.',
    },
  },
  {
    id: 'phys-sek-mittel-faktor',
    course: DIAGRAMME,
    name: 'Mittlere Geschwindigkeit halbiert statt verdoppelt',
    wrongFormula: T`v_2 = \frac{\bar v}{2}`,
    why: {
      detailed: T`Ändert sich $v$ gleichmäßig, liegt das Mittel in der Mitte zwischen $0$ und dem größten Wert. Der größte Wert ist also größer als das Mittel, nicht kleiner.`,
      short: 'Der größte Wert ist größer als das Mittel, nicht kleiner.',
    },
  },
  {
    id: 'phys-sek-steigung-als-a',
    course: DIAGRAMME,
    name: T`Steigung im $x$-$t$-Diagramm als Beschleunigung`,
    wrongFormula: T`a = \frac{x_2 - x_1}{t_2 - t_1}`,
    why: {
      detailed: T`Die Steigung im $x$-$t$-Diagramm ist Ort durch Zeit, also eine Geschwindigkeit. Die Beschleunigung ist die Änderung der Geschwindigkeit je Zeit: Dafür braucht man zwei Geschwindigkeiten, hier die Steigungen der beiden Tangenten.`,
      short: 'Ort durch Zeit ist eine Geschwindigkeit, keine Beschleunigung.',
    },
  },
]

const BY_ID = new Map(PHYS_ERROR_RULES.map((r) => [r.id, r]))

// Fehler anderer Tätigkeiten, die seit Schritt 3a-2 auch in „Kräfte“ (Baustein „Kraft und Beschleunigung“) vorkommen: Umrechnen,
// Bewegungsgleichungen, Faktorfragen
export const KRAEFTE_BORROWED: readonly string[] = [
  'phys-vorsatz-nicht-umgerechnet',
  'phys-bew-nicht-umgerechnet',
  'phys-bew-kmh-mal',
  'phys-bew-kehrwert',
  'phys-bew-mal-statt-geteilt',
  'phys-bew-halb-vergessen',
  'phys-bew-quadrat-vergessen',
  'phys-bew-ohne-v0',
  'phys-bew-differenz-quadrat',
  'phys-bew-faktor-linear',
  'phys-bew-faktor-quadrat',
  'phys-bew-faktor-kehrwert',
  // seit 3b-2 (Seile und Rollen): Fallzeit an der Rolle
  'phys-bew-wurzel-vergessen',
]

export function physErrorRule(id: string): PhysErrorRule {
  const rule = BY_ID.get(id)
  if (!rule) throw new Error(`Unbekannter Rechenfehler ${id}`)
  return rule
}
