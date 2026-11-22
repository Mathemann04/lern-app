import type { MultiChoice, QuestionBank, QuestionLevel, SingleChoice } from '../../quiz/types.ts'
import { phaseSystemById } from '../phaseDiagram.ts'

// Wissensfragen im Thema „Hebelgesetz und Gefüge“ (M5 Schritt 3a-1: sechs je Stufe, ab 3a-2 fünfzehn). In eigenen Worten
// nach docs/WERKSTOFFKUNDE.md, Kapitel 5 (Schemata 4 bis 6); Regeln in docs/REGELN-WERKSTOFFKUNDE.md. Nummern: Stufe · 100 +
// laufende Nummer, nie neu vergeben, gelöschte kommen in retired. Unterthemen: hebel, phasen, gefuege, massen. Die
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
  ],
  retired: [],
}
