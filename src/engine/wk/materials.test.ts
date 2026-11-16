import { describe, expect, it } from 'vitest'
import { ratToNumber } from '../rational.ts'
import { LIGHT_HEAVY_LIMIT, METALS, densityOf } from './materials.ts'

// Gegenprobe der Kennwerttabelle (Regeln §3): eine zweite, getrennt eingetragene Liste (Dichte in kg/m³ bei
// Raumtemperatur, Schmelzpunkt in °C, gerundet wie in gängigen Tabellenwerken). Sie fängt Tippfehler in materials.ts ab.
const SECOND_LIST: Readonly<Record<string, readonly [number, number]>> = {
  Mg: [1738, 650],
  Al: [2699, 660.3],
  Ti: [4506, 1668],
  Zn: [7134, 419.5],
  Sn: [7287, 231.9],
  Cr: [7150, 1907],
  Fe: [7874, 1538],
  Ni: [8908, 1455],
  Cu: [8960, 1084.6],
  Ag: [10490, 961.8],
  Pb: [11340, 327.5],
  Au: [19300, 1064.2],
  W: [19250, 3422],
}

describe('Werkstoffkunde: Kennwerttabelle', () => {
  it('Dichte und Schmelztemperatur wie in der zweiten Liste (bis 1 % bzw. 1 K)', () => {
    expect(METALS.map((m) => m.id).sort()).toEqual(Object.keys(SECOND_LIST).sort())
    for (const metal of METALS) {
      const [rho, melt] = SECOND_LIST[metal.id]
      expect(Math.abs(ratToNumber(densityOf(metal)) * 1000 / rho - 1), metal.id).toBeLessThan(0.01)
      expect(Math.abs(metal.melt - melt), metal.id).toBeLessThanOrEqual(1)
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
})
