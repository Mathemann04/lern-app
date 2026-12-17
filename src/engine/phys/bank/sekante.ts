import type { MultiChoice, Question, QuestionLevel, SingleChoice } from '../../quiz/types.ts'

// Wissensfragen zum Baustein „Sekante und Tangente“ der Tätigkeit „Diagramme“ (M10 Schritt 4a-2, Id „sekante-tangente“, Nummern
// Stufe · 100 + 11 bis 14). In eigenen Worten nach docs/PHYSIK.md („Bewegungen geradeaus“): Steigung der Sekante = mittlerer Wert über
// eine Zeitspanne, Steigung der Tangente = Wert in einem Moment; rückt Q an P heran, wird die Sekante zur Tangente; die Tangente ist nicht
// irgendeine Gerade durch den Punkt und nicht die Gerade zum Nullpunkt; gleichmäßig beschleunigt liegt der mittlere Wert in der Mitte der
// Zeitspanne, aus dem Stand ist der Wert am Ende das Doppelte. Die Fragen stehen in DIAGRAMME_BANK (diagramme.ts). Nummern nie neu
// vergeben.

const T = String.raw

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })
const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })

const PART = 'sekante-tangente'
const CARD = {
  sekante: 'phys-dia-sekante',
  tangente: 'phys-dia-tangente',
  vergleich: 'phys-dia-sekante-tangente',
  gleich: 'phys-dia-gleichmaessig',
} as const

// ---------------------------------------------------------------- Grundlagen

const SEKANTE = single({
  id: 'ph-d-sekante',
  no: 111,
  level: 1,
  fact: 'secant-is-mean',
  part: PART,
  title: 'Steigung der Sekante',
  prompt: T`Im $x$-$t$-Diagramm verbindet eine Sekante die Punkte der Kurve bei $t_1$ und $t_2$. Was gibt ihre Steigung an?`,
  correct: { id: 'r', text: T`Die mittlere Geschwindigkeit zwischen $t_1$ und $t_2$.` },
  wrong: [
    { id: 'f1', text: T`Die Geschwindigkeit genau im Moment $t_2$.`, misconception: 'phys-mis-sek-sekante-ende', why: { detailed: 'Durch wie viele Punkte der Kurve geht die Sekante? Gehört ihre Steigung dann zu einem einzigen Moment oder zu einer Zeitspanne?', short: 'Durch wie viele Punkte geht sie?' } },
    { id: 'f2', text: T`Die Beschleunigung zwischen $t_1$ und $t_2$.`, misconception: 'phys-mis-dia-steigung-xt-a', why: { detailed: T`Welche Größe ist „Änderung des Orts durch Zeitspanne“? Was steht an der senkrechten Achse?`, short: 'Was steht an der senkrechten Achse?' } },
  ],
  hint: 'Eine Sekante schneidet die Kurve in zwei Punkten.',
  explanation: {
    detailed: T`Die Steigung der Sekante ist $\frac{x_2 - x_1}{t_2 - t_1}$: Verschiebung durch Zeitspanne, also die mittlere Geschwindigkeit $\bar v$ zwischen den beiden Zeitpunkten. Wie schnell der Körper in einem einzelnen Moment ist, zeigt erst die Tangente.`,
    short: 'Die mittlere Geschwindigkeit.',
  },
  cards: [CARD.sekante],
})

const TANGENTE = single({
  id: 'ph-d-tangente',
  no: 112,
  level: 1,
  fact: 'tangent-is-instant',
  part: PART,
  title: 'Geschwindigkeit in einem Moment',
  prompt: T`Ein Auto fährt an, sein $x$-$t$-Diagramm ist gekrümmt. Wie liest man ab, wie schnell es genau bei $t = 4\,\mathrm{s}$ ist?`,
  correct: { id: 'r', text: T`Die Tangente bei $t = 4\,\mathrm{s}$ anlegen und ihre Steigung bestimmen.` },
  wrong: [
    { id: 'f1', text: T`Den Ort bei $t = 4\,\mathrm{s}$ durch $4\,\mathrm{s}$ teilen.`, misconception: 'phys-mis-sek-ort-durch-zeit', why: { detailed: T`Über welche Zeitspanne mittelt $\frac{x}{t}$? Ist das der Wert in einem einzigen Moment?`, short: T`Über welche Zeitspanne mittelt $\frac{x}{t}$?` } },
    { id: 'f2', text: T`Vom Startpunkt zum Punkt bei $t = 4\,\mathrm{s}$ eine Gerade ziehen.`, misconception: 'phys-mis-sek-tangente-mittel', why: { detailed: 'Durch wie viele Punkte der Kurve geht diese Gerade? Gibt sie den Wert in einem Moment oder ein Mittel über die Zeit seit dem Start?', short: 'Durch wie viele Punkte geht diese Gerade?' } },
  ],
  hint: 'Gesucht ist der Wert in einem einzigen Moment.',
  explanation: {
    detailed: T`Die momentane Geschwindigkeit ist die Steigung der Tangente: Sie berührt die Kurve bei $t = 4\,\mathrm{s}$ und hat dort dieselbe Steigung. Man liest zwei Punkte auf der Tangente ab und rechnet „hoch durch quer“. Eine Gerade vom Startpunkt gibt nur die mittlere Geschwindigkeit seit dem Start (startet das Auto bei $x = 0$, ist das $\frac{x}{t}$); beim Anfahren ist sie kleiner.`,
    short: T`Steigung der Tangente bei $t = 4\,\mathrm{s}$.`,
  },
  cards: [CARD.tangente],
})

const FLACHER = multiAt(1)({
  id: 'ph-d-flacher',
  no: 113,
  fact: 'flatter-is-slower',
  part: PART,
  title: 'Kurve wird flacher',
  prompt: T`Im $x$-$t$-Diagramm einer Radfahrerin steigt die Kurve die ganze Zeit, wird aber immer flacher. Welche Aussagen stimmen?`,
  correct: ['Sie fährt die ganze Zeit vorwärts.', 'Sie wird immer langsamer.', 'Die Tangente wird von Moment zu Moment flacher.'],
  wrong: [
    { id: 'f1', text: 'Sie wird immer schneller, weil die Kurve weiter steigt.', misconception: 'phys-mis-sek-steigt-schneller', why: { detailed: 'Was zeigt die Steigung der Kurve? Wird sie hier größer oder kleiner?', short: 'Wird die Steigung größer oder kleiner?' } },
    { id: 'f2', text: 'Wo die Kurve am höchsten liegt, ist die Radfahrerin am schnellsten.', misconception: 'phys-mis-dia-hoch-schnell', why: { detailed: T`Was bedeutet die Höhe der Kurve im $x$-$t$-Diagramm? Wie steil ist die Kurve dort, wo sie am höchsten liegt?`, short: 'Was bedeutet die Höhe?' } },
  ],
  hint: 'Die Steigung der Tangente ist die Geschwindigkeit.',
  explanation: {
    detailed: T`Solange die Kurve steigt, ist $v > 0$: Sie fährt vorwärts. Wie schnell, zeigt die Steigung der Tangente. Sie wird immer kleiner, also wird die Radfahrerin langsamer, obwohl der Ort weiter wächst. Am höchsten Punkt ist die Kurve hier am flachsten.`,
    short: 'Vorwärts, aber immer langsamer.',
  },
  cards: [CARD.tangente],
})

const VT_TANGENTE = single({
  id: 'ph-d-vt-tangente',
  no: 114,
  level: 1,
  fact: 'vt-tangent-is-a',
  part: PART,
  title: T`Tangente im $v$-$t$-Diagramm`,
  prompt: T`Im $v$-$t$-Diagramm ist die Kurve gekrümmt. Was gibt die Steigung der Tangente bei $t_1$ an?`,
  correct: { id: 'r', text: T`Die Beschleunigung im Moment $t_1$.` },
  wrong: [
    { id: 'f1', text: T`Die Geschwindigkeit im Moment $t_1$.`, misconception: 'phys-mis-dia-steil-schnell', why: { detailed: T`Wo liest man im $v$-$t$-Diagramm die Geschwindigkeit ab: an der Höhe oder an der Steigung?`, short: 'Höhe oder Steigung?' } },
    { id: 'f2', text: T`Die mittlere Beschleunigung vom Start bis $t_1$.`, misconception: 'phys-mis-sek-tangente-mittel', why: { detailed: 'Wie viele Punkte der Kurve gehören zur Tangente? Gehört ihre Steigung zu einer Zeitspanne oder zu einem Moment?', short: 'Zeitspanne oder Moment?' } },
  ],
  hint: T`Im $v$-$t$-Diagramm ist die Steigung „Änderung von $v$ durch Zeit“.`,
  explanation: {
    detailed: T`Die Steigung im $v$-$t$-Diagramm ist $\frac{\Delta v}{\Delta t}$, also eine Beschleunigung. Die Tangente gibt sie für den einen Moment $t_1$, in dem sie die Kurve berührt. Die Geschwindigkeit selbst ist die Höhe der Kurve, ein Mittel über die Zeit die Steigung einer Sekante.`,
    short: T`Die Beschleunigung bei $t_1$.`,
  },
  cards: [CARD.tangente],
})

// ---------------------------------------------------------------- Vertiefung

const GRENZWERT = single({
  id: 'ph-d-grenzwert',
  no: 211,
  level: 2,
  fact: 'secant-to-tangent',
  part: PART,
  title: 'Sekante wird zur Tangente',
  prompt: T`Im $x$-$t$-Diagramm bleibt der Punkt $P$ fest, der Punkt $Q$ rückt auf der Kurve immer näher an $P$ heran. Was passiert mit der Steigung der Sekante $PQ$?`,
  correct: { id: 'r', text: T`Sie nähert sich der Steigung der Tangente in $P$.` },
  wrong: [
    { id: 'f1', text: T`Sie geht gegen $0$, weil $\Delta x$ und $\Delta t$ gegen $0$ gehen.`, misconception: 'phys-mis-sek-grenzwert-null', why: { detailed: T`Wird ein Bruch klein, wenn Zähler und Nenner zugleich kleiner werden? Wie sieht die Gerade aus, wenn $Q$ schon ganz nah bei $P$ liegt?`, short: 'Was passiert mit einem Bruch, wenn beide Teile schrumpfen?' } },
    { id: 'f2', text: T`Sie nähert sich der mittleren Geschwindigkeit vom Start bis $P$.`, misconception: 'phys-mis-sek-tangente-mittel', why: { detailed: T`Welche Zeitspanne überdeckt die Sekante $PQ$, wenn $Q$ bei $P$ ankommt? Spielt der Start dann noch eine Rolle?`, short: 'Welche Zeitspanne bleibt übrig?' } },
  ],
  hint: T`Die Zeitspanne zwischen $P$ und $Q$ wird immer kürzer.`,
  explanation: {
    detailed: T`Die Steigung der Sekante ist die mittlere Geschwindigkeit zwischen $P$ und $Q$. Rückt $Q$ heran, wird die Zeitspanne immer kürzer, die Sekante dreht sich und schmiegt sich an die Kurve: Sie wird zur Tangente in $P$. $\Delta x$ und $\Delta t$ werden dabei zusammen klein, ihr Verhältnis bleibt die Geschwindigkeit in $P$.`,
    short: T`Gegen die Steigung der Tangente in $P$.`,
  },
  cards: [CARD.vergleich],
})

const WELCHE = multiAt(2)({
  id: 'ph-d-welche-tangente',
  no: 212,
  fact: 'which-line-is-tangent',
  part: PART,
  title: 'Welche Gerade ist die Tangente?',
  prompt: T`Durch den Punkt $P$ einer gekrümmten Kurve im $x$-$t$-Diagramm gehen mehrere Geraden. Welche Aussagen über die Tangente in $P$ stimmen?`,
  correct: [T`Sie berührt die Kurve in $P$.`, T`Sie hat in $P$ dieselbe Steigung wie die Kurve.`, T`Ihre Steigung ist die Geschwindigkeit in $P$.`],
  wrong: [
    { id: 'f1', text: T`Jede Gerade durch $P$ ist dort eine Tangente.`, misconception: 'phys-mis-sek-tangente-beliebig', why: { detailed: T`Haben alle Geraden durch $P$ dieselbe Steigung? Welche davon passt sich der Kurve in $P$ an?`, short: 'Haben alle dieselbe Steigung?' } },
    { id: 'f2', text: T`Sie verbindet $P$ mit dem Nullpunkt des Diagramms.`, misconception: 'phys-mis-sek-ort-durch-zeit', why: { detailed: T`Hängt die Steigung einer Geraden vom Nullpunkt zu $P$ davon ab, wie die Kurve in $P$ verläuft? Durch wie viele Punkte geht sie?`, short: 'Durch wie viele Punkte geht sie?' } },
  ],
  hint: 'Die Tangente schmiegt sich an die Kurve an.',
  explanation: {
    detailed: T`Durch $P$ gehen viele Geraden, aber nur eine hat dort dieselbe Steigung wie die Kurve: die Tangente. Sie berührt die Kurve in $P$. Ihre Steigung ist die momentane Geschwindigkeit. Eine Gerade zum Nullpunkt hängt nicht davon ab, wie die Kurve in $P$ verläuft.`,
    short: T`Berührt, gleiche Steigung, Geschwindigkeit in $P$.`,
  },
  cards: [CARD.vergleich, CARD.tangente],
})

const HOECHSTER = single({
  id: 'ph-d-hoechster-punkt',
  no: 213,
  level: 2,
  fact: 'top-tangent-flat',
  part: PART,
  title: 'Am höchsten Punkt',
  prompt: T`Eine Kugel rollt eine Rampe hinauf, wird langsamer und rollt wieder herunter. Ihr $x$-$t$-Diagramm hat einen höchsten Punkt. Wie schnell ist sie dort?`,
  correct: { id: 'r', text: T`Gar nicht: Die Tangente ist dort waagerecht, $v = 0$.` },
  wrong: [
    { id: 'f1', text: 'Am schnellsten, weil die Kurve dort am höchsten ist.', misconception: 'phys-mis-dia-hoch-schnell', why: { detailed: T`Was bedeutet die Höhe der Kurve im $x$-$t$-Diagramm? Wie steil ist die Kurve am höchsten Punkt?`, short: 'Wie steil ist sie dort?' } },
    { id: 'f2', text: 'So schnell wie der Ort dort geteilt durch die Zeit bis dahin.', misconception: 'phys-mis-sek-ort-durch-zeit', why: { detailed: T`Über welche Zeitspanne mittelt $\frac{x}{t}$? Ist das der Wert genau im höchsten Punkt?`, short: T`Über welche Zeitspanne mittelt $\frac{x}{t}$?` } },
  ],
  hint: 'Wie liegt die Tangente am höchsten Punkt einer Kurve?',
  explanation: {
    detailed: T`Am höchsten Punkt hört die Kurve auf zu steigen und beginnt zu fallen. Die Tangente ist dort waagerecht, ihre Steigung ist $0$: Die Kugel steht einen Moment still und kehrt um. Vorher ist $v > 0$, danach $v < 0$.`,
    short: T`Waagerechte Tangente: $v = 0$, Umkehr.`,
  },
  cards: [CARD.tangente],
})

const ANFAHREN = multiAt(2)({
  id: 'ph-d-anfahren-mittel',
  no: 214,
  fact: 'concave-mean-above',
  part: PART,
  title: 'Mittlere Geschwindigkeit beim Anfahren',
  prompt: T`Ein Auto fährt an: Im $v$-$t$-Diagramm steigt $v$ in $10\,\mathrm{s}$ von $0$ auf $20\,\mathrm{m/s}$, erst steil, dann immer flacher. Welche Aussagen stimmen?`,
  correct: [T`Die mittlere Geschwindigkeit ist größer als $10\,\mathrm{m/s}$.`, 'Die Beschleunigung wird mit der Zeit kleiner.', T`Die mittlere Beschleunigung ist $2\,\mathrm{m/s^2}$.`],
  wrong: [
    { id: 'f1', text: T`Die mittlere Geschwindigkeit ist genau $10\,\mathrm{m/s}$, das Mittel aus $0$ und $20\,\mathrm{m/s}$.`, misconception: 'phys-mis-sek-mittel-zwei-werte', why: { detailed: T`Wann ist das Mittel aus Anfangs- und Endwert richtig? Liegt die Kurve hier auf der Geraden vom Anfang zum Ende, darüber oder darunter?`, short: 'Ist v(t) hier eine Gerade?' } },
    { id: 'f2', text: 'Die Beschleunigung ist in keinem Moment so groß wie die mittlere.', misconception: 'phys-mis-sek-nie-gleich', why: { detailed: 'Wie groß ist die Beschleunigung am Anfang, wie groß am Ende, verglichen mit der mittleren? Kann sie dazwischen eine Stelle überspringen?', short: 'Am Anfang größer, am Ende kleiner?' } },
  ],
  hint: T`Die mittlere Geschwindigkeit ist die Fläche unter $v(t)$ durch die Zeit.`,
  explanation: {
    detailed: T`Die Kurve liegt über der Geraden von $(0 \mid 0)$ nach $(10\,\mathrm{s} \mid 20\,\mathrm{m/s})$. Die Fläche darunter ist also größer als das Dreieck mit $100\,\mathrm{m}$, und $\bar v$ ist größer als $10\,\mathrm{m/s}$. Die Tangente wird flacher, also wird $a$ kleiner. Die Sekante hat die Steigung $\frac{20\,\mathrm{m/s}}{10\,\mathrm{s}} = 2\,\mathrm{m/s^2}$; da $a$ von größer nach kleiner wechselt, ist es irgendwann genau so groß.`,
    short: T`$\bar v > 10\,\mathrm{m/s}$, $a$ sinkt, $\bar a = 2\,\mathrm{m/s^2}$.`,
  },
  cards: [CARD.sekante, CARD.vergleich],
})

// ---------------------------------------------------------------- Klausurniveau

const MITTE = single({
  id: 'ph-d-mitte',
  no: 311,
  level: 3,
  fact: 'uniform-mean-at-middle',
  part: PART,
  title: 'Mittel in der Mitte',
  prompt: T`Ein Körper ist gleichmäßig beschleunigt, sein $x$-$t$-Diagramm ist eine Parabel. Wann ist seine Geschwindigkeit so groß wie die mittlere zwischen $t_1 = 2\,\mathrm{s}$ und $t_2 = 8\,\mathrm{s}$?`,
  correct: { id: 'r', text: T`Bei $t = 5\,\mathrm{s}$, in der Mitte der Zeitspanne.` },
  wrong: [
    { id: 'f1', text: 'In keinem Moment, weil die Kurve gekrümmt ist.', misconception: 'phys-mis-sek-nie-gleich', why: { detailed: 'Ist die Geschwindigkeit am Anfang der Zeitspanne kleiner oder größer als die mittlere, und am Ende? Was folgt daraus für einen Moment dazwischen?', short: 'Am Anfang kleiner, am Ende größer?' } },
    { id: 'f2', text: T`Bei $t = 8\,\mathrm{s}$, am Ende der Zeitspanne.`, misconception: 'phys-mis-sek-sekante-ende', why: { detailed: 'Ist der Körper am Ende einer Zeitspanne, in der er immer schneller wird, so schnell wie im Mittel?', short: 'Ist er am Ende schneller als im Mittel?' } },
  ],
  hint: 'Wo ist die Tangente parallel zur Sekante?',
  explanation: {
    detailed: T`Gleichmäßig beschleunigt heißt: $v(t)$ ist eine Gerade. Dann ist die mittlere Geschwindigkeit das Mittel aus Anfangs- und Endgeschwindigkeit, und diesen Wert hat $v$ genau in der Mitte: bei $\frac{t_1 + t_2}{2} = 5\,\mathrm{s}$. Dort ist die Tangente an die Parabel parallel zur Sekante.`,
    short: T`In der Mitte, bei $t = 5\,\mathrm{s}$.`,
  },
  cards: [CARD.gleich],
})

const SAETTIGUNG = multiAt(3)({
  id: 'ph-d-saettigung',
  no: 312,
  fact: 'mean-value-exists',
  part: PART,
  title: 'Momentan gleich dem Mittel',
  prompt: T`Ein Zug fährt an, seine Beschleunigung nimmt ab: Das $v$-$t$-Diagramm steigt immer flacher. Welche Aussagen über die Zeit von $t = 0$ bis $t = 60\,\mathrm{s}$ stimmen?`,
  correct: [
    'In einem Moment dazwischen ist die Beschleunigung so groß wie die mittlere.',
    T`In diesem Moment ist die Tangente an $v(t)$ parallel zur Sekante.`,
    T`Bei $t = 0$ ist die Beschleunigung größer als die mittlere.`,
  ],
  wrong: [
    { id: 'f1', text: 'Weil die Kurve gekrümmt ist, ist die Beschleunigung nie so groß wie die mittlere.', misconception: 'phys-mis-sek-nie-gleich', why: { detailed: 'Wie steil ist die Kurve am Anfang, wie steil am Ende, verglichen mit der Sekante? Muss die Tangente dazwischen einmal genau so steil sein?', short: 'Steiler am Anfang, flacher am Ende?' } },
    { id: 'f2', text: T`Die mittlere Beschleunigung ist die bei $t = 60\,\mathrm{s}$.`, misconception: 'phys-mis-sek-sekante-ende', why: { detailed: 'Wird die Beschleunigung in dieser Zeit größer oder kleiner? Kann das Mittel dann gleich dem Wert am Ende sein?', short: 'Größer oder kleiner werdend?' } },
  ],
  hint: 'Mittlere Beschleunigung: Steigung der Sekante. Momentane: Steigung der Tangente.',
  explanation: {
    detailed: T`Die mittlere Beschleunigung ist die Steigung der Sekante von $t = 0$ bis $t = 60\,\mathrm{s}$. Am Anfang ist die Kurve steiler als die Sekante, am Ende flacher. Dazwischen gibt es einen Moment, in dem die Tangente genau so steil ist: Dort ist sie parallel zur Sekante, und die Beschleunigung ist so groß wie die mittlere.`,
    short: 'Einmal gleich, dort Tangente parallel zur Sekante.',
  },
  cards: [CARD.vergleich, CARD.gleich],
})

const ENDE = single({
  id: 'ph-d-ende-doppelt',
  no: 313,
  level: 3,
  fact: 'uniform-end-double',
  part: PART,
  title: 'Am Ende aus dem Mittel',
  prompt: T`Ein Radfahrer fährt aus dem Stand gleichmäßig beschleunigt an. In den ersten $10\,\mathrm{s}$ ist seine mittlere Geschwindigkeit $4\,\mathrm{m/s}$. Wie schnell ist er nach $10\,\mathrm{s}$?`,
  correct: { id: 'r', text: T`$8\,\mathrm{m/s}$, doppelt so schnell wie im Mittel.` },
  wrong: [
    { id: 'f1', text: T`$4\,\mathrm{m/s}$, so schnell wie im Mittel.`, misconception: 'phys-mis-sek-sekante-ende', why: { detailed: 'Er wird die ganze Zeit schneller. Kann er am Ende so schnell sein wie im Mittel über die ganze Zeit?', short: 'Kann er am Ende so schnell sein wie im Mittel?' } },
    { id: 'f2', text: T`$2\,\mathrm{m/s}$, halb so schnell wie im Mittel.`, misconception: 'phys-mis-sek-mittel-groesser', why: { detailed: 'Er wird die ganze Zeit schneller. Liegt das Mittel dann über oder unter dem Wert am Ende?', short: 'Über oder unter dem Wert am Ende?' } },
  ],
  hint: T`Gleichmäßig beschleunigt: $\bar v = \frac{v_1 + v_2}{2}$.`,
  explanation: {
    detailed: T`Gleichmäßig beschleunigt ist $v(t)$ eine Gerade, das Mittel ist $\bar v = \frac{0 + v_2}{2}$. Also ist $v_2 = 2\,\bar v = 8\,\mathrm{m/s}$. Im $x$-$t$-Diagramm: Die Tangente am Ende ist doppelt so steil wie die Sekante vom Start.`,
    short: T`$v_2 = 2\,\bar v = 8\,\mathrm{m/s}$.`,
  },
  cards: [CARD.gleich],
})

const ZWEI = multiAt(3)({
  id: 'ph-d-zwei-tangenten',
  no: 314,
  fact: 'two-tangents-acceleration',
  part: PART,
  title: 'Zwei Tangenten',
  prompt: T`Im $x$-$t$-Diagramm eines Autos sind zwei Tangenten eingezeichnet: bei $t_1 = 2\,\mathrm{s}$ mit der Steigung $6\,\mathrm{m/s}$ und bei $t_2 = 6\,\mathrm{s}$ mit der Steigung $14\,\mathrm{m/s}$. Welche Aussagen stimmen?`,
  correct: [
    T`Die mittlere Beschleunigung zwischen $t_1$ und $t_2$ ist $2\,\mathrm{m/s^2}$.`,
    T`Bei $t_2$ ist das Auto schneller als bei $t_1$.`,
    T`Ist die Kurve eine Parabel, fährt es bei $t = 4\,\mathrm{s}$ genau $10\,\mathrm{m/s}$.`,
  ],
  wrong: [
    { id: 'f1', text: 'Die Beschleunigung ist die Steigung der Sekante zwischen den beiden Berührpunkten.', misconception: 'phys-mis-dia-steigung-xt-a', why: { detailed: T`Welche Größe ist die Steigung im $x$-$t$-Diagramm, auch bei einer Sekante? Was braucht man für eine Beschleunigung?`, short: 'Welche Größe ist diese Steigung?' } },
    { id: 'f2', text: T`Bei jeder Form der Kurve fährt es bei $t = 4\,\mathrm{s}$ genau $10\,\mathrm{m/s}$.`, misconception: 'phys-mis-sek-mitte-immer', why: { detailed: 'Warum liegt der Mittelwert bei einer Parabel genau in der Mitte? Gilt das auch, wenn sich die Beschleunigung unterwegs ändert?', short: 'Gilt das auch bei wechselnder Beschleunigung?' } },
  ],
  hint: 'Die Steigungen der Tangenten sind Geschwindigkeiten.',
  explanation: {
    detailed: T`Die Steigungen der Tangenten sind die Geschwindigkeiten $v_1 = 6\,\mathrm{m/s}$ und $v_2 = 14\,\mathrm{m/s}$, also ist das Auto bei $t_2$ schneller. Die mittlere Beschleunigung ist $\frac{v_2 - v_1}{t_2 - t_1} = \frac{8\,\mathrm{m/s}}{4\,\mathrm{s}} = 2\,\mathrm{m/s^2}$. Nur bei einer Parabel wächst $v$ gleichmäßig, dann ist $v$ in der Mitte genau das Mittel aus $6$ und $14\,\mathrm{m/s}$.`,
    short: T`$\bar a = 2\,\mathrm{m/s^2}$; Mitte nur bei der Parabel.`,
  },
  cards: [CARD.gleich, CARD.tangente],
})

export const SEKANTE_QUESTIONS: readonly Question[] = [SEKANTE, TANGENTE, FLACHER, VT_TANGENTE, GRENZWERT, WELCHE, HOECHSTER, ANFAHREN, MITTE, SAETTIGUNG, ENDE, ZWEI]
