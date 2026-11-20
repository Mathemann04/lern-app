import { roundTo, valueOf } from './digits.ts'
import { toRat } from './displacement.ts'
import { formatLatex } from '../quantity/numberDe.ts'
import { type Rational, parseDecimal, rat, ratMul, toDecimalString } from '../rational.ts'

// Bewegungen geradeaus (M10 Schritt 2a, docs/PHYSIK.md „Bewegungen geradeaus“): eine Bewegung als Folge von Stücken mit
// konstanter Beschleunigung (gleichförmig: a = 0), dazu die Daten des Bilds „Bewegung abspielen“ (ui/phys/MotionFigure.tsx:
// Körper auf der Strecke, x-t- und v-t-Diagramm wachsen mit, Pfeil für v). Zahlen in den Einheiten des Bilds (xUnit, tUnit).

const T = String.raw

export type MotionPiece = {
  // Beginn und Ende des Stücks
  readonly t0: number
  readonly t1: number
  // Ort und Geschwindigkeit am Beginn, Beschleunigung (gleichförmig 0); bei j die Beschleunigung am Beginn
  readonly x0: number
  readonly v0: number
  readonly a: number
  // seit Schritt 2b-3 (Bewegungsfunktionen): Ruck, die Beschleunigung ändert sich gleichmäßig (Ort als Polynom dritten Grades)
  readonly j?: number
}

export const pieceX = (p: MotionPiece, t: number) => p.x0 + p.v0 * (t - p.t0) + 0.5 * p.a * (t - p.t0) ** 2 + ((p.j ?? 0) / 6) * (t - p.t0) ** 3
export const pieceV = (p: MotionPiece, t: number) => p.v0 + p.a * (t - p.t0) + 0.5 * (p.j ?? 0) * (t - p.t0) ** 2
export const pieceA = (p: MotionPiece, t: number) => p.a + (p.j ?? 0) * (t - p.t0)

// Stücke hintereinander: Das Ende eines Stücks ist der Anfang des nächsten (Ort und Zeit; die Geschwindigkeit darf springen)
export function chainPieces(start: { readonly t: number; readonly x: number }, parts: readonly { readonly duration: number; readonly v: number; readonly a?: number }[]): MotionPiece[] {
  const out: MotionPiece[] = []
  let t = start.t
  let x = start.x
  for (const part of parts) {
    const piece = { t0: t, t1: t + part.duration, x0: x, v0: part.v, a: part.a ?? 0 }
    out.push(piece)
    t = piece.t1
    x = pieceX(piece, piece.t1)
  }
  return out
}

// Stück zur Zeit t (am Rand das erste bzw. letzte); bei einem Sprung von v gilt am Übergang das spätere Stück
function pieceAt(pieces: readonly MotionPiece[], t: number): MotionPiece {
  for (const p of pieces) if (t < p.t1) return p
  return pieces[pieces.length - 1]
}
export const positionAt = (pieces: readonly MotionPiece[], t: number) => pieceX(pieceAt(pieces, t), Math.min(Math.max(t, pieces[0].t0), pieces.at(-1)!.t1))
export const velocityAt = (pieces: readonly MotionPiece[], t: number) => pieceV(pieceAt(pieces, t), Math.min(Math.max(t, pieces[0].t0), pieces.at(-1)!.t1))
export const startOf = (pieces: readonly MotionPiece[]) => pieces[0].t0
export const endOf = (pieces: readonly MotionPiece[]) => pieces.at(-1)!.t1

// Weg (jedes Stück voll, auch zurück) und Verschiebung einer Bewegung; Weg nur für gleichförmige Stücke und Stücke ohne Umkehr
export const displacementOf = (pieces: readonly MotionPiece[]) => positionAt(pieces, endOf(pieces)) - pieces[0].x0
export const pathOf = (pieces: readonly MotionPiece[]) => pieces.reduce((sum, p) => sum + Math.abs(pieceX(p, p.t1) - p.x0), 0)

// ---------------------------------------------------------------- Bild „Bewegung abspielen“

// Gestalt des Körpers: Fahrzeug (Kasten mit Rädern), Mensch oder Tier (Punkt mit Kopf), kleiner Gegenstand (Kasten)
export type MotionBody = 'vehicle' | 'person' | 'object' | 'ball'

export type MotionFigure = {
  readonly body: MotionBody
  // wer sich bewegt, für die Vorlesehilfe („der Lkw“)
  readonly name: string
  readonly pieces: readonly MotionPiece[]
  // Zeichen und Einheiten an den Achsen und in der Anzeige (Kurzschreibweise wie „km“, „min“, „km/h“)
  readonly xUnit: string
  readonly tUnit: string
  readonly vUnit: string
  // v in xUnit/tUnit mal vFactor ist v in vUnit (km/min nach km/h: 60)
  readonly vFactor: number
  // Uhrzeit bei t = 0 in Minuten nach Mitternacht (Aufgaben mit Uhrzeiten); die Anzeige zeigt sie dann statt t
  readonly clock?: number
  // Marken an der Strecke: Ort und Text als LaTeX (z. B. Start, Ziel, „\text{km } 100“)
  readonly marks: readonly { readonly at: number; readonly label: string }[]
  // Beschreibung für Vorlesehilfen und Satz unter dem Bild
  readonly words: string
  readonly caption: string
  // gestrichelte Gerade vom Start zum Ende im x-t-Diagramm (Steigung = mittlere Geschwindigkeit)
  readonly secant?: true
  // seit Schritt 2a-2 (Beschleunigen und Bremsen): Pfeil für a am Körper und a in der Anzeige; a in xUnit/tUnit² mal aFactor
  // ist a in aUnit (Kurzschreibweise wie „m/s^2“)
  readonly aUnit?: string
  readonly aFactor?: number
  // seit Schritt 2a-3 (Fall und senkrechter Wurf): Strecke senkrecht, Achse nach oben mit dem Namen xName („z“), Boden bei
  // ground (dicke Linie), Abwurfstelle auf einem Turm bei platform
  readonly vertical?: true
  readonly xName?: string
  readonly ground?: number
  readonly platform?: number
  // seit Schritt 2b-1 (Einholen und Treffen): ein zweiter Körper auf derselben Achse (eigene Spur im Bild, Farbe --vec-c) mit
  // eigenen Stücken über dieselbe Zeit; Namen als Index (idx des ersten, second.idx), Treffpunkt meet (Schnittpunkt der Kurven
  // im x-t-Diagramm, erscheint, sobald die Zeit dort ist). Mit aUnit bekommt jeder Körper mit a ≠ 0 seinen Pfeil für a.
  readonly idx?: string
  readonly second?: SecondBody
  readonly meet?: { readonly t: number; readonly x: number; readonly label?: string }
  // seit Schritt 2b-2 (Bewegung in Abschnitten): Grenzen der Abschnitte (Zeiten in tUnit, ohne Anfang und Ende) als gestrichelte
  // Linien mit den Nummern der Abschnitte in allen Diagrammen; aPanel: dazu das a-t-Diagramm unter dem v-t-Diagramm (braucht aUnit)
  readonly sections?: readonly number[]
  readonly aPanel?: true
  // seit Schritt 2b-3 (Bewegungsfunktionen): Messpunkte als Punkte im x-t- bzw. v-t-Diagramm (immer sichtbar, Farbe --vec-b);
  // Tangente an die x-t-Kurve zur Zeit tangent (Steigung = momentane Geschwindigkeit, erscheint, sobald die Zeit dort ist);
  // Sekante zwischen zwei Zeiten (secantSpan statt vom Start zum Ende); meet mit eigenem Namen (label, sonst „Treffpunkt“)
  readonly points?: readonly { readonly panel: 'x' | 'v'; readonly t: number; readonly value: number }[]
  readonly tangent?: number
  readonly secantSpan?: { readonly from: number; readonly to: number }
}

// Skizze eines Diagramms als Antwort (seit Schritt 2b-2, „Welches v-t-Diagramm passt?“): Kurve der Größe shape (Ort,
// Geschwindigkeit oder Beschleunigung) aus den Stücken, an der senkrechten Achse der Name axis, ohne Zahlen; Grenzen der
// Abschnitte gestrichelt. Eine falsche Skizze zeigt z. B. die Form des x-t-Diagramms an einer v-Achse.
export type MotionSketch = {
  readonly axis: 'x' | 'z' | 'v' | 'a'
  readonly shape: 'x' | 'v' | 'a'
  readonly pieces: readonly MotionPiece[]
  readonly sections: readonly number[]
}

// Wert der Größe shape zur Zeit t im Stück p
export const sketchValue = (p: MotionPiece, shape: MotionSketch['shape'], t: number) => (shape === 'x' ? pieceX(p, t) : shape === 'v' ? pieceV(p, t) : pieceA(p, t))

// Nummer des Abschnitts zur Zeit t (ab 1) bei den Grenzen sections
export const sectionAt = (sections: readonly number[], t: number) => 1 + sections.filter((b) => t >= b - 1e-9).length

export type SecondBody = {
  readonly body: MotionBody
  readonly name: string
  readonly idx: string
  readonly pieces: readonly MotionPiece[]
}

// Beschleunigung zur Zeit t (im Stück zu dieser Zeit, am Ende im letzten)
export const accelerationAt = (pieces: readonly MotionPiece[], t: number) => {
  for (const p of pieces) if (t < p.t1) return pieceA(p, Math.max(t, p.t0))
  const last = pieces[pieces.length - 1]
  return pieceA(last, last.t1)
}

// ---------------------------------------------------------------- Zahlen

// Kommazahl als Bruch mit 15 gültigen Ziffern in jeder Größenordnung (seit Schritt 3a-3: Kräfte zwischen Himmelskörpern bis
// 10²³ N und zwischen Kugeln im Labor um 10⁻⁸ N; x.toFixed versagt ab 10²¹ und schneidet sehr kleine Werte ab)
export function preciseRat(x: number): Rational {
  const [mantissa, exponent] = x.toExponential(14).split('e')
  const k = Number(exponent)
  return ratMul(parseDecimal(mantissa)!, k >= 0 ? rat(10n ** BigInt(k)) : rat(1n, 10n ** BigInt(-k)))
}

// drei gültige Ziffern, Nullen am Ende nach dem Komma bleiben („4{,}00“, „12{,}5“, „840“), Vorzeichen davor; Zehnerpotenz
// erst ab 10⁶ und unter 10⁻³ (dann ohne Nullen am Ende, wie in Chemie)
export function valueLatex(x: number): string {
  if (Math.abs(x) < 1e-12) return '0'
  const abs = Math.abs(x)
  const sign = x < 0 ? '-' : ''
  if (abs >= 1e6 || abs < 1e-3) return sign + formatLatex(preciseRat(abs), { scientific: true })
  const m = roundTo(toRat(abs), 3)
  const body = m.exp === 0 ? m.mantissa.replace(',', '{,}') : toDecimalString(valueOf(m))!.replace(',', '{,}')
  return sign + body
}

// angezeigter Wert (drei gültige Ziffern) als Zahl, für Vergleiche wie in der Anzeige
export const shownValue = (x: number) => (Math.abs(x) < 1e-12 ? 0 : Number(valueLatex(x).replace('{,}', '.').replace(/ \\cdot 10\^\{(-?\d+)\}/, 'e$1')))

// gegebene Zahl so, wie sie in der Aufgabe steht: höchstens decimals Nachkommastellen, Nullen am Ende weg („2{,}5“, „84“)
export function givenNumber(x: number, decimals = 2): string {
  const fixed = x.toFixed(decimals)
  const text = fixed.includes('.') ? fixed.replace(/0+$/, '').replace(/\.$/, '') : fixed
  return (text === '-0' ? '0' : text).replace('.', '{,}')
}

// Einheit als LaTeX in einer Formel: „\mathrm{km/h}“
export const unitTex = (u: string) => T`\mathrm{${u}}`
// Wert mit Einheit (drei gültige Ziffern) bzw. gegeben
export const qtyLatex = (x: number, u: string) => T`${valueLatex(x)}\,${unitTex(u)}`
export const givenLatex = (x: number, u: string, decimals = 2) => T`${givenNumber(x, decimals)}\,${unitTex(u)}`

// Uhrzeit aus Minuten nach Mitternacht: „10:12 Uhr“ (Text)
export function clockText(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} Uhr`
}
