import { type CentreForm, CENTRE_FORMS, centreForm } from './centre.ts'
import type { SpotSide } from './designSpots.ts'
import { type Corner, type Seat, type Shaft, type Side, cornersOf } from './shaft.ts'
import { ratToNumber } from '../rational.ts'
import { HOLE_VARIANTS, type HoleVariant, METRICS, type Metric, coneHeight, metricOf } from './thread.ts'
import { type TurnSpot, type TurnTile, decodeTurnTile } from './turnSpots.ts'
import { CORNER_FORMS, type CornerForm, type Faces } from './undercut.ts'

// Bilder „Gestaltung spanend gefertigter Teile“ (M15 Schritt 3b), gerechnet aus shaft.ts, undercut.ts, thread.ts, centre.ts und
// turnSpots.ts, gezeichnet in ui/kon/ShaftView.tsx, ThreadView.tsx, CentreView.tsx, UndercutView.tsx und TurnSpotView.tsx:
//   kon-welle:<d>x<l>-<d>x<l>…[,links|rechts][,n][,roh]   Welle; links/rechts: dort im Drehfutter, der Meißel kommt von der anderen Seite;
//                                         n: Nummern an den Abschnitten; roh: Rundstahl gestrichelt, Späne gestreift
//   kon-bund:<D>x<L>,<d>x<l>              dünne Welle (d, l) mit Bund (D, L) dreimal: aus dem Vollen, eingestochener Ring, Rohr
//   kon-sitze:<Abschnitt>-<Abschnitt>…[,<Ecke>…]   Welle mit geschliffenen Flächen (farbig); Abschnitt = <d>x<l>[g|w][p]: g geschliffen,
//                                         w Gewinde, p Planfläche rechts davon geschliffen; Ecke = <Schulter><i|a>: Nummern an Innenecken
//                                         und Außenkanten
//   kon-dreh:<Stelle>-gut|schlecht        eine Stelle, ohne Urteil
//   kon-dreh-stellen:<Stelle>-<Seite>,…   vier Stellen mit Nummern
//   kon-grundloch:<M>-<Gewindelänge>-<Wand>[,<Ausführung>][,n|m]   Gewindegrundloch im Schnitt; n: Nummern an den Teilen, m: Maße
//   kon-grundloch-spiel[:<Kernlochtiefe>] Grundloch zum Anfassen: Kernlochtiefe einstellen, bohren, Gewinde schneiden
//   kon-zentrier:<Form>                   Zentrierbohrung im Schnitt, ohne Namen
//   kon-zentrier-formen[:n]               die vier Formen nebeneinander, mit Namen oder mit Nummern
//   kon-spitzen[:offen]                   Welle zwischen zwei Spitzen mit Gewicht und Schnittkraft; offen: ohne „halbes Gewicht“ (verriete die Antwort)
//   kon-absatz:<Eckform>[,mantel|beide][,ring]   Wellenabsatz im Schnitt, geschliffene Flächen farbig; ring: mit aufgeschobenem Ring
//   kon-absatz-formen                     Form E und Form F nebeneinander, mit Namen
//   kon-absatz-spiel[:<Eckform>,mantel|beide]    Wellenabsatz zum Anfassen: Ecke wählen, schleifen, Ring aufschieben

export type HoleMode = 'leer' | 'nummern' | 'masse'
export type TurnFigure =
  | { readonly kind: 'shaft'; readonly shaft: Shaft; readonly clamp: Side | null; readonly numbers: boolean; readonly stock: boolean }
  | { readonly kind: 'collar'; readonly collar: { readonly d: number; readonly l: number }; readonly rod: { readonly d: number; readonly l: number } }
  | { readonly kind: 'seats'; readonly seats: readonly Seat[]; readonly corners: readonly Corner[] }
  | { readonly kind: 'turnspot'; readonly spot: TurnSpot; readonly side: SpotSide }
  | { readonly kind: 'turnspots'; readonly tiles: readonly TurnTile[] }
  | { readonly kind: 'blindhole'; readonly metric: Metric; readonly thread: number; readonly wall: number; readonly variant: HoleVariant; readonly mode: HoleMode }
  | { readonly kind: 'holeplay'; readonly core: number }
  | { readonly kind: 'centre'; readonly form: CentreForm }
  | { readonly kind: 'centres'; readonly numbers: boolean }
  | { readonly kind: 'centreload'; readonly open: boolean }
  | { readonly kind: 'shoulder'; readonly form: CornerForm; readonly faces: Faces | null; readonly ring: boolean }
  | { readonly kind: 'shoulders' }
  | { readonly kind: 'shoulderplay'; readonly form: CornerForm; readonly faces: Faces }
const KINDS: ReadonlySet<string> = new Set<TurnFigure['kind']>(['shaft', 'collar', 'seats', 'turnspot', 'turnspots', 'blindhole', 'holeplay', 'centre', 'centres', 'centreload', 'shoulder', 'shoulders', 'shoulderplay'])
export const isTurnFigure = <T extends { readonly kind: string }>(f: T | TurnFigure): f is TurnFigure => KINDS.has(f.kind)

// Teile des Gewindegrundlochs in der Reihenfolge ihrer Nummern
export const HOLE_PARTS = [
  { id: 'gewinde', name: 'Nutzbares Gewinde' },
  { id: 'auslauf', name: 'Auslauf des Gewindes' },
  { id: 'kegel', name: 'Bohrkegel' },
  { id: 'wand', name: 'Restwand' },
] as const
export type HolePart = (typeof HOLE_PARTS)[number]['id']

// Maße des Lochs zum Anfassen: M10, 20 mm Gewinde, Wand 36 mm
export const HOLE_PLAY = { m: 10, thread: 20, wall: 36, min: 20, max: 36, start: 22 } as const

const SECTION = /^(\d{2,3})x(\d{1,3})$/
function decodeShaft(text: string): Shaft | null {
  const parts = text.split('-').map((p) => SECTION.exec(p))
  if (parts.length < 2 || parts.length > 5 || parts.some((m) => m === null)) return null
  const shaft = parts.map((m) => ({ d: Number(m![1]), l: Number(m![2]) }))
  return shaft.every((s) => s.d >= 10 && s.l >= 4) ? shaft : null
}
function decodeSeats(text: string): Seat[] | null {
  const parts = text.split('-').map((p) => /^(\d{2,3})x(\d{1,3})(g|w)?(p)?$/.exec(p))
  if (parts.length < 2 || parts.length > 6 || parts.some((m) => m === null)) return null
  return parts.map((m) => ({ d: Number(m![1]), l: Number(m![2]), ...(m![3] === 'g' ? { ground: true } : m![3] === 'w' ? { thread: true } : {}), ...(m![4] ? { face: true } : {}) }))
}
const isForm = (text: string | undefined): text is CornerForm => CORNER_FORMS.some((f) => f === text)
const isFaces = (text: string | undefined): text is Faces => text === 'mantel' || text === 'beide'

export function turnFigure(name: string, rest: readonly string[]): TurnFigure | null {
  const bare = rest.length === 0
  switch (name) {
    case 'kon-spitzen':
      return bare ? { kind: 'centreload', open: false } : rest.join() === 'offen' ? { kind: 'centreload', open: true } : null
    case 'kon-absatz-formen':
      return bare ? { kind: 'shoulders' } : null
    case 'kon-welle': {
      const shaft = decodeShaft(rest[0] ?? '')
      const flags = rest.slice(1)
      if (!shaft || new Set(flags).size !== flags.length || !flags.every((f) => ['links', 'rechts', 'n', 'roh'].includes(f))) return null
      const clamps = flags.filter((f): f is Side => f === 'links' || f === 'rechts')
      return clamps.length > 1 ? null : { kind: 'shaft', shaft, clamp: clamps[0] ?? null, numbers: flags.includes('n'), stock: flags.includes('roh') }
    }
    case 'kon-bund': {
      const [collar, rod] = rest.map((p) => SECTION.exec(p))
      if (rest.length !== 2 || !collar || !rod || Number(collar[1]) <= Number(rod[1])) return null
      return { kind: 'collar', collar: { d: Number(collar[1]), l: Number(collar[2]) }, rod: { d: Number(rod[1]), l: Number(rod[2]) } }
    }
    case 'kon-sitze': {
      const seats = decodeSeats(rest[0] ?? '')
      if (!seats) return null
      const all = cornersOf(seats)
      const corners = rest.slice(1).map((c) => {
        const m = /^(\d)(i|a)$/.exec(c)
        return m && all.find((x) => x.at === Number(m[1]) && x.kind === (m[2] === 'i' ? 'innen' : 'aussen'))
      })
      return new Set(rest).size === rest.length && corners.every((c) => c) ? { kind: 'seats', seats, corners: corners as Corner[] } : null
    }
    case 'kon-dreh': {
      const tile = decodeTurnTile(rest[0] ?? '')
      return tile && rest.length === 1 ? { kind: 'turnspot', ...tile } : null
    }
    case 'kon-dreh-stellen': {
      const tiles = rest.map(decodeTurnTile)
      return tiles.length === 4 && tiles.every((t) => t !== null) && new Set(rest).size === 4 ? { kind: 'turnspots', tiles } : null
    }
    case 'kon-grundloch': {
      const m = /^(\d{1,2})-(\d{1,2})-(\d{2})$/.exec(rest[0] ?? '')
      const metric = m && metricOf(Number(m[1]))
      const flags = [...rest.slice(1)]
      const mode: HoleMode = flags.at(-1) === 'n' ? 'nummern' : flags.at(-1) === 'm' ? 'masse' : 'leer'
      if (mode !== 'leer') flags.pop()
      const variant = HOLE_VARIANTS.find((v) => v === (flags[0] ?? 'gut'))
      if (!m || !metric || !variant || flags.length > 1 || (variant !== 'gut' && mode !== 'leer')) return null
      const [thread, wall] = [Number(m[2]), Number(m[3])]
      // das Loch muss in die Wand passen
      return thread + metric.runout + ratToNumber(coneHeight(metric.core)) < wall ? { kind: 'blindhole', metric, thread, wall, variant, mode } : null
    }
    case 'kon-grundloch-spiel': {
      const core = bare ? HOLE_PLAY.start : /^\d{2}$/.test(rest[0]) ? Number(rest[0]) : 0
      return rest.length <= 1 && core >= HOLE_PLAY.min && core <= HOLE_PLAY.max ? { kind: 'holeplay', core } : null
    }
    case 'kon-zentrier': {
      const form = centreForm(rest[0] ?? '')
      return form && rest.length === 1 ? { kind: 'centre', form: form.id } : null
    }
    case 'kon-zentrier-formen':
      return bare ? { kind: 'centres', numbers: false } : rest.join() === 'n' ? { kind: 'centres', numbers: true } : null
    case 'kon-absatz': {
      const flags = [...rest.slice(1)]
      const ring = flags.at(-1) === 'ring'
      if (ring) flags.pop()
      const [form, faces] = [rest[0], flags[0]]
      return isForm(form) && flags.length <= 1 && (faces === undefined || isFaces(faces)) ? { kind: 'shoulder', form, faces: faces ?? null, ring } : null
    }
    case 'kon-absatz-spiel': {
      if (bare) return { kind: 'shoulderplay', form: 'scharf', faces: 'mantel' }
      const [form, faces] = rest
      return rest.length === 2 && isForm(form) && isFaces(faces) ? { kind: 'shoulderplay', form, faces } : null
    }
  }
  return null
}

// ---------------------------------------------------------------- Ids

export type ShaftLook = { readonly clamp?: Side; readonly numbers?: boolean; readonly stock?: boolean }
export const shaftId = (s: Shaft, { clamp, numbers, stock }: ShaftLook = {}) => `kon-welle:${s.map((x) => `${x.d}x${x.l}`).join('-')}${clamp ? `,${clamp}` : ''}${numbers ? ',n' : ''}${stock ? ',roh' : ''}`
type Cylinder = { readonly d: number; readonly l: number }
export const collarId = (collar: Cylinder, rod: Cylinder) => `kon-bund:${collar.d}x${collar.l},${rod.d}x${rod.l}`
export const seatsId = (seats: readonly Seat[], corners: readonly Corner[] = []) =>
  `kon-sitze:${seats.map((s) => `${s.d}x${s.l}${s.ground ? 'g' : s.thread ? 'w' : ''}${s.face ? 'p' : ''}`).join('-')}${corners.map((c) => `,${c.at}${c.kind === 'innen' ? 'i' : 'a'}`).join('')}`
export const holeId = (m: number, thread: number, wall: number, variant: HoleVariant = 'gut', mode: HoleMode = 'leer') => `kon-grundloch:${m}-${thread}-${wall}${variant === 'gut' ? '' : `,${variant}`}${mode === 'leer' ? '' : mode === 'nummern' ? ',n' : ',m'}`
export const holePlayId = (core?: number) => `kon-grundloch-spiel${core === undefined ? '' : `:${core}`}`
export const centreId = (form: CentreForm) => `kon-zentrier:${form}`
export const centresId = (numbers = false) => `kon-zentrier-formen${numbers ? ':n' : ''}`
export const centreLoadId = 'kon-spitzen'
export const centreLoadOpenId = 'kon-spitzen:offen'
export const shoulderId = (form: CornerForm, faces?: Faces, ring = false) => `kon-absatz:${form}${faces ? `,${faces}` : ''}${ring ? ',ring' : ''}`
export const shouldersId = 'kon-absatz-formen'
export const shoulderPlayId = (form?: CornerForm, faces: Faces = 'mantel') => `kon-absatz-spiel${form ? `:${form},${faces}` : ''}`
export const PLAY_METRIC = METRICS.find((x) => x.m === HOLE_PLAY.m)!

// ---------------------------------------------------------------- Beschreibungen

const HOLE_SEEN: Readonly<Record<HoleVariant, string>> = {
  gut: 'Das Gewinde endet oberhalb des Lochgrunds, unten ist das Loch kegelförmig.',
  voll: 'Das Gewinde reicht bis zum Ende des zylindrischen Lochs, darunter ist ein Kegel.',
  flach: 'Das Gewinde endet oberhalb des Lochgrunds, unten ist das Loch eben.',
  tiefer: 'Die Linien des Gewindes reichen tiefer als das Loch.',
  kegel: 'Die Linien des Gewindes laufen im Kegel am Grund weiter.',
}
export const holeSeen = (v: HoleVariant) => HOLE_SEEN[v]
const FORM_SEEN: Readonly<Record<CornerForm, string>> = {
  scharf: 'Mantel und Schulter treffen sich in einem Punkt',
  rund: 'Mantel und Schulter gehen in einem großen Bogen ineinander über',
  E: 'vor der Schulter liegt eine Rille im Mantel',
  F: 'die Rille liegt im Mantel und in der Schulter',
}
const FACES_SEEN: Readonly<Record<Faces, string>> = { mantel: 'farbig ist der Mantel', beide: 'farbig sind Mantel und Schulter' }

export function turnFigureText(f: TurnFigure): string {
  switch (f.kind) {
    case 'shaft':
      return `Welle mit ${f.shaft.length} Abschnitten von links nach rechts: ${f.shaft.map((s) => `Durchmesser ${s.d} mm, ${s.l} mm lang`).join('; ')}${f.clamp ? `. Sie ist ${f.clamp} im Drehfutter eingespannt` : ''}${f.stock ? '. Der Rundstahl ist gestrichelt' : ''}.`
    case 'collar':
      return `Welle mit Durchmesser ${f.rod.d} mm und einem Bund mit Durchmesser ${f.collar.d} mm in drei Ausführungen: aus dem Vollen, mit eingesetztem Ring, aus dickem Rohr und dünner Welle.`
    case 'seats':
      return `Welle mit ${f.seats.length} Abschnitten von links nach rechts: ${f.seats.map((s) => `Durchmesser ${s.d} mm${s.ground ? ', geschliffen' : s.thread ? ', Gewinde' : ''}${s.face ? ', Planfläche rechts geschliffen' : ''}`).join('; ')}.${f.corners.length > 0 ? ` ${f.corners.map((c, i) => `Stelle ${i + 1}: ${c.kind === 'innen' ? 'Innenecke' : 'Außenkante'} zwischen Abschnitt ${c.at + 1} und ${c.at + 2}`).join('. ')}.` : ''}`
    case 'turnspot':
      return f.spot.seen[f.side]
    case 'turnspots':
      return f.tiles.map((t, i) => `Stelle ${i + 1}: ${t.spot.seen[t.side]}`).join(' ')
    case 'blindhole':
      return `Gewindegrundloch M${f.metric.m} im Schnitt. ${HOLE_SEEN[f.variant]}`
    case 'holeplay':
      return 'Kernloch in einer Wand, dessen Tiefe sich einstellen lässt. Danach schneidet ein Gewindebohrer das Gewinde.'
    case 'centre':
      return `${centreForm(f.form)!.seen}.`
    case 'centres':
      return `Vier Zentrierbohrungen: ${CENTRE_FORMS.map((c, i) => `${f.numbers ? `Bild ${i + 1}` : c.name}: ${c.seen}`).join('. ')}.`
    case 'centreload':
      return 'Eine Welle liegt mit ihren Zentrierbohrungen auf zwei Spitzen. Pfeile zeigen das Gewicht und die Kraft des Meißels.' + (f.open ? '' : ' Jede Spitze trägt das halbe Gewicht.')
    case 'shoulder':
      return `Wellenabsatz im Schnitt: ${FORM_SEEN[f.form]}${f.faces ? `, ${FACES_SEEN[f.faces]}` : ''}${f.ring ? ', darauf ein Ring' : ''}.`
    case 'shoulders':
      return `Zwei Wellenabsätze im Schnitt. Form E: ${FORM_SEEN.E}. Form F: ${FORM_SEEN.F}.`
    case 'shoulderplay':
      return 'Wellenabsatz im Schnitt. Du wählst die Ecke, dann schleift eine Scheibe, und ein Ring wird aufgeschoben.'
  }
}
