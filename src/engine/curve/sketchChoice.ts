import type { GraphView } from '../analysis/graph.ts'
import { type Poly, lead, polyValue } from '../analysis/signChart.ts'
import { type Rng } from '../random/rng.ts'
import { type Rational, rat, ratDiv, ratNeg, ratToNumber } from '../rational.ts'
import { type Asymptote, asymptoteLatex, asymptoteOf } from './asymptote.ts'
import { type Analysis, type RationalFn, analyze, fnValue, ratLatex, reducedValue, samePoly } from './rationalFn.ts'
import { type SketchFigure, asyCrossings, sketchView, traceCurve } from './sketch.ts'
import { type SignPoint, rightSign, schemeOf, signPoints } from './signScheme.ts'

// Skizze wählen (M13 Schritt 6b-3, Frage „Skizze“ der Tätigkeit „Funktion untersuchen“ und Teil e) der Klausuraufgabe 1): vier
// Skizzen im selben Ausschnitt, eine ist der Graph von f, drei zeigen je einen typischen Fehler beim Skizzieren. Jede falsche Skizze
// ist selbst ein stimmiger Graph (dieselbe Asymptote, dieselben Stellen), nur ein Merkmal ist falsch:
// - mirror: überall auf der falschen Seite der x-Achse (−f, Vorzeichen des Leitterms falsch)
// - flip: zwei benachbarte Stellen (Nullstellen oder Pole) mit der falschen Art (gerade statt ungerade Ordnung oder umgekehrt), also
//   ein Feld des Vorzeichenschemas auf der falschen Seite. Nur in kleinen Umgebungen der beiden Stellen anders gerechnet (Faktor
//   s(t) bzw. 1/s(t), außerhalb genau ±1), daher außen genau f: Asymptote und Annäherung bleiben.
// - hole-pole: hebbare Lücke als Pol 2. Ordnung (Faktor 1/s(t)²; Vorzeichen bleiben)
// - side: an einem Ende auf der falschen Seite der Asymptote (dort an der Asymptote gespiegelt: h − (f − h); nur, wenn die Kurve
//   dabei auf derselben Seite der x-Achse bleibt)
// - line: außen nähert sich die Kurve einer falschen Asymptote (typische Fehler beim Gradvergleich, Leitkoeffizienten falsch herum,
//   schräg ohne Polynomdivision): f + (h_falsch − h)·φ, φ = 0 bei allen Stellen, 1 an den Rändern; nur, wenn die Kurve dabei auf
//   derselben Seite der x-Achse bleibt und die falsche Gerade im Bild liegt
// Hier stehen die Daten (exakt bzw. als Zahlen für die Umgebungen); Kurve und Ausschnitt rechnet choiceFigure erst beim Zeigen.

export type FlipPoint = { readonly at: number; readonly kind: 'zero' | 'pole'; readonly order: number; readonly to: number; readonly eps: number }
export type SketchVariant =
  | { readonly kind: 'right' }
  | { readonly kind: 'mirror'; readonly rule: 'unt-sketch-sign' }
  | { readonly kind: 'flip'; readonly rule: 'unt-sketch-zero-order' | 'unt-sketch-pole-order' | 'unt-sketch-field'; readonly points: readonly [FlipPoint, FlipPoint] }
  | { readonly kind: 'hole-pole'; readonly rule: 'unt-removable-as-pole'; readonly at: number; readonly eps: number }
  // end: rechts (1) oder links (−1); zwischen from und to dreht sich die Kurve auf die andere Seite der Asymptote
  | { readonly kind: 'side'; readonly rule: 'unt-asy-side'; readonly end: 1 | -1; readonly from: number; readonly to: number }
  // coefs: die falsche Asymptote (aufsteigend, Kommazahlen), latex „y = …“; left, right: Übergang an den Enden (from innen, to außen)
  | { readonly kind: 'line'; readonly rule: 'unt-asy-degree' | 'unt-asy-inverted' | 'unt-asy-lead-only'; readonly coefs: readonly number[]; readonly latex: string; readonly left: Ends; readonly right: Ends }
type Ends = { readonly from: number; readonly to: number }
export type SketchChoice = { readonly fn: RationalFn; readonly variant: SketchVariant }

// Fehler der Skizzen (curveErrorRules.ts)
export const SKETCH_RULES = ['unt-sketch-sign', 'unt-sketch-zero-order', 'unt-sketch-pole-order', 'unt-sketch-field', 'unt-removable-as-pole', 'unt-asy-side', 'unt-asy-degree', 'unt-asy-inverted', 'unt-asy-lead-only'] as const

// ---------------------------------------------------------------- Kurve einer Skizze

// s(t) = t(3 − t²)/2 für |t| < 1, sonst das Vorzeichen von t: stetig differenzierbar, bei 0 wie 1,5·t
export const blend = (t: number) => (Math.abs(t) >= 1 ? Math.sign(t) : (t * (3 - t * t)) / 2)
export const smooth = (u: number) => {
  const v = Math.min(1, Math.max(0, u))
  return v * v * (3 - 2 * v)
}

// Faktor an einer Stelle mit geänderter Ordnung: s hebt die Ordnung einer Nullstelle um 1 (senkt die eines Pols), 1/s umgekehrt
function flipFactor(p: FlipPoint, x: number): number {
  const s = blend((x - p.at) / p.eps)
  return (p.kind === 'zero') === p.to > p.order ? s : 1 / s
}

// Wert der Skizze an der Stelle x (Kommazahlen); an Polen nicht endlich
export function variantValue(fn: RationalFn, variant: SketchVariant, x: number, red = analyze(fn).reduced, asy: Asymptote | null = asymptoteOf(fn)): number {
  const f = fnValue(red, x)
  switch (variant.kind) {
    case 'right':
      return f
    case 'mirror':
      return -f
    case 'flip': {
      // an einer Nullstelle selbst bleibt der Wert 0 (die neue Ordnung ist mindestens 1)
      if (variant.points.some((p) => p.kind === 'zero' && Math.abs(x - p.at) < 1e-12)) return 0
      return f * flipFactor(variant.points[0], x) * flipFactor(variant.points[1], x)
    }
    case 'hole-pole': {
      const s = blend((x - variant.at) / variant.eps)
      return f / (s * s)
    }
    case 'side': {
      const h = asy ? polyValue(asy.h, x) : 0
      const tau = 1 - 2 * smooth((x - variant.from) / (variant.to - variant.from))
      return h + (f - h) * tau
    }
    case 'line': {
      const h = asy ? polyValue(asy.h, x) : 0
      const wrong = variant.coefs.reduceRight((acc, c) => acc * x + c, 0)
      const phi = Math.max(smooth((x - variant.right.from) / (variant.right.to - variant.right.from)), smooth((x - variant.left.from) / (variant.left.to - variant.left.from)))
      return f + (wrong - h) * phi
    }
  }
}

export type ChoiceFigure = SketchFigure & {
  // Asymptote der Skizze (Koeffizienten aufsteigend), hebbare Lücken als Kringel, Bereich, in dem die Skizze falsch ist (rot, wenn
  // sie gewählt wurde)
  readonly asymptote: readonly number[]
  readonly holes: readonly { readonly at: number; readonly value: number }[]
  readonly wrong: readonly { readonly from: number; readonly to: number }[]
}

// Skizze im gemeinsamen Ausschnitt (der von f, also für alle vier gleich)
export function choiceFigure(choice: SketchChoice): ChoiceFigure {
  const { fn, variant } = choice
  const an = analyze(fn)
  const asy = asymptoteOf(fn, an)
  const { view, poles: fPoles } = sketchView(fn, true)
  const poles = variant.kind === 'hole-pole' ? [...fPoles, variant.at].sort((a, b) => a - b) : fPoles
  const at = (x: number) => variantValue(fn, variant, x, an.reduced, asy)
  const dense = variant.kind === 'flip' ? variant.points.map((p) => p.at) : []
  const h = asy ? asy.h.map(ratToNumber) : [0]
  const holes = an.gaps.filter((g) => g.kind === 'hebbar' && !(variant.kind === 'hole-pole' && variant.at === g.at)).map((g) => ({ at: g.at, value: at(g.at) }))
  return {
    view,
    poles,
    ...traceCurve(at, poles, view, dense),
    asymptote: variant.kind === 'mirror' ? h.map((c) => -c) : variant.kind === 'line' ? variant.coefs : h,
    holes,
    wrong: wrongRanges(variant, view),
  }
}

function wrongRanges(v: SketchVariant, view: GraphView): { from: number; to: number }[] {
  const minWidth = (view.x1 - view.x0) * 0.05
  const around = (a: number, r: number) => ({ from: a - Math.max(r, minWidth), to: a + Math.max(r, minWidth) })
  switch (v.kind) {
    case 'right':
      return []
    case 'mirror':
      return [{ from: view.x0, to: view.x1 }]
    case 'flip':
      return [{ from: v.points[0].at, to: v.points[1].at }]
    case 'hole-pole':
      return [around(v.at, v.eps)]
    case 'side':
      return [v.end > 0 ? { from: v.from, to: view.x1 } : { from: view.x0, to: v.from }]
    case 'line':
      return [
        { from: view.x0, to: v.left.from },
        { from: v.right.from, to: view.x1 },
      ]
  }
}

// ---------------------------------------------------------------- Merkmale einer Skizze (exakt)

export type SketchFeatures = {
  // Stellen von links nach rechts (Nullstellen und Pole mit Ordnung, hebbare Lücken mit dem Wert ihres Kringels)
  readonly points: readonly ({ readonly at: number; readonly kind: 'zero' | 'pole'; readonly order: number } | { readonly at: number; readonly kind: 'hole'; readonly value: Rational })[]
  // Vorzeichen in den Feldern zwischen den Stellen (eins mehr als Stellen), von links nach rechts
  readonly signs: readonly (1 | -1)[]
  // Asymptote (LaTeX „y = …“) und Seiten der Annäherung
  readonly asymptoteLatex: string
  readonly right: 1 | -1
  readonly left: 1 | -1
}

const neg = (s: 1 | -1): 1 | -1 => (s > 0 ? -1 : 1)

export function sketchFeatures(fn: RationalFn, variant: SketchVariant, an: Analysis = analyze(fn)): SketchFeatures {
  const asy = asymptoteOf(fn, an)
  if (!asy) throw new Error('Skizze nur mit Asymptote')
  const scheme = schemeOf(signPoints(fn, an), rightSign(fn))
  let points: SketchFeatures['points'] = scheme.points.map((p) =>
    p.mark === 'H' ? { at: p.at, kind: 'hole' as const, value: reducedValue(fn, p.at)! } : { at: p.at, kind: p.mark === 'N' ? ('zero' as const) : ('pole' as const), order: p.order },
  )
  let signs = [...scheme.signs]
  let h = asy.h
  let { right, left } = asy
  const holeValue = (k: number, flip: boolean) => {
    const p = points[k]
    return p.kind === 'hole' && flip ? { ...p, value: ratNeg(p.value) } : p
  }
  if (variant.kind === 'mirror') {
    signs = signs.map(neg)
    points = points.map((_, k) => holeValue(k, true))
    h = h.map(ratNeg)
    right = neg(right)
    left = neg(left)
  } else if (variant.kind === 'flip') {
    const [a, b] = variant.points
    points = points.map((p, k) => (p.at === a.at ? { ...p, order: a.to } : p.at === b.at ? { ...p, order: b.to } : holeValue(k, p.at > a.at && p.at < b.at))) as SketchFeatures['points']
    signs = signs.map((s, k) => {
      // Feld k liegt zwischen Stelle k − 1 und Stelle k
      const lo = k === 0 ? -Infinity : scheme.points[k - 1].at
      return lo >= a.at && lo < b.at ? neg(s) : s
    })
  } else if (variant.kind === 'hole-pole') {
    points = points.map((p) => (p.at === variant.at ? { at: p.at, kind: 'pole' as const, order: 2 } : p))
  } else if (variant.kind === 'side') {
    if (variant.end > 0) right = neg(right)
    else left = neg(left)
  }
  // falsche Asymptote: außen dieselben Seiten wie bei f (der Abstand zur falschen Geraden ist dort f − h)
  return { points, signs, asymptoteLatex: variant.kind === 'line' ? variant.latex : asymptoteLatex(h), right, left }
}

const dir = (s: 1 | -1) => (s > 0 ? 'oben' : 'unten')
const side = (s: 1 | -1) => (s > 0 ? 'von oben' : 'von unten')

// Beschreibung in Worten (für Vorlesehilfen und als Text der Antwort in der Klausur); zwei verschiedene Skizzen haben nie dieselbe
export function describeSketch(f: SketchFeatures): string {
  const parts = f.points.map((p, k) => {
    if (p.kind === 'hole') return `Loch bei $\\left(${p.at} \\mid ${ratLatex(p.value)}\\right)$`
    const [l, r] = [f.signs[k], f.signs[k + 1]]
    if (p.kind === 'zero') return `bei $x = ${p.at}$ ${l === r ? 'berührt sie die $x$-Achse' : 'geht sie durch die $x$-Achse'}`
    return `am Pol $x = ${p.at}$ ${l === r ? `beide Äste nach ${dir(l)}` : `links nach ${dir(l)}, rechts nach ${dir(r)}`}`
  })
  const asy = `Asymptote $ {${f.asymptoteLatex}}$, rechts ${side(f.right)}, links ${side(f.left)}`
  return `Skizze: ${[...parts, asy].join('; ')}`
}

// Beschreibung einer Skizze für Vorlesehilfen: ohne LaTeX-Befehle (Brüche als a/b, Klammern, Betragsstrich) (Fund der unabhängigen Prüfung)
export function sketchLabel(content: string): string {
  // seit 8b-2b auch Grenzwerte und Zahlen mit e (Skizzen bei e und ln)
  let s = content.replace(/\$/g, '').replace(/\\left|\\right/g, '').replace(/\\mid/g, '|').replace(/\\,|\\ /g, ' ').replace(/\\cdot/g, '·').replace(/\\to/g, '→').replace(/\\infty/g, '∞').replace(/\\sqrt/g, '√')
  // Hochzahlen und Wurzeln ohne geschweifte Klammern (e^{2} → e^2, √{e} → √e, länger in runden Klammern), von innen nach außen, damit
  // auch Brüche wie \frac{1}{e^{2}} zu 1/e^2 werden
  const plain = (e: string) => (e.length > 1 ? `(${e})` : e)
  for (let i = 0; i < 4 && /\\frac|\^\{|√\{/.test(s); i++)
    s = s
      .replace(/\^\{([^{}]*)\}/g, (_, e: string) => `^${plain(e)}`)
      .replace(/√\{([^{}]*)\}/g, (_, e: string) => `√${plain(e)}`)
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2')
  return s.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim()
}

// ---------------------------------------------------------------- falsche Skizzen

// Anteil der Höhe, um den sich eine falsche Skizze mindestens sichtbar unterscheidet
export const VISIBLE_SHARE = 0.15
const EPS_SHARE = 0.45
const EPS_MAX = 0.08

const ruleOfFlip = (a: SignPoint, b: SignPoint): Extract<SketchVariant, { kind: 'flip' }>['rule'] =>
  a.mark === 'N' && b.mark === 'N' ? 'unt-sketch-zero-order' : a.mark === 'P' && b.mark === 'P' ? 'unt-sketch-pole-order' : 'unt-sketch-field'

// Alle falschen Skizzen, die stimmig und deutlich anders sind
export function sketchCandidates(fn: RationalFn, an: Analysis = analyze(fn)): SketchVariant[] {
  const asy = asymptoteOf(fn, an)
  if (!asy) return []
  const { view } = sketchView(fn, true)
  const w = view.x1 - view.x0
  const Y = view.y1
  const pts = signPoints(fn, an)
  const all = pts.map((p) => p.at)
  const epsAt = (a: number) => Math.min(EPS_SHARE * Math.min(...all.filter((b) => b !== a).map((b) => Math.abs(b - a)), Infinity), EPS_MAX * w)
  const out: SketchVariant[] = [{ kind: 'mirror', rule: 'unt-sketch-sign' }]
  const red = an.reduced
  const f = (x: number) => fnValue(red, x)
  // zwei benachbarte Nullstellen bzw. Pole (hebbare Lücken dazwischen zählen nicht): Im Feld dazwischen muss ein Stück Kurve gut zu
  // sehen sein (nicht nur ein Ast ganz außerhalb des Bilds, dessen Pfeil dann die Seite wechselte)
  const np = pts.filter((p) => p.mark !== 'H')
  for (let k = 0; k + 1 < np.length; k++) {
    const [a, b] = [np[k], np[k + 1]]
    const flip = (p: SignPoint): FlipPoint => ({ at: p.at, kind: p.mark === 'N' ? 'zero' : 'pole', order: p.order, to: p.order === 1 ? 2 : p.order - 1, eps: epsAt(p.at) })
    const [fa, fb] = [flip(a), flip(b)]
    const xs = samples(a.at + fa.eps, b.at - fb.eps, 120)
    const visible = xs.some((x) => Math.abs(f(x)) >= VISIBLE_SHARE * Y && Math.abs(f(x)) <= 0.95 * Y)
    if (visible) out.push({ kind: 'flip', rule: ruleOfFlip(a, b), points: [fa, fb] })
  }
  // hebbare Lücke als Pol (nur mit einem Wert ungleich 0: sonst wäre es dort kein Pol)
  for (const g of an.gaps) {
    if (g.kind !== 'hebbar') continue
    const v = reducedValue(fn, g.at)
    if (v && v.n !== 0n) out.push({ kind: 'hole-pole', rule: 'unt-removable-as-pole', at: g.at, eps: epsAt(g.at) })
  }
  // an einem Ende auf der falschen Seite der Asymptote (nicht bei y = 0: dort hieße das, die Kurve liegt auf der falschen Seite der
  // x-Achse, also eine Nullstelle zu viel)
  // jenseits aller Stellen und aller Stellen, an denen f die Asymptote kreuzt
  const inner = [...all, ...asyCrossings(asy), ...(all.length === 0 ? [0] : [])]
  const ends = (end: 1 | -1): Ends => {
    const last = end > 0 ? Math.max(...inner) : Math.min(...inner)
    const span = (end > 0 ? view.x1 : view.x0) - last
    return { from: last + 0.1 * span, to: last + 0.7 * span }
  }
  // außen bleibt die Kurve auf derselben Seite der x-Achse wie f: im Bild deutlich weg von ihr, jenseits des Bilds bis ±10⁴-mal so weit
  // draußen nie auf der anderen Seite (sonst hätte die Skizze dort eine Nullstelle mehr, etwa bei schräger Asymptote und falscher
  // waagrechter; Fund der unabhängigen Prüfung)
  const sameSide = (g: (x: number) => number, from: number, edge: number) => {
    const out = edge > from ? 1 : -1
    const far = Array.from({ length: 41 }, (_, k) => edge + out * (view.x1 - view.x0) * (Math.pow(10, k / 10) - 1))
    return samples(from, edge, 120).every((x) => Math.sign(g(x)) === Math.sign(f(x)) && Math.abs(g(x)) > 0.02 * Y) && far.every((x) => Math.sign(g(x)) === Math.sign(f(x)) && g(x) !== 0)
  }
  if (asy.kind !== 'null') {
    for (const end of [1, -1] as const) {
      const edge = end > 0 ? view.x1 : view.x0
      const variant: SketchVariant = { kind: 'side', rule: 'unt-asy-side', end, ...ends(end) }
      const g = (x: number) => variantValue(fn, variant, x, red, asy)
      // am Rand sichtbar anders und im Bild
      const apart = 2 * Math.abs(f(edge) - polyValue(asy.h, edge)) >= VISIBLE_SHARE * Y
      if (sameSide(g, variant.from, edge) && apart && Math.abs(g(edge)) <= 0.92 * Y) out.push(variant)
    }
  }
  // falsche Asymptoten wie die typischen Fehler der Frage „Asymptote für x gegen unendlich“
  const ab = ratDiv(lead(asy.num), lead(asy.den))
  const lines: [Poly, Extract<SketchVariant, { kind: 'line' }>['rule']][] =
    asy.kind === 'null'
      ? [[[ab], 'unt-asy-degree']]
      : asy.kind === 'waagrecht'
        ? [
            [[], 'unt-asy-degree'],
            [[ratDiv(rat(1), ab)], 'unt-asy-inverted'],
          ]
        : [
            [[rat(0), ab], 'unt-asy-lead-only'],
            [[ab], 'unt-asy-degree'],
          ]
  for (const [hw, rule] of lines) {
    if (samePoly(hw, asy.h)) continue
    const coefs = hw.map(ratToNumber)
    const variant: SketchVariant = { kind: 'line', rule, coefs: coefs.length > 0 ? coefs : [0], latex: asymptoteLatex(hw), left: ends(-1), right: ends(1) }
    const g = (x: number) => variantValue(fn, variant, x, red, asy)
    const wrongAt = (x: number) => variant.coefs.reduceRight((acc, c) => acc * x + c, 0)
    const inView = [view.x0, view.x1].every((x) => Math.abs(wrongAt(x)) <= 0.92 * Y && Math.abs(g(x)) <= 0.92 * Y)
    const apart = [view.x0, view.x1].some((x) => Math.abs(wrongAt(x) - polyValue(asy.h, x)) >= VISIBLE_SHARE * Y)
    if (inView && apart && sameSide(g, variant.right.from, view.x1) && sameSide(g, variant.left.from, view.x0)) out.push(variant)
  }
  return out
}

const samples = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)

// Drei falsche Skizzen: verschiedene Fehler zuerst (Reihenfolge zufällig), die gespiegelte Kurve erst danach (sie fällt schon am
// Vorzeichen ganz rechts auf), dann weitere Felder; jede deutlich anders als die schon gewählten (zwei falsche Asymptoten können nah
// beieinander liegen)
export function pickSketchWrongs(rng: Rng, cands: readonly SketchVariant[], fn: RationalFn): SketchVariant[] {
  const shuffled = rng.shuffle(cands)
  const ruleOf = (v: SketchVariant) => (v.kind === 'right' ? '' : v.rule)
  const first = shuffled.filter((v, i) => v.kind !== 'mirror' && shuffled.findIndex((u) => ruleOf(u) === ruleOf(v)) === i)
  const mirror = shuffled.filter((v) => v.kind === 'mirror')
  const rest = shuffled.filter((v) => !first.includes(v) && v.kind !== 'mirror')
  const apart = sketchesApart(fn)
  const out: SketchVariant[] = []
  for (const v of [...first, ...mirror, ...rest]) if (out.length < 3 && out.every((u) => apart(u, v))) out.push(v)
  return out
}

// Zwei Skizzen sind deutlich verschieden: im Ausschnitt irgendwo um VISIBLE_SHARE der Höhe auseinander (Werte auf die Höhe begrenzt),
// oder eine hat einen Pol, wo die andere ein Loch hat
export function sketchesApart(fn: RationalFn): (a: SketchVariant, b: SketchVariant) => boolean {
  const an = analyze(fn)
  const asy = asymptoteOf(fn, an)
  const { view } = sketchView(fn, true)
  const Y = view.y1
  const xs = samples(view.x0, view.x1, 600)
  const clip = (y: number) => Math.max(-Y, Math.min(Y, y))
  return (a, b) => {
    if ((a.kind === 'hole-pole') !== (b.kind === 'hole-pole')) return true
    return xs.some((x) => {
      const [u, v] = [variantValue(fn, a, x, an.reduced, asy), variantValue(fn, b, x, an.reduced, asy)]
      return Number.isFinite(u) && Number.isFinite(v) && Math.abs(clip(u) - clip(v)) >= VISIBLE_SHARE * Y
    })
  }
}
