import type { MatchQuestion, MultiChoice, OrderQuestion, QuestionBank, QuestionLevel, SingleChoice } from '../../quiz/types.ts'

// Wissensfragen im Thema „Zustandsdiagramme lesen“ (M5 Schritt 2b-1). In eigenen Worten nach docs/WERKSTOFFKUNDE.md,
// Kapitel 5 (Phasenregel aus Kapitel 4); Regeln in docs/REGELN-WERKSTOFFKUNDE.md. Nummern: Stufe · 100 + laufende Nummer,
// nie neu vergeben, gelöschte kommen in retired. Unterthemen: begriffe, typen, felder-linien, zustand-konode,
// abkuehlkurven, peritektikum. Die Ableseaufgaben aus dem Diagramm erzeugt generators/zustand.ts.

const T = String.raw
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
    PRAXIS,
    FREIHEITSGRADE,
    MERKMALE_ZUORDNEN,
    CU_NI,
    MK_GEMISCH,
    ERSTE_KRISTALLE,
    KEIN_HALT,
    PERI_REAKTION,
    ABGESCHRECKT,
    CUNI30,
    RAND_DEUTEN,
    GITTER_VERSCHIEDEN,
    SOLVUS_GESCHNITTEN,
    KONODE_AUSSAGEN,
    EUTEKTISCH_KURVE,
    INTERMETALLISCH,
  ],
  retired: [],
}
