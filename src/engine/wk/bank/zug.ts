import type { Explanation, MatchQuestion, MultiChoice, OrderQuestion, QuestionBank, QuestionLevel, SingleChoice } from '../../quiz/types.ts'
import { E_MODULI } from '../materials.ts'
import { ZUG_QUESTIONS_4A2C } from './zug2.ts'
import { ZUG_QUESTIONS_4B1 } from './zug3.ts'
import { ZUG_QUESTIONS_4B2 } from './zug4.ts'

// Wissensfragen im Thema „Zugversuch“ (M5 Schritt 4a-1: sechs je Stufe in den Unterthemen „Spannung, Dehnung und Hooke“ und
// „Kennwerte aus der Kurve“; Schritt 4a-2a: drei je Stufe zu Kennwerten aus Messwerten und zur bleibenden Dehnung, Nummern
// 107–109, 207–209, 307–309; Schritt 4a-2b: drei je Stufe zum Ablesen aus der Kurve, 110–112, 210–212, 310–312). In eigenen
// Worten nach docs/WERKSTOFFKUNDE.md, Kapitel 2 Teil 1; Regeln in docs/REGELN-WERKSTOFFKUNDE.md. Nummern: Stufe · 100 + laufende
// Nummer, nie neu vergeben, gelöschte kommen in retired. Unterthemen: hooke, kennwerte (dazu kommen maschine, proben, vergleich in
// 4a-2c und 4b). Die Rechnungen erzeugen generators/zugHooke.ts, zugTippen.ts, zugMesswerte.ts und zugAblesen.ts. Zahlen in Fragen
// kommen aus der Kennwerttabelle, nie von Hand.

const T = String.raw
const KAPITEL = 'Skript Kapitel 2'
const HOOKE_KARTE = ['wk-zv-hooke']
const KURVE_KARTE = ['wk-zv-kurve']
const DEHNGRENZE_KARTE = ['wk-zv-dehngrenze']
const MESSWERTE_KARTE = ['wk-zv-messwerte']
const BLEIBEND_KARTE = ['wk-zv-bleibend']
const ABLESEN_KARTE = ['wk-zv-ablesen']

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })

const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })
const match = (q: Omit<MatchQuestion, 'kind'>): MatchQuestion => ({ ...q, kind: 'match' })
const order = (q: Omit<OrderQuestion, 'kind'>): OrderQuestion => ({ ...q, kind: 'order' })
const why = (detailed: string, short: string): Explanation => ({ detailed, short })

// Verhältnis der E-Moduln von Stahl und Aluminium aus der Kennwerttabelle (Frage 203)
const E_RATIO = E_MODULI.stahl / E_MODULI.aluminium
const RATIO_WORD: Readonly<Record<number, string>> = { 2: 'doppelt', 3: 'dreimal', 4: 'viermal' }
if (!RATIO_WORD[E_RATIO]) throw new Error('E-Moduln von Stahl und Aluminium: Verhältnis nicht ganzzahlig')
const TIMES = RATIO_WORD[E_RATIO]

// ================================================================ Grundlagen

const SPANNUNG = single({
  id: 'wk-zv-spannung',
  no: 101,
  level: 1,
  fact: 'zv-spannung',
  part: 'hooke',
  title: 'Nennspannung',
  prompt: T`Was gibt die Nennspannung $\sigma$ im Zugversuch an?`,
  correct: { id: 'r', text: T`Die Kraft je Quadratmillimeter des Querschnitts $S_0$ vor dem Versuch` },
  wrong: [
    { id: 'f1', text: 'Die Kraft, mit der die Prüfmaschine gerade an der Probe zieht', misconception: 'wk-mis-zv-spannung-kraft' },
    { id: 'f2', text: 'Die Verlängerung je Millimeter der ursprünglichen Messlänge', misconception: 'wk-mis-zv-spannung-dehnung' },
    { id: 'f3', text: 'Die Kraft je Quadratmillimeter des kleinsten Querschnitts nach dem Bruch', misconception: 'wk-mis-zv-querschnitt-bruch', why: why('Den Querschnitt nach dem Bruch kennt man erst, wenn der Versuch vorbei ist; während des Versuchs ändert sich der Querschnitt laufend. Eine Kurve, die man beim Ziehen aufzeichnet, kann sich darauf nicht beziehen.', 'Den Querschnitt nach dem Bruch kennt man erst am Ende.') },
    { id: 'f4', text: 'Den Widerstand gegen das Eindringen eines härteren Körpers', misconception: 'wk-mis-zv-haerte' },
  ],
  hint: 'In welcher Einheit gibt man Spannungen an? Welche Größen stecken darin?',
  explanation: {
    detailed: T`$\sigma = \frac{F}{S_0}$ in $\mathrm{N/mm^2}$: die Kraft bezogen auf den Querschnitt, den die Probe vor dem Versuch hatte. So lassen sich dicke und dünne Proben vergleichen. Weil man immer durch $S_0$ teilt, heißt sie Nennspannung.`,
    short: T`$\sigma = \frac{F}{S_0}$: Kraft je Fläche des Ausgangsquerschnitts.`,
  },
  cards: HOOKE_KARTE,
  ref: KAPITEL,
})

const DEHNUNG = single({
  id: 'wk-zv-dehnung',
  no: 102,
  level: 1,
  fact: 'zv-dehnung',
  part: 'hooke',
  title: 'Dehnung',
  prompt: T`Wie ist die Dehnung $\varepsilon$ im Zugversuch festgelegt?`,
  correct: { id: 'r', text: 'Als Verlängerung geteilt durch die Anfangslänge' },
  wrong: [
    { id: 'f1', text: 'Als Verlängerung der Probe in Millimetern', misconception: 'wk-mis-zv-dehnung-einheit', why: why('Eine Verlängerung in Millimetern hängt davon ab, wie lang die Probe war: Eine lange Probe verlängert sich mehr. Die Dehnung soll aber für den Werkstoff gelten, unabhängig von der Probe; sie hat keine Einheit.', 'Die Dehnung hat keine Einheit und gilt für jede Probenlänge.') },
    { id: 'f2', text: 'Als Anfangslänge geteilt durch die Verlängerung', misconception: 'wk-mis-zv-dehnung-kehrwert', why: why('Prüfe am Grenzfall: Ohne Verlängerung gibt es keine Dehnung. Bei diesem Bruch käme dann ein unendlich großer Wert heraus.', 'Grenzfall: ohne Verlängerung keine Dehnung.') },
    { id: 'f3', text: 'Als neue Länge geteilt durch die Anfangslänge', misconception: 'wk-mis-zv-neue-laenge', why: why('Prüfe am Grenzfall: Ohne Verlängerung käme hier schon 1 heraus, also 100 %. Eine Probe, die sich gar nicht verlängert, hat aber keine Dehnung.', 'Grenzfall: Ohne Verlängerung darf keine Dehnung herauskommen.') },
    { id: 'f4', text: 'Als Kraft geteilt durch den Querschnitt der Probe', misconception: 'wk-mis-zv-spannung-dehnung', why: why(T`Kraft durch Querschnitt ist die Spannung $\sigma$, die Belastung. Die Dehnung beschreibt dagegen die Verformung; Kräfte kommen in ihr nicht vor.`, 'Kraft durch Querschnitt ist die Spannung.') },
  ],
  hint: 'Die Dehnung soll für kurze und lange Proben vergleichbar sein. Worauf bezieht man die Verlängerung?',
  explanation: {
    detailed: T`$\varepsilon = \frac{\Delta L}{L_0}$: die Verlängerung bezogen auf die Anfangslänge. Sie hat keine Einheit und steht meist in Prozent. Eine doppelt so lange Probe verlängert sich doppelt so viel, hat aber dieselbe Dehnung.`,
    short: T`$\varepsilon = \frac{\Delta L}{L_0}$, ohne Einheit, meist in Prozent.`,
  },
  cards: HOOKE_KARTE,
  ref: KAPITEL,
})

const HOOKE_BEREICH = single({
  id: 'wk-zv-hooke-bereich',
  no: 103,
  level: 1,
  fact: 'zv-hooke-bereich',
  part: 'hooke',
  title: 'Wo gilt Hooke?',
  prompt: T`In welchem Teil der σ-ε-Kurve gilt das Hookesche Gesetz $\sigma = E \cdot \varepsilon$?`,
  correct: { id: 'r', text: 'Auf der Geraden am Anfang, bis zur Streckgrenze' },
  wrong: [
    {
      id: 'f1',
      text: T`Bis zur Zugfestigkeit $R_m$, solange die Probe nicht einschnürt`,
      misconception: 'wk-mis-zv-hooke-ueberall',
      why: why(T`$\sigma = E \cdot \varepsilon$ ist eine Gerade durch den Ursprung. Schau, wie die Kurve vor $R_m$ aussieht: Sie krümmt sich und wird immer flacher. Eine Gerade beschreibt sie dort nicht.`, 'Vor $R_m$ ist die Kurve gekrümmt, keine Gerade.'),
    },
    {
      id: 'f2',
      text: 'Im Lüdersbereich, weil die Spannung dort gleich bleibt',
      misconception: 'wk-mis-zv-lueders-elastisch',
      why: why(T`Nach $\sigma = E \cdot \varepsilon$ wächst die Spannung mit der Dehnung. Im Lüdersbereich wächst die Dehnung aber, während die Spannung fast gleich bleibt: Das ist das Gegenteil.`, 'Hooke heißt: Spannung wächst mit der Dehnung.'),
    },
    {
      id: 'f3',
      text: 'Auf der ganzen Kurve vom Anfang bis zum Bruch',
      misconception: 'wk-mis-zv-hooke-ueberall',
      why: why(T`Gälte $\sigma = E \cdot \varepsilon$ überall, wäre die ganze Kurve eine Gerade durch den Ursprung. Sie hat aber ein Maximum und fällt danach.`, 'Die ganze Kurve ist keine Gerade.'),
    },
    {
      id: 'f4',
      text: 'Nur bei kleinen Kräften unter etwa einem Kilonewton',
      misconception: 'wk-mis-zv-spannung-kraft',
      why: why('Eine feste Grenze der Kraft gibt es nicht: Eine dicke Probe trägt viel mehr Kraft als eine dünne, bevor sich etwas ändert. Entscheidend ist die Spannung, also die Kraft bezogen auf den Querschnitt.', 'Es kommt auf die Spannung an, nicht auf die Kraft.'),
    },
  ],
  hint: T`Wie sieht $\sigma = E \cdot \varepsilon$ als Graph aus? Wo hat die Kurve diese Form?`,
  explanation: {
    detailed: T`$\sigma = E \cdot \varepsilon$ ist eine Gerade durch den Ursprung mit der Steigung $E$. So verläuft die Kurve nur am Anfang, im elastischen Bereich bis zur Streckgrenze. Danach verformt sich die Probe zusätzlich bleibend, und die Kurve weicht von der Geraden ab.`,
    short: 'Nur auf der Hookeschen Geraden, bis zur Streckgrenze.',
  },
  cards: HOOKE_KARTE,
  ref: KAPITEL,
})

const RM = single({
  id: 'wk-zv-rm',
  no: 104,
  level: 1,
  fact: 'zv-rm',
  part: 'kennwerte',
  title: 'Zugfestigkeit',
  prompt: T`Was ist die Zugfestigkeit $R_m$?`,
  correct: { id: 'r', text: 'Die höchste Nennspannung im ganzen Versuch' },
  wrong: [
    { id: 'f1', text: 'Die Nennspannung in dem Moment, in dem die Probe bricht', misconception: 'wk-mis-zv-rm-bruch', why: why('Schau, wie die Kurve kurz vor dem Bruch verläuft: Steigt sie dort noch, oder ist sie schon gefallen? Die Spannung beim Bruch ist ein eigener Punkt.', 'Vor dem Bruch fällt die Kurve schon.') },
    { id: 'f2', text: 'Die Spannung, ab der sich die Probe bleibend verformt', misconception: 'wk-mis-zv-rm-re', why: why('Wo die bleibende Verformung beginnt, sagt ein anderer Kennwert: die Streckgrenze am Ende der Hookeschen Geraden.', 'Der Beginn der bleibenden Verformung ist die Streckgrenze.') },
    { id: 'f3', text: 'Die Steigung der Hookeschen Geraden am Anfang', misconception: 'wk-mis-zv-e-festigkeit' },
    { id: 'f4', text: 'Die größte Kraft, die die Prüfmaschine aufbringen kann', misconception: 'wk-mis-zv-spannung-kraft', why: why(T`Ein Kennwert des Werkstoffs kann nicht von der Prüfmaschine abhängen. $R_m$ ist außerdem eine Spannung in $\mathrm{N/mm^2}$, keine Kraft.`, 'Ein Kennwert hängt nicht von der Maschine ab.') },
  ],
  hint: 'Das m steht für maximal.',
  explanation: {
    detailed: T`$R_m$ ist das Maximum der σ-ε-Kurve: die größte Kraft im Versuch geteilt durch den Ausgangsquerschnitt $S_0$. Bis dorthin dehnt sich die Probe gleichmäßig, danach schnürt sie sich ein, und die Nennspannung fällt bis zum Bruch.`,
    short: T`$R_m$: höchste Nennspannung, das Maximum der Kurve.`,
  },
  cards: KURVE_KARTE,
  ref: KAPITEL,
})

const ABLAUF_KURVE = order({
  id: 'wk-zv-ablauf-kurve',
  no: 105,
  level: 1,
  fact: 'zv-ablauf-kurve',
  part: 'kennwerte',
  title: 'Entlang der Kurve',
  prompt: 'Eine Probe mit ausgeprägter Streckgrenze wird bis zum Bruch gezogen. Bring die Abschnitte in die richtige Reihenfolge.',
  items: [
    { id: 'hooke', text: T`Die Spannung steigt auf der Hookeschen Geraden bis $R_{eH}$.` },
    { id: 'lueders', text: T`Die Spannung fällt kurz, die Probe fließt bei $R_{eL}$.` },
    { id: 'verfestigung', text: T`Die Probe verfestigt sich und dehnt sich gleichmäßig bis $R_m$.` },
    { id: 'einschnuerung', text: 'Die Probe schnürt sich ein, die Nennspannung fällt.' },
  ],
  first: 'zuerst',
  last: 'zuletzt: die Probe bricht',
  traps: [
    { kind: 'swap', before: 'einschnuerung', after: 'verfestigung', misconception: 'wk-mis-zv-einschnuerung-re' },
    { kind: 'swap', before: 'lueders', after: 'hooke', misconception: 'wk-mis-zv-rel-ueber' },
  ],
  hint: 'Wo endet die Gerade, wo liegt das Maximum, wann wird die Probe an einer Stelle dünner?',
  explanation: {
    detailed: T`Erst steigt die Spannung elastisch auf der Hookeschen Geraden bis zur Spitze $R_{eH}$. Dann fällt sie kurz, und die Probe fließt bei $R_{eL}$ (Lüdersbereich). Danach verfestigt sie sich und dehnt sich gleichmäßig bis zum Maximum $R_m$. Erst dann schnürt sie sich ein, die Nennspannung fällt, und sie bricht.`,
    short: T`Gerade bis $R_{eH}$, Fließen bei $R_{eL}$, Verfestigung bis $R_m$, Einschnürung, Bruch.`,
  },
  cards: KURVE_KARTE,
  ref: KAPITEL,
})

const REH = single({
  id: 'wk-zv-reh',
  no: 106,
  level: 1,
  fact: 'zv-reh',
  part: 'kennwerte',
  title: 'Obere Streckgrenze',
  prompt: T`Was geschieht in einer Kurve mit ausgeprägter Streckgrenze an der oberen Streckgrenze $R_{eH}$?`,
  correct: { id: 'r', text: 'Die Gerade endet, die Spannung fällt kurz, die Probe fließt' },
  wrong: [
    { id: 'f1', text: T`Die Gerade endet, und die Spannung steigt danach auf das höhere $R_{eL}$`, misconception: 'wk-mis-zv-rel-ueber', why: why('Die Namen „obere“ und „untere“ Streckgrenze sagen, welche der beiden die höhere Spannung hat. Prüfe, ob die Antwort dazu passt.', '„Obere“ und „untere“ sagen, welche höher liegt.') },
    { id: 'f2', text: 'Die Probe beginnt, sich an einer Stelle einzuschnüren', misconception: 'wk-mis-zv-einschnuerung-re' },
    { id: 'f3', text: 'Die Nennspannung erreicht den höchsten Wert des Versuchs', misconception: 'wk-mis-zv-rm-re', why: why('Der höchste Wert des Versuchs ist ein anderer Kennwert und liegt viel weiter rechts, nach der Verfestigung.', 'Der höchste Wert liegt weiter rechts.') },
    { id: 'f4', text: 'Nichts Besonderes, die Probe bleibt bis zur Einschnürung elastisch', misconception: 'wk-mis-zv-bleibend-einschnuerung' },
  ],
  hint: 'Schau in die Lupe einer Kurve: Was passiert direkt nach der Spitze am Ende der Geraden?',
  explanation: {
    detailed: T`$R_{eH}$ ist die Spitze am Ende der Hookeschen Geraden. Dort setzt das Fließen ein: Die Spannung fällt kurz auf die untere Streckgrenze $R_{eL}$, und die Probe dehnt sich bei fast gleicher Spannung weiter (Lüdersbereich). Ab hier verformt sie sich bleibend.`,
    short: 'Ende der Geraden: kurzer Abfall, dann Fließen.',
  },
  cards: KURVE_KARTE,
  ref: KAPITEL,
})

// Kennwerte aus Messwerten (Schritt 4a-2a)

const BRUCHEINSCHNUERUNG = single({
  id: 'wk-zv-brucheinschnuerung',
  no: 107,
  level: 1,
  fact: 'zv-brucheinschnuerung',
  part: 'kennwerte',
  title: 'Brucheinschnürung',
  prompt: T`Was gibt die Brucheinschnürung $Z$ an?`,
  correct: { id: 'r', text: T`Um wie viel Prozent der Querschnitt an der Bruchstelle gegenüber $S_0$ abgenommen hat` },
  wrong: [
    { id: 'f1', text: 'Um wie viel Prozent sich die Messlänge der Probe bis zum Bruch verlängert hat', misconception: 'wk-mis-zv-z-dehnung', why: why(T`Die Verlängerung der Messlänge bis zum Bruch ist schon ein eigener Kennwert, die Bruchdehnung $A$. Die Einschnürung zeigt sich an einer anderen Größe der Probe: Was wird beim Einschnüren kleiner?`, 'Die Verlängerung der Messlänge ist die Bruchdehnung.') },
    { id: 'f2', text: 'Wie viel Prozent des Querschnitts an der Bruchstelle noch übrig bleiben', misconception: 'wk-mis-zv-z-rest', why: why('Prüfe am Grenzfall: Eine Probe, die sich gar nicht einschnürt, behält ihren ganzen Querschnitt. Welcher Wert sollte dann für die Einschnürung herauskommen, und welcher käme mit dieser Antwort heraus?', 'Grenzfall: ohne Einschnürung keine Einschnürung.') },
    { id: 'f3', text: T`Um wie viele Millimeter der Durchmesser an der Bruchstelle gegenüber $d_0$ kleiner geworden ist`, misconception: 'wk-mis-zv-z-durchmesser', why: why('Ein Wert in Millimetern hinge davon ab, wie dick die Probe war; Kennwerte sollen aber für den Werkstoff gelten. Außerdem steht die Brucheinschnürung in Prozent.', 'Ein Kennwert in Millimetern hinge von der Probengröße ab.') },
    { id: 'f4', text: T`Wie spröde der Werkstoff ist: Je größer $Z$, desto spröder`, misconception: 'wk-mis-zv-z-sproede', why: why('Spröde Werkstoffe brechen, ohne sich vorher nennenswert bleibend zu verformen. Was müsste dann mit dem Querschnitt an der Bruchstelle geschehen?', 'Spröde Werkstoffe verformen sich vor dem Bruch kaum.') },
  ],
  hint: 'Was wird an der Stelle, an der die Probe reißt, kleiner? Und worauf bezieht man das, damit dicke und dünne Proben vergleichbar sind?',
  explanation: {
    detailed: T`$Z = \frac{S_0 - S_u}{S_0} \cdot 100\,\%$: die Abnahme des Querschnitts an der Bruchstelle, bezogen auf den Querschnitt $S_0$ vor dem Versuch. Ein großes $Z$ heißt, die Probe hat sich vor dem Bruch stark eingeschnürt: Der Werkstoff ist zäh.`,
    short: T`$Z$: Abnahme des Querschnitts an der Bruchstelle in Prozent von $S_0$.`,
  },
  cards: MESSWERTE_KARTE,
  ref: KAPITEL,
})

const Z_ZAEH = single({
  id: 'wk-zv-z-zaeh',
  no: 108,
  level: 1,
  fact: 'zv-z-zaeh',
  part: 'kennwerte',
  title: 'Große und kleine Einschnürung',
  prompt: T`Probe P hat sich vor dem Bruch stark eingeschnürt (großes $Z$), Probe Q kaum (kleines $Z$). Was folgt daraus?`,
  correct: { id: 'r', text: 'P ist zäher: Sie hat sich vor dem Bruch stärker bleibend verformt' },
  wrong: [
    { id: 'f1', text: 'Q ist zäher, weil ihr Querschnitt fast unverändert geblieben ist', misconception: 'wk-mis-zv-z-sproede', why: why('Zäh heißt: Der Werkstoff nimmt vor dem Bruch viel Energie auf, indem er sich bleibend verformt. Prüfe, welche der beiden Proben sich vor dem Bruch mehr verformt hat.', 'Zäh heißt: viel bleibende Verformung vor dem Bruch.') },
    { id: 'f2', text: 'P ist spröder, weil eine starke Einschnürung eine Schwachstelle zeigt', misconception: 'wk-mis-zv-z-sproede', why: why('Die Einschnürung entsteht erst, nachdem sich die Probe lange gleichmäßig bleibend verformt hat. Spröde Werkstoffe brechen dagegen fast ohne Verformung. Passt eine starke Einschnürung zu einem spröden Bruch?', 'Spröde Werkstoffe brechen fast ohne Verformung.') },
    { id: 'f3', text: T`Q hat sich stärker verformt, weil $Z$ angibt, wie viel vom Querschnitt übrig bleibt`, misconception: 'wk-mis-zv-z-rest', why: why('Prüfe am Namen Brucheinschnürung: Soll der Kennwert bei stärkerer Einschnürung größer oder kleiner werden?', 'Wächst der Kennwert mit der Einschnürung?') },
    { id: 'f4', text: T`P hat sich stärker verlängert; über die Zähigkeit sagt $Z$ nichts aus`, misconception: 'wk-mis-zv-z-dehnung', why: why(T`$Z$ beschreibt nicht die Verlängerung, sondern was an der Bruchstelle geschieht. Und starke Verformung vor dem Bruch hat sehr wohl mit Zähigkeit zu tun: Was heißt zäh?`, 'Z beschreibt die Bruchstelle, nicht die Verlängerung.') },
  ],
  hint: 'Zäh heißt: viel Energie durch bleibende Verformung aufnehmen, bevor der Werkstoff bricht. Welche Probe hat sich vor dem Bruch stärker verformt?',
  explanation: {
    detailed: T`Ein großes $Z$ heißt: An der Bruchstelle hat der Querschnitt stark abgenommen; die Probe hat sich vor dem Bruch stark bleibend verformt und dabei viel Energie aufgenommen. P ist also zäher. Spröde Werkstoffe brechen fast ohne Einschnürung, mit glatter Bruchfläche.`,
    short: T`Großes $Z$: viel Verformung vor dem Bruch, zäh.`,
  },
  cards: MESSWERTE_KARTE,
  ref: KAPITEL,
})

const VERHAELTNIS = multiAt(1)({
  id: 'wk-zv-verhaeltnis',
  no: 109,
  fact: 'zv-verhaeltnis',
  part: 'kennwerte',
  title: 'Streckgrenzenverhältnis',
  prompt: 'Welche Aussagen zum Streckgrenzenverhältnis stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Es ist die Streckgrenze geteilt durch die Zugfestigkeit und deshalb kleiner als 1.',
    'Ein kleines Verhältnis spricht für gute Umformbarkeit.',
    T`Bei ausgeprägter Streckgrenze nimmt man die obere Streckgrenze $R_{eH}$.`,
  ],
  wrong: [
    { id: 'f1', text: 'Ein Verhältnis nahe 1 spricht für gute Umformbarkeit.', misconception: 'wk-mis-zv-verhaeltnis-gross', why: why('Umformen heißt bleibend verformen, ohne dass das Bauteil reißt. Zwischen welchen beiden Kennwerten geschieht das, und wie viel Platz bleibt dort, wenn sie fast gleich sind?', 'Wie viel Spielraum bleibt zwischen Streckgrenze und Zugfestigkeit?') },
    { id: 'f2', text: 'Es sagt nur etwas über die Festigkeit, nicht über die Umformbarkeit.', misconception: 'wk-mis-zv-verhaeltnis-festigkeit', why: why('Ein sehr fester und ein weicher Werkstoff können dasselbe Verhältnis haben; über die Festigkeit allein sagt es also wenig. Es vergleicht den Beginn der bleibenden Verformung mit der Zugfestigkeit. Wofür ist dieser Abstand wichtig?', 'Ein fester und ein weicher Werkstoff können dasselbe Verhältnis haben.') },
    { id: 'f3', text: T`Bei ausgeprägter Streckgrenze nimmt man die untere Streckgrenze $R_{eL}$, weil die Probe dort fließt.`, misconception: 'wk-mis-zv-verhaeltnis-rel', why: why('Das Verhältnis vergleicht den Beginn der bleibenden Verformung mit der Zugfestigkeit. Wo auf der Kurve beginnt sie: an der Spitze am Ende der Geraden oder erst beim Fließen danach?', 'Wo beginnt die bleibende Verformung?') },
  ],
  hint: 'Umformen heißt bleibend verformen, ohne dass das Teil reißt. Zwischen welchen beiden Kennwerten geschieht das?',
  explanation: {
    detailed: T`Das Streckgrenzenverhältnis ist $\frac{R_{eH}}{R_m}$ bzw. $\frac{R_{p0,2}}{R_m}$, also kleiner als 1. Bei ausgeprägter Streckgrenze steht die obere darin, weil dort die bleibende Verformung beginnt. Ist es klein, bleibt zwischen Streckgrenze und Zugfestigkeit viel Spielraum für bleibende Verformung: Der Werkstoff lässt sich gut umformen.`,
    short: T`Klein heißt gut umformbar; oben $R_{eH}$ bzw. $R_{p0,2}$, unten $R_m$.`,
  },
  cards: MESSWERTE_KARTE,
  ref: KAPITEL,
})

// ================================================================ Vertiefung

const WARUM_SPANNUNG = single({
  id: 'wk-zv-warum-spannung',
  no: 201,
  level: 2,
  fact: 'zv-warum-spannung',
  part: 'hooke',
  title: 'Warum Spannung und Dehnung?',
  prompt: 'Warum trägt man im Zugversuch Spannung über Dehnung auf und nicht Kraft über Verlängerung?',
  correct: { id: 'r', text: 'Weil Proben verschiedener Größe so dieselbe Kurve ergeben und Werkstoffe vergleichbar werden' },
  wrong: [
    { id: 'f1', text: 'Weil die Kraft-Verlängerungs-Kurve allein vom Werkstoff abhängt und nichts über die Probe sagt', misconception: 'wk-mis-zv-kraftkurve', why: why('Prüfe es an zwei Proben aus demselben Werkstoff, eine doppelt so dick wie die andere: Brauchen beide für dieselbe Verlängerung dieselbe Kraft?', 'Vergleiche eine dicke und eine dünne Probe.') },
    { id: 'f2', text: 'Weil eine doppelt so lange Probe für dieselbe Verlängerung die doppelte Kraft bräuchte', misconception: 'wk-mis-zv-doppelte-laenge', why: why('Die Länge ändert nichts an der Fläche, die die Kraft trägt. Was ändert sich dann bei einer längeren Probe: die nötige Kraft oder die Verlängerung?', 'Die Länge ändert nicht die Fläche, die die Kraft trägt.') },
    { id: 'f3', text: 'Weil man die Spannung beim Bruch auf den dünnsten Querschnitt beziehen muss', misconception: 'wk-mis-zv-querschnitt-bruch' },
    { id: 'f4', text: 'Weil sich Kraft und Spannung ohnehin nur durch ihre Einheit unterscheiden', misconception: 'wk-mis-zv-spannung-kraft', why: why('Kraft und Spannung unterscheiden sich nicht nur in der Einheit: Dieselbe Kraft ergibt in einer dünnen Probe eine viel größere Spannung als in einer dicken.', 'Dieselbe Kraft gibt in dünnen Proben mehr Spannung.') },
  ],
  hint: 'Was passiert mit der Kraft-Verlängerungs-Kurve, wenn man eine dickere oder längere Probe aus demselben Werkstoff nimmt?',
  explanation: {
    detailed: 'Eine Probe mit doppeltem Querschnitt braucht die doppelte Kraft für dieselbe Verlängerung, eine doppelt so lange verlängert sich bei derselben Kraft doppelt so viel. Bezieht man die Kraft auf den Querschnitt und die Verlängerung auf die Länge, fallen alle diese Kurven auf eine σ-ε-Kurve zusammen: Sie beschreibt den Werkstoff, nicht die Probe.',
    short: 'Auf Querschnitt und Länge bezogen ergeben alle Proben dieselbe Kurve.',
  },
  cards: HOOKE_KARTE,
  ref: 'Skript Kapitel 2, Folie 27',
})

const ZWEI_PROBEN = multiAt(2)({
  id: 'wk-zv-zwei-proben',
  no: 202,
  fact: 'zv-zwei-proben',
  part: 'hooke',
  title: 'Dickere und längere Probe',
  prompt: 'Zwei verschieden große Proben aus demselben Werkstoff werden gezogen, betrachtet bis zur Zugfestigkeit. Welche Aussagen stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Bei doppeltem Querschnitt braucht man die doppelte Kraft für dieselbe Verlängerung.',
    'Bei doppelter Länge verlängert sich die Probe bei derselben Kraft doppelt so viel.',
    'Nach dem Umrechnen in Spannung und Dehnung liegen beide Kurven aufeinander.',
  ],
  wrong: [
    { id: 'f1', text: 'Bei doppelter Länge braucht man die doppelte Kraft für dieselbe Verlängerung.', misconception: 'wk-mis-zv-doppelte-laenge', why: why('Die Kraft verteilt sich auf den Querschnitt, und der bleibt bei einer längeren Probe gleich. Überlege, welche der beiden Größen die Länge wirklich verändert.', 'Der Querschnitt bleibt gleich, wenn nur die Länge wächst.') },
    { id: 'f2', text: 'Beide Proben haben dieselbe Kraft-Verlängerungs-Kurve, weil der Werkstoff gleich ist.', misconception: 'wk-mis-zv-kraftkurve', why: why('Gleicher Werkstoff heißt nicht gleiche Probe: Querschnitt und Länge bestimmen, welche Kraft und welche Verlängerung zu einer Spannung und einer Dehnung gehören.', 'Querschnitt und Länge der Probe ändern Kraft und Verlängerung.') },
    { id: 'f3', text: 'Bei doppeltem Querschnitt ist die Spannung bei derselben Kraft doppelt so groß.', misconception: 'wk-mis-zv-spannung-mal' },
  ],
  hint: 'Die Kraft verteilt sich auf den Querschnitt, die Verlängerung auf die Länge.',
  explanation: {
    detailed: 'Doppelter Querschnitt: Die Kraft verteilt sich auf doppelte Fläche, für dieselbe Spannung braucht man doppelte Kraft. Doppelte Länge: Jeder Abschnitt dehnt sich gleich, die ganze Probe also doppelt so viel. Bezogen auf Querschnitt und Länge ergeben beide dieselbe σ-ε-Kurve. Streng gilt das bis zur Zugfestigkeit; die Einschnürung danach ist nur an einer Stelle.',
    short: 'Querschnitt bestimmt die Kraft, Länge die Verlängerung; die σ-ε-Kurve bleibt gleich.',
  },
  cards: HOOKE_KARTE,
  ref: 'Skript Kapitel 2, Folie 27',
})

const E_VERGLEICH = single({
  id: 'wk-zv-e-vergleich',
  no: 203,
  level: 2,
  fact: 'zv-e-vergleich',
  part: 'hooke',
  title: 'Stahl und Aluminium',
  prompt: T`Ein Stab aus Stahl ($E = ${E_MODULI.stahl}\,\mathrm{GPa}$) und ein gleich geformter aus einer Aluminiumlegierung ($E = ${E_MODULI.aluminium}\,\mathrm{GPa}$) werden mit derselben Spannung elastisch belastet. Was gilt?`,
  correct: { id: 'r', text: `Der Aluminiumstab dehnt sich ${TIMES} so stark wie der Stahlstab` },
  wrong: [
    { id: 'f1', text: `Der Stahlstab dehnt sich ${TIMES} so stark, weil sein E-Modul größer ist`, misconception: 'wk-mis-zv-e-dehnung', why: why(T`Stelle $\sigma = E \cdot \varepsilon$ nach der Dehnung um: Steht der E-Modul dann im Zähler oder im Nenner?`, T`Stelle $\sigma = E \cdot \varepsilon$ nach $\varepsilon$ um.`) },
    { id: 'f2', text: 'Beide dehnen sich gleich, weil die Spannung gleich ist', misconception: 'wk-mis-zv-spannung-dehnung', why: why(T`Gleiche Spannung heißt nicht gleiche Dehnung: Wie stark sich ein Werkstoff bei einer Spannung dehnt, hängt von seinem E-Modul ab.`, 'Die Dehnung hängt auch vom E-Modul ab.') },
    { id: 'f3', text: 'Der Aluminiumstab hält weniger aus, weil sein E-Modul kleiner ist', misconception: 'wk-mis-zv-e-festigkeit' },
    { id: 'f4', text: 'Der Stahlstab dehnt sich stärker, weil er bei gleicher Spannung mehr Kraft trägt', misconception: 'wk-mis-zv-spannung-kraft', why: why('Gleich geformte Stäbe haben denselben Querschnitt. Bei derselben Spannung tragen sie deshalb auch dieselbe Kraft; die Kraft erklärt den Unterschied nicht.', 'Gleicher Querschnitt, gleiche Spannung: gleiche Kraft.') },
  ],
  hint: T`Stelle $\sigma = E \cdot \varepsilon$ nach $\varepsilon$ um und vergleiche die E-Moduln.`,
  explanation: {
    detailed: T`Aus $\sigma = E \cdot \varepsilon$ folgt $\varepsilon = \frac{\sigma}{E}$. Bei gleicher Spannung dehnt sich der Werkstoff mit dem kleineren E-Modul stärker, hier um den Faktor $\frac{${E_MODULI.stahl}}{${E_MODULI.aluminium}} = ${E_RATIO}$. Im elastischen Bereich geht die Dehnung beim Entlasten ganz zurück. Deshalb federt Aluminium beim Umformen auch stärker zurück.`,
    short: T`$\varepsilon = \frac{\sigma}{E}$: kleineres $E$, mehr Dehnung, hier ${E_RATIO}$-mal.`,
  },
  cards: HOOKE_KARTE,
  ref: 'Ergänzung',
})

const LUEDERS = single({
  id: 'wk-zv-lueders',
  no: 204,
  level: 2,
  fact: 'zv-lueders',
  part: 'kennwerte',
  title: 'Lüdersbereich',
  prompt: 'Was geschieht im Lüdersbereich einer Kurve mit ausgeprägter Streckgrenze?',
  correct: { id: 'r', text: 'Die Probe fließt bei fast gleicher Spannung, diese Dehnung bleibt' },
  wrong: [
    { id: 'f1', text: 'Die Probe dehnt sich elastisch, weil die Spannung fast gleich bleibt', misconception: 'wk-mis-zv-lueders-elastisch', why: why('Elastisch hieße: Spannung und Dehnung wachsen im gleichen Verhältnis, und alles geht beim Entlasten zurück. Passt das zu einem Stück, in dem die Dehnung wächst, die Spannung aber nicht?', 'Elastisch heißt: Spannung wächst mit der Dehnung.') },
    { id: 'f2', text: 'Die Probe schnürt sich an einer Stelle deutlich ein', misconception: 'wk-mis-zv-einschnuerung-re' },
    { id: 'f3', text: T`Die Spannung steigt auf $R_{eL}$, das über $R_{eH}$ liegt`, misconception: 'wk-mis-zv-rel-ueber', why: why('Die Namen „obere“ und „untere“ Streckgrenze sagen schon, welche der beiden die höhere Spannung hat. Prüfe, ob die Antwort dazu passt.', 'Prüfe die Namen „obere“ und „untere“.') },
    { id: 'f4', text: 'Der Werkstoff wird schwächer, deshalb steigt die Spannung nicht', misconception: 'wk-mis-zv-schwaecher', why: why('Hinter dem Lüdersbereich steigt die Spannung wieder deutlich an. Ein Werkstoff, der schwächer geworden wäre, könnte das nicht.', 'Danach steigt die Spannung wieder.') },
  ],
  hint: T`Die Spannung bleibt dort fast bei $R_{eL}$, die Dehnung wächst. Liegt das vor oder hinter der Streckgrenze?`,
  explanation: {
    detailed: T`Nach der Spitze $R_{eH}$ fließt die Probe bei fast gleicher Spannung $R_{eL}$ weiter: Die Dehnung wächst, ohne dass mehr Last nötig ist. Das liegt hinter der Streckgrenze, die Dehnung bleibt also nach dem Entlasten. Danach steigt die Spannung wieder, weil der Werkstoff verfestigt.`,
    short: T`Fließen bei fast gleicher Spannung $R_{eL}$; die Dehnung bleibt.`,
  },
  cards: KURVE_KARTE,
  ref: KAPITEL,
})

const NACH_RM = single({
  id: 'wk-zv-nach-rm',
  no: 205,
  level: 2,
  fact: 'zv-nach-rm',
  part: 'kennwerte',
  title: 'Nach dem Maximum',
  prompt: T`Warum fällt die σ-ε-Kurve nach dem Maximum $R_m$ bis zum Bruch?`,
  correct: { id: 'r', text: T`Die Probe wird an einer Stelle dünner, man teilt aber weiter durch $S_0$` },
  wrong: [
    { id: 'f1', text: 'Der Werkstoff hat dort einen Teil seiner Festigkeit verloren', misconception: 'wk-mis-zv-schwaecher', why: why('Die wahre Spannung im dünnsten Querschnitt steigt bis zum Bruch weiter. Ein Werkstoff, der schwächer wird, verhielte sich anders. Frage dich, wodurch die Nennspannung geteilt wird.', 'Die wahre Spannung steigt weiter; worauf ist die Nennspannung bezogen?') },
    { id: 'f2', text: T`Ab $R_m$ verformt sich die Probe zum ersten Mal bleibend und nicht mehr elastisch`, misconception: 'wk-mis-zv-bleibend-einschnuerung' },
    { id: 'f3', text: T`Ab $R_m$ gilt wieder das Hookesche Gesetz, die Spannung sinkt`, misconception: 'wk-mis-zv-hooke-ueberall', why: why(T`Nach $\sigma = E \cdot \varepsilon$ müsste die Spannung mit der Dehnung steigen, nicht fallen. Hinter $R_m$ wächst die Dehnung, die Nennspannung sinkt.`, 'Hooke hieße: mehr Dehnung, mehr Spannung.') },
    { id: 'f4', text: T`Ab $R_m$ teilt man die Kraft durch den kleineren Querschnitt nach dem Bruch`, misconception: 'wk-mis-zv-querschnitt-bruch', why: why('Die Kurve teilt jede Kraft durch denselben Querschnitt. Welcher ist das, und wie verhält sich der wirkliche Querschnitt in der Einschnürung dazu?', 'Die Kurve teilt immer durch denselben Querschnitt.') },
  ],
  hint: 'Wodurch wird die Kraft für die Nennspannung geteilt, und was passiert in der Einschnürung mit dem wirklichen Querschnitt?',
  explanation: {
    detailed: T`Ab $R_m$ schnürt sich die Probe ein: Der Querschnitt wird an einer Stelle schnell kleiner, die Kraft sinkt. Die Nennspannung teilt die Kraft aber weiter durch den Querschnitt $S_0$ vom Anfang, deshalb fällt sie. Die wahre Spannung im dünnen Querschnitt steigt bis zum Bruch.`,
    short: T`Querschnitt wird kleiner, Nennspannung bleibt auf $S_0$ bezogen.`,
  },
  cards: KURVE_KARTE,
  ref: KAPITEL,
})

const RP_BESTIMMEN = single({
  id: 'wk-zv-rp-bestimmen',
  no: 206,
  level: 2,
  fact: 'zv-rp-bestimmen',
  part: 'kennwerte',
  title: 'Dehngrenze bestimmen',
  prompt: T`Eine Kurve hat keine ausgeprägte Streckgrenze. Wie bestimmt man die 0,2-%-Dehngrenze $R_{p0,2}$?`,
  correct: { id: 'r', text: 'Parallele zur Hookeschen Geraden durch 0,2 % ziehen, Schnitt mit der Kurve' },
  wrong: [
    { id: 'f1', text: 'Senkrecht über 0,2 % auf der ε-Achse direkt an der Kurve ablesen', misconception: 'wk-mis-zv-rp-gesamt', why: why('Die Kurve zeigt die Gesamtdehnung, also mit dem elastischen Anteil. Die 0,2 % im Namen meinen aber, was nach dem Entlasten übrig bleibt. Wie verläuft eine Entlastung im Diagramm?', 'Die Kurve zeigt die Gesamtdehnung; die 0,2 % sind bleibend.') },
    { id: 'f2', text: T`Als 0,2 % der Zugfestigkeit $R_m$ ausrechnen, ganz ohne die Kurve`, misconception: 'wk-mis-zv-rp-prozent-rm' },
    { id: 'f3', text: 'An der Spitze am Ende der Hookeschen Geraden ablesen, wo das Fließen beginnt', misconception: 'wk-mis-zv-ausgepraegt-alle', why: why('Genau diese Spitze fehlt hier: Ohne ausgeprägte Streckgrenze geht die Gerade allmählich in die Krümmung über.', 'Ohne ausgeprägte Streckgrenze gibt es keine Spitze.') },
    { id: 'f4', text: T`Im Maximum der Kurve ablesen und davon 0,2 % der Spannung abziehen`, misconception: 'wk-mis-zv-rm-re' },
  ],
  hint: 'Die 0,2 % sind eine bleibende Dehnung. Wie verläuft eine Entlastung im σ-ε-Diagramm?',
  explanation: {
    detailed: T`Beim Entlasten geht die Probe parallel zur Hookeschen Geraden zurück. Deshalb zieht man bei $0{,}2\,\%$ auf der ε-Achse eine Parallele zur Geraden. Wo sie die Kurve schneidet, liegt $R_{p0,2}$: Wird bis dorthin belastet und entlastet, bleiben $0{,}2\,\%$ Dehnung.`,
    short: T`Parallele zur Hookeschen Geraden bei $0{,}2\,\%$, Schnitt mit der Kurve.`,
  },
  cards: DEHNGRENZE_KARTE,
  ref: KAPITEL,
})

// Kennwerte aus Messwerten und bleibende Dehnung (Schritt 4a-2a)

const LU_BLEIBEND = single({
  id: 'wk-zv-lu-bleibend',
  no: 207,
  level: 2,
  fact: 'zv-lu-bleibend',
  part: 'kennwerte',
  title: 'Messlänge nach dem Bruch',
  prompt: T`Nach dem Bruch legt man die beiden Hälften der Probe aneinander und misst die Messlänge $L_u$. Warum ergibt das die bleibende Bruchdehnung $A$ und nicht die Gesamtdehnung $A_t$?`,
  correct: { id: 'r', text: 'Die Probe ist nach dem Bruch entlastet: Der elastische Anteil ist zurückgefedert' },
  wrong: [
    { id: 'f1', text: 'Es ergibt doch die Gesamtdehnung; die bleibende Dehnung liest man nur an der Kurve ab', misconception: 'wk-mis-zv-gesamt-bleibend', why: why('Was geschieht mit dem elastischen Anteil der Dehnung, wenn die Kraft beim Bruch plötzlich wegfällt? Ist er in den Bruchstücken noch enthalten?', 'Was macht der elastische Anteil, wenn die Kraft wegfällt?') },
    { id: 'f2', text: 'Weil die Probe beim Bruch auf ihrer Kurve bis zum Ursprung zurückläuft', misconception: 'wk-mis-zv-entlastung-kurve', why: why(T`Liefe die Probe beim Entlasten auf der Kurve zurück, bliebe gar keine Dehnung übrig, und $L_u$ wäre so lang wie $L_0$. Auf welcher Linie verläuft die Entlastung wirklich?`, T`Dann wäre $L_u$ so lang wie $L_0$.`) },
    { id: 'f3', text: 'Weil die elastische Dehnung nach dem Bruch in bleibende Dehnung übergeht', misconception: 'wk-mis-zv-elastisch-bleibt', why: why('Elastisch heißt: Die Verformung geht beim Entlasten zurück, und das gilt auch beim Bruch. Wird dabei aus elastischer Dehnung bleibende?', 'Elastisch heißt: Die Verformung geht zurück.') },
    { id: 'f4', text: T`Weil man so nur die Gleichmaßdehnung $A_g$ erhält, die man auch $A$ nennt`, misconception: 'wk-mis-zv-ag-a' },
  ],
  hint: 'Was geschieht im Augenblick des Bruchs mit der Kraft, und was macht dann der elastische Teil der Dehnung?',
  explanation: {
    detailed: T`Beim Bruch fällt die Kraft weg. Der elastische Anteil $\frac{\sigma_\text{Bruch}}{E}$ federt sofort zurück, parallel zur Hookeschen Geraden. An den aneinandergelegten Hälften misst man deshalb nur die bleibende Verlängerung $L_u - L_0$: $A = \frac{L_u - L_0}{L_0} \cdot 100\,\%$. Die Gesamtdehnung $A_t = A + \frac{\sigma_\text{Bruch}}{E}$ zeigt nur ein Extensometer im Augenblick des Bruchs.`,
    short: T`Nach dem Bruch entlastet: $L_u$ zeigt die bleibende Bruchdehnung $A$.`,
  },
  cards: MESSWERTE_KARTE,
  ref: 'Ergänzung',
})

const KENNWERTE_ZUORDNEN = match({
  id: 'wk-zv-kennwerte-zuordnen',
  no: 208,
  level: 2,
  fact: 'zv-kennwerte-zuordnen',
  part: 'kennwerte',
  title: 'Kennwerte aus Messwerten',
  prompt: 'Ordne jedem Kennwert zu, wie man ihn aus den Messwerten einer Rundprobe berechnet.',
  pairs: [
    { id: 'reh', left: T`$R_{eH}$`, right: T`Kraft an der Spitze am Ende der Geraden durch $S_0$` },
    { id: 'rm', left: T`$R_m$`, right: T`Höchstkraft durch $S_0$` },
    { id: 'a', left: T`$A$`, right: T`bleibende Verlängerung $L_u - L_0$ durch $L_0$` },
    { id: 'z', left: T`$Z$`, right: T`Abnahme des Querschnitts $S_0 - S_u$ durch $S_0$` },
    { id: 'verh', left: 'Streckgrenzenverhältnis', right: T`$R_{eH}$ durch $R_m$` },
  ],
  traps: [
    { pair: 'rm', right: T`Kraft an der Spitze am Ende der Geraden durch $S_0$`, misconception: 'wk-mis-zv-rm-re' },
    { pair: 'z', right: T`bleibende Verlängerung $L_u - L_0$ durch $L_0$`, misconception: 'wk-mis-zv-z-dehnung' },
    { pair: 'a', right: T`Abnahme des Querschnitts $S_0 - S_u$ durch $S_0$`, misconception: 'wk-mis-zv-z-dehnung' },
  ],
  hint: T`Spannungen sind Kräfte durch $S_0$, Dehnungen Verlängerungen durch $L_0$. Welche Kraft und welche Größe gehört zu welchem Namen?`,
  explanation: {
    detailed: T`$R_{eH} = \frac{F_{eH}}{S_0}$ mit der Kraft an der Spitze, $R_m = \frac{F_m}{S_0}$ mit der Höchstkraft. $A = \frac{L_u - L_0}{L_0}$ bezieht die bleibende Verlängerung auf die Messlänge, $Z = \frac{S_0 - S_u}{S_0}$ die Abnahme des Querschnitts auf den Querschnitt vor dem Versuch; beide stehen in Prozent. Das Streckgrenzenverhältnis ist $\frac{R_{eH}}{R_m}$.`,
    short: T`Kräfte durch $S_0$, Verlängerung durch $L_0$, Abnahme des Querschnitts durch $S_0$.`,
  },
  cards: MESSWERTE_KARTE,
  ref: 'Ergänzung',
})

const ENTLASTEN = single({
  id: 'wk-zv-entlasten',
  no: 209,
  level: 2,
  fact: 'zv-entlasten',
  part: 'kennwerte',
  title: 'Entlasten nach dem Fließen',
  prompt: 'Ein Blech wird über die Streckgrenze hinaus gezogen und dann ganz entlastet. Was geschieht dabei mit seiner Dehnung?',
  correct: { id: 'r', text: T`Der elastische Anteil $\frac{\sigma}{E}$ geht zurück, der bleibende Anteil bleibt` },
  wrong: [
    { id: 'f1', text: 'Die ganze Dehnung bleibt, weil die Streckgrenze überschritten war', misconception: 'wk-mis-zv-elastisch-bleibt', why: why('Auch über der Streckgrenze verformt sich der Werkstoff zum Teil elastisch, sonst gäbe es beim Umformen keine Rückfederung. Was geschieht mit einem elastischen Teil beim Entlasten?', 'Auch über der Streckgrenze gibt es einen elastischen Teil.') },
    { id: 'f2', text: 'Die ganze Dehnung geht zurück, solange das Blech nicht gerissen ist', misconception: 'wk-mis-zv-hooke-ueberall', why: why('Ganz zurück geht eine Verformung nur, solange sie elastisch ist. Bis zu welcher Spannung ist das so, und wo lag die Spannung hier?', 'Ganz zurück geht nur eine elastische Verformung.') },
    { id: 'f3', text: 'Die Dehnung geht auf der σ-ε-Kurve zurück bis zum Ursprung', misconception: 'wk-mis-zv-entlastung-kurve', why: why('Dann bliebe am Ende gar keine Dehnung übrig, auch nach dem Fließen nicht. Beim Entlasten verhält sich der Werkstoff wie am Anfang der Kurve: Welche Steigung hat die Linie, auf der er zurückläuft?', 'Dann bliebe nach dem Fließen gar nichts übrig.') },
    { id: 'f4', text: 'Der bleibende Anteil geht zurück, der elastische Anteil bleibt', misconception: 'wk-mis-zv-elastisch-bleibt', why: why('Prüfe die Namen: Elastisch heißt, die Verformung geht beim Entlasten zurück; bleibend heißt, sie bleibt. Passt die Antwort zu den Namen?', 'Prüfe die Namen der beiden Anteile.') },
  ],
  hint: 'Beim Entlasten verhält sich der Werkstoff wie auf der Hookeschen Geraden. Welcher Teil der Dehnung gehört zu ihr?',
  explanation: {
    detailed: T`Beim Entlasten läuft die Probe auf einer Geraden parallel zur Hookeschen Geraden zurück. Dabei geht der elastische Anteil $\frac{\sigma}{E}$ zurück, der bleibende bleibt: $\varepsilon_\text{bl} = \varepsilon_\text{ges} - \frac{\sigma}{E}$. Deshalb federt ein umgeformtes Blech immer ein Stück zurück.`,
    short: 'Der elastische Anteil geht zurück, der bleibende bleibt.',
  },
  cards: BLEIBEND_KARTE,
  ref: KAPITEL,
})

// ================================================================ Klausurniveau

const BRUCHDEHNUNG = single({
  id: 'wk-zv-bruchdehnung',
  no: 301,
  level: 3,
  fact: 'zv-bruchdehnung',
  part: 'kennwerte',
  title: 'Bruchdehnung ablesen',
  prompt: T`Die σ-ε-Kurve zeigt die Gesamtdehnung unter Last. Wo liest man in ihr die Bruchdehnung $A$ ab?`,
  correct: { id: 'r', text: 'Wo eine Parallele zur Hookeschen Geraden durch den Bruchpunkt die ε-Achse trifft' },
  wrong: [
    { id: 'f1', text: 'Senkrecht unter dem Bruchpunkt auf der ε-Achse, ohne etwas abzuziehen', misconception: 'wk-mis-zv-gesamt-bleibend', why: why(T`Unter dem Bruchpunkt steht die Gesamtdehnung $A_t$ mit dem elastischen Anteil. Die Bruchdehnung $A$ ist aber bleibend: Was federt beim Bruch zurück?`, T`Senkrecht darunter steht $A_t$, nicht $A$.`) },
    { id: 'f2', text: T`Senkrecht unter dem Maximum $R_m$, wo die Einschnürung beginnt, auf der ε-Achse`, misconception: 'wk-mis-zv-ag-a' },
    { id: 'f3', text: 'Auf der verlängerten Hookeschen Geraden in der Höhe der Bruchspannung', misconception: 'wk-mis-zv-hooke-ueberall', why: why('Die Hookesche Gerade beschreibt nur den elastischen Anfang. Die Probe hat sich bis zum Bruch weit darüber hinaus bleibend gedehnt.', 'Die Gerade beschreibt nur den elastischen Anfang.') },
    { id: 'f4', text: 'Senkrecht unter dem Bruchpunkt, nachdem man von dort noch 0,2 % Dehnung abgezogen hat', misconception: 'wk-mis-zv-rp-gesamt', why: why(T`Die 0,2 % gehören zur Dehngrenze $R_{p0,2}$, nicht zur Bruchdehnung. Wie groß der elastische Anteil beim Bruch ist, hängt von der Bruchspannung und dem E-Modul ab.`, T`Die 0,2 % gehören zu $R_{p0,2}$.`) },
  ],
  hint: T`$A$ ist eine bleibende Dehnung. Welcher Teil der Dehnung geht beim Bruch zurück, und wie verläuft dieses Zurückfedern im Diagramm?`,
  explanation: {
    detailed: T`Beim Bruch federt der elastische Anteil zurück, parallel zur Hookeschen Geraden (Rückfederungsgerade). Wo sie die ε-Achse trifft, liegt die bleibende Bruchdehnung $A$. Senkrecht unter dem Bruchpunkt stünde die Gesamtdehnung $A_t = A + \frac{\sigma_\text{Bruch}}{E}$. Maßstäblich liegen beide fast übereinander, weil der elastische Anteil klein ist.`,
    short: 'Rückfederungsgerade parallel zur Hookeschen Geraden vom Bruchpunkt zur ε-Achse.',
  },
  cards: KURVE_KARTE,
  ref: KAPITEL,
})

const FESTIGKEIT = multiAt(3)({
  id: 'wk-zv-festigkeit',
  no: 302,
  fact: 'zv-festigkeit',
  part: 'kennwerte',
  title: 'Was heißt Festigkeit?',
  prompt: 'Welche Aussagen über Festigkeitswerte aus dem Zugversuch stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    T`Streckgrenze und Zugfestigkeit $R_m$ sind beide Festigkeitswerte.`,
    'Ein Bauteil kann versagen, ohne zu brechen: durch bleibende Verformung.',
    'Der E-Modul sagt, wie steif ein Werkstoff ist, nicht wie fest.',
  ],
  wrong: [
    { id: 'f1', text: 'Festigkeit meint nur die Spannung, bei der ein Bauteil bricht.', misconception: 'wk-mis-zv-festigkeit-bruch', why: why('Überlege, ob ein Bauteil, das sich unter Last bleibend verbogen oder gelängt hat, seine Aufgabe noch erfüllt.', 'Erfüllt ein bleibend verformtes Bauteil noch seine Aufgabe?') },
    { id: 'f2', text: T`$R_m$ ist die Spannung, bei der die Probe bricht.`, misconception: 'wk-mis-zv-rm-bruch' },
    { id: 'f3', text: 'Ein großer E-Modul bedeutet eine hohe Festigkeit.', misconception: 'wk-mis-zv-e-festigkeit', why: why('Der E-Modul ist eine Steigung: wie viel Spannung zu einer kleinen elastischen Dehnung gehört. Wie viel Spannung ein Werkstoff aushält, ist eine andere Frage.', 'Der E-Modul ist eine Steigung, keine ertragene Spannung.') },
    { id: 'f4', text: 'Härte und Festigkeit sind zwei Namen für dieselbe Eigenschaft.', misconception: 'wk-mis-zv-haerte' },
  ],
  hint: 'Wann versagt ein Bauteil? Und was beschreibt die Steigung der Hookeschen Geraden?',
  explanation: {
    detailed: T`Festigkeit ist die höchste Spannung, die ein Werkstoff aushält, ohne zu versagen. Versagen heißt Bruch oder bleibende Verformung; deshalb sind Streckgrenze und $R_m$ beide Festigkeitswerte. Der E-Modul ist die Steigung der Hookeschen Geraden, ein Maß für die Steifigkeit. Härte ist der Widerstand gegen das Eindringen eines härteren Körpers.`,
    short: 'Festigkeit: Streckgrenze und Zugfestigkeit; der E-Modul misst die Steifigkeit.',
  },
  cards: KURVE_KARTE,
  ref: KAPITEL,
})

const UEBERLAST = single({
  id: 'wk-zv-ueberlast',
  no: 303,
  level: 3,
  fact: 'zv-ueberlast',
  part: 'hooke',
  title: 'Über die Streckgrenze belastet',
  prompt: T`Ein Stab mit ausgeprägter Streckgrenze wird mit einer Spannung zwischen $R_{eH}$ und $R_m$ belastet und danach ganz entlastet. Was gilt danach?`,
  correct: { id: 'r', text: 'Er ist bleibend länger; nur sein elastischer Anteil ist zurückgegangen' },
  wrong: [
    { id: 'f1', text: 'Er hat wieder seine alte Länge, weil er sich nicht eingeschnürt hat', misconception: 'wk-mis-zv-bleibend-einschnuerung', why: why(T`Die Spannung lag über $R_{eH}$. Wo beginnt in der Kurve die Verformung, die nicht mehr zurückgeht: an der Streckgrenze oder an der Einschnürung?`, 'Lag die Spannung über der Streckgrenze?') },
    { id: 'f2', text: 'Er ist bleibend um die ganze Dehnung länger, die er unter der Last zuletzt hatte', misconception: 'wk-mis-zv-elastisch-bleibt', why: why('Ein Teil der Dehnung unter Last ist elastisch. Was geschieht mit diesem Teil beim Entlasten, und wie verläuft das Entlasten im Diagramm?', 'Was geschieht mit dem elastischen Teil beim Entlasten?') },
    { id: 'f3', text: T`Er hat sich eingeschnürt, weil die Spannung über $R_{eH}$ lag`, misconception: 'wk-mis-zv-einschnuerung-re' },
    { id: 'f4', text: T`Seine Längenänderung folgt aus $\sigma = E \cdot \varepsilon$ mit der Spannung unter Last`, misconception: 'wk-mis-zv-hooke-ueberall', why: why(T`$\sigma = E \cdot \varepsilon$ beschreibt nur die Gerade am Anfang. Über der Streckgrenze kommt eine Dehnung dazu, die diese Gleichung nicht kennt.`, 'Über der Streckgrenze reicht die Gerade nicht mehr.') },
  ],
  hint: 'Zeichne den Weg im σ-ε-Diagramm: hinauf über die Streckgrenze, dann zurück. Wie verläuft das Zurück?',
  explanation: {
    detailed: T`Über $R_{eH}$ verformt sich der Stab bleibend, aber noch gleichmäßig; einschnüren würde er sich erst ab $R_m$. Beim Entlasten geht er parallel zur Hookeschen Geraden zurück: Der elastische Anteil $\frac{\sigma}{E}$ federt zurück, der Rest bleibt als bleibende Verlängerung.`,
    short: 'Rückfederung parallel zur Geraden: elastischer Teil zurück, der Rest bleibt.',
  },
  cards: HOOKE_KARTE,
  ref: KAPITEL,
})

const STELLEN = match({
  id: 'wk-zv-stellen',
  no: 304,
  level: 3,
  fact: 'zv-stellen',
  part: 'kennwerte',
  title: 'Stellen der Kurve',
  prompt: 'Ordne jeder Stelle einer Kurve mit ausgeprägter Streckgrenze zu, was dort geschieht.',
  pairs: [
    { id: 'reh', left: T`$R_{eH}$`, right: 'Ende der Geraden, ab hier bleibende Verformung' },
    { id: 'rel', left: T`$R_{eL}$`, right: 'Fließen bei fast gleicher Spannung' },
    { id: 'rm', left: T`$R_m$`, right: 'höchste Nennspannung, ab hier Einschnürung' },
    { id: 'bruch', left: 'Ende der Kurve', right: 'Bruch, die Nennspannung ist schon gefallen' },
    { id: 'parallele', left: 'Parallele zur Geraden vom Bruchpunkt', right: T`trifft die ε-Achse bei der Bruchdehnung $A$` },
  ],
  traps: [
    { pair: 'rm', right: 'Bruch, die Nennspannung ist schon gefallen', misconception: 'wk-mis-zv-rm-bruch' },
    { pair: 'reh', right: 'höchste Nennspannung, ab hier Einschnürung', misconception: 'wk-mis-zv-einschnuerung-re' },
    { pair: 'rel', right: 'Ende der Geraden, ab hier bleibende Verformung', misconception: 'wk-mis-zv-rel-ueber' },
  ],
  hint: 'Geh die Kurve von links nach rechts durch: Spitze, Fließen, Maximum, Ende.',
  explanation: {
    detailed: T`$R_{eH}$ ist die Spitze am Ende der Geraden, dort beginnt die bleibende Verformung. Danach fließt die Probe bei $R_{eL}$. $R_m$ ist das Maximum, ab dort schnürt sie sich ein. Am Ende der Kurve bricht sie bei schon gefallener Nennspannung; die Parallele zur Geraden vom Bruchpunkt trifft die ε-Achse bei der bleibenden Bruchdehnung $A$.`,
    short: T`Spitze $R_{eH}$, Fließen bei $R_{eL}$, Maximum $R_m$, Bruch; $A$ über die Rückfederungsgerade.`,
  },
  cards: KURVE_KARTE,
  ref: KAPITEL,
})

const DICKER = single({
  id: 'wk-zv-dicker',
  no: 305,
  level: 3,
  fact: 'zv-dicker',
  part: 'hooke',
  title: 'Doppelter Durchmesser',
  prompt: 'Zwei Rundstäbe aus demselben Werkstoff tragen dieselbe Zugkraft. Stab B hat den doppelten Durchmesser von Stab A. Wie verhält sich die Spannung in B zu der in A?',
  correct: { id: 'r', text: 'Sie ist ein Viertel so groß, weil der Querschnitt mit dem Quadrat wächst' },
  wrong: [
    { id: 'f1', text: 'Sie ist halb so groß, weil der Durchmesser doppelt so groß ist', misconception: 'wk-mis-zv-querschnitt-linear', why: why(T`Die Kraft verteilt sich auf den Querschnitt, nicht auf den Durchmesser. Wie hängt die Kreisfläche $\frac{\pi d^2}{4}$ vom Durchmesser ab?`, 'Wie hängt die Kreisfläche vom Durchmesser ab?') },
    { id: 'f2', text: 'Sie ist gleich groß, weil beide dieselbe Kraft tragen', misconception: 'wk-mis-zv-spannung-kraft' },
    { id: 'f3', text: 'Sie ist viermal so groß, weil der Querschnitt von B auch viermal so groß ist', misconception: 'wk-mis-zv-spannung-mal', why: why(T`In $\sigma = \frac{F}{S_0}$ steht der Querschnitt im Nenner. Wird er größer, was geschieht dann mit dem Bruch?`, 'Der Querschnitt steht im Nenner.') },
    { id: 'f4', text: 'Das hängt vom E-Modul ab, und der ist bei dickeren Stäben größer als bei dünnen', misconception: 'wk-mis-zv-kraftkurve', why: why('Der E-Modul ist ein Kennwert des Werkstoffs; beide Stäbe sind aus demselben Werkstoff. Außerdem braucht man für die Spannung nur Kraft und Querschnitt.', 'Der E-Modul gehört zum Werkstoff, nicht zur Größe des Stabs.') },
  ],
  hint: T`$\sigma = \frac{F}{S_0}$ mit $S_0 = \frac{\pi d^2}{4}$. Was passiert mit $S_0$, wenn sich $d$ verdoppelt?`,
  explanation: {
    detailed: T`$S_0 = \frac{\pi d^2}{4}$: Bei doppeltem Durchmesser wird der Querschnitt $2^2 = 4$-mal so groß. Die gleiche Kraft verteilt sich auf viermal so viel Fläche, die Spannung $\sigma = \frac{F}{S_0}$ ist also nur ein Viertel so groß.`,
    short: T`Doppeltes $d$, vierfaches $S_0$, ein Viertel der Spannung.`,
  },
  cards: HOOKE_KARTE,
  ref: KAPITEL,
})

const DEHNUNGEN_ORDNEN = order({
  id: 'wk-zv-dehnungen-ordnen',
  no: 306,
  level: 3,
  fact: 'zv-dehnungen-ordnen',
  part: 'kennwerte',
  title: 'Dehnungen der Kurve',
  prompt: 'Bring die Dehnungen einer Probe mit ausgeprägter Streckgrenze nach ihrer Größe in die richtige Reihenfolge.',
  items: [
    { id: 'reh', text: T`elastische Dehnung bei $R_{eH}$` },
    { id: 'ag', text: T`Gleichmaßdehnung $A_g$ (bleibend, bei $R_m$)` },
    { id: 'a', text: T`Bruchdehnung $A$ (bleibend)` },
    { id: 'at', text: T`Gesamtdehnung beim Bruch $A_t$` },
  ],
  first: 'am kleinsten',
  last: 'am größten',
  traps: [
    { kind: 'swap', before: 'a', after: 'ag', misconception: 'wk-mis-zv-ag-a' },
    { kind: 'swap', before: 'at', after: 'a', misconception: 'wk-mis-zv-gesamt-bleibend' },
  ],
  hint: 'Wo auf der Kurve gehört jede Dehnung hin? Welche enthalten den elastischen Anteil?',
  explanation: {
    detailed: T`Die elastische Dehnung bei $R_{eH}$ beträgt nur Zehntelprozent. $A_g$ ist die bleibende Dehnung am Maximum, $A$ die bleibende Dehnung beim Bruch, nach der Einschnürung, also größer. $A_t = A + \frac{\sigma_\text{Bruch}}{E}$ enthält zusätzlich den elastischen Anteil, der beim Bruch zurückfedert.`,
    short: T`Elastisch bei $R_{eH}$ < $A_g$ < $A$ < $A_t$.`,
  },
  cards: KURVE_KARTE,
  ref: KAPITEL,
})

// Kennwerte aus Messwerten und bleibende Dehnung (Schritt 4a-2a)

const RM_S0 = single({
  id: 'wk-zv-rm-s0',
  no: 307,
  level: 3,
  fact: 'zv-rm-s0',
  part: 'kennwerte',
  title: T`$R_m$ mit $S_0$`,
  prompt: T`Warum teilt man für $R_m$ die Höchstkraft $F_m$ durch $S_0$ und nicht durch den kleinsten Querschnitt $S_u$ an der Bruchstelle?`,
  correct: { id: 'r', text: T`Weil alle Spannungen der Kurve Nennspannungen sind und $F_m$ vor der Einschnürung wirkt` },
  wrong: [
    { id: 'f1', text: T`Durch $S_u$ wäre es richtiger; $S_0$ nimmt man nur, weil sich $S_u$ schlecht messen lässt`, misconception: 'wk-mis-zv-querschnitt-bruch', why: why('Wann wirkt die Höchstkraft: vor oder nach der Einschnürung? Und gab es den kleinsten Querschnitt zu diesem Zeitpunkt schon?', 'Gab es den kleinsten Querschnitt bei der Höchstkraft schon?') },
    { id: 'f2', text: T`Weil die Höchstkraft im Augenblick des Bruchs wirkt, und da ist der Querschnitt noch $S_0$`, misconception: 'wk-mis-zv-rm-bruch', why: why('Prüfe, wo auf der Kurve die Höchstkraft liegt und wo die Probe bricht: Fallen die beiden Stellen zusammen?', 'Liegen Höchstkraft und Bruch an derselben Stelle?') },
    { id: 'f3', text: 'Weil es nur auf die Höchstkraft ankommt; durch welchen Querschnitt man teilt, ist für den Kennwert gleich', misconception: 'wk-mis-zv-spannung-kraft', why: why('Es ist nicht gleich: Durch einen kleineren Querschnitt geteilt, käme eine viel größere Spannung heraus. Eine Spannung hängt von der Fläche ab, auf die man die Kraft bezieht.', 'Eine Spannung hängt von der Fläche ab.') },
    { id: 'f4', text: 'Weil man so eine höhere und damit auf der sicheren Seite liegende Zugfestigkeit erhält', misconception: 'wk-mis-zv-spannung-mal' },
  ],
  hint: 'Wann im Versuch wirkt die Höchstkraft, und wann entsteht der kleinste Querschnitt an der Bruchstelle?',
  explanation: {
    detailed: T`Alle Spannungen der σ-ε-Kurve sind Nennspannungen $\frac{F}{S_0}$; nur so lassen sich Proben und Werkstoffe vergleichen. Die Höchstkraft $F_m$ wirkt außerdem am Ende der gleichmäßigen Dehnung: Da ist die Probe noch überall gleich dick. Die starke Verjüngung bis $S_u$ entsteht erst danach in der Einschnürung. $\frac{F_m}{S_u}$ wäre deshalb keine Zugfestigkeit.`,
    short: T`Nennspannung mit $S_0$; $F_m$ wirkt vor der Einschnürung.`,
  },
  cards: MESSWERTE_KARTE,
  ref: KAPITEL,
})

const A_Z_AUSSAGEN = multiAt(3)({
  id: 'wk-zv-a-z-aussagen',
  no: 308,
  fact: 'zv-a-z-aussagen',
  part: 'kennwerte',
  title: 'Bruchdehnung und Brucheinschnürung',
  prompt: T`Welche Aussagen zu Bruchdehnung $A$ und Brucheinschnürung $Z$ stimmen? Wähle alle richtigen Aussagen.`,
  correct: ['Beide lassen sich an der gebrochenen, entlasteten Probe messen.', T`$A$ bezieht die bleibende Verlängerung auf die Messlänge $L_0$.`, T`Ein großes $Z$ spricht für einen zähen Werkstoff.`],
  wrong: [
    { id: 'f1', text: T`$Z$ bezieht die Abnahme des Querschnitts auf den Querschnitt $S_u$ nach dem Bruch.`, misconception: 'wk-mis-zv-z-su', why: why(T`Prüfe am Grenzfall: Schnürt sich eine Probe sehr stark ein, wird $S_u$ winzig. Was käme mit $S_u$ im Nenner heraus, und kann mehr als der ganze Querschnitt verschwinden?`, T`Grenzfall: Mit $S_u$ im Nenner könnte $Z$ über 100 % liegen.`) },
    { id: 'f2', text: T`$A$ liest man an der Stelle der Höchstkraft ab.`, misconception: 'wk-mis-zv-ag-a' },
    { id: 'f3', text: T`Ein großes $Z$ spricht für einen spröden Werkstoff.`, misconception: 'wk-mis-zv-z-sproede', why: why('Wie verhält sich ein spröder Werkstoff vor dem Bruch: Verformt er sich stark oder kaum? Was hieße das für den Querschnitt an der Bruchstelle?', 'Verformt sich ein spröder Werkstoff vor dem Bruch stark?') },
    { id: 'f4', text: T`$Z$ ist die Abnahme des Durchmessers in Millimetern.`, misconception: 'wk-mis-zv-z-durchmesser' },
  ],
  hint: 'Wo und wann misst man die beiden Werte, worauf bezieht man sie, und was heißt eine starke Einschnürung?',
  explanation: {
    detailed: T`$A$ und $Z$ misst man nach dem Versuch an den aneinandergelegten Bruchstücken; die Probe ist dann entlastet, beide Werte sind bleibend. $A = \frac{L_u - L_0}{L_0}$ bezieht die Verlängerung auf die Messlänge vor dem Versuch, $Z = \frac{S_0 - S_u}{S_0}$ die Abnahme der Fläche auf den Querschnitt vor dem Versuch. Ein großes $Z$ heißt viel Verformung vor dem Bruch: zäh.`,
    short: T`Beide bleibend, bezogen auf $L_0$ bzw. $S_0$; großes $Z$ heißt zäh.`,
  },
  cards: MESSWERTE_KARTE,
  ref: 'Ergänzung',
})

const RUECKFEDERUNG_AL = single({
  id: 'wk-zv-rueckfederung-al',
  no: 309,
  level: 3,
  fact: 'zv-rueckfederung-al',
  part: 'kennwerte',
  title: 'Rückfederung von Stahl und Aluminium',
  prompt: T`Ein Blech aus Stahl ($E = ${E_MODULI.stahl}\,\mathrm{GPa}$) und eines aus einer Aluminiumlegierung ($E = ${E_MODULI.aluminium}\,\mathrm{GPa}$) werden bei derselben Spannung über ihre Streckgrenze hinaus gezogen und dann entlastet. Was gilt für die Rückfederung?`,
  correct: { id: 'r', text: T`Das Aluminiumblech federt ${TIMES} so stark zurück, weil $\frac{\sigma}{E}$ ${TIMES} so groß ist` },
  wrong: [
    { id: 'f1', text: `Das Stahlblech federt ${TIMES} so stark zurück, weil sein E-Modul ${TIMES} so groß ist wie der von Aluminium`, misconception: 'wk-mis-zv-e-dehnung', why: why(T`Zurück federt der elastische Anteil $\frac{\sigma}{E}$. Steht der E-Modul darin im Zähler oder im Nenner, und was folgt daraus bei gleicher Spannung?`, T`Steht $E$ in $\frac{\sigma}{E}$ oben oder unten?`) },
    { id: 'f2', text: 'Beide federn gleich stark zurück, weil die Spannung in beiden Blechen gleich ist', misconception: 'wk-mis-zv-spannung-dehnung' },
    { id: 'f3', text: 'Keines federt zurück, weil über der Streckgrenze die ganze Dehnung bleibt', misconception: 'wk-mis-zv-elastisch-bleibt' },
    { id: 'f4', text: 'Das Aluminiumblech federt stärker zurück, weil es weniger fest ist als Stahl', misconception: 'wk-mis-zv-e-festigkeit' },
  ],
  hint: T`Zurück federt der elastische Anteil $\frac{\sigma}{E}$. Vergleiche ihn bei gleicher Spannung für beide E-Moduln.`,
  explanation: {
    detailed: T`Beim Entlasten federt der elastische Anteil $\varepsilon_\text{el} = \frac{\sigma}{E}$ zurück. Bei gleicher Spannung ist er beim kleineren E-Modul größer, hier um den Faktor $\frac{${E_MODULI.stahl}}{${E_MODULI.aluminium}} = ${E_RATIO}$. Darum muss man Aluminium beim Umformen weiter ziehen oder stärker überbiegen als Stahl, damit am Ende dieselbe bleibende Form herauskommt.`,
    short: T`Rückfederung $\frac{\sigma}{E}$: bei Aluminium ${E_RATIO}-mal so viel.`,
  },
  cards: BLEIBEND_KARTE,
  ref: 'Ergänzung',
})

// ================================================================ Kennwerte aus der Kurve ablesen (Schritt 4a-2b)

const E_STEIGUNG = single({
  id: 'wk-zv-e-steigung',
  no: 110,
  level: 1,
  fact: 'zv-e-steigung',
  part: 'kennwerte',
  title: 'E-Modul in der Kurve',
  prompt: 'Woran erkennt man in der σ-ε-Kurve den E-Modul?',
  correct: { id: 'r', text: 'An der Steigung der Hookeschen Geraden am Anfang' },
  wrong: [
    { id: 'f1', text: 'An der Höhe des höchsten Punkts der Kurve', misconception: 'wk-mis-zv-e-festigkeit', why: why('Die Höhe des höchsten Punkts ist die Zugfestigkeit, ein Festigkeitswert. Der E-Modul beschreibt etwas anderes: wie viel Spannung zu einer kleinen elastischen Dehnung gehört.', 'Der höchste Punkt gibt einen Festigkeitswert.') },
    { id: 'f2', text: 'An der Spannung, bei der die Hookesche Gerade endet', misconception: 'wk-mis-zv-e-festigkeit', why: why('Wo die Gerade endet, liest man die Streckgrenze ab, ebenfalls einen Festigkeitswert. Zwei Werkstoffe mit gleicher Streckgrenze können ganz verschieden steif sein.', 'Das Ende der Geraden gibt die Streckgrenze.') },
    { id: 'f3', text: 'An der Dehnung, bei der die Probe bricht', misconception: 'wk-mis-zv-e-zaeh', why: why('Die Dehnung beim Bruch ist fast ganz bleibend; sie sagt, wie weit sich ein Werkstoff verformen lässt. Der E-Modul gehört zu einem ganz anderen Teil der Kurve.', 'Die Dehnung beim Bruch zeigt die Verformbarkeit.') },
    { id: 'f4', text: 'An der Fläche unter der ganzen Kurve bis zum Bruch', misconception: 'wk-mis-zv-e-zaeh', why: why('Die Fläche unter der Kurve zeigt, wie viel Energie der Werkstoff bis zum Bruch aufnimmt, also wie zäh er ist. Der E-Modul ist keine Fläche.', 'Die Fläche unter der Kurve zeigt die Zähigkeit.') },
  ],
  hint: T`Der E-Modul verbindet Spannung und Dehnung im elastischen Bereich: $\sigma = E \cdot \varepsilon$. Wie sieht so ein Zusammenhang im Diagramm aus?`,
  explanation: {
    detailed: T`Auf der Hookeschen Geraden gilt $\sigma = E \cdot \varepsilon$: Der E-Modul ist ihre Steigung. Eine steile Gerade heißt großer E-Modul, der Werkstoff ist steif. Festigkeit (Streckgrenze, $R_m$) und Verformbarkeit (Bruchdehnung) liest man an anderen Stellen ab.`,
    short: 'E-Modul: Steigung der Hookeschen Geraden.',
  },
  cards: ABLESEN_KARTE,
  ref: KAPITEL,
})

const ANFANG_GEDEHNT = single({
  id: 'wk-zv-anfang-gedehnt',
  no: 111,
  level: 1,
  fact: 'zv-anfang-gedehnt',
  part: 'kennwerte',
  title: 'Anfang der Kurve gedehnt',
  prompt: 'Warum zeigt man den Anfang der σ-ε-Kurve oft noch einmal gedehnt, in einer Lupe oder einem eigenen Bild?',
  correct: { id: 'r', text: 'Weil die elastische Dehnung nur Zehntelprozent beträgt: Die Gerade stünde sonst fast senkrecht' },
  wrong: [
    { id: 'f1', text: 'Weil am Anfang die höchste Nennspannung des ganzen Versuchs auftritt und genau ablesbar sein muss', misconception: 'wk-mis-zv-rm-re', why: why('Die höchste Nennspannung liegt am Maximum, nach der Verfestigung, weit rechts in der Kurve. Was ist am Anfang so klein, dass man es kaum sieht?', 'Die höchste Nennspannung liegt weit rechts.') },
    { id: 'f2', text: 'Weil sich die Probe schon am Anfang einschnürt und die Kurve dort besonders schnell fällt', misconception: 'wk-mis-zv-einschnuerung-re', why: why('Die Einschnürung beginnt erst am Maximum der Kurve, lange nach dem Anfang; vorher fällt die Kurve nicht.', 'Die Einschnürung beginnt erst am Maximum.') },
    { id: 'f3', text: 'Weil die Dehnung am Anfang nach dem Entlasten bleibt und man sie deshalb genau messen muss', misconception: 'wk-mis-zv-elastisch-bleibt', why: why('Am Anfang verformt sich die Probe elastisch: Diese Dehnung geht beim Entlasten ganz zurück. Wichtig ist hier, wie groß sie im Vergleich zum Rest der Kurve ist.', 'Am Anfang geht die Dehnung beim Entlasten zurück.') },
    { id: 'f4', text: 'Weil die Spannung am Anfang am schnellsten steigt und so zeigt, wie fest der Werkstoff ist', misconception: 'wk-mis-zv-e-festigkeit', why: why('Wie schnell die Spannung am Anfang steigt, zeigt die Steifigkeit, nicht die Festigkeit. Der Grund für das gedehnte Bild ist ein anderer: Wie lang ist die Gerade im Vergleich zur ganzen Kurve?', 'Der steile Anstieg zeigt die Steifigkeit.') },
  ],
  hint: 'Vergleiche die Dehnung an der Streckgrenze mit der Bruchdehnung. Wie viel Platz bekäme die Gerade im Maßstab der ganzen Kurve?',
  explanation: {
    detailed: 'Die elastische Dehnung bis zur Streckgrenze beträgt nur Zehntelprozent, die Bruchdehnung dagegen viele Prozent. Im Maßstab der ganzen Kurve steht die Hookesche Gerade deshalb fast senkrecht, und Streckgrenzen oder den E-Modul könnte man dort nicht genau ablesen. Ein gedehnter Ausschnitt des Anfangs macht sie sichtbar.',
    short: 'Die elastische Dehnung ist winzig: Gedehnt sieht man Gerade und Streckgrenze.',
  },
  cards: ABLESEN_KARTE,
  ref: KAPITEL,
})

const SIGMA_ACHSE = single({
  id: 'wk-zv-sigma-achse',
  no: 112,
  level: 1,
  fact: 'zv-sigma-achse',
  part: 'kennwerte',
  title: 'Senkrechte Achse',
  prompt: 'Was liest man in der σ-ε-Kurve an der senkrechten Achse ab?',
  correct: { id: 'r', text: T`Nennspannungen wie $R_{eH}$ und $R_m$ in $\mathrm{N/mm^2}$, bezogen auf $S_0$` },
  wrong: [
    { id: 'f1', text: T`Dehnungen wie $A_g$ und $A$ in Prozent, bezogen auf $L_0$`, misconception: 'wk-mis-zv-spannung-dehnung', why: why('Die Dehnungen stehen auf der anderen Achse. Prüfe am Namen: Die σ-ε-Kurve trägt das erste Zeichen über dem zweiten auf.', 'σ über ε: Was steht senkrecht?') },
    { id: 'f2', text: 'Kräfte in Newton, so wie die Kraftmesszelle sie misst', misconception: 'wk-mis-zv-spannung-kraft' },
    { id: 'f3', text: T`Den E-Modul in $\mathrm{GPa}$, für jeden Punkt der Kurve`, misconception: 'wk-mis-zv-e-festigkeit', why: why('Der E-Modul ist keine Größe, die sich entlang der Kurve ändert; er gehört zum elastischen Anfang. An der senkrechten Achse steht eine Größe, die für jeden Punkt der Kurve einen eigenen Wert hat.', 'Der E-Modul ändert sich nicht entlang der Kurve.') },
    { id: 'f4', text: T`Spannungen in $\mathrm{N/mm^2}$, bezogen auf den Querschnitt $S_u$ nach dem Bruch`, misconception: 'wk-mis-zv-querschnitt-bruch', why: why('Den Querschnitt nach dem Bruch kennt man erst am Ende des Versuchs. Die Kurve wird aber schon während des Ziehens aufgezeichnet; worauf kann sie dann jede Kraft beziehen?', 'Den Querschnitt nach dem Bruch kennt man erst am Ende.') },
  ],
  hint: 'Wofür stehen die beiden Zeichen im Namen σ-ε-Kurve, und welches wird nach oben aufgetragen?',
  explanation: {
    detailed: T`Die σ-ε-Kurve trägt die Nennspannung $\sigma = \frac{F}{S_0}$ senkrecht über der Dehnung $\varepsilon$ auf. Senkrecht liest man deshalb Spannungen ab, z. B. $R_{eH}$, $R_{p0,2}$ und $R_m$ in $\mathrm{N/mm^2}$; waagrecht Dehnungen wie $A_g$ und $A$ in Prozent. Den E-Modul gibt die Steigung der Hookeschen Geraden.`,
    short: T`Senkrecht Spannungen in $\mathrm{N/mm^2}$, waagrecht Dehnungen in %.`,
  },
  cards: ABLESEN_KARTE,
  ref: KAPITEL,
})

const AG_LAGE = single({
  id: 'wk-zv-ag-lage',
  no: 210,
  level: 2,
  fact: 'zv-ag-lage',
  part: 'kennwerte',
  title: 'Gleichmaßdehnung ablesen',
  prompt: T`Wo liegt die Gleichmaßdehnung $A_g$ auf der ε-Achse der σ-ε-Kurve?`,
  correct: { id: 'r', text: 'Etwas links unter dem Maximum, wo die Parallele zur Hookeschen Geraden die Achse trifft' },
  wrong: [
    { id: 'f1', text: 'Genau senkrecht unter dem Maximum, denn dort ist die Kurve am höchsten und waagrecht', misconception: 'wk-mis-zv-gesamt-bleibend', why: why('Senkrecht unter dem Maximum steht die Dehnung unter Last, mit dem elastischen Anteil. Was geschieht mit diesem Anteil, wenn man die Probe dort entlastet?', 'Unter Last ist der elastische Anteil noch dabei.') },
    { id: 'f2', text: 'Senkrecht unter dem Ende der Kurve, denn bis zum Bruch dehnt sich die Probe überall gleichmäßig', misconception: 'wk-mis-zv-ag-a', why: why('Vor dem Bruch schnürt sich die Probe an einer Stelle ein; dort dehnt sie sich viel stärker als anderswo. Gleichmäßig ist die Dehnung nur bis zum Beginn der Einschnürung.', 'Vor dem Bruch schnürt sich die Probe ein.') },
    { id: 'f3', text: 'Am Ende des Lüdersbereichs, wo die Spannung nach dem Fließen wieder zu steigen beginnt', misconception: 'wk-mis-zv-ag-lueders', why: why('Nach dem Lüdersbereich dehnt sich die Probe weiter über die ganze Messlänge und wird dabei fester. Wo hört diese gleichmäßige Dehnung auf?', 'Nach dem Lüdersbereich geht die gleichmäßige Dehnung weiter.') },
    { id: 'f4', text: 'Im Ursprung, weil die Probe beim Entlasten auf der Kurve ganz zurückläuft', misconception: 'wk-mis-zv-entlastung-kurve', why: why('Hinter der Streckgrenze läuft die Entlastung nicht auf der Kurve zurück, sondern auf einer Geraden, so steil wie die Hookesche Gerade. Wo endet sie?', 'Entlastet wird auf einer Geraden, nicht auf der Kurve.') },
  ],
  hint: T`$A_g$ ist eine bleibende Dehnung. An welcher Stelle der Kurve endet die gleichmäßige Dehnung, und wie verläuft von dort die Entlastung?`,
  explanation: {
    detailed: T`Die gleichmäßige Dehnung endet am Maximum $R_m$; danach schnürt sich die Probe ein. $A_g$ ist bleibend: Man geht vom Maximum parallel zur Hookeschen Geraden zur ε-Achse. Weil diese Gerade maßstäblich fast senkrecht steht, liegt $A_g$ nur um den elastischen Anteil $\frac{R_m}{E}$ links unter dem Maximum.`,
    short: T`$A_g$: Fuß der Parallele vom Maximum, wenig links darunter.`,
  },
  cards: ABLESEN_KARTE,
  ref: KAPITEL,
})

const E_BESTIMMEN = single({
  id: 'wk-zv-e-bestimmen',
  no: 211,
  level: 2,
  fact: 'zv-e-bestimmen',
  part: 'kennwerte',
  title: 'E-Modul bestimmen',
  prompt: 'Wie bestimmt man den E-Modul aus einer σ-ε-Kurve?',
  correct: { id: 'r', text: 'Einen Punkt der Hookeschen Geraden ablesen und σ durch ε teilen, ε als Zahl ohne Prozent' },
  wrong: [
    { id: 'f1', text: T`$R_{p0,2}$ ablesen und durch $0{,}2\,\%$ teilen, weil dort die Gerade in die Kurve übergeht`, misconception: 'wk-mis-zv-e-aus-rp', why: why(T`Die 0,2 % in $R_{p0,2}$ sind eine bleibende Dehnung. Gehört zu dieser Stelle unter Last wirklich nur eine Dehnung von $0{,}2\,\%$, und ist das Verhältnis von Spannung und Dehnung dort noch das des elastischen Bereichs?`, 'Die 0,2 % sind bleibend, nicht die ganze Dehnung an dieser Stelle.') },
    { id: 'f2', text: T`$R_m$ ablesen und durch die Gleichmaßdehnung $A_g$ teilen, weil beide zum Maximum gehören`, misconception: 'wk-mis-zv-hooke-ueberall', why: why('Am Maximum hat sich die Probe längst bleibend verformt; Spannung und Dehnung wachsen dort nicht mehr im gleichen Verhältnis wie am Anfang.', 'Am Maximum ist die Verformung längst bleibend.') },
    { id: 'f3', text: 'Einen Punkt der Hookeschen Geraden ablesen und σ durch die Dehnung in Prozent teilen', misconception: 'wk-mis-zv-e-prozent', why: why(T`Prüfe es an Stahl ($E = ${E_MODULI.stahl}\,\mathrm{GPa}$): Bei $\varepsilon = 0{,}1\,\%$ liest man auf der Geraden $\sigma = ${E_MODULI.stahl}\,\mathrm{N/mm^2}$ ab. Kommt mit $0{,}1$ im Nenner der E-Modul der Tabelle heraus?`, 'Prüfe es an Stahl mit einem Punkt der Geraden.') },
    { id: 'f4', text: 'Die Zugfestigkeit ablesen: Sie ist zugleich der E-Modul, nur in anderer Einheit', misconception: 'wk-mis-zv-e-festigkeit', why: why(T`Die Zugfestigkeit ist ein Festigkeitswert in $\mathrm{N/mm^2}$. Der E-Modul beschreibt etwas anderes: wie steif der Werkstoff im elastischen Bereich ist.`, 'Die Zugfestigkeit ist ein Festigkeitswert.') },
  ],
  hint: T`Auf der Hookeschen Geraden gilt $\sigma = E \cdot \varepsilon$. Wo in der Kurve gilt das, und in welcher Form muss $\varepsilon$ dabei stehen?`,
  explanation: {
    detailed: T`Auf der Hookeschen Geraden gilt $\sigma = E \cdot \varepsilon$, also $E = \frac{\sigma}{\varepsilon}$ für jeden ihrer Punkte. Die Dehnung steht dabei als Zahl: $0{,}1\,\% = 0{,}001$. Bei Stahl liest man bei $\varepsilon = 0{,}1\,\%$ die Spannung $${E_MODULI.stahl}\,\mathrm{N/mm^2}$ ab: $E = \frac{${E_MODULI.stahl}\,\mathrm{N/mm^2}}{0{,}001} = ${E_MODULI.stahl}\,000\,\mathrm{N/mm^2} = ${E_MODULI.stahl}\,\mathrm{GPa}$. An $R_{p0,2}$ oder $R_m$ hat sich die Probe schon bleibend verformt.`,
    short: T`$E = \frac{\sigma}{\varepsilon}$ an einem Punkt der Geraden, $\varepsilon$ als Zahl.`,
  },
  cards: ABLESEN_KARTE,
  ref: KAPITEL,
})

const GERADE_STEILER = single({
  id: 'wk-zv-gerade-steiler',
  no: 212,
  level: 2,
  fact: 'zv-gerade-steiler',
  part: 'kennwerte',
  title: 'Steilere Gerade',
  prompt: 'Die Hookesche Gerade von Werkstoff P steigt steiler an als die von Werkstoff Q. Was folgt daraus?',
  correct: { id: 'r', text: 'P hat den größeren E-Modul und dehnt sich bei gleicher Spannung weniger' },
  wrong: [
    { id: 'f1', text: 'P ist fester und bricht erst bei einer höheren Spannung als Q', misconception: 'wk-mis-zv-e-festigkeit', why: why('Wann ein Werkstoff bricht, zeigt die Höhe der Kurve weiter rechts, nicht die Steigung am Anfang. Zwei Werkstoffe mit gleicher Steigung können ganz verschieden fest sein.', 'Die Steigung am Anfang sagt nichts über den Bruch.') },
    { id: 'f2', text: 'P hat den größeren E-Modul und dehnt sich bei gleicher Spannung stärker', misconception: 'wk-mis-zv-e-dehnung', why: why(T`Lies es im Diagramm ab: Geh bei derselben Spannung waagrecht zu beiden Geraden. Welche erreichst du zuerst, also bei der kleineren Dehnung?`, 'Bei gleicher Spannung waagrecht zu beiden Geraden gehen.') },
    { id: 'f3', text: 'P lässt sich weiter dehnen, bevor er bricht, und ist deshalb zäher', misconception: 'wk-mis-zv-e-zaeh' },
    { id: 'f4', text: 'P hält mehr Spannung aus, bevor er sich bleibend verformt', misconception: 'wk-mis-zv-e-festigkeit', why: why('Wo die bleibende Verformung beginnt, zeigt das Ende der Geraden, die Streckgrenze. Eine steile Gerade kann früh oder spät enden.', 'Das Ende der Geraden zeigt die Streckgrenze.') },
  ],
  hint: T`Was bedeutet die Steigung der Hookeschen Geraden? Stelle $\sigma = E \cdot \varepsilon$ nach $\varepsilon$ um.`,
  explanation: {
    detailed: T`Die Steigung der Hookeschen Geraden ist der E-Modul: P ist steifer. Nach $\varepsilon = \frac{\sigma}{E}$ dehnt sich P bei gleicher Spannung weniger. Über Festigkeit und Bruchdehnung sagt die Steigung nichts; sie stehen an anderen Stellen der Kurve.`,
    short: T`Steiler heißt größeres $E$: weniger Dehnung bei gleicher Spannung.`,
  },
  cards: ABLESEN_KARTE,
  ref: KAPITEL,
})

const ANFANG_KENNWERTE = multiAt(3)({
  id: 'wk-zv-anfang-kennwerte',
  no: 310,
  fact: 'zv-anfang-kennwerte',
  part: 'kennwerte',
  title: 'Was im Anfang ablesen?',
  prompt: 'Welche Aussagen zum Ablesen im gedehnten Anfang der σ-ε-Kurve stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Dort liest man den E-Modul als Steigung der Hookeschen Geraden ab.',
    T`Dort liest man $R_{eH}$ und $R_{eL}$ genauer ab als in der ganzen Kurve.`,
    T`Dort zieht man für $R_{p0,2}$ die Parallele durch $0{,}2\,\%$.`,
  ],
  wrong: [
    { id: 'f1', text: T`Dort liest man auch $R_m$ ab, weil die Verfestigung dort beginnt.`, misconception: 'wk-mis-zv-rm-re', why: why('Die Zugfestigkeit liegt am Maximum, nach der ganzen Verfestigung. Der gedehnte Anfang endet kurz hinter der Streckgrenze.', 'Die Zugfestigkeit liegt weit rechts am Maximum.') },
    { id: 'f2', text: T`Dort liest man die Gleichmaßdehnung $A_g$ am Ende des Lüdersbereichs ab.`, misconception: 'wk-mis-zv-ag-lueders' },
    { id: 'f3', text: 'Dort zeigt die Höhe der Geraden, wie fest der Werkstoff ist.', misconception: 'wk-mis-zv-e-festigkeit', why: why('Die Höhe der Geraden wächst einfach mit der Dehnung. Wie fest ein Werkstoff ist, zeigt sich erst dort, wo die Gerade endet, und daran, wie hoch die Kurve später steigt.', 'Die Höhe der Geraden wächst einfach mit der Dehnung.') },
  ],
  hint: 'Was ist so klein, dass man es in der ganzen Kurve kaum sieht? Welche Kennwerte gehören zu diesem Teil?',
  explanation: {
    detailed: T`Der gedehnte Anfang zeigt die Hookesche Gerade und das, was direkt danach geschieht: Dort liest man den E-Modul als Steigung ab, $R_{eH}$ und $R_{eL}$ bzw. $R_{p0,2}$ mit der Parallelen. $R_m$, $A_g$ und $A$ liegen weit rechts und gehören in die ganze Kurve.`,
    short: T`Anfang: $E$, $R_{eH}$, $R_{eL}$, $R_{p0,2}$; ganze Kurve: $R_m$, $A_g$, $A$.`,
  },
  cards: ABLESEN_KARTE,
  ref: KAPITEL,
})

const WO_ABLESEN = match({
  id: 'wk-zv-wo-ablesen',
  no: 311,
  level: 3,
  fact: 'zv-wo-ablesen',
  part: 'kennwerte',
  title: 'Wo im Bild?',
  prompt: 'Ordne jedem Kennwert zu, wo man ihn in der σ-ε-Kurve abliest.',
  pairs: [
    { id: 'rm', left: T`Zugfestigkeit $R_m$`, right: 'Höhe des Maximums an der σ-Achse' },
    { id: 'agt', left: T`Gesamtdehnung $A_{gt}$ am Maximum`, right: 'senkrecht unter dem Maximum auf der ε-Achse' },
    { id: 'ag', left: T`Gleichmaßdehnung $A_g$`, right: 'Fuß der Parallele zur Hookeschen Geraden durch das Maximum' },
    { id: 'e', left: T`E-Modul $E$`, right: 'Steigung der Hookeschen Geraden im gedehnten Anfang' },
    { id: 'rp', left: T`Dehngrenze $R_{p0,2}$`, right: T`Schnitt der Parallele durch $0{,}2\,\%$ mit der Kurve` },
  ],
  traps: [
    { pair: 'ag', right: 'senkrecht unter dem Maximum auf der ε-Achse', misconception: 'wk-mis-zv-gesamt-bleibend', why: why('Die Gleichmaßdehnung ist bleibend. Senkrecht unter dem Maximum steht die Dehnung unter Last. Was ändert sich daran beim Entlasten?', 'Gleichmaßdehnung ist bleibend, senkrecht darunter steht die Dehnung unter Last.') },
    { pair: 'e', right: 'Höhe des Maximums an der σ-Achse', misconception: 'wk-mis-zv-e-festigkeit', why: why('Die Höhe des Maximums ist ein Festigkeitswert. Der E-Modul beschreibt, wie steif der Werkstoff im elastischen Bereich ist.', 'Die Höhe des Maximums ist ein Festigkeitswert.') },
    { pair: 'rm', right: T`Schnitt der Parallele durch $0{,}2\,\%$ mit der Kurve`, misconception: 'wk-mis-zv-rm-re', why: why('Am Schnitt mit der Parallelen durch 0,2 % beginnt die bleibende Verformung, ganz am Anfang der Kurve. Die Zugfestigkeit kommt erst nach der Verfestigung.', 'Die Parallele durch 0,2 % gehört zum Anfang der Kurve.') },
  ],
  hint: 'Welche Werte sind Spannungen, welche Dehnungen? Und welche Dehnungen sind bleibend, welche enthalten den elastischen Anteil?',
  explanation: {
    detailed: T`Spannungen liest man an der σ-Achse ab: $R_m$ als Höhe des Maximums, $R_{p0,2}$ am Schnitt der Parallele durch $0{,}2\,\%$ mit der Kurve. Senkrecht unter dem Maximum steht die Gesamtdehnung $A_{gt}$; die bleibende Gleichmaßdehnung $A_g$ liegt am Fuß der Parallele zur Hookeschen Geraden, um $\frac{R_m}{E}$ weiter links. Der E-Modul ist die Steigung der Geraden.`,
    short: T`$R_m$ und $R_{p0,2}$ an der σ-Achse; $A_{gt}$ senkrecht, $A_g$ über die Parallele; $E$ als Steigung.`,
  },
  cards: ABLESEN_KARTE,
  ref: KAPITEL,
})

const RP_ZU_TIEF = single({
  id: 'wk-zv-rp-zu-tief',
  no: 312,
  level: 3,
  fact: 'zv-rp-zu-tief',
  part: 'kennwerte',
  title: 'Senkrecht über 0,2 %',
  prompt: T`Jemand liest $R_{p0,2}$ an der Kurve senkrecht über $0{,}2\,\%$ ab, statt die Parallele zu ziehen. Wie liegt sein Wert, und warum?`,
  correct: { id: 'r', text: 'Zu tief: Senkrecht über 0,2 % gehört ein Teil der Dehnung noch zum elastischen Anteil' },
  wrong: [
    { id: 'f1', text: 'Genau richtig: Die Kurve zeigt ohnehin nur die bleibende Dehnung der Probe', misconception: 'wk-mis-zv-rp-gesamt', why: why('Die Kurve wird unter Last aufgezeichnet. Ist der elastische Anteil in ihrer Dehnung schon abgezogen, oder steckt er noch darin?', 'Unter Last steckt der elastische Anteil noch in der Dehnung.') },
    { id: 'f2', text: 'Zu hoch: Senkrecht über 0,2 % hat sich die Probe schon stärker verformt als bei der Dehngrenze', misconception: 'wk-mis-zv-rp-gesamt', why: why(T`Vergleiche die Gesamtdehnungen: Zu $R_{p0,2}$ gehören $0{,}2\,\%$ bleibend und dazu der elastische Anteil. Liegt diese Stelle links oder rechts von $0{,}2\,\%$?`, 'Vergleiche die Gesamtdehnung an der Dehngrenze mit 0,2 %.') },
    { id: 'f3', text: 'Mal zu hoch, mal zu tief: Das hängt vom Werkstoff ab und lässt sich nicht allgemein sagen', misconception: 'wk-mis-zv-rp-gesamt', why: why(T`Für jeden Werkstoff gehören zu $R_{p0,2}$ die bleibenden $0{,}2\,\%$ und dazu immer ein elastischer Anteil. Und die Kurve steigt bis dahin stetig an.`, 'Der elastische Anteil kommt immer dazu.') },
    { id: 'f4', text: T`Zu tief, weil die 0,2 % einen Anteil von $R_m$ meinen und nicht die Dehnung`, misconception: 'wk-mis-zv-rp-prozent-rm' },
  ],
  hint: T`Welche Gesamtdehnung gehört zu $R_{p0,2}$: genau $0{,}2\,\%$ oder mehr? Und wie verläuft die Kurve bis dorthin?`,
  explanation: {
    detailed: T`Zu $R_{p0,2}$ gehört die Gesamtdehnung $0{,}2\,\% + \frac{R_{p0,2}}{E}$, also mehr als $0{,}2\,\%$. Weil die Kurve bis dahin steigt, liegt der Punkt senkrecht über $0{,}2\,\%$ tiefer, oft sogar noch auf der Hookeschen Geraden. Die 0,2 % im Namen sind bleibend; deshalb zieht man die Parallele.`,
    short: T`Zu tief: An $R_{p0,2}$ ist die Gesamtdehnung größer als $0{,}2\,\%$.`,
  },
  cards: [...ABLESEN_KARTE, ...DEHNGRENZE_KARTE],
  ref: KAPITEL,
})

export const ZUG_BANK: QuestionBank = {
  course: 'wk-zugversuch',
  questions: [
    SPANNUNG,
    DEHNUNG,
    HOOKE_BEREICH,
    RM,
    ABLAUF_KURVE,
    REH,
    BRUCHEINSCHNUERUNG,
    Z_ZAEH,
    VERHAELTNIS,
    WARUM_SPANNUNG,
    ZWEI_PROBEN,
    E_VERGLEICH,
    LUEDERS,
    NACH_RM,
    RP_BESTIMMEN,
    LU_BLEIBEND,
    KENNWERTE_ZUORDNEN,
    ENTLASTEN,
    BRUCHDEHNUNG,
    FESTIGKEIT,
    UEBERLAST,
    STELLEN,
    DICKER,
    DEHNUNGEN_ORDNEN,
    RM_S0,
    A_Z_AUSSAGEN,
    RUECKFEDERUNG_AL,
    E_STEIGUNG,
    ANFANG_GEDEHNT,
    SIGMA_ACHSE,
    AG_LAGE,
    E_BESTIMMEN,
    GERADE_STEILER,
    ANFANG_KENNWERTE,
    WO_ABLESEN,
    RP_ZU_TIEF,
    // Schritt 4a-2c: 13 je Stufe, davon fünf zu „Maschine und Ablauf“ (bank/zug2.ts)
    ...ZUG_QUESTIONS_4A2C,
    // Schritt 4b-1: je Stufe sechs zu „Proben und Schraubenklassen“ (bank/zug3.ts)
    ...ZUG_QUESTIONS_4B1,
    // Schritt 4b-2: je Stufe sechs zu „Werkstoffe vergleichen“ (bank/zug4.ts)
    ...ZUG_QUESTIONS_4B2,
  ],
  retired: [],
}
