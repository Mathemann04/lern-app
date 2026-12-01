import type { Explanation, MatchQuestion, MultiChoice, OrderQuestion, Question, QuestionLevel, SingleChoice } from '../../quiz/types.ts'
import { forceFigureId, specimenFigureId } from '../figures.ts'
import { boltByName, boltRe, boltRm } from '../specimen.ts'

// Wissensfragen im Unterthema „Proben und Schraubenklassen“ des Zugversuchs, Schritt 4b-1 (M5): je Stufe sechs neue (Proben und
// Messlänge, Festigkeitsklassen von Schrauben, Kraft und Verlängerung verschiedener Proben). Nummern 126–131, 226–231, 326–331
// (Stufe · 100 + n, nie neu vergeben). In eigenen Worten nach docs/WERKSTOFFKUNDE.md, Kapitel 2 Teil 1; Regeln in
// docs/REGELN-WERKSTOFFKUNDE.md. Was die Vorlesung nur nahelegt (A₁₀ < A₅, wozu Proportionalstäbe), steht ab Vertiefung als
// Ergänzung. Kennwerte der Klassen aus specimen.ts (R_m = 100 · x, R_e = 10 · x · y).

const T = String.raw
const KAPITEL = 'Skript Kapitel 2'
const ERGAENZUNG = 'Ergänzung'
const PROBEN_KARTE = ['wk-zv-proben']
const SCHRAUBEN_KARTE = ['wk-zv-schrauben']
const UMRECHNEN_KARTE = ['wk-zv-umrechnen']

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })
const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })
const match = (q: Omit<MatchQuestion, 'kind'>): MatchQuestion => ({ ...q, kind: 'match' })
const order = (q: Omit<OrderQuestion, 'kind'>): OrderQuestion => ({ ...q, kind: 'order' })
const why = (detailed: string, short: string): Explanation => ({ detailed, short })

// Bilder im Ergebnis: beide Proben mit Namen; Kraft-Verlängerungs-Kurven eines erfundenen Baustahls (wie die Karten)
const PROBEN_BILD = specimenFigureId('beide', {}, true)
const STEEL = 'b_210_355_330_2_510_18_28_420'
const DOPPELT_QUER_BILD = forceFigureId(STEEL, [{ s0: 50, l0: 50 }, { s0: 100, l0: 50 }], 'max')
const DOPPELT_LANG_BILD = forceFigureId(STEEL, [{ s0: 50, l0: 50 }, { s0: 50, l0: 100 }], 'max')
const DICK_DUENN_BILD = forceFigureId(STEEL, [{ s0: 28.3, l0: 30, d0: 6 }, { s0: 113.1, l0: 30, d0: 12 }])

// Kennwerte der Klassen in den Fragen aus specimen.ts
const bolt = (name: string) => boltByName(name)!
const B88 = bolt('8.8')
const B109 = bolt('10.9')
const LOAD = 700
if (!(boltRe(B88) < LOAD && LOAD < boltRm(B88))) throw new Error('Frage 326: Spannung muss zwischen R_e und R_m von 8.8 liegen')

// Frage 331 aus wenigen Angaben gerechnet: kurzer Proportionalstab A, langer B gleicher Dicke. Bis zur Höchstkraft wächst die
// Verlängerung mit L₀, die Einschnürung (Verlängerung danach) hängt an der Dicke und ist für beide gleich (Test in zugProben.test.ts).
export const NECK = (() => {
  const d0 = 10
  const [lA, lB] = [5 * d0, 10 * d0]
  const uniformA = 9
  const neck = 4
  const breakA = uniformA + neck
  const uniformB = (uniformA * lB) / lA
  const breakB = uniformB + neck
  return {
    d0,
    lA,
    lB,
    uniformA,
    neck,
    breakA,
    uniformB,
    breakB,
    a5: (100 * breakA) / lA,
    a10: (100 * breakB) / lB,
    // falsche Antworten: bis zum Bruch doppelt so weit; nur die Einschnürung verdoppelt
    wrongDouble: (breakA * lB) / lA,
    wrongNeckOnly: uniformA + 2 * neck,
  }
})()

// ================================================================ Grundlagen

const MESSLAENGE_WO = single({
  id: 'wk-zv-pr-messlaenge-wo',
  no: 126,
  level: 1,
  fact: 'zv-pr-messlaenge',
  part: 'proben',
  title: 'Wo die Messlänge liegt',
  prompt: T`Wo auf einer Zugprobe liegt die Messlänge $L_0$?`,
  correct: { id: 'r', text: 'Zwischen zwei Marken im dünneren Prüfbereich der Probe' },
  wrong: [
    { id: 'f1', text: 'Von einem Ende der Probe bis zum anderen, mit beiden Köpfen', misconception: 'wk-mis-zv-pr-ganze-probe', why: why('Die Köpfe sind dicker und stecken im Spannzeug; dort dehnt sich die Probe kaum. Eine Dehnung, die man über die ganze Probe misst, mischt also dicke und dünne Teile.', 'Dicke und dünne Teile dehnen sich verschieden.') },
    { id: 'f2', text: 'In einem der beiden dicken Köpfe, die im Spannzeug stecken', misconception: 'wk-mis-zv-pr-ganze-probe', why: why('Die Köpfe stecken im Spannzeug und sind dicker als der Rest; dort dehnt sich die Probe kaum. Gemessen wird da, wo sie sich gleichmäßig dehnt.', 'In den Köpfen dehnt sich die Probe kaum.') },
    { id: 'f3', text: 'Zwischen den beiden Spannzeugen, so weit wie die Traversen auseinander sind', misconception: 'wk-mis-zv-ma-traversenweg' },
    { id: 'f4', text: 'Genau an der Stelle, an der die Probe später einschnürt und bricht', misconception: 'wk-mis-zv-pr-ganze-probe', why: why('Wo die Probe einschnürt, weiß man vorher nicht. Die Messlänge wird vor dem Versuch mit zwei Marken festgelegt, und zwar im Teil mit gleichem Querschnitt.', 'Die Marken setzt man vor dem Versuch.') },
  ],
  hint: 'Gemessen wird dort, wo der Querschnitt überall gleich ist und sich die Probe gleichmäßig dehnt.',
  explanation: {
    detailed: T`Die Messlänge $L_0$ liegt zwischen zwei Marken im dünneren Prüfbereich. Dort ist der Querschnitt überall gleich, und dort dehnt sich die Probe gleichmäßig. Die dicken Köpfe stecken im Spannzeug und gehören nicht zur Messlänge.`,
    short: 'Zwischen zwei Marken im Prüfbereich.',
  },
  cards: PROBEN_KARTE,
  ref: KAPITEL,
  resultFigure: PROBEN_BILD,
})

const KOEPFE = single({
  id: 'wk-zv-pr-koepfe',
  no: 127,
  level: 1,
  fact: 'zv-pr-koepfe',
  part: 'proben',
  title: 'Dicke Köpfe',
  prompt: 'Warum sind die Köpfe einer Zugprobe dicker als ihr Prüfbereich?',
  correct: { id: 'r', text: 'Damit die Probe im dünnen Prüfbereich bricht und nicht im Spannzeug' },
  wrong: [
    { id: 'f1', text: 'Damit die ganze Probe mehr Kraft aushält und später bricht', misconception: 'wk-mis-zv-pr-kopf-fest', why: why('Wie viel Kraft eine Probe trägt, entscheidet ihr dünnster Querschnitt, nicht ihre dicksten Teile.', 'Der dünnste Querschnitt entscheidet.') },
    { id: 'f2', text: 'Damit sich die ganze Probe weniger dehnt und dadurch steifer wird', misconception: 'wk-mis-zv-pr-kopf-fest', why: why('Wie stark sich die Probe dehnt, misst man nur im Prüfbereich; die dicken Köpfe gehören nicht zur Messlänge und ändern daran nichts.', 'Gemessen wird nur im Prüfbereich.') },
    { id: 'f3', text: 'Damit man das Extensometer an den dicken Köpfen festklemmen kann', misconception: 'wk-mis-zv-pr-ganze-probe', why: why('Das Extensometer gehört an die Messlänge im Prüfbereich, nicht an die Köpfe.', 'Das Extensometer sitzt im Prüfbereich.') },
    { id: 'f4', text: 'Damit die Kraftmesszelle dort die Kraft genauer erfassen kann', misconception: 'wk-mis-zv-ma-spannzeug-misst' },
  ],
  hint: 'Wo ist die Spannung bei derselben Kraft am größten, und wo soll die Probe auf keinen Fall brechen?',
  explanation: {
    detailed: 'Im Spannzeug wird die Probe gequetscht und gekerbt; bräche sie dort, wäre der Versuch wertlos. Die Köpfe sind deshalb dicker: Bei derselben Kraft ist die Spannung im dünnen Prüfbereich am größten, und nur dort fließt, schnürt und bricht die Probe.',
    short: 'Die Probe soll im Prüfbereich brechen, nicht im Spannzeug.',
  },
  cards: PROBEN_KARTE,
  ref: KAPITEL,
  resultFigure: PROBEN_BILD,
})

const ZEICHEN = match({
  id: 'wk-zv-pr-zeichen',
  no: 128,
  level: 1,
  fact: 'zv-pr-zeichen',
  part: 'proben',
  title: 'Maße der Probe',
  prompt: 'Ordne jedem Zeichen das Maß der Probe zu, für das es steht.',
  pairs: [
    { id: 'd0', left: T`$d_0$`, right: 'Durchmesser der Rundprobe vor dem Versuch' },
    { id: 'a0', left: T`$a_0$`, right: 'Dicke der Flachprobe' },
    { id: 'b0', left: T`$b_0$`, right: 'Breite der Flachprobe' },
    { id: 'l0', left: T`$L_0$`, right: 'Abstand der Marken vor dem Versuch' },
    { id: 'lu', left: T`$L_u$`, right: 'Abstand der Marken nach dem Bruch' },
    { id: 's0', left: T`$S_0$`, right: 'Querschnitt des Prüfbereichs vor dem Versuch' },
    { id: 'su', left: T`$S_u$`, right: 'Kleinster Querschnitt nach dem Bruch' },
  ],
  traps: [
    {
      pair: 's0',
      right: 'Kleinster Querschnitt nach dem Bruch',
      misconception: 'wk-mis-zv-querschnitt-bruch',
      why: why('Achte auf den Index: Er sagt, ob ein Maß vor dem Versuch oder nach dem Bruch gemessen wird.', 'Auf den Index achten.'),
    },
    {
      pair: 'l0',
      right: 'Abstand der Marken nach dem Bruch',
      misconception: 'wk-mis-zv-neue-laenge',
      why: why(T`Die Null im Index heißt „vorher“, das u „nach dem Bruch“. Die Dehnung bezieht die Verlängerung immer auf die Länge vor dem Versuch.`, T`Index 0: vor dem Versuch.`),
    },
  ],
  hint: 'Die Null im Index heißt „vor dem Versuch“, das u „nach dem Bruch“.',
  explanation: {
    detailed: T`$d_0$ ist der Durchmesser der Rundprobe, $a_0$ und $b_0$ sind Dicke und Breite der Flachprobe, alle vor dem Versuch. $L_0$ ist der Abstand der Marken vorher, $L_u$ nachher; $S_0$ ist der Querschnitt vorher, $S_u$ der kleinste nach dem Bruch.`,
    short: T`Index 0 vorher, Index u nach dem Bruch.`,
  },
  cards: PROBEN_KARTE,
  ref: KAPITEL,
  resultFigure: PROBEN_BILD,
})

const ERSTE_ZAHL = single({
  id: 'wk-zv-sk-erste-zahl',
  no: 129,
  level: 1,
  fact: 'zv-sk-erste-zahl',
  part: 'proben',
  title: 'Die erste Zahl der Klasse',
  prompt: 'Was gibt die erste Zahl der Festigkeitsklasse 8.8 einer Schraube an?',
  correct: { id: 'r', text: T`Die Zugfestigkeit: $R_m = 8 \cdot 100\,\mathrm{N/mm^2}$` },
  wrong: [
    { id: 'f1', text: T`Die Streckgrenze der Schraube: $R_e = 8 \cdot 100\,\mathrm{N/mm^2}$`, misconception: 'wk-mis-zv-sk-erste-streck', why: why(T`Die Streckgrenze hängt an beiden Zahlen der Klasse: $R_e = 10 \cdot x \cdot y$.`, T`$R_e = 10 \cdot x \cdot y$`) },
    { id: 'f2', text: 'Den Durchmesser ihres Gewindes, gemessen in Millimetern', misconception: 'wk-mis-zv-sk-groesse', why: why('Die Größe einer Schraube steht im Kurzzeichen ihres Gewindes, nicht in der Festigkeitsklasse.', 'Die Größe steht im Gewinde-Kurzzeichen.') },
    { id: 'f3', text: T`Die Bruchdehnung der Schraube, nämlich $A = 8\,\%$`, misconception: 'wk-mis-zv-sk-zweite-dehnung', why: why('Die Festigkeitsklasse nennt keine Dehnung; wie weit sich eine Schraube bis zum Bruch dehnt, steht nicht auf ihrem Kopf.', 'Die Klasse nennt keine Dehnung.') },
    { id: 'f4', text: T`Zusammen mit der zweiten Zahl die Streckgrenze $880\,\mathrm{N/mm^2}$`, misconception: 'wk-mis-zv-sk-880', why: why('Die Klasse x.y ist keine Kommazahl, die man mit 100 malnimmt. Gefragt ist außerdem nur nach der ersten Zahl.', 'x.y ist keine Kommazahl.') },
  ],
  hint: 'Die Klasse x.y ist keine Kommazahl. Die erste Zahl allein nennt einen Kennwert in Hundertern.',
  explanation: {
    detailed: T`Die erste Zahl gibt die Zugfestigkeit in Hundertern an: $R_m = 100 \cdot x = 800\,\mathrm{N/mm^2}$. Die zweite Zahl nennt das Verhältnis $\frac{R_e}{R_m}$ in Zehnteln; zusammen ergibt sich $R_e = 10 \cdot x \cdot y = ${boltRe(B88)}\,\mathrm{N/mm^2}$.`,
    short: T`Erste Zahl: $R_m$ in Hundertern.`,
  },
  cards: SCHRAUBEN_KARTE,
  ref: KAPITEL,
})

const KLASSE_109 = multiAt(1)({
  id: 'wk-zv-sk-klasse-109',
  no: 130,
  fact: 'zv-sk-klasse-109',
  part: 'proben',
  title: 'Klasse 10.9',
  prompt: 'Welche Aussagen über eine Schraube der Festigkeitsklasse 10.9 stimmen? Wähle alle richtigen Aussagen.',
  correct: [T`Ihre Zugfestigkeit ist $R_m = ${boltRm(B109)}\,\mathrm{N/mm^2}$.`, T`Ihre Streckgrenze ist $R_e = ${boltRe(B109)}\,\mathrm{N/mm^2}$.`, T`Ihr Streckgrenzenverhältnis $\frac{R_e}{R_m}$ ist $0{,}9$.`],
  wrong: [
    { id: 'f1', text: T`Ihre Streckgrenze ist $R_e = 1090\,\mathrm{N/mm^2}$.`, misconception: 'wk-mis-zv-sk-880', why: why('Die Klasse x.y ist keine Kommazahl, die man mit 100 malnimmt. Die zweite Zahl ist ein Verhältnis in Zehnteln.', 'x.y ist keine Kommazahl.') },
    { id: 'f2', text: 'Ihr Gewinde ist 10 mm dick, ihr Schaft 9 mm.', misconception: 'wk-mis-zv-sk-groesse' },
    { id: 'f3', text: T`Sie dehnt sich bis zum Bruch um $9\,\%$.`, misconception: 'wk-mis-zv-sk-zweite-dehnung', why: why('Die Festigkeitsklasse nennt nur Festigkeitswerte, keine Dehnung. Wie weit sich eine Schraube bis zum Bruch dehnt, steht nicht auf ihrem Kopf.', 'Die Klasse nennt keine Dehnung.') },
    { id: 'f4', text: T`Bis $${boltRm(B109)}\,\mathrm{N/mm^2}$ verformt sie sich nicht bleibend.`, misconception: 'wk-mis-zv-sk-bis-rm' },
  ],
  hint: T`Erste Zahl: $R_m$ in Hundertern; zweite Zahl: $\frac{R_e}{R_m}$ in Zehnteln.`,
  explanation: {
    detailed: T`$R_m = 100 \cdot 10 = ${boltRm(B109)}\,\mathrm{N/mm^2}$, $\frac{R_e}{R_m} = \frac{9}{10} = 0{,}9$ und damit $R_e = 10 \cdot 10 \cdot 9 = ${boltRe(B109)}\,\mathrm{N/mm^2}$. Über Größe und Dehnung der Schraube sagt die Klasse nichts, und bleibend verformt sie sich schon ab $R_e$.`,
    short: T`$R_m = ${boltRm(B109)}$, $R_e = ${boltRe(B109)}\,\mathrm{N/mm^2}$, Verhältnis $0{,}9$.`,
  },
  cards: SCHRAUBEN_KARTE,
  ref: KAPITEL,
})

const DOPPELTER_QUERSCHNITT = single({
  id: 'wk-zv-kv-doppelt-quer',
  no: 131,
  level: 1,
  fact: 'zv-kv-doppelt-quer',
  part: 'proben',
  title: 'Doppelter Querschnitt',
  prompt: 'Probe B ist aus demselben Stahl und hat dieselbe Messlänge wie Probe A, aber den doppelten Querschnitt. Was gilt bei ihrer Höchstkraft im Vergleich zu A?',
  correct: { id: 'r', text: 'Doppelte Kraft bei gleicher Verlängerung' },
  wrong: [
    { id: 'f1', text: 'Gleiche Kraft und gleiche Verlängerung, denn der Stahl ist derselbe', misconception: 'wk-mis-zv-kraftkurve', why: why('Gleicher Stahl heißt gleiche Spannung und gleiche Dehnung an derselben Stelle der Kurve. Ob daraus auch gleiche Kraft und Verlängerung folgen, hängt von den Maßen der Proben ab.', 'Gleich sind Spannung und Dehnung.') },
    { id: 'f2', text: 'Doppelte Kraft und auch die doppelte Verlängerung', misconception: 'wk-mis-zv-kv-dicker-laenger', why: why(T`Prüfe beide Größen einzeln: Welches Maß der Probe steckt in $F = \sigma \cdot S_0$, welches in $\Delta L = \varepsilon \cdot L_0$?`, 'Jede Größe einzeln prüfen.') },
    { id: 'f3', text: 'Gleiche Kraft, aber die doppelte Verlängerung', misconception: 'wk-mis-zv-kv-dicker-laenger', why: why(T`Die Verlängerung hängt an der Dehnung und an der Messlänge, $\Delta L = \varepsilon \cdot L_0$; beide sind gleich. Prüfe, welches Maß die Kraft bestimmt.`, T`$\Delta L = \varepsilon \cdot L_0$: Was ist gleich?`) },
    { id: 'f4', text: 'Halbe Kraft bei gleicher Verlängerung, weil sich die Kraft verteilt', misconception: 'wk-mis-zv-spannung-kraft', why: why(T`Auf mehr Fläche verteilt, sinkt bei gleicher Kraft die Spannung. Hier ist aber die Stelle der Kurve gleich, also die Spannung; gefragt ist, wie viel Kraft man dafür auf die doppelte Fläche bringen muss.`, 'Gleiche Spannung auf doppelter Fläche.') },
  ],
  hint: T`Gleicher Stahl heißt dieselbe σ-ε-Kurve. Mit $F = \sigma \cdot S_0$ und $\Delta L = \varepsilon \cdot L_0$: Was ändert sich?`,
  explanation: {
    detailed: T`Bei der Höchstkraft haben beide dieselbe Spannung $R_m$ und dieselbe Dehnung. Mit $F = \sigma \cdot S_0$ braucht B die doppelte Kraft; mit $\Delta L = \varepsilon \cdot L_0$ und gleicher Messlänge verlängert sie sich gleich weit.`,
    short: 'Doppelte Kraft, gleiche Verlängerung.',
  },
  cards: UMRECHNEN_KARTE,
  ref: KAPITEL,
  resultFigure: DOPPELT_QUER_BILD,
})

// ================================================================ Vertiefung

const WOZU_PROPORTIONAL = single({
  id: 'wk-zv-pr-wozu',
  no: 226,
  level: 2,
  fact: 'zv-pr-wozu',
  part: 'proben',
  title: 'Wozu Proportionalstäbe',
  prompt: T`Warum bindet man beim Proportionalstab die Messlänge an die Dicke der Probe, etwa $L_0 = 5\,d_0$?`,
  correct: { id: 'r', text: 'Damit die Bruchdehnungen dicker und dünner Proben vergleichbar werden' },
  wrong: [
    { id: 'f1', text: 'Damit die Zugfestigkeit nicht mehr von der Dicke der Probe abhängt', misconception: 'wk-mis-zv-pr-form-rm', why: why(T`Die Zugfestigkeit ist eine Spannung, $R_m = \frac{F_m}{S_0}$; sie hängt schon ohne diese Regel nicht von der Dicke ab. Überlege, welcher Kennwert von der Messlänge abhängt.`, 'Welcher Kennwert hängt von der Messlänge ab?') },
    { id: 'f2', text: T`Damit $A_5$ und $A_{10}$ eines Werkstoffs immer gleich groß herauskommen`, misconception: 'wk-mis-zv-a-laenge', why: why('Kurzer und langer Proportionalstab geben meist verschiedene Bruchdehnungen; deshalb trägt die Bruchdehnung einen Index. Überlege, was die Regel für Proben verschiedener Dicke leistet.', 'Kurz und lang geben meist Verschiedenes.') },
    { id: 'f3', text: 'Damit alle Proben dieselbe Kraft-Verlängerungs-Kurve liefern', misconception: 'wk-mis-zv-kraftkurve' },
    { id: 'f4', text: 'Damit dicke Proben nicht steifer erscheinen als dünne aus demselben Werkstoff', misconception: 'wk-mis-zv-kv-steifer', why: why('Der E-Modul gehört zum Werkstoff und hängt schon ohne diese Regel nicht von der Dicke ab. Überlege, welcher Kennwert von der Messlänge abhängt.', 'Der E-Modul hängt nicht an der Probe.') },
  ],
  hint: 'Die Einschnürung verlängert nur ein kurzes Stück um die Bruchstelle. Welcher Kennwert hängt deshalb von der Messlänge ab?',
  explanation: {
    detailed: T`Bis zur Höchstkraft dehnt sich die Probe überall gleich, danach nur noch an der Einschnürung. Dieses Stück ist umso länger, je dicker die Probe ist. Bindet man $L_0$ an die Dicke, fällt die Einschnürung bei dicken und dünnen Proben gleich ins Gewicht, und ihre Bruchdehnungen lassen sich vergleichen. Deshalb nennt der Index ($A_5$, $A_{10}$) den Stab.`,
    short: 'Damit Bruchdehnungen vergleichbar sind.',
  },
  cards: PROBEN_KARTE,
  ref: ERGAENZUNG,
})

const FLACH = single({
  id: 'wk-zv-pr-flach',
  no: 227,
  level: 2,
  fact: 'zv-pr-flach',
  part: 'proben',
  title: 'Messlänge der Flachprobe',
  prompt: 'Wie bestimmt man die Messlänge einer Flachprobe, die ein kurzer Proportionalstab sein soll?',
  correct: { id: 'r', text: T`$L_0 = 5{,}65\sqrt{S_0}$ mit $S_0 = a_0 \cdot b_0$` },
  wrong: [
    { id: 'f1', text: T`$L_0 = 5 \cdot b_0$, also fünfmal die Breite`, misconception: 'wk-mis-zv-pr-flach-5b', why: why(T`$5\,d_0$ gilt nur für Rundproben. Die Breite ersetzt den Durchmesser nicht, denn auch die Dicke bestimmt, wie viel Querschnitt die Probe hat.`, 'Die Breite ist kein Durchmesser.') },
    { id: 'f2', text: T`$L_0 = 5 \cdot a_0$, also fünfmal die Dicke`, misconception: 'wk-mis-zv-pr-flach-5b', why: why('Weder Dicke noch Breite allein ersetzt den Durchmesser: Beide zusammen bestimmen den Querschnitt. Die Messlänge der Flachprobe hängt am Querschnitt.', 'Beide Seiten zählen.') },
    { id: 'f3', text: T`$L_0 = 5{,}65 \cdot a_0 \cdot b_0$ ohne Wurzel`, misconception: 'wk-mis-zv-pr-ohne-wurzel', why: why(T`Prüfe die Einheit: $a_0 \cdot b_0$ ist eine Fläche in $\mathrm{mm^2}$, keine Länge.`, 'Eine Fläche ist keine Länge.') },
    { id: 'f4', text: T`$L_0 = 5\sqrt{S_0}$ wie der Faktor bei $d_0$`, misconception: 'wk-mis-zv-pr-faktor', why: why(T`Prüfe es an einer Rundprobe: Ergäbe $5\sqrt{S_0}$ dieselbe Messlänge wie $5\,d_0$? Rechne dazu $\sqrt{S_0}$ aus $S_0 = \frac{\pi d_0^2}{4}$.`, 'An einer Rundprobe nachprüfen.') },
  ],
  hint: T`Eine Flachprobe hat keinen Durchmesser. Welche Form der Formel kommt ohne $d_0$ aus?`,
  explanation: {
    detailed: T`Für Flachproben gilt nur die Form mit dem Querschnitt: $S_0 = a_0 \cdot b_0$ und kurz $L_0 = 5{,}65\sqrt{S_0}$ (lang $11{,}3\sqrt{S_0}$). Für Rundproben ergibt dieselbe Form fast genau $5\,d_0$.`,
    short: T`$L_0 = 5{,}65\sqrt{a_0 b_0}$`,
  },
  cards: PROBEN_KARTE,
  ref: KAPITEL,
  resultFigure: PROBEN_BILD,
})

const RUND_GLEICH = single({
  id: 'wk-zv-pr-rund-gleich',
  no: 228,
  level: 2,
  fact: 'zv-pr-rund-gleich',
  part: 'proben',
  title: 'Zwei Formeln, eine Länge',
  prompt: T`Für eine Rundprobe liefern $5\,d_0$ und $5{,}65\sqrt{S_0}$ fast dieselbe Messlänge. Warum?`,
  correct: { id: 'r', text: T`Weil $\sqrt{S_0} = d_0\sqrt{\pi/4} \approx 0{,}886\,d_0$ und $5{,}65 \cdot 0{,}886 \approx 5$ ist` },
  wrong: [
    { id: 'f1', text: T`Weil $\sqrt{S_0}$ bei einer Rundprobe genau gleich ihrem Durchmesser $d_0$ ist`, misconception: 'wk-mis-zv-pr-faktor', why: why(T`Dann gäben $5\,d_0$ und $5{,}65\,d_0$ verschiedene Längen. Rechne nach: $S_0 = \frac{\pi d_0^2}{4}$, also ist $\sqrt{S_0}$ kleiner als $d_0$.`, T`$\sqrt{S_0}$ ist kleiner als $d_0$.`) },
    { id: 'f2', text: T`Weil der Querschnitt genau so schnell wächst wie der Durchmesser $d_0$`, misconception: 'wk-mis-zv-querschnitt-linear' },
    { id: 'f3', text: 'Weil sich die beiden Formeln nur in der Einheit unterscheiden, mm und mm²', misconception: 'wk-mis-zv-pr-faktor', why: why(T`Beide Formeln geben eine Länge in mm: $\sqrt{\mathrm{mm^2}}$ ist mm. Der Unterschied steckt im Faktor; rechne $\sqrt{S_0}$ für einen Kreis aus.`, 'Beide geben mm.') },
    { id: 'f4', text: T`Weil die Formel mit $\sqrt{S_0}$ nur für ganz dünne Rundproben gedacht ist`, misconception: 'wk-mis-zv-pr-faktor', why: why(T`Beide Formeln gelten für Rundproben jeder Dicke. Rechne $5\,d_0$ und $5{,}65\sqrt{S_0}$ für eine dünne und eine dicke Probe aus und vergleiche.`, 'Für eine dünne und eine dicke Probe nachrechnen.') },
  ],
  hint: T`Setze $S_0 = \frac{\pi d_0^2}{4}$ in $\sqrt{S_0}$ ein.`,
  explanation: {
    detailed: T`Aus $S_0 = \frac{\pi d_0^2}{4}$ folgt $\sqrt{S_0} = d_0\sqrt{\pi/4} \approx 0{,}886\,d_0$. Damit ist $5{,}65\sqrt{S_0} \approx 5{,}65 \cdot 0{,}886\,d_0 \approx 5{,}01\,d_0$. Der Faktor 5,65 ist so gewählt, dass die Form mit dem Querschnitt bei Rundproben wieder $5\,d_0$ ergibt.`,
    short: T`$5{,}65\sqrt{S_0} \approx 5{,}01\,d_0$`,
  },
  cards: PROBEN_KARTE,
  ref: KAPITEL,
})

const ZWEITE_ZAHL = single({
  id: 'wk-zv-sk-zweite-zahl',
  no: 229,
  level: 2,
  fact: 'zv-sk-zweite-zahl',
  part: 'proben',
  title: 'Die zweite Zahl der Klasse',
  prompt: 'Was bedeutet die zweite Zahl einer Festigkeitsklasse, etwa die 9 in 10.9?',
  correct: { id: 'r', text: T`Die Streckgrenze beträgt $\frac{9}{10}$ der Zugfestigkeit` },
  wrong: [
    { id: 'f1', text: 'Die Schraube dehnt sich bis zum Bruch um neun Prozent', misconception: 'wk-mis-zv-sk-zweite-dehnung', why: why('Die Festigkeitsklasse nennt nur Festigkeitswerte, keine Dehnung. Überlege, welche beiden Kennwerte die zwei Zahlen zusammen beschreiben.', 'Die Klasse nennt keine Dehnung.') },
    { id: 'f2', text: 'Der Schaft der Schraube ist neun Millimeter dick', misconception: 'wk-mis-zv-sk-groesse' },
    { id: 'f3', text: T`Zusammen mit der 10 die Streckgrenze $1090\,\mathrm{N/mm^2}$`, misconception: 'wk-mis-zv-sk-880', why: why('Die Klasse ist keine Kommazahl, die man mit 100 malnimmt; ihre beiden Zahlen sind getrennte Angaben.', 'x.y ist keine Kommazahl.') },
    { id: 'f4', text: T`Ab $\frac{9}{10}$ der Zugfestigkeit reißt die Schraube`, misconception: 'wk-mis-zv-sk-re-reisst', why: why('Reißen kann eine Schraube erst, wenn die Spannung ihre Zugfestigkeit erreicht, nicht bei einem Bruchteil davon.', 'Bruch erst bei der Zugfestigkeit.') },
  ],
  hint: T`Die erste Zahl nennt $R_m$ in Hundertern. Was bleibt für die zweite?`,
  explanation: {
    detailed: T`Die zweite Zahl ist das Streckgrenzenverhältnis in Zehnteln: $\frac{R_e}{R_m} = \frac{9}{10} = 0{,}9$. Mit $R_m = ${boltRm(B109)}\,\mathrm{N/mm^2}$ ist $R_e = ${boltRe(B109)}\,\mathrm{N/mm^2}$, also $R_e = 10 \cdot x \cdot y$.`,
    short: T`$\frac{R_e}{R_m} = \frac{y}{10}$`,
  },
  cards: SCHRAUBEN_KARTE,
  ref: KAPITEL,
})

const DOPPELT_LANG_HOECHSTKRAFT = multiAt(2)({
  id: 'wk-zv-kv-doppelt-lang',
  no: 230,
  fact: 'zv-kv-doppelt-lang',
  part: 'proben',
  title: 'Doppelte Messlänge',
  prompt: 'Probe B ist aus demselben Werkstoff wie Probe A und genauso dick, ihre Messlänge ist aber doppelt so lang. Welche Aussagen stimmen? Wähle alle richtigen Aussagen.',
  correct: ['Bis zur Höchstkraft verlängert sich B um doppelt so viel wie A.', 'Ihre Höchstkraft erreichen beide bei derselben Kraft.', 'Bis zur Höchstkraft liegen beide als σ-ε-Kurve genau aufeinander.'],
  wrong: [
    { id: 'f1', text: 'Auch nach der Höchstkraft verlängert sich B bis zum Bruch genau doppelt so weit.', misconception: 'wk-mis-zv-kv-bis-bruch', why: why('Prüfe, ob sich nach der Höchstkraft noch die ganze Messlänge dehnt oder nur ein Teil von ihr.', 'Dehnt sich danach noch die ganze Messlänge?') },
    { id: 'f2', text: 'Für dieselbe Dehnung braucht B die doppelte Kraft.', misconception: 'wk-mis-zv-doppelte-laenge', why: why(T`Die Kraft hängt an der Spannung und am Querschnitt, $F = \sigma \cdot S_0$. Prüfe, ob die Länge darin vorkommt.`, T`Kommt $L_0$ in $F = \sigma \cdot S_0$ vor?`) },
    { id: 'f3', text: 'B hat den kleineren E-Modul, weil ihre Kraft-Verlängerungs-Kurve flacher ansteigt.', misconception: 'wk-mis-zv-kv-steifer', why: why('Der E-Modul ist ein Kennwert des Werkstoffs, und beide Proben sind aus demselben Werkstoff. Wie steil eine Kraft-Verlängerungs-Kurve ist, hängt auch von den Maßen der Probe ab.', 'Der E-Modul gehört zum Werkstoff.') },
  ],
  hint: T`$F = \sigma \cdot S_0$ und $\Delta L = \varepsilon \cdot L_0$. Und was geschieht nach der Höchstkraft nur an einer Stelle?`,
  explanation: {
    detailed: T`Gleicher Werkstoff und gleicher Querschnitt: Bis zur Höchstkraft hat B an jeder Stelle der Kurve dieselbe Spannung und Kraft wie A, aber wegen $\Delta L = \varepsilon \cdot L_0$ die doppelte Verlängerung; als σ-ε-Kurve decken sich beide. Danach schnürt die Probe nur an einer Stelle ein; dieses Stück ist bei beiden gleich lang, deshalb verlängert sich B bis zum Bruch weniger als doppelt so weit ($A_{10} < A_5$).`,
    short: 'Bis zur Höchstkraft: gleiche Kraft, doppelte Verlängerung.',
  },
  cards: UMRECHNEN_KARTE,
  ref: ERGAENZUNG,
  resultFigure: DOPPELT_LANG_BILD,
})

const DICK_STEILER = single({
  id: 'wk-zv-kv-steiler',
  no: 231,
  level: 2,
  fact: 'zv-kv-steiler',
  part: 'proben',
  title: 'Steilere Kurve',
  prompt: 'Im Kraft-Verlängerungs-Diagramm steigt die Kurve einer dicken Probe steiler an als die einer dünnen aus demselben Stahl. Was folgt daraus?',
  correct: { id: 'r', text: 'Nichts über den Stahl: Als σ-ε-Kurve haben beide dieselbe Steigung E' },
  wrong: [
    { id: 'f1', text: 'Der Stahl der dicken Probe hat den größeren E-Modul', misconception: 'wk-mis-zv-kv-steifer', why: why('Beide Proben sind aus demselben Stahl, und der E-Modul ist ein Kennwert des Werkstoffs. Überlege, welches Maß der Probe die Kraft-Verlängerungs-Kurve steiler macht.', 'Der E-Modul gehört zum Werkstoff.') },
    { id: 'f2', text: 'Der Stahl der dicken Probe hat auch die höhere Zugfestigkeit', misconception: 'wk-mis-zv-kraftkurve', why: why(T`Die dicke Probe trägt mehr Kraft, weil sie mehr Querschnitt hat. Die Zugfestigkeit ist aber eine Spannung, $\frac{F_m}{S_0}$, und hängt nicht von der Dicke ab.`, 'Mehr Kraft, nicht mehr Spannung.') },
    { id: 'f3', text: 'Die dicke Probe beginnt bei derselben Kraft früher zu fließen', misconception: 'wk-mis-zv-spannung-mal' },
    { id: 'f4', text: 'Die dünne Probe ist zäher, weil ihre Kurve flacher ansteigt', misconception: 'wk-mis-zv-e-zaeh', why: why('Wie steil die Kurve am Anfang steigt, sagt nichts darüber, wie weit sich der Werkstoff bis zum Bruch verformt. Und hier ist es ohnehin derselbe Stahl.', 'Steigung und Zähigkeit sind verschiedene Dinge.') },
  ],
  hint: T`Rechne die Kurve um: $\sigma = \frac{F}{S_0}$, $\varepsilon = \frac{\Delta L}{L_0}$. Was bleibt vom Unterschied übrig?`,
  explanation: {
    detailed: T`Die dicke Probe braucht für dieselbe Dehnung mehr Kraft, darum steigt ihre Kraft-Verlängerungs-Kurve steiler. Teilt man durch $S_0$ und $L_0$, liegen beide auf derselben σ-ε-Kurve mit derselben Steigung $E$: Der E-Modul ist ein Kennwert des Werkstoffs, nicht der Probe.`,
    short: 'Steiler wegen mehr Querschnitt; E ist gleich.',
  },
  cards: UMRECHNEN_KARTE,
  ref: KAPITEL,
  resultFigure: DICK_DUENN_BILD,
})

// ================================================================ Klausurniveau

const UEBER_RE = single({
  id: 'wk-zv-sk-ueber-re',
  no: 326,
  level: 3,
  fact: 'zv-sk-ueber-re',
  part: 'proben',
  title: 'Spannung über der Streckgrenze',
  prompt: T`Im Schaft einer Schraube der Klasse 8.8 herrschen $${LOAD}\,\mathrm{N/mm^2}$. Was geschieht?`,
  correct: { id: 'r', text: T`Sie verformt sich bleibend, denn $${LOAD} > R_e = ${boltRe(B88)}\,\mathrm{N/mm^2}$; reißen wird sie noch nicht` },
  wrong: [
    { id: 'f1', text: T`Nichts Bleibendes, denn $${LOAD} < R_m = ${boltRm(B88)}\,\mathrm{N/mm^2}$; erst dort beginnt sie zu fließen`, misconception: 'wk-mis-zv-sk-bis-rm', why: why(T`Bei $R_m$ erreicht die Schraube ihre Höchstkraft. Überlege, an welchem Kennwert das Fließen und damit die bleibende Verformung beginnt.`, 'Wo beginnt das Fließen?') },
    { id: 'f2', text: T`Nichts Bleibendes, denn ihre Streckgrenze liegt bei $880\,\mathrm{N/mm^2}$`, misconception: 'wk-mis-zv-sk-880' },
    { id: 'f3', text: T`Sie reißt sofort, denn die Spannung liegt über ihrer Streckgrenze`, misconception: 'wk-mis-zv-sk-re-reisst', why: why('An der Streckgrenze beginnt etwas anderes als der Bruch. Vergleiche die Spannung auch mit dem zweiten Kennwert der Klasse.', 'Auch mit dem zweiten Kennwert vergleichen.') },
    { id: 'f4', text: T`Nichts Bleibendes, denn die erste Zahl 8 erlaubt $800\,\mathrm{N/mm^2}$ ohne Fließen`, misconception: 'wk-mis-zv-sk-erste-streck' },
  ],
  hint: T`Rechne $R_e$ und $R_m$ der Klasse aus und ordne die Spannung dazwischen ein.`,
  explanation: {
    detailed: T`Klasse 8.8: $R_m = ${boltRm(B88)}\,\mathrm{N/mm^2}$, $R_e = 10 \cdot 8 \cdot 8 = ${boltRe(B88)}\,\mathrm{N/mm^2}$. $${LOAD}\,\mathrm{N/mm^2}$ liegt dazwischen: Die Schraube fließt und längt sich bleibend, reißt aber noch nicht. Eine solche Schraube muss man austauschen.`,
    short: T`$R_e < ${LOAD} < R_m$: bleibend verformt, nicht gerissen.`,
  },
  cards: SCHRAUBEN_KARTE,
  ref: KAPITEL,
})

const VERFORMBAR = single({
  id: 'wk-zv-sk-verformbar',
  no: 327,
  level: 3,
  fact: 'zv-sk-verformbar',
  part: 'proben',
  title: 'Fließen vor dem Bruch',
  prompt: 'Welche Schraube kann sich zwischen Fließbeginn und Bruch stärker bleibend verformen, eine der Klasse 4.6 oder eine der Klasse 10.9?',
  correct: { id: 'r', text: T`Klasse 4.6: Ihre Streckgrenze liegt bei nur $60\,\%$ der Zugfestigkeit, das lässt viel Abstand` },
  wrong: [
    { id: 'f1', text: T`Klasse 10.9: Je näher $R_e$ an $R_m$ liegt, desto mehr verformt sie sich vor dem Bruch`, misconception: 'wk-mis-zv-verhaeltnis-gross', why: why('Bleibend verformt sich eine Schraube zwischen dem Beginn des Fließens und der Höchstkraft. Überlege, was es für diesen Bereich heißt, wenn beide Kennwerte nah beieinanderliegen.', 'Was liegt zwischen Fließbeginn und Höchstkraft?') },
    { id: 'f2', text: 'Klasse 10.9: Ihre viel höhere Zugfestigkeit macht sie auch besser verformbar', misconception: 'wk-mis-zv-verhaeltnis-festigkeit', why: why('Die Zugfestigkeit sagt, wie viel Spannung die Schraube aushält, nicht wie weit sie sich dabei bleibend verformt. Vergleiche, wie weit Streckgrenze und Zugfestigkeit jeweils auseinanderliegen.', 'Festigkeit ist nicht Verformbarkeit.') },
    { id: 'f3', text: 'Beide gleich: Die Klasse sagt nur, wie viel Last eine Schraube trägt', misconception: 'wk-mis-zv-verhaeltnis-festigkeit', why: why('Die zweite Zahl der Klasse vergleicht zwei Kennwerte miteinander. Überlege, was dieser Vergleich über die bleibende Verformung vor dem Bruch aussagt.', 'Was sagt die zweite Zahl?') },
    { id: 'f4', text: T`Klasse 10.9: Ihre zweite Zahl bedeutet $9\,\%$ Bruchdehnung, mehr als die $6\,\%$ der anderen`, misconception: 'wk-mis-zv-sk-zweite-dehnung', why: why('Die zweite Zahl der Klasse ist keine Dehnung; was eine Schraube an Bruchdehnung hat, steht nicht auf ihrem Kopf.', 'Die zweite Zahl ist keine Dehnung.') },
  ],
  hint: 'Vergleiche die Streckgrenzenverhältnisse $\\frac{R_e}{R_m}$ der beiden Klassen.',
  explanation: {
    detailed: T`Klasse 4.6: $\frac{R_e}{R_m} = 0{,}6$, Klasse 10.9: $0{,}9$. Ein kleines Streckgrenzenverhältnis heißt: Zwischen dem Beginn des Fließens und der Höchstkraft liegt viel Spannung, der Werkstoff verfestigt sich stark und lässt sich gut umformen. Die 10.9 ist fester, fließt aber erst kurz vor der Höchstkraft.`,
    short: T`Kleines Verhältnis $\frac{R_e}{R_m}$: gut umformbar.`,
  },
  cards: SCHRAUBEN_KARTE,
  ref: ERGAENZUNG,
})

const ZWEI_PROPORTIONAL = multiAt(3)({
  id: 'wk-zv-kv-zwei-proportional',
  no: 328,
  fact: 'zv-kv-zwei-proportional',
  part: 'proben',
  title: 'Zwei kurze Proportionalstäbe',
  prompt: T`Probe A ($d_0 = 10\,\mathrm{mm}$, $L_0 = 50\,\mathrm{mm}$) und Probe B ($d_0 = 20\,\mathrm{mm}$, $L_0 = 100\,\mathrm{mm}$) sind aus demselben Stahl. Welche Aussagen gelten bis zur Höchstkraft? Wähle alle richtigen Aussagen.`,
  correct: ['B braucht für jede Dehnung die vierfache Kraft von A.', 'B verlängert sich an jeder Stelle der Kurve doppelt so weit wie A.', T`Beide liefern dieselbe Zugfestigkeit $R_m$.`],
  wrong: [
    { id: 'f1', text: 'B braucht die doppelte Kraft, weil ihr Durchmesser doppelt so groß ist.', misconception: 'wk-mis-zv-querschnitt-linear', why: why('Die Kraft wächst mit dem Querschnitt, nicht mit dem Durchmesser. Rechne aus, wievielmal so groß die Kreisfläche bei doppeltem Durchmesser ist.', 'Wie wächst die Kreisfläche?') },
    { id: 'f2', text: 'B verlängert sich viermal so weit, weil sie viermal so viel Querschnitt hat.', misconception: 'wk-mis-zv-kv-dicker-laenger', why: why(T`Prüfe, welches Maß in $\Delta L = \varepsilon \cdot L_0$ steckt: Der Querschnitt kommt darin nicht vor.`, T`Der Querschnitt steckt nicht in $\Delta L$.`) },
    { id: 'f3', text: T`B hat die vierfache Zugfestigkeit $R_m$, weil sie die vierfache Kraft trägt.`, misconception: 'wk-mis-zv-kraftkurve', why: why(T`Die Zugfestigkeit teilt die Höchstkraft durch den Querschnitt: Vierfache Kraft auf vierfacher Fläche gibt dieselbe Spannung.`, 'Kraft durch Querschnitt: dieselbe Spannung.') },
  ],
  hint: T`Doppelter Durchmesser heißt $2^2$-fache Fläche. Die Kraft hängt am Querschnitt, die Verlängerung an der Messlänge.`,
  explanation: {
    detailed: T`Der Querschnitt wächst mit dem Quadrat des Durchmessers: $S_{0,B} = 4\,S_{0,A}$, also vierfache Kraft für dieselbe Spannung. Die Messlänge ist doppelt so lang, also doppelte Verlängerung für dieselbe Dehnung. Spannung und Dehnung, und damit $R_m$, sind gleich.`,
    short: 'Vierfache Kraft, doppelte Verlängerung, gleiches $R_m$.',
  },
  cards: UMRECHNEN_KARTE,
  ref: KAPITEL,
  resultFigure: forceFigureId(STEEL, [{ s0: 78.5, l0: 50, d0: 10 }, { s0: 314.2, l0: 100, d0: 20 }], 'max'),
})

const KLASSEN_ORDNEN = order({
  id: 'wk-zv-sk-ordnen',
  no: 329,
  level: 3,
  fact: 'zv-sk-ordnen',
  part: 'proben',
  title: 'Nach der Streckgrenze ordnen',
  prompt: 'Ordne die Festigkeitsklassen nach ihrer Streckgrenze, die kleinste zuerst.',
  items: ['4.6', '5.6', '4.8', '5.8', '6.8', '8.8'].map((name) => ({ id: name.replace('.', ''), text: `Klasse ${name}` })),
  first: 'kleinste Streckgrenze',
  last: 'größte Streckgrenze',
  traps: [{ kind: 'swap', before: '48', after: '56', misconception: 'wk-mis-zv-sk-erste-streck' }],
  hint: T`Rechne für jede Klasse $R_e = 10 \cdot x \cdot y$ aus; die erste Zahl allein reicht nicht.`,
  explanation: {
    detailed: T`$R_e = 10 \cdot x \cdot y$: 4.6 hat ${boltRe(bolt('4.6'))}, 5.6 hat ${boltRe(bolt('5.6'))}, 4.8 hat ${boltRe(bolt('4.8'))}, 5.8 hat ${boltRe(bolt('5.8'))}, 6.8 hat ${boltRe(bolt('6.8'))} und 8.8 hat ${boltRe(bolt('8.8'))} $\mathrm{N/mm^2}$. Die 4.8 hat zwar die kleinere Zugfestigkeit als die 5.6, aber das größere Verhältnis und damit die höhere Streckgrenze.`,
    short: 'Nach 10 · x · y ordnen, nicht nach der ersten Zahl.',
  },
  cards: SCHRAUBEN_KARTE,
  ref: KAPITEL,
})

const RUND_UND_FLACH = single({
  id: 'wk-zv-pr-rund-flach',
  no: 330,
  level: 3,
  fact: 'zv-pr-rund-flach',
  part: 'proben',
  title: 'Rund oder flach',
  prompt: 'Aus demselben Werkstoff werden eine Rundprobe und eine Flachprobe mit verschieden großem Querschnitt gefertigt, beide als kurze Proportionalstäbe. Was erwartest du?',
  correct: { id: 'r', text: 'Dieselbe Zugfestigkeit und vergleichbare Bruchdehnungen, denn beide sind Proportionalstäbe derselben Art' },
  wrong: [
    { id: 'f1', text: 'Bei der Flachprobe eine kleinere Zugfestigkeit, weil ihr eckiger Querschnitt schwächer ist', misconception: 'wk-mis-zv-pr-form-rm', why: why('Die Zugfestigkeit ist eine Spannung: Kraft bezogen auf den Querschnitt, egal welche Form er hat. Ein eckiger Querschnitt trägt je Quadratmillimeter nicht weniger als ein runder.', 'Spannung ist Kraft je Fläche, egal welche Form.') },
    { id: 'f2', text: 'Dieselbe Höchstkraft bei beiden Proben, weil der Werkstoff derselbe ist', misconception: 'wk-mis-zv-kraftkurve' },
    { id: 'f3', text: T`Keine vergleichbare Bruchdehnung, weil bei der Flachprobe $L_0 = 5 \cdot b_0$ gilt`, misconception: 'wk-mis-zv-pr-flach-5b' },
    { id: 'f4', text: 'Bei der Rundprobe eine größere Bruchdehnung, weil runde Proben sich immer stärker dehnen', misconception: 'wk-mis-zv-pr-form-rm', why: why('Die Form des Querschnitts allein macht einen Werkstoff nicht dehnbarer. Überlege, wozu man die Messlänge an den Querschnitt bindet.', 'Wozu gibt es Proportionalstäbe?') },
  ],
  hint: 'Zugfestigkeit und Bruchdehnung sind auf die Probe bezogen. Was sorgt dafür, dass auch die Bruchdehnung vergleichbar bleibt?',
  explanation: {
    detailed: T`Die Zugfestigkeit ist eine Spannung und hängt nicht von Form oder Größe der Probe ab. Die Bruchdehnung hängt von der Messlänge ab; mit $L_0 = 5{,}65\sqrt{S_0}$ ist sie aber für beide Proben an den Querschnitt gebunden, so dass beide $A_5$ vergleichbar sind. Die Höchstkraft ist verschieden, wenn die Querschnitte verschieden sind.`,
    short: 'Gleiches $R_m$, vergleichbares $A_5$.',
  },
  cards: PROBEN_KARTE,
  ref: KAPITEL,
  resultFigure: PROBEN_BILD,
})

const NACH_HOECHSTKRAFT = single({
  id: 'wk-zv-kv-nach-hoechstkraft',
  no: 331,
  level: 3,
  fact: 'zv-kv-nach-hoechstkraft',
  part: 'proben',
  title: 'Nach der Höchstkraft',
  prompt: T`Probe A ist ein kurzer Proportionalstab mit $d_0 = ${NECK.d0}\,\mathrm{mm}$ und $L_0 = ${NECK.lA}\,\mathrm{mm}$. Sie verlängert sich bis zur Höchstkraft um $${NECK.uniformA}\,\mathrm{mm}$ und bis zum Bruch um $${NECK.breakA}\,\mathrm{mm}$. Probe B ist genauso dick und aus demselben Stahl, aber ein langer Proportionalstab mit $L_0 = ${NECK.lB}\,\mathrm{mm}$. Was erwartest du für B?`,
  correct: { id: 'r', text: T`Bis zur Höchstkraft $${NECK.uniformB}\,\mathrm{mm}$, bis zum Bruch etwa $${NECK.breakB}\,\mathrm{mm}$, denn die Einschnürung bleibt gleich lang` },
  wrong: [
    { id: 'f1', text: T`Bis zur Höchstkraft $${NECK.uniformB}\,\mathrm{mm}$ und bis zum Bruch genau doppelt so viel wie A, also $${NECK.wrongDouble}\,\mathrm{mm}$`, misconception: 'wk-mis-zv-kv-bis-bruch', why: why('Zwischen Höchstkraft und Bruch verlängert sich die Probe anders als davor. Überlege, welcher Teil der Probe sich dann noch dehnt.', 'Was dehnt sich nach der Höchstkraft noch?') },
    { id: 'f2', text: T`Dieselben $${NECK.uniformA}\,\mathrm{mm}$ und $${NECK.breakA}\,\mathrm{mm}$ wie A, weil der Stahl und die Dicke gleich sind`, misconception: 'wk-mis-zv-kraftkurve', why: why('Gleicher Stahl und gleiche Dicke heißen gleiche Spannung und gleiche Kraft. Prüfe, ob auch die Verlängerung in Millimetern von der Probe unabhängig ist.', 'Hängt die Verlängerung von der Probe ab?') },
    { id: 'f3', text: T`Bis zur Höchstkraft $${NECK.uniformA}\,\mathrm{mm}$, bis zum Bruch $${NECK.wrongNeckOnly}\,\mathrm{mm}$, weil sich nur die Einschnürung verdoppelt`, misconception: 'wk-mis-zv-kv-bis-bruch', why: why('Prüfe beide Abschnitte einzeln: Welcher hängt an der Messlänge, welcher an der Dicke der Probe?', 'Beide Abschnitte einzeln prüfen.') },
    { id: 'f4', text: T`Bis zur Höchstkraft $${NECK.uniformA}\,\mathrm{mm}$ wie A, weil die Höchstkraft bei derselben Kraft kommt`, misconception: 'wk-mis-zv-kraftkurve', why: why(T`Dieselbe Kraft heißt hier dieselbe Spannung und dieselbe Dehnung, nicht dieselbe Verlängerung: $\Delta L = \varepsilon \cdot L_0$.`, T`$\Delta L = \varepsilon \cdot L_0$.`) },
  ],
  hint: 'Bis zur Höchstkraft dehnt sich die ganze Messlänge gleichmäßig, danach nur das Stück um die Einschnürung.',
  explanation: {
    detailed: T`Bis zur Höchstkraft dehnt sich die ganze Messlänge gleich: B verlängert sich doppelt so weit, $${NECK.uniformB}\,\mathrm{mm}$. Die $${NECK.neck}\,\mathrm{mm}$ danach kommen bei A aus der Einschnürung; die ist bei gleich dicken Proben gleich lang, also kommen bei B auch nur etwa $${NECK.neck}\,\mathrm{mm}$ dazu, zusammen etwa $${NECK.breakB}\,\mathrm{mm}$. Darum ist $A_{10}$ ($${NECK.a10}\,\%$) kleiner als $A_5$ ($${NECK.a5}\,\%$).`,
    short: T`Etwa $${NECK.uniformB}$ und $${NECK.breakB}\,\mathrm{mm}$; $A_{10} < A_5$.`,
  },
  cards: UMRECHNEN_KARTE,
  ref: ERGAENZUNG,
})

export const ZUG_QUESTIONS_4B1: readonly Question[] = [
  MESSLAENGE_WO,
  KOEPFE,
  ZEICHEN,
  ERSTE_ZAHL,
  KLASSE_109,
  DOPPELTER_QUERSCHNITT,
  WOZU_PROPORTIONAL,
  FLACH,
  RUND_GLEICH,
  ZWEITE_ZAHL,
  DOPPELT_LANG_HOECHSTKRAFT,
  DICK_STEILER,
  UEBER_RE,
  VERFORMBAR,
  ZWEI_PROPORTIONAL,
  KLASSEN_ORDNEN,
  RUND_UND_FLACH,
  NACH_HOECHSTKRAFT,
]
