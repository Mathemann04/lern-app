import type { Chosen, ExamItem, ExamPart, ExamTask } from '../../exam/types.ts'
import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { rat } from '../../rational.ts'
import { costLinesId, machinesId } from '../costFigures.ts'
import { type CostLine, type Machine, choose, crossover, depreciation, lineOf, randomComparison, randomScene } from '../costs.ts'
import { countTex, moneyNumber, numberTex } from '../format.ts'
import { interestTex, interestWrongs } from '../generators/kostenArten.ts'
import { amountStep, choiceStep, costCase, euros, limitStep, twoMachines } from '../generators/kostenShared.ts'
import { SCENES, fixedStep, limitExtras, otherCount, pieceStep } from '../generators/kostenWahl.ts'
import { ex } from '../generators/shared.ts'
import { examBuilder, followItem, openItem, positive, stepItem } from './shared.ts'

// Klausuraufgabe 2 „Kostenvergleich“ (M15 Schritt 4), 7 Punkte. Zahlen und Schritte wie bei der Aufgabenart „kostenvergleich“ des Themas
// „Kosten und Wirtschaftlichkeit“ (kostenWahl.ts), dort beim Üben, hier mit Punkten und Folgefehlern:
// a) Fixkosten beider Maschinen und Kosten je Stück (4), mit Kaufpreis in der Tabelle auch der kalkulatorische Zins
// b) Grenzstückzahl und begründete Empfehlung (3), dazu manchmal eine zweite Menge oder die Skizze der Kostengeraden
// Folgefehler: Kosten je Stück und Grenzstückzahl aus den eigenen Fixkosten, die Empfehlung aus der eigenen Grenzstückzahl.

export const TASK2_POINTS = 7

// Fixkosten aus der Abschreibung, dem eigenen Zins und den sonstigen Fixkosten
function fixedOwn(rng: Rng, m: Machine, ownInterest: number): GuidedStep | null {
  const d = depreciation(m)
  const total = d + ownInterest + m.other
  const line = `$${moneyNumber(d)} + ${moneyNumber(euros(ownInterest))} + ${numberTex(m.other)} = ${moneyNumber(euros(total))}$\u00a0€ im Jahr.`
  return amountStep(rng, {
    id: 'fixkosten-b', title: 'Fixkosten von B', question: '', hint: '', cards: ['kon-kostenarten', 'kon-abschreibung'], correct: euros(total), unit: 'jahr',
    wrongs: rng.shuffle([
      { rule: 'kon-fix-teil', value: euros(d + m.other) },
      { rule: 'kon-fix-teil', value: euros(d + ownInterest) },
      { rule: 'kon-anschaffung-ganz', value: euros(m.price + ownInterest + m.other) },
      { rule: 'kon-fix-teil', value: euros(ownInterest + m.other) },
    ]),
    explanation: ex(`Mit deinem Zins: Abschreibung, Zins und sonstige Fixkosten sind ${line}`, line),
  })
}

// Empfehlung mit der eigenen Grenzstückzahl: B so verschoben, dass sich die Geraden dort schneiden
function ownChoice(rng: Rng, a: CostLine, b: CostLine, count: number, limit: number): GuidedStep | null {
  if (Math.abs(count / limit - 1) < 0.03) return null
  const moved: CostLine = { ...b, fixed: a.fixed + Math.round((limit * (a.unit - b.unit)) / 100) }
  const right = choose(a, moved, count)
  if (!right || !crossover(a, moved)) return null
  const side = count < limit ? 'darunter' : 'darüber'
  const cheaper = count < limit ? 'A' : 'B'
  const text = `Deine Grenzstückzahl ist ${countTex(limit)}. Geplant sind ${countTex(count)}, das liegt ${side}: Maschine ${cheaper} ist billiger.${right.reason === 'kapazitaet' ? ` Sie schafft die Menge aber nicht, es bleibt ${right.pick}.` : ''}`
  return { ...choiceStep(rng, a, moved, count, undefined), explanation: ex(text, text) }
}

const attempt = (rng: Rng, key: string): ExamTask | null => {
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
  const given = rng.chance(0.4)
  const withInterest = !given && rng.chance(0.55)
  const figure = machinesId(given ? 'aislmec' : 'pnslmec', rate, ma, mb)

  // a) Fixkosten und Kosten je Stück
  const fixA = fixedStep(rng, 'A', ma, rate, given, figure)
  const fixB = fixedStep(rng, 'B', mb, rate, given, figure)
  const pieceA = pieceStep(rng, 'A', ma, a, count, figure)
  const pieceB = pieceStep(rng, 'B', mb, b, count, figure)
  if (!fixA || !fixB || !pieceA || !pieceB) return null
  const pieceItem = (name: 'A' | 'B', step: GuidedStep, m: Machine, line: CostLine): ExamItem => {
    const from = name === 'A' ? 'a-fix-a' : 'a-fix-b'
    return followItem(key, step, { id: `a-stueck-${name.toLowerCase()}`, points: 1, dependsOn: [from], question: `Was kostet ein Stück bei ${name} insgesamt, wenn die geplante Menge gefertigt wird?` }, (chosen, own) => {
      const fixed = positive(chosen, from)
      return fixed ? pieceStep(own, name, m, { ...line, fixed: Math.round(fixed) }, count, figure) : null
    })
  }
  const items: ExamItem[] = []
  let partA: ExamPart
  if (withInterest) {
    const zins = amountStep(rng, {
      id: 'zins-b', title: 'Zins von B', question: 'Wie hoch ist der kalkulatorische Zins für B im Jahr?', correct: rat(mb.price * rate, 200), unit: 'jahr', wrongs: interestWrongs(mb, rate), hint: '', cards: ['kon-zins'],
      explanation: ex(`Zinssatz mal halber Kaufpreis: ${interestTex(mb.price, rate)} im Jahr.`, `${interestTex(mb.price, rate)} im Jahr.`),
    })
    if (!zins) return null
    const only = rng.pick(['A', 'B'] as const)
    items.push(
      stepItem(fixA, { id: 'a-fix-a', points: 1 }),
      stepItem(zins, { id: 'a-zins-b', points: 1 }),
      followItem(key, fixB, { id: 'a-fix-b', points: 1, dependsOn: ['a-zins-b'] }, (chosen, own) => {
        const z = positive(chosen, 'a-zins-b')
        return z ? fixedOwn(own, mb, z) : null
      }),
      only === 'A' ? pieceItem('A', pieceA, ma, a) : pieceItem('B', pieceB, mb, b),
    )
    partA = { id: 'a', prompt: `Berechne die Fixkosten beider Maschinen im Jahr, für B auch den kalkulatorischen Zins, und die Kosten je Stück bei Maschine ${only}.`, points: 4, items }
  } else {
    items.push(stepItem(fixA, { id: 'a-fix-a', points: 1 }), stepItem(fixB, { id: 'a-fix-b', points: 1 }), pieceItem('A', pieceA, ma, a), pieceItem('B', pieceB, mb, b))
    partA = { id: 'a', prompt: 'Berechne für beide Maschinen die Fixkosten im Jahr und die Kosten je Stück bei der geplanten Menge.', points: 4, items }
  }

  // b) Grenzstückzahl und Empfehlung
  const limit = limitStep(rng, a, b, { extra: limitExtras(ma, mb, rate) })
  if (!limit) return null
  const extra = rng.pick(['nur-wahl', 'zweite-menge', 'skizze'] as const)
  const second = extra === 'zweite-menge' ? otherCount(rng, a, b, count) : null
  if (extra === 'zweite-menge' && second === null) return null
  const limitItem = followItem(key, limit, { id: 'b-grenze', points: extra === 'nur-wahl' ? 2 : 1, dependsOn: ['a-fix-a', 'a-fix-b'] }, (chosen, own) => {
    const [fa, fb] = [positive(chosen, 'a-fix-a'), positive(chosen, 'a-fix-b')]
    if (!fa || !fb) return null
    const [la, lb] = [{ ...a, fixed: Math.round(fa) }, { ...b, fixed: Math.round(fb) }]
    return crossover(la, lb) ? limitStep(own, la, lb, {}) : null
  })
  const ASK = 'Der Betrieb kauft genau eine Maschine. Welche empfiehlst du, und warum?'
  const choiceItem = (id: string, n: number, title: string, question: string) =>
    followItem(key, choiceStep(rng, a, b, n, undefined), { id, points: 1, title, question, paper: true, dependsOn: ['b-grenze'] }, (chosen: Chosen, own) => {
      const mine = positive(chosen, 'b-grenze')
      return mine ? ownChoice(own, a, b, n, mine) : null
    })
  const partB: ExamItem[] = [limitItem]
  if (extra === 'skizze')
    partB.push(
      openItem({
        id: 'b-skizze', title: 'Skizze', points: 1, question: 'Skizziere für beide Maschinen die Kosten im Jahr über der Stückzahl.',
        keys: [
          ['start', 'Beide Geraden beginnen über null, bei den Fixkosten; die von B beginnt höher', 0.5],
          ['schnitt', 'Die Gerade von A ist steiler, beide schneiden sich bei der Grenzstückzahl', 0.5],
        ],
        solution: costLinesId([a, b]),
        why: ex('Schon ohne ein einziges Stück fallen die Fixkosten an. Mit jedem Stück kommen die variablen Kosten dazu: Je größer sie sind, desto steiler die Gerade.', 'Anfang der Geraden: Fixkosten. Steigung: variable Kosten.'),
        cards: ['kon-grenzstueckzahl'],
      }),
    )
  partB.push(choiceItem('b-wahl', count, 'Empfehlung', ASK))
  if (second !== null) partB.push(choiceItem('b-zweite', second, 'Andere Menge', `Es werden nun ${countTex(second)} im Jahr gebraucht. Welche Maschine empfiehlst du jetzt, und warum?`))
  const prompts = {
    'nur-wahl': 'Berechne die Grenzstückzahl und begründe damit deine Empfehlung.',
    'zweite-menge': 'Berechne die Grenzstückzahl und gib für zwei Mengen eine begründete Empfehlung.',
    skizze: 'Berechne die Grenzstückzahl, skizziere die Kosten und begründe deine Empfehlung.',
  }
  return {
    title: 'Kostenvergleich',
    intro: `${twoMachines(c, count)}${given ? '' : ` Der kalkulatorische Zinssatz beträgt $${rate}\\,\\%$.`}`,
    givenLatex: '',
    note: 'Die Zahlen sind erfunden. In der Klausur stehen keine Formeln dabei, der Taschenrechner ist erlaubt.',
    figure,
    resultFigures: [costLinesId([a, b], count)],
    parts: [partA, { id: 'b', prompt: prompts[extra], points: 3, items: partB }],
    form: `kon2|${given ? 'tabelle' : withInterest ? 'zins' : 'preis'}|${extra}|${kind}|${c.id}`,
  }
}

// Klausuraufgabe 2 zur Nummer seed (gleiche Nummer, gleiche Aufgabe)
export const buildTask2 = examBuilder(2, attempt)
