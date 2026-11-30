import type { Explanation, MatchQuestion, MultiChoice, OrderQuestion, Question, QuestionLevel, SingleChoice } from '../../quiz/types.ts'
import { E_MODULI } from '../materials.ts'

// Wissensfragen im Thema „Zugversuch“, Schritt 4a-2c (M5): je Stufe 13 neue, damit jede Stufe 25 hat (Entscheidung des Nutzers,
// 29.11.2026). Fünf je Stufe im neuen Unterthema „Maschine und Ablauf“ (Teile der Zugprüfmaschine, Ablauf ordnen, was wo gemessen
// wird), je vier zu „Spannung, Dehnung und Hooke“ und zu den Kennwerten; ab Vertiefung vor allem Verständnisfragen. Nummern 113–125,
// 213–225, 313–325 (Stufe · 100 + n, nie neu vergeben). In eigenen Worten nach docs/WERKSTOFFKUNDE.md, Kapitel 2 Teil 1; Regeln in
// docs/REGELN-WERKSTOFFKUNDE.md. Was die Vorlesung nur nahelegt, steht ab Vertiefung als Ergänzung. Zahlen aus der Kennwerttabelle.

const T = String.raw
const KAPITEL = 'Skript Kapitel 2'
const MASCHINE_KARTE = ['wk-zv-maschine']
const HOOKE_KARTE = ['wk-zv-hooke']
const KURVE_KARTE = ['wk-zv-kurve']
const BLEIBEND_KARTE = ['wk-zv-bleibend']
const MESSWERTE_KARTE = ['wk-zv-messwerte']

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })
const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })
const match = (q: Omit<MatchQuestion, 'kind'>): MatchQuestion => ({ ...q, kind: 'match' })
const order = (q: Omit<OrderQuestion, 'kind'>): OrderQuestion => ({ ...q, kind: 'order' })
const why = (detailed: string, short: string): Explanation => ({ detailed, short })

// Verhältnis der E-Moduln von Stahl und Aluminium aus der Kennwerttabelle (Frage 318)
const E_RATIO = E_MODULI.stahl / E_MODULI.aluminium
const RATIO_WORD: Readonly<Record<number, string>> = { 2: 'doppelt', 3: 'dreimal', 4: 'viermal' }
if (!RATIO_WORD[E_RATIO]) throw new Error('E-Moduln von Stahl und Aluminium: Verhältnis nicht ganzzahlig')
const TIMES = RATIO_WORD[E_RATIO]

// ================================================================ Grundlagen

const ABLAUF = order({
  id: 'wk-zv-ablauf',
  no: 113,
  level: 1,
  fact: 'zv-ablauf',
  part: 'maschine',
  title: 'Ablauf des Zugversuchs',
  prompt: 'Bring die Schritte eines Zugversuchs in die richtige Reihenfolge.',
  items: [
    { id: 'pruefen', text: 'Die Probe auf Schäden prüfen' },
    { id: 'einspannen', text: 'Die Probe oben und unten ins Spannzeug einspannen' },
    { id: 'extenso', text: 'Das Extensometer an der Messlänge ansetzen' },
    { id: 'ziehen', text: T`Die Traverse fährt gleichmäßig, gemessen werden $F$ und $\Delta L$` },
    { id: 'auswerten', text: 'Die Kurve auswerten und die Kennwerte bestimmen' },
  ],
  first: 'zuerst',
  last: 'zuletzt',
  traps: [
    { kind: 'swap', before: 'extenso', after: 'einspannen', misconception: 'wk-mis-zv-ma-extenso-vorher' },
    { kind: 'swap', before: 'einspannen', after: 'pruefen', misconception: 'wk-mis-zv-ma-pruefen-spaet' },
    { kind: 'swap', before: 'ziehen', after: 'pruefen', misconception: 'wk-mis-zv-ma-pruefen-spaet' },
  ],
  hint: 'Was muss feststehen, bevor man etwas an die Probe klemmt? Und was kann man erst, wenn die Messwerte da sind?',
  explanation: {
    detailed: T`Zuerst prüft man die Probe auf Schäden, dann spannt man sie ins Spannzeug ein. Erst die eingespannte Probe steht still genug, um das Extensometer an ihre Messlänge zu setzen. Dann fährt die Traverse gleichmäßig; die Kraftmesszelle misst $F$, das Extensometer $\Delta L$. Zum Schluss wertet man die Kurve aus.`,
    short: 'Prüfen, einspannen, Extensometer ansetzen, ziehen und messen, auswerten.',
  },
  cards: MASCHINE_KARTE,
  ref: KAPITEL,
})

const KRAFTMESSZELLE = single({
  id: 'wk-zv-kraftmesszelle',
  no: 114,
  level: 1,
  fact: 'zv-kraftmesszelle',
  part: 'maschine',
  title: 'Kraftmesszelle',
  prompt: 'Was misst die Kraftmesszelle einer Zugprüfmaschine?',
  correct: { id: 'r', text: T`Die Kraft $F$, mit der die Maschine an der Probe zieht` },
  wrong: [
    { id: 'f1', text: T`Die Verlängerung $\Delta L$ der Messlänge der Probe`, misconception: 'wk-mis-zv-ma-kraft-weg' },
    { id: 'f2', text: T`Die Spannung $\sigma$ in der Probe, ganz ohne Rechnung`, misconception: 'wk-mis-zv-ma-misst-spannung' },
    { id: 'f3', text: 'Den Weg, den die Traverse seit dem Start gefahren ist', misconception: 'wk-mis-zv-ma-kraft-weg', why: why(T`Den Weg der Traverse kennt die Steuerung schon aus dem Antrieb, dafür braucht es kein eigenes Messgerät. Überlege, was durch die Kraftmesszelle hindurchgeht.`, T`Den Weg kennt schon der Antrieb.`) },
    { id: 'f4', text: 'Wie fest das Spannzeug die Köpfe der Probe zusammendrückt', misconception: 'wk-mis-zv-ma-spannzeug-misst' },
  ],
  hint: 'Der Name sagt es schon. Was zeigt die senkrechte Achse der Messkurve vor dem Umrechnen?',
  explanation: {
    detailed: T`Die Kraftmesszelle sitzt zwischen Fahrtraverse und oberem Spannzeug. Durch sie geht die ganze Zugkraft, und sie misst die Kraft $F$ in Newton. Die Spannung rechnet die Software daraus: $\sigma = \frac{F}{S_0}$.`,
    short: T`Die Kraft $F$; die Spannung wird daraus gerechnet.`,
  },
  cards: MASCHINE_KARTE,
  ref: KAPITEL,
})

const EXTENSOMETER = single({
  id: 'wk-zv-extensometer',
  no: 115,
  level: 1,
  fact: 'zv-extensometer',
  part: 'maschine',
  title: 'Extensometer',
  prompt: 'Was misst das Extensometer (Dehnungsmessgerät) im Zugversuch?',
  correct: { id: 'r', text: T`Die Verlängerung $\Delta L$ zwischen zwei Punkten der Messlänge` },
  wrong: [
    { id: 'f1', text: T`Die Kraft $F$, die gerade durch die Probe geht`, misconception: 'wk-mis-zv-ma-kraft-weg' },
    { id: 'f2', text: 'Wie stark sich der ganze Lastrahmen unter der Last verbiegt', misconception: 'wk-mis-zv-ma-traversenweg', why: why(T`Schau, wo das Extensometer sitzt: mit zwei Schneiden direkt an der Probe. Den Rahmen berührt es gar nicht.`, T`Es sitzt an der Probe.`) },
    { id: 'f3', text: 'Den Durchmesser der Probe an der Bruchstelle nach dem Versuch', misconception: 'wk-mis-zv-querschnitt-bruch', why: why('Den Durchmesser nach dem Bruch misst man von Hand an den Bruchstücken. Das Extensometer arbeitet während des Ziehens und liefert dabei laufend einen Messwert für die Kurve.', 'Es misst während des Ziehens, nicht danach.') },
    { id: 'f4', text: 'Wie weit die Traverse seit dem Start gefahren ist', misconception: 'wk-mis-zv-ma-traversenweg', why: why(T`Den Weg der Traverse kennt die Steuerung schon aus dem Antrieb. Schau, wo das Extensometer sitzt: mit zwei Schneiden an der Probe selbst.`, T`Es sitzt an der Probe, nicht an der Traverse.`) },
  ],
  hint: 'Das Gerät sitzt mit zwei Schneiden an der Probe. Welche der beiden Messgrößen des Zugversuchs gehört dazu?',
  explanation: {
    detailed: T`Das Extensometer klemmt mit zwei Schneiden an der Messlänge $L_0$ der Probe und misst, wie weit sich diese beiden Punkte voneinander entfernen: die Verlängerung $\Delta L$. Daraus rechnet die Software die Dehnung $\varepsilon = \frac{\Delta L}{L_0}$.`,
    short: T`Die Verlängerung $\Delta L$ der Messlänge.`,
  },
  cards: MASCHINE_KARTE,
  ref: KAPITEL,
})

const TEILE_AUFGABEN = match({
  id: 'wk-zv-teile-aufgaben',
  no: 116,
  level: 1,
  fact: 'zv-teile-aufgaben',
  part: 'maschine',
  title: 'Teile und ihre Aufgaben',
  prompt: 'Ordne jedem Teil der Zugprüfmaschine seine Aufgabe zu.',
  pairs: [
    { id: 'fahr', left: 'Fahrtraverse', right: 'fährt und zieht an der Probe' },
    { id: 'unten', left: 'Untere Traverse', right: 'steht fest und hält das andere Ende' },
    { id: 'spann', left: 'Spannzeug', right: 'hält die Probe an den Köpfen fest' },
    { id: 'kraft', left: 'Kraftmesszelle', right: T`misst die Kraft $F$` },
    { id: 'ext', left: 'Extensometer', right: T`misst die Verlängerung $\Delta L$` },
    { id: 'tuer', left: 'Schutztür', right: 'schützt vor Bruchstücken' },
  ],
  traps: [
    { pair: 'kraft', right: T`misst die Verlängerung $\Delta L$`, misconception: 'wk-mis-zv-ma-kraft-weg' },
    { pair: 'ext', right: T`misst die Kraft $F$`, misconception: 'wk-mis-zv-ma-kraft-weg' },
    { pair: 'spann', right: T`misst die Kraft $F$`, misconception: 'wk-mis-zv-ma-spannzeug-misst' },
    { pair: 'unten', right: 'fährt und zieht an der Probe', misconception: 'wk-mis-zv-ma-beide-fahren' },
    { pair: 'tuer', right: 'hält die Probe an den Köpfen fest', misconception: 'wk-mis-zv-ma-schutz' },
  ],
  hint: 'Zwei Teile messen, zwei halten fest, eines bewegt sich, eines schützt.',
  explanation: {
    detailed: T`Die Fahrtraverse fährt und zieht an der Probe, die untere Traverse steht fest. Das Spannzeug hält die Probe an ihren Köpfen, misst aber nichts. Die Kraftmesszelle misst die Kraft $F$, das Extensometer die Verlängerung $\Delta L$. Die Schutztür hält Bruchstücke zurück, wenn die Probe reißt.`,
    short: T`Fahren, festhalten, Kraft $F$, Verlängerung $\Delta L$, Schutz.`,
  },
  cards: MASCHINE_KARTE,
  ref: KAPITEL,
})

const WAS_FAEHRT = single({
  id: 'wk-zv-was-faehrt',
  no: 117,
  level: 1,
  fact: 'zv-was-faehrt',
  part: 'maschine',
  title: 'Was sich bewegt',
  prompt: 'Welches Teil der Zugprüfmaschine bewegt sich, während die Probe gezogen wird?',
  correct: { id: 'r', text: 'Die Fahrtraverse; mit ihr wandert das obere Spannzeug' },
  wrong: [
    { id: 'f1', text: 'Beide Traversen, sie fahren gleich schnell auseinander', misconception: 'wk-mis-zv-ma-beide-fahren' },
    { id: 'f2', text: 'Der Lastrahmen mit beiden Säulen und dem Kopfstück', misconception: 'wk-mis-zv-ma-beide-fahren', why: why(T`Der Lastrahmen ist das feste Gestell: Er nimmt die ganze Prüfkraft auf und soll sich dabei möglichst wenig bewegen. Überlege, welches Teil darin den Weg macht.`, T`Der Rahmen ist das feste Gestell.`) },
    { id: 'f3', text: 'Die untere Traverse, die obere steht dabei still', misconception: 'wk-mis-zv-ma-beide-fahren', why: why(T`Die beiden Querbalken heißen nicht zufällig verschieden. Überlege, welcher vom Motor bewegt wird und welcher fest mit dem Rahmen verbunden ist.`, T`Achte auf die Namen der Querbalken.`) },
    { id: 'f4', text: 'Nur das Spannzeug, die Traversen stehen dabei still', misconception: 'wk-mis-zv-ma-beide-fahren', why: why(T`Das Spannzeug klemmt die Probe nur fest. Gezogen wird, indem ein ganzer Querbalken am Rahmen entlangfährt und das Spannzeug mitnimmt.`, T`Das Spannzeug klemmt nur.`) },
  ],
  hint: 'Der Name eines der Teile verrät, dass es fährt.',
  explanation: {
    detailed: 'Die Fahrtraverse fährt, angetrieben vom Motor, gleichmäßig am Lastrahmen entlang und nimmt das obere Spannzeug mit (in der Zeichnung der App auch die Kraftmesszelle). Die untere Traverse und der Rahmen stehen fest.',
    short: 'Die Fahrtraverse; Rahmen und untere Traverse stehen fest.',
  },
  cards: MASCHINE_KARTE,
  ref: KAPITEL,
})

const E_MODUL = single({
  id: 'wk-zv-e-modul',
  no: 118,
  level: 1,
  fact: 'zv-e-modul',
  part: 'hooke',
  title: 'E-Modul',
  prompt: T`Was gibt der E-Modul $E$ eines Werkstoffs an?`,
  correct: { id: 'r', text: 'Wie steif er ist: wie viel Spannung er je Dehnung im elastischen Bereich braucht' },
  wrong: [
    { id: 'f1', text: 'Wie fest er ist: bei welcher Spannung er im Zugversuch am Ende bricht', misconception: 'wk-mis-zv-e-festigkeit', why: why(T`Prüfe am Hookeschen Gesetz $\sigma = E \cdot \varepsilon$, in welchem Teil der Kurve $E$ vorkommt. Liegt der Bruch dort?`, T`Wo in der Kurve steckt $E$?`) },
    { id: 'f2', text: 'Wie stark er sich bei derselben Spannung dehnt: je größer, desto mehr', misconception: 'wk-mis-zv-e-dehnung', why: why(T`Setze in $\varepsilon = \frac{\sigma}{E}$ einen größeren E-Modul ein und halte $\sigma$ fest. Wird die Dehnung größer oder kleiner?`, T`Prüfe mit $\varepsilon = \frac{\sigma}{E}$.`) },
    { id: 'f3', text: 'Wie weit er sich bis zum Bruch verformen lässt, also wie zäh er ist', misconception: 'wk-mis-zv-e-zaeh' },
    { id: 'f4', text: 'Wie hart er ist: wie gut er dem Eindringen eines Körpers widersteht', misconception: 'wk-mis-zv-haerte' },
  ],
  hint: T`Im Hookeschen Gesetz $\sigma = E \cdot \varepsilon$: Was bedeutet ein großer Faktor $E$ für die Dehnung bei gegebener Spannung?`,
  explanation: {
    detailed: T`$E = \frac{\sigma}{\varepsilon}$ ist die Steigung der Hookeschen Geraden. Ein großer E-Modul heißt: Für dieselbe Dehnung braucht man viel Spannung, bei derselben Spannung dehnt sich der Werkstoff wenig. Er sagt, wie steif ein Werkstoff ist, nicht wie fest oder wie zäh.`,
    short: T`Die Steifigkeit: $E = \frac{\sigma}{\varepsilon}$ im elastischen Bereich.`,
  },
  cards: HOOKE_KARTE,
  ref: KAPITEL,
})

const ELASTISCH_ZURUECK = single({
  id: 'wk-zv-elastisch-zurueck',
  no: 119,
  level: 1,
  fact: 'zv-elastisch-zurueck',
  part: 'hooke',
  title: 'Elastisch belastet',
  prompt: 'Eine Probe wird nur im elastischen Bereich belastet und danach ganz entlastet. Was gilt danach?',
  correct: { id: 'r', text: 'Sie hat wieder genau ihre Länge von vor dem Versuch' },
  wrong: [
    { id: 'f1', text: 'Sie bleibt um die Verlängerung unter Last länger', misconception: 'wk-mis-zv-elastisch-bleibt', why: why(T`Überlege, was „elastisch“ bedeutet, etwa bei einem Gummiband: Was geschieht mit seiner Dehnung, wenn man es loslässt?`, T`Was heißt „elastisch“?`) },
    { id: 'f2', text: 'Sie bleibt um etwa die halbe Verlängerung länger', misconception: 'wk-mis-zv-elastisch-bleibt', why: why(T`Überlege, was „elastisch“ bedeutet, etwa bei einem Gummiband: Was geschieht mit seiner Dehnung, wenn man es loslässt?`, T`Was heißt „elastisch“?`) },
    { id: 'f3', text: 'Sie ist etwas kürzer als vor dem Versuch', misconception: 'wk-mis-zv-entlastung-kurve', why: why('Beim Entlasten geht die Dehnung zurück, aber nicht über den Anfang hinaus: Ohne Last gibt es keinen Grund, warum die Probe kürzer werden sollte als vorher.', 'Ohne Last wird sie nicht kürzer als vorher.') },
    { id: 'f4', text: 'Sie hat eine bleibende Dehnung von 0,2 %', misconception: 'wk-mis-zv-rp-gesamt', why: why(T`Die 0,2 % gehören zur Dehngrenze $R_{p0,2}$, also zu einer Belastung über den elastischen Bereich hinaus. Überlege, was „elastisch“ für die Dehnung nach dem Entlasten bedeutet.`, T`Die 0,2 % gehören zur Dehngrenze.`) },
  ],
  hint: 'Was bedeutet das Wort „elastisch“, zum Beispiel bei einem Gummiband?',
  explanation: {
    detailed: 'Elastisch heißt: Die Verformung geht beim Entlasten ganz zurück. Wer unter der Streckgrenze bleibt, bekommt die Probe in ihrer alten Länge zurück; bleibend verformt sie sich erst darüber.',
    short: 'Elastisch: Die Dehnung geht ganz zurück.',
  },
  cards: HOOKE_KARTE,
  ref: KAPITEL,
})

const SPANNUNG_QUERSCHNITT = single({
  id: 'wk-zv-spannung-querschnitt',
  no: 120,
  level: 1,
  fact: 'zv-spannung-querschnitt',
  part: 'hooke',
  title: 'Gleiche Kraft, andere Dicke',
  prompt: 'Zwei Rundproben aus demselben Werkstoff tragen dieselbe Zugkraft, die eine ist dicker. Welche hat die größere Spannung?',
  correct: { id: 'r', text: 'Die dünnere, weil sich die Kraft auf weniger Fläche verteilt' },
  wrong: [
    { id: 'f1', text: 'Die dickere, weil sie mehr Werkstoff hat, der die Kraft trägt', misconception: 'wk-mis-zv-spannung-mal', why: why(T`Mehr Werkstoff könnte zwar mehr Kraft tragen, hier ist die Kraft aber gleich. Setze in $\sigma = \frac{F}{S_0}$ einen größeren Querschnitt ein.`, T`Prüfe mit $\sigma = \frac{F}{S_0}$.`) },
    { id: 'f2', text: 'Beide gleich, weil an beiden dieselbe Kraft zieht', misconception: 'wk-mis-zv-spannung-kraft' },
    { id: 'f3', text: 'Beide gleich, weil die Spannung nur vom Werkstoff abhängt', misconception: 'wk-mis-zv-kraftkurve', why: why('Vom Werkstoff hängt ab, wie viel Spannung er aushält, nicht wie viel er gerade trägt. Wie groß die Spannung ist, bestimmen Kraft und Querschnitt.', 'Die Spannung hängt von Kraft und Querschnitt ab.') },
    { id: 'f4', text: 'Die längere, weil sie sich bei derselben Kraft mehr verlängert', misconception: 'wk-mis-zv-doppelte-laenge', why: why(T`Die Länge steckt nicht in der Spannung: $\sigma = \frac{F}{S_0}$. Eine längere Probe verlängert sich zwar mehr, ihre Spannung bleibt bei gleichem Querschnitt aber gleich.`, 'In der Spannung steckt keine Länge.') },
  ],
  hint: T`$\sigma = \frac{F}{S_0}$: Was ändert sich, wenn $F$ gleich bleibt und $S_0$ wächst?`,
  explanation: {
    detailed: T`$\sigma = \frac{F}{S_0}$: Bei gleicher Kraft ist die Spannung umso größer, je kleiner der Querschnitt ist. Die dünnere Probe ist also stärker belastet.`,
    short: 'Die dünnere: gleiche Kraft auf weniger Fläche.',
  },
  cards: HOOKE_KARTE,
  ref: KAPITEL,
})

const DEHNUNG_PROZENT = single({
  id: 'wk-zv-dehnung-prozent',
  no: 121,
  level: 1,
  fact: 'zv-dehnung-prozent',
  part: 'hooke',
  title: 'Dehnung in Prozent',
  prompt: T`Eine Probe hat die Dehnung $\varepsilon = 0{,}2\,\%$. Was heißt das?`,
  correct: { id: 'r', text: 'Je 1000 mm Länge hat sie sich um 2 mm verlängert' },
  wrong: [
    { id: 'f1', text: 'Sie hat sich um 0,2 mm verlängert, egal wie lang sie ist', misconception: 'wk-mis-zv-dehnung-einheit' },
    { id: 'f2', text: 'Je 1000 mm Länge hat sie sich um 20 mm verlängert', misconception: 'wk-mis-zv-e-prozent', why: why(T`Prozent heißt „von hundert“: $0{,}2\,\% = \frac{0{,}2}{100} = 0{,}002$. Rechne damit nach, wie viel das auf 1000 mm ist.`, T`$0{,}2\,\% = 0{,}002$.`) },
    { id: 'f3', text: 'Ihre neue Länge ist 0,2 % ihrer alten Länge', misconception: 'wk-mis-zv-neue-laenge' },
    { id: 'f4', text: 'Ihr Querschnitt ist um 0,2 % kleiner geworden', misconception: 'wk-mis-zv-z-dehnung', why: why('Die Dehnung beschreibt die Länge, nicht den Querschnitt. Wie stark der Querschnitt abnimmt, sagt erst die Brucheinschnürung, und die misst man nach dem Bruch.', 'Die Dehnung betrifft die Länge.') },
  ],
  hint: T`Prozent heißt „von hundert“. Rechne $0{,}2\,\%$ von 1000 mm aus.`,
  explanation: {
    detailed: T`$\varepsilon = \frac{\Delta L}{L_0} = 0{,}2\,\% = 0{,}002$. Auf 1000 mm Messlänge sind das $\Delta L = 0{,}002 \cdot 1000\,\mathrm{mm} = 2\,\mathrm{mm}$, auf 100 mm nur 0,2 mm. Die Dehnung gilt für jede Länge gleich.`,
    short: T`$0{,}2\,\% = 0{,}002$: 2 mm auf 1000 mm.`,
  },
  cards: HOOKE_KARTE,
  ref: KAPITEL,
})

const AG = single({
  id: 'wk-zv-ag',
  no: 122,
  level: 1,
  fact: 'zv-ag',
  part: 'kennwerte',
  title: 'Gleichmaßdehnung',
  prompt: T`Was ist die Gleichmaßdehnung $A_g$?`,
  correct: { id: 'r', text: 'Die bleibende Dehnung am Maximum der Kurve, bevor die Probe einschnürt' },
  wrong: [
    { id: 'f1', text: 'Die bleibende Dehnung nach dem Bruch, wenn man die Hälften aneinanderlegt', misconception: 'wk-mis-zv-ag-a', why: why('Nach dem Bruch hat sich die Probe zusätzlich an einer Stelle eingeschnürt. Gleichmäßig über die ganze Messlänge dehnt sie sich nur bis zu einem früheren Punkt der Kurve.', 'Nach dem Bruch ist schon die Einschnürung dabei.') },
    { id: 'f2', text: 'Die Dehnung am Ende des Lüdersbereichs, wo die Verfestigung beginnt', misconception: 'wk-mis-zv-ag-lueders', why: why(T`Prüfe, ob sich die Probe nach dem Lüdersbereich noch weiter über die ganze Messlänge dehnt oder schon an einer Stelle dünner wird.`, T`Dehnt sie sich danach noch gleichmäßig?`) },
    { id: 'f3', text: 'Die Dehnung am Ende der Hookeschen Geraden, an der Streckgrenze', misconception: 'wk-mis-zv-einschnuerung-re', why: why('An der Streckgrenze beginnt erst das bleibende Verformen. Danach dehnt sich die Probe noch lange gleichmäßig weiter, während sie sich verfestigt.', 'Nach der Streckgrenze dehnt sie sich noch lange gleichmäßig.') },
    { id: 'f4', text: 'Die gesamte Dehnung unter Last am Maximum, mit dem elastischen Anteil', misconception: 'wk-mis-zv-gesamt-bleibend' },
  ],
  hint: 'Bis wohin dehnt sich die Probe über die ganze Messlänge gleich, und wann wird sie an einer Stelle dünner?',
  explanation: {
    detailed: T`Bis zum Maximum $R_m$ dehnt sich die Probe überall gleich; danach schnürt sie sich an einer Stelle ein. $A_g$ ist die bleibende Dehnung an diesem Maximum, also ohne den elastischen Anteil $\frac{R_m}{E}$.`,
    short: T`Bleibende Dehnung bei $R_m$, vor der Einschnürung.`,
  },
  cards: KURVE_KARTE,
  ref: KAPITEL,
})

const A_DEFINITION = single({
  id: 'wk-zv-a-definition',
  no: 123,
  level: 1,
  fact: 'zv-a-definition',
  part: 'kennwerte',
  title: 'Bruchdehnung',
  prompt: T`Was gibt die Bruchdehnung $A$ an?`,
  correct: { id: 'r', text: T`Die bleibende Verlängerung der Messlänge nach dem Bruch, bezogen auf $L_0$` },
  wrong: [
    { id: 'f1', text: T`Die Abnahme des Querschnitts an der Bruchstelle, bezogen auf $S_0$`, misconception: 'wk-mis-zv-z-dehnung', why: why(T`Die Abnahme des Querschnitts ist ein eigener Kennwert, die Brucheinschnürung $Z$. Eine Dehnung beschreibt immer, wie sich eine Länge ändert.`, 'Eine Dehnung beschreibt eine Länge.') },
    { id: 'f2', text: T`Die gesamte Dehnung unter Last kurz vor dem Bruch, mit dem elastischen Teil`, misconception: 'wk-mis-zv-gesamt-bleibend' },
    { id: 'f3', text: T`Die bleibende Dehnung am Maximum der Kurve, wo die Spannung am höchsten ist`, misconception: 'wk-mis-zv-ag-a' },
    { id: 'f4', text: T`Die Verlängerung der Probe bis zum Bruch in Millimetern, ohne Bezug auf $L_0$`, misconception: 'wk-mis-zv-dehnung-einheit' },
  ],
  hint: 'Nach dem Bruch federt der elastische Anteil zurück. Was misst man dann an den aneinandergelegten Hälften?',
  explanation: {
    detailed: T`$A = \frac{L_u - L_0}{L_0}$ in Prozent: Man legt die Bruchstücke aneinander, misst die Messlänge $L_u$ und bezieht die bleibende Verlängerung auf $L_0$. Der elastische Anteil ist nach dem Bruch schon zurückgefedert.`,
    short: T`$A = \frac{L_u - L_0}{L_0}$, bleibend, in Prozent.`,
  },
  cards: MESSWERTE_KARTE,
  ref: KAPITEL,
})

const AUSGEPRAEGT_ERKENNEN = single({
  id: 'wk-zv-ausgepraegt-erkennen',
  no: 124,
  level: 1,
  fact: 'zv-ausgepraegt-erkennen',
  part: 'kennwerte',
  title: 'Ausgeprägte Streckgrenze erkennen',
  prompt: 'Woran erkennt man in einer σ-ε-Kurve, dass der Werkstoff eine ausgeprägte Streckgrenze hat?',
  correct: { id: 'r', text: 'Am Ende der Geraden fällt die Spannung kurz ab, dann folgt ein fast waagrechtes Stück' },
  wrong: [
    { id: 'f1', text: 'Die Gerade geht ohne Knick und ohne Spitze in eine gleichmäßige Krümmung über', misconception: 'wk-mis-zv-ausgepraegt-alle', why: why('Ein glatter Übergang von der Geraden in die Krümmung ist gerade das Zeichen einer Kurve ohne ausgeprägte Streckgrenze. Dort braucht man die Parallele, um eine Grenze festzulegen.', 'Ein glatter Übergang heißt: keine ausgeprägte Streckgrenze.') },
    { id: 'f2', text: 'Die Kurve hat ein Maximum, nach dem die Spannung bis zum Bruch wieder fällt', misconception: 'wk-mis-zv-rm-re', why: why(T`Ein Maximum mit Abfall danach hat jede Kurve eines zähen Werkstoffs: Das ist $R_m$ mit der Einschnürung. Die Streckgrenze sitzt viel weiter links, am Ende der Geraden.`, T`Das Maximum ist $R_m$, nicht die Streckgrenze.`) },
    { id: 'f3', text: 'Die Hookesche Gerade ist besonders steil, weil der Werkstoff besonders fest ist', misconception: 'wk-mis-zv-e-festigkeit' },
    { id: 'f4', text: 'Die Kurve endet mit einem senkrechten Abfall der Spannung, wenn die Probe bricht', misconception: 'wk-mis-zv-rm-bruch', why: why('Am Ende fällt jede Kurve senkrecht ab, wenn die Probe bricht. Über die Streckgrenze sagt das nichts; die zeigt sich am Ende der Hookeschen Geraden.', 'Der Bruch sagt nichts über die Streckgrenze.') },
  ],
  hint: T`Schau ans Ende der Hookeschen Geraden: Was geschieht dort bei $R_{eH}$ und $R_{eL}$?`,
  explanation: {
    detailed: T`Bei ausgeprägter Streckgrenze endet die Gerade an einer Spitze $R_{eH}$. Danach fällt die Spannung kurz ab und bleibt im Lüdersbereich fast gleich bei $R_{eL}$, während sich die Probe weiter dehnt. Ohne ausgeprägte Streckgrenze geht die Gerade glatt in die Krümmung über.`,
    short: T`Spitze $R_{eH}$, kurzer Abfall, fast waagrecht bei $R_{eL}$.`,
  },
  cards: KURVE_KARTE,
  ref: KAPITEL,
})

const EINHEITEN = multiAt(1)({
  id: 'wk-zv-einheiten',
  no: 125,
  fact: 'zv-einheiten',
  part: 'kennwerte',
  title: 'Einheiten der Kennwerte',
  prompt: 'Welche Aussagen über die Einheiten der Kennwerte stimmen? Wähle alle richtigen Aussagen.',
  correct: [T`$R_m$ steht in $\mathrm{N/mm^2}$.`, T`$R_{eH}$ steht in $\mathrm{N/mm^2}$.`, T`$A$ steht in Prozent.`, T`$Z$ steht in Prozent.`],
  wrong: [
    { id: 'f1', text: T`$R_m$ steht in Newton.`, misconception: 'wk-mis-zv-spannung-kraft' },
    { id: 'f2', text: T`$A$ steht in Millimetern.`, misconception: 'wk-mis-zv-dehnung-einheit', why: why(T`$A$ ist eine Dehnung: eine Verlängerung bezogen auf die Messlänge $L_0$. Prüfe, welche Einheit bei Länge durch Länge übrig bleibt.`, T`Länge durch Länge: Welche Einheit bleibt?`) },
    { id: 'f3', text: T`$Z$ steht in $\mathrm{mm^2}$.`, misconception: 'wk-mis-zv-z-rest', why: why(T`Prüfe die Einheit: $Z$ teilt die Abnahme des Querschnitts durch den Querschnitt $S_0$. Was bleibt bei Fläche durch Fläche übrig?`, T`Fläche durch Fläche: Was bleibt?`) },
    { id: 'f4', text: T`$E$ steht in Prozent.`, misconception: 'wk-mis-zv-e-prozent', why: why(T`$E = \frac{\sigma}{\varepsilon}$: Spannung durch eine Zahl ohne Einheit. Der E-Modul hat also die Einheit einer Spannung und steht meist in GPa.`, 'Der E-Modul hat die Einheit einer Spannung.') },
  ],
  hint: 'Spannungen sind Kraft je Fläche, Dehnungen und Einschnürung sind Verhältnisse.',
  explanation: {
    detailed: T`Spannungen wie $R_{eH}$, $R_{p0,2}$ und $R_m$ stehen in $\mathrm{N/mm^2}$, der E-Modul meist in GPa. $A$ und $Z$ sind Verhältnisse gleicher Größen (Länge durch Länge, Fläche durch Fläche) und stehen in Prozent.`,
    short: T`Spannungen in $\mathrm{N/mm^2}$, $A$ und $Z$ in Prozent.`,
  },
  cards: MESSWERTE_KARTE,
  ref: KAPITEL,
})

// ================================================================ Vertiefung

const ABLAUF_PROBE = order({
  id: 'wk-zv-ablauf-probe',
  no: 213,
  level: 2,
  fact: 'zv-ablauf-probe',
  part: 'maschine',
  title: 'Vom Einspannen bis zum Bruch',
  prompt: 'Bring in die richtige Reihenfolge, was beim Zugversuch an der Maschine und mit der Probe geschieht.',
  items: [
    { id: 'einspannen', text: 'Die geprüfte Probe wird eingespannt' },
    { id: 'extenso', text: 'Das Extensometer wird an die Messlänge gesetzt' },
    { id: 'elastisch', text: 'Die Traverse fährt an, die Probe dehnt sich elastisch' },
    { id: 'bleibend', text: 'Über der Streckgrenze verformt sie sich bleibend' },
    { id: 'einschnueren', text: T`Nach $R_m$ schnürt sie sich an einer Stelle ein` },
    { id: 'bruch', text: 'Die Probe bricht in der Einschnürung' },
  ],
  first: 'zuerst',
  last: 'zuletzt: auswerten',
  traps: [
    { kind: 'swap', before: 'extenso', after: 'einspannen', misconception: 'wk-mis-zv-ma-extenso-vorher' },
    { kind: 'swap', before: 'einschnueren', after: 'bleibend', misconception: 'wk-mis-zv-bleibend-einschnuerung' },
    { kind: 'swap', before: 'bleibend', after: 'elastisch', misconception: 'wk-mis-zv-elastisch-bleibt' },
  ],
  hint: 'Erst einrichten, dann ziehen. Beim Ziehen: Was kommt zuerst, das Zurückfedernde oder das Bleibende? Und wann wird die Probe an einer Stelle dünner?',
  explanation: {
    detailed: T`Die geprüfte Probe wird eingespannt, dann setzt man das Extensometer an. Fährt die Traverse an, dehnt sich die Probe zuerst elastisch. Über der Streckgrenze verformt sie sich bleibend und verfestigt sich dabei, bis zum Maximum $R_m$. Erst danach schnürt sie sich ein und bricht dort.`,
    short: 'Einspannen, Extensometer, elastisch, bleibend, einschnüren, Bruch.',
  },
  cards: [...MASCHINE_KARTE, ...KURVE_KARTE],
  ref: KAPITEL,
})

const TRAVERSENWEG = single({
  id: 'wk-zv-traversenweg',
  no: 214,
  level: 2,
  fact: 'zv-traversenweg',
  part: 'maschine',
  title: 'Warum ein Extensometer?',
  prompt: 'Die Maschine kennt den Weg ihrer Traverse. Warum misst man die Verlängerung trotzdem mit einem Extensometer an der Probe?',
  correct: { id: 'r', text: 'Der Weg der Traverse enthält auch, was außerhalb der Messlänge nachgibt: Köpfe, Spannzeug und Rahmen' },
  wrong: [
    { id: 'f1', text: 'Der Weg der Traverse ist genau die Verlängerung, das Extensometer zeigt sie nur genauer an', misconception: 'wk-mis-zv-ma-traversenweg' },
    { id: 'f2', text: 'Das Extensometer misst Kraft und Verlängerung zugleich, so braucht man nur ein einziges Gerät', misconception: 'wk-mis-zv-ma-kraft-weg' },
    { id: 'f3', text: 'Die Traverse fährt nicht gleichmäßig, deshalb lässt sich ihr Weg während des Versuchs gar nicht messen', misconception: 'wk-mis-zv-ma-kraft-konstant', why: why('Die Traverse fährt sogar besonders gleichmäßig, und ihren Weg kennt die Steuerung genau. Das Problem ist ein anderes: In diesem Weg steckt mehr als nur die Verlängerung der Messlänge.', 'Der Weg ist bekannt, aber er enthält mehr als die Messlänge.') },
    { id: 'f4', text: 'Das Extensometer verhindert, dass die Probe im Spannzeug rutscht, und hält sie dabei gerade', misconception: 'wk-mis-zv-ma-spannzeug-misst', why: why('Festhalten ist die Aufgabe des Spannzeugs. Das Extensometer sitzt nur leicht mit zwei Schneiden an der Probe und misst, ohne sie zu halten.', 'Festhalten macht das Spannzeug.') },
  ],
  hint: T`Die Dehnung bezieht die Verlängerung auf die Messlänge $L_0$. Was liegt zwischen Traverse und Messlänge noch alles in der Kette?`,
  explanation: {
    detailed: T`Für $\varepsilon = \frac{\Delta L}{L_0}$ zählt nur, was die Messlänge tut. Der Weg der Traverse enthält aber auch die Dehnung der dicken Köpfe, ein kleines Setzen im Spannzeug und das Nachgeben des Rahmens. Das Extensometer greift mit zwei Schneiden direkt an der Messlänge an und misst nur deren Verlängerung.`,
    short: 'Nur das Extensometer misst genau an der Messlänge.',
  },
  cards: MASCHINE_KARTE,
  ref: 'Ergänzung',
})

const SCHAEDEN = single({
  id: 'wk-zv-schaeden',
  no: 215,
  level: 2,
  fact: 'zv-schaeden',
  part: 'maschine',
  title: 'Probe vorher prüfen',
  prompt: 'Warum prüft man eine Probe vor dem Einspannen auf Kerben, Risse und andere Schäden?',
  correct: { id: 'r', text: 'An einer Kerbe bricht die Probe zu früh, und die Kennwerte beschreiben dann den Schaden statt den Werkstoff' },
  wrong: [
    { id: 'f1', text: 'Schäden sieht man erst nach dem Bruch, deshalb prüft man die Bruchstücke und nicht die ganze Probe vorher', misconception: 'wk-mis-zv-ma-pruefen-spaet' },
    { id: 'f2', text: 'Eine beschädigte Probe würde das Spannzeug beschädigen, für die Kennwerte selbst spielt ein Schaden keine Rolle', misconception: 'wk-mis-zv-ma-pruefen-spaet', why: why(T`Frage dich, was ein Riss mit dem tragenden Querschnitt macht und was das für Höchstkraft und Dehnung bis zum Bruch bedeutet.`, T`Was macht ein Riss mit dem Querschnitt?`) },
    { id: 'f3', text: 'Mit einer Kerbe zeigt die Probe eine höhere Zugfestigkeit, weil die Kerbe sie wie eine Verfestigung härter macht', misconception: 'wk-mis-zv-haerte', why: why(T`Eine Kerbe macht nichts fester, sie nimmt tragenden Querschnitt weg. Überlege, was das für die Spannung an dieser Stelle bedeutet.`, T`Eine Kerbe nimmt Querschnitt weg.`) },
    { id: 'f4', text: 'Eine Kerbe verändert nur das Aussehen der Bruchfläche, die gemessenen Kennwerte bleiben davon unberührt', misconception: 'wk-mis-zv-ma-pruefen-spaet', why: why(T`Überlege, wo eine Probe mit einer Kerbe bricht und was das für Höchstkraft und Dehnung bis zum Bruch bedeutet.`, T`Wo bricht eine Probe mit Kerbe?`) },
  ],
  hint: 'Wo bricht eine Probe, wenn sie an einer Stelle einen Riss hat? Und was sagen die Messwerte dann über den Werkstoff?',
  explanation: {
    detailed: T`Ein Riss oder eine Kerbe verkleinert den Querschnitt an einer Stelle und erhöht dort die Spannung. Die Probe bricht dort früher und mit wenig Dehnung. Zugfestigkeit und Bruchdehnung beschrieben dann den Schaden, nicht den Werkstoff; deshalb kommt das Prüfen ganz an den Anfang.`,
    short: 'Ein Schaden lässt die Probe zu früh brechen, die Kennwerte stimmen nicht.',
  },
  cards: MASCHINE_KARTE,
  ref: 'Ergänzung',
})

const SCHUTZTUER = single({
  id: 'wk-zv-schutztuer',
  no: 216,
  level: 2,
  fact: 'zv-schutztuer',
  part: 'maschine',
  title: 'Schutztür',
  prompt: 'Wovor schützt die Schutztür vor dem Prüfraum?',
  correct: { id: 'r', text: 'Vor Bruchstücken: Beim Bruch wird die gespeicherte elastische Energie schlagartig frei' },
  wrong: [
    { id: 'f1', text: 'Vor Staub und Luftzug, die das empfindliche Extensometer und die Probe beim Messen stören könnten', misconception: 'wk-mis-zv-ma-schutz' },
    { id: 'f2', text: 'Vor dem Strom der Kraftmesszelle, die unter hoher Spannung steht', misconception: 'wk-mis-zv-ma-schutz', why: why(T`„Spannung“ heißt im Zugversuch mechanische Spannung $\sigma$, Kraft je Fläche, keine elektrische. Überlege, in welchem Augenblick des Versuchs es im Prüfraum gefährlich wird.`, T`Gemeint ist die mechanische Spannung.`) },
    { id: 'f3', text: 'Vor der Hitze, weil sich die Probe beim Ziehen bis zum Glühen erwärmen und Funken sprühen kann', misconception: 'wk-mis-zv-ma-schutz', why: why(T`Beim langsamen Ziehen erwärmt sich die Probe kaum. Überlege, in welchem Augenblick des Versuchs es im Prüfraum gefährlich wird.`, T`Beim Ziehen wird die Probe kaum warm.`) },
    { id: 'f4', text: 'Vor dem Spannzeug, das sich beim Bruch öffnet und die Probe wegschleudert', misconception: 'wk-mis-zv-ma-schutz', why: why(T`Das Spannzeug hält die Köpfe der Probe bis zuletzt fest. Überlege, was mit einer stark gedehnten Probe in dem Augenblick geschieht, in dem sie reißt.`, T`Das Spannzeug hält bis zuletzt fest.`) },
  ],
  hint: 'Was geschieht in dem Augenblick, in dem eine stark gedehnte Probe reißt?',
  explanation: {
    detailed: 'Probe und Maschine sind kurz vor dem Bruch elastisch gespannt wie eine Feder. Reißt die Probe, wird diese Energie schlagartig frei; Enden und kleine Bruchstücke können wegschnellen. Die Schutztür hält sie zurück.',
    short: 'Vor wegschnellenden Bruchstücken.',
  },
  cards: MASCHINE_KARTE,
  ref: 'Ergänzung',
})

const MESSGERAETE = multiAt(2)({
  id: 'wk-zv-messgeraete',
  no: 217,
  fact: 'zv-messgeraete',
  part: 'maschine',
  title: 'Was wird gemessen?',
  prompt: 'Welche Aussagen über die Messungen im Zugversuch stimmen? Wähle alle richtigen Aussagen.',
  correct: ['Die Kraftmesszelle misst die Kraft, nicht die Spannung.', 'Das Extensometer misst die Verlängerung an der Messlänge.', 'Spannung und Dehnung rechnet die Software aus den Messwerten.'],
  wrong: [
    { id: 'f1', text: 'Die Kraftmesszelle misst die Spannung in der Probe direkt.', misconception: 'wk-mis-zv-ma-misst-spannung' },
    { id: 'f2', text: 'Der Weg der Traverse ist genau die Verlängerung der Messlänge.', misconception: 'wk-mis-zv-ma-traversenweg' },
    { id: 'f3', text: 'Das Spannzeug misst, wie stark es an der Probe zieht.', misconception: 'wk-mis-zv-ma-spannzeug-misst' },
    { id: 'f4', text: 'Fährt die Traverse gleichmäßig, bleibt die Kraft gleich.', misconception: 'wk-mis-zv-ma-kraft-konstant' },
  ],
  hint: T`Gemessen werden zwei Größen. Für $\sigma$ und $\varepsilon$ braucht man zusätzlich $S_0$ und $L_0$.`,
  explanation: {
    detailed: T`Gemessen werden die Kraft $F$ (Kraftmesszelle) und die Verlängerung $\Delta L$ (Extensometer an der Messlänge). Daraus rechnet die Software mit $S_0$ und $L_0$ die Spannung $\sigma = \frac{F}{S_0}$ und die Dehnung $\varepsilon = \frac{\Delta L}{L_0}$. Die Kraft ändert sich dabei laufend, obwohl die Traverse gleichmäßig fährt.`,
    short: T`Gemessen: $F$ und $\Delta L$; gerechnet: $\sigma$ und $\varepsilon$.`,
  },
  cards: MASCHINE_KARTE,
  ref: 'Ergänzung',
})

const GERADE_STEIL = single({
  id: 'wk-zv-gerade-steil',
  no: 218,
  level: 2,
  fact: 'zv-gerade-steil',
  part: 'hooke',
  title: 'Steile Gerade',
  prompt: 'Warum steht die Hookesche Gerade in der ganzen σ-ε-Kurve eines Metalls fast senkrecht?',
  correct: { id: 'r', text: 'Die elastische Dehnung ist winzig, meist unter einem Prozent; bis zum Bruch kommen viele Prozent dazu' },
  wrong: [
    { id: 'f1', text: 'Am Anfang ist der Werkstoff am festesten; deshalb steigt die Spannung dort besonders schnell an', misconception: 'wk-mis-zv-e-festigkeit' },
    { id: 'f2', text: 'Am Anfang misst die Maschine nur die Kraft und noch keine Verlängerung, die Kurve steigt also senkrecht', misconception: 'wk-mis-zv-ma-kraft-weg', why: why('Die Verlängerung wird vom ersten Augenblick an gemessen. Sie ist am Anfang nur sehr klein im Vergleich zu dem, was später bis zum Bruch dazukommt.', 'Gemessen wird von Anfang an, die Dehnung ist nur klein.') },
    { id: 'f3', text: 'Ein großer E-Modul heißt viel Dehnung bei kleiner Spannung; die Gerade wird dadurch steil', misconception: 'wk-mis-zv-e-dehnung' },
    { id: 'f4', text: 'Auf der Geraden verformt sich die Probe schon bleibend, und das braucht besonders viel Spannung', misconception: 'wk-mis-zv-elastisch-bleibt', why: why('Auf der Hookeschen Geraden ist die Verformung elastisch und geht beim Entlasten ganz zurück. Bleibend wird sie erst danach.', 'Auf der Geraden ist alles elastisch.') },
  ],
  hint: T`Rechne $\frac{\sigma}{E}$ für eine typische Streckgrenze und $E$ von Stahl. Vergleiche mit einer Bruchdehnung von 20 bis 30 %.`,
  explanation: {
    detailed: T`Bis zur Streckgrenze dehnt sich ein Metall nur um $\frac{\sigma}{E}$, bei Stahl etwa $\frac{350}{210\,000} \approx 0{,}17\,\%$. Bis zum Bruch kommen oft 20 bis 30 % dazu. In einem Bild, das die ganze Dehnung zeigt, ist die Gerade deshalb fast senkrecht; man zeigt den Anfang gedehnt.`,
    short: 'Elastisch: Zehntelprozent, bis zum Bruch: viele Prozent.',
  },
  cards: HOOKE_KARTE,
  ref: KAPITEL,
})

const DOPPELT_LANG = single({
  id: 'wk-zv-doppelt-lang',
  no: 219,
  level: 2,
  fact: 'zv-doppelt-lang',
  part: 'hooke',
  title: 'Doppelt so lang',
  prompt: 'Ein Draht wird doppelt so lang, aber gleich dick genommen und mit derselben Kraft elastisch gezogen. Was gilt im Vergleich zum kurzen Draht?',
  correct: { id: 'r', text: 'Gleiche Spannung, gleiche Dehnung, doppelte Verlängerung' },
  wrong: [
    { id: 'f1', text: 'Doppelte Spannung, doppelte Dehnung, doppelte Verlängerung', misconception: 'wk-mis-zv-doppelte-laenge', why: why(T`Prüfe Schritt für Schritt, wo die Länge überhaupt vorkommt: in $\sigma = \frac{F}{S_0}$, in $\varepsilon = \frac{\sigma}{E}$ oder erst in $\Delta L = \varepsilon \cdot L_0$?`, T`Wo steckt die Länge?`) },
    { id: 'f2', text: 'Gleiche Spannung, doppelte Dehnung, doppelte Verlängerung', misconception: 'wk-mis-zv-dehnung-einheit' },
    { id: 'f3', text: 'Gleiche Spannung, gleiche Dehnung, gleiche Verlängerung', misconception: 'wk-mis-zv-kraftkurve' },
    { id: 'f4', text: 'Halbe Spannung, gleiche Dehnung, doppelte Verlängerung', misconception: 'wk-mis-zv-spannung-mal', why: why(T`In $\sigma = \frac{F}{S_0}$ kommt keine Länge vor. Bei gleicher Kraft und gleichem Querschnitt ist die Spannung gleich, egal wie lang der Draht ist.`, 'In der Spannung steckt keine Länge.') },
  ],
  hint: T`Gehe der Reihe nach: $\sigma = \frac{F}{S_0}$, dann $\varepsilon = \frac{\sigma}{E}$, dann $\Delta L = \varepsilon \cdot L_0$.`,
  explanation: {
    detailed: T`Kraft und Querschnitt sind gleich, also auch $\sigma = \frac{F}{S_0}$. Gleicher Werkstoff heißt gleiches $E$, also auch gleiche Dehnung $\varepsilon = \frac{\sigma}{E}$. Erst die Verlängerung $\Delta L = \varepsilon \cdot L_0$ hängt von der Länge ab: doppelt so viel.`,
    short: T`$\sigma$ und $\varepsilon$ gleich, $\Delta L = \varepsilon \cdot L_0$ doppelt.`,
  },
  cards: HOOKE_KARTE,
  ref: KAPITEL,
})

const STEIF_WAEHLEN = single({
  id: 'wk-zv-steif-waehlen',
  no: 220,
  level: 2,
  fact: 'zv-steif-waehlen',
  part: 'hooke',
  title: 'Steif bauen',
  prompt: 'Ein Bauteil soll sich unter seiner Last elastisch möglichst wenig verformen. Auf welchen Kennwert achtet man bei der Wahl des Werkstoffs zuerst?',
  correct: { id: 'r', text: T`Auf einen großen E-Modul $E$` },
  wrong: [
    { id: 'f1', text: T`Auf hohe Zugfestigkeit $R_m$`, misconception: 'wk-mis-zv-e-festigkeit', why: why(T`Die Zugfestigkeit sagt, wie viel ein Bauteil aushält, bevor es versagt. Gefragt ist etwas anderes: wie stark es sich weit darunter verformt.`, T`Gefragt ist die Verformung, nicht das Versagen.`) },
    { id: 'f2', text: T`Auf große Bruchdehnung $A$`, misconception: 'wk-mis-zv-e-zaeh' },
    { id: 'f3', text: 'Auf eine möglichst große Härte', misconception: 'wk-mis-zv-haerte' },
    { id: 'f4', text: T`Auf eine hohe Streckgrenze $R_{eH}$`, misconception: 'wk-mis-zv-steif-fest', why: why(T`Die Streckgrenze sagt, ab welcher Spannung ein Bauteil bleibend nachgibt. Gefragt ist etwas anderes: wie stark es sich darunter elastisch verformt.`, T`Gefragt ist die elastische Verformung, nicht die Grenze.`) },
  ],
  hint: 'Gefragt ist nicht, wann es bricht oder bleibend nachgibt, sondern wie stark es sich unter Last elastisch verformt.',
  explanation: {
    detailed: T`Wie stark sich ein Bauteil elastisch verformt, sagt $\varepsilon = \frac{\sigma}{E}$: Bei gleicher Spannung dehnt es sich umso weniger, je größer $E$ ist. Festigkeit und Streckgrenze sagen, wie viel es aushält, bevor es bleibend nachgibt oder bricht; steifer machen sie es nicht.`,
    short: T`Steifigkeit kommt vom E-Modul: $\varepsilon = \frac{\sigma}{E}$.`,
  },
  cards: HOOKE_KARTE,
  ref: KAPITEL,
})

const BLEIBEND_AB = single({
  id: 'wk-zv-bleibend-ab',
  no: 221,
  level: 2,
  fact: 'zv-bleibend-ab',
  part: 'hooke',
  title: 'Wann bleibt etwas?',
  prompt: 'Ein Stab aus Baustahl wird belastet und wieder entlastet. Woran entscheidet sich, ob er danach bleibend länger ist?',
  correct: { id: 'r', text: 'Ob die Spannung dabei über der Streckgrenze lag' },
  wrong: [
    { id: 'f1', text: 'Ob sich der Stab dabei schon eingeschnürt hat', misconception: 'wk-mis-zv-bleibend-einschnuerung', why: why(T`Prüfe, in welchem Teil der Kurve sich eine Probe nach dem Entlasten nicht mehr ganz zurückformt. Liegt das erst am Ende der Kurve?`, T`Wo endet das ganz elastische Verhalten?`) },
    { id: 'f2', text: T`Ob die Spannung über der Zugfestigkeit $R_m$ lag`, misconception: 'wk-mis-zv-rm-re', why: why(T`Prüfe, in welchem Teil der Kurve sich eine Probe nach dem Entlasten nicht mehr ganz zurückformt. Liegt das erst am Maximum?`, T`Wo endet das ganz elastische Verhalten?`) },
    { id: 'f3', text: 'Ob die Kraft größer als etwa ein Kilonewton war', misconception: 'wk-mis-zv-spannung-kraft' },
    { id: 'f4', text: 'Ob die Gesamtdehnung unter Last über 0,2 % lag', misconception: 'wk-mis-zv-rp-gesamt', why: why(T`Eine feste Dehnung als Grenze gibt es nicht: Bei Baustahl ist das Ende der Geraden die Spitze $R_{eH}$, und die zugehörige elastische Dehnung $\frac{R_{eH}}{E}$ hängt von Streckgrenze und E-Modul ab. Die 0,2 % gehören zur Dehngrenze anderer Werkstoffe und sind dort bleibend gemeint.`, 'Die Grenze ist eine Spannung, keine feste Dehnung.') },
  ],
  hint: 'Wo endet in der Kurve der Bereich, in dem alles zurückfedert?',
  explanation: {
    detailed: T`Bis zur Streckgrenze ($R_{eH}$ bei Baustahl) verformt sich der Stab nur elastisch und federt ganz zurück. Liegt die Spannung darüber, bleibt nach dem Entlasten eine Dehnung. Mit der Einschnürung oder mit $R_m$ hat das nichts zu tun, die kommen viel später.`,
    short: 'Bleibend wird es über der Streckgrenze.',
  },
  cards: BLEIBEND_KARTE,
  ref: KAPITEL,
})

const AT_A = single({
  id: 'wk-zv-at-a',
  no: 222,
  level: 2,
  fact: 'zv-at-a',
  part: 'kennwerte',
  title: T`$A_t$ und $A$`,
  prompt: T`Was unterscheidet die Gesamtdehnung beim Bruch $A_t$ von der Bruchdehnung $A$?`,
  correct: { id: 'r', text: T`$A_t$ enthält noch den elastischen Anteil, $A$ nur den bleibenden; deshalb ist $A_t$ etwas größer` },
  wrong: [
    { id: 'f1', text: T`$A_t$ gilt für lange Proben, $A$ für kurze; beide sind bleibend und unterscheiden sich nur in der Länge`, misconception: 'wk-mis-zv-gesamt-bleibend', why: why(T`Der Index t steht nicht für eine Probenlänge. Prüfe, ob $A_t$ unter Last oder nach dem Bruch abgelesen wird und was in dieser Zeit zurückfedert.`, T`Unter Last oder nach dem Bruch?`) },
    { id: 'f2', text: T`$A_t$ ist die Dehnung am Maximum der Kurve, $A$ die beim Bruch; deshalb ist $A_t$ etwas kleiner`, misconception: 'wk-mis-zv-ag-a' },
    { id: 'f3', text: T`$A_t$ ist kleiner, weil beim Bruch ein Teil der Dehnung verloren geht; $A$ enthält alles`, misconception: 'wk-mis-zv-entlastung-kurve' },
    { id: 'f4', text: T`$A_t$ steht in Millimetern, $A$ in Prozent; sonst sind beide genau dieselbe Dehnung`, misconception: 'wk-mis-zv-dehnung-einheit' },
  ],
  hint: 'Was federt beim Bruch zurück, und was bleibt?',
  explanation: {
    detailed: T`$A_t$ liest man unter Last am Ende der Kurve ab; darin steckt noch der elastische Anteil $\frac{\sigma_\text{Bruch}}{E}$. Beim Bruch federt dieser Teil zurück, übrig bleibt $A$. Ebenso gehören $A_{gt}$ und $A_g$ zum Maximum.`,
    short: T`$A_t = A + \frac{\sigma_\text{Bruch}}{E}$: mit elastischem Anteil.`,
  },
  cards: BLEIBEND_KARTE,
  ref: KAPITEL,
})

const VOR_RM_ENTLASTET = single({
  id: 'wk-zv-vor-rm-entlastet',
  no: 223,
  level: 2,
  fact: 'zv-vor-rm-entlastet',
  part: 'kennwerte',
  title: T`Kurz vor $R_m$ entlastet`,
  prompt: T`Eine Probe wird bis kurz vor das Maximum $R_m$ gezogen und dann ganz entlastet. Welche bleibende Dehnung hat sie ungefähr?`,
  correct: { id: 'r', text: T`Etwas weniger als die Gleichmaßdehnung $A_g$` },
  wrong: [
    { id: 'f1', text: 'Keine, denn gebrochen ist sie ja noch nicht', misconception: 'wk-mis-zv-bleibend-einschnuerung' },
    { id: 'f2', text: 'Die ganze Gesamtdehnung, die sie unter Last hatte', misconception: 'wk-mis-zv-entlastung-kurve' },
    { id: 'f3', text: T`Die Bruchdehnung $A$ des Werkstoffs`, misconception: 'wk-mis-zv-ag-a' },
    { id: 'f4', text: 'Genau 0,2 %, wie bei der Dehngrenze', misconception: 'wk-mis-zv-rp-gesamt', why: why('Die 0,2 % bleiben nur, wenn man bis zur Dehngrenze zieht. Wer viel weiter zieht, bis fast zum Maximum, hat entsprechend mehr bleibende Dehnung.', 'Weiter gezogen heißt mehr bleibend.') },
  ],
  hint: 'Beim Entlasten geht man parallel zur Hookeschen Geraden zurück. Wo trifft diese Linie vom Maximum aus die ε-Achse?',
  explanation: {
    detailed: T`Beim Entlasten geht nur der elastische Anteil zurück, parallel zur Hookeschen Geraden. Vom Maximum aus träfe diese Linie die ε-Achse bei $A_g$. Kurz davor entlastet, bleibt also etwas weniger als $A_g$.`,
    short: T`Knapp unter $A_g$: Nur der elastische Anteil federt zurück.`,
  },
  cards: BLEIBEND_KARTE,
  ref: KAPITEL,
})

const UMFORMEN_WAEHLEN = single({
  id: 'wk-zv-umformen-waehlen',
  no: 224,
  level: 2,
  fact: 'zv-umformen-waehlen',
  part: 'kennwerte',
  title: 'Gut umformbar',
  prompt: T`Stahl S hat das Streckgrenzenverhältnis $\frac{R_{eH}}{R_m} = 0{,}6$, Stahl T hat $0{,}9$. Welcher lässt sich besser umformen, etwa zu einem tiefgezogenen Napf?`,
  correct: { id: 'r', text: 'S: Zwischen Streckgrenze und Zugfestigkeit bleibt viel Spielraum' },
  wrong: [
    { id: 'f1', text: 'T: Seine Streckgrenze liegt nah an der Zugfestigkeit, er fließt also lange', misconception: 'wk-mis-zv-verhaeltnis-gross', why: why(T`Prüfe, was zwischen Streckgrenze und Zugfestigkeit geschieht: Dort verformt sich der Werkstoff bleibend, ohne zu reißen. Wie groß ist dieser Bereich, wenn beide nah beieinanderliegen?`, T`Wie viel Platz liegt zwischen beiden?`) },
    { id: 'f2', text: 'Beide gleich: Das Verhältnis zeigt nur die Festigkeit, nicht die Umformbarkeit', misconception: 'wk-mis-zv-verhaeltnis-festigkeit' },
    { id: 'f3', text: 'T: Ein großes Verhältnis heißt ein hoher E-Modul', misconception: 'wk-mis-zv-e-festigkeit', why: why('Der E-Modul kommt im Streckgrenzenverhältnis nicht vor, und alle Stähle haben etwa denselben. Das Verhältnis sagt, wie weit die Streckgrenze unter der Zugfestigkeit liegt.', 'Im Verhältnis steckt kein E-Modul.') },
    { id: 'f4', text: T`S: Er hat bestimmt das kleinere $R_m$ von beiden`, misconception: 'wk-mis-zv-verhaeltnis-festigkeit', why: why(T`Aus dem Verhältnis allein lässt sich $R_m$ nicht ablesen: 0,6 kann zu einem festen wie zu einem weichen Stahl gehören. Es sagt nur, wie viel Abstand zwischen Streckgrenze und Zugfestigkeit liegt.`, T`Das Verhältnis verrät $R_m$ nicht.`) },
  ],
  hint: 'Umformen heißt: bleibend verformen, ohne dass das Bauteil reißt. Wie viel Spannungsabstand hat man dafür zwischen den beiden Kennwerten?',
  explanation: {
    detailed: T`Umformen beginnt an der Streckgrenze und muss vor der Zugfestigkeit enden. Bei 0,6 liegt viel Abstand dazwischen, der Werkstoff verfestigt sich lange und lässt sich gut umformen. Bei 0,9 beginnt das Fließen erst kurz vor $R_m$; das ist gut für Bauteile, die nicht nachgeben sollen, aber schlecht zum Umformen.`,
    short: 'Kleines Verhältnis: viel Spielraum zum Umformen.',
  },
  cards: MESSWERTE_KARTE,
  ref: KAPITEL,
})

const ERST_NACH_RM = single({
  id: 'wk-zv-erst-nach-rm',
  no: 225,
  level: 2,
  fact: 'zv-erst-nach-rm',
  part: 'kennwerte',
  title: 'Warum erst nach dem Maximum?',
  prompt: T`Warum schnürt sich eine Probe erst nach dem Maximum $R_m$ ein und nicht schon kurz nach der Streckgrenze?`,
  correct: { id: 'r', text: 'Bis zum Maximum gleicht die Verfestigung aus, dass der Querschnitt dünner wird, danach nicht' },
  wrong: [
    { id: 'f1', text: 'Bis zum Maximum verformt sich die Probe nur elastisch und federt zurück, danach erst bleibend', misconception: 'wk-mis-zv-bleibend-einschnuerung' },
    { id: 'f2', text: 'Am Maximum wird der Werkstoff schwächer und fängt an, an einer zufälligen Stelle zu reißen', misconception: 'wk-mis-zv-schwaecher' },
    { id: 'f3', text: 'Die Einschnürung beginnt schon an der Streckgrenze, man sieht sie nur erst nach dem Maximum', misconception: 'wk-mis-zv-einschnuerung-re', why: why(T`Prüfe an der Gleichmaßdehnung: Bis zu welchem Punkt dehnt sich die Probe nachweislich überall gleich? Eine verborgene Einschnürung passt nicht dazu.`, T`Bis wohin dehnt sie sich überall gleich?`) },
    { id: 'f4', text: 'Die Traverse fährt nach dem Maximum schneller und zieht die Probe deshalb an einer Stelle lang', misconception: 'wk-mis-zv-ma-kraft-konstant', why: why('Die Traverse fährt den ganzen Versuch über gleichmäßig. Was sich am Maximum ändert, liegt in der Probe: wie sehr sie sich noch verfestigt.', 'Die Traverse fährt gleichmäßig; die Ursache liegt in der Probe.') },
  ],
  hint: 'Wird eine Stelle etwas dünner, steigt dort die Spannung. Was hilft dagegen, solange die Kurve noch steigt?',
  explanation: {
    detailed: T`Wird eine Stelle etwas dünner, steigt dort die Spannung. Solange sich der Werkstoff stark genug verfestigt, wird diese Stelle dabei fester, und die Dehnung wandert weiter: Die Probe dehnt sich gleichmäßig. Am Maximum reicht die Verfestigung nicht mehr; eine Stelle wird immer dünner, die Probe schnürt sich dort ein.`,
    short: 'Die Verfestigung gleicht bis zum Maximum aus, danach nicht mehr.',
  },
  cards: KURVE_KARTE,
  ref: 'Ergänzung',
})

// ================================================================ Klausurniveau

const AUSWERTUNG = order({
  id: 'wk-zv-auswertung',
  no: 313,
  level: 3,
  fact: 'zv-auswertung',
  part: 'maschine',
  title: 'Vom Messwert zum Kennwert',
  prompt: T`Bring in die richtige Reihenfolge, wie man von der Probe zu den Kennwerten $R_m$, $A$ und $Z$ kommt.`,
  items: [
    { id: 'vermessen', text: T`Probe prüfen und vermessen: $d_0$ und $L_0$` },
    { id: 'einrichten', text: 'Einspannen und das Extensometer ansetzen' },
    { id: 'ziehen', text: T`Bis zum Bruch ziehen; aus $F$ und $\Delta L$ entsteht die σ-ε-Kurve` },
    { id: 'bruchstuecke', text: T`Bruchstücke aneinanderlegen, $L_u$ und $d_u$ messen` },
    { id: 'kennwerte', text: T`$R_m$, $A$ und $Z$ angeben` },
  ],
  first: 'zuerst',
  last: 'zuletzt',
  traps: [
    { kind: 'swap', before: 'ziehen', after: 'vermessen', misconception: 'wk-mis-zv-querschnitt-bruch', why: why(T`Die Nennspannung bezieht sich auf den Querschnitt $S_0$ vor dem Versuch. Den muss man messen, solange die Probe noch unverformt ist; nach dem Ziehen ist er nicht mehr da.`, T`$S_0$ und $L_0$ misst man an der unverformten Probe.`) },
    { kind: 'swap', before: 'einrichten', after: 'vermessen', misconception: 'wk-mis-zv-ma-pruefen-spaet' },
    { kind: 'swap', before: 'kennwerte', after: 'bruchstuecke', misconception: 'wk-mis-zv-gesamt-bleibend' },
  ],
  hint: T`Was braucht man, um aus $F$ eine Spannung zu machen, und wann kann man es nur messen? Welche Werte gibt es erst nach dem Bruch?`,
  explanation: {
    detailed: T`Zuerst prüft und vermisst man die unverformte Probe ($d_0$ ergibt $S_0$, dazu $L_0$). Dann einspannen, Extensometer ansetzen und bis zum Bruch ziehen; aufgezeichnet werden $F$ und $\Delta L$. Daraus wird die σ-ε-Kurve. Für $A$ und $Z$ legt man die Bruchstücke aneinander und misst $L_u$ und $d_u$; erst dann stehen alle drei Kennwerte fest.`,
    short: T`Vermessen, einrichten, ziehen, $L_u$ und $d_u$ messen, Kennwerte.`,
  },
  cards: [...MASCHINE_KARTE, ...MESSWERTE_KARTE],
  ref: 'Ergänzung',
})

const KURVE_STATT_KRAFT = single({
  id: 'wk-zv-kurve-statt-kraft',
  no: 314,
  level: 3,
  fact: 'zv-kurve-statt-kraft',
  part: 'maschine',
  title: 'Gemessen und gezeichnet',
  prompt: T`Die Maschine misst nur $F$ und $\Delta L$. Warum gibt die Software trotzdem die σ-ε-Kurve aus und nicht einfach die Kraft-Verlängerungs-Kurve?`,
  correct: { id: 'r', text: 'Erst bezogen auf Querschnitt und Messlänge hängt die Kurve nicht mehr von der Größe der Probe ab' },
  wrong: [
    { id: 'f1', text: 'Die Kraft-Verlängerungs-Kurve gilt schon für den Werkstoff; die σ-ε-Kurve ist nur bequemer zu lesen', misconception: 'wk-mis-zv-kraftkurve', why: why(T`Prüfe es an zwei Proben aus demselben Werkstoff, eine doppelt so dick wie die andere: Hätten sie dieselbe Kraft-Verlängerungs-Kurve?`, T`Gleiche Kurve bei doppelter Dicke?`) },
    { id: 'f2', text: T`Die Kraftmesszelle misst in Wahrheit die Spannung, nur die Achse heißt bei der Maschine $F$`, misconception: 'wk-mis-zv-ma-misst-spannung' },
    { id: 'f3', text: 'Eine doppelt so lange Probe braucht die doppelte Kraft; die Kurve rechnet diese Länge wieder heraus', misconception: 'wk-mis-zv-doppelte-laenge' },
    { id: 'f4', text: 'Die σ-ε-Kurve zeigt nur den bleibenden Teil der Dehnung; die elastische fällt so heraus', misconception: 'wk-mis-zv-gesamt-bleibend', why: why('Die σ-ε-Kurve zeigt die Gesamtdehnung unter Last, mit dem elastischen Anteil. Sie ist die Kraft-Verlängerungs-Kurve in anderem Maßstab, sonst nichts.', 'Die Kurve zeigt die Gesamtdehnung.') },
  ],
  hint: 'Was passiert mit der Kraft-Verlängerungs-Kurve, wenn man dieselbe Prüfung mit einer dickeren oder längeren Probe wiederholt?',
  explanation: {
    detailed: T`Eine doppelt so dicke Probe braucht die doppelte Kraft, eine doppelt so lange verlängert sich doppelt. Die Kraft-Verlängerungs-Kurve hängt also von der Probe ab. Teilt man durch $S_0$ und $L_0$, bleibt für denselben Werkstoff dieselbe σ-ε-Kurve: Erst so lassen sich Werkstoffe vergleichen.`,
    short: T`Durch $S_0$ und $L_0$ geteilt, wird die Kurve werkstoffeigen.`,
  },
  cards: [...MASCHINE_KARTE, ...HOOKE_KARTE],
  ref: KAPITEL,
})

const KRAFT_EINSCHNUERUNG = single({
  id: 'wk-zv-kraft-einschnuerung',
  no: 315,
  level: 3,
  fact: 'zv-kraft-einschnuerung',
  part: 'maschine',
  title: 'Kraft beim Einschnüren',
  prompt: 'Die Traverse fährt gleichmäßig weiter, die Probe schnürt sich gerade ein. Was zeigt die Kraftmesszelle jetzt?',
  correct: { id: 'r', text: 'Eine sinkende Kraft, weil der Querschnitt in der Einschnürung immer kleiner wird' },
  wrong: [
    { id: 'f1', text: 'Eine gleichbleibende Kraft, weil die Traverse mit gleicher Geschwindigkeit weiterfährt', misconception: 'wk-mis-zv-ma-kraft-konstant' },
    { id: 'f2', text: 'Eine steigende Kraft, weil die höchste Kraft erst im Augenblick des Bruchs kommt', misconception: 'wk-mis-zv-rm-bruch', why: why(T`Die Höchstkraft gehört zur Zugfestigkeit $R_m$. Überlege, wo $R_m$ in der Kurve liegt und was die Probe dort gerade tut.`, T`Wo liegt $R_m$ in der Kurve?`) },
    { id: 'f3', text: 'Eine sinkende Kraft, weil der Werkstoff in der Einschnürung schwächer wird', misconception: 'wk-mis-zv-schwaecher', why: why(T`Der Werkstoff selbst wird in der Einschnürung nicht schwächer. Überlege, was sich dort an der Probe ändert.`, T`Nicht der Werkstoff ändert sich.`) },
    { id: 'f4', text: 'Gar nichts mehr, weil die Kraft erst nach dem Bruch ausgewertet wird', misconception: 'wk-mis-zv-ma-misst-spannung', why: why(T`Die Kraftmesszelle misst den ganzen Versuch über laufend, bis zum Bruch; ausgewertet wird danach, gemessen aber die ganze Zeit.`, T`Gemessen wird die ganze Zeit.`) },
  ],
  hint: 'Die Kraft ist Spannung mal tragender Querschnitt. Was geschieht mit dem Querschnitt in der Einschnürung?',
  explanation: {
    detailed: T`Nach dem Maximum wird der Querschnitt in der Einschnürung schnell kleiner. Die Verfestigung kann das nicht mehr ausgleichen, die tragbare Kraft sinkt, obwohl die Traverse gleichmäßig weiterfährt. Der Werkstoff wird dabei nicht schwächer: Die wahre Spannung $F/S$ steigt sogar weiter.`,
    short: 'Sie sinkt, weil der Querschnitt kleiner wird.',
  },
  cards: [...MASCHINE_KARTE, ...KURVE_KARTE],
  ref: KAPITEL,
})

const GROESSEN_HERKUNFT = match({
  id: 'wk-zv-groessen-herkunft',
  no: 316,
  level: 3,
  fact: 'zv-groessen-herkunft',
  part: 'maschine',
  title: 'Woher kommt welche Größe?',
  prompt: 'Ordne jeder Größe zu, woher man sie im Zugversuch bekommt.',
  pairs: [
    { id: 'f', left: T`$F$`, right: 'gemessen mit der Kraftmesszelle' },
    { id: 'dl', left: T`$\Delta L$`, right: 'gemessen mit dem Extensometer' },
    { id: 's0', left: T`$S_0$`, right: 'vor dem Versuch aus dem Durchmesser' },
    { id: 'sigma', left: T`$\sigma$`, right: T`gerechnet aus $F$ und $S_0$` },
    { id: 'eps', left: T`$\varepsilon$`, right: T`gerechnet aus $\Delta L$ und $L_0$` },
    { id: 'su', left: T`$S_u$`, right: 'nach dem Bruch an der Bruchstelle' },
  ],
  traps: [
    { pair: 'sigma', right: 'gemessen mit der Kraftmesszelle', misconception: 'wk-mis-zv-ma-misst-spannung' },
    { pair: 'dl', right: 'gemessen mit der Kraftmesszelle', misconception: 'wk-mis-zv-ma-kraft-weg' },
    { pair: 's0', right: 'nach dem Bruch an der Bruchstelle', misconception: 'wk-mis-zv-querschnitt-bruch' },
    { pair: 'eps', right: 'gemessen mit dem Extensometer', misconception: 'wk-mis-zv-ma-misst-spannung' },
  ],
  hint: 'Nur zwei Größen misst die Maschine beim Ziehen. Zwei misst man von Hand an der Probe, vorher bzw. nachher; zwei rechnet man.',
  explanation: {
    detailed: T`Beim Ziehen misst die Kraftmesszelle $F$ und das Extensometer $\Delta L$. $S_0$ kommt vor dem Versuch aus dem gemessenen Durchmesser $d_0$, $S_u$ nach dem Bruch aus $d_u$. Spannung $\sigma = \frac{F}{S_0}$ und Dehnung $\varepsilon = \frac{\Delta L}{L_0}$ rechnet die Software.`,
    short: T`Gemessen: $F$, $\Delta L$; von Hand: $S_0$, $S_u$; gerechnet: $\sigma$, $\varepsilon$.`,
  },
  cards: [...MASCHINE_KARTE, ...MESSWERTE_KARTE],
  ref: KAPITEL,
})

const KRAFT_VERLAUF = single({
  id: 'wk-zv-kraft-verlauf',
  no: 317,
  level: 3,
  fact: 'zv-kraft-verlauf',
  part: 'maschine',
  title: 'Gleichmäßig gefahren',
  prompt: 'Die Traverse fährt gleichmäßig. Warum steigt die Kraft an einer Probe aus Baustahl am Anfang steil und nach der Streckgrenze nur noch langsam?',
  correct: { id: 'r', text: 'Erst dehnt sie sich elastisch, das braucht viel Kraft; danach fließt sie und verfestigt sich nur langsam' },
  wrong: [
    { id: 'f1', text: 'Der Motor zieht am Anfang stärker an und lässt danach nach, damit die Probe nicht schon am Anfang bricht', misconception: 'wk-mis-zv-ma-kraft-konstant', why: why('Der Motor gibt keine Kraft vor, sondern einen gleichmäßigen Weg. Welche Kraft dafür nötig ist, bestimmt die Probe; die Kraftmesszelle misst sie nur.', 'Vorgegeben ist der Weg; die Kraft kommt aus der Probe.') },
    { id: 'f2', text: 'Nach der Streckgrenze schnürt sich die Probe schon ein und trägt deshalb an dieser Stelle kaum noch mehr Kraft', misconception: 'wk-mis-zv-einschnuerung-re' },
    { id: 'f3', text: 'Am Anfang ist der Werkstoff besonders fest; mit jeder Dehnung wird er ein Stück schwächer', misconception: 'wk-mis-zv-schwaecher' },
    { id: 'f4', text: 'Am Anfang misst das Extensometer noch nichts, deshalb erscheint die Kurve dort steil', misconception: 'wk-mis-zv-ma-kraft-weg', why: why('Das Extensometer misst von Beginn an. Die Kurve ist am Anfang steil, weil die Probe dort wirklich viel Kraft für wenig Verlängerung braucht.', 'Gemessen wird von Beginn an.') },
  ],
  hint: 'Welcher Teil der Kurve folgt dem Hookeschen Gesetz, und was geschieht danach mit der Probe?',
  explanation: {
    detailed: T`Auf der Hookeschen Geraden dehnt sich die Probe nur elastisch: Für wenig Verlängerung braucht man viel Kraft ($\sigma = E \cdot \varepsilon$ mit großem $E$). Über der Streckgrenze fließt sie bleibend, und die Kraft steigt nur noch so weit, wie sich der Werkstoff verfestigt. Die Traverse fährt dabei die ganze Zeit gleich schnell.`,
    short: 'Elastisch steil, danach Fließen mit langsamer Verfestigung.',
  },
  cards: [...MASCHINE_KARTE, ...KURVE_KARTE],
  ref: KAPITEL,
})

const GLEICH_VERLAENGERT = single({
  id: 'wk-zv-gleich-verlaengert',
  no: 318,
  level: 3,
  fact: 'zv-gleich-verlaengert',
  part: 'hooke',
  title: 'Gleich gedehnt',
  prompt: T`Ein Stab aus Stahl ($E = ${E_MODULI.stahl}\,\mathrm{GPa}$) und ein gleich geformter aus einer Aluminiumlegierung ($E = ${E_MODULI.aluminium}\,\mathrm{GPa}$) werden elastisch so belastet, dass sie sich gleich stark dehnen. Was gilt für die Spannungen?`,
  correct: { id: 'r', text: `Im Stahl ist die Spannung ${TIMES} so groß wie im Aluminium` },
  wrong: [
    { id: 'f1', text: `Im Aluminium ist die Spannung ${TIMES} so groß wie im Stahl`, misconception: 'wk-mis-zv-e-dehnung' },
    { id: 'f2', text: 'Beide Spannungen sind gleich groß, weil die Dehnung gleich ist', misconception: 'wk-mis-zv-spannung-dehnung' },
    { id: 'f3', text: 'Die Spannungen hängen von den Festigkeiten ab, nicht vom E-Modul', misconception: 'wk-mis-zv-e-festigkeit' },
    { id: 'f4', text: 'Ohne die Längen der Stäbe lässt sich darüber nichts sagen', misconception: 'wk-mis-zv-doppelte-laenge', why: why(T`Gleiche Dehnung heißt gleiches $\varepsilon$; die Länge ist darin schon herausgerechnet. Mit $\sigma = E \cdot \varepsilon$ folgt die Spannung allein aus dem E-Modul.`, 'In der Dehnung ist die Länge schon herausgerechnet.') },
  ],
  hint: T`$\sigma = E \cdot \varepsilon$ mit gleichem $\varepsilon$: Wie verhalten sich die Spannungen?`,
  explanation: {
    detailed: T`Bei gleicher Dehnung gilt $\frac{\sigma_\text{Stahl}}{\sigma_\text{Al}} = \frac{E_\text{Stahl}}{E_\text{Al}} = \frac{${E_MODULI.stahl}}{${E_MODULI.aluminium}} = ${E_RATIO}$. Der steifere Stahl braucht für dieselbe Dehnung ${TIMES} so viel Spannung.`,
    short: T`$\sigma = E \cdot \varepsilon$: ${TIMES} so viel im Stahl.`,
  },
  cards: HOOKE_KARTE,
  ref: KAPITEL,
})

const FESTER_NICHT_STEIFER = single({
  id: 'wk-zv-fester-nicht-steifer',
  no: 319,
  level: 3,
  fact: 'zv-fester-nicht-steifer',
  part: 'hooke',
  title: 'Fester, aber nicht steifer',
  prompt: 'Ein Träger aus Baustahl biegt sich unter seiner Last zu stark durch, bricht aber nicht. Hilft es, ihn in gleicher Form aus einem viel festeren Vergütungsstahl zu bauen?',
  correct: { id: 'r', text: 'Kaum: Alle Stähle haben fast denselben E-Modul; steifer wird er durch mehr Querschnitt' },
  wrong: [
    { id: 'f1', text: 'Ja: Der festere Stahl verformt sich unter derselben Last elastisch deutlich weniger und biegt sich kaum', misconception: 'wk-mis-zv-steif-fest' },
    { id: 'f2', text: 'Ja: Der festere Stahl ist auch härter, und härtere Werkstoffe geben weniger nach', misconception: 'wk-mis-zv-haerte' },
    { id: 'f3', text: 'Ja: Mit der höheren Zugfestigkeit wächst auch der E-Modul fast im gleichen Verhältnis mit', misconception: 'wk-mis-zv-e-festigkeit' },
    { id: 'f4', text: 'Nein: Ein festerer Stahl biegt sich sogar stärker durch, weil er weniger zäh ist', misconception: 'wk-mis-zv-e-zaeh', why: why(T`Ob ein Werkstoff zäh ist, sagt, wie viel er sich bis zum Bruch verformen lässt. Hier geht es um die elastische Durchbiegung unter Last: Welcher Kennwert bestimmt die?`, T`Zähigkeit betrifft den Bruch, nicht die elastische Durchbiegung.`) },
  ],
  hint: 'Bricht der Träger, oder verformt er sich nur elastisch zu stark? Welcher Kennwert gehört zu welchem Problem?',
  explanation: {
    detailed: T`Die Durchbiegung ist hier elastisch, und die bestimmt der E-Modul: $\varepsilon = \frac{\sigma}{E}$. Alle Stähle, weich oder hochfest, haben etwa denselben E-Modul von rund ${E_MODULI.stahl} GPa. Ein festerer Stahl hält mehr aus, bevor er bleibend nachgibt, biegt sich aber genauso. Steifer wird der Träger nur mit mehr Querschnitt, einer günstigeren Form oder einem Werkstoff mit größerem E-Modul.`,
    short: 'Steifigkeit kommt vom E-Modul, und der ist bei allen Stählen fast gleich.',
  },
  cards: HOOKE_KARTE,
  ref: 'Ergänzung',
})

const DOPPELT_DICK_LANG = single({
  id: 'wk-zv-doppelt-dick-lang',
  no: 320,
  level: 3,
  fact: 'zv-doppelt-dick-lang',
  part: 'hooke',
  title: 'Doppelt dick und doppelt lang',
  prompt: T`Eine Kraft $F$ verlängert einen Draht elastisch um $\Delta L$. Ein zweiter Draht aus demselben Werkstoff hat den doppelten Durchmesser und die doppelte Länge. Wie stark verlängert ihn dieselbe Kraft?`,
  correct: { id: 'r', text: T`Um $\frac{\Delta L}{2}$` },
  wrong: [
    { id: 'f1', text: T`Um $\Delta L$`, misconception: 'wk-mis-zv-querschnitt-linear' },
    { id: 'f2', text: T`Um $\frac{\Delta L}{4}$`, misconception: 'wk-mis-zv-dehnung-einheit', why: why(T`Prüfe, ob neben dem Querschnitt auch die Länge in die Verlängerung eingeht: $\Delta L = \varepsilon \cdot L_0$.`, T`Zählt auch die Länge?`) },
    { id: 'f3', text: T`Um $2\,\Delta L$`, misconception: 'wk-mis-zv-spannung-kraft', why: why(T`Die doppelte Länge verdoppelt die Verlängerung. Prüfe aber auch den Durchmesser: Was macht er mit dem Querschnitt $S_0 = \frac{\pi d_0^2}{4}$ und damit mit der Spannung?`, T`Auch der Durchmesser zählt.`) },
    { id: 'f4', text: T`Um $\frac{\Delta L}{8}$`, misconception: 'wk-mis-zv-doppelte-laenge' },
  ],
  hint: T`Querschnitt $S_0 = \frac{\pi d_0^2}{4}$: Was macht der doppelte Durchmesser? Dann $\varepsilon = \frac{F}{S_0 E}$ und $\Delta L = \varepsilon \cdot L_0$.`,
  explanation: {
    detailed: T`Doppelter Durchmesser heißt vierfacher Querschnitt, also ein Viertel der Spannung und der Dehnung. Die doppelte Länge verdoppelt die Verlängerung: $\Delta L_2 = \frac{1}{4} \cdot 2 \cdot \Delta L = \frac{\Delta L}{2}$. Kurz: $\Delta L = \frac{F\,L_0}{S_0\,E}$.`,
    short: T`$\Delta L = \frac{F\,L_0}{S_0\,E}$: $\frac{2}{4} = \frac{1}{2}$.`,
  },
  cards: HOOKE_KARTE,
  ref: KAPITEL,
})

const HOOKE_AUSSAGEN = multiAt(3)({
  id: 'wk-zv-hooke-aussagen',
  no: 321,
  fact: 'zv-hooke-aussagen',
  part: 'hooke',
  title: 'Hookesches Gesetz',
  prompt: T`Welche Aussagen zum Hookeschen Gesetz $\sigma = E \cdot \varepsilon$ stimmen? Wähle alle richtigen Aussagen.`,
  correct: ['Es gilt bis zur Streckgrenze.', 'Dort gibt die doppelte Spannung die doppelte Dehnung.', 'Entlastet man aus diesem Bereich, bleibt keine Dehnung.'],
  wrong: [
    { id: 'f1', text: 'Es gilt, solange sich die Probe nicht einschnürt.', misconception: 'wk-mis-zv-hooke-ueberall' },
    { id: 'f2', text: 'Ein großer E-Modul gibt bei gleicher Spannung mehr Dehnung.', misconception: 'wk-mis-zv-e-dehnung' },
    { id: 'f3', text: 'Mit demselben E gilt es auch für Kraft und Verlängerung.', misconception: 'wk-mis-zv-kraftkurve' },
    { id: 'f4', text: 'Es gilt auch im Lüdersbereich, die Spannung bleibt dort gleich.', misconception: 'wk-mis-zv-lueders-elastisch' },
  ],
  hint: T`Das Gesetz beschreibt eine Gerade durch den Ursprung. Wo verläuft die Kurve so, und welche Größen stehen auf ihren Achsen?`,
  explanation: {
    detailed: T`$\sigma = E \cdot \varepsilon$ ist die Hookesche Gerade: Sie gilt bis zur Streckgrenze, dort sind Spannung und Dehnung verhältnisgleich, und alles federt beim Entlasten zurück. Für Kraft und Verlängerung gilt ein anderer Faktor, der von $S_0$ und $L_0$ abhängt: $F = \frac{E\,S_0}{L_0}\,\Delta L$.`,
    short: 'Bis zur Streckgrenze, verhältnisgleich, ganz elastisch.',
  },
  cards: HOOKE_KARTE,
  ref: KAPITEL,
})

const A5_A10 = single({
  id: 'wk-zv-a5-a10',
  no: 322,
  level: 3,
  fact: 'zv-a5-a10',
  part: 'kennwerte',
  title: T`$A_5$ und $A_{10}$`,
  prompt: T`Warum ist die Bruchdehnung $A_{10}$ (Messlänge $10\,d_0$) eines Werkstoffs meist kleiner als $A_5$ (Messlänge $5\,d_0$)?`,
  correct: { id: 'r', text: 'Die Einschnürung längt nur ein kurzes Stück; auf mehr Messlänge verteilt, sind das weniger Prozent' },
  wrong: [
    { id: 'f1', text: T`Sie sind gleich groß: Die Dehnung ist auf die Messlänge bezogen und hängt deshalb nie von $L_0$ ab`, misconception: 'wk-mis-zv-a-laenge' },
    { id: 'f2', text: 'Die lange Probe braucht für dieselbe Verlängerung weniger Kraft und bricht deshalb schon bei kleinerer Dehnung', misconception: 'wk-mis-zv-doppelte-laenge' },
    { id: 'f3', text: T`$A_{10}$ ist größer: Die doppelte Messlänge verlängert sich doppelt, also doppelte Dehnung`, misconception: 'wk-mis-zv-dehnung-einheit', why: why(T`Doppelte Länge, doppelte Verlängerung heißt gleiche Dehnung, nicht doppelte: Man teilt ja durch die doppelte Länge. Und für die Einschnürung gilt nicht einmal das.`, 'Doppelte Verlängerung durch doppelte Länge: gleiche Dehnung.') },
    { id: 'f4', text: T`$A_{10}$ enthält den elastischen Anteil, $A_5$ nicht; dadurch sieht $A_{10}$ kleiner aus`, misconception: 'wk-mis-zv-gesamt-bleibend' },
  ],
  hint: 'Bis zum Maximum dehnt sich die Probe überall gleich. Wo liegt der Rest der Verlängerung bis zum Bruch?',
  explanation: {
    detailed: T`Bis zur Gleichmaßdehnung dehnt sich jede Messlänge gleich, das gibt in Prozent dasselbe. Die Einschnürung danach verlängert aber nur ein kurzes Stück um die Bruchstelle, etwa gleich viele Millimeter. Bezogen auf die doppelte Messlänge sind das halb so viele Prozent; deshalb ist $A_{10}$ kleiner als $A_5$, und man gibt den Index immer an.`,
    short: T`Die Einschnürung ist örtlich; auf längere Messlänge verteilt, wirkt sie weniger.`,
  },
  cards: MESSWERTE_KARTE,
  ref: 'Ergänzung',
})

const WAHRE_SPANNUNG = single({
  id: 'wk-zv-wahre-spannung',
  no: 323,
  level: 3,
  fact: 'zv-wahre-spannung',
  part: 'kennwerte',
  title: 'Wahre Spannung',
  prompt: T`Nach $R_m$ fällt die Nennspannung $\frac{F}{S_0}$. Was tut im selben Abschnitt die wahre Spannung $\frac{F}{S}$ mit dem gerade vorhandenen Querschnitt $S$?`,
  correct: { id: 'r', text: 'Sie steigt weiter, weil der Querschnitt schneller abnimmt als die Kraft' },
  wrong: [
    { id: 'f1', text: 'Sie fällt genauso, weil der Werkstoff nach dem Maximum immer schwächer wird', misconception: 'wk-mis-zv-schwaecher', why: why(T`Der Werkstoff wird nach dem Maximum nicht schwächer. Vergleiche, was in der Einschnürung schneller abnimmt: die Kraft im Zähler oder der Querschnitt $S$ im Nenner.`, T`Was nimmt schneller ab?`) },
    { id: 'f2', text: 'Sie fällt genauso, denn in beiden steht dieselbe sinkende Kraft im Zähler', misconception: 'wk-mis-zv-wahre-faellt' },
    { id: 'f3', text: T`Sie bleibt bis zum Bruch auf dem Wert $R_m$ stehen und fällt dann`, misconception: 'wk-mis-zv-rm-bruch' },
    { id: 'f4', text: T`Sie ist dort kleiner als die Nennspannung, weil $S$ größer als $S_0$ ist`, misconception: 'wk-mis-zv-querschnitt-bruch', why: why(T`Beim Ziehen wird die Probe dünner, nie dicker: $S$ ist immer kleiner als $S_0$. Mit dem kleineren Querschnitt im Nenner ist die wahre Spannung größer als die Nennspannung.`, T`$S < S_0$, also ist $\frac{F}{S}$ größer.`) },
  ],
  hint: T`In beiden steht dieselbe Kraft im Zähler. Was geschieht mit $S$ in der Einschnürung, und was mit $S_0$?`,
  explanation: {
    detailed: T`Die Nennspannung teilt immer durch $S_0$; sie fällt, weil die Kraft sinkt. In der Einschnürung nimmt der Querschnitt $S$ aber schneller ab als die Kraft, und mit ihm im Nenner steigt die wahre Spannung bis zum Bruch weiter. Der Werkstoff wird also nicht schwächer, er hat nur weniger Fläche.`,
    short: T`Sie steigt weiter, $S$ schrumpft schneller als $F$.`,
  },
  cards: KURVE_KARTE,
  ref: KAPITEL,
})

const DRAHT_LAENGEN = single({
  id: 'wk-zv-draht-laengen',
  no: 324,
  level: 3,
  fact: 'zv-draht-laengen',
  part: 'kennwerte',
  title: 'Bleibend längen, ohne zu reißen',
  prompt: 'Ein Draht soll durch Ziehen über seine ganze Länge gleichmäßig bleibend länger werden. Wie weit darf man ihn höchstens ziehen?',
  correct: { id: 'r', text: T`Über die Streckgrenze, höchstens bis zum Maximum $R_m$ (bleibend $A_g$); danach schnürt er ein` },
  wrong: [
    { id: 'f1', text: T`Nur bis knapp unter die Streckgrenze, damit nichts reißt und er die neue Länge behält`, misconception: 'wk-mis-zv-elastisch-bleibt' },
    { id: 'f2', text: T`Bis kurz vor die Bruchdehnung $A$; bis dahin dehnt er sich überall gleich`, misconception: 'wk-mis-zv-umformen-a' },
    { id: 'f3', text: T`Genau bis 0,2 % Gesamtdehnung, wie bei der Dehngrenze $R_{p0,2}$ festgelegt`, misconception: 'wk-mis-zv-rp-gesamt' },
    { id: 'f4', text: T`Bis die Einschnürung beginnt, denn erst mit ihr verformt er sich überhaupt bleibend`, misconception: 'wk-mis-zv-bleibend-einschnuerung', why: why(T`Prüfe, ab welchem Punkt der Kurve nach dem Entlasten etwas übrig bleibt. Liegt er wirklich erst bei der Einschnürung?`, T`Ab wann bleibt etwas?`) },
  ],
  hint: 'Unter welcher Grenze federt alles zurück, und ab welchem Punkt dehnt sich der Draht nicht mehr überall gleich?',
  explanation: {
    detailed: T`Bleibend länger wird der Draht erst über der Streckgrenze. Gleichmäßig über die ganze Länge dehnt er sich aber nur bis zum Maximum $R_m$; bleibend sind das die Gleichmaßdehnung $A_g$. Danach schnürt er sich an einer Stelle ein und reißt dort; das Stück bis $A$ taugt nicht zum gleichmäßigen Längen.`,
    short: T`Über die Streckgrenze, höchstens bis $R_m$.`,
  },
  cards: BLEIBEND_KARTE,
  ref: KAPITEL,
})

const RUECKFEDERUNG_AUSSAGEN = multiAt(3)({
  id: 'wk-zv-rueckfederung-aussagen',
  no: 325,
  fact: 'zv-rueckfederung-aussagen',
  part: 'kennwerte',
  title: 'Rückfederungsgeraden',
  prompt: 'Welche Aussagen über die Rückfederungsgeraden in der σ-ε-Kurve stimmen? Wähle alle richtigen Aussagen.',
  correct: ['Sie verlaufen parallel zur Hookeschen Geraden.', 'Ihr Schnitt mit der ε-Achse ist die bleibende Dehnung.', T`Vom Bruchpunkt aus führt sie zu $A$.`],
  wrong: [
    { id: 'f1', text: 'Sie führen senkrecht nach unten auf die ε-Achse.', misconception: 'wk-mis-zv-gesamt-bleibend' },
    { id: 'f2', text: 'Sie laufen auf der Kurve zurück bis zum Ursprung.', misconception: 'wk-mis-zv-entlastung-kurve' },
    { id: 'f3', text: T`Vom Maximum aus führt sie zu $A$.`, misconception: 'wk-mis-zv-ag-a' },
    { id: 'f4', text: 'Ihre Steigung ist die der Kurve an diesem Punkt.', misconception: 'wk-mis-zv-entlastung-kurve' },
  ],
  hint: 'Was federt beim Entlasten zurück, und nach welchem Gesetz?',
  explanation: {
    detailed: T`Beim Entlasten federt nur der elastische Anteil zurück, nach dem Hookeschen Gesetz: Die Linie läuft parallel zur Hookeschen Geraden. Wo sie die ε-Achse trifft, liegt die bleibende Dehnung; vom Maximum aus ist das $A_g$, vom Bruchpunkt aus $A$.`,
    short: T`Parallel zur Geraden; Schnitt mit der ε-Achse: $A_g$ bzw. $A$.`,
  },
  cards: BLEIBEND_KARTE,
  ref: KAPITEL,
})

export const ZUG_QUESTIONS_4A2C: readonly Question[] = [
  ABLAUF,
  KRAFTMESSZELLE,
  EXTENSOMETER,
  TEILE_AUFGABEN,
  WAS_FAEHRT,
  E_MODUL,
  ELASTISCH_ZURUECK,
  SPANNUNG_QUERSCHNITT,
  DEHNUNG_PROZENT,
  AG,
  A_DEFINITION,
  AUSGEPRAEGT_ERKENNEN,
  EINHEITEN,
  ABLAUF_PROBE,
  TRAVERSENWEG,
  SCHAEDEN,
  SCHUTZTUER,
  MESSGERAETE,
  GERADE_STEIL,
  DOPPELT_LANG,
  STEIF_WAEHLEN,
  BLEIBEND_AB,
  AT_A,
  VOR_RM_ENTLASTET,
  UMFORMEN_WAEHLEN,
  ERST_NACH_RM,
  AUSWERTUNG,
  KURVE_STATT_KRAFT,
  KRAFT_EINSCHNUERUNG,
  GROESSEN_HERKUNFT,
  KRAFT_VERLAUF,
  GLEICH_VERLAENGERT,
  FESTER_NICHT_STEIFER,
  DOPPELT_DICK_LANG,
  HOOKE_AUSSAGEN,
  A5_A10,
  WAHRE_SPANNUNG,
  DRAHT_LAENGEN,
  RUECKFEDERUNG_AUSSAGEN,
]
