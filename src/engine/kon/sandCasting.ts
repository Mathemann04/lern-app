// Sandguss von Hand (M15 Schritt 1a, docs/PLAN-M15.md): das Gussteil als Stufenprofil um eine senkrechte Achse, daraus Modell,
// Kern, Form und die elf Arbeitsschritte. Alle Bilder (ui/kon/SandCasting.tsx) und Aufgaben (generators/sandguss.ts) nehmen diese
// Daten. Ablauf in eigenen Worten nach docs/konstruktion/konstruktion-teil2.md 1.5, Bilder selbst entworfen.
//
// Koordinaten der Form (Einheiten des Bilds): Teilungsebene y = 0, oben (Oberkasten) negativ, unten (Unterkasten) positiv;
// x von 0 bis MOLD.width. Alle Teile sind rund um die senkrechte Achse x = MOLD.axis, der Kern steht in dieser Achse.

export const MOLD = { width: 120, drag: 44, cope: 44, axis: 66, wall: 5 } as const

// Einguss (links), Lauf in der Teilungsebene und Speiser (über dem Rand des Gussteils)
export const GATING = { sprueX: 15, sprueTop: 5, sprueBottom: 3.2, runner: 5, riserHalf: 4.5 } as const

// Aushebeschräge je Stufe: So viel schmaler ist eine Stufe an ihrem Ende (das Modell muss aus dem Sand gehen)
export const TAPER = 1.2

// Stufe des Profils: halber Durchmesser an der Seite der Teilungsebene und Höhe (weg von der Teilungsebene)
export type ProfileStep = { readonly r: number; readonly h: number }

export type Workpiece = {
  readonly id: string
  // „ein Flansch“ im Satz
  readonly name: string
  // von der Teilungsebene nach unten bzw. nach oben, Halbmesser nie größer werdend (sonst ginge das Modell nicht aus dem Sand)
  readonly lower: readonly ProfileStep[]
  readonly upper: readonly ProfileStep[]
  // Halbmesser der Bohrung (= Kern) und Länge der Kernmarken unten und oben
  readonly core: number
  readonly mark: number
}

export const WORKPIECES: readonly Workpiece[] = [
  { id: 'flansch', name: 'Flansch mit Rohrstutzen', lower: [{ r: 30, h: 7 }, { r: 16, h: 23 }], upper: [{ r: 30, h: 6 }], core: 9, mark: 8 },
  { id: 'rad', name: 'Rad mit Nabe', lower: [{ r: 31, h: 9 }, { r: 15, h: 12 }], upper: [{ r: 31, h: 9 }, { r: 15, h: 12 }], core: 8, mark: 8 },
  { id: 'buchse', name: 'Buchse mit Bund', lower: [{ r: 27, h: 6 }, { r: 19, h: 25 }], upper: [{ r: 27, h: 8 }], core: 11, mark: 8 },
  { id: 'scheibe', name: 'Stufenscheibe', lower: [{ r: 31, h: 10 }], upper: [{ r: 31, h: 6 }, { r: 23, h: 8 }, { r: 15, h: 8 }], core: 8, mark: 9 },
  { id: 'nabe', name: 'Nabe mit zwei Absätzen', lower: [{ r: 28, h: 7 }, { r: 21, h: 9 }, { r: 15, h: 10 }], upper: [{ r: 28, h: 7 }], core: 8, mark: 8 },
]

export const workpieceById = (id: string) => WORKPIECES.find((w) => w.id === id)

export type Pt = { readonly x: number; readonly y: number }

export const heightOf = (steps: readonly ProfileStep[]) => steps.reduce((sum, s) => sum + s.h, 0)

// Umriss einer Modellhälfte mit Kernmarke, von links nach rechts; side 1 = unten, −1 = oben. mark: Kernmarke am Ende (so hinterlässt
// das Modell im Sand die Lagerstelle des Kerns)
export function halfOutline(w: Workpiece, side: 1 | -1, mark = true): Pt[] {
  const steps = side === 1 ? w.lower : w.upper
  const right: Pt[] = []
  let y = 0
  for (const s of steps) {
    right.push({ x: s.r, y }, { x: s.r - TAPER, y: y + s.h })
    y += s.h
  }
  if (mark) right.push({ x: w.core, y }, { x: w.core - TAPER / 2, y: y + w.mark })
  const at = (p: Pt, mirror: 1 | -1): Pt => ({ x: MOLD.axis + mirror * p.x, y: side * p.y })
  return [...right.map((p) => at(p, -1)), ...right.reverse().map((p) => at(p, 1))]
}

// Umriss des Kerns samt Enden in den Kernmarken
export function coreOutline(w: Workpiece): Pt[] {
  const top = -(heightOf(w.upper) + w.mark)
  const bottom = heightOf(w.lower) + w.mark
  const [a, r] = [MOLD.axis, w.core]
  const end = r - TAPER / 2
  return [
    { x: a - end, y: top },
    { x: a - r, y: -heightOf(w.upper) },
    { x: a - r, y: heightOf(w.lower) },
    { x: a - end, y: bottom },
    { x: a + end, y: bottom },
    { x: a + r, y: heightOf(w.lower) },
    { x: a + r, y: -heightOf(w.upper) },
    { x: a + end, y: top },
  ]
}

// Lage des Speisers: über dem Rand der obersten Stufe, die an der Teilungsebene liegt; er beginnt auf ihrer Oberseite
export const riserX = (w: Workpiece) => MOLD.axis + w.upper[0].r - TAPER - GATING.riserHalf - 0.5
export const riserFoot = (w: Workpiece) => -w.upper[0].h
// Der Lauf reicht vom Einguss bis an das Gussteil
export const runnerEnd = (w: Workpiece) => MOLD.axis - w.upper[0].r + 1

// ---------------------------------------------------------------- Die elf Schritte

export type SandStep = {
  readonly n: number
  // was in diesem Schritt geschieht
  readonly text: string
  // was man im Bild sieht (für Vorlesehilfen), ohne den Schritt zu nennen
  readonly seen: string
  // warum der Schritt an dieser Stelle steht (Erklärung und „Ablauf ansehen“)
  readonly why: string
}

export const SAND_STEPS: readonly SandStep[] = [
  {
    n: 1,
    text: 'Modellhälften, Kernkasten und Teile für Einguss und Speiser bereitlegen',
    seen: 'Zwei Modellhälften, ein offener Kernkasten und zwei Stäbe liegen auf dem Tisch.',
    why: 'Alles, was später eine Hohlform im Sand hinterlässt, muss vor dem Formen da sein.',
  },
  {
    n: 2,
    text: 'Kern im Kernkasten herstellen',
    seen: 'Sand rieselt in einen Kernkasten, daneben steht ein fertiger Sandkörper.',
    why: 'Der Kern braucht Zeit zum Aushärten, deshalb entsteht er früh, obwohl er erst spät in die Form kommt.',
  },
  {
    n: 3,
    text: 'Erste Modellhälfte in den Formkasten legen',
    seen: 'Eine Modellhälfte liegt mit der ebenen Seite auf einer Platte, um sie steht ein leerer Kasten.',
    why: 'Die ebene Seite des Modells liegt auf der Platte: Dort entsteht die Teilungsebene.',
  },
  {
    n: 4,
    text: 'Formsand in den ersten Kasten füllen',
    seen: 'Sand rieselt auf die Modellhälfte, der Kasten ist erst halb voll.',
    why: 'Der Sand muss das Modell überall umschließen, damit er dessen Form annimmt.',
  },
  {
    n: 5,
    text: 'Sand verdichten und glatt abziehen',
    seen: 'Der Kasten ist bis zum Rand voll, ein Stampfer drückt auf den Sand, eine Latte liegt auf dem Rand.',
    why: 'Nur verdichteter Sand hält seine Form, wenn später das Modell gezogen wird und die Schmelze kommt.',
  },
  {
    n: 6,
    text: 'Zweite Modellhälfte mit Teilen für Einguss und Speiser aufsetzen',
    seen: 'Der volle Kasten ist gewendet, darüber stehen ein leerer Kasten, eine Modellhälfte und zwei Stäbe.',
    why: 'Einguss und Speiser werden mit eingeformt. Dafür stehen ihre Teile schon da, bevor Sand in den zweiten Kasten kommt.',
  },
  {
    n: 7,
    text: 'Zweiten Kasten füllen und verdichten',
    seen: 'Beide Kästen sind voll Sand, die zwei Stäbe ragen oben heraus.',
    why: 'Auch die obere Hälfte wird verdichtet, sonst fiele der Sand beim Abheben heraus.',
  },
  {
    n: 8,
    text: 'Kästen trennen und das Modell herausziehen',
    seen: 'Zwei Kästen liegen offen nebeneinander, Pfeile zeigen von den Modellhälften nach oben.',
    why: 'Das Modell macht Platz für die Schmelze und für den Kern. Es ist danach wieder verwendbar.',
  },
  {
    n: 9,
    text: 'Kern in die Kernmarken einlegen',
    seen: 'Zwei Kästen mit leeren Hohlräumen liegen offen, ein Sandkörper senkt sich in einen davon.',
    why: 'Der Kern liegt dort, wo vorher das Modell war. Er kann also erst hinein, wenn das Modell draußen ist.',
  },
  {
    n: 10,
    text: 'Kästen schließen, Einguss und Speiser sind offen',
    seen: 'Beide Kästen stehen aufeinander, innen ein leerer Hohlraum mit einem Sandkörper in der Mitte.',
    why: 'Jetzt ist der Hohlraum ringsum geschlossen. Nur oben bleiben die beiden Öffnungen.',
  },
  {
    n: 11,
    text: 'Gießen',
    seen: 'Aus einer Pfanne läuft Schmelze in die geschlossene Form, der Hohlraum ist gefüllt.',
    why: 'Die Schmelze kommt zuletzt. Nach dem Erstarren wird die Sandform zerstört.',
  },
]

export const sandStep = (n: number) => SAND_STEPS[n - 1]

// Ids der Bilder (kon/figures.ts): ein Schritt, der ganze Ablauf zum Durchblättern, die Form mit Nummern
export const sandFigureId = (w: Workpiece, n: number) => `kon-sand:${w.id},${n}`
export const sandFlowId = (w: Workpiece) => `kon-ablauf:${w.id}`

// ---------------------------------------------------------------- Teile der geschlossenen Form

export type MoldPart = {
  readonly id: MoldPartId
  // Name mit Artikel („der Speiser“) und ohne
  readonly name: string
  readonly the: string
  // Aufgabe des Teils, als Satzende von „Welche Stelle …“
  readonly job: string
  readonly why: string
}
export type MoldPartId = 'einguss' | 'lauf' | 'speiser' | 'oberkasten' | 'unterkasten' | 'teilung' | 'kern' | 'kernmarke' | 'hohlraum' | 'formsand'

export const MOLD_PARTS: readonly MoldPart[] = [
  { id: 'einguss', name: 'Einguss', the: 'der Einguss', job: 'nimmt die Schmelze aus der Pfanne auf', why: 'Durch den Einguss läuft die Schmelze von oben in die Form.' },
  { id: 'lauf', name: 'Lauf mit Anschnitt', the: 'der Lauf mit dem Anschnitt', job: 'führt die Schmelze in der Teilungsebene zum Gussteil', why: 'Der Lauf verbindet den Einguss mit dem Hohlraum; seine Mündung am Gussteil heißt Anschnitt.' },
  { id: 'speiser', name: 'Speiser', the: 'der Speiser', job: 'liefert Schmelze nach, während das Gussteil beim Erstarren schrumpft', why: 'Der Speiser bleibt länger flüssig als das Gussteil und füllt nach, was beim Schrumpfen fehlt.' },
  { id: 'oberkasten', name: 'Oberkasten', the: 'der Oberkasten', job: 'hält den Sand der oberen Formhälfte', why: 'Der Oberkasten ist der Rahmen über der Teilungsebene. In ihm liegen auch Einguss und Speiser.' },
  { id: 'unterkasten', name: 'Unterkasten', the: 'der Unterkasten', job: 'hält den Sand der unteren Formhälfte', why: 'Der Unterkasten ist der Rahmen unter der Teilungsebene.' },
  { id: 'teilung', name: 'Teilungsebene', the: 'die Teilungsebene', job: 'trennt die Form, damit das Modell heraus und der Kern hinein kann', why: 'An der Teilungsebene liegen die beiden Kästen aufeinander.' },
  { id: 'kern', name: 'Kern', the: 'der Kern', job: 'hält im Gussteil die Bohrung frei', why: 'Der Kern ist ein Sandkörper. Wo er steht, kommt keine Schmelze hin, dort bleibt das Gussteil hohl.' },
  { id: 'kernmarke', name: 'Kernmarke', the: 'die Kernmarke', job: 'lagert das Ende des Kerns im Sand', why: 'Die Kernmarke ist die Vertiefung im Formsand, in der der Kern steckt. Das Modell hat dafür eigene Ansätze.' },
  { id: 'hohlraum', name: 'Hohlraum für das Gussteil', the: 'der Hohlraum für das Gussteil', job: 'wird zum Gussteil, sobald die Schmelze darin erstarrt ist', why: 'Den Hohlraum hat das Modell im Sand hinterlassen.' },
  { id: 'formsand', name: 'Formsand', the: 'der Formsand', job: 'bildet die Außenseite des Gussteils ab und wird nach dem Guss zerstört', why: 'Der Formsand ist die eigentliche Form. Sie ist verloren, der Sand lässt sich aufbereiten.' },
]
export const moldPart = (id: MoldPartId) => MOLD_PARTS.find((p) => p.id === id)!

// Bild der geschlossenen Form mit Nummern: Maßstab und Ausschnitt in Bildpunkten
export const MOLD_VIEW = { width: 340, height: 246, scale: 2, left: 42, parting: 122 } as const

export type MoldMark = {
  readonly part: MoldPartId
  // Lage der Nummer und (wenn sie neben ihrer Stelle steht) Punkt, auf den ihre Linie zeigt, in Bildpunkten
  readonly x: number
  readonly y: number
  readonly to?: Pt
}

// Lagen der Nummern: feste Plätze, die für jedes Werkstück passen (Test prüft Abstände und dass jede Linie im richtigen Teil endet)
export function moldMarks(w: Workpiece, mirrored: boolean): MoldMark[] {
  const low = heightOf(w.lower)
  const right = MOLD.axis + w.lower[0].r
  const places: readonly { part: MoldPartId; at: Pt; to?: Pt }[] = [
    { part: 'einguss', at: { x: GATING.sprueX, y: -MOLD.cope - 10 }, to: { x: GATING.sprueX, y: -MOLD.cope + 6 } },
    { part: 'speiser', at: { x: riserX(w), y: -MOLD.cope - 10 }, to: { x: riserX(w), y: -MOLD.cope + 6 } },
    { part: 'oberkasten', at: { x: MOLD.width + 16, y: -29 }, to: { x: MOLD.width + MOLD.wall / 2, y: -29 } },
    { part: 'teilung', at: { x: MOLD.width + 16, y: 0 }, to: { x: MOLD.width + MOLD.wall, y: 0 } },
    { part: 'unterkasten', at: { x: MOLD.width + 16, y: 29 }, to: { x: MOLD.width + MOLD.wall / 2, y: 29 } },
    { part: 'lauf', at: { x: 16, y: 20 }, to: { x: 24, y: -2.5 } },
    { part: 'kern', at: { x: MOLD.axis, y: 0 } },
    { part: 'kernmarke', at: { x: MOLD.axis, y: MOLD.drag + 11 }, to: { x: MOLD.axis, y: low + w.mark } },
    { part: 'hohlraum', at: { x: 105, y: 27 }, to: { x: right - 5, y: Math.min(3.5, w.lower[0].h / 2) } },
    { part: 'formsand', at: { x: 30, y: -27 } },
  ]
  return places.map(({ part, at, to }) => ({ part, ...moldPoint(at, mirrored), ...(to ? { to: moldPoint(to, mirrored) } : {}) }))
}

// Punkt der Form in Bildpunkten (gespiegelt: Einguss rechts)
export function moldPoint(p: Pt, mirrored: boolean): Pt {
  const x = mirrored ? MOLD.width - p.x : p.x
  // gespiegelt rückt die Form nach rechts, damit die Nummern der Kästen links Platz haben
  const left = mirrored ? MOLD_VIEW.width - MOLD_VIEW.left - MOLD.width * MOLD_VIEW.scale : MOLD_VIEW.left
  return { x: left + x * MOLD_VIEW.scale, y: MOLD_VIEW.parting + p.y * MOLD_VIEW.scale }
}

// ---------------------------------------------------------------- Kerne aushärten

export type CoreMethodId = 'cold' | 'hot' | 'kalt'
export type CoreMethod = {
  readonly id: CoreMethodId
  readonly name: string
  // Wodurch der Kern hart wird
  readonly cure: string
  readonly seen: string
  readonly why: string
}

// Drei Verfahren und ihre Aushärtung. Quellen der Prüfung am 28.12.2026: DBU-Abschlussbericht AZ 31326 (Cold-Box: Amin als Gas im
// Kernwerkzeug, Raumtemperatur), Patent DE3600956 (heiße Kernform gegen Gas ohne Erhitzen), Montanuniversität Leoben (Kaltharz als
// eigene Gruppe selbsthärtender Binder).
export const CORE_METHODS: readonly CoreMethod[] = [
  {
    id: 'cold',
    name: 'Cold-Box-Verfahren',
    cure: 'Ein Katalysator strömt als feiner Nebel oder Gas durch den Sand im Kernkasten',
    seen: 'Aus einer Haube strömt Nebel durch den Sand im Kernkasten.',
    why: 'Der Kernkasten bleibt kalt. Erst der Katalysator, der als Nebel oder Gas durch den Sand strömt, lässt den Binder hart werden.',
  },
  {
    id: 'hot',
    name: 'Hot-Box-Verfahren',
    cure: 'Die Wärme des beheizten Kernkastens härtet den Binder',
    seen: 'Der Kernkasten wird beheizt, Wärme strömt in den Sand.',
    why: 'Der Kernkasten ist beheizt. Die Wärme dringt in den Sand und lässt den Binder hart werden.',
  },
  {
    id: 'kalt',
    name: 'Kalt-Harz-Verfahren',
    cure: 'Harz und Härter im Sand reagieren von selbst bei Raumtemperatur',
    seen: 'Harz und Härter werden in den Sand gemischt, dann steht der Kernkasten einfach da, daneben eine Uhr.',
    why: 'Harz und Härter stecken schon im Sand. Sie reagieren bei Raumtemperatur miteinander, man muss nur warten.',
  },
]
export const coreMethod = (id: CoreMethodId) => CORE_METHODS.find((m) => m.id === id)!
