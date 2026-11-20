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
      detailed: T`Bevor Werte in eine Formel kommen, gehören **alle** Vorsätze in Zehnerpotenzen umgerechnet (oder alle Größen in SI-Einheiten). Bleibt ein Milli, Zenti oder Kilo stehen, liegt das Ergebnis um eine oder mehrere Zehnerpotenzen daneben, obwohl die Formel stimmt.`,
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
    id: 'phys-grav-mal-geteilt',
    course: KRAEFTE,
    name: T`Bei $F_\mathrm{G} = m\,g$ mal und geteilt verwechselt`,
    wrongFormula: T`F_\mathrm{G} = \frac{m}{g}`,
    why: {
      detailed: T`In $F_\mathrm{G} = m\,g$ steht die Gewichtskraft allein, Masse und Fallbeschleunigung sind Faktoren. Gesucht ist die Kraft? Dann malnehmen. Gesucht ist die Masse? Dann die Kraft durch $g$ teilen. Die Einheit zeigt den Fehler: $\frac{\mathrm{kg}}{\mathrm{m/s^2}}$ ist keine Kraft, $\mathrm{N} \cdot \mathrm{m/s^2}$ keine Masse.`,
      short: T`$F_\mathrm{G} = m\,g$: Kraft gesucht, malnehmen; Masse gesucht, teilen.`,
    },
  },
  {
    id: 'phys-grav-kehrwert',
    course: KRAEFTE,
    name: T`$F_\mathrm{G} = m\,g$ falsch herum umgestellt`,
    wrongFormula: T`m = \frac{g}{F_\mathrm{G}}`,
    why: {
      detailed: T`Aus $F_\mathrm{G} = m\,g$ folgt durch Teilen durch $g$: Die Gewichtskraft steht im Zähler. Andersherum wird ein schwerer Körper leichter gerechnet als ein leichter, und die Einheit kommt verkehrt heraus.`,
      short: 'Die Gewichtskraft gehört in den Zähler.',
    },
  },
  {
    id: 'phys-grav-masse-gewicht',
    course: KRAEFTE,
    name: 'Masse und Gewichtskraft gleichgesetzt',
    wrongFormula: T`m = 20\,\mathrm{kg} \Rightarrow F_\mathrm{G} = 20\,\mathrm{N}`,
    why: {
      detailed: T`Masse (in $\mathrm{kg}$) und Gewichtskraft (in $\mathrm{N}$) sind verschiedene Größen. Die Masse sagt, wie viel Stoff ein Körper hat und wie träge er ist; die Gewichtskraft, wie stark ein Himmelskörper an ihm zieht. Verbunden sind sie über $F_\mathrm{G} = m\,g$: Auf der Erde gehören zu $1\,\mathrm{kg}$ etwa $9{,}81\,\mathrm{N}$.`,
      short: T`Masse in kg, Gewichtskraft in N: $F_\mathrm{G} = m\,g$.`,
    },
  },
  {
    id: 'phys-grav-falsches-g',
    course: KRAEFTE,
    name: T`Mit dem $g$ des falschen Himmelskörpers gerechnet`,
    wrongFormula: T`F_\mathrm{G,Mond} = m\,g_\mathrm{Erde}`,
    why: {
      detailed: T`$g$ hängt vom Himmelskörper ab, auf dem der Körper gerade ist. Wurde die Gewichtskraft auf dem Mond gemessen, gehört $g_\mathrm{Mond}$ in die Rechnung; ist die Gewichtskraft auf dem Mars gesucht, $g_\mathrm{Mars}$. Schreibe an jedes $g$ und jedes $F_\mathrm{G}$ den Ort.`,
      short: 'Jedes g gehört zu seinem Himmelskörper.',
    },
  },
  {
    id: 'phys-grav-masse-aendert',
    course: KRAEFTE,
    name: 'Masse mit dem Ort umgerechnet',
    wrongFormula: T`m_\mathrm{Mond} = m_\mathrm{Erde} \cdot \frac{g_\mathrm{Mond}}{g_\mathrm{Erde}}`,
    why: {
      detailed: 'Die Masse ist eine Eigenschaft des Körpers: wie viel Stoff er hat und wie träge er ist. Sie ist auf der Erde, auf dem Mond und im Weltall dieselbe. Mit dem Ort ändert sich nur die Gewichtskraft, weil ein anderer Himmelskörper anders stark zieht.',
      short: 'Die Masse ist überall dieselbe.',
    },
  },
  {
    id: 'phys-grav-gewicht-gleich',
    course: KRAEFTE,
    name: 'Gewichtskraft unverändert übernommen',
    wrongFormula: T`F_\mathrm{G,Mond} = F_\mathrm{G,Erde}`,
    why: {
      detailed: T`Die Gewichtskraft hängt davon ab, wie stark der Himmelskörper an dieser Stelle zieht: $F_\mathrm{G} = m\,g$ mit dem $g$ des Orts, und $g$ fällt mit dem Abstand vom Mittelpunkt. Gleich bleibt nur die Masse; die Kraft muss neu ausgerechnet werden.`,
      short: 'Die Gewichtskraft hängt vom Ort ab.',
    },
  },
  {
    id: 'phys-grav-verhaeltnis-kehrwert',
    course: KRAEFTE,
    name: 'Verhältnis falsch herum angewendet',
    wrongFormula: T`F_\mathrm{G,Mond} = F_\mathrm{G,Erde} \cdot \frac{g_\mathrm{Erde}}{g_\mathrm{Mond}}`,
    why: {
      detailed: 'Prüfe die Richtung mit dem gesunden Menschenverstand: Wo der Himmelskörper schwächer zieht oder der Abstand größer ist, wird die Gewichtskraft kleiner, und dieselbe Kraft trägt mehr Masse. Überlege vor dem Rechnen, ob das Ergebnis größer oder kleiner werden muss, und wähle den Faktor so, dass es passt.',
      short: 'Richtung prüfen: kleiner oder größer als vorher?',
    },
  },
  {
    id: 'phys-grav-nicht-quadriert',
    course: KRAEFTE,
    name: T`Abstand im Gravitationsgesetz nicht quadriert`,
    wrongFormula: T`F = G\,\frac{m_1\,m_2}{r}`,
    why: {
      detailed: T`Die Gravitationskraft, und damit auch $g$, fällt mit dem **Quadrat** des Abstands vom Mittelpunkt: $F = G\,\frac{m_1\,m_2}{r^2}$. Das gilt auch für jedes Verhältnis zweier Abstände. Mit $r$ statt $r^2$ stimmt auch die Einheit nicht mehr.`,
      short: T`Im Nenner steht $r^2$.`,
    },
  },
  {
    id: 'phys-grav-summe',
    course: KRAEFTE,
    name: 'Massen addiert statt malgenommen',
    wrongFormula: T`F = G\,\frac{m_1 + m_2}{r^2}`,
    why: {
      detailed: T`Im Gravitationsgesetz steht das **Produkt** der Massen, $m_1\,m_2$: Verdoppelt man eine der Massen, verdoppelt sich die Kraft. Eine Summe hätte auch die falsche Einheit, $\mathrm{N/kg}$ statt $\mathrm{N}$.`,
      short: 'Die Massen werden malgenommen.',
    },
  },
  {
    id: 'phys-grav-g-statt-G',
    course: KRAEFTE,
    name: T`Fallbeschleunigung $g$ statt Gravitationskonstante $G$`,
    wrongFormula: T`F = 9{,}81 \cdot \frac{m_1\,m_2}{r^2}`,
    why: {
      detailed: T`Im Gravitationsgesetz steht die Gravitationskonstante $G = 6{,}67 \cdot 10^{-11}\,\mathrm{m^3/(kg{\cdot}s^2)}$, eine winzige Zahl, die überall gilt. Die Fallbeschleunigung ist keine allgemeine Konstante: $9{,}81\,\mathrm{m/s^2}$ gilt nur an der Erdoberfläche, und jedes $g$ folgt erst aus dem Gesetz, $g = G\,\frac{M}{R^2}$.`,
      short: T`$G$ ist nicht $g$.`,
    },
  },
  {
    id: 'phys-grav-m-nicht-gekuerzt',
    course: KRAEFTE,
    name: T`Masse des Körpers in $g$ stehen gelassen`,
    wrongFormula: T`g = G\,\frac{m\,M}{R^2}`,
    why: {
      detailed: T`Setzt man $m\,g = G\,\frac{m\,M}{R^2}$, steht die Masse $m$ des Körpers auf beiden Seiten als Faktor und kürzt sich heraus. In $g$ gehört sie also gar nicht hinein, weder als Faktor noch zu $M$ addiert. Darum hängt $g$ nur vom Himmelskörper ab, und auf ihm fallen alle Körper gleich schnell.`,
      short: T`$m$ kürzt sich: $g = G\,\frac{M}{R^2}$.`,
    },
  },
  {
    id: 'phys-grav-durchmesser',
    course: KRAEFTE,
    name: 'Durchmesser statt Radius genommen',
    wrongFormula: T`R = D`,
    why: {
      detailed: 'Abstände im Gravitationsgesetz zählen vom Mittelpunkt aus. Bis zur Oberfläche einer Kugel ist das der Radius, also der halbe Durchmesser. Mit dem ganzen Durchmesser liegt der Abstand zu weit draußen, und die Kraft kommt viel zu klein heraus.',
      short: 'Radius = halber Durchmesser.',
    },
  },
  {
    id: 'phys-grav-oberflaeche',
    course: KRAEFTE,
    name: 'Abstand der Oberflächen statt der Mittelpunkte',
    wrongFormula: T`r = d`,
    why: {
      detailed: 'Für Kugeln gilt das Gravitationsgesetz so, als säße die ganze Masse im Mittelpunkt. $r$ ist darum der Abstand der Mittelpunkte: die Lücke zwischen den Oberflächen und dazu beide Radien.',
      short: '$r$ reicht von Mittelpunkt zu Mittelpunkt.',
    },
  },
  {
    id: 'phys-grav-hoehe-statt-abstand',
    course: KRAEFTE,
    name: 'Höhe über dem Boden statt Abstand vom Mittelpunkt',
    wrongFormula: T`r = h`,
    why: {
      detailed: 'Im Gravitationsgesetz zählt der Abstand vom Mittelpunkt des Himmelskörpers, nicht die Höhe über seiner Oberfläche. Ein Satellit in der Höhe $h$ ist $r = R + h$ vom Mittelpunkt entfernt. Mit $r = h$ wäre die Kraft am Boden unendlich groß.',
      short: '$r = R + h$, nicht $h$.',
    },
  },
  {
    id: 'phys-grav-hoehe-vergessen',
    course: KRAEFTE,
    name: 'Höhe über dem Boden vergessen',
    wrongFormula: T`r = R`,
    why: {
      detailed: 'Der Radius $R$ ist der Abstand vom Mittelpunkt bis zur Oberfläche. Ein Körper in der Höhe $h$ ist um diese Höhe weiter weg, also $r = R + h$. Mit $r = R$ rechnet man die Kraft am Boden.',
      short: 'Die Höhe kommt zum Radius dazu.',
    },
  },
  {
    id: 'phys-grav-schwerer-staerker',
    course: KRAEFTE,
    name: 'Kraft und Gegenkraft nach den Massen verschieden groß',
    wrongFormula: T`F_{\text{Erde} \to \text{Mond}} > F_{\text{Mond} \to \text{Erde}}`,
    why: {
      detailed: T`Im Gravitationsgesetz $F = G\,\frac{m_1\,m_2}{r^2}$ stehen beide Massen gleichberechtigt: Es gibt nur **eine** Kraft für beide Körper. Nach dem 3. Axiom ziehen sie sich gleich stark an. Verschieden ist nur die Wirkung: Der leichtere Körper wird stärker beschleunigt, $a = \frac{F}{m}$.`,
      short: 'Beide ziehen gleich stark.',
    },
  },
  {
    id: 'phys-grav-wurzel-vergessen',
    course: KRAEFTE,
    name: 'Wurzel beim Abstand vergessen',
    wrongFormula: T`\frac{F}{4} \Rightarrow 4\,r`,
    why: {
      detailed: T`Die Kraft hängt von $\frac{1}{r^2}$ ab. Soll sie auf ein $k$-tel fallen, muss $r^2$ $k$-mal so groß werden, der Abstand selbst also nur $\sqrt{k}$-mal.`,
      short: T`Faktor beim Abstand: die Wurzel des Faktors der Kraft.`,
    },
  },
  {
    id: 'phys-grav-abstand-statt-hoehe',
    course: KRAEFTE,
    name: 'Abstand vom Mittelpunkt als Höhe angegeben',
    wrongFormula: T`h = r`,
    why: {
      detailed: T`Die Rechnung liefert den Abstand $r$ vom Mittelpunkt. Gefragt ist die Höhe über der Oberfläche: Davon geht der Radius noch ab, $h = r - R$.`,
      short: '$h = r - R$.',
    },
  },
  // ---------------------------------------------------------------- Kräfte addieren und zerlegen (Schritt 3b-1)
  {
    id: 'phys-zl-betraege-addiert',
    course: KRAEFTE,
    name: 'Beträge der Kräfte einfach addiert oder abgezogen',
    wrongFormula: T`F_\mathrm{res} = F_1 + F_2`,
    why: {
      detailed: T`Kräfte sind Vektoren: Ihre Beträge darf man nur addieren, wenn sie in dieselbe Richtung zeigen, und nur abziehen, wenn sie genau entgegengesetzt zeigen. Schließen sie einen anderen Winkel ein, ist die resultierende Kraft die Diagonale des Kräfteparallelogramms; ihr Betrag liegt zwischen $|F_1 - F_2|$ und $F_1 + F_2$.`,
      short: 'Kräfte addiert man als Pfeile, nicht als Zahlen.',
    },
  },
  {
    id: 'phys-zl-wurzel-vergessen',
    course: KRAEFTE,
    name: 'Wurzel im Pythagoras vergessen',
    wrongFormula: T`F_\mathrm{res} = F_1^2 + F_2^2`,
    why: {
      detailed: T`Der Pythagoras liefert das Quadrat der Diagonale: $F_\mathrm{res}^2 = F_1^2 + F_2^2$. Erst die Wurzel daraus ist die Kraft; ohne sie stimmt auch die Einheit nicht ($\mathrm{N^2}$ statt $\mathrm{N}$).`,
      short: 'Am Ende die Wurzel ziehen.',
    },
  },
  {
    id: 'phys-zl-pythagoras-vorzeichen',
    course: KRAEFTE,
    name: 'Plus und Minus im Pythagoras vertauscht',
    wrongFormula: T`F_2 = \sqrt{F_\mathrm{res}^2 + F_1^2}`,
    why: {
      detailed: T`Im rechtwinkligen Dreieck ist die Diagonale, hier die resultierende Kraft, die längste Seite. Prüfe deine Formel daran: Die Diagonale muss länger herauskommen als jede der beiden Kräfte, eine der beiden Kräfte kürzer als die Diagonale.`,
      short: 'Die Diagonale ist die längste Seite.',
    },
  },
  {
    id: 'phys-zl-pythagoras-schraeg',
    course: KRAEFTE,
    name: 'Pythagoras, obwohl die Kräfte nicht senkrecht aufeinander stehen',
    wrongFormula: T`F_\mathrm{res} = \sqrt{F_1^2 + F_2^2}`,
    why: {
      detailed: T`Der Pythagoras gilt nur, wenn die Kräfte einen rechten Winkel bilden. Bei einem anderen Winkel $\varphi$ zählt er mit: Bei spitzem Winkel ziehen die Kräfte mehr in dieselbe Richtung, die resultierende Kraft wird größer; bei stumpfem kleiner.`,
      short: 'Der Pythagoras gilt nur im rechten Winkel.',
    },
  },
  {
    id: 'phys-zl-kosinussatz-minus',
    course: KRAEFTE,
    name: 'Minus im Kosinussatz mit dem Winkel zwischen den Kräften',
    wrongFormula: T`F_\mathrm{res} = \sqrt{F_1^2 + F_2^2 - 2\,F_1\,F_2\cos\varphi}`,
    why: {
      detailed: T`Der Kosinussatz mit Minus gilt im Dreieck mit dessen Innenwinkel. Im Krafteck liegt der resultierenden Kraft aber der Winkel $180^\circ - \varphi$ gegenüber, nicht der Winkel $\varphi$ zwischen den Kräften. Mit Minus und $\varphi$ rechnet man die Länge der anderen Diagonale aus. Probe: Zeigen beide Kräfte in dieselbe Richtung ($\varphi = 0^\circ$), muss $F_1 + F_2$ herauskommen.`,
      short: T`Probe mit $\varphi = 0^\circ$: Es muss $F_1 + F_2$ herauskommen.`,
    },
  },
  {
    id: 'phys-zl-sin-cos',
    course: KRAEFTE,
    name: 'Sinus und Kosinus vertauscht (Winkel gegen die falsche Achse)',
    wrongFormula: T`F_x = F\sin\alpha`,
    why: {
      detailed: T`Zur Komponente längs der Richtung, gegen die der Winkel gemessen ist, gehört der Kosinus (Ankathete), zur Komponente quer dazu der Sinus (Gegenkathete). Ist der Winkel gegen die Senkrechte statt gegen die Waagerechte gegeben, tauschen die beiden ihre Rollen. Am sichersten: das Dreieck aus der Kraft und ihren Komponenten skizzieren und den Winkel eintragen.`,
      short: 'Ankathete: Kosinus, Gegenkathete: Sinus.',
    },
  },
  {
    id: 'phys-zl-tangens',
    course: KRAEFTE,
    name: 'Tangens statt Sinus oder Kosinus',
    wrongFormula: T`F_x = F\tan\alpha`,
    why: {
      detailed: T`Der Tangens ist das Verhältnis der beiden Komponenten zueinander, $\tan\alpha = \frac{F_y}{F_x}$. Eine Komponente aus der Kraft selbst bekommt man mit Sinus oder Kosinus, denn die Kraft ist die Hypotenuse des Dreiecks.`,
      short: 'Die Kraft ist die Hypotenuse: Sinus oder Kosinus.',
    },
  },
  {
    id: 'phys-zl-mal-geteilt',
    course: KRAEFTE,
    name: 'Durch die Winkelfunktion geteilt statt malgenommen (oder umgekehrt)',
    wrongFormula: T`F_x = \frac{F}{\cos\alpha}`,
    why: {
      detailed: T`Eine Komponente ist kürzer als die Kraft selbst, die Hypotenuse. Umgekehrt ist eine schräge Seilkraft größer als ihr senkrechter Anteil, der die Last trägt. Sinus und Kosinus sind höchstens 1: Prüfe, ob deine Formel die längste Seite des Dreiecks auch am längsten macht.`,
      short: 'Welche Größe ist die Hypotenuse?',
    },
  },
  {
    id: 'phys-zl-bogenmass',
    course: KRAEFTE,
    name: 'Taschenrechner im Bogenmaß',
    wrongFormula: T`\cos 30 \approx 0{,}154`,
    why: {
      detailed: T`Die Winkel sind in Grad gegeben. Steht der Taschenrechner auf Bogenmaß (RAD), nimmt er $30$ als $30\,\mathrm{rad}$, fast fünf ganze Umdrehungen, und liefert einen ganz anderen Wert. Stelle ihn auf Grad (DEG).`,
      short: 'Taschenrechner auf Grad (DEG) stellen.',
    },
  },
  {
    id: 'phys-zl-vorzeichen',
    course: KRAEFTE,
    name: 'Vorzeichen einer Komponente nicht beachtet',
    wrongFormula: T`F_x = |F_1\cos\alpha| + |F_2\cos\beta|`,
    why: {
      detailed: T`Komponenten haben ein Vorzeichen: Eine Kraft nach links (bzw. nach unten) hat eine negative $x$- (bzw. $y$-)Komponente. Misst man alle Winkel gegen die $x$-Achse gegen den Uhrzeigersinn, liefern Kosinus und Sinus das Vorzeichen von selbst. Ziehen zwei Seile nach links und nach rechts, haben ihre waagerechten Anteile verschiedene Vorzeichen.`,
      short: 'Nach links und nach unten: negativ.',
    },
  },
  {
    id: 'phys-zl-komponenten-addiert',
    course: KRAEFTE,
    name: 'Komponenten addiert statt mit Pythagoras',
    wrongFormula: T`F_\mathrm{res} = |F_x| + |F_y|`,
    why: {
      detailed: T`Die beiden Komponenten stehen senkrecht aufeinander. Der Betrag der Kraft ist die Diagonale des Rechtecks aus ihnen, $F = \sqrt{F_x^2 + F_y^2}$, nicht ihre Summe.`,
      short: T`$F = \sqrt{F_x^2 + F_y^2}$.`,
    },
  },
  {
    id: 'phys-zl-quadrant',
    course: KRAEFTE,
    name: 'Quadrant der Richtung übersehen',
    wrongFormula: T`\gamma = \arctan\frac{F_y}{F_x}`,
    why: {
      detailed: T`$\arctan$ liefert nur Winkel zwischen $-90^\circ$ und $90^\circ$, also Richtungen nach rechts; und der Hilfswinkel aus den Beträgen ist nur im ersten Quadranten schon die Richtung. Zeigt die Kraft nach links ($F_x < 0$), gehört $180^\circ$ dazu; zeigt sie nach rechts unten, $360^\circ$. Erst den Hilfswinkel, dann an den Vorzeichen von $F_x$ und $F_y$ den Quadranten ablesen.`,
      short: 'Quadrant an den Vorzeichen ablesen.',
    },
  },
  {
    id: 'phys-zl-arctan-kehrwert',
    course: KRAEFTE,
    name: 'Seiten im Tangens vertauscht (Winkel gegen die falsche Achse)',
    wrongFormula: T`\gamma = \arctan\frac{F_x}{F_y}`,
    why: {
      detailed: T`Im Tangens steht die Gegenkathete über der Ankathete. Gegen die $x$-Achse ist das $\frac{F_y}{F_x}$; beim durchhängenden Seil der Durchhang über der halben Spannweite. Mit dem Kehrwert bekommt man den Winkel gegen die andere Achse, die Senkrechte.`,
      short: 'Gegenkathete über Ankathete.',
    },
  },
  {
    id: 'phys-zl-gleichgewicht-richtung',
    course: KRAEFTE,
    name: 'Haltende Kraft in Richtung der resultierenden statt ihr entgegen',
    wrongFormula: T`\vec F_3 = \vec F_1 + \vec F_2`,
    why: {
      detailed: T`Im Gleichgewicht ist die Summe aller Kräfte $\vec 0$: $\vec F_1 + \vec F_2 + \vec F_3 = \vec 0$, also $\vec F_3 = -(\vec F_1 + \vec F_2)$. Die haltende Kraft ist so groß wie die resultierende der anderen, zeigt ihr aber entgegen: Ihre Komponenten haben das umgekehrte Vorzeichen, ihre Richtung unterscheidet sich um $180^\circ$.`,
      short: 'Entgegen der resultierenden Kraft.',
    },
  },
  {
    id: 'phys-zl-zwei-vergessen',
    course: KRAEFTE,
    name: 'Last nur einem Seil zugerechnet',
    wrongFormula: T`F_\mathrm{S} = \frac{F_\mathrm{G}}{\sin\alpha}`,
    why: {
      detailed: T`Die Last hängt an zwei Seilen bzw. Seilhälften, und beide tragen mit ihrem senkrechten Anteil zusammen die Gewichtskraft. Ohne den Faktor $2$ trüge ein Seil die ganze Last allein.`,
      short: 'Zwei Seile tragen gemeinsam.',
    },
  },
  {
    id: 'phys-zl-winkel-vergessen',
    course: KRAEFTE,
    name: 'Neigung der Seile vergessen',
    wrongFormula: T`F_\mathrm{S} = \frac{F_\mathrm{G}}{2}`,
    why: {
      detailed: T`Die halbe Gewichtskraft je Seil stimmt nur, wenn beide Seile senkrecht hängen. Ein schräges Seil trägt senkrecht nur einen Teil seiner Kraft; damit beide zusammen die Last halten, muss jede Seilkraft größer sein, umso mehr, je flacher das Seil ist.`,
      short: 'Schräge Seile tragen senkrecht nur einen Teil.',
    },
  },
  {
    id: 'phys-zl-halbe-spannweite',
    course: KRAEFTE,
    name: 'Ganze statt halbe Spannweite bzw. Seillänge',
    wrongFormula: T`\tan\alpha = \frac{h}{d}`,
    why: {
      detailed: T`Das rechtwinklige Dreieck gehört zu **einer** Seilhälfte: Es reicht von der Mitte bis zu einer Befestigung, waagerecht also über die halbe Spannweite $\frac{d}{2}$; die Seilhälfte ist $\frac{L}{2}$ lang.`,
      short: 'Das Dreieck gehört zu einer Seilhälfte.',
    },
  },
  {
    id: 'phys-zl-gegebene-kraft-vergessen',
    course: KRAEFTE,
    name: 'Gegebene Kraft im Ansatz vergessen',
    wrongFormula: T`F_1\sin\alpha + F_2\sin\beta = 0`,
    why: {
      detailed: T`Im Ansatz stehen alle Kräfte, die am Knoten bzw. am Körper wirken, auch die gegebene: die Gewichtskraft der Last in der senkrechten Gleichung, die gewünschte Zugkraft in der Gleichung längs der Fahrt. Ohne sie hätten die Gleichungen nur die Lösung, dass alle Seilkräfte $0$ sind.`,
      short: 'Auch die gegebene Kraft gehört in den Ansatz.',
    },
  },
  {
    id: 'phys-zl-seile-vertauscht',
    course: KRAEFTE,
    name: 'Winkel der beiden Seile vertauscht',
    wrongFormula: T`F_1 = \frac{F_\mathrm{G}\cos\alpha}{\sin(\alpha + \beta)}`,
    why: {
      detailed: T`Die beiden Winkel stehen an der falschen Stelle. Prüfe mit einem Grenzfall: Zeigt Seil 2 genau in die Richtung, in der die Last gehalten oder gezogen werden soll, muss Seil 1 gar nichts tragen. Und das steilere Seil, bzw. das Seil näher an der Zugrichtung, trägt mehr.`,
      short: 'Probe mit einem Grenzfall.',
    },
  },
  {
    id: 'phys-zl-gleich-angenommen',
    course: KRAEFTE,
    name: 'Beide Seilkräfte gleich groß angenommen',
    wrongFormula: T`F_1 = F_2 = \frac{F_\mathrm{G}}{\sin\alpha + \sin\beta}`,
    why: {
      detailed: T`Gleich groß sind die Seilkräfte nur bei gleichen Winkeln. Sonst sagt die eine Gleichung, dass die Anteile quer zur Last bzw. zur Fahrt gleich groß sind, nicht die Kräfte selbst. Die Kräfte bekommt man erst aus beiden Gleichungen zusammen.`,
      short: 'Gleich groß nur bei gleichen Winkeln.',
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
]

export function physErrorRule(id: string): PhysErrorRule {
  const rule = BY_ID.get(id)
  if (!rule) throw new Error(`Unbekannter Rechenfehler ${id}`)
  return rule
}
