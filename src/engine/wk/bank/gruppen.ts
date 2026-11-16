import type { MatchQuestion, MultiChoice, OrderQuestion, QuestionBank, QuestionLevel, SingleChoice } from '../../quiz/types.ts'

// Wissensfragen im Thema „Werkstoffgruppen“ (M5 Schritt 1a). In eigenen Worten nach docs/WERKSTOFFKUNDE.md, Kapitel 1;
// Regeln in docs/REGELN-WERKSTOFFKUNDE.md (Ergänzungen erst ab Vertiefung, keine Jahreszahlen der Zeitalter, kein Eisenguss
// in der Eisenzeit). Nummern: Stufe · 100 + laufende Nummer, nie neu vergeben, gelöschte kommen in retired.
// Unterthemen: einteilungen, leicht-schwer, einsatz, geschichte.

const T = String.raw
const BAUM = 'Skript Kapitel 1, Folie 22'
const EINTEILUNG = 'Skript Kapitel 1, Folie 21'
const ZEITALTER = 'Skript Kapitel 1, Folie 6'
const EISEN = 'Skript Kapitel 1, Folie 10'
const EINSATZ = 'Skript Kapitel 1, Folien 23 bis 28'
const TECHNIK = 'Skript Kapitel 1, Folie 29'
const BLATT = 'Aufgabenblatt Kapitel 1'
const ERGAENZUNG = 'Ergänzung'

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })

const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })
const match = (q: Omit<MatchQuestion, 'kind'>): MatchQuestion => ({ ...q, kind: 'match' })
const order = (q: Omit<OrderQuestion, 'kind'>): OrderQuestion => ({ ...q, kind: 'order' })

// ================================================================ Grundlagen

const GUSSEISEN = single({
  id: 'wk-g-gusseisen',
  resultFigure: 'wk-baum:gusseisen',
  no: 101,
  level: 1,
  fact: 'gusseisen-gruppe',
  part: 'einteilungen',
  title: 'Gusseisen im Baum',
  prompt: 'Wo steht Gusseisen im Baum der Werkstoffgruppen?',
  correct: { id: 'r', text: 'Bei den Eisenwerkstoffen, auf dem Zweig der Eisengusswerkstoffe' },
  wrong: [
    { id: 'f1', text: 'Bei den Nichteisenmetallen, weil es gegossen und nicht gewalzt wird', misconception: 'wk-mis-gusseisen-ne' },
    {
      id: 'f2',
      text: 'Bei den Stählen, gleich neben Baustahl und Werkzeugstahl im Baum',
      misconception: 'wk-mis-gusseisen-stahl',
      why: { detailed: 'Stähle und Gusseisen sind verschiedene Werkstoffe. Im Baum steht Gusseisen nicht auf dem Zweig der Stähle.', short: 'Gusseisen ist kein Stahl.' },
    },
    {
      id: 'f3',
      text: 'Bei den Verbundwerkstoffen, weil Kohlenstoff im Eisen steckt',
      misconception: 'wk-mis-legierung-verbund',
      why: { detailed: 'Gusseisen entsteht aus einer gemeinsamen Schmelze von Eisen und Kohlenstoff. Ein Verbundwerkstoff dagegen fügt zwei fertige Werkstoffe zusammen, etwa Fasern und Kunststoff.', short: 'Gusseisen entsteht aus einer gemeinsamen Schmelze, nicht durch Zusammenfügen.' },
    },
    { id: 'f4', text: 'Bei den Nichteisenmetallen, neben Kupfer, Aluminium und Zink', misconception: 'wk-mis-gusseisen-ne' },
  ],
  hint: 'Woraus besteht Gusseisen hauptsächlich? Und in welche zwei Zweige teilen sich die Eisenwerkstoffe?',
  explanation: {
    detailed: 'Gusseisen besteht fast ganz aus Eisen und gehört deshalb zu den Eisenwerkstoffen. Diese teilen sich in Stähle und Eisengusswerkstoffe; Gusseisen steht auf dem eigenen Zweig der Eisengusswerkstoffe.',
    short: 'Eisenwerkstoff, auf dem Zweig der Eisengusswerkstoffe.',
  },
  cards: ['wk-baum'],
  ref: BAUM,
})

const HARTMETALL = single({
  id: 'wk-g-hartmetall',
  resultFigure: 'wk-baum:hartmetall',
  no: 102,
  level: 1,
  fact: 'hartmetall-gruppe',
  part: 'einteilungen',
  title: 'Hartmetall',
  prompt: 'Aus Hartmetall sind zum Beispiel die Schneiden von Werkzeugen. Zu welcher Werkstoffgruppe gehört es?',
  correct: { id: 'r', text: 'Zu den Verbundwerkstoffen, wie faserverstärkte Kunststoffe' },
  wrong: [
    { id: 'f1', text: 'Zu den Nichteisenmetallen, wie Kupfer, Zink und Aluminium', misconception: 'wk-mis-hartmetall-metall' },
    { id: 'f2', text: 'Zu den Eisenwerkstoffen, wie ein besonders harter Werkzeugstahl', misconception: 'wk-mis-hartmetall-metall' },
    { id: 'f3', text: 'Zu den Metallen, das sagt doch schon der Name des Werkstoffs', misconception: 'wk-mis-hartmetall-metall' },
    {
      id: 'f4',
      text: 'Zu den künstlichen Nichtmetallen, wegen seiner keramikartigen Körner',
      misconception: 'wk-mis-verbund-bestandteil',
      why: { detailed: 'Hartmetall enthält zwar harte, keramikartige Körner, aber auch ein Metall, das sie zusammenhält. Nach nur einem der beiden Bestandteile lässt es sich nicht einordnen.', short: 'Nicht nach nur einem Bestandteil einordnen.' },
    },
  ],
  hint: 'Lass dich nicht vom Namen leiten: Woraus ist Hartmetall aufgebaut?',
  explanation: {
    detailed: 'Hartmetall besteht aus sehr harten Körnern, die ein Metall zusammenhält. Zwei verschiedene Werkstoffe, fest miteinander verbunden: Hartmetall ist ein Verbundwerkstoff, auch wenn der Name anderes vermuten lässt.',
    short: 'Harte Körner in einem metallischen Binder: ein Verbundwerkstoff.',
  },
  cards: ['wk-baum'],
  ref: BAUM,
})

const BAUM_ZUORDNEN = match({
  id: 'wk-g-baum-zuordnen',
  resultFigure: 'wk-baum:baustahl,gusseisen,Cu,Al,holz,granit,glas,polyethylen,hartmetall,gfk',
  no: 103,
  level: 1,
  fact: 'baum-gruppen',
  part: 'einteilungen',
  title: 'Baum der Werkstoffgruppen',
  prompt: 'Ordne jedem Werkstoff seinen Platz im Baum der Werkstoffgruppen zu.',
  pairs: [
    { id: 'baustahl', left: 'Baustahl', right: 'Eisenwerkstoffe' },
    { id: 'gusseisen', left: 'Gusseisen', right: 'Eisenwerkstoffe' },
    { id: 'kupfer', left: 'Kupfer', right: 'Nichteisenmetalle' },
    { id: 'aluminium', left: 'Aluminium', right: 'Nichteisenmetalle' },
    { id: 'holz', left: 'Holz', right: 'Naturwerkstoffe' },
    { id: 'granit', left: 'Granit', right: 'Naturwerkstoffe' },
    { id: 'glas', left: 'Glas', right: 'künstliche Nichtmetalle' },
    { id: 'pe', left: 'Polyethylen (ein Kunststoff)', right: 'künstliche Nichtmetalle' },
    { id: 'hartmetall', left: 'Hartmetall', right: 'Verbundwerkstoffe' },
    { id: 'gfk', left: 'glasfaserverstärkter Kunststoff', right: 'Verbundwerkstoffe' },
  ],
  traps: [
    { pair: 'gusseisen', right: 'Nichteisenmetalle', misconception: 'wk-mis-gusseisen-ne' },
    { pair: 'glas', right: 'Naturwerkstoffe', misconception: 'wk-mis-kuenstlich-natur' },
    { pair: 'holz', right: 'künstliche Nichtmetalle', misconception: 'wk-mis-natur-kuenstlich' },
    { pair: 'hartmetall', right: 'Nichteisenmetalle', misconception: 'wk-mis-hartmetall-metall' },
    { pair: 'gfk', right: 'künstliche Nichtmetalle', misconception: 'wk-mis-verbund-kunststoff' },
  ],
  hint: 'Erst die große Gruppe (Metall, Nichtmetall, Verbund), dann den Zweig darunter.',
  explanation: {
    detailed: 'Metalle teilen sich in Eisenwerkstoffe (Stähle und Eisengusswerkstoffe wie Gusseisen) und Nichteisenmetalle (Kupfer, Aluminium und andere). Nichtmetalle sind entweder Naturwerkstoffe (Holz, Granit) oder künstlich hergestellt (Kunststoff, Glas, Keramik). Verbundwerkstoffe wie Hartmetall und faserverstärkte Kunststoffe bilden eine eigene Gruppe.',
    short: 'Metall (Eisen, Nichteisen), Nichtmetall (natürlich, künstlich), Verbund.',
  },
  cards: ['wk-baum'],
  ref: BAUM,
})

const NICHTMETALLE = multiAt(1)({
  id: 'wk-g-nichtmetalle',
  resultFigure: 'wk-baum:holz,granit,glas,keramik',
  no: 104,
  fact: 'nichtmetalle-natur-kuenstlich',
  part: 'einteilungen',
  title: 'Natürlich oder künstlich',
  prompt: 'Welche Aussagen über die Nichtmetalle im Baum der Werkstoffgruppen stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Holz ist ein Naturwerkstoff.',
    'Granit ist ein Naturwerkstoff.',
    'Glas wird künstlich hergestellt.',
    'Keramik wird künstlich hergestellt.',
    'Kunststoff gehört zu den künstlich hergestellten Nichtmetallen.',
  ],
  wrong: [
    { id: 'f1', text: 'Glas ist ein Naturwerkstoff, weil es aus Sand entsteht.', misconception: 'wk-mis-kuenstlich-natur' },
    { id: 'f2', text: 'Keramik ist ein Naturwerkstoff, weil Ton aus der Erde kommt.', misconception: 'wk-mis-kuenstlich-natur' },
    { id: 'f3', text: 'Holz zählt zu den künstlichen Werkstoffen, weil man es zuschneidet.', misconception: 'wk-mis-natur-kuenstlich' },
    { id: 'f4', text: 'Glas und Keramik sind Kunststoffe, weil sie künstlich hergestellt werden.', misconception: 'wk-mis-kuenstlich-kunststoff' },
  ],
  hint: 'Wird der Werkstoff so genommen, wie die Natur ihn liefert, oder entsteht er erst durch Schmelzen, Brennen oder chemische Herstellung?',
  explanation: {
    detailed: 'Naturwerkstoffe wie Holz und Granit nimmt man, wie sie wachsen oder im Fels liegen, und bringt sie nur in Form. Kunststoff, Glas und Keramik entstehen erst durch Herstellung und sind künstliche Nichtmetalle; Kunststoff ist davon nur einer.',
    short: 'Natürlich: Holz, Granit. Künstlich: Kunststoff, Glas, Keramik.',
  },
  cards: ['wk-baum'],
  ref: BAUM,
})

const GRENZE = single({
  id: 'wk-g-grenze',
  resultFigure: 'wk-dichte',
  no: 105,
  level: 1,
  fact: 'grenze-5',
  part: 'leicht-schwer',
  title: 'Grenze Leicht- und Schwermetall',
  prompt: 'Bei welcher Dichte zieht die Vorlesung die Grenze zwischen Leicht- und Schwermetallen?',
  correct: { id: 'r', text: T`Bei $5\,\mathrm{g/cm^3}$, das sind $5\,\mathrm{kg/dm^3}$` },
  wrong: [
    {
      id: 'f1',
      text: T`Bei $1\,\mathrm{g/cm^3}$, der Dichte von Wasser`,
      misconception: 'wk-mis-leicht-schwimmt',
      why: {
        detailed: 'Wasser ist nicht der Maßstab: Auch die üblichen Leichtmetalle wie Aluminium gehen im Wasser unter. Die Grenze liegt bei einer deutlich größeren Dichte.',
        short: 'Auch übliche Leichtmetalle gehen im Wasser unter.',
      },
    },
    { id: 'f2', text: T`Bei $5\,\mathrm{kg/m^3}$`, misconception: 'wk-mis-dichte-einheit' },
    { id: 'f3', text: T`Bei $7{,}87\,\mathrm{g/cm^3}$, der Dichte von Eisen`, misconception: 'wk-mis-grenze-eisen' },
    {
      id: 'f4',
      text: T`Bei $1000\,\mathrm{kg/m^3}$, der Dichte von Wasser`,
      misconception: 'wk-mis-leicht-schwimmt',
      why: {
        detailed: 'Wasser ist nicht der Maßstab: Auch die üblichen Leichtmetalle wie Aluminium gehen im Wasser unter. Die Grenze liegt bei einer deutlich größeren Dichte.',
        short: 'Auch übliche Leichtmetalle gehen im Wasser unter.',
      },
    },
  ],
  hint: 'Titan gehört noch zu den Leichtmetallen, Zink schon zu den Schwermetallen.',
  explanation: {
    detailed: T`Die Vorlesung teilt die Nichteisenmetalle bei $5\,\mathrm{g/cm^3} = 5\,\mathrm{kg/dm^3} = 5000\,\mathrm{kg/m^3}$: darunter Leichtmetalle wie Aluminium, Magnesium und Titan, darüber Schwermetalle wie Kupfer, Zink und Blei.`,
    short: T`$5\,\mathrm{g/cm^3} = 5\,\mathrm{kg/dm^3}$.`,
  },
  cards: ['wk-leicht-schwer'],
  ref: BAUM,
})

const TITAN = single({
  id: 'wk-g-titan',
  resultFigure: 'wk-dichte:Ti',
  no: 106,
  level: 1,
  fact: 'titan-leicht',
  part: 'leicht-schwer',
  title: 'Titan',
  prompt: 'Wohin gehört Titan, wenn man die Nichteisenmetalle nach der Dichte einteilt?',
  correct: { id: 'r', text: 'Zu den Leichtmetallen, seine Dichte liegt unter der Grenze' },
  wrong: [
    { id: 'f1', text: 'Zu den Schwermetallen, weil es so fest und hart ist' },
    { id: 'f2', text: 'Zu den Schwermetallen, weil es erst bei sehr hoher Temperatur schmilzt' },
    { id: 'f3', text: 'Zu den Schwermetallen, wie Kupfer und Blei' },
    { id: 'f4', text: 'Zu den Schwermetallen, weil es viel teurer ist als Aluminium' },
  ].map((w) => ({ ...w, misconception: 'wk-mis-titan-schwer' })),
  hint: 'Bei der Einteilung zählt nur die Dichte, nicht Festigkeit, Preis oder Schmelztemperatur.',
  explanation: {
    detailed: T`Titan hat eine Dichte von etwa $4{,}5\,\mathrm{g/cm^3}$ und liegt damit unter der Grenze von $5\,\mathrm{g/cm^3}$: ein Leichtmetall, obwohl es sehr fest ist. Gerade deshalb steckt so viel Titan in Flugzeugen.`,
    short: T`Etwa $4{,}5\,\mathrm{g/cm^3}$, unter der Grenze: Leichtmetall.`,
  },
  cards: ['wk-leicht-schwer'],
  ref: BAUM,
})

const LEICHT_SCHWER = match({
  id: 'wk-g-leicht-schwer',
  resultFigure: 'wk-dichte',
  no: 107,
  level: 1,
  fact: 'leicht-schwer-beispiele',
  part: 'leicht-schwer',
  title: 'Leicht oder schwer',
  prompt: 'Ordne jedes Nichteisenmetall zu: Leichtmetall oder Schwermetall?',
  pairs: [
    { id: 'al', left: 'Aluminium', right: 'Leichtmetall' },
    { id: 'mg', left: 'Magnesium', right: 'Leichtmetall' },
    { id: 'ti', left: 'Titan', right: 'Leichtmetall' },
    { id: 'cu', left: 'Kupfer', right: 'Schwermetall' },
    { id: 'zn', left: 'Zink', right: 'Schwermetall' },
    { id: 'pb', left: 'Blei', right: 'Schwermetall' },
  ],
  traps: [
    { pair: 'ti', right: 'Schwermetall', misconception: 'wk-mis-titan-schwer' },
    { pair: 'zn', right: 'Leichtmetall', misconception: 'wk-mis-zink-leicht' },
  ],
  hint: T`Die Grenze liegt bei $5\,\mathrm{g/cm^3}$. Titan liegt knapp darunter.`,
  explanation: {
    detailed: T`Unter $5\,\mathrm{g/cm^3}$ liegen Aluminium, Magnesium und Titan: Leichtmetalle. Kupfer, Zink und Blei liegen darüber: Schwermetalle.`,
    short: 'Leicht: Al, Mg, Ti. Schwer: Cu, Zn, Pb.',
  },
  cards: ['wk-leicht-schwer'],
  ref: BAUM,
})

const KRITERIUM_WHY = {
  f1: { detailed: 'Titan ist sehr fest und trotzdem ein Leichtmetall. Die Festigkeit entscheidet hier also nicht.', short: 'Feste Metalle können Leichtmetalle sein.' },
  f2: { detailed: T`Zinn schmilzt schon bei etwa $232\,^\circ\mathrm{C}$ und ist trotzdem kein Leichtmetall. Die Schmelztemperatur entscheidet hier nicht.`, short: 'Niedrig schmelzend heißt nicht leicht.' },
  f3: { detailed: 'Auch die üblichen Leichtmetalle wie Aluminium gehen im Wasser unter. Am Schwimmen kann die Einteilung also nicht hängen.', short: 'Auch übliche Leichtmetalle gehen unter.' },
  f4: { detailed: 'Ein großes Stück Aluminium ist schwerer als ein kleines Stück Blei, und trotzdem bleiben beide, was sie sind. Die Einteilung beschreibt den Stoff, nicht das einzelne Stück.', short: 'Es geht um den Stoff, nicht um das Stück.' },
}

const KRITERIUM = single({
  id: 'wk-g-kriterium',
  resultFigure: 'wk-dichte',
  no: 108,
  level: 1,
  fact: 'leicht-schwer-kriterium',
  part: 'leicht-schwer',
  title: 'Leicht oder schwer: wonach?',
  prompt: 'Wonach teilt man die Nichteisenmetalle in Leicht- und Schwermetalle ein?',
  correct: { id: 'r', text: 'Nach der Dichte, also der Masse je Volumen' },
  wrong: [
    { id: 'f1', text: 'Nach der Festigkeit: Feste Metalle sind Schwermetalle', misconception: 'wk-mis-titan-schwer', why: KRITERIUM_WHY.f1 },
    { id: 'f2', text: 'Nach der Schmelztemperatur: Was leicht schmilzt, ist ein Leichtmetall', misconception: 'wk-mis-zink-leicht', why: KRITERIUM_WHY.f2 },
    { id: 'f3', text: 'Danach, ob das Metall auf Wasser schwimmt oder untergeht', misconception: 'wk-mis-leicht-schwimmt', why: KRITERIUM_WHY.f3 },
    { id: 'f4', text: 'Nach der Masse des fertigen Bauteils', misconception: 'wk-mis-masse-statt-dichte', why: KRITERIUM_WHY.f4 },
  ],
  hint: 'Die Einteilung soll für den Stoff gelten, egal wie groß das Stück ist.',
  explanation: {
    detailed: T`Es zählt die Dichte $\rho = \frac{m}{V}$, also die Masse je Volumen. Sie hängt nur vom Stoff ab, nicht von der Größe des Stücks. Die Grenze liegt bei $5\,\mathrm{g/cm^3}$.`,
    short: T`Die Dichte $\rho = \frac{m}{V}$, Grenze $5\,\mathrm{g/cm^3}$.`,
  },
  cards: ['wk-leicht-schwer'],
  ref: BAUM,
})

const ISOLATOR = single({
  id: 'wk-g-isolator',
  no: 109,
  level: 1,
  fact: 'keramik-isolator',
  part: 'einsatz',
  title: 'Isolatoren',
  prompt: 'Aus welchem Werkstoff sind die Isolatoren, an denen Hochspannungsleitungen hängen?',
  correct: { id: 'r', text: 'Aus Keramik, weil sie den Strom kaum leitet' },
  wrong: [
    { id: 'f1', text: 'Aus Aluminium, weil Metalle gut isolieren', misconception: 'wk-mis-metall-isoliert' },
    { id: 'f2', text: 'Aus Stahl, weil er die schwere Leitung tragen muss', misconception: 'wk-mis-nebensache' },
    { id: 'f3', text: 'Aus Kupfer, weil Metalle Strom und Wärme abschirmen', misconception: 'wk-mis-metall-isoliert' },
    { id: 'f4', text: 'Aus Stahl, weil er bei Sturm am stabilsten ist', misconception: 'wk-mis-nebensache' },
  ],
  hint: 'Was darf zwischen der Leitung und dem Mast auf keinen Fall passieren?',
  explanation: {
    detailed: 'Ein Isolator soll verhindern, dass Strom von der Leitung in den Mast fließt. Dafür braucht er einen Werkstoff, der den Strom kaum leitet und Wind und Wetter verträgt: Keramik. Metalle leiten den Strom und kommen dafür nicht in Frage.',
    short: 'Keramik leitet den Strom kaum.',
  },
  cards: ['wk-werkstoffwahl'],
  ref: EINSATZ,
})

const EINSATZ_ZUORDNEN = match({
  id: 'wk-g-einsatz',
  no: 110,
  level: 1,
  fact: 'einsatz-gruppe',
  part: 'einsatz',
  title: 'Wo welche Gruppe steckt',
  prompt: 'Ordne jedem Bauteil die Werkstoffgruppe zu, aus der es typischerweise ist.',
  pairs: [
    { id: 'kabel', left: 'Leiter in einem Stromkabel', right: 'Metall' },
    { id: 'seil', left: 'Tragseil einer Hängebrücke', right: 'Metall' },
    { id: 'isolator', left: 'Isolator an einer Hochspannungsleitung', right: 'Keramik' },
    { id: 'hitzeschild', left: 'Kacheln eines Hitzeschilds', right: 'Keramik' },
    { id: 'folie', left: 'Frischhaltefolie', right: 'Kunststoff' },
    { id: 'spielzeug', left: 'Bauklotz für Kinder mit Noppen', right: 'Kunststoff' },
    { id: 'rotor', left: 'Rotorblatt einer Windkraftanlage', right: 'Verbundwerkstoff' },
    { id: 'sandwich', left: 'Sandwichplatte im Flugzeugboden', right: 'Verbundwerkstoff' },
  ],
  traps: [
    { pair: 'isolator', right: 'Metall', misconception: 'wk-mis-metall-isoliert' },
    { pair: 'kabel', right: 'Keramik', misconception: 'wk-mis-keramik-leiter' },
    { pair: 'rotor', right: 'Kunststoff', misconception: 'wk-mis-verbund-kunststoff' },
  ],
  hint: 'Was muss das Bauteil vor allem können: leiten, isolieren, tragen, billig in Form kommen oder leicht und fest zugleich sein?',
  explanation: {
    detailed: 'Metalle tragen Lasten und leiten Strom (Tragseile, Kabel). Keramik isoliert gegen Strom und Wärme. Kunststoff ist billig und leicht in Form zu bringen (Folien, Spielzeug). Verbundwerkstoffe sind leicht und fest zugleich (Rotorblätter, Sandwichplatten).',
    short: 'Metall trägt und leitet, Keramik isoliert, Kunststoff formt billig, Verbund ist leicht und fest.',
  },
  cards: ['wk-werkstoffwahl'],
  ref: EINSATZ,
})

const KABEL = single({
  id: 'wk-g-kabel',
  no: 111,
  level: 1,
  fact: 'kupfer-kabel',
  part: 'einsatz',
  title: 'Kupfer im Kabel',
  prompt: 'Warum ist der Leiter in Stromkabeln meist aus Kupfer?',
  correct: { id: 'r', text: 'Weil Kupfer als Metall den elektrischen Strom sehr gut leitet' },
  wrong: [
    { id: 'f1', text: 'Weil Kupfer ein Leichtmetall ist und das Kabel leicht hält', misconception: 'wk-mis-zink-leicht' },
    {
      id: 'f2',
      text: 'Weil Kupfer gut isoliert, sodass niemand einen Schlag bekommt',
      misconception: 'wk-mis-metall-isoliert',
      why: { detailed: 'Ein Leiter, der isoliert, könnte gar keinen Strom führen. Gegen einen Schlag schützt ein anderes Teil des Kabels.', short: 'Ein isolierender Leiter führte keinen Strom.' },
    },
    {
      id: 'f3',
      text: 'Weil Keramik zwar genauso gut leitet, aber zu spröde ist',
      misconception: 'wk-mis-keramik-leiter',
      why: { detailed: 'Keramik leitet den Strom so gut wie gar nicht. Spröde oder nicht: Als Leiter käme sie deshalb nie in Frage.', short: 'Keramik leitet den Strom kaum.' },
    },
    { id: 'f4', text: 'Weil Kupfer billiger ist als jeder andere Werkstoff', misconception: 'wk-mis-nebensache' },
  ],
  hint: 'Wozu dient der Leiter im Kabel? Die Isolierung drumherum ist ein anderes Teil.',
  explanation: {
    detailed: 'Der Leiter soll den Strom mit wenig Verlust führen. Metalle leiten den Strom gut, Kupfer besonders gut. Gegen Berührung schützt die Isolierung aus Kunststoff um den Leiter herum.',
    short: 'Kupfer leitet den Strom sehr gut.',
  },
  cards: ['wk-werkstoffwahl'],
  ref: EINSATZ,
})

const BRONZE = single({
  id: 'wk-g-bronze',
  no: 112,
  level: 1,
  fact: 'bronze-zusammensetzung',
  part: 'geschichte',
  title: 'Bronze',
  prompt: 'Woraus besteht Bronze?',
  correct: { id: 'r', text: 'Aus Kupfer mit Zinn, etwa 9 Teile Kupfer auf 1 Teil Zinn' },
  wrong: [
    { id: 'f1', text: 'Aus Kupfer mit Zink, etwa 9 Teile Kupfer auf 1 Teil Zink', misconception: 'wk-mis-bronze-messing' },
    { id: 'f2', text: 'Aus reinem Kupfer, das durch Hämmern hart geworden ist', misconception: 'wk-mis-legierung-rein' },
    {
      id: 'f3',
      text: 'Aus Kupfer mit Zinn, etwa 1 Teil Kupfer auf 9 Teile Zinn',
      misconception: 'wk-mis-bronze-zinn-haupt',
      why: { detailed: 'Das Verhältnis ist umgedreht: In Bronze stellt nicht Zinn den größten Teil.', short: 'Das Verhältnis ist umgedreht.' },
    },
    { id: 'f4', text: 'Aus Kupfer und Zink zu gleichen Teilen', misconception: 'wk-mis-bronze-messing' },
  ],
  hint: 'Kupfer ist der Hauptbestandteil. Welches Metall kommt dazu, und welches gehört zu Messing?',
  explanation: {
    detailed: 'Bronze ist eine Legierung aus Kupfer mit Zinn, grob 9 Teile Kupfer auf 1 Teil Zinn (nach Masse). Kupfer mit Zink heißt dagegen Messing.',
    short: 'Kupfer mit Zinn, etwa 9 : 1.',
  },
  cards: ['wk-bronze'],
})

const BRONZE_KEIN_VERBUND = {
  detailed: 'Für Bronze fügt man keine zwei fertigen Werkstoffe zusammen, wie bei Fasern in Kunststoff: Kupfer und Zinn werden zusammen geschmolzen.',
  short: 'Kupfer und Zinn werden zusammen geschmolzen, nicht zusammengefügt.',
}

const LEGIERUNG = single({
  id: 'wk-g-legierung',
  no: 113,
  level: 1,
  fact: 'bronze-legierung',
  part: 'geschichte',
  title: 'Erste Legierung',
  prompt: 'Bronze gilt als frühes Beispiel für eine bestimmte Art von Werkstoff. Für welche?',
  correct: { id: 'r', text: 'Für eine Legierung: ein Metall mit einem weiteren Element' },
  wrong: [
    { id: 'f1', text: 'Für einen Verbundwerkstoff aus zwei verschiedenen Werkstoffen', misconception: 'wk-mis-legierung-verbund', why: BRONZE_KEIN_VERBUND },
    {
      id: 'f2',
      text: 'Für ein reines Metall, das man direkt aus dem Erz schmilzt',
      misconception: 'wk-mis-legierung-rein',
      why: { detailed: 'Aus einem Erz allein entsteht keine Bronze: Sie enthält mehr als ein Metall.', short: 'Bronze enthält mehr als ein Metall.' },
    },
    {
      id: 'f3',
      text: 'Für ein Metall, das so rein in der Natur vorkommt',
      misconception: 'wk-mis-legierung-rein',
      why: { detailed: 'Bronze kommt nicht fertig in der Natur vor. Sie enthält mehr als ein Metall und muss erst hergestellt werden.', short: 'Bronze muss erst hergestellt werden.' },
    },
    { id: 'f4', text: 'Für einen Verbundwerkstoff wie Hartmetall', misconception: 'wk-mis-legierung-verbund', why: BRONZE_KEIN_VERBUND },
  ],
  hint: 'Bronze entsteht, wenn man zwei Metalle zusammen schmilzt.',
  explanation: {
    detailed: 'Wer zwei Metalle zusammen schmilzt, erhält eine Legierung: ein Metall, dem ein weiteres Element zugegeben ist. Bronze aus Kupfer und Zinn ist das älteste bekannte Beispiel. Ein Verbundwerkstoff entsteht anders: Man fügt zwei fertige Werkstoffe zusammen, etwa Fasern und Kunststoff.',
    short: 'Bronze ist eine Legierung, das älteste Beispiel dafür.',
  },
  cards: ['wk-bronze'],
})

const ZEITALTER_ORDNEN = order({
  id: 'wk-g-zeitalter',
  resultFigure: 'wk-zeit',
  no: 114,
  level: 1,
  fact: 'zeitalter-reihenfolge',
  part: 'geschichte',
  title: 'Reihenfolge',
  prompt: 'Bringe diese Abschnitte der Geschichte Europas in ihre zeitliche Reihenfolge.',
  items: [
    { id: 'stein', text: 'Steinzeit' },
    { id: 'bronze', text: 'Bronzezeit' },
    { id: 'eisen', text: 'Eisenzeit' },
    { id: 'mittelalter', text: 'Mittelalter' },
    { id: 'neuzeit', text: 'Neuzeit' },
  ],
  first: 'am frühesten',
  last: 'am spätesten',
  traps: [{ kind: 'swap', before: 'eisen', after: 'bronze', misconception: 'wk-mis-eisen-vor-bronze' }],
  hint: 'Welches Metall braucht die höhere Temperatur, Kupfer oder Eisen? Was man leichter gewinnen konnte, kam zuerst.',
  explanation: {
    detailed: 'Auf die Steinzeit folgen die Bronzezeit und die Eisenzeit; Eisen kam später, weil es viel höhere Temperaturen braucht. Danach kommen die Epochen nach Kultur und Technik: Mittelalter und Neuzeit.',
    short: 'Stein, Bronze, Eisen, dann Mittelalter und Neuzeit.',
  },
  cards: ['wk-zeitalter'],
  ref: ZEITALTER,
})

const EISEN_SPAETER = single({
  id: 'wk-g-eisen-spaeter',
  no: 115,
  level: 1,
  fact: 'eisen-temperatur',
  part: 'geschichte',
  title: 'Eisen nach der Bronze',
  prompt: 'Eisen ist härter und widerstandsfähiger als Bronze. Warum kam es trotzdem erst nach der Bronze in Gebrauch?',
  correct: { id: 'r', text: 'Weil Eisen viel höhere Temperaturen braucht als Kupfer' },
  wrong: [
    { id: 'f1', text: 'Weil Eisenerz selten war und erst entdeckt werden musste', misconception: 'wk-mis-erz-selten' },
    { id: 'f2', text: 'Weil man Eisenerz erst tief unter Tage abbauen konnte', misconception: 'wk-mis-erz-selten' },
    { id: 'f3', text: 'Weil man zum Eisenmachen Koks braucht, den es noch nicht gab', misconception: 'wk-mis-hochofen-koks' },
    { id: 'f4', text: 'Weil die Menschen der Bronzezeit kein Erz abbauen konnten', misconception: 'wk-mis-erz-selten' },
  ],
  hint: 'Vergleiche, was man braucht, um Kupfer und um Eisen aus dem Erz zu gewinnen.',
  explanation: {
    detailed: T`Eisenerz gab es reichlich. Das Hindernis war die Temperatur: Eisen schmilzt bei $1538\,^\circ\mathrm{C}$, Kupfer schon bei $1085\,^\circ\mathrm{C}$. Erst mit besseren Öfen ließ sich Eisen in größeren Mengen gewinnen.`,
    short: 'Eisen braucht viel höhere Temperaturen.',
  },
  cards: ['wk-zeitalter'],
  ref: EISEN,
})

const EPOCHEN = single({
  id: 'wk-g-epochen',
  resultFigure: 'wk-zeit',
  no: 116,
  level: 1,
  fact: 'epochen-benennung',
  part: 'geschichte',
  title: 'Nach Werkstoffen benannt',
  prompt: 'Welche Abschnitte der Geschichte sind nach dem wichtigsten Werkstoff ihrer Zeit benannt?',
  correct: { id: 'r', text: 'Nur die der Urgeschichte: Steinzeit, Bronzezeit und Eisenzeit' },
  wrong: [
    {
      id: 'f1',
      text: 'Alle bis heute, auch Antike, Mittelalter und Neuzeit',
      why: { detailed: 'Die Neuzeit unterteilt man etwa nach Dampf, Elektrizität oder Information; das sind keine Werkstoffe.', short: 'Die Neuzeit heißt nicht nach Werkstoffen.' },
    },
    {
      id: 'f2',
      text: 'Die Urgeschichte und das Mittelalter als Zeitalter des Stahls',
      why: { detailed: 'Das Mittelalter heißt nach seiner Lage zwischen Antike und Neuzeit, nicht nach einem Werkstoff.', short: 'Das Mittelalter heißt nicht nach Stahl.' },
    },
    {
      id: 'f3',
      text: 'Nur die Neuzeit mit ihrem Zeitalter der Kunststoffe',
      why: { detailed: 'Die Neuzeit unterteilt man nach Techniken wie Dampf, Elektrizität oder Information, nicht nach Werkstoffen.', short: 'Die Neuzeit heißt nicht nach Werkstoffen.' },
    },
    {
      id: 'f4',
      text: 'Steinzeit, Bronzezeit, Eisenzeit und danach die Antike als Zeitalter des Marmors',
      why: { detailed: 'Die Antike heißt nach Kultur und Geschichte, nicht nach einem Werkstoff.', short: 'Die Antike heißt nicht nach Marmor.' },
    },
  ].map((w) => ({ ...w, misconception: 'wk-mis-epochen-werkstoff' })),
  hint: 'Nach welchen Merkmalen benennt man die Epochen nach der Urgeschichte?',
  explanation: {
    detailed: 'Nach dem wichtigsten Werkstoff heißen nur Stein-, Bronze- und Eisenzeit. Spätere Epochen wie Antike, Mittelalter und Neuzeit benennt man nach Kultur und Technik.',
    short: 'Nur Stein-, Bronze- und Eisenzeit.',
  },
  cards: ['wk-zeitalter'],
  ref: ZEITALTER,
})

// ================================================================ Vertiefung

const EINTEILUNGEN = match({
  id: 'wk-g-einteilungen',
  no: 201,
  level: 2,
  fact: 'drei-einteilungen',
  part: 'einteilungen',
  title: 'Drei Einteilungen',
  prompt: 'Zu welcher der drei Einteilungen der Werkstoffe gehört jeder Begriff?',
  pairs: [
    { id: 'kovalent', left: 'kovalente Bindung', right: 'nach der Bindungsart' },
    { id: 'ionen', left: 'Ionenbindung', right: 'nach der Bindungsart' },
    { id: 'vdw', left: 'Van-der-Waals-Bindung', right: 'nach der Bindungsart' },
    { id: 'funktion', left: 'Funktionswerkstoff', right: 'nach der Verwendung' },
    { id: 'konstruktion', left: 'Konstruktionswerkstoff', right: 'nach der Verwendung' },
    { id: 'werkzeug', left: 'Werkzeugwerkstoff', right: 'nach der Verwendung' },
    { id: 'verbund', left: 'Verbundwerkstoff', right: 'nach Gruppen im Baum' },
    { id: 'nichtmetall', left: 'Nichtmetall', right: 'nach Gruppen im Baum' },
    { id: 'ne', left: 'Nichteisenmetall', right: 'nach Gruppen im Baum' },
  ],
  traps: [
    { pair: 'kovalent', right: 'nach Gruppen im Baum', misconception: 'wk-mis-einteilung-vermischt' },
    { pair: 'funktion', right: 'nach der Bindungsart', misconception: 'wk-mis-einteilung-vermischt' },
    { pair: 'verbund', right: 'nach der Verwendung', misconception: 'wk-mis-einteilung-vermischt' },
  ],
  hint: 'Bindungsarten enden auf „Bindung“, die Verwendung sagt, wozu der Werkstoff dient, der Baum nennt Gruppen von Werkstoffen.',
  explanation: {
    detailed: 'Die Vorlesung teilt Werkstoffe dreimal unabhängig ein: nach der Bindungsart (Metall-, Ionen-, kovalente Bindung, Van der Waals), nach der Verwendung (Konstruktions-, Funktions-, Werkzeugwerkstoffe) und nach Gruppen im Baum (Metalle mit Eisen- und Nichteisenmetallen, Nichtmetalle, Verbundwerkstoffe).',
    short: 'Bindungsart, Verwendung und Gruppen im Baum sind drei getrennte Einteilungen.',
  },
  cards: ['wk-einteilungen'],
  ref: EINTEILUNG,
})

const FUNKTION = single({
  id: 'wk-g-funktionswerkstoff',
  no: 202,
  level: 2,
  fact: 'funktionswerkstoff',
  part: 'einteilungen',
  title: 'Nach der Verwendung',
  prompt: 'Der Kupferdraht einer Spule soll vor allem den Strom leiten. Wie heißt ein Werkstoff, der so eine physikalische Aufgabe erfüllt?',
  correct: { id: 'r', text: 'Funktionswerkstoff' },
  wrong: [
    { id: 'f1', text: 'Konstruktionswerkstoff', misconception: 'wk-mis-verwendung-vertauscht' },
    { id: 'f2', text: 'Werkzeugwerkstoff', misconception: 'wk-mis-verwendung-vertauscht' },
    { id: 'f3', text: 'Nichteisenmetall', misconception: 'wk-mis-einteilung-vermischt' },
    { id: 'f4', text: 'Metallbindung', misconception: 'wk-mis-einteilung-vermischt' },
  ],
  hint: 'Gesucht ist ein Begriff aus der Einteilung nach der Verwendung.',
  explanation: {
    detailed: 'Nach der Verwendung unterscheidet man: Konstruktionswerkstoffe tragen Lasten, Funktionswerkstoffe erfüllen eine physikalische Aufgabe wie Leiten oder Isolieren, Werkzeugwerkstoffe bearbeiten andere Werkstoffe. Der Draht einer Spule leitet: ein Funktionswerkstoff.',
    short: 'Leiten ist eine physikalische Aufgabe: Funktionswerkstoff.',
  },
  cards: ['wk-einteilungen'],
  ref: ERGAENZUNG,
})

const VERWENDUNG = match({
  id: 'wk-g-verwendung',
  no: 203,
  level: 2,
  fact: 'verwendung-bauteile',
  part: 'einteilungen',
  title: 'Wozu der Werkstoff dient',
  prompt: 'Ordne jedem Bauteil zu, als was sein Werkstoff hier vor allem dient.',
  pairs: [
    { id: 'traeger', left: 'Stahlträger einer Halle', right: 'Konstruktionswerkstoff' },
    { id: 'welle', left: 'Antriebswelle eines Getriebes', right: 'Konstruktionswerkstoff' },
    { id: 'draht', left: 'Kupferdraht einer Spule', right: 'Funktionswerkstoff' },
    { id: 'isolator', left: 'Keramikisolator einer Freileitung', right: 'Funktionswerkstoff' },
    { id: 'bohrer', left: 'Spitze eines Bohrers', right: 'Werkzeugwerkstoff' },
    { id: 'schneide', left: 'Schneidplatte aus Hartmetall', right: 'Werkzeugwerkstoff' },
  ],
  traps: [
    { pair: 'draht', right: 'Konstruktionswerkstoff', misconception: 'wk-mis-verwendung-vertauscht' },
    { pair: 'bohrer', right: 'Konstruktionswerkstoff', misconception: 'wk-mis-verwendung-vertauscht' },
    { pair: 'isolator', right: 'Werkzeugwerkstoff', misconception: 'wk-mis-verwendung-vertauscht' },
  ],
  hint: 'Trägt das Teil eine Last, erfüllt es eine physikalische Aufgabe oder bearbeitet es ein anderes Werkstück?',
  explanation: {
    detailed: 'Träger und Welle tragen Lasten: Konstruktionswerkstoffe. Draht und Isolator leiten bzw. isolieren: Funktionswerkstoffe. Bohrerspitze und Schneidplatte bearbeiten andere Werkstoffe: Werkzeugwerkstoffe.',
    short: 'Tragen, eine physikalische Aufgabe erfüllen, bearbeiten.',
  },
  cards: ['wk-einteilungen'],
  ref: ERGAENZUNG,
})

const BAUM_OBEN = single({
  id: 'wk-g-baum-oben',
  resultFigure: 'wk-baum:metalle,nichtmetalle,verbund',
  no: 204,
  level: 2,
  fact: 'baum-oberste-ebene',
  part: 'einteilungen',
  title: 'Oberste Stufe im Baum',
  prompt: 'In welche drei Gruppen teilt der Baum der Werkstoffgruppen ganz oben?',
  correct: { id: 'r', text: 'Metalle, Nichtmetalle und Verbundwerkstoffe' },
  wrong: [
    { id: 'f1', text: 'Metalle, Kunststoffe und Keramik', misconception: 'wk-mis-baum-ebene' },
    {
      id: 'f2',
      text: 'Metallbindung, Ionenbindung und kovalente Bindung',
      misconception: 'wk-mis-einteilung-vermischt',
      why: { detailed: 'Das sind Bindungsarten, also eine andere Einteilung. Gefragt sind Gruppen von Werkstoffen im Baum.', short: 'Das sind Bindungsarten, keine Gruppen im Baum.' },
    },
    {
      id: 'f3',
      text: 'Konstruktions-, Funktions- und Werkzeugwerkstoffe',
      misconception: 'wk-mis-einteilung-vermischt',
      why: { detailed: 'Das ist die Einteilung nach der Verwendung. Gefragt sind die Gruppen im Baum.', short: 'Das ist die Einteilung nach der Verwendung.' },
    },
    { id: 'f4', text: 'Eisenwerkstoffe, Nichteisenmetalle und Nichtmetalle', misconception: 'wk-mis-baum-ebene' },
  ],
  hint: 'Gesucht ist die Einteilung nach Gruppen, und zwar ihre oberste Stufe. Wo stehen Hartmetall und faserverstärkte Kunststoffe?',
  explanation: {
    detailed: 'Ganz oben stehen Metalle, Nichtmetalle und Verbundwerkstoffe. Darunter teilen sich die Metalle in Eisenwerkstoffe und Nichteisenmetalle, die Nichtmetalle in natürliche und künstliche; die Verbundwerkstoffe haben keine weitere Stufe.',
    short: 'Metalle, Nichtmetalle, Verbundwerkstoffe.',
  },
  cards: ['wk-baum'],
  ref: BAUM,
})

const BAUM_WEG = order({
  id: 'wk-g-baum-weg',
  resultFigure: 'wk-baum:Cu',
  no: 205,
  level: 2,
  fact: 'baum-weg',
  part: 'einteilungen',
  title: 'Weg durch den Baum',
  prompt: 'Ordne die Stufen im Baum der Werkstoffgruppen auf dem Weg zu Kupfer: von der allgemeinsten Gruppe bis zum Werkstoff.',
  items: [
    { id: 'metalle', text: 'Metalle' },
    { id: 'ne', text: 'Nichteisenmetalle' },
    { id: 'schwer', text: 'Schwermetalle' },
    { id: 'kupfer', text: 'Kupfer' },
  ],
  first: 'allgemeinste Gruppe',
  last: 'der Werkstoff selbst',
  traps: [
    {
      kind: 'swap',
      before: 'schwer',
      after: 'ne',
      misconception: 'wk-mis-baum-ebene',
      why: { detailed: 'Leicht- und Schwermetalle sind die beiden Teile einer anderen Gruppe; sie stehen eine Stufe darunter, nicht darüber.', short: 'Die Schwermetalle sind ein Teil einer anderen Gruppe.' },
    },
  ],
  hint: 'Welche Gruppe enthält welche? Die Leicht- und Schwermetalle sind Teile einer anderen Gruppe.',
  explanation: {
    detailed: 'Kupfer ist ein Metall, genauer ein Nichteisenmetall, und darunter wegen seiner großen Dichte ein Schwermetall. Jede Stufe ist ein Teil der Stufe darüber.',
    short: 'Metalle, Nichteisenmetalle, Schwermetalle, Kupfer.',
  },
  cards: ['wk-baum'],
  ref: BAUM,
})

const GRENZE_KGM3 = single({
  id: 'wk-g-grenze-kgm3',
  resultFigure: 'wk-dichte:kg',
  no: 206,
  level: 2,
  fact: 'grenze-umrechnen',
  part: 'leicht-schwer',
  title: 'Grenze in anderer Einheit',
  prompt: T`Die Grenze zwischen Leicht- und Schwermetallen liegt bei $5\,\mathrm{g/cm^3}$. Wie viel ist das in $\mathrm{kg/m^3}$?`,
  correct: { id: 'r', text: T`$5000\,\mathrm{kg/m^3}$` },
  wrong: [
    { id: 'f1', text: T`$5\,\mathrm{kg/m^3}$` },
    { id: 'f2', text: T`$500\,\mathrm{kg/m^3}$` },
    { id: 'f3', text: T`$5\,000\,000\,\mathrm{kg/m^3}$` },
    { id: 'f4', text: T`$0{,}005\,\mathrm{kg/m^3}$` },
  ].map((w) => ({ ...w, misconception: 'wk-mis-dichte-einheit' })),
  hint: T`Rechne Masse und Volumen getrennt um: Wie viele Gramm sind ein Kilogramm, wie viele $\mathrm{cm^3}$ ein $\mathrm{m^3}$?`,
  explanation: {
    detailed: T`$5\,\frac{\mathrm{g}}{\mathrm{cm^3}} = 5\,\frac{0{,}001\,\mathrm{kg}}{10^{-6}\,\mathrm{m^3}} = 5000\,\frac{\mathrm{kg}}{\mathrm{m^3}}$. Merke: $1\,\mathrm{g/cm^3} = 1\,\mathrm{kg/dm^3} = 1000\,\mathrm{kg/m^3}$.`,
    short: T`$1\,\mathrm{g/cm^3} = 1000\,\mathrm{kg/m^3}$.`,
  },
  cards: ['wk-leicht-schwer'],
  ref: ERGAENZUNG,
})

const LEICHT_SCHWER_AUSSAGEN = multiAt(2)({
  id: 'wk-g-leicht-schwer-aussagen',
  resultFigure: 'wk-dichte',
  no: 207,
  fact: 'leicht-schwer-aussagen',
  part: 'leicht-schwer',
  title: 'Leicht- und Schwermetalle',
  prompt: 'Welche Aussagen über Leicht- und Schwermetalle stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Aluminium und Magnesium sind Leichtmetalle.',
    'Titan zählt zu den Leichtmetallen, obwohl es sehr fest ist.',
    'Kupfer, Zink und Blei sind Schwermetalle.',
    'Auch übliche Leichtmetalle wie Aluminium gehen im Wasser unter.',
  ],
  wrong: [
    { id: 'f1', text: 'Titan ist ein Schwermetall, weil es fester ist als Stahl.', misconception: 'wk-mis-titan-schwer' },
    { id: 'f2', text: 'Zinn ist ein Leichtmetall, weil es schon bei niedriger Temperatur schmilzt.', misconception: 'wk-mis-zink-leicht' },
    { id: 'f3', text: 'Leichtmetalle schwimmen auf Wasser.', misconception: 'wk-mis-leicht-schwimmt' },
    { id: 'f4', text: 'Ob ein Metall leicht oder schwer ist, hängt von der Größe des Stücks ab.', misconception: 'wk-mis-masse-statt-dichte' },
  ],
  hint: T`Es zählt nur die Dichte des Stoffs, verglichen mit $5\,\mathrm{g/cm^3}$; Wasser hat knapp $1\,\mathrm{g/cm^3}$.`,
  explanation: {
    detailed: T`Leichtmetalle liegen unter $5\,\mathrm{g/cm^3}$ (Aluminium, Magnesium, Titan), Schwermetalle darüber (Kupfer, Zink, Zinn, Blei). Die Einteilung hängt nur vom Stoff ab. Weil Wasser knapp $1\,\mathrm{g/cm^3}$ hat, gehen auch Aluminium ($2{,}7\,\mathrm{g/cm^3}$) und Magnesium darin unter.`,
    short: T`Nur die Dichte des Stoffs zählt; die Grenze ist $5\,\mathrm{g/cm^3}$, nicht Wasser.`,
  },
  cards: ['wk-leicht-schwer'],
  ref: ERGAENZUNG,
})

const TECHNIK_AUSSAGEN = multiAt(2)({
  id: 'wk-g-technik-aussagen',
  no: 208,
  fact: 'werkstoffe-treiben-technik',
  part: 'einsatz',
  title: 'Werkstoffe in der Technik',
  prompt: 'Welche Aussagen über den Einsatz von Werkstoffen in der Technik stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Zahnimplantate und Hüftprothesen sind oft aus Titan.',
    'In einer Hüftprothese gleitet oft Metall auf Polyethylen.',
    'Moderne Karosserien verbinden Stahlblech und Aluminium in Mischbauweise.',
    'Im Flugzeugbau steckt viel Titan.',
  ],
  wrong: [
    { id: 'f1', text: 'Isolatoren an Hochspannungsleitungen sind aus Metall, weil es gut isoliert.', misconception: 'wk-mis-metall-isoliert' },
    { id: 'f2', text: 'Ein Rotorblatt aus glasfaserverstärktem Kunststoff ist ein reines Kunststoffteil.', misconception: 'wk-mis-verbund-kunststoff' },
    { id: 'f3', text: 'Keramik eignet sich für Stromkabel, weil sie den Strom gut leitet.', misconception: 'wk-mis-keramik-leiter' },
    { id: 'f4', text: 'Hartmetall ist ein Metall und wird deshalb wie Stahl zu Blechen gewalzt.', misconception: 'wk-mis-hartmetall-metall' },
  ],
  hint: 'Neue Werkstoffe treiben die Technik: Denk an Luftfahrt, Medizintechnik und Fahrzeugbau.',
  explanation: {
    detailed: 'In der Medizintechnik ist Titan der Werkstoff für Implantate; in Hüftprothesen gleitet Metall auf Polyethylen. Flugzeuge enthalten viel Titan, Karosserien mischen Stahl und Aluminium. Isolatoren sind aus Keramik, Rotorblätter aus Verbundwerkstoffen, Hartmetall ist ebenfalls ein Verbund.',
    short: 'Titan für Implantate und Flugzeuge, Mischbauweise im Auto.',
  },
  cards: ['wk-werkstoffwahl'],
  ref: TECHNIK,
})

const KERAMIK = multiAt(2)({
  id: 'wk-g-keramik',
  no: 209,
  fact: 'keramik-einsatz',
  part: 'einsatz',
  title: 'Keramik in der Technik',
  prompt: 'Welche Aussagen über Keramik in der Technik stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Keramik schützt Bauteile vor Verschleiß.',
    'Keramik isoliert gegen elektrischen Strom.',
    'Keramik isoliert gegen Wärme.',
    'Isolatoren an Hochspannungsleitungen sind oft aus Keramik.',
  ],
  wrong: [
    { id: 'f1', text: 'Keramik eignet sich für Stromkabel, weil sie den Strom gut leitet.' },
    { id: 'f2', text: 'Keramik eignet sich für Kühlkörper, weil sie Wärme schnell abführt.' },
    { id: 'f3', text: 'Keramik dient als Leiter in den Spulen von Elektromotoren.' },
    { id: 'f4', text: 'Heizdrähte, durch die ein starker Strom fließt, sind aus Keramik.' },
  ].map((w) => ({ ...w, misconception: 'wk-mis-keramik-leiter' })),
  hint: 'Leitet Keramik Strom und Wärme gut oder schlecht? Und wie verhält sie sich gegen Abrieb?',
  explanation: {
    detailed: 'Keramik ist sehr hart und leitet Strom und Wärme kaum. Deshalb schützt sie vor Verschleiß und isoliert, etwa als Isolator an Hochspannungsleitungen oder als Hitzeschutz. Für Leiter, Kühlkörper und Heizdrähte braucht man dagegen Metalle.',
    short: 'Verschleißschutz und Isolieren gegen Strom und Wärme.',
  },
  cards: ['wk-werkstoffwahl'],
  ref: EINSATZ,
})

const RENNOFEN = multiAt(2)({
  id: 'wk-g-rennofen',
  no: 210,
  fact: 'rennofen-luppe',
  part: 'geschichte',
  title: 'Rennofen',
  prompt: 'Welche Aussagen über den Rennofen stimmen? Wähle alle richtigen Aussagen.',
  correct: ['Luft kam durch eine Düse in den Ofen.', 'Flüssig lief nur die Schlacke ab.', 'Zurück blieb eine feste, schwammige Luppe.', 'Die Luppe verdichtete man durch Schmieden.'],
  wrong: [
    { id: 'f1', text: 'Im Rennofen wurde das Eisen flüssig und in Formen gegossen.' },
    { id: 'f2', text: 'Aus dem Rennofen kam flüssiger Stahl, der in Barren erstarrte.' },
    { id: 'f3', text: 'Das Eisen lief unten flüssig ab, die Schlacke blieb als fester Klumpen zurück.' },
  ].map((w) => ({ ...w, misconception: 'wk-mis-rennofen-fluessig' })),
  hint: 'Wurde es im Rennofen heiß genug, um Eisen zu schmelzen?',
  explanation: {
    detailed: 'Im Rennofen reichte die Hitze nicht, um Eisen zu schmelzen; flüssig lief nur die Schlacke ab. Luft kam durch eine Düse. Zurück blieb ein fester, schwammiger Klumpen, die Luppe. Man verdichtete ihn durch Schmieden und trieb dabei Schlacke heraus.',
    short: 'Eine feste Luppe, die geschmiedet wurde; flüssig nur die Schlacke.',
  },
  cards: ['wk-zeitalter'],
  ref: EISEN,
})

const HOCHOFEN = multiAt(2)({
  id: 'wk-g-hochofen',
  no: 211,
  fact: 'hochofen-brennstoff',
  part: 'geschichte',
  title: 'Brennstoff des Hochofens',
  prompt: 'Welche Aussagen über den Brennstoff der Hochöfen stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Die ersten Hochöfen liefen mit Holzkohle.',
    'Später heizte man die Hochöfen mit Koks.',
    'Der Brennstoff je Tonne Roheisen sank von mehreren Tonnen auf unter eine halbe Tonne.',
  ],
  wrong: [
    { id: 'f1', text: 'Hochöfen liefen von Anfang an mit Koks.' },
    { id: 'f2', text: 'Holzkohle kam im Hochofen erst nach dem Koks, weil sie billiger wurde.' },
    { id: 'f3', text: 'Schon die ersten Hochöfen brauchten Koks, weil Holzkohle für Eisen nicht heiß genug brennt.' },
  ].map((w) => ({ ...w, misconception: 'wk-mis-hochofen-koks' })),
  hint: 'Womit heizte man schon den Rennofen?',
  explanation: {
    detailed: 'Die ersten Hochöfen liefen wie der Rennofen mit Holzkohle. Später kam Koks. Der Bedarf an Brennstoff je Tonne Roheisen sank dabei von mehreren Tonnen Holzkohle (frühes 19. Jahrhundert) auf unter eine halbe Tonne Koks.',
    short: 'Erst Holzkohle, dann Koks; viel weniger Brennstoff je Tonne.',
  },
  cards: ['wk-zeitalter'],
  ref: EISEN,
})

const RENNOFEN_ROHSTOFFE = single({
  id: 'wk-g-rennofen-rohstoffe',
  no: 212,
  level: 2,
  fact: 'rennofen-rohstoffe',
  part: 'geschichte',
  title: 'Was in den Rennofen kam',
  prompt: 'Womit wurde ein Rennofen beschickt?',
  correct: { id: 'r', text: 'Mit Raseneisenerz und Holzkohle; Luft kam durch eine Düse' },
  wrong: [
    { id: 'f1', text: 'Mit Eisenerz und Koks, wie ein heutiger Hochofen', misconception: 'wk-mis-hochofen-koks' },
    { id: 'f2', text: 'Mit Schrott, der im Ofen flüssig wurde', misconception: 'wk-mis-rennofen-fluessig' },
    { id: 'f3', text: 'Mit reinem Eisen, das man darin nur noch umschmolz und dann goss', misconception: 'wk-mis-rennofen-fluessig' },
    {
      id: 'f4',
      text: 'Mit Erz aus tiefen Bergwerken, weil Eisenerz an der Oberfläche fehlte',
      misconception: 'wk-mis-erz-selten',
      why: { detailed: 'Eisenerz war nicht knapp; man musste dafür nicht tief graben.', short: 'Eisenerz war nicht knapp.' },
    },
  ],
  hint: 'Das Erz lag oft dicht unter der Grasnarbe, und Koks gab es noch nicht.',
  explanation: {
    detailed: 'In den Rennofen kamen Raseneisenerz, das dicht unter der Oberfläche lag, und Holzkohle als Brennstoff. Durch eine Düse blies man Luft hinein; die Schlacke lief unten ab.',
    short: 'Raseneisenerz, Holzkohle und Luft durch eine Düse.',
  },
  cards: ['wk-zeitalter'],
  ref: EISEN,
})

const UEBERLAPPUNG = { detailed: 'Die Überlappung ist kein Irrtum: Beide Abschnitte laufen in Europa eine Zeit lang nebeneinander her. Gesucht ist der Grund dafür.', short: 'Die Überlappung ist kein Irrtum.' }

const ANTIKE = single({
  id: 'wk-g-antike',
  resultFigure: 'wk-zeit:ueberlappung',
  no: 213,
  level: 2,
  fact: 'antike-ueberlappt',
  part: 'geschichte',
  title: 'Eisenzeit und Antike',
  prompt: 'In Europa überlappen sich Eisenzeit und Antike zeitlich. Wie kann das sein?',
  correct: { id: 'r', text: 'Zwei verschiedene Einteilungen: nach Werkstoffen und nach Kultur' },
  wrong: [
    { id: 'f1', text: 'Gar nicht, die Antike beginnt erst, wenn die Eisenzeit endet', misconception: 'wk-mis-antike-nach', why: UEBERLAPPUNG },
    {
      id: 'f2',
      text: 'Die Antike ist nach dem Marmor benannt und gehört zur Urgeschichte',
      misconception: 'wk-mis-epochen-werkstoff',
      why: { detailed: 'Die Antike heißt nicht nach einem Werkstoff, und sie gehört nicht mehr zur Urgeschichte.', short: 'Die Antike heißt nicht nach Marmor.' },
    },
    {
      id: 'f3',
      text: 'Weil alle Zeitalter überall auf der Welt gleichzeitig lagen',
      misconception: 'wk-mis-zeitalter-ueberall',
      why: { detailed: 'Selbst wenn die Zeitalter überall gleich lägen, erklärte das keine Überlappung zweier Abschnitte. Außerdem waren sie je nach Region verschieden.', short: 'Das erklärt keine Überlappung.' },
    },
    { id: 'f4', text: 'Gar nicht, die Eisenzeit endete erst, als die Antike vorbei war', misconception: 'wk-mis-antike-nach', why: UEBERLAPPUNG },
  ],
  hint: 'Wonach sind die Zeitalter der Urgeschichte benannt, und wonach die späteren Epochen?',
  explanation: {
    detailed: 'Stein-, Bronze- und Eisenzeit teilen nach dem wichtigsten Werkstoff ein, Antike, Mittelalter und Neuzeit nach Kultur und Technik. Zwei verschiedene Einteilungen müssen nicht lückenlos aneinander anschließen, deshalb überlappen sich Eisenzeit und Antike.',
    short: 'Zwei Einteilungen, die sich überlappen dürfen.',
  },
  cards: ['wk-zeitalter'],
  ref: ZEITALTER,
})

const REGIONEN = multiAt(2)({
  id: 'wk-g-regionen',
  resultFigure: 'wk-zeit',
  no: 214,
  fact: 'zeitalter-regional',
  part: 'geschichte',
  title: 'Zeitalter der Urgeschichte',
  prompt: 'Welche Aussagen über die Zeitalter der Urgeschichte stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Wann ein Zeitalter begann, war je nach Region verschieden.',
    'Die Bronzezeit kam vor der Eisenzeit.',
    'Die Zeitalter der Urgeschichte sind nach dem wichtigsten Werkstoff benannt.',
    'Eisen setzte sich später durch als Bronze, obwohl es härter ist.',
  ],
  wrong: [
    { id: 'f1', text: 'Die Bronzezeit begann überall auf der Welt im selben Jahr.', misconception: 'wk-mis-zeitalter-ueberall' },
    { id: 'f2', text: 'Die Eisenzeit kam vor der Bronzezeit.', misconception: 'wk-mis-eisen-vor-bronze' },
    { id: 'f3', text: 'Auch Antike und Mittelalter sind nach Werkstoffen benannt.', misconception: 'wk-mis-epochen-werkstoff' },
    { id: 'f4', text: 'Eisen kam erst nach der Bronze, weil es kaum Eisenerz gab.', misconception: 'wk-mis-erz-selten' },
  ],
  hint: 'Hing der Werkstoff einer Gegend davon ab, was man dort schon konnte? Und was brauchte Eisen, was Bronze nicht brauchte?',
  explanation: {
    detailed: 'Die Zeitalter der Urgeschichte heißen nach dem wichtigsten Werkstoff: Stein, Bronze, Eisen. Wann man in einer Gegend Bronze oder Eisen herstellen konnte, war je nach Region verschieden. Eisen kam nach der Bronze, obwohl es härter ist, weil es viel höhere Temperaturen braucht; Eisenerz gab es reichlich.',
    short: 'Nach Werkstoffen benannt, je nach Region verschieden, Eisen nach Bronze.',
  },
  cards: ['wk-zeitalter'],
  ref: ZEITALTER,
})

const BRONZE_AUSSAGEN = multiAt(2)({
  id: 'wk-g-bronze-aussagen',
  no: 215,
  fact: 'bronze-aussagen',
  part: 'geschichte',
  title: 'Bronze',
  prompt: 'Welche Aussagen über Bronze stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Bronze ist eine Legierung aus Kupfer und Zinn.',
    'In Bronze ist Kupfer der Hauptbestandteil.',
    'Bronze wurde in offene Sandformen oder in wiederverwendbare Steinformen gegossen.',
    'Bronze gilt als das erste Beispiel einer Legierung.',
  ],
  wrong: [
    { id: 'f1', text: 'Bronze ist eine Legierung aus Kupfer und Zink.', misconception: 'wk-mis-bronze-messing' },
    { id: 'f2', text: 'In Bronze ist Zinn der Hauptbestandteil.', misconception: 'wk-mis-bronze-zinn-haupt' },
    { id: 'f3', text: 'Bronze ist ein reines Metall, das man nur aus dem Erz schmelzen muss.', misconception: 'wk-mis-legierung-rein' },
    { id: 'f4', text: 'Bronze ist ein Verbundwerkstoff aus zwei Metallen.', misconception: 'wk-mis-legierung-verbund' },
    { id: 'f5', text: 'Bronze ist härter und widerstandsfähiger als Eisen.', misconception: 'wk-mis-eisen-weich' },
  ],
  hint: 'Woraus besteht Bronze, und in welchem Verhältnis etwa?',
  explanation: {
    detailed: 'Bronze ist Kupfer mit Zinn, etwa 9 : 1 nach Masse, und das erste Beispiel einer Legierung. Man goss sie in offene Sandformen oder in Steinformen, die sich wiederverwenden ließen. Kupfer mit Zink heißt Messing.',
    short: 'Kupfer mit wenig Zinn, gegossen in Sand- oder Steinformen.',
  },
  cards: ['wk-bronze'],
})

const WERKZEUG = single({
  id: 'wk-g-werkzeugwerkstoff',
  no: 216,
  level: 2,
  fact: 'werkzeugwerkstoff',
  part: 'einteilungen',
  title: 'Werkzeugwerkstoff',
  prompt: 'Was kennzeichnet einen Werkzeugwerkstoff?',
  correct: { id: 'r', text: 'Er bearbeitet andere Werkstoffe, etwa als Schneide' },
  wrong: [
    { id: 'f1', text: 'Er trägt Lasten, etwa als Träger einer Halle oder als Welle', misconception: 'wk-mis-verwendung-vertauscht' },
    { id: 'f2', text: 'Er erfüllt eine physikalische Aufgabe wie Strom leiten', misconception: 'wk-mis-verwendung-vertauscht' },
    { id: 'f3', text: 'Er hat eine bestimmte Bindungsart, die kovalente Bindung', misconception: 'wk-mis-einteilung-vermischt' },
    { id: 'f4', text: 'Er bildet im Baum eine eigene Gruppe neben Metallen und Nichtmetallen', misconception: 'wk-mis-einteilung-vermischt' },
  ],
  hint: 'Der Name kommt aus der Einteilung nach der Verwendung. Wozu braucht man ein Werkzeug?',
  explanation: {
    detailed: 'Werkzeugwerkstoffe bearbeiten andere Werkstoffe, etwa als Schneide, Bohrerspitze oder Umformwerkzeug. Sie gehören zur Einteilung nach der Verwendung, neben den Konstruktions- und Funktionswerkstoffen.',
    short: 'Er bearbeitet andere Werkstoffe.',
  },
  cards: ['wk-einteilungen'],
  ref: ERGAENZUNG,
})

// ================================================================ Klausurniveau

// eigene Texte für Antworten, deren Urteil oder Grund an einer Eigenschaft von Keramik hängt: nur den Grund widerlegen
const KERAMIK_GRUND = { detailed: 'Keramik leitet den Strom so gut wie gar nicht; dieser Grund trifft nicht zu.', short: 'Keramik leitet den Strom kaum.' }

const WAHL_ISOLATOR = single({
  id: 'wk-g-wahl-isolator',
  no: 301,
  level: 3,
  fact: 'wahl-isolator',
  part: 'einsatz',
  title: 'Ungeeignet für den Isolator',
  prompt: 'Für die Isolatoren einer Hochspannungsleitung stehen Keramik, Glas, Aluminium und ein witterungsfester Kunststoff zur Wahl. Welcher Werkstoff ist ungeeignet, und warum?',
  correct: { id: 'r', text: 'Aluminium, weil es als Metall den Strom leitet' },
  wrong: [
    { id: 'f1', text: 'Keramik, weil sie den Strom zu gut leitet', misconception: 'wk-mis-keramik-leiter', why: KERAMIK_GRUND },
    { id: 'f2', text: 'Glas, weil es als Naturwerkstoff im Freien verwittert', misconception: 'wk-mis-kuenstlich-natur' },
    { id: 'f3', text: 'Keramik, weil sie als Naturwerkstoff Feuchtigkeit aufsaugt und dann leitet', misconception: 'wk-mis-kuenstlich-natur' },
    {
      id: 'f4',
      text: 'Aluminium, weil es so gut isoliert, dass sich die Leitung aufheizt',
      misconception: 'wk-mis-metall-isoliert',
      why: { detailed: 'Aluminium isoliert nicht; dieser Grund trifft nicht zu. Prüfe bei jeder Antwort Urteil und Grund.', short: 'Aluminium isoliert nicht.' },
    },
  ],
  hint: 'Was darf ein Isolator auf keinen Fall? Prüfe bei jedem Werkstoff nicht nur das Urteil, sondern auch den Grund.',
  explanation: {
    detailed: 'Ein Isolator darf den Strom nicht leiten. Keramik, Glas und der Kunststoff leiten kaum und sind geeignet. Aluminium leitet als Metall den Strom gut: Die Leitung hätte sonst Verbindung zum Mast.',
    short: 'Aluminium leitet als Metall den Strom.',
  },
  cards: ['wk-werkstoffwahl'],
  ref: BLATT,
})

const WAHL_KABEL = single({
  id: 'wk-g-wahl-kabel',
  no: 302,
  level: 3,
  fact: 'wahl-kabel',
  part: 'einsatz',
  title: 'Ungeeignet für den Leiter',
  prompt: 'Für das Leiterseil einer Freileitung kommen Kupfer, Aluminium und Porzellan in Frage. Welcher Werkstoff ist ungeeignet, und warum?',
  correct: { id: 'r', text: 'Porzellan, weil es als Keramik den Strom kaum leitet' },
  wrong: [
    {
      id: 'f1',
      text: 'Kupfer, weil Metalle den Strom isolieren',
      misconception: 'wk-mis-metall-isoliert',
      why: { detailed: 'Kupfer isoliert nicht; dieser Grund trifft nicht zu.', short: 'Kupfer isoliert nicht.' },
    },
    { id: 'f2', text: 'Porzellan, weil es als Naturwerkstoff zu teuer ist', misconception: 'wk-mis-kuenstlich-natur' },
    { id: 'f3', text: 'Kupfer, weil es als Leichtmetall zu weich für ein Leiterseil ist', misconception: 'wk-mis-zink-leicht' },
    { id: 'f4', text: 'Porzellan, weil Keramik den Strom so gut leitet, dass das Seil überhitzt', misconception: 'wk-mis-keramik-leiter', why: KERAMIK_GRUND },
  ],
  hint: 'Was muss ein Leiter vor allem können? Achte auf das Urteil und auf den Grund.',
  explanation: {
    detailed: 'Das Leiterseil soll den Strom gut führen. Kupfer und Aluminium leiten als Metalle gut; bei Freileitungen nimmt man meist Aluminium, weil es leicht ist. Porzellan ist eine Keramik und leitet den Strom kaum; es taugt zum Isolieren, nicht als Leiter.',
    short: 'Porzellan ist Keramik und leitet kaum.',
  },
  cards: ['wk-werkstoffwahl'],
  ref: BLATT,
})

const ANFORDERUNG_IMPLANTAT = single({
  id: 'wk-g-anf-implantat',
  no: 303,
  level: 3,
  fact: 'anforderung-implantat',
  part: 'einsatz',
  title: 'Wichtigste Anforderung',
  prompt: 'Welche Anforderung ist an den Werkstoff eines Zahnimplantats am wichtigsten?',
  correct: { id: 'r', text: 'Er muss im Körper verträglich sein und darf nicht schaden' },
  wrong: [
    { id: 'f1', text: 'Er muss möglichst wenig kosten, damit sich jeder ein Implantat leisten kann' },
    { id: 'f2', text: 'Er muss glänzen, weil man das Implantat beim Lächeln sieht' },
    { id: 'f3', text: 'Er muss den Strom gut leiten, wie das Kupfer in einem Kabel' },
    { id: 'f4', text: 'Er muss so leicht sein wie ein Bauteil im Flugzeug' },
  ].map((w) => ({ ...w, misconception: 'wk-mis-nebensache' })),
  hint: 'Das Implantat bleibt jahrelang im Kiefer. Was darf dabei auf keinen Fall passieren?',
  explanation: {
    detailed: 'Ein Implantat steckt dauerhaft im Körper. Es darf nichts abgeben, was schadet, und darf nicht abgestoßen werden. Diese Verträglichkeit geht vor allem anderen; deshalb nimmt man meist Titan.',
    short: 'Verträglich für den Körper.',
  },
  cards: ['wk-werkstoffwahl'],
  ref: BLATT,
})

const ANFORDERUNG_BRETT = single({
  id: 'wk-g-anf-brett',
  no: 304,
  level: 3,
  fact: 'anforderung-lebensmittel',
  part: 'einsatz',
  title: 'Wichtigste Anforderung',
  prompt: 'Welche Anforderung ist an den Werkstoff eines Schneidebretts für die Küche am wichtigsten?',
  correct: { id: 'r', text: 'Er darf nichts Schädliches an Lebensmittel abgeben' },
  wrong: [
    { id: 'f1', text: 'Er muss so leicht wie möglich sein' },
    { id: 'f2', text: 'Er muss bei hoher Temperatur fest bleiben wie ein Teil im Triebwerk' },
    { id: 'f3', text: 'Er muss in jeder Farbe erhältlich sein' },
    { id: 'f4', text: 'Er muss den Strom gut isolieren, wie der Griff eines Werkzeugs' },
  ].map((w) => ({ ...w, misconception: 'wk-mis-nebensache' })),
  hint: 'Was berührt das Brett ständig, und was darf dabei nicht passieren?',
  explanation: {
    detailed: 'Auf dem Brett liegen ständig Lebensmittel. Der Werkstoff darf deshalb nichts abgeben, was der Gesundheit schadet. Gewicht, Farbe oder Hitzebeständigkeit sind hier Nebensache.',
    short: 'Unbedenklich für Lebensmittel.',
  },
  cards: ['wk-werkstoffwahl'],
  ref: BLATT,
})

const ANFORDERUNG_SKI = single({
  id: 'wk-g-anf-ski',
  no: 305,
  level: 3,
  fact: 'anforderung-kaelte',
  part: 'einsatz',
  title: 'Wichtigste Anforderung',
  prompt: 'Welche Anforderung ist an den Werkstoff der Schnalle einer Skibindung am wichtigsten?',
  correct: { id: 'r', text: 'Sie darf bei Kälte und Stößen nicht spröde brechen' },
  wrong: [
    { id: 'f1', text: 'Sie muss möglichst billig sein, weil Skifahren schon teuer genug ist' },
    { id: 'f2', text: 'Sie muss unbedenklich für Lebensmittel sein' },
    { id: 'f3', text: 'Sie muss bei der Hitze eines Backofens fest bleiben' },
    { id: 'f4', text: 'Sie muss durchsichtig sein, damit man den Schuh sieht' },
  ].map((w) => ({ ...w, misconception: 'wk-mis-nebensache' })),
  hint: 'Wo und wie wird die Schnalle benutzt? Was wäre beim Sturz gefährlich?',
  explanation: {
    detailed: 'Die Schnalle wird bei Frost benutzt und muss beim Fahren und Stürzen Stöße aushalten. Bricht sie spröde, kann das gefährlich werden. Preis oder Aussehen sind dagegen Nebensache.',
    short: 'Kälte und Stöße aushalten, ohne zu brechen.',
  },
  cards: ['wk-werkstoffwahl'],
  ref: BLATT,
})

const ANFORDERUNG_GELAENDER = single({
  id: 'wk-g-anf-gelaender',
  no: 306,
  level: 3,
  fact: 'anforderung-korrosion',
  part: 'einsatz',
  title: 'Besondere Anforderung',
  prompt: 'Ein Geländer auf einer Seebrücke bekommt ständig Salzwasser ab. Welche Anforderung an seinen Werkstoff kommt hier besonders dazu?',
  correct: { id: 'r', text: 'Er darf im Salzwasser nicht rosten oder zerfressen werden' },
  wrong: [
    { id: 'f1', text: 'Er muss so leicht wie möglich sein, damit man ihn gut tragen kann' },
    { id: 'f2', text: 'Er muss den Strom gut isolieren' },
    { id: 'f3', text: 'Er muss unbedenklich für Lebensmittel sein, wie ein Schneidebrett' },
    { id: 'f4', text: 'Er muss möglichst wenig kosten, egal wie lange er hält' },
  ].map((w) => ({ ...w, misconception: 'wk-mis-nebensache' })),
  hint: 'Was macht Salzwasser auf Dauer mit vielen Metallen?',
  explanation: {
    detailed: 'Salzwasser greift viele Werkstoffe an; ein Geländer, das rostet, wird mit der Zeit gefährlich. Neben der Festigkeit, die jedes Geländer braucht, ist hier deshalb die Beständigkeit gegen Korrosion entscheidend.',
    short: 'Beständig gegen Salzwasser, also gegen Korrosion.',
  },
  cards: ['wk-werkstoffwahl'],
  ref: BLATT,
})

const FALLEN_ZUORDNEN = match({
  id: 'wk-g-fallen-zuordnen',
  resultFigure: 'wk-baum:hartmetall,cfk,gusseisen,werkzeugstahl,Ti,Mg,Zn,Sn',
  no: 307,
  level: 3,
  fact: 'einordnung-fallen',
  part: 'einteilungen',
  title: 'Einordnen mit Fallen',
  prompt: 'Ordne jeden Werkstoff seinem Platz im Baum der Werkstoffgruppen zu. Hier stecken Fallen.',
  pairs: [
    { id: 'hartmetall', left: 'Hartmetall', right: 'Verbundwerkstoffe' },
    { id: 'cfk', left: 'kohlenstofffaserverstärkter Kunststoff', right: 'Verbundwerkstoffe' },
    { id: 'gusseisen', left: 'Gusseisen', right: 'Eisenwerkstoffe' },
    { id: 'werkzeugstahl', left: 'Werkzeugstahl', right: 'Eisenwerkstoffe' },
    { id: 'titan', left: 'Titan', right: 'Leichtmetalle' },
    { id: 'magnesium', left: 'Magnesium', right: 'Leichtmetalle' },
    { id: 'zink', left: 'Zink', right: 'Schwermetalle' },
    { id: 'zinn', left: 'Zinn', right: 'Schwermetalle' },
  ],
  traps: [
    { pair: 'hartmetall', right: 'Eisenwerkstoffe', misconception: 'wk-mis-hartmetall-metall' },
    { pair: 'gusseisen', right: 'Schwermetalle', misconception: 'wk-mis-gusseisen-ne' },
    { pair: 'titan', right: 'Schwermetalle', misconception: 'wk-mis-titan-schwer' },
    { pair: 'zinn', right: 'Leichtmetalle', misconception: 'wk-mis-zink-leicht' },
  ],
  hint: 'Lass dich nicht von Namen, Härte oder Festigkeit leiten: Woraus besteht der Werkstoff, und wie groß ist seine Dichte?',
  explanation: {
    detailed: T`Hartmetall und faserverstärkte Kunststoffe sind Verbundwerkstoffe. Gusseisen und Werkzeugstahl sind Eisenwerkstoffe. Unter den Nichteisenmetallen sind Titan und Magnesium Leichtmetalle (unter $5\,\mathrm{g/cm^3}$), Zink und Zinn Schwermetalle.`,
    short: 'Verbund, Eisenwerkstoff, leicht oder schwer nach der Dichte.',
  },
  cards: ['wk-baum', 'wk-leicht-schwer'],
  ref: BAUM,
})

const FALLEN_AUSSAGEN = multiAt(3)({
  id: 'wk-g-fallen-aussagen',
  resultFigure: 'wk-baum:hartmetall,gusseisen,Ti,glas,keramik',
  no: 308,
  fact: 'fallen-aussagen',
  part: 'einteilungen',
  title: 'Einordnen mit Fallen',
  prompt: 'Welche Aussagen zur Einordnung von Werkstoffen stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Hartmetall ist trotz seines Namens ein Verbundwerkstoff.',
    'Gusseisen ist ein Eisenwerkstoff, aber kein Stahl.',
    'Titan zählt zu den Leichtmetallen.',
    'Glas und Keramik werden künstlich hergestellt, sind aber keine Kunststoffe.',
  ],
  wrong: [
    { id: 'f1', text: 'Gusseisen gehört zu den Nichteisenmetallen, weil es kein Stahl ist.', misconception: 'wk-mis-gusseisen-ne' },
    { id: 'f2', text: 'Hartmetall ist ein besonders hartes Nichteisenmetall.', misconception: 'wk-mis-hartmetall-metall' },
    { id: 'f3', text: 'Titan ist wegen seiner hohen Festigkeit ein Schwermetall.', misconception: 'wk-mis-titan-schwer' },
    { id: 'f4', text: 'Ein glasfaserverstärkter Kunststoff gehört zu den Kunststoffen.', misconception: 'wk-mis-verbund-kunststoff' },
    { id: 'f5', text: 'Bronze ist ein Verbundwerkstoff aus Kupfer und Zinn.', misconception: 'wk-mis-legierung-verbund' },
  ],
  hint: 'Prüfe jede Aussage für sich: Name, Härte und Festigkeit entscheiden nicht über die Gruppe.',
  explanation: {
    detailed: 'Hartmetall und faserverstärkte Kunststoffe sind Verbundwerkstoffe. Gusseisen ist ein Eisenwerkstoff auf dem Zweig der Gusswerkstoffe, kein Stahl. Titan ist trotz seiner Festigkeit ein Leichtmetall. Glas und Keramik sind künstliche Nichtmetalle, aber keine Kunststoffe. Bronze ist eine Legierung.',
    short: 'Name, Härte und Festigkeit entscheiden nicht über die Gruppe.',
  },
  cards: ['wk-baum'],
  ref: BAUM,
})

const EINTEILUNG_FALLE = single({
  id: 'wk-g-einteilung-falle',
  no: 309,
  level: 3,
  fact: 'einteilung-mitschrift',
  part: 'einteilungen',
  title: 'Fehler in der Mitschrift',
  prompt: 'In einer Mitschrift steht: „Die Werkstoffgruppen sind Metalle, kovalente Werkstoffe und Funktionswerkstoffe.“ Was ist daran falsch?',
  correct: { id: 'r', text: 'Sie vermischt drei Einteilungen: Gruppen, Bindungsart und Verwendung' },
  wrong: [
    {
      id: 'f1',
      text: 'Nichts, das sind genau die drei obersten Gruppen im Baum',
      misconception: 'wk-mis-einteilung-vermischt',
      why: { detailed: 'Prüfe jeden der drei Begriffe für sich: Stammt jeder wirklich aus dem Baum der Werkstoffgruppen?', short: 'Prüfe, woher jeder Begriff stammt.' },
    },
    { id: 'f2', text: 'Es fehlen nur die Kunststoffe als vierte Gruppe neben den Metallen', misconception: 'wk-mis-baum-ebene' },
    { id: 'f3', text: 'Statt „kovalente Werkstoffe“ müsste dort „Keramik“ stehen, sonst stimmt es', misconception: 'wk-mis-baum-ebene' },
    {
      id: 'f4',
      text: 'Funktionswerkstoffe sind eine Bindungsart und gehören deshalb nicht dazu',
      misconception: 'wk-mis-einteilung-vermischt',
      why: { detailed: 'Funktionswerkstoffe sind keine Bindungsart. Und auch die anderen beiden Begriffe verdienen einen zweiten Blick.', short: 'Funktionswerkstoffe sind keine Bindungsart.' },
    },
  ],
  hint: 'Aus welcher Einteilung stammt jeder der drei Begriffe?',
  explanation: {
    detailed: 'Metalle sind eine Gruppe im Baum, kovalent ist eine Bindungsart, Funktionswerkstoffe stammen aus der Einteilung nach der Verwendung. Die Gruppen im Baum sind ganz oben Metalle, Nichtmetalle und Verbundwerkstoffe.',
    short: 'Drei Einteilungen vermischt.',
  },
  cards: ['wk-einteilungen'],
  ref: EINTEILUNG,
})

const LEGIERUNG_VERBUND = single({
  id: 'wk-g-legierung-verbund',
  no: 310,
  level: 3,
  fact: 'legierung-vs-verbund',
  part: 'einteilungen',
  title: 'Legierung oder Verbund',
  prompt: 'Was unterscheidet eine Legierung wie Bronze von einem Verbundwerkstoff wie Hartmetall?',
  correct: { id: 'r', text: 'Die Legierung entsteht aus einer Schmelze, der Verbund aus zwei gefügten Werkstoffen' },
  wrong: [
    {
      id: 'f1',
      text: 'Nichts, beide bestehen aus mehreren Stoffen und sind deshalb Verbundwerkstoffe',
      misconception: 'wk-mis-legierung-verbund',
      why: { detailed: 'Aus mehreren Stoffen bestehen beide; daran lässt sich kein Unterschied festmachen. Frag dich, wie die beiden Werkstoffe entstehen.', short: 'Frag dich, wie die beiden entstehen.' },
    },
    { id: 'f2', text: 'Die Legierung ist ein reines Metall, der Verbund dagegen ein Gemisch aus mehreren Stoffen', misconception: 'wk-mis-legierung-rein' },
    { id: 'f3', text: 'Hartmetall ist ein Metall, Bronze dagegen ein Verbund aus Kupfer und Zinn', misconception: 'wk-mis-hartmetall-metall' },
    { id: 'f4', text: 'Ein Verbund besteht immer aus Kunststoff, eine Legierung immer aus Metall', misconception: 'wk-mis-verbund-kunststoff' },
  ],
  hint: 'Denk daran, wie Bronze hergestellt wird und wie Hartmetall aufgebaut ist.',
  explanation: {
    detailed: 'Eine Legierung entsteht aus einer gemeinsamen Schmelze: ein Metall mit weiteren Elementen, wie Kupfer mit Zinn. Sie kann danach auch aus verschiedenen Kristallen bestehen. Ein Verbundwerkstoff fügt zwei fertige Werkstoffe fest zusammen, in Hartmetall etwa harte Körner und einen metallischen Binder.',
    short: 'Legierung: aus einer gemeinsamen Schmelze. Verbund: zwei Werkstoffe zusammengefügt.',
  },
  cards: ['wk-einteilungen', 'wk-bronze'],
  ref: ERGAENZUNG,
})

const DATENBLATT = single({
  id: 'wk-g-datenblatt',
  resultFigure: 'wk-dichte:7.13,kg',
  no: 311,
  level: 3,
  fact: 'grenze-kgm3-falle',
  part: 'leicht-schwer',
  title: 'Dichte vom Datenblatt',
  prompt: T`Ein Datenblatt nennt für ein Nichteisenmetall die Dichte $7130\,\mathrm{kg/m^3}$. Leicht- oder Schwermetall?`,
  correct: { id: 'r', text: T`Schwermetall, denn $7130\,\mathrm{kg/m^3} = 7{,}13\,\mathrm{g/cm^3}$ liegt über der Grenze` },
  wrong: [
    { id: 'f1', text: T`Leichtmetall, denn $7130\,\mathrm{kg/m^3} = 0{,}713\,\mathrm{g/cm^3}$ liegt unter der Grenze`, misconception: 'wk-mis-dichte-einheit' },
    { id: 'f2', text: T`Schwermetall, denn die Zahl $7130$ ist viel größer als $5$`, misconception: 'wk-mis-dichte-einheit' },
    { id: 'f3', text: 'Leichtmetall, denn seine Dichte liegt unter der von Eisen', misconception: 'wk-mis-grenze-eisen' },
    { id: 'f4', text: 'Schwermetall, denn alles, was im Wasser untergeht, ist schwer', misconception: 'wk-mis-leicht-schwimmt' },
  ],
  hint: T`Rechne erst in $\mathrm{g/cm^3}$ um. Prüfe dann auch, ob die Begründung stimmt, nicht nur das Urteil.`,
  explanation: {
    detailed: T`$1\,\mathrm{kg/m^3} = 0{,}001\,\mathrm{g/cm^3}$, also $7130\,\mathrm{kg/m^3} = 7{,}13\,\mathrm{g/cm^3}$. Das liegt über $5\,\mathrm{g/cm^3}$: ein Schwermetall (es ist Zink). Wer die Zahl $7130$ direkt mit $5$ vergleicht, kommt zufällig zum selben Urteil, aber mit falscher Begründung.`,
    short: T`$7{,}13\,\mathrm{g/cm^3} > 5\,\mathrm{g/cm^3}$: Schwermetall.`,
  },
  cards: ['wk-leicht-schwer'],
  ref: ERGAENZUNG,
})

const DICHTE_ORDNEN = order({
  id: 'wk-g-dichte-ordnen',
  resultFigure: 'wk-dichte:Mg,Al,Ti,Fe,Cu,Pb',
  no: 312,
  level: 3,
  fact: 'dichte-reihenfolge',
  part: 'leicht-schwer',
  title: 'Nach der Dichte ordnen',
  prompt: 'Ordne diese Metalle nach ihrer Dichte.',
  items: [
    { id: 'mg', text: 'Magnesium' },
    { id: 'al', text: 'Aluminium' },
    { id: 'ti', text: 'Titan' },
    { id: 'fe', text: 'Eisen' },
    { id: 'cu', text: 'Kupfer' },
    { id: 'pb', text: 'Blei' },
  ],
  first: 'kleinste Dichte',
  last: 'größte Dichte',
  traps: [{ kind: 'swap', before: 'fe', after: 'ti', misconception: 'wk-mis-titan-schwer' }],
  hint: 'Die drei Leichtmetalle kommen vor Eisen. Unter ihnen ist Titan das schwerste.',
  explanation: {
    detailed: T`Laut Tabelle: Magnesium $1{,}74$, Aluminium $2{,}70$, Titan $4{,}51$, Eisen $7{,}87$, Kupfer $8{,}96$, Blei $11{,}3$ (je in $\mathrm{g/cm^3}$). Titan ist das schwerste der Leichtmetalle, liegt aber noch deutlich unter Eisen.`,
    short: 'Mg, Al, Ti, Fe, Cu, Pb.',
  },
  cards: ['wk-leicht-schwer'],
  ref: ERGAENZUNG,
})

const EPOCHEN_FALLE = single({
  id: 'wk-g-epochen-falle',
  resultFigure: 'wk-zeit:ueberlappung',
  no: 313,
  level: 3,
  fact: 'epochen-zwei-einteilungen',
  part: 'geschichte',
  title: 'Zeitstrahl prüfen',
  prompt: 'Jemand zeichnet einen Zeitstrahl: Steinzeit, Bronzezeit, Eisenzeit, Antike, Mittelalter, jeder Abschnitt beginnt, wenn der vorige endet. Was stimmt daran nicht?',
  correct: { id: 'r', text: 'Eisenzeit und Antike überlappen: Es sind zwei verschiedene Einteilungen' },
  wrong: [
    { id: 'f1', text: 'Nichts, jeder Abschnitt der Geschichte beginnt genau, wenn der vorige endet', misconception: 'wk-mis-antike-nach', why: UEBERLAPPUNG },
    { id: 'f2', text: 'Die Bronzezeit gehört hinter die Eisenzeit', misconception: 'wk-mis-eisen-vor-bronze' },
    {
      id: 'f3',
      text: 'Antike und Mittelalter gehören als Werkstoff-Zeitalter mit in die Urgeschichte',
      misconception: 'wk-mis-epochen-werkstoff',
      why: { detailed: 'Antike und Mittelalter heißen nicht nach Werkstoffen und gehören nicht zur Urgeschichte.', short: 'Antike und Mittelalter heißen nicht nach Werkstoffen.' },
    },
    { id: 'f4', text: 'Nichts, denn die Zeitalter lagen überall auf der Welt gleich', misconception: 'wk-mis-zeitalter-ueberall' },
  ],
  hint: 'Nach welchen Merkmalen sind die Abschnitte vor und nach der Eisenzeit benannt?',
  explanation: {
    detailed: 'Stein-, Bronze- und Eisenzeit sind nach Werkstoffen benannt, Antike und Mittelalter nach Kultur und Technik. Weil es zwei verschiedene Einteilungen sind, überlappen sich Eisenzeit und Antike; ein lückenloser Strahl in einer Reihe zeigt das falsch. Besser zeichnet man zwei Reihen übereinander.',
    short: 'Zwei Einteilungen, Eisenzeit und Antike überlappen.',
  },
  cards: ['wk-zeitalter'],
  ref: ZEITALTER,
})

const EISEN_GRUENDE = single({
  id: 'wk-g-eisen-gruende',
  no: 314,
  level: 3,
  fact: 'eisen-spaeter-gruende',
  part: 'geschichte',
  title: 'Warum Eisen später kam',
  prompt: 'Eisen ist härter und widerstandsfähiger als Bronze. Welche Begründung erklärt, dass es trotzdem erst nach der Bronze verbreitet war?',
  correct: { id: 'r', text: T`Eisen schmilzt bei $1538\,^\circ\mathrm{C}$, Kupfer schon bei $1085\,^\circ\mathrm{C}$; dafür fehlten die Öfen` },
  wrong: [
    { id: 'f1', text: 'Eisenerz lag zu tief im Boden und war deshalb kaum zu bekommen', misconception: 'wk-mis-erz-selten' },
    { id: 'f2', text: 'Man musste erst auf Koks warten, denn mit Holzkohle wird Eisen nie heiß genug', misconception: 'wk-mis-hochofen-koks' },
    {
      id: 'f3',
      text: 'Die Frage stimmt so nicht: Bronze kam erst nach dem Eisen',
      misconception: 'wk-mis-eisen-vor-bronze',
      why: { detailed: 'Die Frage stimmt: Die Bronzezeit lag vor der Eisenzeit.', short: 'Die Bronzezeit lag vor der Eisenzeit.' },
    },
    { id: 'f4', text: 'Eisenerz kam nur in wenigen Regionen vor und musste weit gehandelt werden', misconception: 'wk-mis-erz-selten' },
  ],
  hint: 'Vergleiche die Schmelztemperaturen von Kupfer und Eisen in der Tabelle.',
  explanation: {
    detailed: T`Eisenerz gab es reichlich, oft als Raseneisenerz dicht unter der Oberfläche. Das Hindernis war die Temperatur: Eisen schmilzt bei $1538\,^\circ\mathrm{C}$, Kupfer bei $1085\,^\circ\mathrm{C}$ (Tabellenwerte). Schon der Rennofen mit Holzkohle lieferte Eisen, aber nur als feste Luppe.`,
    short: T`Eisen braucht über $400\,^\circ\mathrm{C}$ mehr als Kupfer.`,
  },
  cards: ['wk-zeitalter'],
  ref: EISEN,
})

const WAHL_GRIFF = single({
  id: 'wk-g-wahl-griff',
  no: 315,
  level: 3,
  fact: 'wahl-topfgriff',
  part: 'einsatz',
  title: 'Ungeeignet für den Griff',
  prompt: 'Der Griff eines Kochtopfs soll sich auch auf dem Herd nicht heiß anfühlen. Zur Wahl stehen Holz, Keramik, Aluminium und ein hitzebeständiger Kunststoff. Welcher Werkstoff ist ungeeignet, und warum?',
  correct: { id: 'r', text: 'Aluminium, weil es als Metall die Wärme gut leitet' },
  wrong: [
    {
      id: 'f1',
      text: 'Keramik, weil sie die Wärme gut leitet',
      misconception: 'wk-mis-keramik-leiter',
      why: { detailed: 'Keramik leitet die Wärme schlecht; dieser Grund trifft nicht zu.', short: 'Keramik leitet die Wärme schlecht.' },
    },
    { id: 'f2', text: 'Holz, weil es als künstlicher Werkstoff auf dem Herd schmilzt', misconception: 'wk-mis-natur-kuenstlich' },
    { id: 'f3', text: 'Keramik, weil sie Strom leitet und man am Herd einen Schlag bekommt', misconception: 'wk-mis-keramik-leiter', why: KERAMIK_GRUND },
    {
      id: 'f4',
      text: 'Aluminium, weil es als Metall die Wärme im Griff staut, statt sie weiterzuleiten',
      misconception: 'wk-mis-metall-isoliert',
      why: { detailed: 'Aluminium staut die Wärme nicht; dieser Grund trifft nicht zu. Prüfe bei jeder Antwort Urteil und Grund.', short: 'Aluminium staut die Wärme nicht.' },
    },
  ],
  hint: 'Welche Werkstoffe leiten Wärme gut, welche schlecht? Prüfe auch den Grund.',
  explanation: {
    detailed: 'Ein Griff soll die Wärme vom Topf nicht zur Hand leiten. Holz, Keramik und der Kunststoff leiten Wärme schlecht und sind geeignet. Aluminium leitet als Metall die Wärme gut: Der Griff würde schnell heiß.',
    short: 'Aluminium leitet als Metall die Wärme gut.',
  },
  cards: ['wk-werkstoffwahl'],
  ref: BLATT,
})

const ANFORDERUNG_HELM = single({
  id: 'wk-g-anf-helm',
  no: 316,
  level: 3,
  fact: 'anforderung-stoss',
  part: 'einsatz',
  title: 'Wichtigste Anforderung',
  prompt: 'Welche Anforderung ist an die Schale eines Fahrradhelms am wichtigsten?',
  correct: { id: 'r', text: 'Sie muss einen Aufprall abfangen, ohne zu splittern' },
  wrong: [
    { id: 'f1', text: 'Sie muss möglichst billig sein' },
    { id: 'f2', text: 'Sie muss unbedenklich für Lebensmittel sein' },
    { id: 'f3', text: 'Sie muss bei der Hitze einer Flamme fest bleiben wie ein Topf' },
    { id: 'f4', text: 'Sie muss den Strom gut leiten, damit Licht und Blinker funktionieren' },
  ].map((w) => ({ ...w, misconception: 'wk-mis-nebensache' })),
  hint: 'Wofür trägt man einen Helm überhaupt?',
  explanation: {
    detailed: 'Ein Helm soll den Kopf bei einem Sturz schützen. Seine Schale muss den Aufprall verteilen und abfangen, ohne zu brechen oder zu splittern. Preis, Aussehen und alles andere kommen erst danach.',
    short: 'Aufprall abfangen, ohne zu splittern.',
  },
  cards: ['wk-werkstoffwahl'],
  ref: BLATT,
})

export const GRUPPEN_BANK: QuestionBank = {
  course: 'wk-gruppen',
  questions: [
    GUSSEISEN,
    HARTMETALL,
    BAUM_ZUORDNEN,
    NICHTMETALLE,
    GRENZE,
    TITAN,
    LEICHT_SCHWER,
    KRITERIUM,
    ISOLATOR,
    EINSATZ_ZUORDNEN,
    KABEL,
    BRONZE,
    LEGIERUNG,
    ZEITALTER_ORDNEN,
    EISEN_SPAETER,
    EPOCHEN,
    EINTEILUNGEN,
    FUNKTION,
    VERWENDUNG,
    BAUM_OBEN,
    BAUM_WEG,
    GRENZE_KGM3,
    LEICHT_SCHWER_AUSSAGEN,
    TECHNIK_AUSSAGEN,
    KERAMIK,
    RENNOFEN,
    HOCHOFEN,
    RENNOFEN_ROHSTOFFE,
    ANTIKE,
    REGIONEN,
    BRONZE_AUSSAGEN,
    WERKZEUG,
    WAHL_ISOLATOR,
    WAHL_KABEL,
    ANFORDERUNG_IMPLANTAT,
    ANFORDERUNG_BRETT,
    ANFORDERUNG_SKI,
    ANFORDERUNG_GELAENDER,
    FALLEN_ZUORDNEN,
    FALLEN_AUSSAGEN,
    EINTEILUNG_FALLE,
    LEGIERUNG_VERBUND,
    DATENBLATT,
    DICHTE_ORDNEN,
    EPOCHEN_FALLE,
    EISEN_GRUENDE,
    WAHL_GRIFF,
    ANFORDERUNG_HELM,
  ],
  retired: [],
}
