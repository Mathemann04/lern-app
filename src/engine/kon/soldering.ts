import type { Explanation } from '../quiz/types.ts'

// Stoff „Löten“ (M15 Schritt 6, Vorlesung FGK-V 273–285, Buch 5.6): Lötarten nach der Temperatur, bei der das Lot ganz flüssig ist, Lote mit
// Schmelzbereich, Lot wählen, Löten oder Schweißen, Lötspalt, Überlappung, Fehler beim Löten. Kleben kommt mit Schritt 14.
// Grenzen und Schmelzbereiche geprüft am 30.12.2026 an frei zugänglichen Nachschlagewerken (chemie.de „Hartlöten“, „Lot“; Wikipedia „Lot
// (Metall)“); in der App stehen die Temperaturen als gerundete Beispielwerte.

// ---------------------------------------------------------------- Lötarten

export type SolderKind = 'weich' | 'hart' | 'hoch'
export const SOFT_LIMIT = 450
export const HIGH_LIMIT = 900
export const KIND_NAMES: Readonly<Record<SolderKind, string>> = { weich: 'Weichlöten', hart: 'Hartlöten', hoch: 'Hochtemperaturlöten' }
export const kindOf = (liquidus: number): SolderKind => (liquidus <= SOFT_LIMIT ? 'weich' : liquidus <= HIGH_LIMIT ? 'hart' : 'hoch')

// Lot: beginnt bei solidus zu schmelzen, ist ab liquidus ganz flüssig (°C)
export type Solder = { readonly id: string; readonly name: string; readonly solidus: number; readonly liquidus: number }
export const SOLDERS: readonly Solder[] = [
  { id: 'zinn', name: 'Zinnlot', solidus: 185, liquidus: 215 },
  { id: 'blei', name: 'Bleilot', solidus: 280, liquidus: 305 },
  { id: 'zink', name: 'Zinklot', solidus: 380, liquidus: 390 },
  { id: 'alu', name: 'Aluminiumlot', solidus: 575, liquidus: 585 },
  { id: 'silber', name: 'Silberlot', solidus: 640, liquidus: 690 },
  { id: 'phosphor', name: 'Kupfer-Phosphor-Lot', solidus: 710, liquidus: 800 },
  { id: 'messing', name: 'Messinglot', solidus: 875, liquidus: 895 },
  { id: 'nickel', name: 'Nickellot', solidus: 970, liquidus: 1000 },
]
export const solderById = (id: string) => SOLDERS.find((s) => s.id === id)!

// ---------------------------------------------------------------- Lot wählen

// Werkstoff des Bauteils und die Temperatur, ab der er zu schmelzen beginnt (gerundet)
export const BASE_METALS = [
  // fits: Lote, die zu diesem Werkstoff auch sonst passen (nur sie sind je die richtige Wahl)
  { id: 'messing', name: 'Messing', melts: 900, fits: ['zinn', 'blei', 'silber', 'phosphor'] },
  { id: 'alu', name: 'Aluminium', melts: 640, fits: ['zink', 'alu'] },
  { id: 'kupfer', name: 'Kupfer', melts: 1085, fits: ['zinn', 'blei', 'silber', 'phosphor'] },
  { id: 'guss', name: 'Gusseisen', melts: 1150, fits: ['silber', 'messing', 'nickel'] },
  { id: 'stahl', name: 'Stahl', melts: 1450, fits: ['zinn', 'blei', 'silber', 'messing', 'nickel'] },
] as const
export type BaseMetal = (typeof BASE_METALS)[number]
// so weit müssen die Temperaturen auseinanderliegen (steht in jeder Aufgabe)
export const MARGIN = 50
export type Fit = 'passt' | 'weich' | 'bauteil'
// Lot bleibt im Betrieb fest und ist flüssig, bevor das Bauteil schmilzt
export const fitOf = (s: Solder, base: BaseMetal, service: number): Fit => (s.liquidus + MARGIN > base.melts ? 'bauteil' : s.solidus - MARGIN < service ? 'weich' : 'passt')

// ---------------------------------------------------------------- Löten oder Schweißen

export type Join = 'loeten' | 'schweissen'
export type JoinReason = 'l-werkstoffe' | 'l-verzug' | 'l-duenn' | 's-hitze' | 's-kraft' | 'l-schmilzt' | 'l-hitze' | 's-zusatz' | 's-verzug' | 's-werkstoff'
type ReasonSpec = { readonly id: JoinReason; readonly join: Join; readonly text: string; readonly mis: string; readonly why: Explanation }
const same = (text: string): Explanation => ({ detailed: text, short: text })
// l-…, s-…: Begründungen; die letzten fünf stimmen nie
export const JOIN_REASONS: readonly ReasonSpec[] = [
  { id: 'l-werkstoffe', join: 'loeten', text: 'Löten: Das Lot verbindet auch verschiedene Werkstoffe', mis: 'kon-mis-lo-werkstoff', why: same('Allgemein stimmt das, aber hier sind beide Teile aus demselben Werkstoff. Welche Angabe der Aufgabe ist die wichtigste?') },
  { id: 'l-verzug', join: 'loeten', text: 'Löten: Das Teil verzieht sich dabei nur wenig', mis: 'kon-mis-lo-hitze', why: same('Das stimmt zwar, hilft hier aber nicht. Was hält die Verbindung im Betrieb aus?') },
  { id: 'l-duenn', join: 'loeten', text: 'Löten: Die dünnen Wände schmelzen dabei nicht', mis: 'kon-mis-lo-hitze', why: same('Auf dünne Wände kommt es hier nicht an. Welche Angabe der Aufgabe ist die wichtigste?') },
  { id: 's-hitze', join: 'schweissen', text: 'Schweißen: Ein Lot würde im Betrieb weich', mis: 'kon-mis-lo-hitze', why: same('So heiß wird es hier im Betrieb nicht. Welche Angabe der Aufgabe ist die wichtigste?') },
  { id: 's-kraft', join: 'schweissen', text: 'Schweißen: Die Naht trägt fast so viel wie das Blech', mis: 'kon-mis-lo-verzug', why: same('Große Kräfte gibt es hier nicht. Was würde beim Schweißen mit dem Teil geschehen?') },
  { id: 'l-schmilzt', join: 'loeten', text: 'Löten: Dabei verschmelzen die Bauteile miteinander', mis: 'kon-mis-lo-schmilzt', why: { detailed: 'Beim Löten bleibt das Bauteil fest. Nur der Zusatz wird flüssig.', short: 'Beim Löten bleibt das Bauteil fest.' } },
  { id: 'l-hitze', join: 'loeten', text: 'Löten: Eine Lötstelle hält jede Hitze aus', mis: 'kon-mis-lo-hitze', why: { detailed: 'Was beim Löten flüssig wurde, wird bei dieser Temperatur wieder flüssig.', short: 'Heiß genug wird jedes Lot wieder flüssig.' } },
  { id: 's-zusatz', join: 'schweissen', text: 'Schweißen: Dabei bleibt das Bauteil selbst fest', mis: 'kon-mis-lo-schmilzt', why: { detailed: 'Beim Schmelzschweißen schmilzt das Bauteil an der Naht mit auf.', short: 'An der Naht schmilzt das Bauteil mit.' } },
  { id: 's-verzug', join: 'schweissen', text: 'Schweißen: Dabei bleibt das Teil genau gerade', mis: 'kon-mis-lo-verzug', why: { detailed: 'Die Naht zieht sich beim Abkühlen zusammen und verbiegt das Teil. Das ist gerade ein Nachteil des Schweißens.', short: 'Die Naht zieht sich beim Abkühlen zusammen.' } },
  { id: 's-werkstoff', join: 'schweissen', text: 'Schweißen: So verbindet man verschiedene Werkstoffe am leichtesten', mis: 'kon-mis-lo-werkstoff', why: { detailed: 'Zwei verschiedene Werkstoffe schmelzen bei verschiedenen Temperaturen und vertragen sich in der Schmelze oft nicht.', short: 'Verschiedene Werkstoffe vertragen sich in der Schmelze oft nicht.' } },
]
export const joinReason = (id: JoinReason) => JOIN_REASONS.find((r) => r.id === id)!

export type JoinCase = {
  readonly id: string
  readonly text: string
  readonly right: JoinReason
  readonly wrong: readonly JoinReason[]
  // geänderte Bedingung und die neue Wahl; steht dort dieselbe Begründung, bleibt es dabei
  readonly twist: { readonly text: string; readonly right: JoinReason; readonly wrong: readonly JoinReason[] }
}
export const JOIN_CASES: readonly JoinCase[] = [
  { id: 'armatur', text: 'Ein Kupferrohr soll dicht an einen Wasserhahn aus Messing.', right: 'l-werkstoffe', wrong: ['s-werkstoff', 's-hitze', 'l-schmilzt', 's-verzug'], twist: { text: 'Statt Messing und Kupfer sind jetzt beide Teile dicker Baustahl, und die Verbindung muss große Kräfte tragen.', right: 's-kraft', wrong: ['l-werkstoffe', 'l-schmilzt', 's-zusatz', 'l-hitze'] } },
  { id: 'hartmetall', text: 'Ein Plättchen aus Hartmetall soll auf einen Bohrer aus Stahl.', right: 'l-werkstoffe', wrong: ['s-werkstoff', 'l-schmilzt', 's-zusatz', 's-verzug'], twist: { text: 'Statt des Plättchens kommt ein dicker Schaft aus demselben Stahl daran, der große Kräfte überträgt.', right: 's-kraft', wrong: ['l-werkstoffe', 's-zusatz', 'l-hitze', 'l-schmilzt'] } },
  { id: 'messgeraet', text: 'Das Gehäuse eines Messgeräts aus Messing ist fertig bearbeitet und muss auf Hundertstel genau bleiben.', right: 'l-verzug', wrong: ['s-verzug', 's-hitze', 'l-schmilzt', 's-zusatz'], twist: { text: 'Das Gehäuse sitzt jetzt neben einem Brenner und wird im Betrieb heißer als jedes Lot, das infrage kommt.', right: 's-hitze', wrong: ['l-hitze', 'l-verzug', 's-verzug', 's-zusatz'] } },
  { id: 'ofentuer', text: 'Der Stahlrahmen einer Ofentür wird im Betrieb ständig glühend heiß.', right: 's-hitze', wrong: ['l-hitze', 'l-verzug', 's-verzug', 's-zusatz'], twist: { text: 'Der Rahmen bleibt jetzt immer kalt, ist aber fertig geschliffen und darf sich nicht verziehen.', right: 'l-verzug', wrong: ['s-hitze', 's-verzug', 'l-schmilzt', 's-zusatz'] } },
  { id: 'kran', text: 'Der Ausleger eines Krans besteht aus dickem Baustahl und trägt schwere Lasten.', right: 's-kraft', wrong: ['l-schmilzt', 's-zusatz', 'l-hitze', 's-verzug'], twist: { text: 'Am Ausleger soll jetzt nur ein kleines Schild aus Kupfer befestigt werden, ohne Last.', right: 'l-werkstoffe', wrong: ['s-kraft', 's-werkstoff', 'l-schmilzt', 's-verzug'] } },
  { id: 'kontakt', text: 'Ein feiner Draht aus Kupfer kommt auf das dünne Blech eines Steckers. Beides ist dünner als ein halber Millimeter.', right: 'l-duenn', wrong: ['s-zusatz', 's-hitze', 'l-schmilzt', 's-verzug'], twist: { text: 'Der Stecker sitzt jetzt direkt am Auspuff und wird heißer als jedes Lot, das infrage kommt.', right: 's-hitze', wrong: ['l-hitze', 'l-duenn', 's-zusatz', 's-verzug'] } },
  { id: 'gestell', text: 'Das Gestell einer Presse wird aus dicken Stahlplatten gebaut und muss hohe Kräfte aushalten.', right: 's-kraft', wrong: ['l-schmilzt', 's-verzug', 'l-hitze', 's-zusatz'], twist: { text: 'In das fertig bearbeitete Gestell kommt eine kleine Führung aus Bronze, die nichts tragen muss.', right: 'l-werkstoffe', wrong: ['s-kraft', 's-werkstoff', 'l-schmilzt', 's-zusatz'] } },
  { id: 'kuehler', text: 'In einem Kühler sitzen hauchdünne Bleche dicht an dicht auf Rohren aus demselben Kupfer.', right: 'l-duenn', wrong: ['s-zusatz', 's-hitze', 'l-schmilzt', 's-verzug'], twist: { text: 'Die Bleche sind jetzt fingerdick und müssen eine Maschine tragen.', right: 's-kraft', wrong: ['l-duenn', 'l-schmilzt', 's-zusatz', 'l-hitze'] } },
  { id: 'abgas', text: 'Ein Rohr aus Stahl führt heiße Abgase direkt vom Motor weg.', right: 's-hitze', wrong: ['l-hitze', 'l-verzug', 's-zusatz', 's-verzug'], twist: { text: 'Das Rohr führt jetzt kaltes Wasser und bekommt am Ende eine Armatur aus Messing.', right: 'l-werkstoffe', wrong: ['s-hitze', 's-werkstoff', 'l-schmilzt', 's-verzug'] } },
  { id: 'getriebe', text: 'Eine lange, dünne Welle ist fertig geschliffen. Ein kleiner Ring soll darauf befestigt werden, ohne dass sie krumm wird.', right: 'l-verzug', wrong: ['s-verzug', 's-hitze', 'l-schmilzt', 's-zusatz'], twist: { text: 'Die Welle ist jetzt noch roh und dick, wird erst danach bearbeitet und überträgt große Kräfte.', right: 's-kraft', wrong: ['l-verzug', 's-verzug', 's-zusatz', 'l-schmilzt'] } },
]

// Womit man danach rechnen muss
export const DRAWBACKS: Readonly<Record<Join, string>> = { loeten: 'Die Verbindung darf im Betrieb nicht zu heiß werden', schweissen: 'Das Teil verzieht sich und muss vielleicht gerichtet werden' }

// ---------------------------------------------------------------- Lötspalt

export type Gap = 'eng' | 'passend' | 'breit' | 'schief'
export const GAPS: readonly { readonly id: Gap; readonly name: string; readonly happens: string; readonly mis: string; readonly why: Explanation }[] = [
  { id: 'passend', name: 'Enger, gleichmäßiger Spalt', happens: 'Das Lot zieht sich von selbst bis ans Ende', mis: 'kon-mis-lo-eng', why: same('Schau, ob Flussmittel und Lot hier Platz haben und ob der Spalt noch saugt.') },
  { id: 'eng', name: 'Kein Spalt, die Teile sind eingepresst', happens: 'Flussmittel und Lot kommen nicht hinein', mis: 'kon-mis-lo-eng', why: { detailed: 'Ohne Platz kommt schon das Flussmittel nicht zwischen die Teile. Die Flächen bleiben unsauber, und das Lot haftet dort nicht.', short: 'Ohne Platz kommt das Flussmittel nicht zwischen die Teile.' } },
  { id: 'breit', name: 'Breiter Spalt', happens: 'Das Lot steigt nur ein kleines Stück hinein', mis: 'kon-mis-lo-breit', why: { detailed: 'Je breiter der Spalt, desto schwächer saugt er. Das Lot kommt hier kaum hinein oder läuft wieder heraus.', short: 'Ein breiter Spalt saugt kaum.' } },
  { id: 'schief', name: 'Spalt, der immer breiter wird', happens: 'Nur die enge Seite füllt sich', mis: 'kon-mis-lo-ungleich', why: { detailed: 'Das Lot zieht sich an die enge Seite. Was geschieht auf der anderen?', short: 'Das Lot zieht sich an die enge Seite.' } },
]
export const gapById = (id: string) => GAPS.find((g) => g.id === id)
// Teile, an denen der Spalt gezeichnet wird
export type GapShape = 'bolzen' | 'bleche'
export const GAP_SHAPES: readonly { readonly id: GapShape; readonly name: string }[] = [
  { id: 'bolzen', name: 'Ein Bolzen steckt in einer Bohrung' },
  { id: 'bleche', name: 'Zwei Bleche stehen überlappt nebeneinander' },
]

// Lötspalt zum Anfassen: Breite von 0 (eingepresst) bis 1 (sehr breit); wie weit füllt sich der Spalt? Nur die Richtung stimmt, keine Maße
export const GAP_PLAY = { min: 0, max: 20, start: 14 } as const
export function fillOf(step: number): number {
  if (step <= 1) return 0.06
  if (step <= 6) return 1
  return Math.max(0.12, Math.min(1, 6 / step) ** 1.6)
}
export const gapVerdict = (step: number): 'eng' | 'voll' | 'breit' => (step <= 1 ? 'eng' : fillOf(step) >= 1 ? 'voll' : 'breit')

// ---------------------------------------------------------------- Überlappung

// Beispielwerte: Tragkraft in kN zu vier Überlappungen, wächst immer langsamer; das Lot wächst mit der Länge
export const LAPS = [5, 10, 20, 40] as const
export function lapForces(full: number, reach: number): number[] {
  return LAPS.map((l) => Math.round(10 * full * (1 - Math.exp(-l / reach))) / 10)
}
// kleinste Überlappung, die die Kraft trägt (−1: keine)
export const smallestLap = (forces: readonly number[], need: number) => forces.findIndex((x) => x >= need)

// ---------------------------------------------------------------- Fehler nach dem Löten

export type SolderFault = {
  readonly id: string
  // was man sieht
  readonly seen: string
  readonly cause: string
  readonly remedy: string
  readonly mis: string
  readonly why: Explanation
  // Fehler, deren Ursache oder Abhilfe hier auch passen könnte: stehen nie zusammen zur Wahl
  readonly also: readonly string[]
}
export const SOLDER_FAULTS: readonly SolderFault[] = [
  { id: 'breit', seen: 'Das Lot ist nur ein kleines Stück in den Spalt gestiegen, obwohl genug davon da war. Der Rest ist leer und mit bloßem Auge gut zu sehen.', cause: 'Der Spalt ist zu breit', remedy: 'Die Bohrung enger machen', mis: 'kon-mis-lo-breit', why: { detailed: 'Von selbst zieht sich das Lot nur in enge Spalte. Was sagt die Beschreibung über den leeren Rest?', short: 'Wohin zieht sich Lot von selbst?' }, also: ['nut', 'schief'] },
  { id: 'eng', seen: 'Der Zapfen war stramm eingepresst. Das Lot liegt nur als Tropfen darauf, die Flächen darunter sind dunkel angelaufen.', cause: 'Flussmittel und Lot hatten keinen Platz', remedy: 'Etwas Spiel zwischen den Teilen vorsehen', mis: 'kon-mis-lo-eng', why: { detailed: 'Lies nach, wie die Teile vor dem Löten zusammengesteckt waren.', short: 'Wie waren die Teile zusammengesteckt?' }, also: ['luft'] },
  { id: 'luft', seen: 'Beim Erwärmen kam das Lot aus dem Sackloch wieder heraus, am Grund ist eine Blase.', cause: 'Die Luft unter dem Zapfen konnte nicht entweichen', remedy: 'Eine kleine Bohrung am Grund nach außen führen', mis: 'kon-mis-lo-luft', why: { detailed: 'Überlege, was vor dem Löten am Grund des Lochs war und was damit beim Erwärmen geschieht.', short: 'Was war vor dem Löten am Grund des Lochs?' }, also: ['eng'] },
  { id: 'nut', seen: 'Das Lot füllt den Spalt genau bis zu einer eingedrehten Rille. Dahinter ist kein Lot mehr.', cause: 'An der Rille reißt die Saugwirkung ab', remedy: 'Den Spalt ohne Rille durchlaufen lassen', mis: 'kon-mis-lo-nut', why: { detailed: 'Schau, an welcher Stelle das Lot stehen geblieben ist und was dort anders ist.', short: 'Was ist dort anders, wo das Lot stehen blieb?' }, also: ['breit', 'schief'] },
  { id: 'schief', seen: 'Links ist der Spalt voll Lot, rechts ist er leer. Rechts stehen die Bleche weiter auseinander.', cause: 'Der Spalt ist nicht überall gleich breit', remedy: 'Die Bleche parallel ausrichten', mis: 'kon-mis-lo-ungleich', why: { detailed: 'Vergleiche die gefüllte Seite mit der leeren. Worin unterscheiden sie sich?', short: 'Worin unterscheiden sich die beiden Seiten?' }, also: ['breit', 'nut'] },
  { id: 'rutsch', seen: 'Die Verbindung hält, aber die Hülse sitzt an jedem Teil an einer anderen Stelle der Welle.', cause: 'Nichts hat die Hülse beim Löten an ihrem Platz gehalten', remedy: 'An der Welle einen Absatz als Anschlag vorsehen', mis: 'kon-mis-lo-lage', why: { detailed: 'Das Lot hat hier gut gehalten. Falsch ist nur der Ort des Teils.', short: 'Falsch ist nur der Ort des Teils.' }, also: [] },
  { id: 'gerissen', seen: 'Zwei Bleche sind stumpf aneinandergelötet. Schon bei kleiner Last reißen sie genau an der Lötstelle ab.', cause: 'Die Fläche, an der das Lot hält, ist zu klein', remedy: 'Die Bleche überlappen lassen', mis: 'kon-mis-lo-stumpf', why: { detailed: 'Lies nach, wie die beiden Bleche zueinander liegen. Wie viel Lot trägt dabei?', short: 'Wie liegen die beiden Bleche zueinander?' }, also: [] },
  { id: 'heiss', seen: 'Neu war die Verbindung fest und dicht. Neben dem heißen Motor hat sie sich nach einer Stunde gelöst.', cause: 'Das Lot wird bei dieser Betriebstemperatur weich', remedy: 'Ein Lot mit höherem Schmelzbereich nehmen', mis: 'kon-mis-lo-hitze', why: { detailed: 'Am Anfang war alles in Ordnung. Was kam erst im Betrieb dazu?', short: 'Was kam erst im Betrieb dazu?' }, also: [] },
]
export const solderFaultById = (id: string) => SOLDER_FAULTS.find((x) => x.id === id)!
