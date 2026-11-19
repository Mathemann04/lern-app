import { toLatex } from '../expr/print.ts'
import { isInteger } from '../rational.ts'
import { isConstExp } from './exponent.ts'
import type { PowerSolution } from './solve.ts'
import { type PBase, type PNode, baseKey, baseLatex, flatten, intBase, nodeLatex, powLatex } from './term.ts'

// Bild „Faktoren zählen“ (M13 Schritt 5c-2c, Potenzgesetze): jede Potenz als Reihe ihrer Faktoren, $a^{3}$ = drei Kästchen $a$.
// Grundlage ist der Term vor dem Zusammenfassen (`PowerSolution.combineStart`: Klammern aufgelöst, Zahlen als Potenzen
// derselben Primzahl). Je Basis eine Tafel: oben die Kästchen des Zählers, unten die des Nenners; eine Potenz mit negativer
// Hochzahl steht mit ihren Kästchen auf der anderen Seite des Bruchstrichs ($a^{-2} = \frac{1}{a^{2}}$). Beim Kürzen fällt je ein
// Kästchen oben mit einem unten weg; was oben übrig bleibt, ist die Hochzahl, was unten übrig bleibt, die negative Hochzahl.
// „Typischen Fehler zeigen“: Hochzahlen malgenommen statt addiert (zu viele Kästchen). Nur bei Aufgaben ohne n.

// eine Potenz der Aufgabe: so viele Kästchen, wie ihre Hochzahl ohne Vorzeichen angibt
export type FactorGroup = {
  // die Potenz, wie sie im Term steht (LaTeX)
  readonly latex: string
  readonly count: number
  // negative Hochzahl: die Kästchen stehen auf der anderen Seite des Bruchstrichs
  readonly moved: boolean
}

export type FactorPanel = {
  readonly key: string
  // Inhalt eines Kästchens (LaTeX, ohne Klammern: das Kästchen ist die Klammer)
  readonly boxLatex: string
  // Name der Basis im Text (LaTeX, mit Klammern bei Summen und negativen Zahlen)
  readonly nameLatex: string
  readonly top: readonly FactorGroup[]
  readonly bottom: readonly FactorGroup[]
  readonly topCount: number
  readonly bottomCount: number
  // so viele Paare kürzen sich weg
  readonly pairs: number
  // Hochzahl der Basis nach dem Zusammenfassen: oben minus unten
  readonly exponent: number
  // Potenzen mit der Hochzahl 0 (kein Kästchen), z. B. a^{0}
  readonly zeros: readonly string[]
  // Satz vor dem Kürzen und danach (Text mit Formeln)
  readonly startText: string
  readonly endText: string
}

export type FactorMistake = {
  // Tafel, zu der der Fehler gehört
  readonly key: string
  readonly boxLatex: string
  // Fehlerregel: Hochzahlen malgenommen statt addiert (zu viele Kästchen), geteilt statt abgezogen (zu wenige) oder das Minus
  // einer negativen Hochzahl übersehen (Kästchen auf der falschen Seite)
  readonly rule: 'pot-mal-statt-plus' | 'pot-geteilt-statt-minus' | 'pot-minus-uebersehen'
  // Hochzahlen richtig und falsch: so viele Kästchen oben (positiv) bzw. unten (negativ), beide mit demselben Vorzeichen
  readonly right: number
  readonly wrong: number
  // falsche Gleichung (LaTeX), z. B. a^{3} \cdot a^{2} = a^{6}
  readonly wrongLatex: string
  readonly text: string
}

export type FactorFigure = {
  readonly panels: readonly FactorPanel[]
  // Satz unter dem Bild (Text mit Formeln)
  readonly caption: string
  // Basen mit zu vielen Faktoren für das Bild (Text mit Formeln)
  readonly dropped?: string
  readonly mistake?: FactorMistake
}

// höchstens so viele Kästchen in einer Reihe (am Handy noch lesbar); Summen als Basis sind breiter
export const MAX_BOXES = 12
export const MAX_SUM_BOXES = 6
// höchstens so viele Tafeln untereinander
const MAX_PANELS = 3

const WORDS = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf']
const countWord = (n: number) => (n < WORDS.length ? WORDS[n] : `${n}`)
const listOf = (items: readonly string[]) => (items.length === 1 ? items[0] : `${items.slice(0, -1).join(', ')} und ${items[items.length - 1]}`)

function boxLatexOf(b: PBase): string {
  if (b.kind === 'letter') return b.name
  if (b.kind === 'int') return `${b.value}`
  return toLatex(b.expr)
}

// ganze Hochzahl ohne n, sonst null
function intExponent(a: PNode): number | null {
  if (a.kind === 'num') return 1
  if (a.kind !== 'pow' || !isConstExp(a.exp) || !isInteger(a.exp.c)) return null
  return Number(a.exp.c.n)
}

type Atom = { readonly key: string; readonly base: PBase; readonly e: number; readonly latex: string; readonly side: 'num' | 'den' }

// Faktoren des Terms nach Basis; Zahlen ohne Hochzahl gehören zu einer Basis, wenn es Potenzen mit ihr gibt (wie beim
// Zusammenfassen in solve.ts). null, wenn ein Faktor keine Potenz mit ganzer Hochzahl ist.
function atomsOf(start: PNode): Atom[] | null {
  const f = flatten(start)
  const all = [...f.num.map((a) => [a, 'num'] as const), ...f.den.map((a) => [a, 'den'] as const)]
  const intBases = new Set(all.flatMap(([a]) => (a.kind === 'pow' && a.base.kind === 'int' ? [baseKey(a.base)] : [])))
  const out: Atom[] = []
  for (const [a, side] of all) {
    if (a.kind === 'num') {
      const base = intBase(a.value)
      if (intBases.has(baseKey(base))) out.push({ key: baseKey(base), base, e: 1, latex: nodeLatex(a), side })
      continue
    }
    if (a.kind !== 'pow') return null
    const e = intExponent(a)
    if (e === null) return null
    out.push({ key: baseKey(a.base), base: a.base, e, latex: powLatex(a.base, a.exp), side })
  }
  return out
}

function panelOf(key: string, atoms: readonly Atom[]): FactorPanel {
  const base = atoms[0].base
  const top: FactorGroup[] = []
  const bottom: FactorGroup[] = []
  const zeros: string[] = []
  // erst die Potenzen, die schon auf ihrer Seite stehen, dann die mit negativer Hochzahl von der anderen Seite
  for (const moved of [false, true]) {
    for (const a of atoms) {
      if (a.e === 0) {
        if (!moved) zeros.push(a.latex)
        continue
      }
      if ((a.e < 0) !== moved) continue
      const upper = (a.side === 'num') !== moved
      ;(upper ? top : bottom).push({ latex: a.latex, count: Math.abs(a.e), moved })
    }
  }
  const topCount = top.reduce((s, g) => s + g.count, 0)
  const bottomCount = bottom.reduce((s, g) => s + g.count, 0)
  const exponent = topCount - bottomCount
  const name = baseLatex(base)
  const box = `$${name}$`
  const pairs = Math.min(topCount, bottomCount)
  const pow = (e: number) => (e === 1 ? name : `${name}^{${e}}`)
  const rest = Math.abs(exponent)
  const factorWord = (n: number) => (n === 1 ? 'Faktor' : 'Faktoren')
  let startText: string
  let endText: string
  if (bottomCount === 0) {
    startText = `Oben ${topCount} ${factorWord(topCount)} ${box}, unten keiner.`
    endText = `Oben ${topCount} ${factorWord(topCount)} ${box}: $${pow(topCount)}$.`
  } else if (topCount === 0) {
    startText = `Unten ${bottomCount} ${factorWord(bottomCount)} ${box}, oben keiner.`
    endText = `Unten ${bottomCount} ${factorWord(bottomCount)} ${box}: $\\frac{1}{${pow(bottomCount)}} = ${name}^{-${bottomCount}}$.`
  } else {
    startText = `Oben ${topCount}, unten ${bottomCount}.`
    const calc = `${name}^{${topCount} - ${bottomCount}}`
    if (exponent > 0) endText = `Oben ${topCount}, unten ${bottomCount}: Oben ${rest === 1 ? 'bleibt einer' : `bleiben ${countWord(rest)}`}, $${calc} = ${pow(exponent)}$.`
    else if (exponent < 0) endText = `Oben ${topCount}, unten ${bottomCount}: Unten ${rest === 1 ? 'bleibt einer' : `bleiben ${countWord(rest)}`}, $${calc} = ${name}^{${exponent}} = \\frac{1}{${pow(rest)}}$.`
    else endText = `Oben ${topCount}, unten ${bottomCount}: Alle kürzen sich weg, $${calc} = ${name}^{0} = 1$.`
  }
  return { key, boxLatex: boxLatexOf(base), nameLatex: name, top, bottom, topCount, bottomCount, pairs, exponent, zeros, startText, endText }
}

const fits = (p: FactorPanel, base: PBase) => Math.max(p.topCount, p.bottomCount) <= (base.kind === 'sum' ? MAX_SUM_BOXES : MAX_BOXES)

const signedPow = (name: string, e: number) => (e === 1 ? name : `${name}^{${e}}`)

// Typischer Fehler, der sich mit Kästchen zeigen lässt (in dieser Reihenfolge):
// 1. Hochzahlen malgenommen (wie im Plan): mindestens zwei Potenzen mit Hochzahl ab 2 auf derselben Seite, das Produkt nicht
//    gleich der Summe (zu viele Kästchen).
// 2. Hochzahlen geteilt: genau eine Potenz oben und eine unten (Hochzahlen ab 2), die obere Hochzahl ein Vielfaches der unteren und
//    größer, der Quotient nicht gleich der Differenz.
// 3. Das Minus einer negativen Hochzahl übersehen: Die Kästchen bleiben auf der Seite, auf der die Potenz steht.
// Richtig und falsch sind Hochzahlen: so viele Kästchen oben (positiv) bzw. unten (negativ); beide mit demselben Vorzeichen.
function mistakeOf(panels: readonly FactorPanel[], atoms: readonly Atom[], bases: ReadonlyMap<string, PBase>): FactorMistake | undefined {
  const limit = (key: string) => (bases.get(key)?.kind === 'sum' ? MAX_SUM_BOXES : MAX_BOXES)
  for (const p of panels) {
    for (const [row, sign] of [[p.top, 1], [p.bottom, -1]] as const) {
      const groups = row.filter((g) => !g.moved)
      if (groups.length < 2 || groups.some((g) => g.count < 2)) continue
      const sum = groups.reduce((s, g) => s + g.count, 0)
      const product = groups.reduce((s, g) => s * g.count, 1)
      if (product === sum || product > limit(p.key)) continue
      const factors = groups.map((g) => g.latex).join(' \\cdot ')
      const name = p.nameLatex
      const wrongLatex = `${factors} = ${signedPow(name, product)}`
      return {
        key: p.key,
        boxLatex: p.boxLatex,
        rule: 'pot-mal-statt-plus',
        right: sign * sum,
        wrong: sign * product,
        wrongLatex,
        text: `Typischer Fehler: Hochzahlen malgenommen, $${wrongLatex}$. Das wären ${product} ${product === 1 ? 'Faktor' : 'Faktoren'} $${name}$, es stehen aber $${groups.map((g) => g.count).join(' + ')} = ${sum}$ da. Beim Malnehmen werden die Hochzahlen addiert: $${factors} = ${signedPow(name, sum)}$.`,
      }
    }
  }
  for (const p of panels) {
    if (p.top.length !== 1 || p.bottom.length !== 1 || p.top[0].moved || p.bottom[0].moved || p.zeros.length > 0) continue
    const [m, d] = [p.top[0].count, p.bottom[0].count]
    if (d < 2 || m <= d || m % d !== 0 || m / d === m - d) continue
    const name = p.nameLatex
    const quotient = `\\frac{${p.top[0].latex}}{${p.bottom[0].latex}}`
    const wrongLatex = `${quotient} = ${signedPow(name, m / d)}`
    return {
      key: p.key,
      boxLatex: p.boxLatex,
      rule: 'pot-geteilt-statt-minus',
      right: m - d,
      wrong: m / d,
      wrongLatex,
      text: `Typischer Fehler: Hochzahlen geteilt, $${wrongLatex}$. Das wären ${m / d} ${m / d === 1 ? 'Faktor' : 'Faktoren'} $${name}$, nach dem Kürzen bleiben aber $${m} - ${d} = ${m - d}$ übrig. Beim Teilen werden die Hochzahlen abgezogen: $${quotient} = ${signedPow(name, m - d)}$.`,
    }
  }
  for (const p of panels) {
    const moved = [...p.top, ...p.bottom].filter((g) => g.moved)
    const own = atoms.filter((a) => a.key === p.key && a.e !== 0)
    const top = own.filter((a) => a.side === 'num')
    if (moved.length === 0 || top.length === 0) continue
    const bottom = own.filter((a) => a.side === 'den')
    const wrong = top.reduce((s, a) => s + Math.abs(a.e), 0) - bottom.reduce((s, a) => s + Math.abs(a.e), 0)
    const right = p.exponent
    if (right === 0 || wrong === right || Math.sign(wrong) !== Math.sign(right) || Math.abs(wrong) > limit(p.key)) continue
    const name = p.nameLatex
    const join = (list: readonly Atom[]) => list.map((a) => a.latex).join(' \\cdot ')
    const written = bottom.length === 0 ? join(top) : `\\frac{${join(top)}}{${join(bottom)}}`
    const wrongLatex = `${written} = ${signedPow(name, wrong)}`
    const where = right > 0 ? 'oben' : 'unten'
    const n = Math.abs(wrong)
    // die falsche Rechnung übersieht das Minus jeder negativen Hochzahl der Basis, also alle nennen
    const movedLatex = [...new Set(moved.map((g) => g.latex))]
    const movedText = moved.length === 1 ? `von $${moved[0].latex}$` : `aller Potenzen mit negativer Hochzahl (${listOf(movedLatex.map((l) => `$${l}$`))})`
    return {
      key: p.key,
      boxLatex: p.boxLatex,
      rule: 'pot-minus-uebersehen',
      right,
      wrong,
      wrongLatex,
      text: `Typischer Fehler: das Minus übersehen, $${wrongLatex}$. Dann blieben die Kästchen ${movedText} auf der Seite, auf der ${moved.length === 1 ? 'die Potenz steht' : 'sie stehen'}, und am Ende ${n === 1 ? 'bliebe' : 'blieben'} ${where} ${n} statt ${Math.abs(right)} Kästchen $${name}$. Eine negative Hochzahl heißt aber: Die Faktoren gehören auf die andere Seite des Bruchstrichs.`,
    }
  }
  return undefined
}

// Satz unter dem Bild; bei negativen Hochzahlen mit einem Beispiel aus der Aufgabe
function captionOf(panels: readonly FactorPanel[]): string {
  const first = panels.flatMap((p) => [...p.top, ...p.bottom].filter((g) => !g.moved && g.count >= 2).map((g) => ({ g, p })))[0]
  const parts = [
    first
      ? `Jede Potenz als Reihe ihrer Faktoren: $${first.g.latex}$ sind ${countWord(first.g.count)} Kästchen $${first.p.nameLatex}$.`
      : 'Jede Potenz als Reihe ihrer Faktoren, ein Kästchen je Faktor.',
  ]
  const moved = panels.flatMap((p) => [...p.top, ...p.bottom].filter((g) => g.moved).map((g) => ({ g, p })))[0]
  if (moved) {
    const name = moved.p.nameLatex
    const pos = moved.g.count === 1 ? name : `${name}^{${moved.g.count}}`
    parts.push(`Eine negative Hochzahl heißt: Die Faktoren stehen auf der anderen Seite des Bruchstrichs, $${name}^{-${moved.g.count}} = \\frac{1}{${pos}}$.`)
  }
  if (panels.some((p) => p.pairs > 0)) parts.push('Beim Kürzen fällt je ein Kästchen oben mit einem unten weg.')
  return parts.join(' ')
}

// Bild zur Aufgabe, null ohne passende Basis (nichts zusammenzufassen, n in der Hochzahl, zu viele Faktoren)
export function factorFigure(solution: PowerSolution): FactorFigure | null {
  const atoms = atomsOf(solution.combineStart)
  if (!atoms) return null
  const keys = [...new Set(atoms.map((a) => a.key))]
  const bases = new Map(atoms.map((a) => [a.key, a.base]))
  const candidates: FactorPanel[] = []
  const dropped: string[] = []
  let overflow = false
  for (const key of keys) {
    const own = atoms.filter((a) => a.key === key)
    // nur Basen, bei denen etwas geschieht: mehrere Potenzen oder eine negative Hochzahl
    if (own.length < 2 && !own.some((a) => a.e < 0)) continue
    const panel = panelOf(key, own)
    if (panel.topCount + panel.bottomCount === 0) continue
    if (!fits(panel, own[0].base)) dropped.push(`$${panel.nameLatex}$`)
    else if (candidates.length < MAX_PANELS) candidates.push(panel)
    else overflow = true
  }
  if (candidates.length === 0) return null
  const mistake = mistakeOf(candidates, atoms, bases)
  const droppedText = [
    dropped.length === 0 ? '' : `Die Potenzen von ${listOf(dropped)} haben zu viele Faktoren für das Bild.`,
    overflow ? `Das Bild zeigt höchstens ${countWord(MAX_PANELS)} Basen.` : '',
  ]
    .filter(Boolean)
    .join(' ')
  return { panels: candidates, caption: captionOf(candidates), ...(droppedText ? { dropped: droppedText } : {}), ...(mistake ? { mistake } : {}) }
}
