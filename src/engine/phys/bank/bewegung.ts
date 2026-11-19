import type { MatchQuestion, MultiChoice, OrderQuestion, Question, QuestionBank, QuestionLevel, SingleChoice } from '../../quiz/types.ts'

// Wissensfragen der Tätigkeit „Bewegungen“ (M10 Schritt 2a), seit Schritt 2a-1 Baustein „Gleichförmige Bewegung“ (Id
// „gleichfoermig“: gleichbleibende Geschwindigkeit, Vorzeichen auf der Achse, Ortsfunktion, mittlere Geschwindigkeit und
// mittleres Tempo). In eigenen Worten nach docs/PHYSIK.md („Bewegungen geradeaus“). Nummern: Stufe · 100 + laufende Nummer;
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

const QUESTIONS: readonly Question[] = [GLEICHFOERMIG, ZEICHEN, VORZEICHEN, SCHNELLSTE, ORDNEN, HAELFTEN, MITTEL_AUSSAGEN, NULLPUNKT, PAUSE, MASSE, DOPPELT, HIN_ZURUECK, KILOMETER]

export const BEWEGUNG_BANK: QuestionBank = { course: 'phys-bewegung', questions: QUESTIONS, retired: [] }
