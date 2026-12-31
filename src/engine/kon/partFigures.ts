import type { SpotSide } from './designSpots.ts'
import { type Limits, POSES, type Pose, type PrintPart, type TestBody, FAULT_NAMES, checkPose, printPart } from './printShape.ts'
import { type PrintSpot, type PrintTile, decodePrintTile } from './printSpots.ts'

// Bilder zu „Gestaltung von 3D-Druck-Teilen“ (M15 Schritt 9): Ids und Bedeutung, gezeichnet in ui/kon/PrintPartView.tsx und PrintSpotView.tsx.
//   kon-pruefkoerper:<Winkel>-<Brücke>-<Auskragung>[,m][,s<Winkel>-<Brücke>-<Auskragung>]
//                                         Teil mit Schräge (1), Brücke (2) und Auskragung (3) und Maßen; m: gespiegelt; s: Stützen, die bei diesen Grenzen nötig sind
//   kon-ueberhang-spiel                   Winkel einer Schräge schieben und drucken
//   kon-schraege:<Höhe>-<Weite>[,w]       Schräge mit beiden Maßen; w: mit dem Winkel, der daraus folgt
//   kon-schraege-winkel:<Winkel>[,w]      Schräge mit dem Winkel zur Senkrechten; w: auch mit dem zum Druckbett
//   kon-drucklage:<Teil>-<Lage>[,k][,s]        Teil in einer Lage auf dem Druckbett (0 bis 3 Vierteldrehungen oder flach); k: mit Kraft, s: mit Stützen
//   kon-drucklagen:<Teil>-<Lage>.<Lage>…[,k][,s]  drei oder vier Lagen nebeneinander, nummeriert
//   kon-drucklage-spiel:<Teil>                 Teil von Lage zu Lage drehen: Stützen, Höhe und Schichten
//   kon-druckstelle:<Stelle>-<gut|schlecht>     eine Stelle
//   kon-druckstellen:<Stelle>-<…>,…       vier Stellen, nummeriert
//   kon-bahnen:<Anzahl>-<Düse>            Wand von oben aus nebeneinanderliegenden Bahnen, Maße in mm
//   kon-zapfen:<Zapfen>-<Spalt>[,l]       Zapfen im Loch mit Spalt ringsum; l: auch mit dem Durchmesser des Lochs
//   kon-fuellung                          drei Teile im Schnitt mit wenig, mittlerer und viel Füllung

export type PartFigure =
  | { readonly kind: 'testbody'; readonly body: TestBody; readonly mirror: boolean; readonly limits: Limits | null }
  | { readonly kind: 'overhangplay' }
  | { readonly kind: 'incline'; readonly height: number; readonly width: number; readonly solved: boolean }
  | { readonly kind: 'inclineangle'; readonly angle: number; readonly solved: boolean }
  | { readonly kind: 'bedpose'; readonly part: PrintPart; readonly pose: Pose; readonly load: boolean; readonly support: boolean }
  | { readonly kind: 'bedposes'; readonly part: PrintPart; readonly poses: readonly Pose[]; readonly load: boolean; readonly support: boolean }
  | { readonly kind: 'bedplay'; readonly part: PrintPart }
  | { readonly kind: 'printspot'; readonly spot: PrintSpot; readonly side: SpotSide }
  | { readonly kind: 'printspots'; readonly tiles: readonly PrintTile[] }
  | { readonly kind: 'tracks'; readonly count: number; readonly nozzle: number }
  | { readonly kind: 'pin'; readonly pin: number; readonly gap: number; readonly hole: boolean }
  | { readonly kind: 'infill' }

const KINDS: readonly string[] = ['testbody', 'overhangplay', 'incline', 'inclineangle', 'bedpose', 'bedposes', 'bedplay', 'printspot', 'printspots', 'tracks', 'pin', 'infill']
export const isPartFigure = (f: { readonly kind: string }): f is PartFigure => KINDS.includes(f.kind)

export const testBodyId = (b: TestBody, mirror = false, limits: Limits | null = null) => `kon-pruefkoerper:${b.angle}-${b.bridge}-${b.lip}${mirror ? ',m' : ''}${limits ? `,s${limits.angle}-${limits.bridge}-${limits.lip}` : ''}`
export const overhangPlayId = () => 'kon-ueberhang-spiel'
export const inclineId = (height: number, width: number, solved = false) => `kon-schraege:${height}-${width}${solved ? ',w' : ''}`
export const inclineAngleId = (angle: number, solved = false) => `kon-schraege-winkel:${angle}${solved ? ',w' : ''}`
type PoseOptions = { readonly load?: boolean; readonly support?: boolean }
const flags = ({ load = false, support = false }: PoseOptions) => `${load ? ',k' : ''}${support ? ',s' : ''}`
export const bedPoseId = (part: string, pose: Pose, options: PoseOptions = {}) => `kon-drucklage:${part}-${pose}${flags(options)}`
export const bedPosesId = (part: string, poses: readonly Pose[], options: PoseOptions = {}) => `kon-drucklagen:${part}-${poses.join('.')}${flags(options)}`
export const bedPlayId = (part: string) => `kon-drucklage-spiel:${part}`
export const tracksId = (count: number, nozzle: number) => `kon-bahnen:${count}-${nozzle}`
export const pinId = (pin: number, gap: number, hole = false) => `kon-zapfen:${pin}-${gap}${hole ? ',l' : ''}`
export const infillId = () => 'kon-fuellung'

const NUMBERS = /^\d+(\.\d+)?(-\d+(\.\d+)?)*$/
const numbers = (text: string, count: number): number[] | null => {
  const list = NUMBERS.test(text) ? text.split('-').map(Number) : []
  return list.length === count && list.every((x) => x > 0) ? list : null
}
const poseOf = (text: string): Pose | undefined => POSES.find((p) => String(p) === text)
function options(rest: readonly string[]): { load: boolean; support: boolean } | null {
  return rest.every((r, i) => (r === 'k' || r === 's') && rest.indexOf(r) === i) ? { load: rest.includes('k'), support: rest.includes('s') } : null
}

export function partFigure(name: string, rest: readonly string[]): PartFigure | null {
  const [one = '', ...more] = rest
  const single = rest.length === 1
  const bare = rest.length === 0
  switch (name) {
    case 'kon-pruefkoerper': {
      const n = numbers(one, 3)
      if (!n || n[0] < 20 || n[0] > 80 || n[1] > 40 || n[2] > 16) return null
      const mirror = more[0] === 'm'
      const last = mirror ? more.slice(1) : more
      const limits = last.length === 1 && last[0].startsWith('s') ? numbers(last[0].slice(1), 3) : null
      if (last.length > 0 && !limits) return null
      return { kind: 'testbody', body: { angle: n[0], bridge: n[1], lip: n[2] }, mirror, limits: limits && { angle: limits[0], bridge: limits[1], lip: limits[2] } }
    }
    case 'kon-ueberhang-spiel':
      return bare ? { kind: 'overhangplay' } : null
    case 'kon-schraege': {
      const n = numbers(one, 2)
      return n && n[0] / n[1] > 0.15 && n[0] / n[1] < 6 && (more.length === 0 || (more.length === 1 && more[0] === 'w')) ? { kind: 'incline', height: n[0], width: n[1], solved: more.length === 1 } : null
    }
    case 'kon-schraege-winkel': {
      const n = numbers(one, 1)
      return n && n[0] < 85 && (more.length === 0 || (more.length === 1 && more[0] === 'w')) ? { kind: 'inclineangle', angle: n[0], solved: more.length === 1 } : null
    }
    case 'kon-drucklage':
    case 'kon-drucklagen': {
      const m = /^([a-z]+)-([0-9a-z.]+)$/.exec(one)
      const part = m && printPart(m[1])
      const poses = m ? m[2].split('.').map(poseOf) : []
      const o = options(more)
      if (!part || !o || poses.some((p) => p === undefined) || new Set(poses).size !== poses.length || (o.load && !part.load)) return null
      const list = poses as Pose[]
      if (name === 'kon-drucklage') return list.length === 1 ? { kind: 'bedpose', part, pose: list[0], ...o } : null
      return list.length === 3 || list.length === 4 ? { kind: 'bedposes', part, poses: list, ...o } : null
    }
    case 'kon-drucklage-spiel': {
      const part = single ? printPart(one) : undefined
      return part ? { kind: 'bedplay', part } : null
    }
    case 'kon-druckstelle': {
      const tile = decodePrintTile(one)
      return tile && single ? { kind: 'printspot', ...tile } : null
    }
    case 'kon-druckstellen': {
      const tiles = rest.map(decodePrintTile)
      return tiles.length === 4 && tiles.every((t) => t !== null) && new Set(rest).size === 4 ? { kind: 'printspots', tiles } : null
    }
    case 'kon-bahnen': {
      const n = single ? numbers(one, 2) : null
      return n && Number.isInteger(n[0]) && n[0] >= 2 && n[0] <= 16 && n[1] <= 1.2 ? { kind: 'tracks', count: n[0], nozzle: n[1] } : null
    }
    case 'kon-zapfen': {
      const n = numbers(one, 2)
      return n && n[0] <= 20 && n[1] <= 2 && (more.length === 0 || (more.length === 1 && more[0] === 'l')) ? { kind: 'pin', pin: n[0], gap: n[1], hole: more.length === 1 } : null
    }
    case 'kon-fuellung':
      return bare ? { kind: 'infill' } : null
  }
  return null
}

const de = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',')
const POSE_TEXT = (pose: Pose) => (pose === 'flach' ? 'flach hingelegt' : pose === 0 ? 'so wie in der Grundlage' : `um ${90 * pose} Grad gedreht`)

// nur, was man sieht: nie, ob Stützen nötig sind oder die Lage gut ist (außer im gelösten Bild)
export function partFigureText(f: PartFigure): string {
  switch (f.kind) {
    case 'testbody':
      return `Ein Teil von der Seite auf dem Druckbett. Stelle 1: eine Schräge mit ${de(f.body.angle)} Grad gegen das Druckbett. Stelle 2: eine Öffnung, ${de(f.body.bridge)} mm breit, mit waagerechter Decke. Stelle 3: ein Rand, der ${de(f.body.lip)} mm vorsteht.${f.limits ? ' Orange: nötige Stützen.' : ''}`
    case 'overhangplay':
      return 'Eine Schräge aus Schichten auf dem Druckbett. Mit dem Regler wählt man ihren Winkel, der Knopf druckt sie.'
    case 'incline':
      return `Eine Schräge über dem Druckbett, ${de(f.height)} mm hoch und ${de(f.width)} mm weit.${f.solved ? ` Ihr Winkel gegen das Druckbett beträgt rund ${de(Math.round((Math.atan2(f.height, f.width) * 1800) / Math.PI) / 10)} Grad.` : ''}`
    case 'inclineangle':
      return `Eine Schräge über dem Druckbett, ihr Winkel zur Senkrechten beträgt ${de(f.angle)} Grad.${f.solved ? ` Gegen das Druckbett sind es ${de(90 - f.angle)} Grad.` : ''}`
    case 'bedpose':
      return `${f.part.name} auf dem Druckbett, ${POSE_TEXT(f.pose)}.${f.load ? ' Ein Pfeil zeigt die Kraft.' : ''}${f.support ? ' Orange: nötige Stützen.' : ''}`
    case 'bedposes':
      return `${f.part.name} in ${f.poses.length} Lagen auf dem Druckbett: ${f.poses.map((p, i) => `Lage ${i + 1} ${POSE_TEXT(p)}`).join(', ')}.${f.load ? ' Ein Pfeil zeigt jeweils die Kraft.' : ''}${f.support ? ` Orange: nötige Stützen. ${f.poses.map((p, i) => `Lage ${i + 1}: ${FAULT_NAMES[checkPose(f.part, p).fault]}`).join('. ')}.` : ''}`
    case 'bedplay':
      return `${f.part.name} auf dem Druckbett. Mit dem Knopf dreht man das Teil und sieht Stützen, Bauhöhe und die Richtung der Schichten.`
    case 'printspot':
      return f.spot.seen[f.side]
    case 'printspots':
      return `Vier Stellen. ${f.tiles.map((t, i) => `Stelle ${i + 1}: ${t.spot.seen[t.side]}`).join(' ')}`
    case 'tracks':
      return `Eine Wand von oben: ${f.count} gleich breite Bahnen liegen lückenlos nebeneinander, jede ${de(f.nozzle)} mm breit.`
    case 'pin':
      return `Ein Zapfen mit ${de(f.pin)} mm Durchmesser in einem Loch, ringsum ein Spalt von ${de(f.gap)} mm.${f.hole ? ` Das Loch hat ${de(f.pin + 2 * f.gap)} mm Durchmesser.` : ''}`
    case 'infill':
      return 'Drei gleiche Teile im Schnitt: das erste innen mit einem weiten Gitter, das zweite mit einem engeren, das dritte fast ganz voll.'
  }
}
