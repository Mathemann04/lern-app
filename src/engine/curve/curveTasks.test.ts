import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { CURVE_CARD_LIST } from '../explain/curveCards.ts'
import { parseRichText } from '../explain/richText.ts'
import { parseLatex } from '../parse/latex.ts'
import { CURVE_BLOCKS, CURVE_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { discSetsAt } from './discTasks.ts'
import { type Level, LEVELS, blockSeed, seedBlock } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { CURVE_ERROR_RULES } from './curveErrorRules.ts'
import { curveForm, nextCurveSeed } from './curveEngine.ts'
import { type CurveQuestion, type CurveTask, buildCurveTask, curvePlan } from './curveTasks.ts'
import { asymptoteOf } from './asymptote.ts'
import { analyze, fnValue, sidePoly, writingPoly } from './rationalFn.ts'
import { VISIBLE_SHARE, type SketchChoice, choiceFigure, sketchLabel, variantValue } from './sketchChoice.ts'

// Tests der Tätigkeit „Funktion untersuchen“ (M13 Schritt 6a-1, Vorzeichenschema seit 6a-2, Asymptoten seit 6b-1, Skizze seit 6b-3). Die Gegenprobe rechnet nicht mit der
// Engine, sondern liest die angezeigte Funktion und die angezeigten Antworten mit dem Parser ein und prüft sie mit Kommazahlen.

const PER_SET = 200
const SETS: readonly (readonly CurveQuestion[])[] = [
  ['luecken'],
  ['nullstellen'],
  ['vorzeichen'],
  ['luecken', 'nullstellen'],
  ['luecken', 'vorzeichen'],
  ['nullstellen', 'vorzeichen'],
  ['luecken', 'nullstellen', 'vorzeichen'],
  // Schritt 6b-1
  ['asymptoten'],
  ['luecken', 'asymptoten'],
  ['nullstellen', 'asymptoten'],
  ['vorzeichen', 'asymptoten'],
  ['luecken', 'vorzeichen', 'asymptoten'],
  ['luecken', 'nullstellen', 'vorzeichen', 'asymptoten'],
  // Schritt 6b-3
  ['skizze'],
  ['vorzeichen', 'skizze'],
  ['asymptoten', 'skizze'],
  ['vorzeichen', 'asymptoten', 'skizze'],
  ['luecken', 'nullstellen', 'vorzeichen', 'asymptoten', 'skizze'],
]
const setsAt = (level: Level) => SETS.filter((qs) => qs.length === 1 || level >= 3)

const tasksOf = (level: Level, qs: readonly CurveQuestion[], count = PER_SET): CurveTask[] =>
  Array.from({ length: count }, (_, i) => buildCurveTask({ level, seed: blockSeed(qs[0], i + 1) }, qs))

function parse(latex: string): Expr {
  const r = parseLatex(latex)
  if (!r.ok) throw new Error(`nicht lesbar: ${latex} (${r.message})`)
  return r.expr
}
const at = (e: Expr, x: number) => evaluate(e, { x })
const close = (a: number, b: number, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))
// Formel aus „$…$“ ohne „f(x) = “ bzw. „D_f = “
const formulaOf = (content: string) => content.replace(/^\$|\$$/g, '').replace(/^f\(x\) = /, '')
const rhs = (t: CurveTask) => parse(t.functionLatex.replace(/^f\(x\) = /, ''))
const SAMPLES = [-7.3, -5.55, -4.1, -2.7, -1.35, -0.45, 0.35, 1.45, 2.65, 3.85, 5.3, 6.9]

// Stellen ohne Wert in der angezeigten Funktion (ganze Zahlen von −9 bis 9; alle Nullstellen sind ganz)
const excludedOf = (f: Expr) => Array.from({ length: 19 }, (_, i) => i - 9).filter((a) => !Number.isFinite(at(f, a)))
const domainSet = (content: string): number[] => {
  const m = /\\left\\\{(.*)\\right\\\}/.exec(content)
  return m ? m[1].split(',').map((s) => Number(s.trim())) : []
}
// Ordnung von |f| ~ c·|x − a|^k nahe a (k > 0 Nullstelle, k < 0 Pol)
function orderAt(f: Expr, a: number): number {
  const [h1, h2] = [1e-2, 1e-3]
  const v1 = Math.abs(at(f, a + h1)) + Math.abs(at(f, a - h1))
  const v2 = Math.abs(at(f, a + h2)) + Math.abs(at(f, a - h2))
  return Math.round(Math.log(v1 / v2) / Math.log(h1 / h2))
}
// „-\frac{A}{B}“ bzw. „\frac{A}{B}“ als Ganzes: Vorzeichen, Zähler und Nenner; sonst null
function fracParts(latex: string): { sign: number; num: string; den: string } | null {
  const sign = latex.startsWith('-') ? -1 : 1
  const rest = latex.replace(/^-/, '')
  if (!rest.startsWith('\\frac{')) return null
  const group = (from: number): number => {
    let depth = 0
    for (let i = from; i < rest.length; i++) {
      if (rest[i] === '{') depth++
      else if (rest[i] === '}' && --depth === 0) return i
    }
    return -1
  }
  const endA = group(5)
  const endB = group(endA + 1)
  return endB === rest.length - 1 ? { sign, num: rest.slice(6, endA), den: rest.slice(endA + 2, endB) } : null
}
// Grenzwert an einer hebbaren Lücke: Mittel der Seiten mit Richardson (Fehler h hoch 4; kleine h verlieren Stellen)
const sides = (f: Expr, a: number, h: number) => (at(f, a + h) + at(f, a - h)) / 2
const limitAt = (f: Expr, a: number) => (4 * sides(f, a, 0.01) - sides(f, a, 0.02)) / 3

// Stellen fürs Vorzeichenschema aus der angezeigten Funktion: Lücken (Pol mit Ordnung oder hebbar) und Nullstellen mit Ordnung
function numericPoints(f: Expr): { at: number; label: string }[] {
  const excluded = excludedOf(f)
  const zeros = Array.from({ length: 19 }, (_, i) => i - 9).filter((a) => !excluded.includes(a) && Math.abs(at(f, a)) < 1e-9)
  return [
    ...excluded.map((a) => ({ at: a, label: orderAt(f, a) < 0 ? `P${-orderAt(f, a)}` : 'H' })),
    ...zeros.map((a) => ({ at: a, label: `N${orderAt(f, a)}` })),
  ].sort((u, v) => u.at - v.at)
}
const pointsOfText = (content: string) => [...content.matchAll(/x = (-?\d+)\$ \(([NPH]\d?)\)/g)].map((m) => ({ at: Number(m[1]), label: m[2] }))
// Schema aus der Tabelle: Kopfzeile mit den Stellen, Zeile f(x) mit ⊕/⊖ und N1, P2, H; Zeilen der Faktoren (ohne die von f)
// block: Nummer des Blocks zwischen zwei Strichen (0 Kopfzeile, dann Zähler, Nenner, f); vzw: Zeile unter f, je Stelle ja/nein
type ParsedScheme = { points: { at: number; label: string }[]; signs: number[]; rows: { label: string; cells: string[]; block: number }[]; blocks: number; vzw: boolean[] | null }
function parseScheme(latex: string): ParsedScheme {
  // „kein \\ VZW“ in smallmatrix ist keine neue Zeile der Tabelle
  const body = latex
    .replace(/^\$?\\begin\{array\}\{[^}]*\}/, '')
    .replace(/\\end\{array\}\$?$/, '')
    .replace(/\\begin\{smallmatrix\}(.*?)\\end\{smallmatrix\}/g, (_, inner: string) => inner.replaceAll('\\\\', ' '))
  let block = 0
  const lines = body.split('\\\\').map((l) => {
    if (l.includes('\\hline')) block++
    return { block, cells: l.replace('\\hline', '').split('&').map((c) => c.trim()) }
  })
  const head = lines[0].cells
  const fIndex = lines.findIndex((l) => l.cells[0] === 'f(x)')
  const fLine = lines[fIndex].cells
  const atCols = head.slice(1).map((c, i) => [c, i + 1] as const).filter((_, i) => i % 2 === 1)
  const sign = (c: string) => (c === '\\oplus' ? 1 : c === '\\ominus' ? -1 : Number.NaN)
  const below = lines[fIndex + 1]?.cells
  return {
    points: atCols.map(([c, i]) => ({ at: Number(c), label: fLine[i].replace(/^\\text\{(.*)\}$/, '$1') })),
    signs: fLine.slice(1).filter((_, i) => i % 2 === 0).map(sign),
    rows: lines.slice(1, fIndex).map((l) => ({ label: l.cells[0], cells: l.cells.slice(1), block: l.block })),
    blocks: lines[fIndex].block,
    vzw: below ? atCols.map(([, i]) => !below[i].includes('kein')) : null,
  }
}
// Stelle in der Mitte jedes Stücks
const piecesOf = (pts: readonly { at: number }[]) =>
  pts.length === 0 ? [0] : [pts[0].at - 1, ...pts.slice(1).map((p, k) => (pts[k].at + p.at) / 2), pts.at(-1)!.at + 1]
const signAt = (f: Expr, x: number) => Math.sign(at(f, x))
// Liste „$x = -1$ und $x = 3$“ bzw. „keine senkrechte Asymptote“
const xsOfText = (content: string) => [...content.matchAll(/x = (-?\d+)\$/g)].map((m) => Number(m[1]))
// Pole der angezeigten Funktion: Lücken, an denen |f| wächst
const polesOf = (f: Expr) => excludedOf(f).filter((a) => orderAt(f, a) < 0)
// Seiten der Annäherung aus dem Text „für $x \to +\infty$ von oben, für $x \to -\infty$ von unten“
function sidesOfText(content: string): [number, number] {
  const m = /\+\\infty\$ von (oben|unten), für \$x \\to -\\infty\$ von (oben|unten)$/.exec(content)
  if (!m) throw new Error(`keine Seiten: ${content}`)
  return [m[1] === 'oben' ? 1 : -1, m[2] === 'oben' ? 1 : -1]
}
const BIG = [1e3, 1e4, 1e5]
// Skizze wählen (Schritt 6b-3), gegen die angezeigte Funktion f: Die richtige Skizze ist der Graph von f, jede falsche weicht im
// gemeinsamen Ausschnitt sichtbar ab, und die Beschreibung jeder Skizze (Vorlesehilfe, Text in der Klausur) passt zu ihrer Kurve:
// Berühren oder Durchgehen an jeder Nullstelle, Richtung der Äste an jedem Pol, Kringel, Asymptote und Seiten an den Rändern
// withFields: die Prüfung der Felder (checkFields) ist teuer (je Skizze rund 3000 Werte bis weit außerhalb des Bilds) und lief
// bei GitHub über die Zeitgrenze von 60 Sekunden (20.11.2026); sie läuft deshalb bei jeder vierten Aufgabe einer Menge, also
// bei 50 von 200, unverändert dicht. Alle anderen Prüfungen laufen bei jeder Aufgabe.
function checkSketchStep(f: Expr, step: CurveTask['steps'][number], id: string, withFields: boolean) {
  const figs = step.choices.map((c) => ({ c, fig: choiceFigure(c.curveSketch as SketchChoice) }))
  const view = figs[0].fig.view
  const Y = view.y1
  for (const { fig } of figs) expect(fig.view, id).toEqual(view)
  const clip = (y: number) => Math.max(-Y, Math.min(Y, y))
  for (const { c, fig } of figs) {
    const pts = fig.curve.flat()
    expect(pts.length, id).toBeGreaterThan(200)
    if (c.correct) {
      for (const [x, y] of pts) if (Number.isFinite(at(f, x))) expect(close(y, at(f, x), 1e-6), `${id} bei ${x}`).toBe(true)
    } else {
      const apart = Math.max(...pts.filter(([x]) => Number.isFinite(at(f, x))).map(([x, y]) => Math.abs(clip(y) - clip(at(f, x)))))
      expect(apart, `${id} ${c.errorRuleId}`).toBeGreaterThanOrEqual(VISIBLE_SHARE * Y)
    }
    checkDescription(c.content, fig, c.curveSketch as SketchChoice, `${id} ${c.errorRuleId ?? 'richtig'}`)
    if (withFields) checkFields(f, c.curveSketch as SketchChoice, view, `${id} ${c.errorRuleId ?? 'richtig'}`)
    // Vorlesetext ohne LaTeX-Befehle
    expect(sketchLabel(c.content), id).not.toMatch(/[\\{}$]/)
  }
  // jede Skizze kommt nur einmal vor (auch im Bild)
  for (let i = 0; i < figs.length; i++)
    for (let j = i + 1; j < figs.length; j++) {
      const a = figs[i].fig.curve.flat()
      const g = (x: number) => {
        const near = figs[j].fig.curve.flat().reduce((best, p) => (Math.abs(p[0] - x) < Math.abs(best[0] - x) ? p : best))
        return near[1]
      }
      const diff = Math.max(...a.filter((_, k) => k % 7 === 0).map(([x, y]) => Math.abs(clip(y) - clip(g(x)))))
      const holesDiffer = JSON.stringify(figs[i].fig.holes) !== JSON.stringify(figs[j].fig.holes) || JSON.stringify(figs[i].fig.poles) !== JSON.stringify(figs[j].fig.poles)
      expect(diff > 0.05 * Y || holesDiffer, `${id} ${i} ${j}`).toBe(true)
    }
}

// Jedes Feld zwischen den Stellen der angezeigten Funktion hat ein festes Vorzeichen ohne 0 (keine Nullstelle und kein Pol, den die
// Beschreibung nicht nennt), auch weit außerhalb des Bilds bis zum Zehntausendfachen seiner Breite (Fund der unabhängigen Prüfung)
function checkFields(f: Expr, choice: SketchChoice, view: { x0: number; x1: number }, id: string) {
  const g = (x: number) => variantValue(choice.fn, choice.variant, x)
  const w = view.x1 - view.x0
  const cuts = [...new Set([...excludedOf(f), ...Array.from({ length: 19 }, (_, i) => i - 9).filter((a) => Math.abs(at(f, a)) < 1e-9)])].sort((a, b) => a - b)
  const bounds = [view.x0 - w * 1e4, ...cuts, view.x1 + w * 1e4]
  for (let k = 0; k + 1 < bounds.length; k++) {
    const [lo, hi] = [bounds[k], bounds[k + 1]]
    const inner = k === 0 || k + 1 === bounds.length - 1
    // innen gleichmäßig, außen auf der Logarithmus-Skala
    const xs = inner
      ? Array.from({ length: 400 }, (_, i) => (k === 0 ? hi - 1e-3 - (Math.pow(10, (i / 399) * Math.log10(hi - lo)) - 1) : lo + 1e-3 + (Math.pow(10, (i / 399) * Math.log10(hi - lo)) - 1)))
      : Array.from({ length: 400 }, (_, i) => lo + 1e-3 + ((hi - lo - 2e-3) * i) / 399)
    const signs = new Set(xs.map((x) => Math.sign(g(x))))
    expect([...signs].length === 1 && !signs.has(0), `${id} Feld ${lo} bis ${hi}`).toBe(true)
  }
}

function checkDescription(content: string, fig: ReturnType<typeof choiceFigure>, choice: SketchChoice, id: string) {
  // Wert der Skizze dicht neben einer Stelle (die Kurve im Bild kommt aus denselben Werten)
  const g = (x: number) => variantValue(choice.fn, choice.variant, x)
  const pts = fig.curve.flat()
  for (const m of content.matchAll(/bei \$x = (-?\d+)\$ (berührt sie|geht sie durch)/g)) {
    const a = Number(m[1])
    expect(Math.abs(g(a)), `${id} bei ${a}`).toBeLessThan(1e-12)
    expect(Math.sign(g(a - 1e-3)) === Math.sign(g(a + 1e-3)), `${id} bei ${a}`).toBe(m[2] === 'berührt sie')
  }
  for (const m of content.matchAll(/am Pol \$x = (-?\d+)\$ (beide Äste nach (oben|unten)|links nach (oben|unten), rechts nach (oben|unten))/g)) {
    const a = Number(m[1])
    expect(fig.poles, id).toContain(a)
    const [left, right] = [g(a - 1e-4), g(a + 1e-4)]
    expect(Math.abs(left) > 10 * fig.view.y1 && Math.abs(right) > 10 * fig.view.y1, `${id} Pol ${a}`).toBe(true)
    const [wl, wr] = m[3] ? [m[3], m[3]] : [m[4], m[5]]
    expect(Math.sign(left), `${id} Pol ${a} links`).toBe(wl === 'oben' ? 1 : -1)
    expect(Math.sign(right), `${id} Pol ${a} rechts`).toBe(wr === 'oben' ? 1 : -1)
  }
  for (const m of content.matchAll(/Loch bei \$\\left\((-?\d+) \\mid (.*?)\\right\)\$/g)) {
    const hole = fig.holes.find((o) => o.at === Number(m[1]))!
    expect(close(hole.value, at(parse(m[2]), 0), 1e-9), `${id} Loch`).toBe(true)
  }
  const asy = /Asymptote \$ \{y = (.*?)\}\$, rechts von (oben|unten), links von (oben|unten)$/.exec(content)
  expect(asy, `${id} ${content}`).not.toBeNull()
  const h = parse(asy![1])
  for (const x of [fig.view.x0, fig.view.x1]) expect(close(fig.asymptote.reduceRight((acc, c) => acc * x + c, 0), at(h, x), 1e-9), id).toBe(true)
  const [first, last] = [pts[0], pts.at(-1)!]
  expect(Math.sign(last[1] - at(h, last[0])), `${id} rechts`).toBe(asy![2] === 'oben' ? 1 : -1)
  expect(Math.sign(first[1] - at(h, first[0])), `${id} links`).toBe(asy![3] === 'oben' ? 1 : -1)
}

const gcdOf = (a: number, b: number): number => (b === 0 ? a : gcdOf(b, a % b))

describe('Funktion untersuchen: Bausteine und Ziehen', () => {
  it('hat Bausteine mit Nummern und spielbare Mengen je Stufe', () => {
    expect(CURVE_BLOCKS.map((b) => b.id)).toEqual(['gebrochen', 'polynome', 'efunktion', 'lnfunktion', 'luecken', 'nullstellen', 'vorzeichen', 'asymptoten', 'monotonie', 'kruemmung', 'wertemenge', 'skizze', 'tangenten'])
    for (const level of LEVELS) for (const qs of setsAt(level)) expect(CURVE_PLAYABLE_COMBOS[level]).toContain(['gebrochen', ...qs].join('+'))
    // dazu die Tangenten mit jeder Funktion (Schritt 7a, Tests in tangentTasks.test.ts) und die Kurvendiskussion mit e und ln (8a-1, Tests in
    // discTasks.test.ts)
    for (const level of LEVELS) expect(CURVE_PLAYABLE_COMBOS[level]).toHaveLength(setsAt(level).length + 3 + 2 * discSetsAt(level).length)
    expect(CURVE_PLAYABLE_COMBOS[2]).not.toContain('gebrochen+luecken+nullstellen')
  })

  it('fragt bis Stufe 2 eine Frage, ab Stufe 3 etwa jede zweite Nummer beide', () => {
    for (let s = 1; s <= 100; s++) expect(curvePlan('luecken', 2, s)).toEqual(['luecken'])
    for (let s = 1; s <= 100; s++) expect(curvePlan('vorzeichen', 2, s)).toEqual(['vorzeichen'])
    const both = Array.from({ length: 400 }, (_, i) => curvePlan('nullstellen', 4, i + 1).length === 2).filter(Boolean).length
    expect(both).toBeGreaterThan(150)
    expect(both).toBeLessThan(250)
    // Lücken und Nullstellen wie seit 6a-1; zum Vorzeichen kommen eine oder beide anderen Fragen
    for (let s = 1; s <= 200; s++) {
      expect(curvePlan('luecken', 3, s)).not.toContain('vorzeichen')
      const plan = curvePlan('vorzeichen', 3, s)
      expect(plan).toContain('vorzeichen')
      expect(SETS.map((qs) => qs.join('+'))).toContain(plan.join('+'))
    }
    const plans = new Set(Array.from({ length: 200 }, (_, i) => curvePlan('vorzeichen', 5, i + 1).join('+')))
    expect(plans).toEqual(new Set(['vorzeichen', 'luecken+vorzeichen', 'nullstellen+vorzeichen', 'luecken+nullstellen+vorzeichen']))
    // Asymptoten (6b-1): allein bis Stufe 2, darüber mit Lücken, Nullstellen, Vorzeichen, Lücken und Vorzeichen oder allem
    for (let s = 1; s <= 100; s++) expect(curvePlan('asymptoten', 2, s)).toEqual(['asymptoten'])
    const asyPlans = new Set(Array.from({ length: 300 }, (_, i) => curvePlan('asymptoten', 4, i + 1).join('+')))
    expect(asyPlans).toEqual(new Set(['asymptoten', 'luecken+asymptoten', 'nullstellen+asymptoten', 'vorzeichen+asymptoten', 'luecken+vorzeichen+asymptoten', 'luecken+nullstellen+vorzeichen+asymptoten']))
    for (const plan of asyPlans) expect(SETS.map((qs) => qs.join('+'))).toContain(plan)
    // Skizze (6b-3): allein bis Stufe 2, darüber mit Vorzeichen, Asymptoten, beidem oder allem
    for (let s = 1; s <= 100; s++) expect(curvePlan('skizze', 2, s)).toEqual(['skizze'])
    const sketchPlans = new Set(Array.from({ length: 300 }, (_, i) => curvePlan('skizze', 4, i + 1).join('+')))
    expect(sketchPlans).toEqual(new Set(['skizze', 'vorzeichen+skizze', 'asymptoten+skizze', 'vorzeichen+asymptoten+skizze', 'luecken+nullstellen+vorzeichen+asymptoten+skizze']))
    for (const plan of sketchPlans) expect(SETS.map((qs) => qs.join('+'))).toContain(plan)
  })

  it('zieht nur Nummern, deren Fragen angekreuzt sind', () => {
    for (const level of LEVELS) {
      for (let i = 0; i < 40; i++) {
        const only = nextCurveSeed(level, new Set(['gebrochen', 'nullstellen']))
        expect(seedBlock(only)?.block).toBe('nullstellen')
        expect(buildCurveTask({ level, seed: only }).questions).toEqual(['nullstellen'])
      }
    }
    for (let i = 0; i < 40; i++) {
      const pair = nextCurveSeed(4, new Set(['gebrochen', 'luecken', 'vorzeichen']))
      expect(buildCurveTask({ level: 4, seed: pair }).questions.every((q) => q === 'luecken' || q === 'vorzeichen')).toBe(true)
    }
    const blocks = new Set(Array.from({ length: 120 }, () => seedBlock(nextCurveSeed(3))?.block))
    // dazu die Kurvendiskussion mit e und ln (Schritt 8a-1)
    expect(blocks).toEqual(new Set(['luecken', 'nullstellen', 'vorzeichen', 'asymptoten', 'skizze', 'tangenten', 'diskussion']))
    for (let i = 0; i < 40; i++) {
      const asy = nextCurveSeed(3, new Set(['gebrochen', 'asymptoten', 'nullstellen']))
      expect(buildCurveTask({ level: 3, seed: asy }).questions.every((q) => q === 'asymptoten' || q === 'nullstellen')).toBe(true)
    }
  })

  it('baut dieselbe Nummer immer gleich', () => {
    const ref = { level: 4 as Level, seed: blockSeed('luecken', 4711) }
    expect(buildCurveTask(ref).functionLatex).toBe(buildCurveTask(ref).functionLatex)
    expect(curveForm(ref)).toBe(buildCurveTask(ref).form)
  })
})

describe.each(LEVELS)('Funktion untersuchen, Stufe %i', (level) => {
  it.each(setsAt(level).map((qs) => [qs.join('+'), qs] as const))('%s: Funktion, Lücken und Nullstellen stimmen mit der angezeigten Funktion', (_name, qs) => {
    for (const t of tasksOf(level, qs)) {
      const f = rhs(t)
      const id = `${t.functionLatex} (${t.ref.seed})`
      // Schreibweise = Funktion der Engine
      expect(writingPoly(t.numWriting), id).toEqual(sidePoly(t.fn.num))
      for (const x of SAMPLES) if (Number.isFinite(fnValue(t.fn, x))) expect(close(at(f, x), fnValue(t.fn, x)), id).toBe(true)
      const excluded = excludedOf(f)
      expect(excluded, id).toEqual(t.analysis.gaps.map((g) => g.at))
      for (const g of t.analysis.gaps) {
        const k = orderAt(f, g.at)
        if (g.kind === 'hebbar') expect(k, id).toBeGreaterThanOrEqual(0)
        else expect(k, id).toBe(-g.order)
      }
      // Nullstellen: f = 0 genau dort (ganze Zahlen in D_f), Ordnung numerisch
      const zeros = Array.from({ length: 19 }, (_, i) => i - 9).filter((a) => !excluded.includes(a) && Math.abs(at(f, a)) < 1e-9)
      expect(zeros, id).toEqual(t.analysis.zeros.map((z) => z.at))
      for (const z of t.analysis.zeros) expect(orderAt(f, z.at), id).toBe(z.order)
    }
  })

  it.each(setsAt(level).map((qs) => [qs.join('+'), qs] as const))('%s: richtige Antworten stimmen, falsche nicht', (_name, qs) => {
    for (const [n, t] of tasksOf(level, qs).entries()) {
      const f = rhs(t)
      const id = `${t.functionLatex} (${t.ref.seed})`
      for (const step of t.steps) {
        expect(step.choices.length, `${id} ${step.id}`).toBeGreaterThanOrEqual(3)
        expect(step.choices.filter((c) => c.correct).length).toBe(1)
        expect(new Set(step.choices.map((c) => c.content)).size, `${id} ${step.id}`).toBe(step.choices.length)
        for (const c of step.choices) if (!c.correct) expect(CURVE_ERROR_RULES.some((r) => r.id === c.errorRuleId), `${id} ${c.errorRuleId}`).toBe(true)
        const correct = step.choices.find((c) => c.correct)!
        const wrongs = step.choices.filter((c) => !c.correct)
        if (step.id.startsWith('zerlegen')) {
          // Zerlegung = das gegebene Polynom; jede falsche Zerlegung ist ein anderes Polynom
          const given = parse(step.question.match(/\$(.*)\$/)![1])
          const ok = parse(formulaOf(correct.content))
          for (const x of SAMPLES) expect(close(at(ok, x), at(given, x)), `${id} ${correct.content}`).toBe(true)
          for (const w of wrongs) {
            const e = parse(formulaOf(w.content))
            expect(SAMPLES.some((x) => !close(at(e, x), at(given, x))), `${id} ${w.content}`).toBe(true)
          }
        } else if (step.id === 'definition') {
          expect(domainSet(correct.content), id).toEqual(excludedOf(f))
        } else if (step.id === 'kuerzen') {
          const ok = parse(formulaOf(correct.content))
          for (const x of SAMPLES) if (Number.isFinite(at(f, x))) expect(close(at(ok, x), at(f, x)), `${id} ${correct.content}`).toBe(true)
          for (const w of wrongs) {
            const e = parse(formulaOf(w.content))
            expect(SAMPLES.some((x) => Number.isFinite(at(f, x)) && !close(at(e, x), at(f, x))), `${id} ${w.content}`).toBe(true)
          }
        } else if (step.id.startsWith('wert')) {
          const a = Number(step.question.match(/x \\to (-?\d+)/)![1])
          const v = at(parse(formulaOf(correct.content)), 0)
          expect(close(v, limitAt(f, a), 1e-4), `${id} ${correct.content}`).toBe(true)
          // die Erklärung setzt in die angezeigte gekürzte Form ein; „nur in den Zähler eingesetzt“ passt zu dieser Form
          const reduced = step.explanation.detailed.match(/ist \$f\(x\) = (.*?)\$\. Diese Form/)![1]
          expect(close(at(parse(reduced), a), v), `${id} ${reduced}`).toBe(true)
          const parts = fracParts(reduced)
          const inserted = step.explanation.detailed.match(/einsetzen: \$(.*?)\$\./)![1].split(' = ')[0]
          expect(close(at(parse(inserted), 0), v), `${id} ${inserted}`).toBe(true)
          if (parts) expect(close(at(parse(fracParts(inserted)!.num), 0), at(parse(parts.num), a)), `${id} ${inserted}`).toBe(true)
          for (const w of wrongs.filter((c) => c.errorRuleId === 'unt-value-numerator')) {
            expect(parts, `${id}: ohne Nenner kein „nur in den Zähler“`).not.toBeNull()
            expect(close(at(parse(formulaOf(w.content)), 0), parts!.sign * at(parse(parts!.num), a)), `${id} ${w.content}`).toBe(true)
          }
        } else if (step.id.startsWith('luecke')) {
          const a = Number(step.question.match(/x = (-?\d+)/)![1])
          const k = orderAt(f, a)
          expect(correct.content, id).toBe(k >= 0 ? 'hebbare Lücke' : `Pol ${-k}. Ordnung`)
        } else if (step.id === 'nullstellen') {
          const listed = [...correct.content.matchAll(/x = (-?\d+)\$ \((\d)\. Ordnung\)/g)].map((m) => [Number(m[1]), Number(m[2])])
          expect(listed, id).toEqual(t.analysis.zeros.map((z) => [z.at, z.order]))
        } else if (step.id === 'stellen') {
          // Stellen mit Art und Ordnung aus der angezeigten Funktion; jede falsche Liste weicht davon ab
          expect(pointsOfText(correct.content), id).toEqual(numericPoints(f))
          for (const w of wrongs) expect(pointsOfText(w.content), `${id} ${w.content}`).not.toEqual(numericPoints(f))
          expect(step.explanation.detailed.endsWith(`Der Größe nach: ${correct.content}.`), id).toBe(true)
          // davor jede Stelle mit Namen, z. B. „$x = 3$ Pol 1. Ordnung (P1)“
          const named = [...step.explanation.detailed.replace(/Der Größe nach: .*$/, '').matchAll(/x = (-?\d+)\$ [^($]*\(([NPH]\d?)\)/g)].map((m) => ({ at: Number(m[1]), label: m[2] }))
          expect(named.sort((u, v) => u.at - v.at), id).toEqual(numericPoints(f))
        } else if (step.id === 'senkrecht') {
          // genau die Pole der angezeigten Funktion; jede falsche Liste weicht ab
          expect(xsOfText(correct.content), id).toEqual(polesOf(f))
          for (const w of wrongs) expect(xsOfText(w.content), `${id} ${w.content}`).not.toEqual(polesOf(f))
          // keine Ordnung (Hochzahl) in der Erklärung: Die fragt später das Vorzeichenschema
          expect(step.explanation.detailed, id).not.toMatch(/\^\{/)
        } else if (step.id === 'division') {
          // f = h + R/N an allen Stellen der Funktion; jede falsche Zerlegung hat einen anderen Wert
          const ok = parse(formulaOf(correct.content))
          for (const x of SAMPLES) if (Number.isFinite(at(f, x))) expect(close(at(ok, x), at(f, x)), `${id} ${correct.content}`).toBe(true)
          for (const w of wrongs) {
            const e = parse(formulaOf(w.content))
            expect(SAMPLES.some((x) => Number.isFinite(at(f, x)) && !close(at(e, x), at(f, x))), `${id} ${w.content}`).toBe(true)
          }
          expect(step.explanation.detailed.endsWith(`Also ${correct.content}.`), id).toBe(true)
          // geteilt wird die gekürzte Form ohne gemeinsame Zahl, der Nenner mit positivem Leitkoeffizienten (wie im Schritt „Kürzen“)
          const asy = asymptoteOf(t.fn)!
          const ints = [...asy.num, ...asy.den].map((c) => Number(c.n))
          expect([...asy.num, ...asy.den].every((c) => c.d === 1n), id).toBe(true)
          expect(ints.reduce((g, v) => gcdOf(g, Math.abs(v)), 0), id).toBe(1)
          expect(Number(asy.den.at(-1)!.n), id).toBeGreaterThan(0)
        } else if (step.id === 'asymptote') {
          // f − Asymptote geht für x → ±∞ gegen 0, und die Asymptote ist eine Gerade (höchstens Grad 1)
          const asy = parse(correct.content.replace(/^\$y = |\$$/g, ''))
          for (const X of BIG) for (const x of [X, -X]) expect(Math.abs(at(f, x) - at(asy, x)), `${id} ${correct.content} bei ${x}`).toBeLessThan(200 / X)
          expect(close(at(asy, 3.37) - 2 * at(asy, 2.37) + at(asy, 1.37), 0), id).toBe(true)
          for (const w of wrongs) {
            if (w.errorRuleId === 'unt-asy-with-rest') {
              // die Funktion selbst: keine Gerade
              const e = parse(w.content.replace(/^\$y = |\$$/g, ''))
              expect(Math.abs(at(e, 3.37) - 2 * at(e, 2.37) + at(e, 1.37)), `${id} ${w.content}`).toBeGreaterThan(1e-6)
            } else if (w.content.startsWith('$y = ')) {
              const e = parse(w.content.replace(/^\$y = |\$$/g, ''))
              expect(Math.abs(at(f, 1e5) - at(e, 1e5)) + Math.abs(at(f, -1e5) - at(e, -1e5)), `${id} ${w.content}`).toBeGreaterThan(0.1)
            } else expect(w.errorRuleId, `${id} ${w.content}`).toBe('unt-asy-swapped')
          }
        } else if (step.id === 'achse') {
          // Schnittpunkt mit der y-Achse (Schritt 6b-2): f(0) der angezeigten Funktion bzw. keiner, wenn f bei 0 nicht definiert ist;
          // jede falsche Antwort ist ein anderer Punkt bzw. behauptet das Gegenteil
          const yOf = (content: string) => {
            const m = /^\$S_y\\left\(0 \\mid (.*)\\right\)\$$/.exec(content)
            return m ? at(parse(m[1]), 0) : null
          }
          const f0 = at(f, 0)
          const v = yOf(correct.content)
          if (Number.isFinite(f0)) expect(v !== null && close(v, f0), `${id} ${correct.content}`).toBe(true)
          else expect(v, `${id} ${correct.content}`).toBeNull()
          for (const w of wrongs) {
            const u = yOf(w.content)
            expect(v === null ? u !== null : u === null || !close(u, v), `${id} ${w.content}`).toBe(true)
          }
        } else if (step.id === 'annaeherung') {
          // Seite = Vorzeichen von f − Asymptote für große x, rechts und links
          const asyStep = t.steps.find((s) => s.id === 'asymptote')!
          const asy = parse(asyStep.choices.find((c) => c.correct)!.content.replace(/^\$y = |\$$/g, ''))
          const [right, left] = sidesOfText(correct.content)
          for (const X of BIG) {
            expect(Math.sign(at(f, X) - at(asy, X)), `${id} rechts`).toBe(right)
            expect(Math.sign(at(f, -X) - at(asy, -X)), `${id} links`).toBe(left)
          }
          for (const w of wrongs) expect(sidesOfText(w.content), `${id} ${w.content}`).not.toEqual([right, left])
          // die Erklärung nennt den Rest bzw. f mit dem richtigen Vorzeichen für große x
          const approx = step.explanation.detailed.match(/\\approx (.*?)\$/)![1].split(' = ').at(-1)!
          expect(Math.sign(at(parse(approx), 1000)), `${id} ${approx}`).toBe(right)
          expect(Math.sign(at(parse(approx), -1000)), `${id} ${approx}`).toBe(left)
        } else if (step.id === 'skizze') {
          checkSketchStep(f, step, id, n % 4 === 0)
        } else if (step.id === 'vorzeichen') {
          // Schema: Stellen wie gerechnet, Vorzeichen in jedem Stück wie die angezeigte Funktion; jedes falsche Schema weicht ab
          const ok = parseScheme(correct.content)
          expect(ok.points, id).toEqual(numericPoints(f))
          expect(ok.signs, id).toEqual(piecesOf(ok.points).map((x) => signAt(f, x)))
          for (const w of wrongs) {
            const e = parseScheme(w.content)
            const same = JSON.stringify(e.points) === JSON.stringify(ok.points) && e.signs.every((v, k) => v === signAt(f, piecesOf(e.points)[k]))
            expect(same, `${id} ${w.errorRuleId}`).toBe(false)
          }
          // Faktoren in Zeilen: gleiche f-Zeile, ihr Produkt ergibt f; Leitterm und Kontrolle links mit dem richtigen Vorzeichen
          const table = parseScheme(step.explanation.detailed.split('\n')[1])
          expect(table.points, id).toEqual(ok.points)
          expect(table.signs, id).toEqual(ok.signs)
          for (let k = 0; k < ok.signs.length; k++) {
            const product = table.rows.reduce((acc, r) => acc * (r.cells[2 * k] === '\\oplus' ? 1 : -1), 1)
            expect(product, `${id} Stück ${k}`).toBe(ok.signs[k])
          }
          // jede Zeile passt zu ihrem Faktor (Vorzeichen je Stück, 0 genau an seiner Nullstelle), und Zähler durch Nenner ist f mal
          // eine positive Zahl
          const pieces = piecesOf(ok.points)
          for (const row of table.rows) {
            const e = parse(row.label)
            pieces.forEach((x, k) => expect(row.cells[2 * k], `${id} ${row.label}`).toBe(at(e, x) > 0 ? '\\oplus' : '\\ominus'))
            ok.points.forEach((p, k) => expect(row.cells[2 * k + 1], `${id} ${row.label}`).toBe(Math.abs(at(e, p.at)) < 1e-12 ? '0' : ''))
          }
          const numBlock = table.blocks === 3 ? 1 : -1
          const ratio = (x: number) => {
            const value = (b: number) => table.rows.filter((r) => r.block === b).reduce((acc, r) => acc * at(parse(r.label), x), 1)
            return value(numBlock) / value(table.blocks - 1) / at(f, x)
          }
          const r0 = ratio(SAMPLES[0])
          expect(r0, id).toBeGreaterThan(0)
          for (const x of SAMPLES) if (Number.isFinite(at(f, x)) && at(f, x) !== 0) expect(close(ratio(x), r0), `${id} bei ${x}`).toBe(true)
          // Gang nach links: an jeder Stelle VZW wie an f, Vorzeichen links der Stelle wie f
          const walk = [...step.explanation.detailed.matchAll(/bei \$x = (-?\d+)\$ \((.*?)\): (VZW|kein VZW), \$(\\oplus|\\ominus)\$/g)]
          expect(walk.map((m) => Number(m[1])), id).toEqual(ok.points.map((p) => p.at).reverse())
          for (const m of walk) {
            const k = ok.points.findIndex((p) => p.at === Number(m[1]))
            expect(m[3] === 'VZW', `${id} bei ${m[1]}`).toBe(signAt(f, pieces[k]) !== signAt(f, pieces[k + 1]))
            expect(m[4], `${id} bei ${m[1]}`).toBe(signAt(f, pieces[k]) > 0 ? '\\oplus' : '\\ominus')
          }
          // unter „Bisher“ das Schema mit VZW bzw. kein VZW wie an f
          const shown = parseScheme([step.established ?? []].flat()[0])
          expect(shown.points, id).toEqual(ok.points)
          expect(shown.signs, id).toEqual(ok.signs)
          expect(shown.vzw, id).toEqual(ok.points.map((_, k) => signAt(f, pieces[k]) !== signAt(f, pieces[k + 1])))
          const lead = step.explanation.detailed.match(/f\(x\) \\approx (.*?)\$, (positiv|negativ)/)!
          const big = lead[1].split(' = ').at(-1)!
          expect(Math.sign(at(parse(big), 1000)), `${id} ${big}`).toBe(signAt(f, 1000))
          expect(lead[2], id).toBe(signAt(f, 1000) > 0 ? 'positiv' : 'negativ')
          const left = step.explanation.detailed.match(/x \\to -\\infty\$ ist \$(.*?)\$ (positiv|negativ)/)!
          expect(left[2], id).toBe(signAt(f, -1000) > 0 ? 'positiv' : 'negativ')
          expect(Math.sign(at(parse(left[1]), -1000)), id).toBe(signAt(f, -1000))
        }
      }
    }
  })

  it.each(setsAt(level).filter((qs) => qs.includes('asymptoten')).map((qs) => [qs.join('+'), qs] as const))('%s: der Rest kommt immer mit dem Rechenweg der Polynomdivision', (_name, qs) => {
    for (const t of tasksOf(level, qs)) {
      const asy = asymptoteOf(t.fn)!
      if (asy.kind === 'null') continue
      // eigener Schritt oder in der Erklärung der Asymptote (schräg) bzw. der Annäherung (waagrecht), vor dem ersten Rest
      const div = t.steps.find((s) => s.id === 'division')
      const where = t.steps.find((s) => s.id === (asy.kind === 'schraeg' ? 'asymptote' : 'annaeherung'))!
      expect(div !== undefined || where.explanation.detailed.includes('Polynomdivision $('), `${t.functionLatex} (${t.ref.seed})`).toBe(true)
    }
  })

  it.each(setsAt(level).map((qs) => [qs.join('+'), qs] as const))('%s: Texte und Formeln lassen sich setzen', (_name, qs) => {
    for (const t of tasksOf(level, qs, 60)) {
      expect(latexProblem(t.functionLatex, { checkUgly: false }), t.functionLatex).toBeNull()
      for (const step of t.steps) {
        for (const text of [step.question, step.hint, step.explanation.detailed, step.explanation.short, ...step.choices.map((c) => c.content)]) {
          for (const seg of parseRichText(text).flat()) if (seg.kind === 'math') expect(latexProblem(seg.latex, { checkUgly: false }), text).toBeNull()
        }
      }
      for (const line of [t.resultLatex!, ...t.steps.flatMap((step) => [step.established ?? []].flat())]) expect(latexProblem(line, { checkUgly: false }), line).toBeNull()
    }
  })

  it.each(setsAt(level).map((qs) => [qs.join('+'), qs] as const))('%s: Abwechslung (100 Formen unter 200, keine über 3 %%)', (_name, qs) => {
    const stats = varietyStats(tasksOf(level, qs).map((t) => t.form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})

describe('Funktion untersuchen: typische Fehler und Karten', () => {
  it('Katalogbeispiele und Texte lassen sich setzen', () => {
    for (const rule of CURVE_ERROR_RULES) {
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
      for (const text of [rule.name, rule.why.detailed, rule.why.short]) {
        expect(text, rule.id).not.toMatch(/[\u0000-\u001f]/)
        for (const seg of parseRichText(text).flat()) if (seg.kind === 'math') expect(latexProblem(seg.latex, { checkUgly: false }), rule.id).toBeNull()
      }
    }
  })

  it('jeder Fehler kommt in den Aufgaben vor und steht auf genau einer Karte', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const qs of setsAt(level)) for (const t of tasksOf(level, qs, 120)) for (const s of t.steps) for (const c of s.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
    for (const rule of CURVE_ERROR_RULES) {
      // Fehler der Tangenten (Schritt 7a) prüft tangentTasks.test.ts, die der Kurvendiskussion (8a-1) discTasks.test.ts
      if (!rule.id.startsWith('unt-tan-') && !rule.id.startsWith('unt-disk-')) expect(seen.has(rule.id), rule.id).toBe(true)
      const cards = CURVE_CARD_LIST.filter((c) => c.errors.includes(rule.id))
      expect(cards.map((c) => c.id), rule.id).toEqual([rule.card])
    }
    for (const card of CURVE_CARD_LIST) for (const id of card.errors) expect(CURVE_ERROR_RULES.some((r) => r.id === id), id).toBe(true)
  })

  it('jede Karte der Schritte gibt es, und die Beispiele zeigen ihre Karte', () => {
    const ids = new Set(CURVE_CARD_LIST.map((c) => c.id))
    for (const level of LEVELS) for (const qs of setsAt(level)) for (const t of tasksOf(level, qs, 30)) for (const id of t.cards) expect(ids.has(id), id).toBe(true)
    for (const card of CURVE_CARD_LIST) {
      for (const e of card.examples) {
        // Beispiele der Tangenten-Karten (Schritt 7a) prüft tangentTasks.test.ts, die der Kurvendiskussion (8a-1) discTasks.test.ts
        if ('tan' in e || 'disk' in e) continue
        if (!('unt' in e)) throw new Error('kein Beispiel der Engine')
        const t = buildCurveTask({ level: e.unt.level, seed: blockSeed(e.unt.questions[0], e.unt.seed) }, e.unt.questions)
        expect(t.cards, `${card.id} ${t.functionLatex}`).toContain(card.id)
      }
    }
  })

  it('Lücken und Nullstellen der Engine an Beispielen', () => {
    const an = analyze({ num: { c: 1, lins: [{ root: 1, mult: 2 }, { root: -2, mult: 1 }] }, den: { c: 1, lins: [{ root: 1, mult: 1 }, { root: 3, mult: 2 }] } })
    expect(an.gaps).toEqual([
      { at: 1, kind: 'hebbar', order: 0, numMult: 2, denMult: 1 },
      { at: 3, kind: 'pol', order: 2, numMult: 0, denMult: 2 },
    ])
    expect(an.zeros).toEqual([{ at: -2, order: 1 }])
  })
})
