import type { MultiChoice, Question, QuestionLevel, SingleChoice } from '../../quiz/types.ts'

// Wissensfragen zum Baustein „Kreisbewegung“ der Tätigkeit „Kräfte“ (M10 Schritt 3d-2, Id „kreis“, Nummern ab 1141: Tausender 1,
// Hunderter = Stufe). In eigenen Worten nach docs/PHYSIK.md („Kräfte“: Zentripetal- und Zentrifugalkraft, Körper auf einer
// Drehscheibe; Wissensfrage „Ist das eine Beschleunigung?“): gleichförmige Kreisbewegung ist beschleunigt, ohne Kraft zur Mitte geht
// es tangential weiter, die Zentripetalkraft ist keine zusätzliche Kraft, die Zentrifugalkraft gibt es nur mitbewegt und sie ist keine
// Gegenkraft, Geschwindigkeit im Quadrat, Masse kürzt sich, gleiche Drehzahl heißt außen mehr Kraft. Die Fragen stehen in KRAEFTE_BANK
// (kraefte.ts). Nummern nie neu vergeben.

const T = String.raw

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })
const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })

const KR = 'kreis'
const CARD = {
  zentripetal: 'phys-zentripetalkraft',
  umlauf: 'phys-kreis-umlauf',
  zentrifugal: 'phys-zentrifugalkraft',
  kurve: 'phys-kurvenfahrt',
} as const

// ---------------------------------------------------------------- Grundlagen

const KR_GLEICH = single({
  id: 'ph-k-kr-gleich',
  no: 1141,
  level: 1,
  fact: 'circle-is-accelerated',
  part: KR,
  title: 'Gleiches Tempo im Kreisverkehr',
  prompt: 'Ein Auto fährt mit gleichbleibendem Tempo durch einen Kreisverkehr. Wird es dabei beschleunigt?',
  correct: { id: 'r', text: 'Ja, zur Mitte hin: Die Richtung seiner Geschwindigkeit ändert sich ständig.' },
  wrong: [
    { id: 'f1', text: 'Nein, denn bei gleichem Tempo gibt es keine Beschleunigung.', misconception: 'phys-mis-kreis-unbeschleunigt', why: { detailed: 'Ist die Geschwindigkeit nur ein Tempo, oder hat sie auch eine Richtung? Und bleibt diese Richtung im Kreisverkehr gleich?', short: 'Bleibt die Richtung gleich?' } },
    { id: 'f2', text: 'Ja, nach vorn: Der Motor muss es ständig weiter antreiben.', misconception: 'phys-mis-bewegung-braucht-kraft', why: { detailed: 'Ändert sich das Tempo längs der Bahn? Wohin müsste eine Beschleunigung zeigen, die nur die Richtung ändert?', short: 'Ändert sich das Tempo?' } },
  ],
  hint: 'Beschleunigung ist jede Änderung der Geschwindigkeit, nach Betrag oder Richtung.',
  explanation: {
    detailed: T`Die Geschwindigkeit ist ein Vektor. Ihr Betrag bleibt gleich, ihre Richtung dreht sich ständig zur Mitte hin. Diese Änderung ist die Zentripetalbeschleunigung $a_r = \frac{v^2}{r}$; sie zeigt zur Mitte.`,
    short: 'Ja, zur Mitte hin.',
  },
  cards: [CARD.zentripetal],
})

const KR_SCHNUR = single({
  id: 'ph-k-kr-schnur',
  no: 1142,
  level: 1,
  fact: 'circle-string-breaks',
  part: KR,
  title: 'Die Schnur reißt',
  prompt: 'Eine Kugel kreist an einer Schnur auf einem glatten Tisch. Plötzlich reißt die Schnur. Wie bewegt sich die Kugel von oben gesehen weiter?',
  correct: { id: 'r', text: 'Geradeaus in die Richtung, in die sie gerade lief: tangential zum Kreis.' },
  wrong: [
    { id: 'f1', text: 'Von der Mitte weg nach außen, in Richtung der gerissenen Schnur.', misconception: 'phys-mis-kreis-fliegt-aussen', why: { detailed: 'In welche Richtung zeigte die Geschwindigkeit der Kugel, kurz bevor die Schnur riss? Welche Kraft sollte sie danach noch umlenken?', short: 'Wohin zeigte ihre Geschwindigkeit?' } },
    { id: 'f2', text: 'Durch ihren Schwung noch eine Weile auf dem Kreis, dann geradeaus.', misconception: 'phys-mis-kreis-schwung', why: { detailed: 'Was braucht ein Körper, um eine Kurve zu fahren? Gibt es diese Kraft nach dem Reißen noch?', short: 'Was braucht eine Kurve?' } },
  ],
  hint: 'Nach dem Reißen wirkt waagerecht keine Kraft mehr: Denk an das 1. Axiom.',
  explanation: {
    detailed: 'Ohne Kraft zur Mitte behält die Kugel ihre Geschwindigkeit nach Betrag und Richtung. Die Geschwindigkeit zeigt in jedem Moment längs der Bahn, also tangential: In diese Richtung läuft sie geradeaus weiter.',
    short: 'Tangential geradeaus weiter.',
  },
  cards: [CARD.zentripetal],
})

const KR_KRAEFTE = multiAt(1)({
  id: 'ph-k-kr-kraefte',
  no: 1143,
  fact: 'circle-car-forces',
  part: KR,
  title: 'Kräfte auf ein Auto in der Kurve',
  prompt: 'Ein Auto fährt auf ebener Straße gleichmäßig durch eine Kurve. Welche Aussagen stimmen, von der Straße aus betrachtet?',
  correct: ['Die Haftreibung zwischen Reifen und Straße zeigt zur Kurvenmitte.', 'Gewichtskraft und Normalkraft heben sich auf.', 'Die Haftreibung ist hier die Zentripetalkraft.'],
  wrong: [
    { id: 'f1', text: 'Eine Zentrifugalkraft zieht das Auto nach außen.', misconception: 'phys-mis-kreis-zentrifugal-echt', why: { detailed: 'Welcher andere Körper sollte das Auto nach außen ziehen? Von der Straße aus betrachtet zählen nur Kräfte, die andere Körper ausüben.', short: 'Wer sollte es nach außen ziehen?' } },
    { id: 'f2', text: 'Neben der Haftreibung wirkt zusätzlich die Zentripetalkraft.', misconception: 'phys-mis-kreis-zusatzkraft', why: { detailed: 'Welcher Körper übt diese zusätzliche Kraft aus? Ist „Zentripetalkraft“ eine eigene Kraft oder ein Name für die Kraft zur Mitte?', short: 'Wer übt sie aus?' } },
  ],
  hint: 'Freikörperbild von außen: nur Kräfte, die andere Körper auf das Auto ausüben.',
  explanation: {
    detailed: T`Senkrecht heben sich Gewichtskraft und Normalkraft auf. Waagerecht wirkt nur die Haftreibung, zur Kurvenmitte; sie liefert die Zentripetalkraft $m\,\frac{v^2}{r}$. Eine Zentrifugalkraft gibt es nur im mitbewegten System.`,
    short: 'Haftreibung zur Mitte ist die Zentripetalkraft.',
  },
  cards: [CARD.zentripetal],
})

const KR_LINEAR = single({
  id: 'ph-k-kr-linear',
  no: 1144,
  level: 1,
  fact: 'circle-speed-squared',
  part: KR,
  title: 'Doppelt so schnell durch die Kurve',
  prompt: 'Ein Auto fährt mit doppelter Geschwindigkeit durch dieselbe Kurve. Wie viel Kraft zur Mitte braucht es dann?',
  correct: { id: 'r', text: 'Viermal so viel: Die Geschwindigkeit geht im Quadrat ein.' },
  wrong: [
    { id: 'f1', text: 'Doppelt so viel: Kraft und Geschwindigkeit wachsen gleich.', misconception: 'phys-mis-kreis-linear', why: { detailed: 'Mit welcher Hochzahl steht die Geschwindigkeit in der Formel für die Zentripetalkraft?', short: 'Mit welcher Hochzahl steht $v$ da?' } },
    { id: 'f2', text: 'Gleich viel: Es ist ja dieselbe Kurve mit demselben Radius.', misconception: 'phys-mis-kreis-nur-radius', why: { detailed: 'Hängt die nötige Kraft zur Mitte nur vom Radius ab? Was spürt man, wenn man schneller durch eine Kurve fährt?', short: 'Nur vom Radius?' } },
  ],
  hint: T`Zentripetalkraft $m\,\frac{v^2}{r}$.`,
  explanation: {
    detailed: T`In $m\,\frac{v^2}{r}$ steht $v$ im Quadrat: Doppelte Geschwindigkeit gibt $2^2 = 4$-mal so viel Kraft zur Mitte. Darum reicht die Haftreibung bei zu schneller Fahrt plötzlich nicht mehr.`,
    short: 'Viermal so viel.',
  },
  cards: [CARD.zentripetal],
})

// ---------------------------------------------------------------- Vertiefung

const KR_GEGENKRAFT = single({
  id: 'ph-k-kr-gegenkraft',
  no: 1241,
  level: 2,
  fact: 'centrifugal-not-reaction',
  part: KR,
  title: 'Was ist die Zentrifugalkraft?',
  prompt: 'Im Karussell betrachtet wirken auf ein Kind die Kraft des Haltegriffs zur Mitte und die Zentrifugalkraft nach außen. Was stimmt über die Zentrifugalkraft?',
  correct: { id: 'r', text: 'Sie ist eine Trägheitskraft und tritt nur mitbewegt betrachtet auf.' },
  wrong: [
    { id: 'f1', text: 'Sie ist die Gegenkraft zur Kraft des Haltegriffs nach dem 3. Axiom.', misconception: 'phys-mis-kreis-gegenkraft', why: { detailed: 'Auf welchen Körper wirkt die Zentrifugalkraft, und auf welchen wirkt die Gegenkraft nach dem 3. Axiom immer?', short: 'Auf welche Körper wirken sie?' } },
    { id: 'f2', text: 'Sie wirkt genauso vom Boden neben dem Karussell aus betrachtet.', misconception: 'phys-mis-kreis-zentrifugal-echt', why: { detailed: 'Welcher andere Körper sollte das Kind nach außen ziehen? Was sieht man vom Boden aus, wenn das Kind loslässt?', short: 'Wer sollte es nach außen ziehen?' } },
  ],
  hint: 'Kraft und Gegenkraft nach dem 3. Axiom greifen an zwei verschiedenen Körpern an.',
  explanation: {
    detailed: 'Die Zentrifugalkraft greift am Kind an, wie die Kraft des Haltegriffs; die Gegenkraft nach dem 3. Axiom wirkt dagegen auf den Haltegriff. Es gibt sie nur im mitbewegten, beschleunigten System, als Trägheitskraft. Vom Boden aus betrachtet zieht nur der Haltegriff das Kind zur Mitte.',
    short: 'Eine Trägheitskraft, nur mitbewegt.',
  },
  cards: [CARD.zentrifugal],
})

const KR_MASSE = single({
  id: 'ph-k-kr-masse',
  no: 1242,
  level: 2,
  fact: 'curve-mass-cancels',
  part: KR,
  title: 'Leer oder beladen durch die Kurve',
  prompt: 'Ein leeres und ein voll beladenes Auto mit gleichen Reifen fahren durch dieselbe Kurve. Welches darf schneller fahren, ohne zu rutschen?',
  correct: { id: 'r', text: 'Beide gleich schnell: Die Masse kürzt sich heraus.' },
  wrong: [
    { id: 'f1', text: 'Das leere: Das beladene ist träger und rutscht früher.', misconception: 'phys-mis-kreis-masse', why: { detailed: 'Braucht das beladene Auto nur mehr Kraft zur Mitte, oder bekommt es auch mehr Haftreibung? In welchem Verhältnis?', short: 'Wächst auch die Haftreibung?' } },
    { id: 'f2', text: 'Das beladene: Es drückt fester auf die Straße.', misconception: 'phys-mis-kreis-masse', why: { detailed: 'Es drückt fester auf, aber braucht es nicht auch mehr Kraft zur Mitte? Vergleiche beide Kräfte.', short: 'Braucht es nicht auch mehr Kraft?' } },
  ],
  hint: T`Setze die nötige Kraft zur Mitte gleich der größten Haftreibung $\mu_\mathrm{H}\,m\,g$.`,
  explanation: {
    detailed: T`Aus $m\,\frac{v^2}{r} = \mu_\mathrm{H}\,m\,g$ kürzt sich die Masse: $v_\mathrm{max} = \sqrt{\mu_\mathrm{H}\,g\,r}$. Mehr Masse braucht mehr Kraft zur Mitte, drückt aber genauso viel fester auf die Straße.`,
    short: 'Gleich schnell.',
  },
  cards: [CARD.kurve],
})

const KR_SCHEIBE = single({
  id: 'ph-k-kr-scheibe',
  no: 1243,
  level: 2,
  fact: 'turntable-outer-slips',
  part: KR,
  title: 'Zwei Münzen auf der Drehscheibe',
  prompt: 'Auf einer Drehscheibe liegen zwei gleiche Münzen, eine nahe der Achse, eine am Rand. Die Scheibe dreht sich immer schneller. Welche Münze rutscht zuerst?',
  correct: { id: 'r', text: 'Die am Rand: Dort braucht sie bei gleicher Drehzahl mehr Kraft zur Mitte.' },
  wrong: [
    { id: 'f1', text: 'Die innere: Dort ist der Kreis enger, die Kurve also schärfer.', misconception: 'phys-mis-kreis-scheibe-innen', why: { detailed: 'Sind beide Münzen gleich schnell? Wie weit kommt jede in einer Umdrehung der Scheibe?', short: 'Sind beide gleich schnell?' } },
    { id: 'f2', text: 'Beide zugleich: Sie drehen sich ja gleich oft pro Sekunde.', misconception: 'phys-mis-kreis-gleich-schnell', why: { detailed: 'Gleich viele Umdrehungen, aber gleich lange Wege? Welche der beiden braucht mehr Kraft zur Mitte?', short: 'Gleich lange Wege?' } },
  ],
  hint: T`Gleiche Drehzahl heißt $v = 2\pi\,r\,n$: außen schneller.`,
  explanation: {
    detailed: T`Mit $v = 2\pi\,r\,n$ wird die nötige Kraft $m\,\frac{v^2}{r} = m\,(2\pi\,n)^2\,r$: Bei gleicher Drehzahl wächst sie mit dem Abstand von der Achse. Die größte Haftreibung ist für beide gleich, also reicht sie außen zuerst nicht mehr.`,
    short: 'Die am Rand.',
  },
  cards: [CARD.kurve],
})

const KR_KARUSSELL = multiAt(2)({
  id: 'ph-k-kr-karussell',
  no: 1244,
  fact: 'carousel-rim-faster',
  part: KR,
  title: 'Zwei Kinder auf dem Karussell',
  prompt: 'Zwei gleich schwere Kinder sitzen auf einem Karussell, eines am Rand, eines nahe der Achse. Welche Aussagen stimmen?',
  correct: ['Beide brauchen für eine Runde gleich lange.', 'Das Kind am Rand ist schneller.', 'Das Kind am Rand muss sich mit mehr Kraft festhalten.'],
  wrong: [
    { id: 'f1', text: 'Am Rand braucht man weniger Kraft, weil der Kreis dort flacher ist.', misconception: 'phys-mis-kreis-rand-weniger', why: { detailed: 'Weniger Kraft bei größerem Kreis gilt nur bei gleicher Geschwindigkeit. Sind beide Kinder gleich schnell?', short: 'Sind beide gleich schnell?' } },
    { id: 'f2', text: 'Beide sind gleich schnell, weil sich das Karussell als Ganzes dreht.', misconception: 'phys-mis-kreis-gleich-schnell', why: { detailed: 'Welches Kind legt in einer Runde den längeren Weg zurück, wenn beide gleich lange brauchen?', short: 'Wer hat den längeren Weg?' } },
  ],
  hint: T`Gleiche Umlaufzeit $T$: $v = \frac{2\pi\,r}{T}$.`,
  explanation: {
    detailed: T`Beide haben dieselbe Umlaufzeit $T$. Am Rand ist der Weg $2\pi\,r$ länger, also ist das Kind schneller. Mit $v = \frac{2\pi\,r}{T}$ wird die nötige Kraft $m\,\frac{4\pi^2\,r}{T^2}$: Sie wächst mit dem Abstand von der Achse.`,
    short: 'Gleiche Runde, außen schneller, mehr Kraft.',
  },
  cards: [CARD.umlauf],
})

// ---------------------------------------------------------------- Klausurniveau

const KR_SICHTEN = multiAt(3)({
  id: 'ph-k-kr-sichten',
  no: 1341,
  fact: 'centrifuge-two-frames',
  part: KR,
  title: 'Zentrifuge aus zwei Sichten',
  prompt: 'Eine Astronautin trainiert in einer Zentrifuge, die sich gleichmäßig dreht. Welche Aussagen stimmen?',
  correct: [
    'Von außen: Die Lehne drückt sie zur Mitte, die einzige waagerechte Kraft.',
    'Mitbewegt: Die Zentrifugalkraft nach außen hält der Kraft der Lehne das Gleichgewicht.',
    'Beide Sichten ergeben dieselbe Kraft der Lehne.',
  ],
  wrong: [
    { id: 'f1', text: 'Von außen: Lehne und Zentrifugalkraft wirken, ihre Summe ist Masse mal Zentripetalbeschleunigung.', misconception: 'phys-mis-kreis-zentrifugal-echt', why: { detailed: 'Gehört die Zentrifugalkraft in die Sicht von außen? Welcher Körper sollte sie dort ausüben?', short: 'Gehört sie nach außen?' } },
    { id: 'f2', text: 'Von außen: Neben der Kraft der Lehne wirkt noch die Zentripetalkraft.', misconception: 'phys-mis-kreis-zusatzkraft', why: { detailed: 'Welcher Körper übt diese zweite Kraft aus? Ist die Kraft der Lehne nicht selbst schon die Kraft zur Mitte?', short: 'Wer übt sie aus?' } },
  ],
  hint: 'Entscheide dich je Aussage für eine Sicht: von außen ohne Trägheitskraft, mitbewegt mit ihr.',
  explanation: {
    detailed: T`Von außen wirkt waagerecht nur die Lehne; sie liefert die Zentripetalkraft $m\,\frac{v^2}{r}$. Mitbewegt ruht die Astronautin; die Zentrifugalkraft $m\,\frac{v^2}{r}$ nach außen kommt dazu, die Summe ist $0$. Beide Wege ergeben dieselbe Kraft der Lehne.`,
    short: 'Eine Sicht wählen; beide geben dasselbe.',
  },
  cards: [CARD.zentrifugal],
})

const KR_RUNDTISCH = single({
  id: 'ph-k-kr-rundtisch',
  no: 1342,
  level: 3,
  fact: 'same-rpm-double-radius',
  part: KR,
  title: 'Weiter außen auf dem Rundtisch',
  prompt: 'Ein Werkstück wird auf einem Rundtisch doppelt so weit von der Achse entfernt festgespannt, die Drehzahl bleibt gleich. Wie viel Kraft zur Mitte braucht es dann?',
  correct: { id: 'r', text: 'Doppelt so viel: Bei gleicher Drehzahl wächst sie mit dem Radius.' },
  wrong: [
    { id: 'f1', text: 'Halb so viel: Der Radius steht im Nenner der Zentripetalkraft.', misconception: 'phys-mis-kreis-rand-weniger', why: { detailed: 'Bleibt die Geschwindigkeit gleich, wenn das Werkstück weiter außen bei gleicher Drehzahl kreist?', short: 'Bleibt $v$ gleich?' } },
    { id: 'f2', text: 'Gleich viel: Die Drehzahl ist ja dieselbe geblieben.', misconception: 'phys-mis-kreis-gleich-schnell', why: { detailed: 'Bleibt bei gleicher Drehzahl auch die Geschwindigkeit gleich, wenn das Werkstück weiter außen kreist?', short: 'Bleibt die Geschwindigkeit gleich?' } },
  ],
  hint: T`Setze $v = 2\pi\,r\,n$ ein und kürze.`,
  explanation: {
    detailed: T`Mit $v = 2\pi\,r\,n$ wird $m\,\frac{v^2}{r} = m\,(2\pi\,n)^2\,r$: Bei gleicher Drehzahl ist die Kraft proportional zum Radius, doppelter Abstand gibt doppelte Kraft.`,
    short: 'Doppelt so viel.',
  },
  cards: [CARD.umlauf],
})

const KR_GLATTEIS = single({
  id: 'ph-k-kr-glatteis',
  no: 1343,
  level: 3,
  fact: 'skid-tangential',
  part: KR,
  title: 'Zu schnell auf Glatteis',
  prompt: 'Ein Auto ist für eine Kurve auf Glatteis zu schnell, die Reifen haften nicht mehr. Wie bewegt es sich von oben gesehen?',
  correct: { id: 'r', text: 'Es rutscht ungefähr tangential weiter, auf einer viel flacheren Bahn als die Kurve.' },
  wrong: [
    { id: 'f1', text: 'Es wird quer zur Fahrtrichtung von der Kurvenmitte weg nach außen geschleudert.', misconception: 'phys-mis-kreis-fliegt-aussen', why: { detailed: 'Welche Kraft sollte das Auto quer zur Fahrt nach außen schieben? In welche Richtung zeigt seine Geschwindigkeit im Moment des Rutschens?', short: 'Welche Kraft sollte es nach außen schieben?' } },
    { id: 'f2', text: 'Es folgt durch seinen Schwung weiter der Kurve, nur etwas langsamer als vorher.', misconception: 'phys-mis-kreis-schwung', why: { detailed: 'Was hält ein Auto in der Kurve? Ist diese Kraft noch groß genug, wenn die Reifen rutschen?', short: 'Was hält es in der Kurve?' } },
  ],
  hint: 'Ohne genug Kraft zur Mitte bleibt die Richtung der Geschwindigkeit fast erhalten.',
  explanation: {
    detailed: 'Die Gleitreibung auf Glatteis ist viel kleiner als die nötige Kraft zur Mitte. Das Auto behält darum fast seine Richtung und verlässt die Kurve tangential; von außen schleudert es nichts nach außen. Mitbewegt fühlt es sich an, als würde man nach außen gedrückt.',
    short: 'Ungefähr tangential weiter.',
  },
  cards: [CARD.kurve],
})

const KR_WEITE = single({
  id: 'ph-k-kr-weite',
  no: 1344,
  level: 3,
  fact: 'vmax-sqrt-radius',
  part: KR,
  title: 'Doppelt so weite Kurve',
  prompt: 'Kurve B hat den doppelten Radius von Kurve A, die Straße ist dieselbe. Wie viel schneller darf man höchstens durch Kurve B fahren als durch Kurve A?',
  correct: { id: 'r', text: T`Etwa $1{,}4$-mal so schnell: $v_\mathrm{max}$ wächst mit der Wurzel aus $r$.` },
  wrong: [
    { id: 'f1', text: T`Doppelt so schnell: $v_\mathrm{max}$ wächst wie der Radius selbst.`, misconception: 'phys-mis-kreis-radius', why: { detailed: 'Wie steht der Radius in der Formel für die größte Geschwindigkeit, einfach oder unter einer Wurzel?', short: 'Steht $r$ unter einer Wurzel?' } },
    { id: 'f2', text: T`Viermal so schnell: Der Radius geht dabei im Quadrat ein.`, misconception: 'phys-mis-kreis-radius', why: { detailed: 'Steht der Radius in der Formel für die größte Geschwindigkeit im Quadrat oder unter einer Wurzel?', short: 'Quadrat oder Wurzel?' } },
  ],
  hint: T`$v_\mathrm{max} = \sqrt{\mu_\mathrm{H}\,g\,r}$.`,
  explanation: {
    detailed: T`Aus $v_\mathrm{max} = \sqrt{\mu_\mathrm{H}\,g\,r}$ folgt: Doppelter Radius gibt $\sqrt{2} \approx 1{,}41$-mal so viel Geschwindigkeit. Die Geschwindigkeit steht in der nötigen Kraft im Quadrat, darum zählt nur die Wurzel des Radius.`,
    short: T`$\sqrt{2} \approx 1{,}4$-mal so schnell.`,
  },
  cards: [CARD.kurve],
})

export const KREIS_QUESTIONS: readonly Question[] = [KR_GLEICH, KR_SCHNUR, KR_KRAEFTE, KR_LINEAR, KR_GEGENKRAFT, KR_MASSE, KR_SCHEIBE, KR_KARUSSELL, KR_SICHTEN, KR_RUNDTISCH, KR_GLATTEIS, KR_WEITE]
