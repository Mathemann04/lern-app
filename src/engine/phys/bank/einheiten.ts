import type { MatchQuestion, MultiChoice, OrderQuestion, Question, QuestionBank, QuestionLevel, SingleChoice } from '../../quiz/types.ts'

// Wissensfragen der Tätigkeit „Einheiten und Messwerte“ (M10 Schritt 1a), Bausteine „Einheiten umrechnen“, „Vorsätze
// und Zehnerpotenzen“, „Einheiten prüfen“ (mit den SI-Basiseinheiten), „Temperatur“, (Schritt 1b-1) „Signifikante
// Stellen“, (Schritt 1b-2a) „Messreihen“, (Schritt 1b-2b) „Messabweichungen“ und (Schritt 1b-3) „Skalare und Vektoren“. In eigenen Worten nach docs/PHYSIK.md („Grundlagen“). Nummern: Stufe · 100 +
// laufende Nummer; Umrechnen ab 1, Vorsätze ab 21, Prüfen ab 41, Temperatur ab 61; die Bausteine zum Messen ab 1000 +
// Stufe · 100 (Hunderterstelle = Stufe): signifikante Stellen ab 1, Messreihen ab 21, Messabweichungen ab 41, Skalare
// und Vektoren ab 61. Nie neu vergeben, gelöschte kommen in retired.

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

// ---------------------------------------------------------------- Signifikante Stellen (Schritt 1b-1, ab 1001)

const NULLEN = single({
  id: 'ph-e-stellen-nullen',
  no: 1101,
  level: 1,
  fact: 'significant-zeros',
  part: 'stellen',
  title: 'Welche Nullen zählen?',
  prompt: T`Welche Nullen in $0{,}0305\,\mathrm{m}$ sind signifikant?`,
  correct: { id: 'r', text: 'Nur die Null zwischen der 3 und der 5.' },
  wrong: [
    { id: 'f1', text: 'Alle drei Nullen, denn jede Ziffer zählt.', misconception: 'phys-mis-fuehrende-null' },
    { id: 'f2', text: 'Die beiden Nullen vor der 3, die Null danach nicht.', misconception: 'phys-mis-fuehrende-null' },
    {
      id: 'f3',
      text: 'Keine, denn Nullen zählen nie.',
      misconception: 'phys-mis-null-nie',
      why: { detailed: 'Nullen sind Ziffern wie andere auch. Prüfe für jede Null einzeln, ob sie gemessen wurde oder nur zeigt, wo das Komma steht.', short: 'Prüfe jede Null einzeln.' },
    },
    { id: 'f4', text: 'Nur die Null vor dem Komma, weil sie vorn steht.', misconception: 'phys-mis-fuehrende-null' },
  ],
  hint: 'Welche Nullen zeigen nur, wo das Komma steht, und welche wurden gemessen?',
  explanation: {
    detailed: T`Die beiden Nullen vor der 3 zeigen nur, wo das Komma steht: $0{,}0305\,\mathrm{m} = 30{,}5\,\mathrm{mm}$. Sie zählen nicht. Die Null zwischen 3 und 5 ist eine gemessene Ziffer und zählt: $0{,}0\underline{305}$ hat drei signifikante Stellen.`,
    short: T`$0{,}0\underline{305}$: Nur die Null zwischen den Ziffern zählt.`,
  },
  cards: ['phys-stellen'],
})

const NULL_AM_ENDE = single({
  id: 'ph-e-stellen-endnull',
  no: 1102,
  level: 1,
  fact: 'trailing-zero-meaning',
  part: 'stellen',
  title: 'Null am Ende',
  prompt: T`Was sagt die Angabe $2{,}500\,\mathrm{kg}$ mehr als $2{,}5\,\mathrm{kg}$?`,
  correct: { id: 'r', text: 'Dass auf das Gramm genau gemessen wurde statt auf 100 Gramm.' },
  wrong: [
    {
      id: 'f1',
      text: 'Nichts, die Nullen am Ende kann man weglassen.',
      misconception: 'phys-mis-endnull-egal',
      why: { detailed: 'Nullen am Ende nach dem Komma stehen nicht zur Zierde da. Überlege, was sie über die Messung sagen.', short: 'Nullen am Ende stehen nicht zur Zierde da.' },
    },
    {
      id: 'f2',
      text: 'Dass die Masse tausendmal so groß ist wie bei der anderen Angabe.',
      misconception: 'phys-mis-komma-tausend',
      why: {
        detailed: T`Im Deutschen steht das Komma vor den Nachkommastellen; $2{,}500\,\mathrm{kg}$ und $2{,}5\,\mathrm{kg}$ sind dieselbe Masse. Nur englische Texte trennen Tausender mit einem Komma.`,
        short: 'Das Komma ist ein Dezimalkomma: Der Wert ist derselbe.',
      },
    },
    { id: 'f3', text: 'Nichts, beide Angaben sind gleich genau.', misconception: 'phys-mis-endnull-egal' },
    {
      id: 'f4',
      text: T`Dass die Masse ganz exakt $2{,}5\,\mathrm{kg}$ ist, ohne jede Abweichung.`,
      misconception: 'phys-mis-exakt',
      why: {
        detailed: 'Jeder Messwert hat eine Unsicherheit, auch einer mit vielen Nullen. Die Nullen am Ende sagen nur, auf welche Stelle genau gemessen wurde.',
        short: 'Auch ein Messwert mit vielen Nullen ist nicht exakt.',
      },
    },
  ],
  hint: 'Auf welche Stelle genau ist jede Angabe? Wie viel sind Zehntel und Tausendstel eines Kilogramms?',
  explanation: {
    detailed: T`Der Wert ist derselbe, aber jede angegebene Ziffer wurde gemessen: $2{,}5\,\mathrm{kg}$ ist auf ein Zehntel Kilogramm (100 Gramm) genau, $2{,}500\,\mathrm{kg}$ auf ein Tausendstel Kilogramm (1 Gramm). Darum zählen Nullen am Ende nach dem Komma: $2{,}500$ hat vier signifikante Stellen, $2{,}5$ nur zwei.`,
    short: 'Nullen am Ende nach dem Komma wurden gemessen und zählen.',
  },
  cards: ['phys-stellen', 'phys-genauigkeit'],
})

const STELLEN_ZUORDNEN: MatchQuestion = {
  kind: 'match',
  id: 'ph-e-zuordnen-stellen',
  no: 1103,
  level: 1,
  fact: 'match-significant-digits',
  part: 'stellen',
  title: 'Stellen zählen',
  prompt: 'Wie viele signifikante Stellen hat jede Angabe?',
  pairs: [
    { id: 'a', left: T`$0{,}52\,\mathrm{m}$`, right: '2 Stellen' },
    { id: 'b', left: T`$0{,}0520\,\mathrm{m}$`, right: '3 Stellen' },
    { id: 'c', left: T`$5{,}02\,\mathrm{m}$`, right: '3 Stellen' },
    { id: 'd', left: T`$52{,}00\,\mathrm{m}$`, right: '4 Stellen' },
    { id: 'e', left: T`$0{,}005\,\mathrm{m}$`, right: '1 Stelle' },
    { id: 'f', left: T`$5{,}2 \cdot 10^{3}\,\mathrm{m}$`, right: '2 Stellen' },
  ],
  traps: [
    { pair: 'b', right: '4 Stellen', misconception: 'phys-mis-nachkomma' },
    { pair: 'd', right: '2 Stellen', misconception: 'phys-mis-endnull-egal' },
    { pair: 'e', right: '4 Stellen', misconception: 'phys-mis-fuehrende-null' },
  ],
  hint: 'Zähle ab der ersten Ziffer, die nicht 0 ist, bis zum Ende; Nullen am Ende nach dem Komma zählen mit.',
  explanation: {
    detailed: T`$0{,}\underline{52}$: 2, $0{,}0\underline{520}$: 3, $\underline{5{,}02}$: 3, $\underline{52{,}00}$: 4, $0{,}00\underline{5}$: 1, $\underline{5{,}2} \cdot 10^{3}$: 2. Führende Nullen zählen nicht, Nullen dazwischen und am Ende nach dem Komma schon; die Zehnerpotenz zählt nicht mit.`,
    short: 'Ab der ersten Ziffer ungleich 0 bis zum Ende zählen.',
  },
  cards: ['phys-stellen'],
}

const RUNDEN_WARUM = single({
  id: 'ph-e-runden-regel',
  no: 1201,
  level: 2,
  fact: 'product-rule',
  part: 'stellen',
  title: 'Warum so wenige Stellen?',
  prompt: 'Warum bekommt ein Produkt aus Messwerten nur so viele signifikante Stellen wie die ungenaueste Angabe?',
  correct: { id: 'r', text: 'Weil Ziffern jenseits der ungenauesten Angabe geraten wären.' },
  wrong: [
    {
      id: 'f1',
      text: 'Weil der Taschenrechner bei Produkten nicht genauer rechnen kann.',
      misconception: 'phys-mis-rechner-ungenau',
      why: { detailed: 'Der Taschenrechner rechnet viel genauer als jede Messung. Frage dich, woher die Unsicherheit eines Ergebnisses kommt.', short: 'Der Taschenrechner rechnet genauer als jede Messung.' },
    },
    { id: 'f2', text: 'Weil man in der Physik immer auf zwei oder drei Stellen rundet.', misconception: 'phys-mis-fest-runden' },
    { id: 'f3', text: 'Weil die genaueste Angabe die anderen sonst verfälschen würde.', misconception: 'phys-mis-genaueste' },
    { id: 'f4', text: 'Weil es sonst mehr Nachkommastellen hätte als die Angaben.', misconception: 'phys-mis-nachkomma' },
  ],
  hint: 'Wovon hängt ab, wie gut ein Ergebnis bekannt ist: vom Rechner oder von den Messungen?',
  explanation: {
    detailed: 'Eine Angabe mit wenigen Stellen ist nur grob bekannt, und diese Unsicherheit steckt im Produkt. Ziffern darüber hinaus wären nicht gemessen, sondern geraten. Der Taschenrechner rechnet zwar mit allen Ziffern, kennt aber die Genauigkeit der Messung nicht.',
    short: 'Das Ergebnis ist nur so genau wie die ungenaueste Angabe.',
  },
  cards: ['phys-runden'],
})

const ZU_FRUEH = single({
  id: 'ph-e-zu-frueh',
  no: 1202,
  level: 2,
  fact: 'round-at-end',
  part: 'stellen',
  title: 'Wann runden?',
  prompt: 'Du rechnest in zwei Schritten: erst ein Volumen, dann daraus eine Dichte. Wann rundest du?',
  correct: { id: 'r', text: 'Erst die Dichte; das Volumen bleibt ungerundet stehen.' },
  wrong: [
    { id: 'f1', text: 'Gleich das Volumen, und zwar auf die Stellen des Endergebnisses.', misconception: 'phys-mis-zu-frueh' },
    { id: 'f2', text: 'Nach jedem Schritt.', misconception: 'phys-mis-zu-frueh' },
    { id: 'f3', text: 'Gar nicht, die Dichte bekommt alle Ziffern der Anzeige.', misconception: 'phys-mis-anzeige' },
    { id: 'f4', text: 'Nur das Volumen; die Dichte schreibst du ab, wie sie kommt.', misconception: 'phys-mis-anzeige' },
  ],
  hint: 'Was passiert mit einem Rundungsfehler, wenn du mit dem gerundeten Wert weiterrechnest?',
  explanation: {
    detailed: 'Gerundet wird erst das Endergebnis. Rundet man das Volumen schon vorher, steckt sein Rundungsfehler in der Dichte, und die letzte Stelle kann danebenliegen. Zwischenergebnisse rechnest du mit allen Ziffern weiter (im Taschenrechner stehen lassen).',
    short: 'Erst am Ende runden.',
  },
  cards: ['phys-runden'],
})

const STELLEN_AUSSAGEN = multiAt(2)({
  id: 'ph-e-stellen-aussagen',
  no: 1203,
  fact: 'significant-statements',
  part: 'stellen',
  title: 'Signifikante Stellen',
  prompt: 'Wähle alle richtigen Aussagen über signifikante Stellen.',
  correct: [
    'Nullen am Ende nach dem Komma sind signifikant.',
    'Beim Umrechnen mit einem Vorsatz, etwa von Metern in Millimeter, bleibt die Zahl der signifikanten Stellen gleich.',
    T`Genaue Zahlen wie die $2$ in $2\pi r$ begrenzen die Stellen eines Ergebnisses nicht.`,
    'Führende Nullen zeigen nur, wo das Komma steht.',
  ],
  wrong: [
    { id: 'f1', text: 'Eine Angabe mit mehr Nachkommastellen ist immer genauer.', misconception: 'phys-mis-nachkomma' },
    { id: 'f2', text: T`$1\,\mathrm{kg}$ und $1{,}000\,\mathrm{kg}$ sind als Messwerte gleich genau.`, misconception: 'phys-mis-endnull-egal' },
    { id: 'f3', text: 'Beim Umrechnen von Metern in Millimeter kommen signifikante Stellen dazu.', misconception: 'phys-mis-umrechnen-stellen' },
    { id: 'f4', text: 'Zwischenergebnisse rundet man gleich auf die Stellen des Ergebnisses.', misconception: 'phys-mis-zu-frueh' },
  ],
  hint: 'Was ändert sich beim Umrechnen: die Ziffern oder nur das Komma?',
  explanation: {
    detailed: T`Nullen am Ende nach dem Komma wurden gemessen und zählen ($1{,}000\,\mathrm{kg}$ ist auf ein Gramm genau, $1\,\mathrm{kg}$ nur auf ein Kilogramm). Führende Nullen zeigen nur das Komma, darum ändert Umrechnen mit einem Vorsatz nichts an der Zahl der signifikanten Stellen: $1{,}25\,\mathrm{m} = 1250\,\mathrm{mm}$ bleibt bei drei, auch wenn man es ohne Zehnerpotenz nicht mehr sieht. Nachkommastellen hängen von der Einheit ab. Genaue Zahlen begrenzen nichts, und gerundet wird erst am Ende.`,
    short: 'Signifikant zählt ab der ersten Ziffer ungleich 0; ein Vorsatz ändert daran nichts.',
  },
  cards: ['phys-stellen', 'phys-runden'],
})

const MEHRDEUTIG = single({
  id: 'ph-e-mehrdeutig',
  no: 1301,
  level: 3,
  fact: 'ambiguous-zeros',
  part: 'stellen',
  title: 'Mehrdeutige Nullen',
  prompt: T`Ein Ergebnis soll drei signifikante Stellen haben; der Taschenrechner zeigt $15\,382$ (in Metern). Wie schreibst du es?`,
  correct: { id: 'r', text: T`$1{,}54 \cdot 10^{4}\,\mathrm{m}$, denn so sind genau drei Stellen zu sehen.` },
  wrong: [
    {
      id: 'f1',
      text: T`$15\,400\,\mathrm{m}$, denn die Nullen am Ende zählen ohnehin nicht.`,
      misconception: 'phys-mis-mehrdeutig',
      why: {
        detailed: T`Bei $15\,400$ sieht man nicht, ob die Nullen gemessen sind (fünf Stellen) oder nur die Stellen bis zum Komma füllen (drei Stellen). So geschrieben ist die Angabe mehrdeutig.`,
        short: T`$15\,400$ ist mehrdeutig.`,
      },
    },
    { id: 'f2', text: T`$154\,\mathrm{m}$, denn drei Stellen sind verlangt.`, misconception: 'phys-mis-stellen-streichen' },
    { id: 'f3', text: T`$15{,}4\,\mathrm{m}$, denn dann stehen genau drei Ziffern da.`, misconception: 'phys-mis-stellen-streichen' },
    { id: 'f4', text: T`$15\,382\,\mathrm{m}$, denn so steht es in der Anzeige.`, misconception: 'phys-mis-anzeige' },
  ],
  hint: 'Auf drei Stellen gerundet ist das $15\\,400$. Sieht man daran, wie viele Stellen gelten?',
  explanation: {
    detailed: T`Auf drei Stellen gerundet sind es $15\,400\,\mathrm{m}$. Ohne Zehnerpotenz sieht man aber nicht, ob die beiden Nullen gemessen sind (fünf Stellen) oder nur Platzhalter (drei Stellen). Eindeutig ist $1{,}54 \cdot 10^{4}\,\mathrm{m}$ (oder $15{,}4\,\mathrm{km}$). Ziffern vor dem Komma darf man nicht einfach streichen: $154\,\mathrm{m}$ wäre eine ganz andere Länge.`,
    short: T`Mit Zehnerpotenz: $1{,}54 \cdot 10^{4}\,\mathrm{m}$.`,
  },
  cards: ['phys-runden'],
})

const GENAUE_ZAHL = single({
  id: 'ph-e-genaue-zahl',
  no: 1302,
  level: 3,
  fact: 'exact-numbers',
  part: 'stellen',
  title: 'Genaue Zahlen',
  prompt: T`In $E_{kin} = \frac{1}{2} m v^2$ setzt du $m = 1{,}25\,\mathrm{kg}$ und $v = 3{,}2\,\mathrm{m/s}$ ein. Wie viele signifikante Stellen bekommt $E_{kin}$?`,
  correct: { id: 'r', text: T`Zwei, wie $v$; der Faktor $\frac{1}{2}$ ist genau und zählt nicht.` },
  wrong: [
    { id: 'f1', text: T`Eine, wie der Faktor $\frac{1}{2}$, der ja nur eine Stelle hat.`, misconception: 'phys-mis-genaue-zahl' },
    { id: 'f2', text: T`Drei, wie $m$, die genaueste Angabe.`, misconception: 'phys-mis-genaueste' },
    { id: 'f3', text: T`Eine, weil $v$ nur eine Nachkommastelle hat.`, misconception: 'phys-mis-nachkomma' },
    { id: 'f4', text: 'So viele, wie der Taschenrechner anzeigt.', misconception: 'phys-mis-anzeige' },
  ],
  hint: 'Welche Zahlen in der Formel wurden gemessen, und welche ist die ungenaueste davon?',
  explanation: {
    detailed: T`Gemessen sind nur $m$ (drei Stellen) und $v$ (zwei Stellen). Die ungenaueste Angabe ist $v$, also bekommt $E_{kin}$ zwei signifikante Stellen. Der Faktor $\frac{1}{2}$ und die Hochzahl $2$ sind genaue Zahlen und begrenzen nichts: $E_{kin} = \frac{1}{2} \cdot 1{,}25\,\mathrm{kg} \cdot (3{,}2\,\mathrm{m/s})^2 = 6{,}4\,\mathrm{J}$.`,
    short: T`Zwei Stellen, wie $v$; $\frac{1}{2}$ zählt nicht.`,
  },
  cards: ['phys-runden'],
})

// ---------------------------------------------------------------- Messreihen (Schritt 1b-2a, ab 1021)

const MITTEL_LAGE = single({
  id: 'ph-e-mittel-lage',
  no: 1121,
  level: 1,
  fact: 'mean-between',
  part: 'messreihen',
  title: 'Wo liegt der Mittelwert?',
  prompt: 'Wo liegt der Mittelwert einer Messreihe?',
  correct: { id: 'r', text: 'Immer zwischen dem kleinsten und dem größten Messwert.' },
  wrong: [
    { id: 'f1', text: 'Immer genau auf einem der Messwerte.', misconception: 'phys-mis-mittel-messwert' },
    { id: 'f2', text: 'Genau in der Mitte zwischen dem kleinsten und dem größten Messwert.', misconception: 'phys-mis-mittel-min-max' },
    { id: 'f3', text: 'Über dem größten Messwert, weil alle Werte addiert werden.', misconception: 'phys-mis-mittel-summe' },
    { id: 'f4', text: 'Beim Messwert, der am häufigsten vorkommt.', misconception: 'phys-mis-mittel-messwert' },
  ],
  hint: 'Was passiert, wenn du die Summe durch die Zahl der Messwerte teilst?',
  explanation: {
    detailed: 'Der Mittelwert ist die Summe aller Messwerte geteilt durch ihre Anzahl. Er kann darum nie größer sein als der größte und nie kleiner als der kleinste Messwert. Meist trifft er keinen Messwert genau, und meist liegt er auch nicht genau in der Mitte zwischen dem kleinsten und dem größten Wert, denn in ihn gehen alle Messwerte ein.',
    short: 'Zwischen dem kleinsten und dem größten Messwert.',
  },
  cards: ['phys-mittelwert'],
})

const SIGMA_BEDEUTUNG = single({
  id: 'ph-e-sigma-bedeutung',
  no: 1122,
  level: 1,
  fact: 'sigma-meaning',
  part: 'messreihen',
  title: 'Was sagt die Standardabweichung?',
  prompt: T`Was gibt die Standardabweichung $\sigma$ einer Messreihe an?`,
  correct: { id: 'r', text: 'Wie weit die Messwerte typischerweise um ihren Mittelwert streuen.' },
  wrong: [
    { id: 'f1', text: 'Um wie viel der größte und der kleinste Messwert auseinanderliegen.', misconception: 'phys-mis-sigma-spannweite' },
    { id: 'f2', text: 'Wie weit der Mittelwert sicher vom wahren Wert entfernt ist.', misconception: 'phys-mis-sigma-wahrer-wert' },
    { id: 'f3', text: 'Wie groß die systematische Abweichung des Messgeräts ist.', misconception: 'phys-mis-sigma-systematisch' },
    { id: 'f4', text: 'Den Durchschnitt der Abweichungen vom Mittelwert, mit Vorzeichen.', misconception: 'phys-mis-abweichungen-mitteln' },
  ],
  hint: T`Aus welchen Zahlen wird $\sigma$ berechnet, und was misst die Formel damit?`,
  explanation: {
    detailed: T`$\sigma$ wird aus den Abweichungen der Messwerte von ihrem Mittelwert berechnet. Liegen die Werte eng beieinander, ist $\sigma$ klein; streuen sie stark, ist $\sigma$ groß. Über den wahren Wert und über eine Abweichung, die bei jeder Messung gleich ist, sagt $\sigma$ nichts.`,
    short: T`$\sigma$ misst die Streuung um den Mittelwert.`,
  },
  cards: ['phys-standardabweichung'],
})

const ZEICHEN_MESSREIHE: MatchQuestion = {
  kind: 'match',
  id: 'ph-e-zuordnen-messreihe',
  no: 1123,
  level: 1,
  fact: 'match-series-symbols',
  part: 'messreihen',
  title: 'Zeichen einer Messreihe',
  prompt: 'Was bedeutet jedes Zeichen bei der Auswertung einer Messreihe?',
  pairs: [
    { id: 'a', left: T`$\bar x$`, right: 'Mittelwert' },
    { id: 'b', left: T`$\sigma$`, right: 'Standardabweichung' },
    { id: 'c', left: T`$n$`, right: 'Zahl der Messwerte' },
    { id: 'd', left: T`$x_i - \bar x$`, right: 'Abweichung eines Messwerts' },
    { id: 'e', left: T`$x_i$`, right: 'ein einzelner Messwert' },
  ],
  traps: [
    { pair: 'b', right: 'Abweichung eines Messwerts', misconception: 'phys-mis-sigma-einzeln' },
    { pair: 'd', right: 'Standardabweichung', misconception: 'phys-mis-sigma-einzeln' },
    { pair: 'a', right: 'ein einzelner Messwert', misconception: 'phys-mis-mittel-messwert' },
  ],
  hint: T`Der Strich über dem $x$ steht für einen Durchschnitt; der Index $i$ zählt die Messungen durch.`,
  explanation: {
    detailed: T`$\bar x$ ist der Mittelwert, $x_i$ der $i$-te Messwert, $n$ die Zahl der Messwerte. $x_i - \bar x$ ist die Abweichung eines einzelnen Werts vom Mittelwert; sie ist für jeden Wert anders. $\sigma$ fasst alle Abweichungen zu einer Zahl für die ganze Messreihe zusammen.`,
    short: T`$\bar x$ Mittelwert, $\sigma$ Standardabweichung der ganzen Reihe.`,
  },
  cards: ['phys-mittelwert', 'phys-standardabweichung'],
}

const QUADRAT_WARUM = single({
  id: 'ph-e-quadrat-warum',
  no: 1221,
  level: 2,
  fact: 'why-square',
  part: 'messreihen',
  title: 'Warum quadrieren?',
  prompt: 'Warum quadriert man die Abweichungen vom Mittelwert, bevor man sie addiert?',
  correct: { id: 'r', text: 'Weil sich Abweichungen nach oben und unten sonst aufheben.' },
  wrong: [
    { id: 'f1', text: 'Weil die Standardabweichung sonst die falsche Einheit hätte.', misconception: 'phys-mis-quadrat-einheit' },
    { id: 'f2', text: 'Weil man am Ende die Wurzel zieht und dafür ein Quadrat braucht.', misconception: 'phys-mis-quadrat-wurzel' },
    { id: 'f3', text: 'Weil kleine Abweichungen dadurch stärker zählen als große.', misconception: 'phys-mis-quadrat-klein' },
    { id: 'f4', text: 'Weil Abweichungen nach unten Messfehler sind und so wegfallen.', misconception: 'phys-mis-negativ-fehler' },
  ],
  hint: 'Addiere einmal die Abweichungen ohne Quadrat. Was kommt heraus?',
  explanation: {
    detailed: T`Ohne Quadrat ergeben die Abweichungen vom Mittelwert zusammen immer $0$: Die Werte darüber und darunter gleichen sich genau aus. Quadriert zählt jede Abweichung positiv, große stärker als kleine. Die Wurzel am Ende macht die Einheit wieder zur Einheit der Messwerte.`,
    short: 'Sonst heben sich die Abweichungen auf.',
  },
  cards: ['phys-standardabweichung'],
})

const N_MINUS_1 = single({
  id: 'ph-e-n-minus-1',
  no: 1222,
  level: 2,
  fact: 'why-n-minus-1',
  part: 'messreihen',
  title: 'Warum durch n − 1?',
  prompt: T`Warum teilt man bei der Standardabweichung einer Messreihe durch $n - 1$ und nicht durch $n$?`,
  correct: { id: 'r', text: T`Weil der Mittelwert aus denselben Werten stammt; $n - 1$ gleicht das aus.` },
  wrong: [
    { id: 'f1', text: 'Weil der erste Messwert nur zum Einstellen des Geräts dient und darum nicht mitzählt.', misconception: 'phys-mis-erster-wert' },
    { id: 'f2', text: 'Weil man den größten Messwert als Ausreißer weglässt und nur die übrigen zählt.', misconception: 'phys-mis-ausreisser' },
    { id: 'f3', text: T`Weil $\sigma$ mit $n$ im Nenner zu groß würde.`, misconception: 'phys-mis-n-groesser' },
    { id: 'f4', text: T`Weil es egal ist: Mit $n$ kommt dasselbe heraus.`, misconception: 'phys-mis-n-egal' },
  ],
  hint: 'Der Mittelwert wird aus denselben Messwerten berechnet. Liegt er ihnen näher oder ferner als der wahre Wert?',
  explanation: {
    detailed: T`Der Mittelwert stammt aus denselben Messwerten und liegt ihnen darum besonders nah; die Abweichungen von ihm fallen etwas kleiner aus als die vom wahren Wert, den man nicht kennt. Mit $n - 1$ im Nenner wird $\sigma$ ein wenig größer und gleicht das aus. Alle Messwerte zählen mit; bei vielen Werten ist der Unterschied klein.`,
    short: T`$n - 1$ gleicht aus, dass der Mittelwert aus denselben Werten stammt.`,
  },
  cards: ['phys-standardabweichung'],
})

const SIGMA_AUSSAGEN = multiAt(2)({
  id: 'ph-e-sigma-aussagen',
  no: 1223,
  fact: 'sigma-statements',
  part: 'messreihen',
  title: 'Standardabweichung',
  prompt: T`Wähle alle richtigen Aussagen über die Standardabweichung $\sigma$ einer Messreihe.`,
  correct: [
    T`$\sigma$ hat dieselbe Einheit wie die Messwerte.`,
    T`Streuen die Messwerte stärker, wird $\sigma$ größer.`,
    'Die Abweichungen vom Mittelwert ergeben zusammen immer 0.',
    T`Für $\sigma$ braucht man mindestens zwei Messwerte.`,
  ],
  wrong: [
    { id: 'f1', text: T`$\sigma$ wird negativ, wenn die meisten Werte unter dem Mittelwert liegen.`, misconception: 'phys-mis-sigma-negativ' },
    { id: 'f2', text: T`Mit mehr Messungen wird $\sigma$ immer kleiner.`, misconception: 'phys-mis-sigma-sinkt' },
    { id: 'f3', text: T`$\sigma$ hat die Einheit der Messwerte zum Quadrat.`, misconception: 'phys-mis-sigma-einheit' },
    { id: 'f4', text: T`Liegen alle Messwerte über dem wahren Wert, zeigt $\sigma$ das an.`, misconception: 'phys-mis-sigma-systematisch' },
  ],
  hint: T`Denke an die Rechnung: Quadrate, Summe, durch $n - 1$, Wurzel.`,
  explanation: {
    detailed: T`Die Wurzel macht aus der Einheit zum Quadrat wieder die Einheit der Messwerte, und sie ist nie negativ. Mit $n - 1 = 0$ ginge die Rechnung nicht, darum braucht es mindestens zwei Werte. $\sigma$ misst die Streuung der Werte, sie sinkt nicht einfach mit mehr Messungen, sondern pendelt sich ein. Sind alle Werte gleich weit verschoben, merkt $\sigma$ davon nichts.`,
    short: T`$\sigma \geq 0$, Einheit der Messwerte, misst nur die Streuung.`,
  },
  cards: ['phys-standardabweichung'],
})

const AUSWERTEN_ORDNEN: OrderQuestion = {
  kind: 'order',
  id: 'ph-e-ordnen-auswertung',
  no: 1321,
  level: 3,
  fact: 'order-evaluation',
  part: 'messreihen',
  title: 'Schritte der Auswertung',
  prompt: 'Bringe die Schritte der Auswertung einer Messreihe in die richtige Reihenfolge.',
  items: [
    { id: 'i1', text: 'Mittelwert bilden' },
    { id: 'i2', text: 'Abweichungen vom Mittelwert bilden' },
    { id: 'i3', text: 'Abweichungen quadrieren und addieren' },
    { id: 'i4', text: T`durch $n - 1$ teilen` },
    { id: 'i5', text: 'Wurzel ziehen' },
    { id: 'i6', text: 'Unsicherheit auf eine Stelle runden, Mittelwert auf dieselbe Stelle' },
  ],
  first: 'zuerst',
  last: 'zuletzt',
  traps: [
    { kind: 'swap', before: 'i5', after: 'i4', misconception: 'phys-mis-wurzel-zuerst' },
    { kind: 'swap', before: 'i6', after: 'i5', misconception: 'phys-mis-zu-frueh' },
  ],
  hint: 'Was brauchst du, um die Abweichungen zu bilden? Und wann darfst du runden?',
  explanation: {
    detailed: T`Erst der Mittelwert, denn die Abweichungen beziehen sich auf ihn. Dann jede Abweichung quadrieren, alle addieren, durch $n - 1$ teilen und aus dem Ganzen die Wurzel ziehen: $\sigma = \sqrt{\frac{\sum (x_i - \bar x)^2}{n - 1}}$. Gerundet wird erst ganz am Ende, wenn das Ergebnis dasteht.`,
    short: 'Mittelwert, Abweichungen, Quadrate, durch n − 1, Wurzel, runden.',
  },
  cards: ['phys-standardabweichung', 'phys-messergebnis'],
}

const BEREICH = single({
  id: 'ph-e-bereich-sigma',
  no: 1322,
  level: 3,
  fact: 'one-sigma-range',
  part: 'messreihen',
  title: 'Bereich um den Mittelwert',
  prompt: T`Eine Messreihe ergibt $t = (0{,}52 \pm 0{,}04)\,\mathrm{s}$ in der Form $\bar t \pm \sigma$. Was heißt das für die Messwerte?`,
  correct: { id: 'r', text: T`Etwa zwei Drittel davon liegen zwischen $0{,}48\,\mathrm{s}$ und $0{,}56\,\mathrm{s}$.` },
  wrong: [
    { id: 'f1', text: T`Alle Messwerte liegen zwischen $0{,}48\,\mathrm{s}$ und $0{,}56\,\mathrm{s}$.`, misconception: 'phys-mis-alle-im-bereich' },
    { id: 'f2', text: T`Der wahre Wert liegt ganz sicher zwischen $0{,}48\,\mathrm{s}$ und $0{,}56\,\mathrm{s}$.`, misconception: 'phys-mis-wahrer-wert-sicher' },
    { id: 'f3', text: T`Genau die Hälfte der Messwerte liegt zwischen $0{,}48\,\mathrm{s}$ und $0{,}56\,\mathrm{s}$.`, misconception: 'phys-mis-haelfte' },
    { id: 'f4', text: T`Jeder Messwert weicht um genau $0{,}04\,\mathrm{s}$ vom Mittelwert ab.`, misconception: 'phys-mis-sigma-einzeln' },
  ],
  hint: T`Streuen die Werte zufällig, wie viele liegen dann ungefähr im Bereich $\bar x \pm \sigma$, wie viele in $\bar x \pm 2\sigma$?`,
  explanation: {
    detailed: T`Streuen die Messwerte zufällig, liegen etwa 68 %, also rund zwei Drittel, im Bereich $\bar t \pm \sigma$, hier von $0{,}48\,\mathrm{s}$ bis $0{,}56\,\mathrm{s}$. Etwa ein Drittel liegt außerhalb. Im Bereich $\bar t \pm 2\sigma$ wären es etwa 95 %. Sicher ist nichts davon, und einzelne Werte weichen verschieden weit ab.`,
    short: T`Etwa 68 % der Werte liegen in $\bar x \pm \sigma$.`,
  },
  cards: ['phys-messergebnis'],
})

const VERSCHOBEN = single({
  id: 'ph-e-alle-verschoben',
  no: 1323,
  level: 3,
  fact: 'shift-keeps-sigma',
  part: 'messreihen',
  title: 'Alle Zeiten zu kurz',
  prompt: T`Die Stoppuhr startet bei jeder Messung einer Reihe $0{,}10\,\mathrm{s}$ zu spät, alle Zeiten sind darum genau $0{,}10\,\mathrm{s}$ zu kurz. Was bewirkt das bei der Auswertung?`,
  correct: { id: 'r', text: T`Der Mittelwert ist $0{,}10\,\mathrm{s}$ zu klein, $\sigma$ bleibt gleich.` },
  wrong: [
    { id: 'f1', text: T`Der Mittelwert stimmt, nur $\sigma$ wird um $0{,}10\,\mathrm{s}$ größer.`, misconception: 'phys-mis-sigma-verschiebung' },
    { id: 'f2', text: T`Beide werden um $0{,}10\,\mathrm{s}$ kleiner.`, misconception: 'phys-mis-sigma-verschiebung' },
    { id: 'f3', text: 'Nichts, weil sich der Fehler über viele Messungen herausmittelt.', misconception: 'phys-mis-mitteln-systematisch' },
    { id: 'f4', text: T`Der Mittelwert ist zu klein, und $\sigma$ wird kleiner, weil die Werte enger beieinanderliegen.`, misconception: 'phys-mis-sigma-verschiebung' },
  ],
  hint: 'Was passiert mit den Abweichungen vom Mittelwert, wenn alle Werte und damit auch der Mittelwert gleich weit verschoben sind?',
  explanation: {
    detailed: T`Sind alle Zeiten um denselben Betrag zu kurz, ist auch ihr Mittelwert um $0{,}10\,\mathrm{s}$ zu klein. Die Abweichungen vom Mittelwert bleiben aber dieselben, darum ändert sich $\sigma$ nicht. Eine Abweichung, die bei jeder Messung gleich ist, verschwindet auch durch noch so viele Messungen nicht.`,
    short: T`Nur der Mittelwert verschiebt sich, $\sigma$ bleibt.`,
  },
  cards: ['phys-standardabweichung', 'phys-mittelwert'],
})

// ---------------------------------------------------------------- Messabweichungen (Schritt 1b-2b)

const ZUFAELLIG = single({
  id: 'ph-e-abw-zufaellig',
  no: 1141,
  level: 1,
  fact: 'random-deviation',
  part: 'abweichungen',
  title: 'Zufällige Abweichung',
  prompt: 'Was gilt für eine zufällige Messabweichung?',
  correct: { id: 'r', text: 'Sie ist nicht vorhersagbar, und Mitteln macht sie kleiner.' },
  wrong: [
    { id: 'f1', text: 'Mit genug Sorgfalt lässt sie sich beim Messen ganz vermeiden.', misconception: 'phys-mis-zufall-vermeidbar' },
    { id: 'f2', text: 'Sie verschiebt alle Messwerte um denselben Betrag in eine Richtung.', misconception: 'phys-mis-zufall-richtung' },
    { id: 'f3', text: 'Mit einem teuren Messgerät verschwindet sie vollständig.', misconception: 'phys-mis-zufall-vermeidbar' },
    { id: 'f4', text: 'Mitteln über viele Messungen macht sie nicht kleiner.', misconception: 'phys-mis-mitteln-nutzlos' },
    { id: 'f5', text: 'Man rechnet sie heraus, indem man von allen Werten denselben Betrag abzieht.', misconception: 'phys-mis-korrigieren-zufall' },
  ],
  hint: 'Wie verhält sich eine zufällige Abweichung von einer Messung zur nächsten?',
  explanation: {
    detailed: 'Zufällige Abweichungen sind bei jeder Messung anders, mal nach oben, mal nach unten, und lassen sich nicht vorhersagen. Ganz vermeiden lassen sie sich nie, auch nicht mit Sorgfalt oder einem teuren Gerät. Weil sie nach beiden Seiten gehen, gleichen sie sich im Mittelwert vieler Messungen teilweise aus.',
    short: 'Nicht vorhersagbar, nie ganz vermeidbar, Mitteln macht sie kleiner.',
  },
  cards: ['phys-messabweichung'],
})

const ZIELSCHEIBE_ZUORDNEN: MatchQuestion = {
  kind: 'match',
  id: 'ph-e-zuordnen-zielscheibe',
  no: 1142,
  level: 1,
  fact: 'match-target',
  part: 'abweichungen',
  title: 'Zielscheibe als Bild einer Messreihe',
  prompt: 'Eine Zielscheibe zeigt eine Messreihe. Was bedeutet jedes Merkmal?',
  pairs: [
    { id: 'a', left: 'Mitte der Scheibe', right: 'wahrer Wert' },
    { id: 'b', left: 'Schwerpunkt der Treffer', right: 'Mittelwert' },
    { id: 'c', left: 'Treffer liegen weit verstreut', right: 'große zufällige Abweichung' },
    { id: 'd', left: 'Treffer liegen gemeinsam neben der Mitte', right: 'systematische Abweichung' },
    { id: 'e', left: 'ein einzelner Treffer', right: 'ein Messwert' },
  ],
  traps: [
    { pair: 'c', right: 'systematische Abweichung', misconception: 'phys-mis-streuung-systematisch' },
    { pair: 'b', right: 'wahrer Wert', misconception: 'phys-mis-mittel-wahr' },
    {
      pair: 'd',
      right: 'große zufällige Abweichung',
      misconception: 'phys-mis-streuung-systematisch',
      why: {
        detailed: 'Treffer, die gemeinsam neben der Mitte liegen, sind alle in dieselbe Richtung verschoben, auch wenn sie eng beieinanderliegen. Zufällige Abweichungen dagegen streuen nach allen Seiten.',
        short: 'Gemeinsam verschoben ist nicht dasselbe wie gestreut.',
      },
    },
  ],
  hint: 'Die Mitte ist der Wert, den man treffen will. Was zeigt dann, wie die Treffer untereinander liegen, und was, wo sie gemeinsam liegen?',
  explanation: {
    detailed: 'Die Mitte steht für den wahren Wert, jeder Treffer für einen Messwert, ihr Schwerpunkt für den Mittelwert. Wie weit die Treffer untereinander streuen, zeigt die zufällige Abweichung; liegen sie gemeinsam neben der Mitte, ist die Messung systematisch verschoben.',
    short: 'Streuung: zufällig. Gemeinsam neben der Mitte: systematisch.',
  },
  cards: ['phys-messabweichung'],
}

const GAUSS_MAXIMUM = single({
  id: 'ph-e-gauss-maximum',
  no: 1143,
  level: 1,
  fact: 'gauss-maximum',
  part: 'abweichungen',
  title: 'Maximum der Gauß-Kurve',
  prompt: 'Wo hat die Gauß-Kurve einer Messreihe ihr Maximum?',
  correct: { id: 'r', text: 'Beim Mittelwert der Messwerte.' },
  wrong: [
    {
      id: 'f1',
      text: 'Immer beim wahren Wert der Größe.',
      misconception: 'phys-mis-mittel-wahr',
      why: {
        detailed: 'Wo die Kurve am höchsten ist, hängt nur von den gemessenen Werten ab. Zeigt ein Gerät bei jeder Messung zu viel an, liegen auch die häufigsten Werte daneben.',
        short: 'Die Kurve zeigt die gemessenen Werte, nicht den wahren Wert.',
      },
    },
    { id: 'f2', text: 'Beim größten Messwert der Reihe.', misconception: 'phys-mis-gauss-max-gross' },
    { id: 'f3', text: T`Bei $\bar x + \sigma$, eine Standardabweichung über dem Mittelwert.`, misconception: 'phys-mis-gauss-max-sigma' },
    {
      id: 'f4',
      text: 'Genau in der Mitte zwischen kleinstem und größtem Messwert.',
      misconception: 'phys-mis-mittel-min-max',
      why: {
        detailed: 'Die Mitte zwischen kleinstem und größtem Wert hängt nur an zwei einzelnen Werten, die oft zufällig weit abweichen. Wo die Kurve am höchsten ist, bestimmen alle Werte zusammen.',
        short: 'Zwei Randwerte bestimmen nicht das Maximum.',
      },
    },
  ],
  hint: 'Die Höhe der Kurve zeigt, wie häufig Messwerte in einem Bereich sind. Wo sind sie am häufigsten?',
  explanation: {
    detailed: T`Zufällig streuende Messwerte liegen am häufigsten nahe beim Mittelwert, nach beiden Seiten werden sie seltener. Dort hat die Kurve ihr Maximum. Beim wahren Wert liegt es nur, wenn die Messung keine systematische Abweichung hat; bei $\bar x \pm \sigma$ liegen die Wendepunkte.`,
    short: 'Beim Mittelwert.',
  },
  cards: ['phys-gauss-kurve'],
})

const SYSTEMATISCH_AUSSAGEN = multiAt(2)({
  id: 'ph-e-abw-systematisch',
  no: 1241,
  fact: 'systematic-statements',
  part: 'abweichungen',
  title: 'Systematische Abweichungen',
  prompt: 'Wähle alle richtigen Aussagen über systematische Messabweichungen.',
  correct: [
    'Unter gleichen Bedingungen wirkt sie bei jeder Messung gleich.',
    'Mitteln vieler Messungen macht sie nicht kleiner.',
    'Man findet sie, indem man mit einem bekannten Wert oder einem anderen Verfahren vergleicht.',
    'Sie kann sich mit der Zeit ändern, etwa wenn ein Gerät warm wird.',
  ],
  wrong: [
    { id: 'f1', text: 'Man erkennt sie an einer großen Standardabweichung.', misconception: 'phys-mis-sigma-systematisch' },
    { id: 'f2', text: 'Mitteln über viele Messungen beseitigt sie.', misconception: 'phys-mis-mitteln-systematisch' },
    { id: 'f3', text: 'Sie ist immer gleich groß und hat bei jedem Messwert dasselbe Vorzeichen.', misconception: 'phys-mis-sys-unveraenderlich' },
  ],
  hint: 'Denke an eine Waage, die ohne Last schon etwas anzeigt, und an eine Waage, die sich langsam erwärmt.',
  explanation: {
    detailed: 'Eine systematische Abweichung hat eine feste Ursache und wirkt unter gleichen Bedingungen jedes Mal gleich. Darum steckt sie auch im Mittelwert, Mitteln hilft nicht. Ändern sich die Bedingungen, kann sie sich ändern, etwa als Drift beim Erwärmen. In der Streuung sieht man sie nicht; man findet sie nur durch einen Vergleich mit einem bekannten Wert oder einem anderen Verfahren.',
    short: 'Feste Ursache, steckt im Mittelwert, nur durch Vergleich zu finden.',
  },
  cards: ['phys-messabweichung'],
})

const ART_ZUORDNEN: MatchQuestion = {
  kind: 'match',
  id: 'ph-e-zuordnen-abweichung',
  no: 1242,
  level: 2,
  fact: 'match-deviation-kind',
  part: 'abweichungen',
  title: 'Zufällig oder systematisch?',
  prompt: 'Ist die Abweichung zufällig oder systematisch?',
  pairs: [
    { id: 'a', left: 'Eine Zeit wird von Hand gestoppt, mal etwas zu früh, mal etwas zu spät.', right: 'zufällig' },
    { id: 'b', left: T`Eine Waage zeigt ohne Last schon $4\,\mathrm{g}$ an.`, right: 'systematisch' },
    { id: 'c', left: 'Ein Zeiger wird immer schräg von derselben Seite abgelesen.', right: 'systematisch' },
    { id: 'd', left: 'Die letzte Ziffer einer Anzeige springt unregelmäßig hin und her.', right: 'zufällig' },
    { id: 'e', left: 'Ein Thermometer wird zum Ablesen jedes Mal aus dem heißen Wasser gezogen.', right: 'systematisch' },
    { id: 'f', left: 'Ein Zeiger steht zwischen zwei Strichen; die letzte Stelle wird jedes Mal neu geschätzt.', right: 'zufällig' },
  ],
  traps: [
    { pair: 'c', right: 'zufällig', misconception: 'phys-mis-ablesen-zufaellig' },
    { pair: 'a', right: 'systematisch', misconception: 'phys-mis-mensch-systematisch' },
    { pair: 'e', right: 'zufällig', misconception: 'phys-mis-ablesen-zufaellig' },
  ],
  hint: 'Schwankt die Abweichung von Messung zu Messung, oder wirkt sie jedes Mal gleich?',
  explanation: {
    detailed: 'Zufällig sind das Stoppen von Hand und die springende oder geschätzte letzte Stelle: Sie schwanken nach beiden Seiten. Systematisch sind die Waage, die ohne Last schon etwas anzeigt, das Ablesen immer von derselben Seite und das Thermometer, das an der Luft jedes Mal abkühlt: Sie wirken bei jeder Messung gleich.',
    short: 'Schwankt: zufällig. Wirkt jedes Mal gleich: systematisch.',
  },
  cards: ['phys-messabweichung'],
}

const GAUSS_BREIT = single({
  id: 'ph-e-gauss-breit',
  no: 1243,
  level: 2,
  fact: 'gauss-width',
  part: 'abweichungen',
  title: 'Breite und flache Gauß-Kurve',
  prompt: 'Zwei Gauß-Kurven beschreiben gleich viele Messwerte. Kurve A ist niedriger und breiter als Kurve B, beide haben ihr Maximum an derselben Stelle. Was folgt daraus?',
  correct: { id: 'r', text: T`Die Messwerte von A streuen stärker als die von B, ihr $\sigma$ ist größer.` },
  wrong: [
    { id: 'f1', text: 'Die Messwerte von B streuen stärker, weil ihre Kurve höher ist.', misconception: 'phys-mis-gauss-hoehe' },
    { id: 'f2', text: 'Reihe A hat weniger Messwerte, weil ihre Kurve niedriger ist.', misconception: 'phys-mis-gauss-flaeche' },
    { id: 'f3', text: 'Reihe A hat eine systematische Abweichung, weil sie breiter ist.', misconception: 'phys-mis-streuung-systematisch' },
    { id: 'f4', text: 'Der Mittelwert von A ist kleiner, weil ihre Kurve breiter ist.', misconception: 'phys-mis-gauss-lage' },
  ],
  hint: 'Gleich viele Messwerte heißt gleiche Fläche unter der Kurve. Was passiert mit der Höhe, wenn sich die Fläche über einen breiteren Bereich verteilt?',
  explanation: {
    detailed: T`Gleich viele Messwerte bedeuten gleich viel Fläche unter beiden Kurven. Verteilt sich diese Fläche breiter, wird die Kurve flacher. A ist also breiter, weil ihre Werte stärker streuen; ihr $\sigma$ ist größer. Über die Lage des Mittelwerts oder eine systematische Abweichung sagt die Breite nichts.`,
    short: T`A streut stärker: $\sigma_A > \sigma_B$.`,
  },
  cards: ['phys-gauss-kurve'],
})

const MITTELN_BEIDES = single({
  id: 'ph-e-mitteln-beides',
  no: 1341,
  level: 3,
  fact: 'averaging-both',
  part: 'abweichungen',
  title: 'Zwei Abweichungen zugleich',
  prompt: T`Eine Waage zeigt immer $3\,\mathrm{g}$ zu viel an, und ihre Anzeige schwankt zusätzlich zufällig. Was erreicht man, wenn man sehr oft wiegt und den Mittelwert bildet?`,
  correct: { id: 'r', text: T`Die Schwankung im Mittelwert wird kleiner, die $3\,\mathrm{g}$ bleiben.` },
  wrong: [
    { id: 'f1', text: 'Beide Abweichungen verschwinden fast ganz aus dem Mittelwert.', misconception: 'phys-mis-mitteln-systematisch' },
    { id: 'f2', text: 'Nichts, denn Mitteln macht keine der beiden Abweichungen kleiner.', misconception: 'phys-mis-mitteln-nutzlos' },
    { id: 'f3', text: T`Die $3\,\mathrm{g}$ verschwinden im Mittelwert, die Schwankung bleibt.`, misconception: 'phys-mis-mitteln-vertauscht' },
    { id: 'f4', text: T`$\sigma$ wird mit jeder Messung kleiner, bis es ganz verschwindet.`, misconception: 'phys-mis-sigma-sinkt' },
  ],
  hint: 'Welche der beiden Abweichungen geht mal nach oben, mal nach unten, und welche steckt in jedem Wert gleich?',
  explanation: {
    detailed: T`Die zufällige Schwankung geht nach beiden Seiten und gleicht sich im Mittelwert vieler Messungen weitgehend aus. Die $3\,\mathrm{g}$ stecken in jedem einzelnen Wert und darum auch im Mittelwert. Sie verschwinden nur, wenn man die Waage richtig einstellt oder sie von jedem Wert abzieht. $\sigma$ selbst sinkt mit mehr Messungen nicht, es pendelt sich ein.`,
    short: T`Mitteln verkleinert nur den zufälligen Anteil; die $3\,\mathrm{g}$ bleiben.`,
  },
  cards: ['phys-messabweichung'],
})

const ABHILFE_ZUORDNEN: MatchQuestion = {
  kind: 'match',
  id: 'ph-e-zuordnen-abhilfe',
  no: 1342,
  level: 3,
  fact: 'match-remedy',
  part: 'abweichungen',
  title: 'Was hilft wogegen?',
  prompt: 'Was hilft gegen welche Abweichung?',
  pairs: [
    { id: 'a', left: T`Eine Waage zeigt ohne Last schon $2\,\mathrm{g}$ an.`, right: 'die Anzeige ohne Last auf 0 stellen' },
    { id: 'b', left: 'Ein Zeiger wird immer schräg von derselben Seite abgelesen.', right: 'senkrecht von vorn ablesen' },
    { id: 'c', left: 'Eine Zeit wird von Hand gestoppt, mal zu früh, mal zu spät.', right: 'oft messen und mitteln' },
    { id: 'd', left: 'Ein Maßband aus Stahl wird in der prallen Sonne benutzt.', right: 'die Wärmeausdehnung des Bands herausrechnen' },
    { id: 'e', left: 'Die Anzeige eines Geräts wandert langsam, während es warm wird.', right: 'das Gerät vor dem Messen warmlaufen lassen' },
  ],
  traps: [
    { pair: 'a', right: 'oft messen und mitteln', misconception: 'phys-mis-mitteln-systematisch' },
    { pair: 'e', right: 'oft messen und mitteln', misconception: 'phys-mis-mitteln-systematisch' },
  ],
  hint: 'Steckt die Abweichung in jedem Wert gleich, oder schwankt sie? Gegen das eine hilft Mitteln, gegen das andere nur, die Ursache zu beseitigen oder zu korrigieren.',
  explanation: {
    detailed: 'Gegen die schwankende Abweichung beim Stoppen hilft oft messen und mitteln. Gegen systematische Abweichungen hilft Mitteln nicht: Die Waage stellt man ohne Last auf 0, den Zeiger liest man senkrecht von vorn ab, die Wärmeausdehnung des Maßbands rechnet man heraus, und ein Gerät, dessen Anzeige beim Warmwerden wandert, lässt man vor dem Messen warmlaufen.',
    short: 'Zufällig: mitteln. Systematisch: Ursache beseitigen oder korrigieren.',
  },
  cards: ['phys-messabweichung'],
}

const GAUSS_AUSSAGEN = multiAt(3)({
  id: 'ph-e-gauss-aussagen',
  no: 1343,
  fact: 'gauss-statements',
  part: 'abweichungen',
  title: 'Gauß-Kurve',
  prompt: 'Wähle alle richtigen Aussagen über die Gauß-Kurve einer Messreihe mit zufällig streuenden Werten.',
  correct: [
    'Sie ist symmetrisch zum Mittelwert.',
    T`Je größer $\sigma$, desto breiter und flacher ist sie.`,
    T`Zwischen $\bar x$ und $\bar x + \sigma$ liegen etwa 34 % der Messwerte.`,
    T`Ihre Wendepunkte liegen bei $\bar x - \sigma$ und $\bar x + \sigma$.`,
  ],
  wrong: [
    { id: 'f1', text: T`Außerhalb von $\bar x \pm 3\sigma$ liegt nie ein Messwert.`, misconception: 'phys-mis-gauss-drei-sigma' },
    { id: 'f2', text: 'Je höher die Kurve, desto stärker streuen die Werte.', misconception: 'phys-mis-gauss-hoehe' },
    { id: 'f3', text: T`Über $\bar x + \sigma$ liegen etwa 32 % der Messwerte.`, misconception: 'phys-mis-gauss-ein-rand' },
    { id: 'f4', text: 'Ihr Maximum liegt immer beim wahren Wert.', misconception: 'phys-mis-mittel-wahr' },
  ],
  hint: 'Denke an die Faustregel 68 %, 95 %, 99,7 % und daran, dass die Fläche unter der Kurve für alle Messwerte steht.',
  explanation: {
    detailed: T`Die Kurve ist symmetrisch zum Mittelwert, dort liegt ihr Maximum, ihre Wendepunkte liegen bei $\bar x \pm \sigma$. In $\bar x \pm \sigma$ liegen etwa 68 %, auf jeder Seite also 34 %; außerhalb liegen 32 %, davon die Hälfte über $\bar x + \sigma$. In $\bar x \pm 3\sigma$ liegen etwa 99,7 %, nicht alle. Gleich viele Werte heißen gleiche Fläche: Ein größeres $\sigma$ macht die Kurve breiter und flacher. Den wahren Wert trifft das Maximum nur ohne systematische Abweichung.`,
    short: T`Symmetrisch, Wendepunkte bei $\bar x \pm \sigma$, je Seite 34 % bis $\sigma$.`,
  },
  cards: ['phys-gauss-kurve', 'phys-gauss-anteile'],
})

// ---------------------------------------------------------------- Skalare und Vektoren (Schritt 1b-3)

const VEKTOR_WAEHLEN = single({
  id: 'ph-e-vek-welcher',
  no: 1161,
  level: 1,
  fact: 'vector-which',
  part: 'verschiebungen',
  title: 'Skalar oder Vektor?',
  prompt: 'Welche dieser Größen ist ein Vektor?',
  correct: { id: 'r', text: 'Die Kraft, mit der ein Seil an einer Kiste zieht.' },
  wrong: [
    { id: 'f1', text: 'Die Energie, die ein voll geladener Akku gespeichert hat.', misconception: 'phys-mis-energie-vektor' },
    { id: 'f2', text: 'Die Temperatur draußen an einem kalten Wintermorgen.', misconception: 'phys-mis-temperatur-vektor' },
    {
      id: 'f3',
      text: 'Die Masse einer Kiste.',
      misconception: 'phys-mis-masse-vektor',
      why: {
        detailed: 'Eine Kiste hat dieselbe Masse auf der Erde, auf dem Mond und in der Schwerelosigkeit, ganz gleich, wie man sie dreht oder hält: Zur Masse gehört keine Richtung.',
        short: 'Zur Masse gehört keine Richtung.',
      },
    },
    { id: 'f4', text: 'Die Zeit, die ein Läufer für eine Runde braucht.', misconception: 'phys-mis-zeit-vektor' },
  ],
  hint: 'Ein Vektor braucht neben Zahl und Einheit eine Richtung. Bei welcher Größe ändert sich etwas, wenn sich nur die Richtung ändert?',
  explanation: {
    detailed: 'Eine Kraft wirkt immer in eine Richtung: Zieht das Seil nach oben oder zur Seite, bewegt sich die Kiste anders. Energie, Temperatur, Masse und Zeit sind mit Zahl und Einheit vollständig beschrieben; sie sind Skalare, auch wenn sie negativ sein oder sich ändern können.',
    short: 'Die Kraft: Sie hat eine Richtung.',
  },
  cards: ['phys-skalar-vektor'],
})

const SKALAR_VEKTOR_ZUORDNEN: MatchQuestion = {
  kind: 'match',
  id: 'ph-e-zuordnen-skalar-vektor',
  no: 1162,
  level: 1,
  fact: 'match-scalar-vector',
  part: 'verschiebungen',
  title: 'Skalar oder Vektor?',
  prompt: 'Ist die Größe ein Skalar oder ein Vektor?',
  pairs: [
    { id: 'a', left: 'Masse', right: 'Skalar' },
    { id: 'b', left: 'Verschiebung', right: 'Vektor' },
    { id: 'c', left: 'Temperatur', right: 'Skalar' },
    { id: 'd', left: 'Geschwindigkeit', right: 'Vektor' },
    { id: 'e', left: 'Energie', right: 'Skalar' },
    { id: 'f', left: 'Beschleunigung', right: 'Vektor' },
    { id: 'g', left: 'Zeit', right: 'Skalar' },
    { id: 'h', left: 'Kraft', right: 'Vektor' },
    { id: 'i', left: 'Weg', right: 'Skalar' },
  ],
  traps: [
    { pair: 'e', right: 'Vektor', misconception: 'phys-mis-energie-vektor' },
    { pair: 'c', right: 'Vektor', misconception: 'phys-mis-temperatur-vektor' },
    { pair: 'd', right: 'Skalar', misconception: 'phys-mis-geschwindigkeit-skalar' },
    { pair: 'a', right: 'Vektor', misconception: 'phys-mis-masse-vektor' },
    { pair: 'h', right: 'Skalar', misconception: 'phys-mis-kraft-skalar' },
    { pair: 'g', right: 'Vektor', misconception: 'phys-mis-zeit-vektor' },
    {
      pair: 'i',
      right: 'Vektor',
      misconception: 'phys-mis-weg-gleich-verschiebung',
      why: {
        detailed: 'Der Weg zählt nur, wie lang die Bahn ist, ohne Richtung. Die Verschiebung ist der Vektor vom Start zum Ende; das sind zwei verschiedene Größen.',
        short: 'Der Weg hat keine Richtung.',
      },
    },
  ],
  hint: 'Frage bei jeder Größe: Gehört zur vollständigen Angabe eine Richtung?',
  explanation: {
    detailed: 'Vektoren haben Betrag und Richtung: Verschiebung, Geschwindigkeit, Beschleunigung und Kraft. Skalare sind mit Zahl und Einheit vollständig: Masse, Zeit, Temperatur, Energie und der Weg.',
    short: 'Mit Richtung: Vektor. Ohne: Skalar.',
  },
  cards: ['phys-skalar-vektor'],
}

const BETRAG = single({
  id: 'ph-e-vek-betrag',
  no: 1163,
  level: 1,
  fact: 'vector-magnitude',
  part: 'verschiebungen',
  title: 'Betrag eines Vektors',
  prompt: 'Was gilt für den Betrag eines Vektors?',
  correct: { id: 'r', text: 'Er ist eine Zahl mit Einheit und nie negativ.' },
  wrong: [
    {
      id: 'f1',
      text: 'Er ist negativ, wenn der Vektor nach Westen oder Süden zeigt.',
      misconception: 'phys-mis-betrag-negativ',
      why: {
        detailed: 'Vergleiche einen Pfeil nach Westen mit einem gleich langen nach Osten. Was unterscheidet die beiden: ihre Länge oder etwas anderes? Und wo steckt dieser Unterschied?',
        short: 'Was unterscheidet einen Pfeil nach Westen von einem gleich langen nach Osten?',
      },
    },
    {
      id: 'f2',
      text: 'Er gibt an, in welche Richtung der Vektor zeigt.',
      misconception: 'phys-mis-betrag-richtung',
      why: {
        detailed: 'Zwei Pfeile können in ganz verschiedene Richtungen zeigen und trotzdem denselben Betrag haben. Die Richtung steckt also nicht im Betrag.',
        short: 'Gleicher Betrag, verschiedene Richtungen: Das geht.',
      },
    },
    { id: 'f3', text: 'Er ist die Summe der beiden Komponenten mit ihren Vorzeichen.', misconception: 'phys-mis-betrag-komponenten' },
    {
      id: 'f4',
      text: 'Er ist wieder ein Vektor, nur kürzer geschrieben.',
      misconception: 'phys-mis-betrag-richtung',
      why: {
        detailed: 'Ein Vektor hat eine Richtung. Der Betrag beantwortet nur die Frage „wie lang?“; zwei Pfeile in verschiedene Richtungen können dieselbe Antwort haben.',
        short: 'Der Betrag beantwortet nur: wie lang?',
      },
    },
  ],
  hint: 'Der Betrag ist die Länge des Pfeils.',
  explanation: {
    detailed: T`Der Betrag ist die Länge des Pfeils mit Einheit, zum Beispiel $5{,}0\,\mathrm{km}$. Eine Länge ist nie negativ, auch nicht bei einem Pfeil nach Westen: Die Richtung steckt in den Vorzeichen der Komponenten. Aus den Komponenten kommt der Betrag mit dem Satz des Pythagoras.`,
    short: 'Länge des Pfeils: nie negativ.',
  },
  cards: ['phys-skalar-vektor'],
})

const HIN_UND_ZURUECK = single({
  id: 'ph-e-vek-hin-zurueck',
  no: 1164,
  level: 1,
  fact: 'way-there-and-back',
  part: 'verschiebungen',
  title: 'Hin und zurück',
  prompt: T`Eine Schwimmerin schwimmt in einem $50\,\mathrm{m}$ langen Becken eine Bahn hin und wieder zurück zum Startblock. Was gilt für Weg und Verschiebung?`,
  correct: { id: 'r', text: T`Der Weg ist $100\,\mathrm{m}$ lang, die Verschiebung ist der Nullvektor.` },
  wrong: [
    {
      id: 'f1',
      text: T`Weg und Verschiebung sind beide $100\,\mathrm{m}$ lang.`,
      misconception: 'phys-mis-weg-gleich-verschiebung',
      why: {
        detailed: 'Weg und Verschiebung messen Verschiedenes. Überlege für jede einzeln: Was zählt der Weg, und wovon hängt die Verschiebung ab?',
        short: 'Weg und Verschiebung messen Verschiedenes.',
      },
    },
    {
      id: 'f2',
      text: T`Der Weg ist 0, die Verschiebung ist $100\,\mathrm{m}$ lang.`,
      misconception: 'phys-mis-weg-verschiebung-vertauscht',
      why: {
        detailed: 'Der Weg zählt alle Stücke der Bahn; er kann nicht 0 sein, wenn jemand geschwommen ist. Die Verschiebung hängt nur davon ab, wo Start und Ende liegen.',
        short: 'Der Weg zählt alle Stücke der Bahn.',
      },
    },
    {
      id: 'f3',
      text: 'Sie hat sich insgesamt nicht bewegt, also sind Weg und Verschiebung 0.',
      misconception: 'phys-mis-verschiebung-null',
      why: {
        detailed: 'Bewegt hat sich die Schwimmerin sehr wohl, zwei Bahnen lang. Prüfe Weg und Verschiebung einzeln: Was zählt der eine, was misst die andere?',
        short: 'Weg und Verschiebung einzeln prüfen.',
      },
    },
    {
      id: 'f4',
      text: T`Die Verschiebung ist $50\,\mathrm{m}$ lang, so lang wie die letzte Bahn.`,
      misconception: 'phys-mis-verschiebung-letzte',
      why: {
        detailed: 'Die Verschiebung hängt nicht an der letzten Bahn, sondern nur daran, wo Start und Ende liegen.',
        short: 'Es zählt, wo Start und Ende liegen.',
      },
    },
  ],
  hint: 'Der Weg zählt jede Bahn. Die Verschiebung zeigt vom Start zum Ende.',
  explanation: {
    detailed: T`Der Weg zählt beide Bahnen: $2 \cdot 50\,\mathrm{m} = 100\,\mathrm{m}$. Die Verschiebung zeigt vom Start zum Ende; beides ist derselbe Startblock, also ist sie der Nullvektor. Bewegt hat sich die Schwimmerin trotzdem: Das zeigt der Weg.`,
    short: T`Weg $100\,\mathrm{m}$, Verschiebung $\vec 0$.`,
  },
  cards: ['phys-weg-verschiebung'],
})

const VEKTOR_AUSSAGEN = multiAt(2)({
  id: 'ph-e-vek-aussagen',
  no: 1261,
  fact: 'vector-statements',
  part: 'verschiebungen',
  title: 'Skalare und Vektoren',
  prompt: 'Wähle alle richtigen Aussagen über Skalare und Vektoren.',
  correct: [
    'Eine Verschiebung ist erst mit Betrag und Richtung vollständig angegeben.',
    'Eine Temperatur kann negativ sein und ist trotzdem ein Skalar.',
    'Die Geschwindigkeit ist ein Vektor, ihr Betrag ist ein Skalar.',
    'Der Weg ist ein Skalar.',
  ],
  wrong: [
    { id: 'f1', text: 'Energie ist ein Vektor, weil sie von einem Körper auf einen anderen übergeht.', misconception: 'phys-mis-energie-vektor' },
    { id: 'f2', text: 'Eine Kraft ist durch ihren Betrag in Newton vollständig beschrieben.', misconception: 'phys-mis-kraft-skalar' },
    { id: 'f3', text: 'Zeigt ein Vektor nach Süden, ist sein Betrag negativ.', misconception: 'phys-mis-betrag-negativ' },
    { id: 'f4', text: 'Die Zeit ist ein Vektor, weil sie nur vorwärts läuft.', misconception: 'phys-mis-zeit-vektor' },
  ],
  hint: 'Vektor heißt: Zur Angabe gehört eine Richtung. Ein Vorzeichen oder ein Ablauf in der Zeit ist noch keine Richtung im Raum.',
  explanation: {
    detailed: 'Verschiebung, Geschwindigkeit und Kraft haben eine Richtung, sie sind Vektoren; ihr Betrag ist eine Länge bzw. ein Tempo bzw. eine Stärke und nie negativ. Energie, Zeit, Temperatur und der Weg sind Skalare, auch wenn eine Temperatur negativ sein kann.',
    short: 'Richtung gehört dazu: Vektor; sonst Skalar.',
  },
  cards: ['phys-skalar-vektor'],
})

const REIHENFOLGE = single({
  id: 'ph-e-vek-reihenfolge',
  no: 1262,
  level: 2,
  fact: 'vector-order',
  part: 'verschiebungen',
  title: 'Reihenfolge der Teilstrecken',
  prompt: T`Boot A fährt erst $3{,}0\,\mathrm{km}$ nach Osten und dann $2{,}0\,\mathrm{km}$ nach Norden. Boot B fährt vom selben Hafen aus dieselben Strecken in umgekehrter Reihenfolge. Wo kommen die Boote an?`,
  correct: { id: 'r', text: 'Am selben Punkt: Bei einer Summe von Vektoren ist die Reihenfolge egal.' },
  wrong: [
    {
      id: 'f1',
      text: 'An verschiedenen Punkten, weil B zuerst nach Norden fährt.',
      misconception: 'phys-mis-reihenfolge',
      why: {
        detailed: T`Beide Boote legen dieselben zwei Verschiebungen zurück. Rechne für jedes Boot je Achse: Was kommt für $s_x$ und $s_y$ heraus?`,
        short: 'Rechne für beide Boote je Achse.',
      },
    },
    {
      id: 'f2',
      text: 'B kommt weiter nördlich an, weil es die Strecke nach Norden zuerst fährt.',
      misconception: 'phys-mis-reihenfolge',
      why: {
        detailed: 'Wann ein Boot nach Norden fährt, ändert nicht, wie weit es insgesamt nach Norden kommt. Zähle für beide Boote die Kilometer nach Norden zusammen.',
        short: 'Zähle für beide die Kilometer nach Norden.',
      },
    },
    {
      id: 'f3',
      text: 'Am selben Punkt, aber nur, weil die beiden Strecken senkrecht aufeinander stehen.',
      misconception: 'phys-mis-immer-pythagoras',
      why: {
        detailed: 'Der rechte Winkel ist hier nicht der Grund. Überlege, was beim Addieren je Achse passiert, wenn die Strecken schräg zueinander stehen.',
        short: 'Der rechte Winkel ist nicht der Grund.',
      },
    },
    {
      id: 'f4',
      text: 'B ist näher am Hafen, weil es zuletzt die kürzere Strecke fährt.',
      misconception: 'phys-mis-reihenfolge',
      why: {
        detailed: 'Wie weit ein Boot am Ende vom Hafen entfernt ist, hängt davon ab, wo es ankommt, nicht davon, welche Strecke es zuletzt gefahren ist. Rechne für beide Boote den Endpunkt aus.',
        short: 'Rechne für beide Boote den Endpunkt aus.',
      },
    },
  ],
  hint: T`Schreibe beide Fahrten als Summe: $\vec s_1 + \vec s_2$ und $\vec s_2 + \vec s_1$.`,
  explanation: {
    detailed: T`Hintereinander gesetzt ergeben die Pfeile $\vec s_1 + \vec s_2$ bzw. $\vec s_2 + \vec s_1$, und beim Addieren ist die Reihenfolge egal: Je Achse werden dieselben Zahlen addiert, $s_x = 3{,}0\,\mathrm{km}$ und $s_y = 2{,}0\,\mathrm{km}$. Die beiden Fahrten bilden die Seiten eines Rechtecks, bei schrägen Strecken eines Parallelogramms.`,
    short: 'Am selben Punkt.',
  },
  cards: ['phys-verschiebungen'],
})

const ENTFERNUNG_MOEGLICH = single({
  id: 'ph-e-vek-moeglich',
  no: 1263,
  level: 2,
  fact: 'vector-sum-range',
  part: 'verschiebungen',
  title: 'Wie weit vom Start?',
  prompt: T`Jemand geht $3{,}0\,\mathrm{km}$ geradeaus, dreht sich und geht noch $5{,}0\,\mathrm{km}$ geradeaus. Die Richtungen sind unbekannt. Wie weit kann er danach vom Start entfernt sein?`,
  correct: { id: 'r', text: T`Jede Entfernung von $2{,}0\,\mathrm{km}$ bis $8{,}0\,\mathrm{km}$, je nach den Richtungen.` },
  wrong: [
    {
      id: 'f1',
      text: T`Immer genau $8{,}0\,\mathrm{km}$, weil sich die Strecken addieren.`,
      misconception: 'phys-mis-betrag-summe',
      why: {
        detailed: 'So weit wäre er nur in einem besonderen Fall. Die Richtungen sind unbekannt: Probiere aus, was bei anderen Richtungen herauskommt.',
        short: 'Probiere andere Richtungen aus.',
      },
    },
    {
      id: 'f2',
      text: T`Immer genau $5{,}83\,\mathrm{km}$, nach dem Satz des Pythagoras.`,
      misconception: 'phys-mis-immer-pythagoras',
      why: {
        detailed: 'Der Satz des Pythagoras gilt nur, wenn die beiden Strecken senkrecht aufeinander stehen. Die Richtungen sind aber unbekannt.',
        short: 'Pythagoras nur beim rechten Winkel.',
      },
    },
    {
      id: 'f3',
      text: T`Jede Entfernung von $0$ bis $8{,}0\,\mathrm{km}$, je nach den Richtungen.`,
      misconception: 'phys-mis-aufheben',
      why: {
        detailed: 'Ganz zurück zum Start käme er nur, wenn beide Strecken gleich lang wären und genau entgegengesetzt zeigten. Hier sind sie verschieden lang.',
        short: 'Die Strecken sind verschieden lang.',
      },
    },
    {
      id: 'f4',
      text: T`Immer genau $2{,}0\,\mathrm{km}$, die längere minus die kürzere Strecke.`,
      misconception: 'phys-mis-betrag-differenz',
      why: {
        detailed: 'Auch das wäre nur ein besonderer Fall. Die Richtungen sind unbekannt: Probiere aus, was bei anderen Richtungen herauskommt.',
        short: 'Probiere andere Richtungen aus.',
      },
    },
  ],
  hint: 'Probiere die Grenzfälle: Was passiert, wenn beide Strecken in dieselbe Richtung zeigen, und was, wenn sie genau gegeneinander zeigen?',
  explanation: {
    detailed: T`Zeigen beide Strecken in dieselbe Richtung, ist er $3{,}0 + 5{,}0 = 8{,}0\,\mathrm{km}$ entfernt, zeigen sie gegeneinander, $5{,}0 - 3{,}0 = 2{,}0\,\mathrm{km}$. Jeder Winkel dazwischen gibt eine Entfernung dazwischen; der Satz des Pythagoras gilt nur beim rechten Winkel. Ganz aufheben können sich die beiden nicht, weil sie verschieden lang sind.`,
    short: T`Von $2{,}0$ bis $8{,}0\,\mathrm{km}$.`,
  },
  cards: ['phys-verschiebungen'],
})

const ENTFERNUNG_FALSCH = single({
  id: 'ph-e-vek-fahrgast',
  no: 1264,
  level: 2,
  fact: 'vector-sum-not-lengths',
  part: 'verschiebungen',
  title: 'Entfernung vom Start',
  prompt: T`Ein Flugzeug fliegt $300\,\mathrm{km}$ nach Norden und dann $400\,\mathrm{km}$ nach Osten. Ein Fahrgast sagt: „Wir sind jetzt $700\,\mathrm{km}$ vom Start entfernt.“ Was stimmt?`,
  correct: { id: 'r', text: T`Er hat die Strecken addiert; die Entfernung ist der Betrag der Summe, hier $500\,\mathrm{km}$.` },
  wrong: [
    {
      id: 'f1',
      text: 'Er hat recht, weil sich die Entfernungen addieren.',
      misconception: 'phys-mis-betrag-summe',
      why: {
        detailed: 'Die beiden Strecken zeigen in verschiedene Richtungen. Zeichne sie als Pfeile hintereinander und überlege, wie lang die gerade Verbindung vom Start zum Ende ist.',
        short: 'Zeichne die Pfeile hintereinander.',
      },
    },
    { id: 'f2', text: T`Richtig wären $400\,\mathrm{km} - 300\,\mathrm{km} = 100\,\mathrm{km}$.`, misconception: 'phys-mis-betrag-differenz' },
    { id: 'f3', text: 'Das hängt davon ab, ob das Flugzeug zuerst nach Norden oder zuerst nach Osten fliegt.', misconception: 'phys-mis-reihenfolge' },
    {
      id: 'f4',
      text: 'Er hat recht, denn die Verschiebung ist immer so lang wie der Weg.',
      misconception: 'phys-mis-weg-gleich-verschiebung',
      why: {
        detailed: 'Gleich lang sind Weg und Verschiebung nur, wenn es geradeaus in eine Richtung geht. Hier ändert das Flugzeug seine Richtung.',
        short: 'Das Flugzeug ändert seine Richtung.',
      },
    },
  ],
  hint: 'Zeichne die beiden Strecken als Pfeile hintereinander. Wie lang ist der Pfeil vom Start zum Ende?',
  explanation: {
    detailed: T`$700\,\mathrm{km}$ ist der Weg. Die Entfernung vom Start ist der Betrag der Verschiebung; die beiden Strecken stehen senkrecht aufeinander, also $\sqrt{(300\,\mathrm{km})^2 + (400\,\mathrm{km})^2} = 500\,\mathrm{km}$.`,
    short: T`$500\,\mathrm{km}$: Betrag der Summe.`,
  },
  cards: ['phys-verschiebungen'],
})

const WEG_AUSSAGEN = multiAt(3)({
  id: 'ph-e-weg-aussagen',
  no: 1361,
  fact: 'way-statements',
  part: 'verschiebungen',
  title: 'Weg und Verschiebung',
  prompt: 'Wähle alle richtigen Aussagen über Weg und Verschiebung.',
  correct: [
    'Der Weg ist nie kleiner als der Betrag der Verschiebung.',
    'Nach einer ganzen Runde auf einer Kreisbahn ist die Verschiebung der Nullvektor, der Weg nicht.',
    'Gleich sind beide nur, wenn es ohne Umkehr geradeaus in eine Richtung geht.',
  ],
  wrong: [
    { id: 'f1', text: 'Der Betrag der Verschiebung kann größer sein als der Weg.', misconception: 'phys-mis-verschiebung-groesser' },
    { id: 'f2', text: 'Ist die Verschiebung der Nullvektor, hat sich der Körper nicht bewegt.', misconception: 'phys-mis-verschiebung-null' },
    { id: 'f3', text: 'Weg und Betrag der Verschiebung sind immer gleich groß.', misconception: 'phys-mis-weg-gleich-verschiebung' },
    { id: 'f4', text: 'Nach einer halben Runde ist die Verschiebung so lang wie der halbe Umfang.', misconception: 'phys-mis-weg-gleich-verschiebung' },
  ],
  hint: 'Die Verschiebung ist die gerade Verbindung vom Start zum Ende, der Weg die ganze Bahn.',
  explanation: {
    detailed: 'Die gerade Verbindung ist die kürzeste: Der Weg ist darum nie kleiner als der Betrag der Verschiebung, gleich sind beide nur ohne Umkehr und ohne Kurve. Nach einer ganzen Runde ist man wieder am Start, die Verschiebung ist der Nullvektor; der Weg ist der Umfang. Nach einer halben Runde ist die Verschiebung der Durchmesser, kürzer als der halbe Umfang.',
    short: 'Gerade Verbindung gegen ganze Bahn.',
  },
  cards: ['phys-weg-verschiebung'],
})

const KOMPONENTEN_WARUM = single({
  id: 'ph-e-vek-komponenten',
  no: 1362,
  level: 3,
  fact: 'components-why',
  part: 'verschiebungen',
  title: 'Warum Komponenten?',
  prompt: 'Warum rechnet man bei Verschiebungen mit Komponenten?',
  correct: { id: 'r', text: 'Weil sich Komponenten je Achse einfach addieren lassen, die Beträge aber nicht.' },
  wrong: [
    { id: 'f1', text: 'Weil man so den Weg erhält, den der Körper zurückgelegt hat.', misconception: 'phys-mis-weg-gleich-verschiebung' },
    {
      id: 'f2',
      text: 'Weil die Reihenfolge der Teilstrecken nur in Komponenten keine Rolle spielt.',
      misconception: 'phys-mis-reihenfolge',
      why: {
        detailed: 'Die Reihenfolge spielt beim Addieren von Vektoren nie eine Rolle, auch wenn man Pfeile zeichnet statt zu rechnen. Der Grund für Komponenten liegt woanders.',
        short: 'Die Reihenfolge ist immer egal.',
      },
    },
    { id: 'f3', text: 'Weil der Betrag eines Vektors die Summe seiner Komponenten ist.', misconception: 'phys-mis-betrag-komponenten' },
    { id: 'f4', text: 'Weil eine Komponente nach Süden den Betrag negativ macht.', misconception: 'phys-mis-betrag-negativ' },
  ],
  hint: 'Was lässt sich bei zwei Pfeilen in verschiedene Richtungen einfach zusammenzählen, was nicht?',
  explanation: {
    detailed: T`Zeigen Pfeile in verschiedene Richtungen, ergibt die Summe ihrer Längen nicht die Länge der Summe. Je Achse dagegen addiert man einfach mit Vorzeichen: $s_x = s_{1,x} + s_{2,x}$, $s_y = s_{1,y} + s_{2,y}$. Erst am Ende kommen Betrag (Pythagoras) und Richtung ($\tan\alpha = \frac{|s_y|}{|s_x|}$) dazu.`,
    short: 'Je Achse lässt sich einfach addieren.',
  },
  cards: ['phys-verschiebungen'],
})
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
  NULLEN,
  NULL_AM_ENDE,
  STELLEN_ZUORDNEN,
  RUNDEN_WARUM,
  ZU_FRUEH,
  STELLEN_AUSSAGEN,
  MEHRDEUTIG,
  GENAUE_ZAHL,
  MITTEL_LAGE,
  SIGMA_BEDEUTUNG,
  ZEICHEN_MESSREIHE,
  QUADRAT_WARUM,
  N_MINUS_1,
  SIGMA_AUSSAGEN,
  AUSWERTEN_ORDNEN,
  BEREICH,
  VERSCHOBEN,
  ZUFAELLIG,
  ZIELSCHEIBE_ZUORDNEN,
  GAUSS_MAXIMUM,
  SYSTEMATISCH_AUSSAGEN,
  ART_ZUORDNEN,
  GAUSS_BREIT,
  MITTELN_BEIDES,
  ABHILFE_ZUORDNEN,
  GAUSS_AUSSAGEN,
  VEKTOR_WAEHLEN,
  SKALAR_VEKTOR_ZUORDNEN,
  BETRAG,
  HIN_UND_ZURUECK,
  VEKTOR_AUSSAGEN,
  REIHENFOLGE,
  ENTFERNUNG_MOEGLICH,
  ENTFERNUNG_FALSCH,
  WEG_AUSSAGEN,
  KOMPONENTEN_WARUM,
]

export const EINHEITEN_BANK: QuestionBank = { course: 'phys-einheiten', questions: QUESTIONS, retired: [] }
