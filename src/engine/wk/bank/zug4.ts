import type { Explanation, MatchQuestion, MultiChoice, OrderQuestion, Question, QuestionLevel, SingleChoice } from '../../quiz/types.ts'
import { E_MODULI } from '../materials.ts'

// Wissensfragen im Unterthema „Werkstoffe vergleichen“ des Zugversuchs, Schritt 4b-2 (M5): je Stufe sechs neue (zwei Kurven
// vergleichen, Keramik, Metall und Thermoplast, Spröd- und Verformungsbruch, Nenn- und wahre Spannung, gleiche Last bei anderem
// Werkstoff). Nummern 132–137, 232–237, 332–337 (Stufe · 100 + n, nie neu vergeben). In eigenen Worten nach docs/WERKSTOFFKUNDE.md,
// Kapitel 2 Teil 1; Regeln in docs/REGELN-WERKSTOFFKUNDE.md (Keramik gegen Metall nie als Reihenfolge der Zugfestigkeit, §5).
// Wo der allgemeine Text eines Denkfehlers die Antwort der Frage verriete, hat die falsche Antwort eine eigene Erklärung.

const T = String.raw
const KAPITEL = 'Skript Kapitel 2'
const VERGLEICH_KARTE = ['wk-zv-vergleich']
const KLASSEN_KARTE = ['wk-zv-klassen']
const BRUCH_KARTE = ['wk-zv-bruch']
const WAHRE_KARTE = ['wk-zv-wahre']
const LAST_KARTE = ['wk-zv-gleiche-last']

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })
const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })
const match = (q: Omit<MatchQuestion, 'kind'>): MatchQuestion => ({ ...q, kind: 'match' })
const order = (q: Omit<OrderQuestion, 'kind'>): OrderQuestion => ({ ...q, kind: 'order' })
const why = (detailed: string, short: string): Explanation => ({ detailed, short })

// Bilder im Ergebnis: erfundene Kennwerte eines Baustahls (wie die Karten), eines Vergütungsstahls und einer Aluminiumlegierung
const STEEL = 'b_210_355_330_2_510_18_28_420'
const VERG = 'v_210_780_900_7_12_760'
const ALU = 'a_70_250_300_8_12_260'
const ZWEI_STAEHLE = `wk-vg:${STEEL},${VERG},flaeche`
const STAHL_ALU = `wk-vg:${STEEL},${ALU},anfang`
const KLASSEN_BILD = 'wk-wkl:kmt,v0,namen'
const BRUCH_BILD = 'wk-bruch:beide'
const WAHRE_BILD = `wk-ws:${STEEL},z60`

// Frage 332 aus den E-Moduln der Kennwerttabelle
const STEEL_DL = 0.3
const ALU_DL = (STEEL_DL * E_MODULI.stahl) / E_MODULI.aluminium
const ALU_FACTOR = E_MODULI.stahl / E_MODULI.aluminium
const de = (x: number) => String(Math.round(x * 100) / 100).replace('.', '{,}')
if (Math.abs(ALU_FACTOR - 3) > 1e-9) throw new Error('Frage 332 nimmt an, dass Stahl dreimal so steif ist wie Aluminium')

// ================================================================ Grundlagen

const FESTER_WORAN = single({
  id: 'wk-zv-vg-fester-woran',
  no: 132,
  level: 1,
  fact: 'zv-vg-fester-woran',
  part: 'vergleich',
  title: 'Woran man den festeren erkennt',
  prompt: 'Die σ-ε-Kurven zweier Werkstoffe A und B liegen in einem Bild. Woran erkennst du den festeren Werkstoff?',
  correct: { id: 'r', text: 'Seine Kurve erreicht das höhere Maximum' },
  wrong: [
    { id: 'f1', text: 'Seine Kurve reicht weiter nach rechts, bevor sie bricht', misconception: 'wk-mis-zv-vg-fest-dehnung', why: why('Wie weit eine Kurve nach rechts reicht, ist eine Dehnung, die Bruchdehnung. Festigkeit ist aber eine Spannung. Welche Achse zeigt die Spannung?', 'Festigkeit ist eine Spannung, keine Dehnung.') },
    { id: 'f2', text: 'Seine Hookesche Gerade am Anfang steigt steiler an', misconception: 'wk-mis-zv-e-festigkeit', why: why('Die Steigung der Hookeschen Geraden ist der E-Modul, ein Maß für die Steifigkeit. Ein steiferer Werkstoff hält nicht unbedingt mehr Spannung aus.', 'Steigung ist Steifigkeit, nicht Festigkeit.') },
    { id: 'f3', text: 'Unter seiner Kurve liegt bis zum Bruch mehr Fläche', misconception: 'wk-mis-zv-vg-zaeh-fest', why: why('Die Fläche unter der Kurve ist die Arbeit bis zum Bruch, ein Maß für die Zähigkeit. Festigkeit ist die größte Spannung, die der Werkstoff erträgt.', 'Fläche ist Zähigkeit, nicht Festigkeit.') },
    { id: 'f4', text: 'Seine Kurve endet beim Bruch an der höheren Spannung', misconception: 'wk-mis-zv-festigkeit-bruch', why: why('Beim Bruch ist die Nennspannung schon wieder gefallen; dort liegt nicht die größte Spannung, die der Werkstoff erträgt. Wo in der Kurve steht die?', 'Beim Bruch ist die Spannung schon gefallen.') },
  ],
  hint: 'Festigkeit ist die höchste Spannung, die ein Werkstoff erträgt. Welche Achse zeigt die Spannung?',
  explanation: {
    detailed: T`Fester ist der Werkstoff, der die höhere Spannung erträgt: Sein Maximum $R_m$ liegt höher. Wie weit die Kurve nach rechts reicht, ist die Bruchdehnung; wie steil sie beginnt, ist der E-Modul; die Fläche darunter zeigt die Zähigkeit.`,
    short: T`Am höheren Maximum $R_m$.`,
  },
  cards: VERGLEICH_KARTE,
  ref: KAPITEL,
  resultFigure: ZWEI_STAEHLE,
})

const KERAMIK_KURVE = single({
  id: 'wk-zv-kl-keramik-kurve',
  no: 133,
  level: 1,
  fact: 'zv-kl-keramik-kurve',
  part: 'vergleich',
  title: 'Kurve einer Keramik',
  prompt: 'Wie sieht die σ-ε-Kurve einer Keramik aus?',
  correct: { id: 'r', text: 'Eine steile Gerade bis zum Bruch, ohne zu fließen' },
  wrong: [
    { id: 'f1', text: 'Steil, dann Fließen, Verfestigung und eine Einschnürung', misconception: 'wk-mis-zv-kl-keramik-verformt', why: why('Fließen, Verfestigung und Einschnürung sind bleibende Verformung. So sieht die Kurve eines Metalls aus. Wie verhält sich ein Werkstoff, den man spröde nennt?', 'Das ist die Kurve eines Metalls.') },
    { id: 'f2', text: 'Eine flache Gerade, die bei kleiner Spannung früh bricht', misconception: 'wk-mis-zv-kl-sproede-weich', why: why('Spröde heißt nur: kein Fließen vor dem Bruch. Wie steil die Gerade ist, sagt der E-Modul. Denke daran, wie wenig sich ein Keramikteil unter Last elastisch verformt.', 'Spröde heißt nicht flach.') },
    { id: 'f3', text: 'Flach und niedrig, aber bis zum Bruch sehr weit nach rechts', misconception: 'wk-mis-zv-kl-keramik-verformt', why: why('Eine Kurve, die sehr weit nach rechts reicht, gehört zu einem Werkstoff mit sehr großer Bruchdehnung, etwa einem Thermoplast. Keramik verformt sich vor dem Bruch nicht bleibend.', 'So sieht ein Thermoplast aus.') },
    { id: 'f4', text: 'Steil bis zum Maximum, danach langsam fallend bis zum Bruch', misconception: 'wk-mis-zv-kl-keramik-verformt', why: why('Eine Kurve, die nach dem Maximum fällt, zeigt eine Einschnürung, also bleibende Verformung kurz vor dem Bruch. Die gibt es bei einem spröden Werkstoff nicht.', 'Fallen heißt Einschnüren.') },
  ],
  hint: 'Keramik ist sehr steif und spröde. Was heißt das für den Anfang der Kurve und für das, was vor dem Bruch passiert?',
  explanation: {
    detailed: 'Keramik hat den größten E-Modul: Ihre Gerade steigt am steilsten. Sie ist spröde: Bis zum Bruch bleibt die Kurve eine Gerade, ohne Fließen und ohne Einschnürung. Metall fließt, verfestigt sich und schnürt ein; ein Thermoplast beginnt flach und dehnt sich sehr weit.',
    short: 'Steile Gerade bis zum Bruch.',
  },
  cards: KLASSEN_KARTE,
  ref: KAPITEL,
  resultFigure: KLASSEN_BILD,
})

const E_ORDNEN = order({
  id: 'wk-zv-kl-e-ordnen',
  no: 134,
  level: 1,
  fact: 'zv-kl-e-ordnen',
  part: 'vergleich',
  title: 'Nach dem E-Modul ordnen',
  prompt: 'Ordne die Werkstoffe nach ihrem E-Modul, den größten zuerst.',
  items: [
    { id: 'keramik', text: 'Technische Keramik' },
    { id: 'stahl', text: 'Stahl' },
    { id: 'aluminium', text: 'Aluminiumlegierung' },
    { id: 'thermoplast', text: 'Thermoplast' },
  ],
  first: 'größter E-Modul',
  last: 'kleinster E-Modul',
  traps: [
    { kind: 'reversed', misconception: 'wk-mis-zv-kl-dehnung-steif', why: why('Du hast nach der Dehnbarkeit geordnet. Der E-Modul ist die Steigung der Geraden am Anfang: Wer wenig Spannung für viel Dehnung braucht, hat einen kleinen E-Modul.', 'Ordne nach der Steigung, nicht nach der Dehnbarkeit.') },
    { kind: 'swap', before: 'stahl', after: 'keramik', misconception: 'wk-mis-zv-kl-sproede-weich', why: why('Spröde heißt nicht weich: Ob ein Werkstoff vor dem Bruch fließt, sagt nichts über die Steigung seiner Geraden.', 'Spröde heißt nicht wenig steif.') },
  ],
  hint: 'Der E-Modul ist die Steigung der Hookeschen Geraden. Welche Werkstoffklasse hat die steilste Kurve, welche die flachste?',
  explanation: {
    detailed: T`Keramik ist am steifsten, Kunststoff am wenigsten: Keramik > Metall > Kunststoff. Unter den Metallen hat Stahl mit $${E_MODULI.stahl}\,\mathrm{GPa}$ den größeren E-Modul, eine Aluminiumlegierung etwa $${E_MODULI.aluminium}\,\mathrm{GPa}$. Ein Thermoplast liegt noch weit darunter.`,
    short: 'Keramik, Stahl, Aluminium, Thermoplast.',
  },
  cards: KLASSEN_KARTE,
  ref: KAPITEL,
  resultFigure: KLASSEN_BILD,
})

const SPROEDBRUCH = single({
  id: 'wk-zv-br-sproede',
  no: 135,
  level: 1,
  fact: 'zv-br-sproede',
  part: 'vergleich',
  title: 'Sprödbruch erkennen',
  prompt: 'Woran erkennst du an einer gebrochenen Zugprobe einen Sprödbruch?',
  correct: { id: 'r', text: 'Glatte Bruchfläche quer zur Zugrichtung, kaum Einschnürung' },
  wrong: [
    { id: 'f1', text: 'Starke Einschnürung: An der Bruchstelle ist die Probe viel dünner', misconception: 'wk-mis-zv-br-sproede-einschnuerung', why: why('Eine Einschnürung ist bleibende Verformung kurz vor dem Bruch. Prüfe, ob ein spröder Werkstoff sich vorher so verformt.', 'Ist Einschnürung bleibende Verformung?') },
    { id: 'f2', text: 'Zerklüftete Bruchfläche an der Spitze einer deutlichen Einschnürung', misconception: 'wk-mis-zv-br-sproede-einschnuerung', why: why('Eine deutliche Einschnürung zeigt viel bleibende Verformung vor dem Bruch. Passt das zu einem Werkstoff, den man spröde nennt?', 'Passt viel Verformung zu spröde?') },
    { id: 'f3', text: 'Die Probe hat sich vor dem Bruch stark und gut sichtbar gelängt', misconception: 'wk-mis-zv-br-warnung', why: why('Starkes Längen vor dem Bruch ist bleibende Verformung. Spröde heißt: Der Werkstoff bricht, ohne sich vorher so zu verformen.', 'Spröde: kaum Verformung vor dem Bruch.') },
    { id: 'f4', text: 'Über die ganze Probe verteilt viele Einschnürungen nebeneinander', misconception: 'wk-mis-zv-br-sproede-einschnuerung', why: why('Jede Einschnürung wäre bleibende Verformung. Spröde heißt aber gerade, dass sich der Werkstoff vor dem Bruch nicht bleibend verformt.', 'Spröde: keine bleibende Verformung vor dem Bruch.') },
  ],
  hint: 'Spröde heißt: Der Werkstoff bricht, ohne sich vorher bleibend zu verformen. Was sieht man dann an der Bruchstelle nicht?',
  explanation: {
    detailed: 'Beim Sprödbruch verformt sich die Probe vorher kaum bleibend: Die Bruchfläche ist glatt und steht quer zur Zugrichtung, der Querschnitt dort ist so groß wie vorher. Beim Verformungsbruch ist die Probe zur Bruchstelle hin deutlich eingeschnürt.',
    short: 'Glatt, kaum Einschnürung.',
  },
  cards: BRUCH_KARTE,
  ref: KAPITEL,
  resultFigure: BRUCH_BILD,
})

const WAHRE_WAS = single({
  id: 'wk-zv-ws-was',
  no: 136,
  level: 1,
  fact: 'zv-ws-was',
  part: 'vergleich',
  title: 'Wahre Spannung',
  prompt: 'Was ist die wahre Spannung im Zugversuch?',
  correct: { id: 'r', text: 'Die Kraft geteilt durch den Querschnitt, den die Probe gerade hat' },
  wrong: [
    { id: 'f1', text: 'Die Kraft geteilt durch den Querschnitt der Probe vor dem Versuch', misconception: 'wk-mis-zv-ws-s0', why: why(T`Kraft durch $S_0$ ist die Nennspannung, auf der die übliche σ-ε-Kurve beruht. Die wahre Spannung soll angeben, wie stark der Werkstoff gerade wirklich belastet ist.`, T`Kraft durch $S_0$ ist die Nennspannung.`) },
    { id: 'f2', text: T`Die Spannung, bei der die Probe wirklich bricht, also $R_m$`, misconception: 'wk-mis-zv-rm-bruch', why: why(T`$R_m$ ist eine Nennspannung am Maximum der Kurve, nicht die Spannung beim Bruch. Die wahre Spannung gibt es an jeder Stelle des Versuchs.`, T`$R_m$ ist eine Nennspannung.`) },
    { id: 'f3', text: 'Dasselbe wie die Nennspannung, nur in einer anderen Einheit', misconception: 'wk-mis-zv-ws-gleich', why: why('Beide haben dieselbe Einheit. Sie unterscheiden sich darin, auf welchen Querschnitt man die Kraft bezieht.', 'Der Unterschied liegt im Querschnitt.') },
    { id: 'f4', text: 'Die Kraft geteilt durch den Querschnitt nach dem Bruch, auch vorher', misconception: 'wk-mis-zv-querschnitt-bruch', why: why('Der Querschnitt nach dem Bruch steht erst ganz am Ende fest. Vorher hat die Probe einen anderen, größeren Querschnitt.', 'Vor dem Bruch ist die Probe dicker.') },
  ],
  hint: 'Die Nennspannung bezieht die Kraft immer auf den Querschnitt vor dem Versuch. Was ändert sich am Querschnitt, während die Probe gedehnt wird?',
  explanation: {
    detailed: T`Die wahre Spannung ist $\sigma_w = \frac{F}{S}$ mit dem Querschnitt $S$, den die Probe in diesem Augenblick hat. Die Nennspannung $\sigma = \frac{F}{S_0}$ bezieht dieselbe Kraft auf den Querschnitt vor dem Versuch.`,
    short: T`$\sigma_w = \frac{F}{S}$ mit dem Querschnitt jetzt.`,
  },
  cards: WAHRE_KARTE,
  ref: KAPITEL,
  resultFigure: WAHRE_BILD,
})

const MERKMALE = match({
  id: 'wk-zv-vg-merkmale',
  no: 137,
  level: 1,
  fact: 'zv-vg-merkmale',
  part: 'vergleich',
  title: 'Wo es in der Kurve steht',
  prompt: 'Zwei σ-ε-Kurven werden verglichen. Ordne jeder Eigenschaft das Merkmal der Kurve zu, an dem man sie erkennt.',
  pairs: [
    { id: 'fest', left: 'fester', right: 'Das Maximum liegt höher' },
    { id: 'steif', left: 'steifer', right: 'Die Gerade am Anfang ist steiler' },
    { id: 'umform', left: 'besser umformbar', right: 'Größere Bruchdehnung, Streckgrenze weiter unter dem Maximum' },
    { id: 'zaeh', left: 'zäher', right: 'Mehr Fläche unter der Kurve bis zum Bruch' },
  ],
  traps: [
    { pair: 'steif', right: 'Das Maximum liegt höher', misconception: 'wk-mis-zv-steif-fest' },
    { pair: 'fest', right: 'Die Gerade am Anfang ist steiler', misconception: 'wk-mis-zv-e-festigkeit', why: why('Die Steigung der Geraden ist der E-Modul. Er sagt, wie steif ein Werkstoff ist, nicht wie viel Spannung er aushält.', 'Steigung heißt steif, nicht fest.') },
    { pair: 'zaeh', right: 'Die Gerade am Anfang ist steiler', misconception: 'wk-mis-zv-vg-steif-zaeh' },
  ],
  hint: 'Festigkeit ist eine Spannung, Steifigkeit der E-Modul, Umformbarkeit bleibende Dehnung, Zähigkeit Arbeit bis zum Bruch.',
  explanation: {
    detailed: 'Fester: höheres Maximum. Steifer: steilere Hookesche Gerade (größerer E-Modul). Besser umformbar: mehr Bruchdehnung und ein kleineres Streckgrenzenverhältnis. Zäher: mehr Fläche unter der Kurve, also mehr Arbeit bis zum Bruch.',
    short: 'Höhe, Steigung, Bruchdehnung, Fläche.',
  },
  cards: VERGLEICH_KARTE,
  ref: KAPITEL,
  resultFigure: ZWEI_STAEHLE,
})

// ================================================================ Vertiefung

const STEIF_NICHT_ZAEH = single({
  id: 'wk-zv-vg-steif-nicht-zaeh',
  no: 232,
  level: 2,
  fact: 'zv-vg-steif-nicht-zaeh',
  part: 'vergleich',
  title: 'Steif, aber zäh?',
  prompt: 'Technische Keramik hat einen größeren E-Modul als Stahl. Ist sie deshalb auch zäher?',
  correct: { id: 'r', text: 'Nein: Sie bricht ohne bleibende Dehnung und nimmt bis dahin wenig Arbeit auf' },
  wrong: [
    { id: 'f1', text: 'Ja: Wer steifer ist, nimmt bis zum Bruch auch mehr Arbeit auf als der weichere', misconception: 'wk-mis-zv-vg-steif-zaeh', why: why('Steif heißt: steile Gerade. Die Arbeit bis zum Bruch ist die Fläche unter der ganzen Kurve. Überlege, wie lang die Kurve eines spröden Werkstoffs ist.', 'Wie lang ist die Kurve eines spröden Werkstoffs?') },
    { id: 'f2', text: 'Ja: Steifigkeit und Zähigkeit sind nur zwei Namen für dieselbe Eigenschaft', misconception: 'wk-mis-zv-vg-steif-zaeh', why: why('Steifigkeit steht in der Steigung am Anfang der Kurve, Zähigkeit in der Fläche unter ihr. Das sind zwei verschiedene Merkmale.', 'Steigung und Fläche sind verschieden.') },
    { id: 'f3', text: 'Ja: Zäh heißt hart, und eine Keramik ist härter als die meisten Stähle', misconception: 'wk-mis-zv-vg-zaeh-hart', why: why('Hart heißt: widersteht dem Eindringen eines Körpers. Zäh ist eine andere Eigenschaft; ein sehr harter Werkstoff kann trotzdem leicht zerbrechen.', 'Hart und zäh sind verschieden.') },
    { id: 'f4', text: 'Nein: Sie ist zwar zäher als Stahl, aber dafür weniger hart und schnell verschlissen', misconception: 'wk-mis-zv-vg-zaeh-hart', why: why('Zäh heißt: viel bleibende Verformung und Arbeit vor dem Bruch. Prüfe, ob ein spröder Werkstoff das kann.', 'Kann ein spröder Werkstoff zäh sein?') },
  ],
  hint: 'Steifigkeit steht in der Steigung der Geraden, Zähigkeit in der Fläche unter der ganzen Kurve. Wie lang ist die Kurve einer Keramik?',
  explanation: {
    detailed: 'Der größere E-Modul macht die Keramik steifer: Ihre Gerade ist steiler. Zäh ist sie trotzdem nicht: Sie bricht spröde, ohne bleibende Dehnung, und hat darum nur wenig Fläche unter ihrer kurzen Kurve. Steif heißt nicht zäh.',
    short: 'Nein: steif, aber spröde.',
  },
  cards: [...VERGLEICH_KARTE, ...KLASSEN_KARTE],
  ref: KAPITEL,
  resultFigure: KLASSEN_BILD,
})

const FLAECHE = single({
  id: 'wk-zv-vg-flaeche',
  no: 233,
  level: 2,
  fact: 'zv-vg-flaeche',
  part: 'vergleich',
  title: 'Fläche unter der Kurve',
  prompt: 'Warum zeigt die Fläche unter der σ-ε-Kurve, wie zäh ein Werkstoff ist?',
  correct: { id: 'r', text: 'Sie ist die Arbeit je Volumen, die er bis zum Bruch aufnimmt' },
  wrong: [
    { id: 'f1', text: 'Sie ist die höchste Spannung, die der Werkstoff erträgt', misconception: 'wk-mis-zv-vg-zaeh-fest', why: why('Die höchste Spannung ist ein Punkt der Kurve, das Maximum. Eine Fläche entsteht erst aus Spannung und Dehnung zusammen.', 'Die höchste Spannung ist ein Punkt, keine Fläche.') },
    { id: 'f2', text: 'Sie zeigt, wie weit sich der Werkstoff bis zum Bruch dehnen lässt', misconception: 'wk-mis-zv-vg-zaeh-dehnung', why: why('Wie weit er sich dehnen lässt, liest man an einem Punkt ab: am Ende der Kurve auf der ε-Achse. Eine Fläche entsteht erst aus Dehnung und Spannung zusammen.', 'Die Bruchdehnung ist ein Punkt, keine Fläche.') },
    { id: 'f3', text: 'Sie zeigt den E-Modul, also wie steif der Werkstoff ist', misconception: 'wk-mis-zv-vg-steif-zaeh', why: why('Der E-Modul ist die Steigung der Geraden am Anfang, keine Fläche. Unter der ganzen Kurve steckt viel mehr als dieser kleine elastische Teil.', 'Der E-Modul ist eine Steigung, keine Fläche.') },
    { id: 'f4', text: 'Sie ist die Energie, die beim Entlasten ganz zurückkommt', misconception: 'wk-mis-zv-elastisch-bleibt', why: why('Beim Entlasten kommt nur der kleine elastische Anteil zurück. Der weitaus größte Teil der Fläche ist bleibende Verformung.', 'Zurück kommt nur der elastische Anteil.') },
  ],
  hint: T`Arbeit ist Kraft mal Weg. Was wird daraus, wenn man die Kraft auf den Querschnitt und den Weg auf die Länge bezieht?`,
  explanation: {
    detailed: T`Kraft mal Weg ist Arbeit. Bezogen auf Querschnitt und Länge wird daraus Spannung mal Dehnung, also eine Fläche im σ-ε-Diagramm: die Arbeit je Volumen bis zum Bruch. Darum zählen Höhe und Länge der Kurve zusammen.`,
    short: 'Arbeit je Volumen bis zum Bruch.',
  },
  cards: VERGLEICH_KARTE,
  ref: KAPITEL,
  resultFigure: ZWEI_STAEHLE,
})

const UMFORMBAR = multiAt(2)({
  id: 'wk-zv-vg-umformbar',
  no: 234,
  fact: 'zv-vg-umformbar',
  part: 'vergleich',
  title: 'Gut umformbar',
  prompt: 'Welche Aussagen über einen gut umformbaren Werkstoff stimmen? Wähle alle richtigen Aussagen.',
  correct: ['Er hat eine große Bruchdehnung.', 'Seine Streckgrenze liegt weit unter der Zugfestigkeit.', 'Sein Streckgrenzenverhältnis ist klein.'],
  wrong: [
    { id: 'f1', text: 'Er hat eine besonders hohe Zugfestigkeit.', misconception: 'wk-mis-zv-vg-umform-fest', why: why('Eine hohe Zugfestigkeit heißt nur, dass man zum Umformen mehr Kraft braucht. Ob das Teil dabei reißt, sagt sie nicht.', 'Festigkeit sagt nichts darüber, ob es reißt.') },
    { id: 'f2', text: 'Sein Streckgrenzenverhältnis liegt nahe bei 1.', misconception: 'wk-mis-zv-verhaeltnis-gross', why: why(T`Nahe bei 1 heißt: Die Streckgrenze liegt dicht unter $R_m$. Überlege, wie viel Spielraum dann zwischen Fließbeginn und Einschnürung bleibt.`, 'Wie viel Spielraum bleibt dann?') },
    { id: 'f3', text: 'Er hat einen besonders großen E-Modul.', misconception: 'wk-mis-zv-e-zaeh', why: why('Der E-Modul gehört zum elastischen Anfang der Kurve. Umformen ist bleibende Verformung; sie beginnt erst danach.', 'Umformen ist bleibend, der E-Modul elastisch.') },
  ],
  hint: 'Umformen heißt: bleibend verformen, ohne dass es reißt. Wie viel Spielraum braucht man dafür zwischen Fließbeginn und Einschnürung?',
  explanation: {
    detailed: 'Gut umformbar ist ein Werkstoff, der sich bis zum Bruch weit bleibend dehnen lässt und dessen Streckgrenze weit unter der Zugfestigkeit liegt (kleines Streckgrenzenverhältnis). Festigkeit und E-Modul entscheiden darüber nicht.',
    short: 'Große Bruchdehnung, kleines Streckgrenzenverhältnis.',
  },
  cards: VERGLEICH_KARTE,
  ref: KAPITEL,
  resultFigure: ZWEI_STAEHLE,
})

const WAHRE_UEBER = single({
  id: 'wk-zv-ws-ueber',
  no: 235,
  level: 2,
  fact: 'zv-ws-ueber',
  part: 'vergleich',
  title: 'Über der Nennspannung',
  prompt: 'Wie liegt die wahre Spannung im Zugversuch zur Nennspannung, und warum?',
  correct: { id: 'r', text: 'Darüber: Die Probe wird dünner, und die wahre Spannung teilt durch diesen kleineren Querschnitt' },
  wrong: [
    { id: 'f1', text: 'Darunter: Die Probe wird dünner, darum verteilt sich die Kraft auf weniger Werkstoff', misconception: 'wk-mis-zv-ws-kleiner', why: why('Dieselbe Kraft auf weniger Fläche: Rechne nach, ob die Spannung dadurch kleiner oder größer wird.', 'Gleiche Kraft, weniger Fläche: mehr oder weniger Spannung?') },
    { id: 'f2', text: 'Gleich: Beide teilen dieselbe Kraft durch denselben Querschnitt vor dem Versuch', misconception: 'wk-mis-zv-ws-gleich', why: why(T`Durch $S_0$ teilt nur die Nennspannung. Die wahre Spannung nimmt einen anderen Querschnitt.`, T`Nur die Nennspannung teilt durch $S_0$.`) },
    { id: 'f3', text: 'Darüber: Die wahre Spannung teilt die Kraft durch den Querschnitt vor dem Versuch', misconception: 'wk-mis-zv-ws-s0', why: why(T`Kraft durch $S_0$ ist die Nennspannung selbst; damit läge die wahre Spannung nicht darüber.`, T`Kraft durch $S_0$ ist die Nennspannung.`) },
    { id: 'f4', text: 'Darüber: Nach dem Maximum steigt die Kraft weiter, nur die Nennspannung zeigt es nicht', misconception: 'wk-mis-zv-rm-bruch', why: why('Die Nennspannung ist die Kraft geteilt durch einen festen Querschnitt; sie fällt genau dann, wenn die Kraft fällt. Prüfe, was die Kraftmesszelle nach dem Maximum zeigt.', 'Die Nennspannung folgt der Kraft.') },
  ],
  hint: 'Was geschieht mit dem Querschnitt einer Probe, die in die Länge gezogen wird?',
  explanation: {
    detailed: T`Beim Dehnen wird die Probe dünner, in der Einschnürung sogar sehr schnell. Die wahre Spannung $\frac{F}{S}$ teilt durch diesen kleineren Querschnitt und liegt deshalb über der Nennspannung $\frac{F}{S_0}$. Nach $R_m$ fällt die Nennspannung, die wahre Spannung steigt bis zum Bruch weiter.`,
    short: 'Darüber, weil der Querschnitt kleiner wird.',
  },
  cards: WAHRE_KARTE,
  ref: KAPITEL,
  resultFigure: WAHRE_BILD,
})

const THERMOPLAST_STAHL = single({
  id: 'wk-zv-kl-thermoplast-stahl',
  no: 236,
  level: 2,
  fact: 'zv-kl-thermoplast-stahl',
  part: 'vergleich',
  title: 'Thermoplast und Stahl',
  prompt: 'Ein Thermoplast und ein Stahl werden im Zugversuch geprüft. Welche Aussage stimmt?',
  correct: { id: 'r', text: 'Der Thermoplast dehnt sich viel weiter, erträgt aber nur etwa ein Zehntel der Spannung' },
  wrong: [
    { id: 'f1', text: 'Der Thermoplast erreicht etwa dieselbe Zugfestigkeit und dehnt sich dabei viel weiter', misconception: 'wk-mis-zv-kl-kunststoff-fest', why: why('Vergleiche die Höhe der beiden Kurven: Liegt die eines Thermoplasts wirklich so hoch wie die eines Stahls?', 'Vergleiche die Höhe der Kurven.') },
    { id: 'f2', text: 'Der Thermoplast ist steifer als der Stahl, weil er sich bis zum Bruch weiter dehnen lässt', misconception: 'wk-mis-zv-kl-dehnung-steif' },
    { id: 'f3', text: 'Der Stahl dehnt sich bis zum Bruch weiter, weil er die höhere Spannung erträgt', misconception: 'wk-mis-zv-vg-fest-dehnung' },
    { id: 'f4', text: 'Der Thermoplast bricht spröde, weil er nur eine so kleine Spannung erträgt', misconception: 'wk-mis-zv-kl-sproede-weich' },
  ],
  hint: 'Vergleiche drei Dinge: Steigung am Anfang, Höhe der Kurve und wie weit sie reicht.',
  explanation: {
    detailed: 'Ein Thermoplast beginnt flach (kleiner E-Modul), bleibt niedrig (Zugfestigkeit etwa eine Zehnerpotenz unter der eines Metalls) und dehnt sich bis zum Bruch sehr weit. Der Stahl ist steifer und fester, lässt sich aber weniger weit dehnen.',
    short: 'Viel dehnbarer, aber etwa zehnmal weniger fest.',
  },
  cards: KLASSEN_KARTE,
  ref: KAPITEL,
  resultFigure: KLASSEN_BILD,
})

const BRUCH_Z = match({
  id: 'wk-zv-br-zuordnen',
  no: 237,
  level: 2,
  fact: 'zv-br-zuordnen',
  part: 'vergleich',
  title: 'Bruchbild und Kennwert',
  prompt: 'Ordne jedem Begriff zu, was dazu passt.',
  pairs: [
    { id: 'sproede', left: 'Sprödbruch', right: 'Glatte Bruchfläche, kaum eingeschnürt' },
    { id: 'verformt', left: 'Verformungsbruch', right: 'Deutlich eingeschnürt, zerklüftete Bruchfläche' },
    { id: 'z-klein', left: T`Brucheinschnürung $Z \approx 0\,\%$`, right: 'Spröder Werkstoff' },
    { id: 'z-gross', left: T`Große Brucheinschnürung $Z$`, right: 'Zäher Werkstoff' },
  ],
  traps: [
    { pair: 'z-gross', right: 'Spröder Werkstoff', misconception: 'wk-mis-zv-z-sproede', why: why(T`Eine große Brucheinschnürung $Z$ heißt: Der Querschnitt hat vor dem Bruch stark abgenommen. Ist das viel oder wenig bleibende Verformung?`, 'Viel oder wenig Verformung?') },
    { pair: 'sproede', right: 'Deutlich eingeschnürt, zerklüftete Bruchfläche', misconception: 'wk-mis-zv-br-sproede-einschnuerung', why: why('Einschnürung ist bleibende Verformung vor dem Bruch. Prüfe, ob ein spröder Werkstoff sich so verformt.', 'Verformt sich ein spröder Werkstoff vorher?') },
    { pair: 'verformt', right: 'Glatte Bruchfläche, kaum eingeschnürt', misconception: 'wk-mis-zv-br-verformt-glatt', why: why('Der Name sagt es schon: Beim Verformungsbruch hat sich der Werkstoff vor dem Bruch stark verformt. Wo sieht man das an der Probe?', 'Wo sieht man die Verformung?') },
  ],
  hint: T`$Z$ misst, wie stark der Querschnitt bis zum Bruch abnimmt, also wie sehr sich die Probe vorher verformt hat.`,
  explanation: {
    detailed: T`Ein Sprödbruch ist glatt und kaum eingeschnürt, $Z \approx 0\,\%$: Der Werkstoff ist spröde. Ein Verformungsbruch ist deutlich eingeschnürt und zerklüftet, $Z$ ist groß: Der Werkstoff ist zäh.`,
    short: T`Spröde: glatt, $Z$ klein. Zäh: eingeschnürt, $Z$ groß.`,
  },
  cards: BRUCH_KARTE,
  ref: KAPITEL,
  resultFigure: BRUCH_BILD,
})

// ================================================================ Klausurniveau

const ALU_STAB = single({
  id: 'wk-zv-gl-aluminium',
  no: 332,
  level: 3,
  fact: 'zv-gl-aluminium',
  part: 'vergleich',
  title: 'Aluminium statt Stahl',
  prompt: T`Ein Zugstab aus Stahl ($E = ${E_MODULI.stahl}\,\mathrm{GPa}$) verlängert sich unter einer Last elastisch um $${de(STEEL_DL)}\,\mathrm{mm}$. Wie weit verlängert sich ein gleich großer Stab aus einer Aluminiumlegierung ($E = ${E_MODULI.aluminium}\,\mathrm{GPa}$) unter derselben Last? Beide Stäbe bleiben elastisch.`,
  correct: { id: 'r', text: T`Um etwa $${de(ALU_DL)}\,\mathrm{mm}$, weil sein E-Modul nur ein Drittel beträgt` },
  wrong: [
    { id: 'f1', text: T`Um etwa $${de(STEEL_DL / ALU_FACTOR)}\,\mathrm{mm}$, weil sein E-Modul nur ein Drittel beträgt`, misconception: 'wk-mis-zv-e-dehnung', why: why(T`Nach $\varepsilon = \frac{\sigma}{E}$ steht $E$ im Nenner. Prüfe, was ein kleinerer Nenner mit der Dehnung macht.`, T`$E$ steht im Nenner.`) },
    { id: 'f2', text: T`Um genau $${de(STEEL_DL)}\,\mathrm{mm}$, weil Last und Maße bei beiden gleich sind`, misconception: 'wk-mis-zv-gl-gleich', why: why('Gleiche Last und gleiche Maße geben gleiche Spannung. Prüfe, ob gleiche Spannung bei jedem Werkstoff dieselbe Dehnung ergibt.', 'Gibt gleiche Spannung gleiche Dehnung?') },
    { id: 'f3', text: T`Um etwa $${de(ALU_DL)}\,\mathrm{mm}$, weil Aluminium weniger fest ist als Stahl`, misconception: 'wk-mis-zv-e-festigkeit', why: why(T`Im elastischen Bereich gilt $\sigma = E \cdot \varepsilon$; prüfe, ob darin eine Festigkeit vorkommt.`, T`Kommt in $\sigma = E \cdot \varepsilon$ eine Festigkeit vor?`) },
    { id: 'f4', text: T`Um genau $${de(STEEL_DL)}\,\mathrm{mm}$, weil die Spannung in beiden Stäben dieselbe ist`, misconception: 'wk-mis-zv-gl-gleich', why: why(T`Die Spannung ist tatsächlich dieselbe. Die Dehnung ist aber $\varepsilon = \frac{\sigma}{E}$; prüfe, ob $E$ bei beiden gleich ist.`, T`$\varepsilon = \frac{\sigma}{E}$: Ist $E$ gleich?`) },
  ],
  hint: T`Gleiche Last und gleiche Maße heißen gleiche Spannung. Stelle $\sigma = E \cdot \varepsilon$ nach $\varepsilon$ um.`,
  explanation: {
    detailed: T`Gleiche Last auf gleichen Querschnitt: gleiche Spannung. Nach $\varepsilon = \frac{\sigma}{E}$ dehnt sich die Aluminiumlegierung mit einem Drittel des E-Moduls dreimal so weit: $${de(STEEL_DL)}\,\mathrm{mm} \cdot \frac{${E_MODULI.stahl}}{${E_MODULI.aluminium}} = ${de(ALU_DL)}\,\mathrm{mm}$. Auf die Festigkeit kommt es im elastischen Bereich nicht an.`,
    short: T`Dreimal so weit: $${de(ALU_DL)}\,\mathrm{mm}$.`,
  },
  cards: LAST_KARTE,
  ref: KAPITEL,
  resultFigure: STAHL_ALU,
})

const KRANHAKEN = single({
  id: 'wk-zv-kl-kranhaken',
  no: 333,
  level: 3,
  fact: 'zv-kl-kranhaken',
  part: 'vergleich',
  title: 'Werkstoff für einen Kranhaken',
  prompt: 'Ein Kranhaken soll bei Überlast erst sichtbar aufbiegen, bevor er bricht. Welche Werkstoffklasse passt dazu, und warum?',
  correct: { id: 'r', text: 'Ein Metall: Es fließt vor dem Bruch und kündigt ihn so an' },
  wrong: [
    { id: 'f1', text: 'Eine Keramik: Sie ist am steifsten und biegt sich darum gar nicht erst auf', misconception: 'wk-mis-zv-vg-steif-zaeh', why: why('Steifigkeit verhindert nur die elastische Verformung. Gefragt ist ein Werkstoff, der sich vor dem Bruch sichtbar bleibend verformt; prüfe, ob eine Keramik das tut.', 'Verformt sich eine Keramik vor dem Bruch bleibend?') },
    { id: 'f2', text: 'Ein Thermoplast: Er ist so fest wie Stahl und dehnt sich vorher viel weiter', misconception: 'wk-mis-zv-kl-kunststoff-fest' },
    { id: 'f3', text: 'Eine Keramik: Ihr Bruch kündigt sich durch eine deutliche Verformung an', misconception: 'wk-mis-zv-br-warnung', why: why('Prüfe, ob eine Keramik vor dem Bruch fließt. Nur bleibende Verformung kann einen Bruch ankündigen.', 'Fließt eine Keramik vor dem Bruch?') },
    { id: 'f4', text: 'Ein Thermoplast: Wer sich am weitesten dehnt, ist auch am festesten', misconception: 'wk-mis-zv-vg-fest-dehnung' },
  ],
  hint: 'Zwei Dinge braucht der Haken: Er muss große Lasten tragen, und er muss sich vor dem Bruch bleibend verformen.',
  explanation: {
    detailed: 'Ein Metall trägt hohe Spannungen und verformt sich nach der Streckgrenze bleibend: Der Haken biegt sichtbar auf, bevor er bricht. Keramik bricht spröde, ohne Vorwarnung; ein Thermoplast dehnt sich zwar weit, erträgt aber nur etwa ein Zehntel der Spannung.',
    short: 'Metall: fest und verformt sich vor dem Bruch.',
  },
  cards: [...KLASSEN_KARTE, ...BRUCH_KARTE],
  ref: KAPITEL,
  resultFigure: KLASSEN_BILD,
})

const FEST_ODER_ZAEH = single({
  id: 'wk-zv-vg-fest-oder-zaeh',
  no: 334,
  level: 3,
  fact: 'zv-vg-fest-oder-zaeh',
  part: 'vergleich',
  title: 'Fester oder zäher?',
  prompt: 'Werkstoff A hat die höhere Zugfestigkeit, Werkstoff B die viel größere Bruchdehnung. Welcher ist zäher?',
  correct: { id: 'r', text: 'Das entscheidet erst die Fläche unter den Kurven, nicht ein Kennwert allein' },
  wrong: [
    { id: 'f1', text: 'A, denn der festere Werkstoff ist auch immer der zähere', misconception: 'wk-mis-zv-vg-zaeh-fest', why: why('Zäh heißt: viel Arbeit bis zum Bruch. Ein Werkstoff, der zwar viel Spannung erträgt, aber früh bricht, nimmt nicht unbedingt viel Arbeit auf.', 'Fest heißt nicht zäh.') },
    { id: 'f2', text: 'Immer B, denn zäh heißt, sich bis zum Bruch weit dehnen zu lassen', misconception: 'wk-mis-zv-vg-zaeh-dehnung', why: why('Zäh heißt: viel Arbeit bis zum Bruch. Ein Werkstoff, der sich weit dehnt, aber nur wenig Spannung erträgt, nimmt nicht unbedingt viel Arbeit auf.', 'Weit dehnbar heißt nicht zäh.') },
    { id: 'f3', text: 'A, denn zäh und hart bedeuten dasselbe, und A ist der härtere', misconception: 'wk-mis-zv-vg-zaeh-hart', why: why('Hart heißt: widersteht dem Eindringen eines Körpers. Zäh ist eine andere Eigenschaft; prüfe, was sie im Zugversuch bedeutet.', 'Hart und zäh sind verschieden.') },
    { id: 'f4', text: 'Der Werkstoff, dessen Gerade am Anfang steiler ansteigt', misconception: 'wk-mis-zv-vg-steif-zaeh', why: why('Die Steigung am Anfang ist der E-Modul, also die Steifigkeit. Sie gehört nur zum kleinen elastischen Teil der Kurve.', 'Steigung ist Steifigkeit.') },
  ],
  hint: 'Zäh heißt: viel Arbeit bis zum Bruch. Wie hängen Höhe und Länge einer Kurve mit ihrer Fläche zusammen?',
  explanation: {
    detailed: 'Zähigkeit ist die Arbeit bis zum Bruch, die Fläche unter der σ-ε-Kurve. Sie hängt von der Höhe und der Länge der Kurve ab. Ein festerer, aber kurz dehnbarer Werkstoff kann weniger oder mehr Fläche haben als ein weicherer, weit dehnbarer: Man muss die Flächen vergleichen.',
    short: 'Die Fläche entscheidet.',
  },
  cards: VERGLEICH_KARTE,
  ref: KAPITEL,
  resultFigure: ZWEI_STAEHLE,
})

const BRUCH_FAKTOR = single({
  id: 'wk-zv-ws-bruch-faktor',
  no: 335,
  level: 3,
  fact: 'zv-ws-bruch-faktor',
  part: 'vergleich',
  title: 'Wahre Spannung beim Bruch',
  prompt: T`Eine Probe bricht mit einer Brucheinschnürung von $Z = 50\,\%$. Wie verhält sich die wahre Spannung beim Bruch zur Nennspannung beim Bruch?`,
  correct: { id: 'r', text: 'Sie ist doppelt so groß' },
  wrong: [
    { id: 'f1', text: T`Sie ist um $50\,\%$ größer, so viel wie $Z$`, misconception: 'wk-mis-zv-ws-z-prozent', why: why(T`$Z$ bezieht die Abnahme auf $S_0$. Rechne das Verhältnis der Querschnitte aus: Wie viel von $S_0$ ist übrig, und wie oft passt der Rest in $S_0$?`, T`Wie oft passt der Restquerschnitt in $S_0$?`) },
    { id: 'f2', text: 'Sie ist halb so groß, weil der Querschnitt halbiert ist', misconception: 'wk-mis-zv-ws-kleiner', why: why('Dieselbe Kraft auf weniger Fläche: Prüfe, ob die Spannung dadurch kleiner oder größer wird.', 'Weniger Fläche: mehr oder weniger Spannung?') },
    { id: 'f3', text: 'Beide sind gleich groß, weil dieselbe Kraft wirkt', misconception: 'wk-mis-zv-ws-gleich', why: why('Die Kraft ist dieselbe, die Querschnitte nicht: Die Nennspannung teilt durch den Querschnitt vorher, die wahre durch den an der Bruchstelle.', 'Gleiche Kraft, verschiedene Querschnitte.') },
    { id: 'f4', text: 'Sie ist viermal so groß, weil die Fläche quadratisch eingeht', misconception: 'wk-mis-zv-querschnitt-linear', why: why(T`$Z$ ist schon die Abnahme der Fläche, nicht des Durchmessers. Es gibt nichts mehr zu quadrieren.`, T`$Z$ ist schon eine Flächenangabe.`) },
  ],
  hint: T`Die Kraft ist für beide Spannungen dieselbe. Wie viel von $S_0$ ist an der Bruchstelle noch übrig?`,
  explanation: {
    detailed: T`Bei $Z = 50\,\%$ ist an der Bruchstelle noch die Hälfte von $S_0$ übrig. Dieselbe Kraft auf den halben Querschnitt gibt die doppelte Spannung: $\frac{\sigma_w}{\sigma} = \frac{S_0}{S_u} = \frac{1}{1 - Z} = 2$.`,
    short: T`$\frac{1}{1 - Z} = 2$: doppelt so groß.`,
  },
  cards: WAHRE_KARTE,
  ref: KAPITEL,
  resultFigure: WAHRE_BILD,
})

const SPROEDE_GEFAHR = single({
  id: 'wk-zv-br-gefahr',
  no: 336,
  level: 3,
  fact: 'zv-br-gefahr',
  part: 'vergleich',
  title: 'Gefährlicher Sprödbruch',
  prompt: 'Warum ist ein Sprödbruch bei einem Bauteil besonders gefährlich?',
  correct: { id: 'r', text: 'Weil er ohne Vorwarnung kommt: Das Bauteil verformt sich vorher kaum' },
  wrong: [
    { id: 'f1', text: 'Weil das Bauteil vorher stark einschnürt und dann plötzlich nachgibt', misconception: 'wk-mis-zv-br-sproede-einschnuerung', why: why('Eine starke Einschnürung wäre eine sichtbare Warnung. Prüfe, ob ein spröder Werkstoff vorher einschnürt.', 'Schnürt ein spröder Werkstoff ein?') },
    { id: 'f2', text: 'Weil spröde Werkstoffe immer weich sind und nur wenig Spannung ertragen', misconception: 'wk-mis-zv-kl-sproede-weich', why: why('Spröde Werkstoffe wie Keramik sind sehr hart, und ihre Festigkeit liegt in derselben Größenordnung wie die von Metallen. Die Gefahr muss also woanders liegen.', 'Spröde heißt nicht weich.') },
    { id: 'f3', text: 'Weil er sich lange vorher durch Verformung ankündigt, die man leicht übersieht', misconception: 'wk-mis-zv-br-warnung', why: why('Prüfe, ob ein spröder Werkstoff sich überhaupt bleibend verformt, bevor er bricht.', 'Verformt er sich vorher?') },
    { id: 'f4', text: 'Weil die Bruchfläche zerklüftet ist und die Teile nicht mehr zusammenpassen', misconception: 'wk-mis-zv-br-verformt-glatt', why: why('Zerklüftet und eingeschnürt ist der Verformungsbruch. Die Gefahr liegt ohnehin nicht im Aussehen der Bruchfläche, sondern darin, wie der Bruch kommt.', 'Es geht darum, wie der Bruch kommt.') },
  ],
  hint: 'Was sieht man an einem Bauteil aus einem zähen Werkstoff, bevor es bricht, und was fehlt beim Sprödbruch?',
  explanation: {
    detailed: 'Ein Bauteil aus einem zähen Werkstoff verformt sich vor dem Bruch sichtbar bleibend: Es biegt sich, längt sich, schnürt ein. Beim Sprödbruch fehlt diese Warnung: Das Bauteil bricht plötzlich, ohne dass man vorher etwas sieht.',
    short: 'Er kommt ohne Vorwarnung.',
  },
  cards: BRUCH_KARTE,
  ref: KAPITEL,
  resultFigure: BRUCH_BILD,
})

const AUSSAGEN = multiAt(3)({
  id: 'wk-zv-vg-aussagen',
  no: 337,
  fact: 'zv-vg-aussagen',
  part: 'vergleich',
  title: 'Zwei Werkstoffe vergleichen',
  prompt: 'Zwei Werkstoffe werden mit ihren σ-ε-Kurven verglichen. Welche Aussagen stimmen? Wähle alle richtigen Aussagen.',
  correct: ['Zwei Stähle verschiedener Festigkeit sind fast gleich steif.', 'Mehr Fläche unter der Kurve heißt mehr Arbeit bis zum Bruch.', 'Der festere Werkstoff kann der weniger zähe sein.'],
  wrong: [
    { id: 'f1', text: 'Der festere Werkstoff ist immer auch der steifere.', misconception: 'wk-mis-zv-steif-fest' },
    { id: 'f2', text: 'Je näher die Streckgrenze an der Zugfestigkeit liegt, desto leichter lässt er sich umformen.', misconception: 'wk-mis-zv-verhaeltnis-gross' },
    { id: 'f3', text: 'Der Werkstoff, dessen Kurve weiter nach rechts reicht, ist der festere.', misconception: 'wk-mis-zv-vg-fest-dehnung' },
  ],
  hint: 'Prüfe jede Aussage an ihrer Stelle der Kurve: Steigung, Höhe, Bruchdehnung, Fläche.',
  explanation: {
    detailed: T`Alle Stähle haben etwa denselben E-Modul (um $${E_MODULI.stahl}\,\mathrm{GPa}$), ihre Geraden liegen fast aufeinander, auch wenn einer viel fester ist. Die Fläche unter der Kurve ist die Arbeit bis zum Bruch; ein fester, aber früh brechender Werkstoff kann weniger davon haben. Gut umformbar ist ein Werkstoff mit kleinem Streckgrenzenverhältnis.`,
    short: 'Gleich steif trotz anderer Festigkeit; Fläche ist Arbeit; fester heißt nicht zäher.',
  },
  cards: VERGLEICH_KARTE,
  ref: KAPITEL,
  resultFigure: ZWEI_STAEHLE,
})

export const ZUG_QUESTIONS_4B2: readonly Question[] = [
  FESTER_WORAN,
  KERAMIK_KURVE,
  E_ORDNEN,
  SPROEDBRUCH,
  WAHRE_WAS,
  MERKMALE,
  STEIF_NICHT_ZAEH,
  FLAECHE,
  UMFORMBAR,
  WAHRE_UEBER,
  THERMOPLAST_STAHL,
  BRUCH_Z,
  ALU_STAB,
  KRANHAKEN,
  FEST_ODER_ZAEH,
  BRUCH_FAKTOR,
  SPROEDE_GEFAHR,
  AUSSAGEN,
]
