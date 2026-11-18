import { factorize } from '../fraction/factor.ts'
import { isRootAtom } from '../fraction/frac.ts'
import { type Poly, atomsOf, monomialContent, polyDivideExact, primitivePart } from '../fraction/poly.ts'
import { rat } from '../rational.ts'
import { type FractionTask, type Part, type Shown, type Signed, type TreeNode, isWhole } from '../fraction/task.ts'
import { FRACTION_BLOCKS } from './blocks.ts'
import type { GeneratedFractionTask } from './fractionTerms.ts'

// Bausteine einer Aufgabe der Tätigkeit „Terme umformen“ (M13 Schritt 5c-1), abgelesen an der Aufgabe selbst, wie
// rearrangeBlocks.ts beim Umstellen. Die Aufgaben und ihre Nummern bleiben, wie sie sind; das Verzeichnis
// (scripts/fraction-index.ts) merkt sich die Bausteine der Nummern 1 bis N.
//
// - Vorlagen der Stufe 5 mit eigenem Stoff (Partialbrüche, Grenzwerte, Wurzeln …) haben ihren Baustein. Was erst beim
//   Lösen entsteht, gehört zu ihm (beim Grenzwert zerlegen und kürzen, bei den Partialbrüchen den Nenner zerlegen).
// - Alle anderen Aufgaben haben genau einen der vier Bausteine „Zahlenbrüche“, „Buchstaben in Produkten“, „Ausklammern
//   und binomische Formeln“, „Zerlegen“: den höchsten, den ein Zähler oder Nenner der Aufgabe verlangt.
// - Dazu „Doppelbrüche“, wenn ein Bruch in einem Bruch steht, „Dritte Potenzen“ bei einer Summe oder Differenz zweier dritter
//   Potenzen (sie zählt in der Leiter wie eine binomische Formel) und die Bausteine der Funktionen, die in der Aufgabe stehen
//   (e hoch x und ln x, sin und cos, sinh und cosh, Wurzeln, i).

// Vorlagen mit eigenem Baustein (Ids aus fractionTerms.ts); e-und-ln hat keinen eigenen, dort zählen e^x, ln x, sin, cos
const OWN_BLOCK: Readonly<Record<string, string | null>> = {
  differenzenquotient: 'diffquot',
  'dritte-potenzen': 'dritte',
  wurzeln: 'wurzeln',
  winkelfunktionen: 'winkel',
  'e-und-ln': null,
  hyperbelfunktionen: 'hyperbel',
  partialbrueche: 'partialbruch',
  'komplexe-zahlen': 'komplex',
  grenzwerte: 'grenzwert',
  teleskopsummen: 'teleskop',
}

// --- Zähler und Nenner der Aufgabe ---

const shownPolys = (s: Shown): Poly[] => {
  switch (s.form) {
    case 'expanded':
      return [s.poly]
    case 'factored':
      return s.factored.factors.map((f) => f.poly)
    case 'binomial':
      return [s.base, s.minus]
  }
}

const partPolys = (p: Part): Poly[] => [...shownPolys(p.num), ...shownPolys(p.den)]
const signedPolys = (terms: readonly Signed[]): Poly[] => terms.flatMap((t) => partPolys(t.part))

function treeParts(n: TreeNode): Part[] {
  switch (n.kind) {
    case 'leaf':
      return [n.part]
    case 'sum':
      return n.terms.flatMap((t) => treeParts(t.node))
    default:
      return [...treeParts(n.left), ...treeParts(n.right)]
  }
}

function taskPolys(t: FractionTask): Poly[] {
  switch (t.kind) {
    case 'reduce':
    case 'partial':
      return partPolys(t.part)
    case 'sum':
    case 'imaginary':
      return signedPolys(t.terms)
    case 'product':
    case 'quotient':
      return [...partPolys(t.left), ...partPolys(t.right)]
    case 'complex':
      return [...signedPolys(t.top), ...signedPolys(t.bottom)]
    case 'mixed':
      return [...signedPolys(t.left), ...signedPolys(t.right)]
    case 'nested':
      return [...signedPolys(t.top), ...signedPolys(t.bottom), ...signedPolys(t.inner.top), ...signedPolys(t.inner.bottom)]
    case 'tree':
      return treeParts(t.root).flatMap(partPolys)
    case 'limit':
      return taskPolys(t.inner)
    case 'telescope':
      return partPolys(t.summand)
  }
}

// --- Doppelbrüche ---

// Steht unter einem Bruchstrich ein Bruch (oder ein „geteilt durch“)? Ganze Zahlen und Terme ohne Bruch zählen nicht,
// Dezimalzahlen auch nicht (0,75 über 2 ist kein Doppelbruch).
function holdsFraction(n: TreeNode): boolean {
  switch (n.kind) {
    case 'leaf':
      return !n.decimal && !isWhole(n.part)
    case 'sum':
      return n.terms.some((t) => holdsFraction(t.node))
    case 'product':
      return holdsFraction(n.left) || holdsFraction(n.right)
    default:
      return true
  }
}

function hasDoubleFraction(n: TreeNode): boolean {
  switch (n.kind) {
    case 'leaf':
      return false
    case 'sum':
      return n.terms.some((t) => hasDoubleFraction(t.node))
    case 'over':
      return holdsFraction(n.left) || holdsFraction(n.right) || hasDoubleFraction(n.left) || hasDoubleFraction(n.right)
    default:
      return hasDoubleFraction(n.left) || hasDoubleFraction(n.right)
  }
}

const anyFraction = (terms: readonly Signed[]) => terms.some((t) => !isWhole(t.part))

function isDoubleFraction(t: FractionTask): boolean {
  switch (t.kind) {
    case 'complex':
      return anyFraction(t.top) || anyFraction(t.bottom)
    case 'nested':
      return true
    case 'tree':
      return hasDoubleFraction(t.root)
    case 'limit':
      return isDoubleFraction(t.inner)
    default:
      return false
  }
}

// --- Terme: Zahlen, Produkte, Summen, Zerlegen ---

const TERM_LADDER = ['zahlenbrueche', 'produkte', 'ausklammern', 'zerlegen'] as const

// Zwei Summanden derselben Buchstaben mit Gegenzeichen: u + v und u − v (dritte binomische Formel)
function isConjugatePair(a: Poly, b: Poly): boolean {
  if (a.length !== 2 || b.length !== 2) return false
  const key = (p: Poly) => p.map((term) => JSON.stringify(term.mono)).join('|')
  if (key(a) !== key(b)) return false
  const ratio = (i: number) => Number(a[i].coef.n) * Number(b[i].coef.d) / (Number(a[i].coef.d) * Number(b[i].coef.n))
  return (ratio(0) === 1 && ratio(1) === -1) || (ratio(0) === -1 && ratio(1) === 1)
}

// Summe oder Differenz zweier dritter Potenzen wie x³ − 27, 8a³ + 1 oder x³ + y³ (auch mit Zahl und Potenz davor wie
// 2x³ − 16): zerlegt mit a³ ± b³ = (a ± b)(a² ∓ ab + b²)
const isCube = (n: bigint) => {
  const abs = n < 0n ? -n : n
  const root = BigInt(Math.round(Math.cbrt(Number(abs))))
  return root * root * root === abs
}

function isCubeSum(p: Poly): boolean {
  if (p.length !== 2) return false
  const rest = polyDivideExact(primitivePart(p), [{ mono: monomialContent(p), coef: rat(1) }])
  if (!rest || rest.length !== 2 || rest.every((t) => t.mono.length === 0)) return false
  return rest.every((t) => t.mono.every(([, e]) => e % 3 === 0) && isCube(t.coef.n) && isCube(t.coef.d))
}

// Was verlangt ein Zähler oder Nenner? Summen ausklammern bzw. mit einer binomischen Formel zerlegen („ausklammern“) oder
// in mehrere Faktoren zerlegen, die keine binomische Formel sind (Zahl vor dem Quadrat, zwei Buchstaben, Gruppen).
function termStep(p: Poly, hints: readonly Poly[]): (typeof TERM_LADDER)[number] {
  if (atomsOf(p).length === 0) return 'zahlenbrueche'
  if (p.length < 2) return 'produkte'
  if (isCubeSum(p)) return 'ausklammern'
  const sums = factorize(p, hints).factors.filter((f) => f.poly.length >= 2)
  const count = sums.reduce((n, f) => n + f.exp, 0)
  if (count <= 1) return 'ausklammern'
  // (u ± v)² bzw. (u + v)(u − v)
  if (sums.length === 1 && count === 2 && sums[0].poly.length === 2) return 'ausklammern'
  if (sums.length === 2 && count === 2 && isConjugatePair(sums[0].poly, sums[1].poly)) return 'ausklammern'
  return 'zerlegen'
}

function termBlock(t: FractionTask): (typeof TERM_LADDER)[number] {
  let best = 0
  for (const p of taskPolys(t)) best = Math.max(best, TERM_LADDER.indexOf(termStep(p, t.hints)))
  return TERM_LADDER[best]
}

// --- Funktionen in der Aufgabe ---

function atomBlocks(t: FractionTask): string[] {
  const atoms = new Set(taskPolys(t).flatMap(atomsOf))
  const has = (...ids: string[]) => ids.some((id) => atoms.has(id))
  return [
    ...(has('E', 'L') ? ['expln'] : []),
    ...(has('S', 'C') ? ['winkel'] : []),
    ...(has('SH', 'CH') ? ['hyperbel'] : []),
    ...([...atoms].some(isRootAtom) ? ['wurzeln'] : []),
    ...(atoms.has('i') ? ['komplex'] : []),
  ]
}

// Bausteine der Aufgabe in der Reihenfolge von FRACTION_BLOCKS
export function fractionTaskBlocks(generated: Pick<GeneratedFractionTask, 'template' | 'task'>): string[] {
  const { template, task } = generated
  const own = Object.hasOwn(OWN_BLOCK, template.id)
  const found = new Set<string>([...atomBlocks(task), ...(isDoubleFraction(task) ? ['doppelbrueche'] : [])])
  if (own) {
    const block = OWN_BLOCK[template.id]
    if (block) found.add(block)
  } else {
    found.add(termBlock(task))
    if (taskPolys(task).some(isCubeSum)) found.add('dritte')
  }
  return FRACTION_BLOCKS.map((b) => b.id).filter((id) => found.has(id))
}
