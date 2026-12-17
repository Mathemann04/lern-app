import type { MultiChoice, Question, QuestionBank, QuestionLevel, SingleChoice } from '../../quiz/types.ts'
import { SEKANTE_QUESTIONS } from './sekante.ts'

// Wissensfragen der Tätigkeit „Diagramme“ (M10 Schritt 4a), seit Schritt 4a-1 Baustein „Steigung und Fläche“ (Id „steigung-flaeche“,
// Nummern Stufe · 100 + 1 bis 4). In eigenen Worten nach docs/PHYSIK.md („Bewegungen geradeaus“): Steigung im x-t-Diagramm ist v, im
// v-t-Diagramm a; Fläche unter v(t) ist die Verschiebung, unter a(t) die Änderung der Geschwindigkeit; fallend im x-t-Diagramm heißt
// zurück; unter der Zeitachse negativ; Weg und Verschiebung; Kästchen mit Einheiten. Seit 4a-2 „Sekante und Tangente“ (Id
// „sekante-tangente“, Nummern Stufe · 100 + 11 bis 14, in sekante.ts). Nummern nie neu vergeben, gelöschte kommen in retired.

const T = String.raw

type MultiSpec = Omit<MultiChoice, 'kind' | 'level' | 'correct'> & { correct: readonly string[] }
const multiAt =
  (level: QuestionLevel) =>
  (spec: MultiSpec): MultiChoice => ({ ...spec, kind: 'multi', level, correct: spec.correct.map((text, i) => ({ id: `r${i + 1}`, text })) })
const single = (q: Omit<SingleChoice, 'kind'>): SingleChoice => ({ ...q, kind: 'single' })

const PART = 'steigung-flaeche'
const CARD = {
  steigung: 'phys-dia-steigung',
  flaeche: 'phys-dia-flaeche',
  weg: 'phys-dia-verschiebung-weg',
  weiter: 'phys-dia-weiter',
} as const

// ---------------------------------------------------------------- Grundlagen

const XT_STEIGUNG = single({
  id: 'ph-d-xt-steigung',
  no: 101,
  level: 1,
  fact: 'xt-slope-is-v',
  part: PART,
  title: T`Steigung im $x$-$t$-Diagramm`,
  prompt: T`Was gibt im $x$-$t$-Diagramm die Steigung der Kurve an?`,
  correct: { id: 'r', text: 'Die Geschwindigkeit des Körpers in diesem Moment.' },
  wrong: [
    { id: 'f1', text: 'Die Beschleunigung des Körpers in diesem Moment.', misconception: 'phys-mis-dia-steigung-xt-a', why: { detailed: T`Was ändert sich im $x$-$t$-Diagramm mit der Zeit? Welche Größe ist „Änderung des Orts durch Zeitspanne“?`, short: 'Was ändert sich hier mit der Zeit?' } },
    { id: 'f2', text: 'Wie steil der Weg ist, den der Körper hinauffährt.', misconception: 'phys-mis-dia-xt-bahn', why: { detailed: 'Was ist an der waagerechten Achse aufgetragen: eine Strecke in der Landschaft oder die Zeit?', short: 'Was steht an der waagerechten Achse?' } },
  ],
  hint: 'Steigung heißt: Änderung an der senkrechten Achse geteilt durch die Zeitspanne.',
  explanation: {
    detailed: T`Die Steigung ist $\frac{\Delta x}{\Delta t}$: Änderung des Orts durch die Zeitspanne, also die Geschwindigkeit $v$. Bei einer Geraden ist sie überall gleich, bei einer Kurve liest man sie an der Tangente ab.`,
    short: 'Die Geschwindigkeit.',
  },
  cards: [CARD.steigung],
})

const VT_WAAGERECHT = single({
  id: 'ph-d-vt-waagerecht',
  no: 102,
  level: 1,
  fact: 'vt-flat-constant-v',
  part: PART,
  title: T`Waagerecht im $v$-$t$-Diagramm`,
  prompt: T`Im $v$-$t$-Diagramm verläuft die Kurve eine Zeit lang waagerecht, oberhalb der Zeitachse. Was macht der Körper in dieser Zeit?`,
  correct: { id: 'r', text: 'Er bewegt sich mit gleichbleibender Geschwindigkeit.' },
  wrong: [
    { id: 'f1', text: 'Er steht still, weil sich die Kurve nicht ändert.', misconception: 'phys-mis-dia-waagerecht-steht', why: { detailed: T`Welche Größe steht an der senkrechten Achse? Welchen Wert hat sie, solange die Kurve über der Zeitachse liegt?`, short: T`Welchen Wert hat $v$ dort?` } },
    { id: 'f2', text: 'Er ist langsamer als dort, wo die Kurve steiler verläuft.', misconception: 'phys-mis-dia-steil-schnell', why: { detailed: T`Woran liest man im $v$-$t$-Diagramm ab, wie schnell der Körper ist: an der Höhe oder an der Steigung?`, short: 'Höhe oder Steigung?' } },
  ],
  hint: T`Die Höhe der Kurve ist $v$, ihre Steigung ist $a$.`,
  explanation: {
    detailed: T`Die Höhe ist die Geschwindigkeit. Waagerecht heißt: $v$ ändert sich nicht, $a = 0$. Weil die Linie über der Zeitachse liegt, ist $v > 0$: Der Körper bewegt sich gleichförmig.`,
    short: 'Gleichförmig, mit fester Geschwindigkeit.',
  },
  cards: [CARD.steigung],
})

const VT_FLAECHE = single({
  id: 'ph-d-vt-flaeche',
  no: 103,
  level: 1,
  fact: 'vt-area-is-dx',
  part: PART,
  title: T`Fläche unter $v(t)$`,
  prompt: T`Was gibt im $v$-$t$-Diagramm die Fläche zwischen Kurve und Zeitachse an?`,
  correct: { id: 'r', text: 'Die Verschiebung in dieser Zeit.' },
  wrong: [
    { id: 'f1', text: 'Die Geschwindigkeit am Ende dieser Zeit.', misconception: 'phys-mis-dia-flaeche-vt-v', why: { detailed: T`Welche Einheit hat Höhe mal Breite, wenn die Höhe in $\mathrm{m/s}$ und die Breite in $\mathrm{s}$ steht?`, short: 'Welche Einheit hat die Fläche?' } },
    { id: 'f2', text: 'Die Zahl der Kästchen unter der Kurve, ohne Einheit.', misconception: 'phys-mis-dia-kaestchen', why: { detailed: 'Hat ein Kästchen nicht eine Breite und eine Höhe mit Einheiten? Was ergibt Breite mal Höhe dann?', short: 'Hat ein Kästchen Einheiten?' } },
  ],
  hint: 'Fläche ist Höhe mal Breite: Prüfe die Einheit.',
  explanation: {
    detailed: T`Höhe mal Breite ist Geschwindigkeit mal Zeit, Einheit $\mathrm{m/s} \cdot \mathrm{s} = \mathrm{m}$: die Verschiebung $\Delta x$. Bei gleichförmiger Bewegung ist das einfach $v\,t$, ein Rechteck.`,
    short: 'Die Verschiebung.',
  },
  cards: [CARD.flaeche],
})

const XT_LESEN = multiAt(1)({
  id: 'ph-d-xt-lesen',
  no: 104,
  fact: 'xt-reading',
  part: PART,
  title: T`$x$-$t$-Diagramm lesen`,
  prompt: T`Ein $x$-$t$-Diagramm besteht aus drei geraden Stücken: steigend, waagerecht, fallend. Welche Aussagen stimmen?`,
  correct: ['Im steigenden Stück bewegt sich der Körper in Achsrichtung.', 'Im waagerechten Stück steht der Körper.', 'Im fallenden Stück bewegt sich der Körper zurück.'],
  wrong: [
    { id: 'f1', text: 'Im fallenden Stück bremst der Körper.', misconception: 'phys-mis-dia-fallend-bremst', why: { detailed: T`Was wird kleiner, wenn die Kurve im $x$-$t$-Diagramm fällt: der Ort oder das Tempo? Ist die Gerade dort flacher als vorher?`, short: 'Was wird kleiner?' } },
    { id: 'f2', text: 'Am höchsten Punkt ist der Körper am schnellsten.', misconception: 'phys-mis-dia-hoch-schnell', why: { detailed: T`Was bedeutet die Höhe der Kurve im $x$-$t$-Diagramm? Woran sieht man, wie schnell der Körper ist?`, short: 'Was bedeutet die Höhe?' } },
  ],
  hint: 'Steigung ist die Geschwindigkeit, mit Vorzeichen.',
  explanation: {
    detailed: T`Steigend: $v > 0$, der Körper bewegt sich in Achsrichtung. Waagerecht: $v = 0$, er steht. Fallend: $v < 0$, er bewegt sich zurück; bei einer Geraden mit gleichbleibendem Tempo, also ohne zu bremsen.`,
    short: 'Steigend vor, waagerecht steht, fallend zurück.',
  },
  cards: [CARD.steigung],
})

// ---------------------------------------------------------------- Vertiefung

const AT_FLAECHE = single({
  id: 'ph-d-at-flaeche',
  no: 201,
  level: 2,
  fact: 'at-area-is-dv',
  part: PART,
  title: T`Fläche unter $a(t)$`,
  prompt: T`Was gibt im $a$-$t$-Diagramm die Fläche zwischen Kurve und Zeitachse an?`,
  correct: { id: 'r', text: 'Wie stark sich die Geschwindigkeit ändert.' },
  wrong: [
    { id: 'f1', text: 'Wie weit sich der Körper dabei insgesamt verschiebt.', misconception: 'phys-mis-dia-flaeche-at-weg', why: { detailed: T`Welche Einheit hat Höhe mal Breite, wenn die Höhe in $\mathrm{m/s^2}$ und die Breite in $\mathrm{s}$ steht?`, short: 'Welche Einheit hat die Fläche?' } },
    { id: 'f2', text: 'Die Geschwindigkeit am Ende.', misconception: 'phys-mis-dia-ohne-anfang', why: { detailed: 'Spielt es für die Geschwindigkeit am Ende keine Rolle, wie schnell der Körper am Anfang war?', short: 'Und die Geschwindigkeit am Anfang?' } },
  ],
  hint: T`Einheit der Fläche: $\mathrm{m/s^2} \cdot \mathrm{s}$.`,
  explanation: {
    detailed: T`Beschleunigung mal Zeit hat die Einheit $\mathrm{m/s}$: Die Fläche ist $\Delta v$. Die Geschwindigkeit am Ende ist $v = v_0 + \Delta v$, dafür braucht man auch den Anfangswert.`,
    short: T`Die Änderung $\Delta v$.`,
  },
  cards: [CARD.flaeche],
})

const UNTER_ACHSE = single({
  id: 'ph-d-unter-achse',
  no: 202,
  level: 2,
  fact: 'vt-below-axis',
  part: PART,
  title: 'Unter der Zeitachse',
  prompt: T`Ein $v$-$t$-Diagramm liegt erst über, dann ein Stück unter der Zeitachse. Was bedeutet das Stück unter der Achse?`,
  correct: { id: 'r', text: 'Der Körper bewegt sich dort gegen die Achsrichtung, also zurück.' },
  wrong: [
    { id: 'f1', text: 'Die Fläche dort zählt genauso positiv wie die darüber.', misconception: 'phys-mis-dia-unter-achse-positiv', why: { detailed: T`Welches Vorzeichen hat $v$ dort? Welches Vorzeichen hat dann $v$ mal Zeit?`, short: T`Welches Vorzeichen hat $v$ dort?` } },
    { id: 'f2', text: 'Der Körper ist dort links vom Nullpunkt.', misconception: 'phys-mis-dia-unter-achse-ort', why: { detailed: T`Zeigt das $v$-$t$-Diagramm, wo der Körper ist, oder wie schnell und in welche Richtung er sich bewegt?`, short: 'Ort oder Geschwindigkeit?' } },
  ],
  hint: T`Die Höhe ist $v$ mit Vorzeichen: Das Vorzeichen gibt die Richtung.`,
  explanation: {
    detailed: T`Unter der Achse ist $v < 0$: Der Körper bewegt sich gegen die Achsrichtung. Die Fläche dort zählt für die Verschiebung negativ; wo er ist, sagt das Diagramm allein nicht.`,
    short: 'Er bewegt sich zurück.',
  },
  cards: [CARD.weg],
})

const A_NEGATIV = single({
  id: 'ph-d-a-negativ',
  no: 203,
  level: 2,
  fact: 'negative-a-faster',
  part: PART,
  title: 'Negative Beschleunigung',
  prompt: T`Ein Körper hat gerade $v = -3\,\mathrm{m/s}$ und $a = -2\,\mathrm{m/s^2}$. Was passiert mit seinem Tempo?`,
  correct: { id: 'r', text: T`Es nimmt zu, weil $v$ und $a$ gleich gerichtet sind.` },
  wrong: [
    { id: 'f1', text: T`Es nimmt ab, weil $a$ negativ ist.`, misconception: 'phys-mis-dia-a-negativ-langsamer', why: { detailed: T`Was ist $v$ eine Sekunde später: $-3 + (-2)$? Ist der Betrag dann kleiner oder größer?`, short: T`Rechne $v$ eine Sekunde später aus.` } },
    { id: 'f2', text: T`Es bleibt gleich, weil sich die beiden Minus aufheben.`, misconception: 'phys-mis-dia-a-negativ-langsamer', why: { detailed: T`Wird hier etwas malgenommen? Was ist $v$ eine Sekunde später?`, short: T`Rechne $v$ eine Sekunde später aus.` } },
  ],
  hint: T`Rechne $v$ eine Sekunde später aus und vergleiche die Beträge.`,
  explanation: {
    detailed: T`Nach einer Sekunde ist $v = -3\,\mathrm{m/s} + (-2\,\mathrm{m/s}) = -5\,\mathrm{m/s}$: Der Betrag wächst, der Körper wird rückwärts schneller. Langsamer wird er nur, wenn $v$ und $a$ verschiedene Vorzeichen haben.`,
    short: 'Es nimmt zu.',
  },
  cards: [CARD.weg],
})

const SCHNITT = multiAt(2)({
  id: 'ph-d-schnitt',
  no: 204,
  fact: 'vt-crossing',
  part: PART,
  title: 'Zwei Kurven schneiden sich',
  prompt: T`Zwei Autos starten gleichzeitig am selben Ort in dieselbe Richtung. Im $v$-$t$-Diagramm schneiden sich ihre Kurven bei $t = 10\,\mathrm{s}$; vorher liegt die Kurve von Auto A höher. Welche Aussagen stimmen?`,
  correct: [T`Bei $t = 10\,\mathrm{s}$ sind beide gleich schnell.`, T`Bei $t = 10\,\mathrm{s}$ ist Auto A vorn.`],
  wrong: [
    { id: 'f1', text: T`Bei $t = 10\,\mathrm{s}$ treffen sich die beiden Autos.`, misconception: 'phys-mis-dia-schnitt-vt-ort', why: { detailed: T`Was bedeutet gleiche Höhe im $v$-$t$-Diagramm? Wer ist bis dahin weiter gekommen, wenn A die ganze Zeit schneller war?`, short: 'Was bedeutet gleiche Höhe?' } },
    { id: 'f2', text: T`Das Auto mit der steileren Kurve ist bei $t = 10\,\mathrm{s}$ schneller.`, misconception: 'phys-mis-dia-steil-schnell', why: { detailed: 'Woran liest man ab, wie schnell ein Auto ist: an der Höhe oder an der Steigung?', short: 'Höhe oder Steigung?' } },
  ],
  hint: 'Höhe ist die Geschwindigkeit; der Ort ist die Fläche seit dem Start.',
  explanation: {
    detailed: T`Gleiche Höhe heißt gleiche Geschwindigkeit. Wie weit jedes Auto gekommen ist, zeigt die Fläche unter seiner Kurve: A war bis $t = 10\,\mathrm{s}$ immer schneller, seine Fläche ist größer, es ist vorn.`,
    short: 'Gleich schnell, A vorn.',
  },
  cards: [CARD.flaeche],
})

// ---------------------------------------------------------------- Klausurniveau

const WEG = single({
  id: 'ph-d-weg',
  no: 301,
  level: 3,
  fact: 'path-vs-displacement',
  part: PART,
  title: 'Weg und Verschiebung',
  prompt: T`Im $v$-$t$-Diagramm eines Rollwagens ist die Fläche über der Zeitachse $3\,\mathrm{m}$ groß, die Fläche darunter $1\,\mathrm{m}$. Was stimmt?`,
  correct: { id: 'r', text: T`Verschiebung $2\,\mathrm{m}$, Weg $4\,\mathrm{m}$.` },
  wrong: [
    { id: 'f1', text: T`Verschiebung $4\,\mathrm{m}$, Weg $4\,\mathrm{m}$.`, misconception: 'phys-mis-dia-unter-achse-positiv', why: { detailed: 'In welche Richtung bewegt sich der Wagen, solange die Kurve unter der Zeitachse liegt? Bringt ihn das weiter weg vom Start?', short: 'Wohin fährt er unter der Achse?' } },
    { id: 'f2', text: T`Verschiebung $2\,\mathrm{m}$, Weg $2\,\mathrm{m}$.`, misconception: 'phys-mis-dia-weg-gleich-verschiebung', why: { detailed: 'Zählt beim Weg das Stück zurück nicht mit? Der Wagen rollt es doch tatsächlich.', short: 'Zählt der Rückweg nicht?' } },
  ],
  hint: 'Verschiebung: Flächen mit Vorzeichen. Weg: alle als Beträge.',
  explanation: {
    detailed: T`Verschiebung: $3\,\mathrm{m} + (-1\,\mathrm{m}) = 2\,\mathrm{m}$, so weit ist er am Ende vom Start entfernt. Weg: $3\,\mathrm{m} + 1\,\mathrm{m} = 4\,\mathrm{m}$, so weit ist er insgesamt gerollt.`,
    short: T`Verschiebung $2\,\mathrm{m}$, Weg $4\,\mathrm{m}$.`,
  },
  cards: [CARD.weg],
})

const KAESTCHEN = single({
  id: 'ph-d-kaestchen',
  no: 302,
  level: 3,
  fact: 'box-area-units',
  part: PART,
  title: 'Ein Kästchen',
  prompt: T`In einem $v$-$t$-Diagramm ist ein Kästchen $5\,\mathrm{s}$ breit und $10\,\mathrm{km/h}$ hoch. Welcher Verschiebung entspricht die Fläche eines Kästchens?`,
  correct: { id: 'r', text: T`Etwa $13{,}9\,\mathrm{m}$, denn $10\,\mathrm{km/h}$ sind etwa $2{,}78\,\mathrm{m/s}$.` },
  wrong: [
    { id: 'f1', text: T`Genau $50\,\mathrm{m}$, denn $10 \cdot 5 = 50$.`, misconception: 'phys-mis-dia-kaestchen', why: { detailed: T`Welche Einheit hat $10\,\mathrm{km/h} \cdot 5\,\mathrm{s}$? Ist das schon Meter?`, short: 'Welche Einheit hat das Produkt?' } },
    { id: 'f2', text: T`Genau $180\,\mathrm{m}$, denn man nimmt $50$ mit $3{,}6$ mal.`, misconception: 'phys-mis-dia-kaestchen', why: { detailed: T`Ist $1\,\mathrm{km/h}$ mehr oder weniger als $1\,\mathrm{m/s}$? Wird die Zahl beim Umrechnen also größer oder kleiner?`, short: T`Ist $\mathrm{km/h}$ mehr oder weniger als $\mathrm{m/s}$?` } },
  ],
  hint: T`Erst $\mathrm{km/h}$ in $\mathrm{m/s}$ umrechnen, dann Breite mal Höhe.`,
  explanation: {
    detailed: T`$10\,\mathrm{km/h} = \frac{10}{3{,}6}\,\mathrm{m/s} \approx 2{,}78\,\mathrm{m/s}$. Ein Kästchen ist dann $2{,}78\,\mathrm{m/s} \cdot 5\,\mathrm{s} \approx 13{,}9\,\mathrm{m}$. Zählt man Kästchen, nimmt man ihre Zahl mit diesem Wert mal.`,
    short: T`Etwa $13{,}9\,\mathrm{m}$.`,
  },
  cards: [CARD.flaeche],
})

const ACHSE_X = single({
  id: 'ph-d-achse-x',
  no: 303,
  level: 3,
  fact: 'xt-crosses-axis',
  part: PART,
  title: T`Kurve trifft die Zeitachse`,
  prompt: T`Im $x$-$t$-Diagramm eines Körpers schneidet eine fallende Gerade bei $t = 4\,\mathrm{s}$ die Zeitachse und fällt danach weiter. Was bedeutet das?`,
  correct: { id: 'r', text: 'Er fährt in diesem Moment am Nullpunkt vorbei.' },
  wrong: [
    { id: 'f1', text: 'Er steht in diesem Moment still.', misconception: 'phys-mis-dia-achse-steht', why: { detailed: T`Was ist auf der Zeitachse gleich $0$: der Ort oder die Steigung? Ist die Gerade dort waagerecht?`, short: T`Was ist auf der Zeitachse $0$?` } },
    { id: 'f2', text: 'Er kehrt in diesem Moment um und fährt dann zurück.', misconception: 'phys-mis-dia-achse-steht', why: { detailed: 'Ändert die Gerade an dieser Stelle ihre Richtung, oder fällt sie weiter wie vorher?', short: 'Ändert sich die Steigung dort?' } },
  ],
  hint: T`Auf der Zeitachse ist $x = 0$. Das Tempo zeigt die Steigung.`,
  explanation: {
    detailed: T`Auf der Zeitachse ist $x = 0$: Der Körper ist am Nullpunkt. Die Gerade fällt dort weiter mit derselben Steigung, also fährt er mit unverändertem $v < 0$ durch den Nullpunkt hindurch.`,
    short: 'Er fährt am Nullpunkt vorbei.',
  },
  cards: [CARD.steigung],
})

const UMKEHR = multiAt(3)({
  id: 'ph-d-umkehr',
  no: 304,
  fact: 'reversal-vt',
  part: PART,
  title: T`Umkehr im $v$-$t$-Diagramm`,
  prompt: T`Im $v$-$t$-Diagramm eines Rollwagens fällt die Kurve als Gerade von $0{,}8\,\mathrm{m/s}$ auf $-0{,}4\,\mathrm{m/s}$. Welche Aussagen stimmen?`,
  correct: ['Er kehrt um, wo die Gerade die Zeitachse schneidet.', 'Die Beschleunigung ist die ganze Zeit gleich und negativ.', T`Nach der Umkehr wird er schneller, obwohl $a < 0$ ist.`],
  wrong: [
    { id: 'f1', text: T`Nach der Umkehr wird er weiter langsamer, weil $a < 0$ ist.`, misconception: 'phys-mis-dia-a-negativ-langsamer', why: { detailed: T`Wird der Betrag von $v$ nach der Umkehr größer oder kleiner? Lies die Werte an der Kurve ab.`, short: 'Wird der Betrag größer oder kleiner?' } },
    { id: 'f2', text: T`Am Umkehrpunkt ist auch die Beschleunigung $0$.`, misconception: 'phys-mis-dia-umkehr-a-null', why: { detailed: 'Ist die Gerade am Umkehrpunkt waagerecht? Ändert sich die Geschwindigkeit dort gerade nicht?', short: 'Ist die Gerade dort waagerecht?' } },
  ],
  hint: T`Die Höhe ist $v$ mit Vorzeichen, die Steigung ist $a$.`,
  explanation: {
    detailed: T`Die Gerade hat überall dieselbe negative Steigung: $a$ ist konstant und negativ, auch am Umkehrpunkt. Dort ist $v = 0$. Danach ist $v < 0$ und sein Betrag wächst: Der Wagen rollt immer schneller zurück.`,
    short: T`Umkehr bei $v = 0$, $a$ gleich und negativ.`,
  },
  cards: [CARD.weg],
})

const QUESTIONS: readonly Question[] = [XT_STEIGUNG, VT_WAAGERECHT, VT_FLAECHE, XT_LESEN, AT_FLAECHE, UNTER_ACHSE, A_NEGATIV, SCHNITT, WEG, KAESTCHEN, ACHSE_X, UMKEHR, ...SEKANTE_QUESTIONS]

export const DIAGRAMME_BANK: QuestionBank = { course: 'phys-diagramme', questions: QUESTIONS, retired: [] }
