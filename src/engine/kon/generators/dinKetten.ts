import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { numberTex } from '../format.ts'
import { type MainId, MAIN_GROUPS, mainGroup } from '../din8580.ts'
import { dinTreeId, processChainId } from '../dinFigures.ts'
import { CHAINS_8580, type ChainStep, type ProcessChain, TWO_WAYS } from '../prozessketten.ts'
import { mainChoiceStep, mainRow, mainTargets } from './dinHaupt.ts'
import { process8580 } from '../din8580.ts'
import { showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, cap, ex, konChoices, subset } from './shared.ts'

// Prozessketten (M15 Schritt 7), alles aus prozessketten.ts:
// - kette-ordnen: Schritte in die Reihenfolge bringen, Klausurniveau mit Begründung
// - kette-zuordnen: Schritte einer Kette den Hauptgruppen zuordnen
// - kette-fehler: ein Schritt steht zu früh
// - kette-wege: dasselbe Teil bei wenigen und bei vielen Stück

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
const plain = (text: string) => text.replace(/\.$/, '')
const quoted = (s: ChainStep) => `„${s.text}“`

// Warum steht dieser Schritt nicht weiter vorn? Falsche Gründe: die der anderen Schritte und die Nummer der Norm
function reasonStep(rng: Rng, chain: ProcessChain, shown: readonly ChainStep[], step: ChainStep, question: string, focus?: string): GuidedStep {
  // die Begründungen anderer Schritte, die auch wirklich in der Aufgabe stehen
  const others = rng.shuffle(shown.filter((s) => s !== step && chain.steps.indexOf(s) > 0)).slice(0, 2)
  const group = mainGroup(step.main)
  const smaller = MAIN_GROUPS.filter((g) => g.no < group.no).length
  const wrong: KonWrong[] = [
    ...others.map((s): KonWrong => ({ content: plain(s.why), mis: 'kon-mis-din-kette', why: ex(`Das begründet einen anderen Schritt: ${quoted(s)}.`, `Das begründet ${quoted(s)}.`) })),
    { content: smaller > 0 ? `In der Norm hat ${group.name} eine höhere Nummer als die meisten anderen` : `In der Norm steht ${group.name} ganz vorn`, mis: 'kon-mis-din-nummer' },
  ]
  return {
    id: 'kette-grund',
    title: 'Begründung',
    question,
    choices: konChoices(rng, { content: plain(step.why) }, wrong, focus),
    hint: 'Überleg, was der Schritt braucht und was ihn später verderben würde.',
    explanation: ex(`${quoted(step)}: ${step.why}`, step.why),
    cards: [step.mis === 'kon-mis-din-fein-zuerst' ? 'kon-din-haerten-schleifen' : 'kon-din-kette'],
  }
}

const cardsOf = (steps: readonly ChainStep[]) => ['kon-din-kette', ...(steps.some((s) => s.mis === 'kon-mis-din-fein-zuerst') ? ['kon-din-haerten-schleifen'] : [])]
const listed = (steps: readonly ChainStep[]) => steps.map((s, i) => `${i + 1}. ${s.text}`).join('\n')

const ordnen: KonGenerator = {
  kind: 'kette-ordnen',
  part: 'ketten',
  weights: { 1: 1.5, 2: 1.2, 3: 1.6 },
  errors: ['kon-mis-din-kette', 'kon-mis-din-fein-zuerst', 'kon-mis-din-schicht-frueh', 'kon-mis-din-nummer'],
  generate(level, rng, ref, focus) {
    const chain = rng.pick(CHAINS_8580)
    const items = subset(rng, chain.steps, Math.min(chain.steps.length, level === 1 ? 4 : level === 2 ? 5 : rng.pick([5, 6])))
    const ids = items.map((s) => s.id)
    let start = rng.shuffle(ids)
    if (start.join() === ids.join()) start = [...start].reverse()
    const order: GuidedStep = {
      id: 'kette-ordnen',
      title: 'Prozesskette',
      question: `So entsteht ${chain.forText.replace(/^einen /, 'ein ')}. Bringe die Schritte in die richtige Reihenfolge.`,
      choices: [],
      order: {
        items: items.map((s) => ({ id: s.id, content: s.text })),
        start,
        first: 'zuerst',
        last: 'zuletzt',
        // zu jedem Paar eine Rückfrage: die späteren Schritte zuerst, weil ein zu früher letzter Schritt am meisten verdirbt
        traps: items.flatMap((s, i) => items.slice(0, i).reverse().map((before) => ({ kind: 'swap' as const, before: s.id, after: before.id, errorRuleId: s.mis, whyWrong: s.early }))).reverse(),
      },
      hint: 'Frag bei jedem Schritt: Was muss dafür schon fertig sein? Und was würde ihn später verderben?',
      explanation: ex(items.map((s, i) => `${i + 1}. ${s.text}. ${s.why}`).join('\n'), listed(items)),
      cards: cardsOf(items),
    }
    const steps = [order]
    let asked: ChainStep | null = null
    if (level === 3) {
      asked = rng.pick(items.slice(2))
      steps.push(reasonStep(rng, chain, items, asked, `Warum steht ${quoted(asked)} nicht weiter vorn?`, focus))
    }
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: chain.name, steps, cards: cardsOf(items), resultQuestion: 'Die Prozesskette:', resultText: listed(items), resultFigure: processChainId(chain, items) },
      form: `kette-ordnen:${level}:${chain.id}:${ids.join('-')}${asked ? `:${asked.id}` : ''}`,
      substance: `kette-${chain.id}`,
    }
  },
}

const zuordnen: KonGenerator = {
  kind: 'kette-zuordnen',
  part: 'ketten',
  weights: { 1: 1.2, 2: 1.1 },
  errors: ['kon-mis-din-druck', 'kon-mis-din-stoff', 'kon-mis-din-schicht-fuegen', 'kon-mis-din-ur-um', 'kon-mis-din-werkzeug', 'kon-mis-din-trennen-um', 'kon-mis-din-zusammenhalt'],
  generate(level, rng, ref, focus) {
    const chain = rng.pick(CHAINS_8580)
    const items = subset(rng, chain.steps, level === 1 ? 4 : 5)
    const own = [...new Set(items.map((s) => s.main))]
    // genau vier Ziele; kommen in der Auswahl weniger Hauptgruppen vor, bleiben welche leer
    const rest = rng.shuffle(MAIN_GROUPS.map((g) => g.id).filter((m) => !own.includes(m)))
    const targets: MainId[] = [...own, ...rest].slice(0, Math.max(4, own.length))
    if (own.length < 2) return null
    const step: GuidedStep = {
      id: 'kette-zuordnen',
      title: 'Hauptgruppen in der Kette',
      question: `Diese Schritte stammen aus einer Prozesskette für ${chain.forText}. Zu welcher Hauptgruppe gehört jeder?`,
      choices: [],
      match: { rows: items.map((s) => mainRow(s.id, s.text, s, targets)), targets: mainTargets(targets) },
      hint: 'Eine Hauptgruppe kann mehrmals vorkommen, eine andere gar nicht.',
      explanation: ex(items.map((s) => `${s.text}: ${mainGroup(s.main).name}. ${s.why}`).join('\n'), items.map((s) => `${s.text}: ${mainGroup(s.main).name}.`).join('\n')),
      cards: ['kon-din-hauptgruppen', 'kon-din-kette'],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: chain.name, steps: [step], cards: step.cards, resultQuestion: 'Die Kette mit ihren Hauptgruppen:', resultText: items.map((s, i) => `${i + 1}. ${s.text}: ${mainGroup(s.main).name}`).join('\n'), resultFigure: processChainId(chain, items) },
      form: `kette-zuordnen:${level}:${chain.id}:${items.map((s) => s.id).join('-')}`,
      substance: `kette-${chain.id}`,
    }
  },
}

const fehler: KonGenerator = {
  kind: 'kette-fehler',
  part: 'ketten',
  weights: { 2: 1.2, 3: 1.6 },
  errors: ['kon-mis-din-kette', 'kon-mis-din-nummer'],
  generate(level, rng, ref, focus) {
    const chain = rng.pick(CHAINS_8580)
    const items = subset(rng, chain.steps, Math.min(chain.steps.length, level === 2 ? 4 : rng.pick([5, 6])))
    // ein Schritt rutscht nach vorn; der erste Schritt der ganzen Kette hat keine Rückfrage und bleibt vorn
    const from = rng.int(1, items.length - 1)
    const moved = items[from]
    const to = rng.int(chain.steps.indexOf(items[0]) === 0 && items.length > 4 ? Math.min(1, from - 1) : 0, from - 1)
    const wrongOrder = items.filter((s) => s !== moved)
    wrongOrder.splice(to, 0, moved)
    const others = rng.shuffle(wrongOrder.filter((s) => s !== moved)).slice(0, 3)
    const situation = `Geplant ist diese Reihenfolge für ${chain.forText}:\n${listed(wrongOrder)}`
    const find: GuidedStep = {
      id: 'kette-fehler',
      title: 'Fehler finden',
      question: 'Ein Schritt steht zu früh. Welcher?',
      choices: konChoices(rng, { content: moved.text }, others.map((s): KonWrong => ({ content: s.text, mis: 'kon-mis-din-kette', why: ex('Prüf, was dieser Schritt braucht: Fehlt ihm wirklich eine Vorarbeit, die erst danach kommt?', 'Fehlt diesem Schritt wirklich eine Vorarbeit?') })), focus),
      hint: 'Geh die Liste von oben durch und frag bei jedem Schritt: Geht das hier schon?',
      explanation: ex(`Richtig wäre:\n${listed(items)}`, `${moved.text}: ${moved.why}`),
      cards: cardsOf(items),
    }
    const why = reasonStep(rng, chain, items, moved, `Warum gehört ${quoted(moved)} weiter nach hinten?`, focus)
    const steps = [find, why]
    if (steps.some((s) => s.choices.length < 4) || !showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Fehler in der Prozesskette', situation, steps, cards: cardsOf(items), resultQuestion: 'Richtig ist:', resultText: listed(items), resultFigure: processChainId(chain, items) },
      form: `kette-fehler:${level}:${chain.id}:${items.map((s) => s.id).join('-')}:${moved.id}${from - to > 1 ? '-weit' : ''}`,
      substance: `kette-${chain.id}`,
    }
  },
}

const wege: KonGenerator = {
  kind: 'kette-wege',
  part: 'ketten',
  weights: { 2: 0.9, 3: 0.9 },
  errors: ['kon-mis-din-menge', 'kon-mis-din-druck', 'kon-mis-din-stoff', 'kon-mis-din-schicht-fuegen', 'kon-mis-din-ur-um', 'kon-mis-din-werkzeug', 'kon-mis-din-trennen-um', 'kon-mis-din-zusammenhalt'],
  generate(level, rng, ref, focus) {
    const c = rng.pick(TWO_WAYS)
    const n = (count: number) => `$${numberTex(count)}$ Stück`
    const always = 'weil dieser Weg bei jeder Menge der beste ist'
    const few: GuidedStep = {
      id: 'wege-wenig',
      title: `${n(c.few)}`,
      question: `Gebraucht werden ${n(c.few)}. Welcher Weg passt, und warum?`,
      choices: konChoices(
        rng,
        { content: `${cap(c.small.text)}, weil man dafür kein eigenes Werkzeug bauen muss` },
        [
          { content: `${cap(c.large.text)}, weil dann jedes einzelne Stück billig ist`, mis: 'kon-mis-din-menge', why: ex(`Das einzelne Stück ist billig, das Werkzeug nicht. Teile seinen Preis durch ${n(c.few)}.`, `Teile den Preis des Werkzeugs durch ${n(c.few)}.`) },
          { content: `${cap(c.small.text)}, ${always}`, mis: 'kon-mis-din-menge', why: ex('Der Weg stimmt, die Begründung nicht. Denk an eine viel größere Menge.', 'Der Weg stimmt, die Begründung nicht.') },
          { content: `${cap(c.large.text)}, ${always}`, mis: 'kon-mis-din-menge' },
        ],
        focus,
      ),
      hint: 'Auf wie viele Stück verteilt sich ein teures Werkzeug hier?',
      explanation: ex(`Ein eigenes Werkzeug für ${n(c.few)} würde jedes Stück sehr teuer machen. Beim anderen Weg dauert jedes Stück länger, aber man kann sofort anfangen.`, `Für ${n(c.few)} lohnt sich kein eigenes Werkzeug.`),
      cards: ['kon-din-wege'],
    }
    const many: GuidedStep = {
      id: 'wege-viel',
      title: `${n(c.many)}`,
      question: `Und bei ${n(c.many)}?`,
      choices: konChoices(
        rng,
        { content: `${cap(c.large.text)}, weil sich das teure Werkzeug dann lohnt` },
        [
          { content: `${cap(c.small.text)}, weil man dafür kein Werkzeug bezahlen muss`, mis: 'kon-mis-din-menge', why: ex(`Das Werkzeug spart man. Dafür dauert jedes Stück lange, und das ${n(c.many)} lang.`, `Dafür dauert jedes Stück lange, und das ${n(c.many)} lang.`) },
          { content: `${cap(c.large.text)}, weil das Werkzeug dabei nichts kostet`, mis: 'kon-mis-din-menge', why: ex('Der Weg stimmt, aber ein Werkzeug aus Stahl ist teuer. Was macht den Preis erträglich?', 'Der Weg stimmt, aber das Werkzeug ist teuer.') },
          { content: `${cap(c.small.text)}, ${always}`, mis: 'kon-mis-din-menge', why: ex(`Den einen besten Weg für jede Menge gibt es nicht. Rechne in Gedanken die Arbeitszeit für ${n(c.many)} zusammen.`, `Rechne in Gedanken die Arbeitszeit für ${n(c.many)} zusammen.`) },
        ],
        focus,
      ),
      hint: 'Was kostet das Werkzeug, wenn man es auf alle Stück umlegt?',
      explanation: ex(`Auf ${n(c.many)} verteilt kostet das Werkzeug je Stück fast nichts mehr. Dafür ist jedes Stück schnell fertig, oft mit wenig Abfall.`, 'Auf so viele Stück verteilt fällt das Werkzeug kaum ins Gewicht.'),
      cards: ['kon-din-wege'],
    }
    const which = rng.chance(0.5) ? 'small' : 'large'
    const way = c[which]
    const group = mainChoiceStep(rng, process8580(way.process)!, focus, `„${cap(way.text)}“: Welche Hauptgruppe gibt dem Teil hier seine Form?`)
    const steps = [...(level === 3 && rng.chance(0.5) ? [many, { ...few, question: `Und bei ${n(c.few)}?` }] : [few, { ...many }]), group]
    if (steps[0] === many) steps[0] = { ...many, question: `Gebraucht werden ${n(c.many)}. Welcher Weg passt, und warum?` }
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: `Zwei Wege: ${c.part}`, situation: `Für das Teil „${c.part}“ gibt es zwei Wege: ${c.small.text} oder ${c.large.text}.`, steps, cards: ['kon-din-wege'], resultQuestion: 'Die Menge entscheidet mit:', resultText: `${n(c.few)}: ${lower(c.small.text)}\n${n(c.many)}: ${lower(c.large.text)}`, resultFigure: dinTreeId(way.main) },
      form: `kette-wege:${level}:${c.id}:${which}:${steps[0].id}`,
      substance: `wege-${c.id}`,
    }
  },
}

export const DIN_KETTEN_GENERATORS: readonly KonGenerator[] = [ordnen, zuordnen, fehler, wege]
