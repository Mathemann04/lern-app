import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Explanation } from '../../quiz/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level } from '../../tasks/taskNumber.ts'
import type { DesignSpot, SpotSide } from '../designSpots.ts'
import { showsFocus } from './kostenShared.ts'
import { wrongsOf } from './montageShared.ts'
import { type KonGenerator, ex, konChoices, rowTrap } from './shared.ts'

// Aufgaben zu Stellen, die es gut und ungünstig gezeichnet gibt (allgemein seit M15 Schritt 3b, vorher nur Fügestellen):
// - <key>-bild: unter vier Bildern das gut gestaltete finden und begründen
// - <key>-stelle: im Bild mit vier Stellen die ungünstige antippen, dann die Abhilfe; Klausurniveau zwei ungünstige zuordnen
// Daten je Thema in einer Datei wie joints.ts (Montage) oder turnSpots.ts (Drehen und Schleifen).

export type SpotSet = {
  // Vorsilbe der Aufgabenarten, Schritte und Formen, fest, nie umbenennen
  readonly key: string
  readonly part: string
  // Stellen, um die es geht; company: weitere Stellen, die nur gut gezeichnet daneben stehen
  readonly spots: readonly DesignSpot[]
  readonly company?: readonly DesignSpot[]
  readonly cardOf: (spot: DesignSpot) => string
  readonly baseCard: string
  readonly pickCards: readonly string[]
  readonly oneId: (id: string, side: SpotSide) => string
  readonly manyId: (tiles: readonly { readonly id: string; readonly side: SpotSide }[]) => string
  readonly weights: { readonly pick?: Partial<Record<Level, number>>; readonly find: Partial<Record<Level, number>> }
  readonly text: SpotTexts
}
export type SpotTexts = {
  // Bild wählen
  readonly pickTitle: string
  readonly pickQuestion: string
  readonly pickHint: string
  readonly pickInstruction: string
  // „Stell dir vor, du baust das zusammen: <Mangel>.“
  readonly imagine: string
  readonly pickExplanation: string
  readonly pickShort: string
  // Warum
  readonly whyQuestion: string
  readonly whyHint: string
  // Stelle finden
  readonly findQuestion: string
  readonly findHint: string
  readonly findExplanation: string
  readonly fixQuestion: string
  readonly fixHint: string
  readonly result: string
}

const wrongMis = (texts: DesignSpot['wrongReasons']) => texts.map((w) => w[1])
const union = (...lists: (readonly string[])[]) => [...new Set(lists.flat())]

export function spotGenerators(set: SpotSet): KonGenerator[] {
  const { key, part, spots, company = [], cardOf, baseCard, oneId, manyId, text } = set
  const all = [...spots, ...company]
  const allMis = union(all.map((j) => j.mis))
  const reasonMis = union(spots.flatMap((j) => wrongMis(j.wrongReasons)))
  const fixMis = union(spots.flatMap((j) => wrongMis(j.wrongFixes)))

  const reasonStep = (rng: Rng, spot: DesignSpot, figure: string, focus?: string): GuidedStep => ({
    id: `${key}-warum`,
    title: 'Warum?',
    question: `${spot.name}: ${text.whyQuestion}`,
    choices: konChoices(rng, { content: spot.reason }, wrongsOf(spot.wrongReasons), focus),
    hint: text.whyHint,
    explanation: spot.why,
    cards: [cardOf(spot)],
    figure,
  })
  const fixStep = (rng: Rng, spot: DesignSpot, figure: string, focus?: string): GuidedStep => ({
    id: `${key}-abhilfe`,
    title: 'Abhilfe',
    question: `${spot.name}: ${text.fixQuestion}`,
    choices: konChoices(rng, { content: spot.fix }, wrongsOf(spot.wrongFixes), focus),
    hint: text.fixHint,
    explanation: ex(`${spot.fix}. ${spot.reason}.`, `${spot.reason}.`),
    cards: [cardOf(spot)],
    figure,
  })
  // Angaben, die man dem Bild nicht ansieht: immer dabei, egal ob die Stelle gut oder ungünstig gezeichnet ist
  const situationOf = (lines: readonly string[]) => (lines.length > 0 ? { situation: lines.join(' ') } : {})
  const goodWhy = (j: DesignSpot): Explanation => ex(`Diese Stelle ist schon gut gestaltet: ${j.reason}. Such weiter.`, 'Diese Stelle ist schon gut gestaltet.')

  // jeder Stelle die Abhilfe zuordnen; gute Stellen brauchen keine
  function assignStep(rng: Rng, chosen: readonly DesignSpot[], badIds: ReadonlySet<string>, number: (j: DesignSpot) => number, figure: string, cards: readonly string[], asked: DesignSpot): GuidedStep {
    const answerOf = (j: DesignSpot) => (badIds.has(j.id) ? j.id : 'keine')
    // auch die Abhilfen der guten Stellen stehen zur Wahl, sonst verriete die Liste, welche beiden ungünstig sind
    const targets = [...rng.shuffle(chosen.map((j) => ({ id: j.id, content: j.fix }))), { id: 'keine', content: 'Hier ist nichts zu ändern' }]
    const rows: MatchRow[] = chosen.map((j) => ({
      id: `stelle-${number(j)}`,
      content: `Stelle ${number(j)}`,
      spot: String(number(j)),
      answer: answerOf(j),
      traps: targets
        .filter((t) => t.id !== answerOf(j))
        .map((t) =>
          t.id === 'keine'
            ? rowTrap(t.id, j.mis, ex(`Schau genauer hin: ${j.flaw}.`, `${j.flaw}.`))
            : rowTrap(t.id, j.mis, badIds.has(j.id) ? ex(`Diese Abhilfe gehört zu einer anderen Stelle. Hier stört etwas anderes: ${j.flaw}.`, `Hier stört etwas anderes: ${j.flaw}.`) : t.id === j.id ? ex('Schau noch einmal hin: Ist das hier nicht schon so gemacht?', 'Ist das hier nicht schon so gemacht?') : ex('Was genau würde diese Abhilfe hier verbessern?', 'Was würde diese Abhilfe hier verbessern?')),
        ),
    }))
    return {
      id: `${key}-abhilfen`,
      title: 'Abhilfen zuordnen',
      question: 'Welche Abhilfe gehört an welche Stelle? Zwei Stellen sind schon gut.',
      choices: [],
      match: { rows, targets },
      hint: 'Such zuerst die beiden Stellen, die schon gut gestaltet sind.',
      explanation: {
        detailed: chosen.map((j) => `Stelle ${number(j)}, ${j.name}: ${badIds.has(j.id) ? j === asked ? `Abhilfe: ${j.fix}. Den Grund klärt der nächste Schritt` : `${j.flaw}. Abhilfe: ${j.fix}` : `schon gut. ${j.reason}`}.`).join('\n'),
        short: chosen.map((j) => `Stelle ${number(j)}: ${badIds.has(j.id) ? j.fix : 'schon gut'}.`).join('\n'),
      },
      cards,
      figure,
    }
  }

  const pick: KonGenerator = {
    kind: `${key}-bild`,
    part,
    weights: set.weights.pick ?? {},
    errors: union(allMis, reasonMis),
    generate(level, rng, ref, focus) {
      const [good, ...others] = rng.shuffle(spots)
      // zwei Stellen mit derselben Regel nebeneinander verwirren nur
      const bad = others.filter((j) => j.mis !== good.mis).slice(0, 3)
      const first: GuidedStep = {
        id: `${key}-bild`,
        title: text.pickTitle,
        question: text.pickQuestion,
        choices: konChoices(
          rng,
          { content: good.seen.gut, figure: oneId(good.id, 'gut') },
          bad.map((j) => ({ content: j.seen.schlecht, figure: oneId(j.id, 'schlecht'), mis: j.mis, why: ex(`${text.imagine}: ${j.flaw}.`, `${j.flaw}.`) })),
          focus,
        ),
        hint: text.pickHint,
        explanation: ex(`${text.pickExplanation}: ${bad.map((j) => `${j.name}: ${j.flaw}`).join('. ')}.`, text.pickShort),
        cards: set.pickCards,
      }
      const steps = [first, reasonStep(rng, good, oneId(good.id, 'gut'), focus)]
      if (!showsFocus(steps, focus)) return null
      return {
        task: { ref, instruction: text.pickInstruction, ...situationOf(spots.flatMap((j) => (j.given && (j === good || bad.includes(j)) ? [`${j.given}.`] : []))), steps, cards: set.pickCards, resultQuestion: `${good.name}:`, resultText: `${good.reason}.`, resultFigure: oneId(good.id, 'gut') },
        form: `${key}-bild:${level}:${good.id}:${bad.map((j) => j.id).sort().join('+')}`,
        substance: `${key}-${good.id}`,
      }
    },
  }

  const find: KonGenerator = {
    kind: `${key}-stelle`,
    part,
    weights: set.weights.find,
    errors: union(allMis, reasonMis, fixMis),
    generate(level, rng, ref, focus) {
      const badCount = level === 2 ? 1 : 2
      const chosen: DesignSpot[] = []
      let badIds: ReadonlySet<string>
      const add = (pool: readonly DesignSpot[], count: number) => {
        for (const j of pool) if (chosen.length < count && !chosen.some((c) => c.mis === j.mis || c.apart?.includes(j.id) || j.apart?.includes(c.id))) chosen.push(j)
      }
      if (company.length === 0) {
        add(rng.shuffle(spots), 4)
        badIds = new Set(rng.shuffle(chosen).slice(0, badCount).map((j) => j.id))
      } else {
        // erst die ungünstigen aus dem eigenen Vorrat, dann gute aus allen
        add(rng.shuffle(spots), badCount)
        badIds = new Set(chosen.map((j) => j.id))
        add(rng.shuffle(all), 4)
        chosen.splice(0, chosen.length, ...rng.shuffle(chosen))
      }
      const side = (j: DesignSpot): SpotSide => (badIds.has(j.id) ? 'schlecht' : 'gut')
      const figure = manyId(chosen.map((j) => ({ id: j.id, side: side(j) })))
      const bad = chosen.filter((j) => badIds.has(j.id))
      const number = (j: DesignSpot) => chosen.indexOf(j) + 1
      const cards = [...new Set([baseCard, ...chosen.map(cardOf)])]
      const steps: GuidedStep[] = []
      if (level === 2) {
        steps.push({
          id: `${key}-stelle`,
          title: 'Schwachstelle finden',
          question: text.findQuestion,
          choices: chosen.map((j) => {
            const right = j === bad[0]
            const base = { id: right ? 'richtig' : `stelle-${number(j)}`, content: `Stelle ${number(j)}`, spot: String(number(j)), correct: right }
            return right ? base : { ...base, errorRuleId: j.mis, whyWrong: goodWhy(j) }
          }),
          hint: text.findHint,
          explanation: ex(`${bad[0].name}: ${bad[0].flaw}. ${text.findExplanation}`, `${bad[0].flaw}.`),
          cards,
          figure,
        })
        steps.push(fixStep(rng, bad[0], oneId(bad[0].id, 'schlecht'), focus))
      } else {
        steps.push(assignStep(rng, chosen, badIds, number, figure, cards, bad[0]))
        steps.push(reasonStep(rng, bad[0], oneId(bad[0].id, 'gut'), focus))
      }
      if (!showsFocus(steps, focus)) return null
      return {
        task: {
          ref,
          instruction: level === 2 ? 'Eine Stelle ist ungünstig' : 'Zwei Stellen sind ungünstig',
          ...situationOf(chosen.flatMap((j) => (j.given ? [`Stelle ${number(j)}: ${j.given}.`] : []))),
          steps,
          cards,
          resultQuestion: text.result,
          resultText: bad.map((j) => `Stelle ${number(j)}: ${j.fix}.`).join('\n'),
          resultFigure: oneId(bad[0].id, 'gut'),
        },
        form: `${key}-stelle:${level}:${chosen.map((j) => `${j.id}${side(j)[0]}`).sort().join('+')}`,
        substance: `${key}-${bad[0].id}`,
      }
    },
  }
  return set.weights.pick ? [pick, find] : [find]
}
