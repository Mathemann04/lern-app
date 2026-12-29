import { type CostLine, type Machine, crossover, crossoverNumber, decodeLine, decodeMachine, depreciation, interest, lineCode, lineOf, machineCode, yearlyCents } from './costs.ts'

// Bilder „Kosten und Wirtschaftlichkeit“ (M15 Schritt 2), gerechnet aus costs.ts und gezeichnet in ui/kon/CostView.tsx:
//   kon-maschinen:<Zeilen>,<Zins>,<A>[,<B>[,<C>]]   Tabelle; Zeilen als Buchstaben (TABLE_ROWS), Maschine mit 7 Zahlen (machineCode)
//                                         oder nur Fixkosten, variable Kosten und Kapazität (lineCode)
//   kon-geraden:<A>,<B>[,<C>][,q<Menge>][,n-<Stelle>…][,s[-<Variante>]]
//                                         Kosten im Jahr über der Stückzahl mit Grenzstückzahl; n: nur Nummern, s: Skizze ohne Zahlen
//   kon-regler:<A>,<B>[,q<Menge>]         dieselben Geraden zum Anfassen: Stückzahl schieben
//   kon-wertverlust:<Preis>-<Jahre>[,s[-<Variante>]]   Wert einer Maschine über ihre Nutzungsdauer mit dem Mittelwert
//   kon-stueck:<A>,<Menge>-<Menge>…       Kosten je Stück bei zwei oder drei Mengen, gestapelt aus Fixkostenanteil und variablen Kosten

export const TABLE_ROWS = {
  p: 'Kaufpreis',
  n: 'Nutzungsdauer',
  a: 'Abschreibung im Jahr',
  i: 'kalk. Zins im Jahr',
  s: 'sonstige Fixkosten im Jahr',
  f: 'Fixkosten im Jahr',
  l: 'Lohn je Stück',
  m: 'Material je Stück',
  e: 'Energie je Stück',
  v: 'variable Kosten je Stück',
  c: 'Kapazität im Jahr',
} as const
export type TableRow = keyof typeof TABLE_ROWS
export type TableUnit = 'euro' | 'cent' | 'jahre' | 'stueck'
const LINE_ROWS: readonly TableRow[] = ['f', 'v', 'c']

export type MachineColumn = { readonly name: string; readonly line: CostLine; readonly machine: Machine | null }
export type CostFigure =
  | { readonly kind: 'machines'; readonly rows: readonly TableRow[]; readonly rate: number; readonly columns: readonly MachineColumn[] }
  | { readonly kind: 'costs'; readonly lines: readonly CostLine[]; readonly count: number | null; readonly marks: readonly CostMark[] | null; readonly sketch: CostSketch | null }
  | { readonly kind: 'costplay'; readonly a: CostLine; readonly b: CostLine; readonly count: number | null }
  | { readonly kind: 'asset'; readonly price: number; readonly years: number; readonly sketch: AssetSketch | null }
  | { readonly kind: 'pieces'; readonly line: CostLine; readonly counts: readonly number[] }

export const MACHINE_NAMES = ['A', 'B', 'C'] as const

// Wert einer Zeile für eine Spalte, mit Einheit
export function tableCell(row: TableRow, { line, machine }: MachineColumn, rate: number): { readonly value: number; readonly unit: TableUnit } {
  if (row === 'f') return { value: line.fixed, unit: 'euro' }
  if (row === 'v') return { value: line.unit, unit: 'cent' }
  if (row === 'c') return { value: line.capacity, unit: 'stueck' }
  const m = machine!
  switch (row) {
    case 'p':
      return { value: m.price, unit: 'euro' }
    case 'n':
      return { value: m.years, unit: 'jahre' }
    case 'a':
      return { value: depreciation(m), unit: 'euro' }
    case 'i':
      return { value: interest(m, rate), unit: 'euro' }
    case 's':
      return { value: m.other, unit: 'euro' }
    case 'l':
      return { value: m.labour, unit: 'cent' }
    case 'm':
      return { value: m.material, unit: 'cent' }
    case 'e':
      return { value: m.energy, unit: 'cent' }
  }
}

// ---------------------------------------------------------------- Kostengeraden: Maße

export const COST_VIEW = { width: 340, height: 252, left: 54, right: 318, top: 50, bottom: 192, band: 216 } as const
export type CostScale = { readonly count: number; readonly cost: number }

// Ausschnitt: Grenzstückzahl in der Mitte, geplante Menge und Kapazitäten im Bild (eine sehr große Kapazität nicht)
export function costScale(lines: readonly CostLine[], count: number | null): CostScale {
  const limits = lines.slice(1).map((l, i) => crossoverNumber(lines[i], l))
  const limit = Math.max(...limits)
  const shown = lines.map((l) => l.capacity).filter((c) => c <= 2.5 * limit)
  const right = Math.max(1.75 * limit, 1.2 * (count ?? 0), ...shown.map((c) => 1.07 * c))
  return { count: right, cost: 1.04 * Math.max(...lines.map((l) => yearlyCents(l, right) / 100)) }
}
export const costXY = (count: number, cost: number, s: CostScale) => ({
  x: COST_VIEW.left + (count / s.count) * (COST_VIEW.right - COST_VIEW.left),
  y: COST_VIEW.bottom - (cost / s.cost) * (COST_VIEW.bottom - COST_VIEW.top),
})
export const lineXY = (l: CostLine, count: number, s: CostScale) => costXY(count, yearlyCents(l, count) / 100, s)

// Senkrechte Linien für geplante Menge (oben) und Kapazitäten (darunter) mit Text am oberen Ende. Der Text weicht den höheren Linien und
// dem Rand aus: mittig über der eigenen Linie, sonst nach links, nach rechts oder an den Rand geschoben (from, to = Platz des Textes)
export type CountLabel = { readonly count: number; readonly x: number; readonly row: number; readonly text: string; readonly from: number; readonly to: number }
const LETTER = 5.9
// rechts davon hört „€ im Jahr“ auf, die Beschriftung der Achse auf Höhe der zweiten Zeile
export const AXIS_TEXT_END = 60
export function countLabels(marks: readonly { readonly count: number; readonly text: string }[], s: CostScale): CountLabel[] {
  const out: CountLabel[] = []
  marks.forEach(({ count, text }, row) => {
    const { x } = costXY(count, 0, s)
    const width = LETTER * text.length
    const edge = COST_VIEW.width - 2
    const starts = [x - width / 2, x + 2 - width, x - 2, edge - width]
    const clashes = (from: number) => out.filter((l) => l.x > from - 2.5 && l.x < from + width + 2.5).length + (from < 2 || from + width > edge ? 2 : 0) + (row === 1 && from < AXIS_TEXT_END ? 0.5 : 0)
    const from = [...starts].sort((a, b) => clashes(a) - clashes(b))[0]
    out.push({ count, x, row, text, from, to: from + width })
  })
  return out
}

// ---------------------------------------------------------------- Kostengeraden: Stellen zum Beschriften und Antippen

export type CostPartId = 'kosten' | 'menge' | 'fixA' | 'fixB' | 'geradeA' | 'geradeB' | 'gleich' | 'grenze' | 'links' | 'rechts'
export type CostPart = { readonly id: CostPartId; readonly name: string; readonly asks: string; readonly why: string }
export const COST_PARTS: readonly CostPart[] = [
  { id: 'kosten', name: 'Achse: Kosten im Jahr', asks: 'An welcher Achse liest man ab, was die Fertigung im Jahr kostet?', why: 'Nach oben stehen die Kosten im Jahr. Je tiefer eine Gerade verläuft, desto billiger ist die Maschine.' },
  { id: 'menge', name: 'Achse: Stück im Jahr', asks: 'An welcher Achse liest man ab, wie viele Teile gefertigt werden?', why: 'Nach rechts steht die Menge, die im Jahr gefertigt wird.' },
  { id: 'fixA', name: 'Fixkosten von A', asks: 'Wo liest man die Fixkosten von A ab?', why: 'Hier beginnt die Gerade von A: Bei null Stück bleiben nur ihre Fixkosten, und die sind kleiner als bei B.' },
  { id: 'fixB', name: 'Fixkosten von B', asks: 'Wo liest man die Fixkosten von B ab?', why: 'Hier beginnt die Gerade von B: Bei null Stück bleiben nur ihre Fixkosten, und die sind größer als bei A.' },
  { id: 'geradeA', name: 'Kosten von A', asks: 'Welche Linie zeigt die Kosten von A?', why: 'A hat die höheren variablen Kosten. Jedes Stück kostet mehr dazu, deshalb steigt diese Gerade steiler.' },
  { id: 'geradeB', name: 'Kosten von B', asks: 'Welche Linie zeigt die Kosten von B?', why: 'B hat die kleineren variablen Kosten. Jedes Stück kostet weniger dazu, deshalb steigt diese Gerade flacher.' },
  { id: 'gleich', name: 'A und B kosten gleich viel', asks: 'An welchem Punkt kosten beide Maschinen gleich viel?', why: 'Hier schneiden sich die Geraden: gleiche Menge, gleiche Kosten.' },
  { id: 'grenze', name: 'Grenzstückzahl', asks: 'Wo liest man die Grenzstückzahl ab?', why: 'Die Grenzstückzahl ist eine Menge. Man liest sie an der Achse für die Stückzahl ab, senkrecht unter dem Schnittpunkt.' },
  { id: 'links', name: 'Mengen, bei denen A billiger ist', asks: 'Bei welchen Mengen ist A billiger?', why: 'Links vom Schnittpunkt verläuft die Gerade von A tiefer. Bei kleinen Mengen zählen vor allem die Fixkosten.' },
  { id: 'rechts', name: 'Mengen, bei denen B billiger ist', asks: 'Bei welchen Mengen ist B billiger?', why: 'Rechts vom Schnittpunkt verläuft die Gerade von B tiefer. Bei großen Mengen zählen vor allem die variablen Kosten.' },
]
export const costPart = (id: CostPartId) => COST_PARTS.find((p) => p.id === id)!
const isCostPart = (text: string): text is CostPartId => COST_PARTS.some((p) => p.id === text)

type Pt = { readonly x: number; readonly y: number }
export type CostMark = { readonly part: CostPartId; readonly x: number; readonly y: number; readonly to?: Pt }

// Platz jeder Nummer mit Linie zu ihrer Stelle; beide Geraden ohne Farbe und Namen
export function costMarks(a: CostLine, b: CostLine): CostMark[] {
  const s = costScale([a, b], null)
  const limit = crossoverNumber(a, b)
  const { left, right, bottom, band, top } = COST_VIEW
  const at = lineXY(a, limit, s)
  const [startA, startB] = [lineXY(a, 0, s), lineXY(b, 0, s)]
  const [lateA, lateB] = [lineXY(a, limit * 1.45, s), lineXY(b, limit * 1.5, s)]
  return [
    { part: 'kosten', x: 20, y: top + 2, to: { x: left, y: top + 2 } },
    { part: 'menge', x: right + 4, y: bottom - 26, to: { x: right - 6, y: bottom } },
    { part: 'fixA', x: 20, y: startA.y, to: startA },
    { part: 'fixB', x: 20, y: startB.y, to: startB },
    { part: 'geradeA', x: lateA.x - 24, y: lateA.y - 22, to: lateA },
    { part: 'geradeB', x: lateB.x + 12, y: lateB.y + 28, to: lateB },
    { part: 'gleich', x: at.x - 10, y: at.y - 32, to: at },
    { part: 'grenze', x: at.x + 24, y: bottom - 22, to: { x: at.x, y: bottom } },
    { part: 'links', x: (left + at.x) / 2, y: band },
    { part: 'rechts', x: (right + at.x) / 2, y: band },
  ]
}
// Überdecken sich zwei Nummern oder liegt eine auf einer Geraden, taugt die Zeichnung nicht zum Beschriften
export function marksClear(a: CostLine, b: CostLine): boolean {
  const s = costScale([a, b], null)
  const marks = costMarks(a, b)
  const apart = marks.every((m, i) => marks.slice(i + 1).every((o) => Math.hypot(m.x - o.x, m.y - o.y) >= 26))
  const offLine = marks.every((m) =>
    [a, b].every((l) => {
      const [p, q] = [lineXY(l, 0, s), lineXY(l, s.count, s)]
      const d = Math.hypot(q.x - p.x, q.y - p.y)
      return Math.abs((q.x - p.x) * (m.y - p.y) - (q.y - p.y) * (m.x - p.x)) / d >= 11 || m.x < COST_VIEW.left - 11
    }),
  )
  return apart && offLine && marks.every((m) => m.y >= 14 && m.y <= COST_VIEW.height - 12 && m.x >= 14 && m.x <= COST_VIEW.width - 14)
}

// ---------------------------------------------------------------- Skizzen

// null: beide beginnen bei null; parallel: gleich steil; vertauscht: A und B vertauscht; waagerecht: ohne variable Kosten
export type CostSketch = 'richtig' | 'null' | 'parallel' | 'vertauscht' | 'waagerecht'
export const COST_SKETCHES: readonly CostSketch[] = ['null', 'parallel', 'vertauscht', 'waagerecht']
export function sketchLines(a: CostLine, b: CostLine, variant: CostSketch): readonly [CostLine, CostLine] {
  if (variant === 'null') return [{ ...a, fixed: 0 }, { ...b, fixed: 0 }]
  if (variant === 'parallel') return [a, { ...b, unit: a.unit }]
  if (variant === 'vertauscht') return [b, a]
  if (variant === 'waagerecht') return [{ ...a, unit: 0 }, { ...b, unit: 0 }]
  return [a, b]
}

// konstant: Wert bleibt; steigt: Wert wächst; halb: endet beim halben Kaufpreis; sofort: gleich nach dem Kauf wertlos
export type AssetSketch = 'richtig' | 'konstant' | 'steigt' | 'halb'
export const ASSET_SKETCHES: readonly AssetSketch[] = ['konstant', 'steigt', 'halb']
// Wert am Anfang und am Ende als Anteil des Kaufpreises
export const assetEnds = (variant: AssetSketch): readonly [number, number] => ({ richtig: [1, 0], konstant: [1, 1], steigt: [0, 1], halb: [1, 0.5] } as const)[variant]

export const ASSET_VIEW = { width: 340, height: 206, left: 66, right: 300, top: 30, bottom: 160 } as const

// ---------------------------------------------------------------- Ids lesen

const COUNT_FLAG = /^q(\d{1,7})$/

function column(code: string, name: string, rate: number): MachineColumn | null {
  const machine = decodeMachine(code)
  if (machine) return { name, machine, line: lineOf(machine, rate) }
  const line = decodeLine(code)
  return line ? { name, machine: null, line } : null
}

function machinesFigure(rest: readonly string[]): CostFigure | null {
  const rows = [...(rest[0] ?? '')]
  const rate = Number(rest[1])
  if (rows.length === 0 || new Set(rows).size !== rows.length || !rows.every((r) => r in TABLE_ROWS) || !/^\d{1,2}$/.test(rest[1] ?? '') || rest.length < 3 || rest.length > 5) return null
  const columns = rest.slice(2).map((code, i) => column(code, MACHINE_NAMES[i], rate))
  if (columns.some((c) => c === null || (c.machine === null && !rows.every((r) => LINE_ROWS.includes(r as TableRow))))) return null
  if (rows.includes('c') && columns.some((c) => c!.line.capacity === 0)) return null
  return { kind: 'machines', rows: rows as TableRow[], rate, columns: columns as MachineColumn[] }
}

function linesFigure(rest: readonly string[], play: boolean): CostFigure | null {
  const lines = rest.map(decodeLine).filter((l) => l !== null)
  const flags = rest.slice(lines.length)
  // gegenläufig, sonst gibt es keine Grenzstückzahl
  if (lines.length < 2 || lines.length > 3 || lines.slice(1).some((l, i) => l.fixed <= lines[i].fixed || crossover(lines[i], l) === null)) return null
  let count: number | null = null
  let parts: CostPartId[] | null = null
  let sketch: CostSketch | null = null
  for (const flag of flags) {
    const q = COUNT_FLAG.exec(flag)
    if (q) count = Number(q[1])
    else if (!play && flag.startsWith('n-') && flag.slice(2).split('-').every(isCostPart)) parts = flag.slice(2).split('-') as CostPartId[]
    else if (!play && (flag === 's' || COST_SKETCHES.some((v) => flag === `s-${v}`))) sketch = flag === 's' ? 'richtig' : (flag.slice(2) as CostSketch)
    else return null
  }
  if (play) return lines.length === 2 ? { kind: 'costplay', a: lines[0], b: lines[1], count } : null
  if ((parts || sketch) && (lines.length !== 2 || count !== null || (parts && sketch))) return null
  if (parts && new Set(parts).size !== parts.length) return null
  const all = parts ? costMarks(lines[0], lines[1]) : []
  return { kind: 'costs', lines, count, marks: parts?.map((p) => all.find((m) => m.part === p)!) ?? null, sketch }
}

export function costFigure(name: string, rest: readonly string[]): CostFigure | null {
  switch (name) {
    case 'kon-maschinen':
      return machinesFigure(rest)
    case 'kon-geraden':
      return linesFigure(rest, false)
    case 'kon-regler':
      return linesFigure(rest, true)
    case 'kon-wertverlust': {
      const m = /^(\d{4,6})-(\d{1,2})$/.exec(rest[0] ?? '')
      const flag = rest[1]
      if (!m || Number(m[2]) < 2 || rest.length > 2) return null
      const sketch = flag === 's' ? 'richtig' : ASSET_SKETCHES.find((v) => flag === `s-${v}`)
      return flag !== undefined && !sketch ? null : { kind: 'asset', price: Number(m[1]), years: Number(m[2]), sketch: sketch ?? null }
    }
    case 'kon-stueck': {
      const line = decodeLine(rest[0] ?? '')
      const counts = (rest[1] ?? '').split('-').map(Number)
      return line && rest.length === 2 && counts.length >= 2 && counts.length <= 3 && counts.every((n, i) => n > (counts[i - 1] ?? 0)) ? { kind: 'pieces', line, counts } : null
    }
  }
  return null
}

// ---------------------------------------------------------------- Ids bauen

export const machinesId = (rows: string, rate: number, ...machines: readonly (Machine | CostLine)[]) => `kon-maschinen:${rows},${rate},${machines.map((m) => ('price' in m ? machineCode(m) : lineCode(m))).join(',')}`
const withFlags = (name: string, lines: readonly CostLine[], ...flags: readonly (string | null)[]) => [`${name}:${lineCode(lines[0])}`, ...lines.slice(1).map(lineCode), ...flags.filter((f) => f !== null)].join(',')
const countFlag = (count?: number) => (count === undefined ? null : `q${count}`)
export const costLinesId = (lines: readonly CostLine[], count?: number) => withFlags('kon-geraden', lines, countFlag(count))
export const costNumbersId = (a: CostLine, b: CostLine, parts: readonly CostPartId[]) => withFlags('kon-geraden', [a, b], `n-${parts.join('-')}`)
export const costSketchId = (a: CostLine, b: CostLine, variant: CostSketch = 'richtig') => withFlags('kon-geraden', [a, b], variant === 'richtig' ? 's' : `s-${variant}`)
export const costPlayId = (a: CostLine, b: CostLine, count?: number) => withFlags('kon-regler', [a, b], countFlag(count))
export const assetId = (price: number, years: number, sketch?: AssetSketch) => `kon-wertverlust:${price}-${years}${sketch ? `,${sketch === 'richtig' ? 's' : `s-${sketch}`}` : ''}`
export const piecesId = (line: CostLine, counts: readonly number[]) => `kon-stueck:${lineCode(line)},${counts.join('-')}`

// ---------------------------------------------------------------- Beschreibung für Vorlesehilfen

const plainNumber = (x: number) => Math.round(x).toLocaleString('de-DE').replaceAll('.', ' ')
const plainEuro = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`
export const COST_SKETCH_TEXT: Readonly<Record<CostSketch, string>> = {
  richtig: 'A beginnt tief und steigt steil, B beginnt hoch und steigt flach.',
  null: 'A und B beginnen beide bei null, A steigt steiler.',
  parallel: 'B beginnt höher als A, beide steigen gleich steil.',
  vertauscht: 'A beginnt hoch und steigt flach, B beginnt tief und steigt steil.',
  waagerecht: 'A und B verlaufen beide waagerecht, B liegt höher.',
}
export const ASSET_SKETCH_TEXT: Readonly<Record<AssetSketch, string>> = {
  richtig: 'Die Linie beginnt oben und fällt gleichmäßig bis auf null.',
  konstant: 'Die Linie bleibt die ganze Zeit oben.',
  steigt: 'Die Linie beginnt bei null und steigt gleichmäßig.',
  halb: 'Die Linie beginnt oben und fällt gleichmäßig bis zur halben Höhe.',
}

export function costFigureText(f: CostFigure): string {
  switch (f.kind) {
    case 'machines':
      return `Tabelle mit ${f.columns.length === 1 ? 'einer Maschine' : `${f.columns.length === 2 ? 'zwei' : 'drei'} Maschinen`}: ${f.rows.map((r) => TABLE_ROWS[r]).join(', ')}.`
    case 'costs': {
      if (f.marks) return `Zwei Kostengeraden über der Stückzahl mit ${f.marks.length} nummerierten Stellen.`
      if (f.sketch) return COST_SKETCH_TEXT[f.sketch]
      const limits = f.lines.slice(1).map((l, i) => `${MACHINE_NAMES[i]} und ${MACHINE_NAMES[i + 1]} schneiden sich bei etwa ${plainNumber(crossoverNumber(f.lines[i], l))} Stück im Jahr`)
      return `Kosten im Jahr über der Stückzahl: ${limits.join(', ')}.`
    }
    case 'costplay':
      return `Kosten im Jahr über der Stückzahl für zwei Maschinen, die Stückzahl lässt sich verschieben. Gleich teuer sind sie bei etwa ${plainNumber(crossoverNumber(f.a, f.b))} Stück im Jahr.`
    case 'asset':
      if (f.sketch) return ASSET_SKETCH_TEXT[f.sketch]
      return `Der Wert der Maschine fällt in ${f.years} Jahren gleichmäßig von ${plainNumber(f.price)} € auf null, im Mittel sind es ${plainNumber(f.price / 2)} €.`
    case 'pieces':
      return `Kosten je Stück: ${f.counts.map((n) => `bei ${plainNumber(n)} Stück ${plainEuro(yearlyCents(f.line, n) / n)}`).join(', ')}. Die variablen Kosten bleiben gleich, der Anteil der Fixkosten schrumpft.`
  }
}
