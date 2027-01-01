import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import type { Explanation } from '../explain/texts.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, ONE, ZERO, isZero, rat, ratAbs, ratEq, ratNeg, ratSign, ratToNumber } from '../rational.ts'
import { type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import {
  type AngleSweep,
  type AusnahmeKind,
  type Lin,
  type Scene,
  type Slip,
  type Solved,
  type System,
  type SystemRow,
  bodyFigure,
  detOf,
  detTerms,
  drawScene,
  entriesOf,
  exceptionFigure,
  forceAt,
  isConst,
  lin,
  linAt,
  linIsZero,
  linScale,
  loadForce,
  loadUnit,
  rotDir,
  sceneFigure,
  solveScene,
} from './ausnahmeScene.ts'
import { mechErrorRule } from './errorRules.ts'
import { type MechAnswer, type MechAnswerWrong, UNIT_DEG, freeWrongs } from './free.ts'
import { fracTex } from './letters.ts'
import { type Pt, dec, roundTo } from './planar.ts'
import type { PlanarFigure } from './planarFigure.ts'

// „Ausnahmewinkel“ (M11 Schritt 3c-3), Baustein der Tätigkeit „Lagerkräfte“, nur Stufe 5, immer allein, nur im Lehrbuch: Bei welchem
// Winkel φ₀ der Stütze ist die Determinante des Gleichungssystems null? Tragwerk, Rechnung und Bilder aus ausnahmeScene.ts. Schritte:
// (bei zwei Teilen) womit anfangen, Koeffizientenmatrix K, det K, φ₀, was das im Bild heißt, F_B als Term von φ, F_B dicht neben φ₀.

export const AUSNAHME_BLOCK = 'ausnahmewinkel'
export const isAusnahmeRef = (ref: TaskRef) => seedBlock(ref.seed)?.block === AUSNAHME_BLOCK

const T = String.raw
const R = {
  koerper: 'tm-ausnahme-koerper',
  hebel: 'tm-ausnahme-hebel',
  vorzeichen: 'tm-ausnahme-vorzeichen',
  anteile: 'tm-ausnahme-anteile',
  vergessen: 'tm-ausnahme-vergessen',
  det: 'tm-ausnahme-det',
  produkt: 'tm-ausnahme-produkt',
  laenge: 'tm-ausnahme-laenge',
  kehrwert: 'tm-ausnahme-kehrwert',
  tan: 'tm-ausnahme-tan',
  einzeln: 'tm-ausnahme-einzeln',
  bogenmass: 'tm-ausnahme-bogenmass',
  nullstelle: 'tm-ausnahme-nullstelle',
  linie: 'tm-ausnahme-linie',
  last: 'tm-ausnahme-last',
  null: 'tm-ausnahme-null',
  nenner: 'tm-ausnahme-nenner',
  rechts: 'tm-ausnahme-rechts',
} as const
export const AUSNAHME_R = R
export const AUSNAHME_RULES: readonly string[] = Object.values(R)
const SYSTEM = 'tm-gelenk-system'
const CARD = 'tm-ausnahmewinkel'
const CARD_KINEMATISCH = 'tm-kinematisch'
const CARD_MEHRTEILIG = 'tm-mehrteilig'

export type AusnahmeTask = GuidedTaskBase & {
  readonly statics: PlanarFigure
  readonly resultStatics: PlanarFigure
  readonly resultAngle: AngleSweep
  readonly solved: Solved
  // freier Modus: φ₀ und die Stützkraft dicht daneben
  readonly answers: readonly MechAnswer[]
  // Arbeitsauftrag im freien Modus
  readonly freeInstruction: string
  readonly blocks: readonly string[]
  readonly form: string
}

// ---------------------------------------------------------------- Schreibweise

const SIN = '\\sin\\varphi'
const COS = '\\cos\\varphi'
// Betrag eines Faktors mit Hochzahl von a vor einer Funktion bzw. allein
function factor(k: Rational, pow: number, alone: boolean): string {
  const a = pow === 0 ? '' : pow === 1 ? 'a' : `a^{${pow}}`
  const n = ratAbs(k)
  return ratEq(n, ONE) ? a || (alone ? '1' : '') : `${fracTex(n)}${a}`
}
type Part = { readonly neg: boolean; readonly tex: string }
function partsOf(l: Lin, pow: number): Part[] {
  const out: Part[] = []
  if (!isZero(l.k)) out.push({ neg: ratSign(l.k) < 0, tex: factor(l.k, pow, true) })
  for (const [k, fn] of [[l.s, SIN], [l.c, COS]] as const) {
    if (isZero(k)) continue
    const f = factor(k, pow, false)
    out.push({ neg: ratSign(k) < 0, tex: f ? `${f}\\,${fn}` : fn })
  }
  // erst das positive Glied
  return [...out].sort((a, b) => Number(a.neg) - Number(b.neg))
}
// Ausdruck mal a^pow, z. B. 3a\,\sin\varphi - 2a\,\cos\varphi
export function linTex(l: Lin, pow = 0): string {
  const parts = partsOf(l, pow)
  if (parts.length === 0) return '0'
  return parts.map((p, i) => `${i === 0 ? (p.neg ? '-' : '') : p.neg ? ' - ' : ' + '}${p.tex}`).join('')
}
const rowPow = (r: SystemRow) => (r.eq === 'm' ? 1 : 0)
export const matrixTex = (rows: readonly SystemRow[], m: readonly (readonly Lin[])[]) => T`\begin{pmatrix} ${m.map((r, i) => r.map((e) => linTex(e, rowPow(rows[i]))).join(' & ')).join(T` \\ `)} \end{pmatrix}`
// Zahl mal Last mal Hochzahl von a, z. B. -2F, \tfrac32\,q_0\,a
function loadTex(k: Rational, unit: string, pow = 0): string {
  if (isZero(k)) return '0'
  const n = ratAbs(k)
  const len = (p: number) => (p === 0 ? '' : p === 1 ? '\\,a' : `\\,a^{${p}}`)
  const u = unit === 'F' ? `F${len(pow)}` : `q_0${len(pow + 1)}`
  return `${ratSign(k) < 0 ? '-' : ''}${ratEq(n, ONE) ? '' : `${fracTex(n)}${unit === 'F' ? '' : '\\,'}`}${u}`
}
const rowName = (r: SystemRow) => (r.eq === 'm' ? T`\sum M^{(${r.name})}` : r.eq === 'x' ? T`\sum F_x` : T`\sum F_y`)

// Gleichung einer Zeile, z. B. F_{Ax} + \cos\varphi\,F_B = 0
function rowEq(sys: System, i: number, unit: string): string {
  const pow = rowPow(sys.rows[i])
  let out = ''
  sys.cols.forEach((c, j) => {
    const e = sys.entries[i][j]
    if (linIsZero(e)) return
    const parts = partsOf(e, pow)
    if (parts.length > 1) {
      out += `${out ? ' + ' : ''}(${linTex(e, pow)})\\,${c.name}`
      return
    }
    const one = isConst(e) && pow === 0 && ratEq(ratAbs(e.k), ONE)
    out += `${out ? (parts[0].neg ? ' - ' : ' + ') : parts[0].neg ? '-' : ''}${one ? '' : `${parts[0].tex}\\,`}${c.name}`
  })
  return `${out || '0'} = ${loadTex(sys.rhs[i], unit, pow)}`
}

// Kraft als Term von φ: \frac{3F}{2\sin\varphi - \cos\varphi}
const forceTex = (num: Rational, den: Lin, unit: string) => T`\frac{${loadTex(num, unit)}}{${linTex(den)}}`
const degTex = (v: number, digits = 1) => `${dec(v, digits)}^\\circ`

// ---------------------------------------------------------------- Antworten

type Cand = { readonly content: string; readonly rule: string; readonly why?: Explanation }
function options(rng: Rng, right: string, cands: readonly Cand[]): Choice[] {
  const seen = new Set([right])
  const wrongs: Cand[] = []
  for (const c of cands) {
    if (seen.has(c.content) || wrongs.length >= 3) continue
    seen.add(c.content)
    wrongs.push(c)
  }
  return rng.shuffle([
    { id: 'richtig', content: right, correct: true },
    ...wrongs.map((w, i): Choice => ({ id: `falsch-${i}`, content: w.content, correct: false, errorRuleId: w.rule, whyWrong: w.why ?? mechErrorRule(w.rule).why })),
  ])
}

type Ctx = {
  readonly rng: Rng
  readonly v: Solved
  // Name der drehbaren Stütze und ihrer Kraft
  readonly n: string
  readonly F: string
  readonly unit: string
}
const sideWord = (s: Scene, part: number) => ((part === 0) !== s.mirrored ? 'linke' : 'rechte')
const fixName = (s: Scene, kind: 'fest' | 'los') => s.fixedNames[s.fixed.findIndex((f) => (kind === 'fest' ? f.kind === 'fest' : f.kind !== 'fest'))]

// ---------------------------------------------------------------- Schritt: womit anfangen (zwei Teile)

function startStep(c: Ctx): GuidedStep {
  const { scene: s, sys } = c.v
  const rot = sideWord(s, s.rot.part)
  const other = sideWord(s, 1 - s.rot.part)
  if (s.kind === 'haengt') {
    return {
      id: 'start',
      title: 'Am richtigen Teil anfangen',
      question: `Gesucht ist ein Gleichungssystem mit $${c.F}$, das so klein wie möglich ist. An welchem Körper reichen die drei Gleichungen?`,
      choices: options(c.rng, `am ${rot}n Teil allein`, [
        { content: `am ${other}n Teil allein`, rule: R.koerper },
        { content: 'am ganzen Tragwerk', rule: R.koerper },
        { content: 'an keinem, es braucht immer die sechs Gleichungen beider Teile', rule: R.koerper },
      ]),
      hint: 'Zähl an jedem Körper die Unbekannten: Lagerkräfte und, wenn du im Gelenk trennst, zwei Gelenkkräfte.',
      explanation: {
        detailed: T`Am ${rot}n Teil wirken nur $F_{Gx}$, $F_{Gy}$ und $${c.F}$: drei Unbekannte, drei Gleichungen. Das ${other} Teil hält schon für sich allein und spielt für den Ausnahmewinkel keine Rolle.`,
        short: `Am ${rot}n Teil stehen genau drei Unbekannte.`,
      },
      established: T`F_{Gx},\ F_{Gy},\ ${c.F}\ \text{am ${rot}n Teil}`,
      cards: [CARD_MEHRTEILIG, CARD],
    }
  }
  const A = fixName(s, 'fest')
  const C = fixName(s, 'los')
  const eq = (r: string, where: string) => T`$${r} = 0$ ${where}`
  const names = sys.cols.map((x) => `$${x.name}$`).join(' und ')
  // eigener Text: Der allgemeine spricht vom „anderen Festlager“, hier gibt es nur eines
  const why: Explanation = {
    detailed: T`In mindestens einer dieser Gleichungen steht noch eine Kraft vom Festlager, also eine weitere Unbekannte. Geh beide einzeln durch: Welche unbekannten Kräfte haben um den gewählten Punkt einen Hebelarm bzw. wirken in der gewählten Richtung? Übrig bleiben dürfen **nur** ${names}.`,
    short: `Nur Gleichungen, in denen allein ${names} unbekannt sind.`,
  }
  return {
    id: 'start',
    title: 'Zwei Gleichungen wählen',
    question: `In welchen zwei Gleichungen stehen nur ${names}?`,
    choices: options(c.rng, `${eq(T`\sum M^{(${A})}`, 'am ganzen Tragwerk')} und ${eq(T`\sum M^{(G)}`, `am ${rot}n Teil`)}`, [
      { content: `${eq(T`\sum M^{(${A})}`, 'am ganzen Tragwerk')} und ${eq(T`\sum M^{(G)}`, `am ${other}n Teil`)}`, rule: SYSTEM, why },
      { content: `${eq(T`\sum M^{(${A})}`, 'am ganzen Tragwerk')} und ${eq(T`\sum M^{(${C})}`, 'am ganzen Tragwerk')}`, rule: SYSTEM, why },
      { content: `${eq(T`\sum F_x`, 'am ganzen Tragwerk')} und ${eq(T`\sum F_y`, 'am ganzen Tragwerk')}`, rule: SYSTEM, why },
    ]),
    hint: 'Nimm Momentenpunkte, durch die die übrigen Unbekannten gehen: das Festlager und das Gelenk.',
    explanation: {
      detailed: T`Um $${A}$ haben $F_{${A}x}$ und $F_{${A}y}$ keinen Hebelarm, um $G$ haben die Gelenkkräfte keinen. Am ${rot}n Teil greifen sonst nur ${names} an. So bleiben zwei Gleichungen mit zwei Unbekannten.`,
      short: `Um $${A}$ am Ganzen, um $G$ am ${rot}n Teil.`,
    },
    established: T`\sum M^{(${A})} = 0\ \text{am Ganzen},\quad \sum M^{(G)} = 0\ \text{am ${rot}n Teil}`,
    cards: [CARD_MEHRTEILIG, CARD],
  }
}

// ---------------------------------------------------------------- Schritt: Koeffizientenmatrix

const SLIPS: readonly (readonly [Slip, string])[] = [
  ['hebel', R.hebel],
  ['vorzeichen', R.vorzeichen],
  ['anteile', R.anteile],
  ['vergessen', R.vergessen],
]
const proportional = (a: readonly (readonly Lin[])[], b: readonly (readonly Lin[])[]) =>
  a.every((r, i) => {
    const same = (k: Rational) => r.every((e, j) => linIsZero(linDiff(linScale(e, k), b[i][j])))
    return same(ONE) || same(rat(-1))
  })
const linDiff = (a: Lin, b: Lin): Lin => lin(subR(a.k, b.k), subR(a.s, b.s), subR(a.c, b.c))
const subR = (a: Rational, b: Rational) => rat(a.n * b.d - b.n * a.d, a.d * b.d)

function matrixStep(c: Ctx): GuidedStep {
  const { scene: s, sys } = c.v
  const xs = sys.cols.map((x) => x.name)
  const right = matrixTex(sys.rows, sys.entries)
  const cands: Cand[] = []
  for (const [slip, rule] of SLIPS) {
    const m = entriesOf(sys.rows, sys.cols, slip)
    if (!proportional(m, sys.entries)) cands.push({ content: `$K = ${matrixTex(sys.rows, m)}$`, rule })
  }
  const where = s.kind === 'haengt' ? `am ${sideWord(s, s.rot.part)}n Teil` : s.kind === 'gekoppelt' ? 'aus den beiden Momentengleichungen' : 'am ganzen Tragwerk'
  const share = s.rot.kind === 'pendel' ? T`waagrecht $\cos\varphi$, senkrecht $\sin\varphi$` : T`waagrecht $\sin\varphi$, senkrecht $\cos\varphi$`
  return {
    id: 'matrix',
    title: 'Gleichungen als Matrix',
    question: T`Schreib das Gleichgewicht ${where} als $K\,\vec x = \vec b$ mit $\vec x = (${xs.join(T`,\ `)})$. Die Zeilen sind $${sys.rows.map(rowName).join(T`$, $`)}$, gegen den Uhrzeigersinn positiv. Welche Matrix $K$ stimmt?`,
    choices: options(c.rng, `$K = ${right}$`, cands),
    hint: T`Zerleg $${c.F}$ in zwei Anteile: ${share}. Jeder Anteil hat im Moment seinen eigenen Hebelarm.`,
    explanation: {
      detailed: [
        T`Jede Spalte gehört zu einer Unbekannten, jede Zeile zu einer Gleichung. Anteile von $${c.F}$: ${share}.`,
        ...sys.rows.map((r, i) => T`$${rowName(r)} = 0$${r.body === 'ganz' || s.kind === 'haengt' ? '' : ` (${sideWord(s, r.body)}s Teil)`}: $${rowEq(sys, i, c.unit)}$.`),
        T`Die Last steht rechts in $\vec b$. Sie ändert $K$ nicht.`,
      ].join('\n\n'),
      short: T`Spalte von $${c.F}$: Anteile mit $\sin\varphi$ und $\cos\varphi$, im Moment mal Hebelarm.`,
    },
    established: `K = ${right}`,
    cards: [CARD],
    statics: bodyFigure(s, c.v.shown),
  }
}

// ---------------------------------------------------------------- Schritt: Determinante

const swapped = (l: Lin): Lin => lin(l.k, l.c, l.s)
const flipped = (l: Lin): Lin => (isZero(l.s) || isZero(l.c) ? linScale(l, rat(-1)) : lin(l.k, l.s, ratNeg(l.c)))

// bei φ₀ = 45° (Sinus und Kosinus mit gleich großer Zahl) ergibt Vertauschen genau das Negative: Das ist ein Vorzeichenfehler, kein
// eigener Wert für „Sinus und Kosinus vertauscht“
const swapIsNegative = (l: Lin) => isZero(l.k) && ratEq(l.s, ratNeg(l.c))

function detStep(c: Ctx): GuidedStep {
  const { sys } = c.v
  const d = sys.det
  const two = !isZero(d.s) && !isZero(d.c)
  const ans = (l: Lin, pow = sys.pow) => T`$\det K = ${linTex(l, pow)}$`
  const plus = detOf(sys.entries, true)
  const cands: Cand[] = [
    { content: ans(flipped(d)), rule: R.det },
    ...(two ? [{ content: ans(c.rng.chance(0.5) ? lin(ZERO, d.s, ZERO) : lin(ZERO, ZERO, d.c)), rule: R.produkt }] : []),
    ...(swapIsNegative(d) ? [] : [{ content: ans(swapped(d)), rule: R.anteile }]),
    { content: ans(d, 0), rule: R.laenge },
    ...(linIsZero(plus) ? [] : [{ content: ans(plus), rule: R.det }]),
  ]
  // die ersten beiden fast immer, die übrigen der Reihe nach gemischt
  const [first, ...rest] = cands
  const terms = detTerms(sys.entries)
  const termTex = (t: (typeof terms)[number], i: number) => {
    const fs = t.factors.map((f, r) => {
      const tex = linTex(f, rowPow(sys.rows[r]))
      return partsOf(f, 0).length > 1 || tex.startsWith('-') ? `(${tex})` : tex
    })
    return `${t.sign < 0 ? (i === 0 ? '-' : ' - ') : i === 0 ? '' : ' + '}${fs.join(T` \cdot `)}`
  }
  return {
    id: 'det',
    title: 'Determinante',
    question: T`Rechne $\det K$ aus.`,
    choices: options(c.rng, ans(d), [first, ...c.rng.shuffle(rest)]),
    hint: sys.rows.length === 2 ? 'Hauptdiagonale minus Nebendiagonale.' : 'Viele Einträge sind null: Nur wenige der sechs Produkte von Sarrus bleiben übrig. Oder entwickle nach einer Spalte mit vielen Nullen.',
    explanation: {
      detailed: T`${sys.rows.length === 2 ? 'Hauptdiagonale minus Nebendiagonale' : terms.length === 1 ? 'Nur ein Produkt ist nicht null' : 'Nur diese Produkte sind nicht null'}:

$\det K = ${terms.map(termTex).join('')}$

Zusammengefasst: $\det K = ${linTex(d, sys.pow)}$.`,
      short: T`$\det K$ hängt nur von $\varphi$ ab, nicht von der Last.`,
    },
    established: T`\det K = ${linTex(d, sys.pow)}`,
    cards: [CARD],
  }
}

// ---------------------------------------------------------------- Schritt: Winkel

const at0 = (tex: string) => tex.replaceAll('\\varphi', '\\varphi_0')
const toDeg = (rad: number) => (rad * 180) / Math.PI
export function angleText(v: Solved): string {
  const { tan, deg } = v.angle
  return tan === null ? T`\varphi_0 = 90^\circ` : ratEq(tan, ONE) ? T`\varphi_0 = \arctan 1 = 45^\circ` : T`\varphi_0 = \arctan ${fracTex(tan)} \approx ${degTex(deg)}`
}

function angleStep(c: Ctx): GuidedStep {
  const { tan, deg } = c.v.angle
  const d = c.v.sys.det
  let right: string
  let cands: Cand[]
  let detailed: string
  if (tan === null) {
    right = T`$\cos\varphi_0 = 0,\ \varphi_0 = 90^\circ$`
    cands = [
      { content: T`$\cos\varphi_0 = 0,\ \varphi_0 = 0^\circ$`, rule: R.nullstelle },
      { content: T`$\cos\varphi_0 = 0,\ \varphi_0 \approx ${degTex(Math.PI / 2)}$`, rule: R.bogenmass },
      { content: 'bei keinem Winkel, die Zahl vor dem Kosinus ist nicht null', rule: R.nullstelle },
    ]
    detailed = T`In $\det K$ steht nur der Kosinus. Er ist zwischen $0^\circ$ und $90^\circ$ nur bei $90^\circ$ null: Dann steht die Stütze senkrecht.`
  } else {
    const t = ratToNumber(tan)
    const one = ratEq(tan, ONE)
    const line = (fn: string, value: string, x: number, exact = false) => T`$${'\\'}${fn}\varphi_0 = ${value},\ \varphi_0 ${exact ? '=' : T`\approx`} ${exact ? `${dec(x, 0)}^\\circ` : degTex(x)}$`
    const inv = rat(tan.d, tan.n)
    right = line('tan', fracTex(tan), deg, one)
    const byTan: Cand[] = t > 1 ? [] : one ? [{ content: line('sin', '1', 90, true), rule: R.tan }, { content: line('cos', '1', 0, true), rule: R.tan }] : [{ content: line('sin', fracTex(tan), toDeg(Math.asin(t))), rule: R.tan }]
    cands = [
      { content: line('tan', fracTex(inv), 90 - deg, one), rule: R.kehrwert },
      ...byTan,
      { content: line('tan', fracTex(tan), Math.atan(t)), rule: R.bogenmass },
      ...c.rng.shuffle([
        { content: line('sin', '0', 0, true), rule: R.einzeln },
        { content: line('cos', '0', 90, true), rule: R.einzeln },
      ]),
    ]
    const s = ratAbs(d.s)
    const k = ratAbs(d.c)
    detailed = T`$\det K = 0$ heißt $${at0(linTex(lin(ZERO, s, ZERO), c.v.sys.pow))} = ${at0(linTex(lin(ZERO, ZERO, k), c.v.sys.pow))}$. Die Länge kürzt sich. Teil durch $\cos\varphi_0$: $\tan\varphi_0 = ${fracTex(tan)}$, also $${angleText(c.v)}$.`
  }
  return {
    id: 'winkel',
    title: 'Ausnahmewinkel',
    question: T`Bei welchem Winkel $\varphi_0$ zwischen $0^\circ$ und $90^\circ$ ist $\det K = 0$?`,
    choices: options(c.rng, right, cands),
    hint: tan === null ? T`Wann ist $\cos\varphi$ null?` : T`Bring ein Glied auf die andere Seite und teil durch $\cos\varphi_0$: Sinus durch Kosinus ist Tangens.`,
    explanation: { detailed, short: tan === null ? T`$\cos 90^\circ = 0$.` : T`$\tan\varphi_0 = ${fracTex(tan)}$.` },
    established: angleText(c.v),
    cards: [CARD],
  }
}

// ---------------------------------------------------------------- Schritt: Was heißt das im Bild?

// Abstand eines Punkts von der Wirkungslinie der Stütze bei φ₀
const offLine = (v: Solved, p: Pt) => {
  const d = rotDir(v.scene.rot, v.angle.deg)
  return Math.abs((p.x - v.scene.rot.at.x) * d.y - (p.y - v.scene.rot.at.y) * d.x)
}
const line = (F: string) => `Die Wirkungslinie von $${F}$`

function meaning(c: Ctx): { readonly right: string; readonly detailed: string; readonly hint: string; readonly wrongs: Cand[] } {
  const { scene: s, mech, sys } = c.v
  const other = (names: string[]) => names.join(', ').replace(/, ([^,]*)$/, ' und $1')
  const loadAt = loadForce(s.load).at
  const last: Cand[] = offLine(c.v, loadAt) > 0.1 ? [{ content: `${line(c.F)} geht ${s.load.kind === 'line' ? 'durch die Mitte der Streckenlast' : 'durch den Angriffspunkt der Last'}.`, rule: R.last }] : []
  const nil: Cand = { content: `$${c.F}$ wird null, ${s.rot.kind === 'pendel' ? 'die Stütze' : 'das Loslager'} trägt nichts mehr.`, rule: R.null }
  if (s.kind === 'fest') {
    const A = fixName(s, 'fest')
    return {
      right: `${line(c.F)} geht durch das Festlager $${A}$.`,
      detailed: `Dann haben alle drei Lagerkräfte um $${A}$ keinen Hebelarm. Eine Last, die um $${A}$ dreht, hält niemand auf: Das Tragwerk dreht sich um $${A}$.`,
      hint: 'Verlängere die Wirkungslinien der Lagerkräfte. Um welchen Punkt hat keine von ihnen einen Hebelarm?',
      wrongs: [...last, { content: `${line(c.F)} steht senkrecht auf der Strecke von $${A}$ nach $${c.n}$.`, rule: R.linie }, nil],
    }
  }
  if (s.kind === 'haengt') {
    const part = sideWord(s, s.rot.part)
    const first = s.fixedNames[0]
    const why: Explanation = {
      detailed: `Das ${sideWord(s, 1 - s.rot.part)} Teil hält schon für sich allein, beweglich wird nur das ${part} Teil. Schau also nur auf die Kräfte am ${part}n Teil: Um welchen Punkt könnte es sich drehen, und wann bremst $${c.F}$ diese Drehung nicht?`,
      short: `Nur das ${part} Teil zählt: Wann bremst $${c.F}$ seine Drehung nicht?`,
    }
    return {
      right: `${line(c.F)} geht durch das Gelenk $G$.`,
      detailed: `Dann hat am ${part}n Teil keine Kraft einen Hebelarm um $G$: Das ${part} Teil dreht sich um $G$, das andere bleibt stehen.`,
      hint: `Das ${sideWord(s, 1 - s.rot.part)} Teil hält für sich allein. Um welchen Punkt könnte sich das ${part} Teil drehen, und wann hat $${c.F}$ dort keinen Hebelarm?`,
      wrongs: [...last, ...(offLine(c.v, s.fixed[0].at) > 0.1 ? [{ content: `${line(c.F)} geht durch das Lager $${first}$.`, rule: R.linie, why }] : []), nil, { content: `${line(c.F)} steht senkrecht auf der Strecke von $G$ nach $${c.n}$.`, rule: R.linie, why }],
    }
  }
  if (s.kind === 'drei') {
    const fs = sys.cols.map((x) => `$${x.name}$`)
    const parallel = 'Alle drei Lagerkräfte sind parallel.'
    const point = `Die Wirkungslinien von ${other(fs)} treffen sich in einem Punkt.`
    const hint = 'Verlängere die Wirkungslinien der Lagerkräfte. Gibt es einen Punkt, um den keine von ihnen einen Hebelarm hat, oder zeigen alle in dieselbe Richtung?'
    return mech.pole
      ? {
          right: point,
          hint,
          detailed: 'Um diesen Punkt hat keine Lagerkraft einen Hebelarm. Eine Last, die um ihn dreht, hält niemand auf: Das Tragwerk dreht sich um diesen Punkt.',
          wrongs: [{ content: parallel, rule: R.linie }, ...last, nil],
        }
      : {
          right: parallel,
          hint,
          detailed: 'Dann hält keine Lagerkraft waagrecht dagegen: Das Tragwerk verschiebt sich zur Seite, obwohl es drei Lagerkräfte hat.',
          wrongs: [{ content: point, rule: R.linie }, ...last, nil],
        }
  }
  const A = fixName(s, 'fest')
  const C = fixName(s, 'los')
  const why: Explanation = {
    detailed: 'Hier bewegen sich beide Teile **zusammen**, und jedes dreht sich um einen eigenen Punkt. Im Gelenk $G$ müssen sich beide in dieselbe Richtung bewegen, sonst klemmt es. Such die beiden Drehpunkte und überleg, wie sie dafür zu $G$ liegen müssen.',
    short: 'Jedes Teil hat seinen Drehpunkt, im Gelenk müssen beide Drehungen zusammenpassen.',
  }
  return {
    hint: `Jedes Teil hat einen eigenen Drehpunkt: das eine das Festlager, das andere den Punkt, um den $F_${C}$ und $${c.F}$ keinen Hebelarm haben. Wie müssen sie zu $G$ liegen, damit sich beide Teile dort gleich bewegen?`,
    right: `$${A}$, $G$ und der Schnittpunkt der Wirkungslinien von $F_${C}$ und $${c.F}$ liegen auf einer Geraden.`,
    detailed: `Das ${sideWord(s, s.rot.part)} Teil kann sich nur um den Schnittpunkt der Wirkungslinien von $F_${C}$ und $${c.F}$ drehen, das andere nur um $${A}$. Liegt $G$ auf der Geraden durch beide Punkte, passen die zwei Drehungen im Gelenk zusammen, und beide Teile bewegen sich.`,
    wrongs: [
      ...(offLine(c.v, s.hinge!) > 0.1 ? [{ content: `${line(c.F)} geht durch das Gelenk $G$.`, rule: R.linie, why }] : []),
      { content: `Die Wirkungslinien von $F_${C}$ und $${c.F}$ sind parallel.`, rule: R.linie, why },
      ...last,
      nil,
    ],
  }
}

function meaningStep(c: Ctx): GuidedStep {
  const m = meaning(c)
  return {
    id: 'bedeutung',
    title: 'Im Bild',
    question: T`Was ist am Tragwerk beim Ausnahmewinkel $\varphi_0$ besonders?`,
    choices: options(c.rng, m.right, m.wrongs),
    hint: m.hint,
    explanation: { detailed: m.detailed, short: 'Die Lagerkräfte können eine Bewegung nicht verhindern.' },
    established: T`\varphi = \varphi_0\colon\ \text{beweglich}`,
    cards: [CARD, CARD_KINEMATISCH],
    statics: { ...sceneFigure(c.v.scene, c.v.angle.deg, '\\varphi_0'), title: 'Tragwerk beim Ausnahmewinkel' },
  }
}

// ---------------------------------------------------------------- Schritte: Stützkraft als Term von φ und dicht neben φ₀

function forceStep(c: Ctx): GuidedStep {
  const { sys, force: t } = c.v
  const name = T`${c.F}(\varphi)`
  const ans = (num: Rational, den: Lin) => `$${name} = ${forceTex(num, den, c.unit)}$`
  const k = ratEq(t.num, ONE) ? c.unit : loadTex(t.num, c.unit)
  const two = !isZero(t.den.s) && !isZero(t.den.c)
  const product = two ? T`$${name} = ${k}\,(${linTex(t.den)})$` : T`$${name} = ${ratSign(t.den.s) < 0 || ratSign(t.den.c) < 0 ? '-' : ''}${k}\,${linTex(linScale(t.den, rat(ratSign(t.den.s) < 0 || ratSign(t.den.c) < 0 ? -1 : 1)))}$`
  const [first, ...rest]: Cand[] = [
    { content: product, rule: R.nenner },
    { content: ans(ratNeg(t.num), t.den), rule: R.rechts },
    ...(swapIsNegative(t.den) ? [] : [{ content: ans(t.num, swapped(t.den)), rule: R.anteile }]),
    ...(two ? [{ content: ans(t.num, flipped(t.den)), rule: R.det }] : []),
  ]
  const i = sys.cols.findIndex((x) => x.rot) + 1
  return {
    id: 'kraft',
    title: 'Stützkraft',
    question: T`Wie groß ist $${c.F}$, abhängig von $\varphi$?`,
    choices: options(c.rng, ans(t.num, t.den), [first, ...c.rng.shuffle(rest)]),
    hint: T`Cramersche Regel: Setz $\vec b$ in die Spalte von $${c.F}$ und teil die neue Determinante durch $\det K$.`,
    explanation: {
      detailed: T`Mit $\vec b$ in Spalte ${i} (Cramersche Regel) steht im Zähler $${loadTex(sys.detRhs, c.unit, sys.pow)}$. Geteilt durch $\det K$ kürzt sich die Länge:

$${name} = ${forceTex(t.num, t.den, c.unit)}$

Im Nenner steht $\det K$: Bei $\varphi_0$ wird er null.`,
      short: T`Zähler: nur die Last. Nenner: $\det K$.`,
    },
    established: `${name} = ${forceTex(t.num, t.den, c.unit)}`,
    cards: [CARD],
  }
}

const inUnit = (v: number, unit: string) => `${dec(v)}\\,${unit}`
// typische falsche Werte der Stützkraft bei einem Winkel
function forceSlips(v: Solved, deg: number): MechAnswerWrong[] {
  const { num, den } = v.force
  const n = ratToNumber(num)
  const list: MechAnswerWrong[] = [
    { rule: R.nenner, value: n * linAt(den, deg) },
    { rule: R.bogenmass, value: n / linAt(den, toDeg(deg)) },
    { rule: R.rechts, value: -n / linAt(den, deg) },
    ...(swapIsNegative(den) ? [] : [{ rule: R.anteile, value: n / linAt(swapped(den), deg) }]),
    ...(!isZero(den.s) && !isZero(den.c) ? [{ rule: R.det, value: n / linAt(flipped(den), deg) }] : []),
  ]
  return list.filter((w) => Number.isFinite(w.value) && Math.abs(w.value) < 1000)
}

function forceAnswer(c: Ctx): MechAnswer {
  const exact = forceAt(c.v.force, c.v.near)
  const base = { name: T`${c.F}(${c.v.near}^\circ)`, unit: c.unit, value: roundTo(exact), exact, decimals: 2 }
  return { ...base, wrongs: freeWrongs(base, forceSlips(c.v, c.v.near)) }
}
function angleAnswer(c: Ctx): MechAnswer {
  const { tan, deg } = c.v.angle
  const base = { name: T`\varphi_0`, unit: UNIT_DEG, value: roundTo(deg, 1), exact: deg, decimals: 1, angle: true as const }
  const list: MechAnswerWrong[] =
    tan === null
      ? [{ rule: R.nullstelle, value: 0 }, { rule: R.bogenmass, value: Math.PI / 2 }]
      : [
          { rule: R.kehrwert, value: 90 - deg },
          { rule: R.bogenmass, value: Math.atan(ratToNumber(tan)) },
          ...(ratToNumber(tan) < 1 ? [{ rule: R.tan, value: toDeg(Math.asin(ratToNumber(tan))) }, { rule: R.tan, value: toDeg(Math.acos(ratToNumber(tan))) }] : []),
          { rule: R.vorzeichen, value: 360 - deg },
          { rule: R.einzeln, value: 0 },
          { rule: R.einzeln, value: 90 },
        ]
  return { ...base, wrongs: freeWrongs(base, list) }
}

// Vergleich weit weg, auf derselben Seite von φ₀ (gleiches Vorzeichen)
export const farOf = (v: Solved) => (v.near < v.angle.deg ? 0 : 90)

function nearStep(c: Ctx, a: MechAnswer): GuidedStep {
  const ans = (v: number) => `$${c.F} \\approx ${inUnit(v, c.unit)}$`
  const far = farOf(c.v)
  const { rot } = c.v.scene
  return {
    id: 'nahe',
    title: 'Dicht daneben',
    question: T`Jemand ${rot.kind === 'pendel' ? 'baut die Stütze mit' : 'setzt das Loslager auf eine Fläche mit'} $\varphi = ${c.v.near}^\circ$${rot.kind === 'pendel' ? ' ein' : ''}, knapp neben $\varphi_0$. Wie groß ist $${c.F}$?`,
    choices: options(c.rng, ans(a.value), a.wrongs.map((w) => ({ content: ans(w.value), rule: w.rule, ...(w.why ? { why: w.why } : {}) }))),
    hint: T`Setz $\varphi = ${c.v.near}^\circ$ ein. Der Taschenrechner steht auf Grad.`,
    explanation: {
      detailed: T`Der Nenner ist bei $${c.v.near}^\circ$ fast null, darum wird die Kraft riesig. Bei $${far}^\circ$ wären es nur $${c.F} \approx ${inUnit(forceAt(c.v.force, far), c.unit)}$. ${rot.kind === 'los' && a.exact < 0 ? 'Das Loslager müsste dabei sogar ziehen, eine einfache Auflage kann das nicht.' : `Das Tragwerk steht dann zwar, aber ${rot.kind === 'pendel' ? 'die Stütze und die übrigen Lager müssen' : 'die Lager müssen'} viel mehr aushalten als nötig.`}`,
      short: 'Fast null im Nenner: riesige Kraft.',
    },
    established: T`${c.F}(${c.v.near}^\circ) \approx ${inUnit(a.value, c.unit)}`,
    cards: [CARD],
    statics: sceneFigure(c.v.scene, c.v.near, null),
  }
}

// ---------------------------------------------------------------- Aufgabe

const SUPPORT: Readonly<Record<string, string>> = { fest: 'ein Festlager', los: 'ein Loslager', einspannung: 'eine Einspannung', pendel: 'eine Pendelstütze' }
function rotText(s: Scene): string {
  return s.rot.kind === 'pendel'
    ? T`Die Pendelstütze in $${s.rotName}$ lässt sich unter jedem Winkel $\varphi$ zur Waagrechten einbauen`
    : T`Das Loslager in $${s.rotName}$ lässt sich auf eine Fläche mit jeder Neigung $\varphi$ setzen`
}
function noteText(s: Scene): string {
  const rest = s.fixed.map((f, i) => `in $${s.fixedNames[i]}$ ${SUPPORT[f.kind]}`).sort().join(', ')
  return T`${rest[0].toUpperCase()}${rest.slice(1)}${s.hinge ? ', in $G$ ein Gelenk' : ''}. Gesucht sind Winkel mit $0^\circ \le \varphi \le 90^\circ$. Ausnahmewinkel kommen nur im Lehrbuch vor.`
}

const loadKey = (s: Scene) => (s.load.kind === 'line' ? `q${s.load.x1}-${s.load.x2},${s.load.y}` : `${s.load.k}F${s.load.dx},${s.load.dy}@${s.load.at.x},${s.load.at.y}`)
const formOf = (s: Scene) => `tm-lager|5|${AUSNAHME_BLOCK}|${s.kind}|${s.tag}|${s.mirrored ? 'g' : ''}|${s.rot.kind}|${loadKey(s)}`

function assemble(ref: TaskRef, rng: Rng, v: Solved): AusnahmeTask {
  const s = v.scene
  const c: Ctx = { rng, v, n: s.rotName, F: `F_${s.rotName}`, unit: loadUnit(s.load) }
  const force = forceAnswer(c)
  const steps = [...(s.hinge ? [startStep(c)] : []), matrixStep(c), detStep(c), angleStep(c), meaningStep(c), forceStep(c), nearStep(c, force)]
  return {
    ref,
    instruction: T`${rotText(s)}. Bei welchem Winkel $\varphi_0$ ist das Tragwerk beweglich?`,
    freeInstruction: T`${rotText(s)}. Bei welchem Winkel $\varphi_0$ ist das Tragwerk beweglich, und wie groß ist $${c.F}$ bei $\varphi = ${v.near}^\circ$? ${s.rot.kind === 'pendel' ? 'Die Stütze zieht bei positivem Vorzeichen.' : 'Das Loslager drückt bei positivem Vorzeichen gegen das Tragwerk.'}`,
    note: noteText(s),
    steps,
    cards: [...new Set(steps.flatMap((x) => x.cards))],
    resultQuestion: T`Bei welchem Winkel $\varphi_0$ ist das Tragwerk beweglich?`,
    resultText: `$${angleText(v)}$`,
    resultNote: T`${meaning(c).right} Dicht daneben, bei $${v.near}^\circ$, ist $${c.F} \approx ${inUnit(force.value, c.unit)}$. Tipp auf „So wackelt es“ und dreh darunter ${s.rot.kind === 'pendel' ? 'die Stütze' : 'das Loslager'} selbst.`,
    statics: sceneFigure(s, v.shown, '\\varphi'),
    resultStatics: exceptionFigure(s, v.angle, v.mech),
    resultAngle: { scene: s, angle: v.angle, num: v.force.num, den: v.force.den, start: v.shown, name: c.F, unit: c.unit },
    solved: v,
    answers: [angleAnswer(c), force],
    blocks: [AUSNAHME_BLOCK],
    form: formOf(s),
  }
}

const kindOf = (rng: Rng): AusnahmeKind => {
  const x = rng.next()
  return x < 0.3 ? 'fest' : x < 0.6 ? 'drei' : x < 0.8 ? 'haengt' : 'gekoppelt'
}

const cache = new Map<string, AusnahmeTask>()

export function buildAusnahmeTask(ref: TaskRef): AusnahmeTask {
  const s = seedBlock(ref.seed)?.s ?? ref.seed
  const key = `${ref.seed}`
  const hit = cache.get(key)
  if (hit) return hit
  // die Art steht vorher fest, damit keine seltener wird, weil sie öfter verworfen wird
  const kind = kindOf(createRng(`tm-ausnahme-art:${s}`))
  for (let g = 0; g < 200; g++) {
    const rng = createRng(`tm-ausnahme:${s}:${g}`)
    const scene = drawScene(rng, kind)
    const v = scene && solveScene(rng, scene)
    if (!v) continue
    const task = assemble({ level: 5, seed: ref.seed }, rng, v)
    if (task.steps.some((st) => st.choices.length < 4)) continue
    if (cache.size > 300) cache.clear()
    cache.set(key, task)
    return task
  }
  throw new Error(`Keine Aufgabe „Ausnahmewinkel“ für ${key}`)
}
