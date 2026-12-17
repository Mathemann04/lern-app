import { METALS, type OtherGroup, OTHER_MATERIALS, WATER_DENSITY, kappaOf } from './materials.ts'

const T = String.raw

// Bild „Kennwert-Balken“ (M5 Schritt 5a-1, docs/PLAN-M5.md „Eigenschaften und Kennwerte“): Werkstoffe als waagrechte Balken einer
// physikalischen Größe aus der Kennwerttabelle (materials.ts), größter Wert oben. Id „wk-kw:<Größe>,<Werkstoff>,…[,wasser]“:
// - Größe: dichte (g/cm³), ausdehnung (α in 10⁻⁶/K), leitfaehigkeit (κ = 1/ρ_el in MS/m), waerme (λ in W/(m·K))
// - Werkstoff: Elementsymbol der Tabelle (Cu, Al …) oder Id eines weiteren Werkstoffs (pe, pp, pa, pvc, al2o3, glas, holz,
//   edelstahl, invar); zwei bis acht, jeder höchstens einmal, mit Wert für die Größe. Bei der Leitfähigkeit sind Isolatoren
//   erlaubt: Sie leiten um viele Zehnerpotenzen schlechter, ihr Balken bleibt leer mit dem Wort „Isolator“.
// - „wasser“ (nur bei der Dichte): gestrichelte Linie bei 1 g/cm³ (was leichter ist, schwimmt)
// Werte der weiteren Werkstoffe sind typisch („etwa“), je nach Sorte verschieden. Die Achse beginnt immer bei null, damit die
// Längen der Balken die Verhältnisse zeigen (Kunststoff dehnt sich etwa zehnmal so stark wie Metall).

export type PropertyQuantity = 'dichte' | 'ausdehnung' | 'leitfaehigkeit' | 'waerme'
export const PROPERTY_QUANTITIES: readonly PropertyQuantity[] = ['dichte', 'ausdehnung', 'leitfaehigkeit', 'waerme']

export type BarClass = 'metall' | OtherGroup

export type PropertyBar = {
  readonly id: string
  readonly name: string
  // Wert in der Einheit der Größe; null bei einem Isolator (nur Leitfähigkeit)
  readonly value: number | null
  // Wert mit Komma, bei weiteren Werkstoffen mit „etwa“; „Isolator“
  readonly text: string
  readonly typical: boolean
  readonly cls: BarClass
}

export type PropertyFigure = {
  readonly kind: 'property'
  readonly id: string
  readonly caption: string
  readonly description: string
  readonly quantity: PropertyQuantity
  // Einheit als Text für die Achse
  readonly unit: string
  // Achse von 0 bis max mit Strichen bei ticks
  readonly max: number
  readonly ticks: readonly number[]
  // von oben nach unten, größter Wert zuerst
  readonly bars: readonly PropertyBar[]
  // Wasser zum Vergleich (nur Dichte), sonst null
  readonly water: number | null
}

const QUANTITY: Readonly<Record<PropertyQuantity, { readonly name: string; readonly unit: string; readonly latex: string }>> = {
  dichte: { name: 'Dichte', unit: 'g/cm³', latex: T`Dichte $\rho$ in $\mathrm{g/cm^3}$` },
  ausdehnung: { name: 'Längenausdehnungskoeffizient', unit: '10⁻⁶/K', latex: T`Längenausdehnungskoeffizient $\alpha$ in $10^{-6}/\mathrm{K}$` },
  leitfaehigkeit: { name: 'elektrische Leitfähigkeit', unit: 'MS/m', latex: T`Elektrische Leitfähigkeit $\kappa = 1/\rho_\text{el}$ in $\mathrm{MS/m} = \mathrm{m/(\Omega\,mm^2)}$` },
  waerme: { name: 'Wärmeleitfähigkeit', unit: 'W/(m·K)', latex: T`Wärmeleitfähigkeit $\lambda$ in $\mathrm{W/(m\,K)}$` },
}

export const MAX_BARS = 8

// Zahl mit drei gültigen Ziffern und Komma (59,52 → 59,5; 401 → 401; 0,45 → 0,45)
export const deNumber = (x: number) => String(Number(x.toPrecision(3))).replace('.', ',')

type Entry = { readonly value: number | null; readonly name: string; readonly typical: boolean; readonly cls: BarClass }

function entryOf(quantity: PropertyQuantity, token: string): Entry | null {
  const metal = METALS.find((m) => m.id === token)
  if (metal) {
    const value = quantity === 'dichte' ? Number(metal.density) : quantity === 'ausdehnung' ? Number(metal.alpha) : quantity === 'waerme' ? Number(metal.lambda) : kappaOf(metal)
    return { value, name: metal.name, typical: false, cls: 'metall' }
  }
  const other = OTHER_MATERIALS.find((m) => m.id === token)
  if (!other) return null
  if (quantity === 'leitfaehigkeit') return other.insulator ? { value: null, name: other.short, typical: true, cls: other.group } : null
  const raw = quantity === 'dichte' ? other.density : quantity === 'ausdehnung' ? other.alpha : other.lambda
  return raw === undefined ? null : { value: Number(raw), name: other.short, typical: true, cls: other.group }
}

// runde Obergrenze der Achse (1, 2, 2,5, 5 mal Zehnerpotenz) und vier bis fünf Striche
function axisOf(top: number): { max: number; ticks: number[] } {
  const exp = 10 ** Math.floor(Math.log10(top))
  const max = [1, 2, 2.5, 5, 10].map((f) => f * exp).find((m) => m >= top * 1.0001) ?? 10 * exp
  const step = max / (max / exp === 2.5 || max / exp === 5 ? 5 : 4)
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => Number((i * step).toPrecision(6)))
  return { max, ticks }
}

export function propertyFigure(id: string, args: readonly string[]): PropertyFigure | null {
  const [quantity, ...rest] = args
  if (!PROPERTY_QUANTITIES.includes(quantity as PropertyQuantity)) return null
  const q = quantity as PropertyQuantity
  let water = false
  const bars: PropertyBar[] = []
  for (const token of rest) {
    if (token === 'wasser') {
      if (q !== 'dichte' || water) return null
      water = true
      continue
    }
    if (bars.some((b) => b.id === token)) return null
    const entry = entryOf(q, token)
    if (!entry) return null
    const text = entry.value === null ? 'Isolator' : `${entry.typical ? 'etwa ' : ''}${deNumber(entry.value)}`
    bars.push({ id: token, name: entry.name, value: entry.value, text, typical: entry.typical, cls: entry.cls })
  }
  if (bars.length < 2 || bars.length > MAX_BARS) return null
  const conductors = bars.filter((b) => b.value !== null)
  if (conductors.length === 0) return null
  bars.sort((a, b) => (b.value ?? -1) - (a.value ?? -1))
  const top = Math.max(...conductors.map((b) => b.value!), water ? WATER_DENSITY : 0)
  const { max, ticks } = axisOf(top)
  const info = QUANTITY[q]
  const caption = [
    `${info.latex}, größter Wert oben.`,
    water ? T` Die gestrichelte Linie zeigt Wasser mit knapp $1\,\mathrm{g/cm^3}$: Was leichter ist, schwimmt.` : '',
    bars.some((b) => b.value === null) ? ' Isolatoren leiten um viele Zehnerpotenzen schlechter als Metalle; ihr Balken ist zu kurz, um ihn zu sehen.' : '',
    bars.some((b) => b.typical && b.value !== null) ? ' „etwa“: typischer Wert, je nach Sorte verschieden.' : '',
  ].join('')
  const description = `Balken der ${info.name} in ${info.unit}, von oben nach unten: ${bars.map((b) => `${b.name} ${b.text}`).join(', ')}.${water ? ' Wasser: 1.' : ''}`
  return { kind: 'property', id, caption, description, quantity: q, unit: info.unit, max, ticks, bars, water: water ? WATER_DENSITY : null }
}

export const propertyFigureId = (quantity: PropertyQuantity, ids: readonly string[], water = false) => `wk-kw:${[quantity, ...ids, ...(water ? ['wasser'] : [])].join(',')}`
