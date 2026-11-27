import type { Choice, GuidedStep } from '../../guided/types.ts'
import { formatLatex } from '../../quantity/numberDe.ts'
import { tolerantWrongs } from '../../quiz/calc.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, parseDecimal, rat, ratDiv, ratMul, ratToNumber } from '../../rational.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type LeverToken, leverFigureId, leverShare } from '../figures.ts'
import { type Field, type Phase, type PhaseId, type PhaseSystem, diagramOf, eutecticStructure, stateAt } from '../phaseDiagram.ts'
import { type WkCalc, type WkGenerator, wkChoices } from './shared.ts'
import { READING_SYSTEMS, readingSpots, tieSpots, tieStep } from './zustand.ts'

// Rechnungen im Thema „Hebelgesetz und Gefüge“ (M5 Schritt 3a-1, docs/WERKSTOFFKUNDE.md Kapitel 5, Schemata 4 bis 6): Die
// Zusammensetzungen an den Enden der Konode kommen aus der Diagramm-Engine (engine/wk/phaseDiagram.ts), auf ganze Prozent
// gerundet wie abgelesen und in der Aufgabe genannt (Regeln §6); gerechnet wird genau mit diesen Werten. Nur erfundene
// Systeme A–B (Regeln §3), ohne den unmischbaren Typ (dort braucht man keinen Hebel). Hebelarme nach ihrer Lage wie in der
// Vorlesung: a links (c₀ − c_links), b rechts (c_rechts − c₀), Anteile über Kreuz.
// - arme (Grundlagen): Hebelarm a oder b, dann der Anteil einer Phase
// - anteil (Grundlagen): Anteil einer Phase aus den gegebenen Zusammensetzungen
// - verhaeltnis (Vertiefung): Verhältnis der Massen, dann der Anteil
// - alpha-beta (Vertiefung, Klausurniveau): Anteile von α und β im Feld α + β; auf Klausurniveau steht die Grenze von β als
//   Anteil von A da und muss erst umgerechnet werden
// - gefuege (Vertiefung nur fest unlöslich, Klausurniveau auch mit Randlöslichkeit): Primärkristalle, ihr Anteil direkt unter
//   T_E (der Hebel endet bei c_E) und auf Klausurniveau der Anteil des Eutektikums
// - masse (Klausurniveau): Anteil und Masse einer Phase in kg
// - diagramm (Klausurniveau): beide Enden der Konode im unbeschrifteten Diagramm ablesen, dann den Anteil rechnen

const T = String.raw
const GESETZ = ['wk-hebel-gesetz']
const PHASEN = ['wk-hebel-phasen']
const GEFUEGE = ['wk-hebel-gefuege']

// erfundene Systeme mit Kristallen und Mischkristallen (ohne den unmischbaren Typ)
export const LEVER_SYSTEMS: readonly PhaseSystem[] = READING_SYSTEMS.filter((s) => s.type !== 'immiscible')
export const EUTECTIC_SYSTEMS = LEVER_SYSTEMS.filter((s) => s.type === 'eutectic' || s.type === 'eutecticSolubility')

// kürzester Hebelarm (Prozentpunkte): Nahe einer Linie reagiert der Hebel stark auf Ablesefehler
export const MIN_ARM = 3

// ---------------------------------------------------------------- Zahlen und Texte

const num = (x: number) => (Number.isInteger(x) ? String(x) : String(x).replace('.', '{,}'))
const pct = (x: number) => T`${num(x)}\,\%`
const deg = (t: number) => T`${num(t)}\,^\circ\mathrm{C}`
const pctOf = (r: Rational) => T`${formatLatex(r)}\,\%`
const cap = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const TOKEN: Readonly<Record<PhaseId, LeverToken | null>> = { S: 'S', SA: null, SB: null, alpha: 'alpha', beta: 'beta', A: 'A', B: 'B' }

const cOf = (p: Phase) => T`c_{${p.latex}}`
const wOf = (p: Phase) => T`w_{${p.latex}}`
const mOf = (p: Phase) => T`m_{${p.latex}}`
// „der Schmelze“, „der α-Mischkristalle“, „der A-Kristalle“
const ofPhase = (p: Phase) => `der ${p.name}`
// „zur Schmelze“, „zu den α-Mischkristallen“
const toPhase = (p: Phase) => (p.id === 'S' ? 'zur Schmelze' : `zu den ${p.name}n`)
// „von der Schmelze“, „von den A-Kristallen“
const fromPhase = (p: Phase) => (p.id === 'S' ? 'von der Schmelze' : `von den ${p.name}n`)

// ---------------------------------------------------------------- Lagen der Legierung

export type LeverEndValue = { readonly phase: Phase; readonly c: number }
export type LeverCase = {
  readonly s: PhaseSystem
  readonly t: number
  readonly c0: number
  readonly field: Field
  // Enden der Konode von links nach rechts, auf ganze Prozent gerundet (abgelesen) bzw. Eckwerte
  readonly left: LeverEndValue
  readonly right: LeverEndValue
  // knapp unter der eutektischen bzw. peritektischen Waagrechten (Enden sind die Eckwerte der Waagrechten)
  readonly below?: 'E' | 'P'
}

export const armsOf = (lc: LeverCase) => ({ a: lc.c0 - lc.left.c, b: lc.right.c - lc.c0 })

// Lage im Zweiphasenfeld mit gerundeten Enden; null, wenn ein Arm zu kurz ist
export function caseAt(s: PhaseSystem, c0: number, t: number): LeverCase | null {
  const state = stateAt(diagramOf(s), c0, t)
  if (state?.phases.length !== 2 || state.phases.some((p) => TOKEN[p.phase.id] === null)) return null
  const [left, right] = state.phases.map((p) => ({ phase: p.phase, c: Math.round(p.c) }))
  if (c0 - left.c < MIN_ARM || right.c - c0 < MIN_ARM) return null
  return { s, t, c0, field: state.field, left, right }
}

const caseCache = new Map<string, readonly LeverCase[]>()

// alle Lagen eines Systems: Punkte der Ableseaufgaben in Zweiphasenfeldern (eingezeichnet, die Werte nennt die Aufgabe) und
// Legierungen knapp unter der Waagrechten über α + β (5-%-Raster)
export function leverCases(s: PhaseSystem): readonly LeverCase[] {
  const known = caseCache.get(s.id)
  if (known) return known
  const out: LeverCase[] = []
  for (const spot of readingSpots(s, true)) {
    const lc = caseAt(s, spot.c, spot.t)
    if (lc) out.push(lc)
  }
  const d = diagramOf(s)
  const ab = d.fields.find((f) => f.id === 'alpha+beta')
  const limits = s.type === 'eutecticSolubility' ? { lo: s.alphaMax, hi: s.betaMax, t: s.tE, below: 'E' as const } : s.type === 'peritectic' ? { lo: s.alphaP, hi: s.betaP, t: s.tP, below: 'P' as const } : null
  if (ab && limits) {
    for (let c0 = 5; c0 <= 95; c0 += 5) {
      if (c0 - limits.lo < MIN_ARM || limits.hi - c0 < MIN_ARM) continue
      out.push({ s, t: limits.t, c0, field: ab, left: { phase: ab.phases[0], c: limits.lo }, right: { phase: ab.phases[1], c: limits.hi }, below: limits.below })
    }
  }
  caseCache.set(s.id, out)
  return out
}

const allCases = () => LEVER_SYSTEMS.flatMap((s) => leverCases(s))

// erst System und Feld (bzw. Gruppe) gleich wahrscheinlich, dann eine Lage darin: Große Felder hätten sonst viel mehr Lagen und
// kämen zu oft dran (Abwechslung)
function pickCase<T extends { readonly s: PhaseSystem }>(rng: Rng, cases: readonly T[], group: (x: T) => string = (x) => `${x.s.id}:${(x as unknown as LeverCase).field.id}`): T {
  const keys = [...new Set(cases.map(group))]
  const key = rng.pick(keys)
  return rng.pick(cases.filter((x) => group(x) === key))
}

// Lage in Worten, z. B. „Eine Legierung mit c₀ = 30 % B liegt bei T = 600 °C im Feld α + S.“
function placeText(lc: LeverCase): string {
  const at = lc.below === 'E' ? 'knapp unter der eutektischen Temperatur' : lc.below === 'P' ? 'knapp unter der peritektischen Temperatur' : T`bei $T = ${deg(lc.t)}$`
  return T`Eine Legierung mit $c_0 = ${pct(lc.c0)}$ B liegt ${at} im Feld $${lc.field.latex}$.`
}

const givenLatex = (lc: LeverCase) => T`c_0 = ${pct(lc.c0)}, \quad ${cOf(lc.left.phase)} = ${pct(lc.left.c)}, \quad ${cOf(lc.right.phase)} = ${pct(lc.right.c)}`

// Bild „Hebel“ zu einer Lage (auch für Lernkarten)
export function leverIdOf(lc: LeverCase, extra: { arms?: boolean; shares?: boolean } = {}): string {
  return leverFigureId(TOKEN[lc.left.phase.id]!, TOKEN[lc.right.phase.id]!, lc.left.c, lc.c0, lc.right.c, extra)
}

// Arme mit Zahlen, für Erklärungen
function armsLatex(lc: LeverCase): string {
  const { a, b } = armsOf(lc)
  return T`$a = c_0 - ${cOf(lc.left.phase)} = ${pct(lc.c0)} - ${pct(lc.left.c)} = ${pct(a)}$ und $b = ${cOf(lc.right.phase)} - c_0 = ${pct(lc.right.c)} - ${pct(lc.c0)} = ${pct(b)}$`
}

// ---------------------------------------------------------------- Antworten

export type WrongNumber = { readonly rule: string; readonly value: Rational }

// Zahlen als Antworten: falsche mindestens 6 % neben der Lösung und 3 % auseinander (quiz/calc.ts)
export function numberChoices(rng: Rng, correct: Rational, wrong: readonly WrongNumber[], latex: (r: Rational) => string, focus?: string): Choice[] {
  const plausible = wrong.filter((w) => ratToNumber(w.value) > 0)
  return wkChoices(rng, { key: latex(correct), content: `$${latex(correct)}$` }, tolerantWrongs(correct, plausible, latex), focus)
}

// ---------------------------------------------------------------- Schritte

// Hebelarm a (links) oder b (rechts)
function armStep(rng: Rng, lc: LeverCase, arm: 'a' | 'b', figure: string, focus?: string): GuidedStep {
  const { a, b } = armsOf(lc)
  const [value, other, axis] = arm === 'a' ? [a, b, lc.c0] : [b, a, 100 - lc.c0]
  const wrong: WrongNumber[] = [
    { rule: 'wk-hebel-arme-seite', value: rat(other) },
    { rule: 'wk-hebel-bis-achse', value: rat(axis) },
    { rule: 'wk-hebel-arm-ganz', value: rat(a + b) },
  ]
  const [end, formula] =
    arm === 'a'
      ? [lc.left, T`a = c_0 - ${cOf(lc.left.phase)} = ${pct(lc.c0)} - ${pct(lc.left.c)} = ${pct(a)}`]
      : [lc.right, T`b = ${cOf(lc.right.phase)} - c_0 = ${pct(lc.right.c)} - ${pct(lc.c0)} = ${pct(b)}`]
  const phrase = arm === 'a' ? 'linken' : 'rechten'
  return {
    id: `arm-${arm}`,
    title: `Hebelarm ${arm}`,
    question: T`Wie lang ist der Hebelarm $${arm}$?`,
    choices: numberChoices(rng, rat(value), wrong, (r) => pctOf(r), focus),
    hint: T`Die Arme liegen auf der Konode zwischen der Legierung $c_0$ und den Enden: $a$ links vom Drehpunkt, $b$ rechts.`,
    explanation: {
      detailed: T`$${arm}$ ist der ${arm === 'a' ? 'linke' : 'rechte'} Arm: von der Legierung $c_0$ bis zum ${phrase} Ende der Konode bei $${cOf(end.phase)}$. $${formula}$.`,
      short: `$${formula}$.`,
    },
    established: formula,
    cards: GESETZ,
    figure,
  }
}

// Anteil einer Phase (which: 0 links, 1 rechts) in %; extra: weitere falsche Werte dieser Aufgabe
export function shareStep(rng: Rng, lc: LeverCase, which: 0 | 1, figure: string, focus?: string, extra: readonly WrongNumber[] = []): GuidedStep {
  const { a, b } = armsOf(lc)
  const [x, y] = which === 0 ? [lc.left, lc.right] : [lc.right, lc.left]
  // Arm, der von der Phase weg zeigt (gibt ihren Anteil), und Arm auf ihrer Seite
  const [opp, own, oppName] = which === 0 ? [b, a, 'b'] : [a, b, 'a']
  const share = leverShare(rat(opp), rat(a + b))
  const wrong: WrongNumber[] = [
    { rule: 'wk-hebel-arme-vertauscht', value: leverShare(rat(own), rat(a + b)).value },
    ...extra,
    // Verhältnis statt Anteil nur, solange es unter 100 % bleibt (sonst fiele es sofort auf)
    ...(opp < own ? [{ rule: 'wk-hebel-verhaeltnis', value: ratDiv(rat(100 * opp), rat(own)) }] : []),
    { rule: 'wk-hebel-durch-100', value: rat(opp) },
  ]
  const formula = T`${wOf(x.phase)} = \frac{${oppName}}{a + b} = \frac{${num(opp)}}{${num(a + b)}} ${share.sign} ${pctOf(share.value)}`
  return {
    id: `anteil-${x.phase.id}`,
    title: 'Anteil',
    question: T`Wie groß ist der Anteil ${ofPhase(x.phase)} $${wOf(x.phase)}$?`,
    choices: numberChoices(rng, share.value, wrong, pctOf, focus),
    hint: T`Über Kreuz: Zum Anteil einer Phase gehört der Arm, der von ihr weg zeigt. Teile ihn durch die ganze Konode $a + b$.`,
    explanation: {
      detailed: T`Arme: ${armsLatex(lc)}. Über Kreuz gehört ${toPhase(x.phase)} der Arm $${oppName}$, der von ihrem Ende weg zeigt: $${formula}$. Den Rest bis $100\,\%$ bildet die andere Phase $${y.phase.latex}$.`,
      short: `$${formula}$.`,
    },
    established: formula,
    cards: GESETZ,
    figure,
  }
}

// Verhältnis der Massen m_x : m_y (which: Phase im Zähler)
function ratioStep(rng: Rng, lc: LeverCase, which: 0 | 1, figure: string, focus?: string): GuidedStep {
  const { a, b } = armsOf(lc)
  const [x, y] = which === 0 ? [lc.left, lc.right] : [lc.right, lc.left]
  const [top, bottom, topName, bottomName] = which === 0 ? [b, a, 'b', 'a'] : [a, b, 'a', 'b']
  const value = rat(top, bottom)
  const latex = (r: Rational) => formatLatex(r)
  const wrong: WrongNumber[] = [
    { rule: 'wk-hebel-arme-vertauscht', value: rat(bottom, top) },
    { rule: 'wk-hebel-anteil-statt-verhaeltnis', value: rat(top, a + b) },
    ...(x.c > 0 && y.c > 0 ? [{ rule: 'wk-hebel-zusammensetzung', value: rat(x.c, y.c) }] : []),
  ]
  const sign = leverShare(rat(top), rat(bottom)).sign
  const formula = T`\frac{${mOf(x.phase)}}{${mOf(y.phase)}} = \frac{${topName}}{${bottomName}} = \frac{${num(top)}}{${num(bottom)}} ${sign} ${latex(value)}`
  return {
    id: 'verhaeltnis',
    title: 'Verhältnis der Massen',
    question: T`Wie groß ist das Verhältnis der Massen $\frac{${mOf(x.phase)}}{${mOf(y.phase)}}$?`,
    choices: numberChoices(rng, value, wrong, latex, focus),
    hint: T`Über Kreuz: Die Masse einer Phase gehört zum Arm, der von ihr weg zeigt. Für das Verhältnis kommt ein Arm in den Zähler, der andere in den Nenner.`,
    explanation: {
      detailed: T`Arme: ${armsLatex(lc)}. Über Kreuz: $${formula}$. ${top === bottom ? 'Von beiden Phasen ist gleich viel da.' : `${cap(fromPhase(x.phase))} ist also ${top < bottom ? 'weniger' : 'mehr'} da als ${fromPhase(y.phase)}.`}`,
      short: `$${formula}$.`,
    },
    established: formula,
    cards: GESETZ,
    figure,
  }
}

// ---------------------------------------------------------------- Aufgaben mit einer Lage

function calcOf(ref: TaskRef, lc: LeverCase, steps: GuidedStep[], instruction: string, form: string, cards: readonly string[], note?: string): WkCalc {
  const { a, b } = armsOf(lc)
  const [wl, wr] = [leverShare(rat(b), rat(a + b)), leverShare(rat(a), rat(a + b))]
  return {
    task: {
      ref,
      instruction,
      note: note ?? `${placeText(lc)} Abgelesen sind die Enden der Konode (in Gew.-% B).`,
      functionLatex: givenLatex(lc),
      steps,
      cards,
      resultText: T`Über Kreuz: $${wOf(lc.left.phase)} ${wl.sign} ${pctOf(wl.value)}$ (${lc.left.phase.name}) und $${wOf(lc.right.phase)} ${wr.sign} ${pctOf(wr.value)}$ (${lc.right.phase.name}).`,
      resultFigure: leverIdOf(lc, { arms: true, shares: true }),
    },
    form,
    substance: lc.s.id,
  }
}

const enough = (steps: readonly GuidedStep[]) => steps.every((x) => x.choices.length >= 3)
const shows = (steps: readonly GuidedStep[], focus: string | undefined) => !focus || steps.some((x) => x.choices.some((ch) => ch.errorRuleId === focus))
const sideOf = (which: 0 | 1) => (which === 0 ? 'links' : 'rechts')

function armsTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  const cases = allCases().filter((lc) => !lc.below)
  for (let attempt = 0; attempt < (focus ? 60 : 5); attempt++) {
    const lc = pickCase(rng, cases)
    const arm = rng.chance(0.5) ? 'a' : 'b'
    const which: 0 | 1 = rng.chance(0.5) ? 0 : 1
    const figure = leverIdOf(lc)
    const steps = [armStep(rng, lc, arm, figure, focus), shareStep(rng, lc, which, figure, focus)]
    if (!enough(steps) || (!shows(steps, focus) && attempt < 59)) continue
    return calcOf(ref, lc, steps, 'Bestimme Hebelarme und Anteil', `arme:${level}:${lc.s.id}:${lc.field.id}:${arm}:${sideOf(which)}`, GESETZ)
  }
  return null
}

function shareTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  const cases = allCases().filter((lc) => !lc.below)
  for (let attempt = 0; attempt < (focus ? 60 : 5); attempt++) {
    const lc = pickCase(rng, cases)
    const which: 0 | 1 = rng.chance(0.5) ? 0 : 1
    const steps = [shareStep(rng, lc, which, leverIdOf(lc), focus)]
    if (!enough(steps) || (!shows(steps, focus) && attempt < 59)) continue
    return calcOf(ref, lc, steps, 'Berechne den Anteil mit dem Hebelgesetz', `anteil:${level}:${lc.s.id}:${lc.field.id}:${sideOf(which)}`, GESETZ)
  }
  return null
}

function ratioTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  const cases = allCases().filter((lc) => !lc.below && lc.field.id !== 'alpha+beta')
  for (let attempt = 0; attempt < (focus ? 60 : 5); attempt++) {
    const lc = pickCase(rng, cases)
    const order: 0 | 1 = rng.chance(0.5) ? 0 : 1
    const which: 0 | 1 = rng.chance(0.5) ? 0 : 1
    const figure = leverIdOf(lc)
    const steps = [ratioStep(rng, lc, order, figure, focus), shareStep(rng, lc, which, figure, focus)]
    if (!enough(steps) || (!shows(steps, focus) && attempt < 59)) continue
    return calcOf(ref, lc, steps, 'Verhältnis und Anteil mit dem Hebelgesetz', `verhaeltnis:${level}:${lc.s.id}:${lc.field.id}:${sideOf(order)}:${sideOf(which)}`, GESETZ)
  }
  return null
}

// ---------------------------------------------------------------- α und β

// Grenze von β als Anteil von A umrechnen (Klausurniveau; ohne Bild, der Hebel zeigte die Antwort)
function betaStep(rng: Rng, lc: LeverCase, focus?: string): GuidedStep {
  const cb = lc.right.c
  const x = 100 - cb
  const wrong: WrongNumber[] = [
    { rule: 'wk-hebel-prozent-a', value: rat(x) },
    { rule: 'wk-hebel-bis-achse', value: rat(100) },
  ]
  return {
    id: 'c-beta',
    title: 'Grenze von β in % B',
    question: T`β löst höchstens $${pct(x)}$ A. Welche Zusammensetzung $c_\beta$ in Gew.-% B gehört zum rechten Ende der Konode?`,
    choices: numberChoices(rng, rat(cb), wrong, pctOf, focus),
    hint: 'Die Achse zählt den Anteil von B. Was bleibt neben dem gelösten A für B übrig?',
    explanation: {
      detailed: T`Die Achse zählt B. Löst β höchstens $${pct(x)}$ A, besteht es am Rand des Felds aus dem Rest B: $c_\beta = 100\,\% - ${pct(x)} = ${pct(cb)}$. Das rechte Ende der Konode liegt an der Grenze von β, nicht auf der Achse.`,
      short: T`$c_\beta = 100\,\% - ${pct(x)} = ${pct(cb)}$.`,
    },
    established: T`c_\beta = ${pct(cb)}`,
    cards: PHASEN,
  }
}

function alphaBetaTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  const exam = level === 3
  const cases = allCases().filter((lc) => lc.field.id === 'alpha+beta' && (!exam || 100 - lc.right.c >= 2))
  for (let attempt = 0; attempt < (focus ? 60 : 5); attempt++) {
    const lc = pickCase(rng, cases)
    const which: 0 | 1 = rng.chance(0.5) ? 0 : 1
    const figure = leverIdOf(lc)
    // ohne Löslichkeit gerechnet: β als reines B
    const { a } = armsOf(lc)
    const toAxis = which === 0 ? leverShare(rat(100 - lc.c0), rat(100 - lc.left.c)).value : leverShare(rat(a), rat(100 - lc.left.c)).value
    const share = { ...shareStep(rng, lc, which, figure, focus, exam ? [{ rule: 'wk-hebel-bis-achse', value: toAxis }] : []), cards: PHASEN }
    const steps = exam ? [betaStep(rng, lc, focus), share] : [share]
    if (!enough(steps) || (!shows(steps, focus) && attempt < 59)) continue
    const at = lc.below === 'E' ? 'knapp unter der eutektischen Temperatur' : lc.below === 'P' ? 'knapp unter der peritektischen Temperatur' : T`bei $T = ${deg(lc.t)}$`
    const note = exam
      ? T`Eine Legierung mit $c_0 = ${pct(lc.c0)}$ B liegt ${at} im Feld $\alpha + \beta$. Dort löst α höchstens $${pct(lc.left.c)}$ B und β höchstens $${pct(100 - lc.right.c)}$ A.`
      : `${placeText(lc)} Die Enden der Konode sind die Grenzen der Löslichkeit (in Gew.-% B).`
    const calc = calcOf(ref, lc, steps, 'Berechne die Anteile von α und β', `alpha-beta:${level}:${lc.s.id}:${lc.below ?? 't'}:${sideOf(which)}`, PHASEN, note)
    return exam ? { ...calc, task: { ...calc.task, functionLatex: T`c_0 = ${pct(lc.c0)}, \quad c_\alpha = ${pct(lc.left.c)}\ \mathrm{B}, \quad \beta\text{: } ${pct(100 - lc.right.c)}\ \mathrm{A}` } } : calc
  }
  return null
}

// ---------------------------------------------------------------- Gefügeanteile direkt unter T_E

export type StructureCase = {
  readonly s: PhaseSystem
  readonly c0: number
  readonly cE: number
  // Ende der Löslichkeit links und rechts auf der Waagrechten (0 und 100 ohne Löslichkeit)
  readonly lo: number
  readonly hi: number
  readonly primary: Phase
  readonly other: Phase
  readonly hypo: boolean
}

const structureCache = new Map<string, readonly StructureCase[]>()

// Legierungen im 5-%-Raster zwischen den Enden der Waagrechten, mindestens MIN_ARM von c_E und den Enden
export function structureCases(s: PhaseSystem): readonly StructureCase[] {
  const known = structureCache.get(s.id)
  if (known) return known
  const out: StructureCase[] = []
  if (s.type === 'eutectic' || s.type === 'eutecticSolubility') {
    const d = diagramOf(s)
    const [lo, hi] = s.type === 'eutectic' ? [0, 100] : [s.alphaMax, s.betaMax]
    const solid = d.fields.find((f) => f.phases.length === 2 && f.phases.every((p) => p.id !== 'S'))!
    for (let c0 = 5; c0 <= 95; c0 += 5) {
      if (c0 - lo < MIN_ARM || hi - c0 < MIN_ARM || Math.abs(c0 - s.cE) < MIN_ARM) continue
      const st = eutecticStructure(d, c0)
      if (!st) continue
      const hypo = c0 < s.cE
      out.push({ s, c0, cE: s.cE, lo, hi, primary: st.primary, other: solid.phases[hypo ? 1 : 0], hypo })
    }
  }
  structureCache.set(s.id, out)
  return out
}

// Anteile der Primärkristalle und des Eutektikums (in %) und die falschen Werte typischer Fehler
export function structureShares(sc: StructureCase) {
  const { c0, cE, lo, hi, hypo } = sc
  const [arm, whole] = hypo ? [cE - c0, cE - lo] : [c0 - cE, hi - cE]
  const primary = leverShare(rat(arm), rat(whole))
  const eutectic = leverShare(rat(whole - arm), rat(whole))
  // Phase statt Gefüge: Hebel über das ganze Feld der beiden festen Phasen
  const phasePrimary = leverShare(rat(hypo ? hi - c0 : c0 - lo), rat(hi - lo))
  const phaseOther = leverShare(rat(hypo ? c0 - lo : hi - c0), rat(hi - lo))
  // bis zur Achse statt bis zur Löslichkeitsgrenze
  const axisPrimary = leverShare(rat(arm), rat(hypo ? cE : 100 - cE))
  return { primary, eutectic, phasePrimary, phaseOther, axisPrimary, arm, whole }
}

// Bild „Hebel“ für die Gefügeanteile: Primärkristalle an der Grenze ihres Felds, Eutektikum bei c_E (auch für Lernkarten)
export function structureFigureId(sc: StructureCase, extra: { arms?: boolean; shares?: boolean } = {}): string {
  const primary = TOKEN[sc.primary.id]!
  return sc.hypo ? leverFigureId(primary, 'E', sc.lo, sc.c0, sc.cE, extra) : leverFigureId('E', primary, sc.cE, sc.c0, sc.hi, extra)
}

export const solidName = (p: Phase) => (p.id === 'alpha' || p.id === 'beta' ? `${p.symbol}-Mischkristalle` : `${p.symbol}-Kristalle`)

// ohne Bild: Der Hebel zeigte die Primärkristalle schon an seinem Ende
export function primaryStep(rng: Rng, sc: StructureCase, focus?: string): GuidedStep {
  const answer = (key: string, content: string) => ({ key, content })
  const wrong = [
    { rule: 'wk-hebel-unter-ueber', ...answer(`p:${sc.other.id}`, `Primäre ${solidName(sc.other)}`) },
    { rule: 'wk-hebel-eutektikum-zuerst', ...answer('p:E', 'Zuerst das Eutektikum') },
  ]
  const side = sc.hypo ? 'weniger' : 'mehr'
  return {
    id: 'primaer',
    title: 'Primärkristalle',
    question: T`Was entsteht beim Abkühlen der Legierung mit $c_0 = ${pct(sc.c0)}$ B als Erstes, wenn sie die Liquidus erreicht?`,
    choices: wkChoices(rng, answer(`p:${sc.primary.id}`, `Primäre ${solidName(sc.primary)}`), wrong, focus),
    hint: T`Liegt $c_0$ links oder rechts vom eutektischen Punkt $c_E$? Auf welchen Ast der Liquidus trifft die Senkrechte?`,
    explanation: {
      detailed: T`Die Legierung enthält ${side} B als die eutektische ($c_E = ${pct(sc.cE)}$), sie ist ${sc.hypo ? 'untereutektisch' : 'übereutektisch'}. Ihre Senkrechte trifft den ${sc.hypo ? 'linken' : 'rechten'} Ast der Liquidus: Dort wachsen zuerst ${solidName(sc.primary)}, und die Restschmelze wandert nach $c_E$. Das Eutektikum entsteht erst zuletzt auf der Waagrechten.`,
      short: `Zuerst wachsen ${solidName(sc.primary)} (${sc.hypo ? 'untereutektisch' : 'übereutektisch'}).`,
    },
    established: T`\text{primär: } ${sc.primary.latex}`,
    cards: GEFUEGE,
  }
}

export function primaryShareStep(rng: Rng, sc: StructureCase, figure: string, focus?: string): GuidedStep {
  const sh = structureShares(sc)
  const { primary } = sh
  const wrong: WrongNumber[] = [
    { rule: 'wk-hebel-phase-statt-gefuege', value: sh.phasePrimary.value },
    { rule: 'wk-hebel-bis-achse', value: sh.axisPrimary.value },
    { rule: 'wk-hebel-arme-vertauscht', value: sh.eutectic.value },
    { rule: 'wk-hebel-durch-100', value: rat(sh.arm) },
  ]
  const p = sc.primary.latex
  const end = sc.hypo ? (sc.lo === 0 ? '0\\,\\%' : T`c_{${p},\max}`) : sc.hi === 100 ? '100\\,\\%' : T`c_{${p},\max}`
  const formula = sc.hypo
    ? T`w_{${p},\text{prim}} = \frac{c_E - c_0}{c_E - ${end}} = \frac{${num(sc.cE)} - ${num(sc.c0)}}{${num(sc.cE)} - ${num(sc.lo)}} ${primary.sign} ${pctOf(primary.value)}`
    : T`w_{${p},\text{prim}} = \frac{c_0 - c_E}{${end} - c_E} = \frac{${num(sc.c0)} - ${num(sc.cE)}}{${num(sc.hi)} - ${num(sc.cE)}} ${primary.sign} ${pctOf(primary.value)}`
  const limit = (sc.hypo ? sc.lo : sc.hi) === (sc.hypo ? 0 : 100) ? `auf der Achse des reinen Stoffs (${sc.primary.symbol} löst nichts)` : T`an der Löslichkeitsgrenze $c_{${p},\max} = ${pct(sc.hypo ? sc.lo : sc.hi)}$`
  return {
    id: 'anteil-primaer',
    title: 'Anteil der Primärkristalle',
    question: T`Wie groß ist der Anteil der primären ${solidName(sc.primary)} $w_{${p},\text{prim}}$ direkt unter der eutektischen Temperatur?`,
    choices: numberChoices(rng, primary.value, wrong, pctOf, focus),
    hint: T`Für Gefügeanteile endet der Hebel bei $c_E$: Auf der einen Seite liegen die Primärkristalle, auf der anderen das Eutektikum.`,
    explanation: {
      detailed: T`Der Hebel liegt auf der eutektischen Waagrechten zwischen den Primärkristallen ${limit} und dem Eutektikum bei $c_E = ${pct(sc.cE)}$. Über Kreuz: $${formula}$. Ein Hebel über das ganze Feld der beiden festen Phasen gäbe den Anteil der Phase $${p}$, und die steckt auch im Eutektikum.`,
      short: `$${formula}$.`,
    },
    established: formula,
    cards: GEFUEGE,
    figure,
  }
}

function eutecticShareStep(rng: Rng, sc: StructureCase, figure: string, focus?: string): GuidedStep {
  const sh = structureShares(sc)
  const wrong: WrongNumber[] = [
    { rule: 'wk-hebel-phase-statt-gefuege', value: sh.phaseOther.value },
    { rule: 'wk-hebel-arme-vertauscht', value: sh.primary.value },
    { rule: 'wk-hebel-bis-achse', value: leverShare(rat((sc.hypo ? sc.cE : 100 - sc.cE) - sh.arm), rat(sc.hypo ? sc.cE : 100 - sc.cE)).value },
  ]
  const formula = T`w_E = 100\,\% - w_{${sc.primary.latex},\text{prim}} ${sh.eutectic.sign} ${pctOf(sh.eutectic.value)}`
  return {
    id: 'anteil-eutektikum',
    title: 'Anteil des Eutektikums',
    question: T`Wie groß ist der Anteil des Eutektikums $w_E$ direkt unter der eutektischen Temperatur?`,
    choices: numberChoices(rng, sh.eutectic.value, wrong, pctOf, focus),
    hint: 'Das Gefüge besteht direkt unter der Waagrechten nur aus Primärkristallen und Eutektikum.',
    explanation: {
      detailed: T`Neben den Primärkristallen gibt es im Gefüge nur das Eutektikum: $${formula}$. Über Kreuz mit dem Hebel gerechnet kommt dasselbe heraus: $w_E = \frac{${num(sh.whole - sh.arm)}}{${num(sh.whole)}}$. Das Eutektikum ist ein Gefüge aus zwei Phasen; der Anteil der Phase $${sc.other.latex}$ ist etwas anderes.`,
      short: `$${formula}$.`,
    },
    established: formula,
    cards: GEFUEGE,
    figure,
  }
}

function structureTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  const exam = level === 3
  const cases = (exam ? EUTECTIC_SYSTEMS : EUTECTIC_SYSTEMS.filter((s) => s.type === 'eutectic')).flatMap((s) => structureCases(s))
  for (let attempt = 0; attempt < (focus ? 60 : 5); attempt++) {
    const sc = pickCase(rng, cases, (x) => `${x.s.id}:${x.hypo}`)
    const sh = structureShares(sc)
    const figure = structureFigureId(sc)
    const asked = exam ? 'beide' : rng.chance(0.5) ? 'primaer' : 'eutektikum'
    const steps = [
      primaryStep(rng, sc, focus),
      ...(asked === 'eutektikum' ? [] : [primaryShareStep(rng, sc, figure, focus)]),
      ...(asked === 'primaer' ? [] : [eutecticShareStep(rng, sc, figure, focus)]),
    ]
    if (!enough(steps) || (!shows(steps, focus) && attempt < 59)) continue
    const solubility = sc.lo === 0 ? 'A und B lösen sich im Festen nicht ineinander.' : T`Auf der Waagrechten löst α höchstens $${pct(sc.lo)}$ B, β höchstens $${pct(100 - sc.hi)}$ A, also $c_{\beta,\max} = ${pct(sc.hi)}$ B.`
    const p = sc.primary.latex
    return {
      task: {
        ref,
        instruction: 'Berechne die Gefügeanteile',
        note: T`Eutektisches System mit $c_E = ${pct(sc.cE)}$ B. ${solubility} Betrachte die Legierung mit $c_0 = ${pct(sc.c0)}$ B direkt unter der eutektischen Temperatur.`,
        // am Handy passt nur eine Grenze in die Zeile: die auf der Seite der Primärkristalle (beide stehen im Hinweis)
        functionLatex: T`c_0 = ${pct(sc.c0)}, \quad c_E = ${pct(sc.cE)}${sc.lo === 0 ? '' : sc.hypo ? T`, \quad c_{\alpha,\max} = ${pct(sc.lo)}` : T`, \quad c_{\beta,\max} = ${pct(sc.hi)}`}`,
        steps,
        cards: GEFUEGE,
        resultText: T`Direkt unter $T_E$: $w_{${p},\text{prim}} ${sh.primary.sign} ${pctOf(sh.primary.value)}$ primäre ${solidName(sc.primary)} und $w_E ${sh.eutectic.sign} ${pctOf(sh.eutectic.value)}$ Eutektikum.`,
        resultFigure: structureFigureId(sc, { arms: true, shares: true }),
      },
      form: `gefuege:${level}:${sc.s.id}:${sc.hypo ? 'unter' : 'ueber'}:${asked}`,
      substance: sc.s.id,
    }
  }
  return null
}

// ---------------------------------------------------------------- Masse einer Phase

const MASSES = ['0.5', '0.8', '1.2', '1.5', '2', '2.5', '3', '4', '5', '8', '12', '20', '25', '50']
const kg = (r: Rational) => T`${formatLatex(r)}\,\mathrm{kg}`

function massTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  const cases = allCases()
  for (let attempt = 0; attempt < (focus ? 60 : 5); attempt++) {
    const lc = pickCase(rng, cases)
    const which: 0 | 1 = rng.chance(0.5) ? 0 : 1
    const m = parseDecimal(rng.pick(MASSES))!
    const { a, b } = armsOf(lc)
    const x = which === 0 ? lc.left : lc.right
    const [opp, own] = which === 0 ? [b, a] : [a, b]
    const figure = leverIdOf(lc)
    const share = leverShare(rat(opp), rat(a + b))
    const mass = ratMul(m, rat(opp, a + b))
    const massSign = leverShare(ratMul(m, rat(opp)), rat(100 * (a + b))).sign
    const massStep: GuidedStep = {
      id: 'masse',
      title: 'Masse',
      question: T`Die Legierung wiegt $m = ${kg(m)}$. Wie viel davon sind ${x.phase.name} ($${mOf(x.phase)}$)?`,
      choices: numberChoices(
        rng,
        mass,
        [
          { rule: 'wk-hebel-arme-vertauscht', value: ratMul(m, rat(own, a + b)) },
          { rule: 'wk-hebel-prozent-mal', value: ratMul(m, ratMul(rat(100), rat(opp, a + b))) },
          ...(opp < own ? [{ rule: 'wk-hebel-verhaeltnis', value: ratMul(m, rat(opp, own)) }] : []),
        ],
        kg,
        focus,
      ),
      hint: T`Masse der Phase = Anteil mal Masse der Legierung. Rechne den Anteil dafür als Dezimalzahl.`,
      explanation: {
        detailed: T`$${mOf(x.phase)} = ${wOf(x.phase)} \cdot m = \frac{${num(opp)}}{${num(a + b)}} \cdot ${kg(m)} ${massSign} ${kg(mass)}$. Probe: Die Masse einer Phase ist kleiner als die der ganzen Legierung.`,
        short: T`$${mOf(x.phase)} = ${wOf(x.phase)} \cdot m ${massSign} ${kg(mass)}$.`,
      },
      established: T`${mOf(x.phase)} ${massSign} ${kg(mass)}`,
      cards: GESETZ,
      figure,
    }
    const steps = [shareStep(rng, lc, which, figure, focus), massStep]
    if (!enough(steps) || (!shows(steps, focus) && attempt < 59)) continue
    const calc = calcOf(ref, lc, steps, 'Berechne Anteil und Masse einer Phase', `masse:${level}:${lc.s.id}:${lc.field.id}:${sideOf(which)}`, GESETZ)
    return {
      ...calc,
      task: { ...calc.task, functionLatex: T`${givenLatex(lc)}, \quad m = ${kg(m)}`, resultText: T`${calc.task.resultText} Von $m = ${kg(m)}$ sind $${mOf(x.phase)} ${massSign} ${kg(mass)}$ (Anteil ${share.sign === '=' ? '' : 'etwa '}$${pctOf(share.value)}$).` },
    }
  }
  return null
}

// ---------------------------------------------------------------- Im unbeschrifteten Diagramm ablesen und rechnen

function diagramTask(level: Level, rng: Rng, ref: TaskRef, focus?: string): WkCalc | null {
  for (let attempt = 0; attempt < (focus ? 60 : 5); attempt++) {
    const s = rng.pick(LEVER_SYSTEMS)
    const spots = tieSpots(s, false)
    if (spots.length === 0) continue
    const spot = rng.pick(spots)
    // dieselben Werte wie die Antworten der Ableseschritte (auf ganze Prozent gerundet)
    const lc = caseAt(s, spot.c, spot.t)
    if (!lc) continue
    const d = diagramOf(s)
    const figure = [`wk-zd:${s.id}`, 'leer'].join(',')
    const which: 0 | 1 = rng.chance(0.5) ? 0 : 1
    const steps = [tieStep(rng, d, spot.c, spot.t, 0, figure, focus), tieStep(rng, d, spot.c, spot.t, 1, figure, focus), shareStep(rng, lc, which, leverIdOf(lc), focus)]
    if (steps.some((x) => !x)) continue
    const all = steps as GuidedStep[]
    if (!enough(all) || (!shows(all, focus) && attempt < 59)) continue
    const calc = calcOf(
      ref,
      lc,
      all,
      'Lies die Konode ab und rechne mit dem Hebelgesetz',
      `diagramm:${level}:${s.id}:${lc.field.id}:${sideOf(which)}`,
      [...GESETZ, 'wk-zd-konode'],
      T`Eine Legierung mit $c_0 = ${pct(spot.c)}$ B bei $T = ${deg(spot.t)}$. Das Diagramm hat keine Namen der Felder und Linien. Lies auf ganze Prozent ab.`,
    )
    return { ...calc, task: { ...calc.task, functionLatex: T`c_0 = ${pct(spot.c)}\ \mathrm{B}, \quad T = ${deg(spot.t)}` } }
  }
  return null
}

// ---------------------------------------------------------------- Rechenarten des Themas

const ex = (fn: typeof armsTask) => (level: Level, rng: Rng) => fn(level, rng, { level, seed: 1 })

export const HEBEL_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'arme',
    part: 'hebel',
    weights: { 1: 1 },
    errors: ['wk-hebel-arme-seite', 'wk-hebel-bis-achse', 'wk-hebel-arm-ganz', 'wk-hebel-arme-vertauscht', 'wk-hebel-verhaeltnis', 'wk-hebel-durch-100'],
    generate: armsTask,
    example: ex(armsTask),
  },
  {
    kind: 'anteil',
    part: 'hebel',
    weights: { 1: 1 },
    errors: ['wk-hebel-arme-vertauscht', 'wk-hebel-verhaeltnis', 'wk-hebel-durch-100'],
    generate: shareTask,
    example: ex(shareTask),
  },
  {
    kind: 'verhaeltnis',
    part: 'hebel',
    weights: { 2: 2 },
    errors: ['wk-hebel-arme-vertauscht', 'wk-hebel-anteil-statt-verhaeltnis', 'wk-hebel-zusammensetzung', 'wk-hebel-verhaeltnis', 'wk-hebel-durch-100'],
    generate: ratioTask,
    example: ex(ratioTask),
  },
  {
    kind: 'alpha-beta',
    part: 'phasen',
    weights: { 2: 1, 3: 1 },
    errors: ['wk-hebel-arme-vertauscht', 'wk-hebel-verhaeltnis', 'wk-hebel-durch-100', 'wk-hebel-prozent-a', 'wk-hebel-bis-achse'],
    generate: alphaBetaTask,
    example: ex(alphaBetaTask),
  },
  {
    kind: 'gefuege',
    part: 'gefuege',
    weights: { 2: 1, 3: 2 },
    errors: ['wk-hebel-unter-ueber', 'wk-hebel-eutektikum-zuerst', 'wk-hebel-phase-statt-gefuege', 'wk-hebel-bis-achse', 'wk-hebel-arme-vertauscht', 'wk-hebel-durch-100'],
    generate: structureTask,
    example: ex(structureTask),
  },
  {
    kind: 'masse',
    part: 'massen',
    weights: { 3: 1 },
    errors: ['wk-hebel-arme-vertauscht', 'wk-hebel-prozent-mal', 'wk-hebel-verhaeltnis', 'wk-hebel-durch-100'],
    generate: massTask,
    example: ex(massTask),
  },
  {
    kind: 'diagramm',
    part: 'hebel',
    weights: { 3: 1 },
    errors: ['wk-zd-konode-vertauscht', 'wk-zd-konode-legierung', 'wk-zd-achse-a', 'wk-hebel-arme-vertauscht', 'wk-hebel-verhaeltnis', 'wk-hebel-durch-100'],
    generate: diagramTask,
    example: ex(diagramTask),
  },
]
