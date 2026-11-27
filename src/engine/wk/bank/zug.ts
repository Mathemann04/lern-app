import type { Explanation, MatchQuestion, MultiChoice, OrderQuestion, QuestionBank, QuestionLevel, SingleChoice } from '../../quiz/types.ts'
import { E_MODULI } from '../materials.ts'

// Wissensfragen im Thema „Zugversuch“ (M5 Schritt 4a-1: sechs je Stufe in den Unterthemen „Spannung, Dehnung und Hooke“ und
// „Kennwerte aus der Kurve“). In eigenen Worten nach docs/WERKSTOFFKUNDE.md, Kapitel 2 Teil 1; Regeln in
// docs/REGELN-WERKSTOFFKUNDE.md. Nummern: Stufe · 100 + laufende Nummer, nie neu vergeben, gelöschte kommen in retired.
// Unterthemen: hooke, kennwerte (dazu kommen maschine, proben, vergleich in 4a-2 und 4b). Die Rechnungen erzeugen
// generators/zugHooke.ts und generators/zugTippen.ts. Zahlen in Fragen kommen aus der Kennwerttabelle, nie von Hand.

const T = String.raw
const KAPITEL = 'Skript Kapitel 2'
const HOOKE_KARTE = ['wk-zv-hooke']
const KURVE_KARTE = ['wk-zv-kurve']
const DEHNGRENZE_KARTE = ['wk-zv-dehngrenze']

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

export const ZUG_BANK: QuestionBank = {
  course: 'wk-zugversuch',
  questions: [SPANNUNG, DEHNUNG, HOOKE_BEREICH, RM, ABLAUF_KURVE, REH, WARUM_SPANNUNG, ZWEI_PROBEN, E_VERGLEICH, LUEDERS, NACH_RM, RP_BESTIMMEN, BRUCHDEHNUNG, FESTIGKEIT, UEBERLAST, STELLEN, DICKER, DEHNUNGEN_ORDNEN],
  retired: [],
}
