import { euroTex, numberTex } from '../kon/format.ts'
import { type Option, selectionCase, totalCost } from '../kon/selection.ts'
import type { Card } from './cards.ts'
import { KON_BIEGEN_CARDS } from './konBiegenCards.ts'
import { KON_KOSTEN_CARDS } from './konKostenCards.ts'
import { KON_MONTAGE_CARDS } from './konMontageCards.ts'
import { KON_ADDITIV_CARDS } from './konDruckCards.ts'
import { KON_DRUCKTEILE_CARDS } from './konDruckteilCards.ts'
import { KON_DIN_CARDS } from './konDinCards.ts'
import { KON_GRUND_CARDS } from './konGrundCards.ts'
import { KON_FUEGEN_CARDS } from './konFuegenCards.ts'
import { KON_SPANTEILE_CARDS } from './konSpanteileCards.ts'
import { KON_UMFORM_CARDS } from './konUmformCards.ts'

// Lernkarten Konstruktion 1 (M15), ein Ordner je Thema; seit Schritt 1a „Form- und Gießverfahren“, seit 1b „Gusswerkstoffe und
// Gießbarkeit“ und „Produktion und Verfahrenswahl“, seit 2 „Kosten und Wirtschaftlichkeit“ (konKostenCards.ts), seit 3a „Montagegerecht
// gestalten“ (konMontageCards.ts), seit 3b „Gestaltung spanend gefertigter Teile“ (konSpanteileCards.ts). Wissenskarten mit Bild und Beispiel als Text; jeder Denkfehler des Themas steht auf einer Karte. In eigenen Worten nach
// docs/konstruktion/konstruktion-unterlagen.md und konstruktion-teil2.md.

const GIESS = 'kon-giessverfahren'
const GUSS = 'kon-gusswerkstoffe'
const PRODUKTION = 'kon-produktion'

// Beispiel zur Stückzahl: Zahlen und Ergebnisse aus der Engine (kon/selection.ts)
const GEAR = selectionCase('zahnrad')!.options
const offer = (o: Option) => `${o.name} (${euroTex(o.setup)} einmalig, ${euroTex(o.unit)} je Stück)`
const costLine = (o: Option, count: number) => `${o.name}: $${numberTex(o.setup)} + ${numberTex(count)} \\cdot ${numberTex(o.unit)} = ${numberTex(totalCost(o, count))}$, also ${euroTex(totalCost(o, count))}`

export const KON_CARD_LIST: readonly Card[] = [
  {
    id: 'kon-begriffe',
    topic: GIESS,
    title: 'Form, Modell und Kern',
    level: 1,
    figures: ['kon-form:buchse,z-hohlraum'],
    rules: [],
    formulas: [],
    memo: 'Das Modell sieht aus wie das Teil. Die Form ist der Hohlraum dazu. Der Kern hält innen Platz frei.',
    note: 'Verloren heißt: nur für einen Abguss. Das gilt für Form und Modell getrennt. Eine Sandform ist verloren, ihr Holzmodell nicht. Beim Feingießen und Vollformgießen ist beides verloren. Eine Dauerform aus Metall braucht gar kein Modell.',
    examples: [
      {
        chemTask: 'Eine Buchse wird mit einem Holzmodell in Sand gegossen. Was ist danach verloren?',
        lines: [{ label: 'Form: aus Sand, wird zerschlagen, also verloren' }, { label: 'Kern: aus Sand, wird aus der Bohrung geklopft, also verloren' }, { label: 'Modell: war beim Gießen schon draußen, also Dauermodell' }],
      },
      {
        chemTask: 'Eine Kokille wird nach dem Guss geöffnet und wieder geschlossen. Welche Begriffe passen?',
        lines: [{ label: 'Form: aus Metall, bleibt erhalten, also Dauerform' }, { label: 'Modell: gibt es nicht, der Hohlraum ist in das Metall gearbeitet' }],
      },
    ],
    errors: ['kon-mis-form-modell', 'kon-mis-kern-aussen', 'kon-mis-modell-verloren', 'kon-mis-dauer-modell'],
  },
  {
    id: 'kon-einguss',
    topic: GIESS,
    title: 'Einguss, Speiser und Teilung',
    level: 1,
    figures: ['kon-form:flansch'],
    rules: [],
    formulas: [],
    memo: 'Durch den Einguss kommt die Schmelze hinein. Der Speiser liefert nach, wenn das Teil beim Erstarren schrumpft.',
    note: 'Der Speiser muss deshalb als Letzter erstarren. An der Teilungsebene trennt man die Form, damit das Modell heraus und der Kern hinein kann. Die Kernmarken sind Vertiefungen im Sand, in denen der Kern liegt.',
    examples: [
      {
        chemTask: 'Ein Speiser erstarrt früher als die dicke Nabe daneben. Was passiert?',
        lines: [{ label: 'Die Nabe schrumpft beim Erstarren' }, { label: 'Der Speiser ist schon fest und liefert nichts mehr' }, { label: 'In der Nabe bleibt ein Hohlraum (Lunker)' }],
      },
      {
        chemTask: 'Woran erkennst du im Schnittbild den Speiser?',
        lines: [{ label: 'Er sitzt direkt auf dem Gussteil, am besten über einer dicken Stelle' }, { label: 'Er hat keinen Lauf wie der Einguss, denn durch ihn wird nicht gegossen' }],
      },
    ],
    errors: ['kon-mis-speiser-einguss', 'kon-mis-speiser-zuerst', 'kon-mis-kernmarke', 'kon-mis-teilung', 'kon-mis-teil-verwechselt'],
  },
  {
    id: 'kon-sandguss',
    topic: GIESS,
    title: 'Sandguss von Hand in elf Schritten',
    level: 1,
    figures: ['kon-ablauf:flansch'],
    rules: [],
    formulas: [],
    memo: 'Hälfte für Hälfte formen, trennen, Modell heraus, Kern hinein, schließen, gießen.',
    note: 'Den Kern baut man früh, weil er aushärten muss. In die Form kommt er erst, wenn das Modell draußen ist. Einguss und Speiser werden mit dem Oberkasten eingeformt. Jeden Kasten verdichtet man gleich nach dem Füllen.',
    when: 'Handformen passt zu wenigen Teilen in jeder Größe.',
    examples: [
      {
        chemTask: 'In einer Bilderfolge liegt der Kern schon im Kasten, das Modell steckt noch im Sand. Stimmt die Folge?',
        lines: [{ label: 'Nein: Beide brauchen denselben Platz' }, { label: 'Richtig: erst Kästen trennen und Modell ziehen, dann Kern einlegen' }],
      },
      {
        chemTask: 'Der Unterkasten ist gefüllt. Was fehlt noch, bevor man ihn wendet?',
        lines: [{ label: 'Der Sand muss verdichtet werden, sonst fällt er heraus' }, { label: 'Dann zieht man ihn glatt, damit der Kasten auf dem Rücken sicher steht' }],
      },
    ],
    errors: ['kon-mis-kern-vor-ziehen', 'kon-mis-einguss-spaet', 'kon-mis-verdichten-spaet', 'kon-mis-modell-bleibt', 'kon-mis-ablauf'],
  },
  {
    id: 'kon-kerne',
    topic: GIESS,
    title: 'Kerne herstellen',
    level: 2,
    figures: ['kon-kerne:hot,cold,kalt'],
    rules: [],
    formulas: [],
    memo: 'Hot-Box härtet durch Wärme, Cold-Box durch einen Katalysator als Nebel oder Gas, Kalt-Harz von selbst bei Raumtemperatur.',
    note: 'In allen drei Verfahren verklebt ein Binder die Sandkörner im Kernkasten. Cold heißt nur, dass der Kasten nicht beheizt ist. Gekühlt wird nichts.',
    when: 'Heiße Kästen lohnen sich in Serie, Kalt-Harz passt zu großen Einzelkernen.',
    examples: [
      {
        chemTask: 'Drei Kernkästen stehen kalt da. Bei welchem Verfahren passiert trotzdem etwas?',
        lines: [{ label: 'Hot-Box: nichts, es fehlt die Wärme' }, { label: 'Cold-Box: erst, wenn der Katalysator durch den Sand strömt' }, { label: 'Kalt-Harz: der Sand wird von selbst hart, der Härter ist schon darin' }],
      },
      {
        chemTask: 'Der Kern für ein großes Maschinenbett wird genau einmal gebraucht. Welches Verfahren passt?',
        lines: [{ label: 'Hot-Box: ein riesiger beheizter Kasten aus Metall, viel zu teuer' }, { label: 'Kalt-Harz: ein einfacher Kasten aus Holz genügt, der Kern härtet in Ruhe aus' }],
      },
    ],
    errors: ['kon-mis-hotbox-kalt', 'kon-mis-coldbox-kaelte', 'kon-mis-kaltharz-gas'],
  },
  {
    id: 'kon-maske',
    topic: GIESS,
    title: 'Maschinen- und Maskenformen',
    level: 1,
    figures: ['kon-prinzip:maske'],
    rules: [],
    formulas: [],
    memo: 'Beim Maskenformen backt Sand mit Harz auf einer heißen Modellplatte zu dünnen Schalen. Zwei Schalen ergeben die Form.',
    note: 'Beim Maschinenformen füllt und verdichtet eine Anlage den Sand. Beide Verfahren nutzen ein Dauermodell, das vor dem Gießen weg ist, und lohnen sich für Serien. Ein festes Modell lässt sich nur ziehen, wenn nichts im Sand hängen bleibt.',
    examples: [
      {
        chemTask: 'Warum ist die Modellplatte beim Maskenformen aus Metall?',
        lines: [{ label: 'Sie wird geheizt und härtet das Harz im Sand' }, { label: 'Metall leitet die Wärme und hält das viele Heizen aus' }],
      },
      {
        chemTask: 'Beim Maschinenformen bleibt nach jedem Guss etwas übrig, das man wieder nutzt. Was?',
        lines: [{ label: 'Die Modellplatte: Sie verlässt die Form schon vor dem Gießen' }, { label: 'Der Sand: Er wird aufbereitet und neu verdichtet, die Form selbst ist zerstört' }],
      },
    ],
    errors: ['kon-mis-maske-kalt', 'kon-mis-modell-ziehen'],
  },
  {
    id: 'kon-feinguss',
    topic: GIESS,
    title: 'Feingießen und Vollformgießen',
    level: 1,
    figures: ['kon-prinzip:feinguss', 'kon-prinzip:vollform'],
    rules: [],
    formulas: [],
    memo: 'Beide Verfahren verbrauchen für jedes Teil ein Modell. Wachs schmilzt vor dem Gießen heraus, Schaumstoff vergast erst beim Gießen.',
    note: 'Es muss nichts Festes aus der Form gezogen werden. Deshalb geht es ohne Teilung und mit Hinterschneidungen. Feingießen ist sehr genau und für kleinere Teile da. Vollformgießen eignet sich für große, verwinkelte Einzelteile.',
    examples: [
      {
        chemTask: 'Ist die Form leer, wenn die Schmelze kommt?',
        lines: [{ label: 'Feingießen: ja, das Wachs ist ausgeschmolzen und die Schale gebrannt' }, { label: 'Vollformgießen: nein, das Schaummodell steckt noch darin, daher der Name' }],
      },
      {
        chemTask: 'Hundert Teile werden im Feinguss hergestellt. Wie viele Modelle aus Wachs braucht man?',
        lines: [{ label: 'Hundert, eines je Teil' }, { label: 'Sie entstehen schnell, weil man das Wachs in eine Form aus Metall spritzt' }],
      },
    ],
    errors: ['kon-mis-wachs-dauer', 'kon-mis-fein-geteilt', 'kon-mis-schaum-ziehen', 'kon-mis-fein-gross'],
  },
  {
    id: 'kon-kokille',
    topic: GIESS,
    title: 'Kokillen- und Niederdruckgießen',
    level: 1,
    figures: ['kon-prinzip:kokille', 'kon-prinzip:niederdruck'],
    rules: [],
    formulas: [],
    memo: 'In die Kokille läuft die Schmelze durch ihr Gewicht. Beim Niederdruckgießen schiebt leichter Gasdruck sie langsam von unten hinein.',
    note: 'Beide nutzen eine Form aus Metall und füllen ruhig. In der Kokille halten deshalb auch Sandkerne. Von unten gefüllte Teile schließen kaum Luft ein und werden dicht.',
    when: 'Zylinderköpfe mit Sandkernen, Felgen aus Aluminium.',
    examples: [
      {
        chemTask: 'Welches Verfahren passt zu einer Aluminiumfelge, die dicht und zäh sein muss?',
        lines: [{ label: 'Niederdruckgießen: ruhig von unten gefüllt, kaum Luft' }, { label: 'Der Druck bleibt, bis das Teil fest ist, und schiebt Schmelze nach' }],
      },
      {
        chemTask: 'Ein Zylinderkopf hat innen Kanäle für das Kühlwasser. Warum geht das in der Kokille?',
        lines: [{ label: 'Die Kanäle formen Kerne aus Sand' }, { label: 'Die Schmelze läuft ruhig ein, die Kerne bleiben ganz' }],
      },
    ],
    errors: ['kon-mis-kokille-druck', 'kon-mis-niederdruck-schnell', 'kon-mis-fuellung'],
  },
  {
    id: 'kon-druckguss',
    topic: GIESS,
    title: 'Druckgießen: Warm- und Kaltkammer',
    level: 2,
    figures: ['kon-prinzip:warmkammer', 'kon-prinzip:kaltkammer'],
    rules: [],
    formulas: [],
    memo: 'Ein Kolben schießt die Schmelze mit hohem Druck in eine Form aus Stahl. Das füllt dünne Wände, braucht aber hohe Stückzahlen.',
    note: 'Bei der Warmkammer stehen Kolben und Kammer ständig in der Schmelze. Das geht mit Zink, aber nicht mit Aluminium, denn es löst Eisen aus dem Stahl. Dafür gibt es die Kaltkammer. Stahl und Gusseisen schmelzen für Druckguss zu hoch, und Sandkerne hielten dem Druck nicht stand.',
    examples: [
      {
        chemTask: 'Ein dünnwandiges Gehäuse wird in Großserie gebraucht, einmal aus Zink und einmal aus Aluminium. Welche Kammer passt?',
        lines: [{ label: 'Zink: Warmkammer, sie füllt sich von selbst und ist am schnellsten' }, { label: 'Aluminium: Kaltkammer, die Schmelze berührt den Stahl nur kurz' }],
      },
      {
        chemTask: 'Warum gibt es keinen Druckguss aus Stahl?',
        lines: [{ label: 'Die Form ist selbst aus Stahl' }, { label: 'Flüssiger Stahl wäre für sie viel zu heiß, sie hielte nur kurz' }],
      },
    ],
    errors: ['kon-mis-warmkammer-alu', 'kon-mis-druck-schmelze', 'kon-mis-druck-kern', 'kon-mis-druck-dicht', 'kon-mis-schwerkraft-duenn'],
  },
  {
    id: 'kon-schleuder',
    topic: GIESS,
    title: 'Schleuder- und Stranggießen',
    level: 1,
    figures: ['kon-prinzip:schleuder', 'kon-prinzip:strang'],
    rules: [],
    formulas: [],
    memo: 'Schleudergießen macht runde, hohle Teile ohne Kern. Stranggießen macht endloses Halbzeug mit gleichem Querschnitt.',
    note: 'Beim Schleudern drückt die Fliehkraft die Schmelze an die Wand der drehenden Form. Die Menge der Schmelze bestimmt die Wanddicke. Beim Strang ist die Form unten offen, und das erstarrte Metall wird ständig abgezogen.',
    examples: [
      {
        chemTask: 'Rohr, Gehäuse, Vormaterial für Bleche: Was passt wozu?',
        lines: [{ label: 'Rohr: Schleudergießen, rund und hohl' }, { label: 'Vormaterial: Stranggießen, gleicher Querschnitt' }, { label: 'Gehäuse: keins von beiden, dafür braucht es eine geschlossene Form' }],
      },
      {
        chemTask: 'Ein geschleudertes Rohr soll dicker werden. Was ändert man?',
        lines: [{ label: 'Man gibt mehr Schmelze hinein, der äußere Durchmesser bleibt' }, { label: 'Einen Kern braucht es auch dann nicht' }],
      },
    ],
    errors: ['kon-mis-schleuder-kern', 'kon-mis-schleuder-unrund', 'kon-mis-strang-formteil'],
  },
  {
    id: 'kon-verfahrenswahl',
    topic: GIESS,
    title: 'Gießverfahren wählen',
    level: 2,
    figures: ['kon-baum'],
    rules: [],
    formulas: [],
    memo: 'Prüfe der Reihe nach Werkstoff, Stückzahl, Größe und Gestalt. Was nicht passt, scheidet aus.',
    note: 'Eine teure Form muss sich auf viele Teile verteilen. Beim Handformen ist die Form billig, dafür kostet jedes Teil viel Arbeitszeit. Feine Konturen kann Sand nicht abbilden. Ein Grund gegen ein Verfahren gilt nur, wenn er zu dessen Arbeitsweise passt.',
    examples: [
      {
        chemTask: 'Ein großes Ventilgehäuse aus Stahl wird zweimal gebraucht. Welches Verfahren passt?',
        lines: [{ label: 'Werkstoff: Stahl, Druckguss scheidet aus' }, { label: 'Stückzahl: zwei, jede Dauerform wäre zu teuer' }, { label: 'Größe: zu schwer für Feinguss' }, { label: 'Es bleibt: Sandguss mit Handformen, der Kern formt den Innenraum' }],
      },
      {
        chemTask: 'Ein Gehäuse aus Aluminium mit sehr dünnen Wänden wird $200\\,000$-mal gebraucht. Welches Verfahren passt?',
        lines: [{ label: 'Werkstoff: Aluminium, die Warmkammer scheidet aus' }, { label: 'Gestalt: sehr dünne Wände, ohne Druck erstarrt die Schmelze zu früh' }, { label: 'Stückzahl: hoch, die teure Form lohnt sich' }, { label: 'Es bleibt: Druckgießen mit der Kaltkammer' }],
      },
    ],
    errors: ['kon-mis-form-kleinserie', 'kon-mis-hand-grossserie', 'kon-mis-sand-fein', 'kon-mis-grund-fremd'],
  },

  // ---------------------------------------------------------------- Gusswerkstoffe und Gießbarkeit (Schritt 1b)
  {
    id: 'kon-gusseigenschaften',
    topic: GUSS,
    title: 'Zwei Gruppen von Eigenschaften',
    level: 1,
    figures: [],
    rules: [],
    formulas: [],
    memo: 'Gebrauchseigenschaften zählen beim fertigen Teil, Gießeigenschaften beim Gießen und Erstarren. Beide müssen passen.',
    note: 'Zu den Gießeigenschaften gehören Fließen, Form füllen, Speisen, die Neigung zu Warmrissen und die Aufnahme von Gasen. Das Gefüge entsteht erst in der Form: Eine dünne Wand kühlt schnell ab, bekommt feines Korn und wird je Fläche fester als eine dicke.',
    examples: [
      {
        chemTask: 'Ein Metall ist sehr fest, füllt aber dünne Wände schlecht. Was heißt das?',
        lines: [{ label: 'Fest: gute Gebrauchseigenschaft' }, { label: 'Füllt schlecht: schlechte Gießeigenschaft' }, { label: 'Für ein dünnwandiges Gussteil passt es deshalb nicht' }],
      },
      {
        chemTask: 'Zwei Proben aus demselben Teil sind verschieden fest. Wie kann das sein?',
        lines: [{ label: 'Die Legierung ist gleich' }, { label: 'Die dünne Wand kühlte schneller ab, ihr Korn ist feiner' }, { label: 'Feines Korn macht das Metall fester' }],
      },
    ],
    errors: ['kon-mis-gw-eigenschaft', 'kon-mis-gw-nur-legierung', 'kon-mis-gw-dick-fest'],
  },
  {
    id: 'kon-graphit',
    topic: GUSS,
    title: 'Graphit im Gusseisen',
    level: 1,
    figures: ['kon-gefuege:lamellen', 'kon-gefuege:kugeln', 'kon-gefuege:knoten'],
    rules: [],
    formulas: [],
    memo: 'Von oben nach unten: Lamellen dämpfen, machen aber spröde. Kugeln kerben kaum, das Eisen wird zäh. Knoten entstehen erst beim Glühen.',
    note: 'Gusseisen enthält viel Kohlenstoff, ein großer Teil davon liegt als Graphit im Eisen. Spitze Blättchen wirken wie Kerben. Etwas Magnesium in der Schmelze lässt Kugeln wachsen. Temperguss erstarrt ohne Graphit und wird erst durch langes Glühen zäh. Stahlguss enthält zu wenig Kohlenstoff für Graphit.',
    examples: [
      {
        chemTask: 'Unter dem Mikroskop siehst du dünne, gebogene Blättchen. Wofür passt das Gusseisen?',
        lines: [{ label: 'Blättchen: Lamellengraphit' }, { label: 'Es dämpft Schwingungen und ist billig, zum Beispiel für ein Maschinenbett' }, { label: 'Für Stöße ist es zu spröde' }],
      },
      {
        chemTask: 'Eine gegossene Kurbelwelle muss Stöße aushalten. Welche Gestalt soll der Graphit haben?',
        lines: [{ label: 'Spitze Lamellen kerben, daran reißt das Eisen ein' }, { label: 'Kugeln kerben kaum, also Kugelgraphit' }],
      },
    ],
    errors: ['kon-mis-gw-graphit', 'kon-mis-gw-lamelle-zaeh', 'kon-mis-gw-kugel-daempft', 'kon-mis-gw-temper'],
  },
  {
    id: 'kon-kurzzeichen',
    topic: GUSS,
    title: 'Kurzzeichen lesen',
    level: 1,
    figures: [],
    rules: [],
    formulas: [],
    memo: 'EN-GJS-400-15: Gusseisen, Kugelgraphit, Zugfestigkeit mindestens $400\\,\\frac{\\text{N}}{\\text{mm}^{2}}$, Bruchdehnung mindestens $15\\,\\%$.',
    note: 'GJ steht für Gusseisen. Der Buchstabe danach nennt den Graphit: L für Lamellen, S für Kugeln, M für Temperguss. Bei Lamellengraphit fehlt die zweite Zahl, weil das Eisen fast ohne Dehnung bricht. Stahlguss erkennt man an einem G vor der Stahlsorte.',
    examples: [
      {
        chemTask: 'Was sagt EN-GJL-200?',
        lines: [{ label: 'GJL: Gusseisen mit Lamellengraphit' }, { label: '200: Zugfestigkeit mindestens $200\\,\\frac{\\text{N}}{\\text{mm}^{2}}$' }, { label: 'keine zweite Zahl: kaum Dehnung vor dem Bruch' }],
      },
      {
        chemTask: 'EN-GJS-400-18 oder EN-GJS-700-2: Welche Sorte verbiegt sich eher, bevor sie bricht?',
        lines: [{ label: 'Die zweite Zahl ist die Bruchdehnung' }, { label: '$18\\,\\%$ ist viel mehr als $2\\,\\%$, also EN-GJS-400-18' }],
      },
    ],
    errors: ['kon-mis-gw-kurzzeichen'],
  },
  {
    id: 'kon-gusswahl',
    topic: GUSS,
    title: 'Gusswerkstoff wählen',
    level: 1,
    figures: [],
    rules: [],
    formulas: [],
    memo: 'Dämpfen: Lamellengraphit. Stöße: Kugelgraphit. Schweißen: Stahlguss. Leicht: Aluminium.',
    note: 'Gusseisen schmilzt niedrig, fließt gut und schrumpft wenig. Stahlguss ist zäh und schweißbar, aber schwer zu gießen: Er schmilzt höher und schrumpft etwa doppelt so stark wie Gusseisen mit Lamellengraphit. Aluminium ist leicht, wird aber in der Hitze weich.',
    when: 'Erst fragen, was das Teil können muss, dann, was sich gut gießen lässt.',
    examples: [
      {
        chemTask: 'An ein Gussteil sollen später Stahlrohre geschweißt werden. Welcher Werkstoff?',
        lines: [{ label: 'Gusseisen: zu viel Kohlenstoff, neben der Naht wird es hart und rissig' }, { label: 'Aluminium verbindet sich nicht brauchbar mit Stahl' }, { label: 'Also Stahlguss' }],
      },
      {
        chemTask: 'Ein Teil wird bei 700 °C betrieben und soll leicht sein. Geht Aluminiumguss?',
        lines: [{ label: 'Aluminium schmilzt bei rund 660 °C' }, { label: 'Bei 700 °C wäre es flüssig, also nein' }],
      },
    ],
    errors: ['kon-mis-gw-gusseisen-schweissen', 'kon-mis-gw-stahl-giesst-gut', 'kon-mis-gw-stahl-billig', 'kon-mis-gw-gewicht', 'kon-mis-gw-alu-heiss'],
  },
  {
    id: 'kon-fliessen',
    topic: GUSS,
    title: 'Fließen und Form füllen',
    level: 1,
    figures: ['kon-spirale:70,42'],
    rules: [],
    formulas: [],
    memo: 'Die Schmelze fließt, bis sie fest wird. Alles, was sie länger flüssig hält, bringt sie weiter.',
    note: 'Weiter kommt sie mit heißerer Schmelze, vorgewärmter Form, Sand statt Metall, dickeren Wänden und einer Legierung, die bei nur einer Temperatur erstarrt. Zu heiß ist auch schlecht: mehr Gas, mehr Oxid, mehr Schwindung. Gefüllt wird ruhig, am besten von unten. Fließvermögen heißt: wie weit. Formfüllungsvermögen heißt: wie genau die Ecken werden.',
    examples: [
      {
        chemTask: 'Eine Schmelze läuft statt in Sand in eine kalte Form aus Metall. Was ändert sich?',
        lines: [{ label: 'Metall leitet Wärme schneller weg als Sand' }, { label: 'Die Schmelze ist früher fest und kommt weniger weit' }, { label: 'Abhilfe: die Form vorwärmen' }],
      },
      {
        chemTask: 'Eine Legierung erstarrt zwischen 620 °C und 540 °C. Warum fließt sie schlecht?',
        lines: [{ label: 'Schon kurz unter 620 °C schwimmen Kristalle in der Schmelze' }, { label: 'Sie verhaken sich und bremsen den Strom' }],
      },
    ],
    errors: ['kon-mis-gw-heiss-kuerzer', 'kon-mis-gw-form-egal', 'kon-mis-gw-eutektisch', 'kon-mis-gw-heiss-besser', 'kon-mis-gw-fliessen-fuellen', 'kon-mis-gw-wild'],
  },
  {
    id: 'kon-schwindung',
    topic: GUSS,
    title: 'Schwindung in drei Phasen',
    level: 1,
    figures: ['kon-schwinden'],
    rules: [],
    formulas: [],
    memo: 'Metall schrumpft als Schmelze, beim Erstarren und als festes Teil.',
    note: 'Solange noch Schmelze da ist, füllt der Speiser den fehlenden Raum. Ist alles fest, wird das ganze Teil kleiner. Dagegen hilft kein Speiser, sondern ein Modell, das um das Schwindmaß größer ist. Bei Gusseisen wächst beim Erstarren Graphit und gleicht viel vom Schrumpfen aus.',
    examples: [
      {
        chemTask: 'Ein Gussteil ist dicht, aber zu kurz. Welche Phase wurde nicht beachtet?',
        lines: [{ label: 'Dicht: Beim Erstarren kam genug Schmelze nach' }, { label: 'Zu kurz: Das feste Teil ist beim Abkühlen geschrumpft' }, { label: 'Das Modell hätte um das Schwindmaß größer sein müssen' }],
      },
      {
        chemTask: 'In der dicken Nabe ist ein Hohlraum, die Maße stimmen. Welche Phase?',
        lines: [{ label: 'Die Maße stimmen, das Schwindmaß war also richtig' }, { label: 'Beim Erstarren fehlte der Nabe Nachschub aus dem Speiser' }],
      },
    ],
    errors: ['kon-mis-gw-schwund', 'kon-mis-gw-phasen'],
  },
  {
    id: 'kon-speisung',
    topic: GUSS,
    title: 'Speisen und Lunker vermeiden',
    level: 1,
    figures: ['kon-erstarren:hebel,1'],
    rules: [],
    formulas: [],
    memo: 'Dünn wird zuerst fest, dick zuletzt. Eine dicke Stelle ohne offenen Weg zum Speiser bekommt einen Lunker.',
    note: 'Der Speiser gehört auf die dicke Stelle und muss dicker sein als sie, damit er zuletzt fest wird. Dann sitzt der Hohlraum in ihm, und man sägt ihn ab. Beim Konstruieren hilft: Materialanhäufungen aussparen, Rippen versetzen und die Wände zum Speiser hin dicker werden lassen.',
    examples: [
      {
        chemTask: 'Zwei dicke Augen sind durch einen dünnen Steg verbunden. Ein Speiser sitzt auf dem linken Auge. Genügt das?',
        lines: [{ label: 'Der Steg ist zuerst fest und sperrt den Weg' }, { label: 'Das rechte Auge bekommt nichts mehr nach' }, { label: 'Es braucht einen eigenen Speiser' }],
      },
      {
        chemTask: 'Ein schmaler Speiser sitzt genau auf der dicken Nabe. Trotzdem gibt es einen Lunker. Warum?',
        lines: [{ label: 'Der schmale Speiser ist vor der Nabe fest' }, { label: 'Danach kann er nichts mehr liefern, er müsste dicker sein als die Nabe' }],
      },
    ],
    errors: ['kon-mis-gw-lunker-duenn', 'kon-mis-gw-speiser-ort', 'kon-mis-gw-speiser-klein', 'kon-mis-gw-dicker-besser'],
  },
  {
    id: 'kon-gussfehler',
    topic: GUSS,
    title: 'Gussfehler erkennen und vermeiden',
    level: 1,
    figures: ['kon-gussfehler:lunker', 'kon-gussfehler:gas', 'kon-gussfehler:kaltlauf', 'kon-gussfehler:warmriss', 'kon-gussfehler:einschluss'],
    rules: [],
    formulas: [],
    memo: 'Von oben nach unten: Lunker (zackig, Nachschub fehlte), Gasporen (rund, gelöstes Gas), Kaltlauf (zu früh fest), Warmriss (Schrumpfen behindert), Einschluss (Fremdes mitgerissen).',
    note: 'Denke immer in derselben Reihenfolge: Fehler, Ursache, Abhilfe. Die Gießerei ändert Schmelze, Form und Speiser. Die Konstruktion ändert die Gestalt: ähnliche Wanddicken, lange und runde Übergänge, keine Anhäufungen, große Flächen schräg. Spannungen durch ungleiches Abkühlen baut spannungsarmes Glühen ab.',
    examples: [
      {
        chemTask: 'Am scharfen Übergang vom dicken Flansch zur dünnen Wand klafft ein gezackter Riss. Was tun?',
        lines: [{ label: 'Warmriss: Dünn und dick kühlen verschieden schnell ab und ziehen aneinander' }, { label: 'Gießerei: Form und Kern, die beim Schrumpfen nachgeben' }, { label: 'Konstruktion: Wanddicken angleichen, Übergang lang und rund' }],
      },
      {
        chemTask: 'Ein Loch im Teil ist rund und glatt. Hilft ein größerer Speiser?',
        lines: [{ label: 'Rund und glatt: eine Gaspore, kein Lunker' }, { label: 'Ein Speiser hilft nicht, sondern Entgasen und trockene Formen' }],
      },
    ],
    errors: ['kon-mis-gw-lunker-pore', 'kon-mis-gw-riss-kalt', 'kon-mis-gw-gas-fest', 'kon-mis-gw-fehlerbild', 'kon-mis-gw-abhilfe', 'kon-mis-gw-massnahme'],
  },

  // ---------------------------------------------------------------- Produktion und Verfahrenswahl (Schritt 1b)
  {
    id: 'kon-wertlinie',
    topic: PRODUKTION,
    title: 'Wert über der Zeit',
    level: 1,
    figures: ['kon-wert:20,a2-10,l10,a4-25,l8,t3,a3-20'],
    rules: [],
    formulas: [],
    memo: 'Der Wert wächst nur beim Bearbeiten. Beim Liegen und beim Transport bleibt er gleich. So entsteht eine Treppe.',
    note: 'Nach oben steht der Wert, nach rechts die Zeit. Die Linie beginnt schon ein Stück über der Zeitachse, denn Rohstoffe und Zukaufteile haben schon Geld gekostet. Am Ende steht das fertige Produkt mit seinem höchsten Wert.',
    examples: [
      {
        chemTask: 'Ein Teil liegt acht Stunden im Lager. Was macht die Linie?',
        lines: [{ label: 'Am Teil ändert sich nichts' }, { label: 'Die Linie verläuft acht Stunden lang waagerecht, sie fällt nicht' }],
      },
      {
        chemTask: 'Warum beginnt die Linie bei 20 €?',
        lines: [{ label: 'So viel hat das eingekaufte Material gekostet' }, { label: 'Bearbeitet wurde noch nichts' }],
      },
    ],
    errors: ['kon-mis-pr-liegen-faellt', 'kon-mis-pr-liegen-waechst', 'kon-mis-pr-achsen', 'kon-mis-pr-start-null'],
  },
  {
    id: 'kon-durchlaufzeit',
    topic: PRODUKTION,
    title: 'Durchlaufzeit verkürzen',
    level: 1,
    figures: ['kon-treppe:20,a2-10,l10,a4-25,l8,t3,a3-20'],
    rules: [],
    formulas: [],
    memo: 'Die Durchlaufzeit ist die ganze Länge der Treppe: Bearbeiten, Liegen und Transport zusammen.',
    note: 'Meist wird nur ein kleiner Teil der Zeit wirklich gearbeitet. Deshalb bringt es viel mehr, Liegen und Transport zu kürzen, als die Maschine schneller zu machen. Der Wert am Ende bleibt dabei gleich, das Teil ist nur früher fertig.',
    examples: [
      {
        chemTask: 'Ein Teil wird 6 Stunden bearbeitet, liegt 40 Stunden und ist 4 Stunden unterwegs. Wie lang ist die Durchlaufzeit?',
        lines: [{ label: '$6\\,\\text{h} + 40\\,\\text{h} + 4\\,\\text{h} = 50\\,\\text{h}$' }, { label: 'Anteil der Arbeit: $\\frac{6}{50} = 12\\,\\%$' }],
      },
      {
        chemTask: 'Was spart mehr: doppelt so schnell arbeiten oder halb so lange liegen?',
        lines: [{ label: 'Doppelt so schnell arbeiten spart $3\\,\\text{h}$' }, { label: 'Halb so lange liegen spart $20\\,\\text{h}$' }],
      },
    ],
    errors: ['kon-mis-pr-durchlauf-arbeit', 'kon-mis-pr-durchlauf-teil', 'kon-mis-pr-schneller', 'kon-mis-pr-hebel', 'kon-mis-pr-endwert', 'kon-mis-pr-anteil'],
  },
  {
    id: 'kon-anlaesse',
    topic: PRODUKTION,
    title: 'Anlässe für die Auswahl',
    level: 1,
    figures: [],
    rules: [],
    formulas: [],
    memo: 'Ein Verfahren wählt man neu, wenn sich das Produkt, die Stückzahl oder die Technik ändert.',
    note: 'Vier Anlässe: ein neues Produkt, ein stark geändertes Teil (auch ein neuer Werkstoff), eine deutlich andere Stückzahl oder ein altes Verfahren, das technisch überholt ist. Eine andere Farbe oder ein neuer Verpackungskarton sind kein Anlass, denn am Teil und seiner Fertigung ändert sich nichts.',
    examples: [
      {
        chemTask: 'Statt 50 Teilen im Jahr werden nun 20000 bestellt. Muss man etwas prüfen?',
        lines: [{ label: 'Das Teil bleibt gleich, die Stückzahl nicht' }, { label: 'Bei großer Stückzahl lohnen sich teure Werkzeuge, also neu auswählen' }],
      },
      {
        chemTask: 'Eine neue Maschine kann in einem Schritt, was bisher drei brauchte. Ist das ein Anlass?',
        lines: [{ label: 'Ja, die Technik hat sich geändert' }, { label: 'Das alte Verfahren ist vielleicht nicht mehr das beste' }],
      },
    ],
    errors: ['kon-mis-pr-anlass-verwechselt', 'kon-mis-pr-anlass-fremd', 'kon-mis-pr-nur-neu'],
  },
  {
    id: 'kon-auswahl',
    topic: PRODUKTION,
    title: 'Ablauf der Auswahl',
    level: 1,
    figures: [],
    rules: [],
    formulas: [],
    memo: 'Erst Anforderungen klären, dann ungeeignete Verfahren streichen, dann Kosten vergleichen und entscheiden, zuletzt mit ersten Teilen prüfen.',
    note: 'Der Preis kommt spät: Ein billiges Verfahren nützt nichts, wenn es das Teil nicht genau genug oder gar nicht herstellen kann. Vor der Serie prüft man die Wahl mit einem Muster.',
    examples: [
      {
        chemTask: 'Ein Verfahren ist am billigsten, wird aber nur auf ein Millimeter genau. Gebraucht werden 0,1 mm. Was nun?',
        lines: [{ label: 'Es erfüllt die Anforderung nicht und wird gestrichen' }, { label: 'Verglichen werden nur die Verfahren, die übrig bleiben' }],
      },
      {
        chemTask: 'Warum klärt man zuerst die Anforderungen?',
        lines: [{ label: 'Ohne sie weiß man nicht, welche Verfahren ausscheiden' }, { label: 'Danach muss man nur noch wenige genau durchrechnen' }],
      },
    ],
    errors: ['kon-mis-pr-preis-zuerst', 'kon-mis-pr-ablauf'],
  },
  {
    id: 'kon-stueckzahl',
    topic: PRODUKTION,
    title: 'Stückzahl und Werkzeugkosten',
    level: 1,
    figures: ['kon-auswahl:zahnrad,2,0-1-2,k'],
    rules: [],
    formulas: [],
    memo: 'Wenige Teile: ohne teures Werkzeug. Viele Teile: Das Werkzeug lohnt sich, weil jedes Teil billiger wird.',
    note: 'Kosten für Werkzeuge fallen einmal an und verteilen sich auf alle Teile. Kosten je Stück fallen jedes Mal an. Gesamtkosten = Werkzeug + Stückzahl mal Kosten je Stück.',
    examples: [
      {
        chemTask: `Zehn Zahnräder: ${offer(GEAR[0])} oder ${offer(GEAR[2])}?`,
        lines: [{ label: costLine(GEAR[0], 10) }, { label: costLine(GEAR[2], 10) }, { label: `Für zehn Teile passt ${GEAR[0].name}` }],
      },
      {
        chemTask: 'Und bei 50\u202f000 Zahnrädern?',
        lines: [{ label: costLine(GEAR[0], 50000) }, { label: costLine(GEAR[2], 50000) }, { label: `Nun lohnt sich das teure Werkzeug: ${GEAR[2].name}` }],
      },
    ],
    errors: ['kon-mis-pr-menge-egal', 'kon-mis-pr-werkzeug-wenig'],
  },
  {
    id: 'kon-dreieck',
    topic: PRODUKTION,
    title: 'Zeit, Kosten und Qualität',
    level: 1,
    figures: ['kon-dreieck', 'kon-dreieck:ssb'],
    rules: [],
    formulas: [],
    memo: 'Verbessert man ein Ziel, leidet meist ein anderes. Unten: Zusätzlich zu schleifen macht genauer, kostet aber Zeit und Geld.',
    note: 'Man sucht nicht in jedem Ziel das Beste, sondern das, was der Auftrag braucht. Zu gute Qualität bezahlt niemand. Nur wenn man etwas Überflüssiges weglässt, wie langes Liegen, gewinnt man, ohne etwas zu verlieren.',
    examples: [
      {
        chemTask: 'Ein Eilauftrag wird zusätzlich nachts gefertigt. Was ändert sich?',
        lines: [{ label: 'Zeit: besser, er ist früher fertig' }, { label: 'Kosten: schlechter, Nachtarbeit kostet Zuschläge' }, { label: 'Qualität: gleich, am Teil ändert sich nichts' }],
      },
      {
        chemTask: 'Eine Abdeckung sieht nach dem Biegen gut genug aus. Soll man sie noch schleifen?',
        lines: [{ label: 'Schleifen kostet Zeit und Geld' }, { label: 'Niemand braucht die glattere Fläche, also nein' }],
      },
    ],
    errors: ['kon-mis-pr-alles-besser', 'kon-mis-pr-wirkung', 'kon-mis-pr-qualitaet-max'],
  },
  ...KON_KOSTEN_CARDS,
  ...KON_MONTAGE_CARDS,
  ...KON_SPANTEILE_CARDS,
  ...KON_ADDITIV_CARDS,
  ...KON_DRUCKTEILE_CARDS,
  ...KON_UMFORM_CARDS,
  ...KON_BIEGEN_CARDS,
  ...KON_FUEGEN_CARDS,
  ...KON_DIN_CARDS,
  ...KON_GRUND_CARDS,
]
