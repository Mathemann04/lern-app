import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import type { Explanation } from '../explain/texts.ts'
import { decodeSeed, questionSeed, VARIANTS } from '../quiz/numbers.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { isZero } from '../rational.ts'
import { type Level, type TaskRef, blockSeed } from '../tasks/taskNumber.ts'
import { actionOf } from './model.ts'
import { BESTIMMT_BLOCK, type BestimmtTask, type Verdict, buildBestimmtTask, countWhy } from './bestimmtTasks.ts'
import type { StaticsFigure } from './figure.ts'
import { type FrameTask, type MechBlock, buildFrameTask } from './frameTasks.ts'
import { type CaseKind, type FreiBlock, buildFreiTask } from './freeBodyTasks.ts'
import { MEHRTEILIG_BLOCK, type MehrteiligTask, buildMehrteiligTask, otherSide, startStep, systemStartStep } from './gelenkTasks.ts'
import { type LagerBlock, type MechTask, buildLagerTask } from './lagerTasks.ts'

// Kurze Fragen für jeden Tag (M11 Schritt 4b, docs/PLAN-M11.md „Arten von Fragen“ 7): je Frage ein Blick aufs Bild, ohne Rechnen.
// Drei Arten: Wertigkeit, statisch bestimmt oder nicht, welche Gleichung zuerst. Die Fragen sind einzelne Schritte aus den
// Aufgaben der Tätigkeiten (Bild, Antworten, typische Fehler und Erklärungen kommen von dort), die Frage steht für sich.
// Nummern wie bei Wissensfragen (quiz/numbers.ts): Die Fragennummer sagt, was geübt wird (z. B. „Wertigkeit der Pendelstütze“), die
// Fassung (0 bis 49) das Tragwerk. So kommt eine falsch beantwortete Frage über die Wiederholung (quiz/schedule.ts) mit einem
// anderen Tragwerk wieder. Nummern nie neu vergeben: Sie stehen in der gespeicherten Wiederholung.

export const QUICK_KINDS = ['wertigkeit', 'bestimmt', 'gleichung'] as const
export type QuickKind = (typeof QUICK_KINDS)[number]

// Alle Fragen stehen auf einer Stufe (die Stufe wird nicht angezeigt)
const LEVEL: Level = 1
const T = String.raw

type Made = {
  readonly step: GuidedStep
  readonly statics: StaticsFigure
  // fehlt beim Zählen: Das Bild der Aufgabe zeigt schon alles
  readonly resultStatics?: StaticsFigure
  readonly resultNote?: string
  readonly note?: string
  readonly form: string
}

type Spec = {
  readonly no: number
  readonly kind: QuickKind
  // was geübt wird (für Tests und Doku)
  readonly title: string
  // Aufgabe zu einer Nummer s, null: passt nicht, nächste Nummer
  readonly make: (s: number, variant: number, rng: Rng) => Made | null
}

const INSTRUCTION: Readonly<Record<QuickKind, string>> = {
  wertigkeit: 'Nur hinsehen und zählen',
  bestimmt: 'Im Kopf abzählen',
  gleichung: 'Nichts ausrechnen',
}

// Freikörperbild zum Ergebnis ohne „Typischen Fehler zeigen“: Der gehört zur Momentengleichung, die hier niemand aufstellt
function plain(figure: StaticsFigure): StaticsFigure {
  if (!('mistake' in figure)) return figure
  const { mistake: _mistake, ...rest } = figure
  return rest as StaticsFigure
}

// Bild zum Ergebnis nur, wenn es mehr zeigt als das der Frage (ein bestimmtes Tragwerk sieht gleich aus)
function resultOf(made: Made): StaticsFigure | undefined {
  const figure = made.resultStatics && plain(made.resultStatics)
  return figure && JSON.stringify(figure) !== JSON.stringify(made.statics) ? figure : undefined
}

const stepOf = (task: GuidedTaskBase, id: string): GuidedStep | undefined => task.steps.find((s) => s.id === id)

// ---------------------------------------------------------------- Wertigkeit

// Schlichte Lager heißen „Lager“, alles andere „Anschluss“; welcher es ist, sagt nur das Bild
const SUPPORTS: readonly CaseKind[] = ['fest', 'los', 'losschraeg', 'einspannung', 'pendel']

function valenceSpec(no: number, title: string, block: FreiBlock, cases: readonly CaseKind[]): Spec {
  return {
    no,
    kind: 'wertigkeit',
    title,
    make: (s, variant) => {
      const task = buildFreiTask({ level: 1, seed: blockSeed(block, s) })
      const step = stepOf(task, 'wertigkeit')
      const { special, joints, caseKind } = task.scene
      if (!step || caseKind !== cases[variant % cases.length]) return null
      const smooth = joints.some((j) => j.kind === 'kontakt' || j.kind === 'kante')
      return {
        step: { ...step, question: `Welche Wertigkeit hat ${SUPPORTS.includes(caseKind) ? 'das Lager' : 'der Anschluss'} in $${special.name}$?` },
        statics: task.statics,
        resultStatics: task.resultStatics,
        note: smooth ? 'Die Flächen sind glatt (ohne Reibung).' : undefined,
        form: task.form,
      }
    },
  }
}

// Alle Lagerreaktionen eines Tragwerks zählen bzw. die Zwischenreaktionen eines Gelenks (Schritte der „Statischen Bestimmtheit“)
function countSpec(no: number, title: string, level: 1 | 3, id: 'lager' | 'zwischen', fits: (task: BestimmtTask, variant: number) => boolean = () => true): Spec {
  return {
    no,
    kind: 'wertigkeit',
    title,
    make: (s, variant) => {
      const task = buildBestimmtTask({ level, seed: blockSeed(BESTIMMT_BLOCK, s) })
      const step = stepOf(task, id)
      return step && fits(task, variant) ? { step, statics: task.statics, form: task.form } : null
    },
  }
}

// ---------------------------------------------------------------- Statisch bestimmt oder nicht

const verdictKey = (v: Verdict) => (v.kind === 'beweglich' ? v.why : v.kind)
type VerdictKey = ReturnType<typeof verdictKey>

const HINT_ONE = 'Zähl je Lager, wie viele Kräfte und Momente es überträgt, und vergleiche mit den drei Gleichungen. Sind es genau drei: Sind alle Lagerkräfte parallel, oder gehen alle durch einen Punkt?'
const HINT_TWO = 'Jedes starre Teil bringt drei Gleichungen, jedes Gelenk zwei Zwischenreaktionen. Danach der Blick aufs Bild: Hängt ein Teil nur an einem Gelenk? Liegen Lager und Gelenk auf einer Geraden?'

const HINT_TIE = 'Jedes starre Teil bringt drei Gleichungen, das Gelenk $G$ zwei Zwischenreaktionen. Das Zugband ist kein eigenes Teil: Es überträgt nur eine Kraft längs des Stabs.'

// Welches Urteil stimmt, legt die Fassung fest: So kommen alle gleich oft vor, und eine wiederholte Frage verrät sich nicht
function verdictSpec(no: number, title: string, level: 1 | 2 | 4, verdicts: readonly VerdictKey[], fits: (task: BestimmtTask) => boolean): Spec {
  return {
    no,
    kind: 'bestimmt',
    title,
    make: (s, variant) => {
      const task = buildBestimmtTask({ level, seed: blockSeed(BESTIMMT_BLOCK, s) })
      const step = stepOf(task, 'urteil')
      if (!step || verdictKey(task.verdict) !== verdicts[variant % verdicts.length] || !fits(task)) return null
      return {
        step: {
          ...step,
          title: 'Bestimmt oder nicht?',
          question: task.resultQuestion!,
          hint: hasTie(task) ? HINT_TIE : level === 4 ? HINT_TWO : HINT_ONE,
          explanation: { detailed: `${countWhy(task.built)} ${step.explanation!.detailed}`, short: step.explanation!.short },
        },
        statics: task.statics,
        resultStatics: task.resultStatics,
        resultNote: task.resultNote,
        note: T`Abzählen mit $f = 3n - a - z$. ` + task.note!,
        form: task.form,
      }
    },
  }
}

const hasTie = (task: BestimmtTask) => task.built.struct.links.some((l) => l.kind !== 'gelenk')
const hasBar = (task: BestimmtTask) => task.built.struct.supports.some((x) => x.kind === 'pendel' || x.kind === 'seil')
const COUNTED: readonly VerdictKey[] = ['bestimmt', 'unbestimmt', 'verschieblich']

// ---------------------------------------------------------------- Welche Gleichung zuerst

// Wie das Tragwerk gelagert ist (Notiz der Aufgabe ohne die Zahlen, die hier niemand braucht), dazu, was S ist: Im Bild kann auch
// ein Seil über eine Rolle hängen
function supportNote(task: GuidedTaskBase, step: GuidedStep): string {
  const text = task.note!.split(' Gegeben:')[0]
  if (!step.question.includes('$S$')) return text
  return T`${text} $S$ ist die Kraft in ${text.includes('Pendelstütze') ? 'der Pendelstütze' : 'diesem Seil'}.`
}

// Waagrechter Balken (Stufen 1 und 2 der Lagerkräfte)
function beamSpec(no: number, title: string, blocks: readonly LagerBlock[], fits: (task: MechTask) => boolean): Spec {
  return {
    no,
    kind: 'gleichung',
    title,
    make: (s, variant) => {
      const task = buildLagerTask({ level: 1, seed: blockSeed(blocks[variant % blocks.length], s) })
      const step = stepOf(task, 'welche')
      return step && fits(task) ? { step, statics: task.statics, resultStatics: task.resultStatics, form: task.form } : null
    },
  }
}

// Balken, Winkel und Rahmen der Stufe 4
function frameSpec(no: number, title: string, block: MechBlock, fits: (task: FrameTask) => boolean): Spec {
  return {
    no,
    kind: 'gleichung',
    title,
    make: (s) => {
      const task = buildFrameTask({ level: 4, seed: blockSeed(block, s) })
      const step = stepOf(task, 'welche')
      return step && fits(task) ? { step, note: supportNote(task, step), statics: task.statics, resultStatics: task.resultStatics, form: task.form } : null
    },
  }
}

// Zwei Teile mit Gelenk: Welche Gleichung liefert die erste Kraft allein, und an welchem Teil?
function partsSpec(no: number, title: string, fits: (right: string) => boolean, change?: (task: MehrteiligTask, step: GuidedStep, variant: number, rng: Rng) => GuidedStep | null): Spec {
  return {
    no,
    kind: 'gleichung',
    title,
    make: (s, variant, rng) => {
      const task = buildMehrteiligTask({ level: 4, seed: blockSeed(MEHRTEILIG_BLOCK, s) })
      const start = stepOf(task, 'start')
      const right = start?.choices.find((c) => c.correct)?.content
      if (!start || !right || !fits(right)) return null
      const step = change ? change(task, start, variant, rng) : start
      return step ? { step, note: supportNote(task, step), statics: task.statics, resultStatics: task.resultStatics, form: task.form } : null
    },
  }
}

// Zwei Festlager: Die Aufgaben der Tätigkeit fragen immer nach B. In jeder zweiten Fassung nach dem anderen Lager, sonst wären
// Frage und Antwort jedes Mal dieselben
function otherSupport(task: MehrteiligTask) {
  const { sups, scene } = task.model
  if (sups.length !== 2 || sups.some((x) => x.us.length !== 2)) return null
  const [a, b] = sups
  const about = { name: b.joint.name, at: b.joint.at }
  return { a, about, hinge: { name: 'G', at: scene.hinge } }
}

// auf gleicher Höhe: am Ganzen um das andere Lager
function atWhole(task: MehrteiligTask, step: GuidedStep, variant: number, rng: Rng): GuidedStep | null {
  if (variant % 2 === 0) return step
  const other = otherSupport(task)
  const target = other?.a.us.find((u) => u.name.endsWith('y}'))
  return other && target ? startStep(task.model, { body: 'ganz', kind: 'M', about: other.about }, target, rng) : null
}

// auf verschiedener Höhe: zwei Gleichungen zusammen. Tipp und „Warum falsch“ der Tätigkeit nennen beide Punkte, hier wäre das
// schon die Antwort
function asPair(task: MehrteiligTask, step: GuidedStep, variant: number, rng: Rng): GuidedStep | null {
  const other = otherSupport(task)
  if (!other) return null
  const { a, about, hinge } = other
  const pair =
    variant % 2 === 0 ? step : systemStartStep(task.model, [{ body: 'ganz', kind: 'M', about }, { body: otherSide(task.model.sups[1].part), kind: 'M', about: hinge }], [a.us[0], a.us[1]], rng)
  if (!pair) return null
  const why: Explanation = {
    detailed: 'In diesen beiden Gleichungen stehen zusammen mehr als die zwei gesuchten Kräfte. Geh jede Gleichung einzeln durch: Welche unbekannten Kräfte zeigen in ihre Richtung oder haben um ihren Punkt einen Hebelarm?',
    short: 'Zusammen mehr als zwei Unbekannte.',
  }
  return {
    ...pair,
    hint: 'Welche Kräfte sollen nicht vorkommen? Such für sie einen Punkt, durch den sie gehen: Um ihn haben sie keinen Hebelarm.',
    choices: pair.choices.map((c) => (c.errorRuleId === 'tm-gelenk-system' ? { ...c, whyWrong: why } : c)),
  }
}

// Waagrechte Kraft des Festlagers: Hier hilft keine Momentengleichung, sondern $\sum F_x = 0$. Am waagrechten Balken geht F_{Ax}
// durch alle Punkte der Achse; es wirkt mindestens eine Last mit waagrechtem Anteil. Eigene Erklärungen, weil die der Fehler
// von senkrechten Kräften sprechen.
function horizontalStep(task: MechTask, rng: Rng): GuidedStep | null {
  const s = task.beam.supports
  if (s.kind !== 'festlos' || !task.beam.loads.some((l) => !isZero(actionOf(l).fx))) return null
  const a = s.fest.name
  const b = s.los.name
  const name = T`F_{${a}x}`
  const wrong = (i: number, content: string, errorRuleId: string, whyWrong: Explanation): Choice => ({ id: `falsch-${i}`, content, correct: false, errorRuleId, whyWrong })
  return {
    id: 'welche',
    title: 'Gleichung wählen',
    question: T`Mit welcher Gleichung bekommst du $${name}$ in einem Schritt?`,
    choices: rng.shuffle([
      { id: 'richtig', content: T`$\sum F_x = 0$`, correct: true },
      wrong(0, T`$\sum F_y = 0$`, 'tm-kommt-nicht-vor', {
        detailed: T`$${name}$ ist eine **waagrechte** Kraft. In der Summe der senkrechten Kräfte kommt sie nicht vor.`,
        short: 'Waagrechte Kräfte stehen nicht in der senkrechten Summe.',
      }),
      wrong(1, T`$\sum M^{(${a})} = 0$`, 'tm-faellt-heraus', {
        detailed: T`$${name}$ greift in ${a} an. Um ${a} ist ihr Hebelarm null, sie fällt aus dieser Gleichung heraus.`,
        short: T`Um ${a} hat $${name}$ keinen Hebelarm.`,
      }),
      wrong(2, T`$\sum M^{(${b})} = 0$`, 'tm-faellt-heraus', {
        detailed: T`$${name}$ wirkt längs der Balkenachse, und ${b} liegt auf dieser Achse. Die Wirkungslinie geht also durch ${b}: kein Hebelarm, $${name}$ fällt heraus.`,
        short: T`Die Wirkungslinie von $${name}$ geht durch ${b}.`,
      }),
    ]),
    hint: T`In welche Richtung zeigt $${name}$, und welche anderen Kräfte zeigen in diese Richtung?`,
    explanation: {
      detailed: T`$${name}$ ist die einzige waagrechte Unbekannte: Das Loslager in ${b} hält nur senkrecht. In $\sum F_x = 0$ stehen neben ihr nur gegebene Lasten.`,
      short: T`$${name}$ ist die einzige waagrechte Unbekannte.`,
    },
    established: T`\sum F_x = 0`,
    cards: ['tm-gleichgewicht', 'tm-lager'],
  }
}

const horizontalSpec = (no: number, title: string): Spec => ({
  no,
  kind: 'gleichung',
  title,
  make: (s, _variant, rng) => {
    const task = buildLagerTask({ level: 2, seed: blockSeed('einzelkraft', s) })
    const step = horizontalStep(task, rng)
    return step ? { step, statics: task.statics, resultStatics: task.resultStatics, form: task.form } : null
  },
})

const loads: readonly LagerBlock[] = ['einzelkraft', 'einzelmoment', 'streckenlast']

// ---------------------------------------------------------------- Alle Fragen

const SPECS: readonly Spec[] = [
  valenceSpec(101, 'Festlager', 'lagerarten', ['fest']),
  valenceSpec(102, 'Loslager', 'lagerarten', ['los']),
  valenceSpec(103, 'Schräges Loslager', 'lagerarten', ['losschraeg']),
  valenceSpec(104, 'Einspannung', 'lagerarten', ['einspannung']),
  valenceSpec(105, 'Pendelstütze', 'lagerarten', ['pendel']),
  valenceSpec(106, 'Seil', 'seilefedern', ['seil']),
  valenceSpec(107, 'Feder', 'seilefedern', ['feder']),
  valenceSpec(108, 'Glatte Fläche', 'kontakt', ['auflage', 'schraeg', 'wand', 'kante']),
  countSpec(109, 'Gelenk zwischen zwei Teilen', 3, 'zwischen'),
  countSpec(110, 'Lagerreaktionen: ein Teil', 1, 'lager', (t) => !hasBar(t)),
  countSpec(111, 'Lagerreaktionen: Stützen und Seile', 1, 'lager', (t, variant) => hasBar(t) && t.built.analysis.a === 2 + (variant % 3)),
  countSpec(112, 'Lagerreaktionen: zwei Teile', 3, 'lager'),
  verdictSpec(201, 'Balken abzählen', 1, COUNTED, (t) => t.built.shape === 'balken'),
  verdictSpec(202, 'Winkel und Rahmen abzählen', 1, COUNTED, (t) => t.built.shape !== 'balken'),
  verdictSpec(203, 'Drei Lagerkräfte: Ausnahmefälle', 2, ['bestimmt', 'parallel', 'punkt'], () => true),
  verdictSpec(204, 'Gelenkträger', 4, [...COUNTED, 'gerade', 'teil'], (t) => t.built.shape === 'gelenktraeger'),
  verdictSpec(205, 'Dreigelenkrahmen und Dreigelenkbogen', 4, COUNTED, (t) => t.built.shape !== 'gelenktraeger' && !hasTie(t)),
  verdictSpec(206, 'Zugband', 4, ['bestimmt', 'unbestimmt'], hasTie),
  beamSpec(301, 'Loslager am Balken', loads, (t) => t.target.kind === 'los'),
  beamSpec(302, 'Festlager am Balken, senkrecht', loads, (t) => t.target.kind === 'fest'),
  horizontalSpec(303, 'Festlager am Balken, waagrecht'),
  beamSpec(304, 'Einspannmoment am Balken', ['einspannung'], (t) => t.target.kind === 'einspannung'),
  frameSpec(305, 'Schräges Loslager', 'schraeglager', () => true),
  frameSpec(306, 'Seil als Lager', 'seil', (t) => t.target.name === 'S' && t.note!.includes('an einem Seil')),
  frameSpec(307, 'Winkel und Rahmen', 'rahmen', (t) => !t.target.name.startsWith('M')),
  frameSpec(308, 'Eingespannter Winkel', 'rahmen', (t) => t.target.name.startsWith('M')),
  partsSpec(309, 'Zwei Teile: am Teil anfangen', (right) => right.includes('Teil') && !right.includes(' und ')),
  partsSpec(310, 'Zwei Teile: am Ganzen anfangen', (right) => right.includes('ganzen Tragwerk') && !right.includes(' und '), atWhole),
  partsSpec(311, 'Zwei Teile: zwei Gleichungen zusammen', (right) => right.includes(' und '), asPair),
]

// für Tests und Doku
export const QUICK_QUESTIONS: readonly { readonly no: number; readonly kind: QuickKind; readonly title: string }[] = SPECS.map(({ no, kind, title }) => ({ no, kind, title }))

// ---------------------------------------------------------------- Aufgabe zu einer Nummer

// Jede Frage und Fassung sucht in einem eigenen Bereich der Nummern (TRIES je Fassung), damit keine zwei dasselbe Tragwerk zeigen
const TRIES = 300
// Platz für vier Arten (100er, 200er, 300er, 400er) mit je 16 Fragen; mehr passt nicht in einen Startwert (bis 999 999)
const PER_KIND = 16

export type QuickTask = GuidedTaskBase & { readonly statics: StaticsFigure; readonly kind: QuickKind; readonly form: string }

const cache = new Map<number, QuickTask>()

function specOf(seed: number): { readonly spec: Spec; readonly variant: number } | null {
  const decoded = decodeSeed(seed)
  const spec = decoded?.kind === 'question' ? SPECS.find((x) => x.no === decoded.no) : undefined
  return spec && decoded?.kind === 'question' ? { spec, variant: decoded.variant } : null
}

export function buildQuickTask(ref: TaskRef): QuickTask {
  const hit = cache.get(ref.seed)
  if (hit) return hit
  const found = specOf(ref.seed)
  if (!found) throw new Error(`Kurze Frage ${ref.seed} gibt es nicht`)
  const { spec, variant } = found
  // fester Startpunkt aus der Nummer der Frage, nicht aus ihrem Platz in der Liste: Neue Fragen ändern die alten nicht
  const place = (Math.floor(spec.no / 100) - 1) * PER_KIND + (spec.no % 100) - 1
  const start = (place * VARIANTS + variant) * TRIES
  for (let i = 1; i <= TRIES; i++) {
    const made = spec.make(start + i, variant, createRng(`tm-kurz:${spec.no}:${variant}:${i}`))
    if (!made) continue
    // ohne „Bisher“: Bei einem einzigen Schritt stünde dort nur noch einmal die Antwort
    const { established: _established, ...step } = made.step
    const task: QuickTask = {
      ref: { level: LEVEL, seed: ref.seed },
      kind: spec.kind,
      instruction: INSTRUCTION[spec.kind],
      note: made.note,
      steps: [step],
      cards: step.cards,
      resultQuestion: step.question,
      resultText: step.choices.find((c) => c.correct)!.content,
      resultNote: made.resultNote,
      statics: made.statics,
      resultStatics: resultOf(made),
      form: `tm-kurz|${spec.no}|${made.form}`,
    }
    if (cache.size > 200) cache.clear()
    cache.set(ref.seed, task)
    return task
  }
  throw new Error(`Keine kurze Frage ${spec.no} in Fassung ${variant}`)
}

// ---------------------------------------------------------------- Auswahl (dieselbe Form wie bei Wissensfragen, quiz/topicEngine.ts)

// Nummern der Fragen, parts: Arten (QUICK_KINDS), ohne Angabe alle
export const quickQuestionNos = (_level: Level, parts?: ReadonlySet<string>): readonly number[] => SPECS.filter((x) => !parts || parts.has(x.kind)).map((x) => x.no)

export function nextQuickSeed(level: Level, shown: ReadonlySet<number> = new Set(), parts?: ReadonlySet<string>, random: () => number = Math.random): number {
  const all = quickQuestionNos(level, parts)
  const unseen = all.filter((no) => !shown.has(no))
  const pool = unseen.length > 0 ? unseen : all
  return questionSeed(pool[Math.floor(random() * pool.length)], Math.floor(random() * VARIANTS))
}

export const resolveQuick = (ref: TaskRef): Level | null => (specOf(ref.seed) ? LEVEL : null)
