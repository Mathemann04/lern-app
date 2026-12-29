import type { ExamItem, ExamPart, ExamTask } from '../../exam/types.ts'
import type { Rng } from '../../random/rng.ts'
import { moldNamesId, moldNumbersId } from '../figures.ts'
import { ex } from '../generators/shared.ts'
import { KERN_NOTE, pictureOrderStep } from '../generators/sandguss.ts'
import { type ProcessId, processById } from '../processes.ts'
import { CORE_METHODS, type CoreMethod, SAND_STEPS, WORKPIECES, type Workpiece, sandFigureId } from '../sandCasting.ts'
import { examBuilder, openItem, pull, rowItems, sequenceItem, stepItem, stepOf, weighted, without } from './shared.ts'

// Klausuraufgabe 4 „Gießverfahren“ (M15 Schritt 4), 10 Punkte, nach Nr. 4 der Musterprüfung:
// - lang (wie dort): elf Bilder zum Sandguss ordnen (5,5), dann die drei Kernverfahren mit ihrer Aushärtung (4,5)
// - kurz: sechs Bilder ordnen und eine Warum-Frage (4), Teile der Sandform (2), Kernverfahren (2), Verfahren wählen (2)

export const TASK4_POINTS = 10
const COURSE = 'kon-giessverfahren'
const HALF = 0.5

type Part = { readonly prompt: string; readonly items: readonly ExamItem[]; readonly form: string }

// ---------------------------------------------------------------- Bilder ordnen

const KERN = 2
function pictures(rng: Rng, w: Workpiece, numbers: readonly number[]): ExamItem {
  const steps = numbers.map((n) => SAND_STEPS[n - 1])
  return sequenceItem(rng, {
    id: 'a-ablauf', title: 'Bilder ordnen', points: numbers.length * HALF, question: 'Bringe die Bilder in die richtige Reihenfolge.',
    items: steps.map((s) => ({ id: `schritt-${s.n}`, content: s.text, figure: sandFigureId(w, s.n), seen: s.seen })),
    why: pictureOrderStep(rng, w, steps, false).explanation, cards: ['kon-sandguss'],
  })
}
const orderPrompt = (w: Workpiece, numbers: readonly number[]) => `Ein Gussteil (${w.name}) entsteht im Sandguss von Hand.${numbers.includes(KERN) ? ` ${KERN_NOTE}` : ''}`

// Warum-Fragen nennen zwei Schritte in ihrer Reihenfolge: nur stellen, wenn nicht beide Bilder zu ordnen sind
const TELLS: Readonly<Record<string, readonly number[]>> = { kern: [8, 9], einguss: [6, 7], verdichten: [5, 6], modell: [8, 10], offen: [10, 11] }

// ---------------------------------------------------------------- Kernverfahren

const CORE_CARDS = ['kon-kerne']
const CORE_WHY = ex(CORE_METHODS.map((m) => `${m.name}: ${m.why}`).join('\n'), 'Wärme, Katalysator oder ein Härter im Sand.')
// Aushärtung mit kurzem Namen dahinter („… (Cold-Box)“)
const cureOf = (m: CoreMethod) => `${m.cure} (${m.name.replace('-Verfahren', '')})`
const coreNames = (rng: Rng) => pull(rng, COURSE, 'kerne', 3)

function coresLong(rng: Rng): Part | null {
  const kind = weighted(rng, { zuordnen: 2, erklaeren: 2, nennen: 1 })
  if (kind === 'nennen')
    return {
      prompt: 'In der Vorlesung kommen drei Verfahren vor, mit denen man Kerne für den Sandguss herstellt.',
      items: [
        openItem({
          id: 'b-kerne', title: 'Kernverfahren', points: 4.5, question: 'Nenne diese drei Kernverfahren und erkläre zu jedem, wodurch der Kern aushärtet.',
          keys: CORE_METHODS.flatMap((m) => [
            [`${m.id}-name`, m.name, HALF],
            [`${m.id}-haerten`, cureOf(m), 1],
          ] as const),
          why: CORE_WHY, cards: CORE_CARDS,
        }),
      ],
      form: 'nennen',
    }
  const calc = coreNames(rng)
  if (!calc) return null
  const names = stepOf(calc, 'kerne-namen')
  const own = kind === 'zuordnen'
  return {
    prompt: 'Die Bilder zeigen drei Verfahren, mit denen Kerne hergestellt werden.',
    items: [
      ...rowItems(names, 'b-name', HALF, (row) => ({ title: row, question: `Welches Kernverfahren zeigt ${row}?` }), { figure: names.figure!, explain: coreNamed }),
      // immer dieselbe Reihenfolge: Die der Bilder verriete die Namen darüber
      ...(own
        ? rowItems(stepOf(calc, 'kerne-haerten'), 'b-haerten', 1, (row) => ({ title: row, question: `Wodurch wird der Kern hart? (${row})` }), { pick: CORE_METHODS.map((m) => `kern-${m.id}`), explain: coreNamed })
        : [
            openItem({
              id: 'b-haerten', title: 'Aushärten', points: 3, question: 'Erkläre zu jedem der drei Verfahren, wodurch der Kern aushärtet.',
              keys: CORE_METHODS.map((m) => [m.id, `${m.name}: ${m.cure}`, 1] as const), why: CORE_WHY, cards: CORE_CARDS,
            }),
          ]),
    ],
    form: `${kind}|${calc.form.split(':')[2]}`,
  }
}
function coreNamed(id: string) {
  const m = CORE_METHODS.find((x) => x.id === id)!
  return ex(`${m.name}: ${m.why}`, m.why)
}

function coresShort(rng: Rng): Part | null {
  if (rng.chance(0.4))
    return {
      prompt: 'Hohlräume im Gussteil halten Kerne frei.',
      items: [
        openItem({
          id: 'c-kerne', title: 'Kernverfahren', points: 2, question: 'Nenne zwei Verfahren zur Herstellung von Kernen und dazu, wodurch der Kern aushärtet.',
          keys: CORE_METHODS.flatMap((m) => [
            [`${m.id}-name`, m.name, HALF],
            [`${m.id}-haerten`, cureOf(m), HALF],
          ] as const),
          note: 'Zwei Verfahren genügen.', why: CORE_WHY, cards: CORE_CARDS,
        }),
      ],
      form: 'nennen',
    }
  const calc = coreNames(rng)
  if (!calc) return null
  const names = stepOf(calc, 'kerne-namen')
  const why = calc.task.steps[2]
  // Das Verfahren, das die Warum-Frage nennt, kommt oben nicht dran
  const { rows, targets } = names.match!
  const two = rows.filter((r) => !why.question.includes(targets.find((t) => t.id === r.answer)!.content)).slice(0, 2).map((r) => r.id)
  return {
    prompt: 'Die Bilder zeigen drei Verfahren, mit denen Kerne hergestellt werden.',
    items: [
      ...rowItems(names, 'c-name', HALF, (row) => ({ title: row, question: `Welches Kernverfahren zeigt ${row}?` }), { pick: two, figure: names.figure!, explain: coreNamed }),
      stepItem(why, { id: 'c-grund', points: 1 }),
    ],
    form: `bilder|${why.id.slice(6)}`,
  }
}

// ---------------------------------------------------------------- Teile der Sandform

function moldPart(rng: Rng, w: Workpiece, sketch: boolean): Part | null {
  if (sketch)
    return {
      prompt: 'Die fertige Form steht zum Gießen bereit.',
      items: [
        openItem({
          id: 'b-skizze', title: 'Skizze der Form', points: 2, question: 'Skizziere die geschlossene Sandform mit Kern im Schnitt und benenne ihre wichtigsten Teile.',
          keys: [
            ['kaesten', 'Oberkasten und Unterkasten, dazwischen die Teilungsebene', HALF],
            ['einguss', 'Einguss, von oben offen, mit Lauf und Anschnitt zum Hohlraum', HALF],
            ['speiser', 'Speiser über dem Gussteil, oben offen', HALF],
            ['kern', 'Kern im Hohlraum, seine Enden liegen in den Kernmarken', HALF],
          ],
          solution: moldNamesId(w, false), note: 'Die Gestalt des Gussteils darf anders sein. Es zählt, dass alles an der richtigen Stelle sitzt.',
          why: ex('Die Schmelze läuft durch den Einguss und den Anschnitt in den Hohlraum. Der Kern hält die Bohrung frei, der Speiser liefert beim Erstarren nach.', 'Einguss, Hohlraum mit Kern, Speiser, geteilt in zwei Kästen.'),
          cards: ['kon-einguss', 'kon-begriffe'],
        }),
      ],
      form: 'skizze',
    }
  const calc = pull(rng, COURSE, 'form-beschriften', 2)
  if (!calc) return null
  const step = stepOf(calc, 'form-beschriften')
  const rows = rng.shuffle(step.match!.rows).slice(0, 4)
  const asked = rows.map((r) => r.answer)
  // Bild nur mit den vier gefragten Nummern
  const names = step.match!.targets
  const items = rowItems({ ...step, match: { rows, targets: names } }, 'b-stelle', HALF, (_, i) => ({ title: `Stelle ${i + 1}`, question: `Wie heißt das Teil an Stelle ${i + 1}?` }), {
    figure: moldNumbersId(WORKPIECES.find((x) => x.id === calc.form.split(':')[2])!, calc.form.split(':')[3] === 'r', asked as Parameters<typeof moldNumbersId>[2]),
    explain: (id) => partExplain(step.explanation.detailed, names.find((t) => t.id === id)!.content),
  })
  return { prompt: 'Das Bild zeigt eine geschlossene Sandform im Schnitt.', items, form: `stellen|${[...asked].sort().slice(0, 2).join('-')}` }
}
// Zeile zur Stelle aus der Erklärung des Beschriftens, ohne deren Nummer
function partExplain(detailed: string, name: string) {
  const line = detailed.split('\n').find((l) => l.includes(`: ${name}. `))!
  const text = line.slice(line.indexOf(': ') + 2)
  return ex(text, text)
}

// ---------------------------------------------------------------- Verfahren wählen

function choicePart(rng: Rng): Part | null {
  const calc = pull(rng, COURSE, 'wahl', 3)
  if (!calc) return null
  const why = calc.task.steps.find((s) => s.id.startsWith('ausschluss-'))
  const choice = why && without(stepOf(calc, 'wahl'), processById(why.id.slice('ausschluss-'.length) as ProcessId).name)
  if (!why || !choice) return null
  return {
    prompt: calc.task.situation!,
    items: [stepItem(choice, { id: 'd-wahl', points: 1 }), stepItem(why, { id: 'd-ausschluss', points: 1 })],
    form: calc.form.split(':').slice(2, 4).join('-'),
  }
}

// ---------------------------------------------------------------- Aufgabe

const points = (items: readonly ExamItem[]) => items.reduce((sum, x) => sum + x.points, 0)
const part = (id: string, p: Part): ExamPart => ({ id, prompt: p.prompt, points: points(p.items), items: p.items })

const attempt = (rng: Rng): ExamTask | null => {
  const w = rng.pick(WORKPIECES)
  const base = { title: 'Gießverfahren', givenLatex: '', note: '' }
  if (rng.chance(0.3)) {
    const all = SAND_STEPS.map((s) => s.n)
    const b = coresLong(rng)
    if (!b) return null
    return {
      ...base,
      intro: 'Zwei Teile: der Ablauf beim Sandguss und die Herstellung der Kerne.',
      parts: [part('a', { prompt: orderPrompt(w, all), items: [pictures(rng, w, all)], form: '' }), part('b', b)],
      form: `kon4|lang|${w.id}|${b.form}`,
    }
  }
  const calc = pull(rng, COURSE, 'sandbilder', 3)
  const why = calc?.task.steps[1]
  if (!why) return null
  // Diese beiden Warum-Fragen sagen, dass Einguss und Speiser oben offen sind: Das gehört zur Lösung der Skizze
  const sketch = !['offen', 'einguss'].includes(why.id.slice(6)) && rng.chance(0.5)
  // Zur Skizze gehören die Bilder der geschlossenen Form nicht dazu, sie wären die Lösung
  const numbers = rng.shuffle(SAND_STEPS.map((s) => s.n).filter((n) => !sketch || n < 10)).slice(0, 6).sort((x, y) => x - y)
  if (TELLS[why.id.slice(6)].every((n) => numbers.includes(n))) return null
  const [b, c, d] = [moldPart(rng, w, sketch), coresShort(rng), choicePart(rng)]
  if (!b || !c || !d) return null
  return {
    ...base,
    intro: 'Vier Teile: Ablauf beim Sandguss, Teile der Form, Kerne und die Wahl des Verfahrens.',
    parts: [part('a', { prompt: orderPrompt(w, numbers), items: [pictures(rng, w, numbers), stepItem(why, { id: 'a-grund', points: 1 })], form: '' }), part('b', b), part('c', c), part('d', d)],
    form: `kon4|kurz|${why.id.slice(6)}|${b.form}|${c.form}|${d.form}`,
  }
}

// Klausuraufgabe 4 zur Nummer seed (gleiche Nummer, gleiche Aufgabe)
export const buildTask4 = examBuilder(4, attempt)
