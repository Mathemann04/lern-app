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
]

const BY_ID = new Map(PHYS_ERROR_RULES.map((r) => [r.id, r]))

export function physErrorRule(id: string): PhysErrorRule {
  const rule = BY_ID.get(id)
  if (!rule) throw new Error(`Unbekannter Rechenfehler ${id}`)
  return rule
}
