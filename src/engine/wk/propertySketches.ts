import { METALS, OTHER_MATERIALS } from './materials.ts'
import type { BarClass } from './propertyBars.ts'

const T = String.raw

// Skizzen zu den Rechnungen im Thema „Eigenschaften und Kennwerte“ (M5 Schritt 5a-2, docs/PLAN-M5.md „Bilder“): Stab vor und
// nach dem Erwärmen, Leiter, Wand. Die Engine rechnet aus der Id und der Kennwerttabelle (materials.ts), was das Bild zeigt;
// gezeichnet von ui/wk/PropertySketches.tsx. Ohne Bewegung (Freileitung und Becken mit Bewegung kommen in Schritt 5b).
// Zahlen in Ids mit Dezimalpunkt, negative mit „-“; „?“ heißt gesucht. Mit „werte“ rechnet das Bild das Gesuchte selbst aus
// (Tests vergleichen es mit der Antwort der Aufgabe):
// - „wk-stab:<Werkstoff>,l<l₀ in mm>,t<T₀>,t<T₁>[,t<T₂>][,s<Spiel in mm>][,werte]“: je Temperatur (°C) eine Zeile, die erste
//   ist der Ausgangszustand mit l₀. Δl = l₀ · α · (T − T₀). „s“ zeichnet eine feste Wand im Abstand s vor dem Ende; dann darf
//   die zweite Temperatur „?“ sein (die, bei der der Stab die Wand berührt).
// - „wk-leiter:<Werkstoff>,l<l in m|?>,a<A in mm²|?>|d<d in mm>,r<R in Ω|?>[,werte]“: ein Leiter mit Länge, Querschnitt (oder
//   Durchmesser) und Widerstand R = ρ_el · l / A; genau eine Größe ist gesucht.
//   „wk-leiter:<alt>.<neu>,a<A in mm²>[,werte]“: zwei Leiter gleicher Länge mit gleichem Widerstand, Querschnitte maßstäblich
//   (A_neu = A_alt · ρ_el,neu / ρ_el,alt).
// - „wk-wand:<Werkstoff>,x<Δx in mm|?>,i<innen °C>,o<außen °C>,a<A in m²>,q<Wärmestrom in W|?>[,werte]“: Wand mit Dicke,
//   Temperaturen auf beiden Seiten und Wärmestrom Q/t = λ · A · ΔT / Δx; genau eines von Δx und Q/t ist gesucht.
//   „wk-wand:<W₁>.<W₂>,x<Δx₁>,i<°C>,o<°C>[,werte]“: zwei Wände mit gleichem Wärmestrom je Fläche, die zweite so dick, dass sie
//   gleich viel Wärme durchlässt (Δx₂ = Δx₁ · λ₂ / λ₁).

export type SketchMaterial = {
  readonly id: string
  // Name für Sätze („aus Aluminium“) und kurz für das Bild
  readonly name: string
  readonly short: string
  readonly cls: BarClass
  readonly alpha: number | null
  readonly rhoEl: number | null
  readonly lambda: number | null
  readonly density: number | null
}

// Kennwerte eines Werkstoffs der Tabelle als Zahlen (null, wo die Tabelle keinen Wert hat)
export function sketchMaterial(id: string): SketchMaterial | null {
  const metal = METALS.find((m) => m.id === id)
  if (metal) return { id, name: metal.name, short: metal.name, cls: 'metall', alpha: Number(metal.alpha), rhoEl: Number(metal.rhoEl), lambda: Number(metal.lambda), density: Number(metal.density) }
  const other = OTHER_MATERIALS.find((m) => m.id === id)
  if (!other) return null
  const n = (s: string | undefined) => (s === undefined ? null : Number(s))
  return { id, name: other.name, short: other.short, cls: other.group, alpha: n(other.alpha), rhoEl: null, lambda: n(other.lambda), density: n(other.density) }
}

// Zahl mit drei gültigen Ziffern und Komma, große ohne Exponent (2501,2 bleibt), Minus als echtes Zeichen
export function sketchNumber(x: number, digits = 3): string {
  if (x === 0) return '0'
  // winzig vom Nullpunkt weg: 1,575 (als Gleitkommazahl 1,57499…) wird wie in den Antworten zu 1,58
  const nudged = x * (1 + 1e-12)
  const rounded = Math.abs(x) >= 10 ** digits ? Math.round(nudged) : Number(nudged.toPrecision(digits))
  return String(rounded).replace('-', '−').replace('.', ',')
}
const signed = (x: number) => (x > 0 ? `+${sketchNumber(x)}` : sketchNumber(x))
const celsius = (t: number) => `${sketchNumber(t, 4)} °C`

const NUM = /^-?\d+(?:\.\d+)?$/
// Wert hinter einem Buchstaben: Zahl, „?“ (gesucht) oder undefined (kein solcher Zusatz bzw. ungültig)
function valueOf(token: string, letter: string): number | '?' | undefined {
  if (!token.startsWith(letter)) return undefined
  const rest = token.slice(letter.length)
  if (rest === '?') return '?'
  return NUM.test(rest) ? Number(rest) : undefined
}

// ---------------------------------------------------------------- Stab vor und nach dem Erwärmen

export type RodRow = {
  // Temperatur in °C; null = gesucht (Stab berührt die Wand)
  readonly temperature: number | null
  // Text der Temperatur, auch die ausgerechnete bei „werte“ („63,4 °C“) bzw. „?“
  readonly temperatureText: string
  // Längenänderung gegenüber der ersten Zeile in mm (0 in der ersten)
  readonly dl: number
  // „Δl = +1,16 mm“, „Δl = ?“ bzw. leer in der ersten Zeile
  readonly dlText: string
}

export type RodFigure = {
  readonly kind: 'rod'
  readonly id: string
  readonly caption: string
  readonly description: string
  readonly material: SketchMaterial
  // Anfangslänge in mm und als Text (ab 1000 mm in m)
  readonly l0: number
  readonly l0Text: string
  readonly rows: readonly RodRow[]
  // Spiel bis zur Wand in mm, sonst null
  readonly gap: number | null
  readonly gapText: string
  readonly values: boolean
}

export const lengthText = (mm: number) => (mm >= 1000 ? `${sketchNumber(mm / 1000, 6)} m` : `${sketchNumber(mm, 6)} mm`)

export function rodFigureId(material: string, l0mm: number, temperatures: readonly (number | '?')[], options: { gap?: number; values?: boolean } = {}): string {
  return [`wk-stab:${material}`, `l${l0mm}`, ...temperatures.map((t) => `t${t}`), ...(options.gap === undefined ? [] : [`s${options.gap}`]), ...(options.values ? ['werte'] : [])].join(',')
}

export function rodFigure(id: string, args: readonly string[]): RodFigure | null {
  const [materialId, lengthToken, ...rest] = args
  const material = sketchMaterial(materialId ?? '')
  if (!material || material.alpha === null) return null
  const l0 = valueOf(lengthToken ?? '', 'l')
  if (typeof l0 !== 'number' || l0 <= 0) return null
  const temps: (number | '?')[] = []
  let gap: number | null = null
  let values = false
  for (const token of rest) {
    const t = valueOf(token, 't')
    const s = valueOf(token, 's')
    if (token === 'werte' && !values) values = true
    else if (t !== undefined && gap === null && !values) temps.push(t)
    else if (typeof s === 'number' && s > 0 && gap === null && !values) gap = s
    else return null
  }
  if (temps.length < 2 || temps.length > 3 || temps[0] === '?') return null
  const unknown = temps.filter((t) => t === '?').length
  if (unknown > 0 && (gap === null || temps.length !== 2 || temps[1] !== '?')) return null
  const known = temps.filter((t): t is number => t !== '?')
  if (new Set(known).size !== known.length) return null
  const t0 = temps[0] as number
  const perKelvin = l0 * material.alpha * 1e-6
  const rows: RodRow[] = temps.map((t, i) => {
    if (i === 0) return { temperature: t0, temperatureText: celsius(t0), dl: 0, dlText: '' }
    if (t === '?') {
      // berührt die Wand: Δl = s
      const touch = t0 + gap! / perKelvin
      return { temperature: null, temperatureText: values ? celsius(Number(touch.toFixed(1))) : '?', dl: gap!, dlText: values ? `Δl = ${signed(gap!)} mm` : 'Δl = s' }
    }
    const dl = perKelvin * (t - t0)
    return { temperature: t, temperatureText: celsius(t), dl, dlText: values ? `Δl = ${signed(dl)} mm` : 'Δl = ?' }
  })
  // mit Wand darf der Stab sie höchstens berühren
  if (gap !== null && rows.some((r) => r.dl > gap! + 1e-9)) return null
  const name = material.name
  const caption =
    gap === null
      ? T`Stab aus ${name} bei ${rows.length === 2 ? 'zwei' : 'drei'} Temperaturen, die Längenänderung $\Delta l$ stark vergrößert gezeichnet. Die gestrichelte Linie markiert das Ende bei der ersten Temperatur.`
      : T`Stab aus ${name} vor einer festen Wand mit dem Spiel $s$, die Längen stark vergrößert gezeichnet. Bei Erwärmung wächst er, bis er die Wand berührt.`
  const parts = rows.map((r, i) => (i === 0 ? `bei ${r.temperatureText} Länge ${lengthText(l0)}` : `bei ${r.temperatureText === '?' ? 'gesuchter Temperatur' : r.temperatureText}: ${r.dlText === 'Δl = ?' ? 'Längenänderung gesucht' : r.dlText === 'Δl = s' ? 'berührt die Wand' : r.dlText}`))
  const description = `Stab aus ${name}, ${parts.join('; ')}${gap === null ? '' : `; Spiel bis zur Wand ${sketchNumber(gap)} mm`}.`
  return { kind: 'rod', id, caption, description, material, l0, l0Text: lengthText(l0), rows, gap, gapText: gap === null ? '' : `${sketchNumber(gap)} mm`, values }
}

// ---------------------------------------------------------------- Leiter

export type ConductorItem = {
  readonly material: SketchMaterial
  // Querschnitt in mm² (null = gesucht und nicht ausgerechnet) und Text, z. B. „A = 2,5 mm²“, „d = 1,5 mm“, „A = ?“
  readonly area: number | null
  readonly areaText: string
}

export type ConductorFigure = {
  readonly kind: 'conductor'
  readonly id: string
  readonly caption: string
  readonly description: string
  // ein Leiter oder zwei (alt, neu)
  readonly items: readonly ConductorItem[]
  // Texte für Länge und Widerstand („l = 25 m“, „R = ?“); bei zwei Leitern „gleiche Länge“, „gleicher Widerstand“
  readonly lengthText: string
  readonly resistanceText: string
  // Querschnitt mit Durchmesser bemaßt (nur ein Leiter)
  readonly byDiameter: boolean
}

export function conductorFigureId(material: string, sizes: { l?: number | '?'; a?: number | '?'; d?: number; r?: number | '?' }, values = false): string {
  const token = (letter: string, v: number | '?' | undefined) => (v === undefined ? [] : [`${letter}${v}`])
  return [`wk-leiter:${material}`, ...token('l', sizes.l), ...token('a', sizes.a), ...token('d', sizes.d), ...token('r', sizes.r), ...(values ? ['werte'] : [])].join(',')
}
export const conductorPairId = (from: string, to: string, area: number, values = false) => [`wk-leiter:${from}.${to}`, `a${area}`, ...(values ? ['werte'] : [])].join(',')

const ohm = (x: number) => `${sketchNumber(x)} Ω`
const mm2 = (x: number) => `${sketchNumber(x)} mm²`

export function conductorFigure(id: string, args: readonly string[]): ConductorFigure | null {
  const [names, ...rest] = args
  const ids = (names ?? '').split('.')
  if (ids.length < 1 || ids.length > 2) return null
  const materials = ids.map(sketchMaterial)
  if (materials.some((m) => !m || m.rhoEl === null)) return null
  const [first, second] = materials as SketchMaterial[]
  let values = false
  const sizes: Partial<Record<'l' | 'a' | 'd' | 'r', number | '?'>> = {}
  for (const token of rest) {
    if (token === 'werte' && !values) {
      values = true
      continue
    }
    const letter = token[0] as 'l' | 'a' | 'd' | 'r'
    const v = valueOf(token, letter)
    if (!'ladr'.includes(letter) || v === undefined || sizes[letter] !== undefined || values) return null
    if (typeof v === 'number' && v <= 0) return null
    sizes[letter] = v
  }
  if (second) {
    // zwei Leiter: nur der Querschnitt des alten
    if (typeof sizes.a !== 'number' || Object.keys(sizes).length !== 1 || ids[0] === ids[1]) return null
    const area2 = (sizes.a * second.rhoEl!) / first.rhoEl!
    const items = [
      { material: first, area: sizes.a, areaText: `A = ${mm2(sizes.a)}` },
      { material: second, area: values ? area2 : null, areaText: values ? `A = ${mm2(area2)}` : 'A = ?' },
    ]
    const caption = T`Zwei Leiter gleicher Länge mit gleichem Widerstand: oben aus ${first.name}, unten aus ${second.name}. Die Querschnitte sind maßstäblich gezeichnet${values ? '' : ', sobald der zweite bekannt ist'}.`
    const description = `Zwei gleich lange Leiter mit gleichem Widerstand: ${first.name} mit Querschnitt ${mm2(sizes.a)}, ${second.name} mit ${values ? `Querschnitt ${mm2(area2)}` : 'gesuchtem Querschnitt'}.`
    return { kind: 'conductor', id, caption, description, items, lengthText: 'gleiche Länge', resistanceText: 'gleicher Widerstand', byDiameter: false }
  }
  // ein Leiter: Länge, Querschnitt oder Durchmesser, Widerstand; genau eine Größe gesucht
  const { l, a, d, r } = sizes
  if (l === undefined || r === undefined || (a === undefined) === (d === undefined) || d === '?') return null
  const unknowns = [l, a, r].filter((v) => v === '?').length
  if (unknowns !== 1) return null
  const rho = first.rhoEl!
  const area = typeof d === 'number' ? (Math.PI / 4) * d * d : a
  // fehlende Größe aus R = ρ_el · l / A
  const lv = l === '?' ? ((r as number) * (area as number)) / rho : l
  const av = area === '?' ? (rho * (l as number)) / (r as number) : area!
  const rv = r === '?' ? (rho * (l as number)) / (area as number) : r
  const show = (known: number | '?', value: number, text: (x: number) => string, letter: string) => (known !== '?' || values ? `${letter} = ${text(value)}` : `${letter} = ?`)
  const lengthText = show(l, lv, (x) => `${sketchNumber(x)} m`, 'l')
  const resistanceText = show(r, rv, ohm, 'R')
  const areaText = typeof d === 'number' ? `d = ${sketchNumber(d)} mm` : show(a!, av, mm2, 'A')
  const items = [{ material: first, area: area === '?' && !values ? null : av, areaText }]
  const caption = T`Leiter aus ${first.name}, schematisch: Länge $l$, ${typeof d === 'number' ? 'Durchmesser $d$ des runden Querschnitts' : 'Querschnitt $A$'} und Widerstand $R$ zwischen den Enden.`
  const description = `Leiter aus ${first.name}: ${[lengthText, areaText, resistanceText].map((t) => t.replace(' = ?', ' gesucht')).join(', ')}.`
  return { kind: 'conductor', id, caption, description, items, lengthText, resistanceText, byDiameter: typeof d === 'number' }
}

// ---------------------------------------------------------------- Wand

export type WallItem = {
  readonly material: SketchMaterial
  // Dicke in mm (null = gesucht und nicht ausgerechnet) und Text „Δx = 4 mm“ bzw. „Δx = ?“
  readonly thickness: number | null
  readonly thicknessText: string
}

export type WallFigure = {
  readonly kind: 'wall'
  readonly id: string
  readonly caption: string
  readonly description: string
  readonly items: readonly WallItem[]
  readonly inside: number
  readonly outside: number
  // Fläche und Wärmestrom als Text (nur eine Wand), sonst leer
  readonly areaText: string
  readonly flowText: string
}

export function wallFigureId(material: string, sizes: { x: number | '?'; inside: number; outside: number; a?: number; q?: number | '?' }, values = false): string {
  return [`wk-wand:${material}`, `x${sizes.x}`, `i${sizes.inside}`, `o${sizes.outside}`, ...(sizes.a === undefined ? [] : [`a${sizes.a}`]), ...(sizes.q === undefined ? [] : [`q${sizes.q}`]), ...(values ? ['werte'] : [])].join(',')
}
export const wallPairId = (first: string, second: string, x: number, inside: number, outside: number, values = false) =>
  [`wk-wand:${first}.${second}`, `x${x}`, `i${inside}`, `o${outside}`, ...(values ? ['werte'] : [])].join(',')

export function wallFigure(id: string, args: readonly string[]): WallFigure | null {
  const [names, ...rest] = args
  const ids = (names ?? '').split('.')
  if (ids.length < 1 || ids.length > 2) return null
  const materials = ids.map(sketchMaterial)
  if (materials.some((m) => !m || m.lambda === null)) return null
  const [first, second] = materials as SketchMaterial[]
  let values = false
  const sizes: Partial<Record<'x' | 'i' | 'o' | 'a' | 'q', number | '?'>> = {}
  for (const token of rest) {
    if (token === 'werte' && !values) {
      values = true
      continue
    }
    const letter = token[0] as 'x' | 'i' | 'o' | 'a' | 'q'
    const v = valueOf(token, letter)
    if (!'xioaq'.includes(letter) || v === undefined || sizes[letter] !== undefined || values) return null
    if (v === '?' && letter !== 'x' && letter !== 'q') return null
    if (typeof v === 'number' && v <= 0 && (letter === 'x' || letter === 'a' || letter === 'q')) return null
    sizes[letter] = v
  }
  const { x, i: inside, o: outside, a, q } = sizes
  if (typeof inside !== 'number' || typeof outside !== 'number' || inside === outside || x === undefined) return null
  const dT = Math.abs(inside - outside)
  const mm = (v: number) => `${sketchNumber(v)} mm`
  if (second) {
    if (typeof x !== 'number' || a !== undefined || q !== undefined || ids[0] === ids[1]) return null
    const x2 = (x * second.lambda!) / first.lambda!
    const items = [
      { material: first, thickness: x, thicknessText: `Δx = ${mm(x)}` },
      { material: second, thickness: values ? x2 : null, thicknessText: values ? `Δx = ${mm(x2)}` : 'Δx = ?' },
    ]
    const caption = T`Zwei Wände mit denselben Temperaturen: oben aus ${first.name}, unten aus ${second.name}, so dick, dass je Fläche gleich viel Wärme durchgeht. Die Dicken sind maßstäblich${values ? '' : ', sobald die zweite bekannt ist'}.`
    const description = `Zwei Wände, innen ${celsius(inside)}, außen ${celsius(outside)}: ${first.name} ${mm(x)} dick, ${second.name} ${values ? `${mm(x2)} dick` : 'Dicke gesucht'}.`
    return { kind: 'wall', id, caption, description, items, inside, outside, areaText: '', flowText: '' }
  }
  if (typeof a !== 'number' || q === undefined || (x === '?') === (q === '?')) return null
  const lambda = first.lambda!
  // Wärmestrom Q/t = λ · A · ΔT / Δx (Δx in m)
  const flow = x === '?' ? null : (lambda * a * dT) / (x / 1000)
  const xv = x === '?' ? ((lambda * a * dT) / (q as number)) * 1000 : x
  const qv = q === '?' ? flow! : q
  const thicknessText = x !== '?' || values ? `Δx = ${mm(xv)}` : 'Δx = ?'
  const flowText = q !== '?' || values ? `${sketchNumber(qv)} W` : '?'
  const items = [{ material: first, thickness: x === '?' && !values ? null : xv, thicknessText }]
  const caption = T`Wand aus ${first.name} im Schnitt: Dicke $\Delta x$, innen und außen verschiedene Temperaturen. Die Wärme fließt von der warmen zur kalten Seite; der Wärmestrom $Q/t$ gilt für die ganze Fläche $A$.`
  const description = `Wand aus ${first.name}, ${thicknessText.replace(' = ?', ' gesucht')}, Fläche ${sketchNumber(a)} m², innen ${celsius(inside)}, außen ${celsius(outside)}, Wärmestrom ${flowText === '?' ? 'gesucht' : flowText}.`
  return { kind: 'wall', id, caption, description, items, inside, outside, areaText: `A = ${sketchNumber(a)} m²`, flowText }
}
