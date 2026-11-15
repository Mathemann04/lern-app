import type { Card } from './cards.ts'

// Lernkarten der Physik (M10), ein Ordner je Tätigkeit; seit Schritt 1a „Einheiten und Messwerte“. Beispiele sind
// Rechnungen des Baukastens (Rechenart, Stufe, Startwert, Umrechnung bzw. Situation); den Rechenweg rechnet die Engine
// (phys/engine.ts, physCardExample). Jeder typische Fehler und jeder Denkfehler der Aufgaben steht auf einer Karte.

const T = String.raw
const COURSE = 'phys-einheiten'

export const PHYS_CARD_LIST: readonly Card[] = [
  {
    id: 'phys-umrechnen',
    topic: COURSE,
    title: 'Einheiten umrechnen: Faktoren mit dem Wert 1',
    level: 1,
    rules: [],
    formulas: [T`\frac{1000\,\mathrm{m}}{1\,\mathrm{km}} = 1`, T`72\,\mathrm{\frac{km}{h}} \cdot \frac{1000\,\mathrm{m}}{1\,\mathrm{km}} \cdot \frac{1\,\mathrm{h}}{3600\,\mathrm{s}} = 20\,\mathrm{\frac{m}{s}}`],
    memo: T`Schreibe eine Gleichheit wie $1\,\mathrm{km} = 1000\,\mathrm{m}$ als Bruch. Er hat den Wert 1 und ändert die Größe nicht. Drehe ihn so, dass die alte Einheit auf der anderen Seite des Bruchstrichs steht als in der Größe: Dann kürzt sie sich weg. Jeder Teil einer zusammengesetzten Einheit bekommt seinen eigenen Faktor.`,
    note: T`Merke: $1\,\mathrm{m/s} = 3{,}6\,\mathrm{km/h}$. Von $\mathrm{km/h}$ nach $\mathrm{m/s}$ wird die Zahl kleiner. Vergleichen lassen sich zwei Größen erst in derselben Einheit.`,
    when: 'Immer, wenn eine Größe in einer anderen Einheit gebraucht wird, vor allem vor dem Einsetzen in eine Formel (SI-Einheiten).',
    examples: [{ phys: { course: COURSE, kind: 'umrechnen', level: 1, seed: 1, sub: 'kmh-ms' } }, { phys: { course: COURSE, kind: 'umrechnen', level: 1, seed: 2, sub: 'mi-m' } }],
    errors: ['phys-faktor-falsch-herum', 'phys-faktor-vergessen', 'phys-vorsatz-falsch', 'phys-mis-faktor-zahl', 'phys-mis-faktor-egal', 'phys-mis-kmh-mal', 'phys-mis-teil-umgerechnet', 'phys-mis-zahl-ohne-einheit'],
  },
  {
    id: 'phys-zeit-winkel',
    topic: COURSE,
    title: 'Zeit und Winkel: 60 und $2\\pi$',
    level: 1,
    rules: [],
    formulas: [T`1\,\mathrm{h} = 60\,\mathrm{min} = 3600\,\mathrm{s}`, T`1\,\mathrm{U} = 2\pi\,\mathrm{rad} = 360^\circ`],
    memo: T`Zeit zählt in Sechzigern: Eine Stunde hat 60 Minuten, eine Minute 60 Sekunden, eine Stunde also 3600 Sekunden. Eine Umdrehung ist der ganze Kreis: $2\pi$ Radiant oder $360^\circ$.`,
    note: T`Nach dem Komma stehen Bruchteile einer Stunde, keine Minuten: $0{,}3\,\mathrm{h} = 18\,\mathrm{min}$. Drehzahlen in $\mathrm{U/min}$ werden für Formeln in $\mathrm{rad/s}$ umgerechnet; $\mathrm{rad/s}$ ist dasselbe wie $\mathrm{1/s}$.`,
    when: 'Bei Zeiten in Stunden oder Minuten und bei Drehzahlen.',
    examples: [{ phys: { course: COURSE, kind: 'umrechnen', level: 1, seed: 3, sub: 'h-s' } }, { phys: { course: COURSE, kind: 'umrechnen', level: 2, seed: 4, sub: 'upm-rads' } }],
    errors: ['phys-zwischeneinheit', 'phys-zeit-dezimal', 'phys-2pi-vergessen', 'phys-grad-statt-rad', 'phys-mis-zeit-dezimal', 'phys-mis-u-rad'],
  },
  {
    id: 'phys-potenz-einheiten',
    topic: COURSE,
    title: 'Flächen, Volumen und quadrierte Zeit',
    level: 2,
    rules: [],
    formulas: [T`1\,\mathrm{m^2} = (100\,\mathrm{cm})^2 = 10^{4}\,\mathrm{cm^2}`, T`1\,\mathrm{m^3} = 10^{6}\,\mathrm{cm^3} = 1000\,\mathrm{L}`, T`1\,\mathrm{\frac{km}{h^2}} = \frac{1000}{3600^2}\,\mathrm{\frac{m}{s^2}}`],
    memo: T`Steht eine Einheit in einer Potenz wie $\mathrm{cm^2}$, $\mathrm{cm^3}$ oder $\mathrm{h^2}$, kommt ihr Faktor in dieselbe Potenz, Zahl und Einheit. Nur so kürzt sich die alte Einheit ganz weg.`,
    note: T`Ein Liter ist ein Kubikdezimeter: $1\,\mathrm{L} = 1\,\mathrm{dm^3} = 1000\,\mathrm{cm^3}$.`,
    when: T`Bei Flächen, Volumen, Dichten, Beschleunigungen in $\mathrm{km/h^2}$ und Winkelbeschleunigungen in $\mathrm{U/min^2}$.`,
    examples: [{ phys: { course: COURSE, kind: 'umrechnen', level: 2, seed: 5, sub: 'cm2-m2' } }, { phys: { course: COURSE, kind: 'umrechnen', level: 3, seed: 6, sub: 'kmh2-ms2' } }],
    errors: ['phys-faktor-nicht-potenziert', 'phys-liter', 'phys-mis-flaeche-linear', 'phys-mis-liter', 'phys-mis-quadrat-zeit'],
  },
  {
    id: 'phys-vorsaetze',
    topic: COURSE,
    title: 'Vorsätze',
    level: 1,
    rules: [],
    formulas: [T`\mathrm{k} = 10^{3},\quad \mathrm{M} = 10^{6},\quad \mathrm{G} = 10^{9}`, T`\mathrm{c} = 10^{-2},\quad \mathrm{m} = 10^{-3},\quad \mu = 10^{-6},\quad \mathrm{n} = 10^{-9}`],
    memo: T`Ein Vorsatz steht für eine Zehnerpotenz: Vielfache (Kilo, Mega, Giga) mit positiver, Bruchteile (Zenti, Milli, Mikro, Nano) mit negativer Hochzahl. Zum Umrechnen ersetzt man den Vorsatz durch seine Zehnerpotenz; zu einem anderen Vorsatz geht es über die Einheit ohne Vorsatz.`,
    note: T`Groß und klein zählt: M ist Mega, m ist Milli. Kleinere Einheit, größere Zahl. Passend ist meist der Vorsatz, bei dem die Zahl zwischen 1 und 1000 liegt.`,
    when: 'Bei jeder Größe mit Vorsatz, vor allem vor dem Einsetzen in eine Formel.',
    examples: [{ phys: { course: COURSE, kind: 'vorsatz-potenz', level: 1, seed: 7, sub: 'licht' } }, { phys: { course: COURSE, kind: 'vorsatz-wechsel', level: 2, seed: 8, sub: 'kraftwerk' } }],
    errors: ['phys-vorsatz-vorzeichen', 'phys-vorsatz-nachbar', 'phys-gross-klein', 'phys-vorsatz-richtung', 'phys-mis-mikro-milli', 'phys-mis-vorzeichen', 'phys-mis-gross-klein'],
  },
  {
    id: 'phys-zehnerpotenzen',
    topic: COURSE,
    title: 'Rechnen mit Zehnerpotenzen',
    level: 3,
    rules: [],
    formulas: [T`10^{a} \cdot 10^{b} = 10^{a + b}`, T`\frac{10^{a}}{10^{b}} = 10^{a - b}`],
    memo: T`Vor dem Einsetzen in eine Formel ersetzt man jeden Vorsatz durch seine Zehnerpotenz. Dann rechnet man Zahlen und Zehnerpotenzen getrennt: beim Malnehmen die Hochzahlen addieren, beim Teilen die des Nenners abziehen. Zum Schluss wählt man einen passenden Vorsatz.`,
    note: T`Massen kommen in Kilogramm in die Formel: $250\,\mathrm{g} = 0{,}25\,\mathrm{kg}$, $800\,\mathrm{mg} = 8 \cdot 10^{-4}\,\mathrm{kg}$.`,
    when: 'Wenn Größen mit Vorsätzen in eine Formel eingesetzt werden.',
    examples: [{ phys: { course: COURSE, kind: 'vorsatz-formel', level: 3, seed: 9, sub: 'leistung' } }, { phys: { course: COURSE, kind: 'vorsatz-formel', level: 3, seed: 10, sub: 'frequenz' } }],
    errors: ['phys-potenz-addiert', 'phys-vorsatz-nicht-umgerechnet', 'phys-mis-potenz-teilen', 'phys-mis-vorsatz-weglassen', 'phys-mis-kg-gramm'],
  },
]
