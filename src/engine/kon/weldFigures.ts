import type { SpotSide } from './designSpots.ts'
import { GAPS, GAP_SHAPES, type Gap, type GapShape, LAPS, SOLDERS, type Solder, gapById, solderById } from './soldering.ts'
import { type SolderSpot, type SolderTile, decodeSolderTile } from './solderSpots.ts'
import { type Letter, type WeldCase, sideOf, weldCaseById } from './weldCases.ts'
import { type WeldSpot, type WeldTile, decodeWeldTile } from './weldSpots.ts'
import { BOWS, type Beam, type Bow, SEAMS, type Seam, type Weld, type WeldSide, beamById } from './welding.ts'

// Bilder „Gestaltung von Schweißverbindungen“ und „Löten und Kleben“ (M15 Schritt 6), gerechnet aus welding.ts, weldSpots.ts, weldCases.ts,
// soldering.ts und solderSpots.ts, gezeichnet in ui/kon/BeamView.tsx, SeamView.tsx, WeldSpotView.tsx, WeldCaseView.tsx, SolderSpotView.tsx,
// GapView.tsx und SolderView.tsx:
//   kon-verzug:<Träger>-<Naht>-<Form>       Träger von der Seite; Naht ohne, oben, unten, beide; Form gerade, auf, ab, welle
//   kon-verzug-spiel[:<Träger>-<Seite>]     Verzug als Ablauf auf Knopfdruck
//   kon-kehlnaht[:<a>x<L>]                  Kehlnaht im Schnitt und von vorn mit Nahtdicke a und Länge L, ohne Zahlen oder mit
//   kon-naehte:<a>x<L>,…                    zwei bis vier Kehlnähte im selben Maßstab, mit Nummern
//   kon-naht-spiel                          Nahtdicke schieben: gleiche Tragfläche, das Schweißgut ändert sich
//   kon-schweiss:<Stelle>-gut|schlecht      eine Stelle am Schweißteil, ohne Urteil; kon-schweiss-stellen:… vier Stellen mit Nummern
//   kon-ausfuehrungen:<Fall>[,t]            zwei Ausführungen A und B nebeneinander; t: vertauscht
//   kon-loet:<Stelle>-gut|schlecht          eine Lötstelle; kon-loet-stellen:… vier Stellen mit Nummern
//   kon-spalt:<Teil>-<Spalt>[,lot]          Lötspalt am Bolzen oder zwischen Blechen; lot: nach dem Löten
//   kon-spalt-spiel                         Spaltbreite schieben: wie weit steigt das Lot?
//   kon-lote:<Lot>-<Lot>…[,<Betrieb>-<Bauteil>]  Schmelzbereiche der Lote auf einer Temperaturachse; mit Betriebstemperatur und Schmelzbeginn des Bauteils
//   kon-ueberlappung:<F>-<F>-<F>-<F>        Tragkraft (in Zehntel kN) zu den vier Überlappungen aus LAPS

export type WeldFigure =
  | { readonly kind: 'beam'; readonly beam: Beam; readonly seam: Seam; readonly bow: Bow }
  | { readonly kind: 'beamplay'; readonly beam: Beam; readonly side: WeldSide }
  | { readonly kind: 'fillet'; readonly weld: Weld | null }
  | { readonly kind: 'seams'; readonly welds: readonly Weld[] }
  | { readonly kind: 'seamplay' }
  | { readonly kind: 'weldspot'; readonly spot: WeldSpot; readonly side: SpotSide }
  | { readonly kind: 'weldspots'; readonly tiles: readonly WeldTile[] }
  | { readonly kind: 'weldcase'; readonly weldCase: WeldCase; readonly swapped: boolean }
  | { readonly kind: 'solderspot'; readonly spot: SolderSpot; readonly side: SpotSide }
  | { readonly kind: 'solderspots'; readonly tiles: readonly SolderTile[] }
  | { readonly kind: 'gap'; readonly shape: GapShape; readonly gap: Gap; readonly filled: boolean }
  | { readonly kind: 'gapplay' }
  | { readonly kind: 'solders'; readonly solders: readonly Solder[]; readonly window: { readonly service: number; readonly melts: number } | null }
  | { readonly kind: 'laps'; readonly forces: readonly number[] }
const KINDS: ReadonlySet<string> = new Set<WeldFigure['kind']>(['beam', 'beamplay', 'fillet', 'seams', 'seamplay', 'weldspot', 'weldspots', 'weldcase', 'solderspot', 'solderspots', 'gap', 'gapplay', 'solders', 'laps'])
export const isWeldFigure = <T extends { readonly kind: string }>(f: T | WeldFigure): f is WeldFigure => KINDS.has(f.kind)

// Naht zum Anfassen: feste Tragfläche, die Nahtdicke lässt sich schieben
export const SEAM_PLAY = { area: 1200, min: 3, max: 10, start: 8 } as const

function decodeWeld(text: string): Weld | null {
  const m = /^(\d{1,2}(?:\.\d)?)x(\d{1,4}(?:\.\d{1,2})?)$/.exec(text)
  const [a, l] = m ? [Number(m[1]), Number(m[2])] : [0, 0]
  return a >= 1 && a <= 20 && l >= 10 && l <= 3000 ? { a, l } : null
}

export function weldFigure(name: string, rest: readonly string[]): WeldFigure | null {
  const [one = '', two] = rest
  const single = rest.length === 1
  switch (name) {
    case 'kon-verzug': {
      const [b, seam, bow] = one.split('-')
      const beam = beamById(b)
      return single && beam && SEAMS.includes(seam as Seam) && BOWS.includes(bow as Bow) && one.split('-').length === 3 ? { kind: 'beam', beam, seam: seam as Seam, bow: bow as Bow } : null
    }
    case 'kon-verzug-spiel': {
      if (rest.length === 0) return { kind: 'beamplay', beam: beamById('flach')!, side: 'oben' }
      const [b, side] = one.split('-')
      const beam = beamById(b)
      return single && beam && (side === 'oben' || side === 'unten') && one.split('-').length === 2 ? { kind: 'beamplay', beam, side } : null
    }
    case 'kon-kehlnaht': {
      if (rest.length === 0) return { kind: 'fillet', weld: null }
      const weld = decodeWeld(one)
      return single && weld ? { kind: 'fillet', weld } : null
    }
    case 'kon-naehte': {
      const welds = rest.map(decodeWeld)
      return welds.length >= 2 && welds.length <= 4 && welds.every((w) => w !== null) ? { kind: 'seams', welds } : null
    }
    case 'kon-naht-spiel':
      return rest.length === 0 ? { kind: 'seamplay' } : null
    case 'kon-schweiss': {
      const tile = decodeWeldTile(one)
      return tile && single ? { kind: 'weldspot', ...tile } : null
    }
    case 'kon-schweiss-stellen': {
      const tiles = rest.map(decodeWeldTile)
      return tiles.length === 4 && tiles.every((t) => t !== null) && new Set(rest).size === 4 ? { kind: 'weldspots', tiles } : null
    }
    case 'kon-ausfuehrungen': {
      const weldCase = weldCaseById(one)
      return weldCase && (single || (rest.length === 2 && two === 't')) ? { kind: 'weldcase', weldCase, swapped: !single } : null
    }
    case 'kon-loet': {
      const tile = decodeSolderTile(one)
      return tile && single ? { kind: 'solderspot', ...tile } : null
    }
    case 'kon-loet-stellen': {
      const tiles = rest.map(decodeSolderTile)
      return tiles.length === 4 && tiles.every((t) => t !== null) && new Set(rest).size === 4 ? { kind: 'solderspots', tiles } : null
    }
    case 'kon-spalt': {
      const [shape, gap] = one.split('-')
      return one.split('-').length === 2 && GAP_SHAPES.some((s) => s.id === shape) && gapById(gap) && (single || (rest.length === 2 && two === 'lot')) ? { kind: 'gap', shape: shape as GapShape, gap: gap as Gap, filled: !single } : null
    }
    case 'kon-spalt-spiel':
      return rest.length === 0 ? { kind: 'gapplay' } : null
    case 'kon-lote': {
      const ids = one.split('-')
      if (rest.length > 2 || ids.length > SOLDERS.length || new Set(ids).size !== ids.length || !ids.every((id) => SOLDERS.some((s) => s.id === id))) return null
      const m = /^(\d{2,4})-(\d{3,4})$/.exec(two ?? '')
      if (two !== undefined && (!m || Number(m[1]) >= Number(m[2]))) return null
      return { kind: 'solders', solders: ids.map(solderById), window: m ? { service: Number(m[1]), melts: Number(m[2]) } : null }
    }
    case 'kon-ueberlappung': {
      const forces = one.split('-').map((x) => (/^\d{1,3}$/.test(x) ? Number(x) / 10 : 0))
      return single && forces.length === LAPS.length && forces.every((x, i) => x > (forces[i - 1] ?? 0)) ? { kind: 'laps', forces } : null
    }
  }
  return null
}

// ---------------------------------------------------------------- Ids

export const beamId = (beam: string, seam: Seam, bow: Bow) => `kon-verzug:${beam}-${seam}-${bow}`
export const beamPlayId = (beam?: string, side: WeldSide = 'oben') => `kon-verzug-spiel${beam === undefined ? '' : `:${beam}-${side}`}`
const weldCode = (w: Weld) => `${w.a}x${w.l}`
export const filletId = (w?: Weld) => `kon-kehlnaht${w ? `:${weldCode(w)}` : ''}`
export const seamsId = (welds: readonly Weld[]) => `kon-naehte:${welds.map(weldCode).join(',')}`
export const SEAM_PLAY_ID = 'kon-naht-spiel'
export const weldCaseId = (id: string, swapped: boolean) => `kon-ausfuehrungen:${id}${swapped ? ',t' : ''}`
export const gapId = (shape: GapShape, gap: Gap, filled = false) => `kon-spalt:${shape}-${gap}${filled ? ',lot' : ''}`
export const GAP_PLAY_ID = 'kon-spalt-spiel'
export const soldersId = (ids: readonly string[], window?: { readonly service: number; readonly melts: number }) => `kon-lote:${ids.join('-')}${window ? `,${window.service}-${window.melts}` : ''}`
export const lapsId = (forces: readonly number[]) => `kon-ueberlappung:${forces.map((x) => Math.round(10 * x)).join('-')}`

// ---------------------------------------------------------------- Beschreibungen

const de = (x: number, digits = 2) => String(Math.round(x * 10 ** digits) / 10 ** digits).replace('.', ',')
const SEAM_SEEN: Readonly<Record<Seam, string>> = { ohne: 'ohne Naht', oben: 'mit einer Naht auf der Oberseite', unten: 'mit einer Naht auf der Unterseite', beide: 'mit je einer Naht oben und unten' }
const BOW_SEEN: Readonly<Record<Bow, string>> = { gerade: 'Es ist gerade.', auf: 'Die Enden stehen nach oben, die Mitte liegt unten.', ab: 'Die Enden zeigen nach unten, die Mitte liegt oben.', welle: 'Es ist wellig.' }
export const beamSeen = (beam: Beam, seam: Seam, bow: Bow) => `Teil von der Seite (${beam.seen}), ${SEAM_SEEN[seam]}. ${BOW_SEEN[bow]}`

export function weldFigureText(f: WeldFigure): string {
  switch (f.kind) {
    case 'beam':
      return beamSeen(f.beam, f.seam, f.bow)
    case 'beamplay':
      return `Ein gerades Teil (${f.beam.seen}) wird auf der ${f.side === 'oben' ? 'Oberseite' : 'Unterseite'} geschweißt und kühlt ab. Dabei ändert es seine Gestalt.`
    case 'fillet':
      return f.weld ? `Kehlnaht im Schnitt und von vorn: Nahtdicke ${de(f.weld.a)} mm, Länge ${de(f.weld.l)} mm.` : 'Kehlnaht im Schnitt und von vorn: Die Nahtdicke a ist die Höhe des Dreiecks, die Länge L läuft an der Kante entlang.'
    case 'seams':
      return f.welds.map((w, i) => `Naht ${i + 1}: ${de(w.a)} mm dick, ${de(w.l)} mm lang.`).join(' ')
    case 'seamplay':
      return 'Eine Kehlnaht mit einstellbarer Nahtdicke. Die Länge ändert sich so mit, dass die Tragfläche gleich bleibt.'
    case 'weldspot':
    case 'solderspot':
      return f.spot.seen[f.side]
    case 'weldspots':
    case 'solderspots':
      return f.tiles.map((t, i) => `Stelle ${i + 1}: ${t.spot.seen[t.side]}`).join(' ')
    case 'weldcase':
      return `${f.weldCase.name}. ${(['A', 'B'] as Letter[]).map((x) => `Ausführung ${x}: ${f.weldCase[sideOf(x, f.swapped)]}`).join('. ')}.`
    case 'gap':
      return `${GAP_SHAPES.find((s) => s.id === f.shape)!.name}. ${GAPS.find((g) => g.id === f.gap)!.name}${f.filled ? `. ${GAPS.find((g) => g.id === f.gap)!.happens}` : ''}.`
    case 'gapplay':
      return 'Zwei Bleche stehen in flüssigem Lot. Der Spalt zwischen ihnen lässt sich verstellen, das Lot steigt verschieden hoch.'
    case 'solders':
      return `Schmelzbereiche auf einer Temperaturachse. ${f.solders.map((s) => `${s.name}: ${s.solidus} bis ${s.liquidus} °C`).join('. ')}.${f.window ? ` Betrieb bis ${f.window.service} °C, Bauteil schmilzt ab ${f.window.melts} °C.` : ''}`
    case 'laps':
      return `Tragkraft je Überlappung. ${LAPS.map((l, i) => `${l} mm: ${de(f.forces[i], 1)} kN`).join('. ')}.`
  }
}
