import type { MatchQuestion, MultiChoice, OrderQuestion, QuestionBank, QuestionLevel, SingleChoice } from '../../quiz/types.ts'
import { rat, ratToNumber } from '../../rational.ts'
import { convert } from '../generators/prozent.ts'
import { diagramOf, eutecticStructure, phaseSystemById } from '../phaseDiagram.ts'

// Wissensfragen im Thema „Hebelgesetz und Gefüge“ (M5 Schritt 3a-1: sechs je Stufe, seit 3a-2 fünfzehn). In eigenen Worten
// nach docs/WERKSTOFFKUNDE.md, Kapitel 5 (Schemata 4 bis 6); Regeln in docs/REGELN-WERKSTOFFKUNDE.md. Nummern: Stufe · 100 +
// laufende Nummer, nie neu vergeben, gelöschte kommen in retired. Unterthemen: hebel, phasen, gefuege, massen, weg, prozent. Die
// Rechnungen erzeugt generators/hebel.ts. Zahlen in Fragen kommen aus den Eckwerten der Zweistoffsysteme, nie von Hand.

const T = String.raw
const KAPITEL = 'Skript Kapitel 5'
const HEBEL = 'Skript Kapitel 5, Folien 13 und 14'
const GEFUEGE = 'Skript Kapitel 5, Folie 19'
const EUTEKTIKUM = 'Skript Kapitel 5, Folie 23'
const GESETZ_KARTE = ['wk-hebel-gesetz']
const PHASEN_KARTE = ['wk-hebel-phasen']
const GEFUEGE_KARTE = ['wk-hebel-gefuege']

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })

const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })
const match = (q: Omit<MatchQuestion, 'kind'>): MatchQuestion => ({ ...q, kind: 'match' })
const order = (q: Omit<OrderQuestion, 'kind'>): OrderQuestion => ({ ...q, kind: 'order' })

const WEG_KARTE = ['wk-hebel-weg']
const PROZENT_KARTE = ['wk-hebel-prozent']
const PROZENT_REF = 'Skript Kapitel 5 (Gewichts- und Atomprozent)'
// Zahl mit Dezimalkomma für Texte in KaTeX, auf eine Nachkommastelle
const dec = (x: number) => (Math.round(x * 10) / 10).toString().replace('.', '{,}')

// Grenze von β in einem erfundenen System mit Randlöslichkeit (Eckwert der Engine)
const RAND = phaseSystemById('ab-rand-2')
if (RAND?.type !== 'eutecticSolubility') throw new Error('ab-rand-2 fehlt')
const BETA_A = 100 - RAND.betaMax

// ================================================================ Grundlagen

const WOZU = single({
  id: 'wk-hb-wozu',
  no: 101,
  level: 1,
  fact: 'hb-wozu',
  part: 'hebel',
  title: 'Wozu der Hebel?',
  prompt: 'Welche Frage beantwortet das Hebelgesetz in einem Feld mit zwei Phasen?',
  correct: { id: 'r', text: 'Wie viel von jeder der beiden Phasen vorhanden ist' },
  wrong: [
    { id: 'f1', text: 'Wie viel Prozent B in jeder der beiden Phasen steckt', misconception: 'wk-mis-hb-zusammensetzung' },
    { id: 'f2', text: 'Bei welcher Temperatur die Legierung zu erstarren beginnt', misconception: 'wk-mis-hb-temperatur', why: { detailed: 'Wo die Erstarrung beginnt, liest man an der Liquidus über der Legierung ab. Der Hebel liegt dagegen waagrecht bei einer festen Temperatur.', short: 'Der Beginn der Erstarrung steht an der Liquidus.' } },
    { id: 'f3', text: 'Welche Phasen in einem Feld mit nur einer Phase vorliegen', misconception: 'wk-mis-hb-einphasig' },
    { id: 'f4', text: 'Wie viel B die ganze Legierung insgesamt enthält', misconception: 'wk-mis-hb-zusammensetzung', why: { detailed: 'Wie viel B die Legierung enthält, ist ihre Zusammensetzung $c_0$; sie steht auf der Achse und muss nicht berechnet werden.', short: 'Der Gehalt der Legierung ist $c_0$ auf der Achse.' } },
  ],
  hint: 'Die Enden der Konode sagen schon, wie die Phasen zusammengesetzt sind. Was bleibt dann noch offen?',
  explanation: {
    detailed: 'Die Konode liefert an ihren Enden die Zusammensetzungen der beiden Phasen. Das Hebelgesetz rechnet daraus, wie viel von jeder Phase vorliegt: ihren Anteil an der Masse der Legierung.',
    short: 'Es liefert die Mengen (Anteile) der beiden Phasen.',
  },
  cards: GESETZ_KARTE,
  ref: HEBEL,
})

const ARME = single({
  id: 'wk-hb-arme',
  no: 102,
  level: 1,
  fact: 'hb-arme',
  part: 'hebel',
  title: 'Hebelarme',
  prompt: T`Wie misst man die Hebelarme $a$ und $b$?`,
  correct: { id: 'r', text: T`Auf der Konode, von der Legierung $c_0$ bis zu ihren Enden` },
  wrong: [
    { id: 'f1', text: T`Waagrecht von der Legierung $c_0$ bis zu den beiden Achsen der reinen Stoffe`, misconception: 'wk-mis-hb-achse' },
    { id: 'f2', text: 'Senkrecht von der Konode bis zur Liquidus und bis zur Solidus', misconception: 'wk-mis-hb-temperatur' },
    { id: 'f3', text: 'Als Temperaturabstände bis zur Liquidus und zur Solidus', misconception: 'wk-mis-hb-temperatur' },
    { id: 'f4', text: T`Waagrecht von Ende zu Ende, sodass beide Arme gleich lang sind`, misconception: 'wk-mis-hb-gleich' },
  ],
  hint: 'Der Drehpunkt des Hebels ist die Legierung. Wo hört der Hebel auf?',
  explanation: {
    detailed: T`Die Konode ist der Hebel, die Legierung $c_0$ sein Drehpunkt. Arm $a$ reicht vom linken Ende bis $c_0$, Arm $b$ von $c_0$ bis zum rechten Ende. Gemessen wird in Prozent B, waagrecht bei einer Temperatur.`,
    short: T`Auf der Konode von $c_0$ bis zu den Enden.`,
  },
  cards: GESETZ_KARTE,
  ref: HEBEL,
})

const KREUZ = single({
  id: 'wk-hb-kreuz',
  no: 103,
  level: 1,
  fact: 'hb-kreuz',
  part: 'hebel',
  title: 'Über Kreuz',
  prompt: T`Im Feld $S + \alpha$ liegt die Schmelze am einen Ende der Konode, α am anderen. Welcher Arm gehört zum Anteil der Schmelze?`,
  correct: { id: 'r', text: 'Der Arm zwischen der Legierung und dem Ende von α' },
  wrong: [
    {
      id: 'f1',
      text: 'Der Arm zwischen der Legierung und dem Ende der Schmelze',
      misconception: 'wk-mis-hb-eigener-arm',
      why: { detailed: 'Prüfe am Grenzfall: Liegt die Legierung genau am Ende der Schmelze, verschwindet dieser Arm; trotzdem ist dann alles Schmelze. Er kann also nicht für ihren Anteil stehen.', short: 'Grenzfall: Legierung am Ende der Schmelze, dieser Arm verschwindet, alles ist Schmelze.' },
    },
    { id: 'f2', text: 'Immer der linke Arm a, weil die Schmelze links steht', misconception: 'wk-mis-hb-eigener-arm' },
    { id: 'f3', text: 'Die ganze Konode, weil die Schmelze überall dabei ist', misconception: 'wk-mis-hb-achse', why: { detailed: 'Die ganze Konode $a + b$ steht im Nenner jedes Anteils. Für den Anteil einer Phase braucht man oben einen der beiden Arme.', short: 'Die ganze Konode steht im Nenner, oben steht ein Arm.' } },
    { id: 'f4', text: 'Beide Arme gleich, denn beide Phasen sind halb da', misconception: 'wk-mis-hb-gleich' },
  ],
  hint: 'Denk an den Grenzfall: Die Legierung liegt genau am Ende der Schmelze. Wie viel Schmelze ist da, und welcher Arm verschwindet?',
  explanation: {
    detailed: 'Über Kreuz: Zum Anteil einer Phase gehört der Arm, der von ihr weg zeigt. Liegt die Legierung nahe an der Schmelze, ist der Arm zu ihr kurz, der andere lang, und es ist viel Schmelze da.',
    short: 'Über Kreuz: der Arm, der von der Schmelze weg zeigt.',
  },
  cards: GESETZ_KARTE,
  ref: HEBEL,
})

const NAHE = single({
  id: 'wk-hb-nahe',
  no: 104,
  level: 1,
  fact: 'hb-nahe',
  part: 'hebel',
  title: 'Nahe an der Liquidus',
  prompt: T`Eine Legierung liegt im Feld $S + \alpha$ dicht unter der Liquidus. Was folgt aus dem Hebelgesetz?`,
  correct: { id: 'r', text: 'Sie ist fast ganz flüssig, es gibt erst wenige Kristalle' },
  wrong: [
    {
      id: 'f1',
      text: 'Sie ist fast ganz fest, es gibt nur noch wenig Schmelze',
      misconception: 'wk-mis-hb-eigener-arm',
      why: { detailed: 'An der Liquidus beginnt die Erstarrung erst. Prüfe am Hebel: Dicht unter der Liquidus liegt die Legierung nahe an dem Ende der Konode, an dem die Schmelze liegt.', short: 'An der Liquidus beginnt die Erstarrung erst.' },
    },
    { id: 'f2', text: 'Schmelze und Kristalle liegen je zur Hälfte vor', misconception: 'wk-mis-hb-gleich' },
    { id: 'f3', text: 'Über die Anteile lässt sich dicht an einer Linie nichts sagen', misconception: 'wk-mis-hb-linie-ungueltig' },
    { id: 'f4', text: 'Die Kristalle haben die Zusammensetzung der Legierung', misconception: 'wk-mis-hb-zusammensetzung', why: { detailed: 'Die Kristalle liegen am anderen Ende der Konode, auf der Solidus. Dicht unter der Liquidus ist das weit weg von der Legierung.', short: 'Die Kristalle liegen am Ende auf der Solidus.' } },
  ],
  hint: 'Welches Ende der Konode liegt dicht neben der Legierung, und welcher Arm ist kurz?',
  explanation: {
    detailed: 'Dicht unter der Liquidus liegt die Legierung nahe am Ende der Schmelze: Der Arm zur Schmelze ist kurz, der zu den Kristallen lang. Über Kreuz heißt das: fast alles ist noch Schmelze, die Erstarrung hat gerade erst begonnen.',
    short: 'Fast alles ist noch Schmelze.',
  },
  cards: GESETZ_KARTE,
  ref: HEBEL,
})

const EINPHASIG = single({
  id: 'wk-hb-einphasig',
  no: 105,
  level: 1,
  fact: 'hb-einphasig',
  part: 'hebel',
  title: 'Nur eine Phase',
  prompt: 'Eine Legierung liegt im Feld der α-Mischkristalle. Wie viel α enthält sie?',
  correct: { id: 'r', text: 'Sie besteht ganz aus α, ein Hebel ist nicht nötig' },
  wrong: [
    { id: 'f1', text: 'So viel, wie der Hebel bis zu den Grenzen des Felds ergibt', misconception: 'wk-mis-hb-einphasig' },
    { id: 'f2', text: 'Genau die Hälfte, der Rest ist eine zweite Phase', misconception: 'wk-mis-hb-gleich' },
    { id: 'f3', text: 'So viel, wie der Hebel bis zu den beiden Achsen ergibt', misconception: 'wk-mis-hb-achse' },
    { id: 'f4', text: 'So viel Prozent, wie die Legierung B enthält', misconception: 'wk-mis-hb-zusammensetzung', why: { detailed: 'Der Gehalt an B sagt, wie die Phase zusammengesetzt ist, nicht wie viel von ihr da ist. In einem Feld mit einer Phase gibt es nur diese eine.', short: 'Gehalt an B ist Zusammensetzung, nicht Menge.' } },
  ],
  hint: 'Wie viele Phasen gibt es in diesem Feld?',
  explanation: {
    detailed: 'Im Feld der α-Mischkristalle gibt es nur eine Phase. Sie hat die Zusammensetzung der Legierung und macht die ganze Legierung aus: 100 % α. Hebel und Konode braucht man nur in Feldern mit zwei Phasen.',
    short: '100 % α, ohne Hebel.',
  },
  cards: GESETZ_KARTE,
  ref: KAPITEL,
})

const EUTEKTIKUM_WAS = single({
  id: 'wk-hb-eutektikum',
  no: 106,
  level: 1,
  fact: 'hb-eutektikum',
  part: 'gefuege',
  title: 'Das Eutektikum im Gefüge',
  prompt: 'Was ist das Eutektikum im Gefüge einer Legierung?',
  correct: { id: 'r', text: 'Ein feines Gemenge aus zwei gleichzeitig erstarrten Phasen' },
  wrong: [
    {
      id: 'f1',
      text: 'Eine eigene, dritte Phase neben den beiden Mischkristallen',
      misconception: 'wk-mis-hb-eutektikum-phase',
    },
    { id: 'f2', text: 'Die Schmelze, die unter der eutektischen Waagrechten übrig bleibt', misconception: 'wk-mis-hb-rest-schmelze' },
    { id: 'f3', text: 'Die Kristalle, die als Erste aus der Schmelze wachsen', misconception: 'wk-mis-hb-unter-ueber', why: { detailed: 'Die ersten Kristalle wachsen an der Liquidus, das sind die Primärkristalle. Das Eutektikum entsteht erst zuletzt auf der Waagrechten.', short: 'Die ersten Kristalle sind die Primärkristalle.' } },
    { id: 'f4', text: 'Ein einzelner großer Kristall mit der Zusammensetzung $c_E$', misconception: 'wk-mis-hb-eutektikum-phase' },
  ],
  hint: 'Woraus erstarrt die Restschmelze auf der eutektischen Waagrechten?',
  explanation: {
    detailed: 'Auf der eutektischen Waagrechten erstarrt die Restschmelze zu zwei festen Phasen gleichzeitig, fein ineinander gewachsen. Dieses Gemenge ist ein Gefügebestandteil, aber keine Phase: Es besteht aus zweien.',
    short: 'Ein Gefüge aus zwei Phasen, keine Phase.',
  },
  cards: GEFUEGE_KARTE,
  ref: GEFUEGE,
})

// ================================================================ Vertiefung

const PROBE = single({
  id: 'wk-hb-probe',
  no: 201,
  level: 2,
  fact: 'hb-probe',
  part: 'hebel',
  title: 'Probe',
  prompt: T`Du hast $w_S$ und $w_\alpha$ ausgerechnet. Mit welcher Probe prüfst du sie an der Legierung?`,
  correct: { id: 'r', text: T`$w_S \cdot c_S + w_\alpha \cdot c_\alpha$ muss $c_0$ ergeben` },
  wrong: [
    { id: 'f1', text: T`$w_S + w_\alpha$ muss $c_0$ ergeben`, misconception: 'wk-mis-hb-probe' },
    { id: 'f2', text: T`$w_S \cdot c_\alpha + w_\alpha \cdot c_S$ muss $c_0$ ergeben`, misconception: 'wk-mis-hb-eigener-arm', why: { detailed: 'Hier ist jeder Anteil mit der Zusammensetzung der anderen Phase malgenommen. Das B jeder Phase ist aber ihr eigener Anteil mal ihr eigener Gehalt an B.', short: 'Jeder Anteil gehört zu seiner eigenen Zusammensetzung.' } },
    { id: 'f3', text: T`$\frac{w_S}{w_\alpha}$ muss $\frac{c_S}{c_\alpha}$ ergeben`, misconception: 'wk-mis-hb-zusammensetzung' },
    { id: 'f4', text: T`$w_S \cdot c_S + w_\alpha \cdot c_\alpha$ muss $100\,\%$ ergeben`, misconception: 'wk-mis-hb-probe', why: { detailed: T`Die Summe gewichtet die Gehalte der Phasen an B und ist deshalb selbst ein Gehalt an B. $100\,\%$ B hätte nur reines B.`, short: T`$100\,\%$ B hätte nur reines B.` } },
  ],
  hint: 'Das B der Legierung verteilt sich auf die beiden Phasen. Wie viel B steckt in jeder?',
  explanation: {
    detailed: T`Das B der Legierung steckt in den beiden Phasen: Die Schmelze trägt $w_S \cdot c_S$ bei, die Kristalle $w_\alpha \cdot c_\alpha$. Zusammen muss das wieder $c_0$ ergeben. Das ist die Massenbilanz, aus der das Hebelgesetz folgt.`,
    short: T`Massenbilanz: $w_S c_S + w_\alpha c_\alpha = c_0$.`,
  },
  cards: GESETZ_KARTE,
  ref: HEBEL,
})

const AUF_LINIE = single({
  id: 'wk-hb-auf-linie',
  no: 202,
  level: 2,
  fact: 'hb-grenzfall',
  part: 'hebel',
  title: 'Genau auf der Solidus',
  prompt: T`Zwei Stoffe sind flüssig und fest vollständig mischbar (Linse). Eine Legierung kühlt im Feld $S + \alpha$ ab und erreicht genau die Solidus. Was sagt das Hebelgesetz dort?`,
  correct: { id: 'r', text: 'Der Arm zu α verschwindet: Die Legierung ist ganz erstarrt' },
  wrong: [
    { id: 'f1', text: 'Der Arm zur Schmelze verschwindet: Alles ist wieder flüssig', misconception: 'wk-mis-hb-eigener-arm' },
    { id: 'f2', text: 'Auf einer Linie lässt sich über die Anteile nichts sagen', misconception: 'wk-mis-hb-linie-ungueltig' },
    { id: 'f3', text: 'Schmelze und Kristalle liegen dort je zur Hälfte vor', misconception: 'wk-mis-hb-gleich' },
    { id: 'f4', text: 'Die Anteile sind dieselben wie direkt unter der Liquidus', misconception: 'wk-mis-hb-anteile-fest' },
  ],
  hint: 'Wo liegt das Ende der Konode, an dem α liegt, wenn die Legierung genau auf der Solidus ist?',
  explanation: {
    detailed: T`Auf der Solidus fällt das Ende der Konode, an dem α liegt, mit der Legierung zusammen: Der Arm zwischen $c_0$ und $c_\alpha$ hat die Länge 0. Über Kreuz bekommt die Schmelze diesen Arm, also $w_S = 0$: Die letzte Schmelze ist gerade erstarrt, alles ist α.`,
    short: T`$c_\alpha = c_0$, also $w_S = 0$ und $w_\alpha = 100\,\%$.`,
  },
  cards: GESETZ_KARTE,
  ref: KAPITEL,
})

const VERHAELTNIS = single({
  id: 'wk-hb-verhaeltnis',
  no: 203,
  level: 2,
  fact: 'hb-verhaeltnis',
  part: 'hebel',
  title: 'Verhältnis oder Anteil',
  prompt: T`Was unterscheidet das Verhältnis $\frac{m_S}{m_\alpha}$ vom Anteil $w_S$?`,
  correct: { id: 'r', text: 'Verhältnis: Masse durch Masse; Anteil: Masse durch die ganze Legierung' },
  wrong: [
    {
      id: 'f1',
      text: 'Nichts, beides ist dieselbe Zahl, nur anders geschrieben',
      misconception: 'wk-mis-hb-verhaeltnis-anteil',
      why: { detailed: 'Prüfe an einem Grenzfall: Sind beide Phasen gleich viel, ergeben die beiden Rechnungen nicht dieselbe Zahl.', short: 'Bei gleich viel von beiden Phasen kommen verschiedene Zahlen heraus.' },
    },
    { id: 'f2', text: T`Das Verhältnis vergleicht die Zusammensetzungen $c_S$ und $c_\alpha$`, misconception: 'wk-mis-hb-zusammensetzung' },
    {
      id: 'f3',
      text: T`Der Anteil ist ein Arm durch den anderen, das Verhältnis ein Arm durch $a + b$`,
      misconception: 'wk-mis-hb-verhaeltnis-anteil',
      why: { detailed: T`Prüfe mit der Summe: Zwei Anteile ergeben zusammen immer $100\,\%$. Mit welcher der beiden Rechnungen klappt das?`, short: T`Zwei Anteile ergeben zusammen $100\,\%$: Welche Rechnung schafft das?` },
    },
    { id: 'f4', text: 'Im Verhältnis zählt der Arm der eigenen Seite, im Anteil der über Kreuz', misconception: 'wk-mis-hb-eigener-arm' },
  ],
  hint: 'Ein Teil verglichen mit einem anderen Teil oder mit dem Ganzen?',
  explanation: {
    detailed: T`Beides kommt über Kreuz aus den Armen: $\frac{m_S}{m_\alpha} = \frac{b}{a}$ vergleicht die beiden Phasen miteinander, $w_S = \frac{b}{a + b}$ vergleicht die Schmelze mit der ganzen Legierung. Zwei Anteile ergeben zusammen $100\,\%$, ein Verhältnis kann auch größer als 1 sein.`,
    short: T`Verhältnis $\frac{b}{a}$, Anteil $\frac{b}{a + b}$.`,
  },
  cards: GESETZ_KARTE,
  ref: HEBEL,
})

const WAAGRECHTE = single({
  id: 'wk-hb-waagrechte',
  no: 204,
  level: 2,
  fact: 'hb-waagrechte',
  part: 'phasen',
  title: 'Auf der Waagrechten',
  prompt: 'Eine Legierung liegt genau auf der eutektischen Waagrechten. Wie geht man mit dem Hebelgesetz um?',
  correct: { id: 'r', text: 'Man rechnet knapp darüber oder knapp darunter, mit zwei Phasen' },
  wrong: [
    { id: 'f1', text: 'Der Hebel liefert genau dort die Anteile aller drei Phasen', misconception: 'wk-mis-hb-waagrechte' },
    { id: 'f2', text: 'Alle drei Phasen liegen dort zu genau je einem Drittel vor', misconception: 'wk-mis-hb-gleich', why: { detailed: 'Auch auf der Waagrechten bestimmt nichts, dass die Phasen gleich viel sind. Wie viel Schmelze dort noch da ist, hängt davon ab, wie weit die Erstarrung fortgeschritten ist.', short: 'Gleiche Teile folgen aus nichts.' } },
    { id: 'f3', text: 'Man rechnet mit dem Hebel bis zu den Achsen der reinen Stoffe', misconception: 'wk-mis-hb-achse' },
    { id: 'f4', text: 'Man misst die Arme senkrecht bis zur Liquidus darüber', misconception: 'wk-mis-hb-temperatur' },
  ],
  hint: 'Wie viele Phasen liegen auf der Waagrechten im Gleichgewicht, und wie viele Enden hat ein Hebel?',
  explanation: {
    detailed: 'Auf der eutektischen Waagrechten stehen Schmelze, α und β im Gleichgewicht. Mit zwei Enden lassen sich drei Anteile nicht festlegen; sie hängen davon ab, wie weit die Erstarrung schon ist. Deshalb fragt man nach „knapp darüber“ (Schmelze und Primärkristalle) oder „knapp darunter“ (α und β).',
    short: 'Knapp darüber oder knapp darunter rechnen.',
  },
  cards: PHASEN_KARTE,
  ref: EUTEKTIKUM,
})

const PROZENT_A = single({
  id: 'wk-hb-prozent-a',
  no: 205,
  level: 2,
  fact: 'hb-prozent-a',
  part: 'phasen',
  title: 'Grenze in % A',
  prompt: T`Knapp unter der eutektischen Temperatur löst β höchstens $${BETA_A}\,\%$ A. Wo liegt das rechte Ende der Konode im Feld $\alpha + \beta$?`,
  correct: { id: 'r', text: T`Bei $${100 - BETA_A}\,\%$ B` },
  wrong: [
    { id: 'f1', text: T`Bei $${BETA_A}\,\%$ B`, misconception: 'wk-mis-hb-prozent-a' },
    { id: 'f2', text: T`Bei $100\,\%$ B`, misconception: 'wk-mis-hb-achse' },
    { id: 'f3', text: T`Bei $${50 + BETA_A}\,\%$ B`, misconception: 'wk-mis-hb-prozent-a', why: { detailed: 'Hier ist die Grenze zur Mitte der Achse dazugezählt. Die Achse zählt aber den Anteil von B, von 0 bis 100 %; was nicht A ist, ist B.', short: 'Die Achse zählt B von 0 bis 100 %.' } },
    { id: 'f4', text: T`Bei $${100 - 2 * BETA_A}\,\%$ B`, misconception: 'wk-mis-hb-prozent-a', why: { detailed: 'Hier ist die gelöste Menge A doppelt abgezogen. Was nicht A ist, ist B: Es bleibt einmal der Rest bis 100 %.', short: 'Den Anteil von A nur einmal abziehen.' } },
  ],
  hint: 'Die Achse zählt den Anteil von B. Was bleibt neben dem gelösten A?',
  explanation: {
    detailed: T`Die Achse zählt B. Ein β-Mischkristall mit $${BETA_A}\,\%$ A besteht zum Rest aus B: $c_\beta = 100\,\% - ${BETA_A}\,\% = ${100 - BETA_A}\,\%$ B. Bis dorthin reicht die Konode rechts, nicht bis zur Achse.`,
    short: T`$c_\beta = 100\,\% - ${BETA_A}\,\% = ${100 - BETA_A}\,\%$ B.`,
  },
  cards: PHASEN_KARTE,
  ref: EUTEKTIKUM,
})

const UNTER_GEFUEGE = single({
  id: 'wk-hb-unter-gefuege',
  no: 206,
  level: 2,
  fact: 'hb-gefuege-unter',
  part: 'gefuege',
  title: 'Gefüge untereutektisch',
  prompt: 'Eine untereutektische Legierung mit Randlöslichkeit, deren Senkrechte die eutektische Waagrechte trifft, ist gerade unter die eutektische Temperatur abgekühlt. Woraus besteht ihr Gefüge?',
  correct: { id: 'r', text: 'Aus primären α-Mischkristallen und dem Eutektikum' },
  wrong: [
    { id: 'f1', text: 'Aus primären β-Mischkristallen und Eutektikum aus α und β', misconception: 'wk-mis-hb-unter-ueber' },
    { id: 'f2', text: 'Aus α, β und dem Eutektikum als dritter Phase', misconception: 'wk-mis-hb-eutektikum-phase' },
    { id: 'f3', text: 'Aus primären α-Mischkristallen und etwas Restschmelze', misconception: 'wk-mis-hb-rest-schmelze' },
    { id: 'f4', text: 'Nur aus Eutektikum, weil sie die Waagrechte getroffen hat', misconception: 'wk-mis-hb-ce-ende', why: { detailed: 'Ganz aus Eutektikum besteht nur eine Legierung mit genau der eutektischen Zusammensetzung. Eine andere hat vorher schon Primärkristalle gebildet.', short: 'Nur die eutektische Legierung wird ganz zu Eutektikum.' } },
  ],
  hint: 'Was wächst an der Liquidus links vom eutektischen Punkt, und was entsteht auf der Waagrechten?',
  explanation: {
    detailed: 'Untereutektisch heißt weniger B als die eutektische Legierung. An der Liquidus wachsen zuerst α-Mischkristalle (primär), die Restschmelze wandert dabei nach $c_E$. Auf der Waagrechten erstarrt sie als Eutektikum aus α und β. Darunter gibt es keine Schmelze mehr.',
    short: 'Primäre α-Mischkristalle und Eutektikum.',
  },
  cards: GEFUEGE_KARTE,
  ref: GEFUEGE,
})

// ================================================================ Klausurniveau

const PHASE_ODER_GEFUEGE = multiAt(3)({
  id: 'wk-hb-phase-oder-gefuege',
  no: 301,
  fact: 'hb-phase-gefuege',
  part: 'gefuege',
  title: 'Phase oder Gefüge',
  prompt: 'Eine untereutektische Legierung mit Randlöslichkeit, deren Senkrechte die eutektische Waagrechte trifft, liegt direkt unter der eutektischen Temperatur. Welche Aussagen stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Der Anteil der Phase α ist größer als der Anteil der primären α-Mischkristalle.',
    'Das Eutektikum enthält selbst α und β.',
    'Primärkristalle und Eutektikum ergeben zusammen 100 % des Gefüges.',
  ],
  wrong: [
    { id: 'f1', text: 'Der Anteil der Phase α ist gleich dem Anteil der primären α-Mischkristalle.', misconception: 'wk-mis-hb-phase-gefuege' },
    { id: 'f2', text: 'Das Eutektikum ist eine dritte Phase neben α und β.', misconception: 'wk-mis-hb-eutektikum-phase' },
    { id: 'f3', text: 'Für die Gefügeanteile reicht der Hebel bis zur Grenze von β.', misconception: 'wk-mis-hb-ce-ende' },
    { id: 'f4', text: 'Neben Primärkristallen und Eutektikum ist noch Schmelze übrig.', misconception: 'wk-mis-hb-rest-schmelze' },
  ],
  hint: 'Wo im Gefüge steckt die Phase α überall? Und wo endet der Hebel für Primärkristalle und Eutektikum?',
  explanation: {
    detailed: T`Die Phase α steckt in den Primärkristallen und im Eutektikum, ihr Anteil ist deshalb größer als der der Primärkristalle allein. Für die Gefügeanteile endet der Hebel bei $c_E$: Primärkristalle und Eutektikum teilen sich das ganze Gefüge. Schmelze gibt es unter der Waagrechten nicht mehr.`,
    short: T`α steckt auch im Eutektikum; der Gefügehebel endet bei $c_E$.`,
  },
  cards: GEFUEGE_KARTE,
  ref: GEFUEGE,
})

const GENAU_EUTEKTISCH = single({
  id: 'wk-hb-genau-eutektisch',
  no: 302,
  level: 3,
  fact: 'hb-genau-eutektisch',
  part: 'gefuege',
  title: 'Genau eutektisch',
  prompt: T`Eine Legierung hat genau die eutektische Zusammensetzung $c_E$ und liegt im System mit Randlöslichkeit. Was gilt direkt unter $T_E$?`,
  correct: { id: 'r', text: 'Es besteht ganz aus Eutektikum, ohne Primärkristalle' },
  wrong: [
    { id: 'f1', text: 'Je zur Hälfte primäre Mischkristalle und Eutektikum', misconception: 'wk-mis-hb-gleich' },
    { id: 'f2', text: 'Ganz aus einer einzigen Phase, dem Eutektikum, ohne α und β', misconception: 'wk-mis-hb-eutektikum-phase' },
    { id: 'f3', text: 'Aus primären α-Mischkristallen und etwas Restschmelze', misconception: 'wk-mis-hb-rest-schmelze' },
    { id: 'f4', text: 'Aus primären β-Mischkristallen und Eutektikum', misconception: 'wk-mis-hb-unter-ueber', why: { detailed: 'Welche Primärkristalle wachsen, hängt davon ab, welchen Ast der Liquidus die Senkrechte trifft. Prüfe, wo die Senkrechte bei genau $c_E$ auf die Liquidus trifft.', short: 'Prüfe, wo die Senkrechte bei genau $c_E$ auf die Liquidus trifft.' } },
  ],
  hint: 'Trifft die Senkrechte bei genau $c_E$ einen Ast der Liquidus?',
  explanation: {
    detailed: T`Bei genau $c_E$ bleibt die Schmelze bis zur Waagrechten ganz flüssig und erstarrt dann auf einmal: Das Gefüge ist zu $100\,\%$ Eutektikum, es gibt keine Primärkristalle. Die Phasen α und β darin rechnet man mit dem Hebel zwischen den Grenzen des Felds $\alpha + \beta$.`,
    short: T`$100\,\%$ Eutektikum; α und β über den Hebel im Feld $\alpha + \beta$.`,
  },
  cards: GEFUEGE_KARTE,
  ref: EUTEKTIKUM,
})

const CE_ENDE = single({
  id: 'wk-hb-ce-ende',
  no: 303,
  level: 3,
  fact: 'hb-ce-ende',
  part: 'gefuege',
  title: 'Ende des Gefügehebels',
  prompt: 'Für den Anteil der Primärkristalle direkt unter der eutektischen Temperatur legt man einen Hebel an. Wo liegt sein Ende auf der Seite des Eutektikums?',
  correct: { id: 'r', text: T`Bei $c_E$, der Zusammensetzung des Eutektikums` },
  wrong: [
    { id: 'f1', text: 'An der Löslichkeitsgrenze der anderen Phase β', misconception: 'wk-mis-hb-ce-ende' },
    {
      id: 'f2',
      text: 'An der Achse des reinen Stoffs B',
      misconception: 'wk-mis-hb-achse',
      why: { detailed: 'An den Enden dieses Hebels liegen die beiden Gefügebestandteile, deren Anteile man sucht. Reines B ist hier keiner davon. Überlege, welche Zusammensetzung der zweite Bestandteil hat.', short: 'An den Enden liegen die beiden Gefügebestandteile, reines B ist keiner davon.' },
    },
    { id: 'f3', text: 'Senkrecht über der Legierung, an der Liquidus', misconception: 'wk-mis-hb-temperatur' },
    { id: 'f4', text: T`Bei der Legierung $c_0$ selbst`, misconception: 'wk-mis-hb-zusammensetzung', why: { detailed: T`Die Legierung $c_0$ ist der Drehpunkt des Hebels, nicht sein Ende. An den Enden liegen die beiden Bestandteile, deren Anteile man sucht.`, short: T`$c_0$ ist der Drehpunkt, nicht ein Ende.` } },
  ],
  hint: 'Welche zwei Gefügebestandteile teilen sich das Gefüge, und welche Zusammensetzung hat jeder?',
  explanation: {
    detailed: T`Direkt unter $T_E$ besteht das Gefüge aus Primärkristallen und Eutektikum. Die Primärkristalle haben die Zusammensetzung an der Grenze ihres Felds, das Eutektikum die Zusammensetzung $c_E$. Zwischen diesen Enden liegt der Hebel.`,
    short: T`Bei $c_E$.`,
  },
  cards: GEFUEGE_KARTE,
  ref: GEFUEGE,
})

const ABLESEN = single({
  id: 'wk-hb-ablesen',
  no: 304,
  level: 3,
  fact: 'hb-ablesen',
  part: 'hebel',
  title: 'Ablesen nahe einer Linie',
  prompt: 'Eine Legierung liegt in einem Zweiphasenfeld dicht an einer Grenzlinie. Was gilt beim Ablesen der Konode?',
  correct: { id: 'r', text: 'Kleine Ablesefehler verändern das Verhältnis der Massen stark' },
  wrong: [
    { id: 'f1', text: 'Ablesefehler wirken sich dort kaum aus, weil ein Arm kurz ist', misconception: 'wk-mis-hb-ablesen' },
    { id: 'f2', text: 'Dicht an einer Linie gilt der Hebel nicht mehr', misconception: 'wk-mis-hb-linie-ungueltig' },
    { id: 'f3', text: 'Man misst die Arme dort besser senkrecht als Temperaturen', misconception: 'wk-mis-hb-temperatur' },
    { id: 'f4', text: 'Beide Phasen liegen dort ungefähr je zur Hälfte vor', misconception: 'wk-mis-hb-gleich' },
  ],
  hint: 'Wie lang ist der kurze Arm, und was macht ein Prozent mehr oder weniger mit ihm?',
  explanation: {
    detailed: 'Dicht an einer Linie ist ein Arm sehr kurz. Ein Ablesefehler von einem Prozent ist dann ein großer Teil dieses Arms, und das Verhältnis der Arme springt. Deshalb nennen Rechenaufgaben die abgelesenen Werte, und man liest so genau wie möglich ab.',
    short: 'Der kurze Arm macht das Ergebnis empfindlich.',
  },
  cards: GESETZ_KARTE,
  ref: KAPITEL,
})

const MASSE = single({
  id: 'wk-hb-masse',
  no: 305,
  level: 3,
  fact: 'hb-masse',
  part: 'massen',
  title: 'Masse einer Phase',
  prompt: 'Wie rechnet man aus, wie viel Kilogramm einer Phase in einem Stück Legierung stecken?',
  correct: { id: 'r', text: 'Anteil der Phase als Dezimalzahl mal Masse des Stücks' },
  wrong: [
    { id: 'f1', text: 'Gehalt der Phase an B mal Masse des Stücks', misconception: 'wk-mis-hb-zusammensetzung' },
    { id: 'f2', text: 'Arm zum eigenen Ende durch die Konode, mal Masse des Stücks', misconception: 'wk-mis-hb-eigener-arm' },
    { id: 'f3', text: 'Masse des Stücks plus die Masse des gelösten B', misconception: 'wk-mis-hb-masse-summe' },
    { id: 'f4', text: 'Masse des Stücks durch zwei, für jede Phase gleich', misconception: 'wk-mis-hb-gleich' },
  ],
  hint: 'Der Anteil sagt, welcher Teil der Masse auf die Phase entfällt.',
  explanation: {
    detailed: T`Der Anteil $w$ einer Phase ist der Teil der Masse, der auf sie entfällt: $m_\text{Phase} = w \cdot m$, mit $w$ als Dezimalzahl (etwa $0{,}4$ für $40\,\%$). Die Massen beider Phasen ergeben zusammen wieder $m$.`,
    short: T`$m_\text{Phase} = w \cdot m$.`,
  },
  cards: GESETZ_KARTE,
  ref: KAPITEL,
})

const KRISTALLE_WACHSEN = single({
  id: 'wk-hb-kristalle-wachsen',
  no: 306,
  level: 3,
  fact: 'hb-wachsen',
  part: 'hebel',
  title: 'Beim Abkühlen',
  prompt: T`Zwei Stoffe sind flüssig und fest vollständig mischbar (Linse). Eine Legierung kühlt im Feld $S + \alpha$ von der Liquidus bis zur Solidus ab. Wie ändert sich der Anteil von α?`,
  correct: { id: 'r', text: 'Er wächst von 0 % an der Liquidus auf 100 % an der Solidus' },
  wrong: [
    { id: 'f1', text: T`Er bleibt gleich, weil sich $c_0$ nicht ändert`, misconception: 'wk-mis-hb-anteile-fest' },
    { id: 'f2', text: 'Er sinkt von 100 % an der Liquidus auf 0 % an der Solidus', misconception: 'wk-mis-hb-eigener-arm' },
    { id: 'f3', text: 'Er bleibt die ganze Zeit über bei der Hälfte, also bei 50 %', misconception: 'wk-mis-hb-gleich' },
    { id: 'f4', text: 'Er ist immer so groß wie der Gehalt der Legierung an B', misconception: 'wk-mis-hb-zusammensetzung' },
  ],
  hint: 'Wo liegt die Legierung auf der Konode direkt unter der Liquidus und wo direkt über der Solidus?',
  explanation: {
    detailed: 'Die Enden der Konode wandern beim Abkühlen entlang Liquidus und Solidus. An der Liquidus liegt die Legierung am Ende der Schmelze (kein α), an der Solidus am Ende von α (alles α). Dazwischen wächst der Arm, der zu α gehört, und mit ihm der Anteil der Kristalle.',
    short: 'Von 0 % an der Liquidus bis 100 % an der Solidus.',
  },
  cards: GESETZ_KARTE,
  ref: HEBEL,
})

// ================================================================ Schritt 3a-2: Grundlagen

// Zahlen aus den Eckwerten erfundener Systeme
const EUT2 = phaseSystemById('ab-eutektisch-2')
if (EUT2?.type !== 'eutectic') throw new Error('ab-eutektisch-2 fehlt')
const RAND1 = phaseSystemById('ab-rand-1')
if (RAND1?.type !== 'eutecticSolubility') throw new Error('ab-rand-1 fehlt')
// zwei untereutektische Legierungen, die eine weit, die andere nahe an c_E
const [FAR, NEAR] = [EUT2.cE - 20, EUT2.cE - 5]
// Anteil der Schmelze in der Frage „Summe“
const W_S = 35

const KONODE_WAAGRECHT = single({
  id: 'wk-hb-konode-waagrecht',
  no: 107,
  level: 1,
  fact: 'hb-konode-waagrecht',
  part: 'hebel',
  title: 'Warum waagrecht?',
  prompt: 'Warum liegt die Konode im Zustandsdiagramm waagrecht?',
  correct: { id: 'r', text: 'Weil beide Phasen im Gleichgewicht dieselbe Temperatur haben' },
  wrong: [
    { id: 'f1', text: 'Weil beide Phasen dieselbe Zusammensetzung haben wie die Legierung', misconception: 'wk-mis-hb-zusammensetzung', why: { detailed: 'Die Enden der Konode liegen bei verschiedenen Zusammensetzungen; gerade darum gibt es zwei Phasen. Waagrecht heißt im Diagramm etwas anderes: gleiche Höhe auf der senkrechten Achse.', short: 'Die Enden haben verschiedene Zusammensetzungen.' } },
    { id: 'f2', text: 'Weil die Hebelarme Temperaturabstände sind, die waagrecht abgetragen werden', misconception: 'wk-mis-hb-temperatur' },
    { id: 'f3', text: 'Weil sie immer von einer Achse bis zur anderen reicht', misconception: 'wk-mis-hb-achse' },
    { id: 'f4', text: 'Weil von beiden Phasen immer gleich viel vorhanden ist', misconception: 'wk-mis-hb-gleich' },
  ],
  hint: 'Welche Größe steht auf der senkrechten Achse, und was bleibt längs einer Waagrechten gleich?',
  explanation: {
    detailed: 'Senkrecht ist die Temperatur aufgetragen. Im Gleichgewicht haben Schmelze und Kristalle dieselbe Temperatur wie die ganze Legierung; deshalb verbindet die Konode ihre Zusammensetzungen auf gleicher Höhe, also waagrecht.',
    short: 'Gleiche Temperatur für beide Phasen.',
  },
  cards: GESETZ_KARTE,
  ref: KAPITEL,
})

const SUMME = single({
  id: 'wk-hb-summe',
  no: 108,
  level: 1,
  fact: 'hb-summe',
  part: 'hebel',
  title: 'Zwei Anteile',
  prompt: T`Im Feld $S + \alpha$ ist der Anteil der Schmelze $w_S = ${W_S}\,\%$. Wie groß ist der Anteil der α-Mischkristalle?`,
  correct: { id: 'r', text: T`$w_\alpha = ${100 - W_S}\,\%$, zusammen sind es $100\,\%$` },
  wrong: [
    { id: 'f1', text: T`$w_\alpha = ${W_S}\,\%$, genauso viel wie die Schmelze`, misconception: 'wk-mis-hb-summe' },
    { id: 'f2', text: T`$w_\alpha = 50\,\%$, weil es zwei Phasen sind`, misconception: 'wk-mis-hb-gleich' },
    { id: 'f3', text: 'Ohne die Hebelarme lässt sich das nicht sagen', misconception: 'wk-mis-hb-summe' },
    { id: 'f4', text: T`So viel, wie die Legierung B enthält, also $c_0$`, misconception: 'wk-mis-hb-zusammensetzung' },
  ],
  hint: 'Aus welchen Phasen besteht die Legierung in diesem Feld, und aus welchen nicht?',
  explanation: {
    detailed: T`Im Feld $S + \alpha$ besteht die Legierung nur aus Schmelze und α-Mischkristallen. Die beiden Anteile ergeben zusammen $100\,\%$: $w_\alpha = 100\,\% - ${W_S}\,\% = ${100 - W_S}\,\%$.`,
    short: T`$w_\alpha = 100\,\% - w_S$.`,
  },
  cards: GESETZ_KARTE,
  ref: HEBEL,
})

const BEGRIFFE = match({
  id: 'wk-hb-begriffe',
  no: 109,
  level: 1,
  fact: 'hb-begriffe',
  part: 'hebel',
  title: 'Begriffe am Hebel',
  prompt: 'Ordne jedem Begriff zu, was er am Hebel auf der Konode ist.',
  pairs: [
    { id: 'drehpunkt', left: 'Drehpunkt', right: T`die Legierung $c_0$` },
    { id: 'arm-a', left: T`Arm $a$`, right: T`vom linken Ende bis $c_0$` },
    { id: 'arm-b', left: T`Arm $b$`, right: T`von $c_0$ bis zum rechten Ende` },
    { id: 'enden', left: 'Enden der Konode', right: 'Zusammensetzungen der beiden Phasen' },
    { id: 'anteil', left: 'Anteil einer Phase', right: 'Arm gegenüber durch die ganze Konode' },
    { id: 'verhaeltnis', left: 'Verhältnis der Massen', right: 'ein Arm durch den anderen' },
  ],
  traps: [
    { pair: 'arm-a', right: T`von $c_0$ bis zum rechten Ende`, misconception: 'wk-mis-hb-arme-seite' },
    { pair: 'anteil', right: 'ein Arm durch den anderen', misconception: 'wk-mis-hb-verhaeltnis-anteil' },
    { pair: 'verhaeltnis', right: 'Arm gegenüber durch die ganze Konode', misconception: 'wk-mis-hb-verhaeltnis-anteil' },
  ],
  hint: 'Der Drehpunkt ist die Legierung, die Arme heißen nach ihrer Lage. Was teilt man für einen Anteil, was für ein Verhältnis?',
  explanation: {
    detailed: T`Die Konode ist der Hebel, die Legierung $c_0$ sein Drehpunkt. $a$ reicht vom linken Ende bis $c_0$, $b$ von $c_0$ bis zum rechten Ende. An den Enden liest man die Zusammensetzungen der Phasen ab. Für den Anteil teilt man den Arm gegenüber durch die ganze Konode, für das Verhältnis der Massen einen Arm durch den anderen.`,
    short: T`Drehpunkt $c_0$, $a$ links, $b$ rechts; Anteil durch die ganze Konode, Verhältnis Arm durch Arm.`,
  },
  cards: GESETZ_KARTE,
  ref: HEBEL,
})

const GEFUEGE_BEGRIFFE = match({
  id: 'wk-hb-gefuege-begriffe',
  no: 110,
  level: 1,
  fact: 'hb-gefuege-begriffe',
  part: 'gefuege',
  title: 'Begriffe zum Gefüge',
  prompt: 'Ordne jedem Begriff zu, was er beim Erstarren einer untereutektischen Legierung bedeutet.',
  pairs: [
    { id: 'primaer', left: 'Primärkristalle', right: 'wachsen als Erste, ab der Liquidus' },
    { id: 'restschmelze', left: 'Restschmelze', right: 'Schmelze, die neben den wachsenden Kristallen übrig ist' },
    { id: 'eutektikum', left: 'Eutektikum', right: 'feines Gemenge zweier Phasen, erstarrt zuletzt' },
    { id: 'phase', left: 'Phase', right: 'in sich gleichartiger Bestandteil' },
  ],
  traps: [
    { pair: 'primaer', right: 'feines Gemenge zweier Phasen, erstarrt zuletzt', misconception: 'wk-mis-hb-eutektikum-zuerst' },
    { pair: 'eutektikum', right: 'wachsen als Erste, ab der Liquidus', misconception: 'wk-mis-hb-eutektikum-zuerst' },
    { pair: 'eutektikum', right: 'in sich gleichartiger Bestandteil', misconception: 'wk-mis-hb-eutektikum-phase' },
  ],
  hint: 'Was wächst zuerst, was bleibt übrig, und woraus entsteht am Ende das Eutektikum?',
  explanation: {
    detailed: 'An der Liquidus wachsen die Primärkristalle. Daneben bleibt Restschmelze übrig, die bei der eutektischen Temperatur zuletzt als Eutektikum erstarrt: ein feines Gemenge aus zwei Phasen. Eine Phase dagegen ist ein in sich gleichartiger Bestandteil.',
    short: 'Primärkristalle zuerst, Restschmelze wird zuletzt Eutektikum (zwei Phasen).',
  },
  cards: GEFUEGE_KARTE,
  ref: GEFUEGE,
})

const WEG_ORDNEN = order({
  id: 'wk-hb-weg-ordnen',
  no: 111,
  level: 1,
  fact: 'hb-weg-stadien',
  part: 'weg',
  title: 'Stadien der Erstarrung',
  prompt: 'Zwei Stoffe A und B lösen sich im Festen nicht. Eine untereutektische Legierung kühlt langsam aus der Schmelze ab. Bring die Stadien in die richtige Reihenfolge.',
  items: [
    { id: 'schmelze', text: 'nur Schmelze über der Liquidus' },
    { id: 'erste', text: 'an der Liquidus wachsen die ersten A-Kristalle' },
    { id: 'wachsen', text: 'A-Kristalle wachsen, die Restschmelze wird reicher an B' },
    { id: 'eutektikum', text: 'bei der eutektischen Temperatur erstarrt die Restschmelze als Eutektikum' },
    { id: 'fest', text: 'A-Kristalle liegen fest im Eutektikum' },
  ],
  first: 'zuerst (heiß)',
  last: 'zuletzt (kalt)',
  traps: [
    { kind: 'swap', before: 'eutektikum', after: 'erste', misconception: 'wk-mis-hb-eutektikum-zuerst' },
    { kind: 'swap', before: 'fest', after: 'wachsen', misconception: 'wk-mis-hb-sofort' },
  ],
  hint: 'Gehe die Senkrechte der Legierung von oben nach unten durch. Woraus entsteht das Eutektikum?',
  explanation: {
    detailed: 'Über der Liquidus ist alles flüssig. An der Liquidus wachsen die ersten A-Kristalle; sie nehmen A aus der Schmelze, die Restschmelze wird reicher an B. Bei der eutektischen Temperatur erstarrt sie als Eutektikum. Darunter liegen die A-Kristalle fest im Eutektikum.',
    short: 'Schmelze, erste A-Kristalle, Wachstum, Eutektikum, fest.',
  },
  cards: WEG_KARTE,
  ref: GEFUEGE,
})

const SENKRECHTE = single({
  id: 'wk-hb-senkrechte',
  no: 112,
  level: 1,
  fact: 'hb-weg-senkrechte',
  part: 'weg',
  title: 'Wo liest man den Weg ab?',
  prompt: 'Wie liest man im Zustandsdiagramm ab, was beim langsamen Abkühlen einer Legierung nacheinander geschieht?',
  correct: { id: 'r', text: T`Auf der Senkrechten bei $c_0$, von oben nach unten, Linie für Linie` },
  wrong: [
    { id: 'f1', text: 'Auf einer Waagrechten bei der Schmelztemperatur, von links nach rechts', misconception: 'wk-mis-hb-weg-waagrecht', why: { detailed: 'Auf einer Waagrechten ändert sich die Zusammensetzung bei gleicher Temperatur. Überlege, welche der beiden Größen sich ändert, wenn eine Legierung abkühlt.', short: 'Was ändert sich beim Abkühlen?' } },
    { id: 'f2', text: 'Entlang der Liquidus, vom Schmelzpunkt bis zum tiefsten Punkt', misconception: 'wk-mis-hb-weg-waagrecht', why: { detailed: 'Entlang der Liquidus wandert die Restschmelze, nicht die Legierung. Die Legierung selbst behält ihre Zusammensetzung, nur die Temperatur sinkt.', short: 'Entlang der Liquidus wandert die Restschmelze.' } },
    { id: 'f3', text: T`Auf der Senkrechten bei $c_0$, von unten nach oben`, misconception: 'wk-mis-hb-weg-waagrecht', why: { detailed: 'Die Richtung passt hier nicht zum Vorgang. Überlege, wo auf der Achse die hohen Temperaturen stehen und wohin sich ein abkühlender Punkt bewegt.', short: 'Wo stehen die hohen Temperaturen?' } },
    { id: 'f4', text: T`Auf der Senkrechten bei $c_E$, weil dort das Eutektikum entsteht`, misconception: 'wk-mis-hb-immer-eutektikum', why: { detailed: T`Die Senkrechte bei $c_E$ gehört zur eutektischen Legierung. Jede andere Legierung hat ihre eigene Senkrechte bei ihrer Zusammensetzung.`, short: T`$c_E$ gehört zur eutektischen Legierung.` } },
  ],
  hint: 'Was ändert sich beim Abkühlen, die Zusammensetzung der Legierung oder ihre Temperatur?',
  explanation: {
    detailed: T`Die Legierung behält beim Abkühlen ihre Zusammensetzung $c_0$; nur die Temperatur sinkt. Ihr Weg ist deshalb die Senkrechte bei $c_0$, von oben nach unten. Jede Linie, die sie schneidet, markiert eine Änderung: Beginn der Erstarrung, Ende, Eutektikum oder Ausscheidung.`,
    short: T`Senkrechte bei $c_0$, von oben nach unten.`,
  },
  cards: WEG_KARTE,
  ref: KAPITEL,
})

const MEHR_PRIMAER = single({
  id: 'wk-hb-mehr-primaer',
  no: 113,
  level: 1,
  fact: 'hb-mehr-primaer',
  part: 'gefuege',
  title: 'Mehr Primärkristalle',
  prompt: T`Ein eutektisches System hat $c_E = ${EUT2.cE}\,\%$ B. Welche Legierung enthält direkt unter der eutektischen Temperatur mehr Primärkristalle?`,
  correct: { id: 'r', text: T`Die mit $${FAR}\,\%$ B, weil sie weiter von $c_E$ entfernt liegt` },
  wrong: [
    { id: 'f1', text: T`Die mit $${NEAR}\,\%$ B, weil sie mehr B enthält`, misconception: 'wk-mis-hb-eigener-arm' },
    { id: 'f2', text: 'Beide gleich viel, weil beide untereutektisch sind', misconception: 'wk-mis-hb-gleich' },
    { id: 'f3', text: 'Keine, unter der eutektischen Temperatur ist alles Eutektikum', misconception: 'wk-mis-hb-alles-eutektikum' },
    { id: 'f4', text: T`Die mit $${NEAR}\,\%$ B, weil sie näher an der Liquidus liegt`, misconception: 'wk-mis-hb-ce-ende' },
  ],
  hint: T`Der Gefügehebel reicht von den Primärkristallen bis $c_E$. Wo liegt die Legierung mit vielen Primärkristallen auf diesem Hebel?`,
  explanation: {
    detailed: T`Für den Gefügeanteil liegt der Hebel zwischen den Primärkristallen und dem Eutektikum bei $c_E$. Je weiter die Legierung von $c_E$ weg liegt, desto näher ist sie an den Primärkristallen und desto mehr davon enthält sie. Nahe an $c_E$ ist fast alles Eutektikum.`,
    short: T`Weiter weg von $c_E$ heißt mehr Primärkristalle.`,
  },
  cards: GEFUEGE_KARTE,
  ref: GEFUEGE,
})

const INTERVALL = single({
  id: 'wk-hb-intervall',
  no: 114,
  level: 1,
  fact: 'hb-weg-intervall',
  part: 'weg',
  title: 'Über ein Intervall',
  prompt: 'In einem eutektischen System kühlt eine Legierung langsam ab, die nicht genau eutektisch zusammengesetzt ist. Wie erstarrt sie?',
  correct: { id: 'r', text: 'Über einen Temperaturbereich, nicht bei einer Temperatur' },
  wrong: [
    { id: 'f1', text: 'Bei einer einzigen Temperatur, genau wie ein reines Metall', misconception: 'wk-mis-hb-sofort', why: { detailed: 'Ein reines Metall hat eine Schmelztemperatur, weil sich nichts entmischen kann. Prüfe, ob das für eine Mischung zweier Stoffe auch gelten muss.', short: 'Prüfe, ob eine Mischung sich wie ein reiner Stoff verhalten muss.' } },
    { id: 'f2', text: 'Bei der Schmelztemperatur ihres Grundmetalls', misconception: 'wk-mis-hb-schmelztemperatur' },
    { id: 'f3', text: 'Erst bei Raumtemperatur, bis dahin bleibt Schmelze übrig', misconception: 'wk-mis-hb-rest-schmelze' },
    { id: 'f4', text: 'Auf einmal an der Liquidus, danach ändert sich nichts mehr', misconception: 'wk-mis-hb-sofort', why: { detailed: 'Folge der Senkrechten der Legierung: Prüfe, ob sie unter der Liquidus sofort in ein Feld kommt, in dem alles fest ist.', short: 'Folge der Senkrechten unter die Liquidus.' } },
  ],
  hint: 'Was liegt im Diagramm zwischen der Liquidus und der Linie, unter der alles fest ist?',
  explanation: {
    detailed: 'Zwischen der Liquidus und der Solidus (bzw. der eutektischen Waagrechten) liegt ein Feld mit Schmelze und Kristallen. Eine Legierung durchläuft es beim Abkühlen: Sie erstarrt über einen Temperaturbereich. In einem eutektischen System erstarren bei einer Temperatur nur die reinen Stoffe und die eutektische Legierung.',
    short: 'Über einen Temperaturbereich zwischen den Linien.',
  },
  cards: WEG_KARTE,
  ref: KAPITEL,
})

const ENDE = single({
  id: 'wk-hb-ende',
  no: 115,
  level: 1,
  fact: 'hb-weg-ende',
  part: 'weg',
  title: 'Die letzte Schmelze',
  prompt: 'Zwei Stoffe lösen sich im Festen nicht. Wo ist bei einer untereutektischen Legierung die letzte Schmelze aufgebraucht?',
  correct: { id: 'r', text: 'Auf der eutektischen Waagrechten, als Eutektikum' },
  wrong: [
    { id: 'f1', text: 'Schon an der Liquidus, wo die ersten Kristalle wachsen', misconception: 'wk-mis-hb-sofort' },
    { id: 'f2', text: 'Erst bei Raumtemperatur, wenn alles abgekühlt ist', misconception: 'wk-mis-hb-rest-schmelze' },
    { id: 'f3', text: 'Bei der Schmelztemperatur des reinen Stoffs A', misconception: 'wk-mis-hb-schmelztemperatur' },
    { id: 'f4', text: T`Wenn die Restschmelze wieder die Zusammensetzung $c_0$ erreicht hat`, misconception: 'wk-mis-hb-weg-c0' },
  ],
  hint: 'Wohin wandert die Restschmelze, während die Kristalle wachsen, und was geschieht mit ihr dort?',
  explanation: {
    detailed: T`Die Restschmelze wandert entlang der Liquidus bis $c_E$. Bei der eutektischen Temperatur erstarrt sie auf einmal als Eutektikum; danach ist keine Schmelze mehr da.`,
    short: 'Auf der eutektischen Waagrechten.',
  },
  cards: WEG_KARTE,
  ref: GEFUEGE,
})

// ================================================================ Schritt 3a-2: Vertiefung

// Bronze CuSn8: Atomprozent Zinn aus den Molmassen der Chemie (Werte wie im PSE der App)
const SN_W = 8
const SN_AT = ratToNumber(convert('Cu', 'Sn', rat(SN_W), true))
const SN_AT_FALSCH = ratToNumber(convert('Cu', 'Sn', rat(SN_W), false))

const ZWEI_HEBEL = single({
  id: 'wk-hb-zwei-hebel',
  no: 207,
  level: 2,
  fact: 'hb-zwei-hebel',
  part: 'gefuege',
  title: 'Phasenhebel und Gefügehebel',
  prompt: T`Eine untereutektische Legierung mit Randlöslichkeit, direkt unter der eutektischen Temperatur: Wie unterscheiden sich der Hebel für die Phasen α und β und der Hebel für das Gefüge?`,
  correct: { id: 'r', text: T`Der Phasenhebel reicht bis zur Grenze von β, der Gefügehebel nur bis $c_E$` },
  wrong: [
    { id: 'f1', text: T`Beide reichen bis $c_E$ und ergeben dieselben Anteile`, misconception: 'wk-mis-hb-phase-gefuege' },
    { id: 'f2', text: T`Der Gefügehebel reicht bis zur Grenze von β, der Phasenhebel nur bis $c_E$`, misconception: 'wk-mis-hb-ce-ende' },
    { id: 'f3', text: 'Beide reichen von Achse zu Achse', misconception: 'wk-mis-hb-achse' },
    { id: 'f4', text: 'Der Gefügehebel liegt senkrecht, der Phasenhebel waagrecht', misconception: 'wk-mis-hb-temperatur' },
  ],
  hint: 'Was liegt am rechten Ende jedes Hebels: eine Phase oder ein Gefügebestandteil?',
  explanation: {
    detailed: T`Beide liegen auf der eutektischen Waagrechten und beginnen bei der Grenze von α. Der Phasenhebel verbindet die Phasen α und β, reicht also bis zur Grenze von β. Der Gefügehebel verbindet die Gefügebestandteile Primärkristalle und Eutektikum, reicht also nur bis $c_E$.`,
    short: T`Phasen: bis zur Grenze von β; Gefüge: bis $c_E$.`,
  },
  cards: GEFUEGE_KARTE,
  ref: GEFUEGE,
})

const RANDFELD = single({
  id: 'wk-hb-randfeld',
  no: 208,
  level: 2,
  fact: 'hb-weg-randfeld',
  part: 'weg',
  title: 'Legierung im Randfeld',
  prompt: 'In einem eutektischen System mit Randlöslichkeit liegt eine Legierung links vom Ende der eutektischen Waagrechten. Enthält sie nach langsamem Erstarren Eutektikum?',
  correct: { id: 'r', text: 'Nein, sie erstarrt vorher ganz zu α-Mischkristallen' },
  wrong: [
    { id: 'f1', text: 'Ja, denn jede Legierung eines eutektischen Systems enthält Eutektikum', misconception: 'wk-mis-hb-immer-eutektikum' },
    { id: 'f2', text: T`Ja, so viel, wie der Hebel von der Achse bis $c_E$ ergibt`, misconception: 'wk-mis-hb-achse' },
    { id: 'f3', text: 'Nein, denn sie bleibt bis Raumtemperatur teilweise flüssig', misconception: 'wk-mis-hb-rest-schmelze', why: { detailed: 'Folge der Senkrechten nach unten: Unter der Solidus gibt es kein Feld mit Schmelze mehr.', short: 'Unter der Solidus gibt es keine Schmelze.' } },
    { id: 'f4', text: 'Ja, denn sie erstarrt an der Liquidus auf einmal zu Eutektikum', misconception: 'wk-mis-hb-sofort' },
  ],
  hint: 'Folge der Senkrechten nach unten. Ist bei der eutektischen Temperatur noch Schmelze übrig?',
  explanation: {
    detailed: 'Die Senkrechte der Legierung läuft am Ende der eutektischen Waagrechten vorbei. Sie verlässt das Feld mit Schmelze und Kristallen an der Solidus: Dort ist alles zu α erstarrt, bevor die eutektische Temperatur erreicht ist. Ohne Restschmelze bei dieser Temperatur gibt es kein Eutektikum.',
    short: 'Nein, sie erstarrt vorher ganz zu α.',
  },
  cards: WEG_KARTE,
  ref: 'Skript Kapitel 5, Aufgabenblatt',
})

const AUSSCHEIDUNG = single({
  id: 'wk-hb-ausscheidung',
  no: 209,
  level: 2,
  fact: 'hb-weg-ausscheidung',
  part: 'weg',
  title: 'Ausscheidung an der Solvus',
  prompt: 'Eine Legierung ist ganz zu α-Mischkristallen erstarrt. Beim weiteren Abkühlen trifft ihre Senkrechte die Solvus. Warum scheidet sich darunter β aus?',
  correct: { id: 'r', text: 'Weil α beim Abkühlen weniger B lösen kann als vorher' },
  wrong: [
    { id: 'f1', text: 'Weil α beim Abkühlen mehr B lösen kann und dafür β bildet', misconception: 'wk-mis-hb-loeslich-steigt' },
    { id: 'f2', text: 'Weil dort die letzte Schmelze zu β erstarrt', misconception: 'wk-mis-hb-rest-schmelze', why: { detailed: 'Die Aufgabe sagt, die Legierung sei schon ganz zu α erstarrt. Die Solvus liegt im Festen.', short: 'Die Solvus liegt im Festen.' } },
    { id: 'f3', text: 'Weil sich an der Solvus Eutektikum bildet', misconception: 'wk-mis-hb-immer-eutektikum' },
    { id: 'f4', text: 'Weil α beim Abkühlen B aus der Umgebung aufnimmt, bis es übersättigt ist', misconception: 'wk-mis-hb-loeslich-steigt' },
  ],
  hint: 'Wie verläuft die Solvus nach unten? Was bedeutet das für die Löslichkeit von B in α?',
  explanation: {
    detailed: 'Die Solvus zeigt, wie viel B der α-Mischkristall höchstens lösen kann; zu tieferen Temperaturen hin wird das weniger. Unter der Solvus enthält α mehr B, als es lösen kann. Das überschüssige B scheidet sich als zweite Phase β aus.',
    short: 'Die Löslichkeit sinkt, B scheidet sich als β aus.',
  },
  cards: WEG_KARTE,
  ref: KAPITEL,
})

const WEG_ZUORDNEN = match({
  id: 'wk-hb-weg-zuordnen',
  no: 210,
  level: 2,
  fact: 'hb-weg-abschnitte',
  part: 'weg',
  title: 'Abschnitte der Senkrechten',
  prompt: 'Eutektisches System mit Randlöslichkeit, untereutektische Legierung, deren Senkrechte die Waagrechte trifft: Ordne jedem Abschnitt der Senkrechten zu, was dort geschieht.',
  pairs: [
    { id: 'ueber', left: 'über der Liquidus', right: 'nur Schmelze' },
    { id: 'liquidus', left: 'an der Liquidus', right: 'die ersten α-Mischkristalle wachsen' },
    { id: 'zwischen', left: 'zwischen Liquidus und Waagrechter', right: T`α wächst, die Schmelze wandert nach $c_E$` },
    { id: 'waagrechte', left: 'auf der eutektischen Waagrechten', right: 'die Restschmelze erstarrt als Eutektikum' },
    { id: 'unter', left: 'unter der Waagrechten', right: 'aus α scheidet sich etwas β aus' },
  ],
  traps: [
    { pair: 'liquidus', right: 'die Restschmelze erstarrt als Eutektikum', misconception: 'wk-mis-hb-eutektikum-zuerst' },
    { pair: 'unter', right: 'die Restschmelze erstarrt als Eutektikum', misconception: 'wk-mis-hb-rest-schmelze' },
    { pair: 'zwischen', right: 'nur Schmelze', misconception: 'wk-mis-hb-sofort', why: { detailed: 'Unter der Liquidus wachsen schon Kristalle; dieses Feld enthält Schmelze und Kristalle nebeneinander.', short: 'Unter der Liquidus wachsen schon Kristalle.' } },
  ],
  hint: 'Gehe die Senkrechte von oben nach unten durch: Was ändert sich an jeder Linie?',
  explanation: {
    detailed: T`Über der Liquidus ist alles flüssig. An der Liquidus wachsen die ersten α-Mischkristalle, darunter wachsen sie weiter, und die Restschmelze wandert nach $c_E$. Auf der Waagrechten erstarrt die Restschmelze als Eutektikum. Darunter sinkt die Löslichkeit, aus α scheidet sich etwas β aus.`,
    short: 'Schmelze, erste α, Wachstum, Eutektikum, Ausscheidung.',
  },
  cards: WEG_KARTE,
  ref: KAPITEL,
})

const AT_WAS = single({
  id: 'wk-hb-at-was',
  no: 211,
  level: 2,
  fact: 'hb-at-was',
  part: 'prozent',
  title: 'Gewichts- oder Atomprozent',
  prompt: 'Was unterscheidet Gewichtsprozent (Gew.-%) von Atomprozent (At.-%)?',
  correct: { id: 'r', text: 'Gew.-% zählen den Anteil an der Masse, At.-% den Anteil an der Zahl der Atome' },
  wrong: [
    { id: 'f1', text: 'Nichts, es sind zwei Namen für dieselbe Zahl', misconception: 'wk-mis-hb-at-gleich', why: { detailed: 'Wären es zwei Namen für dieselbe Zahl, bräuchte man zum Umrechnen keine Molmassen. Überlege, wozu die Molmassen dabei dienen.', short: 'Wozu bräuchte man sonst die Molmassen?' } },
    { id: 'f2', text: 'Gew.-% zählen den Anteil an der Zahl der Atome, At.-% den Anteil an der Masse', misconception: 'wk-mis-hb-at-vertauscht', why: { detailed: 'Hier sind die beiden vertauscht. Überlege, worauf die Wortteile „Gewicht“ und „Atom“ jeweils hinweisen.', short: 'Achte auf die Wortteile der Namen.' } },
    { id: 'f3', text: 'At.-% sind die Atome des einen Stoffs durch die Atome des anderen', misconception: 'wk-mis-hb-at-verhaeltnis' },
    { id: 'f4', text: 'Beide zählen die Masse, At.-% nur ohne die leichten Elemente', misconception: 'wk-mis-hb-at-gleich', why: { detailed: 'Ein Anteil, der manche Elemente einfach weglässt, ergäbe zusammen keine 100 %. Überlege, was bei At.-% gezählt wird.', short: 'Ohne manche Elemente kämen keine 100 % zusammen.' } },
  ],
  hint: 'Der Name sagt, was gezählt wird.',
  explanation: {
    detailed: 'Gewichtsprozent geben an, welcher Teil der Masse auf einen Stoff entfällt; die Achse der Zustandsdiagramme und die Kurznamen nutzen sie. Atomprozent geben an, welcher Teil aller Atome zu einem Stoff gehört. Weil Atome verschieden schwer sind, ergeben sich verschiedene Zahlen.',
    short: 'Gew.-%: Masse; At.-%: Zahl der Atome.',
  },
  cards: PROZENT_KARTE,
  ref: PROZENT_REF,
})

const AT_SCHWER = single({
  id: 'wk-hb-at-schwer',
  no: 212,
  level: 2,
  fact: 'hb-at-schwer',
  part: 'prozent',
  title: 'Schwere Atome',
  prompt: T`Bronze CuSn${SN_W} enthält $${SN_W}\,\%$ Zinn nach der Masse. Ein Zinnatom ist fast doppelt so schwer wie ein Kupferatom. Wie groß ist der Anteil Zinn nach der Zahl der Atome?`,
  correct: { id: 'r', text: T`Kleiner, etwa $${dec(SN_AT)}\,\%$, weil Zinnatome schwer sind` },
  wrong: [
    { id: 'f1', text: T`Genau $${SN_W}\,\%$, denn die Zahl gilt für Masse und Atome gleich`, misconception: 'wk-mis-hb-at-gleich' },
    { id: 'f2', text: T`Größer, etwa $${dec(SN_AT_FALSCH)}\,\%$, weil schwere Atome mehr zählen`, misconception: 'wk-mis-hb-at-richtung' },
    { id: 'f3', text: T`Etwa $${100 - SN_W}\,\%$, denn der Rest bis $100\,\%$ zählt die Atome`, misconception: 'wk-mis-hb-at-verhaeltnis', why: { detailed: 'Der Rest bis 100 % gehört zum Kupfer. Gefragt ist der Anteil des Zinns, nur in einer anderen Zählweise.', short: 'Der Rest bis 100 % gehört zum Kupfer.' } },
    { id: 'f4', text: T`Größer, weil At.-% die Masse zählen und Zinn schwer ist`, misconception: 'wk-mis-hb-at-vertauscht' },
  ],
  hint: 'Für eine bestimmte Masse Zinn: Braucht man dafür viele oder wenige Zinnatome?',
  explanation: {
    detailed: T`Zinnatome sind schwer: Schon wenige davon ergeben $${SN_W}\,\%$ der Masse. Nach der Zahl der Atome ist der Anteil deshalb kleiner, mit den Molmassen gerechnet etwa $${dec(SN_AT)}\,\%$.`,
    short: T`Kleiner, etwa $${dec(SN_AT)}\,\%$.`,
  },
  cards: PROZENT_KARTE,
  ref: PROZENT_REF,
})

const HEBEL_ORDNEN = order({
  id: 'wk-hb-hebel-ordnen',
  no: 213,
  level: 2,
  fact: 'hb-vorgehen',
  part: 'hebel',
  title: 'Vorgehen beim Hebelgesetz',
  prompt: 'Bring die Schritte beim Rechnen mit dem Hebelgesetz in die richtige Reihenfolge.',
  items: [
    { id: 'feld', text: 'Feld des Punkts bestimmen: liegen dort zwei Phasen?' },
    { id: 'konode', text: 'Konode waagrecht durch den Punkt ziehen' },
    { id: 'enden', text: 'Zusammensetzungen an den Enden ablesen' },
    { id: 'arme', text: 'Arme a und b ausrechnen' },
    { id: 'anteil', text: 'Anteile über Kreuz berechnen' },
    { id: 'probe', text: T`Probe: $w_S \cdot c_S + w_\alpha \cdot c_\alpha = c_0$` },
  ],
  first: 'zuerst',
  last: 'zuletzt',
  traps: [
    { kind: 'swap', before: 'konode', after: 'feld', misconception: 'wk-mis-hb-einphasig' },
    { kind: 'swap', before: 'arme', after: 'enden', misconception: 'wk-mis-hb-achse' },
  ],
  hint: 'Ohne zwei Phasen gibt es keine Konode, und ohne die Enden keine Arme.',
  explanation: {
    detailed: 'Zuerst prüft man, ob der Punkt in einem Zweiphasenfeld liegt; nur dann gibt es eine Konode. Man zieht sie waagrecht, liest an ihren Enden die Zusammensetzungen ab, rechnet daraus die Arme und über Kreuz die Anteile. Zum Schluss prüft man mit der Massenbilanz: Das B beider Phasen zusammen muss wieder den Gehalt der Legierung ergeben.',
    short: 'Feld, Konode, Enden, Arme, Anteile, Probe mit der Massenbilanz.',
  },
  cards: GESETZ_KARTE,
  ref: HEBEL,
})

const ENDEN_UNTEN = single({
  id: 'wk-hb-enden-unten',
  no: 214,
  level: 2,
  fact: 'hb-enden-unten',
  part: 'phasen',
  title: 'Unter der eutektischen Temperatur',
  prompt: 'Eine Legierung im Feld α + β kühlt unter der eutektischen Temperatur weiter ab. Die Solvuslinien neigen sich nach unten zu den Achsen hin. Was geschieht mit den Enden der Konode?',
  correct: { id: 'r', text: 'Sie wandern auf den Solvuslinien nach außen zu den Achsen' },
  wrong: [
    { id: 'f1', text: 'Sie bleiben bei den größten Löslichkeiten der eutektischen Temperatur stehen', misconception: 'wk-mis-hb-enden-fest' },
    { id: 'f2', text: 'Sie wandern nach innen, weil die Mischkristalle mehr lösen', misconception: 'wk-mis-hb-loeslich-steigt' },
    { id: 'f3', text: 'Sie springen auf die beiden Achsen der reinen Stoffe', misconception: 'wk-mis-hb-achse' },
    { id: 'f4', text: 'Sie bleiben, nur die Legierung wandert auf der Konode', misconception: 'wk-mis-hb-weg-waagrecht' },
  ],
  hint: 'Wo liegen die Enden der Konode bei jeder Temperatur? Verfolge diese Linien nach unten.',
  explanation: {
    detailed: 'Die Enden der Konode liegen immer auf den Grenzen des Felds, unter der eutektischen Temperatur auf den Solvuslinien. Weil diese nach unten zu den Achsen laufen, wandern die Enden nach außen: α kann weniger B lösen, β weniger A. Deshalb scheiden sich beim Abkühlen Teilchen der jeweils anderen Phase aus.',
    short: 'Nach außen auf den Solvuslinien.',
  },
  cards: PHASEN_KARTE,
  ref: EUTEKTIKUM,
})

const PHASEN_IM_EUTEKTIKUM = multiAt(2)({
  id: 'wk-hb-phasen-im-eutektikum',
  no: 215,
  fact: 'hb-phasen-im-eutektikum',
  part: 'phasen',
  title: 'α und β im Gefüge',
  prompt: 'Eine untereutektische Legierung mit Randlöslichkeit liegt direkt unter der eutektischen Temperatur. Welche Aussagen über die Phasen α und β stimmen? Wähle alle richtigen Aussagen.',
  correct: [
    'Die Phase α steckt in den Primärkristallen und im Eutektikum.',
    'Der Anteil der Phase α ist größer als der Anteil der primären α-Mischkristalle.',
    'Die Anteile von α und β ergeben zusammen 100 %.',
  ],
  wrong: [
    { id: 'f1', text: 'Das Eutektikum ist eine dritte Phase neben α und β.', misconception: 'wk-mis-hb-eutektikum-phase' },
    { id: 'f2', text: 'Der Anteil der Phase α ist genauso groß wie der Anteil der primären α-Mischkristalle.', misconception: 'wk-mis-hb-phase-gefuege' },
    { id: 'f3', text: 'Von α und β ist immer je die Hälfte vorhanden.', misconception: 'wk-mis-hb-gleich' },
  ],
  hint: 'Woraus besteht das Eutektikum? Welche Phase kommt dann an mehr als einer Stelle im Gefüge vor?',
  explanation: {
    detailed: 'Das Eutektikum ist ein Gemenge aus α und β. Die Phase α steckt deshalb in den Primärkristallen und zusätzlich im Eutektikum: Ihr Anteil ist größer als der Anteil der primären α-Mischkristalle. Weil es nur die zwei Phasen α und β gibt, ergeben ihre Anteile zusammen 100 %.',
    short: 'α steckt in Primärkristallen und Eutektikum; α + β = 100 %.',
  },
  cards: PHASEN_KARTE,
  ref: EUTEKTIKUM,
})

// ================================================================ Schritt 3a-2: Klausurniveau

// übereutektische Legierung in ab-rand-1: Gefügeanteil aus der Diagramm-Engine, Phasenanteil von β (Hebel über α + β)
const UEBER_C0 = 75
const UEBER_STRUCT = eutecticStructure(diagramOf(RAND1), UEBER_C0)
if (UEBER_STRUCT?.primary.id !== 'beta') throw new Error('ab-rand-1: 75 % B nicht übereutektisch')
const UEBER_PRIM = 100 * UEBER_STRUCT.wPrimary
const UEBER_PHASE = (100 * (UEBER_C0 - RAND1.alphaMax)) / (RAND1.betaMax - RAND1.alphaMax)
// Legierung im Randfeld von ab-rand-1 und der falsche Hebel bis zur Achse
const RAND_C0 = 10
const RAND_ACHSE = (100 * RAND_C0) / RAND1.cE
// zwei Legierungen im Feld α + β von ab-rand-2 (knapp unter T_E)
const [ZWEI_1, ZWEI_2] = [30, 50]

const WEG_UEBER = multiAt(3)({
  id: 'wk-hb-weg-ueber',
  no: 307,
  fact: 'hb-weg-uebereutektisch',
  part: 'weg',
  title: 'Erstarrungsweg mit Anteilen',
  prompt: T`Eutektisches System mit $c_E = ${RAND1.cE}\,\%$ B; auf der Waagrechten löst α höchstens $${RAND1.alphaMax}\,\%$ B, β höchstens $${100 - RAND1.betaMax}\,\%$ A. Eine Legierung mit $${UEBER_C0}\,\%$ B kühlt langsam ab. Welche Aussagen stimmen? Wähle alle richtigen Aussagen.`,
  correct: [
    'An der Liquidus wachsen zuerst β-Mischkristalle.',
    T`Direkt unter der eutektischen Temperatur sind $${dec(UEBER_PRIM)}\,\%$ des Gefüges primäre β-Mischkristalle.`,
    'Unter der eutektischen Temperatur scheidet sich aus β etwas α aus.',
  ],
  wrong: [
    {
      id: 'f1',
      text: T`Direkt unter der eutektischen Temperatur sind $${dec(UEBER_PHASE)}\,\%$ des Gefüges primäre β-Mischkristalle.`,
      misconception: 'wk-mis-hb-phase-gefuege',
      why: { detailed: 'Diese Zahl gibt der Hebel über das ganze Feld α + β, also den Anteil der Phase β. Die steckt auch im Eutektikum; für den Gefügeanteil endet der Hebel anderswo.', short: 'Das ist der Anteil der Phase β, nicht der Primärkristalle.' },
    },
    { id: 'f2', text: 'Während β wächst, wird die Restschmelze reicher an B.', misconception: 'wk-mis-hb-restschmelze-richtung' },
    { id: 'f3', text: 'Zuerst erstarrt das Eutektikum, danach wachsen die β-Mischkristalle.', misconception: 'wk-mis-hb-eutektikum-zuerst' },
    { id: 'f4', text: 'Unter der eutektischen Temperatur nimmt β noch mehr A auf.', misconception: 'wk-mis-hb-loeslich-steigt' },
  ],
  hint: T`Liegt die Legierung links oder rechts von $c_E$? Wo endet der Gefügehebel?`,
  explanation: {
    detailed: T`Mit $${UEBER_C0}\,\%$ B ist die Legierung übereutektisch: Zuerst wachsen β-Mischkristalle, die Restschmelze wird ärmer an B und erreicht $c_E$. Der Gefügehebel reicht von $c_{\beta,\max} = ${RAND1.betaMax}\,\%$ bis $c_E = ${RAND1.cE}\,\%$: $w_{\beta,\text{prim}} = \frac{${UEBER_C0} - ${RAND1.cE}}{${RAND1.betaMax} - ${RAND1.cE}} = ${dec(UEBER_PRIM)}\,\%$. Unter der Waagrechten sinkt die Löslichkeit, aus β scheidet sich etwas α aus.`,
    short: T`β zuerst, $${dec(UEBER_PRIM)}\,\%$ primäre β, danach Ausscheidung von α.`,
  },
  cards: WEG_KARTE,
  ref: GEFUEGE,
})

const RANDFELD_ANTEIL = single({
  id: 'wk-hb-randfeld-anteil',
  no: 308,
  level: 3,
  fact: 'hb-weg-randfeld-anteil',
  part: 'weg',
  title: 'Wie viel Eutektikum im Randfeld?',
  prompt: T`Eutektisches System mit $c_E = ${RAND1.cE}\,\%$ B; α löst auf der Waagrechten höchstens $${RAND1.alphaMax}\,\%$ B. Wie viel Eutektikum enthält eine Legierung mit $${RAND_C0}\,\%$ B nach dem langsamen Erstarren?`,
  correct: { id: 'r', text: 'Keins, weil ihre Senkrechte die Waagrechte nicht trifft' },
  wrong: [
    { id: 'f1', text: T`$${dec(RAND_ACHSE)}\,\%$, berechnet mit dem Hebel von der Achse bis $c_E$`, misconception: 'wk-mis-hb-achse' },
    { id: 'f2', text: 'Alles, weil die Schmelze erst bei der eutektischen Temperatur erstarrt', misconception: 'wk-mis-hb-immer-eutektikum' },
    { id: 'f3', text: T`$${RAND_C0}\,\%$, so viel, wie die Legierung an B enthält`, misconception: 'wk-mis-hb-zusammensetzung' },
    { id: 'f4', text: 'Die Hälfte, der Rest besteht aus α-Mischkristallen', misconception: 'wk-mis-hb-gleich' },
  ],
  hint: 'Vergleiche die Legierung mit dem linken Ende der eutektischen Waagrechten.',
  explanation: {
    detailed: T`Die Legierung enthält weniger B, als α auf der Waagrechten lösen kann ($${RAND_C0}\,\% < ${RAND1.alphaMax}\,\%$). Ihre Senkrechte trifft die Waagrechte nicht; an der Solidus ist alles zu α erstarrt. Später scheidet sich unter der Solvus β aus, aber Eutektikum entsteht nie.`,
    short: 'Keins, sie liegt im Randfeld.',
  },
  cards: WEG_KARTE,
  ref: 'Skript Kapitel 5, Aufgabenblatt',
})

const AT_FORMEL = single({
  id: 'wk-hb-at-formel',
  no: 309,
  level: 3,
  fact: 'hb-at-formel',
  part: 'prozent',
  title: 'Umrechnen in Atomprozent',
  prompt: T`Eine Legierung aus A und B enthält $w_\mathrm{B}$ Gewichtsprozent B. Mit welcher Formel erhältst du den Atomanteil $x_\mathrm{B}$?`,
  correct: { id: 'r', text: T`$x_\mathrm{B} = \frac{w_\mathrm{B} / M_\mathrm{B}}{w_\mathrm{A} / M_\mathrm{A} + w_\mathrm{B} / M_\mathrm{B}}$` },
  wrong: [
    { id: 'f1', text: T`$x_\mathrm{B} = \frac{w_\mathrm{B} \cdot M_\mathrm{B}}{w_\mathrm{A} \cdot M_\mathrm{A} + w_\mathrm{B} \cdot M_\mathrm{B}}$`, misconception: 'wk-mis-hb-at-richtung', why: { detailed: 'Aus einer Masse wird eine Zahl von Atomen, indem man durch die Masse je Mol teilt, nicht malnimmt.', short: 'Stoffmenge ist Masse durch Molmasse.' } },
    { id: 'f2', text: T`$x_\mathrm{B} = \frac{w_\mathrm{B} / M_\mathrm{B}}{w_\mathrm{A} / M_\mathrm{A}}$`, misconception: 'wk-mis-hb-at-verhaeltnis' },
    { id: 'f3', text: T`$x_\mathrm{B} = w_\mathrm{B}$`, misconception: 'wk-mis-hb-at-gleich' },
    { id: 'f4', text: T`$x_\mathrm{B} = \frac{w_\mathrm{B} / M_\mathrm{A}}{w_\mathrm{A} / M_\mathrm{B} + w_\mathrm{B} / M_\mathrm{A}}$`, misconception: 'wk-mis-hb-at-richtung', why: { detailed: 'Hier sind die Molmassen vertauscht: Jede Masse muss durch die Molmasse ihres eigenen Stoffs geteilt werden.', short: 'Jeder Stoff mit seiner eigenen Molmasse.' } },
  ],
  hint: 'Rechne mit 100 g Legierung: Wie viel Mol jedes Stoffs sind das, und welcher Teil aller Atome gehört zu B?',
  explanation: {
    detailed: T`In $100\,\mathrm{g}$ Legierung stecken $w_\mathrm{A}$ Gramm A und $w_\mathrm{B}$ Gramm B. Geteilt durch die Molmassen ergibt das die Stoffmengen $n_\mathrm{A} = w_\mathrm{A} / M_\mathrm{A}$ und $n_\mathrm{B} = w_\mathrm{B} / M_\mathrm{B}$. Der Atomanteil ist $n_\mathrm{B}$ durch die Summe beider.`,
    short: T`$x_\mathrm{B} = \frac{n_\mathrm{B}}{n_\mathrm{A} + n_\mathrm{B}}$ mit $n = \frac{w}{M}$.`,
  },
  cards: PROZENT_KARTE,
  ref: PROZENT_REF,
})

const AT_ORDNEN = order({
  id: 'wk-hb-at-ordnen',
  no: 310,
  level: 3,
  fact: 'hb-at-vorgehen',
  part: 'prozent',
  title: 'Vorgehen beim Umrechnen',
  prompt: 'Bring die Schritte beim Umrechnen von Gewichtsprozent in Atomprozent in die richtige Reihenfolge.',
  items: [
    { id: 'menge', text: 'eine Menge Legierung annehmen, z. B. 100 g' },
    { id: 'massen', text: 'Masse jedes Stoffs aus den Gewichtsprozent' },
    { id: 'stoffmengen', text: 'jede Masse durch die eigene Molmasse teilen' },
    { id: 'summe', text: 'die Stoffmengen beider Stoffe addieren' },
    { id: 'anteil', text: 'Stoffmenge des gefragten Stoffs durch die Summe teilen' },
  ],
  first: 'zuerst',
  last: 'zuletzt',
  traps: [
    { kind: 'swap', before: 'anteil', after: 'summe', misconception: 'wk-mis-hb-at-verhaeltnis' },
    { kind: 'swap', before: 'summe', after: 'stoffmengen', misconception: 'wk-mis-hb-at-gleich', why: { detailed: 'Wer schon vor dem Teilen durch die Molmassen addiert, zählt Gramm statt Atome und landet wieder bei den Gewichtsprozent.', short: 'Erst teilen, dann addieren: sonst zählt man Gramm.' } },
  ],
  hint: 'Atome zählt man über die Stoffmenge. Was braucht man, um die Stoffmenge eines Stoffs zu berechnen?',
  explanation: {
    detailed: 'Man nimmt eine Menge an, etwa 100 g, und liest daraus die Masse jedes Stoffs ab. Jede Masse durch die eigene Molmasse ergibt die Stoffmenge. Die Summe beider ist die Stoffmenge aller Atome; der gefragte Stoff durch diese Summe ist der Atomanteil.',
    short: 'Menge, Massen, Stoffmengen, Summe, Anteil.',
  },
  cards: PROZENT_KARTE,
  ref: PROZENT_REF,
})

const MASSE_B = single({
  id: 'wk-hb-masse-b',
  no: 311,
  level: 3,
  fact: 'hb-masse-b',
  part: 'massen',
  title: 'Wie viel B steckt in α?',
  prompt: T`Eine Legierung der Masse $m$ enthält den Anteil $w_\alpha$ α-Mischkristalle mit der Zusammensetzung $c_\alpha$ (in % B). Wie viel B steckt in der Phase α?`,
  correct: { id: 'r', text: T`$w_\alpha \cdot m \cdot c_\alpha$` },
  wrong: [
    { id: 'f1', text: T`$m \cdot c_\alpha$`, misconception: 'wk-mis-hb-masse-ganz' },
    { id: 'f2', text: T`$w_\alpha \cdot m \cdot c_0$`, misconception: 'wk-mis-hb-zusammensetzung', why: { detailed: T`$c_0$ ist der Gehalt der ganzen Legierung an B. Die Phase α hat ihren eigenen Gehalt.`, short: T`$c_0$ gilt für die ganze Legierung.` } },
    { id: 'f3', text: T`$m \cdot c_0$`, misconception: 'wk-mis-hb-zusammensetzung', why: { detailed: T`$m \cdot c_0$ ist das B der ganzen Legierung, verteilt auf beide Phasen.`, short: 'Das ist das B der ganzen Legierung.' } },
    { id: 'f4', text: T`$\frac{w_\alpha \cdot m}{c_\alpha}$`, misconception: 'wk-mis-hb-masse-ganz', why: { detailed: 'Ein Gehalt in Prozent sagt, welcher Teil einer Masse B ist; mit ihm wird malgenommen, nicht geteilt.', short: 'Mit dem Gehalt wird malgenommen.' } },
  ],
  hint: 'Wie schwer ist die Phase α? Welcher Teil davon ist B?',
  explanation: {
    detailed: T`Die Phase α wiegt $m_\alpha = w_\alpha \cdot m$. Ihr Gehalt an B ist $c_\alpha$, also stecken in ihr $m_\alpha \cdot c_\alpha = w_\alpha \cdot m \cdot c_\alpha$ B. Zusammen mit dem B der anderen Phase ergibt das $m \cdot c_0$.`,
    short: T`$m_\alpha \cdot c_\alpha$ mit $m_\alpha = w_\alpha \cdot m$.`,
  },
  cards: GESETZ_KARTE,
  ref: KAPITEL,
})

const ZWEI_LEGIERUNGEN = single({
  id: 'wk-hb-zwei-legierungen',
  no: 312,
  level: 3,
  fact: 'hb-zwei-legierungen',
  part: 'phasen',
  title: 'Mehr β',
  prompt: T`Knapp unter der eutektischen Temperatur reicht die Konode im Feld α + β von $${RAND.alphaMax}\,\%$ bis $${RAND.betaMax}\,\%$ B. Welche Legierung enthält dort mehr von der Phase β?`,
  correct: { id: 'r', text: T`Die mit $${ZWEI_2}\,\%$ B, weil sie näher am Ende von β liegt` },
  wrong: [
    { id: 'f1', text: T`Die mit $${ZWEI_1}\,\%$ B, weil der Arm zu β länger ist`, misconception: 'wk-mis-hb-eigener-arm' },
    { id: 'f2', text: 'Beide gleich viel, weil die Enden der Konode gleich sind', misconception: 'wk-mis-hb-anteile-fest', why: { detailed: 'Gleiche Enden heißen nur, dass die Phasen gleich zusammengesetzt sind. Wie viel von jeder da ist, hängt davon ab, wo die Legierung auf der Konode liegt.', short: 'Die Lage auf der Konode entscheidet über die Mengen.' } },
    { id: 'f3', text: T`Das lässt sich ohne $c_E$ nicht sagen`, misconception: 'wk-mis-hb-ce-ende', why: { detailed: T`Gefragt ist der Anteil einer Phase, nicht eines Gefügebestandteils. Überlege, zwischen welchen Punkten der Hebel für die Phasen α und β liegt.`, short: 'Gefragt ist eine Phase, kein Gefügebestandteil.' } },
    { id: 'f4', text: 'Keine, unter der eutektischen Temperatur ist alles Eutektikum', misconception: 'wk-mis-hb-alles-eutektikum' },
  ],
  hint: 'Bei gleicher Konode: Was ändert sich am Hebel, wenn die Legierung nach rechts wandert?',
  explanation: {
    detailed: T`Beide liegen auf derselben Konode. Je näher eine Legierung am rechten Ende (β) liegt, desto mehr β enthält sie: $w_\beta = \frac{c_0 - ${RAND.alphaMax}}{${RAND.betaMax} - ${RAND.alphaMax}}$ wächst mit $c_0$. Der Phasenhebel braucht $c_E$ nicht.`,
    short: T`Die mit $${ZWEI_2}\,\%$ B.`,
  },
  cards: PHASEN_KARTE,
  ref: EUTEKTIKUM,
})

const LETZTE_SCHMELZE = single({
  id: 'wk-hb-letzte-schmelze',
  no: 313,
  level: 3,
  fact: 'hb-weg-linse',
  part: 'weg',
  title: 'Die letzte Schmelze in der Linse',
  prompt: 'Zwei Stoffe sind flüssig und fest vollständig mischbar (Linse). Eine Legierung erstarrt langsam. Welche Zusammensetzung hat die letzte Schmelze kurz über der Solidus?',
  correct: { id: 'r', text: 'Sie liegt auf der Liquidus, reicher am niedriger schmelzenden Stoff' },
  wrong: [
    { id: 'f1', text: T`Genau die der Legierung, denn die Schmelze behält $c_0$`, misconception: 'wk-mis-hb-weg-c0', why: { detailed: T`Prüfe am Hebel: Kurz über der Solidus liegt die Legierung fast am Ende der Kristalle. Kann das andere Ende der Konode dann auch bei $c_0$ liegen?`, short: 'Prüfe am Hebel, wo das andere Ende liegt.' } },
    { id: 'f2', text: 'Sie enthält mehr vom höher schmelzenden Stoff als die ganze Legierung', misconception: 'wk-mis-hb-restschmelze-richtung' },
    { id: 'f3', text: T`Die eutektische Zusammensetzung $c_E$ des Systems`, misconception: 'wk-mis-hb-immer-eutektikum', why: { detailed: 'Eine Linse hat keinen eutektischen Punkt: Liquidus und Solidus treffen sich nur an den Achsen.', short: 'Eine Linse hat keinen eutektischen Punkt.' } },
    { id: 'f4', text: 'Sie besteht aus dem reinen, niedriger schmelzenden Stoff', misconception: 'wk-mis-hb-achse', why: { detailed: 'Bei vollständiger Mischbarkeit gibt es keine reinen Kristalle und keine reine Schmelze zwischen den Achsen. Überlege, wo das Feld mit Schmelze und Kristallen bei dieser Temperatur begrenzt ist.', short: 'Bei vollständiger Mischbarkeit endet die Konode nicht an einer Achse.' } },
  ],
  hint: 'Kurz über der Solidus liegt die Legierung fast am Ende der Kristalle. Wo liegt das andere Ende der Konode?',
  explanation: {
    detailed: T`Kurz über der Solidus haben die Kristalle fast die Zusammensetzung $c_0$. Die letzte Schmelze liegt am anderen Ende der Konode, auf der Liquidus. Die Kristalle haben den höher schmelzenden Stoff bevorzugt aufgenommen; in der Schmelze ist deshalb mehr vom niedriger schmelzenden Stoff.`,
    short: 'Auf der Liquidus, reicher am niedriger schmelzenden Stoff.',
  },
  cards: WEG_KARTE,
  ref: HEBEL,
})

const GEFUEGE_ZUORDNEN = match({
  id: 'wk-hb-gefuege-zuordnen',
  no: 314,
  level: 3,
  fact: 'hb-gefuege-lage',
  part: 'gefuege',
  title: 'Gefüge nach der Lage',
  prompt: 'Eutektisches System mit Randlöslichkeit, langsam abgekühlt: Ordne jeder Lage der Legierung ihr Gefüge direkt unter der eutektischen Temperatur zu.',
  pairs: [
    { id: 'rand-a', left: T`$c_0 < c_{\alpha,\max}$`, right: 'nur α-Mischkristalle, kein Eutektikum' },
    { id: 'unter', left: T`$c_{\alpha,\max} < c_0 < c_E$`, right: 'primäre α-Mischkristalle im Eutektikum' },
    { id: 'genau', left: T`$c_0 = c_E$`, right: 'nur Eutektikum' },
    { id: 'ueber', left: T`$c_E < c_0 < c_{\beta,\max}$`, right: 'primäre β-Mischkristalle im Eutektikum' },
    { id: 'rand-b', left: T`$c_0 > c_{\beta,\max}$`, right: 'nur β-Mischkristalle, kein Eutektikum' },
  ],
  traps: [
    { pair: 'unter', right: 'primäre β-Mischkristalle im Eutektikum', misconception: 'wk-mis-hb-unter-ueber' },
    { pair: 'ueber', right: 'primäre α-Mischkristalle im Eutektikum', misconception: 'wk-mis-hb-unter-ueber' },
    { pair: 'rand-a', right: 'primäre α-Mischkristalle im Eutektikum', misconception: 'wk-mis-hb-immer-eutektikum' },
  ],
  hint: 'Trifft die Senkrechte die eutektische Waagrechte? Wenn ja: Auf welcher Seite von $c_E$ liegt sie?',
  explanation: {
    detailed: T`Außerhalb der Waagrechten (Randfelder) erstarrt die Legierung ganz zu einem Mischkristall, ohne Eutektikum. Zwischen der Grenze von α und $c_E$ wachsen zuerst α-Primärkristalle, zwischen $c_E$ und der Grenze von β zuerst β-Primärkristalle; die Restschmelze wird jeweils Eutektikum. Bei genau $c_E$ ist alles Eutektikum.`,
    short: T`Randfeld: ein Mischkristall; daneben Primärkristalle der eigenen Seite im Eutektikum; bei $c_E$ nur Eutektikum.`,
  },
  cards: GEFUEGE_KARTE,
  ref: GEFUEGE,
})

const MASSEN_PROBE = multiAt(3)({
  id: 'wk-hb-massen-probe',
  no: 315,
  fact: 'hb-massen-probe',
  part: 'massen',
  title: 'Massen der Phasen prüfen',
  prompt: T`Im Feld $S + \alpha$ liegt die Schmelze links, α rechts auf der Konode; die Legierung hat die Masse $m$. Welche Aussagen stimmen? Wähle alle richtigen Aussagen.`,
  correct: [T`$m_S + m_\alpha = m$.`, T`$\frac{m_S}{m_\alpha} = \frac{b}{a}$.`, T`$m_S = w_S \cdot m$.`],
  wrong: [
    { id: 'f1', text: T`$m_S + m_\alpha = c_0$.`, misconception: 'wk-mis-hb-probe' },
    { id: 'f2', text: T`$m_\alpha$ kann größer sein als $m$.`, misconception: 'wk-mis-hb-masse-summe' },
    { id: 'f3', text: T`$m_S = w_S \cdot c_0$.`, misconception: 'wk-mis-hb-zusammensetzung', why: { detailed: T`$c_0$ ist ein Gehalt an B, keine Masse. Die Masse einer Phase folgt aus ihrem Anteil und der Masse der Legierung.`, short: T`$c_0$ ist keine Masse.` } },
    { id: 'f4', text: T`$\frac{m_S}{m_\alpha} = \frac{a}{b}$.`, misconception: 'wk-mis-hb-eigener-arm' },
  ],
  hint: 'Was ergeben die beiden Phasen zusammen? Welcher Arm gehört über Kreuz zur Schmelze?',
  explanation: {
    detailed: T`Beide Phasen zusammen sind die ganze Legierung: $m_S + m_\alpha = m$. Die Masse einer Phase ist ihr Anteil mal $m$. Über Kreuz gehört zur Schmelze (links) der rechte Arm $b$: $\frac{m_S}{m_\alpha} = \frac{b}{a}$.`,
    short: T`$m_S + m_\alpha = m$, $m_S = w_S m$, $\frac{m_S}{m_\alpha} = \frac{b}{a}$.`,
  },
  cards: GESETZ_KARTE,
  ref: HEBEL,
})

// ================================================================ Festigkeit über der Zusammensetzung (Schritt 3b-2)
// docs/WERKSTOFFKUNDE.md Kapitel 5 „Festigkeit über der Zusammensetzung“ und Kapitel 3 „Mischkristallverfestigung“. Bilder
// „wk-rm:…“ rechnet engine/wk/strength.ts; unter der Frage nur Verläufe ohne Diagramm („nur“), die die Antwort nicht verraten.

const FEST_KARTE = ['wk-hebel-festigkeit']
const FEST = 'Skript Kapitel 5 (Festigkeit über der Zusammensetzung)'
const FEST_MK = 'Skript Kapitel 5 (Festigkeit über der Zusammensetzung), Kapitel 3 (Mischkristalle)'
const EUT_2 = phaseSystemById('ab-eutektisch-2')
if (EUT_2?.type !== 'eutectic') throw new Error('ab-eutektisch-2 fehlt')
const CE_2 = EUT_2.cE

const RM_MISCHKRISTALL = single({
  id: 'wk-hb-rm-mischkristall',
  no: 116,
  level: 1,
  fact: 'hb-rm-mk',
  part: 'festigkeit',
  title: 'Mischkristallverfestigung',
  prompt: 'Ein reines Metall löst etwas von einem zweiten Metall: Es entsteht ein Mischkristall. Was geschieht mit seiner Festigkeit?',
  correct: { id: 'r', text: 'Sie steigt, weil Fremdatome das Gitter verzerren und Versetzungen bremsen' },
  wrong: [
    { id: 'f1', text: 'Sie sinkt, weil die Fremdatome das Gitter stören und nachgiebig machen', misconception: 'wk-mis-hb-rm-weicher' },
    { id: 'f2', text: 'Sie bleibt gleich, weil der Mischkristall die Art seines Gitters behält', misconception: 'wk-mis-hb-rm-ohne' },
    { id: 'f3', text: 'Sie steigt, weil sich die Fremdatome als eigene harte Phase absondern', misconception: 'wk-mis-hb-rm-phase' },
    { id: 'f4', text: 'Sie sinkt, weil verschiedene Atome schwächer aneinander gebunden sind', misconception: 'wk-mis-hb-rm-weicher', why: { detailed: 'Die Bindung zwischen Atomen verschiedener Metalle ist nicht der Grund. Überlege, was fremde Atome anderer Größe am Gitter ändern und ob die Verformung dadurch leichter oder schwerer wird.', short: 'Was ändern fremde Atome am Gitter?' } },
  ],
  hint: 'Was behindert die Wanderung von Versetzungen?',
  explanation: {
    detailed: 'Die gelösten Fremdatome sind größer oder kleiner als die Atome des Grundmetalls und verzerren das Gitter. Versetzungen bleiben an diesen Verzerrungen hängen; der Mischkristall wird fester und härter (Mischkristallverfestigung).',
    short: T`Mischkristallverfestigung: Fremdatome verzerren das Gitter, $R_m$ steigt.`,
  },
  cards: FEST_KARTE,
  ref: FEST_MK,
  resultFigure: 'wk-rm:ab-linse-1',
})

const RM_LINSE = single({
  id: 'wk-hb-rm-linse',
  no: 117,
  level: 1,
  fact: 'hb-rm-linse',
  part: 'festigkeit',
  title: 'Festigkeit bei Cu-Ni',
  prompt: T`Kupfer und Nickel lösen sich im Festen in jedem Verhältnis. Wo hat die Festigkeit $R_m$ langsam abgekühlter Legierungen ihren größten Wert?`,
  correct: { id: 'r', text: 'Bei einer Legierung zwischen den beiden reinen Metallen' },
  wrong: [
    { id: 'f1', text: 'Bei dem reinen Metall, das für sich allein fester ist', misconception: 'wk-mis-hb-rm-zwischen' },
    { id: 'f2', text: 'Bei der Legierung mit der tiefsten Schmelztemperatur', misconception: 'wk-mis-hb-rm-schmelz', why: { detailed: 'Cu-Ni bildet eine Linse ohne Eutektikum. Für die Festigkeit zählt hier, wie viele Fremdatome der Mischkristall gelöst hat.', short: 'Hier zählt, wie viel der Mischkristall gelöst hat.' } },
    { id: 'f3', text: 'Überall gleich, weil überall derselbe Mischkristall vorliegt', misconception: 'wk-mis-hb-rm-ohne' },
    { id: 'f4', text: 'An beiden reinen Metallen; jede Mischung liegt darunter', misconception: 'wk-mis-hb-rm-weicher' },
  ],
  hint: 'Jedes der beiden Metalle ist im anderen gelöst. Was bewirken gelöste Fremdatome?',
  explanation: {
    detailed: T`Jedes Metall verfestigt das andere: Von beiden reinen Metallen aus steigt $R_m$ mit dem gelösten Anteil. Deshalb liegt das Maximum der Festigkeit (und das Minimum der Bruchdehnung) bei einer Legierung zwischen den reinen Metallen.`,
    short: 'Jedes Metall verfestigt das andere: Maximum dazwischen.',
  },
  cards: FEST_KARTE,
  ref: FEST_MK,
  resultFigure: 'wk-rm:cu-ni',
})

const RM_FOLGEN = multiAt(1)({
  id: 'wk-hb-rm-folgen',
  no: 118,
  fact: 'hb-rm-folgen',
  part: 'festigkeit',
  title: 'Folgen der Mischkristallverfestigung',
  prompt: 'Ein Mischkristall löst mehr Fremdatome. Welche Aussagen stimmen? Wähle alle richtigen Aussagen.',
  correct: ['Festigkeit und Härte steigen.', 'Die Bruchdehnung sinkt.', 'Die elektrische Leitfähigkeit sinkt.'],
  wrong: [
    { id: 'f1', text: 'Die Bruchdehnung steigt mit der Festigkeit.', misconception: 'wk-mis-hb-rm-dehnung' },
    { id: 'f2', text: 'Die elektrische Leitfähigkeit steigt.', misconception: 'wk-mis-hb-rm-leitung' },
    { id: 'f3', text: 'Die Festigkeit sinkt, weil das Gitter gestört ist.', misconception: 'wk-mis-hb-rm-weicher' },
    { id: 'f4', text: 'Nichts ändert sich, solange das Gitter gleich bleibt.', misconception: 'wk-mis-hb-rm-ohne' },
  ],
  hint: 'Was behindern die Verzerrungen im Gitter außer den Versetzungen noch?',
  explanation: {
    detailed: 'Die Verzerrungen behindern die Versetzungen: Festigkeit und Härte steigen, der Werkstoff lässt sich weniger verformen, die Bruchdehnung sinkt. Sie stören auch die Bewegung der Elektronen: Die Leitfähigkeit sinkt.',
    short: 'Fester und härter, aber weniger dehnbar und schlechter leitend.',
  },
  cards: FEST_KARTE,
  ref: FEST_MK,
})

const RM_ZWEIPHASIG = single({
  id: 'wk-hb-rm-zweiphasig',
  no: 216,
  level: 2,
  fact: 'hb-rm-gerade',
  part: 'festigkeit',
  title: 'Festigkeit im Feld mit zwei Phasen',
  prompt: T`Eutektisches System, langsam abgekühlt: Wie verläuft $R_m$ über der Zusammensetzung im Feld mit zwei festen Phasen?`,
  correct: { id: 'r', text: 'Etwa auf einer Geraden zwischen den Feldgrenzen, das Eutektikum darüber' },
  wrong: [
    { id: 'f1', text: 'Als Bogen wie beim Mischkristall, mit dem Höchstwert in der Mitte', misconception: 'wk-mis-hb-rm-wie-mk' },
    { id: 'f2', text: 'Auf einer Geraden, das Eutektikum darunter, weil es am tiefsten schmilzt', misconception: 'wk-mis-hb-rm-schmelz' },
    { id: 'f3', text: 'Waagrecht, weil die beiden Phasen gleich zusammengesetzt bleiben', misconception: 'wk-mis-hb-rm-anteile' },
    { id: 'f4', text: 'Auf einer Geraden ohne Abweichung, denn das Gefüge spielt keine Rolle', misconception: 'wk-mis-hb-rm-fein' },
  ],
  hint: 'Was ändert sich im Feld mit zwei Phasen, wenn man mehr B nimmt: die Phasen selbst oder ihre Anteile? Und was ist besonders am Eutektikum?',
  explanation: {
    detailed: T`Im Feld mit zwei festen Phasen bleiben die Zusammensetzungen der Phasen gleich, nur ihre Anteile ändern sich mit $c_0$ (Hebel). Die Festigkeit mischt sich etwa wie die Anteile: eine Gerade zwischen den Werten an den Grenzen. Das Eutektikum ist ein sehr feines Gemenge und liegt darüber.`,
    short: 'Gerade wie die Anteile, das feine Eutektikum darüber.',
  },
  cards: FEST_KARTE,
  ref: FEST,
  resultFigure: 'wk-rm:ab-rand-2',
})

const RM_WARUM_E = single({
  id: 'wk-hb-rm-warum-e',
  no: 217,
  level: 2,
  fact: 'hb-rm-eutektikum',
  part: 'festigkeit',
  title: 'Warum ist das Eutektikum fester?',
  prompt: T`Warum liegt $R_m$ beim Eutektikum über der Geraden des Felds mit zwei festen Phasen?`,
  correct: { id: 'r', text: 'Weil das Eutektikum ein sehr feines Gemenge der beiden Phasen ist' },
  wrong: [
    { id: 'f1', text: 'Weil das Eutektikum eine eigene, besonders harte dritte Phase ist', misconception: 'wk-mis-hb-eutektikum-phase' },
    { id: 'f2', text: 'Weil im Eutektikum besonders viele Fremdatome gelöst sind', misconception: 'wk-mis-hb-rm-wie-mk', why: { detailed: 'Im Eutektikum liegen zwei Phasen nebeneinander; gelöst ist darin nicht mehr als in den Phasen selbst.', short: 'Im Eutektikum ist nicht mehr gelöst als in seinen Phasen.' } },
    { id: 'f3', text: 'Weil das Eutektikum als Erstes erstarrt und am längsten wächst', misconception: 'wk-mis-hb-eutektikum-zuerst' },
    { id: 'f4', text: 'Weil das Eutektikum die höchste Schmelztemperatur des Systems hat', misconception: 'wk-mis-hb-rm-schmelz', why: { detailed: 'Das Eutektikum hat die tiefste Schmelztemperatur des Systems, nicht die höchste; seine Festigkeit erklärt das nicht.', short: 'Das Eutektikum schmilzt am tiefsten; das erklärt keine Festigkeit.' } },
  ],
  hint: 'Wie groß sind die Kristalle im Eutektikum, und was bewirken viele Grenzen zwischen den Phasen?',
  explanation: {
    detailed: 'Die Restschmelze erstarrt auf der Waagrechten auf einmal, mit kurzen Wegen für die Atome: Es entsteht ein sehr feines Gemenge aus Streifen der beiden Phasen. Die vielen Grenzen zwischen den Phasen behindern die Versetzungen, deshalb ist das Eutektikum fester, als die Gerade erwarten ließe.',
    short: 'Feines Gemenge, viele Phasengrenzen: fester als die Gerade.',
  },
  cards: FEST_KARTE,
  ref: FEST,
  resultFigure: 'wk-rm:ab-eutektisch-1',
})

const RM_AUSSAGEN = multiAt(2)({
  id: 'wk-hb-rm-aussagen',
  no: 218,
  fact: 'hb-rm-aussagen',
  part: 'festigkeit',
  title: 'Festigkeit und Diagramm',
  prompt: T`Langsam abgekühlte Legierungen eines eutektischen Systems mit Randlöslichkeit: Welche Aussagen zu $R_m$ über der Zusammensetzung stimmen? Wähle alle richtigen Aussagen.`,
  correct: [T`In einem Randfeld steigt $R_m$ mit dem gelösten Anteil.`, T`Im Feld $\alpha + \beta$ liegt $R_m$ etwa auf einer Geraden.`, 'Das Eutektikum liegt über dieser Geraden.'],
  wrong: [
    { id: 'f1', text: T`Beim Eutektikum hat $R_m$ ein Minimum, weil es am tiefsten schmilzt.`, misconception: 'wk-mis-hb-rm-schmelz' },
    { id: 'f2', text: T`Gelöste Fremdatome senken $R_m$ in den Randfeldern.`, misconception: 'wk-mis-hb-rm-weicher' },
    { id: 'f3', text: T`Im Feld $\alpha + \beta$ bleibt $R_m$ überall gleich.`, misconception: 'wk-mis-hb-rm-anteile' },
    { id: 'f4', text: 'Keine Legierung ist fester als das festere der beiden Metalle.', misconception: 'wk-mis-hb-rm-zwischen' },
  ],
  hint: 'Lies die Felder am unteren Rand ab: zwei Randfelder mit Mischkristallen, dazwischen zwei feste Phasen und das Eutektikum.',
  explanation: {
    detailed: T`In den Randfeldern liegt ein Mischkristall: $R_m$ steigt mit dem gelösten Anteil (Mischkristallverfestigung). Im Feld $\alpha + \beta$ ändern sich nur die Anteile zweier Phasen, $R_m$ liegt etwa auf einer Geraden; das feine Eutektikum liegt darüber.`,
    short: 'Randfelder steigen, dazwischen eine Gerade, das Eutektikum darüber.',
  },
  cards: FEST_KARTE,
  ref: FEST,
  resultFigure: 'wk-rm:ab-rand-1',
})

const RM_KURVE_LINSE = single({
  id: 'wk-hb-rm-kurve-linse',
  no: 316,
  level: 3,
  fact: 'hb-rm-kurve-linse',
  part: 'festigkeit',
  title: 'Vom Verlauf zum Diagramm',
  prompt: T`Das Bild zeigt $R_m$ langsam abgekühlter Legierungen eines Systems A–B über der Zusammensetzung (schematisch): ein glatter Bogen, der von beiden reinen Metallen aus ansteigt. Welches Zustandsdiagramm passt?`,
  correct: { id: 'r', text: 'Vollständig löslich im Festen (Linse), also überall ein Mischkristall' },
  wrong: [
    { id: 'f1', text: 'Eutektisch mit Randlöslichkeit, der Höchstwert ist das Eutektikum', misconception: 'wk-mis-hb-rm-wie-mk', why: { detailed: 'Mit einem Eutektikum lägen zwei feste Phasen nebeneinander: Dort verliefe $R_m$ auf Geraden, und beim Eutektikum gäbe es eine Spitze. Passt ein glatter Bogen dazu?', short: 'Ein Eutektikum gäbe eine Spitze zwischen Geraden.' } },
    { id: 'f2', text: 'Eutektisch, fest unlöslich: Kristalle von A und B liegen nebeneinander', misconception: 'wk-mis-hb-rm-wie-mk', why: { detailed: 'Kristalle von A und B nebeneinander mischen ihre Festigkeit etwa wie ihre Anteile: Geraden, beim Eutektikum eine Spitze. Woher käme dann ein glatter Bogen ab beiden reinen Metallen?', short: 'Kristalle nebeneinander mischen sich wie ihre Anteile.' } },
    { id: 'f3', text: 'Vollständig unmischbar, A und B bleiben auch in der Schmelze getrennt', misconception: 'wk-mis-hb-rm-wie-mk', why: { detailed: 'Mischen sich A und B nicht, liegen unten nur reine Kristalle von A und B nebeneinander, ohne gelöste Fremdatome. Was sollte dann von beiden Seiten aus verfestigen?', short: 'Ohne gelöste Atome keine Verfestigung von beiden Seiten.' } },
    { id: 'f4', text: 'Peritektisch, der Höchstwert liegt genau am peritektischen Punkt', misconception: 'wk-mis-hb-rm-spitze', why: { detailed: 'Beim Peritektikum gibt es unten zwei Randfelder und dazwischen ein Feld mit zwei festen Phasen. Dort verliefe $R_m$ auf einer Geraden, mit Knicken an den Grenzen. Passt ein glatter Bogen dazu?', short: 'Zwei feste Phasen gäben eine Gerade mit Knicken.' } },
  ],
  hint: 'Welche Verläufe gehören zu einem Mischkristall, welche zu zwei festen Phasen nebeneinander?',
  explanation: {
    detailed: T`Ein glatter Bogen, der von beiden reinen Metallen aus steigt, heißt: Jedes Metall verfestigt das andere, über die ganze Breite. Das geht nur, wenn sich die Stoffe in jedem Verhältnis lösen (überall ein Mischkristall, Linse). Mit zwei festen Phasen läge $R_m$ auf Geraden, ein Eutektikum gäbe eine Spitze.`,
    short: 'Bogen von beiden Seiten: überall Mischkristall, also eine Linse.',
  },
  cards: FEST_KARTE,
  ref: FEST,
  figure: 'wk-rm:ab-linse-2,leer,nur',
  resultFigure: 'wk-rm:ab-linse-2',
})

const RM_KURVE_EUT = multiAt(3)({
  id: 'wk-hb-rm-kurve-eut',
  no: 317,
  fact: 'hb-rm-kurve-eut',
  part: 'festigkeit',
  title: 'Spitze im Verlauf',
  prompt: T`Das Bild zeigt $R_m$ langsam abgekühlter Legierungen eines Systems A–B (schematisch): von beiden reinen Metallen aus gerade Stücke bis zu einer Spitze bei $${CE_2}\,\%$ B. Welche Aussagen über das System stimmen? Wähle alle richtigen Aussagen.`,
  correct: ['Das System ist eutektisch.', T`Die eutektische Zusammensetzung ist $c_E = ${CE_2}\,\%$ B.`, 'A und B lösen sich im Festen kaum oder gar nicht.'],
  wrong: [
    { id: 'f1', text: 'A und B lösen sich im Festen in jedem Verhältnis.', misconception: 'wk-mis-hb-rm-wie-mk', why: { detailed: 'Ein Mischkristall verfestigt sich von beiden reinen Metallen aus gleich zu Beginn steil und ergibt einen glatten Bogen. Gerade Stücke ab den reinen Metallen passen zu etwas anderem.', short: 'Ein Mischkristall gäbe einen glatten Bogen.' } },
    { id: 'f2', text: T`Bis $${CE_2}\,\%$ B liegt ein Mischkristall vor.`, misconception: 'wk-mis-hb-rm-spitze' },
    { id: 'f3', text: 'Beim Eutektikum ist die Festigkeit am kleinsten.', misconception: 'wk-mis-hb-rm-schmelz' },
    { id: 'f4', text: 'Die geraden Stücke zeigen eine Mischkristallverfestigung.', misconception: 'wk-mis-hb-rm-wie-mk', why: { detailed: 'Gerade Stücke heißen: Die Festigkeit mischt sich wie die Anteile zweier fester Phasen. Ein Mischkristall verfestigt sich dagegen schon mit den ersten gelösten Atomen deutlich, das gibt einen Bogen.', short: 'Gerade Stücke: zwei Phasen, die sich mischen.' } },
  ],
  hint: 'Was zeigen gerade Stücke ab den reinen Metallen, und was die Spitze?',
  explanation: {
    detailed: T`Gerade Stücke ab den reinen Metallen heißen: Unten liegen überall zwei feste Phasen nebeneinander, ohne Randfelder mit Mischkristall; A und B lösen sich im Festen kaum. Die Spitze ist das feine Eutektikum, also liegt $c_E$ bei $${CE_2}\,\%$ B.`,
    short: T`Geraden: zwei feste Phasen; Spitze: Eutektikum bei $${CE_2}\,\%$ B.`,
  },
  cards: FEST_KARTE,
  ref: FEST,
  figure: 'wk-rm:ab-eutektisch-2,leer,nur',
  resultFigure: 'wk-rm:ab-eutektisch-2',
})

const RM_RANDFELDER = multiAt(3)({
  id: 'wk-hb-rm-randfelder',
  no: 318,
  fact: 'hb-rm-randfelder',
  part: 'festigkeit',
  title: 'Festigkeit in den Randfeldern',
  prompt: T`Eutektisches System mit Randlöslichkeit, langsam abgekühlt. Welche Aussagen über $R_m$ in den Randfeldern stimmen? Wähle alle richtigen Aussagen.`,
  correct: [T`Im Randfeld α steigt $R_m$ mit dem Gehalt an B.`, T`Im Randfeld β steigt $R_m$, je mehr A gelöst ist.`, T`Im Randfeld β sinkt $R_m$, wenn mehr B dazukommt.`],
  wrong: [
    { id: 'f1', text: T`Im Randfeld β steigt $R_m$ mit dem Gehalt an B.`, misconception: 'wk-mis-hb-rm-geloest' },
    { id: 'f2', text: T`In beiden Randfeldern sinkt $R_m$ mit dem gelösten Anteil.`, misconception: 'wk-mis-hb-rm-weicher' },
    { id: 'f3', text: T`In den Randfeldern ist $R_m$ so groß wie beim reinen Metall.`, misconception: 'wk-mis-hb-rm-ohne' },
    { id: 'f4', text: T`Im Randfeld α liegen die B-Atome als eigene Phase neben α.`, misconception: 'wk-mis-hb-rm-phase' },
  ],
  hint: 'Welcher Stoff ist im α-Mischkristall gelöst, welcher im β-Mischkristall?',
  explanation: {
    detailed: T`Im α-Mischkristall ist B gelöst, als Fremdatome im Gitter von α: Mehr B heißt mehr Verfestigung. Im β-Mischkristall ist A gelöst: $R_m$ steigt, je mehr A darin steckt, und sinkt deshalb, wenn mehr B dazukommt.`,
    short: 'Gelöst ist B in α und A in β; mehr Gelöstes, mehr Festigkeit.',
  },
  cards: FEST_KARTE,
  ref: FEST,
  resultFigure: 'wk-rm:ab-rand-3',
})

export const HEBEL_BANK: QuestionBank = {
  course: 'wk-hebelgesetz',
  questions: [
    WOZU,
    ARME,
    KREUZ,
    NAHE,
    EINPHASIG,
    EUTEKTIKUM_WAS,
    PROBE,
    AUF_LINIE,
    VERHAELTNIS,
    WAAGRECHTE,
    PROZENT_A,
    UNTER_GEFUEGE,
    PHASE_ODER_GEFUEGE,
    GENAU_EUTEKTISCH,
    CE_ENDE,
    ABLESEN,
    MASSE,
    KRISTALLE_WACHSEN,
    KONODE_WAAGRECHT,
    SUMME,
    BEGRIFFE,
    GEFUEGE_BEGRIFFE,
    WEG_ORDNEN,
    SENKRECHTE,
    MEHR_PRIMAER,
    INTERVALL,
    ENDE,
    ZWEI_HEBEL,
    RANDFELD,
    AUSSCHEIDUNG,
    WEG_ZUORDNEN,
    AT_WAS,
    AT_SCHWER,
    HEBEL_ORDNEN,
    ENDEN_UNTEN,
    PHASEN_IM_EUTEKTIKUM,
    WEG_UEBER,
    RANDFELD_ANTEIL,
    AT_FORMEL,
    AT_ORDNEN,
    MASSE_B,
    ZWEI_LEGIERUNGEN,
    LETZTE_SCHMELZE,
    GEFUEGE_ZUORDNEN,
    MASSEN_PROBE,
    RM_MISCHKRISTALL,
    RM_LINSE,
    RM_FOLGEN,
    RM_ZWEIPHASIG,
    RM_WARUM_E,
    RM_AUSSAGEN,
    RM_KURVE_LINSE,
    RM_KURVE_EUT,
    RM_RANDFELDER,
  ],
  retired: [],
}
