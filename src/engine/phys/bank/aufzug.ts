import type { MultiChoice, Question, QuestionLevel, SingleChoice } from '../../quiz/types.ts'

// Wissensfragen zum Baustein „Aufzug und Trägheitskräfte“ der Tätigkeit „Kräfte“ (M10 Schritt 3d-1, Id „aufzug“, Nummern ab 1131:
// Tausender 1, Hunderter = Stufe). In eigenen Worten nach docs/PHYSIK.md („Kräfte“: Aufzug und Trägheitskräfte, Wissensfragen zu
// Axiomen und Bezugssystemen, frei fallender Aufzug): Waage im Aufzug, Fahrtrichtung und Beschleunigung, Masse und Gewicht, freier
// Fall, Trägheitskraft und d'Alembert, Lot im Fahrzeug, Ladung, Gegengewicht. Die Fragen stehen in KRAEFTE_BANK (kraefte.ts). Nummern
// nie neu vergeben.

const T = String.raw

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })
const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })

const AF = 'aufzug'
const CARD = {
  waage: 'phys-aufzug',
  seil: 'phys-aufzug-seil',
  traegheit: 'phys-traegheitskraft',
  lot: 'phys-traegheit-lot',
} as const

// ---------------------------------------------------------------- Grundlagen

const AF_GLEICH = single({
  id: 'ph-k-af-gleich',
  no: 1131,
  level: 1,
  fact: 'lift-constant-speed',
  part: AF,
  title: 'Gleichmäßig nach oben',
  prompt: 'Ein Aufzug fährt mit gleichbleibender Geschwindigkeit nach oben. Was zeigt eine Personenwaage darin, verglichen mit der Anzeige im stehenden Aufzug?',
  correct: { id: 'r', text: 'Dasselbe: Ohne Beschleunigung heben sich Normalkraft und Gewichtskraft auf.' },
  wrong: [
    { id: 'f1', text: 'Mehr, weil der Aufzug die Person dabei nach oben bewegt.', misconception: 'phys-mis-aufzug-gleichfoermig', why: { detailed: 'Ändert sich die Geschwindigkeit, während der Aufzug gleichmäßig fährt? Und was sagt das 1. Axiom dann über die Summe der Kräfte?', short: 'Ändert sich die Geschwindigkeit?' } },
    { id: 'f2', text: 'Mehr, weil eine Bewegung nach oben eine Kraft über der Gewichtskraft braucht.', misconception: 'phys-mis-bewegung-braucht-kraft', why: { detailed: 'Braucht ein Körper, der gleichmäßig weiterfährt, eine resultierende Kraft? Denk an den Puck auf glattem Eis.', short: 'Braucht gleichmäßige Bewegung eine Kraft?' } },
  ],
  hint: 'Die Waage reagiert auf die Beschleunigung, nicht auf die Geschwindigkeit.',
  explanation: {
    detailed: T`Bei gleichbleibender Geschwindigkeit ist $a = 0$, die Summe der Kräfte ist $0$: $F_\mathrm{N} = m\,g$ wie in Ruhe. Erst beim Anfahren und Bremsen ändert sich die Anzeige.`,
    short: 'Dasselbe wie in Ruhe.',
  },
  cards: [CARD.waage],
})

const AF_BREMSEN = single({
  id: 'ph-k-af-bremsen',
  no: 1132,
  level: 1,
  fact: 'lift-braking-down',
  part: AF,
  title: 'Bremsen bei der Fahrt nach unten',
  prompt: 'Ein Aufzug fährt nach unten und bremst vor dem Erdgeschoss. Was zeigt eine Personenwaage darin, solange er bremst?',
  correct: { id: 'r', text: 'Mehr als in Ruhe, weil die Beschleunigung beim Bremsen nach oben zeigt.' },
  wrong: [
    { id: 'f1', text: 'Weniger als in Ruhe, weil der Aufzug ja nach unten fährt.', misconception: 'phys-mis-fahrtrichtung', why: { detailed: 'Wird der Aufzug beim Bremsen schneller oder langsamer? Wohin zeigt dann die Änderung seiner Geschwindigkeit?', short: 'Wohin ändert sich die Geschwindigkeit?' } },
    { id: 'f2', text: 'Dasselbe wie in Ruhe, weil die Normalkraft immer gleich der Gewichtskraft ist.', misconception: 'phys-mis-normal-gleich-gewicht', why: { detailed: 'Heben sich Normalkraft und Gewichtskraft auch dann auf, wenn die Person abgebremst wird?', short: 'Auch beim Abbremsen?' } },
  ],
  hint: 'Bestimme zuerst die Richtung der Beschleunigung.',
  explanation: {
    detailed: T`Der Aufzug wird bei der Fahrt nach unten langsamer: Die Beschleunigung zeigt nach oben. Der Boden muss die Person tragen und abbremsen, $F_\mathrm{N} = m\,(g + a)$: Die Waage zeigt mehr. Wer abwärts fährt und bremst, ist scheinbar schwerer.`,
    short: 'Mehr: Die Beschleunigung zeigt nach oben.',
  },
  cards: [CARD.waage],
})

const AF_BUS = multiAt(1)({
  id: 'ph-k-af-bus',
  no: 1133,
  fact: 'inertial-force-bus',
  part: AF,
  title: 'Fahrgast im anfahrenden Bus',
  prompt: 'Ein Bus fährt an, ein Fahrgast wird gegen die Rückenlehne gedrückt. Was stimmt?',
  correct: [
    'Von der Straße aus betrachtet drückt die Lehne den Fahrgast nach vorn und beschleunigt ihn mit dem Bus.',
    'Im Bus betrachtet wirkt zusätzlich eine Trägheitskraft nach hinten, sodass sich alle Kräfte aufheben.',
    'Die Trägheitskraft ist so groß wie Masse mal Beschleunigung.',
  ],
  wrong: [
    { id: 'f1', text: 'Von der Straße aus betrachtet schiebt eine Kraft den Fahrgast nach hinten.', misconception: 'phys-mis-traegheitskraft-echt', why: { detailed: 'Welcher Körper sollte diese Kraft auf den Fahrgast ausüben? Von außen gesehen wird er doch nach vorn mitgenommen.', short: 'Wer sollte ihn nach hinten schieben?' } },
    { id: 'f2', text: 'Die Trägheitskraft zeigt in Fahrtrichtung, wie die Beschleunigung.', misconception: 'phys-mis-traegheit-richtung', why: { detailed: 'In welche Richtung wird der Fahrgast beim Anfahren gedrückt: nach vorn oder in den Sitz?', short: 'Wohin wird er gedrückt?' } },
  ],
  hint: T`Trägheitskraft: $\vec F_\mathrm{T} = -m\,\vec a$, nur im beschleunigten System.`,
  explanation: {
    detailed: T`Von außen wirkt waagerecht nur die Kraft der Lehne; sie beschleunigt den Fahrgast. Im Bus ruht er; dort kommt die Trägheitskraft $-m\,\vec a$ dazu, nach hinten, und hebt die Kraft der Lehne auf.`,
    short: 'Außen: Lehne beschleunigt. Innen: Trägheitskraft nach hinten.',
  },
  cards: [CARD.traegheit],
})

const AF_MASSE = single({
  id: 'ph-k-af-masse',
  no: 1134,
  level: 1,
  fact: 'lift-mass-unchanged',
  part: AF,
  title: 'Was ändert sich auf der Waage?',
  prompt: 'Im anfahrenden Aufzug zeigt eine Personenwaage 84 kg statt 75 kg. Was hat sich geändert?',
  correct: { id: 'r', text: 'Die Normalkraft: Der Boden muss die Person tragen und zusätzlich beschleunigen.' },
  wrong: [
    { id: 'f1', text: 'Die Masse der Person ist beim Anfahren größer geworden.', misconception: 'phys-mis-aufzug-masse', why: { detailed: 'Kommt beim Anfahren Stoff zur Person hinzu? Was misst eine Waage eigentlich?', short: 'Was misst eine Waage?' } },
    { id: 'f2', text: 'Die Erde zieht die Person beim Anfahren stärker an.', misconception: 'phys-mis-aufzug-gewicht', why: { detailed: 'Wovon hängt die Gewichtskraft ab? Ändert sich daran etwas, wenn der Aufzug losfährt?', short: 'Wovon hängt die Gewichtskraft ab?' } },
  ],
  hint: 'Eine Personenwaage misst die Kraft, mit der sie gedrückt wird.',
  explanation: {
    detailed: T`Masse und Gewichtskraft bleiben gleich. Die Waage misst die Normalkraft und teilt durch $g$. Beim Anfahren nach oben ist $F_\mathrm{N} = m\,(g + a)$ größer als $m\,g$, darum zeigt sie mehr.`,
    short: 'Nur die Normalkraft.',
  },
  cards: [CARD.waage],
})

// ---------------------------------------------------------------- Vertiefung

const AF_FREI = single({
  id: 'ph-k-af-frei',
  no: 1231,
  level: 2,
  fact: 'lift-free-fall',
  part: AF,
  title: 'Die Kabine fällt frei',
  prompt: 'Das Seil einer Kabine reißt, und sie fällt frei (ohne Luftwiderstand, ohne Bremse). Was zeigt eine Personenwaage darin?',
  correct: { id: 'r', text: 'Sie zeigt 0: Person und Waage fallen gleich schnell, die Person drückt nicht mehr auf die Waage.' },
  wrong: [
    { id: 'f1', text: 'Sie zeigt 0, weil im freien Fall keine Gewichtskraft mehr auf die Person wirkt.', misconception: 'phys-mis-aufzug-schwerelos-g', why: { detailed: 'Was lässt die Person denn fallen, wenn nicht die Gewichtskraft?', short: 'Was lässt sie fallen?' } },
    { id: 'f2', text: 'Sie zeigt doppelt so viel, weil die Kabine mit $g$ beschleunigt wird.', misconception: 'phys-mis-aufzug-frei-doppelt', why: { detailed: 'Wohin zeigt die Beschleunigung beim Fallen? Muss der Boden die Person dann stärker oder schwächer tragen?', short: 'Wohin zeigt die Beschleunigung?' } },
  ],
  hint: T`Setze $a = g$ nach unten in $F_\mathrm{N} = m\,(g - a)$ ein.`,
  explanation: {
    detailed: T`Mit $a = g$ nach unten ist $F_\mathrm{N} = m\,(g - g) = 0$. Die Gewichtskraft wirkt weiter, sie beschleunigt die Person genau so wie die Kabine; nichts muss sie tragen. Im fallenden Aufzug hebt die Trägheitskraft $-m\,\vec g$ die Gewichtskraft auf: Man ist schwerelos.`,
    short: '$0$: Die Waage fällt mit.',
  },
  cards: [CARD.waage],
})

const AF_LOT = single({
  id: 'ph-k-af-lot',
  no: 1232,
  level: 2,
  fact: 'pendulum-direction',
  part: AF,
  title: 'Lampe in der Straßenbahn',
  prompt: 'In einer Straßenbahn hängt eine Lampe an einem Kabel von der Decke. Die Bahn fährt an. Wohin schlägt die Lampe aus, in der Bahn betrachtet?',
  correct: { id: 'r', text: 'Nach hinten, gegen die Beschleunigung.' },
  wrong: [
    { id: 'f1', text: 'Nach vorn, in Richtung der Beschleunigung.', misconception: 'phys-mis-lot-vorn', why: { detailed: 'In welche Richtung werden die Fahrgäste beim Anfahren gedrückt?', short: 'Wohin werden die Fahrgäste gedrückt?' } },
    { id: 'f2', text: 'Gar nicht: Das Kabel hängt immer senkrecht.', misconception: 'phys-mis-lot-senkrecht', why: { detailed: 'Die Lampe muss mit der Bahn schneller werden. Welche Kraft kann sie nach vorn ziehen, wenn das Kabel senkrecht hängt?', short: 'Was zieht die Lampe nach vorn?' } },
  ],
  hint: 'Im Fahrzeug wirkt die Trägheitskraft entgegen der Beschleunigung.',
  explanation: {
    detailed: T`In der Bahn wirkt auf die Lampe die Trägheitskraft nach hinten; sie schlägt nach hinten aus, bis $\tan\varphi = \frac{a}{g}$. Von außen gesehen bleibt sie erst zurück, bis das schräge Kabel sie mitzieht.`,
    short: 'Nach hinten.',
  },
  cards: [CARD.lot],
})

const AF_LOT_MASSE = single({
  id: 'ph-k-af-lot-masse',
  no: 1233,
  level: 2,
  fact: 'pendulum-mass',
  part: AF,
  title: 'Leichtes und schweres Lot',
  prompt: 'Im selben anfahrenden Zug hängen zwei Lote nebeneinander, eines mit 50 g, eines mit 500 g. Wie groß sind ihre Ausschläge?',
  correct: { id: 'r', text: 'Gleich groß, weil der Winkel nur von der Beschleunigung abhängt.' },
  wrong: [
    { id: 'f1', text: 'Das schwere schlägt weiter aus, weil es träger ist.', misconception: 'phys-mis-lot-masse', why: { detailed: 'Das schwere Lot ist träger, aber es wird auch stärker nach unten gezogen. Wie ändert sich das Verhältnis der beiden Kräfte?', short: 'Wie ändert sich das Verhältnis?' } },
    { id: 'f2', text: 'Das leichte schlägt weiter aus, weil es leichter mitgerissen wird.', misconception: 'phys-mis-lot-masse', why: { detailed: 'Auf das leichte Lot wirkt eine kleinere Trägheitskraft, aber auch eine kleinere Gewichtskraft. Welches Verhältnis bestimmt den Winkel?', short: 'Welches Verhältnis zählt?' } },
  ],
  hint: T`$\tan\varphi = \frac{m\,a}{m\,g}$.`,
  explanation: {
    detailed: T`Trägheitskraft $m\,a$ und Gewichtskraft $m\,g$ wachsen beide mit der Masse; der Winkel hängt nur von ihrem Verhältnis ab, $\tan\varphi = \frac{a}{g}$. Darum taugt jedes Lot als Beschleunigungsmesser.`,
    short: 'Gleich groß.',
  },
  cards: [CARD.lot],
})

const AF_SYSTEME = multiAt(2)({
  id: 'ph-k-af-systeme',
  no: 1234,
  fact: 'accelerated-frames',
  part: AF,
  title: 'Wo braucht man Trägheitskräfte?',
  prompt: 'In welchen Bezugssystemen muss man mit Trägheitskräften rechnen, wenn man dort das 2. Axiom anwenden will?',
  correct: ['In einem Aufzug, der gerade anfährt.', 'In einem Bus, der vor einer Ampel bremst.', 'In einem Lkw, der aus dem Stand beschleunigt.'],
  wrong: [
    { id: 'f1', text: 'In einem Zug, der mit gleichbleibender Geschwindigkeit geradeaus fährt.', misconception: 'phys-mis-inertialsystem-ruht', why: { detailed: 'Ist ein gleichförmig fahrender Zug beschleunigt? Gilt dort das Trägheitsprinzip?', short: 'Ist der Zug beschleunigt?' } },
    { id: 'f2', text: 'In einem Aufzug, der gleichmäßig nach unten fährt.', misconception: 'phys-mis-aufzug-gleichfoermig', why: { detailed: 'Ändert sich die Geschwindigkeit dieses Aufzugs?', short: 'Ändert sich die Geschwindigkeit?' } },
  ],
  hint: 'Trägheitskräfte gibt es nur in beschleunigten Bezugssystemen.',
  explanation: {
    detailed: 'Ein System, das ruht oder sich gleichförmig geradeaus bewegt, ist ein Inertialsystem: Dort gilt das 2. Axiom ohne Zusatz. Wird das System beschleunigt (Anfahren, Bremsen), braucht man dort die Trägheitskraft.',
    short: 'Nur beschleunigte Systeme.',
  },
  cards: [CARD.traegheit],
})

// ---------------------------------------------------------------- Klausurniveau

const AF_DALEMBERT = single({
  id: 'ph-k-af-dalembert',
  no: 1331,
  level: 3,
  fact: 'dalembert',
  part: AF,
  title: 'd’Alembert',
  prompt: T`Im beschleunigten System rechnet man nach d'Alembert mit der Trägheitskraft $\vec F_\mathrm{T} = -m\,\vec a$. Was stimmt?`,
  correct: { id: 'r', text: 'Mit ihr heben sich alle Kräfte auf; man rechnet wie im Gleichgewicht.' },
  wrong: [
    { id: 'f1', text: 'Sie ist die Gegenkraft nach dem 3. Axiom zur Kraft, die den Körper beschleunigt.', misconception: 'phys-mis-traegheit-gegenkraft', why: { detailed: 'Eine Gegenkraft wirkt auf einen anderen Körper. Auf welchen Körper wirkt die Trägheitskraft, und wer übt sie aus?', short: 'Auf wen wirkt sie, wer übt sie aus?' } },
    { id: 'f2', text: 'Sie wirkt in jedem Bezugssystem, auch von außen betrachtet.', misconception: 'phys-mis-traegheitskraft-echt', why: { detailed: 'Welcher Körper übt sie aus? Gibt es sie, wenn man vom Bahnsteig aus zusieht?', short: 'Wer übt sie aus?' } },
  ],
  hint: 'Trägheitskräfte übt kein anderer Körper aus.',
  explanation: {
    detailed: T`Im beschleunigten System ruht der Körper. Mit der Trägheitskraft ist $\sum \vec F + \vec F_\mathrm{T} = \vec 0$, das ist dieselbe Gleichung wie $\sum \vec F = m\,\vec a$, nur umgestellt. Kein Körper übt sie aus, darum hat sie keine Gegenkraft; von außen betrachtet gibt es sie nicht.`,
    short: 'Alle Kräfte heben sich auf.',
  },
  cards: [CARD.traegheit],
})

const AF_LADUNG = single({
  id: 'ph-k-af-ladung',
  no: 1332,
  level: 3,
  fact: 'cargo-mass',
  part: AF,
  title: 'Zwei Kisten auf dem Lkw',
  prompt: 'Auf der Ladefläche eines Lkw stehen eine leichte und eine schwere Kiste aus demselben Holz. Der Lkw bremst immer stärker. Welche Kiste rutscht zuerst?',
  correct: { id: 'r', text: 'Beide rutschen bei derselben Verzögerung los.' },
  wrong: [
    { id: 'f1', text: 'Die schwere, weil auf sie die größere Trägheitskraft wirkt.', misconception: 'phys-mis-ladung-masse', why: { detailed: 'Auf die schwere Kiste wirkt die größere Trägheitskraft. Was ist aber mit der Haftreibung, die sie festhält?', short: 'Und die Haftreibung?' } },
    { id: 'f2', text: 'Die leichte, weil sie weniger fest auf die Ladefläche drückt.', misconception: 'phys-mis-ladung-masse', why: { detailed: 'Die leichte Kiste drückt schwächer auf und haftet schwächer. Wie groß ist aber die Trägheitskraft auf sie?', short: 'Und die Trägheitskraft?' } },
  ],
  hint: T`Vergleiche $m\,a$ mit $\mu_\mathrm{H}\,m\,g$.`,
  explanation: {
    detailed: T`Eine Kiste rutscht, sobald $m\,a > \mu_\mathrm{H}\,m\,g$, also bei $a > \mu_\mathrm{H}\,g$. Die Masse kürzt sich: Bei gleichem Stoffpaar rutschen beide bei derselben Verzögerung.`,
    short: 'Beide zugleich.',
  },
  cards: [CARD.traegheit],
})

const AF_GEGENGEWICHT = single({
  id: 'ph-k-af-gegengewicht',
  no: 1333,
  level: 3,
  fact: 'counterweight',
  part: AF,
  title: 'Wozu ein Gegengewicht?',
  prompt: 'Ein Aufzug hat ein Gegengewicht am anderen Ende des Seils, etwa so schwer wie die halb beladene Kabine. Was bringt es?',
  correct: { id: 'r', text: 'Es gleicht einen großen Teil der Gewichtskraft aus; der Motor hebt nur den Unterschied und beschleunigt beide Massen.' },
  wrong: [
    { id: 'f1', text: 'Es macht die Kabine leichter, weil es ihre Masse verkleinert.', misconception: 'phys-mis-aufzug-masse', why: { detailed: 'Ändert ein Gewicht am anderen Ende des Seils etwas an der Masse der Kabine selbst?', short: 'Ändert sich ihre Masse?' } },
    { id: 'f2', text: 'Der Motor braucht beim Anfahren gar keine Kraft mehr.', misconception: 'phys-mis-gegengewicht-traegheit', why: { detailed: 'Beim Anfahren müssen Kabine und Gegengewicht schneller werden. Woher kommt die Kraft dafür?', short: 'Wer beschleunigt die Massen?' } },
  ],
  hint: 'Unterscheide die Gewichtskraft (tragen) von der Trägheit (beschleunigen).',
  explanation: {
    detailed: 'Über die Rollen zieht das Gegengewicht die Kabine nach oben und hebt so einen großen Teil ihrer Gewichtskraft auf. Der Motor muss nur noch den Unterschied der beiden Gewichtskräfte heben, der je nach Beladung groß oder klein ist. Beschleunigen muss er aber beide Massen; das Anfahren wird durch das Gegengewicht nicht leichter.',
    short: 'Es trägt mit; den Unterschied heben und beide Massen beschleunigen muss der Motor.',
  },
  cards: [CARD.seil],
})

const AF_SCHWERELOS = multiAt(3)({
  id: 'ph-k-af-schwerelos',
  no: 1334,
  fact: 'lift-zero-reading',
  part: AF,
  title: 'Wann zeigt die Waage 0?',
  prompt: 'Wann zeigt eine Personenwaage in einer Aufzugskabine 0?',
  correct: ['Wenn die Kabine frei fällt.', 'Wenn die Kabine mit der Beschleunigung $g$ nach unten beschleunigt wird.'],
  wrong: [
    { id: 'f1', text: 'Wenn die Kabine sehr schnell nach unten fährt.', misconception: 'phys-mis-aufzug-gleichfoermig', why: { detailed: 'Zählt für die Waage die Geschwindigkeit oder die Beschleunigung?', short: 'Geschwindigkeit oder Beschleunigung?' } },
    { id: 'f2', text: 'Wenn die Erde die Person nicht mehr anzieht.', misconception: 'phys-mis-aufzug-schwerelos-g', why: { detailed: 'Hört die Anziehung der Erde in einem Aufzug je auf? Was müsste dafür geschehen?', short: 'Hört die Anziehung je auf?' } },
  ],
  hint: T`$F_\mathrm{N} = m\,(g - a)$ für die Beschleunigung nach unten.`,
  explanation: {
    detailed: T`Die Waage zeigt $0$, wenn $F_\mathrm{N} = m\,(g - a) = 0$, also bei $a = g$ nach unten: Das ist der freie Fall. Die Gewichtskraft wirkt dann weiter, nur trägt nichts die Person.`,
    short: 'Nur bei $a = g$ nach unten.',
  },
  cards: [CARD.waage],
})

export const AUFZUG_QUESTIONS: readonly Question[] = [AF_GLEICH, AF_BREMSEN, AF_BUS, AF_MASSE, AF_FREI, AF_LOT, AF_LOT_MASSE, AF_SYSTEME, AF_DALEMBERT, AF_LADUNG, AF_GEGENGEWICHT, AF_SCHWERELOS]
