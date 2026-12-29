import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratAdd, ratDiv, ratMul, ratSub, ratToNumber } from '../../rational.ts'
import { chamferFigureId } from '../assemblyFigures.ts'
import { centTex, countTex, euroTex, moneyNumber, moneyTex, numberTex, withUnit } from '../format.ts'
import { type Edge, EDGE_NAME, EDGE_SHARE, joinTime } from '../joining.ts'
import { JOINTS, jointId, tilesId } from '../joints.ts'
import { type Amount, amountStep, complete } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices } from './shared.ts'
import { spotGenerators } from './spots.ts'

// Leicht fügen (M15 Schritt 3a), Unterthema „Leicht fügen“:
// - fuege-bild, fuege-stelle: Bild wählen, ungünstige Stelle finden (spots.ts)
// - fuegezeit: Zeit mit Fase, umrechnen, Ersparnis je Gerät und im Jahr (auch frei)

// ---------------------------------------------------------------- Bild wählen, Stelle antippen, Abhilfe

const STELLEN = spotGenerators({
  key: 'fuege',
  part: 'fuegen',
  spots: JOINTS,
  cardOf: (j) => (j.id === 'fase' ? 'kon-fuegezeit' : ['absatz', 'langloch', 'fuegeweg'].includes(j.id) ? 'kon-fuegen' : 'kon-montageregeln'),
  baseCard: 'kon-montageregeln',
  pickCards: ['kon-montageregeln', 'kon-fuegen'],
  oneId: jointId,
  manyId: tilesId,
  weights: { pick: { 1: 4, 2: 2 }, find: { 2: 4, 3: 5 } },
  text: {
    pickTitle: 'Montagegerecht?',
    pickQuestion: 'Nur eine dieser vier Stellen ist montagegerecht gestaltet. Welche?',
    pickHint: 'Such bei jedem Bild, was beim Zusammenbauen stört.',
    pickInstruction: 'Welche Stelle ist montagegerecht?',
    imagine: 'Stell dir vor, du baust das zusammen',
    pickExplanation: 'Hier stört beim Zusammenbauen nichts. Bei den anderen Bildern stört etwas',
    pickShort: 'Bei den anderen drei Bildern stört etwas beim Zusammenbauen.',
    whyQuestion: 'Warum ist diese Ausführung besser für die Montage?',
    whyHint: 'Stell dir vor, du baust es selbst zusammen. Welcher Griff wird leichter?',
    findQuestion: 'Welche Stelle ist ungünstig für die Montage?',
    findHint: 'Geh jede Stelle durch: Wo muss man genau zielen, umständlich greifen, suchen oder heben?',
    findExplanation: 'An den anderen Stellen stört nichts.',
    fixQuestion: 'Wie machst du diese Stelle montagegerecht?',
    fixHint: 'Ändere die Gestalt so, dass der mühsame Griff wegfällt.',
    result: 'So wird es montagegerecht:',
  },
})

// ---------------------------------------------------------------- Fügezeit

export const PINS = [
  { id: 'passstift', name: 'Passstift', many: 'Passstifte' },
  { id: 'bolzen', name: 'Bolzen', many: 'Bolzen' },
  { id: 'zapfen', name: 'Zapfen', many: 'Zapfen' },
  { id: 'steckachse', name: 'Achsstift', many: 'Achsstifte' },
  { id: 'duebel', name: 'Metalldübel', many: 'Metalldübel' },
  { id: 'kontaktstift', name: 'Kontaktstift', many: 'Kontaktstifte' },
] as const
export const DEVICES = ['Pumpen', 'Getriebe', 'Steuerkästen', 'Drucker', 'Kaffeemaschinen', 'Waagen'] as const
export const SHARES = 'Verglichen mit scharfkantigen Teilen ($100\\,\\%$) dauert das Fügen mit angefaster Bohrung $70\\,\\%$ und mit angefastem Stift $60\\,\\%$ der Zeit.'
const share = (edge: Edge) => rat(EDGE_SHARE[edge], 100)
export const secTex = (r: Rational) => withUnit(ratToNumber(r), 's')
const other = (edge: Edge): Edge => (edge === 'stift' ? 'bohrung' : 'stift')
const edgeText = (edge: Edge) => (edge === 'stift' ? 'mit angefastem Stift' : 'mit angefaster Bohrung')
const dec = (r: Rational) => numberTex(ratToNumber(r))
const eq = (r: Rational, digits = 2) => (Math.abs(ratToNumber(r) * 10 ** digits - Math.round(ratToNumber(r) * 10 ** digits)) < 1e-9 ? '=' : '\\approx')

// Zeit mit Fase aus der Zeit ohne
function chamferStep(rng: Rng, sharp: Rational, edge: Edge, spec: { readonly id: string; readonly known?: Rational; readonly figure?: string }, focus?: string): GuidedStep | null {
  const right = joinTime(sharp, edge)
  const wrongs: Amount[] = [
    ...(spec.known ? [{ rule: 'kon-fuege-basis', value: ratMul(spec.known, share(edge)) }] : []),
    { rule: 'kon-fuegezeit', value: joinTime(sharp, other(edge)) },
    { rule: 'kon-fuege-abgezogen', value: ratSub(sharp, right) },
    { rule: 'kon-fuege-mal', value: ratDiv(sharp, share(edge)) },
  ]
  return amountStep(
    rng,
    {
      id: spec.id,
      title: `Zeit ${edgeText(edge)}`,
      question: `Wie lange dauert das Fügen ${edgeText(edge)}?`,
      correct: right,
      unit: 's',
      wrongs,
      hint: 'Die Prozentzahl gilt für die Zeit mit scharfen Kanten.',
      explanation: ex(`${EDGE_NAME[edge]} heißt: Es bleiben $${EDGE_SHARE[edge]}\\,\\%$ der Zeit mit scharfen Kanten. $${dec(share(edge))} \\cdot ${dec(sharp)}\\,\\text{s} = ${dec(right)}\\,\\text{s}$.`, `$${dec(share(edge))} \\cdot ${dec(sharp)}\\,\\text{s} = ${dec(right)}\\,\\text{s}$.`),
      cards: ['kon-fuegezeit'],
      figure: spec.figure ?? chamferFigureId,
    },
    focus,
  )
}

const whyChamfer = (rng: Rng, focus?: string): GuidedStep => ({
  id: 'fase-warum',
  title: 'Warum schneller?',
  question: 'Warum geht das Fügen mit einer Fase schneller?',
  choices: konChoices(
    rng,
    { content: rng.pick(['Die Schräge lenkt den Stift von selbst in die Mitte der Bohrung', 'Man muss die Bohrung nicht genau treffen', 'Die Schräge führt den Stift hinein']) },
    rng.shuffle<KonWrong>([
      { content: 'Der Stift muss nicht mehr so tief hinein', mis: 'kon-mis-mo-fuegeweg', why: ex('Die Fase ändert nur den Rand. Der Stift geht genauso tief hinein wie vorher.', 'Der Stift geht genauso tief hinein wie vorher.') },
      { content: 'Stift und Bohrung haben danach überall mehr Spiel', mis: 'kon-mis-mo-fase', why: ex('Die Fase sitzt nur am Rand. Weiter innen passt der Stift genauso eng wie vorher.', 'Weiter innen passt der Stift genauso eng.') },
      { content: 'Man fügt dadurch zwei Stellen gleichzeitig', mis: 'kon-mis-mo-gleichzeitig', why: ex('Eine Fase ändert nichts an der Zahl der Stellen. Und zwei zugleich wären schwerer, nicht leichter.', 'Zwei Stellen zugleich wären schwerer.') },
      { content: 'Sie geht nicht schneller, eine Fase ist nur Verzierung', mis: 'kon-mis-mo-fase' },
    ]),
    focus,
  ),
  hint: 'Denk an den ersten Augenblick, wenn der Stift die Bohrung sucht.',
  explanation: ex('Mit scharfen Kanten muss die Mitte des Stifts ganz genau über der Mitte der Bohrung stehen. Mit einer Fase darf er etwas danebenliegen, die Schräge schiebt ihn von selbst in die Mitte.', 'Die Fase verzeiht kleine Fehler beim Zielen.'),
  cards: ['kon-fuegezeit'],
})

export const PER_YEAR = [6000, 9000, 12_000, 18_000, 24_000, 30_000, 36_000]
export const WAGES = [36, 40, 45, 48, 54]

// Ersparnis je Gerät (s) → im Jahr (h) → in Euro. single: Ersparnis je einzelner Stelle, spent: neue Zeit je Gerät (als Fehler)
export function yearSteps(rng: Rng, spec: { readonly perDevice: Rational; readonly single: Rational; readonly spent: Rational; readonly count: number; readonly wage: number; readonly singleRule: string; readonly cards: readonly string[]; readonly figure?: string }, focus?: string): (GuidedStep | null)[] {
  const { perDevice, single, spent, count, wage, singleRule, cards, figure } = spec
  const toHours = (seconds: Rational) => ratDiv(ratMul(seconds, rat(count)), rat(3600))
  const hours = toHours(perDevice)
  const money = ratMul(hours, rat(wage))
  const hoursTerm = eq(hours) === '=' ? dec(hours) : `\\frac{${dec(ratMul(perDevice, rat(count)))}}{3600}`
  return [
    amountStep(
      rng,
      {
        id: 'ersparnis-stunden',
        title: 'Zeit im Jahr',
        question: `Wie viele Stunden spart das bei ${countTex(count)} im Jahr?`,
        correct: hours,
        unit: 'h',
        wrongs: rng.shuffle<Amount>([
          { rule: 'kon-zeit-stunden', value: ratMul(hours, rat(60)) },
          { rule: singleRule, value: toHours(single) },
          { rule: 'kon-fuege-neu', value: toHours(spent) },
          { rule: 'kon-zeit-minuten', value: ratMul(hours, rat(60, 100)), why: ex('Beim Umrechnen hat eine Einheit bei dir $100$ Teile. Eine Minute hat $60$ Sekunden, eine Stunde $60$ Minuten.', 'Eine Stunde hat $60$ Minuten, nicht $100$.') },
        ]),
        hint: 'Erst alle Sekunden im Jahr, dann in Stunden: Eine Stunde hat $3600$ Sekunden.',
        explanation: ex(`$${numberTex(count, 0)} \\cdot ${dec(perDevice)}\\,\\text{s} = ${dec(ratMul(perDevice, rat(count)))}\\,\\text{s}$. Geteilt durch $3600$ sind das $${eq(hours) === '=' ? '' : '\\approx '}${dec(hours)}\\,\\text{h}$.`, `$\\frac{${numberTex(count, 0)} \\cdot ${dec(perDevice)}}{3600} ${eq(hours)} ${dec(hours)}\\,\\text{h}$.`),
        cards,
        figure,
      },
      focus,
    ),
    amountStep(
      rng,
      {
        id: 'ersparnis-euro',
        title: 'Geld im Jahr',
        question: `Eine Stunde Montage kostet ${euroTex(wage)}. Wie viel Geld spart das im Jahr?`,
        correct: money,
        unit: 'jahr',
        wrongs: rng.shuffle<Amount>([
          { rule: singleRule, value: ratMul(toHours(single), rat(wage)) },
          { rule: 'kon-zeit-stunden', value: ratMul(money, rat(60)) },
          { rule: 'kon-fuege-neu', value: ratMul(toHours(spent), rat(wage)), why: ex('So viel kostet die Zeit, die noch gebraucht wird. Gefragt ist, was gegenüber vorher wegfällt.', 'Gefragt ist, was gegenüber vorher wegfällt.') },
          { rule: 'kon-zeit-minuten', value: ratMul(money, rat(60, 100)), why: ex('Beim Umrechnen hat eine Einheit bei dir $100$ Teile. Eine Minute hat $60$ Sekunden, eine Stunde $60$ Minuten.', 'Eine Stunde hat $60$ Minuten, nicht $100$.') },
        ]),
        hint: 'Stunden im Jahr mal Kosten einer Stunde.',
        // gerundete Stunden ergäben nicht genau den Betrag: dann mit dem Bruch rechnen
        explanation: ex(
          `${eq(hours) === '=' ? '' : 'Mit der ungerundeten Zeit gerechnet: '}$${hoursTerm} \\cdot ${wage} ${eq(money)} ${moneyNumber(money)}$\u00a0€ im Jahr.`,
          `$${hoursTerm} \\cdot ${wage} ${eq(money)} ${moneyNumber(money)}$\u00a0€.`,
        ),
        cards,
        figure,
      },
      focus,
    ),
  ]
}

// Ersparnis je Gerät durch die Fase
export function deviceStepOf(rng: Rng, spec: { readonly many: string; readonly n: number; readonly sharp: Rational; readonly edge: Edge }, focus?: string): GuidedStep | null {
  const { many, n, sharp, edge } = spec
  const after = joinTime(sharp, edge)
  const single = ratSub(sharp, after)
  const perDevice = ratMul(single, rat(n))
  return amountStep(
    rng,
    {
      id: 'ersparnis-geraet',
      title: 'Ersparnis je Gerät',
      question: `In jedem Gerät stecken $${n}$ ${many}. Wie viel Zeit spart die Fase je Gerät?`,
      correct: perDevice,
      unit: 's',
      wrongs: [
        { rule: 'kon-fuege-einer', value: single },
        { rule: 'kon-fuege-neu', value: ratMul(after, rat(n)) },
        { rule: 'kon-fuegezeit', value: ratMul(ratSub(sharp, joinTime(sharp, other(edge))), rat(n)) },
      ],
      hint: 'Die Ersparnis fällt an jeder Fügestelle an.',
      explanation: ex(`An jeder Stelle fallen $${dec(sharp)}\\,\\text{s} - ${dec(after)}\\,\\text{s} = ${dec(single)}\\,\\text{s}$ weg, an $${n}$ Stellen zusammen $${n} \\cdot ${dec(single)}\\,\\text{s} = ${dec(perDevice)}\\,\\text{s}$.`, `$${n} \\cdot ${dec(single)} = ${dec(perDevice)}\\,\\text{s}$.`),
      cards: ['kon-fuegezeit'],
    },
    focus,
  )
}

// Lohnt sich die Fase im Jahr? money: Ersparnis im Jahr (auch die eigene), cost: Preis je Fase in Cent
export function worthStepOf(rng: Rng, spec: { readonly money: number; readonly cost: number; readonly n: number; readonly count: number }, focus?: string): GuidedStep {
  const { money, cost, n, count } = spec
  const costYear = (cost * n * count) / 100
  const worth = costYear < money
  const text = {
    yes: 'Ja, die Montage wird um mehr billiger, als die Fasen kosten',
    no: 'Nein, die Fasen kosten mehr, als die Montage billiger wird',
    cheap: 'Nein, die Zeit für ein paar Stifte spielt für die Kosten nie eine Rolle',
    always: 'Ja, eine kürzere Fügezeit lohnt sich bei jedem Preis',
  }
  const compare = ex(`Rechne beide Seiten für ein ganzes Jahr aus: die Ersparnis und alle Fasen zusammen. Es sind $${n}$ Fasen je Gerät.`, 'Rechne beide Seiten für ein ganzes Jahr aus.')
  return {
    id: 'fase-lohnt',
    title: 'Lohnt sich die Fase?',
    question: `Jede Fase kostet ${centTex(cost)}. Lohnt sie sich?`,
    choices: konChoices(
      rng,
      { content: worth ? text.yes : text.no },
      [
        { content: worth ? text.no : text.yes, mis: 'kon-fuege-einer', why: compare },
        { content: text.cheap, mis: 'kon-mis-mo-teile-egal' },
        { content: text.always, mis: 'kon-mis-mo-ohne-preis', why: ex('Auch die Fase kostet Geld. Vergleiche ihren Preis mit dem, was sie spart.', 'Auch die Fase kostet Geld.') },
      ],
      focus,
    ),
    hint: `Wie viele Fasen sind es im Jahr, und was kosten sie zusammen?`,
    explanation: ex(`Im Jahr sind es $${numberTex(count, 0)} \\cdot ${n} = ${numberTex(count * n, 0)}$ Fasen, zusammen ${euroTex(costYear)}. Gespart werden ${moneyTex(money)} im Jahr.`, `Fasen: ${euroTex(costYear)}, Ersparnis: ${moneyTex(money)} im Jahr.`),
    cards: ['kon-fuegezeit'],
  }
}

const fuegezeit: KonGenerator = {
  kind: 'fuegezeit',
  part: 'fuegen',
  weights: { 1: 4, 2: 4, 3: 4 },
  free: true,
  errors: [
    'kon-fuegezeit', 'kon-fuege-abgezogen', 'kon-fuege-mal', 'kon-fuege-basis', 'kon-fuege-neu', 'kon-fuege-einer', 'kon-zeit-stunden', 'kon-zeit-minuten',
    'kon-mis-mo-fuegeweg', 'kon-mis-mo-fase', 'kon-mis-mo-gleichzeitig', 'kon-mis-mo-fase-seite', 'kon-mis-mo-teile-egal', 'kon-mis-mo-ohne-preis',
  ],
  generate(level, rng, ref, focus) {
    const pin = rng.pick(PINS)
    const edge = rng.pick(['bohrung', 'stift'] as const)
    const cards = ['kon-fuegezeit']
    const done = (task: { readonly instruction: string; readonly situation: string; readonly steps: readonly (GuidedStep | null)[]; readonly resultQuestion: string; readonly resultText: string }, form: string) => {
      if (!complete(task.steps, focus)) return null
      return { task: { ref, ...task, steps: task.steps, cards, resultFigure: chamferFigureId }, form: `fuegezeit:${level}:${form}`, substance: `fuegezeit-${pin.id}` }
    }
    if (level === 1) {
      const sharp = rat(rng.pick([4, 5, 6, 8, 9, 10, 12]))
      const compare = rng.chance(0.4)
      const steps = [chamferStep(rng, sharp, edge, { id: 'fuegezeit' }, focus), compare ? fastest(rng, focus) : whyChamfer(rng, focus)]
      return done(
        {
          instruction: `${pin.name} schneller fügen`,
          situation: `Ein ${pin.name} wird in eine Bohrung gesteckt. Sind beide Teile scharfkantig, dauert das ${secTex(sharp)}. ${SHARES} Jetzt wird ${edge === 'stift' ? 'der Stift' : 'die Bohrung'} angefast.`,
          steps,
          resultQuestion: `Zeit ${edgeText(edge)}:`,
          resultText: `${secTex(joinTime(sharp, edge))} statt ${secTex(sharp)}.`,
        },
        `${edge}:${pin.id}:${compare ? 'schnellste' : 'warum'}`,
      )
    }
    const sharp = rat(rng.pick([5, 10, 15, 20]), rng.pick([1, 2]))
    if (level === 2 && rng.chance(0.5)) {
      const from = other(edge)
      const known = joinTime(sharp, from)
      const back = amountStep(
        rng,
        {
          id: 'fuegezeit-scharf',
          title: 'Zeit mit scharfen Kanten',
          question: 'Wie lange würde das Fügen dauern, wenn beide Teile scharfkantig wären?',
          correct: sharp,
          unit: 's',
          wrongs: [
            { rule: 'kon-fuege-mal', value: ratMul(known, share(from)) },
            { rule: 'kon-fuegezeit', value: ratDiv(known, share(edge)) },
            { rule: 'kon-fuege-basis', value: ratMul(known, ratAdd(rat(1), ratSub(rat(1), share(from)))) },
            { rule: 'kon-fuege-abgezogen', value: ratDiv(known, ratSub(rat(1), share(from))) },
          ],
          hint: `Die gegebene Zeit sind $${EDGE_SHARE[from]}\\,\\%$. Gesucht sind $100\\,\\%$.`,
          explanation: ex(`${secTex(known)} sind $${EDGE_SHARE[from]}\\,\\%$ der gesuchten Zeit. Also teilen: $\\frac{${dec(known)}}{${dec(share(from))}} = ${dec(sharp)}\\,\\text{s}$.`, `$\\frac{${dec(known)}}{${dec(share(from))}} = ${dec(sharp)}\\,\\text{s}$.`),
          cards,
          figure: chamferFigureId,
        },
        focus,
      )
      return done(
        {
          instruction: 'Fase am anderen Teil',
          situation: `Bisher ist beim ${pin.name} nur ${from === 'stift' ? 'der Stift' : 'die Bohrung'} angefast, und das Fügen dauert ${secTex(known)}. ${SHARES} Künftig soll stattdessen nur ${edge === 'stift' ? 'der Stift' : 'die Bohrung'} angefast sein.`,
          steps: [back, chamferStep(rng, sharp, edge, { id: 'fuegezeit-neu', known }, focus)],
          resultQuestion: `Zeit ${edgeText(edge)}:`,
          resultText: `${secTex(joinTime(sharp, edge))} statt bisher ${secTex(known)}.`,
        },
        `umrechnen:${edge}:${pin.id}`,
      )
    }
    const n = rng.pick([3, 4, 5, 6, 8])
    const after = joinTime(sharp, edge)
    const single = ratSub(sharp, after)
    const perDevice = ratMul(single, rat(n))
    const singleStep = amountStep(
      rng,
      {
        id: 'ersparnis-stelle',
        title: 'Ersparnis je Stelle',
        question: 'Wie viel Zeit spart die Fase an einer Fügestelle?',
        correct: single,
        unit: 's',
        wrongs: [
          { rule: 'kon-fuege-neu', value: after },
          { rule: 'kon-fuegezeit', value: ratSub(sharp, joinTime(sharp, other(edge))) },
          { rule: 'kon-fuege-mal', value: ratSub(ratDiv(sharp, share(edge)), sharp) },
        ],
        hint: 'Erst die neue Zeit ausrechnen, dann mit der alten vergleichen.',
        explanation: ex(`Neu: $${dec(share(edge))} \\cdot ${dec(sharp)}\\,\\text{s} = ${dec(after)}\\,\\text{s}$. Gespart werden $${dec(sharp)}\\,\\text{s} - ${dec(after)}\\,\\text{s} = ${dec(single)}\\,\\text{s}$.`, `$${dec(sharp)} - ${dec(after)} = ${dec(single)}\\,\\text{s}$.`),
        cards,
        figure: chamferFigureId,
      },
      focus,
    )
    const deviceStep = deviceStepOf(rng, { many: pin.many, n, sharp, edge }, focus)
    if (level === 2)
      return done(
        {
          instruction: 'Was bringt die Fase?',
          situation: `${pin.many} werden in Bohrungen gesteckt. Mit scharfen Kanten dauert jeder ${secTex(sharp)}. ${SHARES} Künftig ist ${edge === 'stift' ? 'jeder Stift' : 'jede Bohrung'} angefast.`,
          steps: [singleStep, deviceStep],
          resultQuestion: 'Ersparnis je Gerät:',
          resultText: `${secTex(perDevice)} bei $${n}$ Fügestellen.`,
        },
        `geraet:${edge}:${pin.id}:${n}`,
      )
    // Klausurniveau: lohnt sich die Fase im Jahr?
    const count = rng.pick(PER_YEAR)
    const wage = rng.pick(WAGES)
    const money = (ratToNumber(perDevice) * count * wage) / 3600
    const worth = rng.chance(0.6)
    // Kosten der Fase je Stück in Cent, deutlich über oder unter der Ersparnis
    const breakEven = (100 * money) / (count * n)
    const cost = Math.max(1, Math.round(breakEven * (worth ? rng.pick([0.3, 0.5]) : rng.pick([1.8, 2.5]))))
    const costYear = (cost * n * count) / 100
    if (Math.abs(costYear / money - 1) < 0.25 || costYear < money !== worth) return null
    const device = rng.pick(DEVICES)
    const [hoursStep, moneyStep] = yearSteps(rng, { perDevice, single, spent: ratMul(after, rat(n)), count, wage, singleRule: 'kon-fuege-einer', cards }, focus)
    const decide = worthStepOf(rng, { money, cost, n, count }, focus)
    return done(
      {
        instruction: 'Lohnt sich die Fase?',
        situation: `In jedes Gerät (${device}) kommen $${n}$ ${pin.many}. Mit scharfen Kanten dauert jeder ${secTex(sharp)}. ${SHARES} Künftig soll ${edge === 'stift' ? 'jeder Stift' : 'jede Bohrung'} angefast sein.`,
        steps: [deviceStep, hoursStep, moneyStep, decide],
        resultQuestion: 'Im Jahr:',
        resultText: `Ersparnis ${moneyTex(money)}, Kosten der Fasen ${euroTex(costYear)}.\n${decide.choices.find((c) => c.correct)!.content}.`,
      },
      `jahr:${edge}:${pin.id}:${device}:${worth ? 'ja' : 'nein'}`,
    )
  },
}

const fastest = (rng: Rng, focus?: string): GuidedStep => ({
  id: 'fase-schnellste',
  title: 'Am schnellsten',
  question: 'Welche Ausführung ist am schnellsten gefügt?',
  choices: konChoices(
    rng,
    { content: rng.pick(['Nur der Stift ist angefast', 'Nur der Stift ist angefast, die Bohrung ist scharfkantig']) },
    [
      { content: 'Nur die Bohrung ist angefast, der Stift ist scharfkantig', mis: 'kon-mis-mo-fase-seite' },
      { content: 'Stift und Bohrung sind scharfkantig', mis: 'kon-mis-mo-fase' },
      { content: 'Alle drei sind gleich schnell', mis: 'kon-mis-mo-fase', why: ex('Vergleiche die drei Prozentzahlen in der Aufgabe.', 'Vergleiche die drei Prozentzahlen.') },
    ],
    focus,
  ),
  hint: 'Je kleiner die Prozentzahl, desto kürzer die Zeit.',
  explanation: ex('Mit angefastem Stift bleiben $60\\,\\%$ der Zeit, mit angefaster Bohrung $70\\,\\%$, mit scharfen Kanten $100\\,\\%$.', '$60\\,\\%$ ist die kleinste der drei Zahlen.'),
  cards: ['kon-fuegezeit'],
})

export const MONTAGE_FUEGEN_GENERATORS: readonly KonGenerator[] = [...STELLEN, fuegezeit]
