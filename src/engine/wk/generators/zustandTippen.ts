import type { Choice, GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type CoolingCurve, type CoolingPiece, coolingCurve } from '../coolingCurve.ts'
import { wkErrorRule } from '../errorRules.ts'
import { wkFigureById } from '../figures.ts'
import { type Diagram, type Field, LINE_NAMES_DATIVE, type PhaseId, type PhaseSystem, diagramOf, fieldOrder } from '../phaseDiagram.ts'
import type { WkCalc, WkGenerator } from './shared.ts'
import { READING_SYSTEMS, coolingAlloys, fieldReason } from './zustand.ts'

// „Im Bild antippen“ im Thema „Zustandsdiagramme lesen“ (M5 Schritt 2c-1; allgemeine Frageart, engine/guided/types.ts
// Choice.spot): Jede Stelle des Bilds ist eine Antwort, die falschen tragen den typischen Fehler, der zu genau dieser Stelle
// führt (errorRulesZustand.ts). Nur erfundene Systeme wie bei den übrigen Ableseaufgaben.
// - tippen-feld: „Tippe auf das Feld, in dem … vorliegen“ im Diagramm mit nummerierten Feldern (Grundlagen mit farbigen
//   Linien und Legende, ohne Peritektikum; Vertiefung ohne Namen und Farben. Nie unmischbare Systeme: Dort hat jedes Feld
//   zwei Phasen, die Texte der Fehler über Ein- und Zweiphasenfelder passen nicht)
// - tippen-abkuehlkurve: „Tippe auf den Abschnitt der Abkühlkurve, in dem …“ neben dem Diagramm mit der Senkrechten
//   (Vertiefung beschriftet, Klausurniveau ohne Namen); gefragt ist nie der erste Abschnitt (nur Schmelze, zu leicht)

const T = String.raw
const FELDER = ['wk-zd-felder']
const ABKUEHLUNG = ['wk-zd-abkuehlkurve']

const num = (x: number) => (Number.isInteger(x) ? String(x) : String(Math.round(x * 10) / 10).replace('.', '{,}'))
const deg = (t: number) => T`${num(t)}\,^\circ\mathrm{C}`
const round5 = (t: number) => Math.round(t / 5) * 5

const ids = (f: Field): readonly PhaseId[] => f.phases.map((p) => p.id)
const SIDE: Partial<Readonly<Record<PhaseId, PhaseId>>> = { alpha: 'beta', beta: 'alpha', A: 'B', B: 'A' }
const sameSet = (a: readonly PhaseId[], b: readonly PhaseId[]) => a.length === b.length && a.every((id) => b.includes(id))
const isMelt = (id: PhaseId) => id === 'S' || id === 'SA' || id === 'SB'
const eutecticType = (s: PhaseSystem) => s.type === 'eutectic' || s.type === 'eutecticSolubility'

// Typischer Fehler, wenn man für das gefragte Feld asked das Feld tapped hält
export function fieldMixup(d: Diagram, asked: Field, tapped: Field): string {
  const [a, t] = [ids(asked), ids(tapped)]
  // Im Einphasenfeld eine zweite Phase gesehen (gesucht S + α, getippt S oder α)
  if (a.length === 2 && t.length === 1 && a.includes(t[0])) return 'wk-zd-zwei-statt-eine'
  // Im Zweiphasenfeld nur eine Phase gesehen (gesucht α, getippt S + α oder α + β)
  if (a.length === 1 && t.length === 2 && t.includes(a[0])) return 'wk-zd-nur-eine-phase'
  const mirrored = a.map((id) => SIDE[id] ?? id)
  if (!sameSet(a, mirrored) && sameSet(t, mirrored)) return 'wk-zd-seite'
  // Über und unter der eutektischen Waagrechten verwechselt: Schmelze mit Kristallen gegen zwei feste Phasen
  const solidPair = (x: readonly PhaseId[]) => x.length === 2 && !x.some(isMelt)
  const meltWithCrystals = (x: readonly PhaseId[]) => x.length === 2 && x.includes('S')
  if (eutecticType(d.system) && ((solidPair(a) && meltWithCrystals(t)) || (meltWithCrystals(a) && solidPair(t)))) return 'wk-zd-waagrechte'
  return 'wk-zd-feld-verwechselt'
}

// „…, in dem nur Schmelze vorliegt“; nebeneinander: bei zwei Phasen „Schmelze und α-Mischkristalle nebeneinander vorliegen“,
// sonst „nur Schmelze und α-Mischkristalle vorliegen“ (für Abschnitte der Abkühlkurve: Auf einem Haltepunkt liegen drei
// Phasen vor, „nur“ schließt ihn aus)
function fieldPhrase(f: Field, together: boolean): string {
  if (f.phases.length === 1) return f.phases[0].id === 'S' ? 'nur Schmelze vorliegt' : `nur ${f.name} vorliegen`
  return together ? `${f.name} nebeneinander vorliegen` : `nur ${f.name} vorliegen`
}

const spotChoice = (spot: number, label: string, correct: boolean, rule?: string): Choice => ({
  id: correct ? 'richtig' : `falsch-${spot}`,
  content: `${label} ${spot}`,
  spot: String(spot),
  correct,
  ...(rule ? { errorRuleId: rule, whyWrong: wkErrorRule(rule).why } : {}),
})

// ---------------------------------------------------------------- Feld antippen

const FIELD_SYSTEMS_EASY = READING_SYSTEMS.filter((s) => s.type === 'lens' || eutecticType(s))
const FIELD_SYSTEMS = READING_SYSTEMS.filter((s) => s.type !== 'immiscible')

function tapFieldTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  const easy = level === 1
  for (let attempt = 0; attempt < (focus ? 60 : 3); attempt++) {
    const s = rng.pick(easy ? FIELD_SYSTEMS_EASY : FIELD_SYSTEMS)
    const d = diagramOf(s)
    const order = fieldOrder(d)
    const fields = order.map((id) => d.fields.find((f) => f.id === id)!)
    // Vertiefung: nicht nach der Schmelze allein fragen (zu leicht)
    const askable = fields.filter((f) => easy || !(f.phases.length === 1 && f.phases[0].id === 'S'))
    const asked = rng.pick(askable)
    const n = fields.indexOf(asked) + 1
    const choices = fields.map((f, i) => (f === asked ? spotChoice(i + 1, 'Feld', true) : spotChoice(i + 1, 'Feld', false, fieldMixup(d, asked, f))))
    if (focus && !choices.some((c) => c.errorRuleId === focus) && attempt < 59) continue
    const figure = `wk-zd:${s.id},${easy ? 'farbig' : 'leer'},nummern`
    const step: GuidedStep = {
      id: 'tippen-feld',
      title: 'Feld antippen',
      question: `Tippe auf das Feld, in dem ${fieldPhrase(asked, true)}.`,
      choices,
      hint: easy
        ? 'Die Legende nennt die Linien. Über der Liquidus ist alles flüssig, unter der Solidus alles fest, dazwischen liegen Schmelze und Kristalle nebeneinander. Gibt es zwei Arten von Kristallen, liegen die mit viel A links (α oder reines A), die mit viel B rechts (β oder reines B).'
        : 'Lies das Diagramm von oben nach unten: Ganz oben ist alles flüssig. Ein Feld mit zwei Phasen liegt zwischen seinen beiden Phasen. Gibt es zwei Arten von Kristallen, liegen die mit viel A links (α oder reines A), die mit viel B rechts (β oder reines B).',
      explanation: { detailed: `Feld ${n}: ${fieldReason(d, asked)}`, short: `Feld ${n}: $${asked.latex}$ (${asked.name}).` },
      established: T`\text{Feld ${n}: } ${asked.latex}`,
      cards: FELDER,
      figure,
    }
    return {
      task: {
        ref,
        instruction: 'Tippe im Zustandsdiagramm an',
        note: easy ? 'Die Felder haben keine Namen, aber die Linien ihre Farben.' : 'Das Diagramm hat keine Namen der Felder und Linien.',
        steps: [step],
        cards: FELDER,
        resultText: `Feld ${n}: $${asked.latex}$ (${asked.name}).`,
        resultFigure: `wk-zd:${s.id}`,
      },
      form: `tippen-feld:${level}:${s.id}:${asked.id}`,
      substance: s.id,
    }
  }
  return null
}

// ---------------------------------------------------------------- Abschnitt der Abkühlkurve antippen

export const coolingFigureId = (s: PhaseSystem, c0: number, labeled: boolean) => `wk-ak:${s.id},c${c0}${labeled ? '' : ',leer'},nummern`

// Legierungen, deren Abkühlkurve sich mit Nummern zeigen lässt (jeder Abschnitt lang genug, figures.ts)
const tapAlloyCache = new Map<string, readonly number[]>()
export function tapCoolingAlloys(s: PhaseSystem): readonly number[] {
  const known = tapAlloyCache.get(s.id)
  if (known) return known
  const out = coolingAlloys(s).filter((c0) => wkFigureById(coolingFigureId(s, c0, false)) !== undefined)
  tapAlloyCache.set(s.id, out)
  return out
}

// Was in einem Abschnitt geschieht, als Satzende nach „Tippe auf den Abschnitt der Abkühlkurve, in dem …“
function piecePhrase(s: PhaseSystem, curve: CoolingCurve, p: CoolingPiece): string {
  if (p.kind === 'field') return fieldPhrase(p.field, false)
  const line = p.event.line
  if (line === 'eutectic') return curve.events.length === 1 ? 'die ganze Schmelze als Eutektikum erstarrt' : 'die Restschmelze als Eutektikum erstarrt'
  if (line === 'peritectic') return 'sich aus Schmelze und α-Mischkristallen β-Mischkristalle bilden'
  return `${Math.abs(p.t - s.tA) < 1e-6 ? s.a : s.b} erstarrt`
}

export const pieceKey = (p: CoolingPiece) => (p.kind === 'field' ? p.field.id : `halt-${p.event.line}-${p.t}`)

// Typischer Fehler, wenn man für den gefragten Abschnitt den angetippten hält. labeled: Das Diagramm nennt die Felder (dann hat
// man nicht die Phasen eines Felds verkannt, sondern Abschnitt und Feld falsch zugeordnet; nur über und unter der eutektischen
// Waagrechten verwechselt bleibt ein eigener Fehler)
export function pieceMixup(d: Diagram, asked: CoolingPiece, tapped: CoolingPiece, labeled: boolean): string {
  if (asked.kind === 'field' && tapped.kind === 'field') {
    // unmischbar: Jedes Feld hat zwei Phasen, die Fehler über Ein- und Zweiphasenfelder passen nicht
    if (d.system.type === 'immiscible') return 'wk-zd-ak-abschnitt'
    const rule = fieldMixup(d, asked.field, tapped.field)
    return labeled && rule !== 'wk-zd-waagrechte' ? 'wk-zd-ak-abschnitt' : rule
  }
  // Schmelze und Kristalle über einen Bereich für einen Haltepunkt gehalten
  if (asked.kind === 'field' && tapped.kind === 'halt' && asked.field.phases.some((x) => x.id === 'S') && asked.field.phases.length === 2) return 'wk-zd-ak-halt-im-intervall'
  return 'wk-zd-ak-abschnitt'
}

// Temperatur eines Knicks oder Haltepunkts in Worten
const eventTemp = (curve: CoolingCurve, t: number) => (curve.events.some((e) => e.kind === 'halt' && Math.abs(e.t - t) < 1e-6) ? `$${deg(t)}$` : `etwa $${deg(round5(t))}$`)

export function pieceReason(d: Diagram, curve: CoolingCurve, p: CoolingPiece, n: number): string {
  const s = d.system
  if (p.kind === 'halt') {
    const what =
      p.event.line === 'eutectic'
        ? `erstarrt die ${curve.events.length === 1 ? 'ganze Schmelze' : 'Restschmelze'} als Eutektikum`
        : p.event.line === 'peritectic'
          ? 'bilden Schmelze und α-Mischkristalle zusammen β-Mischkristalle'
          : `erstarrt ${Math.abs(p.t - s.tA) < 1e-6 ? s.a : s.b} für sich`
    return `Abschnitt ${n} ist waagrecht: Bei $${deg(p.t)}$ liegt die Senkrechte auf der ${LINE_NAMES_DATIVE[p.event.line]}. Dort ${what}, und die frei werdende Wärme hält die Temperatur auf, bis das vorbei ist.`
  }
  const end = p.tLo > curve.tMin + 1e-6 ? ` bis ${eventTemp(curve, p.tLo)}` : ''
  return `Abschnitt ${n} reicht von ${eventTemp(curve, p.tHi)}${end}: Die Senkrechte läuft dort durch das Feld $${p.field.latex}$. ${fieldReason(d, p.field)}`
}

function tapCoolingTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  const labeled = level === 2
  for (let attempt = 0; attempt < (focus ? 60 : 3); attempt++) {
    const s = rng.pick(READING_SYSTEMS.filter((x) => tapCoolingAlloys(x).length > 0))
    const alloys = tapCoolingAlloys(s)
    const c0 = rng.pick(alloys)
    const d = diagramOf(s)
    const curve = coolingCurve(d, c0)
    const keys = curve.pieces.map(pieceKey)
    const askable = curve.pieces.filter((_, i) => i > 0 && keys.indexOf(keys[i]) === keys.lastIndexOf(keys[i]))
    if (askable.length === 0) continue
    const asked = rng.pick(askable)
    const n = curve.pieces.indexOf(asked) + 1
    const choices = curve.pieces.map((p, i) =>
      p === asked ? spotChoice(i + 1, 'Abschnitt', true) : spotChoice(i + 1, 'Abschnitt', false, pieceMixup(d, asked, p, labeled)),
    )
    if (choices.length < 3) continue
    if (focus && !choices.some((c) => c.errorRuleId === focus) && attempt < 59) continue
    const phrase = piecePhrase(s, curve, asked)
    const established = asked.kind === 'halt' ? T`\text{Abschnitt ${n}: Haltepunkt bei } ${deg(asked.t)}` : T`\text{Abschnitt ${n}: } ${asked.field.latex}`
    const step: GuidedStep = {
      id: 'tippen-abkuehlkurve',
      title: 'Abschnitt antippen',
      question: `Tippe auf den Abschnitt der Abkühlkurve, in dem ${phrase}.`,
      choices,
      hint: 'Folge den gestrichelten Linien: Jeder Knick und Haltepunkt liegt auf der Höhe, auf der die Senkrechte eine Linie des Diagramms trifft. Ein Abschnitt dazwischen gehört zu dem Feld, durch das die Senkrechte gerade läuft; waagrecht ist die Kurve nur auf einer Waagrechten des Diagramms.',
      explanation: { detailed: pieceReason(d, curve, asked, n), short: `Abschnitt ${n}.` },
      established,
      cards: ABKUEHLUNG,
      figure: coolingFigureId(s, c0, labeled),
    }
    return {
      task: {
        ref,
        instruction: 'Tippe in der Abkühlkurve an',
        note: labeled
          ? T`Links das Zustandsdiagramm mit der Senkrechten bei $c_0 = ${num(c0)}\,\%$ B, rechts die Abkühlkurve dieser Legierung.`
          : T`Links das Zustandsdiagramm ohne Namen mit der Senkrechten bei $c_0 = ${num(c0)}\,\%$ B, rechts die Abkühlkurve dieser Legierung.`,
        steps: [step],
        cards: ABKUEHLUNG,
        resultText: `Abschnitt ${n}: der Abschnitt, in dem ${phrase}.`,
        resultFigure: `wk-ak:${s.id},c${c0}`,
      },
      form: `tippen-ak:${level}:${s.id}:${asked.kind === 'field' ? asked.field.id : `halt-${asked.event.line}`}:${c0 < 50 ? 'links' : 'rechts'}`,
      substance: s.id,
    }
  }
  return null
}

const FIELD_RULES = ['wk-zd-zwei-statt-eine', 'wk-zd-nur-eine-phase', 'wk-zd-seite', 'wk-zd-waagrechte', 'wk-zd-feld-verwechselt']

export const ZUSTAND_TAP_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'tippen-feld',
    part: 'felder-linien',
    weights: { 1: 1, 2: 1 },
    errors: FIELD_RULES,
    generate: (level, rng, ref, focus) => tapFieldTask(level, rng, ref, focus),
  },
  {
    kind: 'tippen-abkuehlkurve',
    part: 'abkuehlkurven',
    weights: { 2: 1, 3: 1 },
    // ohne wk-zd-seite: Auf einer Senkrechten liegt nie das Spiegelbild eines Felds
    errors: ['wk-zd-zwei-statt-eine', 'wk-zd-nur-eine-phase', 'wk-zd-waagrechte', 'wk-zd-feld-verwechselt', 'wk-zd-ak-halt-im-intervall', 'wk-zd-ak-abschnitt'],
    generate: (level, rng, ref, focus) => tapCoolingTask(level, rng, ref, focus),
  },
]
