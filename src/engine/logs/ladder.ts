import { type Rational, ONE, isInteger, isOne, rat, ratAbs, ratAdd, ratDiv, ratMul, ratNeg, ratPow, ratSign, ratToNumber } from '../rational.ts'
import { logErrorRule } from './errorRules.ts'
import { numberMistakes } from './solve.ts'
import type { LogTask } from './tasks.ts'
import { type A, type LTerm, type LogBase, aLatex, anum, isL, lLatex, llog, logName, lsum, numberLogValue, ratLatex, termsOf } from './term.ts'

// Bild „Hochzahlen-Leiter“ (M13 Schritt 5c-3c, Logarithmengesetze Stufe 1): eine Zahlengerade, auf der die Potenzen der Basis in
// gleichen Abständen stehen ($1$, $10$, $100$ …, links $\frac{1}{10}$, $\frac{1}{100}$). Unten steht die Stelle, oben die Zahl: Der
// Logarithmus einer Zahl ist ihre Stelle. Jeder Logarithmus der Aufgabe ist ein Pfeil von der Stelle 0 (der Zahl 1) bis zu seiner
// Zahl. Beim Zusammenfassen (zahlsumme) und bei Potenzen mit Logarithmen in der Hochzahl (umkehrzahl) streckt die Zahl davor den
// Pfeil (ein Minus dreht ihn um), dann setzt „Aneinandersetzen“ die Pfeile aneinander: Die Stellen werden addiert, die Zahlen
// malgenommen. Bei „Logarithmen einzeln ausrechnen“ (werte) zählt „Abzählen“ die Schritte bis zur Zahl. „Typischen Fehler zeigen“:
// $\log(u + v)$ landet nicht bei $\log u + \log v$ (sonst das übersehene Minus, beim Ausrechnen ein falscher Wert).
// Alles rechnet die Engine: exakte Zahlen als Brüche, Stellen als Kommazahlen nur zum Zeichnen.

export type LadderTick = {
  readonly pos: number
  // Potenz der Basis an dieser Stelle (LaTeX), z. B. \frac{1}{100}
  readonly latex: string
}

export type LadderRow = {
  // Name vor der Zeile (LaTeX): am Anfang der Logarithmus der Zahl ohne Faktor, nach dem Strecken das Glied wie in der Aufgabe
  readonly startLabel: string
  readonly label: string
  // am Anfang: Pfeil von der Stelle 0 bis zur Stelle der Zahl im Logarithmus, die Zahl dort
  readonly start: number
  readonly startTip: string
  // nach dem Strecken: Länge mit der Zahl davor (negativ: der Pfeil zeigt nach links), die Zahl an der Spitze
  readonly length: number
  readonly stretchTip: string
  // nach dem Aneinandersetzen: Anfang und Ende, an der Spitze das Produkt bis hier
  readonly from: number
  readonly to: number
  readonly chainTip: string
  // Zahl an der Spitze nach dem Strecken (exakt; nur ohne e)
  readonly number?: Rational
  // Wert des Logarithmus, wenn er eine Bruchzahl ist (Logarithmen einzeln ausrechnen)
  readonly value?: Rational
  // die Zahl davor ist nicht 1 (strecken bzw. umdrehen)
  readonly stretched: boolean
  // Zahl ohne Logarithmus (2 = \log_{6} 36)
  readonly constant: boolean
}

export type Ladder = {
  readonly key: string
  readonly base: LogBase
  readonly baseLatex: string
  // ganze Stellen am Rand
  readonly lo: number
  readonly hi: number
  readonly ticks: readonly LadderTick[]
  readonly rows: readonly LadderRow[]
  // chain: strecken und aneinandersetzen; count: jeder Pfeil einzeln, „Abzählen“ läuft die Schritte ab
  readonly mode: 'chain' | 'count'
  // Ende der Kette (nur chain): Stelle, Zahl dort (exakt und LaTeX)
  readonly total?: { readonly to: number; readonly number: Rational; readonly tip: string }
  // Sätze unter der Leiter (Text mit Formeln) vor und nach dem Ablauf; nach dem Aneinandersetzen steht die ganze Rechnung in einer
  // eigenen Zeile (Absatz nur aus der Formel, am Handy kleiner statt umgebrochen)
  readonly startText: string
  readonly endText: string
}

export type LadderSegment = { readonly from: number; readonly to: number; readonly tip: string }

export type LadderMistake = {
  // Leiter, zu der der Fehler gehört
  readonly key: string
  readonly rule: 'log-zus-summe' | 'log-auf-summe' | 'log-zus-minus' | 'log-auf-minus' | string
  // falsche Gleichung (LaTeX)
  readonly wrongLatex: string
  // richtig (Pfeile aneinander) und falsch, auf derselben Leiter
  readonly right: readonly LadderSegment[]
  readonly wrong: readonly LadderSegment[]
  readonly text: string
}

export type LadderFigure = {
  readonly ladders: readonly Ladder[]
  // Satz unter dem Bild (Text mit Formeln)
  readonly caption: string
  // Leitern, die zu lang wären (Text mit Formeln)
  readonly dropped?: string
  readonly mistake?: LadderMistake
}

// höchstens so viele Abschnitte auf einer Leiter (am Handy noch lesbar)
export const MAX_SPAN = 10
// so weit liegen richtiges und falsches Ende mindestens auseinander (Abschnitte), sonst sieht man den Fehler nicht
export const MIN_MISTAKE_GAP = 0.25

const baseLatexOf = (b: LogBase) => (b === 'e' ? 'e' : `${b}`)
const lnBase = (b: LogBase) => (b === 'e' ? 1 : Math.log(b))
// Stelle einer positiven Bruchzahl auf der Leiter
const posOf = (b: LogBase, r: Rational) => (Math.log(Number(r.n)) - Math.log(Number(r.d))) / lnBase(b)

// große Zahlen mit schmalem Abstand in Dreiergruppen (10\,000)
function bigLatex(v: number): string {
  const s = `${v}`
  return s.length <= 4 ? s : s.replace(/\B(?=(\d{3})+$)/g, '\\,')
}

// Potenz der Basis an einer ganzen Stelle: 1, 10, 100, \frac{1}{10}; e, e^{2}, \frac{1}{e}; sehr große als 10^{5}
export function tickLatex(b: LogBase, k: number): string {
  if (k === 0) return '1'
  if (b === 'e') {
    const p = Math.abs(k) === 1 ? 'e' : `e^{${Math.abs(k)}}`
    return k > 0 ? p : `\\frac{1}{${p}}`
  }
  const v = b ** Math.abs(k)
  if (v > 10000) return `${b}^{${k}}`
  return k > 0 ? bigLatex(v) : `\\frac{1}{${bigLatex(v)}}`
}

// Potenz der Basis mit Bruch-Hochzahl (LaTeX), z. B. 2^{5}, 16^{\frac{3}{2}}, e^{2}
const powerLatex = (b: LogBase, v: Rational) => (isOne(v) ? baseLatexOf(b) : `${baseLatexOf(b)}^{${ratLatex(v)}}`)

// Glied der Aufgabe (LaTeX) mit Vorzeichen, ohne Plus: 2 \log_{3} 15, -\log_{6} 14, -2
const termLatex = (t: LTerm) => lLatex(lsum([t]))
const unsignedLatex = (t: LTerm) => termLatex({ c: ratAbs(t.c), l: t.l })

function ladderOf(key: string, base: LogBase, rows: readonly LadderRow[], extra: readonly number[], rest: Omit<Ladder, 'key' | 'base' | 'baseLatex' | 'lo' | 'hi' | 'ticks' | 'rows'>): Ladder {
  const positions = [0, ...extra, ...rows.flatMap((r) => [r.start, r.length, r.from, r.to]), ...(rest.total ? [rest.total.to] : [])]
  let lo = Math.floor(Math.min(...positions) + 1e-9)
  let hi = Math.ceil(Math.max(...positions) - 1e-9)
  // mindestens zwei Abschnitte, die Stelle 0 nicht am Rand, wenn es sich vermeiden lässt
  while (hi - lo < 2) {
    if (lo >= 0) hi++
    else lo--
  }
  const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => ({ pos: lo + i, latex: tickLatex(base, lo + i) }))
  return { key, base, baseLatex: baseLatexOf(base), lo, hi, ticks, rows, ...rest }
}

const spanOf = (rows: readonly LadderRow[], extra: readonly number[], total?: number) => {
  const p = [0, ...extra, ...rows.flatMap((r) => [r.start, r.length, r.from, r.to]), ...(total === undefined ? [] : [total])]
  return Math.max(2, Math.ceil(Math.max(...p) - 1e-9) - Math.floor(Math.min(...p) + 1e-9))
}

function captionOf(bases: readonly LogBase[], chain: boolean): string {
  const step =
    bases.length === 1
      ? `Die Potenzen von $${baseLatexOf(bases[0])}$ stehen in gleichen Abständen: Jeder Schritt nach rechts heißt mal $${baseLatexOf(bases[0])}$, nach links geteilt durch $${baseLatexOf(bases[0])}$.`
      : 'Die Potenzen der Basis stehen in gleichen Abständen: Jeder Schritt nach rechts heißt mal die Basis, nach links geteilt durch die Basis.'
  return `${step} Der Logarithmus einer Zahl ist ihre Stelle.${chain ? ' Malnehmen setzt Pfeile aneinander: Aus mal wird plus.' : ''}`
}

// --- Logarithmen einzeln ausrechnen: je Basis eine Leiter, je Logarithmus ein Pfeil ---

// welcher falsche Wert sich am besten auf der Leiter zeigen lässt (zuerst die, bei denen der Pfeil sichtbar falsch zeigt)
const VALUE_MISTAKES = ['log-wert-minus', 'log-wert-kehrwert', 'log-wert-wurzel', 'log-wert-hochzahl', 'log-wert-verzaehlt', 'log-wert-dezimal', 'log-wert-hoch1', 'log-wert-e', 'log-wert-teilen']

function countFigure(task: LogTask): LadderFigure | null {
  if (!isL(task.root)) return null
  const groups = new Map<string, { base: LogBase; rows: LadderRow[]; texts: string[] }>()
  const items: { key: string; base: LogBase; row: LadderRow; arg: A; v: Rational }[] = []
  for (const t of termsOf(task.root)) {
    if (t.l.k !== 'log') return null
    const v = numberLogValue(t.l.base, t.l.arg)
    if (!v) return null
    const label = lLatex(t.l)
    const tip = aLatex(t.l.arg)
    const p = ratToNumber(v)
    const row: LadderRow = { startLabel: label, label, start: p, startTip: tip, length: p, stretchTip: tip, from: 0, to: p, chainTip: tip, value: v, stretched: false, constant: false }
    const key = baseLatexOf(t.l.base)
    const g = groups.get(key) ?? { base: t.l.base, rows: [], texts: [] }
    g.rows.push(row)
    const pow = powerLatex(t.l.base, v)
    g.texts.push(`$${tip === pow ? tip : `${tip} = ${pow}`}$ steht an der Stelle $${ratLatex(v)}$: $${label} = ${ratLatex(v)}$.`)
    groups.set(key, g)
    items.push({ key, base: t.l.base, row, arg: t.l.arg, v })
  }
  const kept = [...groups].filter(([, g]) => spanOf(g.rows, []) <= MAX_SPAN)
  if (kept.length === 0) return null
  const keptKeys = new Set(kept.map(([k]) => k))
  // typischer Fehler: der erste Logarithmus mit einem falschen Wert, der auf seine Leiter passt
  let mistake: LadderMistake | undefined
  let mistakeAt: number | undefined
  for (const it of items) {
    if (mistake || !keptKeys.has(it.key)) continue
    const options = numberMistakes(it.base, it.arg, it.v)
    for (const rule of VALUE_MISTAKES) {
      const m = options.find((o) => o.rule === rule)
      if (!m) continue
      const w = ratToNumber(m.value)
      if (Math.abs(w - it.row.to) < MIN_MISTAKE_GAP || spanOf(groups.get(it.key)!.rows, [w]) > MAX_SPAN) continue
      const at = powerLatex(it.base, m.value)
      // an der falschen Stelle steht diese Zahl (exakt, wenn sie eine Bruchzahl ist)
      const exact = typeof it.base === 'number' && isInteger(m.value) ? ratPow(rat(it.base), m.value) : null
      const atValue = exact && ratLatex(exact) !== at ? `${at} = ${ratLatex(exact)}` : at
      const tipLatex = exact ? ratLatex(exact) : at
      mistake = {
        key: it.key,
        rule: m.rule,
        wrongLatex: `${it.row.label} = ${ratLatex(m.value)}`,
        right: [{ from: 0, to: it.row.to, tip: it.row.startTip }],
        wrong: [{ from: 0, to: w, tip: tipLatex }],
        text: `${logErrorRule(m.rule).name}. An der Stelle $${ratLatex(m.value)}$ steht $${atValue}$, nicht $${it.row.startTip}$.`,
      }
      mistakeAt = w
      break
    }
  }
  const ladders = kept.map(([key, g]) => ladderOf(key, g.base, g.rows, mistake?.key === key && mistakeAt !== undefined ? [mistakeAt] : [], { mode: 'count', startText: g.texts.join(' '), endText: g.texts.join(' ') }))
  const droppedBases = [...groups].filter(([k]) => !keptKeys.has(k)).map(([, g]) => g.rows.map((r) => `$${r.label}$`).join(' und '))
  return {
    ladders,
    caption: captionOf(ladders.map((l) => l.base), false),
    ...(droppedBases.length > 0 ? { dropped: `${droppedBases.join(', ')}: zu lang für die Leiter.` } : {}),
    ...(mistake ? { mistake } : {}),
  }
}

// --- Zusammenfassen und Potenzen mit Logarithmen in der Hochzahl: eine Leiter, die Pfeile aneinander ---

type ChainTerm = { readonly t: LTerm; readonly row: LadderRow; readonly number: Rational }

function chainTerms(base: LogBase, terms: readonly LTerm[]): ChainTerm[] | null {
  const out: ChainTerm[] = []
  let at = 0
  let product: Rational = ONE
  for (const t of terms) {
    let row: Omit<LadderRow, 'from' | 'to' | 'chainTip'>
    let number: Rational
    if (t.l.k === 'rat') {
      // Zahl ohne Logarithmus: k = \log_{b} b^{k}
      if (base === 'e' || !isOne(t.l.v) || !isInteger(t.c)) return null
      number = ratPow(rat(base), t.c)!
      const p = ratToNumber(t.c)
      const label = ratLatex(t.c)
      row = { startLabel: label, label, start: p, startTip: ratLatex(number), length: p, stretchTip: ratLatex(number), number, stretched: false, constant: true }
    } else if (t.l.k === 'log' && t.l.base === base && t.l.arg.k === 'num' && !t.l.arg.dec && isInteger(t.c)) {
      const u = t.l.arg.v
      const n = ratPow(u, t.c)
      if (!n) return null
      number = n
      const p = posOf(base, u)
      row = { startLabel: lLatex(t.l), label: termLatex(t), start: p, startTip: ratLatex(u), length: ratToNumber(t.c) * p, stretchTip: ratLatex(number), number, stretched: !isOne(t.c), constant: false }
    } else return null
    product = ratMul(product, number)
    out.push({ t, number, row: { ...row, from: at, to: at + row.length, chainTip: ratLatex(product) } })
    at += row.length
  }
  return out
}

const productLatex = (ns: readonly Rational[]) => ns.map((n) => ratLatex(n)).join(' \\cdot ')

// Fehler „Plus statt mal“: zwei Pfeile nach rechts aneinander enden beim Produkt, die Summe der Zahlen steht woanders
function sumMistake(base: LogBase, terms: readonly ChainTerm[], power: boolean): LadderMistake | null {
  const plus = terms.filter((c) => ratSign(c.t.c) > 0 && (power || (isOne(c.t.c) && !c.row.constant)))
  if (plus.length < 2) return null
  const [a, b] = plus
  const [u, v] = [a.number, b.number]
  const prod = ratMul(u, v)
  const sum = ratAdd(u, v)
  const [pu, pv] = [posOf(base, u), posOf(base, v)]
  const pSum = posOf(base, sum)
  if (Math.abs(pu + pv - pSum) < MIN_MISTAKE_GAP) return null
  const right = [
    { from: 0, to: pu, tip: ratLatex(u) },
    { from: pu, to: pu + pv, tip: ratLatex(prod) },
  ]
  const wrong = [{ from: 0, to: pSum, tip: ratLatex(sum) }]
  const sumLine = `$${ratLatex(u)} + ${ratLatex(v)} = ${ratLatex(sum)}$`
  if (!power) {
    const name = logName(base)
    return {
      key: baseLatexOf(base),
      rule: 'log-zus-summe',
      wrongLatex: `${lLatex(a.t.l)} + ${lLatex(b.t.l)} = ${name}\\left(${ratLatex(u)} + ${ratLatex(v)}\\right)`,
      right,
      wrong,
      text: `Aneinandergesetzt enden die Pfeile von $${lLatex(a.t.l)}$ und $${lLatex(b.t.l)}$ bei $${ratLatex(u)} \\cdot ${ratLatex(v)} = ${ratLatex(prod)}$. Die Summe ${sumLine} steht an einer anderen Stelle: Aus mal wird plus, für den Logarithmus einer Summe gibt es kein Gesetz.`,
    }
  }
  const b0 = baseLatexOf(base)
  const pow = (x: string) => (x === '1' ? b0 : `${b0}^{${x}}`)
  const [m, k] = [unsignedLatex(a.t), unsignedLatex(b.t)]
  return {
    key: b0,
    rule: 'log-auf-summe',
    wrongLatex: `${b0}^{${m} + ${k}} = ${pow(m)} + ${pow(k)}`,
    right,
    wrong,
    text: `Die Hochzahl $${m} + ${k}$ setzt die Pfeile aneinander, sie enden bei $${ratLatex(u)} \\cdot ${ratLatex(v)} = ${ratLatex(prod)}$. Die Summe ${sumLine} steht an einer anderen Stelle: Plus in der Hochzahl heißt mal bei den Potenzen.`,
  }
}

// Fehler „Minus übersehen“: Der abgezogene Pfeil zeigt nach rechts statt nach links
function minusMistake(base: LogBase, terms: readonly ChainTerm[], power: boolean): LadderMistake | null {
  const a = terms.find((c) => ratSign(c.t.c) > 0)
  const minus = terms.filter((c) => ratSign(c.t.c) < 0)
  const b = minus.find((c) => !c.row.constant) ?? minus[0]
  if (!a || !b) return null
  const u = a.number
  // die Zahl des abgezogenen Pfeils ist kleiner als 1; umgedreht ihr Kehrwert
  const w = b.number
  const flipped = ratDiv(ONE, w)
  const [pu, pw] = [posOf(base, u), posOf(base, w)]
  if (Math.abs(2 * pw) < MIN_MISTAKE_GAP) return null
  const right = [
    { from: 0, to: pu, tip: ratLatex(u) },
    { from: pu, to: pu + pw, tip: ratLatex(ratMul(u, w)) },
  ]
  const wrong = [
    { from: 0, to: pu, tip: ratLatex(u) },
    { from: pu, to: pu - pw, tip: ratLatex(ratMul(u, flipped)) },
  ]
  const of = b.row.constant ? `der Zahl $${ratLatex(ratNeg(b.t.c))}$` : `von $${unsignedLatex(b.t)}$`
  const rightLine = `$${ratLatex(u)} \\cdot ${ratLatex(w)} = ${ratLatex(ratMul(u, w))}$`
  const wrongLine = `$${ratLatex(u)} \\cdot ${ratLatex(flipped)} = ${ratLatex(ratMul(u, flipped))}$`
  const [m, k] = [unsignedLatex(a.t), unsignedLatex(b.t)]
  if (!power) {
    return {
      key: baseLatexOf(base),
      rule: 'log-zus-minus',
      wrongLatex: `${termLatex(a.t)} - ${k} = ${logName(base)}\\left(${ratLatex(u)} \\cdot ${ratLatex(flipped)}\\right)`,
      right,
      wrong,
      text: `Das Minus dreht den Pfeil ${of} um: Er zeigt nach links, die Pfeile enden bei ${rightLine}. Ohne Minus zeigt er nach rechts und endet bei ${wrongLine}: Was abgezogen wird, kommt in den Nenner.`,
    }
  }
  const b0 = baseLatexOf(base)
  const pow = (x: string) => (x === '1' ? b0 : `${b0}^{${x}}`)
  return {
    key: b0,
    rule: 'log-auf-minus',
    wrongLatex: `${b0}^{${m} - ${k}} = ${pow(m)} \\cdot ${pow(k)}`,
    right,
    wrong,
    text: `Das Minus in der Hochzahl dreht den Pfeil ${of} um: Er zeigt nach links, die Pfeile enden bei ${rightLine}. Ohne Minus enden sie bei ${wrongLine}: Minus in der Hochzahl heißt geteilt.`,
  }
}

// Satz vor dem Ablauf; eine Zahl ohne Logarithmus ist der Pfeil bis zu ihrer Potenz der Basis: 2 = \log_{6} 36
function startTextOf(base: LogBase, chain: readonly ChainTerm[], power: boolean): string {
  const first = `Jeder Pfeil beginnt bei $1$, an der Stelle $0$. Der Pfeil eines Logarithmus${power ? ' in der Hochzahl' : ''} endet bei der Zahl darin, seine Länge ist der Logarithmus.`
  const constant = chain.find((c) => c.row.constant)
  if (!constant) return first
  return `${first} Eine Zahl ohne Logarithmus ist der Pfeil bis zu dieser Potenz der Basis: $${constant.row.label} = ${lLatex(llog(base, anum(constant.number)))}$.`
}

function chainFigure(task: LogTask): LadderFigure | null {
  const root = task.root
  let base: LogBase
  let terms: readonly LTerm[]
  const power = task.family === 'umkehrzahl'
  if (power) {
    if (isL(root) || root.k !== 'bpow') return null
    base = root.base
    terms = termsOf(root.exp)
  } else {
    if (!isL(root)) return null
    terms = termsOf(root)
    const first = terms.find((t) => t.l.k === 'log')
    if (!first || first.l.k !== 'log') return null
    base = first.l.base
  }
  const chain = chainTerms(base, terms)
  if (!chain || chain.length < 2) return null
  const rows = chain.map((c) => c.row)
  const number = chain.reduce((p, c) => ratMul(p, c.number), ONE as Rational)
  const end = rows[rows.length - 1].to
  if (spanOf(rows, [], end) > MAX_SPAN) return null
  const mistake = sumMistake(base, chain, power) ?? minusMistake(base, chain, power)
  const extra = mistake ? [...mistake.right, ...mistake.wrong].flatMap((s) => [s.from, s.to]) : []
  const useMistake = mistake && spanOf(rows, extra, end) <= MAX_SPAN ? mistake : undefined
  const b0 = baseLatexOf(base)
  // Sätze nach dem Ablauf: strecken, umdrehen, aneinandersetzen
  const sentences: string[] = []
  // (nach der unabhängigen Prüfung: jeder Satz nennt seinen Pfeil selbst, bei −2 auch das Strecken)
  const stretched = chain.find((c) => c.row.stretched && !c.row.constant && ratSign(c.t.c) > 0)
  if (stretched) sentences.push(`Die Zahl davor streckt den Pfeil: $${stretched.row.label} = ${lLatex(llog(base, anum(stretched.number)))}$.`)
  const turned = chain.find((c) => !c.row.constant && ratSign(c.t.c) < 0)
  if (turned) {
    const what = isOne(ratAbs(turned.t.c)) ? 'Ein Minus davor dreht den Pfeil um' : 'Die Zahl davor streckt den Pfeil, das Minus dreht ihn um'
    sentences.push(`${what}: $${turned.row.label} = ${lLatex(llog(base, anum(turned.number)))}$.`)
  }
  const factors = `$${productLatex(chain.map((c) => c.number))} = ${ratLatex(number)}$`
  if (power) {
    sentences.push(`Aneinandergesetzt enden die Pfeile der Hochzahl bei ${factors}. Die Potenz ist die Zahl an dieser Stelle:\n$${task.latex} = ${ratLatex(number)}$`)
  } else {
    const k = task.solution.result
    const kLatex = isL(k) && k.k === 'rat' ? ratLatex(k.v) : null
    sentences.push(`Aneinandergesetzt enden die Pfeile bei ${factors}${kLatex ? `, an der Stelle $${kLatex}$` : ''}:\n$${task.latex} = ${lLatex(llog(base, anum(number)))}${kLatex ? ` = ${kLatex}` : ''}$`)
  }
  const ladder = ladderOf(b0, base, rows, useMistake ? extra : [], {
    mode: 'chain',
    total: { to: end, number, tip: ratLatex(number) },
    startText: startTextOf(base, chain, power),
    endText: sentences.join(' '),
  })
  return { ladders: [ladder], caption: captionOf([base], true), ...(useMistake ? { mistake: useMistake } : {}) }
}

// Stufe 1 der Logarithmengesetze: Logarithmen einzeln ausrechnen, zu einer Zahl zusammenfassen, Potenz mit Logarithmen in der
// Hochzahl. Sonst (und wenn die Leiter zu lang wäre) kein Bild.
export function ladderFigure(task: LogTask): LadderFigure | null {
  switch (task.family) {
    case 'werte':
      return countFigure(task)
    case 'zahlsumme':
    case 'umkehrzahl':
      return chainFigure(task)
    default:
      return null
  }
}

// Zahl an einer Stelle der Leiter (für Tests)
export const numberAt = (b: LogBase, pos: number) => Math.exp(pos * lnBase(b))
