import type { Explanation } from '../quiz/types.ts'

// Einteilung des Umformens, kalt und warm, Walzarten (M15 Schritt 8, Vorlesung FV-Um 4–7; Stoff docs/konstruktion/konstruktion-teil2.md
// Abschnitt 3). Walzarten geprüft am 31.12.2026: Längs-, Quer- und Schrägwalzen unterscheiden sich darin, wie sich das Walzgut bewegt
// (de.industryarena.com/wiki „Walzen (Fertigungsverfahren)“). Der Drehsinn folgt daraus: Soll das Walzgut durch den Spalt laufen, müssen sich beide Walzen
// gegeneinander drehen; soll es sich um sich selbst drehen, müssen sie sich im selben Sinn drehen.

const e = (detailed: string, short: string): Explanation => ({ detailed, short })

// ---------------------------------------------------------------- Einteilung nach der Spannung

export type Stress = 'druck' | 'zugdruck' | 'zug' | 'biegung' | 'schub'
export type StressGroup = { readonly id: Stress; readonly name: string; readonly does: string; readonly test: Explanation }
// test: Rückfrage, wenn jemand diese Gruppe zu Unrecht wählt; nennt nie die richtige
export const STRESSES: readonly StressGroup[] = [
  { id: 'druck', name: 'Druck', does: 'Der Werkstoff wird vor allem zusammengedrückt', test: e('Hier müsste das Werkzeug den Werkstoff vor allem zusammendrücken. Was macht es mit ihm wirklich?', 'Wird der Werkstoff hier vor allem zusammengedrückt?') },
  { id: 'zugdruck', name: 'Zug und Druck zugleich', does: 'In einer Richtung wird gezogen, quer dazu drückt es den Werkstoff zusammen', test: e('Hier müssten an derselben Stelle zwei Dinge zugleich passieren: ziehen und quer dazu drücken. Findest du beides?', 'Findest du beides an derselben Stelle?') },
  { id: 'zug', name: 'Zug', does: 'Der Werkstoff wird nur gedehnt und dabei dünner', test: e('Hier dürfte der Werkstoff nur gedehnt werden. Prüf, ob ihn auch etwas staucht oder dreht.', 'Wird der Werkstoff hier wirklich nur gedehnt?') },
  { id: 'biegung', name: 'Biegung', does: 'Der Werkstoff wird gebogen, außen gedehnt und innen gestaucht', test: e('Hier müsste eine Biegekante oder ein Bogen entstehen. Siehst du eine?', 'Entsteht hier ein Bogen?') },
  { id: 'schub', name: 'Schub', does: 'Benachbarte Schichten verdrehen oder verschieben sich gegeneinander', test: e('Hier müssten Schichten aneinander entlanggleiten, wie Karten in einem Stapel. Geschieht das hier?', 'Gleiten hier Schichten aneinander entlang?') },
]
export const stressGroup = (id: Stress) => STRESSES.find((s) => s.id === id)!

export type Shape = 'massiv' | 'blech'
export const SHAPES: Readonly<Record<Shape, { readonly name: string; readonly means: string; readonly test: Explanation }>> = {
  massiv: { name: 'Massivumformung', means: 'Der Rohling ist ein kompaktes Stück, seine Dicke ändert sich stark', test: e('Bei der Massivumformung ist der Rohling ein kompaktes Stück, etwa ein Block oder ein Stück Rundstahl. Womit beginnt man hier?', 'Ist der Rohling hier ein kompaktes Stück?') },
  blech: { name: 'Blechumformung', means: 'Der Rohling ist flach, seine Dicke soll etwa bleiben', test: e('Bei der Blechumformung ist schon der Rohling flach. Womit beginnt man hier?', 'Ist der Rohling hier schon flach?') },
}

// shape null: beides ist üblich oder umstritten, wird nicht gefragt (Walzen von Blech zählt fachlich zur Massivumformung)
export type FormingProcess = { readonly id: string; readonly name: string; readonly stress: Stress; readonly shape: Shape | null; readonly does: string; readonly hard?: true }
export const FORMING: readonly FormingProcess[] = [
  { id: 'walzen', name: 'Walzen', stress: 'druck', shape: null, does: 'Zwei Walzen drücken den Werkstoff im Spalt dünner' },
  { id: 'schmieden', name: 'Schmieden', stress: 'druck', shape: 'massiv', does: 'Hammer oder Presse drücken ein kompaktes Stück in Form' },
  { id: 'stauchen', name: 'Stauchen', stress: 'druck', shape: 'massiv', does: 'Zwei Platten drücken ein Stück Rundstahl niedriger und dicker' },
  { id: 'fliesspressen', name: 'Fließpressen', stress: 'druck', shape: 'massiv', does: 'Ein Stempel drückt ein kompaktes Stück durch eine Öffnung, bis ein Bolzen oder Napf entsteht' },
  { id: 'strangpressen', name: 'Strangpressen', stress: 'druck', shape: 'massiv', does: 'Ein Stempel drückt einen Block durch eine Öffnung zu einem langen Profil' },
  { id: 'gewindewalzen', name: 'Gewindewalzen', stress: 'druck', shape: 'massiv', does: 'Zwei Rollen drücken das Gewinde in einen Bolzen' },
  { id: 'tiefziehen', name: 'Tiefziehen', stress: 'zugdruck', shape: 'blech', does: 'Ein Stempel zieht ein flaches Blech zum Napf, am Rand wird es dabei ringsum zusammengedrückt', hard: true },
  { id: 'drahtziehen', name: 'Drahtziehen', stress: 'zugdruck', shape: 'massiv', does: 'Vorn wird am Draht gezogen, der Ziehring drückt ihn ringsum zusammen', hard: true },
  { id: 'druecken', name: 'Drücken', stress: 'zugdruck', shape: 'blech', does: 'Eine Rolle legt ein kreisendes Blech Stück für Stück an eine Form an', hard: true },
  { id: 'kragenziehen', name: 'Kragenziehen', stress: 'zugdruck', shape: 'blech', does: 'Ein Stempel stellt den Rand eines Lochs im Blech zu einem Kragen auf', hard: true },
  { id: 'streckziehen', name: 'Streckziehen', stress: 'zug', shape: 'blech', does: 'Das Blech wird am Rand festgehalten und über eine Form gespannt, es wird nur gedehnt', hard: true },
  { id: 'abkanten', name: 'Abkanten', stress: 'biegung', shape: 'blech', does: 'Ein flaches Blech bekommt eine Biegekante' },
  { id: 'rohrbiegen', name: 'Rohrbiegen', stress: 'biegung', shape: null, does: 'Ein gerades Rohr wird zum Bogen' },
  { id: 'verdrehen', name: 'Verdrehen', stress: 'schub', shape: null, does: 'Ein Stab wird an beiden Enden gegeneinander verdreht' },
]
export const formingProcess = (id: string) => FORMING.find((p) => p.id === id)!
export const processLine = (p: FormingProcess) => `${p.name}: ${p.does}`

// ---------------------------------------------------------------- kalt und warm

export type Heat = 'kalt' | 'warm'
export const HEATS: Readonly<Record<Heat, { readonly name: string; readonly start: string }>> = {
  kalt: { name: 'Kaltumformen', start: 'Der Rohling hat Raumtemperatur' },
  warm: { name: 'Warmumformen', start: 'Der Rohling wird vorher erwärmt' },
}
// text: Merkmal; mis: Denkfehler, wenn man es der anderen Seite zuordnet
export type HeatFeature = { readonly id: string; readonly heat: Heat; readonly text: string; readonly mis: string; readonly why: string }
export const HEAT_FEATURES: readonly HeatFeature[] = [
  { id: 'raum', heat: 'kalt', text: 'Der Rohling kommt mit Raumtemperatur ins Werkzeug', mis: 'kon-mis-um-gekuehlt', why: 'Kalt heißt hier nur: nicht vorgewärmt' },
  { id: 'fester', heat: 'kalt', text: 'Das Teil wird durch das Umformen deutlich fester', mis: 'kon-mis-um-verfestigung', why: 'Die Verfestigung bleibt im Teil' },
  { id: 'genau', heat: 'kalt', text: 'Die Maße werden genau und die Oberfläche glatt', mis: 'kon-mis-um-genau', why: 'Es entsteht kein Zunder, und nichts schwindet beim Abkühlen' },
  { id: 'gluehen', heat: 'kalt', text: 'Bei großer Formänderung muss man zwischendurch glühen', mis: 'kon-mis-um-gluehen', why: 'Der Werkstoff wird mit jeder Stufe härter und risse irgendwann' },
  { id: 'kraft', heat: 'kalt', text: 'Die Presse braucht für dieselbe Form viel Kraft', mis: 'kon-mis-um-kraft', why: 'Bei Raumtemperatur leistet der Werkstoff viel Widerstand' },
  { id: 'vorwaermen', heat: 'warm', text: 'Der Rohling kommt aus dem Ofen', mis: 'kon-mis-um-gekuehlt', why: 'Vorgewärmt heißt warm umgeformt' },
  { id: 'leicht', heat: 'warm', text: 'Schon eine kleine Kraft verformt den Rohling stark', mis: 'kon-mis-um-kraft', why: 'Heißer Werkstoff ist weich' },
  { id: 'zunder', heat: 'warm', text: 'Auf der Oberfläche bildet sich Zunder', mis: 'kon-mis-um-genau', why: 'Heißer Stahl reagiert mit der Luft' },
  { id: 'schwinden', heat: 'warm', text: 'Das fertige Teil wird beim Abkühlen noch etwas kleiner', mis: 'kon-mis-um-genau', why: 'Heißer Werkstoff schwindet beim Abkühlen' },
  { id: 'gleich', heat: 'warm', text: 'Die Festigkeit ist nachher kaum höher als vorher', mis: 'kon-mis-um-verfestigung', why: 'In der Hitze baut sich die Verfestigung gleich wieder ab' },
  { id: 'gross', heat: 'warm', text: 'Eine sehr große Formänderung gelingt ohne Glühpause', mis: 'kon-mis-um-gluehen', why: 'Der heiße Werkstoff wird beim Umformen nicht hart' },
]
export const heatFeature = (id: string) => HEAT_FEATURES.find((x) => x.id === id)!

// Teile, bei denen eine Seite klar gewinnt; reason: Merkmal, das entscheidet
export type HeatCase = { readonly id: string; readonly name: string; readonly text: string; readonly heat: Heat; readonly reason: string; readonly price: string }
export const HEAT_CASES: readonly HeatCase[] = [
  { id: 'schraube', name: 'Schrauben', text: 'Kleine Schrauben sollen in Millionen Stück entstehen. Sie sollen ohne Nacharbeit genau und durch das Umformen selbst fester werden.', heat: 'kalt', reason: 'fester', price: 'kraft' },
  { id: 'tuer', name: 'Autotür', text: 'Das Blech einer Autotür wird nach dem Umformen lackiert. Man soll keine Unebenheit sehen.', heat: 'kalt', reason: 'genau', price: 'kraft' },
  { id: 'band', name: 'Stahlband', text: 'Ein Stahlband ist 2 mm dick und soll auf 1,2 mm gewalzt werden, blank und genau im Maß.', heat: 'kalt', reason: 'genau', price: 'kraft' },
  { id: 'draht', name: 'Federdraht', text: 'Ein Draht soll dünner und dabei viel fester werden, damit man Federn daraus wickeln kann.', heat: 'kalt', reason: 'fester', price: 'gluehen' },
  { id: 'dose', name: 'Getränkedose', text: 'Aus dünnem Aluminiumblech soll eine Dose mit blanker, glatter Wand entstehen.', heat: 'kalt', reason: 'genau', price: 'kraft' },
  { id: 'huelse', name: 'Zündkerzengehäuse', text: 'Kleine Gehäuse aus Stahl sollen genau im Maß aus der Presse fallen und kaum noch gespant werden.', heat: 'kalt', reason: 'genau', price: 'kraft' },
  { id: 'bramme', name: 'Stahlplatte', text: 'Ein gegossener Stahlblock ist 250 mm dick und soll zu einer 12 mm dicken Platte werden.', heat: 'warm', reason: 'gross', price: 'zunder' },
  { id: 'kurbel', name: 'Kurbelwelle', text: 'Die Kurbelwelle eines Lkw entsteht aus einem dicken Stück Rundstahl. Die Lagerstellen werden danach gedreht und geschliffen.', heat: 'warm', reason: 'leicht', price: 'schwinden' },
  { id: 'haken', name: 'Kranhaken', text: 'Ein schwerer Kranhaken wird aus einem Stahlblock geformt. Auf eine glatte Oberfläche kommt es nicht an.', heat: 'warm', reason: 'leicht', price: 'zunder' },
  { id: 'schiene', name: 'Bahnschiene', text: 'Aus einem dicken Stahlblock soll eine lange Bahnschiene gewalzt werden.', heat: 'warm', reason: 'gross', price: 'zunder' },
  { id: 'flansch', name: 'großer Flansch', text: 'Ein Flansch mit 600 mm Durchmesser wird aus einem hohen Stahlblock gestaucht. Alle Flächen werden danach gedreht.', heat: 'warm', reason: 'gross', price: 'schwinden' },
  { id: 'traeger', name: 'Stahlträger', text: 'Träger für eine Halle sollen aus einem dicken Block in die Form eines I kommen. Die Walzkraft soll klein bleiben.', heat: 'warm', reason: 'leicht', price: 'zunder' },
]

// ---------------------------------------------------------------- Walzarten

export type RollId = 'laengs' | 'quer' | 'schraeg'
export type Rolling = {
  readonly id: RollId
  readonly name: string
  // Bewegung des Walzguts (Satzteil) und Drehsinn der beiden Walzen
  readonly move: string
  readonly sense: 'gegen' | 'gleich'
  // was man im Bild sieht, ohne Namen
  readonly seen: string
  readonly products: readonly { readonly id: string; readonly name: string; readonly why: string }[]
  readonly test: Explanation
}
export const ROLLINGS: readonly Rolling[] = [
  {
    id: 'laengs', name: 'Längswalzen', move: 'Das Walzgut läuft gerade durch den Spalt und dreht sich nicht', sense: 'gegen',
    seen: 'Zwei Walzen übereinander, dazwischen läuft ein Streifen gerade hindurch und ist danach dünner.',
    products: [
      { id: 'blech', name: 'Blech', why: 'Es läuft gerade durch den Spalt und wird dünner' },
      { id: 'traeger', name: 'I-Träger', why: 'Er läuft gerade durch Walzen, in die sein Profil eingedreht ist' },
      { id: 'schiene', name: 'Bahnschiene', why: 'Sie läuft gerade durch Walzen, in die ihr Profil eingedreht ist' },
      { id: 'stab', name: 'Flachstab', why: 'Er läuft gerade durch den Spalt und wird länger' },
    ],
    test: e('Dabei müsste das Werkstück gerade durch den Spalt laufen, ohne sich zu drehen. Passt das hier?', 'Läuft das Werkstück hier gerade durch, ohne sich zu drehen?'),
  },
  {
    id: 'quer', name: 'Querwalzen', move: 'Das Walzgut dreht sich um seine eigene Achse und bleibt an seinem Platz', sense: 'gleich',
    seen: 'Zwei Walzen, dazwischen ein rundes Werkstück, das sich dreht und an seinem Platz bleibt.',
    products: [
      { id: 'gewinde', name: 'Gewinde einer Schraube', why: 'Die Schraube dreht sich zwischen den Rollen und bleibt an ihrem Platz' },
      { id: 'ring', name: 'nahtloser Ring', why: 'Der Ring dreht sich um seine Achse und wird dabei dünner und größer' },
      { id: 'absatz', name: 'Welle mit Absätzen', why: 'Die Welle dreht sich an ihrem Platz, die Walzen drücken die Absätze ein' },
    ],
    test: e('Dabei müsste sich das Werkstück an seinem Platz um sich selbst drehen. Passt das hier?', 'Dreht sich das Werkstück hier an seinem Platz?'),
  },
  {
    id: 'schraeg', name: 'Schrägwalzen', move: 'Das Walzgut dreht sich um seine Achse und wandert dabei weiter', sense: 'gleich',
    seen: 'Zwei gegeneinander gekippte Walzen, dazwischen ein rundes Werkstück, das sich dreht und dabei weiterwandert.',
    products: [
      { id: 'rohr', name: 'nahtloses Rohr', why: 'Der volle Block dreht sich, wandert weiter und wird dabei über einem Dorn hohl' },
      { id: 'hohlblock', name: 'dickwandiger Hohlkörper für ein Rohr', why: 'Schräg gestellte Walzen drehen den Block und schieben ihn über einen Dorn' },
    ],
    test: e('Dabei müsste sich das Werkstück drehen und zugleich weiterwandern. Passt das hier?', 'Dreht sich das Werkstück hier und wandert zugleich weiter?'),
  },
]
export const rolling = (id: string) => ROLLINGS.find((r) => r.id === id)
// Denkfehler, wenn man right für chosen hält
export const rollMixup = (right: RollId, chosen: RollId): string => (right === 'schraeg' || chosen === 'schraeg' ? 'kon-mis-um-schraeg' : 'kon-mis-um-quer')
