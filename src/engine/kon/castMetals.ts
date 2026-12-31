import type { Rng } from '../random/rng.ts'

// Gusswerkstoffe (M15 Schritt 1b, Thema „Gusswerkstoffe und Gießbarkeit“): Sorten mit Graphit, Kurzzeichen (Vorlesung FGK 95) und
// Eigenschaften in Stufen, dazu Teile mit Anforderungen. Bezeichnungen nach EN 1560 und Eigenschaften geprüft am 28.12.2026 an
// de.wikipedia.org/wiki/Gusseisen, /Temperguss und /Stahlguss, chemie.de/lexikon (Gusseisen, Grauguss, Gusseisen mit Kugelgraphit).
// Stufen sind nur Rangfolgen, keine Messwerte; abgefragt werden Richtung und Grund, nie Zahlen auswendig.

export type MetalId = 'gjl' | 'gjs' | 'gjm' | 'gs' | 'al' | 'zn'
export type GraphiteId = 'lamellen' | 'kugeln' | 'knoten' | 'ohne'
export type Graphite = { readonly id: GraphiteId; readonly name: string; readonly metal: MetalId; readonly seen: string; readonly why: string }
export const GRAPHITES: readonly Graphite[] = [
  { id: 'lamellen', name: 'Gusseisen mit Lamellengraphit', metal: 'gjl', seen: 'Viele dünne, gebogene dunkle Blättchen auf hellem Grund.', why: 'Der Graphit liegt in dünnen Blättchen (Lamellen) im Eisen. Ihre Spitzen wirken wie kleine Kerben.' },
  { id: 'kugeln', name: 'Gusseisen mit Kugelgraphit', metal: 'gjs', seen: 'Runde dunkle Punkte auf hellem Grund.', why: 'Etwas Magnesium in der Schmelze lässt den Graphit zu Kugeln wachsen. Kugeln kerben kaum, das Gusseisen wird zäh.' },
  { id: 'knoten', name: 'Temperguss', metal: 'gjm', seen: 'Zackige, zerklüftete dunkle Knoten auf hellem Grund.', why: 'Das Teil erstarrt zuerst ohne Graphit und ist spröde. Erst langes Glühen (Tempern) bildet zerklüftete Graphitknoten.' },
  { id: 'ohne', name: 'Stahlguss', metal: 'gs', seen: 'Helle Körner mit dünnen Grenzen, kein dunkler Fleck.', why: 'Stahl enthält so wenig Kohlenstoff, dass kein Graphit entsteht. Im Bild sieht man nur Körner.' },
]
export const graphiteById = (id: string) => GRAPHITES.find((g) => g.id === id)

// Stufen 1 (niedrig) bis 3 (hoch)
type Rank = 1 | 2 | 3
export type CastMetal = {
  readonly id: MetalId
  readonly name: string
  readonly sign?: string
  readonly ferrous: boolean
  readonly castable: Rank
  readonly tough: Rank
  readonly damping: Rank
  readonly light: boolean
  readonly weldable: boolean
  // hält Rotglut aus bzw. behält bei großer Hitze seine Festigkeit
  readonly hot: boolean
  readonly why: string
}
export const CAST_METALS: readonly CastMetal[] = [
  { id: 'gjl', name: 'Gusseisen mit Lamellengraphit', sign: 'EN-GJL', ferrous: true, castable: 3, tough: 1, damping: 3, light: false, weldable: false, hot: true, why: 'Die Graphitlamellen dämpfen Schwingungen, das Eisen fließt gut und ist billig. Dafür ist es spröde.' },
  { id: 'gjs', name: 'Gusseisen mit Kugelgraphit', sign: 'EN-GJS', ferrous: true, castable: 3, tough: 2, damping: 2, light: false, weldable: false, hot: true, why: 'Der Graphit in Kugelform kerbt kaum. So bleibt es gut gießbar und ist trotzdem fest und zäh.' },
  { id: 'gjm', name: 'Temperguss', sign: 'EN-GJM', ferrous: true, castable: 2, tough: 2, damping: 2, light: false, weldable: false, hot: true, why: 'Nach dem Gießen macht langes Glühen kleine, dünnwandige Teile zäh.' },
  { id: 'gs', name: 'Stahlguss', sign: 'G', ferrous: true, castable: 1, tough: 3, damping: 1, light: false, weldable: true, hot: true, why: 'Stahlguss ist zäh und lässt sich gut schweißen. Er ist aber schwer zu gießen: Er schmilzt höher und schrumpft stärker.' },
  { id: 'al', name: 'Aluminiumguss', sign: 'G-Al', ferrous: false, castable: 3, tough: 2, damping: 1, light: true, weldable: true, hot: false, why: 'Aluminium ist leicht und füllt mit Silizium auch dünne Wände. Große Hitze hält es nicht aus.' },
  { id: 'zn', name: 'Zinkdruckguss', ferrous: false, castable: 3, tough: 2, damping: 1, light: false, weldable: false, hot: false, why: 'Zink schmilzt schon bei niedriger Temperatur und füllt feinste Formen. Es ist schwer und wird in der Wärme weich.' },
]
export const castMetal = (id: MetalId) => CAST_METALS.find((m) => m.id === id)!

// ---------------------------------------------------------------- Werkstoff wählen

export type NeedId = 'daempfen' | 'zaeh' | 'leicht' | 'schweissen' | 'heiss' | 'giessbar' | 'eisen'
export type Need = { readonly id: NeedId; readonly text: string; readonly ok: (m: CastMetal) => boolean; readonly fail: string; readonly why: string; readonly mis: string }
// Was das Teil verlangt; fail: Grund, warum ein Werkstoff ausscheidet
export const NEEDS: Readonly<Record<NeedId, Need>> = {
  daempfen: { id: 'daempfen', text: 'soll Schwingungen dämpfen', ok: (m) => m.damping === 3, fail: 'Er dämpft Schwingungen zu wenig', why: 'Gut dämpfen vor allem viele Graphitlamellen im Gefüge.', mis: 'kon-mis-gw-kugel-daempft' },
  zaeh: { id: 'zaeh', text: 'muss Stöße ohne Bruch aushalten', ok: (m) => m.tough >= 2, fail: 'Er ist zu spröde für Stöße', why: 'Spröde Werkstoffe brechen bei einem Stoß plötzlich, statt sich zu verformen.', mis: 'kon-mis-gw-lamelle-zaeh' },
  leicht: { id: 'leicht', text: 'soll möglichst leicht sein', ok: (m) => m.light, fail: 'Er ist zu schwer', why: 'Eisen, Stahl und Zink wiegen bei gleicher Größe mehr als doppelt so viel wie ein Leichtmetall.', mis: 'kon-mis-gw-gewicht' },
  schweissen: { id: 'schweissen', text: 'wird später mit Stahlträgern verschweißt', ok: (m) => m.weldable && m.ferrous, fail: 'Er lässt sich nicht gut mit Stahl verschweißen', why: 'Der viele Kohlenstoff macht Gusseisen neben der Naht hart und rissig. Aluminium und Zink verbinden sich mit Stahl nicht brauchbar.', mis: 'kon-mis-gw-gusseisen-schweissen' },
  heiss: { id: 'heiss', text: 'wird im Betrieb sehr heiß', ok: (m) => m.hot, fail: 'Er wird bei dieser Hitze zu weich', why: 'Aluminium und Zink schmelzen viel früher als Eisen und verlieren schon weit darunter ihre Festigkeit.', mis: 'kon-mis-gw-alu-heiss' },
  giessbar: { id: 'giessbar', text: 'hat eine verzweigte Form, die sich schwer füllen lässt', ok: (m) => m.castable >= 2, fail: 'Er lässt sich für solche Formen zu schlecht gießen', why: 'Stahl schmilzt hoch, fließt schlecht in dünne Wände und schrumpft stark.', mis: 'kon-mis-gw-stahl-giesst-gut' },
  eisen: { id: 'eisen', text: 'soll wenig kosten', ok: (m) => m.ferrous && m.castable === 3, fail: 'Er ist dafür zu teuer', why: 'Gusseisen ist billig im Einkauf und leicht zu gießen. Stahlguss, Temperguss, Aluminium und Zink kosten mehr.', mis: 'kon-mis-gw-stahl-billig' },
}
export type MetalCase = { readonly id: string; readonly part: string; readonly needs: readonly NeedId[]; readonly best: MetalId; readonly because: string; readonly skip?: readonly MetalId[] }
// Fälle mit genau einem passenden Werkstoff (nachgerechnet im Test); skip: Werkstoffe, die hier strittig wären
export const METAL_CASES: readonly MetalCase[] = [
  { id: 'bett', part: 'Bett einer Drehmaschine', needs: ['daempfen'], best: 'gjl', because: 'Die Graphitlamellen schlucken Schwingungen, so werden die gedrehten Teile glatter.' },
  { id: 'staender', part: 'Ständer einer Schleifmaschine', needs: ['daempfen', 'eisen'], best: 'gjl', because: 'Er soll ruhig stehen: Lamellengraphit dämpft, und das Gusseisen ist billig.' },
  { id: 'platte', part: 'Grundplatte für einen Motor', needs: ['daempfen', 'eisen'], best: 'gjl', because: 'Die Graphitlamellen schlucken die Schwingungen des Motors, und Gusseisen ist billig.' },
  { id: 'kurbelwelle', part: 'Gegossene Kurbelwelle', needs: ['zaeh', 'giessbar', 'heiss'], best: 'gjs', because: 'Sie wird bei jeder Zündung gestoßen: Kugelgraphit macht das Gusseisen zäh, und es füllt die verzweigte Form gut.', skip: ['gjm'] },
  { id: 'radnabe', part: 'Radnabe eines Lastwagens', needs: ['zaeh', 'giessbar', 'heiss'], best: 'gjs', because: 'Sie muss Schlaglöcher und die Hitze der Bremse aushalten. Kugelgraphit macht das Gusseisen dafür zäh genug.', skip: ['gjm'] },
  { id: 'rohr', part: 'Rohr für Trinkwasser unter der Straße', needs: ['zaeh', 'eisen'], best: 'gjs', because: 'Lastwagen rütteln daran: Kugelgraphit macht das Gusseisen zäh, und es bleibt billig.' },
  { id: 'haken', part: 'Öse, die an einen Stahlrahmen geschweißt wird', needs: ['zaeh', 'schweissen'], best: 'gs', because: 'Nur Stahlguss ist zäh und lässt sich gut mit dem Stahlrahmen verschweißen.' },
  { id: 'turbine', part: 'Gehäuse einer Dampfturbine mit angeschweißten Rohren', needs: ['heiss', 'schweissen'], best: 'gs', because: 'Das Gehäuse wird heiß und bekommt Rohre angeschweißt. Beides verträgt Stahlguss.', skip: ['gjm'] },
  { id: 'knoten', part: 'Knoten für ein Dach aus Stahlrohren', needs: ['zaeh', 'schweissen'], best: 'gs', because: 'An den Knoten werden Rohre aus Stahl geschweißt. Das geht mit Stahlguss.' },
  { id: 'getriebe', part: 'Gehäuse für das Getriebe eines Motorrads', needs: ['leicht', 'giessbar'], best: 'al', because: 'Jedes Kilogramm zählt, und Aluminium füllt dünne Wände gut.' },
  { id: 'felge', part: 'Felge für ein Auto', needs: ['leicht', 'zaeh'], best: 'al', because: 'Eine leichte Felge fährt sich besser. Aluminiumguss ist leicht und trotzdem zäh genug.' },
  { id: 'saege', part: 'Gehäuse einer Motorsäge', needs: ['leicht', 'giessbar'], best: 'al', because: 'Man hält die Säge in der Hand, also muss sie leicht sein. Aluminium passt dazu.' },
]
// Warum ein Werkstoff für den Fall ausscheidet
export const needsAgainst = (m: CastMetal, c: MetalCase): Need[] => c.needs.map((n) => NEEDS[n]).filter((n) => !n.ok(m))

// ---------------------------------------------------------------- Kurzzeichen lesen (EN 1560)

export type Designation = { readonly text: string; readonly graphite: 'L' | 'S'; readonly strength: number; readonly strain: number | null }
const GJL = [150, 200, 250, 300, 350] as const
const GJS: readonly (readonly [number, number])[] = [[350, 22], [400, 18], [400, 15], [450, 10], [500, 7], [600, 3], [700, 2]]
export function randomDesignation(rng: Rng): Designation {
  if (rng.chance(0.4)) {
    const strength = rng.pick(GJL)
    return { text: `EN-GJL-${strength}`, graphite: 'L', strength, strain: null }
  }
  const [strength, strain] = rng.pick(GJS)
  return { text: `EN-GJS-${strength}-${strain}`, graphite: 'S', strength, strain }
}

// ---------------------------------------------------------------- Gebrauchs- und Gießeigenschaften (Vorlesung UF 7, 8)

export type PropertyKind = 'gebrauch' | 'giessen' | 'keins'
export const PROPERTY_KIND: Readonly<Record<PropertyKind, string>> = { gebrauch: 'Gebrauchseigenschaft', giessen: 'Gießeigenschaft', keins: 'keins von beiden' }
export type MetalProperty = { readonly id: string; readonly kind: PropertyKind; readonly name: string; readonly told: string; readonly why: string }
export const METAL_PROPERTIES: readonly MetalProperty[] = [
  { id: 'festigkeit', kind: 'gebrauch', name: 'Festigkeit', told: 'Das fertige Teil trägt eine große Last', why: 'Sie zählt, wenn das Teil arbeitet.' },
  { id: 'zaehigkeit', kind: 'gebrauch', name: 'Zähigkeit', told: 'Das fertige Teil hält einen Schlag aus', why: 'Sie zählt, wenn das Teil gestoßen wird.' },
  { id: 'daempfung', kind: 'gebrauch', name: 'Dämpfung', told: 'Die Maschine brummt später kaum', why: 'Sie zählt, wenn die Maschine läuft.' },
  { id: 'verschleiss', kind: 'gebrauch', name: 'Verschleißfestigkeit', told: 'Die Lauffläche nutzt sich in Jahren kaum ab', why: 'Sie zählt, wenn etwas auf dem Teil reibt.' },
  { id: 'rost', kind: 'gebrauch', name: 'Beständigkeit gegen Rost', told: 'Das Teil rostet im Regen nicht durch', why: 'Sie zählt draußen und in feuchter Luft.' },
  { id: 'dichte', kind: 'gebrauch', name: 'Geringes Gewicht', told: 'Das fertige Teil lässt sich leicht tragen', why: 'Es zählt beim Benutzen.' },
  { id: 'fliessen', kind: 'giessen', name: 'Fließvermögen', told: 'Die Schmelze kommt weit, bevor sie erstarrt', why: 'Es zählt, solange die Schmelze durch die Form läuft.' },
  { id: 'fuellen', kind: 'giessen', name: 'Formfüllungsvermögen', told: 'Die Schmelze bildet feine Ecken und Kanten genau ab', why: 'Es zählt, wenn die Schmelze die Form ausfüllt.' },
  { id: 'speisen', kind: 'giessen', name: 'Speisungsvermögen', told: 'Beim Erstarren kann noch Schmelze nachfließen', why: 'Es zählt, während das Teil erstarrt.' },
  { id: 'warmriss', kind: 'giessen', name: 'Neigung zu Warmrissen', told: 'Das Teil reißt beim Erstarren leicht ein', why: 'Sie zählt kurz vor dem Ende des Erstarrens.' },
  { id: 'gas', kind: 'giessen', name: 'Aufnahme von Gasen', told: 'Die Schmelze nimmt Wasserstoff auf und gibt ihn beim Erstarren ab', why: 'Sie zählt, solange das Metall flüssig ist.' },
  { id: 'schwinden', kind: 'giessen', name: 'Schwindung', told: 'Das Metall braucht fest weniger Platz als flüssig', why: 'Sie zählt vom Eingießen bis zum kalten Teil.' },
  { id: 'preis', kind: 'keins', name: 'Preis der Legierung', told: 'Die Legierung ist gerade billig zu haben', why: 'Der Preis ist wichtig, aber keine Eigenschaft des Werkstoffs.' },
  { id: 'menge', kind: 'keins', name: 'Stückzahl', told: 'Es werden viele Teile bestellt', why: 'Die Stückzahl gehört zum Auftrag, nicht zum Werkstoff.' },
  { id: 'liefern', kind: 'keins', name: 'Lieferzeit', told: 'Der Händler liefert schon morgen', why: 'Die Lieferzeit hängt am Händler, nicht am Werkstoff.' },
]
