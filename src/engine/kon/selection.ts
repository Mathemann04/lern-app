// Verfahren auswählen (M15 Schritt 1b, Thema „Produktion und Verfahrenswahl“): Anlässe (Vorlesung GL 6), Weg zur Entscheidung,
// Vergleich mit Zahlen (die Idee aus GL 7: mit der Stückzahl wechselt das Verfahren) und die Wirkung von Maßnahmen auf Zeit, Kosten
// und Qualität (GL 9). Alle Fälle und Zahlen sind eigene Beispiele.

// ---------------------------------------------------------------- Anlässe

export type ReasonKind = 'neu' | 'geaendert' | 'menge' | 'technik' | 'keiner'
export const OCCASIONS: Readonly<Record<ReasonKind, { readonly name: string; readonly test: string; readonly why: string }>> = {
  neu: { name: 'Neues Produkt', test: 'Dann gäbe es das Produkt bisher noch nicht.', why: 'Für ein neues Produkt gibt es noch kein Verfahren. Man muss eines wählen.' },
  geaendert: { name: 'Teil stark geändert', test: 'Dann sähe das Teil anders aus als vorher oder bestünde aus etwas anderem.', why: 'Passen Gestalt oder Werkstoff nicht mehr, passt oft auch das alte Verfahren nicht mehr.' },
  menge: { name: 'Mehr Stück nötig', test: 'Dann bliebe das Teil gleich, man bräuchte nur viel mehr davon.', why: 'Bei großer Menge lohnen sich Werkzeuge und Anlagen, die sich vorher nicht gelohnt haben.' },
  technik: { name: 'Verfahren technisch überholt', test: 'Dann blieben Teil und Menge gleich, aber andere Verfahren wären inzwischen deutlich besser.', why: 'Gibt es inzwischen ein besseres Verfahren, fertigt man mit dem alten zu teuer oder zu ungenau.' },
  keiner: { name: 'Kein Anlass', test: 'Dann änderte sich nichts an Teil, Menge oder Technik.', why: 'Teil, Menge und Technik bleiben gleich. Das Verfahren passt noch.' },
}

export type OccasionCase = { readonly id: string; readonly kind: ReasonKind; readonly text: string }
export const OCCASION_CASES: readonly OccasionCase[] = [
  { id: 'emotor', kind: 'neu', text: 'Ein Fahrradhersteller baut zum ersten Mal selbst einen Elektromotor' },
  { id: 'wasserstoff', kind: 'neu', text: 'Eine Pumpenfabrik entwickelt ihre erste Pumpe für Wasserstoff' },
  { id: 'handy', kind: 'neu', text: 'Ein junger Betrieb erfindet eine Halterung fürs Handy, die es noch nicht gibt' },
  { id: 'schrauber', kind: 'neu', text: 'Ein Werkzeughersteller bringt seinen ersten Akkuschrauber heraus' },
  { id: 'drohne', kind: 'neu', text: 'Eine Firma für Modellflugzeuge steigt in den Bau von Drohnen ein' },
  { id: 'kunststoff', kind: 'geaendert', text: 'Ein Lampenhalter aus Stahl soll künftig aus Kunststoff sein' },
  { id: 'rippen', kind: 'geaendert', text: 'Ein Getriebedeckel bekommt Kühlrippen und viel dünnere Wände' },
  { id: 'einteilig', kind: 'geaendert', text: 'Aus drei verschraubten Blechen soll ein einziges Teil werden' },
  { id: 'hohl', kind: 'geaendert', text: 'Ein Hebel wird leichter gebaut und ist jetzt innen hohl' },
  { id: 'verzahnung', kind: 'geaendert', text: 'Eine glatte Welle wird dicker und erhält eine Verzahnung' },
  { id: 'autobauer', kind: 'menge', text: 'Ein einzeln gefrästes Zahnrad bestellt nun ein Autobauer in großer Zahl' },
  { id: 'zehnfach', kind: 'menge', text: 'Eine Halterung verkauft sich zehnmal so gut wie geplant' },
  { id: 'europa', kind: 'menge', text: 'Dasselbe Ventil wird statt in einem Land nun in ganz Europa verkauft' },
  { id: 'kurbel', kind: 'menge', text: 'Aus der Kleinserie einer Kurbel wird eine Großserie' },
  { id: 'gehaeuse', kind: 'menge', text: 'Für ein Gehäuse kommen statt hundert nun zwanzigtausend Bestellungen im Jahr' },
  { id: 'ersatzteile', kind: 'technik', text: 'Die alte Anlage arbeitet ungenau, neue Anlagen fertigen dasselbe Teil besser und schneller' },
  { id: 'saegen', kind: 'technik', text: 'Bleche werden noch von Hand gesägt, alle anderen Betriebe nutzen längst den Laser' },
  { id: 'schweissen', kind: 'technik', text: 'Dasselbe Teil lässt sich heute in einem Zehntel der Zeit schweißen' },
  { id: 'fuenf', kind: 'technik', text: 'Was der Betrieb in fünf Arbeitsgängen fertigt, geht heute in einem' },
  { id: 'schnitzen', kind: 'technik', text: 'Modelle werden noch von Hand geschnitzt, obwohl es schnelle Fräsmaschinen dafür gibt' },
  { id: 'name', kind: 'keiner', text: 'Ein Produkt bekommt einen neuen Namen und eine andere Verpackung' },
  { id: 'umzug', kind: 'keiner', text: 'Die Verwaltung zieht in ein neues Bürogebäude' },
  { id: 'leitung', kind: 'keiner', text: 'Der Einkauf bekommt eine neue Leitung' },
  { id: 'katalog', kind: 'keiner', text: 'Der Katalog wird neu gestaltet und gedruckt' },
  { id: 'webseite', kind: 'keiner', text: 'Die Firma erneuert ihre Internetseite, Bestellungen bleiben gleich' },
]

// ---------------------------------------------------------------- Weg zur Entscheidung

// Eigene Festlegung (die Notizen nennen den Ablauf der Folien nicht, Frage im Plan): Jeder Schritt braucht den davor.
export type SelectionStep = { readonly id: string; readonly text: string; readonly why: string }
export const SELECTION_STEPS: readonly SelectionStep[] = [
  { id: 'anlass', text: 'Anlass erkennen', why: 'Ohne Anlass bleibt man beim alten Verfahren.' },
  { id: 'anforderungen', text: 'Anforderungen an das Teil aufschreiben', why: 'Werkstoff, Maße, Genauigkeit und Stückzahl entscheiden, was infrage kommt.' },
  { id: 'sammeln', text: 'Mögliche Verfahren sammeln', why: 'Vergleichen kann man nur, was auf der Liste steht.' },
  { id: 'streichen', text: 'Verfahren streichen, die das Teil nicht herstellen können', why: 'Was technisch nicht geht, muss man nicht berechnen.' },
  { id: 'vergleichen', text: 'Zeit, Kosten und Qualität der übrigen vergleichen', why: 'Erst jetzt lohnt sich das Rechnen.' },
  { id: 'entscheiden', text: 'Für ein Verfahren entscheiden', why: 'Gewählt wird der beste Kompromiss.' },
  { id: 'erproben', text: 'Erste Teile fertigen und prüfen', why: 'So zeigt sich, ob das gewählte Verfahren hält, was es verspricht.' },
  { id: 'serie', text: 'Serie starten', why: 'Erst wenn die ersten Teile gut sind.' },
]

// ---------------------------------------------------------------- Vergleich mit Zahlen

// tolerance: so genau wird das Teil sicher (± mm); setup: einmalige Kosten für Werkzeuge und Einrichten (€); unit: Kosten je Stück (€)
export type Option = { readonly name: string; readonly tolerance: number; readonly setup: number; readonly unit: number }
export type SelectionCase = { readonly id: string; readonly part: string; readonly the: string; readonly needs: number; readonly options: readonly Option[] }
// Zahlen frei erfunden, nur ihre Reihenfolge ist typisch. Genau ein Verfahren je Fall ist zu ungenau (und je Stück billig).
export const SELECTION_CASES: readonly SelectionCase[] = [
  {
    id: 'zahnrad', part: 'Zahnrad aus Stahl', the: 'das Zahnrad', needs: 0.1,
    options: [
      { name: 'Fräsen', tolerance: 0.05, setup: 500, unit: 40 },
      { name: 'Schmieden und Fräsen', tolerance: 0.05, setup: 16000, unit: 22 },
      { name: 'Präzisionsschmieden', tolerance: 0.08, setup: 90000, unit: 10 },
      { name: 'Schmieden ohne Nacharbeit', tolerance: 1, setup: 14000, unit: 8 },
    ],
  },
  {
    id: 'halter', part: 'Halter aus Aluminium', the: 'der Halter', needs: 0.3,
    options: [
      { name: '3D-Drucken', tolerance: 0.2, setup: 100, unit: 70 },
      { name: 'Fräsen', tolerance: 0.05, setup: 1500, unit: 30 },
      { name: 'Druckgießen', tolerance: 0.2, setup: 40000, unit: 4 },
      { name: 'Sandgießen', tolerance: 1.5, setup: 1200, unit: 9 },
    ],
  },
  {
    id: 'kappe', part: 'Kappe aus Kunststoff', the: 'die Kappe', needs: 0.4,
    options: [
      { name: '3D-Drucken', tolerance: 0.3, setup: 50, unit: 24 },
      { name: 'Fräsen', tolerance: 0.1, setup: 800, unit: 14 },
      { name: 'Spritzgießen', tolerance: 0.1, setup: 28000, unit: 1 },
      { name: 'Folie warm in eine Form saugen', tolerance: 2, setup: 700, unit: 2 },
    ],
  },
  {
    id: 'winkel', part: 'Winkel aus Stahlblech', the: 'der Winkel', needs: 0.3,
    options: [
      { name: 'Laserschneiden und Biegen', tolerance: 0.2, setup: 150, unit: 8 },
      { name: 'Stanzen und Biegen einzeln', tolerance: 0.2, setup: 5000, unit: 3 },
      { name: 'Stanzen und Biegen in einem Werkzeug', tolerance: 0.1, setup: 30000, unit: 0.5 },
      { name: 'Schneiden und Biegen von Hand', tolerance: 2, setup: 60, unit: 5 },
    ],
  },
  {
    id: 'buchse', part: 'Buchse aus Stahl', the: 'die Buchse', needs: 0.08,
    options: [
      { name: 'Drehen einzeln', tolerance: 0.02, setup: 200, unit: 12 },
      { name: 'Drehen am Automaten', tolerance: 0.03, setup: 4000, unit: 5 },
      { name: 'Sintern', tolerance: 0.05, setup: 32000, unit: 1.5 },
      { name: 'Sandgießen', tolerance: 1.2, setup: 1000, unit: 4 },
    ],
  },
  {
    id: 'griff', part: 'Griff aus Zink', the: 'der Griff', needs: 0.3,
    options: [
      { name: 'Fräsen', tolerance: 0.05, setup: 300, unit: 28 },
      { name: 'Kokillengießen und Fräsen', tolerance: 0.1, setup: 7000, unit: 12 },
      { name: 'Druckgießen', tolerance: 0.1, setup: 45000, unit: 2 },
      { name: 'Sandgießen', tolerance: 1.4, setup: 900, unit: 7 },
    ],
  },
]
export const selectionCase = (id: string) => SELECTION_CASES.find((c) => c.id === id)
// Zahlenvarianten: Kosten mit einem Faktor, auf glatte Werte gerundet
export const COST_FACTORS = [0.8, 0.9, 1, 1.2, 1.5] as const
const neat = (x: number): number => {
  if (x < 10) return Math.round(x * 2) / 2 || 0.5
  const step = 10 ** (Math.floor(Math.log10(x)) - 1)
  return Math.round(x / step) * step
}
export const optionsOf = (c: SelectionCase, factor: number): Option[] => c.options.map((o) => ({ ...o, setup: neat(o.setup * factor), unit: neat(o.unit * factor) }))
export const totalCost = (o: Option, count: number) => o.setup + o.unit * count
export const fits = (o: Option, c: SelectionCase) => o.tolerance <= c.needs
// günstigstes geeignetes Verfahren, null, wenn der Abstand zum nächsten unter 15 % liegt
export function cheapest(options: readonly Option[], c: SelectionCase, count: number): Option | null {
  const [a, b] = options.filter((o) => fits(o, c)).sort((x, y) => totalCost(x, count) - totalCost(y, count))
  return totalCost(b, count) >= 1.15 * totalCost(a, count) ? a : null
}
export const COUNTS = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000] as const
// „kon-auswahl:zahnrad,2,3-0-1-2“: Fall, Nummer des Faktors, Reihenfolge der Zeilen; ohne die Genauigkeit mit „k“ am Ende
export const selectionTableId = (c: SelectionCase, factor: number, rows: readonly number[], costsOnly = false) => `kon-auswahl:${c.id},${COST_FACTORS.indexOf(factor as (typeof COST_FACTORS)[number])},${rows.join('-')}${costsOnly ? ',k' : ''}`

// ---------------------------------------------------------------- Zeit, Kosten, Qualität

export type Goal = 'zeit' | 'kosten' | 'qualitaet'
export const GOALS: readonly Goal[] = ['zeit', 'kosten', 'qualitaet']
export const GOAL_NAME: Readonly<Record<Goal, string>> = { zeit: 'Zeit', kosten: 'Kosten', qualitaet: 'Qualität' }
// 1 besser (schneller, billiger, genauer), −1 schlechter, 0 etwa gleich
export type Effect = 1 | 0 | -1
export type Trade = { readonly id: string; readonly text: string; readonly effects: Readonly<Record<Goal, Effect>>; readonly because: string }
const trade = (id: string, text: string, zeit: Effect, kosten: Effect, qualitaet: Effect, because: string): Trade => ({ id, text, effects: { zeit, kosten, qualitaet }, because })
// nur Maßnahmen mit klarer Wirkung
export const TRADES: readonly Trade[] = [
  trade('laeppen', 'Dichtfläche nach dem Fräsen noch läppen', -1, -1, 1, 'Ein Arbeitsgang mehr macht die Fläche glatt und dicht, kostet aber Zeit und Geld.'),
  trade('vorschub', 'Beim Drehen mit mehr Vorschub arbeiten', 1, 1, -1, 'Der Drehmeißel läuft schneller am Teil entlang. Das spart Zeit und Geld, hinterlässt aber tiefere Rillen.'),
  trade('schleifen', 'Welle nach dem Drehen zusätzlich schleifen', -1, -1, 1, 'Schleifen macht die Welle genauer und glatter, ist aber ein Arbeitsgang mehr.'),
  trade('messen', 'Jedes Teil messen statt nur jedes hundertste', -1, -1, 1, 'Schlechte Teile fallen alle auf. Das Messen braucht aber Zeit und Personal.'),
  trade('nacht', 'Eilauftrag zusätzlich nachts fertigen', 1, -1, 0, 'Der Auftrag ist früher fertig, doch Nachtarbeit kostet Zuschläge. Am Teil ändert sich nichts.'),
  trade('zweite', 'Auftrag auf eine zweite, gemietete Maschine verteilen', 1, -1, 0, 'Zwei Maschinen sind früher fertig, die Miete kommt dazu. Die Teile werden gleich gut.'),
  trade('eilbote', 'Fehlendes Material mit dem Eilboten holen', 1, -1, 0, 'Man wartet kürzer und zahlt mehr für die Lieferung. Das Material ist dasselbe.'),
  trade('werkstoff', 'Billigeres Material mit mehr Fehlstellen kaufen', 0, 1, -1, 'Der Einkauf wird billiger, die Teile werden schlechter. Bearbeitet wird genauso lange.'),
  trade('duenn', 'Beim 3D-Druck dünnere Schichten drucken', -1, -1, 1, 'Dünnere Schichten geben feinere Flächen, der Drucker braucht dafür mehr Schichten und mehr Zeit.'),
  trade('dick', 'Beim 3D-Druck dickere Schichten drucken', 1, 1, -1, 'Weniger Schichten sind schneller gedruckt, aber die Stufen werden sichtbar.'),
  trade('schiff', 'Zukaufteile mit dem Schiff statt mit dem Flugzeug holen', -1, 1, 0, 'Das Schiff ist billiger und braucht länger. Die Teile sind dieselben.'),
  trade('grat', 'Scharfe Kanten nicht mehr entgraten', 1, 1, -1, 'Ein Arbeitsgang fällt weg, dafür bleiben scharfe Kanten stehen.'),
  trade('sammeln', 'Aufträge sammeln, um die Maschine seltener umzurüsten', -1, 1, 0, 'Weniger Umrüsten spart Geld. Dafür warten die Teile länger, bis genug Aufträge da sind.'),
  trade('maschine', 'Gleich schnelle, aber genauere Maschine kaufen', 0, -1, 1, 'Die Teile werden genauer. Schneller geht es nicht, und die Maschine kostet Geld.'),
  trade('lack', 'Gehäuse zweimal statt einmal lackieren', -1, -1, 1, 'Die zweite Schicht schützt besser, braucht aber Lack, Arbeit und Zeit zum Trocknen.'),
  trade('schlichten', 'Den letzten feinen Schnitt beim Fräsen weglassen', 1, 1, -1, 'Ein Schnitt weniger spart Zeit und Geld, die Fläche bleibt gröber.'),
]
export const tradeById = (id: string) => TRADES.find((t) => t.id === id)!
export const worseGoals = (t: Trade) => GOALS.filter((g) => t.effects[g] < 0)
export const betterGoals = (t: Trade) => GOALS.filter((g) => t.effects[g] > 0)
const EFFECT_LETTER: Readonly<Record<string, string>> = { '1': 'b', '0': 'g', '-1': 's' }
export const EFFECT_OF: Readonly<Record<string, Effect>> = { b: 1, g: 0, s: -1 }
export const triangleId = (t?: Trade) => (t ? `kon-dreieck:${GOALS.map((g) => EFFECT_LETTER[t.effects[g]]).join('')}` : 'kon-dreieck')
