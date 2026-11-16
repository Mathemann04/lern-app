import type { MatchQuestion, MultiChoice, OrderQuestion, Question, QuestionBank, QuestionLevel, SingleChoice } from '../../quiz/types.ts'

// Wissensfragen der Tätigkeit „Einheiten und Messwerte“ (M10 Schritt 1a), Bausteine „Einheiten umrechnen“, „Vorsätze
// und Zehnerpotenzen“, „Einheiten prüfen“ (mit den SI-Basiseinheiten) und „Temperatur“. In eigenen Worten nach
// docs/PHYSIK.md („Grundlagen“). Nummern: Stufe · 100 + laufende Nummer; Umrechnen ab 1, Vorsätze ab 21, Prüfen ab 41,
// Temperatur ab 61. Nie neu vergeben, gelöschte kommen in retired.

const T = String.raw

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })

const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })

// ---------------------------------------------------------------- Einheiten umrechnen

const FAKTOR_WERT = single({
  id: 'ph-e-faktor-wert',
  no: 101,
  level: 1,
  fact: 'factor-is-one',
  part: 'umrechnen',
  title: 'Umrechnungsfaktor',
  prompt: T`Welchen Wert hat der Faktor $\frac{1000\,\mathrm{m}}{1\,\mathrm{km}}$?`,
  correct: { id: 'r', text: 'Genau 1, weil oben und unten dieselbe Länge steht.' },
  wrong: [
    { id: 'f1', text: 'Genau 1000, weil oben die Zahl 1000 steht.', misconception: 'phys-mis-faktor-zahl' },
    { id: 'f2', text: 'Genau 0,001, weil ein Kilometer länger ist als ein Meter.', misconception: 'phys-mis-faktor-zahl' },
    { id: 'f3', text: 'Er hat keinen Wert, er ändert nur die Einheit.', misconception: 'phys-mis-faktor-zahl' },
    { id: 'f4', text: T`Den Wert 1000, aber nur, wenn man ihn umdreht.`, misconception: 'phys-mis-faktor-egal' },
  ],
  hint: 'Wie lang sind 1000 Meter, und wie lang ist ein Kilometer?',
  explanation: {
    detailed: T`Oben und unten steht dieselbe Länge in zwei Einheiten, denn $1000\,\mathrm{m} = 1\,\mathrm{km}$. Ein Bruch aus zwei gleichen Größen hat den Wert 1. Deshalb darf man jede Größe damit malnehmen: Sie bleibt gleich, nur die Einheit wechselt.`,
    short: T`$1000\,\mathrm{m} = 1\,\mathrm{km}$: Der Bruch hat den Wert 1.`,
  },
  cards: ['phys-umrechnen'],
})

const KMH = single({
  id: 'ph-e-kmh-ms',
  no: 102,
  level: 1,
  fact: 'kmh-36',
  part: 'umrechnen',
  title: 'km/h und m/s',
  prompt: T`Wie rechnet man eine Geschwindigkeit von $\mathrm{km/h}$ in $\mathrm{m/s}$ um?`,
  correct: { id: 'r', text: 'Durch 3,6 teilen.' },
  wrong: [
    { id: 'f1', text: 'Mit 3,6 malnehmen.', misconception: 'phys-mis-kmh-mal' },
    { id: 'f2', text: 'Durch 1000 teilen, für die Kilometer.', misconception: 'phys-mis-teil-umgerechnet' },
    { id: 'f3', text: 'Mit 3600 malnehmen, für die Stunde.', misconception: 'phys-mis-teil-umgerechnet' },
    { id: 'f4', text: 'Durch 60 teilen.', misconception: 'phys-mis-teil-umgerechnet' },
    { id: 'f5', text: 'Mit 1000 malnehmen und durch 60 teilen.', misconception: 'phys-mis-teil-umgerechnet' },
  ],
  hint: 'Wie viele Meter sind ein Kilometer, wie viele Sekunden eine Stunde?',
  explanation: {
    detailed: T`$1\,\mathrm{km/h} = \frac{1000\,\mathrm{m}}{3600\,\mathrm{s}} = \frac{1}{3{,}6}\,\mathrm{m/s}$. Von $\mathrm{km/h}$ nach $\mathrm{m/s}$ teilt man also durch 3,6, zurück nimmt man mal 3,6. Probe mit dem Gefühl: $36\,\mathrm{km/h}$ (Stadtverkehr) sind $10\,\mathrm{m/s}$.`,
    short: T`$\frac{1000}{3600} = \frac{1}{3{,}6}$: durch 3,6.`,
  },
  cards: ['phys-umrechnen'],
})

const ZEITEN: MatchQuestion = {
  kind: 'match',
  id: 'ph-e-zuordnen-zeiten',
  no: 103,
  level: 1,
  fact: 'match-hours-minutes',
  part: 'umrechnen',
  title: 'Stunden und Minuten',
  prompt: 'Welche Zeitspanne in Minuten gehört zu welcher in Stunden?',
  pairs: [
    { id: 'h05', left: T`$0{,}5\,\mathrm{h}$`, right: T`$30\,\mathrm{min}$` },
    { id: 'h03', left: T`$0{,}3\,\mathrm{h}$`, right: T`$18\,\mathrm{min}$` },
    { id: 'h15', left: T`$1{,}5\,\mathrm{h}$`, right: T`$90\,\mathrm{min}$` },
    { id: 'h09', left: T`$0{,}9\,\mathrm{h}$`, right: T`$54\,\mathrm{min}$` },
    { id: 'h075', left: T`$0{,}75\,\mathrm{h}$`, right: T`$45\,\mathrm{min}$` },
  ],
  traps: [
    { pair: 'h03', right: T`$30\,\mathrm{min}$`, misconception: 'phys-mis-zeit-dezimal' },
    { pair: 'h09', right: T`$90\,\mathrm{min}$`, misconception: 'phys-mis-zeit-dezimal' },
  ],
  hint: 'Nimm die Stunden mal 60.',
  explanation: {
    detailed: T`Eine Stunde hat 60 Minuten, also nimmt man mal 60: $0{,}5\,\mathrm{h} = 30\,\mathrm{min}$, $0{,}3\,\mathrm{h} = 18\,\mathrm{min}$, $1{,}5\,\mathrm{h} = 90\,\mathrm{min}$, $0{,}9\,\mathrm{h} = 54\,\mathrm{min}$, $0{,}75\,\mathrm{h} = 45\,\mathrm{min}$.`,
    short: 'Stunden mal 60 ergibt Minuten.',
  },
  cards: ['phys-zeit-winkel'],
}

const FLAECHE = single({
  id: 'ph-e-flaeche',
  no: 201,
  level: 2,
  fact: 'm2-cm2',
  part: 'umrechnen',
  title: 'Flächen umrechnen',
  prompt: T`Wie viele Quadratzentimeter hat ein Quadratmeter?`,
  correct: { id: 'r', text: T`$10\,000$, weil Länge und Breite je 100 cm haben.` },
  wrong: [
    { id: 'f1', text: T`$100$, weil ein Meter 100 Zentimeter hat.`, misconception: 'phys-mis-flaeche-linear' },
    { id: 'f2', text: T`$1000$, weil das ein Vorsatzschritt ist.`, misconception: 'phys-mis-flaeche-linear' },
    { id: 'f3', text: T`$1\,000\,000$, weil man mit $100^3$ rechnet.`, misconception: 'phys-mis-flaeche-linear' },
    { id: 'f4', text: T`$200$, weil die Fläche zwei Seiten zu je 100 Zentimetern hat.`, misconception: 'phys-mis-flaeche-linear' },
  ],
  hint: 'Zeichne ein Quadrat mit 1 m Kante und zähle, wie viele Quadrate mit 1 cm Kante hineinpassen.',
  explanation: {
    detailed: T`Ein Quadratmeter ist ein Quadrat mit $100\,\mathrm{cm}$ Kante. Hinein passen 100 Reihen zu je 100 Quadratzentimetern, also $10\,000\,\mathrm{cm^2}$. Bei Flächen kommt der Faktor der Länge ins Quadrat.`,
    short: T`$1\,\mathrm{m^2} = (100\,\mathrm{cm})^2 = 10\,000\,\mathrm{cm^2}$.`,
  },
  cards: ['phys-potenz-einheiten'],
})

const LITER = single({
  id: 'ph-e-liter',
  no: 202,
  level: 2,
  fact: 'liter',
  part: 'umrechnen',
  title: 'Liter',
  prompt: 'Welche Aussage über einen Liter stimmt?',
  correct: { id: 'r', text: T`$1\,\mathrm{L} = 1\,\mathrm{dm^3} = 1000\,\mathrm{cm^3}$` },
  wrong: [
    { id: 'f1', text: T`$1\,\mathrm{L} = 1\,\mathrm{m^3} = 1000\,\mathrm{dm^3}$`, misconception: 'phys-mis-liter' },
    { id: 'f2', text: T`$1\,\mathrm{L} = 1\,\mathrm{cm^3} = 1000\,\mathrm{mm^3}$`, misconception: 'phys-mis-liter' },
    { id: 'f3', text: T`$1\,\mathrm{L} = 1\,\mathrm{dm^3} = 100\,\mathrm{cm^3}$`, misconception: 'phys-mis-flaeche-linear' },
    { id: 'f4', text: T`$1\,\mathrm{L} = 1\,\mathrm{dm^3} = 10\,\mathrm{cm^3}$`, misconception: 'phys-mis-flaeche-linear' },
  ],
  hint: 'Ein Liter passt in einen Würfel mit 10 cm Kante.',
  explanation: {
    detailed: T`Ein Liter ist ein Würfel mit $10\,\mathrm{cm} = 1\,\mathrm{dm}$ Kante, also $1\,\mathrm{dm^3}$. In Kubikzentimetern sind das $10 \cdot 10 \cdot 10 = 1000\,\mathrm{cm^3}$, und in einen Kubikmeter passen $1000\,\mathrm{L}$.`,
    short: T`$1\,\mathrm{L} = 1\,\mathrm{dm^3} = 1000\,\mathrm{cm^3}$.`,
  },
  cards: ['phys-potenz-einheiten'],
})

const DREHZAHL = multiAt(2)({
  id: 'ph-e-drehzahl-aussagen',
  no: 203,
  fact: 'rpm-rad',
  part: 'umrechnen',
  title: 'Drehzahl umrechnen',
  prompt: T`Wähle alle richtigen Aussagen über das Umrechnen von $\mathrm{U/min}$ in $\mathrm{rad/s}$.`,
  correct: [
    T`Eine Umdrehung sind $2\pi\,\mathrm{rad}$.`,
    'Die Minute wird mit dem Faktor 60 in Sekunden umgerechnet.',
    T`Das Ergebnis in $\mathrm{rad/s}$ ist kleiner als die Zahl in $\mathrm{U/min}$.`,
  ],
  wrong: [
    { id: 'f1', text: T`Eine Umdrehung sind $360\,\mathrm{rad}$.`, misconception: 'phys-mis-u-rad' },
    { id: 'f2', text: 'Eine Umdrehung ist dasselbe wie ein Radiant.', misconception: 'phys-mis-u-rad' },
    { id: 'f3', text: 'Die Minuten bleiben stehen, nur die Umdrehungen werden umgerechnet.', misconception: 'phys-mis-teil-umgerechnet' },
    { id: 'f4', text: 'Die Richtung der Faktoren ist egal, nur die Zahlen zählen.', misconception: 'phys-mis-faktor-egal' },
  ],
  hint: 'Wie groß ist eine Umdrehung in Radiant, und wie viele Sekunden hat eine Minute?',
  explanation: {
    detailed: T`$1\,\frac{\mathrm{U}}{\mathrm{min}} = \frac{2\pi\,\mathrm{rad}}{60\,\mathrm{s}} \approx 0{,}105\,\frac{\mathrm{rad}}{\mathrm{s}}$. Beide Teile der Einheit werden umgerechnet; weil $2\pi$ kleiner ist als 60, wird die Zahl kleiner.`,
    short: T`$1\,\mathrm{U/min} = \frac{2\pi}{60}\,\mathrm{rad/s}$.`,
  },
  cards: ['phys-zeit-winkel'],
})

const QUADRAT_ZEIT = single({
  id: 'ph-e-kmh2',
  no: 301,
  level: 3,
  fact: 'kmh2',
  part: 'umrechnen',
  title: 'Quadrierte Zeit',
  prompt: T`Wie rechnet man eine Beschleunigung von $\mathrm{km/h^2}$ in $\mathrm{m/s^2}$ um?`,
  correct: { id: 'r', text: T`Mit 1000 malnehmen und zweimal durch 3600 teilen.` },
  wrong: [
    { id: 'f1', text: T`Durch 3,6 teilen, wie bei Geschwindigkeiten.`, misconception: 'phys-mis-quadrat-zeit' },
    { id: 'f2', text: T`Mit 1000 malnehmen und durch 3600 teilen.`, misconception: 'phys-mis-quadrat-zeit' },
    { id: 'f3', text: T`Durch $3{,}6^2$ teilen, weil die Zeit im Quadrat steht.`, misconception: 'phys-mis-quadrat-zeit' },
    { id: 'f4', text: T`Mit $3600^2$ malnehmen und durch 1000 teilen.`, misconception: 'phys-mis-faktor-egal' },
  ],
  hint: 'Welche Teile der Einheit stehen im Quadrat, welche nicht?',
  explanation: {
    detailed: T`Nur die Stunde steht im Quadrat. Der Kilometer wird einmal mit $\frac{1000\,\mathrm{m}}{1\,\mathrm{km}}$ umgerechnet, die Stunde mit $\left(\frac{1\,\mathrm{h}}{3600\,\mathrm{s}}\right)^2$. Zusammen: mal 1000, durch $3600^2 = 12\,960\,000$, also durch $12\,960$.`,
    short: T`$1\,\mathrm{km/h^2} = \frac{1000}{3600^2}\,\mathrm{m/s^2}$.`,
  },
  cards: ['phys-potenz-einheiten'],
})

const ORDNEN_GESCHW: OrderQuestion = {
  kind: 'order',
  id: 'ph-e-ordnen-geschwindigkeiten',
  no: 302,
  level: 3,
  fact: 'order-speeds',
  part: 'umrechnen',
  title: 'Geschwindigkeiten vergleichen',
  prompt: 'Ordne die Geschwindigkeiten der Größe nach.',
  items: [
    { id: 'k10', text: T`$10\,\mathrm{km/h}$` },
    { id: 'm3', text: T`$3\,\mathrm{m/s}$` },
    { id: 'k12', text: T`$12\,\mathrm{km/h}$` },
    { id: 'm4', text: T`$4\,\mathrm{m/s}$` },
    { id: 'k18', text: T`$18\,\mathrm{km/h}$` },
  ],
  first: 'am langsamsten',
  last: 'am schnellsten',
  traps: [
    { kind: 'swap', before: 'm3', after: 'k10', misconception: 'phys-mis-zahl-ohne-einheit' },
    { kind: 'swap', before: 'm4', after: 'k12', misconception: 'phys-mis-zahl-ohne-einheit' },
  ],
  hint: T`Rechne alle in dieselbe Einheit um, zum Beispiel $\mathrm{m/s}$: durch 3,6.`,
  explanation: {
    detailed: T`In $\mathrm{m/s}$: $10\,\mathrm{km/h} \approx 2{,}78$, $3\,\mathrm{m/s}$, $12\,\mathrm{km/h} \approx 3{,}33$, $4\,\mathrm{m/s}$, $18\,\mathrm{km/h} = 5\,\mathrm{m/s}$. Wer nur die Zahlen vergleicht, setzt die Werte in $\mathrm{m/s}$ zu weit nach vorn.`,
    short: 'Erst in dieselbe Einheit umrechnen, dann vergleichen.',
  },
  cards: ['phys-umrechnen'],
}

// ---------------------------------------------------------------- Vorsätze und Zehnerpotenzen

const MIKRO = single({
  id: 'ph-e-mikro',
  no: 121,
  level: 1,
  fact: 'prefix-micro',
  part: 'vorsaetze',
  title: 'Vorsatz Mikro',
  prompt: 'Für welche Zehnerpotenz steht der Vorsatz µ (Mikro)?',
  correct: { id: 'r', text: T`$10^{-6}$` },
  wrong: [
    { id: 'f1', text: T`$10^{-3}$`, misconception: 'phys-mis-mikro-milli' },
    { id: 'f2', text: T`$10^{6}$`, misconception: 'phys-mis-vorzeichen' },
    { id: 'f3', text: T`$10^{-9}$`, misconception: 'phys-mis-mikro-milli' },
    { id: 'f4', text: T`$10^{-2}$`, misconception: 'phys-mis-mikro-milli' },
  ],
  hint: 'Mikro ist ein Millionstel.',
  explanation: {
    detailed: T`Mikro heißt ein Millionstel: $1\,\mathrm{\mu m} = 10^{-6}\,\mathrm{m}$. Milli ($10^{-3}$) ist tausendmal größer, Nano ($10^{-9}$) tausendmal kleiner.`,
    short: T`µ ist $10^{-6}$.`,
  },
  cards: ['phys-vorsaetze'],
})

const VORSAETZE_ZUORDNEN: MatchQuestion = {
  kind: 'match',
  id: 'ph-e-zuordnen-vorsaetze',
  no: 122,
  level: 1,
  fact: 'match-prefixes',
  part: 'vorsaetze',
  title: 'Vorsätze',
  prompt: 'Welche Zehnerpotenz gehört zu welchem Vorsatz?',
  pairs: [
    { id: 'k', left: 'k (Kilo)', right: T`$10^{3}$` },
    { id: 'M', left: 'M (Mega)', right: T`$10^{6}$` },
    { id: 'G', left: 'G (Giga)', right: T`$10^{9}$` },
    { id: 'm', left: 'm (Milli)', right: T`$10^{-3}$` },
    { id: 'u', left: 'µ (Mikro)', right: T`$10^{-6}$` },
    { id: 'n', left: 'n (Nano)', right: T`$10^{-9}$` },
    { id: 'c', left: 'c (Zenti)', right: T`$10^{-2}$` },
  ],
  traps: [
    { pair: 'm', right: T`$10^{6}$`, misconception: 'phys-mis-gross-klein' },
    { pair: 'u', right: T`$10^{-3}$`, misconception: 'phys-mis-mikro-milli' },
    { pair: 'n', right: T`$10^{-6}$`, misconception: 'phys-mis-mikro-milli' },
    { pair: 'm', right: T`$10^{3}$`, misconception: 'phys-mis-vorzeichen' },
  ],
  hint: 'Vielfache haben positive Hochzahlen, Bruchteile negative; die Schritte sind meist drei Zehnerpotenzen groß.',
  explanation: {
    detailed: T`Kilo $10^{3}$, Mega $10^{6}$, Giga $10^{9}$; Zenti $10^{-2}$, Milli $10^{-3}$, Mikro $10^{-6}$, Nano $10^{-9}$. Das große M ist Mega, das kleine m Milli.`,
    short: T`k, M, G: $10^{3}$, $10^{6}$, $10^{9}$; c, m, µ, n: negative Hochzahlen.`,
  },
  cards: ['phys-vorsaetze'],
}

const GROSS_KLEIN = single({
  id: 'ph-e-gross-klein',
  no: 123,
  level: 1,
  fact: 'prefix-case',
  part: 'vorsaetze',
  title: 'Groß oder klein',
  prompt: T`Wie verhalten sich $1\,\mathrm{MW}$ und $1\,\mathrm{mW}$ zueinander?`,
  correct: { id: 'r', text: T`$1\,\mathrm{MW}$ ist $10^{9}$-mal so groß wie $1\,\mathrm{mW}$.` },
  wrong: [
    { id: 'f1', text: 'Beide sind gleich groß, die Schreibweise ist egal.', misconception: 'phys-mis-gross-klein' },
    { id: 'f2', text: T`$1\,\mathrm{MW}$ ist $10^{3}$-mal so groß wie $1\,\mathrm{mW}$.`, misconception: 'phys-mis-potenz-teilen' },
    { id: 'f3', text: T`$1\,\mathrm{mW}$ ist $10^{9}$-mal so groß wie $1\,\mathrm{MW}$.`, misconception: 'phys-mis-gross-klein' },
    { id: 'f4', text: T`$1\,\mathrm{MW}$ ist $10^{6}$-mal so groß wie $1\,\mathrm{mW}$.`, misconception: 'phys-mis-vorsatz-weglassen' },
  ],
  hint: 'Wofür steht das große M, wofür das kleine m?',
  explanation: {
    detailed: T`Das große M ist Mega, $10^{6}$; das kleine m ist Milli, $10^{-3}$. Der Unterschied ist $\frac{10^{6}}{10^{-3}} = 10^{9}$, eine Milliarde.`,
    short: T`Mega $10^{6}$ durch Milli $10^{-3}$ ergibt $10^{9}$.`,
  },
  cards: ['phys-vorsaetze'],
})

const ORDNEN_LAENGEN: OrderQuestion = {
  kind: 'order',
  id: 'ph-e-ordnen-laengen',
  no: 221,
  level: 2,
  fact: 'order-lengths',
  part: 'vorsaetze',
  title: 'Längen vergleichen',
  prompt: 'Ordne die Längen der Größe nach.',
  items: [
    { id: 'nm', text: T`$800\,\mathrm{nm}$` },
    { id: 'pot', text: T`$4 \cdot 10^{-5}\,\mathrm{m}$` },
    { id: 'um', text: T`$300\,\mathrm{\mu m}$` },
    { id: 'mm', text: T`$0{,}5\,\mathrm{mm}$` },
    { id: 'cm', text: T`$2\,\mathrm{cm}$` },
  ],
  first: 'am kürzesten',
  last: 'am längsten',
  traps: [
    { kind: 'swap', before: 'mm', after: 'nm', misconception: 'phys-mis-zahl-ohne-einheit' },
    { kind: 'swap', before: 'cm', after: 'um', misconception: 'phys-mis-zahl-ohne-einheit' },
    { kind: 'reversed', misconception: 'phys-mis-vorzeichen' },
  ],
  hint: T`Schreibe alle in $\mathrm{\mu m}$: Nano ist ein Tausendstel davon, Milli das Tausendfache.`,
  explanation: {
    detailed: T`In Mikrometern: $800\,\mathrm{nm} = 0{,}8\,\mathrm{\mu m}$, $4 \cdot 10^{-5}\,\mathrm{m} = 40\,\mathrm{\mu m}$, $300\,\mathrm{\mu m}$, $0{,}5\,\mathrm{mm} = 500\,\mathrm{\mu m}$, $2\,\mathrm{cm} = 20\,000\,\mathrm{\mu m}$.`,
    short: 'Alle in dieselbe Einheit umrechnen, dann ordnen.',
  },
  cards: ['phys-vorsaetze'],
}

const KM_MM = single({
  id: 'ph-e-km-mm',
  no: 222,
  level: 2,
  fact: 'km-mm',
  part: 'vorsaetze',
  title: 'Von Kilo zu Milli',
  prompt: 'Wie viele Millimeter hat ein Kilometer?',
  correct: { id: 'r', text: T`$10^{6}$, eine Million` },
  wrong: [
    {
      id: 'f1',
      text: T`$10^{3}$, also tausend`,
      misconception: 'phys-mis-vorsatz-weglassen',
      why: {
        detailed: 'Von Kilometer zu Millimeter sind es zwei Vorsätze: Kilo bis zum Meter und vom Meter bis Milli. Wer nur einen davon umrechnet, liegt um den Faktor 1000 daneben. Gehe über den Meter.',
        short: 'Zwei Vorsätze, zwei Schritte über den Meter.',
      },
    },
    { id: 'f2', text: T`$10^{9}$, eine Milliarde`, misconception: 'phys-mis-mikro-milli' },
    { id: 'f3', text: T`$10^{-6}$, ein Millionstel`, misconception: 'phys-mis-vorzeichen' },
    { id: 'f4', text: T`$10^{0}$, also genau eins`, misconception: 'phys-mis-potenz-teilen' },
  ],
  hint: 'Gehe über den Meter: Wie viele Meter hat ein Kilometer, wie viele Millimeter ein Meter?',
  explanation: {
    detailed: T`$1\,\mathrm{km} = 10^{3}\,\mathrm{m}$ und $1\,\mathrm{m} = 10^{3}\,\mathrm{mm}$, zusammen $10^{3} \cdot 10^{3} = 10^{6}\,\mathrm{mm}$.`,
    short: T`$10^{3} \cdot 10^{3} = 10^{6}$.`,
  },
  cards: ['phys-vorsaetze'],
})

const RECHNEN = multiAt(3)({
  id: 'ph-e-vorsatz-rechnen',
  no: 321,
  fact: 'prefix-calc',
  part: 'vorsaetze',
  title: 'Rechnen mit Vorsätzen',
  prompt: 'Wähle alle richtigen Aussagen über das Rechnen mit Vorsätzen.',
  correct: [
    'Vor dem Einsetzen in eine Formel ersetzt man jeden Vorsatz durch seine Zehnerpotenz.',
    'Beim Teilen wird die Hochzahl des Nenners abgezogen.',
    T`$\frac{1\,\mathrm{kJ}}{1\,\mathrm{ms}}$ sind $10^{6}\,\mathrm{W}$, also ein Megawatt.`,
    'Massen kommen in Kilogramm in die Formel, Gramm rechnet man vorher um.',
  ],
  wrong: [
    { id: 'f1', text: 'Beim Teilen von Zehnerpotenzen werden die Hochzahlen addiert.', misconception: 'phys-mis-potenz-teilen' },
    { id: 'f2', text: 'Vorsätze darf man beim Einsetzen weglassen und am Ende wieder dranschreiben.', misconception: 'phys-mis-vorsatz-weglassen' },
    { id: 'f3', text: 'Die SI-Einheit der Masse ist das Gramm, deshalb setzt man Gramm ein.', misconception: 'phys-mis-kg-gramm' },
    { id: 'f4', text: T`$\frac{1\,\mathrm{kJ}}{1\,\mathrm{ms}}$ sind $1\,\mathrm{W}$, weil sich Kilo und Milli aufheben.`, misconception: 'phys-mis-potenz-teilen' },
  ],
  hint: 'Was passiert mit den Hochzahlen beim Teilen? Und welche Einheit hat die Masse im SI?',
  explanation: {
    detailed: T`Mit Zehnerpotenzen statt Vorsätzen rechnet man sicher: $\frac{10^{3}\,\mathrm{J}}{10^{-3}\,\mathrm{s}} = 10^{3 - (-3)}\,\mathrm{W} = 10^{6}\,\mathrm{W}$. Beim Teilen wird die Hochzahl des Nenners abgezogen. Die Masse kommt in Kilogramm, der SI-Einheit, in die Formel.`,
    short: 'Vorsätze durch Zehnerpotenzen ersetzen; beim Teilen Hochzahlen abziehen; Massen in kg.',
  },
  cards: ['phys-zehnerpotenzen'],
})

// ---------------------------------------------------------------- Einheiten prüfen (Schritt 1a-2, ab 41)

const BASIS_ZUORDNEN: MatchQuestion = {
  kind: 'match',
  id: 'ph-e-zuordnen-basis',
  no: 141,
  level: 1,
  fact: 'si-base-units',
  part: 'pruefen',
  title: 'SI-Basiseinheiten',
  prompt: 'Welche SI-Basiseinheit gehört zu welcher Basisgröße?',
  pairs: [
    { id: 'laenge', left: 'Länge', right: T`$\mathrm{m}$` },
    { id: 'zeit', left: 'Zeit', right: T`$\mathrm{s}$` },
    { id: 'masse', left: 'Masse', right: T`$\mathrm{kg}$` },
    { id: 'strom', left: 'elektrische Stromstärke', right: T`$\mathrm{A}$` },
    { id: 'temperatur', left: 'Temperatur', right: T`$\mathrm{K}$` },
    { id: 'stoffmenge', left: 'Stoffmenge', right: T`$\mathrm{mol}$` },
    { id: 'licht', left: 'Lichtstärke', right: T`$\mathrm{cd}$` },
  ],
  traps: [
    { pair: 'masse', right: T`$\mathrm{mol}$`, misconception: 'phys-mis-stoffmenge-masse' },
    { pair: 'stoffmenge', right: T`$\mathrm{kg}$`, misconception: 'phys-mis-stoffmenge-masse' },
  ],
  hint: 'Es gibt sieben Basisgrößen mit je einer Einheit; alle anderen Einheiten setzen sich daraus zusammen.',
  explanation: {
    detailed: T`Die sieben SI-Basiseinheiten: Länge $\mathrm{m}$ (Meter), Zeit $\mathrm{s}$ (Sekunde), Masse $\mathrm{kg}$ (Kilogramm), elektrische Stromstärke $\mathrm{A}$ (Ampere), Temperatur $\mathrm{K}$ (Kelvin), Stoffmenge $\mathrm{mol}$ (Mol), Lichtstärke $\mathrm{cd}$ (Candela).`,
    short: 'm, s, kg, A, K, mol, cd.',
  },
  cards: ['phys-si-basis'],
}

const BASISEINHEIT = single({
  id: 'ph-e-basiseinheit',
  no: 142,
  level: 1,
  fact: 'si-base-unit-pick',
  part: 'pruefen',
  title: 'Basiseinheit oder nicht?',
  prompt: 'Welche dieser Einheiten ist eine SI-Basiseinheit?',
  correct: { id: 'r', text: 'Das Kelvin, die Einheit der Temperatur.' },
  wrong: [
    {
      id: 'f1',
      text: 'Das Grad Celsius, die Einheit der Temperatur im Alltag.',
      misconception: 'phys-mis-celsius-basis',
      why: {
        detailed: 'Das Grad Celsius ist eine Alltagsskala mit dem Gefrierpunkt des Wassers als Nullpunkt. Im SI ist sie aus einer anderen Einheit abgeleitet und darum keine Basiseinheit.',
        short: 'Das Grad Celsius ist im SI abgeleitet.',
      },
    },
    { id: 'f2', text: 'Das Newton, die Einheit der Kraft.', misconception: 'phys-mis-abgeleitet-basis' },
    { id: 'f3', text: 'Das Joule, die Einheit der Energie.', misconception: 'phys-mis-abgeleitet-basis' },
    { id: 'f4', text: 'Das Gramm, die Einheit der Masse.', misconception: 'phys-mis-kg-gramm' },
  ],
  hint: 'Basiseinheiten lassen sich nicht aus anderen Einheiten zusammensetzen. Welche der Einheiten ist für sich festgelegt?',
  explanation: {
    detailed: T`Basiseinheit der Temperatur ist das Kelvin. Newton und Joule sind abgeleitet ($1\,\mathrm{N} = 1\,\mathrm{kg{\cdot}m/s^2}$, $1\,\mathrm{J} = 1\,\mathrm{N{\cdot}m}$), das Grad Celsius ist eine Alltagsskala mit anderem Nullpunkt, und bei der Masse ist das Kilogramm die Basiseinheit, nicht das Gramm.`,
    short: 'Basiseinheit der Temperatur: Kelvin.',
  },
  cards: ['phys-si-basis'],
})

const SI_AUSSAGEN = multiAt(2)({
  id: 'ph-e-si-aussagen',
  no: 241,
  fact: 'si-statements',
  part: 'pruefen',
  title: 'SI-Einheiten',
  prompt: 'Wähle alle richtigen Aussagen über SI-Einheiten.',
  correct: [
    'Das Kilogramm ist eine SI-Basiseinheit.',
    'Das Kelvin ist die SI-Basiseinheit der Temperatur.',
    T`Das Newton ist eine abgeleitete Einheit: $1\,\mathrm{N} = 1\,\mathrm{kg{\cdot}m/s^2}$.`,
    'Das Mol ist die SI-Basiseinheit der Stoffmenge.',
  ],
  wrong: [
    { id: 'f1', text: 'Das Gramm ist die SI-Basiseinheit der Masse.', misconception: 'phys-mis-kg-gramm' },
    { id: 'f2', text: 'Das Grad Celsius ist die SI-Basiseinheit der Temperatur.', misconception: 'phys-mis-celsius-basis' },
    { id: 'f3', text: 'Das Joule ist eine SI-Basiseinheit.', misconception: 'phys-mis-abgeleitet-basis' },
    { id: 'f4', text: 'Mol und Kilogramm messen dieselbe Größe.', misconception: 'phys-mis-stoffmenge-masse' },
  ],
  hint: 'Sieben Basiseinheiten: m, s, kg, A, K, mol, cd. Alle anderen sind daraus zusammengesetzt.',
  explanation: {
    detailed: T`Basiseinheiten sind $\mathrm{m}$, $\mathrm{s}$, $\mathrm{kg}$, $\mathrm{A}$, $\mathrm{K}$, $\mathrm{mol}$ und $\mathrm{cd}$. Newton und Joule sind abgeleitet. Das Mol zählt Teilchen (Stoffmenge), das Kilogramm misst die Masse: zwei verschiedene Größen.`,
    short: 'Basiseinheiten: m, s, kg, A, K, mol, cd.',
  },
  cards: ['phys-si-basis'],
})

const ZEICHEN_EINHEIT = single({
  id: 'ph-e-zeichen-einheit',
  no: 242,
  level: 2,
  fact: 'symbol-vs-unit',
  part: 'pruefen',
  title: 'Formelzeichen und Einheit',
  prompt: T`In $E = m g h$ steht ein schräges $m$. Was ist damit gemeint?`,
  correct: { id: 'r', text: T`Die Masse, also wird $\mathrm{kg}$ eingesetzt.` },
  wrong: [
    { id: 'f1', text: T`Der Meter, also wird $\mathrm{m}$ eingesetzt.`, misconception: 'phys-mis-zeichen-einheit' },
    { id: 'f2', text: T`Eine Länge in Metern, also wird $\mathrm{m}$ eingesetzt.`, misconception: 'phys-mis-zeichen-einheit' },
    {
      id: 'f3',
      text: T`Die Masse in Gramm, also wird $\mathrm{g}$ eingesetzt.`,
      misconception: 'phys-mis-kg-gramm',
      why: {
        detailed: 'Das Gramm ist nicht die SI-Basiseinheit der Masse. Newton, Joule und Watt sind mit einer anderen Masseneinheit festgelegt; mit Gramm stimmten sie um den Faktor 1000 nicht.',
        short: 'Das Gramm ist nicht die SI-Basiseinheit der Masse.',
      },
    },
    { id: 'f4', text: T`Der Vorsatz Milli, also wird $10^{-3}$ eingesetzt.`, misconception: 'phys-mis-zeichen-einheit' },
  ],
  hint: 'Formelzeichen stehen schräg, Einheiten gerade. Wofür steht das Zeichen in dieser Formel für die Lageenergie?',
  explanation: {
    detailed: T`In $E = m g h$ ist $m$ die Masse des Körpers, $g$ die Fallbeschleunigung und $h$ die Höhe. Ein schräges Zeichen ist ein Formelzeichen; seine Einheit ist die Einheit der Größe, hier $\mathrm{kg}$. Die Einheit Meter steht gerade: $\mathrm{m}$.`,
    short: T`Schräges $m$: Masse in $\mathrm{kg}$.`,
  },
  cards: ['phys-einheit-formel'],
})

const FORMEL_AUSSAGEN = multiAt(3)({
  id: 'ph-e-formel-aussagen',
  no: 341,
  fact: 'units-in-formulas',
  part: 'pruefen',
  title: 'Einheiten in Formeln',
  prompt: 'Wähle alle richtigen Aussagen über Einheiten in Formeln.',
  correct: [
    'Links und rechts vom Gleichheitszeichen steht dieselbe Einheit.',
    'Summanden haben dieselbe Einheit.',
    T`Zahlen wie $\frac{1}{2}$ oder $2\pi$ haben keine Einheit.`,
    'Unter einer Wurzel halbieren sich die Hochzahlen der Einheiten.',
  ],
  wrong: [
    { id: 'f1', text: 'Stimmen die Einheiten, ist die Formel sicher richtig.', misconception: 'phys-mis-einheit-beweis' },
    { id: 'f2', text: T`Der Faktor $\frac{1}{2}$ in $E = \frac{1}{2} m v^{2}$ hat die Einheit $\mathrm{kg}$.`, misconception: 'phys-mis-zahl-einheit' },
    { id: 'f3', text: 'Eine Länge und eine Zeit darf man addieren, wenn beide Zahlen klein sind.', misconception: 'phys-mis-summe-einheit' },
    { id: 'f4', text: 'Formelzeichen und Einheit mit demselben Buchstaben bedeuten dasselbe.', misconception: 'phys-mis-zeichen-einheit' },
  ],
  hint: 'Eine Gleichung setzt zwei Größen gleich. Was folgt daraus für die Einheiten links und rechts, und was prüfen die Einheiten nicht?',
  explanation: {
    detailed: T`Gleiche Größen haben gleiche Einheiten: links und rechts vom Gleichheitszeichen und in jedem Summanden. Zahlen haben keine Einheit, darum prüfen die Einheiten Faktoren wie $\frac{1}{2}$ nicht: Passende Einheiten zeigen nur, dass eine Formel stimmen kann.`,
    short: 'Links, rechts und jeder Summand: dieselbe Einheit; Zahlen haben keine.',
  },
  cards: ['phys-einheit-formel'],
})

const FORMEL_FALSCH = single({
  id: 'ph-e-formel-falsch',
  no: 342,
  level: 3,
  fact: 'wrong-unit-means-wrong-formula',
  part: 'pruefen',
  title: 'Falsche Einheit',
  prompt: T`Eine selbst hergeleitete Formel für eine Fallzeit ergibt die Einheit $\mathrm{s^2}$. Was folgt daraus?`,
  correct: { id: 'r', text: 'Die Formel ist falsch; vermutlich fehlt eine Wurzel.' },
  wrong: [
    {
      id: 'f1',
      text: 'Sie stimmt, denn auch eine Einheit mit Sekunden ist eine Zeit.',
      misconception: 'phys-mis-einheit-anpassen',
      why: {
        detailed: T`Eine Zeit hat genau die Einheit $\mathrm{s}$. Sekunden im Quadrat gehören zu einer anderen Größe, so wie $\mathrm{m^2}$ eine Fläche ist und keine Länge.`,
        short: T`$\mathrm{s^2}$ ist keine Zeit.`,
      },
    },
    {
      id: 'f2',
      text: 'Sie stimmt, wenn man das Ergebnis am Ende noch durch eine Sekunde teilt.',
      misconception: 'phys-mis-einheit-anpassen',
      why: {
        detailed: 'Die Einheit kommt aus der Formel; man darf sie nicht nachträglich hinbiegen. Wer am Ende durch eine Sekunde teilt, ändert auch die Zahl, ohne dass es dafür einen Grund gibt.',
        short: 'Eine Einheit darf man nicht nachträglich hinbiegen.',
      },
    },
    {
      id: 'f3',
      text: 'Sie stimmt, solange die Zahlenwerte richtig eingesetzt sind.',
      misconception: 'phys-mis-zahlen-reichen',
      why: {
        detailed: 'Zahlen allein sagen nichts: Misst man die Höhe in Zentimetern statt in Metern, ändert sich die Zahl. Nur eine Formel, deren Einheiten aufgehen, liefert dabei dieselbe Zeit.',
        short: 'Richtige Zahlen helfen nicht, wenn die Einheit nicht passt.',
      },
    },
    {
      id: 'f4',
      text: 'Das lässt sich erst mit Zahlenwerten entscheiden.',
      misconception: 'phys-mis-einheit-beweis',
      why: {
        detailed: 'Die Einheit einer Formel hängt nicht von den Zahlen ab. Ob sie zur gesuchten Größe passt, sieht man ganz ohne Zahlenwerte.',
        short: 'Die Einheit hängt nicht von den Zahlen ab.',
      },
    },
  ],
  hint: 'Welche Einheit muss eine Zeit haben? Kann eine richtige Formel eine andere Einheit liefern?',
  explanation: {
    detailed: T`Eine Zeit hat die Einheit $\mathrm{s}$. Liefert die Formel etwas anderes, kann sie nicht stimmen, ganz gleich, welche Zahlen man einsetzt. Bei $\mathrm{s^2}$ liegt der Verdacht nahe, dass eine Wurzel fehlt (wie bei $t = \sqrt{\frac{2h}{g}}$); man sucht den Fehler in der Herleitung, statt die Einheit hinzubiegen.`,
    short: T`Falsche Einheit heißt falsche Formel.`,
  },
  cards: ['phys-einheit-formel'],
})

// ---------------------------------------------------------------- Temperatur (Schritt 1a-2, ab 61)

const NULL_KELVIN = single({
  id: 'ph-e-null-kelvin',
  no: 161,
  level: 1,
  fact: 'absolute-zero',
  part: 'temperatur',
  title: 'Null Kelvin',
  prompt: T`Was bedeutet die Temperatur $0\,\mathrm{K}$?`,
  correct: { id: 'r', text: 'Den absoluten Nullpunkt: Kälter geht es nicht.' },
  wrong: [
    { id: 'f1', text: T`Den Gefrierpunkt des Wassers, so wie $0\,{}^\circ\mathrm{C}$.`, misconception: 'phys-mis-null-kelvin' },
    {
      id: 'f2',
      text: 'Eine Temperatur, unter der es noch negative Kelvin-Werte gibt.',
      misconception: 'phys-mis-kelvin-negativ',
      why: { detailed: 'Negative Kelvin-Werte gibt es nicht. Die Kelvin-Skala ist so gebaut, dass jede Temperatur eine positive Zahl hat.', short: 'Negative Kelvin-Werte gibt es nicht.' },
    },
    { id: 'f3', text: T`Dasselbe wie $0\,{}^\circ\mathrm{C}$, nur anders geschrieben.`, misconception: 'phys-mis-null-kelvin' },
    {
      id: 'f4',
      text: 'Eine sehr tiefe, aber beliebig unterschreitbare Temperatur.',
      misconception: 'phys-mis-kelvin-negativ',
      why: { detailed: 'Unterschreiten hieße, dass es negative Kelvin-Werte gäbe. Die gibt es auf der Kelvin-Skala nicht.', short: 'Negative Kelvin-Werte gibt es nicht.' },
    },
  ],
  hint: 'Wo beginnt die Kelvin-Skala, und wie weit liegt das unter dem Gefrierpunkt des Wassers?',
  explanation: {
    detailed: T`Die Kelvin-Skala beginnt am absoluten Nullpunkt, $-273{,}15\,{}^\circ\mathrm{C}$. Kälter geht es nicht, darum gibt es keine negativen Kelvin-Temperaturen. Wasser gefriert bei $273{,}15\,\mathrm{K}$.`,
    short: T`$0\,\mathrm{K} = -273{,}15\,{}^\circ\mathrm{C}$: absoluter Nullpunkt.`,
  },
  cards: ['phys-temperatur'],
})

const KELVIN_ZUORDNEN: MatchQuestion = {
  kind: 'match',
  id: 'ph-e-zuordnen-kelvin',
  no: 162,
  level: 1,
  fact: 'match-celsius-kelvin',
  part: 'temperatur',
  title: 'Celsius und Kelvin',
  prompt: 'Welche Temperatur in Kelvin gehört zu welcher in Grad Celsius?',
  pairs: [
    { id: 'c0', left: T`$0\,{}^\circ\mathrm{C}$`, right: T`$273{,}15\,\mathrm{K}$` },
    { id: 'c100', left: T`$100\,{}^\circ\mathrm{C}$`, right: T`$373{,}15\,\mathrm{K}$` },
    { id: 'cnull', left: T`$-273{,}15\,{}^\circ\mathrm{C}$`, right: T`$0\,\mathrm{K}$` },
    { id: 'c20', left: T`$20\,{}^\circ\mathrm{C}$`, right: T`$293{,}15\,\mathrm{K}$` },
    { id: 'c37', left: T`$37\,{}^\circ\mathrm{C}$`, right: T`$310{,}15\,\mathrm{K}$` },
    { id: 'cm18', left: T`$-18\,{}^\circ\mathrm{C}$`, right: T`$255{,}15\,\mathrm{K}$` },
  ],
  traps: [
    { pair: 'c0', right: T`$0\,\mathrm{K}$`, misconception: 'phys-mis-null-kelvin' },
    { pair: 'cnull', right: T`$273{,}15\,\mathrm{K}$`, misconception: 'phys-mis-null-kelvin' },
  ],
  hint: T`Zu jeder Celsius-Zahl kommen $273{,}15$ dazu.`,
  explanation: {
    detailed: T`$T/\mathrm{K} = \vartheta/{}^\circ\mathrm{C} + 273{,}15$: $0\,{}^\circ\mathrm{C} = 273{,}15\,\mathrm{K}$, $100\,{}^\circ\mathrm{C} = 373{,}15\,\mathrm{K}$, $-273{,}15\,{}^\circ\mathrm{C} = 0\,\mathrm{K}$, $20\,{}^\circ\mathrm{C} = 293{,}15\,\mathrm{K}$, $37\,{}^\circ\mathrm{C} = 310{,}15\,\mathrm{K}$, $-18\,{}^\circ\mathrm{C} = 255{,}15\,\mathrm{K}$.`,
    short: T`Kelvin = Celsius-Zahl plus $273{,}15$.`,
  },
  cards: ['phys-temperatur'],
}

const KELVIN_SCHREIBWEISE = single({
  id: 'ph-e-kelvin-schreibweise',
  no: 163,
  level: 1,
  fact: 'kelvin-notation',
  part: 'temperatur',
  title: 'Kelvin schreiben',
  prompt: 'Wie schreibt man eine Temperatur in Kelvin richtig?',
  correct: { id: 'r', text: T`Als $300\,\mathrm{K}$, mit großem K und ohne Gradzeichen.` },
  wrong: [
    { id: 'f1', text: T`Als $300\,{}^\circ\mathrm{K}$, mit Gradzeichen wie bei Celsius.`, misconception: 'phys-mis-grad-kelvin' },
    {
      id: 'f2',
      text: T`Als $300\,\mathrm{k}$, mit kleinem k wie bei Kilo.`,
      misconception: 'phys-mis-gross-klein',
      why: {
        detailed: T`Bei Einheitenzeichen zählt groß und klein: Das kleine $\mathrm{k}$ ist der Vorsatz Kilo und steht nie allein. Das Zeichen des Kelvins ist ein großes $\mathrm{K}$.`,
        short: T`Kleines $\mathrm{k}$ ist Kilo, kein Kelvin.`,
      },
    },
    { id: 'f3', text: T`Als $-300\,\mathrm{K}$, wenn es unter dem Gefrierpunkt ist.`, misconception: 'phys-mis-kelvin-negativ' },
    { id: 'f4', text: T`Als $300\,{}^\circ\mathrm{C}$, weil Kelvin und Celsius dasselbe sind.`, misconception: 'phys-mis-null-kelvin' },
  ],
  hint: 'Kelvin ist eine SI-Basiseinheit wie Meter oder Sekunde. Steht bei Meter ein Gradzeichen?',
  explanation: {
    detailed: T`Kelvin ist eine Einheit wie Meter oder Sekunde und wird ohne Gradzeichen geschrieben, mit großem $\mathrm{K}$ (das kleine k ist der Vorsatz Kilo). Das Gradzeichen gehört nur zu Celsius und Fahrenheit.`,
    short: T`Kelvin: $\mathrm{K}$ ohne Gradzeichen.`,
  },
  cards: ['phys-temperatur'],
})

const DIFFERENZ_KELVIN = single({
  id: 'ph-e-differenz-kelvin',
  no: 261,
  level: 2,
  fact: 'temperature-difference',
  part: 'temperatur',
  title: 'Temperaturänderung',
  prompt: T`Eine Temperatur steigt um $10\,{}^\circ\mathrm{C}$. Um wie viel Kelvin steigt sie?`,
  correct: { id: 'r', text: T`Um $10\,\mathrm{K}$: Kelvin- und Celsius-Schritte sind gleich groß.` },
  wrong: [
    {
      id: 'f1',
      text: T`Um $283{,}15\,\mathrm{K}$, weil man für Kelvin immer $273{,}15$ dazuzählen muss.`,
      misconception: 'phys-mis-differenz-273',
      why: {
        detailed: T`Die $273{,}15$ verschieben den Nullpunkt einer Temperatur. Hier ist aber nach einer Änderung gefragt, also nach dem Abstand zwischen zwei Temperaturen. Überlege, was mit einer Verschiebung passiert, die in beiden Temperaturen steckt.`,
        short: T`Gefragt ist eine Änderung, keine Temperatur.`,
      },
    },
    {
      id: 'f2',
      text: T`Um $18\,\mathrm{K}$, weil man von Celsius nach Kelvin mit $\frac{9}{5}$ malnimmt.`,
      misconception: 'phys-mis-kelvin-fahrenheit',
      why: { detailed: T`Der Faktor $\frac{9}{5}$ gehört zu Fahrenheit, dessen Grade kleiner sind als Celsius-Grade. Vergleiche, wie groß ein Kelvin ist.`, short: T`$\frac{9}{5}$ gehört zu Fahrenheit.` },
    },
    {
      id: 'f3',
      text: 'Das lässt sich ohne die Anfangstemperatur nicht sagen.',
      misconception: 'phys-mis-differenz-start',
      why: { detailed: 'Eine Änderung ist ein Abstand auf der Skala. Frage dich, ob die Schritte der Kelvin-Skala oben und unten verschieden groß sind.', short: 'Eine Änderung ist ein Abstand auf der Skala.' },
    },
    {
      id: 'f4',
      text: T`Um $-263{,}15\,\mathrm{K}$, weil man $273{,}15$ abzieht.`,
      misconception: 'phys-mis-differenz-273',
      why: {
        detailed: T`Die Temperatur steigt, die Änderung ist also positiv. Und die $273{,}15$ gehören zum Umrechnen einer Temperatur, nicht einer Änderung.`,
        short: 'Eine Erwärmung ist keine negative Änderung.',
      },
    },
  ],
  hint: 'Wie groß ist ein Kelvin im Vergleich zu einem Grad Celsius? Spielt der Nullpunkt bei einer Änderung eine Rolle?',
  explanation: {
    detailed: T`Kelvin und Grad Celsius haben gleich große Schritte, nur verschiedene Nullpunkte. Bei einer Änderung zählt nur die Schrittgröße: $\Delta T = \Delta\vartheta$, also $10\,\mathrm{K}$, egal bei welcher Temperatur es losgeht.`,
    short: T`Änderungen: $\Delta T$ in $\mathrm{K}$ gleich $\Delta\vartheta$ in Grad Celsius.`,
  },
  cards: ['phys-temp-differenz'],
})

const SKALEN = multiAt(2)({
  id: 'ph-e-skalen',
  no: 262,
  fact: 'temperature-scales',
  part: 'temperatur',
  title: 'Temperaturskalen',
  prompt: 'Wähle alle richtigen Aussagen über die Temperaturskalen.',
  correct: [
    'Ein Kelvin ist so groß wie ein Grad Celsius.',
    'Temperaturen in Kelvin sind nie negativ.',
    'Ein Grad Fahrenheit ist kleiner als ein Grad Celsius.',
    'Bei minus 40 Grad zeigen ein Celsius- und ein Fahrenheit-Thermometer dieselbe Zahl.',
  ],
  wrong: [
    { id: 'f1', text: 'Kelvin schreibt man mit Gradzeichen.', misconception: 'phys-mis-grad-kelvin' },
    { id: 'f2', text: T`$0\,{}^\circ\mathrm{F}$ ist der Gefrierpunkt des Wassers.`, misconception: 'phys-mis-fahrenheit-null' },
    { id: 'f3', text: T`$40\,{}^\circ\mathrm{C}$ ist doppelt so warm wie $20\,{}^\circ\mathrm{C}$.`, misconception: 'phys-mis-celsius-verhaeltnis' },
    { id: 'f4', text: 'Ein Grad Fahrenheit ist so groß wie ein Grad Celsius.', misconception: 'phys-mis-fahrenheit-grad' },
  ],
  hint: T`Vergleiche die Abstände zwischen Gefrier- und Siedepunkt des Wassers: $100$ Grad Celsius, $100$ Kelvin, $180$ Grad Fahrenheit.`,
  explanation: {
    detailed: T`Kelvin und Celsius haben gleich große Schritte; Kelvin beginnt am absoluten Nullpunkt und ist nie negativ. Zwischen Gefrier- und Siedepunkt liegen $180$ Grad Fahrenheit, also ist ein Grad Fahrenheit kleiner. Mit $\vartheta_F = \frac{9}{5}\vartheta + 32$ ergibt $\vartheta = -40$ auch $\vartheta_F = -40$. Wasser gefriert bei $32\,{}^\circ\mathrm{F}$, und Verhältnisse von Temperaturen gelten nur in Kelvin.`,
    short: 'Kelvin wie Celsius, nur ab dem absoluten Nullpunkt; Fahrenheit-Grade sind kleiner.',
  },
  cards: ['phys-temperatur', 'phys-fahrenheit'],
})

const VERHAELTNIS = single({
  id: 'ph-e-verhaeltnis',
  no: 361,
  level: 3,
  fact: 'absolute-temperature-ratio',
  part: 'temperatur',
  title: 'Absolute Temperatur',
  prompt: T`Ein Gas wird von $20\,{}^\circ\mathrm{C}$ auf $40\,{}^\circ\mathrm{C}$ erwärmt. Um welchen Faktor steigt seine absolute Temperatur?`,
  correct: { id: 'r', text: T`Um etwa $1{,}07$: $\frac{313{,}15\,\mathrm{K}}{293{,}15\,\mathrm{K}} \approx 1{,}07$.` },
  wrong: [
    { id: 'f1', text: T`Um den Faktor $2$: $\frac{40\,{}^\circ\mathrm{C}}{20\,{}^\circ\mathrm{C}} = 2$.`, misconception: 'phys-mis-celsius-verhaeltnis' },
    { id: 'f2', text: T`Um den Faktor $2$, weil sich auch die Kelvin-Zahl verdoppelt.`, misconception: 'phys-mis-celsius-verhaeltnis' },
    { id: 'f3', text: T`Um etwa $0{,}14$: $\frac{40\,{}^\circ\mathrm{C}}{293{,}15\,\mathrm{K}} \approx 0{,}14$.`, misconception: 'phys-mis-skalen-gemischt' },
    { id: 'f4', text: T`Um etwa $7{,}3$: $\frac{293{,}15\,\mathrm{K}}{40\,{}^\circ\mathrm{C}} \approx 7{,}3$.`, misconception: 'phys-mis-skalen-gemischt' },
  ],
  hint: 'Absolute Temperatur heißt: in Kelvin. Rechne beide Temperaturen um, bevor du teilst.',
  explanation: {
    detailed: T`Verhältnisse von Temperaturen gelten nur in Kelvin, weil nur dort der Nullpunkt die tiefste mögliche Temperatur ist. $20\,{}^\circ\mathrm{C} = 293{,}15\,\mathrm{K}$, $40\,{}^\circ\mathrm{C} = 313{,}15\,\mathrm{K}$, Faktor $\frac{313{,}15}{293{,}15} \approx 1{,}07$. Das braucht man zum Beispiel im Gasgesetz.`,
    short: 'Verhältnisse nur in Kelvin bilden.',
  },
  cards: ['phys-temperatur'],
})

const ORDNEN_TEMPERATUREN: OrderQuestion = {
  kind: 'order',
  id: 'ph-e-ordnen-temperaturen',
  no: 362,
  level: 3,
  fact: 'order-temperatures',
  part: 'temperatur',
  title: 'Temperaturen ordnen',
  prompt: 'Ordne die Temperaturen von kalt nach warm.',
  first: 'kalt',
  last: 'warm',
  items: [
    { id: 'k4', text: T`$4{,}2\,\mathrm{K}$` },
    { id: 'fm40', text: T`$-40\,{}^\circ\mathrm{F}$` },
    { id: 'k250', text: T`$250\,\mathrm{K}$` },
    { id: 'f14', text: T`$14\,{}^\circ\mathrm{F}$` },
    { id: 'c0', text: T`$0\,{}^\circ\mathrm{C}$` },
    { id: 'k280', text: T`$280\,\mathrm{K}$` },
    { id: 'f50', text: T`$50\,{}^\circ\mathrm{F}$` },
    { id: 'k300', text: T`$300\,\mathrm{K}$` },
    { id: 'f86', text: T`$86\,{}^\circ\mathrm{F}$` },
  ],
  traps: [
    { kind: 'swap', before: 'f14', after: 'k250', misconception: 'phys-mis-zahl-ohne-einheit' },
    { kind: 'swap', before: 'c0', after: 'f14', misconception: 'phys-mis-zahl-ohne-einheit' },
  ],
  hint: T`Rechne alle Temperaturen in dieselbe Skala um, zum Beispiel in Grad Celsius: $T - 273{,}15$ und $\frac{5}{9}(\vartheta_F - 32)$.`,
  explanation: {
    detailed: T`In Grad Celsius: $4{,}2\,\mathrm{K} = -268{,}95$, $-40\,{}^\circ\mathrm{F} = -40$, $250\,\mathrm{K} = -23{,}15$, $14\,{}^\circ\mathrm{F} = -10$, $0$, $280\,\mathrm{K} = 6{,}85$, $50\,{}^\circ\mathrm{F} = 10$, $300\,\mathrm{K} = 26{,}85$, $86\,{}^\circ\mathrm{F} = 30$. Die Zahlen allein sagen nichts, erst in derselben Skala lassen sie sich vergleichen.`,
    short: 'Erst in dieselbe Skala umrechnen, dann ordnen.',
  },
  cards: ['phys-temperatur', 'phys-fahrenheit'],
}

const QUESTIONS: readonly Question[] = [
  FAKTOR_WERT,
  KMH,
  ZEITEN,
  FLAECHE,
  LITER,
  DREHZAHL,
  QUADRAT_ZEIT,
  ORDNEN_GESCHW,
  MIKRO,
  VORSAETZE_ZUORDNEN,
  GROSS_KLEIN,
  ORDNEN_LAENGEN,
  KM_MM,
  RECHNEN,
  BASIS_ZUORDNEN,
  BASISEINHEIT,
  SI_AUSSAGEN,
  ZEICHEN_EINHEIT,
  FORMEL_AUSSAGEN,
  FORMEL_FALSCH,
  NULL_KELVIN,
  KELVIN_ZUORDNEN,
  KELVIN_SCHREIBWEISE,
  DIFFERENZ_KELVIN,
  SKALEN,
  VERHAELTNIS,
  ORDNEN_TEMPERATUREN,
]

export const EINHEITEN_BANK: QuestionBank = { course: 'phys-einheiten', questions: QUESTIONS, retired: [] }
