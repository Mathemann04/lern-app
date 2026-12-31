import type { Pt } from './sandCasting.ts'

// Teile auf dem Druckbett (M15 Schritt 9, Vorlesung FGK 154–171, Stoff docs/konstruktion/konstruktion-teil2.md): Umriss von der Seite in mm
// (x nach rechts, y nach oben, Punkte gegen den Uhrzeigersinn), in die Tiefe überall gleich. Aus dem Umriss rechnet diese Datei die
// Unterseiten (Schräge, Brücke, Auskragung, frei beginnende Insel), wo Stützen nötig sind, wie viel davon und ob eine Last die Schichten
// auseinanderzieht. Bilder in partFigures.ts, gezeichnet in ui/kon/PrintPartView.tsx. Alle Maße und Grenzen sind erfundene Beispielwerte.

export type Limits = {
  // kleinster Winkel gegen das Druckbett, den der Drucker ohne Stütze schafft
  readonly angle: number
  // längste Brücke und längste Auskragung ohne Stütze in mm
  readonly bridge: number
  readonly lip: number
}
export const USUAL: Limits = { angle: 45, bridge: 10, lip: 3 }

export type UnderKind = 'schraege' | 'bruecke' | 'auskragung' | 'insel'
export const UNDER_NAMES: Readonly<Record<UnderKind, string>> = { schraege: 'schräger Überhang', bruecke: 'Brücke', auskragung: 'Auskragung', insel: 'Teil, das in der Luft beginnt' }
export type Under = {
  // Nummer der Kante im Umriss (von Punkt i zu Punkt i + 1)
  readonly edge: number
  readonly from: Pt
  readonly to: Pt
  readonly kind: UnderKind
  // Winkel gegen das Druckbett in Grad (waagerecht: 0) und Länge in der Waagerechten
  readonly angle: number
  readonly length: number
}

export type Quarter = 0 | 1 | 2 | 3
export const QUARTERS: readonly Quarter[] = [0, 1, 2, 3]

// um Vierteldrehungen gegen den Uhrzeigersinn gedreht und wieder auf das Bett gestellt (kleinstes x und y sind 0)
export function turned(points: readonly Pt[], quarter: Quarter): Pt[] {
  const spin = (p: Pt): Pt => (quarter === 0 ? p : quarter === 1 ? { x: -p.y, y: p.x } : quarter === 2 ? { x: -p.x, y: -p.y } : { x: p.y, y: -p.x })
  const list = points.map(spin)
  const [x0, y0] = [Math.min(...list.map((p) => p.x)), Math.min(...list.map((p) => p.y))]
  return list.map((p) => ({ x: p.x - x0, y: p.y - y0 }))
}
export const heightOf = (points: readonly Pt[]) => Math.max(...points.map((p) => p.y)) - Math.min(...points.map((p) => p.y))
export const widthOf = (points: readonly Pt[]) => Math.max(...points.map((p) => p.x)) - Math.min(...points.map((p) => p.x))

const EPS = 1e-6
export function undersides(points: readonly Pt[]): Under[] {
  const n = points.length
  const at = (i: number) => points[(i + n) % n]
  const out: Under[] = []
  points.forEach((a, i) => {
    const b = at(i + 1)
    const dx = b.x - a.x
    if (dx <= EPS || (a.y < EPS && b.y < EPS)) return
    const angle = (Math.atan2(Math.abs(b.y - a.y), dx) * 180) / Math.PI
    const [before, after] = [at(i - 1), at(i + 2)]
    if (Math.abs(b.y - a.y) > EPS) {
      // Schräge: Ihr unteres Ende muss auf etwas stehen, sonst beginnt das Teil dort in der Luft
      const [low, beyond] = a.y < b.y ? [a, before] : [b, after]
      const free = low.y > EPS && beyond.y > low.y + EPS
      out.push({ edge: i, from: a, to: b, kind: free ? 'insel' : 'schraege', angle, length: dx })
      return
    }
    // waagerechte Unterseite: gehalten ist ein Ende, wenn der Umriss dort nach unten weitergeht
    const [left, right] = [before.y < a.y - EPS, after.y < b.y - EPS]
    out.push({ edge: i, from: a, to: b, kind: left && right ? 'bruecke' : left || right ? 'auskragung' : 'insel', angle: 0, length: dx })
  })
  return out
}
export const needsSupport = (u: Under, limits: Limits): boolean =>
  u.kind === 'insel' || (u.kind === 'schraege' ? u.angle < limits.angle - EPS : u.kind === 'bruecke' ? u.length > limits.bridge + EPS : u.length > limits.lip + EPS)

const inside = (points: readonly Pt[], x: number, y: number): boolean => {
  let hit = false
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length]
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) hit = !hit
  })
  return hit
}
// Säulen der Stützen: je Stelle x von der Unterseite bis zum nächsten festen Boden darunter (Bett oder Teil)
export type Column = { readonly x: number; readonly top: number; readonly bottom: number }
export function supportColumns(points: readonly Pt[], limits: Limits, step = 2): Column[] {
  const out: Column[] = []
  for (const u of undersides(points).filter((x) => needsSupport(x, limits))) {
    const count = Math.max(1, Math.round(u.length / step))
    for (let i = 0; i < count; i++) {
      const x = u.from.x + (u.length * (i + 0.5)) / count
      const top = u.from.y + ((u.to.y - u.from.y) * (i + 0.5)) / count
      let bottom = 0
      for (let y = Math.floor((top - 0.6) * 2) / 2; y > 0; y -= 0.5)
        if (inside(points, x, y)) {
          bottom = y + 0.5
          break
        }
      if (top - bottom > 0.4) out.push({ x, top, bottom })
    }
  }
  return out
}
// Querschnitt aller Stützen in mm²
export const supportArea = (points: readonly Pt[], limits: Limits): number => supportColumns(points, limits, 1).reduce((sum, c) => sum + (c.top - c.bottom), 0)

// Auflage auf dem Bett in mm und ob der Schwerpunkt darüber liegt
export function footing(points: readonly Pt[]): { readonly contact: number; readonly stable: boolean } {
  const feet = points.flatMap((a, i) => {
    const b = points[(i + 1) % points.length]
    return a.y < EPS && b.y < EPS && b.x > a.x ? [[a.x, b.x] as const] : []
  })
  const contact = feet.reduce((sum, [a, b]) => sum + b - a, 0)
  let [area, moment] = [0, 0]
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length]
    const cross = a.x * b.y - b.x * a.y
    area += cross / 2
    moment += ((a.x + b.x) * cross) / 6
  })
  const middle = moment / area
  return { contact, stable: feet.length > 0 && middle > Math.min(...feet.map((f) => f[0])) + 1 && middle < Math.max(...feet.map((f) => f[1])) - 1 }
}

// ---------------------------------------------------------------- Teile

const pts = (...list: readonly (readonly [number, number])[]): Pt[] => list.map(([x, y]) => ({ x, y }))
export type PartId =
  | 'becher' | 'tisch' | 'pilz' | 'winkel' | 'haus' | 'stufe' | 'kelch' | 'bogen' | 'regal'
  | 'haken' | 'zugstab' | 'halter' | 'buegel' | 'wandhaken' | 'kleiderhaken' | 'kabelhalter' | 'seilhaken'
  | 'hebel' | 'schiene' | 'keil' | 'kufe'
// Last: pull = Richtung, in der die gefährdete Stelle gezogen wird (im Umriss der Grundlage), at = Angriffspunkt, dir = Pfeil
export type Load = { readonly pull: 'x' | 'y'; readonly at: Pt; readonly dir: Pt; readonly text: string; readonly where: string }
export type PrintPart = { readonly id: PartId; readonly name: string; readonly outline: readonly Pt[]; readonly depth: number; readonly load?: Load }
export const PRINT_PARTS: readonly PrintPart[] = [
  { id: 'becher', name: 'Kasten ohne Deckel', depth: 22, outline: pts([0, 0], [44, 0], [44, 28], [38, 28], [38, 6], [6, 6], [6, 28], [0, 28]) },
  { id: 'tisch', name: 'kleiner Tisch', depth: 22, outline: pts([4, 0], [10, 0], [10, 24], [38, 24], [38, 0], [44, 0], [44, 24], [48, 24], [48, 30], [0, 30], [0, 24], [4, 24]) },
  { id: 'pilz', name: 'Knopf mit Stiel', depth: 18, outline: pts([16, 0], [28, 0], [28, 24], [44, 24], [44, 32], [0, 32], [0, 24], [16, 24]) },
  { id: 'winkel', name: 'Winkel', depth: 20, outline: pts([0, 0], [40, 0], [40, 8], [8, 8], [8, 34], [0, 34]) },
  { id: 'haus', name: 'Modellhaus', depth: 22, outline: pts([0, 0], [36, 0], [36, 16], [40, 16], [18, 34], [-4, 16], [0, 16]) },
  { id: 'stufe', name: 'Stufenklotz', depth: 20, outline: pts([0, 0], [42, 0], [42, 10], [28, 10], [28, 20], [14, 20], [14, 30], [0, 30]) },
  { id: 'kelch', name: 'Fuß mit Schale', depth: 18, outline: pts([14, 0], [30, 0], [30, 8], [46, 20], [46, 32], [-2, 32], [-2, 20], [14, 8]) },
  { id: 'bogen', name: 'Torbogen', depth: 20, outline: pts([0, 0], [10, 0], [10, 16], [36, 16], [36, 0], [46, 0], [46, 28], [0, 28]) },
  { id: 'regal', name: 'Wandablage', depth: 20, outline: pts([0, 0], [6, 0], [6, 8], [36, 8], [36, 14], [6, 14], [6, 36], [0, 36]) },
  // Kraft in der Ebene des Umrisses: Am besten liegt der Umriss flach auf dem Bett
  { id: 'haken', name: 'Haken', depth: 9, outline: pts([0, 0], [30, 0], [30, 18], [22, 18], [22, 8], [8, 8], [8, 48], [0, 48]), load: { pull: 'y', at: { x: 15, y: 8 }, dir: { x: 0, y: -1 }, text: 'Oben ist er festgeschraubt, unten hängt eine Last daran', where: 'im langen Schaft' } },
  { id: 'zugstab', name: 'Zuglasche', depth: 9, outline: pts([0, 0], [20, 0], [20, 14], [14, 18], [14, 38], [20, 42], [20, 56], [0, 56], [0, 42], [6, 38], [6, 18], [0, 14]), load: { pull: 'y', at: { x: 10, y: 0 }, dir: { x: 0, y: -1 }, text: 'Oben ist sie festgehalten, unten wird daran gezogen', where: 'im schmalen Steg' } },
  { id: 'halter', name: 'Rohrhalter', depth: 10, outline: pts([0, 0], [28, 0], [28, 8], [8, 8], [8, 40], [28, 40], [28, 48], [0, 48]), load: { pull: 'y', at: { x: 24, y: 0 }, dir: { x: 0, y: -1 }, text: 'Oben ist er festgehalten, unten zieht das Rohr nach unten', where: 'im langen Steg' } },
  { id: 'buegel', name: 'Spannbügel', depth: 10, outline: pts([0, 0], [8, 0], [8, 34], [30, 34], [30, 0], [38, 0], [38, 42], [0, 42]), load: { pull: 'y', at: { x: 4, y: 0 }, dir: { x: 0, y: -1 }, text: 'Oben liegt er auf einem Balken, an den beiden Enden wird nach unten gezogen', where: 'in den beiden Schenkeln' } },
  { id: 'wandhaken', name: 'Wandhaken', depth: 10, outline: pts([0, 0], [7, 0], [7, 6], [28, 6], [28, 13], [7, 13], [7, 34], [18, 34], [18, 41], [7, 41], [7, 50], [0, 50]), load: { pull: 'y', at: { x: 23, y: 6 }, dir: { x: 0, y: -1 }, text: 'Oben ist er festgeschraubt, am unteren Arm hängt eine Last', where: 'in der langen Rückwand' } },
  { id: 'kleiderhaken', name: 'Kleiderhaken', depth: 9, outline: pts([6, 0], [38, 0], [38, 16], [30, 16], [30, 8], [14, 8], [14, 52], [0, 52], [0, 44], [6, 44]), load: { pull: 'y', at: { x: 22, y: 8 }, dir: { x: 0, y: -1 }, text: 'Oben hängt er mit seiner Nase an einer Stange, unten hängt eine schwere Jacke daran', where: 'im langen Schaft' } },
  { id: 'kabelhalter', name: 'Kabelhalter', depth: 10, outline: pts([5, 0], [32, 0], [32, 7], [13, 7], [13, 40], [26, 40], [26, 47], [5, 47], [5, 27], [0, 27], [0, 20], [5, 20]), load: { pull: 'y', at: { x: 25, y: 7 }, dir: { x: 0, y: -1 }, text: 'Oben ist er eingehängt, unten zieht ein schweres Kabel nach unten', where: 'im langen Steg' } },
  { id: 'seilhaken', name: 'Seilhaken', depth: 9, outline: pts([8, 0], [40, 0], [40, 14], [33, 14], [33, 7], [16, 7], [16, 46], [0, 46], [0, 32], [6, 32], [6, 39], [8, 39]), load: { pull: 'y', at: { x: 24, y: 7 }, dir: { x: 0, y: -1 }, text: 'Oben greift er über eine Kante, unten zieht ein Seil nach unten', where: 'im langen Schaft' } },
  // Kraft biegt einen flachen Balken: Er liegt am besten mit seiner breiten Seite auf dem Bett
  { id: 'hebel', name: 'Hebel mit Anschlag', depth: 14, outline: pts([0, 0], [60, 0], [60, 8], [14, 8], [14, 22], [0, 22]), load: { pull: 'x', at: { x: 55, y: 8 }, dir: { x: 0, y: -1 }, text: 'Links am Anschlag ist er festgehalten, rechts drückt eine Kraft auf sein Ende', where: 'im langen Arm neben dem Anschlag' } },
  { id: 'schiene', name: 'Leiste mit Steg', depth: 14, outline: pts([0, 0], [62, 0], [62, 7], [36, 7], [36, 22], [26, 22], [26, 7], [0, 7]), load: { pull: 'x', at: { x: 58, y: 7 }, dir: { x: 0, y: -1 }, text: 'In der Mitte ist sie am Steg festgehalten, rechts drückt eine Kraft auf ihr Ende', where: 'in der Leiste neben dem Steg' } },
  { id: 'keil', name: 'Stützarm', depth: 14, outline: pts([0, 0], [62, 0], [62, 6], [18, 24], [0, 24]), load: { pull: 'x', at: { x: 57, y: 8 }, dir: { x: 0, y: -1 }, text: 'Links ist er an der Wand befestigt, rechts drückt eine Kraft auf seine Spitze', where: 'neben der Wand' } },
  { id: 'kufe', name: 'Kufe mit zwei Klötzen', depth: 14, outline: pts([0, 0], [60, 0], [60, 18], [48, 18], [48, 8], [12, 8], [12, 18], [0, 18]), load: { pull: 'x', at: { x: 30, y: 8 }, dir: { x: 0, y: -1 }, text: 'Sie liegt links und rechts auf, in der Mitte drückt eine Kraft nach unten', where: 'in der dünnen Mitte' } },
]
export const printPart = (id: string) => PRINT_PARTS.find((p) => p.id === id)

// ---------------------------------------------------------------- Lagen auf dem Druckbett

// flach: Der Umriss liegt auf dem Bett, die Schichten stapeln sich in die Tiefe des Teils
export type Pose = Quarter | 'flach'
export const POSES: readonly Pose[] = [0, 1, 2, 3, 'flach']
export type PoseFault = 'nichts' | 'stuetzen' | 'schichten' | 'beides'
export const FAULT_NAMES: Readonly<Record<PoseFault, string>> = { nichts: 'nichts', stuetzen: 'Es braucht Stützen', schichten: 'Die Kraft zieht die Schichten auseinander', beides: 'Beides: Stützen nötig und Schichten werden auseinandergezogen' }
export type PoseCheck = { readonly pose: Pose; readonly support: number; readonly apart: boolean; readonly stands: boolean; readonly height: number; readonly fault: PoseFault }

export function checkPose(part: PrintPart, pose: Pose, limits: Limits = USUAL): PoseCheck {
  if (pose === 'flach') return { pose, support: 0, apart: false, stands: true, height: part.depth, fault: 'nichts' }
  const outline = turned(part.outline, pose)
  const support = supportArea(outline, limits)
  const { contact, stable } = footing(outline)
  // Beim Druck stapeln sich die Schichten nach oben; nach einer Vierteldrehung ist das die x-Richtung des Umrisses
  const up = pose % 2 === 0 ? 'y' : 'x'
  const apart = part.load !== undefined && part.load.pull === up
  return { pose, support, apart, stands: stable && contact >= 6, height: heightOf(outline), fault: support > 0 && apart ? 'beides' : support > 0 ? 'stuetzen' : apart ? 'schichten' : 'nichts' }
}
// Lagen, in denen das Teil sicher steht
export const posesOf = (part: PrintPart, flat: boolean, limits: Limits = USUAL): PoseCheck[] => POSES.filter((p) => flat || p !== 'flach').map((p) => checkPose(part, p, limits)).filter((c) => c.stands)

// ---------------------------------------------------------------- Prüfkörper mit je einer Schräge, Brücke und Auskragung

export type TestBody = { readonly angle: number; readonly bridge: number; readonly lip: number }
export const TEST = { wall: 9, foot: 11, rise: 14, height: 34, run: 14, flange: 6 } as const
export function testBody({ angle, bridge, lip }: TestBody): Pt[] {
  const { wall, foot, rise, height, run, flange } = TEST
  const right = wall + bridge + foot
  // Die Schräge ladet so weit aus, dass über ihr noch eine senkrechte Kante bleibt
  const tan = Math.tan((angle * Math.PI) / 180)
  const out = Math.min(run, (height - 12) / tan)
  const start = height - 5 - out * tan
  return [
    { x: 0, y: 0 }, { x: wall, y: 0 }, { x: wall, y: rise }, { x: wall + bridge, y: rise }, { x: wall + bridge, y: 0 }, { x: right, y: 0 },
    { x: right, y: start }, { x: right + out, y: height - 5 }, { x: right + out, y: height }, { x: -lip, y: height }, { x: -lip, y: height - flange }, { x: 0, y: height - flange },
  ]
}
export const mirrored = (points: readonly Pt[]): Pt[] => [...points].reverse().map((p) => ({ x: -p.x, y: p.y }))
