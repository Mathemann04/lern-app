import type { MisconceptionName } from '../../quiz/types.ts'

// Typische Denkfehler der Tätigkeit „Einheiten und Messwerte“ (M10): Name und falsche Aussage (klein, für Fehlerstatistik
// und Lernkarten). Die Erklärungen stehen in einheitenWhy.ts und laden erst mit den Fragen. Vorsilbe „phys-mis-“.

const T = String.raw

export const EINHEITEN_MISCONCEPTIONS: readonly MisconceptionName[] = [
  { id: 'phys-mis-faktor-zahl', name: 'Umrechnungsfaktor hat den Wert der Zahl darin', wrongText: T`Der Faktor $\frac{1000\,\mathrm{m}}{1\,\mathrm{km}}$ hat den Wert 1000.` },
  { id: 'phys-mis-faktor-egal', name: 'Richtung des Faktors egal', wrongText: 'Wie herum ein Umrechnungsfaktor steht, ist egal; Hauptsache, die Zahl stimmt.' },
  { id: 'phys-mis-kmh-mal', name: 'Von km/h nach m/s mal 3,6', wrongText: T`Von $\mathrm{km/h}$ nach $\mathrm{m/s}$ nimmt man mal 3,6.` },
  { id: 'phys-mis-teil-umgerechnet', name: 'Nur einen Teil der Einheit umgerechnet', wrongText: 'Bei einer zusammengesetzten Einheit genügt es, einen Teil umzurechnen.' },
  { id: 'phys-mis-zeit-dezimal', name: 'Zeit wie im Zehnersystem', wrongText: T`$0{,}3\,\mathrm{h}$ sind 30 Minuten.` },
  { id: 'phys-mis-flaeche-linear', name: 'Fläche mit dem Faktor der Länge', wrongText: 'Für Flächen und Volumen gilt derselbe Faktor wie für Längen.' },
  { id: 'phys-mis-liter', name: 'Liter mit Kubikmeter oder Kubikzentimeter verwechselt', wrongText: T`Ein Liter ist ein Kubikmeter.` },
  { id: 'phys-mis-u-rad', name: 'Umdrehung und Radiant verwechselt', wrongText: 'Eine Umdrehung ist ein Radiant.' },
  { id: 'phys-mis-quadrat-zeit', name: 'Quadrierte Zeit nur einmal umgerechnet', wrongText: T`Bei $\mathrm{km/h^2}$ rechnet man die Stunde nur einmal in Sekunden um.` },
  { id: 'phys-mis-zahl-ohne-einheit', name: 'Zahlen ohne Einheit verglichen', wrongText: 'Die größere Zahl gehört zur größeren Größe, egal in welcher Einheit.' },
  { id: 'phys-mis-mikro-milli', name: 'Mikro mit Milli verwechselt', wrongText: T`Der Vorsatz µ (Mikro) steht für $10^{-3}$.` },
  { id: 'phys-mis-vorzeichen', name: 'Kleine Vorsätze mit positiver Hochzahl', wrongText: 'Vorsätze für kleine Teile wie Milli oder Nano haben eine positive Hochzahl.' },
  { id: 'phys-mis-gross-klein', name: 'Groß und klein bei Vorsätzen egal', wrongText: 'Bei Vorsätzen spielt die Groß- und Kleinschreibung keine Rolle.' },
  { id: 'phys-mis-potenz-teilen', name: 'Hochzahlen beim Teilen addiert', wrongText: 'Beim Teilen von Zehnerpotenzen werden die Hochzahlen addiert.' },
  { id: 'phys-mis-vorsatz-weglassen', name: 'Vorsätze beim Rechnen weggelassen', wrongText: 'Vorsätze darf man beim Einsetzen weglassen und am Ende wieder dranschreiben.' },
  { id: 'phys-mis-kg-gramm', name: 'Gramm als SI-Einheit der Masse', wrongText: 'Die SI-Einheit der Masse ist das Gramm.' },
]
