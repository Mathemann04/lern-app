import { type Rational, parseDecimal } from '../rational.ts'

// Kennwerttabelle der Werkstoffkunde (M5, docs/REGELN-WERKSTOFFKUNDE.md §3): Werte aus Tabellenwerken, nie von Folien.
// Spalten kommen mit den Schritten dazu, die sie brauchen; seit Schritt 1a Dichte und Schmelztemperatur der reinen Metalle,
// seit Schritt 5a-1 Wärmeausdehnung, spezifischer Widerstand und Wärmeleitfähigkeit und weitere Werkstoffe (unten).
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
  // seit Schritt 5a-1 (Quellen unten bei PHYSICAL_SOURCES): Längenausdehnungskoeffizient α in 10⁻⁶/K bei 25 °C,
  // spezifischer elektrischer Widerstand ρ_el in Ω·mm²/m (= µΩ·m) bei 20 °C, Wärmeleitfähigkeit λ in W/(m·K) bei 300 K
  // (Dezimalpunkt, Ziffern wie in der Quelle, ρ_el auf drei gültige Ziffern)
  readonly alpha: string
  readonly rhoEl: string
  readonly lambda: string
}

export const METALS: readonly Metal[] = [
  { id: 'Mg', name: 'Magnesium', density: '1.74', melt: 650, group: 'leicht', forCalc: true, alpha: '24.8', rhoEl: '0.0439', lambda: '156' },
  { id: 'Al', name: 'Aluminium', density: '2.70', melt: 660, group: 'leicht', forCalc: true, alpha: '23.1', rhoEl: '0.0265', lambda: '237' },
  { id: 'Ti', name: 'Titan', density: '4.51', melt: 1668, group: 'leicht', forCalc: false, alpha: '8.6', rhoEl: '0.39', lambda: '21.9' },
  { id: 'Zn', name: 'Zink', density: '7.13', melt: 420, group: 'schwer', forCalc: true, alpha: '30.2', rhoEl: '0.0590', lambda: '116' },
  { id: 'Sn', name: 'Zinn', density: '7.29', melt: 232, group: 'schwer', forCalc: false, alpha: '22.0', rhoEl: '0.115', lambda: '66.8' },
  { id: 'Cr', name: 'Chrom', density: '7.15', melt: 1907, group: 'schwer', forCalc: false, alpha: '4.9', rhoEl: '0.126', lambda: '93.9' },
  { id: 'Fe', name: 'Eisen', density: '7.87', melt: 1538, group: 'eisen', forCalc: false, alpha: '11.8', rhoEl: '0.0961', lambda: '80.4' },
  { id: 'Ni', name: 'Nickel', density: '8.91', melt: 1455, group: 'schwer', forCalc: false, alpha: '13.4', rhoEl: '0.0693', lambda: '90.9' },
  { id: 'Cu', name: 'Kupfer', density: '8.96', melt: 1085, group: 'schwer', forCalc: true, alpha: '16.5', rhoEl: '0.0168', lambda: '401' },
  { id: 'Ag', name: 'Silber', density: '10.5', melt: 962, group: 'schwer', forCalc: true, alpha: '18.9', rhoEl: '0.0159', lambda: '429' },
  { id: 'Pb', name: 'Blei', density: '11.3', melt: 327, group: 'schwer', forCalc: true, alpha: '28.9', rhoEl: '0.208', lambda: '35.3' },
  { id: 'Au', name: 'Gold', density: '19.3', melt: 1064, group: 'schwer', forCalc: true, alpha: '14.2', rhoEl: '0.0221', lambda: '318' },
  { id: 'W', name: 'Wolfram', density: '19.3', melt: 3422, group: 'schwer', forCalc: false, alpha: '4.5', rhoEl: '0.0528', lambda: '173' },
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

// ---------------------------------------------------------------- Physikalische Kennwerte (Schritt 5a-1)
//
// Quellen der Spalten alpha, rhoEl und lambda der Metalle (PHYSICAL_SOURCES): die Datenseiten der Wikipedia zu den Elementen,
// jeweils die Zeile des CRC Handbook of Chemistry and Physics, abgerufen am 05.12.2026:
// - α bei 25 °C: „Thermal expansivities of the elements“ (en.wikipedia.org/wiki/Thermal_expansivities_of_the_elements)
// - ρ_el bei 20 °C: „Electrical resistivities of the elements (data page)“; Titan dort ohne Temperatur 39 · 10⁻⁸ Ω·m
//   (andere Tabellen nennen 0,42 bis 0,43 Ω·mm²/m; Titan kommt deshalb nur in Reihenfolgen vor, nie in Rechnungen)
// - λ bei 300 K: „Thermal conductivities of the elements“
// Gegenprobe mit einer zweiten, unabhängigen Quelle (Engineering ToolBox) in materials.test.ts. Die Folien weichen bei einigen
// Werten ab (WERKSTOFFKUNDE.md, Kapitel 2 „Unklar“: ρ_el von PP, Ti, Fe; λ von Al₂O₃ und PE): Es gilt diese Tabelle (Regeln §3).
// Alle Reihenfolgen der Vorlesung stimmen mit ihr: Dichte Cu > Fe > Ti > Al > Mg, α Mg > Al > Cu > Fe > Ti, elektrische und
// Wärmeleitfähigkeit Cu > Al > Mg > Fe > Ti (Test in materials.test.ts).
export const PHYSICAL_SOURCES = 'CRC Handbook über die Datenseiten der Wikipedia zu den Elementen, abgerufen am 05.12.2026'

export const alphaOf = (m: { readonly alpha?: string }): number | null => (m.alpha === undefined ? null : Number(m.alpha))
export const lambdaOf = (m: { readonly lambda?: string }): number | null => (m.lambda === undefined ? null : Number(m.lambda))
// spezifischer Widerstand als exakter Dezimalbruch (für Rechnungen) und elektrische Leitfähigkeit κ = 1/ρ_el in MS/m
// (= m/(Ω·mm²)); 1 Ω·mm²/m = 10⁻⁶ Ω·m
export const rhoElOf = (metal: Metal): Rational => parseDecimal(metal.rhoEl)!
export const kappaOf = (metal: Metal): number => 1 / Number(metal.rhoEl)

// Werkstoffe, die keine reinen Metalle sind: Kunststoffe, Keramik, Glas, Holz und zwei Eisenlegierungen. Ihre Werte hängen von
// der Sorte ab; die App nennt sie „typisch“ oder „etwa“ und fragt nur Unterschiede ab, die über die ganze Spanne gelten
// (z. B. Kunststoff dehnt sich etwa zehnmal so stark wie Metall). Quelle: Engineering ToolBox (engineeringtoolbox.com), Seiten
// „Linear Thermal Expansion Coefficients of Materials“, „Thermal Conductivity of Common Materials“, „Solids - Densities“,
// „Thermal Conductivity of Metals and Alloys“ (Edelstahl 304 bei 20 °C), abgerufen am 05.12.2026. Der typische Wert ist der Wert
// der Quelle oder die Mitte ihrer Spanne (range). Kunststoffe, Keramik und Glas sind elektrische Isolatoren: Ihr spezifischer
// Widerstand liegt viele Zehnerpotenzen über dem der Metalle; eine Zahl nennt die App dafür nicht (die Quellen streuen stark).
export type OtherGroup = 'kunststoff' | 'keramik' | 'glas' | 'holz' | 'stahl'

export type OtherMaterial = {
  readonly id: string
  readonly name: string
  // kurzer Name für Bilder
  readonly short: string
  readonly group: OtherGroup
  // Dichte in g/cm³, α in 10⁻⁶/K, λ in W/(m·K), typische Werte (Dezimalpunkt); fehlt ein Wert, fragt die App ihn nicht ab
  readonly density?: string
  readonly alpha?: string
  readonly lambda?: string
  // Spannen der Quelle, wo sie eine nennt
  readonly range?: { readonly density?: readonly [number, number]; readonly alpha?: readonly [number, number]; readonly lambda?: readonly [number, number] }
  readonly insulator: boolean
}

export const OTHER_MATERIALS: readonly OtherMaterial[] = [
  { id: 'pe', name: 'Polyethylen (PE-HD)', short: 'PE-HD', group: 'kunststoff', density: '0.96', alpha: '150', lambda: '0.45', range: { alpha: [108, 200], lambda: [0.42, 0.51] }, insulator: true },
  { id: 'pp', name: 'Polypropylen (PP)', short: 'PP', group: 'kunststoff', density: '0.91', alpha: '80', lambda: '0.2', range: { density: [0.91, 0.94], alpha: [72, 90], lambda: [0.1, 0.22] }, insulator: true },
  { id: 'pa', name: 'Polyamid (PA 6)', short: 'PA 6', group: 'kunststoff', density: '1.14', alpha: '85', lambda: '0.25', range: { density: [1.12, 1.17] }, insulator: true },
  { id: 'pvc', name: 'PVC', short: 'PVC', group: 'kunststoff', density: '1.40', alpha: '80', lambda: '0.19', range: { density: [1.39, 1.42], alpha: [54, 110] }, insulator: true },
  { id: 'al2o3', name: 'Aluminiumoxid-Keramik', short: 'Aluminiumoxid', group: 'keramik', density: '3.95', alpha: '8.1', lambda: '30', range: { density: [3.95, 4.1], lambda: [26, 36] }, insulator: true },
  { id: 'glas', name: 'Fensterglas', short: 'Fensterglas', group: 'glas', density: '2.5', alpha: '9.0', lambda: '1.0', range: { density: [2.4, 2.8], lambda: [0.96, 1.05] }, insulator: true },
  { id: 'holz', name: 'Nadelholz (quer zur Faser)', short: 'Nadelholz', group: 'holz', lambda: '0.12', range: { lambda: [0.12, 0.15] }, insulator: true },
  { id: 'edelstahl', name: 'Edelstahl (X5CrNi18-10)', short: 'Edelstahl', group: 'stahl', alpha: '17.3', lambda: '14.4', insulator: false },
  { id: 'invar', name: 'Invar (FeNi36)', short: 'Invar', group: 'stahl', alpha: '1.5', insulator: false },
]

export const otherMaterialById = (id: string): OtherMaterial | undefined => OTHER_MATERIALS.find((m) => m.id === id)

// Dichte von Wasser bei Raumtemperatur (knapp 1 g/cm³): Was leichter ist, schwimmt
export const WATER_DENSITY = 1
