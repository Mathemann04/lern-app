import { type DerivStack, type GraphPoint, type GraphView, type Pt, type StackFrame, type StackGuide, type StackKind, type StackPanel, type StackPiece, type StackSpecial, sampleXs } from '../analysis/graph.ts'
import type { DCurv, DInfl } from './discCurv.ts'
import { type DCrit, type DFn, type Domain, qeLatex, xLatex, xNum } from './discFns.ts'
import { evNumber, listText } from './tangentFns.ts'

// Bild „f, f′ und f″ untereinander“ (M13 Schritt 8b-4, docs/PLAN-M13.md „f, f′ und f″ untereinander: so gebaut“) beim Ergebnis der
// Kurvendiskussion mit e und ln: oben f, darunter f′ und mit Krümmung f″, alle mit derselben x-Richtung wie das Ergebnisbild.
// Gestrichelt von jedem gefragten Hoch-, Tief- und Sattelpunkt hinunter zur Nullstelle von f′, von jedem Wendepunkt bis zur Nullstelle
// von f″ (dazwischen hat f′ ein Extremum). f′ und f″ blau über, orange unter der Achse. Ein Regler schiebt eine Stelle durch alle
// Bilder; an den besonderen Stellen rastet er ein, der Satz dort ist exakt. Zahlen nur zum Zeichnen.

export type StackInput = {
  readonly fn: DFn
  // Ausschnitt des Ergebnisbilds: x-Richtung für alle Bilder, Höhe für f
  readonly view: GraphView
  // gefragte Hoch-, Tief- und Sattelpunkte; null ohne die Frage nach der Monotonie
  readonly crit: readonly DCrit[] | null
  // gefragte Krümmung (dann mit f″); null ohne sie
  readonly curv: DCurv | null
}

const ART_LETTER = { hoch: 'H', tief: 'T', sattel: 'S' } as const
const inflName = (i: number, n: number) => (n === 1 ? 'W' : `W_{${i + 1}}`)
const same = (a: number, b: number) => Math.abs(a - b) < 1e-9
// Abstände der Stellen des Reglers (Zahlen, die sich gut lesen) und höchstens so viele Stellen
const STEPS = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10]
const MAX_FRAMES = 200
// Anteil der Höhe, um den der Ausschnitt von f′ und f″ über die wichtigen Werte hinausgeht
const PAD = 0.12

// Kurve aus Stützstellen; neues Stück, wo der Wert fehlt, sehr groß wird oder über einen Pol springt. clamp (f′ und f″, mit
// getönter Fläche bis zur Achse): sehr große Werte bleiben als ±limit im Stück, weit außerhalb des Bilds (sonst begänne die Fläche
// mitten im Bild mit einer senkrechten Kante)
function sampleValues(v: (x: number) => number, xs: readonly number[], limit: number, poles: readonly number[], clamp = false): Pt[][] {
  const segments: Pt[][] = []
  let current: Pt[] = []
  let prev: number | null = null
  for (const x of xs) {
    const raw = v(x)
    const y = clamp && Number.isFinite(raw) ? Math.max(-limit, Math.min(limit, raw)) : raw
    const crosses = prev !== null && poles.some((p) => prev! < p && x > p)
    if (!Number.isFinite(y) || Math.abs(y) > limit || crosses) {
      if (current.length > 1) segments.push(current)
      current = []
      if (Number.isFinite(y) && Math.abs(y) <= limit) current.push([x, y])
    } else current.push([x, y])
    prev = x
  }
  if (current.length > 1) segments.push(current)
  return segments
}

// Höhe eines Bilds von f′ bzw. f″. Die Werte reichen oft über viele Zehnerpotenzen (e-Funktion, ln nahe 0), darum nicht nach allen
// Werten. Je Stück zwischen zwei Nullstellen bzw. Polen, das mindestens WIDE der Breite einnimmt (gibt es keins: SMALL): Hat der
// Betrag innen einen Buckel (ein Extremum), ist er ganz zu sehen; wächst er zum Rand des Ausschnitts bzw. zu einem Pol hin, ist
// mindestens VISIBLE des Stücks zu sehen (an der Nullstelle). Keine Seite der Achse mehr als CAP-mal so hoch wie die andere (sonst
// läge ein kleiner Buckel flach auf der Achse), außer für die Werte, die als Punkt im Bild stehen, und so weit, dass jedes dieser
// Stücke wenigstens etwas zu sehen ist; die Achse nie ganz am Rand. Schmale Stücke (bei x/ln x links der Lücke, dort ist |f″| nie
// kleiner als etwa 3, rechts fast 0) dürfen ganz außerhalb liegen: Ihr Vorzeichen zeigt die getönte Fläche bis zum Rand.
const VISIBLE = 0.4
const WIDE = 0.15
const SMALL = 0.05
const MIN_SIDE = 0.15
const CAP = 5
function heightOf(v: (x: number) => number, [x0, x1]: readonly [number, number], cuts: readonly number[], inDomain: (x: number) => boolean, must: readonly number[]): [number, number] {
  const N = 240
  const xs = Array.from({ length: N + 1 }, (_, i) => x0 + ((x1 - x0) * i) / N).filter(inDomain)
  const bounds = [x0, ...cuts.filter((c) => c > x0 && c < x1).sort((a, b) => a - b), x1]
  const spans = bounds.slice(0, -1).map((a, i) => [a, bounds[i + 1]] as const)
  const minWidth = (spans.some(([a, b]) => b - a >= WIDE * (x1 - x0)) ? WIDE : SMALL) * (x1 - x0)
  // je Seite: gewünschte Höhe und die Höhe, ohne die ein Stück gar nicht zu sehen wäre (sein kleinster Betrag, etwas mehr)
  let up = 0
  let down = 0
  let needUp = Math.max(0, ...must)
  let needDown = Math.max(0, ...must.map((m) => -m))
  for (const [a, b] of spans) {
    if (b - a < minWidth) continue
    const values = xs
      .filter((x) => x > a && x < b)
      .map(v)
      .filter((y) => Number.isFinite(y))
    if (values.length < 3) continue
    const abs = values.map(Math.abs)
    const top = abs.indexOf(Math.max(...abs))
    const bound = top > 0 && top < abs.length - 1 ? abs[top] : [...abs].sort((p, q) => p - q)[Math.floor(VISIBLE * (abs.length - 1))]
    const need = 1.3 * Math.min(...abs)
    const median = [...values].sort((p, q) => p - q)[Math.floor(values.length / 2)]
    if (median > 0) [up, needUp] = [Math.max(up, bound), Math.max(needUp, need)]
    else [down, needDown] = [Math.max(down, bound), Math.max(needDown, need)]
  }
  up = Math.max(up, needUp)
  down = Math.max(down, needDown)
  if (up > 0 && down > 0) [up, down] = [Math.max(needUp, Math.min(up, CAP * down)), Math.max(needDown, Math.min(down, CAP * up))]
  if (up === 0 && down === 0) [up, down] = [1, 1]
  const side = MIN_SIDE * Math.max(up, down)
  return [-Math.max(down, side) * (1 + PAD), Math.max(up, side) * (1 + PAD)]
}

// Wert links bzw. rechts einer Stelle: in der Mitte bis zur nächsten Stelle aus cuts (oder dem Rand von D_f)
function sideOf(x: number, cuts: readonly number[], domain: Domain, dir: -1 | 1): number {
  const all = [...cuts, ...(domain === 'pos1' ? [1] : []), ...(domain === 'R' ? [] : [0])]
  const others = all.filter((c) => (dir < 0 ? c < x - 1e-12 : c > x + 1e-12))
  if (others.length === 0) return domain === 'R' || dir > 0 ? x + dir : x / 2
  return (x + (dir < 0 ? Math.max(...others) : Math.min(...others))) / 2
}

// Vorzeichen von v links und rechts der Stelle x
const signsAround = (v: (x: number) => number, x: number, cuts: readonly number[], domain: Domain): [number, number] => [
  Math.sign(v(sideOf(x, cuts, domain, -1))),
  Math.sign(v(sideOf(x, cuts, domain, 1))),
]

const point = (name: string, x: string, y: string) => `${name}\\left(${x} \\mid ${y}\\right)`
const SIGN: Readonly<Record<number, string>> = { 1: '+', [-1]: '-' }

// Satz an einem Hoch-, Tief- oder Sattelpunkt
function critText(fn: DFn, c: DCrit, curv: DCurv | null, d1Cuts: readonly number[]): string {
  const [xl, yl] = [xLatex(c.x), qeLatex(c.y)]
  const x = xNum(c.x)
  const head = `Bei $x = ${xl}$ ist $f'(x) = 0$`
  if (c.art === 'sattel') {
    const [l] = signsAround(fn.dValue, x, d1Cuts, fn.domain)
    const infl = curv?.infl.some((p) => same(p.x.num, x)) ? " Zugleich wechselt $f''$ hier das Vorzeichen: Der Sattelpunkt ist ein Wendepunkt mit waagrechter Tangente." : ''
    return `${head}, aber $f'$ wechselt das Vorzeichen nicht (es berührt die Achse nur): $f$ ${l > 0 ? 'steigt' : 'fällt'} weiter, Sattelpunkt $${point('S', xl, yl)}$.${infl}`
  }
  const high = c.art === 'hoch'
  const dd = curv ? curv.ddValue(x) : 0
  const check = curv && Math.abs(dd) > 1e-9 ? ` Passend dazu ist $f''(x) ${dd < 0 ? '< 0' : '> 0'}$: Dort ist $f$ ${dd < 0 ? 'rechtsgekrümmt' : 'linksgekrümmt'}.` : ''
  return `${head}, und $f'$ wechselt das Vorzeichen von $${high ? '+' : '-'}$ nach $${high ? '-' : '+'}$: $f$ ${high ? 'steigt erst und fällt dann' : 'fällt erst und steigt dann'}, ${high ? 'Hochpunkt' : 'Tiefpunkt'} $${point(ART_LETTER[c.art], xl, yl)}$.${check}`
}

// Satz an einem Wendepunkt (der kein Sattelpunkt der gefragten Extrema ist)
function inflText(fn: DFn, p: DInfl, name: string, curv: DCurv): string {
  const [l, r] = signsAround(curv.ddValue, p.x.num, curv.zeros.map((z) => z.x.num), fn.domain)
  const up = l > 0 && r < 0
  return `Bei $x = ${p.x.latex}$ ist $f''(x) = 0$, und $f''$ wechselt das Vorzeichen von $${SIGN[l]}$ nach $${SIGN[r]}$: $f$ wechselt von ${up ? 'links- zu rechtsgekrümmt' : 'rechts- zu linksgekrümmt'}, Wendepunkt $${point(name, p.x.latex, p.y.latex)}$. Im Bild von $f'$ liegt hier ein ${up ? 'Hochpunkt: Die Steigung von $f$ ist hier größer' : 'Tiefpunkt: Die Steigung von $f$ ist hier kleiner'} als in der Nähe.`
}

export function discStack({ fn, view, crit, curv }: StackInput): DerivStack | null {
  if (!crit && !curv) return null
  const { x0, x1 } = view
  const poles = fn.domain === 'pos1' ? [1] : []
  const inDomain = (x: number) => (fn.domain === 'R' || x > 0) && !poles.some((p) => same(x, p))
  const left = fn.domain === 'R' ? x0 : Math.max(x0, 0)
  // Stützstellen, bei ln dicht an 0 und an der Lücke bei 1 (dort werden f′ und f″ schnell groß)
  const xs = [...new Set([...(fn.domain === 'R' ? sampleXs(x0, x1) : sampleXs(left, x1, 0)), ...poles.flatMap((p) => sampleXs(left, x1, p))])].filter(inDomain).sort((a, b) => a - b)
  const d1Cuts = fn.crit.map((c) => xNum(c.x))
  const d2Cuts = curv ? curv.zeros.map((z) => z.x.num) : []
  const extremes = (crit ?? []).filter((c) => xNum(c.x) >= x0 && xNum(c.x) <= x1)
  const shownCrit = (x: number) => extremes.some((c) => same(xNum(c.x), x))
  const infl = (curv?.infl ?? []).filter((p) => p.x.num >= x0 && p.x.num <= x1)

  // Bilder: f, f′ und mit Krümmung f″
  const kinds: StackKind[] = ['f', 'd1', ...(curv ? (['d2'] as const) : [])]
  const valueOf: Readonly<Record<StackKind, (x: number) => number>> = { f: fn.value, d1: fn.dValue, d2: curv ? curv.ddValue : () => NaN }
  const cutsOf: Readonly<Record<StackKind, readonly number[]>> = { f: [], d1: d1Cuts, d2: d2Cuts }
  const NAMES: Readonly<Record<StackKind, string>> = { f: 'f', d1: "f'", d2: "f''" }
  const heights: Readonly<Record<StackKind, [number, number]>> = {
    f: [view.y0, view.y1],
    // f′ mit seinen Extrema unter den Wendepunkten
    d1: heightOf(fn.dValue, [left, x1], [...d1Cuts, ...poles], inDomain, infl.filter((p) => !shownCrit(p.x.num)).map((p) => fn.dValue(p.x.num))),
    d2: curv ? heightOf(curv.ddValue, [left, x1], [...d2Cuts, ...poles], inDomain, []) : [-1, 1],
  }
  const pointsOf: Readonly<Record<StackKind, GraphPoint[]>> = {
    f: [
      ...extremes.map((c): GraphPoint => ({ at: [xNum(c.x), evNumber(c.y)], color: 'r', label: ART_LETTER[c.art] })),
      ...infl.filter((p) => !shownCrit(p.x.num)).map((p): GraphPoint => ({ at: [p.x.num, p.y.num], color: 'c', label: 'W' })),
    ],
    d1: [
      ...extremes.map((c): GraphPoint => ({ at: [xNum(c.x), 0], color: 'r' })),
      ...infl.filter((p) => !shownCrit(p.x.num)).map((p): GraphPoint => ({ at: [p.x.num, fn.dValue(p.x.num)], color: 'c' })),
    ],
    d2: infl.map((p): GraphPoint => ({ at: [p.x.num, 0], color: 'c' })),
  }
  const panels: StackPanel[] = kinds.map((kind) => {
    const v = valueOf[kind]
    const [y0, y1] = heights[kind]
    const limit = 4 * Math.max(Math.abs(y0), Math.abs(y1))
    let pieces: StackPiece[]
    if (kind === 'f') pieces = [{ sign: 0, segments: sampleValues(v, xs, limit, poles) }]
    else {
      // an den Nullstellen und Polen getrennt, je Stück ein Vorzeichen
      const [a0, b0] = [xs[0], xs[xs.length - 1]]
      const inner = [...new Set([...cutsOf[kind], ...poles])].filter((c) => c > a0 && c < b0).sort((a, b) => a - b)
      const bounds = [a0, ...inner, b0]
      pieces = []
      for (let i = 0; i + 1 < bounds.length; i++) {
        const [a, b] = [bounds[i], bounds[i + 1]]
        const pts = [a, ...xs.filter((x) => x > a && x < b), b].filter(inDomain)
        const mid = v((a + b) / 2)
        const sign = Math.sign(Number.isFinite(mid) ? mid : v(pts[Math.floor(pts.length / 2)]))
        pieces.push({ sign, segments: sampleValues(v, pts, limit, poles, true) })
      }
    }
    return { kind, name: NAMES[kind], y0, y1, pieces, points: pointsOf[kind].filter((p) => p.at[1] >= y0 && p.at[1] <= y1) }
  })

  // senkrechte Linien: Hoch- und Tiefpunkte bis f′, Sattelpunkte mit Krümmung bis f″, Wendepunkte bis f″
  const last = panels.length - 1
  const guides: StackGuide[] = [
    ...extremes.map((c): StackGuide => ({ x: xNum(c.x), kind: c.art === 'sattel' ? 'saddle' : 'extremum', to: c.art === 'sattel' ? last : 1 })),
    ...infl.filter((p) => !shownCrit(p.x.num)).map((p): StackGuide => ({ x: p.x.num, kind: 'inflection', to: last })),
  ].sort((a, b) => a.x - b.x)

  // Stellen des Reglers: ein gleichmäßiges Raster mit gut lesbaren Zahlen und genau die besonderen Stellen
  const step = STEPS.find((s) => (x1 - left) / s <= MAX_FRAMES) ?? STEPS[STEPS.length - 1]
  const grid: number[] = []
  for (let k = Math.ceil(left / step - 1e-9); k * step <= x1 + 1e-9; k++) grid.push(Number((k * step).toFixed(6)))
  const specialXs = guides.map((g) => g.x)
  const frameXs = [...grid.filter((x) => inDomain(x) && !specialXs.some((s) => Math.abs(s - x) < step / 2)), ...specialXs].sort((a, b) => a - b)
  const frames: StackFrame[] = frameXs.map((x) => ({ x, v: kinds.map((k) => valueOf[k](x)) }))
  const indexOf = (x: number) => frames.findIndex((f) => same(f.x, x))
  const inflNames = new Map((curv?.infl ?? []).map((p, i, all) => [p.x.num, inflName(i, all.length)] as const))
  const specials: StackSpecial[] = [
    ...extremes.map((c): StackSpecial => ({ index: indexOf(xNum(c.x)), kind: c.art === 'sattel' ? 'saddle' : 'extremum', name: ART_LETTER[c.art], text: critText(fn, c, curv, d1Cuts) })),
    ...infl
      .filter((p) => !shownCrit(p.x.num))
      .map((p): StackSpecial => {
        const name = inflNames.get(p.x.num) ?? 'W'
        return { index: indexOf(p.x.num), kind: 'inflection', name, text: inflText(fn, p, name, curv!) }
      }),
  ].sort((a, b) => a.index - b.index)

  return {
    x0,
    x1,
    panels,
    guides,
    poles,
    frames,
    specials,
    tangentHalf: 0.07 * (x1 - x0),
    // genau die Punkte, an denen der Regler einrastet (nur die gefragten)
    intro: `Schiebe die Stelle $x$ mit dem Regler: Die senkrechte Linie geht durch alle Bilder, oben zeigt die kurze Tangente die Steigung $f'(x)$.${specials.length > 0 ? ` An ${listText([...new Set(specials.map((sp) => `$${sp.name}$`))])} rastet der Regler ein.` : ''}`,
    caption: stackCaption(fn, extremes, infl, crit !== null, curv),
  }
}

// Satz unter dem Bild: was die Farben und die gestrichelten Linien zeigen
function stackCaption(fn: DFn, extremes: readonly DCrit[], infl: readonly DInfl[], critAsked: boolean, curv: DCurv | null): string {
  const s: string[] = [`Oben $f$, darunter $f'$${curv ? " und $f''$" : ''}, alle über denselben $x$-Werten. Blau über der Achse, orange darunter: Wo $f'$ blau ist, steigt $f$, wo es orange ist, fällt $f$.`]
  if (curv) s.push("Wo $f''$ blau ist, ist $f$ linksgekrümmt, wo es orange ist, rechtsgekrümmt.")
  const real = extremes.filter((c) => c.art !== 'sattel')
  if (critAsked) {
    if (real.length > 0) {
      const arts = new Set(real.map((c) => c.art))
      const which = real.length === 1 ? (real[0].art === 'hoch' ? 'dem Hochpunkt' : 'dem Tiefpunkt') : arts.size === 2 ? 'jedem Hoch- und Tiefpunkt' : arts.has('hoch') ? 'jedem Hochpunkt' : 'jedem Tiefpunkt'
      s.push(`Violett gestrichelt: Unter ${which} hat $f'$ eine Nullstelle mit Vorzeichenwechsel.`)
    }
    const saddles = extremes.filter((c) => c.art === 'sattel')
    if (saddles.length > 0) {
      const turns = curv && saddles.every((c) => curv.infl.some((p) => same(p.x.num, xNum(c.x)))) ? " $f''$ wechselt dort das Vorzeichen: Er ist zugleich ein Wendepunkt." : ''
      s.push(`${real.length > 0 ? 'Am' : 'Violett gestrichelt: Am'} Sattelpunkt hat $f'$ eine Nullstelle ohne Vorzeichenwechsel, es berührt die Achse nur.${turns}`)
    }
    if (extremes.length === 0) s.push("$f'$ hat hier keine Nullstelle: $f$ hat keine Hoch- und Tiefpunkte.")
  }
  if (curv) {
    const own = infl.filter((p) => !extremes.some((c) => same(xNum(c.x), p.x.num)))
    if (own.length > 0) s.push(`Blaugrün gestrichelt: Unter ${own.length === 1 ? 'dem Wendepunkt' : 'jedem Wendepunkt'} hat $f''$ eine Nullstelle mit Vorzeichenwechsel, und $f'$ hat dort ein Extremum.`)
    else if (infl.length === 0) s.push("$f''$ hat keine Nullstelle mit Vorzeichenwechsel: $f$ hat keine Wendepunkte.")
    // Nullstellen von f″ ohne Vorzeichenwechsel
    const flat = curv.zeros.filter((z) => !curv.infl.some((p) => same(p.x.num, z.x.num)))
    if (flat.length > 0) s.push(`Bei ${listText(flat.map((z) => `$x = ${z.x.latex}$`))} ist $f''(x) = 0$ ohne Vorzeichenwechsel: dort kein Wendepunkt.`)
    if (fn.domain === 'pos1') {
      const [l, r] = signsAround(curv.ddValue, 1, curv.zeros.map((z) => z.x.num), fn.domain)
      if (l !== r) s.push("An der Lücke $x = 1$ wechselt $f''$ das Vorzeichen, aber dort ist kein Wendepunkt: $f$ ist bei $1$ nicht definiert.")
    }
  }
  if (fn.domain === 'pos1') s.push(`Grau gestrichelt bei $x = 1$: Dort sind $f$, $f'$${curv ? " und $f''$" : ''} nicht definiert.`)
  return s.join(' ')
}
