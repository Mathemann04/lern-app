import type { MatchQuestion, MultiChoice, Question, QuestionBank, QuestionLevel, SingleChoice } from '../../quiz/types.ts'

// Wissensfragen der Tätigkeit „Kräfte“ (M10 Schritt 3a), seit Schritt 3a-1 Bausteine „Freikörperbild“ (Id „freikoerper“,
// Nummern ab 1) und „Newtons Axiome“ (Id „axiome“, Nummern ab 11). In eigenen Worten nach docs/PHYSIK.md („Kräfte“,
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
const CARD = { fk: 'phys-freikoerperbild', arten: 'phys-kraftarten', newton: 'phys-newton-resultierende', paar: 'phys-actio-reactio' } as const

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

const QUESTIONS: readonly Question[] = [FK_INHALT, FK_BUCH, FK_BALL, FK_RAMPE, FK_ZIEHEN, FK_LKW, FK_WAAGE, AX_TRAEGHEIT, AX_ZUORDNEN, AX_BALL, AX_PFERD, AX_AUTO, AX_INERTIAL, AX_STOSS, AX_FREIFALL]

export const KRAEFTE_BANK: QuestionBank = { course: 'phys-kraefte', questions: QUESTIONS, retired: [] }
