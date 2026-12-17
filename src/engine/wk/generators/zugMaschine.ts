import type { Choice, GuidedStep, MatchRow } from '../../guided/types.ts'
import { stepShowsError } from '../../guided/match.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { wkErrorRule } from '../errorRules.ts'
import { machineFigureId, numberedMachineId } from '../figures.ts'
import { MACHINE_CLAUSES, MACHINE_JOBS, MACHINE_NAMES, MACHINE_PARTS, type MachinePart, numberOrder } from '../machine.ts'
import { type WkCalc, type WkGenerator, type WrongValue, wkChoices } from './shared.ts'

// „Maschine und Ablauf“ im Thema „Zugversuch“ (M5 Schritt 4a-2c; docs/WERKSTOFFKUNDE.md Kapitel 2 Teil 1: Teile der Zugprüfmaschine
// ihrer Aufgabe zuordnen). Bild „wk-zpm“ aus machine.ts. Den Ablauf ordnen die Wissensfragen (bank/zug2.ts, Art „order“).
// - beschriften (alle Stufen; MatchRow.spot wie beim Zustandsdiagramm): Grundlagen vier Teile, darunter ein Paar, das man leicht
//   verwechselt; Vertiefung sechs mit zwei solchen Paaren; Klausurniveau acht mit beiden Traversen, beiden Messgeräten und zwei der
//   drei Teile zum Bedienen. Die Probe nur in den Grundlagen.
// - tippen (Grundlagen und Vertiefung; Choice.spot): „Tippe auf das Teil, das …“ nach seiner Aufgabe, vier bzw. fünf Nummern,
//   der leicht verwechselte Partner ist immer dabei.
// - teil (Klausurniveau): ein Teil ist hervorgehoben, ohne Namen; erst der Name, dann seine Aufgabe.
// Jede falsche Wahl trägt den typischen Fehler aus machineMixup (errorRulesZug.ts, wk-zv-ma-…).

const MASCHINE = ['wk-zv-maschine']
const TRAVERSES: readonly MachinePart[] = ['fahrtraverse', 'untere-traverse']
const SENSORS: readonly MachinePart[] = ['kraftmesszelle', 'extensometer']
const CONTROLS: readonly MachinePart[] = ['steuerung', 'software', 'handbedienung']

// Typischer Fehler, wenn man Teil asked für Teil chosen hält (symmetrisch)
export function machineMixup(asked: MachinePart, chosen: MachinePart): string {
  const both = (a: readonly MachinePart[], b: readonly MachinePart[]) => (a.includes(asked) && b.includes(chosen)) || (b.includes(asked) && a.includes(chosen))
  if (both(['fahrtraverse'], ['untere-traverse'])) return 'wk-zv-ma-traverse'
  if (both(['kraftmesszelle'], ['extensometer'])) return 'wk-zv-ma-kraft-weg'
  if (both(['spannzeug'], SENSORS)) return 'wk-zv-ma-spannzeug'
  if (both(['rahmen'], TRAVERSES)) return 'wk-zv-ma-rahmen'
  if (both(['motor'], ['steuerung'])) return 'wk-zv-ma-antrieb'
  if (CONTROLS.includes(asked) && CONTROLS.includes(chosen) && asked !== chosen) return 'wk-zv-ma-bedienung'
  return 'wk-zv-ma-verwechselt'
}

export const MACHINE_RULES = ['wk-zv-ma-traverse', 'wk-zv-ma-kraft-weg', 'wk-zv-ma-spannzeug', 'wk-zv-ma-rahmen', 'wk-zv-ma-antrieb', 'wk-zv-ma-bedienung', 'wk-zv-ma-verwechselt']

// Paare, die man leicht verwechselt (mit eigenem Fehler)
export const CONFUSABLE: readonly (readonly [MachinePart, MachinePart])[] = [
  ['fahrtraverse', 'untere-traverse'],
  ['kraftmesszelle', 'extensometer'],
  ['spannzeug', 'kraftmesszelle'],
  ['rahmen', 'fahrtraverse'],
  ['motor', 'steuerung'],
  ['steuerung', 'software'],
  ['software', 'handbedienung'],
]

const BASIC_POOL: readonly MachinePart[] = ['rahmen', 'fahrtraverse', 'untere-traverse', 'kraftmesszelle', 'extensometer', 'spannzeug', 'probe', 'motor', 'schutztuer']
const FULL_POOL: readonly MachinePart[] = MACHINE_PARTS.filter((p) => p !== 'probe')

const job = (p: MachinePart) => (p === 'probe' ? 'Wird zwischen den beiden Spannzeugen bis zum Bruch gezogen' : MACHINE_JOBS[p]!)
const reason = (p: MachinePart, n: number) => `Teil ${n}: ${MACHINE_NAMES[p]}. ${job(p)}.`
const trap = (target: string, rule: string) => ({ target, errorRuleId: rule, whyWrong: wkErrorRule(rule).why })

function fill(rng: Rng, chosen: readonly MachinePart[], pool: readonly MachinePart[], size: number): MachinePart[] {
  const set = [...new Set(chosen)]
  return [...set, ...rng.shuffle(pool.filter((p) => !set.includes(p))).slice(0, size - set.length)]
}

// Teile einer Aufgabe zum Beschriften (Regeln oben)
export function labelParts(level: Level, rng: Rng): MachinePart[] {
  if (level === 1) return fill(rng, rng.pick([TRAVERSES, SENSORS]), BASIC_POOL, 4)
  if (level === 2) {
    const [a, b] = rng.shuffle([...CONFUSABLE]).slice(0, 2)
    return fill(rng, [...a, ...b], FULL_POOL, 6)
  }
  return fill(rng, [...TRAVERSES, ...SENSORS, ...rng.shuffle([...CONTROLS]).slice(0, 2)], FULL_POOL, 8)
}

const HINT =
  'Geh von der Probe aus: Was hält sie fest, was misst an ihr, was bewegt sich mit ihr? Dann der Rahmen, der alles trägt, und zuletzt die Geräte neben der Maschine: Bildschirm, Kasten mit Lampen, kleines Gerät mit Tasten.'

export function labelStep(rng: Rng, parts: readonly MachinePart[]): GuidedStep {
  const ordered = numberOrder(parts)
  const rows: MatchRow[] = ordered.map((p, i) => ({
    id: `teil-${i + 1}`,
    content: `Teil ${i + 1}`,
    spot: String(i + 1),
    answer: p,
    traps: ordered.filter((q) => q !== p).map((q) => trap(q, machineMixup(p, q))),
  }))
  return {
    id: 'beschriften',
    title: 'Maschine beschriften',
    question: 'Welches Teil ist welches? Gib jeder Nummer den Namen ihres Teils.',
    choices: [],
    match: { rows, targets: rng.shuffle(ordered.map((p) => ({ id: p, content: MACHINE_NAMES[p] }))) },
    hint: HINT,
    explanation: {
      detailed: ordered.map((p, i) => reason(p, i + 1)).join('\n'),
      short: ordered.map((p, i) => `Teil ${i + 1}: ${MACHINE_NAMES[p]}`).join(', ') + '.',
    },
    cards: MASCHINE,
    figure: numberedMachineId(ordered),
  }
}

function labelTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 80 : 1); attempt++) {
    const parts = numberOrder(labelParts(level, rng))
    const step = labelStep(rng, parts)
    if (focus && !stepShowsError(step, focus) && attempt < 79) continue
    return {
      task: {
        ref,
        instruction: 'Beschrifte die Zugprüfmaschine',
        note: `${parts.length} Teile tragen eine Nummer. Tippe eine Nummer an und wähle ihren Namen.`,
        steps: [step],
        cards: MASCHINE,
        resultText: 'Teile: ' + parts.map((p, i) => `${i + 1} ${MACHINE_NAMES[p]}`).join(', '),
        resultFigure: numberedMachineId(parts, true),
      },
      form: `zv-maschine:${level}:beschriften:${[...parts].sort().join('.')}`,
      substance: `maschine-${[...parts].sort().join('.')}`,
    }
  }
  return null
}

// ---------------------------------------------------------------- Antippen nach der Aufgabe

const TAP_ASKED: Readonly<Record<1 | 2, readonly MachinePart[]>> = {
  1: ['kraftmesszelle', 'extensometer', 'spannzeug', 'fahrtraverse', 'untere-traverse', 'motor', 'schutztuer'],
  2: FULL_POOL,
}

const partnersOf = (p: MachinePart) => CONFUSABLE.flatMap(([a, b]) => (a === p ? [b] : b === p ? [a] : []))

function tapTask(level: 1 | 2, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 80 : 1); attempt++) {
    const asked = (sub && TAP_ASKED[level].includes(sub as MachinePart) ? sub : rng.pick(TAP_ASKED[level])) as MachinePart
    const pool = level === 1 ? BASIC_POOL : FULL_POOL
    const partners = partnersOf(asked).filter((p) => pool.includes(p))
    const parts = numberOrder(fill(rng, [asked, ...rng.shuffle(partners).slice(0, level === 1 ? 1 : 2)], pool, level === 1 ? 4 : 5))
    const n = parts.indexOf(asked) + 1
    const choices: Choice[] = parts.map((p, i) => {
      const spot = String(i + 1)
      if (p === asked) return { id: 'richtig', content: `Teil ${spot}`, spot, correct: true }
      const rule = machineMixup(asked, p)
      return { id: `falsch-${spot}`, content: `Teil ${spot}`, spot, correct: false, errorRuleId: rule, whyWrong: wkErrorRule(rule).why }
    })
    if (focus && !choices.some((c) => c.errorRuleId === focus) && attempt < 79) continue
    const step: GuidedStep = {
      id: 'tippen',
      title: 'Teil antippen',
      question: `Tippe auf das Teil, das ${MACHINE_CLAUSES[asked]}.`,
      choices,
      hint: HINT,
      explanation: { detailed: reason(asked, n), short: `Teil ${n}: ${MACHINE_NAMES[asked]}.` },
      established: `\\text{Teil ${n}: ${MACHINE_NAMES[asked]}}`,
      cards: MASCHINE,
      figure: numberedMachineId(parts),
    }
    return {
      task: {
        ref,
        instruction: 'Finde das Teil in der Zugprüfmaschine',
        note: `${parts.length} Teile tragen eine Nummer.`,
        steps: [step],
        cards: MASCHINE,
        resultText: `${MACHINE_NAMES[asked]}: ${job(asked)}.`,
        resultFigure: numberedMachineId(parts, true),
      },
      form: `zv-maschine:${level}:tippen:${asked}`,
      substance: `maschine-${asked}`,
    }
  }
  return null
}

// ---------------------------------------------------------------- Hervorgehobenes Teil: Name und Aufgabe

// falsche Teile: erst die leicht verwechselten, dann andere
function wrongParts(rng: Rng, asked: MachinePart): MachinePart[] {
  const partners = rng.shuffle(partnersOf(asked))
  return [...partners, ...rng.shuffle(FULL_POOL.filter((p) => p !== asked && !partners.includes(p)))].slice(0, 3)
}

function partTask(rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 80 : 1); attempt++) {
    const asked = (sub && FULL_POOL.includes(sub as MachinePart) ? sub : rng.pick(FULL_POOL)) as MachinePart
    const figure = machineFigureId(`h-${asked}`)
    const nameWrongs: WrongValue[] = wrongParts(rng, asked).map((p) => ({ rule: machineMixup(asked, p), key: p, content: MACHINE_NAMES[p] }))
    const jobWrongs: WrongValue[] = wrongParts(rng, asked).map((p) => ({ rule: machineMixup(asked, p), key: p, content: job(p) }))
    const steps: GuidedStep[] = [
      {
        id: 'name',
        title: 'Name des Teils',
        question: 'Wie heißt das farbig hervorgehobene Teil?',
        choices: wkChoices(rng, { key: asked, content: MACHINE_NAMES[asked] }, nameWrongs, focus),
        hint: HINT,
        explanation: { detailed: `Hervorgehoben ist: ${MACHINE_NAMES[asked]}. ${job(asked)}.`, short: `${MACHINE_NAMES[asked]}.` },
        established: `\\text{${MACHINE_NAMES[asked]}}`,
        cards: MASCHINE,
        figure,
      },
      {
        id: 'aufgabe',
        title: 'Aufgabe des Teils',
        question: 'Was macht dieses Teil im Zugversuch?',
        choices: wkChoices(rng, { key: asked, content: job(asked) }, jobWrongs, focus),
        hint: 'Überlege, wo das Teil sitzt und womit es verbunden ist: an der Probe, in der Kette zur Traverse, im Rahmen oder daneben.',
        explanation: { detailed: `${MACHINE_NAMES[asked]}: ${job(asked)}.`, short: `${job(asked)}.` },
        cards: MASCHINE,
        figure,
      },
    ]
    if (focus && !steps.some((s) => stepShowsError(s, focus)) && attempt < 79) continue
    return {
      task: {
        ref,
        instruction: 'Erkenne das Teil der Zugprüfmaschine',
        note: 'Ein Teil ist farbig hervorgehoben. Erst sein Name, dann seine Aufgabe.',
        steps,
        cards: MASCHINE,
        resultText: `${MACHINE_NAMES[asked]}: ${job(asked)}.`,
        resultFigure: machineFigureId(),
      },
      form: `zv-maschine:3:teil:${asked}`,
      substance: `maschine-${asked}`,
    }
  }
  return null
}

function machineTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalc | null {
  const kind = sub === 'beschriften' || sub === 'tippen' || sub === 'teil' ? sub : rng.chance(0.5) ? 'beschriften' : level === 3 ? 'teil' : 'tippen'
  if (kind === 'beschriften') return labelTask(level, rng, ref, focus)
  if (level === 3) return partTask(rng, ref, focus)
  return tapTask(level === 1 ? 1 : 2, rng, ref, focus)
}

export const ZUG_MACHINE_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'zv-maschine',
    part: 'maschine',
    weights: { 1: 1, 2: 1, 3: 1 },
    errors: MACHINE_RULES,
    generate: (level, rng, ref, focus) => {
      // gezieltes Üben: die Art, in der der Fehler sicher vorkommen kann
      if (focus) return labelTask(level, rng, ref, focus) ?? (level === 3 ? partTask(rng, ref, focus) : tapTask(level === 1 ? 1 : 2, rng, ref, focus))
      return machineTask(level, rng, ref)
    },
    example: (level, rng, sub) => machineTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
]
