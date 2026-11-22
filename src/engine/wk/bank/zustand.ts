import { elementMolarMass } from '../../chem/molarMass.ts'
import type { MatchQuestion, MultiChoice, OrderQuestion, QuestionBank, QuestionLevel, SingleChoice } from '../../quiz/types.ts'
import { ratToNumber } from '../../rational.ts'
import { metalById } from '../materials.ts'
import { phaseSystemById } from '../phaseDiagram.ts'

// Wissensfragen im Thema „Zustandsdiagramme lesen“ (M5 Schritt 2b-1, ergänzt in 2b-2 auf 15 je Stufe). In eigenen Worten
// nach docs/WERKSTOFFKUNDE.md, Kapitel 5 (Phasenregel aus Kapitel 4); Regeln in docs/REGELN-WERKSTOFFKUNDE.md. Nummern:
// Stufe · 100 + laufende Nummer, nie neu vergeben, gelöschte kommen in retired. Unterthemen: begriffe, typen,
// felder-linien, zustand-konode, abkuehlkurven, peritektikum. Die Ableseaufgaben aus dem Diagramm erzeugt
// generators/zustand.ts. Zahlen in Fragen kommen aus den Tabellen der Engine (materials.ts, Molmassen der Chemie,
// Eckwerte der Zweistoffsysteme), nie von Hand.

const T = String.raw
const comma = (x: number, digits: number) => x.toFixed(digits).replace('.', '{,}')
const KAPITEL = 'Skript Kapitel 5'
const EINTEILUNG = 'Skript Kapitel 5, Folien 8, 31 und 32'
const PHASENREGEL = 'Skript Kapitel 4, Folie 4'
const PERITEKTIKUM = 'Skript Kapitel 5, Folien 25 und 26'
const INTERMETALL = 'Skript Kapitel 5, Folien 27 und 28'
const BLATT = 'Aufgabenblatt Kapitel 5'

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })

const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })
const match = (q: Omit<MatchQuestion, 'kind'>): MatchQuestion => ({ ...q, kind: 'match' })
const order = (q: Omit<OrderQuestion, 'kind'>): OrderQuestion => ({ ...q, kind: 'order' })

// ================================================================ Grundlagen

const GUELTIG = single({
  id: 'wk-zd-gueltig',
  no: 101,
  level: 1,
  fact: 'zd-gueltigkeit',
  part: 'begriffe',
  title: 'Wann gilt das Diagramm?',
  prompt: 'Unter welchen Bedingungen gilt ein Zustandsdiagramm?',
  correct: { id: 'r', text: 'Im Gleichgewicht: bei Normaldruck, sehr langsamer Temperaturänderung und ohne Verunreinigungen' },
  wrong: [
    { id: 'f1', text: 'Bei jeder Abkühlgeschwindigkeit, auch beim Abschrecken in Wasser', misconception: 'wk-mis-zd-schnell' },
    {
      id: 'f2',
      text: 'Bei jedem Druck, weil Druck an festen Metallen nichts ändert',
      misconception: 'wk-mis-zd-gueltigkeit',
      why: { detailed: 'Auch der Druck verschiebt Linien und Felder. Ein Diagramm, das bei jedem Druck gilt, gibt es deshalb nicht.', short: 'Der Druck verschiebt Linien und Felder.' },
    },
    {
      id: 'f3',
      text: 'Auch mit Verunreinigungen, solange es weniger als ein Prozent sind',
      misconception: 'wk-mis-zd-gueltigkeit',
      why: { detailed: 'Schon kleine Mengen fremder Stoffe können Schmelztemperaturen und Löslichkeiten verschieben, auch unter einem Prozent.', short: 'Auch kleine Mengen fremder Stoffe verschieben die Linien.' },
    },
    {
      id: 'f4',
      text: 'Nur beim Erwärmen; fürs Abkühlen braucht man ein eigenes Diagramm',
      misconception: 'wk-mis-zd-gueltigkeit',
      why: { detailed: 'Im Gleichgewicht hängt der Zustand nur von Zusammensetzung und Temperatur ab, nicht davon, ob man gerade erwärmt oder abkühlt. Dasselbe Diagramm gilt in beide Richtungen.', short: 'Im Gleichgewicht gilt dasselbe Diagramm beim Erwärmen und beim Abkühlen.' },
    },
  ],
  hint: 'Ein Zustandsdiagramm zeigt den Zustand, der sich einstellt, wenn man der Legierung genug Zeit lässt. Was darf dabei nicht stören?',
  explanation: {
    detailed: 'Ein Zustandsdiagramm zeigt den Gleichgewichtszustand. Es gilt nur bei Normaldruck, bei sehr langsamer Temperaturänderung, ohne Verunreinigungen und ohne äußere Einflüsse wie Spannungen oder Magnetfelder.',
    short: 'Gleichgewicht: Normaldruck, sehr langsam, ohne Verunreinigungen.',
  },
  cards: ['wk-zd-begriffe'],
  ref: KAPITEL,
})

const PHASE = single({
  id: 'wk-zd-phase',
  no: 102,
  level: 1,
  fact: 'zd-phase',
  part: 'begriffe',
  title: 'Phase',
  prompt: 'Was ist eine Phase?',
  correct: { id: 'r', text: 'Ein in sich gleichartiger Bestandteil, etwa eine Schmelze oder ein Mischkristall' },
  wrong: [
    { id: 'f1', text: 'Jedes einzelne Korn im Gefüge, auch wenn alle Körner genau gleich aufgebaut sind', misconception: 'wk-mis-zd-phase-korn' },
    { id: 'f2', text: 'Ein Gefüge aus zwei Kristallarten, die gemeinsam aus der Schmelze entstehen, wie das Eutektikum', misconception: 'wk-mis-zd-eutektikum-phase' },
    { id: 'f3', text: 'Jedes Element der Legierung, also Kupfer und Nickel in CuNi25', misconception: 'wk-mis-zd-phase-element' },
    { id: 'f4', text: 'Ein Zeitabschnitt beim Abkühlen, etwa zwischen zwei Knicken', misconception: 'wk-mis-zd-phase-abschnitt' },
  ],
  hint: 'Denk an Wasser mit Eiswürfeln: Wie viele verschiedene Bestandteile siehst du, egal wie viele Würfel es sind?',
  explanation: {
    detailed: 'Eine Phase ist ein in sich gleichartiger Bestandteil mit überall gleichem Aufbau: eine Schmelze, ein Mischkristall oder eine Kristallart. Viele gleiche Körner sind zusammen eine Phase, und ein Mischkristall aus zwei Elementen ist ebenfalls nur eine.',
    short: 'Gleichartiger Bestandteil, etwa Schmelze oder Mischkristall.',
  },
  cards: ['wk-zd-begriffe'],
  ref: KAPITEL,
})

const BEGRIFFE_ZUORDNEN = match({
  id: 'wk-zd-begriffe-zuordnen',
  no: 103,
  level: 1,
  fact: 'zd-begriffe',
  part: 'begriffe',
  title: 'Begriffe',
  prompt: 'Ordne jedem Begriff zu, was er bedeutet.',
  pairs: [
    { id: 'liquidus', left: 'Liquidus', right: 'darüber ist alles flüssig' },
    { id: 'solidus', left: 'Solidus', right: 'unterste Grenze der Felder mit Schmelze' },
    { id: 'solvus', left: 'Solvus', right: 'Grenze der Löslichkeit im Festen' },
    { id: 'legierung', left: 'Legierung', right: 'Gemisch mehrerer Elemente mit metallischem Charakter' },
    { id: 'phase', left: 'Phase', right: 'in sich gleichartiger Bestandteil' },
    { id: 'konode', left: 'Konode', right: 'Waagrechte durch einen Punkt im Zweiphasenfeld' },
  ],
  traps: [
    { pair: 'liquidus', right: 'unterste Grenze der Felder mit Schmelze', misconception: 'wk-mis-zd-liquidus-solidus' },
    { pair: 'solidus', right: 'darüber ist alles flüssig', misconception: 'wk-mis-zd-liquidus-solidus' },
    { pair: 'solvus', right: 'unterste Grenze der Felder mit Schmelze', misconception: 'wk-mis-zd-solvus-solidus' },
  ],
  hint: 'Liquidus kommt von „flüssig“, Solidus von „fest“, Solvus von „lösen“.',
  explanation: {
    detailed: 'Über der Liquidus ist alles flüssig; die Solidus ist die unterste Grenze der Felder mit Schmelze, unter ihr ist alles fest. Die Solvus zeigt, wie viel ein Mischkristall höchstens lösen kann. Eine Legierung ist ein Gemisch mehrerer Elemente mit metallischem Charakter, eine Phase ein gleichartiger Bestandteil, die Konode die Waagrechte durch einen Punkt im Zweiphasenfeld.',
    short: 'Liquidus flüssig, Solidus fest, Solvus Löslichkeit.',
  },
  cards: ['wk-zd-begriffe', 'wk-zd-felder'],
  ref: KAPITEL,
})

const LINSE_FORM = single({
  id: 'wk-zd-linse-form',
  no: 104,
  level: 1,
  fact: 'zd-linse',
  part: 'typen',
  title: 'Vollständig mischbar',
  prompt: 'Zwei Metalle lösen sich flüssig und fest vollständig ineinander. Wie sieht ihr Zustandsdiagramm aus?',
  correct: { id: 'r', text: 'Liquidus und Solidus bilden eine Linse, eine Waagrechte gibt es nicht' },
  wrong: [
    {
      id: 'f1',
      text: 'Zwei Waagrechten bei den Schmelztemperaturen reichen von Achse zu Achse',
      misconception: 'wk-mis-zd-form-typ',
      why: { detailed: 'Zwei durchgehende Waagrechten zeigen Stoffe, die sich weder flüssig noch fest lösen: Jeder erstarrt für sich.', short: 'Das ist das Bild unmischbarer Stoffe.' },
    },
    {
      id: 'f2',
      text: 'Die Liquidus fällt wie ein V, darunter liegt eine Waagrechte',
      misconception: 'wk-mis-zd-form-typ',
      why: { detailed: 'Eine V-förmige Liquidus mit Waagrechter darunter ist eutektisch: Im Festen lösen sich die Stoffe dann nicht oder nur begrenzt.', short: 'Das ist ein eutektisches Diagramm, also keine vollständige Löslichkeit im Festen.' },
    },
    {
      id: 'f3',
      text: 'Eine Waagrechte liegt zwischen den Schmelztemperaturen',
      misconception: 'wk-mis-zd-form-typ',
      why: { detailed: 'Eine Waagrechte zwischen den Schmelztemperaturen ist peritektisch. Jede Waagrechte zeigt drei Phasen bei einer Temperatur, also eine Grenze der Löslichkeit im Festen.', short: 'Das ist ein peritektisches Diagramm.' },
    },
    {
      id: 'f4',
      text: 'Eine Linse, unter der eine eutektische Waagrechte über die ganze Breite reicht',
      misconception: 'wk-mis-zd-form-typ',
      why: { detailed: 'Bei vollständiger Löslichkeit zerfällt keine Phase bei einer festen Temperatur: Unter der Linse liegt nur ein Feld mit Mischkristallen, ohne Waagrechte.', short: 'Vollständig löslich: keine Waagrechte.' },
    },
  ],
  hint: 'Gibt es bei vollständiger Löslichkeit eine Temperatur, bei der drei Phasen zugleich vorliegen?',
  explanation: {
    detailed: 'Vollständig mischbare Stoffe wie Kupfer und Nickel erstarren über einen Temperaturbereich zu einem einzigen Mischkristall. Liquidus und Solidus verbinden die beiden Schmelztemperaturen und bilden zusammen eine Linse; eine Waagrechte gibt es nicht.',
    short: 'Linse aus Liquidus und Solidus, keine Waagrechte.',
  },
  cards: ['wk-zd-typen'],
  ref: EINTEILUNG,
})

const FE_PB = single({
  id: 'wk-zd-fe-pb',
  no: 105,
  level: 1,
  fact: 'zd-unmischbar',
  part: 'typen',
  title: 'Eisen und Blei',
  prompt: 'Eisen und Blei sind flüssig und fest unmischbar. Woran erkennt man das in ihrem Zustandsdiagramm?',
  correct: { id: 'r', text: 'An zwei Waagrechten bei den Schmelztemperaturen, die über die ganze Breite reichen' },
  wrong: [
    { id: 'f1', text: 'An einer Linse, weil sich die beiden Schmelzen beim Abkühlen langsam miteinander mischen', misconception: 'wk-mis-zd-unmischbar-linse' },
    {
      id: 'f2',
      text: 'An einem tiefsten Punkt der Liquidus, an dem beide gemeinsam erstarren',
      misconception: 'wk-mis-zd-gemeinsame-schmelze',
      why: { detailed: 'Ein tiefster Punkt der Liquidus gehört zu einer gemeinsamen Schmelze, die bei einer Temperatur zu zwei Kristallarten zerfällt. Unmischbare Stoffe haben keine gemeinsame Schmelze.', short: 'Ein eutektischer Punkt braucht eine gemeinsame Schmelze.' },
    },
    { id: 'f3', text: 'An einem Feld ganz oben, in dem beide Stoffe über ihren Schmelztemperaturen eine gemeinsame Schmelze bilden', misconception: 'wk-mis-zd-gemeinsame-schmelze' },
    {
      id: 'f4',
      text: 'An einer Waagrechten zwischen den beiden Schmelztemperaturen',
      misconception: 'wk-mis-zd-form-typ',
      why: { detailed: 'Eine einzelne Waagrechte zwischen den Schmelztemperaturen ist peritektisch und setzt eine gemeinsame Schmelze voraus.', short: 'Das wäre ein Peritektikum.' },
    },
  ],
  hint: 'Wie Öl und Wasser: Jeder Stoff erstarrt für sich. Bei welchen Temperaturen passiert etwas?',
  explanation: {
    detailed: 'Unmischbare Stoffe erstarren jeder für sich bei der eigenen Schmelztemperatur. Das Diagramm hat deshalb nur zwei Waagrechten, die von Achse zu Achse reichen; darüber liegen zwei getrennte Schmelzen übereinander, wobei die leichtere Eisenschmelze oben schwimmt.',
    short: 'Zwei durchgehende Waagrechten bei den Schmelztemperaturen.',
  },
  cards: ['wk-zd-typen'],
  ref: EINTEILUNG,
})

const LINIEN_AUSSAGEN = multiAt(1)({
  id: 'wk-zd-linien-aussagen',
  no: 106,
  fact: 'zd-linien',
  part: 'felder-linien',
  title: 'Linien im Diagramm',
  prompt: 'Welche Aussagen über die Linien eines Zustandsdiagramms stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Über der Liquidus ist die Legierung ganz flüssig.',
    'Unter der Solidus ist die Legierung ganz fest.',
    'Zwischen Liquidus und Solidus liegen Schmelze und Kristalle nebeneinander vor.',
    'Die Solvus trennt ein Randfeld mit Mischkristallen vom Feld mit zwei Kristallarten.',
  ],
  wrong: [
    { id: 'f1', text: 'Unter der Liquidus ist die Legierung schon ganz fest.', misconception: 'wk-mis-zd-liquidus-solidus' },
    {
      id: 'f2',
      text: 'Die Liquidus liegt unter der Solidus.',
      misconception: 'wk-mis-zd-liquidus-solidus',
      why: { detailed: 'Beim Abkühlen beginnt die Erstarrung an der Liquidus und endet an der Solidus. Die Liquidus liegt deshalb immer darüber, höchstens fallen beide in einem Punkt zusammen.', short: 'Die Liquidus liegt oben, die Solidus unten.' },
    },
    { id: 'f3', text: 'Die Solvus trennt die Felder mit Schmelze von den ganz festen Feldern.', misconception: 'wk-mis-zd-solvus-solidus' },
  ],
  hint: 'Liquidus wie „liquid“ (flüssig), Solidus wie „solid“ (fest), Solvus wie „lösen“.',
  explanation: {
    detailed: 'Über der Liquidus ist alles flüssig, unter der Solidus alles fest, dazwischen erstarrt die Legierung: Schmelze und Kristalle liegen nebeneinander vor. Die Solvus liegt ganz im Festen und trennt ein Randfeld mit einer Kristallart vom Feld mit zwei Kristallarten.',
    short: 'Liquidus oben, Solidus unten, Solvus im Festen.',
  },
  cards: ['wk-zd-felder'],
  ref: KAPITEL,
})

const ACHSEN = single({
  id: 'wk-zd-achsen',
  no: 107,
  level: 1,
  fact: 'zd-achsen',
  part: 'felder-linien',
  title: 'Achsen',
  prompt: 'Was zeigt die waagrechte Achse eines Zustandsdiagramms A-B?',
  correct: { id: 'r', text: 'Den Anteil von B in Gewichtsprozent' },
  wrong: [
    {
      id: 'f1',
      text: 'Den Anteil von A in Gewichtsprozent, von links nach rechts steigend',
      misconception: 'wk-mis-zd-achse',
      why: { detailed: 'Links steht der reine Stoff A. Stiege der Anteil von A nach rechts, stünde ganz links 0 % A, also gerade kein A. Das passt nicht zusammen.', short: 'Links steht reines A, dort kann der Anteil von A nicht 0 % sein.' },
    },
    {
      id: 'f2',
      text: 'Die Zeit beim Abkühlen',
      misconception: 'wk-mis-zd-achse',
      why: { detailed: 'Temperatur über der Zeit ist eine Abkühlkurve. Ein Zustandsdiagramm zeigt den Zustand über Zusammensetzung und Temperatur; die Zeit kommt darin nicht vor.', short: 'Temperatur über der Zeit ist die Abkühlkurve, nicht das Zustandsdiagramm.' },
    },
    {
      id: 'f3',
      text: 'Den Druck, unter dem die Legierung steht',
      misconception: 'wk-mis-zd-achse',
      why: { detailed: 'Eine Druckachse hat das p-T-Diagramm eines einzelnen Stoffs. Zustandsdiagramme von Legierungen gelten bei Normaldruck; waagrecht steht die Zusammensetzung.', short: 'Druck steht im p-T-Diagramm eines Stoffs, nicht hier.' },
    },
    {
      id: 'f4',
      text: 'Die Temperatur, von links nach rechts steigend',
      misconception: 'wk-mis-zd-achse',
      why: { detailed: 'Die Temperatur steht senkrecht: Oben ist es heiß, dort liegt die Schmelze. Waagrecht steht die Zusammensetzung.', short: 'Die Temperatur steht senkrecht.' },
    },
  ],
  hint: 'An den beiden Enden der Achse stehen die reinen Stoffe.',
  explanation: {
    detailed: 'Senkrecht steht die Temperatur, waagrecht die Zusammensetzung: der Anteil des rechten Stoffs B in Gewichtsprozent. Links steht reines A (0 % B), rechts reines B (100 % B).',
    short: 'Waagrecht: Anteil von B in Gew.-%.',
  },
  cards: ['wk-zd-felder'],
  ref: KAPITEL,
})

const PERI_LAGE = single({
  id: 'wk-zd-peri-lage',
  no: 108,
  level: 1,
  fact: 'zd-peri-lage',
  part: 'peritektikum',
  title: 'Peritektische Waagrechte',
  prompt: 'Wo liegt im Zustandsdiagramm die peritektische Waagrechte?',
  correct: { id: 'r', text: 'Zwischen den beiden Schmelztemperaturen der reinen Stoffe' },
  wrong: [
    { id: 'f1', text: 'Unter beiden Schmelztemperaturen, genau wie die eutektische Waagrechte', misconception: 'wk-mis-zd-peri-unter' },
    {
      id: 'f2',
      text: 'Über beiden Schmelztemperaturen',
      misconception: 'wk-mis-zd-peri-unter',
      why: { detailed: 'Über beiden Schmelztemperaturen ist jede Legierung ganz flüssig. Dort gibt es keine feste Phase, die mit der Schmelze reagieren könnte.', short: 'Über beiden Schmelztemperaturen ist alles flüssig.' },
    },
    {
      id: 'f3',
      text: 'Bei der tiefsten Temperatur, bei der überhaupt noch Schmelze vorkommt',
      misconception: 'wk-mis-zd-eu-peri',
      why: { detailed: 'Die tiefste Temperatur mit Schmelze kennzeichnet den eutektischen Punkt. Beim Peritektikum gibt es keinen solchen tiefsten Punkt der Liquidus.', short: 'Das beschreibt den eutektischen Punkt.' },
    },
    {
      id: 'f4',
      text: 'Genau bei der Schmelztemperatur des höher schmelzenden Stoffs',
      misconception: 'wk-mis-zd-peri-unter',
      why: { detailed: 'Bei der Schmelztemperatur eines reinen Stoffs beginnen Liquidus und Solidus an seiner Achse. Dort reagiert noch keine Schmelze mit schon vorhandenen Kristallen zu einer neuen Phase.', short: 'Am Schmelzpunkt eines reinen Stoffs beginnen nur seine Linien.' },
    },
  ],
  hint: 'Peritektisch heißt „darum herum gebaut“: Eine schon feste Phase reagiert mit der Schmelze. Wo kann es zugleich Kristalle des einen Stoffs und Schmelze geben?',
  explanation: {
    detailed: 'Die peritektische Waagrechte liegt zwischen den beiden Schmelztemperaturen: unter der des höher schmelzenden Stoffs, über der des tiefer schmelzenden. Die Liquidus fällt dabei ohne tiefsten Punkt vom einen Schmelzpunkt zum anderen; unter beiden Schmelztemperaturen läge dagegen eine eutektische Waagrechte.',
    short: 'Zwischen den Schmelztemperaturen.',
  },
  cards: ['wk-zd-peritektikum'],
  ref: PERITEKTIKUM,
})

const STADIEN = order({
  id: 'wk-zd-stadien',
  no: 109,
  level: 1,
  fact: 'zd-stadien',
  part: 'zustand-konode',
  title: 'Erstarrung mit Linse',
  prompt: 'Eine Legierung eines vollständig mischbaren Systems kühlt langsam ab. Bring die Stadien in die richtige Reihenfolge.',
  items: [
    { id: 'schmelze', text: 'nur Schmelze über der Liquidus' },
    { id: 'liquidus', text: 'an der Liquidus bilden sich die ersten Mischkristalle' },
    { id: 'wachsen', text: 'die Kristalle wachsen, Schmelze und Kristalle ändern ihre Zusammensetzung' },
    { id: 'solidus', text: 'an der Solidus ist alles zu Mischkristallen erstarrt' },
  ],
  first: 'zuerst (heiß)',
  last: 'zuletzt (kälter)',
  traps: [
    { kind: 'reversed', misconception: 'wk-mis-zd-liquidus-solidus' },
    { kind: 'swap', before: 'solidus', after: 'liquidus', misconception: 'wk-mis-zd-liquidus-solidus' },
  ],
  hint: 'Beim Abkühlen kommt man von oben: Welche Linie trifft die Senkrechte der Legierung zuerst?',
  explanation: {
    detailed: 'Über der Liquidus ist alles flüssig. An der Liquidus bilden sich die ersten Mischkristalle, dann wachsen sie, während Schmelze und Kristalle ihre Zusammensetzung entlang Liquidus und Solidus ändern. An der Solidus ist alles zu Mischkristallen erstarrt.',
    short: 'Schmelze, erste Kristalle an der Liquidus, Wachstum, fest an der Solidus.',
  },
  cards: ['wk-zd-konode'],
  ref: KAPITEL,
})

// ---------------------------------------------------------------- Grundlagen, Schritt 2b-2

const NUTZEN = multiAt(1)({
  id: 'wk-zd-nutzen',
  no: 110,
  fact: 'zd-nutzen',
  part: 'begriffe',
  title: 'Wozu Zustandsdiagramme?',
  prompt: 'Wozu braucht man in der Technik Zustandsdiagramme? Wähle alle richtigen Aussagen.',
  correct: [
    'Man liest ab, ab welcher Temperatur eine Legierung zum Gießen ganz flüssig ist.',
    'Man plant damit Wärmebehandlungen wie Glühen oder Auslagern.',
    'Man erkennt, bis zu welcher Temperatur ein Bauteil ganz fest bleibt.',
  ],
  wrong: [
    { id: 'f1', text: T`Man liest die Zugfestigkeit der Legierung in $\mathrm{N/mm^2}$ ab.`, misconception: 'wk-mis-zd-kennwerte' },
    {
      id: 'f2',
      text: 'Man liest ab, wie lange eine Legierung zum Abkühlen braucht.',
      misconception: 'wk-mis-zd-achse',
      why: { detailed: 'Eine Zeit kommt im Zustandsdiagramm nicht vor: Waagrecht steht die Zusammensetzung, senkrecht die Temperatur. Die Temperatur über der Zeit zeigt die Abkühlkurve.', short: 'Im Zustandsdiagramm kommt keine Zeit vor.' },
    },
    { id: 'f3', text: 'Man liest das Gefüge eines in Wasser abgeschreckten Teils ab.', misconception: 'wk-mis-zd-schnell' },
  ],
  hint: 'Ein Zustandsdiagramm zeigt für jede Zusammensetzung und Temperatur, welche Phasen im Gleichgewicht vorliegen. Wofür ist das nützlich, und was steht darin nicht?',
  explanation: {
    detailed: 'Zustandsdiagramme braucht man beim Gießen und Schweißen (wann ist die Legierung ganz flüssig, wann ganz fest?), bei Wärmebehandlungen wie Glühen oder Auslagern und für die Grenzen des Einsatzes. Sie zeigen nur die Phasen im Gleichgewicht: keine Zeiten, keine Festigkeitswerte und nicht das Gefüge nach schnellem Abkühlen.',
    short: 'Gießen, Schweißen, Wärmebehandlung, Einsatzgrenzen.',
  },
  cards: ['wk-zd-begriffe'],
  ref: KAPITEL,
})

const FE = metalById('Fe')!
const PB = metalById('Pb')!
// über der Schmelztemperatur von Eisen, aber unter dem Siedepunkt von Blei (etwa 1749 °C bei Normaldruck)
const FE_PB_T = 1600
const FE_PB_SCHICHTEN = single({
  id: 'wk-zd-fe-pb-schichten',
  no: 111,
  level: 1,
  fact: 'zd-fe-pb-schichten',
  part: 'zustand-konode',
  title: 'Eisen und Blei flüssig',
  prompt: T`Eisen und Blei sind flüssig und fest unmischbar. Was findet man in einem Tiegel mit beiden Metallen bei $${FE_PB_T}\,^\circ\mathrm{C}$, also über der Schmelztemperatur von Eisen ($${FE.melt}\,^\circ\mathrm{C}$)?`,
  correct: { id: 'r', text: 'Zwei Schmelzen übereinander, die Eisenschmelze oben' },
  wrong: [
    { id: 'f1', text: 'Zwei Schmelzen übereinander, die Bleischmelze oben', misconception: 'wk-mis-zd-pb-oben' },
    { id: 'f2', text: 'Eine gemeinsame Schmelze, in der beide Metalle gleichmäßig verteilt sind', misconception: 'wk-mis-zd-gemeinsame-schmelze' },
    { id: 'f3', text: 'Eine gemeinsame Schmelze, die beim Abkühlen über einen Bereich zu Mischkristallen erstarrt', misconception: 'wk-mis-zd-unmischbar-linse' },
    {
      id: 'f4',
      text: 'Zwei Schmelzen, die sich durch Umrühren dauerhaft zu einer mischen',
      misconception: 'wk-mis-zd-gemeinsame-schmelze',
      why: { detailed: 'Rühren verteilt die eine Schmelze nur für kurze Zeit in Tropfen in der anderen, wie Öl in Wasser. Lässt man sie stehen, trennen sie sich wieder; ineinander lösen sie sich nicht.', short: 'Unmischbare Schmelzen trennen sich nach dem Rühren wieder.' },
    },
  ],
  hint: 'Wie Öl und Wasser: Mischen sich die beiden Schmelzen, und welche ist die leichtere?',
  explanation: {
    detailed: T`Unmischbare Stoffe bilden keine gemeinsame Schmelze. Bei $${FE_PB_T}\,^\circ\mathrm{C}$ sind beide Metalle flüssig, und zwei getrennte Schmelzen liegen übereinander. Oben schwimmt die Eisenschmelze, denn Eisen ist viel leichter als Blei (Dichte bei Raumtemperatur $${comma(Number(FE.density), 2)}\,\mathrm{g/cm^3}$ gegen $${comma(Number(PB.density), 1)}\,\mathrm{g/cm^3}$).`,
    short: 'Zwei getrennte Schmelzen, die leichtere Eisenschmelze oben.',
  },
  cards: ['wk-zd-typen'],
  ref: EINTEILUNG,
})

const KONODE_WOZU = single({
  id: 'wk-zd-konode-wozu',
  no: 112,
  level: 1,
  fact: 'zd-konode-wozu',
  part: 'zustand-konode',
  title: 'Wozu die Konode?',
  prompt: 'Wozu zieht man in einem Feld mit zwei Phasen die Konode?',
  correct: { id: 'r', text: 'Um an ihren beiden Enden die Zusammensetzungen der zwei Phasen abzulesen' },
  wrong: [
    {
      id: 'f1',
      text: 'Um die Temperatur abzulesen, bei der die Legierung zu erstarren beginnt',
      misconception: 'wk-mis-zd-konode-senkrecht',
      why: { detailed: 'Temperaturen liest man an der Senkrechten der Legierung ab. Die Konode ist eine Waagrechte bei einer festen Temperatur; entlang von ihr ändert sich nur die Zusammensetzung.', short: 'Die Konode ist waagrecht, die Temperatur auf ihr fest.' },
    },
    {
      id: 'f2',
      text: 'Um auch in einem Feld mit nur einer Phase deren Zusammensetzung zu bestimmen',
      misconception: 'wk-mis-zd-konode-einphasig',
    },
    {
      id: 'f3',
      text: 'Um abzulesen, wie schnell die Legierung höchstens abkühlen darf',
      misconception: 'wk-mis-zd-achse',
      why: { detailed: 'Zeiten oder Geschwindigkeiten kommen im Zustandsdiagramm nicht vor: Waagrecht steht die Zusammensetzung, senkrecht die Temperatur.', short: 'Im Zustandsdiagramm kommt keine Zeit vor.' },
    },
    { id: 'f4', text: 'Um die Zusammensetzung der Schmelze am Ende auf der Solidus abzulesen', misconception: 'wk-mis-zd-konode-enden' },
  ],
  hint: 'Die Konode ist eine Waagrechte durch den Punkt bis zu den Grenzen des Felds. Was liegt an diesen Grenzen?',
  explanation: {
    detailed: 'In einem Feld mit zwei Phasen zieht man durch den Punkt eine Waagrechte bis zu den Grenzen des Felds. Ihre Enden, auf die Achse gelotet, zeigen die Zusammensetzungen der beiden Phasen, etwa der Schmelze auf der Liquidus und der Kristalle auf der Solidus. In einem Feld mit einer Phase braucht man keine Konode.',
    short: 'Die Enden der Konode zeigen die Zusammensetzungen der beiden Phasen.',
  },
  cards: ['wk-zd-konode'],
  ref: KAPITEL,
})

const AL2CU_WAS = single({
  id: 'wk-zd-al2cu-was',
  no: 113,
  level: 1,
  fact: 'zd-al2cu',
  part: 'peritektikum',
  title: 'Aluminium und Kupfer',
  prompt: T`Im System Aluminium-Kupfer gibt es die Phase $\ce{Al2Cu}$ (auch $\ce{CuAl2}$ geschrieben). Was für eine Phase ist das?`,
  correct: { id: 'r', text: 'Eine intermetallische Phase mit eigenem Gitter und fester Zusammensetzung' },
  wrong: [
    {
      id: 'f1',
      text: 'Ein Mischkristall, in dem Kupfer im Gitter des Aluminiums gelöst ist',
      misconception: 'wk-mis-zd-intermetallisch-beliebig',
      why: { detailed: T`Ein Mischkristall hat das Gitter seines Grundmetalls und kann seine Zusammensetzung in Grenzen ändern. Eine Formel wie $\ce{Al2Cu}$ steht dagegen für ein festes Verhältnis der Atome.`, short: 'Eine feste Formel passt nicht zu einem Mischkristall.' },
    },
    {
      id: 'f2',
      text: 'Ein Eutektikum aus Aluminium- und Kupferkristallen',
      misconception: 'wk-mis-zd-eutektikum-phase',
      why: { detailed: T`Ein Eutektikum ist ein Gefüge aus zwei Phasen und hat keine eigene Formel. Hinter einer Formel wie $\ce{Al2Cu}$ steckt eine einzige Phase.`, short: 'Ein Eutektikum hat keine eigene Formel.' },
    },
    { id: 'f3', text: 'Eine weiche Phase, die das Aluminium besonders gut verformbar macht', misconception: 'wk-mis-zd-intermetallisch-duktil' },
    {
      id: 'f4',
      text: 'Reines Aluminium und reines Kupfer, die als zwei Kristallarten nebeneinander liegen',
      misconception: 'wk-mis-zd-phase-element',
      why: { detailed: T`In $\ce{Al2Cu}$ sitzen Aluminium- und Kupferatome gemeinsam in einem Gitter. Das sind keine zwei Kristallarten nebeneinander, sondern eine einzige Phase.`, short: 'Beide Atomsorten sitzen in einem gemeinsamen Gitter.' },
    },
  ],
  hint: 'Was bedeutet eine Formel mit festen Zahlen wie bei einer chemischen Verbindung?',
  explanation: {
    detailed: T`$\ce{Al2Cu}$, auch θ-Phase genannt, ist eine intermetallische Phase: Sie hat ein eigenes Gitter, das weder Aluminium noch Kupfer allein hat, und eine feste Zusammensetzung wie eine chemische Verbindung. Wie fast alle intermetallischen Phasen ist sie spröde.`,
    short: 'Intermetallische Phase: eigenes Gitter, feste Zusammensetzung.',
  },
  cards: ['wk-zd-peritektikum'],
  ref: INTERMETALL,
})

const EUTEKTIKUM_ERSTARRT = single({
  id: 'wk-zd-eutektikum-erstarrt',
  no: 114,
  level: 1,
  fact: 'zd-eutektikum',
  part: 'zustand-konode',
  title: 'Eutektische Schmelze',
  prompt: 'Eine Schmelze hat genau die eutektische Zusammensetzung. Wie erstarrt sie beim langsamen Abkühlen?',
  correct: { id: 'r', text: 'Bei einer einzigen Temperatur, gleichzeitig zu zwei festen Phasen' },
  wrong: [
    { id: 'f1', text: 'Über einen Temperaturbereich, wie eine Legierung eines Systems mit Linse', misconception: 'wk-mis-zd-eutektikum-bereich' },
    { id: 'f2', text: 'Bei der höchsten Temperatur, bei der im System Kristalle entstehen', misconception: 'wk-mis-zd-eutektikum-hoch' },
    { id: 'f3', text: 'Erst wachsen Primärkristalle, dann erstarrt der Rest bei einer Temperatur', misconception: 'wk-mis-zd-eutektisch-primaer' },
    {
      id: 'f4',
      text: 'Sie reagiert mit schon vorhandenen Kristallen zu einer neuen Phase',
      misconception: 'wk-mis-zd-eu-peri',
      why: { detailed: 'Eine Reaktion der Schmelze mit schon vorhandenen Kristallen zu einer neuen Phase ist das Peritektikum. Beim Eutektikum sind vorher keine Kristalle da.', short: 'Das beschreibt das Peritektikum.' },
    },
  ],
  hint: 'Wo trifft die Senkrechte durch den eutektischen Punkt die Liquidus?',
  explanation: {
    detailed: 'Die Senkrechte durch den eutektischen Punkt trifft die Liquidus erst auf der eutektischen Waagrechten. Dort erstarrt die ganze Schmelze bei einer Temperatur gleichzeitig zu zwei festen Phasen, und zwar bei der tiefsten Temperatur, bei der im System noch Schmelze vorkommt. Es entsteht ein feines Gefüge aus Lamellen.',
    short: 'Bei einer Temperatur zu zwei festen Phasen.',
  },
  cards: ['wk-zd-erstarrung'],
  ref: KAPITEL,
})

const UNTEREUTEKTISCH = single({
  id: 'wk-zd-untereutektisch',
  no: 115,
  level: 1,
  fact: 'zd-untereutektisch',
  part: 'felder-linien',
  title: 'Untereutektisch',
  prompt: 'Was bedeutet es, wenn eine Legierung eines eutektischen Systems „untereutektisch“ heißt?',
  correct: { id: 'r', text: T`Sie enthält weniger B als die eutektische Zusammensetzung $c_E$` },
  wrong: [
    { id: 'f1', text: 'Sie liegt bei einer Temperatur unter der eutektischen Waagrechten', misconception: 'wk-mis-zd-untereutektisch-temperatur' },
    { id: 'f2', text: T`Sie enthält mehr B als die eutektische Zusammensetzung $c_E$`, misconception: 'wk-mis-zd-unter-ueber' },
    {
      id: 'f3',
      text: T`Sie enthält weniger A als die eutektische Zusammensetzung $c_E$`,
      misconception: 'wk-mis-zd-achse',
      why: { detailed: T`Die waagrechte Achse und damit auch $c_E$ zählen den Anteil von B. Wer den Anteil von A vergleicht, liest die Achse von der falschen Seite.`, short: T`$c_E$ ist ein Anteil von B.` },
    },
    {
      id: 'f4',
      text: 'Sie schmilzt bei einer noch tieferen Temperatur als die eutektische Legierung',
      misconception: 'wk-mis-zd-untereutektisch-temperatur',
      why: { detailed: 'Die eutektische Legierung hat die tiefste Schmelztemperatur des Systems, keine andere schmilzt noch tiefer. Die Vorsilbe beschreibt etwas anderes als eine Temperatur.', short: 'Tiefer als die eutektische Legierung schmilzt keine.' },
    },
  ],
  hint: T`Die eutektische Zusammensetzung $c_E$ ist eine Stelle auf der waagrechten Achse. Was kann „unter“ dort heißen?`,
  explanation: {
    detailed: T`Untereutektisch und übereutektisch beschreiben die Zusammensetzung: Eine untereutektische Legierung enthält weniger B als $c_E$ und liegt links vom eutektischen Punkt, eine übereutektische enthält mehr B und liegt rechts davon. Mit der Temperatur hat die Vorsilbe nichts zu tun.`,
    short: T`Weniger B als $c_E$, links vom eutektischen Punkt.`,
  },
  cards: ['wk-zd-erstarrung'],
  ref: KAPITEL,
})

// ================================================================ Vertiefung

const PRAXIS = single({
  id: 'wk-zd-praxis',
  no: 201,
  level: 2,
  fact: 'zd-praxis',
  part: 'begriffe',
  title: 'Diagramm und Wirklichkeit',
  prompt: 'Stimmt das Gefüge eines Gussteils aus der Fertigung immer mit dem Zustandsdiagramm seiner Legierung überein?',
  correct: { id: 'r', text: 'Nein, nur wenn es so langsam abgekühlt ist, dass es im Gleichgewicht blieb' },
  wrong: [
    { id: 'f1', text: 'Ja, das Diagramm beschreibt jedes Gefüge dieser Legierung', misconception: 'wk-mis-zd-schnell' },
    {
      id: 'f2',
      text: 'Ja, wenn die Zusammensetzung stimmt; wie schnell es abkühlt, spielt keine Rolle',
      misconception: 'wk-mis-zd-schnell',
    },
    {
      id: 'f3',
      text: 'Nein, denn Zustandsdiagramme gelten nur für reine Metalle',
      misconception: 'wk-mis-zd-gueltigkeit',
      why: { detailed: 'Zustandsdiagramme sind gerade für Legierungen gemacht: Sie zeigen den Zustand über der Zusammensetzung. Die Einschränkung betrifft die Bedingungen, nicht die Zahl der Stoffe.', short: 'Zustandsdiagramme sind für Legierungen gemacht.' },
    },
    {
      id: 'f4',
      text: 'Nein, denn das Diagramm gilt nur beim Erwärmen, nicht beim Abkühlen',
      misconception: 'wk-mis-zd-gueltigkeit',
      why: { detailed: 'Im Gleichgewicht ist es gleich, ob man erwärmt oder abkühlt: Der Zustand hängt nur von Zusammensetzung und Temperatur ab.', short: 'Im Gleichgewicht gilt das Diagramm in beide Richtungen.' },
    },
  ],
  hint: 'Was setzt ein Zustandsdiagramm voraus, und wie schnell kühlt ein Gussteil in der Fertigung ab?',
  explanation: {
    detailed: 'Das Diagramm zeigt das Gleichgewicht. Kühlt ein Gussteil schneller ab, haben die Atome nicht genug Zeit zum Wandern (Diffusion): Das Gefüge kann vom Diagramm abweichen, etwa mit ungleich zusammengesetzten Kristallen.',
    short: 'Nur im Gleichgewicht, also bei sehr langsamer Abkühlung.',
  },
  cards: ['wk-zd-begriffe'],
  ref: BLATT,
})

const FREIHEITSGRADE = single({
  id: 'wk-zd-freiheitsgrade',
  no: 202,
  level: 2,
  fact: 'zd-phasenregel',
  part: 'begriffe',
  title: 'Phasenregel',
  prompt: T`Wie viele Freiheitsgrade $F$ hat ein Zweistoffsystem bei konstantem Druck in einem Feld mit zwei Phasen?`,
  correct: { id: 'r', text: T`Einen: $F = 2 - 2 + 1 = 1$; die Temperatur legt die Zusammensetzungen beider Phasen fest` },
  wrong: [
    { id: 'f1', text: T`Zwei: $F = 2 - 2 + 2 = 2$, nach der allgemeinen Phasenregel mit $+2$`, misconception: 'wk-mis-zd-phasenregel-2' },
    { id: 'f2', text: 'Keinen, denn zwei Phasen nebeneinander gibt es nur auf einer Linie', misconception: 'wk-mis-zd-phasenregel-linie' },
    {
      id: 'f3',
      text: 'Drei: die Temperatur und die Zusammensetzungen beider Phasen',
      misconception: 'wk-mis-zd-phasenregel-2',
      why: { detailed: T`Im Zweiphasenfeld sind die Zusammensetzungen der Phasen nicht frei: Bei gegebener Temperatur liegen sie an den Enden der Konode fest. Bei konstantem Druck gilt $F = K - P + 1$.`, short: 'Bei gegebener Temperatur liegen die Zusammensetzungen an der Konode fest.' },
    },
    {
      id: 'f4',
      text: 'Zwei, denn Temperatur und Zusammensetzung der Legierung sind frei wählbar',
      misconception: 'wk-mis-zd-phasenregel-2',
      why: { detailed: 'Die Phasenregel zählt, was sich an den Phasen selbst ändern lässt, ohne dass eine verschwindet oder dazukommt. Ändert man im Zweiphasenfeld nur die Legierung, ändern sich die Mengen der Phasen, nicht ihre Zusammensetzungen.', short: 'Gezählt werden die Größen der Phasen, nicht die der ganzen Legierung.' },
    },
  ],
  hint: T`Bei konstantem Druck gilt $F = K - P + 1$ mit der Zahl der Stoffe $K$ und der Zahl der Phasen $P$.`,
  explanation: {
    detailed: T`Mit $K = 2$ Stoffen und $P = 2$ Phasen ist $F = 2 - 2 + 1 = 1$. Wählt man die Temperatur, liegen die Zusammensetzungen beider Phasen fest: Man liest sie an den Enden der Konode ab. Auf einer Waagrechten mit drei Phasen wäre $F = 0$.`,
    short: T`$F = 2 - 2 + 1 = 1$.`,
  },
  cards: ['wk-zd-begriffe'],
  ref: PHASENREGEL,
})

const MERKMALE_ZUORDNEN = match({
  id: 'wk-zd-merkmale-zuordnen',
  no: 203,
  level: 2,
  fact: 'zd-merkmale',
  part: 'typen',
  title: 'Typen erkennen',
  prompt: 'Ordne jedem Merkmal den Typ des Zustandsdiagramms zu.',
  pairs: [
    { id: 'zwei-waagrechte', left: 'zwei Waagrechten bei den Schmelztemperaturen, von Achse zu Achse', right: 'unmischbar' },
    { id: 'linse', left: 'eine Linse ohne Waagrechte', right: 'vollständig mischbar' },
    { id: 'v-achse', left: 'V-förmige Liquidus, Waagrechte von Achse zu Achse', right: 'eutektisch, fest unmischbar' },
    { id: 'v-rand', left: 'Waagrechte unter beiden Schmelztemperaturen endet vor den Achsen, darunter Solvuslinien', right: 'eutektisch mit Randlöslichkeit' },
    { id: 'zwischen', left: 'Waagrechte zwischen den beiden Schmelztemperaturen', right: 'peritektisch' },
    { id: 'fe-pb', left: 'Eisen und Blei', right: 'unmischbar' },
    { id: 'cu-ni', left: 'Kupfer und Nickel', right: 'vollständig mischbar' },
  ],
  traps: [
    {
      pair: 'zwischen',
      right: 'eutektisch, fest unmischbar',
      misconception: 'wk-mis-zd-eu-peri',
      why: { detailed: 'Die eutektische Waagrechte liegt unter beiden Schmelztemperaturen, und die Liquidus hat darüber einen tiefsten Punkt. Eine Waagrechte zwischen den Schmelztemperaturen gehört zu einem anderen Typ.', short: 'Die eutektische Waagrechte liegt unter beiden Schmelztemperaturen.' },
    },
    { pair: 'v-rand', right: 'eutektisch, fest unmischbar', misconception: 'wk-mis-zd-randloeslichkeit' },
    { pair: 'zwei-waagrechte', right: 'vollständig mischbar', misconception: 'wk-mis-zd-unmischbar-linse' },
    { pair: 'fe-pb', right: 'eutektisch, fest unmischbar', misconception: 'wk-mis-zd-gemeinsame-schmelze' },
  ],
  hint: 'Wo liegen die Waagrechten, und reichen sie bis zu den Achsen?',
  explanation: {
    detailed: 'Zwei durchgehende Waagrechten: unmischbar (Eisen und Blei). Linse ohne Waagrechte: vollständig mischbar (Kupfer und Nickel). V-förmige Liquidus mit Waagrechter von Achse zu Achse: eutektisch, fest unmischbar. Endet die Waagrechte vor den Achsen: eutektisch mit Randlöslichkeit. Waagrechte zwischen den Schmelztemperaturen: peritektisch.',
    short: 'Waagrechten und Liquidus verraten den Typ.',
  },
  cards: ['wk-zd-typen'],
  ref: EINTEILUNG,
})

const CU_NI = single({
  id: 'wk-zd-cu-ni',
  no: 204,
  level: 2,
  fact: 'zd-loeslichkeit-gitter',
  part: 'typen',
  title: 'Kupfer und Nickel',
  prompt: 'Warum bilden Kupfer und Nickel im festen Zustand Mischkristalle bei jeder Zusammensetzung?',
  correct: { id: 'r', text: 'Weil beide dasselbe Gitter haben und ihre Atome ähnlich groß sind' },
  wrong: [
    { id: 'f1', text: 'Weil Nickel eine höhere Schmelztemperatur hat als Kupfer', misconception: 'wk-mis-zd-loeslich-schmelzpunkt' },
    { id: 'f2', text: 'Weil sich zwei Metalle im festen Zustand immer vollständig ineinander lösen', misconception: 'wk-mis-zd-metalle-immer' },
    { id: 'f3', text: 'Weil ihre Gitter verschieden sind und sich dadurch gut ineinander verzahnen', misconception: 'wk-mis-zd-gitter-verschieden' },
    { id: 'f4', text: 'Weil die Nickelatome in die Lücken zwischen den Kupferatomen passen', misconception: 'wk-mis-zd-einlagerung' },
  ],
  hint: 'Was muss für jede beliebige Mischung im gemeinsamen Gitter gelten, damit jedes Atom jeden Platz einnehmen kann?',
  explanation: {
    detailed: 'Vollständig löslich im Festen sind zwei Metalle nur, wenn sie dasselbe Gitter und ähnlich große Atome haben. Dann tauschen die Atome im gemeinsamen Gitter beliebig Plätze, und bei jeder Zusammensetzung entsteht ein einziger Mischkristall. Im Diagramm zeigt sich das als Linse.',
    short: 'Gleiches Gitter, ähnliche Atomgröße.',
  },
  cards: ['wk-zd-typen'],
  ref: EINTEILUNG,
})

const MK_GEMISCH = single({
  id: 'wk-zd-mk-gemisch',
  no: 205,
  level: 2,
  fact: 'zd-mk-gemisch',
  part: 'felder-linien',
  title: 'Mischkristall oder Kristallgemisch',
  prompt: 'Wie unterscheiden sich ein Mischkristall und ein Kristallgemisch?',
  correct: { id: 'r', text: 'Mischkristall: beide Atomsorten in einem Gitter; Kristallgemisch: zwei Kristallarten nebeneinander' },
  wrong: [
    { id: 'f1', text: 'Kristallgemisch: beide Atomsorten in einem gemeinsamen Gitter; Mischkristall: zwei Kristallarten nebeneinander', misconception: 'wk-mis-zd-mk-gemisch' },
    {
      id: 'f2',
      text: 'Gar nicht, beide Wörter meinen dasselbe',
      misconception: 'wk-mis-zd-mk-gemisch',
      why: { detailed: 'Die beiden Begriffe stehen für verschiedene Gefüge: einmal eine einzige Phase mit gemeinsamem Gitter, einmal zwei Phasen nebeneinander.', short: 'Eine Phase gegen zwei Phasen.' },
    },
    {
      id: 'f3',
      text: 'Ein Mischkristall entsteht nur dann, wenn sich die beiden Stoffe im festen Zustand überhaupt nicht ineinander lösen',
      misconception: 'wk-mis-zd-mk-gemisch',
      why: { detailed: 'Ein Mischkristall braucht gerade Löslichkeit im Festen: Der zweite Stoff steckt gelöst im Gitter des ersten. Ohne Löslichkeit entstehen reine Kristalle nebeneinander.', short: 'Ein Mischkristall braucht Löslichkeit im Festen.' },
    },
    {
      id: 'f4',
      text: 'Ein Mischkristall enthält nur ein Element, ein Kristallgemisch mehrere',
      misconception: 'wk-mis-zd-mk-gemisch',
      why: { detailed: 'Im Mischkristall stecken mindestens zwei Elemente, aber in einem gemeinsamen Gitter. Der Unterschied liegt in der Zahl der Kristallarten, nicht der Elemente.', short: 'Auch ein Mischkristall enthält zwei Elemente.' },
    },
  ],
  hint: 'Wie viele Phasen hat jedes der beiden Gefüge?',
  explanation: {
    detailed: 'Im Mischkristall ist der zweite Stoff im Gitter des ersten gelöst: eine einzige Phase. Ein Kristallgemisch besteht aus zwei Kristallarten nebeneinander, bei Unlöslichkeit aus reinen Kristallen, bei begrenzter Löslichkeit aus zwei Mischkristallen.',
    short: 'Mischkristall: ein Gitter; Kristallgemisch: zwei Kristallarten.',
  },
  cards: ['wk-zd-felder'],
  ref: BLATT,
})

const ERSTE_KRISTALLE = single({
  id: 'wk-zd-erste-kristalle',
  no: 206,
  level: 2,
  fact: 'zd-erste-kristalle',
  part: 'zustand-konode',
  title: 'Die ersten Kristalle',
  prompt: 'Eine Legierung mit 30 % B eines Systems mit Linse kühlt langsam ab. Welche Zusammensetzung haben die ersten Kristalle, die sich an der Liquidus bilden?',
  correct: { id: 'r', text: 'Die der Solidus bei dieser Temperatur, also nicht 30 % B' },
  wrong: [
    { id: 'f1', text: 'Genau 30 % B, wie die Legierung, aus der sie entstehen', misconception: 'wk-mis-zd-erste-kristalle' },
    { id: 'f2', text: 'Die der Liquidus bei dieser Temperatur', misconception: 'wk-mis-zd-konode-enden', why: { detailed: 'Das Ende der Konode auf der Liquidus gehört zur Schmelze. Die Kristalle liegen am anderen Ende.', short: 'Auf der Liquidus liegt die Schmelze, nicht die Kristalle.' } },
    { id: 'f3', text: 'Reine Kristalle des höher schmelzenden Stoffs, ganz ohne den anderen', misconception: 'wk-mis-zd-rein-zuerst' },
    {
      id: 'f4',
      text: 'Je 50 % A und B, weil sich beide Stoffe gleich auf die Kristalle verteilen',
      misconception: 'wk-mis-zd-erste-kristalle',
      why: { detailed: 'Die Kristalle verteilen die Stoffe nicht gleichmäßig: Sie nehmen mehr vom höher schmelzenden Stoff auf als die Schmelze. Ihre Zusammensetzung liest man an der Konode ab.', short: 'Die Zusammensetzung steht an der Konode, nicht bei 50 %.' },
    },
  ],
  hint: 'Zieh bei der Temperatur, bei der die Erstarrung beginnt, die Konode. Wo endet sie auf der Seite der Kristalle?',
  explanation: {
    detailed: 'An der Liquidus beginnt die Erstarrung. Die Konode bei dieser Temperatur reicht von der Liquidus (Schmelze, hier noch 30 % B) bis zur Solidus. Dort liegen die ersten Kristalle: Sie sind anders zusammengesetzt als die Legierung und enthalten mehr vom höher schmelzenden Stoff.',
    short: 'Am Ende der Konode auf der Solidus.',
  },
  cards: ['wk-zd-konode'],
  ref: KAPITEL,
})

const KEIN_HALT = single({
  id: 'wk-zd-kein-halt',
  no: 207,
  level: 2,
  fact: 'zd-intervall',
  part: 'abkuehlkurven',
  title: 'Erstarren über einen Bereich',
  prompt: 'Warum zeigt die Abkühlkurve zwischen Liquidus und Solidus keinen Haltepunkt, sondern nur einen flacheren Verlauf?',
  correct: { id: 'r', text: 'Weil sie dort über einen Temperaturbereich erstarrt und die Wärme das Abkühlen nur bremst' },
  wrong: [
    { id: 'f1', text: 'Weil beim Erstarren einer Legierung keine Wärme frei wird', misconception: 'wk-mis-zd-keine-waerme' },
    { id: 'f2', text: 'Weil eine Legierung grundsätzlich nie bei einer einzigen festen Temperatur erstarrt, anders als ein reines Metall', misconception: 'wk-mis-zd-legierung-intervall' },
    {
      id: 'f3',
      text: 'Weil die Legierung zwischen Liquidus und Solidus noch ganz flüssig ist',
      misconception: 'wk-mis-zd-liquidus-solidus',
      why: { detailed: 'Zwischen Liquidus und Solidus liegen schon Kristalle neben der Schmelze. Ganz flüssig ist die Legierung nur über der Liquidus.', short: 'Unter der Liquidus wachsen schon Kristalle.' },
    },
    {
      id: 'f4',
      text: 'Weil die wachsenden Kristalle beim Erstarren Wärme aus der Schmelze aufnehmen und die Kurve dadurch flacher wird',
      misconception: 'wk-mis-zd-keine-waerme',
      why: { detailed: 'Beim Erstarren wird Wärme abgegeben, nicht aufgenommen. Gerade diese abgegebene Wärme bremst das Abkühlen.', short: 'Erstarren gibt Wärme ab.' },
    },
  ],
  hint: 'Bei welcher Art des Erstarrens bleibt die Temperatur eine Zeit lang ganz stehen?',
  explanation: {
    detailed: 'Ein Haltepunkt entsteht, wenn etwas bei einer festen Temperatur erstarrt. Zwischen Liquidus und Solidus erstarrt die Legierung dagegen über einen Temperaturbereich: Die frei werdende Kristallisationswärme bremst das Abkühlen, die Kurve wird flacher. An Liquidus und Solidus zeigen sich Knicke.',
    short: 'Erstarren über einen Bereich: flacher, aber kein Haltepunkt.',
  },
  cards: ['wk-zd-abkuehlkurve'],
  ref: KAPITEL,
})

const PERI_REAKTION = single({
  id: 'wk-zd-peri-reaktion',
  no: 208,
  level: 2,
  fact: 'zd-peri-reaktion',
  part: 'peritektikum',
  title: 'Peritektikum',
  prompt: 'Was geschieht beim Abkühlen auf der peritektischen Waagrechten?',
  correct: { id: 'r', text: T`Schmelze und α-Mischkristalle bilden zusammen die neue Phase β: $S + \alpha \to \beta$` },
  wrong: [
    { id: 'f1', text: T`Die Schmelze zerfällt gleichzeitig in zwei feste Phasen: $S \to \alpha + \beta$`, misconception: 'wk-mis-zd-eu-peri' },
    { id: 'f2', text: T`Die α-Mischkristalle wandeln sich ganz ohne Schmelze in β um: $\alpha \to \beta$`, misconception: 'wk-mis-zd-peri-fest' },
    {
      id: 'f3',
      text: 'Die Schmelze erstarrt zu einem einzigen Mischkristall wie bei der Linse',
      misconception: 'wk-mis-zd-form-typ',
      why: { detailed: 'Auf einer Waagrechten liegen drei Phasen zugleich vor, hier Schmelze, α und β. Ein Erstarren zu einem einzigen Mischkristall gehört zur Linse und läuft über einen Temperaturbereich, nicht auf einer Waagrechten.', short: 'Auf einer Waagrechten sind drei Phasen beteiligt.' },
    },
    {
      id: 'f4',
      text: T`Aus den β-Mischkristallen scheiden sich α-Kristalle aus: $\beta \to \alpha$`,
      misconception: 'wk-mis-zd-peri-fest',
      why: { detailed: 'Eine Ausscheidung im Festen beginnt an einer Solvus, nicht auf der peritektischen Waagrechten. Dort ist die Schmelze beteiligt.', short: 'Auf der peritektischen Waagrechten reagiert die Schmelze mit.' },
    },
  ],
  hint: 'Peritektisch heißt „darum herum gebaut“: Um welche schon vorhandene Phase wächst die neue?',
  explanation: {
    detailed: T`Auf der peritektischen Waagrechten reagiert die Schmelze mit den schon vorhandenen α-Mischkristallen zur neuen Phase β: $S + \alpha \to \beta$. Die neue Phase β wächst als Hülle um die alte Phase α, die sich dabei auflöst.`,
    short: T`$S + \alpha \to \beta$.`,
  },
  cards: ['wk-zd-peritektikum'],
  ref: PERITEKTIKUM,
})

// ---------------------------------------------------------------- Vertiefung, Schritt 2b-2

const KONSTRUKTION = match({
  id: 'wk-zd-konstruktion',
  no: 209,
  level: 2,
  fact: 'zd-konstruktion',
  part: 'abkuehlkurven',
  title: 'Diagramm aus Abkühlkurven',
  prompt: 'Ein Zustandsdiagramm wird aus den Abkühlkurven vieler Legierungen gebaut. Ordne zu, was jedes Merkmal der Kurven im Diagramm ergibt.',
  pairs: [
    { id: 'oben', left: 'oberer Knick einer Legierung', right: 'ein Punkt der Liquidus' },
    { id: 'unten', left: 'unterer Knick einer Legierung mit Linse', right: 'ein Punkt der Solidus' },
    { id: 'rein', left: 'Haltepunkt eines reinen Stoffs', right: 'Anfang der Linien an seiner Achse' },
    { id: 'gleich', left: 'Haltepunkte vieler Legierungen auf gleicher Höhe', right: 'eine Waagrechte' },
    { id: 'schwach', left: 'schwacher Knick im schon festen Zustand', right: 'ein Punkt der Solvus' },
  ],
  traps: [
    { pair: 'oben', right: 'ein Punkt der Solidus', misconception: 'wk-mis-zd-liquidus-solidus' },
    { pair: 'unten', right: 'ein Punkt der Liquidus', misconception: 'wk-mis-zd-liquidus-solidus' },
    { pair: 'schwach', right: 'ein Punkt der Solidus', misconception: 'wk-mis-zd-solvus-solidus' },
  ],
  hint: 'Beim Abkühlen trifft die Senkrechte einer Legierung die Linien von oben nach unten. Welche Linie kommt zuerst, welche liegt ganz im Festen?',
  explanation: {
    detailed: 'Die oberen Knicke der Legierungen ergeben die Liquidus, die unteren Knicke die Solidus. Die Haltepunkte der reinen Stoffe sind die Endpunkte dieser Linien auf den Achsen. Haltepunkte vieler Legierungen auf gleicher Höhe ergeben eine eutektische oder peritektische Waagrechte, schwache Knicke im Festen die Solvus.',
    short: 'Obere Knicke: Liquidus, untere: Solidus, gleiche Haltepunkte: Waagrechte.',
  },
  cards: ['wk-zd-abkuehlkurve'],
  ref: KAPITEL,
})

const TYP_AUS_KURVEN = single({
  id: 'wk-zd-typ-aus-kurven',
  no: 210,
  level: 2,
  fact: 'zd-typ-aus-kurven',
  part: 'abkuehlkurven',
  title: 'Typ aus Abkühlkurven',
  prompt: 'Beim Bau eines Diagramms zeigen die reinen Stoffe je einen Haltepunkt, alle Legierungen dagegen nur zwei Knicke und keinen Haltepunkt. Welcher Typ von Zustandsdiagramm entsteht?',
  correct: { id: 'r', text: 'Vollständig mischbar: Liquidus und Solidus bilden eine Linse' },
  wrong: [
    {
      id: 'f1',
      text: 'Eutektisch: Die Liquidus fällt wie ein V auf eine Waagrechte',
      misconception: 'wk-mis-zd-form-typ',
      why: { detailed: 'Ein eutektisches System hat eine Waagrechte, auf der die Restschmelze bei einer Temperatur erstarrt. Legierungen, deren Senkrechte sie trifft, zeigen dort einen Haltepunkt.', short: 'Auf einer eutektischen Waagrechten gäbe es Haltepunkte.' },
    },
    {
      id: 'f2',
      text: 'Flüssig und fest unmischbar: zwei Waagrechten bei den Schmelztemperaturen',
      misconception: 'wk-mis-zd-form-typ',
      why: { detailed: 'Unmischbare Stoffe erstarren jeder für sich. Jede Legierung zeigte dann zwei Haltepunkte, bei den Schmelztemperaturen beider Stoffe.', short: 'Unmischbare Legierungen hätten zwei Haltepunkte.' },
    },
    {
      id: 'f3',
      text: 'Peritektisch: eine Waagrechte zwischen den beiden Schmelztemperaturen',
      misconception: 'wk-mis-zd-form-typ',
      why: { detailed: 'Auch auf einer peritektischen Waagrechten bleibt die Temperatur bei den Legierungen stehen, deren Senkrechte sie trifft: Sie zeigen einen Haltepunkt.', short: 'Auf einer peritektischen Waagrechten gäbe es Haltepunkte.' },
    },
    {
      id: 'f4',
      text: 'Eutektisch mit Randlöslichkeit: eine Waagrechte, die vor den Achsen endet',
      misconception: 'wk-mis-zd-form-typ',
      why: { detailed: 'Auch mit Randlöslichkeit gibt es eine eutektische Waagrechte, und die Legierungen zwischen ihren Enden zeigen auf ihr einen Haltepunkt.', short: 'Zwischen den Enden der Waagrechten gäbe es Haltepunkte.' },
    },
  ],
  hint: 'Welche Linien eines Diagramms erzeugen bei einer Legierung einen Haltepunkt, welche nur einen Knick?',
  explanation: {
    detailed: 'Haltepunkte entstehen bei Legierungen nur auf Waagrechten. Zeigt keine Legierung einen Haltepunkt, hat das Diagramm keine Waagrechte: Die oberen Knicke ergeben die Liquidus, die unteren die Solidus, und beide verbinden die Schmelztemperaturen der reinen Stoffe zu einer Linse. Die Stoffe sind flüssig und fest vollständig mischbar.',
    short: 'Keine Haltepunkte bei Legierungen: keine Waagrechte, also eine Linse.',
  },
  cards: ['wk-zd-abkuehlkurve', 'wk-zd-typen'],
  ref: KAPITEL,
})

const UNTEREUTEKTISCH_WEG = multiAt(2)({
  id: 'wk-zd-untereutektisch-weg',
  no: 211,
  fact: 'zd-weg-untereutektisch',
  part: 'zustand-konode',
  title: 'Erstarrungsweg untereutektisch',
  prompt: 'Eine untereutektische Legierung eines Systems, dessen Stoffe sich im Festen nicht lösen, kühlt langsam aus der Schmelze ab. Welche Aussagen stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'An der Liquidus entstehen die ersten Kristalle aus reinem A.',
    'Während die A-Kristalle wachsen, wird die Restschmelze reicher an B.',
    T`Bei der eutektischen Temperatur hat die Restschmelze die Zusammensetzung $c_E$ erreicht.`,
    'Die Restschmelze erstarrt bei der eutektischen Temperatur als Eutektikum.',
  ],
  wrong: [
    { id: 'f1', text: 'Die ersten Kristalle haben genau die Zusammensetzung der Legierung.', misconception: 'wk-mis-zd-erste-kristalle' },
    {
      id: 'f2',
      text: 'Während die Kristalle wachsen, wird die Restschmelze ärmer an B.',
      misconception: 'wk-mis-zd-restschmelze',
      why: { detailed: 'Überlege, welchen Stoff die wachsenden Kristalle aus der Schmelze holen und was deshalb in der Schmelze zurückbleibt.', short: 'Welchen Stoff entziehen die wachsenden Kristalle der Schmelze?' },
    },
    {
      id: 'f3',
      text: 'Die ersten Kristalle sind Mischkristalle aus A mit etwas gelöstem B.',
      misconception: 'wk-mis-zd-primaer-mk',
      why: { detailed: 'Ein Mischkristall braucht Löslichkeit im Festen. Prüfe, was die Aufgabe über die Löslichkeit der beiden Stoffe im Festen sagt.', short: 'Ein Mischkristall braucht Löslichkeit im Festen.' },
    },
  ],
  hint: 'Welche Kristalle können wachsen, wenn sich die Stoffe im Festen nicht lösen? Und was bleibt in der Schmelze zurück?',
  explanation: {
    detailed: T`Untereutektisch heißt: weniger B als $c_E$. An der Liquidus entstehen die ersten Kristalle, hier aus reinem A, weil sich die Stoffe im Festen nicht lösen. Sie wachsen beim Abkühlen und entziehen der Schmelze A: Die Restschmelze wird reicher an B und wandert entlang der Liquidus, bis sie bei der eutektischen Temperatur $c_E$ erreicht. Dann erstarrt sie als Eutektikum; darunter liegen die A-Kristalle im Eutektikum eingebettet.`,
    short: T`Reine A-Kristalle, Restschmelze wandert nach $c_E$, Rest wird Eutektikum.`,
  },
  cards: ['wk-zd-erstarrung'],
  ref: KAPITEL,
})

const AL_CU_EUTEKTIKUM = single({
  id: 'wk-zd-al-cu-eutektikum',
  no: 212,
  level: 2,
  fact: 'zd-al-cu-eutektikum',
  part: 'peritektikum',
  title: 'Eutektikum mit intermetallischer Phase',
  prompt: 'Im System Aluminium-Kupfer erstarrt auf der Aluminiumseite eine Restschmelze eutektisch. Woraus besteht dieses Eutektikum?',
  correct: { id: 'r', text: T`Aus Aluminium-Mischkristallen und der intermetallischen Phase $\ce{Al2Cu}$` },
  wrong: [
    {
      id: 'f1',
      text: 'Aus Aluminium- und Kupfer-Mischkristallen, wie jedes Eutektikum aus zwei Mischkristallen',
      misconception: 'wk-mis-zd-eutektikum-nur-mk',
      why: { detailed: 'Ein Eutektikum muss nicht aus zwei Mischkristallen bestehen: Es kann aus zwei beliebigen festen Phasen bestehen, die gleichzeitig aus der Schmelze entstehen. Welche Phasen kennt das System Aluminium-Kupfer außer den Mischkristallen?', short: 'Ein Eutektikum besteht aus zwei beliebigen festen Phasen.' },
    },
    { id: 'f2', text: 'Aus einer einzigen Phase mit eigenem Gitter, dem Eutektikum selbst', misconception: 'wk-mis-zd-eutektikum-phase' },
    {
      id: 'f3',
      text: 'Aus Kristallen von reinem Aluminium und reinem Kupfer nebeneinander',
      misconception: 'wk-mis-zd-eutektikum-nur-mk',
      why: { detailed: 'Kristalle aus reinen Stoffen entstehen nur, wenn sich die Stoffe im Festen gar nicht lösen. Aluminium löst aber etwas Kupfer.', short: 'Reine Kristalle nur bei Unlöslichkeit im Festen.' },
    },
    {
      id: 'f4',
      text: 'Nur aus Aluminium-Mischkristallen, die wie die Primärkristalle erstarren',
      misconception: 'wk-mis-zd-eutektikum-phase',
      why: { detailed: 'Auf der eutektischen Waagrechten entstehen immer zwei feste Phasen zugleich. Aus einer einzigen Kristallart besteht ein Eutektikum nie.', short: 'Ein Eutektikum besteht immer aus zwei Phasen.' },
    },
  ],
  hint: 'Ein Eutektikum besteht aus zwei festen Phasen. Welche feste Phase bildet Aluminium mit etwas Kupfer, und welche Verbindung kennt das System Aluminium-Kupfer?',
  explanation: {
    detailed: T`Ein Eutektikum besteht aus zwei festen Phasen, die gleichzeitig aus der Schmelze entstehen. Das müssen keine Mischkristalle oder reinen Metalle sein: Auf der Aluminiumseite des Systems Aluminium-Kupfer erstarrt die Restschmelze zu Aluminium-Mischkristallen und der intermetallischen Phase $\ce{Al2Cu}$.`,
    short: T`Aluminium-Mischkristalle und $\ce{Al2Cu}$.`,
  },
  cards: ['wk-zd-peritektikum'],
  ref: KAPITEL,
})

const AL_CU_AUSSCHEIDUNG = single({
  id: 'wk-zd-al-cu-ausscheidung',
  no: 213,
  level: 2,
  fact: 'zd-al-cu-ausscheidung',
  part: 'peritektikum',
  title: 'Ausscheidung im Aluminium',
  prompt: 'Ein Aluminium-Mischkristall mit etwas Kupfer kühlt langsam ab und schneidet dabei die Solvus. Was geschieht?',
  correct: { id: 'r', text: T`Kupfer scheidet sich als $\ce{Al2Cu}$ aus dem Mischkristall aus` },
  wrong: [
    {
      id: 'f1',
      text: T`Kupfer scheidet sich als $\ce{Al2Cu}$ aus, und die Legierung wird dadurch weicher`,
      misconception: 'wk-mis-zd-ausscheidung-weich',
      why: { detailed: 'Ausgeschiedene Teilchen behindern die Versetzungen, weicher wird eine Legierung dadurch nicht. Wie stark sie fester wird, hängt davon ab, wie groß und wie fein verteilt die Teilchen sind.', short: 'Ausscheidungen machen nicht weicher.' },
    },
    { id: 'f2', text: 'Der Mischkristall nimmt beim weiteren Abkühlen noch mehr Kupfer auf', misconception: 'wk-mis-zd-loeslichkeit-steigt' },
    {
      id: 'f3',
      text: 'Die Legierung beginnt an der Solvus zu schmelzen',
      misconception: 'wk-mis-zd-solvus-solidus',
      why: { detailed: 'Beim Abkühlen schmilzt nichts. Die Solvus liegt ganz im Festen und zeigt, wie viel Kupfer der Mischkristall höchstens lösen kann.', short: 'Die Solvus liegt ganz im Festen.' },
    },
    {
      id: 'f4',
      text: T`Der Rest erstarrt als Eutektikum aus Aluminium und $\ce{Al2Cu}$`,
      misconception: 'wk-mis-zd-eutektikum-ohne-waagrechte',
      why: { detailed: 'Ein Eutektikum entsteht nur aus Schmelze auf der eutektischen Waagrechten. An der Solvus ist die Legierung schon ganz fest.', short: 'An der Solvus ist keine Schmelze mehr da.' },
    },
  ],
  hint: 'Wie ändert sich die Löslichkeit von Kupfer im Aluminium beim Abkühlen, und wohin geht das Kupfer, das nicht mehr gelöst bleiben kann?',
  explanation: {
    detailed: T`Beim Abkühlen sinkt die Löslichkeit von Kupfer im Aluminium. Unter der Solvus kann der Mischkristall nicht mehr alles Kupfer gelöst halten: Es scheidet sich als intermetallische Phase $\ce{Al2Cu}$ aus. Weicher wird die Legierung dadurch nicht. Beim langsamen Abkühlen entstehen aber nur wenige große Teilchen, die kaum wirken; deutlich fester machen viele feine Teilchen nach Abschrecken und Auslagern (Kapitel 6).`,
    short: T`$\ce{Al2Cu}$ scheidet sich aus, weil die Löslichkeit sinkt.`,
  },
  cards: ['wk-zd-peritektikum'],
  ref: INTERMETALL,
})

const AL_CU_SCHICHTEN = single({
  id: 'wk-zd-al-cu-schichten',
  no: 214,
  level: 2,
  fact: 'zd-al-cu-schichten',
  part: 'peritektikum',
  title: 'Aluminium an Kupfer',
  prompt: 'Ein Aluminium- und ein Kupferblock werden warm aneinandergepresst und lange so gehalten, ohne zu schmelzen. Was entsteht an der Grenzfläche?',
  correct: { id: 'r', text: 'Mehrere Schichten intermetallischer Phasen, mit Zeit und Temperatur dicker' },
  wrong: [
    { id: 'f1', text: 'Ein einziger Mischkristall, der nach einiger Zeit beide Blöcke vollständig durchdringt', misconception: 'wk-mis-zd-metalle-immer' },
    {
      id: 'f2',
      text: 'Nichts, denn in festen Metallen wandern keine Atome',
      misconception: 'wk-mis-zd-keine-diffusion',
      why: { detailed: 'Auch in festen Metallen wandern Atome, wenn es warm genug ist: Sie springen von Platz zu Platz im Gitter. Diesen Vorgang nennt man Diffusion.', short: 'Auch im Festen wandern Atome.' },
    },
    {
      id: 'f3',
      text: 'Eine einzige Schicht, deren Zusammensetzung sich gleichmäßig von Aluminium bis Kupfer ändert',
      misconception: 'wk-mis-zd-intermetallisch-beliebig',
      why: { detailed: 'Intermetallische Phasen haben eine feste Zusammensetzung und lassen sich nicht stufenlos verändern. Ein gleichmäßiger Übergang aus ihnen ist deshalb nicht möglich.', short: 'Intermetallische Phasen haben eine feste Zusammensetzung.' },
    },
    { id: 'f4', text: 'Eine weiche Zwischenschicht, die die Verbindung besonders zäh und verformbar macht', misconception: 'wk-mis-zd-intermetallisch-duktil' },
  ],
  hint: 'Wandern im warmen, festen Metall Atome über die Grenzfläche? Welche Phasen kennt das System Aluminium-Kupfer außer den Mischkristallen?',
  explanation: {
    detailed: 'Im warmen, festen Metall wandern Atome über die Grenzfläche (Diffusion). Dabei wachsen dort mehrere Schichten intermetallischer Phasen, jede mit eigener, fester Zusammensetzung. Je länger und je heißer, desto weiter kommen die Atome und desto dicker werden die Schichten.',
    short: 'Intermetallische Schichten, die mit Zeit und Temperatur wachsen.',
  },
  cards: ['wk-zd-peritektikum'],
  ref: INTERMETALL,
})

const KRISTALLE_WANDERN = single({
  id: 'wk-zd-kristalle-wandern',
  no: 215,
  level: 2,
  fact: 'zd-kristalle-wandern',
  part: 'zustand-konode',
  title: 'Mischkristalle beim Erstarren',
  prompt: 'Eine Legierung eines Systems mit Linse erstarrt sehr langsam, also im Gleichgewicht. Wie ändert sich die Zusammensetzung ihrer Mischkristalle von der Liquidus bis zur Solidus?',
  correct: { id: 'r', text: 'Sie wandert entlang der Solidus und erreicht an der Solidus die Zusammensetzung der Legierung' },
  wrong: [
    { id: 'f1', text: 'Sie entspricht von Anfang an und die ganze Zeit der Zusammensetzung der Legierung', misconception: 'wk-mis-zd-erste-kristalle' },
    {
      id: 'f2',
      text: 'Sie wandert entlang der Liquidus, bis die ganze Schmelze verbraucht ist',
      misconception: 'wk-mis-zd-konode-enden',
      why: { detailed: 'Auf der Liquidus liegt das Ende der Konode, das zur Schmelze gehört. Die Kristalle liest man am anderen Ende ab.', short: 'Auf der Liquidus liegt die Schmelze.' },
    },
    {
      id: 'f3',
      text: 'Sie bleibt, wie die ersten Kristalle waren; neue Schichten lagern sich nur außen an',
      misconception: 'wk-mis-zd-schnell',
      why: { detailed: 'So ungleich zusammengesetzte Kristalle bleiben nur, wenn schnell abgekühlt wird. Im Gleichgewicht gleichen wandernde Atome die Zusammensetzung im ganzen Kristall immer wieder aus.', short: 'Ungleiche Kristalle bleiben nur bei schnellem Abkühlen.' },
    },
    { id: 'f4', text: 'Die Kristalle sind zuerst reiner höher schmelzender Stoff und lösen den anderen erst an der Solidus', misconception: 'wk-mis-zd-rein-zuerst' },
  ],
  hint: 'Zieh bei einigen Temperaturen zwischen Liquidus und Solidus die Konode. Wo liegt jeweils das Ende der Kristalle?',
  explanation: {
    detailed: 'Bei jeder Temperatur zwischen Liquidus und Solidus liest man die Kristalle am Ende der Konode auf der Solidus ab. Beim Abkühlen wandert dieses Ende entlang der Solidus, die Schmelze entlang der Liquidus. An der Solidus ist die letzte Schmelze verbraucht, und die Mischkristalle haben die Zusammensetzung der Legierung. Im Gleichgewicht gleichen wandernde Atome die Kristalle dabei immer wieder aus.',
    short: 'Entlang der Solidus bis zur Zusammensetzung der Legierung.',
  },
  cards: ['wk-zd-konode'],
  ref: KAPITEL,
})

// ================================================================ Klausurniveau

const ABGESCHRECKT = single({
  id: 'wk-zd-abgeschreckt',
  no: 301,
  level: 3,
  fact: 'zd-praxis',
  part: 'begriffe',
  title: 'Abgeschreckt',
  prompt: 'Ein Gussteil wurde gleich nach dem Erstarren in Wasser abgeschreckt. Was sagt das Zustandsdiagramm seiner Legierung über das Gefüge bei Raumtemperatur?',
  correct: { id: 'r', text: 'Nur das Gleichgewicht; nach dem Abschrecken kann das Gefüge davon abweichen' },
  wrong: [
    { id: 'f1', text: 'Genau das Gefüge, das das Diagramm bei Raumtemperatur zeigt', misconception: 'wk-mis-zd-schnell' },
    { id: 'f2', text: 'Das Gefüge stimmt genau, nur die Temperaturen der Linien verschieben sich durch das Abschrecken etwas', misconception: 'wk-mis-zd-schnell' },
    {
      id: 'f3',
      text: 'Gar nichts, weil Zustandsdiagramme nur für reine Metalle gelten',
      misconception: 'wk-mis-zd-gueltigkeit',
      why: { detailed: 'Zustandsdiagramme sind gerade für Legierungen gemacht. Die Einschränkung betrifft die Bedingungen: Gleichgewicht, Normaldruck, keine Verunreinigungen.', short: 'Zustandsdiagramme sind für Legierungen gemacht.' },
    },
    {
      id: 'f4',
      text: 'Alles, solange der Druck beim Abschrecken gleich bleibt; die Geschwindigkeit ist egal',
      misconception: 'wk-mis-zd-schnell',
      why: { detailed: 'Der Druck ist nur eine der Bedingungen. Ebenso nötig ist eine sehr langsame Temperaturänderung, und genau die fehlt beim Abschrecken.', short: 'Auch die langsame Abkühlung gehört zu den Bedingungen.' },
    },
  ],
  hint: 'Unter welcher Bedingung gilt ein Zustandsdiagramm, und ist sie beim Abschrecken erfüllt?',
  explanation: {
    detailed: 'Ein Zustandsdiagramm beschreibt das Gleichgewicht. Beim Abschrecken bleibt den Atomen keine Zeit für die Diffusion, die das Gleichgewicht braucht: Das Gefüge kann deutlich vom Diagramm abweichen. Das Diagramm zeigt nur, was sich bei sehr langsamer Abkühlung einstellen würde.',
    short: 'Das Diagramm zeigt nur das Gleichgewicht.',
  },
  cards: ['wk-zd-begriffe'],
  ref: BLATT,
})

const CUNI30 = multiAt(3)({
  id: 'wk-zd-cuni30',
  no: 302,
  fact: 'zd-kurzname',
  part: 'begriffe',
  title: 'Kurzname',
  prompt: 'Welche Aussagen über die Legierung CuNi30 stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Sie enthält 30 % Nickel, gerechnet in Gewichtsprozent.',
    'Kupfer ist das Grundmetall und macht 70 % aus.',
    'Im Diagramm Cu-Ni mit dem Anteil Ni auf der Achse liegt sie bei 30 %.',
  ],
  wrong: [
    { id: 'f1', text: 'Sie enthält 30 % Kupfer und 70 % Nickel.', misconception: 'wk-mis-zd-kurzname' },
    {
      id: 'f2',
      text: 'Die 30 bedeutet 30 Atomprozent Nickel.',
      misconception: 'wk-mis-zd-kurzname',
      why: { detailed: 'Die Zahl im Kurznamen ist ein Gewichtsanteil, genau wie die Achse der Zustandsdiagramme. Atomprozent zählen Atome und ergeben eine andere Zahl.', short: 'Kurznamen nennen Gewichtsprozent.' },
    },
    {
      id: 'f3',
      text: 'Im Diagramm Cu-Ni mit dem Anteil Ni auf der Achse liegt sie bei 70 %.',
      misconception: 'wk-mis-zd-achse',
      why: { detailed: 'Die Achse zeigt den Anteil des rechten Stoffs, hier Nickel. Eine Legierung mit 30 % Nickel liegt also bei 30 %, nahe der Kupferseite.', short: 'Die Achse zählt den Anteil von Ni.' },
    },
  ],
  hint: 'Welches Element steht vorn, und zu welchem gehört die Zahl?',
  explanation: {
    detailed: 'CuNi30 ist Kupfer als Grundmetall mit 30 % Nickel in Gewichtsprozent, der Rest von 70 % ist Kupfer. Im Diagramm Cu-Ni, dessen Achse den Anteil von Nickel zeigt, liegt sie bei 30 %.',
    short: '70 % Cu, 30 % Ni (Gew.-%), auf der Achse bei 30 %.',
  },
  cards: ['wk-zd-begriffe'],
  ref: KAPITEL,
})

const RAND_DEUTEN = single({
  id: 'wk-zd-rand-deuten',
  no: 303,
  level: 3,
  fact: 'zd-randloeslichkeit',
  part: 'typen',
  title: 'Randlöslichkeit deuten',
  prompt: 'In einem Diagramm A-B hat die Liquidus einen tiefsten Punkt; die Waagrechte darunter endet bei 10 % und bei 90 % B. Was folgt daraus für den festen Zustand bei der eutektischen Temperatur?',
  correct: { id: 'r', text: 'A löst höchstens 10 % B und B höchstens 10 % A; dazwischen liegen zwei Mischkristallarten nebeneinander' },
  wrong: [
    { id: 'f1', text: 'A und B lösen sich im Festen gar nicht; es bilden sich nur reine A- und B-Kristalle', misconception: 'wk-mis-zd-randloeslichkeit' },
    {
      id: 'f2',
      text: 'A und B lösen sich im Festen vollständig, es gibt nur einen Mischkristall',
      misconception: 'wk-mis-zd-form-typ',
      why: { detailed: 'Bei vollständiger Löslichkeit gäbe es keine Waagrechte. Die Waagrechte zeigt eine Mischungslücke: Zwischen ihren Enden liegen zwei feste Phasen nebeneinander vor.', short: 'Eine Waagrechte schließt vollständige Löslichkeit aus.' },
    },
    {
      id: 'f3',
      text: 'A löst höchstens 10 % B, und B löst bis zu 90 % A',
      misconception: 'wk-mis-zd-achse',
      why: { detailed: T`Die Achse zeigt den Anteil von B. Am rechten Ende bei $90\,\%$ B enthält der B-reiche Mischkristall also $100\,\% - 90\,\%$ A, nicht $90\,\%$ A.`, short: T`Rechts gilt: Anteil von A $= 100\,\%$ minus Anteil von B.` },
    },
    { id: 'f4', text: 'Die Löslichkeit ist bei Raumtemperatur größer als bei der eutektischen Temperatur', misconception: 'wk-mis-zd-loeslichkeit-steigt' },
  ],
  hint: 'Was liegt links vom linken Ende der Waagrechten, was rechts vom rechten? Und wie viel A steckt in einer Legierung mit 90 % B?',
  explanation: {
    detailed: 'Die Waagrechte endet vor den Achsen: begrenzte Löslichkeit im Festen. Links vom Ende bei 10 % B liegt das Randfeld α (A mit bis zu 10 % B), rechts vom Ende bei 90 % B das Randfeld β (B mit bis zu 10 % A). Dazwischen liegen α und β nebeneinander vor. Beim Abkühlen sinkt die Löslichkeit weiter.',
    short: 'Je bis 10 % gelöst, dazwischen α + β.',
  },
  cards: ['wk-zd-typen'],
  ref: BLATT,
})

const GITTER_VERSCHIEDEN = single({
  id: 'wk-zd-gitter-verschieden',
  no: 304,
  level: 3,
  fact: 'zd-loeslichkeit-gitter',
  part: 'typen',
  title: 'Verschiedene Gitter',
  prompt: 'Zwei Metalle haben verschiedene Gitter. Welcher Typ von Zustandsdiagramm ist für sie ausgeschlossen?',
  correct: { id: 'r', text: 'Die Linse, also vollständige Löslichkeit im festen Zustand' },
  wrong: [
    {
      id: 'f1',
      text: 'Das eutektische System mit begrenzter Löslichkeit im Festen',
      misconception: 'wk-mis-zd-gitter-verschieden',
      why: { detailed: 'Begrenzte Löslichkeit im Festen ist auch bei verschiedenen Gittern möglich: Jedes Metall löst dann ein wenig vom anderen in seinem eigenen Gitter. Dieser Typ ist also nicht ausgeschlossen.', short: 'Begrenzte Löslichkeit geht auch bei verschiedenen Gittern.' },
    },
    {
      id: 'f2',
      text: 'Das eutektische System ohne jede Löslichkeit im Festen',
      misconception: 'wk-mis-zd-gitter-verschieden',
      why: { detailed: 'Lösen sich zwei Metalle im Festen gar nicht, kristallisiert jedes in seinem eigenen Gitter. Verschiedene Gitter stehen dem nicht im Weg.', short: 'Unlöslichkeit im Festen verträgt sich mit verschiedenen Gittern.' },
    },
    {
      id: 'f3',
      text: 'Das peritektische System mit zwei Mischkristallarten',
      misconception: 'wk-mis-zd-gitter-verschieden',
      why: { detailed: 'Zwei Mischkristallarten mit je einem eigenen Gitter sind auch bei verschiedenen Gittern der Ausgangsstoffe möglich. Dieser Typ ist also nicht ausgeschlossen.', short: 'Zwei Mischkristallarten gehen auch bei verschiedenen Gittern.' },
    },
    { id: 'f4', text: 'Keiner, für die Löslichkeit spielt das Gitter keine Rolle', misconception: 'wk-mis-zd-gitter-verschieden' },
  ],
  hint: 'Was braucht ein Mischkristall, der bei jeder Zusammensetzung nur ein einziges Gitter hat?',
  explanation: {
    detailed: 'Eine lückenlose Reihe von Mischkristallen (die Linse) braucht dasselbe Gitter und ähnlich große Atome: Von reinem A bis reinem B muss es ein einziges Gitter sein. Bei verschiedenen Gittern ist die Löslichkeit im Festen immer begrenzt; eutektische oder peritektische Systeme bleiben möglich.',
    short: 'Die Linse braucht dasselbe Gitter.',
  },
  cards: ['wk-zd-typen'],
  ref: EINTEILUNG,
})

const SOLVUS_GESCHNITTEN = single({
  id: 'wk-zd-solvus-geschnitten',
  no: 305,
  level: 3,
  fact: 'zd-solvus',
  part: 'felder-linien',
  title: 'Vom Randfeld ins Zweiphasenfeld',
  prompt: 'Eine Legierung liegt bei 600 °C im Randfeld α und bei 300 °C im Feld α + β. Was ist beim langsamen Abkühlen dazwischen geschehen?',
  correct: { id: 'r', text: 'Sie hat die Solvus geschnitten: α löst weniger B, β scheidet sich aus' },
  wrong: [
    { id: 'f1', text: 'Sie hat die Solidus geschnitten und ist dabei erst ganz erstarrt', misconception: 'wk-mis-zd-solvus-solidus' },
    { id: 'f2', text: 'Die Löslichkeit von B in α ist gestiegen, deshalb kam β hinzu', misconception: 'wk-mis-zd-loeslichkeit-steigt' },
    { id: 'f3', text: 'Sie hat die eutektische Waagrechte überquert, der Rest erstarrte als Eutektikum', misconception: 'wk-mis-zd-eutektikum-ohne-waagrechte' },
    { id: 'f4', text: 'Die Ausscheidung von β hat die Legierung weicher gemacht, weil α Atome verlor', misconception: 'wk-mis-zd-ausscheidung-weich' },
  ],
  hint: 'Bei 600 °C ist die Legierung schon ganz fest. Welche Linie trennt ein Randfeld vom Feld mit zwei Kristallarten?',
  explanation: {
    detailed: 'Im Randfeld α ist B ganz im Gitter von A gelöst. Beim Abkühlen sinkt die Löslichkeit; an der Solvus ist α gesättigt, darunter scheidet sich β aus dem Mischkristall aus. Eutektikum kann sich nicht bilden, denn bei 600 °C war keine Schmelze mehr da. Feine Ausscheidungen machen die Legierung eher fester.',
    short: 'Solvus geschnitten: β scheidet sich aus α aus.',
  },
  cards: ['wk-zd-felder'],
  ref: BLATT,
})

const KONODE_AUSSAGEN = multiAt(3)({
  id: 'wk-zd-konode-aussagen',
  no: 306,
  fact: 'zd-konode',
  part: 'zustand-konode',
  title: 'Im Feld mit Schmelze und Kristallen',
  prompt: T`Eine Legierung liegt bei einer Temperatur im Feld $S + \alpha$ eines Systems mit Linse. Welche Aussagen stimmen? Wähle alle richtigen Aussagen.`,
  correct: [
    'Die Zusammensetzung der Schmelze liest man am Ende der Konode auf der Liquidus ab.',
    'Die Zusammensetzung der α-Mischkristalle liest man am Ende der Konode auf der Solidus ab.',
    'Die Legierung selbst liegt zwischen den beiden Enden der Konode.',
    'Beim weiteren Abkühlen ändern Schmelze und Kristalle ihre Zusammensetzung entlang Liquidus und Solidus.',
  ],
  wrong: [
    { id: 'f1', text: 'Die α-Mischkristalle haben die Zusammensetzung der Legierung.', misconception: 'wk-mis-zd-erste-kristalle' },
    { id: 'f2', text: 'Die Schmelze liegt am Ende der Konode auf der Solidus.', misconception: 'wk-mis-zd-konode-enden' },
    { id: 'f3', text: 'Die Konode verläuft senkrecht durch den Punkt der Legierung.', misconception: 'wk-mis-zd-konode-senkrecht' },
  ],
  hint: 'Die Konode ist die Waagrechte durch den Punkt. Welche Linie begrenzt das Feld zur Schmelze hin, welche zu den Kristallen?',
  explanation: {
    detailed: 'Die Konode verläuft waagrecht durch den Punkt bis zu den Grenzen des Felds. Am Ende auf der Liquidus liest man die Schmelze ab, am Ende auf der Solidus die α-Mischkristalle; die Legierung liegt dazwischen. Beim Abkühlen wandern beide Enden entlang ihrer Linien.',
    short: 'Schmelze auf der Liquidus, α auf der Solidus, Legierung dazwischen.',
  },
  cards: ['wk-zd-konode'],
  ref: KAPITEL,
})

const EUTEKTISCH_KURVE = single({
  id: 'wk-zd-eutektisch-kurve',
  no: 307,
  level: 3,
  fact: 'zd-eutektisch-kurve',
  part: 'abkuehlkurven',
  title: 'Eutektische Zusammensetzung',
  prompt: 'Eine Legierung hat genau die eutektische Zusammensetzung. Was zeigt ihre Abkühlkurve, und warum?',
  correct: { id: 'r', text: 'Nur einen Haltepunkt, denn alles erstarrt bei einer Temperatur' },
  wrong: [
    { id: 'f1', text: 'Erst einen Knick, dann einen Haltepunkt, weil zuerst Primärkristalle wachsen', misconception: 'wk-mis-zd-eutektisch-primaer' },
    {
      id: 'f2',
      text: 'Zwei Knicke, weil jede Legierung über einen Temperaturbereich erstarrt',
      misconception: 'wk-mis-zd-legierung-intervall',
      why: { detailed: 'Nicht jede Legierung erstarrt über einen Bereich. Prüfe, wo die Senkrechte durch den eutektischen Punkt die Liquidus trifft und was dort mit der Schmelze geschieht.', short: 'Nicht jede Legierung erstarrt über einen Bereich.' },
    },
    { id: 'f3', text: 'Einen Haltepunkt bei der höchsten Schmelztemperatur des Systems', misconception: 'wk-mis-zd-eutektikum-hoch' },
    {
      id: 'f4',
      text: 'Gar keine Besonderheit, die Kurve fällt gleichmäßig weiter',
      misconception: 'wk-mis-zd-keine-waerme',
      why: { detailed: 'Beim Erstarren wird Kristallisationswärme frei. Erstarrt alles bei einer Temperatur, bleibt die Temperatur so lange stehen.', short: 'Erstarren gibt Wärme ab und hält die Temperatur auf.' },
    },
  ],
  hint: 'Wo trifft die Senkrechte durch den eutektischen Punkt die Liquidus?',
  explanation: {
    detailed: 'Die Senkrechte durch den eutektischen Punkt trifft die Liquidus erst im eutektischen Punkt selbst, auf der Waagrechten. Die ganze Schmelze erstarrt dort bei einer Temperatur gleichzeitig zu zwei festen Phasen: ein Haltepunkt wie bei einem reinen Stoff, und das bei der niedrigsten Schmelztemperatur des Systems.',
    short: 'Ein Haltepunkt bei der eutektischen Temperatur.',
  },
  cards: ['wk-zd-abkuehlkurve'],
  ref: KAPITEL,
})

const INTERMETALLISCH = single({
  id: 'wk-zd-intermetallisch',
  no: 308,
  level: 3,
  fact: 'zd-intermetallisch',
  part: 'peritektikum',
  title: 'Intermetallische Phase',
  prompt: T`Was ist typisch für eine intermetallische Phase wie $\ce{CuAl2}$?`,
  correct: { id: 'r', text: 'Ein eigenes Gitter, eine feste Zusammensetzung und große Sprödigkeit' },
  wrong: [
    { id: 'f1', text: 'Sie ist besonders gut verformbar, weil sie nur aus Metallen besteht', misconception: 'wk-mis-zd-intermetallisch-duktil' },
    { id: 'f2', text: 'Sie kann jede Zusammensetzung haben, wie ein Mischkristall', misconception: 'wk-mis-zd-intermetallisch-beliebig' },
    {
      id: 'f3',
      text: 'Sie hat das Gitter des Aluminiums, in dem das Kupfer gelöst ist',
      misconception: 'wk-mis-zd-intermetallisch-beliebig',
      why: { detailed: 'Kupfer, das im Gitter des Aluminiums gelöst ist, bildet einen Mischkristall. Eine intermetallische Phase hat dagegen ein eigenes Gitter, das keiner der beiden Stoffe allein hat.', short: 'Gelöst im Gitter des Grundmetalls wäre ein Mischkristall.' },
    },
    { id: 'f4', text: 'Fein ausgeschieden macht sie das Aluminium weicher und besser verformbar', misconception: 'wk-mis-zd-ausscheidung-weich' },
  ],
  hint: 'Worin unterscheidet sich eine Verbindung mit fester Formel von einem Mischkristall?',
  explanation: {
    detailed: T`Intermetallische Phasen wie $\ce{CuAl2}$ haben ein eigenes Gitter und eine feste Zusammensetzung, ähnlich einer chemischen Verbindung, und sind fast immer spröde. Fein im Aluminium ausgeschieden behindern sie die Versetzungen und machen die Legierung fester.`,
    short: 'Eigenes Gitter, feste Zusammensetzung, spröde.',
  },
  cards: ['wk-zd-peritektikum'],
  ref: INTERMETALL,
})

// ---------------------------------------------------------------- Klausurniveau, Schritt 2b-2

const RAND_WEG = order({
  id: 'wk-zd-rand-weg',
  no: 309,
  level: 3,
  fact: 'zd-weg-randfeld',
  part: 'zustand-konode',
  title: 'Erstarrungsweg im Randfeld',
  prompt: 'In einem eutektischen System mit Randlöslichkeit liegt eine Legierung mit wenig B links vom Ende der eutektischen Waagrechten; ihre Senkrechte schneidet weiter unten die Solvus. Bring die Stadien beim langsamen Abkühlen in die richtige Reihenfolge.',
  items: [
    { id: 'schmelze', text: 'nur Schmelze über der Liquidus' },
    { id: 'liquidus', text: 'an der Liquidus wachsen die ersten α-Mischkristalle' },
    { id: 'solidus', text: 'an der Solidus ist alles zu α erstarrt, ganz ohne Eutektikum' },
    { id: 'alpha', text: 'im Randfeld bleibt B vollständig im α-Mischkristall gelöst' },
    { id: 'solvus', text: 'unter der Solvus scheidet sich β aus dem α-Mischkristall aus' },
  ],
  first: 'zuerst (heiß)',
  last: 'zuletzt (kalt)',
  traps: [
    { kind: 'reversed', misconception: 'wk-mis-zd-liquidus-solidus' },
    { kind: 'swap', before: 'solvus', after: 'solidus', misconception: 'wk-mis-zd-solvus-solidus' },
  ],
  hint: 'Gehe die Senkrechte der Legierung von oben nach unten durch: Welche Linien trifft sie, und welche verfehlt sie?',
  explanation: {
    detailed: 'Über der Liquidus ist alles flüssig. An der Liquidus beginnen α-Mischkristalle zu wachsen, an der Solidus ist alles zu α erstarrt; die eutektische Waagrechte trifft die Senkrechte nicht, deshalb entsteht kein Eutektikum. Im Randfeld bleibt B gelöst. Weil die Löslichkeit beim Abkühlen sinkt, ist α an der Solvus gesättigt, und darunter scheidet sich β aus.',
    short: 'Schmelze, α wächst, alles α, B gelöst, β scheidet sich aus.',
  },
  cards: ['wk-zd-erstarrung'],
  ref: BLATT,
})

const UEBEREUTEKTISCH = multiAt(3)({
  id: 'wk-zd-uebereutektisch',
  no: 310,
  fact: 'zd-weg-uebereutektisch',
  part: 'zustand-konode',
  title: 'Erstarrungsweg übereutektisch',
  prompt: 'Eine übereutektische Legierung eines eutektischen Systems mit Randlöslichkeit, deren Senkrechte die eutektische Waagrechte trifft, kühlt langsam ab. Welche Aussagen stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Als erste Kristalle wachsen an der Liquidus β-Mischkristalle.',
    T`Die Restschmelze wird ärmer an B, bis sie bei der eutektischen Temperatur $c_E$ erreicht.`,
    'Direkt unter der eutektischen Temperatur liegen β-Primärkristalle in einem Eutektikum aus α und β vor.',
  ],
  wrong: [
    {
      id: 'f1',
      text: 'Als erste Kristalle wachsen an der Liquidus α-Mischkristalle.',
      misconception: 'wk-mis-zd-unter-ueber',
      why: { detailed: 'Zuerst wachsen die Kristalle der Seite des eutektischen Punkts, auf der die Legierung liegt. Prüfe, ob „über“ hier mehr oder weniger B heißt.', short: 'Auf welcher Seite des eutektischen Punkts liegt die Legierung?' },
    },
    {
      id: 'f2',
      text: T`Die Restschmelze wird reicher an B und entfernt sich dabei von $c_E$.`,
      misconception: 'wk-mis-zd-restschmelze',
      why: { detailed: 'Überlege, welchen Stoff die wachsenden Primärkristalle der Schmelze vor allem entziehen und wohin die Restschmelze deshalb entlang der Liquidus wandert.', short: 'Welchen Stoff entziehen die Primärkristalle der Schmelze?' },
    },
    { id: 'f3', text: 'Das Eutektikum ist dabei eine eigene, dritte Phase neben α und β.', misconception: 'wk-mis-zd-eutektikum-phase' },
    { id: 'f4', text: 'Übereutektisch heißt, dass sie über der eutektischen Temperatur ganz erstarrt.', misconception: 'wk-mis-zd-untereutektisch-temperatur' },
  ],
  hint: T`Liegt die Legierung links oder rechts von $c_E$? Welche Kristalle grenzen auf dieser Seite an das Feld der Schmelze, und was entziehen sie ihr?`,
  explanation: {
    detailed: T`Übereutektisch heißt: mehr B als $c_E$, die Legierung liegt rechts vom eutektischen Punkt. An der Liquidus wachsen deshalb zuerst β-Mischkristalle. Sie entziehen der Schmelze vor allem B, die Restschmelze wird ärmer an B und wandert entlang der Liquidus nach $c_E$. Bei der eutektischen Temperatur erstarrt sie als Eutektikum, einem Gefüge aus den zwei Phasen α und β; darunter liegen β-Primärkristalle im Eutektikum.`,
    short: T`β wächst zuerst, Restschmelze wandert nach $c_E$, Rest wird Eutektikum aus α und β.`,
  },
  cards: ['wk-zd-erstarrung'],
  ref: KAPITEL,
})

const BI_CD = phaseSystemById('bi-cd')!
const BI_CD_EUTEKTISCH = BI_CD.type === 'eutectic' ? BI_CD.cE : NaN
const BI_CD_LEGIERUNG = BI_CD_EUTEKTISCH / 2
const BI_CD_PRIMAER = single({
  id: 'wk-zd-bi-cd-primaer',
  no: 311,
  level: 3,
  fact: 'zd-bi-cd',
  part: 'typen',
  title: 'Primärkristalle bei Bi-Cd',
  prompt: T`Bismut und Cadmium lösen sich im Festen nicht ineinander; der eutektische Punkt liegt bei $${BI_CD_EUTEKTISCH}\,\%$ Cd. Welche Kristalle entstehen beim Abkühlen einer Legierung mit $${BI_CD_LEGIERUNG}\,\%$ Cd zuerst?`,
  correct: { id: 'r', text: 'Kristalle aus reinem Bismut, ganz ohne gelöstes Cadmium' },
  wrong: [
    {
      id: 'f1',
      text: 'Bismut-Mischkristalle mit etwas gelöstem Cadmium',
      misconception: 'wk-mis-zd-primaer-mk',
      why: { detailed: 'Ein Mischkristall braucht Löslichkeit im Festen: Der eine Stoff muss den anderen in sein Gitter aufnehmen. Prüfe, was die Aufgabe über die Löslichkeit sagt.', short: 'Ein Mischkristall braucht Löslichkeit im Festen.' },
    },
    {
      id: 'f2',
      text: 'Kristalle aus reinem Cadmium, ganz ohne gelöstes Bismut',
      misconception: 'wk-mis-zd-unter-ueber',
      why: { detailed: 'Zuerst wachsen Kristalle des Stoffs, auf dessen Seite des eutektischen Punkts die Legierung liegt. Vergleiche ihren Anteil Cadmium mit dem eutektischen.', short: 'Auf welcher Seite des eutektischen Punkts liegt die Legierung?' },
    },
    {
      id: 'f3',
      text: T`Mischkristalle mit genau $${BI_CD_LEGIERUNG}\,\%$ Cd, wie die Legierung`,
      misconception: 'wk-mis-zd-erste-kristalle',
      why: { detailed: 'Die ersten Kristalle sind anders zusammengesetzt als die Legierung, aus der sie entstehen. Außerdem braucht ein Mischkristall Löslichkeit im Festen.', short: 'Erste Kristalle haben nicht die Zusammensetzung der Legierung.' },
    },
    {
      id: 'f4',
      text: 'Cadmium-Mischkristalle mit etwas gelöstem Bismut',
      misconception: 'wk-mis-zd-primaer-mk',
      why: { detailed: 'Hier stimmt zweierlei nicht: Mischkristalle brauchen Löslichkeit im Festen, und die Seite des eutektischen Punkts, auf der die Legierung liegt, bestimmt, welcher Stoff zuerst kristallisiert.', short: 'Löslichkeit im Festen und Seite des eutektischen Punkts prüfen.' },
    },
  ],
  hint: 'Liegt die Legierung links oder rechts vom eutektischen Punkt? Und kann ein Stoff den anderen im Festen aufnehmen?',
  explanation: {
    detailed: T`Mit $${BI_CD_LEGIERUNG}\,\%$ Cd liegt die Legierung links vom eutektischen Punkt ($${BI_CD_EUTEKTISCH}\,\%$ Cd), auf der Seite des Bismuts: Sie ist untereutektisch. An der Liquidus wachsen deshalb zuerst Bismutkristalle. Weil sich die Stoffe im Festen nicht lösen, sind es Kristalle aus reinem Bismut, keine Mischkristalle. Die Restschmelze erstarrt bei der eutektischen Temperatur als Eutektikum.`,
    short: 'Reines Bismut, denn die Legierung ist untereutektisch und die Stoffe sind im Festen unlöslich.',
  },
  cards: ['wk-zd-erstarrung'],
  ref: KAPITEL,
})

const INTERVALL_EUTEKTISCH = single({
  id: 'wk-zd-intervall-eutektisch',
  no: 312,
  level: 3,
  fact: 'zd-intervall-eutektisch',
  part: 'abkuehlkurven',
  title: 'Erstarrungsintervall am eutektischen Punkt',
  prompt: T`Wie groß ist das Erstarrungsintervall $\Delta T = T_\text{Liq} - T_\text{Sol}$ einer Legierung mit genau eutektischer Zusammensetzung?`,
  correct: { id: 'r', text: T`Null: Sie erstarrt bei einer einzigen Temperatur, $\Delta T = 0\,\mathrm{K}$` },
  wrong: [
    {
      id: 'f1',
      text: 'So groß wie der Abstand zwischen den Schmelztemperaturen der beiden reinen Stoffe',
      misconception: 'wk-mis-zd-eutektikum-bereich',
      why: { detailed: 'Die Schmelztemperaturen der reinen Stoffe gelten an den Achsen und haben mit der Senkrechten durch den eutektischen Punkt nichts zu tun. Prüfe, wo diese Senkrechte die Liquidus trifft.', short: 'Die Schmelztemperaturen gelten nur an den Achsen.' },
    },
    { id: 'f2', text: 'Am größten von allen Legierungen, weil sie bei der tiefsten Temperatur fertig erstarrt', misconception: 'wk-mis-zd-eutektikum-bereich' },
    {
      id: 'f3',
      text: T`Größer als $0\,\mathrm{K}$, weil jede Legierung über einen Temperaturbereich erstarrt`,
      misconception: 'wk-mis-zd-legierung-intervall',
      why: { detailed: 'Nicht jede Legierung erstarrt über einen Bereich. Prüfe, ob die Senkrechte dieser Legierung beim Abkühlen zwei verschiedene Linien trifft.', short: 'Trifft die Senkrechte zwei verschiedene Linien?' },
    },
    {
      id: 'f4',
      text: 'So groß wie der Abstand von der eutektischen Waagrechten bis zur Solvus darunter',
      misconception: 'wk-mis-zd-solvus-solidus',
      why: { detailed: 'Die Solvus liegt ganz im Festen. Was unter der eutektischen Waagrechten geschieht, gehört nicht mehr zur Erstarrung.', short: 'Unter der Waagrechten ist alles fest.' },
    },
  ],
  hint: 'Wo trifft die Senkrechte durch den eutektischen Punkt die Liquidus, und wo endet die Erstarrung?',
  explanation: {
    detailed: T`Die Senkrechte durch den eutektischen Punkt trifft die Liquidus erst im eutektischen Punkt auf der Waagrechten. Beginn und Ende der Erstarrung fallen zusammen: $T_\text{Liq} = T_\text{Sol} = T_E$, also $\Delta T = 0\,\mathrm{K}$. Die ganze Schmelze erstarrt bei einer Temperatur, die Abkühlkurve zeigt nur einen Haltepunkt. Die anderen Legierungen des Systems erstarren über einen Bereich.`,
    short: T`$T_\text{Liq} = T_\text{Sol} = T_E$, also $\Delta T = 0\,\mathrm{K}$.`,
  },
  cards: ['wk-zd-erstarrung'],
  ref: KAPITEL,
})

const AUS_KURVEN_DEUTEN = single({
  id: 'wk-zd-aus-kurven-deuten',
  no: 313,
  level: 3,
  fact: 'zd-aus-kurven-deuten',
  part: 'abkuehlkurven',
  title: 'Abkühlkurven deuten',
  prompt: 'Beim Bau eines Diagramms aus Abkühlkurven zeigen die Legierungen mit 20 bis 70 % B einen Haltepunkt bei derselben Temperatur, die unter beiden Schmelztemperaturen liegt; die mit 10 % und 80 % B zeigen keinen. Die Legierung mit 45 % B hat nur diesen Haltepunkt. Was folgt daraus?',
  correct: { id: 'r', text: 'Eutektisch mit Randlöslichkeit: Die Waagrechte endet vor den Achsen, der eutektische Punkt liegt bei 45 % B' },
  wrong: [
    {
      id: 'f1',
      text: 'Eutektisch, im Festen unlöslich: Die Waagrechte reicht über die ganze Breite, der eutektische Punkt liegt bei 45 % B',
      misconception: 'wk-mis-zd-randloeslichkeit',
      why: { detailed: 'Reicht die Waagrechte von Achse zu Achse, trifft sie die Senkrechte jeder Legierung, und jede Legierung zeigt auf ihr einen Haltepunkt. Prüfe, welche Legierungen hier keinen haben.', short: 'Prüfe, welche Legierungen keinen Haltepunkt haben.' },
    },
    {
      id: 'f2',
      text: 'Peritektisch: Eine Waagrechte, die nicht bis zu den Achsen reicht, gehört immer zu einem Peritektikum',
      misconception: 'wk-mis-zd-eu-peri',
      why: { detailed: 'Ob eine Waagrechte eutektisch oder peritektisch ist, entscheidet ihre Höhe: unter beiden Schmelztemperaturen oder zwischen ihnen. Vor den Achsen endet auch eine eutektische Waagrechte, wenn sich die Stoffe im Festen etwas lösen.', short: 'Die Höhe der Waagrechten entscheidet, nicht ihre Länge.' },
    },
    { id: 'f3', text: 'Eutektisch mit Randlöslichkeit, und die Legierung mit 45 % B hat die höchste Schmelztemperatur des Systems', misconception: 'wk-mis-zd-eutektikum-hoch' },
    {
      id: 'f4',
      text: 'Vollständig mischbar: Die Haltepunkte auf gleicher Höhe ergeben zusammen die Solidus einer Linse',
      misconception: 'wk-mis-zd-form-typ',
      why: { detailed: 'Bei einer Linse erstarren alle Legierungen über einen Bereich und zeigen nur Knicke, keinen Haltepunkt. Haltepunkte auf gleicher Höhe ergeben eine Waagrechte.', short: 'Bei einer Linse gibt es keine Haltepunkte der Legierungen.' },
    },
  ],
  hint: 'Haltepunkte auf gleicher Höhe ergeben eine Waagrechte. Wo liegt sie, und reicht sie bis zu den Achsen?',
  explanation: {
    detailed: 'Haltepunkte vieler Legierungen auf gleicher Höhe ergeben eine Waagrechte. Sie liegt unter beiden Schmelztemperaturen, ist also eutektisch. Die Legierung, die nur den Haltepunkt zeigt, erstarrt ganz bei einer Temperatur: Bei 45 % B liegt der eutektische Punkt, an der tiefsten Stelle der Liquidus. Weil die Legierungen mit 10 % und 80 % B keinen Haltepunkt haben, endet die Waagrechte vor den Achsen: Die Stoffe lösen sich im Festen begrenzt (Randlöslichkeit).',
    short: 'Eutektisch mit Randlöslichkeit, eutektischer Punkt bei 45 % B.',
  },
  cards: ['wk-zd-abkuehlkurve', 'wk-zd-typen'],
  ref: BLATT,
})

// Massenanteil des Kupfers in Al₂Cu aus den Molmassen der Chemie (Werte wie im PSE der App)
const M_AL = ratToNumber(elementMolarMass('Al', 'pse'))
const M_CU = ratToNumber(elementMolarMass('Cu', 'pse'))
const AL2CU_ATOM = Math.round(100 / 3)
const AL2CU_GEW = Math.round((100 * M_CU) / (2 * M_AL + M_CU))
const AL2CU_GEWICHT = single({
  id: 'wk-zd-al2cu-gewicht',
  no: 314,
  level: 3,
  fact: 'zd-al2cu-gewicht',
  part: 'peritektikum',
  title: 'Atom- und Gewichtsprozent',
  prompt: T`In $\ce{Al2Cu}$ ist jedes dritte Atom ein Kupferatom. Bei welchem Anteil Kupfer steht die Phase in einem Diagramm, dessen Achse Gewichtsprozent zeigt?`,
  correct: { id: 'r', text: T`Bei mehr als $${AL2CU_ATOM}\,\%$, weil ein Kupferatom schwerer ist als ein Aluminiumatom` },
  wrong: [
    {
      id: 'f1',
      text: T`Bei genau $${AL2CU_ATOM}\,\%$, weil jedes dritte Atom Kupfer ist und die Masse keine Rolle spielt`,
      misconception: 'wk-mis-zd-atomprozent',
      why: { detailed: 'Gewichtsprozent wiegen die Atome, statt sie zu zählen. Vergleiche, wie schwer ein Kupfer- und ein Aluminiumatom sind.', short: 'Gewichtsprozent hängen von der Masse der Atome ab.' },
    },
    {
      id: 'f2',
      text: T`Bei weniger als $${AL2CU_ATOM}\,\%$, weil schwere Atome im Gitter weniger Platz einnehmen`,
      misconception: 'wk-mis-zd-atomprozent',
      why: { detailed: 'Für Gewichtsprozent zählt die Masse, nicht der Platz im Gitter. Vergleiche die Molmassen von Kupfer und Aluminium.', short: 'Es zählt die Masse, nicht der Platz.' },
    },
    {
      id: 'f3',
      text: T`Bei etwa $${100 - AL2CU_ATOM}\,\%$, weil zwei von drei Atomen Aluminiumatome sind`,
      misconception: 'wk-mis-zd-achse',
      why: { detailed: 'Gefragt ist der Anteil von Kupfer. Zwei von drei Atomen sind Aluminium: Das ist der Anteil des Aluminiums, und auch der nur nach Atomen gezählt.', short: 'Das ist der Anteil des Aluminiums nach Atomen.' },
    },
    { id: 'f4', text: 'Bei jedem Anteil in einem breiten Bereich, weil sich die Phase der Legierung anpasst', misconception: 'wk-mis-zd-intermetallisch-beliebig' },
  ],
  hint: 'Atomprozent zählen Atome, Gewichtsprozent wiegen sie. Welches Atom ist schwerer?',
  explanation: {
    detailed: T`Nach Atomen ist $\ce{Al2Cu}$ zu einem Drittel Kupfer, also etwa $${AL2CU_ATOM}\,\%$ (At.-%). Ein Kupferatom ($M = ${comma(M_CU, 1)}\,\mathrm{g/mol}$) ist aber mehr als doppelt so schwer wie ein Aluminiumatom ($M = ${comma(M_AL, 1)}\,\mathrm{g/mol}$). Nach Masse sind es $w_\text{Cu} = \frac{${comma(M_CU, 1)}}{2 \cdot ${comma(M_AL, 1)} + ${comma(M_CU, 1)}} \approx ${AL2CU_GEW}\,\%$ (Gew.-%): So weit rechts steht die Phase in einem Diagramm mit Gewichtsprozent Kupfer.`,
    short: T`Etwa $${AL2CU_GEW}\,\%$ Cu (Gew.-%) statt $${AL2CU_ATOM}\,\%$ (At.-%).`,
  },
  cards: ['wk-zd-peritektikum'],
  ref: INTERMETALL,
})

const SOLIDUS_WAAGRECHTE = single({
  id: 'wk-zd-solidus-waagrechte',
  no: 315,
  level: 3,
  fact: 'zd-solidus-waagrechte',
  part: 'felder-linien',
  title: 'Waagrechte als Solidus',
  prompt: 'Warum darf man die eutektische Waagrechte zwischen ihren Enden auch Soliduslinie nennen?',
  correct: { id: 'r', text: 'Weil unter ihr keine Schmelze mehr vorkommt, wie unter jeder Solidus' },
  wrong: [
    {
      id: 'f1',
      text: 'Weil sie wie jede Solvus die Grenze der Löslichkeit im Festen ist',
      misconception: 'wk-mis-zd-solvus-solidus',
      why: { detailed: 'Die Solvus ist eine eigene Linie im Festen: Sie zeigt, wie viel ein Mischkristall vom anderen Stoff höchstens lösen kann. Mit dem Namen Soliduslinie hat das nichts zu tun.', short: 'Die Solvus ist eine eigene Linie im Festen.' },
    },
    {
      id: 'f2',
      text: 'Weil über ihr die ganze Legierung schon flüssig ist',
      misconception: 'wk-mis-zd-liquidus-solidus',
      why: { detailed: 'Direkt über der eutektischen Waagrechten liegen Felder mit Schmelze und Kristallen nebeneinander. Ganz flüssig ist eine Legierung erst über der Liquidus.', short: 'Ganz flüssig erst über der Liquidus.' },
    },
    { id: 'f3', text: 'Weil auf ihr das Eutektikum als eigene, dritte Phase entsteht', misconception: 'wk-mis-zd-eutektikum-phase' },
    {
      id: 'f4',
      text: 'Weil auf ihr beim Abkühlen die ersten Kristalle einer Legierung wachsen',
      misconception: 'wk-mis-zd-liquidus-solidus',
      why: { detailed: 'Die ersten Kristalle wachsen an der Liquidus, wo die Erstarrung beginnt. Die Waagrechte liegt tiefer.', short: 'Die ersten Kristalle wachsen an der Liquidus.' },
    },
  ],
  hint: 'Welche Felder trennt die Solidus, und was liegt direkt unter der eutektischen Waagrechten?',
  explanation: {
    detailed: 'Die Solidus ist die untere Grenze der Felder mit Schmelze: Unter ihr ist alles fest. Zwischen den Enden der eutektischen Waagrechten erstarrt auf ihr die letzte Schmelze, darunter liegen nur noch feste Phasen. Dort verläuft die Solidus also genau auf der Waagrechten, und beide Namen sind richtig.',
    short: 'Unter ihr ist alles fest, wie unter jeder Solidus.',
  },
  cards: ['wk-zd-felder'],
  ref: KAPITEL,
})

export const ZUSTAND_BANK: QuestionBank = {
  course: 'wk-zustandsdiagramme',
  questions: [
    GUELTIG,
    PHASE,
    BEGRIFFE_ZUORDNEN,
    LINSE_FORM,
    FE_PB,
    LINIEN_AUSSAGEN,
    ACHSEN,
    PERI_LAGE,
    STADIEN,
    NUTZEN,
    FE_PB_SCHICHTEN,
    KONODE_WOZU,
    AL2CU_WAS,
    EUTEKTIKUM_ERSTARRT,
    UNTEREUTEKTISCH,
    PRAXIS,
    FREIHEITSGRADE,
    MERKMALE_ZUORDNEN,
    CU_NI,
    MK_GEMISCH,
    ERSTE_KRISTALLE,
    KEIN_HALT,
    PERI_REAKTION,
    KONSTRUKTION,
    TYP_AUS_KURVEN,
    UNTEREUTEKTISCH_WEG,
    AL_CU_EUTEKTIKUM,
    AL_CU_AUSSCHEIDUNG,
    AL_CU_SCHICHTEN,
    KRISTALLE_WANDERN,
    ABGESCHRECKT,
    CUNI30,
    RAND_DEUTEN,
    GITTER_VERSCHIEDEN,
    SOLVUS_GESCHNITTEN,
    KONODE_AUSSAGEN,
    EUTEKTISCH_KURVE,
    INTERMETALLISCH,
    RAND_WEG,
    UEBEREUTEKTISCH,
    BI_CD_PRIMAER,
    INTERVALL_EUTEKTISCH,
    AUS_KURVEN_DEUTEN,
    AL2CU_GEWICHT,
    SOLIDUS_WAAGRECHTE,
  ],
  retired: [],
}
