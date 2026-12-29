// Poka Yoke, gerechnet (M15 Schritt 3a, Vorlesung FGK-V 300–308): Eine Platte wird mit Schrauben an ein Gehäuse gesetzt. Sie passt in jeder
// Lage, in der ihr Bohrbild auf die Gewinde fällt (Drehungen und Spiegelungen, die das Bohrbild auf sich selbst abbilden). Falsch ist
// eine passende Lage, wenn dabei das Merkmal der Platte (Pfeil, Dichtseite, Aussparung) falsch liegt. Maße in Millimetern, Ursprung in
// der Mitte der Platte, y nach oben. Alle Zahlen sind erfunden.

// d: Durchmesser der Schraube
export type Hole = { readonly x: number; readonly y: number; readonly d: number }
// erst wenden (um die senkrechte Achse), dann um turn Grad gegen den Uhrzeigersinn drehen
export type Pose = { readonly turn: number; readonly back: boolean }

// Bohrungen sind 1 mm größer als die Schrauben: Bis 0,5 mm daneben passt eine Schraube noch
export const PLAY = 0.5
export const PLATE_HALF = 50

const M = 8
const holes = (...points: readonly (readonly [number, number, number?])[]): Hole[] => points.map(([x, y, d = M]) => ({ x, y, d }))
const ring = (count: number, radius = 36, start = 90): Hole[] => {
  const at = (i: number) => ((start + (360 * i) / count) * Math.PI) / 180
  return Array.from({ length: count }, (_, i) => ({ x: radius * Math.cos(at(i)), y: radius * Math.sin(at(i)), d: M }))
}

export type PatternId =
  | 'quadrat' | 'rechteck' | 'schraeg' | 'seitlich' | 'recht-versetzt' | 'trapez' | 'gross' | 'recht-gross' | 'zwei'
  | 'kreis3' | 'kreis4' | 'kreis5' | 'kreis6' | 'kreis4-versetzt' | 'kreis6-fehlt'
// round: runder Flansch; base: regelmäßiges Bohrbild, aus dem es entstanden ist
export type Pattern = { readonly id: PatternId; readonly name: string; readonly round: boolean; readonly holes: readonly Hole[]; readonly base: PatternId }
export const PATTERNS: readonly Pattern[] = [
  { id: 'quadrat', name: 'Quadrat, alle vier Bohrungen gleich groß', round: false, base: 'quadrat', holes: holes([34, 34], [-34, 34], [-34, -34], [34, -34]) },
  { id: 'rechteck', name: 'Rechteck, alle vier Bohrungen gleich groß', round: false, base: 'rechteck', holes: holes([36, 20], [-36, 20], [-36, -20], [36, -20]) },
  { id: 'schraeg', name: 'Quadrat, eine Bohrung schräg zur Mitte versetzt', round: false, base: 'quadrat', holes: holes([16, 16], [-34, 34], [-34, -34], [34, -34]) },
  { id: 'seitlich', name: 'Quadrat, eine Bohrung zur Seite versetzt', round: false, base: 'quadrat', holes: holes([12, 34], [-34, 34], [-34, -34], [34, -34]) },
  { id: 'recht-versetzt', name: 'Rechteck, eine Bohrung zur Seite versetzt', round: false, base: 'rechteck', holes: holes([12, 20], [-36, 20], [-36, -20], [36, -20]) },
  { id: 'trapez', name: 'Trapez, die oberen Bohrungen stehen enger', round: false, base: 'quadrat', holes: holes([16, 34], [-16, 34], [-34, -34], [34, -34]) },
  { id: 'gross', name: 'Quadrat, eine Bohrung deutlich größer', round: false, base: 'quadrat', holes: holes([34, 34, 14], [-34, 34], [-34, -34], [34, -34]) },
  { id: 'recht-gross', name: 'Rechteck, eine Bohrung deutlich größer', round: false, base: 'rechteck', holes: holes([36, 20, 14], [-36, 20], [-36, -20], [36, -20]) },
  { id: 'zwei', name: 'Nur zwei Bohrungen, genau gegenüber', round: false, base: 'zwei', holes: holes([34, 0], [-34, 0]) },
  { id: 'kreis3', name: 'drei Bohrungen gleichmäßig auf dem Lochkreis', round: true, base: 'kreis3', holes: ring(3) },
  { id: 'kreis4', name: 'vier Bohrungen gleichmäßig auf dem Lochkreis', round: true, base: 'kreis4', holes: ring(4, 36, 45) },
  { id: 'kreis5', name: 'fünf Bohrungen gleichmäßig auf dem Lochkreis', round: true, base: 'kreis5', holes: ring(5) },
  { id: 'kreis6', name: 'sechs Bohrungen gleichmäßig auf dem Lochkreis', round: true, base: 'kreis6', holes: ring(6) },
  { id: 'kreis4-versetzt', name: 'vier Bohrungen auf dem Lochkreis, eine davon versetzt', round: true, base: 'kreis4', holes: [...ring(4, 36, 45).slice(1), ...ring(1, 36, 72)] },
  { id: 'kreis6-fehlt', name: 'fünf Bohrungen auf dem Lochkreis, eine Stelle bleibt leer', round: true, base: 'kreis6', holes: ring(6).slice(1) },
]
export const patternById = (id: string) => PATTERNS.find((p) => p.id === id)

// Woran man erkennt, ob eine Lage richtig ist
export type Mark = 'pfeil' | 'seite' | 'oben' | 'egal'
export const MARKS: readonly Mark[] = ['pfeil', 'seite', 'oben', 'egal']
// was richtig heißt (Satz) und wie die Platte aussieht
export const MARK_RULE: Readonly<Record<Mark, string>> = {
  pfeil: 'Der Pfeil muss nach oben zeigen, und die Vorderseite muss vorn sein.',
  seite: 'Die beschichtete Seite muss hinten am Gehäuse liegen. Verdreht darf die Platte sitzen.',
  oben: 'Die Aussparung am Rand muss oben sein. Vorder- und Rückseite sind gleich.',
  egal: 'Die Platte ist rundum und auf beiden Seiten gleich. Jede Lage ist richtig.',
}

// ---------------------------------------------------------------- Lagen

const norm = (turn: number) => ((turn % 360) + 360) % 360
const sameTurn = (a: number, b: number) => Math.min(norm(a - b), norm(b - a)) < 0.01
export const samePose = (a: Pose, b: Pose) => a.back === b.back && sameTurn(a.turn, b.turn)

export function moved({ x, y, d }: Hole, { turn, back }: Pose): Hole {
  const a = (turn * Math.PI) / 180
  const u = back ? -x : x
  return { x: u * Math.cos(a) - y * Math.sin(a), y: u * Math.sin(a) + y * Math.cos(a), d }
}

const near = (a: Hole, b: Hole) => a.d === b.d && Math.hypot(a.x - b.x, a.y - b.y) <= PLAY
// Liegt diese Bohrung über einem Gewinde ihrer Größe? (Farbe im Bild)
export const onThread = (hole: Hole, threads: readonly Hole[]) => threads.some((t) => near(hole, t))
// Schwerpunkt der Bohrungen in den Ursprung: Sitzt die Platte etwas neben der Mitte, passt sie trotzdem
export function centred(list: readonly Hole[]): Hole[] {
  const [mx, my] = [list.reduce((s, h) => s + h.x, 0) / list.length, list.reduce((s, h) => s + h.y, 0) / list.length]
  return list.map((h) => ({ ...h, x: h.x - mx, y: h.y - my }))
}
// Fällt in dieser Lage jede Bohrung auf ein Gewinde und jedes Gewinde unter eine Bohrung?
export function fits(plate: readonly Hole[], pose: Pose, threads: readonly Hole[] = plate): boolean {
  if (plate.length !== threads.length) return false
  const [a, b] = [centred(plate).map((h) => moved(h, pose)), centred(threads)]
  return a.every((h) => b.some((t) => near(h, t))) && b.every((t) => a.some((h) => near(h, t)))
}

const angle = (h: Hole) => (Math.atan2(h.y, h.x) * 180) / Math.PI
// alle Lagen, in denen die Platte auf ihre Gewinde passt: Die erste Bohrung muss auf irgendeinem Gewinde landen, das legt den Winkel fest
export function fittingPoses(list: readonly Hole[], flippable = true): Pose[] {
  const c = centred(list)
  const first = c.reduce((best, h) => (Math.hypot(h.x, h.y) > Math.hypot(best.x, best.y) + 1e-6 ? h : best), c[0])
  const found: Pose[] = []
  for (const back of flippable ? [false, true] : [false]) {
    const start = angle(moved(first, { turn: 0, back }))
    for (const target of c) {
      const pose = { turn: norm(Math.round(norm(angle(target) - start) * 1000) / 1000), back }
      if (fits(list, pose) && !found.some((p) => samePose(p, pose))) found.push(pose)
    }
  }
  return found.sort((a, b) => Number(a.back) - Number(b.back) || a.turn - b.turn)
}

export function isRight(mark: Mark, { turn, back }: Pose): boolean {
  if (mark === 'egal') return true
  if (mark === 'seite') return !back
  return sameTurn(turn, 0) && (mark === 'oben' || !back)
}

// ---------------------------------------------------------------- Platte

// view: Bohrbild gedreht bzw. gespiegelt eingebaut (0 bis 7 wie LAGEN); collar: Ein Bund an der Rückseite verhindert das Wenden
export type Plate = { readonly pattern: Pattern; readonly view: number; readonly mark: Mark; readonly collar: boolean }
// acht Lagen einer quadratischen Platte: vier Vierteldrehungen, jede auch mit der Rückseite nach vorn
export const LAGEN: readonly Pose[] = Array.from({ length: 8 }, (_, i) => ({ turn: 90 * (i % 4), back: i >= 4 }))

export const holesOf = ({ pattern, view }: Pick<Plate, 'pattern' | 'view'>): Hole[] => pattern.holes.map((h) => moved(h, LAGEN[view]))

// So sieht die Platte in dieser Lage aus: Zwei Lagen mit gleichem Text zeigen dasselbe Bild (z. B. gedreht und gewendet, wenn beide Seiten
// gleich sind). Bilder mit mehreren Lagen nehmen jede Ansicht nur einmal.
export function lookOf(plate: Plate, pose: Pose): string {
  const holes = holesOf(plate).map((h) => moved(h, pose)).map((h) => `${Math.round(h.x)}/${Math.round(h.y)}/${h.d}`).sort()
  const top = plate.mark === 'pfeil' || plate.mark === 'oben' ? pose.turn : ''
  const side = plate.mark === 'pfeil' || plate.mark === 'seite' || plate.collar ? pose.back : ''
  return `${holes.join(' ')}|${top}|${side}`.replace(/-0\//g, '0/')
}
export function differentLooks(plate: Plate, lagen: readonly number[]): number[] {
  const seen = new Set<string>()
  return lagen.filter((l) => {
    const look = lookOf(plate, LAGEN[l])
    if (seen.has(look)) return false
    seen.add(look)
    return true
  })
}

export type PoseCount = {
  // passende Lagen, davon ohne Wenden
  readonly fit: number
  readonly turned: number
  // falsche passende Lagen, davon ohne Wenden bzw. mit der Rückseite nach vorn
  readonly wrong: number
  readonly wrongTurned: number
  readonly wrongBack: number
}
export function countPoses(plate: Plate): PoseCount {
  const all = fittingPoses(holesOf(plate), !plate.collar)
  const wrong = all.filter((p) => !isRight(plate.mark, p))
  const turned = all.filter((p) => !p.back)
  const wrongTurned = wrong.filter((p) => !p.back).length
  return { fit: all.length, turned: turned.length, wrong: wrong.length, wrongTurned, wrongBack: wrong.length - wrongTurned }
}
// Lässt sich die Platte nur richtig anschrauben?
export const isSafe = (plate: Plate) => countPoses(plate).wrong === 0
// … und passt sie dabei in jeder richtigen der acht Lagen?
export const allowsAllRight = (plate: Plate) => LAGEN.every((pose) => !isRight(plate.mark, pose) || (plate.collar && pose.back) || fits(holesOf(plate), pose))

export type Verdict = 'richtig' | 'falsch' | 'nicht'
export const VERDICT_NAME: Readonly<Record<Verdict, string>> = { richtig: 'richtig', falsch: 'passt falsch', nicht: 'passt nicht' }
export const verdictOf = (plate: Plate, pose: Pose): Verdict => (!fits(holesOf(plate), pose) ? 'nicht' : isRight(plate.mark, pose) ? 'richtig' : 'falsch')

const TURN_TEXT: Readonly<Record<number, string>> = { 0: '', 90: 'eine Vierteldrehung nach links gedreht', 180: 'auf den Kopf gedreht', 270: 'eine Vierteldrehung nach rechts gedreht' }
// Lage in Worten: „auf den Kopf gedreht, Rückseite vorn“
export function poseText({ turn, back }: Pose): string {
  const parts = [TURN_TEXT[norm(turn)] ?? '', back ? 'Rückseite vorn' : ''].filter(Boolean)
  return parts.length === 0 ? 'nicht gedreht, Vorderseite vorn' : back ? parts.join(', ') : `${parts[0]}, Vorderseite vorn`
}

// Platte als Text in einer Bild-Id: „seitlich-3-pfeil“, mit Bund „seitlich-3-pfeil-bund“
export const plateCode = ({ pattern, view, mark, collar }: Plate) => `${pattern.id}-${view}-${mark}${collar ? '-bund' : ''}`
export function decodePlate(text: string): Plate | null {
  const m = /^([a-z0-9-]+)-([0-7])-(pfeil|seite|oben|egal)(-bund)?$/.exec(text)
  const pattern = m && patternById(m[1])
  return pattern ? { pattern, view: Number(m[2]), mark: m[3] as Mark, collar: m[4] !== undefined } : null
}
// Aussparung oben am Rand (Halbmesser NOTCH): Läge eine Bohrung dicht daneben, nimmt plateOf die nächste Ansicht des Bohrbilds
export const NOTCH = 9
export const notchGap = (plate: Pick<Plate, 'pattern' | 'view'>) => Math.min(...holesOf(plate).map((h) => Math.hypot(h.x, h.y - PLATE_HALF) - NOTCH - h.d * 0.66))
export function plateOf(id: PatternId, mark: Mark, view = 0, collar = false): Plate {
  const pattern = patternById(id)!
  const free = mark === 'oben' && notchGap({ pattern, view }) < 4 ? (view + 1) % LAGEN.length : view
  return { pattern, view: free, mark, collar }
}

// ---------------------------------------------------------------- Platte zum Anfassen: eine Bohrung mit zwei Reglern versetzen

export const SHIFT_MAX = 24
export const SHIFT_STEP = 4
// regelmäßiges Bohrbild, dessen Bohrung oben rechts um left nach links und um down nach unten rückt
export function shifted(base: 'quadrat' | 'rechteck', left: number, down: number): Hole[] {
  return patternById(base)!.holes.map((h, i) => (i === 0 ? { ...h, x: h.x - left, y: h.y - down } : h))
}
export type PlateMove = 'drehen' | 'wenden'
// nächste Lage: Drehen um eine Vierteldrehung nach links, Wenden um die senkrechte Achse des Bilds
export const nextPose = ({ turn, back }: Pose, move: PlateMove): Pose => (move === 'drehen' ? { turn: norm(turn + 90), back } : { turn: norm(-turn), back: !back })
export type PlateVerdict = { readonly verdicts: readonly Verdict[]; readonly wrong: number }
export function judgeHoles(list: readonly Hole[], mark: Mark = 'pfeil'): PlateVerdict {
  const verdicts = LAGEN.map((pose): Verdict => (!fits(list, pose) ? 'nicht' : isRight(mark, pose) ? 'richtig' : 'falsch'))
  return { verdicts, wrong: verdicts.filter((v) => v === 'falsch').length }
}

// ---------------------------------------------------------------- Halter vertauschen

// Halter mit zwei Schrauben: Lochabstand und Schraube entscheiden, ob er an einen Platz passt, die Höhe, ob er dort richtig ist
export type Bracket = { readonly distance: number; readonly screw: number; readonly height: number }
export const swappable = (a: Bracket, b: Bracket) => a.distance === b.distance && a.screw === b.screw
// Vertauschen passt, und danach stimmt etwas nicht
export const swapHurts = (a: Bracket, b: Bracket) => swappable(a, b) && a.height !== b.height
export const bracketCode = (b: Bracket) => `${b.distance}-${b.screw}-${b.height}`
export function decodeBracket(text: string): Bracket | null {
  const m = /^(\d{2})-(\d{1,2})-(\d{2})$/.exec(text)
  if (!m) return null
  const [distance, screw, height] = m.slice(1).map(Number)
  return distance >= 20 && distance <= 60 && screw >= 4 && screw <= 12 && height >= 20 && height <= 70 ? { distance, screw, height } : null
}
