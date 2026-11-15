import type { Chosen, ExamItem, ExamItemBuild, ExamOption, ExamPart, ExamTask } from '../exam/types.ts'
import type { Explanation } from '../explain/texts.ts'
import type { GuidedStep } from '../guided/types.ts'
import { vectorErrorRule } from '../linalg/errorRules.ts'
import {
  type Cand,
  DEFINED_FORMATS,
  type Fmt,
  MAT_CARD,
  MAT_LETTERS,
  type Mat,
  type Trap,
  add,
  antiTranspose,
  candFormat,
  candLatex,
  matLatex,
  combStep,
  productQ,
  productStepQ,
  randMat,
  sameFormat,
  transpose,
  trapsFor,
  undefinedRule,
} from '../linalg/matrixTasks.ts'
import { MGL_BUILDERS } from '../linalg/mglTasks.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, rat, ratDiv, ratEq, ratMul, ratNeg } from '../rational.ts'
import { INV_CARD, detTwoStep, inverse } from '../linalg/invTasks.ts'
import { choiceStep } from '../linalg/taskKit.ts'
import { ratLatex } from '../linalg/vec.ts'
import { type StepItemOptions, hasChoices, stepItem, valuesOfContent, valuesOfInput } from './items.ts'

// Klausuraufgabe „Matrizen" (M13 Schritt 1b; in jeder der neun Klausuren, 8 bis 12 Punkte):
// a) Welche von fünf Ausdrücken mit drei gegebenen Matrizen sind definiert, und welches Format haben sie? Drei sind
//    definiert, zwei nicht; einer davon ist eine Falle (Inverse oder Determinante einer nicht quadratischen Matrix).
// b) Zwei der definierten Ausdrücke berechnen.
// c) Eine Matrizengleichung erst allgemein nach X auflösen (Baustein „Matrizengleichungen", Stufe 4 oder 5, 2 × 2).
// d) Die Matrizen einsetzen und X ausrechnen. Die Fragen nennen dabei die allgemeine Lösung aus c) nicht.

export const MATRIX_EXAM_TASK = 12

const T = '^{\\mathsf T}'
const fmt = (f: Fmt) => `${f[0]} \\times ${f[1]}`

type Expr = { readonly latex: string; readonly format: Fmt | null; readonly cand?: Cand; readonly trap?: Trap }

// Antworten zu „Definiert? Welches Format?": nicht definiert oder ein Format; falsche mit typischem Fehler
function formatOptions(e: Expr, f: readonly Fmt[]): { right: string; options: ExamOption[] } {
  const no = `$${e.latex}$ ist nicht definiert`
  const has = (g: Fmt) => `$${e.latex} \\in \\mathbb{R}^{${fmt(g)}}$`
  const out: ExamOption[] = []
  const add = (content: string, rule?: string, why?: Explanation) => {
    if (out.some((o) => o.id === content)) return
    out.push({ id: content, content, ...(rule ? { errorRuleId: rule, why: why ?? vectorErrorRule(rule).why } : why ? { why } : {}) })
  }
  if (e.trap) {
    const [m, n] = f[e.trap.x]
    add(no)
    if (e.trap.rule === 'mat-det-nonsquare') {
      add(`$${e.latex} \\in \\mathbb{R}$`, e.trap.rule)
      add(has([m, n]), e.trap.rule)
    } else {
      add(has([n, m]), e.trap.rule)
      add(has([m, n]), e.trap.rule)
    }
    return { right: no, options: out }
  }
  const c = e.cand!
  const tr = (g: Fmt): Fmt => [g[1], g[0]]
  const left = c.kind === 'tprodL' || c.kind === 'tsum' ? tr(f[c.x]) : f[c.x]
  const right = c.kind === 'tprodR' ? tr(f[c.y]) : f[c.y]
  const sum = c.kind === 'sum' || c.kind === 'tsum'
  if (!e.format) {
    add(no)
    const rule = undefinedRule(c, f)
    if (sum) {
      add(has(left), rule)
      add(has(right), rule)
    } else {
      add(has([left[0], right[1]]), rule)
      add(has([left[1], right[0]]), rule)
    }
    return { right: no, options: out }
  }
  const g = e.format
  add(has(g))
  // nicht definiert gewählt: beim Transponieren übersehen, dass sich das Format ändert, sonst die Regel falsch angewandt
  const plain: Cand = { ...c, kind: sum ? 'sum' : 'prod' }
  if (c.kind !== plain.kind && !candFormat(plain, f)) add(no, 'mat-transpose-ignored')
  else
    add(no, undefined, {
      detailed: sum
        ? 'Summen sind definiert, wenn beide Summanden **dasselbe Format** haben. Schreib zu jeder Matrix ihr Format auf (nach dem Transponieren vertauscht) und vergleiche.'
        : 'Ein Produkt ist definiert, wenn die linke Matrix so viele **Spalten** hat wie die rechte **Zeilen**. Schreib zu jeder Matrix ihr Format auf (nach dem Transponieren vertauscht) und vergleiche die inneren Zahlen.',
      short: sum ? 'Summe: gleiches Format.' : 'Produkt: Spalten links = Zeilen rechts.',
    })
  if (g[0] !== g[1]) add(has([g[1], g[0]]), 'mat-format-swap')
  if (!sum) {
    add(has([left[1], right[0]]), 'mat-product-format')
    add(has([left[0], left[1]]), 'mat-product-format')
  }
  return { right: has(g), options: out }
}

function formatItem(rng: Rng, e: Expr, k: number, names: readonly string[], f: readonly Fmt[]): ExamItem {
  const { right, options } = formatOptions(e, f)
  const shuffled = rng.shuffle(options)
  const formats = names.map((nm, i) => `$${nm} \\in \\mathbb{R}^{${fmt(f[i])}}$`).join(', ')
  const reason = e.trap
    ? `${e.trap.rule === 'mat-det-nonsquare' ? 'Eine Determinante' : 'Eine Inverse'} gibt es nur bei quadratischen Matrizen; $${names[e.trap.x]}$ ist es nicht.`
    : e.format
      ? `Die Formate passen, das Ergebnis ist eine $${fmt(e.format)}$-Matrix.`
      : 'Die Formate passen nicht zusammen.'
  const text = `Die Formate: ${formats}. Beim Transponieren tauschen Zeilen und Spalten. ${reason}`
  return {
    id: `a-${k}`,
    title: `Ausdruck ${k}`,
    question: `Ist $${e.latex}$ definiert? Wenn ja, welches Format hat es?`,
    points: 0.5,
    dependsOn: [],
    cards: [MAT_CARD.produkt, MAT_CARD.transponieren],
    build: () => ({ options: shuffled, expected: right, correct: right, explanation: { detailed: text, short: reason } }),
  }
}

// Ausrechnen eines definierten Ausdrucks (Produkt mit oder ohne Transponierte, Summe mit Transponierter)
function computeStep(rng: Rng, e: Expr, mats: readonly Mat[], names: readonly string[], id: string): GuidedStep {
  const c = e.cand!
  const [X, Y] = [mats[c.x], mats[c.y]]
  if (c.kind === 'tsum') {
    const extra: { M: Mat; rule: string }[] = []
    if (sameFormat(X, Y)) extra.push({ M: add(X, Y), rule: 'mat-transpose-ignored' })
    extra.push({ M: add(antiTranspose(X), Y), rule: 'mat-transpose-anti' })
    extra.push({ M: add(transpose(X), Y.map((r) => r.map(ratNeg))), rule: 'mat-plus-minus' })
    return combStep(rng, [{ k: rat(1), name: `${names[c.x]}${T}`, M: transpose(X) }, { k: rat(1), name: names[c.y], M: Y }], id, e.latex, extra)
  }
  const L = c.kind === 'tprodL' ? transpose(X) : X
  const R = c.kind === 'tprodR' ? transpose(Y) : Y
  const ignored = c.kind === 'tprodL' ? productQ(X, R) : c.kind === 'tprodR' ? productQ(L, Y) : null
  return productStepQ(rng, L, R, e.latex, ignored ? [{ M: ignored, rule: 'mat-transpose-ignored' }] : [], id)
}

// Teil a und b: fünf Ausdrücke, drei definiert (zwei davon ausrechnen), zwei nicht (einer eine Falle)
function definedParts(rng: Rng, names: readonly string[]): { parts: ExamPart[]; latex: string; form: string } | null {
  const f: Fmt[] = [rng.pick(DEFINED_FORMATS), rng.pick(DEFINED_FORMATS), rng.pick(DEFINED_FORMATS)]
  const cands: Cand[] = []
  for (const kind of ['prod', 'sum', 'tprodL', 'tprodR', 'tsum'] as const) for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) if (x !== y) cands.push({ kind, x, y })
  const toExpr = (c: Cand): Expr => ({ latex: candLatex(c, names), format: candFormat(c, f), cand: c })
  // definiert und gut auszurechnen: keine reine Summe (zu wenig typische Fehler), kein 1 × 1-Ergebnis
  const defined = rng.shuffle(cands.map(toExpr).filter((e) => e.format && e.cand!.kind !== 'sum' && !(e.format[0] === 1 && e.format[1] === 1)))
  const undef = rng.shuffle(cands.map(toExpr).filter((e) => !e.format))
  const traps = trapsFor(names, f)
  if (defined.length < 3 || undef.length < 1 || traps.length === 0) return null
  // drei definierte mit verschiedenen Arten, wo es geht
  const pickedDef: Expr[] = []
  for (const e of defined) if (pickedDef.length < 3 && !pickedDef.some((p) => p.cand!.kind === e.cand!.kind)) pickedDef.push(e)
  for (const e of defined) if (pickedDef.length < 3 && !pickedDef.includes(e)) pickedDef.push(e)
  const trap = rng.pick(traps)
  const exprs = rng.shuffle([...pickedDef, undef[0], { latex: trap.latex, format: null, trap }])
  const mats = f.map(([m, n]) => randMat(rng, m, n, -2, 4))
  const aItems = exprs.map((e, i) => formatItem(rng, e, i + 1, names, f))
  // zwei der definierten ausrechnen (in der Reihenfolge der Liste)
  const toCompute = exprs.filter((e) => pickedDef.includes(e)).slice(0, 2)
  // neutral gefragt: Namen der Ausdrücke verrieten, welche in a) definiert sind
  const ORDINAL = ['erste', 'zweite']
  const bItems = toCompute.map((e, i) =>
    stepItem(computeStep(rng, e, mats, names, `b-${i + 1}`), { id: `b-${i + 1}`, title: `${i + 1}. definierter Ausdruck`, points: 1.5, paperFirst: true, question: `Wie lautet der ${ORDINAL[i]} definierte Ausdruck aus a)?`, label: '\\text{Ergebnis} =' }),
  )
  const parts: ExamPart[] = [
    {
      id: 'a',
      prompt: `Welche der folgenden Ausdrücke sind definiert? Gib für die definierten das Format an.\n${exprs.map((e) => `$${e.latex}$`).join(', ')}`,
      points: aItems.reduce((s, it) => s + it.points, 0),
      items: aItems,
    },
    { id: 'b', prompt: 'Berechne die ersten beiden definierten Ausdrücke aus a), in der Reihenfolge der Liste.', points: bItems.reduce((s, it) => s + it.points, 0), items: bItems },
  ]
  const latex = names.map((nm, i) => `${nm} = ${matLatex(mats[i])}`)
  const kinds = exprs.map((e) => (e.trap ? (e.trap.rule === 'mat-det-nonsquare' ? 'det' : 'inv') : e.format ? e.cand!.kind : 'u')).join(',')
  return { parts, latex: arrangeGiven(latex, f), form: `${f.map((g) => g.join('')).join(',')}|${kinds}` }
}

// Angabe: Matrizen nebeneinander, wenn sie aufs Handy passen, sonst untereinander (wie arrange im Baukasten)
function arrangeGiven(latex: readonly string[], f: readonly Fmt[]): string {
  const width = f.reduce((s, g) => s + 60 + 55 * g[1], 0) + 60
  return width <= 470 ? latex.join(',\\; ') : `\\begin{array}{l} ${latex.join(' \\\\[10pt] ')} \\end{array}`
}

// Matrizengleichung: Punkte je Schritt; allgemein auflösen in c), ausrechnen in d)
const GENERAL: Readonly<Record<string, number>> = { ordnen: 0.5, ausklammern: 1, malnehmen: 1 }
const NUMERIC: Readonly<Record<string, number>> = { klammer: 0.5, rechts: 0.5, det: 0.5, inverse: 1, produkt: 1.5, 'produkt-2': 1.5 }
const NUMERIC_TITLES: Readonly<Record<string, string>> = { klammer: 'Klammer', rechts: 'Ohne $X$', det: 'Determinante', inverse: 'Inverse', produkt: 'Produkt', 'produkt-2': 'Produkt' }

// --- Teil d): jede Frage rechnet mit den eigenen früheren Antworten weiter (Folgefehler zählen nur einmal) ---

const matOf = (v: readonly Rational[]): Mat => [
  [v[0], v[1]],
  [v[2], v[3]],
]
const sameValues = (a: readonly Rational[], b: readonly Rational[]) => a.length === b.length && a.every((x, i) => ratEq(x, b[i]))
const correctValues = (s: GuidedStep): Rational[] | null => valuesOfContent(s.choices.find((c) => c.correct)!.content)

// eigene Werte einer früheren Antwort; ohne lesbare Werte die richtigen
function ownValues(chosen: Chosen, id: string | null, truth: readonly Rational[]): readonly Rational[] {
  if (!id) return truth
  const v = chosen(id).value
  return Array.isArray(v) && v.length === truth.length && v.every((x) => typeof x === 'object' && x !== null && 'n' in x) ? (v as Rational[]) : truth
}

// Antworten mit den eigenen Werten; dazu die ganz richtige, falls sie fehlt
function merged(own: ExamItemBuild, truth: ExamItemBuild): ExamItemBuild {
  const options = own.options.some((o) => o.id === truth.expected) ? own.options : [...own.options, truth.options.find((o) => o.id === truth.expected)!]
  return { ...own, options, correct: truth.expected, ...(truth.entries ? { correctEntries: truth.entries } : {}) }
}

// Inverse mit der eigenen Determinante d (Fehler wie bei inverseStep)
function inverseWithDet(rng: Rng, A: Mat, d: Rational): GuidedStep {
  const [[a, b], [c, e]] = A
  const adj: Mat = [
    [e, ratNeg(b)],
    [ratNeg(c), a],
  ]
  const k = ratDiv(rat(1), d)
  const scale = (f: Rational, M: Mat): Mat => M.map((r) => r.map((x) => ratMul(f, x)))
  const right = scale(k, adj)
  const show = (M: Mat) => `$M^{-1} = ${matLatex(M)}$`
  const wrongs: { content: string; rule: string }[] = []
  for (const [M, rule] of [
    [scale(k, [[a, ratNeg(b)], [ratNeg(c), e]]), 'inv-2-no-swap'],
    [scale(k, [[ratNeg(e), b], [c, ratNeg(a)]]), 'inv-2-sign'],
    [adj, 'inv-2-no-divide'],
    [scale(d, adj), 'inv-2-times-det'],
  ] as const)
    if (!M.every((r, i) => r.every((x, j) => ratEq(x, right[i][j])))) wrongs.push({ content: show(M), rule })
  const text = `Mit deinem Wert $\\det M = ${ratLatex(d)}$: Hauptdiagonale tauschen, Nebendiagonale Vorzeichen wechseln, durch $\\det M$ teilen: $M^{-1} = ${matLatex(right)}$.`
  return choiceStep(rng, {
    id: 'inverse',
    title: 'Inverse',
    question: 'Wie lautet $M^{-1}$?',
    correct: show(right),
    wrongs,
    hint: '',
    explanation: { detailed: text, short: text },
    cards: [INV_CARD.formel],
  })
}

const NUMERIC_LABELS: Readonly<Record<string, string>> = { klammer: 'M =', rechts: 'R =', det: '\\det M =', inverse: 'M^{-1} =', produkt: 'X =', 'produkt-2': 'X =' }

function numericItems(numeric: readonly GuidedStep[], twoProducts: boolean, lastId: string, generalId: string): ExamItem[] | null {
  const find = (id: string) => numeric.find((s) => s.id === id) ?? null
  const klammer = find('klammer')
  const rechts = find('rechts')
  const detS = find('det')
  const invS = find('inverse')
  if (!detS || !invS) return null
  const invTrue = correctValues(invS)
  const detTrue = correctValues(detS)
  const klTrue = klammer ? correctValues(klammer) : null
  const reTrue = rechts ? correctValues(rechts) : null
  if (!invTrue || !detTrue || (klammer && !klTrue) || (rechts && !reTrue)) return null
  const Mtrue = inverse(matOf(invTrue))!
  if (klTrue && !sameValues(klTrue, Mtrue.flat())) return null
  // Fragen ohne die allgemeine Lösung aus c) (sie verriete die Antwort); Kästchen mit neutralen Namen
  const QUESTIONS: Readonly<Record<string, string>> = {
    klammer: 'Setz die Zahlen ein: Wie lautet die Matrix $M$ in der Klammer vor bzw. hinter $X$?',
    rechts: 'Fasse die Glieder ohne $X$ zu einer Matrix $R$ zusammen. Wie lautet sie?',
    det: klammer ? 'Wie groß ist $\\det M$?' : 'Wie groß ist die Determinante der Matrix $M$, die du invertieren musst?',
    inverse: 'Wie lautet $M^{-1}$?',
    produkt: twoProducts ? 'Rechne zuerst das Produkt der ersten beiden Matrizen aus. Was ergibt sich?' : 'Wie lautet $X$?',
    'produkt-2': 'Wie lautet $X$?',
  }
  const options = (s: GuidedStep): StepItemOptions => ({
    id: `d-${s.id}`,
    title: NUMERIC_TITLES[s.id],
    points: NUMERIC[s.id],
    paperFirst: true,
    final: s.id === lastId,
    question: QUESTIONS[s.id],
    values: true,
    label: s.id === 'produkt' && twoProducts ? '\\text{Produkt} =' : NUMERIC_LABELS[s.id],
  })
  const kId = klammer ? 'd-klammer' : null
  const products: { id: string; values: readonly Rational[] }[] = []
  const items = numeric.map((s): ExamItem | null => {
    const base = stepItem(s, options(s))
    if (s.id === 'klammer' || s.id === 'rechts') return base
    if (s.id === 'det')
      return {
        ...base,
        dependsOn: kId ? [kId] : [],
        build: (chosen, truth) => {
          const M = ownValues(chosen, kId, Mtrue.flat())
          const t = base.build(chosen, truth)
          return sameValues(M, Mtrue.flat()) ? t : merged(stepItem(detTwoStep(createRng(`d-det:${M.join()}`), 'M', matOf(M)), options(s)).build(chosen, truth), t)
        },
      }
    if (s.id === 'inverse')
      return {
        ...base,
        dependsOn: [...(kId ? [kId] : []), 'd-det'],
        build: (chosen, truth) => {
          const M = ownValues(chosen, kId, Mtrue.flat())
          const d = ownValues(chosen, 'd-det', detTrue)[0]
          const t = base.build(chosen, truth)
          if ((sameValues(M, Mtrue.flat()) && ratEq(d, detTrue[0])) || d.n === 0n) return t
          return merged(stepItem(inverseWithDet(createRng(`d-inv:${M.join()}:${d.n}/${d.d}`), matOf(M), d), options(s)).build(chosen, truth), t)
        },
      }
    // Produkt: Faktoren aus dem Falk-Schema; ein Faktor gleich der Inversen, der rechten Seite oder dem Produkt davor
    // hängt von dieser Antwort ab
    const falk = s.falk
    const L = falk ? valuesOfInput(falk.left) : null
    const R = falk ? valuesOfInput(falk.top) : null
    if (!falk || !L || !R || L.length !== 4 || R.length !== 4) return null
    const source = (v: readonly Rational[]): string | null =>
      sameValues(v, invTrue) ? 'd-inverse' : reTrue && sameValues(v, reTrue) ? 'd-rechts' : (products.find((p) => sameValues(p.values, v))?.id ?? null)
    const [lId, rId] = [source(L), source(R)]
    // falsche Seite schon in c): Wer dort „von der falschen Seite malgenommen" gewählt hat, rechnet hier folgerichtig so
    const sideFromC = s.id === lastId && !twoProducts
    const xTrue = correctValues(s)
    if (!xTrue) return null
    products.push({ id: `d-${s.id}`, values: xTrue })
    return {
      ...base,
      dependsOn: [...new Set([lId, rId, ...(sideFromC ? [generalId] : [])].filter((x): x is string => x !== null))],
      build: (chosen, truth) => {
        const l = ownValues(chosen, lId, L)
        const r = ownValues(chosen, rId, R)
        const swap = sideFromC && chosen(generalId).errorRuleId === 'mgl-mult-side'
        const t = base.build(chosen, truth)
        if (!swap && sameValues(l, L) && sameValues(r, R)) return t
        const [A, B] = swap ? [matOf(r), matOf(l)] : [matOf(l), matOf(r)]
        const step = productStepQ(createRng(`d-prod:${l.join()}:${r.join()}:${swap}`), A, B, falk.name, [{ M: productQ(B, A)!, rule: 'mgl-mult-side' }], s.id)
        return merged(stepItem(step, options(s)).build(chosen, truth), t)
      },
    }
  })
  return items.every((x) => x !== null) ? (items as ExamItem[]) : null
}

function equationParts(rng: Rng, avoid: (letters: readonly string[]) => boolean): { parts: ExamPart[]; form: string; letters: string[] } | null {
  const kind = rng.pick(['mglBasic', 'mglFactor', 'mglWrap'] as const)
  const built = MGL_BUILDERS[kind](rng, rng.pick([4, 5]))
  if (!built.functionLatex) return null
  const letters = [...new Set(built.functionLatex.match(/\b[A-DF-WYZ]\b/g) ?? [])]
  if (avoid(letters)) return null
  const steps = built.steps
  // nur 2 × 2 (die Inverse einer 3 × 3-Matrix übt Aufgabe 8), jede Frage mit mindestens drei Antworten
  if (steps.some((s) => GENERAL[s.id] === undefined && NUMERIC[s.id] === undefined) || steps.some((s) => s.choices.length < 3)) return null
  const general = steps.filter((s) => GENERAL[s.id] !== undefined)
  const numeric = steps.filter((s) => NUMERIC[s.id] !== undefined)
  const twoProducts = numeric.some((s) => s.id === 'produkt-2')
  const lastId = numeric.at(-1)!.id
  // Fragen in c) ohne die Gleichung darunter: Sie ist die Antwort der Frage davor (die Ausgangsgleichung steht im Teil)
  const cItems = general.map((s) =>
    stepItem(s, { id: `c-${s.id}`, title: s.id === 'ordnen' ? 'Ordnen' : s.id === 'ausklammern' ? 'Ausklammern' : 'Auflösen', points: GENERAL[s.id], paperFirst: true, final: s.id === 'malnehmen', typed: false, question: s.question.split('\n')[0] }),
  )
  const dItems = numericItems(numeric, twoProducts, lastId, cItems.at(-1)!.id)
  if (!dItems) return null
  const sum = (items: readonly ExamItem[]) => items.reduce((s, it) => s + it.points, 0)
  return {
    parts: [
      { id: 'c', prompt: `Löse die Matrizengleichung zuerst allgemein nach $X$ auf, noch ohne Zahlen (alle Matrizen sind $2 \\times 2$, $E$ ist die Einheitsmatrix):\n$${built.functionLatex}$`, points: sum(cItems), items: cItems },
      { id: 'd', prompt: 'Setz die Matrizen ein und rechne $X$ aus.', points: sum(dItems), items: dItems },
    ],
    form: built.form,
    letters,
  }
}

function tryBuild(rng: Rng): ExamTask | null {
  const names = rng.pick(MAT_LETTERS)
  const ab = definedParts(rng, names)
  if (!ab) return null
  const cd = equationParts(rng, (letters) => letters.some((l) => (names as readonly string[]).includes(l)))
  if (!cd) return null
  const parts = [...ab.parts, ...cd.parts]
  const total = parts.reduce((s, p) => s + p.points, 0)
  if (total < 8 || total > 12) return null
  return {
    title: 'Matrizen',
    intro: `Gegeben sind die Matrizen $${names[0]}$, $${names[1]}$ und $${names[2]}$:`,
    givenLatex: ab.latex,
    note: 'Ohne Taschenrechner.',
    parts,
    form: `mat12|${ab.form}|${cd.form}`,
  }
}

export function buildMatrixExam(seed: number): ExamTask {
  for (let attempt = 0; attempt < 200; attempt++) {
    const task = tryBuild(createRng(`mathe-klausur-${MATRIX_EXAM_TASK}:${seed}:${attempt}`))
    if (task && hasChoices(task)) return task
  }
  throw new Error(`Klausuraufgabe Matrizen: keine Aufgabe zu ${seed}`)
}
