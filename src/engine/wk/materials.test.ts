import { describe, expect, it } from 'vitest'
import { ratToNumber } from '../rational.ts'
import { E_MODULI, LIGHT_HEAVY_LIMIT, METALS, OTHER_MATERIALS, PHASE_DIAGRAM_MELTING, WATER_DENSITY, densityOf, kappaOf, meltingPointOf, metalById } from './materials.ts'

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

// Gegenprobe der Spalten aus Schritt 5a-1 mit einer zweiten, unabhängigen Quelle: Engineering ToolBox, abgerufen am 05.12.2026
// (Seiten „Linear Thermal Expansion Coefficients of Materials“, „Resistivity and Conductivity“, „Thermal Conductivity of Metals
// and Alloys“, dort bei 0 °C). α als Spanne in 10⁻⁶/K, ρ_el in 10⁻⁸ Ω·m, λ in W/(m·K). Chrom fehlt bei α: Die Tabellen streuen dort
// (4,9 gegen 6 bis 7); Chrom kommt deshalb in keiner Frage zur Wärmeausdehnung vor.
const TOOLBOX: Readonly<Record<string, { readonly alpha?: readonly [number, number]; readonly rho: number; readonly lambda: number }>> = {
  Mg: { alpha: [25, 26.9], rho: 4.45, lambda: 157 },
  Al: { alpha: [23, 23], rho: 2.65, lambda: 236 },
  Ti: { alpha: [8.5, 9], rho: 43, lambda: 22.4 },
  Zn: { alpha: [30, 35], rho: 5.92, lambda: 122 },
  Sn: { alpha: [20, 23], rho: 11.0, lambda: 68.2 },
  Cr: { rho: 13, lambda: 94.8 },
  Fe: { alpha: [12, 12], rho: 9.71, lambda: 83.5 },
  Ni: { alpha: [13, 13], rho: 6.85, lambda: 94 },
  Cu: { alpha: [16, 16.7], rho: 1.724, lambda: 401 },
  Ag: { alpha: [19, 19.7], rho: 1.59, lambda: 428 },
  Pb: { alpha: [29, 29], rho: 20.6, lambda: 35.5 },
  Au: { alpha: [14.2, 14.2], rho: 2.24, lambda: 318 },
  W: { alpha: [4.5, 4.5], rho: 5.65, lambda: 182 },
}
const near = (value: number, [lo, hi]: readonly [number, number], tol: number) => value >= lo * (1 - tol) && value <= hi * (1 + tol)

describe('Werkstoffkunde: physikalische Kennwerte (Schritt 5a-1)', () => {
  it('α, ρ_el und λ der Metalle wie bei der Engineering ToolBox (α bis 5 % neben der Spanne, ρ_el und λ bis 12 %)', () => {
    expect(METALS.map((m) => m.id).sort()).toEqual(Object.keys(TOOLBOX).sort())
    for (const metal of METALS) {
      const second = TOOLBOX[metal.id]
      if (second.alpha) expect(near(Number(metal.alpha), second.alpha, 0.05), `${metal.id}: α ${metal.alpha}`).toBe(true)
      // 10⁻⁸ Ω·m = 0,01 Ω·mm²/m
      expect(near(Number(metal.rhoEl), [second.rho / 100, second.rho / 100], 0.12), `${metal.id}: ρ_el ${metal.rhoEl}`).toBe(true)
      expect(near(Number(metal.lambda), [second.lambda, second.lambda], 0.12), `${metal.id}: λ ${metal.lambda}`).toBe(true)
    }
  })

  it('Reihenfolgen der Vorlesung stimmen mit der Tabelle', () => {
    const order = (ids: readonly string[], value: (id: string) => number) => {
      for (let i = 1; i < ids.length; i++) expect(value(ids[i - 1]), `${ids[i - 1]} vor ${ids[i]}`).toBeGreaterThan(value(ids[i]))
    }
    const metal = (id: string) => metalById(id)!
    order(['Cu', 'Fe', 'Ti', 'Al', 'Mg'], (id) => Number(metal(id).density))
    order(['Mg', 'Al', 'Cu', 'Fe', 'Ti'], (id) => Number(metal(id).alpha))
    order(['Cu', 'Al', 'Mg', 'Fe', 'Ti'], (id) => kappaOf(metal(id)))
    order(['Cu', 'Al', 'Mg', 'Fe', 'Ti'], (id) => Number(metal(id).lambda))
  })

  it('weitere Werkstoffe: typischer Wert in der Spanne, Kunststoffe dehnen sich stärker als jedes Metall, PE und PP schwimmen, PA und PVC sinken', () => {
    for (const m of OTHER_MATERIALS) {
      for (const key of ['density', 'alpha', 'lambda'] as const) {
        const range = m.range?.[key]
        if (range) expect(near(Number(m[key]), range, 0), `${m.id}: ${key}`).toBe(true)
      }
      expect(m.insulator, m.id).toBe(m.group !== 'stahl')
    }
    const plastics = OTHER_MATERIALS.filter((m) => m.group === 'kunststoff')
    const maxMetal = Math.max(...METALS.map((m) => Number(m.alpha)))
    for (const p of plastics) expect(Math.min(...(p.range?.alpha ?? [Number(p.alpha)])), p.id).toBeGreaterThan(maxMetal * 1.5)
    const density = (id: string) => Number(OTHER_MATERIALS.find((m) => m.id === id)!.density)
    expect(density('pe')).toBeLessThan(WATER_DENSITY)
    expect(density('pp')).toBeLessThan(WATER_DENSITY)
    expect(density('pa')).toBeGreaterThan(WATER_DENSITY)
    expect(density('pvc')).toBeGreaterThan(WATER_DENSITY)
    // Edelstahl leitet Wärme viel schlechter als Eisen (Denkfehler der Vorlesung)
    expect(Number(OTHER_MATERIALS.find((m) => m.id === 'edelstahl')!.lambda) * 4).toBeLessThan(Number(metalById('Fe')!.lambda))
  })
})
