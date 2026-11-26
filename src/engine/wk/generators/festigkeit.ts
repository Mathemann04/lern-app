import type { Choice, GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { wkFigureById } from '../figures.ts'
import { PHASE_SYSTEMS, type PhaseSystem, diagramOf } from '../phaseDiagram.ts'
import { type StrengthTrend, type WrongStrength, strengthBands, strengthShape, strengthTrend } from '../strength.ts'
import { type WkCalc, type WkGenerator, type WrongValue, wkChoices } from './shared.ts'

// Festigkeit über der Zusammensetzung (M5 Schritt 3b-2, docs/WERKSTOFFKUNDE.md Kapitel 5 „Festigkeit über der Zusammensetzung“
// und Kapitel 3 „Mischkristallverfestigung“): „Welcher Verlauf passt?“ Unter der Frage das Zustandsdiagramm, die Antworten sind
// Verläufe von R_m (Bild „wk-rm:…,nur“, engine/wk/strength.ts); die falschen zeigen typische Fehler (WRONG_STRENGTHS). Nur
// erfundene Systeme (Regeln §3): Linsen, eutektisch fest unlöslich, eutektisch mit Randlöslichkeit.
// Vertiefung: beschriftetes Diagramm, ein Schritt. Klausurniveau: unbeschriftet, dann an einer markierten Legierung „Was
// geschieht mit R_m bei etwas mehr B, und warum?“ (strengthTrend).

const T = String.raw
const CARDS = ['wk-hebel-festigkeit']

export const STRENGTH_SYSTEMS: readonly PhaseSystem[] = PHASE_SYSTEMS.filter((s) => !s.source && (s.type === 'lens' || s.type === 'eutectic' || s.type === 'eutecticSolubility'))

// Fehlerregel je falschem Verlauf
export const STRENGTH_RULES: Readonly<Record<WrongStrength, string>> = {
  tal: 'wk-hebel-rm-tal',
  gerade: 'wk-hebel-rm-gerade',
  'mk-sinkt': 'wk-hebel-rm-mk-sinkt',
  'mk-gerade': 'wk-hebel-rm-mk-gerade',
  'wie-mk': 'wk-hebel-rm-wie-mk',
}

// Falsche Verläufe je Typ. Bei Randlöslichkeit fehlen die Fehler im Mischkristall: Die Randfelder sind unten so schmal, dass
// man den Unterschied im kleinen Bild kaum sähe.
export function wrongStrengthsOf(s: PhaseSystem): readonly WrongStrength[] {
  if (s.type === 'lens') return ['mk-gerade', 'mk-sinkt']
  return ['tal', 'gerade', 'wie-mk']
}

const num = (x: number) => (Number.isInteger(x) ? String(x) : String(x).replace('.', '{,}'))
const pct = (x: number) => T`${num(x)}\,\%`

// ---------------------------------------------------------------- Schritt 1: Verlauf wählen

const choiceFigure = (s: PhaseSystem, blank: boolean, wrong?: WrongStrength) => [`wk-rm:${s.id}`, ...(blank ? ['leer'] : []), 'nur', ...(wrong ? [`f-${wrong}`] : [])].join(',')

function curveChoices(rng: Rng, s: PhaseSystem, blank: boolean, focus?: string): Choice[] {
  const d = diagramOf(s)
  const truth = strengthShape(d)
  const figures = new Map<string, string>([[truth, choiceFigure(s, blank)]])
  const wrong: WrongValue[] = wrongStrengthsOf(s).flatMap((w) => {
    const text = strengthShape(d, w)
    if (figures.has(text) || !wkFigureById(choiceFigure(s, blank, w))) return []
    figures.set(text, choiceFigure(s, blank, w))
    return [{ rule: STRENGTH_RULES[w], key: text, content: text }]
  })
  return wkChoices(rng, { key: truth, content: truth }, wrong, focus).map((c) => ({ ...c, figure: figures.get(c.content) }))
}

function curveExplanation(s: PhaseSystem): { detailed: string; short: string } {
  if (s.type === 'lens')
    return {
      detailed: 'Die beiden Stoffe lösen sich im Festen in jedem Verhältnis: Unten im Diagramm liegt überall ein Mischkristall. Jedes Metall verfestigt das andere (Mischkristallverfestigung: gelöste Fremdatome verzerren das Gitter und behindern die Versetzungen). Deshalb steigt $R_m$ von beiden reinen Metallen aus an und hat dazwischen ein Maximum.',
      short: 'Mischkristall überall: Bogen mit dem Maximum zwischen den reinen Metallen.',
    }
  const cE = 'cE' in s ? s.cE : 0
  const eutectic = T`Das Eutektikum bei $c_E = ${pct(cE)}$ B ist ein sehr feines Gemenge der beiden Phasen; es liegt über der Geraden: eine Spitze.`
  if (s.type === 'eutectic')
    return {
      detailed: T`A und B lösen sich im Festen nicht: Unten liegen überall Kristalle von A und B nebeneinander, kein Mischkristall. In diesem Feld mit zwei festen Phasen liegt $R_m$ etwa auf einer Geraden zwischen den reinen Metallen. ${eutectic}`,
      short: T`Gerade zwischen den reinen Metallen, Spitze beim feinen Eutektikum ($c_E = ${pct(cE)}$).`,
    }
  return {
    detailed: T`Links und rechts liegen schmale Randfelder mit α- bzw. β-Mischkristallen: Dort steigt $R_m$ mit dem gelösten Anteil. Dazwischen, im Feld $\alpha + \beta$, liegt $R_m$ etwa auf einer Geraden zwischen den Werten an den Grenzen. ${eutectic}`,
    short: T`Randfelder steigen, im Feld $\alpha + \beta$ eine Gerade mit einer Spitze beim Eutektikum ($c_E = ${pct(cE)}$).`,
  }
}

function curveStep(rng: Rng, s: PhaseSystem, blank: boolean, focus?: string): GuidedStep {
  return {
    id: 'verlauf',
    title: 'Festigkeit über der Zusammensetzung',
    question: 'Welcher Verlauf von $R_m$ passt zum Diagramm?',
    choices: curveChoices(rng, s, blank, focus),
    hint: 'Lies die Felder am unteren Rand des Diagramms ab: Wo liegt ein Mischkristall, wo liegen zwei feste Phasen nebeneinander, und gibt es ein Eutektikum?',
    explanation: curveExplanation(s),
    cards: CARDS,
    figure: [`wk-zd:${s.id}`, ...(blank ? ['leer'] : [])].join(','),
  }
}

// ---------------------------------------------------------------- Schritt 2 (Klausurniveau): etwas mehr B

const TREND_TEXTS: Readonly<Record<StrengthTrend | 'weicher', string>> = {
  'mehr-geloest': '$R_m$ steigt: Im Mischkristall ist dann mehr gelöst.',
  'weniger-geloest': '$R_m$ sinkt: Im Mischkristall ist dann weniger gelöst.',
  'mehr-eutektikum': '$R_m$ steigt: Es entsteht mehr feines Eutektikum.',
  'weniger-eutektikum': '$R_m$ sinkt: Es entsteht weniger feines Eutektikum.',
  weicher: '$R_m$ sinkt: Gelöste Fremdatome machen das Gitter weicher.',
}
const SOLUTION_TRENDS: readonly StrengthTrend[] = ['mehr-geloest', 'weniger-geloest']

// Fehler hinter einer falschen Begründung: eine Phase statt zwei (oder umgekehrt), die andere Richtung derselben Begründung
export function trendRule(truth: StrengthTrend, chosen: StrengthTrend | 'weicher'): string {
  if (chosen === 'weicher') return 'wk-hebel-rm-mk-sinkt'
  const solution = SOLUTION_TRENDS.includes(truth)
  if (solution !== SOLUTION_TRENDS.includes(chosen)) return 'wk-hebel-rm-feld'
  return solution ? 'wk-hebel-rm-geloest' : 'wk-hebel-rm-seite'
}

// Legierungen für den zweiten Schritt: Linse nahe den reinen Metallen; eutektisch im Feld mit zwei Phasen, wo das Eutektikum
// wirklich entsteht (zwischen den Enden der eutektischen Waagrechten), mindestens 5 % von c_E und 3 % von den Grenzen
export function trendAlloys(s: PhaseSystem): readonly number[] {
  const d = diagramOf(s)
  const borders = strengthBands(d).flatMap((b) => [b.from, b.to])
  const [lo, hi] = s.type === 'eutecticSolubility' ? [s.alphaMax, s.betaMax] : [0, 100]
  const out: number[] = []
  for (let c = 5; c <= 95; c += 5) {
    if (strengthTrend(d, c) === null || borders.some((x) => x > 0 && x < 100 && Math.abs(x - c) < 3)) continue
    if (s.type !== 'lens' && (c < lo + 3 || c > hi - 3 || Math.abs(c - ('cE' in s ? s.cE : 0)) < 5)) continue
    if (s.type === 'lens' && (c < 10 || c > 90)) continue
    if (!wkFigureById(`wk-zd:${s.id},leer,s${c}`)) continue
    out.push(c)
  }
  return out
}

function trendExplanation(s: PhaseSystem, c0: number, trend: StrengthTrend): { detailed: string; short: string } {
  const cE = 'cE' in s ? s.cE : 0
  const lens = s.type === 'lens' ? 'Bei der Linse liegt unten überall ein Mischkristall. ' : ''
  if (trend === 'mehr-geloest')
    return {
      detailed: `${lens}Die Legierung liegt nahe dem reinen A: A ist das Grundmetall, B ist gelöst. Mit mehr B sind mehr Fremdatome gelöst, sie verzerren das Gitter stärker und behindern die Versetzungen: $R_m$ steigt.`,
      short: 'Mehr gelöstes B, mehr Mischkristallverfestigung: $R_m$ steigt.',
    }
  if (trend === 'weniger-geloest')
    return {
      detailed: `${lens}Die Legierung liegt nahe dem reinen B: B ist das Grundmetall, A ist gelöst. Mit mehr B ist weniger A gelöst, die Verfestigung nimmt ab: $R_m$ sinkt zum reinen B hin.`,
      short: 'Weniger gelöstes A, weniger Verfestigung: $R_m$ sinkt.',
    }
  if (trend === 'mehr-eutektikum')
    return {
      detailed: T`Unten liegen zwei feste Phasen nebeneinander, und die Legierung ist untereutektisch ($c_0 = ${pct(c0)} < c_E = ${pct(cE)}$). Mit mehr B rückt sie näher an $c_E$: Der Anteil des feinen Eutektikums wächst, der der Primärkristalle sinkt. $R_m$ steigt zum Eutektikum hin.`,
      short: 'Näher an $c_E$, mehr feines Eutektikum: $R_m$ steigt.',
    }
  return {
    detailed: T`Unten liegen zwei feste Phasen nebeneinander, und die Legierung ist übereutektisch ($c_0 = ${pct(c0)} > c_E = ${pct(cE)}$). Mit mehr B entfernt sie sich von $c_E$: Der Anteil der Primärkristalle der B-Seite wächst, der des feinen Eutektikums sinkt. $R_m$ sinkt.`,
    short: 'Weiter weg von $c_E$, weniger feines Eutektikum: $R_m$ sinkt.',
  }
}

function trendStep(rng: Rng, s: PhaseSystem, c0: number, focus?: string): GuidedStep {
  const trend = strengthTrend(diagramOf(s), c0)!
  const others = (Object.keys(TREND_TEXTS) as (StrengthTrend | 'weicher')[]).filter((k) => k !== trend)
  const wrong: WrongValue[] = others.map((k) => ({ rule: trendRule(trend, k), key: k, content: TREND_TEXTS[k] }))
  return {
    id: 'aenderung',
    title: 'Etwas mehr B',
    question: T`Die senkrechte Linie markiert eine langsam abgekühlte Legierung mit $c_0 = ${pct(c0)}$ B. Was geschieht mit $R_m$, wenn sie etwas mehr B enthält, und warum?`,
    choices: wkChoices(rng, { key: trend, content: TREND_TEXTS[trend] }, wrong, focus),
    hint: T`In welchem Feld liegt die Legierung unten im Diagramm? Bei einem Mischkristall: Welcher Stoff ist gelöst? Bei zwei festen Phasen: Auf welcher Seite des Eutektikums liegt sie?`,
    explanation: trendExplanation(s, c0, trend),
    cards: CARDS,
    figure: `wk-zd:${s.id},leer,s${c0}`,
  }
}

// ---------------------------------------------------------------- Aufgabe

const shows = (steps: readonly GuidedStep[], focus: string | undefined) => !focus || steps.some((x) => x.choices.some((ch) => ch.errorRuleId === focus))

function strengthTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): WkCalc | null {
  const exam = level === 3
  for (let attempt = 0; attempt < (focus ? 80 : 5); attempt++) {
    const types = [...new Set(STRENGTH_SYSTEMS.map((s) => s.type))]
    const type = sub && types.includes(sub as PhaseSystem['type']) ? sub : rng.pick(types)
    const s = rng.pick(STRENGTH_SYSTEMS.filter((x) => x.type === type))
    const steps = [curveStep(rng, s, exam, focus)]
    let c0: number | null = null
    if (exam) {
      const alloys = trendAlloys(s)
      if (alloys.length === 0) continue
      c0 = rng.pick(alloys)
      steps.push(trendStep(rng, s, c0, focus))
    }
    if (steps.some((x) => x.choices.length < 3) || (!shows(steps, focus) && attempt < (focus ? 79 : 4))) continue
    const trend = c0 === null ? '' : `:${strengthTrend(diagramOf(s), c0)}`
    return { task: taskOf(ref, s, steps, exam, c0), form: `festigkeit:${level}:${s.id}${trend}`, substance: s.id }
  }
  return null
}

function taskOf(ref: TaskRef, s: PhaseSystem, steps: GuidedStep[], exam: boolean, c0: number | null): WkCalc['task'] {
  const blank = exam ? ' Das Diagramm hat keine Namen der Felder und Linien.' : ''
  const bands = exam ? 'Unter den Kurven sind die Grenzen der Felder am unteren Rand des Diagramms gestrichelt.' : 'Die Bänder unter den Kurven sind die Felder am unteren Rand des Diagramms: grau hinterlegt zwei feste Phasen, sonst ein Mischkristall.'
  const result = [`wk-rm:${s.id}`, ...(exam ? ['leer'] : []), ...(c0 !== null ? [`c${c0}`] : [])].join(',')
  return {
    ref,
    instruction: 'Wähle den passenden Verlauf',
    note: `Zustandsdiagramm eines erfundenen Systems A–B.${blank} Gesucht ist die Festigkeit $R_m$ langsam abgekühlter Legierungen über der Zusammensetzung, schematisch und ohne Zahlen. ${bands}`,
    steps,
    cards: CARDS,
    resultText: `Im Bild unter dem Diagramm: $R_m$ über der Zusammensetzung. ${steps.map((x) => x.explanation.short).join(' ')}`,
    resultFigure: result,
  }
}

export const FESTIGKEIT_GENERATORS: readonly WkGenerator[] = [
  {
    kind: 'festigkeit',
    part: 'festigkeit',
    weights: { 2: 1, 3: 1 },
    errors: [...new Set([...Object.values(STRENGTH_RULES), 'wk-hebel-rm-feld', 'wk-hebel-rm-seite', 'wk-hebel-rm-geloest'])],
    generate: (level, rng, ref, focus) => strengthTask(level, rng, ref, focus),
    example: (level, rng, sub) => strengthTask(level, rng, { level, seed: 1 }, undefined, sub),
  },
]
