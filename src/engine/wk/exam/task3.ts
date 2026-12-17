import { tolerantWrongs } from '../../chem/generators/shared.ts'
import { fromStep } from '../../exam/fromStep.ts'
import type { Chosen, ExamItem, ExamItemBuild, ExamOption, ExamPart, ExamTask } from '../../exam/types.ts'
import type { Choice, GuidedStep } from '../../guided/types.ts'
import { formatLatex, readNumber, roundSignificant } from '../../quantity/numberDe.ts'
import { type Rational, ratCmp, ratDiv, ratSign, ratToNumber } from '../../rational.ts'
import { type Rng, createRng } from '../../random/rng.ts'
import { wkErrorRule } from '../errorRules.ts'
import { tensileFigureId, wkFigureById } from '../figures.ts'
import { TENSILE_CLASSES, type TensileClass, type TensilePointKind, randomSpec, tensileSpecId } from '../tensile.ts'
import { areaStep } from '../generators/zugHooke.ts'
import { type Sample, elongationStep, forcesText, fromMaterial, ratioStep, reductionStep, sample, tensileStep, yieldStep, yieldSymbol } from '../generators/zugMesswerte.ts'
import { type Built, boltBackwards, boltForceStep, boltLoadParts } from '../generators/zugProben.ts'
import { NAMES, type PointQuestion, meaningQuestions, pointStep } from '../generators/zugTippen.ts'

// Klausuraufgabe 3 „Zugversuch“ (M5 Schritt 4c, docs/PLAN-M5.md, „Klausurmodus“; Rechenschemata 6, 7 und 9 in docs/WERKSTOFFKUNDE.md,
// Kapitel 2 Teil 1), 10 Punkte. Alle Werte, Antworten und Lösungswege kommen aus den Schritten des Themas „Zugversuch“
// (zugMesswerte.ts, zugTippen.ts, zugProben.ts); die Kennwerte sind erfunden, aber typisch (tensile.ts, randomSpec).
// a) Festigkeit aus den Messwerten einer Rundprobe (4): Querschnitt S₀, Streckgrenze R_eH bzw. Dehngrenze R_p0,2, Zugfestigkeit R_m,
//    Streckgrenzenverhältnis. Folgefehler: Spannungen mit dem eigenen S₀, das Verhältnis mit den eigenen Spannungen.
// b) Verformung (2): Bruchdehnung A und Brucheinschnürung Z.
// c) Kurve deuten (2): σ-ε-Kurve einer zweiten Probe auf dem Blatt (mit Lupe, Stellen nummeriert): welche Stelle zu einer
//    Streckgrenze gehört (ohne ausgeprägte Streckgrenze R_p0,2 ohne Parallele, falsche Stelle bei 0,2 % Gesamtdehnung) und welche zu
//    einer Bedeutung (bleibende Verformung, Fließen, Einschnürung, höchste Nennspannung). Eine zweite Probe, damit man die Ergebnisse
//    aus a) nicht an der Kurve ablesen kann.
// d) Schraube (2): Streckgrenze aus der Klasse und größte Kraft (Folgefehler mit der eigenen Streckgrenze) oder Klasse rückwärts aus
//    R_m und R_e.
// Antworten erst nach „Auf Papier gelöst“ (paperFirst) wie bei Aufgabe 9; Fragen nennen nie das Ergebnis einer früheren Frage.

const T = String.raw

export const TASK3_POINTS = 10

// mit den eigenen Antworten weitergerechnet: so viele Antworten mindestens
const MIN_OPTIONS = 4
// eigenes Ergebnis so nah am richtigen (Rundung der eigenen Zwischenwerte): zählt als das richtige
const SAME_SHARE = 0.03

const exact = (r: Rational) => formatLatex(r, { significant: 8 })
const mmG = (r: Rational) => T`${exact(r)}\,\mathrm{mm}`
const nmm = (r: Rational) => T`${formatLatex(r)}\,\mathrm{N/mm^2}`
const eq = (r: Rational) => (ratCmp(roundSignificant(r).value, r) === 0 ? '=' : T`\approx`)

// Zahl einer Antwort, so wie die Schritte sie schreiben („$1{,}26 \cdot 10^{3}\,\mathrm{mm^2}$“ → 1260); null bei Text („Stelle 2“)
export function valueOfContent(content: string): Rational | null {
  const inner = content.replace(/^\$/, '').replace(/\$$/, '').split('\\,\\mathrm')[0]
  return readNumber(inner.replace('{,}', ',').replace(/\\cdot\s*10\^\{(-?\d+)\}/, '·10^$1'))
}

const isRational = (v: unknown): v is Rational => typeof v === 'object' && v !== null && typeof (v as Rational).n === 'bigint' && typeof (v as Rational).d === 'bigint'

// Antwort eines Schritts mit ihrer Zahl als Wert (für die Folgefehler späterer Fragen)
function optionOf(c: Choice): ExamOption {
  const value = valueOfContent(c.content)
  return {
    id: c.content,
    content: c.content,
    ...(value ? { value } : {}),
    ...(c.errorRuleId ? { errorRuleId: c.errorRuleId } : {}),
    ...(!c.correct && c.whyWrong ? { why: c.whyWrong } : {}),
  }
}

const rightOf = (step: GuidedStep) => step.choices.find((c) => c.correct)!

// Frage aus einem Schritt: in der Klausur selbst gerechnet, Antworten erst nach „Auf Papier gelöst“
function paperItem(step: GuidedStep, id: string, title: string, points: number, question = step.question): ExamItem {
  const options = step.choices.map(optionOf)
  const right = rightOf(step).content
  return {
    ...fromStep(step, id, title, points, false, question),
    paperFirst: true,
    build: () => ({ options, expected: right, correct: right, explanation: step.explanation }),
  }
}

const near = (a: unknown, b: unknown, share: number) =>
  isRational(a) && isRational(b) && ratSign(b) !== 0 && Math.abs(ratToNumber(a) / ratToNumber(b) - 1) < share

// Frage mit Folgefehlern: Sind die Antworten, von denen sie abhängt, falsch, rechnet own den Schritt mit ihnen (null: nicht
// weiterrechenbar, dann mit den richtigen). Zur Wahl stehen das eigene Ergebnis, seine typischen Fehler und das ganz richtige,
// bei zu wenigen aufgefüllt mit den Fehlern der richtigen Rechnung; Werte, die fast gleich aussähen, fallen weg.
function followItem(
  seed: number,
  head: { readonly id: string; readonly title: string; readonly points: number; readonly question?: string },
  truthStep: GuidedStep,
  dependsOn: readonly string[],
  own: (chosen: Chosen, rng: Rng) => GuidedStep | null,
): ExamItem {
  const truthOptions = truthStep.choices.map(optionOf)
  const correct = rightOf(truthStep).content
  const truthBuild: ExamItemBuild = { options: truthOptions, expected: correct, correct, explanation: truthStep.explanation }
  return {
    id: head.id,
    title: head.title,
    question: head.question ?? truthStep.question,
    points: head.points,
    dependsOn,
    paperFirst: true,
    cards: truthStep.cards,
    build: (chosen, truth): ExamItemBuild => {
      if (dependsOn.every((d) => chosen(d).id === truth(d).id)) return truthBuild
      const key = dependsOn.map((d) => chosen(d).id).join('|')
      const ownStep = own(chosen, createRng(`wk3:${seed}:${head.id}:${key}`))
      if (!ownStep) return truthBuild
      const mine = optionOf(rightOf(ownStep))
      const right = truthOptions.find((o) => o.id === correct)!
      if (mine.id === correct || near(mine.value, right.value, SAME_SHARE)) return truthBuild
      const options: ExamOption[] = [{ id: mine.id, content: mine.content, value: mine.value }, { id: right.id, content: right.content, value: right.value }]
      const add = (o: ExamOption) => {
        if (options.some((x) => x.id === o.id || near(o.value, x.value, SAME_SHARE))) return
        options.push(o)
      }
      for (const c of ownStep.choices) if (!c.correct) add(optionOf(c))
      for (const o of truthOptions) if (options.length < MIN_OPTIONS) add(o)
      return { options: createRng(`wk3:${seed}:${head.id}:${key}:wahl`).shuffle(options), expected: mine.id, correct, explanation: ownStep.explanation }
    },
  }
}

// ---------------------------------------------------------------- a) und b): Messwerte

// Streckgrenzenverhältnis aus den eigenen Spannungen (S₀ kürzt sich; falsch ist hier nur der Kehrwert)
function ownRatioStep(rng: Rng, cls: TensileClass, re: Rational, rm: Rational): GuidedStep {
  const value = ratDiv(re, rm)
  const latex = (r: Rational) => formatLatex(r)
  const Y = yieldSymbol(cls)
  const wrong = tolerantWrongs(value, [{ rule: 'wk-zv-mw-verh-kehrwert', value: ratDiv(rm, re) }], latex)
  const choices: Choice[] = rng.shuffle([
    { id: 'richtig', content: `$${latex(value)}$`, correct: true },
    ...wrong.map((w, i) => ({ id: `falsch-${i + 1}`, content: w.content, correct: false, errorRuleId: w.rule, whyWrong: wkErrorRule(w.rule).why })),
  ])
  return {
    id: 'verhaeltnis',
    title: 'Streckgrenzenverhältnis',
    question: 'Wie groß ist das Streckgrenzenverhältnis?',
    choices,
    hint: '',
    explanation: {
      detailed: T`Mit deinen Spannungen: $\frac{${Y}}{R_m} = \frac{${nmm(re)}}{${nmm(rm)}} ${eq(value)} ${latex(value)}$.`,
      short: T`$\frac{${Y}}{R_m} ${eq(value)} ${latex(value)}$`,
    },
    established: '',
    cards: ['wk-zv-messwerte'],
  }
}

function measuredParts(seed: number, rng: Rng, s: Sample): { a: ExamPart; b: ExamPart } | null {
  const area = areaStep(rng, s.d0).step
  const re = yieldStep(rng, s).step
  const rm = tensileStep(rng, s, true).step
  const ratio = ratioStep(rng, s, true).step
  const a = elongationStep(rng, s).step
  const z = reductionStep(rng, s, false).step
  if ([area, re, rm, ratio, a, z].some((x) => x.choices.length < 3)) return null
  const ownArea = (chosen: Chosen) => {
    const v = chosen('a-querschnitt').value
    return isRational(v) && ratSign(v) > 0 ? v : null
  }
  const sharp = s.cls === 'baustahl'
  const yieldItem = followItem(seed, { id: 'a-streckgrenze', title: sharp ? 'Obere Streckgrenze' : 'Dehngrenze', points: 1 }, re, ['a-querschnitt'], (chosen, own) => {
    const s0 = ownArea(chosen)
    return s0 ? yieldStep(own, { ...s, s0 }).step : null
  })
  const tensileItem = followItem(seed, { id: 'a-zugfestigkeit', title: 'Zugfestigkeit', points: 1 }, rm, ['a-querschnitt'], (chosen, own) => {
    const s0 = ownArea(chosen)
    return s0 ? tensileStep(own, { ...s, s0 }, true).step : null
  })
  const ratioItem = followItem(seed, { id: 'a-verhaeltnis', title: 'Streckgrenzenverhältnis', points: 1 }, ratio, ['a-streckgrenze', 'a-zugfestigkeit'], (chosen, own) => {
    const [y, m] = [chosen('a-streckgrenze').value, chosen('a-zugfestigkeit').value]
    return isRational(y) && isRational(m) && ratSign(y) > 0 && ratSign(m) > 0 ? ownRatioStep(own, s.cls, y, m) : null
  })
  const yieldName = sharp ? T`die obere Streckgrenze $R_{eH}$` : T`die 0,2-%-Dehngrenze $R_{p0,2}$`
  return {
    a: {
      id: 'a',
      prompt: T`Berechne aus den Messwerten den Querschnitt $S_0$, ${yieldName}, die Zugfestigkeit $R_m$ und das Streckgrenzenverhältnis.`,
      points: 4,
      items: [paperItem(area, 'a-querschnitt', 'Querschnitt', 1), yieldItem, tensileItem, ratioItem],
    },
    b: {
      id: 'b',
      prompt: T`Berechne die Bruchdehnung $A$ und die Brucheinschnürung $Z$ der Probe.`,
      points: 2,
      items: [paperItem(a, 'b-bruchdehnung', 'Bruchdehnung', 1), paperItem(z, 'b-einschnuerung', 'Brucheinschnürung', 1)],
    },
  }
}

// ---------------------------------------------------------------- c) Kurve deuten

// Fragen nach Stellen, wie sie auf dem Klausurblatt stehen (beim Üben tippt man die Stelle an)
const EXAM_POINT_QUESTIONS: Readonly<Record<string, string>> = {
  'name-ReH': T`An welcher Stelle liest man die obere Streckgrenze $R_{eH}$ ab?`,
  'name-ReL': T`An welcher Stelle liest man die untere Streckgrenze $R_{eL}$ ab?`,
  'name-Rp': T`An welcher Stelle liest man die 0,2-%-Dehngrenze $R_{p0,2}$ ab? Die Parallele ist nicht eingezeichnet.`,
  bleibend: 'Ab welcher Stelle verformt sich die Probe bleibend?',
  fliessen: 'Welche Stelle gibt die Spannung an, bei der die Probe im Lüdersbereich fließt?',
  einschnuerung: 'An welcher Stelle beginnt die Einschnürung?',
  hoechste: 'An welcher Stelle erreicht die Nennspannung ihren höchsten Wert?',
}

const SMOOTH: readonly TensileClass[] = TENSILE_CLASSES.filter((c) => c !== 'baustahl')

type CurvePart = { readonly part: ExamPart; readonly figure: string; readonly resultFigure: string | null; readonly cls: TensileClass; readonly form: string }

// Kurve einer zweiten Probe: Art der Streckgrenze je zur Hälfte, möglichst aus einer anderen Gruppe als die Probe in a)
function curvePart(rng: Rng, other: TensileClass): CurvePart | null {
  const sharp = rng.chance(0.5)
  const pool = sharp ? ['baustahl' as const] : SMOOTH.filter((c) => c !== other)
  const cls = rng.pick(pool)
  const s = randomSpec(rng, cls)
  const points: TensilePointKind[] = sharp ? ['ReH', 'ReL', 'Rm', 'bruch'] : ['tot02', 'Rp', 'Rm', 'bruch']
  const first: PointQuestion = sharp ? NAMES[rng.pick(['ReH', 'ReL'] as const)] : NAMES.Rp
  // die zweite Frage meint eine andere Stelle (sonst verriete die eine die andere)
  const second = rng.pick(meaningQuestions(s).filter((q) => q.answer !== first.answer))
  const steps = [pointStep(s, first, points, !sharp), pointStep(s, second, points, false)]
  if (steps.some((x) => !x || x.choices.length < 3)) return null
  const [one, two] = steps as GuidedStep[]
  const labeled = tensileFigureId(tensileSpecId(s), 'lupe', 'namen', ...(sharp ? [] : ['parallele']))
  return {
    part: {
      id: 'c',
      prompt: `Das Bild zeigt die σ-ε-Kurve einer zweiten Probe ${fromMaterial(cls)}: Nennspannung über der Gesamtdehnung, die Lupe dehnt den steilen Anfang. Gib jeweils die Nummer der Stelle an.`,
      points: 2,
      items: [paperItem(one, 'c-streckgrenze', sharp ? 'Streckgrenze' : 'Dehngrenze', 1, EXAM_POINT_QUESTIONS[first.id]), paperItem(two, 'c-bedeutung', 'Stelle deuten', 1, EXAM_POINT_QUESTIONS[second.id])],
    },
    figure: one.figure!,
    resultFigure: wkFigureById(labeled) ? labeled : null,
    cls,
    form: `${first.id}+${second.id}`,
  }
}

// ---------------------------------------------------------------- d) Schraube

function boltPart(seed: number, rng: Rng): { part: ExamPart; form: string } | null {
  if (rng.chance(0.5)) {
    const built: Built = boltBackwards(rng)
    const [x, y] = built.steps
    if (built.steps.some((st) => st.choices.length < 3)) return null
    return {
      part: { id: 'd', prompt: built.note, points: 2, items: [paperItem(x, 'd-erste-zahl', 'Erste Zahl', 1), paperItem(y, 'd-zweite-zahl', 'Zweite Zahl', 1)] },
      form: built.form,
    }
  }
  const { built, c, s0 } = boltLoadParts(rng)
  const [re, force] = built.steps
  if (built.steps.some((st) => st.choices.length < 3)) return null
  const forceItem = followItem(seed, { id: 'd-kraft', title: 'Größte Kraft', points: 1 }, force, ['d-streckgrenze'], (chosen, own) => {
    const v = chosen('d-streckgrenze').value
    return isRational(v) && ratSign(v) > 0 ? boltForceStep(own, c, s0, v) : null
  })
  return {
    part: {
      id: 'd',
      prompt: `${built.note} Bestimme ihre Streckgrenze und die größte Zugkraft, bei der die Spannung im Schaft die Streckgrenze nicht überschreitet.`,
      points: 2,
      items: [paperItem(re, 'd-streckgrenze', 'Streckgrenze', 1), forceItem],
    },
    form: built.form,
  }
}

// ---------------------------------------------------------------- Aufgabe

function attempt(seed: number, rng: Rng): ExamTask | null {
  const cls = rng.pick(TENSILE_CLASSES)
  const s = sample(rng, cls)
  const measured = measuredParts(seed, rng, s)
  const curve = curvePart(rng, cls)
  const bolt = boltPart(seed, rng)
  if (!measured || !curve || !bolt) return null
  return {
    title: 'Zugversuch',
    intro: T`Eine Rundprobe ${fromMaterial(cls)} wird im Zugversuch bis zum Bruch gezogen: Durchmesser $d_0 = ${mmG(s.d0)}$, Messlänge $L_0 = ${mmG(s.l0)}$. Gemessen: ${forcesText(s)}. Nach dem Bruch: Messlänge $L_u = ${mmG(s.lu)}$, kleinster Durchmesser an der Bruchstelle $d_u = ${mmG(s.du)}$.`,
    givenLatex: '',
    note: T`Die Kennwerte sind erfunden, aber typisch. Die Teile a) und b) rechnen mit diesen Messwerten (Spannungen in $\mathrm{N/mm^2}$, Dehnung und Einschnürung in Prozent), Teil c) gehört zum Bild, Teil d) zu einer Schraube.`,
    figure: curve.figure,
    resultFigures: curve.resultFigure ? [curve.resultFigure] : [],
    parts: [measured.a, measured.b, curve.part, bolt.part],
    form: `zv3|${cls}|${curve.cls}|${curve.form}|${bolt.form}`,
  }
}

const cache = new Map<number, ExamTask>()

// Klausuraufgabe 3 zur Nummer seed (gleiche Nummer, gleiche Aufgabe)
export function buildTask3(seed: number): ExamTask {
  const known = cache.get(seed)
  if (known) return known
  const rng = createRng(`wk-klausur-3:${seed}`)
  for (let i = 0; i < 50; i++) {
    const task = attempt(seed, rng)
    if (task) {
      if (cache.size > 100) cache.clear()
      cache.set(seed, task)
      return task
    }
  }
  throw new Error(`Klausuraufgabe 3: keine Aufgabe zur Nummer ${seed}`)
}
