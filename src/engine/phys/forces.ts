// Freikörperbild (Physik, M10 Schritt 3a-1): Szene und Kräfte als reine Daten. Die Szene zeigt Unterlage, Körper, Seile und
// Rollen; die Kräfte stehen als Pfeile an ihrem Angriffspunkt. Im Lernbildschirm schaltet man Pfeile an und aus
// (ui/phys/ForceFigure.tsx), beim Ergebnis und auf Lernkarten stehen nur die richtigen.
//
// Koordinaten in Bildpunkten mit y nach oben (das Bild dreht sie um), Winkel in Grad gegen die x-Achse, gegen den
// Uhrzeigersinn (0 = nach rechts, 90 = nach oben).

export type Pt = { readonly x: number; readonly y: number }

export type SceneProp =
  // waagrechte Unterlage (Boden, Tisch, Ladefläche), schraffiert darunter
  | { readonly kind: 'floor'; readonly y: number; readonly x0: number; readonly x1: number }
  // Decke, schraffiert darüber
  | { readonly kind: 'ceiling'; readonly y: number; readonly x0: number; readonly x1: number }
  // senkrechte Wand, schraffiert auf der Seite side (vom Körper weg)
  | { readonly kind: 'wall'; readonly x: number; readonly y0: number; readonly y1: number; readonly side: 'left' | 'right' }
  // schiefe Ebene als Dreieck; Winkel am Fuß (corner) mit Bogen und Namen
  | { readonly kind: 'wedge'; readonly points: readonly Pt[]; readonly corner: Pt; readonly from: number; readonly to: number; readonly tex: string }
  // Kiste, Klotz, Buch …: Rechteck um center, gedreht um angle; main = der freigeschnittene Körper (kräftig), sonst blass
  | { readonly kind: 'box'; readonly center: Pt; readonly w: number; readonly h: number; readonly angle: number; readonly main: boolean; readonly tex?: string }
  // Ball oder Kugel
  | { readonly kind: 'ball'; readonly center: Pt; readonly r: number; readonly main: boolean }
  // Seil oder Kabel als Linienzug
  | { readonly kind: 'rope'; readonly points: readonly Pt[] }
  // feste Rolle mit Halterung zum Punkt mount
  | { readonly kind: 'pulley'; readonly center: Pt; readonly r: number; readonly mount: Pt }
  // Rad (Lkw)
  | { readonly kind: 'wheel'; readonly center: Pt; readonly r: number }
  // Kabine eines Aufzugs (Rahmen)
  | { readonly kind: 'cabin'; readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }
  // Stange, mit der eine Hand drückt
  | { readonly kind: 'rod'; readonly from: Pt; readonly to: Pt }
  // Flugbahn, gestrichelt
  | { readonly kind: 'path'; readonly points: readonly Pt[] }
  // Bewegung (v) oder Beschleunigung (a) des Körpers als dünner Pfeil neben ihm: keine Kraft
  | { readonly kind: 'motion'; readonly from: Pt; readonly angle: number; readonly length: number; readonly tex: string; readonly label: Pt }
  // seit Schritt 3a-3 (Gewicht und Gravitation): Himmelskörper oder Kugel mit Mittelpunkt als Punkt; main wie bei box, tex:
  // Name im Körper (LaTeX, etwa \text{Erde})
  | { readonly kind: 'sphere'; readonly center: Pt; readonly r: number; readonly main: boolean; readonly tex?: string }
  // Maßlinie von from nach to mit Spitzen an beiden Enden und Namen tex (etwa r, R, h). shift: um so viele Bildpunkte quer
  // verschoben (positiv links der Richtung from → to), dann mit gestrichelten Hilfslinien zu from und to; der Name steht auf
  // der Seite side (ohne Angabe auf der Seite der Verschiebung, bei shift 0 links)
  | { readonly kind: 'span'; readonly from: Pt; readonly to: Pt; readonly tex: string; readonly shift: number; readonly side?: 1 | -1 }
  // Beschriftung im Bild (LaTeX), etwa der Name eines Himmelskörpers über einem Teilbild
  | { readonly kind: 'text'; readonly at: Pt; readonly tex: string }
  // seit Schritt 3b-3 (Federn): Schraubenfeder als Zickzack von from nach to (coils Windungen, Breite width), Name tex neben ihrer
  // Mitte auf der Seite side (1: links der Richtung from → to, −1: rechts), at: Anteil der Länge, auf dessen Höhe der Name steht
  | { readonly kind: 'spring'; readonly from: Pt; readonly to: Pt; readonly coils: number; readonly width: number; readonly tex?: string; readonly side?: 1 | -1; readonly at?: number }
  // seit Schritt 3c-2 (Reibung): Winkelbogen um center mit Radius r von from bis to (Grad, gegen den Uhrzeigersinn), Name tex außen
  // vor der Mitte des Bogens (arcLabel)
  | { readonly kind: 'arc'; readonly center: Pt; readonly r: number; readonly from: number; readonly to: number; readonly tex: string }
  // seit Schritt 3d-1 (Aufzug und Trägheitskräfte): Person als Strichfigur, foot = Mitte zwischen den Füßen, h = Größe im Bild;
  // main wie bei box
  | { readonly kind: 'person'; readonly foot: Pt; readonly h: number; readonly main: boolean }
  // seit Schritt 3d-2 (Kreisbewegung): Scheibe von oben (Drehscheibe) bzw. mit inner Ring (kreisförmige Straße), blass gefüllt
  | { readonly kind: 'disk'; readonly center: Pt; readonly r: number; readonly inner?: number }

// Farbe eines Pfeils, wenn er gewählt ist (Variablen in index.css): a blau, b orange, c blaugrün, r violett
export type ArrowTone = 'a' | 'b' | 'c' | 'r'

export type ForceArrow = {
  // Id der Antwort im Schritt (Choice.id)
  readonly id: string
  // Name als LaTeX, z. B. F_\mathrm{G}
  readonly tex: string
  readonly from: Pt
  readonly angle: number
  readonly length: number
  readonly tone: ArrowTone
  // Mitte des Namens
  readonly label: Pt
  // seit Schritt 3b-2: Name nicht zeigen (ein anderer Pfeil trägt denselben Namen an derselben Stelle, z. B. beide Enden eines Seils)
  readonly hidden?: boolean
  // seit Schritt 3c-1 (schiefe Ebene): Komponente einer anderen Kraft (Hangabtrieb, Gewichtskraft senkrecht zur Ebene), dünn und
  // gestrichelt gezeichnet: keine zusätzliche Kraft
  readonly component?: boolean
  // seit Schritt 3d-1 (Aufzug und Trägheitskräfte): Trägheitskraft im beschleunigten Bezugssystem, gestrichelt gezeichnet (keine
  // Kraft, die ein anderer Körper ausübt)
  readonly inertial?: boolean
}

export type ForceFigure = {
  readonly props: readonly SceneProp[]
  readonly arrows: readonly ForceArrow[]
  // Ausschnitt: x, y = linke untere Ecke
  readonly view: { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
  // der freigeschnittene Körper in Worten (für Vorlesehilfen), z. B. „das Buch“
  readonly body: string
  // nur diese Pfeile zeigen (Ergebnis: die richtigen); ohne Angabe alle zum Antippen
  readonly shown?: readonly string[]
  // seit Schritt 3b-2 (Seile und Rollen): „Abspielen“, die Körper laufen aus der Ruhe gleichmäßig beschleunigt los
  readonly play?: ForcePlay
  // seit Schritt 3c-1 (schiefe Ebene): Regler für die Neigung; das Bild wird zu jedem Winkel neu gerechnet (phys/slope.ts)
  readonly tilt?: ForceTilt
  // seit Schritt 3c-2 (Reibung): Regler für die Zugkraft mit dem Diagramm „Reibungskraft gegen Zugkraft“ (phys/friction.ts)
  readonly pull?: ForcePull
  // seit Schritt 3d-1 (Aufzug und Trägheitskräfte): Regler für die Beschleunigung, Sicht von außen oder im beschleunigten System
  // (phys/inertia.ts)
  readonly accel?: ForceAccel
  // seit Schritt 3d-2 (Kreisbewegung): Regler für die Geschwindigkeit, Sicht von außen oder mitbewegt, „Abspielen“ (phys/circular.ts)
  readonly circle?: ForceCircle
}

// Kreisbewegung (Schritt 3d-2): ein Körper läuft gleichförmig auf einem Kreis, von oben gesehen. seil: Kugel an einer Schnur oder
// einem Draht (die Kraft der Schnur zeigt zur Mitte); kurve: Fahrzeug auf einer kreisförmigen Fahrbahn (Haftreibung zur Mitte);
// scheibe: Körper auf einer Drehscheibe (Haftreibung zur Mitte). Die Kraft zur Mitte ist m v²/r (Zentripetalkraft); mitbewegt kommt
// die Zentrifugalkraft m v²/r nach außen dazu. Reicht die Kraft nicht (größte Haftreibung μ_H m g bzw. Reißkraft der Schnur), rutscht
// der Körper bzw. reißt die Schnur: Er bewegt sich tangential weiter. Gewichtskraft und Normalkraft stehen senkrecht zum Bild.
export type CircleScene = 'seil' | 'kurve' | 'scheibe'
export type CircleSpec = {
  readonly scene: CircleScene
  // Masse in kg, Radius in m
  readonly m: number
  readonly r: number
  // Name der Kraft zur Mitte (LaTeX, etwa F_\mathrm{S}) und in Worten mit Artikel („die Kraft der Schnur“)
  readonly forceTex: string
  readonly forceWords: string
  // Haftreibungs- und Gleitreibungszahl (kurve, scheibe) bzw. Reißkraft der Schnur in N (seil); ohne Angabe reicht die Kraft immer
  readonly muH?: number
  readonly muG?: number
  readonly Fmax?: number
  // was reißen kann, in Worten mit Artikel („der Draht“; ohne Angabe „die Schnur“)
  readonly cord?: string
  // Kräfte in kN anzeigen
  readonly kN?: boolean
  // der Körper in Worten
  readonly body: string
}
export type ForceCircle = {
  readonly spec: CircleSpec
  // Geschwindigkeit der Aufgabe (Start des Reglers) und größte des Reglers in m/s
  readonly v: number
  readonly max: number
  readonly caption: string
  // Geschwindigkeit auch in km/h zeigen (Fahrzeuge), Drehzahl in U/min (Drehscheibe)
  readonly kmh?: boolean
  readonly rpm?: boolean
}

// Aufzug und Trägheitskräfte (Schritt 3d-1): ein Körper in einem beschleunigten Fahrzeug. person: Person auf einer Waage im Aufzug
// (Normalkraft m (g + a), Anzeige m (g + a) / g); kabine: die Kabine samt Ladung am Seil (Seilkraft m (g + a)); lot: Kugel an einem
// Faden im Wagen (Ausschlag tan φ = a / g gegen die Beschleunigung, Fadenkraft m √(g² + a²)); kiste: Kiste auf der Ladefläche eines
// Lkw (haftet, solange m |a| ≤ μ_H m g, sonst Gleitreibung μ_G m g). Von außen wirken nur echte Kräfte, ihre Summe ist m a; im
// beschleunigten System kommt die Trägheitskraft −m a dazu, dann ist die Summe 0 (d'Alembert).
// fahrgast: Person (oder Gegenstand, thing) im waagerecht beschleunigten Wagen, eine Kraft F (Lehne, Gurt, Haltestange) beschleunigt
// sie mit; last: Last an einem Seil (Kran, Winde) ohne Schacht, Seilkraft wie bei der Kabine
export type AccelScene = 'person' | 'kabine' | 'lot' | 'kiste' | 'fahrgast' | 'last'
export type AccelSpec = {
  readonly scene: AccelScene
  // Masse des freigeschnittenen Körpers in kg (Kabine: samt Ladung)
  readonly m: number
  // Aufzug: Fahrtrichtung (Pfeil v; 'stand': ohne Pfeil v). Wagen und Lkw fahren immer nach rechts.
  readonly travel: 'auf' | 'ab' | 'stand'
  readonly muH?: number
  readonly muG?: number
  // Aufzug: Name des Gegengewichts und der Kabine (nur, wenn sie zur Aufgabe gehören; sonst blass ohne Namen)
  readonly counterTex?: string
  readonly cabinTex?: string
  // fahrgast: ein Gegenstand (Kiste) statt einer Person
  readonly thing?: boolean
  // Kräfte in kN anzeigen
  readonly kN?: boolean
  // der Körper in Worten
  readonly body: string
}
export type ForceAccel = {
  readonly spec: AccelSpec
  // Beschleunigung der Aufgabe (Start des Reglers) und Bereich des Reglers in m/s²: Aufzug nach oben positiv, Wagen und Lkw in
  // Fahrtrichtung (nach rechts) positiv
  readonly a: number
  readonly min: number
  readonly max: number
  readonly caption: string
  // Aufzug: „Fahrt abspielen“ (anfahren, gleichförmig, bremsen) mit diesem Betrag der Beschleunigung in m/s²
  readonly ride?: number
}

// Reibung auf waagerechter Unterlage (Schritt 3c-2): Eine Kraft F zieht oder drückt den Körper unter dem Winkel beta gegen die
// Waagerechte (Richtung der Kraft in Grad: positiv schräg nach oben gezogen, negativ schräg von oben gedrückt, 0 waagerecht). Die
// Normalkraft ist m g − F sin beta. Bis zur größten Haftreibung μ_H F_N haftet der Körper (die Haftreibung ist so groß wie der Teil
// der Kraft längs des Bodens), darüber gleitet er mit μ_G F_N. Ein Wagen (roll) hat nur die Rollreibung μ_R (in muH und muG).
export type PullSpec = {
  // Masse in kg
  readonly m: number
  readonly muH: number
  readonly muG: number
  readonly roll?: boolean
  readonly beta: number
  // gedrückt: Die Kraft greift links oben an und zeigt zum Körper hin (sonst zieht sie rechts)
  readonly push?: boolean
  // Kräfte in kN anzeigen (schwere Körper)
  readonly kN?: boolean
  // der Körper in Worten
  readonly body: string
}
export type ForcePull = {
  readonly spec: PullSpec
  // Kraft der Aufgabe (Start des Reglers) und größte Kraft des Reglers in N
  readonly F: number
  readonly max: number
  readonly caption: string
  // Abstand der Gitterlinien im Diagramm (in N bzw. kN; ohne Angabe 1, 2 oder 5 mal eine Zehnerpotenz): Bei einer Messung als
  // Angabe liegen die abzulesenden Werte auf dem Gitter
  readonly grid?: { readonly x: number; readonly y: number }
}

// Schiefe Ebene (Schritt 3c-1): Wie die Kräfte vom Winkel abhängen. glatt: ohne Reibung, der Körper rutscht; reibung: losgelassen,
// haftet bis zum Grenzwinkel (tan α ≤ μ_H), darüber Gleitreibung; zug: ein Seil längs der Ebene zieht ihn hinauf (Beschleunigung a,
// Gleitreibung μ_G, beides auch 0); waagerecht: eine waagerechte Kraft hält ihn auf der glatten Ebene; hinauf: er gleitet nach einem
// Stoß hinauf und wird langsamer (Gleitreibung μ_G, auch 0)
export type SlopeMode = 'glatt' | 'reibung' | 'zug' | 'waagerecht' | 'hinauf'
export type SlopeSpec = {
  readonly mode: SlopeMode
  // Masse in kg (für die Kräfte der Anzeige)
  readonly m: number
  readonly muH?: number
  readonly muG?: number
  // zug: Beschleunigung längs der Ebene hinauf in m/s²
  readonly a?: number
  // hinauf: Geschwindigkeit am Anfang in m/s
  readonly v0?: number
  // Kräfte in kN anzeigen (schwere Körper)
  readonly kN?: boolean
  // zug: der Körper wird nur festgehalten (kein Pfeil für v) bzw. gleichförmig hinabgelassen (v zeigt hinab); Name der Kraft längs
  // der Ebene (ohne Angabe F_S)
  readonly still?: boolean
  readonly down?: boolean
  readonly pullTex?: string
  // der Körper in Worten
  readonly body: string
}
export type ForceTilt = {
  readonly spec: SlopeSpec
  // Neigung der Aufgabe (Start des Reglers) und Bereich des Reglers in Grad
  readonly alpha: number
  readonly min: number
  readonly max: number
  readonly caption: string
}

// Abspielen (Schritt 3b-2): Körper, die ein Seil verbindet, legen denselben Weg zurück, jeder in seine Richtung. Jeder Teil der
// Szene und jeder Pfeil gehört zu einem Körper (Gruppe ab 1) oder steht still (Gruppe 0); ein Seil hat je Punkt eine Gruppe, so
// wird es zwischen festem Punkt (Rolle) und Körper kürzer oder länger. Der Weg im Bild ist geschönt (travel Bildpunkte am Ende),
// Zeit, Geschwindigkeit und Weg der Anzeige sind echt.
export type ForcePlay = {
  // Richtung je Gruppe als Einheitsvektor (Index = Gruppe; Gruppe 0 = keine Bewegung)
  readonly dirs: readonly Pt[]
  // Gruppe je Teil der Szene (Index wie props): eine Zahl oder bei Seilen und Linien eine je Punkt
  readonly groups: readonly (number | readonly number[])[]
  // Gruppe je Pfeil (Id); fehlt eine, steht der Pfeil still
  readonly arrowGroups: Readonly<Record<string, number>>
  // Weg im Bild am Ende in Bildpunkten
  readonly travel: number
  // Beschleunigung in m/s² und Dauer in s (aus der Ruhe)
  readonly a: number
  readonly duration: number
  // für Vorlesehilfen und unter dem Bild
  readonly words: string
  readonly caption: string
  // seit Schritt 3b-3 (Federn): „Last anhängen“ statt einer Bewegung. Die Last wird langsam angehängt: Alles rückt gleichmäßig
  // (travel · share), die Pfeile wachsen mit der Kraft; die Anzeige zeigt Kraft F (in N) und Auslenkung x (in m, angezeigt in
  // unit). dirs dürfen dann kürzer als 1 sein: Anteil des Wegs (Verbindung zweier Federn in Reihe rückt nur um die obere Dehnung).
  // a und duration sind dabei bedeutungslos.
  readonly load?: { readonly F: number; readonly x: number; readonly unit: 'cm' | 'mm' }
}

export const G = 9.81

// ---------------------------------------------------------------- Feder (Schritt 3b-3)

// Punkte des Zickzacks: gerade Enden, dazwischen 2 · coils Zacken abwechselnd links und rechts
export function springPoints(p: Extract<SceneProp, { kind: 'spring' }>): Pt[] {
  const d = sub(p.to, p.from)
  const l = len(d) || 1
  const e = { x: d.x / l, y: d.y / l }
  const n = { x: -e.y, y: e.x }
  const lead = Math.min(7, l * 0.14)
  const body = l - 2 * lead
  const zigs = 2 * p.coils
  const out: Pt[] = [p.from, add(p.from, e, lead)]
  for (let i = 0; i < zigs; i++) out.push(add(add(p.from, e, lead + (body * (i + 0.5)) / zigs), n, (i % 2 === 0 ? 1 : -1) * (p.width / 2)))
  out.push(add(p.from, e, l - lead), p.to)
  return out
}

// Mitte des Namens einer Feder: neben ihr, auf der Höhe at (Anteil der Länge, sonst die Mitte)
export function springLabel(p: Extract<SceneProp, { kind: 'spring' }>): Pt | null {
  if (!p.tex) return null
  const d = sub(p.to, p.from)
  const l = len(d) || 1
  const n = { x: -d.y / l, y: d.x / l }
  const half = labelHalf(p.tex)
  const across = Math.abs(n.x) * half.x + Math.abs(n.y) * half.y
  return add(add(p.from, d, p.at ?? 0.5), n, (p.side ?? 1) * (p.width / 2 + across + 4))
}

export const rad = (deg: number) => (deg * Math.PI) / 180
export const dir = (deg: number): Pt => ({ x: Math.cos(rad(deg)), y: Math.sin(rad(deg)) })
export const add = (p: Pt, v: Pt, k = 1): Pt => ({ x: p.x + v.x * k, y: p.y + v.y * k })
export const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y })
export const len = (v: Pt) => Math.hypot(v.x, v.y)
export const tipOf = (a: Pick<ForceArrow, 'from' | 'angle' | 'length'>): Pt => add(a.from, dir(a.angle), a.length)
// Winkel auf [0, 360)
export const norm360 = (deg: number) => ((deg % 360) + 360) % 360
// kleinster Unterschied zweier Richtungen in Grad
export const angleGap = (a: number, b: number) => {
  const d = Math.abs(norm360(a) - norm360(b))
  return Math.min(d, 360 - d)
}

// Punkt an der Stelle (u, v) eines um angle gedrehten Rechtecks um center: u längs, v quer (in Bildpunkten)
export const onBox = (center: Pt, angle: number, u: number, v: number): Pt => add(add(center, dir(angle), u), dir(angle + 90), v)

// Abstand eines Punkts von einer Strecke
export function pointSegment(p: Pt, a: Pt, b: Pt): number {
  const ab = sub(b, a)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * ab.x + (p.y - a.y) * ab.y) / (ab.x * ab.x + ab.y * ab.y || 1)))
  return len(sub(p, add(a, ab, t)))
}

// Kleinster Abstand zweier Pfeile (als Strecken), ohne die ersten 6 Bildpunkte am gemeinsamen Angriffspunkt: Pfeile, die
// am selben Punkt in verschiedene Richtungen beginnen, kreuzen sich dort nicht im Sinn des Bilds
export function arrowGap(a: Pick<ForceArrow, 'from' | 'angle' | 'length'>, b: Pick<ForceArrow, 'from' | 'angle' | 'length'>): number {
  const shared = len(sub(a.from, b.from)) < 1
  const skip = shared ? 6 : 0
  const a0 = add(a.from, dir(a.angle), skip)
  const b0 = add(b.from, dir(b.angle), skip)
  const a1 = tipOf(a)
  const b1 = tipOf(b)
  // Strecken schneiden sich? (dann Abstand 0)
  const cross = (o: Pt, p: Pt, q: Pt) => (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x)
  const d1 = cross(a0, a1, b0)
  const d2 = cross(a0, a1, b1)
  const d3 = cross(b0, b1, a0)
  const d4 = cross(b0, b1, a1)
  if (d1 * d2 < 0 && d3 * d4 < 0) return 0
  return Math.min(pointSegment(a0, b0, b1), pointSegment(a1, b0, b1), pointSegment(b0, a0, a1), pointSegment(b1, a0, a1))
}

// Halbe Größe eines Namens im Bild (KaTeX in etwa 14 px): Breite nach der Zahl der Zeichen im Index
export function labelHalf(tex: string): Pt {
  const visible = tex
    .replace(/\\mathrm\{([^}]*)\}/g, '$1')
    .replace(/\\[a-z]+/g, '')
    .replace(/[{}_^\s]/g, '')
  return { x: 4 + visible.length * 4.2, y: 9 }
}

// Körper der Szene (Kiste, Ball) als gedrehte Rechtecke: Namen weichen ihnen aus, Pfeile ragen aus ihnen heraus
export type Body = { readonly center: Pt; readonly w: number; readonly h: number; readonly angle: number }
export const bodiesOf = (props: readonly SceneProp[]): Body[] =>
  props.flatMap((p): Body[] =>
    p.kind === 'box'
      ? [{ center: p.center, w: p.w, h: p.h, angle: p.angle }]
      : p.kind === 'ball' || p.kind === 'sphere'
        ? [{ center: p.center, w: 2 * p.r, h: 2 * p.r, angle: 0 }]
        : p.kind === 'person'
          ? [personBody(p)]
          : [],
  )

// Person (Schritt 3d-1): Rechteck um die Strichfigur
export const personBody = (p: Extract<SceneProp, { kind: 'person' }>): Body => ({ center: { x: p.foot.x, y: p.foot.y + p.h / 2 }, w: 0.4 * p.h, h: p.h, angle: 0 })

// Maßlinie (Schritt 3a-3): Enden der verschobenen Linie und Mitte ihres Namens
export function spanGeometry(p: Extract<SceneProp, { kind: 'span' }>): { readonly a: Pt; readonly b: Pt; readonly label: Pt } {
  const d = sub(p.to, p.from)
  const n = { x: -d.y / (len(d) || 1), y: d.x / (len(d) || 1) }
  const a = add(p.from, n, p.shift)
  const b = add(p.to, n, p.shift)
  const side = p.side ?? (p.shift < 0 ? -1 : 1)
  return { a, b, label: add(add(a, sub(b, a), 0.5), n, side * 11) }
}

// Lage eines Punkts im Rechteck des Körpers: u längs, v quer
const local = (p: Pt, b: Body) => {
  const d = sub(p, b.center)
  const e = dir(b.angle)
  return { u: d.x * e.x + d.y * e.y, v: -d.x * e.y + d.y * e.x }
}
// Liegt p im Körper (mit Rand margin, negativ: echt innen)?
export const inBody = (p: Pt, b: Body, margin = 0) => {
  const q = local(p, b)
  return Math.abs(q.u) <= b.w / 2 + margin && Math.abs(q.v) <= b.h / 2 + margin
}
// Weg vom Punkt bis zum Rand des Körpers, in dem er echt innen liegt (sonst 0)
export function exitDistance(from: Pt, angle: number, bodies: readonly Body[]): number {
  let best = 0
  for (const b of bodies) {
    if (!inBody(from, b, -1)) continue
    const q = local(from, b)
    const d = dir(angle - b.angle)
    const tu = d.x === 0 ? Infinity : ((Math.sign(d.x) * b.w) / 2 - q.u) / d.x
    const tv = d.y === 0 ? Infinity : ((Math.sign(d.y) * b.h) / 2 - q.v) / d.y
    best = Math.max(best, Math.min(Math.abs(tu), Math.abs(tv)))
  }
  return best
}

// Überdeckt das Rechteck eines Namens (Mitte p, halbe Größe half) einen Körper?
function boxHitsBody(p: Pt, half: Pt, b: Body): boolean {
  const corners = [-1, 1].flatMap((i) => [-1, 1].map((j) => ({ x: p.x + i * half.x, y: p.y + j * half.y })))
  if ([p, ...corners].some((c) => inBody(c, b, 1))) return true
  const hw = b.w / 2
  const hh = b.h / 2
  const bc = [onBox(b.center, b.angle, -hw, -hh), onBox(b.center, b.angle, hw, -hh), onBox(b.center, b.angle, hw, hh), onBox(b.center, b.angle, -hw, hh), b.center]
  return bc.some((c) => Math.abs(c.x - p.x) <= half.x && Math.abs(c.y - p.y) <= half.y)
}

// Namen an die Spitze der Pfeile setzen: etwas hinter die Spitze, dann einander, den Pfeilen und den Körpern ausweichen (quer
// zur Richtung, abwechselnd links und rechts, immer weiter weg), bis nichts mehr überlappt. fixed (seit Schritt 3b-2): Pfeile, deren
// Namen schon fest stehen; die anderen weichen ihnen aus
export function placeLabels(arrows: readonly Omit<ForceArrow, 'label'>[], bodies: readonly Body[] = [], fixed: readonly ForceArrow[] = []): ForceArrow[] {
  const placed: ForceArrow[] = [...fixed]
  for (const a of arrows) {
    const half = labelHalf(a.tex)
    const tip = tipOf(a)
    const ahead = add(tip, dir(a.angle), half.y + 3)
    const tries: Pt[] = [ahead]
    for (let k = 1; k <= 8; k++) {
      for (const side of [1, -1]) tries.push(add(add(tip, dir(a.angle + side * 90), half.x + 2 + 7 * (k - 1)), dir(a.angle), -6))
      tries.push(add(ahead, dir(a.angle), 7 * k))
    }
    const free = (p: Pt) =>
      placed.every((o) => Math.abs(o.label.x - p.x) >= half.x + labelHalf(o.tex).x || Math.abs(o.label.y - p.y) >= half.y + labelHalf(o.tex).y) &&
      [...placed, a].every((o) => !boxHitsArrow(p, half, o)) &&
      arrows.every((o) => !boxHitsArrow(p, half, o))
    // endet der Pfeil in einem Körper, darf sein Name dort stehen (sonst stünde er weit weg von der Spitze)
    const clear = (p: Pt) => free(p) && bodies.filter((b) => !inBody(tip, b)).every((b) => !boxHitsBody(p, half, b))
    const label = tries.find(clear) ?? tries.find(free) ?? ahead
    placed.push({ ...a, label })
  }
  return placed.slice(fixed.length)
}

// Liegt eine Strecke (Pfeil) im Rechteck um p (mit 2 Bildpunkten Rand)?
export function boxHitsArrow(p: Pt, half: Pt, a: Pick<ForceArrow, 'from' | 'angle' | 'length'>): boolean {
  const steps = 12
  for (let i = 0; i <= steps; i++) {
    const q = add(a.from, dir(a.angle), (a.length * i) / steps)
    if (Math.abs(q.x - p.x) < half.x + 2 && Math.abs(q.y - p.y) < half.y + 2) return true
  }
  return false
}

// Punkte eines Teils der Szene (für den Ausschnitt)
export function propPoints(p: SceneProp): Pt[] {
  switch (p.kind) {
    case 'floor':
      return [
        { x: p.x0, y: p.y },
        { x: p.x1, y: p.y - 10 },
      ]
    case 'ceiling':
      return [
        { x: p.x0, y: p.y },
        { x: p.x1, y: p.y + 10 },
      ]
    case 'wall':
      return [
        { x: p.x + (p.side === 'left' ? -10 : 10), y: p.y0 },
        { x: p.x, y: p.y1 },
      ]
    case 'wedge':
      return [...p.points]
    case 'box': {
      const hw = p.w / 2
      const hh = p.h / 2
      return [onBox(p.center, p.angle, -hw, -hh), onBox(p.center, p.angle, hw, -hh), onBox(p.center, p.angle, hw, hh), onBox(p.center, p.angle, -hw, hh)]
    }
    case 'ball':
    case 'wheel':
      return [add(p.center, { x: -p.r, y: -p.r }), add(p.center, { x: p.r, y: p.r })]
    case 'rope':
    case 'path':
      return [...p.points]
    case 'pulley':
      return [add(p.center, { x: -p.r, y: -p.r }), add(p.center, { x: p.r, y: p.r }), p.mount]
    case 'cabin':
      return [
        { x: p.x0, y: p.y0 },
        { x: p.x1, y: p.y1 },
      ]
    case 'rod':
      return [p.from, p.to]
    case 'motion':
      return [p.from, add(p.from, dir(p.angle), p.length), add(p.label, { x: -8, y: -8 }), add(p.label, { x: 8, y: 8 })]
    case 'sphere':
      return [add(p.center, { x: -p.r, y: -p.r }), add(p.center, { x: p.r, y: p.r })]
    case 'span': {
      const g = spanGeometry(p)
      const half = labelHalf(p.tex)
      return [p.from, p.to, g.a, g.b, add(g.label, { x: -half.x, y: -half.y }), add(g.label, { x: half.x, y: half.y })]
    }
    case 'text': {
      const half = labelHalf(p.tex)
      return [add(p.at, { x: -half.x, y: -half.y }), add(p.at, { x: half.x, y: half.y })]
    }
    case 'spring': {
      const d = sub(p.to, p.from)
      const n = { x: -d.y / (len(d) || 1), y: d.x / (len(d) || 1) }
      const at = springLabel(p)
      const half = at ? labelHalf(p.tex!) : null
      return [add(p.from, n, p.width / 2), add(p.from, n, -p.width / 2), add(p.to, n, p.width / 2), add(p.to, n, -p.width / 2), ...(at && half ? [add(at, { x: -half.x, y: -half.y }), add(at, half)] : [])]
    }
    case 'arc': {
      const at = arcLabel(p)
      const half = labelHalf(p.tex)
      return [p.center, add(p.center, dir(p.from), p.r), add(p.center, dir((p.from + p.to) / 2), p.r), add(p.center, dir(p.to), p.r), add(at, { x: -half.x, y: -half.y }), add(at, half)]
    }
    case 'person':
      return [add(p.foot, { x: -0.2 * p.h, y: 0 }), add(p.foot, { x: 0.2 * p.h, y: p.h })]
    case 'disk':
      return [add(p.center, { x: -p.r, y: -p.r }), add(p.center, { x: p.r, y: p.r })]
  }
}

// Mitte des Namens eines Winkelbogens (Schritt 3c-2): außen vor der Mitte des Bogens
export function arcLabel(p: Extract<SceneProp, { kind: 'arc' }>): Pt {
  const half = labelHalf(p.tex)
  const mid = dir((p.from + p.to) / 2)
  return add(p.center, mid, p.r + 4 + Math.abs(mid.x) * half.x + Math.abs(mid.y) * half.y)
}

// Ausschnitt um Szene, Pfeile und Namen mit Rand
export function viewOf(props: readonly SceneProp[], arrows: readonly ForceArrow[], margin = 10): ForceFigure['view'] {
  const pts: Pt[] = props.flatMap(propPoints)
  for (const a of arrows) {
    const half = labelHalf(a.tex)
    pts.push(a.from, tipOf(a), add(a.label, { x: -half.x, y: -half.y }), add(a.label, { x: half.x, y: half.y }))
  }
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const x = Math.min(...xs) - margin
  const y = Math.min(...ys) - margin
  return { x, y, w: Math.max(...xs) + margin - x, h: Math.max(...ys) + margin - y }
}

// Teil der Szene verschieben: move(p, i) = Punkt p (i = Nummer des Punkts bei Seilen und Linien, sonst 0) an seiner neuen Stelle
export function moveProp(p: SceneProp, move: (q: Pt, i: number) => Pt): SceneProp {
  const m = (q: Pt) => move(q, 0)
  switch (p.kind) {
    case 'floor':
    case 'ceiling': {
      const a = m({ x: p.x0, y: p.y })
      return { ...p, x0: a.x, x1: a.x + p.x1 - p.x0, y: a.y }
    }
    case 'wall': {
      const a = m({ x: p.x, y: p.y0 })
      return { ...p, x: a.x, y0: a.y, y1: a.y + p.y1 - p.y0 }
    }
    case 'wedge':
      return { ...p, points: p.points.map(m), corner: m(p.corner) }
    case 'box':
    case 'ball':
    case 'wheel':
    case 'sphere':
      return { ...p, center: m(p.center) }
    case 'rope':
    case 'path':
      return { ...p, points: p.points.map(move) }
    case 'pulley':
      return { ...p, center: m(p.center), mount: m(p.mount) }
    case 'cabin': {
      const a = m({ x: p.x0, y: p.y0 })
      return { ...p, x0: a.x, y0: a.y, x1: a.x + p.x1 - p.x0, y1: a.y + p.y1 - p.y0 }
    }
    case 'rod':
      return { ...p, from: m(p.from), to: m(p.to) }
    case 'motion':
      return { ...p, from: m(p.from), label: m(p.label) }
    // Maßlinie und Feder seit Schritt 3b-3 mit einer Gruppe je Ende (Punkt 0 und 1): sie wachsen beim Anhängen einer Last
    case 'span':
    case 'spring':
      return { ...p, from: m(p.from), to: move(p.to, 1) }
    case 'text':
      return { ...p, at: m(p.at) }
    case 'arc':
      return { ...p, center: m(p.center) }
    case 'person':
      return { ...p, foot: m(p.foot) }
    case 'disk':
      return { ...p, center: m(p.center) }
  }
}

// Echte Werte zum Anteil share der Dauer (0 bis 1): Zeit, Geschwindigkeit und Weg aus der Ruhe
export function playValues(play: ForcePlay, share: number): { readonly t: number; readonly v: number; readonly s: number } {
  const t = play.duration * Math.min(1, Math.max(0, share))
  return { t, v: play.a * t, s: 0.5 * play.a * t * t }
}

// Bild zum Anteil share der Dauer: jeder Körper ist um travel · share² Bildpunkte in seine Richtung gerückt (gleichmäßig
// beschleunigt aus der Ruhe), Seile wachsen oder schrumpfen; der Ausschnitt bleibt (er umfasst Anfang und Ende)
export function playFrame(fig: ForceFigure, share: number): ForceFigure {
  const play = fig.play
  if (!play) return fig
  const k = Math.min(1, Math.max(0, share))
  // Last anhängen (Schritt 3b-3): gleichmäßig, die Pfeile wachsen mit der Kraft (Name rückt mit der Spitze)
  const d = play.load ? play.travel * k : play.travel * k * k
  const shift = (q: Pt, g: number) => (g > 0 ? add(q, play.dirs[g], d) : q)
  const props = fig.props.map((p, i) => {
    const g = play.groups[i] ?? 0
    return moveProp(p, (q, j) => shift(q, typeof g === 'number' ? g : (g[j] ?? 0)))
  })
  const arrows = fig.arrows.map((a) => {
    const g = play.arrowGroups[a.id] ?? 0
    if (!play.load) return { ...a, from: shift(a.from, g), label: shift(a.label, g) }
    const from = shift(a.from, g)
    return { ...a, from, length: a.length * k, label: add(shift(a.label, g), dir(a.angle), -a.length * (1 - k)) }
  })
  return { ...fig, props, arrows }
}

// Last anhängen (Schritt 3b-3): Kraft und Auslenkung zum Anteil share (beide wachsen gleichmäßig, wie beim Hookeschen Gesetz)
export function loadValues(play: ForcePlay, share: number): { readonly F: number; readonly x: number } {
  const k = Math.min(1, Math.max(0, share))
  return { F: (play.load?.F ?? 0) * k, x: (play.load?.x ?? 0) * k }
}

// Waagrecht spiegeln (x → −x): Szene und Pfeile; Winkel θ → 180° − θ
export function mirrorProp(p: SceneProp): SceneProp {
  const m = (q: Pt): Pt => ({ x: -q.x, y: q.y })
  switch (p.kind) {
    case 'floor':
    case 'ceiling':
      return { ...p, x0: -p.x1, x1: -p.x0 }
    case 'wall':
      return { ...p, x: -p.x, side: p.side === 'left' ? 'right' : 'left' }
    case 'wedge':
      return { ...p, points: p.points.map(m), corner: m(p.corner), from: norm360(180 - p.to), to: norm360(180 - p.from) }
    case 'box':
      return { ...p, center: m(p.center), angle: norm360(-p.angle) }
    case 'ball':
    case 'wheel':
      return { ...p, center: m(p.center) }
    case 'rope':
    case 'path':
      return { ...p, points: p.points.map(m) }
    case 'pulley':
      return { ...p, center: m(p.center), mount: m(p.mount) }
    case 'cabin':
      return { ...p, x0: -p.x1, x1: -p.x0 }
    case 'rod':
      return { ...p, from: m(p.from), to: m(p.to) }
    case 'motion':
      return { ...p, from: m(p.from), angle: norm360(180 - p.angle), label: m(p.label) }
    case 'sphere':
      return { ...p, center: m(p.center) }
    case 'span':
      // gespiegelt liegt „links der Richtung“ auf der anderen Seite
      return { ...p, from: m(p.from), to: m(p.to), shift: -p.shift, ...(p.side ? { side: p.side === 1 ? -1 : 1 } : {}) }
    case 'spring':
      return { ...p, from: m(p.from), to: m(p.to), side: p.side === -1 ? 1 : -1 }
    case 'text':
      return { ...p, at: m(p.at) }
    case 'arc':
      return { ...p, center: m(p.center), from: norm360(180 - p.to), to: norm360(180 - p.from) }
    case 'person':
      return { ...p, foot: m(p.foot) }
    case 'disk':
      return { ...p, center: m(p.center) }
  }
}

// Pfeil der Bewegung (v) neben den Körper setzen, wo er keinen Kraftpfeil, keinen Namen und keinen Körper berührt: von der
// Stelle der Szene aus quer und längs verschoben, die erste freie Stelle (sonst bleibt er, wo er ist)
export const MOTION_GAP = 10

export function motionClear(m: Extract<SceneProp, { kind: 'motion' }>, arrows: readonly ForceArrow[], bodies: readonly Body[]): boolean {
  const seg = { from: m.from, angle: m.angle, length: m.length }
  const half = { x: 6, y: 8 }
  const tip = add(m.from, dir(m.angle), m.length)
  const inside = [m.from, add(m.from, dir(m.angle), m.length / 2), tip, m.label].some((q) => bodies.some((b) => inBody(q, b, 4)))
  return (
    !inside &&
    arrows.every((a) => {
      const h = labelHalf(a.tex)
      return (
        arrowGap(seg, a) >= MOTION_GAP &&
        !boxHitsArrow(m.label, half, a) &&
        !boxHitsArrow(a.label, h, seg) &&
        (Math.abs(a.label.x - m.label.x) >= h.x + half.x + 2 || Math.abs(a.label.y - m.label.y) >= h.y + half.y + 2)
      )
    })
  )
}

export function placeMotion(props: readonly SceneProp[], arrows: readonly ForceArrow[]): SceneProp[] {
  const bodies = bodiesOf(props)
  return props.map((p) => {
    if (p.kind !== 'motion') return p
    for (const k of [0, 14, -14, 28, -28, 42, -42, 56, -56, 70, -70])
      for (const t of [0, 24, -24, 48, -48]) {
        const shift = add(add({ x: 0, y: 0 }, dir(p.angle + 90), k), dir(p.angle), t)
        const m = { ...p, from: add(p.from, shift), label: add(p.label, shift) }
        if (motionClear(m, arrows, bodies)) return m
      }
    return p
  })
}
