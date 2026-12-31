import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { ROLLINGS, type RollId, type Rolling, rollMixup } from '../formingKinds.ts'
import { crownId, fibreId, rollingId, rollingPlayId } from '../umFigures.ts'
import { showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Walzarten (M15 Schritt 8, Vorlesung FV-Um 4–7, Stoff docs/konstruktion/konstruktion-teil2.md 3.3):
// - um-walzart: Walzart am Bild erkennen, Bewegung und Drehsinn
// - um-walzprodukt: Produkte zuordnen, eines begründen
// - um-gewinde: gewalztes gegen geschnittenes Gewinde, Faserverlauf; ballige Walzen

const PART = 'einteilung'
export const [WALZEN, FASERN] = ['kon-walzarten', 'kon-faserverlauf']

const rollTargets = ROLLINGS.map((r) => ({ id: r.id, content: r.name }))
const moveOf = (r: Rolling): string => r.move
export function rollNameStep(rng: Rng, r: Rolling, focus?: string): GuidedStep {
  const wrong: KonWrong[] = [
    ...ROLLINGS.filter((x) => x.id !== r.id).map((x): KonWrong => ({ content: x.name, mis: rollMixup(r.id, x.id), why: x.test })),
    { content: 'Tiefziehen', mis: 'kon-mis-um-ziehen', why: ex('Dabei zieht ein Stempel ein Blech durch einen Ring. Siehst du hier einen Stempel?', 'Siehst du hier einen Stempel?') },
  ]
  return {
    id: 'um-walzart', title: 'Walzart', question: 'Welches Verfahren zeigt das Bild?', figure: rollingId(r.id),
    choices: konChoices(rng, { content: r.name }, wrong, focus),
    hint: 'Schau nur auf das Werkstück: Läuft es gerade durch, dreht es sich, oder macht es beides?',
    explanation: ex(`${r.move}. Danach heißt das Verfahren ${r.name}.`, `${r.move}.`),
    cards: [WALZEN],
  }
}
const SENSE = { gegen: 'Gegeneinander: Oben und unten laufen sie im Spalt in dieselbe Richtung', gleich: 'Beide im selben Drehsinn: Im Spalt laufen ihre Flächen aneinander vorbei' } as const
export function senseStep(rng: Rng, r: Rolling, focus?: string): GuidedStep {
  const other = r.sense === 'gegen' ? 'gleich' : 'gegen'
  const wrong: KonWrong[] = [
    { content: SENSE[other], mis: 'kon-mis-um-drehsinn', why: r.sense === 'gegen' ? ex('Stell dir einen Stift zwischen deinen Handflächen vor: Schieben beide aneinander vorbei, dreht er sich nur. Soll er sich hier drehen?', 'Soll sich das Werkstück hier um sich selbst drehen?') : ex('Laufen beide Flächen im Spalt in dieselbe Richtung, schieben sie das Werkstück nur hindurch. Soll es hier nur durchlaufen?', 'Soll das Werkstück hier nur durchlaufen?') },
    { content: 'Eine Walze steht still, nur die andere dreht sich und zieht das Werkstück mit', mis: 'kon-mis-um-drehsinn', why: ex('Dann würde das Werkstück an der stehenden Walze schleifen. Beide Walzen arbeiten mit.', 'Dann würde das Werkstück an einer Walze schleifen.') },
    { content: 'Der Drehsinn ist egal, es kommt nur auf den Druck der beiden Walzen an', mis: 'kon-mis-um-drehsinn', why: ex('Die Walzen bewegen das Werkstück durch Reibung. Wohin es sich bewegt, hängt davon ab, wie sie sich drehen.', 'Die Walzen bewegen das Werkstück durch Reibung.') },
  ]
  return {
    id: 'um-drehsinn', title: 'Drehsinn', question: 'Wie müssen sich die beiden Walzen drehen?',
    choices: konChoices(rng, { content: SENSE[r.sense] }, wrong, focus),
    hint: 'Leg einen Stift zwischen deine Hände. Schieb beide Hände nach vorn, dann eine vor und eine zurück. Was macht der Stift?',
    explanation: r.sense === 'gegen' ? ex('Das Werkstück soll gerade durch den Spalt laufen. Dafür müssen es beide Walzen in dieselbe Richtung ziehen, sie drehen sich also gegeneinander.', 'Beide ziehen in dieselbe Richtung, also drehen sie sich gegeneinander.') : ex('Das Werkstück soll sich um sich selbst drehen. Dafür müssen die Flächen auf beiden Seiten in entgegengesetzte Richtungen laufen, beide Walzen drehen sich also im selben Sinn.', 'Das Werkstück dreht sich, also laufen beide Walzen im selben Sinn.'),
    cards: [WALZEN],
  }
}
const products = ROLLINGS.flatMap((r) => r.products.map((p) => ({ ...p, roll: r })))
type Product = (typeof products)[number]
export const productRow = (p: Product): MatchRow => ({ id: p.id, content: p.name, answer: p.roll.id, traps: ROLLINGS.filter((r) => r.id !== p.roll.id).map((r) => rowTrap(r.id, rollMixup(p.roll.id, r.id), r.test)) })
export function drawProducts(rng: Rng, count: number): Product[] {
  const of = (id: RollId) => rng.shuffle(products.filter((p) => p.roll.id === id))
  const [l, q, s] = [of('laengs'), of('quer'), of('schraeg')]
  return rng.shuffle([l[0], q[0], s[0], ...rng.shuffle([l[1], q[1], l[2]]).slice(0, count - 3)])
}
export const productStep = (list: readonly Product[]): GuidedStep => ({
  id: 'um-produkte', title: 'Produkte', question: 'Mit welcher Walzart entsteht das?', choices: [],
  match: { rows: list.map(productRow), targets: rollTargets },
  hint: 'Wie muss sich das Werkstück bewegen, damit diese Form entsteht?',
  explanation: ex(list.map((p) => `${p.name}: ${p.roll.name}. ${p.why}.`).join('\n'), list.map((p) => `${p.name}: ${p.roll.name}.`).join('\n')),
  cards: [WALZEN],
})

const walzart: KonGenerator = {
  kind: 'um-walzart',
  part: PART,
  weights: { 1: 1, 2: 1 },
  errors: ['kon-mis-um-quer', 'kon-mis-um-schraeg', 'kon-mis-um-ziehen', 'kon-mis-um-drehsinn'],
  generate(level, rng, ref, focus) {
    const r = rng.pick(ROLLINGS)
    const list = level === 1 ? [] : drawProducts(rng, 4)
    const steps = [rollNameStep(rng, r, focus), senseStep(rng, r, focus), ...(level === 1 ? [] : [productStep(list)])]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Walzart erkennen', situation: 'Zwei Walzen formen ein Werkstück um.', steps, cards: [WALZEN], resultQuestion: 'Im Bild:', resultText: `${r.name}: ${moveOf(r)}`, resultFigure: rollingPlayId(r.id) },
      form: `um-walzart:${level}:${r.id}${list.length ? `:${list.map((p) => p.id).sort().join('-')}` : ''}`,
      substance: `um-walzart-${r.id}`,
    }
  },
}

// Welches Bild zeigt die Walzart zu diesem Produkt?
export function rollPictureStep(rng: Rng, p: Product, focus?: string): GuidedStep {
  const picture = (r: Rolling) => ({ content: r.seen, figure: rollingId(r.id) })
  return {
    id: 'um-walzbild', title: 'Bild wählen', question: `Welches Bild passt zu diesem Produkt: ${p.name}?`,
    choices: konChoices(rng, picture(p.roll), ROLLINGS.filter((r) => r.id !== p.roll.id).map((r): KonWrong => ({ ...picture(r), mis: rollMixup(p.roll.id, r.id), why: r.test })), focus),
    hint: 'Wie muss sich das Werkstück bewegen, damit diese Form entsteht?',
    explanation: ex(`${p.why}. Das ist ${p.roll.name}.`, `${p.why}.`),
    cards: [WALZEN],
  }
}

// ---------------------------------------------------------------- Fasern und ballige Walzen

type Why = { readonly id: string; readonly question: string; readonly figure?: string; readonly correct: string; readonly wrong: readonly KonWrong[]; readonly hint: string; readonly explanation: GuidedStep['explanation']; readonly card: string }
export const ROLL_WHYS: readonly Why[] = [
  {
    id: 'wechsellast', question: 'Eine Schraube wird ständig wechselnd belastet. Warum hält ein gewalztes Gewinde länger als ein geschnittenes?', card: FASERN,
    correct: 'Die Fasern laufen durch, und der Grund ist glatt und fest',
    wrong: [
      { content: 'Beim Walzen bleibt mehr Zunder zurück, der die Flanken schützt', mis: 'kon-mis-um-genau', why: ex('Gewinde walzt man meist kalt. Entsteht dabei Zunder, und würde er überhaupt schützen?', 'Entsteht beim kalten Walzen Zunder?') },
      { content: 'Beim Walzen wird das Gewinde weicher und gibt nach', mis: 'kon-mis-um-verfestigung' },
      { content: 'Beim Walzen fallen Späne an, die den Gewindegrund auffüllen', mis: 'kon-mis-um-faser', why: ex('Späne entstehen nur, wenn eine Schneide etwas abtrennt. Was machen die Walzen mit dem Werkstoff?', 'Trennen die Walzen überhaupt etwas ab?') },
      { content: 'Es hält gar nicht länger, denn das Quetschen schwächt den Werkstoff', mis: 'kon-mis-um-faser' },
    ],
    hint: 'Risse beginnen am Grund des Gewindes. Wie sieht es dort aus, wenn geschnitten und wenn gedrückt wurde?',
    explanation: ex('Beim Schneiden werden die Fasern des Werkstoffs an jeder Flanke durchtrennt. Beim Walzen werden sie nur umgelenkt und laufen durch. Dazu kommt ein glatter, verfestigter Grund. Dort beginnen Risse, und genau dort ist das gewalzte Gewinde besser.', 'Fasern nicht durchtrennt, Grund glatt und verfestigt.'),
  },
  {
    id: 'ballig', question: 'Warum schleift man Walzen für breite Bänder in der Mitte etwas dicker?', card: WALZEN, figure: crownId('zylinder'),
    correct: 'Damit der Spalt trotz durchgebogener Walzen gleich weit bleibt',
    wrong: [
      { content: 'Damit das Band in der Mitte dünner wird als am Rand', mis: 'kon-mis-um-ballig', why: ex('Das wäre so, wenn die Walzen völlig starr wären. Schau dir an, was unter Last mit ihnen geschieht.', 'Das gälte nur für völlig starre Walzen.') },
      { content: 'Damit das Band in der Mitte schneller läuft und nicht hängen bleibt', mis: 'kon-mis-um-ballig', why: ex('Das ganze Band hängt zusammen und läuft überall etwa gleich schnell. Es geht um seine Dicke.', 'Es geht um die Dicke des Bands.') },
      { content: 'Damit die Walzen leichter sind und weniger Kraft brauchen', mis: 'kon-mis-um-ballig', why: ex('Mit einer dickeren Mitte werden Walzen schwerer. Denk an die Kraft, die das Band auf sie ausübt.', 'Dicker heißt schwerer.') },
      { content: 'Damit sich die Walzen im selben Drehsinn drehen können', mis: 'kon-mis-um-drehsinn', why: ex('Der Drehsinn hängt nicht von der Form der Walzen ab. Es geht darum, was die Kraft des Bands mit ihnen macht.', 'Der Drehsinn hängt nicht von der Form ab.') },
    ],
    hint: 'Eine lange Walze ist nur an ihren Enden gelagert. Was geschieht in der Mitte, wenn das Band stark dagegen drückt?',
    explanation: ex('Das Band drückt die Walzen auseinander. Gelagert sind sie nur an den Enden, also biegen sie sich in der Mitte weg. Mit zylindrischen Walzen bliebe das Band dort dicker. Eine etwas dickere (ballige) Mitte gleicht die Durchbiegung aus.', 'Die ballige Form gleicht die Durchbiegung aus.'),
  },
  {
    id: 'rohr', question: 'Ein nahtloses Rohr beginnt als voller Block. Was geschieht in den beiden Verfahren nacheinander?', card: WALZEN,
    correct: 'Erst wird der Block beim Schrägwalzen hohl, dann wird er zum dünnen Rohr gestreckt',
    wrong: [
      { content: 'Erst wird ein Blech rund gebogen, dann wird die Naht glatt gewalzt', mis: 'kon-mis-um-schraeg', why: ex('Dann hätte das Rohr eine Naht. Hier beginnt es als voller Block.', 'Dann hätte das Rohr eine Naht.') },
      { content: 'Erst wird der Block gestreckt, dann wird die lange Stange auf ganzer Länge ausgebohrt', mis: 'kon-mis-um-schraeg', why: ex('Gebohrt wird hier nichts, der ganze Werkstoff bleibt im Rohr. Welche Walzart dreht und schiebt den Block zugleich?', 'Gebohrt wird hier nichts.') },
      { content: 'Beides geschieht beim Längswalzen: Der Block läuft gerade durch und wird dabei hohl', mis: 'kon-mis-um-schraeg', why: ex('Beim geraden Durchlaufen bleibt ein voller Block voll. Was fehlt, damit innen ein Loch entsteht?', 'Beim geraden Durchlaufen bleibt der Block voll.') },
    ],
    hint: 'Vergleiche den vollen Block mit dem fertigen Rohr: Zwei Dinge sind anders, also braucht es zwei Schritte.',
    explanation: ex('Schräg gestellte Walzen drehen den heißen Block und schieben ihn zugleich vorwärts, über einen Dorn. So entsteht ein dickwandiger Hohlkörper. Ein zweites Verfahren streckt ihn, bis die Wand dünn genug ist.', 'Erst lochen, dann strecken.'),
  },
]
export const rollWhyStep = (rng: Rng, w: Why, focus?: string): GuidedStep => ({ id: 'um-walzgrund', title: 'Begründung', question: w.question, choices: konChoices(rng, { content: w.correct }, rng.shuffle(w.wrong), focus), hint: w.hint, explanation: w.explanation, cards: [w.card], ...(w.figure ? { figure: w.figure } : {}) })

// Wie wurde dieses Gewinde hergestellt? Verfahren und Begründung müssen zum Bild passen
export function fibreStep(rng: Rng, shown: 'gewalzt' | 'geschnitten', focus?: string): GuidedStep {
  const seen = { gewalzt: 'die Linien folgen den Zähnen', geschnitten: 'die Linien enden an den Zähnen' } as const
  const say = (made: 'gewalzt' | 'geschnitten', look: 'gewalzt' | 'geschnitten') => `${made === 'gewalzt' ? 'Gewalzt' : 'Geschnitten'}, denn ${seen[look]}`
  const other = shown === 'gewalzt' ? 'geschnitten' : 'gewalzt'
  const look = ex('Verfolge eine Linie von links nach rechts. Was geschieht mit ihr an den Zähnen?', 'Verfolge eine Linie von links nach rechts.')
  return {
    id: 'um-faserbild', title: 'Faserverlauf', question: 'Wie wurde dieses Gewinde hergestellt?', figure: fibreId(shown),
    choices: konChoices(rng, { content: say(shown, shown) }, [
      { content: say(other, shown), mis: 'kon-mis-um-faser' },
      { content: say(other, other), mis: 'kon-mis-um-faser', why: look },
      { content: say(shown, other), mis: 'kon-mis-um-faser', why: look },
    ], focus),
    hint: 'Die Linien zeigen die Fasern des Werkstoffs. Eine Schneide nimmt Werkstoff weg, eine Rolle schiebt ihn zur Seite.',
    explanation: ex('Umformen lenkt die Fasern um, deshalb folgen sie dem Gewinde. Schneiden nimmt Werkstoff weg, deshalb enden sie an den Flanken.', 'Walzen lenkt Fasern um, Schneiden trennt sie durch.'),
    cards: [FASERN],
  }
}

const THREADS = [
  { id: 'schraube', text: 'Eine Schraube für ein Motorrad' }, { id: 'rad', text: 'Ein Radbolzen' }, { id: 'pleuel', text: 'Eine Schraube im Motor' }, { id: 'stange', text: 'Eine Gewindestange für ein Regal' }, { id: 'zylinder', text: 'Eine Schraube für einen Zylinderkopf' },
] as const
const gewinde: KonGenerator = {
  kind: 'um-gewinde',
  part: PART,
  weights: { 3: 1.5 },
  errors: ['kon-mis-um-faser', 'kon-mis-um-genau', 'kon-mis-um-verfestigung', 'kon-mis-um-ballig', 'kon-mis-um-drehsinn', 'kon-mis-um-schraeg', 'kon-mis-um-quer'],
  generate(level, rng, ref, focus) {
    const p = rng.pick(products)
    const w = rng.pick(ROLL_WHYS)
    // die Begründung zum Rohr erklärt das Schrägwalzen, danach wäre ein Rohr geschenkt
    const list = w.id === 'rohr' ? drawProducts(rng, 5).filter((x) => x.roll.id !== 'schraeg') : drawProducts(rng, 4)
    const thread = w.id === 'wechsellast'
    // das Bild zum Produkt darf nicht schon im Zuordnen stehen
    if (list.includes(p) || (w.id === 'rohr' && p.roll.id === 'schraeg')) return null
    const job = rng.pick(THREADS)
    const steps = [...(thread ? [fibreStep(rng, rng.chance(0.5) ? 'gewalzt' : 'geschnitten', focus)] : [rollPictureStep(rng, p, focus)]), rollWhyStep(rng, w, focus), productStep(list)]
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: thread ? 'Gewinde walzen oder schneiden' : 'Walzen verstehen',
        ...(thread ? { situation: `${job.text} bekommt ihr Gewinde durch Walzen oder durch Schneiden. Die Bilder zeigen es im Schnitt.`.replace('Ein Radbolzen bekommt ihr', 'Ein Radbolzen bekommt sein') } : {}),
        steps,
        cards: thread ? [FASERN, WALZEN] : [WALZEN],
        resultQuestion: 'Merke:',
        resultText: thread ? 'Gewalzt: Die Fasern laufen durch, der Grund ist glatt und verfestigt' : w.correct,
        resultFigure: thread ? fibreId('gewalzt') : w.id === 'ballig' ? crownId('ballig') : rollingPlayId(p.roll.id),
      },
      form: `um-gewinde:${level}:${thread ? job.id : p.id}-${w.id}:${list.map((x) => x.id).sort().join('-')}`,
      substance: `um-gewinde-${w.id}`,
    }
  },
}

export const UM_WALZEN_GENERATORS: readonly KonGenerator[] = [walzart, gewinde]
