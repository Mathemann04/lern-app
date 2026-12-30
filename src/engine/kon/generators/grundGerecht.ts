import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { balanceId } from '../grundFigures.ts'
import { CONFLICTS, type Conflict, GOALS, JUSTICES, JUSTICE_CASES, type JusticeId, casesOf, justice } from '../principles.ts'
import { showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Anforderungen und Zielkonflikte (M15 Schritt 7), alles aus principles.ts:
// - gerecht-zuordnen, gerecht-finden: Maßnahme mit ihrem Zweck und Anforderung („…gerecht“)
// - konflikt: was gewinnt, was verliert, ab Klausurniveau auch: wo lohnt es sich

const MIS = 'kon-mis-gs-anforderung'
const IDS = JUSTICES.map((j) => j.id)
// Paare, die in Stufe 1 nie zusammen vorkommen: Hier entscheidet nur der genannte Zweck
const CLOSE: readonly (readonly [JusticeId, JusticeId])[] = [
  ['fertigung', 'kosten'],
  ['werkstoff', 'beanspruchung'],
  ['funktion', 'beanspruchung'],
  ['funktion', 'werkstoff'],
]
const close = (a: JusticeId, b: JusticeId) => CLOSE.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
export function pickJustices(rng: Rng, count: number, apart: boolean, start: readonly JusticeId[] = []): JusticeId[] {
  const chosen = [...start]
  for (const id of rng.shuffle(IDS)) if (chosen.length < count && !chosen.includes(id) && !(apart && chosen.some((x) => close(x, id)))) chosen.push(id)
  return chosen
}
const inOrder = (ids: readonly JusticeId[]) => IDS.filter((id) => ids.includes(id))
export const justiceTargets = (ids: readonly JusticeId[]) => inOrder(ids).map((id) => ({ id, content: justice(id).name }))
export const justiceRow = (x: (typeof JUSTICE_CASES)[number], targets: readonly JusticeId[]): MatchRow => ({
  id: x.id,
  content: x.text,
  answer: x.for,
  traps: targets.filter((t) => t !== x.for).map((t) => rowTrap(t, MIS, justice(t).test)),
})

const zuordnen: KonGenerator = {
  kind: 'gerecht-zuordnen',
  part: 'gerecht',
  weights: { 1: 1.5, 2: 1.2 },
  errors: [MIS],
  generate(level, rng, ref, focus) {
    const targets = pickJustices(rng, level === 1 ? 4 : 5, level === 1)
    // eine Anforderung kommt doppelt vor, eine bleibt leer: So löst sich der Rest nie von selbst
    const [empty, twice, ...once] = rng.shuffle(targets)
    const list = rng.shuffle([...rng.shuffle(casesOf(twice)).slice(0, 2), ...once.map((id) => rng.pick(casesOf(id)))])
    const step: GuidedStep = {
      id: 'gerecht-zuordnen',
      title: 'Anforderungen',
      question: 'Welche Anforderung steckt hinter jeder Maßnahme? Es zählt der Zweck, der dabeisteht. Eine Anforderung bleibt übrig.',
      choices: [],
      match: { rows: list.map((x) => justiceRow(x, targets)), targets: justiceTargets(targets) },
      hint: 'Frag dich: Wem hilft die Maßnahme? Der Werkstatt, dem Monteur, dem Prüfer, dem Kunden oder dem Schrotthändler?',
      explanation: ex(list.map((x) => `${x.text}: ${justice(x.for).name}. ${justice(x.for).means}.`).join('\n'), list.map((x) => `${x.text}: ${justice(x.for).name}.`).join('\n')),
      cards: ['kon-gs-gerecht'],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: 'Anforderungen an ein Bauteil', steps: [step], cards: step.cards, resultQuestion: 'Die Anforderungen:', resultText: list.map((x) => `${x.text}: ${justice(x.for).name}`).join('\n') },
      form: `gerecht-zuordnen:${level}:${list.map((x) => x.id).sort().join('-')}:${empty}`,
      substance: `gerecht-${list[0].id}`,
    }
  },
}

// Klausurniveau fragt danach nach einer dieser Maßnahmen: Der Text nennt ihren Namen deshalb nicht
const PURPOSE = ex('Lies den Zweck noch einmal: Wem hilft die Maßnahme, und wann?', 'Wem hilft diese Maßnahme, und wann?')
const finden: KonGenerator = {
  kind: 'gerecht-finden',
  part: 'gerecht',
  weights: { 1: 1.2, 2: 1, 3: 1.2 },
  errors: [MIS],
  generate(level, rng, ref, focus) {
    const ids = pickJustices(rng, 4, level === 1)
    if (ids.length < 4) return null
    const [asked, ...others] = ids
    const right = rng.pick(casesOf(asked))
    const wrongCases = others.map((id) => rng.pick(casesOf(id)))
    const wanted = justice(asked)
    const find: GuidedStep = {
      id: 'gerecht-finden',
      title: wanted.name,
      question: `Welche Maßnahme ist vor allem **${wanted.name}**?`,
      choices: konChoices(rng, { content: right.text }, wrongCases.map((x): KonWrong => ({ content: x.text, mis: MIS, why: level === 3 ? PURPOSE : ex(`Lies den Zweck noch einmal. Diese Maßnahme ist ${justice(x.for).name}: ${justice(x.for).means}.`, `Diese Maßnahme ist ${justice(x.for).name}.`) })), focus),
      hint: 'Achte auf das „damit“ oder „weil“ im Satz: Dort steht der Zweck.',
      explanation: ex(`${wanted.means}. Darum geht es hier.`, `${wanted.means}.`),
      cards: ['kon-gs-gerecht'],
    }
    const steps = [find]
    // Klausurniveau: dazu eine zweite Maßnahme benennen, die wirklich in der Aufgabe stand
    const second = wrongCases[0]
    if (level === 3) {
      const names = pickJustices(rng, 4, false, [second.for]).slice(1)
      steps.push({
        id: 'gerecht-benennen',
        title: 'Zweite Maßnahme',
        question: `Und wie nennt man diese Maßnahme: ${second.text}?`,
        choices: konChoices(rng, { content: justice(second.for).name }, names.map((id): KonWrong => ({ content: justice(id).name, mis: MIS, why: justice(id).test })), focus),
        hint: 'Es gibt ein Wort, das auf „…gerecht“ endet. Wem hilft die Maßnahme?',
        explanation: ex(`${justice(second.for).means}.`, `${justice(second.for).means}.`),
        cards: ['kon-gs-gerecht'],
      })
    }
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Anforderungen an ein Bauteil', steps, cards: ['kon-gs-gerecht'], resultQuestion: `${wanted.name}:`, resultText: `${right.text}.${level === 3 ? `\n${second.text}: ${justice(second.for).name}` : ''}` },
      form: `gerecht-finden:${level}:${right.id}:${others.slice().sort().join('-')}`,
      substance: `gerecht-${right.id}`,
    }
  },
}

// ---------------------------------------------------------------- Zielkonflikt

const KONFLIKT = 'kon-mis-gs-konflikt'
const unchanged = ex('Überleg, ob die Maßnahme daran überhaupt etwas ändert.', 'Ändert die Maßnahme daran überhaupt etwas?')
// falsche Antworten: was auf der anderen Seite steht, was gleich bleibt, zuletzt „nur Vorteile“ bzw. „nur Nachteile“
function sideStep(rng: Rng, c: Conflict, side: 'plus' | 'minus', focus?: string): GuidedStep {
  const [key, own, other] = side === 'plus' ? (['up', c.plus, c.minus] as const) : (['down', c.minus, c.plus] as const)
  const right = rng.pick(own)
  const wrong: KonWrong[] = rng.shuffle([
    ...other.map((g): KonWrong => ({ content: GOALS[g][key], mis: KONFLIKT, why: ex('Daran ändert sich etwas, aber in die andere Richtung. Stell dir das Teil vorher und nachher vor.', 'Hier geht es in die andere Richtung.') })),
    ...c.same.map((g): KonWrong => ({ content: GOALS[g][key], mis: KONFLIKT, why: unchanged })),
  ])
  const never: KonWrong = side === 'plus' ? { content: 'Nichts, sie bringt nur Nachteile', mis: KONFLIKT, why: ex('Dann würde sie niemand vorschlagen. Wozu macht man sich die Mühe?', 'Dann würde sie niemand vorschlagen.') } : { content: 'Nichts, sie bringt nur Vorteile', mis: KONFLIKT, why: ex('Dann würden es alle immer so machen. Frag Einkauf, Werkstatt und Schrotthändler.', 'Dann würden es alle immer so machen.') }
  return {
    id: `konflikt-${side}`,
    title: side === 'plus' ? 'Was wird besser?' : 'Was wird schlechter?',
    question: side === 'plus' ? 'Was wird durch diese Maßnahme besser?' : 'Und was wird dadurch schlechter?',
    choices: konChoices(rng, { content: GOALS[right][key] }, [...wrong.slice(0, 2), ...(wrong.length > 2 && rng.next() < 0.5 ? [wrong[2]] : [never])], focus),
    hint: side === 'plus' ? 'Vergleiche das Teil vorher und nachher: Gewicht, Geld, Zeit am Montageband, Haltbarkeit.' : 'Fast jeder Vorteil hat einen Preis. Wer hat jetzt mehr Arbeit oder mehr Kosten?',
    explanation: ex(side === 'plus' ? c.gainWhy : c.loseWhy, side === 'plus' ? c.gainWhy : c.loseWhy),
    cards: ['kon-gs-konflikt'],
  }
}
const konflikt: KonGenerator = {
  kind: 'konflikt',
  part: 'gerecht',
  weights: { 1: 1, 2: 1.4, 3: 1.6 },
  errors: [KONFLIKT],
  generate(level, rng, ref, focus) {
    const c = rng.pick(CONFLICTS)
    const steps: GuidedStep[] = level === 1 ? [sideStep(rng, c, rng.pick(['plus', 'minus'] as const), focus)] : [sideStep(rng, c, 'plus', focus), sideStep(rng, c, 'minus', focus)]
    if (level === 1 && steps[0].id === 'konflikt-minus') steps[0] = { ...steps[0], question: 'Was wird durch diese Maßnahme schlechter?' }
    if (level === 3)
      steps.push({
        id: 'konflikt-wo',
        title: 'Abwägen',
        question: 'Wo lohnt sich diese Maßnahme?',
        choices: konChoices(
          rng,
          { content: c.when },
          [
            { content: c.notWhen, mis: KONFLIKT, why: c.notWhy },
            { content: 'Überall, denn der Vorteil wiegt den Nachteil in jedem Fall wieder auf', mis: KONFLIKT, why: ex('Der Nachteil bleibt überall gleich groß. Ist der Vorteil überall gleich viel wert?', 'Ist der Vorteil überall gleich viel wert?') },
            { content: 'Nirgends, denn eine Maßnahme mit Nachteil ist immer falsch', mis: KONFLIKT, why: ex('Dann dürfte man fast nichts mehr bauen: Jede Lösung hat einen Nachteil.', 'Jede Lösung hat einen Nachteil.') },
          ],
          focus,
        ),
        hint: 'Such den Fall, in dem der Vorteil viel bringt und der Nachteil kaum stört.',
        explanation: ex(`Ein Zielkonflikt lässt sich nicht wegrechnen. Man entscheidet je Produkt, was dort wichtiger ist. ${c.when}: Da überwiegt der Vorteil.`, 'Man entscheidet je Produkt, was wichtiger ist.'),
        cards: ['kon-gs-konflikt'],
      })
    if (steps.some((s) => s.choices.length < 4) || !showsFocus(steps, focus)) return null
    const sides = steps.map((s) => s.choices.map((x) => x.content).sort().join('/')).join('|')
    return {
      task: {
        ref,
        instruction: 'Zielkonflikt',
        situation: c.measure,
        steps,
        cards: ['kon-gs-konflikt'],
        resultQuestion: 'Gewinn und Preis dafür:',
        resultText: `${c.gainWhy}\n${c.loseWhy}`,
        resultFigure: balanceId(c),
      },
      form: `konflikt:${level}:${c.id}:${level === 3 ? steps.slice(0, 2).map((s) => s.choices.find((x) => x.correct)!.content).join('/') : sides}`,
      substance: `konflikt-${c.id}`,
    }
  },
}

export const GERECHT_GENERATORS: readonly KonGenerator[] = [zuordnen, finden, konflikt]
