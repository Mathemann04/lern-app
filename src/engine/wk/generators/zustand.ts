import type { Choice, GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import {
  type CoolingEvent,
  type CoolingKind,
  DIAGRAM_TYPES,
  DIAGRAM_TYPE_NAMES,
  type Diagram,
  type DiagramLine,
  type DiagramType,
  type Field,
  type HorizontalLine,
  LINE_NAMES,
  LINE_NAMES_DATIVE,
  type LineKind,
  PHASE_SYSTEMS,
  type Phase,
  type PhaseId,
  type PhaseSystem,
  coolingEvents,
  diagramOf,
  isCurveLine,
  stateAt,
  temperatureStep,
} from '../phaseDiagram.ts'
import { type WkCalc, type WkGenerator, wkChoices } from './shared.ts'

// Ableseaufgaben im Thema „Zustandsdiagramme lesen“ (M5 Schritt 2b-1, docs/WERKSTOFFKUNDE.md Kapitel 5, Schemata 3, 7, 11
// und 12): Alles liest die Engine aus dem Diagramm (engine/wk/phaseDiagram.ts), die falschen Antworten kommen aus typischen
// Ablesefehlern (errorRulesZustand.ts). Nur erfundene Systeme A–B (Regeln §3): Echte verraten ihren Typ über den Namen, und
// an ihren vereinfachten Linien abgelesene Werte wären nicht echt.
// - typ: Welcher Typ ist das unbeschriftete Diagramm? (Vertiefung: woran erkennt man ihn?)
// - feld: Was liegt bei c₀ und T vor? Grundlagen im beschrifteten Diagramm über die Achsen, Vertiefung im unbeschrifteten
//   mit eingezeichnetem Punkt
// - linie: Wie heißt die hervorgehobene Linie? (Vertiefung)
// - konode: Zusammensetzung einer Phase an der Konode (Vertiefung mit Punkt im beschrifteten Bild, Klausurniveau
//   unbeschriftet über die Achsen, erst das Feld, dann beide Enden)
// - abkuehlkurve: Knicke und Haltepunkte der Abkühlkurve einer Legierung (Vertiefung beschriftet, Klausurniveau ohne Namen)
// - deuten: Klausurniveau, unbeschriftetes Diagramm wie auf dem Aufgabenblatt: Typ, Feld, dann Konode oder Abkühlkurve
// - kurzname: Was bedeutet ein Kurzname wie CuNi25? (Grundlagen)
// - intervall: Klausurniveau, unbeschriftet: An welcher Linie endet die Erstarrung, wie groß ist ΔT = T_Liq − T_Sol? (2b-2)

const T = String.raw
const FELDER = ['wk-zd-felder']
const TYPEN = ['wk-zd-typen']
const KONODE = ['wk-zd-konode']
const ABKUEHLUNG = ['wk-zd-abkuehlkurve']
const BEGRIFFE = ['wk-zd-begriffe']
const ERSTARRUNG = ['wk-zd-erstarrung']

// erfundene Systeme; mit eingezeichnetem Punkt, Linie oder Konode nur solche mit Mischkristallen oder Kristallen (ohne Fe-Pb-Typ)
export const READING_SYSTEMS: readonly PhaseSystem[] = PHASE_SYSTEMS.filter((s) => !s.source)
const SOLID_SYSTEMS = READING_SYSTEMS.filter((s) => s.type !== 'immiscible')

// ---------------------------------------------------------------- Zahlen und Texte

const num = (x: number) => (Number.isInteger(x) ? String(x) : String(Math.round(x * 10) / 10).replace('.', '{,}'))
const pct = (x: number) => T`${num(x)}\,\%`
const deg = (t: number) => T`${num(t)}\,^\circ\mathrm{C}`
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const round5 = (t: number) => Math.round(t / 5) * 5
const pointText = (c: number, t: number) => T`$c_0 = ${pct(c)}$ B und $T = ${deg(t)}$`
const figureId = (s: PhaseSystem, extra: readonly string[]) => [`wk-zd:${s.id}`, ...extra].join(',')
const pointToken = (c: number, t: number) => `p${c}@${t}`

const isLiquid = (p: Phase) => p.id === 'S' || p.id === 'SA' || p.id === 'SB'
const eutecticSystem = (s: PhaseSystem) => s.type === 'eutectic' || s.type === 'eutecticSolubility'

// Bild zum Ergebnis: beschriftet, mit Punkt und (im Zweiphasenfeld) Konode
function resultFigureOf(s: PhaseSystem, c: number, t: number): string {
  const state = stateAt(diagramOf(s), c, t)
  return figureId(s, [pointToken(c, t), ...(state?.phases.length === 2 ? ['konode'] : [])])
}

// ---------------------------------------------------------------- Punkte zum Ablesen

export type Spot = { readonly c: number; readonly t: number; readonly field: Field }
const spotCache = new Map<string, readonly Spot[]>()

// Punkte sicher im Inneren eines Felds: Legierung in 5-%-Schritten, Temperatur auf den Strichen der Achse und dazwischen.
// drawn: Der Punkt ist im Bild eingezeichnet (kleiner Abstand zu den Linien reicht); sonst sucht man ihn selbst über die
// Achsen (großer Abstand, damit kleine Ablesefehler nicht ins Nachbarfeld führen).
export function readingSpots(s: PhaseSystem, drawn: boolean): readonly Spot[] {
  const key = `${s.id}:${drawn}`
  const known = spotCache.get(key)
  if (known) return known
  const d = diagramOf(s)
  const step = temperatureStep(s) / 2
  const range = s.tMax - s.tMin
  // über die Achsen gesucht: halber Strich Toleranz (Regeln §6), mindestens 6 % der Spanne
  const [dc, dt] = drawn ? [2.5, 0.03 * range] : [5, Math.max(0.06 * range, temperatureStep(s) / 2)]
  const out: Spot[] = []
  for (let c = 5; c <= 95; c += 5) {
    for (let t = Math.ceil(s.tMin / step) * step + step; t < s.tMax; t += step) {
      const state = stateAt(d, c, t)
      if (!state) continue
      const around: readonly (readonly [number, number])[] = [
        [c - dc, t],
        [c + dc, t],
        [c, t - dt],
        [c, t + dt],
      ]
      if (around.every(([x, y]) => stateAt(d, x, y)?.field.id === state.field.id)) out.push({ c, t, field: state.field })
    }
  }
  spotCache.set(key, out)
  return out
}

// nächstes andere Feld senkrecht über (dir = 1) bzw. unter (dir = −1) dem Punkt
function neighbourField(d: Diagram, c: number, t: number, dir: 1 | -1): Field | null {
  const s = d.system
  const id = stateAt(d, c, t)?.field.id
  const step = (s.tMax - s.tMin) / 400
  for (let y = t + dir * step; y > s.tMin && y < s.tMax; y += dir * step) {
    const state = stateAt(d, c, y)
    if (state && state.field.id !== id) return state.field
  }
  return null
}

// ---------------------------------------------------------------- Antworten mit Namen in einer Zusatzzeile

type Answer = { readonly key: string; readonly content: string; readonly caption?: string }
export type WrongAnswer = Answer & { readonly rule: string }

const fieldAnswer = (f: Field): Answer => ({ key: f.latex, content: `$${f.latex}$`, caption: f.name })
const phaseAnswer = (p: Phase): Answer => ({ key: p.latex, content: `$${p.latex}$`, caption: p.name })

function choicesOf(rng: Rng, correct: Answer, wrong: readonly WrongAnswer[], focus?: string): Choice[] {
  const captions = new Map([correct, ...wrong].map((a) => [a.content, a.caption]))
  return wkChoices(
    rng,
    correct,
    wrong.map(({ rule, key, content }) => ({ rule, key, content })),
    focus,
  ).map((c) => {
    const caption = captions.get(c.content)
    return caption ? { ...c, caption } : c
  })
}

// ---------------------------------------------------------------- Feld ablesen

// Ablesefehler beim Suchen des Punkts über die Achsen: von rechts gezählt (Spiegelbild), Feld darüber oder darunter
export function locateWrongs(d: Diagram, c: number, t: number): WrongAnswer[] {
  const f = stateAt(d, c, t)!.field
  const out: WrongAnswer[] = []
  const mirror = stateAt(d, 100 - c, t)?.field
  if (mirror && mirror.id !== f.id) out.push({ rule: 'wk-zd-achse-a', ...fieldAnswer(mirror) })
  for (const dir of [1, -1] as const) {
    const n = neighbourField(d, c, t, dir)
    if (n) out.push({ rule: 'wk-zd-hoehe', ...fieldAnswer(n) })
  }
  return out
}

const SIDE: Partial<Readonly<Record<PhaseId, PhaseId>>> = { alpha: 'beta', beta: 'alpha', A: 'B', B: 'A' }
const sameSet = (f: Field, ids: readonly PhaseId[]) => f.phases.length === ids.length && ids.every((id) => f.phases.some((p) => p.id === id))

// Denkfehler beim Deuten eines Felds (der Punkt ist bekannt): nur eine der beiden Phasen, eine zweite Phase im Einphasenfeld,
// Seite (α und β) vertauscht, Seite der eutektischen Waagrechten verwechselt, gemeinsame Schmelze bei Unmischbarkeit
export function conceptWrongs(d: Diagram, c: number, f: Field): WrongAnswer[] {
  const s = d.system
  const out: WrongAnswer[] = []
  const find = (ids: readonly PhaseId[]) => d.fields.find((x) => sameSet(x, ids))
  if (s.type === 'immiscible') {
    if (f.phases.every(isLiquid)) out.push({ rule: 'wk-zd-gemeinsame-schmelze', key: 'S', content: '$S$', caption: 'eine gemeinsame Schmelze' })
    return out
  }
  const ids = f.phases.map((p) => p.id)
  if (ids.length === 2) {
    for (const p of f.phases) {
      const alone = find([p.id])
      out.push({ rule: 'wk-zd-nur-eine-phase', ...(alone ? fieldAnswer(alone) : phaseAnswer(p)) })
    }
    const side = find(ids.map((id) => SIDE[id] ?? id))
    if (side && side.id !== f.id) out.push({ rule: 'wk-zd-seite', ...fieldAnswer(side) })
    // nur, wo die Senkrechte die eutektische Waagrechte trifft
    const horizontal = d.lines.find((l) => l.kind === 'eutectic')
    if ((s.type === 'eutectic' || s.type === 'eutecticSolubility') && horizontal && !isCurveLine(horizontal) && c > horizontal.c1 && c < horizontal.c2) {
      const solid = d.fields.find((x) => x.phases.length === 2 && !x.phases.some(isLiquid))
      const [left, right]: readonly PhaseId[] = s.type === 'eutectic' ? ['A', 'B'] : ['alpha', 'beta']
      const melt = find(['S', c < s.cE ? left : right])
      if (ids.includes('S') && solid) out.push({ rule: 'wk-zd-waagrechte', ...fieldAnswer(solid) })
      if (!ids.includes('S') && melt) out.push({ rule: 'wk-zd-waagrechte', ...fieldAnswer(melt) })
    }
    return out
  }
  const p = f.phases[0]
  if (p.id === 'S') return out
  for (const x of d.fields.filter((y) => y.phases.length === 2 && y.phases.some((q) => q.id === p.id))) out.push({ rule: 'wk-zd-zwei-statt-eine', ...fieldAnswer(x) })
  if (!d.fields.some((x) => x.phases.length === 2 && !x.phases.some(isLiquid))) {
    const latex = T`\mathrm{${s.a}} + \mathrm{${s.b}}`
    out.push({ rule: 'wk-zd-zwei-statt-eine', key: latex, content: `$${latex}$`, caption: `${s.a}- und ${s.b}-Kristalle` })
  }
  const other = SIDE[p.id] ? find([SIDE[p.id]!]) : undefined
  if (other) out.push({ rule: 'wk-zd-seite', ...fieldAnswer(other) })
  return out
}

// Warum das Feld stimmt, in Worten
export function fieldReason(d: Diagram, f: Field): string {
  const s = d.system
  const ids = f.phases.map((p) => p.id)
  if (s.type === 'immiscible') {
    if (f.phases.every(isLiquid)) return 'Über beiden Schmelztemperaturen sind beide Stoffe flüssig, aber nicht gemischt: Zwei getrennte Schmelzen liegen übereinander.'
    const solid = f.phases.find((p) => !isLiquid(p))
    if (solid && f.phases.some(isLiquid)) {
      const other = solid.id === 'A' ? s.b : s.a
      return `Zwischen den beiden Schmelztemperaturen ist ${solid.id === 'A' ? s.a : s.b} schon erstarrt, ${other} noch flüssig.`
    }
    return 'Unter beiden Schmelztemperaturen ist alles fest: Kristalle beider Stoffe liegen nebeneinander vor.'
  }
  if (ids.length === 1 && ids[0] === 'S') return 'Über der Liquidus ist alles flüssig: nur Schmelze.'
  if (ids.length === 1 && s.type === 'lens') return 'Unter der Solidus ist alles fest: Beide Stoffe bilden zusammen ein Gitter, also einen einzigen Mischkristall.'
  if (ids.length === 1) return `Im Randfeld ist ${ids[0] === 'alpha' ? `${s.b} im Gitter von ${s.a}` : `${s.a} im Gitter von ${s.b}`} gelöst: nur ${f.phases[0].name}.`
  if (ids.includes('S')) return `Zwischen Liquidus und Solidus liegen Schmelze und Kristalle nebeneinander vor, hier ${f.name}.`
  if (s.type === 'eutectic') return `Unter der eutektischen Waagrechten ist alles fest, und im Festen lösen sich die Stoffe nicht: ${f.name} liegen nebeneinander vor.`
  return `Zwischen den beiden Solvuslinien liegen zwei Kristallarten nebeneinander vor: ${f.name}.`
}

// Schritt „Was liegt vor?“; mode: located (Punkt über die Achsen suchen, beschriftetes Bild), drawn (Punkt im unbeschrifteten
// Bild), numbers (unbeschriftet, Punkt über die Achsen)
export function fieldStep(rng: Rng, d: Diagram, c: number, t: number, mode: 'located' | 'drawn' | 'numbers', figure: string | undefined, focus?: string): GuidedStep {
  const f = stateAt(d, c, t)!.field
  const wrong =
    mode === 'located'
      ? locateWrongs(d, c, t)
      : mode === 'drawn'
        ? conceptWrongs(d, c, f)
        : [
            ...locateWrongs(d, c, t).filter((w) => w.rule === 'wk-zd-achse-a' || d.system.type === 'immiscible'),
            ...conceptWrongs(d, c, f),
          ]
  const where = mode === 'drawn' ? 'im markierten Punkt' : T`bei ${pointText(c, t)}`
  const lead = mode === 'drawn' ? '' : T`Senkrecht über $c_0 = ${pct(c)}$ und waagrecht bei $T = ${deg(t)}$ liegt der Punkt im Feld $${f.latex}$. `
  return {
    id: 'feld',
    title: 'Feld ablesen',
    question: `Welche Phasen liegen ${where} vor?`,
    choices: choicesOf(rng, fieldAnswer(f), wrong, focus),
    hint:
      mode === 'located'
        ? T`Gehe von $c_0$ auf der waagrechten Achse senkrecht nach oben, bis du auf der Höhe von $T$ bist. Welcher Name steht in diesem Feld?`
        : 'Welche Linien liegen über und unter dem Punkt? Über der Liquidus ist alles flüssig, unter der Solidus alles fest, dazwischen liegen zwei Phasen nebeneinander.',
    explanation: { detailed: `${lead}${fieldReason(d, f)}`, short: `Feld $${f.latex}$: ${f.name}.` },
    established: T`\text{Feld: } ${f.latex}`,
    cards: FELDER,
    ...(figure ? { figure } : {}),
  }
}

function fieldTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  const located = level === 1
  const systems = located ? READING_SYSTEMS : SOLID_SYSTEMS
  for (let attempt = 0; attempt < (focus ? 40 : 1); attempt++) {
    const s = rng.pick(systems)
    const d = diagramOf(s)
    // Vertiefung: nur Punkte mit Kristallen (über der Liquidus ist die Antwort zu leicht)
    const spots = readingSpots(s, !located).filter((p) => located || !p.field.phases.every(isLiquid))
    if (spots.length === 0) continue
    const spot = rng.pick(spots)
    const wrong = located ? locateWrongs(d, spot.c, spot.t) : conceptWrongs(d, spot.c, spot.field)
    if (focus && !wrong.some((w) => w.rule === focus) && attempt < 39) continue
    const figure = located ? figureId(s, []) : figureId(s, ['leer', pointToken(spot.c, spot.t)])
    const step = fieldStep(rng, d, spot.c, spot.t, located ? 'located' : 'drawn', figure, focus)
    if (step.choices.length < 3) return null
    return {
      task: {
        ref,
        instruction: located ? 'Lies im Zustandsdiagramm ab' : 'Deute das Zustandsdiagramm',
        ...(located ? {} : { note: T`Der Punkt markiert die Legierung mit ${pointText(spot.c, spot.t)}. Die Felder haben keine Namen: Überlege, welche Phasen dort vorliegen.` }),
        ...(located ? { functionLatex: T`c_0 = ${pct(spot.c)}\ \mathrm{B}, \quad T = ${deg(spot.t)}` } : {}),
        steps: [step],
        cards: FELDER,
        resultText: T`Bei ${pointText(spot.c, spot.t)}: $${spot.field.latex}$ (${spot.field.name}).`,
        resultFigure: resultFigureOf(s, spot.c, spot.t),
      },
      // Lage der Legierung (links oder rechts) gehört zur Form (docs/PLAN-M5.md, „Abwechslung“)
      form: `feld:${level}:${s.id}:${spot.field.id}:${spot.c < 50 ? 'links' : 'rechts'}`,
      substance: s.id,
    }
  }
  return null
}

// ---------------------------------------------------------------- Typ erkennen

const TYPE_SLUG: Readonly<Record<DiagramType, string>> = {
  immiscible: 'unmischbar',
  lens: 'linse',
  eutectic: 'eutektisch',
  eutecticSolubility: 'rand',
  peritectic: 'peritektisch',
}
export const typeRule = (type: DiagramType) => `wk-zd-typ-${TYPE_SLUG[type]}`

// Merkmal jedes Typs, an dem man ihn im Bild erkennt
export const TYPE_FEATURES: Readonly<Record<DiagramType, string>> = {
  immiscible: 'Zwei Waagrechten bei den Schmelztemperaturen reichen von Achse zu Achse, gebogene Linien fehlen.',
  lens: 'Zwei gebogene Linien bilden eine Linse, eine Waagrechte gibt es nicht.',
  eutectic: 'Die Liquidus fällt von beiden Seiten zu einem tiefsten Punkt, die Waagrechte darunter reicht von Achse zu Achse.',
  eutecticSolubility: 'Die Waagrechte unter beiden Schmelztemperaturen endet vor den Achsen, darunter grenzen Solvuslinien Randfelder ab.',
  peritectic: 'Die Waagrechte liegt zwischen den beiden Schmelztemperaturen, die Liquidus hat keinen tiefsten Punkt.',
}

const typeAnswer = (type: DiagramType): Answer => ({ key: `typ:${type}`, content: cap(DIAGRAM_TYPE_NAMES[type]) })

export function typeStep(rng: Rng, s: PhaseSystem, figure: string | undefined, focus?: string): GuidedStep {
  const wrong = DIAGRAM_TYPES.filter((x) => x !== s.type).map((x) => ({ rule: typeRule(x), ...typeAnswer(x) }))
  return {
    id: 'typ',
    title: 'Typ erkennen',
    question: 'Zu welchem Typ gehört das Zustandsdiagramm?',
    choices: choicesOf(rng, typeAnswer(s.type), wrong, focus),
    hint: 'Achte auf die Waagrechten: Gibt es welche, reichen sie von Achse zu Achse, und liegen sie unter beiden Schmelztemperaturen oder dazwischen? Hat die Liquidus einen tiefsten Punkt?',
    explanation: { detailed: `${TYPE_FEATURES[s.type]} Das Diagramm gehört also zum Typ „${DIAGRAM_TYPE_NAMES[s.type]}“.`, short: TYPE_FEATURES[s.type] },
    established: T`\text{Typ: ${DIAGRAM_TYPE_NAMES[s.type]}}`,
    cards: TYPEN,
    ...(figure ? { figure } : {}),
  }
}

export function featureStep(rng: Rng, s: PhaseSystem, focus?: string): GuidedStep {
  const wrong = DIAGRAM_TYPES.filter((x) => x !== s.type).map((x) => ({ rule: typeRule(x), key: `merkmal:${x}`, content: TYPE_FEATURES[x] }))
  return {
    id: 'merkmal',
    title: 'Woran erkennst du das?',
    question: 'Welches Merkmal im Bild zeigt diesen Typ?',
    choices: choicesOf(rng, { key: `merkmal:${s.type}`, content: TYPE_FEATURES[s.type] }, wrong, focus),
    hint: 'Welche der Aussagen stimmt für das Bild? Prüfe Waagrechten und Liquidus.',
    explanation: { detailed: `Im Bild gilt: ${TYPE_FEATURES[s.type]} Jedes andere Merkmal gehört zu einem anderen Typ.`, short: TYPE_FEATURES[s.type] },
    cards: TYPEN,
  }
}

function typeTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  const s = rng.pick(READING_SYSTEMS)
  const figure = figureId(s, ['leer'])
  const steps = [typeStep(rng, s, figure, focus), ...(level >= 2 ? [featureStep(rng, s, focus)] : [])]
  return {
    task: {
      ref,
      instruction: 'Bestimme den Typ des Zustandsdiagramms',
      note: 'Das Diagramm zeigt ein erfundenes Zweistoffsystem ohne Namen der Felder und Linien.',
      steps,
      cards: TYPEN,
      resultText: `${cap(DIAGRAM_TYPE_NAMES[s.type])}. ${TYPE_FEATURES[s.type]}`,
      resultFigure: figureId(s, []),
    },
    form: `typ:${level}:${s.id}`,
    substance: s.id,
  }
}

// ---------------------------------------------------------------- Linie benennen

const LINE_ANSWER = (kind: LineKind): Answer => ({ key: `linie:${kind}`, content: cap(LINE_NAMES[kind]) })
const LINE_RULE: Partial<Readonly<Record<LineKind, string>>> = {
  liquidus: 'wk-zd-linie-liquidus',
  solidus: 'wk-zd-linie-solidus',
  solvus: 'wk-zd-linie-solvus',
}

// falsche Namen einer Linie: bei gebogenen Linien die anderen gebogenen, bei Waagrechten die andere Waagrechte, Liquidus und
// Solvus (nie „Soliduslinie“: So darf die Waagrechte zwischen ihren Enden heißen, Regeln §4)
export function lineWrongs(kind: LineKind): WrongAnswer[] {
  const curves: readonly LineKind[] = ['liquidus', 'solidus', 'solvus']
  if (curves.includes(kind)) return curves.filter((k) => k !== kind).map((k) => ({ rule: LINE_RULE[k]!, ...LINE_ANSWER(k) }))
  const other: LineKind = kind === 'eutectic' ? 'peritectic' : 'eutectic'
  return [
    { rule: 'wk-zd-eu-peri', ...LINE_ANSWER(other) },
    { rule: 'wk-zd-linie-liquidus', ...LINE_ANSWER('liquidus') },
    { rule: 'wk-zd-linie-solvus', ...LINE_ANSWER('solvus') },
  ]
}

export const LINE_REASON: Readonly<Record<LineKind, string>> = {
  liquidus: 'Sie ist die oberste Linie: Darüber ist alles flüssig, an ihr beginnen beim Abkühlen die ersten Kristalle zu wachsen.',
  solidus: 'Sie trennt die Felder mit Schmelze von den ganz festen Feldern: Unter ihr ist die Legierung erstarrt.',
  solvus: 'Sie liegt ganz im Festen und zeigt, wie viel ein Mischkristall vom zweiten Stoff höchstens lösen kann; jenseits von ihr liegen zwei Kristallarten nebeneinander vor.',
  eutectic: 'Sie liegt unter beiden Schmelztemperaturen, auf ihr erstarrt die letzte Schmelze zu zwei festen Phasen. Weil zwischen ihren Enden die Solidus auf ihr verläuft, heißt sie auch Soliduslinie.',
  peritectic: 'Sie liegt zwischen den beiden Schmelztemperaturen, auf ihr bilden Schmelze und α-Mischkristalle die neue Phase β.',
  melting: 'Sie liegt bei der Schmelztemperatur eines Stoffs.',
}

function lineTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 40 : 1); attempt++) {
    const s = rng.pick(SOLID_SYSTEMS)
    const d = diagramOf(s)
    const line: DiagramLine = rng.pick(d.lines.filter((l) => l.kind !== 'melting'))
    const wrong = lineWrongs(line.kind)
    if (focus && !wrong.some((w) => w.rule === focus) && attempt < 39) continue
    const step: GuidedStep = {
      id: 'linie',
      title: 'Linie benennen',
      question: 'Wie heißt die dick hervorgehobene Linie?',
      choices: choicesOf(rng, LINE_ANSWER(line.kind), wrong, focus),
      hint: 'Welche Felder trennt die Linie? Liegt über oder unter ihr Schmelze?',
      explanation: { detailed: `Das ist die ${LINE_NAMES[line.kind]}. ${LINE_REASON[line.kind]}`, short: `Die ${LINE_NAMES[line.kind]}.` },
      established: T`\text{${cap(LINE_NAMES[line.kind])}}`,
      cards: FELDER,
      figure: figureId(s, ['leer', `l-${line.id}`]),
    }
    if (step.choices.length < 3) return null
    return {
      task: {
        ref,
        instruction: 'Benenne die Linie',
        note: 'Das Diagramm zeigt ein erfundenes Zweistoffsystem ohne Namen der Felder und Linien.',
        steps: [step],
        cards: FELDER,
        resultText: `${cap(LINE_NAMES[line.kind])}. ${LINE_REASON[line.kind]}`,
        resultFigure: figureId(s, []),
      },
      form: `linie:${level}:${s.id}:${line.id}`,
      substance: s.id,
    }
  }
  return null
}

// ---------------------------------------------------------------- Konode

// Phase als Hauptwort für Fragen: „die Schmelze“, „der α-Mischkristall“, „ein A-Kristall“
function phaseNoun(s: PhaseSystem, p: Phase): string {
  if (p.id === 'S') return 'die Schmelze'
  if (p.id === 'alpha' || p.id === 'beta') return `der ${p.symbol}-Mischkristall`
  return `ein ${p.id === 'A' ? s.a : s.b}-Kristall`
}

export const shareText = (v: number) => (v === 0 || v === 100 ? `$${pct(v)}$ B` : `etwa $${pct(v)}$ B`)
const MIN_APART = 10

// Zusammensetzung einer Phase an der Konode: falsch sind das andere Ende, die Legierung selbst und das Spiegelbild. Alle
// Antworten liegen mindestens einen Strich der Achse (10 %) auseinander (Regeln §6).
export function tieWrongs(c0: number, target: number, other: number): { rule: string; value: number }[] {
  const candidates = [
    { rule: 'wk-zd-konode-vertauscht', value: other },
    { rule: 'wk-zd-konode-legierung', value: c0 },
    { rule: 'wk-zd-achse-a', value: 100 - target },
  ]
  const kept: { rule: string; value: number }[] = []
  for (const w of candidates) if ([target, ...kept.map((k) => k.value)].every((v) => Math.abs(v - w.value) >= MIN_APART)) kept.push(w)
  return kept
}

export function tieStep(rng: Rng, d: Diagram, c0: number, t: number, which: 0 | 1, figure: string | undefined, focus?: string): GuidedStep | null {
  const state = stateAt(d, c0, t)
  if (state?.phases.length !== 2) return null
  const s = d.system
  const [target, other] = which === 0 ? state.phases : [state.phases[1], state.phases[0]]
  const value = Math.round(target.c)
  const wrong = tieWrongs(c0, value, Math.round(other.c)).map((w) => ({ rule: w.rule, key: String(w.value), content: shareText(w.value) }))
  const onLine = isLiquid(target.phase) ? 'der Liquidus' : target.c === 0 || target.c === 100 ? 'der Achse des reinen Stoffs' : 'der Solidus bzw. Solvus'
  const symbol = target.phase.latex
  return {
    id: `konode-${target.phase.id}`,
    title: 'Konode',
    question: T`Wie viel B enthält ${phaseNoun(s, target.phase)} bei $T = ${deg(t)}$?`,
    choices: choicesOf(rng, { key: String(value), content: shareText(value) }, wrong, focus),
    hint: 'Zieh durch den Punkt eine Waagrechte bis zu den Grenzen des Felds und lote ihre Enden auf die Achse. An welchem Ende liegt diese Phase?',
    explanation: {
      detailed: T`Die Konode bei $T = ${deg(t)}$ reicht von etwa $${pct(Math.round(state.phases[0].c))}$ bis $${pct(Math.round(state.phases[1].c))}$ B. $${symbol}$ liegt an dem Ende auf ${onLine}: $c_{${symbol}} \approx ${pct(value)}$ B. Die Legierung selbst ($c_0 = ${pct(c0)}$) liegt dazwischen.`,
      short: T`$c_{${symbol}} \approx ${pct(value)}$ B, am Ende auf ${onLine}.`,
    },
    established: T`c_{${symbol}} \approx ${pct(value)}`,
    cards: KONODE,
    ...(figure ? { figure } : {}),
  }
}

// Punkte in Zweiphasenfeldern, bei denen mindestens zwei falsche Werte bleiben
const tieCache = new Map<string, readonly Spot[]>()
export function tieSpots(s: PhaseSystem, drawn: boolean): readonly Spot[] {
  const key = `${s.id}:${drawn}`
  const known = tieCache.get(key)
  if (known) return known
  const d = diagramOf(s)
  const spots = readingSpots(s, drawn).filter((p) => {
    const state = stateAt(d, p.c, p.t)
    if (state?.phases.length !== 2) return false
    return state.phases.every((ph, i) => tieWrongs(p.c, Math.round(ph.c), Math.round(state.phases[1 - i].c)).length >= 2)
  })
  tieCache.set(key, spots)
  return spots
}

function tieTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  const exam = level === 3
  for (let attempt = 0; attempt < (focus ? 40 : 3); attempt++) {
    const s = rng.pick(SOLID_SYSTEMS)
    const d = diagramOf(s)
    const spots = tieSpots(s, !exam)
    if (spots.length === 0) continue
    const spot = rng.pick(spots)
    const which: 0 | 1 = rng.chance(0.5) ? 0 : 1
    if (exam) {
      // erst das Feld (unbeschriftet, Punkt selbst suchen), dann beide Enden
      const figure = figureId(s, ['leer'])
      // jeder Schritt zeigt das Diagramm, man liest in jedem darin ab
      const steps = [fieldStep(rng, d, spot.c, spot.t, 'numbers', figure, focus), tieStep(rng, d, spot.c, spot.t, 0, figure, focus), tieStep(rng, d, spot.c, spot.t, 1, figure, focus)]
      if (steps.some((x) => !x || x.choices.length < 3)) continue
      if (focus && !steps.some((x) => x!.choices.some((ch) => ch.errorRuleId === focus)) && attempt < 39) continue
      return tieCalc(level, ref, s, spot, steps as GuidedStep[], 'Lies Phasen und Konode ab', T`Eine Legierung mit ${pointText(spot.c, spot.t)}. Das Diagramm hat keine Namen der Felder und Linien.`)
    }
    const step = tieStep(rng, d, spot.c, spot.t, which, figureId(s, [pointToken(spot.c, spot.t)]), focus)
    if (!step || step.choices.length < 3) continue
    if (focus && !step.choices.some((ch) => ch.errorRuleId === focus) && attempt < 39) continue
    return tieCalc(level, ref, s, spot, [step], 'Lies an der Konode ab', T`Der Punkt markiert die Legierung mit ${pointText(spot.c, spot.t)} im Feld $${spot.field.latex}$.`)
  }
  return null
}

function tieCalc(level: Level, ref: TaskRef, s: PhaseSystem, spot: Spot, steps: GuidedStep[], instruction: string, note: string): WkCalc {
  const state = stateAt(diagramOf(s), spot.c, spot.t)!
  const ends = state.phases.map((p) => T`c_{${p.phase.latex}} \approx ${pct(Math.round(p.c))}`).join(T`, \quad `)
  return {
    task: {
      ref,
      instruction,
      note,
      ...(level === 3 ? { functionLatex: T`c_0 = ${pct(spot.c)}\ \mathrm{B}, \quad T = ${deg(spot.t)}` } : {}),
      steps,
      cards: KONODE,
      resultText: T`Im Feld $${spot.field.latex}$ reicht die Konode von Ende zu Ende: $${ends}$ (in Gew.-% B).`,
      resultFigure: resultFigureOf(s, spot.c, spot.t),
    },
    form: `konode:${level}:${s.id}:${spot.field.id}:${spot.c < 50 ? 'links' : 'rechts'}:${steps.length === 1 ? steps[0].id : 'beide'}`,
    substance: s.id,
  }
}

// ---------------------------------------------------------------- Abkühlkurve

const EVENT_NAMES: Readonly<Record<CoolingKind, string>> = { knick: 'Knick', halt: 'Haltepunkt', schwach: 'schwacher Knick' }
export const coolingText = (seq: readonly CoolingKind[]) => cap(seq.map((k) => EVENT_NAMES[k]).join(' → '))
const coolingLatex = (seq: readonly CoolingKind[]) => seq.map((k, i) => T`\text{${i === 0 ? cap(EVENT_NAMES[k]) : EVENT_NAMES[k]}}`).join(T` \to `)

// falsche Abkühlkurven aus typischen Fehlern (Schema 7 und Fallen in docs/WERKSTOFFKUNDE.md, Kapitel 5)
export function coolingWrongs(s: PhaseSystem, seq: readonly CoolingKind[]): { rule: string; seq: CoolingKind[] }[] {
  const out: { rule: string; seq: CoolingKind[] }[] = []
  const rest = seq.slice(2)
  const withoutWeak = seq.filter((k) => k !== 'schwach')
  if (s.type === 'immiscible') {
    out.push({ rule: 'wk-zd-gemeinsame-schmelze', seq: ['knick', 'knick'] }, { rule: 'wk-zd-gemeinsame-schmelze', seq: ['halt'] })
    return out
  }
  if (seq.length === 1 && seq[0] === 'halt') {
    out.push({ rule: 'wk-zd-ak-eutektisch-mit-knick', seq: ['knick', 'halt'] }, { rule: 'wk-zd-ak-waagrechte-uebersehen', seq: ['knick', 'knick'] })
    out.push({ rule: 'wk-zd-ak-solvus-erfunden', seq: ['halt', 'schwach'] })
    return out
  }
  if (seq[0] === 'knick' && seq[1] === 'knick') {
    if (eutecticSystem(s)) out.push({ rule: 'wk-zd-ak-eutektikum-ohne-waagrechte', seq: ['knick', 'halt'] })
    out.push({ rule: 'wk-zd-ak-halt-im-intervall', seq: ['halt', ...rest] })
    out.push({ rule: 'wk-zd-ak-halt-im-intervall', seq: ['knick', 'halt', ...rest] })
  }
  if (seq[0] === 'knick' && seq[1] === 'halt') {
    out.push({ rule: 'wk-zd-ak-primaer-vergessen', seq: ['halt', ...rest] })
    out.push({ rule: 'wk-zd-ak-waagrechte-uebersehen', seq: ['knick', 'knick', ...rest] })
    out.push({ rule: 'wk-zd-ak-primaer-vergessen', seq: ['halt', 'halt', ...rest] })
  }
  if (withoutWeak.length < seq.length) out.push({ rule: 'wk-zd-ak-solvus-vergessen', seq: withoutWeak })
  else out.push({ rule: 'wk-zd-ak-solvus-erfunden', seq: [...seq, 'schwach'] })
  return out
}

// Ereignis der Abkühlkurve in Worten
function eventText(d: Diagram, e: CoolingEvent, only: boolean): string {
  const s = d.system
  const at = e.kind === 'halt' ? T`Bei $${deg(e.t)}$` : T`Bei etwa $${deg(round5(e.t))}$`
  const below = d.fields.find((f) => f.id === e.below)
  const then = below ? `; darunter liegen ${below.name} vor` : ''
  if (e.line === 'liquidus') return `${at} erreicht die Senkrechte die Liquidus: Knick, die ersten Kristalle bilden sich${then}.`
  if (e.line === 'solvus') return `${at} schneidet sie die Solvus: schwacher Knick, eine zweite Kristallart beginnt sich auszuscheiden.`
  if (e.line === 'eutectic') return only ? `${at} trifft sie die Liquidus genau im eutektischen Punkt: Haltepunkt, die ganze Schmelze erstarrt bei dieser Temperatur als Eutektikum.` : `${at} liegt sie auf der eutektischen Waagrechten: Haltepunkt, die Restschmelze erstarrt als Eutektikum.`
  if (e.line === 'peritectic') return `${at} liegt sie auf der peritektischen Waagrechten: Haltepunkt, aus Schmelze und α-Mischkristallen bildet sich β.`
  if (e.line === 'melting') return `${at} erstarrt ${Math.abs(e.t - s.tA) < 1e-6 ? s.a : s.b} für sich: Haltepunkt.`
  return `${at} erreicht sie die Solidus: Knick, die Legierung ist ganz erstarrt${then}.`
}

// Ereignisse der Abkühlkurve einer Legierung in Worten, von oben nach unten (auch für Lernkarten)
export function coolingLines(d: Diagram, c0: number): string[] {
  const events = coolingEvents(d, c0)
  return events.map((e) => eventText(d, e, events.length === 1))
}

// Legierungen für Abkühlkurven: 5-%-Schritte, nicht knapp neben besonderen Zusammensetzungen (genau c_E ist erlaubt), und die
// Ereignisse liegen weit genug auseinander, um sie im Bild zu unterscheiden
const alloyCache = new Map<string, readonly number[]>()
export function coolingAlloys(s: PhaseSystem): readonly number[] {
  const known = alloyCache.get(s.id)
  if (known) return known
  const special: number[] =
    s.type === 'eutectic'
      ? [s.cE]
      : s.type === 'eutecticSolubility'
        ? [s.cE, s.alphaMax, s.betaMax, s.alphaMin, s.betaMin]
        : s.type === 'peritectic'
          ? [s.alphaP, s.betaP, s.liquidP, s.alphaMin, s.betaMin]
          : []
  const exact = eutecticSystem(s) && 'cE' in s ? s.cE : null
  const d = diagramOf(s)
  const out: number[] = []
  for (let c = 5; c <= 95; c += 5) {
    if (c !== exact && special.some((x) => Math.abs(x - c) < 2.5)) continue
    const temps = coolingEvents(d, c).map((e) => e.t)
    if (temps.length === 0) continue
    if (temps.some((t, i) => i > 0 && temps[i - 1] - t < 0.04 * (s.tMax - s.tMin))) continue
    out.push(c)
  }
  alloyCache.set(s.id, out)
  return out
}

export function coolingStep(rng: Rng, d: Diagram, c0: number, figure: string | undefined, focus?: string): GuidedStep | null {
  const events = coolingEvents(d, c0)
  const seq = events.map((e) => e.kind)
  const correct = { key: coolingText(seq), content: coolingText(seq) }
  const wrong = coolingWrongs(d.system, seq).map((w) => ({ rule: w.rule, key: coolingText(w.seq), content: coolingText(w.seq) }))
  const choices = choicesOf(rng, correct, wrong, focus)
  if (choices.length < 3) return null
  const lines = coolingLines(d, c0)
  return {
    id: 'abkuehlkurve',
    title: 'Abkühlkurve',
    question: T`Was zeigt die Abkühlkurve der Legierung mit $c_0 = ${pct(c0)}$ B beim langsamen Abkühlen aus der Schmelze?`,
    choices,
    hint: 'Zieh bei der Legierung eine Senkrechte von oben nach unten. An gebogenen Linien knickt die Kurve, auf einer Waagrechten bleibt die Temperatur stehen, an einer Solvus knickt sie nur schwach.',
    explanation: { detailed: `Von oben nach unten: ${lines.join(' ')}`, short: `${coolingText(seq)}.` },
    established: coolingLatex(seq),
    cards: ABKUEHLUNG,
    ...(figure ? { figure } : {}),
  }
}

function coolingTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 40 : 3); attempt++) {
    const s = rng.pick(READING_SYSTEMS)
    const alloys = coolingAlloys(s)
    if (alloys.length === 0) continue
    const c0 = rng.pick(alloys)
    const d = diagramOf(s)
    const step = coolingStep(rng, d, c0, figureId(s, level === 3 ? ['leer'] : []), focus)
    if (!step) continue
    if (focus && !step.choices.some((ch) => ch.errorRuleId === focus) && attempt < 39) continue
    const seq = coolingEvents(d, c0).map((e) => e.kind)
    return {
      task: {
        ref,
        instruction: 'Lies die Abkühlkurve aus dem Diagramm ab',
        note: level === 3 ? 'Das Diagramm hat keine Namen der Felder und Linien.' : 'Die Namen der Felder und die Farben der Linien helfen beim Ablesen.',
        steps: [step],
        cards: ABKUEHLUNG,
        resultText: T`Abkühlkurve bei $c_0 = ${pct(c0)}$ B: ${coolingText(seq)}.`,
        // Abkühlkurve als Bild neben dem Diagramm (Schritt 2c-1)
        resultFigure: `wk-ak:${s.id},c${c0}`,
      },
      form: `abkuehlkurve:${level}:${s.id}:${seq.join('-')}:${c0 < 50 ? 'links' : 'rechts'}`,
      substance: s.id,
    }
  }
  return null
}

// ---------------------------------------------------------------- Temperaturen ablesen (Beginn und Ende der Erstarrung)

// Beginn und Ende der Erstarrung einer Legierung: das erste Ereignis beim Abkühlen und das, unter dem keine Schmelze mehr ist
export function solidification(d: Diagram, c0: number): { readonly start: CoolingEvent; readonly end: CoolingEvent } | null {
  const events = coolingEvents(d, c0)
  const end = events.find((e) => {
    const below = d.fields.find((f) => f.id === e.below)
    return below !== undefined && !below.phases.some(isLiquid)
  })
  return events.length > 0 && end && end !== events[0] ? { start: events[0], end } : null
}

// abgelesene Temperatur: auf einer Waagrechten genau, an gebogenen Linien auf 10 °C gerundet
const readT = (e: CoolingEvent) => (e.kind === 'halt' ? e.t : Math.round(e.t / 10) * 10)
const tempText = (e: CoolingEvent) => (e.kind === 'halt' ? `$${deg(e.t)}$` : `etwa $${deg(readT(e))}$`)

// falsche Temperaturen: die andere Grenze (Liquidus und Solidus vertauscht), dieselbe Grenze beim Spiegelbild der Legierung,
// beim Beginn die Schmelztemperatur des reinen Stoffs dieser Seite; alle mindestens einen Strich der Achse auseinander
export function temperatureWrongs(d: Diagram, c0: number, which: 'beginn' | 'ende'): { rule: string; event: CoolingEvent }[] {
  const s = d.system
  const own = solidification(d, c0)
  const mirror = solidification(d, 100 - c0)
  if (!own) return []
  const asked = which === 'beginn' ? own.start : own.end
  const pure: CoolingEvent = { t: c0 < 50 ? s.tA : s.tB, kind: 'halt', line: 'melting', above: null, below: null }
  const candidates = [
    { rule: 'wk-zd-liquidus-solidus', event: which === 'beginn' ? own.end : own.start },
    ...(mirror ? [{ rule: 'wk-zd-achse-a', event: which === 'beginn' ? mirror.start : mirror.end }] : []),
    ...(which === 'beginn' ? [{ rule: 'wk-zd-schmelzpunkt-rein', event: pure }] : []),
  ]
  const step = temperatureStep(s)
  const kept: { rule: string; event: CoolingEvent }[] = []
  for (const w of candidates) if ([asked, ...kept.map((k) => k.event)].every((e) => Math.abs(readT(e) - readT(w.event)) >= step)) kept.push(w)
  return kept
}

function temperatureTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 40 : 3); attempt++) {
    const s = rng.pick(SOLID_SYSTEMS)
    const d = diagramOf(s)
    const c0 = rng.pick(coolingAlloys(s))
    const own = solidification(d, c0)
    if (!own) continue
    const which = rng.chance(0.5) ? 'beginn' : 'ende'
    const asked = which === 'beginn' ? own.start : own.end
    const wrong = temperatureWrongs(d, c0, which).map((w) => ({ rule: w.rule, key: String(readT(w.event)), content: tempText(w.event) }))
    if (wrong.length < 2) continue
    if (focus && !wrong.some((w) => w.rule === focus) && attempt < 39) continue
    const question = which === 'beginn' ? 'Bei welcher Temperatur beginnt sie beim Abkühlen zu erstarren?' : 'Bei welcher Temperatur ist sie beim Abkühlen ganz erstarrt?'
    const where = which === 'beginn' ? 'die Liquidus' : asked.kind === 'halt' ? `die ${asked.line === 'peritectic' ? 'peritektische' : 'eutektische'} Waagrechte` : 'die Solidus'
    const step: GuidedStep = {
      id: 'temperatur',
      title: which === 'beginn' ? 'Beginn der Erstarrung' : 'Ende der Erstarrung',
      question: T`Legierung mit $c_0 = ${pct(c0)}$ B: ${question}`,
      choices: choicesOf(rng, { key: String(readT(asked)), content: tempText(asked) }, wrong, focus),
      hint: `Gehe bei $c_0$ senkrecht nach oben. Welche Linie trifft die Senkrechte beim Abkühlen ${which === 'beginn' ? 'zuerst' : 'dort, wo die letzte Schmelze verschwindet'}? Lies ihre Höhe auf der Temperaturachse ab.`,
      explanation: {
        detailed: T`Die Senkrechte bei $c_0 = ${pct(c0)}$ trifft ${where} bei ${tempText(asked)}. Über der Liquidus ist die Legierung ganz flüssig, zwischen Liquidus und Solidus breiig, darunter fest: Die Erstarrung läuft von ${tempText(own.start)} bis ${tempText(own.end)}.`,
        short: `${cap(where)} bei ${tempText(asked)}.`,
      },
      established: T`T_\text{${which === 'beginn' ? 'Liq' : 'Sol'}} ${asked.kind === 'halt' ? '=' : String.raw`\approx`} ${deg(readT(asked))}`,
      cards: FELDER,
      figure: figureId(s, []),
    }
    if (step.choices.length < 3) continue
    return {
      task: {
        ref,
        instruction: 'Lies die Temperatur im Zustandsdiagramm ab',
        note: 'Die Namen der Felder und die Farben der Linien helfen beim Ablesen.',
        steps: [step],
        cards: FELDER,
        resultText: T`Die Legierung mit $c_0 = ${pct(c0)}$ B erstarrt von ${tempText(own.start)} bis ${tempText(own.end)}.`,
        resultFigure: figureId(s, []),
      },
      form: `temperatur:${level}:${s.id}:${which}:${c0 < 50 ? 'links' : 'rechts'}`,
      substance: s.id,
    }
  }
  return null
}

// ---------------------------------------------------------------- Erstarrungsintervall (Klausurniveau, Schritt 2b-2)

// Erst die Linie, an der die letzte Schmelze erstarrt (Antworten sind Namen von Linien, so gibt es keine Ablesetoleranz),
// dann ΔT = T_Liq − T_Sol als Zahl. Getrennte Fragen nach Beginn und Ende als Temperatur gingen selten: Ihre falschen
// Antworten liegen meist näher als einen Strich der Achse an der richtigen (Regeln §6).

// Linie, an der die Erstarrung endet: die Waagrechte, wenn auf ihr die letzte Schmelze erstarrt, sonst die Solidus
const endLineOf = (end: CoolingEvent): LineKind => (end.kind === 'halt' ? end.line : 'solidus')

// falsche Linien für das Ende: die Liquidus (Beginn und Ende vertauscht), die Solvus (liegt schon im Festen), bei einem Ende
// auf der Solidus die Waagrechte des Systems (oder die eutektische, wenn es keine hat), bei einem Ende auf einer Waagrechten
// die andere Waagrechte; nie „Soliduslinie“ bei einer Waagrechten (so darf sie zwischen ihren Enden heißen, Regeln §4)
export function endLineWrongs(s: PhaseSystem, end: LineKind): WrongAnswer[] {
  const horizontal = diagramOf(s).lines.find((l) => !isCurveLine(l) && l.kind !== 'melting')?.kind ?? 'eutectic'
  const out: WrongAnswer[] = [
    { rule: 'wk-zd-ende-liquidus', ...LINE_ANSWER('liquidus') },
    { rule: 'wk-zd-ende-solvus', ...LINE_ANSWER('solvus') },
  ]
  if (end === 'solidus') out.push({ rule: 'wk-zd-ende-waagrechte', ...LINE_ANSWER(horizontal) })
  else out.push({ rule: 'wk-zd-eu-peri', ...LINE_ANSWER(end === 'eutectic' ? 'peritectic' : 'eutectic') })
  return out
}

// falsche Erstarrungsintervalle aus typischen Fehlern, alle mindestens einen Strich der Temperaturachse von der Lösung und
// voneinander entfernt (ΔT gilt wie eine abgelesene Temperatur): null wegen des Haltepunkts, Schmelztemperatur des reinen
// Stoffs statt der Liquidus, Spiegelbild der Legierung, Solvus oder eine Waagrechte, die nicht das Ende ist, als Ende, eine
// der beiden Temperaturen statt der Differenz; zuletzt die Differenz wie eine Temperatur in Kelvin umgerechnet und Liquidus
// und Solidus vertauscht (negativ). Die Aufgabe nimmt die ersten drei (EASY_INTERVAL_RULES nur, wenn sonst nichts bleibt).
export function intervalWrongs(d: Diagram, c0: number): { rule: string; value: number }[] {
  const s = d.system
  const own = solidification(d, c0)
  if (!own) return []
  const [liq, sol] = [readT(own.start), readT(own.end)]
  const dT = liq - sol
  const mirror = solidification(d, 100 - c0)
  const solvus = coolingEvents(d, c0).find((e) => e.kind === 'schwach' && e.t < own.end.t)
  const horizontal = d.lines.find((l): l is HorizontalLine => !isCurveLine(l) && l.kind !== 'melting' && l.t < own.start.t && Math.abs(l.t - own.end.t) > 1)
  // Schmelztemperatur des reinen Stoffs dieser Seite statt der Liquidus, nur wenn sie über dem Ende der Erstarrung liegt
  const pure = c0 < 50 ? s.tA : s.tB
  // Fehler beim Ablesen zuerst; „273 dazu“ und das negative Intervall gibt es immer, sie füllen auf
  const candidates = [
    ...(own.start.kind === 'knick' && own.end.kind === 'halt' ? [{ rule: 'wk-zd-intervall-null', value: 0 }] : []),
    ...(pure > sol ? [{ rule: 'wk-zd-schmelzpunkt-rein', value: pure - sol }] : []),
    ...(mirror ? [{ rule: 'wk-zd-achse-a', value: readT(mirror.start) - readT(mirror.end) }] : []),
    ...(solvus ? [{ rule: 'wk-zd-ende-solvus', value: liq - readT(solvus) }] : []),
    ...(horizontal ? [{ rule: 'wk-zd-ende-waagrechte', value: liq - horizontal.t }] : []),
    { rule: 'wk-zd-intervall-temperatur', value: liq },
    { rule: 'wk-zd-intervall-temperatur', value: sol },
    { rule: 'wk-zd-intervall-kelvin', value: dT + 273 },
    { rule: 'wk-zd-liquidus-solidus', value: -dT },
  ]
  const step = temperatureStep(s)
  const kept: { rule: string; value: number }[] = []
  for (const w of candidates) if ([dT, ...kept.map((k) => k.value)].every((v) => Math.abs(v - w.value) >= step)) kept.push(w)
  return kept
}

const kelvin = (v: number) => T`${num(v)}\,\mathrm{K}`

// leicht zu erkennende falsche Intervalle (negativ, „273 dazu“): nur, wenn es zu wenige andere gibt; jede Aufgabe hat
// mindestens einen falschen Wert aus einem anderen Fehler (sonst ließe sich die Lösung ohne Ablesen finden)
const EASY_INTERVAL_RULES: ReadonlySet<string> = new Set(['wk-zd-intervall-kelvin', 'wk-zd-liquidus-solidus'])

// Weg der Senkrechten bis zum Ende der Erstarrung in Worten, ohne Temperaturen (die braucht erst der nächste Schritt)
function endReason(d: Diagram, c0: number, end: CoolingEvent): string {
  const line = endLineOf(end)
  const events = coolingEvents(d, c0)
  const parts = ['Gehe bei $c_0$ von oben nach unten: Zuerst trifft die Senkrechte die Liquidus, dort beginnt die Erstarrung.']
  for (const e of events.filter((x) => x.kind === 'halt' && x.t > end.t)) {
    parts.push(`Auf der ${LINE_NAMES_DATIVE[e.line]} wird nur ein Teil der Schmelze umgesetzt; darunter ist noch Schmelze da.`)
  }
  const horizontal = d.lines.find((l): l is HorizontalLine => !isCurveLine(l) && l.kind !== 'melting')
  if (line === 'solidus' && horizontal && (c0 < horizontal.c1 || c0 > horizontal.c2)) parts.push(`Die ${LINE_NAMES[horizontal.kind]} reicht nicht bis zu dieser Legierung.`)
  parts.push(`Ganz erstarrt ist die Legierung an der ${LINE_NAMES_DATIVE[line]}: Darunter liegt keine Schmelze mehr.`)
  if (events.some((x) => x.kind === 'schwach' && x.t < end.t)) parts.push('Die Solvus darunter liegt schon im Festen; dort beginnt nur eine Ausscheidung.')
  return parts.join(' ')
}

// Erstarrungsintervall einer Legierung in Zeilen (für Lernkarten), abgelesen wie in der Aufgabe
export function intervalLines(d: Diagram, c0: number): { label: string; latex?: string }[] {
  const own = solidification(d, c0)
  if (!own) return []
  const [liq, sol] = [readT(own.start), readT(own.end)]
  return [
    { label: `Beginn an der Liquidus: ${tempText(own.start)}` },
    { label: `Ende an der ${LINE_NAMES_DATIVE[endLineOf(own.end)]}: ${tempText(own.end)}` },
    { label: 'Erstarrungsintervall', latex: T`\Delta T = T_\text{Liq} - T_\text{Sol} \approx ${num(liq)}\,^\circ\mathrm{C} - ${num(sol)}\,^\circ\mathrm{C} = ${kelvin(liq - sol)}` },
  ]
}

// Schritte „Ende der Erstarrung“ und „Erstarrungsintervall“ einer Legierung (auch für Klausuraufgabe 9, Schritt 3c); null, wenn
// sich das Intervall nicht sicher ablesen lässt, zu wenige falsche Werte bleiben oder ein Schritt weniger als drei Antworten hat
export function intervalSteps(rng: Rng, d: Diagram, c0: number, figure: string | undefined, focus?: string): readonly [GuidedStep, GuidedStep] | null {
  const s = d.system
  const own = solidification(d, c0)
  if (!own) return null
  const [liq, sol] = [readT(own.start), readT(own.end)]
  const dT = liq - sol
  // kleine Intervalle ließen sich nicht sicher ablesen
  if (dT < temperatureStep(s) / 2) return null
  const end = endLineOf(own.end)
  const allWrong = intervalWrongs(d, c0)
  if (!allWrong.some((w) => !EASY_INTERVAL_RULES.has(w.rule))) return null
  // gefragter Fehler zuerst, sonst die ersten drei: schwer zu erkennende vor den leichten
  const wrongValues = [...allWrong.filter((w) => w.rule === focus), ...allWrong.filter((w) => w.rule !== focus)].slice(0, 3)
  if (wrongValues.length < 2) return null
  const legierung = T`Legierung mit $c_0 = ${pct(c0)}$ B`
  // T_Liq liegt an einer gebogenen Linie und ist deshalb gerundet abgelesen
  const sign = T`\approx`
  const endStep: GuidedStep = {
    id: 'ende',
    title: 'Ende der Erstarrung',
    question: `${legierung}: An welcher Linie ist sie beim Abkühlen ganz erstarrt?`,
    choices: choicesOf(rng, LINE_ANSWER(end), endLineWrongs(s, end), focus),
    hint: 'Gehe bei $c_0$ senkrecht von oben nach unten. Unter welcher Linie liegt keine Schmelze mehr? Trifft die Senkrechte eine Waagrechte, prüfe, ob darunter noch Schmelze übrig ist.',
    explanation: {
      detailed: endReason(d, c0, own.end),
      short: `An der ${LINE_NAMES_DATIVE[end]}.`,
    },
    established: T`\text{Ende an der ${LINE_NAMES_DATIVE[end]}}`,
    cards: ERSTARRUNG,
    ...(figure ? { figure } : {}),
  }
  const intervalStep: GuidedStep = {
    id: 'intervall',
    title: 'Erstarrungsintervall',
    question: T`Wie groß ist das Erstarrungsintervall $\Delta T$ der ${legierung}?`,
    choices: choicesOf(
      rng,
      { key: String(dT), content: `$${kelvin(dT)}$` },
      wrongValues.map((w) => ({ rule: w.rule, key: String(w.value), content: `$${kelvin(w.value)}$` })),
      focus,
    ),
    hint: T`Lies ab, wo die Senkrechte bei $c_0$ die Liquidus trifft ($T_\text{Liq}$) und wo die Erstarrung endet ($T_\text{Sol}$). Das Intervall ist der Abstand dazwischen.`,
    explanation: {
      detailed: T`Die Erstarrung beginnt an der Liquidus bei ${tempText(own.start)} und endet an der ${LINE_NAMES_DATIVE[end]} bei ${tempText(own.end)}: $\Delta T = T_\text{Liq} - T_\text{Sol} ${sign} ${num(liq)}\,^\circ\mathrm{C} - ${num(sol)}\,^\circ\mathrm{C} = ${kelvin(dT)}$. Eine Temperaturdifferenz ist in Kelvin genauso groß wie in Grad Celsius.`,
      short: T`$\Delta T ${sign} ${num(liq)}\,^\circ\mathrm{C} - ${num(sol)}\,^\circ\mathrm{C} = ${kelvin(dT)}$.`,
    },
    established: T`\Delta T = T_\text{Liq} - T_\text{Sol} ${sign} ${kelvin(dT)}`,
    cards: ERSTARRUNG,
    ...(figure ? { figure } : {}),
  }
  return endStep.choices.length < 3 || intervalStep.choices.length < 3 ? null : [endStep, intervalStep]
}

function intervalTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 40 : 3); attempt++) {
    const s = rng.pick(SOLID_SYSTEMS)
    const d = diagramOf(s)
    const c0 = rng.pick(coolingAlloys(s))
    const steps = intervalSteps(rng, d, c0, figureId(s, ['leer']), focus)
    if (!steps) continue
    const own = solidification(d, c0)!
    const [liq, sol] = [readT(own.start), readT(own.end)]
    const dT = liq - sol
    const end = endLineOf(own.end)
    const legierung = T`Legierung mit $c_0 = ${pct(c0)}$ B`
    const sign = T`\approx`
    if (focus && !steps.some((x) => x.choices.some((ch) => ch.errorRuleId === focus)) && attempt < 39) continue
    return {
      task: {
        ref,
        instruction: 'Bestimme das Erstarrungsintervall',
        note: 'Das Diagramm hat keine Namen der Felder und Linien.',
        functionLatex: T`c_0 = ${pct(c0)}\ \mathrm{B}`,
        steps: [...steps],
        cards: ERSTARRUNG,
        resultText: T`Die ${legierung} erstarrt von ${tempText(own.start)} bis ${tempText(own.end)} (${LINE_NAMES[end]}): $\Delta T ${sign} ${kelvin(dT)}$.`,
        resultFigure: figureId(s, []),
      },
      form: `intervall:${level}:${s.id}:${end}:${c0 < 50 ? 'links' : 'rechts'}`,
      substance: s.id,
    }
  }
  return null
}

// ---------------------------------------------------------------- Deuten wie auf dem Aufgabenblatt (Klausurniveau)

function interpretTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 40 : 3); attempt++) {
    const s = rng.pick(READING_SYSTEMS)
    const d = diagramOf(s)
    const spots = readingSpots(s, false).filter((p) => !p.field.phases.every(isLiquid) || s.type === 'immiscible')
    if (spots.length === 0) continue
    const spot = rng.pick(spots)
    const figure = figureId(s, ['leer'])
    const third =
      spot.field.phases.length === 2 && s.type !== 'immiscible' && tieSpots(s, false).some((p) => p.c === spot.c && p.t === spot.t)
        ? tieStep(rng, d, spot.c, spot.t, rng.chance(0.5) ? 0 : 1, figure, focus)
        : coolingAlloys(s).includes(spot.c)
          ? coolingStep(rng, d, spot.c, figure, focus)
          : null
    if (!third) continue
    const steps = [typeStep(rng, s, figure, focus), fieldStep(rng, d, spot.c, spot.t, 'numbers', figure, focus), third]
    if (steps.some((x) => x.choices.length < 3)) continue
    if (focus && !steps.some((x) => x.choices.some((ch) => ch.errorRuleId === focus)) && attempt < 39) continue
    return {
      task: {
        ref,
        instruction: 'Deute das unbeschriftete Zustandsdiagramm',
        note: T`Ein erfundenes Zweistoffsystem ohne Namen der Felder und Linien. Betrachte die Legierung mit ${pointText(spot.c, spot.t)}.`,
        functionLatex: T`c_0 = ${pct(spot.c)}\ \mathrm{B}, \quad T = ${deg(spot.t)}`,
        steps,
        cards: [...TYPEN, ...FELDER, ...(third.id === 'abkuehlkurve' ? ABKUEHLUNG : KONODE)],
        resultText: T`${cap(DIAGRAM_TYPE_NAMES[s.type])}; bei ${pointText(spot.c, spot.t)} liegt $${spot.field.latex}$ vor (${spot.field.name}).`,
        resultFigure: resultFigureOf(s, spot.c, spot.t),
      },
      form: `deuten:${level}:${s.id}:${spot.field.id}:${spot.c < 50 ? 'links' : 'rechts'}:${third.id.startsWith('konode') ? 'konode' : 'abkuehlkurve'}`,
      substance: s.id,
    }
  }
  return null
}

// ---------------------------------------------------------------- Kurznamen

const ELEMENT_NAMES: Readonly<Record<string, string>> = {
  Ag: 'Silber',
  Al: 'Aluminium',
  Bi: 'Bismut',
  Cd: 'Cadmium',
  Cr: 'Chrom',
  Cu: 'Kupfer',
  Mg: 'Magnesium',
  Ni: 'Nickel',
  Pb: 'Blei',
  Si: 'Silicium',
  Sn: 'Zinn',
  Zn: 'Zink',
}

// Grundmetall, zweites Element und übliche Anteile (immer unter 50 %, damit das Grundmetall der Hauptbestandteil ist)
export const ALLOY_NAMES: readonly { readonly base: string; readonly add: string; readonly shares: readonly number[] }[] = [
  { base: 'Cu', add: 'Ni', shares: [10, 25, 30, 44] },
  { base: 'Cu', add: 'Zn', shares: [30, 37, 40] },
  { base: 'Cu', add: 'Sn', shares: [6, 8, 12] },
  { base: 'Cu', add: 'Al', shares: [8, 10] },
  { base: 'Al', add: 'Cu', shares: [4, 6] },
  { base: 'Al', add: 'Si', shares: [7, 10, 12] },
  { base: 'Al', add: 'Mg', shares: [3, 5] },
  { base: 'Ag', add: 'Cu', shares: [7, 28] },
  { base: 'Bi', add: 'Cd', shares: [40] },
  { base: 'Sn', add: 'Pb', shares: [37] },
  { base: 'Mg', add: 'Al', shares: [6, 9] },
  { base: 'Zn', add: 'Al', shares: [4] },
  { base: 'Ni', add: 'Cr', shares: [20] },
]

const compositionText = (base: string, add: string, xBase: number, xAdd: number, unit: string) => T`$${xBase}\,\%$ ${base} und $${xAdd}\,\%$ ${add} (${unit})`

function shortNameTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  const alloy = rng.pick(ALLOY_NAMES)
  const x = rng.pick(alloy.shares)
  const name = `${alloy.base}${alloy.add}${x}`
  const correct = compositionText(alloy.base, alloy.add, 100 - x, x, 'Gew.-%')
  const wrong = [
    { rule: 'wk-zd-kurzname-anteil', content: compositionText(alloy.base, alloy.add, x, 100 - x, 'Gew.-%') },
    { rule: 'wk-zd-kurzname-atom', content: compositionText(alloy.base, alloy.add, 100 - x, x, 'At.-%') },
  ].map((w) => ({ ...w, key: w.content }))
  const [baseName, addName] = [ELEMENT_NAMES[alloy.base], ELEMENT_NAMES[alloy.add]]
  const step: GuidedStep = {
    id: 'kurzname',
    title: 'Kurzname',
    question: `Woraus besteht die Legierung ${name}?`,
    choices: choicesOf(rng, { key: correct, content: correct }, wrong, focus),
    hint: 'Welches Element steht vorn? Zu welchem Element gehört die Zahl, und in welcher Einheit ist sie angegeben?',
    explanation: {
      detailed: T`Vorn steht das Grundmetall ${baseName} (${alloy.base}). Die Zahl gehört zum Element direkt davor, ${addName} (${alloy.add}): $${x}\,\%$ in Gewichtsprozent. Den Rest bis $100\,\%$ bildet das Grundmetall: $${100 - x}\,\%$ ${alloy.base}.`,
      short: T`$${100 - x}\,\%$ ${alloy.base} und $${x}\,\%$ ${alloy.add} in Gewichtsprozent.`,
    },
    cards: BEGRIFFE,
  }
  return {
    task: {
      ref,
      instruction: 'Lies den Kurznamen der Legierung',
      steps: [step],
      cards: BEGRIFFE,
      resultText: T`${name}: ${correct}.`,
    },
    form: `kurzname:${level}:${alloy.base}${alloy.add}`,
    substance: `${alloy.base}${alloy.add}`,
  }
}

// ---------------------------------------------------------------- Rechenarten des Themas

export const ZUSTAND_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'kurzname',
    part: 'begriffe',
    weights: { 1: 1 },
    errors: ['wk-zd-kurzname-anteil', 'wk-zd-kurzname-atom'],
    generate: (level, rng, ref, focus) => shortNameTask(level, rng, ref, focus),
  },
  {
    kind: 'temperatur',
    part: 'felder-linien',
    weights: { 1: 1 },
    errors: ['wk-zd-liquidus-solidus', 'wk-zd-achse-a', 'wk-zd-schmelzpunkt-rein'],
    generate: (level, rng, ref, focus) => temperatureTask(level, rng, ref, focus),
  },
  {
    kind: 'typ',
    part: 'typen',
    weights: { 1: 1, 2: 1 },
    errors: DIAGRAM_TYPES.map(typeRule),
    generate: (level, rng, ref, focus) => typeTask(level, rng, ref, focus),
  },
  {
    kind: 'feld',
    part: 'felder-linien',
    weights: { 1: 2, 2: 1 },
    errors: ['wk-zd-achse-a', 'wk-zd-hoehe', 'wk-zd-nur-eine-phase', 'wk-zd-zwei-statt-eine', 'wk-zd-seite', 'wk-zd-waagrechte'],
    generate: (level, rng, ref, focus) => fieldTask(level, rng, ref, focus),
  },
  {
    kind: 'linie',
    part: 'felder-linien',
    weights: { 2: 1 },
    errors: ['wk-zd-linie-liquidus', 'wk-zd-linie-solidus', 'wk-zd-linie-solvus', 'wk-zd-eu-peri'],
    generate: (level, rng, ref, focus) => lineTask(level, rng, ref, focus),
  },
  {
    kind: 'konode',
    part: 'zustand-konode',
    weights: { 2: 1, 3: 1 },
    errors: ['wk-zd-konode-vertauscht', 'wk-zd-konode-legierung', 'wk-zd-achse-a', 'wk-zd-nur-eine-phase', 'wk-zd-seite', 'wk-zd-waagrechte', 'wk-zd-zwei-statt-eine'],
    generate: (level, rng, ref, focus) => tieTask(level, rng, ref, focus),
  },
  {
    kind: 'abkuehlkurve',
    part: 'abkuehlkurven',
    weights: { 2: 1, 3: 1 },
    errors: [
      'wk-zd-ak-halt-im-intervall',
      'wk-zd-ak-primaer-vergessen',
      'wk-zd-ak-eutektisch-mit-knick',
      'wk-zd-ak-solvus-vergessen',
      'wk-zd-ak-solvus-erfunden',
      'wk-zd-ak-eutektikum-ohne-waagrechte',
      'wk-zd-ak-waagrechte-uebersehen',
      'wk-zd-gemeinsame-schmelze',
    ],
    generate: (level, rng, ref, focus) => coolingTask(level, rng, ref, focus),
  },
  {
    kind: 'intervall',
    part: 'felder-linien',
    weights: { 3: 1 },
    errors: [
      'wk-zd-ende-liquidus',
      'wk-zd-ende-solvus',
      'wk-zd-ende-waagrechte',
      'wk-zd-eu-peri',
      'wk-zd-liquidus-solidus',
      'wk-zd-intervall-kelvin',
      'wk-zd-intervall-null',
      'wk-zd-intervall-temperatur',
      'wk-zd-schmelzpunkt-rein',
      'wk-zd-achse-a',
    ],
    generate: (level, rng, ref, focus) => intervalTask(level, rng, ref, focus),
  },
  {
    kind: 'deuten',
    part: 'felder-linien',
    weights: { 3: 2 },
    errors: [
      ...DIAGRAM_TYPES.map(typeRule),
      'wk-zd-achse-a',
      'wk-zd-hoehe',
      'wk-zd-nur-eine-phase',
      'wk-zd-zwei-statt-eine',
      'wk-zd-seite',
      'wk-zd-waagrechte',
      'wk-zd-gemeinsame-schmelze',
      'wk-zd-konode-vertauscht',
      'wk-zd-konode-legierung',
    ],
    generate: (level, rng, ref, focus) => interpretTask(level, rng, ref, focus),
  },
]
