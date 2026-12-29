import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratAdd, ratSub, ratToNumber } from '../../rational.ts'
import { numberTex, withUnit } from '../format.ts'
import { HOLE_VARIANTS, type HoleVariant, METRICS, type Metric, coneHeight, coreDepth, fullDepth, maxThread } from '../thread.ts'
import { HOLE_PARTS, type HolePart, holeId, holePlayId, holeSeen } from '../turnFigures.ts'
import { type Amount, amountStep, complete, showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Gewindegrundloch (M15 Schritt 3b), Unterthema „Gewinde im Grundloch“:
// - grundloch-bild: unter vier Zeichnungen die richtige finden, dazu eine Frage nach dem Grund
// - grundloch-teile: Stellen im Schnitt beschriften, dann ihre Aufgabe bzw. die Kernlochtiefe
// - grundloch-tiefe: Kernlochtiefe, Kegel, Restwand; Klausurniveau rückwärts zur größten Gewindelänge und Entscheidung (auch frei)
// - grundloch-fehler: Zeichnung prüfen, Folge und Abhilfe

const PART = 'gewinde'
const HOLE = 'kon-grundloch'
const DEPTH = 'kon-grundlochtiefe'
const mm = (x: Rational | number) => withUnit(typeof x === 'number' ? x : ratToNumber(x), 'mm')
const n = (x: Rational | number) => numberTex(typeof x === 'number' ? x : ratToNumber(x))

// ---------------------------------------------------------------- Zeichnung wählen

const FLAWS: Readonly<Record<Exclude<HoleVariant, 'gut'>, { readonly flaw: string; readonly mis: string; readonly pick: string; readonly effect: string; readonly fix: string }>> = {
  voll: { flaw: 'Volles Gewinde ist bis ans Ende des Kernlochs gezeichnet', mis: 'kon-mis-sp-grund', pick: 'Schau, wo das Gewinde aufhört. Hat das Werkzeug darunter noch Platz?', effect: 'Der Gewindebohrer setzt unten auf, und die letzten Gänge fehlen', fix: 'Das Kernloch ein Stück tiefer bohren, als das Gewinde reicht' },
  flach: { flaw: 'Der Boden des Lochs ist eben gezeichnet', mis: 'kon-mis-sp-flach', pick: 'Schau auf den Grund des Lochs. Entsteht diese Form beim Bohren von selbst?', effect: 'Ein gewöhnlicher Bohrer kann diese Form nicht herstellen', fix: 'Am Grund den Kegel der Bohrspitze einzeichnen' },
  tiefer: { flaw: 'Das Gewinde reicht tiefer als das Loch', mis: 'kon-mis-sp-tiefer', pick: 'Schau, wo die dünnen Linien des Gewindes enden. Ist dort noch ein Loch?', effect: 'Unter dem Grund ist kein Loch, dort kommt der Gewindebohrer nicht hin', fix: 'Das Gewinde ein Stück über dem Grund des Lochs enden lassen' },
  kegel: { flaw: 'Das Gewinde läuft im Kegel am Grund weiter', mis: 'kon-mis-sp-grund', pick: 'Schau auf den Kegel am Grund. Passt der Gewindebohrer dort noch hinein?', effect: 'Im Kegel wird das Loch immer enger, der Gewindebohrer passt nicht hinein', fix: 'Das Gewinde schon oben im gleich weiten Teil enden lassen' },
}
type Bad = keyof typeof FLAWS
const BAD = HOLE_VARIANTS.filter((v): v is Bad => v !== 'gut')

// Gewindelänge und Wandstärke, die gut ins Bild passen
function sizesOf(rng: Rng, x: Metric) {
  const thread = rng.pick([1.5, 2, 2.5]) * x.m
  const wall = Math.ceil(ratToNumber(fullDepth(rat(thread), x)) + rng.pick([5, 7, 9]))
  return { thread, wall }
}

type Why = { readonly id: string; readonly title: string; readonly question: (x: Metric) => string; readonly correct: string; readonly wrongs: readonly KonWrong[]; readonly hint: string; readonly explanation: ReturnType<typeof ex> }
const WHYS: readonly Why[] = [
  {
    id: 'anschnitt',
    title: 'Ende des Gewindes',
    question: () => 'Warum hört das volle Gewinde schon über dem Grund des Kernlochs auf?',
    correct: 'Das vordere Ende des Gewindebohrers ist angeschrägt',
    wrongs: [
      { content: 'Weiter unten wird das Kernloch zu weit für ein Gewinde', mis: 'kon-mis-sp-kernloch', why: ex('Das Kernloch ist bis zum Kegel überall gleich weit. Schau dir das Werkzeug an, das danach kommt.', 'Das Kernloch ist bis zum Kegel gleich weit.') },
      { content: 'Unten soll sich das Kühlmittel sammeln können', mis: 'kon-mis-sp-grund', why: ex('Das wäre höchstens ein Nebeneffekt. Schau dir die Form des Gewindebohrers an.', 'Schau dir die Form des Gewindebohrers an.') },
      { content: 'Ein Gewinde bis zum Grund würde die Schraube lockern', mis: 'kon-mis-sp-grund', why: ex('Mehr Gewinde lockert keine Schraube. Es lässt sich dort unten nur nicht herstellen.', 'Mehr Gewinde lockert keine Schraube.') },
    ],
    hint: 'Denk an die Form der Werkzeuge, nicht an die Schraube.',
    explanation: ex('Damit der Gewindebohrer ins Loch findet, ist sein vorderes Stück angeschrägt. Dieses Stück schneidet noch kein volles Gewinde.', 'Das angeschrägte Stück schneidet noch kein volles Gewinde.'),
  },
  {
    id: 'spitze',
    title: 'Form am Grund',
    question: () => 'Warum ist der Grund des Lochs ein Kegel?',
    correct: 'So sieht die Spitze eines Spiralbohrers aus',
    wrongs: [
      { content: 'Der Gewindebohrer drückt ihn am Ende hinein', mis: 'kon-mis-sp-flach', why: ex('Der Gewindebohrer kommt gar nicht bis hierher. Welches Werkzeug war vorher im Loch?', 'Der Gewindebohrer kommt gar nicht bis hierher.') },
      { content: 'Darin findet die Schraube ihren Halt', mis: 'kon-mis-sp-grund', why: ex('Eine Schraube hält in den Gewindegängen. Hier unten gibt es keine.', 'Eine Schraube hält in den Gewindegängen.') },
      { content: 'Man bohrt ihn eigens nach, damit Späne abfließen', mis: 'kon-mis-sp-flach', why: ex('Dafür ist kein Arbeitsgang nötig. Welche Form haben übliche Bohrer vorn?', 'Dafür ist kein eigener Arbeitsgang nötig.') },
    ],
    hint: 'Welches Werkzeug war als erstes im Loch?',
    explanation: ex('Das Kernloch bohrt ein Spiralbohrer. Seine kegelförmige Spitze bleibt am Grund als Form stehen. Einen ebenen Boden gäbe es nur mit einem weiteren Werkzeug.', 'Der Spiralbohrer hinterlässt die Form seiner Spitze.'),
  },
  {
    id: 'kern',
    title: 'Weite des Kernlochs',
    question: (x) => `Wie weit wird das Kernloch für ein Gewinde M${x.m} gebohrt?`,
    correct: 'Etwas enger, als die Schraube dick ist',
    wrongs: [
      { content: 'Genau so weit, wie die Schraube dick ist', mis: 'kon-mis-sp-kernloch' },
      { content: 'Etwas weiter, damit die Schraube leicht hineingeht', mis: 'kon-mis-sp-kernloch', why: ex('Dann fände die Schraube keinen Halt. Woraus sollen die Gewindegänge entstehen?', 'Dann fände die Schraube keinen Halt.') },
      { content: 'Das ist egal, der Gewindebohrer weitet es auf', mis: 'kon-mis-sp-kernloch', why: ex('Ein Gewindebohrer schneidet nur die Gänge. Ist das Loch viel zu eng, bricht er ab.', 'Ein Gewindebohrer schneidet nur die Gänge.') },
    ],
    hint: 'Die Gewindegänge werden aus der Wand des Lochs geschnitten.',
    explanation: ex('Die Gänge entstehen aus dem Werkstoff rund um das Kernloch. Dafür muss dort genug stehen bleiben.', 'Für die Gänge muss Werkstoff stehen bleiben.'),
  },
]

const bild: KonGenerator = {
  kind: 'grundloch-bild',
  part: PART,
  weights: { 1: 6, 2: 2 },
  errors: ['kon-mis-sp-grund', 'kon-mis-sp-flach', 'kon-mis-sp-tiefer', 'kon-mis-sp-kernloch'],
  generate(level, rng, ref, focus) {
    const x = rng.pick(METRICS)
    const { thread, wall } = sizesOf(rng, x)
    const id = (v: HoleVariant) => holeId(x.m, thread, wall, v)
    const bad = rng.shuffle(BAD).slice(0, 3)
    const cards = [HOLE]
    const first: GuidedStep = {
      id: 'grundloch-bild',
      title: 'Richtige Zeichnung',
      question: `Welche Zeichnung zeigt ein Gewindegrundloch M${x.m}, das sich so fertigen lässt?`,
      choices: konChoices(rng, { content: holeSeen('gut'), figure: id('gut') }, bad.map((v) => ({ content: holeSeen(v), figure: id(v), mis: FLAWS[v].mis, why: ex(FLAWS[v].pick, FLAWS[v].pick.split('. ')[0].replace(/\.?$/, '.')) })), focus),
      hint: 'Prüfe zwei Stellen: Wo hört das Gewinde auf, und welche Form hat der Grund?',
      explanation: ex('Das Gewinde endet ein Stück über dem Grund, und der Grund läuft spitz zu.', 'Gewinde kürzer als das Kernloch, unten eine Spitze.'),
      cards,
    }
    const why = rng.pick(level === 1 ? WHYS : WHYS.slice(0, 2))
    const second: GuidedStep = { id: `grundloch-${why.id}`, title: why.title, question: why.question(x), choices: konChoices(rng, { content: why.correct }, why.wrongs, focus), hint: why.hint, explanation: why.explanation, cards, figure: id('gut') }
    const steps = [first, second]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Zeichnungen prüfen', steps, cards, resultQuestion: 'Probier es aus:', resultText: 'Das Kernloch muss tiefer sein als das Gewinde.', resultFigure: holePlayId() },
      form: `grundloch-bild:${level}:m${x.m}:${bad.slice().sort().join('+')}:${why.id}`,
      substance: `grundloch-bild-${why.id}`,
    }
  },
}

// ---------------------------------------------------------------- Beschriften

const PART_LOOK: Readonly<Record<HolePart, string>> = {
  gewinde: 'Das nutzbare Gewinde erkennst du an der dünnen Linie außen neben dem Kernloch.',
  auslauf: 'Der Auslauf liegt dort, wo das Loch noch gleich weit ist, die dünne Linie aber schon fehlt.',
  kegel: 'Den Bohrkegel erkennst du daran, dass das Loch spitz zuläuft.',
  wand: 'Die Restwand ist der Werkstoff hinter dem Loch.',
}
const PART_JOB: Readonly<Record<HolePart, string>> = {
  gewinde: 'Hier hält die Schraube in vollen Gängen',
  auslauf: 'Hier ist Platz für das schräge Ende des Gewindebohrers',
  kegel: 'Hier hat die Spitze des Spiralbohrers geschnitten',
  wand: 'Hier bleibt Werkstoff stehen, damit das Loch zu ist',
}
const partMis = (a: HolePart, b: HolePart) => (a === 'kegel' || b === 'kegel' || a === 'wand' || b === 'wand' ? 'kon-mis-sp-flach' : 'kon-mis-sp-grund')

const teile: KonGenerator = {
  kind: 'grundloch-teile',
  part: PART,
  weights: { 1: 4, 2: 3 },
  errors: ['kon-mis-sp-grund', 'kon-mis-sp-flach'],
  generate(level, rng, ref, focus) {
    const x = rng.pick(METRICS)
    const { thread, wall } = sizesOf(rng, x)
    const figure = holeId(x.m, thread, wall, 'gut', 'nummern')
    const cards = [HOLE]
    const targets = rng.shuffle(HOLE_PARTS.map((p) => ({ id: p.id as string, content: p.name })))
    const rows: MatchRow[] = HOLE_PARTS.map((p, i) => ({
      id: `stelle-${i + 1}`,
      content: `Stelle ${i + 1}`,
      spot: String(i + 1),
      answer: p.id,
      traps: HOLE_PARTS.filter((o) => o.id !== p.id).map((o) => rowTrap(o.id, partMis(p.id, o.id), ex(PART_LOOK[o.id], `${o.name}: Das ist eine andere Stelle.`))),
    }))
    const label: GuidedStep = {
      id: 'grundloch-teile',
      title: 'Beschriften',
      question: 'Wie heißen die Stellen in diesem Schnitt?',
      choices: [],
      match: { rows, targets },
      hint: 'Geh von oben nach unten: Was macht der Gewindebohrer, was hat der Spiralbohrer hinterlassen?',
      explanation: { detailed: HOLE_PARTS.map((p, i) => `Stelle ${i + 1}, ${p.name}: ${PART_LOOK[p.id]}`).join('\n'), short: HOLE_PARTS.map((p, i) => `Stelle ${i + 1}: ${p.name}`).join(', ') + '.' },
      cards,
      figure,
    }
    const asked = rng.pick(HOLE_PARTS)
    const at = HOLE_PARTS.indexOf(asked) + 1
    const job: GuidedStep = {
      id: 'grundloch-aufgabe',
      title: 'Wozu?',
      question: `Was gilt für Stelle ${at}?`,
      choices: konChoices(rng, { content: PART_JOB[asked.id] }, HOLE_PARTS.filter((p) => p !== asked).map((p): KonWrong => ({ content: PART_JOB[p.id], mis: partMis(asked.id, p.id), why: ex(`Das gilt für Stelle ${HOLE_PARTS.indexOf(p) + 1}. Gefragt ist Stelle ${at}.`, `Das gilt für Stelle ${HOLE_PARTS.indexOf(p) + 1}.`) })), focus),
      hint: 'Überlege, welches Werkzeug an dieser Stelle war und was es dort getan hat.',
      explanation: ex(`${asked.name}: ${PART_JOB[asked.id]}.`, `${PART_JOB[asked.id]}.`),
      cards,
      figure,
    }
    const depth: GuidedStep = {
      id: 'grundloch-messen',
      title: 'Kernlochtiefe',
      question: 'Welche Stellen zählen zur Kernlochtiefe, die in der Zeichnung steht?',
      choices: konChoices(
        rng,
        { content: 'Stelle 1 und Stelle 2' },
        [
          { content: 'Nur Stelle 1', mis: 'kon-mis-sp-grund', why: ex('So weit reicht nur das nutzbare Gewinde. Das Kernloch geht noch weiter.', 'Das Kernloch geht noch weiter.') },
          { content: 'Stelle 1, Stelle 2 und Stelle 3', mis: 'kon-mis-sp-flach', why: ex('Gemessen wird nur so weit, wie das Loch seinen vollen Durchmesser hat. Prüfe die unterste deiner Stellen.', 'Gemessen wird nur bei vollem Durchmesser.') },
          { content: 'Nur Stelle 2', mis: 'kon-mis-sp-grund', why: ex('Eine Tiefe misst man von der Oberfläche aus. Dein Maß beginnt mitten im Loch.', 'Eine Tiefe misst man von der Oberfläche aus.') },
        ],
        focus,
      ),
      hint: 'Gemessen wird von der Oberfläche bis dorthin, wo das Loch seinen vollen Durchmesser verliert.',
      explanation: ex('Die Kernlochtiefe reicht von der Oberfläche bis zum Ende des zylindrischen Lochs, also über Gewinde und Auslauf. Der Kegel steht darunter und wird nicht mitgemessen.', 'Gewinde und Auslauf, der Kegel zählt nicht mit.'),
      cards: [HOLE, DEPTH],
      figure,
    }
    const steps = level === 1 ? [label, job] : [label, depth, job]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Gewindegrundloch lesen', steps, cards, resultQuestion: 'So heißen die Maße:', resultText: 'Kernlochtiefe = Gewinde und Auslauf.', resultFigure: holeId(x.m, thread, wall, 'gut', 'masse') },
      form: `grundloch-teile:${level}:m${x.m}:${asked.id}`,
      substance: `grundloch-teile-${asked.id}`,
    }
  },
}

// ---------------------------------------------------------------- Rechnen

export const PLACES = ['Gehäuse', 'Getriebedeckel', 'Grundplatte', 'Lagerbock', 'Motorplatte', 'Maschinenbett', 'Pumpenflansch', 'Spannplatte'] as const
export const CONE_RULE = 'Der Kegel des Bohrers ist rund $0{,}3 \\cdot d$ hoch.'
export const given = (x: Metric) => `Gewinde M${x.m}: Kernloch $d = ${n(x.core)}\\,\\text{mm}$, Auslauf ${mm(x.runout)}.`

const FOLLOW: readonly { readonly id: string; readonly question: string; readonly correct: string; readonly wrongs: readonly KonWrong[]; readonly hint: string; readonly explanation: ReturnType<typeof ex> }[] = [
  {
    id: 'zu-flach',
    question: 'Was passiert, wenn das Kernloch nur so tief gebohrt wird, wie das Gewinde lang ist?',
    correct: 'Das Gewinde wird unten nicht voll ausgebildet',
    wrongs: [
      { content: 'Nichts, das Gewinde reicht dann genau bis zum Grund', mis: 'kon-mis-sp-grund' },
      { content: 'Der Gewindebohrer bohrt das Loch von selbst tiefer', mis: 'kon-mis-sp-tiefer', why: ex('Ein Gewindebohrer kann vorn nicht bohren. Er schneidet nur seitlich die Gänge.', 'Ein Gewindebohrer kann vorn nicht bohren.') },
      { content: 'Das Kernloch wird durch den Gewindebohrer zu weit', mis: 'kon-mis-sp-kernloch', why: ex('An der Weite ändert sich nichts. Überlege, wo das schräge Ende des Werkzeugs bleibt.', 'An der Weite ändert sich nichts.') },
    ],
    hint: 'Wo bleibt das angeschrägte Ende des Gewindebohrers?',
    explanation: ex('Der Gewindebohrer setzt unten auf. Sein angeschrägtes Ende steckt dann dort, wo volle Gänge sein sollten.', 'Der Gewindebohrer setzt zu früh auf.'),
  },
  {
    id: 'durchgang',
    question: 'Wie ginge es noch einfacher, wenn die Rückseite offen sein darf?',
    correct: 'Mit einem Loch, das ganz durch die Wand geht',
    wrongs: [
      { content: 'Mit einem Kernloch ohne Auslauf', mis: 'kon-mis-sp-grund', why: ex('Dann setzt der Gewindebohrer zu früh auf. Nutze, dass die Rückseite offen sein darf.', 'Dann setzt der Gewindebohrer zu früh auf.') },
      { content: 'Mit einem ebenen Boden im Kernloch', mis: 'kon-mis-sp-flach', why: ex('Ein ebener Boden braucht sogar ein Werkzeug mehr. Nutze, dass die Rückseite offen sein darf.', 'Ein ebener Boden braucht ein Werkzeug mehr.') },
      { content: 'Gar nicht, ein Grundloch ist immer am einfachsten', mis: 'kon-mis-sp-durchgang' },
    ],
    hint: 'Wohin mit den Spänen und mit der Spitze des Gewindebohrers?',
    explanation: ex('Geht das Loch durch, läuft der Gewindebohrer hinten frei heraus, die Späne fallen durch, und niemand muss auf die Tiefe achten.', 'Der Gewindebohrer läuft hinten frei heraus.'),
  },
]

const DEPTH_CARDS = [DEPTH, HOLE]
// Kernlochtiefe für length Millimeter nutzbares Gewinde
export function depthStepOf(rng: Rng, { core, runout }: Metric, length: number, spec: { readonly id: string; readonly question: string; readonly figure?: string }, focus?: string): GuidedStep | null {
  const { id, question, figure } = spec
  const cone = coneHeight(core)
  return amountStep(
    rng,
    {
      id,
      title: 'Kernlochtiefe',
      question,
      correct: coreDepth(rat(length), runout),
      unit: 'mm',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-loch-ohne-auslauf', value: rat(length) },
        { rule: 'kon-loch-abgezogen', value: rat(length - runout) },
        { rule: 'kon-loch-kegel-dabei', value: ratAdd(coreDepth(rat(length), runout), cone) },
        { rule: 'kon-loch-kegel-ganz', value: ratAdd(coreDepth(rat(length), runout), core), why: ex('Du hast den Durchmesser zur Tiefe gezählt. Die Tiefe hängt nur an der Länge des Gewindes und dem Platz darunter.', 'Der Durchmesser zählt nicht zur Tiefe.') },
      ]),
      hint: 'Unter dem nutzbaren Gewinde braucht der Gewindebohrer noch Platz.',
      explanation: ex(`Gewinde und Auslauf zusammen: $${n(length)} + ${runout} = ${n(length + runout)}\\,\\text{mm}$. So tief hat das Loch seinen vollen Durchmesser.`, `$${n(length)} + ${runout} = ${n(length + runout)}\\,\\text{mm}$.`),
      cards: DEPTH_CARDS,
      ...(figure ? { figure } : {}),
    },
    focus,
  )
}

// Höhe des Bohrkegels unter dem Kernloch
export function coneStepOf(rng: Rng, { m, core, runout }: Metric, focus?: string): GuidedStep | null {
  const cone = coneHeight(core)
  return amountStep(
    rng,
    {
      id: 'tiefe-kegel',
      title: 'Bohrkegel',
      question: 'Wie hoch ist der Kegel unter dem Kernloch?',
      correct: cone,
      unit: 'mm',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-loch-kegel-nenn', value: rat(3 * m, 10) },
        { rule: 'kon-loch-kegel-halb', value: rat(cone.n, cone.d * 2n) },
        { rule: 'kon-loch-kegel-ganz', value: core, why: ex('Das ist der ganze Durchmesser. Die Spitze eines Bohrers ist aber stumpf. Lies nach, welcher Teil davon zählt.', 'Das ist der ganze Durchmesser.') },
        { rule: 'kon-loch-tiefe-rest', value: rat(runout), why: ex('Das ist der Auslauf des Gewindes. Er liegt über dem Kegel, im gleich weiten Teil des Lochs.', 'Das ist der Auslauf des Gewindes.') },
      ]),
      hint: 'Welcher Bohrer war zuletzt am Grund? Mit seinem Durchmesser wird gerechnet.',
      explanation: ex(`Den Kegel hinterlässt der Bohrer für das Kernloch: $0{,}3 \\cdot ${n(core)} = ${n(cone)}\\,\\text{mm}$.`, `$0{,}3 \\cdot ${n(core)} = ${n(cone)}\\,\\text{mm}$.`),
      cards: DEPTH_CARDS,
    },
    focus,
  )
}

// Restwand unter der Bohrspitze; depth und cone dürfen eigene Zwischenergebnisse sein (Klausuraufgabe 10)
export function restStepOf(rng: Rng, { m }: Metric, at: { readonly wall: number; readonly thread: number; readonly depth: Rational; readonly cone: Rational }, focus?: string): GuidedStep | null {
  const { wall, thread, depth, cone } = at
  const full = ratAdd(depth, cone)
  const rest = ratSub(rat(wall), full)
  return amountStep(
    rng,
    {
      id: 'tiefe-rest',
      title: 'Restwand',
      question: `Die Wand ist ${mm(wall)} dick. Wie viel bleibt unter der Bohrspitze stehen?`,
      correct: rest,
      unit: 'mm',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-loch-kegel-vergessen', value: ratSub(rat(wall), depth) },
        { rule: 'kon-loch-tiefe-rest', value: full },
        { rule: 'kon-loch-ohne-auslauf', value: ratSub(ratSub(rat(wall), rat(thread)), cone), why: ex('Du hast vom Gewinde aus gerechnet. Das Kernloch reicht aber noch ein Stück tiefer.', 'Das Kernloch reicht tiefer als das Gewinde.') },
        { rule: 'kon-loch-kegel-nenn', value: ratSub(ratSub(rat(wall), depth), rat(3 * m, 10)) },
      ]),
      hint: 'Zieh von der Wand alles ab, was das Loch wegnimmt, bis zur Spitze.',
      explanation: ex(`Bis zur Spitze sind es $${n(depth)} + ${n(cone)} = ${n(full)}\\,\\text{mm}$. Es bleiben $${wall} - ${n(full)} = ${n(rest)}\\,\\text{mm}$.`, `$${wall} - ${n(depth)} - ${n(cone)} = ${n(rest)}\\,\\text{mm}$.`),
      cards: DEPTH_CARDS,
    },
    focus,
  )
}

// größte Gewindelänge bei verlangter Restwand; cone darf ein eigenes Zwischenergebnis sein
export function maxStepOf(rng: Rng, { core, runout }: Metric, at: { readonly wall: number; readonly rest: number; readonly cone: Rational }, focus?: string): GuidedStep | null {
  const { wall, rest, cone } = at
  const most = ratSub(rat(wall - rest - runout), cone)
  return amountStep(
    rng,
    {
      id: 'tiefe-groesste',
      title: 'Größte Gewindelänge',
      question: `Unter der Bohrspitze sollen ${mm(rest)} Wand stehen bleiben. Wie lang kann das nutzbare Gewinde höchstens werden?`,
      correct: most,
      unit: 'mm',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-loch-wand', value: ratAdd(most, rat(rest)) },
        { rule: 'kon-loch-kegel-vergessen', value: ratAdd(most, cone) },
        { rule: 'kon-loch-ohne-auslauf', value: ratAdd(most, rat(runout)), why: ex('So lang wäre das ganze Kernloch. Ein Teil davon taugt nicht als nutzbares Gewinde.', 'So lang wäre das ganze Kernloch.') },
        { rule: 'kon-loch-kegel-ganz', value: ratSub(ratAdd(most, cone), core), why: ex('Du hast den ganzen Durchmesser als Höhe des Kegels abgezogen. Lies nach, welcher Teil davon zählt.', 'Die Spitze eines Bohrers ist stumpf.') },
      ]),
      hint: 'Zieh von der Wand der Reihe nach ab, was nicht nutzbares Gewinde ist.',
      explanation: ex(`Von der Wand gehen Restwand, Kegel und Auslauf ab: $${wall} - ${rest} - ${n(cone)} - ${runout} = ${n(most)}\\,\\text{mm}$.`, `$${wall} - ${rest} - ${n(cone)} - ${runout} = ${n(most)}\\,\\text{mm}$.`),
      cards: DEPTH_CARDS,
    },
    focus,
  )
}

const YES = 'Ja, das Gewinde passt samt Auslauf und Kegel in die Wand'
const NO = 'Nein, mit Auslauf und Kegel wird die Wand zu dünn'
// Reicht die Wand für need Millimeter Gewinde? most: größte Gewindelänge (auch die eigene)
export function fitsStepOf(rng: Rng, need: number, most: Rational, focus?: string): GuidedStep {
  const fits = need <= ratToNumber(most)
  const compare = ex('Vergleiche die verlangte Länge mit der größten Gewindelänge, die du gerade berechnet hast.', 'Vergleiche mit der größten Gewindelänge.')
  return {
    id: 'tiefe-reicht',
    title: 'Reicht die Wand?',
    question: `Die Schraube braucht ${mm(need)} nutzbares Gewinde. Geht das als Grundloch?`,
    choices: konChoices(
      rng,
      { content: fits ? YES : NO },
      [
        { content: fits ? NO : YES, mis: fits ? 'kon-loch-kegel-vergessen' : 'kon-loch-ohne-auslauf', why: compare },
        { content: 'Ja, zur Not schneidet man das Gewinde einfach bis in den Kegel', mis: 'kon-mis-sp-grund', why: ex('Im Kegel wird das Loch immer enger, dort lässt sich kein Gewinde schneiden. Rechne mit dem gleich weiten Teil.', 'Im Kegel lässt sich kein Gewinde schneiden.') },
        { content: 'Nein, in einem Grundloch hält eine Schraube nie sicher', mis: 'kon-mis-sp-durchgang', why: ex('Auch im Grundloch halten Schrauben gut, wenn genug Gewinde da ist. Hier kommt es auf den Platz an.', 'Hier kommt es auf den Platz an.') },
      ],
      focus,
    ),
    hint: 'Du hast die größte mögliche Länge schon ausgerechnet.',
    explanation: ex(`Möglich sind ${mm(most)}, gebraucht werden ${mm(need)}. ${fits ? 'Das passt.' : 'Das passt nicht.'}`, `Möglich sind ${mm(most)}, gebraucht werden ${mm(need)}.`),
    cards: DEPTH_CARDS,
  }
}

const tiefe: KonGenerator = {
  kind: 'grundloch-tiefe',
  part: PART,
  weights: { 1: 5, 2: 5, 3: 5 },
  free: true,
  errors: ['kon-loch-ohne-auslauf', 'kon-loch-abgezogen', 'kon-loch-kegel-dabei', 'kon-loch-kegel-vergessen', 'kon-loch-kegel-nenn', 'kon-loch-kegel-halb', 'kon-loch-kegel-ganz', 'kon-loch-wand', 'kon-loch-tiefe-rest', 'kon-mis-sp-grund', 'kon-mis-sp-tiefer', 'kon-mis-sp-kernloch', 'kon-mis-sp-flach', 'kon-mis-sp-durchgang', 'kon-mis-sp-sorgfalt'],
  generate(level, rng, ref, focus) {
    const x = rng.pick(METRICS)
    const place = rng.pick(PLACES)
    const { m, core, runout } = x
    const thread = rng.pick([1.5, 2, 2.5]) * m
    const cone = coneHeight(core)
    const depth = coreDepth(rat(thread), runout)
    const full = fullDepth(rat(thread), x)
    const cards = [DEPTH, HOLE]
    const figureOf = (t: number, w: number) => (t + runout + ratToNumber(cone) < w ? holeId(m, t, w, 'gut', 'masse') : undefined)

    const depthStep = (length: number, id: string, figure?: string) =>
      depthStepOf(rng, x, length, { id, question: level === 3 ? `Wie tief muss das Kernloch für ${mm(length)} Gewinde gebohrt werden?` : 'Wie tief muss das Kernloch mindestens gebohrt werden?', ...(figure ? { figure } : {}) }, focus)

    if (level === 1) {
      const wall = Math.ceil(ratToNumber(full)) + rng.pick([5, 8, 12])
      const follow = rng.pick(FOLLOW)
      const second: GuidedStep = { id: `tiefe-${follow.id}`, title: 'Nachgefragt', question: follow.question, choices: konChoices(rng, { content: follow.correct }, follow.wrongs, focus), hint: follow.hint, explanation: follow.explanation, cards }
      const steps = [depthStep(thread, 'tiefe-kernloch', figureOf(thread, wall)), second]
      if (!complete(steps, focus)) return null
      return {
        task: { ref, instruction: 'Wie tief wird gebohrt?', situation: `${place}: Eine Schraube braucht ${mm(thread)} nutzbares Gewinde M${m}. ${given(x)}`, steps, cards, resultQuestion: 'Kernlochtiefe:', resultText: `${mm(depth)}.`, resultFigure: figureOf(thread, wall) },
        form: `grundloch-tiefe:1:${place}:m${m}:${follow.id}`,
        substance: `grundloch-tiefe-${follow.id}`,
      }
    }
    const coneStep = coneStepOf(rng, x, focus)
    if (level === 2) {
      const wall = Math.ceil(ratToNumber(full)) + rng.pick([4, 5, 6, 8])
      const rest = ratSub(rat(wall), full)
      const restStep = restStepOf(rng, x, { wall, thread, depth, cone }, focus)
      const steps = [depthStep(thread, 'tiefe-kernloch'), coneStep, restStep]
      if (!complete(steps, focus)) return null
      const fine = ratToNumber(rest) >= 5 ? 'viel' : 'knapp'
      return {
        task: { ref, instruction: 'Bleibt genug Wand stehen?', situation: `${place}: In eine ${mm(wall)} dicke Wand kommen ${mm(thread)} nutzbares Gewinde. ${given(x)} ${CONE_RULE}`, steps, cards, resultQuestion: 'Restwand:', resultText: `${mm(rest)} unter der Bohrspitze.`, resultFigure: figureOf(thread, wall) },
        form: `grundloch-tiefe:2:${place}:m${m}:${fine}`,
        substance: 'grundloch-restwand',
      }
    }
    // Klausurniveau: rückwärts zur größten Gewindelänge, dann entscheiden
    const wall = Math.round(m * rng.pick([2.5, 3, 3.5])) + runout
    const rest = rng.pick([3, 4, 5])
    const most = maxThread(wall, rest, x)
    const max = ratToNumber(most)
    const fits = rng.chance(0.5)
    const need = Math.round(max * (fits ? rng.pick([0.75, 0.85]) : rng.pick([1.15, 1.3])))
    if (max < 1.2 * m || need < m || Math.abs(need / max - 1) < 0.08) return null
    const maxStep = maxStepOf(rng, x, { wall, rest, cone }, focus)
    const decide = fitsStepOf(rng, need, most, focus)
    const last: GuidedStep | null = fits
      ? depthStep(need, 'tiefe-bohren')
      : {
          id: 'tiefe-abhilfe',
          title: 'Abhilfe',
          question: 'Hinter der Wand ist Platz. Was ist die einfachste Lösung?',
          choices: konChoices(
            rng,
            { content: 'Das Loch ganz durch die Wand bohren' },
            rng.shuffle<KonWrong>([
              { content: 'Auf den Auslauf unter dem Gewinde verzichten', mis: 'kon-mis-sp-grund', why: ex('Dann setzt der Gewindebohrer auf, bevor das Gewinde lang genug ist. Nutze den Platz hinter der Wand.', 'Dann setzt der Gewindebohrer zu früh auf.') },
              { content: 'Das Gewinde tiefer schneiden als das Kernloch', mis: 'kon-mis-sp-tiefer' },
              { content: `Das Kernloch gleich mit ${mm(m)} bohren`, mis: 'kon-mis-sp-kernloch' },
              { content: 'Beim Bohren besonders gut auf die Tiefe achten', mis: 'kon-mis-sp-sorgfalt', why: ex('Auch genau gebohrt fehlt der Platz. Nutze, dass hinter der Wand nichts im Weg ist.', 'Auch genau gebohrt fehlt der Platz.') },
              { content: 'Den Grund des Kernlochs eben ausführen', mis: 'kon-mis-sp-flach', why: ex('Das braucht ein weiteres Werkzeug und spart nur die Höhe des Kegels. Nutze den Platz hinter der Wand.', 'Das braucht ein weiteres Werkzeug.') },
            ]),
            focus,
          ),
          hint: 'Wo darf der Gewindebohrer herauskommen?',
          explanation: ex('Geht das Loch durch, kann der Gewindebohrer hinten auslaufen. Auslauf, Kegel und Restwand brauchen dann keinen Platz mehr in der Wand.', 'Der Gewindebohrer läuft hinten frei heraus.'),
          cards: [HOLE],
        }
    const steps = [coneStep, maxStep, decide, last]
    if (!complete(steps, focus)) return null
    return {
      task: { ref, instruction: 'Passt das Gewinde in die Wand?', situation: `${place}: Die Wand ist ${mm(wall)} dick. ${given(x)} ${CONE_RULE}`, steps, cards, resultQuestion: 'Ergebnis:', resultText: `Höchstens ${mm(most)} Gewinde.\n${fits ? YES : NO}.`, ...(fits ? { resultFigure: figureOf(need, wall) } : {}) },
      form: `grundloch-tiefe:3:${place}:m${m}:${fits ? 'ja' : 'nein'}`,
      substance: `grundloch-${fits ? 'passt' : 'zu-dick'}`,
    }
  },
}

// ---------------------------------------------------------------- Zeichnung prüfen

export const NOTHING = 'Nichts, so lässt sich das Loch fertigen'
// Diese Fehler treffen auf das Bild zum Teil ebenfalls zu und stehen deshalb dort nicht zur Wahl (inhaltliche Prüfung, 29.12.2026)
const ALSO_TRUE: Readonly<Record<Bad, readonly Bad[]>> = { voll: [], flach: [], tiefer: ['voll', 'kegel'], kegel: ['voll', 'tiefer'] }
// Aussagen, die auf kein Bild zutreffen; sie füllen auf, wenn sonst zu wenige falsche Antworten blieben
const NEVER: readonly KonWrong[] = [
  { content: 'Unten gehört ein ebener Boden statt der Spitze hin', mis: 'kon-mis-sp-flach', why: ex('Der Grund des Lochs ist hier richtig gezeichnet. Schau weiter oben auf die dünnen Linien.', 'Der Grund ist hier richtig gezeichnet.') },
  { content: 'Das Kernloch ist so weit gezeichnet wie das Gewinde außen', mis: 'kon-mis-sp-kernloch', why: ex('Vergleiche die dicken Linien des Lochs mit den dünnen daneben: Liegen sie aufeinander?', 'Liegen dicke und dünne Linien aufeinander?') },
]
const FLAT_FIX: KonWrong = { content: 'Den Boden des Lochs eben zeichnen', mis: 'kon-mis-sp-flach' }
const WRONG_FIXES = (x: Metric, v: Bad): KonWrong[] => [
  { content: 'Den Gewindebohrer mit mehr Kraft eindrehen', mis: 'kon-mis-sp-sorgfalt', why: ex('Mit mehr Kraft bricht der Gewindebohrer ab. Geändert werden muss die Zeichnung.', 'Mit mehr Kraft bricht der Gewindebohrer ab.') },
  { content: `Das Kernloch gleich mit ${mm(x.m)} bohren`, mis: 'kon-mis-sp-kernloch' },
  ...(v === 'voll' ? [] : [{ content: 'Volles Gewinde bis ganz nach unten verlangen', mis: 'kon-mis-sp-grund' }]),
  ...(v === 'flach' ? [] : [FLAT_FIX]),
  ...(v === 'tiefer' ? [] : [{ content: 'Das Gewinde bis unter den Grund des Lochs verlängern', mis: 'kon-mis-sp-tiefer' }]),
]

const fehler: KonGenerator = {
  kind: 'grundloch-fehler',
  part: PART,
  weights: { 2: 4, 3: 4 },
  errors: ['kon-mis-sp-grund', 'kon-mis-sp-flach', 'kon-mis-sp-tiefer', 'kon-mis-sp-kernloch', 'kon-mis-sp-sorgfalt', 'kon-mis-sp-durchgang'],
  generate(level, rng, ref, focus) {
    const x = rng.pick(METRICS)
    const place = rng.pick(PLACES)
    const { thread, wall } = sizesOf(rng, x)
    const v: HoleVariant = level === 3 && rng.chance(0.25) ? 'gut' : rng.pick(BAD)
    const figure = holeId(x.m, thread, wall, v)
    const cards = [HOLE]
    const others = rng.shuffle(BAD.filter((b) => b !== v && (v === 'gut' || !ALSO_TRUE[v].includes(b))))
    const flawWrong = (b: Bad): KonWrong => ({ content: FLAWS[b].flaw, mis: FLAWS[b].mis, why: ex(`Schau noch einmal genau hin: Stimmt das für dieses Bild? ${FLAWS[b].pick.split('. ')[0]}.`, `${FLAWS[b].pick.split('. ')[0]}.`) })
    const nothing: KonWrong = v === 'gut' ? { content: '', mis: '' } : { content: NOTHING, mis: FLAWS[v].mis, why: ex(FLAWS[v].pick, `${FLAWS[v].pick.split('. ')[0]}.`) }
    const filler = others.length < 3 ? NEVER : []
    const wrongs = v === 'gut' ? others.map(flawWrong) : [...(level === 3 ? [nothing] : []), ...others.map(flawWrong), ...filler]
    const flaw: GuidedStep = {
      id: 'grundloch-pruefen',
      title: 'Zeichnung prüfen',
      question: level === 3 ? `${place}, Gewinde M${x.m}: Was stimmt an dieser Zeichnung nicht?` : `${place}, Gewinde M${x.m}: Welcher Fehler steckt in dieser Zeichnung?`,
      choices: konChoices(rng, { content: v === 'gut' ? NOTHING : FLAWS[v].flaw }, wrongs, focus),
      hint: 'Vergleiche drei Stellen: Ende des Gewindes, Ende des gleich weiten Lochs und Grund.',
      explanation: v === 'gut' ? ex('Das Gewinde endet über dem Ende des Kernlochs, und der Grund läuft spitz zu. Hier ist alles richtig.', 'Gewinde kürzer als das Kernloch, unten eine Spitze.') : ex(`${FLAWS[v].flaw}. ${level === 3 ? 'Überlege im nächsten Schritt, was das in der Werkstatt heißt.' : `${FLAWS[v].effect}.`}`, `${FLAWS[v].flaw}.`),
      cards,
      figure,
    }
    const steps: GuidedStep[] = [flaw]
    if (v === 'gut') {
      const why = rng.pick(WHYS.slice(0, 2))
      steps.push({ id: `grundloch-${why.id}`, title: why.title, question: why.question(x), choices: konChoices(rng, { content: why.correct }, why.wrongs, focus), hint: why.hint, explanation: why.explanation, cards, figure })
      const f = FOLLOW[1]
      steps.push({ id: `tiefe-${f.id}`, title: 'Einfacher', question: f.question, choices: konChoices(rng, { content: f.correct }, f.wrongs, focus), hint: f.hint, explanation: f.explanation, cards })
    } else {
      if (level === 3)
        steps.push({
          id: 'grundloch-folge',
          title: 'Folge',
          question: 'Was passiert in der Werkstatt, wenn man sich an diese Zeichnung hält?',
          choices: konChoices(
            rng,
            { content: FLAWS[v].effect },
            // „voll“ und „kegel“ haben ähnliche Folgen, nur eine davon steht zur Wahl; dazu ALSO_TRUE
            rng.shuffle<KonWrong>([
              ...BAD.filter((b) => b !== v && !ALSO_TRUE[v].includes(b) && !(FLAWS[b].mis === 'kon-mis-sp-grund' && FLAWS[v].mis === 'kon-mis-sp-grund')).map((b): KonWrong => ({ content: FLAWS[b].effect, mis: FLAWS[b].mis, why: ex('Das wäre die Folge eines anderen Fehlers. Schau noch einmal, was in diesem Bild falsch gezeichnet ist.', 'Das wäre die Folge eines anderen Fehlers.') })),
              { content: 'Das Kernloch wird zu weit, und die Schraube fällt heraus', mis: 'kon-mis-sp-kernloch', why: ex('Die Weite des Kernlochs stimmt hier. Schau auf Tiefe und Grund.', 'Die Weite des Kernlochs stimmt hier.') },
              { content: 'Nichts, wenn sorgfältig genug gearbeitet wird', mis: 'kon-mis-sp-sorgfalt' },
            ]),
            focus,
          ),
          hint: 'Geh die Werkzeuge der Reihe nach durch: erst Spiralbohrer, dann Gewindebohrer.',
          explanation: ex(`${FLAWS[v].effect}.`, `${FLAWS[v].effect}.`),
          cards,
          figure,
        })
      steps.push({
        id: 'grundloch-abhilfe',
        title: 'Abhilfe',
        question: 'Wie muss die Zeichnung geändert werden?',
        choices: konChoices(rng, { content: FLAWS[v].fix }, rng.shuffle(WRONG_FIXES(x, v)), focus),
        hint: 'Geh das Loch von oben nach unten durch: Können Spiralbohrer und Gewindebohrer beide so arbeiten?',
        explanation: ex(`${FLAWS[v].fix}. Dann passen die Werkzeuge ins Loch.`, `${FLAWS[v].fix}.`),
        cards,
        figure,
      })
    }
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Zeichnung prüfen', steps, cards, resultQuestion: 'So ist es richtig:', resultText: 'Das Gewinde endet über dem Ende des Kernlochs, darunter steht der Kegel.', resultFigure: holeId(x.m, thread, wall) },
      form: `grundloch-fehler:${level}:${place}:m${x.m}:${v}`,
      substance: `grundloch-fehler-${v}`,
    }
  },
}

export const SPAN_GEWINDE_GENERATORS: readonly KonGenerator[] = [bild, teile, tiefe, fehler]
