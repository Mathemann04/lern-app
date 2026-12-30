import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratDiv, ratMul, ratToNumber } from '../../rational.ts'
import { centNumber, countTex, moneyNumber, moneyTex, numberTex, pieceTex, withUnit } from '../format.ts'
import { weldCaseId } from '../weldFigures.ts'
import { type Letter, type Trait, WELD_CASES, type WeldCase, type WeldChoice, letterOf, sideOf } from '../weldCases.ts'
import { type Amount, amountStep, complete, equals, showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Zwei Ausführungen eines Schweißteils vergleichen (M15 Schritt 6; Frageart der Prüfungen: Merkmale zuordnen, dann begründet wählen):
// - ausfuehrung-merkmale: Merkmale zu A, B oder beiden, ab Vertiefung mit Wahl
// - ausfuehrung-wahl: nach der Lage wählen und begründen, dann mit geänderter Lage noch einmal
// - ausfuehrung-stueckzahl: gesparte Schweißzeit in Geld umrechnen und die Stückzahl finden, ab der sich das Biegewerkzeug lohnt (auch frei)

const PART = 'vergleich'
const CARD = 'kon-schweiss-vergleich'
const COST = 'kon-schweiss-kosten'
const BOTH = 'beide'
const f = String.raw
const introduce = (c: WeldCase) => `${c.name}: Zur Wahl stehen Ausführung A und Ausführung B.`

// ---------------------------------------------------------------- Merkmale zuordnen

const answerOf = (t: Trait, swapped: boolean) => (t.holds === BOTH ? BOTH : letterOf(t.holds, swapped))
export function traitStep(c: WeldCase, traits: readonly Trait[], swapped: boolean): GuidedStep {
  const targets = [
    { id: 'A', content: 'Nur Ausführung A' },
    { id: 'B', content: 'Nur Ausführung B' },
    { id: BOTH, content: 'Beide Ausführungen' },
  ]
  return {
    id: 'ausfuehrung-merkmale',
    title: 'Merkmale zuordnen',
    question: 'Für welche Ausführung gilt das?',
    choices: [],
    match: {
      rows: traits.map((t): MatchRow => {
        const answer = answerOf(t, swapped)
        return {
          id: t.id,
          content: t.text,
          answer,
          traps: targets
            .filter((x) => x.id !== answer)
            .map((x) =>
              x.id === BOTH
                ? rowTrap(x.id, 'kon-mis-sn-vorteil', ex('Eine der beiden Ausführungen hat diese Eigenschaft nicht. Vergleiche die beiden Bilder Teil für Teil.', 'Eine der beiden hat diese Eigenschaft nicht.'))
                : answer === BOTH
                  ? rowTrap(x.id, 'kon-mis-sn-vorteil', ex('Prüf dasselbe auch an der anderen Ausführung.', 'Prüf dasselbe an der anderen Ausführung.'))
                  : rowTrap(x.id, t.mis, ex('Bei dieser Ausführung trifft das nicht zu. Vergleiche beide Bilder genau in diesem Punkt.', 'Vergleiche beide Bilder genau in diesem Punkt.')),
            ),
        }
      }),
      targets,
    },
    hint: 'Zähl in jedem Bild zuerst die Einzelteile und dann die Nähte.',
    explanation: { detailed: traits.map((t) => `${t.text}: ${t.holds === BOTH ? 'beide' : `nur ${letterOf(t.holds, swapped)}`}. ${t.why}.`).join('\n'), short: traits.map((t) => `${t.text}: ${t.holds === BOTH ? 'beide' : `nur ${letterOf(t.holds, swapped)}`}.`).join('\n') },
    cards: [CARD],
    figure: weldCaseId(c.id, swapped),
  }
}

// mindestens ein Merkmal je Ziel, sonst verriete die Verteilung nichts oder zu viel
export function drawTraits(rng: Rng, c: WeldCase, count: number): Trait[] {
  const groups = (['eins', 'zwei', BOTH] as const).map((s) => rng.shuffle(c.traits.filter((t) => t.holds === s)))
  const first = groups.map((g) => g[0])
  const rest = rng.shuffle(c.traits.filter((t) => !first.includes(t))).slice(0, count - 3)
  return rng.shuffle([...first, ...rest])
}

// ---------------------------------------------------------------- Wählen und begründen

export function pickStep(rng: Rng, c: WeldCase, ch: WeldChoice, swapped: boolean, spec: { readonly id: string; readonly title: string; readonly question?: string }, focus?: string): GuidedStep {
  const mine = letterOf(ch.pick, swapped)
  const other: Letter = mine === 'A' ? 'B' : 'A'
  const say = (l: Letter, reason: string) => `Ausführung ${l}: ${reason}`
  const wrong: KonWrong[] = [
    { content: say(mine, ch.wrongSame[0]), mis: ch.wrongSame[1], why: ch.wrongSame[2] },
    ...ch.wrongOther.map(([text, mis, why]): KonWrong => ({ content: say(other, text), mis, why })),
  ]
  return {
    question: `${ch.when} Welche Ausführung wählst du, und warum?`,
    ...spec,
    choices: konChoices(rng, { content: say(mine, ch.reason) }, wrong, focus),
    hint: 'Welche Angabe zur Lage ist die wichtigste? Prüf damit beide Ausführungen.',
    explanation: ex(`Hier passt ${mine}, also ${c[ch.pick]}: ${ch.reason}.`, `Ausführung ${mine}: ${ch.reason}.`),
    cards: [CARD],
    figure: weldCaseId(c.id, swapped),
  }
}
const choiceMis = WELD_CASES.flatMap((c) => c.choices.flatMap((ch) => [ch.wrongSame[1], ...ch.wrongOther.map((w) => w[1])]))
const traitMis = WELD_CASES.flatMap((c) => c.traits.filter((t) => t.holds !== BOTH).map((t) => t.mis))
const union = (...lists: (readonly string[])[]) => [...new Set(lists.flat())]

const traitsKind: KonGenerator = {
  kind: 'ausfuehrung-merkmale',
  part: PART,
  weights: { 1: 8, 2: 6, 3: 6 },
  errors: union(['kon-mis-sn-vorteil'], traitMis, choiceMis),
  generate(level, rng, ref, focus) {
    const c = rng.pick(WELD_CASES)
    const swapped = rng.chance(0.5)
    const traits = drawTraits(rng, c, level === 1 ? 4 : 5)
    const ch = rng.pick(c.choices)
    const steps = [traitStep(c, traits, swapped), ...(level === 1 ? [] : [pickStep(rng, c, ch, swapped, { id: 'ausfuehrung-wahl', title: 'Wählen und begründen' }, focus)])]
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Zwei Ausführungen vergleichen',
        situation: introduce(c),
        steps,
        cards: [CARD],
        resultQuestion: level === 1 ? 'So unterscheiden sie sich:' : 'Deine Wahl:',
        resultText: level === 1 ? `A: ${c[sideOf('A', swapped)]}.\nB: ${c[sideOf('B', swapped)]}.` : `Ausführung ${letterOf(ch.pick, swapped)}: ${ch.reason}.`,
        resultFigure: weldCaseId(c.id, swapped),
      },
      form: `ausfuehrung-merkmale:${level}:${c.id}${swapped ? 't' : ''}:${traits.map((t) => t.id).sort().join('+')}${level === 1 ? '' : `:${ch.id}`}`,
      substance: `ausfuehrung-${c.id}`,
    }
  },
}

const pickKind: KonGenerator = {
  kind: 'ausfuehrung-wahl',
  part: PART,
  weights: { 1: 4, 2: 3, 3: 3 },
  errors: union(choiceMis),
  generate(level, rng, ref, focus) {
    const c = rng.pick(WELD_CASES)
    const swapped = rng.chance(0.5)
    const [first, second] = rng.shuffle([...c.choices])
    const steps = [pickStep(rng, c, first, swapped, { id: 'ausfuehrung-wahl', title: 'Wählen und begründen' }, focus), ...(level === 1 ? [] : [pickStep(rng, c, second, swapped, { id: 'ausfuehrung-anders', title: 'Andere Lage', question: `Jetzt liegt der Fall anders: ${second.when} Welche Ausführung passt nun, und warum?` }, focus)])]
    if (!showsFocus(steps, focus)) return null
    const last = level === 1 ? first : second
    return {
      task: { ref, instruction: 'Passende Ausführung wählen', situation: introduce(c), steps, cards: [CARD], resultQuestion: 'Deine Wahl:', resultText: `Ausführung ${letterOf(last.pick, swapped)}: ${last.reason}.`, resultFigure: weldCaseId(c.id, swapped) },
      form: `ausfuehrung-wahl:${level}:${c.id}${swapped ? 't' : ''}:${first.id}`,
      substance: `ausfuehrung-wahl-${c.id}`,
    }
  },
}

// ---------------------------------------------------------------- Biegen statt schweißen: ab wann lohnt es sich?

export type SavingCase = {
  readonly part: string
  // gesparte Nahtlänge je Stück in mm, Vorschub in mm/min, Stundensatz in €, Preis des Biegewerkzeugs in €
  readonly saved: number
  readonly speed: number
  readonly rate: number
  readonly tool: number
}
const FOLDED = ['Gehäuse einer Schaltanlage', 'Werkzeugkasten', 'Ölwanne', 'Kabelkanal', 'Sitzgestell', 'Trittstufe', 'Verkleidung einer Säge', 'Halter für einen Tank', 'Kasten für einen Feuerlöscher', 'Futterrinne'] as const
export const weldMinutes = (c: SavingCase) => ratDiv(rat(c.saved), rat(c.speed))
export const savedPerPiece = (c: SavingCase) => ratDiv(ratMul(weldMinutes(c), rat(c.rate)), rat(60))
export const breakEven = (c: SavingCase) => ratDiv(rat(c.tool), savedPerPiece(c))

export function drawSaving(rng: Rng): SavingCase | null {
  const c: SavingCase = { part: rng.pick(FOLDED), speed: rng.pick([200, 250, 300, 400, 500]), saved: 0, rate: rng.pick([48, 60, 72, 90]), tool: rng.pick([600, 900, 1200, 1800, 2400, 3000, 3600, 4500]) }
  const minutes = rng.pick([2, 2.5, 3, 4, 5, 6])
  const done = { ...c, saved: minutes * c.speed }
  const count = ratToNumber(breakEven(done))
  return done.saved >= 500 && done.saved <= 2500 && Number.isInteger(count) && count >= 100 ? done : null
}
export const savingText = (c: SavingCase) =>
  `${c.part}: Bisher sind zwei Kanten geschweißt. Werden sie gebogen, fallen je Stück ${withUnit(c.saved, 'mm')} Naht weg. Der Schweißer schafft ${withUnit(c.speed, 'mm')} Naht in der Minute, eine Arbeitsstunde kostet ${moneyTex(c.rate)}. Das Biegewerkzeug kostet einmalig ${moneyTex(c.tool)}. Die Kosten für das Biegen selbst lassen wir weg.`

export const timeStep = (rng: Rng, c: SavingCase, focus?: string): GuidedStep | null =>
  amountStep(
    rng,
    {
      id: 'schweiss-zeit',
      title: 'Gesparte Schweißzeit',
      question: 'Wie viele Minuten Schweißzeit fallen je Stück weg?',
      correct: weldMinutes(c),
      unit: 'min',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-schweiss-zeit-umgekehrt', value: ratDiv(rat(c.speed), rat(c.saved)) },
        { rule: 'kon-schweiss-zeit-kanten', value: ratMul(rat(2), weldMinutes(c)) },
        { rule: 'kon-schweiss-zeit-stunde', value: ratMul(rat(60), weldMinutes(c)) },
      ]),
      hint: 'Wie oft passt das Stück, das er in einer Minute schafft, in die gesparte Länge?',
      explanation: ex(f`Gesparte Länge durch Länge je Minute: $\frac{${numberTex(c.saved)}}{${numberTex(c.speed)}} ${equals(ratMul(weldMinutes(c), rat(100)))} ${numberTex(ratToNumber(weldMinutes(c)))}\,\text{min}$.`, f`$\frac{${numberTex(c.saved)}}{${numberTex(c.speed)}} ${equals(ratMul(weldMinutes(c), rat(100)))} ${numberTex(ratToNumber(weldMinutes(c)))}\,\text{min}$.`),
      cards: [COST],
    },
    focus,
  )

// minutes: in der Klausur auch die selbst ausgerechnete Zeit
export function moneyStep(rng: Rng, c: SavingCase, minutes: Rational, focus?: string): GuidedStep | null {
  const value = ratDiv(ratMul(minutes, rat(c.rate)), rat(60))
  return amountStep(
    rng,
    {
      id: 'schweiss-geld',
      title: 'Ersparnis je Stück',
      question: 'Wie viel Geld spart das je Stück?',
      correct: value,
      unit: 'stueck',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-schweiss-lohn-stunde', value: ratMul(minutes, rat(c.rate)) },
        { rule: 'kon-schweiss-lohn-ganz', value: rat(c.rate) },
        { rule: 'kon-schweiss-lohn-geteilt', value: ratDiv(rat(c.rate), minutes) },
        { rule: 'kon-schweiss-lohn-hundert', value: ratDiv(ratMul(minutes, rat(c.rate)), rat(100)) },
      ]),
      hint: 'Der Preis gilt für eine Stunde. Was kostet eine Minute?',
      explanation: ex(f`Eine Minute kostet ein Sechzigstel der Stunde: $${numberTex(ratToNumber(minutes))} \cdot \frac{${moneyNumber(c.rate)}}{60} ${equals(ratMul(value, rat(100)))} ${centNumber(Math.round(ratToNumber(value) * 100))}$ € je Stück.`.replace('$ €', '$\u00a0€'), f`$${numberTex(ratToNumber(minutes))} \cdot \frac{${moneyNumber(c.rate)}}{60} ${equals(ratMul(value, rat(100)))} ${centNumber(Math.round(ratToNumber(value) * 100))}$ € je Stück.`.replace('$ €', '$\u00a0€')),
      cards: [COST],
    },
    focus,
  )
}

export function countStepOf(rng: Rng, c: SavingCase, each: Rational, focus?: string): GuidedStep | null {
  const value = ratDiv(rat(c.tool), each)
  const e = centNumber(Math.round(ratToNumber(each) * 100))
  return amountStep(
    rng,
    {
      id: 'schweiss-stueckzahl',
      title: 'Lohnende Stückzahl',
      question: 'Ab wie vielen Stück lohnt sich das Biegewerkzeug?',
      correct: value,
      unit: 'stueckzahl',
      wrongs: rng.shuffle<Amount>([
        { rule: 'kon-schweiss-stueck-lohn', value: ratDiv(rat(c.tool), rat(c.rate)) },
        { rule: 'kon-schweiss-stueck-mal', value: ratMul(rat(c.tool), each) },
        { rule: 'kon-schweiss-stueck-zeit', value: ratDiv(rat(c.tool), weldMinutes(c)) },
      ]),
      hint: 'Mit jedem Stück kommt ein kleiner Betrag zurück. Wie oft braucht es ihn, bis das Werkzeug bezahlt ist?',
      explanation: ex(f`Preis des Werkzeugs durch Ersparnis je Stück: $\frac{${numberTex(c.tool)}}{${e}} ${equals(value)} ${numberTex(ratToNumber(value), 0)}$ Stück. Darüber ist Biegen billiger.`, f`$\frac{${numberTex(c.tool)}}{${e}} ${equals(value)} ${numberTex(ratToNumber(value), 0)}$ Stück.`),
      cards: [COST],
    },
    focus,
  )
}

export function worthStep(rng: Rng, limit: number, count: number, focus?: string): GuidedStep {
  const bend = count > limit
  const texts = { bend: 'Biegen: Das Werkzeug ist bis dahin längst bezahlt', weld: 'Schweißen: So viele Stück bezahlen das Werkzeug nicht' }
  return {
    id: 'schweiss-entscheidung',
    title: 'Entscheiden',
    question: `Gebraucht werden insgesamt ${countTex(count)}. Wie entscheidest du dich?`,
    choices: konChoices(
      rng,
      { content: bend ? texts.bend : texts.weld },
      [
        { content: bend ? texts.weld : texts.bend, mis: 'kon-schweiss-seite' },
        { content: 'Biegen: Weniger Naht ist bei jeder Stückzahl billiger', mis: 'kon-mis-sn-stueck', why: ex('Auch das Werkzeug kostet Geld, und das einmal vor dem ersten Stück. Vergleiche die beiden Stückzahlen.', 'Auch das Werkzeug kostet Geld.') },
        { content: 'Schweißen: Ein Werkzeug zu kaufen lohnt sich nie', mis: 'kon-mis-sn-stueck', why: ex('Mit jedem Stück holt das Werkzeug etwas von seinem Preis zurück. Vergleiche die beiden Stückzahlen.', 'Mit jedem Stück holt es etwas von seinem Preis zurück.') },
      ],
      focus,
    ),
    hint: 'Vergleiche die geplante Stückzahl mit der, die du ausgerechnet hast.',
    explanation: ex(`Das Werkzeug ist nach ${countTex(limit)} bezahlt, geplant sind ${countTex(count)}.`, `${countTex(count)} gegen ${countTex(limit)}.`),
    cards: [COST],
  }
}

const numbers: KonGenerator = {
  kind: 'ausfuehrung-stueckzahl',
  part: PART,
  free: true,
  weights: { 2: 5, 3: 6 },
  errors: ['kon-schweiss-zeit-umgekehrt', 'kon-schweiss-zeit-kanten', 'kon-schweiss-zeit-stunde', 'kon-schweiss-lohn-stunde', 'kon-schweiss-lohn-ganz', 'kon-schweiss-lohn-geteilt', 'kon-schweiss-lohn-hundert', 'kon-schweiss-stueck-lohn', 'kon-schweiss-stueck-mal', 'kon-schweiss-stueck-zeit', 'kon-schweiss-seite', 'kon-mis-sn-stueck'],
  generate(level, rng, ref, focus) {
    const c = drawSaving(rng)
    if (!c) return null
    const minutes = weldMinutes(c)
    const each = savedPerPiece(c)
    const limit = ratToNumber(breakEven(c))
    const count = 50 * Math.round((limit * rng.pick([0.4, 0.6, 1.6, 2.5])) / 50)
    const steps: (GuidedStep | null)[] = [timeStep(rng, c, focus), moneyStep(rng, c, minutes, focus), countStepOf(rng, c, each, focus)]
    if (level === 3) {
      if (count < 20 || Math.abs(count / limit - 1) < 0.15) return null
      steps.push(worthStep(rng, limit, count, focus))
    }
    if (!complete(steps, focus)) return null
    return {
      task: { ref, instruction: 'Biegen statt schweißen: Ab wann lohnt es sich?', situation: savingText(c), steps, cards: [COST, CARD], resultQuestion: 'Lohnende Stückzahl:', resultText: `Je Stück werden ${pieceTex(each)} gespart, nach ${countTex(limit)} ist das Werkzeug bezahlt.` },
      form: `ausfuehrung-stueckzahl:${level}:${c.part}:${c.saved}-${c.speed}-${c.rate}-${c.tool}`,
      substance: `ausfuehrung-stueckzahl-${ratToNumber(minutes)}`,
    }
  },
}

export const SCHWEISS_VERGLEICH_GENERATORS: readonly KonGenerator[] = [traitsKind, pickKind, numbers]
