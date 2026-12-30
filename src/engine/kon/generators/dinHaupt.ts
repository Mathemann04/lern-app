import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level } from '../../tasks/taskNumber.ts'
import { COHESION_SHAPES } from '../cohesion.ts'
import { COHESION, COHESIONS, type Cohesion, DIN_PROCESSES, type MainId, MAIN_GROUPS, type Process8580, TRICKY, cohesionMixup, mainGroup, mainMixup } from '../din8580.ts'
import { DIN_TREE_ID, cohesionId, cohesionPlayId, cohesionSeen, dinTreeId } from '../dinFigures.ts'
import { showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, cap, ex, konChoices, rowTrap } from './shared.ts'

// Hauptgruppen und Zusammenhalt nach DIN 8580 (M15 Schritt 7), alles aus din8580.ts:
// - din-zuordnen, din-finden: Verfahren und Hauptgruppen
// - din-zusammenhalt: Verfahren und Zusammenhalt
// - din-bild, din-bild-wahl: Teilchenbild lesen bzw. unter vier Bildern wählen
// - din-grund: Verfahren, deren Name in die Irre führt, mit Begründung

export const processCard = (x: Pick<Process8580, 'main' | 'hard'>) => (x.hard ? 'kon-din-zweck' : x.main === 'beschichten' ? 'kon-din-schicht' : 'kon-din-hauptgruppen')
// leichte Verfahren in Stufe 1, ab Stufe 2 auch die kniffligen
export const poolAt = (level: Level) => (level === 1 ? DIN_PROCESSES.filter((p) => !p.hard) : DIN_PROCESSES)
export const processText = (p: Process8580) => `${p.name}: ${p.does}`
const ORDER = MAIN_GROUPS.map((g) => g.id)
const byNumber = (ids: Iterable<MainId>) => [...new Set(ids)].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))
export const mainTargets = (ids: readonly MainId[]) => byNumber(ids).map((id) => ({ id, content: mainGroup(id).name }))

export const mainRow = (id: string, content: string, x: Pick<Process8580, 'main' | 'sub'>, targets: readonly MainId[]): MatchRow => ({
  id,
  content,
  answer: x.main,
  traps: targets.filter((t) => t !== x.main).map((t) => {
    const m = mainMixup(x, t)
    return rowTrap(t, m.mis, m.why)
  }),
})

// count Verfahren aus den Hauptgruppen mains, möglichst gleichmäßig; hard: so viele davon knifflig
export function pickProcesses(rng: Rng, pool: readonly Process8580[], mains: readonly MainId[], count: number): Process8580[] {
  const chosen: Process8580[] = []
  for (let i = 0; chosen.length < count && i < 40; i++) {
    const rest = pool.filter((p) => p.main === mains[i % mains.length] && !chosen.includes(p))
    if (rest.length > 0) chosen.push(rng.pick(rest))
  }
  return rng.shuffle(chosen)
}
const explainMains = (list: readonly Process8580[]) => ex(list.map((p) => `${p.name}: ${mainGroup(p.main).name}. ${p.does}.`).join('\n'), list.map((p) => `${p.name}: ${mainGroup(p.main).name}.`).join('\n'))

const zuordnen: KonGenerator = {
  kind: 'din-zuordnen',
  part: 'hauptgruppen',
  weights: { 1: 1.5, 2: 1.5 },
  errors: ['kon-mis-din-druck', 'kon-mis-din-stoff', 'kon-mis-din-schicht-fuegen', 'kon-mis-din-ur-um', 'kon-mis-din-werkzeug', 'kon-mis-din-trennen-um', 'kon-mis-din-zusammenhalt'],
  generate(level, rng, ref, focus) {
    // vier Ziele; nicht jede Hauptgruppe zur Wahl kommt vor, sonst löst sich der Rest von selbst
    const mains = rng.shuffle(ORDER).slice(0, 4)
    const used = level === 1 ? mains.slice(0, 3) : mains
    const list = pickProcesses(rng, poolAt(level), used, level === 1 ? 4 : 5)
    const step: GuidedStep = {
      id: 'din-zuordnen',
      title: 'Hauptgruppen',
      question: level === 1 ? 'Zu welcher Hauptgruppe gehört jedes Verfahren? Eine Gruppe kann auch leer bleiben.' : 'Ordne jedes Verfahren seiner Hauptgruppe zu.',
      choices: [],
      match: { rows: list.map((p) => mainRow(p.id, p.name, p, mains)), targets: mainTargets(mains) },
      hint: 'Vergleiche das Werkstück vorher und nachher: Was ist neu, was fehlt, was bleibt gleich?',
      explanation: explainMains(list),
      cards: ['kon-din-hauptgruppen', ...(level === 1 ? [] : ['kon-din-zweck'])],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: 'Einteilung nach DIN 8580', steps: [step], cards: step.cards, resultQuestion: 'Die Hauptgruppen:', resultText: list.map((p) => `${p.name}: ${mainGroup(p.main).name}`).join('\n'), resultFigure: DIN_TREE_ID },
      form: `din-zuordnen:${level}:${list.map((p) => p.id).sort().join('-')}`,
      substance: `din-${list[0].id}`,
    }
  },
}

const cohesionTargets = COHESIONS.map((c) => ({ id: c, content: COHESION[c].name }))
const zusammenhalt: KonGenerator = {
  kind: 'din-zusammenhalt',
  part: 'hauptgruppen',
  weights: { 1: 1, 2: 1 },
  errors: ['kon-mis-din-zusammenhalt', 'kon-mis-din-schaffen', 'kon-mis-din-nur-fuegen'],
  generate(level, rng, ref, focus) {
    const mains: MainId[] = rng.shuffle(['urformen', 'umformen', 'trennen', 'fuegen', 'beschichten'])
    const list = pickProcesses(rng, poolAt(level), mains.slice(0, level === 1 ? 4 : 5), level === 1 ? 4 : 5)
    const right = (p: Process8580) => mainGroup(p.main).cohesion!
    const rows: MatchRow[] = list.map((p) => ({
      id: p.id,
      content: p.name,
      answer: right(p),
      traps: COHESIONS.filter((c) => c !== right(p)).map((c) => {
        const m = cohesionMixup(p, c)
        return rowTrap(c, m.mis, m.why)
      }),
    }))
    const step: GuidedStep = {
      id: 'din-zusammenhalt',
      title: 'Zusammenhalt',
      question: 'Was geschieht mit dem Zusammenhalt? Ordne zu.',
      choices: [],
      match: { rows, targets: cohesionTargets },
      hint: 'War das Teil vorher schon fest? Kommt etwas dazu, oder geht etwas ab?',
      explanation: ex(list.map((p) => `${p.name}: ${p.does}. Der Zusammenhalt ${COHESION[right(p)].name}.`).join('\n'), list.map((p) => `${p.name}: ${COHESION[right(p)].name}.`).join('\n')),
      cards: ['kon-din-zusammenhalt'],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: 'Zusammenhalt des Werkstoffs', steps: [step], cards: step.cards, resultQuestion: 'Der Zusammenhalt:', resultText: list.map((p) => `${p.name}: ${COHESION[right(p)].name}`).join('\n'), resultFigure: cohesionPlayId(list[0].main) },
      form: `din-zusammenhalt:${level}:${list.map((p) => p.id).sort().join('-')}`,
      substance: `zusammenhalt-${list[0].id}`,
    }
  },
}

const finden: KonGenerator = {
  kind: 'din-finden',
  part: 'hauptgruppen',
  weights: { 1: 1.5, 2: 1 },
  errors: ['kon-mis-din-druck', 'kon-mis-din-stoff', 'kon-mis-din-schicht-fuegen', 'kon-mis-din-ur-um', 'kon-mis-din-werkzeug', 'kon-mis-din-trennen-um', 'kon-mis-din-zusammenhalt'],
  generate(level, rng, ref, focus) {
    const asked = rng.pick(ORDER)
    const pool = poolAt(level)
    const right = rng.pick(pool.filter((p) => p.main === asked && (level === 1 || asked === 'beschichten' || asked === 'umformen' || p.hard)))
    const others = pickProcesses(rng, pool, rng.shuffle(ORDER.filter((m) => m !== asked)).slice(0, 4), 4)
    const wrong = others.map((p): KonWrong => ({ content: p.name, mis: mainMixup(p, asked).mis, why: ex(`Hier geschieht etwas anderes: ${p.does}.`, `${p.does}.`) }))
    const group = mainGroup(asked)
    const step: GuidedStep = {
      id: 'din-finden',
      title: group.name,
      question: `Welches Verfahren gehört zur Hauptgruppe „${group.name}“?`,
      choices: konChoices(rng, { content: right.name }, wrong, focus),
      hint: `${group.does}.`,
      explanation: ex(`${right.does}. Das ist das Merkmal dieser Hauptgruppe: ${group.does}.`, `${right.does}.`),
      cards: [processCard(right)],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: 'Einteilung nach DIN 8580', steps: [step], cards: step.cards, resultQuestion: `${group.no} ${group.name}:`, resultText: processText(right), resultFigure: dinTreeId(asked, right.sub) },
      form: `din-finden:${level}:${right.id}:${step.choices.filter((c) => !c.correct).map((c) => others.find((o) => o.name === c.content)!.main).sort().join('-')}`,
      substance: `din-${right.id}`,
    }
  },
}

// falsche Zusammenhalte zu einer Hauptgruppe (alle drei übrigen)
const cohesionWrongs = (x: Pick<Process8580, 'main'>): KonWrong[] => COHESIONS.filter((c) => c !== mainGroup(x.main).cohesion).map((c: Cohesion) => ({ content: `Er ${COHESION[c].name}`, ...cohesionMixup(x, c) }))

const bild: KonGenerator = {
  kind: 'din-bild',
  part: 'hauptgruppen',
  weights: { 1: 1.5, 2: 1 },
  errors: ['kon-mis-din-druck', 'kon-mis-din-stoff', 'kon-mis-din-schicht-fuegen', 'kon-mis-din-ur-um', 'kon-mis-din-werkzeug', 'kon-mis-din-trennen-um', 'kon-mis-din-zusammenhalt', 'kon-mis-din-schaffen', 'kon-mis-din-nur-fuegen'],
  generate(level, rng, ref, focus) {
    const main = rng.pick(ORDER)
    const figure = cohesionId(main, rng.int(0, COHESION_SHAPES.length - 1))
    const group = mainGroup(main)
    const pool = poolAt(level)
    const right = rng.pick(pool.filter((p) => p.main === main))
    const others = pickProcesses(rng, pool, rng.shuffle(ORDER.filter((m) => m !== main)).slice(0, 4), 4)
    const steps: GuidedStep[] = []
    if (group.cohesion) {
      steps.push({
        id: 'din-bild-zusammenhalt',
        title: 'Bild lesen',
        question: 'Das Bild zeigt ein Werkstück vorher und nachher. Was geschieht mit dem Zusammenhalt?',
        choices: konChoices(rng, { content: `Er ${COHESION[group.cohesion].name}` }, cohesionWrongs({ main }), focus),
        hint: 'Schau auf die Striche zwischen den Teilchen: Wie viele Teilchen hängen vorher zusammen, wie viele nachher?',
        explanation: ex(`${COHESION[group.cohesion].means} Der Zusammenhalt ${COHESION[group.cohesion].name}.`, COHESION[group.cohesion].means),
        cards: ['kon-din-zusammenhalt'],
        figure,
      })
    }
    steps.push({
      id: 'din-bild-verfahren',
      title: 'Verfahren zum Bild',
      question: group.cohesion ? 'Welches Verfahren passt zum Bild?' : 'Das Bild zeigt ein Werkstück vorher und nachher. Welches Verfahren passt dazu?',
      choices: konChoices(rng, { content: right.name }, others.map((p): KonWrong => ({ content: p.name, mis: mainMixup(p, main).mis, why: ex(`${p.does}. Sieht man das im Bild?`, `${p.does}. Sieht man das im Bild?`) })), focus),
      hint: 'Stell dir jedes Verfahren als Teilchen vor und vergleiche mit dem Bild.',
      explanation: ex(`${right.does}. Im Bild: ${cohesionSeen(main)}`, `${right.does}.`),
      cards: ['kon-din-hauptgruppen'],
      figure,
    })
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Teilchenbild', steps, cards: ['kon-din-zusammenhalt', 'kon-din-hauptgruppen'], resultQuestion: 'Das Bild zeigt:', resultText: `${group.name}. ${group.does}.`, resultFigure: cohesionPlayId(main) },
      form: `din-bild:${level}:${main}:${right.id}`,
      substance: `bild-${main}`,
    }
  },
}

const bildWahl: KonGenerator = {
  kind: 'din-bild-wahl',
  part: 'hauptgruppen',
  weights: { 1: 1, 2: 1 },
  errors: ['kon-mis-din-druck', 'kon-mis-din-stoff', 'kon-mis-din-schicht-fuegen', 'kon-mis-din-ur-um', 'kon-mis-din-werkzeug', 'kon-mis-din-trennen-um', 'kon-mis-din-zusammenhalt'],
  generate(level, rng, ref, focus) {
    const asked = rng.pick(ORDER)
    const right = rng.pick(poolAt(level).filter((p) => p.main === asked))
    const shape = rng.int(0, COHESION_SHAPES.length - 1)
    const others = rng.shuffle(ORDER.filter((m) => m !== right.main))
    const step: GuidedStep = {
      id: 'din-bild-wahl',
      title: 'Bild zum Verfahren',
      question: `„${right.name}“: Welches Bild passt dazu?`,
      choices: konChoices(rng, { content: cohesionSeen(right.main), figure: cohesionId(right.main, shape) }, others.map((m): KonWrong => ({ content: cohesionSeen(m), figure: cohesionId(m, shape), mis: mainMixup(right, m).mis, why: ex(`${mainGroup(m).test.detailed}`, mainGroup(m).test.short) })), focus),
      pictureColumns: 1,
      hint: `Überleg zuerst, was geschieht: ${right.does}.`,
      explanation: ex(`${right.does}. ${cohesionSeen(right.main)}`, `${right.does}.`),
      cards: ['kon-din-zusammenhalt'],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: 'Teilchenbild', steps: [step], cards: step.cards, resultQuestion: `${right.name}:`, resultText: `${mainGroup(right.main).name}. ${right.does}.`, resultFigure: cohesionPlayId(right.main) },
      form: `din-bild-wahl:${level}:${right.id}`,
      substance: `bild-${right.main}`,
    }
  },
}

// ---------------------------------------------------------------- Klausurniveau

export function mainChoiceStep(rng: Rng, p: Process8580, focus?: string, question = `„${p.name}“: In welche Hauptgruppe gehört das?`): GuidedStep {
  // die Hauptgruppen, auf die Name oder Mittel hindeuten, zuerst
  const wrong = rng.shuffle(ORDER.filter((m) => m !== p.main)).map((m): KonWrong => ({ content: mainGroup(m).name, ...mainMixup(p, m) }))
  const rank = (w: KonWrong) => (w.mis === 'kon-mis-din-zusammenhalt' ? 1 : 0)
  return {
    id: 'din-haupt',
    title: 'Hauptgruppe',
    question,
    choices: konChoices(rng, { content: mainGroup(p.main).name }, [...wrong].sort((a, b) => rank(a) - rank(b)), focus),
    hint: 'Frag nach dem Zweck: Was hat man danach, das man vorher nicht hatte?',
    explanation: ex(`${p.does}. ${mainGroup(p.main).name} heißt: ${mainGroup(p.main).does}.`, `${p.does}.`),
    cards: [processCard(p)],
  }
}

const grund: KonGenerator = {
  kind: 'din-grund',
  part: 'hauptgruppen',
  weights: { 3: 2.2 },
  errors: ['kon-mis-din-druck', 'kon-mis-din-stoff', 'kon-mis-din-schicht-fuegen', 'kon-mis-din-ur-um', 'kon-mis-din-werkzeug', 'kon-mis-din-trennen-um', 'kon-mis-din-zusammenhalt', 'kon-mis-din-schaffen', 'kon-mis-din-nur-fuegen', 'kon-mis-din-abtragen', 'kon-mis-din-zerlegen'],
  generate(level, rng, ref, focus) {
    const tricky = rng.pick(TRICKY)
    const p = DIN_PROCESSES.find((x) => x.id === tricky.process)!
    const group = mainGroup(p.main)
    const same = rng.pick(DIN_PROCESSES.filter((x) => x.main === p.main && x !== p && (!x.sub || x.sub !== p.sub)))
    const rivals = pickProcesses(rng, DIN_PROCESSES, rng.shuffle(ORDER.filter((m) => m !== p.main)).slice(0, 4), 4)
    const steps: GuidedStep[] = [
      mainChoiceStep(rng, p, focus),
      {
        id: 'din-grund',
        title: 'Begründung',
        question: `Warum gehört das zur Hauptgruppe „${group.name}“?`,
        choices: konChoices(rng, { content: tricky.reason }, tricky.wrong.map(([content, mis, why]) => ({ content, mis, why })), focus),
        hint: 'Drei Begründungen sprechen für etwas anderes oder stimmen nicht.',
        explanation: ex(`${tricky.reason}. ${group.does}: Das macht diese Hauptgruppe aus.`, `${tricky.reason}.`),
        cards: ['kon-din-zweck'],
      },
      ...(group.cohesion
        ? [
            {
              id: 'din-grund-zusammenhalt',
              title: 'Zusammenhalt',
              question: 'Was geschieht dabei mit dem Zusammenhalt?',
              choices: konChoices(rng, { content: `Er ${COHESION[group.cohesion].name}` }, cohesionWrongs(p), focus),
              hint: 'Es zählt der Vergleich vorher und nachher.',
              explanation: ex(`${COHESION[group.cohesion].means} Der Zusammenhalt ${COHESION[group.cohesion].name}.`, COHESION[group.cohesion].means),
              cards: ['kon-din-zusammenhalt'],
            },
          ]
        : []),
      {
        id: 'din-gleiche',
        title: 'Gleiche Hauptgruppe',
        question: 'Welches dieser Verfahren steht in derselben Hauptgruppe?',
        choices: konChoices(rng, { content: same.name }, rivals.map((x): KonWrong => ({ content: x.name, mis: mainMixup(x, p.main).mis, why: ex(`${x.does}. Passt das zum selben Merkmal?`, `${x.does}. Passt das zum selben Merkmal?`) })), focus),
        hint: `${cap(group.does)}: Bei welchem Verfahren ist das auch so?`,
        explanation: ex(`${same.does}. Auch das ist ${group.name}.`, `${same.does}.`),
        cards: ['kon-din-hauptgruppen'],
      },
    ]
    if (!showsFocus(steps, focus)) return null
    return {
      task: { ref, instruction: 'Einordnen und begründen', steps, cards: ['kon-din-zweck', 'kon-din-zusammenhalt'], resultQuestion: `${p.name}:`, resultText: `${group.name}. ${tricky.reason}.`, resultFigure: dinTreeId(p.main, p.sub) },
      form: `din-grund:${level}:${p.id}:${same.id}`,
      substance: `din-${p.id}`,
    }
  },
}

export const DIN_HAUPT_GENERATORS: readonly KonGenerator[] = [zuordnen, zusammenhalt, finden, bild, bildWahl, grund]
