import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat, ratAdd, ratDiv, ratSub, ratToNumber } from '../../rational.ts'
import { designsId, workplanId } from '../assemblyFigures.ts'
import { BUILDS, BUILD_CASES, BUILD_EXAMPLES, BUILD_MEANS, BUILD_NAME, BUILD_REASON, type BuildId, type BuildState, type ReasonKey } from '../buildCases.ts'
import { countTex, euroTex, moneyNumber, moneyTex, numberTex, pieceTex, withUnit } from '../format.ts'
import { type Design, OPERATIONS, type OperationId, type PlanRow, assemblyCents, pieceCents, operationById, planSeconds } from '../joining.ts'
import { amountStep, complete, showsFocus } from './kostenShared.ts'
import { yearSteps } from './montageFuegen.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'

// Kosten der Montage und Bauweisen (M15 Schritt 3a), Unterthema „Kosten und Bauweisen“:
// - bau-zuordnen: Beispiele und Kennzeichen den drei Bauweisen zuordnen
// - bau-wahl: Welche Bauweise passt, und was kostet sie? Klausurniveau mit geänderter Bedingung
// - montagezeit: Arbeitsplan ausrechnen, größten Posten finden, Änderung bewerten (auch frei)
// - bau-rechnen: Ab welcher Stückzahl lohnt sich ein Teil statt mehrerer? (auch frei)

// ---------------------------------------------------------------- Zuordnen

const buildMix = (is: BuildId, said: BuildId) => (is === 'baukasten' || said === 'baukasten' ? 'kon-mis-mo-baukasten' : 'kon-mis-mo-bauweise')

const zuordnen: KonGenerator = {
  kind: 'bau-zuordnen',
  part: 'bauweisen',
  weights: { 1: 4, 2: 2 },
  errors: ['kon-mis-mo-baukasten', 'kon-mis-mo-bauweise'],
  generate(level, rng, ref, focus) {
    const pool = BUILD_EXAMPLES.filter((e) => level === 2 || !e.trait)
    const first = BUILDS.map((b) => rng.pick(pool.filter((e) => e.build === b)))
    const rest = rng.shuffle(pool.filter((e) => !first.includes(e))).slice(0, level === 1 ? 1 : 2)
    const items = rng.shuffle([...first, ...rest])
    const step: GuidedStep = {
      id: 'bau-zuordnen',
      title: 'Bauweise erkennen',
      question: level === 1 ? 'Zu welcher Bauweise gehört jedes Beispiel?' : 'Zu welcher Bauweise gehört jede Aussage?',
      choices: [],
      match: {
        rows: items.map((e) => ({
          id: e.id,
          content: e.text,
          answer: e.build,
          traps: BUILDS.filter((b) => b !== e.build).map((b) => rowTrap(b, buildMix(e.build, b), buildMix(e.build, b) === 'kon-mis-mo-baukasten' ? ex('Prüfe: Geht es um viele verschiedene Ausführungen, oder um ein einzelnes Bauteil?', 'Viele Ausführungen oder ein einzelnes Bauteil?') : undefined)),
        })),
        targets: BUILDS.map((b) => ({ id: b, content: BUILD_NAME[b] })),
      },
      hint: 'Frag bei jedem: Sind es weniger Teile geworden, mehr Teile oder viele Ausführungen aus denselben Teilen?',
      explanation: { detailed: BUILDS.map((b) => `${BUILD_NAME[b]}: ${BUILD_MEANS[b]}`).join('\n'), short: 'Integral: zusammenfassen. Differential: zerlegen. Baukasten: kombinieren.' },
      cards: ['kon-bauweisen'],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: {
        ref,
        instruction: 'Integral, differential oder Baukasten?',
        steps: [step],
        cards: ['kon-bauweisen'],
        resultQuestion: 'Die Bauweisen:',
        resultText: items.map((e) => `${e.text}: ${BUILD_NAME[e.build]}`).join('\n'),
        resultFigure: 'kon-bauweisen',
      },
      form: `bau-zuordnen:${level}:${items.map((e) => e.id).sort().join('+')}`,
      substance: `bau-${items[0].id}`,
    }
  },
}

// ---------------------------------------------------------------- Welche Bauweise passt?

const buildOf = (key: ReasonKey): BuildId => (key.startsWith('integral') ? 'integral' : key === 'baukasten' ? 'baukasten' : 'differential')
const REASON_MIS: Readonly<Record<ReasonKey, string>> = {
  'integral-menge': 'kon-mis-mo-integral-immer', 'diff-menge': 'kon-mis-mo-integral-immer', 'diff-stoff': 'kon-mis-mo-werkstoff', baukasten: 'kon-mis-mo-baukasten', 'integral-immer': 'kon-mis-mo-integral-immer', 'diff-montage': 'kon-mis-mo-teile-egal', 'integral-stoff': 'kon-mis-mo-werkstoff',
}
// welche falschen Begründungen je richtiger zur Wahl stehen; nur solche, die im Fall klar nicht zutreffen
const REASON_POOL: Partial<Readonly<Record<ReasonKey, readonly ReasonKey[]>>> = {
  'integral-menge': ['diff-montage', 'baukasten', 'integral-stoff', 'diff-stoff', 'diff-menge'],
  'diff-menge': ['integral-menge', 'integral-immer', 'baukasten', 'diff-montage'],
  'diff-stoff': ['integral-stoff', 'integral-menge', 'baukasten', 'diff-montage', 'diff-menge'],
  baukasten: ['integral-immer', 'diff-montage', 'integral-stoff', 'integral-menge'],
}
function reasonWhy(right: ReasonKey, chosen: ReasonKey) {
  if (chosen === 'integral-menge') {
    if (right === 'diff-stoff') return ex('Groß genug ist die Menge. Aber ein Stück aus einem Guss ist überall aus demselben Stoff. Genügt das hier?', 'Genügt hier überall derselbe Stoff?')
    if (right === 'baukasten') return ex('Wie viele Stücke kommen auf eine einzelne Ausführung? Für jede bräuchte man ein eigenes Werkzeug.', 'Für jede Ausführung bräuchte man ein eigenes Werkzeug.')
    return ex('Lies die Stückzahl noch einmal. Auf wie viele Stücke würde sich das Werkzeug verteilen?', 'Auf wie viele Stücke würde sich das Werkzeug verteilen?')
  }
  if (chosen === 'diff-menge') return ex('Lies die Stückzahl noch einmal: Sind das wenige Stücke?', 'Sind das wenige Stücke?')
  if (chosen === 'diff-stoff') return ex('Wie viele verschiedene Werkstoffe werden hier überhaupt verlangt?', 'Wie viele Werkstoffe werden hier verlangt?')
  if (chosen === 'baukasten') return ex('Zähl die verschiedenen Ausführungen, die hier verlangt sind.', 'Wie viele verschiedene Ausführungen sind verlangt?')
  if (chosen === 'diff-montage') return ex('Jedes weitere Teil muss jemand greifen und befestigen. Wird die Montage dadurch kürzer?', 'Wird die Montage durch mehr Teile kürzer?')
  return undefined
}
function buildStep(rng: Rng, state: BuildState, id: string, question: string, focus?: string): GuidedStep {
  return {
    id,
    title: 'Bauweise wählen',
    question,
    choices: konChoices(
      rng,
      { content: BUILD_REASON[state.right] },
      rng.shuffle(REASON_POOL[state.right]!).map((key): KonWrong => {
        const why = reasonWhy(state.right, key)
        return { content: BUILD_REASON[key], mis: REASON_MIS[key], ...(why ? { why } : {}) }
      }),
      focus,
    ),
    hint: 'Drei Fragen: Wie viele gleiche Stücke? Wie viele Werkstoffe? Wie viele Ausführungen?',
    explanation: state.why,
    cards: ['kon-bauweisen'],
  }
}
const PRICE: Readonly<Record<BuildId, string>> = {
  integral: 'Ein teures Werkzeug, und Änderungen sind danach schwierig',
  differential: 'Mehr Fügestellen und dadurch mehr Arbeit bei der Montage',
  baukasten: 'Alle Grundteile müssen zueinander passen, das bindet die Konstruktion',
}
const PRICE_MIS: Readonly<Record<BuildId, string>> = { integral: 'kon-mis-mo-bauweise', differential: 'kon-mis-mo-bauweise', baukasten: 'kon-mis-mo-baukasten' }
const buildPrice = (rng: Rng, build: BuildId, focus?: string): GuidedStep => ({
  id: 'bau-preis',
  title: 'Preis der Bauweise',
  question: `Welchen Nachteil nimmst du ${build === 'baukasten' ? 'beim Baukasten' : `bei der ${BUILD_NAME[build]}`} in Kauf?`,
  choices: konChoices(
    rng,
    { content: PRICE[build] },
    [
      ...rng.shuffle(BUILDS.filter((b) => b !== build)).map((b): KonWrong => ({ content: PRICE[b], mis: PRICE_MIS[b], why: ex('Das ist der Nachteil einer anderen Bauweise. Überleg, was hier zusammengefasst, zerlegt oder kombiniert wird.', 'Das gehört zu einer anderen Bauweise.') })),
      { content: 'Keinen, sonst würde man diese Bauweise nicht wählen', mis: 'kon-mis-mo-ohne-preis', why: ex('Auch die beste Wahl kostet an anderer Stelle etwas. Überleg, was hier aufwendiger wird.', 'Auch die beste Wahl kostet an anderer Stelle etwas.') },
    ],
    focus,
  ),
  hint: 'Was wird aufwendiger: das Werkzeug, die Montage oder das Abstimmen der Teile?',
  explanation: ex(`${BUILD_NAME[build]}: ${BUILD_MEANS[build]} Der Preis dafür: ${PRICE[build].charAt(0).toLowerCase()}${PRICE[build].slice(1)}.`, `${PRICE[build]}.`),
  cards: ['kon-bauweisen'],
})

const wahl: KonGenerator = {
  kind: 'bau-wahl',
  part: 'bauweisen',
  weights: { 2: 2, 3: 2 },
  errors: ['kon-mis-mo-integral-immer', 'kon-mis-mo-werkstoff', 'kon-mis-mo-baukasten', 'kon-mis-mo-teile-egal', 'kon-mis-mo-bauweise', 'kon-mis-mo-ohne-preis'],
  generate(level, rng, ref, focus) {
    const c = rng.pick(BUILD_CASES)
    // Vertiefung: mal der Ausgangsfall, mal der geänderte; Klausurniveau: beide nacheinander
    const twisted = level === 2 && rng.chance(0.5)
    const state = twisted ? c.twist : c.first
    const steps =
      level === 2
        ? [buildStep(rng, state, 'bau-wahl', 'Welche Bauweise passt, und warum?', focus), buildPrice(rng, buildOf(state.right), focus)]
        : [
            buildStep(rng, c.first, 'bau-wahl', 'Welche Bauweise passt, und warum?', focus),
            buildStep(rng, c.twist, 'bau-aenderung', `Jetzt ändert sich etwas. ${c.twist.text} Welche Bauweise passt dafür?`, focus),
            buildPrice(rng, buildOf(c.twist.right), focus),
          ]
    if (!showsFocus(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: `Bauweise gesucht: ${c.name}`,
        situation: `${c.name}: ${state.text}`,
        steps,
        cards: ['kon-bauweisen'],
        resultQuestion: 'Die passende Bauweise:',
        resultText: level === 2 ? `${BUILD_REASON[state.right]}.` : `Zuerst: ${BUILD_REASON[c.first.right]}.\nNach der Änderung: ${BUILD_REASON[c.twist.right]}.`,
      },
      form: `bau-wahl:${level}:${c.id}${twisted ? ':anders' : ''}`,
      substance: `bau-${c.id}`,
    }
  },
}

// ---------------------------------------------------------------- Montagezeit aus dem Arbeitsplan

export const DEVICES = ['Pumpe', 'Kaffeemaschine', 'Waage', 'Lampe', 'Bohrmaschine', 'Fahrradbremse', 'Steuerkasten', 'Türschloss'] as const
export const PER_YEAR = [6000, 9000, 12_000, 18_000, 24_000, 30_000]
export const WAGES = [36, 40, 45, 48, 54]

// geänderte Konstruktion: Ein Vorgang entfällt ganz
export const REMOVED: Partial<Readonly<Record<OperationId, string>>> = {
  schluessel: 'Alle Schrauben bekommen dieselbe Größe, das Wechseln des Werkzeugs entfällt.',
  messen: 'Die Teile sitzen künftig von selbst am richtigen Platz, das Messen entfällt.',
  anreissen: 'Zwei Anschläge am Gehäuse legen die Lage fest, das Anreißen entfällt.',
  wenden: 'Alle Teile lassen sich künftig von oben fügen, das Wenden entfällt.',
  schrauben: 'Die Teile rasten künftig ineinander ein, das Schrauben entfällt.',
}

export function pickPlan(rng: Rng, size: number, needed: readonly OperationId[]): PlanRow[] {
  const must = needed.map((id) => operationById(id)!)
  const others = rng.shuffle(OPERATIONS.filter((o) => !must.includes(o) && !(o.side && must.filter((m) => m.side).length >= 2))).slice(0, size - must.length)
  const chosen = OPERATIONS.filter((o) => must.includes(o) || others.includes(o))
  return chosen.map((operation) => ({ operation, count: rng.pick(operation.counts), seconds: rng.pick(operation.seconds) }))
}
export const rowTotal = (r: PlanRow) => r.count * r.seconds

// Montagezeit aus dem Arbeitsplan
export function planTimeOf(rng: Rng, rows: readonly PlanRow[], focus?: string): GuidedStep | null {
  const total = planSeconds(rows)
  const terms = rows.map((r) => `${r.count} \\cdot ${r.seconds}`).join(' + ')
  const once = rows.reduce((s, r) => s + r.seconds, 0)
  const main = planSeconds(rows.filter((r) => !r.operation.side))
  const top = [...rows].sort((a, b) => rowTotal(b) - rowTotal(a))[0]
  const partial = total - rowTotal(top) + top.seconds
  return amountStep(
    rng,
    {
      id: 'montagezeit',
      title: 'Montagezeit',
      question: 'Wie lange dauert die Montage eines Geräts?',
      correct: rat(total),
      unit: 's',
      wrongs: [
        { rule: 'kon-montage-anzahl', value: rat(once) },
        { rule: 'kon-montage-neben', value: rat(main) },
        { rule: 'kon-montage-anzahl', value: rat(partial), why: ex(`Fast: Eine Zeile hast du nur einmal gezählt. Vergleiche die Anzahl in jeder Zeile.`, 'Eine Zeile hast du nur einmal gezählt.') },
      ],
      hint: 'Jede Zeile: Anzahl mal Zeit. Danach alle Zeilen zusammenzählen.',
      explanation: ex(`$${terms} = ${total}\\,\\text{s}$. Auch Vorgänge, bei denen kein Teil dazukommt, zählen mit.`, `$${terms} = ${total}\\,\\text{s}$.`),
      cards: ['kon-montagekosten'],
      figure: workplanId(rows),
    },
    focus,
  )
}

// Zeit je Gerät, die eine geänderte Konstruktion spart
export function planSavingOf(rng: Rng, rows: readonly PlanRow[], change: OperationId, focus?: string): GuidedStep | null {
  const total = planSeconds(rows)
  const changed = rows.find((r) => r.operation.id === change)!
  const saved = rowTotal(changed)
  const none = 'Gar keine, denn dadurch fällt kein Teil weg'
  return amountStep(
    rng,
    {
      id: 'ersparnis',
      title: 'Geänderte Konstruktion',
      question: `${REMOVED[change]} Wie viel Zeit spart das je Gerät?`,
      correct: rat(saved),
      unit: 's',
      wrongs: [
        { rule: 'kon-montage-anzahl', value: rat(changed.seconds) },
        { rule: 'kon-fuege-neu', value: rat(total - saved) },
        { rule: 'kon-fuege-neu', value: rat(total), why: ex('Das ist die ganze Montagezeit von vorher. Gefragt ist nur, was wegfällt.', 'Gefragt ist nur, was wegfällt.') },
      ],
      textOnly: changed.operation.side && (focus === 'kon-mis-mo-messen' || rng.chance(0.6)) ? [{ content: none, mis: 'kon-mis-mo-messen' }] : [],
      hint: 'Such die Zeile, die wegfällt, und achte auf ihre Anzahl.',
      explanation: ex(`Die Zeile „${changed.operation.name}“ fällt weg: $${changed.count} \\cdot ${changed.seconds} = ${saved}\\,\\text{s}$. Neu dauert die Montage $${total} - ${saved} = ${total - saved}\\,\\text{s}$.`, `$${changed.count} \\cdot ${changed.seconds} = ${saved}\\,\\text{s}$ fallen weg.`),
      cards: ['kon-montagekosten'],
      figure: workplanId(rows),
    },
    focus,
  )
}

const montagezeit: KonGenerator = {
  kind: 'montagezeit',
  part: 'bauweisen',
  weights: { 1: 5, 2: 4, 3: 3 },
  free: true,
  errors: ['kon-montage-anzahl', 'kon-montage-neben', 'kon-zeit-minuten', 'kon-zeit-stunden', 'kon-fuege-neu', 'kon-mis-mo-messen'],
  generate(level, rng, ref, focus) {
    const change = rng.pick(Object.keys(REMOVED) as OperationId[])
    const side = rng.pick(OPERATIONS.filter((o) => o.side))
    const needed: OperationId[] = level === 1 ? ['schrauben', side.id] : [...new Set<OperationId>([change, 'schrauben', side.id])]
    const rows = pickPlan(rng, level === 1 ? rng.pick([3, 4]) : rng.pick([4, 5]), needed)
    // ein Wechsel, eine Messung allein gäbe keinen Fehler „Anzahl vergessen“
    if (level > 1 && rows.find((r) => r.operation.id === change)!.count < 2) return null
    // Fallen Schrauben weg, fiele vernünftig gedacht auch das Wechseln des Werkzeugs weg
    if (level > 1 && change === 'schrauben' && rows.some((r) => r.operation.id === 'schluessel')) return null
    const total = planSeconds(rows)
    const figure = workplanId(rows)
    const biggest = [...rows].sort((a, b) => rowTotal(b) - rowTotal(a))
    const once = rows.reduce((s, r) => s + r.seconds, 0)
    const main = planSeconds(rows.filter((r) => !r.operation.side))
    const cards = ['kon-montagekosten']
    const sum = planTimeOf(rng, rows, focus)
    const device = rng.pick(DEVICES)
    const situation = `Der Arbeitsplan zeigt die Montage eines Geräts (${device}).`
    const base = { ref, instruction: `Arbeitsplan: ${device}`, cards, resultFigure: figure }
    const ops = rows.map((r) => r.operation.id).join('+')
    if (level === 1) {
      const [first, second] = biggest
      if (rowTotal(first) < rowTotal(second) * 1.15 || rows.length < 4) return null
      const most: GuidedStep = {
        id: 'groesster-posten',
        title: 'Größter Posten',
        question: 'Welcher Vorgang kostet insgesamt am meisten Zeit?',
        choices: konChoices(
          rng,
          { content: first.operation.name },
          rng.shuffle(rows.filter((r) => r !== first)).map((r): KonWrong =>
            r.seconds > first.seconds
              ? { content: r.operation.name, mis: 'kon-montage-anzahl', why: ex('Einmal dauert das länger, aber wie oft kommt es vor? Nimm Anzahl mal Zeit.', 'Nimm Anzahl mal Zeit.') }
              : first.operation.side
                ? { content: r.operation.name, mis: 'kon-mis-mo-messen', why: ex('Vergleiche alle Zeilen, auch die ohne neues Teil. Nimm jeweils Anzahl mal Zeit.', 'Vergleiche auch die Zeilen ohne neues Teil.') }
                : { content: r.operation.name, mis: 'kon-montage-anzahl', why: ex('Rechne für jede Zeile Anzahl mal Zeit und vergleiche dann.', 'Vergleiche Anzahl mal Zeit.') },
          ),
          focus,
        ),
        hint: 'Rechne für jede Zeile Anzahl mal Zeit.',
        explanation: ex(`${biggest.map((r) => `${r.operation.name}: $${r.count} \\cdot ${r.seconds} = ${rowTotal(r)}\\,\\text{s}$`).join('\n')}`, `${first.operation.name}: $${rowTotal(first)}\\,\\text{s}$.`),
        cards,
        figure,
      }
      const steps = [sum, most]
      if (!complete(steps, focus)) return null
      return { task: { ...base, situation, steps, resultQuestion: 'Montagezeit:', resultText: `$${total}\\,\\text{s}$ je Gerät, am meisten für „${first.operation.name}“.` }, form: `montagezeit:1:${ops}:${device}`, substance: `montage-${device}` }
    }
    const changed = rows.find((r) => r.operation.id === change)!
    const saved = rowTotal(changed)
    const saving = planSavingOf(rng, rows, change, focus)
    if (level === 2) {
      const about = (total * 100) % 60 === 0 ? '=' : '\\approx'
      const minutes = amountStep(
        rng,
        {
          id: 'montagezeit-minuten',
          title: 'In Minuten',
          question: 'Wie viele Minuten sind das? Runde auf zwei Stellen nach dem Komma.',
          correct: rat(total, 60),
          unit: 'min',
          wrongs: [
            { rule: 'kon-zeit-minuten', value: rat(total, 100) },
            { rule: 'kon-montage-anzahl', value: rat(once, 60) },
            { rule: 'kon-montage-neben', value: rat(main, 60) },
            { rule: 'kon-zeit-minuten', value: rat(total * 60, 100), why: ex('Eine Minute ist länger als eine Sekunde. Es müssen also weniger Minuten als Sekunden herauskommen, und zwar deutlich.', 'Es müssen deutlich weniger Minuten als Sekunden sein.') },
          ],
          hint: 'Eine Minute hat $60$ Sekunden.',
          explanation: ex(`Geteilt durch $60$: $\\frac{${total}}{60} ${about} ${numberTex(total / 60)}\\,\\text{min}$.`, `$\\frac{${total}}{60} ${about} ${numberTex(total / 60)}\\,\\text{min}$.`),
          cards,
        },
        focus,
      )
      const steps = [sum, minutes, saving]
      if (!complete(steps, focus)) return null
      return { task: { ...base, situation, steps, resultQuestion: 'Montagezeit:', resultText: `Vorher $${total}\\,\\text{s}$, nachher $${total - saved}\\,\\text{s}$ je Gerät.` }, form: `montagezeit:2:${ops}:${change}`, substance: `montage-${device}` }
    }
    const count = rng.pick(PER_YEAR)
    const wage = rng.pick(WAGES)
    const steps = [sum, saving, ...yearSteps(rng, { perDevice: rat(saved), single: rat(changed.seconds), spent: rat(total - saved), count, wage, singleRule: 'kon-montage-anzahl', cards }, focus)]
    if (!complete(steps, focus)) return null
    const money = (saved * count * wage) / 3600
    return {
      task: { ...base, situation: `${situation} Gebaut werden ${countTex(count)} im Jahr.`, steps, resultQuestion: 'Ersparnis im Jahr:', resultText: `${withUnit(saved, 's')} je Gerät, ${moneyTex(money)} im Jahr.` },
      form: `montagezeit:3:${ops}:${change}`,
      substance: `montage-${device}`,
    }
  },
}

// ---------------------------------------------------------------- Ein Teil statt mehrerer: ab welcher Stückzahl?

export const HOUSINGS = [
  { id: 'gehaeuse', name: 'Gehäuse', split: 'aus vier Blechteilen verschraubt', whole: 'als ein Spritzgussteil' },
  { id: 'traeger', name: 'Träger', split: 'aus fünf Blechen geschweißt', whole: 'als ein Gussteil' },
  { id: 'rahmen', name: 'Rahmen', split: 'aus sechs Profilen verschraubt', whole: 'als ein Gussteil' },
  { id: 'klappe', name: 'Klappe', split: 'aus Klappe, Stift und zwei Lagern montiert', whole: 'als ein Kunststoffteil mit dünnem Steg' },
  { id: 'luefter', name: 'Lüfterrad', split: 'aus Nabe und acht Flügeln gesteckt', whole: 'als ein Spritzgussteil' },
  { id: 'wanne', name: 'Ölwanne', split: 'aus Blechen und Stutzen geschweißt', whole: 'als ein Gussteil' },
] as const
const centsTex = (c: Rational) => pieceTex(ratDiv(c, rat(100)))
const centsNumber = (c: Rational) => moneyNumber(ratDiv(c, rat(100)), 2)

// Beide Bauweisen mit Lohn und Bild; whole mit dem Preis des Werkzeugs
export type BuildPlan = { readonly split: Design; readonly whole: Design; readonly wage: number; readonly figure: string }

// Kosten der Montage je Stück
export function mountStepOf(rng: Rng, { split, wage, figure }: BuildPlan, focus?: string): GuidedStep | null {
  const { seconds } = split
  const mountA = assemblyCents(split, wage)
  return amountStep(
    rng,
    {
      id: 'montagekosten',
      title: 'Montagekosten',
      question: 'Was kostet die Montage je Stück, wenn das Bauteil aus mehreren Teilen besteht?',
      correct: ratDiv(mountA, rat(100)),
      unit: 'stueck',
      wrongs: [
        { rule: 'kon-zeit-stunden', value: rat(seconds * wage, 60) },
        { rule: 'kon-zeit-minuten', value: rat(seconds * wage, 6000), why: ex('Beim Umrechnen hat eine Einheit bei dir $100$ Teile. Eine Minute hat $60$ Sekunden, eine Stunde $60$ Minuten.', 'Eine Stunde hat $60$ Minuten, nicht $100$.') },
        { rule: 'kon-fuege-mal', value: rat(wage, seconds), why: ex('Zeit und Preis der Stunde gehören malgenommen: Doppelte Zeit kostet doppelt so viel.', 'Doppelte Zeit kostet doppelt so viel.') },
        { rule: 'kon-bau-ohne-montage', value: rat(split.parts, 100), why: ex('Das sind die Kosten der Teile. Gefragt ist, was das Zusammensetzen kostet.', 'Das sind die Kosten der Teile.') },
      ],
      hint: 'Erst die Sekunden in Stunden umrechnen: Eine Stunde hat $3600$ Sekunden.',
      explanation: ex(`$\\frac{${seconds}}{3600}\\,\\text{h}$ zu je ${euroTex(wage)}: $\\frac{${seconds} \\cdot ${wage}}{3600} = ${centsNumber(mountA)}$\u00a0€ je Stück.`, `$\\frac{${seconds} \\cdot ${wage}}{3600} = ${centsNumber(mountA)}$\u00a0€.`),
      cards: ['kon-montagekosten'],
      figure,
    },
    focus,
  )
}

// Ersparnis je Stück ohne das Werkzeug; mountA in Cent darf das eigene Ergebnis sein
export function buildSavingOf(rng: Rng, { split, whole, wage, figure }: BuildPlan, mountA: Rational, focus?: string): GuidedStep | null {
  const mountB = assemblyCents(whole, wage)
  const [a, b] = [ratAdd(rat(split.parts), mountA), ratAdd(rat(whole.parts), mountB)]
  const saved = ratSub(a, b)
  const parts = rat(split.parts - whole.parts)
  const mountText = whole.seconds > 0 ? ` Auch das eine Teil muss kurz montiert werden: ${centsTex(mountB)}.` : ''
  return amountStep(
    rng,
    {
      id: 'bau-ersparnis',
      title: 'Ersparnis je Stück',
      question: 'Wie viel weniger kostet jedes Stück, wenn es aus einem einzigen Teil besteht? Rechne ohne das Werkzeug.',
      correct: ratDiv(saved, rat(100)),
      unit: 'stueck',
      wrongs: [
        { rule: 'kon-bau-ohne-montage', value: ratDiv(parts, rat(100)) },
        { rule: 'kon-bau-summe', value: ratDiv(ratAdd(a, b), rat(100)) },
        { rule: 'kon-bau-eine', value: ratDiv(b, rat(100)) },
        { rule: 'kon-bau-eine', value: ratDiv(a, rat(100)) },
      ],
      hint: 'Rechne für beide Bauweisen Teile und Montage zusammen und vergleiche.',
      explanation: ex(`Mehrere Teile: $${centsNumber(rat(split.parts))} + ${centsNumber(mountA)} = ${centsNumber(a)}$\u00a0€. Ein Teil: ${centsTex(b)}.${mountText} Unterschied: $${centsNumber(a)} - ${centsNumber(b)} = ${centsNumber(saved)}$\u00a0€.`, `$${centsNumber(a)} - ${centsNumber(b)} = ${centsNumber(saved)}$\u00a0€.`),
      cards: ['kon-bauweisen-rechnen'],
      figure,
    },
    focus,
  )
}

// Stückzahl, ab der das Werkzeug bezahlt ist; saved in Cent darf das eigene Ergebnis sein
export function buildLimitOf(rng: Rng, { split, whole, wage, figure }: BuildPlan, saved: Rational, focus?: string): GuidedStep | null {
  const [a, b] = [pieceCents(split, wage), pieceCents(whole, wage)]
  const parts = rat(split.parts - whole.parts)
  const { tool } = whole
  const limit = Math.ceil(ratToNumber(ratDiv(rat(100 * tool), saved)))
  return amountStep(
    rng,
    {
      id: 'bau-grenze',
      title: 'Ab welcher Stückzahl?',
      question: 'Bei welcher Stückzahl ist das Werkzeug durch die Ersparnis bezahlt?',
      correct: rat(limit),
      unit: 'stueckzahl',
      wrongs: [
        { rule: 'kon-bau-ohne-montage', value: ratDiv(rat(100 * tool), parts) },
        { rule: 'kon-bau-summe', value: ratDiv(rat(100 * tool), ratAdd(a, b)) },
        { rule: 'kon-bau-eine', value: ratDiv(rat(100 * tool), b) },
        { rule: 'kon-bau-eine', value: ratDiv(rat(100 * tool), a) },
      ],
      round: 1,
      hint: 'Wie oft muss die Ersparnis je Stück anfallen, bis sie so groß ist wie der Preis des Werkzeugs?',
      explanation: ex(`Das Werkzeug kostet ${euroTex(tool)}, jedes Stück spart ${centsTex(saved)}: $\\frac{${numberTex(tool)}}{${centsNumber(saved)}} = ${numberTex(limit, 0)}$ Stück.`, `$\\frac{${numberTex(tool)}}{${centsNumber(saved)}} = ${numberTex(limit, 0)}$ Stück.`),
      cards: ['kon-bauweisen-rechnen'],
      figure,
    },
    focus,
  )
}

// Ein Teil oder mehrere bei count Stück? limit: Stückzahl, ab der das Werkzeug bezahlt ist (auch die eigene), cents: Ersparnis je Stück
export function buildAdviceOf(rng: Rng, spec: { readonly limit: number; readonly count: number; readonly cents: number; readonly tool: number }, focus?: string): GuidedStep {
  const { limit, count, cents, tool } = spec
  const yes = count > limit
  const side = ex(`Vergleiche: Bezahlt ist das Werkzeug bei ${countTex(limit)}, geplant sind ${countTex(count)}.`, `Vergleiche ${countTex(count)} mit ${countTex(limit)}.`)
  const [one, several] = ['Ein Teil: Die Menge bezahlt das Werkzeug', 'Mehrere Teile: Für das Werkzeug ist die Menge zu klein']
  return {
    id: 'bau-entscheidung',
    title: 'Empfehlung',
    question: `Geplant sind insgesamt ${countTex(count)}. Was empfiehlst du?`,
    choices: konChoices(
      rng,
      { content: yes ? one : several },
      [
        { content: yes ? several : one, mis: 'kon-bau-seite', why: side },
        { content: 'Ein Teil: Das ist bei jeder Menge billiger', mis: 'kon-mis-mo-integral-immer' },
        { content: 'Mehrere Teile: Ihre Montage kostet so gut wie nichts', mis: 'kon-mis-mo-teile-egal', why: ex('Sieh in der Tabelle nach, was die Montage je Stück kostet.', 'Sieh in der Tabelle nach, was die Montage kostet.') },
      ],
      focus,
    ),
    hint: 'Liegt die geplante Menge über oder unter der Stückzahl, bei der das Werkzeug bezahlt ist?',
    explanation: ex(`${countTex(count)} sparen zusammen ${euroTex((count * cents) / 100)}. Das Werkzeug kostet ${euroTex(tool)}. ${yes ? 'Ein Teil ist also günstiger.' : 'Mehrere Teile bleiben also günstiger.'}`, `Ersparnis ${euroTex((count * cents) / 100)}, Werkzeug ${euroTex(tool)}.`),
    cards: ['kon-bauweisen-rechnen', 'kon-bauweisen'],
  }
}

const rechnen: KonGenerator = {
  kind: 'bau-rechnen',
  part: 'bauweisen',
  weights: { 2: 4, 3: 5 },
  free: true,
  errors: ['kon-bau-ohne-montage', 'kon-bau-summe', 'kon-bau-eine', 'kon-bau-seite', 'kon-zeit-stunden', 'kon-zeit-minuten', 'kon-fuege-mal', 'kon-mis-mo-integral-immer', 'kon-mis-mo-teile-egal'],
  generate(level, rng, ref, focus) {
    const h = rng.pick(HOUSINGS)
    // Lohn so, dass eine Sekunde ganze oder halbe Cent kostet
    const wage = level === 2 ? 36 : rng.pick([36, 45, 54, 72])
    const seconds = level === 2 ? rng.pick([60, 80, 90, 100, 120, 150, 180]) : rng.pick([80, 100, 120, 160, 200, 240])
    const split: Design = { parts: rng.int(11, 44) * 10, seconds, tool: 0 }
    const whole: Design = { parts: rng.int(6, 30) * 10, seconds: level === 2 ? 0 : rng.pick([0, 0, 20, 40]), tool: 0 }
    const [mountA, mountB] = [assemblyCents(split, wage), assemblyCents(whole, wage)]
    const [a, b] = [ratAdd(rat(split.parts), mountA), ratAdd(rat(whole.parts), mountB)]
    const saved = ratSub(a, b)
    const cents = ratToNumber(saved)
    // Teile allein sind ähnlich teuer oder das eine Teil billiger; die Ersparnis je Stück ist deutlich
    if (cents < 60 || split.parts - whole.parts < 40 || cents % 1 !== 0) return null
    const limit = rng.pick([4000, 5000, 6000, 8000, 10_000, 12_000, 15_000, 20_000])
    const tool = (limit * cents) / 100
    if (tool < 6000 || tool > 90_000 || tool % 50 !== 0) return null
    const priced: Design = { ...whole, tool }
    const figure = designsId(split, priced, wage, level === 2)
    const count = Math.round((limit * (rng.chance(0.5) ? rng.pick([1.5, 2, 3]) : rng.pick([0.25, 0.4, 0.6]))) / 500) * 500
    if (Math.abs(count / limit - 1) < 0.2 || count < 500) return null
    const yes = count > limit
    const plan: BuildPlan = { split, whole: priced, wage, figure }
    const mount =
      level === 3
        ? mountStepOf(rng, plan, focus)
        : null
    const saving = buildSavingOf(rng, plan, mountA, focus)
    const limitStep = buildLimitOf(rng, plan, saved, focus)
    const decide = buildAdviceOf(rng, { limit, count, cents, tool }, focus)
    const steps = [...(level === 3 ? [mount] : []), saving, limitStep, decide]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: `${h.name}: ein Teil oder mehrere?`,
        situation: `Bauteil: ${h.name}. Bisher wird es ${h.split}. Es ginge auch ${h.whole}. Dafür braucht man einmalig ein teures Werkzeug.`,
        steps,
        cards: ['kon-bauweisen-rechnen'],
        resultQuestion: 'Ein Teil lohnt sich ab:',
        resultText: `${countTex(limit)}. Geplant sind ${countTex(count)}, also ${yes ? 'ein Teil' : 'mehrere Teile'}.`,
        resultFigure: figure,
      },
      form: `bau-rechnen:${level}:${h.id}:${yes ? 'ein' : 'mehrere'}:${wage}:${whole.seconds > 0 ? 'm' : '0'}:${limit}`,
      substance: `rechnen-${h.id}`,
    }
  },
}

export const MONTAGE_BAU_GENERATORS: readonly KonGenerator[] = [zuordnen, wahl, montagezeit, rechnen]
