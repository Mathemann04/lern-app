import { type BendFault, bendFaultById } from './bendFaults.ts'
import { type BendSpot, type BendTile, decodeBendTile } from './bendSpots.ts'
import { formOf } from './bendShape.ts'
import { type Grain, type Profile, type Turn, bendLines, fibreLength, profileOk } from './bending.ts'
import type { SpotSide } from './designSpots.ts'

// Bilder „Biegen“ und „Gestaltung von Umformteilen“ (M15 Schritt 5), gerechnet aus bending.ts, bendShape.ts, bendFaults.ts und bendSpots.ts,
// gezeichnet in ui/kon/BendView.tsx, SpringView.tsx, BendHoleView.tsx, BendFaultView.tsx und BendSpotView.tsx:
//   kon-biegezone[:n]                     Bogen im Schnitt: außen gedehnt, innen gestaucht, Mitte elastisch; n: nur Nummern
//   kon-walzen:quer|laengs[,riss]         Blech von oben mit Walzrichtung und Biegekante; riss: mit Rissen an der Kante
//   kon-walzen:ab|ba                      dasselbe mit zwei Biegekanten A und B; ab: A liegt quer zur Walzrichtung, ba: B
//   kon-biegefehler:<Fehler>              ein Biegefehler, ohne Namen
//   kon-federn:<k·100>-<s>x<r>[,n]        Blech im Werkzeug und nach dem Loslassen; n: Nummern statt Namen
//   kon-federn-spiel[:<k·100>]            dasselbe zum Anfassen: Winkel am Werkzeug und Rückfederungsfaktor schieben, biegen, loslassen
//   kon-profil:<s>x<r>,<Schenkel>[,a|i]   gebogenes Profil im Schnitt, Schenkel wie 40l60l40 (l, r: Biegung nach links, rechts);
//                                         a: Außenmaße, i: Innenmaße
//   kon-abwicklung:<s>x<r>,<Schenkel>     flacher Zuschnitt mit gestrichelten Biegelinien, dabei steht nach oben oder nach unten
//   kon-abwickeln:<s>x<r>,<Schenkel>      gebogenes Teil, das sich auf Knopfdruck abwickelt
//   kon-biegeloch:<s>x<r>,<d>-<x>[,m]     Winkel mit Loch, Lochrand x mm von der Innenfläche des anderen Schenkels; m: mit Maßen
//   kon-biegeloch-spiel[:<x>]             Loch zum Anfassen: Abstand einstellen, biegen
//   kon-biegeteil:<s>x<r>,<y>-<x>-<b>     Teil mit Stufe (y hoch), Loch (Rand x von der Biegung) und Schenkel (b lang), je mit Nummer
//   kon-blech:<Stelle>-gut|schlecht       eine Stelle, ohne Urteil
//   kon-blech-stellen:<Stelle>-<Seite>,…  vier Stellen mit Nummern

export type BendFigure =
  | { readonly kind: 'bendzone'; readonly numbers: boolean }
  | { readonly kind: 'grain'; readonly grain: Grain | 'ab' | 'ba'; readonly cracked: boolean }
  | { readonly kind: 'bendfault'; readonly fault: BendFault }
  | { readonly kind: 'spring'; readonly k: number; readonly s: number; readonly r: number; readonly numbers: boolean }
  | { readonly kind: 'springplay'; readonly k: number }
  | { readonly kind: 'profile'; readonly profile: Profile; readonly dims: 'aussen' | 'innen' | 'leer' }
  | { readonly kind: 'flat'; readonly profile: Profile }
  | { readonly kind: 'unfold'; readonly profile: Profile }
  | { readonly kind: 'bendhole'; readonly s: number; readonly r: number; readonly d: number; readonly x: number; readonly dims: boolean }
  | { readonly kind: 'bendholeplay'; readonly x: number }
  | { readonly kind: 'bendpart'; readonly s: number; readonly r: number; readonly y: number; readonly x: number; readonly b: number }
  | { readonly kind: 'bendspot'; readonly spot: BendSpot; readonly side: SpotSide }
  | { readonly kind: 'bendspots'; readonly tiles: readonly BendTile[] }
const KINDS: ReadonlySet<string> = new Set<BendFigure['kind']>(['bendzone', 'grain', 'bendfault', 'spring', 'springplay', 'profile', 'flat', 'unfold', 'bendhole', 'bendholeplay', 'bendpart', 'bendspot', 'bendspots'])
export const isBendFigure = <T extends { readonly kind: string }>(f: T | BendFigure): f is BendFigure => KINDS.has(f.kind)

// Zonen des Bogens in der Reihenfolge ihrer Nummern
export const BEND_ZONES = [
  { id: 'aussen', name: 'Außenseite des Bogens', does: 'Hier wird das Blech gedehnt' },
  { id: 'kern', name: 'Mitte des Blechs', does: 'Hier verformt sich das Blech nur elastisch' },
  { id: 'innen', name: 'Innenseite des Bogens', does: 'Hier wird das Blech gestaucht' },
  { id: 'schenkel', name: 'Gerader Schenkel', does: 'Hier verformt sich das Blech gar nicht' },
] as const
export type BendZone = (typeof BEND_ZONES)[number]['id']

// Bereiche der Bilder zum Anfassen
export const SPRING_PLAY = { min: 88, max: 99, start: 94, angleMin: 85, angleMax: 105, goal: 90 } as const
export const HOLE_PLAY_BEND = { s: 3, r: 6, d: 8, min: 0, max: 18, start: 4 } as const

const SHEET = /^(\d{1,2}(?:\.\d)?)x(\d{1,2}(?:\.\d)?)$/
function decodeSheet(text: string | undefined): { s: number; r: number } | null {
  const m = SHEET.exec(text ?? '')
  const [s, r] = m ? [Number(m[1]), Number(m[2])] : [0, 0]
  return s >= 0.5 && r >= 0.5 ? { s, r } : null
}
function decodeProfile(rest: readonly string[]): Profile | null {
  const sheet = decodeSheet(rest[0])
  if (!sheet || !/^\d{1,3}(?:[lr]\d{1,3}){1,4}$/.test(rest[1] ?? '')) return null
  const profile: Profile = { ...sheet, legs: rest[1].split(/[lr]/).map(Number), turns: [...rest[1].replace(/\d/g, '')].map((c): Turn => (c === 'l' ? 1 : -1)) }
  return profileOk(profile) && formOf(profile.turns) ? profile : null
}

export function bendFigure(name: string, rest: readonly string[]): BendFigure | null {
  const bare = rest.length === 0
  switch (name) {
    case 'kon-biegezone':
      return bare ? { kind: 'bendzone', numbers: false } : rest.join() === 'n' ? { kind: 'bendzone', numbers: true } : null
    case 'kon-walzen': {
      const [grain, flag] = rest
      if (grain === 'ab' || grain === 'ba') return rest.length === 1 ? { kind: 'grain', grain, cracked: false } : null
      return (grain === 'quer' || grain === 'laengs') && rest.length <= 2 && (flag === undefined || flag === 'riss') ? { kind: 'grain', grain, cracked: flag === 'riss' } : null
    }
    case 'kon-biegefehler': {
      const fault = bendFaultById(rest[0] ?? '')
      return fault && rest.length === 1 ? { kind: 'bendfault', fault } : null
    }
    case 'kon-federn': {
      const m = /^(\d{2})-(.+)$/.exec(rest[0] ?? '')
      const sheet = decodeSheet(m?.[2])
      const k = Number(m?.[1])
      return sheet && k >= 85 && rest.length <= 2 && (rest[1] === undefined || rest[1] === 'n') ? { kind: 'spring', k, ...sheet, numbers: rest[1] === 'n' } : null
    }
    case 'kon-federn-spiel': {
      const k = bare ? SPRING_PLAY.start : /^\d{2}$/.test(rest[0]) ? Number(rest[0]) : 0
      return rest.length <= 1 && k >= SPRING_PLAY.min && k <= SPRING_PLAY.max ? { kind: 'springplay', k } : null
    }
    case 'kon-profil': {
      const profile = decodeProfile(rest)
      const flag = rest[2]
      return profile && rest.length <= 3 && (flag === undefined || flag === 'a' || flag === 'i') ? { kind: 'profile', profile, dims: flag === 'a' ? 'aussen' : flag === 'i' ? 'innen' : 'leer' } : null
    }
    case 'kon-abwicklung':
    case 'kon-abwickeln': {
      const profile = decodeProfile(rest)
      return profile && rest.length === 2 ? { kind: name === 'kon-abwicklung' ? 'flat' : 'unfold', profile } : null
    }
    case 'kon-biegeloch': {
      const sheet = decodeSheet(rest[0])
      const m = /^(\d{1,2})-(\d{1,2}(?:\.\d{1,2})?)$/.exec(rest[1] ?? '')
      return sheet && m && Number(m[1]) >= 2 && rest.length <= 3 && (rest[2] === undefined || rest[2] === 'm') ? { kind: 'bendhole', ...sheet, d: Number(m[1]), x: Number(m[2]), dims: rest[2] === 'm' } : null
    }
    case 'kon-biegeloch-spiel': {
      const x = bare ? HOLE_PLAY_BEND.start : /^\d{1,2}$/.test(rest[0]) ? Number(rest[0]) : -1
      return rest.length <= 1 && x >= HOLE_PLAY_BEND.min && x <= HOLE_PLAY_BEND.max ? { kind: 'bendholeplay', x } : null
    }
    case 'kon-biegeteil': {
      const sheet = decodeSheet(rest[0])
      const m = /^(\d{1,2}(?:\.\d{1,2})?)-(\d{1,2}(?:\.\d{1,2})?)-(\d{1,3})$/.exec(rest[1] ?? '')
      return sheet && m && rest.length === 2 && Number(m[1]) > 0 && Number(m[3]) > sheet.r + sheet.s ? { kind: 'bendpart', ...sheet, y: Number(m[1]), x: Number(m[2]), b: Number(m[3]) } : null
    }
    case 'kon-blech': {
      const tile = decodeBendTile(rest[0] ?? '')
      return tile && rest.length === 1 ? { kind: 'bendspot', ...tile } : null
    }
    case 'kon-blech-stellen': {
      const tiles = rest.map(decodeBendTile)
      return tiles.length === 4 && tiles.every((t) => t !== null) && new Set(rest).size === 4 ? { kind: 'bendspots', tiles } : null
    }
  }
  return null
}

// ---------------------------------------------------------------- Ids

export const bendZoneId = (numbers = false) => `kon-biegezone${numbers ? ':n' : ''}`
export const grainId = (grain: Grain | 'ab' | 'ba', cracked = false) => `kon-walzen:${grain}${cracked ? ',riss' : ''}`
export const springId = (k: number, s: number, r: number, numbers = false) => `kon-federn:${k}-${s}x${r}${numbers ? ',n' : ''}`
export const springPlayId = (k?: number) => `kon-federn-spiel${k === undefined ? '' : `:${k}`}`
const legsCode = (p: Profile) => p.legs.map((l, i) => `${l}${p.turns[i] === undefined ? '' : p.turns[i] > 0 ? 'l' : 'r'}`).join('')
const profileCode = (p: Profile) => `${p.s}x${p.r},${legsCode(p)}`
export const profileId = (p: Profile, dims: 'aussen' | 'innen' | 'leer' = 'leer') => `kon-profil:${profileCode(p)}${dims === 'aussen' ? ',a' : dims === 'innen' ? ',i' : ''}`
export const flatId = (p: Profile) => `kon-abwicklung:${profileCode(p)}`
export const unfoldId = (p: Profile) => `kon-abwickeln:${profileCode(p)}`
export const bendHoleId = (s: number, r: number, d: number, x: number, dims = false) => `kon-biegeloch:${s}x${r},${d}-${x}${dims ? ',m' : ''}`
export const bendHolePlayId = (x?: number) => `kon-biegeloch-spiel${x === undefined ? '' : `:${x}`}`
export const bendPartId = (s: number, r: number, y: number, x: number, b: number) => `kon-biegeteil:${s}x${r},${y}-${x}-${b}`

// ---------------------------------------------------------------- Beschreibungen

const de = (x: number, digits = 1) => String(Math.round(x * 10 ** digits) / 10 ** digits).replace('.', ',')
const listed = (xs: readonly string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} und ${xs.at(-1)}`)
export const profileName = (p: Profile) => formOf(p.turns)!.name
export const profileSeen = (p: Profile) => `${profileName(p)}, Schenkel der Reihe nach ${listed(p.legs.map((l) => de(l)))} mm lang`

export function bendFigureText(f: BendFigure): string {
  switch (f.kind) {
    case 'bendzone':
      return f.numbers ? `Gebogenes Blech im Schnitt mit vier Stellen. ${BEND_ZONES.map((z, i) => `Stelle ${i + 1}: ${z.name}`).join('. ')}.` : 'Gebogenes Blech im Schnitt: außen gedehnt, innen gestaucht, in der Mitte ein elastischer Kern.'
    case 'grain':
      if (f.grain === 'ab' || f.grain === 'ba') return `Blech von oben, Linien zeigen die Walzrichtung. Zwei gestrichelte Biegekanten: ${f.grain[0].toUpperCase()} quer dazu, ${f.grain[1].toUpperCase()} längs dazu.`
      return `Blech von oben, Linien zeigen die Walzrichtung. Die gestrichelte Biegekante liegt ${f.grain === 'quer' ? 'quer' : 'längs'} dazu${f.cracked ? ', an ihr sind kleine Risse' : ''}.`
    case 'bendfault':
      return f.fault.seen
    case 'spring':
      return f.numbers ? 'Ein Blech in zwei Lagen: Lage 1 gestrichelt und weiter gebogen, Lage 2 durchgezogen und weniger weit gebogen.' : 'Ein Blech in zwei Lagen: gestrichelt im Werkzeug, weiter und enger gebogen; durchgezogen nach dem Loslassen.'
    case 'springplay':
      return 'Ein Blech wird bis zu einem einstellbaren Winkel gebogen und losgelassen. Danach geht es ein Stück zurück.'
    case 'profile':
      return `${profileName(f.profile)} aus Blech im Schnitt${f.dims === 'leer' ? '' : `, ${f.dims === 'aussen' ? 'außen' : 'innen'} gemessen: ${listed((f.dims === 'aussen' ? f.profile.legs : innerOf(f.profile)).map((l) => `${de(l)} mm`))}`}.`
    case 'flat':
      return `Flacher Zuschnitt, ${de(fibreLength(f.profile))} mm lang. Biegelinien von links: ${listed(bendLines(f.profile).map((x, i) => `bei ${de(x)} mm nach ${f.profile.turns[i] > 0 ? 'oben' : 'unten'}`))}.`
    case 'unfold':
      return `${profileName(f.profile)} aus Blech, das sich auf Knopfdruck zum flachen Zuschnitt abwickelt.`
    case 'bendhole':
      return `Gebogener Winkel im Schnitt mit einem Loch${f.dims ? `, Lochrand ${de(f.x, 2)} mm von der Innenfläche des anderen Schenkels, Blechdicke ${de(f.s)} mm, Innenradius ${de(f.r)} mm` : ' im waagerechten Schenkel'}.`
    case 'bendholeplay':
      return 'Blech mit einem Loch neben der Biegekante. Der Abstand lässt sich einstellen, dann wird gebogen.'
    case 'bendpart':
      return `Biegeteil im Schnitt. Stelle 1: Stufe, ${de(f.y, 2)} mm hoch. Stelle 2: Loch, sein Rand liegt ${de(f.x, 2)} mm von der Innenfläche des Schenkels. Stelle 3: Schenkel, ${de(f.b)} mm lang.`
    case 'bendspot':
      return f.spot.seen[f.side]
    case 'bendspots':
      return f.tiles.map((t, i) => `Stelle ${i + 1}: ${t.spot.seen[t.side]}`).join(' ')
  }
}
const innerOf = (p: Profile) => p.legs.map((l, i) => l - ((i > 0 ? 1 : 0) + (i < p.legs.length - 1 ? 1 : 0)) * p.s)
