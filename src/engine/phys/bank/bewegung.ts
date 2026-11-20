import type { MatchQuestion, MultiChoice, OrderQuestion, Question, QuestionBank, QuestionLevel, SingleChoice } from '../../quiz/types.ts'

// Wissensfragen der Tätigkeit „Bewegungen“ (M10 Schritt 2a), seit Schritt 2a-1 Baustein „Gleichförmige Bewegung“ (Id
// „gleichfoermig“: gleichbleibende Geschwindigkeit, Vorzeichen auf der Achse, Ortsfunktion, mittlere Geschwindigkeit und
// mittleres Tempo), seit 2a-2 „Beschleunigen und Bremsen“ (Id „beschleunigt“, Nummern ab 21), seit 2a-3 „Freier Fall und senkrechter
// Wurf“ (Id „fall“, Nummern ab 41), seit 2b-1 „Einholen und Treffen“ (Id „einholen“, Nummern ab 61), seit 2b-2 „Bewegung in
// Abschnitten“ (Id „abschnitte“, Nummern ab 81), seit 2b-3 „Bewegungsfunktionen“ (Id „funktionen“, Nummern ab 91). In eigenen Worten nach docs/PHYSIK.md („Bewegungen geradeaus“). Nummern: Stufe · 100 + laufende Nummer;
// gleichförmige Bewegung ab 1. Nie neu vergeben, gelöschte kommen in retired.

const T = String.raw

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })

const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })

const PART = 'gleichfoermig'
const CARD = { gleich: 'phys-gleichfoermig', ort: 'phys-ortsfunktion', mittel: 'phys-mittlere-geschwindigkeit' } as const

// ---------------------------------------------------------------- Grundlagen

const GLEICHFOERMIG = single({
  id: 'ph-b-gleichfoermig',
  no: 101,
  level: 1,
  fact: 'uniform-meaning',
  part: PART,
  title: 'Gleichförmige Bewegung',
  prompt: 'Wann heißt eine Bewegung gleichförmig?',
  correct: { id: 'r', text: 'Wenn die Geschwindigkeit nach Betrag und Richtung gleich bleibt.' },
  wrong: [
    {
      id: 'f1',
      text: 'Wenn die Geschwindigkeit in jeder Sekunde um denselben Betrag zunimmt.',
      misconception: 'phys-mis-gleichfoermig-beschleunigt',
      why: {
        detailed: 'Wächst die Geschwindigkeit in jeder Sekunde um denselben Betrag, heißt die Bewegung gleichmäßig beschleunigt. Das ist eine andere Bewegung mit eigenem Namen.',
        short: 'Das heißt gleichmäßig beschleunigt.',
      },
    },
    {
      id: 'f2',
      text: 'Wenn die Beschleunigung gleich bleibt, ganz gleich, wie groß sie ist.',
      misconception: 'phys-mis-gleichfoermig-beschleunigt',
      why: {
        detailed: 'Eine gleichbleibende Beschleunigung, die nicht $0$ ist, ändert die Geschwindigkeit von Sekunde zu Sekunde. Eine solche Bewegung heißt gleichmäßig beschleunigt.',
        short: 'Das heißt gleichmäßig beschleunigt.',
      },
    },
    { id: 'f3', text: 'Wenn die mittlere Geschwindigkeit vom Start bis zum Ende $0$ ist.', misconception: 'phys-mis-mittel-null-stand' },
    { id: 'f4', text: 'Wenn der Körper genau im Nullpunkt der Achse losfährt.', misconception: 'phys-mis-ursprung-start' },
  ],
  hint: 'Gleichförmig heißt: in jeder gleich langen Zeit gleich weit in dieselbe Richtung.',
  explanation: {
    detailed: T`Bei einer gleichförmigen Bewegung ändert sich die Geschwindigkeit nicht, weder ihr Betrag noch ihre Richtung; die Beschleunigung ist $a = 0$. Dann gilt $s = v \cdot t$, und die $x$-$t$-Kurve ist eine Gerade.`,
    short: 'Die Geschwindigkeit bleibt nach Betrag und Richtung gleich.',
  },
  cards: [CARD.gleich],
})

const ZEICHEN: MatchQuestion = {
  kind: 'match',
  id: 'ph-b-zeichen',
  no: 102,
  level: 1,
  fact: 'motion-symbols',
  part: PART,
  title: 'Zeichen der Bewegung',
  prompt: 'Was bedeutet das Zeichen?',
  pairs: [
    { id: 'a', left: T`$x_0$`, right: 'Startort' },
    { id: 'b', left: T`$x(t)$`, right: 'Ort zur Zeit $t$' },
    { id: 'c', left: T`$\Delta x$`, right: 'Verschiebung' },
    { id: 'd', left: T`$s$`, right: 'Weg' },
    { id: 'e', left: T`$v$`, right: 'Geschwindigkeit' },
    { id: 'f', left: T`$\bar v$`, right: 'mittlere Geschwindigkeit' },
    { id: 'g', left: T`$\Delta t$`, right: 'Zeitspanne' },
  ],
  traps: [
    { pair: 'b', right: 'Weg', misconception: 'phys-mis-ort-weg' },
    {
      pair: 'c',
      right: 'Weg',
      misconception: 'phys-mis-mittel-weg',
      why: {
        detailed: T`$\Delta x$ ist die Änderung des Orts, Ende minus Anfang, mit Vorzeichen. Der Weg zählt jedes Stück der Bahn voll, auch Rückwege; ohne Umkehr sind beide gleich groß.`,
        short: T`$\Delta x$: Ende minus Anfang.`,
      },
    },
  ],
  hint: 'Der Index 0 steht für den Anfang, das Δ für eine Änderung, der Strich über dem v für einen Mittelwert.',
  explanation: {
    detailed: T`$x_0$ ist der Ort am Anfang, $x(t)$ der Ort zu einer Zeit $t$, $\Delta x = x_2 - x_1$ die Verschiebung, $s$ der Weg, $v$ die Geschwindigkeit, $\bar v = \frac{\Delta x}{\Delta t}$ die mittlere Geschwindigkeit und $\Delta t$ eine Zeitspanne.`,
    short: 'Index 0: Anfang, Δ: Änderung, Strich: Mittelwert.',
  },
  cards: [CARD.ort],
}

const VORZEICHEN = single({
  id: 'ph-b-vorzeichen',
  no: 103,
  level: 1,
  fact: 'velocity-sign',
  part: PART,
  title: 'Vorzeichen der Geschwindigkeit',
  prompt: T`Ein Körper hat auf einer Achse die Geschwindigkeit $v = -3\,\mathrm{m/s}$. Was heißt das?`,
  correct: { id: 'r', text: T`Er bewegt sich mit $3\,\mathrm{m/s}$ gegen die Richtung der Achse.` },
  wrong: [
    {
      id: 'f1',
      text: T`Er wird in jeder Sekunde um $3\,\mathrm{m/s}$ langsamer.`,
      misconception: 'phys-mis-negativ-langsamer',
      why: {
        detailed: 'Wie sich die Geschwindigkeit mit der Zeit ändert, sagt die Beschleunigung. Gegeben ist hier nur die Geschwindigkeit selbst, zu einem Zeitpunkt.',
        short: 'Das Ändern sagt die Beschleunigung.',
      },
    },
    {
      id: 'f2',
      text: 'Er bremst gerade und steht gleich still.',
      misconception: 'phys-mis-negativ-langsamer',
      why: {
        detailed: 'Bremsen erkennt man an der Beschleunigung, die gegen die Bewegung zeigt. Über die Beschleunigung sagt die Angabe aber nichts.',
        short: 'Bremsen zeigt die Beschleunigung.',
      },
    },
    { id: 'f3', text: 'Er befindet sich links vom Nullpunkt der Achse, also bei einem negativen Ort.', misconception: 'phys-mis-v-negativ-ort' },
    {
      id: 'f4',
      text: T`Er ist langsamer als ein Körper mit $v = +2\,\mathrm{m/s}$.`,
      misconception: 'phys-mis-negativ-langsamer',
      why: {
        detailed: T`Wie schnell ein Körper ist, sagt der Betrag der Geschwindigkeit: $3\,\mathrm{m/s}$ sind mehr als $2\,\mathrm{m/s}$.`,
        short: 'Fürs Tempo zählt der Betrag.',
      },
    },
  ],
  hint: 'Auf einer Achse hat eine Geschwindigkeit ein Vorzeichen. Was sagt es, was sagt der Betrag?',
  explanation: {
    detailed: T`Das Minus heißt: gegen die Richtung der Achse. Der Betrag $3\,\mathrm{m/s}$ sagt, wie schnell. Wo der Körper ist und ob er schneller oder langsamer wird, sagt $v$ nicht.`,
    short: 'Gegen die Achse, mit 3 m/s.',
  },
  cards: [CARD.ort],
})

const SCHNELLSTE = single({
  id: 'ph-b-schnellste',
  no: 104,
  level: 1,
  fact: 'compare-speeds',
  part: PART,
  title: 'Geschwindigkeiten vergleichen',
  prompt: 'Welche dieser Geschwindigkeiten ist die größte?',
  correct: { id: 'r', text: T`$25\,\mathrm{m/s}$` },
  wrong: [
    { id: 'f1', text: T`$80\,\mathrm{km/h}$`, misconception: 'phys-mis-geschw-zahl' },
    { id: 'f2', text: T`$1{,}2\,\mathrm{km/min}$`, misconception: 'phys-mis-geschw-zahl' },
    { id: 'f3', text: T`$1400\,\mathrm{m/min}$`, misconception: 'phys-mis-geschw-zahl' },
    { id: 'f4', text: T`$85\,\mathrm{km/h}$`, misconception: 'phys-mis-geschw-zahl' },
  ],
  hint: T`Rechne alle in $\mathrm{m/s}$ um: $\mathrm{km/h}$ durch 3,6, $\mathrm{m/min}$ durch 60.`,
  explanation: {
    detailed: T`In $\mathrm{m/s}$: $80\,\mathrm{km/h} \approx 22{,}2$, $85\,\mathrm{km/h} \approx 23{,}6$, $1{,}2\,\mathrm{km/min} = 20$, $1400\,\mathrm{m/min} \approx 23{,}3$; am größten ist $25\,\mathrm{m/s}$, obwohl die Zahl am kleinsten ist.`,
    short: T`$25\,\mathrm{m/s} = 90\,\mathrm{km/h}$.`,
  },
  cards: [CARD.gleich],
})

// ---------------------------------------------------------------- Vertiefung

const ORDNEN: OrderQuestion = {
  kind: 'order',
  id: 'ph-b-ordnen-tempo',
  no: 201,
  level: 2,
  fact: 'order-everyday-speeds',
  part: PART,
  title: 'Wie schnell ist das?',
  prompt: 'Ordne nach der Geschwindigkeit.',
  items: [
    { id: 'schnecke', text: T`Schnecke, $1{,}5\,\mathrm{mm/s}$` },
    { id: 'fussgaenger', text: T`Fußgänger, $5\,\mathrm{km/h}$` },
    { id: 'rad', text: T`Radfahrerin, $6\,\mathrm{m/s}$` },
    { id: 'auto', text: T`Auto, $100\,\mathrm{km/h}$` },
    { id: 'gepard', text: T`Gepard, $30\,\mathrm{m/s}$` },
    { id: 'flugzeug', text: T`Flugzeug, $900\,\mathrm{km/h}$` },
    { id: 'schall', text: T`Schall in Luft, $343\,\mathrm{m/s}$` },
  ],
  first: 'am langsamsten',
  last: 'am schnellsten',
  traps: [
    { kind: 'swap', before: 'gepard', after: 'auto', misconception: 'phys-mis-geschw-zahl' },
    { kind: 'swap', before: 'schall', after: 'flugzeug', misconception: 'phys-mis-geschw-zahl' },
  ],
  hint: T`Rechne alle in $\mathrm{m/s}$ um: $\mathrm{km/h}$ durch 3,6, $\mathrm{mm/s}$ durch 1000.`,
  explanation: {
    detailed: T`In $\mathrm{m/s}$: Schnecke $0{,}0015$, Fußgänger $1{,}39$, Radfahrerin $6$, Auto $27{,}8$, Gepard $30$, Flugzeug $250$, Schall $343$. Ein Gepard ist schneller als ein Auto mit $100\,\mathrm{km/h}$, und der Schall schneller als ein Verkehrsflugzeug, obwohl die Zahlen anders aussehen.`,
    short: 'Erst in dieselbe Einheit umrechnen, dann vergleichen.',
  },
  cards: [CARD.gleich],
}

const HAELFTEN = single({
  id: 'ph-b-mittel-haelften',
  no: 202,
  level: 2,
  fact: 'mean-equal-distances',
  part: PART,
  title: 'Mittlere Geschwindigkeit',
  prompt: T`Ein Auto fährt $60\,\mathrm{km}$ mit $60\,\mathrm{km/h}$ und danach weitere $60\,\mathrm{km}$ mit $120\,\mathrm{km/h}$. Was gilt für seine mittlere Geschwindigkeit?`,
  correct: { id: 'r', text: T`Sie ist kleiner als $90\,\mathrm{km/h}$: Die langsame Hälfte dauert länger.` },
  wrong: [
    { id: 'f1', text: T`Sie ist genau $90\,\mathrm{km/h}$, der Mittelwert der beiden Geschwindigkeiten.`, misconception: 'phys-mis-mittel-arithmetisch' },
    {
      id: 'f2',
      text: T`Sie ist größer als $90\,\mathrm{km/h}$, weil der schnelle Abschnitt mehr zählt.`,
      misconception: 'phys-mis-mittel-arithmetisch',
      why: {
        detailed: 'Jeder Abschnitt zählt so viel, wie er dauert, nicht so viel, wie schnell er ist. Überlege, welcher der beiden gleich langen Abschnitte länger dauert.',
        short: 'Jeder Abschnitt zählt so viel, wie er dauert.',
      },
    },
    { id: 'f3', text: 'Sie lässt sich nur mit der Masse des Autos angeben.', misconception: 'phys-mis-masse-noetig' },
    {
      id: 'f4',
      text: 'Sie lässt sich nur angeben, wenn man die Uhrzeit des Starts kennt.',
      misconception: 'phys-mis-uhrzeit-einsetzen',
      why: {
        detailed: 'Für die mittlere Geschwindigkeit zählen die Zeitspannen der Abschnitte, nicht die Uhrzeiten. Wann das Auto losfährt, ändert daran nichts.',
        short: 'Es zählen Zeitspannen, keine Uhrzeiten.',
      },
    },
  ],
  hint: 'Wie lange dauert jede Hälfte der Strecke? Die mittlere Geschwindigkeit ist Strecke durch Gesamtzeit.',
  explanation: {
    detailed: T`Die erste Hälfte dauert $1\,\mathrm{h}$, die zweite nur $0{,}5\,\mathrm{h}$. Zusammen: $\bar v = \frac{120\,\mathrm{km}}{1{,}5\,\mathrm{h}} = 80\,\mathrm{km/h}$. Weil das Auto länger langsam fährt, liegt der Mittelwert näher an $60\,\mathrm{km/h}$.`,
    short: T`$\bar v = 80\,\mathrm{km/h}$.`,
  },
  cards: [CARD.mittel],
})

const MITTEL_AUSSAGEN = multiAt(2)({
  id: 'ph-b-mittel-aussagen',
  no: 203,
  fact: 'mean-velocity-facts',
  part: PART,
  title: 'Mittlere Geschwindigkeit',
  prompt: 'Welche Aussagen über die mittlere Geschwindigkeit stimmen?',
  correct: [
    'Sie ist die Verschiebung durch die ganze Zeit vom Start bis zum Ende.',
    'Fährt der Körper immer in dieselbe Richtung, macht eine Pause sie kleiner.',
    'Wer am Ende wieder am Start ist, hat im Mittel die Geschwindigkeit $0$.',
    'Dauern alle Abschnitte gleich lange, ist sie der Mittelwert der Geschwindigkeiten.',
  ],
  wrong: [
    { id: 'f1', text: 'Sie ist immer der Mittelwert der Geschwindigkeiten.', misconception: 'phys-mis-mittel-arithmetisch' },
    { id: 'f2', text: 'Pausen zählen nicht mit, weil der Körper dabei steht.', misconception: 'phys-mis-pause-zaehlt-nicht' },
    { id: 'f3', text: 'Sie liegt immer zwischen der kleinsten und der größten Geschwindigkeit.', misconception: 'phys-mis-mittel-zwischen' },
    { id: 'f4', text: 'Sie ist immer der Weg durch die Zeit, auch mit Rückweg.', misconception: 'phys-mis-mittel-weg' },
  ],
  hint: T`$\bar v = \frac{\Delta x}{\Delta t}$: Was gehört zur Verschiebung, was zur Zeit?`,
  explanation: {
    detailed: T`$\bar v = \frac{\Delta x}{\Delta t}$ teilt die Verschiebung durch die ganze Zeit, Pausen eingeschlossen. Darum macht eine Pause sie kleiner, und zurück am Start ist sie $0$. Nur wenn alle Abschnitte gleich lange dauern, zählt jeder gleich viel; dann stimmt der Mittelwert der Geschwindigkeiten.`,
    short: 'Verschiebung durch die ganze Zeit.',
  },
  cards: [CARD.mittel],
})

const NULLPUNKT = single({
  id: 'ph-b-nullpunkt',
  no: 204,
  level: 2,
  fact: 'origin-choice',
  part: PART,
  title: 'Achse festlegen',
  prompt: 'Ein Lkw ist um 9:00 Uhr bei Kilometer 120 und fährt zu größeren Kilometern. Wo darf der Nullpunkt der Achse liegen?',
  correct: { id: 'r', text: 'Überall: Man legt ihn einmal fest und behält ihn dann bei.' },
  wrong: [
    {
      id: 'f1',
      text: 'Nur bei Kilometer 120, weil der Lkw dort startet.',
      misconception: 'phys-mis-ursprung-start',
      why: {
        detailed: 'Der Start ist ein bequemer Nullpunkt, aber die Bewegung hängt nicht davon ab: Verschiebt man den Nullpunkt, bleiben Verschiebung und Geschwindigkeit gleich.',
        short: 'Verschiebung und Geschwindigkeit hängen nicht vom Nullpunkt ab.',
      },
    },
    {
      id: 'f2',
      text: 'Nur bei Kilometer 0, weil dort die Autobahn beginnt.',
      misconception: 'phys-mis-ursprung-start',
      why: {
        detailed: 'Bei Kilometer 0 sind die Angaben schon Orte, das ist bequem. Verschiebt man den Nullpunkt, ändern sich aber weder die Verschiebung noch die Geschwindigkeit.',
        short: 'Verschiebung und Geschwindigkeit hängen nicht vom Nullpunkt ab.',
      },
    },
    {
      id: 'f3',
      text: 'Nur dort, wo der Lkw um Mitternacht war, damit die Uhrzeit passt.',
      misconception: 'phys-mis-uhrzeit-einsetzen',
      why: {
        detailed: 'Der Nullpunkt der Achse ist ein Ort, die Zeit hat ihren eigenen Nullpunkt. Meist zählt man die Zeit ab dem Start, nicht ab Mitternacht.',
        short: 'Ort und Zeit haben eigene Nullpunkte.',
      },
    },
    {
      id: 'f4',
      text: 'Nur am Ziel, damit die Verschiebung positiv herauskommt.',
      misconception: 'phys-mis-ursprung-start',
      why: {
        detailed: 'Ob eine Verschiebung positiv ist, hängt von der Richtung der Achse ab, nicht vom Nullpunkt. Die Verschiebung ist Ende minus Anfang, egal wo der Nullpunkt liegt.',
        short: 'Die Verschiebung hängt nicht vom Nullpunkt ab.',
      },
    },
  ],
  hint: 'Ändert sich etwas an der Fahrt, wenn man den Nullpunkt verschiebt?',
  explanation: {
    detailed: T`Nullpunkt und Richtung der Achse wählt man selbst. Mit Nullpunkt bei Kilometer 0 ist $x(t) = 120\,\mathrm{km} + v\,t$, mit Nullpunkt bei Kilometer 120 einfach $x(t) = v\,t$. Verschiebung und Geschwindigkeit sind in beiden Fällen gleich.`,
    short: 'Frei wählen, dann beibehalten.',
  },
  cards: [CARD.ort],
})

const PAUSE = single({
  id: 'ph-b-pause',
  no: 205,
  level: 2,
  fact: 'mean-with-pause',
  part: PART,
  title: 'Mittlere Geschwindigkeit mit Pause',
  prompt: T`Ein Bus fährt $20\,\mathrm{km}$ in $30\,\mathrm{min}$, hält $10\,\mathrm{min}$ und fährt dann weitere $20\,\mathrm{km}$ in $30\,\mathrm{min}$. Wie groß ist seine mittlere Geschwindigkeit?`,
  correct: { id: 'r', text: T`Etwa $34{,}3\,\mathrm{km/h}$, weil die Pause zur Gesamtzeit gehört.` },
  wrong: [
    { id: 'f1', text: T`Genau $40\,\mathrm{km/h}$, weil der Bus während der Pause nicht fährt.`, misconception: 'phys-mis-pause-zaehlt-nicht' },
    { id: 'f2', text: T`Genau $40\,\mathrm{km/h}$, der Mittelwert der beiden Abschnitte.`, misconception: 'phys-mis-mittel-arithmetisch' },
    {
      id: 'f3',
      text: T`Genau $0\,\mathrm{km/h}$, weil der Bus zwischendurch steht.`,
      misconception: 'phys-mis-mittel-null-stand',
      why: {
        detailed: 'Null wäre die mittlere Geschwindigkeit nur, wenn der Bus am Ende wieder am Start stünde. Er ist aber 40 km weit gekommen; die Pause macht den Mittelwert nur kleiner.',
        short: 'Null nur zurück am Start.',
      },
    },
    {
      id: 'f4',
      text: T`Genau $48\,\mathrm{km/h}$, weil man die Pause von der Fahrzeit abzieht.`,
      misconception: 'phys-mis-pause-zaehlt-nicht',
      why: {
        detailed: 'Die Pause verlängert die Zeit vom Start bis zum Ende; abziehen darf man sie nicht. Teile durch die ganze Zeit, die vergeht.',
        short: 'Die Pause kommt dazu, nicht weg.',
      },
    },
  ],
  hint: 'Wie viel Zeit vergeht vom Start bis zum Ende, alles zusammen?',
  explanation: {
    detailed: T`Gesamtzeit $30 + 10 + 30 = 70\,\mathrm{min} = \frac{7}{6}\,\mathrm{h}$, Strecke $40\,\mathrm{km}$: $\bar v = \frac{40\,\mathrm{km}}{\frac{7}{6}\,\mathrm{h}} \approx 34{,}3\,\mathrm{km/h}$. Ohne die Pause wären es $40\,\mathrm{km/h}$.`,
    short: T`$\bar v \approx 34{,}3\,\mathrm{km/h}$.`,
  },
  cards: [CARD.mittel],
})

const MASSE = single({
  id: 'ph-b-masse',
  no: 206,
  level: 2,
  fact: 'mass-irrelevant',
  part: PART,
  title: 'Spielt die Masse eine Rolle?',
  prompt: T`Ein voll beladener Lkw fährt gleichmäßig mit $80\,\mathrm{km/h}$. Wie lange braucht er für $40\,\mathrm{km}$?`,
  correct: { id: 'r', text: T`$30\,\mathrm{min}$, wie bei einem leeren Lkw mit derselben Geschwindigkeit.` },
  wrong: [
    { id: 'f1', text: T`Länger als $30\,\mathrm{min}$, weil er schwerer ist als ein leerer Lkw.`, misconception: 'phys-mis-masse-noetig' },
    { id: 'f2', text: 'Das lässt sich ohne seine Masse nicht berechnen.', misconception: 'phys-mis-masse-noetig' },
    {
      id: 'f3',
      text: T`$2\,\mathrm{h}$, weil man die Geschwindigkeit durch die Strecke teilt.`,
      misconception: 'phys-mis-proportional-falsch',
      why: {
        detailed: T`Geschwindigkeit durch Strecke hat die Einheit $\frac{\mathrm{km/h}}{\mathrm{km}} = \frac{1}{\mathrm{h}}$, das ist keine Zeit. Prüfe, welche Rechnung eine Zeit ergibt.`,
        short: 'Die Einheit verrät es: keine Zeit.',
      },
    },
    {
      id: 'f4',
      text: T`Kürzer als $30\,\mathrm{min}$, weil ihn seine große Masse in Schwung hält.`,
      misconception: 'phys-mis-masse-noetig',
      why: {
        detailed: 'Bei gleichbleibender Geschwindigkeit ändert der Schwung nichts an der Zeit für eine Strecke. Er wird erst wichtig, wenn sich die Geschwindigkeit ändern soll.',
        short: 'Schwung zählt erst beim Beschleunigen und Bremsen.',
      },
    },
  ],
  hint: T`Welche Größen stehen in $t = \frac{s}{v}$?`,
  explanation: {
    detailed: T`$t = \frac{s}{v} = \frac{40\,\mathrm{km}}{80\,\mathrm{km/h}} = 0{,}5\,\mathrm{h} = 30\,\mathrm{min}$, für einen beladenen wie für einen leeren Lkw. Die Masse steht in keiner Formel der Bewegung; sie kommt erst bei den Kräften dazu.`,
    short: T`$30\,\mathrm{min}$.`,
  },
  cards: [CARD.gleich],
})

// ---------------------------------------------------------------- Klausurniveau

const DOPPELT = single({
  id: 'ph-b-doppelt',
  no: 301,
  level: 3,
  fact: 'double-speed',
  part: PART,
  title: 'Doppelt so schnell',
  prompt: 'Ein Zug fährt eine feste Strecke gleichmäßig. Wie ändert sich die Fahrzeit, wenn er doppelt so schnell fährt?',
  correct: { id: 'r', text: 'Sie halbiert sich, denn bei doppeltem Tempo reicht die halbe Zeit.' },
  wrong: [
    {
      id: 'f1',
      text: 'Sie verdoppelt sich, weil Geschwindigkeit und Zeit zusammen wachsen.',
      misconception: 'phys-mis-proportional-falsch',
      why: {
        detailed: T`Wer schneller fährt, braucht für dieselbe Strecke nicht mehr Zeit. Schreibe $t = \frac{s}{v}$ und prüfe, was ein größeres $v$ mit dem Bruch macht.`,
        short: T`Prüfe mit $t = \frac{s}{v}$.`,
      },
    },
    { id: 'f2', text: 'Sie sinkt auf ein Viertel, weil die Geschwindigkeit im Quadrat zählt.', misconception: 'phys-mis-quadratisch' },
    { id: 'f3', text: 'Das hängt von der Masse ab, ein schwerer Zug braucht länger.', misconception: 'phys-mis-masse-noetig' },
    {
      id: 'f4',
      text: 'Sie halbiert sich nur bei einem Start im Nullpunkt.',
      misconception: 'phys-mis-ursprung-start',
      why: {
        detailed: 'Die Fahrzeit hängt von der Strecke und der Geschwindigkeit ab, nicht davon, wo man den Nullpunkt der Achse hinlegt.',
        short: 'Der Nullpunkt ändert keine Zeit.',
      },
    },
  ],
  hint: T`Schreibe $t = \frac{s}{v}$ und setze für $v$ den doppelten Wert ein.`,
  explanation: {
    detailed: T`$t = \frac{s}{v}$: Mit $2v$ wird $t' = \frac{s}{2v} = \frac{t}{2}$. Zeit und Geschwindigkeit stehen bei fester Strecke im umgekehrten Verhältnis.`,
    short: 'Sie halbiert sich.',
  },
  cards: [CARD.gleich],
})

const HIN_ZURUECK = single({
  id: 'ph-b-hin-zurueck',
  no: 302,
  level: 3,
  fact: 'round-trip-mean',
  part: PART,
  title: 'Hin und zurück',
  prompt: T`Eine Radfahrerin fährt $12\,\mathrm{km}$ mit $24\,\mathrm{km/h}$ zu einem See und auf demselben Weg mit $12\,\mathrm{km/h}$ zurück. Was gilt für die ganze Fahrt?`,
  correct: { id: 'r', text: T`Mittlere Geschwindigkeit $0$, aber mittleres Tempo $16\,\mathrm{km/h}$.` },
  wrong: [
    { id: 'f1', text: T`Mittlere Geschwindigkeit und mittleres Tempo sind beide $18\,\mathrm{km/h}$.`, misconception: 'phys-mis-mittel-arithmetisch' },
    { id: 'f2', text: T`Beide sind $16\,\mathrm{km/h}$, Geschwindigkeit und Tempo.`, misconception: 'phys-mis-mittel-weg' },
    {
      id: 'f3',
      text: T`Mittlere Geschwindigkeit $16\,\mathrm{km/h}$, mittleres Tempo $0$.`,
      misconception: 'phys-mis-mittel-weg',
      why: {
        detailed: 'Die mittlere Geschwindigkeit teilt die Verschiebung durch die Zeit, das mittlere Tempo den Weg. Überlege für beide, wo die Fahrt endet und wie weit sie insgesamt war.',
        short: 'Geschwindigkeit: Verschiebung; Tempo: Weg.',
      },
    },
    {
      id: 'f4',
      text: T`Mittlere Geschwindigkeit $0$, mittleres Tempo $18\,\mathrm{km/h}$.`,
      misconception: 'phys-mis-mittel-arithmetisch',
      why: {
        detailed: 'Auch das mittlere Tempo teilt durch die ganze Zeit: Weg durch Zeit. Der Rückweg dauert doppelt so lange wie der Hinweg und zählt deshalb mehr als der einfache Mittelwert der beiden Geschwindigkeiten.',
        short: 'Auch das Tempo: Weg durch die ganze Zeit.',
      },
    },
  ],
  hint: 'Wo endet die Fahrt? Wie lange dauern Hin- und Rückweg?',
  explanation: {
    detailed: T`Sie endet am Start: Verschiebung $0$, also mittlere Geschwindigkeit $0$. Hin $0{,}5\,\mathrm{h}$, zurück $1\,\mathrm{h}$, Weg $24\,\mathrm{km}$: mittleres Tempo $\frac{24\,\mathrm{km}}{1{,}5\,\mathrm{h}} = 16\,\mathrm{km/h}$.`,
    short: T`$\bar v = 0$, Tempo $16\,\mathrm{km/h}$.`,
  },
  cards: [CARD.mittel],
})

const KILOMETER = multiAt(3)({
  id: 'ph-b-kilometer',
  no: 303,
  fact: 'kilometer-clock',
  part: PART,
  title: 'Kilometer und Uhrzeiten',
  prompt: 'Um 10:00 Uhr ist ein Auto bei Kilometer 50, um 10:30 Uhr bei Kilometer 20; dazwischen fährt es gleichmäßig. Die Achse zeigt zu größeren Kilometern. Welche Aussagen stimmen?',
  correct: [
    T`Die Verschiebung ist $\Delta x = -30\,\mathrm{km}$.`,
    T`Die Geschwindigkeit ist $v = -60\,\mathrm{km/h}$.`,
    T`Mit $t$ ab 10:00 Uhr ist $x(t) = 50\,\mathrm{km} - 60\,\mathrm{\tfrac{km}{h}} \cdot t$.`,
  ],
  wrong: [
    { id: 'f1', text: T`Das Auto wird langsamer, weil $v$ negativ ist.`, misconception: 'phys-mis-negativ-langsamer' },
    { id: 'f2', text: T`Für 10:30 Uhr setzt man $t = 10{,}5\,\mathrm{h}$ in die Ortsfunktion ein.`, misconception: 'phys-mis-uhrzeit-einsetzen' },
    { id: 'f3', text: T`Um 10:30 Uhr ist das Auto $20\,\mathrm{km}$ weit gefahren.`, misconception: 'phys-mis-ort-weg' },
    { id: 'f4', text: 'Der Nullpunkt der Achse muss bei Kilometer 50 liegen, weil das Auto dort startet.', misconception: 'phys-mis-ursprung-start' },
  ],
  hint: T`Verschiebung: Ende minus Anfang. Geschwindigkeit: Verschiebung durch Zeitspanne.`,
  explanation: {
    detailed: T`$\Delta x = 20\,\mathrm{km} - 50\,\mathrm{km} = -30\,\mathrm{km}$ in $0{,}5\,\mathrm{h}$: $v = -60\,\mathrm{km/h}$, gegen die Achse und gleichbleibend. Die Zeit zählt ab 10:00 Uhr, also ist um 10:30 Uhr $t = 0{,}5\,\mathrm{h}$. Gefahren ist das Auto $30\,\mathrm{km}$; bei Kilometer 20 ist es, weil es bei Kilometer 50 gestartet ist.`,
    short: T`$v = -60\,\mathrm{km/h}$, $x(t) = 50\,\mathrm{km} - 60\,\mathrm{\tfrac{km}{h}} \cdot t$.`,
  },
  cards: [CARD.ort],
})

// ---------------------------------------------------------------- Beschleunigen und Bremsen (Schritt 2a-2), Nummern ab 21

const BESCHL = 'beschleunigt'
const CARD_B = { formeln: 'phys-beschleunigt', bremsen: 'phys-bremsen', faktor: 'phys-bremsweg-faktor' } as const

const BESCHL_BEDEUTUNG = single({
  id: 'ph-b-beschl-bedeutung',
  no: 121,
  level: 1,
  fact: 'acceleration-meaning',
  part: BESCHL,
  title: 'Was heißt Beschleunigung?',
  prompt: T`Ein Körper bewegt sich mit der konstanten Beschleunigung $a = 2\,\mathrm{m/s^2}$. Was heißt das?`,
  correct: { id: 'r', text: T`In jeder Sekunde ändert sich seine Geschwindigkeit um $2\,\mathrm{m/s}$.` },
  wrong: [
    {
      id: 'f1',
      text: T`Er ist $2\,\mathrm{m/s}$ schnell.`,
      misconception: 'phys-mis-a-gross-schnell',
      why: {
        detailed: T`Die Einheit verrät es: $\mathrm{m/s^2}$ ist keine Geschwindigkeit. Wie schnell der Körper gerade ist, lässt sich aus $a$ allein nicht ablesen.`,
        short: T`$\mathrm{m/s^2}$ ist keine Geschwindigkeit.`,
      },
    },
    {
      id: 'f2',
      text: T`Er legt in jeder Sekunde $2\,\mathrm{m}$ zurück.`,
      misconception: 'phys-mis-gleichfoermig-beschleunigt',
      why: {
        detailed: 'Gleich viel Weg in jeder Sekunde hieße: gleichbleibende Geschwindigkeit, also gar keine Beschleunigung. Mit einer Beschleunigung ändert sich der Weg je Sekunde von Sekunde zu Sekunde.',
        short: 'Gleicher Weg je Sekunde hieße: keine Beschleunigung.',
      },
    },
    { id: 'f3', text: 'Er bewegt sich in die Richtung, in die die Beschleunigung zeigt.', misconception: 'phys-mis-a-in-bewegungsrichtung' },
    {
      id: 'f4',
      text: T`Steht er gerade still, ist auch seine Beschleunigung $0$.`,
      misconception: 'phys-mis-v-null-a-null',
      why: {
        detailed: 'Ein Körper, der gerade anfährt, steht im ersten Augenblick still und kommt trotzdem in Bewegung. Die Beschleunigung ist konstant, also auch dann nicht null.',
        short: 'Auch beim Anfahren aus dem Stand gilt die Beschleunigung.',
      },
    },
  ],
  hint: T`Lies die Einheit: $\mathrm{m/s^2} = \frac{\mathrm{m/s}}{\mathrm{s}}$, also Geschwindigkeit je Zeit.`,
  explanation: {
    detailed: T`Die Beschleunigung ist die Änderung der Geschwindigkeit je Zeit, $a = \frac{\Delta v}{\Delta t}$. $2\,\mathrm{m/s^2}$ heißt: In jeder Sekunde wird der Körper um $2\,\mathrm{m/s}$ schneller (oder langsamer, wenn $a$ gegen die Bewegung zeigt). Wie schnell er gerade ist, sagt $a$ nicht.`,
    short: T`Je Sekunde ändert sich $v$ um $2\,\mathrm{m/s}$.`,
  },
  cards: [CARD_B.formeln],
})

const AUS_DEM_STAND = multiAt(1)({
  id: 'ph-b-aus-dem-stand',
  no: 122,
  fact: 'start-from-rest',
  part: BESCHL,
  title: 'Aus dem Stand',
  prompt: 'Ein Körper beschleunigt gleichmäßig aus dem Stand. Welche Aussagen stimmen?',
  correct: [
    T`Nach der Zeit $t$ ist er $v = a\,t$ schnell.`,
    T`Bis dahin ist er $s = \frac{1}{2}\,a\,t^2$ weit gekommen.`,
    'Seine mittlere Geschwindigkeit ist halb so groß wie seine Endgeschwindigkeit.',
  ],
  wrong: [
    { id: 'f1', text: 'In der doppelten Zeit kommt er doppelt so weit.', misconception: 'phys-mis-weg-linear-zeit' },
    { id: 'f2', text: T`Am Anfang ist seine Beschleunigung $0$, weil er noch steht.`, misconception: 'phys-mis-stand-a-null' },
    { id: 'f3', text: 'Er legt in jeder Sekunde gleich viel Weg zurück.', misconception: 'phys-mis-gleichfoermig-beschleunigt' },
  ],
  hint: T`Aus dem Stand ist $v_0 = 0$. Zeichne das $v$-$t$-Diagramm: eine Gerade durch den Ursprung.`,
  explanation: {
    detailed: T`Mit $v_0 = 0$ wird aus $v = v_0 + a\,t$ einfach $v = a\,t$. Die Fläche unter der $v$-$t$-Geraden ist ein Dreieck: $s = \frac{1}{2}\,v\,t = \frac{1}{2}\,a\,t^2$. Die mittlere Geschwindigkeit ist $\frac{0 + v}{2}$, halb so groß wie die Endgeschwindigkeit. In doppelter Zeit kommt der Körper viermal so weit.`,
    short: T`$v = a\,t$, $s = \frac{1}{2}\,a\,t^2$, $\bar v = \frac{v}{2}$.`,
  },
  cards: [CARD_B.formeln],
})

const EINHEIT_A = single({
  id: 'ph-b-null-auf-hundert',
  no: 123,
  level: 1,
  fact: 'zero-to-hundred',
  part: BESCHL,
  title: 'Von 0 auf 100',
  prompt: T`Ein Auto beschleunigt in $10\,\mathrm{s}$ gleichmäßig von $0$ auf $100\,\mathrm{km/h}$. Wie groß ist seine Beschleunigung?`,
  correct: { id: 'r', text: T`$2{,}78\,\mathrm{m/s^2}$` },
  wrong: [
    {
      id: 'f1',
      text: T`$10\,\mathrm{m/s^2}$`,
      misconception: 'phys-mis-kmh-pro-s',
      why: {
        detailed: T`Hier wurden $\mathrm{km/h}$ pro Sekunde einfach als $\mathrm{m/s^2}$ genommen. Erst die Geschwindigkeit in $\mathrm{m/s}$ umrechnen, dann durch die Zeit teilen.`,
        short: T`Erst in $\mathrm{m/s}$ umrechnen.`,
      },
    },
    {
      id: 'f2',
      text: T`$36\,\mathrm{m/s^2}$`,
      misconception: 'phys-mis-kmh-pro-s',
      why: {
        detailed: T`Von $\mathrm{km/h}$ nach $\mathrm{m/s}$ wird die Zahl kleiner: Man teilt durch 3,6, nicht mal 3,6. Erst dann durch die Zeit teilen.`,
        short: T`$\mathrm{km/h}$ durch 3,6 ergibt $\mathrm{m/s}$.`,
      },
    },
    {
      id: 'f3',
      text: T`$27{,}8\,\mathrm{m/s}$`,
      misconception: 'phys-mis-a-gross-schnell',
      why: {
        detailed: T`Das ist die Endgeschwindigkeit, keine Beschleunigung: Die Einheit ist $\mathrm{m/s}$, nicht $\mathrm{m/s^2}$. Gefragt ist, wie schnell sich die Geschwindigkeit ändert.`,
        short: 'Das ist eine Geschwindigkeit.',
      },
    },
    {
      id: 'f4',
      text: T`$1{,}39\,\mathrm{m/s^2}$`,
      misconception: 'phys-mis-mittel-immer',
      why: {
        detailed: T`Hier wurde die mittlere Geschwindigkeit durch die Zeit geteilt. Die Beschleunigung ist die Änderung der Geschwindigkeit durch die Zeit: $a = \frac{v - v_0}{t}$.`,
        short: T`$a = \frac{\Delta v}{\Delta t}$, nicht $\frac{\bar v}{t}$.`,
      },
    },
  ],
  hint: T`Erst $100\,\mathrm{km/h}$ in $\mathrm{m/s}$ umrechnen, dann $a = \frac{\Delta v}{\Delta t}$.`,
  explanation: {
    detailed: T`$100\,\mathrm{km/h} = \frac{100}{3{,}6}\,\mathrm{m/s} \approx 27{,}8\,\mathrm{m/s}$. Die Änderung in $10\,\mathrm{s}$: $a = \frac{27{,}8\,\mathrm{m/s}}{10\,\mathrm{s}} \approx 2{,}78\,\mathrm{m/s^2}$.`,
    short: T`$a \approx 2{,}78\,\mathrm{m/s^2}$.`,
  },
  cards: [CARD_B.formeln],
})

const RICHTUNG_A = single({
  id: 'ph-b-richtung-a',
  no: 124,
  level: 1,
  fact: 'braking-direction',
  part: BESCHL,
  title: 'Wohin zeigt die Beschleunigung?',
  prompt: 'Ein Auto fährt nach rechts und bremst gleichmäßig. In welche Richtung zeigt seine Beschleunigung?',
  correct: { id: 'r', text: 'Nach links, gegen die Bewegung.' },
  wrong: [
    {
      id: 'f1',
      text: 'Nach rechts: Die Beschleunigung zeigt immer in Fahrtrichtung.',
      misconception: 'phys-mis-a-in-bewegungsrichtung',
      why: {
        detailed: 'Die Beschleunigung zeigt dorthin, wohin sich die Geschwindigkeit ändert, nicht unbedingt in Fahrtrichtung. Überlege, wie sich die Geschwindigkeit beim Bremsen ändert.',
        short: 'Wohin ändert sich die Geschwindigkeit?',
      },
    },
    {
      id: 'f2',
      text: T`Nirgendwohin: Beim gleichmäßigen Bremsen ist $a = 0$.`,
      misconception: 'phys-mis-gleichfoermig-beschleunigt',
      why: {
        detailed: T`„Gleichmäßig“ heißt: $a$ bleibt gleich. $a = 0$ hieße gleichförmig, dann würde das Auto gar nicht langsamer.`,
        short: T`Gleichmäßig: $a$ konstant, nicht $0$.`,
      },
    },
    { id: 'f3', text: T`Nach rechts, aber mit negativem Wert, weil das Auto langsamer wird.`, misconception: 'phys-mis-a-negativ-bremsen' },
    { id: 'f4', text: T`Kurz vor dem Stillstand gar nicht mehr, weil das Auto dann fast steht.`, misconception: 'phys-mis-v-null-a-null' },
  ],
  hint: T`Die Beschleunigung zeigt, wohin sich die Geschwindigkeit ändert.`,
  explanation: {
    detailed: T`Die Geschwindigkeit zeigt nach rechts und wird kleiner; ihre Änderung zeigt also nach links. Auf einer Achse nach rechts ist dann $v > 0$ und $a < 0$, bis das Auto steht.`,
    short: 'Gegen die Bewegung.',
  },
  cards: [CARD_B.bremsen],
})

const DOPPELT_SCHNELL = multiAt(2)({
  id: 'ph-b-doppelt-schnell',
  no: 221,
  fact: 'braking-double-speed',
  part: BESCHL,
  title: 'Doppelt so schnell bremsen',
  prompt: T`Ein Auto bremst einmal von $50\,\mathrm{km/h}$ und einmal von $100\,\mathrm{km/h}$ bis zum Stillstand, beide Male mit derselben Verzögerung. Welche Aussagen stimmen für die schnellere Fahrt?`,
  correct: ['Das Bremsen dauert doppelt so lange.', 'Der Bremsweg ist viermal so lang.', 'Die mittlere Geschwindigkeit beim Bremsen ist doppelt so groß.'],
  wrong: [
    {
      id: 'f1',
      text: 'Der Bremsweg ist doppelt so lang.',
      misconception: 'phys-mis-bremsweg-linear',
      why: {
        detailed: 'Bei der schnelleren Fahrt dauert das Bremsen länger, und das Auto ist dabei im Mittel auch schneller. Beides verlängert den Bremsweg; überlege, wie die beiden Faktoren zusammenkommen.',
        short: 'Länger und im Mittel schneller: zwei Faktoren.',
      },
    },
    {
      id: 'f2',
      text: 'Das Bremsen dauert viermal so lange.',
      misconception: 'phys-mis-bremszeit-quadratisch',
      why: {
        detailed: 'Bei gleicher Verzögerung nimmt die Geschwindigkeit in jeder Sekunde um gleich viel ab. Überlege, wie viele Sekunden es dauert, bis die doppelte Geschwindigkeit abgebaut ist.',
        short: 'Je Sekunde nimmt die Geschwindigkeit um gleich viel ab.',
      },
    },
    { id: 'f3', text: 'Die Beschleunigung ist doppelt so groß, weil das Auto schneller ist.', misconception: 'phys-mis-a-gross-schnell' },
  ],
  hint: T`Bremszeit $t_B = \frac{v_0}{|a|}$, Bremsweg $s_B = \frac{v_0^2}{2\,|a|}$, mittlere Geschwindigkeit $\frac{v_0}{2}$.`,
  explanation: {
    detailed: T`Mit gleicher Verzögerung: $t_B = \frac{v_0}{|a|}$ wächst wie $v_0$, also doppelt so lange. Im Mittel ist das Auto $\frac{v_0}{2}$ schnell, auch das doppelt. Der Bremsweg ist mittlere Geschwindigkeit mal Zeit: $2 \cdot 2 = 4$-mal so lang, wie $s_B = \frac{v_0^2}{2\,|a|}$ sagt.`,
    short: 'Doppelte Zeit, vierfacher Bremsweg.',
  },
  cards: [CARD_B.faktor],
})

const VORZEICHEN_A = multiAt(2)({
  id: 'ph-b-vorzeichen-a',
  no: 222,
  fact: 'acceleration-sign',
  part: BESCHL,
  title: 'Vorzeichen von v und a',
  prompt: 'Die Achse zeigt nach rechts. Welche Aussagen stimmen?',
  correct: [
    T`Ein Auto fährt nach rechts und bremst: $v > 0$ und $a < 0$.`,
    T`Ein Auto fährt nach links und bremst: $v < 0$ und $a > 0$.`,
    T`Ein Auto fährt nach links und wird schneller: $v < 0$ und $a < 0$.`,
  ],
  wrong: [
    { id: 'f1', text: T`Ist $a < 0$, wird das Auto immer langsamer.`, misconception: 'phys-mis-a-negativ-bremsen' },
    { id: 'f2', text: 'Die Beschleunigung zeigt immer in Fahrtrichtung.', misconception: 'phys-mis-a-in-bewegungsrichtung' },
    { id: 'f3', text: T`Steht das Auto gerade still, ist auch $a = 0$.`, misconception: 'phys-mis-v-null-a-null' },
  ],
  hint: T`Vorzeichen sagen Richtungen auf der Achse. Langsamer wird ein Körper, wenn $v$ und $a$ in verschiedene Richtungen zeigen.`,
  explanation: {
    detailed: T`$v$ zeigt in Fahrtrichtung, $a$ dorthin, wohin sich $v$ ändert. Zeigen beide gleich, wird das Auto schneller, auch wenn beide negativ sind; zeigen sie entgegengesetzt, bremst es. Im Augenblick des Anfahrens ist $v = 0$, aber $a \neq 0$.`,
    short: T`Bremsen: $v$ und $a$ mit verschiedenen Vorzeichen.`,
  },
  cards: [CARD_B.bremsen],
})

const MITTEL_FORMEL = single({
  id: 'ph-b-mittel-formel',
  no: 223,
  level: 2,
  fact: 'mean-velocity-constant-a',
  part: BESCHL,
  title: 'Mittlere Geschwindigkeit beim Beschleunigen',
  prompt: T`Wann gilt $s = \frac{v_0 + v}{2}\,t$?`,
  correct: { id: 'r', text: 'Wenn die Beschleunigung während der ganzen Zeit gleich bleibt.' },
  wrong: [
    { id: 'f1', text: T`Bei jeder Fahrt, deren Anfangs- und Endgeschwindigkeit man kennt.`, misconception: 'phys-mis-mittel-immer' },
    {
      id: 'f2',
      text: T`Auch mit einer Pause unterwegs, solange $v_0$ und $v$ stimmen.`,
      misconception: 'phys-mis-mittel-immer',
      why: {
        detailed: T`Während einer Pause ist $v = 0$; die Geschwindigkeit ändert sich also nicht gleichmäßig. Die Formel braucht eine konstante Beschleunigung von Anfang bis Ende.`,
        short: 'Mit Pause ist die Beschleunigung nicht konstant.',
      },
    },
    {
      id: 'f3',
      text: 'Nur bei gleichbleibender Geschwindigkeit.',
      misconception: 'phys-mis-gleichfoermig-beschleunigt',
      why: {
        detailed: T`Bei gleichbleibender Geschwindigkeit stimmt die Formel zwar ($v_0 = v$), aber nicht nur dann: Sie gilt auch beim gleichmäßigen Beschleunigen und Bremsen.`,
        short: 'Sie gilt nicht nur dann.',
      },
    },
    {
      id: 'f4',
      text: 'Nur, wenn der Körper aus dem Stand anfährt.',
      misconception: 'phys-mis-stand-a-null',
      why: {
        detailed: T`Aus dem Stand ist $v_0 = 0$, das ist nur ein Sonderfall. Die Formel gilt mit jedem $v_0$, solange die Beschleunigung gleich bleibt.`,
        short: T`$v_0 = 0$ ist nur ein Sonderfall.`,
      },
    },
  ],
  hint: T`Die Fläche unter der $v$-$t$-Kurve ist die Strecke. Wann ist sie ein Trapez?`,
  explanation: {
    detailed: T`$\frac{v_0 + v}{2}$ ist die mittlere Geschwindigkeit nur, wenn $v$ gleichmäßig wächst oder abnimmt: Dann ist die $v$-$t$-Kurve eine Gerade und die Fläche darunter ein Trapez mit der Fläche $\frac{v_0 + v}{2}\,t$. Allgemein gilt nur $\bar v = \frac{\Delta x}{\Delta t}$.`,
    short: 'Nur bei konstanter Beschleunigung.',
  },
  cards: [CARD_B.formeln],
})

const ANHALTEWEG_DOPPELT = single({
  id: 'ph-b-anhalteweg-doppelt',
  no: 321,
  level: 3,
  fact: 'stopping-distance-double',
  part: BESCHL,
  title: 'Anhalteweg bei doppelter Geschwindigkeit',
  prompt: T`Bei $50\,\mathrm{km/h}$ sind Reaktionsweg und Bremsweg eines Autos je $14\,\mathrm{m}$ lang. Wie lang ist der Anhalteweg bei $100\,\mathrm{km/h}$ mit derselben Reaktionszeit und derselben Verzögerung?`,
  correct: { id: 'r', text: T`$84\,\mathrm{m}$` },
  wrong: [
    { id: 'f1', text: T`$112\,\mathrm{m}$`, misconception: 'phys-mis-anhalteweg-quadratisch' },
    {
      id: 'f2',
      text: T`$56\,\mathrm{m}$`,
      misconception: 'phys-mis-bremsweg-linear',
      why: {
        detailed: 'Hier wurde der ganze Anhalteweg einfach verdoppelt. Der Reaktionsweg wächst zwar wie die Geschwindigkeit, der Bremsweg aber stärker: Beim Bremsen ist das Auto länger und im Mittel schneller unterwegs.',
        short: 'Der Bremsweg wächst stärker als die Geschwindigkeit.',
      },
    },
    { id: 'f3', text: T`$70\,\mathrm{m}$`, misconception: 'phys-mis-reaktion-fest' },
    {
      id: 'f4',
      text: T`$42\,\mathrm{m}$`,
      misconception: 'phys-mis-bremsweg-nur-v',
      why: {
        detailed: 'Hier blieb der Bremsweg gleich. Mit derselben Verzögerung braucht das schnellere Auto aber länger, bis es steht, und ist dabei im Mittel schneller.',
        short: 'Auch der Bremsweg ändert sich.',
      },
    },
  ],
  hint: T`Getrennt rechnen: Reaktionsweg $s_R = v_0 \cdot t_R$, Bremsweg $s_B = \frac{v_0^2}{2\,|a|}$.`,
  explanation: {
    detailed: T`Der Reaktionsweg wächst wie $v_0$: $2 \cdot 14\,\mathrm{m} = 28\,\mathrm{m}$. Der Bremsweg wächst wie $v_0^2$: $4 \cdot 14\,\mathrm{m} = 56\,\mathrm{m}$. Zusammen $84\,\mathrm{m}$, also sechsmal so viel wie jeder Teil vorher, aber nicht viermal der ganze Anhalteweg.`,
    short: T`$28\,\mathrm{m} + 56\,\mathrm{m} = 84\,\mathrm{m}$.`,
  },
  cards: [CARD_B.bremsen, CARD_B.faktor],
})

const UMKEHR = multiAt(3)({
  id: 'ph-b-umkehr',
  no: 322,
  fact: 'turning-point',
  part: BESCHL,
  title: 'Hinauf und wieder herunter',
  prompt: 'Ein Wagen rollt eine Rampe hinauf, wird dabei gleichmäßig langsamer, kehrt um und rollt wieder herunter; die Beschleunigung bleibt die ganze Zeit gleich. Die Achse zeigt die Rampe hinauf. Welche Aussagen stimmen?',
  correct: [T`Im Umkehrpunkt ist $v = 0$, aber $a \neq 0$.`, T`$a$ ist die ganze Zeit negativ.`, T`Beim Herunterrollen ist $v < 0$, und der Wagen wird schneller.`],
  wrong: [
    {
      id: 'f1',
      text: T`Im Umkehrpunkt ist auch $a = 0$, weil der Wagen kurz steht.`,
      misconception: 'phys-mis-v-null-a-null',
      why: {
        detailed: 'Kurz vor dem Umkehrpunkt rollt der Wagen hinauf, kurz danach herunter. Überlege, ob sich seine Geschwindigkeit dabei ändert, und lies noch einmal, was die Aufgabe über die Beschleunigung sagt.',
        short: 'Ändert sich die Geschwindigkeit im Umkehrpunkt?',
      },
    },
    {
      id: 'f2',
      text: T`Beim Herunterrollen ist $a > 0$, weil der Wagen schneller wird.`,
      misconception: 'phys-mis-a-negativ-bremsen',
      why: {
        detailed: T`Ob ein Körper schneller wird, hängt nicht vom Vorzeichen von $a$ allein ab, sondern davon, ob $v$ und $a$ dasselbe Vorzeichen haben. Bleibt die Beschleunigung gleich, behält sie auch ihr Vorzeichen.`,
        short: T`Schneller heißt: $v$ und $a$ mit gleichem Vorzeichen.`,
      },
    },
    { id: 'f3', text: 'Die Beschleunigung zeigt erst die Rampe hinauf und dann hinunter, wie die Bewegung.', misconception: 'phys-mis-a-in-bewegungsrichtung' },
  ],
  hint: T`$a$ bleibt gleich, also auch sein Vorzeichen. Wann haben $v$ und $a$ dasselbe Vorzeichen?`,
  explanation: {
    detailed: T`Hinauf ist $v > 0$, der Wagen wird langsamer: $a < 0$. Die Beschleunigung bleibt gleich, also ist $a$ auch im Umkehrpunkt und beim Herunterrollen negativ. Im Umkehrpunkt ist $v = 0$, ändert sich aber gerade. Herunter ist $v < 0$ wie $a$: Der Wagen wird schneller.`,
    short: T`$a < 0$ die ganze Zeit, im Umkehrpunkt nur $v = 0$.`,
  },
  cards: [CARD_B.bremsen],
})

const ORDNEN_BREMSWEG: OrderQuestion = {
  kind: 'order',
  id: 'ph-b-ordnen-bremsweg',
  no: 323,
  level: 3,
  fact: 'order-braking-distances',
  part: BESCHL,
  title: 'Bremswege vergleichen',
  prompt: 'Alle bremsen gleichmäßig bis zum Stillstand. Ordne nach dem Bremsweg.',
  items: [
    { id: 'rad', text: T`Fahrrad: $18\,\mathrm{km/h}$, Verzögerung $3\,\mathrm{m/s^2}$` },
    { id: 'nass', text: T`Auto auf nasser Straße: $60\,\mathrm{km/h}$, Verzögerung $4\,\mathrm{m/s^2}$` },
    { id: 'trocken', text: T`Auto auf trockener Straße: $100\,\mathrm{km/h}$, Verzögerung $8\,\mathrm{m/s^2}$` },
    { id: 'lkw', text: T`Lkw: $90\,\mathrm{km/h}$, Verzögerung $5\,\mathrm{m/s^2}$` },
    { id: 'zug', text: T`Regionalzug: $120\,\mathrm{km/h}$, Verzögerung $1{,}2\,\mathrm{m/s^2}$` },
  ],
  first: 'kürzester Bremsweg',
  last: 'längster Bremsweg',
  traps: [
    { kind: 'swap', before: 'trocken', after: 'nass', misconception: 'phys-mis-bremsweg-linear' },
    { kind: 'swap', before: 'lkw', after: 'trocken', misconception: 'phys-mis-bremsweg-nur-v' },
  ],
  hint: T`Bremsweg $s_B = \frac{v_0^2}{2\,|a|}$, Geschwindigkeiten vorher in $\mathrm{m/s}$.`,
  explanation: {
    detailed: T`Mit $s_B = \frac{v_0^2}{2\,|a|}$: Fahrrad $4{,}17\,\mathrm{m}$, Auto nass $34{,}7\,\mathrm{m}$, Auto trocken $48{,}2\,\mathrm{m}$, Lkw $62{,}5\,\mathrm{m}$, Zug $463\,\mathrm{m}$. Das langsamere Auto auf nasser Straße kommt auf einem kürzeren Weg zum Stehen als das schnellere auf trockener, obwohl seine Verzögerung nur halb so groß ist: Die Geschwindigkeit zählt im Quadrat. Und der Lkw mit $90\,\mathrm{km/h}$ braucht mehr als das Auto mit $100\,\mathrm{km/h}$.`,
    short: T`Nach $\frac{v_0^2}{2\,|a|}$ vergleichen.`,
  },
  cards: [CARD_B.faktor],
}

// Zeit bis zu einem Ort beim Bremsen (seit Schritt 2a-3, Teil „Beschleunigen und Bremsen“)
const BREMSEN_ZWEI_ZEITEN = single({
  id: 'ph-b-bremsen-zwei-zeiten',
  no: 324,
  level: 3,
  fact: 'brake-two-times',
  part: BESCHL,
  title: 'Zwei Zeiten beim Bremsen',
  prompt: T`Ein Auto fährt mit $20\,\mathrm{m/s}$ und bremst gleichmäßig mit $|a| = 5\,\mathrm{m/s^2}$. Für die Strecke $s = 30\,\mathrm{m}$ liefert $s = v_0\,t + \frac{1}{2}\,a\,t^2$ die Zeiten $t_1 = 6\,\mathrm{s}$ und $t_2 = 2\,\mathrm{s}$. Was gilt?`,
  correct: { id: 'r', text: T`Nach $2\,\mathrm{s}$; $6\,\mathrm{s}$ liegt nach dem Stillstand und zählt nicht.` },
  wrong: [
    {
      id: 'f1',
      text: 'Beide stimmen: Es kommt zweimal an dieser Stelle vorbei, einmal vor und einmal nach dem Anhalten.',
      misconception: 'phys-mis-bremsen-rueckwaerts',
      why: { detailed: 'Kommt das Auto nach dem Anhalten wirklich noch einmal an dieser Stelle vorbei? Überlege, was nach dem Stillstand passiert und wie lange das Bremsen dauert.', short: 'Was passiert nach dem Stillstand?' },
    },
    {
      id: 'f2',
      text: T`Nur $6\,\mathrm{s}$ stimmt; beim Bremsen ist die größere Zeit die richtige.`,
      misconception: 'phys-mis-zwei-loesungen',
      why: {
        detailed: 'Welche Lösung zählt, entscheidet nicht ihre Größe, sondern die Situation: Die Formel des Bremsens gilt nur, solange das Auto noch fährt.',
        short: 'Prüfen, ob das Auto da noch fährt.',
      },
    },
    {
      id: 'f3',
      text: T`Nach $4\,\mathrm{s}$, dem Mittelwert der beiden Zeiten.`,
      misconception: 'phys-mis-bremsen-rueckwaerts',
      why: {
        detailed: 'Der Mittelwert zweier Lösungen ist selbst keine Lösung der Gleichung. Setze ihn zur Probe ein: Es kommt nicht die gesuchte Strecke heraus.',
        short: 'Der Mittelwert ist keine Lösung.',
      },
    },
    {
      id: 'f4',
      text: 'Keine von beiden: Beim Bremsen kann es nur eine Lösung geben.',
      misconception: 'phys-mis-zwei-loesungen',
      why: {
        detailed: 'Die quadratische Gleichung hat hier zwei Lösungen, und beide erfüllen sie. Man muss entscheiden, welche zur Bewegung gehört.',
        short: 'Die Gleichung hat zwei Lösungen.',
      },
    },
  ],
  hint: 'Wann steht das Auto still? Bis dahin gilt die Formel.',
  explanation: {
    detailed: T`Das Auto steht nach $t_B = \frac{v_0}{|a|} = \frac{20\,\mathrm{m/s}}{5\,\mathrm{m/s^2}} = 4\,\mathrm{s}$. Die Formel gilt nur bis dahin; $t_1 = 6\,\mathrm{s}$ beschriebe ein Auto, das nach dem Anhalten rückwärts weiterbeschleunigte. Also $t = 2\,\mathrm{s}$. Probe: $20 \cdot 2 - 2{,}5 \cdot 2^2 = 30$.`,
    short: T`Stillstand nach $4\,\mathrm{s}$: Es zählt $t = 2\,\mathrm{s}$.`,
  },
  cards: [CARD_B.bremsen, 'phys-zeit-quadratisch'],
})

// ---------------------------------------------------------------- Freier Fall und senkrechter Wurf (Schritt 2a-3), Nummern ab 41

const FALL = 'fall'
const CARD_F = { fall: 'phys-freier-fall', wurf: 'phys-senkrechter-wurf', quadratisch: 'phys-zeit-quadratisch' } as const

const FALL_MASSE = single({
  id: 'ph-b-fall-masse',
  no: 141,
  level: 1,
  fact: 'fall-mass',
  part: FALL,
  title: 'Schwer und leicht',
  prompt: 'Eine Stahlkugel und eine gleich große Holzkugel werden gleichzeitig aus derselben Höhe fallen gelassen. Den Luftwiderstand vernachlässigen wir. Was gilt?',
  correct: { id: 'r', text: 'Beide kommen gleichzeitig unten an.' },
  wrong: [
    {
      id: 'f1',
      text: 'Die Stahlkugel kommt zuerst an, weil sie schwerer ist.',
      misconception: 'phys-mis-schwer-schneller',
      why: { detailed: T`Schau in die Formel der Fallzeit, $t = \sqrt{\frac{2\,h}{g}}$: Welche Größen bestimmen sie, und kommt die Masse darin vor?`, short: 'Welche Größen bestimmen die Fallzeit?' },
    },
    {
      id: 'f2',
      text: 'Ist die Stahlkugel zehnmal so schwer, fällt sie zehnmal so schnell.',
      misconception: 'phys-mis-schwer-schneller',
      why: { detailed: T`Dann müsste die Masse in $v = g\,t$ oder $h = \frac{1}{2}\,g\,t^2$ vorkommen. Ohne Luftwiderstand ist das nicht so.`, short: 'Die Masse steht in keiner Formel des Falls.' },
    },
    {
      id: 'f3',
      text: 'Die Holzkugel kommt zuerst an, weil sie leichter ist.',
      misconception: 'phys-mis-schwer-schneller',
      why: { detailed: 'Leichter heißt nicht schneller: Ohne Luftwiderstand spielt die Masse für die Fallbewegung gar keine Rolle.', short: 'Die Masse spielt keine Rolle.' },
    },
    {
      id: 'f4',
      text: 'Die Stahlkugel trifft mit größerer Geschwindigkeit auf.',
      misconception: 'phys-mis-schwer-schneller',
      why: { detailed: T`Die Aufprallgeschwindigkeit $v = \sqrt{2\,g\,h}$ hängt nur von der Fallhöhe ab, nicht von der Masse.`, short: T`$v = \sqrt{2\,g\,h}$ ohne Masse.` },
    },
  ],
  hint: T`Schau in $h = \frac{1}{2}\,g\,t^2$: Kommt die Masse darin vor?`,
  explanation: {
    detailed: T`Ohne Luftwiderstand werden alle Körper gleich stark beschleunigt, mit $g = 9{,}81\,\mathrm{m/s^2}$. Die Fallzeit $t = \sqrt{\frac{2\,h}{g}}$ hängt nur von der Höhe ab: Beide Kugeln kommen gleichzeitig und gleich schnell unten an. Im Alltag bremst die Luft leichte, große Körper stärker; darum fällt eine Feder langsamer.`,
    short: 'Ohne Luftwiderstand fallen beide gleich.',
  },
  cards: [CARD_F.fall],
})

const GIPFEL = multiAt(1)({
  id: 'ph-b-gipfel',
  no: 142,
  fact: 'top-point',
  part: FALL,
  title: 'Im höchsten Punkt',
  prompt: 'Ein Ball wird senkrecht nach oben geworfen (ohne Luftwiderstand). Welche Aussagen stimmen für den höchsten Punkt?',
  correct: [T`Seine Geschwindigkeit ist dort für einen Augenblick $0$.`, T`Seine Beschleunigung ist dort $9{,}81\,\mathrm{m/s^2}$ nach unten, wie überall auf dem Weg.`],
  wrong: [
    { id: 'f1', text: T`Seine Beschleunigung ist dort $0$.`, misconception: 'phys-mis-gipfel-a-null' },
    { id: 'f2', text: 'Dort ist die Kraft aufgebraucht, mit der er nach oben geworfen wurde.', misconception: 'phys-mis-wurfkraft' },
    { id: 'f3', text: 'Weil er dort kurz stillsteht, wirkt auf ihn keine Beschleunigung.', misconception: 'phys-mis-v-null-a-null' },
  ],
  hint: 'Was ist im höchsten Punkt anders als sonst, und was bleibt auf dem ganzen Weg gleich?',
  explanation: {
    detailed: T`Im höchsten Punkt kehrt der Ball um: Für einen Augenblick ist $v = 0$. Die Beschleunigung ist auf dem ganzen Weg $g$ nach unten; wäre sie im Gipfel $0$, bliebe der Ball dort oben hängen. Nach dem Abwurf wirkt nur noch die Gewichtskraft, keine Kraft nach oben.`,
    short: T`$v = 0$, aber $a$ bleibt $g$ nach unten.`,
  },
  cards: [CARD_F.wurf],
})

const G_BEDEUTUNG = single({
  id: 'ph-b-g-bedeutung',
  no: 143,
  level: 1,
  fact: 'g-meaning',
  part: FALL,
  title: 'Was heißt g?',
  prompt: T`Ein Stein fällt aus der Ruhe. Was bedeutet $g = 9{,}81\,\mathrm{m/s^2}$ für ihn?`,
  correct: { id: 'r', text: T`Seine Geschwindigkeit wächst in jeder Sekunde um $9{,}81\,\mathrm{m/s}$.` },
  wrong: [
    { id: 'f1', text: T`Er fällt die ganze Zeit mit $9{,}81\,\mathrm{m/s}$.`, misconception: 'phys-mis-g-geschwindigkeit' },
    {
      id: 'f2',
      text: T`Er fällt in jeder Sekunde $9{,}81\,\mathrm{m}$ tief.`,
      misconception: 'phys-mis-gleichfoermig-beschleunigt',
      why: {
        detailed: 'Gleich viel Weg in jeder Sekunde hieße gleichbleibende Geschwindigkeit. Beim Fall wird der Stein immer schneller und legt in jeder Sekunde mehr Weg zurück als in der davor.',
        short: 'Der Weg je Sekunde wächst.',
      },
    },
    {
      id: 'f3',
      text: T`Er fällt in der ersten Sekunde $9{,}81\,\mathrm{m}$ tief.`,
      misconception: 'phys-mis-g-geschwindigkeit',
      why: {
        detailed: T`In der ersten Sekunde wächst die Geschwindigkeit von $0$ auf $9{,}81\,\mathrm{m/s}$; im Mittel ist der Stein nur halb so schnell. Den Weg liefert $h = \frac{1}{2}\,g\,t^2$.`,
        short: T`Weg: $h = \frac{1}{2}\,g\,t^2$.`,
      },
    },
    { id: 'f4', text: 'Ein schwerer Stein würde stärker beschleunigt als ein leichter.', misconception: 'phys-mis-schwer-schneller' },
  ],
  hint: T`Lies die Einheit: $\mathrm{m/s^2} = \frac{\mathrm{m/s}}{\mathrm{s}}$.`,
  explanation: {
    detailed: T`$g$ ist eine Beschleunigung: Die Geschwindigkeit wächst je Sekunde um $9{,}81\,\mathrm{m/s}$, nach $1\,\mathrm{s}$ auf $9{,}81\,\mathrm{m/s}$, nach $2\,\mathrm{s}$ auf $19{,}6\,\mathrm{m/s}$. Der Weg wächst dagegen mit $t^2$: In der ersten Sekunde sind es nur $4{,}9\,\mathrm{m}$. Ohne Luftwiderstand gilt das für jeden Körper.`,
    short: T`$v$ wächst je Sekunde um $9{,}81\,\mathrm{m/s}$.`,
  },
  cards: [CARD_F.fall],
})

const DOPPELTE_FALLZEIT = single({
  id: 'ph-b-fall-doppelte-zeit',
  no: 144,
  level: 1,
  fact: 'fall-double-time',
  part: FALL,
  title: 'Doppelte Fallzeit',
  prompt: T`Ein Stein fällt aus der Ruhe in der ersten Sekunde etwa $4{,}9\,\mathrm{m}$ tief. Wie tief ist er nach zwei Sekunden gefallen?`,
  correct: { id: 'r', text: T`etwa $19{,}6\,\mathrm{m}$` },
  wrong: [
    {
      id: 'f1',
      text: T`etwa $9{,}8\,\mathrm{m}$`,
      misconception: 'phys-mis-weg-linear-zeit',
      why: { detailed: 'Doppelt so tief hieße gleich viel Weg in jeder Sekunde. Der Stein wird aber schneller: In der zweiten Sekunde fällt er weiter als in der ersten.', short: 'In der zweiten Sekunde fällt er weiter.' },
    },
    {
      id: 'f2',
      text: T`etwa $14{,}7\,\mathrm{m}$`,
      misconception: 'phys-mis-weg-linear-zeit',
      why: { detailed: 'So weit fällt er allein in der zweiten Sekunde, weil er dann im Mittel schneller ist. Gefragt ist die ganze Strecke seit dem Loslassen.', short: 'Gefragt ist die ganze Strecke.' },
    },
    {
      id: 'f3',
      text: T`etwa $4{,}9\,\mathrm{m}$, wie in der ersten Sekunde`,
      misconception: 'phys-mis-gleichfoermig-beschleunigt',
      why: { detailed: 'Gleich viel Weg in jeder Sekunde gälte nur ohne Beschleunigung. Und gefragt ist die ganze Strecke seit dem Loslassen, nicht nur die zweite Sekunde.', short: 'Mit Beschleunigung wächst der Weg je Sekunde.' },
    },
    {
      id: 'f4',
      text: T`etwa $9{,}81\,\mathrm{m}$, denn $g = 9{,}81\,\mathrm{m/s^2}$`,
      misconception: 'phys-mis-g-geschwindigkeit',
      why: { detailed: T`$g$ ist keine Strecke, sondern die Zunahme der Geschwindigkeit je Sekunde. Den Weg liefert $h = \frac{1}{2}\,g\,t^2$.`, short: T`$g$ ist keine Strecke.` },
    },
  ],
  hint: T`Der Weg wächst beim Fall aus der Ruhe mit dem Quadrat der Zeit: $h = \frac{1}{2}\,g\,t^2$.`,
  explanation: {
    detailed: T`Aus $h = \frac{1}{2}\,g\,t^2$: Bei doppelter Zeit wird die Strecke viermal so groß, $4 \cdot 4{,}9\,\mathrm{m} \approx 19{,}6\,\mathrm{m}$. Nachgerechnet: $\frac{1}{2} \cdot 9{,}81\,\mathrm{m/s^2} \cdot (2\,\mathrm{s})^2 = 19{,}6\,\mathrm{m}$.`,
    short: T`Viermal so tief: $19{,}6\,\mathrm{m}$.`,
  },
  cards: [CARD_F.fall],
})

const FALL_VORZEICHEN = single({
  id: 'ph-b-fall-vorzeichen',
  no: 241,
  level: 2,
  fact: 'fall-signs',
  part: FALL,
  title: 'Vorzeichen beim Fall',
  prompt: T`Die Achse $z$ zeigt nach oben. Ein Stein fällt nach unten und wird dabei schneller. Welche Vorzeichen haben seine Geschwindigkeit $v$ und seine Beschleunigung $a$?`,
  correct: { id: 'r', text: T`$v < 0$ und $a < 0$` },
  wrong: [
    {
      id: 'f1',
      text: T`$v < 0$ und $a > 0$, weil er schneller wird`,
      misconception: 'phys-mis-a-negativ-bremsen',
      why: { detailed: T`Das Vorzeichen von $a$ sagt, in welche Richtung die Beschleunigung zeigt, nicht ob der Körper schneller wird. Wohin zeigt die Fallbeschleunigung, verglichen mit der Achse?`, short: T`Vorzeichen von $a$: die Richtung.` },
    },
    { id: 'f2', text: T`$v > 0$ und $a > 0$, weil er schneller wird`, misconception: 'phys-mis-unten-positiv' },
    {
      id: 'f3',
      text: T`$v > 0$ und $a < 0$`,
      misconception: 'phys-mis-unten-positiv',
      why: { detailed: T`Das Vorzeichen von $v$ sagt, in welche Richtung sich der Stein auf der Achse bewegt. Er fällt nach unten, gegen die Achse.`, short: 'Er bewegt sich gegen die Achse.' },
    },
    {
      id: 'f4',
      text: T`$v < 0$ und $a = 0$, weil $g$ konstant ist`,
      misconception: 'phys-mis-gleichfoermig-beschleunigt',
      why: { detailed: T`Konstant heißt hier: $a$ ändert sich nicht. Null ist $a$ deshalb nicht, sonst würde der Stein nicht schneller.`, short: T`Konstant heißt nicht $a = 0$.` },
    },
  ],
  hint: 'Das Vorzeichen sagt die Richtung auf der Achse, nicht ob der Körper schneller oder langsamer wird.',
  explanation: {
    detailed: T`Der Stein bewegt sich nach unten, gegen die Achse: $v < 0$. Die Fallbeschleunigung zeigt ebenfalls nach unten: $a = -g < 0$. Haben $v$ und $a$ dasselbe Vorzeichen, wird ein Körper schneller, auch wenn beide negativ sind.`,
    short: T`Beide zeigen nach unten: $v < 0$, $a < 0$.`,
  },
  cards: [CARD_F.wurf],
})

const WURF_SYMMETRIE = multiAt(2)({
  id: 'ph-b-wurf-symmetrie',
  no: 242,
  fact: 'throw-symmetry',
  part: FALL,
  title: 'Hinauf und zurück',
  prompt: 'Ein Ball wird senkrecht nach oben geworfen und an der Abwurfstelle wieder gefangen (ohne Luftwiderstand). Welche Aussagen stimmen?',
  correct: ['Hinauf dauert es genauso lange wie zurück.', 'An der Abwurfstelle ist er wieder so schnell wie beim Abwurf, nun nach unten.', T`Auf der ganzen Flugbahn ist $a = -g$, wenn die Achse nach oben zeigt.`],
  wrong: [
    { id: 'f1', text: 'Das Zurückfallen dauert länger als das Steigen.', misconception: 'phys-mis-steigen-kuerzer' },
    {
      id: 'f2',
      text: 'An der Abwurfstelle ist er schneller als beim Abwurf, weil er ja fällt.',
      misconception: 'phys-mis-steigen-kuerzer',
      why: { detailed: 'Ohne Luftwiderstand ist der Rückweg das Spiegelbild des Wegs hinauf: Was der Ball beim Steigen an Geschwindigkeit verliert, gewinnt er beim Fallen bis zur Abwurfstelle genau zurück.', short: 'Rückweg und Hinweg sind spiegelgleich.' },
    },
    { id: 'f3', text: T`Beim Steigen ist $a = +g$, beim Fallen $a = -g$.`, misconception: 'phys-mis-a-in-bewegungsrichtung' },
  ],
  hint: T`Zeichne das $v$-$t$-Diagramm: eine Gerade, die bei $+v_0$ beginnt und mit der Steigung $-g$ fällt.`,
  explanation: {
    detailed: T`Mit $a = -g$ fällt die $v$-$t$-Gerade gleichmäßig: Nach $t_s = \frac{v_0}{g}$ ist $v = 0$ (Gipfel), nach $2\,t_s$ ist $v = -v_0$. Die Flächen über und unter der $t$-Achse sind dann gleich groß, der Ball ist wieder an der Abwurfstelle. Hinauf und zurück dauert gleich lange.`,
    short: T`Spiegelgleich: $t_s$ hinauf, $t_s$ zurück, unten $-v_0$.`,
  },
  cards: [CARD_F.wurf],
})

const VT_WURF_UNTEN = single({
  id: 'ph-b-vt-wurf-unten',
  no: 243,
  level: 2,
  fact: 'vt-throw-down',
  part: FALL,
  title: 'v-t-Gerade beim Wurf nach unten',
  prompt: T`Die Achse zeigt nach oben. Wie sieht die $v$-$t$-Gerade eines Steins aus, der senkrecht nach unten geworfen wird?`,
  correct: { id: 'r', text: T`Sie beginnt unter der $t$-Achse und fällt mit der Steigung $-9{,}81\,\mathrm{m/s^2}$.` },
  wrong: [
    { id: 'f1', text: T`Sie beginnt über der $t$-Achse und fällt mit der Steigung $-9{,}81\,\mathrm{m/s^2}$.`, misconception: 'phys-mis-unten-positiv' },
    { id: 'f2', text: T`Sie beginnt unter der $t$-Achse und fällt steiler als die eines fallen gelassenen Steins.`, misconception: 'phys-mis-geworfen-steiler' },
    {
      id: 'f3',
      text: T`Sie beginnt unter der $t$-Achse und steigt mit der Steigung $+9{,}81\,\mathrm{m/s^2}$.`,
      misconception: 'phys-mis-a-negativ-bremsen',
      why: { detailed: T`Der Stein wird schneller, aber nach unten: $v$ wird immer negativer. Die Steigung der $v$-$t$-Geraden ist die Beschleunigung, und die zeigt nach unten.`, short: 'Die Steigung ist die Beschleunigung, nach unten.' },
    },
    {
      id: 'f4',
      text: T`Sie beginnt unter der $t$-Achse und bleibt waagerecht, weil der Stein schon Schwung hat.`,
      misconception: 'phys-mis-wurfkraft',
      why: { detailed: 'Nach dem Abwurf wirkt die Gewichtskraft weiter und beschleunigt den Stein nach unten. Waagerecht wäre die Gerade nur ohne Beschleunigung.', short: 'Die Gewichtskraft beschleunigt weiter.' },
    },
  ],
  hint: T`Der Startwert der $v$-$t$-Geraden ist $v_0$ mit Vorzeichen, ihre Steigung die Beschleunigung.`,
  explanation: {
    detailed: T`Nach unten geworfen heißt auf einer Achse nach oben $v_0 < 0$: Die Gerade beginnt unter der $t$-Achse. Ihre Steigung ist $a = -g$, genau wie beim fallen gelassenen und beim nach oben geworfenen Stein; alle drei Geraden sind parallel.`,
    short: T`Start unter der Achse, Steigung $-g$.`,
  },
  cards: [CARD_F.wurf],
})

const VIERFACHE_HOEHE = single({
  id: 'ph-b-vierfache-hoehe',
  no: 244,
  level: 2,
  fact: 'four-times-height',
  part: FALL,
  title: 'Vierfache Fallhöhe',
  prompt: T`Ein Stein fällt aus $5\,\mathrm{m}$ Höhe und trifft mit etwa $9{,}9\,\mathrm{m/s}$ auf. Mit welcher Geschwindigkeit trifft er aus $20\,\mathrm{m}$ Höhe auf (ohne Luftwiderstand)?`,
  correct: { id: 'r', text: T`etwa $19{,}8\,\mathrm{m/s}$` },
  wrong: [
    {
      id: 'f1',
      text: T`etwa $39{,}6\,\mathrm{m/s}$`,
      misconception: 'phys-mis-v-linear-hoehe',
      why: { detailed: T`Wächst $v$ wirklich im selben Maß wie $h$? Löse $v^2 = 2\,g\,h$ nach $v$ auf und lies ab, wie $v$ von $h$ abhängt.`, short: T`Wie hängt $v$ von $h$ ab?` },
    },
    {
      id: 'f2',
      text: T`etwa $158\,\mathrm{m/s}$`,
      misconception: 'phys-mis-v-linear-hoehe',
      why: { detailed: T`Die Geschwindigkeit wächst mit der Höhe nicht quadratisch, sondern langsamer: In $v = \sqrt{2\,g\,h}$ steht die Höhe unter einer Wurzel.`, short: 'Die Höhe steht unter einer Wurzel.' },
    },
    {
      id: 'f3',
      text: T`etwa $9{,}9\,\mathrm{m/s}$, weil er immer gleich stark beschleunigt wird`,
      misconception: 'phys-mis-g-geschwindigkeit',
      why: { detailed: 'Gleich stark beschleunigt heißt nicht gleich schnell: Aus größerer Höhe fällt er länger und wird dabei schneller.', short: 'Länger fallen heißt schneller werden.' },
    },
    {
      id: 'f4',
      text: T`etwa $14{,}0\,\mathrm{m/s}$`,
      misconception: 'phys-mis-v-linear-hoehe',
      why: { detailed: T`Das wäre das $\sqrt{2}$-fache, passend zu doppelter Höhe. Hier ist die Höhe aber viermal so groß.`, short: 'Die Höhe ist viermal so groß.' },
    },
  ],
  hint: T`$v = \sqrt{2\,g\,h}$: Um welchen Faktor wächst die Wurzel, wenn $h$ viermal so groß wird?`,
  explanation: {
    detailed: T`Aus $v = \sqrt{2\,g\,h}$ folgt: Viermal so hoch gibt $\sqrt{4} = 2$-mal so schnell, also etwa $2 \cdot 9{,}9\,\mathrm{m/s} = 19{,}8\,\mathrm{m/s}$. Nachgerechnet: $\sqrt{2 \cdot 9{,}81\,\mathrm{m/s^2} \cdot 20\,\mathrm{m}} = 19{,}8\,\mathrm{m/s}$.`,
    short: T`$\sqrt{4} = 2$: etwa $19{,}8\,\mathrm{m/s}$.`,
  },
  cards: [CARD_F.fall],
})

const NEGATIVE_LOESUNG = single({
  id: 'ph-b-negative-loesung',
  no: 341,
  level: 3,
  fact: 'negative-root',
  part: FALL,
  title: 'Negative Lösung',
  prompt: T`Ein Stein wird von einer Brücke senkrecht nach oben geworfen. Für den Aufprall auf dem Wasser liefert die quadratische Gleichung $t_1 \approx 3{,}2\,\mathrm{s}$ und $t_2 \approx -1{,}6\,\mathrm{s}$. Was gilt?`,
  correct: { id: 'r', text: T`Nach etwa $3{,}2\,\mathrm{s}$; $t_2$ liegt vor dem Abwurf und zählt nicht.` },
  wrong: [
    {
      id: 'f1',
      text: T`Nach etwa $1{,}6\,\mathrm{s}$; bei einer Zeit nimmt man den Betrag der Lösung.`,
      misconception: 'phys-mis-negative-zeit-betrag',
      why: { detailed: T`Der Betrag ist keine Lösung mehr: Setze $t = 1{,}6\,\mathrm{s}$ zur Probe in die Gleichung ein, dann kommt nicht $0$ heraus.`, short: 'Probe: Der Betrag löst die Gleichung nicht.' },
    },
    {
      id: 'f2',
      text: T`Zweimal: nach $1{,}6\,\mathrm{s}$ und nach $3{,}2\,\mathrm{s}$, einmal für jede Lösung.`,
      misconception: 'phys-mis-negative-zeit-betrag',
      why: { detailed: 'Eine negative Zeit liegt vor dem Abwurf; ihr Betrag beschreibt keinen zweiten Aufprall.', short: 'Der Betrag beschreibt keinen Aufprall.' },
    },
    {
      id: 'f3',
      text: T`$t_2$ ist die Zeit bis zum höchsten Punkt, nur mit Minus.`,
      misconception: 'phys-mis-negative-zeit-betrag',
      why: { detailed: T`Den höchsten Punkt liefert $v = 0$, nicht die Gleichung für den Aufprall. Eine Lösung mit Minus gehört zu einer Zeit vor dem Abwurf.`, short: T`Gipfel: aus $v = 0$.` },
    },
    {
      id: 'f4',
      text: T`Nach $4{,}8\,\mathrm{s}$, denn $3{,}2 + 1{,}6 = 4{,}8$.`,
      misconception: 'phys-mis-negative-zeit-betrag',
      why: { detailed: T`Die Uhr startet beim Abwurf. Was vor $t = 0$ läge, wird nicht dazugezählt.`, short: 'Nichts vor dem Abwurf dazuzählen.' },
    },
  ],
  hint: 'Die Uhr startet beim Abwurf. Was bedeutet dann eine negative Zeit?',
  explanation: {
    detailed: T`Die Ortsfunktion ist eine Parabel, die man auch vor dem Abwurf weiterdenken kann. $t_2 < 0$ ist der Zeitpunkt, zu dem ein Stein auf derselben Bahn vom Wasser aus hätte starten müssen. Für diesen Wurf zählt nur $t_1 \approx 3{,}2\,\mathrm{s}$.`,
    short: T`Nur $t_1 \approx 3{,}2\,\mathrm{s}$ zählt.`,
  },
  cards: [CARD_F.quadratisch],
})

const ZWEI_STEINE = multiAt(3)({
  id: 'ph-b-zwei-steine',
  no: 342,
  fact: 'two-stones',
  part: FALL,
  title: 'Hinauf oder hinunter geworfen',
  prompt: T`Von einer Brücke wird ein Stein mit $v_0$ senkrecht nach oben geworfen, ein zweiter mit gleich großer Geschwindigkeit senkrecht nach unten (ohne Luftwiderstand). Welche Aussagen stimmen?`,
  correct: ['Beide treffen mit gleich großer Geschwindigkeit auf das Wasser.', 'Der nach oben geworfene braucht länger bis zum Wasser.', 'Kommt der erste wieder an der Brücke vorbei, ist er so schnell wie der zweite beim Abwurf.'],
  wrong: [
    { id: 'f1', text: 'Der nach unten geworfene trifft schneller auf das Wasser.', misconception: 'phys-mis-unten-schneller' },
    {
      id: 'f2',
      text: 'Beide brauchen gleich lange bis zum Wasser.',
      misconception: 'phys-mis-unten-schneller',
      why: { detailed: 'Der nach oben geworfene fliegt erst hinauf und wieder zurück; erst danach beginnt der Weg, den der zweite sofort nimmt.', short: 'Der erste fliegt erst hinauf und zurück.' },
    },
    { id: 'f3', text: 'Der nach oben geworfene trifft langsamer auf, weil er erst abbremsen musste.', misconception: 'phys-mis-unten-schneller' },
  ],
  hint: 'Was gilt für den ersten Stein, wenn er auf dem Rückweg wieder an der Brücke vorbeikommt?',
  explanation: {
    detailed: T`Der erste Stein ist auf dem Rückweg an der Brücke wieder $v_0$ schnell, nach unten, genau wie der zweite beim Abwurf. Ab dort fliegen beide gleich weiter und treffen mit derselben Geschwindigkeit $-\sqrt{v_0^2 + 2\,g\,h}$ auf. Der erste braucht dafür aber zusätzlich die Zeit hinauf und zurück, $\frac{2\,v_0}{g}$.`,
    short: 'Gleich schnell, aber der erste später.',
  },
  cards: [CARD_F.quadratisch, CARD_F.wurf],
})

const ZWEI_ZEITEN = single({
  id: 'ph-b-zwei-zeiten',
  no: 343,
  level: 3,
  fact: 'two-times',
  part: FALL,
  title: 'Zwei positive Lösungen',
  prompt: T`Ein Ball wird mit $12\,\mathrm{m/s}$ senkrecht nach oben geworfen. Für die Höhe $5\,\mathrm{m}$ über der Abwurfstelle liefert die quadratische Gleichung $t_1 \approx 1{,}9\,\mathrm{s}$ und $t_2 \approx 0{,}53\,\mathrm{s}$. Was bedeuten sie?`,
  correct: { id: 'r', text: T`Nach $0{,}53\,\mathrm{s}$ ist er auf dem Weg nach oben dort, nach $1{,}9\,\mathrm{s}$ auf dem Rückweg.` },
  wrong: [
    {
      id: 'f1',
      text: T`Nur $0{,}53\,\mathrm{s}$ stimmt; die zweite Lösung ist ein Rechenfehler beim Lösen der quadratischen Gleichung.`,
      misconception: 'phys-mis-zwei-loesungen',
      why: { detailed: 'Setze die zweite Lösung zur Probe ein: Sie erfüllt die Gleichung genauso. Ein Rechenfehler ist sie also nicht. Überlege, wo der Ball zu dieser Zeit ist.', short: 'Probe: Auch die zweite Lösung passt.' },
    },
    {
      id: 'f2',
      text: T`Nur $1{,}9\,\mathrm{s}$ stimmt, denn bei zwei Lösungen zählt immer die größere Zeit.`,
      misconception: 'phys-mis-zwei-loesungen',
      why: { detailed: 'Eine Regel „die größere zählt“ gibt es nicht. Prüfe jede Lösung an der Situation: Wo ist der Ball zu dieser Zeit, und wohin fliegt er?', short: 'Jede Lösung an der Situation prüfen.' },
    },
    {
      id: 'f3',
      text: T`Nach $1{,}9\,\mathrm{s}$ erreicht er den höchsten Punkt.`,
      misconception: 'phys-mis-zwei-loesungen',
      why: { detailed: T`Den höchsten Punkt liefert $v = 0$, also $t_s = \frac{v_0}{g}$. Die Gleichung hier fragt nach der Höhe $5\,\mathrm{m}$.`, short: T`Gipfel: aus $v = 0$.` },
    },
    {
      id: 'f4',
      text: T`Zwischen $0{,}53\,\mathrm{s}$ und $1{,}9\,\mathrm{s}$ bleibt er in dieser Höhe stehen.`,
      misconception: 'phys-mis-gipfel-a-null',
      why: { detailed: T`Der Ball bleibt nie stehen: Er steigt weiter bis zum Gipfel und fällt dann zurück. Nur im Gipfel ist $v$ für einen Augenblick $0$.`, short: 'Der Ball bleibt nie stehen.' },
    },
  ],
  hint: 'Unterhalb des Gipfels kommt der Ball zweimal durch jede Höhe.',
  explanation: {
    detailed: T`Der Ball steigt bis zum Gipfel nach $t_s = \frac{12}{9{,}81}\,\mathrm{s} \approx 1{,}2\,\mathrm{s}$ in $7{,}3\,\mathrm{m}$ Höhe und fällt dann zurück. Die Höhe $5\,\mathrm{m}$ erreicht er zweimal: hinauf nach $0{,}53\,\mathrm{s}$, zurück nach $1{,}9\,\mathrm{s}$. Beide Lösungen sind sinnvoll; welche gemeint ist, sagt die Frage.`,
    short: 'Hinauf und zurück: beide stimmen.',
  },
  cards: [CARD_F.quadratisch],
})

// ---------------------------------------------------------------- Einholen und Treffen (Schritt 2b-1), Nummern ab 61

const EIN = 'einholen'
const CARD_E = { treffen: 'phys-treffen', orte: 'phys-ortsfunktionen-gleichsetzen', anfahren: 'phys-einholen-anfahren' } as const

const ANNAEHERUNG = single({
  id: 'ph-b-annaeherung',
  no: 161,
  level: 1,
  fact: 'closing-speed-toward',
  part: EIN,
  title: 'Aufeinander zu',
  prompt: T`Zwei Radfahrer fahren auf einer geraden Straße aufeinander zu, der eine mit $15\,\mathrm{km/h}$, der andere mit $20\,\mathrm{km/h}$. Um wie viel wird ihr Abstand in jeder Stunde kleiner?`,
  correct: { id: 'r', text: T`um $35\,\mathrm{km}$` },
  wrong: [
    {
      id: 'f1',
      text: T`um $5\,\mathrm{km}$`,
      misconception: 'phys-mis-relativ-differenz',
      why: { detailed: 'Den Unterschied der Geschwindigkeiten braucht man, wenn einer dem anderen hinterherfährt. Hier fahren beide aufeinander zu: Wie weit kommt jeder in einer Stunde?', short: 'Wie weit kommt jeder in einer Stunde?' },
    },
    { id: 'f2', text: T`um $20\,\mathrm{km}$`, misconception: 'phys-mis-relativ-einer' },
    {
      id: 'f3',
      text: T`um $17{,}5\,\mathrm{km}$`,
      misconception: 'phys-mis-relativ-einer',
      why: { detailed: 'Der Mittelwert der beiden Geschwindigkeiten sagt, wie schnell einer im Schnitt wäre. Hier bewegen sich aber beide gleichzeitig, und jeder nimmt dem Abstand ein eigenes Stück weg.', short: 'Beide nehmen dem Abstand ein Stück weg.' },
    },
    {
      id: 'f4',
      text: T`um $15\,\mathrm{km}$`,
      misconception: 'phys-mis-relativ-einer',
      why: { detailed: 'Auch der schnellere fährt in dieser Stunde weiter auf den anderen zu. Wie weit kommt jeder, und wie viel bleibt dann vom Abstand übrig?', short: 'Auch der schnellere fährt weiter.' },
    },
  ],
  hint: 'Wie weit kommt jeder in einer Stunde, und in welche Richtung?',
  explanation: {
    detailed: T`In einer Stunde fährt der eine $15\,\mathrm{km}$, der andere $20\,\mathrm{km}$, beide auf den anderen zu. Der Abstand schrumpft also um $15\,\mathrm{km} + 20\,\mathrm{km} = 35\,\mathrm{km}$.`,
    short: T`$15\,\mathrm{km} + 20\,\mathrm{km} = 35\,\mathrm{km}$`,
  },
  cards: [CARD_E.treffen],
})

const HINTERHER = single({
  id: 'ph-b-hinterher',
  no: 162,
  level: 1,
  fact: 'closing-speed-behind',
  part: EIN,
  title: 'Hinterher',
  prompt: T`Ein Radfahrer fährt mit $20\,\mathrm{km/h}$ hinter einem Wanderer her, der mit $5\,\mathrm{km/h}$ in dieselbe Richtung geht. Um wie viel kommt der Radfahrer dem Wanderer in jeder Stunde näher?`,
  correct: { id: 'r', text: T`um $15\,\mathrm{km}$` },
  wrong: [
    { id: 'f1', text: T`um $25\,\mathrm{km}$`, misconception: 'phys-mis-relativ-summe' },
    { id: 'f2', text: T`um $20\,\mathrm{km}$`, misconception: 'phys-mis-relativ-einer' },
    {
      id: 'f3',
      text: T`um $12{,}5\,\mathrm{km}$`,
      misconception: 'phys-mis-relativ-einer',
      why: { detailed: 'Ein Mittelwert der Geschwindigkeiten beschreibt keinen der beiden. Frage dich: Wie weit kommt jeder in einer Stunde, und wie ändert sich dadurch der Abstand?', short: 'Wie weit kommt jeder in einer Stunde?' },
    },
    {
      id: 'f4',
      text: T`um $5\,\mathrm{km}$`,
      misconception: 'phys-mis-relativ-einer',
      why: { detailed: 'So weit geht der Wanderer in einer Stunde. Der Radfahrer kommt in derselben Zeit aber viel weiter; entscheidend ist, wie sich der Abstand zwischen beiden ändert.', short: 'Wie ändert sich der Abstand?' },
    },
  ],
  hint: 'Der Wanderer bleibt nicht stehen. Wie weit kommt er in derselben Stunde?',
  explanation: {
    detailed: T`In einer Stunde fährt der Radfahrer $20\,\mathrm{km}$, der Wanderer geht aber $5\,\mathrm{km}$ weiter. Der Abstand schrumpft nur um den Unterschied: $20\,\mathrm{km} - 5\,\mathrm{km} = 15\,\mathrm{km}$.`,
    short: T`$20\,\mathrm{km} - 5\,\mathrm{km} = 15\,\mathrm{km}$`,
  },
  cards: [CARD_E.treffen],
})

const TREFFPUNKT = single({
  id: 'ph-b-treffpunkt',
  no: 163,
  level: 1,
  fact: 'meeting-point',
  part: EIN,
  title: 'Wo treffen sie sich?',
  prompt: T`Zwei Wanderinnen sind $6\,\mathrm{km}$ voneinander entfernt und gehen gleichzeitig aufeinander zu, die eine mit $4\,\mathrm{km/h}$, die andere mit $2\,\mathrm{km/h}$. Wann und wo treffen sie sich?`,
  correct: { id: 'r', text: T`nach $1\,\mathrm{h}$, $4\,\mathrm{km}$ vom Start der schnelleren entfernt` },
  wrong: [
    { id: 'f1', text: T`nach $1\,\mathrm{h}$ in der Mitte`, misconception: 'phys-mis-treffpunkt-mitte' },
    { id: 'f2', text: T`nach $3\,\mathrm{h}$, weil sie sich nur mit $2\,\mathrm{km/h}$ näher kommen`, misconception: 'phys-mis-relativ-differenz' },
    { id: 'f3', text: T`nach $1{,}5\,\mathrm{h}$ am Start der langsameren`, misconception: 'phys-mis-relativ-einer' },
    {
      id: 'f4',
      text: T`nach $1\,\mathrm{h}$, $2\,\mathrm{km}$ vom Start der schnelleren entfernt`,
      misconception: 'phys-mis-treffpunkt-mitte',
      why: { detailed: 'Bis zum Treffen sind beide gleich lange unterwegs. Wer schneller geht, kommt in dieser Zeit weiter von seinem Start weg, nicht weniger weit.', short: 'Die schnellere kommt weiter.' },
    },
  ],
  hint: 'Um wie viel schrumpft der Abstand in einer Stunde? Und wie weit kommt jede in dieser Zeit?',
  explanation: {
    detailed: T`Der Abstand schrumpft je Stunde um $4\,\mathrm{km} + 2\,\mathrm{km} = 6\,\mathrm{km}$: Nach $t = \frac{6\,\mathrm{km}}{6\,\mathrm{km/h}} = 1\,\mathrm{h}$ treffen sie sich. Die schnellere ist bis dahin $4\,\mathrm{km}$ gegangen, die langsamere $2\,\mathrm{km}$; zusammen sind das die $6\,\mathrm{km}$.`,
    short: T`$1\,\mathrm{h}$, $4\,\mathrm{km}$ vom Start der schnelleren`,
  },
  cards: [CARD_E.treffen],
})

const SCHNITTPUNKT = single({
  id: 'ph-b-schnittpunkt',
  no: 164,
  level: 1,
  fact: 'xt-intersection',
  part: EIN,
  title: 'Schnittpunkt im Diagramm',
  prompt: T`Zwei Körper bewegen sich auf derselben Achse. In ihrem gemeinsamen $x$-$t$-Diagramm schneiden sich die beiden Kurven. Was bedeutet der Schnittpunkt?`,
  correct: { id: 'r', text: 'Beide sind zur selben Zeit am selben Ort.' },
  wrong: [
    { id: 'f1', text: 'Beide sind dort gleich schnell.', misconception: 'phys-mis-schnittpunkt-geschwindigkeit' },
    { id: 'f2', text: 'Beide haben bis dahin gleich viel Weg zurückgelegt.', misconception: 'phys-mis-ort-weg' },
    {
      id: 'f3',
      text: 'Dort bleibt einer der beiden stehen.',
      misconception: 'phys-mis-schnittpunkt-geschwindigkeit',
      why: { detailed: T`Stillstand erkennt man im $x$-$t$-Diagramm an einem waagerechten Stück. Ein Schnittpunkt sagt etwas über beide Kurven zugleich: Welche Größe steht auf der senkrechten Achse?`, short: 'Welche Größe steht auf der senkrechten Achse?' },
    },
    {
      id: 'f4',
      text: 'Beide sind bis dahin gleich lange unterwegs.',
      misconception: 'phys-mis-ort-weg',
      why: { detailed: 'Wie lange jeder unterwegs ist, hängt davon ab, wann er gestartet ist. Ein Punkt im Diagramm gibt eine Zeit auf der gemeinsamen Uhr und einen Ort an.', short: 'Was gibt ein Punkt im Diagramm an?' },
    },
  ],
  hint: T`Auf der senkrechten Achse steht der Ort, auf der waagerechten die Zeit.`,
  explanation: {
    detailed: T`Ein Punkt im $x$-$t$-Diagramm ist ein Ort zu einer Zeit. Liegt er auf beiden Kurven, sind beide Körper zu dieser Zeit an diesem Ort: Dort treffen sie sich. Gleich schnell wären sie, wo die Kurven gleich steil sind.`,
    short: 'Selbe Zeit, selber Ort.',
  },
  cards: [CARD_E.treffen],
})

const GEMEINSAME_UHR = multiAt(2)({
  id: 'ph-b-gemeinsame-uhr',
  no: 261,
  fact: 'one-clock',
  part: EIN,
  title: 'Eine Uhr für beide',
  prompt: 'Ein Lkw fährt um 10:00 Uhr an einer Ausfahrt vorbei, ein schnelleres Auto um 10:05 Uhr, beide gleichförmig in dieselbe Richtung. Du willst ausrechnen, wann das Auto den Lkw einholt. Was brauchst du dafür?',
  correct: ['Eine Achse mit einem Nullpunkt für beide Fahrzeuge, etwa an der Ausfahrt.', 'Eine Uhr für beide, etwa $t = 0$ um 10:00 Uhr.', T`Beim Auto $t - t_0$ mit $t_0 = 5\,\mathrm{min}$.`],
  wrong: [
    { id: 'f1', text: 'Für jedes Fahrzeug eine eigene Uhr, die bei seiner Vorbeifahrt startet.', misconception: 'phys-mis-eigene-uhr' },
    {
      id: 'f2',
      text: T`Beim Auto $t + t_0$, weil es später kommt.`,
      misconception: 'phys-mis-spaeter-start-t',
      why: { detailed: T`Probe: Um 10:05 Uhr, also bei $t = t_0$, ist das Auto gerade an der Ausfahrt. Mit $t + t_0$ wäre es dort schon $2\,t_0$ lang unterwegs.`, short: T`Probe mit $t = t_0$.` },
    },
    { id: 'f3', text: 'Die Massen der beiden Fahrzeuge.', misconception: 'phys-mis-masse-noetig' },
  ],
  hint: 'Gleichsetzen heißt: zur selben Zeit am selben Ort. Was muss dafür für beide gleich sein?',
  explanation: {
    detailed: T`Orte und Zeiten lassen sich nur vergleichen, wenn sie für beide gleich gemessen werden: ein Nullpunkt, eine Uhr. Das Auto ist zur Zeit $t$ erst $t - t_0$ lang unterwegs. Die Massen spielen für die Bewegung keine Rolle.`,
    short: T`Ein Nullpunkt, eine Uhr, beim Auto $t - t_0$.`,
  },
  cards: [CARD_E.orte],
})

const SPAETER_START = single({
  id: 'ph-b-spaeter-start',
  no: 262,
  level: 2,
  fact: 'later-start',
  part: EIN,
  title: 'Später gestartet',
  prompt: T`Ein Bus fährt um 8:00 Uhr an einer Haltestelle los, gleichförmig mit $v_\mathrm{B}$. Ein Auto startet um 8:10 Uhr an derselben Haltestelle, gleichförmig mit $v_\mathrm{A}$. Die Uhr zeigt $t = 0$ um 8:00 Uhr. Welche Ortsfunktion hat das Auto ab seinem Start?`,
  correct: { id: 'r', text: T`$x_\mathrm{A}(t) = v_\mathrm{A}\,(t - 10\,\mathrm{min})$` },
  wrong: [
    { id: 'f1', text: T`$x_\mathrm{A}(t) = v_\mathrm{A}\,t$`, misconception: 'phys-mis-spaeter-start-t' },
    {
      id: 'f2',
      text: T`$x_\mathrm{A}(t) = v_\mathrm{A}\,(t + 10\,\mathrm{min})$`,
      misconception: 'phys-mis-spaeter-start-t',
      why: { detailed: T`Probe: Um 8:10 Uhr fährt das Auto erst los, sein Ort muss dann $0$ sein. Setze $t = 10\,\mathrm{min}$ ein und prüfe, was herauskommt.`, short: T`Probe mit $t = 10\,\mathrm{min}$.` },
    },
    {
      id: 'f3',
      text: T`$x_\mathrm{A}(t) = v_\mathrm{A}\,t - 10\,\mathrm{min}$`,
      misconception: 'phys-mis-spaeter-start-t',
      why: { detailed: T`Prüfe die Einheiten: $v_\mathrm{A}\,t$ ist eine Länge, $10\,\mathrm{min}$ eine Zeit. Beides lässt sich nicht voneinander abziehen. Die Zeitverschiebung gehört zu $t$.`, short: 'Länge minus Zeit geht nicht.' },
    },
    {
      id: 'f4',
      text: T`$x_\mathrm{A}(t) = v_\mathrm{A}\,(t - 8{:}10\,\text{Uhr})$`,
      misconception: 'phys-mis-uhrzeit-einsetzen',
      why: { detailed: T`$t$ ist eine Zeitspanne auf der gemeinsamen Uhr, keine Uhrzeit. Von einer Zeitspanne lässt sich keine Uhrzeit abziehen. Welcher Wert von $t$ gehört zu 8:10 Uhr?`, short: T`$t$ ist eine Zeitspanne, keine Uhrzeit.` },
    },
  ],
  hint: T`Bei $t = 10\,\mathrm{min}$ steht das Auto noch an der Haltestelle.`,
  explanation: {
    detailed: T`Zur Zeit $t$ ist das Auto erst $t - 10\,\mathrm{min}$ lang unterwegs: $x_\mathrm{A}(t) = v_\mathrm{A}\,(t - 10\,\mathrm{min})$, gültig ab $t = 10\,\mathrm{min}$. Probe: Bei $t = 10\,\mathrm{min}$ ist $x_\mathrm{A} = 0$, das Auto steht an der Haltestelle.`,
    short: T`$v_\mathrm{A}\,(t - 10\,\mathrm{min})$`,
  },
  cards: [CARD_E.orte],
})

const NEGATIVE_EINHOLZEIT = single({
  id: 'ph-b-negative-einholzeit',
  no: 263,
  level: 2,
  fact: 'negative-catch-time',
  part: EIN,
  title: 'Negative Einholzeit',
  prompt: T`Zwei Läufer bewegen sich gleichförmig in dieselbe Richtung; der vordere ist schneller. Wer die Ortsfunktionen gleichsetzt, bekommt $t = -40\,\mathrm{s}$. Was heißt das?`,
  correct: { id: 'r', text: T`Nach dem Start holt keiner den anderen ein; am selben Ort wären sie $40\,\mathrm{s}$ vor dem Start gewesen.` },
  wrong: [
    {
      id: 'f1',
      text: T`Der hintere holt den vorderen nach $40\,\mathrm{s}$ ein; das Minus kommt nur von der Achse.`,
      misconception: 'phys-mis-negative-zeit-betrag',
      why: { detailed: 'Das Minus steht vor einer Zeit, nicht vor einem Ort oder einer Geschwindigkeit. Eine negative Zeit liegt vor dem Start; ihr Betrag beschreibt nichts, was nach dem Start geschieht.', short: 'Das Minus gehört zur Zeit.' },
    },
    {
      id: 'f2',
      text: 'Das ist sicher ein Rechenfehler: Eine Zeit kann nicht negativ sein.',
      misconception: 'phys-mis-negative-zeit-betrag',
      why: { detailed: 'Negative Zeiten gibt es: Sie liegen vor dem Zeitpunkt, an dem die Uhr auf $0$ steht. Ob die Rechnung stimmt, zeigt eine Probe; was die Zahl bedeutet, zeigt die Situation.', short: 'Negative Zeiten liegen vor dem Nullpunkt der Uhr.' },
    },
    {
      id: 'f3',
      text: T`Sie treffen sich nach $40\,\mathrm{s}$, aber hinter dem Startpunkt.`,
      misconception: 'phys-mis-negative-zeit-betrag',
      why: { detailed: 'Überlege, wie sich der Abstand entwickelt, wenn der vordere schneller ist: Wird er nach dem Start größer oder kleiner?', short: 'Wächst oder schrumpft der Abstand?' },
    },
    {
      id: 'f4',
      text: T`Der vordere wird nach $40\,\mathrm{s}$ langsamer.`,
      misconception: 'phys-mis-negativ-langsamer',
      why: { detailed: 'Beide laufen gleichförmig, ihre Geschwindigkeiten ändern sich nicht. Das Minus gehört zu einer Zeit, nicht zu einer Geschwindigkeit.', short: 'Das Minus gehört zur Zeit.' },
    },
  ],
  hint: 'Der vordere ist schneller. Wird der Abstand nach dem Start größer oder kleiner?',
  explanation: {
    detailed: 'Weil der vordere schneller ist, wächst der Abstand nach dem Start immer weiter: Ein Einholen gibt es nicht. Die negative Lösung sagt, wann beide am selben Ort gewesen wären, wenn sie schon vor dem Start so gelaufen wären.',
    short: 'Kein Einholen nach dem Start.',
  },
  cards: [CARD_E.orte],
})

const IM_AUGENBLICK = single({
  id: 'ph-b-im-augenblick',
  no: 264,
  level: 2,
  fact: 'at-catch-up',
  part: EIN,
  title: 'Im Augenblick des Einholens',
  prompt: 'Ein Moped holt einen Radfahrer ein; beide fahren gleichförmig in dieselbe Richtung. Was gilt in dem Augenblick, in dem das Moped den Radfahrer einholt?',
  correct: { id: 'r', text: 'Beide sind am selben Ort, und das Moped ist schneller.' },
  wrong: [
    {
      id: 'f1',
      text: 'Beide sind am selben Ort und gleich schnell.',
      misconception: 'phys-mis-einholen-gleich-schnell',
      why: { detailed: 'Beide fahren gleichförmig, ihre Geschwindigkeiten ändern sich also nie. Vergleiche, wie schnell jeder schon vor dem Einholen gewesen sein muss.', short: 'Die Geschwindigkeiten ändern sich nie.' },
    },
    {
      id: 'f2',
      text: 'Das Moped ist dort langsamer als der Radfahrer.',
      misconception: 'phys-mis-einholen-gleich-schnell',
      why: { detailed: 'Vergleiche, wo das Moped kurz vor und kurz nach dem Einholen ist. Was muss dafür für die Geschwindigkeiten gelten?', short: 'Vorher und nachher vergleichen.' },
    },
    {
      id: 'f3',
      text: 'Das Moped wird langsamer, bis es so schnell ist wie der Radfahrer.',
      misconception: 'phys-mis-einholen-gleich-schnell',
      why: { detailed: 'Beide fahren gleichförmig, ihre Geschwindigkeiten ändern sich gar nicht. Am selben Ort zu sein heißt nicht, gleich schnell zu sein.', short: 'Gleichförmig: Die Geschwindigkeit bleibt.' },
    },
    {
      id: 'f4',
      text: 'Der Abstand zwischen beiden ist dort am größten.',
      misconception: 'phys-mis-einholen-gleich-schnell',
      why: { detailed: 'Überlege, wie sich der Abstand kurz vor und kurz nach dem Einholen verändert.', short: 'Wie ändert sich der Abstand?' },
    },
  ],
  hint: 'Was ändert sich, wenn das Moped den Radfahrer einholt, und was nicht?',
  explanation: {
    detailed: 'Einholen heißt: zur selben Zeit am selben Ort; der Abstand ist dort $0$. Kurz vorher war das Moped hinten, kurz danach ist es vorn; das geht nur, weil es schneller ist. Weil beide gleichförmig fahren, war das Moped schon die ganze Zeit schneller.',
    short: 'Selber Ort, das Moped ist schneller.',
  },
  cards: [CARD_E.orte],
})

const DOPPELT_BEIM_EINHOLEN = single({
  id: 'ph-b-doppelt-beim-einholen',
  no: 361,
  level: 3,
  fact: 'double-speed-at-catch',
  part: EIN,
  title: 'Wie schnell beim Einholen?',
  prompt: T`Ein Auto fährt an einer Ampel aus dem Stand los, im selben Augenblick fährt ein Lkw mit gleichbleibend $15\,\mathrm{m/s}$ an ihm vorbei. Das Auto beschleunigt gleichmäßig, bis es den Lkw einholt. Wie schnell ist das Auto dann?`,
  correct: { id: 'r', text: T`$30\,\mathrm{m/s}$, egal wie stark es beschleunigt` },
  wrong: [
    { id: 'f1', text: T`$15\,\mathrm{m/s}$, so schnell wie der Lkw`, misconception: 'phys-mis-einholen-gleich-schnell' },
    { id: 'f2', text: 'Das hängt davon ab, wie stark das Auto beschleunigt.', misconception: 'phys-mis-a-gross-schnell' },
    {
      id: 'f3',
      text: T`$21{,}2\,\mathrm{m/s}$, also $\sqrt{2}$-mal so schnell wie der Lkw`,
      misconception: 'phys-mis-einholen-gleich-schnell',
      why: { detailed: 'Vergleiche die mittleren Geschwindigkeiten: Beide legen bis zum Einholen denselben Weg in derselben Zeit zurück. Wie hängt beim Anfahren aus dem Stand die mittlere Geschwindigkeit mit der Endgeschwindigkeit zusammen?', short: 'Vergleiche die mittleren Geschwindigkeiten.' },
    },
    {
      id: 'f4',
      text: T`$60\,\mathrm{m/s}$`,
      misconception: 'phys-mis-einholen-gleich-schnell',
      why: { detailed: 'Beim Anfahren aus dem Stand wächst die Geschwindigkeit gleichmäßig von $0$ an. Wie schnell ist der Körper dann im Mittel, verglichen mit seiner Endgeschwindigkeit?', short: 'Mittel und Ende beim Anfahren vergleichen.' },
    },
  ],
  hint: 'Bis zum Einholen fahren beide gleich lange und gleich weit. Was heißt das für ihre mittleren Geschwindigkeiten?',
  explanation: {
    detailed: T`Beide fahren von der Ampel bis zum Einholpunkt in derselben Zeit: Ihre mittleren Geschwindigkeiten sind gleich, $15\,\mathrm{m/s}$. Beim Anfahren aus dem Stand ist die mittlere Geschwindigkeit die Hälfte der Endgeschwindigkeit, $\bar v = \frac{0 + v}{2}$. Also ist das Auto am Ende $30\,\mathrm{m/s}$ schnell. Wie stark es beschleunigt, ändert nur, wann und wo das passiert.`,
    short: T`$\frac{0 + v}{2} = 15\,\mathrm{m/s}$, also $v = 30\,\mathrm{m/s}$.`,
  },
  cards: [CARD_E.anfahren],
})

const GROESSTER_ABSTAND = single({
  id: 'ph-b-groesster-abstand',
  no: 362,
  level: 3,
  fact: 'max-gap',
  part: EIN,
  title: 'Größter Abstand',
  prompt: 'Ein Streifenwagen fährt aus dem Stand los, als ein Motorrad mit gleichbleibender Geschwindigkeit an ihm vorbeifährt, und beschleunigt gleichmäßig hinterher. Wann ist der Abstand zwischen beiden am größten?',
  correct: { id: 'r', text: 'wenn der Streifenwagen so schnell ist wie das Motorrad' },
  wrong: [
    {
      id: 'f1',
      text: 'im Augenblick des Anfahrens',
      misconception: 'phys-mis-abstand-start',
      why: { detailed: 'Überlege, wer kurz nach dem Anfahren schneller ist und was das für den Abstand bedeutet.', short: 'Wer ist kurz nach dem Anfahren schneller?' },
    },
    {
      id: 'f2',
      text: 'kurz bevor der Streifenwagen das Motorrad einholt',
      misconception: 'phys-mis-abstand-start',
      why: { detailed: 'Kurz vor dem Einholen ist der Streifenwagen schon schneller, der Abstand schrumpft also gerade. Wann hört er auf zu wachsen?', short: 'Kurz vor dem Einholen schrumpft der Abstand.' },
    },
    {
      id: 'f3',
      text: 'wenn beide am selben Ort sind',
      misconception: 'phys-mis-schnittpunkt-geschwindigkeit',
      why: { detailed: 'Am selben Ort ist der Abstand $0$, also am kleinsten. Gesucht ist der Augenblick, in dem er aufhört zu wachsen.', short: 'Am selben Ort ist der Abstand $0$.' },
    },
    {
      id: 'f4',
      text: 'wenn der Streifenwagen halb so schnell ist wie das Motorrad',
      misconception: 'phys-mis-abstand-start',
      why: { detailed: 'Bei halber Geschwindigkeit fährt das Motorrad dem Streifenwagen noch davon. Was passiert in diesem Augenblick mit dem Abstand?', short: 'Was passiert gerade mit dem Abstand?' },
    },
  ],
  hint: 'Solange das Motorrad schneller ist, wächst der Abstand. Wann ändert sich das?',
  explanation: {
    detailed: T`Am Anfang ist der Streifenwagen langsamer: Der Abstand wächst. Sobald er schneller ist, schrumpft der Abstand. Am größten ist er dazwischen, wenn beide gleich schnell sind; im $v$-$t$-Diagramm schneiden sich dort die beiden Geraden.`,
    short: 'Bei gleicher Geschwindigkeit.',
  },
  cards: [CARD_E.anfahren],
})

const VOR_DEM_START = single({
  id: 'ph-b-vor-dem-start',
  no: 363,
  level: 3,
  fact: 'root-before-start',
  part: EIN,
  title: 'Eine Lösung vor dem Start',
  prompt: T`Ein Radfahrer fährt mit $5\,\mathrm{m/s}$ an einer Ampel vorbei; $4\,\mathrm{s}$ später fährt dort ein Motorrad aus dem Stand los und beschleunigt mit $1{,}5\,\mathrm{m/s^2}$. Die Zeit $t$ zählt ab dem Radfahrer an der Ampel. Die quadratische Gleichung für das Einholen liefert $t_1 \approx 13{,}5\,\mathrm{s}$ und $t_2 \approx 1{,}2\,\mathrm{s}$. Was bedeutet $t_2$?`,
  correct: { id: 'r', text: T`Nichts Wirkliches: Bis $4\,\mathrm{s}$ steht das Motorrad noch, seine Parabel gilt dort nicht.` },
  wrong: [
    {
      id: 'f1',
      text: 'Das Motorrad überholt den Radfahrer zweimal.',
      misconception: 'phys-mis-parabel-vor-start',
      why: { detailed: 'Überholen heißt: erst hinten, dann vorn. Prüfe für jede Lösung, wo das Motorrad zu dieser Zeit wirklich ist und ob es schon fährt.', short: 'Prüfe jede Lösung an der Situation.' },
    },
    {
      id: 'f2',
      text: T`Das Motorrad holt den Radfahrer schon nach $1{,}2\,\mathrm{s}$ ein.`,
      misconception: 'phys-mis-parabel-vor-start',
      why: { detailed: 'Lies im Text nach, wann das Motorrad losfährt, und vergleiche mit dieser Zeit.', short: 'Wann fährt das Motorrad los?' },
    },
    {
      id: 'f3',
      text: T`Nach $1{,}2\,\mathrm{s}$ ist der Abstand am größten.`,
      misconception: 'phys-mis-parabel-vor-start',
      why: { detailed: T`Prüfe, was bei $1{,}2\,\mathrm{s}$ wirklich passiert: Wo ist das Motorrad, und wie schnell ist es? Eine Lösung der Gleichung ist ein Zeitpunkt, an dem beide Ortsfunktionen denselben Wert haben.`, short: 'Wo ist das Motorrad bei 1,2 s wirklich?' },
    },
    {
      id: 'f4',
      text: T`Bei $1{,}2\,\mathrm{s}$ fährt das Motorrad los.`,
      misconception: 'phys-mis-parabel-vor-start',
      why: { detailed: 'Wann das Motorrad losfährt, steht schon im Text. Eine Lösung der Gleichung ist ein Zeitpunkt, an dem beide Ortsfunktionen denselben Wert haben.', short: 'Der Start steht im Text.' },
    },
  ],
  hint: T`Ab wann gilt die Ortsfunktion $x_\mathrm{M}(t) = 0{,}75\,(t - 4)^2$?`,
  explanation: {
    detailed: T`Die Ortsfunktion des Motorrads, $x_\mathrm{M}(t) = 0{,}75\,(t - 4)^2$, gilt erst ab $t_0 = 4\,\mathrm{s}$; vorher steht das Motorrad an der Ampel. Rechnerisch schneidet die Parabel die Gerade des Radfahrers auch bei $1{,}2\,\mathrm{s}$, aber zu dieser Zeit fährt das Motorrad gar nicht. Eingeholt wird nur einmal, nach $13{,}5\,\mathrm{s}$.`,
    short: T`Vor $t_0$ steht das Motorrad.`,
  },
  cards: [CARD_E.anfahren],
})

const ANFAHREN_AUSSAGEN = multiAt(3)({
  id: 'ph-b-anfahren-aussagen',
  no: 364,
  fact: 'start-from-rest-facts',
  part: EIN,
  title: 'Anfahren und Einholen',
  prompt: 'Ein Auto fährt an einer Ampel aus dem Stand los und beschleunigt gleichmäßig; im selben Augenblick fährt ein Radfahrer mit gleichbleibender Geschwindigkeit an ihm vorbei. Welche Aussagen stimmen bis zum Einholen?',
  correct: ['Zuerst wächst der Abstand, dann schrumpft er.', 'Bis zum Einholen haben beide dieselbe mittlere Geschwindigkeit.', T`Im $x$-$t$-Diagramm schneiden sich Gerade und Parabel beim Einholen.`],
  wrong: [
    { id: 'f1', text: 'Beim Einholen sind beide gleich schnell.', misconception: 'phys-mis-einholen-gleich-schnell' },
    { id: 'f2', text: 'Der Abstand wird vom Anfahren an kleiner.', misconception: 'phys-mis-abstand-start' },
    { id: 'f3', text: T`Im $v$-$t$-Diagramm schneiden sich die beiden Geraden beim Einholen.`, misconception: 'phys-mis-schnittpunkt-geschwindigkeit' },
  ],
  hint: 'Vergleiche zuerst, wer am Anfang schneller ist, und dann, wer am Ende schneller ist.',
  explanation: {
    detailed: T`Am Anfang ist der Radfahrer schneller, der Abstand wächst; später ist das Auto schneller, der Abstand schrumpft. Beim Einholen sind beide am selben Ort: Die Kurven im $x$-$t$-Diagramm schneiden sich. Weil beide bis dahin gleich lange und gleich weit gefahren sind, ist ihre mittlere Geschwindigkeit gleich. Im $v$-$t$-Diagramm schneiden sich die Geraden früher, beim größten Abstand.`,
    short: 'Abstand erst wachsend, dann schrumpfend; gleiche mittlere Geschwindigkeit.',
  },
  cards: [CARD_E.anfahren],
})

// ---------------------------------------------------------------- Bewegung in Abschnitten (Schritt 2b-2), Nummern ab 81

const ABS = 'abschnitte'
const CARD_A = { abschnitte: 'phys-abschnitte', diagramme: 'phys-abschnitte-diagramme', senkrecht: 'phys-abschnitte-senkrecht', grenzen: 'phys-fahrt-grenzen' } as const

const ABS_STARTWERT = single({
  id: 'ph-b-abs-startwert',
  no: 181,
  level: 1,
  fact: 'section-start-value',
  part: ABS,
  title: 'Startwert des nächsten Abschnitts',
  prompt: T`Ein Bus fährt aus dem Stand an und ist nach $10\,\mathrm{s}$ genau $12\,\mathrm{m/s}$ schnell. Danach fährt er mit gleichbleibender Geschwindigkeit weiter. Mit welcher Geschwindigkeit beginnt der zweite Abschnitt?`,
  correct: { id: 'r', text: T`mit $12\,\mathrm{m/s}$` },
  wrong: [
    {
      id: 'f1',
      text: T`mit $0\,\mathrm{m/s}$, weil ein neuer Abschnitt beginnt`,
      misconception: 'phys-mis-startwert-null',
      why: { detailed: 'Der Bus hält an der Grenze nicht an. Wie schnell ist er im letzten Augenblick des Anfahrens?', short: 'Der Bus hält an der Grenze nicht an.' },
    },
    {
      id: 'f2',
      text: T`mit $6\,\mathrm{m/s}$, der mittleren Geschwindigkeit beim Anfahren`,
      misconception: 'phys-mis-v-springt',
      why: { detailed: 'Die mittlere Geschwindigkeit beschreibt das ganze Anfahren, nicht sein Ende. Am Ende des Anfahrens ist der Bus schneller als im Mittel.', short: 'Gefragt ist das Ende, nicht der Mittelwert.' },
    },
    {
      id: 'f3',
      text: 'mit einer neuen Geschwindigkeit, die erst der zweite Abschnitt festlegt',
      misconception: 'phys-mis-v-springt',
      why: { detailed: 'Der zweite Abschnitt legt nur fest, wie sich die Geschwindigkeit danach ändert. Womit fängt er an?', short: 'Womit fängt der zweite Abschnitt an?' },
    },
    {
      id: 'f4',
      text: T`mit $1{,}2\,\mathrm{m/s}$, so stark wurde er beschleunigt`,
      misconception: 'phys-mis-at-wie-vt',
      why: { detailed: T`$1{,}2\,\mathrm{m/s^2}$ wäre eine Beschleunigung: So viel kommt in jeder Sekunde dazu. Gefragt ist die Geschwindigkeit selbst.`, short: 'Gefragt ist die Geschwindigkeit, nicht ihre Änderung.' },
    },
  ],
  hint: 'Wie schnell ist der Bus im Augenblick, in dem er aufhört zu beschleunigen?',
  explanation: {
    detailed: T`Der Endwert des ersten Abschnitts ist der Startwert des zweiten: Der Bus ist am Ende des Anfahrens $12\,\mathrm{m/s}$ schnell und fährt mit genau dieser Geschwindigkeit weiter. Ohne Stoß springt die Geschwindigkeit nicht.`,
    short: 'Endwert des einen = Startwert des nächsten.',
  },
  cards: [CARD_A.abschnitte],
})

const ABS_GLEICH_VT = single({
  id: 'ph-b-abs-gleich-vt',
  no: 182,
  level: 1,
  fact: 'section-uniform-vt',
  part: ABS,
  title: T`Gleichförmig im $v$-$t$-Diagramm`,
  prompt: T`Wie sieht ein Abschnitt, in dem ein Auto mit gleichbleibender Geschwindigkeit fährt, im $v$-$t$-Diagramm aus?`,
  correct: { id: 'r', text: 'als waagerechte Strecke über der Zeitachse' },
  wrong: [
    {
      id: 'f1',
      text: 'als steigende Gerade',
      misconception: 'phys-mis-gleichfoermig-beschleunigt',
      why: { detailed: 'Eine steigende Gerade hieße: Das Auto wird in jeder Sekunde um gleich viel schneller. Was sagt „gleichbleibend“?', short: 'Eine steigende Gerade hieße: immer schneller.' },
    },
    {
      id: 'f2',
      text: 'als Strecke auf der Zeitachse',
      misconception: 'phys-mis-at-wie-vt',
      why: { detailed: T`Auf der Zeitachse liegt im $v$-$t$-Diagramm nur, wer steht. Das Auto fährt aber. Was auf der Zeitachse liegen kann, ist seine Beschleunigung, im $a$-$t$-Diagramm.`, short: 'Das Auto steht nicht.' },
    },
    {
      id: 'f3',
      text: 'als Parabel',
      misconception: 'phys-mis-gleichfoermig-beschleunigt',
      why: { detailed: T`Eine Parabel gehört zum Ort eines Körpers, der gleichmäßig beschleunigt. Hier ändert sich die Geschwindigkeit gar nicht.`, short: 'Hier ändert sich die Geschwindigkeit nicht.' },
    },
    {
      id: 'f4',
      text: 'als senkrechter Strich',
      misconception: 'phys-mis-v-springt',
      why: { detailed: 'Ein senkrechter Strich hieße: in einem einzigen Augenblick viele Geschwindigkeiten. Der Abschnitt dauert aber eine Weile.', short: 'Der Abschnitt dauert eine Weile.' },
    },
  ],
  hint: 'Was ändert sich an der Geschwindigkeit, während die Zeit vergeht?',
  explanation: {
    detailed: T`Bleibt die Geschwindigkeit gleich, hat die Kurve im $v$-$t$-Diagramm in diesem Abschnitt überall dieselbe Höhe: eine waagerechte Strecke über der Zeitachse. Im $x$-$t$-Diagramm ist derselbe Abschnitt eine schräge Gerade, im $a$-$t$-Diagramm liegt er auf der Achse.`,
    short: 'Waagerecht, auf der Höhe der Geschwindigkeit.',
  },
  cards: [CARD_A.diagramme],
})

const ABS_GRENZE = single({
  id: 'ph-b-abs-grenze',
  no: 183,
  level: 1,
  fact: 'two-limits-smaller',
  part: ABS,
  title: 'Zwei Grenzen',
  prompt: T`Ein Traktor schafft höchstens $40\,\mathrm{km/h}$. Auf der Landstraße sind $100\,\mathrm{km/h}$ erlaubt. Wie schnell fährt er dort höchstens?`,
  correct: { id: 'r', text: T`$40\,\mathrm{km/h}$` },
  wrong: [
    { id: 'f1', text: T`$100\,\mathrm{km/h}$`, misconception: 'phys-mis-groessere-grenze' },
    {
      id: 'f2',
      text: T`$70\,\mathrm{km/h}$, das Mittel aus beiden`,
      misconception: 'phys-mis-grenzen-verrechnet',
      why: { detailed: 'Ein Mittelwert ist keine Grenze. Prüfe: Darf er so schnell fahren, und kann er es?', short: 'Darf er so schnell, und kann er es?' },
    },
    {
      id: 'f3',
      text: T`$60\,\mathrm{km/h}$, der Unterschied`,
      misconception: 'phys-mis-grenzen-verrechnet',
      why: { detailed: 'Der Unterschied der beiden Werte ist keine Geschwindigkeit, die irgendwo gilt. Prüfe jede Grenze für sich.', short: 'Prüfe jede Grenze für sich.' },
    },
    {
      id: 'f4',
      text: T`$140\,\mathrm{km/h}$, beide zusammen`,
      misconception: 'phys-mis-grenzen-verrechnet',
      why: { detailed: 'Zwei Grenzen addieren sich nicht. Jede für sich sagt, wie schnell es höchstens geht.', short: 'Grenzen addieren sich nicht.' },
    },
  ],
  hint: 'Er darf nicht schneller als erlaubt, und er kann nicht schneller, als der Motor schafft.',
  explanation: {
    detailed: T`Beide Grenzen gelten zugleich: erlaubt sind $100\,\mathrm{km/h}$, der Traktor schafft aber nur $40\,\mathrm{km/h}$. Es gilt die kleinere Grenze.`,
    short: 'Die kleinere Grenze gilt.',
  },
  cards: [CARD_A.grenzen],
})

const ABS_FLAECHE = single({
  id: 'ph-b-abs-flaeche',
  no: 184,
  level: 1,
  fact: 'steps-area',
  part: ABS,
  title: 'Strecke aus der Treppe',
  prompt: T`Eine Radfahrerin fährt $20\,\mathrm{s}$ lang mit $5\,\mathrm{m/s}$ und dann $10\,\mathrm{s}$ lang mit $8\,\mathrm{m/s}$. Welche Strecke legt sie zurück?`,
  correct: { id: 'r', text: T`$180\,\mathrm{m}$` },
  wrong: [
    { id: 'f1', text: T`$195\,\mathrm{m}$`, misconception: 'phys-mis-mittel-arithmetisch' },
    {
      id: 'f2',
      text: T`$240\,\mathrm{m}$`,
      misconception: 'phys-mis-flaeche-hoehe',
      why: { detailed: T`Mit $8\,\mathrm{m/s}$ fährt sie nur im zweiten Abschnitt. Jeder Abschnitt hat seine eigene Höhe in der Treppe.`, short: 'Jeder Abschnitt hat seine eigene Höhe.' },
    },
    {
      id: 'f3',
      text: T`$13\,\mathrm{m}$`,
      misconception: 'phys-mis-flaeche-hoehe',
      why: { detailed: 'Geschwindigkeiten zusammenzählen gibt keine Strecke; die Zeit fehlt. Wie weit kommt sie in jedem Abschnitt?', short: 'Die Zeit fehlt.' },
    },
    {
      id: 'f4',
      text: T`$150\,\mathrm{m}$`,
      misconception: 'phys-mis-flaeche-hoehe',
      why: { detailed: T`Mit $5\,\mathrm{m/s}$ fährt sie nur im ersten Abschnitt. Im zweiten ist die Stufe höher.`, short: 'Im zweiten Abschnitt ist die Stufe höher.' },
    },
  ],
  hint: T`Im $v$-$t$-Diagramm ist das eine Treppe aus zwei Stufen. Die Strecke ist die Fläche darunter.`,
  explanation: {
    detailed: T`Erster Abschnitt: $5\,\mathrm{m/s} \cdot 20\,\mathrm{s} = 100\,\mathrm{m}$, zweiter: $8\,\mathrm{m/s} \cdot 10\,\mathrm{s} = 80\,\mathrm{m}$, zusammen $180\,\mathrm{m}$. Das sind die Flächen der beiden Stufen.`,
    short: T`$100\,\mathrm{m} + 80\,\mathrm{m} = 180\,\mathrm{m}$`,
  },
  cards: [CARD_A.grenzen],
})

const ABS_AT_FORM = single({
  id: 'ph-b-abs-at-form',
  no: 281,
  level: 2,
  fact: 'section-at-steps',
  part: ABS,
  title: T`Das $a$-$t$-Diagramm einer Fahrt`,
  prompt: T`Eine S-Bahn fährt gleichmäßig an, fährt gleichförmig und bremst gleichmäßig bis zum Stillstand. Wie sieht ihr $a$-$t$-Diagramm aus?`,
  correct: { id: 'r', text: 'drei Stufen: über, auf und unter der Achse' },
  wrong: [
    { id: 'f1', text: 'steigende Gerade, waagerechte Strecke, fallende Gerade', misconception: 'phys-mis-at-wie-vt' },
    {
      id: 'f2',
      text: T`ohne Sprünge: $a$ steigt allmählich an und fällt allmählich wieder`,
      misconception: 'phys-mis-a-stetig',
      why: { detailed: T`„Gleichmäßig“ heißt: In jedem Abschnitt ist $a$ konstant. Zwischen den Abschnitten ändert es sich schlagartig.`, short: T`In jedem Abschnitt ist $a$ konstant.` },
    },
    {
      id: 'f3',
      text: 'drei Stufen, alle über der Achse',
      misconception: 'phys-mis-a-in-bewegungsrichtung',
      why: { detailed: T`Beim Bremsen ändert sich die Geschwindigkeit gegen die Fahrtrichtung. Fährt die S-Bahn in Achsrichtung, welches Vorzeichen hat $a$ dann?`, short: 'Wohin ändert sich die Geschwindigkeit beim Bremsen?' },
    },
    {
      id: 'f4',
      text: 'eine Stufe über der Achse, die nach dem Anfahren bis zum Bremsen auf ihrer Höhe bleibt',
      misconception: 'phys-mis-gleichfoermig-beschleunigt',
      why: { detailed: 'Im mittleren Abschnitt bleibt die Geschwindigkeit gleich. Wird die S-Bahn dort noch beschleunigt?', short: 'Im mittleren Abschnitt bleibt die Geschwindigkeit gleich.' },
    },
  ],
  hint: T`Überlege für jeden Abschnitt: Ändert sich $v$, und wenn ja, gleichmäßig und in welche Richtung?`,
  explanation: {
    detailed: T`Beim gleichmäßigen Anfahren ist $a$ konstant und positiv, beim gleichförmigen Fahren $0$, beim gleichmäßigen Bremsen konstant und negativ. Das gibt drei waagerechte Stufen, an den Grenzen springt $a$. Das $v$-$t$-Diagramm ist dagegen ein Trapez ohne Sprünge.`,
    short: T`Drei Stufen: positiv, $0$, negativ.`,
  },
  cards: [CARD_A.diagramme],
})

const ABS_WIDERSPRUCH = single({
  id: 'ph-b-abs-widerspruch',
  no: 282,
  level: 2,
  fact: 'contradicting-data',
  part: ABS,
  title: 'Passen die Angaben?',
  prompt: T`In einer Aufgabe steht: Ein Auto beschleunigt aus dem Stand $10\,\mathrm{s}$ lang gleichmäßig mit $2\,\mathrm{m/s^2}$ auf $25\,\mathrm{m/s}$. Was fällt auf?`,
  correct: { id: 'r', text: 'Die Angaben widersprechen sich; man sollte nachfragen.' },
  wrong: [
    { id: 'f1', text: T`Nichts; das Auto ist am Ende $25\,\mathrm{m/s}$ schnell.`, misconception: 'phys-mis-angaben-passen' },
    {
      id: 'f2',
      text: T`Das Auto muss vorher schon $5\,\mathrm{m/s}$ schnell gewesen sein.`,
      misconception: 'phys-mis-angaben-passen',
      why: { detailed: T`„Aus dem Stand“ legt den Startwert fest. Prüfe, ob die übrigen Angaben dazu passen.`, short: '„Aus dem Stand“ legt den Startwert fest.' },
    },
    {
      id: 'f3',
      text: T`Nichts; die Beschleunigung ist eben $2{,}5\,\mathrm{m/s^2}$.`,
      misconception: 'phys-mis-angaben-passen',
      why: { detailed: 'Die Beschleunigung steht ausdrücklich im Text. Wer sie stillschweigend ändert, übersieht, dass zwei Angaben nicht zusammenpassen.', short: 'Zwei Angaben passen nicht zusammen.' },
    },
    {
      id: 'f4',
      text: T`Das Auto braucht für $25\,\mathrm{m/s}$ eben $12{,}5\,\mathrm{s}$; man rechnet einfach mit $12{,}5\,\mathrm{s}$ statt $10\,\mathrm{s}$ weiter.`,
      misconception: 'phys-mis-angaben-passen',
      why: { detailed: 'Welche der Angaben falsch ist, lässt sich aus der Aufgabe nicht entscheiden. Wer stillschweigend eine ändert, rechnet womöglich mit der falschen.', short: 'Welche Angabe falsch ist, lässt sich nicht entscheiden.' },
    },
  ],
  hint: T`Rechne mit drei der vier Angaben die vierte aus und vergleiche.`,
  explanation: {
    detailed: T`Aus dem Stand gilt $v = a\,t = 2\,\mathrm{m/s^2} \cdot 10\,\mathrm{s} = 20\,\mathrm{m/s}$, nicht $25\,\mathrm{m/s}$. Die Aufgabe enthält eine Angabe zu viel, und die widerspricht den anderen; man sollte nachfragen, statt mit einer davon zu rechnen.`,
    short: 'Eine Angabe zu viel, und sie widerspricht.',
  },
  cards: [CARD_A.diagramme],
})

const ABS_TRAPEZ = single({
  id: 'ph-b-abs-trapez',
  no: 283,
  level: 2,
  fact: 'trapezoid-distance',
  part: ABS,
  title: 'Fläche unter dem Trapez',
  prompt: T`Eine U-Bahn beschleunigt in $20\,\mathrm{s}$ gleichmäßig auf $20\,\mathrm{m/s}$, fährt $60\,\mathrm{s}$ gleichförmig und bremst in $20\,\mathrm{s}$ gleichmäßig bis zum Stillstand. Welche Strecke legt sie zurück?`,
  correct: { id: 'r', text: T`$1600\,\mathrm{m}$` },
  wrong: [
    {
      id: 'f1',
      text: T`$2000\,\mathrm{m}$`,
      misconception: 'phys-mis-flaeche-hoehe',
      why: { detailed: T`So weit käme sie, wenn sie die ganzen $100\,\mathrm{s}$ mit $20\,\mathrm{m/s}$ führe. Beim Anfahren und Bremsen ist sie aber langsamer.`, short: 'Beim Anfahren und Bremsen ist sie langsamer.' },
    },
    {
      id: 'f2',
      text: T`$1200\,\mathrm{m}$`,
      misconception: 'phys-mis-rampen-ohne-strecke',
      why: { detailed: 'Auch beim Anfahren und beim Bremsen kommt die U-Bahn voran. Diese Abschnitte zählen mit.', short: 'Anfahren und Bremsen zählen mit.' },
    },
    { id: 'f3', text: T`$1000\,\mathrm{m}$`, misconception: 'phys-mis-mittel-arithmetisch' },
    {
      id: 'f4',
      text: T`$1400\,\mathrm{m}$`,
      misconception: 'phys-mis-flaeche-hoehe',
      why: { detailed: 'Zur Fläche unter dem Trapez gehören beide Dreiecke, das vom Anfahren und das vom Bremsen.', short: 'Beide Dreiecke gehören dazu.' },
    },
  ],
  hint: T`Zeichne das $v$-$t$-Diagramm: ein Trapez. Die Strecke ist seine Fläche.`,
  explanation: {
    detailed: T`Anfahren: $\frac{20\,\mathrm{m/s}}{2} \cdot 20\,\mathrm{s} = 200\,\mathrm{m}$, gleichförmig: $20\,\mathrm{m/s} \cdot 60\,\mathrm{s} = 1200\,\mathrm{m}$, Bremsen wieder $200\,\mathrm{m}$. Zusammen $1600\,\mathrm{m}$, die Fläche des Trapezes.`,
    short: T`$200\,\mathrm{m} + 1200\,\mathrm{m} + 200\,\mathrm{m} = 1600\,\mathrm{m}$`,
  },
  cards: [CARD_A.diagramme],
})

const ABS_GRENZE_AUSSAGEN = multiAt(2)({
  id: 'ph-b-abs-grenze-aussagen',
  no: 284,
  fact: 'section-boundary-facts',
  part: ABS,
  title: 'An der Grenze zweier Abschnitte',
  prompt: 'Ein Fahrzeug fährt erst gleichmäßig an und dann gleichförmig weiter (ohne Stoß). Was gilt an der Grenze der beiden Abschnitte?',
  correct: ['Der Ort am Ende des ersten Abschnitts ist der Ort am Anfang des zweiten.', 'Die Geschwindigkeit am Ende des ersten Abschnitts ist die am Anfang des zweiten.'],
  wrong: [
    {
      id: 'f1',
      text: 'Die Beschleunigung ist auf beiden Seiten der Grenze gleich.',
      misconception: 'phys-mis-a-stetig',
      why: { detailed: 'Erst wird das Fahrzeug schneller, dann nicht mehr. Kann die Beschleunigung dann auf beiden Seiten gleich sein?', short: 'Erst schneller werden, dann nicht mehr.' },
    },
    {
      id: 'f2',
      text: T`Der zweite Abschnitt beginnt wieder bei $v = 0$.`,
      misconception: 'phys-mis-startwert-null',
      why: { detailed: 'Das Fahrzeug hält an der Grenze nicht an. Mit welcher Geschwindigkeit fährt es weiter?', short: 'Das Fahrzeug hält nicht an.' },
    },
    {
      id: 'f3',
      text: 'An der Grenze springt die Geschwindigkeit auf einen neuen Wert.',
      misconception: 'phys-mis-v-springt',
      why: { detailed: 'Für einen Sprung der Geschwindigkeit bräuchte es einen Stoß. Hier wird nur der Antrieb anders eingestellt.', short: 'Ohne Stoß kein Sprung.' },
    },
  ],
  hint: 'Was kann sich in einem Augenblick schlagartig ändern, was nicht?',
  explanation: {
    detailed: 'Ort und Geschwindigkeit ändern sich ohne Stoß nie sprunghaft: Die Endwerte des ersten Abschnitts sind die Startwerte des zweiten. Die Beschleunigung dagegen springt hier, von einem festen Wert auf $0$.',
    short: 'Ort und Geschwindigkeit gehen weiter, die Beschleunigung springt.',
  },
  cards: [CARD_A.abschnitte],
})

const ABS_BREMSEN_FALL = single({
  id: 'ph-b-abs-bremsen-fall',
  no: 381,
  level: 3,
  fact: 'braking-fall-sign',
  part: ABS,
  title: 'Bremsen beim Fallen',
  prompt: T`Ein Fallschirmspringer fällt nach unten und wird nach dem Öffnen des Schirms langsamer. Die Achse $z$ zeigt nach oben. Welches Vorzeichen hat seine Beschleunigung beim Bremsen?`,
  correct: { id: 'r', text: 'positiv' },
  wrong: [
    {
      id: 'f1',
      text: 'negativ, weil er bremst',
      misconception: 'phys-mis-bremsen-immer-negativ',
      why: { detailed: T`„Bremsen“ sagt nur, dass der Betrag von $v$ kleiner wird. Hier ist $v$ negativ: Wird ein negativer Wert näher an $0$ gebracht, wird er dann größer oder kleiner?`, short: T`Was passiert mit einem negativen $v$, das näher an $0$ rückt?` },
    },
    {
      id: 'f2',
      text: 'negativ, weil er sich nach unten bewegt',
      misconception: 'phys-mis-a-in-bewegungsrichtung',
      why: { detailed: T`Die Beschleunigung zeigt, wohin sich die Geschwindigkeit ändert, nicht, wohin sich der Körper bewegt. Er fällt weiter, wird aber langsamer.`, short: 'Entscheidend ist die Änderung, nicht die Bewegung.' },
    },
    {
      id: 'f3',
      text: T`$-g$, wie im freien Fall`,
      misconception: 'phys-mis-sinken-beschleunigt',
      why: { detailed: T`Mit $-g$ würde er immer schneller fallen. Am Schirm bremst der Luftwiderstand stärker, als die Schwerkraft beschleunigt.`, short: T`Mit $-g$ würde er schneller.` },
    },
    {
      id: 'f4',
      text: 'Das hängt von seiner Masse ab.',
      misconception: 'phys-mis-masse-noetig',
      why: { detailed: T`Für das Vorzeichen von $a$ zählt nur, in welche Richtung sich die Geschwindigkeit ändert. Dafür braucht man keine Masse.`, short: 'Dafür braucht man keine Masse.' },
    },
  ],
  hint: T`Die Geschwindigkeit ist negativ und ihr Betrag wird kleiner. In welche Richtung ändert sie sich also?`,
  explanation: {
    detailed: T`Seine Geschwindigkeit ist negativ (nach unten), ihr Betrag wird kleiner, zum Beispiel von $-40\,\mathrm{m/s}$ auf $-5\,\mathrm{m/s}$. Der Wert wächst also: Die Änderung zeigt nach oben, $a$ ist positiv.`,
    short: T`$v$ wächst von $-40$ auf $-5$: $a > 0$.`,
  },
  cards: [CARD_A.senkrecht],
})

const ABS_SINKEN = single({
  id: 'ph-b-abs-sinken',
  no: 382,
  level: 3,
  fact: 'steady-sinking',
  part: ABS,
  title: 'Gleichmäßig sinken',
  prompt: T`Am offenen Schirm sinkt eine Springerin gleichmäßig mit $5\,\mathrm{m/s}$. Wie groß ist ihre Beschleunigung?`,
  correct: { id: 'r', text: T`$a = 0$` },
  wrong: [
    { id: 'f1', text: T`$a = -g$`, misconception: 'phys-mis-sinken-beschleunigt' },
    {
      id: 'f2',
      text: T`$a = -5\,\mathrm{m/s^2}$`,
      misconception: 'phys-mis-at-wie-vt',
      why: { detailed: T`$5\,\mathrm{m/s}$ ist eine Geschwindigkeit. Die Beschleunigung sagt, wie schnell sich diese Geschwindigkeit ändert.`, short: 'Das ist eine Geschwindigkeit, keine Beschleunigung.' },
    },
    {
      id: 'f3',
      text: T`$a = +g$, weil der Schirm nach oben zieht`,
      misconception: 'phys-mis-sinken-beschleunigt',
      why: { detailed: T`Mit $a = +g$ würde sie immer langsamer und stiege schließlich wieder. Sie sinkt aber gleichmäßig.`, short: 'Sie sinkt gleichmäßig.' },
    },
    {
      id: 'f4',
      text: T`$a = -\frac{g}{2}$, weil der Schirm die Hälfte abfängt`,
      misconception: 'phys-mis-sinken-beschleunigt',
      why: { detailed: 'Mit einer Beschleunigung würde sie schneller oder langsamer. Sie sinkt aber gleichmäßig.', short: 'Sie sinkt gleichmäßig.' },
    },
  ],
  hint: '„Gleichmäßig sinken“: Was tut die Geschwindigkeit?',
  explanation: {
    detailed: T`Gleichmäßig sinken heißt: Die Geschwindigkeit bleibt bei $5\,\mathrm{m/s}$ nach unten. Ändert sie sich nicht, ist $a = 0$; Luftwiderstand und Schwerkraft gleichen sich aus.`,
    short: T`Gleichbleibende Geschwindigkeit: $a = 0$.`,
  },
  cards: [CARD_A.senkrecht],
})

const ABS_BRENNSCHLUSS = single({
  id: 'ph-b-abs-brennschluss',
  no: 383,
  level: 3,
  fact: 'rocket-summit',
  part: ABS,
  title: 'Wann ist die Rakete am höchsten?',
  prompt: T`Eine Modellrakete wird $2\,\mathrm{s}$ lang senkrecht nach oben angetrieben und fliegt dann ohne Antrieb weiter. Wann erreicht sie ihren höchsten Punkt?`,
  correct: { id: 'r', text: T`wenn ihre Geschwindigkeit $0$ ist, einige Sekunden nach Brennschluss` },
  wrong: [
    {
      id: 'f1',
      text: 'im Augenblick des Brennschlusses',
      misconception: 'phys-mis-brennschluss-gipfel',
      why: { detailed: 'Beim Brennschluss ist sie schnell nach oben unterwegs. Was muss geschehen, bevor sie umkehren kann?', short: 'Sie ist beim Brennschluss schnell nach oben unterwegs.' },
    },
    {
      id: 'f2',
      text: T`nach genau $4\,\mathrm{s}$, doppelt so spät wie der Brennschluss`,
      misconception: 'phys-mis-brennschluss-gipfel',
      why: { detailed: 'Die Zeit bis zum Gipfel hängt davon ab, wie schnell sie beim Brennschluss ist und wie stark die Schwerkraft sie bremst, nicht von der Dauer des Antriebs allein.', short: 'Es kommt auf die Geschwindigkeit beim Brennschluss an.' },
    },
    { id: 'f3', text: 'nie, ohne Antrieb fliegt sie gleichförmig weiter', misconception: 'phys-mis-ohne-antrieb-gleichfoermig' },
    {
      id: 'f4',
      text: T`wenn ihre Beschleunigung $0$ ist`,
      misconception: 'phys-mis-gipfel-a-null',
      why: { detailed: 'Nach Brennschluss wirkt nur noch die Schwerkraft, und die ändert sich nicht. Woran erkennt man dann den höchsten Punkt?', short: 'Nach Brennschluss wirkt nur noch die Schwerkraft.' },
    },
  ],
  hint: 'Was geschieht mit ihrer Geschwindigkeit nach Brennschluss, und wann kehrt sie um?',
  explanation: {
    detailed: T`Nach Brennschluss ist sie schnell nach oben unterwegs; die Schwerkraft bremst sie mit $a = -g$. Am höchsten Punkt ist $v = 0$, danach fällt sie. Bei $v_1$ beim Brennschluss dauert das noch $\frac{v_1}{g}$.`,
    short: T`Am Gipfel ist $v = 0$, später als der Brennschluss.`,
  },
  cards: [CARD_A.senkrecht],
})

const ABS_RAKETE_AUSSAGEN = multiAt(3)({
  id: 'ph-b-abs-rakete-aussagen',
  no: 384,
  fact: 'rocket-facts',
  part: ABS,
  title: 'Rakete nach Brennschluss',
  prompt: T`Eine Rakete steigt senkrecht, der Antrieb läuft $2\,\mathrm{s}$; danach fliegt sie ohne Antrieb und ohne Luftwiderstand. Die Achse $z$ zeigt nach oben. Welche Aussagen stimmen?`,
  correct: [T`Nach Brennschluss ist $a = -g$, beim Steigen wie beim Fallen.`, T`Im $v$-$t$-Diagramm hat die Kurve beim Brennschluss einen Knick, aber keinen Sprung.`],
  wrong: [
    {
      id: 'f1',
      text: T`Nach Brennschluss ist $a = 0$.`,
      misconception: 'phys-mis-ohne-antrieb-gleichfoermig',
      why: { detailed: T`Mit $a = 0$ flöge sie gleichförmig immer weiter nach oben. Ohne Antrieb fehlt aber nur eine der Kräfte.`, short: 'Ohne Antrieb fehlt nur eine Kraft.' },
    },
    { id: 'f2', text: T`Im höchsten Punkt ist $a = 0$.`, misconception: 'phys-mis-gipfel-a-null' },
    { id: 'f3', text: 'Beim Aufprall ist sie so schnell wie beim Brennschluss.', misconception: 'phys-mis-aufprall-wie-brennschluss' },
  ],
  hint: 'Welche Kraft wirkt nach Brennschluss noch? Und kann sich die Geschwindigkeit in einem Augenblick ändern?',
  explanation: {
    detailed: T`Nach Brennschluss wirkt nur die Schwerkraft: $a = -g$ die ganze Zeit, auch im Gipfel. Die Geschwindigkeit springt beim Brennschluss nicht, nur ihre Steigung ändert sich (Knick). Weil der Boden tiefer liegt als die Stelle des Brennschlusses, schlägt sie schneller auf, als sie beim Brennschluss war.`,
    short: T`$a = -g$ nach Brennschluss; Knick, kein Sprung.`,
  },
  cards: [CARD_A.senkrecht],
})

// ---------------------------------------------------------------- Bewegungsfunktionen (Schritt 2b-3, Nummern ab 91)

const FKT = 'funktionen'
const CARD_FKT = { ableiten: 'phys-ort-ableiten', mittel: 'phys-mittel-momentan', umkehr: 'phys-umkehrpunkt', integrieren: 'phys-geschwindigkeit-integrieren', messpunkte: 'phys-messpunkte' } as const

const FKT_ABLEITUNG = single({
  id: 'ph-b-fkt-ableitung',
  no: 191,
  level: 1,
  fact: 'derivative-velocity',
  part: FKT,
  title: 'Was die Ableitung des Orts angibt',
  prompt: T`Der Ort eines Körpers ist als Funktion $x(t)$ gegeben. Was gibt ihre Ableitung $\dot x(t)$ an?`,
  correct: { id: 'r', text: 'die Geschwindigkeit des Körpers in jedem Augenblick' },
  wrong: [
    {
      id: 'f1',
      text: 'die mittlere Geschwindigkeit des Körpers seit dem Start',
      misconception: 'phys-mis-mittel-gleich-momentan',
      why: { detailed: T`Mittel heißt: über eine Zeitspanne zusammengefasst. Die Ableitung gehört aber zu einer einzigen Zeit $t$. Was ändert sich in diesem Augenblick?`, short: T`Die Ableitung gehört zu einem Augenblick.` },
    },
    {
      id: 'f2',
      text: 'die Beschleunigung des Körpers in jedem Augenblick',
      misconception: 'phys-mis-ableitung-a',
      why: { detailed: T`Die Beschleunigung beschreibt, wie sich die Geschwindigkeit ändert. Hier wird der Ort abgeleitet: Welche Größe beschreibt, wie sich der Ort ändert?`, short: T`Abgeleitet wird hier der Ort.` },
    },
    {
      id: 'f3',
      text: 'den Weg, den der Körper bis dahin zurückgelegt hat',
      misconception: 'phys-mis-ableiten-integrieren',
      why: { detailed: T`Ein Weg entsteht durch Aufsammeln, wie die Fläche unter einer Kurve; das ist Integrieren. Die Ableitung ist eine Änderungsrate.`, short: T`Die Ableitung ist eine Änderungsrate.` },
    },
    {
      id: 'f4',
      text: 'den Ort des Körpers, nur in anderer Einheit',
      misconception: 'phys-mis-ort-gleich-tempo',
      why: { detailed: T`Die Ableitung sagt, wie schnell sich $x$ ändert, nicht, wo der Körper ist. Ihre Einheit ist $\mathrm{m/s}$.`, short: 'Ableitung heißt Änderungsrate.' },
    },
  ],
  hint: T`Die Ableitung ist die Änderungsrate: Um wie viel ändert sich der Ort je Sekunde?`,
  explanation: {
    detailed: T`$\dot x(t)$ ist die Änderungsrate des Orts in einem Augenblick: die momentane Geschwindigkeit $v(t)$, im $x$-$t$-Diagramm die Steigung der Tangente. Noch einmal abgeleitet ergibt sich die Beschleunigung.`,
    short: T`$\dot x(t) = v(t)$`,
  },
  cards: [CARD_FKT.ableiten],
})

const FKT_KOEFFIZIENT = single({
  id: 'ph-b-fkt-koeffizient',
  no: 192,
  level: 1,
  fact: 'quadratic-coefficient',
  part: FKT,
  title: T`Beschleunigung aus $x(t)$`,
  prompt: T`Ein Wagen hat den Ort $x(t) = 3\,t^2 + 2$ ($t$ in $\mathrm{s}$, $x$ in $\mathrm{m}$). Wie groß ist seine Beschleunigung?`,
  correct: { id: 'r', text: T`$6\,\mathrm{m/s^2}$, zu jeder Zeit` },
  wrong: [
    {
      id: 'f1',
      text: T`$3\,\mathrm{m/s^2}$, zu jeder Zeit`,
      misconception: 'phys-mis-koeffizient-a',
      why: { detailed: T`Vergleiche mit $x(t) = x_0 + v_0\,t + \frac{1}{2}\,a\,t^2$: Was steht dort vor $t^2$? Oder leite zweimal ab.`, short: T`Was steht in der Bewegungsgleichung vor $t^2$?` },
    },
    {
      id: 'f2',
      text: T`$6\,t\,\mathrm{m/s^2}$, mit der Zeit wachsend`,
      misconception: 'phys-mis-ableitung-a',
      why: { detailed: T`$6\,t$ ist die erste Ableitung, also die Geschwindigkeit. Für die Beschleunigung leitet man noch einmal ab.`, short: 'Das ist erst die Geschwindigkeit.' },
    },
    {
      id: 'f3',
      text: T`$0\,\mathrm{m/s^2}$, weil er bei $t = 0$ steht`,
      misconception: 'phys-mis-v-null-a-null',
      why: { detailed: T`Bei $t = 0$ ist zwar $v = 0$, aber der Wagen fährt gerade an: Seine Geschwindigkeit wächst. Ruhe heißt nicht, dass $a = 0$ ist.`, short: T`Auch beim Anfahren aus dem Stand ist $a \ne 0$.` },
    },
    {
      id: 'f4',
      text: T`$1{,}5\,\mathrm{m/s^2}$, zu jeder Zeit`,
      misconception: 'phys-mis-koeffizient-a',
      why: { detailed: T`Vor $t^2$ steht die halbe Beschleunigung. Die Beschleunigung ist also das Doppelte der Zahl vor $t^2$, nicht die Hälfte.`, short: T`Vor $t^2$ steht $\frac{a}{2}$.` },
    },
  ],
  hint: T`Leite $x(t)$ zweimal ab. Oder vergleiche mit $x(t) = x_0 + v_0\,t + \frac{1}{2}\,a\,t^2$.`,
  explanation: {
    detailed: T`$v(t) = \dot x(t) = 6\,t$ und $a(t) = \dot v(t) = 6\,\mathrm{m/s^2}$. Vor $t^2$ steht die halbe Beschleunigung: $\frac{a}{2} = 3$.`,
    short: T`$a = 2 \cdot 3\,\mathrm{m/s^2} = 6\,\mathrm{m/s^2}$`,
  },
  cards: [CARD_FKT.ableiten],
})

const FKT_KONSTANTE = single({
  id: 'ph-b-fkt-konstante',
  no: 193,
  level: 1,
  fact: 'integration-constant',
  part: FKT,
  title: 'Die Konstante beim Integrieren',
  prompt: T`Aus der Geschwindigkeit $v(t)$ eines Körpers soll sein Ort $x(t)$ werden. Beim Integrieren kommt eine Konstante dazu. Was bedeutet sie?`,
  correct: { id: 'r', text: T`den Ort des Körpers bei $t = 0$, also seinen Startort` },
  wrong: [
    {
      id: 'f1',
      text: 'nichts Wichtiges, man kann sie meist weglassen',
      misconception: 'phys-mis-konstante-egal',
      why: { detailed: T`Lässt man sie weg, ändert sich $x(t)$. Prüfe, was $x(t)$ ohne Konstante bei $t = 0$ ergibt, und ob das zur Aufgabe passt.`, short: T`Setze $t = 0$ ein, mit und ohne Konstante.` },
    },
    {
      id: 'f2',
      text: T`die Geschwindigkeit des Körpers bei $t = 0$`,
      misconception: 'phys-mis-startwerte-vertauscht',
      why: { detailed: T`Die Konstante kommt zu $x(t)$ dazu und hat darum dieselbe Einheit wie $x$. Passt eine Geschwindigkeit in $\mathrm{m/s}$ dazu?`, short: T`Prüfe die Einheit der Konstanten.` },
    },
    {
      id: 'f3',
      text: 'einen kleinen Rundungsfehler des Integrierens',
      misconception: 'phys-mis-konstante-egal',
      why: { detailed: 'Beim Integrieren wird nichts gerundet. Die Konstante steht für etwas, das die Geschwindigkeit nicht verrät.', short: 'Integrieren rundet nicht.' },
    },
    {
      id: 'f4',
      text: 'den Ort des Körpers am Ende seiner Bewegung',
      misconception: 'phys-mis-konstante-egal',
      why: { detailed: T`Setze $t = 0$ in $x(t)$ ein: Alle Glieder mit $t$ werden $0$, übrig bleibt nur die Konstante. Zu welcher Zeit gehört sie also?`, short: T`Setze $t = 0$ ein.` },
    },
  ],
  hint: T`Setze $t = 0$ in $x(t)$ ein. Was bleibt übrig?`,
  explanation: {
    detailed: T`Die Geschwindigkeit sagt nur, wie sich der Ort ändert. Wo der Körper startet, steckt in der Konstante: Bei $t = 0$ fallen alle anderen Glieder weg, also ist sie $x(0) = x_0$.`,
    short: T`Konstante $= x(0) = x_0$`,
  },
  cards: [CARD_FKT.integrieren],
})

const FKT_ACHSENABSCHNITT = single({
  id: 'ph-b-fkt-achsenabschnitt',
  no: 194,
  level: 1,
  fact: 'intercept-start',
  part: FKT,
  title: 'Achsenabschnitt der Messgeraden',
  prompt: T`Die Messpunkte eines gleichförmig fahrenden Wagens liegen im $x$-$t$-Diagramm auf einer Geraden. Sie schneidet die $x$-Achse bei $12\,\mathrm{m}$. Was bedeutet das?`,
  correct: { id: 'r', text: T`Bei $t = 0$ war der Wagen am Ort $12\,\mathrm{m}$.` },
  wrong: [
    {
      id: 'f1',
      text: T`Der Wagen fährt mit $12\,\mathrm{m/s}$.`,
      misconception: 'phys-mis-achsenabschnitt-steigung',
      why: { detailed: T`Prüfe die Einheit: Der Achsenabschnitt wird an der $x$-Achse abgelesen und hat die Einheit von $x$. Eine Geschwindigkeit ist eine Änderungsrate.`, short: T`Prüfe die Einheit des Achsenabschnitts.` },
    },
    {
      id: 'f2',
      text: T`Der Wagen ist bis zur Messung $12\,\mathrm{m}$ gefahren.`,
      misconception: 'phys-mis-ort-weg',
      why: { detailed: T`Der Achsenabschnitt gehört zu $t = 0$, also zum Anfang, nicht zu einer späteren Messung. Und ein Ort sagt nicht, wie weit der Wagen gefahren ist.`, short: T`Er gehört zu $t = 0$.` },
    },
    {
      id: 'f3',
      text: 'Die Messung ist falsch, denn die Gerade muss durch den Nullpunkt gehen.',
      misconception: 'phys-mis-gerade-ursprung',
      why: { detailed: T`Wo der Nullpunkt der Achse liegt, legt man selbst fest. Muss der Wagen bei $t = 0$ dort gewesen sein?`, short: T`Den Nullpunkt legt man selbst fest.` },
    },
    {
      id: 'f4',
      text: T`Seine Geschwindigkeit ist $12\,\mathrm{m}$ durch seine Fahrzeit.`,
      misconception: 'phys-mis-achsenabschnitt-steigung',
      why: { detailed: 'Die Geschwindigkeit ist die Steigung der Geraden, aus zwei Punkten. Der Achsenabschnitt sagt nur, wo der Wagen zu Beginn war, nicht, wie schnell er ist.', short: 'Die Geschwindigkeit ist die Steigung.' },
    },
  ],
  hint: T`Der Achsenabschnitt ist der Wert der Geraden bei $t = 0$.`,
  explanation: {
    detailed: T`Für die Gerade $x(t) = v\,t + x_0$ ist der Achsenabschnitt $x_0$, der Ort bei $t = 0$: Der Wagen startete bei $12\,\mathrm{m}$. Die Geschwindigkeit ist die Steigung.`,
    short: T`$x_0 = 12\,\mathrm{m}$`,
  },
  cards: [CARD_FKT.messpunkte],
})

const FKT_FALLENDE_GERADE = single({
  id: 'ph-b-fkt-fallend',
  no: 195,
  level: 1,
  fact: 'falling-line',
  part: FKT,
  title: 'Eine fallende Ortsfunktion',
  prompt: T`Der Ort einer Drohne ist $x(t) = 20 - 4\,t$ ($t$ in $\mathrm{s}$, $x$ in $\mathrm{m}$). Was folgt daraus?`,
  correct: { id: 'r', text: T`Sie fliegt gleichmäßig mit $4\,\mathrm{m/s}$ gegen die Achse.` },
  wrong: [
    {
      id: 'f1',
      text: 'Sie wird langsamer, weil ihr Ort immer kleiner wird.',
      misconception: 'phys-mis-negativ-langsamer',
      why: { detailed: T`Ein kleiner werdender Ort heißt nur, dass sich der Körper gegen die Achse bewegt. Ändert sich die Zahl vor $t$ mit der Zeit?`, short: T`Ändert sich die Zahl vor $t$?` },
    },
    {
      id: 'f2',
      text: T`Sie fliegt gleichmäßig mit $20\,\mathrm{m/s}$ in Richtung der Achse.`,
      misconception: 'phys-mis-achsenabschnitt-steigung',
      why: { detailed: T`$20$ ist die Zahl ohne $t$. Welche Zahl in $x(t)$ sagt, um wie viel sich der Ort je Sekunde ändert?`, short: T`Welche Zahl gehört zu $t$?` },
    },
    {
      id: 'f3',
      text: T`Sie fliegt nach $1\,\mathrm{s}$ mit $16\,\mathrm{m/s}$.`,
      misconception: 'phys-mis-ort-gleich-tempo',
      why: { detailed: T`$16\,\mathrm{m}$ ist ihr Ort nach $1\,\mathrm{s}$, keine Geschwindigkeit. Wie schnell sie ist, zeigt die Zahl vor $t$.`, short: 'Das ist ihr Ort.' },
    },
    {
      id: 'f4',
      text: T`Sie kehrt bei $t = 5\,\mathrm{s}$ um, weil dort $x = 0$ ist.`,
      misconception: 'phys-mis-umkehr-nullpunkt',
      why: { detailed: T`Bei $x = 0$ fliegt sie am selbst gewählten Nullpunkt vorbei. Ändert die Zahl vor $t$ dort ihr Vorzeichen?`, short: T`Der Nullpunkt ist selbst gewählt.` },
    },
  ],
  hint: T`Die Zahl vor $t$ ist die Geschwindigkeit, mit Vorzeichen.`,
  explanation: {
    detailed: T`$v(t) = \dot x(t) = -4\,\mathrm{m/s}$, zu jeder Zeit gleich: gleichförmig mit $4\,\mathrm{m/s}$, und das Minus heißt gegen die Achse. Bei $t = 5\,\mathrm{s}$ fliegt sie einfach am Nullpunkt vorbei.`,
    short: T`$v = -4\,\mathrm{m/s}$`,
  },
  cards: [CARD_FKT.messpunkte],
})

const FKT_MITTEL_MOMENTAN = single({
  id: 'ph-b-fkt-mittel-momentan',
  no: 291,
  level: 2,
  fact: 'mean-vs-instant',
  part: FKT,
  title: 'Mittlere und momentane Geschwindigkeit',
  prompt: T`Ein Körper hat den Ort $x(t) = t^3$ ($t$ in $\mathrm{s}$, $x$ in $\mathrm{m}$). Ist seine mittlere Geschwindigkeit von $0$ bis $2\,\mathrm{s}$ gleich seiner Geschwindigkeit bei $2\,\mathrm{s}$?`,
  correct: { id: 'r', text: T`Nein: im Mittel $4\,\mathrm{m/s}$, bei $2\,\mathrm{s}$ aber $12\,\mathrm{m/s}$.` },
  wrong: [
    {
      id: 'f1',
      text: T`Ja: beide sind $4\,\mathrm{m/s}$.`,
      misconception: 'phys-mis-mittel-gleich-momentan',
      why: { detailed: T`$4\,\mathrm{m/s}$ ist Verschiebung durch Zeit, also ein Mittel über $2\,\mathrm{s}$. Bei $t = 2\,\mathrm{s}$ ist er gerade dabei, immer schneller zu werden. Was ergibt $v(t) = 3\,t^2$ dort?`, short: T`Setze $t = 2\,\mathrm{s}$ in $v(t)$ ein.` },
    },
    {
      id: 'f2',
      text: T`Ja: beide sind $12\,\mathrm{m/s}$.`,
      misconception: 'phys-mis-mittel-gleich-momentan',
      why: { detailed: T`$12\,\mathrm{m/s}$ ist er erst am Ende schnell; am Anfang steht er. Im Mittel ist er langsamer: Verschiebung durch Zeitspanne.`, short: 'Am Anfang steht er.' },
    },
    {
      id: 'f3',
      text: T`Nein: im Mittel $6\,\mathrm{m/s}$, das Mittel aus $0$ und $12\,\mathrm{m/s}$.`,
      misconception: 'phys-mis-mittel-arithmetisch',
      why: { detailed: T`Das Mittel der Geschwindigkeiten an den Enden stimmt nur, wenn die Geschwindigkeit gleichmäßig wächst. Wächst $3\,t^2$ gleichmäßig?`, short: T`Wächst die Geschwindigkeit gleichmäßig?` },
    },
    {
      id: 'f4',
      text: T`Nein: im Mittel $8\,\mathrm{m/s}$, bei $2\,\mathrm{s}$ aber $12\,\mathrm{m/s}$.`,
      misconception: 'phys-mis-ort-gleich-tempo',
      why: { detailed: T`$8\,\mathrm{m}$ ist der Ort bei $2\,\mathrm{s}$, keine Geschwindigkeit. Die Verschiebung muss noch durch die Zeitspanne geteilt werden.`, short: 'Das ist der Ort.' },
    },
  ],
  hint: T`Mittel: $\frac{x(2) - x(0)}{2\,\mathrm{s}}$. Momentan: $v(t) = 3\,t^2$ bei $t = 2\,\mathrm{s}$.`,
  explanation: {
    detailed: T`$\bar v = \frac{8\,\mathrm{m} - 0}{2\,\mathrm{s}} = 4\,\mathrm{m/s}$, die Steigung der Sekante. $v(2\,\mathrm{s}) = 3 \cdot 2^2\,\mathrm{m/s} = 12\,\mathrm{m/s}$, die Steigung der Tangente. Weil er immer schneller wird, ist er am Ende schneller als im Mittel.`,
    short: T`$\bar v = 4\,\mathrm{m/s}$, $v(2\,\mathrm{s}) = 12\,\mathrm{m/s}$`,
  },
  cards: [CARD_FKT.mittel],
})

const FKT_TANGENTE = single({
  id: 'ph-b-fkt-tangente',
  no: 292,
  level: 2,
  fact: 'tangent-slope',
  part: FKT,
  title: T`Tangente im $x$-$t$-Diagramm`,
  prompt: T`Im $x$-$t$-Diagramm eines Körpers wird bei $t_1$ die Tangente an die Kurve gezeichnet. Was ist ihre Steigung?`,
  correct: { id: 'r', text: T`die Geschwindigkeit des Körpers im Augenblick $t_1$` },
  wrong: [
    {
      id: 'f1',
      text: T`die mittlere Geschwindigkeit von $t = 0$ bis $t_1$`,
      misconception: 'phys-mis-mittel-gleich-momentan',
      why: { detailed: T`Eine Gerade durch zwei Punkte der Kurve wäre eine Sekante. Die Tangente berührt die Kurve nur in einem Punkt: Sie gehört zu einem Augenblick.`, short: T`Die Tangente gehört zu einem Augenblick.` },
    },
    {
      id: 'f2',
      text: T`die Beschleunigung des Körpers im Augenblick $t_1$`,
      misconception: 'phys-mis-ableitung-a',
      why: { detailed: T`Die Steigung im $x$-$t$-Diagramm sagt, wie sich $x$ ändert. Die Beschleunigung beschreibt, wie sich die Geschwindigkeit ändert.`, short: T`Im $x$-$t$-Diagramm ändert sich $x$.` },
    },
    {
      id: 'f3',
      text: T`der Ort des Körpers im Augenblick $t_1$`,
      misconception: 'phys-mis-ort-gleich-tempo',
      why: { detailed: T`Den Ort liest man an der Höhe des Punkts ab, nicht an der Steigung einer Geraden.`, short: T`Höhe und Steigung sind verschieden.` },
    },
    {
      id: 'f4',
      text: T`der Weg des Körpers von $t = 0$ bis $t_1$`,
      misconception: 'phys-mis-ableiten-integrieren',
      why: { detailed: T`Einen Weg liest man im $v$-$t$-Diagramm als Fläche ab. Eine Steigung im $x$-$t$-Diagramm ist eine Änderungsrate des Orts.`, short: 'Steigung heißt Änderungsrate.' },
    },
  ],
  hint: 'Die Steigung sagt, um wie viel sich der Ort je Sekunde ändert, genau an dieser Stelle.',
  explanation: {
    detailed: T`Die Steigung der Tangente ist die Ableitung $\dot x(t_1) = v(t_1)$, die momentane Geschwindigkeit. Die Steigung einer Sekante zwischen zwei Punkten wäre die mittlere Geschwindigkeit.`,
    short: T`Steigung der Tangente $= v(t_1)$`,
  },
  cards: [CARD_FKT.mittel],
})

const FKT_A_AUS_V = single({
  id: 'ph-b-fkt-a-aus-v',
  no: 293,
  level: 2,
  fact: 'acceleration-from-velocity',
  part: FKT,
  title: T`Beschleunigung aus $v(t)$`,
  prompt: T`Ein Schlitten hat die Geschwindigkeit $v(t) = 3\,t^2 + 2$ ($t$ in $\mathrm{s}$, $v$ in $\mathrm{m/s}$). Wie groß ist seine Beschleunigung bei $t = 2\,\mathrm{s}$?`,
  correct: { id: 'r', text: T`$12\,\mathrm{m/s^2}$` },
  wrong: [
    {
      id: 'f1',
      text: T`$7\,\mathrm{m/s^2}$`,
      misconception: 'phys-mis-a-v-durch-t',
      why: { detailed: T`$\frac{v}{t}$ wäre höchstens die mittlere Beschleunigung seit einem Start aus dem Stand. Hier ist $v(0) = 2\,\mathrm{m/s}$, und die Beschleunigung ändert sich.`, short: T`Gesucht ist $a$ zu einer Zeit.` },
    },
    {
      id: 'f2',
      text: T`$3\,\mathrm{m/s^2}$`,
      misconception: 'phys-mis-koeffizient-a',
      why: { detailed: T`$3$ ist die Zahl vor $t^2$ in $v(t)$. Leite $v(t)$ ab und setze dann die Zeit ein.`, short: T`Leite $v(t)$ ab.` },
    },
    {
      id: 'f3',
      text: T`$14\,\mathrm{m/s^2}$`,
      misconception: 'phys-mis-ableitung-a',
      why: { detailed: T`$14$ ist der Wert von $v(t)$ bei $2\,\mathrm{s}$, eine Geschwindigkeit in $\mathrm{m/s}$. Die Beschleunigung ist die Ableitung der Geschwindigkeit.`, short: 'Das ist die Geschwindigkeit.' },
    },
    {
      id: 'f4',
      text: T`$6\,\mathrm{m/s^2}$`,
      misconception: 'phys-mis-koeffizient-a',
      why: { detailed: T`$6$ ist die Zahl vor $t$ in der Ableitung $6\,t$. Die Beschleunigung bei $t = 2\,\mathrm{s}$ ist der Wert von $6\,t$ dort.`, short: T`Setze $t = 2\,\mathrm{s}$ in $6\,t$ ein.` },
    },
  ],
  hint: T`Leite $v(t)$ ab und setze $t = 2\,\mathrm{s}$ ein.`,
  explanation: {
    detailed: T`$a(t) = \dot v(t) = 6\,t$, also $a(2\,\mathrm{s}) = 12\,\mathrm{m/s^2}$. Die Beschleunigung wächst mit der Zeit; $\frac{v}{t} = 7\,\mathrm{m/s^2}$ wäre nur ein Mittelwert, und auch der nur aus dem Stand.`,
    short: T`$a(2\,\mathrm{s}) = 12\,\mathrm{m/s^2}$`,
  },
  cards: [CARD_FKT.ableiten],
})

const FKT_AUSSAGEN = multiAt(2)({
  id: 'ph-b-fkt-aussagen',
  no: 294,
  fact: 'polynomial-facts',
  part: FKT,
  title: 'Ein Körper mit drei Ableitungen',
  prompt: T`Ein Körper hat den Ort $x(t) = t^3 - 6\,t^2 + 9\,t$ ($t$ in $\mathrm{s}$, $x$ in $\mathrm{m}$). Welche Aussagen stimmen?`,
  correct: [T`Bei $t = 1\,\mathrm{s}$ und bei $t = 3\,\mathrm{s}$ steht er einen Augenblick lang still.`, T`Bei $t = 2\,\mathrm{s}$ ist seine Beschleunigung $0$.`, T`Bei $t = 0$ ist er $9\,\mathrm{m/s}$ schnell.`],
  wrong: [
    {
      id: 'f1',
      text: T`Bei $t = 0$ steht er still, weil dort $x = 0$ ist.`,
      misconception: 'phys-mis-ort-gleich-tempo',
      why: { detailed: T`$x = 0$ sagt nur, wo er ist. Ob er steht, zeigt $v(t)$ bei $t = 0$.`, short: T`Setze $t = 0$ in $v(t)$ ein.` },
    },
    {
      id: 'f2',
      text: T`Bei $t = 1\,\mathrm{s}$ ist auch seine Beschleunigung $0$.`,
      misconception: 'phys-mis-v-null-a-null',
      why: { detailed: T`Wo $v = 0$ ist, muss $a$ nicht $0$ sein. Setze $t = 1\,\mathrm{s}$ in $a(t)$ ein.`, short: T`Setze $t = 1\,\mathrm{s}$ in $a(t)$ ein.` },
    },
    {
      id: 'f3',
      text: T`Seine Beschleunigung ist immer $-6\,\mathrm{m/s^2}$, die Zahl vor $t^2$.`,
      misconception: 'phys-mis-koeffizient-a',
      why: { detailed: T`In $x(t)$ steht vor $t^2$ höchstens die halbe Beschleunigung, und mit $t^3$ ändert sie sich sogar. Leite zweimal ab.`, short: T`Leite zweimal ab.` },
    },
    {
      id: 'f4',
      text: T`Er kehrt nur dort um, wo $x = 0$ ist.`,
      misconception: 'phys-mis-umkehr-nullpunkt',
      why: { detailed: T`Umgekehrt wird dort, wo $v$ das Vorzeichen wechselt. Ist bei der ersten Nullstelle von $v(t)$ auch $x = 0$?`, short: T`Prüfe beide Nullstellen von $v(t)$.` },
    },
  ],
  hint: T`$v(t) = 3\,t^2 - 12\,t + 9 = 3\,(t - 1)(t - 3)$ und $a(t) = 6\,t - 12$.`,
  explanation: {
    detailed: T`$v(t) = 3\,(t - 1)(t - 3)$ ist bei $1\,\mathrm{s}$ und $3\,\mathrm{s}$ gleich $0$: zwei Umkehrpunkte. $a(t) = 6\,t - 12$ ist bei $2\,\mathrm{s}$ gleich $0$, bei $1\,\mathrm{s}$ aber $-6\,\mathrm{m/s^2}$. Bei $t = 0$ ist $v = 9\,\mathrm{m/s}$, obwohl $x = 0$ ist.`,
    short: T`$v = 0$ bei $1$ und $3\,\mathrm{s}$, $a = 0$ bei $2\,\mathrm{s}$.`,
  },
  cards: [CARD_FKT.umkehr],
})

const FKT_UMKEHR = single({
  id: 'ph-b-fkt-umkehr',
  no: 391,
  level: 3,
  fact: 'turning-point',
  part: FKT,
  title: 'Was im Umkehrpunkt gilt',
  prompt: T`Ein Wagen hat die Geschwindigkeit $v(t) = 6 - 2\,t$ ($t$ in $\mathrm{s}$, $v$ in $\mathrm{m/s}$). Was gilt bei $t = 3\,\mathrm{s}$?`,
  correct: { id: 'r', text: T`Er kehrt um: $v = 0$, aber $a = -2\,\mathrm{m/s^2}$.` },
  wrong: [
    {
      id: 'f1',
      text: T`Er bleibt stehen: $v = 0$ und auch $a = 0$.`,
      misconception: 'phys-mis-v-null-a-null',
      why: { detailed: T`Leite $v(t)$ ab: Ist $a(t)$ bei $t = 3\,\mathrm{s}$ wirklich $0$?`, short: T`Leite $v(t)$ ab.` },
    },
    {
      id: 'f2',
      text: T`Er ist am Nullpunkt: $x = 0$, darum kehrt er um.`,
      misconception: 'phys-mis-umkehr-nullpunkt',
      why: { detailed: T`Aus $v(t)$ allein lässt sich der Ort gar nicht ablesen; dafür fehlt der Startort. Was sagt $v(3\,\mathrm{s})$?`, short: T`Der Ort ist hier nicht bekannt.` },
    },
    {
      id: 'f3',
      text: T`Er ist am schnellsten: $a = -2\,\mathrm{m/s^2}$ wirkt am stärksten.`,
      misconception: 'phys-mis-a-gross-schnell',
      why: { detailed: T`Die Beschleunigung ist hier zu jeder Zeit gleich. Bei $t = 3\,\mathrm{s}$ ist $v = 0$: Er ist dort am langsamsten.`, short: T`Bei $t = 3\,\mathrm{s}$ ist $v = 0$.` },
    },
    {
      id: 'f4',
      text: T`Er kehrt um, und ab da ist $a = +2\,\mathrm{m/s^2}$.`,
      misconception: 'phys-mis-a-in-bewegungsrichtung',
      why: { detailed: T`$a(t) = \dot v(t)$ ist hier zu jeder Zeit dieselbe Zahl. Ändert sie sich, nur weil die Bewegung die Richtung wechselt?`, short: T`Ändert sich $a(t)$ hier überhaupt?` },
    },
  ],
  hint: T`Setze $t = 3\,\mathrm{s}$ in $v(t)$ ein, und leite $v(t)$ für $a$ ab.`,
  explanation: {
    detailed: T`$v(3\,\mathrm{s}) = 6 - 6 = 0$, vorher positiv, danach negativ: Er kehrt um. $a(t) = \dot v(t) = -2\,\mathrm{m/s^2}$ zu jeder Zeit; ohne Beschleunigung bliebe er nach dem Anhalten stehen. Wo er dabei ist, sagt $v(t)$ allein nicht.`,
    short: T`$v = 0$, $a = -2\,\mathrm{m/s^2}$: Umkehr.`,
  },
  cards: [CARD_FKT.umkehr],
})

const FKT_WEG = single({
  id: 'ph-b-fkt-weg',
  no: 392,
  level: 3,
  fact: 'path-with-turn',
  part: FKT,
  title: 'Weg mit Umkehr',
  prompt: T`Eine Kugel rollt in einer Rinne hinauf und wieder zurück. Bei $t = 0$ ist sie bei $x = 0$, sie kehrt bei $x = 4\,\mathrm{m}$ um, und am Ende der Messung ist sie bei $x = 1\,\mathrm{m}$. Welchen Weg hat sie zurückgelegt?`,
  correct: { id: 'r', text: T`$7\,\mathrm{m}$` },
  wrong: [
    {
      id: 'f1',
      text: T`$1\,\mathrm{m}$`,
      misconception: 'phys-mis-weg-gleich-verschiebung',
      why: { detailed: T`Das ist der Abstand zwischen Anfang und Ende, die Verschiebung. Die Kugel ist unterwegs aber hinauf und wieder zurück gerollt.`, short: T`Hin und zurück zählen.` },
    },
    {
      id: 'f2',
      text: T`$4\,\mathrm{m}$`,
      misconception: 'phys-mis-weg-gleich-verschiebung',
      why: { detailed: 'Nach der Umkehr rollt sie weiter, zurück bis zum Ende der Messung. Auch dieses Stück zählt zum Weg.', short: 'Der Rückweg zählt mit.' },
    },
    {
      id: 'f3',
      text: T`$5\,\mathrm{m}$`,
      misconception: 'phys-mis-ort-weg',
      why: { detailed: T`Orte sind Lagen auf der Achse, keine Wegstücke. Wie weit ist sie hinauf gerollt, und wie weit zurück?`, short: T`Wegstücke statt Orte.` },
    },
    {
      id: 'f4',
      text: T`$3\,\mathrm{m}$`,
      misconception: 'phys-mis-weg-gleich-verschiebung',
      why: { detailed: 'Das ist nur der Rückweg. Hinauf bis zur Umkehr ist sie auch gerollt.', short: 'Der Hinweg zählt mit.' },
    },
  ],
  hint: 'Teile am Umkehrpunkt: hinauf und zurück, jedes Stück mit seinem Betrag.',
  explanation: {
    detailed: T`Hinauf $4\,\mathrm{m}$, zurück von $4\,\mathrm{m}$ auf $1\,\mathrm{m}$, also $3\,\mathrm{m}$: zusammen $7\,\mathrm{m}$. Die Verschiebung ist nur $1\,\mathrm{m}$.`,
    short: T`$4\,\mathrm{m} + 3\,\mathrm{m} = 7\,\mathrm{m}$`,
  },
  cards: [CARD_FKT.umkehr],
})

const FKT_SCHNELLSTE = single({
  id: 'ph-b-fkt-schnellste',
  no: 393,
  level: 3,
  fact: 'fastest-point',
  part: FKT,
  title: 'Wo ein Körper am schnellsten ist',
  prompt: T`Die Geschwindigkeit eines Körpers wächst erst und nimmt dann wieder ab. Woran erkennt man die Zeit, zu der er am schnellsten ist?`,
  correct: { id: 'r', text: T`Dort ist $a = 0$, am Gipfel der $v$-$t$-Kurve.` },
  wrong: [
    {
      id: 'f1',
      text: T`Dort ist $x$ am größten, am Gipfel der $x$-$t$-Kurve.`,
      misconception: 'phys-mis-ort-gleich-tempo',
      why: { detailed: T`Der höchste Punkt der $x$-$t$-Kurve ist der größte Ort; dort ist die Kurve gerade waagerecht. Gesucht ist der Gipfel einer anderen Kurve.`, short: T`Gesucht ist der Gipfel von $v(t)$.` },
    },
    {
      id: 'f2',
      text: T`Dort ist $a$ am größten, am Gipfel der $a$-$t$-Kurve.`,
      misconception: 'phys-mis-a-gross-schnell',
      why: { detailed: T`Wo $a$ am größten ist, wächst die Geschwindigkeit am schnellsten; sie wächst danach aber weiter. Was gilt, wo sie aufhört zu wachsen?`, short: T`Wo hört $v$ auf zu wachsen?` },
    },
    {
      id: 'f3',
      text: T`Dort ist $v = 0$, an der Nullstelle der $v$-$t$-Kurve.`,
      misconception: 'phys-mis-v-null-a-null',
      why: { detailed: T`Bei $v = 0$ steht er still, dort ist er am langsamsten. Gesucht ist der Gipfel von $v(t)$.`, short: T`Bei $v = 0$ steht er.` },
    },
    {
      id: 'f4',
      text: T`Dort ist $x = 0$, am Nullpunkt der Achse.`,
      misconception: 'phys-mis-umkehr-nullpunkt',
      why: { detailed: 'Den Nullpunkt der Achse legt man selbst fest. Mit der Geschwindigkeit hat er nichts zu tun.', short: 'Den Nullpunkt legt man selbst fest.' },
    },
  ],
  hint: 'Bis zu diesem Augenblick wird er schneller, danach langsamer. Was gilt dort für die Änderung der Geschwindigkeit?',
  explanation: {
    detailed: T`Am Gipfel der $v$-$t$-Kurve hört $v$ auf zu wachsen: Ihre Steigung ist $0$, und diese Steigung ist die Beschleunigung. Also $a(t) = 0$ lösen, dann $v$ dort ausrechnen.`,
    short: T`$a(t) = 0$`,
  },
  cards: [CARD_FKT.umkehr],
})

const FKT_ZWEIMAL = multiAt(3)({
  id: 'ph-b-fkt-zweimal',
  no: 394,
  fact: 'integrate-twice',
  part: FKT,
  title: 'Zweimal integrieren',
  prompt: T`Gegeben ist die Beschleunigung $a(t)$ eines Körpers; gesucht ist sein Ort $x(t)$. Welche Aussagen stimmen?`,
  correct: [T`Man braucht zwei Startwerte: $v_0$ und $x_0$.`, T`Die Konstante beim ersten Integrieren hat die Einheit $\mathrm{m/s}$.`, T`Leitet man das Ergebnis zweimal ab, muss wieder $a(t)$ herauskommen.`],
  wrong: [
    {
      id: 'f1',
      text: 'Die Konstanten darf man weglassen, wenn nur ein Ort gesucht ist.',
      misconception: 'phys-mis-konstante-egal',
      why: { detailed: T`Ohne Konstanten fehlen die Angaben, wie schnell und wo der Körper startet. Würde $x(t)$ dann zu jeder Bewegung mit diesem $a(t)$ passen?`, short: T`Was fehlt ohne Konstanten?` },
    },
    {
      id: 'f2',
      text: T`Beim ersten Integrieren kommt der Startort $x_0$ dazu.`,
      misconception: 'phys-mis-startwerte-vertauscht',
      why: { detailed: T`Beim ersten Integrieren entsteht $v(t)$. Die Konstante muss dieselbe Einheit haben wie das, was dabei entsteht.`, short: T`Prüfe die Einheit der ersten Konstanten.` },
    },
    {
      id: 'f3',
      text: T`Man leitet $a(t)$ zweimal ab, dann erhält man $x(t)$.`,
      misconception: 'phys-mis-ableiten-integrieren',
      why: { detailed: T`Ableiten macht die Hochzahlen kleiner. Von $a(t)$ zu $x(t)$ müssen sie größer werden.`, short: T`Von $a$ zu $x$ werden die Hochzahlen größer.` },
    },
    {
      id: 'f4',
      text: T`Vor $t^2$ steht in $x(t)$ dieselbe Zahl wie in $a(t)$ ohne $t$.`,
      misconception: 'phys-mis-koeffizient-a',
      why: { detailed: T`Aus $a_0$ wird beim ersten Integrieren $a_0\,t$, beim zweiten ein Glied mit $t^2$. Wodurch teilt man dabei?`, short: T`Beim Integrieren wird geteilt.` },
    },
  ],
  hint: T`Erst von $a$ zu $v$, dann von $v$ zu $x$: Bei jedem Schritt kommt ein Startwert dazu.`,
  explanation: {
    detailed: T`$v(t) = \int a\,\mathrm{d}t + v_0$ und $x(t) = \int v\,\mathrm{d}t + x_0$: zwei Konstanten, die erste in $\mathrm{m/s}$, die zweite in $\mathrm{m}$. Aus der Zahl $a_0$ in $a(t)$ wird in $x(t)$ das Glied $\frac{a_0}{2}\,t^2$. Probe: zweimal ableiten.`,
    short: T`Zwei Startwerte: $v_0$, dann $x_0$.`,
  },
  cards: [CARD_FKT.integrieren],
})

const QUESTIONS: readonly Question[] = [GLEICHFOERMIG, ZEICHEN, VORZEICHEN, SCHNELLSTE, ORDNEN, HAELFTEN, MITTEL_AUSSAGEN, NULLPUNKT, PAUSE, MASSE, DOPPELT, HIN_ZURUECK, KILOMETER,
  BESCHL_BEDEUTUNG,
  AUS_DEM_STAND,
  EINHEIT_A,
  RICHTUNG_A,
  DOPPELT_SCHNELL,
  VORZEICHEN_A,
  MITTEL_FORMEL,
  ANHALTEWEG_DOPPELT,
  UMKEHR,
  ORDNEN_BREMSWEG,
  BREMSEN_ZWEI_ZEITEN,
  FALL_MASSE,
  GIPFEL,
  G_BEDEUTUNG,
  DOPPELTE_FALLZEIT,
  FALL_VORZEICHEN,
  WURF_SYMMETRIE,
  VT_WURF_UNTEN,
  VIERFACHE_HOEHE,
  NEGATIVE_LOESUNG,
  ZWEI_STEINE,
  ZWEI_ZEITEN,
  ANNAEHERUNG,
  HINTERHER,
  TREFFPUNKT,
  SCHNITTPUNKT,
  GEMEINSAME_UHR,
  SPAETER_START,
  NEGATIVE_EINHOLZEIT,
  IM_AUGENBLICK,
  DOPPELT_BEIM_EINHOLEN,
  GROESSTER_ABSTAND,
  VOR_DEM_START,
  ANFAHREN_AUSSAGEN,
  ABS_STARTWERT,
  ABS_GLEICH_VT,
  ABS_GRENZE,
  ABS_FLAECHE,
  ABS_AT_FORM,
  ABS_WIDERSPRUCH,
  ABS_TRAPEZ,
  ABS_GRENZE_AUSSAGEN,
  ABS_BREMSEN_FALL,
  ABS_SINKEN,
  ABS_BRENNSCHLUSS,
  ABS_RAKETE_AUSSAGEN,
  FKT_ABLEITUNG,
  FKT_KOEFFIZIENT,
  FKT_KONSTANTE,
  FKT_ACHSENABSCHNITT,
  FKT_FALLENDE_GERADE,
  FKT_MITTEL_MOMENTAN,
  FKT_TANGENTE,
  FKT_A_AUS_V,
  FKT_AUSSAGEN,
  FKT_UMKEHR,
  FKT_WEG,
  FKT_SCHNELLSTE,
  FKT_ZWEIMAL,
]

export const BEWEGUNG_BANK: QuestionBank = { course: 'phys-bewegung', questions: QUESTIONS, retired: [] }
