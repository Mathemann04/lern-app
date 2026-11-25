import { coolingCurve } from './coolingCurve.ts'
import { type CoolingEvent, type Diagram, type Phase, coolingEvents, eutecticStructure, stateAt } from './phaseDiagram.ts'

// Gefüge als Bild (M5 Schritt 3b-1, docs/WERKSTOFFKUNDE.md Kapitel 5, „Gefügeschemata“): Was man im Schliff einer langsam
// abgekühlten Legierung sähe, schematisch in einem Kreis. Die Anteile kommen aus der Diagramm-Engine (Hebel, Gefügeanteile
// unter T_E); die Flächen im Kreis haben genau diese Anteile (Massenanteile als Flächenanteile, schematisch). Nichts ist von
// Folien abgezeichnet.
//
// Aufbau: Der Kreis ist in Körner geteilt (Voronoi um feste Keime). Jedes Korn besteht aus Schichten von innen nach außen,
// jede Schicht ist eine verkleinerte Kopie des Korns um seinen Keim (Faktor √Anteil, so stimmt die Fläche): zuerst die
// Kristalle, die zuerst entstanden sind (Primärkristalle, beim Peritektikum der Kern α), dann das, was später kam (Eutektikum,
// Hülle β), außen die Restschmelze. Das Eutektikum ist ein feines Gemenge aus Streifen (Lamellen) der beiden Phasen im
// Verhältnis seiner Zusammensetzung; Ausscheidungen sind kleine Punkte in einer Schicht.

export type Fill =
  | { readonly kind: 'phase'; readonly phase: Phase }
  // ratio: Anteil der rechten Phase im Eutektikum (Breite ihrer Streifen)
  | { readonly kind: 'eutectic'; readonly left: Phase; readonly right: Phase; readonly ratio: number }
  | { readonly kind: 'melt' }

// share: Anteil an der ganzen Fläche (alle Schichten zusammen 1)
export type Layer = { readonly fill: Fill; readonly share: number }

export type Structure = {
  readonly layers: readonly Layer[]
  // Ausscheidungen: Punkte der Phase in Schicht layer, share = Anteil an der ganzen Fläche
  readonly precipitates: { readonly phase: Phase; readonly share: number; readonly layer: number } | null
  // Kristallgemisch aus ganzen Körnern zweier Phasen nebeneinander (nur als falsche Antwort: Eutektikum als Körner gezeichnet);
  // dann gelten layers nicht
  readonly mixture: { readonly phases: readonly [Phase, Phase]; readonly shares: readonly [number, number] } | null
}

const EPS = 1e-9
// kleinere Ausscheidungen (knapp unter der Solvus) zeichnet das Bild nicht
const MIN_VISIBLE = 0.005
const MELT: Fill = { kind: 'melt' }
const phaseFill = (phase: Phase): Fill => ({ kind: 'phase', phase })
const plain = (layers: readonly Layer[]): Structure => ({ layers, precipitates: null, mixture: null })

// Die beiden festen Phasen eines Systems von links nach rechts (α und β bzw. A und B); bei der Linse nur α
export function solidPair(d: Diagram): readonly [Phase, Phase] | null {
  const f = d.fields.find((x) => x.phases.length === 2 && x.phases.every((p) => p.id !== 'S' && p.id !== 'SA' && p.id !== 'SB'))
  return f ? [f.phases[0], f.phases[1]] : null
}

// Die andere feste Phase (α ↔ β, A ↔ B)
export function otherSolid(d: Diagram, p: Phase): Phase | null {
  const pair = solidPair(d)
  if (!pair) return null
  return pair[0].id === p.id ? pair[1] : pair[1].id === p.id ? pair[0] : null
}

// Enden der eutektischen Waagrechten (Löslichkeitsgrenzen bei T_E; ohne Löslichkeit die Achsen)
function eutecticEnds(d: Diagram): [number, number] | null {
  const s = d.system
  if (s.type === 'eutectic') return [0, 100]
  if (s.type === 'eutecticSolubility') return [s.alphaMax, s.betaMax]
  return null
}

// Gefüge einer Legierung c₀ bei der Temperatur T nach langsamem Abkühlen aus der Schmelze (Gleichgewicht). null auf einer Linie
// und bei unmischbaren Stoffen (dort gäbe es Schichten statt Körner).
export function structureAt(d: Diagram, c0: number, t: number): Structure | null {
  const s = d.system
  if (s.type === 'immiscible') return null
  const st = stateAt(d, c0, t)
  if (!st) return null
  const melt = st.phases.find((p) => p.phase.id === 'S')
  if (melt && st.phases.length === 1) return plain([{ fill: MELT, share: 1 }])
  if (melt) {
    // Kristalle in der Restschmelze (nach einem Peritektikum ist α aufgezehrt, dann sind es β-Kristalle)
    const x = st.phases.find((p) => p.phase.id !== 'S')!
    return plain([
      { fill: phaseFill(x.phase), share: x.w },
      { fill: MELT, share: melt.w },
    ])
  }
  if (st.phases.length === 1) return plain([{ fill: phaseFill(st.phases[0].phase), share: 1 }])
  // zwei feste Phasen: Wie das Gefüge aussieht, entscheidet der Weg von oben
  const above = coolingEvents(d, c0).filter((e) => e.t > t + EPS)
  const last = above.at(-1)
  if (!last) return null
  if (last.kind === 'halt' && last.line === 'eutectic') {
    const es = eutecticStructure(d, c0)
    const pair = solidPair(d)
    const ends = eutecticEnds(d)
    if (!es || !pair || !ends || (s.type !== 'eutectic' && s.type !== 'eutecticSolubility')) return null
    const eutectic: Fill = { kind: 'eutectic', left: pair[0], right: pair[1], ratio: (s.cE - ends[0]) / (ends[1] - ends[0]) }
    if (es.wPrimary <= EPS) return plain([{ fill: eutectic, share: 1 }])
    const layers = [
      { fill: phaseFill(es.primary), share: es.wPrimary },
      { fill: eutectic, share: es.wEutectic },
    ]
    // Mit Randlöslichkeit scheidet sich aus den Primärkristallen (Zusammensetzung an der Grenze bei T_E) die andere Phase aus,
    // so viel, wie der Hebel bei T für diese Zusammensetzung gibt
    if (s.type !== 'eutecticSolubility') return plain(layers)
    const other = otherSolid(d, es.primary)!
    const cPrimary = es.primary.id === pair[0].id ? ends[0] : ends[1]
    const w = stateAt(d, cPrimary, t)?.phases.find((p) => p.phase.id === other.id)?.w ?? 0
    return { layers, precipitates: es.wPrimary * w >= MIN_VISIBLE ? { phase: other, share: es.wPrimary * w, layer: 0 } : null, mixture: null }
  }
  if (last.kind === 'halt' && last.line === 'peritectic') {
    // S + α → β: β wächst als Hülle um die α-Kristalle, α bleibt als Kern, so viel wie direkt unter T_P. Was sich danach im
    // Festen ändert (die Solvus wandert), scheidet sich aus: α in der Hülle oder β im Kern, so viel, wie der Hebel bei T sagt
    const pair = solidPair(d)
    const below = stateAt(d, c0, last.t - 1e-3 * (s.tMax - s.tMin))
    if (!pair || !below) return null
    const [alpha, beta] = pair
    const share = (x: typeof st, id: string) => x.phases.find((p) => p.phase.id === id)?.w ?? 0
    // ein kaum sichtbarer Kern (Legierung an der Grenze von β) zählt nicht; dann ist alles α eine Ausscheidung
    const core = share(below, alpha.id) > MIN_VISIBLE ? share(below, alpha.id) : 0
    const more = share(st, alpha.id) - core
    const layers = core > 0 ? [{ fill: phaseFill(alpha), share: core }, { fill: phaseFill(beta), share: 1 - core }] : [{ fill: phaseFill(beta), share: 1 }]
    const precipitates =
      Math.abs(more) < MIN_VISIBLE
        ? null
        : more > 0
          ? { phase: alpha, share: more, layer: layers.length - 1 }
          : layers.length === 2
            ? { phase: beta, share: -more, layer: 0 }
            : null
    return { layers, precipitates, mixture: null }
  }
  // über die Solvus (oder am Ende der Waagrechten) aus einem Feld mit einer festen Phase: deren Körner, darin Ausscheidungen
  const from = d.fields.find((f) => f.id === last.above)
  const host = from?.phases.find((p) => p.id !== 'S')
  if (!host) return null
  const other = st.phases.find((p) => p.phase.id !== host.id)
  if (!other || !st.phases.some((p) => p.phase.id === host.id)) return null
  return { layers: [{ fill: phaseFill(host), share: 1 }], precipitates: other.w >= MIN_VISIBLE ? { phase: other.phase, share: other.w, layer: 0 } : null, mixture: null }
}

// Gefüge mitten in einem Haltepunkt: Die Umwandlung ist zur Hälfte abgelaufen
export function haltStructure(d: Diagram, c0: number, e: CoolingEvent): Structure | null {
  const s = d.system
  const range = s.tMax - s.tMin
  if (e.line === 'eutectic') {
    const es = eutecticStructure(d, c0)
    const below = structureAt(d, c0, e.t - 1e-3 * range)
    if (!es || !below) return null
    const eutectic = below.layers.at(-1)!.fill
    const rest = es.wEutectic / 2
    return plain([...(es.wPrimary > EPS ? [{ fill: below.layers[0].fill, share: es.wPrimary }] : []), { fill: eutectic, share: rest }, { fill: MELT, share: rest }])
  }
  if (e.line === 'peritectic') {
    const up = stateAt(d, c0, e.t + 1e-3 * range)
    const down = stateAt(d, c0, e.t - 1e-3 * range)
    const pair = solidPair(d)
    if (!up || !down || !pair) return null
    const share = (st: typeof up, id: string) => st.phases.find((p) => p.phase.id === id)?.w ?? 0
    const [alpha, beta] = pair
    const a = (share(up, alpha.id) + share(down, alpha.id)) / 2
    const b = share(down, beta.id) / 2
    return plain([
      ...(a > EPS ? [{ fill: phaseFill(alpha), share: a }] : []),
      { fill: phaseFill(beta), share: b },
      { fill: MELT, share: 1 - a - b },
    ])
  }
  return null
}

// Ein Kreis je Abschnitt der Abkühlkurve (Nummer i + 1 gehört zu coolingCurve(…).pieces[i]): in einem Feld das Gefüge am
// Ende des Abschnitts (knapp über dem nächsten Knick oder Haltepunkt, im letzten Abschnitt am unteren Rand), bei einem
// Haltepunkt das Gefüge in seiner Mitte. Schmelze und Kristalle, die an der Solidus enden, zeigt der Kreis in der Mitte des
// Abschnitts (am Ende wäre schon fast alles fest). null, wenn ein Gefüge nicht zu zeichnen ist (unmischbare Stoffe).
export type Stage = { readonly t: number; readonly halt: boolean; readonly structure: Structure }

export function coolingStages(d: Diagram, c0: number): readonly Stage[] | null {
  const s = d.system
  const delta = 1e-3 * (s.tMax - s.tMin)
  const pieces = coolingCurve(d, c0).pieces
  const out: Stage[] = []
  for (const [i, p] of pieces.entries()) {
    let t: number
    if (p.kind === 'halt') t = p.t
    else if (p.tLo === s.tMin) t = s.tMin + delta
    else if (p.field.phases.some((x) => x.id === 'S') && p.field.phases.length === 2 && pieces[i + 1]?.kind !== 'halt') t = (p.tHi + p.tLo) / 2
    else t = p.tLo + delta
    const structure = p.kind === 'halt' ? haltStructure(d, c0, p.event) : structureAt(d, c0, t)
    if (!structure) return null
    out.push({ t, halt: p.kind === 'halt', structure })
  }
  return out
}

// ---------------------------------------------------------------- Falsche Gefüge (Antworten zum Wählen)

// Typische Fehler beim Gefüge als Bild (generators/gefuegeBild.ts ordnet sie den Fehlerregeln zu):
// seite: Kristalle der anderen Seite; anteile: Anteile der beiden Schichten vertauscht; koerner: Eutektikum als einzelne
// Körner beider Phasen (Phasenanteile statt Gefüge); schmelze: unter der Waagrechten noch Schmelze statt Eutektikum; ohne:
// Ausscheidungen vergessen; teilchen: Ausscheidungen, obwohl sich nichts löst; eutektikum: in der Schmelze wächst Eutektikum
// statt Primärkristallen; randfeld: Eutektikum, obwohl die Senkrechte die Waagrechte nicht trifft; fest: schon alles fest.
export const WRONG_STRUCTURES = ['seite', 'anteile', 'koerner', 'schmelze', 'ohne', 'teilchen', 'eutektikum', 'randfeld', 'fest'] as const
export type WrongStructure = (typeof WRONG_STRUCTURES)[number]

const MIN_PRECIPITATES = 0.03

// null, wenn es den Fehler hier nicht gibt oder das Bild gleich aussähe
export function wrongStructure(d: Diagram, c0: number, t: number, kind: WrongStructure): Structure | null {
  const truth = structureAt(d, c0, t)
  const st = truth && wrongOf(d, c0, t, truth, kind)
  return st && structureText(st) !== structureText(truth) ? st : null
}

function wrongOf(d: Diagram, c0: number, t: number, truth: Structure, kind: WrongStructure): Structure | null {
  const s = d.system
  const pair = solidPair(d)
  if (truth.mixture || !pair) return null
  const { layers, precipitates } = truth
  const kinds = layers.map((l) => l.fill.kind)
  const eutecticSystem = s.type === 'eutectic' || s.type === 'eutecticSolubility'
  const eutecticFill = (): Fill | null => {
    const ends = eutecticEnds(d)
    if (!ends || !eutecticSystem) return null
    return { kind: 'eutectic', left: pair[0], right: pair[1], ratio: (s.cE - ends[0]) / (ends[1] - ends[0]) }
  }
  switch (kind) {
    case 'seite': {
      const swap = (p: Phase) => otherSolid(d, p)
      if (layers.some((l) => l.fill.kind === 'phase' && !swap(l.fill.phase))) return null
      return {
        layers: layers.map((l) => (l.fill.kind === 'phase' ? { ...l, fill: phaseFill(swap(l.fill.phase)!) } : l)),
        precipitates: precipitates ? { ...precipitates, phase: swap(precipitates.phase)! } : null,
        mixture: null,
      }
    }
    case 'anteile': {
      if (layers.length !== 2) return null
      const [a, b] = layers
      return {
        layers: [
          { ...a, share: b.share },
          { ...b, share: a.share },
        ],
        precipitates: precipitates && precipitates.layer === 0 ? { ...precipitates, share: (precipitates.share * b.share) / a.share } : precipitates,
        mixture: null,
      }
    }
    case 'koerner': {
      if (!kinds.includes('eutectic')) return null
      const st = stateAt(d, c0, t)
      if (!st || st.phases.length !== 2) return null
      return { layers: [], precipitates: null, mixture: { phases: [st.phases[0].phase, st.phases[1].phase], shares: [st.phases[0].w, st.phases[1].w] } }
    }
    case 'schmelze':
      if (kinds.at(-1) !== 'eutectic' || layers.length < 2) return null
      return { layers: [...layers.slice(0, -1), { fill: MELT, share: layers.at(-1)!.share }], precipitates: null, mixture: null }
    case 'ohne':
      return precipitates && precipitates.share >= MIN_PRECIPITATES ? { ...truth, precipitates: null } : null
    case 'teilchen': {
      if (s.type !== 'eutectic' || layers[0]?.fill.kind !== 'phase' || !kinds.includes('eutectic')) return null
      return { ...truth, precipitates: { phase: otherSolid(d, layers[0].fill.phase)!, share: 0.1 * layers[0].share, layer: 0 } }
    }
    case 'eutektikum': {
      const fill = eutecticFill()
      if (!fill || layers.length !== 2 || kinds[0] !== 'phase' || kinds[1] !== 'melt') return null
      return plain([{ fill, share: layers[0].share }, layers[1]])
    }
    case 'randfeld': {
      // Hebel wie für ein Eutektikum, aber bis zur Achse (die Waagrechte reicht hier gar nicht bis zur Legierung)
      const fill = eutecticFill()
      if (!fill || s.type !== 'eutecticSolubility' || layers.length !== 1 || layers[0].fill.kind !== 'phase') return null
      const left = layers[0].fill.phase.id === pair[0].id
      const w = left ? (s.cE - c0) / s.cE : (c0 - s.cE) / (100 - s.cE)
      if (!(w > 0 && w < 1)) return null
      return plain([layers[0].fill, fill].map((f, i) => ({ fill: f, share: i === 0 ? w : 1 - w })))
    }
    case 'fest':
      if (layers.length !== 2 || kinds[0] !== 'phase' || kinds[1] !== 'melt') return null
      return plain([{ fill: layers[0].fill, share: 1 }])
  }
}

// ---------------------------------------------------------------- Worte

export const percentText = (w: number) => `${Math.round(w * 100)} %`
const about = (w: number) => `etwa ${percentText(w)}`
const crystals = (p: Phase) => (p.id === 'S' ? 'Schmelze' : p.name)

function fillName(f: Fill, first: boolean): string {
  if (f.kind === 'melt') return 'Restschmelze'
  if (f.kind === 'eutectic') return 'Eutektikum'
  return first ? crystals(f.phase) : `${f.phase.symbol}-Hülle`
}

// Beschreibung in Worten (Vorlesehilfe, Liste unter dem Bild, Antworten); Anteile auf ganze Prozent
export function structureText(st: Structure): string {
  if (st.mixture) {
    const [p, q] = st.mixture.phases
    return `${p.symbol}-Körner (${about(st.mixture.shares[0])}) neben ${q.symbol}-Körnern (${about(st.mixture.shares[1])}), ohne Eutektikum`
  }
  const { layers } = st
  const prec = st.precipitates ? `, darin ausgeschiedene ${st.precipitates.phase.symbol}-Teilchen (${about(st.precipitates.share)})` : ''
  if (layers.length === 1) {
    const f = layers[0].fill
    if (f.kind === 'melt') return 'nur Schmelze'
    if (f.kind === 'eutectic') return 'nur Eutektikum'
    return `nur ${crystals(f.phase)}${prec}`
  }
  const [core, ...rest] = layers
  // Primärkristalle heißen so, wenn später ein Eutektikum dazukommt
  const primary = layers.some((l) => l.fill.kind === 'eutectic') ? 'primäre ' : ''
  const coreText = core.fill.kind === 'phase' ? `${primary}${crystals(core.fill.phase)} (${about(core.share)})` : `${fillName(core.fill, true)} (${about(core.share)})`
  const precIn = (layer: number) => (st.precipitates?.layer === layer ? prec : '')
  const restText = rest.map((l, i) => `${fillName(l.fill, false)} (${about(l.share)})${precIn(i + 1)}`)
  return `${coreText}${precIn(0)}, dazu ${restText.join(' und ')}`
}

// ---------------------------------------------------------------- Körner im Kreis

export type P2 = { readonly x: number; readonly y: number }
export type Grain = { readonly seed: P2; readonly poly: readonly P2[]; readonly area: number }
export type GrainLayout = { readonly circle: readonly P2[]; readonly area: number; readonly grains: readonly Grain[] }

// Keime im Einheitskreis (drei Anordnungen, damit nicht jedes Bild gleich aussieht; innerhalb eines Bilds immer dieselbe)
const SEEDS: readonly (readonly [number, number])[][] = [
  [
    [0.05, -0.02],
    [0.58, -0.36],
    [0.63, 0.3],
    [0.12, 0.64],
    [-0.46, 0.45],
    [-0.66, -0.12],
    [-0.28, -0.62],
    [0.2, -0.7],
  ],
  [
    [-0.12, 0.08],
    [0.42, -0.5],
    [0.7, 0.05],
    [0.4, 0.58],
    [-0.22, 0.7],
    [-0.68, 0.26],
    [-0.6, -0.4],
    [-0.08, -0.62],
  ],
  [
    [0.18, 0.12],
    [-0.36, -0.18],
    [0.22, -0.58],
    [0.72, -0.18],
    [0.58, 0.5],
    [0.0, 0.7],
    [-0.6, 0.42],
    [-0.62, -0.58],
  ],
]
export const LAYOUT_COUNT = SEEDS.length
const CIRCLE_POINTS = 72

export const polygonArea = (poly: readonly P2[]) => Math.abs(poly.reduce((sum, p, i) => sum + p.x * poly[(i + 1) % poly.length].y - poly[(i + 1) % poly.length].x * p.y, 0)) / 2

// Teil des konvexen Vielecks, der näher an a liegt als an b (Sutherland-Hodgman an der Mittelsenkrechten)
function clipCloser(poly: readonly P2[], a: P2, b: P2): P2[] {
  const [nx, ny] = [b.x - a.x, b.y - a.y]
  const c = (b.x * b.x + b.y * b.y - a.x * a.x - a.y * a.y) / 2
  const side = (p: P2) => nx * p.x + ny * p.y - c // ≤ 0: näher an a
  const out: P2[] = []
  for (let i = 0; i < poly.length; i++) {
    const [p, q] = [poly[i], poly[(i + 1) % poly.length]]
    const [sp, sq] = [side(p), side(q)]
    if (sp <= 0) out.push(p)
    if ((sp < 0 && sq > 0) || (sp > 0 && sq < 0)) {
      const k = sp / (sp - sq)
      out.push({ x: p.x + k * (q.x - p.x), y: p.y + k * (q.y - p.y) })
    }
  }
  return out
}

const layoutCache = new Map<number, GrainLayout>()

export function grainLayout(variant: number): GrainLayout {
  const known = layoutCache.get(variant)
  if (known) return known
  const circle = Array.from({ length: CIRCLE_POINTS }, (_, i) => ({ x: Math.cos((2 * Math.PI * i) / CIRCLE_POINTS), y: Math.sin((2 * Math.PI * i) / CIRCLE_POINTS) }))
  const seeds = SEEDS[((variant % LAYOUT_COUNT) + LAYOUT_COUNT) % LAYOUT_COUNT].map(([x, y]) => ({ x, y }))
  const grains = seeds.map((seed) => {
    let poly: P2[] = circle
    for (const other of seeds) if (other !== seed) poly = clipCloser(poly, seed, other)
    return { seed, poly, area: polygonArea(poly) }
  })
  const layout = { circle, area: polygonArea(circle), grains }
  layoutCache.set(variant, layout)
  return layout
}

// Korn um seinen Keim verkleinert (Faktor k für die Länge, k² für die Fläche); für k ≤ 1 bleibt es im Korn (konvex)
export const scaled = (g: Grain, k: number): P2[] => g.poly.map((p) => ({ x: g.seed.x + k * (p.x - g.seed.x), y: g.seed.y + k * (p.y - g.seed.y) }))

// Grenzen der Schichten: Faktor je Schicht (außen jeweils), aus der Summe der Anteile bis dahin
export function layerScales(st: Structure): number[] {
  let sum = 0
  return st.layers.map((l, i) => {
    sum += l.share
    return i === st.layers.length - 1 ? 1 : Math.sqrt(Math.min(1, Math.max(0, sum)))
  })
}

// Kristallgemisch: welche Körner zur zweiten Phase gehören (Fläche so nah wie möglich am Anteil)
export function mixtureGrains(layout: GrainLayout, share: number): boolean[] {
  const n = layout.grains.length
  let best = 0
  let bestDiff = Infinity
  for (let mask = 0; mask < 1 << n; mask++) {
    let area = 0
    for (let i = 0; i < n; i++) if (mask & (1 << i)) area += layout.grains[i].area
    const diff = Math.abs(area / layout.area - share)
    if (diff < bestDiff - 1e-12) [best, bestDiff] = [mask, diff]
  }
  return layout.grains.map((_, i) => (best & (1 << i)) !== 0)
}

// Abstand eines Punkts vom Rand eines konvexen Vielecks (positiv innen)
export function insideDistance(p: P2, poly: readonly P2[]): number {
  let min = Infinity
  const orient = Math.sign(poly.reduce((sum, a, i) => sum + a.x * poly[(i + 1) % poly.length].y - poly[(i + 1) % poly.length].x * a.y, 0))
  for (let i = 0; i < poly.length; i++) {
    const [a, b] = [poly[i], poly[(i + 1) % poly.length]]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    if (len < 1e-12) continue
    // links der Kante (bei Drehung gegen den Uhrzeiger) ist innen
    min = Math.min(min, (orient * ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x))) / len)
  }
  return min
}

// Kandidaten für Ausscheidungen: Sechseckraster im Einheitskreis, leicht verschoben; feinere Raster für kleine Körner
function hexGrid(h: number): readonly P2[] {
  const out: P2[] = []
  const rows = Math.ceil(1 / (h * 0.866))
  const cols = Math.ceil(1 / h) + 1
  for (let r = -rows; r <= rows; r++) {
    for (let c = -cols; c <= cols; c++) {
      const jx = Math.sin(r * 12.9898 + c * 78.233) * 0.15 * h
      const jy = Math.cos(r * 39.3468 + c * 11.135) * 0.15 * h
      const p = { x: (c + (r % 2 === 0 ? 0 : 0.5)) * h + jx, y: r * h * 0.866 + jy }
      if (Math.hypot(p.x, p.y) < 0.95) out.push(p)
    }
  }
  return out
}
// Raster mit Abstand h und größtem Radius der Punkte (weniger als ein Drittel des Abstands, damit sie sich nicht berühren)
const GRIDS = [0.17, 0.11, 0.075, 0.05].map((h) => ({ max: 0.38 * h, points: hexGrid(h) }))
const MIN_DOTS = 12

export const DOT_MAX = GRIDS[0].max
export function precipitateDots(layout: GrainLayout, st: Structure): { readonly at: P2; readonly r: number; readonly grain: number }[] {
  const pr = st.precipitates
  if (!pr || pr.share <= 0) return []
  const scales = layerScales(st)
  const outer = scales[pr.layer]
  const inner = pr.layer === 0 ? 0 : scales[pr.layer - 1]
  let best: { at: P2; r: number; grain: number }[] = []
  for (const grid of GRIDS) {
    const places: { at: P2; grain: number }[] = []
    for (const [grain, g] of layout.grains.entries()) {
      const host = scaled(g, outer)
      const hole = inner > 0 ? scaled(g, inner) : null
      for (const at of grid.points) {
        if (insideDistance(at, host) < grid.max * 1.15) continue
        if (hole && insideDistance(at, hole) > -grid.max * 1.15) continue
        places.push({ at, grain })
      }
    }
    if (places.length === 0) continue
    const r = Math.sqrt((pr.share * layout.area) / (places.length * Math.PI))
    best = places.map((p) => ({ ...p, r: Math.min(r, grid.max) }))
    if (places.length >= MIN_DOTS && r <= grid.max) return best
  }
  return best
}
