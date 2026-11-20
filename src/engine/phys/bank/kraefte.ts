import type { MatchQuestion, MultiChoice, Question, QuestionBank, QuestionLevel, SingleChoice } from '../../quiz/types.ts'

// Wissensfragen der Tätigkeit „Kräfte“ (M10 Schritt 3a), seit Schritt 3a-1 Bausteine „Freikörperbild“ (Id „freikoerper“,
// Nummern ab 1) und „Newtons Axiome“ (Id „axiome“, Nummern ab 11), seit 3a-2 „Kraft und Beschleunigung“ (Id „grundgesetz“, ab 21), seit 3a-3 „Gewicht und Gravitation“ (Id „gravitation“, ab 31). In eigenen Worten nach docs/PHYSIK.md („Kräfte“,
// Wissensfragen zu Axiomen und Bezugssystemen). Nummern: Stufe · 100 + laufende Nummer. Nie neu vergeben, gelöschte kommen in
// retired.

const T = String.raw

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })

const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })

const FK = 'freikoerper'
const AX = 'axiome'
const GG = 'grundgesetz'
const GR = 'gravitation'
const CARD = {
  gewicht: 'phys-masse-gewicht',
  gesetz: 'phys-gravitationsgesetz',
  g: 'phys-fallbeschleunigung',
  abstand: 'phys-abstand-mittelpunkte',
  fk: 'phys-freikoerperbild',
  arten: 'phys-kraftarten',
  newton: 'phys-newton-resultierende',
  paar: 'phys-actio-reactio',
  gg: 'phys-grundgesetz',
  bewegung: 'phys-kraft-bewegung',
  widerstand: 'phys-fahrwiderstand',
  faktor: 'phys-kraft-faktor',
} as const

// ---------------------------------------------------------------- Freikörperbild

const FK_INHALT = single({
  id: 'ph-k-fk-inhalt',
  no: 101,
  level: 1,
  fact: 'fbd-content',
  part: FK,
  title: 'Freikörperbild',
  prompt: 'Welche Kräfte gehören in das Freikörperbild eines Körpers?',
  correct: { id: 'r', text: 'Alle Kräfte, die andere Körper auf ihn ausüben, auch die Gewichtskraft der Erde.' },
  wrong: [
    { id: 'f1', text: 'Alle Kräfte, die der Körper selbst auf andere Körper ausübt, etwa auf die Unterlage.', misconception: 'phys-mis-fk-eigene-kraefte' },
    { id: 'f2', text: 'Alle Kräfte der ganzen Anordnung, auch die auf die Unterlage und die Decke.', misconception: 'phys-mis-fk-eigene-kraefte' },
    { id: 'f3', text: 'Nur Kräfte, die ihn bewegen; ruht er, ist das Bild leer.', misconception: 'phys-mis-ruhe-keine-kraft' },
    { id: 'f4', text: 'Nur eine Kraft in Bewegungsrichtung, wenn er sich bewegt.', misconception: 'phys-mis-bewegung-braucht-kraft' },
  ],
  hint: 'Man schneidet den Körper gedanklich frei: Was wirkt von außen auf ihn?',
  explanation: {
    detailed: 'Im Freikörperbild steht der Körper allein, und an ihm stehen alle Kräfte, die andere Körper auf ihn ausüben: die Gewichtskraft (die Erde, ohne Berührung) und an jeder Berührstelle eine Kraft. Was er selbst auf andere ausübt, gehört in deren Bild.',
    short: 'Alle Kräfte auf den Körper, keine von ihm.',
  },
  cards: [CARD.fk],
})

const FK_BUCH = multiAt(1)({
  id: 'ph-k-fk-buch',
  no: 102,
  fact: 'fbd-book-table',
  part: FK,
  title: 'Buch auf dem Tisch',
  prompt: 'Ein Buch liegt still auf dem Tisch. Welche Aussagen stimmen?',
  correct: [
    'Auf das Buch wirken die Gewichtskraft und die Normalkraft des Tisches.',
    'Die beiden Kräfte auf das Buch sind gleich groß und entgegengesetzt.',
    'Die Kraft, mit der das Buch auf den Tisch drückt, wirkt auf den Tisch.',
  ],
  wrong: [
    { id: 'f1', text: 'Auf ein ruhendes Buch wirkt keine Kraft.', misconception: 'phys-mis-ruhe-keine-kraft' },
    { id: 'f2', text: 'Gewichtskraft und Normalkraft sind Kraft und Gegenkraft nach dem 3. Axiom.', misconception: 'phys-mis-gleichgewicht-paar' },
    { id: 'f3', text: 'Die Kraft, mit der das Buch auf den Tisch drückt, gehört ins Freikörperbild des Buchs.', misconception: 'phys-mis-fk-eigene-kraefte' },
  ],
  hint: 'Wer berührt das Buch, und wer zieht ohne Berührung?',
  explanation: {
    detailed: 'Auf das Buch wirken die Gewichtskraft (die Erde zieht) und die Normalkraft (der Tisch drückt). Sie heben sich auf, weil das Buch ruht: Das ist Gleichgewicht. Die Gegenkraft zur Normalkraft ist die Kraft des Buchs auf den Tisch; sie wirkt auf den Tisch.',
    short: 'Gewichtskraft und Normalkraft im Gleichgewicht; die Druckkraft wirkt auf den Tisch.',
  },
  cards: [CARD.fk],
})

const FK_BALL = single({
  id: 'ph-k-fk-ball',
  no: 103,
  level: 1,
  fact: 'fbd-thrown-ball',
  part: FK,
  title: 'Ball im Flug',
  prompt: 'Ein Ball fliegt nach dem Wurf durch die Luft. Den Luftwiderstand kannst du vernachlässigen. Welche Kräfte wirken auf den Ball?',
  correct: { id: 'r', text: 'Nur die Gewichtskraft, senkrecht nach unten.' },
  wrong: [
    { id: 'f1', text: 'Die Gewichtskraft und eine Kraft in Flugrichtung.', misconception: 'phys-mis-bewegung-braucht-kraft' },
    { id: 'f2', text: 'Die Gewichtskraft und die Kraft der Hand, die langsam nachlässt.', misconception: 'phys-mis-bewegung-braucht-kraft' },
    { id: 'f3', text: 'Keine, solange er fliegt.', misconception: 'phys-mis-ruhe-keine-kraft' },
    { id: 'f4', text: 'Nur eine Kraft in Flugrichtung; die Gewichtskraft wirkt erst ab dem höchsten Punkt.', misconception: 'phys-mis-bewegung-braucht-kraft' },
  ],
  hint: 'Was berührt den Ball nach dem Abwurf noch?',
  explanation: {
    detailed: 'Nach dem Abwurf berührt nichts mehr den Ball, und den Luftwiderstand lassen wir weg. Es bleibt nur die Gewichtskraft, die ohne Berührung wirkt. Dass der Ball weiterfliegt, liegt an seiner Trägheit, nicht an einer Kraft in Flugrichtung.',
    short: 'Ohne Berührung nur die Gewichtskraft.',
  },
  cards: [CARD.fk, CARD.newton],
})

const FK_RAMPE = multiAt(2)({
  id: 'ph-k-fk-rampe',
  no: 201,
  fact: 'fbd-incline-rest',
  part: FK,
  title: 'Klotz auf der schiefen Ebene',
  prompt: 'Ein Klotz liegt still auf einer schiefen Ebene. Welche Aussagen stimmen?',
  correct: [
    'Auf den Klotz wirken Gewichtskraft, Normalkraft und Haftreibung.',
    'Die Normalkraft steht senkrecht auf der Ebene.',
    'Die Haftreibung zeigt die Ebene hinauf.',
  ],
  wrong: [
    { id: 'f1', text: 'Neben der Gewichtskraft wirkt noch die Hangabtriebskraft als eigene Kraft.', misconception: 'phys-mis-hangabtrieb-eigene-kraft' },
    { id: 'f2', text: 'Die Normalkraft ist so groß wie die Gewichtskraft.', misconception: 'phys-mis-normal-gleich-gewicht' },
    { id: 'f3', text: 'Weil der Klotz ruht, wirken keine Kräfte auf ihn.', misconception: 'phys-mis-ruhe-keine-kraft' },
  ],
  hint: 'Wohin würde der Klotz ohne Reibung rutschen? Und in welche Richtung drückt eine Fläche?',
  explanation: {
    detailed: T`Auf den Klotz wirken drei Kräfte: die Gewichtskraft senkrecht nach unten, die Normalkraft senkrecht zur Ebene und die Haftreibung die Ebene hinauf, gegen das drohende Rutschen. Der Hangabtrieb ist nur der Anteil der Gewichtskraft längs der Ebene, und die Normalkraft ist mit $F_\mathrm{G} \cos\alpha$ kleiner als die Gewichtskraft.`,
    short: 'Gewichtskraft, Normalkraft senkrecht zur Ebene, Haftreibung hinauf.',
  },
  cards: [CARD.arten],
})

const FK_ZIEHEN = single({
  id: 'ph-k-fk-ziehen',
  no: 202,
  level: 2,
  fact: 'fbd-pulled-constant',
  part: FK,
  title: 'Kiste gleichförmig gezogen',
  prompt: 'Eine Kiste wird an einem waagrechten Seil mit gleichbleibender Geschwindigkeit über den Boden gezogen. Was gilt für die waagrechten Kräfte auf die Kiste?',
  correct: { id: 'r', text: 'Seilkraft und Gleitreibung sind gleich groß, und die Kräfte heben sich auf.' },
  wrong: [
    { id: 'f1', text: 'Die Seilkraft ist größer als die Reibung, sonst bewegte sich die Kiste nicht.', misconception: 'phys-mis-bewegung-braucht-kraft' },
    { id: 'f2', text: 'Die Seilkraft muss etwas größer sein, damit die Kiste in Bewegung bleibt.', misconception: 'phys-mis-bewegung-braucht-kraft' },
    { id: 'f3', text: 'Seilkraft und Reibung sind Kraft und Gegenkraft nach dem 3. Axiom.', misconception: 'phys-mis-gleichgewicht-paar' },
    { id: 'f4', text: 'Je schneller gezogen wird, desto größer ist die resultierende Kraft.', misconception: 'phys-mis-kraft-proportional-v' },
  ],
  hint: 'Die Geschwindigkeit bleibt gleich. Was sagt das 1. Axiom dann über die Summe der Kräfte?',
  explanation: {
    detailed: 'Die Kiste wird nicht schneller und nicht langsamer, ihre Beschleunigung ist $0$. Nach dem 1. Axiom heben sich dann alle Kräfte auf: waagrecht Seilkraft und Gleitreibung, senkrecht Gewichtskraft und Normalkraft. Beide Kräfte wirken auf die Kiste; sie halten sich das Gleichgewicht und sind kein Paar nach dem 3. Axiom.',
    short: 'Gleichförmig: Seilkraft und Reibung heben sich auf.',
  },
  cards: [CARD.newton],
})

const FK_LKW = single({
  id: 'ph-k-fk-lkw',
  no: 301,
  level: 3,
  fact: 'fbd-truck-crate',
  part: FK,
  title: 'Kiste auf dem Lkw',
  prompt: 'Ein Lkw fährt an. Die Kiste auf seiner Ladefläche rutscht nicht. Wohin zeigt die Haftreibung auf die Kiste?',
  correct: { id: 'r', text: 'In Fahrtrichtung: Sie nimmt die Kiste mit.' },
  wrong: [
    { id: 'f1', text: 'Gegen die Fahrtrichtung, wie jede Reibung.', misconception: 'phys-mis-reibung-gegen-fahrt' },
    {
      id: 'f2',
      text: 'Nirgendwohin, die Kiste rutscht ja nicht.',
      misconception: 'phys-mis-ruhe-keine-kraft',
      why: { detailed: 'Die Kiste ruht nur relativ zur Ladefläche; mit dem Lkw wird sie schneller. Dafür braucht es eine waagrechte Kraft. Welcher Körper berührt die Kiste und kann sie waagrecht ziehen?', short: 'Die Kiste wird mit dem Lkw schneller: Dafür braucht es eine Kraft.' },
    },
    { id: 'f3', text: 'Nach hinten, weil die Trägheitskraft die Kiste nach hinten drückt.', misconception: 'phys-mis-traegheitskraft-echt' },
    { id: 'f4', text: 'Nach hinten: Die Kiste will zurückbleiben, also zieht die Reibung sie zurück.', misconception: 'phys-mis-reibung-gegen-fahrt' },
  ],
  hint: 'Was würde die Kiste ohne Reibung tun, während der Lkw anfährt? Und welche Kraft beschleunigt die Kiste?',
  explanation: {
    detailed: T`Ohne Reibung bliebe die Kiste zurück, während die Ladefläche nach vorn fährt. Sie wird aber mitbeschleunigt, und die einzige waagrechte Kraft auf sie ist die Haftreibung: Nach $\sum \vec F = m\,\vec a$ zeigt sie in Fahrtrichtung.`,
    short: 'Die Haftreibung beschleunigt die Kiste in Fahrtrichtung.',
  },
  cards: [CARD.arten, CARD.newton],
})

const FK_WAAGE = single({
  id: 'ph-k-fk-waage',
  no: 302,
  level: 3,
  fact: 'elevator-scale',
  part: FK,
  title: 'Waage im Aufzug',
  prompt: 'Du stehst im Aufzug auf einer Personenwaage. Der Aufzug fährt nach unten und bremst vor dem Erdgeschoss. Was zeigt die Waage?',
  correct: { id: 'r', text: 'Mehr als in Ruhe, weil die Beschleunigung nach oben zeigt.' },
  wrong: [
    {
      id: 'f1',
      text: 'Weniger als in Ruhe, weil der Aufzug nach unten fährt.',
      misconception: 'phys-mis-fahrtrichtung',
      why: { detailed: 'Die Waage zeigt die Normalkraft, und die hängt an der Beschleunigung, nicht an der Fahrtrichtung: $F_\\mathrm{N} = m\\,(g + a)$ mit $a$ positiv nach oben. Wohin zeigt die Beschleunigung eines Aufzugs, der auf dem Weg nach unten langsamer wird?', short: 'Es zählt die Beschleunigung, nicht die Fahrtrichtung.' },
    },
    { id: 'f2', text: 'Genauso viel wie in Ruhe: Die Normalkraft ist immer so groß wie die Gewichtskraft.', misconception: 'phys-mis-normal-gleich-gewicht' },
    {
      id: 'f3',
      text: 'Mehr als in Ruhe, weil die Fahrt nach unten das Gewicht vergrößert.',
      misconception: 'phys-mis-fahrtrichtung',
      why: { detailed: 'Die Fahrtrichtung entscheidet nicht: Bei gleichförmiger Fahrt nach unten zeigt die Waage genau dasselbe wie in Ruhe. Was die Anzeige ändert, ist allein die Beschleunigung.', short: 'Die Fahrtrichtung entscheidet nicht.' },
    },
    { id: 'f4', text: 'Weniger als in Ruhe, weil eine Trägheitskraft dich nach oben zieht.', misconception: 'phys-mis-traegheitskraft-echt' },
  ],
  hint: 'Die Waage zeigt die Normalkraft. Wohin zeigt die Beschleunigung, wenn ein Aufzug auf dem Weg nach unten bremst?',
  explanation: {
    detailed: T`Die Waage zeigt, wie stark sie dich nach oben drückt: die Normalkraft $F_\mathrm{N} = m\,(g + a)$, mit $a$ positiv nach oben. Wer auf dem Weg nach unten bremst, wird nach oben beschleunigt; dann ist $F_\mathrm{N}$ größer als in Ruhe. Die Fahrtrichtung spielt keine Rolle.`,
    short: 'Beschleunigung nach oben: größere Normalkraft.',
  },
  cards: [CARD.newton],
})

// ---------------------------------------------------------------- Newtons Axiome

const AX_TRAEGHEIT = single({
  id: 'ph-k-ax-traegheit',
  no: 111,
  level: 1,
  fact: 'first-law',
  part: AX,
  title: '1. Axiom',
  prompt: 'Was sagt das 1. Axiom (Trägheitsprinzip)?',
  correct: { id: 'r', text: 'Ohne resultierende Kraft ruht ein Körper oder bewegt sich gleichförmig geradeaus.' },
  wrong: [
    { id: 'f1', text: 'Ohne Kraft kommt ein bewegter Körper nach einiger Zeit von selbst zur Ruhe, wie ein rollender Ball.', misconception: 'phys-mis-bewegung-braucht-kraft' },
    { id: 'f2', text: 'Ein Körper bewegt sich nur so lange, wie eine Kraft in Bewegungsrichtung auf ihn wirkt.', misconception: 'phys-mis-bewegung-braucht-kraft' },
    { id: 'f3', text: 'Je schneller ein Körper ist, desto größer ist die Kraft auf ihn.', misconception: 'phys-mis-kraft-proportional-v' },
    { id: 'f4', text: 'Auf einen ruhenden Körper wirkt keine Kraft.', misconception: 'phys-mis-ruhe-keine-kraft' },
  ],
  hint: 'Trägheit heißt: Ein Körper behält seinen Bewegungszustand.',
  explanation: {
    detailed: 'Nach dem 1. Axiom behält ein Körper seinen Bewegungszustand, solange die Summe der Kräfte auf ihn $0$ ist: Er ruht weiter oder bewegt sich mit gleicher Geschwindigkeit geradeaus. Bewegung braucht keine Kraft, nur eine Änderung der Bewegung.',
    short: 'Ohne resultierende Kraft keine Änderung der Bewegung.',
  },
  cards: [CARD.newton],
})

const AX_ZUORDNEN: MatchQuestion = {
  kind: 'match',
  id: 'ph-k-ax-zuordnen',
  no: 112,
  level: 1,
  fact: 'three-laws',
  part: AX,
  title: 'Newtons Axiome',
  prompt: 'Welches Axiom sagt das?',
  pairs: [
    { id: 'a', left: 'Ohne resultierende Kraft ändert sich die Bewegung nicht.', right: '1. Axiom' },
    { id: 'b', left: T`$\sum \vec F = m\,\vec a$`, right: '2. Axiom' },
    { id: 'c', left: 'Zu jeder Kraft gibt es eine gleich große Gegenkraft.', right: '3. Axiom' },
    { id: 'd', left: 'Trägheitsprinzip', right: '1. Axiom' },
    { id: 'e', left: 'Aktionsprinzip', right: '2. Axiom' },
    { id: 'f', left: 'actio gleich reactio', right: '3. Axiom' },
  ],
  traps: [
    { pair: 'c', right: '1. Axiom', misconception: 'phys-mis-gleichgewicht-paar' },
    { pair: 'a', right: '3. Axiom', misconception: 'phys-mis-gleichgewicht-paar' },
    { pair: 'f', right: '1. Axiom', misconception: 'phys-mis-paar-hebt-auf' },
  ],
  hint: 'Erstes: Trägheit. Zweites: Kraft und Beschleunigung. Drittes: Wechselwirkung zweier Körper.',
  explanation: {
    detailed: T`1. Axiom (Trägheitsprinzip): Ohne resultierende Kraft keine Änderung der Bewegung. 2. Axiom (Aktionsprinzip): $\sum \vec F = m\,\vec a$. 3. Axiom (actio gleich reactio): Übt A eine Kraft auf B aus, übt B eine gleich große, entgegengesetzte auf A aus.`,
    short: 'Trägheit, F = m a, actio gleich reactio.',
  },
  cards: [CARD.newton, CARD.paar],
}

const AX_BALL = multiAt(1)({
  id: 'ph-k-ax-ball',
  no: 113,
  fact: 'third-law-ball',
  part: AX,
  title: 'Kraft und Gegenkraft',
  prompt: 'Ein Ball liegt still auf dem Boden. Welche Aussagen zum 3. Axiom stimmen?',
  correct: [
    'Die Erde zieht den Ball an, und der Ball zieht die Erde genauso stark an.',
    'Der Ball drückt auf den Boden, und der Boden drückt genauso stark auf den Ball.',
  ],
  wrong: [
    { id: 'f1', text: 'Die Gegenkraft zur Gewichtskraft des Balls ist die Normalkraft des Bodens.', misconception: 'phys-mis-gleichgewicht-paar' },
    { id: 'f2', text: 'Die Erde zieht den Ball stärker an als der Ball die Erde, weil sie schwerer ist.', misconception: 'phys-mis-gegenkraft-groesser' },
    { id: 'f3', text: 'Kraft und Gegenkraft heben sich auf, darum bleibt der Ball liegen.', misconception: 'phys-mis-paar-hebt-auf' },
  ],
  hint: 'Kraft und Gegenkraft: dieselbe Wechselwirkung, die beiden Körper vertauscht.',
  explanation: {
    detailed: 'Es gibt zwei Wechselwirkungen: Erde und Ball ziehen sich gegenseitig an, Boden und Ball drücken gegeneinander. Jede liefert ein Paar gleich großer, entgegengesetzter Kräfte auf verschiedene Körper. Dass der Ball liegen bleibt, liegt am Gleichgewicht der beiden Kräfte auf den Ball (Gewichtskraft und Normalkraft), nicht am 3. Axiom.',
    short: 'Zwei Paare: Anziehung Erde und Ball, Druck Boden und Ball.',
  },
  cards: [CARD.paar],
})

const AX_PFERD = single({
  id: 'ph-k-ax-pferd',
  no: 211,
  level: 2,
  fact: 'horse-cart',
  part: AX,
  title: 'Pferd und Wagen',
  prompt: 'Ein Pferd zieht einen Wagen an. Nach dem 3. Axiom zieht der Wagen genauso stark am Pferd. Warum fahren beide trotzdem los?',
  correct: { id: 'r', text: 'Die Kräfte wirken auf verschiedene Körper; das Pferd stößt sich am Boden ab.' },
  wrong: [
    {
      id: 'f1',
      text: 'Das Pferd zieht etwas stärker am Wagen als der Wagen am Pferd.',
      misconception: 'phys-mis-gegenkraft-groesser',
      why: { detailed: 'Nach dem 3. Axiom ziehen Pferd und Wagen auch beim Anfahren gleich stark aneinander. Der Grund fürs Losfahren liegt woanders: Welche Kräfte wirken auf das Pferd allein?', short: 'Wo greifen die Kräfte an, und welche wirken auf das Pferd allein?' },
    },
    {
      id: 'f2',
      text: 'Kraft und Gegenkraft heben sich auf; los geht es erst, wenn eine von beiden nachgibt.',
      misconception: 'phys-mis-paar-hebt-auf',
      why: { detailed: 'Zwei Kräfte heben sich nur auf, wenn sie am selben Körper angreifen. Wo greift die Kraft des Pferds an, wo die des Wagens?', short: 'Wo greifen die Kräfte an, und welche wirken auf das Pferd allein?' },
    },
    {
      id: 'f3',
      text: 'Das 3. Axiom gilt nur, solange Pferd und Wagen noch stehen.',
      misconception: 'phys-mis-paar-nur-ruhe',
      why: { detailed: 'Das 3. Axiom gilt immer, auch beim Anfahren. Der Grund fürs Losfahren liegt woanders: Welche Kräfte wirken auf das Pferd allein?', short: 'Wo greifen die Kräfte an, und welche wirken auf das Pferd allein?' },
    },
    {
      id: 'f4',
      text: 'Der Wagen ist träge, darum ist seine Gegenkraft beim Anfahren noch etwas kleiner.',
      misconception: 'phys-mis-paar-nur-ruhe',
      why: { detailed: 'Trägheit macht keine Gegenkraft kleiner; das 3. Axiom gilt in jedem Augenblick. Der Grund fürs Losfahren liegt woanders: Welche Kräfte wirken auf das Pferd allein?', short: 'Wo greifen die Kräfte an, und welche wirken auf das Pferd allein?' },
    },
  ],
  hint: 'Auf welchen Körper wirkt die Kraft des Pferds, auf welchen die des Wagens? Welche Kräfte wirken noch auf das Pferd?',
  explanation: {
    detailed: 'Die Kraft des Pferds wirkt auf den Wagen, die Gegenkraft des Wagens auf das Pferd; darum heben sie sich nie auf. Ob der Wagen anfährt, entscheiden alle Kräfte auf den Wagen. Das Pferd kommt voran, weil der Boden über die Hufe stärker nach vorn auf das Pferd wirkt, als der Wagen es zurückhält.',
    short: 'Verschiedene Körper; das Pferd stößt sich am Boden ab.',
  },
  cards: [CARD.paar],
})

const AX_AUTO = single({
  id: 'ph-k-ax-auto',
  no: 212,
  level: 2,
  fact: 'car-constant-speed',
  part: AX,
  title: 'Resultierende Kraft',
  prompt: 'Ein Auto fährt mit gleichbleibender Geschwindigkeit geradeaus. Wie groß ist die resultierende Kraft auf das Auto?',
  correct: { id: 'r', text: 'Sie ist $0$: Antrieb und Widerstände heben sich gerade auf.' },
  wrong: [
    { id: 'f1', text: 'Sie zeigt in Fahrtrichtung, sonst würde das Auto immer langsamer werden.', misconception: 'phys-mis-bewegung-braucht-kraft' },
    { id: 'f2', text: 'So groß wie die Antriebskraft, die das Auto in Bewegung hält.', misconception: 'phys-mis-bewegung-braucht-kraft' },
    { id: 'f3', text: 'Sie ist umso größer, je schneller das Auto fährt.', misconception: 'phys-mis-kraft-proportional-v' },
    { id: 'f4', text: 'Sie zeigt gegen die Fahrtrichtung, weil Luft und Straße das Auto ständig bremsen.', misconception: 'phys-mis-res-einzelkraft' },
  ],
  hint: 'Ändert sich die Geschwindigkeit? Was sagt das 1. Axiom?',
  explanation: {
    detailed: T`Die Geschwindigkeit bleibt nach Betrag und Richtung gleich, also ist $a = 0$. Nach $\sum \vec F = m\,\vec a$ ist dann auch die resultierende Kraft $0$: Die Antriebskraft der Straße auf die Räder ist so groß wie Luftwiderstand und Rollreibung zusammen.`,
    short: T`$a = 0$, also $\sum \vec F = \vec 0$.`,
  },
  cards: [CARD.newton],
})

const AX_INERTIAL = multiAt(2)({
  id: 'ph-k-ax-inertial',
  no: 213,
  fact: 'inertial-frames',
  part: AX,
  title: 'Inertialsysteme',
  prompt: 'Welche Aussagen über Inertialsysteme stimmen?',
  correct: [
    'Ein Zug, der mit gleichbleibender Geschwindigkeit geradeaus fährt, ist wie der Bahnsteig näherungsweise ein Inertialsystem.',
    'Der Bahnsteig ist näherungsweise ein Inertialsystem.',
    'In jedem Inertialsystem gilt das Trägheitsprinzip.',
  ],
  wrong: [
    { id: 'f1', text: 'Ein Zug, der gerade bremst, ist ein Inertialsystem.', misconception: 'phys-mis-inertial-beschleunigt' },
    { id: 'f2', text: 'Ein Karussell, das sich gleichmäßig dreht, ist ein Inertialsystem.', misconception: 'phys-mis-inertial-beschleunigt' },
    { id: 'f3', text: 'Ein fahrender Zug ist nie ein Inertialsystem, weil er sich bewegt.', misconception: 'phys-mis-inertialsystem-ruht' },
  ],
  hint: 'Inertialsystem heißt: unbeschleunigt. Ist eine gleichmäßige Drehung beschleunigt?',
  explanation: {
    detailed: 'Ein Inertialsystem ist unbeschleunigt: Es ruht oder bewegt sich geradlinig mit gleichbleibender Geschwindigkeit, und darin gilt das Trägheitsprinzip. Ein bremsender Zug ist beschleunigt, ein Karussell auch (die Richtung der Geschwindigkeit ändert sich ständig).',
    short: 'Unbeschleunigt, nicht unbedingt in Ruhe.',
  },
  cards: [CARD.newton],
})

const AX_STOSS = single({
  id: 'ph-k-ax-stoss',
  no: 311,
  level: 3,
  fact: 'collision-forces',
  part: AX,
  title: 'Zusammenstoß',
  prompt: 'Ein schwerer Lkw stößt frontal mit einem leichten Auto zusammen. Wie groß sind die Kräfte, die beide während des Stoßes aufeinander ausüben?',
  correct: { id: 'r', text: 'Gleich groß; das Auto wird nur stärker beschleunigt, weil es leichter ist.' },
  wrong: [
    {
      id: 'f1',
      text: 'Der Lkw übt die größere Kraft aus, weil er schwerer ist.',
      misconception: 'phys-mis-gegenkraft-groesser',
      why: { detailed: 'Die Masse entscheidet, wie stark ein Körper auf eine Kraft reagiert ($a = F/m$), nicht, wie stark er drückt. Was sagt das 3. Axiom über die beiden Kräfte einer Wechselwirkung?', short: 'Was sagt das 3. Axiom über die beiden Kräfte?' },
    },
    {
      id: 'f2',
      text: 'Das Auto übt die größere Kraft aus, weil es beim Stoß viel stärker abgebremst wird.',
      misconception: 'phys-mis-gegenkraft-groesser',
      why: { detailed: 'Dass das Auto stärker abgebremst wird, liegt an seiner kleinen Masse ($a = F/m$), nicht an einer größeren Kraft. Was sagt das 3. Axiom über die beiden Kräfte einer Wechselwirkung?', short: 'Was sagt das 3. Axiom über die beiden Kräfte?' },
    },
    {
      id: 'f3',
      text: 'Der schnellere der beiden übt die größere Kraft aus.',
      misconception: 'phys-mis-kraft-proportional-v',
      why: { detailed: 'Die Geschwindigkeit legt keine Kraft fest; Kräfte ändern die Geschwindigkeit. Was sagt das 3. Axiom über die beiden Kräfte einer Wechselwirkung?', short: 'Was sagt das 3. Axiom über die beiden Kräfte?' },
    },
    {
      id: 'f4',
      text: 'Gleich groß nur, wenn beide gleich schnell fahren; sonst übt der schnellere mehr aus.',
      misconception: 'phys-mis-paar-nur-ruhe',
      why: { detailed: 'Das 3. Axiom stellt keine Bedingung an die Geschwindigkeiten; es gilt in jedem Augenblick, auch während eines Stoßes.', short: 'Was sagt das 3. Axiom über die beiden Kräfte?' },
    },
  ],
  hint: 'Das 3. Axiom kennt keine Ausnahme für schwere oder schnelle Körper.',
  explanation: {
    detailed: T`Nach dem 3. Axiom sind die beiden Kräfte in jedem Augenblick gleich groß und entgegengesetzt. Die Wirkung ist verschieden: Nach $a = F/m$ wird das leichte Auto viel stärker beschleunigt als der schwere Lkw.`,
    short: 'Gleich große Kräfte, verschiedene Beschleunigungen.',
  },
  cards: [CARD.paar, CARD.newton],
})

const AX_FREIFALL = single({
  id: 'ph-k-ax-freifall',
  no: 312,
  level: 3,
  fact: 'free-fall-scale',
  part: AX,
  title: 'Waage im freien Fall',
  prompt: 'Du stehst auf einer Personenwaage in einem Aufzug, dessen Seil reißt; Aufzug, Waage und du fallen frei. Was zeigt die Waage?',
  correct: { id: 'r', text: 'Sie zeigt $0$: Waage und du fallen gleich schnell nach unten.' },
  wrong: [
    { id: 'f1', text: 'Dein normales Gewicht, denn deine Masse ändert sich ja nicht.', misconception: 'phys-mis-normal-gleich-gewicht' },
    { id: 'f2', text: 'Mehr als sonst, weil die Fahrt so schnell nach unten geht.', misconception: 'phys-mis-fahrtrichtung' },
    { id: 'f3', text: 'Weniger als sonst, aber nicht $0$, weil die Gewichtskraft weiter wirkt.', misconception: 'phys-mis-normal-gleich-gewicht' },
    { id: 'f4', text: 'Mehr als sonst, weil eine Trägheitskraft dich auf die Waage drückt.', misconception: 'phys-mis-traegheitskraft-echt' },
  ],
  hint: T`Die Waage zeigt die Normalkraft $F_\mathrm{N} = m\,(g + a)$. Wie groß ist $a$ im freien Fall, mit Vorzeichen?`,
  explanation: {
    detailed: T`Im freien Fall ist $a = -g$ (nach unten). Mit $F_\mathrm{N} = m\,(g + a)$ wird die Normalkraft $0$: Die Waage fällt genauso schnell wie du und muss dich nicht mehr tragen. Die Gewichtskraft wirkt weiter, sie ist jetzt die einzige Kraft auf dich.`,
    short: T`$a = -g$: $F_\mathrm{N} = 0$.`,
  },
  cards: [CARD.newton],
})

// ---------------------------------------------------------------- Kraft und Beschleunigung (Schritt 3a-2)

const GG_NEWTON = single({
  id: 'ph-k-gg-newton',
  no: 121,
  level: 1,
  fact: 'newton-unit',
  part: GG,
  title: 'Die Einheit Newton',
  prompt: T`Was bedeutet $1\,\mathrm{N}$?`,
  correct: { id: 'r', text: T`Die Kraft, die einen Körper mit $1\,\mathrm{kg}$ mit $1\,\mathrm{m/s^2}$ beschleunigt: $1\,\mathrm{N} = 1\,\mathrm{kg{\cdot}m/s^2}$.` },
  wrong: [
    { id: 'f1', text: T`Eine Masse von $1\,\mathrm{kg}$; Newton und Kilogramm sind zwei Namen für dasselbe.`, misconception: 'phys-mis-kraft-masse', why: { detailed: 'Kilogramm misst die Masse, Newton die Kraft: zwei verschiedene Größen. Welches Gesetz verbindet sie?', short: 'Masse und Kraft sind verschiedene Größen.' } },
    { id: 'f2', text: T`Die Kraft, die einen Körper mit $1\,\mathrm{m/s}$ gleichförmig weiterbewegt.`, misconception: 'phys-mis-kraft-proportional-v', why: { detailed: 'Ein Körper, der gleichförmig weiterfährt, braucht nach dem 1. Axiom keine Kraft. Über welche Größe der Bewegung legt das 2. Axiom die Einheit Newton fest?', short: 'Welche Größe der Bewegung steht im 2. Axiom?' } },
    { id: 'f3', text: T`Die Gewichtskraft, mit der $1\,\mathrm{kg}$ auf der Erde nach unten zieht.`, misconception: 'phys-mis-kraft-masse', why: { detailed: T`Die Gewichtskraft von $1\,\mathrm{kg}$ ist $m\,g = 9{,}81\,\mathrm{N}$, nicht $1\,\mathrm{N}$. Das Newton ist über das 2. Axiom festgelegt, nicht über die Erde.`, short: 'Was liefert $F = m\\,a$ mit $1\\,\\mathrm{kg}$ und $g$?' } },
  ],
  hint: T`Setze in $F = m\,a$ die Einheiten ein.`,
  explanation: {
    detailed: T`Aus dem 2. Axiom $F = m\,a$ folgt die Einheit der Kraft: $1\,\mathrm{N} = 1\,\mathrm{kg} \cdot 1\,\mathrm{m/s^2}$. Masse (in $\mathrm{kg}$) und Kraft (in $\mathrm{N}$) sind verschiedene Größen; die Gewichtskraft von $1\,\mathrm{kg}$ ist auf der Erde etwa $9{,}81\,\mathrm{N}$.`,
    short: T`$1\,\mathrm{N} = 1\,\mathrm{kg{\cdot}m/s^2}$.`,
  },
  cards: [CARD.gg],
})

const GG_KONSTANT = single({
  id: 'ph-k-gg-konstant',
  no: 122,
  level: 1,
  fact: 'constant-force',
  part: GG,
  title: 'Gleichbleibende Kraft',
  prompt: 'Auf einen Wagen wirkt längs der Fahrt eine gleichbleibende resultierende Kraft, sonst nichts. Was geschieht mit ihm?',
  correct: { id: 'r', text: 'Er wird gleichmäßig schneller: Seine Beschleunigung bleibt gleich.' },
  wrong: [
    { id: 'f1', text: 'Er fährt mit einer gleichbleibenden Geschwindigkeit, die zur Kraft passt.', misconception: 'phys-mis-kraft-proportional-v', why: { detailed: 'Bei gleichbleibender Geschwindigkeit wäre die resultierende Kraft nach dem 1. Axiom $0$. Was ändert eine Kraft an der Bewegung?', short: 'Was ändert eine Kraft an der Bewegung?' } },
    { id: 'f2', text: 'Er wird erst schneller und fährt dann gleichförmig weiter, sobald er seinen Schwung hat.', misconception: 'phys-mis-kraft-proportional-v', why: { detailed: 'Solange die Kraft wirkt, gibt es keinen Grund, warum ihre Wirkung aufhören sollte. Was legt die resultierende Kraft nach dem 2. Axiom fest?', short: 'Was legt die Kraft nach dem 2. Axiom fest?' } },
    { id: 'f3', text: 'Er bleibt stehen, bis die Kraft größer ist als seine Masse.', misconception: 'phys-mis-kraft-masse', why: { detailed: 'Kraft und Masse sind verschiedene Größen und lassen sich nicht vergleichen. Ohne Reibung setzt schon eine kleine Kraft einen Körper in Bewegung.', short: 'Kraft und Masse lassen sich nicht vergleichen.' } },
  ],
  hint: T`Das 2. Axiom: $F_\mathrm{res} = m\,a$. Was bleibt gleich, wenn $F_\mathrm{res}$ gleich bleibt?`,
  explanation: {
    detailed: T`Nach dem 2. Axiom legt die resultierende Kraft die Beschleunigung fest, $a = \frac{F_\mathrm{res}}{m}$, nicht die Geschwindigkeit. Bleibt die Kraft gleich, bleibt $a$ gleich: Die Geschwindigkeit wächst gleichmäßig weiter, solange die Kraft wirkt.`,
    short: 'Gleiche Kraft, gleiche Beschleunigung.',
  },
  cards: [CARD.gg, CARD.newton],
})

const GG_AUSSAGEN = multiAt(1)({
  id: 'ph-k-gg-aussagen',
  no: 123,
  fact: 'second-law-proportions',
  part: GG,
  title: 'Kraft, Masse, Beschleunigung',
  prompt: T`Welche Aussagen zu $F_\mathrm{res} = m\,a$ stimmen?`,
  correct: ['Bei doppelter Kraft und gleicher Masse wird die Beschleunigung doppelt so groß.', 'Bei gleicher Kraft wird ein doppelt so schwerer Körper halb so stark beschleunigt.'],
  wrong: [
    { id: 'f1', text: 'Bei gleicher Kraft wird ein schwerer Körper stärker beschleunigt, weil er mehr Schwung hat.', misconception: 'phys-mis-masse-hilft', why: { detailed: 'Masse ist Trägheit: Sie wehrt sich gegen jede Änderung der Bewegung, sie hilft nicht dabei. Stelle das 2. Axiom nach der Beschleunigung um.', short: 'Masse ist Trägheit.' } },
    { id: 'f2', text: T`$F$ ist die größte der Kräfte, die auf den Körper wirken.`, misconception: 'phys-mis-resultierende-groesste', why: { detailed: 'Im 2. Axiom steht die resultierende Kraft. Was gehört alles zu ihr, und wie zählen Kräfte mit verschiedenen Richtungen?', short: 'Was ist die resultierende Kraft?' } },
    { id: 'f3', text: 'Die Masse spielt keine Rolle: Gleiche Kraft gibt jedem Körper dieselbe Beschleunigung.', misconception: 'phys-mis-masse-egal', why: { detailed: 'Beim freien Fall wächst die Kraft mit der Masse. Hier ist die Kraft fest; steht die Masse im 2. Axiom oder nicht?', short: 'Steht die Masse im 2. Axiom?' } },
  ],
  hint: T`Stelle nach $a$ um: $a = \frac{F_\mathrm{res}}{m}$.`,
  explanation: {
    detailed: T`Aus $a = \frac{F_\mathrm{res}}{m}$: Die Beschleunigung wächst mit der Kraft und fällt mit der Masse. $F_\mathrm{res}$ ist die Summe aller Kräfte mit Richtung, nicht die größte einzelne.`,
    short: T`$a = \frac{F_\mathrm{res}}{m}$.`,
  },
  cards: [CARD.gg],
})

const GG_BELADEN = single({
  id: 'ph-k-gg-beladen',
  no: 221,
  level: 2,
  fact: 'loaded-truck-braking',
  part: GG,
  title: 'Beladen bremsen',
  prompt: 'Ein Lkw bremst einmal leer und einmal beladen, jeweils aus derselben Geschwindigkeit und mit derselben Bremskraft bis zum Stillstand. Wie ist der Bremsweg beladen?',
  correct: { id: 'r', text: T`Länger: Die Verzögerung $|a| = \frac{F_\mathrm{B}}{m}$ ist kleiner.` },
  wrong: [
    { id: 'f1', text: 'Kürzer: Die schwere Ladung drückt den Lkw auf die Straße, er bremst besser.', misconception: 'phys-mis-masse-hilft', why: { detailed: 'Die Bremskraft ist hier fest vorgegeben; die Ladung macht sie nicht größer. Was bewirkt dieselbe Kraft an einem Körper mit mehr Masse?', short: 'Die Bremskraft ist fest.' } },
    { id: 'f2', text: 'Gleich lang: Wie beim freien Fall spielt die Masse keine Rolle.', misconception: 'phys-mis-masse-egal', why: { detailed: 'Beim freien Fall wächst die Kraft (die Gewichtskraft) mit der Masse, darum kürzt sie sich. Hier ist die Bremskraft fest. Wie hängt die Verzögerung dann von der Masse ab?', short: 'Hier wächst die Kraft nicht mit der Masse.' } },
    { id: 'f3', text: 'Kürzer: Ein schwerer Körper hat mehr Kraft, mit der er sich gegen die Bewegung stemmt.', misconception: 'phys-mis-kraft-masse', why: { detailed: 'Ein Körper übt keine Kraft gegen die Bewegung aus, weil er schwer ist; die Bremskraft ist hier fest. Was bewirkt dieselbe Kraft an mehr Masse?', short: 'Die Bremskraft ist fest.' } },
  ],
  hint: T`Die Bremskraft ist fest. Wie hängt die Verzögerung von der Masse ab, und der Bremsweg $s_\mathrm{B} = \frac{v_0^2}{2\,|a|}$ von der Verzögerung?`,
  explanation: {
    detailed: T`Bei gleicher Bremskraft ist $|a| = \frac{F_\mathrm{B}}{m}$ beladen kleiner, der Bremsweg $s_\mathrm{B} = \frac{m\,v_0^2}{2\,F_\mathrm{B}}$ also länger, genau im Verhältnis der Massen. Beim freien Fall ist es anders, weil dort die Kraft (die Gewichtskraft) selbst mit der Masse wächst.`,
    short: T`$s_\mathrm{B} \sim m$ bei gleicher Bremskraft.`,
  },
  cards: [CARD.faktor, CARD.bewegung],
})

const GG_GLEICHFOERMIG = single({
  id: 'ph-k-gg-gleichfoermig',
  no: 222,
  level: 2,
  fact: 'steady-drive',
  part: GG,
  title: 'Gleichmäßig fahren',
  prompt: 'Ein Auto fährt mit gleichbleibender Geschwindigkeit geradeaus über eine ebene Straße. Was gilt für die Antriebskraft?',
  correct: { id: 'r', text: 'Sie ist genauso groß wie der Fahrwiderstand; die resultierende Kraft ist $0$.' },
  wrong: [
    { id: 'f1', text: 'Sie ist $0$, weil das Auto nicht schneller wird.', misconception: 'phys-mis-gleichfoermig-antrieb-null', why: { detailed: 'Das Auto wird nicht schneller, aber es fährt gegen einen Widerstand. Wenn die Antriebskraft fehlte, was täte dann der Widerstand?', short: 'Was täte der Widerstand allein?' } },
    { id: 'f2', text: 'Sie ist größer als der Fahrwiderstand, sonst käme das Auto nicht voran.', misconception: 'phys-mis-bewegung-braucht-kraft', why: { detailed: 'Bei gleichbleibender Geschwindigkeit gibt es keine Beschleunigung. Was sagt das 2. Axiom dann über die Summe der Kräfte längs der Fahrt?', short: 'Gleichbleibende Geschwindigkeit: Was heißt das für die Summe der Kräfte?' } },
    { id: 'f3', text: 'Sie ist umso größer, je schneller das Auto fährt, auch ohne Fahrwiderstand.', misconception: 'phys-mis-kraft-proportional-v', why: { detailed: 'Ohne Widerstand bräuchte ein gleichmäßig fahrendes Auto nach dem 1. Axiom gar keine Kraft. Eine Kraft ändert die Geschwindigkeit, sie hält sie nicht.', short: 'Ohne Widerstand bräuchte es keine Kraft.' } },
  ],
  hint: 'Gleichbleibende Geschwindigkeit heißt $a = 0$. Welche Kräfte wirken längs der Fahrt?',
  explanation: {
    detailed: T`Bei gleichbleibender Geschwindigkeit ist $a = 0$, also nach dem 2. Axiom $F_\mathrm{A} - F_\mathrm{W} = 0$. Der Motor muss nur den Fahrwiderstand (Roll- und Luftwiderstand) aufheben; ohne Antrieb würde das Auto langsamer.`,
    short: T`$F_\mathrm{A} = F_\mathrm{W}$.`,
  },
  cards: [CARD.widerstand, CARD.newton],
})

const GG_KISTE = multiAt(2)({
  id: 'ph-k-gg-kiste',
  no: 223,
  fact: 'resultant-two-forces',
  part: GG,
  title: 'Zwei Kräfte an einer Kiste',
  prompt: T`Eine Kiste wird über den Boden gezogen: Längs des Bodens wirken die Zugkraft $300\,\mathrm{N}$ nach rechts und die Gleitreibungskraft $120\,\mathrm{N}$ nach links. Welche Aussagen stimmen?`,
  correct: [T`Die resultierende Kraft beträgt $180\,\mathrm{N}$ und zeigt nach rechts.`, 'Die Kiste wird nach rechts beschleunigt.'],
  wrong: [
    { id: 'f1', text: T`Die resultierende Kraft ist die größere der beiden, $300\,\mathrm{N}$.`, misconception: 'phys-mis-resultierende-groesste', why: { detailed: 'Die resultierende Kraft ist die Summe aller Kräfte mit ihren Richtungen. Zeigen die beiden Kräfte in dieselbe Richtung?', short: 'Zeigen beide Kräfte in dieselbe Richtung?' } },
    { id: 'f2', text: T`Die resultierende Kraft ist $420\,\mathrm{N}$, weil beide Kräfte auf die Kiste wirken.`, misconception: 'phys-mis-betraege-addiert', why: { detailed: 'Kräfte sind Vektoren: Ihre Richtung zählt. Prüfe, ob Zugkraft und Reibung in dieselbe Richtung zeigen.', short: 'Kräfte haben eine Richtung.' } },
    { id: 'f3', text: T`Die Kiste gleitet gleichförmig mit der Geschwindigkeit, die zu $180\,\mathrm{N}$ gehört.`, misconception: 'phys-mis-kraft-proportional-v', why: { detailed: 'Eine resultierende Kraft ändert die Geschwindigkeit; gleichförmig gleitet ein Körper nur ohne resultierende Kraft. Was folgt aus dem 2. Axiom?', short: 'Was bewirkt eine resultierende Kraft?' } },
  ],
  hint: 'Kräfte längs einer Geraden: gleiche Richtung addieren, Gegenrichtung abziehen.',
  explanation: {
    detailed: T`Die Kräfte zeigen in entgegengesetzte Richtungen: $F_\mathrm{res} = 300\,\mathrm{N} - 120\,\mathrm{N} = 180\,\mathrm{N}$ nach rechts (senkrecht heben sich Gewichtskraft und Normalkraft auf). Nach dem 2. Axiom wird die Kiste damit gleichmäßig nach rechts beschleunigt, sie gleitet nicht gleichförmig.`,
    short: T`$F_\mathrm{res} = 180\,\mathrm{N}$ nach rechts.`,
  },
  cards: [CARD.gg],
})

const GG_AUSROLLEN = single({
  id: 'ph-k-gg-ausrollen',
  no: 321,
  level: 3,
  fact: 'coasting',
  part: GG,
  title: 'Ausrollen',
  prompt: 'Ein Auto rollt mit ausgekuppeltem Motor auf ebener Straße aus. Warum wird es langsamer?',
  correct: { id: 'r', text: 'Der Fahrwiderstand ist jetzt die resultierende Kraft und zeigt gegen die Fahrt.' },
  wrong: [
    { id: 'f1', text: 'Ohne Antriebskraft fehlt die Kraft, die die Bewegung erhält.', misconception: 'phys-mis-bewegung-braucht-kraft', why: { detailed: 'Nach dem 1. Axiom braucht eine Bewegung keine Kraft, die sie erhält. Langsamer wird ein Körper nur durch eine Kraft. Welche wirkt hier?', short: 'Bewegung braucht keine Kraft; Langsamerwerden schon.' } },
    { id: 'f2', text: 'Der Schwung ist nach einer Weile aufgebraucht, auch ganz ohne Widerstand.', misconception: 'phys-mis-bewegung-braucht-kraft', why: { detailed: '„Schwung“ wird nicht verbraucht: Ohne jede Kraft behielte das Auto nach dem 1. Axiom seine Geschwindigkeit. Welche Kraft wirkt hier längs der Fahrt?', short: 'Ohne Kraft bleibt die Geschwindigkeit gleich.' } },
    { id: 'f3', text: 'Die resultierende Kraft ist $0$, weil kein Motor mehr zieht; das Auto wird trotzdem von selbst langsamer.', misconception: 'phys-mis-bewegung-braucht-kraft', why: { detailed: 'Wird ein Körper langsamer, hat er eine Beschleunigung; nach dem 2. Axiom ist die resultierende Kraft dann nicht $0$. Welche Kraft bleibt ohne Motor übrig?', short: 'Langsamer werden heißt: resultierende Kraft nicht $0$.' } },
  ],
  hint: 'Welche Kräfte wirken längs der Fahrt, wenn der Motor nicht mehr antreibt?',
  explanation: {
    detailed: T`Längs der Fahrt wirkt nur noch der Fahrwiderstand, gegen die Fahrtrichtung: $-F_\mathrm{W} = m\,a$, also $a < 0$. Ohne Widerstand rollte das Auto nach dem 1. Axiom gleichförmig weiter; langsamer wird es nur durch eine Kraft.`,
    short: T`$-F_\mathrm{W} = m\,a$: Der Widerstand bremst.`,
  },
  cards: [CARD.widerstand, CARD.newton],
})

const GG_HOECHST = single({
  id: 'ph-k-gg-hoechst',
  no: 322,
  level: 3,
  fact: 'top-speed',
  part: GG,
  title: 'Höchstgeschwindigkeit',
  prompt: 'Ein Auto beschleunigt mit voller Antriebskraft; der Luftwiderstand wächst mit der Geschwindigkeit. Wann erreicht es seine Höchstgeschwindigkeit?',
  correct: { id: 'r', text: 'Wenn der Fahrwiderstand so groß geworden ist wie die Antriebskraft: Dann ist die resultierende Kraft $0$.' },
  wrong: [
    { id: 'f1', text: 'Wenn die Antriebskraft $0$ ist, denn bei gleichbleibender Geschwindigkeit braucht es keine.', misconception: 'phys-mis-gleichfoermig-antrieb-null', why: { detailed: 'Ohne Antrieb würde das Auto langsamer, weil der Widerstand bremst. Was muss für gleichbleibende Geschwindigkeit für die Summe der Kräfte gelten?', short: 'Was bremst das Auto ohne Antrieb?' } },
    { id: 'f2', text: 'Wenn die resultierende Kraft am größten ist, denn große Kraft heißt große Geschwindigkeit.', misconception: 'phys-mis-kraft-proportional-v', why: { detailed: 'Solange eine resultierende Kraft in Fahrtrichtung wirkt, wird das Auto noch schneller. Wann hört das auf?', short: 'Wann wird es nicht mehr schneller?' } },
    { id: 'f3', text: 'Wenn die Antriebskraft die größte Kraft am Auto ist.', misconception: 'phys-mis-resultierende-groesste', why: { detailed: 'Die Antriebskraft ist die ganze Zeit die größte Kraft längs der Fahrt, auch während das Auto noch schneller wird. Worauf kommt es nach dem 2. Axiom an?', short: 'Worauf kommt es nach dem 2. Axiom an?' } },
  ],
  hint: 'Solange die resultierende Kraft in Fahrtrichtung zeigt, wird das Auto schneller.',
  explanation: {
    detailed: T`Solange $F_\mathrm{A} > F_\mathrm{W}$ ist, gibt es eine resultierende Kraft in Fahrtrichtung, und das Auto wird schneller. Mit der Geschwindigkeit wächst der Luftwiderstand, bis $F_\mathrm{W} = F_\mathrm{A}$: Dann ist $a = 0$, und das Auto fährt mit der Höchstgeschwindigkeit gleichförmig weiter.`,
    short: T`Höchstgeschwindigkeit bei $F_\mathrm{W} = F_\mathrm{A}$.`,
  },
  cards: [CARD.widerstand],
})

// ---------------------------------------------------------------- Gewicht und Gravitation (Schritt 3a-3)

const GR_MOND = single({
  id: 'ph-k-gr-mond',
  no: 131,
  level: 1,
  fact: 'mass-on-moon',
  part: GR,
  title: 'Masse auf dem Mond',
  prompt: T`Eine Astronautin hat mit Raumanzug auf der Erde die Masse $150\,\mathrm{kg}$. Welche Masse hat sie auf dem Mond, wo $g$ etwa ein Sechstel so groß ist?`,
  correct: { id: 'r', text: T`$150\,\mathrm{kg}$: Die Masse hängt nicht vom Ort ab, nur die Gewichtskraft.` },
  wrong: [
    { id: 'f1', text: T`$25\,\mathrm{kg}$, ein Sechstel, weil der Mond schwächer zieht.`, misconception: 'phys-mis-masse-ort', why: { detailed: 'Was der Mond schwächer macht, ist sein Zug am Körper, also eine Kraft. Ändert sich dadurch, wie viel Stoff die Astronautin hat?', short: 'Ändert sich, wie viel Stoff sie hat?' } },
    { id: 'f2', text: T`$0\,\mathrm{kg}$, weil sie auf dem Mond fast schwebt.`, misconception: 'phys-mis-masse-ort', why: { detailed: 'Auf dem Mond springt man hoch, schwebt aber nicht; und auch eine schwebende Astronautin müsste man anschieben, um sie zu bewegen. Was misst die Masse?', short: 'Was misst die Masse?' } },
    { id: 'f3', text: T`$243\,\mathrm{N}$, denn auf dem Mond gibt man statt der Masse die Gewichtskraft an.`, misconception: 'phys-mis-kraft-masse', why: { detailed: 'Masse und Gewichtskraft sind verschiedene Größen mit verschiedenen Einheiten; gefragt ist die Masse. Hängt sie vom Ort ab?', short: 'Gefragt ist die Masse.' } },
  ],
  hint: 'Die Masse sagt, wie viel Stoff ein Körper hat und wie träge er ist. Was davon hängt vom Himmelskörper ab?',
  explanation: {
    detailed: T`Die Masse ist überall dieselbe: $150\,\mathrm{kg}$. Auf dem Mond ist nur die Gewichtskraft kleiner, $F_\mathrm{G} = m\,g_\mathrm{Mond} = 150\,\mathrm{kg} \cdot 1{,}62\,\mathrm{m/s^2} = 243\,\mathrm{N}$ statt $1472\,\mathrm{N}$ auf der Erde.`,
    short: 'Masse gleich, Gewichtskraft kleiner.',
  },
  cards: [CARD.gewicht],
})

const GR_AUSSAGEN = multiAt(1)({
  id: 'ph-k-gr-aussagen',
  no: 132,
  fact: 'mass-vs-weight',
  part: GR,
  title: 'Masse und Gewichtskraft',
  prompt: 'Welche Aussagen zu Masse und Gewichtskraft stimmen?',
  correct: ['Die Masse eines Körpers ist überall gleich, seine Gewichtskraft hängt vom Ort ab.', 'Die Gewichtskraft misst man in Newton, die Masse in Kilogramm.'],
  wrong: [
    { id: 'f1', text: 'Auf dem Mond hat ein Körper weniger Masse, weil er dort weniger wiegt.', misconception: 'phys-mis-masse-ort', why: { detailed: 'Weniger wiegen heißt: Der Mond zieht schwächer, die Gewichtskraft ist kleiner. Hängt davon ab, wie viel Stoff im Körper steckt?', short: 'Was ist auf dem Mond kleiner?' } },
    { id: 'f2', text: 'Masse und Gewichtskraft sind dasselbe, nur in verschiedenen Einheiten.', misconception: 'phys-mis-kraft-masse', why: { detailed: 'Wären sie dasselbe, müssten sie sich überall gleich verhalten. Was ändert sich auf dem Mond, was nicht?', short: 'Verhalten sie sich überall gleich?' } },
    { id: 'f3', text: 'Ein Körper mit der Masse 1 kg hat auf der Erde die Gewichtskraft 1 N.', misconception: 'phys-mis-kraft-masse', why: { detailed: T`Rechne mit $F_\mathrm{G} = m\,g$ nach. Wie groß ist $g$ auf der Erde?`, short: T`$F_\mathrm{G} = m\,g$ nachrechnen.` } },
  ],
  hint: T`$F_\mathrm{G} = m\,g$: Welche der drei Größen hängt vom Himmelskörper ab?`,
  explanation: {
    detailed: T`Die Masse (in $\mathrm{kg}$) ist eine Eigenschaft des Körpers, die Gewichtskraft (in $\mathrm{N}$) die Kraft, mit der ein Himmelskörper an ihm zieht: $F_\mathrm{G} = m\,g$. Auf der Erde gehören zu $1\,\mathrm{kg}$ etwa $9{,}81\,\mathrm{N}$.`,
    short: T`$F_\mathrm{G} = m\,g$; nur $g$ hängt vom Ort ab.`,
  },
  cards: [CARD.gewicht],
})

const GR_APFEL = single({
  id: 'ph-k-gr-apfel',
  no: 133,
  level: 1,
  fact: 'apple-pulls-earth',
  part: GR,
  title: 'Apfel und Erde',
  prompt: T`Die Erde zieht einen Apfel mit $1\,\mathrm{N}$ an. Mit welcher Kraft zieht der Apfel die Erde an?`,
  correct: { id: 'r', text: T`Mit $1\,\mathrm{N}$, zum Apfel hin.` },
  wrong: [
    { id: 'f1', text: 'Mit viel weniger, weil der Apfel eine so kleine Masse hat.', misconception: 'phys-mis-gegenkraft-groesser', why: { detailed: T`Im Gravitationsgesetz $F = G\,\frac{m_1\,m_2}{r^2}$ stehen beide Massen als Produkt. Gibt es darin eine Kraft für den Apfel und eine andere für die Erde?`, short: 'Wie viele Kräfte liefert das Gesetz?' } },
    { id: 'f2', text: 'Gar nicht: Nur große Himmelskörper ziehen an anderen Körpern.', misconception: 'phys-mis-gegenkraft-groesser', why: { detailed: 'Jede Masse zieht jede andere an, auch zwei Äpfel einander, nur unmerklich schwach. Und nach dem 3. Axiom hat jede Kraft eine Gegenkraft. Wie groß ist sie?', short: 'Jede Kraft hat eine Gegenkraft.' } },
    { id: 'f3', text: T`Mit $1\,\mathrm{N}$, aber man spürt sie nicht, weil sie sich mit der Kraft der Erde aufhebt.`, misconception: 'phys-mis-paar-hebt-auf', why: { detailed: 'Die beiden Kräfte wirken auf verschiedene Körper, eine auf den Apfel, eine auf die Erde. Können sie sich dann aufheben? Warum merkt man an der Erde trotzdem nichts?', short: 'Auf welche Körper wirken die beiden?' } },
  ],
  hint: 'Denk an das 3. Axiom und daran, wie die Massen im Gravitationsgesetz stehen.',
  explanation: {
    detailed: T`Nach dem 3. Axiom und dem Gravitationsgesetz ziehen sich beide gleich stark an: Der Apfel zieht die Erde mit $1\,\mathrm{N}$. Die Erde merkt davon nichts, weil sie eine so riesige Masse hat: Ihre Beschleunigung $a = \frac{F}{m}$ ist winzig.`,
    short: 'Gleich stark, entgegengesetzt.',
  },
  cards: [CARD.gesetz],
})

const GR_ISS = single({
  id: 'ph-k-gr-iss',
  no: 231,
  level: 2,
  fact: 'weightless-orbit',
  part: GR,
  title: 'Schweben in der Raumstation',
  prompt: T`Die Raumstation ISS kreist etwa $400\,\mathrm{km}$ über der Erde; der Erdradius ist $6371\,\mathrm{km}$. Warum schweben die Astronauten darin?`,
  correct: { id: 'r', text: 'Die Gewichtskraft ist dort noch knapp 90 % so groß wie am Boden; Station und Astronauten fallen gemeinsam um die Erde herum.' },
  wrong: [
    { id: 'f1', text: 'In dieser Höhe zieht die Erde nicht mehr an ihnen.', misconception: 'phys-mis-weltraum-schwerelos', why: { detailed: T`Rechne mit dem Gravitationsgesetz nach: $r$ wächst von $6371\,\mathrm{km}$ nur auf $6771\,\mathrm{km}$. Wie stark ändert sich dabei $\frac{1}{r^2}$?`, short: T`Wie stark ändert sich $\frac{1}{r^2}$?` } },
    { id: 'f2', text: 'Im Weltall gibt es keine Luft, und ohne Luft gibt es keine Gewichtskraft.', misconception: 'phys-mis-weltraum-schwerelos', why: { detailed: 'Auf dem Mond gibt es auch keine Luft, und trotzdem fallen dort Dinge zu Boden. Was braucht die Gravitation?', short: 'Fällt auf dem Mond etwas zu Boden?' } },
    { id: 'f3', text: 'Im Weltall haben die Astronauten keine Masse mehr.', misconception: 'phys-mis-masse-ort', why: { detailed: 'Ohne Masse könnte man einen Astronauten mit dem kleinen Finger beliebig schnell machen. Hängt die Masse vom Ort ab?', short: 'Hängt die Masse vom Ort ab?' } },
  ],
  hint: T`Vergleiche $r$ am Boden und in der Station. Und: Was spürt man in einem Aufzug, dessen Seil reißt?`,
  explanation: {
    detailed: T`In $400\,\mathrm{km}$ Höhe ist $r = 6771\,\mathrm{km}$, die Gewichtskraft also $\left(\frac{6371}{6771}\right)^2 \approx 0{,}89$-mal so groß wie am Boden. Man schwebt, weil Station und Insassen gleich schnell fallen, so wie in einem frei fallenden Aufzug: Nichts drückt auf den Boden. Dass die Station nicht herunterkommt, liegt an ihrer großen Geschwindigkeit quer zur Erde.`,
    short: 'Gewichtskraft fast wie am Boden; alles fällt gemeinsam.',
  },
  cards: [CARD.abstand],
})

const GR_ABSTAND = single({
  id: 'ph-k-gr-abstand',
  no: 232,
  level: 2,
  fact: 'double-distance',
  part: GR,
  title: 'Doppelter Abstand',
  prompt: 'Der Abstand der Mittelpunkte zweier Kugeln wird verdoppelt, ihre Massen bleiben gleich. Wie ändert sich ihre Anziehungskraft?',
  correct: { id: 'r', text: 'Sie wird ein Viertel so groß.' },
  wrong: [
    { id: 'f1', text: 'Sie wird halb so groß.', misconception: 'phys-mis-abstand-linear', why: { detailed: T`Sieh nach, mit welcher Hochzahl $r$ im Gravitationsgesetz $F = G\,\frac{m_1\,m_2}{r^2}$ steht.`, short: T`Welche Hochzahl hat $r$?` } },
    { id: 'f2', text: 'Gar nicht, denn die Kraft hängt nur von den Massen ab.', misconception: 'phys-mis-abstand-egal', why: { detailed: 'Steht der Abstand im Gravitationsgesetz oder nicht? Und wo, im Zähler oder im Nenner?', short: 'Steht der Abstand im Gesetz?' } },
    { id: 'f3', text: 'Sie wird viermal so groß, wie bei einem Gummiband, das man weiter dehnt.', misconception: 'phys-mis-abstand-verkehrt', why: { detailed: 'Werden zwei Körper weiter auseinandergerückt, ziehen sie sich stärker oder schwächer an? Wo steht der Abstand im Gesetz, im Zähler oder im Nenner?', short: 'Stärker oder schwächer?' } },
  ],
  hint: T`$F = G\,\frac{m_1\,m_2}{r^2}$: Setze $2r$ statt $r$ ein.`,
  explanation: {
    detailed: T`Mit $2r$ statt $r$ steht im Nenner $(2r)^2 = 4\,r^2$: Die Kraft wird ein Viertel so groß. Sie fällt mit dem Quadrat des Abstands der Mittelpunkte.`,
    short: T`$(2r)^2 = 4\,r^2$: ein Viertel.`,
  },
  cards: [CARD.gesetz],
})

const GR_ABSTAND_R = multiAt(2)({
  id: 'ph-k-gr-r',
  no: 233,
  fact: 'distance-of-centres',
  part: GR,
  title: 'Der Abstand r',
  prompt: T`Welche Aussagen zum Abstand $r$ im Gravitationsgesetz $F = G\,\frac{m_1\,m_2}{r^2}$ stimmen?`,
  correct: [T`$r$ ist der Abstand der Mittelpunkte der beiden Körper.`, T`Für einen Satelliten in der Höhe $h$ über einem Planeten mit Radius $R$ ist $r = R + h$.`],
  wrong: [
    { id: 'f1', text: T`Für einen Satelliten ist $r$ seine Höhe $h$ über dem Boden.`, misconception: 'phys-mis-r-oberflaeche', why: { detailed: T`Was wäre dann mit einem Körper am Boden, mit $h = 0$? Von wo aus zieht ein kugelförmiger Planet?`, short: T`Was wäre bei $h = 0$?` } },
    { id: 'f2', text: T`Bei zwei Kugeln, die sich berühren, ist $r = 0$.`, misconception: 'phys-mis-r-oberflaeche', why: { detailed: 'Die Kraft wäre dann unendlich groß, und zwei Billardkugeln klebten fest aneinander. Von welchem Punkt der Kugel aus zählt der Abstand?', short: 'Wäre die Kraft dann unendlich?' } },
    { id: 'f3', text: T`$r$ ist der Radius des größeren Körpers.`, misconception: 'phys-mis-r-oberflaeche', why: { detailed: T`Dann hinge die Kraft gar nicht davon ab, wie weit die Körper voneinander entfernt sind. Was beschreibt $r$?`, short: T`Was beschreibt $r$?` } },
  ],
  hint: 'Eine Kugel zieht so, als säße ihre ganze Masse in ihrem Mittelpunkt.',
  explanation: {
    detailed: T`Kugeln ziehen so, als säße die ganze Masse im Mittelpunkt: $r$ ist der Abstand der Mittelpunkte. Bei einem Satelliten in der Höhe $h$ also $r = R + h$, bei zwei Kugeln die Lücke zwischen den Oberflächen plus beide Radien.`,
    short: 'Abstand der Mittelpunkte.',
  },
  cards: [CARD.abstand],
})

const GR_PLANET = single({
  id: 'ph-k-gr-planet',
  no: 331,
  level: 3,
  fact: 'g-of-smaller-planet',
  part: GR,
  title: 'Gleiche Masse, halber Radius',
  prompt: 'Ein Planet hat dieselbe Masse wie die Erde, aber nur den halben Radius. Wie groß ist die Fallbeschleunigung an seiner Oberfläche?',
  correct: { id: 'r', text: T`Viermal so groß wie auf der Erde, etwa $39\,\mathrm{m/s^2}$.` },
  wrong: [
    { id: 'f1', text: T`Genauso groß wie auf der Erde, weil die Masse gleich ist.`, misconception: 'phys-mis-g-nur-masse', why: { detailed: T`Schreibe $g$ mit dem Gravitationsgesetz auf: $g = G\,\frac{M}{R^2}$. Welche Größe ändert sich hier?`, short: T`Welche Größe in $g = G\,\frac{M}{R^2}$ ändert sich?` } },
    { id: 'f2', text: 'Doppelt so groß, weil man dem Mittelpunkt doppelt so nah ist.', misconception: 'phys-mis-abstand-linear', why: { detailed: T`Mit welcher Hochzahl steht $R$ in $g = G\,\frac{M}{R^2}$?`, short: T`Welche Hochzahl hat $R$?` } },
    { id: 'f3', text: 'Ein Viertel so groß, weil der Planet kleiner ist.', misconception: 'phys-mis-klein-zieht-schwaecher', why: { detailed: T`Klein heißt hier nicht leicht: Die Masse ist dieselbe, nur dichter gepackt. Steht $R$ in $g = G\,\frac{M}{R^2}$ im Zähler oder im Nenner?`, short: T`Steht $R$ im Zähler oder im Nenner?` } },
  ],
  hint: T`An der Oberfläche ist $g = G\,\frac{M}{R^2}$. Setze $\frac{R}{2}$ statt $R$ ein.`,
  explanation: {
    detailed: T`$g = G\,\frac{M}{(R/2)^2} = 4\,G\,\frac{M}{R^2}$: viermal so groß wie auf der Erde, etwa $4 \cdot 9{,}81\,\mathrm{m/s^2} \approx 39\,\mathrm{m/s^2}$. An der Oberfläche ist man dem Mittelpunkt näher, und die Anziehung fällt mit dem Quadrat des Abstands.`,
    short: T`$g \sim \frac{M}{R^2}$: viermal so groß.`,
  },
  cards: [CARD.g],
})

const GR_WAAGEN = single({
  id: 'ph-k-gr-waagen',
  no: 332,
  level: 3,
  fact: 'balances-on-moon',
  part: GR,
  title: 'Zwei Waagen auf dem Mond',
  prompt: T`Auf dem Mond wird ein Stein mit der Masse $3\,\mathrm{kg}$ zweimal gewogen: mit einer Balkenwaage und Wägestücken und mit einer Federwaage, deren Skala auf der Erde in Kilogramm geeicht wurde. Was zeigen die beiden?`,
  correct: { id: 'r', text: T`Die Balkenwaage zeigt $3\,\mathrm{kg}$, die Federwaage nur etwa $0{,}5\,\mathrm{kg}$.` },
  wrong: [
    { id: 'f1', text: T`Beide zeigen etwa $0{,}5\,\mathrm{kg}$, weil der Stein auf dem Mond leichter ist.`, misconception: 'phys-mis-masse-ort', why: { detailed: 'Eine Balkenwaage vergleicht den Stein mit Wägestücken am selben Ort. Zieht der Mond an den Wägestücken anders als am Stein?', short: 'Was vergleicht die Balkenwaage?' } },
    { id: 'f2', text: T`Beide zeigen $3\,\mathrm{kg}$, denn jede Waage misst die Masse.`, misconception: 'phys-mis-federwaage-masse', why: { detailed: 'Was dehnt die Feder einer Federwaage? Ist das auf dem Mond genauso stark wie auf der Erde?', short: 'Was dehnt die Feder?' } },
    { id: 'f3', text: T`Die Federwaage zeigt $3\,\mathrm{kg}$, die Balkenwaage weniger.`, misconception: 'phys-mis-federwaage-masse', why: { detailed: 'Die Federwaage wurde auf der Erde geeicht. Zieht der Mond den Stein genauso stark an die Feder wie die Erde?', short: 'Wo wurde die Federwaage geeicht?' } },
  ],
  hint: 'Eine Federwaage misst eine Kraft. Eine Balkenwaage vergleicht zwei Gewichtskräfte am selben Ort.',
  explanation: {
    detailed: T`Die Federwaage misst die Gewichtskraft, $F_\mathrm{G} = m\,g$. Auf dem Mond ist $g$ etwa ein Sechstel so groß, also zeigt die auf der Erde geeichte Skala etwa $0{,}5\,\mathrm{kg}$. Bei der Balkenwaage zieht der Mond Stein und Wägestücke gleich schwächer an, $g$ kürzt sich heraus: Sie zeigt die Masse, $3\,\mathrm{kg}$.`,
    short: 'Federwaage: Kraft; Balkenwaage: Masse.',
  },
  cards: [CARD.gewicht],
})

const GR_SATELLIT = single({
  id: 'ph-k-gr-satellit',
  no: 333,
  level: 3,
  fact: 'g-at-one-radius',
  part: GR,
  title: 'Ein Erdradius über dem Boden',
  prompt: T`Ein Satellit fliegt einen Erdradius über der Erdoberfläche, $h = R$. Wie groß ist dort die Fallbeschleunigung?`,
  correct: { id: 'r', text: T`Ein Viertel von $9{,}81\,\mathrm{m/s^2}$, etwa $2{,}45\,\mathrm{m/s^2}$.` },
  wrong: [
    { id: 'f1', text: T`Die Hälfte, etwa $4{,}91\,\mathrm{m/s^2}$.`, misconception: 'phys-mis-abstand-linear', why: { detailed: T`Wie weit ist der Satellit vom Mittelpunkt entfernt, und mit welcher Hochzahl steht dieser Abstand im Gravitationsgesetz?`, short: 'Abstand vom Mittelpunkt und Hochzahl?' } },
    { id: 'f2', text: T`$0$: So hoch oben ist man im Weltall, dort gibt es keine Gravitation.`, misconception: 'phys-mis-weltraum-schwerelos', why: { detailed: T`Das Gravitationsgesetz hat keine Grenze, ab der die Kraft $0$ wird. Was passiert mit $\frac{1}{r^2}$, wenn $r$ wächst?`, short: T`Wird $\frac{1}{r^2}$ je $0$?` } },
    { id: 'f3', text: T`Wie am Boden, $9{,}81\,\mathrm{m/s^2}$, denn $g$ hängt nur von der Masse der Erde ab.`, misconception: 'phys-mis-g-nur-masse', why: { detailed: T`Schreibe $g$ mit dem Gravitationsgesetz auf: $g = G\,\frac{M}{r^2}$. Bleibt $r$ hier oben gleich?`, short: T`Bleibt $r$ gleich?` } },
  ],
  hint: T`Der Abstand vom Mittelpunkt ist $r = R + h$. Wie ändert sich $\frac{1}{r^2}$ gegenüber dem Boden?`,
  explanation: {
    detailed: T`Am Boden ist $r = R$, oben $r = R + h = 2R$. Die Anziehung fällt mit $\frac{1}{r^2}$, also auf $\frac{1}{4}$: $g = \frac{9{,}81\,\mathrm{m/s^2}}{4} \approx 2{,}45\,\mathrm{m/s^2}$.`,
    short: T`$r = 2R$: ein Viertel.`,
  },
  cards: [CARD.abstand],
})

const QUESTIONS: readonly Question[] = [FK_INHALT, FK_BUCH, FK_BALL, FK_RAMPE, FK_ZIEHEN, FK_LKW, FK_WAAGE, AX_TRAEGHEIT, AX_ZUORDNEN, AX_BALL, AX_PFERD, AX_AUTO, AX_INERTIAL, AX_STOSS, AX_FREIFALL, GG_NEWTON, GG_KONSTANT, GG_AUSSAGEN, GG_BELADEN, GG_GLEICHFOERMIG, GG_KISTE, GG_AUSROLLEN, GG_HOECHST, GR_MOND, GR_AUSSAGEN, GR_APFEL, GR_ISS, GR_ABSTAND, GR_ABSTAND_R, GR_PLANET, GR_WAAGEN, GR_SATELLIT]

export const KRAEFTE_BANK: QuestionBank = { course: 'phys-kraefte', questions: QUESTIONS, retired: [] }
