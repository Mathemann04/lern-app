import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type CoolingPiece, coolingCurve } from '../coolingCurve.ts'
import { wkErrorRule } from '../errorRules.ts'
import { type Diagram, type DiagramLine, LINE_NAMES, type LineKind, type PhaseSystem, diagramOf, fieldOrder, lineMarks } from '../phaseDiagram.ts'
import type { WkCalc, WkGenerator } from './shared.ts'
import { LINE_REASON, READING_SYSTEMS, fieldReason } from './zustand.ts'
import { coolingFigureId, fieldMixup, pieceKey, pieceMixup, pieceReason, tapCoolingAlloys } from './zustandTippen.ts'

// „Beschriften“ im Thema „Zustandsdiagramme lesen“ (M5 Schritt 2c-2; allgemeine Frageart, engine/guided/types.ts MatchRow.spot;
// Schema 12 in docs/WERKSTOFFKUNDE.md): Jede Nummer im Bild bekommt ihren Namen. Jede falsche Zuordnung trägt den typischen
// Fehler, der zu genau diesem Namen führt (errorRulesZustand.ts). Die Richtung ist umgekehrt wie beim Antippen: Wer Feld F den
// Namen G gibt, hält F für G, wie wer beim Antippen nach G gefragt F antippt (fieldMixup(d, G, F)); wer also ein Feld S + α nur
// „S“ nennt, hat eine Phase übersehen. Die Namen stehen gemischt, nicht in der Reihenfolge der Nummern.
// Diagramme nur aus erfundenen Systemen mit mindestens vier Feldern (eutektisch, mit Randlöslichkeit, peritektisch): Linse
// und Unmischbarkeit hätten nur drei Felder und zwei Linien, und dort passen die Fehler über Ein- und Zweiphasenfelder nicht.
// Linien nur mit Solidus und Solvus (Randlöslichkeit, peritektisch): Eutektisch ohne Löslichkeit gäbe es drei Linien und zwei
// Namen, die einzige Waagrechte verriete alles (Befund der unabhängigen Prüfung).
// - beschriften-felder (Vertiefung): Felder eines Diagramms ohne Namen und Farben
// - beschriften-linien (Vertiefung): Linien eines Diagramms ohne Namen und Farben
// - beschriften (Klausurniveau, Schema 12): erst die Felder, dann die Linien desselben Diagramms
// - beschriften-abkuehlkurve: Abschnitte der Abkühlkurve neben dem Diagramm (Vertiefung beschriftet, Klausurniveau ohne Namen
//   und mit mindestens vier Abschnitten)

const T = String.raw
const FELDER = ['wk-zd-felder']
const ABKUEHLUNG = ['wk-zd-abkuehlkurve']

const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const num = (x: number) => (Number.isInteger(x) ? String(x) : String(Math.round(x * 10) / 10).replace('.', '{,}'))

export const LABEL_SYSTEMS: readonly PhaseSystem[] = READING_SYSTEMS.filter((s) => s.type === 'eutectic' || s.type === 'eutecticSolubility' || s.type === 'peritectic')
export const LINE_LABEL_SYSTEMS: readonly PhaseSystem[] = LABEL_SYSTEMS.filter((s) => s.type !== 'eutectic')

const trap = (target: string, rule: string) => ({ target, errorRuleId: rule, whyWrong: wkErrorRule(rule).why })

// ---------------------------------------------------------------- Felder

const FIELD_HINT =
  'Lies das Diagramm von oben nach unten: Ganz oben ist alles flüssig. Ein Feld mit zwei Phasen liegt zwischen seinen beiden Phasen. Gibt es zwei Arten von Kristallen, liegen die mit viel A links (α oder reines A), die mit viel B rechts (β oder reines B).'

export const fieldLabelFigure = (s: PhaseSystem) => `wk-zd:${s.id},leer,nummern`

export function fieldLabelStep(rng: Rng, d: Diagram): GuidedStep {
  const fields = fieldOrder(d).map((id) => d.fields.find((f) => f.id === id)!)
  const rows: MatchRow[] = fields.map((f, i) => ({
    id: `feld-${i + 1}`,
    content: `Feld ${i + 1}`,
    spot: String(i + 1),
    answer: f.id,
    // Feld f mit dem Namen von g beschriftet: f für g gehalten
    traps: fields.filter((g) => g !== f).map((g) => trap(g.id, fieldMixup(d, g, f))),
  }))
  return {
    id: 'beschriften-felder',
    title: 'Felder beschriften',
    question: 'Welches Feld ist welches? Gib jeder Nummer den Namen ihres Felds.',
    choices: [],
    match: { rows, targets: rng.shuffle(fields.map((f) => ({ id: f.id, content: `$${f.latex}$` }))) },
    hint: FIELD_HINT,
    explanation: {
      detailed: fields.map((f, i) => `Feld ${i + 1}: $${f.latex}$. ${fieldReason(d, f)}`).join('\n'),
      short: fields.map((f, i) => `Feld ${i + 1}: $${f.latex}$`).join(', ') + '.',
    },
    cards: FELDER,
    figure: fieldLabelFigure(d.system),
  }
}

const fieldsText = (d: Diagram) =>
  'Felder: ' +
  fieldOrder(d)
    .map((id, i) => `${i + 1} $${d.fields.find((f) => f.id === id)!.latex}$`)
    .join(', ')

// ---------------------------------------------------------------- Linien

const isHorizontal = (kind: LineKind) => kind === 'eutectic' || kind === 'peritectic' || kind === 'melting'

// Typischer Fehler, wenn man die Linie asked mit dem Namen chosen beschriftet (nie „Soliduslinie“ bei einer Waagrechten: So darf
// sie zwischen ihren Enden heißen, Regeln §4; das lässt die Zeile mit alsoRight gelten)
export function lineMixup(asked: LineKind, chosen: LineKind): string {
  if (chosen === 'liquidus') return 'wk-zd-linie-liquidus'
  if (chosen === 'solvus') return 'wk-zd-linie-solvus'
  if (chosen === 'solidus') return 'wk-zd-linie-solidus'
  if (isHorizontal(chosen) && !isHorizontal(asked)) return 'wk-zd-linie-waagrechte'
  return 'wk-zd-eu-peri'
}

const HORIZONTAL_SOLIDUS: Partial<Readonly<Record<LineKind, string>>> = {
  eutectic: 'Richtig: Zwischen ihren Enden verläuft die Solidus auf ihr. Ihr eigener Name ist eutektische Waagrechte.',
  peritectic: 'Richtig für das Stück zwischen α und β, dort verläuft die Solidus auf ihr. Ihr eigener Name ist peritektische Waagrechte.',
}

export const lineLabelFigure = (s: PhaseSystem) => `wk-zd:${s.id},leer,linien`

const LINE_ORDER: readonly LineKind[] = ['liquidus', 'solidus', 'solvus', 'eutectic', 'peritectic', 'melting']

// Linien in der Reihenfolge ihrer Nummern (lineMarks); null, wenn das Bild keine Nummern setzen kann
export function numberedLines(d: Diagram): readonly DiagramLine[] | null {
  const marks = lineMarks(d)
  return marks ? marks.map((m) => d.lines.find((l) => l.id === m.line)!) : null
}

export function lineLabelStep(rng: Rng, d: Diagram): GuidedStep | null {
  const lines = numberedLines(d)
  if (!lines) return null
  const kinds = LINE_ORDER.filter((k) => lines.some((l) => l.kind === k))
  const rows: MatchRow[] = lines.map((l, i) => {
    const note = HORIZONTAL_SOLIDUS[l.kind]
    const solidusToo = note !== undefined && kinds.includes('solidus')
    return {
      id: `linie-${i + 1}`,
      content: `Linie ${i + 1}`,
      spot: String(i + 1),
      answer: l.kind,
      traps: kinds.filter((k) => k !== l.kind && !(solidusToo && k === 'solidus')).map((k) => trap(k, lineMixup(l.kind, k))),
      ...(solidusToo ? { alsoRight: [{ target: 'solidus', note }] } : {}),
    }
  })
  const numbersOf = (kind: LineKind) => lines.flatMap((l, i) => (l.kind === kind ? [i + 1] : []))
  const listed = (nos: readonly number[]) => (nos.length === 1 ? `Linie ${nos[0]}` : `Linien ${nos.slice(0, -1).join(', ')} und ${nos.at(-1)}`)
  return {
    id: 'beschriften-linien',
    title: 'Linien beschriften',
    question: 'Wie heißen die Linien? Gib jeder Nummer ihren Namen.',
    choices: [],
    match: { rows, targets: rng.shuffle(kinds.map((k) => ({ id: k, content: cap(LINE_NAMES[k]) }))) },
    hint: 'Frage bei jeder Linie: Welche Felder trennt sie? Liegt darüber oder darunter Schmelze? Ist sie waagrecht?',
    explanation: {
      detailed: kinds.map((k) => `${listed(numbersOf(k))}: ${LINE_NAMES[k]}. ${LINE_REASON[k]}`).join('\n'),
      short: kinds.map((k) => `${listed(numbersOf(k))}: ${LINE_NAMES[k]}`).join(', ') + '.',
    },
    cards: FELDER,
    figure: lineLabelFigure(d.system),
  }
}

const linesText = (d: Diagram) =>
  'Linien: ' +
  numberedLines(d)!
    .map((l, i) => `${i + 1} ${LINE_NAMES[l.kind]}`)
    .join(', ')

// ---------------------------------------------------------------- Aufgaben mit Feldern und Linien

const hasRule = (steps: readonly GuidedStep[], rule: string) => steps.some((s) => s.match?.rows.some((r) => r.traps.some((t) => t.errorRuleId === rule)))

type DiagramPart = 'felder' | 'linien' | 'beide'

function diagramLabelTask(part: DiagramPart, level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 40 : 3); attempt++) {
    const s = rng.pick(part === 'felder' ? LABEL_SYSTEMS : LINE_LABEL_SYSTEMS)
    const d = diagramOf(s)
    const lineStep = part === 'felder' ? null : lineLabelStep(rng, d)
    if (part !== 'felder' && !lineStep) continue
    const steps = [...(part === 'linien' ? [] : [fieldLabelStep(rng, d)]), ...(lineStep ? [lineStep] : [])]
    if (focus && !hasRule(steps, focus) && attempt < 39) continue
    const what = part === 'felder' ? 'die Felder' : part === 'linien' ? 'die Linien' : 'Felder und Linien'
    return {
      task: {
        ref,
        instruction: `Beschrifte ${what} im Zustandsdiagramm`,
        note: part === 'beide' ? 'Das Diagramm hat keine Namen der Felder und Linien. Erst die Felder, dann die Linien.' : 'Das Diagramm hat keine Namen der Felder und Linien.',
        steps,
        cards: FELDER,
        resultText: [...(part === 'linien' ? [] : [fieldsText(d)]), ...(part === 'felder' ? [] : [linesText(d)])].join('\n'),
        resultFigure: `wk-zd:${s.id}`,
      },
      form: `beschriften-${part}:${level}:${s.id}`,
      substance: s.id,
    }
  }
  return null
}

// ---------------------------------------------------------------- Abschnitte der Abkühlkurve

// Name eines Abschnitts: das Feld, durch das die Senkrechte läuft, bzw. die Umsetzung am Haltepunkt
function pieceName(d: Diagram, p: CoolingPiece): string {
  if (p.kind === 'field') return `$${p.field.latex}$`
  const s = d.system
  const line = p.event.line
  if (line === 'eutectic') {
    const below = d.fields.find((f) => f.id === p.event.below)
    return below ? T`Haltepunkt: $S \to ${below.latex}$` : 'Haltepunkt: eutektisch'
  }
  if (line === 'peritectic') return T`Haltepunkt: $S + \alpha \to \beta$`
  return `Haltepunkt: ${Math.abs(p.t - s.tA) < 1e-6 ? s.a : s.b} erstarrt`
}

export function coolingLabelStep(rng: Rng, d: Diagram, c0: number, labeled: boolean): GuidedStep | null {
  const curve = coolingCurve(d, c0)
  if (curve.pieces.length < 3) return null
  const keys = curve.pieces.map(pieceKey)
  const distinct = keys.filter((k, i) => keys.indexOf(k) === i)
  const pieceOf = (key: string) => curve.pieces[keys.indexOf(key)]
  const rows: MatchRow[] = curve.pieces.map((p, i) => ({
    id: `abschnitt-${i + 1}`,
    content: `Abschnitt ${i + 1}`,
    spot: String(i + 1),
    answer: keys[i],
    // Abschnitt p mit dem Namen eines anderen beschriftet: p für jenen gehalten
    traps: distinct.filter((k) => k !== keys[i]).map((k) => trap(k, pieceMixup(d, pieceOf(k), p, labeled))),
  }))
  return {
    id: 'beschriften-abkuehlkurve',
    title: 'Abkühlkurve beschriften',
    question: 'Welches Feld oder welcher Haltepunkt gehört zu jedem Abschnitt der Abkühlkurve?',
    choices: [],
    match: { rows, targets: rng.shuffle(distinct.map((k) => ({ id: k, content: pieceName(d, pieceOf(k)) }))) },
    hint: 'Folge den gestrichelten Linien: Jeder Knick und Haltepunkt liegt auf der Höhe, auf der die Senkrechte eine Linie des Diagramms trifft. Ein Abschnitt dazwischen gehört zu dem Feld, durch das die Senkrechte gerade läuft; waagrecht ist die Kurve nur auf einer Waagrechten des Diagramms.',
    explanation: {
      detailed: curve.pieces.map((p, i) => pieceReason(d, curve, p, i + 1)).join('\n'),
      short: curve.pieces.map((p, i) => `Abschnitt ${i + 1}: ${pieceName(d, p)}`).join(', ') + '.',
    },
    cards: ABKUEHLUNG,
    figure: coolingFigureId(d.system, c0, labeled),
  }
}

function coolingLabelTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  const labeled = level === 2
  for (let attempt = 0; attempt < (focus ? 60 : 3); attempt++) {
    const s = rng.pick(READING_SYSTEMS.filter((x) => tapCoolingAlloys(x).length > 0))
    const c0 = rng.pick(tapCoolingAlloys(s))
    const d = diagramOf(s)
    const step = coolingLabelStep(rng, d, c0, labeled)
    // Klausurniveau: mindestens vier Abschnitte (nur Schmelze, Schmelze und Kristalle, fest wäre zu leicht)
    if (!step || (!labeled && step.match!.rows.length < 4)) continue
    if (focus && !hasRule([step], focus) && attempt < 59) continue
    const curve = coolingCurve(d, c0)
    return {
      task: {
        ref,
        instruction: 'Beschrifte die Abkühlkurve',
        note: labeled
          ? T`Links das Zustandsdiagramm mit der Senkrechten bei $c_0 = ${num(c0)}\,\%$ B, rechts die Abkühlkurve dieser Legierung.`
          : T`Links das Zustandsdiagramm ohne Namen mit der Senkrechten bei $c_0 = ${num(c0)}\,\%$ B, rechts die Abkühlkurve dieser Legierung.`,
        steps: [step],
        cards: ABKUEHLUNG,
        resultText: curve.pieces.map((p, i) => `${i + 1}: ${pieceName(d, p)}`).join('\n'),
        resultFigure: `wk-ak:${s.id},c${c0}`,
      },
      form: `beschriften-ak:${level}:${s.id}:${curve.pieces.map(pieceKey).join('-')}`,
      substance: s.id,
    }
  }
  return null
}

const FIELD_RULES = ['wk-zd-zwei-statt-eine', 'wk-zd-nur-eine-phase', 'wk-zd-seite', 'wk-zd-waagrechte', 'wk-zd-feld-verwechselt']
const LINE_RULES = ['wk-zd-linie-liquidus', 'wk-zd-linie-solidus', 'wk-zd-linie-solvus', 'wk-zd-linie-waagrechte']

export const ZUSTAND_LABEL_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'beschriften-felder',
    part: 'felder-linien',
    weights: { 2: 1 },
    errors: FIELD_RULES,
    generate: (level, rng, ref, focus) => diagramLabelTask('felder', level, rng, ref, focus),
  },
  {
    kind: 'beschriften-linien',
    part: 'felder-linien',
    weights: { 2: 1 },
    errors: LINE_RULES,
    generate: (level, rng, ref, focus) => diagramLabelTask('linien', level, rng, ref, focus),
  },
  {
    kind: 'beschriften',
    part: 'felder-linien',
    weights: { 3: 1 },
    errors: [...FIELD_RULES, ...LINE_RULES],
    generate: (level, rng, ref, focus) => diagramLabelTask('beide', level, rng, ref, focus),
  },
  {
    kind: 'beschriften-abkuehlkurve',
    part: 'abkuehlkurven',
    weights: { 2: 1, 3: 1 },
    errors: ['wk-zd-zwei-statt-eine', 'wk-zd-nur-eine-phase', 'wk-zd-waagrechte', 'wk-zd-feld-verwechselt', 'wk-zd-ak-halt-im-intervall', 'wk-zd-ak-abschnitt'],
    generate: (level, rng, ref, focus) => coolingLabelTask(level, rng, ref, focus),
  },
]
