import type { Rng } from '../random/rng.ts'

// Gießverfahren als Daten (M15 Schritt 1a): Einteilung nach Form und Modell, Kennzeichen, Werkstoffe und Grenzen. In eigenen Worten
// nach docs/konstruktion/konstruktion-unterlagen.md 4.2 und 5.2. Zahlen aus dem Skript (Mindestwände, Massen, Stückzahlen) stehen
// hier nicht: Die Engine arbeitet mit groben Klassen, und jede Aufgabe liegt weit weg von den Grenzen.
//
// Am 28.12.2026 an frei zugänglichen Quellen geprüft (vorher „aus dem Gedächtnis“):
// - Warmkammer nicht für Aluminium: Die Schmelze nimmt aus den eintauchenden Stahlteilen Eisen auf (en.wikipedia.org/wiki/Die_casting,
//   OpenLearn „High pressure die casting“, eFunda „Die Casting“).
// - Sandkerne halten den Druck beim Druckgießen nicht aus (Handout „Verbundkerne im Druckguss“, TU München, utg).
// - Vollformgießen: Schaummodell bleibt in der Form und vergast, große verwinkelte Teile ohne Kerne (OpenLearn „Full mould casting“).

export type ProcessId = 'hand' | 'maschine' | 'maske' | 'feinguss' | 'vollform' | 'kokille' | 'niederdruck' | 'warmkammer' | 'kaltkammer' | 'schleuder' | 'strang'

// Äste des Verfahrensbaums
export type BranchId = 'dauermodell' | 'verlorenesmodell' | 'dauerform'
export const BRANCHES: Readonly<Record<BranchId, { readonly name: string; readonly why: string }>> = {
  dauermodell: { name: 'Verlorene Form, Dauermodell', why: 'Die Form aus Sand wird nach jedem Abguss zerstört, das Modell dient für viele Formen.' },
  verlorenesmodell: { name: 'Verlorene Form, verlorenes Modell', why: 'Form und Modell überstehen den Abguss nicht: Beide werden für jedes Teil neu gemacht.' },
  dauerform: { name: 'Dauerform, kein Modell', why: 'Die Form aus Metall hält viele Abgüsse aus. Ein Modell braucht man nicht, der Hohlraum ist in die Form eingearbeitet.' },
}

export type FillId = 'schwerkraft' | 'gas' | 'kolben' | 'flieh' | 'strang'
export const FILLS: Readonly<Record<FillId, { readonly text: string; readonly short: string }>> = {
  schwerkraft: { text: 'Sie fließt von oben hinein, nur durch ihr eigenes Gewicht', short: 'Schwerkraft' },
  gas: { text: 'Leichter Gasdruck schiebt sie langsam von unten durch ein Rohr hinein', short: 'leichter Gasdruck von unten' },
  kolben: { text: 'Ein Kolben schießt sie schnell und mit hohem Druck hinein', short: 'Kolben mit hohem Druck' },
  flieh: { text: 'Die Form dreht sich, und die Fliehkraft drückt sie nach außen an die Wand', short: 'Fliehkraft' },
  strang: { text: 'Sie läuft ständig nach, während unten ein erstarrter Strang herausgezogen wird', short: 'ständiger Nachlauf' },
}

export type Process = {
  readonly id: ProcessId
  readonly name: string
  // „beim Feingießen“
  readonly at: string
  // Ast im Baum; Stranggießen liefert Halbzeug und steht nicht im Baum der Formteile
  readonly branch: BranchId | null
  readonly fill: FillId
  // woran man es erkennt (Satz)
  readonly sign: string
  // Bild (ui/kon/ProcessPicture.tsx): was zu sehen ist, ohne das Verfahren zu nennen; null: kein eigenes Bild (Sandguss hat elf)
  readonly seen: string | null
}

export const PROCESSES: readonly Process[] = [
  { id: 'hand', name: 'Handformen', at: 'beim Handformen', branch: 'dauermodell', fill: 'schwerkraft', sign: 'Beim Handformen stampft man Sand in Formkästen um ein Modell, das man danach herauszieht.', seen: null },
  { id: 'maschine', name: 'Maschinenformen', at: 'beim Maschinenformen', branch: 'dauermodell', fill: 'schwerkraft', sign: 'Beim Maschinenformen füllt und verdichtet eine Anlage den Sand und hebt das Modell heraus.', seen: null },
  { id: 'maske', name: 'Maskenformen', at: 'beim Maskenformen', branch: 'dauermodell', fill: 'schwerkraft', sign: 'Beim Maskenformen backt harzhaltiger Sand auf einer heißen Modellplatte zu einer dünnen, festen Schale.', seen: 'Eine beheizte Metallplatte trägt ein Modell, darauf liegt eine dünne Schicht Sand, die der Kontur folgt.' },
  { id: 'feinguss', name: 'Feingießen', at: 'beim Feingießen', branch: 'verlorenesmodell', fill: 'schwerkraft', sign: 'Beim Feingießen bekommt eine Traube aus Wachsmodellen eine Schale aus Keramik; das Wachs wird ausgeschmolzen.', seen: 'Mehrere kleine Teile hängen wie Trauben an einem Stamm, ringsum liegt eine Schale; unten tropft etwas heraus.' },
  { id: 'vollform', name: 'Vollformgießen', at: 'beim Vollformgießen', branch: 'verlorenesmodell', fill: 'schwerkraft', sign: 'Beim Vollformgießen bleibt ein Modell aus Schaumstoff im Sand; die Schmelze vergast es und nimmt seinen Platz ein.', seen: 'Im Sand steckt ein Körper mit Bläschen. Von oben kommt Schmelze, und wo sie ankommt, verschwindet er als Gas.' },
  { id: 'kokille', name: 'Kokillengießen', at: 'beim Kokillengießen', branch: 'dauerform', fill: 'schwerkraft', sign: 'Beim Kokillengießen läuft die Schmelze nur durch ihr Gewicht in eine Form aus Metall.', seen: 'Eine Pfanne gießt von oben in eine zweiteilige Form aus Metall.' },
  { id: 'niederdruck', name: 'Niederdruckgießen', at: 'beim Niederdruckgießen', branch: 'dauerform', fill: 'gas', sign: 'Beim Niederdruckgießen drückt Gas mit leichtem Druck die Schmelze durch ein Rohr von unten in die Form.', seen: 'Unter der Form steht ein geschlossener Behälter mit Schmelze. Gas drückt auf sie, und sie steigt durch ein Rohr nach oben.' },
  { id: 'warmkammer', name: 'Druckgießen mit Warmkammer', at: 'beim Druckgießen mit Warmkammer', branch: 'dauerform', fill: 'kolben', sign: 'Bei der Warmkammer stehen Kolben und Gießkammer ständig in der Schmelze.', seen: 'Ein Kolben steckt in einem beheizten Tiegel mit Schmelze und drückt sie durch einen gebogenen Kanal in eine Form.' },
  { id: 'kaltkammer', name: 'Druckgießen mit Kaltkammer', at: 'beim Druckgießen mit Kaltkammer', branch: 'dauerform', fill: 'kolben', sign: 'Bei der Kaltkammer füllt man die Schmelze für jeden Schuss einzeln in die Gießkammer, dann schießt ein Kolben sie in die Form.', seen: 'Eine Kelle füllt Schmelze in ein liegendes Rohr, ein Kolben schiebt sie seitlich in eine Form.' },
  { id: 'schleuder', name: 'Schleudergießen', at: 'beim Schleudergießen', branch: 'dauerform', fill: 'flieh', sign: 'Beim Schleudergießen dreht sich die Form; die Fliehkraft legt die Schmelze als Ring an die Wand, innen bleibt es hohl.', seen: 'Eine runde Form dreht sich auf Rollen, die Schmelze liegt als Ring an ihrer Innenwand.' },
  { id: 'strang', name: 'Stranggießen', at: 'beim Stranggießen', branch: null, fill: 'strang', sign: 'Beim Stranggießen erstarrt die Schmelze in einer unten offenen, gekühlten Form und wird als endloser Strang abgezogen.', seen: 'Schmelze läuft oben in eine kurze, unten offene Form, unten ziehen Rollen einen langen Strang heraus.' },
]
export const processById = (id: ProcessId) => PROCESSES.find((p) => p.id === id)!
// Verfahren mit eigenem Bild
export const PICTURED = PROCESSES.filter((p) => p.seen !== null)
export const processFigureId = (id: ProcessId) => `kon-prinzip:${id}`
export const treeFigureId = (...ids: readonly ProcessId[]) => (ids.length === 0 ? 'kon-baum' : `kon-baum:${ids.join(',')}`)

// ---------------------------------------------------------------- Verfahren wählen

export type MetalId = 'grauguss' | 'stahl' | 'nickel' | 'aluminium' | 'zink'
export const METALS: Readonly<Record<MetalId, { readonly name: string; readonly high: boolean }>> = {
  // high: schmilzt so hoch, dass Druckgießen ausscheidet
  grauguss: { name: 'Gusseisen', high: true },
  stahl: { name: 'Stahl', high: true },
  nickel: { name: 'Nickellegierung', high: true },
  aluminium: { name: 'Aluminiumlegierung', high: false },
  zink: { name: 'Zinklegierung', high: false },
}

// Wie groß die Stückzahl ist: einzelne Teile, einige tausend oder Großserie
export type Series = 'einzel' | 'mittel' | 'gross'
// Was das Teil besonders macht
export type Feature =
  // rundes Rohr oder Ring, dicht, ohne Kern
  | 'rohr'
  // sehr feine, verwinkelte Kontur, kaum Nacharbeit
  | 'fein'
  // Wände um 1 mm, glatte Oberfläche
  | 'duenn'
  // innen verwinkelter Hohlraum, den nur ein Sandkern abbildet
  | 'innen'
  // dicht und zäh, ruhig gefüllt (Sicherheitsteil)
  | 'dicht'
  // riesig und so verwinkelt, dass sich kein Modell ziehen lässt
  | 'riesig'
  // Halbzeug zum Weiterverarbeiten
  | 'halbzeug'
  // gewöhnliches Gehäuse, Hohlraum mit Kern, keine besonderen Wünsche
  | 'schlicht'

export type PartCase = {
  readonly id: string
  // Teil im Satz: „Ein Pumpengehäuse“
  readonly part: string
  readonly metal: MetalId
  readonly series: Series
  readonly kg: readonly number[]
  readonly feature: Feature
  readonly wish: string
  readonly best: ProcessId
  readonly because: string
  // nie als Antwort anbieten: Hier wäre der übliche Grund dagegen strittig (Felge, Laufrad und Saugrohr sind auch
  // rund oder hohl)
  readonly skip?: readonly ProcessId[]
}

const HAND = 'Bei wenigen Teilen zählt die billige Form: Sandkästen und ein Holzmodell genügen, und Sandguss kann jede Größe und fast jeden Gusswerkstoff.'
const MASCHINE = 'Bei großen Serien aus Eisenguss lohnt sich die Formanlage. Sie verdichtet jede Sandform gleich, schnell und ohne Handarbeit.'
const FEIN = 'Feine, verwinkelte Konturen aus hoch schmelzenden Werkstoffen bildet die Keramikschale am genauesten ab, und kein Modell muss sich ziehen lassen.'
const VOLL = 'Das Schaummodell bleibt in der Form. Es braucht weder Teilung noch Schräge, so gelingen auch riesige, verwinkelte Teile.'
const KOKILLE = 'In der Kokille fließt die Schmelze ohne hohen Druck. Deshalb hält ein eingelegter Sandkern, der den verwinkelten Hohlraum abbildet, und die Metallform lohnt sich bei dieser Menge.'
const NIEDER = 'Die Schmelze steigt ruhig von unten auf und reißt keine Luft mit. So wird das Teil dicht und zäh.'
const WARM = 'Hohe Stückzahl, dünne Wände und Zink: Da braucht es einen Kolben. Weil Zink Stahl kaum angreift, darf die Kammer im Bad stehen; sie füllt sich von selbst, und das geht am schnellsten.'
const KALT = 'Hohe Stückzahl und dünne Wände verlangen hohen Druck. Weil Aluminium Stahl angreift, kommt die Schmelze erst für jeden Schuss in die Kammer.'
const SCHLEUDER = 'Das Teil ist rund und hohl: Die Fliehkraft formt die Bohrung ohne Kern und presst die Schmelze dicht an die Wand.'
const STRANG = 'Gesucht ist Halbzeug mit gleichem Querschnitt. Der Strang läuft ohne Pause und macht kaum Abfall durch Einguss und Speiser.'

export const PART_CASES: readonly PartCase[] = [
  { id: 'getriebe', part: 'Ein Getriebegehäuse für eine Sondermaschine', metal: 'grauguss', series: 'einzel', kg: [350, 480, 700, 900], feature: 'schlicht', wish: 'Der Hohlraum entsteht mit einem Kern', best: 'hand', because: HAND },
  { id: 'schieber', part: 'Ein Schiebergehäuse als Ersatzteil', metal: 'stahl', series: 'einzel', kg: [350, 500, 800], feature: 'schlicht', wish: 'Die Dichtflächen werden später gefräst', best: 'hand', because: HAND },
  { id: 'staender', part: 'Ein Maschinenständer', metal: 'grauguss', series: 'einzel', kg: [900, 1400, 2200], feature: 'schlicht', wish: 'Die Führungen werden später geschliffen', best: 'hand', because: HAND },
  { id: 'bremse', part: 'Ein Bremssattel', metal: 'grauguss', series: 'gross', kg: [4, 5, 7], feature: 'schlicht', wish: 'Die Kolbenbohrung wird später gebohrt', best: 'maschine', because: MASCHINE },
  { id: 'motorblock', part: 'Ein Motorblock für einen Lkw', metal: 'grauguss', series: 'gross', kg: [160, 210, 260], feature: 'schlicht', wish: 'Die Kühlkanäle entstehen mit Kernen', best: 'maschine', because: MASCHINE },
  { id: 'lagerbruecke', part: 'Eine Lagerbrücke für Traktoren', metal: 'grauguss', series: 'gross', kg: [18, 24, 35], feature: 'schlicht', wish: 'Die Lagerstellen werden später gebohrt', best: 'maschine', because: MASCHINE },
  { id: 'schaufel', part: 'Eine Turbinenschaufel', metal: 'nickel', series: 'mittel', kg: [0.3, 0.5, 0.8], feature: 'fein', wish: 'Die gewundene Kontur soll nach dem Guss fast fertig sein', best: 'feinguss', because: FEIN },
  { id: 'lader', part: 'Ein Laufrad für einen Turbolader', metal: 'nickel', series: 'mittel', kg: [0.2, 0.4], feature: 'fein', wish: 'Die dünnen, gekrümmten Schaufeln lassen sich kaum nacharbeiten', best: 'feinguss', because: FEIN, skip: ['schleuder'] },
  { id: 'gelenk', part: 'Ein Gelenkteil für ein Prüfgerät', metal: 'stahl', series: 'mittel', kg: [0.1, 0.2, 0.3], feature: 'fein', wish: 'Es hat feine Hinterschneidungen und soll kaum nachgearbeitet werden', best: 'feinguss', because: FEIN },
  { id: 'presswerkzeug', part: 'Ein Unterteil für ein Presswerkzeug', metal: 'grauguss', series: 'einzel', kg: [6000, 9000, 14000], feature: 'riesig', wish: 'Es hat so viele Taschen und Rippen, dass sich kein Modell ziehen ließe', best: 'vollform', because: VOLL },
  { id: 'maschinenbett', part: 'Ein verripptes Maschinenbett', metal: 'grauguss', series: 'einzel', kg: [5000, 8000, 11000], feature: 'riesig', wish: 'Es ist innen so verwinkelt, dass man kein Modell herausbekäme', best: 'vollform', because: VOLL },
  { id: 'zylinderkopf', part: 'Ein Zylinderkopf', metal: 'aluminium', series: 'gross', kg: [9, 12, 15], feature: 'innen', wish: 'Innen liegen verwinkelte Kühlkanäle, die nur ein Sandkern abbilden kann', best: 'kokille', because: KOKILLE },
  { id: 'kruemmer', part: 'Ein Saugrohr für einen Motor', metal: 'aluminium', series: 'gross', kg: [4, 6, 8], feature: 'innen', wish: 'Der gekrümmte Kanal im Inneren braucht einen Sandkern', best: 'kokille', because: KOKILLE, skip: ['schleuder'] },
  { id: 'felge', part: 'Eine Pkw-Felge', metal: 'aluminium', series: 'gross', kg: [8, 10, 12], feature: 'dicht', wish: 'Als Sicherheitsteil muss sie dicht und zäh sein, ohne eingeschlossene Luft', best: 'niederdruck', because: NIEDER, skip: ['schleuder'] },
  { id: 'radtraeger', part: 'Ein Radträger', metal: 'aluminium', series: 'gross', kg: [4, 5, 6], feature: 'dicht', wish: 'Als Sicherheitsteil darf er keine Luft einschließen', best: 'niederdruck', because: NIEDER },
  { id: 'tuergriff', part: 'Ein Türgriff für Möbel', metal: 'zink', series: 'gross', kg: [0.1, 0.2, 0.3], feature: 'duenn', wish: 'Die Wände sind dünn und die Oberfläche soll glatt sein', best: 'warmkammer', because: WARM },
  { id: 'schloss', part: 'Ein Gehäuse für ein Türschloss', metal: 'zink', series: 'gross', kg: [0.2, 0.3, 0.4], feature: 'duenn', wish: 'Die Wände sind dünn und die Maße eng', best: 'warmkammer', because: WARM },
  { id: 'stecker', part: 'Ein Gehäuse für einen Industriestecker', metal: 'zink', series: 'gross', kg: [0.1, 0.2], feature: 'duenn', wish: 'Es ist dünnwandig und soll ohne Nacharbeit passen', best: 'warmkammer', because: WARM },
  { id: 'saegegehaeuse', part: 'Ein Gehäuse für eine Motorsäge', metal: 'aluminium', series: 'gross', kg: [0.8, 1.2, 1.6], feature: 'duenn', wish: 'Die Wände sind dünn und die Rippen fein', best: 'kaltkammer', because: KALT },
  { id: 'steuergeraet', part: 'Ein Gehäuse für ein Steuergerät', metal: 'aluminium', series: 'gross', kg: [0.4, 0.6, 0.9], feature: 'duenn', wish: 'Es ist dünnwandig und hat feine Kühlrippen', best: 'kaltkammer', because: KALT },
  { id: 'leuchte', part: 'Ein Gehäuse für eine Straßenleuchte', metal: 'aluminium', series: 'gross', kg: [2, 3, 4], feature: 'duenn', wish: 'Die großen, dünnen Wände sollen glatt sein', best: 'kaltkammer', because: KALT },
  { id: 'rohr', part: 'Ein großes Wasserrohr', metal: 'grauguss', series: 'gross', kg: [350, 500, 800], feature: 'rohr', wish: 'Es ist rund, überall gleich dick und muss dicht sein', best: 'schleuder', because: SCHLEUDER },
  { id: 'walzenmantel', part: 'Ein Walzenmantel für Papiermaschinen', metal: 'grauguss', series: 'mittel', kg: [350, 500, 800], feature: 'rohr', wish: 'Er ist rund und hohl und soll keine Lunker haben', best: 'schleuder', because: SCHLEUDER },
  { id: 'laufbuchse', part: 'Eine Zylinderlaufbuchse', metal: 'grauguss', series: 'gross', kg: [4, 6, 9], feature: 'rohr', wish: 'Sie ist rund und hohl und braucht ein dichtes Gefüge', best: 'schleuder', because: SCHLEUDER },
  { id: 'bramme', part: 'Vormaterial für das Walzen von Blech', metal: 'stahl', series: 'gross', kg: [], feature: 'halbzeug', wish: 'Der Querschnitt ist überall gleich', best: 'strang', because: STRANG },
  { id: 'knueppel', part: 'Vormaterial für das Walzen von Stangen', metal: 'stahl', series: 'gross', kg: [], feature: 'halbzeug', wish: 'Der Querschnitt ist überall gleich', best: 'strang', because: STRANG },
  { id: 'pressbolzen', part: 'Runde Bolzen zum Strangpressen', metal: 'aluminium', series: 'gross', kg: [], feature: 'halbzeug', wish: 'Der Querschnitt ist überall gleich', best: 'strang', because: STRANG },
]

// Gründe, aus denen ein Verfahren für ein Teil ausscheidet; jeder Grund ist zugleich ein typischer Denkfehler (Vorsilbe kon-mis-),
// wenn man das Verfahren trotzdem wählt
export type ReasonId = 'schmelze' | 'warmalu' | 'wenige' | 'viele' | 'gross' | 'unrund' | 'grob' | 'druckkern' | 'duenn' | 'formteil' | 'luft' | 'ziehen' | 'halbzeug'

export const REASONS: Readonly<Record<ReasonId, { readonly text: string; readonly misconception: string; readonly why: string }>> = {
  schmelze: { text: 'Der Werkstoff schmilzt zu hoch, eine Form aus Stahl hielte das nicht lange aus', misconception: 'kon-mis-druck-schmelze', why: 'Druckgießen eignet sich nur für Metalle mit niedriger Schmelztemperatur wie Zink, Magnesium und Aluminium.' },
  warmalu: { text: 'Die Schmelze greift Kolben und Gießkammer an, die ständig in ihr stehen', misconception: 'kon-mis-warmkammer-alu', why: 'In der Warmkammer stehen Stahlteile ständig in der Schmelze. Flüssiges Aluminium löst Eisen aus ihnen heraus.' },
  wenige: { text: 'Die teure Form oder Anlage macht sich bei so wenigen Teilen nicht bezahlt', misconception: 'kon-mis-form-kleinserie', why: 'Je teurer Form und Einrichtung, desto mehr Teile müssen sie sich teilen.' },
  viele: { text: 'Bei so vielen Teilen dauert die Handarbeit an jeder einzelnen Form zu lange', misconception: 'kon-mis-hand-grossserie', why: 'Beim Handformen steckt in jedem Teil viel Arbeitszeit. Bei großen Stückzahlen wird das teuer.' },
  gross: { text: 'Das Teil ist zu groß und zu schwer für dieses Verfahren', misconception: 'kon-mis-fein-gross', why: 'Wachstraube und dünne Keramikschale tragen nur kleinere Teile.' },
  unrund: { text: 'Es kann nur runde, hohle Teile herstellen, dieses Teil ist es nicht', misconception: 'kon-mis-schleuder-unrund', why: 'Die Fliehkraft wirkt ringsum gleich. So entstehen nur Rohre, Ringe und Buchsen.' },
  grob: { text: 'Eine Sandform bildet so feine Konturen nicht genau genug ab', misconception: 'kon-mis-sand-fein', why: 'Sandkörner geben eine raue Oberfläche und grobe Maße.' },
  druckkern: { text: 'Der hohe Druck würde den nötigen Sandkern zerstören', misconception: 'kon-mis-druck-kern', why: 'Beim Druckgießen schießt die Schmelze mit hohem Druck in die Form. Kerne aus Sand halten das nicht aus.' },
  duenn: { text: 'Ohne hohen Druck erstarrt die Schmelze, bevor sie die dünnen Wände gefüllt hat', misconception: 'kon-mis-schwerkraft-duenn', why: 'In einer dünnen Wand kühlt die Schmelze sehr schnell ab. Nur mit hohem Druck ist sie rechtzeitig überall.' },
  formteil: { text: 'Es liefert nur lange Stränge mit gleichem Querschnitt, kein fertig geformtes Teil', misconception: 'kon-mis-strang-formteil', why: 'Der Strang hat überall denselben Querschnitt. Absätze, Rippen oder Gehäuse entstehen so nicht.' },
  luft: { text: 'Die Schmelze schießt so schnell hinein, dass sie Luft einschließt', misconception: 'kon-mis-druck-dicht', why: 'Beim schnellen Einschießen wirbelt die Schmelze und nimmt Luft mit. Die Poren schwächen das Teil.' },
  ziehen: { text: 'Das feste Modell ließe sich aus der Form nicht herausziehen', misconception: 'kon-mis-modell-ziehen', why: 'Ein Dauermodell muss vor dem Guss heraus. Das geht nur, wenn nichts im Sand hängen bleibt.' },
  halbzeug: { text: 'Es gießt einzelne Teile, gebraucht wird aber ein langer Strang ohne Unterbrechung', misconception: 'kon-mis-strang-formteil', why: 'Halbzeug mit gleichem Querschnitt gießt man fortlaufend. Einzelne Formen wären dafür zu langsam und zu teuer.' },
}

const PRESSURE: readonly ProcessId[] = ['warmkammer', 'kaltkammer']
const METAL_MOLD: readonly ProcessId[] = ['kokille', 'niederdruck', ...PRESSURE]

// Alle Gründe, aus denen ein Verfahren hier ausscheidet, der wichtigste zuerst; leer heißt nur: kein klarer Grund dagegen. Ein
// solches Verfahren steht dann nie unter den Antworten (sonst wäre die Wahl nicht eindeutig).
export function reasonsAgainst(process: ProcessId, c: PartCase): ReasonId[] {
  if (process === c.best || c.skip?.includes(process)) return []
  const metal = METALS[c.metal]
  const kg = c.kg.length > 0 ? Math.min(...c.kg) : 0
  const out: ReasonId[] = []
  if (c.feature === 'halbzeug') return ['halbzeug']
  if (process === 'strang') return c.feature === 'rohr' ? [] : ['formteil']
  if (PRESSURE.includes(process) && metal.high) out.push('schmelze')
  if (process === 'warmkammer' && c.metal === 'aluminium') out.push('warmalu')
  if (PRESSURE.includes(process) && c.feature === 'innen') out.push('druckkern')
  if (PRESSURE.includes(process) && c.feature === 'dicht') out.push('luft')
  if (process === 'schleuder' && c.feature !== 'rohr') out.push('unrund')
  // Feingießen geht bis etwa 200 kg (UF 37): nur Teile weit darüber sind klar zu schwer
  if (process === 'feinguss' && kg >= 300) out.push('gross')
  if ((process === 'hand' || process === 'maschine') && c.feature === 'fein') out.push('grob')
  if (['hand', 'maschine', 'maske'].includes(process) && c.feature === 'riesig') out.push('ziehen')
  if (['kokille', 'niederdruck', 'hand', 'maschine'].includes(process) && c.feature === 'duenn') out.push('duenn')
  if ([...METAL_MOLD, 'maschine', 'maske'].includes(process) && c.series === 'einzel') out.push('wenige')
  if (process === 'hand' && c.series === 'gross') out.push('viele')
  return out
}

// Verfahren, die klar ausscheiden, mit ihren Gründen
export const excluded = (c: PartCase) => PROCESSES.map((p) => ({ process: p, reasons: reasonsAgainst(p.id, c) })).filter((x) => x.reasons.length > 0)

// Stückzahl als Text: weit weg von jeder Grenze (Einzelteile bis 5, mittlere Serie, Großserie ab 50 000 im Jahr)
const COUNTS: Readonly<Record<Series, readonly string[]>> = {
  einzel: ['1 Stück', '2 Stück', '3 Stück', '4 Stück'],
  mittel: ['2000 Stück im Jahr', '3000 Stück im Jahr', '4000 Stück im Jahr', '6000 Stück im Jahr'],
  gross: ['50\u202f000 Stück im Jahr', '80\u202f000 Stück im Jahr', '120\u202f000 Stück im Jahr', '200\u202f000 Stück im Jahr'],
}
export const pickCount = (rng: Rng, c: PartCase) => (c.feature === 'halbzeug' ? 'viele hundert Tonnen am Tag' : rng.pick(COUNTS[c.series]))
export const kgText = (kg: number) => (kg >= 1000 ? `${String(kg / 1000).replace('.', ',')} t` : `${String(kg).replace('.', ',')} kg`)

// Gründe, die für ein Verfahren nie stimmen, egal für welches Teil: nur solche stehen als falsche Gründe da (ein Grund, der auch
// ein wenig stimmt, wäre eine strittige falsche Antwort)
const NEVER_TRUE: Readonly<Record<ProcessId, readonly ReasonId[]>> = {
  hand: ['unrund', 'formteil', 'schmelze', 'druckkern', 'luft', 'wenige'],
  maschine: ['unrund', 'formteil', 'schmelze', 'druckkern', 'luft', 'viele'],
  maske: ['unrund', 'formteil', 'schmelze', 'druckkern', 'luft', 'viele'],
  feinguss: ['unrund', 'formteil', 'schmelze', 'druckkern', 'luft', 'ziehen'],
  vollform: ['unrund', 'formteil', 'schmelze', 'druckkern', 'luft', 'ziehen'],
  kokille: ['unrund', 'formteil', 'druckkern', 'luft', 'viele', 'grob'],
  niederdruck: ['unrund', 'formteil', 'druckkern', 'luft', 'viele', 'grob'],
  warmkammer: ['unrund', 'formteil', 'duenn', 'viele', 'grob', 'ziehen'],
  kaltkammer: ['unrund', 'formteil', 'duenn', 'viele', 'grob', 'ziehen', 'warmalu'],
  schleuder: ['formteil', 'schmelze', 'druckkern', 'warmalu', 'ziehen', 'grob'],
  strang: ['unrund', 'schmelze', 'druckkern', 'warmalu', 'ziehen', 'grob'],
}
export const falseReasons = (process: ProcessId, c: PartCase): ReasonId[] => NEVER_TRUE[process].filter((r) => !reasonsAgainst(process, c).includes(r))

// Dieselbe Aufgabe mit einer geänderten Randbedingung (Klausurniveau): Was ändert sich an der Wahl? null: hier keine klare Antwort
export function twisted(c: PartCase): { readonly change: string; readonly next: PartCase } | null {
  if (['maschine', 'kokille', 'niederdruck'].includes(c.best))
    return { change: 'Vom selben Teil werden jetzt nur drei Prototypen gebraucht', next: { ...c, series: 'einzel', best: 'hand', because: HAND } }
  if (c.best === 'warmkammer') return { change: 'Dasselbe Teil soll jetzt aus einer Aluminiumlegierung sein', next: { ...c, metal: 'aluminium', best: 'kaltkammer', because: KALT } }
  if (c.best === 'kaltkammer') return { change: 'Dasselbe Teil soll jetzt aus einer Zinklegierung sein', next: { ...c, metal: 'zink', best: 'warmkammer', because: WARM } }
  return null
}
