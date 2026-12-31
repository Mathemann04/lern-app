import { type AmFigure, amFigure, amFigureText, isAmFigure } from './amFigures.ts'
import { type AssemblyFigure, assemblyFigure, assemblyFigureText } from './assemblyFigures.ts'
import { type BendFigure, bendFigure, bendFigureText, isBendFigure } from './bendFigures.ts'
import { type Defect, type PhaseId, SHRINK_PHASES, defectById } from './castDefects.ts'
import { type Graphite, graphiteById } from './castMetals.ts'
import { type CostFigure, costFigure, costFigureText } from './costFigures.ts'
import { type DinFigure, dinFigure, dinFigureText, isDinFigure } from './dinFigures.ts'
import { type GrundFigure, grundFigure, grundFigureText, isGrundFigure } from './grundFigures.ts'
import { type FeedingScene, cavities, decodeScene } from './feeding.ts'
import { type Process, type ProcessId, PROCESSES } from './processes.ts'
import { type CoreMethod, type CoreMethodId, type MoldMark, type MoldPartId, type SandStep, type Workpiece, CORE_METHODS, MOLD_PARTS, SAND_STEPS, moldMarks, workpieceById } from './sandCasting.ts'
import { COST_FACTORS, EFFECT_OF, type Effect, GOALS, GOAL_NAME, type Goal, type Option, optionsOf, selectionCase } from './selection.ts'
import { type TurnFigure, isTurnFigure, turnFigure, turnFigureText } from './turnFigures.ts'
import { CHAIN_PARTS, type ChainMark, type ChainPartId, type ChainPoint, type ChainScale, SKETCH_VARIANTS, type SketchVariant, type ValueChain, chainMarks, chainPoints, decodeChain, leadTime, scaleOf, variantPoints } from './valueChain.ts'
import { type UmFigure, isUmFigure, umFigure, umFigureText } from './umFigures.ts'
import { type WeldFigure, isWeldFigure, weldFigure, weldFigureText } from './weldFigures.ts'
import { type PartFigure, isPartFigure, partFigure, partFigureText } from './partFigures.ts'

// Bilder in Konstruktion (M15): Ids und ihre Bedeutung; gezeichnet in ui/kon/. Ungültige Ids ergeben null (Tests prüfen jede Id,
// die in Fragen, Aufgaben und Karten steht).
//   kon-sand:<Werkstück>,<n>              Schritt n (1 bis 11) beim Sandguss von Hand
//   kon-ablauf:<Werkstück>                alle elf Schritte zum Durchblättern
//   kon-form:<Werkstück>[,rechts][,z-<Teil>][,n-<Teil>-<Teil>…]
//                                         geschlossene Sandform im Schnitt; mit Liste der Namen, mit z nur dieses Teil benannt und
//                                         hervorgehoben, mit n nur Nummern an diesen Teilen (in dieser Reihenfolge) ohne Namen;
//                                         rechts: gespiegelt, Einguss rechts
//   kon-kerne:<a>,<b>,<c>[,nummern]       drei Kernverfahren nebeneinander, mit Namen oder mit Nummern ohne Namen
//   kon-prinzip:<Verfahren>               Prinzipbild eines Gießverfahrens, ohne Namen
//   kon-baum[:<Verfahren>,…]              Verfahrensbaum, Verfahren hervorgehoben
// „Produktion und Verfahrenswahl“ (Schritt 1b):
//   kon-wert:<Kette>[,n-<Stelle>…][,s[-<Variante>][,m<h>-<€>]]
//                                         Wert über der Zeit (Treppe); n: nur Nummern an diesen Stellen, s: Skizze ohne Farben und
//                                         Namen, wahlweise falsch gezeichnet, m: gemeinsames Maß beider Achsen (valueChain.ts)
//   kon-treppe:<Kette>                    dieselbe Treppe zum Zusammenschieben
//   kon-auswahl:<Fall>,<Faktor>,<Zeilen>[,k]   Tabelle der Verfahren (selection.ts); k: nur Kosten, ohne Genauigkeit
//   kon-dreieck[:<bgs je Ziel>]           Zeit, Kosten, Qualität; b besser, g gleich, s schlechter
// „Gusswerkstoffe und Gießbarkeit“ (Schritt 1b):
//   kon-gefuege:<Graphit>[,<0–5>]         Gefüge unter dem Mikroskop, ohne Namen; Zahl: anderer Ausschnitt
//   kon-spirale:<a>[,<b>]                 Gießspirale, gefüllt zu a Prozent; zwei nebeneinander
//   kon-guss:<Teil>,<Speiser>[,n|,l]      Gussteil im Schnitt mit Speisern (feeding.ts), n: Nummern, l: mit Lunkern
//   kon-erstarren:<Teil>,<Speiser>        dasselbe Teil mit Regler: So wird es fest
//   kon-gussfehler:<Fehler>               ein Gussfehler, ohne Namen
//   kon-schwinden[:<a>-<b>-<c>]           Platzbedarf beim Abkühlen in drei Phasen; mit Reihenfolge: Nummern statt Namen
// „Kosten und Wirtschaftlichkeit“ (Schritt 2): kon-maschinen, kon-geraden, kon-regler, kon-wertverlust, kon-stueck in costFigures.ts
// „Montagegerecht gestalten“ (Schritt 3a): kon-platte, kon-lagen, kon-versatz, kon-platte-spiel, kon-halter, kon-fuegen, kon-stellen, kon-fasen,
// kon-arbeitsplan, kon-bauvergleich, kon-bauweisen, kon-baugruppe, kon-kette in assemblyFigures.ts
// „Gestaltung spanend gefertigter Teile“ (Schritt 3b): kon-welle, kon-bund, kon-sitze, kon-dreh, kon-grundloch, kon-zentrier, kon-spitzen,
// kon-absatz (je mit Unterarten) in turnFigures.ts
// „Biegen“ und „Gestaltung von Umformteilen“ (Schritt 5): kon-biegezone, kon-walzen, kon-biegefehler, kon-federn, kon-profil, kon-abwicklung,
// kon-abwickeln, kon-biegeloch, kon-biegeteil, kon-blech (je mit Unterarten) in bendFigures.ts
// „Gestaltung von Schweißverbindungen“ und „Löten und Kleben“ (Schritt 6): kon-verzug, kon-kehlnaht, kon-naehte, kon-schweiss, kon-ausfuehrungen,
// kon-loet, kon-spalt, kon-lote, kon-ueberlappung (je mit Unterarten) in weldFigures.ts
// „Einteilung nach DIN 8580“ (Schritt 7): kon-din, kon-teilchen, kon-zusammenhalt, kon-prozesskette in dinFigures.ts
// „Grundsätze des Gestaltens“ (Schritt 7): kon-grund, kon-toleranz, kon-flaechen, kon-abfall, kon-festlegen, kon-waage in grundFigures.ts
// „Grundlagen der Umformtechnik“ (Schritt 8): kon-stauchen, kon-stauchen-spiel, kon-quader, kon-walzart, kon-walzart-lauf, kon-walzenform, kon-fasern,
// kon-fliesskurve, kon-kornbild, kon-textur-spiel, kon-proben, kon-napf, kon-versetzungen in umFigures.ts
// „Additive Fertigungsverfahren“ (Schritt 9): kon-druckprinzip, kon-druckprinzip-lauf, kon-druckweg, kon-pyramide, kon-schichtstapel, kon-stufen,
// kon-stufen-spiel, kon-stueckkosten, kon-werkzeugkosten in amFigures.ts
// kon-pruefkoerper, kon-ueberhang-spiel, kon-schraege, kon-schraege-winkel, kon-drucklage, kon-drucklagen, kon-drucklage-spiel, kon-druckstelle,
// kon-druckstellen, kon-bahnen, kon-zapfen, kon-fuellung in partFigures.ts

export type KonFigure =
  | { readonly kind: 'sand'; readonly workpiece: Workpiece; readonly step: SandStep }
  | { readonly kind: 'flow'; readonly workpiece: Workpiece }
  | { readonly kind: 'mold'; readonly workpiece: Workpiece; readonly mirrored: boolean; readonly focus: MoldPartId | null; readonly named: boolean; readonly marks: readonly MoldMark[] }
  | { readonly kind: 'cores'; readonly methods: readonly CoreMethod[]; readonly named: boolean }
  | { readonly kind: 'process'; readonly process: Process }
  | { readonly kind: 'tree'; readonly marked: readonly ProcessId[] }
  | { readonly kind: 'value'; readonly chain: ValueChain; readonly points: readonly ChainPoint[]; readonly scale: ChainScale; readonly marks: readonly ChainMark[] | null; readonly sketch: boolean; readonly variant: SketchVariant | null }
  | { readonly kind: 'stairs'; readonly chain: ValueChain }
  | { readonly kind: 'options'; readonly rows: readonly Option[]; readonly tolerance: boolean }
  | { readonly kind: 'triangle'; readonly effects: Readonly<Record<Goal, Effect>> | null }
  | { readonly kind: 'graphite'; readonly graphite: Graphite; readonly turn: number }
  | { readonly kind: 'spiral'; readonly lengths: readonly number[] }
  | { readonly kind: 'casting'; readonly scene: FeedingScene; readonly mode: 'plain' | 'numbers' | 'cavity' }
  | { readonly kind: 'solidify'; readonly scene: FeedingScene }
  | { readonly kind: 'defect'; readonly defect: Defect }
  | { readonly kind: 'shrink'; readonly order: readonly PhaseId[] | null }
  | CostFigure
  | AssemblyFigure
  | TurnFigure
  | BendFigure
  | WeldFigure
  | DinFigure
  | GrundFigure
  | UmFigure
  | AmFigure
  | PartFigure

export { isKonFigureId } from './figureId.ts'

const isPart = (text: string): text is MoldPartId => MOLD_PARTS.some((p) => p.id === text)

function moldFigure(rest: readonly string[]): KonFigure | null {
  const workpiece = workpieceById(rest[0] ?? '')
  if (!workpiece) return null
  let mirrored = false
  let focus: MoldPartId | null = null
  let numbered: MoldPartId[] | null = null
  for (const flag of rest.slice(1)) {
    if (flag === 'rechts') mirrored = true
    else if (flag.startsWith('z-') && isPart(flag.slice(2))) focus = flag.slice(2) as MoldPartId
    else if (flag.startsWith('n-') && flag.slice(2).split('-').every(isPart)) numbered = flag.slice(2).split('-') as MoldPartId[]
    else return null
  }
  // Nummern und Hervorhebung zusammen verrieten die Antwort
  if (focus && numbered) return null
  if (numbered && new Set(numbered).size !== numbered.length) return null
  const all = moldMarks(workpiece, mirrored)
  const shown = numbered ?? (focus ? [focus] : MOLD_PARTS.map((p) => p.id))
  return { kind: 'mold', workpiece, mirrored, focus, named: numbered === null, marks: shown.map((id) => all.find((m) => m.part === id)!) }
}

const isChainPart = (text: string): text is ChainPartId => CHAIN_PARTS.some((p) => p.id === text)
const VALUE_FLAG = /^(n-|s$|s-|m)/

function valueFigure(rest: readonly string[]): KonFigure | null {
  const at = rest.findIndex((x) => VALUE_FLAG.test(x))
  const chain = decodeChain(at < 0 ? rest : rest.slice(0, at))
  if (!chain) return null
  let marks: ChainMark[] | null = null
  let sketch = false
  let variant: SketchVariant | null = null
  let scale = scaleOf(chain)
  for (const flag of at < 0 ? [] : rest.slice(at)) {
    const m = /^m(\d+(?:\.\d+)?)-(\d+)$/.exec(flag)
    if (flag.startsWith('n-') && flag.slice(2).split('-').every(isChainPart)) {
      const parts = flag.slice(2).split('-') as ChainPartId[]
      if (new Set(parts).size !== parts.length) return null
      const all = chainMarks(chain)
      marks = parts.map((p) => all.find((x) => x.part === p)!)
    } else if (flag === 's') sketch = true
    else if (flag.startsWith('s-') && SKETCH_VARIANTS.includes(flag.slice(2) as SketchVariant)) {
      sketch = true
      variant = flag.slice(2) as SketchVariant
    } else if (m && sketch) scale = { hours: Number(m[1]), value: Number(m[2]) }
    else return null
  }
  // Nummern und Skizze zusammen gibt es nicht; das gemeinsame Maß muss reichen
  const own = scaleOf(chain)
  if ((marks && sketch) || scale.hours < own.hours || scale.value < own.value) return null
  return { kind: 'value', chain, points: variant ? variantPoints(chain, variant) : chainPoints(chain), scale, marks, sketch, variant }
}

function optionsFigure(rest: readonly string[]): KonFigure | null {
  const c = selectionCase(rest[0] ?? '')
  const factor = /^\d$/.test(rest[1] ?? '') ? COST_FACTORS[Number(rest[1])] : undefined
  if (!c || factor === undefined || !/^\d(-\d)+$/.test(rest[2] ?? '') || rest.length > 4 || (rest.length === 4 && rest[3] !== 'k')) return null
  const all = optionsOf(c, factor)
  const rows = rest[2].split('-').map((i) => all[Number(i)])
  return rows.every((r) => r !== undefined) && new Set(rows).size === rows.length ? { kind: 'options', rows, tolerance: rest.length === 3 } : null
}

export function konFigure(id: string): KonFigure | null {
  if (id === 'kon-baum') return { kind: 'tree', marked: [] }
  if (id === 'kon-dreieck') return { kind: 'triangle', effects: null }
  if (id === 'kon-schwinden') return { kind: 'shrink', order: null }
  const at = id.indexOf(':')
  if (at < 0) return assemblyFigure(id, []) ?? turnFigure(id, []) ?? bendFigure(id, []) ?? weldFigure(id, []) ?? dinFigure(id, []) ?? grundFigure(id, []) ?? umFigure(id, []) ?? amFigure(id, []) ?? partFigure(id, [])
  const [name, rest] = [id.slice(0, at), id.slice(at + 1).split(',')]
  const process = (text: string) => PROCESSES.find((p) => p.id === text)
  switch (name) {
    case 'kon-sand': {
      const workpiece = workpieceById(rest[0])
      const n = /^\d{1,2}$/.test(rest[1] ?? '') ? Number(rest[1]) : 0
      const step = SAND_STEPS[n - 1]
      return rest.length === 2 && workpiece && step ? { kind: 'sand', workpiece, step } : null
    }
    case 'kon-ablauf': {
      const workpiece = workpieceById(rest[0])
      return rest.length === 1 && workpiece ? { kind: 'flow', workpiece } : null
    }
    case 'kon-form':
      return moldFigure(rest)
    case 'kon-kerne': {
      const named = rest[3] !== 'nummern'
      if (rest.length !== (named ? 3 : 4)) return null
      const methods = rest.slice(0, 3).map((m) => CORE_METHODS.find((c) => c.id === m))
      return methods.every((m) => m !== undefined) && new Set(methods).size === 3 ? { kind: 'cores', methods: methods as CoreMethod[], named } : null
    }
    case 'kon-prinzip': {
      const p = process(rest[0])
      return rest.length === 1 && p?.seen ? { kind: 'process', process: p } : null
    }
    case 'kon-baum': {
      const found = rest.map(process)
      return found.every((p) => p !== undefined && p.branch !== null) ? { kind: 'tree', marked: found.map((p) => p!.id) } : null
    }
    case 'kon-wert':
      return valueFigure(rest)
    case 'kon-treppe': {
      const chain = decodeChain(rest)
      return chain ? { kind: 'stairs', chain } : null
    }
    case 'kon-auswahl':
      return optionsFigure(rest)
    case 'kon-dreieck': {
      if (rest.length !== 1 || !/^[bgs]{3}$/.test(rest[0])) return null
      return { kind: 'triangle', effects: Object.fromEntries(GOALS.map((g, i) => [g, EFFECT_OF[rest[0][i]]])) as Record<Goal, Effect> }
    }
    case 'kon-gefuege': {
      const graphite = graphiteById(rest[0])
      return graphite && rest.length <= 2 && /^[0-5]$/.test(rest[1] ?? '0') ? { kind: 'graphite', graphite, turn: Number(rest[1] ?? 0) } : null
    }
    case 'kon-spirale':
      return rest.length <= 2 && rest.every((x) => /^\d{1,2}$/.test(x) && Number(x) >= 5 && Number(x) <= 95) ? { kind: 'spiral', lengths: rest.map(Number) } : null
    case 'kon-guss': {
      const scene = decodeScene(rest.slice(0, 2))
      if (!scene || rest.length > 3 || (rest.length === 3 && !['n', 'l'].includes(rest[2]))) return null
      return { kind: 'casting', scene, mode: rest[2] === 'n' ? 'numbers' : rest[2] === 'l' ? 'cavity' : 'plain' }
    }
    case 'kon-erstarren': {
      const scene = decodeScene(rest)
      return scene && rest.length === 2 ? { kind: 'solidify', scene } : null
    }
    case 'kon-gussfehler': {
      const defect = defectById(rest[0])
      return defect && rest.length === 1 ? { kind: 'defect', defect } : null
    }
    case 'kon-schwinden': {
      const order = rest[0].split('-')
      return rest.length === 1 && order.length === SHRINK_PHASES.length && SHRINK_PHASES.every((p) => order.includes(p.id)) ? { kind: 'shrink', order: order as PhaseId[] } : null
    }
  }
  return costFigure(name, rest) ?? assemblyFigure(name, rest) ?? turnFigure(name, rest) ?? bendFigure(name, rest) ?? weldFigure(name, rest) ?? dinFigure(name, rest) ?? grundFigure(name, rest) ?? umFigure(name, rest) ?? amFigure(name, rest) ?? partFigure(name, rest)
}

// Ids mit Nummern statt Namen (Beschriften, Antippen)
export const moldNumbersId = (w: Workpiece, mirrored: boolean, parts: readonly MoldPartId[]) => `kon-form:${w.id}${mirrored ? ',rechts' : ''},n-${parts.join('-')}`
export const moldNamesId = (w: Workpiece, mirrored: boolean) => `kon-form:${w.id}${mirrored ? ',rechts' : ''}`
export const moldFocusId = (w: Workpiece, mirrored: boolean, part: MoldPartId) => `${moldNamesId(w, mirrored)},z-${part}`
export const coresId = (order: readonly CoreMethodId[], numbered: boolean) => `kon-kerne:${order.join(',')}${numbered ? ',nummern' : ''}`

const branchText = (p: Process) => (p.branch === 'dauermodell' ? 'verlorene Form, Dauermodell' : p.branch === 'verlorenesmodell' ? 'verlorene Form, verlorenes Modell' : 'Dauerform')

// Beschreibung für Vorlesehilfen; Bilder mit Nummern verraten die Namen nicht
export function konFigureText(f: KonFigure): string {
  switch (f.kind) {
    case 'sand':
      return f.step.seen
    case 'flow':
      return `Sandguss von Hand in elf Bildern, Werkstück: ${f.workpiece.name}.`
    case 'mold':
      if (!f.named) return `Geschlossene Sandform im Schnitt mit ${f.marks.length} nummerierten Stellen.`
      if (f.focus) return `Geschlossene Sandform im Schnitt, hervorgehoben: ${MOLD_PARTS.find((p) => p.id === f.focus)!.name}.`
      return `Geschlossene Sandform im Schnitt mit ${MOLD_PARTS.map((p) => p.name).join(', ')}.`
    case 'cores':
      return f.methods.map((m, i) => `${f.named ? m.name : `Bild ${i + 1}`}: ${m.seen}`).join(' ')
    case 'process':
      return f.process.seen!
    case 'tree':
      return `Baum der Gießverfahren mit drei Ästen: ${f.marked.length > 0 ? `hervorgehoben ${f.marked.map((id) => { const p = PROCESSES.find((x) => x.id === id)!; return `${p.name} (${branchText(p)})` }).join(', ')}` : 'verlorene Form mit Dauermodell, verlorene Form mit verlorenem Modell, Dauerform'}.`
    case 'value':
      if (f.marks) return `Wert eines Teils über der Zeit als Linie mit ${f.marks.length} nummerierten Stellen.`
      if (f.sketch) return SKETCH_TEXT[f.variant ?? 'richtig']
      return `Wert eines Teils über der Zeit: ${valueText(f.chain)}`
    case 'stairs':
      return `Wert eines Teils über der Zeit, zum Zusammenschieben: ${valueText(f.chain)}`
    case 'options':
      return `Tabelle mit ${f.rows.length} Verfahren, ${f.tolerance ? 'Genauigkeit und ' : ''}Kosten.`
    case 'triangle':
      if (!f.effects) return 'Dreieck mit den Ecken Zeit, Kosten und Qualität, die aneinander ziehen.'
      return `Dreieck mit den Ecken Zeit, Kosten und Qualität: ${GOALS.map((g) => `${GOAL_NAME[g]} ${EFFECT_NAME[f.effects![g]]}`).join(', ')}.`
    case 'graphite':
      return f.graphite.seen
    case 'spiral':
      return f.lengths.length === 1 ? 'Gießspirale, ein Teil der Rinne ist gefüllt.' : `Zwei Gießspiralen, die ${f.lengths[0] > f.lengths[1] ? 'linke' : 'rechte'} ist weiter gefüllt.`
    case 'casting': {
      const { casting, risers } = f.scene
      const top = risers.length === 0 ? 'ohne Speiser' : risers.length === 1 ? `mit einem ${risers[0].thin ? 'dünnen ' : ''}Speiser` : 'mit zwei Speisern'
      if (f.mode === 'numbers') return `${casting.name} im Schnitt ${top}, ${casting.blocks.length + risers.length} nummerierte Stellen.`
      return `${casting.name} im Schnitt ${top}${f.mode === 'cavity' ? (cavities(casting, risers).length > 0 ? ', mit einem Hohlraum in einer dicken Stelle' : ', ohne Hohlraum im Teil') : ''}.`
    }
    case 'solidify':
      return `${f.scene.casting.name} im Schnitt, mit Regler für die Zeit: Dünne Stellen werden zuerst fest.`
    case 'defect':
      return f.defect.seen
    case 'shrink':
      if (f.order) return 'Platzbedarf des Metalls über der Temperatur mit drei nummerierten Stellen.'
      return `Platzbedarf des Metalls beim Abkühlen: ${SHRINK_PHASES.map((p) => p.name).join(', ')}.`
    case 'machines':
    case 'costs':
    case 'costplay':
    case 'asset':
    case 'pieces':
      return costFigureText(f)
    default:
      return isPartFigure(f) ? partFigureText(f) : isAmFigure(f) ? amFigureText(f) : isUmFigure(f) ? umFigureText(f) : isGrundFigure(f) ? grundFigureText(f) : isDinFigure(f) ? dinFigureText(f) : isWeldFigure(f) ? weldFigureText(f) : isBendFigure(f) ? bendFigureText(f) : isTurnFigure(f) ? turnFigureText(f) : assemblyFigureText(f)
  }
}

const hours = (x: number) => x.toString().replace('.', ',')
const valueText = (c: ValueChain) => `Die Linie steigt beim Bearbeiten und bleibt beim Liegen und beim Transport waagerecht, zusammen ${hours(leadTime(c))} Stunden.`
// Skizzen als Antwort: was man sieht, ohne zu werten
const SKETCH_TEXT: Readonly<Record<SketchVariant | 'richtig', string>> = {
  richtig: 'Die Linie beginnt über null, steigt in Stufen und verläuft dazwischen waagerecht.',
  faellt: 'Die Linie beginnt über null, steigt in Stufen und fällt dazwischen wieder ab.',
  immer: 'Die Linie beginnt über null und steigt gerade und ohne Pause bis zum Ende.',
  vertauscht: 'Die Linie beginnt über null, verläuft kurz waagerecht und steigt in den langen Abschnitten.',
  null: 'Die Linie beginnt bei null, steigt in Stufen und verläuft dazwischen waagerecht.',
}
const EFFECT_NAME: Readonly<Record<string, string>> = { '1': 'wird besser', '0': 'bleibt gleich', '-1': 'wird schlechter' }
