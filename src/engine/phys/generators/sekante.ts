import type { GraphFigure, GraphLine, GraphPoint } from '../../analysis/graph.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { DIA_TEX } from '../diagram.ts'
import { unitTex } from '../motion.ts'
import { type CurveDiagram, type SecantFigure, curveChart, curveSlope, curveValue, curveView, lineOf, makeCurve } from '../secant.ts'
import {
  type AUnit,
  type Ctx,
  type Grid,
  type Noun,
  type TextWrong,
  type VScale,
  type XScale,
  V_UNITS,
  X_UNITS,
  attempt,
  das,
  der,
  die,
  formulaStep,
  g,
  levelRules,
  n,
  nice,
  numStep,
  q,
  r12,
  textStep,
  unique,
  usable,
} from './diagramme.ts'
import type { PhysCalc, PhysGenerator } from './shared.ts'

// Tätigkeit „Diagramme“ (M10 Schritt 4a-2), Baustein „Sekante und Tangente“ (Id „sekante-tangente“; docs/PHYSIK.md, „Bewegungen
// geradeaus“: mittlere Geschwindigkeit = Steigung der Sekante, momentane = Steigung der Tangente; dasselbe für a an v(t)). Die Kurven
// sind Parabeln (gleichmäßig beschleunigt bzw. gleichmäßig wachsende oder sinkende Beschleunigung) oder Sättigungskurven (Anfahren,
// die Beschleunigung wird kleiner), gebaut in Kästchen (phys/secant.ts): Punkte, die man abliest, liegen auf Gitterpunkten, ebenso
// die Punkte A und B auf einer eingezeichneten Tangente. Zwei Rechenarten, beide frei:
// - „sekante“: Grundlagen mittlere Geschwindigkeit bzw. Beschleunigung zwischen zwei Zeitpunkten (Formel, ablesen). Vertiefung mit
//   Umkehr (Vorzeichen, Weg statt Verschiebung) bzw. Einheiten der Achsen umrechnen. Klausurniveau: Wann ist die Tangente parallel
//   zur Sekante (gleichmäßig: in der Mitte der Zeitspanne) und Geschwindigkeit am Ende aus der mittleren (aus dem Stand bzw. bis zum
//   Stillstand: das Doppelte).
// - „tangente“: Grundlagen Steigung einer eingezeichneten Tangente. Vertiefung: Welche von drei Geraden ist die Tangente, Tangente
//   nach der Umkehr. Klausurniveau: Beschleunigung aus zwei Tangenten, Anfahrbeschleunigung aus der Tangente bei t = 0 (umrechnen).
// Bild „Sekante wird zur Tangente“ (ui/phys/SecantFigure.tsx) beim Ergebnis.

const T = String.raw
export const SEKANTE_PART = 'sekante-tangente'
export const SEKANTE_CARDS = {
  sekante: 'phys-dia-sekante',
  tangente: 'phys-dia-tangente',
  vergleich: 'phys-dia-sekante-tangente',
  gleich: 'phys-dia-gleichmaessig',
} as const
const C = SEKANTE_CARDS

const R = {
  kehrwert: 'phys-dia-kehrwert',
  wert: 'phys-dia-wert-statt-steigung',
  endwert: 'phys-dia-endwert',
  vorzeichen: 'phys-dia-vorzeichen',
  weg: 'phys-dia-weg-verrechnet',
  einheit: 'phys-dia-einheit-achse',
  zeit: 'phys-dia-zeitversatz',
  sekante: 'phys-sek-sekante-statt-tangente',
  tangente: 'phys-sek-tangente-statt-sekante',
  stelle: 'phys-sek-falsche-stelle',
  mitte: 'phys-sek-mitte-ohne-start',
  amEnde: 'phys-sek-mittel-am-ende',
  faktor: 'phys-sek-mittel-faktor',
  steigungA: 'phys-sek-steigung-als-a',
} as const

// ---------------------------------------------------------------- Körper

// Grenzen in SI: größte Geschwindigkeit (Betrag) und größte Beschleunigung (Betrag) über das ganze Diagramm
type Spec = { readonly grids: readonly Grid[]; readonly vMax: number; readonly aMax: number }
type XSpec = Spec & { readonly scale: XScale }
type VSpec = Spec & { readonly scale: VScale }
// Bewegung mit Umkehr im x-t-Diagramm (m und s): Satz zur Situation
type UmSpec = Spec & { readonly text: string }

type Curver = {
  readonly id: string
  readonly n: Noun
  readonly xt?: readonly XSpec[]
  readonly vt?: readonly VSpec[]
  // Anfahren mit kleiner werdender Beschleunigung (Sättigungskurve im v-t-Diagramm)
  readonly sat?: readonly VSpec[]
  // Worte für den Anfang der Bewegung, wenn nicht „anfährt“/„beim Anfahren“ (eine Sprinterin läuft los)
  readonly start?: { readonly verb: string; readonly at: string; readonly title: string }
  readonly um?: UmSpec
}

const CURVERS: readonly Curver[] = [
  {
    id: 'auto',
    n: das('Auto'),
    xt: [{ scale: 'm-s', grids: [[1, 5], [2, 10], [2, 20]], vMax: 40, aMax: 5 }],
    vt: [
      { scale: 'ms-s', grids: [[1, 2], [2, 5], [2, 2]], vMax: 40, aMax: 5 },
      { scale: 'kmh-s', grids: [[1, 10], [2, 10], [2, 20]], vMax: 40, aMax: 5 },
    ],
    sat: [{ scale: 'kmh-s', grids: [[2, 10], [5, 20], [1, 10]], vMax: 45, aMax: 5 }],
  },
  {
    id: 'zug',
    n: der('Zug'),
    xt: [
      { scale: 'm-s', grids: [[10, 50], [5, 20], [10, 100]], vMax: 45, aMax: 1.3 },
      { scale: 'km-min', grids: [[0.5, 0.5], [1, 1], [1, 2]], vMax: 45, aMax: 1.3 },
    ],
    vt: [
      { scale: 'ms-s', grids: [[10, 2], [5, 1], [10, 5]], vMax: 45, aMax: 1.3 },
      { scale: 'kmh-s', grids: [[10, 10], [20, 20], [10, 20]], vMax: 45, aMax: 1.3 },
    ],
    sat: [{ scale: 'kmh-s', grids: [[10, 10], [20, 20], [10, 20]], vMax: 45, aMax: 1.3 }],
  },
  {
    id: 'strassenbahn',
    n: die('Straßenbahn'),
    xt: [{ scale: 'm-s', grids: [[2, 5], [5, 20], [2, 10]], vMax: 20, aMax: 1.6 }],
    vt: [{ scale: 'ms-s', grids: [[2, 1], [5, 2], [2, 2]], vMax: 20, aMax: 1.6 }],
    sat: [{ scale: 'ms-s', grids: [[2, 1], [5, 2], [2, 2]], vMax: 20, aMax: 1.6 }],
  },
  {
    id: 'radfahrerin',
    n: die('Radfahrerin'),
    xt: [{ scale: 'm-s', grids: [[2, 5], [1, 2], [5, 20]], vMax: 14, aMax: 2.5 }],
    vt: [{ scale: 'ms-s', grids: [[2, 1], [1, 1], [5, 2]], vMax: 14, aMax: 2.5 }],
  },
  {
    id: 'sprinterin',
    n: die('Sprinterin'),
    start: { verb: 'losläuft', at: 'beim Start', title: 'Startbeschleunigung' },
    xt: [{ scale: 'm-s', grids: [[1, 5], [2, 10], [1, 2]], vMax: 12, aMax: 6 }],
    vt: [{ scale: 'ms-s', grids: [[1, 1], [0.5, 1], [1, 2]], vMax: 12, aMax: 6 }],
    sat: [{ scale: 'ms-s', grids: [[1, 2], [0.5, 1], [1, 1]], vMax: 12, aMax: 9 }],
  },
  {
    id: 'motorrad',
    n: das('Motorrad'),
    xt: [{ scale: 'm-s', grids: [[1, 5], [2, 10], [1, 10]], vMax: 50, aMax: 8 }],
    vt: [{ scale: 'kmh-s', grids: [[1, 10], [2, 20], [1, 20]], vMax: 50, aMax: 8 }],
    sat: [{ scale: 'kmh-s', grids: [[1, 10], [2, 20], [1, 20]], vMax: 50, aMax: 9 }],
  },
  {
    id: 'lkw',
    n: der('Lkw', 'Lkw'),
    xt: [{ scale: 'm-s', grids: [[2, 10], [5, 20], [2, 5]], vMax: 25, aMax: 2 }],
    vt: [{ scale: 'kmh-s', grids: [[2, 5], [5, 10], [2, 10]], vMax: 25, aMax: 2 }],
  },
  {
    id: 'flugzeug',
    n: das('Flugzeug'),
    xt: [{ scale: 'm-s', grids: [[5, 100], [2, 20], [5, 50]], vMax: 90, aMax: 4 }],
    vt: [
      { scale: 'ms-s', grids: [[5, 10], [2, 5], [10, 10]], vMax: 90, aMax: 4 },
      { scale: 'kmh-s', grids: [[5, 50], [10, 50], [5, 20]], vMax: 90, aMax: 4 },
    ],
  },
  {
    id: 'skifahrerin',
    n: die('Skifahrerin'),
    xt: [{ scale: 'm-s', grids: [[2, 10], [1, 5], [5, 20]], vMax: 25, aMax: 4 }],
    vt: [{ scale: 'ms-s', grids: [[2, 2], [1, 1], [2, 5]], vMax: 25, aMax: 4 }],
  },
  { id: 'schiff', n: das('Schiff'), xt: [{ scale: 'km-min', grids: [[1, 0.2], [2, 0.5], [1, 0.1]], vMax: 12, aMax: 0.15 }] },
  { id: 'aufzug', n: der('Aufzug'), vt: [{ scale: 'ms-s', grids: [[1, 0.5], [0.5, 0.5], [1, 1]], vMax: 4, aMax: 1.6 }] },
  {
    id: 'ruderboot',
    n: das('Ruderboot'),
    xt: [{ scale: 'm-s', grids: [[2, 2], [5, 5], [2, 5]], vMax: 6, aMax: 1 }],
    vt: [{ scale: 'ms-s', grids: [[2, 0.5], [5, 1], [1, 0.5]], vMax: 6, aMax: 1 }],
  },
  {
    id: 'rollwagen',
    n: der('Rollwagen'),
    um: { grids: [[0.5, 0.2], [1, 0.2], [0.5, 0.1]], vMax: 2, aMax: 1.5, text: 'Ein Rollwagen wird eine schräge Fahrbahn hinaufgestoßen. Er wird gleichmäßig langsamer, hält an und rollt wieder hinab.' },
  },
  {
    id: 'kugel',
    n: die('Kugel'),
    um: { grids: [[0.5, 0.1], [1, 0.2], [0.2, 0.05]], vMax: 1.5, aMax: 2.5, text: 'Eine Kugel wird in einer geneigten Rinne hinaufgerollt. Sie wird gleichmäßig langsamer, hält an und rollt zurück.' },
  },
  {
    id: 'modellauto',
    n: das('Modellauto'),
    um: { grids: [[0.5, 0.5], [1, 0.5], [1, 1]], vMax: 4, aMax: 3, text: 'Ein ferngesteuertes Modellauto bremst gleichmäßig und setzt ohne Halt zurück.' },
  },
  {
    id: 'rangierlok',
    n: die('Rangierlok'),
    um: { grids: [[5, 5], [10, 10], [5, 2]], vMax: 4, aMax: 0.6, text: 'Eine Rangierlok bremst auf einem geraden Gleis gleichmäßig und fährt ohne Halt rückwärts.' },
  },
]

// ---------------------------------------------------------------- Kurven in Kästchen

// Formen: x-t „an“ (schneller), „brems“ (langsamer, vorwärts), „umkehr“ (Scheitel im Diagramm); v-t „v-staerker“ (schneller, a wächst),
// „v-schwaecher“ (schneller, a sinkt), „v-brems“ (langsamer, Bremsen wird stärker), „v-sanft“ (langsamer, Bremsen wird schwächer),
// „sat“ (Anfahren, Sättigungskurve)
type Fam = 'an' | 'brems' | 'umkehr' | 'v-staerker' | 'v-schwaecher' | 'v-brems' | 'v-sanft' | 'sat'
const V_FAMS: readonly Fam[] = ['v-staerker', 'v-schwaecher', 'v-brems', 'v-sanft']
const V_DOWN: readonly Fam[] = ['v-brems', 'v-sanft']

// in Kästchen τ (Zeit) und η (Wert): Parabel η = e0 + (p/q)·τ·(τ − m) mit Scheitel bei τ = m/2, Sättigung η = H·τ/(τ + c)
type Box = { readonly type: 'poly'; readonly p: number; readonly q: number; readonly m: number; readonly e0: number } | { readonly type: 'sat'; readonly H: number; readonly c: number }

const KS: readonly (readonly [number, number])[] = [[1, 8], [1, 6], [1, 4], [1, 3], [3, 8], [1, 2], [2, 3], [3, 4], [1, 1]]
const UP: Readonly<Record<Exclude<Fam, 'sat'>, boolean>> = { an: true, brems: false, umkehr: false, 'v-staerker': true, 'v-schwaecher': false, 'v-brems': false, 'v-sanft': true }

const etaOf = (b: Box, t: number) => (b.type === 'poly' ? b.e0 + (b.p * t * (t - b.m)) / b.q : (b.H * t) / (t + b.c))
// Gitterpunkt der Kurve: ganzes τ mit ganzem η
const isHit = (b: Box, t: number) => (b.type === 'poly' ? (b.p * t * (t - b.m)) % b.q === 0 : (b.H * t) % (t + b.c) === 0)
// Steigung in Kästchen als Bruch [Zähler, Nenner]
const slopeFrac = (b: Box, t: number): readonly [number, number] => (b.type === 'poly' ? [b.p * (2 * t - b.m), b.q] : [b.H * b.c, (t + b.c) ** 2])

function drawBox(rng: Rng, fam: Fam, N: number, o: { readonly m?: number; readonly e0Min?: number }): Box | null {
  if (fam === 'sat') {
    const H = rng.int(4, 9)
    const c = rng.int(1, 4)
    const top = (H * N) / (N + c)
    return top >= 3 ? { type: 'sat', H, c } : null
  }
  const [a, q0] = rng.pick(KS)
  const p = UP[fam] ? a : -a
  const m = o.m ?? (fam === 'an' || fam === 'v-staerker' || fam === 'v-brems' ? -rng.int(0, Math.floor(N / 2)) : fam === 'umkehr' ? 2 * rng.int(Math.ceil(N / 4), Math.floor((3 * N) / 4)) : 2 * N + rng.int(0, N))
  const f = (t: number) => (p * t * (t - m)) / q0
  const vals = [f(0), f(N), ...(m / 2 > 0 && m / 2 < N ? [f(m / 2)] : [])]
  const lo = Math.min(...vals)
  const hi = Math.max(...vals)
  if (hi - lo < 3 - 1e-9 || hi - lo > 9 + 1e-9) return null
  const e0 = Math.max(Math.ceil(-lo - 1e-9), o.e0Min ?? 0) + rng.int(0, 2)
  if (e0 + hi > 10 + 1e-9) return null
  return { type: 'poly', p, q: q0, m, e0 }
}

type Pick = {
  readonly m: Curver
  readonly spec: Spec
  readonly kind: 'x' | 'v'
  readonly scale: XScale | VScale
  readonly grid: Grid
  readonly N: number
  readonly fam: Fam
  readonly box: Box
  readonly hits: readonly number[]
}

const SI_T: Readonly<Record<string, number>> = { s: 1, min: 60, h: 3600 }
const SI_Y: Readonly<Record<string, number>> = { m: 1, km: 1000, 'm/s': 1, 'km/h': 1 / 3.6 }

// in den Einheiten der Achsen; extra: Werte in Kästchen, die im Kasten liegen müssen (Punkte auf Tangenten)
function curveOf(pk: Pick, extra: readonly number[] = []): CurveDiagram {
  const [ts, ys] = pk.grid
  const b = pk.box
  const shape = b.type === 'poly' ? { type: 'poly' as const, c: [r12(ys * b.e0), r12((-ys * b.p * b.m) / (b.q * ts)), r12((ys * b.p) / (b.q * ts * ts))] } : { type: 'sat' as const, top: r12(ys * b.H), tau: r12(b.c * ts) }
  const u = pk.kind === 'x' ? X_UNITS[pk.scale as XScale] : { t: 's', y: V_UNITS[pk.scale as VScale].y, slope: 'm/s^2', factor: V_UNITS[pk.scale as VScale].factor }
  return makeCurve(
    { kind: pk.kind, shape, end: r12(pk.N * ts), tUnit: u.t, yUnit: u.y, tStep: ts, yStep: ys, slopeUnit: u.slope, slopeFactor: u.factor },
    extra.map((e) => r12(e * ys)),
  )
}

// Geschwindigkeiten und Beschleunigungen glaubhaft für den Körper
function plausible(cd: CurveDiagram, spec: Spec): boolean {
  const tf = SI_T[cd.tUnit]
  const yf = SI_Y[cd.yUnit]
  for (let i = 0; i <= 60; i++) {
    const t = (cd.end * i) / 60
    const s = curveSlope(cd, t) * (yf / tf)
    const v = cd.kind === 'x' ? s : curveValue(cd, t) * yf
    if (Math.abs(v) > spec.vMax + 1e-9) return false
    if (cd.kind === 'v' && Math.abs(s) > spec.aMax + 1e-9) return false
  }
  if (cd.kind === 'x' && cd.shape.type === 'poly' && Math.abs(2 * (cd.shape.c[2] ?? 0) * (yf / tf ** 2)) > spec.aMax + 1e-9) return false
  return true
}

type Want = {
  readonly kind: 'x' | 'v' | 'um'
  readonly fams: readonly Fam[]
  readonly scales: readonly (XScale | VScale)[]
  readonly m?: (N: number) => number
  readonly e0Min?: number
}

function pickCurve(c: Ctx, w: Want): Pick | null {
  const fam = c.rng.pick(w.fams)
  const specsOf = (x: Curver): readonly (Spec & { readonly scale: XScale | VScale })[] =>
    w.kind === 'um' ? (x.um ? [{ ...x.um, scale: 'm-s' as const }] : []) : ((w.kind === 'x' ? x.xt : fam === 'sat' ? x.sat : x.vt) ?? []).filter((s) => w.scales.includes(s.scale))
  const movers = CURVERS.filter((x) => specsOf(x).length > 0)
  if (movers.length === 0) return null
  const m = c.rng.pick(movers)
  const spec = c.rng.pick(specsOf(m))
  const grid = c.rng.pick(spec.grids)
  const N = c.rng.int(6, 10)
  const box = drawBox(c.rng, fam, N, { m: w.m?.(N), e0Min: w.e0Min })
  if (!box) return null
  const hits = Array.from({ length: N + 1 }, (_, i) => i).filter((t) => isHit(box, t))
  const pk: Pick = { m, spec, kind: w.kind === 'v' ? 'v' : 'x', scale: spec.scale, grid, N, fam, box, hits }
  return plausible(curveOf(pk), spec) ? pk : null
}

// zufällig aus einer Liste, die leer sein darf
const pickOf = <X>(c: Ctx, list: readonly X[]): X | undefined => (list.length > 0 ? c.rng.pick(list) : undefined)

// Punkt in den Einheiten der Achsen
const tOf = (pk: Pick, t: number) => r12(t * pk.grid[0])
const yOf = (pk: Pick, eta: number) => r12(eta * pk.grid[1])
const pointOf = (pk: Pick, t: number) => ({ t: tOf(pk, t), y: yOf(pk, etaOf(pk.box, t)) })

function pairs(list: readonly number[], gap: number, ok: (a: number, b: number) => boolean = () => true): (readonly [number, number])[] {
  const out: (readonly [number, number])[] = []
  for (const a of list) for (const b of list) if (b - a >= gap && ok(a, b)) out.push([a, b])
  return out
}

// Bereich der Kurve in Kästchen
function etaRange(pk: Pick): readonly [number, number] {
  const ys = Array.from({ length: 101 }, (_, i) => etaOf(pk.box, (pk.N * i) / 100))
  return [Math.min(0, ...ys), Math.max(...ys)]
}

// Gitterpunkte auf der Tangente im Gitterpunkt t0 der Kurve (in Kästchen), nicht weit über der Kurve
function tangentGrid(pk: Pick, t0: number, above = 1): { readonly t: number; readonly eta: number }[] {
  const [num, den] = slopeFrac(pk.box, t0)
  const e = etaOf(pk.box, t0)
  const [lo, hi] = etaRange(pk)
  const out: { t: number; eta: number }[] = []
  for (let t = 0; t <= pk.N; t++) {
    if ((num * (t - t0)) % den !== 0) continue
    const eta = e + (num * (t - t0)) / den
    if (eta >= lo - 1e-9 && eta <= hi + above + 1e-9) out.push({ t, eta })
  }
  return out
}

// zwei Punkte A, B auf der Tangente, mindestens zwei Kästchen auseinander
function marksOn(c: Ctx, pk: Pick, t0: number, ok: (a: number) => boolean = () => true, above = 1) {
  const grid = tangentGrid(pk, t0, above)
  const ps = pairs(
    grid.map((p) => p.t),
    2,
    (a) => ok(a),
  )
  if (ps.length === 0) return null
  const [ta, tb] = c.rng.pick(ps)
  const A = grid.find((p) => p.t === ta)!
  const B = grid.find((p) => p.t === tb)!
  return { A: { t: tOf(pk, A.t), y: yOf(pk, A.eta), eta: A.eta }, B: { t: tOf(pk, B.t), y: yOf(pk, B.eta), eta: B.eta } }
}

// ---------------------------------------------------------------- Texte und Bilder

const Y_OF = { x: 'x', v: 'v' } as const
const SYM = { x: 'v', v: 'a' } as const
const MEAN = { x: T`\bar v`, v: T`\bar a` } as const
const WHAT = { x: 'Geschwindigkeit', v: 'Beschleunigung' } as const
const VALUE = { x: 'Ort', v: 'Geschwindigkeit' } as const

const intro = (kind: 'x' | 'v', m: Curver) => T`Das ${DIA_TEX[kind]} zeigt die Bewegung ${m.n.gen}.`
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
// Mindestabstand zweier Namen im Bild als Anteil der Breite bzw. Höhe des Ausschnitts (einer von beiden reicht; Bild 320 × 220
// Bildpunkte, also etwa 32 bzw. 22 Bildpunkte)
const LABEL_GAP = 0.1
const poss = (m: Curver) => (m.n.pron === 'sie' ? 'Ihre' : 'Seine')
const chartOf = (cd: CurveDiagram, m: Curver, extra: { lines?: readonly GraphLine[]; points?: readonly GraphPoint[] } = {}): GraphFigure => ({
  ...curveChart(cd, extra),
  caption: T`${VALUE[cd.kind]} ${m.n.gen} über der Zeit`,
})
const units = (cd: CurveDiagram) => ({ tu: cd.tUnit as AUnit, yu: cd.yUnit as AUnit, su: cd.slopeUnit as AUnit })
const pairTex = (Y: string, dy: number, yu: string, dt: number, tu: string) => T`\Delta ${Y} = ${g(dy, yu)},\quad \Delta t = ${g(dt, tu)}`

// Umrechnen der Steigung aus den Einheiten der Achsen (wie im Baustein „Steigung und Fläche“)
function convOf(f: number, raw: number): { readonly conv: string; readonly why: string } {
  if (f === 60) return { conv: T` = ${n(raw)}\,\frac{\mathrm{km}}{\mathrm{min}} = ${n(raw)} \cdot 60\,\frac{\mathrm{km}}{\mathrm{h}}`, why: ' Eine Stunde hat 60 Minuten.' }
  if (f === 1) return { conv: '', why: '' }
  return { conv: T` = ${n(raw)}\,\frac{\mathrm{km/h}}{\mathrm{s}} = \frac{${n(raw)}}{3{,}6}\,\frac{\mathrm{m/s}}{\mathrm{s}}`, why: T` Es ist $1\,\mathrm{km/h} = \frac{1}{3{,}6}\,\mathrm{m/s}$.` }
}

const secantCaption = (kind: 'x' | 'v') => T`Rückt $Q$ an $P$ heran, wird die Sekante zur Tangente: Aus der mittleren ${WHAT[kind]} wird die momentane.`
function secantFig(cd: CurveDiagram, t0: number, at: number, run?: readonly [number, number]): SecantFigure {
  return { curve: cd, mode: 'secant', t0, from: 0, to: cd.end, at, run: run ?? [at, t0], caption: secantCaption(cd.kind) }
}
function tangentFig(cd: CurveDiagram, at: number, caption: string, o: { chord?: readonly [number, number]; run?: readonly [number, number] } = {}): SecantFigure {
  return { curve: cd, mode: 'tangent', t0: at, from: 0, to: cd.end, at, run: o.run ?? [0, at], ...(o.chord ? { chord: o.chord } : {}), caption }
}
// für Tangenten-Aufgaben: Q beginnt am weiter entfernten Ende
const farEnd = (cd: CurveDiagram, t0: number) => (t0 > cd.end / 2 ? 0 : cd.end)

// ================================================================ Rechenart „sekante“

type SkVariant = 'xt' | 'vt' | 'umkehr' | 'einheit' | 'mitte' | 'ende'
const SK_VARIANTS: Readonly<Record<1 | 2 | 3, readonly SkVariant[]>> = { 1: ['xt', 'vt'], 2: ['umkehr', 'einheit'], 3: ['mitte', 'ende'] }
export const SK_RULES: Readonly<Record<SkVariant, readonly string[]>> = {
  xt: [R.endwert, R.kehrwert, R.tangente, R.wert, R.zeit],
  vt: [R.endwert, R.kehrwert, R.tangente, R.wert, R.zeit, R.vorzeichen],
  umkehr: [R.endwert, R.zeit, R.vorzeichen, R.weg, R.kehrwert],
  einheit: [R.endwert, R.zeit, R.einheit, R.kehrwert, R.vorzeichen],
  mitte: [R.endwert, R.kehrwert, R.zeit, R.mitte, R.amEnde],
  ende: [R.endwert, R.kehrwert, R.zeit, R.sekante, R.faktor],
}
export const SK_LEVEL_RULES = levelRules(SK_VARIANTS, SK_RULES)

// Stufe 1: mittlere Geschwindigkeit (x-t) bzw. Beschleunigung (v-t) zwischen zwei Zeitpunkten
function meanTask(c: Ctx, ref: TaskRef, kind: 'x' | 'v'): PhysCalc | null {
  const down = c.focus === R.vorzeichen
  const pk = pickCurve(c, kind === 'x' ? { kind: 'x', fams: ['an', 'brems'], scales: ['m-s'] } : { kind: 'v', fams: down ? V_DOWN : [...V_FAMS, 'sat'], scales: ['ms-s'] })
  if (!pk) return null
  const ps = pairs(pk.hits, 2)
  if (ps.length === 0) return null
  const [a, b] = c.rng.pick(ps)
  const cd = curveOf(pk)
  const { tu, yu, su } = units(cd)
  const P1 = pointOf(pk, a)
  const P2 = pointOf(pk, b)
  const dy = r12(P2.y - P1.y)
  const dt = r12(P2.t - P1.t)
  const f = cd.slopeFactor
  const value = (dy / dt) * f
  if (dy === 0 || !nice(value)) return null
  const Y = Y_OF[kind]
  const M = MEAN[kind]
  const fs = formulaStep(c, {
    id: 'formel',
    title: 'Sekante',
    question: T`Wie bestimmt man die mittlere ${WHAT[kind]} $${M}$ zwischen $t_1$ und $t_2$?`,
    right: { tex: T`${M} = \frac{${Y}_2 - ${Y}_1}{t_2 - t_1}`, value },
    alts: [
      { rule: R.endwert, tex: T`${M} = \frac{${Y}_2}{t_2}`, value: (P2.y / P2.t) * f },
      { rule: R.kehrwert, tex: T`${M} = \frac{t_2 - t_1}{${Y}_2 - ${Y}_1}`, value: (dt / dy) * f },
      { rule: R.tangente, tex: T`${M} = \text{Steigung der Tangente bei } t_2`, value: curveSlope(cd, P2.t) * f },
    ],
    hint: T`Die mittlere ${WHAT[kind]} ist die Steigung der Sekante durch die beiden Punkte der Kurve.`,
    detailed: T`Die Sekante verbindet die Punkte der Kurve bei $t_1$ und $t_2$. Ihre Steigung ist die mittlere ${WHAT[kind]}: $${M} = \frac{\Delta ${Y}}{\Delta t} = \frac{${Y}_2 - ${Y}_1}{t_2 - t_1}$. Die Tangente gibt dagegen den Wert in einem einzigen Moment.`,
    cards: [C.sekante],
  })
  const vs = numStep(c, {
    id: 'einsetzen',
    title: 'Ablesen und einsetzen',
    question: T`Lies $${Y}_1$ und $${Y}_2$ an den Punkten $P_1$ und $P_2$ ab: Wie groß ist $${M}$?`,
    sym: M,
    value,
    unit: su,
    wrongs: [...fs.shown, { rule: R.wert, value: P2.y }, { rule: R.zeit, value: (dy / P2.t) * f }, { rule: R.kehrwert, value: (dt / dy) * f }, ...(value < 0 ? [{ rule: R.vorzeichen, value: -value }] : [])],
    free: true,
    hint: T`Lies die Werte der Kurve bei $t_1$ und $t_2$ ab und teile die Änderung durch die Zeitspanne.`,
    detailed: T`Bei $t_1 = ${g(P1.t, tu)}$ ist $${Y}_1 = ${g(P1.y, yu)}$, bei $t_2 = ${g(P2.t, tu)}$ ist $${Y}_2 = ${g(P2.y, yu)}$. Also $${M} = \frac{${g(P2.y, yu)} - ${g(P1.y, yu)}}{${g(P2.t, tu)} - ${g(P1.t, tu)}} = \frac{${g(dy, yu)}}{${g(dt, tu)}} = ${q(value, su)}$.`,
    cards: [C.sekante],
  })
  const steps = [fs.step, vs.step]
  if (!usable(steps, c.focus, SK_RULES[kind === 'x' ? 'xt' : 'vt'])) return null
  return {
    task: {
      ref,
      instruction: kind === 'x' ? 'Diagramme: mittlere Geschwindigkeit aus der Sekante' : 'Diagramme: mittlere Beschleunigung aus der Sekante',
      note: T`${intro(kind, pk.m)} Wie groß ist die mittlere ${WHAT[kind]} ${pk.m.n.gen} zwischen $t_1 = ${g(P1.t, tu)}$ und $t_2 = ${g(P2.t, tu)}$?`,
      steps,
      cards: [C.sekante],
      graph: chartOf(cd, pk.m, { points: [{ at: [P1.t, P1.y], color: 'c', label: 'P_1' }, { at: [P2.t, P2.y], color: 'c', label: 'P_2' }] }),
      answerLabel: M,
      resultLatex: T`${M} = ${q(value, su)}`,
      resultSecant: secantFig(cd, P1.t, P2.t),
    },
    form: `sk:1:${kind === 'x' ? 'xt' : 'vt'}:${pk.fam}:${a === 0 ? 'start' : 'mitte'}`,
    substance: pk.m.id,
  }
}

// Stufe 2: mittlere Geschwindigkeit mit Umkehr (Steigungsdreieck der Sekante, Vorzeichen, Weg statt Verschiebung)
function umkehrMeanTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const pk = pickCurve(c, { kind: 'um', fams: ['umkehr'], scales: ['m-s'] })
  if (!pk || pk.box.type !== 'poly' || pk.box.m % 2 !== 0) return null
  const top = pk.box.m / 2
  if (!pk.hits.includes(top)) return null
  const back = c.focus === R.vorzeichen || c.rng.chance(0.65)
  const ps = pairs(pk.hits, 2, (a, b) => a < top && b > top && a > 0 && etaOf(pk.box, b) !== etaOf(pk.box, a) && etaOf(pk.box, b) < etaOf(pk.box, a) === back)
  if (ps.length === 0) return null
  const [a, b] = c.rng.pick(ps)
  const cd = curveOf(pk)
  const { tu, yu, su } = units(cd)
  const P1 = pointOf(pk, a)
  const P2 = pointOf(pk, b)
  const Pt = pointOf(pk, top)
  const dx = r12(P2.y - P1.y)
  const dt = r12(P2.t - P1.t)
  const value = dx / dt
  const path = r12(Pt.y - P1.y + (Pt.y - P2.y))
  if (!nice(value)) return null
  const st = textStep(c, {
    id: 'dreieck',
    title: 'Steigungsdreieck der Sekante',
    question: T`Lies das Steigungsdreieck der Sekante von $P_1$ bis $P_2$ ab.`,
    right: pairTex('x', dx, yu, dt, tu),
    rightValue: value,
    wrong: [
      { rule: R.endwert, content: pairTex('x', P2.y, yu, P2.t, tu), value: P2.y / P2.t },
      { rule: R.zeit, content: pairTex('x', dx, yu, P2.t, tu), value: dx / P2.t },
      { rule: R.weg, content: pairTex('x', path, yu, dt, tu), value: path / dt },
      ...(dx < 0 ? [{ rule: R.vorzeichen, content: pairTex('x', -dx, yu, dt, tu), value: -value }] : []),
    ],
    hint: T`Für die Sekante zählen nur Anfang und Ende: $\Delta x = x_2 - x_1$, auch wenn ${pk.m.n.nom} dazwischen umkehrt.`,
    detailed: T`$P_1$ liegt bei $t_1 = ${g(P1.t, tu)}$, $x_1 = ${g(P1.y, yu)}$, $P_2$ bei $t_2 = ${g(P2.t, tu)}$, $x_2 = ${g(P2.y, yu)}$. Also $\Delta x = ${g(P2.y, yu)} - ${g(P1.y, yu)} = ${g(dx, yu)}$ und $\Delta t = ${g(dt, tu)}$. Die Umkehr dazwischen ändert an der Sekante nichts: Sie verbindet nur die beiden Punkte.`,
    cards: [C.sekante],
  })
  const vs = numStep(c, {
    id: 'einsetzen',
    title: 'Mittlere Geschwindigkeit',
    question: T`Wie groß ist $\bar v$ zwischen $t_1$ und $t_2$?`,
    sym: T`\bar v`,
    value,
    unit: su,
    wrongs: [...st.shown, { rule: R.kehrwert, value: dt / dx }],
    free: true,
    hint: T`Steigung der Sekante: $\bar v = \frac{\Delta x}{\Delta t}$, mit Vorzeichen.`,
    detailed: T`$\bar v = \frac{\Delta x}{\Delta t} = \frac{${g(dx, yu)}}{${g(dt, tu)}} = ${q(value, su)}$.${value < 0 ? T` Das Minus heißt: Am Ende ist ${pk.m.n.nom} weiter zurück als am Anfang.` : ''}`,
    cards: [C.sekante],
  })
  const steps = [st.step, vs.step]
  if (!usable(steps, c.focus, SK_RULES.umkehr)) return null
  return {
    task: {
      ref,
      instruction: 'Diagramme: mittlere Geschwindigkeit mit Umkehr',
      note: T`${pk.m.um!.text} ${intro('x', pk.m)} Wie groß ist die mittlere Geschwindigkeit ${pk.m.n.gen} zwischen $t_1 = ${g(P1.t, tu)}$ und $t_2 = ${g(P2.t, tu)}$?`,
      steps,
      cards: [C.sekante],
      graph: chartOf(cd, pk.m, { points: [{ at: [P1.t, P1.y], color: 'c', label: 'P_1' }, { at: [P2.t, P2.y], color: 'c', label: 'P_2' }] }),
      answerLabel: T`\bar v`,
      resultLatex: T`\bar v = ${q(value, su)}`,
      resultSecant: secantFig(cd, P1.t, P2.t),
    },
    form: `sk:2:umkehr:${back ? 'zurueck' : 'vor'}`,
    substance: pk.m.id,
  }
}

// Stufe 2: mittlere Geschwindigkeit in km/h aus km und min bzw. mittlere Beschleunigung in m/s² aus km/h und s
function einheitMeanTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const kind: 'x' | 'v' = c.focus === R.vorzeichen ? 'v' : c.rng.chance(0.5) ? 'x' : 'v'
  const pk = pickCurve(c, kind === 'x' ? { kind: 'x', fams: ['an', 'brems'], scales: ['km-min'] } : { kind: 'v', fams: c.focus === R.vorzeichen ? V_DOWN : [...V_FAMS, 'sat'], scales: ['kmh-s'] })
  if (!pk) return null
  const ps = pairs(pk.hits, 2, (a) => a > 0)
  if (ps.length === 0) return null
  const [a, b] = c.rng.pick(ps)
  const cd = curveOf(pk)
  const { tu, yu, su } = units(cd)
  const P1 = pointOf(pk, a)
  const P2 = pointOf(pk, b)
  const dy = r12(P2.y - P1.y)
  const dt = r12(P2.t - P1.t)
  const f = cd.slopeFactor
  const raw = dy / dt
  const value = raw * f
  if (dy === 0 || !nice(raw)) return null
  const Y = Y_OF[kind]
  const M = MEAN[kind]
  const st = textStep(c, {
    id: 'dreieck',
    title: 'Steigungsdreieck der Sekante',
    question: T`Lies das Steigungsdreieck der Sekante von $P_1$ bis $P_2$ ab.`,
    right: pairTex(Y, dy, yu, dt, tu),
    rightValue: value,
    wrong: [
      { rule: R.endwert, content: pairTex(Y, P2.y, yu, P2.t, tu), value: (P2.y / P2.t) * f },
      { rule: R.zeit, content: pairTex(Y, dy, yu, P2.t, tu), value: (dy / P2.t) * f },
      ...(dy < 0 ? [{ rule: R.vorzeichen, content: pairTex(Y, -dy, yu, dt, tu), value: -value }] : []),
    ],
    hint: T`Änderungen sind „Ende minus Anfang“, für $${Y}$ und für $t$.`,
    detailed: T`Bei $P_1$: $t_1 = ${g(P1.t, tu)}$, $${Y}_1 = ${g(P1.y, yu)}$; bei $P_2$: $t_2 = ${g(P2.t, tu)}$, $${Y}_2 = ${g(P2.y, yu)}$. Also $\Delta ${Y} = ${g(dy, yu)}$ und $\Delta t = ${g(dt, tu)}$.`,
    cards: [C.sekante],
  })
  const { conv, why } = convOf(f, raw)
  const vs = numStep(c, {
    id: 'einsetzen',
    title: kind === 'x' ? 'Mittlere Geschwindigkeit' : 'Mittlere Beschleunigung',
    question: T`Wie groß ist $${M}$, in $${unitTex(su)}$?`,
    sym: M,
    value,
    unit: su,
    wrongs: [...st.shown, { rule: R.einheit, value: raw }, { rule: R.kehrwert, value: (dt / dy) * f }],
    free: true,
    hint: T`Steigung der Sekante $${M} = \frac{\Delta ${Y}}{\Delta t}$, dann die Einheit umrechnen.`,
    detailed: T`$${M} = \frac{\Delta ${Y}}{\Delta t} = \frac{${g(dy, yu)}}{${g(dt, tu)}}${conv} = ${q(value, su)}$.${why}`,
    cards: [C.sekante],
  })
  const steps = [st.step, vs.step]
  if (!usable(steps, c.focus, SK_RULES.einheit)) return null
  return {
    task: {
      ref,
      instruction: kind === 'x' ? 'Diagramme: mittlere Geschwindigkeit umrechnen' : 'Diagramme: mittlere Beschleunigung umrechnen',
      note: T`${intro(kind, pk.m)} Wie groß ist die mittlere ${WHAT[kind]} ${pk.m.n.gen} zwischen $t_1 = ${g(P1.t, tu)}$ und $t_2 = ${g(P2.t, tu)}$, in $${unitTex(su)}$?`,
      steps,
      cards: [C.sekante],
      graph: chartOf(cd, pk.m, { points: [{ at: [P1.t, P1.y], color: 'c', label: 'P_1' }, { at: [P2.t, P2.y], color: 'c', label: 'P_2' }] }),
      answerLabel: M,
      resultLatex: T`${M} = ${q(value, su)}`,
      resultSecant: secantFig(cd, P1.t, P2.t),
    },
    form: `sk:2:einheit:${kind}:${pk.fam}`,
    substance: pk.m.id,
  }
}

const evenly = (pk: Pick) =>
  pk.kind === 'x' ? T`${cap(pk.m.n.pron)} wird gleichmäßig ${pk.fam === 'an' ? 'schneller' : 'langsamer'}.` : T`${poss(pk.m)} Beschleunigung ändert sich gleichmäßig.`

// Stufe 3: Wann ist die momentane Geschwindigkeit (Beschleunigung) gleich der mittleren? Gleichmäßig: in der Mitte der Zeitspanne
function mitteTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const kind: 'x' | 'v' = c.rng.chance(0.55) ? 'x' : 'v'
  const pk = pickCurve(c, kind === 'x' ? { kind: 'x', fams: ['an', 'brems'], scales: ['m-s', 'km-min'] } : { kind: 'v', fams: V_FAMS, scales: ['ms-s'] })
  if (!pk) return null
  const ps = pairs(pk.hits, 2, (a) => a > 0)
  if (ps.length === 0) return null
  const [a, b] = c.rng.pick(ps)
  const cd = curveOf(pk)
  const { tu, yu, su } = units(cd)
  const P1 = pointOf(pk, a)
  const P2 = pointOf(pk, b)
  const dy = r12(P2.y - P1.y)
  const dt = r12(P2.t - P1.t)
  const f = cd.slopeFactor
  const mean = (dy / dt) * f
  const tm = r12((P1.t + P2.t) / 2)
  if (dy === 0 || !nice(dy / dt)) return null
  const Y = Y_OF[kind]
  const M = MEAN[kind]
  const S = SYM[kind]
  const ms = numStep(c, {
    id: 'mittel',
    title: 'Sekante',
    question: T`Wie groß ist die mittlere ${WHAT[kind]} $${M}$ zwischen $t_1$ und $t_2$?`,
    sym: M,
    value: mean,
    unit: su,
    wrongs: [
      { rule: R.endwert, value: (P2.y / P2.t) * f },
      { rule: R.kehrwert, value: (dt / dy) * f },
      { rule: R.zeit, value: (dy / P2.t) * f },
    ],
    hint: T`Steigung der Sekante durch $P_1$ und $P_2$.`,
    detailed: T`$${M} = \frac{${Y}_2 - ${Y}_1}{t_2 - t_1} = \frac{${g(P2.y, yu)} - ${g(P1.y, yu)}}{${g(P2.t, tu)} - ${g(P1.t, tu)}}${convOf(f, dy / dt).conv} = ${q(mean, su)}$.`,
    cards: [C.sekante],
  })
  const tmTex = T`t_\mathrm{m}`
  const wrongT: TextWrong[] = [
    { rule: R.mitte, content: T`${tmTex} = \frac{t_2 - t_1}{2}`, value: (P2.t - P1.t) / 2 },
    { rule: R.amEnde, content: T`${tmTex} = t_2`, value: P2.t },
  ]
  const as = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`${kind === 'x' ? 'Die Geschwindigkeit ändert sich' : 'Die Beschleunigung ändert sich'} gleichmäßig mit der Zeit. Zu welchem Zeitpunkt $${tmTex}$ ist $${S} = ${M}$?`,
    right: T`${tmTex} = \frac{t_1 + t_2}{2}`,
    rightValue: tm,
    wrong: wrongT,
    hint: T`Ändert sich $${S}$ gleichmäßig, ist das Mittel genau der Wert in der Mitte zwischen Anfang und Ende.`,
    detailed: T`$${S}$ ändert sich gleichmäßig, also ist das Mittel über die Zeitspanne der Wert, den $${S}$ in ihrer Mitte hat: $${tmTex} = \frac{t_1 + t_2}{2}$. Dort ist die Tangente parallel zur Sekante.`,
    cards: [C.gleich],
  })
  const ts = numStep(c, {
    id: 'zeit',
    title: 'Zeitpunkt',
    question: T`Wann ist die momentane ${WHAT[kind]} gleich der mittleren?`,
    sym: tmTex,
    value: tm,
    unit: tu,
    wrongs: as.shown,
    free: true,
    hint: T`Setze $t_1$ und $t_2$ ein.`,
    detailed: T`$${tmTex} = \frac{t_1 + t_2}{2} = \frac{${g(P1.t, tu)} + ${g(P2.t, tu)}}{2} = ${q(tm, tu)}$. Dort ist $${S} = ${M} = ${q(mean, su)}$.`,
    cards: [C.gleich],
  })
  const steps = [ms.step, as.step, ts.step]
  if (!usable(steps, c.focus, SK_RULES.mitte)) return null
  return {
    task: {
      ref,
      instruction: 'Diagramme: Wann ist die Tangente parallel zur Sekante?',
      note: T`${intro(kind, pk.m)} ${evenly(pk)} Zu welchem Zeitpunkt ist die momentane ${WHAT[kind]} gleich der mittleren zwischen $t_1 = ${g(P1.t, tu)}$ und $t_2 = ${g(P2.t, tu)}$?`,
      steps,
      cards: [C.gleich],
      graph: chartOf(cd, pk.m, { points: [{ at: [P1.t, P1.y], color: 'c', label: 'P_1' }, { at: [P2.t, P2.y], color: 'c', label: 'P_2' }] }),
      answerLabel: tmTex,
      resultLatex: T`${tmTex} = ${q(tm, tu)}`,
      resultSecant: tangentFig(cd, tm, T`Verschiebe den Berührpunkt $B$: Nur bei $${tmTex}$ ist die Tangente parallel zur Sekante $P_1 P_2$.`, { chord: [P1.t, P2.t] }),
    },
    form: `sk:3:mitte:${kind}:${pk.fam}:${pk.scale}`,
    substance: pk.m.id,
  }
}

// Stufe 3: aus dem Stand gleichmäßig schneller (v₂ am Ende) bzw. gleichmäßig bis zum Stillstand (v₁ am Anfang): das Doppelte von v̄
function endeTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const start = c.focus === R.zeit ? false : c.rng.chance(0.5)
  const pk = pickCurve(c, start ? { kind: 'x', fams: ['an'], scales: ['m-s'], m: () => 0, e0Min: 1 } : { kind: 'x', fams: ['brems'], scales: ['m-s'], m: (N) => 2 * N })
  if (!pk || !pk.hits.includes(pk.N)) return null
  const cands = start ? pk.hits.filter((t) => t >= 3) : pk.hits.filter((t) => t > 0 && t <= pk.N - 3)
  if (cands.length === 0) return null
  const pick = c.rng.pick(cands)
  const [a, b] = start ? [0, pick] : [pick, pk.N]
  const cd = curveOf(pk)
  const { tu, yu, su } = units(cd)
  const P1 = pointOf(pk, a)
  const P2 = pointOf(pk, b)
  const dx = r12(P2.y - P1.y)
  const dt = r12(P2.t - P1.t)
  const mean = dx / dt
  const v = 2 * mean
  if (!nice(mean) || !nice(v)) return null
  const vs = start ? 'v_2' : 'v_1'
  const ms = numStep(c, {
    id: 'mittel',
    title: 'Sekante',
    question: T`Wie groß ist die mittlere Geschwindigkeit $\bar v$ zwischen $t_1$ und $t_2$?`,
    sym: T`\bar v`,
    value: mean,
    unit: su,
    wrongs: [{ rule: R.endwert, value: P2.y / P2.t }, { rule: R.kehrwert, value: dt / dx }, ...(start ? [] : [{ rule: R.zeit, value: dx / P2.t }])],
    hint: T`Steigung der Sekante durch die Punkte der Kurve bei $t_1$ und $t_2$.`,
    detailed: T`$\bar v = \frac{x_2 - x_1}{t_2 - t_1} = \frac{${g(P2.y, yu)} - ${g(P1.y, yu)}}{${g(P2.t, tu)} - ${g(P1.t, tu)}} = ${q(mean, su)}$.`,
    cards: [C.sekante],
  })
  const as = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: start
      ? T`${cap(pk.m.n.pron)} startet aus dem Stand und wird gleichmäßig schneller. Wie hängt $${vs}$ mit $\bar v$ zusammen?`
      : T`${cap(pk.m.n.pron)} wird gleichmäßig langsamer bis zum Stillstand. Wie hängt $${vs}$ mit $\bar v$ zusammen?`,
    right: T`${vs} = 2\,\bar v`,
    rightValue: v,
    wrong: [
      { rule: R.sekante, content: T`${vs} = \bar v`, value: mean },
      { rule: R.faktor, content: T`${vs} = \frac{\bar v}{2}`, value: mean / 2 },
    ],
    hint: T`Ändert sich $v$ gleichmäßig zwischen $0$ und $${vs}$, ist das Mittel genau der Wert in der Mitte.`,
    detailed: T`$v$ ändert sich gleichmäßig zwischen $0$ und $${vs}$, also ist $\bar v = \frac{0 + ${vs}}{2}$, aufgelöst $${vs} = 2\,\bar v$. Die Tangente bei $t_${start ? 2 : 1}$ ist doppelt so steil wie die Sekante.`,
    cards: [C.gleich],
  })
  const es = numStep(c, {
    id: 'ende',
    title: start ? 'Geschwindigkeit am Ende' : 'Geschwindigkeit am Anfang',
    question: T`Wie groß ist $${vs}$?`,
    sym: vs,
    value: v,
    unit: su,
    // Folgefehler nur aus Antworten, die im ersten Schritt dastanden
    wrongs: [...as.shown, ...ms.kept.filter((w) => w.rule === R.endwert || w.rule === R.kehrwert).map((w) => ({ rule: w.rule, value: 2 * w.value }))],
    free: true,
    hint: T`$${vs} = 2\,\bar v$.`,
    detailed: T`$${vs} = 2\,\bar v = 2 \cdot ${q(mean, su)} = ${q(v, su)}$.`,
    cards: [C.gleich],
  })
  const steps = [ms.step, as.step, es.step]
  if (!usable(steps, c.focus, SK_RULES.ende)) return null
  const t0 = start ? P2.t : P1.t
  return {
    task: {
      ref,
      instruction: start ? 'Diagramme: Geschwindigkeit am Ende aus der mittleren' : 'Diagramme: Geschwindigkeit vor dem Bremsen aus der mittleren',
      note: start
        ? T`${intro('x', pk.m)} ${cap(pk.m.n.pron)} startet bei $t_1 = 0$ aus dem Stand und wird gleichmäßig schneller. Wie schnell ist ${pk.m.n.nom} bei $t_2 = ${g(P2.t, tu)}$?`
        : T`${intro('x', pk.m)} ${cap(pk.m.n.pron)} bremst gleichmäßig und steht bei $t_2 = ${g(P2.t, tu)}$ still. Wie schnell ist ${pk.m.n.nom} bei $t_1 = ${g(P1.t, tu)}$?`,
      steps,
      cards: [C.gleich],
      graph: chartOf(cd, pk.m, { points: [{ at: [P1.t, P1.y], color: 'c', label: 'P_1' }, { at: [P2.t, P2.y], color: 'c', label: 'P_2' }] }),
      answerLabel: vs,
      resultLatex: T`${vs} = ${q(v, su)}`,
      resultSecant: secantFig(cd, t0, start ? P1.t : P2.t),
    },
    form: `sk:3:ende:${start ? 'start' : 'stopp'}`,
    substance: pk.m.id,
  }
}

function skTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, subVariant?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = SK_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => SK_RULES[v].includes(focus)) : all
  const variant = (subVariant && all.includes(subVariant as SkVariant) ? subVariant : rng.pick(fitting.length > 0 ? fitting : all)) as SkVariant
  switch (variant) {
    case 'xt':
      return attempt(() => meanTask(c, ref, 'x'), 300)
    case 'vt':
      return attempt(() => meanTask(c, ref, 'v'), 300)
    case 'umkehr':
      return attempt(() => umkehrMeanTask(c, ref), 400)
    case 'einheit':
      return attempt(() => einheitMeanTask(c, ref), 300)
    case 'mitte':
      return attempt(() => mitteTask(c, ref), 300)
    case 'ende':
      return attempt(() => endeTask(c, ref), 400)
  }
}

// ================================================================ Rechenart „tangente“

type TgVariant = 'xt' | 'vt' | 'wahl' | 'umkehr' | 'zwei' | 'anfang'
const TG_VARIANTS: Readonly<Record<1 | 2 | 3, readonly TgVariant[]>> = { 1: ['xt', 'vt'], 2: ['wahl', 'umkehr'], 3: ['zwei', 'anfang'] }
export const TG_RULES: Readonly<Record<TgVariant, readonly string[]>> = {
  xt: [R.wert, R.endwert, R.sekante, R.kehrwert],
  vt: [R.wert, R.endwert, R.sekante, R.kehrwert, R.vorzeichen],
  wahl: [R.sekante, R.stelle, R.endwert, R.kehrwert],
  umkehr: [R.vorzeichen, R.endwert, R.zeit, R.kehrwert],
  zwei: [R.kehrwert, R.wert, R.endwert, R.zeit, R.steigungA, R.vorzeichen],
  anfang: [R.sekante, R.stelle, R.einheit, R.kehrwert],
}
export const TG_LEVEL_RULES = levelRules(TG_VARIANTS, TG_RULES)

const tangentLines = (cd: CurveDiagram, A: { t: number; y: number }, B: { t: number; y: number }, names: readonly [string, string] = ['A', 'B']) => ({
  lines: lineOf(cd, [A.t, A.y], (B.y - A.y) / (B.t - A.t), { color: 'r' }),
  points: [
    { at: [A.t, A.y], color: 'r', label: names[0] },
    { at: [B.t, B.y], color: 'r', label: names[1] },
  ] satisfies GraphPoint[],
})

// Stufe 1: Steigung einer eingezeichneten Tangente (x-t: Geschwindigkeit, v-t: Beschleunigung)
function tangentTask(c: Ctx, ref: TaskRef, kind: 'x' | 'v'): PhysCalc | null {
  const down = c.focus === R.vorzeichen
  const pk = pickCurve(c, kind === 'x' ? { kind: 'x', fams: ['an', 'brems'], scales: ['m-s'] } : { kind: 'v', fams: down ? V_DOWN : [...V_FAMS, 'sat'], scales: ['ms-s'] })
  if (!pk) return null
  const t0 = pickOf(c, pk.hits.filter((t) => t > 0))
  if (t0 === undefined || slopeFrac(pk.box, t0)[0] === 0) return null
  const marks = marksOn(c, pk, t0)
  if (!marks) return null
  const { A, B } = marks
  const cd = curveOf(pk, [A.eta, B.eta])
  const { tu, yu, su } = units(cd)
  const P = pointOf(pk, t0)
  const f = cd.slopeFactor
  const dy = r12(B.y - A.y)
  const dt = r12(B.t - A.t)
  const value = (dy / dt) * f
  if (!nice(value)) return null
  const Y = Y_OF[kind]
  const S = SYM[kind]
  const at = g(P.t, tu)
  const P0 = pointOf(pk, 0)
  const ws = textStep(c, {
    id: 'woraus',
    title: 'Tangente',
    question: T`Woraus liest man die ${WHAT[kind]} bei $t = ${at}$ ab?`,
    right: T`\text{Steigung der Tangente bei } t = ${at}`,
    rightValue: value,
    wrong: [
      { rule: R.wert, content: T`\text{Wert } ${Y} \text{ der Kurve bei } t = ${at}`, value: P.y },
      { rule: R.endwert, content: T`\text{Steigung der Geraden vom Ursprung bis zur Kurve bei } t = ${at}`, value: (P.y / P.t) * f },
      { rule: R.sekante, content: T`\text{Steigung der Sekante von } t = 0 \text{ bis } t = ${at}`, value: ((P.y - P0.y) / P.t) * f },
    ],
    hint: T`Die ${WHAT[kind]} in einem Moment ist die Steigung der Kurve genau an dieser Stelle.`,
    detailed: T`Die ${WHAT[kind]} in einem Moment ist die Steigung der Kurve an dieser Stelle. Bei einer gekrümmten Kurve ist das die Steigung der Tangente: Sie berührt die Kurve dort und hat dieselbe Richtung. Eine Sekante gibt nur das Mittel über eine Zeitspanne.`,
    cards: [C.tangente],
  })
  const vs = numStep(c, {
    id: 'einsetzen',
    title: 'Ablesen und einsetzen',
    question: T`Lies das Steigungsdreieck der Tangente zwischen $A$ und $B$ ab: Wie groß ist $${S}$ bei $t = ${at}$?`,
    sym: S,
    value,
    unit: su,
    wrongs: [...ws.shown, { rule: R.kehrwert, value: (dt / dy) * f }, ...(value < 0 ? [{ rule: R.vorzeichen, value: -value }] : [])],
    free: true,
    hint: T`$${S} = \frac{\Delta ${Y}}{\Delta t}$ zwischen den Punkten $A$ und $B$ auf der Tangente.`,
    detailed: T`$A$ liegt bei $(${g(A.t, tu)} \mid ${g(A.y, yu)})$, $B$ bei $(${g(B.t, tu)} \mid ${g(B.y, yu)})$. Also $${S} = \frac{\Delta ${Y}}{\Delta t} = \frac{${g(dy, yu)}}{${g(dt, tu)}} = ${q(value, su)}$.`,
    cards: [C.tangente],
  })
  const steps = [ws.step, vs.step]
  if (!usable(steps, c.focus, TG_RULES[kind === 'x' ? 'xt' : 'vt'])) return null
  return {
    task: {
      ref,
      instruction: kind === 'x' ? 'Diagramme: Geschwindigkeit aus der Tangente' : 'Diagramme: Beschleunigung aus der Tangente',
      note: T`${intro(kind, pk.m)} Die Gerade durch $A$ und $B$ ist die Tangente an die Kurve bei $t = ${at}$. Wie groß ist die ${WHAT[kind]} ${pk.m.n.gen} in diesem Moment?`,
      steps,
      cards: [C.tangente],
      graph: chartOf(cd, pk.m, tangentLines(cd, A, B)),
      answerLabel: S,
      resultLatex: T`${S} = ${q(value, su)}`,
      resultSecant: secantFig(cd, P.t, P.t, [farEnd(cd, P.t), P.t]),
    },
    form: `tg:1:${kind === 'x' ? 'xt' : 'vt'}:${pk.fam}:${t0 * 2 < pk.N ? 'vorn' : 'hinten'}`,
    substance: pk.m.id,
  }
}

// Stufe 2: Welche von drei Geraden ist die Tangente in P? Dann ihre Steigung
function wahlTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const kind: 'x' | 'v' = c.rng.chance(0.55) ? 'x' : 'v'
  const pk = pickCurve(c, kind === 'x' ? { kind: 'x', fams: ['an', 'brems'], scales: ['m-s'] } : { kind: 'v', fams: [...V_FAMS, 'sat'], scales: ['ms-s'] })
  if (!pk) return null
  const t0 = pickOf(c, pk.hits.filter((t) => t > 0))
  if (t0 === undefined || slopeFrac(pk.box, t0)[0] === 0) return null
  const marks = marksOn(c, pk, t0, () => true)
  if (!marks) return null
  const P = pointOf(pk, t0)
  const slopeOf = (t: number) => {
    const [a, b] = slopeFrac(pk.box, t)
    return ((a / b) * pk.grid[1]) / pk.grid[0]
  }
  const mT = slopeOf(t0)
  type Cand = { rule: string; m: number; through: readonly [number, number]; extra: number }
  const cands: Cand[] = []
  const qs = pk.hits.filter((t) => Math.abs(t - t0) >= 3)
  if (qs.length > 0) {
    const tq = c.rng.pick(qs)
    const Q = pointOf(pk, tq)
    cands.push({ rule: R.sekante, m: (Q.y - P.y) / (Q.t - P.t), through: [P.t, P.y], extra: tq })
  }
  const others = pk.hits.filter((t) => Math.abs(t - t0) >= 2 && tangentGrid(pk, t).length >= 2)
  if (others.length > 0) {
    const to = c.rng.pick(others)
    const O = pointOf(pk, to)
    cands.push({ rule: R.stelle, m: slopeOf(to), through: [O.t, O.y], extra: to })
  }
  if (P.y !== 0) cands.push({ rule: R.endwert, m: P.y / P.t, through: [P.t, P.y], extra: 0 })
  const distinct = (a: number, b: number) => Math.abs(a - b) >= 0.25 * Math.max(Math.abs(a), Math.abs(b))
  const usableC = cands.filter((x) => distinct(x.m, mT))
  const forced = usableC.filter((x) => x.rule === c.focus)
  const rest = c.rng.shuffle(usableC.filter((x) => x.rule !== c.focus))
  const chosen = [...forced, ...rest].slice(0, 2)
  if (chosen.length < 2 || !distinct(chosen[0].m, chosen[1].m)) return null
  const cd = curveOf(pk, [marks.A.eta, marks.B.eta])
  const { tu, yu, su } = units(cd)
  const f = cd.slopeFactor
  const value = mT * f
  if (!nice(value)) return null
  // Namen g₁ bis g₃ in zufälliger Reihenfolge
  const order = c.rng.shuffle([0, 1, 2])
  const all = [{ rule: '', m: mT, through: [P.t, P.y] as const, extra: t0 }, ...chosen]
  const name = (i: number) => `g_${order[i] + 1}`
  // Namen weichen einander und dem Punkt P aus (alle drei Geraden können durch P gehen): je Gerade die erste Stelle von außen nach innen,
  // die in Breite oder Höhe weit genug von den schon gesetzten Namen und von P liegt
  const placed: (readonly [number, number])[] = [[P.t, P.y]]
  const view = curveView(cd)
  const apart = (a: readonly [number, number], b: readonly [number, number]) =>
    Math.abs(a[0] - b[0]) >= LABEL_GAP * (view.x1 - view.x0) || Math.abs(a[1] - b[1]) >= LABEL_GAP * (view.y1 - view.y0)
  const lines: GraphLine[] = all.flatMap((x, i) => {
    const seg = lineOf(cd, x.through, x.m, { color: 'b' })
    if (seg.length === 0) return []
    const [p0, p1] = [seg[0].from, seg[0].to]
    for (const k of [0.88, 0.75, 0.62, 0.5, 0.38, 0.25, 0.14]) {
      const at = [p0[0] + k * (p1[0] - p0[0]), p0[1] + k * (p1[1] - p0[1])] as const
      if (!placed.every((p) => apart(p, at))) continue
      placed.push(at)
      return [{ ...seg[0], label: name(i), labelAt: at }]
    }
    return []
  })
  if (lines.length < 3) return null
  const S = SYM[kind]
  const at = g(P.t, tu)
  const ch = textStep(c, {
    id: 'wahl',
    title: 'Tangente finden',
    question: T`Welche Gerade ist die Tangente an die Kurve im Punkt $P$?`,
    right: name(0),
    rightValue: value,
    wrong: chosen.map((x, i) => ({ rule: x.rule, content: name(i + 1), value: x.m * f })),
    hint: 'Die Tangente berührt die Kurve im Punkt und hat dort dieselbe Steigung wie die Kurve: Sie schneidet sie dort nicht.',
    detailed: T`$${name(0)}$ berührt die Kurve in $P$, ohne sie dort zu schneiden. ${chosen.map((x, i) => (x.rule === R.sekante ? T`$${name(i + 1)}$ schneidet die Kurve ein zweites Mal: eine Sekante.` : x.rule === R.stelle ? T`$${name(i + 1)}$ berührt die Kurve an einer anderen Stelle.` : T`$${name(i + 1)}$ geht durch den Ursprung und durch $P$.`)).join(' ')}`,
    cards: [C.vergleich],
  })
  const dy = r12(marks.B.y - marks.A.y)
  const dt = r12(marks.B.t - marks.A.t)
  const vs = numStep(c, {
    id: 'einsetzen',
    title: 'Steigung der Tangente',
    question: T`Lies an $${name(0)}$ ein Steigungsdreieck ab: Wie groß ist $${S}$ bei $t = ${at}$?`,
    sym: S,
    value,
    unit: su,
    wrongs: [...ch.shown, { rule: R.kehrwert, value: (dt / dy) * f }],
    free: true,
    hint: T`Suche auf $${name(0)}$ zwei Gitterpunkte, die mindestens zwei Kästchen auseinanderliegen.`,
    detailed: T`$${name(0)}$ geht etwa durch $(${g(marks.A.t, tu)} \mid ${g(marks.A.y, yu)})$ und $(${g(marks.B.t, tu)} \mid ${g(marks.B.y, yu)})$. Also $${S} = \frac{${g(dy, yu)}}{${g(dt, tu)}} = ${q(value, su)}$.`,
    cards: [C.tangente],
  })
  const steps = [ch.step, vs.step]
  if (!usable(steps, c.focus, TG_RULES.wahl)) return null
  const sec = chosen.find((x) => x.rule === R.sekante)
  return {
    task: {
      ref,
      instruction: 'Diagramme: Tangente oder Sekante?',
      note: T`${intro(kind, pk.m)} Eingezeichnet sind drei Geraden $g_1$, $g_2$ und $g_3$. Wie groß ist die ${WHAT[kind]} ${pk.m.n.gen} im Punkt $P$ bei $t = ${at}$?`,
      steps,
      cards: [C.vergleich, C.tangente],
      graph: chartOf(cd, pk.m, { lines, points: [{ at: [P.t, P.y], color: 'a', label: 'P' }] }),
      answerLabel: S,
      resultLatex: T`${S} = ${q(value, su)}`,
      resultSecant: secantFig(cd, P.t, P.t, [sec ? tOf(pk, sec.extra) : farEnd(cd, P.t), P.t]),
    },
    form: `tg:2:wahl:${kind}:${chosen
      .map((x) => x.rule.split('-').at(-1))
      .sort()
      .join('-')}`,
    substance: pk.m.id,
  }
}

// Stufe 2: Tangente nach der Umkehr (negative Geschwindigkeit)
function umkehrTangentTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const pk = pickCurve(c, { kind: 'um', fams: ['umkehr'], scales: ['m-s'] })
  if (!pk || pk.box.type !== 'poly') return null
  const top = pk.box.m / 2
  const t0 = pickOf(c, pk.hits.filter((t) => t >= top + 1))
  if (t0 === undefined) return null
  const marks = marksOn(c, pk, t0, (a) => a > 0)
  if (!marks) return null
  const { A, B } = marks
  const cd = curveOf(pk, [A.eta, B.eta])
  const { tu, yu, su } = units(cd)
  const P = pointOf(pk, t0)
  const dx = r12(B.y - A.y)
  const dt = r12(B.t - A.t)
  const value = dx / dt
  if (!nice(value) || value >= 0) return null
  const st = textStep(c, {
    id: 'dreieck',
    title: 'Steigungsdreieck der Tangente',
    question: T`Lies das Steigungsdreieck der Tangente von $A$ bis $B$ ab.`,
    right: pairTex('x', dx, yu, dt, tu),
    rightValue: value,
    wrong: [
      { rule: R.vorzeichen, content: pairTex('x', -dx, yu, dt, tu), value: -value },
      { rule: R.endwert, content: pairTex('x', B.y, yu, B.t, tu), value: B.y / B.t },
      { rule: R.zeit, content: pairTex('x', dx, yu, B.t, tu), value: dx / B.t },
    ],
    hint: T`Von $A$ nach $B$: $\Delta x = x_B - x_A$, $\Delta t = t_B - t_A$. Fällt die Tangente, ist $\Delta x$ negativ.`,
    detailed: T`$A$ liegt bei $(${g(A.t, tu)} \mid ${g(A.y, yu)})$, $B$ bei $(${g(B.t, tu)} \mid ${g(B.y, yu)})$. Also $\Delta x = ${g(B.y, yu)} - ${g(A.y, yu)} = ${g(dx, yu)}$ und $\Delta t = ${g(dt, tu)}$.`,
    cards: [C.tangente],
  })
  const vs = numStep(c, {
    id: 'einsetzen',
    title: 'Momentane Geschwindigkeit',
    question: T`Wie groß ist $v$ bei $t = ${g(P.t, tu)}$?`,
    sym: 'v',
    value,
    unit: su,
    wrongs: [...st.shown, { rule: R.kehrwert, value: dt / dx }],
    free: true,
    hint: T`Steigung der Tangente: $v = \frac{\Delta x}{\Delta t}$, mit Vorzeichen.`,
    detailed: T`$v = \frac{\Delta x}{\Delta t} = \frac{${g(dx, yu)}}{${g(dt, tu)}} = ${q(value, su)}$. Das Minus heißt: ${cap(pk.m.n.pron)} bewegt sich in diesem Moment zurück.`,
    cards: [C.tangente],
  })
  const steps = [st.step, vs.step]
  if (!usable(steps, c.focus, TG_RULES.umkehr)) return null
  return {
    task: {
      ref,
      instruction: 'Diagramme: Tangente nach der Umkehr',
      note: T`${pk.m.um!.text} ${intro('x', pk.m)} Die Gerade durch $A$ und $B$ ist die Tangente an die Kurve bei $t = ${g(P.t, tu)}$. Wie groß ist die Geschwindigkeit ${pk.m.n.gen} in diesem Moment?`,
      steps,
      cards: [C.tangente],
      graph: chartOf(cd, pk.m, tangentLines(cd, A, B)),
      answerLabel: 'v',
      resultLatex: T`v = ${q(value, su)}`,
      resultSecant: secantFig(cd, P.t, P.t, [0, P.t]),
    },
    form: `tg:2:umkehr:${A.t === P.t || B.t === P.t ? 'durch' : 'neben'}`,
    substance: pk.m.id,
  }
}

// Stufe 3: Beschleunigung aus zwei Tangenten im x-t-Diagramm
function zweiTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const fam: Fam = c.focus === R.vorzeichen ? 'brems' : c.rng.pick(['an', 'brems'] as const)
  const pk = pickCurve(c, { kind: 'x', fams: [fam], scales: ['m-s'] })
  if (!pk) return null
  const ps = pairs(pk.hits, 2, (a, b) => a > 0 && slopeFrac(pk.box, a)[0] !== 0 && slopeFrac(pk.box, b)[0] !== 0)
  if (ps.length === 0) return null
  const [a, b] = c.rng.pick(ps)
  const m1 = marksOn(c, pk, a)
  const m2 = marksOn(c, pk, b)
  if (!m1 || !m2) return null
  const cd = curveOf(pk, [m1.A.eta, m1.B.eta, m2.A.eta, m2.B.eta])
  const { tu, yu, su } = units(cd)
  const P1 = pointOf(pk, a)
  const P2 = pointOf(pk, b)
  const v1 = (m1.B.y - m1.A.y) / (m1.B.t - m1.A.t)
  const v2 = (m2.B.y - m2.A.y) / (m2.B.t - m2.A.t)
  const dt = r12(P2.t - P1.t)
  const acc = (v2 - v1) / dt
  if (![v1, v2].every(nice) || Math.abs(acc) < 1e-9) return null
  const readStep = (id: string, sym: string, mk: typeof m1, P: { t: number; y: number }, names: string) =>
    numStep(c, {
      id,
      title: `Tangente durch ${names}`,
      question: T`Lies die Tangente bei $t = ${g(P.t, tu)}$ ab: Wie groß ist $${sym}$?`,
      sym,
      value: (mk.B.y - mk.A.y) / (mk.B.t - mk.A.t),
      unit: su,
      wrongs: [
        { rule: R.kehrwert, value: (mk.B.t - mk.A.t) / (mk.B.y - mk.A.y) },
        { rule: R.wert, value: P.y },
        { rule: R.endwert, value: P.y / P.t },
      ],
      hint: T`Steigungsdreieck zwischen den beiden markierten Punkten der Tangente.`,
      detailed: T`$${sym} = \frac{${g(mk.B.y, yu)} - ${g(mk.A.y, yu)}}{${g(mk.B.t, tu)} - ${g(mk.A.t, tu)}} = ${q((mk.B.y - mk.A.y) / (mk.B.t - mk.A.t), su)}$.`,
      cards: [C.tangente],
    })
  const s1 = readStep('v1', 'v_1', m1, P1, '$A$ und $B$')
  const s2 = readStep('v2', 'v_2', m2, P2, '$C$ und $D$')
  const ansatz = textStep(c, {
    id: 'ansatz',
    title: 'Ansatz',
    question: T`Wie berechnet man daraus die Beschleunigung $a$?`,
    right: T`a = \frac{v_2 - v_1}{t_2 - t_1}`,
    rightValue: acc,
    wrong: [
      { rule: R.endwert, content: T`a = \frac{v_2}{t_2}`, value: v2 / P2.t },
      { rule: R.zeit, content: T`a = \frac{v_2 - v_1}{t_2}`, value: (v2 - v1) / P2.t },
      { rule: R.steigungA, content: T`a = \frac{x_2 - x_1}{t_2 - t_1}`, value: (P2.y - P1.y) / dt },
    ],
    hint: T`Die Beschleunigung ist die Änderung der Geschwindigkeit geteilt durch die Zeitspanne.`,
    detailed: T`${evenly(pk)} Also ist $a$ die Änderung der Geschwindigkeit durch die Zeitspanne: $a = \frac{\Delta v}{\Delta t} = \frac{v_2 - v_1}{t_2 - t_1}$. Die Steigung im $x$-$t$-Diagramm selbst ist eine Geschwindigkeit, keine Beschleunigung.`,
    cards: [C.gleich],
  })
  const as = numStep(c, {
    id: 'beschleunigung',
    title: 'Beschleunigung',
    question: T`Wie groß ist $a$?`,
    sym: 'a',
    value: acc,
    unit: 'm/s^2',
    wrongs: [...ansatz.shown, { rule: R.kehrwert, value: dt / (v2 - v1) }, ...(acc < 0 ? [{ rule: R.vorzeichen, value: -acc }] : [])],
    free: true,
    hint: T`Setze $v_1$, $v_2$, $t_1$ und $t_2$ ein.`,
    detailed: T`$a = \frac{${q(v2, su)} - ${q(v1, su)}}{${g(P2.t, tu)} - ${g(P1.t, tu)}} = ${q(acc, 'm/s^2')}$.${acc < 0 ? ' Das Minus heißt: Die Geschwindigkeit nimmt ab.' : ''}`,
    cards: [C.gleich],
  })
  const steps = [s1.step, s2.step, ansatz.step, as.step]
  if (!usable(steps, c.focus, TG_RULES.zwei)) return null
  const t1 = tangentLines(cd, m1.A, m1.B)
  const t2 = tangentLines(cd, m2.A, m2.B, ['C', 'D'])
  return {
    task: {
      ref,
      instruction: 'Diagramme: Beschleunigung aus zwei Tangenten',
      note: T`${intro('x', pk.m)} ${evenly(pk)} Eingezeichnet sind die Tangenten bei $t_1 = ${g(P1.t, tu)}$ (durch $A$ und $B$) und bei $t_2 = ${g(P2.t, tu)}$ (durch $C$ und $D$). Wie groß ist die Beschleunigung ${pk.m.n.gen}?`,
      steps,
      cards: [C.tangente, C.gleich],
      graph: chartOf(cd, pk.m, { lines: [...t1.lines, ...t2.lines], points: [...t1.points, ...t2.points] }),
      answerLabel: 'a',
      resultLatex: T`a = ${q(acc, 'm/s^2')}`,
      resultSecant: tangentFig(cd, P2.t, T`Verschiebe den Berührpunkt $B$: Die Steigung der Tangente ändert sich gleichmäßig.`, { run: [P1.t, P2.t] }),
    },
    form: `tg:3:zwei:${fam}`,
    substance: pk.m.id,
  }
}

// Stufe 3: Anfahrbeschleunigung aus der Tangente bei t = 0 an eine Sättigungskurve (umrechnen)
function anfangTask(c: Ctx, ref: TaskRef): PhysCalc | null {
  const scales: readonly VScale[] = c.focus === R.einheit ? ['kmh-s'] : c.rng.chance(0.6) ? ['kmh-s'] : ['ms-s']
  const pk = pickCurve(c, { kind: 'v', fams: ['sat'], scales })
  if (!pk || pk.box.type !== 'sat') return null
  const marks = marksOn(c, pk, 0, () => true, 4)
  if (!marks) return null
  const { A, B } = marks
  const cd = curveOf(pk, [A.eta, B.eta])
  const { tu, yu, su } = units(cd)
  const f = cd.slopeFactor
  const dv = r12(B.y - A.y)
  const dt = r12(B.t - A.t)
  const raw = dv / dt
  const value = raw * f
  if (!nice(raw)) return null
  const E = pointOf(pk, pk.N)
  const end = g(E.t, tu)
  const go = pk.m.start ?? { verb: 'anfährt', at: 'beim Anfahren', title: 'Anfahrbeschleunigung' }
  const ws = textStep(c, {
    id: 'woraus',
    title: 'Tangente',
    question: T`Woraus liest man die Beschleunigung ${go.at} ab?`,
    right: T`\text{Steigung der Tangente bei } t = 0`,
    rightValue: value,
    wrong: [
      // Wortlaut kurz: Alle drei Antworten sind etwa gleich lang (sonst wäre die richtige immer die kürzeste, guessing.test.ts)
      { rule: R.sekante, content: T`\text{Steigung der Sekante von } 0 \text{ bis } ${end}`, value: (E.y / E.t) * f },
      { rule: R.stelle, content: T`\text{Steigung der Tangente bei } t = ${end}`, value: curveSlope(cd, E.t) * f },
    ],
    hint: T`Gefragt ist die Beschleunigung in einem Moment, ganz am Anfang.`,
    detailed: T`Die Beschleunigung ${go.at} ist die Steigung der Kurve bei $t = 0$, also die Steigung der Tangente dort. Danach wird die Kurve flacher: Die Sekante über eine längere Zeit gibt nur das Mittel, und das ist kleiner.`,
    cards: [C.tangente],
  })
  const { conv, why } = convOf(f, raw)
  const vs = numStep(c, {
    id: 'einsetzen',
    title: go.title,
    question: T`Lies das Steigungsdreieck der Tangente zwischen $A$ und $B$ ab: Wie groß ist $a_0$, in $${unitTex(su)}$?`,
    sym: 'a_0',
    value,
    unit: su,
    wrongs: [...ws.shown, ...(f !== 1 ? [{ rule: R.einheit, value: raw }] : []), { rule: R.kehrwert, value: (dt / dv) * f }],
    free: true,
    hint: f !== 1 ? T`$a_0 = \frac{\Delta v}{\Delta t}$ zwischen $A$ und $B$, dann die Einheit umrechnen.` : T`$a_0 = \frac{\Delta v}{\Delta t}$ zwischen $A$ und $B$.`,
    detailed: T`$A$ liegt bei $(${g(A.t, tu)} \mid ${g(A.y, yu)})$, $B$ bei $(${g(B.t, tu)} \mid ${g(B.y, yu)})$. Also $a_0 = \frac{${g(dv, yu)}}{${g(dt, tu)}}${conv} = ${q(value, su)}$.${why}`,
    cards: [C.tangente],
  })
  const steps = [ws.step, vs.step]
  if (!usable(steps, c.focus, TG_RULES.anfang)) return null
  return {
    task: {
      ref,
      instruction: 'Diagramme: Beschleunigung am Anfang',
      note: T`Das $v$-$t$-Diagramm zeigt, wie ${pk.m.n.nom} ${go.verb}: Die Beschleunigung wird mit der Zeit kleiner. Die Gerade durch $A$ und $B$ ist die Tangente an die Kurve bei $t = 0$. Wie groß ist die Beschleunigung ${pk.m.n.gen} ${go.at}, in $${unitTex(su)}$?`,
      steps,
      cards: [C.tangente],
      graph: chartOf(cd, pk.m, tangentLines(cd, A, B)),
      answerLabel: 'a_0',
      resultLatex: T`a_0 = ${q(value, su)}`,
      resultSecant: secantFig(cd, 0, 0, [cd.end, 0]),
    },
    form: `tg:3:anfang:${pk.scale}`,
    substance: pk.m.id,
  }
}

function tgTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, subVariant?: string): PhysCalc | null {
  const c: Ctx = { rng, focus }
  const lv = (level <= 3 ? level : 3) as 1 | 2 | 3
  const all = TG_VARIANTS[lv]
  const fitting = focus ? all.filter((v) => TG_RULES[v].includes(focus)) : all
  const variant = (subVariant && all.includes(subVariant as TgVariant) ? subVariant : rng.pick(fitting.length > 0 ? fitting : all)) as TgVariant
  switch (variant) {
    case 'xt':
      return attempt(() => tangentTask(c, ref, 'x'), 300)
    case 'vt':
      return attempt(() => tangentTask(c, ref, 'v'), 300)
    case 'wahl':
      return attempt(() => wahlTask(c, ref), 400)
    case 'umkehr':
      return attempt(() => umkehrTangentTask(c, ref), 400)
    case 'zwei':
      return attempt(() => zweiTask(c, ref), 800)
    case 'anfang':
      return attempt(() => anfangTask(c, ref), 400)
  }
}

// ================================================================ Rechenarten

export const SEKANTE_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'sekante',
    part: SEKANTE_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([SK_LEVEL_RULES[1], SK_LEVEL_RULES[2], SK_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => skTask(level, rng, ref, focus),
    example: (level, rng, sub) => skTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'tangente',
    part: SEKANTE_PART,
    weights: { 1: 0.5, 2: 0.5, 3: 0.5 },
    errors: unique([TG_LEVEL_RULES[1], TG_LEVEL_RULES[2], TG_LEVEL_RULES[3]]),
    free: true,
    generate: (level, rng, ref, focus) => tgTask(level, rng, ref, focus),
    example: (level, rng, sub) => tgTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
