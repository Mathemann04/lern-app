import { type Rational, rat } from '../rational.ts'
import { type ForceArrow, type ForceFigure, type SceneProp, G, bodiesOf, labelHalf, placeLabels, spanGeometry, viewOf } from './forces.ts'

// Gewicht und Gravitation (Physik, M10 Schritt 3a-3): Daten der Himmelskörper, Zahlen mit Zehnerpotenzen und die Bilder
// „Masse bleibt, Gewicht ändert sich“ (Körper an der Federwaage auf zwei Himmelskörpern) und „Abstand der Mittelpunkte“ (zwei
// Kugeln mit Maßlinien und den beiden gleich großen Gravitationskräften). Werte frei zugänglicher Tabellen, auf drei gültige
// Ziffern; die Fallbeschleunigung eines Himmelskörpers rechnet die App aus seiner Masse und seinem Radius (nur die Erde hat
// überall in der App $g = 9{,}81\,\mathrm{m/s^2}$).

const T = String.raw

// Gravitationskonstante in m³/(kg·s²)
export const GAMMA = 6.674e-11
export const GAMMA_LATEX = T`G = 6{,}674 \cdot 10^{-11}\,\mathrm{m^3/(kg{\cdot}s^2)}`
export const G_LATEX = T`g = 9{,}81\,\mathrm{m/s^2}`

// ---------------------------------------------------------------- Zahlen

// auf drei gültige Ziffern, wie angezeigt
export const sig3 = (x: number) => Number(x.toPrecision(3))

// Zahl mit drei gültigen Ziffern als LaTeX (Dezimalkomma), ab 10^6 und unter 10^-3 mit Zehnerpotenz: „1{,}46 \cdot 10^{-7}“,
// „3640“, „0{,}615“. Anders als motion.ts/valueLatex auch für sehr große und sehr kleine Zahlen genau
export function numLatex(x: number, digits = 3): string {
  if (x === 0) return '0'
  const sign = x < 0 ? '-' : ''
  const v = Number(Math.abs(x).toPrecision(digits))
  const e = Math.floor(Math.log10(v) + 1e-12)
  if (v >= 1e6 || v < 1e-3) {
    const m = (v / 10 ** e).toFixed(digits - 1)
    return `${sign}${m.replace('.', '{,}')} \\cdot 10^{${e}}`
  }
  return sign + v.toFixed(Math.max(0, digits - 1 - e)).replace('.', '{,}')
}

// gegebene Zahl mit Zehnerpotenz: Ziffern davor ohne Nullen am Ende, „5{,}97 \cdot 10^{24}“
export function sciLatex(mantissa: number, e: number): string {
  const text = mantissa.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')
  return `${text.replace('.', '{,}')} \\cdot 10^{${e}}`
}

// gegebene Zahl ohne Zehnerpotenz: höchstens drei Nachkommastellen, Nullen am Ende weg
export function plainLatex(x: number, decimals = 3): string {
  const fixed = x.toFixed(decimals)
  const text = fixed.includes('.') ? fixed.replace(/0+$/, '').replace(/\.$/, '') : fixed
  return text.replace('.', '{,}')
}

// genau als Bruch (für die freie Eingabe), auch sehr große und sehr kleine Zahlen: zwölf gültige Ziffern
export function ratOf(x: number): Rational {
  const [mant, expText] = Math.abs(x).toExponential(11).split('e')
  const digits = mant.replace('.', '')
  const e = Number(expText) - 11
  const n = BigInt(digits) * (e > 0 ? 10n ** BigInt(e) : 1n)
  const d = e < 0 ? 10n ** BigInt(-e) : 1n
  return rat(x < 0 ? -n : n, d)
}

// ---------------------------------------------------------------- Himmelskörper

export type Celestial = {
  readonly id: string
  // „der Mond“, „auf dem Mond“, „des Mondes“, Name als Index („\mathrm{Mond}“)
  readonly nom: string
  readonly on: string
  readonly gen: string
  readonly name: string
  // Masse als Ziffern und Zehnerpotenz, Radius in km
  readonly mass: readonly [number, number]
  readonly radiusKm: number
  // feste Oberfläche (Rover, Astronauten, Fallversuche); Gasplaneten und die Sonne nur für das Gravitationsgesetz
  readonly solid: boolean
}

export const EARTH: Celestial = { id: 'erde', nom: 'die Erde', on: 'auf der Erde', gen: 'der Erde', name: 'Erde', mass: [5.97, 24], radiusKm: 6371, solid: true }

export const CELESTIALS: readonly Celestial[] = [
  EARTH,
  { id: 'mond', nom: 'der Mond', on: 'auf dem Mond', gen: 'des Mondes', name: 'Mond', mass: [7.35, 22], radiusKm: 1738, solid: true },
  { id: 'mars', nom: 'der Mars', on: 'auf dem Mars', gen: 'des Mars', name: 'Mars', mass: [6.42, 23], radiusKm: 3397, solid: true },
  { id: 'venus', nom: 'die Venus', on: 'auf der Venus', gen: 'der Venus', name: 'Venus', mass: [4.87, 24], radiusKm: 6052, solid: true },
  { id: 'merkur', nom: 'der Merkur', on: 'auf dem Merkur', gen: 'des Merkur', name: 'Merkur', mass: [3.3, 23], radiusKm: 2440, solid: true },
  { id: 'io', nom: 'der Jupitermond Io', on: 'auf Io', gen: 'von Io', name: 'Io', mass: [8.93, 22], radiusKm: 1822, solid: true },
  { id: 'europa', nom: 'der Jupitermond Europa', on: 'auf Europa', gen: 'von Europa', name: 'Europa', mass: [4.8, 22], radiusKm: 1561, solid: true },
  { id: 'ganymed', nom: 'der Jupitermond Ganymed', on: 'auf Ganymed', gen: 'von Ganymed', name: 'Ganymed', mass: [1.48, 23], radiusKm: 2634, solid: true },
  { id: 'titan', nom: 'der Saturnmond Titan', on: 'auf Titan', gen: 'von Titan', name: 'Titan', mass: [1.35, 23], radiusKm: 2575, solid: true },
  { id: 'pluto', nom: 'der Zwergplanet Pluto', on: 'auf Pluto', gen: 'von Pluto', name: 'Pluto', mass: [1.3, 22], radiusKm: 1188, solid: true },
  { id: 'jupiter', nom: 'der Jupiter', on: 'auf dem Jupiter', gen: 'des Jupiter', name: 'Jupiter', mass: [1.9, 27], radiusKm: 71492, solid: false },
  { id: 'saturn', nom: 'der Saturn', on: 'auf dem Saturn', gen: 'des Saturn', name: 'Saturn', mass: [5.68, 26], radiusKm: 60268, solid: false },
  { id: 'sonne', nom: 'die Sonne', on: 'auf der Sonne', gen: 'der Sonne', name: 'Sonne', mass: [1.99, 30], radiusKm: 696000, solid: false },
]

export const celestial = (id: string): Celestial => {
  const c = CELESTIALS.find((x) => x.id === id)
  if (!c) throw new Error(`Unbekannter Himmelskörper ${id}`)
  return c
}

export const massOf = (c: Celestial) => c.mass[0] * 10 ** c.mass[1]
export const massLatex = (c: Celestial) => sciLatex(c.mass[0], c.mass[1])

// Fallbeschleunigung an der Oberfläche, auf drei gültige Ziffern (so steht sie in den Aufgaben); die Erde mit 9,81
export const surfaceG = (c: Celestial) => (c.id === 'erde' ? G : sig3((GAMMA * massOf(c)) / (c.radiusKm * 1000) ** 2))
// Index für g und F_G: „g_\mathrm{Mond}“
export const gTex = (c: Celestial) => (c.id === 'erde' ? 'g' : T`g_\mathrm{${c.name}}`)

// ---------------------------------------------------------------- Bild „Masse bleibt, Gewicht ändert sich“

// Pfeil der Gewichtskraft beim größten g
const LONGEST = 90

export type WeightPanel = { readonly title: string; readonly g: number }

// Ein Teilbild je Himmelskörper: Körper (Masse m) an einer Federwaage, darunter die Gewichtskraft. Der Pfeil beginnt am unteren
// Rand des Körpers auf seiner Wirkungslinie (durch den Schwerpunkt); seine Länge steht im Verhältnis der Beträge, die Masse ist
// in allen Teilbildern dieselbe
export function weightFigure(panels: readonly WeightPanel[], body: string, massTex = 'm'): ForceFigure {
  const gMax = Math.max(...panels.map((p) => p.g))
  const props: SceneProp[] = []
  const arrows: Omit<ForceArrow, 'label'>[] = []
  panels.forEach((p, i) => {
    const cx = i * 170
    props.push(
      { kind: 'text', at: { x: cx, y: 168 }, tex: T`\text{${p.title}}` },
      { kind: 'ceiling', y: 150, x0: cx - 46, x1: cx + 46 },
      { kind: 'rope', points: [{ x: cx, y: 150 }, { x: cx, y: 100 }] },
      { kind: 'box', center: { x: cx, y: 80 }, w: 48, h: 40, angle: 0, main: true, tex: massTex },
    )
    arrows.push({ id: `w${i + 1}`, tex: T`F_\mathrm{G}`, from: { x: cx, y: 60 }, angle: 270, length: Math.max(6, (p.g / gMax) * LONGEST), tone: 'a' })
  })
  const placed = placeLabels(arrows, bodiesOf(props))
  return { props, arrows: placed, view: viewOf(props, placed), body }
}

// ---------------------------------------------------------------- Bild „Abstand der Mittelpunkte“

export type GravityMode =
  // zwei Körper, nur der Abstand r der Mittelpunkte
  | 'mittelpunkte'
  // zwei Kugeln mit freiem Abstand d zwischen den Oberflächen: R_1, d, R_2 und r
  | 'oberflaeche'
  // Himmelskörper und ein Körper in der Höhe h: R, h, r
  | 'hoehe'
  // Körper auf der Oberfläche: R und die Gewichtskraft auf ihn
  | 'auf'

export type GravitySpec = {
  readonly mode: GravityMode
  // Bildradien links (großer Körper) und rechts, in Bildpunkten
  readonly big: number
  readonly small: number
  // Namen im großen Körper (LaTeX, etwa \text{Erde}) und Beschreibung für Vorlesehilfen
  readonly bigTex?: string
  readonly body: string
  // Kraftnamen auf den rechten bzw. linken Körper
  readonly forceTex?: readonly [string, string]
}

// Freier Raum zwischen den Oberflächen im Bild
const GAP = 118

// Zwei Kugeln auf einer Waagrechten: links der große Körper (Mittelpunkt im Ursprung), rechts der kleine. Die Gravitationskräfte
// beginnen in den Mittelpunkten und zeigen zueinander, gleich lang (3. Axiom); im Modus „auf“ nur die Kraft auf den kleinen
// Körper. Maßlinien: r unter den Körpern (mit Hilfslinien von den Mittelpunkten), R schräg im großen Körper, h bzw. d darüber.
// Nicht maßstäblich.
export function gravityFigure(o: GravitySpec): ForceFigure {
  const touching = o.mode === 'auf'
  const bx = o.big + (touching ? 0 : GAP) + o.small
  const A = { x: 0, y: 0 }
  const B = { x: bx, y: 0 }
  const props: SceneProp[] = [
    { kind: 'sphere', center: A, r: o.big, main: false, ...(o.bigTex ? { tex: o.bigTex } : {}) },
    { kind: 'sphere', center: B, r: o.small, main: true },
  ]
  const [onSmall, onBig] = o.forceTex ?? [T`F_\mathrm{G}`, T`F_\mathrm{G}'`]
  // Radius schräg nach links oben, damit er weder Pfeile noch andere Maßlinien kreuzt
  const radiusSpan = (tex: string): SceneProp => ({ kind: 'span', from: A, to: { x: A.x + o.big * Math.cos((130 * Math.PI) / 180), y: A.y + o.big * Math.sin((130 * Math.PI) / 180) }, tex, shift: 0, side: -1 })
  const above = Math.max(o.small, 10) + 16
  if (o.mode === 'oberflaeche') {
    props.push(radiusSpan('R_1'))
    if (o.small >= 16) props.push({ kind: 'span', from: B, to: { x: B.x + o.small * Math.cos((50 * Math.PI) / 180), y: o.small * Math.sin((50 * Math.PI) / 180) }, tex: 'R_2', shift: 0, side: 1 })
    props.push({ kind: 'span', from: { x: o.big, y: 0 }, to: { x: bx - o.small, y: 0 }, tex: 'd', shift: above })
  }
  if (o.mode === 'hoehe') {
    props.push(radiusSpan('R'))
    props.push({ kind: 'span', from: { x: o.big, y: 0 }, to: B, tex: 'h', shift: above })
  }
  if (o.mode === 'auf') props.push(radiusSpan('R'))
  if (o.mode !== 'auf') props.push({ kind: 'span', from: A, to: B, tex: 'r', shift: -(o.big + 16) })
  const arrows: Omit<ForceArrow, 'label'>[] = []
  if (touching) arrows.push({ id: 'fa', tex: onSmall, from: B, angle: 180, length: o.small + 18, tone: 'a' })
  else {
    // gleich lang, aus beiden Körpern sichtbar heraus und mit Platz zwischen den Spitzen
    const length = Math.min(o.big + 24, (bx - 30) / 2)
    arrows.push({ id: 'fa', tex: onSmall, from: B, angle: 180, length, tone: 'a' }, { id: 'fb', tex: onBig, from: A, angle: 0, length, tone: 'a' })
  }
  // Maßlinien und ihre Namen als Hindernisse für die Namen der Kräfte
  const obstacles = props.flatMap((p) => {
    if (p.kind !== 'span') return []
    const g = spanGeometry(p)
    const half = labelHalf(p.tex)
    const mid = { x: (g.a.x + g.b.x) / 2, y: (g.a.y + g.b.y) / 2 }
    const line = { center: mid, w: Math.hypot(g.b.x - g.a.x, g.b.y - g.a.y), h: 6, angle: (Math.atan2(g.b.y - g.a.y, g.b.x - g.a.x) * 180) / Math.PI }
    return [line, { center: g.label, w: 2 * half.x, h: 2 * half.y, angle: 0 }]
  })
  // der Name im großen Körper ebenso
  if (o.bigTex) obstacles.push({ center: { x: A.x, y: A.y - o.big * 0.45 }, w: 2 * labelHalf(o.bigTex).x, h: 2 * labelHalf(o.bigTex).y, angle: 0 })
  // die Kugeln selbst sind keine Hindernisse: Die Pfeile beginnen in ihnen, und der Name darf über dem großen Körper stehen
  const placed = placeLabels(arrows, obstacles)
  return { props, arrows: placed, view: viewOf(props, placed), body: o.body }
}
