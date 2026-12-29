import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratToNumber } from '../../rational.ts'
import { COST_CHANGES, type CostChange, type Shift } from '../costCases.ts'
import { costLinesId, costPlayId, machinesId } from '../costFigures.ts'
import { type Comparison, type CostLine, type Machine, crossover, crossoverNumber, depreciation, fixedCosts, interest, lineOf, pricesFor, randomComparison, randomLines, randomScene } from '../costs.ts'
import { centNumber, centTex, countTex, euroTex, numberTex } from '../format.ts'
import { type Amount, amountStep, choiceStep, complete, costCase, limitStep, showsFocus, twoMachines } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices } from './shared.ts'

// Grenzstückzahl (M15 Schritt 2):
// - grenze-rechnen: Grundlagen mit glatten Zahlen, Vertiefung über Mehrkosten im Jahr und Ersparnis je Stück
// - grenze-rueckwaerts: aus der Grenzstückzahl zurück zu Fixkosten, variablen Kosten oder Höchstpreis
// - grenze-verschieben: Was ändert sich am Bild, und wohin wandert die Grenzstückzahl?
// - grenze-aenderung: dazu ausrechnen, wie groß sie danach ist

const CARDS = ['kon-grenzstueckzahl']
const SIDE = (rng: Rng) => rng.pick(['A', 'B'] as const)
const limitText = (a: CostLine, b: CostLine) => `Grenzstückzahl: ${countTex(crossover(a, b)!)} im Jahr\nDarunter ist A billiger, darüber B.`

const rechnen: KonGenerator = {
  kind: 'grenze-rechnen',
  part: 'vergleich',
  weights: { 1: 1.6, 2: 1.6 },
  errors: ['kon-grenz-summe', 'kon-grenz-eine', 'kon-grenz-fixsumme', 'kon-grenz-vorzeichen', 'kon-grenz-mal', 'kon-grenz-einheit', 'kon-mis-ko-seite', 'kon-mis-ko-kaufpreis', 'kon-mis-ko-automat', 'kon-var-teil'],
  free: true,
  generate(level, rng, ref, focus) {
    const c = costCase(rng)
    const side = SIDE(rng)
    let a: CostLine
    let b: CostLine
    let steps: (GuidedStep | null)[] = []
    let figure: string
    if (level === 1) {
      const lines = randomLines(rng)
      if (!lines) return null
      ;({ a, b } = lines)
      figure = machinesId('fv', 0, a, b)
      steps = [limitStep(rng, a, b, { figure }, focus)]
    } else {
      const pair = randomComparison(rng)
      if (!pair) return null
      a = lineOf(pair.a, pair.rate)
      b = lineOf(pair.b, pair.rate)
      figure = machinesId('flme', pair.rate, pair.a, pair.b)
      steps = [
        amountStep(
          rng,
          {
            id: 'mehrkosten', title: 'Mehrkosten im Jahr', question: 'Um wie viel sind die Fixkosten von B höher als die von A?', correct: rat(b.fixed - a.fixed), unit: 'jahr', figure,
            wrongs: [
              { rule: 'kon-grenz-fixsumme', value: rat(b.fixed + a.fixed) },
              { rule: 'kon-grenz-eine', value: rat(b.fixed), why: ex('Das sind alle Fixkosten von B. A kostet im Jahr aber auch etwas.', 'A kostet im Jahr auch etwas.') },
              { rule: 'kon-grenz-eine', value: rat(a.fixed), why: ex('Das sind die Fixkosten von A allein. Gefragt ist der Abstand zwischen beiden.', 'Gefragt ist der Abstand zwischen beiden.') },
            ],
            hint: 'Vergleiche die beiden Zahlen in der Zeile „Fixkosten im Jahr“.',
            explanation: ex(`$${numberTex(b.fixed)} - ${numberTex(a.fixed)} = ${numberTex(b.fixed - a.fixed)}$\u00a0€ im Jahr. So viel muss B durch ihre kleineren Kosten je Stück wieder hereinholen.`, `$${numberTex(b.fixed)} - ${numberTex(a.fixed)} = ${numberTex(b.fixed - a.fixed)}$\u00a0€ im Jahr`),
            cards: CARDS,
          },
          focus,
        ),
        savedStep(rng, pair.a, pair.b, figure, focus),
        limitStep(rng, a, b, { figure }, focus),
      ]
    }
    const scene = randomScene(rng, side, a, b)
    if (!scene) return null
    const { count } = scene
    steps.push(choiceStep(rng, a, b, count, figure, focus))
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Grenzstückzahl berechnen',
        situation: twoMachines(c, count),
        steps,
        cards: CARDS,
        resultQuestion: 'Der Vergleich:',
        resultText: `${limitText(a, b)}\nBei ${countTex(count)}: Maschine ${side}`,
        resultFigure: costPlayId(a, b, count),
      },
      form: `grenze-rechnen:${level}:${c.id}:${side}`,
      substance: `grenze-${c.id}`,
    }
  },
}

// Ersparnis je Stück aus Lohn, Material und Energie beider Maschinen
export function savedStep(rng: Rng, a: Machine, b: Machine, figure: string | undefined, focus?: string): GuidedStep | null {
  const sum = (m: Machine) => m.labour + m.material + m.energy
  const [x, y] = [sum(a), sum(b)]
  return amountStep(
    rng,
    {
      id: 'ersparnis', title: 'Ersparnis je Stück', question: 'Wie viel kostet ein Stück bei B weniger, wenn man nur die variablen Kosten vergleicht?', correct: rat(x - y, 100), unit: 'stueck', figure,
      wrongs: [
        { rule: 'kon-var-teil', value: rat(a.labour - b.labour, 100), why: ex('Das ist nur der gesparte Lohn. B braucht je Stück aber mehr Energie als A.', 'Das ist nur der gesparte Lohn. Und die Energie?') },
        { rule: 'kon-grenz-summe', value: rat(x + y, 100) },
        { rule: 'kon-grenz-eine', value: rat(y, 100), why: ex('Das sind die variablen Kosten von B allein. Gefragt ist der Abstand zu A.', 'Gefragt ist der Abstand zu A.') },
        { rule: 'kon-grenz-eine', value: rat(x, 100), why: ex('Das sind die variablen Kosten von A allein. Gefragt ist der Abstand zu B.', 'Gefragt ist der Abstand zu B.') },
      ],
      hint: 'Zähle für jede Maschine zusammen, was mit einem Stück dazukommt.',
      explanation: ex(`A: ${centTex(x)} je Stück, B: ${centTex(y)} je Stück. Mit jedem Stück spart B $${centNumber(x)} - ${centNumber(y)} = ${centNumber(x - y)}$\u00a0€.`, `$${centNumber(x)} - ${centNumber(y)} = ${centNumber(x - y)}$\u00a0€ je Stück`),
      cards: CARDS,
    },
    focus,
  )
}

// ---------------------------------------------------------------- Rückwärts

// Höchstpreis: Bei welchem Kaufpreis liegt die Grenzstückzahl genau bei der geplanten Menge? Alle Beträge glatt
function priceCase(rng: Rng): { a: CostLine; b: Machine; rate: number; count: number } | null {
  const rate = rng.int(4, 10)
  const years = rng.pick([5, 6, 8, 10, 12])
  const price = rng.pick(pricesFor(years, 60_000, 400_000))
  const count = rng.pick([4000, 5000, 6000, 8000, 10_000, 12_000, 15_000, 20_000, 25_000, 30_000, 40_000])
  const saved = rng.pick([30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 400])
  const other = 100 * rng.int(5, 40)
  const own = price / years + (price * rate) / 200 + other
  const fixedA = own - (count * saved) / 100
  if (fixedA < 0.25 * own || fixedA > 0.75 * own || fixedA % 50 !== 0) return null
  const unit = 10 * rng.int(Math.ceil(saved / 25), Math.ceil(saved / 8))
  return unit < 20 ? null : { a: { fixed: fixedA, unit: unit + saved, capacity: 0 }, b: { price, years, other, labour: unit, material: 0, energy: 0, capacity: 0 }, rate, count }
}

const rueckwaerts: KonGenerator = {
  kind: 'grenze-rueckwaerts',
  part: 'vergleich',
  weights: { 2: 1.2, 3: 1 },
  errors: ['kon-rueck-ohne', 'kon-grenz-eine', 'kon-grenz-summe', 'kon-grenz-vorzeichen', 'kon-grenz-fixsumme', 'kon-fix-teil', 'kon-zins-voll', 'kon-abschreibung-halb', 'kon-anschaffung-ganz', 'kon-mis-ko-seite', 'kon-mis-ko-kaufpreis', 'kon-mis-ko-automat'],
  free: true,
  generate(level, rng, ref, focus) {
    const c = costCase(rng)
    if (level === 3) {
      const found = priceCase(rng)
      if (!found) return null
      const { a, b, rate, count } = found
      const unitB = b.labour
      const most = fixedCosts(b, rate)
      const left = most - b.other
      const steps = [
        backFixedStep(rng, a, unitB, count, focus, 'Wie hoch dürfen die Fixkosten von B im Jahr höchstens sein, damit B bei dieser Menge nicht teurer ist als A?'),
        amountStep(
          rng,
          {
            id: 'hoechstpreis', title: 'Höchster Kaufpreis', question: 'Wie viel darf B dann in der Anschaffung höchstens kosten? Runde auf volle tausend Euro.', correct: rat(b.price), unit: 'euro', round: 1000,
            wrongs: [
              { rule: 'kon-fix-teil', value: rat(left * b.years), why: ex('Du hast alles, was im Jahr übrig bleibt, für die Abschreibung verplant. Mit dem Kaufpreis kommt aber noch etwas dazu.', 'Vom Kaufpreis hängt nicht nur die Abschreibung ab.') },
              { rule: 'kon-zins-voll', value: rat(100 * left * b.years, 100 + rate * b.years), why: ex('Hier steckt der Zins auf den vollen Kaufpreis drin. Gebunden ist im Mittel aber weniger.', 'Der Zins rechnet mit dem Wert, der im Mittel gebunden ist.') },
              { rule: 'kon-abschreibung-halb', value: rat(200 * left * b.years, 100 + rate * b.years), why: ex('Du hast auch bei der Abschreibung nur den halben Kaufpreis genommen. Halbiert wird nur beim Zins.', 'Halbiert wird nur beim Zins.') },
              { rule: 'kon-fix-teil', value: rat(200 * most * b.years, 200 + rate * b.years), why: ex('Die sonstigen Fixkosten von B fallen auch an. Sie sind nicht mehr für den Kauf da.', 'Zieh erst die sonstigen Fixkosten ab.') },
              { rule: 'kon-anschaffung-ganz', value: rat(left), why: ex('So viel bleibt in einem einzigen Jahr. Die Maschine arbeitet aber viele Jahre.', 'Das ist nur der Betrag eines Jahres.') },
            ],
            hint: 'Zieh zuerst die sonstigen Fixkosten ab. Wie viel Abschreibung und Zins bringt dann jeder Euro Kaufpreis im Jahr mit?',
            explanation: ex(
              `Für Abschreibung und Zins bleiben $${numberTex(most)} - ${numberTex(b.other)} = ${numberTex(left)}$\u00a0€ im Jahr.\nJeder Euro Kaufpreis bringt im Jahr $\\frac{1}{${b.years}}$ Abschreibung und $\\frac{${numberTex(rate / 100)}}{2}$ Zins mit.\n$\\frac{${numberTex(left)}}{\\frac{1}{${b.years}} + \\frac{${numberTex(rate / 100)}}{2}} = ${numberTex(b.price)}$\u00a0€`,
              `$\\frac{${numberTex(left)}}{\\frac{1}{${b.years}} + \\frac{${numberTex(rate / 100)}}{2}} = ${numberTex(b.price)}$\u00a0€`,
            ),
            cards: ['kon-abschreibung', 'kon-zins'],
          },
          focus,
        ),
      ]
      if (!complete(steps, focus)) return null
      const lineB: CostLine = { fixed: most, unit: unitB, capacity: 0 }
      return {
        task: {
          ref,
          instruction: 'Was darf die Maschine kosten?',
          situation: `${twoMachines(c, count)}\nA hat Fixkosten von ${euroTex(a.fixed)} im Jahr und variable Kosten von ${centTex(a.unit)} je Stück.\nFür B stehen fest: variable Kosten ${centTex(unitB)} je Stück, Nutzungsdauer $${b.years}$ Jahre, sonstige Fixkosten ${euroTex(b.other)} im Jahr. Der kalkulatorische Zinssatz beträgt $${rate}\\,\\%$.`,
          steps,
          cards: ['kon-grenzstueckzahl', 'kon-zins'],
          resultQuestion: 'Die Grenze für B:',
          resultText: `Fixkosten höchstens ${euroTex(most)} im Jahr, Kaufpreis höchstens ${euroTex(b.price)}`,
          resultFigure: costPlayId(a, lineB, count),
        },
        form: `grenze-rueckwaerts:3:${c.id}:${b.years}:${rate}`,
        substance: `rueck-${c.id}`,
      }
    }
    const lines = randomLines(rng)
    if (!lines) return null
    const { a, b } = lines
    const count = ratToNumber(crossover(a, b)!)
    const asked = rng.pick(['fix', 'variabel'] as const)
    const known = `Beide Maschinen kosten bei ${countTex(count)} im Jahr genau gleich viel. A hat Fixkosten von ${euroTex(a.fixed)} im Jahr und variable Kosten von ${centTex(a.unit)} je Stück.`
    const step = asked === 'fix' ? backFixedStep(rng, a, b.unit, count, focus, 'Wie hoch sind die Fixkosten von B im Jahr?') : backUnitStep(rng, a, b, count, focus)
    // Gegenprobe mit einer anderen Menge
    const side = SIDE(rng)
    const scene = randomScene(rng, side, a, b)
    if (!scene) return null
    const steps = [step, choiceStep(rng, a, b, scene.count, undefined, focus)]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Von der Grenzstückzahl zurück',
        situation: `${twoMachines(c, scene.count)}\n${known} ${asked === 'fix' ? `Bei B sind es ${centTex(b.unit)} je Stück.` : `Die Fixkosten von B betragen ${euroTex(b.fixed)} im Jahr.`}`,
        steps,
        cards: CARDS,
        resultQuestion: 'Die Kosten von B:',
        resultText: `Fixkosten ${euroTex(b.fixed)} im Jahr, variable Kosten ${centTex(b.unit)} je Stück`,
        resultFigure: costLinesId([a, b], scene.count),
      },
      form: `grenze-rueckwaerts:2:${asked}:${c.id}:${side}`,
      substance: `rueck-${c.id}`,
    }
  },
}

function backFixedStep(rng: Rng, a: CostLine, unitB: number, count: number, focus: string | undefined, question: string): GuidedStep | null {
  const saved = a.unit - unitB
  const gain = (count * saved) / 100
  return amountStep(
    rng,
    {
      id: 'fix-rueckwaerts', title: 'Fixkosten von B', question, correct: rat(100 * a.fixed + count * saved, 100), unit: 'jahr',
      wrongs: [
        { rule: 'kon-rueck-ohne', value: rat(count * saved, 100) },
        { rule: 'kon-grenz-eine', value: rat(100 * a.fixed + count * a.unit, 100), why: ex('Das sind alle Kosten von A bei dieser Menge. B hat bei dieser Menge auch noch variable Kosten.', 'Und die variablen Kosten von B?') },
        { rule: 'kon-grenz-summe', value: rat(100 * a.fixed + count * (a.unit + unitB), 100) },
        { rule: 'kon-grenz-vorzeichen', value: rat(Math.abs(100 * a.fixed - count * saved), 100), why: ex('Du hast die Ersparnis abgezogen. Überlege, welche der beiden Maschinen im Jahr mehr kosten darf.', 'Welche der beiden darf im Jahr mehr kosten?') },
      ],
      hint: 'Wie viel spart B bei dieser Menge an variablen Kosten? So viel dürfen ihre Fixkosten höher sein.',
      explanation: ex(`B spart je Stück $${centNumber(a.unit)} - ${centNumber(unitB)} = ${centNumber(saved)}$\u00a0€, bei ${countTex(count)} also ${euroTex(gain)}. So viel höher sind die Fixkosten: $${numberTex(a.fixed)} + ${numberTex(gain)} = ${numberTex(a.fixed + gain)}$\u00a0€ im Jahr.`, `$${numberTex(a.fixed)} + ${numberTex(count)} \\cdot ${centNumber(saved)} = ${numberTex(a.fixed + gain)}$\u00a0€ im Jahr`),
      cards: CARDS,
    },
    focus,
  )
}

function backUnitStep(rng: Rng, a: CostLine, b: CostLine, count: number, focus?: string): GuidedStep | null {
  const more = b.fixed - a.fixed
  return amountStep(
    rng,
    {
      id: 'variabel-rueckwaerts', title: 'Variable Kosten von B', question: 'Wie hoch sind die variablen Kosten von B je Stück?', correct: rat(b.unit, 100), unit: 'stueck',
      wrongs: [
        { rule: 'kon-rueck-ohne', value: rat(more, count), why: ex('Das ist die Ersparnis von B je Stück. Gefragt sind ihre ganzen variablen Kosten.', 'Das ist erst die Ersparnis je Stück.') },
        { rule: 'kon-grenz-vorzeichen', value: rat(count * a.unit + 100 * more, 100 * count), why: ex('Damit wäre B je Stück teurer als A und hätte auch noch die höheren Fixkosten. Dann gäbe es keine Menge mit gleichen Kosten.', 'Dann wäre B immer teurer als A.') },
        { rule: 'kon-grenz-eine', value: rat(b.fixed, count), why: ex('Das ist der Anteil der Fixkosten von B je Stück. Gefragt ist, was jedes Stück an Lohn, Material und Energie kostet.', 'Das ist nur der Anteil der Fixkosten je Stück.') },
        { rule: 'kon-grenz-fixsumme', value: rat(Math.abs(count * a.unit - 100 * (a.fixed + b.fixed)), 100 * count) },
      ],
      hint: 'Was kostet B im Jahr mehr? Diese Mehrkosten verteilen sich auf alle Stücke.',
      explanation: ex(`B kostet im Jahr ${euroTex(more)} mehr. Auf ${countTex(count)} verteilt sind das $\\frac{${numberTex(more)}}{${numberTex(count)}} = ${centNumber(a.unit - b.unit)}$\u00a0€. So viel muss B je Stück billiger sein: $${centNumber(a.unit)} - ${centNumber(a.unit - b.unit)} = ${centNumber(b.unit)}$\u00a0€.`, `$${centNumber(a.unit)} - \\frac{${numberTex(more)}}{${numberTex(count)}} = ${centNumber(b.unit)}$\u00a0€ je Stück`),
      cards: CARDS,
    },
    focus,
  )
}

// ---------------------------------------------------------------- Was verschiebt die Grenzstückzahl?

const SHIFT_TEXT: Readonly<Record<Shift, string>> = {
  kleiner: 'Sie wird kleiner: B lohnt sich schon bei weniger Teilen',
  groesser: 'Sie wird größer: B lohnt sich erst bei mehr Teilen',
  gleich: 'Sie bleibt gleich: Der Unterschied zwischen A und B ändert sich nicht',
}

// Denkfehler je falscher Richtung; menge: Die Menge ändert keine der beiden Geraden
function shiftWrongs(change: CostChange): KonWrong[] {
  return (['kleiner', 'groesser', 'gleich'] as const)
    .filter((s) => s !== change.shift)
    .map((s): KonWrong => {
      if (change.id === 'menge') return { content: SHIFT_TEXT[s], mis: 'kon-mis-ko-verschieben', why: ex('Setz die Rechnung noch einmal an: Kommt die geplante Menge darin irgendwo vor?', 'Kommt die geplante Menge in der Rechnung vor?') }
      if (change.shift === 'gleich') return { content: SHIFT_TEXT[s], mis: 'kon-mis-ko-gemeinsam' }
      if (s === 'gleich') return { content: SHIFT_TEXT[s], mis: 'kon-mis-ko-gemeinsam', why: ex('Beide Maschinen trifft die Änderung nicht gleich stark. Schau, an welcher Maschine mehr davon hängt.', 'Trifft die Änderung beide gleich stark?') }
      return { content: SHIFT_TEXT[s], mis: 'kon-mis-ko-verschieben' }
    })
}

function directionStep(rng: Rng, change: CostChange, figure: string | undefined, focus?: string): GuidedStep {
  return {
    id: 'richtung',
    title: 'Grenzstückzahl',
    question: 'Was passiert mit der Grenzstückzahl?',
    choices: konChoices(rng, { content: SHIFT_TEXT[change.shift] }, shiftWrongs(change), focus),
    hint: 'Grenzstückzahl heißt: Mehrkosten von B im Jahr, geteilt durch die Ersparnis je Stück. Was davon ändert sich?',
    explanation: change.why,
    cards: ['kon-grenze-verschieben'],
    figure,
  }
}

function pictureStep(rng: Rng, change: CostChange, focus?: string): GuidedStep {
  const others = rng.shuffle(COST_CHANGES.filter((o) => o !== change))
  // zwei Bilder mit derselben Art von Änderung, eins mit einer anderen
  const same = others.filter((o) => o.touches === change.touches)
  const different = others.filter((o) => o.touches !== change.touches)
  const wrong = [...same.slice(0, 2), ...different].map((o): KonWrong =>
    o.touches === change.touches
      ? { content: o.picture, mis: 'kon-mis-ko-verschieben', why: ex('Die Stelle im Bild stimmt. Prüfe noch einmal, welche Maschine wie stark betroffen ist und in welche Richtung.', 'Welche Maschine trifft es wie stark, und in welche Richtung?') }
      : { content: o.picture, mis: 'kon-mis-ko-steigung', why: ex('Trenne zwei Fragen: Ändert sich, was die Maschine ohne ein einziges Teil kostet? Oder ändert sich, was jedes Stück kostet?', 'Ändern sich Kosten im Jahr, Kosten je Stück oder keine von beiden?') },
  )
  return {
    id: 'bild-aenderung',
    title: 'Änderung im Bild',
    question: 'Was ändert sich an den beiden Kostengeraden?',
    choices: konChoices(rng, { content: change.picture }, wrong, focus),
    hint: 'Fixkosten sieht man am Anfang der Geraden, variable Kosten an der Steigung.',
    // nur das Bild begründen: change.why gehört zum nächsten Schritt
    explanation: ex(`${change.picture}. ${change.shows}`, `${change.picture}.`),
    cards: ['kon-kostengeraden', 'kon-grenze-verschieben'],
  }
}

const whole = (x: number) => Number.isInteger(x)
// die beiden Maschinen nach der Änderung; null, wenn dabei krumme Beträge entstehen
export function applyChange(id: CostChange['id'], pair: Comparison): Comparison | null {
  const both = (f: (m: Machine) => Machine): Comparison => ({ ...pair, a: f(pair.a), b: f(pair.b) })
  const next = ((): Comparison => {
    switch (id) {
      case 'lohn':
        return both((m) => ({ ...m, labour: (m.labour * 11) / 10 }))
      case 'material':
        return both((m) => ({ ...m, material: m.material + 10 }))
      case 'energie':
        return both((m) => ({ ...m, energy: 2 * m.energy }))
      case 'zins':
        return { ...pair, rate: pair.rate + 2 }
      case 'dauer':
        return both((m) => ({ ...m, years: m.years + 2 }))
      case 'rabatt':
        return { ...pair, b: { ...pair.b, price: (pair.b.price * 9) / 10 } }
      case 'versicherung':
        return both((m) => ({ ...m, other: m.other + 500 }))
      case 'menge':
        return pair
      case 'zufuehrung':
        return { ...pair, a: { ...pair.a, labour: (pair.a.labour * 9) / 10 } }
    }
  })()
  const smooth = [next.a, next.b].every((m) => whole(m.labour) && whole(m.price) && whole(depreciation(m)) && whole(interest(m, next.rate)))
  return smooth ? next : null
}

// Zahlen nach der Änderung: nur solche, bei denen sich etwas verschiebt
const NUMBERED: readonly CostChange['id'][] = ['lohn', 'energie', 'zins', 'dauer', 'rabatt']

// Vertiefung ohne Zahlen: Änderung im Bild und Richtung (nichts zum Eintippen, darum nicht im freien Modus)
const verschieben: KonGenerator = {
  kind: 'grenze-verschieben',
  part: 'vergleich',
  weights: { 2: 1.3 },
  errors: ['kon-mis-ko-verschieben', 'kon-mis-ko-gemeinsam', 'kon-mis-ko-steigung'],
  generate(_level, rng, ref, focus) {
    const c = costCase(rng)
    const change = rng.pick(COST_CHANGES)
    const steps = [pictureStep(rng, change, focus), directionStep(rng, change, undefined, focus)]
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Was verschiebt die Grenzstückzahl?',
        situation: `${twoMachines(c)} B ist teurer in der Anschaffung und braucht etwas mehr Energie, dafür viel weniger Lohn. Material brauchen beide gleich viel.\nJetzt ändert sich etwas: ${change.text}`,
        steps,
        cards: ['kon-grenze-verschieben'],
        resultQuestion: 'Die Wirkung:',
        resultText: `${change.picture}.\n${SHIFT_TEXT[change.shift].replace(/^Sie/, 'Die Grenzstückzahl')}.`,
      },
      form: `grenze-verschieben:2:${change.id}:${c.id}`,
      substance: `aenderung-${change.id}`,
    }
  },
}

// Klausurniveau: Richtung, dann die neue Grenzstückzahl ausrechnen
const aenderung: KonGenerator = {
  kind: 'grenze-aenderung',
  part: 'vergleich',
  weights: { 3: 1.2 },
  errors: ['kon-mis-ko-verschieben', 'kon-mis-ko-gemeinsam', 'kon-grenz-summe', 'kon-grenz-eine', 'kon-grenz-fixsumme', 'kon-grenz-vorzeichen', 'kon-grenz-mal'],
  free: true,
  generate(_level, rng, ref, focus) {
    const c = costCase(rng)
    const pair = randomComparison(rng)
    const change = rng.pick(COST_CHANGES.filter((x) => NUMBERED.includes(x.id)))
    const next = pair && applyChange(change.id, pair)
    if (!pair || !next) return null
    const [a, b] = [lineOf(pair.a, pair.rate), lineOf(pair.b, pair.rate)]
    const [a2, b2] = [lineOf(next.a, next.rate), lineOf(next.b, next.rate)]
    if (!crossover(a2, b2)) return null
    const [before, after] = [crossoverNumber(a, b), crossoverNumber(a2, b2)]
    if (Math.abs(after / before - 1) < 0.08 || after > 90_000) return null
    const figure = machinesId('pnslme', pair.rate, pair.a, pair.b)
    const limit = newLimitStep(rng, { a, b }, { a: a2, b: b2 }, crossover(a, b)!, figure, focus)
    const steps = [directionStep(rng, change, figure, focus), limit]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Neue Grenzstückzahl nach einer Änderung',
        situation: `${twoMachines(c)} Der kalkulatorische Zinssatz beträgt $${pair.rate}\\,\\%$. Die Grenzstückzahl liegt bisher bei ${countTex(crossover(a, b)!)} im Jahr.\nJetzt ändert sich etwas: ${change.text}`,
        steps,
        cards: ['kon-grenze-verschieben', 'kon-grenzstueckzahl'],
        resultQuestion: 'Vorher und nachher:',
        resultText: `Vorher ${countTex(crossover(a, b)!)}, nachher ${countTex(crossover(a2, b2)!)} im Jahr`,
        resultFigure: costLinesId([a2, b2]),
      },
      form: `grenze-aenderung:3:${change.id}:${c.id}`,
      substance: `aenderung-${change.id}`,
    }
  },
}

type Pair = { readonly a: CostLine; readonly b: CostLine }
// neue Grenzstückzahl; typisch falsch: die Änderung nur bei einer Maschine eingerechnet
function newLimitStep(rng: Rng, old: Pair, now: Pair, before: Rational, figure: string, focus?: string): GuidedStep | null {
  const base = limitStep(rng, now.a, now.b, { figure }, focus)
  if (!base) return null
  const [more, saved] = [now.b.fixed - now.a.fixed, now.a.unit - now.b.unit]
  // beim Rabatt ändert sich nur B
  const both = old.a.fixed !== now.a.fixed || old.a.unit !== now.a.unit
  const half: Amount[] = !both ? [] : [{ a: now.a, b: old.b }, { a: old.a, b: now.b }].flatMap((p): Amount[] => {
    const value = crossover(p.a, p.b)
    return value ? [{ rule: 'kon-grenz-eine', value, why: ex('Du hast die Änderung nur bei einer der beiden Maschinen eingerechnet. Sie betrifft hier aber beide Seiten der Rechnung.', 'Die Änderung nur bei einer Maschine eingerechnet?') }] : []
  })
  return amountStep(
    rng,
    {
      id: 'grenze-neu', title: 'Neue Grenzstückzahl', question: 'Wie groß ist die Grenzstückzahl nach der Änderung?', correct: crossover(now.a, now.b)!, unit: 'menge', figure,
      wrongs: rng.shuffle([
        ...half,
        { rule: 'kon-mis-ko-gemeinsam', value: before, why: ex('Das ist die Grenzstückzahl vor der Änderung. Rechne Fixkosten und variable Kosten mit den neuen Werten aus.', 'So war es vor der Änderung.') },
        { rule: 'kon-grenz-summe', value: rat(100 * more, now.a.unit + now.b.unit) },
        { rule: 'kon-grenz-fixsumme', value: rat(100 * (now.a.fixed + now.b.fixed), saved) },
        { rule: 'kon-grenz-mal', value: rat(more * saved, 100) },
        { rule: 'kon-grenz-vorzeichen', value: rat(-100 * more, saved) },
      ]),
      hint: 'Rechne für beide Maschinen Fixkosten und variable Kosten neu aus.',
      explanation: ex(`Nach der Änderung:\nA: Fixkosten ${euroTex(now.a.fixed)}, variabel ${centTex(now.a.unit)}\nB: Fixkosten ${euroTex(now.b.fixed)}, variabel ${centTex(now.b.unit)}\n${base.explanation.short}`, base.explanation.short),
      cards: ['kon-grenzstueckzahl'],
    },
    focus,
  )
}

export const KOSTEN_GRENZE_GENERATORS: readonly KonGenerator[] = [rechnen, rueckwaerts, verschieben, aenderung]
