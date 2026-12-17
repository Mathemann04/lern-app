import type { MatchQuestion, MultiChoice, Question, QuestionBank, QuestionLevel, SingleChoice } from '../../quiz/types.ts'
import { REIBUNG_QUESTIONS } from './reibung.ts'
import { AUFZUG_QUESTIONS } from './aufzug.ts'
import { KREIS_QUESTIONS } from './kreis.ts'

// Wissensfragen der Tätigkeit „Kräfte“ (M10 Schritt 3a), seit Schritt 3a-1 Bausteine „Freikörperbild“ (Id „freikoerper“,
// Nummern ab 1) und „Newtons Axiome“ (Id „axiome“, Nummern ab 11), seit 3a-2 „Kraft und Beschleunigung“ (Id „grundgesetz“, ab 21), seit 3a-3 „Gewicht und Gravitation“ (Id „gravitation“, ab 41), seit 3b-1 „Kräfte addieren und zerlegen“ (Id „zerlegen“, ab 61), seit 3b-2 „Seile und Rollen“ (Id „rollen“, ab 81), seit 3b-3 „Federn“ (Id „federn“, ab 1101: Tausender 1, Hunderter = Stufe), seit 3c-1 „Schiefe Ebene“ (Id „ebene“, ab 1111), seit 3c-2 „Reibung“ (Id „reibung“, ab 1121, in reibung.ts), seit 3d-1 „Aufzug und Trägheitskräfte“ (Id „aufzug“, ab 1131, in aufzug.ts), seit 3d-2 „Kreisbewegung“ (Id „kreis“, ab 1141, in kreis.ts). In eigenen Worten nach docs/PHYSIK.md („Kräfte“,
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
const ZR = 'zerlegen'
const RO = 'rollen'
const FE = 'federn'
const EB = 'ebene'
const CARD = {
  fk: 'phys-freikoerperbild',
  arten: 'phys-kraftarten',
  newton: 'phys-newton-resultierende',
  paar: 'phys-actio-reactio',
  gg: 'phys-grundgesetz',
  bewegung: 'phys-kraft-bewegung',
  widerstand: 'phys-fahrwiderstand',
  faktor: 'phys-kraft-faktor',
  gewicht: 'phys-masse-gewicht',
  orte: 'phys-gewicht-orte',
  gesetz: 'phys-gravitationsgesetz',
  ortsfaktor: 'phys-ortsfaktor',
  addieren: 'phys-kraefte-addieren',
  winkel: 'phys-kraefte-winkel',
  zerlegen: 'phys-kraft-zerlegen',
  seile: 'phys-seilkraefte',
  tisch: 'phys-koerper-rolle',
  zwei: 'phys-zwei-koerper-rolle',
  haften: 'phys-rolle-haften',
  kette: 'phys-seilkette',
  hooke: 'phys-hooke',
  kennlinie: 'phys-kennlinie',
  enden: 'phys-feder-enden',
  ersatz: 'phys-ersatzfeder',
  ebene: 'phys-schiefe-ebene',
  neigung: 'phys-neigung',
  ebeneReibung: 'phys-ebene-reibung',
  zusatz: 'phys-ebene-zusatzkraft',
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
  no: 141,
  level: 1,
  fact: 'mass-on-moon',
  part: GR,
  title: 'Auf dem Mond',
  prompt: T`Eine Astronautin hat mit Raumanzug auf der Erde die Masse $150\,\mathrm{kg}$. Auf dem Mond ist $g$ etwa ein Sechstel so groß. Was gilt dort?`,
  correct: { id: 'r', text: T`Die Masse ist weiter $150\,\mathrm{kg}$, die Gewichtskraft etwa ein Sechstel.` },
  wrong: [
    { id: 'f1', text: T`Die Masse ist nur noch $25\,\mathrm{kg}$, darum ist sie dort leichter.`, misconception: 'phys-mis-masse-ort', why: { detailed: 'Die Masse misst, wie viel Stoff ein Körper hat und wie träge er ist. Ändert sich daran etwas, wenn er auf den Mond fliegt?', short: 'Ändert sich am Körper selbst etwas?' } },
    { id: 'f2', text: 'Masse und Gewichtskraft bleiben gleich; nur das Gefühl ist anders.', misconception: 'phys-mis-gewicht-fest', why: { detailed: T`Die Gewichtskraft ist $m\,g$. Wenn $g$ auf dem Mond ein Sechstel ist, was folgt daraus für $m\,g$?`, short: T`Was folgt aus $F_\mathrm{G} = m\,g$?` } },
    { id: 'f3', text: 'Masse und Gewichtskraft sind dort null, weil der Mond keine Luft hat.', misconception: 'phys-mis-all-schwerelos', why: { detailed: 'Gravitation braucht keine Luft: Der Mond zieht Körper an, sonst fiele ein losgelassener Hammer dort nicht zu Boden. Und die Masse eines Körpers verschwindet nirgendwo.', short: 'Gravitation braucht keine Luft.' } },
  ],
  hint: T`Die Masse gehört zum Körper, die Gewichtskraft $F_\mathrm{G} = m\,g$ hängt vom Ort ab.`,
  explanation: {
    detailed: T`Die Masse ist überall gleich, $150\,\mathrm{kg}$. Die Gewichtskraft $F_\mathrm{G} = m\,g$ ist auf dem Mond etwa ein Sechstel so groß wie auf der Erde, weil $g$ dort etwa ein Sechstel ist: rund $245\,\mathrm{N}$ statt $1470\,\mathrm{N}$.`,
    short: 'Masse gleich, Gewichtskraft ein Sechstel.',
  },
  cards: [CARD.gewicht],
})

const GR_AUSSAGEN = multiAt(1)({
  id: 'ph-k-gr-aussagen',
  no: 142,
  fact: 'mass-vs-weight',
  part: GR,
  title: 'Masse und Gewichtskraft',
  prompt: 'Welche Aussagen über Masse und Gewichtskraft stimmen?',
  correct: [T`Die Masse misst man in $\mathrm{kg}$, die Gewichtskraft in $\mathrm{N}$.`, T`Die Gewichtskraft ist $F_\mathrm{G} = m\,g$ und hängt vom Ort ab.`],
  wrong: [
    { id: 'f1', text: 'Masse und Gewichtskraft sind dasselbe, nur mit verschiedenen Einheiten.', misconception: 'phys-mis-kraft-masse', why: { detailed: 'Eine Masse ist keine Kraft: Die eine sagt, wie träge ein Körper ist, die andere, wie stark ein Himmelskörper an ihm zieht. Welche Größe verbindet die beiden?', short: 'Welche Größe verbindet Masse und Gewichtskraft?' } },
    { id: 'f2', text: 'Auf einem hohen Berg hat ein Körper weniger Masse als im Tal.', misconception: 'phys-mis-masse-ort', why: { detailed: 'Auf dem Berg ist die Gewichtskraft ein wenig kleiner, weil $g$ dort kleiner ist. Gilt das auch für die Masse?', short: 'Was ändert sich auf dem Berg: Masse oder $g$?' } },
    { id: 'f3', text: 'Die Gewichtskraft eines Körpers ist überall gleich groß.', misconception: 'phys-mis-gewicht-fest', why: { detailed: T`Die Gewichtskraft ist $m\,g$, und $g$ ist auf dem Mond, auf dem Mars oder in großer Höhe ein anderes. Was folgt daraus?`, short: T`Ist $g$ überall gleich?` } },
  ],
  hint: T`$F_\mathrm{G} = m\,g$: Was davon gehört zum Körper, was zum Ort?`,
  explanation: {
    detailed: T`Masse (in $\mathrm{kg}$) und Gewichtskraft (in $\mathrm{N}$) sind verschiedene Größen, verbunden durch $F_\mathrm{G} = m\,g$. Die Masse gehört zum Körper und ist überall gleich, die Gewichtskraft ändert sich mit der Fallbeschleunigung $g$ des Orts.`,
    short: T`$F_\mathrm{G} = m\,g$; nur $g$ hängt vom Ort ab.`,
  },
  cards: [CARD.gewicht],
})

const GR_APFEL = single({
  id: 'ph-k-gr-apfel',
  no: 143,
  level: 1,
  fact: 'apple-pulls-earth',
  part: GR,
  title: 'Apfel und Erde',
  prompt: T`Die Erde zieht einen Apfel mit etwa $1{,}5\,\mathrm{N}$ an. Wie stark zieht der Apfel an der Erde?`,
  correct: { id: 'r', text: T`Ebenfalls mit etwa $1{,}5\,\mathrm{N}$, nur in die Gegenrichtung.` },
  wrong: [
    { id: 'f1', text: 'Gar nicht, dafür ist ein Apfel viel zu leicht.', misconception: 'phys-mis-gegenkraft-groesser', why: { detailed: 'Gravitation ist eine Wechselwirkung zwischen zwei Körpern. Was sagt das 3. Axiom über Kraft und Gegenkraft?', short: 'Was sagt das 3. Axiom?' } },
    { id: 'f2', text: 'Viel schwächer, im Verhältnis der beiden Massen.', misconception: 'phys-mis-gegenkraft-groesser', why: { detailed: T`Im Gravitationsgesetz stehen beide Massen im selben Produkt $m_1\,m_2$. Gibt es darin eine eigene Kraft für den Apfel und eine für die Erde?`, short: 'Beide Massen stehen im selben Produkt.' } },
    { id: 'f3', text: 'Genauso stark; deshalb heben sich beide Kräfte auf, und nur die Luft drückt den Apfel nach unten.', misconception: 'phys-mis-paar-hebt-auf', why: { detailed: 'Kraft und Gegenkraft wirken auf verschiedene Körper, darum heben sie sich nicht auf. Auf den Apfel wirkt nur eine der beiden.', short: 'Kraft und Gegenkraft wirken auf verschiedene Körper.' } },
  ],
  hint: 'Kraft und Gegenkraft nach dem 3. Axiom: gleich groß, entgegengesetzt, an verschiedenen Körpern.',
  explanation: {
    detailed: T`Nach dem 3. Axiom (und dem Gravitationsgesetz mit dem Produkt $m_1\,m_2$) ziehen Apfel und Erde gleich stark aneinander, mit etwa $1{,}5\,\mathrm{N}$. Der Apfel fällt merklich, die Erde nicht: Bei ihrer riesigen Masse ist $a = \frac{F}{m}$ verschwindend klein.`,
    short: 'Gleich stark, entgegengesetzt.',
  },
  cards: [CARD.gesetz],
})

const GR_ISS = single({
  id: 'ph-k-gr-iss',
  no: 241,
  level: 2,
  fact: 'weightless-iss',
  part: GR,
  title: 'Schweben in der ISS',
  prompt: T`Astronauten in der Raumstation ISS, etwa $400\,\mathrm{km}$ über dem Boden, schweben. Warum?`,
  correct: { id: 'r', text: 'Sie fallen mit der Station frei um die Erde; die Gravitation ist dort fast so stark wie am Boden.' },
  wrong: [
    { id: 'f1', text: 'Dort oben wirkt keine Gravitation mehr, weil man im Weltraum ist.', misconception: 'phys-mis-all-schwerelos', why: { detailed: 'Ohne Gravitation flöge die Station geradeaus davon, statt die Erde zu umkreisen. Was hält sie auf ihrer Bahn?', short: 'Was hält die Station auf ihrer Bahn?' } },
    { id: 'f2', text: T`In $400\,\mathrm{km}$ Höhe ist die Gravitation auf ein Hundertstel gesunken, weil sie mit der Höhe über dem Boden schnell abnimmt.`, misconception: 'phys-mis-abstand-oberflaeche', why: { detailed: T`Im Gravitationsgesetz zählt der Abstand der Mittelpunkte: am Boden etwa $6371\,\mathrm{km}$, in der ISS etwa $6771\,\mathrm{km}$. Wie stark ändert sich damit $\frac{1}{r^2}$?`, short: 'Welcher Abstand steht im Gesetz?' } },
    { id: 'f3', text: 'Im Weltraum gibt es keine Luft, die sie nach unten drückt.', misconception: 'phys-mis-all-schwerelos', why: { detailed: 'Luft drückt nichts nach unten; die Gewichtskraft kommt von der Gravitation der Erde, und die braucht keine Luft.', short: 'Gewichtskraft kommt von der Gravitation, nicht von der Luft.' } },
  ],
  hint: T`Vergleiche den Abstand der Mittelpunkte am Boden und in der ISS. Was tut ein Körper, auf den nur die Gewichtskraft wirkt?`,
  explanation: {
    detailed: T`Mit $r = 6371\,\mathrm{km} + 400\,\mathrm{km}$ statt $6371\,\mathrm{km}$ ist die Gravitation in der ISS noch etwa $\left(\frac{6371}{6771}\right)^2 \approx 89\,\%$ so stark wie am Boden. Station und Astronauten fallen gemeinsam frei, nur fliegen sie so schnell seitwärts, dass sie dabei die Erde umkreisen. Weil alles gleich fällt, drückt nichts auf den Boden der Station: Man schwebt.`,
    short: 'Freier Fall mit der Station, Gravitation etwa 89 %.',
  },
  cards: [CARD.ortsfaktor],
})

const GR_WAAGEN = multiAt(2)({
  id: 'ph-k-gr-waagen',
  no: 242,
  fact: 'scales-on-moon',
  part: GR,
  title: 'Zwei Waagen auf dem Mond',
  prompt: 'Auf dem Mond wird derselbe Körper gewogen: mit einem Kraftmesser (er misst die Kraft) und mit einer Balkenwaage (sie vergleicht mit Wägestücken). Was stimmt?',
  correct: ['Der Kraftmesser zeigt weniger an als auf der Erde.', 'Die Balkenwaage ist mit denselben Wägestücken im Gleichgewicht wie auf der Erde.'],
  wrong: [
    { id: 'f1', text: 'Beide zeigen dasselbe wie auf der Erde, denn der Körper ist derselbe.', misconception: 'phys-mis-gewicht-fest', why: { detailed: 'Der Kraftmesser misst die Gewichtskraft. Hängt sie vom Ort ab?', short: 'Was misst der Kraftmesser?' } },
    { id: 'f2', text: 'Beide zeigen weniger an, weil der Körper auf dem Mond weniger Masse hat.', misconception: 'phys-mis-masse-ort', why: { detailed: 'Die Balkenwaage vergleicht zwei Gewichtskräfte am selben Ort. Wenn beide Seiten gleich stark schwächer werden, was passiert mit dem Gleichgewicht?', short: 'Was vergleicht die Balkenwaage?' } },
    { id: 'f3', text: 'Die Balkenwaage zeigt weniger an, der Kraftmesser gleich viel.', misconception: 'phys-mis-kraft-masse', why: { detailed: 'Welche der beiden Waagen misst eine Kraft, welche vergleicht Massen? Nur eine Kraft hängt vom Ort ab.', short: 'Welche Waage misst eine Kraft?' } },
  ],
  hint: 'Der Kraftmesser misst die Gewichtskraft. Die Balkenwaage vergleicht die Gewichtskräfte zweier Massen am selben Ort.',
  explanation: {
    detailed: T`Der Kraftmesser zeigt $m\,g$ an, auf dem Mond also etwa ein Sechstel. Bei der Balkenwaage werden beide Seiten im selben Verhältnis leichter: Das Gleichgewicht bleibt, sie zeigt dieselbe Masse wie auf der Erde.`,
    short: 'Kraftmesser weniger, Balkenwaage gleich.',
  },
  cards: [CARD.gewicht, CARD.orte],
})

const GR_ABSTAND = single({
  id: 'ph-k-gr-abstand',
  no: 243,
  level: 2,
  fact: 'double-distance',
  part: GR,
  title: 'Doppelter Abstand',
  prompt: 'Der Abstand der Mittelpunkte zweier Körper wird verdoppelt. Wie ändert sich die Gravitationskraft zwischen ihnen?',
  correct: { id: 'r', text: 'Sie sinkt auf ein Viertel.' },
  wrong: [
    { id: 'f1', text: 'Sie sinkt auf die Hälfte.', misconception: 'phys-mis-abstand-linear', why: { detailed: T`Im Gravitationsgesetz steht der Abstand nicht einfach, sondern als $r^2$ im Nenner. Was wird aus $r^2$, wenn $r$ doppelt so groß wird?`, short: T`Der Abstand steht als $r^2$ im Nenner.` } },
    { id: 'f2', text: 'Sie bleibt gleich, solange sich die Massen nicht ändern.', misconception: 'phys-mis-gewicht-fest', why: { detailed: 'Im Gravitationsgesetz stehen die Massen und der Abstand. Wie wirkt ein größerer Abstand?', short: 'Steht der Abstand im Gesetz?' } },
    { id: 'f3', text: 'Das hängt von der Größe der Körper ab, denn gemessen wird von Oberfläche zu Oberfläche.', misconception: 'phys-mis-abstand-oberflaeche', why: { detailed: 'Im Gravitationsgesetz zählt der Abstand der Mittelpunkte, nicht der Oberflächen. Und der ist hier verdoppelt.', short: 'Es zählt der Abstand der Mittelpunkte.' } },
  ],
  hint: T`$F_\mathrm{G} = G\,\frac{m_1\,m_2}{r^2}$: Mit welcher Hochzahl steht $r$ im Nenner?`,
  explanation: {
    detailed: T`$F_\mathrm{G} \sim \frac{1}{r^2}$: Doppelter Abstand gibt $\frac{1}{2^2} = \frac{1}{4}$, also ein Viertel der Kraft; dreifacher Abstand ein Neuntel.`,
    short: T`$F_\mathrm{G} \sim \frac{1}{r^2}$: ein Viertel.`,
  },
  cards: [CARD.gesetz],
})

const GR_HOEHE = multiAt(3)({
  id: 'ph-k-gr-hoehe',
  no: 341,
  fact: 'one-radius-up',
  part: GR,
  title: 'Ein Erdradius hoch',
  prompt: T`Ein Satellit kreist in der Höhe $h = R$, also einen Erdradius über dem Boden. Welche Aussagen stimmen?`,
  correct: [T`Sein Abstand zum Erdmittelpunkt ist $r = 2\,R$.`, 'Die Gewichtskraft auf ihn ist ein Viertel der Gewichtskraft am Boden.'],
  wrong: [
    { id: 'f1', text: 'Die Gewichtskraft auf ihn ist null, weil er die Erde nicht berührt.', misconception: 'phys-mis-all-schwerelos', why: { detailed: 'Gravitation wirkt auch ohne Berührung, sonst würde der Satellit nicht um die Erde kreisen.', short: 'Gravitation wirkt ohne Berührung.' } },
    { id: 'f2', text: 'Die Gewichtskraft ist halb so groß, weil er doppelt so weit vom Mittelpunkt weg ist.', misconception: 'phys-mis-abstand-linear', why: { detailed: T`Der Abstand steht als $r^2$ im Nenner. Was gibt doppeltes $r$ für $r^2$?`, short: T`$r$ steht im Quadrat.` } },
    { id: 'f3', text: T`Mit $r = h = R$ ist die Gewichtskraft so groß wie am Boden.`, misconception: 'phys-mis-abstand-oberflaeche', why: { detailed: 'Die Höhe zählt von der Oberfläche, der Abstand im Gravitationsgesetz vom Mittelpunkt. Wie weit ist der Satellit vom Erdmittelpunkt entfernt?', short: 'Abstand vom Mittelpunkt, nicht von der Oberfläche.' } },
  ],
  hint: T`Abstand der Mittelpunkte $r = R + h$; die Kraft fällt mit $\frac{1}{r^2}$.`,
  explanation: {
    detailed: T`Mit $h = R$ ist $r = R + h = 2\,R$. Die Gewichtskraft fällt mit $\frac{1}{r^2}$, also auf $\frac{1}{4}$ des Werts am Boden.`,
    short: T`$r = 2\,R$: ein Viertel.`,
  },
  cards: [CARD.ortsfaktor, CARD.faktor],
})

const GR_FALLEN = single({
  id: 'ph-k-gr-fallen',
  no: 342,
  level: 3,
  fact: 'hammers-fall-together',
  part: GR,
  title: 'Zwei Hämmer auf dem Mond',
  prompt: 'Ein schwerer und ein leichter Hammer werden auf dem Mond (ohne Luft) aus derselben Höhe losgelassen. Was gilt?',
  correct: { id: 'r', text: T`Beide kommen gleichzeitig an, denn $a = \frac{m\,g}{m} = g$ gilt für beide.` },
  wrong: [
    { id: 'f1', text: 'Der schwere kommt zuerst an, weil der Mond ihn mit einem größeren $g$ anzieht.', misconception: 'phys-mis-g-masse', why: { detailed: T`$g = G\,\frac{M}{R^2}$ hängt nur von Masse und Radius des Mondes ab. Steht darin die Masse des Hammers?`, short: 'Steht die Masse des Hammers in $g$?' } },
    { id: 'f2', text: 'Der schwere kommt zuerst an, weil auf ihn eine größere Kraft wirkt.', misconception: 'phys-mis-g-masse', why: { detailed: T`Auf den schweren Hammer wirkt tatsächlich eine größere Kraft. Aber er hat auch mehr Masse, die beschleunigt werden muss. Was ergibt $a = \frac{F}{m}$?`, short: T`Was ergibt $a = \frac{F}{m}$?` } },
    { id: 'f3', text: 'Beide schweben, weil auf dem Mond keine Gravitation wirkt.', misconception: 'phys-mis-all-schwerelos', why: { detailed: 'Der Mond hat eine große Masse und zieht Körper an; nur schwächer als die Erde.', short: 'Der Mond zieht Körper an.' } },
  ],
  hint: T`Die Gewichtskraft ist $m\,g$. Wie groß ist dann die Beschleunigung nach dem 2. Axiom?`,
  explanation: {
    detailed: T`Auf den schweren Hammer wirkt die größere Gewichtskraft, er hat aber auch die größere Masse: $a = \frac{F_\mathrm{G}}{m} = \frac{m\,g}{m} = g$. Ohne Luft fallen beide gleich schnell, mit $g_\mathrm{Mond} \approx 1{,}62\,\mathrm{m/s^2}$.`,
    short: T`$a = g$ für beide.`,
  },
  cards: [CARD.ortsfaktor],
})

// ---------------------------------------------------------------- Kräfte addieren und zerlegen (Schritt 3b-1)

const ZR_SPANNE = single({
  id: 'ph-k-zr-spanne',
  no: 161,
  level: 1,
  fact: 'resultant-range',
  part: ZR,
  title: 'Zwei Kräfte zusammen',
  prompt: T`Zwei Kräfte von $3\,\mathrm{N}$ und $4\,\mathrm{N}$ greifen am selben Punkt an. Welche Werte kann ihre resultierende Kraft haben?`,
  correct: { id: 'r', text: T`Jeden Wert von $1\,\mathrm{N}$ bis $7\,\mathrm{N}$, je nach dem Winkel zwischen ihnen.` },
  wrong: [
    { id: 'f1', text: T`Immer $7\,\mathrm{N}$, denn Kräfte addieren sich.`, misconception: 'phys-mis-betraege-addiert', why: { detailed: 'Was kommt heraus, wenn die beiden Kräfte genau gegeneinander ziehen?', short: 'Und wenn sie gegeneinander ziehen?' } },
    { id: 'f2', text: T`Immer $5\,\mathrm{N}$, wie im Dreieck mit den Seiten $3$, $4$ und $5$.`, misconception: 'phys-mis-kraefte-pythagoras', why: { detailed: 'Das Dreieck mit den Seiten 3, 4 und 5 hat einen rechten Winkel. Stehen die beiden Kräfte immer senkrecht aufeinander?', short: 'Stehen die Kräfte immer senkrecht?' } },
    { id: 'f3', text: T`Nur Werte über $4\,\mathrm{N}$, denn zwei Kräfte zusammen sind stärker als jede allein.`, misconception: 'phys-mis-res-immer-groesser', why: { detailed: 'Stell dir vor, zwei Personen ziehen an einem Seil in entgegengesetzte Richtungen. Wie stark wird das Seil dann insgesamt zur Seite gezogen?', short: 'Was ist, wenn die Kräfte gegeneinander wirken?' } },
  ],
  hint: 'Überlege dir die beiden Grenzfälle: gleiche Richtung und genau entgegengesetzt.',
  explanation: {
    detailed: T`Zeigen beide Kräfte in dieselbe Richtung, ist $F_\mathrm{R} = 7\,\mathrm{N}$, genau entgegengesetzt $1\,\mathrm{N}$, im rechten Winkel $5\,\mathrm{N}$. Dazwischen liegt jeder Wert, je nach dem Winkel $\varphi$: $F_\mathrm{R} = \sqrt{F_1^2 + F_2^2 + 2\,F_1 F_2 \cos\varphi}$.`,
    short: T`Zwischen $1\,\mathrm{N}$ und $7\,\mathrm{N}$.`,
  },
  cards: [CARD.addieren, CARD.winkel],
})

const ZR_PARALLELOGRAMM = multiAt(1)({
  id: 'ph-k-zr-parallelogramm',
  no: 162,
  fact: 'parallelogram-rules',
  part: ZR,
  title: 'Kräfteparallelogramm',
  prompt: 'Welche Aussagen über das Kräfteparallelogramm stimmen?',
  correct: ['Die resultierende Kraft ist die Diagonale vom gemeinsamen Angriffspunkt aus.', 'Hängt man den zweiten Pfeil an die Spitze des ersten (Krafteck), führt der Pfeil vom Anfang zur Spitze zur selben resultierenden Kraft.'],
  wrong: [
    { id: 'f1', text: 'Der Betrag der resultierenden Kraft ist immer die Summe der beiden Beträge.', misconception: 'phys-mis-betraege-addiert', why: { detailed: 'Vergleiche im Bild die Länge der Diagonale mit dem Umweg über beide Seiten des Parallelogramms.', short: 'Diagonale oder Umweg?' } },
    { id: 'f2', text: 'Hängt man die Pfeile in anderer Reihenfolge aneinander, kommt eine andere resultierende Kraft heraus.', misconception: 'phys-mis-krafteck-reihenfolge', why: { detailed: 'Erst $F_1$, dann $F_2$, oder erst $F_2$, dann $F_1$: Beide Wege laufen an den Seiten desselben Parallelogramms entlang. Wo enden sie?', short: 'Wo enden beide Wege?' } },
    { id: 'f3', text: 'Die resultierende Kraft wirkt zusätzlich zu den beiden Kräften auf den Körper.', misconception: 'phys-mis-komponenten-zusaetzlich', why: { detailed: 'Die resultierende Kraft fasst die beiden Kräfte zu einer zusammen. Wenn man sie neben ihnen ansetzt, wie oft zählt man sie dann?', short: 'Wie oft würden die Kräfte gezählt?' } },
  ],
  hint: 'Die resultierende Kraft ersetzt die beiden Kräfte: Sie hat allein dieselbe Wirkung.',
  explanation: {
    detailed: 'Die resultierende Kraft ist die Diagonale des Parallelogramms aus den beiden Kräften, vom gemeinsamen Angriffspunkt aus. Dasselbe ergibt das Krafteck, in jeder Reihenfolge. Sie ersetzt die beiden Kräfte und kommt nicht zu ihnen dazu; ihr Betrag ist nur bei gleicher Richtung die Summe der Beträge.',
    short: 'Diagonale, in jeder Reihenfolge dieselbe, ersetzt die Kräfte.',
  },
  cards: [CARD.addieren],
})

const ZR_SCHLITTEN = single({
  id: 'ph-k-zr-schlitten',
  no: 163,
  level: 1,
  fact: 'vertical-component',
  part: ZR,
  title: 'Schräg gezogener Schlitten',
  prompt: 'Ein Kind zieht einen Schlitten an einem Seil, das schräg nach oben zeigt. Was bewirkt die senkrechte Komponente der Zugkraft?',
  correct: { id: 'r', text: 'Sie hebt den Schlitten ein wenig an; er drückt weniger stark auf den Schnee.' },
  wrong: [
    { id: 'f1', text: T`Sie wirkt zusätzlich zur Zugkraft: Am Schlitten ziehen dann $F$, $F_x$ und $F_y$.`, misconception: 'phys-mis-komponenten-zusaetzlich', why: { detailed: 'Zerlegen heißt, eine Kraft durch zwei andere zu ersetzen, die zusammen genauso wirken. Bleibt dann die ursprüngliche Kraft noch zusätzlich stehen?', short: 'Ersetzen oder dazuzählen?' } },
    { id: 'f2', text: 'Nichts; für den Schlitten zählt nur die Komponente in Fahrtrichtung.', misconception: 'phys-mis-quer-wirkungslos', why: { detailed: 'Die senkrechte Komponente zeigt nach oben. Welche anderen Kräfte am Schlitten wirken senkrecht, und wie ändern sie sich dadurch?', short: 'Welche senkrechten Kräfte gibt es noch?' } },
    { id: 'f3', text: T`Sie ändert nichts an der Normalkraft; der Schnee drückt immer mit $m\,g$ zurück.`, misconception: 'phys-mis-normal-gleich-gewicht', why: { detailed: 'Senkrecht ist der Schlitten im Gleichgewicht. Wenn zur Gewichtskraft und zur Normalkraft noch eine Kraft nach oben kommt, wie groß muss die Normalkraft dann sein?', short: 'Senkrecht im Gleichgewicht: Was ändert sich?' } },
  ],
  hint: 'Senkrecht wirken auf den Schlitten die Gewichtskraft, die Normalkraft und die senkrechte Komponente der Zugkraft; zusammen heben sie sich auf.',
  explanation: {
    detailed: T`Die senkrechte Komponente $F_y = F\sin\alpha$ zieht den Schlitten nach oben. Senkrecht gilt $F_\mathrm{N} + F_y = m\,g$, also wird die Normalkraft kleiner: Der Schlitten drückt weniger auf den Schnee, und die Reibung sinkt.`,
    short: 'Sie entlastet den Schlitten.',
  },
  cards: [CARD.zerlegen],
})

const ZR_WINKEL = single({
  id: 'ph-k-zr-winkel',
  no: 261,
  level: 2,
  fact: 'resultant-vs-angle',
  part: ZR,
  title: 'Größerer Winkel',
  prompt: T`Zwei gleich große Kräfte $F$ greifen am selben Punkt an. Wie ändert sich ihre resultierende Kraft, wenn der Winkel zwischen ihnen von $0^\circ$ auf $180^\circ$ wächst?`,
  correct: { id: 'r', text: T`Sie nimmt ab, von $2\,F$ bis auf $0$.` },
  wrong: [
    { id: 'f1', text: T`Sie bleibt $2\,F$, denn die Beträge ändern sich nicht.`, misconception: 'phys-mis-betraege-addiert', why: { detailed: 'Kräfte addieren sich mit ihrer Richtung. Was ergeben zwei gleich große Kräfte, die genau gegeneinander ziehen?', short: 'Und bei genau entgegengesetzten Kräften?' } },
    { id: 'f2', text: 'Sie wächst, weil die Kräfte weiter auseinander ziehen.', misconception: 'phys-mis-res-immer-groesser', why: { detailed: 'Zeichne das Kräfteparallelogramm für einen kleinen und für einen großen Winkel. Welche Diagonale ist länger?', short: 'Vergleiche die Diagonalen.' } },
    { id: 'f3', text: T`Sie ist bei $90^\circ$ am größten, dort gilt der Satz des Pythagoras.`, misconception: 'phys-mis-kraefte-pythagoras', why: { detailed: T`Bei $90^\circ$ gilt tatsächlich Pythagoras. Ist $\sqrt{F^2 + F^2}$ aber mehr als die Resultierende bei $0^\circ$?`, short: T`Vergleiche mit dem Wert bei $0^\circ$.` } },
  ],
  hint: T`$F_\mathrm{R} = \sqrt{F_1^2 + F_2^2 + 2\,F_1 F_2 \cos\varphi}$: Wie ändert sich $\cos\varphi$ von $0^\circ$ bis $180^\circ$?`,
  explanation: {
    detailed: T`Mit $F_1 = F_2 = F$ ist $F_\mathrm{R} = \sqrt{2\,F^2\,(1 + \cos\varphi)} = 2\,F\cos\frac{\varphi}{2}$: bei $0^\circ$ genau $2\,F$, bei $90^\circ$ etwa $1{,}41\,F$, bei $120^\circ$ genau $F$, bei $180^\circ$ genau $0$.`,
    short: T`Von $2\,F$ bis $0$.`,
  },
  cards: [CARD.winkel],
})

const ZR_AMPEL = single({
  id: 'ph-k-zr-ampel',
  no: 262,
  level: 2,
  fact: 'flat-ropes-large-force',
  part: ZR,
  title: 'Ampel an zwei Seilen',
  prompt: T`Eine Ampel mit der Gewichtskraft $F_\mathrm{G} = 400\,\mathrm{N}$ hängt an zwei gleich langen Seilen, die beide um $10^\circ$ gegen die Waagerechte geneigt sind. Was gilt für die Kraft in jedem Seil?`,
  correct: { id: 'r', text: T`Sie ist größer als $1000\,\mathrm{N}$, weit mehr als die halbe Gewichtskraft.` },
  wrong: [
    { id: 'f1', text: T`Sie ist genau $200\,\mathrm{N}$: Jedes Seil trägt die Hälfte.`, misconception: 'phys-mis-seile-haelfte', why: { detailed: 'Die Seile ziehen fast waagerecht. Mit welchem Teil ihrer Kraft können sie die Ampel nach oben halten?', short: 'Welcher Teil der Seilkraft hält nach oben?' } },
    { id: 'f2', text: T`Sie ist kleiner als $200\,\mathrm{N}$, weil flache Seile kaum belastet werden.`, misconception: 'phys-mis-flach-weniger', why: { detailed: T`Die senkrechte Komponente jeder Seilkraft ist $F_\mathrm{S} \sin 10^\circ$, und $\sin 10^\circ$ ist ungefähr $0{,}17$. Wie groß muss $F_\mathrm{S}$ sein, damit beide zusammen $400\,\mathrm{N}$ tragen?`, short: T`Was folgt aus $2\,F_\mathrm{S} \sin 10^\circ = 400\,\mathrm{N}$?` } },
    { id: 'f3', text: T`Sie ist $200\,\mathrm{N}$, der Winkel spielt keine Rolle.`, misconception: 'phys-mis-seile-haelfte', why: { detailed: 'Wäre der Winkel egal, könnte man ein Seil mit Last auch ganz waagerecht spannen. Woher käme dann die Kraft nach oben?', short: 'Woher käme die Kraft nach oben?' } },
  ],
  hint: 'Jedes Seil trägt nur mit seiner senkrechten Komponente.',
  explanation: {
    detailed: T`Senkrecht gilt $2\,F_\mathrm{S} \sin 10^\circ = 400\,\mathrm{N}$, also $F_\mathrm{S} = \frac{400\,\mathrm{N}}{2 \cdot 0{,}174} \approx 1150\,\mathrm{N}$: fast dreimal die Gewichtskraft. Je flacher die Seile, desto größer die Kraft darin.`,
    short: T`Rund $1150\,\mathrm{N}$.`,
  },
  cards: [CARD.seile],
})

const ZR_KNOTEN = multiAt(2)({
  id: 'ph-k-zr-knoten',
  no: 263,
  fact: 'two-ropes-equilibrium',
  part: ZR,
  title: 'Lampe an zwei Seilen',
  prompt: 'Eine Lampe hängt ruhig an zwei gleich langen, schrägen Seilen. Welche Aussagen stimmen?',
  correct: ['Waagerecht heben sich die beiden Seilkräfte auf.', 'Senkrecht tragen beide Seile zusammen die Gewichtskraft, jedes mit seiner senkrechten Komponente.'],
  wrong: [
    { id: 'f1', text: 'Jedes Seil trägt genau die Hälfte der Gewichtskraft.', misconception: 'phys-mis-seile-haelfte', why: { detailed: 'Ein schräges Seil zieht zum Teil zur Seite. Reicht dann die Hälfte der Gewichtskraft als Seilkraft, um die Lampe nach oben zu halten?', short: 'Ein schräges Seil zieht auch zur Seite.' } },
    { id: 'f2', text: 'Am Knoten wirken jede Seilkraft und zusätzlich ihre beiden Komponenten.', misconception: 'phys-mis-komponenten-zusaetzlich', why: { detailed: 'Die Komponenten sind nur eine andere Schreibweise derselben Kraft. Wie oft würde sie gezählt, wenn man beides ansetzt?', short: 'Wie oft würde die Kraft gezählt?' } },
    { id: 'f3', text: 'Je flacher die Seile hängen, desto kleiner sind die Seilkräfte.', misconception: 'phys-mis-flach-weniger', why: { detailed: 'Ein flaches Seil hat nur eine kleine senkrechte Komponente. Was muss mit der Seilkraft passieren, damit die Lampe trotzdem gehalten wird?', short: 'Was braucht ein flaches Seil, um zu tragen?' } },
  ],
  hint: 'Die Lampe ruht: Waagerecht und senkrecht heben sich die Kräfte jeweils auf.',
  explanation: {
    detailed: 'In Ruhe heben sich alle Kräfte auf, in jeder Richtung. Waagerecht ziehen die beiden Seile gleich stark nach links und rechts. Senkrecht tragen sie zusammen die Last, jedes mit seiner senkrechten Komponente; darum ist jede Seilkraft größer als die halbe Gewichtskraft, umso mehr, je flacher die Seile sind.',
    short: 'Waagerecht heben sie sich auf, senkrecht tragen die Komponenten.',
  },
  cards: [CARD.seile],
})

const ZR_GERADE = single({
  id: 'ph-k-zr-gerade',
  no: 361,
  level: 3,
  fact: 'rope-never-straight',
  part: ZR,
  title: 'Ganz gerade spannen',
  prompt: 'In der Mitte eines Seils hängt eine Last. Man spannt das Seil immer straffer, bis es ganz gerade sein soll. Was passiert?',
  correct: { id: 'r', text: 'Ganz gerade geht es nie: Je flacher das Seil, desto größer die Seilkraft; ganz waagerecht müsste sie unendlich groß sein.' },
  wrong: [
    { id: 'f1', text: 'Mit genug Kraft gelingt es; dann trägt das Seil die Last sogar besonders leicht.', misconception: 'phys-mis-flach-weniger', why: { detailed: 'Ein ganz waagerechtes Seil zieht nur zur Seite. Woher käme dann die Kraft, die die Last nach oben hält?', short: 'Woher käme die Kraft nach oben?' } },
    { id: 'f2', text: 'Die Seilkraft bleibt dabei gleich, sie hängt nur von der Last ab.', misconception: 'phys-mis-seile-haelfte', why: { detailed: T`Senkrecht gilt $2\,F_\mathrm{S} \sin\alpha = F_\mathrm{G}$. Was passiert mit $F_\mathrm{S}$, wenn $\alpha$ immer kleiner wird?`, short: T`Was passiert, wenn $\sin\alpha$ kleiner wird?` } },
    { id: 'f3', text: 'Die Seilkraft sinkt auf die halbe Gewichtskraft, weil sich die Last auf beide Hälften verteilt.', misconception: 'phys-mis-seile-haelfte', why: { detailed: 'Jede Seilhälfte trägt nur mit ihrer senkrechten Komponente. Wie groß ist diese bei einem fast waagerechten Seil im Vergleich zur Seilkraft?', short: 'Wie groß ist die senkrechte Komponente?' } },
  ],
  hint: T`Senkrecht muss $2\,F_\mathrm{S} \sin\alpha = F_\mathrm{G}$ gelten. Was folgt daraus für sehr kleine Winkel $\alpha$?`,
  explanation: {
    detailed: T`Aus $2\,F_\mathrm{S} \sin\alpha = F_\mathrm{G}$ folgt $F_\mathrm{S} = \frac{F_\mathrm{G}}{2\,\sin\alpha}$. Wird $\alpha$ klein, wird $\sin\alpha$ klein und $F_\mathrm{S}$ riesig; bei $\alpha = 0^\circ$ gäbe es keine Lösung. Darum hängt jedes belastete Seil etwas durch, und straff gespannte Seile tragen enorme Kräfte.`,
    short: 'Nie ganz gerade: Die Seilkraft wüchse ohne Grenze.',
  },
  cards: [CARD.seile],
})

const ZR_ROLLE = single({
  id: 'ph-k-zr-rolle',
  no: 362,
  level: 3,
  fact: 'pulley-axle-force',
  part: ZR,
  title: 'Kraft auf eine Umlenkrolle',
  prompt: T`Ein Seil mit der Seilkraft $F_\mathrm{S}$ läuft über eine feste Umlenkrolle. Wann ist die Kraft auf die Achse der Rolle am größten?`,
  correct: { id: 'r', text: T`Wenn das Seil ganz umkehrt und beide Stücke parallel laufen: Dann ist sie $2\,F_\mathrm{S}$.` },
  wrong: [
    { id: 'f1', text: 'Nie: Eine feste Rolle lenkt das Seil nur um, ihre Achse trägt nichts.', misconception: 'phys-mis-umlenk-ohne-kraft', why: { detailed: 'Halte eine Rolle mit der Hand fest, über die ein belastetes Seil läuft. Spürst du eine Kraft an der Hand?', short: 'Spürt die Halterung eine Kraft?' } },
    { id: 'f2', text: T`Immer genau $F_\mathrm{S}$, egal wie das Seil läuft.`, misconception: 'phys-mis-umlenk-ohne-kraft', why: { detailed: 'An der Rolle ziehen zwei Seilstücke, jedes mit der Seilkraft. Wie addieren sich zwei Kräfte, und hängt das Ergebnis vom Winkel zwischen ihnen ab?', short: 'Zwei Seilstücke ziehen an der Rolle.' } },
    { id: 'f3', text: 'Wenn das Seil kaum umgelenkt wird, denn dann ziehen beide Stücke fast in dieselbe Richtung.', misconception: 'phys-mis-umlenk-richtung', why: { detailed: 'Läuft das Seil fast gerade über die Rolle, zieht das ankommende Stück die Rolle nach hinten, das abgehende nach vorn. In welche Richtungen zeigen die beiden Seilkräfte dann?', short: 'Wohin ziehen die beiden Seilstücke die Rolle?' } },
  ],
  hint: 'Beide Seilstücke ziehen von der Rolle weg, jedes mit der Seilkraft. Wann zeigen sie in dieselbe Richtung?',
  explanation: {
    detailed: T`Auf die Achse wirkt die Resultierende der beiden Seilkräfte. Läuft das Seil fast gerade, ziehen sie fast entgegengesetzt und heben sich nahezu auf. Kehrt das Seil um, ziehen beide Stücke in dieselbe Richtung: $F_\mathrm{A} = 2\,F_\mathrm{S}$. Allgemein $F_\mathrm{A} = 2\,F_\mathrm{S} \sin\frac{\delta}{2}$ mit dem Ablenkwinkel $\delta$.`,
    short: T`Bei voller Umkehr: $2\,F_\mathrm{S}$.`,
  },
  cards: [CARD.seile],
})

// ---------------------------------------------------------------- Seile und Rollen (Schritt 3b-2)

const RO_ROLLE = single({
  id: 'ph-k-ro-feste-rolle',
  no: 181,
  level: 1,
  fact: 'fixed-pulley-direction',
  part: RO,
  title: 'Feste Rolle',
  prompt: 'Ein Seil läuft über eine feste Rolle, deren Masse und Reibung du vernachlässigen kannst. Was bewirkt die Rolle?',
  correct: { id: 'r', text: 'Sie lenkt das Seil nur um: Auf beiden Seiten der Rolle ist die Kraft im Seil gleich groß.' },
  wrong: [
    { id: 'f1', text: 'Sie halbiert die Kraft, die man zum Ziehen braucht.', misconception: 'phys-mis-rolle-spart-kraft', why: { detailed: 'Zieh in Gedanken an einem Seilende mit einer bestimmten Kraft. Was kommt am anderen Ende an, wenn das Seil überall gleich gespannt ist?', short: 'Ist das Seil überall gleich gespannt?' } },
    { id: 'f2', text: 'Auf der Seite der schwereren Last ist die Kraft im Seil größer.', misconception: 'phys-mis-seil-ungleich', why: { detailed: 'Das Seil hat keine Masse, die Rolle dreht sich ohne Reibung. Woran sollte sich die Kraft im Seil unterwegs ändern?', short: 'Woran sollte sich die Kraft ändern?' } },
    { id: 'f3', text: 'Sie verstärkt die Kraft, weil sie sich mitdreht.', misconception: 'phys-mis-rolle-spart-kraft', why: { detailed: 'Eine Rolle, die sich frei dreht, nimmt keine Kraft auf und gibt keine dazu. Was ändert sich dann am Seil, wenn es über sie läuft?', short: 'Was ändert die Rolle am Seil?' } },
  ],
  hint: 'Denk an die Kraft im Seil: Ändert sie sich, wenn das Seil über eine leichte Rolle ohne Reibung läuft?',
  explanation: {
    detailed: 'Eine feste Rolle ohne Masse und Reibung ändert nur die **Richtung** des Seils. Die Kraft ist überall im Seil gleich groß, auf beiden Seiten der Rolle. Kraft spart erst eine lose Rolle (wie beim Flaschenzug), dafür muss man mehr Seil ziehen.',
    short: 'Nur die Richtung ändert sich.',
  },
  cards: [CARD.tisch, CARD.zwei],
})

const RO_SEILKRAFT = single({
  id: 'ph-k-ro-seilkraft',
  no: 182,
  level: 1,
  fact: 'rope-less-than-weight',
  part: RO,
  title: 'Seilkraft beim Beschleunigen',
  prompt: T`Ein Klotz liegt auf einem glatten Tisch; ein Faden läuft über eine Rolle an der Tischkante zu einem hängenden Gewichtsstück. Man lässt los, beide werden schneller. Wie groß ist die Kraft im Faden verglichen mit der Gewichtskraft $F_{\mathrm{G},2}$ des Gewichtsstücks?`,
  correct: { id: 'r', text: T`Kleiner als $F_{\mathrm{G},2}$: Sonst würde das Gewichtsstück nicht schneller.` },
  wrong: [
    { id: 'f1', text: T`Genau $F_{\mathrm{G},2}$: Der Faden trägt das Gewichtsstück.`, misconception: 'phys-mis-seil-gewicht', why: { detailed: 'Wären Fadenkraft und Gewichtskraft gleich, wie groß wäre dann die resultierende Kraft auf das Gewichtsstück, und was hieße das für seine Bewegung?', short: 'Wie groß wäre dann die resultierende Kraft?' } },
    { id: 'f2', text: T`Größer als $F_{\mathrm{G},2}$, weil der Faden auch noch den Klotz ziehen muss.`, misconception: 'phys-mis-seil-summe', why: { detailed: 'Wäre die Kraft nach oben größer als die nach unten, in welche Richtung würde das Gewichtsstück dann schneller?', short: 'In welche Richtung würde es dann schneller?' } },
  ],
  hint: 'Das Gewichtsstück wird nach unten schneller. Welche Kraft muss dann an ihm die größere sein?',
  explanation: {
    detailed: T`Am Gewichtsstück ziehen die Gewichtskraft nach unten und der Faden nach oben. Es wird nach unten schneller, also ist die Kraft nach unten größer: $F_{\mathrm{G},2} - F_\mathrm{S} = m_2\,a$ mit $a > 0$. Nur wenn alles ruht, ist die Fadenkraft so groß wie $F_{\mathrm{G},2}$.`,
    short: T`Kleiner als $F_{\mathrm{G},2}$.`,
  },
  cards: [CARD.tisch],
})

const RO_GLEICH = multiAt(1)({
  id: 'ph-k-ro-gleich',
  no: 183,
  fact: 'connected-same-motion',
  part: RO,
  title: 'Am selben Seil',
  prompt: 'Zwei verschieden schwere Körper hängen über eine Rolle am selben Seil und bewegen sich. Seil und Rolle haben keine Masse und keine Reibung. Was ist für beide gleich?',
  correct: ['Der Betrag ihrer Beschleunigung.', 'Der Betrag ihrer Geschwindigkeit.', 'Die Kraft, mit der das Seil an ihnen zieht.'],
  wrong: [
    { id: 'f1', text: 'Die resultierende Kraft auf jeden Körper.', misconception: 'phys-mis-res-gleich', why: { detailed: 'Die resultierende Kraft ist Masse mal Beschleunigung. Was folgt bei gleicher Beschleunigung, aber verschiedenen Massen?', short: 'Gleiches a, verschiedene Massen?' } },
    { id: 'f2', text: 'Die Seilkraft ist so groß wie die Gewichtskraft jedes der beiden Körper.', misconception: 'phys-mis-seil-gewicht', why: { detailed: 'Die Körper sind verschieden schwer. Kann die eine Seilkraft dann gleich beiden Gewichtskräften sein?', short: 'Zwei verschiedene Gewichtskräfte, eine Seilkraft?' } },
  ],
  hint: 'Ein straffes Seil koppelt die Körper: Was das eine Ende tut, tut auch das andere.',
  explanation: {
    detailed: T`Das Seil bleibt gleich lang: Steigt der eine Körper um ein Stück, sinkt der andere um dasselbe. Darum sind Weg, Geschwindigkeit und Beschleunigung dem Betrag nach gleich, und ein Seil ohne Masse über eine Rolle ohne Reibung hat überall dieselbe Kraft. Die resultierenden Kräfte sind $m_1\,a$ und $m_2\,a$, also verschieden.`,
    short: 'Gleiches a, gleiches v, gleiche Seilkraft.',
  },
  cards: [CARD.zwei],
})

const RO_KLEINER_G = single({
  id: 'ph-k-ro-kleiner-g',
  no: 281,
  level: 2,
  fact: 'pulley-a-below-g',
  part: RO,
  title: 'Schneller als g?',
  prompt: 'Ein Körper hängt über eine Rolle an einem Wagen, der auf einer glatten Fahrbahn steht. Man macht den hängenden Körper immer schwerer. Was passiert mit der Beschleunigung?',
  correct: { id: 'r', text: T`Sie wächst, bleibt aber immer kleiner als $g$.` },
  wrong: [
    { id: 'f1', text: T`Sie wird schließlich größer als $g$, weil der schwere Körper stärker zieht.`, misconception: 'phys-mis-rolle-a-g', why: { detailed: 'Der schwere Körper muss den Wagen mitziehen. Kann er dabei schneller werden als ganz ohne Wagen im freien Fall?', short: 'Schneller als im freien Fall?' } },
    { id: 'f2', text: T`Sie ist von Anfang an gleich $g$, denn der hängende Körper fällt.`, misconception: 'phys-mis-rolle-a-g', why: { detailed: 'Fällt der Körper frei, oder hält ihn das Seil zurück?', short: 'Hält ihn das Seil zurück?' } },
    { id: 'f3', text: 'Sie bleibt gleich, weil sich größere Gewichtskraft und größere Masse aufheben.', misconception: 'phys-mis-masse-kuerzt', why: { detailed: 'Die Gewichtskraft des hängenden Körpers beschleunigt auch den Wagen. Wächst die ganze beschleunigte Masse im selben Verhältnis wie diese Kraft?', short: 'Wächst die ganze Masse im selben Verhältnis?' } },
  ],
  hint: T`Sieh dir $a = \frac{m_2}{m_1 + m_2}\,g$ an: Was macht der Bruch, wenn $m_2$ sehr groß wird?`,
  explanation: {
    detailed: T`Mit $a = \frac{m_2}{m_1 + m_2}\,g$: Der Bruch wächst mit $m_2$, bleibt aber kleiner als $1$, weil im Nenner noch $m_1$ steht. Für sehr schwere hängende Körper nähert sich $a$ dem Wert $g$, erreicht ihn aber nie: Der Wagen muss immer mitbeschleunigt werden.`,
    short: T`Sie nähert sich $g$, erreicht es nie.`,
  },
  cards: [CARD.tisch],
})

const RO_TISCHMASSE = single({
  id: 'ph-k-ro-tischmasse',
  no: 282,
  level: 2,
  fact: 'inert-mass-matters',
  part: RO,
  title: 'Masse auf dem glatten Tisch',
  prompt: 'Auf einem glatten Tisch ohne Reibung liegt ein Klotz, über eine Rolle mit einem hängenden Gewichtsstück verbunden. Man ersetzt den Klotz durch einen doppelt so schweren. Was ändert sich?',
  correct: { id: 'r', text: 'Die Beschleunigung wird kleiner: Die Gewichtskraft des Gewichtsstücks muss jetzt mehr Masse beschleunigen.' },
  wrong: [
    { id: 'f1', text: 'Nichts: Ohne Reibung zieht der Klotz ja nicht zurück.', misconception: 'phys-mis-tisch-masse-egal', why: { detailed: 'Auch ohne Reibung muss der Klotz schneller werden. Braucht ein schwerer Körper dafür mehr Kraft als ein leichter?', short: 'Braucht ein schwerer Körper mehr Kraft?' } },
    { id: 'f2', text: 'Die Beschleunigung wird größer, weil der schwerere Klotz kräftiger mitzieht.', misconception: 'phys-mis-masse-hilft', why: { detailed: 'Der Klotz liegt auf dem Tisch, seine Gewichtskraft trägt der Tisch. Zieht er dann waagerecht an irgendetwas?', short: 'Zieht der Klotz waagerecht an etwas?' } },
  ],
  hint: 'Ohne Reibung bremst der Klotz nicht, aber er ist träge.',
  explanation: {
    detailed: T`Die antreibende Kraft bleibt $m_2\,g$, beschleunigt werden aber $m_1 + m_2$. Mit größerem $m_1$ wird $a = \frac{m_2}{m_1 + m_2}\,g$ kleiner. Die Masse auf dem Tisch wirkt als träge Masse, auch ganz ohne Reibung.`,
    short: 'Kleiner: mehr träge Masse.',
  },
  cards: [CARD.tisch],
})

const RO_KUPPLUNG = single({
  id: 'ph-k-ro-kupplung',
  no: 283,
  level: 2,
  fact: 'chain-front-largest',
  part: RO,
  title: 'Welche Kupplung trägt am meisten?',
  prompt: 'Eine Lok zieht drei gleich schwere Wagen und wird dabei schneller. Welche Kupplung muss die größte Kraft übertragen?',
  correct: { id: 'r', text: 'Die zwischen Lok und erstem Wagen: Sie zieht alle drei Wagen.' },
  wrong: [
    { id: 'f1', text: 'Die zwischen dem zweiten und dem letzten Wagen, weil hinten alle Kräfte ankommen.', misconception: 'phys-mis-kette-hinten', why: { detailed: 'Wie viele Wagen zieht die hinterste Kupplung, und wie viele die vorderste?', short: 'Wie viele Wagen zieht jede Kupplung?' } },
    { id: 'f2', text: 'Alle gleich viel, denn die Kraft der Lok wird einfach weitergegeben.', misconception: 'phys-mis-kette-gleich', why: { detailed: 'Jede Kupplung muss die Wagen hinter sich beschleunigen. Hängen hinter jeder Kupplung gleich viele Wagen?', short: 'Hängen hinter jeder gleich viele?' } },
  ],
  hint: 'Schneide in Gedanken an einer Kupplung durch: Was muss sie ziehen?',
  explanation: {
    detailed: T`Jede Kupplung beschleunigt nur die Wagen hinter sich: die vorderste drei, die mittlere zwei, die hinterste einen. Bei gleichen Wagen sind die Kräfte $3\,m\,a$, $2\,m\,a$ und $m\,a$, mit Rollreibung jeweils um denselben Anteil größer: vorn am größten.`,
    short: 'Die vorderste.',
  },
  cards: [CARD.kette],
})

const RO_GLEICHE_MASSEN = single({
  id: 'ph-k-ro-gleiche-massen',
  no: 381,
  level: 3,
  fact: 'equal-masses-uniform',
  part: RO,
  title: 'Gleich schwer',
  prompt: 'Über einer Rolle ohne Reibung hängen zwei gleich schwere Körper und ruhen. Man gibt dem linken einen kurzen Stoß nach unten. Was passiert danach?',
  correct: { id: 'r', text: 'Der linke sinkt, der rechte steigt, beide gleichförmig: Es wirkt keine resultierende Kraft.' },
  wrong: [
    { id: 'f1', text: 'Die Körper pendeln zurück, bis beide wieder gleich hoch hängen.', misconception: 'phys-mis-gleich-zurueck', why: { detailed: 'Welche Kraft sollte sie zurückziehen? Vergleiche die Kräfte an jedem Körper, wenn sie verschieden hoch hängen.', short: 'Welche Kraft zöge sie zurück?' } },
    { id: 'f2', text: 'Der linke wird immer schneller, weil er jetzt tiefer hängt.', misconception: 'phys-mis-tiefer-schwerer', why: { detailed: 'Hängt die Gewichtskraft davon ab, wie tief ein Körper hängt? Und wie groß ist die Kraft im Seil auf beiden Seiten?', short: 'Ändert die Höhe die Gewichtskraft?' } },
    { id: 'f3', text: 'Beide bleiben gleich wieder stehen, weil sich die Gewichtskräfte aufheben.', misconception: 'phys-mis-bewegung-braucht-kraft', why: { detailed: 'Was sagt das 1. Axiom über einen Körper, an dem sich alle Kräfte aufheben und der sich schon bewegt?', short: 'Was sagt das 1. Axiom?' } },
  ],
  hint: 'Vergleiche an jedem Körper Gewichtskraft und Seilkraft, nachdem der Stoß vorbei ist.',
  explanation: {
    detailed: T`Bei gleich schweren Körpern ist $F_\mathrm{S} = m\,g$, die resultierende Kraft an jedem Körper ist $0$, in jeder Höhe. Nach dem Stoß behalten beide nach dem 1. Axiom ihre Geschwindigkeit: Der eine sinkt, der andere steigt gleichförmig weiter.`,
    short: 'Gleichförmig weiter.',
  },
  cards: [CARD.zwei],
})

const RO_REIBUNG_KETTE = single({
  id: 'ph-k-ro-reibung-kette',
  no: 382,
  level: 3,
  fact: 'chain-friction-share',
  part: RO,
  title: 'Mehr Reibung in der Kette',
  prompt: T`Ein Kind zieht zwei hintereinander gebundene Schlitten mit der gleichbleibenden Kraft $F$ am vorderen. Für beide Schlitten gilt dieselbe Gleitreibungszahl. Auf nassem Schnee ist sie größer, die Schlitten werden aber immer noch schneller. Was passiert mit der Kraft im Seil zwischen den Schlitten?`,
  correct: { id: 'r', text: T`Sie bleibt gleich: Sie ist immer der Anteil $\frac{m_2}{m_1 + m_2}$ von $F$.` },
  wrong: [
    { id: 'f1', text: 'Sie wird kleiner, weil die Schlitten jetzt weniger stark beschleunigt werden.', misconception: 'phys-mis-reibung-seil', why: { detailed: 'Das Seil muss den hinteren Schlitten beschleunigen **und** seine Reibung überwinden. Was wird dabei kleiner, was größer?', short: 'Was wird kleiner, was größer?' } },
    { id: 'f2', text: 'Sie wird größer, weil das Seil jetzt auch mehr Reibung überwinden muss.', misconception: 'phys-mis-reibung-seil', why: { detailed: 'Mit mehr Reibung wird auch die Beschleunigung kleiner. Was bedeutet das für den Teil der Seilkraft, der beschleunigt?', short: 'Was passiert mit dem Teil, der beschleunigt?' } },
  ],
  hint: T`Für den hinteren Schlitten: Seilkraft $= m_2\,(a + \mu\,g)$. Für beide zusammen: $F = (m_1 + m_2)\,(a + \mu\,g)$.`,
  explanation: {
    detailed: T`Für den hinteren Schlitten gilt $F_\mathrm{S} = m_2\,(a + \mu\,g)$, für beide zusammen $F = (m_1 + m_2)\,(a + \mu\,g)$. Also $F_\mathrm{S} = \frac{m_2}{m_1 + m_2}\,F$, ohne $\mu$: Mehr Reibung macht $a$ kleiner und $\mu\,g$ größer, die Summe bleibt.`,
    short: 'Gleich: Der Anteil hängt nur an den Massen.',
  },
  cards: [CARD.kette],
})

// ---------------------------------------------------------------- Federn (Schritt 3b-3), Nummern ab 1101 (Hunderter = Stufe)

const FE_HOOKE = single({
  id: 'ph-k-fe-doppelt',
  no: 1101,
  level: 1,
  fact: 'hooke-proportional',
  part: FE,
  title: 'Doppelte Kraft',
  prompt: 'Eine Schraubenfeder hängt an einem Haken; ein Wägestück dehnt sie um ein Stück. Man hängt ein zweites, gleiches Wägestück dazu. Die Feder wird nicht überdehnt. Was passiert?',
  correct: { id: 'r', text: 'Sie dehnt sich doppelt so weit wie mit einem Wägestück.' },
  wrong: [
    { id: 'f1', text: 'Sie dehnt sich viermal so weit wie mit einem einzigen Wägestück.', misconception: 'phys-mis-feder-quadrat', why: { detailed: 'Wie hängen Federkraft und Auslenkung im Hookeschen Gesetz zusammen: proportional oder quadratisch?', short: 'Proportional oder quadratisch?' } },
    { id: 'f2', text: 'Sie wird doppelt so lang wie mit einem Wägestück.', misconception: 'phys-mis-laenge-proportional', why: { detailed: 'Die Feder ist schon ohne Last lang. Was wächst mit der Kraft: ihre ganze Länge oder nur das Stück, um das sie länger wird?', short: 'Länge oder Längenänderung?' } },
  ],
  hint: T`Denk an $F = D\,x$: Was passiert mit $x$, wenn $F$ doppelt so groß wird?`,
  explanation: {
    detailed: T`Nach dem Hookeschen Gesetz ist die Federkraft proportional zur Auslenkung, $F = D\,x$. Doppelte Gewichtskraft heißt doppelte Auslenkung. Doppelt so lang wird die Feder nicht: Zur Länge ohne Last kommt nur die doppelte Längenänderung dazu.`,
    short: 'Doppelte Auslenkung.',
  },
  cards: [CARD.hooke],
})

const FE_KENNLINIE = single({
  id: 'ph-k-fe-kennlinie',
  no: 1102,
  level: 1,
  fact: 'steep-is-stiff',
  part: FE,
  title: 'Steile Kennlinie',
  prompt: 'Für zwei Federn A und B hat man die Kennlinien gemessen: Kraft über Auslenkung, beides Geraden durch den Ursprung. Die Gerade von A ist steiler als die von B. Was folgt daraus?',
  correct: { id: 'r', text: 'Feder A ist härter, sie braucht für dieselbe Auslenkung mehr Kraft.' },
  wrong: [
    { id: 'f1', text: 'Feder A ist weicher, weil ihre Kraft mit der Auslenkung schneller ansteigt.', misconception: 'phys-mis-steil-weich', why: { detailed: 'Nimm in beiden Kennlinien dieselbe Auslenkung. Welche Feder braucht dort die größere Kraft?', short: 'Gleiche Auslenkung: welche braucht mehr Kraft?' } },
    { id: 'f2', text: 'Beide sind gleich hart, weil beide Kennlinien Geraden sind.', misconception: 'phys-mis-hooke-jede-feder', why: { detailed: 'Eine Gerade sagt, dass das Hookesche Gesetz gilt. Was sagt ihre Steigung?', short: 'Was sagt die Steigung?' } },
  ],
  hint: 'Die Steigung der Kennlinie ist Kraft durch Auslenkung.',
  explanation: {
    detailed: T`Die Steigung der Kennlinie ist $\frac{F}{x} = D$, die Federkonstante. Steiler heißt größeres $D$: Feder A braucht für jede Auslenkung mehr Kraft, sie ist härter. Bei derselben Kraft dehnt sie sich weniger.`,
    short: 'Steiler heißt härter.',
  },
  cards: [CARD.kennlinie],
})

const FE_PARALLEL = multiAt(1)({
  id: 'ph-k-fe-parallel',
  no: 1103,
  fact: 'parallel-springs',
  part: FE,
  title: 'Federn nebeneinander',
  prompt: 'Zwei verschieden harte Federn hängen nebeneinander und tragen gemeinsam eine Querstange mit einer Last (parallel). Die Stange bleibt waagerecht. Was stimmt?',
  correct: ['Beide Federn dehnen sich gleich weit.', 'Die Kräfte der beiden Federn ergeben zusammen die Gewichtskraft.', 'Zusammen sind sie härter als jede Feder allein.'],
  wrong: [
    { id: 'f1', text: 'Jede Feder trägt genau die Hälfte der Last.', misconception: 'phys-mis-parallel-halb', why: { detailed: 'Beide sind gleich weit gedehnt, aber verschieden hart. Ziehen sie dann gleich stark?', short: 'Gleich weit, verschieden hart: gleich stark?' } },
    { id: 'f2', text: 'Zusammen geben sie leichter nach als jede Feder allein.', misconception: 'phys-mis-parallel-weicher', why: { detailed: 'Jede Feder muss jetzt nur einen Teil der Last tragen. Dehnt sie sich dann mehr oder weniger als allein?', short: 'Mehr oder weniger als allein?' } },
  ],
  hint: 'Die waagerechte Stange zwingt beide Federn auf dieselbe Auslenkung.',
  explanation: {
    detailed: T`Parallel haben beide Federn dieselbe Auslenkung $x$. Jede zieht mit $D_i\,x$; zusammen halten sie die Last: $(D_1 + D_2)\,x = F_\mathrm{G}$. Die Ersatzfeder hat $D_\mathrm{ges} = D_1 + D_2$, sie ist härter als jede einzelne. Die härtere Feder trägt den größeren Teil.`,
    short: 'Gleiche Auslenkung, Kräfte addieren sich.',
  },
  cards: [CARD.ersatz],
})

const FE_ATOME = single({
  id: 'ph-k-fe-atome',
  no: 1104,
  level: 1,
  fact: 'elastic-force-origin',
  part: FE,
  title: 'Woher die Federkraft kommt',
  prompt: 'Eine Stahlfeder wird gedehnt und zieht zurück. Woher kommt diese Kraft?',
  correct: { id: 'r', text: 'Von Kräften zwischen den Atomen des Stahls.' },
  wrong: [
    { id: 'f1', text: 'Vom Gewicht der Feder, das sie beim Dehnen nach unten zieht.', misconception: 'phys-mis-federkraft-gewicht', why: { detailed: 'Eine Feder zieht auch zurück, wenn man sie waagerecht auf dem Tisch dehnt. Kann dann ihr Gewicht die Ursache sein?', short: 'Und waagerecht auf dem Tisch?' } },
    { id: 'f2', text: 'Allein von der Form der Windungen; aus welchem Material sie ist, spielt keine Rolle.', misconception: 'phys-mis-federkraft-form', why: { detailed: 'Wäre eine gleich geformte Feder aus weichem Kupfer genauso hart wie eine aus Stahl?', short: 'Kupfer so hart wie Stahl?' } },
  ],
  hint: 'Denk an das, woraus die Feder besteht.',
  explanation: {
    detailed: 'Die elastische Kraft kommt aus dem Material: Zwischen den Atomen wirken Kräfte, die sie auf ihrem Abstand halten. Verformt man das Material, werden die Atome etwas aus ihrer Lage verschoben, und diese Kräfte ziehen sie zurück. Bei einer Schraubenfeder wird der Draht dabei vor allem verdrillt; die Windungen sorgen dafür, dass sich die Feder als Ganzes weit auseinanderziehen lässt.',
    short: 'Kräfte zwischen den Atomen.',
  },
  cards: [CARD.hooke],
})

const FE_REIHE = multiAt(2)({
  id: 'ph-k-fe-reihe',
  no: 1201,
  fact: 'series-springs',
  part: FE,
  title: 'Federn hintereinander',
  prompt: 'Zwei verschieden harte Federn hängen hintereinander: Die zweite hängt am unteren Ende der ersten, unten die Last (in Reihe). Die Federn haben keine Masse. Was stimmt?',
  correct: ['Jede Feder trägt die ganze Last.', 'Die Auslenkungen der beiden Federn addieren sich.', 'Zusammen sind sie weicher als jede Feder allein.'],
  wrong: [
    { id: 'f1', text: 'Jede Feder trägt die Hälfte der Last.', misconception: 'phys-mis-reihe-halb', why: { detailed: 'Was muss die obere Feder halten? Nur die untere Feder, oder auch, was an der unteren hängt?', short: 'Was hält die obere Feder?' } },
    { id: 'f2', text: 'Zusammen sind sie härter als jede Feder allein.', misconception: 'phys-mis-reihe-haerter', why: { detailed: 'Die Last sinkt um die Dehnung der oberen **und** der unteren Feder. Ist das mehr oder weniger als bei einer Feder allein?', short: 'Mehr oder weniger Weg als eine allein?' } },
  ],
  hint: 'Schneide die obere Feder frei: Was hängt an ihr?',
  explanation: {
    detailed: T`An der oberen Feder hängt die untere mit der Last: Jede trägt die ganze Kraft $F$ und dehnt sich um $\frac{F}{D_i}$. Die Last sinkt um beide Stücke zusammen, $x = \frac{F}{D_1} + \frac{F}{D_2}$; also $\frac{1}{D_\mathrm{ges}} = \frac{1}{D_1} + \frac{1}{D_2}$, weicher als jede einzelne.`,
    short: 'Gleiche Kraft, Auslenkungen addieren sich.',
  },
  cards: [CARD.ersatz],
})

const FE_ENDEN = single({
  id: 'ph-k-fe-enden',
  no: 1202,
  level: 2,
  fact: 'both-ends-pulled',
  part: FE,
  title: 'An beiden Enden gezogen',
  prompt: T`Zwei Kinder ziehen an den beiden Enden eines Expanders, jedes mit $100\,\mathrm{N}$; nichts bewegt sich. Ein Kraftmesser zwischen Griff und Feder zeigt …`,
  correct: { id: 'r', text: T`$100\,\mathrm{N}$: so viel, wie an jedem Ende gezogen wird.` },
  wrong: [
    { id: 'f1', text: T`$200\,\mathrm{N}$, weil zwei Kinder ziehen.`, misconception: 'phys-mis-enden-doppelt', why: { detailed: 'Stell dir vor, das eine Kind bindet sein Ende an einen Baum. Muss der Baum dann mehr oder weniger ziehen als das Kind vorher?', short: 'Und wenn ein Baum das Ende hält?' } },
    { id: 'f2', text: T`$0\,\mathrm{N}$, weil sich die Kräfte aufheben.`, misconception: 'phys-mis-enden-aufheben', why: { detailed: 'Wäre die Feder entspannt, wenn an beiden Enden kräftig gezogen wird? Was heißt „sich aufheben“ für die Feder als Ganzes?', short: 'Wäre die Feder dann entspannt?' } },
    { id: 'f3', text: T`$50\,\mathrm{N}$, weil sich die Kraft gleichmäßig auf beide Enden der Feder verteilt.`, misconception: 'phys-mis-enden-halb', why: { detailed: 'Mit welcher Kraft zieht jedes Kind an seinem Ende?', short: 'Wie stark zieht jedes Kind?' } },
  ],
  hint: 'Auch eine Feder am Haken wird an beiden Enden gezogen: vom Haken und von der Last.',
  explanation: {
    detailed: T`Eine Feder ist immer an beiden Enden gezogen, sonst würde sie nicht gedehnt, sondern mitgezogen. Hängt sie am Haken, zieht der Haken oben genauso stark wie die Last unten. Hier ersetzt das zweite Kind den Haken: Die Feder ist mit $100\,\mathrm{N}$ gespannt.`,
    short: T`$100\,\mathrm{N}$: die Kraft an einem Ende.`,
  },
  cards: [CARD.enden],
})

const FE_GUELTIG = single({
  id: 'ph-k-fe-gueltig',
  no: 1203,
  level: 2,
  fact: 'hooke-validity',
  part: FE,
  title: 'Wann gilt das Hookesche Gesetz?',
  prompt: T`Wann darf man mit $F = D\,x$ rechnen?`,
  correct: { id: 'r', text: 'Solange die Kennlinie der Feder eine Gerade durch den Ursprung ist, auch beim Zusammendrücken.' },
  wrong: [
    { id: 'f1', text: 'Immer: Jede Feder folgt bei jeder Kraft dem Hookeschen Gesetz, auch wenn man sie weit überdehnt.', misconception: 'phys-mis-hooke-jede-feder', why: { detailed: 'Was passiert mit einer Feder, die man sehr weit auszieht? Kehrt sie dann noch ganz zurück, und bleibt ihre Kennlinie gerade?', short: 'Und wenn man sie überdehnt?' } },
    { id: 'f2', text: 'Nur wenn man eine Feder dehnt; für Druckfedern gilt es nicht.', misconception: 'phys-mis-hooke-nur-zug', why: { detailed: 'Eine Druckfeder im Auto gibt unter doppelter Last etwa doppelt so weit nach. Welches Gesetz beschreibt das?', short: 'Doppelte Last, doppelter Weg?' } },
  ],
  hint: 'Das Gesetz sagt: Kraft und Auslenkung sind proportional.',
  explanation: {
    detailed: 'Das Hookesche Gesetz beschreibt eine lineare Kennlinie: eine Gerade durch den Ursprung. Das gilt für Zug- und Druckfedern im elastischen Bereich. Manche Federn haben von vornherein eine gekrümmte Kennlinie (progressiv oder degressiv), und jede Feder verlässt die Gerade, wenn man sie überdehnt.',
    short: 'Nur bei linearer Kennlinie.',
  },
  cards: [CARD.kennlinie],
})

const FE_PROGRESSIV = single({
  id: 'ph-k-fe-progressiv',
  no: 1301,
  level: 3,
  fact: 'progressive-curve',
  part: FE,
  title: 'Gekrümmte Kennlinie',
  prompt: 'Die Kennlinie der Federung eines Mountainbikes (Kraft über Federweg) wird mit wachsendem Federweg immer steiler. Was bedeutet das, und wie bestimmt man die Kraft für einen Federweg?',
  correct: { id: 'r', text: 'Sie wird mit dem Weg härter (progressiv); die Kraft liest man an der Kennlinie ab.' },
  wrong: [
    { id: 'f1', text: 'Sie gibt mit dem Weg immer leichter nach; sie wird weicher.', misconception: 'phys-mis-progressiv-weicher', why: { detailed: 'Vergleiche zwei gleich große Stücke Federweg, am Anfang und am Ende. Für welches braucht man mehr zusätzliche Kraft?', short: 'Wo braucht man mehr zusätzliche Kraft?' } },
    { id: 'f2', text: T`Man bestimmt $D = \frac{F}{x}$ am letzten Messpunkt und rechnet damit überall mit $F = D\,x$.`, misconception: 'phys-mis-hooke-jede-feder', why: { detailed: 'Liegen die anderen Punkte einer gekrümmten Kennlinie auf der Geraden durch den letzten Punkt?', short: 'Liegen die anderen Punkte auf dieser Geraden?' } },
  ],
  hint: 'Die Steigung der Kennlinie ist die Härte an dieser Stelle.',
  explanation: {
    detailed: T`Wird die Kennlinie steiler, braucht jedes weitere Stück Federweg mehr Kraft: Die Federung wird härter, sie heißt **progressiv** (flacher werdend: degressiv). Das Hookesche Gesetz mit einem festen $D$ gilt nur für eine Gerade; hier liest man die Kraft an der Kennlinie ab.`,
    short: 'Progressiv: wird härter.',
  },
  cards: [CARD.kennlinie],
})

const FE_HAELFTE = single({
  id: 'ph-k-fe-haelfte',
  no: 1302,
  level: 3,
  fact: 'cut-spring-stiffer',
  part: FE,
  title: 'Halbe Feder',
  prompt: 'Eine Schraubenfeder wird in der Mitte durchgeschnitten. Wie hart ist eine Hälfte verglichen mit der ganzen Feder?',
  correct: { id: 'r', text: 'Doppelt so hart wie die ganze Feder.' },
  wrong: [
    { id: 'f1', text: 'Halb so hart, weil nur noch halb so viel Feder da ist.', misconception: 'phys-mis-haelfte-weicher', why: { detailed: 'Die ganze Feder besteht aus zwei Hälften hintereinander. Welche Kraft trägt jede, und um wie viel dehnt sich jede?', short: 'Was trägt jede Hälfte, wie weit dehnt sie sich?' } },
    { id: 'f2', text: 'Genauso hart, denn es ist derselbe Draht mit denselben Windungen.', misconception: 'phys-mis-haelfte-gleich', why: { detailed: 'Hänge dieselbe Last an die ganze Feder und an eine Hälfte. Dehnen sich beide gleich weit?', short: 'Dehnen sich beide gleich weit?' } },
  ],
  hint: 'Die ganze Feder ist wie zwei Hälften in Reihe.',
  explanation: {
    detailed: T`Die ganze Feder sind zwei Hälften in Reihe: Jede trägt die ganze Kraft und dehnt sich um die Hälfte der ganzen Auslenkung. Eine Hälfte allein dehnt sich also bei derselben Kraft nur halb so weit: $D_\mathrm{halb} = 2\,D$. Mit $\frac{1}{D} = \frac{1}{D_\mathrm{halb}} + \frac{1}{D_\mathrm{halb}}$ folgt dasselbe.`,
    short: 'Doppelt so hart.',
  },
  cards: [CARD.ersatz],
})

const FE_ROLLEN = single({
  id: 'ph-k-fe-rollen',
  no: 1303,
  level: 3,
  fact: 'meter-two-loads',
  part: FE,
  title: 'Kraftmesser zwischen zwei Lasten',
  prompt: T`Ein Kraftmesser liegt waagerecht auf einem glatten Tisch. Von jedem Ende läuft ein Faden über eine Rolle an der Tischkante; an jedem Faden hängt ein Körper mit $1\,\mathrm{kg}$. Alles ruht. Was zeigt der Kraftmesser (mit $g \approx 9{,}81\,\mathrm{m/s^2}$)?`,
  correct: { id: 'r', text: T`Etwa $9{,}81\,\mathrm{N}$, so viel wie die Gewichtskraft eines Körpers.` },
  wrong: [
    { id: 'f1', text: T`Etwa $19{,}6\,\mathrm{N}$, weil zwei Körper ziehen.`, misconception: 'phys-mis-enden-doppelt', why: { detailed: 'Ersetze den linken Körper durch einen Haken in der Wand. Was müsste der Haken halten, damit sich nichts bewegt?', short: 'Was müsste ein Haken halten?' } },
    { id: 'f2', text: T`$0\,\mathrm{N}$, weil sich die beiden gleich großen Kräfte an den Enden gegenseitig aufheben.`, misconception: 'phys-mis-enden-aufheben', why: { detailed: 'An beiden Enden wird gezogen. Kann die Feder im Kraftmesser dabei entspannt bleiben?', short: 'Bleibt die Feder entspannt?' } },
  ],
  hint: 'Wie sähe es aus, wenn ein Ende an einem Haken hinge?',
  explanation: {
    detailed: T`Jeder Faden zieht mit der Gewichtskraft eines Körpers, $m\,g \approx 9{,}81\,\mathrm{N}$. Der Kraftmesser wird an beiden Enden damit gezogen, genau wie ein Kraftmesser am Haken mit einem Körper daran: Er zeigt $9{,}81\,\mathrm{N}$. Der zweite Körper ersetzt nur den Haken.`,
    short: T`$m\,g$ eines Körpers.`,
  },
  cards: [CARD.enden],
})

// ---------------------------------------------------------------- Schiefe Ebene (Schritt 3c-1), Nummern ab 1111 (Hunderter = Stufe)

const EB_STEILER = single({
  id: 'ph-k-eb-steiler',
  no: 1111,
  level: 1,
  fact: 'slope-components-angle',
  part: EB,
  title: 'Rampe steiler stellen',
  prompt: 'Eine Kiste steht auf einer verstellbaren Rampe. Man stellt die Rampe etwas steiler; die Kiste rutscht noch nicht. Was passiert mit dem Hangabtrieb und der Normalkraft?',
  correct: { id: 'r', text: 'Der Hangabtrieb wird größer, die Normalkraft kleiner.' },
  wrong: [
    { id: 'f1', text: 'Beide werden größer, weil die Kiste stärker gegen die steilere Rampe drückt.', misconception: 'phys-mis-ebene-steil-normal', why: { detailed: 'Denk an den Grenzfall: Wie stark drückt die Kiste gegen eine senkrechte Wand?', short: 'Und an einer senkrechten Wand?' } },
    { id: 'f2', text: 'Der Hangabtrieb wird größer, die Normalkraft bleibt so groß wie die Gewichtskraft.', misconception: 'phys-mis-normal-gleich-gewicht', why: { detailed: 'Die Gewichtskraft wird in zwei Teile zerlegt. Wenn der eine Teil wächst, kann der andere dann gleich groß bleiben wie das Ganze?', short: 'Kann ein Teil so groß sein wie das Ganze?' } },
  ],
  hint: T`Hangabtrieb $m\,g\sin\alpha$, Normalkraft $m\,g\cos\alpha$: Was tun Sinus und Kosinus, wenn $\alpha$ wächst?`,
  explanation: {
    detailed: T`Der Hangabtrieb ist $m\,g\sin\alpha$, die Normalkraft $m\,g\cos\alpha$. Wird $\alpha$ größer, wächst der Sinus und der Kosinus nimmt ab: Längs der Ebene zieht mehr, auf die Ebene drückt weniger.`,
    short: 'Hangabtrieb größer, Normalkraft kleiner.',
  },
  cards: [CARD.ebene],
})

const EB_HANGABTRIEB = multiAt(1)({
  id: 'ph-k-eb-hangabtrieb',
  no: 1112,
  fact: 'slope-downhill-force',
  part: EB,
  title: 'Was ist der Hangabtrieb?',
  prompt: 'Ein Klotz liegt auf einer schiefen Ebene. Was stimmt über den Hangabtrieb?',
  correct: ['Er ist ein Teil der Gewichtskraft.', 'Er zeigt längs der Ebene hinab.', 'Bei einer Neigung von 30° ist er halb so groß wie die Gewichtskraft.'],
  wrong: [
    { id: 'f1', text: 'Er wirkt als eigene Kraft zusätzlich zur Gewichtskraft auf den Klotz.', misconception: 'phys-mis-hangabtrieb-eigene-kraft', why: { detailed: 'Welcher andere Körper sollte diese zusätzliche Kraft ausüben?', short: 'Wer übt sie aus?' } },
    { id: 'f2', text: 'Um den Klotz festzuhalten, braucht man trotzdem die ganze Gewichtskraft.', misconception: 'phys-mis-ebene-ganze-last', why: { detailed: 'Wozu baut man Rampen, wenn man damit keine Kraft spart?', short: 'Wozu dann Rampen?' } },
  ],
  hint: 'Der Hangabtrieb entsteht beim Zerlegen der Gewichtskraft.',
  explanation: {
    detailed: T`Der Hangabtrieb $m\,g\sin\alpha$ ist der Teil der Gewichtskraft, der längs der Ebene hinab zeigt; der andere Teil drückt auf die Ebene. Er ist keine zusätzliche Kraft. Mit $\sin 30^\circ = 0{,}5$ ist er bei $30^\circ$ halb so groß wie die Gewichtskraft; nur so viel muss man längs der Ebene halten.`,
    short: 'Ein Teil der Gewichtskraft, längs der Ebene.',
  },
  cards: [CARD.ebene],
})

const EB_FESTHALTEN = single({
  id: 'ph-k-eb-festhalten',
  no: 1113,
  level: 1,
  fact: 'slope-hold-equals-pull',
  part: EB,
  title: 'Festhalten oder hinaufziehen',
  prompt: 'Ein Rollwagen steht auf einer glatten Rampe; ein Seil parallel zur Rampe hält ihn fest. Danach zieht das Seil ihn mit gleichbleibender Geschwindigkeit hinauf. Wie hängen die beiden Seilkräfte zusammen?',
  correct: { id: 'r', text: 'Sie sind gleich groß, beide so groß wie der Hangabtrieb.' },
  wrong: [
    { id: 'f1', text: 'Beim Hinaufziehen ist sie größer, weil sich der Wagen dabei bewegt.', misconception: 'phys-mis-ebene-ziehen-mehr', why: { detailed: 'Was sagt das Trägheitsprinzip über einen Körper, der sich mit gleichbleibender Geschwindigkeit bewegt?', short: 'Was sagt das Trägheitsprinzip?' } },
    { id: 'f2', text: 'Beide sind so groß wie die Gewichtskraft des Wagens.', misconception: 'phys-mis-ebene-ganze-last', why: { detailed: 'Trägt die Rampe einen Teil der Last oder nicht?', short: 'Trägt die Rampe mit?' } },
  ],
  hint: 'In Ruhe und bei gleichbleibender Geschwindigkeit ist die Summe der Kräfte dieselbe.',
  explanation: {
    detailed: T`In Ruhe wie bei gleichbleibender Geschwindigkeit ist die Summe der Kräfte $0$. Ohne Reibung wirken längs der Rampe nur das Seil und der Hangabtrieb $m\,g\sin\alpha$: In beiden Fällen zieht das Seil genau so stark wie der Hangabtrieb.`,
    short: 'Gleich groß.',
  },
  cards: [CARD.ebene],
})

const EB_PROZENT = single({
  id: 'ph-k-eb-prozent',
  no: 1211,
  level: 2,
  fact: 'grade-percent',
  part: EB,
  title: 'Steigung in Prozent',
  prompt: 'Ein Verkehrsschild zeigt für eine Straße eine Steigung von 12 %. Was bedeutet das?',
  correct: { id: 'r', text: T`Auf $100\,\mathrm{m}$ waagerechter Strecke steigt sie um $12\,\mathrm{m}$; der Winkel ist etwa $6{,}8^\circ$.` },
  wrong: [
    { id: 'f1', text: T`Sie ist um $12^\circ$ gegen die Waagerechte geneigt.`, misconception: 'phys-mis-ebene-prozent-grad', why: { detailed: 'Prozent sind ein Anteil. Ein Anteil wovon?', short: 'Ein Anteil wovon?' } },
    { id: 'f2', text: T`$100\,\%$ wären senkrecht; $12\,\%$ sind also etwa ein Achtel davon, rund $11^\circ$.`, misconception: 'phys-mis-ebene-prozent-senkrecht', why: { detailed: 'Wie hoch steigt eine Straße mit 100 % Steigung auf einem Meter waagerechter Strecke?', short: 'Wie hoch auf einem Meter?' } },
  ],
  hint: 'Steigung in Prozent: Höhe durch waagerechte Strecke.',
  explanation: {
    detailed: T`$p = 12\,\%$ heißt: Höhe durch waagerechte Strecke ist $0{,}12$, also $12\,\mathrm{m}$ auf $100\,\mathrm{m}$. Der Winkel folgt aus $\tan\alpha = 0{,}12$: $\alpha \approx 6{,}8^\circ$. $100\,\%$ wären gleich hoch wie weit, also $45^\circ$.`,
    short: T`$\tan\alpha = 0{,}12$.`,
  },
  cards: [CARD.neigung],
})

const EB_ZWEI_KLOETZE = single({
  id: 'ph-k-eb-zwei-kloetze',
  no: 1212,
  level: 2,
  fact: 'limit-angle-mass',
  part: EB,
  title: 'Zwei Klötze auf dem Brett',
  prompt: 'Auf einem Brett liegen zwei Klötze aus demselben Holz; der eine ist doppelt so schwer wie der andere. Man hebt ein Ende des Bretts langsam an. Was passiert?',
  correct: { id: 'r', text: 'Beide rutschen bei derselben Neigung los; die Masse spielt dafür keine Rolle.' },
  wrong: [
    { id: 'f1', text: 'Der schwerere rutscht zuerst, weil an ihm ein größerer Hangabtrieb zieht.', misconception: 'phys-mis-ebene-schwer-rutscht', why: { detailed: 'Der Hangabtrieb ist größer. Was ist mit der größten Haftreibung, die ihn festhält?', short: 'Und die Haftreibung?' } },
    { id: 'f2', text: 'Der leichtere rutscht zuerst, weil ihn nur eine kleinere Haftreibungskraft festhalten kann.', misconception: 'phys-mis-ebene-leicht-rutscht', why: { detailed: 'Die Haftreibung ist kleiner. Was ist mit dem Hangabtrieb, der an ihm zieht?', short: 'Und der Hangabtrieb?' } },
  ],
  hint: 'Vergleiche Hangabtrieb und größte Haftreibung; wovon hängen beide ab?',
  explanation: {
    detailed: T`Ein Klotz rutscht los, wenn $m\,g\sin\alpha > \mu_\mathrm{H}\,m\,g\cos\alpha$, also wenn $\tan\alpha > \mu_\mathrm{H}$. Die Masse kürzt sich: Beide Klötze rutschen beim selben Grenzwinkel los.`,
    short: 'Gleichzeitig: Die Masse kürzt sich.',
  },
  cards: [CARD.ebeneReibung],
})

const EB_HAFTREIBUNG = single({
  id: 'ph-k-eb-haftreibung',
  no: 1213,
  level: 2,
  fact: 'slope-static-friction',
  part: EB,
  title: 'Haftreibung auf dem Brett',
  prompt: T`Ein Klotz liegt ruhig auf einem Brett mit $20^\circ$ Neigung; die Haftreibungszahl ist $\mu_\mathrm{H} = 0{,}6$. Wie groß ist die Haftreibungskraft auf den Klotz?`,
  correct: { id: 'r', text: T`So groß wie der Hangabtrieb, $m\,g\sin 20^\circ$, weil der Klotz ruht.` },
  wrong: [
    { id: 'f1', text: T`$\mu_\mathrm{H}\,m\,g\cos 20^\circ$, weil die Haftreibung immer so groß ist wie möglich.`, misconception: 'phys-mis-ebene-haft-maximal', why: { detailed: 'Wäre die Haftreibung größer als der Hangabtrieb, in welche Richtung würde der ruhende Klotz dann beschleunigt?', short: 'Wohin würde er dann beschleunigt?' } },
    { id: 'f2', text: T`$\mu_\mathrm{H}\,m\,g$, weil die Normalkraft so groß ist wie die Gewichtskraft.`, misconception: 'phys-mis-normal-gleich-gewicht', why: { detailed: 'Drückt ein Klotz auf einem schrägen Brett genauso stark auf die Unterlage wie auf einem waagerechten Tisch? Und hängt die Haftreibung eines ruhenden Klotzes überhaupt von $\\mu$ ab?', short: 'Drückt er gleich stark auf die Unterlage?' } },
  ],
  hint: 'Der Klotz ruht: Was folgt daraus für die Kräfte längs des Bretts?',
  explanation: {
    detailed: T`Der Klotz ruht, also heben sich die Kräfte längs des Bretts auf: Die Haftreibung ist genau so groß wie der Hangabtrieb, $m\,g\sin 20^\circ$. $\mu_\mathrm{H}\,m\,g\cos 20^\circ$ wäre nur der Höchstwert; er ist hier größer, deshalb haftet der Klotz.`,
    short: 'So groß wie der Hangabtrieb.',
  },
  cards: [CARD.ebeneReibung],
})

const EB_GLATT = single({
  id: 'ph-k-eb-glatt',
  no: 1214,
  level: 2,
  fact: 'smooth-slope-acceleration',
  part: EB,
  title: 'Schwer und leicht auf der glatten Rampe',
  prompt: 'Ein schwerer und ein leichter Wagen rollen reibungsfrei dieselbe Rampe hinab. Wie hängen ihre Beschleunigungen zusammen?',
  correct: { id: 'r', text: T`Sie sind gleich, $a = g\sin\alpha$; die Masse kürzt sich.` },
  wrong: [
    { id: 'f1', text: 'Der schwerere beschleunigt stärker, weil an ihm ein größerer Hangabtrieb zieht.', misconception: 'phys-mis-ebene-glatt-masse', why: { detailed: 'Am schwereren zieht mehr. Muss diese Kraft auch mehr Masse beschleunigen?', short: 'Mehr Kraft, aber auch mehr Masse?' } },
    { id: 'f2', text: T`Beide beschleunigen mit $g$, wie beim freien Fall.`, misconception: 'phys-mis-ebene-a-g', why: { detailed: 'Trägt die Rampe einen Teil der Gewichtskraft, oder fallen die Wagen frei?', short: 'Fallen sie frei?' } },
  ],
  hint: 'Stelle das 2. Axiom längs der Rampe auf.',
  explanation: {
    detailed: T`Längs der Rampe wirkt nur der Hangabtrieb: $m\,a = m\,g\sin\alpha$, also $a = g\sin\alpha$. Die Masse kürzt sich; die Beschleunigung ist kleiner als $g$, weil die Rampe einen Teil der Gewichtskraft trägt.`,
    short: T`Gleich: $a = g\sin\alpha$.`,
  },
  cards: [CARD.ebene],
})

const EB_HINAUFGLEITEN = single({
  id: 'ph-k-eb-hinaufgleiten',
  no: 1311,
  level: 3,
  fact: 'friction-direction-uphill',
  part: EB,
  title: 'Reibung beim Hinaufgleiten',
  prompt: 'Ein Klotz wird angestoßen und gleitet eine raue Rampe hinauf. Wohin zeigt die Reibungskraft, solange er hinaufgleitet?',
  correct: { id: 'r', text: 'Die Rampe hinab, gegen die Bewegung.' },
  wrong: [
    { id: 'f1', text: 'Die Rampe hinauf, wie immer auf einer schiefen Ebene.', misconception: 'phys-mis-ebene-reibung-hinauf', why: { detailed: 'Wogegen wirkt Gleitreibung: gegen den Hangabtrieb oder gegen die Bewegung?', short: 'Wogegen wirkt Gleitreibung?' } },
    { id: 'f2', text: 'Es wirkt keine Reibung, solange er hinaufgleitet; sie kommt erst beim Zurückrutschen.', misconception: 'phys-mis-ebene-keine-reibung-hinauf', why: { detailed: 'Reibt ein Klotz nur in eine Richtung über eine raue Fläche?', short: 'Reibt er nur in eine Richtung?' } },
  ],
  hint: 'Gleitreibung wirkt gegen die Bewegung relativ zur Unterlage.',
  explanation: {
    detailed: T`Gleitreibung wirkt immer gegen die Bewegung. Beim Hinaufgleiten zeigt sie hinab, in dieselbe Richtung wie der Hangabtrieb; beide bremsen: $|a| = g\,(\sin\alpha + \mu_\mathrm{G}\cos\alpha)$.`,
    short: 'Hinab, gegen die Bewegung.',
  },
  cards: [CARD.zusatz],
})

const EB_HOEHE = multiAt(3)({
  id: 'ph-k-eb-hoehe',
  no: 1312,
  fact: 'smooth-slope-height',
  part: EB,
  title: 'Flache oder steile Rampe hinauf',
  prompt: 'Ein Wagen rollt reibungsfrei mit derselben Anfangsgeschwindigkeit einmal eine flache und einmal eine steile Rampe hinauf, jeweils bis er umkehrt. Was stimmt?',
  correct: ['Er kommt auf beiden Rampen gleich hoch.', 'Auf der flachen Rampe legt er den längeren Weg zurück.', 'Auf der steilen Rampe wird er stärker gebremst.'],
  wrong: [
    { id: 'f1', text: 'Auf der flachen Rampe kommt er höher, weil ihn dort eine kleinere Kraft bremst.', misconception: 'phys-mis-ebene-hoehe-flach', why: { detailed: 'Er wird schwächer gebremst, aber wie lang ist dort der Weg bis zu einer bestimmten Höhe?', short: 'Und wie lang ist dort der Weg?' } },
    { id: 'f2', text: 'Auf der steilen Rampe kommt er höher, weil sein Weg dort kürzer ist.', misconception: 'phys-mis-ebene-hoehe-steil', why: { detailed: 'Der Weg ist kürzer, aber wie stark wird er auf der steilen Rampe gebremst?', short: 'Und wie stark wird er gebremst?' } },
  ],
  hint: T`Strecke längs der Rampe $s = \frac{v_0^2}{2\,g\sin\alpha}$; die Höhe ist $s\sin\alpha$.`,
  explanation: {
    detailed: T`Längs der Rampe bremst der Hangabtrieb mit $g\sin\alpha$, die Strecke bis zum Umkehren ist $s = \frac{v_0^2}{2\,g\sin\alpha}$: auf der flachen Rampe länger. Die Höhe ist $h = s\sin\alpha = \frac{v_0^2}{2\,g}$, auf beiden gleich.`,
    short: 'Gleich hoch, verschieden weit.',
  },
  cards: [CARD.zusatz],
})

const EB_WAAGERECHT = single({
  id: 'ph-k-eb-waagerecht',
  no: 1313,
  level: 3,
  fact: 'horizontal-hold-normal',
  part: EB,
  title: 'Waagerecht gehalten',
  prompt: T`Ein Klotz auf einer glatten schiefen Ebene wird von einer waagerechten Kraft festgehalten. Wie groß ist die Normalkraft, verglichen mit $m\,g\cos\alpha$?`,
  correct: { id: 'r', text: 'Größer, weil die waagerechte Kraft den Klotz zusätzlich gegen die Ebene drückt.' },
  wrong: [
    { id: 'f1', text: T`Genau $m\,g\cos\alpha$, weil die Normalkraft nur von der Gewichtskraft abhängt.`, misconception: 'phys-mis-ebene-normal-nur-gewicht', why: { detailed: 'Hat die waagerechte Kraft einen Teil senkrecht zur Ebene?', short: 'Hat sie einen Teil quer zur Ebene?' } },
    { id: 'f2', text: 'Kleiner, weil die waagerechte Kraft einen Teil der Last übernimmt.', misconception: 'phys-mis-ebene-kraft-entlastet', why: { detailed: 'Zerlege die waagerechte Kraft: Zeigt ihr Teil senkrecht zur Ebene zur Ebene hin oder von ihr weg?', short: 'Zur Ebene hin oder weg?' } },
  ],
  hint: 'Zerlege auch die waagerechte Kraft längs der Ebene und senkrecht dazu.',
  explanation: {
    detailed: T`Die waagerechte Kraft $F$ hat einen Teil $F\sin\alpha$ senkrecht zur Ebene, und der drückt zur Ebene hin. Die Normalkraft hält beidem das Gleichgewicht: $F_\mathrm{N} = m\,g\cos\alpha + F\sin\alpha = \frac{m\,g}{\cos\alpha}$, mehr als $m\,g\cos\alpha$ und sogar mehr als $m\,g$.`,
    short: 'Größer.',
  },
  cards: [CARD.zusatz],
})

const QUESTIONS: readonly Question[] = [FK_INHALT, FK_BUCH, FK_BALL, FK_RAMPE, FK_ZIEHEN, FK_LKW, FK_WAAGE, AX_TRAEGHEIT, AX_ZUORDNEN, AX_BALL, AX_PFERD, AX_AUTO, AX_INERTIAL, AX_STOSS, AX_FREIFALL, GG_NEWTON, GG_KONSTANT, GG_AUSSAGEN, GG_BELADEN, GG_GLEICHFOERMIG, GG_KISTE, GG_AUSROLLEN, GG_HOECHST, GR_MOND, GR_AUSSAGEN, GR_APFEL, GR_ISS, GR_WAAGEN, GR_ABSTAND, GR_HOEHE, GR_FALLEN, ZR_SPANNE, ZR_PARALLELOGRAMM, ZR_SCHLITTEN, ZR_WINKEL, ZR_AMPEL, ZR_KNOTEN, ZR_GERADE, ZR_ROLLE, RO_ROLLE, RO_SEILKRAFT, RO_GLEICH, RO_KLEINER_G, RO_TISCHMASSE, RO_KUPPLUNG, RO_GLEICHE_MASSEN, RO_REIBUNG_KETTE, FE_HOOKE, FE_KENNLINIE, FE_PARALLEL, FE_ATOME, FE_REIHE, FE_ENDEN, FE_GUELTIG, FE_PROGRESSIV, FE_HAELFTE, FE_ROLLEN, EB_STEILER, EB_HANGABTRIEB, EB_FESTHALTEN, EB_PROZENT, EB_ZWEI_KLOETZE, EB_HAFTREIBUNG, EB_GLATT, EB_HINAUFGLEITEN, EB_HOEHE, EB_WAAGERECHT, ...REIBUNG_QUESTIONS, ...AUFZUG_QUESTIONS, ...KREIS_QUESTIONS]

export const KRAEFTE_BANK: QuestionBank = { course: 'phys-kraefte', questions: QUESTIONS, retired: [] }
