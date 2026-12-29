import type { Explanation } from '../quiz/types.ts'

// Bauweisen (M15 Schritt 3a, Vorlesung FGK-V 287–291): Beispiele, Kennzeichen und Entscheidungsfälle, frei erfunden. Jedes Beispiel
// gehört klar zu einer Bauweise; in den Fällen entscheidet genau eine Angabe (Stückzahl, Werkstoff oder Zahl der Ausführungen).

export type BuildId = 'integral' | 'differential' | 'baukasten'
export const BUILDS: readonly BuildId[] = ['integral', 'differential', 'baukasten']
export const BUILD_NAME: Readonly<Record<BuildId, string>> = { integral: 'Integralbauweise', differential: 'Differentialbauweise', baukasten: 'Baukasten' }
export const BUILD_MEANS: Readonly<Record<BuildId, string>> = {
  integral: 'Mehrere Teile werden zu einem zusammengefasst.',
  differential: 'Ein Teil wird nach seinen Aufgaben in mehrere zerlegt.',
  baukasten: 'Aus wenigen Grundteilen entstehen viele Ausführungen.',
}

export type BuildExample = { readonly id: string; readonly build: BuildId; readonly text: string; readonly trait: boolean }
// trait: Kennzeichen statt Beispiel
export const BUILD_EXAMPLES: readonly BuildExample[] = [
  { id: 'schnapphaken', build: 'integral', trait: false, text: 'Ein Gehäuse mit angeformten Schnapphaken ersetzt drei Bleche und zwölf Schrauben' },
  { id: 'traeger', build: 'integral', trait: false, text: 'Ein Gussteil ersetzt einen Träger, der bisher aus sieben Blechen geschweißt war' },
  { id: 'scharnier', build: 'integral', trait: false, text: 'Dose und Deckel hängen an einem dünnen Steg und kommen als ein Teil aus der Maschine' },
  { id: 'luefter', build: 'integral', trait: false, text: 'Nabe und Flügel eines Lüfterrads entstehen zusammen in einem Stück' },
  { id: 'rueckwand', build: 'integral', trait: false, text: 'Eine Rückwand hat ihre Abstandshalter gleich mit dran, statt sie anzuschrauben' },
  { id: 'zahnkranz', build: 'differential', trait: false, text: 'Ein Zahnrad hat einen Kranz aus hartem Stahl auf einer Nabe aus Gusseisen' },
  { id: 'welle', build: 'differential', trait: false, text: 'Eine lange Hohlwelle besteht aus einem gekauften Rohr und zwei Zapfen' },
  { id: 'saegeblatt', build: 'differential', trait: false, text: 'Ein Sägeblatt aus zähem Stahl trägt aufgelötete Zähne aus Hartmetall' },
  { id: 'hebel', build: 'differential', trait: false, text: 'Ein Hebel aus Stahl bekommt an der Lagerstelle eine Buchse aus Bronze' },
  { id: 'pfanne', build: 'differential', trait: false, text: 'Eine Pfanne aus Stahl bekommt einen eigenen Griff aus Kunststoff' },
  { id: 'antriebe', build: 'baukasten', trait: false, text: 'Fünf Motoren und vier Getriebe ergeben zwanzig verschiedene Antriebe' },
  { id: 'regal', build: 'baukasten', trait: false, text: 'Dieselben Pfosten, Böden und Klammern ergeben Regale in dreißig Größen' },
  { id: 'spannen', build: 'baukasten', trait: false, text: 'Acht Sorten Spannteile ergeben für jedes Werkstück eine andere Vorrichtung' },
  { id: 'pumpen', build: 'baukasten', trait: false, text: 'Drei Gehäuse, vier Laufräder und zwei Motoren ergeben eine ganze Reihe von Pumpen' },
  { id: 'wenig-montage', build: 'integral', trait: true, text: 'Wenig Montage, dafür ein teures Werkzeug' },
  { id: 'ein-werkstoff', build: 'integral', trait: true, text: 'Das ganze Bauteil besteht aus einem Werkstoff' },
  { id: 'kaufteile', build: 'differential', trait: true, text: 'Kaufteile lassen sich gut einbauen, dafür gibt es mehr zu montieren' },
  { id: 'richtiger-ort', build: 'differential', trait: true, text: 'Der teure Werkstoff sitzt nur dort, wo er gebraucht wird' },
  { id: 'kundenwunsch', build: 'baukasten', trait: true, text: 'Viele Kundenwünsche, ohne jedes Mal neu zu konstruieren' },
]

// ---------------------------------------------------------------- Welche Bauweise passt?

export type ReasonKey = 'integral-menge' | 'diff-menge' | 'diff-stoff' | 'baukasten' | 'integral-immer' | 'diff-montage' | 'integral-stoff'
export const BUILD_REASON: Readonly<Record<ReasonKey, string>> = {
  'integral-menge': 'Integralbauweise: Die große Stückzahl trägt das teure Werkzeug',
  'diff-menge': 'Differentialbauweise: Für wenige Stücke lohnt sich kein teures Werkzeug',
  'diff-stoff': 'Differentialbauweise: Jeder Werkstoff sitzt dort, wo er gebraucht wird',
  baukasten: 'Baukasten: Viele Ausführungen entstehen aus wenigen Grundteilen',
  'integral-immer': 'Integralbauweise: Ein einziges Teil ist in jedem Fall billiger',
  'diff-montage': 'Differentialbauweise: Mehrere Teile sind schneller montiert als eines',
  'integral-stoff': 'Integralbauweise: So bekommt jede Stelle ihren eigenen Werkstoff',
}
export type BuildState = { readonly text: string; readonly right: ReasonKey; readonly why: Explanation }
export type BuildCase = { readonly id: string; readonly name: string; readonly first: BuildState; readonly twist: BuildState }

const many = (detailed: string): Explanation => ({ detailed, short: 'Viele gleiche Stücke tragen das teure Werkzeug.' })
const few = (detailed: string): Explanation => ({ detailed, short: 'Für wenige Stücke lohnt sich kein teures Werkzeug.' })
const metal = (detailed: string): Explanation => ({ detailed, short: 'Zwei Aufgaben, zwei Werkstoffe: Dafür braucht es mehrere Teile.' })
const kinds = (detailed: string): Explanation => ({ detailed, short: 'Viele Ausführungen kombiniert man aus wenigen Grundteilen.' })

export const BUILD_CASES: readonly BuildCase[] = [
  {
    id: 'schale', name: 'Griffschale eines Akkuschraubers',
    first: { text: 'Geplant sind $400\\,000$ gleiche Stück im Jahr. Ein Kunststoff genügt für alle Aufgaben.', right: 'integral-menge', why: many('Alles in einem Teil spart bei jedem Stück Montage. Das teure Werkzeug verteilt sich auf $400\\,000$ Stück im Jahr.') },
    twist: { text: 'Für einen Sonderauftrag braucht man eine andere Griffschale, einmalig $20$ Stück.', right: 'diff-menge', why: few('Auf $20$ Stück verteilt wäre das Werkzeug riesig teuer. Einfache Einzelteile zusammenzusetzen ist hier günstiger.') },
  },
  {
    id: 'messhalter', name: 'Halterung für ein Messgerät',
    first: { text: 'Gebraucht werden $15$ gleiche Stück. Ein Werkstoff genügt.', right: 'diff-menge', why: few('Bei $15$ Stück lohnt sich kein eigenes Werkzeug. Zugeschnittene Bleche und Schrauben genügen.') },
    twist: { text: 'Die Halterung wird ein Verkaufserfolg: Jetzt sind es $300\\,000$ gleiche Stück im Jahr.', right: 'integral-menge', why: many('Bei $300\\,000$ Stück zählt jede Sekunde Montage, und das Werkzeug kostet je Stück fast nichts mehr.') },
  },
  {
    id: 'zahnrad', name: 'Großes Zahnrad',
    first: { text: 'Die Zähne müssen hart sein, der Rest soll aus einem billigen Werkstoff bestehen. Gefertigt werden $50\\,000$ gleiche Stück im Jahr.', right: 'diff-stoff', why: metal('Hart und teuer wird nur der Zahnkranz gebraucht. Kranz und Nabe werden deshalb getrennt gefertigt und gefügt.') },
    twist: { text: 'Für ein Spielzeug wird das Rad winzig und besteht ganz aus einem Kunststoff, $900\\,000$ gleiche Stück im Jahr.', right: 'integral-menge', why: many('Ein Werkstoff genügt jetzt, und die Menge ist riesig: Das Rad kommt fertig in einem Stück aus der Maschine.') },
  },
  {
    id: 'antrieb', name: 'Antrieb für Förderbänder',
    first: { text: 'Die Kunden verlangen $40$ verschiedene Ausführungen, die sich in Leistung und Drehzahl unterscheiden.', right: 'baukasten', why: kinds('Motoren und Getriebe lassen sich frei kombinieren. So deckt man $40$ Ausführungen mit wenigen Grundteilen ab.') },
    twist: { text: 'Übrig bleibt eine einzige Ausführung. Ihr Gehäuse wird $200\\,000$-mal im Jahr aus einem Werkstoff gebraucht.', right: 'integral-menge', why: many('Nur noch eine Ausführung und eine große Menge: Jetzt lohnt sich ein Werkzeug, das das Gehäuse in einem Stück liefert.') },
  },
  {
    id: 'dose', name: 'Vorratsdose mit Deckel',
    first: { text: 'Dose und Deckel dürfen aus demselben Kunststoff sein. Geplant sind zwei Millionen gleiche Stück im Jahr.', right: 'integral-menge', why: many('Dose und Deckel hängen an einem dünnen Steg und entstehen zusammen. Bei zwei Millionen Stück fällt das Werkzeug kaum auf.') },
    twist: { text: 'Die Dose soll aus Glas sein, der Deckel weiter aus Kunststoff. Es bleibt bei zwei Millionen Stück im Jahr.', right: 'diff-stoff', why: metal('Glas und Kunststoff lassen sich nicht als ein Teil fertigen. Jedes Teil bekommt seinen Werkstoff, danach wird gefügt.') },
  },
  {
    id: 'schrank', name: 'Werkstattschrank',
    first: { text: 'Die Kunden wählen Breite, Höhe und Einsätze frei, über $50$ Zusammenstellungen sind möglich.', right: 'baukasten', why: kinds('Pfosten, Böden und Einsätze passen immer zusammen. Aus wenigen Grundteilen entsteht jede Zusammenstellung.') },
    twist: { text: 'Zum Schrank gehört eine Griffmulde aus Kunststoff. Sie ist überall gleich, $600\\,000$ Stück im Jahr.', right: 'integral-menge', why: many('Die Mulde ist immer gleich und wird in riesiger Zahl gebraucht. Dafür lohnt sich ein eigenes Werkzeug.') },
  },
  {
    id: 'luefterrad', name: 'Lüfterrad eines Haartrockners',
    first: { text: 'Nabe und Flügel dürfen aus demselben Kunststoff sein. Geplant sind $800\\,000$ gleiche Stück im Jahr.', right: 'integral-menge', why: many('Einzeln eingesetzte Flügel wären viel Montage. Bei $800\\,000$ Stück trägt sich das Werkzeug für ein ganzes Rad.') },
    twist: { text: 'Ein anderes Rad läuft in heißem Gas: Nur die Flügel brauchen einen teuren hitzefesten Werkstoff. Gefertigt werden $30\\,000$ Stück im Jahr.', right: 'diff-stoff', why: metal('Der teure Werkstoff gehört nur in die Flügel. Die Nabe entsteht getrennt aus einem billigeren und wird gefügt.') },
  },
  {
    id: 'messer', name: 'Messer für die Küche',
    first: { text: 'Die Klinge muss hart und scharf sein, der Griff leicht und warm in der Hand. Geplant sind $80\\,000$ gleiche Stück im Jahr.', right: 'diff-stoff', why: metal('Klinge und Griff haben ganz verschiedene Aufgaben. Kein Werkstoff erfüllt beide gleich gut, also entstehen zwei Teile.') },
    twist: { text: 'Für ein Picknick-Set genügt ein einfaches Messer ganz aus Kunststoff, drei Millionen gleiche Stück im Jahr.', right: 'integral-menge', why: many('Ein Werkstoff genügt, und die Menge ist riesig. Klinge und Griff kommen zusammen aus einem Werkzeug.') },
  },
  {
    id: 'pumpenreihe', name: 'Pumpen für Wasser',
    first: { text: 'Angeboten werden $60$ Ausführungen mit verschiedenen Größen, Rädern und Motoren.', right: 'baukasten', why: kinds('Gehäuse, Räder und Motoren werden so ausgelegt, dass sie zueinander passen. Daraus entstehen alle $60$ Ausführungen.') },
    twist: { text: 'Für eine Versuchsanlage braucht man eine ganz andere Pumpe, genau zwei Stück.', right: 'diff-menge', why: few('Für zwei Stück baut niemand ein teures Werkzeug. Man setzt die Pumpe aus einfachen Einzelteilen und Kaufteilen zusammen.') },
  },
  {
    id: 'versuch', name: 'Gehäuse für ein Versuchsgerät',
    first: { text: 'Gebaut werden fünf gleiche Stück. Ein Werkstoff genügt.', right: 'diff-menge', why: few('Fünf Stück tragen kein eigenes Werkzeug. Gebogene Bleche und gekaufte Schrauben sind günstiger.') },
    twist: { text: 'Das Gerät geht in Serie, $250\\,000$ gleiche Gehäuse im Jahr.', right: 'integral-menge', why: many('Jetzt spart jedes weggelassene Teil $250\\,000$-mal Montage. Das Werkzeug verteilt sich auf viele Stücke.') },
  },
]
export const buildCaseById = (id: string) => BUILD_CASES.find((c) => c.id === id)
