import type { Choice, GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratMul, ratToNumber } from '../../rational.ts'
import { CENTRE_FORMS, type CentreForm, type Cut, SIZES, centreD1, cutForce, maxForce, nextSize, radicand, roundTo } from '../centre.ts'
import { moneyNumber, numberTex, withUnit } from '../format.ts'
import { centreId, centreLoadId, centreLoadOpenId, centresId } from '../turnFigures.ts'
import { type Amount, amountStep, complete, showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Zentrierbohrung (M15 Schritt 3b), Unterthema „Zentrierbohrung“:
// - zentrier-form: Form im Bild antippen bzw. zuordnen, dann entscheiden, ob und mit welcher Bohrung
// - zentrier-rechnen: Kraft an einer Spitze, Durchmesser d₁, nächste Größe; Klausurniveau rückwärts oder mit geänderter Bedingung (auch frei)
// - zentrier-einfluss: Wie ändert sich d₁? Ohne Zahlen, aus der Formel

const PART = 'zentrieren'
const FORMS = 'kon-zentrierformen'
const CALC = 'kon-zentrierrechnung'
const mm = (x: Rational | number) => withUnit(typeof x === 'number' ? x : ratToNumber(x), 'mm')
const n = (x: Rational | number, digits?: number) => numberTex(typeof x === 'number' ? x : ratToNumber(x), digits)
export const CENTRE_FORMULA = '$d_1 \\approx 1{,}15 \\cdot \\sqrt{(F_{G1} + 2{,}5 \\cdot a \\cdot f \\cdot R_m) \\cdot \\frac{2{,}9}{R_m}}$'

// ---------------------------------------------------------------- Formen

type Kind = 'gewoelbt' | 'gerade' | 'schutz'
const KIND_OF: Readonly<Record<CentreForm, Kind>> = { R: 'gewoelbt', A: 'gerade', B: 'schutz', C: 'schutz' }
const KIND_NAME: Readonly<Record<Kind, string>> = { gewoelbt: 'Gewölbte Lauffläche', gerade: 'Gerade Lauffläche ohne Schutz', schutz: 'Gerade Lauffläche mit Schutzsenkung' }
const KIND_LOOK: Readonly<Record<Kind, string>> = {
  gewoelbt: 'Eine gewölbte Lauffläche ist als Bogen gezeichnet, nicht als gerade Linie.',
  gerade: 'Ohne Schutz reicht die farbige Lauffläche ganz bis zur Stirnfläche.',
  schutz: 'Eine Schutzsenkung liegt als weitere Stufe vor der farbigen Lauffläche.',
}
const KIND_MIS = (a: Kind, b: Kind) => (a === 'gewoelbt' || b === 'gewoelbt' ? 'kon-mis-sp-zentr-form' : 'kon-mis-sp-schutz')

type Need = 'schutz' | 'einfach' | 'keine'
const NEEDS: Readonly<Record<Need, { readonly text: string; readonly why: string }>> = {
  schutz: { text: 'Eine mit Schutzsenkung, also Form B oder C', why: 'Die Bohrung wird später noch einmal gebraucht. Bis dahin darf ihre Lauffläche keine Schläge abbekommen, und davor schützt die Senkung' },
  einfach: { text: 'Eine ohne Schutzsenkung, Form A genügt', why: 'Das Teil braucht die zweite Spitze, aber nur dieses eine Mal. Eine Schutzsenkung wäre unnötige Arbeit' },
  keine: { text: 'Gar keine, das Drehfutter allein genügt', why: 'Das Teil ist kurz und wird nur im Drehfutter gedreht. Eine zweite Spitze braucht es nicht' },
}
const CASES: readonly { readonly id: string; readonly need: Need; readonly text: string }[] = [
  { id: 'spindel', need: 'schutz', text: 'Eine lange Spindel wird vorgedreht, dann wochenlang gelagert und erst danach zwischen Spitzen geschliffen.' },
  { id: 'getriebewelle', need: 'schutz', text: 'Eine Getriebewelle geht nach dem Drehen zum Härten in einen anderen Betrieb und kommt danach wieder zwischen die Spitzen.' },
  { id: 'achse', need: 'schutz', text: 'Eine lange Achse soll auch nach Jahren im Betrieb noch einmal zwischen Spitzen nachgearbeitet werden.' },
  { id: 'walze', need: 'schutz', text: 'Eine schwere Walze wird mehrmals mit dem Kran bewegt und jedes Mal wieder zwischen Spitzen gespannt.' },
  { id: 'stange', need: 'einfach', text: 'Eine lange, schlanke Stange wird in einem Zug zwischen Spitzen fertig gedreht. Danach braucht niemand mehr die Bohrung.' },
  { id: 'muster', need: 'einfach', text: 'Eine lange Welle für einen Versuch wird einmal zwischen Spitzen gedreht und nach dem Versuch verschrottet.' },
  { id: 'dorn', need: 'einfach', text: 'Ein langer, dünner Dorn wird nur ein einziges Mal zwischen Spitzen gespannt und gleich fertig gedreht.' },
  { id: 'buchse', need: 'keine', text: 'Eine kurze Buchse steht nur wenig aus dem Drehfutter heraus und wird in einer Aufspannung fertig.' },
  { id: 'scheibe', need: 'keine', text: 'Eine flache Scheibe wird im Drehfutter vorn eben gedreht und danach von der Stange getrennt.' },
  { id: 'bolzen', need: 'keine', text: 'Ein kurzer, dicker Bolzen wird im Drehfutter gedreht und kommt nie zwischen zwei Spitzen.' },
]
const needStep = (rng: Rng, c: (typeof CASES)[number], cards: readonly string[], focus?: string): GuidedStep => {
  const wrong = (need: Need): KonWrong => ({
    content: NEEDS[need].text,
    mis: need === 'keine' || c.need === 'keine' ? 'kon-mis-sp-zentr-immer' : 'kon-mis-sp-schutz',
    why:
      need === 'keine'
        ? ex('Lies noch einmal: Wird dieses Teil zwischen zwei Spitzen gespannt? Woran sollen sie greifen?', 'Woran sollen die Spitzen greifen?')
        : c.need === 'keine'
          ? ex('Lies noch einmal: Kommt dieses Teil überhaupt zwischen zwei Spitzen?', 'Kommt dieses Teil zwischen zwei Spitzen?')
          : ex('Lies noch einmal: Wie oft wird die Bohrung gebraucht, und was geschieht dazwischen mit dem Teil?', 'Wie oft wird die Bohrung gebraucht?'),
  })
  return {
    id: 'zentrier-wahl',
    title: 'Welche Zentrierbohrung?',
    question: `${c.text} Welche Zentrierbohrung passt?`,
    choices: konChoices(
      rng,
      { content: NEEDS[c.need].text },
      [...(['schutz', 'einfach', 'keine'] as const).filter((x) => x !== c.need).map(wrong), { content: 'Form R, denn sie hat die größte Senkung von allen', mis: 'kon-mis-sp-zentr-form', why: ex('Der Buchstabe R steht für Radius, also für eine gewölbte Fläche. Eine Senkung davor hat diese Form nicht.', 'Diese Form hat gar keine Senkung.') }],
      focus,
    ),
    hint: 'Zwei Fragen: Kommt das Teil zwischen Spitzen, und braucht man die Bohrung später noch einmal?',
    explanation: ex(`${NEEDS[c.need].why}.`, `${NEEDS[c.need].why.split('. ')[0]}.`),
    cards,
  }
}

const form: KonGenerator = {
  kind: 'zentrier-form',
  part: PART,
  weights: { 1: 5, 2: 4 },
  errors: ['kon-mis-sp-zentr-form', 'kon-mis-sp-schutz', 'kon-mis-sp-zentr-immer'],
  generate(level, rng, ref, focus) {
    const cards = [FORMS]
    const c = rng.pick(CASES)
    const figure = centresId(true)
    if (level === 1) {
      const asked = rng.pick(['R', 'A'] as const)
      const question = asked === 'R' ? 'Welche Zentrierbohrung hat eine gewölbte Lauffläche?' : 'Bei welcher Zentrierbohrung ist die gerade Lauffläche gegen Schläge ungeschützt?'
      const choices: Choice[] = CENTRE_FORMS.map((f, i) => {
        const base = { id: f.id === asked ? 'richtig' : `bild-${i + 1}`, content: `Bild ${i + 1}`, spot: String(i + 1), correct: f.id === asked }
        const look = f.id === 'R' ? 'Hier ist die farbige Fläche ein Bogen.' : f.id === 'A' ? 'Hier reicht die farbige Fläche bis zur Stirnfläche, und sie ist gerade.' : 'Hier liegt vor der farbigen Fläche noch eine Senkung.'
        return f.id === asked ? base : { ...base, errorRuleId: KIND_MIS(KIND_OF[f.id], KIND_OF[asked]), whyWrong: ex(`${look} Gesucht ist etwas anderes.`, look) }
      })
      const tap: GuidedStep = {
        id: 'zentrier-tippen',
        title: 'Form erkennen',
        question,
        choices,
        hint: 'Schau auf die farbige Fläche: gerade oder gebogen, und wie weit reicht sie?',
        explanation: ex(`${KIND_LOOK[KIND_OF[asked]]} Das ist Form ${asked}.`, `Das ist Form ${asked}.`),
        cards,
        figure,
      }
      const steps = [tap, needStep(rng, c, cards, focus)]
      if (!showsFocus(steps, focus)) return null
      return {
        task: { ref, instruction: 'Zentrierbohrungen unterscheiden', steps, cards, resultQuestion: `Form ${asked}:`, resultText: `${KIND_NAME[KIND_OF[asked]]}.`, resultFigure: centreId(asked) },
        form: `zentrier-form:1:${asked}:${c.id}`,
        substance: `zentrier-form-${asked.toLowerCase()}`,
      }
    }
    const targets = rng.shuffle((['gewoelbt', 'gerade', 'schutz'] as const).map((id) => ({ id: id as string, content: KIND_NAME[id] })))
    const rows: MatchRow[] = CENTRE_FORMS.map((f, i) => ({
      id: `bild-${i + 1}`,
      content: `Bild ${i + 1}`,
      spot: String(i + 1),
      answer: KIND_OF[f.id],
      traps: (['gewoelbt', 'gerade', 'schutz'] as const).filter((k) => k !== KIND_OF[f.id]).map((k) => rowTrap(k, KIND_MIS(k, KIND_OF[f.id]), ex(KIND_LOOK[k], KIND_LOOK[k]))),
    }))
    const label: GuidedStep = {
      id: 'zentrier-formen',
      title: 'Formen zuordnen',
      question: 'Was erkennst du an welcher Zentrierbohrung? Ein Merkmal kommt zweimal vor.',
      choices: [],
      match: { rows, targets },
      hint: 'Folge der farbigen Lauffläche von innen nach außen.',
      explanation: { detailed: CENTRE_FORMS.map((f, i) => `Bild ${i + 1}, ${f.name}: ${f.use}.`).join('\n'), short: 'R gewölbt, A gerade, B und C gerade mit Schutzsenkung.' },
      cards,
      figure,
    }
    const steps = [label, needStep(rng, c, cards, focus)]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Zentrierbohrungen unterscheiden', situation: 'Im Bild sind die vier Formen im Schnitt gezeichnet.', steps, cards, resultQuestion: 'Die vier Formen:', resultText: 'R gewölbt, A gerade, B und C gerade mit Schutzsenkung.', resultFigure: centresId() },
      form: `zentrier-form:2:alle:${c.id}`,
      substance: `zentrier-wahl-${c.need}`,
    }
  },
}

// ---------------------------------------------------------------- Rechnen

export const PIECES = ['Welle', 'Spindel', 'Walze', 'Achse', 'Kolbenstange', 'Rotor eines Motors'] as const
export const G = 9.81
const cutTex = ({ a, f, rm }: Cut) => `2{,}5 \\cdot ${n(a)} \\cdot ${n(f)} \\cdot ${rm}`
const rootOf = (force: Rational, cut: Cut) => `\\sqrt{(${n(force)} + ${n(cutForce(cut))}) \\cdot \\frac{2{,}9}{${cut.rm}}}`
export const cutOf = (rng: Rng): Cut => ({ a: rng.pick([rat(1), rat(3, 2), rat(2), rat(5, 2), rat(3)]), f: rng.pick([rat(1, 10), rat(1, 5), rat(3, 10), rat(2, 5)]), rm: rng.pick([400, 500, 600, 700, 800]) })
export const cutText = ({ a, f, rm }: Cut) => `Schnitttiefe $a = ${n(a)}\\,\\text{mm}$, Vorschub $f = ${n(f)}\\,\\text{mm}$ je Umdrehung, Zugfestigkeit $R_m = ${rm}\\,\\text{N/mm}^2$.`
export const sizeList = (from: number) => SIZES.slice(Math.max(0, from - 2), from + 4)
export const sizesText = (list: readonly number[]) => `Vorrätig sind Zentrierbohrer mit $d_1 =$ ${list.map((s) => `$${n(s)}$`).join(', ')} mm.`

// d₁ immer mit zwei Stellen, wie in der Frage verlangt: 2,90 statt 2,9
const two = (r: Rational) => `$${moneyNumber(r, 2)}\\,\\text{mm}$`

export function d1Step(rng: Rng, force: Rational, cut: Cut, spec: { readonly id: string; readonly title?: string; readonly question?: string; readonly hint?: string }, focus?: string): GuidedStep | null {
  const value = centreD1(force, cut)
  const whole = ratMul(force, rat(2))
  const root = Math.sqrt(ratToNumber(radicand(force, cut)))
  const weak = { ...cut, a: ratMul(cut.a, rat(2, 5)) }
  return amountStep(
    rng,
    {
      id: spec.id,
      title: spec.title ?? 'Durchmesser berechnen',
      question: spec.question ?? 'Wie groß muss $d_1$ mindestens sein? Runde auf zwei Stellen nach dem Komma.',
      correct: value,
      unit: 'mm',
      show: two,
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-zentrier-gewicht', value: centreD1(whole, cut) },
        { rule: 'kon-zentrier-faktor', value: roundTo(root, 2) },
        { rule: 'kon-zentrier-schnitt', value: centreD1(force, weak) },
        { rule: 'kon-zentrier-nur-gewicht', value: roundTo(1.15 * Math.sqrt((ratToNumber(force) * 2.9) / cut.rm), 2) },
        { rule: 'kon-zentrier-wurzel', value: roundTo(1.15 * root * root, 2) },
      ]),
      hint: spec.hint ?? 'Rechne zuerst die Klammer aus: halbes Gewicht und Schnittkraft zusammen.',
      explanation: ex(
        `Schnittkraft: $${cutTex(cut)} = ${n(cutForce(cut))}\\,\\text{N}$. Eingesetzt: $1{,}15 \\cdot ${rootOf(force, cut)} \\approx ${moneyNumber(value, 2)}\\,\\text{mm}$.`,
        `$1{,}15 \\cdot ${rootOf(force, cut)} \\approx ${moneyNumber(value, 2)}\\,\\text{mm}$.`,
      ),
      cards: [CALC],
    },
    focus,
  )
}
export function sizeStep(rng: Rng, value: Rational, focus?: string): GuidedStep | null {
  const at = SIZES.indexOf(nextSize(ratToNumber(value)) ?? 0)
  if (at < 1 || at > SIZES.length - 2) return null
  const wrong: KonWrong[] = [
    { content: mm(SIZES[at - 1]), mis: 'kon-zentrier-abrunden' },
    { content: mm(SIZES[at + 1]), mis: 'kon-zentrier-gross' },
    ...(at > 1 ? [{ content: mm(SIZES[at - 2]), mis: 'kon-mis-sp-zentr-klein' }] : [{ content: 'Jede der Größen, sie tragen alle gleich viel', mis: 'kon-mis-sp-zentr-klein' }]),
  ]
  return {
    id: 'zentrier-groesse',
    title: 'Größe wählen',
    question: 'Welche der vorrätigen Größen nimmst du?',
    choices: konChoices(rng, { content: mm(SIZES[at]) }, wrong, focus),
    hint: 'Die Formel nennt den kleinsten Durchmesser, der noch trägt.',
    explanation: ex(`Gebraucht werden mindestens ${two(value)}. Die nächste Größe darüber ist ${mm(SIZES[at])}.`, `Die nächste Größe über ${two(value)}.`),
    cards: [CALC],
  }
}

// weit genug von jeder Größe weg, damit Runden nichts ändert
export const clear = (d1: number) => SIZES.every((s) => Math.abs(d1 / s - 1) > 0.03)

// Gewichtskraft an einer Spitze aus der Masse
export function loadStepOf(rng: Rng, mass: number, focus?: string): GuidedStep | null {
  const force = roundTo((mass * G) / 2, 0)
  return amountStep(
    rng,
    {
      id: 'zentrier-kraft',
      title: 'Last an einer Spitze',
      question: 'Wie groß ist die Gewichtskraft $F_{G1}$ an einer Spitze? Runde auf ganze Newton.',
      correct: force,
      unit: 'n',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-zentrier-gewicht', value: roundTo(mass * G, 0) },
        { rule: 'kon-zentrier-masse', value: rat(mass / 2) },
        { rule: 'kon-zentrier-masse', value: rat(mass), why: ex('Das ist die Masse in Kilogramm. Zwei Schritte fehlen noch: zur Kraft und zu einer einzelnen Spitze.', 'Das ist die Masse, keine Kraft.') },
        { rule: 'kon-zentrier-gewicht', value: roundTo(mass * G * 2, 0), why: ex('Du hast verdoppelt. Wird die Last an einer Spitze größer oder kleiner, wenn eine zweite mithilft?', 'Eine zweite Spitze hilft tragen.') },
      ]),
      hint: 'Erst aus der Masse eine Kraft machen, dann auf die Spitzen verteilen.',
      explanation: ex(`$\\frac{${mass} \\cdot 9{,}81}{2} \\approx ${n(force)}\\,\\text{N}$. Zwei Spitzen teilen sich das Gewicht.`, `$\\frac{${mass} \\cdot 9{,}81}{2} \\approx ${n(force)}\\,\\text{N}$.`),
      cards: [CALC],
      figure: centreLoadOpenId,
    },
    focus,
  )
}

// rückwärts: Gewichtskraft an einer Spitze, die eine Bohrung der Größe size trägt
export function backStepOf(rng: Rng, size: number, cut: Cut, focus?: string): GuidedStep | null {
  const side = roundTo(maxForce(size, cut), 0)
  const force = ratToNumber(side)
  const square = (size / 1.15) ** 2
  const cutN = ratToNumber(cutForce(cut))
  return amountStep(
    rng,
    {
      id: 'zentrier-rueckwaerts',
      title: 'Formel umstellen',
      question: `Die Zentrierbohrung hat $d_1 = ${n(size)}\\,\\text{mm}$. Welche Gewichtskraft $F_{G1}$ trägt sie an einer Spitze höchstens? Runde auf ganze Newton.`,
      correct: side,
      unit: 'n',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-zentrier-quadrat', value: roundTo(((size / 1.15) * cut.rm) / 2.9 - cutN, 0) },
        { rule: 'kon-zentrier-faktor', value: roundTo((size * size * cut.rm) / 2.9 - cutN, 0) },
        { rule: 'kon-zentrier-nur-gewicht', value: roundTo((square * cut.rm) / 2.9, 0), why: ex('Bis hierher steht noch die ganze Klammer da. Ein Teil davon ist die Schnittkraft.', 'Ein Teil davon ist noch die Schnittkraft.') },
        { rule: 'kon-zentrier-schnitt', value: roundTo((square * cut.rm) / 2.9 - cutN / 2.5, 0) },
      ]),
      hint: 'Löse von außen nach innen auf: erst den Vorfaktor, dann die Wurzel, dann den Bruch.',
      explanation: ex(
        `Durch $1{,}15$ teilen und quadrieren, dann mit $\\frac{R_m}{2{,}9}$ malnehmen. Davon geht die Schnittkraft $${cutTex(cut)} = ${n(cutN)}\\,\\text{N}$ ab: $\\frac{${n(size)}^2}{1{,}15^2} \\cdot \\frac{${cut.rm}}{2{,}9} - ${n(cutN)} \\approx ${n(force)}\\,\\text{N}$.`,
        `$\\frac{${n(size)}^2}{1{,}15^2} \\cdot \\frac{${cut.rm}}{2{,}9} - ${n(cutN)} \\approx ${n(force)}\\,\\text{N}$.`,
      ),
      cards: [CALC],
    },
    focus,
  )
}

// größte Masse aus der Kraft an einer Spitze (auch der eigenen)
export function massStepOf(rng: Rng, force: number, focus?: string): GuidedStep | null {
  const total = 2 * force
  const kg = total / G
  return amountStep(
    rng,
    {
      id: 'zentrier-masse',
      title: 'Größte Masse',
      question: 'Wie viel Kilogramm darf das Teil also höchstens wiegen? Runde auf ganze Kilogramm.',
      correct: roundTo(kg, 0),
      unit: 'kg',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-zentrier-gewicht', value: roundTo(kg / 2, 0), why: ex('So viel trägt eine Spitze allein. Das Teil liegt aber auf zweien.', 'So viel trägt eine Spitze allein.') },
        { rule: 'kon-zentrier-masse', value: rat(total), why: ex('Das ist noch die Gewichtskraft in Newton. Gefragt ist die Masse.', 'Das ist noch die Kraft in Newton.') },
        { rule: 'kon-zentrier-masse', value: roundTo(total * G, 0), why: ex('Aus der Masse wird die Kraft durch Malnehmen mit $g$. Hier geht es umgekehrt.', 'Hier geht es von der Kraft zur Masse.') },
        { rule: 'kon-zentrier-masse', value: rat(force), why: ex('Das ist die Kraft an einer Spitze in Newton. Gefragt ist die Masse des ganzen Teils.', 'Das ist die Kraft an einer Spitze.') },
      ]),
      hint: 'Beide Spitzen zusammen tragen das ganze Teil. Aus der Kraft wird mit $g$ eine Masse.',
      explanation: ex(`Zwei Spitzen tragen $2 \\cdot ${n(force)} = ${n(total)}\\,\\text{N}$. Das entspricht $\\frac{${n(total)}}{9{,}81} \\approx ${n(kg, 0)}\\,\\text{kg}$.`, `$\\frac{2 \\cdot ${n(force)}}{9{,}81} \\approx ${n(kg, 0)}\\,\\text{kg}$.`),
      cards: [CALC],
      figure: centreLoadOpenId,
    },
    focus,
  )
}

const OK = 'Ja, die Bohrung trägt dieses Gewicht'
const NO = 'Nein, dafür braucht man eine größere Bohrung'
// Trägt die Bohrung ein Teil mit actual Kilogramm? kg: größte Masse (auch die eigene)
export function carriesStepOf(rng: Rng, actual: number, kg: number, focus?: string): GuidedStep {
  const carries = actual <= kg
  const look = ex('Vergleiche die Masse des Teils mit der größten Masse, die du berechnet hast.', 'Vergleiche mit der größten Masse.')
  return {
    id: 'zentrier-traegt',
    title: 'Trägt sie das Teil?',
    question: `Das Teil wiegt ${withUnit(actual, 'kg')}. Reicht die vorhandene Bohrung?`,
    choices: konChoices(
      rng,
      { content: carries ? OK : NO },
      [
        { content: carries ? NO : OK, mis: carries ? 'kon-zentrier-gewicht' : 'kon-zentrier-abrunden', why: look },
        { content: 'Ja, die Größe der Bohrung spielt für das Gewicht keine Rolle', mis: 'kon-mis-sp-zentr-klein' },
        { content: 'Nein, denn fester Stahl braucht immer größere Bohrungen', mis: 'kon-mis-sp-zentr-last' },
      ],
      focus,
    ),
    hint: 'Du kennst jetzt die größte zulässige Masse.',
    explanation: ex(`Erlaubt sind rund ${withUnit(kg, 'kg', 0)}, das Teil wiegt ${withUnit(actual, 'kg')}. ${carries ? 'Das passt.' : 'Das ist zu viel.'}`, `Erlaubt rund ${withUnit(kg, 'kg', 0)}, vorhanden ${withUnit(actual, 'kg')}.`),
    cards: [CALC],
  }
}

// schneller drehen: eine der drei Änderungen
export const changesOf = (cut: Cut) => [
  { id: 'vorschub', text: 'Der Vorschub wird verdoppelt.', cut: { ...cut, f: ratMul(cut.f, rat(2)) } },
  { id: 'tiefe', text: 'Die Schnitttiefe wird verdoppelt.', cut: { ...cut, a: ratMul(cut.a, rat(2)) } },
  { id: 'anderthalb', text: 'Der Vorschub wird auf das Anderthalbfache erhöht.', cut: { ...cut, f: ratMul(cut.f, rat(3, 2)) } },
]

const rechnen: KonGenerator = {
  kind: 'zentrier-rechnen',
  part: PART,
  weights: { 1: 4, 2: 5, 3: 6 },
  free: true,
  errors: [
    'kon-zentrier-gewicht', 'kon-zentrier-masse', 'kon-zentrier-faktor', 'kon-zentrier-schnitt', 'kon-zentrier-nur-gewicht', 'kon-zentrier-wurzel', 'kon-zentrier-quadrat', 'kon-zentrier-abrunden', 'kon-zentrier-gross',
    'kon-mis-sp-zentr-klein', 'kon-mis-sp-zentr-last',
  ],
  generate(level, rng, ref, focus) {
    const piece = rng.pick(PIECES)
    const cut = cutOf(rng)
    const cards = [CALC, FORMS]
    const lead = `${piece} zwischen zwei Spitzen. ${cutText(cut)}`
    const formula = `${CENTRE_FORMULA} mit $F_{G1}$ in $\\text{N}$ und Maßen in $\\text{mm}$`
    const soft = cut.rm <= 500 ? 'weich' : cut.rm >= 700 ? 'fest' : 'mittel'
    if (level === 1) {
      const whole = rng.pick([120, 160, 240, 320, 400, 480, 560, 640, 800, 960])
      const force = rat(whole / 2)
      const d1 = centreD1(force, cut)
      if (!clear(ratToNumber(d1))) return null
      const half: GuidedStep = {
        id: 'zentrier-seite',
        title: 'Last an einer Spitze',
        question: 'Welche Gewichtskraft $F_{G1}$ setzt du in die Formel ein?',
        choices: konChoices(
          rng,
          { content: `$${whole / 2}\\,\\text{N}$` },
          [
            { content: `$${whole}\\,\\text{N}$`, mis: 'kon-zentrier-gewicht' },
            { content: `$${2 * whole}\\,\\text{N}$`, mis: 'kon-zentrier-gewicht', why: ex('Du hast verdoppelt. Wird die Last an einer Spitze größer oder kleiner, wenn eine zweite mithilft?', 'Eine zweite Spitze hilft tragen.') },
            { content: '$0\\,\\text{N}$', mis: 'kon-mis-sp-zentr-klein', why: ex('Irgendwo muss das Gewicht hin. Was hält die Welle, wenn nicht die Spitzen?', 'Was hält die Welle, wenn nicht die Spitzen?') },
          ],
          focus,
        ),
        hint: 'Schau im Bild, wie viele Spitzen das Gewicht tragen.',
        explanation: ex(`Zwei Spitzen teilen sich das Gewicht: $\\frac{${whole}}{2} = ${whole / 2}\\,\\text{N}$.`, `$\\frac{${whole}}{2} = ${whole / 2}\\,\\text{N}$ je Spitze.`),
        cards: [CALC],
        figure: centreLoadOpenId,
      }
      const steps = [half, d1Step(rng, force, cut, { id: 'zentrier-d1' }, focus), sizeStep(rng, d1, focus)]
      if (!complete(steps, focus)) return null
      const size = nextSize(ratToNumber(d1))!
      return {
        task: { ref, instruction: 'Zentrierbohrung auslegen', situation: `${lead} Das Teil hat eine Gewichtskraft von ${withUnit(whole, 'N')}. Formel: ${formula}. ${sizesText(sizeList(SIZES.indexOf(size)))}`, steps, cards, resultQuestion: 'Gewählt:', resultText: `$d_1 =$ ${mm(size)}.` },
        form: `zentrier-rechnen:1:${piece}:${soft}:${size > 3 ? 'gross' : 'klein'}`,
        substance: 'zentrier-rechnen',
      }
    }
    const mass = rng.pick([20, 30, 40, 50, 60, 80, 100, 120, 150])
    if (level === 2 || rng.chance(0.5)) {
      const force = roundTo((mass * G) / 2, 0)
      const d1 = centreD1(force, cut)
      if (!clear(ratToNumber(d1))) return null
      const massStep = loadStepOf(rng, mass, focus)
      const size = nextSize(ratToNumber(d1))
      const pickSize = sizeStep(rng, d1, focus)
      if (!size || !pickSize) return null
      const base = [massStep, d1Step(rng, force, cut, { id: 'zentrier-d1' }, focus), pickSize]
      const situation = `${lead} Das Teil wiegt ${withUnit(mass, 'kg')}, $g = 9{,}81\\,\\text{m/s}^2$. Formel: ${formula}. ${sizesText(sizeList(SIZES.indexOf(size)))}`
      if (level === 2) {
        if (!complete(base, focus)) return null
        return {
          task: { ref, instruction: 'Zentrierbohrung auslegen', situation, steps: base, cards, resultQuestion: 'Gewählt:', resultText: `$d_1 =$ ${mm(size)}.` },
          form: `zentrier-rechnen:2:${piece}:${soft}:${size > 3 ? 'gross' : 'klein'}`,
          substance: 'zentrier-masse',
        }
      }
      // Klausurniveau: Es soll schneller gedreht werden. Reicht die gewählte Größe noch?
      const change = rng.pick(changesOf(cut))
      const after = centreD1(force, change.cut)
      if (!clear(ratToNumber(after))) return null
      const ok = ratToNumber(after) <= size
      const afterStep = d1Step(rng, force, change.cut, { id: 'zentrier-neu', title: 'Neue Bedingung', question: `${change.text} Welches $d_1$ ist jetzt nötig?`, hint: 'Am Gewicht ändert sich nichts. Rechne die Schnittkraft neu.' }, focus)
      const KEEP = 'Ja, sie ist auch dafür groß genug'
      const MORE = 'Nein, jetzt ist eine größere nötig'
      const look = ex(`Vergleiche dein neues $d_1$ mit der gewählten Größe ${mm(size)}.`, 'Vergleiche dein neues Ergebnis mit der gewählten Größe.')
      const decide: GuidedStep = {
        id: 'zentrier-reicht',
        title: 'Reicht die Bohrung noch?',
        question: `Gewählt war ${mm(size)}. Reicht diese Bohrung noch?`,
        choices: konChoices(
          rng,
          { content: ok ? KEEP : MORE },
          [
            { content: ok ? MORE : KEEP, mis: ok ? 'kon-zentrier-gross' : 'kon-zentrier-abrunden', why: look },
            { content: 'Ja, denn das Gewicht ist gleich geblieben', mis: 'kon-zentrier-nur-gewicht' },
            { content: 'Nein, bei jeder Änderung braucht man eine größere', mis: 'kon-mis-sp-zentr-last', why: ex('Die Größen sind gestuft, dazwischen liegt oft noch Reserve. Vergleiche die beiden Zahlen.', 'Zwischen den Größen liegt oft noch Reserve.') },
          ],
          focus,
        ),
        hint: 'Eine Bohrung reicht, solange sie nicht kleiner ist als das berechnete $d_1$.',
        explanation: ex(`Nötig sind jetzt ${mm(after)}, vorhanden sind ${mm(size)}. ${ok ? 'Die Stufe nach oben lässt genug Reserve.' : 'Das ist zu wenig.'}`, `Nötig ${mm(after)}, vorhanden ${mm(size)}.`),
        cards: [CALC],
      }
      const steps = [...base, afterStep, decide]
      if (!complete(steps, focus)) return null
      return {
        task: { ref, instruction: 'Auslegen und nachprüfen', situation, steps, cards, resultQuestion: 'Ergebnis:', resultText: `Erst genügen ${mm(size)}. Danach sind mindestens ${mm(after)} nötig.` },
        form: `zentrier-rechnen:3:${piece}:${change.id}:${ok ? 'reicht' : 'zu-klein'}`,
        substance: `zentrier-${change.id}`,
      }
    }
    // Klausurniveau rückwärts: Was trägt eine vorhandene Bohrung?
    const size = rng.pick([2.5, 3.15, 4, 5, 6.3])
    const side = roundTo(maxForce(size, cut), 0)
    const force = ratToNumber(side)
    if (force < 60 || force > 6000) return null
    const total = 2 * force
    const kg = total / G
    const carries = rng.chance(0.5)
    const actual = Math.round((kg * (carries ? rng.pick([0.6, 0.75, 0.85]) : rng.pick([1.2, 1.4, 1.7]))) / 5) * 5
    if (actual < 10 || Math.abs(actual / kg - 1) < 0.1) return null
    const forceStep = backStepOf(rng, size, cut, focus)
    const kgStep = massStepOf(rng, force, focus)
    const decide = carriesStepOf(rng, actual, kg, focus)
    const steps = [forceStep, kgStep, decide]
    if (!complete(steps, focus)) return null
    return {
      task: { ref, instruction: 'Was trägt die Zentrierbohrung?', situation: `${lead} $g = 9{,}81\\,\\text{m/s}^2$. Formel: ${formula}.`, steps, cards, resultQuestion: 'Ergebnis:', resultText: `Höchstens rund ${withUnit(kg, 'kg', 0)}.\n${carries ? OK : NO}.` },
      form: `zentrier-rechnen:3:${piece}:rueckwaerts:${carries ? 'traegt' : 'zu-schwer'}`,
      substance: 'zentrier-rueckwaerts',
    }
  },
}

// ---------------------------------------------------------------- Einfluss

type Effect = 'groesser' | 'kleiner' | 'gleich'
const EFFECT: Readonly<Record<Effect, string>> = { groesser: '$d_1$ muss größer werden', kleiner: '$d_1$ darf kleiner werden', gleich: '$d_1$ bleibt gleich' }
type Change = { readonly id: string; readonly text: string; readonly effect: Effect; readonly why: string; readonly look: string; readonly mis: string }
const CHANGES: readonly Change[] = [
  { id: 'gewicht-mehr', text: 'Das Teil ist doppelt so schwer', effect: 'groesser', why: 'Das Gewicht steht oben in der Klammer, sie wird größer', look: 'Such das Gewicht in der Formel. Steht es oben oder unten?', mis: 'kon-mis-sp-zentr-klein' },
  { id: 'gewicht-weniger', text: 'Das Teil wird hohl und damit leichter', effect: 'kleiner', why: 'Das Gewicht steht oben in der Klammer, sie wird kleiner', look: 'Such das Gewicht in der Formel. Steht es oben oder unten?', mis: 'kon-mis-sp-zentr-klein' },
  { id: 'vorschub-mehr', text: 'Der Vorschub je Umdrehung wird erhöht', effect: 'groesser', why: 'Der Vorschub steckt in der Schnittkraft, und die kommt zum Gewicht dazu', look: 'Drückt der Meißel bei dickeren Spänen stärker oder schwächer?', mis: 'kon-mis-sp-zentr-last' },
  { id: 'vorschub-weniger', text: 'Der Vorschub wird halbiert', effect: 'kleiner', why: 'Der Vorschub steckt in der Schnittkraft, sie wird halb so groß', look: 'Drückt der Meißel bei dünneren Spänen stärker oder schwächer?', mis: 'kon-mis-sp-zentr-last' },
  { id: 'tiefe-mehr', text: 'Die Schnitttiefe wird größer', effect: 'groesser', why: 'Die Schnitttiefe steckt in der Schnittkraft, und die wächst mit', look: 'Drückt der Meißel bei dickeren Spänen stärker oder schwächer?', mis: 'kon-mis-sp-zentr-last' },
  { id: 'werkstoff-fest', text: 'Der Stahl ist fester, sonst ist alles gleich', effect: 'kleiner', why: 'Bei der Schnittkraft kürzt sich $R_m$, beim Gewicht steht es unten', look: 'Multipliziere die Klammer aus: Wo bleibt $R_m$ übrig, und steht es oben oder unten?', mis: 'kon-mis-sp-zentr-last' },
  { id: 'werkstoff-weich', text: 'Der Stahl ist weicher, sonst ist alles gleich', effect: 'groesser', why: 'Bei der Schnittkraft kürzt sich $R_m$, beim Gewicht steht es unten', look: 'Multipliziere die Klammer aus: Wo bleibt $R_m$ übrig, und steht es oben oder unten?', mis: 'kon-mis-sp-zentr-last' },
  { id: 'tausch', text: 'Doppelte Schnitttiefe, dafür halber Vorschub', effect: 'gleich', why: 'In der Schnittkraft steht nur das Produkt $a \\cdot f$, und das ändert sich nicht', look: 'Setz beide Änderungen in $a \\cdot f$ ein.', mis: 'kon-mis-sp-zentr-last' },
  { id: 'laenge', text: 'Die Welle ist länger und dünner, wiegt aber gleich viel', effect: 'gleich', why: 'Länge und Dicke stehen nicht in der Formel, nur das Gewicht', look: 'Welche Größen stehen in der Formel, und welche davon ändert sich?', mis: 'kon-mis-sp-zentr-klein' },
]
const FACTORS = [
  { by: 4, name: 'viermal', d: 'doppelt so groß', wrong: ['viermal so groß', 'achtmal so groß', 'halb so groß'] },
  { by: 9, name: 'neunmal', d: 'dreimal so groß', wrong: ['neunmal so groß', 'viereinhalbmal so groß', 'ein Drittel so groß'] },
  { by: 16, name: 'sechzehnmal', d: 'viermal so groß', wrong: ['sechzehnmal so groß', 'achtmal so groß', 'ein Viertel so groß'] },
] as const

const einfluss: KonGenerator = {
  kind: 'zentrier-einfluss',
  part: PART,
  weights: { 2: 4, 3: 4 },
  errors: ['kon-mis-sp-zentr-klein', 'kon-mis-sp-zentr-last', 'kon-zentrier-wurzel', 'kon-zentrier-quadrat'],
  generate(level, rng, ref, focus) {
    const cards = [CALC]
    const situation = `Eine Welle wird zwischen zwei Spitzen gedreht. Formel: ${CENTRE_FORMULA} mit Gewicht an einer Spitze $F_{G1}$, Schnitttiefe $a$, Vorschub $f$ und Zugfestigkeit $R_m$.`
    const chosen: Change[] = []
    for (const effect of ['groesser', 'kleiner'] as const) chosen.push(rng.pick(CHANGES.filter((c) => c.effect === effect)))
    if (level === 3) chosen.push(rng.pick(CHANGES.filter((c) => c.effect === 'gleich')))
    // die übrigen beliebig, aber nie zweimal dasselbe Thema (nur Gewicht mehr und weniger wäre geschenkt)
    const topic = (c: Change) => c.id.split('-')[0]
    for (const c of rng.shuffle(CHANGES)) if (chosen.length < 4 && !chosen.some((x) => topic(x) === topic(c))) chosen.push(c)
    if (new Set(chosen.map(topic)).size < 4) return null
    const list = rng.shuffle(chosen)
    const asked = level === 2 ? rng.pick(chosen.filter((c) => c.effect !== 'gleich')) : null
    const targets = (['groesser', 'kleiner', 'gleich'] as const).map((id) => ({ id: id as string, content: EFFECT[id] }))
    const match: GuidedStep = {
      id: 'zentrier-einfluss',
      title: 'Was ändert sich?',
      question: 'Eine Bedingung ändert sich, alles andere bleibt. Was gilt für die Zentrierbohrung?',
      choices: [],
      match: {
        rows: list.map((c, i) => ({ id: `fall-${i + 1}`, content: c.text, answer: c.effect, traps: targets.filter((t) => t.id !== c.effect).map((t) => rowTrap(t.id, c.mis, ex(c.look, c.look.split(/(?<=[.?]) /).at(-1)!))) })),
        targets,
      },
      hint: 'Such die geänderte Größe in der Formel: Steht sie oben, unten oder gar nicht?',
      // Stufe 2 fragt danach nach der Begründung eines Falls: dort steht hier nur die Wirkung
      explanation: { detailed: list.map((c) => (c === asked ? `${c.text}: ${EFFECT[c.effect]}.` : `${c.text}: ${c.why}.`)).join('\n'), short: list.map((c) => `${c.text}: ${EFFECT[c.effect]}.`).join('\n') },
      cards,
    }
    if (level === 2 && asked) {
      const WRONG: readonly KonWrong[] = [
        { content: 'Die Größe der Bohrung richtet sich nur nach der Länge der Welle', mis: 'kon-mis-sp-zentr-klein', why: ex('Such die Länge in der Formel. Welche Größen stehen dort wirklich?', 'Such die Länge in der Formel.') },
        { content: 'Der Meißel drückt gar nicht auf die Spitzen', mis: 'kon-mis-sp-zentr-last', why: ex('Der Meißel drückt gegen die Welle, und die liegt nur auf den Spitzen auf.', 'Die Welle liegt nur auf den Spitzen auf.') },
        { content: 'Unter der Wurzel spielt die Größe der Kräfte keine Rolle', mis: 'kon-mis-sp-zentr-klein', why: ex('Eine Wurzel wächst langsamer als ihr Inhalt, aber sie wächst.', 'Auch eine Wurzel wächst mit ihrem Inhalt.') },
      ]
      const why: GuidedStep = { id: 'zentrier-grund', title: 'Begründung', question: `„${asked.text}“: Womit begründest du das?`, choices: konChoices(rng, { content: asked.why }, rng.shuffle(WRONG), focus), hint: 'Such die geänderte Größe in der Formel.', explanation: ex(`${asked.why}. Also gilt: ${EFFECT[asked.effect]}.`, `${asked.why}.`), cards }
      const steps = [match, why]
      if (!showsFocus(steps, focus)) return null
      return {
        task: { ref, instruction: 'Einfluss ohne Rechnung', situation, steps, cards, resultQuestion: 'Merke:', resultText: 'Mehr Gewicht und dickere Späne brauchen eine größere Zentrierbohrung.', resultFigure: centreLoadId },
        form: `zentrier-einfluss:2:${list.map((c) => c.id).sort().join('+')}`,
        substance: `zentrier-einfluss-${topic(asked)}`,
      }
    }
    const factor = rng.pick(FACTORS)
    const both = rng.pick(['Gewicht und Vorschub', 'Gewicht und Schnitttiefe'])
    const jump: GuidedStep = {
      id: 'zentrier-vielfach',
      title: 'Wie stark?',
      question: `${both} werden beide ${factor.name} so groß. Wie ändert sich $d_1$?`,
      choices: konChoices(
        rng,
        { content: `$d_1$ wird ${factor.d}` },
        [
          { content: `$d_1$ wird ${factor.wrong[0]}`, mis: 'kon-zentrier-wurzel', why: ex('So stark wächst der Inhalt der Klammer. Was steht in der Formel noch um die Klammer herum?', 'Was steht um die Klammer herum?') },
          { content: `$d_1$ wird ${factor.wrong[1]}`, mis: 'kon-zentrier-quadrat', why: ex('Beide Kräfte wachsen gleich stark, also wächst auch ihre Summe so stark. Was macht dann die Wurzel daraus?', 'Was macht die Wurzel aus dem Vielfachen?') },
          { content: `$d_1$ wird ${factor.wrong[2]}`, mis: 'kon-mis-sp-zentr-last', why: ex('Mehr Kraft braucht nicht weniger Bohrung. Beide Größen stehen oben in der Formel.', 'Beide Größen stehen oben in der Formel.') },
        ],
        focus,
      ),
      hint: 'Beide Teile der Klammer wachsen gleich stark. Was bleibt nach der Wurzel übrig?',
      explanation: ex(`Die ganze Klammer wird ${factor.by}-mal so groß. Vor die Wurzel kommt davon $\\sqrt{${factor.by}} = ${Math.sqrt(factor.by)}$.`, `$\\sqrt{${factor.by}} = ${Math.sqrt(factor.by)}$.`),
      cards,
    }
    const steps = [match, jump]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Einfluss ohne Rechnung', situation, steps, cards, resultQuestion: 'Merke:', resultText: 'Vierfache Last, doppelter Durchmesser: Die Wurzel dämpft jede Änderung.', resultFigure: centreLoadId },
      form: `zentrier-einfluss:3:${list.map((c) => c.id).sort().join('+')}:${factor.name}`,
      substance: `zentrier-vielfach-${factor.name}`,
    }
  },
}

export const SPAN_ZENTRIER_GENERATORS: readonly KonGenerator[] = [form, rechnen, einfluss]
