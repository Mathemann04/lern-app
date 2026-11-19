import { describe, expect, it } from 'vitest'
import { type Poly, polyAdd, polyAtom, polyConst, polyMul, polyScale } from '../fraction/poly.ts'
import { type FractionShape, type FractionTask, expanded, leaf, minus, overNode, part, plus, sumNode, taskLatex, term } from '../fraction/task.ts'
import { rat } from '../rational.ts'
import { FRACTION_BLOCKS } from './blocks.ts'
import { fractionTaskBlocks } from './fractionBlocks.ts'
import { FRACTION_COMBOS } from './fractionCombos.ts'
import { FRACTION_INDEX_CODES, FRACTION_INDEX_WIDTH } from './fractionIndex.ts'
import { FRACTION_INDEX_LEVELS } from './fractionIndexFormat.ts'
import { fractionIndexSize, fractionIndexedBlocks, fractionPool, nextFractionSeed } from './fractionPick.ts'
import { FRACTION_TEMPLATES, generateFractionTask } from './fractionTerms.ts'
import { fractionForm } from './forms.ts'
import { INDEX_ALPHABET } from './rearrangeIndexFormat.ts'
import { TERM_COMBOS } from './termCombos.ts'
import { type Level, LEVELS } from './taskNumber.ts'

// Bausteine von „Terme umformen“ (M13 Schritt 5c-1): abgelesen an der Aufgabe, Verzeichnis (scripts/fraction-index.ts),
// Ziehen nach der Auswahl

const BLOCK_IDS = new Set(FRACTION_BLOCKS.map((block) => block.id))
const STALE = 'Verzeichnis veraltet: node scripts/fraction-index.ts laufen lassen'
const LADDER = ['zahlenbrueche', 'produkte', 'ausklammern', 'zerlegen']

// --- Aufgaben von Hand ---

const x = polyAtom('x')
const c = (n: number) => polyConst(n)
const sum = (...ps: Poly[]) => ps.reduce(polyAdd)
const times = (k: number, p: Poly) => polyScale(p, rat(k))
const frac = (num: Poly, den: Poly = c(1)) => part(expanded(num), expanded(den))
const blocksOf = (template: string, shape: FractionShape) =>
  fractionTaskBlocks({ template: FRACTION_TEMPLATES.find((t) => t.id === template)!, task: { ...shape, hints: [] } as FractionTask })

describe('Bausteine einer Aufgabe von „Terme umformen“', () => {
  it('Zahlenbrüche, Buchstaben in Produkten, Ausklammern und Zerlegen: der höchste, den ein Zähler oder Nenner verlangt', () => {
    // \frac{3}{4} - \frac{1}{6}
    expect(blocksOf('baukasten-zahlen', { kind: 'sum', terms: [plus(frac(c(3), c(4))), minus(frac(c(1), c(6)))] })).toEqual(['zahlenbrueche'])
    // \frac{3}{4x^2} + \frac{5}{6x}
    expect(blocksOf('baukasten-buchstaben', { kind: 'sum', terms: [plus(frac(c(3), times(4, polyAtom('x', 2)))), plus(frac(c(5), times(6, x)))] })).toEqual(['produkte'])
    // \frac{x^2 - 9}{x + 3}: dritte binomische Formel
    expect(blocksOf('baukasten-summen', { kind: 'reduce', part: frac(sum(polyAtom('x', 2), c(-9)), sum(x, c(3))) })).toEqual(['ausklammern'])
    // \frac{x^2 + 2x + 1}{3x + 3}: erste binomische Formel, ausklammern
    expect(blocksOf('baukasten-summen', { kind: 'reduce', part: frac(sum(polyAtom('x', 2), times(2, x), c(1)), sum(times(3, x), c(3))) })).toEqual(['ausklammern'])
    // \frac{x}{x + 1} - \frac{1}{x - 1}: Summen, nichts zu zerlegen
    expect(blocksOf('baukasten-summen', { kind: 'sum', terms: [plus(frac(x, sum(x, c(1)))), minus(frac(c(1), sum(x, c(-1))))] })).toEqual(['ausklammern'])
    // \frac{x^2 - x - 6}{x - 3}: zerlegen
    expect(blocksOf('baukasten-zerlegen', { kind: 'reduce', part: frac(sum(polyAtom('x', 2), times(-1, x), c(-6)), sum(x, c(-3))) })).toEqual(['zerlegen'])
    // \frac{2x^2 - x - 3}{x + 1}: Zahl vor dem Quadrat
    expect(blocksOf('baukasten-zerlegen', { kind: 'reduce', part: frac(sum(times(2, polyAtom('x', 2)), times(-1, x), c(-3)), sum(x, c(1))) })).toEqual(['zerlegen'])
    // \frac{ax - ay + bx - by}{x - y}: in Gruppen
    const [a, b, y] = [polyAtom('a'), polyAtom('b'), polyAtom('y')]
    const groups = sum(polyMul(a, x), times(-1, polyMul(a, y)), polyMul(b, x), times(-1, polyMul(b, y)))
    expect(blocksOf('baukasten-zerlegen', { kind: 'reduce', part: frac(groups, sum(x, times(-1, y))) })).toEqual(['zerlegen'])
  })

  it('Dritte Potenzen auch in gemischten Aufgaben; ihr Zerlegen zählt wie eine binomische Formel', () => {
    // \frac{x}{x^2 - 1} : \frac{2}{x^3 - 27}
    const cube = { kind: 'quotient', left: frac(x, sum(polyAtom('x', 2), c(-1))), right: frac(c(2), sum(polyAtom('x', 3), c(-27))) } as const
    expect(blocksOf('alles-ineinander', cube)).toEqual(['ausklammern', 'dritte'])
    // \frac{5}{2x^3 + 16}: Zahl davor
    expect(blocksOf('alles-ineinander', { kind: 'reduce', part: frac(c(5), sum(times(2, polyAtom('x', 3)), c(16))) })).toEqual(['ausklammern', 'dritte'])
    // \frac{1}{x^3 - x}: x(x - 1)(x + 1) ist keine dritte Potenz; \frac{1}{x^3 - 9} lässt sich gar nicht zerlegen
    expect(blocksOf('alles-ineinander', { kind: 'reduce', part: frac(c(1), sum(polyAtom('x', 3), times(-1, x))) })).toEqual(['ausklammern'])
    expect(blocksOf('alles-ineinander', { kind: 'reduce', part: frac(c(1), sum(polyAtom('x', 3), c(-9))) })).toEqual(['ausklammern'])
  })

  it('Doppelbrüche nur, wenn ein Bruch in einem Bruch steht', () => {
    // \frac{\frac{3}{4} - \frac{1}{6}}{\frac{7}{8}}
    const double = overNode(sumNode(term(1, leaf(frac(c(3), c(4)))), term(-1, leaf(frac(c(1), c(6))))), leaf(frac(c(7), c(8))))
    expect(blocksOf('baukasten-zahlen', { kind: 'tree', root: double })).toEqual(['zahlenbrueche', 'doppelbrueche'])
    // \frac{3 + 4}{5} ist ein gewöhnlicher Bruch, \frac{0{,}75}{2} auch
    expect(blocksOf('baukasten-zahlen', { kind: 'tree', root: overNode(sumNode(term(1, leaf(frac(c(3)))), term(1, leaf(frac(c(4))))), leaf(frac(c(5)))) })).toEqual(['zahlenbrueche'])
    expect(blocksOf('baukasten-zahlen', { kind: 'tree', root: overNode(leaf(frac(c(3), c(4)), '0,75'), leaf(frac(c(2)))) })).toEqual(['zahlenbrueche'])
    // \frac{1 + \frac{1}{x}}{x}: Zähler und Nenner der Brüche sind Produkte
    expect(blocksOf('baukasten-zerlegen', { kind: 'complex', top: [plus(frac(c(1))), plus(frac(c(1), x))], bottom: [plus(frac(x))] })).toEqual(['produkte', 'doppelbrueche'])
  })

  it('Funktionen nach dem, was in der Aufgabe steht; Vorlagen mit eigenem Stoff mit ihrem Baustein', () => {
    // \frac{e^{2x} - 4}{e^x + 2}
    expect(blocksOf('baukasten-zerlegen', { kind: 'reduce', part: frac(sum(polyAtom('E', 2), c(-4)), sum(polyAtom('E'), c(2))) })).toEqual(['ausklammern', 'expln'])
    // \frac{\sin^2 x + 2\sin x}{\sin x + 2}
    const S = polyAtom('S')
    expect(blocksOf('baukasten-zerlegen', { kind: 'reduce', part: frac(sum(polyAtom('S', 2), times(2, S)), sum(S, c(2))) })).toEqual(['ausklammern', 'winkel'])
    // Partialbrüche: den Nenner zerlegen gehört dazu
    expect(blocksOf('partialbrueche', { kind: 'partial', part: frac(c(2), sum(polyAtom('x', 2), c(-1))) })).toEqual(['partialbruch'])
    // Wurzeln: \frac{1}{\sqrt{x} - 2}
    expect(blocksOf('wurzeln', { kind: 'reduce', part: frac(c(1), sum(polyAtom('R'), c(-2))) })).toEqual(['wurzeln'])
  })

  // Was die Aufgabe zeigt, passt zu ihren Bausteinen (an vielen erzeugten Aufgaben)
  it.each(LEVELS)('Bausteine passen zum Inhalt der Aufgaben in Stufe %i', (level) => {
    for (let seed = 1; seed <= (level === 5 ? 400 : 150); seed++) {
      const generated = generateFractionTask({ level, seed })
      const blocks = fractionTaskBlocks(generated)
      const latex = taskLatex(generated.task)
      const label = `${level}-${seed}: ${latex} ${blocks.join('+')}`
      expect(blocks.length, label).toBeGreaterThan(0)
      for (const id of blocks) expect(BLOCK_IDS.has(id), label).toBe(true)
      expect(blocks.filter((id) => LADDER.includes(id)).length, label).toBeLessThanOrEqual(1)
      expect(blocks.includes('wurzeln'), label).toBe(latex.includes('\\sqrt'))
      expect(blocks.includes('komplex'), label).toBe(latex.includes('\\mathrm{i}'))
      expect(blocks.includes('hyperbel'), label).toBe(/\\(sinh|cosh)/.test(latex))
      expect(blocks.includes('winkel'), label).toBe(/\\(sin|cos)(?!h)/.test(latex))
      expect(blocks.includes('expln'), label).toBe(/e\^|\\ln/.test(latex))
      expect(blocks.includes('grenzwert'), label).toBe(latex.includes('\\lim'))
      expect(blocks.includes('teleskop'), label).toBe(latex.includes('\\sum'))
      expect(blocks.includes('partialbruch'), label).toBe(generated.task.kind === 'partial')
      // Zahlenbrüche: kein Buchstabe, kein Baustein (Befehle wie \\frac und \\cdot zählen nicht)
      expect(blocks.includes('zahlenbrueche'), label).toBe(!/[a-z]/.test(latex.replace(/\\[a-z]+/g, '').replace(/\\./g, '')))
      if (generated.task.kind === 'nested') expect(blocks, label).toContain('doppelbrueche')
      // Summe oder Differenz dritter Potenzen ohne Zahl davor (beim Grenzwert gehört das Zerlegen zum Grenzwert)
      const cube = /(^|[{(] ?)([a-z]\^\{3\} [+-] (1|8|27|64|125|[a-z]\^\{3\})|(1|8|27|64|125) [+-] [a-z]\^\{3\})(?= ?[})])/
      if (cube.test(latex) && !blocks.includes('grenzwert')) expect(blocks, label).toContain('dritte')
      if (blocks.includes('dritte')) expect(latex, label).toContain('^{3}')
    }
  })
})

describe('Verzeichnis der Aufgaben von „Terme umformen“ nach Bausteinen', () => {
  it('ist vollständig und lesbar: je Stufe so viele Nummern wie vorgesehen, nur bekannte Bausteine, jede Kombination genutzt', () => {
    for (const level of LEVELS) {
      const combos = FRACTION_COMBOS[level]
      expect(new Set(combos).size, `Stufe ${level}`).toBe(combos.length)
      for (const combo of combos) for (const id of combo.split('+')) expect(BLOCK_IDS.has(id), combo).toBe(true)
      const width = FRACTION_INDEX_WIDTH[level]
      expect(FRACTION_INDEX_CODES[level].length, STALE).toBe(FRACTION_INDEX_LEVELS[level] * width)
      expect([...FRACTION_INDEX_CODES[level]].every((ch) => INDEX_ALPHABET.includes(ch))).toBe(true)
      expect(fractionIndexSize(level)).toBe(FRACTION_INDEX_LEVELS[level])
      const used = new Set(Array.from({ length: fractionIndexSize(level) }, (_, i) => fractionIndexedBlocks(level, i + 1)!.join('+')))
      expect([...used].sort(), `Stufe ${level}`).toEqual([...combos].sort())
    }
    expect(fractionIndexedBlocks(1, 0)).toBeNull()
    expect(fractionIndexedBlocks(1, FRACTION_INDEX_LEVELS[1] + 1)).toBeNull()
  })

  // Stichprobe: Ändert sich der Baukasten oder die Bruch-Engine, passt das Verzeichnis nicht mehr
  it.each(LEVELS)('stimmt in Stufe %i mit den Aufgaben überein (Stichprobe)', (level) => {
    const step = Math.ceil(FRACTION_INDEX_LEVELS[level] / 100)
    for (let seed = 1; seed <= FRACTION_INDEX_LEVELS[level]; seed += step) {
      expect(fractionTaskBlocks(generateFractionTask({ level, seed })), `${STALE} (${level}-${seed})`).toEqual(fractionIndexedBlocks(level, seed))
    }
  })

  it('jeder Baustein kommt in mindestens einer Stufe allein vor (die Seite der Tätigkeit kann ihn mit „nur“ üben)', () => {
    for (const block of FRACTION_BLOCKS) {
      if (block.id === 'doppelbrueche') continue
      // seit M13 Schritt 5c-2a mit den Potenzgesetzen (eigene Engine, in jeder Stufe allein)
      expect(LEVELS.some((level) => TERM_COMBOS[level].includes(block.id)), block.id).toBe(true)
    }
  })
})

describe('Neue Aufgabe von „Terme umformen“ zu angekreuzten Bausteinen', () => {
  const only = (...ids: string[]) => new Set(ids)
  const actual = (level: Level, seed: number) => fractionTaskBlocks(generateFractionTask({ level, seed }))
  let n = 0
  const random = () => ((n = (n * 9301 + 49297) % 233280) / 233280)

  it('nimmt nur Aufgaben, deren Bausteine alle angekreuzt sind (auch die Aufgabe selbst, nicht nur das Verzeichnis)', () => {
    for (let i = 0; i < 30; i++) expect(actual(5, nextFractionSeed(5, only('hyperbel'), random))).toEqual(['hyperbel'])
    const terms = only('ausklammern', 'zerlegen')
    for (let i = 0; i < 30; i++) for (const id of actual(4, nextFractionSeed(4, terms, random))) expect(terms.has(id)).toBe(true)
    const mix = only('ausklammern', 'doppelbrueche', 'wurzeln', 'partialbruch')
    for (let i = 0; i < 30; i++) for (const id of actual(5, nextFractionSeed(5, mix, random))) expect(mix.has(id)).toBe(true)
  })

  it('passt jede Kombination der Stufe, eine beliebige Nummer wie vor den Bausteinen', () => {
    const seeds = Array.from({ length: 20 }, () => nextFractionSeed(3, only('ausklammern')))
    expect(seeds.some((seed) => seed > FRACTION_INDEX_LEVELS[3])).toBe(true)
    for (const seed of seeds) expect(actual(3, seed)).toEqual(['ausklammern'])
    for (let i = 0; i < 10; i++) expect(Number.isInteger(nextFractionSeed(5))).toBe(true)
  })

  it('ohne passende Aufgabe eine beliebige Nummer (die Seiten sperren den Knopf vorher)', () => {
    expect(fractionPool(3, only('zahlenbrueche'))).toEqual([])
    expect(fractionPool(1, only('partialbruch'))).toEqual([])
    expect(Number.isInteger(nextFractionSeed(1, only('partialbruch')))).toBe(true)
  })

  // Abwechslung, wenn nur ein Baustein angekreuzt ist (Kennzahlen aus docs/PLAN-M2b.md: unter 200 Aufgaben mindestens 100
  // Formen, keine über 3 %). Die Vorlagen der Stufe 5 mit eigenem Stoff sind für die Mischung der Stufe gebaut; allein
  // haben einige wenige Formen. Für sie gilt vorerst die heutige Zahl als Untergrenze (eigene Aufgaben je Baustein:
  // docs/PLAN-M13.md, Schritt 5c, „Grenzen“).
  const NARROW: Readonly<Record<string, number>> = { dritte: 100, wurzeln: 75, expln: 55, winkel: 25, hyperbel: 10, partialbruch: 95, diffquot: 2, teleskop: 25, grenzwert: 120, komplex: 110 }
  it.each(LEVELS)('Abwechslung je Baustein allein in Stufe %i', (level) => {
    for (const block of FRACTION_BLOCKS) {
      const pool = fractionPool(level, only(block.id))
      if (pool.length === 0) continue
      const count = Math.min(200, pool.length)
      const forms = new Map<string, number>()
      for (let i = 0; i < count; i++) {
        const form = fractionForm({ level, seed: pool[Math.floor((i * pool.length) / count)] })
        forms.set(form, (forms.get(form) ?? 0) + 1)
      }
      const label = `Stufe ${level}, ${block.id}: ${forms.size} Formen unter ${count}`
      if (Object.hasOwn(NARROW, block.id)) {
        expect(forms.size, label).toBeGreaterThanOrEqual(NARROW[block.id])
        continue
      }
      expect(forms.size, label).toBeGreaterThanOrEqual(100)
      expect(Math.max(...forms.values()), label).toBeLessThanOrEqual(6)
    }
  })
})
