import { formatLatex, formatText, roundSignificant } from '../quantity/numberDe.ts'
import { type Rational, parseDecimal, rat, ratAdd, ratDiv, ratEq, ratMul, ratSub, ratToNumber } from '../rational.ts'
import { LIGHT_HEAVY_LIMIT, METALS, type Metal, type MetalGroup, densityOf, metalById } from './materials.ts'
import { MIN_MARK_GAP, MIN_PIECE_LENGTH, coolingCurve, minMarkGap, pieceLengths, pieceShape } from './coolingCurve.ts'
import { DIAGRAM_TYPE_NAMES, LINE_NAMES, type Pt, diagramOf, isCurveLine, lineMarks, phaseSystemById, stateAt, systemName } from './phaseDiagram.ts'
import { MACHINE_NAMES, MACHINE_PARTS, type MachinePart, isMachinePart, numberOrder } from './machine.ts'
import { WRONG_STRENGTHS, type WrongStrength, strengthBands, strengthCurve, strengthShape } from './strength.ts'
import { LAYOUT_COUNT, type Structure, WRONG_STRUCTURES, type WrongStructure, coolingStages, structureAt, structureText, wrongStructure } from './structure.ts'
import { type PropertyFigure, propertyFigure } from './propertyBars.ts'
import { type ConductorFigure, type RodFigure, type WallFigure, conductorFigure, rodFigure, wallFigure } from './propertySketches.ts'
import { type MarkKind, type Probe, roundProbe } from './specimen.ts'
import { IN_LUPE, TENSILE_CLASS_NAMES, type TensilePointKind, type TensileSpec, parseTensileSpec, pointsOf, rasterOf, sortPoints, tensileLayout, tensileSpecId } from './tensile.ts'
import {
  CLASS_LETTER,
  CLASS_SHAPES,
  type CompareView,
  FRACTURE_NAMES,
  type FractureKind,
  MATERIAL_CLASSES,
  MATERIAL_CLASS_NAMES,
  type MaterialClass,
  fractureZ,
  trueValid,
} from './compare.ts'

const T = String.raw

// Bilder der Werkstoffkunde (M5 Schritt 1b, docs/PLAN-M5.md „Bilder“): Die Engine liefert die Daten, die Oberfläche
// (ui/wk/WkFigure.tsx) zeichnet sie, hell und dunkel. Nichts ist von Folien abgezeichnet (Regeln §8). Fragen (figure unter
// der Frage, resultFigure beim Ergebnis), Rechnungen und Lernkarten nennen ein Bild über seine Id:
// - „wk-baum“: Baum der Werkstoffgruppen mit Beispielen. Mit Zusatz „wk-baum:a,b,…“ ohne Beispiele; jeder Eintrag ist ein
//   Knoten (der Weg dorthin ist hervorgehoben), ein Werkstoff (Weg und Name als Marke am Zweig; Ids in TREE_MATERIALS oder
//   ein Elementsymbol der Kennwerttabelle) oder „?Knoten“ (Name verdeckt, für Fragen).
// - „wk-dichte“: Dichte-Skala in g/cm³ mit der Grenze 5 g/cm³ zwischen Leicht- und Schwermetallen, den Beispielen der
//   Vorlesung und Wasser. Zusatz: Elementsymbole (hervorgehoben, fehlende kommen dazu), eine Zahl mit Punkt (Dichte aus der
//   Aufgabe in g/cm³ als Marke) und „kg“ (zweite Zahlenreihe in kg/m³).
// - „wk-zeit“: Zeitstrahl in zwei Reihen, Zeitalter nach dem Werkstoff und Epochen nach Kultur und Technik, ohne Jahreszahlen
//   (Regeln §5). Zusatz „ueberlappung“ hebt Eisenzeit und Antike hervor.
// - „wk-zd:<System>“ (Schritt 2a): Zustandsdiagramm eines Zweistoffsystems aus engine/wk/phaseDiagram.ts mit Namen der
//   Felder und farbigen Linien. Zusätze: „leer“ (ohne Namen, Linien einfarbig; die Unterschrift verrät den Typ nicht),
//   „p<c>@<T>“ (Punkt, z. B. p30@800, nicht auf einer Linie), „konode“ (Konode durch den Punkt, nur im Zweiphasenfeld),
//   „anfassen“ (Schieberegler für Legierung und Temperatur, Feld, Konode und Anteile wandern mit), „l-<Linie>“ (eine Linie
//   dick hervorgehoben, Id aus phaseDiagram.ts, z. B. l-solvus-a; Schritt 2b-1), „nummern“ (Felder nummeriert, nur ohne
//   Namen; Schritt 2c-1), „linien“ (Linien nummeriert, nur mit „leer“, nicht mit „nummern“; Schritt 2c-2), „s<c>“ (Senkrechte
//   der Legierung, Schritt 3b-2). „wk-zd:typen“: zum
//   Anfassen mit je einem Beispiel der fünf Typen der Vorlesung zum Umschalten.
// - „wk-ak:<System>,c<c₀>“ (Schritt 2c-1): Abkühlkurve neben dem Diagramm (Beschreibung bei coolingFigure).
// - „wk-hebel:<links>-<rechts>,<c>,<c₀>,<c>“ (Schritt 3a-1): Konode als Hebel mit Armen und Anteilen (bei leverFigure).
// - „wk-gf:<System>,c<c₀>@<T>“ (Schritt 3b-1): Gefüge im Kreis (bei structureFigure); „wk-ak:…,gefuege“ setzt Gefügekreise
//   unter die Abkühlkurve.
// - „wk-rm:<System>“ (Schritt 3b-2): Festigkeit R_m über der Zusammensetzung unter dem Diagramm (bei strengthFigure).
// - „wk-zv:<Kennwerte>“ (Schritt 4a-1): σ-ε-Kurve des Zugversuchs mit Lupe für den Anfang (bei tensileFigure).
// - „wk-zpm“ (Schritt 4a-2c): Zugprüfmaschine (bei machineFigure).
// - „wk-pr:<rund|flach|beide>“ und „wk-kv:<Kennwerte>,<Proben>“ (Schritt 4b-1): Probe mit Maßen und Kraft-Verlängerungs-Kurven
//   verschiedener Proben mit Umschalter auf Spannung und Dehnung (bei specimenFigure und forceFigure).
// - „wk-vg:<A>,<B>“, „wk-wkl:<Klassen>,v<n>“, „wk-bruch:<Art>“, „wk-ws:<Kennwerte>,z<Z>“ (Schritt 4b-2): zwei Kurven vergleichen,
//   drei Werkstoffklassen schematisch, Spröd- und Verformungsbruch, Nenn- und wahre Spannung (bei compareFigure usw.).
// - „wk-kw:<Größe>,<Werkstoffe>“ (Schritt 5a-1): Kennwert-Balken aus der Kennwerttabelle (propertyBars.ts).
// - „wk-stab:…“, „wk-leiter:…“, „wk-wand:…“ (Schritt 5a-2): Stab vor und nach dem Erwärmen, Leiter, Wand (propertySketches.ts).
// Eine unbekannte Id oder ein unbekannter Zusatz ergibt undefined (Tests prüfen alle Ids der Fragen, Rechnungen und Karten).

// ---------------------------------------------------------------- Baum der Werkstoffgruppen

export type TreeNodeId = 'metalle' | 'eisen' | 'stahl' | 'eisenguss' | 'ne' | 'leicht' | 'schwer' | 'nichtmetalle' | 'natur' | 'kuenstlich' | 'verbund'

type TreeNode = { readonly id: TreeNodeId; readonly label: string; readonly parent: TreeNodeId | null; readonly examples?: string }

// Beispiele der Leicht- und Schwermetalle im Baum (die der Vorlesung); Gruppe und Dichte aus der Kennwerttabelle
export const TREE_EXAMPLE_METALS: readonly string[] = ['Mg', 'Al', 'Ti', 'Zn', 'Cu', 'Pb']
const metalNames = (group: MetalGroup) =>
  TREE_EXAMPLE_METALS.map((s) => metalById(s)!)
    .filter((m) => m.group === group)
    .map((m) => m.name)
    .join(', ')

// Baum wie in der Vorlesung (docs/WERKSTOFFKUNDE.md, Kapitel 1): drei Gruppen ganz oben, die Verbundwerkstoffe ohne weitere
// Stufe; die Nichteisenmetalle teilt die Dichte. Namen wie in den Fragen (bank/gruppen.ts).
export const TREE: readonly TreeNode[] = [
  { id: 'metalle', label: 'Metalle', parent: null },
  { id: 'eisen', label: 'Eisenwerkstoffe', parent: 'metalle' },
  { id: 'stahl', label: 'Stähle', parent: 'eisen', examples: 'Baustahl, Werkzeugstahl' },
  { id: 'eisenguss', label: 'Eisengusswerkstoffe', parent: 'eisen', examples: 'Gusseisen' },
  { id: 'ne', label: 'Nichteisenmetalle', parent: 'metalle' },
  { id: 'leicht', label: 'Leichtmetalle', parent: 'ne', examples: metalNames('leicht') },
  { id: 'schwer', label: 'Schwermetalle', parent: 'ne', examples: metalNames('schwer') },
  { id: 'nichtmetalle', label: 'Nichtmetalle', parent: null },
  { id: 'natur', label: 'Naturwerkstoffe', parent: 'nichtmetalle', examples: 'Holz, Granit' },
  { id: 'kuenstlich', label: 'Künstliche Nichtmetalle', parent: 'nichtmetalle', examples: 'Kunststoff, Glas, Keramik' },
  { id: 'verbund', label: 'Verbundwerkstoffe', parent: null, examples: 'Faserverbund, Hartmetall' },
]

// Werkstoffe, die als Marke am Baum stehen können (Metalle über ihr Symbol aus der Kennwerttabelle)
export const TREE_MATERIALS: Readonly<Record<string, { readonly name: string; readonly node: TreeNodeId }>> = {
  baustahl: { name: 'Baustahl', node: 'stahl' },
  werkzeugstahl: { name: 'Werkzeugstahl', node: 'stahl' },
  gusseisen: { name: 'Gusseisen', node: 'eisenguss' },
  holz: { name: 'Holz', node: 'natur' },
  granit: { name: 'Granit', node: 'natur' },
  glas: { name: 'Glas', node: 'kuenstlich' },
  keramik: { name: 'Keramik', node: 'kuenstlich' },
  kunststoff: { name: 'Kunststoff', node: 'kuenstlich' },
  polyethylen: { name: 'Polyethylen', node: 'kuenstlich' },
  hartmetall: { name: 'Hartmetall', node: 'verbund' },
  gfk: { name: 'GFK', node: 'verbund' },
  cfk: { name: 'CFK', node: 'verbund' },
}
// Abkürzungen auf Marken, erklärt in der Unterschrift
const ABBREVIATIONS: Readonly<Record<string, string>> = { GFK: 'glasfaserverstärkter Kunststoff', CFK: 'kohlenstofffaserverstärkter Kunststoff' }

const GROUP_NODE: Readonly<Record<MetalGroup, TreeNodeId>> = { eisen: 'eisen', leicht: 'leicht', schwer: 'schwer' }

export type TreeRow = {
  // „werkstoffe“ für die Wurzel
  readonly id: TreeNodeId | 'werkstoffe'
  readonly label: string
  // 0 = Wurzel „Werkstoffe“, 1 = die drei Gruppen ganz oben
  readonly depth: number
  // Zeile des übergeordneten Knotens, -1 bei der Wurzel
  readonly parent: number
  // Name verdeckt (die Oberfläche zeigt „?“)
  readonly hidden: boolean
  // auf dem Weg zu einem hervorgehobenen Knoten oder Werkstoff
  readonly marked: boolean
  // Beispiele (nur im vollen Baum)
  readonly examples: string | null
  // Werkstoffe als Marke an diesem Knoten
  readonly chips: readonly string[]
}

export type TreeFigure = {
  readonly kind: 'tree'
  readonly id: string
  // Unterschrift (Text mit Formeln) und Beschreibung für Vorlesehilfen
  readonly caption: string
  readonly description: string
  readonly rows: readonly TreeRow[]
}

const nodeById = (id: string) => TREE.find((n) => n.id === id)

// Knoten eines Eintrags: Knoten selbst oder Werkstoff (mit Name als Marke)
function treeTarget(token: string): { node: TreeNodeId; chip?: string } | null {
  const node = nodeById(token)
  if (node) return { node: node.id }
  const material = TREE_MATERIALS[token]
  if (material) return { node: material.node, chip: material.name }
  const metal = metalById(token)
  if (metal) return { node: GROUP_NODE[metal.group], chip: metal.name }
  return null
}

// „a, b und c“
export function listDe(items: readonly string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} und ${items.at(-1)}`
}

function treeFigure(id: string, args: readonly string[]): TreeFigure | null {
  const hidden = new Set<string>()
  const targets: TreeNodeId[] = []
  const chips = new Map<string, string[]>()
  for (const token of args) {
    if (token.startsWith('?')) {
      const node = nodeById(token.slice(1))
      if (!node) return null
      hidden.add(node.id)
      continue
    }
    const target = treeTarget(token)
    if (!target) return null
    targets.push(target.node)
    if (target.chip) chips.set(target.node, [...(chips.get(target.node) ?? []), target.chip])
  }
  // Weg hervorheben: zu Knoten immer, zu Werkstoffen nur, wenn sie an höchstens zwei Zweigen stehen (sonst wäre fast der
  // ganze Baum hervorgehoben; die Marken zeigen den Platz dann allein)
  const marked = new Set<string>()
  const pathTargets = chips.size > 2 ? targets.filter((t) => !chips.has(t)) : targets
  for (const t of pathTargets) {
    for (let n = nodeById(t); n; n = n.parent ? nodeById(n.parent) : undefined) marked.add(n.id)
  }
  const full = args.length === 0
  const rows: TreeRow[] = [{ id: 'werkstoffe', label: 'Werkstoffe', depth: 0, parent: -1, hidden: false, marked: marked.size > 0, examples: null, chips: [] }]
  const add = (parentId: TreeNodeId | null, parentRow: number, depth: number) => {
    for (const node of TREE.filter((n) => n.parent === parentId)) {
      rows.push({
        id: node.id,
        label: node.label,
        depth,
        parent: parentRow,
        hidden: hidden.has(node.id),
        marked: marked.has(node.id),
        examples: full ? (node.examples ?? null) : null,
        chips: chips.get(node.id) ?? [],
      })
      add(node.id, rows.length - 1, depth + 1)
    }
  }
  add(null, 0, 1)

  const chipNames = [...chips.values()].flat()
  const abbreviations = chipNames.filter((c) => ABBREVIATIONS[c]).map((c) => `${c}: ${ABBREVIATIONS[c]}`)
  const parts = [
    hidden.size > 0 ? 'Die Felder mit „?“ sind verdeckt.' : '',
    chipNames.length > 0
      ? `Hervorgehoben ist, wo ${listDe(chipNames)} ${chipNames.length === 1 ? 'steht' : 'stehen'}.`
      : targets.length > 0
        ? `Hervorgehoben ${targets.length === 1 ? 'ist' : 'sind'} ${listDe(targets.map((t) => nodeById(t)!.label))}.`
        : '',
    abbreviations.length > 0 ? `${abbreviations.join(', ')}.` : '',
  ].filter(Boolean)
  const caption = full
    ? 'Baum der Werkstoffgruppen mit Beispielen: ganz oben drei Gruppen, darunter ihre Zweige. Die Verbundwerkstoffe haben keine weitere Stufe.'
    : `Baum der Werkstoffgruppen: ${parts.join(' ')}`

  // Beschreibung: „Werkstoffe: Metalle (Eisenwerkstoffe (Stähle, …), …), …“
  const describe = (index: number): string => {
    const row = rows[index]
    const children = rows.map((r, i) => (r.parent === index ? i : -1)).filter((i) => i >= 0)
    const name = row.hidden ? 'verdecktes Feld' : row.label
    const extra = [row.examples ? `etwa ${row.examples}` : '', row.chips.length > 0 ? `hier ${listDe(row.chips)}` : ''].filter(Boolean).join(', ')
    const inner = [...children.map(describe), ...(extra ? [extra] : [])]
    return inner.length > 0 ? `${name} (${inner.join('; ')})` : name
  }
  return { kind: 'tree', id, caption, description: `Baum der Werkstoffgruppen: ${describe(0)}.`, rows }
}

// ---------------------------------------------------------------- Dichte-Skala

export type DensityDot = {
  readonly symbol: string
  readonly name: string
  // Dichte in g/cm³ und als Text mit Komma
  readonly value: number
  readonly text: string
  readonly group: MetalGroup
  readonly marked: boolean
}

export type DensityFigure = {
  readonly kind: 'density'
  readonly id: string
  readonly caption: string
  readonly description: string
  // Achse von 0 bis max (g/cm³); Grenze zwischen Leicht- und Schwermetallen
  readonly max: number
  readonly limit: number
  readonly dots: readonly DensityDot[]
  // Wasser zum Vergleich (knapp 1 g/cm³)
  readonly water: number
  // Dichte aus der Aufgabe (Marke), sonst null
  readonly sample: { readonly value: number; readonly text: string } | null
  // zweite Zahlenreihe in kg/m³
  readonly kg: boolean
}

const WATER = 1
const densityText = (r: Rational) => formatText(r, { significant: 3 })

function densityFigure(id: string, args: readonly string[]): DensityFigure | null {
  const marked: Metal[] = []
  let sample: Rational | null = null
  let kg = false
  for (const token of args) {
    if (token === 'kg') {
      kg = true
      continue
    }
    if (/^\d+(\.\d+)?$/.test(token)) {
      if (sample) return null
      sample = parseDecimal(token)
      continue
    }
    const metal = metalById(token)
    if (!metal || marked.includes(metal)) return null
    marked.push(metal)
  }
  const shown = METALS.filter((m) => TREE_EXAMPLE_METALS.includes(m.id) || marked.includes(m))
  const dots: DensityDot[] = shown
    .map((m) => ({ symbol: m.id, name: m.name, value: ratToNumber(densityOf(m)), text: densityText(densityOf(m)), group: m.group, marked: marked.includes(m) }))
    .sort((a, b) => a.value - b.value)
  const sampleValue = sample ? ratToNumber(sample) : null
  const top = Math.max(...dots.map((d) => d.value), sampleValue ?? 0)
  const max = top <= 11.5 ? 12 : 5 * Math.ceil((top + 0.5) / 5)
  const limitText = `${LIGHT_HEAVY_LIMIT} g/cm³`
  const sampleText = sample ? densityText(sample) : null
  const caption = [
    sample ? T`Die Marke zeigt die Dichte aus der Aufgabe: $\rho \approx ${formatLatex(sample, { significant: 3 })}\,\mathrm{g/cm^3}$. ` : '',
    T`Dichte in $\mathrm{g/cm^3}$ (Tabellenwerte bei Raumtemperatur). Die Grenze $${LIGHT_HEAVY_LIMIT}\,\mathrm{g/cm^3}$ trennt die Leicht- von den Schwermetallen; Wasser hat knapp $1\,\mathrm{g/cm^3}$.`,
    kg ? T` Die untere Zahlenreihe nennt dieselben Werte in $\mathrm{kg/m^3}$, denn $1\,\mathrm{g/cm^3} = 1000\,\mathrm{kg/m^3}$.` : '',
    dots.some((d) => d.group === 'eisen') ? ' Eisen ist ein Eisenwerkstoff: Die Einteilung nach der Dichte gilt nur für die Nichteisenmetalle.' : '',
  ].join('')
  const side = (group: MetalGroup) =>
    dots
      .filter((d) => d.group === group)
      .map((d) => `${d.name} ${d.text}`)
      .join(', ')
  const description = [
    `Dichte-Skala von 0 bis ${max} g/cm³ mit der Grenze bei ${limitText}.`,
    `Leichtmetalle: ${side('leicht')}.`,
    `Schwermetalle: ${side('schwer')}.`,
    dots.some((d) => d.group === 'eisen') ? `Eisenwerkstoff: ${side('eisen')}.` : '',
    'Wasser: 1.',
    sampleText ? `Marke: ${sampleText} g/cm³.` : '',
  ]
    .filter(Boolean)
    .join(' ')
  return {
    kind: 'density',
    id,
    caption,
    description,
    max,
    limit: LIGHT_HEAVY_LIMIT,
    dots,
    water: WATER,
    sample: sample && sampleText ? { value: sampleValue!, text: sampleText } : null,
    kg,
  }
}

// Id der Dichte-Skala mit der Dichte einer Aufgabe in g/cm³ (exakter Dezimalbruch) und wahlweise der Reihe in kg/m³
export function densityFigureId(rhoGcm3: Rational, kg = false): string {
  const text = densityText(rhoGcm3).replace(',', '.')
  return `wk-dichte:${text}${kg ? ',kg' : ''}`
}

// ---------------------------------------------------------------- Zeitstrahl

export type PeriodId = 'stein' | 'bronze' | 'eisen' | 'antike' | 'mittelalter' | 'neuzeit'

export type Period = {
  readonly id: PeriodId
  readonly label: string
  // 0: Zeitalter nach dem wichtigsten Werkstoff, 1: Epochen nach Kultur und Technik
  readonly row: 0 | 1
  // Lage im Bild von 0 (früher) bis 1 (heute), nur die Reihenfolge zählt (keine Jahreszahlen, Regeln §5)
  readonly from: number
  readonly to: number
  readonly marked: boolean
}

export type TimelineFigure = {
  readonly kind: 'timeline'
  readonly id: string
  readonly caption: string
  readonly description: string
  readonly rows: readonly [string, string]
  readonly periods: readonly Period[]
  // Eisenzeit und Antike überlappen: hervorgehoben
  readonly overlap: boolean
}

// Für Europa stark vereinfacht (docs/WERKSTOFFKUNDE.md, Kapitel 1): Die Antike beginnt etwa mit der Eisenzeit und dauert
// länger; die Steinzeit reicht weit zurück, die Neuzeit bis heute. Breiten nach der Länge der Namen, nicht nach Jahren.
const PERIODS: readonly Omit<Period, 'marked'>[] = [
  { id: 'stein', label: 'Steinzeit', row: 0, from: 0, to: 0.2 },
  { id: 'bronze', label: 'Bronzezeit', row: 0, from: 0.2, to: 0.41 },
  { id: 'eisen', label: 'Eisenzeit', row: 0, from: 0.41, to: 0.59 },
  { id: 'antike', label: 'Antike', row: 1, from: 0.41, to: 0.65 },
  { id: 'mittelalter', label: 'Mittelalter', row: 1, from: 0.65, to: 0.85 },
  { id: 'neuzeit', label: 'Neuzeit', row: 1, from: 0.85, to: 1 },
]
const ROWS: readonly [string, string] = ['Zeitalter, benannt nach dem Werkstoff', 'Epochen, benannt nach Kultur und Technik']

function timelineFigure(id: string, args: readonly string[]): TimelineFigure | null {
  const marked = new Set<string>()
  let overlap = false
  for (const token of args) {
    if (token === 'ueberlappung') {
      overlap = true
      marked.add('eisen').add('antike')
    } else if (PERIODS.some((p) => p.id === token)) marked.add(token)
    else return null
  }
  const periods = PERIODS.map((p) => ({ ...p, marked: marked.has(p.id) }))
  const row = (r: 0 | 1) => listDe(periods.filter((p) => p.row === r).map((p) => p.label))
  const caption = [
    'Zeitstrahl für Europa, stark vereinfacht und ohne Jahreszahlen: oben die Zeitalter der Urgeschichte, benannt nach dem wichtigsten Werkstoff, unten die Epochen, benannt nach Kultur und Technik. Wann ein Zeitalter begann, war je nach Region verschieden.',
    overlap ? ' Eisenzeit und Antike überlappen, weil es zwei verschiedene Einteilungen sind.' : '',
  ].join('')
  const description = `Zeitstrahl in zwei Reihen. Oben nacheinander: ${row(0)}. Unten nacheinander: ${row(1)}. Die Antike beginnt etwa mit der Eisenzeit und dauert länger.`
  return { kind: 'timeline', id, caption, description, rows: ROWS, periods, overlap }
}

// ---------------------------------------------------------------- Zustandsdiagramme

export type PhaseFigure = {
  readonly kind: 'phase'
  readonly id: string
  readonly caption: string
  readonly description: string
  // gezeigte Systeme: eines, bei „typen“ je Typ ein Beispiel zum Umschalten
  readonly systems: readonly string[]
  // Namen der Felder (labeled); farbige Linien mit Legende (colored, mit Namen immer); nummerierte Felder zum Antippen
  // (numbered, nur ohne Namen; Nummern nach fieldOrder, Schritt 2c-1)
  readonly labeled: boolean
  readonly colored: boolean
  readonly numbered: boolean
  // nummerierte Linien zum Beschriften (Schritt 2c-2, nur ohne Namen und Farben; Nummern nach lineMarks)
  readonly lineNumbers: boolean
  readonly point: Pt | null
  readonly tie: boolean
  readonly interactive: boolean
  // hervorgehobene Linie (Id aus phaseDiagram.ts), z. B. für „Wie heißt die Linie?“ (Schritt 2b-1)
  readonly highlight: string | null
  // Senkrechte einer Legierung („s<c>“, Schritt 3b-2: Festigkeit bei etwas mehr B)
  readonly vertical: number | null
}

// Beispiele der Vorlesung je Typ (echte Systeme vereinfacht; das Peritektikum zeigt die Vorlesung nur schematisch)
export const TYPE_EXAMPLES: readonly string[] = ['fe-pb', 'cu-ni', 'bi-cd', 'ag-cu', 'ab-peritektisch-1']

const AXES_TEXT = 'Waagrecht steht der Anteil des rechten Stoffs in Gewichtsprozent, senkrecht die Temperatur.'

function phaseFigure(id: string, args: readonly string[]): PhaseFigure | null {
  const [first, ...rest] = args
  if (first === 'typen') {
    if (rest.length > 0) return null
    return {
      kind: 'phase',
      id,
      caption: `Die fünf Typen von Zweistoffsystemen mit je einem Beispiel: echte Systeme vereinfacht (Eckwerte aus Tabellen, Linien selbst gezeichnet), das peritektische erfunden. ${AXES_TEXT} Verschiebe Legierung und Temperatur: Feld, Konode und Anteile wandern mit.`,
      description: 'Zustandsdiagramm zum Umschalten zwischen den fünf Typen, mit Schiebereglern für Legierung und Temperatur.',
      systems: TYPE_EXAMPLES,
      labeled: true,
      colored: true,
      numbered: false,
      lineNumbers: false,
      point: null,
      tie: true,
      interactive: true,
      highlight: null,
      vertical: null,
    }
  }
  const system = first === undefined ? undefined : phaseSystemById(first)
  if (!system) return null
  let [labeled, colored, numbered, lineNumbers, point, tie, interactive, highlight, vertical] = [true, true, false, false, null as Pt | null, false, false, null as string | null, null as number | null]
  for (const token of rest) {
    const p = /^p(\d+(?:\.\d+)?)@(-?\d+(?:\.\d+)?)$/.exec(token)
    const l = /^l-([a-z-]+)$/.exec(token)
    const v = /^s(\d+(?:\.\d+)?)$/.exec(token)
    if (token === 'leer') [labeled, colored] = [false, false]
    else if (token === 'farbig') labeled = false
    else if (token === 'nummern') numbered = true
    else if (token === 'linien') lineNumbers = true
    else if (token === 'konode') tie = true
    else if (token === 'anfassen') interactive = true
    else if (p) point = { c: Number(p[1]), t: Number(p[2]) }
    else if (l) highlight = l[1]
    else if (v && vertical === null && Number(v[1]) > 0 && Number(v[1]) < 100) vertical = Number(v[1])
    else return null
  }
  const d = diagramOf(system)
  // Nummern nur ohne Namen der Felder (sonst verrieten die Namen, welches Feld gemeint ist)
  if (numbered && labeled) return null
  // Nummern der Linien nur ohne Namen und Farben (die Farben verrieten, welche Linien gleich heißen), nicht zusammen mit
  // Nummern der Felder und nur, wenn jede Nummer einen freien Platz hat
  const marks = lineNumbers ? lineMarks(d) : null
  if (lineNumbers && (labeled || colored || numbered || !marks)) return null
  if (highlight && !d.lines.some((line) => line.id === highlight)) return null
  const state = point ? stateAt(d, point.c, point.t) : null
  if (point && !state) return null
  if (tie && state?.phases.length !== 2) return null
  const name = systemName(system)
  const what = !labeled
    ? colored
      ? `Zustandsdiagramm eines Zweistoffsystems ${name} mit farbigen Linien, ohne Namen der Felder.`
      : `Zustandsdiagramm eines Zweistoffsystems ${name}, ohne Namen der Felder und Linien.`
    : system.source
      ? `Zustandsdiagramm ${name}, ${DIAGRAM_TYPE_NAMES[system.type]}; vereinfacht: Eckwerte aus Tabellen, Linien selbst gezeichnet.`
      : `Zustandsdiagramm eines erfundenen Systems ${name}, ${DIAGRAM_TYPE_NAMES[system.type]}.`
  const pointText = point ? ` Der Punkt markiert die Legierung mit $${deLatex(point.c)}\\,\\%$ ${system.b} bei $${deLatex(point.t)}\\,^\\circ\\mathrm{C}$.` : ''
  const tieText = tie ? ' Die Konode durch den Punkt reicht waagrecht bis zu den Grenzen des Felds.' : ''
  const touchText = interactive ? ' Verschiebe Legierung und Temperatur: Feld, Konode und Anteile wandern mit.' : ''
  const highlightText = highlight ? ' Eine Linie ist dick hervorgehoben.' : ''
  const verticalText = vertical === null ? '' : ` Die senkrechte Linie markiert die Legierung mit $${deLatex(vertical)}\\,\\%$ ${system.b}.`
  const numberText = numbered ? ' Die Felder tragen Nummern.' : lineNumbers ? ' Die Linien tragen Nummern.' : ''
  const lines = [...new Set(d.lines.map((l) => LINE_NAMES[l.kind]))]
  const description = labeled
    ? `Zustandsdiagramm ${name}. Felder: ${listDe(d.fields.map((f) => f.name))}. Linien: ${listDe(lines)}.${state ? ` Der Punkt liegt im Feld ${state.field.name}.` : ''}`
    : `Zustandsdiagramm ${name} ${colored ? 'mit farbigen Linien und ohne Namen der Felder,' : 'ohne Beschriftung'} mit ${d.fields.length} Feldern und ${d.lines.filter(isCurveLine).length} gebogenen Linien.${numbered ? ` Die Felder sind von 1 bis ${d.fields.length} nummeriert, von oben nach unten und von links nach rechts.` : ''}${marks ? ` Die Linien sind von 1 bis ${marks.length} nummeriert, von oben nach unten und von links nach rechts.` : ''}`
  return {
    kind: 'phase',
    id,
    caption: `${what} ${AXES_TEXT}${pointText}${tieText}${touchText}${highlightText}${verticalText}${numberText}`,
    description,
    systems: [system.id],
    labeled,
    colored,
    numbered,
    lineNumbers,
    point,
    tie,
    interactive,
    highlight,
    vertical,
  }
}

// Zahl mit Dezimalkomma für Formeln (höchstens eine Nachkommastelle)
const deLatex = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1).replace('.', '{,}'))

// ---------------------------------------------------------------- Abkühlkurve neben dem Diagramm (Schritt 2c-1)

export type CoolingFigure = {
  readonly kind: 'cooling'
  readonly id: string
  readonly caption: string
  readonly description: string
  readonly system: string
  readonly c0: number
  // Diagramm mit Namen und farbigen Linien, Kurve mit Namen der Knicke und Haltepunkte
  readonly labeled: boolean
  // Abschnitte der Kurve nummeriert zum Antippen (Nummer i + 1 ist coolingCurve(…).pieces[i]); nur ohne Namen der Knicke
  readonly numbered: boolean
  // Gefügekreise (Schritt 3b-1): je Abschnitt ein Kreis unter dem Bild (structure.ts, coolingStages), Nummern an der Kurve
  readonly stages: readonly { readonly t: number; readonly halt: boolean; readonly structure: Structure; readonly text: string }[] | null
  readonly layout: number
}

const COOLING_EVENT_NAMES = { knick: 'Knick', halt: 'Haltepunkt', schwach: 'schwacher Knick' } as const

// „wk-ak:<System>,c<c₀>“: links das Zustandsdiagramm mit der Senkrechten bei c₀, rechts die Abkühlkurve dieser Legierung
// (engine/wk/coolingCurve.ts) auf derselben Temperaturachse; gestrichelte Linien verbinden jeden Knick und Haltepunkt mit der
// Linie, an der er entsteht. Zusätze: „leer“ (Diagramm ohne Namen, Linien einfarbig), „nummern“ (Abschnitte der Kurve
// nummeriert, ohne Namen der Knicke; mit „leer“ oder ohne). Ungültig: c₀ nicht zwischen 0 und 100, Knicke und Haltepunkte
// enger als 3 % der Temperaturspanne (im Bild nicht zu trennen).
function coolingFigure(id: string, args: readonly string[]): CoolingFigure | null {
  const [first, alloy, ...rest] = args
  const system = first === undefined ? undefined : phaseSystemById(first)
  const c = alloy === undefined ? null : /^c(\d+(?:\.\d+)?)$/.exec(alloy)
  if (!system || !c) return null
  const c0 = Number(c[1])
  if (!(c0 > 0 && c0 < 100)) return null
  let [labeled, numbered, withStages] = [true, false, false]
  for (const token of rest) {
    if (token === 'leer') labeled = false
    else if (token === 'nummern') numbered = true
    else if (token === 'gefuege') withStages = true
    else return null
  }
  if (numbered && withStages) return null
  const d = diagramOf(system)
  const curve = coolingCurve(d, c0)
  const range = system.tMax - system.tMin
  if (curve.events.some((e, i) => i > 0 && curve.events[i - 1].t - e.t < 0.03 * range)) return null
  // nummeriert: jeder Abschnitt lang genug für seine Nummer, die Nummern weit genug auseinander
  if (numbered && (pieceLengths(curve).some((x) => x < MIN_PIECE_LENGTH) || minMarkGap(curve) < MIN_MARK_GAP)) return null
  // Gefügekreise: kleinere Nummern an der Kurve (nicht zum Antippen), höchstens sechs Kreise nebeneinander
  const found = withStages ? coolingStages(d, c0) : null
  if (withStages && (!found || found.length > MAX_STAGES || pieceLengths(curve).some((x) => x < MIN_STAGE_PIECE) || minMarkGap(curve) < MIN_STAGE_GAP)) return null
  const stages = found?.map((x) => ({ ...x, text: structureText(x.structure) })) ?? null
  const name = systemName(system)
  const diagram = labeled ? `Links das Zustandsdiagramm ${name}` : `Links das Zustandsdiagramm ${name} ohne Beschriftung`
  const caption = [
    `${diagram} mit der Senkrechten bei $c_0 = ${deLatex(c0)}\\,\\%$ ${system.b}, rechts die Abkühlkurve dieser Legierung: Temperatur über der Zeit beim langsamen Abkühlen aus der Schmelze.`,
    'Gestrichelte Linien verbinden jeden Knick und Haltepunkt mit der Linie im Diagramm, an der er entsteht.',
    ...(numbered ? ['Die Abschnitte der Kurve tragen Nummern.'] : []),
    ...(stages ? ['Die Kreise darunter zeigen das Gefüge am Ende jedes Abschnitts (beim Haltepunkt in seiner Mitte), schematisch: Die Flächen entsprechen den Anteilen.'] : []),
  ].join(' ')
  const shapes = curve.pieces.map((_, i) => pieceShape(curve, i))
  const description =
    labeled && !numbered
      ? `Abkühlkurve der Legierung mit ${c0} % ${system.b} neben dem Zustandsdiagramm. Von oben nach unten: ${curve.events
          .map((e) => `${COOLING_EVENT_NAMES[e.kind]} bei ${e.kind === 'halt' ? '' : 'etwa '}${e.kind === 'halt' ? e.t : Math.round(e.t / 5) * 5} °C`)
          .join(', ')}.`
      : `Abkühlkurve der Legierung mit ${c0} % ${system.b} neben dem Zustandsdiagramm. ${
          numbered ? shapes.map((x, i) => `Abschnitt ${i + 1} ${x}`).join(', ') : `Die Kurve verläuft nacheinander ${listDe(shapes)}`
        }.`
  const withTexts = stages ? `${description} Gefüge: ${stages.map((x, i) => `${i + 1} ${x.text}`).join('; ')}.` : description
  return { kind: 'cooling', id, caption, description: withTexts, system: system.id, c0, labeled, numbered, stages, layout: layoutOf(system.id, c0) }
}

const MAX_STAGES = 6
const MIN_STAGE_PIECE = 14
const MIN_STAGE_GAP = 18

// Anordnung der Körner: hängt von System und Legierung ab, damit nicht jedes Bild gleich aussieht
const layoutOf = (system: string, c0: number) => ([...system].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) + Math.round(c0)) % LAYOUT_COUNT

// ---------------------------------------------------------------- Gefüge im Kreis (Schritt 3b-1)

export type StructureFigure = {
  readonly kind: 'structure'
  readonly id: string
  readonly caption: string
  readonly description: string
  readonly structure: Structure
  readonly layout: number
}

// „wk-gf:<System>,c<c₀>@<T>“: Gefüge der Legierung c₀ bei T nach langsamem Abkühlen (structure.ts), schematisch im Kreis mit
// Namen der Bestandteile. Zusätze: „f-<Fehler>“ (falsches Gefüge eines typischen Fehlers, WRONG_STRUCTURES, für Antworten),
// „g<n>“ (Anordnung der Körner; sonst aus System und Legierung). Ungültig: Punkt auf einer Linie, unmischbare Stoffe, ein
// Fehler, der hier nichts ändert.
function structureFigure(id: string, args: readonly string[]): StructureFigure | null {
  const [first, at, ...rest] = args
  const system = first === undefined ? undefined : phaseSystemById(first)
  const m = at === undefined ? null : /^c(\d+(?:\.\d+)?)@(-?\d+(?:\.\d+)?)$/.exec(at)
  if (!system || !m) return null
  const [c0, t] = [Number(m[1]), Number(m[2])]
  let wrong: WrongStructure | null = null
  let layout = layoutOf(system.id, c0)
  for (const token of rest) {
    const f = /^f-(.+)$/.exec(token)
    const g = /^g(\d)$/.exec(token)
    if (f && (WRONG_STRUCTURES as readonly string[]).includes(f[1]) && !wrong) wrong = f[1] as WrongStructure
    else if (g && Number(g[1]) < LAYOUT_COUNT) layout = Number(g[1])
    else return null
  }
  const d = diagramOf(system)
  const truth = structureAt(d, c0, t)
  const structure = wrong ? wrongStructure(d, c0, t, wrong) : truth
  if (!truth || !structure || (wrong && structureText(structure) === structureText(truth))) return null
  const caption = T`Gefüge der Legierung mit $c_0 = ${deLatex(c0)}\,\%$ ${system.b} bei $T = ${deLatex(t)}\,^\circ\mathrm{C}$ nach langsamem Abkühlen, schematisch: Die Flächen entsprechen den Anteilen.`
  return { kind: 'structure', id, caption, description: `Gefüge: ${structureText(structure)}.`, structure, layout }
}

// ---------------------------------------------------------------- Hebel auf der Konode (Schritt 3a-1)

// Enden des Hebels: Phasen eines Zweiphasenfelds oder (Gefügeanteile) Primärkristalle und Eutektikum E
export type LeverToken = 'S' | 'alpha' | 'beta' | 'A' | 'B' | 'E'

const LEVER_ENDS: Readonly<Record<LeverToken, { readonly symbol: string; readonly latex: string; readonly name: string }>> = {
  S: { symbol: 'S', latex: 'S', name: 'Schmelze' },
  alpha: { symbol: 'α', latex: String.raw`\alpha`, name: 'α-Mischkristalle' },
  beta: { symbol: 'β', latex: String.raw`\beta`, name: 'β-Mischkristalle' },
  A: { symbol: 'A', latex: String.raw`\mathrm{A}`, name: 'A-Kristalle' },
  B: { symbol: 'B', latex: String.raw`\mathrm{B}`, name: 'B-Kristalle' },
  E: { symbol: 'Eutektikum', latex: 'E', name: 'Eutektikum' },
}

export type LeverEnd = {
  readonly token: LeverToken
  readonly symbol: string
  // Zeichen in Formeln: w_{…} und c_{…} (Primärkristalle neben dem Eutektikum mit „prim“ bzw. „max“)
  readonly w: string
  readonly c: string
  readonly name: string
  readonly value: number
}

export type LeverFigure = {
  readonly kind: 'lever'
  readonly id: string
  readonly caption: string
  readonly description: string
  readonly left: LeverEnd
  readonly right: LeverEnd
  readonly c0: number
  // Arme nach ihrer Lage (a links, b rechts) und Anteile über Kreuz in % (gerundet wie in den Aufgaben)
  readonly a: number
  readonly b: number
  readonly wLeft: number
  readonly wRight: number
  readonly wLeftText: string
  readonly wRightText: string
  // Längen der Arme als Zahl, Anteilsbalken darunter
  readonly arms: boolean
  readonly shares: boolean
}

const leverNumber = (x: number) => String(x).replace('.', ',')

// Anteil in % aus zwei Längen, wie in den Rechnungen (drei gültige Ziffern) mit „=“ oder „≈“
export function leverShare(part: Rational, whole: Rational): { readonly value: Rational; readonly latex: string; readonly text: string; readonly sign: string } {
  const value = ratDiv(ratMul(rat(100), part), whole)
  const shown = roundSignificant(value).value
  return { value, latex: formatLatex(value), text: formatText(value), sign: ratEq(shown, value) ? '=' : String.raw`\approx` }
}

// Id des Hebels: „wk-hebel:<links>-<rechts>,<c links>,<c₀>,<c rechts>“ (in Gew.-% B, Dezimalpunkt), Zusätze „arme“ (Längen der
// Arme) und „anteile“ (Anteilsbalken und Anteile über Kreuz)
export function leverFigureId(left: LeverToken, right: LeverToken, cLeft: number, c0: number, cRight: number, extra: { arms?: boolean; shares?: boolean } = {}): string {
  return [`wk-hebel:${left}-${right}`, String(cLeft), String(c0), String(cRight), ...(extra.arms ? ['arme'] : []), ...(extra.shares ? ['anteile'] : [])].join(',')
}

// „wk-hebel:…“: die Konode als waagrechter Hebel mit der Legierung c₀ als Drehpunkt, links und rechts die Phasen an ihren
// Enden; Arme a (links) und b (rechts) als Klammern. Mit „anteile“ darunter ein Balken mit den Anteilen, gestrichelt über
// Kreuz mit den Armen verbunden (zum Ergebnis; unter der Frage verriete er die Antwort). Ungültig: unbekannte Enden, gleiche
// Enden, nicht 0 ≤ c_links < c₀ < c_rechts ≤ 100, E nicht neben genau einer festen Phase.
function leverFigure(id: string, args: readonly string[]): LeverFigure | null {
  const [pair, ...rest] = args
  const tokens = (pair ?? '').split('-')
  const isToken = (x: string | undefined): x is LeverToken => x !== undefined && x in LEVER_ENDS
  if (tokens.length !== 2 || !isToken(tokens[0]) || !isToken(tokens[1]) || tokens[0] === tokens[1]) return null
  const [lt, rt] = tokens as [LeverToken, LeverToken]
  if ((lt === 'E' || rt === 'E') && [lt, rt].some((x) => x === 'S')) return null
  const numbers = rest.slice(0, 3).map((x) => (/^\d+(\.\d+)?$/.test(x) ? parseDecimal(x) : null))
  if (numbers.length !== 3 || numbers.some((x) => x === null)) return null
  const [cl, c0, cr] = numbers as Rational[]
  let [arms, shares] = [false, false]
  for (const token of rest.slice(3)) {
    if (token === 'arme' && !arms) arms = true
    else if (token === 'anteile' && !shares) shares = true
    else return null
  }
  const [vl, v0, vr] = [cl, c0, cr].map(ratToNumber)
  if (!(vl >= 0 && vl < v0 && v0 < vr && vr <= 100)) return null
  const [a, b] = [ratSub(c0, cl), ratSub(cr, c0)]
  const whole = ratAdd(a, b)
  const [wl, wr] = [leverShare(b, whole), leverShare(a, whole)]
  const structure = lt === 'E' || rt === 'E'
  const end = (token: LeverToken, value: number): LeverEnd => {
    const e = LEVER_ENDS[token]
    const solid = token === 'alpha' || token === 'beta'
    return {
      token,
      symbol: e.symbol,
      w: structure && token !== 'E' ? String.raw`${e.latex},\text{prim}` : e.latex,
      c: structure && solid ? String.raw`${e.latex},\max` : e.latex,
      name: e.name,
      value,
    }
  }
  const [left, right] = [end(lt, vl), end(rt, vr)]
  const pct = (r: Rational) => String.raw`${formatLatex(r)}\,\%`
  const caption = [
    structure
      ? T`Hebel für die Gefügeanteile direkt unter der eutektischen Temperatur: links ${left.token === 'E' ? 'das Eutektikum' : `die Primärkristalle $${LEVER_ENDS[lt].latex}$`} bei $c_{${left.c}} = ${pct(cl)}$, rechts ${right.token === 'E' ? 'das Eutektikum' : `die Primärkristalle $${LEVER_ENDS[rt].latex}$`} bei $c_{${right.c}} = ${pct(cr)}$.`
      : T`Die Konode als Hebel: links $${LEVER_ENDS[lt].latex}$ bei $c_{${left.c}} = ${pct(cl)}$, rechts $${LEVER_ENDS[rt].latex}$ bei $c_{${right.c}} = ${pct(cr)}$.`,
    T` Der Drehpunkt liegt bei der Legierung $c_0 = ${pct(c0)}$ (alles in Gew.-% B).`,
    arms ? T` Arme: $a = c_0 - c_{${left.c}} = ${pct(a)}$ links, $b = c_{${right.c}} - c_0 = ${pct(b)}$ rechts.` : ' Arm $a$ liegt links vom Drehpunkt, Arm $b$ rechts.',
    shares
      ? T` Über Kreuz: $w_{${left.w}} = \frac{b}{a + b} ${wl.sign} ${wl.latex}\,\%$ und $w_{${right.w}} = \frac{a}{a + b} ${wr.sign} ${wr.latex}\,\%$.`
      : '',
  ].join('')
  const description = [
    `Hebel auf der Konode: links ${left.name} bei ${leverNumber(vl)} %, rechts ${right.name} bei ${leverNumber(vr)} %, Drehpunkt bei der Legierung mit ${leverNumber(v0)} % B.`,
    arms ? `Arm a ${formatText(a)} %, Arm b ${formatText(b)} %.` : '',
    shares ? `Anteile über Kreuz: ${left.name} ${wl.text} %, ${right.name} ${wr.text} %.` : '',
  ]
    .filter(Boolean)
    .join(' ')
  return {
    kind: 'lever',
    id,
    caption,
    description,
    left,
    right,
    c0: v0,
    a: ratToNumber(a),
    b: ratToNumber(b),
    wLeft: ratToNumber(wl.value),
    wRight: ratToNumber(wr.value),
    wLeftText: wl.text,
    wRightText: wr.text,
    arms,
    shares,
  }
}

// ---------------------------------------------------------------- Festigkeit über der Zusammensetzung (Schritt 3b-2)

export type StrengthFigure = {
  readonly kind: 'strength'
  readonly id: string
  readonly caption: string
  readonly description: string
  readonly system: string
  readonly labeled: boolean
  // nur die Kurve, ohne Diagramm darüber (Antworten in „Welcher Verlauf passt?“)
  readonly only: boolean
  readonly wrong: WrongStrength | null
  // markierte Legierung (Senkrechte durch Diagramm und Kurve)
  readonly c0: number | null
}

// „wk-rm:<System>“: oben das Zustandsdiagramm, darunter R_m über derselben Achse der Zusammensetzung (strength.ts), schematisch
// ohne Zahlen; Bänder unter dem Diagramm = Felder an seinem unteren Rand. Zusätze: „leer“ (Diagramm ohne Namen), „nur“ (nur die
// Kurve, für Antworten), „f-<Fehler>“ (falscher Verlauf eines typischen Fehlers, nur mit „nur“), „c<c₀>“ (markierte Legierung,
// mindestens 1 % von jeder Grenze eines Bands). Ungültig: ein Fehler, der hier nicht gilt.
function strengthFigure(id: string, args: readonly string[]): StrengthFigure | null {
  const [first, ...rest] = args
  const system = first === undefined ? undefined : phaseSystemById(first)
  if (!system) return null
  let [labeled, only, wrong, c0] = [true, false, null as WrongStrength | null, null as number | null]
  for (const token of rest) {
    const f = /^f-(.+)$/.exec(token)
    const c = /^c(\d+(?:\.\d+)?)$/.exec(token)
    if (token === 'leer' && labeled) labeled = false
    else if (token === 'nur' && !only) only = true
    else if (f && (WRONG_STRENGTHS as readonly string[]).includes(f[1]) && !wrong) wrong = f[1] as WrongStrength
    else if (c && c0 === null) c0 = Number(c[1])
    else return null
  }
  if (wrong && !only) return null
  const d = diagramOf(system)
  const curve = strengthCurve(d, wrong ?? undefined)
  if (!curve) return null
  const borders = strengthBands(d)
    .map((b) => b.to)
    .filter((x) => x < 100)
  if (c0 !== null && (c0 <= 0 || c0 >= 100 || borders.some((x) => Math.abs(c0! - x) < 1))) return null
  const shape = strengthShape(d, wrong ?? undefined)
  const name = systemName(system)
  const markText = c0 === null ? '' : T` Die senkrechte Linie markiert die Legierung mit $c_0 = ${deLatex(c0)}\,\%$ ${system.b}.`
  if (only) {
    return {
      kind: 'strength',
      id,
      caption: T`Verlauf von $R_m$ über der Zusammensetzung, schematisch ohne Zahlen.${markText}`,
      description: `Festigkeit über der Zusammensetzung: ${shape}.`,
      system: system.id,
      labeled,
      only,
      wrong,
      c0,
    }
  }
  const bands = strengthBands(d)
  const rim = bands.some((b) => b.solution)
  const mixed = bands.some((b) => !b.solution)
  const cE = system.type === 'eutectic' || system.type === 'eutecticSolubility' ? system.cE : null
  const ruleText = [
    rim ? `In einem Mischkristall steigt $R_m$ mit dem gelösten Anteil (Mischkristallverfestigung)${mixed ? '.' : ', deshalb liegt das Maximum zwischen den reinen Metallen.'}` : '',
    mixed ? `Im Feld mit zwei festen Phasen (grau hinterlegt) liegt $R_m$ etwa auf einer Geraden (gestrichelt)${cE === null ? '.' : T`; das feine Eutektikum bei $c_E = ${deLatex(cE)}\,\%$ ${system.b} liegt darüber.`}` : '',
  ]
    .filter(Boolean)
    .join(' ')
  const what = system.source ? `${name} (vereinfacht)` : `eines erfundenen Systems ${name}`
  return {
    kind: 'strength',
    id,
    caption: `Festigkeit $R_m$ unter dem Zustandsdiagramm ${what}, schematisch ohne Zahlen, nach langsamem Abkühlen. Die Bänder sind die Felder am unteren Rand des Diagramms. ${ruleText}${markText}`,
    description: `Zustandsdiagramm ${name}${labeled ? '' : ' ohne Beschriftung'}, darunter die Festigkeit über der Zusammensetzung: ${shape}.`,
    system: system.id,
    labeled,
    only,
    wrong,
    c0,
  }
}

// ---------------------------------------------------------------- σ-ε-Kurve des Zugversuchs (Schritt 4a-1)

export type TensileFigure = {
  readonly kind: 'tensile'
  readonly id: string
  readonly caption: string
  readonly description: string
  readonly spec: TensileSpec
  // Lupe für den steilen Anfang (Kasten rechts unten unter der Kurve)
  readonly lupe: boolean
  // Kennwerte mit Namen und Punkt (darunter ihre Werte) statt mit Nummern
  readonly labeled: boolean
  // Stellen auf der Kurve, mit Namen oder (zum Antippen, numbered) mit Nummern in der Reihenfolge von sortPoints
  readonly points: readonly TensilePointKind[]
  readonly numbered: boolean
  // Bereiche der Kurve nummeriert (mit Namen: Liste darunter)
  readonly regions: boolean
  readonly parallel: boolean
  readonly springBack: boolean
  // seit Schritt 4a-2b: großer Anfang statt der ganzen Kurve, Raster zum Ablesen, Liste der Kennwerte (mit Namen; mit Raster nur
  // mit „werte“, sonst verriete sie die Antwort), Punkt der Hookeschen Geraden bei der Dehnung slope (in %) mit Ablesehilfen
  readonly anfang: boolean
  readonly raster: boolean
  readonly values: boolean
  readonly slope: number | null
}

export const TENSILE_POINT_NAMES: Readonly<Record<TensilePointKind, string>> = {
  ReH: 'obere Streckgrenze',
  ReL: 'untere Streckgrenze',
  Rp: '0,2-%-Dehngrenze',
  tot02: 'Punkt bei 0,2 % Gesamtdehnung',
  Rm: 'Zugfestigkeit',
  bruch: 'Bruch',
}
const deNum = (x: number) => String(x).replace('.', ',')

// Id der σ-ε-Kurve: Kennwerte aus tensile.ts (tensileSpecId) und Zusätze
export const tensileFigureId = (specId: string, ...extras: readonly string[]) => [`wk-zv:${specId}`, ...extras].join(',')

// „wk-zv:<Kennwerte>“ (tensile.ts, tensileSpecId): σ-ε-Kurve aus erfundenen Kennwerten, Nennspannung über der Gesamtdehnung.
// Zusätze: „lupe“ (Kasten mit dem Anfang der Kurve), „namen“ (Kennwerte mit Namen: alle der Kurve außer dem Punkt bei 0,2 %
// Gesamtdehnung, die in der Lupe nur mit Lupe; mit „bereiche“ die Liste der Bereiche), „n-<Kennwerte>“ (Stellen nummeriert
// zum Antippen, mit Punkten getrennt, z. B. n-ReH.ReL.Rm.bruch; nicht mit „namen“ oder „bereiche“), „bereiche“ (die vier
// Bereiche nummeriert; nur ohne Lupe und mit ausgeprägter Streckgrenze), „parallele“ (0,2-%-Parallele in der Lupe, nur ohne
// ausgeprägte Streckgrenze), „rueck“ (Rückfederungsgeraden zu A_g und A, nur ohne Lupe). Seit Schritt 4a-2b: „anfang“ (nur der
// Anfang der Kurve, gedehnt über das ganze Bild, statt Lupe; nicht mit „lupe“, „bereiche“, „rueck“; Stellen nur die der Lupe,
// „parallele“ dann im großen Bild), „raster“ (Linien zum Ablesen, rasterOf; mit Namen gestrichelte Ablesehilfen zur σ-Achse und die
// Liste der Kennwerte nur mit „werte“), „werte“ (Liste der Kennwerte, nur mit „namen“), „e-<ε₀>“ (Punkt der Hookeschen Geraden bei
// ε₀ in % mit Ablesehilfen zu beiden Achsen, nur mit „anfang“). Ungültig, wenn die Nummern zu eng stehen (tensileLayout).
function tensileFigure(id: string, args: readonly string[]): TensileFigure | null {
  const [first, ...rest] = args
  const spec = first === undefined ? null : parseTensileSpec(first)
  if (!spec) return null
  let [lupe, labeled, regions, parallel, springBack, anfang, raster, values] = [false, false, false, false, false, false, false, false]
  let numbered: TensilePointKind[] | null = null
  let slope: number | null = null
  for (const token of rest) {
    if (token === 'lupe') lupe = true
    else if (token === 'namen') labeled = true
    else if (token === 'bereiche') regions = true
    else if (token === 'parallele') parallel = true
    else if (token === 'rueck') springBack = true
    else if (token === 'anfang') anfang = true
    else if (token === 'raster') raster = true
    else if (token === 'werte') values = true
    else if (/^e-\d+(\.\d+)?$/.test(token) && slope === null) slope = Number(token.slice(2))
    else if (token.startsWith('n-')) {
      const kinds = token.slice(2).split('.') as TensilePointKind[]
      if (numbered || kinds.some((k) => !(k in TENSILE_POINT_NAMES)) || new Set(kinds).size !== kinds.length) return null
      numbered = kinds
    } else return null
  }
  if (numbered && (labeled || regions)) return null
  if ((values && !labeled) || (slope !== null && !anfang)) return null
  const all = pointsOf(spec).filter((k) => k !== 'tot02' && (anfang ? IN_LUPE.includes(k) : lupe || !IN_LUPE.includes(k)))
  const points = numbered ? sortPoints(numbered) : labeled && !regions ? all : []
  if (!tensileLayout(spec, { lupe, points, regions, parallel, springBack, anfang, slope })) return null
  const name = TENSILE_CLASS_NAMES[spec.cls]
  const r = rasterOf(spec, anfang)
  const caption = [
    `σ-ε-Kurve ${name.genitive} mit erfundenen, aber typischen Kennwerten: Nennspannung σ über der Gesamtdehnung ε.`,
    ...(lupe ? ['Maßstäblich steht die Hookesche Gerade fast senkrecht. Die Lupe rechts unten zeigt den gestrichelt umrandeten Anfang der Kurve gedehnt.'] : []),
    ...(anfang ? ['Das Bild zeigt nur den Anfang der Kurve, in ε-Richtung stark gedehnt; die Kurve läuft rechts weiter.'] : []),
    ...(raster ? [`Rasterlinien alle ${deNum(r.y)} N/mm² und alle ${deNum(r.x)} %.`] : []),
    ...(numbered ? ['Die Nummern markieren Stellen der Kurve.'] : []),
    ...(regions ? ['Die Nummern markieren Bereiche der Kurve.'] : []),
    ...(parallel ? [`${lupe ? 'In der Lupe gestrichelt' : 'Gestrichelt'} die Parallele zur Hookeschen Geraden bei 0,2 % bleibender Dehnung.`] : []),
    ...(springBack
      ? ['Gestrichelt die Rückfederungsgeraden, parallel zur Hookeschen Geraden: Wo sie die ε-Achse treffen, liest man die bleibenden Dehnungen $A_g$ und $A$ ab. Maßstäblich stehen auch sie fast senkrecht.']
      : []),
    ...(slope !== null ? [`Gestrichelt abgelesen: ein Punkt der Hookeschen Geraden bei $\\varepsilon = ${deNum(slope).replace(',', '{,}')}\\,\\%$.`] : []),
  ].join(' ')
  const kindText = spec.yield.kind === 'ausgepraegt' ? 'mit ausgeprägter Streckgrenze' : 'ohne ausgeprägte Streckgrenze'
  const marks = numbered
    ? ` Nummern 1 bis ${points.length} an Stellen der Kurve${lupe ? `, davon ${points.filter((k) => IN_LUPE.includes(k)).length} in der Lupe` : ''}.`
    : regions
      ? ' Nummern 1 bis 4 an Bereichen der Kurve.'
      : points.length > 0
        ? ` Eingezeichnet: ${listDe(points.map((k) => TENSILE_POINT_NAMES[k]))}.`
        : ''
  const listed = labeled && (!raster || values)
  const valueText = listed ? ` R_m ${spec.Rm} N/mm², A_g ${deNum(spec.Ag)} %, A ${deNum(spec.A)} %.` : ''
  const view = lupe ? ', mit Lupe für den Anfang' : anfang ? ', nur der Anfang gedehnt' : ''
  return {
    kind: 'tensile',
    id,
    caption,
    description: `σ-ε-Kurve ${name.genitive} ${kindText}${view}${raster ? ', mit Raster' : ''}.${marks}${valueText}`,
    spec,
    lupe,
    labeled,
    points,
    numbered: numbered !== null,
    regions,
    parallel,
    springBack,
    anfang,
    raster,
    values: listed,
    slope,
  }
}

// ---------------------------------------------------------------- Zugprüfmaschine (Schritt 4a-2c)

export type MachineFigure = {
  readonly kind: 'machine'
  readonly id: string
  readonly caption: string
  readonly description: string
  // Teile mit Nummer, in der Reihenfolge der Nummern (numberOrder in machine.ts)
  readonly numbered: readonly MachinePart[]
  // Liste der Namen unter dem Bild
  readonly labeled: boolean
  // ein Teil farbig hervorgehoben, ohne Nummern
  readonly highlight: MachinePart | null
  // Ablauf auf Knopfdruck: Traverse fährt, Probe dehnt sich, schnürt ein und bricht, die Software zeichnet die Kurve
  readonly animated: boolean
}

export const machineFigureId = (...extras: readonly string[]) => (extras.length > 0 ? `wk-zpm:${extras.join(',')}` : 'wk-zpm')
export const numberedMachineId = (parts: readonly MachinePart[], labeled = false) => machineFigureId(`n-${numberOrder(parts).join('.')}`, ...(labeled ? ['namen'] : []))

const MACHINE_BASE = 'Zugprüfmaschine, schematisch von vorn'

// „wk-zpm“: Zugprüfmaschine mit allen Teilen nummeriert und ihren Namen darunter. Zusätze: „n-<Teile>“ (nur diese Teile
// nummeriert, mit Punkten getrennt, z. B. n-kraftmesszelle.extensometer; Nummern in der Reihenfolge von numberOrder), „namen“
// (Liste der Namen; ohne „n-…“ alle Teile), „h-<Teil>“ (ein Teil hervorgehoben, ohne Nummern), „ablauf“ (Abspielen, ohne Nummern).
function machineFigure(id: string, args: readonly string[]): MachineFigure | null {
  let numbered: MachinePart[] | null = null
  let [labeled, animated] = [false, false]
  let highlight: MachinePart | null = null
  for (const token of args) {
    if (token === 'namen' && !labeled) labeled = true
    else if (token === 'ablauf' && !animated) animated = true
    else if (token.startsWith('n-') && !numbered) {
      const list = token.slice(2).split('.')
      if (!list.every(isMachinePart) || new Set(list).size !== list.length) return null
      numbered = list
    } else if (token.startsWith('h-') && !highlight && isMachinePart(token.slice(2))) highlight = token.slice(2) as MachinePart
    else return null
  }
  if (args.length === 0) labeled = true
  if (labeled && !numbered) numbered = numberOrder(MACHINE_PARTS)
  if (numbered && numbered.join() !== numberOrder(numbered).join()) return null
  if ((highlight || animated) && (numbered || labeled)) return null
  if (highlight && animated) return null
  const shown = numbered ?? []
  const listed = shown.map((p, i) => `${i + 1} ${MACHINE_NAMES[p]}`).join(', ')
  const caption = animated
    ? `${MACHINE_BASE}. „Abspielen“ zeigt den Versuch bis zum Bruch.`
    : highlight
      ? `${MACHINE_BASE}. Ein Teil ist farbig hervorgehoben.`
      : labeled
        ? `${MACHINE_BASE}, mit den Namen der nummerierten Teile.`
        : `${MACHINE_BASE}, ${shown.length} Teile nummeriert.`
  const description = animated
    ? `${MACHINE_BASE}. Beim Abspielen fährt die Fahrtraverse nach oben, die Probe dehnt sich, schnürt sich ein und bricht; der Bildschirm zeichnet dabei die σ-ε-Kurve.`
    : highlight
      ? `${MACHINE_BASE}. Ein Teil ist farbig hervorgehoben; welches, ist die Frage.`
      : labeled
        ? `${MACHINE_BASE} mit Lastrahmen, zwei Traversen, Probe im Spannzeug, Kraftmesszelle, Extensometer, Motor, Steuerung, Bildschirm der Software, Handbedienung und offener Schutztür. Nummern: ${listed}.`
        : `${MACHINE_BASE} mit Lastrahmen, zwei Traversen, Probe im Spannzeug und den Geräten daneben. ${shown.length} Teile tragen die Nummern 1 bis ${shown.length}; welches welches ist, ist die Frage.`
  return { kind: 'machine', id, caption, description, numbered: shown, labeled, highlight, animated }
}

// ---------------------------------------------------------------- Proben (Schritt 4b-1)

export type SpecimenShape = 'rund' | 'flach'
// Maß der Probe in mm: Zahl, „?“ (gesucht) oder null (nur das Zeichen, ohne Wert)
export type SpecimenSize = number | '?' | null

export type SpecimenFigure = {
  readonly kind: 'specimen'
  readonly id: string
  readonly caption: string
  readonly description: string
  // gezeichnete Proben (beide: rund oben, flach unten)
  readonly shapes: readonly SpecimenShape[]
  readonly d0: SpecimenSize
  readonly a0: SpecimenSize
  readonly b0: SpecimenSize
  readonly l0: SpecimenSize
  // Namen der Teile (Kopf, Prüfbereich) am Bild
  readonly names: boolean
}

// Maß als Zahl für die Beschriftung (Dezimalkomma); in Texten der Bilder ohne KaTeX
export const sizeText = (x: number) => String(Math.round(x * 1000) / 1000).replace('.', ',')

export function specimenFigureId(shape: SpecimenShape | 'beide', sizes: { d0?: SpecimenSize; a0?: SpecimenSize; b0?: SpecimenSize; l0?: SpecimenSize } = {}, names = false): string {
  const token = (letter: string, v: SpecimenSize | undefined) => (v === undefined || v === null ? [] : [`${letter}${v}`])
  return [`wk-pr:${shape}`, ...token('d', sizes.d0), ...token('a', sizes.a0), ...token('b', sizes.b0), ...token('l', sizes.l0), ...(names ? ['namen'] : [])].join(',')
}

const SPECIMEN_NAMES: Readonly<Record<SpecimenShape, string>> = { rund: 'Rundprobe mit Gewindeköpfen', flach: 'Flachprobe mit Schulterköpfen' }

// „wk-pr:<rund|flach|beide>“: Probe für den Zugversuch, schematisch (nicht maßstäblich), mit Messlänge L₀ zwischen zwei Marken im
// Prüfbereich und dem Querschnitt daneben (Kreis mit d₀ bzw. Rechteck mit a₀ und b₀). Zusätze: „d<Zahl|?>“ (nur rund), „a<Zahl>“ und
// „b<Zahl>“ (nur flach), „l<Zahl|?>“ (Maße in mm; ohne Zusatz nur das Zeichen, „?“ = gesucht), „namen“ (Köpfe und Prüfbereich
// beschriftet). „beide“ zeigt beide Proben ohne Zahlen.
function specimenFigure(id: string, args: readonly string[]): SpecimenFigure | null {
  const [first, ...rest] = args
  if (first !== 'rund' && first !== 'flach' && first !== 'beide') return null
  const sizes: Record<'d' | 'a' | 'b' | 'l', SpecimenSize> = { d: null, a: null, b: null, l: null }
  let names = false
  for (const token of rest) {
    const m = /^([dabl])(\?|\d+(?:\.\d+)?)$/.exec(token)
    if (token === 'namen' && !names) names = true
    else if (m && sizes[m[1] as 'd'] === null) {
      if (m[2] === '?' && (m[1] === 'a' || m[1] === 'b')) return null
      sizes[m[1] as 'd'] = m[2] === '?' ? '?' : Number(m[2])
    } else return null
  }
  if (first === 'beide' && Object.values(sizes).some((v) => v !== null)) return null
  if (first === 'rund' && (sizes.a !== null || sizes.b !== null)) return null
  if (first === 'flach' && sizes.d !== null) return null
  const shapes: SpecimenShape[] = first === 'beide' ? ['rund', 'flach'] : [first]
  const said = (name: string, v: SpecimenSize) => (v === '?' ? `${name} gesucht` : v === null ? '' : `${name} ${sizeText(v)} mm`)
  const parts = first === 'rund' ? [said('Durchmesser', sizes.d), said('Messlänge', sizes.l)] : first === 'flach' ? [said('Dicke', sizes.a), said('Breite', sizes.b), said('Messlänge', sizes.l)] : []
  const listed = parts.filter((p) => p !== '')
  const caption =
    first === 'beide'
      ? 'Proben für den Zugversuch, schematisch: oben eine Rundprobe, unten eine Flachprobe, je mit der Messlänge $L_0$ im Prüfbereich und dem Querschnitt daneben.'
      : `${SPECIMEN_NAMES[first]}, schematisch und nicht maßstäblich: Messlänge $L_0$ zwischen zwei Marken im Prüfbereich, daneben der Querschnitt.`
  const description =
    first === 'beide'
      ? 'Zwei Proben für den Zugversuch: eine Rundprobe mit Gewindeköpfen und Durchmesser d0, darunter eine Flachprobe mit Schulterköpfen, Dicke a0 und Breite b0; bei beiden die Messlänge L0 zwischen zwei Marken im dünneren Prüfbereich.'
      : `${SPECIMEN_NAMES[first]} für den Zugversuch, Messlänge zwischen zwei Marken im dünneren Prüfbereich${listed.length > 0 ? `; ${listed.join(', ')}` : ''}.`
  return { kind: 'specimen', id, caption, description, shapes, d0: sizes.d, a0: sizes.a, b0: sizes.b, l0: sizes.l, names }
}

// ---------------------------------------------------------------- Kraft und Verlängerung verschiedener Proben (Schritt 4b-1)

export type ForceProbe = Probe & {
  // Buchstabe im Bild (A, B, C) und Maße als Text mit KaTeX
  readonly name: string
  readonly label: string
}

export type ForceFigure = {
  readonly kind: 'force'
  readonly id: string
  readonly caption: string
  readonly description: string
  readonly spec: TensileSpec
  readonly probes: readonly ForceProbe[]
  readonly mark: MarkKind | null
}

const PROBE_LETTERS = ['A', 'B', 'C']
const latexSize = (x: number) => sizeText(x).replace(',', '{,}')

// Probe als Zusatz der Id: „r<d₀>x<L₀>“ (Rundprobe) oder „s<S₀>x<L₀>“ (Querschnitt in mm²), Maße in mm
export const probeToken = (p: Probe) => (p.d0 !== undefined ? `r${p.d0}x${p.l0}` : `s${p.s0}x${p.l0}`)
export const forceFigureId = (specId: string, probes: readonly Probe[], mark: MarkKind | null = null) => [`wk-kv:${specId}`, ...probes.map(probeToken), ...(mark ? [mark] : [])].join(',')

function parseProbe(token: string, i: number): ForceProbe | null {
  const m = /^([rs])(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/.exec(token)
  if (!m) return null
  const [size, l0] = [Number(m[2]), Number(m[3])]
  if (!(size > 0 && l0 > 0)) return null
  const probe = m[1] === 'r' ? roundProbe(size, l0) : { s0: size, l0 }
  const first = m[1] === 'r' ? T`$d_0 = ${latexSize(size)}\,\mathrm{mm}$` : T`$S_0 = ${latexSize(size)}\,\mathrm{mm^2}$`
  return { ...probe, name: PROBE_LETTERS[i], label: T`${first}, $L_0 = ${latexSize(l0)}\,\mathrm{mm}$` }
}

// „wk-kv:<Kennwerte>,<Probe>,…“: Kraft über der Verlängerung für eine bis drei Proben aus demselben Werkstoff (Kennwerte wie bei
// „wk-zv“, Proben siehe probeToken), jede bis zu ihrer Höchstkraft; Umschalter auf Spannung und Dehnung, dort liegen alle auf
// einer Kurve. Zusatz „max“ oder „streck“: Punkt bei der Höchstkraft bzw. an der Streckgrenze (R_eH, sonst R_p0,2) auf jeder Kurve.
function forceFigure(id: string, args: readonly string[]): ForceFigure | null {
  const [first, ...rest] = args
  const spec = first === undefined ? null : parseTensileSpec(first)
  if (!spec) return null
  const last = rest[rest.length - 1]
  const mark: MarkKind | null = last === 'max' || last === 'streck' ? last : null
  const tokens = mark ? rest.slice(0, -1) : rest
  if (tokens.length < 1 || tokens.length > 3) return null
  const probes = tokens.map(parseProbe)
  if (probes.some((p) => p === null)) return null
  const list = probes as ForceProbe[]
  const name = TENSILE_CLASS_NAMES[spec.cls]
  const markText =
    mark === 'max'
      ? ' Der Punkt markiert die Höchstkraft.'
      : mark === 'streck'
        ? spec.yield.kind === 'ausgepraegt'
          ? ' Der Punkt markiert die obere Streckgrenze.'
          : ' Der Punkt markiert die Dehngrenze.'
        : ''
  const caption =
    list.length > 1
      ? `Kraft über der Verlängerung für ${list.length} Proben ${name.genitive}, jede bis zu ihrer Höchstkraft.${markText} „Spannung und Dehnung“ rechnet um: Dann liegen alle auf einer Kurve.`
      : `Kraft über der Verlängerung für eine Probe ${name.genitive}, bis zur Höchstkraft.${markText} „Spannung und Dehnung“ zeigt dieselbe Kurve als σ-ε-Kurve.`
  const description = `Kraft-Verlängerungs-Kurven ${name.genitive}: ${list.map((p) => `Probe ${p.name} mit Querschnitt ${sizeText(Math.round(p.s0 * 10) / 10)} mm² und Messlänge ${sizeText(p.l0)} mm`).join('; ')}. Größerer Querschnitt heißt höhere Kurve, längere Messlänge eine breitere; als Spannung und Dehnung decken sie sich.`
  return { kind: 'force', id, caption, description, spec, probes: list, mark }
}

// ---------------------------------------------------------------- Werkstoffe vergleichen (Schritt 4b-2)

export type CompareFigure = {
  readonly kind: 'compare'
  readonly id: string
  readonly caption: string
  readonly description: string
  // Werkstoff A und B (Kennwerte wie bei „wk-zv“)
  readonly specs: readonly TensileSpec[]
  // Ansicht am Anfang: ganze Kurven oder großer Anfang; Fläche unter den Kurven; Liste der Kennwerte darunter
  readonly view: CompareView
  readonly area: boolean
  readonly values: boolean
}

export const compareFigureId = (a: TensileSpec, b: TensileSpec, ...extras: readonly string[]) => [`wk-vg:${tensileSpecId(a)}`, tensileSpecId(b), ...extras].join(',')

const articleOf = (s: TensileSpec) => (s.cls === 'baustahl' || s.cls === 'verguetung' ? 'ein' : 'eine')
const valueList = (s: TensileSpec) =>
  [...(s.yield.kind === 'ausgepraegt' ? [`R_eH ${s.yield.ReH} N/mm²`, `R_eL ${s.yield.ReL} N/mm²`] : [`R_p0,2 ${s.yield.Rp} N/mm²`]), `R_m ${s.Rm} N/mm²`, `A ${deNum(s.A)} %`, `E ${s.E} GPa`].join(', ')

// „wk-vg:<Kennwerte A>,<Kennwerte B>“: σ-ε-Kurven zweier Werkstoffe A (durchgezogen) und B (gestrichelt) in einem Bild. Zusätze:
// „anfang“ (nur der Anfang beider Kurven, gedehnt: Hookesche Geraden und Beginn des Fließens), „flaeche“ (Fläche unter beiden Kurven
// getönt, nur ohne „anfang“), „werte“ (Liste der Kennwerte darunter). Die Oberfläche schaltet zwischen den Ansichten um.
function compareFigure(id: string, args: readonly string[]): CompareFigure | null {
  const [first, second, ...rest] = args
  const specs = [first, second].map((t) => (t === undefined ? null : parseTensileSpec(t)))
  if (specs.some((s) => s === null)) return null
  let [anfang, area, values] = [false, false, false]
  for (const token of rest) {
    if (token === 'anfang' && !anfang) anfang = true
    else if (token === 'flaeche' && !area) area = true
    else if (token === 'werte' && !values) values = true
    else return null
  }
  if (anfang && area) return null
  const [a, b] = specs as TensileSpec[]
  const names = [a, b].map((s) => TENSILE_CLASS_NAMES[s.cls].name)
  const caption = [
    'σ-ε-Kurven zweier Werkstoffe mit erfundenen, aber typischen Kennwerten: A durchgezogen, B gestrichelt.',
    anfang ? 'Gezeigt ist nur der Anfang, in ε-Richtung stark gedehnt; die Kurven laufen rechts weiter.' : 'Das × markiert jeweils den Bruch.',
    ...(area ? ['Getönt die Fläche unter jeder Kurve bis zum Bruch: die Arbeit je Volumen, die der Werkstoff bis zum Bruch aufnimmt.'] : []),
  ].join(' ')
  const valueText = values ? ` Kennwerte A: ${valueList(a)}; B: ${valueList(b)}.` : ''
  return {
    kind: 'compare',
    id,
    caption,
    // die Gruppen nur im Bild des Ergebnisses (mit Fläche): unter der Frage „steifer?“ verrieten sie die Antwort
    description: `Zwei σ-ε-Kurven, A durchgezogen, B gestrichelt${area ? `; A ${articleOf(a)} ${names[0]}, B ${articleOf(b)} ${names[1]}` : ''}${anfang ? ', nur der Anfang gedehnt' : ''}.${valueText}`,
    specs: [a, b],
    view: anfang ? 'anfang' : 'ganz',
    area,
    values,
  }
}

export type ClassesFigure = {
  readonly kind: 'classes'
  readonly id: string
  readonly caption: string
  readonly description: string
  // Klassen in der Reihenfolge der Nummern 1, 2, 3 und Fassung der Formen (compare.ts, CLASS_SHAPES)
  readonly order: readonly MaterialClass[]
  readonly variant: number
  // Namen statt Nummern an den Kurven
  readonly labeled: boolean
}

export const classesFigureId = (order: readonly MaterialClass[], variant: number, labeled = false) =>
  [`wk-wkl:${order.map((c) => CLASS_LETTER[c]).join('')}`, `v${variant}`, ...(labeled ? ['namen'] : [])].join(',')

const CLASS_SHAPE_TEXT: Readonly<Record<MaterialClass, string>> = {
  keramik: 'steigt sehr steil und gerade an und bricht früh, ohne zu fließen',
  metall: 'steigt steil an, fließt, verfestigt sich bis zu einem Maximum und fällt bis zum Bruch etwas ab',
  kunststoff: 'steigt flach an, bleibt niedrig und reicht sehr weit nach rechts',
}

// „wk-wkl:<drei Buchstaben>,v<Fassung>“: schematische σ-ε-Kurven (ohne Zahlen, nicht maßstäblich) von Keramik (k), Metall (m) und
// Thermoplast (t); die Buchstaben nennen die Klassen in der Reihenfolge der Nummern 1 bis 3. Zusatz „namen“: Namen statt Nummern.
function classesFigure(id: string, args: readonly string[]): ClassesFigure | null {
  const [first, second, ...rest] = args
  if (!first || !/^[kmt]{3}$/.test(first) || new Set(first).size !== 3) return null
  const m = /^v(\d)$/.exec(second ?? '')
  if (!m || Number(m[1]) >= CLASS_SHAPES.length) return null
  let labeled = false
  for (const token of rest) {
    if (token === 'namen' && !labeled) labeled = true
    else return null
  }
  const order = [...first].map((ch) => MATERIAL_CLASSES.find((c) => CLASS_LETTER[c] === ch)!)
  const caption = labeled
    ? 'σ-ε-Kurven von Keramik, Metall und Thermoplast, schematisch und nicht maßstäblich; das × markiert den Bruch.'
    : 'Drei σ-ε-Kurven, schematisch und nicht maßstäblich, mit den Nummern 1 bis 3; das × markiert den Bruch.'
  const description = labeled
    ? `Schematische σ-ε-Kurven ohne Zahlen: ${order.map((c) => `${MATERIAL_CLASS_NAMES[c]} ${CLASS_SHAPE_TEXT[c]}`).join('; ')}.`
    : `Schematische σ-ε-Kurven ohne Zahlen: ${order.map((c, i) => `Kurve ${i + 1} ${CLASS_SHAPE_TEXT[c]}`).join('; ')}.`
  return { kind: 'classes', id, caption, description, order, variant: Number(m[1]), labeled }
}

export type FractureFigure = {
  readonly kind: 'fracture'
  readonly id: string
  readonly caption: string
  readonly description: string
  readonly shown: readonly FractureKind[]
  // Namen unter den Proben
  readonly labeled: boolean
}

const FRACTURE_TEXT: Readonly<Record<FractureKind, string>> = {
  sproede: 'Bruchfläche glatt und quer zur Zugrichtung, keine Einschnürung: Der Querschnitt an der Bruchstelle ist so groß wie vorher',
  verformt: `deutliche Einschnürung zur Bruchstelle hin, Bruchfläche zerklüftet und viel kleiner als der Querschnitt vorher (etwa ${fractureZ('verformt')} % weniger)`,
}

// „wk-bruch:<sproede|verformt|beide>“: gebrochene Rundprobe von der Seite, daneben die Bruchfläche von oben mit dem Querschnitt vorher
// gestrichelt; „beide“ zeigt beide untereinander mit Namen. Zusatz „namen“ bei einer Probe: Name dazu.
function fractureFigure(id: string, args: readonly string[]): FractureFigure | null {
  const [first, ...rest] = args
  if (first !== 'sproede' && first !== 'verformt' && first !== 'beide') return null
  let labeled = first === 'beide'
  for (const token of rest) {
    if (token === 'namen' && !labeled) labeled = true
    else return null
  }
  const shown: FractureKind[] = first === 'beide' ? ['sproede', 'verformt'] : [first]
  const caption =
    first === 'beide'
      ? 'Zwei gebrochene Rundproben von der Seite, daneben jeweils die Bruchfläche von oben; gestrichelt der Querschnitt vor dem Versuch.'
      : 'Gebrochene Rundprobe von der Seite, daneben die Bruchfläche von oben; gestrichelt der Querschnitt vor dem Versuch.'
  const description = `${shown.map((k) => (labeled ? `${FRACTURE_NAMES[k]}: ${FRACTURE_TEXT[k]}` : `Gebrochene Probe: ${FRACTURE_TEXT[k]}`)).join('. ')}.`
  return { kind: 'fracture', id, caption, description, shown, labeled }
}

export type TrueStressFigure = {
  readonly kind: 'truestress'
  readonly id: string
  readonly caption: string
  readonly description: string
  readonly spec: TensileSpec
  // Brucheinschnürung als Zahl (0,6 = 60 %) und Stelle in der Einschnürung (0 am Maximum, 1 beim Bruch) oder null
  readonly z: number
  readonly mark: number | null
}

export const trueFigureId = (s: TensileSpec, zPercent: number, markPercent: number | null = null) =>
  [`wk-ws:${tensileSpecId(s)}`, `z${zPercent}`, ...(markPercent === null ? [] : [`p${markPercent}`])].join(',')

// „wk-ws:<Kennwerte>,z<Z in %>“: Nennspannung F/S₀ und wahre Spannung F/S über der Dehnung bis zum Bruch (Modell in compare.ts).
// Zusatz „p<u in %>“: Stelle in der Einschnürung (1 bis 99 % des Wegs vom Maximum zum Bruch) auf beiden Kurven.
function trueStressFigure(id: string, args: readonly string[]): TrueStressFigure | null {
  const [first, second, ...rest] = args
  const spec = first === undefined ? null : parseTensileSpec(first)
  const zm = /^z(\d{1,2})$/.exec(second ?? '')
  if (!spec || !zm || !trueValid(spec, Number(zm[1]) / 100)) return null
  let mark: number | null = null
  for (const token of rest) {
    const pm = /^p(\d{1,2})$/.exec(token)
    if (pm && mark === null && Number(pm[1]) >= 1) mark = Number(pm[1]) / 100
    else return null
  }
  const name = TENSILE_CLASS_NAMES[spec.cls]
  const caption = T`Nennspannung $\sigma = \frac{F}{S_0}$ (durchgezogen) und wahre Spannung $\sigma_w = \frac{F}{S}$ (gestrichelt) ${name.genitive} über der Dehnung bis zum Bruch, Brucheinschnürung $Z = ${zm[1]}\,\%$.${mark !== null ? ' Der Punkt markiert eine Stelle in der Einschnürung.' : ''}`
  const description = `Zwei Kurven ${name.genitive}: Die Nennspannung steigt bis R_m und fällt dann bis zum Bruch; die wahre Spannung liegt darüber und steigt bis zum Bruch weiter, am Ende steil.${mark !== null ? ' Ein Punkt in der Einschnürung ist auf beiden Kurven markiert.' : ''}`
  return { kind: 'truestress', id, caption, description, spec, z: Number(zm[1]) / 100, mark }
}

// ---------------------------------------------------------------- Ids

export type WkFigure =
  | TreeFigure
  | DensityFigure
  | TimelineFigure
  | PhaseFigure
  | CoolingFigure
  | LeverFigure
  | StructureFigure
  | StrengthFigure
  | TensileFigure
  | MachineFigure
  | SpecimenFigure
  | ForceFigure
  | CompareFigure
  | ClassesFigure
  | FractureFigure
  | TrueStressFigure
  | PropertyFigure
  | RodFigure
  | ConductorFigure
  | WallFigure

export const isWkFigureId = (id: string) => /^wk-(baum|dichte|zeit|zd|ak|hebel|gf|rm|zv|zpm|pr|kv|vg|wkl|bruch|ws|kw|stab|leiter|wand)(:|$)/.test(id)

export function wkFigureById(id: string): WkFigure | undefined {
  const colon = id.indexOf(':')
  const name = colon < 0 ? id : id.slice(0, colon)
  const args = colon < 0 ? [] : id.slice(colon + 1).split(',')
  if (args.some((a) => a === '')) return undefined
  const build =
    name === 'wk-baum'
      ? treeFigure
      : name === 'wk-dichte'
        ? densityFigure
        : name === 'wk-zeit'
          ? timelineFigure
          : name === 'wk-zd'
            ? phaseFigure
            : name === 'wk-ak'
              ? coolingFigure
              : name === 'wk-hebel'
                ? leverFigure
                : name === 'wk-gf'
                  ? structureFigure
                  : name === 'wk-rm'
                    ? strengthFigure
                    : name === 'wk-zv'
                      ? tensileFigure
                      : name === 'wk-zpm'
                        ? machineFigure
                        : name === 'wk-pr'
                          ? specimenFigure
                          : name === 'wk-kv'
                            ? forceFigure
                            : name === 'wk-vg'
                              ? compareFigure
                              : name === 'wk-wkl'
                                ? classesFigure
                                : name === 'wk-bruch'
                                  ? fractureFigure
                                  : name === 'wk-ws'
                                    ? trueStressFigure
                                    : name === 'wk-kw'
                                      ? propertyFigure
                                      : name === 'wk-stab'
                                        ? rodFigure
                                        : name === 'wk-leiter'
                                          ? conductorFigure
                                          : name === 'wk-wand'
                                            ? wallFigure
                                            : null
  return build?.(id, args) ?? undefined
}
