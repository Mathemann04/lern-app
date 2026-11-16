import { type Rational, parseDecimal } from '../rational.ts'

// Kennwerttabelle der Werkstoffkunde (M5, docs/REGELN-WERKSTOFFKUNDE.md §3): Werte aus Tabellenwerken, nie von Folien.
// Spalten kommen mit den Schritten dazu, die sie brauchen; seit Schritt 1a Dichte und Schmelztemperatur der reinen Metalle.
//
// Quelle beider Spalten: CRC Handbook of Chemistry and Physics (Dichte des Festkörpers bei Raumtemperatur, Schmelzpunkt
// bei Normaldruck), so auch in den Infoboxen der Wikipedia-Artikel der Elemente. Eingetragen am 16.11.2026 von der
// automatischen Sitzung der Spur D ohne Abruf: Webzugriff war dort gesperrt. Der Abgleich mit dem Tabellenwerk steht aus
// (docs/PLAN-M5.md, Schritt 1b); bis dahin nutzen Rechnungen nur Metalle, deren Werte in allen gängigen Tabellen auf
// drei Ziffern gleich sind (forCalc), Zinn nicht (weißes Zinn steht je nach Tabelle bei 7,27 oder 7,29).
// Gegenprobe mit einer zweiten, getrennt eingetragenen Liste in materials.test.ts.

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

export const densityOf = (metal: Metal): Rational => parseDecimal(metal.density)!
