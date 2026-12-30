import { type Profile, type Turn, arcLength, bendsAt, straights } from './bending.ts'

// Form eines Blechstreifens beim Biegen und Abwickeln (M15 Schritt 5), gerechnet aus bending.ts, gezeichnet in ui/kon/BendView.tsx. Bildschirm-
// Koordinaten: x nach rechts, y nach unten; Richtungen in Grad gegen den Uhrzeigersinn (0 = nach rechts, 90 = nach oben).

export type Point = { readonly x: number; readonly y: number }
const RAD = Math.PI / 180
const step = (p: Point, heading: number, l: number): Point => ({ x: p.x + l * Math.cos(heading * RAD), y: p.y - l * Math.sin(heading * RAD) })
const side = (p: Point, heading: number, d: number): Point => step(p, heading + 90, d)

// ---------------------------------------------------------------- Profilformen

export type ProfileForm = { readonly id: string; readonly name: string; readonly turns: readonly Turn[]; readonly start: number }
// start: Richtung des ersten Schenkels, damit der Steg unten liegt
export const PROFILE_FORMS: readonly ProfileForm[] = [
  { id: 'winkel', name: 'Winkel', turns: [1], start: 270 },
  { id: 'u', name: 'U-Profil', turns: [1, 1], start: 270 },
  { id: 'z', name: 'Z-Profil', turns: [1, -1], start: 0 },
  { id: 'aussen', name: 'U-Profil mit einem Rand nach außen', turns: [1, 1, -1], start: 270 },
  { id: 'innen', name: 'U-Profil mit einem Rand nach innen', turns: [1, 1, 1], start: 270 },
  { id: 'hut', name: 'Hutprofil', turns: [1, -1, -1, 1], start: 0 },
  { id: 'c', name: 'C-Profil', turns: [1, 1, 1, 1], start: 180 },
  // nur zur Auswahl unter „Welches Teil entsteht?“
  { id: 'treppe', name: 'Profil mit zwei Stufen', turns: [1, -1, 1], start: 0 },
  { id: 'welle', name: 'Wellenprofil', turns: [1, 1, -1, -1], start: 270 },
  { id: 'stufen', name: 'Treppenprofil', turns: [1, -1, 1, -1], start: 0 },
]
export const formOf = (turns: readonly Turn[]) => PROFILE_FORMS.find((f) => f.turns.join() === turns.join())
export const formById = (id: string) => PROFILE_FORMS.find((f) => f.id === id)!

// Dasselbe Teil hat vier Beschreibungen: vom anderen Ende aus gelesen und umgedreht. Gleiche Kennung = dasselbe Teil
export function partKey({ legs, turns }: Pick<Profile, 'legs' | 'turns'>): string {
  const back = { legs: [...legs].reverse(), turns: [...turns].reverse().map((t) => -t) }
  const keys = [{ legs: [...legs], turns: turns.map(Number) }, back].flatMap((q) => [q, { legs: q.legs, turns: q.turns.map((t) => -t) }])
  return keys.map((q) => `${q.legs.join('-')}|${q.turns.join('')}`).sort()[0]
}

// Stößt das Profil an sich selbst an? gap: so viel Luft muss zwischen Schenkeln bleiben, die nicht benachbart sind
export function collides(p: Profile, gap: number): boolean {
  const legs = legLines(p, 0)
  const range = (a: number, b: number) => [Math.min(a, b) - p.s / 2 - gap / 2, Math.max(a, b) + p.s / 2 + gap / 2]
  const box = legs.map((l) => ({ x: range(l.from.x, l.to.x), y: range(l.from.y, l.to.y) }))
  const over = (a: number[], b: number[]) => a[0] < b[1] && b[0] < a[1]
  return box.some((a, i) => box.some((b, j) => j > i + 1 && over(a.x, b.x) && over(a.y, b.y)))
}

// ---------------------------------------------------------------- Streifen

export type Strip = {
  // Mittellinie und die beiden Oberflächen (links und rechts der Laufrichtung)
  readonly mid: readonly Point[]
  readonly left: readonly Point[]
  readonly right: readonly Point[]
  // Richtung in jedem Punkt der Mittellinie
  readonly headings: readonly number[]
  // Mitte und Richtung jedes Bogens, dort liegen die Biegelinien
  readonly bends: readonly { readonly at: Point; readonly heading: number }[]
  // Anfang, Ende und Richtung jedes geraden Stücks
  readonly legs: readonly { readonly from: Point; readonly to: Point; readonly heading: number }[]
}

// Streifen, dessen Biegungen zu open geöffnet sind (1 = fertig gebogen, 0 = flach); die Länge der neutralen Faser bleibt dabei gleich
export function bentStrip(p: Profile, open: number, start: number, origin: Point = { x: 0, y: 0 }): Strip {
  const N = 14
  const lengths = straights(p)
  // Bogenlänge der Mittellinie: flach so lang wie die neutrale Faser, gebogen etwas länger
  const arc = arcLength(p.r, p.s) + open * ((Math.PI / 2) * (p.r + p.s / 2) - arcLength(p.r, p.s))
  let heading = start
  let at = origin
  const mid: Point[] = [at]
  const headings: number[] = [heading]
  const bends: Strip['bends'][number][] = []
  const legs: Strip['legs'][number][] = []
  lengths.forEach((l, i) => {
    const from = at
    at = step(at, heading, l)
    mid.push(at)
    headings.push(heading)
    legs.push({ from, to: at, heading })
    const turn = p.turns[i]
    if (turn === undefined) return
    const angle = 90 * open
    for (let k = 0; k < N; k++) {
      if (k === N / 2) bends.push({ at, heading: heading + turn * angle * 0.5 })
      at = step(at, heading + (turn * angle * (k + 0.5)) / N, arc / N)
      mid.push(at)
      headings.push(heading + (turn * angle * (k + 1)) / N)
    }
    heading += turn * angle
  })
  return { mid, left: mid.map((q, i) => side(q, headings[i], p.s / 2)), right: mid.map((q, i) => side(q, headings[i], -p.s / 2)), headings, bends, legs }
}

// Linie im Abstand d von der Mittellinie (positiv = links der Laufrichtung) und Fläche zwischen zwei solchen Linien
export const offsetLine = (strip: Pick<Strip, 'mid' | 'headings'>, d: number) => strip.mid.map((q, i) => side(q, strip.headings[i], d))
export const bandOf = (strip: Pick<Strip, 'mid' | 'headings'>, from: number, to: number) => [...offsetLine(strip, from), ...offsetLine(strip, to).reverse()]
export const outlineOf = (strip: Strip) => [...strip.left, ...[...strip.right].reverse()]

// Eine Biegung nach oben: gerades Stück l1 bis zum Ursprung, Bogen mit Innenradius r um angle Grad, gerades Stück l2
export function singleBend(angle: number, r: number, s: number, l1: number, l2: number): Pick<Strip, 'mid' | 'headings'> & { readonly heading: number; readonly bend: readonly [from: number, to: number] } {
  const N = 20
  const mid: Point[] = [{ x: -l1, y: 0 }, { x: 0, y: 0 }]
  const headings = [0, 0]
  const R = r + s / 2
  for (let k = 1; k <= N; k++) {
    const a = ((angle * k) / N) * RAD
    mid.push({ x: R * Math.sin(a), y: -R * (1 - Math.cos(a)) })
    headings.push((angle * k) / N)
  }
  mid.push(step(mid.at(-1)!, angle, l2))
  headings.push(angle)
  return { mid, headings, heading: angle, bend: [1, N + 1] }
}

// Blech entlang eines Streckenzugs, Ecken mit Innenradius r gerundet (je Ecke auch einzeln): Umriss mit Dicke s
export function sheetOutline(points: readonly (readonly [x: number, y: number])[], s: number, r: number | readonly number[]): Point[] {
  const mid: Point[] = []
  const headings: number[] = []
  const dir = (a: readonly [number, number], b: readonly [number, number]) => Math.atan2(a[1] - b[1], b[0] - a[0]) / RAD
  points.forEach((p, i) => {
    const here = { x: p[0], y: p[1] }
    const into = i > 0 ? dir(points[i - 1], p) : dir(p, points[1])
    const out = i < points.length - 1 ? dir(p, points[i + 1]) : into
    const turn = ((out - into + 540) % 360) - 180
    if (Math.abs(turn) < 0.1) return void (mid.push(here), headings.push(out))
    const R = (typeof r === 'number' ? r : r[i - 1]) + s / 2
    const t = R * Math.tan((Math.abs(turn) / 2) * RAD)
    const start = step(here, into, -t)
    const centre = side(start, into, Math.sign(turn) * R)
    for (let k = 0; k <= 10; k++) {
      const h = into + (turn * k) / 10
      mid.push(side(centre, h, -Math.sign(turn) * R))
      headings.push(h)
    }
  })
  return bandOf({ mid, headings }, s / 2, -s / 2)
}

// Maßlinie an jedem Schenkel, außen (mit Blechdicke) oder innen gemessen: Anfang und Ende auf der Mittellinie, dazu die Richtung
export function legLines(p: Profile, start: number, inner = false, origin: Point = { x: 0, y: 0 }): { readonly from: Point; readonly to: Point; readonly heading: number }[] {
  let heading = start
  let at = origin
  const extra = (inner ? -1 : 1) * (p.s / 2)
  return p.legs.map((l, i) => {
    const from = at
    at = step(at, heading, l - (bendsAt(p, i) * p.s) / 2)
    const line = { from: step(from, heading, i > 0 ? -extra : 0), to: step(at, heading, i < p.legs.length - 1 ? extra : 0), heading }
    heading += 90 * (p.turns[i] ?? 0)
    return line
  })
}

export function boxOf(points: readonly Point[]): { readonly x: number; readonly y: number; readonly w: number; readonly h: number } {
  const xs = points.map((q) => q.x)
  const ys = points.map((q) => q.y)
  const [x, y] = [Math.min(...xs), Math.min(...ys)]
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
}

// Profil für die Zeichnung: Längen im gleichen Maßstab, Dicke und Radius mindestens so groß, dass man sie erkennt
export function drawn(p: Profile, scale: number): Profile {
  const legs = p.legs.map((l) => l * scale)
  const s = Math.max(5, p.s * scale)
  const shortest = Math.min(...legs.map((l, i) => l / Math.max(1, bendsAt(p, i))))
  const r = Math.max(2, Math.min(Math.max(p.r * scale, (p.r / p.s) * s * 0.7), shortest - s - 3))
  return { ...p, legs, s, r }
}
