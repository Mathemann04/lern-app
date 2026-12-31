import type { ExamItem, ExamPart, ExamTask } from '../../exam/types.ts'
import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { DEFECTS, type DefectId, SHRINK_PHASES } from '../castDefects.ts'
import { METAL_PROPERTIES, type MetalId, PROPERTY_KIND, type PropertyKind, castMetal } from '../castMetals.ts'
import { helpStep } from '../generators/giessbarkeit.ts'
import { ex, rowTrap } from '../generators/shared.ts'
import { KIND_WHY } from '../generators/werkstoff.ts'
import { type OpenSpec, examBuilder, openItem, pull, rowItems, stepItem, stepOf, weighted, without } from './shared.ts'

// Klausuraufgabe 3 „Gusswerkstoffe und Gießbarkeit“ (M15 Schritt 4), 7 Punkte, wie Nr. 3 der Musterprüfung aufgeteilt:
// a) Eigenschaften (3): die zwei Gruppen nennen, Angaben einteilen, Werkstoff wählen oder Gefüge am Bild erkennen
// b) Speisung und Gussfehler (4): erklären mit Maßnahmen, Lunker im Bild, Gussfehler aufklären oder die Phasen der Schwindung
// Beide Teile stehen auf einem Blatt: Was b) sagt, darf a) nicht beantworten und umgekehrt (AVOID, a-gruppen nur neben dem Bild)

export const TASK3_POINTS = 7
const COURSE = 'kon-gusswerkstoffe'

type Part = { readonly items: readonly ExamItem[]; readonly prompt: string; readonly form: string }

// ---------------------------------------------------------------- a) Eigenschaften

const namesOf = (kind: PropertyKind) => METAL_PROPERTIES.filter((p) => p.kind === kind).map((p) => p.name.replace(/^Geringes/, 'geringes')).join(', ')
const EXAMPLES = `Gebrauch, zum Beispiel: ${namesOf('gebrauch')}.\nGießen, zum Beispiel: ${namesOf('giessen')}.`
const GROUPS_WHY = ex('Ein Gussteil muss später seine Aufgabe erfüllen. Vorher muss sich sein Werkstoff überhaupt gut gießen lassen. Beides prüft man bei der Wahl.', 'Eine Gruppe zählt beim Benutzen, die andere beim Gießen.')
const HALF = 0.5

const groupsItem = (): ExamItem =>
  openItem({
    id: 'a-gruppen', title: 'Zwei Gruppen', points: 3, question: 'Nenne die beiden Gruppen von Eigenschaften, nach denen man einen Gusswerkstoff wählt, und zu jeder Gruppe zwei Beispiele.',
    keys: [
      ['gebrauch', 'Gebrauchseigenschaften: Sie zählen, wenn das fertige Teil benutzt wird', HALF],
      ['gebrauch-1', 'Ein Beispiel für eine Gebrauchseigenschaft', HALF],
      ['gebrauch-2', 'Ein zweites Beispiel für eine Gebrauchseigenschaft', HALF],
      ['giessen', 'Gießeigenschaften: Sie zählen, solange das Metall in die Form läuft und erstarrt', HALF],
      ['giessen-1', 'Ein Beispiel für eine Gießeigenschaft', HALF],
      ['giessen-2', 'Ein zweites Beispiel für eine Gießeigenschaft', HALF],
    ],
    note: EXAMPLES, why: GROUPS_WHY, cards: ['kon-gusseigenschaften'],
  })

const pairItem = (): ExamItem =>
  openItem({
    id: 'a-paar', title: 'Zwei Gruppen', points: 1, question: 'Nenne zwei Eigenschaften eines Gusswerkstoffs, die in dieser Aufgabe noch nicht vorkommen: eine, die beim Gießen zählt, und eine, die erst beim fertigen Teil zählt.',
    keys: [
      ['giessen', 'Eine Gießeigenschaft', HALF],
      ['gebrauch', 'Eine Gebrauchseigenschaft', HALF],
    ],
    note: EXAMPLES, why: GROUPS_WHY, cards: ['kon-gusseigenschaften'],
  })

function sortPart(rng: Rng, avoid: readonly string[]): Part {
  const heavy = rng.pick(['gebrauch', 'giessen'] as const)
  const count: Readonly<Record<PropertyKind, number>> = { gebrauch: heavy === 'gebrauch' ? 3 : 2, giessen: heavy === 'giessen' ? 3 : 2, keins: 1 }
  const kinds = Object.keys(count) as PropertyKind[]
  const shown = rng.shuffle(kinds.flatMap((k) => rng.shuffle(METAL_PROPERTIES.filter((p) => p.kind === k && !avoid.includes(p.id))).slice(0, count[k])))
  const step: GuidedStep = {
    id: 'eigenschaft', title: 'Eigenschaft', question: '', choices: [], hint: '', cards: ['kon-gusseigenschaften'], explanation: ex('', ''),
    match: {
      rows: shown.map((p) => ({ id: p.id, content: p.told, answer: p.kind, traps: kinds.filter((k) => k !== p.kind).map((k) => rowTrap(k, 'kon-mis-gw-eigenschaft', KIND_WHY[k])) })),
      targets: kinds.map((k) => ({ id: k, content: PROPERTY_KIND[k] })),
    },
  }
  return {
    prompt: 'Einen Gusswerkstoff wählt man nach zwei Gruppen von Eigenschaften. Ordne sechs Angaben ein: Gebrauchseigenschaft, Gießeigenschaft oder keins von beiden?',
    items: rowItems(step, 'a-angabe', HALF, (row, i) => ({ title: `Angabe ${i + 1}`, question: `${row}.` }), {
      explain: (_, id) => {
        const p = METAL_PROPERTIES.find((x) => x.id === id)!
        return ex(`${p.name}: ${p.why}`, p.why)
      },
    }),
    form: `einteilen|${shown.map((p) => p.id).sort().slice(0, 2).join('-')}`,
  }
}

function propertyPart(rng: Rng, besides: FeedKind, avoid: readonly string[]): Part | null {
  // Schwindung, Speisung oder Gasporen in b) wären schon Beispiele für a)
  const kind = weighted(rng, { gruppen: besides === 'lunker' ? 6 : 0, einteilen: 4, wahl: 5, graphit: 4 })
  if (kind === 'gruppen') return { prompt: 'Ein Gussteil soll gefertigt werden, der Werkstoff ist noch offen.', items: [groupsItem()], form: 'gruppen' }
  if (kind === 'einteilen') return sortPart(rng, avoid)
  if (kind === 'wahl') {
    const calc = pull(rng, COURSE, 'werkstoff-wahl', 3)
    if (!calc) return null
    const second = calc.task.steps[1]
    const first = without(calc.task.steps[0], castMetal(second.id.replace('warum-nicht-', '') as MetalId).name)
    if (!first) return null
    return {
      prompt: calc.task.situation!,
      items: [stepItem(first, { id: 'a-werkstoff', points: 1 }), stepItem(second, { id: 'a-ausschluss', points: 1 }), pairItem()],
      form: `wahl|${calc.form.split(':')[2]}`,
    }
  }
  const calc = pull(rng, COURSE, 'graphit', 2)
  if (!calc) return null
  return {
    prompt: 'Den Gusswerkstoff erkennt man unter dem Mikroskop am Graphit.',
    items: [stepItem(stepOf(calc, 'gefuege-waehlen'), { id: 'a-gefuege', points: 1 }), stepItem(stepOf(calc, 'folge'), { id: 'a-folge', points: 1 }), pairItem()],
    form: `graphit|${calc.form.split(':').slice(2, 3).join('-')}`,
  }
}

// ---------------------------------------------------------------- b) Speisung und Gussfehler

const FEED = ['kon-speisung']
const RISER = 'Einen Speiser auf die dicke Stelle setzen, der dicker ist als sie'
const HOLLOW = 'Materialanhäufungen vermeiden oder aussparen, sodass alle Wände ähnlich dick sind'
const TOWARDS = 'Die Wände zum Speiser hin allmählich dicker werden lassen'
const FEED_WHY = ex('Beim Erstarren braucht fast jedes Metall weniger Platz. Solange Schmelze nachfließt, füllt sie den Raum. Eine dicke Stelle wird zuletzt fest: Ist ringsum schon alles erstarrt, kommt nichts mehr an, und ein Hohlraum bleibt.', 'Wer zuletzt fest wird, braucht Nachschub, sonst entsteht ein Lunker.')

const CHILL = 'ein Kühleisen an der dicken Stelle, es lässt sie schneller fest werden'
const twoMeasures = (dependsOn: readonly string[]): ExamItem =>
  openItem({
    id: 'b-massnahmen', title: 'Zwei Maßnahmen', points: 2, question: 'Nenne zwei Maßnahmen, damit das Gussteil an einer dicken Stelle dicht bleibt.',
    keys: [
      ['speiser', RISER, 1],
      ['anhaeufung', HOLLOW, 1],
      ['richtung', TOWARDS, 1],
      ['kuehlen', `Auch richtig: ${CHILL}`, 1],
    ],
    note: 'Zwei davon genügen.', why: ex('Entweder bekommt die dicke Stelle Nachschub, bis sie fest ist, oder es gibt sie gar nicht erst.', 'Nachschub sichern oder die dicke Stelle vermeiden.'), cards: FEED, dependsOn,
  })
const bothSides = (dependsOn: readonly string[] = []): ExamItem =>
  openItem({
    id: 'b-massnahmen', title: 'Zwei Maßnahmen', points: 2, question: 'Nenne zwei Maßnahmen gegen Lunker: eine in der Gießerei und eine schon beim Konstruieren.',
    keys: [
      ['giesserei', `Gießerei: ${RISER}; auch richtig: ${CHILL}`, 1],
      ['konstruktion', `Konstruktion: ${HOLLOW}; oder ${TOWARDS.charAt(0).toLowerCase()}${TOWARDS.slice(1)}`, 1],
    ],
    why: ex('Die Gießerei sorgt für Nachschub, bis die dicke Stelle fest ist. Beim Konstruieren sorgt man dafür, dass es solche Stellen nicht gibt oder dass der Weg zum Speiser offen bleibt.', 'Die Gießerei sichert den Nachschub, die Konstruktion vermeidet dicke Stellen.'), cards: FEED, dependsOn,
  })

const TERMS: Readonly<Record<'begriff' | 'dick', Omit<OpenSpec, 'id' | 'points'>>> = {
  begriff: {
    title: 'Speisung', question: 'Was heißt Speisung beim Erstarren eines Gussteils? Was passiert, wenn sie zu früh abreißt, und wo im Teil?',
    keys: [
      ['nachfluss', 'Beim Erstarren braucht das Metall weniger Platz, darum muss Schmelze nachfließen', 1],
      ['lunker', 'Ohne Nachschub bleibt ein Hohlraum, der Lunker', HALF],
      ['ort', 'Er sitzt dort, wo das Teil zuletzt fest wird, also an einer dicken Stelle', HALF],
    ],
    why: FEED_WHY, cards: FEED,
  },
  dick: {
    title: 'Dicke Stellen', question: 'Warum ist eine dicke Stelle in einem Gussteil gefährlich, wenn ringsum nur dünne Wände liegen?',
    keys: [
      ['zuletzt', 'Die dicke Stelle wird zuletzt fest, die dünnen Wände sind dann schon erstarrt', 1],
      ['nachfluss', 'Beim Erstarren braucht das Metall weniger Platz, es fließt aber keine Schmelze mehr nach', HALF],
      ['lunker', 'Es bleibt ein Hohlraum, der Lunker', HALF],
    ],
    why: FEED_WHY, cards: FEED,
  },
}

type FeedKind = 'offen' | 'lunker' | 'fehler' | 'phasen'
// Angaben aus a), die hier etwas verrieten: das Schrumpfen und Nachfließen, bei einem Gussfehler das, was ihn auslöst
const FEEDING = ['speisen', 'schwinden']
const AVOID: Readonly<Record<DefectId, readonly string[]>> = { lunker: FEEDING, gas: ['gas'], kaltlauf: ['fliessen', 'fuellen'], warmriss: ['warmriss', 'schwinden'], einschluss: [] }

function feedingPart(rng: Rng, kind: FeedKind): (Part & { readonly avoid: readonly string[] }) | null {
  if (kind === 'offen') {
    const term = rng.pick(['begriff', 'dick'] as const)
    const both = term === 'dick' || rng.chance(0.5)
    // Die Maßnahmen nennen Lunker und dicke Stellen, danach fragt schon die erste Frage
    const after = ['b-speisung']
    return { prompt: 'Ein Gussteil kühlt in der Sandform ab und wird fest.', items: [openItem({ ...TERMS[term], id: after[0], points: 2 }), both ? bothSides(after) : twoMeasures(after)], form: `offen|${term}|${both}`, avoid: FEEDING }
  }
  if (kind === 'lunker') {
    const calc = pull(rng, COURSE, 'lunker', 3)
    if (!calc) return null
    const step = stepOf(calc, 'lunker-ort')
    const tight = calc.task.steps.some((s) => s.id === 'warum-gut')
    return {
      prompt: `${calc.task.instruction}. Die Nummern stehen für Stellen im Teil und, ganz oben, für jeden Speiser.`,
      items: [
        stepItem(step, { id: 'b-lunker', points: 1, figure: step.figure, question: 'Wo im Gussteil entsteht ein Lunker? Bleibt es dicht, wähle die Nummer eines Speisers.' }),
        openItem({
          id: 'b-grund', title: 'Begründung', points: 1, question: 'Begründe deine Wahl mit der Reihenfolge, in der die Stellen fest werden.',
          keys: tight
            ? [
                ['reihe', 'Dünne Stellen werden zuerst fest, dann die dicken, der Speiser zuletzt', HALF],
                ['weg', 'So kommt überall Schmelze nach, bis alles fest ist, der Hohlraum bleibt im Speiser', HALF],
              ]
            : [
                ['reihe', 'Diese Stelle ist dicker als ihre Nachbarn und wird nach ihnen fest', HALF],
                ['weg', 'Dann kommt aus keinem Speiser mehr Schmelze an', HALF],
              ],
          why: step.explanation, cards: FEED,
        }),
        bothSides(),
      ],
      form: `lunker|${calc.form.split(':').slice(2, 4).join('-')}`,
      avoid: FEEDING,
    }
  }
  if (kind === 'fehler') {
    const calc = pull(rng, COURSE, 'fehlerfall', 3)
    if (!calc) return null
    const make = stepOf(calc, 'fertigung').choices.find((c) => c.correct)!.content
    const defect = DEFECTS.find((d) => d.make === make)!
    const steps = [stepOf(calc, 'fehler-name'), stepOf(calc, 'ursache'), helpStep(rng, defect, 'make', undefined, true), helpStep(rng, defect, 'design', undefined, true)]
    return {
      prompt: calc.task.situation!,
      items: steps.map((step) => stepItem(step, { id: `b-${step.id}`, points: 1 })),
      form: `fehler|${calc.form.split(':').slice(2, 4).join('-')}`,
      avoid: AVOID[defect.id],
    }
  }
  const calc = pull(rng, COURSE, 'zuletzt', 1)
  if (!calc) return null
  const step = stepOf(calc, 'zuletzt')
  const [melt, freezing, solid] = SHRINK_PHASES
  return {
    prompt: `Ein Gussteil kühlt vom Gießen bis auf Raumtemperatur ab. Das Bild zeigt ein Beispiel (${calc.task.instruction.replace('Gussteil im Schnitt: ', '')}) im Schnitt.`,
    items: [
      stepItem(step, { id: 'b-erstarren', points: 1, title: 'Erstarren', figure: step.figure }),
      openItem({
        id: 'b-phasen', title: 'Schwindung', points: 3, question: 'Beim Abkühlen schrumpft das Metall in drei Phasen. Nenne sie der Reihe nach und sage zu jeder, was das Schrumpfen ausgleicht.',
        keys: [
          ['fluessig', `${melt.name}: Aus Einguss und Speiser läuft Schmelze nach`, 1],
          ['erstarren', `${freezing.name}: Nur der Speiser füllt noch nach, sonst entsteht ein Lunker`, 1],
          ['fest', `${solid.name}: Das Modell ist um das Schwindmaß größer`, 1],
        ],
        why: ex([melt, freezing, solid].map((p) => `${p.name}: ${p.why}`).join('\n'), 'Schmelze, Erstarren, festes Teil: Zuerst läuft Schmelze nach, am Ende hilft nur das größere Modell.'),
        cards: ['kon-schwindung'],
      }),
    ],
    form: `phasen|${calc.form.split(':').slice(2).join('-')}`,
    avoid: FEEDING,
  }
}

const attempt = (rng: Rng): ExamTask | null => {
  const kind = weighted<FeedKind>(rng, { offen: 3, lunker: 5, fehler: 5, phasen: 4 })
  const b = feedingPart(rng, kind)
  const a = b && propertyPart(rng, kind, b.avoid)
  if (!a || !b) return null
  const part = (id: string, points: number, p: Part): ExamPart => ({ id, prompt: p.prompt, points, items: p.items })
  return {
    title: 'Gusswerkstoffe und Gießbarkeit',
    intro: 'Zwei Teile: Eigenschaften der Gusswerkstoffe und das Erstarren in der Form.',
    givenLatex: '',
    note: '',
    parts: [part('a', 3, a), part('b', 4, b)],
    form: `kon3|${a.form}|${b.form}`,
  }
}

// Klausuraufgabe 3 zur Nummer seed (gleiche Nummer, gleiche Aufgabe)
export const buildTask3 = examBuilder(3, attempt)
