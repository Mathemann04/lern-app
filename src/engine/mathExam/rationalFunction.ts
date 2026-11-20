import { polyValue } from '../analysis/signChart.ts'
import { asymptoteOf } from '../curve/asymptote.ts'
import { type CurveQuestion, NO_Y_INTERCEPT, buildCurve, yInterceptOf } from '../curve/curveTasks.ts'
import { type Analysis, type RationalFn, rootsOf } from '../curve/rationalFn.ts'
import { type SignMark, type SignPoint, pointsText, rightSign, sameScheme, schemeLatex, schemeOf, signPoints } from '../curve/signScheme.ts'
import type { AsyKind } from '../curve/asymptote.ts'
import type { ExamEntries, ExamItem, ExamOption, ExamPart, ExamTask } from '../exam/types.ts'
import { evaluate } from '../expr/evaluate.ts'
import type { GuidedStep } from '../guided/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { ratToNumber } from '../rational.ts'
import { type ListWrong, type NumberWrong, type TermWrong, listEntries, numberEntries, termEntries } from './curveEntries.ts'
import { hasChoices, stepItem } from './items.ts'

// Klausuraufgabe „Gebrochen-rationale Funktion untersuchen“ (M13 Schritt 6b-2; in allen 16 Altklausuren, 8 bis 12 Punkte). Die
// Funktion kommt aus dem Baukasten der Tätigkeit „Funktion untersuchen“ (curve/curveTasks.ts) in Stufe 4 oder 5 „wie in der
// Klausur“: meist ein Polynom dritten Grades, das man durch Raten einer Nullstelle zerlegt, fast immer eine doppelte Nullstelle,
// Pole bis zur dritten Ordnung, meist eine schräge Asymptote; hebbare Lücken selten (nur in älteren Klausuren). Teile wie in der
// Klausur: a) Definitionsbereich und Art der Lücken, b) Nullstellen und Schnittpunkt mit der y-Achse, c) Asymptoten mit der
// Annäherung, d) Vorzeichenschema, seit Schritt 6b-3 e) Skizze (passende aus vier wählen). Die Fragen sind die Schritte der Tätigkeit, alles zuerst auf
// Papier. Eintippen lassen sich die Mengen und Stellen (D_f, Nullstellen mit Vielfachheit, senkrechte Asymptoten, mit Semikolon
// getrennt), f(0), der Wert an einer hebbaren Lücke und die Asymptote (curveEntries.ts). Das Vorzeichenschema in d) rechnet mit den
// eigenen Ordnungen aus a) und b) weiter (Folgefehler).

export const RATIONAL_EXAM_TASK = 1

const QUESTIONS: readonly CurveQuestion[] = ['luecken', 'nullstellen', 'vorzeichen', 'asymptoten', 'skizze']

// Punkte je Frage (nach den Altklausuren geschätzt), zusammen 8 bis 12; seit der Skizze (Schritt 6b-3) die Annäherung nur noch ½
const POINTS = {
  zerlegen: 1,
  definition: 1,
  kuerzen: 0.5,
  luecken: 1,
  wert: 0.5,
  nullstellen: 1,
  achse: 0.5,
  senkrecht: 0.5,
  division: 1,
  asymptote: 1,
  annaeherung: 0.5,
  vorzeichen: 2,
  skizze: 1,
} as const

// Plan je Nummer (eigener Zufall, damit die Versuche nur die Zahlen ändern): Stufe, Art der Asymptote wie in den Altklausuren (meist
// schräg, sonst waagrecht oder die x-Achse), hebbare Lücke selten, meist eine doppelte Nullstelle
// double null: egal (Rückfall, wenn der Plan nicht aufgeht, z. B. hebbare Lücke, doppelte Nullstelle und y = 0 zusammen in Stufe 4)
type Plan = { readonly level: 4 | 5; readonly asy: AsyKind; readonly hebbar: boolean; readonly double: boolean | null }
function weighted<T>(rng: Rng, items: readonly (readonly [T, number])[]): T {
  const total = items.reduce((s, [, w]) => s + w, 0)
  let r = rng.next() * total
  for (const [item, w] of items) {
    r -= w
    if (r < 0) return item
  }
  return items.at(-1)![0]
}
export function examPlan(seed: number): Plan {
  const rng = createRng(`mathe-klausur-${RATIONAL_EXAM_TASK}:${seed}:plan`)
  return {
    level: rng.chance(0.3) ? 5 : 4,
    asy: weighted<AsyKind>(rng, [['schraeg', 60], ['waagrecht', 25], ['null', 15]]),
    hebbar: rng.chance(0.2),
    double: rng.chance(0.8),
  }
}

// ---------------------------------------------------------------- Werte aus den Antworten der Schritte

const formulaValue = (latex: string): number | null => {
  const parsed = parseLatex(latex)
  if (!parsed.ok) return null
  const v = evaluate(parsed.expr, { x: 0 })
  return Number.isFinite(v) ? v : null
}
// „$D_f = \mathbb{R} \setminus \left\{1, -2\right\}$“ → [1, −2]; „$D_f = \mathbb{R}$“ → []
const domainValues = (content: string): number[] | null => {
  if (/^\$D_f = \\mathbb\{R\}\$$/.test(content)) return []
  const m = /\\left\\\{(.*)\\right\\\}/.exec(content)
  return m ? m[1].split(',').map((x) => Number(x.trim())) : null
}
// „$x = 2$ (2. Ordnung) und $x = -1$ (1. Ordnung)“ → Nullstellen mit Ordnung
const zerosOfText = (content: string) => [...content.matchAll(/x = (-?\d+)\$ \((\d+)\. Ordnung\)/g)].map((m) => ({ at: Number(m[1]), order: Number(m[2]) }))
const withMultiplicity = (zs: readonly { at: number; order: number }[]) => zs.flatMap((z) => Array.from({ length: z.order }, () => z.at))
// „$x = 1$ und $x = -2$“ → [1, −2]
const xsOfText = (content: string) => [...content.matchAll(/x = (-?\d+)\$/g)].map((m) => Number(m[1]))
// „$S_y\left(0 \mid -\frac{3}{2}\right)$“ → −1,5; null: kein Punkt
const yOfContent = (content: string) => {
  const m = /^\$S_y\\left\(0 \\mid (.*)\\right\)\$$/.exec(content)
  return m ? formulaValue(m[1]) : null
}

// Wert der Antworten zu den Lücken und Nullstellen (für das Vorzeichenschema in d)
type GapValue = { readonly gaps: readonly { readonly at: number; readonly mark: SignMark; readonly order: number }[] }
type ZeroValue = { readonly zeros: readonly { readonly at: number; readonly order: number }[] }
function gapOfLabel(label: string): { mark: SignMark; order: number } | null {
  if (label === 'hebbare Lücke') return { mark: 'H', order: 0 }
  const m = /^(Pol|Nullstelle) (\d+)\. Ordnung$/.exec(label)
  return m ? { mark: m[1] === 'Pol' ? 'P' : 'N', order: Number(m[2]) } : null
}
const zeroValueOf = (xs: readonly number[]): ZeroValue => {
  const counts = new Map<number, number>()
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1)
  return { zeros: [...counts].map(([at, order]) => ({ at, order })) }
}

// ---------------------------------------------------------------- Fragen

const why = (c: GuidedStep['choices'][number]) => (c.whyWrong ? { why: c.whyWrong } : {})
const withEntries = (item: ExamItem, entries: ExamEntries): ExamItem => ({ ...item, build: (chosen, truth) => ({ ...item.build(chosen, truth), entries }) })
const paper = (step: GuidedStep, id: string, points: number, question?: string) =>
  stepItem(step, { id, title: step.title, points, paperFirst: true, typed: false, ...(question ? { question } : {}) })

// Antworten mit einem Wert für spätere Fragen
const withValues = (item: ExamItem, valueOf: (content: string) => unknown): ExamItem => ({
  ...item,
  build: (chosen, truth) => {
    const built = item.build(chosen, truth)
    return { ...built, options: built.options.map((o) => ({ ...o, value: valueOf(o.content) })) }
  },
})

// Art aller Lücken in einer Frage (in der Klausur eine Teilaufgabe): falsch ist jeweils eine Lücke mit dem typischen Fehler ihres
// Schritts; die Frage nennt die Stellen nicht (sie sind die Antwort zu D_f)
function gapsItem(rng: Rng, steps: readonly GuidedStep[], an: Analysis, id: string): ExamItem {
  const labels = steps.map((s) => s.choices.find((c) => c.correct)!.content)
  const text = (ls: readonly string[]) => an.gaps.map((g, k) => `$x = ${g.at}$: ${ls[k]}`).join(', ')
  const correct = text(labels)
  const candidates = rng.shuffle(
    steps.flatMap((s, k) => s.choices.filter((c) => !c.correct).map((c) => ({ content: text(labels.map((l, j) => (j === k ? c.content : l))), rule: c.errorRuleId!, ...why(c) }))),
  )
  // verschiedene Fehler zuerst, höchstens drei
  const ordered = [...candidates.filter((c, i) => candidates.findIndex((d) => d.rule === c.rule) === i), ...candidates.filter((c, i) => candidates.findIndex((d) => d.rule === c.rule) !== i)]
  const wrongs = ordered.filter((c, i) => ordered.findIndex((d) => d.content === c.content) === i && c.content !== correct).slice(0, 3)
  const value = (content: string): GapValue => ({
    gaps: an.gaps.map((g) => {
      const label = new RegExp(`\\$x = ${g.at}\\$: ([^,]+)`).exec(content)?.[1] ?? ''
      return { at: g.at, ...(gapOfLabel(label) ?? { mark: g.kind === 'pol' ? 'P' : 'H', order: g.order }) }
    }),
  })
  const options: ExamOption[] = rng.shuffle([
    { id: correct, content: correct, value: value(correct) },
    ...wrongs.map((w) => ({ id: w.content, content: w.content, value: value(w.content), errorRuleId: w.rule, ...(w.why ? { why: w.why } : {}) })),
  ])
  const explanation = {
    detailed: steps.map((s, k) => `Bei $x = ${an.gaps[k].at}$: ${s.explanation.detailed}`).join('\n'),
    short: correct,
  }
  return {
    id,
    title: 'Art der Lücken',
    question: 'Was liegt an jeder Definitionslücke vor (hebbare Lücke oder Pol mit Ordnung)?',
    points: POINTS.luecken,
    dependsOn: [],
    paperFirst: true,
    cards: [...new Set(steps.flatMap((s) => s.cards))],
    build: () => ({ options, expected: correct, correct, explanation }),
  }
}

// Stellen fürs Vorzeichenschema aus den eigenen Antworten zu den Lücken und Nullstellen; null bei Widersprüchen (eine Stelle doppelt)
// und bei einer eingetippten Stelle, die keine ganze Zahl ist (das Schema zeigte sonst eine Kommazahl mit Punkt; Befund der Prüfung)
function ownPoints(truth: readonly SignPoint[], gaps: GapValue | null, zeros: ZeroValue | null): SignPoint[] | null {
  if (!gaps || !zeros || zeros.zeros.some((z) => !Number.isInteger(z.at))) return null
  const pts: SignPoint[] = [
    ...gaps.gaps.map((g) => {
      // hebbare Lücke: Was nach dem Kürzen im Zähler bleibt, kennt nur die richtige Antwort
      const t = truth.find((p) => p.at === g.at && p.mark === 'H')
      return g.mark === 'H' && t ? t : { at: g.at, mark: g.mark, order: g.order, change: g.order % 2 === 1 }
    }),
    ...zeros.zeros.map((z) => ({ at: z.at, mark: 'N' as const, order: z.order, change: z.order % 2 === 1 })),
  ]
  if (new Set(pts.map((p) => p.at)).size !== pts.length) return null
  return pts.sort((a, b) => a.at - b.at)
}

// Vorzeichenschema: richtig ist auch das Schema, das aus den eigenen Stellen und Ordnungen aus a) und b) folgt
function schemeItem(step: GuidedStep, fn: RationalFn, an: Analysis, gapsId: string, zerosId: string): ExamItem {
  const base = paper(step, 'd-vorzeichen', POINTS.vorzeichen)
  const truth = signPoints(fn, an)
  const right = rightSign(fn)
  const correctScheme = schemeOf(truth, right)
  return {
    ...base,
    dependsOn: [gapsId, zerosId],
    build: (chosen, t) => {
      const built = base.build(chosen, t)
      const own = ownPoints(truth, (chosen(gapsId).value as GapValue | undefined) ?? null, (chosen(zerosId).value as ZeroValue | undefined) ?? null)
      if (!own) return built
      const scheme = schemeOf(own, right)
      if (sameScheme(scheme, correctScheme)) return built
      const expected = `$${schemeLatex(scheme)}$`
      const options = built.options.some((o) => o.id === expected) ? built.options : [...built.options, { id: expected, content: expected }]
      return {
        ...built,
        options,
        expected,
        explanation: {
          detailed: `Mit deinen Stellen aus a) und b): ${pointsText(own)}. Rechts beginnt das Schema mit dem Vorzeichen des Leitterms, nach links wechselt es nur an Stellen ungerader Ordnung:\n${expected}`,
          short: expected,
        },
      }
    },
  }
}

// ---------------------------------------------------------------- Aufgabe

const SEMICOLON = 'Mehrere Stellen trennst du mit Semikolon, z. B. $7; -8$.'

function tryBuild(seed: number, attempt: number, plan: Plan): ExamTask | null {
  const rng = createRng(`mathe-klausur-${RATIONAL_EXAM_TASK}:${seed}:${attempt}`)
  const t = buildCurve(rng, plan.level, QUESTIONS, plan.asy, { hebbar: plan.hebbar })
  if (!t) return null
  const an = t.analysis
  const fn = t.fn
  const hebbar = an.gaps.filter((g) => g.kind === 'hebbar')
  if (hebbar.length !== (plan.hebbar ? 1 : 0)) return null
  if (an.zeros.length === 0 || (plan.double !== null && plan.double !== an.zeros.some((z) => z.order >= 2))) return null
  const byId = (id: string) => t.steps.find((s) => s.id === id) ?? null
  const need = (id: string) => {
    const s = byId(id)
    if (!s) throw new Error(`Klausuraufgabe gebrochen-rational: Schritt ${id} fehlt`)
    return s
  }
  if (!byId('achse') || !byId('senkrecht')) return null
  const asy = asymptoteOf(fn, an)!
  const parts: ExamPart[] = []
  const push = (id: string, prompt: string, items: readonly ExamItem[]) => parts.push({ id, prompt, points: items.reduce((s, it) => s + it.points, 0), items })

  // a) Definitionsbereich und Lücken
  const a: ExamItem[] = []
  const zden = byId('zerlegen-nenner')
  if (zden) a.push(paper(zden, 'a-zerlegen', POINTS.zerlegen))
  const def = need('definition')
  const defWrongs: ListWrong[] = def.choices.flatMap((c) => {
    const xs = c.correct ? null : domainValues(c.content)
    return xs && xs.length > 0 ? [{ values: xs, rule: c.errorRuleId!, ...why(c) }] : []
  })
  a.push(
    withEntries(
      paper(def, 'a-definition', POINTS.definition),
      listEntries({ label: 'D_f = \\mathbb{R} \\setminus \\{', suffix: '\\}', name: 'Stellen, die nicht zu D f gehören', hint: SEMICOLON, target: rootsOf(fn.den), multi: false, wrongs: defWrongs }),
    ),
  )
  const cancel = byId('kuerzen')
  if (cancel) a.push(paper(cancel, 'a-kuerzen', POINTS.kuerzen))
  a.push(gapsItem(rng, an.gaps.map((_, k) => need(`luecke-${k + 1}`)), an, 'a-luecken'))
  const value = t.steps.find((s) => s.id.startsWith('wert-'))
  if (value) {
    const target = formulaValue(value.choices.find((c) => c.correct)!.content.replace(/^\$|\$$/g, ''))!
    const wrongs: NumberWrong[] = value.choices.flatMap((c) => {
      const v = c.correct || !c.content.startsWith('$') ? null : formulaValue(c.content.replace(/^\$|\$$/g, ''))
      return v === null ? [] : [{ value: v, rule: c.errorRuleId!, ...why(c) }]
    })
    // ohne die Stelle (sie ist die Antwort der Frage davor)
    a.push(withEntries(paper(value, 'a-wert', POINTS.wert, 'Gegen welchen Wert geht $f(x)$ an der hebbaren Lücke?'), numberEntries('f(x) \\to', target, wrongs, 'Grenzwert an der hebbaren Lücke')))
  }
  push('a', 'Bestimme den Definitionsbereich von $f$ und die Art jeder Definitionslücke (bei Polen mit Ordnung).', a)

  // b) Nullstellen und Schnittpunkt mit der y-Achse
  const b: ExamItem[] = []
  const znum = byId('zerlegen-zaehler')
  if (znum) b.push(paper(znum, 'b-zerlegen', POINTS.zerlegen))
  const zeros = need('nullstellen')
  const zeroWrongs: ListWrong[] = zeros.choices.flatMap((c) => {
    const zs = c.correct ? [] : zerosOfText(c.content)
    return zs.length > 0 ? [{ values: withMultiplicity(zs), rule: c.errorRuleId!, ...why(c) }] : []
  })
  b.push(
    withEntries(
      withValues(paper(zeros, 'b-nullstellen', POINTS.nullstellen), (content) => ({ zeros: zerosOfText(content) }) satisfies ZeroValue),
      listEntries({
        label: 'x_N =',
        name: 'Nullstellen, jede so oft wie ihre Ordnung',
        hint: 'Tippe jede Nullstelle so oft, wie ihre Ordnung ist, getrennt mit Semikolon: $7; 7; -8$ heißt doppelte Nullstelle bei $7$ und einfache bei $-8$.',
        target: withMultiplicity(an.zeros),
        multi: true,
        wrongs: zeroWrongs,
        value: zeroValueOf,
      }),
    ),
  )
  const yStep = need('achse')
  const y0 = yInterceptOf(fn)
  const yItem = paper(yStep, 'b-achse', POINTS.achse)
  if (y0) {
    const wrongs: NumberWrong[] = yStep.choices.flatMap((c) => {
      const v = c.correct ? null : yOfContent(c.content)
      return v === null ? [] : [{ value: v, rule: c.errorRuleId!, ...why(c) }]
    })
    b.push(withEntries(yItem, numberEntries('f(0) =', ratToNumber(y0), wrongs)))
  } else b.push(yItem)
  push('b', 'Bestimme die Nullstellen von $f$ mit ihrer Ordnung und den Schnittpunkt des Graphen mit der $y$-Achse.', b)

  // c) Asymptoten mit der Annäherung
  const c: ExamItem[] = []
  const vertical = need('senkrecht')
  const poles = an.gaps.filter((g) => g.kind === 'pol').map((g) => g.at)
  const vWrongs: ListWrong[] = vertical.choices.flatMap((ch) => {
    const xs = ch.correct ? [] : xsOfText(ch.content)
    return xs.length > 0 ? [{ values: xs, rule: ch.errorRuleId!, ...why(ch) }] : []
  })
  c.push(withEntries(paper(vertical, 'c-senkrecht', POINTS.senkrecht), listEntries({ label: 'x =', name: 'Stellen der senkrechten Asymptoten', hint: SEMICOLON, target: poles, multi: false, wrongs: vWrongs })))
  const division = byId('division')
  // ohne die gekürzte Form und die Stellen in der Frage (sie sind Antworten aus a)
  if (division) c.push(paper(division, 'c-division', POINTS.division, 'Schreibe die gekürzte Form von $f$ mit Polynomdivision als Polynom plus Rest.'))
  const asyStep = need('asymptote')
  const tWrongs: TermWrong[] = asyStep.choices.flatMap((ch) => {
    const m = ch.correct ? null : /^\$y = (.*)\$$/.exec(ch.content)
    const parsed = m ? parseLatex(m[1]) : null
    return parsed?.ok ? [{ at: (x: number) => evaluate(parsed.expr, { x }), rule: ch.errorRuleId!, ...why(ch) }] : []
  })
  c.push(withEntries(paper(asyStep, 'c-asymptote', POINTS.asymptote), termEntries('y =', 'Deine Asymptote', (x) => polyValue(asy.h, x), tWrongs)))
  // ohne die Asymptote in der Frage (sie ist die Antwort der Frage davor)
  c.push(paper(need('annaeherung'), 'c-annaeherung', POINTS.annaeherung, 'Von welcher Seite nähert sich der Graph für $x \\to +\\infty$ und für $x \\to -\\infty$ seiner Asymptote?'))
  push('c', 'Bestimme alle Asymptoten von $f$ und gib an, von welcher Seite sich der Graph für $x \\to \\pm\\infty$ der Asymptote nähert.', c)

  // d) Vorzeichenschema mit den eigenen Stellen aus a) und b)
  push('d', 'Stelle das Vorzeichenschema von $f$ auf.', [schemeItem(need('vorzeichen'), fn, an, 'a-luecken', 'b-nullstellen')])

  // e) Skizze (Schritt 6b-3): in der Klausur ins vorgedruckte Koordinatensystem, hier die passende aus vier
  push('e', 'Skizziere den Graphen von $f$ mit allen Asymptoten.', [paper(need('skizze'), 'e-skizze', POINTS.skizze)])

  return {
    title: 'Gebrochen-rationale Funktion untersuchen',
    intro: 'Gegeben ist die Funktion',
    givenLatex: t.functionLatex,
    note: 'Ohne Taschenrechner.',
    parts,
    ...(t.resultSketch ? { resultSketch: t.resultSketch } : {}),
    form: `gr1|${t.form}`,
  }
}

// Zwischenspeicher: Das Bauen braucht viele Versuche (Plan und Bedingungen der Tätigkeit)
const CACHE = new Map<number, ExamTask>()
export function buildRationalExam(seed: number): ExamTask {
  const cached = CACHE.get(seed)
  if (cached) return cached
  const first = examPlan(seed)
  // Rückfall: erst die doppelte Nullstelle egal, dann auch ohne hebbare Lücke
  const plans: readonly Plan[] = [first, { ...first, double: null }, { ...first, double: null, hebbar: false }]
  let attempt = 0
  for (const [k, plan] of plans.entries()) {
    for (const end = attempt + (k === 0 ? 2000 : 1000); attempt < end; attempt++) {
      const task = tryBuild(seed, attempt, plan)
      if (task && hasChoices(task)) {
        if (CACHE.size > 100) CACHE.clear()
        CACHE.set(seed, task)
        return task
      }
    }
  }
  throw new Error(`Klausuraufgabe gebrochen-rationale Funktion: keine Aufgabe zu ${seed}`)
}

// für Tests
export const NO_INTERCEPT_CONTENT = NO_Y_INTERCEPT
