import { type Rational, rat, ratAdd, ratDiv, ratMul, ratSub } from '../rational.ts'
import type { Rng } from '../random/rng.ts'

// Welle aus Abschnitten (M15 Schritt 3b, Vorlesung FGK-V 191–201), von links nach rechts, Maße in mm. Gerechnet wird, von welcher Seite
// der Drehmeißel einen Abschnitt erreicht, wie oft man umspannen muss und wie viel vom Rohteil als Späne abfällt.

export type Section = { readonly d: number; readonly l: number }
export type Shaft = readonly Section[]
export type Side = 'links' | 'rechts'
export type Access = 'rechts' | 'links' | 'beide' | 'keine'
export type Setups = 'eine' | 'zwei' | 'tal'

export const lengthOf = (s: Shaft) => s.reduce((sum, x) => sum + x.l, 0)
export const thickest = (s: Shaft) => Math.max(...s.map((x) => x.d))

// Der Meißel kommt von außen: Auf dem Weg darf kein dickerer Abschnitt liegen
export const reachable = (s: Shaft, i: number, from: Side) => (from === 'rechts' ? s.slice(i + 1) : s.slice(0, i)).every((x) => x.d <= s[i].d)
export function accessOf(s: Shaft, i: number): Access {
  const [left, right] = [reachable(s, i, 'links'), reachable(s, i, 'rechts')]
  return left && right ? 'beide' : left ? 'links' : right ? 'rechts' : 'keine'
}
// eine: alles von derselben Seite; zwei: einmal umspannen; tal: ein Abschnitt liegt zwischen zwei dickeren
export function setupsOf(s: Shaft): Setups {
  const all = (from: Side) => s.every((_, i) => reachable(s, i, from))
  if (all('rechts') || all('links')) return 'eine'
  return s.some((_, i) => accessOf(s, i) === 'keine') ? 'tal' : 'zwei'
}

const DIAMETERS = [20, 28, 36, 44, 52] as const
const LENGTHS = [16, 20, 24, 28, 32] as const

// Zufällige Welle mit lauter verschiedenen Durchmessern; setups: gewünschte Art
export function randomShaft(rng: Rng, count: number, setups: Setups): Shaft {
  const ds = rng.shuffle(DIAMETERS).slice(0, count).sort((a, b) => a - b)
  let order: number[]
  if (setups === 'eine') order = rng.chance(0.5) ? ds : [...ds].reverse()
  else
    do order = rng.shuffle(ds)
    while (setupsOf(order.map((d) => ({ d, l: 1 }))) !== setups)
  return order.map((d) => ({ d, l: rng.pick(LENGTHS) }))
}
// Reihenfolge der Dicken als Buchstaben, dünn = a: Form der Welle ohne Maße
export function shapeOf(s: Shaft): string {
  const sorted = [...new Set(s.map((x) => x.d))].sort((a, b) => a - b)
  return s.map((x) => 'abcdef'[sorted.indexOf(x.d)]).join('')
}

// ---------------------------------------------------------------- Späne

// Zylinder verhalten sich wie d² · l, der Faktor π/4 kürzt sich
const area = (d: number) => rat(d * d)
export const volume = (s: Shaft): Rational => s.reduce((sum, x) => ratAdd(sum, ratMul(area(x.d), rat(x.l))), rat(0))
// Anteil, der vom Rundstahl (Durchmesser des dicksten Abschnitts) stehen bleibt bzw. als Späne abfällt
export const keptShare = (s: Shaft, stock = thickest(s)): Rational => ratDiv(volume(s), ratMul(area(stock), rat(lengthOf(s))))
export const chipShare = (s: Shaft, stock = thickest(s)): Rational => ratSub(rat(1), keptShare(s, stock))

// ---------------------------------------------------------------- Ecken und geschliffene Sitze

// ground: der Zylinder wird geschliffen, thread: Außengewinde; face: die Planfläche zwischen diesem und dem nächsten Abschnitt wird geschliffen
export type Seat = Section & { readonly ground?: boolean; readonly thread?: boolean; readonly face?: boolean }
export type Corner = { readonly at: number; readonly kind: 'innen' | 'aussen' }
export type Relief = 'E' | 'F' | 'gewinde' | 'keiner'

// An jeder Schulter zwischen Abschnitt at und at + 1 gibt es eine Innenecke (am dünneren) und eine Außenkante (am dickeren)
export const cornersOf = (s: Shaft): Corner[] => s.slice(1).flatMap((x, at): Corner[] => (x.d === s[at].d ? [] : [{ at, kind: 'innen' }, { at, kind: 'aussen' }]))
export const thinnerSide = (s: Shaft, at: number) => (s[at].d < s[at + 1].d ? at : at + 1)

// Welcher Freistich gehört an diese Ecke? Nur dort, wo ein geschliffener Sitz oder ein Gewinde an einer Schulter endet
export function reliefAt(s: readonly Seat[], corner: Corner): Relief {
  if (corner.kind === 'aussen') return 'keiner'
  const seat = s[thinnerSide(s, corner.at)]
  if (seat.thread) return 'gewinde'
  if (!seat.ground) return 'keiner'
  return s[corner.at].face ? 'F' : 'E'
}
