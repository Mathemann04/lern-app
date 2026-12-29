import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { rat, ratToNumber } from '../../rational.ts'
import { costLinesId, costPlayId, machinesId } from '../costFigures.ts'
import { type CostLine, type Machine, type SceneKind, cheapestAt, choose, crossover, crossoverNumber, depreciation, fixedCosts, interest, lineOf, perPiece, randomComparison, randomLines, randomScene, roundCount, yearly, yearlyCents } from '../costs.ts'
import { centTex, countTex, euroTex, moneyNumber, moneyTex, numberTex, pieceTex } from '../format.ts'
import { type LimitExtra, amountStep, choiceStep, complete, costCase, limitStep, twoMachines, yearlyTex } from './kostenShared.ts'
import { fixedTex, fixedWrongs, interestTex, interestWrongs, pieceFormula, pieceWrongs } from './kostenArten.ts'
import { type KonGenerator, type KonWrong, ex, konChoices } from './shared.ts'

// Eine Maschine wählen (M15 Schritt 2):
// - maschine-waehlen: Grenzstückzahl und Kapazität, auf Klausurniveau mit einer zweiten Menge
// - maschine-knapp: Menge dicht an der Grenzstückzahl; es zählt die Begründung
// - kostenvergleich: ganze Klausuraufgabe, einmal vom Kaufpreis aus, einmal mit gegebener Abschreibung und gegebenem Zins
// - drei-maschinen: zwei Grenzstückzahlen, und wann die mittlere Maschine die billigste ist

const LIMIT_ERRORS = ['kon-grenz-summe', 'kon-grenz-eine', 'kon-grenz-fixsumme', 'kon-grenz-vorzeichen', 'kon-grenz-mal', 'kon-grenz-einheit']
const CHOICE_ERRORS = ['kon-mis-ko-seite', 'kon-kapazitaet', 'kon-mis-ko-kaufpreis', 'kon-mis-ko-automat']
const CARDS = ['kon-grenzstueckzahl', 'kon-maschinenwahl']
export const SCENES: readonly SceneKind[] = ['A', 'B', 'eng']

const keyOf = (a: CostLine, b: CostLine, count: number) => {
  const right = choose(a, b, count)
  return right && `${right.pick}-${right.reason}`
}
export const withCapacity = (l: CostLine, capacity: number): CostLine => ({ ...l, capacity })

// Menge des nächsten Jahres mit anderer Empfehlung oder anderem Grund, deutlich neben Grenzstückzahl und Kapazitäten
export function otherCount(rng: Rng, a: CostLine, b: CostLine, count: number): number | null {
  const limit = crossoverNumber(a, b)
  const far = (n: number, x: number) => Math.abs(n / x - 1) >= 0.1
  const options = [0.4, 0.55, 0.7, 0.85, 1.2, 1.4, 1.6].map((f) => roundCount(limit * f)).filter((n) => far(n, limit) && far(n, a.capacity) && n <= 0.9 * b.capacity && keyOf(a, b, n) !== null && keyOf(a, b, n) !== keyOf(a, b, count))
  return options.length > 0 ? rng.pick(options) : null
}

const waehlen: KonGenerator = {
  kind: 'maschine-waehlen',
  part: 'vergleich',
  weights: { 2: 1.5, 3: 1 },
  errors: [...LIMIT_ERRORS, ...CHOICE_ERRORS],
  free: true,
  generate(level, rng, ref, focus) {
    const c = costCase(rng)
    const lines = randomLines(rng)
    if (!lines) return null
    const kind = rng.pick(SCENES)
    const scene = randomScene(rng, kind, lines.a, lines.b)
    if (!scene) return null
    const { count } = scene
    const [a, b] = [withCapacity(lines.a, scene.capacityA), withCapacity(lines.b, scene.capacityB)]
    const figure = machinesId('fvc', 0, a, b)
    const steps: (GuidedStep | null)[] = [limitStep(rng, a, b, { figure }, focus), choiceStep(rng, a, b, count, figure, focus)]
    let later = ''
    if (level === 3) {
      const next = otherCount(rng, a, b, count)
      if (!next) return null
      later = `\nBei ${countTex(next)}: Maschine ${choose(a, b, next)!.pick}`
      steps.push(choiceStep(rng, a, b, next, figure, focus, { id: 'wahl-spaeter', title: 'Andere Menge', question: `Und wenn stattdessen ${countTex(next)} im Jahr geplant wären: Welche Empfehlung ist dann richtig begründet?` }))
    }
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Eine Maschine empfehlen',
        situation: twoMachines(c, count),
        steps,
        cards: CARDS,
        resultQuestion: 'Die Empfehlung:',
        resultText: `Grenzstückzahl ${countTex(crossover(a, b)!)} im Jahr\nBei ${countTex(count)}: Maschine ${choose(a, b, count)!.pick}${later}`,
        resultFigure: costLinesId([a, b], count),
      },
      form: `maschine-waehlen:${level}:${c.id}:${kind}`,
      substance: `wahl-${c.id}`,
    }
  },
}

// ---------------------------------------------------------------- Dicht an der Grenzstückzahl

const NEAR_TEXT = {
  'A-mehr': 'Maschine B: A ist jetzt zwar knapp billiger, bei wachsender Menge aber bald nicht mehr',
  'B-mehr': 'Maschine B: Sie ist jetzt knapp billiger, und bei wachsender Menge wird der Abstand größer',
  'A-weniger': 'Maschine A: Sie ist jetzt knapp billiger, und bei sinkender Menge wird der Abstand größer',
  'B-weniger': 'Maschine A: B ist jetzt zwar knapp billiger, bei sinkender Menge aber bald nicht mehr',
} as const
type NearKey = keyof typeof NEAR_TEXT

const knapp: KonGenerator = {
  kind: 'maschine-knapp',
  part: 'vergleich',
  weights: { 3: 1 },
  errors: [...LIMIT_ERRORS, 'kon-ohne-fix', 'kon-ohne-var', 'kon-mis-ko-seite', 'kon-mis-ko-knapp', 'kon-mis-ko-kaufpreis', 'kon-mis-ko-automat', 'kon-mis-ko-gewinn'],
  free: true,
  generate(_level, rng, ref, focus) {
    const c = costCase(rng)
    const lines = randomLines(rng)
    if (!lines) return null
    const { a, b } = lines
    const side = rng.pick(['A', 'B'] as const)
    const trend = rng.pick(['mehr', 'weniger'] as const)
    const scene = randomScene(rng, side === 'A' ? 'knappA' : 'knappB', a, b)
    if (!scene) return null
    const { count } = scene
    const figure = machinesId('fv', 0, a, b)
    const [costA, costB] = [yearlyCents(a, count), yearlyCents(b, count)]
    const difference = Math.abs(costA - costB)
    const cheap = side === 'A' ? a : b
    const key: NearKey = `${side}-${trend}`
    const pick = trend === 'mehr' ? 'B' : 'A'
    const other: NearKey = `${side === 'A' ? 'B' : 'A'}-${trend}`
    const wrong: KonWrong[] = [
      { content: NEAR_TEXT[other], mis: 'kon-mis-ko-seite', why: ex(`Vergleiche die beiden Mengen: ${countTex(count)} und ${countTex(crossover(a, b)!)}. Auf welcher Seite der Grenzstückzahl liegt der Plan?`, 'Auf welcher Seite der Grenzstückzahl liegt der Plan?') },
      ...rng.shuffle<KonWrong>([
        // knapper Vorsprung der einen Seite als sicher verkauft
        pick === side
          ? { content: `Maschine ${side === 'A' ? 'B' : 'A'}: Der Unterschied ist so klein, dass auch die Menge der nächsten Jahre keine Rolle spielt`, mis: 'kon-mis-ko-knapp', why: ex('Gerade bei einem kleinen Unterschied kommt es auf die Menge an. Lies in der Aufgabe, wohin sie sich entwickelt.', 'Wohin entwickelt sich die Menge laut Aufgabe?') }
          : { content: `Maschine ${side}: Sie ist jetzt billiger, und daran ändert auch die Menge der nächsten Jahre nichts`, mis: 'kon-mis-ko-knapp', why: ex('Der Vorsprung ist winzig. Rechne in Gedanken mit einer Menge, die um ein Zehntel in die erwartete Richtung geht.', 'Rechne mit einer um ein Zehntel veränderten Menge.') },
        trend === 'mehr' ? { content: 'Maschine A: Wer weniger Fixkosten hat, ist bei jeder Menge billiger', mis: 'kon-mis-ko-kaufpreis', why: ex('Kleine Fixkosten allein genügen nicht als Grund. Mit jedem Stück kommen die variablen Kosten dazu, und die unterscheiden sich auch.', 'Die variablen Kosten zählen auch.') } : { content: 'Maschine B: Wer je Stück weniger kostet, ist bei jeder Menge billiger', mis: 'kon-mis-ko-automat', why: ex('Stell dir zehn Stück im Jahr vor: Welche Kosten überwiegen dort? Kleine variable Kosten allein genügen nicht als Grund.', 'Gilt das auch bei zehn Stück im Jahr?') },
        { content: 'Keine von beiden: So nah an der Grenzstückzahl macht der Betrieb Verlust', mis: 'kon-mis-ko-gewinn' },
      ]),
    ]
    const steps = [
      limitStep(rng, a, b, { figure }, focus),
      amountStep(
        rng,
        {
          id: 'unterschied', title: 'Unterschied im Jahr', question: `Um wie viel unterscheiden sich die Kosten im Jahr bei ${countTex(count)}?`, correct: rat(difference, 100), unit: 'jahr', figure,
          wrongs: [
            { rule: 'kon-ohne-fix', value: rat(count * (a.unit - b.unit), 100), why: ex('Das ist nur der Unterschied der variablen Kosten. Auch die Fixkosten sind verschieden.', 'Auch die Fixkosten sind verschieden.') },
            { rule: 'kon-ohne-var', value: rat(b.fixed - a.fixed), why: ex('Das ist nur der Unterschied der Fixkosten. Mit jedem Stück holt B davon etwas auf.', 'Mit jedem Stück holt B etwas davon auf.') },
            { rule: 'kon-grenz-eine', value: yearly(cheap, count), why: ex('Das sind die gesamten Kosten einer Maschine. Gefragt ist der Abstand zwischen beiden.', 'Gefragt ist der Abstand zwischen beiden.') },
            { rule: 'kon-ohne-var', value: rat(a.fixed), why: ex('Das sind nur die Fixkosten von A. Rechne für beide Maschinen die gesamten Kosten im Jahr aus.', 'Rechne die gesamten Kosten beider Maschinen aus.') },
          ],
          hint: 'Rechne für beide Maschinen die gesamten Kosten im Jahr aus und vergleiche.',
          explanation: ex(`A: ${yearlyTex(a, count)}\nB: ${yearlyTex(b, count)}\nDer Unterschied ist klein: ${moneyTex(rat(difference, 100))} im Jahr.`, `Nur ${moneyTex(rat(difference, 100))} im Jahr.`),
          cards: ['kon-stueckkosten'],
        },
        focus,
      ),
      {
        id: 'wahl-knapp',
        title: 'Empfehlung',
        question: 'Welche Empfehlung ist hier am besten begründet?',
        choices: konChoices(rng, { content: NEAR_TEXT[key] }, wrong, focus),
        hint: 'Welche Maschine liegt jetzt vorn, und bleibt das so, wenn sich die Menge wie erwartet ändert?',
        explanation: ex(
          `Bei ${countTex(count)} ist ${side} rechnerisch billiger, aber nur um ${moneyTex(rat(difference, 100))} im Jahr. Die Menge soll ${trend === 'mehr' ? 'wachsen' : 'sinken'}. ${trend === 'mehr' ? `Über ${countTex(crossover(a, b)!)}` : `Unter ${countTex(crossover(a, b)!)}`} ist ${pick} billiger.`,
          `Dicht an der Grenzstückzahl entscheidet, wohin sich die Menge entwickelt.`,
        ),
        cards: ['kon-maschinenwahl'],
        figure: costLinesId([a, b], count),
      } satisfies GuidedStep,
    ]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Knappe Entscheidung',
        situation: `${twoMachines(c, count)} Der Vertrieb rechnet damit, dass es in den nächsten Jahren eher ${trend === 'mehr' ? 'mehr' : 'weniger'} werden. Beide Maschinen schaffen auch die größte erwartete Menge.`,
        steps,
        cards: CARDS,
        resultQuestion: 'Die Empfehlung:',
        resultText: `Grenzstückzahl ${countTex(crossover(a, b)!)} im Jahr\nJetzt ist ${side} knapp billiger, die Menge soll ${trend === 'mehr' ? 'wachsen' : 'sinken'}: Maschine ${pick}`,
        resultFigure: costPlayId(a, b, count),
      },
      form: `maschine-knapp:3:${c.id}:${key}`,
      substance: `knapp-${c.id}`,
    }
  },
}

// ---------------------------------------------------------------- Ganze Klausuraufgabe

// Kostengerade mit einem typischen Fehler bei Zins, Fixkosten oder variablen Kosten: Folgefehler der Grenzstückzahl
function faulty(m: Machine, rate: number, fault: 'zins' | 'ohne-zins' | 'ohne-energie'): CostLine {
  const line = lineOf(m, rate)
  if (fault === 'zins') return { ...line, fixed: line.fixed + interest(m, rate) }
  if (fault === 'ohne-zins') return { ...line, fixed: line.fixed - interest(m, rate) }
  return { ...line, unit: line.unit - m.energy }
}
export const limitExtras = (a: Machine, b: Machine, rate: number): LimitExtra[] => [
  { rule: 'kon-zins-voll', a: faulty(a, rate, 'zins'), b: faulty(b, rate, 'zins') },
  { rule: 'kon-fix-teil', a: faulty(a, rate, 'ohne-zins'), b: faulty(b, rate, 'ohne-zins') },
  { rule: 'kon-var-teil', a: faulty(a, rate, 'ohne-energie'), b: faulty(b, rate, 'ohne-energie') },
]

export function fixedStep(rng: Rng, name: 'A' | 'B', m: Machine, rate: number, given: boolean, figure: string, focus?: string): GuidedStep | null {
  const [d, z, s] = [depreciation(m), interest(m, rate), m.other]
  return amountStep(
    rng,
    {
      id: `fixkosten-${name.toLowerCase()}`, title: `Fixkosten von ${name}`, question: `Wie hoch sind die Fixkosten von ${name} im Jahr?`, correct: rat(fixedCosts(m, rate)), unit: 'jahr', figure,
      wrongs: given
        ? rng.shuffle([
            { rule: 'kon-fix-teil', value: rat(d + z) },
            { rule: 'kon-fix-teil', value: rat(d + s) },
            { rule: 'kon-fix-teil', value: rat(z + s) },
            { rule: 'kon-zins-voll', value: rat(d + 2 * z + s), why: ex('Hier steht der Zins doppelt drin. Der Zins in der Tabelle ist schon fertig gerechnet.', 'Der Zins in der Tabelle ist schon fertig gerechnet.') },
          ])
        : fixedWrongs(rng, m, rate),
      hint: given ? 'Was fällt im Jahr alles an, auch wenn die Maschine stillsteht?' : 'Drei Teile: Wertverlust, gebundenes Geld und die sonstigen Fixkosten.',
      explanation: ex(`Abschreibung, Zins und sonstige Fixkosten: ${fixedTex(m, rate)} im Jahr.`, `${fixedTex(m, rate)} im Jahr.`),
      cards: ['kon-kostenarten', 'kon-abschreibung'],
    },
    focus,
  )
}

export function pieceStep(rng: Rng, name: 'A' | 'B', m: Machine, line: CostLine, count: number, figure: string, focus?: string): GuidedStep | null {
  return amountStep(
    rng,
    {
      id: `stueckkosten-${name.toLowerCase()}`, title: `Kosten je Stück bei ${name}`, question: `Rechne mit der geplanten Menge: Was kostet ein Stück bei ${name} insgesamt?`, correct: perPiece(line, count), unit: 'stueck', figure,
      wrongs: rng.shuffle([...pieceWrongs(line, count), { rule: 'kon-var-teil', value: perPiece({ ...line, unit: line.unit - m.energy }, count) }, { rule: 'kon-var-teil', value: perPiece({ ...line, unit: line.unit - m.labour }, count) }]),
      hint: 'Anteil der Fixkosten je Stück plus alles, was mit einem Stück dazukommt.',
      explanation: ex(`Variable Kosten: ${centTex(line.unit)} je Stück. Dazu der Anteil der Fixkosten: ${pieceFormula(line, count)}`, pieceFormula(line, count)),
      cards: ['kon-stueckkosten'],
    },
    focus,
  )
}

const vergleich: KonGenerator = {
  kind: 'kostenvergleich',
  part: 'vergleich',
  weights: { 3: 2.4 },
  errors: [...LIMIT_ERRORS, ...CHOICE_ERRORS, 'kon-zins-voll', 'kon-zins-dauer', 'kon-zins-abschreibung', 'kon-fix-teil', 'kon-anschaffung-ganz', 'kon-abschreibung-halb', 'kon-var-teil', 'kon-ohne-fix', 'kon-ohne-var', 'kon-stueck-kehrwert'],
  free: true,
  generate(_level, rng, ref, focus) {
    const c = costCase(rng)
    const pair = randomComparison(rng, rng.chance(0.6))
    if (!pair) return null
    const { rate } = pair
    const kind = rng.pick(SCENES)
    const scene = randomScene(rng, kind, lineOf(pair.a, rate), lineOf(pair.b, rate))
    if (!scene) return null
    const { count } = scene
    const [ma, mb]: Machine[] = [{ ...pair.a, capacity: scene.capacityA }, { ...pair.b, capacity: scene.capacityB }]
    const [a, b] = [lineOf(ma, rate), lineOf(mb, rate)]
    const given = rng.chance(0.45)
    const figure = machinesId(given ? 'aislmec' : 'pnslmec', rate, ma, mb)
    const limit = limitStep(rng, a, b, { figure, extra: limitExtras(ma, mb, rate), hint: 'Du brauchst von beiden Maschinen die Fixkosten im Jahr und die variablen Kosten je Stück.' }, focus)
    const steps: (GuidedStep | null)[] = given
      ? [fixedStep(rng, 'A', ma, rate, true, figure, focus), fixedStep(rng, 'B', mb, rate, true, figure, focus), pieceStep(rng, 'A', ma, a, count, figure, focus), pieceStep(rng, 'B', mb, b, count, figure, focus), limit]
      : [
          amountStep(
            rng,
            {
              id: 'zins-b', title: 'Zins von B', question: 'Wie hoch ist der kalkulatorische Zins für B im Jahr?', correct: rat(mb.price * rate, 200), unit: 'jahr', figure, wrongs: interestWrongs(mb, rate),
              hint: 'Wie viel Geld steckt über die ganze Nutzungsdauer im Mittel in der Maschine?',
              explanation: ex(`Zinssatz mal halber Kaufpreis: ${interestTex(mb.price, rate)} im Jahr.`, `${interestTex(mb.price, rate)} im Jahr.`),
              cards: ['kon-zins'],
            },
            focus,
          ),
          fixedStep(rng, 'A', ma, rate, false, figure, focus),
          fixedStep(rng, 'B', mb, rate, false, figure, focus),
          limit,
        ]
    steps.push(choiceStep(rng, a, b, count, figure, focus))
    if (!complete(steps, focus)) return null
    const right = choose(a, b, count)!
    return {
      task: {
        ref,
        instruction: 'Kostenvergleich wie in der Klausur',
        situation: `${twoMachines(c, count)}${given ? '' : ` Der kalkulatorische Zinssatz beträgt $${rate}\\,\\%$.`}`,
        steps,
        cards: ['kon-abschreibung', 'kon-zins', 'kon-stueckkosten', 'kon-grenzstueckzahl', 'kon-maschinenwahl'],
        resultQuestion: 'Der Vergleich:',
        resultText: `Fixkosten im Jahr: A ${euroTex(a.fixed)}, B ${euroTex(b.fixed)}\nVariable Kosten je Stück: A ${centTex(a.unit)}, B ${centTex(b.unit)}\nKosten je Stück bei ${countTex(count)}: A ${pieceTex(perPiece(a, count))}, B ${pieceTex(perPiece(b, count))}\nGrenzstückzahl ${countTex(crossover(a, b)!)} im Jahr\nEmpfehlung: Maschine ${right.pick}${right.reason === 'kapazitaet' ? ', weil A die Menge nicht schafft' : ''}`,
        resultFigure: costLinesId([a, b], count),
      },
      form: `kostenvergleich:3:${given ? 'tabelle' : 'preis'}:${c.id}:${kind}`,
      substance: `vergleich-${c.id}`,
    }
  },
}

// ---------------------------------------------------------------- Drei Maschinen

export type Three = { readonly a: CostLine; readonly b: CostLine; readonly c: CostLine; readonly first: number; readonly second: number }
// nie: Die mittlere Maschine ist bei keiner Menge die billigste
export function threeLines(rng: Rng, never: boolean): Three | null {
  const lines = randomLines(rng)
  if (!lines) return null
  const { a, b } = lines
  const first = crossoverNumber(a, b)
  const second = roundCount(first * (never ? rng.pick([0.4, 0.5, 0.6]) : rng.pick([1.8, 2, 2.5, 3])))
  const saved = 10 * rng.int(1, Math.max(1, Math.floor((b.unit - 10) / 10)))
  const more = (second * saved) / 100
  if (b.unit - saved < 10 || more % 100 !== 0 || more < 2000 || more > 90_000) return null
  const c = { fixed: b.fixed + more, unit: b.unit - saved, capacity: 0 }
  return { a, b, c, first, second }
}

const drei: KonGenerator = {
  kind: 'drei-maschinen',
  part: 'vergleich',
  weights: { 3: 1 },
  errors: [...LIMIT_ERRORS, 'kon-mis-ko-seite', 'kon-mis-ko-kaufpreis', 'kon-mis-ko-automat', 'kon-ohne-fix', 'kon-ohne-var'],
  free: true,
  generate(_level, rng, ref, focus) {
    const never = rng.chance(0.35)
    const three = threeLines(rng, never)
    if (!three) return null
    const { a, b, c, first, second } = three
    const place = costCase(rng)
    const lines = [a, b, c]
    const [low, high] = [Math.min(first, second), Math.max(first, second)]
    // geplante Menge, bei der die billigste einen klaren Vorsprung hat
    const count = roundCount(never ? high * rng.pick([1.5, 1.8]) : rng.pick([(low + high) / 2, high * 1.5, low * 0.6]))
    const costs = lines.map((l) => yearlyCents(l, count))
    const best = cheapestAt(lines, count)
    if (best === null || costs.some((x, i) => i !== best && x < 1.06 * costs[best])) return null
    const figure = machinesId('fv', 0, a, b, c)
    const range = {
      between: `Zwischen $${numberTex(low, 0)}$ und $${numberTex(high, 0)}$ Stück im Jahr`,
      above: `Über $${numberTex(first, 0)}$ Stück im Jahr`,
      below: `Bei allen Mengen unter $${numberTex(second, 0)}$ Stück im Jahr`,
      never: 'Bei keiner Menge, A oder C ist immer billiger',
    }
    const checkBoth = ex('B muss gegen zwei Maschinen gewinnen. Prüfe eine Menge aus diesem Bereich gegen A und gegen C.', 'Prüfe B gegen A und gegen C.')
    const checkLimits = ex('Vergleiche die beiden Grenzstückzahlen und prüfe eine Menge, die zwischen ihnen liegt, gegen A und gegen C.', 'Prüfe eine Menge zwischen den beiden Grenzstückzahlen.')
    const wrong: KonWrong[] = [
      never ? { content: range.between, mis: 'kon-mis-ko-seite', why: checkBoth } : { content: range.never, mis: 'kon-mis-ko-seite', why: checkLimits },
      { content: range.above, mis: 'kon-mis-ko-automat', why: ex('Dort ist B billiger als A. Was ist aber mit C, die je Stück noch weniger kostet?', 'Und wie steht B dort gegen C?') },
      { content: range.below, mis: 'kon-mis-ko-kaufpreis', why: ex('Dort ist B billiger als C. Was ist aber mit A, die noch kleinere Fixkosten hat?', 'Und wie steht B dort gegen A?') },
    ]
    const names = ['A', 'B', 'C']
    const others = lines.map((l, i) => ({ l, i })).filter(({ i }) => i !== best)
    const steps = [
      limitStep(rng, a, b, { figure }, focus),
      limitStep(rng, b, c, { id: 'grenze-bc', names: ['B', 'C'], figure }, focus),
      {
        id: 'mittlere',
        title: 'Die mittlere Maschine',
        question: 'Bei welchen Mengen ist B die billigste der drei Maschinen?',
        choices: konChoices(rng, { content: never ? range.never : range.between }, wrong, focus),
        hint: 'Ab welcher Menge schlägt B die Maschine A, und bis zu welcher Menge schlägt B die Maschine C?',
        explanation: never
          ? ex(`A ist billiger als B, solange es weniger als ${countTex(first)} sind. C ist billiger als B, sobald es mehr als ${countTex(second)} sind. Beides zusammen deckt alle Mengen ab, für B bleibt nichts übrig.`, `Unter ${countTex(first)} schlägt A die B, über ${countTex(second)} schlägt C die B.`)
          : ex(`Über ${countTex(first)} ist B billiger als A, unter ${countTex(second)} billiger als C. Beides zugleich gilt nur dazwischen.`, `Über ${countTex(first)} schlägt B die A, unter ${countTex(second)} die C.`),
        cards: ['kon-grenzstueckzahl'],
        figure,
      } satisfies GuidedStep,
      amountStep(
        rng,
        {
          id: 'kleinste-kosten', title: 'Kosten der billigsten', question: `Geplant sind ${countTex(count)} im Jahr. Was kostet die billigste Maschine dann im Jahr?`, correct: rat(costs[best], 100), unit: 'jahr', figure,
          wrongs: [
            ...others.map(({ l, i }) => ({ rule: i < best ? 'kon-mis-ko-kaufpreis' : 'kon-mis-ko-automat', value: yearly(l, count), why: ex(`So viel kostet Maschine ${names[i]}. Vergleiche ihre Kosten mit denen der beiden anderen.`, `Das sind die Kosten von ${names[i]}. Ist sie die billigste?`) })),
            { rule: 'kon-ohne-fix', value: rat(count * lines[best].unit, 100) },
            { rule: 'kon-ohne-var', value: rat(lines[best].fixed), why: ex('Das sind nur Fixkosten. Mit jedem Stück kommen Lohn, Material und Energie dazu.', 'Es fehlen die variablen Kosten.') },
          ],
          hint: 'Entscheide zuerst mit den Grenzstückzahlen, welche Maschine es ist.',
          explanation: ex(lines.map((l, i) => `${names[i]}: ${yearlyTex(l, count)}`).join('\n'), `Maschine ${names[best]}: ${yearlyTex(lines[best], count)}`),
          cards: ['kon-stueckkosten'],
        },
        focus,
      ),
    ]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Drei Maschinen vergleichen',
        situation: `${place.parts}: Zur Wahl stehen drei Maschinen. A wird von Hand bedient, B arbeitet halb automatisch, C ganz automatisch. Alle drei schaffen die geplante Menge.`,
        steps,
        cards: CARDS,
        resultQuestion: 'Der Vergleich:',
        resultText: never
          ? `Bis ${countTex(ratToNumber(crossover(a, c)!))} im Jahr ist A am billigsten, darüber C. B ist es nie.\nBei ${countTex(count)}: Maschine ${names[best]} mit $${moneyNumber(rat(costs[best], 100))}$\u00a0€ im Jahr`
          : `Bis ${countTex(first)} im Jahr ist A am billigsten, danach B, ab ${countTex(second)} C.\nBei ${countTex(count)}: Maschine ${names[best]} mit $${moneyNumber(rat(costs[best], 100))}$\u00a0€ im Jahr`,
        resultFigure: costLinesId(lines, count),
      },
      form: `drei-maschinen:3:${never ? 'nie' : names[best]}:${place.id}`,
      substance: `drei-${place.id}`,
    }
  },
}

export const KOSTEN_WAHL_GENERATORS: readonly KonGenerator[] = [waehlen, knapp, vergleich, drei]
