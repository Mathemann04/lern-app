import type { Rng } from '../random/rng.ts'
import type { Pt } from './planar.ts'
import type { Side, Truss, TrussRod, TrussSupport } from './truss.ts'

// Formen der Fachwerke (M11 Schritt 5a): Knoten auf einem Raster, Stäbe nach dem Bildungsgesetz (Dreieck, dann je Knoten zwei
// Stäbe), Lager. Danach gespiegelt und einheitlich nummeriert: Knoten römisch von links nach rechts (unten vor oben), Stäbe
// arabisch von links nach rechts.

export type ShapeKind = 'dreieck' | 'traeger' | 'trapez' | 'strebe' | 'dach' | 'krag' | 'kragspitz' | 'mast' | 'konsole'

export const SHAPE_NOUN: Readonly<Record<ShapeKind, string>> = {
  dreieck: 'Dreieck',
  traeger: 'Fachwerkträger',
  trapez: 'Fachwerkträger',
  strebe: 'Strebenfachwerk',
  dach: 'Dachbinder',
  krag: 'Kragträger',
  kragspitz: 'Kragträger',
  mast: 'Mast',
  konsole: 'Wandkonsole',
}

export type Draft = {
  readonly shape: ShapeKind
  readonly truss: Truss
  // Felder: je Feld die vier Ecken (für fehlende oder doppelte Diagonalen) und der Stab der Diagonale
  readonly bays: readonly { readonly corners: readonly [number, number, number, number]; readonly diag: number }[]
  // Knoten, an denen Lasten üblich sind
  readonly spots: readonly number[]
  readonly tag: string
}

type Raw = {
  readonly nodes: readonly Pt[]
  readonly rods: readonly TrussRod[]
  readonly supports: readonly { readonly kind: 'fest' | 'los'; readonly node: number; readonly out: Side }[]
  // Ecken eines Felds: unten links, unten rechts, oben rechts, oben links
  readonly bays: readonly (readonly [number, number, number, number])[]
  readonly spots: readonly number[]
}

const P = (x: number, y: number): Pt => ({ x, y })

// Feldmaße in m (Breite, Höhe): 3-4-5-Dreiecke und 45°; general für die hohen Stufen auch andere
export const NICE: readonly (readonly [number, number])[] = [[3, 4], [4, 3], [2, 2], [3, 3], [1.5, 2], [2, 1.5]]
export const GENERAL: readonly (readonly [number, number])[] = [...NICE, [2, 1], [1, 2], [3, 2], [2, 3], [4, 2]]

const name = (r: Rng, kinds: readonly string[]) => r.pick(kinds)

// Parallelträger mit n Feldern; diag je Feld: '/' von unten links nach oben rechts, '\' andersherum
function girder(n: number, w: number, h: number, diag: string, los: number): Raw {
  const nodes: Pt[] = []
  for (let i = 0; i <= n; i++) nodes.push(P(i * w, 0), P(i * w, h))
  const b = (i: number) => 2 * i
  const t = (i: number) => 2 * i + 1
  const rods: TrussRod[] = []
  for (let i = 0; i < n; i++) rods.push([b(i), b(i + 1)], [t(i), t(i + 1)], diag[i] === '/' ? [b(i), t(i + 1)] : [t(i), b(i + 1)])
  for (let i = 0; i <= n; i++) rods.push([b(i), t(i)])
  return {
    nodes,
    rods,
    supports: [{ kind: 'fest', node: b(0), out: 'down' }, { kind: 'los', node: b(los), out: 'down' }],
    bays: Array.from({ length: n }, (_, i) => [b(i), b(i + 1), t(i + 1), t(i)] as const),
    spots: [...Array.from({ length: n + 1 }, (_, i) => t(i)), ...Array.from({ length: n + 1 }, (_, i) => b(i)).filter((_, i) => i !== 0 && i !== los)],
  }
}

// Trapezträger: Obergurt nur über den inneren Feldern, schräge Endstäbe
function trapeze(n: number, w: number, h: number, diag: string, los: number): Raw {
  const nodes: Pt[] = []
  const bot: number[] = []
  const top: number[] = []
  for (let i = 0; i <= n; i++) {
    bot[i] = nodes.push(P(i * w, 0)) - 1
    if (i > 0 && i < n) top[i] = nodes.push(P(i * w, h)) - 1
  }
  const rods: TrussRod[] = []
  for (let i = 0; i < n; i++) rods.push([bot[i], bot[i + 1]])
  for (let i = 1; i < n; i++) rods.push([bot[i], top[i]])
  rods.push([bot[0], top[1]], [top[n - 1], bot[n]])
  const bays: [number, number, number, number][] = []
  for (let i = 1; i < n - 1; i++) {
    rods.push([top[i], top[i + 1]], diag[i - 1] === '/' ? [bot[i], top[i + 1]] : [top[i], bot[i + 1]])
    bays.push([bot[i], bot[i + 1], top[i + 1], top[i]])
  }
  return {
    nodes,
    rods,
    supports: [{ kind: 'fest', node: bot[0], out: 'down' }, { kind: 'los', node: bot[los], out: 'down' }],
    bays,
    spots: [...top.filter((v) => v !== undefined), ...bot.filter((_, i) => i !== 0 && i !== los)],
  }
}

// Strebenfachwerk ohne Pfosten: n Dreiecke unten, halbe Feldbreite w
function warren(n: number, w: number, h: number, los: number): Raw {
  const nodes: Pt[] = []
  for (let i = 0; i <= 2 * n; i++) nodes.push(P(i * w, i % 2 === 0 ? 0 : h))
  const rods: TrussRod[] = []
  for (let i = 0; i < 2 * n; i++) rods.push([i, i + 1])
  for (let i = 0; i + 2 <= 2 * n; i++) rods.push([i, i + 2])
  return {
    nodes,
    rods,
    supports: [{ kind: 'fest', node: 0, out: 'down' }, { kind: 'los', node: 2 * los, out: 'down' }],
    bays: [],
    spots: nodes.map((_, i) => i).filter((i) => i !== 0 && i !== 2 * los),
  }
}

// Dachbinder mit n Feldern (2 oder 4) und der Höhe h in der Mitte; inner: Streben der inneren Felder zum First oder nach außen
function roof(n: 2 | 4, w: number, h: number, inner: string): Raw {
  const nodes: Pt[] = []
  const bot: number[] = []
  const top: number[] = []
  const half = n / 2
  for (let i = 0; i <= n; i++) {
    bot[i] = nodes.push(P(i * w, 0)) - 1
    if (i > 0 && i < n) top[i] = nodes.push(P(i * w, (h * (half - Math.abs(i - half))) / half)) - 1
  }
  top[0] = bot[0]
  top[n] = bot[n]
  const rods: TrussRod[] = []
  for (let i = 0; i < n; i++) rods.push([bot[i], bot[i + 1]], [top[i], top[i + 1]])
  for (let i = 1; i < n; i++) rods.push([bot[i], top[i]])
  const bays: [number, number, number, number][] = []
  for (let i = 1; i < n - 1; i++) {
    const c = [bot[i], bot[i + 1], top[i + 1], top[i]] as [number, number, number, number]
    bays.push(c)
    rods.push(inner[i - 1] === '/' ? [c[0], c[2]] : [c[3], c[1]])
  }
  return {
    nodes,
    rods,
    supports: [{ kind: 'fest', node: bot[0], out: 'down' }, { kind: 'los', node: bot[n], out: 'down' }],
    bays,
    spots: [...Array.from({ length: n - 1 }, (_, i) => top[i + 1]), ...Array.from({ length: n - 1 }, (_, i) => bot[i + 1])],
  }
}

// Kragträger an der Wand links; festTop: Festlager oben, Loslager (waagrecht haltend) unten, sonst umgekehrt
function cantilever(n: number, w: number, h: number, diag: string, festTop: boolean): Raw {
  const g = girder(n, w, h, diag, n)
  return {
    ...g,
    supports: [{ kind: festTop ? 'fest' : 'los', node: 1, out: 'left' }, { kind: festTop ? 'los' : 'fest', node: 0, out: 'left' }],
    spots: [...Array.from({ length: n }, (_, i) => 2 * (i + 1) + 1), ...Array.from({ length: n }, (_, i) => 2 * (i + 1))],
  }
}

// Kragträger mit Spitze: Obergurt waagrecht, Untergurt steigt bis zur Spitze; h an der Wand
function taper(n: number, w: number, h: number, diag: string, festTop: boolean): Raw {
  const nodes: Pt[] = []
  const bot: number[] = []
  const top: number[] = []
  for (let i = 0; i <= n; i++) {
    if (i < n) bot[i] = nodes.push(P(i * w, (h * i) / n)) - 1
    top[i] = nodes.push(P(i * w, h)) - 1
  }
  bot[n] = top[n]
  const rods: TrussRod[] = []
  const bays: [number, number, number, number][] = []
  for (let i = 0; i < n; i++) {
    rods.push([top[i], top[i + 1]], [bot[i], bot[i + 1]], [bot[i], top[i]])
    if (i < n - 1) {
      rods.push(diag[i] === '/' ? [bot[i], top[i + 1]] : [top[i], bot[i + 1]])
      bays.push([bot[i], bot[i + 1], top[i + 1], top[i]])
    }
  }
  return {
    nodes,
    rods,
    supports: [{ kind: festTop ? 'fest' : 'los', node: top[0], out: 'left' }, { kind: festTop ? 'los' : 'fest', node: bot[0], out: 'left' }],
    bays,
    spots: [...top.slice(1), ...bot.slice(1, n)],
  }
}

// Mast mit n Stockwerken auf zwei Lagern
function mast(n: number, w: number, h: number, diag: string): Raw {
  const nodes: Pt[] = []
  for (let i = 0; i <= n; i++) nodes.push(P(0, i * h), P(w, i * h))
  const rods: TrussRod[] = []
  const bays: [number, number, number, number][] = []
  for (let i = 0; i < n; i++) {
    const c = [2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2] as [number, number, number, number]
    rods.push([c[0], c[3]], [c[1], c[2]], diag[i] === '/' ? [c[0], c[2]] : [c[1], c[3]])
    bays.push(c)
  }
  for (let i = 0; i <= n; i++) rods.push([2 * i, 2 * i + 1])
  return {
    nodes,
    rods,
    supports: [{ kind: 'fest', node: 0, out: 'down' }, { kind: 'los', node: 1, out: 'down' }],
    bays,
    spots: nodes.map((_, i) => i).filter((i) => i > 1),
  }
}

// ein einziges Dreieck auf zwei Lagern, Spitze über der Stelle x1
function triangle(x1: number, x2: number, h: number): Raw {
  return {
    nodes: [P(0, 0), P(x1, h), P(x1 + x2, 0)],
    rods: [[0, 1], [1, 2], [0, 2]],
    supports: [{ kind: 'fest', node: 0, out: 'down' }, { kind: 'los', node: 2, out: 'down' }],
    bays: [],
    spots: [1],
  }
}

// Wandkonsole: zwei Stäbe an zwei Festlagern, Last an der Spitze; die Spitze liegt auf der Höhe des oberen oder unteren Lagers
function bracket(w: number, h: number, tipTop: boolean): Raw {
  return {
    nodes: [P(0, 0), P(0, h), P(w, tipTop ? h : 0)],
    rods: [[0, 2], [1, 2]],
    supports: [{ kind: 'fest', node: 1, out: 'left' }, { kind: 'fest', node: 0, out: 'left' }],
    bays: [],
    spots: [2],
  }
}

const SWAP: Readonly<Record<Side, Side>> = { down: 'down', left: 'right', right: 'left' }

const byPos = (a: Pt, b: Pt) => a.x - b.x || a.y - b.y

// Spiegeln (flipX links-rechts, flipY oben-unten), dann nummerieren und die Lager benennen (A, B von links, sonst von unten)
export function finish(raw: Raw, shape: ShapeKind, flipX: boolean, flipY: boolean, tag: string): Draft {
  const xs = raw.nodes.map((p) => p.x)
  const ys = raw.nodes.map((p) => p.y)
  const w = Math.max(...xs)
  const h = Math.max(...ys)
  const moved = raw.nodes.map((p) => P(flipX ? w - p.x : p.x, flipY ? h - p.y : p.y))
  const order = moved.map((_, i) => i).sort((i, j) => byPos(moved[i], moved[j]))
  const at = new Map(order.map((old, i) => [old, i]))
  const nodes = order.map((i) => moved[i])
  const mid = ([a, b]: TrussRod): Pt => P((nodes[a].x + nodes[b].x) / 2, (nodes[a].y + nodes[b].y) / 2)
  const rods = raw.rods.map(([a, b]): TrussRod => [Math.min(at.get(a)!, at.get(b)!), Math.max(at.get(a)!, at.get(b)!)]).sort((r, q) => byPos(mid(r), mid(q)) || r[0] - q[0] || r[1] - q[1])
  const supports = raw.supports
    .map((s) => ({ kind: s.kind, node: at.get(s.node)!, out: flipX ? SWAP[s.out] : s.out }))
    .sort((a, b) => a.node - b.node)
    .map((s, i): TrussSupport => ({ ...s, name: 'ABCD'[i] }))
  const bays = raw.bays.map((c) => {
    const k = c.map((i) => at.get(i)!) as [number, number, number, number]
    const diag = rods.findIndex(([a, b]) => (k.includes(a) && k.includes(b) && Math.abs(k.indexOf(a) - k.indexOf(b)) === 2))
    return { corners: k, diag }
  })
  return { shape, truss: { nodes, rods, supports }, bays, spots: raw.spots.map((i) => at.get(i)!), tag: `${shape}:${tag}${flipX ? 'x' : ''}${flipY ? 'y' : ''}` }
}

const dirs = (rng: Rng, n: number) => Array.from({ length: n }, () => rng.pick(['/', '\\'])).join('')

// Form zufällig, n = Zahl der Felder; free: Größen auch ohne 3-4-5
export function draftOf(rng: Rng, shape: ShapeKind, n: number, free = false): Draft {
  const [w, h] = rng.pick(free ? GENERAL : NICE)
  const fx = rng.chance(0.5)
  const size = `${n}|${w}x${h}`
  switch (shape) {
    case 'traeger': {
      const d = dirs(rng, n)
      const los = n >= 3 && rng.chance(0.4) ? n - 1 : n
      return finish(girder(n, w, h, d, los), shape, fx, false, `${size}|${d}|${los}`)
    }
    case 'trapez': {
      const d = dirs(rng, n - 2)
      const los = n >= 4 && rng.chance(0.25) ? n - 1 : n
      return finish(trapeze(n, w, h, d, los), shape, fx, false, `${size}|${d}|${los}`)
    }
    case 'strebe': {
      const los = n >= 3 && rng.chance(0.4) ? n - 1 : n
      return finish(warren(n, w, h, los), shape, fx, false, `${size}|${los}`)
    }
    case 'dach': {
      const m = n >= 4 ? 4 : 2
      // Höhe in der Mitte: bei vier Feldern doppelt, damit die Schräge den Feldmaßen folgt
      const d = m === 4 ? name(rng, ['/\\', '\\/', '\\/', '//']) : ''
      return finish(roof(m, w, m === 4 ? 2 * h : h, d), shape, fx, false, `${m}|${w}x${h}|${d}`)
    }
    case 'krag': {
      const d = dirs(rng, n)
      const top = rng.chance(0.5)
      return finish(cantilever(n, w, h, d, top), shape, fx, rng.chance(0.3), `${size}|${d}|${top ? 't' : 'b'}`)
    }
    case 'kragspitz': {
      const d = dirs(rng, n - 1)
      const top = rng.chance(0.5)
      return finish(taper(n, w, n * h, d, top), shape, fx, rng.chance(0.5), `${size}|${d}|${top ? 't' : 'b'}`)
    }
    case 'mast': {
      const d = dirs(rng, n)
      return finish(mast(n, w, h, d), shape, fx, false, `${size}|${d}`)
    }
    case 'dreieck': {
      const x1 = rng.pick([w, w, 2 * w])
      const x2 = rng.pick([w, 2 * w])
      return finish(triangle(x1, x2, h), shape, fx, false, `${x1},${x2},${h}`)
    }
    case 'konsole': {
      const top = rng.chance(0.5)
      return finish(bracket(w, h, top), shape, fx, false, `${w}x${h}|${top ? 't' : 'b'}`)
    }
  }
}

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV'] as const
