import { type Rational, rat, ratDiv, ratMul, ratSub } from '../rational.ts'

// Rechenkern „Gestaltung von Schweißverbindungen“ (M15 Schritt 6, Vorlesung FGK-V 242–272): Tragfläche und Schweißgut einer Kehlnaht und der
// Verzug beim Schweißen in vier Zuständen. Längen in mm.

// ---------------------------------------------------------------- Naht

// Nahtdicke a = Höhe des Dreiecks im Querschnitt einer Kehlnaht (Schenkel gleich lang, rechter Winkel): Grundseite 2a, Fläche a²
export type Weld = { readonly a: number; readonly l: number }
const r = (x: number | Rational) => (typeof x === 'number' ? rat(Math.round(x * 100), 100) : x)
export const weldArea = (a: number | Rational, l: number | Rational) => ratMul(r(a), r(l))
export const weldVolume = (a: number | Rational, l: number | Rational) => ratMul(ratMul(r(a), r(a)), r(l))
// so lang muss eine Naht mit Dicke a sein, damit sie dieselbe Tragfläche hat
export const lengthForArea = (area: Rational, a: number | Rational) => ratDiv(area, r(a))
// gespartes Schweißgut in Prozent des alten
export const savedPercent = (before: Rational, after: Rational) => ratMul(ratDiv(ratSub(before, after), before), rat(100))
// Schenkellänge außen am Blech
export const legOf = (a: number) => a * Math.SQRT2

// ---------------------------------------------------------------- Verzug

// Träger, die mit einer langen Naht geschweißt werden (von der Seite gezeichnet)
export type BeamId = 'flach' | 'rohr' | 'kasten' | 'traeger' | 'schiene'
export type Beam = { readonly id: BeamId; readonly name: string; readonly on: string; readonly the: string; readonly seen: string }
export const BEAMS: readonly Beam[] = [
  { id: 'flach', name: 'ein langer Flachstahl', on: 'dem Flachstahl', the: 'der Flachstahl', seen: 'Flachstahl' },
  { id: 'rohr', name: 'ein langes Rohr', on: 'dem Rohr', the: 'das Rohr', seen: 'Rohr' },
  { id: 'kasten', name: 'ein langes Vierkantrohr', on: 'dem Vierkantrohr', the: 'das Vierkantrohr', seen: 'Vierkantrohr' },
  { id: 'traeger', name: 'ein langer Doppel-T-Träger', on: 'dem Träger', the: 'der Träger', seen: 'Doppel-T-Träger' },
  { id: 'schiene', name: 'eine lange Führungsschiene', on: 'der Schiene', the: 'die Schiene', seen: 'Führungsschiene' },
]
export const beamById = (id: string) => BEAMS.find((b) => b.id === id)

export type WeldSide = 'oben' | 'unten'
export type Seam = 'ohne' | WeldSide | 'beide'
// Gestalt von der Seite: Enden nach oben (oben hohl), Enden nach unten (oben gewölbt), gerade, wellig
export type Bow = 'gerade' | 'auf' | 'ab' | 'welle'
export const SEAMS: readonly Seam[] = ['ohne', 'oben', 'unten', 'beide']
export const BOWS: readonly Bow[] = ['gerade', 'auf', 'ab', 'welle']

// heiß ist die Nahtseite länger und wölbt sich nach außen, kalt ist sie zu kurz und hohl
export const hotBow = (seam: Seam): Bow => (seam === 'oben' ? 'ab' : seam === 'unten' ? 'auf' : 'gerade')
export const coldBow = (seam: Seam): Bow => (seam === 'oben' ? 'auf' : seam === 'unten' ? 'ab' : 'gerade')

export type StageId = 'vorher' | 'heiss' | 'dazwischen' | 'kalt'
export type Stage = { readonly id: StageId; readonly text: string; readonly why: string; readonly at: (side: WeldSide) => { readonly seam: Seam; readonly bow: Bow } }
export const STAGES: readonly Stage[] = [
  { id: 'vorher', text: 'Vor dem Schweißen', why: 'Noch gibt es keine Naht, das Teil ist gerade.', at: () => ({ seam: 'ohne', bow: 'gerade' }) },
  { id: 'heiss', text: 'Gleich nach dem Schweißen', why: 'Die heiße Nahtseite hat sich ausgedehnt. Sie ist länger als die kalte Seite und wölbt sich nach außen.', at: (side) => ({ seam: side, bow: hotBow(side) }) },
  { id: 'dazwischen', text: 'Beim Abkühlen', why: 'Die Nahtseite zieht sich zusammen. Für einen Augenblick sind beide Seiten gleich lang.', at: (side) => ({ seam: side, bow: 'gerade' }) },
  { id: 'kalt', text: 'Kalt', why: 'Die Naht zieht sich weiter zusammen. Jetzt ist die Nahtseite zu kurz und hohl.', at: (side) => ({ seam: side, bow: coldBow(side) }) },
]
export const stageById = (id: StageId) => STAGES.find((s) => s.id === id)!

// Ablauf zum Anschauen: Krümmung zum Zeitpunkt t (0 vor dem Schweißen, 1 kalt); 1 heißt: so stark wie heiß am größten, Nahtseite nach außen
export const HOT_AT = 0.4
export const PASS_AT = 0.68
const REST = 0.85
export function bowAt(t: number): number {
  const ease = (x: number) => x * x * (3 - 2 * x)
  if (t <= 0) return 0
  if (t < HOT_AT) return ease(t / HOT_AT)
  if (t < PASS_AT) return 1 - ease((t - HOT_AT) / (PASS_AT - HOT_AT))
  return -REST * ease(Math.min(1, (t - PASS_AT) / (1 - PASS_AT)))
}
export const stageAt = (t: number): StageId => (t <= 0.02 ? 'vorher' : t < (HOT_AT + PASS_AT) / 2 ? 'heiss' : t < PASS_AT + 0.05 ? 'dazwischen' : 'kalt')

// Was der Verzug davon hält (Vorlesung; symmetrisch ist eine eigene Festlegung): weniger, mehr oder ändert nichts
export type Effect = 'weniger' | 'mehr' | 'nichts'
export type Measure = { readonly id: string; readonly text: string; readonly effect: Effect; readonly why: string }
export const MEASURES: readonly Measure[] = [
  { id: 'duenn', text: 'Die Naht dünner ausführen', effect: 'weniger', why: 'Eine dünne Naht bringt wenig Wärme und wenig Schweißgut ein, das sich zusammenzieht' },
  { id: 'kuerzer', text: 'Die Naht nur so lang machen, wie sie gebraucht wird', effect: 'weniger', why: 'Wo keine Naht ist, zieht sich auch nichts zusammen' },
  { id: 'symmetrisch', text: 'Die Nähte gleichmäßig auf beide Seiten verteilen', effect: 'weniger', why: 'Beide Seiten ziehen gleich stark und heben sich weitgehend auf' },
  { id: 'schritte', text: 'In kurzen Stücken schweißen, jedes zum kalten Anfang des vorigen hin', effect: 'weniger', why: 'So wird nie die ganze Länge auf einmal heiß' },
  { id: 'biegen', text: 'Eine Kante biegen, statt sie zu schweißen', effect: 'weniger', why: 'Jede gesparte Naht spart auch ihren Verzug' },
  { id: 'dick', text: 'Die Naht doppelt so dick ausführen', effect: 'mehr', why: 'Viel Schweißgut zieht sich auch kräftig zusammen' },
  { id: 'eineseite', text: 'Alle Nähte auf dieselbe Seite legen', effect: 'mehr', why: 'Dann ziehen alle Nähte in dieselbe Richtung' },
  { id: 'durchzug', text: 'Die lange Naht in einem Zug durchschweißen', effect: 'mehr', why: 'Dann ist eine lange Strecke zugleich heiß und zieht sich zusammen' },
  { id: 'doppelt', text: 'Eine zweite Naht direkt neben die erste setzen', effect: 'mehr', why: 'Zwei Nähte auf derselben Seite ziehen stärker als eine' },
  { id: 'toleranz', text: 'In die Zeichnung engere Toleranzen eintragen', effect: 'nichts', why: 'Eine Zahl in der Zeichnung ändert nichts daran, wie sich das Teil verformt' },
  { id: 'lack', text: 'Die Naht nach dem Abkühlen lackieren', effect: 'nichts', why: 'Kalt hat sich das Teil schon verzogen' },
  { id: 'messen', text: 'Die Einzelteile vor dem Schweißen genauer messen', effect: 'nichts', why: 'Der Verzug entsteht erst durch die Wärme' },
]
export const EFFECTS: Readonly<Record<Effect, string>> = { weniger: 'Weniger Verzug', mehr: 'Mehr Verzug', nichts: 'Ändert am Verzug nichts' }
