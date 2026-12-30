import type { SpotSide } from './designSpots.ts'
import { CONFLICTS, type Conflict } from './principles.ts'
import { type PrincipleTile, principleSpot } from './principleSpots.ts'
import { TOLERANCE_RANGE, type SurfacePart, type ToleranceChain, stepFor, surfacePart, toleranceChain } from './tolerances.ts'
import { WASTE_LEVELS, type WasteLevel, type WasteProduct, wasteProduct } from './sustain.ts'

// Bilder zu den Grundsätzen des Gestaltens (M15 Schritt 7): Ids und Bedeutung, gezeichnet in ui/kon/PrincipleSpotView.tsx, ToleranceView.tsx,
// SurfaceView.tsx und PrincipleView.tsx.
//   kon-grund:<Stelle>-gut|schlecht   eine Stelle; kon-grund-stellen:… vier Stellen mit Nummern
//   kon-toleranz:<Reihe>[,<µm>]       Kosten über der Toleranz als Treppe, mit Marke bei einer Toleranz
//   kon-toleranz-spiel[:<Reihe>]      dieselbe Treppe mit Regler
//   kon-flaechen:<Teil>,<i>-<i>…      Bauteil mit nummerierten Flächen (Nummern in dieser Reihenfolge)
//   kon-abfall[:<Produkt>,<i>-<i>…]   Rangfolge am Lebensende, mit Beispielen eines Produkts (alle oder diese Stufen)
//   kon-festlegen                     Konstruktion und Fertigung: wer legt Kosten fest, wo fallen sie an (nur die Richtung)
//   kon-waage:<Zielkonflikt>          was man gewinnt und was man dafür bezahlt

export type GrundFigure =
  | { readonly kind: 'principlespot'; readonly tile: PrincipleTile }
  | { readonly kind: 'principlespots'; readonly tiles: readonly PrincipleTile[] }
  | { readonly kind: 'tolerance'; readonly chain: ToleranceChain; readonly mark: number | null }
  | { readonly kind: 'toleranceplay'; readonly chain: ToleranceChain }
  | { readonly kind: 'surfaces'; readonly part: SurfacePart; readonly shown: readonly number[] }
  | { readonly kind: 'waste'; readonly product: WasteProduct | null; readonly levels: readonly WasteLevel[] }
  | { readonly kind: 'costshare' }
  | { readonly kind: 'balance'; readonly conflict: Conflict }

const KINDS: readonly string[] = ['principlespot', 'principlespots', 'tolerance', 'toleranceplay', 'surfaces', 'waste', 'costshare', 'balance']
export const isGrundFigure = (f: { readonly kind: string }): f is GrundFigure => KINDS.includes(f.kind)

export const toleranceId = (chain: ToleranceChain, mark?: number) => `kon-toleranz:${chain.id}${mark === undefined ? '' : `,${mark}`}`
export const tolerancePlayId = (chain?: ToleranceChain) => `kon-toleranz-spiel${chain ? `:${chain.id}` : ''}`
export const surfacesId = (part: SurfacePart, shown: readonly number[]) => `kon-flaechen:${part.id},${shown.join('-')}`
export const wasteId = (product?: WasteProduct, levels: readonly number[] = WASTE_LEVELS.map((_, i) => i)) => `kon-abfall${product ? `:${product.id},${levels.join('-')}` : ''}`
export const COST_SHARE_ID = 'kon-festlegen'
export const balanceId = (conflict: Conflict) => `kon-waage:${conflict.id}`

function tileOf(text: string): PrincipleTile | null {
  const m = /^([a-z]+)-(gut|schlecht)$/.exec(text)
  const spot = m && principleSpot(m[1])
  return spot ? { spot, side: m![2] as SpotSide } : null
}
// „0-2-3“ als Nummern, jede höchstens einmal und kleiner als count
function numbersOf(text: string | undefined, count: number): number[] | null {
  if (text === undefined || !/^\d(-\d)+$/.test(text)) return null
  const list = text.split('-').map(Number)
  return new Set(list).size === list.length && list.every((i) => i < count) ? list : null
}

export function grundFigure(name: string, rest: readonly string[]): GrundFigure | null {
  const [one = '', two] = rest
  switch (name) {
    case 'kon-grund': {
      const tile = rest.length === 1 ? tileOf(one) : null
      return tile && { kind: 'principlespot', tile }
    }
    case 'kon-grund-stellen': {
      const tiles = rest.map(tileOf)
      return tiles.length === 4 && tiles.every((t) => t !== null) && new Set(rest).size === 4 ? { kind: 'principlespots', tiles } : null
    }
    case 'kon-toleranz': {
      const chain = toleranceChain(one)
      if (!chain || rest.length > 2) return null
      if (two === undefined) return { kind: 'tolerance', chain, mark: null }
      const mark = /^\d{1,3}$/.test(two) ? Number(two) : 0
      return mark <= TOLERANCE_RANGE.coarse && stepFor(chain, mark) !== null ? { kind: 'tolerance', chain, mark } : null
    }
    case 'kon-toleranz-spiel': {
      const chain = toleranceChain(rest.length === 0 ? 'welle' : one)
      return chain && rest.length <= 1 ? { kind: 'toleranceplay', chain } : null
    }
    case 'kon-flaechen': {
      const part = surfacePart(one)
      const shown = part && rest.length === 2 ? numbersOf(two, part.surfaces.length) : null
      return part && shown ? { kind: 'surfaces', part, shown } : null
    }
    case 'kon-abfall': {
      if (rest.length === 0) return { kind: 'waste', product: null, levels: WASTE_LEVELS }
      const product = wasteProduct(one)
      const levels = rest.length === 2 ? numbersOf(two, WASTE_LEVELS.length) : null
      return product && levels && levels.every((l, i) => i === 0 || l > levels[i - 1]) ? { kind: 'waste', product, levels: levels.map((i) => WASTE_LEVELS[i]) } : null
    }
    case 'kon-festlegen':
      return rest.length === 0 ? { kind: 'costshare' } : null
    case 'kon-waage': {
      const conflict = rest.length === 1 ? CONFLICTS.find((c) => c.id === one) : undefined
      return conflict ? { kind: 'balance', conflict } : null
    }
  }
  return null
}

// nur, was man sieht, ohne zu werten
export function grundFigureText(f: GrundFigure): string {
  switch (f.kind) {
    case 'principlespot':
      return f.tile.spot.seen[f.tile.side]
    case 'principlespots':
      return f.tiles.map((t, i) => `Stelle ${i + 1}: ${t.spot.seen[t.side]}`).join(' ')
    case 'tolerance':
      return `Kosten je Stück über der Toleranz für ${f.chain.of}: vier Stufen, von links nach rechts ${f.chain.steps.map((s) => s.process).join(', ')}. Je enger die Toleranz, desto weiter rechts.`
    case 'toleranceplay':
      return `Kosten je Stück über der Toleranz für ${f.chain.of}, mit einem Regler für die Toleranz.`
    case 'surfaces':
      return `${f.part.name} im Schnitt mit nummerierten Flächen: ${f.shown.map((s, i) => `${i + 1} ${f.part.surfaces[s].name}`).join(', ')}.`
    case 'waste':
      return `Treppe von oben nach unten: ${f.levels.map((l) => (f.product ? `${l.name}, zum Beispiel ${f.product.acts[l.id]}` : l.name)).join('; ')}.`
    case 'costshare':
      return 'Zwei Balkenpaare: Die Konstruktion legt den größten Teil der Kosten fest, verursacht selbst aber nur einen kleinen Teil. Bei Material, Fertigung und Montage ist es umgekehrt.'
    case 'balance':
      return `Eine Waage zum Beispiel „${f.conflict.name}“, auf der einen Seite der Gewinn, auf der anderen der Preis dafür.`
  }
}
