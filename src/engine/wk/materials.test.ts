import { describe, expect, it } from 'vitest'
import { ratToNumber } from '../rational.ts'
import { E_MODULI, LIGHT_HEAVY_LIMIT, METALS, PHASE_DIAGRAM_MELTING, densityOf, meltingPointOf } from './materials.ts'

// Gegenprobe der Kennwerttabelle (Regeln §3) mit einer zweiten, unabhängigen Quelle: dem Periodensystem von PubChem (NIH),
// abgerufen am 16.11.2026 (https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/CSV), Werte wie dort: Dichte in g/cm³,
// Schmelzpunkt in Kelvin. Fängt Tippfehler in materials.ts ab und hält den Abgleich aus Schritt 1b fest.
const PUBCHEM: Readonly<Record<string, readonly [number, number]>> = {
  Mg: [1.74, 923],
  Al: [2.7, 933.437],
  Ti: [4.5, 1941],
  Zn: [7.134, 692.68],
  Sn: [7.287, 505.08],
  Cr: [7.15, 2180],
  Fe: [7.874, 1811],
  Ni: [8.912, 1728],
  Cu: [8.933, 1357.77],
  Ag: [10.501, 1234.93],
  Pb: [11.342, 600.61],
  Au: [19.282, 1337.33],
  W: [19.3, 3695],
}

describe('Werkstoffkunde: Kennwerttabelle', () => {
  it('Dichte und Schmelztemperatur wie bei PubChem (bis 1 % bzw. 1 K), Dichte auf drei Ziffern gleich (Titan dort nur zwei, Kupfer abweichend)', () => {
    expect(METALS.map((m) => m.id).sort()).toEqual(Object.keys(PUBCHEM).sort())
    for (const metal of METALS) {
      const [rho, kelvin] = PUBCHEM[metal.id]
      const table = ratToNumber(densityOf(metal))
      expect(Math.abs(table / rho - 1), metal.id).toBeLessThan(0.01)
      expect(Math.abs(metal.melt - (kelvin - 273.15)), metal.id).toBeLessThanOrEqual(1)
      // Kupfer: 8,96 (CRC, 20 °C) gegen 8,933 bei PubChem; Titan steht bei PubChem nur auf zwei Ziffern
      if (metal.id !== 'Cu') expect(Number(rho.toPrecision(metal.id === 'Ti' ? 2 : 3)), metal.id).toBe(Number(table.toPrecision(metal.id === 'Ti' ? 2 : 3)))
    }
  })

  it('ordnet die Nichteisenmetalle nach der Grenze 5 g/cm³ ein; Eisen ist ein Eisenwerkstoff', () => {
    for (const metal of METALS) {
      if (metal.id === 'Fe') {
        expect(metal.group).toBe('eisen')
        continue
      }
      expect(metal.group, metal.id).toBe(ratToNumber(densityOf(metal)) < LIGHT_HEAVY_LIMIT ? 'leicht' : 'schwer')
    }
    // Titan ist Leichtmetall (Vorlesung), aber nie in Rechnungen (Dichte zwischen 4 und 6 g/cm³)
    expect(METALS.find((m) => m.id === 'Ti')).toMatchObject({ group: 'leicht', forCalc: false })
  })

  it('nutzt in Rechnungen nur Nichteisenmetalle mit Dichte außerhalb von 4 bis 6 g/cm³, nicht Zinn', () => {
    const calc = METALS.filter((m) => m.forCalc)
    expect(calc.length).toBeGreaterThanOrEqual(6)
    for (const metal of calc) {
      const rho = ratToNumber(densityOf(metal))
      expect(rho < 4 || rho > 6, metal.id).toBe(true)
      expect(metal.group, metal.id).not.toBe('eisen')
    }
    expect(calc.some((m) => m.id === 'Sn')).toBe(false)
  })

  it('E-Moduln für den Zugversuch liegen in den Spannen der Tabellen (Stahl 200 bis 215, Aluminium 68 bis 72, Titan 105 bis 120 GPa)', () => {
    const ranges: Readonly<Record<string, readonly [number, number]>> = { stahl: [200, 215], aluminium: [68, 72], titan: [105, 120] }
    expect(Object.keys(E_MODULI).sort()).toEqual(Object.keys(ranges).sort())
    for (const [group, e] of Object.entries(E_MODULI)) {
      const [lo, hi] = ranges[group]
      expect(e, group).toBeGreaterThanOrEqual(lo)
      expect(e, group).toBeLessThanOrEqual(hi)
    }
  })

  it('Schmelztemperaturen nur für Zustandsdiagramme (Bi, Cd) wie in einer zweiten Quelle (tec-science, bis 1 K)', () => {
    const second: Readonly<Record<string, number>> = { Bi: 271, Cd: 321 }
    expect(Object.keys(PHASE_DIAGRAM_MELTING).sort()).toEqual(Object.keys(second).sort())
    for (const [symbol, melt] of Object.entries(PHASE_DIAGRAM_MELTING)) {
      expect(Math.abs(melt - second[symbol]), symbol).toBeLessThanOrEqual(1)
      expect(METALS.some((m) => m.id === symbol), symbol).toBe(false)
      expect(meltingPointOf(symbol)).toBe(melt)
    }
    expect(meltingPointOf('Cu')).toBe(1085)
  })
})
