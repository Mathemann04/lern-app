// Fehlerkette (M15 Schritt 3a, Vorlesung FGK-V 300–303): Quelle, Handlung, Fehler, Folge. Je früher man eingreift, desto besser. Frei
// erfundene Fälle; measures: Maßnahme je Glied, prevents = die beste (an der Quelle).

export type ChainLink = 'quelle' | 'handlung' | 'fehler' | 'folge'
export const CHAIN_LINKS: readonly ChainLink[] = ['quelle', 'handlung', 'fehler', 'folge']
export const LINK_NAME: Readonly<Record<ChainLink, string>> = { quelle: 'Quelle', handlung: 'Handlung', fehler: 'Fehler', folge: 'Folge' }
export const LINK_MEANS: Readonly<Record<ChainLink, string>> = {
  quelle: 'Die Gestalt lässt den Fehler zu.',
  handlung: 'Jemand macht einen falschen Griff.',
  fehler: 'Das Teil sitzt falsch.',
  folge: 'Etwas geht kaputt oder funktioniert nicht.',
}
export type ErrorChain = {
  readonly id: string
  readonly name: string
  readonly steps: Readonly<Record<ChainLink, string>>
  // Maßnahme an der Quelle
  readonly prevents: string
}
export const ERROR_CHAINS: readonly ErrorChain[] = [
  { id: 'ventil', name: 'Ventil', steps: { quelle: 'Der Deckel hat ein regelmäßiges Bohrbild, aber nur eine richtige Lage', handlung: 'Jemand legt den Deckel verdreht auf', fehler: 'Der Deckel ist verdreht festgeschraubt', folge: 'Das Ventil öffnet in die falsche Richtung' }, prevents: 'Eine Bohrung im Deckel und im Gehäuse versetzen' },
  { id: 'stecker', name: 'Ladegerät', steps: { quelle: 'Plus- und Minusstecker sind gleich geformt', handlung: 'Jemand greift zum falschen Stecker', fehler: 'Plus und Minus sind vertauscht angeschlossen', folge: 'Beim Einschalten brennt die Elektronik durch' }, prevents: 'Die beiden Stecker verschieden formen' },
  { id: 'filter', name: 'Ölfilter', steps: { quelle: 'Der Filter passt von beiden Seiten in den Halter', handlung: 'Jemand schiebt den Filter verkehrt herum hinein', fehler: 'Der Filter sitzt gegen die Fließrichtung', folge: 'Der Motor bekommt zu wenig Öl' }, prevents: 'Den Halter so formen, dass der Filter nur von einer Seite passt' },
  { id: 'halter', name: 'Förderband', steps: { quelle: 'Hoher und niedriger Halter haben denselben Lochabstand', handlung: 'Jemand nimmt den Halter aus der falschen Kiste', fehler: 'Hoher und niedriger Halter sind vertauscht montiert', folge: 'Das Band läuft schief und reißt' }, prevents: 'Einem Halter einen anderen Lochabstand geben' },
  { id: 'feder', name: 'Bremse', steps: { quelle: 'Weiche und harte Feder sind gleich lang und gleich dick', handlung: 'Jemand setzt die weiche statt der harten Feder ein', fehler: 'In der Bremse sitzt die weiche Feder', folge: 'Die Bremse hält nicht' }, prevents: 'Beide Federn verschieden dick machen, sodass jede nur an ihren Platz passt' },
  { id: 'schlauch', name: 'Waschmaschine', steps: { quelle: 'Zulauf und Ablauf haben denselben Anschluss', handlung: 'Jemand steckt den Schlauch auf den falschen Anschluss', fehler: 'Zulauf und Ablauf sind vertauscht', folge: 'Das Wasser läuft in die Küche' }, prevents: 'Zulauf und Ablauf verschieden groß ausführen' },
  { id: 'dichtung', name: 'Pumpe', steps: { quelle: 'Die Dichtung hat eine Lippe, passt aber auch umgedreht', handlung: 'Jemand legt die Dichtung falsch herum ein', fehler: 'Die Lippe der Dichtung zeigt nach außen', folge: 'Die Pumpe verliert Wasser' }, prevents: 'Der Dichtung am Rand eine Nase geben, die nur auf einer Seite Platz findet' },
  { id: 'schrauben', name: 'Getriebe', steps: { quelle: 'Kurze und lange Schraube haben dasselbe Gewinde', handlung: 'Jemand dreht die lange Schraube in das kurze Loch', fehler: 'Die lange Schraube steckt am falschen Platz', folge: 'Ein Zahnrad schleift an der Schraube und bricht' }, prevents: 'Überall dieselbe Schraube vorsehen' },
]
