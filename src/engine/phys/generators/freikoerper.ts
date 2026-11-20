import type { Choice, GuidedStep } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { physErrorRule } from '../errorRules.ts'
import { type ArrowTone, type ForceArrow, type ForceFigure, type Pt, type SceneProp, G, add, angleGap, arrowGap, bodiesOf, dir, exitDistance, mirrorProp, norm360, onBox, placeLabels, placeMotion, viewOf } from '../forces.ts'
import type { PhysCalc, PhysGenerator } from './shared.ts'

// Tätigkeit „Kräfte“ (M10 Schritt 3a-1), Baustein „Freikörperbild“ (Id „freikoerper“): Rechenart „freikoerper“. Eine Szene aus
// dem Baukasten (Buch auf dem Tisch, Lampe am Kabel, Klotz auf der schiefen Ebene, Kiste auf dem anfahrenden Lkw …); man tippt
// alle Kräfte auf den freigeschnittenen Körper an. Unter den Pfeilen stehen die richtigen und typische falsche (Gegenkraft auf
// die Unterlage, Hangabtrieb zusätzlich zur Gewichtskraft, Kraft in Bewegungsrichtung, Trägheitskraft …). Ab Vertiefung folgt
// „Resultierende Kraft“ (1. und 2. Axiom), auf Klausurniveau bei Aufzug und Rolle ein Vergleich zweier Kräfte. Die Beträge der
// richtigen Kräfte rechnet die Szene aus Masse, Winkel und Reibungszahl; der Test prüft ∑F = m·a.
//
// Dazu Rechenart „gegenkraft“ (Baustein „axiome“): Welche Kraft ist nach dem 3. Axiom die Gegenkraft? Ab Vertiefung auch Betrag
// und Richtung.

const T = String.raw
export const FK_PART = 'freikoerper'
export const AXIOME_PART = 'axiome'
export const KRAEFTE_CARDS = {
  fk: 'phys-freikoerperbild',
  arten: 'phys-kraftarten',
  newton: 'phys-newton-resultierende',
  paar: 'phys-actio-reactio',
} as const

// ---------------------------------------------------------------- Wörter

export type Noun = { readonly nom: string; readonly acc: string; readonly dat: string; readonly ind: string; readonly rel: string }
const der = (w: string): Noun => ({ nom: `der ${w}`, acc: `den ${w}`, dat: `dem ${w}`, ind: `ein ${w}`, rel: 'der' })
const die = (w: string): Noun => ({ nom: `die ${w}`, acc: `die ${w}`, dat: `der ${w}`, ind: `eine ${w}`, rel: 'die' })
const das = (w: string): Noun => ({ nom: `das ${w}`, acc: `das ${w}`, dat: `dem ${w}`, ind: `ein ${w}`, rel: 'das' })
// mit Eigenschaftswort (untere, obere): Formen ausgeschrieben
const noun = (nom: string, acc: string, dat: string, ind: string, rel: string): Noun => ({ nom, acc, dat, ind, rel })
const von = (n: Noun) => (n.dat.startsWith('dem ') ? `vom ${n.dat.slice(4)}` : `von ${n.dat}`)
const an = (n: Noun) => (n.dat.startsWith('dem ') ? `am ${n.dat.slice(4)}` : `an ${n.dat}`)
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const ERDE = die('Erde')

// Seiten: Beim Spiegeln tauschen links und rechts (auch in Texten)
const SIDES: readonly [string, string][] = [
  ['links', 'rechts'],
  ['linke', 'rechte'],
  ['linken', 'rechten'],
]
function sided(text: string, mirrored: boolean): string {
  return text.replace(/⟨([a-z]+)⟩/g, (_, w: string) => {
    if (!mirrored) return w
    for (const [a, b] of SIDES) {
      if (w === a) return b
      if (w === b) return a
    }
    return w
  })
}

// ---------------------------------------------------------------- Kräfte einer Szene

export type Cand = {
  readonly id: string
  readonly tex: string
  // Art der Kraft, z. B. „Gewichtskraft“ (Text ohne Formel)
  readonly word: string
  // von wem auf wen und wohin, z. B. „von der Erde auf das Buch, senkrecht nach unten“
  readonly caption: string
  readonly from: Pt
  readonly angle: number
  // Betrag in N (Länge des Pfeils; bei richtigen Kräften für die Gegenprobe ∑F = m·a)
  readonly size: number
  readonly tone: ArrowTone
  readonly correct: boolean
  // falsch: Fehler beim Wählen; richtig: Fehler beim Vergessen
  readonly rule: string
  // falsch: warum sie nicht dazugehört; richtig: warum sie dazugehört
  readonly why: Explanation
  // richtige Kräfte: die Gegenkraft nach dem 3. Axiom in Worten (Rechenart „gegenkraft“)
  readonly partner?: string
  // richtige Kräfte: wer sie ausübt
  readonly by?: Noun
}

// Antwort zur resultierenden Kraft oder zum Vergleich: erste richtig. angle: Richtung, die die Antwort behauptet (null = $0$; ohne
// Angabe keine Richtung, etwa „so groß wie F_S“), für die Gegenprobe im Test; why: eigene Begründung statt des Fehlertexts
type Option = { readonly text: string; readonly rule?: string; readonly angle?: number | null; readonly why?: Explanation }

export type Scene = {
  readonly key: string
  readonly variant: string
  readonly item: string
  readonly body: Noun
  readonly text: string
  readonly props: readonly SceneProp[]
  readonly cands: readonly Cand[]
  readonly mass: number
  // Beschleunigung in m/s² (x nach rechts, y nach oben)
  readonly accel: Pt
  readonly moving: boolean
  // Resultierende Kraft: erste Antwort richtig (ab Vertiefung)
  readonly res: { readonly options: readonly Option[]; readonly explanation: Explanation }
  // Vergleich zweier Beträge (Klausurniveau, Aufzug und Rolle)
  // values: die beiden verglichenen Beträge in N (links, rechts), für die Gegenprobe
  readonly compare?: { readonly question: string; readonly options: readonly Option[]; readonly explanation: Explanation; readonly values: readonly [number, number] }
  // längster Pfeil in Bildpunkten (sonst 64)
  readonly longest?: number
  readonly mirrored: boolean
}

const weight = (body: Noun, at: Pt, m: number, tex = T`F_\mathrm{G}`): Cand => ({
  id: 'g',
  tex,
  word: 'Gewichtskraft',
  caption: `${von(ERDE)} auf ${body.acc}, senkrecht nach unten`,
  from: at,
  angle: 270,
  size: m * G,
  tone: 'a',
  correct: true,
  rule: 'phys-fk-gewicht-vergessen',
  why: {
    detailed: T`Auf jeden Körper mit Masse wirkt die Gewichtskraft $F_\mathrm{G} = m\,g$, senkrecht nach unten, auch ohne Berührung: Die Erde zieht ${body.acc} an.`,
    short: 'Die Erde zieht jeden Körper an, auch ohne Berührung.',
  },
  partner: `die Kraft, mit der ${body.nom} die Erde anzieht`,
  by: ERDE,
})

const normal = (body: Noun, surface: Noun, at: Pt, angle: number, size: number, way: string, id = 'n', tex = T`F_\mathrm{N}`): Cand => ({
  id,
  tex,
  word: 'Normalkraft',
  caption: `${von(surface)} auf ${body.acc}, ${way}`,
  from: at,
  angle,
  size,
  tone: 'c',
  correct: true,
  rule: 'phys-fk-normal-vergessen',
  why: {
    detailed: T`${cap(surface.nom)} berührt ${body.acc} und drückt senkrecht zur Berührfläche von sich weg: die Normalkraft $${tex}$. Jede Berührstelle kann eine Kraft liefern.`,
    short: `${cap(surface.nom)} berührt ${body.acc} und drückt senkrecht zur Fläche.`,
  },
  partner: `die Kraft, mit der ${body.nom} auf ${surface.acc} drückt`,
  by: surface,
})

// Gegenkraft der Normalkraft: wirkt auf die Unterlage
const counter = (body: Noun, surface: Noun, at: Pt, angle: number, size: number, way: string, tex = T`F'_\mathrm{N}`): Cand => ({
  id: 'n2',
  tex,
  word: 'Druckkraft',
  caption: `${von(body)} auf ${surface.acc}, ${way}`,
  from: at,
  angle,
  size,
  tone: 'c',
  correct: false,
  rule: 'phys-fk-gegenkraft',
  why: {
    detailed: T`$${tex}$ ist die Kraft ${von(body)} auf ${surface.acc}: Sie wirkt auf ${surface.acc}, nicht auf ${body.acc}. Ins Freikörperbild gehören nur Kräfte auf den freigeschnittenen Körper. Kraft und Gegenkraft nach dem 3. Axiom wirken immer auf verschiedene Körper.`,
    short: `Sie wirkt auf ${surface.acc}, nicht auf ${body.acc}.`,
  },
})

const friction = (kind: 'haft' | 'gleit', body: Noun, surface: Noun, at: Pt, angle: number, size: number, way: string, why: string): Cand => ({
  id: kind === 'haft' ? 'rh' : 'rg',
  tex: kind === 'haft' ? T`F_\mathrm{RH}` : T`F_\mathrm{RG}`,
  word: kind === 'haft' ? 'Haftreibungskraft' : 'Gleitreibungskraft',
  caption: `${von(surface)} auf ${body.acc}, ${way}`,
  from: at,
  angle,
  size,
  tone: 'b',
  correct: true,
  rule: 'phys-fk-reibung-vergessen',
  why: { detailed: why, short: why.split('. ')[0] + '.' },
  partner: `die Reibungskraft ${von(body)} auf ${surface.acc}`,
  by: surface,
})

// Reibung in die falsche Richtung (gleiche Stelle, andersherum)
const frictionWrong = (f: Cand, body: Noun, surface: Noun, way: string, why: string): Cand => ({
  ...f,
  id: `${f.id}x`,
  angle: norm360(f.angle + 180),
  caption: `${von(surface)} auf ${body.acc}, ${way}`,
  correct: false,
  rule: 'phys-fk-reibung-richtung',
  why: { detailed: why, short: why.split('. ')[0] + '.' },
  partner: undefined,
  by: undefined,
})

// Reibung, wo keine wirkt (nichts schiebt längs der Fläche bzw. glatte Fläche)
const noFriction = (kind: 'haft' | 'gleit' | 'roll', body: Noun, surface: Noun, at: Pt, angle: number, size: number, way: string, smooth: boolean): Cand => ({
  id: kind === 'haft' ? 'rh' : 'rg',
  tex: kind === 'haft' ? T`F_\mathrm{RH}` : kind === 'roll' ? T`F_\mathrm{RR}` : T`F_\mathrm{RG}`,
  word: kind === 'haft' ? 'Haftreibungskraft' : kind === 'roll' ? 'Rollreibungskraft' : 'Gleitreibungskraft',
  caption: `${von(surface)} auf ${body.acc}, ${way}`,
  from: at,
  angle,
  size,
  tone: 'b',
  correct: false,
  rule: 'phys-fk-reibung-ohne-grund',
  why: smooth
    ? { detailed: `Laut Aufgabe ist die Reibung vernachlässigbar. Dann wirkt keine Reibungskraft, und nichts bremst ${body.acc}.`, short: 'Vernachlässigbare Reibung: keine Reibungskraft.' }
    : {
        detailed: T`Nichts zieht oder schiebt ${body.acc} längs der Fläche. Die Haftreibung ist nur so groß wie nötig, um ein Rutschen zu verhindern; ohne Kraft längs der Fläche ist sie $0$.`,
        short: 'Ohne Kraft längs der Fläche gibt es keine Haftreibung.',
      },
})

const rope = (body: Noun, ropeNoun: Noun, at: Pt, angle: number, size: number, way: string, id = 's', tex = T`F_\mathrm{S}`): Cand => ({
  id,
  tex,
  word: 'Seilkraft',
  caption: `${von(ropeNoun)} auf ${body.acc}, ${way}`,
  from: at,
  angle,
  size,
  tone: 'r',
  correct: true,
  rule: 'phys-fk-zug-vergessen',
  why: {
    detailed: T`${cap(ropeNoun.nom)} ist an ${body.dat} befestigt und zieht längs des Seils: die Seilkraft $${tex}$. Ein Seil kann nur ziehen, nie schieben.`,
    short: `${cap(ropeNoun.nom)} zieht längs des Seils.`,
  },
  partner: `die Kraft, mit der ${body.nom} ${an(ropeNoun)} zieht`,
  by: ropeNoun,
})

// Kraft in Bewegungsrichtung (Schwung): kein Körper übt sie aus
const moveForce = (body: Noun, at: Pt, angle: number, size: number, word = 'Kraft in Bewegungsrichtung', tex = T`F_\mathrm{B}`, way = 'in Bewegungsrichtung'): Cand => ({
  id: 'b',
  tex,
  word,
  caption: way,
  from: at,
  angle,
  size,
  tone: 'r',
  correct: false,
  rule: 'phys-fk-bewegungskraft',
  why: {
    detailed: `Eine Bewegung braucht keine Kraft, nur eine Änderung der Bewegung (1. Axiom, Trägheitsprinzip). ${cap(body.nom)} bewegt sich weiter, weil ${body.nom.startsWith('die ') ? 'sie' : body.nom.startsWith('das ') ? 'es' : 'er'} träge ist; kein Körper übt eine Kraft in Bewegungsrichtung aus.`,
    short: 'Bewegung braucht keine Kraft, nur eine Änderung der Bewegung.',
  },
})

const inertia = (body: Noun, at: Pt, angle: number, size: number, way: string): Cand => ({
  id: 't',
  tex: T`F_\mathrm{T}`,
  word: 'Trägheitskraft',
  caption: way,
  from: at,
  angle,
  size,
  tone: 'r',
  correct: false,
  rule: 'phys-fk-traegheitskraft',
  why: {
    detailed: T`Eine Trägheitskraft gibt es nur, wenn man im beschleunigten System mitfährt (d’Alembert). Im Freikörperbild von außen (ruhendes Bezugssystem) wirkt sie nicht: Dort sorgen die echten Kräfte für die Beschleunigung von ${body.dat}, $\sum \vec F = m\,\vec a$.`,
    short: 'Trägheitskräfte gibt es nur im mitbeschleunigten System.',
  },
})

const noContact = (id: string, word: string, tex: string, actor: Noun, body: Noun, at: Pt, angle: number, size: number, way: string): Cand => ({
  id,
  tex,
  word,
  caption: `${von(actor)} auf ${body.acc}, ${way}`,
  from: at,
  angle,
  size,
  tone: 'r',
  correct: false,
  rule: 'phys-fk-ohne-beruehrung',
  why: {
    detailed: `${cap(actor.nom)} berührt ${body.acc} nicht. Ohne Berührung wirkt auf ${body.acc} nur die Gewichtskraft; jede andere Kraft braucht eine Berührstelle (Unterlage, Seil, Stange, Wand).`,
    short: `${cap(actor.nom)} berührt ${body.acc} nicht.`,
  },
})

const otherBody = (id: string, word: string, tex: string, actor: Noun, target: Noun, body: Noun, at: Pt, angle: number, size: number, way: string, tone: ArrowTone): Cand => ({
  id,
  tex,
  word,
  caption: `${von(actor)} auf ${target.acc}, ${way}`,
  from: at,
  angle,
  size,
  tone,
  correct: false,
  rule: 'phys-fk-anderer-koerper',
  why: {
    detailed: T`$${tex}$ wirkt auf ${target.acc}, nicht auf ${body.acc}. Ins Freikörperbild gehören nur Kräfte, die auf den freigeschnittenen Körper wirken; Kräfte auf andere Körper kommen in deren eigenes Bild.`,
    short: `Sie wirkt auf ${target.acc}, nicht auf ${body.acc}.`,
  },
})

const slopeDown = (body: Noun, at: Pt, alpha: number, m: number): Cand => ({
  id: 'h',
  tex: T`F_\mathrm{H}`,
  word: 'Hangabtriebskraft',
  caption: `${von(ERDE)} auf ${body.acc}, längs der Ebene hinab`,
  from: at,
  angle: norm360(alpha + 180),
  size: m * G * Math.sin((alpha * Math.PI) / 180),
  tone: 'a',
  correct: false,
  rule: 'phys-fk-hangabtrieb-doppelt',
  why: {
    detailed: T`Die Hangabtriebskraft ist keine eigene Kraft, sondern der Anteil der Gewichtskraft längs der Ebene, $F_\mathrm{H} = F_\mathrm{G} \sin\alpha$. Neben $F_\mathrm{G}$ gezeichnet zählt sie doppelt. Zerlegt wird erst beim Rechnen, dann statt $F_\mathrm{G}$.`,
    short: 'Der Hangabtrieb ist ein Teil der Gewichtskraft.',
  },
})

const normalUp = (body: Noun, surface: Noun, at: Pt, size: number, wall = false): Cand => ({
  id: 'nv',
  tex: T`F_\mathrm{N}`,
  word: 'Normalkraft',
  caption: `${von(surface)} auf ${body.acc}, senkrecht nach oben`,
  from: at,
  angle: 90,
  size,
  tone: 'c',
  correct: false,
  rule: 'phys-fk-normal-senkrecht',
  why: {
    detailed: wall
      ? 'Die Normalkraft steht senkrecht auf der Fläche, die drückt („normal“ heißt senkrecht zur Fläche). An einer senkrechten Wand zeigt sie waagrecht von der Wand weg.'
      : 'Die Normalkraft steht senkrecht auf der Fläche, die drückt („normal“ heißt senkrecht zur Fläche). Auf einer schiefen Ebene zeigt sie darum schräg von der Ebene weg, nicht senkrecht nach oben.',
    short: 'Die Normalkraft steht senkrecht auf der Fläche.',
  },
})

const weightTilted = (body: Noun, at: Pt, alpha: number, m: number): Cand => ({
  id: 'gs',
  tex: T`F_\mathrm{G}`,
  word: 'Gewichtskraft',
  caption: `${von(ERDE)} auf ${body.acc}, senkrecht zur Ebene`,
  from: at,
  angle: norm360(alpha - 90),
  size: m * G,
  tone: 'a',
  correct: false,
  rule: 'phys-fk-gewicht-schraeg',
  why: {
    detailed: T`Die Gewichtskraft zeigt immer senkrecht nach unten, zum Erdmittelpunkt, egal wie die Unterlage liegt. Senkrecht zur Ebene zeigt nur ihr Anteil $F_{\mathrm{G},\perp} = F_\mathrm{G} \cos\alpha$.`,
    short: 'Die Gewichtskraft zeigt immer senkrecht nach unten.',
  },
})

// ---------------------------------------------------------------- Antworten zur resultierenden Kraft

const R = {
  zero: 'Sie ist $0$: Die Kräfte heben sich auf.',
  down: 'Sie zeigt senkrecht nach unten, zur Erde hin.',
  up: 'Sie zeigt senkrecht nach oben.',
}

const restExplanation = (body: Noun, moving: boolean): Explanation => ({
  detailed: T`${cap(body.nom)} ${moving ? 'bewegt sich mit gleichbleibender Geschwindigkeit' : 'ruht'}. Nach dem 1. Axiom (Trägheitsprinzip) ist dann die Summe aller Kräfte $0$: Die Kräfte im Freikörperbild heben sich auf. ${moving ? 'Für eine gleichförmige Bewegung braucht es keine resultierende Kraft.' : ''}`.trim(),
  short: T`${moving ? 'Gleichförmig' : 'In Ruhe'}: $\sum \vec F = \vec 0$.`,
})

const accelExplanation = (body: Noun, how: string, where: string): Explanation => ({
  detailed: T`${cap(body.nom)} ${how}, hat also eine Beschleunigung ${where}. Nach dem 2. Axiom, $\sum \vec F = m\,\vec a$, zeigt die resultierende Kraft in Richtung der Beschleunigung: ${where}. Die Richtung der Bewegung spielt dafür keine Rolle.`,
  short: T`$\sum \vec F = m\,\vec a$ zeigt ${where}.`,
})

// ---------------------------------------------------------------- Szenen der Grundlagen

const LIEGT = [
  { id: 'buch', body: das('Buch'), surface: der('Tisch'), w: 70, h: 18, m: 1.2, text: 'Ein Buch liegt auf dem Tisch.' },
  { id: 'kiste', body: die('Kiste'), surface: der('Boden'), w: 64, h: 44, m: 15, text: 'Eine Kiste steht auf dem Boden.' },
  { id: 'werkstueck', body: das('Werkstück'), surface: die('Werkbank'), w: 56, h: 30, m: 4, text: 'Ein Werkstück liegt auf der Werkbank.' },
  { id: 'blumentopf', body: der('Blumentopf'), surface: die('Fensterbank'), w: 40, h: 40, m: 3, text: 'Ein Blumentopf steht auf der Fensterbank.' },
  { id: 'wasserkasten', body: der('Wasserkasten'), surface: der('Boden'), w: 60, h: 40, m: 12, text: 'Ein Wasserkasten steht auf dem Boden.' },
  { id: 'laptop', body: der('Laptop'), surface: der('Schreibtisch'), w: 64, h: 14, m: 2, text: 'Ein zugeklappter Laptop liegt auf dem Schreibtisch.' },
  { id: 'karton', body: der('Karton'), surface: das('Regalbrett'), w: 54, h: 36, m: 5, text: 'Ein Karton steht auf einem Regalbrett.' },
  { id: 'apfel', body: der('Apfel'), surface: der('Teller'), w: 30, h: 28, m: 0.2, text: 'Ein Apfel liegt auf einem Teller.' },
  { id: 'handy', body: das('Handy'), surface: der('Tisch'), w: 40, h: 10, m: 0.2, text: 'Ein Handy liegt auf dem Tisch.' },
  { id: 'koffer', body: der('Koffer'), surface: der('Boden'), w: 60, h: 40, m: 15, text: 'Ein Koffer steht auf dem Boden.' },
  { id: 'vase', body: die('Vase'), surface: die('Kommode'), w: 26, h: 44, m: 1.5, text: 'Eine Vase steht auf der Kommode.' },
  { id: 'stein', body: der('Pflasterstein'), surface: der('Gehweg'), w: 36, h: 22, m: 3, text: 'Ein Pflasterstein liegt auf dem Gehweg.' },
] as const

function liegt(rng: Rng, mirrored: boolean): Scene {
  const it = rng.pick(LIEGT)
  const { w, h, m } = it
  const C = { x: 0, y: h / 2 }
  const nAt = { x: 0.28 * w, y: 0 }
  const mg = m * G
  return {
    key: 'liegt',
    variant: 'ruht',
    item: it.id,
    body: it.body,
    text: it.text,
    props: [
      { kind: 'floor', y: 0, x0: -w / 2 - 46, x1: w / 2 + 46 },
      { kind: 'box', center: C, w, h, angle: 0, main: true },
    ],
    cands: [
      weight(it.body, C, m),
      normal(it.body, it.surface, nAt, 90, mg, 'senkrecht nach oben'),
      counter(it.body, it.surface, nAt, 270, mg, 'senkrecht nach unten'),
      noFriction('haft', it.body, it.surface, { x: -0.22 * w, y: 0 }, 180, 0.4 * mg, 'waagrecht nach ⟨links⟩', false),
    ],
    mass: m,
    accel: { x: 0, y: 0 },
    moving: false,
    res: { options: [{ text: R.zero, angle: null }, { text: R.down, angle: 270, rule: 'phys-fk-res-einzelkraft' }], explanation: restExplanation(it.body, false) },
    mirrored,
  }
}

const HAENGT = [
  { id: 'lampe', body: die('Lampe'), rope: das('Kabel'), top: die('Decke'), w: 44, h: 26, m: 2.5, text: 'Eine Lampe hängt still an einem Kabel von der Decke.' },
  { id: 'sandsack', body: der('Sandsack'), rope: das('Seil'), top: die('Decke'), w: 34, h: 56, m: 30, text: 'Ein Sandsack hängt still an einem Seil von der Decke.' },
  { id: 'blumenampel', body: die('Blumenampel'), rope: das('Seil'), top: die('Decke'), w: 40, h: 30, m: 4, text: 'Eine Blumenampel hängt still an einem Seil von der Decke.' },
  { id: 'lautsprecher', body: der('Lautsprecher'), rope: das('Seil'), top: die('Hallendecke'), w: 40, h: 46, m: 8, text: 'Ein Lautsprecher hängt still an einem Seil von der Hallendecke.' },
  { id: 'schild', body: das('Schild'), rope: das('Seil'), top: der('Balken'), w: 60, h: 34, m: 6, text: 'Ein Schild hängt still an einem Seil von einem Balken.' },
  { id: 'vogelhaus', body: das('Vogelhaus'), rope: das('Seil'), top: der('Ast'), w: 36, h: 36, m: 1.5, text: 'Ein Vogelhaus hängt still an einem Seil von einem Ast.' },
  { id: 'eimer', body: der('Eimer'), rope: das('Seil'), top: der('Balken'), w: 34, h: 38, m: 10, text: 'Ein Eimer Wasser hängt still an einem Seil von einem Balken.' },
] as const

function haengt(rng: Rng, mirrored: boolean): Scene {
  const it = rng.pick(HAENGT)
  const { w, h, m } = it
  const C = { x: 0, y: 0 }
  const K = { x: 0, y: h / 2 }
  const hook = { x: 0, y: h / 2 + 108 }
  const mg = m * G
  return {
    key: 'haengt',
    variant: 'ruht',
    item: it.id,
    body: it.body,
    text: it.text,
    props: [
      { kind: 'ceiling', y: hook.y, x0: -50, x1: 50 },
      { kind: 'rope', points: [hook, K] },
      { kind: 'box', center: C, w, h, angle: 0, main: true },
    ],
    cands: [
      weight(it.body, C, m),
      rope(it.body, it.rope, K, 90, mg, 'senkrecht nach oben'),
      noContact('d', `Kraft ${it.top.dat.startsWith('dem ') ? 'des ' + it.top.nom.slice(4) + 's' : 'der ' + it.top.nom.slice(4)}`, T`F_\mathrm{D}`, it.top, it.body, { x: 0.32 * w, y: 0 }, 90, mg, 'senkrecht nach oben'),
      otherBody('k', 'Zugkraft', T`F'_\mathrm{S}`, it.rope, it.top, it.body, hook, 270, mg, 'senkrecht nach unten', 'r'),
    ],
    mass: m,
    accel: { x: 0, y: 0 },
    moving: false,
    res: { options: [{ text: R.zero, angle: null }, { text: R.down, angle: 270, rule: 'phys-fk-res-einzelkraft' }], explanation: restExplanation(it.body, false) },
    longest: 48,
    mirrored,
  }
}

const FLIEGT = [
  { id: 'ball', body: der('Ball'), text: 'Ein Ball' },
  { id: 'stein', body: der('Stein'), text: 'Ein Stein' },
  { id: 'schneeball', body: der('Schneeball'), text: 'Ein Schneeball' },
  { id: 'tennisball', body: der('Tennisball'), text: 'Ein Tennisball' },
  { id: 'kugel', body: die('Kugel'), text: 'Eine Kugel' },
] as const

const FLIGHT = [
  { id: 'steigt', x: -55, phase: 'steigt gerade schräg nach oben' },
  { id: 'gipfel', x: 0, phase: 'ist gerade im höchsten Punkt der Bahn' },
  { id: 'faellt', x: 55, phase: 'fällt gerade schräg nach unten' },
  { id: 'senkrecht', x: 0, phase: '' },
] as const

function fliegt(rng: Rng, mirrored: boolean): Scene {
  const it = rng.pick(FLIEGT)
  const ph = rng.pick(FLIGHT)
  const m = it.id === 'kugel' ? 4 : 0.5
  const vertical = ph.id === 'senkrecht'
  const pathPts: Pt[] = vertical
    ? [
        { x: 0, y: 0 },
        { x: 0, y: 120 },
      ]
    : Array.from({ length: 21 }, (_, i) => {
        const x = -100 + i * 10
        return { x, y: 80 - 80 * (x / 100) ** 2 }
      })
  const C = vertical ? { x: 0, y: 60 } : { x: ph.x, y: 80 - 80 * (ph.x / 100) ** 2 }
  const vAngle = vertical ? 90 : (Math.atan2((-160 * ph.x) / 10000, 1) * 180) / Math.PI
  const vFrom = add(C, dir(vAngle + 90), 26)
  const vFromBack = add(vFrom, dir(vAngle), -17)
  const mg = m * G
  const cands: Cand[] = [weight(it.body, C, m), moveForce(it.body, C, norm360(vAngle), 0.8 * mg, 'Wurfkraft', T`F_\mathrm{W}`, 'in Flugrichtung')]
  if (!vertical) cands.push(noContact('hand', 'Kraft der Hand', T`F_\mathrm{Hand}`, die('Hand'), it.body, C, 90, 0.8 * mg, 'nach oben'))
  const text = vertical
    ? `${it.text} wurde senkrecht nach oben geworfen und steigt noch. Den Luftwiderstand kannst du vernachlässigen.`
    : `${it.text} fliegt nach dem Wurf durch die Luft und ${ph.phase}. Den Luftwiderstand kannst du vernachlässigen.`
  return {
    key: 'fliegt',
    variant: ph.id,
    item: it.id,
    body: it.body,
    text,
    props: [
      { kind: 'path', points: pathPts },
      { kind: 'ball', center: C, r: 11, main: true },
      { kind: 'motion', from: vFromBack, angle: norm360(vAngle), length: 34, tex: 'v', label: add(add(vFromBack, dir(vAngle), 40), dir(vAngle + 90), 4) },
    ],
    cands,
    mass: m,
    accel: { x: 0, y: -G },
    moving: true,
    res: {
      options: [{ text: R.down, angle: 270 }, { text: 'Sie zeigt in Flugrichtung.', angle: norm360(vAngle), rule: 'phys-fk-res-bewegung' }, { text: R.zero, angle: null, rule: 'phys-fk-res-null' }],
      explanation: accelExplanation(it.body, 'wird von der Erde angezogen', 'senkrecht nach unten'),
    },
    longest: 52,
    mirrored,
  }
}

const GLEITET = [
  { id: 'puck', body: der('Puck'), surface: das('Eis'), w: 40, h: 12, m: 0.17, text: 'Ein Puck gleitet mit gleichbleibender Geschwindigkeit über das Eis.' },
  { id: 'curling', body: der('Curlingstein'), surface: das('Eis'), w: 46, h: 24, m: 19, text: 'Ein Curlingstein gleitet mit gleichbleibender Geschwindigkeit über das Eis.' },
  { id: 'eisstock', body: der('Eisstock'), surface: das('Eis'), w: 40, h: 22, m: 5, text: 'Ein Eisstock gleitet mit gleichbleibender Geschwindigkeit über das Eis.' },
  { id: 'glas', body: das('Glas'), surface: die('Theke'), w: 32, h: 36, m: 0.3, text: 'Ein Glas gleitet mit gleichbleibender Geschwindigkeit über eine glatte Theke.' },
  { id: 'kiste', body: die('Kiste'), surface: das('Eis'), w: 50, h: 36, m: 10, text: 'Eine Kiste gleitet mit gleichbleibender Geschwindigkeit über glattes Eis.' },
  { id: 'eisblock', body: der('Eisblock'), surface: die('Metallplatte'), w: 44, h: 30, m: 3, text: 'Ein Eisblock gleitet mit gleichbleibender Geschwindigkeit über eine glatte Metallplatte.' },
] as const

function gleitet(rng: Rng, mirrored: boolean): Scene {
  const it = rng.pick(GLEITET)
  const { w, h, m } = it
  const C = { x: 0, y: h / 2 }
  const nAt = { x: 0.28 * w, y: 0 }
  const mg = m * G
  const text = `${it.text} Die Reibung ist so klein, dass du sie vernachlässigen kannst.`
  return {
    key: 'gleitet',
    variant: 'gleichfoermig',
    item: it.id,
    body: it.body,
    text,
    props: [
      { kind: 'floor', y: 0, x0: -w / 2 - 50, x1: w / 2 + 50 },
      { kind: 'box', center: C, w, h, angle: 0, main: true },
      { kind: 'motion', from: { x: -0.35 * w, y: h + 30 }, angle: 0, length: 34, tex: 'v', label: { x: -0.35 * w + 42, y: h + 30 } },
    ],
    cands: [
      weight(it.body, C, m),
      normal(it.body, it.surface, nAt, 90, mg, 'senkrecht nach oben'),
      moveForce(it.body, C, 0, 0.5 * mg),
      noFriction('gleit', it.body, it.surface, { x: -0.22 * w, y: 0 }, 180, 0.3 * mg, 'waagrecht nach ⟨links⟩', true),
      counter(it.body, it.surface, nAt, 270, mg, 'senkrecht nach unten'),
    ],
    mass: m,
    accel: { x: 0, y: 0 },
    moving: true,
    res: { options: [{ text: R.zero, angle: null }, { text: 'Sie zeigt in Bewegungsrichtung.', angle: 0, rule: 'phys-fk-res-bewegung' }], explanation: restExplanation(it.body, true) },
    mirrored,
  }
}

// ---------------------------------------------------------------- Schiefe Ebene (Vertiefung, Klausurniveau)

type Slope = { P0: Pt; S: Pt; C: Pt; nAt: Pt; fAt: Pt; props: SceneProp[] }

function slopeGeometry(alpha: number, w: number, h: number, L = 240): Slope {
  const P0 = { x: -L / 2, y: 0 }
  const P1 = add(P0, dir(alpha), L)
  const S = add(P0, dir(alpha), L * 0.5)
  const C = onBox(S, alpha, 0, h / 2)
  return {
    P0,
    S,
    C,
    nAt: onBox(S, alpha, 0.28 * w, 0),
    fAt: onBox(S, alpha, -0.22 * w, 0),
    props: [
      { kind: 'wedge', points: [P0, { x: P1.x, y: 0 }, P1], corner: P0, from: 0, to: alpha, tex: T`${alpha}^\circ` },
      { kind: 'box', center: C, w, h, angle: alpha, main: true },
    ],
  }
}

const HAFTET = [
  { id: 'holzklotz', body: der('Holzklotz'), surface: das('Brett'), w: 56, h: 32, m: 2, text: 'Ein Holzklotz liegt still auf einem Brett, das um $@^\\circ$ geneigt ist.' },
  { id: 'kiste', body: die('Kiste'), surface: die('Laderampe'), w: 60, h: 44, m: 20, text: 'Eine Kiste steht still auf einer Laderampe mit $@^\\circ$ Neigung.' },
  { id: 'ziegel', body: der('Ziegelstein'), surface: das('Brett'), w: 54, h: 26, m: 3, text: 'Ein Ziegelstein liegt still auf einem schrägen Brett mit $@^\\circ$ Neigung.' },
  { id: 'buch', body: das('Buch'), surface: das('Pult'), w: 64, h: 24, m: 1, text: 'Ein Buch liegt still auf einem Pult, das um $@^\\circ$ geneigt ist.' },
  { id: 'koffer', body: der('Koffer'), surface: die('Rampe'), w: 62, h: 40, m: 18, text: 'Ein Koffer steht still auf einer Rampe mit $@^\\circ$ Neigung.' },
] as const

const SLOPE_RES_REST = (body: Noun, alpha: number) => ({
  options: [{ text: R.zero, angle: null }, { text: 'Sie zeigt die Ebene hinab.', angle: norm360(alpha + 180), rule: 'phys-fk-res-einzelkraft' }, { text: R.down, angle: 270, rule: 'phys-fk-res-einzelkraft' }],
  explanation: restExplanation(body, false),
})

function rampeHaftet(rng: Rng, mirrored: boolean): Scene {
  const it = rng.pick(HAFTET)
  const alpha = rng.pick([25, 30, 35])
  const { w, h, m } = it
  const s = slopeGeometry(alpha, w, h)
  const mg = m * G
  const sin = Math.sin((alpha * Math.PI) / 180)
  const cos = Math.cos((alpha * Math.PI) / 180)
  const haftWhy = `Ohne Reibung rutschte ${it.body.nom} die Ebene hinab. Die Haftreibung hält dagegen und zeigt darum die Ebene hinauf; sie ist so groß wie nötig.`
  const rh = friction('haft', it.body, it.surface, s.fAt, alpha, mg * sin, 'längs der Ebene hinauf', haftWhy)
  return {
    key: 'rampe-haftet',
    variant: 'ruht',
    item: it.id,
    body: it.body,
    text: it.text.replace('@', String(alpha)),
    props: s.props,
    cands: [
      weight(it.body, s.C, m),
      normal(it.body, it.surface, s.nAt, alpha + 90, mg * cos, 'senkrecht zur Ebene'),
      rh,
      slopeDown(it.body, s.C, alpha, m),
      counter(it.body, it.surface, s.nAt, norm360(alpha - 90), mg * cos, 'in die Ebene hinein'),
      frictionWrong(rh, it.body, it.surface, 'längs der Ebene hinab', haftWhy),
      normalUp(it.body, it.surface, s.nAt, mg * cos),
      weightTilted(it.body, s.C, alpha, m),
    ],
    mass: m,
    accel: { x: 0, y: 0 },
    moving: false,
    res: SLOPE_RES_REST(it.body, alpha),
    mirrored,
  }
}

const RUTSCHT = [
  { id: 'paket', body: das('Paket'), surface: die('Rutsche'), w: 52, h: 34, m: 5, text: 'Ein Paket rutscht eine Rutsche mit $@^\\circ$ Neigung hinab' },
  { id: 'schlitten', body: der('Schlitten'), surface: der('Hang'), w: 64, h: 24, m: 6, text: 'Ein leerer Schlitten rutscht einen Hang mit $@^\\circ$ Neigung hinab' },
  { id: 'kiste', body: die('Kiste'), surface: die('Rampe'), w: 58, h: 42, m: 15, text: 'Eine Kiste rutscht eine Rampe mit $@^\\circ$ Neigung hinab' },
  { id: 'klotz', body: der('Holzklotz'), surface: das('Brett'), w: 54, h: 30, m: 2, text: 'Ein Holzklotz rutscht ein Brett mit $@^\\circ$ Neigung hinab' },
] as const

function rampeRutscht(rng: Rng, mirrored: boolean): Scene {
  const it = rng.pick(RUTSCHT)
  const alpha = rng.pick([25, 30, 35])
  const faster = rng.chance(0.5)
  const { w, h, m } = it
  const s = slopeGeometry(alpha, w, h)
  const mg = m * G
  const sin = Math.sin((alpha * Math.PI) / 180)
  const cos = Math.cos((alpha * Math.PI) / 180)
  // gleichförmig: μ = tan α; schneller: μ = 0,5 tan α
  const mu = (faster ? 0.5 : 1) * Math.tan((alpha * Math.PI) / 180)
  const R_ = mu * mg * cos
  // gleichförmig genau 0 (nicht erst über die Rundung)
  const a = faster ? (mg * sin - R_) / m : 0
  const why = `${cap(it.body.nom)} rutscht über ${it.surface.acc}. Die Gleitreibung wirkt gegen die Bewegung relativ zur Unterlage, hier also die Ebene hinauf.`
  const rg = friction('gleit', it.body, it.surface, s.fAt, alpha, R_, 'längs der Ebene hinauf', why)
  const down = norm360(alpha + 180)
  const vFrom = onBox(s.S, alpha, 0.1 * w, h + 26)
  const text = `${it.text.replace('@', String(alpha))}${faster ? ' und wird dabei schneller' : ', und zwar mit gleichbleibender Geschwindigkeit'}. Es wirkt Gleitreibung.`
  return {
    key: 'rampe-rutscht',
    variant: faster ? 'schneller' : 'gleichfoermig',
    item: it.id,
    body: it.body,
    text,
    props: [...s.props, { kind: 'motion', from: vFrom, angle: down, length: 32, tex: 'v', label: add(add(vFrom, dir(down), 40), dir(alpha + 90), 2) }],
    cands: [
      weight(it.body, s.C, m),
      normal(it.body, it.surface, s.nAt, alpha + 90, mg * cos, 'senkrecht zur Ebene'),
      rg,
      rng.chance(0.5) ? slopeDown(it.body, s.C, alpha, m) : moveForce(it.body, s.C, down, 0.5 * mg),
      frictionWrong(rg, it.body, it.surface, 'längs der Ebene hinab', why),
      counter(it.body, it.surface, s.nAt, norm360(alpha - 90), mg * cos, 'in die Ebene hinein'),
      normalUp(it.body, it.surface, s.nAt, mg * cos),
      weightTilted(it.body, s.C, alpha, m),
    ],
    mass: m,
    accel: add({ x: 0, y: 0 }, dir(down), a),
    moving: true,
    res: faster
      ? {
          options: [{ text: 'Sie zeigt die Ebene hinab.', angle: down }, { text: R.zero, angle: null, rule: 'phys-fk-res-null' }, { text: R.down, angle: 270, rule: 'phys-fk-res-einzelkraft' }, { text: 'Sie zeigt die Ebene hinauf, gegen die Bewegung.', angle: alpha, rule: 'phys-fk-res-reibung' }],
          explanation: accelExplanation(it.body, 'wird schneller', 'die Ebene hinab'),
        }
      : {
          options: [{ text: R.zero, angle: null }, { text: 'Sie zeigt die Ebene hinab, in Bewegungsrichtung.', angle: down, rule: 'phys-fk-res-bewegung' }, { text: R.down, angle: 270, rule: 'phys-fk-res-einzelkraft' }, { text: 'Sie zeigt die Ebene hinauf, gegen die Bewegung.', angle: alpha, rule: 'phys-fk-res-reibung' }],
          explanation: restExplanation(it.body, true),
        },
    mirrored,
  }
}

// ---------------------------------------------------------------- Gezogen, Wand, zwei Seile (Vertiefung)

const GEZOGEN = [
  { id: 'kiste', body: die('Kiste'), surface: der('Boden'), w: 60, h: 40, m: 20, ind: 'Eine Kiste', over: 'über den Boden' },
  { id: 'schlitten', body: der('Schlitten'), surface: der('Schnee'), w: 70, h: 24, m: 8, ind: 'Ein Schlitten', over: 'über den Schnee' },
  { id: 'karton', body: der('Umzugskarton'), surface: der('Boden'), w: 56, h: 42, m: 12, ind: 'Ein Umzugskarton', over: 'über den Flur' },
  { id: 'sack', body: der('Sack'), surface: der('Hofboden'), w: 58, h: 30, m: 25, ind: 'Ein Sack Sand', over: 'über den Hof' },
  { id: 'paket', body: das('Paket'), surface: der('Boden'), w: 50, h: 34, m: 6, ind: 'Ein Paket', over: 'über den Boden' },
] as const

function gezogen(rng: Rng, mirrored: boolean): Scene {
  const it = rng.pick(GEZOGEN)
  const beta = rng.pick([0, 25, 35])
  const faster = rng.chance(0.4)
  const { w, h, m } = it
  const mg = m * G
  const mu = 0.35
  const aVal = faster ? 0.8 : 0
  const b = (beta * Math.PI) / 180
  const Fs = (m * (aVal + mu * G)) / (Math.cos(b) + mu * Math.sin(b))
  const N = mg - Fs * Math.sin(b)
  const C = { x: 0, y: h / 2 }
  const A = { x: w / 2, y: h / 2 }
  const nAt = { x: -0.22 * w, y: 0 }
  const fAt = { x: -0.36 * w, y: 0 }
  const why = `${cap(it.body.nom)} rutscht über ${it.surface.acc}. Die Gleitreibung wirkt gegen die Bewegung relativ zur Unterlage, hier also nach hinten.`
  const rg = friction('gleit', it.body, it.surface, fAt, 180, mu * N, 'waagrecht nach ⟨links⟩, gegen die Bewegung', why)
  const ropeNoun = das('Seil')
  const cands: Cand[] = [
    weight(it.body, C, m),
    normal(it.body, it.surface, nAt, 90, N, 'senkrecht nach oben'),
    rope(it.body, ropeNoun, A, beta, Fs, beta === 0 ? 'waagrecht nach ⟨rechts⟩' : 'längs des Seils, schräg nach oben'),
    rg,
    frictionWrong(rg, it.body, it.surface, 'waagrecht nach ⟨rechts⟩, in Bewegungsrichtung', why),
    counter(it.body, it.surface, nAt, 270, N, 'senkrecht nach unten'),
  ]
  if (beta >= 25) cands.push(moveForce(it.body, C, 0, 0.5 * mg))
  const how = beta === 0 ? 'waagrecht' : `unter $${beta}^\\circ$ gegen die Waagrechte`
  const text = `${it.ind} wird an einem Seil ${how} ${it.over} gezogen${faster ? ' und wird dabei schneller' : ' und bewegt sich dabei mit gleichbleibender Geschwindigkeit'}. Es wirkt Gleitreibung.`
  const forward = 'Sie zeigt waagrecht nach ⟨rechts⟩, in Bewegungsrichtung.'
  const single: Option = beta === 0 ? { text: R.down, angle: 270, rule: 'phys-fk-res-einzelkraft' } : { text: T`Sie zeigt längs des Seils, so groß wie $F_\mathrm{S}$.`, angle: beta, rule: 'phys-fk-res-einzelkraft' }
  const back: Option = { text: 'Sie zeigt nach ⟨links⟩, gegen die Bewegung.', angle: 180, rule: 'phys-fk-res-reibung' }
  return {
    key: 'gezogen',
    variant: faster ? 'schneller' : 'gleichfoermig',
    item: it.id,
    body: it.body,
    text,
    props: [
      { kind: 'floor', y: 0, x0: -w / 2 - 40, x1: w / 2 + 90 },
      { kind: 'rope', points: [A, add(A, dir(beta), 96)] },
      { kind: 'box', center: C, w, h, angle: 0, main: true },
      { kind: 'motion', from: { x: -0.4 * w, y: h + 30 }, angle: 0, length: 34, tex: 'v', label: { x: -0.4 * w + 42, y: h + 30 } },
    ],
    cands,
    mass: m,
    accel: { x: aVal, y: 0 },
    moving: true,
    res: faster
      ? { options: [{ text: forward, angle: 0 }, { text: R.zero, angle: null, rule: 'phys-fk-res-null' }, single, back], explanation: accelExplanation(it.body, 'wird schneller', 'nach vorn, in Bewegungsrichtung') }
      : { options: [{ text: R.zero, angle: null }, { text: forward, angle: 0, rule: 'phys-fk-res-bewegung' }, single, back], explanation: restExplanation(it.body, true) },
    mirrored,
  }
}

const WAND = [
  { id: 'holzklotz', body: der('Holzklotz'), w: 64, h: 56, m: 1.5 },
  { id: 'brett', body: das('Brett'), w: 60, h: 70, m: 2 },
  { id: 'kiste', body: die('Holzkiste'), w: 70, h: 60, m: 3 },
  { id: 'buch', body: das('Buch'), w: 60, h: 66, m: 1 },
] as const

function wand(rng: Rng, mirrored: boolean): Scene {
  const it = rng.pick(WAND)
  const { w, h, m } = it
  const mg = m * G
  // μ_H = 0,8: F_N = 1,5 · m g reicht, F_RH = m g
  const F = 1.5 * mg
  const wall = die('Wand')
  const rod = die('Stange')
  const cy = 50
  const C = { x: w / 2, y: cy }
  const nAt = { x: 0, y: cy + 0.12 * h }
  const fAt = { x: 0, y: cy + 0.36 * h }
  const stTip = { x: w, y: cy - 0.12 * h }
  const why = `Ohne Reibung rutschte ${it.body.nom} an der Wand hinunter. Die Haftreibung der Wand hält dagegen und zeigt darum nach oben.`
  const rh = friction('haft', it.body, wall, fAt, 90, mg, 'längs der Wand nach oben', why)
  // kürzer als der Körper breit ist: Die Normalkraft der Wand endet im Körper
  const longest = 48
  const stLen = longest
  const st: Cand = {
    id: 'st',
    tex: T`F_\mathrm{St}`,
    word: 'Kraft der Stange',
    caption: `${von(rod)} auf ${it.body.acc}, waagrecht zur Wand hin`,
    // Druck: Pfeil endet an der Fläche, an der die Stange drückt
    from: add(stTip, dir(0), stLen),
    angle: 180,
    size: F,
    tone: 'r',
    correct: true,
    rule: 'phys-fk-zug-vergessen',
    why: { detailed: `Die Stange berührt ${it.body.acc} und drückt ${it.body.acc} gegen die Wand.`, short: `Die Stange drückt gegen ${it.body.acc}.` },
    partner: `die Kraft, mit der ${it.body.nom} gegen die Stange drückt`,
    by: rod,
  }
  return {
    key: 'wand',
    variant: 'ruht',
    item: it.id,
    body: it.body,
    text: `Mit einer Stange wird ${it.body.nom} waagrecht gegen eine Wand gedrückt. ${cap(it.body.nom)} rutscht nicht.`,
    props: [
      { kind: 'wall', x: 0, y0: cy - h / 2 - 50, y1: cy + h / 2 + 46, side: 'left' },
      { kind: 'box', center: C, w, h, angle: 0, main: true },
      // die Stange etwas neben dem Pfeil, sonst verdeckte sie ihn
      { kind: 'rod', from: { x: w, y: stTip.y - 9 }, to: { x: w + 110, y: stTip.y - 9 } },
    ],
    cands: [
      weight(it.body, C, m),
      normal(it.body, wall, nAt, 0, F, 'waagrecht von der Wand weg'),
      st,
      rh,
      frictionWrong(rh, it.body, wall, 'längs der Wand nach unten', why),
      counter(it.body, wall, nAt, 180, F, 'in die Wand hinein'),
    ],
    mass: m,
    accel: { x: 0, y: 0 },
    moving: false,
    res: { options: [{ text: R.zero, angle: null }, { text: R.down, angle: 270, rule: 'phys-fk-res-einzelkraft' }, { text: 'Sie zeigt waagrecht zur Wand hin.', angle: 180, rule: 'phys-fk-res-einzelkraft' }], explanation: restExplanation(it.body, false) },
    longest,
    mirrored,
  }
}

const ZWEI_SEILE = [
  { id: 'lampe', body: die('Straßenlampe'), ind: 'Eine Straßenlampe', w: 40, h: 26, m: 12 },
  { id: 'schild', body: das('Schild'), ind: 'Ein Schild', w: 56, h: 30, m: 8 },
  { id: 'ampel', body: die('Ampel'), ind: 'Eine Ampel', w: 26, h: 50, m: 20 },
  { id: 'lautsprecher', body: der('Lautsprecher'), ind: 'Ein Lautsprecher', w: 40, h: 40, m: 15 },
] as const

function zweiSeile(rng: Rng, mirrored: boolean): Scene {
  const it = rng.pick(ZWEI_SEILE)
  const alpha = rng.pick([30, 40, 50, 60])
  const beta = rng.pick([30, 40, 50, 60].filter((b) => b !== alpha || rng.chance(0.3)))
  const { w, h, m } = it
  const mg = m * G
  const a = (alpha * Math.PI) / 180
  const b = (beta * Math.PI) / 180
  const F1 = (mg * Math.cos(b)) / Math.sin(a + b)
  const F2 = (mg * Math.cos(a)) / Math.sin(a + b)
  const C = { x: 0, y: 0 }
  const K = { x: 0, y: h / 2 }
  const H = 74
  const hook1 = add(K, dir(180 - alpha), H / Math.sin(a))
  const hook2 = add(K, dir(beta), H / Math.sin(b))
  return {
    key: 'zwei-seile',
    variant: alpha === beta ? 'gleich' : 'schief',
    item: it.id,
    body: it.body,
    text: `${it.ind} hängt still an zwei Seilen. Das ⟨linke⟩ Seil ist um $${alpha}^\\circ$, das ⟨rechte⟩ um $${beta}^\\circ$ gegen die Waagrechte geneigt.`,
    props: [
      { kind: 'ceiling', y: hook1.y, x0: hook1.x - 16, x1: hook1.x + 16 },
      { kind: 'ceiling', y: hook2.y, x0: hook2.x - 16, x1: hook2.x + 16 },
      { kind: 'rope', points: [hook1, K, hook2] },
      { kind: 'box', center: C, w, h, angle: 0, main: true },
    ],
    cands: [
      weight(it.body, C, m),
      rope(it.body, noun('das ⟨linke⟩ Seil', 'das ⟨linke⟩ Seil', 'dem ⟨linken⟩ Seil', 'ein ⟨linkes⟩ Seil', 'das'), K, 180 - alpha, F1, 'längs des Seils', 's1', T`F_\mathrm{S1}`),
      rope(it.body, noun('das ⟨rechte⟩ Seil', 'das ⟨rechte⟩ Seil', 'dem ⟨rechten⟩ Seil', 'ein ⟨rechtes⟩ Seil', 'das'), K, beta, F2, 'längs des Seils', 's2', T`F_\mathrm{S2}`),
      {
        id: 'sv',
        tex: T`F_\mathrm{S}`,
        word: 'Seilkraft',
        caption: `vom ⟨linken⟩ Seil auf ${it.body.acc}, senkrecht nach oben`,
        from: K,
        angle: 90,
        size: F1,
        tone: 'r',
        correct: false,
        rule: 'phys-fk-seil-richtung',
        why: {
          detailed: 'Ein Seil kann nur ziehen, und zwar längs des Seils. Das ⟨linke⟩ Seil ist schräg gespannt, also zieht es schräg nach oben, nicht senkrecht.',
          short: 'Eine Seilkraft zeigt längs ihres Seils.',
        },
      },
      {
        id: 'nn',
        tex: T`F_\mathrm{N}`,
        word: 'Normalkraft',
        caption: 'senkrecht nach oben',
        from: { x: 0.32 * w, y: 0 },
        angle: 90,
        size: mg,
        tone: 'c',
        correct: false,
        rule: 'phys-fk-ohne-beruehrung',
        why: {
          detailed: `Eine Normalkraft gibt es nur, wo eine Fläche ${it.body.acc} berührt und drückt. Hier berühren nur die beiden Seile ${it.body.acc}; sie halten ${it.body.acc}.`,
          short: `Keine Fläche berührt ${it.body.acc}.`,
        },
      },
    ],
    mass: m,
    accel: { x: 0, y: 0 },
    moving: false,
    res: { options: [{ text: R.zero, angle: null }, { text: R.down, angle: 270, rule: 'phys-fk-res-einzelkraft' }, { text: 'Sie zeigt längs des ⟨linken⟩ Seils.', angle: 180 - alpha, rule: 'phys-fk-res-einzelkraft' }], explanation: restExplanation(it.body, false) },
    mirrored,
  }
}

// ---------------------------------------------------------------- Klausurniveau

const LKW = [
  { id: 'kiste', body: die('Kiste'), w: 50, h: 40, m: 20 },
  { id: 'getraenkekiste', body: die('Getränkekiste'), w: 46, h: 30, m: 15 },
  { id: 'waschmaschine', body: die('Waschmaschine'), w: 44, h: 54, m: 70 },
  { id: 'karton', body: der('Karton'), w: 44, h: 34, m: 8 },
] as const

function lkw(rng: Rng, mirrored: boolean): Scene {
  const it = rng.pick(LKW)
  const vehicle = rng.pick(['Lkw', 'Transporter', 'Pick-up'])
  const brake = rng.chance(0.5)
  const { w, h, m } = it
  const mg = m * G
  const a = brake ? 2.5 : 1.5
  const bed = 44
  const C = { x: -20, y: bed + h / 2 }
  const ahead = brake ? 180 : 0
  const sign = brake ? -1 : 1
  const fAt = { x: C.x + sign * 0.1 * w, y: bed }
  const nAt = { x: C.x - sign * 0.28 * w, y: bed }
  const bedNoun = die('Ladefläche')
  const why = brake
    ? `Ohne Reibung rutschte ${it.body.nom} weiter nach vorn, während der ${vehicle} bremst. Die Haftreibung der Ladefläche bremst ${it.body.acc} mit und zeigt darum nach hinten, gegen die Fahrtrichtung.`
    : `Ohne Reibung bliebe ${it.body.nom} zurück, während die Ladefläche nach vorn anfährt. Die Haftreibung nimmt ${it.body.acc} mit und zeigt darum in Fahrtrichtung.`
  const rh = friction('haft', it.body, bedNoun, fAt, ahead, m * a, brake ? 'nach hinten, gegen die Fahrtrichtung' : 'nach vorn, in Fahrtrichtung', why)
  const cands: Cand[] = [
    weight(it.body, C, m),
    normal(it.body, bedNoun, nAt, 90, mg, 'senkrecht nach oben'),
    rh,
    frictionWrong(rh, it.body, bedNoun, brake ? 'nach vorn, in Fahrtrichtung' : 'nach hinten, gegen die Fahrtrichtung', why),
    inertia(it.body, C, norm360(ahead + 180), m * a, 'entgegen der Beschleunigung'),
    counter(it.body, bedNoun, nAt, 270, mg, 'senkrecht nach unten'),
  ]
  if (!brake) cands.push(noContact('an', 'Antriebskraft', T`F_\mathrm{A}`, der('Motor'), it.body, C, 0, m * a, 'in Fahrtrichtung'))
  const text = brake
    ? `Ein ${vehicle} bremst vor einer Ampel. Auf der Ladefläche steht ${it.body.ind}, ${it.body.rel} dabei nicht rutscht.`
    : `Ein ${vehicle} fährt an einer Ampel an und wird schneller. Auf der Ladefläche steht ${it.body.ind}, ${it.body.rel} dabei nicht rutscht.`
  const fwd = 'Sie zeigt in Fahrtrichtung.'
  const back = 'Sie zeigt nach hinten, gegen die Fahrtrichtung.'
  return {
    key: 'lkw',
    variant: brake ? 'bremsen' : 'anfahren',
    item: it.id,
    body: it.body,
    text,
    props: [
      { kind: 'floor', y: 0, x0: -150, x1: 150 },
      { kind: 'wheel', center: { x: -70, y: 15 }, r: 15 },
      { kind: 'wheel', center: { x: 75, y: 15 }, r: 15 },
      { kind: 'box', center: { x: -10, y: bed - 7 }, w: 230, h: 14, angle: 0, main: false },
      { kind: 'box', center: { x: 128, y: bed + 21 }, w: 34, h: 42, angle: 0, main: false },
      { kind: 'box', center: C, w, h, angle: 0, main: true },
      { kind: 'motion', from: { x: -95, y: bed + h + 26 }, angle: 0, length: 34, tex: 'v', label: { x: -53, y: bed + h + 26 } },
    ],
    cands,
    mass: m,
    accel: { x: sign * a, y: 0 },
    moving: true,
    res: brake
      ? { options: [{ text: back, angle: 180 }, { text: fwd, angle: 0, rule: 'phys-fk-res-bewegung' }, { text: R.zero, angle: null, rule: 'phys-fk-res-null' }, { text: R.down, angle: 270, rule: 'phys-fk-res-einzelkraft' }], explanation: accelExplanation(it.body, `bremst mit dem ${vehicle}`, 'nach hinten, gegen die Fahrtrichtung') }
      : { options: [{ text: fwd, angle: 0 }, { text: back, angle: 180, rule: 'phys-fk-traegheitskraft' }, { text: R.zero, angle: null, rule: 'phys-fk-res-null' }, { text: R.down, angle: 270, rule: 'phys-fk-res-einzelkraft' }], explanation: accelExplanation(it.body, `fährt mit dem ${vehicle} an`, 'nach vorn, in Fahrtrichtung') },
    mirrored,
  }
}

const STAPEL = [
  {
    id: 'kisten',
    lower: noun('die untere Kiste', 'die untere Kiste', 'der unteren Kiste', 'eine untere Kiste', 'die'),
    upper: noun('die obere Kiste', 'die obere Kiste', 'der oberen Kiste', 'eine obere Kiste', 'die'),
    text: 'Zwei Kisten stehen still übereinander auf dem Boden.',
  },
  {
    id: 'kartons',
    lower: noun('der untere Karton', 'den unteren Karton', 'dem unteren Karton', 'ein unterer Karton', 'der'),
    upper: noun('der obere Karton', 'den oberen Karton', 'dem oberen Karton', 'ein oberer Karton', 'der'),
    text: 'Zwei Kartons stehen still übereinander auf dem Boden.',
  },
  {
    id: 'kloetze',
    lower: noun('der untere Klotz', 'den unteren Klotz', 'dem unteren Klotz', 'ein unterer Klotz', 'der'),
    upper: noun('der obere Klotz', 'den oberen Klotz', 'dem oberen Klotz', 'ein oberer Klotz', 'der'),
    text: 'Zwei Holzklötze liegen still aufeinander auf dem Tisch.',
  },
  {
    id: 'getraenkekisten',
    lower: noun('die untere Getränkekiste', 'die untere Getränkekiste', 'der unteren Getränkekiste', 'eine untere Getränkekiste', 'die'),
    upper: noun('die obere Getränkekiste', 'die obere Getränkekiste', 'der oberen Getränkekiste', 'eine obere Getränkekiste', 'die'),
    text: 'Zwei Getränkekisten stehen still übereinander auf dem Boden.',
  },
] as const

function stapel(rng: Rng, mirrored: boolean): Scene {
  const it = rng.pick(STAPEL)
  const top = rng.chance(0.5)
  const m1 = 20
  const m2 = 10
  const w1 = 70
  const h1 = 44
  const w2 = 46
  const h2 = 30
  const C1 = { x: 0, y: h1 / 2 }
  const C2 = { x: 0, y: h1 + h2 / 2 }
  const floor = it.id === 'kloetze' ? der('Tisch') : der('Boden')
  const nFloor = { x: 0.3 * w1, y: 0 }
  const mid = { x: -0.25 * w2, y: h1 }
  const midOther = { x: 0.25 * w2, y: h1 }
  const { lower, upper } = it
  const G1 = T`F_{\mathrm{G},1}`
  const G2 = T`F_{\mathrm{G},2}`
  const N2 = T`F_{\mathrm{N},2}`
  const P2 = T`F'_{\mathrm{N},2}`
  const props: SceneProp[] = [
    { kind: 'floor', y: 0, x0: -w1 / 2 - 44, x1: w1 / 2 + 44 },
    { kind: 'box', center: C1, w: w1, h: h1, angle: 0, main: !top, tex: '1' },
    { kind: 'box', center: C2, w: w2, h: h2, angle: 0, main: top, tex: '2' },
  ]
  if (!top) {
    const press: Cand = {
      id: 'p',
      tex: P2,
      word: 'Druckkraft',
      caption: `${von(upper)} auf ${lower.acc}, senkrecht nach unten`,
      from: mid,
      angle: 270,
      size: m2 * G,
      tone: 'c',
      correct: true,
      rule: 'phys-fk-normal-vergessen',
      why: {
        detailed: T`${cap(upper.nom)} liegt auf ${lower.dat} und drückt von oben auf ${lower.acc}: Das ist die Gegenkraft $${P2}$ der Normalkraft, die ${upper.acc} trägt. Sie wirkt auf ${lower.acc} und gehört darum ins Bild.`,
        short: `${cap(upper.nom)} drückt von oben auf ${lower.acc}.`,
      },
      partner: `die Normalkraft, mit der ${lower.nom} ${upper.acc} trägt`,
      by: upper,
    }
    return {
      key: 'stapel',
      variant: 'unten',
      item: it.id,
      body: lower,
      text: it.text,
      props,
      cands: [
        weight(lower, C1, m1, G1),
        normal(lower, floor, nFloor, 90, (m1 + m2) * G, 'senkrecht nach oben'),
        press,
        otherBody('g2', 'Gewichtskraft', G2, ERDE, upper, lower, C2, 270, m2 * G, 'senkrecht nach unten', 'a'),
        otherBody('n2up', 'Normalkraft', N2, lower, upper, lower, mid, 90, m2 * G, 'senkrecht nach oben', 'c'),
        counter(lower, floor, nFloor, 270, (m1 + m2) * G, 'senkrecht nach unten'),
      ],
      mass: m1,
      accel: { x: 0, y: 0 },
      moving: false,
      res: { options: [{ text: R.zero, angle: null }, { text: R.down, angle: 270, rule: 'phys-fk-res-einzelkraft' }, { text: R.up, angle: 90, rule: 'phys-fk-res-einzelkraft' }], explanation: restExplanation(lower, false) },
      mirrored,
    }
  }
  return {
    key: 'stapel',
    variant: 'oben',
    item: it.id,
    body: upper,
    text: it.text,
    props,
    cands: [
      weight(upper, C2, m2, G2),
      normal(upper, lower, midOther, 90, m2 * G, 'senkrecht nach oben', 'n', N2),
      counter(upper, lower, midOther, 270, m2 * G, 'senkrecht nach unten', P2),
      otherBody('g1', 'Gewichtskraft', G1, ERDE, lower, upper, C1, 270, m1 * G, 'senkrecht nach unten', 'a'),
      otherBody('nb', 'Normalkraft', T`F_\mathrm{N}`, floor, lower, upper, nFloor, 90, (m1 + m2) * G, 'senkrecht nach oben', 'c'),
    ],
    mass: m2,
    accel: { x: 0, y: 0 },
    moving: false,
    res: { options: [{ text: R.zero, angle: null }, { text: R.down, angle: 270, rule: 'phys-fk-res-einzelkraft' }, { text: R.up, angle: 90, rule: 'phys-fk-res-einzelkraft' }], explanation: restExplanation(upper, false) },
    mirrored,
  }
}

const ROLLE = [
  { id: 'klotz', a: der('Klotz'), b: das('Gewichtsstück'), M: 4, m: 2, aw: 56, ah: 36, bw: 26, bh: 30, rough: true, text: 'Ein Klotz auf dem Tisch ist über ein Seil, das über eine Rolle an der Tischkante läuft, mit einem hängenden Gewichtsstück verbunden.' },
  { id: 'wagen', a: der('Wagen'), b: das('Gewichtsstück'), M: 1, m: 0.25, aw: 60, ah: 26, bw: 22, bh: 26, rough: false, text: 'Ein Experimentierwagen auf der Fahrbahn ist über einen Faden, der über eine Rolle läuft, mit einem hängenden Gewichtsstück verbunden.' },
  { id: 'kiste', a: die('Kiste'), b: der('Eimer'), M: 12, m: 4, aw: 60, ah: 42, bw: 30, bh: 34, rough: true, text: 'Eine Kiste auf der Werkbank ist über ein Seil, das über eine Rolle an der Kante läuft, mit einem hängenden Eimer verbunden.' },
] as const

function rolle(rng: Rng, mirrored: boolean): Scene {
  const it = rng.pick(ROLLE)
  const hanging = rng.chance(0.5)
  const rough = it.rough && rng.chance(0.5)
  const mu = rough ? 0.2 : 0
  const { M, m } = it
  const a = ((m - mu * M) * G) / (M + m)
  const Fs = m * (G - a)
  const CA = { x: -50, y: it.ah / 2 }
  const A = { x: -50 + it.aw / 2, y: it.ah / 2 }
  const pulley = { x: 84, y: it.ah / 2 - 14 }
  const ropeTop = { x: 98, y: pulley.y }
  const CB = { x: 98, y: -70 - it.bh / 2 }
  const B = { x: 98, y: -70 }
  const table = it.id === 'wagen' ? die('Fahrbahn') : it.id === 'kiste' ? die('Werkbank') : der('Tisch')
  const ropeNoun = it.id === 'wagen' ? der('Faden') : das('Seil')
  const nAt = { x: CA.x + 0.28 * it.aw, y: 0 }
  const fAt = { x: CA.x - 0.3 * it.aw, y: 0 }
  const G2 = T`F_{\mathrm{G},2}`
  const props: SceneProp[] = [
    { kind: 'floor', y: 0, x0: -150, x1: 70 },
    { kind: 'pulley', center: pulley, r: 14, mount: { x: 70, y: 0 } },
    { kind: 'rope', points: [A, { x: pulley.x, y: pulley.y + 14 }] },
    { kind: 'rope', points: [ropeTop, B] },
    { kind: 'box', center: CA, w: it.aw, h: it.ah, angle: 0, main: !hanging, tex: '1' },
    { kind: 'box', center: CB, w: it.bw, h: it.bh, angle: 0, main: hanging, tex: '2' },
  ]
  const physics = rough ? ` Zwischen ${it.a.dat} und ${table.dat} wirkt Gleitreibung; die Masse der Rolle kannst du vernachlässigen.` : ' Reibung und die Masse der Rolle kannst du vernachlässigen.'
  const text = `${it.text} ${cap(it.b.nom)} sinkt, ${it.a.nom} wird zur Rolle gezogen; beide werden schneller.${physics}`
  const compare = {
    question: T`Wie groß ist die Seilkraft $F_\mathrm{S}$ verglichen mit der Gewichtskraft $${G2}$ ${'des ' + it.b.nom.slice(4) + 's'}?`,
    options: [
      { text: T`$F_\mathrm{S} < ${G2}$` },
      { text: T`$F_\mathrm{S} = ${G2}$`, rule: 'phys-fk-vergleich-gleich' },
      { text: T`$F_\mathrm{S} > ${G2}$`, rule: 'phys-fk-vergleich-gegen' },
    ],
    explanation: {
      detailed: T`${cap(it.b.nom)} wird nach unten beschleunigt. Nach dem 2. Axiom ist dann die Kraft nach unten größer als die nach oben: $${G2} - F_\mathrm{S} = m_2\,a > 0$, also $F_\mathrm{S} < ${G2}$. Nur wenn alles ruht oder gleichförmig läuft, wäre $F_\mathrm{S} = ${G2}$.`,
      short: T`Beschleunigt nach unten: $F_\mathrm{S} < ${G2}$.`,
    },
    values: [Fs, m * G] as const,
  }
  if (!hanging) {
    const why = `${cap(it.a.nom)} rutscht über ${table.acc}. Die Gleitreibung wirkt gegen die Bewegung, also von der Rolle weg.`
    const cands: Cand[] = [
      weight(it.a, CA, M, T`F_{\mathrm{G},1}`),
      normal(it.a, table, nAt, 90, M * G, 'senkrecht nach oben'),
      rope(it.a, ropeNoun, A, 0, Fs, 'waagrecht zur Rolle hin'),
      otherBody('g2', 'Gewichtskraft', G2, ERDE, it.b, it.a, CB, 270, m * G, 'senkrecht nach unten', 'a'),
      inertia(it.a, CA, 180, M * a, 'entgegen der Beschleunigung'),
      counter(it.a, table, nAt, 270, M * G, 'senkrecht nach unten'),
    ]
    cands.push(rough ? friction('gleit', it.a, table, fAt, 180, mu * M * G, 'waagrecht, von der Rolle weg', why) : noFriction(it.id === 'wagen' ? 'roll' : 'gleit', it.a, table, fAt, 180, 0.2 * M * G, 'waagrecht, von der Rolle weg', true))
    return {
      key: 'rolle',
      variant: `klotz:${rough ? 'rau' : 'glatt'}`,
      item: it.id,
      body: it.a,
      text,
      props,
      cands,
      mass: M,
      accel: { x: a, y: 0 },
      moving: true,
      res: {
        options: [{ text: 'Sie zeigt waagrecht zur Rolle hin.', angle: 0 }, { text: R.zero, angle: null, rule: 'phys-fk-res-null' }, { text: R.down, angle: 270, rule: 'phys-fk-res-einzelkraft' }, { text: 'Sie zeigt waagrecht von der Rolle weg.', angle: 180, rule: 'phys-fk-traegheitskraft' }],
        explanation: accelExplanation(it.a, 'wird zur Rolle hin schneller', 'waagrecht zur Rolle hin'),
      },
      compare,
      mirrored,
    }
  }
  return {
    key: 'rolle',
    variant: `haengend:${rough ? 'rau' : 'glatt'}`,
    item: it.id,
    body: it.b,
    text,
    props,
    cands: [
      weight(it.b, CB, m, G2),
      rope(it.b, ropeNoun, B, 90, Fs, 'senkrecht nach oben'),
      otherBody('g1', 'Gewichtskraft', T`F_{\mathrm{G},1}`, ERDE, it.a, it.b, CA, 270, M * G, 'senkrecht nach unten', 'a'),
      otherBody('nt', 'Normalkraft', T`F_\mathrm{N}`, table, it.a, it.b, nAt, 90, M * G, 'senkrecht nach oben', 'c'),
      inertia(it.b, add(CB, { x: 0.36 * it.bw, y: 0 }), 90, m * a, 'entgegen der Beschleunigung, nach oben'),
    ],
    mass: m,
    accel: { x: 0, y: -a },
    moving: true,
    res: {
      options: [{ text: R.down, angle: 270 }, { text: R.zero, angle: null, rule: 'phys-fk-res-null' }, { text: R.up, angle: 90, rule: 'phys-fk-res-einzelkraft' }],
      explanation: accelExplanation(it.b, 'sinkt und wird schneller', 'senkrecht nach unten'),
    },
    compare,
    longest: 56,
    mirrored,
  }
}

const AUFZUG = [
  { id: 'kiste', body: die('Kiste'), w: 64, h: 36, m: 20 },
  { id: 'koffer', body: der('Koffer'), w: 60, h: 40, m: 15 },
  { id: 'paket', body: das('Paket'), w: 60, h: 30, m: 5 },
  { id: 'getraenkekiste', body: die('Getränkekiste'), w: 62, h: 28, m: 12 },
] as const

const LIFT = [
  { id: 'anfahren-auf', up: true, aUp: true, phase: 'fährt nach oben an und wird schneller' },
  { id: 'bremsen-auf', up: true, aUp: false, phase: 'fährt nach oben und bremst vor dem obersten Stockwerk' },
  { id: 'anfahren-ab', up: false, aUp: false, phase: 'fährt nach unten an und wird schneller' },
  { id: 'bremsen-ab', up: false, aUp: true, phase: 'fährt nach unten und bremst vor dem Erdgeschoss' },
] as const

function aufzug(rng: Rng, mirrored: boolean): Scene {
  const it = rng.pick(AUFZUG)
  const st = rng.pick(LIFT)
  const { w, h, m } = it
  const a = 1.5
  const ay = st.aUp ? a : -a
  const mg = m * G
  const N = m * (G + ay)
  const C = { x: -10, y: h / 2 }
  const nAt = { x: C.x + 0.32 * w, y: 0 }
  const floor = der('Boden')
  const cabin = die('Kabine')
  const cands: Cand[] = [
    weight(it.body, C, m),
    normal(it.body, floor, nAt, 90, N, 'senkrecht nach oben'),
    inertia(it.body, { x: C.x - 0.32 * w, y: C.y }, st.aUp ? 270 : 90, m * a, 'entgegen der Beschleunigung'),
    otherBody('seil', 'Seilkraft', T`F_\mathrm{S}`, das('Seil'), cabin, it.body, { x: 0, y: 124 }, 90, 1.6 * mg, 'senkrecht nach oben', 'r'),
    counter(it.body, floor, nAt, 270, N, 'senkrecht nach unten'),
  ]
  const fwd = st.up ? R.up : R.down
  const right = st.aUp ? R.up : R.down
  const wrongDir = st.aUp ? R.down : R.up
  const options: Option[] = [{ text: right, angle: st.aUp ? 90 : 270 }, { text: R.zero, angle: null, rule: 'phys-fk-res-null' }, { text: wrongDir, angle: st.aUp ? 270 : 90, rule: wrongDir === fwd ? 'phys-fk-res-bewegung' : 'phys-fk-res-einzelkraft' }]
  return {
    key: 'aufzug',
    variant: st.id,
    item: it.id,
    body: it.body,
    text: `${cap(it.body.ind)} steht auf dem Boden eines Aufzugs. Der Aufzug ${st.phase}.`,
    props: [
      { kind: 'cabin', x0: -64, y0: 0, x1: 64, y1: 124 },
      { kind: 'rope', points: [{ x: 0, y: 124 }, { x: 0, y: 168 }] },
      { kind: 'box', center: C, w, h, angle: 0, main: true },
      { kind: 'motion', from: { x: 84, y: st.up ? 44 : 78 }, angle: st.up ? 90 : 270, length: 34, tex: 'v', label: { x: 96, y: 61 } },
    ],
    cands,
    mass: m,
    accel: { x: 0, y: ay },
    moving: true,
    res: { options, explanation: accelExplanation(it.body, st.aUp ? (st.up ? 'wird nach oben schneller' : 'wird bei der Fahrt nach unten langsamer') : st.up ? 'wird bei der Fahrt nach oben langsamer' : 'wird nach unten schneller', st.aUp ? 'senkrecht nach oben' : 'senkrecht nach unten') },
    compare: {
      question: T`Wie groß ist die Normalkraft $F_\mathrm{N}$ verglichen mit der Gewichtskraft $F_\mathrm{G}$?`,
      options: [
        { text: st.aUp ? T`$F_\mathrm{N} > F_\mathrm{G}$` : T`$F_\mathrm{N} < F_\mathrm{G}$` },
        { text: T`$F_\mathrm{N} = F_\mathrm{G}$`, rule: 'phys-fk-vergleich-gleich' },
        // nach der Fahrtrichtung geurteilt passt nur beim Bremsen (Fahrt und Beschleunigung entgegengesetzt)
        { text: st.aUp ? T`$F_\mathrm{N} < F_\mathrm{G}$` : T`$F_\mathrm{N} > F_\mathrm{G}$`, rule: st.up === st.aUp ? 'phys-fk-vergleich-gegen' : 'phys-fk-vergleich-richtung' },
      ],
      explanation: {
        detailed: st.aUp
          ? T`Die Beschleunigung zeigt nach oben. Nach dem 2. Axiom gilt $F_\mathrm{N} - F_\mathrm{G} = m\,a > 0$, also $F_\mathrm{N} = m\,(g + a) > F_\mathrm{G}$: ${cap(it.body.nom)} drückt stärker auf den Boden und wirkt scheinbar schwerer. Es zählt die Richtung der Beschleunigung, nicht die Fahrtrichtung.`
          : T`Die Beschleunigung zeigt nach unten. Nach dem 2. Axiom gilt $F_\mathrm{G} - F_\mathrm{N} = m\,a > 0$, also $F_\mathrm{N} = m\,(g - a) < F_\mathrm{G}$: ${cap(it.body.nom)} drückt weniger stark auf den Boden und wirkt scheinbar leichter. Es zählt die Richtung der Beschleunigung, nicht die Fahrtrichtung.`,
        short: st.aUp ? T`$a$ nach oben: $F_\mathrm{N} > F_\mathrm{G}$.` : T`$a$ nach unten: $F_\mathrm{N} < F_\mathrm{G}$.`,
      },
      values: [N, mg] as const,
    },
    mirrored,
  }
}

const HINAUF = [
  { id: 'schlitten', body: der('Schlitten'), surface: der('Hang'), w: 66, h: 24, m: 10, mu: 0.1, ind: 'Ein Schlitten', on: 'einen verschneiten Hang', alphas: [20, 25] },
  { id: 'kiste', body: die('Kiste'), surface: die('Rampe'), w: 56, h: 40, m: 30, mu: 0.3, ind: 'Eine Kiste', on: 'eine Rampe', alphas: [20, 25, 30] },
  { id: 'sack', body: der('Sack'), surface: das('Brett'), w: 58, h: 28, m: 25, mu: 0.4, ind: 'Ein Sack Zement', on: 'ein schräges Brett', alphas: [20, 25] },
] as const

function hinauf(rng: Rng, mirrored: boolean): Scene {
  const it = rng.pick(HINAUF)
  const alpha = rng.pick(it.alphas)
  const faster = rng.chance(0.4)
  const { w, h, m, mu } = it
  const s = slopeGeometry(alpha, w, h, 230)
  const mg = m * G
  const sin = Math.sin((alpha * Math.PI) / 180)
  const cos = Math.cos((alpha * Math.PI) / 180)
  const aVal = faster ? 0.5 : 0
  const N = mg * cos
  const Rg = mu * N
  const Fs = mg * sin + Rg + m * aVal
  const A = onBox(s.S, alpha, w / 2, h / 2)
  const fAt = onBox(s.S, alpha, -0.3 * w, 0)
  const nAt = onBox(s.S, alpha, 0.2 * w, 0)
  const why = `${cap(it.body.nom)} rutscht die Ebene hinauf. Die Gleitreibung wirkt gegen die Bewegung relativ zur Unterlage, also die Ebene hinab.`
  const rg = friction('gleit', it.body, it.surface, fAt, norm360(alpha + 180), Rg, 'längs der Ebene hinab', why)
  const vFrom = onBox(s.S, alpha, -0.4 * w, h + 26)
  const cands: Cand[] = [
    weight(it.body, s.C, m),
    normal(it.body, it.surface, nAt, alpha + 90, N, 'senkrecht zur Ebene'),
    rope(it.body, das('Seil'), A, alpha, Fs, 'längs der Ebene hinauf'),
    rg,
    slopeDown(it.body, s.C, alpha, m),
    frictionWrong(rg, it.body, it.surface, 'längs der Ebene hinauf', why),
    counter(it.body, it.surface, nAt, norm360(alpha - 90), N, 'in die Ebene hinein'),
    normalUp(it.body, it.surface, nAt, N),
  ]
  const up = 'Sie zeigt die Ebene hinauf, in Bewegungsrichtung.'
  const down: Option = { text: 'Sie zeigt die Ebene hinab, gegen die Bewegung.', angle: norm360(alpha + 180), rule: 'phys-fk-res-reibung' }
  return {
    key: 'hinauf',
    variant: faster ? 'schneller' : 'gleichfoermig',
    item: it.id,
    body: it.body,
    text: `${it.ind} wird an einem Seil parallel zur Oberfläche ${it.on} mit $${alpha}^\\circ$ Neigung hinaufgezogen und ${faster ? 'wird dabei schneller' : 'bewegt sich dabei mit gleichbleibender Geschwindigkeit'}. Es wirkt Gleitreibung.`,
    props: [...s.props, { kind: 'rope', points: [A, add(A, dir(alpha), 70)] }, { kind: 'motion', from: vFrom, angle: alpha, length: 32, tex: 'v', label: add(add(vFrom, dir(alpha), 40), dir(alpha + 90), 2) }],
    cands,
    mass: m,
    accel: add({ x: 0, y: 0 }, dir(alpha), aVal),
    moving: true,
    res: faster
      ? { options: [{ text: 'Sie zeigt die Ebene hinauf.', angle: alpha }, { text: R.zero, angle: null, rule: 'phys-fk-res-null' }, down, { text: R.down, angle: 270, rule: 'phys-fk-res-einzelkraft' }], explanation: accelExplanation(it.body, 'wird schneller', 'die Ebene hinauf') }
      : { options: [{ text: R.zero, angle: null }, { text: up, angle: alpha, rule: 'phys-fk-res-bewegung' }, down, { text: R.down, angle: 270, rule: 'phys-fk-res-einzelkraft' }], explanation: restExplanation(it.body, true) },
    mirrored,
  }
}

// ---------------------------------------------------------------- Baukasten je Stufe

type Builder = (rng: Rng, mirrored: boolean) => Scene
export const SCENES: Readonly<Record<string, Builder>> = {
  liegt,
  haengt,
  fliegt,
  gleitet,
  'rampe-haftet': rampeHaftet,
  'rampe-rutscht': rampeRutscht,
  gezogen,
  wand,
  'zwei-seile': zweiSeile,
  lkw,
  stapel,
  rolle,
  aufzug,
  hinauf,
}

export const LEVEL_SCENES: Readonly<Record<1 | 2 | 3, readonly string[]>> = {
  1: ['liegt', 'haengt', 'fliegt', 'gleitet'],
  2: ['rampe-haftet', 'rampe-rutscht', 'gezogen', 'wand', 'zwei-seile'],
  3: ['lkw', 'stapel', 'rolle', 'aufzug', 'hinauf'],
}

const levelOf = (level: Level): 1 | 2 | 3 => (level >= 3 ? 3 : level === 2 ? 2 : 1)

// Szene mit Spiegelung: Bild, Pfeile, Beschleunigung und Texte (links, rechts) gespiegelt
export function buildScene(key: string, rng: Rng): Scene {
  const mirrored = rng.chance(0.5)
  const s = SCENES[key](rng, mirrored)
  const side = (t: string) => sided(t, mirrored)
  const fixOptions = (os: readonly Option[]) =>
    os.map((o) => ({
      ...o,
      text: side(o.text),
      ...(o.why ? { why: { detailed: side(o.why.detailed), short: side(o.why.short) } } : {}),
      ...(typeof o.angle === 'number' ? { angle: mirrored ? norm360(180 - o.angle) : norm360(o.angle) } : {}),
    }))
  const flip = (p: Pt): Pt => (mirrored ? { x: -p.x, y: p.y } : p)
  return {
    ...s,
    text: side(s.text),
    props: mirrored ? s.props.map(mirrorProp) : s.props,
    cands: s.cands.map((c) => ({
      ...c,
      caption: side(c.caption),
      why: { detailed: side(c.why.detailed), short: side(c.why.short) },
      ...(c.partner ? { partner: side(c.partner) } : {}),
      ...(c.by ? { by: { nom: side(c.by.nom), acc: side(c.by.acc), dat: side(c.by.dat), ind: side(c.by.ind), rel: c.by.rel } } : {}),
      from: flip(c.from),
      angle: mirrored ? norm360(180 - c.angle) : norm360(c.angle),
    })),
    accel: flip(s.accel),
    res: { options: fixOptions(s.res.options), explanation: { detailed: side(s.res.explanation.detailed), short: side(s.res.explanation.short) } },
    compare: s.compare && { ...s.compare, options: fixOptions(s.compare.options) },
  }
}

// Fehler, die in einer Szene vorkommen können (Kräfte, resultierende Kraft, Vergleich)
export const rulesOf = (s: Scene, level: 1 | 2 | 3): string[] => [
  ...s.cands.map((c) => c.rule),
  ...(level >= 2 ? s.res.options.flatMap((o) => (o.rule ? [o.rule] : [])) : []),
  ...(level >= 3 && s.compare ? s.compare.options.flatMap((o) => (o.rule ? [o.rule] : [])) : []),
]

// ---------------------------------------------------------------- Pfeile und Bild

// Zwei Pfeile stören sich, wenn sie fast parallel (unter 20°) und dichter als 7 Bildpunkte liegen
export const clash = (a: Pick<ForceArrow, 'from' | 'angle' | 'length'>, b: Pick<ForceArrow, 'from' | 'angle' | 'length'>) => {
  const lines = Math.min(angleGap(a.angle, b.angle), angleGap(a.angle, b.angle + 180))
  return lines < 20 && arrowGap(a, b) < 7
}

const MIN_ARROW = 24

// Länge eines Pfeils: im Verhältnis der Beträge, mindestens 24 Bildpunkte; beginnt er im Körper (Gewichtskraft, Trägheitskraft),
// ragt er mindestens 14 Bildpunkte aus ihm heraus
export const arrowLength = (s: Scene, c: Cand) => {
  const longest = s.longest ?? 64
  const max = Math.max(...s.cands.filter((x) => x.correct).map((x) => x.size))
  const out = exitDistance(c.from, c.angle, bodiesOf(s.props))
  return Math.max(MIN_ARROW, (c.size / max) * longest, out > 0 ? out + 14 : 0)
}

function arrowsOf(s: Scene, cands: readonly Cand[]): ForceArrow[] {
  return placeLabels(
    cands.map((c) => ({ id: c.id, tex: c.tex, from: c.from, angle: c.angle, length: arrowLength(s, c), tone: c.tone })),
    bodiesOf(s.props),
  )
}

export function figureOf(s: Scene, cands: readonly Cand[], shown?: readonly string[]): ForceFigure {
  const arrows = arrowsOf(s, cands)
  // der Pfeil der Bewegung weicht allen möglichen Kraftpfeilen aus (auch denen, die erst beim Antippen kräftig werden)
  const props = placeMotion(s.props, arrows)
  return { props, arrows, view: viewOf(props, arrows), body: s.body.nom, ...(shown ? { shown } : {}) }
}

// Angezeigte Kräfte: alle richtigen und ein bis drei falsche (höchstens sechs), keine, die einen anderen Pfeil verdeckt;
// focus: dieser falsche Pfeil ist sicher dabei
function chooseCands(s: Scene, rng: Rng, focus?: string): Cand[] {
  const right = s.cands.filter((c) => c.correct)
  const wrong = s.cands.filter((c) => !c.correct)
  const room = Math.max(1, Math.min(3, 6 - right.length, wrong.length))
  const count = rng.int(1, room)
  const ordered = [...wrong.filter((c) => c.rule === focus), ...rng.shuffle(wrong.filter((c) => c.rule !== focus))]
  const len = (c: Cand) => arrowLength(s, c)
  const kept: Cand[] = [...right]
  for (const c of ordered) {
    if (kept.length - right.length >= count) break
    if (kept.some((k) => clash({ ...k, length: len(k) }, { ...c, length: len(c) }))) continue
    kept.push(c)
  }
  return kept
}

const wirken = (cands: readonly Cand[]) => (cands.length === 1 ? 'wirkt' : 'wirken')
const listOf = (cands: readonly Cand[]) => {
  const parts = cands.map((c) => T`die ${c.word} $${c.tex}$`)
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} und ${parts.at(-1)}`
}

function forceChoices(shown: readonly Cand[], rng: Rng): Choice[] {
  return rng.shuffle(shown).map((c) => ({
    id: c.id,
    content: T`${c.word} $${c.tex}$`,
    caption: c.caption,
    correct: c.correct,
    ...(c.correct ? { missedRuleId: c.rule, whyMissed: c.why } : { errorRuleId: c.rule, whyWrong: c.why }),
  }))
}

function optionChoices(options: readonly Option[], rng: Rng): Choice[] {
  return rng.shuffle(
    options.map((o, i) =>
      o.rule ? { id: `falsch-${i}`, content: o.text, correct: false, errorRuleId: o.rule, whyWrong: o.why ?? physErrorRule(o.rule).why } : { id: 'richtig', content: o.text, correct: true },
    ),
  )
}

const FK_HINT = (body: Noun) =>
  `Gehe einmal um ${body.acc} herum: Wo berührt etwas ${body.acc}? Jede Berührung (Unterlage, Seil, Wand, Stange) kann eine Kraft liefern. Ohne Berührung wirkt nur die Gewichtskraft. Kräfte, die ${body.nom} auf andere Körper ausübt, gehören nicht dazu.`

function freikoerperTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, key?: string): PhysCalc {
  const lv = levelOf(level)
  // mit focus: eine Szene, in der der Fehler vorkommen kann (sonst wie ohne)
  let scene = buildScene(key ?? rng.pick(LEVEL_SCENES[lv]), rng)
  if (focus && !key) {
    for (let i = 0; i < 40 && !rulesOf(scene, lv).includes(focus); i++) scene = buildScene(rng.pick(LEVEL_SCENES[lv]), rng)
  }
  const shown = chooseCands(scene, rng, focus)
  const right = shown.filter((c) => c.correct)
  const figure = figureOf(scene, shown)
  const solved = figureOf(scene, right, right.map((c) => c.id))
  // Lernkarte „Normalkraft, Reibung, Seilkraft“, wo es um Richtungen an Flächen und Seilen geht
  const arten = scene.cands.some((c) => ['rh', 'rg', 'h', 'nv', 'gs', 'sv', 's1', 'st'].includes(c.id))
  const body = scene.body
  const fkStep: GuidedStep = {
    id: 'freikoerper',
    title: 'Freikörperbild',
    question: `Welche Kräfte wirken auf ${body.acc}? Tippe alle an.`,
    choices: forceChoices(shown, rng),
    multi: true,
    forces: figure,
    hint: FK_HINT(body),
    explanation: {
      detailed: `Auf ${body.acc} ${wirken(right)} ${listOf(right)}. Ohne Berührung wirkt nur die Gewichtskraft; jede andere Kraft kommt von etwas, das ${body.acc} berührt. Kräfte, die ${body.nom} selbst auf andere Körper ausübt, gehören in deren Bild.`,
      short: `Auf ${body.acc} ${wirken(right)} ${listOf(right)}.`,
    },
    established: right.map((c) => c.tex).join(T`,\ `),
    cards: [KRAEFTE_CARDS.fk, ...(arten ? [KRAEFTE_CARDS.arten] : [])],
  }
  const steps: GuidedStep[] = [fkStep]
  if (lv >= 2) {
    steps.push({
      id: 'resultierende',
      title: 'Resultierende Kraft',
      question: `Was gilt für die resultierende Kraft auf ${body.acc}, also die Summe aller Kräfte im Freikörperbild?`,
      choices: optionChoices(scene.res.options, rng),
      forces: solved,
      hint: 'Ruht der Körper oder bewegt er sich mit gleichbleibender Geschwindigkeit, oder ändert sich seine Geschwindigkeit? Die resultierende Kraft zeigt in Richtung der Beschleunigung.',
      explanation: scene.res.explanation,
      cards: [KRAEFTE_CARDS.newton],
    })
  }
  if (lv >= 3 && scene.compare) {
    steps.push({
      id: 'vergleich',
      title: 'Kräfte vergleichen',
      question: scene.compare.question,
      choices: optionChoices(scene.compare.options, rng),
      forces: solved,
      hint: 'Stelle das 2. Axiom längs der Beschleunigung auf: Die Kraft in Richtung der Beschleunigung muss größer sein.',
      explanation: scene.compare.explanation,
      cards: [KRAEFTE_CARDS.newton],
    })
  }
  const resRight = scene.res.options[0].text
  return {
    task: {
      ref,
      instruction: 'Schneide den Körper frei',
      note: scene.text,
      steps,
      cards: [KRAEFTE_CARDS.fk, ...(arten ? [KRAEFTE_CARDS.arten] : []), ...(lv >= 2 ? [KRAEFTE_CARDS.newton] : [])],
      resultText: `Auf ${body.acc} ${wirken(right)} ${listOf(right)}.${lv >= 2 ? ` Resultierende Kraft: ${resRight.replace(/^Sie /, 'sie ')}` : ''}`,
      resultForces: solved,
    },
    form: `fk:${lv}:${scene.key}:${scene.variant}:${shown
      .filter((c) => !c.correct)
      .map((c) => c.id)
      .sort()
      .join('+')}`,
    substance: `${scene.key}-${scene.item}`,
  }
}

export const FREIKOERPER_RULES: readonly string[] = [
  'phys-fk-gegenkraft',
  'phys-fk-anderer-koerper',
  'phys-fk-ohne-beruehrung',
  'phys-fk-bewegungskraft',
  'phys-fk-hangabtrieb-doppelt',
  'phys-fk-normal-senkrecht',
  'phys-fk-gewicht-schraeg',
  'phys-fk-reibung-richtung',
  'phys-fk-reibung-ohne-grund',
  'phys-fk-traegheitskraft',
  'phys-fk-seil-richtung',
  'phys-fk-gewicht-vergessen',
  'phys-fk-normal-vergessen',
  'phys-fk-reibung-vergessen',
  'phys-fk-zug-vergessen',
  'phys-fk-res-bewegung',
  'phys-fk-res-null',
  'phys-fk-res-einzelkraft',
  'phys-fk-res-reibung',
  'phys-fk-vergleich-gleich',
  'phys-fk-vergleich-richtung',
  'phys-fk-vergleich-gegen',
]

const FREIKOERPER: PhysGenerator = {
  kind: 'freikoerper',
  part: FK_PART,
  weights: { 1: 1, 2: 1, 3: 1 },
  errors: FREIKOERPER_RULES,
  generate: (level, rng, ref, focus) => freikoerperTask(level, rng, ref, focus),
  example: (level, rng, sub) => freikoerperTask(level, rng, { level, seed: 0 }, undefined, sub && SCENES[sub] ? sub : undefined),
}

// ---------------------------------------------------------------- Gegenkraft (3. Axiom)

export const GEGENKRAFT_RULES: readonly string[] = ['phys-fk-paar-gleichgewicht', 'phys-fk-paar-andere', 'phys-fk-paar-keine', 'phys-fk-paar-richtung', 'phys-fk-paar-betrag']

const PAIR_SCENES: Readonly<Record<1 | 2 | 3, readonly string[]>> = {
  1: ['liegt', 'haengt', 'fliegt', 'gleitet', 'gezogen'],
  2: ['rampe-haftet', 'gezogen', 'wand', 'zwei-seile', 'liegt', 'haengt'],
  3: ['lkw', 'stapel', 'rolle', 'aufzug', 'hinauf'],
}

type PairSetup = { readonly scene: Scene; readonly force: Cand; readonly options: readonly Option[] }

function pairSetup(lv: 1 | 2 | 3, rng: Rng, key?: string): PairSetup {
  const scene = buildScene(key ?? rng.pick(PAIR_SCENES[lv]), rng)
  const body = scene.body
  // jede Szene hat mindestens die Gewichtskraft mit Gegenkraft
  const right = scene.cands.filter((c) => c.correct && c.partner)
  const force = rng.pick(right)
  const others = right.filter((c) => c !== force)
  const wrong: Option[] = []
  const balance = others.find((c) => angleGap(c.angle, force.angle) >= 120)
  const resting = scene.accel.x === 0 && scene.accel.y === 0
  if (balance)
    wrong.push({
      text: T`die ${balance.word} $${balance.tex}$ ${von(balance.by!)} auf ${body.acc}`,
      rule: 'phys-fk-paar-gleichgewicht',
      why: {
        detailed: T`$${balance.tex}$ wirkt wie $${force.tex}$ auf ${body.acc}, also auf denselben Körper. Kraft und Gegenkraft nach dem 3. Axiom wirken immer auf verschiedene Körper: Sie gehören zu einer Wechselwirkung, bei der die beiden Körper die Rollen tauschen.${resting ? ' Dass sich die beiden Kräfte hier aufheben, ist Gleichgewicht (1. Axiom), nicht actio und reactio.' : ''}`,
        short: 'Beide wirken auf denselben Körper; die Gegenkraft wirkt auf einen anderen.',
      },
    })
  const otherPair = rng.shuffle(others.filter((c) => c !== balance))[0] ?? balance
  if (otherPair) wrong.push({ text: otherPair.partner!, rule: 'phys-fk-paar-andere' })
  wrong.push({
    text: force.id === 'g' ? `Es gibt keine: ${cap(body.nom)} ist viel zu leicht, um die Erde anzuziehen.` : scene.moving ? `Es gibt keine, weil ${body.nom} sich bewegt.` : `Es gibt keine, weil ${body.nom} ruht.`,
    rule: 'phys-fk-paar-keine',
  })
  return { scene, force, options: [{ text: force.partner! }, ...wrong].map((o) => ({ ...o, text: cap(o.text) })) }
}

function gegenkraftTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, key?: string): PhysCalc {
  const lv = levelOf(level)
  // mit focus: eine Szene, in der der Fehler unter den Antworten steht (Betrag und Richtung gibt es ab Vertiefung immer)
  const inSecond = lv >= 2 && (focus === 'phys-fk-paar-richtung' || focus === 'phys-fk-paar-betrag')
  let setup = pairSetup(lv, rng, key)
  if (focus && !key && !inSecond) for (let i = 0; i < 30 && !setup.options.some((o) => o.rule === focus); i++) setup = pairSetup(lv, rng)
  const { scene, force, options } = setup
  const body = scene.body
  const shownFigure = figureOf(scene, [force])
  const steps: GuidedStep[] = [
    {
      id: 'gegenkraft',
      title: 'Kraft und Gegenkraft',
      question: T`Welche Kraft ist nach dem 3. Axiom die Gegenkraft zur ${force.word} $${force.tex}$ ${von(force.by!)} auf ${body.acc}?`,
      choices: optionChoices(options, rng),
      forces: shownFigure,
      hint: T`Kraft und Gegenkraft gehören zur selben Wechselwirkung zweier Körper: Übt A eine Kraft auf B aus, übt B eine auf A aus. Tausche also die beiden Körper.`,
      explanation: {
        // ab Vertiefung fragt der nächste Schritt nach Betrag und Richtung: hier noch nicht verraten
        detailed:
          lv === 1
            ? T`$${force.tex}$ übt ${force.by!.nom} auf ${body.acc} aus. Nach dem 3. Axiom (actio gleich reactio) übt dann ${body.nom} eine gleich große, entgegengesetzte Kraft auf ${force.by!.acc} aus: ${force.partner}. Sie wirkt auf ${force.by!.acc}, nicht auf ${body.acc}; darum heben sich die beiden nie gegenseitig auf.`
            : T`$${force.tex}$ übt ${force.by!.nom} auf ${body.acc} aus. Die Gegenkraft gehört zur selben Wechselwirkung, nur mit vertauschten Körpern: ${force.partner}. Sie wirkt auf ${force.by!.acc}, nicht auf ${body.acc}.`,
        short: `Gegenkraft: ${force.partner}.`,
      },
      cards: [KRAEFTE_CARDS.paar],
    },
  ]
  if (lv >= 2) {
    const reason =
      force.id === 'g'
        ? 'weil die Erde viel schwerer ist'
        : scene.accel.x !== 0 || scene.accel.y !== 0
          ? `sonst würde ${body.nom} nicht beschleunigt`
          : `weil ${force.by!.nom} größer ist`
    steps.push({
      id: 'betrag',
      title: 'Betrag und Richtung',
      question: 'Wie groß ist diese Gegenkraft, und wohin zeigt sie?',
      choices: optionChoices(
        [
          { text: T`Genauso groß wie $${force.tex}$, in die Gegenrichtung.` },
          { text: T`Genauso groß wie $${force.tex}$, in dieselbe Richtung.`, rule: 'phys-fk-paar-richtung' },
          { text: T`Kleiner als $${force.tex}$, ${reason}.`, rule: 'phys-fk-paar-betrag' },
          { text: T`Nur so groß wie $${force.tex}$, solange alles ruht; sonst kleiner.`, rule: 'phys-fk-paar-betrag' },
        ],
        rng,
      ),
      hint: T`Das 3. Axiom: $\vec F_{1 \to 2} = -\vec F_{2 \to 1}$, immer.`,
      explanation: {
        detailed: T`Nach dem 3. Axiom gilt immer $\vec F_{1 \to 2} = -\vec F_{2 \to 1}$: Kraft und Gegenkraft sind gleich groß und entgegengesetzt gerichtet, auch wenn ein Körper viel schwerer ist oder beschleunigt. Ob sich ein Körper bewegt, entscheiden alle Kräfte auf ihn, nicht dieses Paar.`,
        short: 'Immer gleich groß und entgegengesetzt.',
      },
      cards: [KRAEFTE_CARDS.paar],
    })
  }
  return {
    task: {
      ref,
      instruction: 'Finde die Gegenkraft',
      note: scene.text,
      steps,
      cards: [KRAEFTE_CARDS.paar],
      resultText: `Gegenkraft: ${force.partner}${lv >= 2 ? ', genauso groß und entgegengesetzt' : ''}.`,
    },
    form: `paar:${lv}:${scene.key}:${scene.variant}:${force.id}`,
    substance: `${scene.key}-${scene.item}`,
  }
}

const GEGENKRAFT: PhysGenerator = {
  kind: 'gegenkraft',
  part: AXIOME_PART,
  weights: { 1: 1, 2: 1, 3: 1 },
  errors: GEGENKRAFT_RULES,
  generate: (level, rng, ref, focus) => gegenkraftTask(level, rng, ref, focus),
  example: (level, rng, sub) => gegenkraftTask(level, rng, { level, seed: 0 }, undefined, sub && SCENES[sub] ? sub : undefined),
}

export const KRAEFTE_GENERATORS: readonly PhysGenerator[] = [FREIKOERPER, GEGENKRAFT]
