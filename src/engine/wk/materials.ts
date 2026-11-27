import { type Rational, parseDecimal } from '../rational.ts'

// Kennwerttabelle der Werkstoffkunde (M5, docs/REGELN-WERKSTOFFKUNDE.md §3): Werte aus Tabellenwerken, nie von Folien.
// Spalten kommen mit den Schritten dazu, die sie brauchen; seit Schritt 1a Dichte und Schmelztemperatur der reinen Metalle.
//
// Quelle beider Spalten: CRC Handbook of Chemistry and Physics (Dichte des Festkörpers bei Raumtemperatur, Schmelzpunkt
// bei Normaldruck), so auch in den Infoboxen der Wikipedia-Artikel der Elemente; eingetragen am 16.11.2026 (Schritt 1a).
// Abgleich (Schritt 1b, 16.11.2026) mit dem frei zugänglichen Periodensystem von PubChem (NIH,
// https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/CSV, Spalten Density in g/cm³ und MeltingPoint in K, abgerufen
// am 16.11.2026): alle Schmelztemperaturen gleich (bis 1 K), alle Dichten auf drei Ziffern gleich außer Kupfer (PubChem
// 8,933, CRC 8,96 bei 20 °C; die App bleibt bei 8,96, der Unterschied von 0,3 % liegt weit unter der Toleranz von 1 %) und
// Titan (PubChem nur 4,5, also auf zwei Ziffern). Rechnungen nutzen nur Metalle mit Dichte außerhalb von 4 bis 6 g/cm³ und
// ohne Zinn (forCalc; weißes Zinn steht je nach Tabelle bei 7,27 oder 7,29). Gegenprobe mit der Liste von PubChem in
// materials.test.ts.

export type MetalGroup = 'eisen' | 'leicht' | 'schwer'

export type Metal = {
  // Elementsymbol, zugleich Id
  readonly id: string
  readonly name: string
  // Dichte in g/cm³, drei gültige Ziffern (Dezimalpunkt)
  readonly density: string
  // Schmelztemperatur in °C, ganze Grad
  readonly melt: number
  // Platz im Baum der Werkstoffgruppen: Eisenwerkstoff oder Nichteisenmetall (leicht bzw. schwer, Grenze 5 g/cm³)
  readonly group: MetalGroup
  // in Rechnungen mit der Dichte erlaubt (Werte sicher, Dichte nicht zwischen 4 und 6 g/cm³, §4 der Regeln)
  readonly forCalc: boolean
}

export const METALS: readonly Metal[] = [
  { id: 'Mg', name: 'Magnesium', density: '1.74', melt: 650, group: 'leicht', forCalc: true },
  { id: 'Al', name: 'Aluminium', density: '2.70', melt: 660, group: 'leicht', forCalc: true },
  { id: 'Ti', name: 'Titan', density: '4.51', melt: 1668, group: 'leicht', forCalc: false },
  { id: 'Zn', name: 'Zink', density: '7.13', melt: 420, group: 'schwer', forCalc: true },
  { id: 'Sn', name: 'Zinn', density: '7.29', melt: 232, group: 'schwer', forCalc: false },
  { id: 'Cr', name: 'Chrom', density: '7.15', melt: 1907, group: 'schwer', forCalc: false },
  { id: 'Fe', name: 'Eisen', density: '7.87', melt: 1538, group: 'eisen', forCalc: false },
  { id: 'Ni', name: 'Nickel', density: '8.91', melt: 1455, group: 'schwer', forCalc: false },
  { id: 'Cu', name: 'Kupfer', density: '8.96', melt: 1085, group: 'schwer', forCalc: true },
  { id: 'Ag', name: 'Silber', density: '10.5', melt: 962, group: 'schwer', forCalc: true },
  { id: 'Pb', name: 'Blei', density: '11.3', melt: 327, group: 'schwer', forCalc: true },
  { id: 'Au', name: 'Gold', density: '19.3', melt: 1064, group: 'schwer', forCalc: true },
  { id: 'W', name: 'Wolfram', density: '19.3', melt: 3422, group: 'schwer', forCalc: false },
]

// Grenze zwischen Leicht- und Schwermetallen wie in der Vorlesung: 5 g/cm³ = 5 kg/dm³ = 5000 kg/m³
export const LIGHT_HEAVY_LIMIT = 5

export const metalById = (id: string): Metal | undefined => METALS.find((m) => m.id === id)

// Schmelztemperaturen (°C, ganze Grad) von Metallen, die nur in Zustandsdiagrammen vorkommen (M5 Schritt 2a: Bi-Cd).
// Quelle CRC Handbook wie oben (Bi 271,4 °C, Cd 321,1 °C), eingetragen am 16.11.2026; Gegenprobe in materials.test.ts mit
// tec-science (tec-science.com/?p=2213). Der Abgleich mit PubChem und die Dichte folgen, wenn eine Sitzung PubChem abrufen
// kann; bis dahin stehen Bi und Cd nicht in METALS (also in keiner Dichte-Frage oder -Rechnung).
export const PHASE_DIAGRAM_MELTING: Readonly<Record<string, number>> = { Bi: 271, Cd: 321 }

// Schmelztemperatur eines Metalls aus einer der beiden Tabellen
export const meltingPointOf = (symbol: string): number | undefined => metalById(symbol)?.melt ?? PHASE_DIAGRAM_MELTING[symbol]

export const densityOf = (metal: Metal): Rational => parseDecimal(metal.density)!

// E-Modul in GPa für den Zugversuch (M5 Schritt 4a-1): Richtwerte je Werkstoffgruppe, mit denen Aufgaben und Kurven rechnen
// (jede Aufgabe nennt den Wert). Stahl 210 GPa (in Tabellen 200 bis 215 GPa für unlegierte Stähle; Eisen 211 GPa),
// Aluminiumlegierungen 70 GPa (reines Aluminium 68 bis 70 GPa), Titanlegierungen 110 GPa (Titan 105 bis 120 GPa). Quellen:
// Wikipedia „Young's modulus“ und „Elastic properties of the elements (data page)“, Tabelle bei codecogs.com (page/1132),
// abgerufen über eine Websuche am 27.11.2026. Gegenprobe mit den Spannen in materials.test.ts.
export const E_MODULI: Readonly<Record<'stahl' | 'aluminium' | 'titan', number>> = { stahl: 210, aluminium: 70, titan: 110 }
