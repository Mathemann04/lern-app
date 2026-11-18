import { functionErrorRule } from '../analysis/functionErrorRules.ts'
import { type WaveFunctionWrong, checkWaveEntries, checkWaveFunction, sameCurve } from '../analysis/waveFree.ts'
import {
  type PV,
  type WaveAnswer,
  type WaveStepId,
  type WaveTask,
  TWO_PI,
  WAVE_CARD,
  buildWaveWith,
  heightLatex,
  normRange,
  omegaCalc,
  oscRhs,
  parenNeg,
  pv,
  pvDiv,
  pvEq,
  pvLatex,
  pvMul,
  pvNeg,
  pvNum,
  sameModulo,
  waveValueLatex,
} from '../analysis/waveTasks.ts'
import { variablesOf } from '../check/answer.ts'
import type { Explanation } from '../explain/texts.ts'
import { evaluate } from '../expr/evaluate.ts'
import type { Chosen, ExamEntries, ExamItem, ExamItemBuild, ExamOption, ExamPart, ExamTask } from '../exam/types.ts'
import type { Expr } from '../expr/types.ts'
import type { GuidedStep } from '../guided/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { createRng } from '../random/rng.ts'
import { rat } from '../rational.ts'
import { hasChoices, rationalOf } from './items.ts'

// Klausuraufgabe „Graph ablesen“ (M13 Schritt 5b-2a; in 13 der 16 Altklausuren, 3 bis 5 Punkte). Der Graph steht auf dem
// Aufgabenblatt, die Fragen sind die Schritte des Bausteins „Graph ablesen“ der Tätigkeit „Funktionen“
// (analysis/waveTasks.ts, Stufe 4 „wie in der Klausur“), alle zuerst auf Papier. Arten wie in den Altklausuren: meist
// f(x) = A cos(ωx + φ) + b mit Ruhelage, Amplitude, primitiver Periode, Kreisfrequenz, Laufzeitdifferenz und Phasenwinkel
// (Falle: Ruhelage 0); seltener ein Sinus ohne vorgegebene Form (am Ende die Funktionsgleichung, eintippen in jeder
// gleichwertigen Form) und r·arctan(x − a) + b. Folgefehler zählen nicht doppelt: ω zur eigenen Periode, φ zur eigenen
// Laufzeitdifferenz und Kreisfrequenz, die Funktionsgleichung zu den eigenen Werten. Jeder Wert lässt sich eintippen
// (Tastatur der Grenzwerte mit π und Brüchen), gleichwertig bis auf Vielfache von T bzw. 2π wie im freien Modus.
// Noch nicht: r · 2^{ax} + b als c·e^{kx} + d (Schritt 5b-2b).

export const GRAPH_EXAM_TASK = 2

export type GraphExamKind = 'cos' | 'sinFree' | 'arctan'
// in den Altklausuren zehnmal Kosinus mit vorgegebener Form, je einmal Sinus ohne Form und Arkustangens (dazu einmal
// r · 2^{ax} + b, kommt mit Schritt 5b-2b); hier etwas öfter als einmal unter 13, damit sie beim Üben vorkommen
export const GRAPH_EXAM_KINDS: readonly GraphExamKind[] = ['cos', 'cos', 'cos', 'cos', 'cos', 'cos', 'sinFree', 'arctan']

const OSC_STEPS: readonly WaveStepId[] = ['ruhelage', 'amplitude', 'periode', 'kreisfrequenz', 'laufzeit', 'phase']
const ARCTAN_STEPS: readonly WaveStepId[] = ['mitte', 'faktor', 'verschiebung']

// Punkte je Frage: Kosinus 4, Sinus ohne Form 5 (mit der Funktionsgleichung), Arkustangens 3
const POINTS: Partial<Record<WaveStepId, number>> = { ruhelage: 0.5, amplitude: 0.5, periode: 1, kreisfrequenz: 0.5, laufzeit: 1, phase: 0.5, mitte: 1, faktor: 1, verschiebung: 1 }
const FUNCTION_POINTS = 1

// ---------------------------------------------------------------- Werte der Antworten

// Wert einer Antwort: die Zahl als Bruch mal π-Potenz (für Folgefehler)
type WaveValue = { readonly wave: PV }
const valueOf = (option: ExamOption): PV | null => {
  const v = option.value as WaveValue | undefined
  return v && typeof v === 'object' && 'wave' in v ? v.wave : null
}

// Kommazahl → Bruch mal π hoch 0, 1 oder −1 (kleine Nenner); null sonst
export function pvOf(x: number): PV | null {
  if (!Number.isFinite(x)) return null
  for (const p of [0, 1, -1] as const) {
    const q = rationalOf(x / Math.pow(Math.PI, p), 100)
    if (q) return pv(q, p)
  }
  return null
}

// Wert einer eingetippten Zahl für spätere Fragen; null: keine Zahl (dann rechnen spätere Fragen mit dem richtigen Wert)
function typedValue(input: readonly (readonly string[])[]): WaveValue | null {
  const latex = (input[0]?.[0] ?? '').trim()
  const parsed = latex === '' ? null : parseLatex(latex)
  if (!parsed?.ok || variablesOf(parsed.expr).size > 0) return null
  const p = pvOf(evaluate(parsed.expr, {}))
  return p ? { wave: p } : null
}

// ---------------------------------------------------------------- Fragen nach einem Wert

type WrongValue = { readonly value: PV; readonly rule: string }
// erwarteter Wert aus den eigenen früheren Antworten, mit typischen Fehlern dazu und dem Lösungsweg
// shown: rechte Seite der Antwort, wenn sich der Wert in ]−π, π] nicht als Bruch mal π-Potenz schreiben lässt
type Follow = { readonly value: PV; readonly wrongs: readonly WrongValue[]; readonly explanation: Explanation; readonly shown?: string }

type ValueItemSpec = {
  readonly id: string
  readonly step: GuidedStep
  readonly answer: WaveAnswer
  readonly question?: string
  readonly dependsOn?: readonly string[]
  readonly follow?: (chosen: Chosen) => Follow | null
}

const contentOf = (a: WaveAnswer, v: PV) => `$${a.name} = ${waveValueLatex(a.step, v)}$`

// Kästchen für einen Wert: geprüft wie im freien Modus der Tätigkeit (gleichwertig bis auf Vielfache von modulo, typische
// Fehler, gerundet: „Gib den Wert genau an“)
function valueEntries(a: WaveAnswer): ExamEntries {
  return {
    groups: [{ shape: 'number', label: `${a.name} =`, count: 1 }],
    keyboard: { kind: 'limit' },
    check: (input) => checkWaveEntries([a], input),
    valueOf: typedValue,
  }
}

function valueItem(s: ValueItemSpec): ExamItem {
  const a = s.answer
  // Wert jeder Antwort der Tätigkeit (richtig und alle falschen)
  const values = new Map<string, PV>([[contentOf(a, a.value), a.value], ...a.wrongs.map((w): [string, PV] => [contentOf(a, w.value), w.value])])
  const base: ExamOption[] = s.step.choices.map((c) => {
    const v = values.get(c.content)
    if (!v) throw new Error(`Graph ablesen: Wert von ${c.content} unbekannt`)
    return {
      id: c.content,
      content: c.content,
      value: { wave: v } satisfies WaveValue,
      ...(c.errorRuleId ? { errorRuleId: c.errorRuleId } : {}),
      ...(!c.correct && c.whyWrong ? { why: c.whyWrong } : {}),
    }
  })
  const correct = contentOf(a, a.value)
  const entries = valueEntries(a)
  return {
    id: s.id,
    title: s.step.title,
    question: s.question ?? s.step.question,
    points: POINTS[a.step] ?? 1,
    dependsOn: s.dependsOn ?? [],
    paperFirst: true,
    cards: s.step.cards,
    build: (chosen): ExamItemBuild => {
      const plain: ExamItemBuild = { options: base, expected: correct, correct, explanation: s.step.explanation, entries }
      const f = s.follow ? s.follow(chosen) : null
      if (!f || sameModulo(f.value, a.value, a.modulo)) return plain
      // Eine falsche Antwort der richtigen Lösung mit demselben Wert (bis auf Vielfache von modulo) fällt weg, an ihre Stelle
      // tritt die erwartete (Befund der Prüfung: gewählt gab sie sonst keine Punkte, eingetippt volle)
      const expected = f.shown ? `$${a.name} = ${f.shown}$` : contentOf(a, f.value)
      const kept = base.filter((o) => {
        const v = valueOf(o)
        return o.id !== expected && !(v !== null && sameModulo(v, f.value, a.modulo))
      })
      return {
        options: [...kept, { id: expected, content: expected, value: { wave: f.value } satisfies WaveValue }],
        expected,
        correct,
        explanation: f.explanation,
        entries: valueEntries({ ...a, value: f.value, wrongs: f.wrongs }),
        correctEntries: entries,
      }
    },
  }
}

// eigener Wert einer früheren Frage; null, wenn er gleich dem richtigen ist oder nicht lesbar
function own(chosen: Chosen, id: string, right: PV): PV | null {
  const v = valueOf(chosen(id))
  return v && !pvEq(v, right) ? v : null
}

// Rechnungen mit eigenen Werten können aus den Werten mit π hinausführen (z. B. π²): dann keine Folgefehler
function attempt<T>(f: () => T): T | null {
  try {
    return f()
  } catch {
    return null
  }
}

// ω aus der eigenen Periode
function omegaFollow(periodId: string, T: PV): (chosen: Chosen) => Follow | null {
  return (chosen) => {
    const ownT = own(chosen, periodId, T)
    if (!ownT || ownT.q.n === 0n) return null
    return attempt(() => {
      const omega = pvDiv(TWO_PI, ownT)
      const wrongs: WrongValue[] = [
        { value: pvDiv(ownT, TWO_PI), rule: 'fkt-gr-omega-inverse' },
        { value: pvDiv(pv(rat(1)), ownT), rule: 'fkt-gr-omega-freq' },
        { value: pvDiv(pv(rat(1), 1), ownT), rule: 'fkt-gr-omega-pi' },
      ]
      const line = `\\omega = ${omegaCalc(ownT, omega)}`
      return { value: omega, wrongs, explanation: { detailed: `Mit deiner Periode $T = ${pvLatex(ownT)}$: In einer Periode wächst $\\omega x$ um $2\\pi$, also $${line}$.`, short: `$${line}$` } }
    })
  }
}

// φ aus der eigenen Laufzeitdifferenz und Kreisfrequenz
function phaseFollow(shiftId: string, omegaId: string, shift: PV, omega: PV): (chosen: Chosen) => Follow | null {
  return (chosen) => {
    const ownShift = own(chosen, shiftId, shift)
    const ownOmega = own(chosen, omegaId, omega)
    if (!ownShift && !ownOmega) return null
    const s = ownShift ?? shift
    const w = ownOmega ?? omega
    return attempt(() => {
      const raw = pvMul(w, s)
      const normed = attempt(() => normRange(raw, TWO_PI))
      // ohne π-Potenz 1 (z. B. 16/π) lässt sich der Wert nur als Rechnung in ]−π, π] bringen: \frac{16}{\pi} - 2\pi
      const n = Math.ceil(pvNum(raw) / (2 * Math.PI) - 0.5)
      const shown = normed || n === 0 ? null : `${pvLatex(raw)} ${n > 0 ? '-' : '+'} ${2 * Math.abs(n)}\\pi`
      const phi = normed ?? raw
      const moved = shown ?? (pvEq(raw, phi) ? null : pvLatex(phi))
      const wrap = moved ? ` Damit $-\\pi < \\varphi \\le \\pi$ gilt, ${pvNum(raw) > 0 ? 'ziehst du Vielfache von $2\\pi$ ab' : 'addierst du Vielfache von $2\\pi$'}: $\\varphi = ${moved}$.` : ''
      const divided = attempt(() => pvDiv(s, w))
      const wrongs: WrongValue[] = [
        { value: s, rule: 'fkt-gr-shift-phi' },
        ...(divided ? [{ value: divided, rule: 'fkt-gr-phase-div' }] : []),
        { value: attempt(() => normRange(pvNeg(raw), TWO_PI)) ?? pvNeg(raw), rule: 'fkt-gr-shift-dir' },
      ]
      const line = `\\varphi = \\omega \\cdot \\frac{\\varphi}{\\omega} = ${pvLatex(w)} \\cdot ${parenNeg(s)} = ${pvLatex(raw)}`
      return { value: phi, wrongs, explanation: { detailed: `Mit deinen Werten: $${line}$.${wrap}`, short: `$${line}$` }, ...(shown ? { shown } : {}) }
    })
  }
}

// ---------------------------------------------------------------- Funktionsgleichung (Sinus ohne vorgegebene Form)

type OscValues = { readonly A: PV; readonly b: PV; readonly omega: PV; readonly phi: PV }

const rhsOf = (v: OscValues) => oscRhs('sin', v.A, v.omega, v.phi, v.b)
const exprOf = (latex: string): Expr => {
  const parsed = parseLatex(latex)
  if (!parsed.ok) throw new Error(`Formel nicht lesbar: ${latex}`)
  return parsed.expr
}

// falsche Gleichungen aus typischen Fehlern; nur solche mit einer anderen Kurve, höchstens drei
function functionWrongs(v: OscValues, shift: PV, period: number): { readonly rhs: string; readonly rule: string }[] {
  const target = exprOf(rhsOf(v))
  const candidates = [
    { rhs: attempt(() => oscRhs('sin', v.A, v.omega, shift, v.b)), rule: 'fkt-gr-shift-phi' },
    { rhs: oscRhs('sin', v.A, v.omega, pvNeg(v.phi), v.b), rule: 'fkt-gr-shift-dir' },
    { rhs: oscRhs('cos', v.A, v.omega, v.phi, v.b), rule: 'fkt-gr-ref-point' },
    { rhs: v.b.q.n === 0n ? null : oscRhs('sin', v.A, v.omega, v.phi, pv(rat(0))), rule: 'fkt-gr-rest-zero' },
    { rhs: attempt(() => oscRhs('sin', v.A, v.omega, pvDiv(shift, v.omega), v.b)), rule: 'fkt-gr-phase-div' },
  ]
  const out: { rhs: string; rule: string }[] = []
  const kept: Expr[] = [target]
  for (const c of candidates) {
    if (!c.rhs || out.length >= 3) continue
    const e = exprOf(c.rhs)
    if (kept.some((k) => sameCurve(k, e, period))) continue
    kept.push(e)
    out.push({ rhs: c.rhs, rule: c.rule })
  }
  return out
}

type FunctionItemSpec = {
  readonly id: string
  readonly truth: OscValues
  readonly shift: PV
  readonly T: PV
  readonly ids: { readonly b: string; readonly A: string; readonly omega: string; readonly phi: string }
  readonly order: readonly number[]
}

function functionItem(s: FunctionItemSpec): ExamItem {
  const period = pvNum(s.T)
  const show = (rhs: string) => `$f(x) = ${rhs}$`
  const options = (v: OscValues, shift: PV) => {
    const right = { id: show(rhsOf(v)), content: show(rhsOf(v)) }
    const wrongs = functionWrongs(v, shift, period).map((w) => ({ id: show(w.rhs), content: show(w.rhs), errorRuleId: w.rule, why: functionErrorRule(w.rule).why }))
    return { right, wrongs }
  }
  const truth = options(s.truth, s.shift)
  // Reihenfolge fest je Aufgabe (sonst stünde die richtige immer oben)
  const ordered = [truth.right, ...truth.wrongs]
  const base: ExamOption[] = s.order.filter((i) => i < ordered.length).map((i) => ordered[i])
  const correct = truth.right.id
  const baseExprs = new Map(base.map((o) => [o.id, exprOf(o.content.replace(/^\$f\(x\) = /, '').replace(/\$$/, ''))]))
  const entriesFor =(v: OscValues, shift: PV): ExamEntries => {
    const target = exprOf(rhsOf(v))
    const wrongs: WaveFunctionWrong[] = functionWrongs(v, shift, period).map((w) => ({ expr: exprOf(w.rhs), rule: w.rule }))
    return {
      groups: [{ shape: 'term', label: 'f(x) =', count: 1, name: 'Deine Funktionsgleichung' }],
      keyboard: { kind: 'derivative', constants: true },
      check: (input) => checkWaveFunction((input[0]?.[0] ?? '').trim(), target, period, wrongs),
    }
  }
  const entries = entriesFor(s.truth, s.shift)
  const line = (v: OscValues) => `f(x) = ${rhsOf(v)}`
  const explanation: Explanation = {
    detailed: `Mit $A = ${heightLatex(s.truth.A)}$, $\\omega = ${pvLatex(s.truth.omega)}$, $\\varphi = ${pvLatex(s.truth.phi)}$ und $b = ${heightLatex(s.truth.b)}$ ist $${line(s.truth)}$. Jede andere Form mit derselben Kurve stimmt auch, z. B. als Kosinus mit $\\cos u = \\sin\\left(u + \\frac{\\pi}{2}\\right)$.`,
    short: `$${line(s.truth)}$`,
  }
  return {
    id: s.id,
    title: 'Funktionsgleichung',
    question: 'Wie lautet $f(x)$?',
    points: FUNCTION_POINTS,
    dependsOn: [s.ids.b, s.ids.A, s.ids.omega, s.ids.phi],
    final: true,
    paperFirst: true,
    cards: [WAVE_CARD.schwingung, WAVE_CARD.phase],
    build: (chosen): ExamItemBuild => {
      const plain: ExamItemBuild = { options: base, expected: correct, correct, explanation, entries }
      const pick = (id: string, right: PV) => valueOf(chosen(id)) ?? right
      const mine: OscValues = { b: pick(s.ids.b, s.truth.b), A: pick(s.ids.A, s.truth.A), omega: pick(s.ids.omega, s.truth.omega), phi: pick(s.ids.phi, s.truth.phi) }
      if (pvEq(mine.b, s.truth.b) && pvEq(mine.A, s.truth.A) && pvEq(mine.omega, s.truth.omega) && pvEq(mine.phi, s.truth.phi)) return plain
      const own = attempt(() => show(rhsOf(mine)))
      if (!own) return plain
      const ownExpr = attempt(() => exprOf(rhsOf(mine)))
      // dieselbe Kurve wie richtig (z. B. φ um 2π verschoben): wie richtig
      if (!ownExpr || sameCurve(ownExpr, exprOf(rhsOf(s.truth)), period)) return plain
      const ownEntries = attempt(() => entriesFor(mine, attempt(() => pvDiv(mine.phi, mine.omega)) ?? s.shift))
      if (!ownEntries) return plain
      // eine falsche Antwort der richtigen Lösung mit derselben Kurve fällt weg, an ihre Stelle tritt die erwartete (Befund der
      // Prüfung)
      const kept = base.filter((o) => o.id !== own && (o.id === correct || !sameCurve(baseExprs.get(o.id)!, ownExpr, period)))
      return {
        options: [...kept, { id: own, content: own }],
        expected: own,
        correct,
        explanation: { detailed: `Mit deinen Werten $A = ${heightLatex(mine.A)}$, $\\omega = ${pvLatex(mine.omega)}$, $\\varphi = ${pvLatex(mine.phi)}$ und $b = ${heightLatex(mine.b)}$: $${line(mine)}$.`, short: `$${line(mine)}$` },
        entries: ownEntries,
        correctEntries: entries,
      }
    },
  }
}

// ---------------------------------------------------------------- Aufgabe

const NOTE_FORM = 'Dabei ist $A > 0$, $\\omega > 0$ und $-\\pi < \\varphi \\le \\pi$.'
const NOTE_REASON = 'Begründe jeden Wert am Graphen. Ohne Taschenrechner.'

function oscParts(t: WaveTask, free: boolean, order: readonly number[]): ExamPart[] {
  const step = (id: WaveStepId) => t.steps.find((x) => x.id === id)!
  const answer = (id: WaveStepId) => t.answers.find((x) => x.step === id)!
  const d = t.data
  if (d.kind === 'arctan') throw new Error('keine Schwingung')
  const item = (part: string, id: WaveStepId, extra: Partial<ValueItemSpec> = {}) => valueItem({ id: `${part}-${id}`, step: step(id), answer: answer(id), ...extra })
  const part = (id: string, prompt: string, items: readonly ExamItem[]): ExamPart => ({ id, prompt, points: items.reduce((s, x) => s + x.points, 0), items })
  const sinForm = 'Schreibe $f$ als $f(x) = A\\sin(\\omega x + \\varphi) + b$ mit $A > 0$, $\\omega > 0$ und $-\\pi < \\varphi \\le \\pi$.'
  const parts: ExamPart[] = [
    part('a', 'Bestimme die Ruhelage $b$ und die Amplitude $A$.', [item('a', 'ruhelage'), item('a', 'amplitude')]),
    part('b', 'Bestimme die primitive Periode $T$ und die Kreisfrequenz $\\omega$.', [
      item('b', 'periode'),
      item('b', 'kreisfrequenz', { dependsOn: ['b-periode'], follow: omegaFollow('b-periode', d.T) }),
    ]),
  ]
  const laufzeit = item('c', 'laufzeit', free ? { question: `${sinForm} Wie groß ist die Laufzeitdifferenz $\\frac{\\varphi}{\\omega}$?` } : {})
  const phase = item('c', 'phase', { dependsOn: ['c-laufzeit', 'b-kreisfrequenz'], follow: phaseFollow('c-laufzeit', 'b-kreisfrequenz', d.shift, d.omega) })
  if (!free) return [...parts, part('c', 'Bestimme die Laufzeitdifferenz $\\frac{\\varphi}{\\omega}$ und den Phasenwinkel $\\varphi$.', [laufzeit, phase])]
  const fn = functionItem({
    id: 'c-funktion',
    truth: { A: d.A, b: d.b, omega: d.omega, phi: d.phi },
    shift: d.shift,
    T: d.T,
    ids: { b: 'a-ruhelage', A: 'a-amplitude', omega: 'b-kreisfrequenz', phi: 'c-phase' },
    order,
  })
  return [...parts, part('c', 'Gib eine Funktionsgleichung von $f$ an.', [laufzeit, phase, fn])]
}

function arctanParts(t: WaveTask): ExamPart[] {
  const items = ARCTAN_STEPS.map((id) => valueItem({ id: `a-${id}`, step: t.steps.find((x) => x.id === id)!, answer: t.answers.find((x) => x.step === id)! }))
  return [{ id: 'a', prompt: 'Bestimme $r$, $a$ und $b$.', points: items.reduce((s, x) => s + x.points, 0), items }]
}

function tryBuild(seed: number, attempt: number, kind: GraphExamKind): ExamTask | null {
  const rng = createRng(`mathe-klausur-${GRAPH_EXAM_TASK}:${seed}:${attempt}`)
  const waveKind = kind === 'cos' ? 'cos' : kind === 'sinFree' ? 'sin' : 'arctan'
  const t = buildWaveWith(rng, { level: 4, seed }, waveKind, kind === 'arctan' ? ARCTAN_STEPS : OSC_STEPS)
  if (!t) return null
  const order = rng.shuffle([0, 1, 2, 3])
  const parts = kind === 'arctan' ? arctanParts(t) : oscParts(t, kind === 'sinFree', order)
  const common = { title: 'Graph ablesen', graph: t.graph, resultGraph: t.resultGraph, parts, form: `abl2|${kind}|${t.form}` }
  if (kind === 'cos') return { ...common, intro: 'Die Abbildung zeigt den Graphen der Funktion', givenLatex: 'f(x) = A\\cos(\\omega x + \\varphi) + b', note: `${NOTE_FORM} ${NOTE_REASON}` }
  if (kind === 'sinFree') return { ...common, intro: 'Die Abbildung zeigt den Graphen einer Sinusschwingung $f$ mit Ruhelage.', givenLatex: '', note: NOTE_REASON }
  return { ...common, intro: 'Die Abbildung zeigt den Graphen der Funktion', givenLatex: 'f(x) = r\\arctan(x - a) + b', note: `Die gestrichelten Linien sind waagrechte Asymptoten. ${NOTE_REASON}` }
}

export function buildGraphExam(seed: number): ExamTask {
  // Art einmal je Nummer; die Versuche ändern nur die Zahlen
  const kind = createRng(`mathe-klausur-${GRAPH_EXAM_TASK}:${seed}:art`).pick(GRAPH_EXAM_KINDS)
  for (let attempt = 0; attempt < 200; attempt++) {
    const task = tryBuild(seed, attempt, kind)
    if (task && hasChoices(task)) return task
  }
  throw new Error(`Klausuraufgabe Graph ablesen: keine Aufgabe zu ${seed}`)
}
