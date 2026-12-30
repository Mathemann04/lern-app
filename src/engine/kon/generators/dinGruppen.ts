import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { DIN_PROCESSES, type MainId, type Process8580, mainGroup, mainMixup, subGroup, subGroupsOf, subMixup } from '../din8580.ts'
import { dinTreeId } from '../dinFigures.ts'
import { mainChoiceStep } from './dinHaupt.ts'
import { showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Gruppen innerhalb von Umformen, Trennen und Fügen (M15 Schritt 7), alles aus din8580.ts:
// - din-gruppe: Verfahren einer Hauptgruppe ihren Gruppen zuordnen
// - din-einordnen: Hauptgruppe, Gruppe und ein zweites Verfahren derselben Gruppe
// - din-ausreisser: drei gehören zusammen, eines nicht

type Detailed = 'umformen' | 'trennen' | 'fuegen'
const DETAILED: readonly Detailed[] = ['umformen', 'trennen', 'fuegen']
const CARD: Readonly<Record<Detailed, string>> = { umformen: 'kon-din-umformen', trennen: 'kon-din-trennen', fuegen: 'kon-din-fuegen' }
const QUESTION: Readonly<Record<Detailed, string>> = { umformen: 'Was spürt der Werkstoff vor allem?', trennen: 'Womit wird der Zusammenhalt vermindert?', fuegen: 'Was hält die Teile zusammen?' }
const inSub = (no: string) => DIN_PROCESSES.filter((p) => p.sub === no)
const subName = (no: string) => subGroup(no)!.name
const isDetailed = (m: MainId): m is Detailed => (DETAILED as readonly MainId[]).includes(m)

const gruppe: KonGenerator = {
  kind: 'din-gruppe',
  part: 'gruppen',
  weights: { 2: 1.8, 3: 1.4 },
  errors: ['kon-mis-din-spannung', 'kon-mis-din-fuegeart', 'kon-mis-din-schneide', 'kon-mis-din-abtragen', 'kon-mis-din-zerlegen'],
  generate(level, rng, ref, focus) {
    const main = rng.pick(DETAILED)
    // Drehen und Schleifen stehen beide zur Wahl oder keines, sonst verriete die Liste die Schneide
    const targets = rng.shuffle(subGroupsOf(main)).slice(0, 4).sort((a, b) => Number(a.no.slice(2)) - Number(b.no.slice(2)))
    const list: Process8580[] = []
    for (const s of rng.shuffle(targets)) list.push(rng.pick(inSub(s.no)))
    if (level === 2) list.pop()
    while (list.length < (level === 2 ? 4 : 5)) {
      const more = targets.flatMap((s) => inSub(s.no)).filter((p) => !list.includes(p))
      if (more.length === 0) return null
      list.push(rng.pick(more))
    }
    const shown = rng.shuffle(list)
    const rows: MatchRow[] = shown.map((p) => ({
      id: p.id,
      content: p.name,
      answer: p.sub!,
      traps: targets.filter((t) => t.no !== p.sub).map((t) => {
        const m = subMixup(p.sub!, t.no)
        return rowTrap(t.no, m.mis, m.why)
      }),
    }))
    const step: GuidedStep = {
      id: 'din-gruppe',
      title: `Gruppen beim ${mainGroup(main).name}`,
      question: `${QUESTION[main]} Ordne jedem Verfahren seine Gruppe zu.`,
      choices: [],
      match: { rows, targets: targets.map((t) => ({ id: t.no, content: t.name })) },
      hint: main === 'trennen' ? 'Schneide, Körner, Hitze oder Strom? Oder kommen nur gefügte Teile auseinander?' : main === 'umformen' ? 'Stell dir vor, wohin das Werkzeug den Werkstoff drückt oder zieht.' : 'Klemmkraft, verformte Stelle, erstarrter Stoff, Lot oder Klebstoff?',
      explanation: ex(shown.map((p) => `${p.name}: ${subName(p.sub!)}. ${p.does}.`).join('\n'), shown.map((p) => `${p.name}: ${subName(p.sub!)}.`).join('\n')),
      cards: [CARD[main]],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: `Gruppen beim ${mainGroup(main).name}`, steps: [step], cards: step.cards, resultQuestion: 'Die Gruppen:', resultText: shown.map((p) => `${p.name}: ${subName(p.sub!)}`).join('\n'), resultFigure: dinTreeId(main) },
      form: `din-gruppe:${level}:${shown.map((p) => p.id).sort().join('-')}`,
      substance: `gruppe-${shown[0].id}`,
    }
  },
}

function subStep(rng: Rng, p: Process8580, focus?: string): GuidedStep {
  const main = p.main as Detailed
  const wrong = rng.shuffle(subGroupsOf(main).filter((s) => s.no !== p.sub)).map((s): KonWrong => ({ content: `${s.name}: ${s.does}`, ...subMixup(p.sub!, s.no) }))
  const own = subGroup(p.sub!)!
  return {
    id: 'din-untergruppe',
    title: 'Gruppe',
    question: `Welche Gruppe innerhalb von „${mainGroup(main).name}“ ist es?`,
    choices: konChoices(rng, { content: `${own.name}: ${own.does}` }, wrong, focus),
    hint: QUESTION[main],
    explanation: ex(`${p.does}. Deshalb steht das Verfahren in der Gruppe ${own.no} ${own.name}.`, `${p.does}.`),
    cards: [CARD[main]],
  }
}

const einordnen: KonGenerator = {
  kind: 'din-einordnen',
  part: 'gruppen',
  weights: { 2: 1.2, 3: 1.6 },
  errors: ['kon-mis-din-spannung', 'kon-mis-din-fuegeart', 'kon-mis-din-schneide', 'kon-mis-din-abtragen', 'kon-mis-din-zerlegen', 'kon-mis-din-stoff', 'kon-mis-din-schicht-fuegen', 'kon-mis-din-werkzeug', 'kon-mis-din-trennen-um', 'kon-mis-din-ur-um', 'kon-mis-din-zusammenhalt'],
  generate(level, rng, ref, focus) {
    // nur Gruppen mit mindestens zwei Verfahren, damit es ein zweites Beispiel gibt
    const pool = DIN_PROCESSES.filter((p) => p.sub && isDetailed(p.main) && inSub(p.sub).length > 1)
    const p = rng.pick(pool)
    const main = p.main as Detailed
    const twin = rng.pick(inSub(p.sub!).filter((x) => x !== p))
    const others = rng.shuffle(DIN_PROCESSES.filter((x) => x.main === main && x.sub && x.sub !== p.sub))
    // je Gruppe nur ein falsches Beispiel
    const rivals = others.filter((x, i) => others.findIndex((o) => o.sub === x.sub) === i)
    const steps = [
      ...(level === 3 ? [mainChoiceStep(rng, p, focus)] : []),
      subStep(rng, p, focus),
      {
        id: 'din-zwilling',
        title: 'Zweites Beispiel',
        question: 'Welches Verfahren steht in derselben Gruppe?',
        choices: konChoices(rng, { content: twin.name }, rivals.map((x): KonWrong => ({ content: x.name, mis: subMixup(x.sub!, p.sub!).mis, why: ex(`Hier ist es anders: ${x.does}.`, `${x.does}.`) })), focus),
        hint: QUESTION[main],
        explanation: ex(`${twin.does}. Auch das ist ${subName(p.sub!)}.`, `${twin.does}.`),
        cards: [CARD[main]],
      },
    ]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: level === 3 ? 'Verfahren einordnen' : `${p.name}: Gruppe beim ${mainGroup(main).name}`, ...(level === 3 ? {} : { note: `${p.name} gehört zur Hauptgruppe „${mainGroup(main).name}“.` }), steps, cards: [CARD[main]], resultQuestion: `${p.name}:`, resultText: `${mainGroup(main).name}, Gruppe ${p.sub} ${subName(p.sub!)}`, resultFigure: dinTreeId(main, p.sub) },
      form: `din-einordnen:${level}:${p.id}:${twin.id}`,
      substance: `gruppe-${p.id}`,
    }
  },
}

const ausreisser: KonGenerator = {
  kind: 'din-ausreisser',
  part: 'gruppen',
  weights: { 2: 1, 3: 1.3 },
  errors: ['kon-mis-din-druck', 'kon-mis-din-stoff', 'kon-mis-din-schicht-fuegen', 'kon-mis-din-werkzeug', 'kon-mis-din-trennen-um', 'kon-mis-din-ur-um', 'kon-mis-din-zusammenhalt'],
  generate(level, rng, ref, focus) {
    const main = rng.pick(DETAILED)
    // drei aus verschiedenen Gruppen, damit man das Merkmal der Hauptgruppe braucht
    const subs = rng.shuffle([...new Set(DIN_PROCESSES.filter((p) => p.main === main).map((p) => p.sub!))]).slice(0, 3)
    const three = subs.map((no) => rng.pick(inSub(no)))
    const odd = rng.pick(DIN_PROCESSES.filter((p) => p.main !== main && (level === 2 || p.hard)))
    const step: GuidedStep = {
      id: 'din-ausreisser',
      title: 'Was passt nicht?',
      question: 'Drei dieser Verfahren stehen in derselben Hauptgruppe. Welches gehört nicht dazu?',
      choices: konChoices(rng, { content: odd.name }, three.map((p): KonWrong => ({ content: p.name, mis: mainMixup(p, odd.main).mis, why: ex(`${p.does}. Zwei andere Verfahren haben dasselbe Merkmal.`, `${p.does}. Das haben noch zwei andere gemeinsam.`) })), focus),
      hint: 'Frag bei jedem: Kommt etwas dazu, geht etwas ab, oder bleibt alles da?',
      explanation: ex(`${three.map((p) => p.name).join(', ')}: ${mainGroup(main).does}. ${odd.name}: ${odd.does}.`, `${odd.name}: ${odd.does}.`),
      cards: ['kon-din-hauptgruppen'],
    }
    const steps = [step, mainChoiceStep(rng, odd, focus, `In welche Hauptgruppe gehört „${odd.name}“?`)]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Eines passt nicht', steps, cards: ['kon-din-hauptgruppen', 'kon-din-zweck'], resultQuestion: 'Die Hauptgruppen:', resultText: [...three.map((p) => `${p.name}: ${mainGroup(main).name}`), `${odd.name}: ${mainGroup(odd.main).name}`].join('\n'), resultFigure: dinTreeId(odd.main, odd.sub) },
      form: `din-ausreisser:${level}:${odd.id}:${main}:${subs.map((s) => s.slice(2)).sort().join('')}`,
      substance: `din-${odd.id}`,
    }
  },
}

export const DIN_GRUPPEN_GENERATORS: readonly KonGenerator[] = [gruppe, einordnen, ausreisser]
