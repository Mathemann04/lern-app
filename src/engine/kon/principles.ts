import type { Explanation } from '../quiz/types.ts'

// Grundsätze des Gestaltens (M15 Schritt 7; Vorlesung FGK 18–62): „Gerechtigkeiten“, Zielkonflikte, Kosten festlegen und verursachen. Alles in
// eigenen Worten, die Beispiele sind selbst ausgedacht. Aufgaben: generators/grundGerecht.ts, grundKosten.ts.

const e = (detailed: string, short: string): Explanation => ({ detailed, short })

// ---------------------------------------------------------------- „Gerechtigkeiten“

export type JusticeId = 'funktion' | 'beanspruchung' | 'werkstoff' | 'fertigung' | 'kosten' | 'montage' | 'pruefung' | 'recycling'
export type Justice = {
  readonly id: JusticeId
  readonly name: string
  // Was die Anforderung verlangt, ohne Punkt
  readonly means: string
  // Rückfrage, wenn sie fälschlich gewählt wurde
  readonly test: Explanation
}
export const JUSTICES: readonly Justice[] = [
  { id: 'funktion', name: 'funktionsgerecht', means: 'Das Teil erfüllt seine Aufgabe', test: e('Dabei ginge es darum, ob das fertige Teil im Gebrauch tut, was es soll. Wem hilft die Maßnahme hier?', 'Wem hilft die Maßnahme hier?') },
  { id: 'beanspruchung', name: 'beanspruchungsgerecht', means: 'Das Teil hält den Kräften stand', test: e('Dabei ginge es um Kräfte und darum, dass nichts bricht oder sich verbiegt. Welche Kraft wäre das hier?', 'Welche Kraft wäre das hier?') },
  { id: 'werkstoff', name: 'werkstoffgerecht', means: 'Die Gestalt passt zu den Stärken und Schwächen des Werkstoffs', test: e('Dabei ginge es um eine Stärke oder Schwäche des Werkstoffs. Welche wird hier genannt?', 'Welche Stärke oder Schwäche des Werkstoffs wird genannt?') },
  { id: 'fertigung', name: 'fertigungsgerecht', means: 'Das Teil lässt sich mit dem gewählten Verfahren ohne Probleme herstellen', test: e('Dabei ginge es darum, dass Gießer, Dreher oder Schweißer das Einzelteil gut herstellen können. Um wen geht es hier?', 'Um wen geht es hier?') },
  { id: 'kosten', name: 'kostengerecht', means: 'Das Teil ist nicht teurer als nötig', test: e('Dabei stünde das Geld im Vordergrund. Welcher Grund steht hier da?', 'Welcher Grund steht hier da?') },
  { id: 'montage', name: 'montagegerecht', means: 'Das Teil lässt sich leicht einbauen und mit anderen zusammensetzen', test: e('Dabei ginge es um das Zusammenbauen. Ist das hier der Zweck?', 'Geht es hier ums Zusammenbauen?') },
  { id: 'pruefung', name: 'prüfgerecht', means: 'Maße und Fehler lassen sich leicht kontrollieren', test: e('Dabei ginge es ums Messen oder darum, Fehler zu entdecken. Wird hier etwas kontrolliert?', 'Wird hier etwas kontrolliert?') },
  { id: 'recycling', name: 'recyclinggerecht', means: 'Die Werkstoffe lassen sich am Ende trennen und wieder nutzen', test: e('Dabei ginge es um die Zeit, wenn das Produkt ausgedient hat. Spielt sie hier eine Rolle?', 'Geht es hier um das Ende des Produkts?') },
]
export const justice = (id: JusticeId) => JUSTICES.find((j) => j.id === id)!

// Eine Maßnahme mit ihrem Zweck; der Zweck macht die Zuordnung eindeutig. Ohne Punkt
export type JusticeCase = { readonly id: string; readonly for: JusticeId; readonly text: string }
const c = (id: string, forId: JusticeId, text: string): JusticeCase => ({ id, for: forId, text })
export const JUSTICE_CASES: readonly JusticeCase[] = [
  c('ventil', 'funktion', 'Das Handrad ist so groß, dass man das Ventil auch mit Handschuhen zudrehen kann'),
  c('dichtung', 'funktion', 'Im Deckel liegt eine Dichtung, damit das Getriebe kein Öl verliert'),
  c('luefter', 'funktion', 'Die Flügel des Lüfters stehen schräg, damit er viel Luft bewegt'),
  c('henkel', 'funktion', 'Der Topf hat zwei breite Griffe, damit man ihn sicher tragen kann'),
  c('schublade', 'funktion', 'Die Schiene ist glatt, damit die Schublade im Alltag leicht läuft'),
  c('rundung', 'beanspruchung', 'Die Welle ist am Absatz stark gerundet, damit sie dort nicht bricht'),
  c('hochkant', 'beanspruchung', 'Der Träger steht hochkant, damit er sich unter der Last kaum biegt'),
  c('dicker', 'beanspruchung', 'Der Hebel ist am Gelenk am dicksten, weil dort die größte Belastung auftritt'),
  c('rippe', 'beanspruchung', 'Eine Rippe stützt die Konsole, damit sie unter dem Gewicht nicht abknickt'),
  c('feder', 'beanspruchung', 'Die Blattfeder hat keine Kerbe, damit sie Millionen Schwingungen übersteht'),
  c('keramik', 'werkstoff', 'Die Keramikdüse hat runde Ecken, weil Keramik an scharfen Kanten leicht springt'),
  c('salz', 'werkstoff', 'Der Beschlag am Boot ist aus Bronze, weil Baustahl im Salzwasser rostet'),
  c('hitze', 'werkstoff', 'Der Kunststoffhalter sitzt weit weg vom Auspuff, weil Kunststoff in der Hitze weich wird'),
  c('holz', 'werkstoff', 'Die Holzplatte hat Spiel im Rahmen, weil Holz bei Feuchte quillt'),
  c('kontakt', 'werkstoff', 'Zwischen Kupfer und Aluminium liegt Kunststoff, weil Aluminium neben Kupfer schnell zerfressen wird'),
  c('schraege', 'fertigung', 'Das Gussteil hat leicht schräge Wände, damit sich das Modell aus dem Sand ziehen lässt'),
  c('senkrecht', 'fertigung', 'Die Bohrung steht senkrecht auf der Fläche, damit der Bohrer nicht wegläuft'),
  c('radius', 'fertigung', 'Die Biegungen liegen weit auseinander, damit das Blech beim Biegen nicht ans Werkzeug stößt'),
  c('rille', 'fertigung', 'Vor dem Absatz sitzt eine Rille, damit die Schleifscheibe auslaufen kann'),
  c('brenner', 'fertigung', 'Um die Naht herum ist Platz, damit der Schweißbrenner gut hinkommt'),
  c('norm', 'kosten', 'Statt einer Sonderanfertigung wird eine Normschraube benutzt, weil sie nur wenige Cent kostet'),
  c('roh', 'kosten', 'Die Rückseite bleibt unbearbeitet, weil das Fräsen dort nur Geld verschlingt'),
  c('zehn', 'kosten', 'Für zehn Gehäuse wird geschweißt, weil sich eine teure Gießform nicht bezahlt macht'),
  c('grob', 'kosten', 'Das Außenmaß darf stark schwanken, weil jede engere Vorgabe den Preis erhöht'),
  c('billig', 'kosten', 'Der Fuß ist aus Baustahl, weil teurer Edelstahl hier keinen Nutzen bringt'),
  c('oben', 'montage', 'Alle Schrauben sitzen oben, damit niemand das Gerät beim Zusammenbauen umdrehen muss'),
  c('fase', 'montage', 'Das Wellenende ist abgeschrägt, damit sich das Lager leicht aufschieben lässt'),
  c('lage', 'montage', 'Der Deckel passt nur in einer Lage auf das Gehäuse, damit ihn niemand verkehrt aufsetzt'),
  c('schluessel', 'montage', 'Neben jeder Mutter ist Platz, damit der Schraubenschlüssel beim Anziehen passt'),
  c('stecker', 'montage', 'Die Kabel haben Stecker, damit man sie am Band mit einem Handgriff verbindet'),
  c('messen', 'pruefung', 'Zwei ebene Flächen liegen sich gegenüber, damit der Messschieber gut anliegt'),
  c('sichtbar', 'pruefung', 'Die Schweißnaht bleibt sichtbar, damit man Risse entdeckt'),
  c('lehre', 'pruefung', 'Die Bohrung geht ganz durch, damit man die Lehre von beiden Seiten einschieben kann'),
  c('dicht', 'pruefung', 'Der Behälter hat einen Anschluss, über den man vor der Auslieferung testet, ob er dicht ist'),
  c('schmelzen', 'recycling', 'Gehäuse und Knöpfe sind aus demselben Kunststoff, damit man sie später zusammen einschmelzen kann'),
  c('akku', 'recycling', 'Der Akku ist nur eingeklipst, damit er vor dem Verschrotten schnell herauskommt'),
  c('zeichen', 'recycling', 'Auf jedem Kunststoffteil steht seine Sorte, damit man alte Geräte richtig sortieren kann'),
  c('loesen', 'recycling', 'Kupfer und Stahl sind verschraubt statt verklebt, damit sie sich im Schrott trennen lassen'),
]
export const casesOf = (id: JusticeId) => JUSTICE_CASES.filter((x) => x.for === id)

// ---------------------------------------------------------------- Zielkonflikte

export type GoalId = 'gewicht' | 'kosten' | 'montage' | 'recycling' | 'leben' | 'reparatur' | 'genau'
export const GOALS: Readonly<Record<GoalId, { readonly up: string; readonly down: string }>> = {
  gewicht: { up: 'Das Produkt wird leichter', down: 'Das Produkt wird schwerer' },
  kosten: { up: 'Die Herstellung wird billiger', down: 'Die Herstellung wird teurer' },
  montage: { up: 'Das Zusammenbauen geht schneller', down: 'Das Zusammenbauen dauert länger' },
  recycling: { up: 'Die Stoffe lassen sich am Ende besser trennen', down: 'Die Stoffe lassen sich am Ende schlechter trennen' },
  leben: { up: 'Das Produkt hält länger', down: 'Das Produkt hält weniger lang' },
  reparatur: { up: 'Defekte Teile lassen sich leichter tauschen', down: 'Defekte Teile lassen sich schwerer tauschen' },
  genau: { up: 'Das Teil wird genauer', down: 'Das Teil wird ungenauer' },
}
export type Conflict = {
  readonly id: string
  readonly name: string
  // Maßnahme als ganzer Satz mit Punkt
  readonly measure: string
  // Ziele, die gewinnen, verlieren oder gleich bleiben; was strittig ist, steht in keiner Liste und wird nie angeboten
  readonly plus: readonly GoalId[]
  readonly minus: readonly GoalId[]
  readonly same: readonly GoalId[]
  readonly gainWhy: string
  readonly loseWhy: string
  // Wo sich die Maßnahme lohnt und wo nicht (ohne Punkt), mit Rückfrage
  readonly when: string
  readonly notWhen: string
  readonly notWhy: Explanation
}
export const CONFLICTS: readonly Conflict[] = [
  {
    id: 'mischbau',
    name: 'Autotür aus mehreren Werkstoffen',
    measure: 'Eine Autotür wird aus Aluminium, Stahl und Kunststoff verklebt statt ganz aus Stahlblech gebaut.',
    plus: ['gewicht'],
    minus: ['recycling', 'kosten'],
    same: ['genau'],
    gainWhy: 'Aluminium und Kunststoff wiegen viel weniger als Stahl.',
    loseWhy: 'Mehrere verklebte Werkstoffe sind aufwendig zu verbinden und am Ende kaum noch sauber zu trennen.',
    when: 'Bei einem Elektroauto, das mit jedem gesparten Kilogramm weiter kommt',
    notWhen: 'Bei der Tür eines Schuppens, die niemand bewegen muss',
    notWhy: e('Was brächte hier ein geringeres Gewicht?', 'Was brächte hier ein geringeres Gewicht?'),
  },
  {
    id: 'kleben',
    name: 'Eingeklebtes Display',
    measure: 'Das Display eines Handys wird eingeklebt statt verschraubt.',
    plus: ['montage'],
    minus: ['reparatur', 'recycling'],
    same: ['genau'],
    gainWhy: 'Ein Roboter legt den Klebstoff in Sekunden auf, es gibt keine Schrauben mehr.',
    loseWhy: 'Zum Wechseln muss man das Display erhitzen und abziehen, dabei bricht es leicht. Auch vor dem Einschmelzen kommt man schwer an die Einzelteile.',
    when: 'Bei einem Gerät, das flach und dicht sein muss und selten geöffnet wird',
    notWhen: 'Bei einem Messgerät, dessen Anzeige jedes Jahr gewechselt wird',
    notWhy: e('Stell dir den jährlichen Wechsel vor: Was macht der Klebstoff dabei?', 'Was macht der Klebstoff beim jährlichen Wechsel?'),
  },
  {
    id: 'dick',
    name: 'Doppelt so dicke Wand',
    measure: 'Die Wand eines Stahlbehälters im Freien wird doppelt so dick ausgeführt.',
    plus: ['leben'],
    minus: ['gewicht', 'kosten'],
    same: ['recycling', 'genau'],
    gainWhy: 'Der Rost braucht viel länger, bis er durch die Wand kommt.',
    loseWhy: 'Doppelt so viel Stahl wiegt doppelt so viel und kostet mehr.',
    when: 'Bei einem Tank, der fünfzig Jahre an derselben Stelle steht',
    notWhen: 'Bei einem Kanister, den man jeden Tag trägt',
    notWhy: e('Denk an den Menschen, der ihn trägt.', 'Denk an den Menschen, der ihn trägt.'),
  },
  {
    id: 'schleifen',
    name: 'Zusätzlich geschliffene Welle',
    measure: 'Eine Welle wird nach dem Drehen zusätzlich geschliffen.',
    plus: ['genau'],
    minus: ['kosten'],
    same: ['gewicht', 'recycling'],
    gainWhy: 'Schleifen erreicht viel engere Maße und glattere Flächen als normales Drehen.',
    loseWhy: 'Ein ganzer Arbeitsgang kommt dazu: noch eine Maschine, noch einmal aufspannen.',
    when: 'An der Stelle, auf der ein Wälzlager sitzt',
    notWhen: 'An dem Stück, das frei zwischen zwei Lagern liegt',
    notWhy: e('Was berührt die Welle an dieser Stelle?', 'Was berührt die Welle an dieser Stelle?'),
  },
  {
    id: 'module',
    name: 'Pumpe aus Modulen',
    measure: 'Eine Pumpe besteht aus drei verschraubten Modulen statt aus einem vergossenen Block.',
    plus: ['reparatur', 'recycling'],
    minus: ['montage', 'kosten'],
    same: ['genau'],
    gainWhy: 'Fällt ein Modul aus, schraubt man nur dieses ab. Am Ende kommt man an jeden Werkstoff heran.',
    loseWhy: 'Mehr Einzelteile, Schrauben und Dichtungen: Das kostet Geld und Handgriffe.',
    when: 'Bei einer großen Pumpe im Wasserwerk, die nie lange stehen darf',
    notWhen: 'Bei einer winzigen Pumpe für fünf Euro, die niemand öffnet',
    notWhy: e('Würde jemand für dieses Gerät ein Modul bestellen?', 'Würde jemand dafür ein Modul bestellen?'),
  },
  {
    id: 'titan',
    name: 'Kurbel aus Titan',
    measure: 'Eine Fahrradkurbel wird aus Titan statt aus Stahl hergestellt.',
    plus: ['gewicht'],
    minus: ['kosten'],
    same: ['montage', 'genau'],
    gainWhy: 'Titan wiegt nur gut halb so viel wie Stahl und ist trotzdem sehr fest.',
    loseWhy: 'Titan ist teuer und lässt sich nur langsam zerspanen.',
    when: 'Bei einem Rennrad, bei dem jedes Gramm zählt',
    notWhen: 'Bei einem Leihrad, das vor allem robust und billig sein soll',
    notWhy: e('Lies noch einmal, was bei diesem Rad zählt.', 'Was zählt bei diesem Rad?'),
  },
  {
    id: 'edelstahl',
    name: 'Halterung aus nichtrostendem Stahl',
    measure: 'Eine Halterung im Freien wird aus nichtrostendem statt aus einfachem Stahl gebaut.',
    plus: ['leben'],
    minus: ['kosten'],
    same: ['montage', 'gewicht'],
    gainWhy: 'Regen kann dem nichtrostenden Stahl kaum etwas anhaben.',
    loseWhy: 'Nichtrostender Stahl ist deutlich teurer als Baustahl.',
    when: 'An einer Brücke, wo ein Austausch sehr aufwendig wäre',
    notWhen: 'Im trockenen Keller, wo auch einfacher Stahl nicht rostet',
    notWhy: e('Wovor soll der bessere Stahl hier schützen?', 'Wovor soll der bessere Stahl hier schützen?'),
  },
  {
    id: 'aussparung',
    name: 'Hebel mit Aussparungen',
    measure: 'In einen Hebel aus Aluminium werden viele Taschen gefräst.',
    plus: ['gewicht'],
    minus: ['kosten'],
    same: ['montage', 'recycling'],
    gainWhy: 'Wo wenig Kraft wirkt, fehlt danach Material, und damit Gewicht.',
    loseWhy: 'Die Fräsmaschine läuft länger, und viel Aluminium wird zu Spänen.',
    when: 'Bei einem Hebel im Flugzeug, der bei jedem Flug mitfliegt',
    notWhen: 'Bei einem Hebel an einer Presse, die fest auf dem Boden steht',
    notWhy: e('Wer spart hier etwas, wenn der Hebel leichter ist?', 'Wer spart hier etwas am Gewicht?'),
  },
  {
    id: 'umspritzen',
    name: 'Umspritzter Metallstift',
    measure: 'Ein Metallstift wird mit Kunststoff umspritzt statt in das fertige Teil eingeschraubt.',
    plus: ['montage'],
    minus: ['recycling', 'reparatur'],
    same: ['gewicht'],
    gainWhy: 'Der Stift sitzt schon fest, wenn das Teil aus der Form kommt.',
    loseWhy: 'Metall und Kunststoff sitzen unlösbar ineinander.',
    when: 'Bei Millionen kleiner Stecker, die nie zerlegt werden',
    notWhen: 'Bei einem Teil, dessen Stift oft abbricht und gewechselt wird',
    notWhy: e('Wie bekäme man den alten Stift heraus?', 'Wie bekäme man den alten Stift heraus?'),
  },
  {
    id: 'duenn',
    name: 'Dünneres Gehäuse',
    measure: 'Das Gehäuse eines Mixers wird aus viel dünnerem Kunststoff gespritzt.',
    plus: ['kosten', 'gewicht'],
    minus: ['leben'],
    same: ['recycling', 'montage'],
    gainWhy: 'Weniger Kunststoff ist billiger, wiegt weniger und wird schneller fest.',
    loseWhy: 'Fällt der Mixer herunter, bekommt die dünne Wand eher einen Riss.',
    when: 'Bei einem Gerät, das fest eingebaut ist und nie herunterfällt',
    notWhen: 'Bei einem Gerät für die Baustelle',
    notWhy: e('Wie geht man auf einer Baustelle mit Geräten um?', 'Wie geht man auf einer Baustelle mit Geräten um?'),
  },
  {
    id: 'wechselakku',
    name: 'Akku mit Klappe',
    measure: 'Ein Kopfhörer bekommt einen Akku hinter einer Klappe statt eines fest eingelöteten.',
    plus: ['reparatur', 'recycling'],
    minus: ['kosten'],
    same: ['genau'],
    gainWhy: 'Den Akku nimmt man mit der Hand heraus, wenn er schwach wird oder das Gerät ausgedient hat.',
    loseWhy: 'Klappe, Kontakte und Dichtung kommen als Teile dazu.',
    when: 'Bei einem guten Kopfhörer, der viele Jahre benutzt werden soll',
    notWhen: 'Bei einem Gerät, das nur einmal benutzt und dann eingeschickt wird',
    notWhy: e('Wie oft würde man den Akku dort wechseln?', 'Wie oft würde man den Akku dort wechseln?'),
  },
  {
    id: 'einprofil',
    name: 'Überall dasselbe Profil',
    measure: 'Ein Gestell wird überall aus demselben kräftigen Rohr geschweißt statt aus fünf passend gewählten Größen.',
    plus: ['kosten'],
    minus: ['gewicht'],
    same: ['recycling', 'genau'],
    gainWhy: 'Eine einzige Sorte lässt sich günstig einkaufen und lagern, die Säge muss nicht umgestellt werden.',
    loseWhy: 'An vielen Stellen ist das Rohr dicker, als es die Last verlangt.',
    when: 'Bei drei Werkbänken für die eigene Halle',
    notWhen: 'Bei einem Rahmen für ein Lastenrad',
    notWhy: e('Wer bewegt das Gestell hier jeden Tag?', 'Wer bewegt das Gestell hier jeden Tag?'),
  },
]

// ---------------------------------------------------------------- Kosten festlegen und verursachen

export type CostRole = 'fest' | 'verursacht'
export const COST_ROLES: readonly { readonly id: CostRole; readonly name: string; readonly test: Explanation }[] = [
  { id: 'fest', name: 'legt spätere Kosten fest', test: e('Wird hier etwas entschieden, das andere später bezahlen müssen, oder wird hier schon bezahlt?', 'Wird hier entschieden oder bezahlt?') },
  { id: 'verursacht', name: 'hier fallen die Kosten an', test: e('Wie viel Geld ist in diesem Moment ausgegeben: das für Material und Maschinen oder nur ein paar Minuten am Bildschirm?', 'Wie viel Geld ist in diesem Moment ausgegeben?') },
]
export type CostAct = { readonly id: string; readonly role: CostRole; readonly text: string }
const a = (id: string, role: CostRole, text: string): CostAct => ({ id, role, text })
export const COST_ACTS: readonly CostAct[] = [
  a('werkstoff', 'fest', 'In der Zeichnung nichtrostenden Stahl vorschreiben'),
  a('toleranz', 'fest', 'Für eine Bohrung eine sehr enge Toleranz eintragen'),
  a('verfahren', 'fest', 'Entscheiden, dass das Gehäuse gegossen wird'),
  a('teile', 'fest', 'Das Getriebe mit acht statt zwölf Teilen entwerfen'),
  a('gestalt', 'fest', 'Die Wanddicke eines Deckels wählen'),
  a('rauheit', 'fest', 'Auf der Zeichnung eine geschliffene Fläche verlangen'),
  a('schrauben', 'fest', 'Überall dieselbe Schraubengröße vorsehen'),
  a('einkauf', 'verursacht', 'Zwanzig Tonnen Stahl kaufen'),
  a('fraesen', 'verursacht', 'Tausend Gehäuse auf der Fräsmaschine bearbeiten'),
  a('schleifen', 'verursacht', 'Eine Schicht lang Wellen schleifen'),
  a('montieren', 'verursacht', 'Am Band Pumpen zusammenschrauben'),
  a('lackieren', 'verursacht', 'Alle Gehäuse in der Lackieranlage spritzen'),
  a('giessen', 'verursacht', 'In der Gießerei den Ofen heizen und Teile gießen'),
  a('zukauf', 'verursacht', 'Fertige Elektromotoren beim Zulieferer bestellen'),
]

// ---------------------------------------------------------------- Zielkosten vom Marktpreis her

// Was Kunden zahlen (€), davon ab: Gewinn und Vertrieb (€); der Entwurf kostet bisher zu viel (€). Alle Zahlen erfunden
export type TargetCase = { readonly id: string; readonly product: string; readonly price: number; readonly profit: number; readonly sales: number; readonly draft: number }
const t = (id: string, product: string, price: number, profit: number, sales: number, draft: number): TargetCase => ({ id, product, price, profit, sales, draft })
export const TARGET_CASES: readonly TargetCase[] = [
  t('kocher', 'Wasserkocher', 40, 4, 12, 31),
  t('bohrer', 'Bohrmaschine', 120, 12, 38, 86),
  t('lampe', 'Schreibtischlampe', 60, 9, 16, 44),
  t('pumpe', 'Gartenpumpe', 150, 20, 45, 104),
  t('waage', 'Küchenwaage', 30, 3, 9, 25),
  t('schloss', 'Fahrradschloss', 50, 8, 14, 36),
  t('saege', 'Stichsäge', 90, 10, 28, 63),
  t('heizer', 'Heizlüfter', 70, 6, 22, 51),
  t('kompressor', 'Kompressor', 200, 25, 55, 143),
  t('mixer', 'Standmixer', 80, 12, 23, 56),
  t('zange', 'Rohrzange', 35, 5, 10, 27),
  t('presse', 'Saftpresse', 110, 14, 31, 79),
]
export const targetCost = (x: TargetCase) => x.price - x.profit - x.sales
