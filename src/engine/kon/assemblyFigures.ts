import { type Bracket, type Hole, LAGEN, type Mark, type Plate, type Pose, SHIFT_MAX, SHIFT_STEP, VERDICT_NAME, bracketCode, decodeBracket, decodePlate, patternById, plateCode, poseText, verdictOf } from './assembly.ts'
import { type Design, type PlanRow, decodeDesign, decodePlanRow, designCode, planCode } from './joining.ts'
import type { SpotSide } from './designSpots.ts'
import { type Joint, type JointTile, decodeTile } from './joints.ts'

// Bilder „Montagegerecht gestalten“ (M15 Schritt 3a), gerechnet aus assembly.ts, joints.ts und joining.ts, gezeichnet in ui/kon/PlateView.tsx,
// JointView.tsx und AssemblyView.tsx:
//   kon-platte:<Platte>[,<Lage>][,u]      Platte vor ihren Gewinden; Lage 0 bis 7 wie LAGEN, u: mit Urteil (Bohrungen grün oder rot)
//   kon-lagen:<Platte>,<Lage>-<Lage>…[,u] mehrere Lagen nebeneinander mit Nummern, u: mit Urteil statt Nummern
//   kon-versatz:<Bohrbild>,<links>-<unten>[,alle]   Bohrung oben rechts (oder alle) versetzt, die alte Stelle gestrichelt
//   kon-platte-spiel[:<Bohrbild>[,<links>-<unten>]]   Platte zum Anfassen: drehen, wenden, Bohrung versetzen, falsche Lagen zählen
//   kon-halter:<Halter>,<Halter>…         Halter nebeneinander mit Nummern (Lochabstand-Schraube-Höhe)
//   kon-fuegen:<Stelle>-gut|schlecht      eine Fügestelle, ohne Urteil
//   kon-stellen:<Stelle>-<Seite>,…        vier Fügestellen mit Nummern
//   kon-fasen                             Stift und Bohrung mit und ohne Fase, darunter die Fügezeit als Balken
//   kon-arbeitsplan:<Vorgang>-<Anzahl>-<s>,…   Tabelle eines Arbeitsplans
//   kon-bauvergleich:<A>,<B>,<Lohn>[,e]   zwei Bauweisen als Tabelle (Teile in Cent, Montage in Sekunden, Werkzeug in Euro); e: Montage in Euro
//   kon-bauweisen                         Integral-, Differentialbauweise und Baukasten in Bildern
//   kon-baugruppe:<Teil>=<Platte>|<Halter>+<Halter>,…   vier Teile einer Baugruppe mit Nummern
//   kon-kette                             Quelle, Handlung, Fehler, Folge

export type PartName = 'deckel' | 'flansch' | 'blende' | 'sensor' | 'schild' | 'fuss' | 'halter'
export const PART_NAME: Readonly<Record<PartName, string>> = { deckel: 'Deckel', flansch: 'Flansch', blende: 'Blende', sensor: 'Sensorplatte', schild: 'Schutzplatte', fuss: 'Fußplatte', halter: 'Halterpaar' }
export type Station = { readonly name: PartName; readonly plate: Plate } | { readonly name: PartName; readonly pair: readonly [Bracket, Bracket] }

export type AssemblyFigure =
  | { readonly kind: 'plate'; readonly plate: Plate; readonly pose: Pose; readonly turned: boolean; readonly judged: boolean }
  | { readonly kind: 'poses'; readonly plate: Plate; readonly poses: readonly number[]; readonly judged: boolean }
  | { readonly kind: 'shift'; readonly before: readonly Hole[]; readonly after: readonly Hole[] }
  | { readonly kind: 'plateplay'; readonly start: PlayStart }
  | { readonly kind: 'brackets'; readonly brackets: readonly Bracket[] }
  | { readonly kind: 'joint'; readonly joint: Joint; readonly side: SpotSide }
  | { readonly kind: 'joints'; readonly tiles: readonly JointTile[] }
  | { readonly kind: 'chamfers' }
  | { readonly kind: 'workplan'; readonly rows: readonly PlanRow[] }
  | { readonly kind: 'designs'; readonly split: Design; readonly whole: Design; readonly wage: number; readonly euros: boolean }
  | { readonly kind: 'builds' }
  | { readonly kind: 'stations'; readonly stations: readonly Station[] }
  | { readonly kind: 'errorchain' }
export type AssemblyKind = AssemblyFigure['kind']

// Platte zum Anfassen: regelmäßiges Bohrbild, dessen Bohrung oben rechts versetzt ist, und vier Bohrbilder zum Vorwählen
export type PlayStart = { readonly base: 'quadrat' | 'rechteck'; readonly left: number; readonly down: number }
export const PLAY_PRESETS: readonly (PlayStart & { readonly id: string; readonly name: string })[] = [
  { id: 'quadrat', name: 'Quadrat', base: 'quadrat', left: 0, down: 0 },
  { id: 'rechteck', name: 'Rechteck', base: 'rechteck', left: 0, down: 0 },
  { id: 'schraeg', name: 'Eine schräg versetzt', base: 'quadrat', left: 16, down: 16 },
  { id: 'seitlich', name: 'Eine zur Seite versetzt', base: 'quadrat', left: 20, down: 0 },
]
function playStart(rest: readonly string[]): PlayStart | null {
  const preset = PLAY_PRESETS.find((p) => p.id === (rest[0] ?? 'quadrat'))
  if (!preset || rest.length > 2) return null
  if (rest.length < 2) return { base: preset.base, left: preset.left, down: preset.down }
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(rest[1])
  const [left, down] = m ? [Number(m[1]), Number(m[2])] : [-1, -1]
  // nur Stellungen, die die Regler auch treffen
  const ok = (x: number) => x >= 0 && x <= SHIFT_MAX && x % SHIFT_STEP === 0
  return preset.id === preset.base && ok(left) && ok(down) ? { base: preset.base, left, down } : null
}

const isPose = (text: string) => /^[0-7]$/.test(text)

function stationOf(text: string): Station | null {
  const [name, code, ...more] = text.split('=')
  if (more.length > 0 || code === undefined || !(name in PART_NAME)) return null
  const plate = decodePlate(code)
  if (plate) return { name: name as PartName, plate }
  const pair = code.split('+').map(decodeBracket)
  return pair.length === 2 && pair.every((b) => b !== null) ? { name: name as PartName, pair: [pair[0]!, pair[1]!] } : null
}

const everyFound = <T>(list: readonly (T | null | undefined)[]): list is T[] => list.every((x) => x !== null && x !== undefined)

const withStart = (start: PlayStart | null): AssemblyFigure | null => start && { kind: 'plateplay', start }

export function assemblyFigure(name: string, rest: readonly string[]): AssemblyFigure | null {
  const bare = rest.length === 0
  switch (name) {
    case 'kon-fasen':
      return bare ? { kind: 'chamfers' } : null
    case 'kon-bauweisen':
      return bare ? { kind: 'builds' } : null
    case 'kon-kette':
      return bare ? { kind: 'errorchain' } : null
    case 'kon-platte-spiel':
      return withStart(playStart(rest))
    case 'kon-platte': {
      const plate = decodePlate(rest[0] ?? '')
      const flags = rest.slice(1)
      const judged = flags.at(-1) === 'u'
      const poses = judged ? flags.slice(0, -1) : flags
      if (!plate || poses.length > 1 || !poses.every(isPose)) return null
      return { kind: 'plate', plate, pose: LAGEN[Number(poses[0] ?? 0)], turned: poses.length === 1, judged }
    }
    case 'kon-lagen': {
      const plate = decodePlate(rest[0] ?? '')
      const poses = (rest[1] ?? '').split('-')
      const judged = rest[2] === 'u'
      if (!plate || rest.length > 3 || (rest.length === 3 && !judged) || poses.length < 3 || !poses.every(isPose) || new Set(poses).size !== poses.length) return null
      return { kind: 'poses', plate, poses: poses.map(Number), judged }
    }
    case 'kon-versatz': {
      const pattern = patternById(rest[0] ?? '')
      const m = /^(\d{1,2}(?:\.\d)?)-(\d{1,2}(?:\.\d)?)$/.exec(rest[1] ?? '')
      if (!pattern || pattern.round || !m || rest.length > 3 || (rest.length === 3 && rest[2] !== 'alle')) return null
      const [left, down] = [Number(m[1]), Number(m[2])]
      return { kind: 'shift', before: pattern.holes, after: pattern.holes.map((h, i) => (i === 0 || rest.length === 3 ? { ...h, x: h.x - left, y: h.y - down } : h)) }
    }
    case 'kon-halter': {
      const brackets = rest.map(decodeBracket)
      return brackets.length >= 2 && brackets.length <= 4 && everyFound(brackets) ? { kind: 'brackets', brackets } : null
    }
    case 'kon-fuegen': {
      const tile = decodeTile(rest[0] ?? '')
      return tile && rest.length === 1 ? { kind: 'joint', ...tile } : null
    }
    case 'kon-stellen': {
      const tiles = rest.map(decodeTile)
      return tiles.length === 4 && everyFound(tiles) && new Set(rest).size === 4 ? { kind: 'joints', tiles } : null
    }
    case 'kon-arbeitsplan': {
      const rows = rest.map(decodePlanRow)
      return rows.length >= 2 && everyFound(rows) && new Set(rows.map((r) => r.operation.id)).size === rows.length ? { kind: 'workplan', rows } : null
    }
    case 'kon-bauvergleich': {
      const [split, whole] = [decodeDesign(rest[0] ?? ''), decodeDesign(rest[1] ?? '')]
      const wage = /^\d{2}$/.test(rest[2] ?? '') ? Number(rest[2]) : 0
      if (!split || !whole || wage === 0 || rest.length > 4 || (rest.length === 4 && rest[3] !== 'e')) return null
      return { kind: 'designs', split, whole, wage, euros: rest.length === 4 }
    }
    case 'kon-baugruppe': {
      const stations = rest.map(stationOf)
      return stations.length === 4 && everyFound(stations) && new Set(stations.map((s) => s.name)).size === 4 ? { kind: 'stations', stations } : null
    }
  }
  return null
}

// ---------------------------------------------------------------- Ids

export const plateId = (plate: Plate, lage?: number, judged = false) => `kon-platte:${plateCode(plate)}${lage === undefined ? '' : `,${lage}`}${judged ? ',u' : ''}`
export const posesId = (plate: Plate, poses: readonly number[], judged = false) => `kon-lagen:${plateCode(plate)},${poses.join('-')}${judged ? ',u' : ''}`
export const ALL_POSES = [0, 1, 2, 3, 4, 5, 6, 7] as const
export const shiftId = (base: string, left: number, down: number, all = false) => `kon-versatz:${base},${left}-${down}${all ? ',alle' : ''}`
export const plateGameId = (start: string, left = 0, down = 0) => `kon-platte-spiel:${start}${left + down > 0 ? `,${left}-${down}` : ''}`
export const bracketsId = (list: readonly Bracket[]) => `kon-halter:${list.map(bracketCode).join(',')}`
export const chamferFigureId = 'kon-fasen'
export const buildsFigureId = 'kon-bauweisen'
export const errorChainId = 'kon-kette'
export const workplanId = (rows: readonly PlanRow[]) => `kon-arbeitsplan:${planCode(rows)}`
export const designsId = (split: Design, whole: Design, wage: number, euros: boolean) => `kon-bauvergleich:${designCode(split)},${designCode(whole)},${wage}${euros ? ',e' : ''}`
export const stationsId = (stations: readonly Station[]) => `kon-baugruppe:${stations.map((s) => `${s.name}=${'plate' in s ? plateCode(s.plate) : s.pair.map(bracketCode).join('+')}`).join(',')}`

// ---------------------------------------------------------------- Beschreibungen

// Kurzzeile unter einem Teil der Baugruppe
export const MARK_SHORT: Readonly<Record<Mark, string>> = { pfeil: 'Pfeil nach oben, vorn', seite: 'beschichtete Seite hinten', oben: 'Aussparung oben', egal: 'jede Lage richtig' }
export const MARK_SEEN: Readonly<Record<Mark, string>> = { pfeil: 'mit einem Pfeil', seite: 'mit einer beschichteten Seite', oben: 'mit einer Aussparung am Rand', egal: 'ohne Kennzeichen' }
const plateText = (p: Plate) => `Platte ${MARK_SEEN[p.mark]}, ${p.pattern.name}${p.collar ? ', hinten ein Bund' : ''}`

export function assemblyFigureText(f: AssemblyFigure): string {
  switch (f.kind) {
    case 'plate':
      return `${plateText(f.plate)}${f.turned ? `, ${poseText(f.pose)}` : ''}${f.judged ? `: ${VERDICT_NAME[verdictOf(f.plate, f.pose)]}` : ''}.`
    case 'poses':
      return `${plateText(f.plate)} in ${f.poses.length} Lagen. ${f.poses.map((p, i) => `Lage ${i + 1}: ${poseText(LAGEN[p])}${f.judged ? `, ${VERDICT_NAME[verdictOf(f.plate, LAGEN[p])]}` : ''}`).join('. ')}.`
    case 'shift':
      return 'Platte mit vier Bohrungen, die alten Stellen sind gestrichelt.'
    case 'plateplay':
      return 'Platte mit vier Bohrungen zum Drehen und Wenden. Die App zeigt, in welchen der acht Lagen sie sich anschrauben lässt.'
    case 'brackets':
      return f.brackets.map((b, i) => `Halter ${i + 1}: Lochabstand ${b.distance} mm, Schrauben M${b.screw}, Höhe ${b.height} mm`).join('. ') + '.'
    case 'joint':
      return f.joint.seen[f.side]
    case 'joints':
      return f.tiles.map((t, i) => `Stelle ${i + 1}: ${t.joint.seen[t.side]}`).join(' ')
    case 'chamfers':
      return 'Fügezeit im Vergleich: beide Teile scharfkantig 100 %, Bohrung angefast 70 %, Stift angefast 60 %.'
    case 'workplan':
      return `Arbeitsplan mit ${f.rows.length} Vorgängen: ${f.rows.map((r) => `${r.operation.name}, ${r.count}-mal je ${r.seconds} s`).join('; ')}.`
    case 'designs':
      return 'Tabelle mit zwei Bauweisen: Kosten der Teile, Montage und Werkzeug.'
    case 'builds':
      return 'Drei Bauweisen: ein Teil statt mehrerer, mehrere Teile statt eines, viele Ausführungen aus wenigen Grundteilen.'
    case 'stations':
      return f.stations.map((s, i) => `Teil ${i + 1}, ${PART_NAME[s.name]}: ${'plate' in s ? plateText(s.plate) : s.pair.map((b) => `Halter mit ${b.distance} mm Lochabstand, M${b.screw}, ${b.height} mm hoch`).join(' und ')}`).join('. ') + '.'
    case 'errorchain':
      return 'Kette aus vier Gliedern: Quelle, Handlung, Fehler, Folge.'
  }
}
