import { evaluate } from '../expr/evaluate.ts'
import type { Expr } from '../expr/types.ts'
import { type Unit, chainValue, fracValue, inverseOf } from './chain.ts'
import type { GraphView, Pt } from './graph.ts'
import { type Interval, type IntervalSet, type Pt as Bound, ptLatex, ptNum, setLatex } from './interval.ts'

// Bild „Spiegeln“ (M13 Schritt 5a-4, Tätigkeit „Funktionen“): der Graph von f mit dem Definitionsbereich als Balken an der
// x-Achse und der Wertemenge als Balken an der y-Achse. Mit Umkehrfunktion klappt „Spiegeln“ eine Kopie des Graphen an der
// Winkelhalbierenden y = x um (jeder Punkt (a | b) wandert senkrecht über die Gerade nach (b | a)), die Balken tauschen dabei
// die Achse; „Typischen Fehler zeigen“: an der x-Achse gespiegelt (−f). Mit Umkehrfunktion ist der Ausschnitt ein Quadrat mit
// demselben Maßstab und denselben Grenzen auf beiden Achsen, sonst sähe das Spiegelbild schief aus oder läge außerhalb. Ohne
// Umkehrfunktion (Wertemenge, Schritt 5a-3) nur f mit den Balken, x und y dann mit eigenem Maßstab. Der Ausschnitt enthält
// beide Achsen (für die Balken), alle Grenzen von D_f und W_f, die besonderen Punkte, genug von der Kurve und zeigt, wie sie
// sich an jede Asymptote anschmiegt.
// Reine Daten; die Oberfläche (ui/draw/MirrorGraph.tsx) rechnet das Bild erst beim Zeigen.

export type MirrorInput = {
  // die Funktion in x (ohne Parameter)
  readonly f: Expr
  // die Umkehrfunktion in x; ohne sie kein Spiegeln
  readonly inverse?: Expr
  readonly domain: IntervalSet
  readonly range: IntervalSet
  // Stücke, auf denen f streng monoton ist (chain.ts, analyze): Bild jedes Stücks genau, daraus die Enden der Kurve und die
  // Asymptoten (ein Rand in x, an dem der Wert ±∞ ist: senkrecht; ±∞ in x mit endlichem Wert: waagrecht)
  readonly pieces: readonly MonotonePiece[]
  // Punkte, die im Bild sein sollen (z. B. der Wendepunkt einer dritten Potenz, chainFeatures)
  readonly features?: readonly Pt[]
}

export type MonotonePiece = { readonly x: Interval; readonly y: Interval; readonly dir: 1 | -1 }

// Ende eines Balkens: gehört dazu (voller Punkt), gehört nicht dazu (leerer Punkt), läuft aus dem Bild
export type BarEnd = 'in' | 'out' | 'cut'
export type Bar = { readonly from: number; readonly to: number; readonly fromEnd: BarEnd; readonly toEnd: BarEnd }
// Ende der Kurve an einer Grenze von D_f (voll: f(d) gehört dazu; leer: nur angenähert)
export type CurveEnd = { readonly at: Pt; readonly hollow: boolean }
// Asymptote: senkrecht x = at bzw. waagrecht y = at, mit dem Wert als LaTeX
export type Asymptote = { readonly horizontal: boolean; readonly at: number; readonly latex: string }

export type MirrorFigure = {
  // Ausschnitt; mit Umkehrfunktion ein Quadrat (x0 = y0, x1 = y1)
  readonly view: GraphView
  // Graph von f, je Stück von D_f ein Zug (Stützstellen dürfen etwas über den Rand hinausgehen)
  readonly curve: readonly (readonly Pt[])[]
  readonly domainBars: readonly Bar[]
  readonly rangeBars: readonly Bar[]
  readonly ends: readonly CurveEnd[]
  readonly asymptotes: readonly Asymptote[]
  // Stelle auf der Kurve für den Namen f (f^{-1} steht am Spiegelbild)
  readonly label: Pt
  // mit Umkehrfunktion: Punkt P auf f (sein Spiegelbild P' liegt auf f^{-1}; null, wenn keiner gut im Bild ist) und die Kurve
  // −f für den typischen Fehler
  readonly mirror?: { readonly point: Pt | null; readonly mistake: readonly (readonly Pt[])[] }
  readonly caption: string
  readonly mirroredCaption?: string
  readonly mistakeCaption?: string
}

const value = (e: Expr, x: number) => evaluate(e, { x })
const inSetNum = (s: IntervalSet, v: number) => s.some((i) => (v > ptNum(i.lo) || (i.loIn && v === ptNum(i.lo))) && (v < ptNum(i.hi) || (i.hiIn && v === ptNum(i.hi))))
const width = (v: GraphView) => v.x1 - v.x0
const height = (v: GraphView) => v.y1 - v.y0
const inView = (v: GraphView, [x, y]: Pt) => x >= v.x0 && x <= v.x1 && y >= v.y0 && y <= v.y1
// Punkt im Inneren (Rand: Anteil margin der Breite bzw. Höhe)
const inner = (v: GraphView, [x, y]: Pt, margin: number) => x > v.x0 + margin * width(v) && x < v.x1 - margin * width(v) && y > v.y0 + margin * height(v) && y < v.y1 - margin * height(v)

// ---------------------------------------------------------------- Stützstellen

// Stellen eines Stücks [a, b] (Grenzen schon im Ausschnitt): gleichmäßig und zu offenen Grenzen hin immer dichter, bis an die
// kleinste Kommazahl neben der Grenze (sonst endete z. B. ln(x + 6) mitten im Bild statt am Rand)
function baseXs(a: number, b: number, denseLo: boolean, denseHi: boolean): number[] {
  const xs: number[] = []
  const N = 160
  for (let i = 0; i <= N; i++) xs.push(i === N ? b : a + ((b - a) * i) / N)
  const w = b - a
  const approach = (from: number, sign: 1 | -1) => {
    const tiny = Math.max(Math.abs(from) * Number.EPSILON * 2, 1e-300)
    for (let k = 1, d = w; d > tiny; k++) {
      d = w * Math.pow(10, k <= 160 ? -k / 10 : -16 - (k - 160))
      const x = from + sign * Math.max(d, tiny)
      if (x !== from) xs.push(x)
    }
  }
  if (denseLo) approach(a, 1)
  if (denseHi) approach(b, -1)
  return [...new Set(xs)].filter((x) => x >= a && x <= b).sort((u, v) => u - v)
}

// Kurve eines monotonen Stücks: Punkte mit endlichem Wert bis über den Rand des Bildes, dazwischen verfeinert, wo zwei Nachbarn
// im Bild weit auseinander liegen (steile Stellen), und bis zum Rand des Bereichs (Bisektion). An einem offenen Rand endet sie
// genau: bei einem endlichen Grenzwert im Grenzpunkt selbst (dort steht der leere Punkt; 1/ln(x + 2) kommt der 0 so langsam
// nahe, dass Kommazahlen sie nie erreichen), bei ±∞ auf der Asymptote jenseits des Bildrands. Beide Zusatzpunkte liegen
// weniger als eine Kommazahl-Stelle neben der Kurve.
function samplePiece(e: Expr, pc: MonotonePiece, v: GraphView): Pt[][] {
  const [w, h] = [width(v), height(v)]
  const ilo = ptNum(pc.x.lo)
  const ihi = ptNum(pc.x.hi)
  const a = Math.max(ilo, v.x0 - w * 0.05)
  const b = Math.min(ihi, v.x1 + w * 0.05)
  if (!(b > a)) return []
  const [loOpen, hiOpen] = [a === ilo && !pc.x.loIn, b === ihi && !pc.x.hiIn]
  const inside = (y: number) => Number.isFinite(y) && y > v.y0 - 3 * h && y < v.y1 + 3 * h
  const raw = baseXs(a, b, a === ilo, b === ihi)
    .filter((x) => !(loOpen && x === a) && !(hiOpen && x === b))
    .map((x): Pt => [x, value(e, x)])
  if (raw.length < 2) return []
  const out: Pt[][] = []
  let current: Pt[] = []
  const flush = () => {
    if (current.length > 1) out.push(current)
    current = []
  }
  // letzter Punkt im Bereich zwischen p (im Bereich) und q (außerhalb)
  const edge = (p: Pt, q: Pt): Pt => {
    let [u, z] = [p[0], q[0]]
    let best = p
    for (let k = 0; k < 40; k++) {
      const m = (u + z) / 2
      const y = value(e, m)
      if (inside(y)) {
        best = [m, y]
        u = m
      } else z = m
    }
    return best
  }
  const refine = (p: Pt, q: Pt, depth: number): Pt[] => {
    if (depth === 0 || Math.hypot((p[0] - q[0]) / w, (p[1] - q[1]) / h) < 0.006) return []
    const m = (p[0] + q[0]) / 2
    const r: Pt = [m, value(e, m)]
    if (!inside(r[1])) return []
    return [...refine(p, r, depth - 1), r, ...refine(r, q, depth - 1)]
  }
  for (let k = 0; k < raw.length; k++) {
    const p = raw[k]
    const prev = raw[k - 1]
    if (!inside(p[1])) {
      if (prev && inside(prev[1])) current.push(edge(prev, p))
      flush()
      continue
    }
    if (prev && !inside(prev[1])) current.push(edge(p, prev))
    else if (prev) current.push(...refine(prev, p, 16))
    current.push(p)
  }
  flush()
  // Abschluss an offenen Rändern, wenn die Kurve bis zur letzten Stelle davor im Bereich bleibt
  const closure = (x: number, limit: Bound): Pt => (limit.kind === 'inf' ? [x, limit.sign > 0 ? v.y1 + 3 * h : v.y0 - 3 * h] : [x, ptNum(limit)])
  const [loLimit, hiLimit] = pc.dir > 0 ? [pc.y.lo, pc.y.hi] : [pc.y.hi, pc.y.lo]
  if (loOpen && out.length > 0 && out[0][0] === raw[0]) out[0] = [closure(a, loLimit), ...out[0]]
  if (hiOpen && out.length > 0 && out.at(-1)!.at(-1) === raw.at(-1)) out[out.length - 1] = [...out.at(-1)!, closure(b, hiLimit)]
  return out
}

// Kurve je monotones Stück
export function samplePieces(o: MirrorInput, v: GraphView): Pt[][][] {
  return o.pieces.map((pc) => samplePiece(o.f, pc, v))
}

// ---------------------------------------------------------------- Verhalten an den Rändern

// unabhängig vom Ausschnitt, genau aus den Stücken: Enden der Kurve an endlichen Rändern von D_f mit endlichem Wert (voll, wenn
// der Rand dazugehört), senkrechte Asymptoten (endlicher Rand, Wert ±∞) und waagrechte (Rand ±∞, endlicher Wert)
type Edges = {
  readonly ends: readonly { readonly d: number; readonly y: number; readonly isIn: boolean }[]
  readonly vertical: readonly { readonly at: number; readonly latex: string }[]
  readonly horizontal: readonly { readonly at: number; readonly latex: string }[]
}

function edgesOf(o: MirrorInput): Edges {
  const ends: { d: number; y: number; isIn: boolean }[] = []
  const vertical: { at: number; latex: string }[] = []
  const horizontal: { at: number; latex: string }[] = []
  for (const pc of o.pieces) {
    // Rand in x und der Grenzwert dort (steigend: unten bei unten, fallend: vertauscht)
    const sides: [Bound, boolean, Bound][] = [
      [pc.x.lo, pc.x.loIn, pc.dir > 0 ? pc.y.lo : pc.y.hi],
      [pc.x.hi, pc.x.hiIn, pc.dir > 0 ? pc.y.hi : pc.y.lo],
    ]
    for (const [x, isIn, y] of sides) {
      if (x.kind === 'inf' && y.kind === 'inf') continue
      if (x.kind === 'inf') {
        if (!horizontal.some((a) => a.at === ptNum(y))) horizontal.push({ at: ptNum(y), latex: ptLatex(y) })
      } else if (y.kind === 'inf') {
        if (!vertical.some((a) => a.at === ptNum(x))) vertical.push({ at: ptNum(x), latex: ptLatex(x) })
      } else ends.push({ d: ptNum(x), y: ptNum(y), isIn })
    }
  }
  return { ends, vertical, horizontal }
}

// ---------------------------------------------------------------- Ausschnitt

// Länge der Kurve im Ausschnitt, gemessen in Breiten bzw. Höhen des Ausschnitts
function visibleLength(curve: readonly (readonly Pt[])[], v: GraphView): number {
  let len = 0
  for (const seg of curve)
    for (let k = 1; k < seg.length; k++) {
      if (inView(v, seg[k]) && inView(v, seg[k - 1])) len += Math.hypot((seg[k][0] - seg[k - 1][0]) / width(v), (seg[k][1] - seg[k - 1][1]) / height(v))
    }
  return len
}

// Kommt die sichtbare Kurve jeder Asymptote nahe (auf APPROACH Breiten bzw. Höhen)? Sonst sähe man nicht, dass sie sich
// anschmiegt
const APPROACH = 0.05
function approaches(curve: readonly (readonly Pt[])[], e: Edges, v: GraphView): boolean {
  const visible = curve.flat().filter((p) => inView(v, p))
  return (
    e.horizontal.every((a) => a.at < v.y0 || a.at > v.y1 || visible.some(([, y]) => Math.abs(y - a.at) < APPROACH * height(v))) &&
    e.vertical.every((a) => a.at < v.x0 || a.at > v.x1 || visible.some(([x]) => Math.abs(x - a.at) < APPROACH * width(v)))
  )
}

const finiteBounds = (s: IntervalSet): number[] => s.flatMap((i) => [i.lo, i.hi]).filter((p) => p.kind !== 'inf').map(ptNum)

// schöne Grenzen: ganze Zahlen, bei kleinen Ausschnitten halbe
function roundRange(lo: number, hi: number): [number, number] {
  const step = hi - lo >= 5 ? 1 : 0.5
  return [Math.floor(lo / step) * step, Math.ceil(hi / step) * step]
}

const GROW = 1.35
const STEPS = 12
// so viel Kurve muss mindestens zu sehen sein (in Breiten bzw. Höhen), sonst wird der Ausschnitt größer; von jedem Stück
// mindestens MIN_PIECE (sonst fehlte z. B. bei −2/ln(3x − 4) der rechte Ast, der Balken von W_f stünde ohne Kurve da)
const MIN_LENGTH = 0.3
const MIN_LENGTH_STATIC = 0.7
const MIN_PIECE = 0.06
// Schnitt mit der y-Achse nur, wenn er nicht weit weg ist
const NEAR = 8

export function chooseView(o: MirrorInput, edges: Edges = edgesOf(o)): GraphView {
  // was zu sehen sein muss: der Ursprung (Achsen mit den Balken), jede Grenze von D_f bzw. W_f und die besonderen Punkte
  const xs = [0, ...finiteBounds(o.domain), ...(o.features ?? []).map((p) => p[0])]
  const ys = [0, ...finiteBounds(o.range), ...(o.features ?? []).map((p) => p[1])]
  const y0 = inSetNum(o.domain, 0) ? value(o.f, 0) : NaN
  if (Number.isFinite(y0) && Math.abs(y0) <= NEAR) ys.push(y0)
  const mirrored = !!o.inverse
  // gespiegelt: dieselben Grenzen für x und y
  const [xMust, yMust] = mirrored ? [[...xs, ...ys], [...xs, ...ys]] : [xs, ys]
  const span = (vs: number[]) => [Math.min(...vs), Math.max(...vs)] as const
  const [xa, xb] = span(xMust)
  const [ya, yb] = span(yMust)
  const [mx, my] = [Math.max(1, 0.3 * (xb - xa)), Math.max(1, 0.3 * (yb - ya))]
  let best: GraphView | null = null
  let bestScore = -1
  // erster Ausschnitt, der alles erfüllt, nur dass P nah an einer Achse liegt (flache Kurven wie 2√(ln x − 2) − 2)
  let relaxed: GraphView | null = null
  for (let k = 0; k < STEPS; k++) {
    const g = Math.pow(GROW, k)
    const [x0, x1] = roundRange(xa - mx * g, xb + mx * g)
    const v = mirrored ? { x0, x1, y0: x0, y1: x1 } : staticHeight(o, edges, x0, x1, ya, yb, my)
    const pieces = samplePieces(o, v)
    const curve = pieces.flat()
    const len = visibleLength(curve, v)
    const near = approaches(curve, edges, v) && pieces.every((pc) => visibleLength(pc, v) >= MIN_PIECE)
    // beim Spiegeln braucht es einen Punkt P deutlich neben der Winkelhalbierenden und den Achsen (sonst klebt die Kurve z. B.
    // an der y-Achse wie −2√(3x) in [−1, 1])
    const point = !mirrored || pickPoint(curve, v, edges) !== null
    const minLength = mirrored ? MIN_LENGTH : MIN_LENGTH_STATIC
    if (len >= minLength && near && point) return v
    if (!relaxed && len >= minLength && near && pickPoint(curve, v, edges, 1) !== null) relaxed = v
    const score = Math.min(len, minLength) + (near ? 1 : 0) + (point ? 0.5 : 0)
    if (score > bestScore + 0.05) {
      best = v
      bestScore = score
    }
  }
  return relaxed ?? best!
}

// ohne Spiegeln: Höhe aus den Grenzen von W_f und den Werten der Kurve über [x0, x1], diese aber höchstens bis CAP-mal die
// Spanne der Grenzen weiter (sonst würde eine e-Funktion alles flach drücken) und nicht dicht an einem Pol; dazu von jedem
// Stück der Wert in seiner Mitte (sonst bliebe ein schmales Stück neben einem Pol unsichtbar, z. B. 4/ln(4x + 4) auf ]−1, −3/4[)
const CAP = 3
function staticHeight(o: MirrorInput, e: Edges, x0: number, x1: number, ya: number, yb: number, my: number): GraphView {
  const cap = CAP * (yb - ya + 2)
  const probe: GraphView = { x0, x1, y0: ya - cap, y1: yb + cap }
  const nearPole = (x: number) => e.vertical.some((a) => Math.abs(x - a.at) < 0.15 * (x1 - x0))
  const middles = o.pieces.map((pc) => {
    const [a, b] = [Math.max(ptNum(pc.x.lo), x0), Math.min(ptNum(pc.x.hi), x1)]
    return b > a ? value(o.f, (a + b) / 2) : NaN
  })
  const values = samplePieces(o, probe)
    .flat(2)
    .filter(([x, y]) => x >= x0 && x <= x1 && y >= probe.y0 && y <= probe.y1 && !nearPole(x))
    .map(([, y]) => y)
    .concat(middles.filter((y) => Number.isFinite(y) && Math.abs(y) <= FAR))
  const lo = Math.min(ya, ...values)
  const hi = Math.max(yb, ...values)
  const pad = Math.max(my * 0.5, 0.08 * (hi - lo))
  const [y0, y1] = roundRange(lo - pad, hi + pad)
  return { x0, x1, y0, y1 }
}

// besondere Punkte weiter weg lässt das Bild aus (Grenzen der Bereiche reichen bis 30)
const FAR = 30

// besondere Punkte einer Verkettung (chain.ts): wo das Innere einer e-Funktion 0 ist (e^0 = 1), das eines Logarithmus 1
// (ln 1 = 0) und das einer dritten Potenz oder dritten Wurzel 0 (Wendepunkt); nur nicht zu weit weg
export function chainFeatures(units: readonly Unit[], domain: IntervalSet): Pt[] {
  const out: Pt[] = []
  units.forEach((u, k) => {
    const u0 = u.kind === 'exp' || u.kind === 'cube' || u.kind === 'cbrt' ? 0 : u.kind === 'ln' ? 1 : null
    if (u0 === null) return
    const x = k === 0 ? u0 : fracValue(inverseOf(units.slice(0, k)), u0)
    // die Umkehrung des Inneren kann einen Wert liefern, an dem das Innere gar nicht u0 ist (Wurzel: Vorzeichen verloren)
    if (!Number.isFinite(x) || Math.abs(chainValue(units.slice(0, k), x) - u0) > 1e-9) return
    const y = chainValue(units, x)
    if (Number.isFinite(y) && inSetNum(domain, x) && Math.abs(x) <= FAR && Math.abs(y) <= FAR) out.push([x, y])
  })
  return out
}

// ---------------------------------------------------------------- Balken, Enden, Asymptoten im Ausschnitt

// Teile einer Menge in [lo, hi] als Balken
export function barsOf(s: IntervalSet, lo: number, hi: number): Bar[] {
  const out: Bar[] = []
  for (const i of s) {
    const a = ptNum(i.lo)
    const b = ptNum(i.hi)
    if (b < lo || a > hi) continue
    out.push({
      from: Math.max(a, lo),
      to: Math.min(b, hi),
      fromEnd: a < lo ? 'cut' : i.loIn ? 'in' : 'out',
      toEnd: b > hi ? 'cut' : i.hiIn ? 'in' : 'out',
    })
  }
  return out
}

function endsAndAsymptotes(e: Edges, v: GraphView): { ends: CurveEnd[]; asymptotes: Asymptote[] } {
  return {
    ends: e.ends.filter((x) => inView(v, [x.d, x.y])).map((x) => ({ at: [x.d, x.y], hollow: !x.isIn })),
    asymptotes: [
      ...e.vertical.filter((a) => a.at >= v.x0 && a.at <= v.x1).map((a) => ({ horizontal: false, ...a })),
      ...e.horizontal.filter((a) => a.at >= v.y0 && a.at <= v.y1).map((a) => ({ horizontal: true, ...a })),
    ],
  }
}

// ---------------------------------------------------------------- Punkt P und Name

// Punkt P auf f gut im Bild, deutlich neben der Winkelhalbierenden, nicht auf einer Achse und nicht dicht an einer Asymptote
// (dort stimmen Kommazahlen nicht mehr; Ausschnitt ist ein Quadrat). Stufe 1 streng; Stufe 2 darf P nah an einer Achse liegen
// (Kurven, die an einer Achse kleben wie 16x³ − 7), Stufe 3 auch nah an Rand, Winkelhalbierender und Asymptote (Kurven in einem
// schmalen Streifen wie 1/(5 + 4eˣ) − 3)
const POINT_TIERS = [
  { margin: 0.12, axes: 0.08, off: 0.12, asymptote: 0.04 },
  { margin: 0.06, axes: 0, off: 0.06, asymptote: 0.01 },
  { margin: 0.02, axes: 0, off: 0.02, asymptote: 1e-4 },
] as const
function pickPoint(curve: readonly (readonly Pt[])[], v: GraphView, e: Edges, tier: 0 | 1 | 2 = 0): Pt | null {
  const t = POINT_TIERS[tier]
  const size = width(v)
  const [cx, cy] = [(v.x0 + v.x1) / 2, (v.y0 + v.y1) / 2]
  let best: Pt | null = null
  let bestScore = -Infinity
  for (const seg of curve)
    for (const p of seg) {
      if (!inner(v, p, t.margin) || p.some((c) => Math.abs(c) < t.axes * size)) continue
      if (nearEdge(p, e, t.asymptote * size, t.asymptote * size)) continue
      const off = Math.abs(p[1] - p[0]) / size
      if (off < t.off) continue
      const axes = tier === 0 ? 0 : Math.min(Math.abs(p[0]), Math.abs(p[1]), 0.1 * size) / size
      const score = Math.min(off, 0.3) + axes - (0.3 * Math.hypot(p[0] - cx, p[1] - cy)) / size
      if (score > bestScore) {
        best = p
        bestScore = score
      }
    }
  return best
}

// liegt p dicht an einer Asymptote oder einem Ende der Kurve (Abstand dx waagrecht, dy senkrecht)?
function nearEdge(p: Pt, e: Edges, dx: number, dy: number): boolean {
  return (
    e.horizontal.some((a) => Math.abs(p[1] - a.at) < dy) ||
    e.vertical.some((a) => Math.abs(p[0] - a.at) < dx) ||
    e.ends.some((end) => Math.abs(p[0] - end.d) < dx && Math.abs(p[1] - end.y) < dy)
  )
}

// Stelle für den Namen f: auf der Kurve, gut im Bild, nicht an den Achsen (dort liegen die Balken), nicht auf einer Asymptote
// oder einem Ende, mit Spiegeln möglichst weit weg von der Winkelhalbierenden (dort steht später f^{-1}) und nicht bei P
function pickLabel(curve: readonly (readonly Pt[])[], v: GraphView, e: Edges, mirrored: boolean, avoid: Pt | null): Pt {
  const [w, h] = [width(v), height(v)]
  let best: Pt | null = null
  let bestScore = -Infinity
  for (const seg of curve)
    for (const p of seg) {
      if (!inner(v, p, 0.07)) continue
      const edgePenalty = nearEdge(p, e, 0.05 * w, 0.05 * h) ? 1 : 0
      // Abstand von den Achsen (dort stehen auch die Namen der Balken)
      const axes = Math.min(Math.abs(p[0]) / w, 0.1) + Math.min(Math.abs(p[1]) / h, 0.14)
      const off = mirrored ? Math.min(Math.abs(p[1] - p[0]) / w, 0.35) : 0
      const dist = avoid ? Math.hypot((p[0] - avoid[0]) / w, (p[1] - avoid[1]) / h) : 0
      const far = avoid ? Math.min(dist, 0.25) - (dist < 0.12 ? 1 : 0) : 0
      // ohne Spiegeln: lieber rechts im Bild
      const right = mirrored ? 0 : 0.2 * ((p[0] - v.x0) / w)
      const score = off + far + 2 * axes + right - edgePenalty
      if (score > bestScore) {
        best = p
        bestScore = score
      }
    }
  return best ?? curve.flat().find((p) => inView(v, p)) ?? [v.x0, v.y0]
}

// ---------------------------------------------------------------- Bild

const unbroken = (tex: string) => '$ {' + tex + '}$'
const listLatex = (xs: readonly string[]) => (xs.length === 1 ? xs[0] : `${xs.slice(0, -1).join(', ')} und ${xs.at(-1)}`)

export function mirrorFigure(o: MirrorInput): MirrorFigure {
  const edges = edgesOf(o)
  const view = chooseView(o, edges)
  const curve = samplePieces(o, view).flat()
  const { ends, asymptotes } = endsAndAsymptotes(edges, view)
  const D = setLatex(o.domain)
  const W = setLatex(o.range)
  const common = { view, curve, domainBars: barsOf(o.domain, view.x0, view.x1), rangeBars: barsOf(o.range, view.y0, view.y1), ends, asymptotes }
  if (!o.inverse) {
    const horizontal = asymptotes.filter((a) => a.horizontal).map((a) => unbroken(`y = ${a.latex}`))
    const approach =
      horizontal.length === 0 ? '' : horizontal.length === 1 ? ` Der gestrichelten Linie ${horizontal[0]} kommt er beliebig nahe, erreicht sie aber nie.` : ` Den gestrichelten Linien ${listLatex(horizontal)} kommt er beliebig nahe, erreicht sie aber nie.`
    return {
      ...common,
      label: pickLabel(curve, view, edges, false, null),
      caption: `Blau der Graph von $f$. An der $x$-Achse ${unbroken(`D_f = ${D}`)}, an der $y$-Achse ${unbroken(`W_f = ${W}`)}: alle Höhen, die der Graph erreicht.${approach}`,
    }
  }
  const point = pickPoint(curve, view, edges) ?? pickPoint(curve, view, edges, 1) ?? pickPoint(curve, view, edges, 2)
  const mistake = curve.map((seg) => seg.map(([x, y]): Pt => [x, -y]))
  return {
    ...common,
    label: pickLabel(curve, view, edges, true, point),
    mirror: { point, mistake },
    caption: `Blau der Graph von $f$, an der $x$-Achse ${unbroken(`D_f = ${D}`)}, an der $y$-Achse ${unbroken(`W_f = ${W}`)}. Spiegle ihn an der Winkelhalbierenden $y = x$.`,
    mirroredCaption: `Violett der Graph von $f^{-1}$, das Spiegelbild an $y = x$: Aus jedem Punkt $P(a \\mid b)$ wird $P'(b \\mid a)$. Die Balken haben die Achse getauscht: ${unbroken(`D_{f^{-1}} = W_f = ${W}`)} und ${unbroken(`W_{f^{-1}} = D_f = ${D}`)}.`,
    mistakeCaption: `Rot an der $x$-Achse gespiegelt: $-f(x)$. Das ist nicht die Umkehrfunktion, denn dabei bleibt $x$ stehen und nur $y$ wechselt das Vorzeichen. Die Umkehrfunktion vertauscht $x$ und $y$: Spiegeln an $y = x$.`,
  }
}
