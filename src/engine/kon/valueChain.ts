import type { Rng } from '../random/rng.ts'

// Wert über der Zeit (M15 Schritt 1b, Thema „Produktion und Verfahrenswahl“): Ein Teil läuft durch die Fertigung. Solange daran
// gearbeitet wird, wächst sein Wert, beim Liegen und beim Transport bleibt er gleich. So entsteht eine Treppe; ihre ganze Länge ist
// die Durchlaufzeit (Vorlesung GL 4). Alle Zahlen und Bilder rechnen aus dieser Kette. Stunden und Euro sind frei gewählt.

export type StationKind = 'arbeit' | 'liegen' | 'transport'
export type Station = { readonly kind: StationKind; readonly name: string; readonly hours: number; readonly gain: number }
export type ValueChain = { readonly start: number; readonly stations: readonly Station[] }

// ---------------------------------------------------------------- Produkte

export type Product = { readonly id: string; readonly name: string; readonly the: string; readonly material: string; readonly work: readonly string[] }
// nur Arbeitsgänge, die das Teil selbst verändern (Prüfen wäre strittig)
export const PRODUCTS: readonly Product[] = [
  { id: 'welle', name: 'Welle', the: 'die Welle', material: 'Rundstahl', work: ['Sägen', 'Drehen', 'Nut fräsen', 'Schleifen'] },
  { id: 'zahnrad', name: 'Zahnrad', the: 'das Zahnrad', material: 'Rundstahl', work: ['Drehen', 'Zähne fräsen', 'Härten', 'Zähne schleifen'] },
  { id: 'gehaeuse', name: 'Gehäuse', the: 'das Gehäuse', material: 'Aluminiumbarren', work: ['Gießen', 'Einguss abtrennen', 'Fräsen', 'Bohren'] },
  { id: 'halter', name: 'Halter', the: 'der Halter', material: 'Stahlblech', work: ['Laserschneiden', 'Biegen', 'Schweißen', 'Lackieren'] },
  { id: 'pleuel', name: 'Pleuel', the: 'das Pleuel', material: 'Stahlknüppel', work: ['Schmieden', 'Entgraten', 'Fräsen', 'Bohren'] },
  { id: 'pumpe', name: 'Pumpe', the: 'die Pumpe', material: 'Gussteil und Zukaufteile', work: ['Fräsen', 'Bohren', 'Lager einpressen', 'Montieren'] },
  { id: 'schrank', name: 'Schaltschrank', the: 'der Schaltschrank', material: 'Stahlblech', work: ['Stanzen', 'Biegen', 'Schweißen', 'Lackieren'] },
]
export const productById = (id: string) => PRODUCTS.find((p) => p.id === id)!

const LIEGEN = ['Liegen im Lager', 'Warten vor der Maschine', 'Liegen über Nacht'] as const
const TRANSPORT = 'Transport'

// Zufällige Kette: works Arbeitsgänge in ihrer Reihenfolge, dazwischen immer Liegen, manchmal mit Transport
export function randomChain(rng: Rng, product: Product, works: number, transports: number): ValueChain {
  const chosen = new Set(rng.shuffle(product.work.map((_, i) => i)).slice(0, works))
  const names = product.work.filter((_, i) => chosen.has(i))
  const gaps = rng.shuffle(names.slice(1).map((_, i) => i))
  const withTransport = new Set(gaps.slice(0, transports))
  const waits = rng.shuffle([...LIEGEN])
  const stations: Station[] = []
  names.forEach((name, i) => {
    if (i > 0) {
      stations.push({ kind: 'liegen', name: waits[(i - 1) % waits.length], hours: rng.int(5, 14), gain: 0 })
      if (withTransport.has(i - 1)) stations.push({ kind: 'transport', name: TRANSPORT, hours: rng.int(2, 4), gain: 0 })
    }
    stations.push({ kind: 'arbeit', name, hours: rng.int(2, 5), gain: 5 * rng.int(2, 6) })
  })
  return { start: 5 * rng.int(3, 8), stations }
}

// ---------------------------------------------------------------- Rechnen

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0)
export const hoursOf = (c: ValueChain, ...kinds: readonly StationKind[]) => sum(c.stations.filter((s) => kinds.includes(s.kind)).map((s) => s.hours))
export const leadTime = (c: ValueChain) => sum(c.stations.map((s) => s.hours))
export const endValue = (c: ValueChain) => c.start + sum(c.stations.map((s) => s.gain))
// Anteil der Bearbeitung an der Durchlaufzeit
export const workShare = (c: ValueChain) => hoursOf(c, 'arbeit') / leadTime(c)

// Kette mit anderen Dauern (factor je Art); der Zuwachs jedes Arbeitsgangs bleibt
export const scaled = (c: ValueChain, factor: Readonly<Record<StationKind, number>>): ValueChain => ({ ...c, stations: c.stations.map((s) => ({ ...s, hours: s.hours * factor[s.kind] })) })

export type ChainPoint = { readonly t: number; readonly v: number }
// Ecken der Linie, von links nach rechts
export function chainPoints(c: ValueChain): ChainPoint[] {
  const out: ChainPoint[] = [{ t: 0, v: c.start }]
  for (const s of c.stations) out.push({ t: out.at(-1)!.t + s.hours, v: out.at(-1)!.v + s.gain })
  return out
}

// Falsche Skizzen: Die Linie fällt beim Liegen, steigt immer gleich, steigt nur beim Liegen, beginnt bei null
export type SketchVariant = 'faellt' | 'immer' | 'vertauscht' | 'null'
export const SKETCH_VARIANTS: readonly SketchVariant[] = ['faellt', 'immer', 'vertauscht', 'null']
export function variantPoints(c: ValueChain, variant: SketchVariant): ChainPoint[] {
  const right = chainPoints(c)
  const end = right.at(-1)!
  if (variant === 'immer') return [right[0], end]
  if (variant === 'null') return right.map((p) => ({ t: p.t, v: p.v - c.start }))
  if (variant === 'vertauscht') {
    const idle = hoursOf(c, 'liegen', 'transport')
    const out: ChainPoint[] = [right[0]]
    for (const s of c.stations) out.push({ t: out.at(-1)!.t + s.hours, v: out.at(-1)!.v + (s.kind === 'arbeit' ? 0 : ((end.v - c.start) * s.hours) / idle) })
    return out
  }
  // fällt: verliert beim Liegen gut die Hälfte dessen, was gerade dazukam
  const out: ChainPoint[] = [right[0]]
  let last = 0
  for (const s of c.stations) {
    const drop = s.kind === 'liegen' ? -0.6 * last : 0
    if (s.kind === 'arbeit') last = s.gain
    out.push({ t: out.at(-1)!.t + s.hours, v: out.at(-1)!.v + s.gain + drop })
  }
  return out
}

// ---------------------------------------------------------------- Bild: Maße und Stellen

// Zeichenfläche: Nullpunkt links unten bei (left, bottom), die Zeit nach rechts, der Wert nach oben
export const CHAIN_VIEW = { width: 340, height: 214, left: 46, right: 322, top: 26, bottom: 158, lead: 184 } as const

export type ChainScale = { readonly hours: number; readonly value: number }
export const scaleOf = (c: ValueChain): ChainScale => ({ hours: leadTime(c), value: endValue(c) })
export const chainXY = (p: ChainPoint, s: ChainScale) => ({
  x: CHAIN_VIEW.left + (p.t / s.hours) * (CHAIN_VIEW.right - 14 - CHAIN_VIEW.left),
  y: CHAIN_VIEW.bottom - (p.v / s.value) * (CHAIN_VIEW.bottom - CHAIN_VIEW.top - 12),
})

// Stellen zum Beschriften und Antippen
export type ChainPartId = 'wertachse' | 'zeitachse' | 'start' | 'arbeit' | 'ruhe' | 'durchlauf' | 'ende'
export type ChainPart = { readonly id: ChainPartId; readonly name: string; readonly asks: string; readonly why: string }
export const CHAIN_PARTS: readonly ChainPart[] = [
  { id: 'wertachse', name: 'Achse: Wert des Teils', asks: 'An welcher Achse liest man ab, was das Teil gerade wert ist?', why: 'Nach oben steht der Wert des Teils. Je höher die Linie, desto mehr ist es wert.' },
  { id: 'zeitachse', name: 'Achse: Zeit', asks: 'An welcher Achse liest man ab, wann etwas geschieht?', why: 'Nach rechts läuft die Zeit, vom ersten bis zum letzten Arbeitsgang.' },
  { id: 'start', name: 'Rohstoffe und Zukaufteile', asks: 'Wo ist das Teil nur so viel wert wie das eingekaufte Material?', why: 'Die Linie beginnt nicht bei null, denn Rohstoffe und Zukaufteile haben schon Geld gekostet.' },
  { id: 'arbeit', name: 'Bearbeiten', asks: 'Wo arbeitet gerade jemand oder eine Maschine am Teil?', why: 'Nur wenn am Teil gearbeitet wird, wächst sein Wert. Die Linie steigt.' },
  { id: 'ruhe', name: 'Liegen oder Transport', asks: 'Wo liegt das Teil oder wird nur bewegt?', why: 'Beim Liegen und beim Transport ändert sich am Teil nichts. Die Linie bleibt waagerecht.' },
  { id: 'durchlauf', name: 'Durchlaufzeit', asks: 'Wo sieht man die ganze Durchlaufzeit?', why: 'Die Durchlaufzeit ist die ganze Länge der Treppe: Bearbeiten, Liegen und Transport zusammen.' },
  { id: 'ende', name: 'Fertiges Produkt', asks: 'Wo ist das Produkt fertig für den Kunden?', why: 'Am Ende der Linie ist das Produkt fertig und hat seinen höchsten Wert.' },
]
export const chainPart = (id: ChainPartId) => CHAIN_PARTS.find((p) => p.id === id)!

export type ChainMark = { readonly part: ChainPartId; readonly x: number; readonly y: number; readonly to?: { readonly x: number; readonly y: number } }

// Platz jeder Nummer mit Linie zu ihrer Stelle. Benannt wird die steilste Bearbeitung, die nicht am Rand liegt, und die längste Pause.
export function chainMarks(c: ValueChain): ChainMark[] {
  const s = scaleOf(c)
  const at = chainPoints(c).map((p) => chainXY(p, s))
  const segments = c.stations.map((station, i) => ({ station, a: at[i], b: at[i + 1], mid: { x: (at[i].x + at[i + 1].x) / 2, y: (at[i].y + at[i + 1].y) / 2 } }))
  const idle = [...segments.filter((g) => g.station.kind === 'liegen')].sort((x, y) => y.station.hours - x.station.hours)[0]
  const end = at.at(-1)!
  const others: ChainMark[] = [
    { part: 'wertachse', x: 18, y: 34, to: { x: CHAIN_VIEW.left, y: 34 } },
    { part: 'zeitachse', x: 326, y: 134, to: { x: CHAIN_VIEW.right - 2, y: CHAIN_VIEW.bottom } },
    { part: 'start', x: 18, y: at[0].y, to: at[0] },
    { part: 'ruhe', x: idle.mid.x, y: idle.mid.y + 28, to: idle.mid },
    { part: 'durchlauf', x: (CHAIN_VIEW.left + end.x) / 2, y: CHAIN_VIEW.lead + 6 },
    { part: 'ende', x: end.x - 34, y: end.y - 6, to: end },
  ]
  // „Bearbeiten“ kann an jedem Arbeitsgang stehen, links oben oder rechts unten: Platz mit dem größten Abstand zu den anderen Nummern
  const free = (m: ChainMark) => Math.min(...others.map((o) => Math.hypot(o.x - m.x, o.y - m.y)))
  const places = segments
    .filter((g) => g.station.kind === 'arbeit')
    .flatMap(({ mid }) => [[-30, -20], [28, 20]].map(([dx, dy]): ChainMark => ({ part: 'arbeit', x: mid.x + dx, y: mid.y + dy, to: mid })))
    .filter((m) => m.x >= 14 && m.x <= CHAIN_VIEW.width - 14 && m.y >= 14 && m.y <= CHAIN_VIEW.bottom - 14)
  const work = places.reduce((best, m) => (free(m) > free(best) ? m : best))
  return [...others.slice(0, 3), work, ...others.slice(3)]
}

// ---------------------------------------------------------------- Ids der Bilder

const LETTER: Readonly<Record<StationKind, string>> = { arbeit: 'a', liegen: 'l', transport: 't' }
const KIND: Readonly<Record<string, StationKind>> = { a: 'arbeit', l: 'liegen', t: 'transport' }
// „20,a3-15,l8,t2,a4-25“: Anfangswert, dann je Station Art, Stunden und Zuwachs
export const chainCode = (c: ValueChain) => [c.start, ...c.stations.map((s) => `${LETTER[s.kind]}${s.hours}${s.kind === 'arbeit' ? `-${s.gain}` : ''}`)].join(',')
export function decodeChain(parts: readonly string[]): ValueChain | null {
  if (!/^\d{1,3}$/.test(parts[0] ?? '') || parts.length < 4) return null
  const stations = parts.slice(1).map((text): Station | null => {
    const m = /^(?:a(\d{1,2}(?:\.\d{1,2})?)-(\d{1,3})|([lt])(\d{1,2}(?:\.\d{1,2})?))$/.exec(text)
    if (!m) return null
    const kind = m[3] ? KIND[m[3]] : 'arbeit'
    return { kind, name: STATION_NAME[kind], hours: Number(m[1] ?? m[4]), gain: Number(m[2] ?? 0) }
  })
  if (stations.some((s) => s === null || s.hours <= 0)) return null
  const chain = { start: Number(parts[0]), stations: stations as Station[] }
  return chain.stations.some((s) => s.kind === 'arbeit') && chain.stations.some((s) => s.kind === 'liegen') ? chain : null
}
export const STATION_NAME: Readonly<Record<StationKind, string>> = { arbeit: 'Bearbeiten', liegen: 'Liegen', transport: 'Transport' }

export const chainId = (c: ValueChain) => `kon-wert:${chainCode(c)}`
export const chainNumbersId = (c: ValueChain, parts: readonly ChainPartId[]) => `${chainId(c)},n-${parts.join('-')}`
// Skizze ohne Farben und Namen (Antwort als Bild); scale: gemeinsames Maß, wenn mehrere Bilder verglichen werden
export const chainSketchId = (c: ValueChain, variant?: SketchVariant, scale?: ChainScale) => `${chainId(c)},s${variant ? `-${variant}` : ''}${scale ? `,m${scale.hours}-${scale.value}` : ''}`
export const chainPlayId = (c: ValueChain) => `kon-treppe:${chainCode(c)}`

// Beispiel für Karten und Fragen
export const EXAMPLE_CHAIN: ValueChain = {
  start: 20,
  stations: [
    { kind: 'arbeit', name: 'Sägen', hours: 2, gain: 10 },
    { kind: 'liegen', name: LIEGEN[0], hours: 10, gain: 0 },
    { kind: 'arbeit', name: 'Drehen', hours: 4, gain: 25 },
    { kind: 'liegen', name: LIEGEN[1], hours: 8, gain: 0 },
    { kind: 'transport', name: TRANSPORT, hours: 3, gain: 0 },
    { kind: 'arbeit', name: 'Schleifen', hours: 3, gain: 20 },
  ],
}
