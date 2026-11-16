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
  // Einheiten prüfen (Schritt 1a-2)
  { id: 'phys-mis-celsius-basis', name: 'Grad Celsius als SI-Basiseinheit', wrongText: 'Die SI-Basiseinheit der Temperatur ist das Grad Celsius.' },
  { id: 'phys-mis-abgeleitet-basis', name: 'Abgeleitete Einheiten für Basiseinheiten gehalten', wrongText: 'Newton und Joule sind SI-Basiseinheiten.' },
  { id: 'phys-mis-stoffmenge-masse', name: 'Stoffmenge und Masse verwechselt', wrongText: 'Mol und Kilogramm messen dieselbe Größe.' },
  { id: 'phys-mis-zeichen-einheit', name: 'Formelzeichen und Einheit verwechselt', wrongText: T`Das Formelzeichen $m$ und die Einheit $\mathrm{m}$ bedeuten dasselbe.` },
  { id: 'phys-mis-einheit-beweis', name: 'Passende Einheiten für einen Beweis gehalten', wrongText: 'Stimmen die Einheiten, ist die Formel richtig.' },
  { id: 'phys-mis-zahl-einheit', name: 'Zahlen in Formeln mit Einheit', wrongText: T`Zahlen wie $\frac{1}{2}$ oder $2\pi$ in einer Formel haben eine Einheit.` },
  { id: 'phys-mis-summe-einheit', name: 'Größen mit verschiedenen Einheiten addiert', wrongText: 'Eine Länge und eine Zeit darf man addieren.' },
  { id: 'phys-mis-einheit-anpassen', name: 'Falsche Einheit nachträglich passend gemacht', wrongText: 'Kommt die falsche Einheit heraus, teilt man am Ende passend.' },
  { id: 'phys-mis-zahlen-reichen', name: 'Nur auf die Zahlen geachtet', wrongText: 'Eine Formel stimmt, wenn die Zahlen richtig eingesetzt sind, egal welche Einheit herauskommt.' },
  // Temperatur (Schritt 1a-2)
  { id: 'phys-mis-null-kelvin', name: 'Null Kelvin mit dem Gefrierpunkt verwechselt', wrongText: T`$0\,\mathrm{K}$ ist der Gefrierpunkt des Wassers.` },
  { id: 'phys-mis-kelvin-negativ', name: 'Negative Kelvin-Temperaturen', wrongText: T`Es gibt Temperaturen unter $0\,\mathrm{K}$.` },
  { id: 'phys-mis-grad-kelvin', name: 'Kelvin mit Gradzeichen', wrongText: 'Kelvin schreibt man mit Gradzeichen.' },
  { id: 'phys-mis-differenz-273', name: 'Bei Temperaturänderungen 273,15 verrechnet', wrongText: T`Auch eine Temperaturänderung rechnet man mit $273{,}15$ in Kelvin um.` },
  { id: 'phys-mis-differenz-start', name: 'Änderung für abhängig von der Anfangstemperatur gehalten', wrongText: 'Wie viele Kelvin eine Änderung ist, hängt von der Anfangstemperatur ab.' },
  { id: 'phys-mis-kelvin-fahrenheit', name: 'Kelvin wie Fahrenheit umgerechnet', wrongText: T`Für Kelvin nimmt man eine Änderung in Grad Celsius mit $\frac{9}{5}$ mal.` },
  { id: 'phys-mis-celsius-verhaeltnis', name: 'Verhältnis von Celsius-Zahlen gebildet', wrongText: T`$40\,{}^\circ\mathrm{C}$ ist doppelt so warm wie $20\,{}^\circ\mathrm{C}$.` },
  { id: 'phys-mis-skalen-gemischt', name: 'Skalen in einer Rechnung gemischt', wrongText: 'In einem Bruch dürfen oben Grad Celsius und unten Kelvin stehen.' },
  { id: 'phys-mis-fahrenheit-null', name: 'Null Grad Fahrenheit als Gefrierpunkt', wrongText: T`$0\,{}^\circ\mathrm{F}$ ist der Gefrierpunkt des Wassers.` },
  { id: 'phys-mis-fahrenheit-grad', name: 'Fahrenheit-Grade so groß wie Celsius-Grade', wrongText: 'Ein Grad Fahrenheit ist so groß wie ein Grad Celsius.' },
  // Signifikante Stellen (Schritt 1b-1)
  { id: 'phys-mis-fuehrende-null', name: 'Führende Nullen für signifikant gehalten', wrongText: T`In $0{,}0305$ zählen auch die Nullen vor der $3$.` },
  { id: 'phys-mis-null-nie', name: 'Nullen nie gezählt', wrongText: 'Nullen zählen nie als signifikante Stellen.' },
  { id: 'phys-mis-endnull-egal', name: 'Nullen am Ende für bedeutungslos gehalten', wrongText: T`$2{,}5\,\mathrm{kg}$ und $2{,}500\,\mathrm{kg}$ sind gleich genaue Angaben.` },
  { id: 'phys-mis-komma-tausend', name: 'Komma als Tausendertrennzeichen gelesen', wrongText: T`$2{,}500\,\mathrm{kg}$ sind zweitausendfünfhundert Kilogramm.` },
  { id: 'phys-mis-exakt', name: 'Messwert für exakt gehalten', wrongText: T`$2{,}500\,\mathrm{kg}$ heißt: genau $2{,}5\,\mathrm{kg}$, ohne jede Abweichung.` },
  { id: 'phys-mis-nachkomma', name: 'Nachkommastellen mit Genauigkeit gleichgesetzt', wrongText: 'Je mehr Nachkommastellen, desto genauer, egal in welcher Einheit.' },
  { id: 'phys-mis-umrechnen-stellen', name: 'Umrechnen ändert die Genauigkeit', wrongText: 'Beim Umrechnen in eine kleinere Einheit kommen signifikante Stellen dazu.' },
  { id: 'phys-mis-rechner-ungenau', name: 'Rundung dem Taschenrechner zugeschrieben', wrongText: 'Man rundet, weil der Taschenrechner nicht genauer rechnen kann.' },
  { id: 'phys-mis-fest-runden', name: 'Immer auf feste Stellen gerundet', wrongText: 'In der Physik rundet man immer auf zwei oder drei Stellen.' },
  { id: 'phys-mis-genaueste', name: 'Nach der genauesten Angabe gerundet', wrongText: 'Das Ergebnis bekommt so viele Stellen wie die genaueste Angabe.' },
  { id: 'phys-mis-zu-frueh', name: 'Zwischenergebnisse gleich gerundet', wrongText: 'Zwischenergebnisse rundet man gleich auf die Stellen des Endergebnisses.' },
  { id: 'phys-mis-anzeige', name: 'Anzeige des Taschenrechners für das Ergebnis gehalten', wrongText: 'Das Ergebnis bekommt alle Ziffern, die der Taschenrechner zeigt.' },
  { id: 'phys-mis-mehrdeutig', name: 'Nullen am Ende einer ganzen Zahl für eindeutig gehalten', wrongText: T`$15\,400\,\mathrm{m}$ hat eindeutig drei signifikante Stellen.` },
  { id: 'phys-mis-stellen-streichen', name: 'Ziffern gestrichen statt gerundet', wrongText: 'Beim Runden auf drei Stellen streicht man einfach die übrigen Ziffern, auch vor dem Komma.' },
  { id: 'phys-mis-genaue-zahl', name: 'Genaue Zahlen wie Messwerte gezählt', wrongText: T`Der Faktor $\frac{1}{2}$ in einer Formel hat nur eine signifikante Stelle.` },
]
