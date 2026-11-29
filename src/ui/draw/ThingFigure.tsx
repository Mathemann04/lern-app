import type { ReactNode } from 'react'
import type { Pt } from '../../engine/mech/planar.ts'
import { type ThingFigure as Figure, type ThingItem, thingExtent } from '../../engine/mech/thingFigure.ts'
import { Formula } from '../Formula.tsx'

// Bild eines echten Dings (M11 Schritt 2d-1, „Vom echten Ding zum Modell“): schlicht gezeichnet aus den Daten der Engine
// (engine/mech/thingFigure.ts), in denselben Koordinaten wie das Modell. Grautöne für das Ding, Lasten (Personen, Autos, Kisten)
// etwas dunkler, die Stellen der Lager als Ringe in der Farbe der Tätigkeit mit ihrem Namen. Kleine Teile (Bolzen, Rollen,
// Scharniere) haben feste Größen in Bildpunkten wie die Lager im Modell. Namen als KaTeX darüber, mit Lichthof.

const C = {
  line: 'var(--color-zinc-700)',
  soft: 'var(--color-zinc-500)',
  fill: 'var(--color-zinc-200)',
  wood: 'var(--color-zinc-300)',
  load: 'var(--color-zinc-400)',
  surface: 'var(--color-surface)',
  spot: 'var(--color-accent-600)',
  water: 'var(--vec-a)',
  red: 'var(--color-red-500)',
}
const HALO = '0 0 2px var(--color-surface), 0 0 2px var(--color-surface), 0 0 3px var(--color-surface)'
const MAX_W = 300
const MAX_H = 220
const PAD = 22
const r1 = (n: number) => Math.round(n * 10) / 10

type V = { readonly x: number; readonly y: number }
type Map2 = { readonly X: (p: Pt) => V; readonly k: number }

const pts = (ps: readonly V[]) => ps.map((p) => `${r1(p.x)},${r1(p.y)}`).join(' ')

// Streifen der Breite w (px) längs a → b als Vieleck
function band(a: V, b: V, w: number): V[] {
  const L = Math.hypot(b.x - a.x, b.y - a.y) || 1
  const nx = (-(b.y - a.y) / L) * (w / 2)
  const ny = ((b.x - a.x) / L) * (w / 2)
  return [
    { x: a.x + nx, y: a.y + ny },
    { x: b.x + nx, y: b.y + ny },
    { x: b.x - nx, y: b.y - ny },
    { x: a.x - nx, y: a.y - ny },
  ]
}

function dots(x1: number, x2: number, y1: number, y2: number, key: string): ReactNode[] {
  const out: ReactNode[] = []
  let i = 0
  for (let y = y1 + 3; y < y2; y += 5)
    for (let x = x1 + 3 + ((i++ % 2) * 2.5); x < x2; x += 6) out.push(<circle key={`${key}${r1(x)}-${r1(y)}`} cx={r1(x)} cy={r1(y)} r={0.8} fill={C.soft} />)
  return out
}

function person(at: V, h: number, hang: boolean, key: string): ReactNode {
  // hang: Hände bei at, Körper darunter; sonst Füße bei at
  const head = h * 0.13
  const top = hang ? at.y - h * 0.18 : at.y - h
  const neck = top + head * 2
  const hip = neck + h * 0.38
  const feet = hang ? hip + h * 0.38 : at.y
  const handY = hang ? at.y : neck + h * 0.2
  return (
    <g key={key} data-item="person" stroke={C.line} strokeWidth={2.2} strokeLinecap="round" fill="none">
      <circle cx={r1(at.x)} cy={r1(top + head)} r={r1(head)} fill={C.load} />
      <line x1={r1(at.x)} y1={r1(neck)} x2={r1(at.x)} y2={r1(hip)} />
      <line x1={r1(at.x)} y1={r1(neck + 3)} x2={r1(at.x - h * 0.16)} y2={r1(handY)} />
      <line x1={r1(at.x)} y1={r1(neck + 3)} x2={r1(at.x + (hang ? -h * 0.05 : h * 0.16))} y2={r1(handY)} />
      <line x1={r1(at.x)} y1={r1(hip)} x2={r1(at.x - h * 0.1)} y2={r1(feet)} />
      <line x1={r1(at.x)} y1={r1(hip)} x2={r1(at.x + h * 0.1)} y2={r1(feet)} />
    </g>
  )
}

function item(it: ThingItem, m: Map2, i: number): ReactNode {
  const { X, k } = m
  const key = `i${i}`
  switch (it.kind) {
    case 'ground': {
      const a = X({ x: it.x1, y: it.y })
      const b = X({ x: it.x2, y: it.y })
      return (
        <g key={key} data-item="ground" data-rough={it.rough ? 'ja' : 'nein'}>
          <rect x={r1(a.x)} y={r1(a.y)} width={r1(b.x - a.x)} height={10} fill={C.fill} />
          {it.rough ? dots(a.x, b.x, a.y, a.y + 10, key) : <line x1={r1(a.x)} y1={r1(a.y + 3)} x2={r1(b.x)} y2={r1(a.y + 3)} stroke={C.surface} strokeWidth={1.2} />}
          <line x1={r1(a.x)} y1={r1(a.y)} x2={r1(b.x)} y2={r1(a.y)} stroke={C.line} strokeWidth={2} />
        </g>
      )
    }
    case 'wall': {
      const a = X({ x: it.x, y: it.y2 })
      const b = X({ x: it.x, y: it.y1 })
      const x0 = it.side === 'right' ? a.x : a.x - 10
      return (
        <g key={key} data-item="wall" data-rough={it.rough ? 'ja' : 'nein'}>
          <rect x={r1(x0)} y={r1(a.y)} width={10} height={r1(b.y - a.y)} fill={C.fill} />
          {it.rough ? dots(x0, x0 + 10, a.y, b.y, key) : <line x1={r1(a.x + (it.side === 'right' ? 3 : -3))} y1={r1(a.y)} x2={r1(a.x + (it.side === 'right' ? 3 : -3))} y2={r1(b.y)} stroke={C.surface} strokeWidth={1.2} />}
          <line x1={r1(a.x)} y1={r1(a.y)} x2={r1(b.x)} y2={r1(b.y)} stroke={C.line} strokeWidth={2} />
        </g>
      )
    }
    case 'water': {
      const a = X({ x: it.x1, y: it.y })
      const b = X({ x: it.x2, y: it.y })
      let d = `M${r1(a.x)} ${r1(a.y)}`
      for (let x = a.x; x < b.x; x += 10) d += `q2.5 -2.5 5 0t5 0`
      return (
        <g key={key} data-item="water">
          <rect x={r1(a.x)} y={r1(a.y)} width={r1(b.x - a.x)} height={12} fill={C.water} opacity={0.18} />
          <path d={d} fill="none" stroke={C.water} strokeWidth={1.4} opacity={0.7} />
        </g>
      )
    }
    case 'ladder': {
      const a = X(it.a)
      const b = X(it.b)
      const [p1, p2, p3, p4] = band(a, b, 9)
      const L = Math.hypot(b.x - a.x, b.y - a.y)
      const n = Math.max(3, Math.floor(L / 13))
      const rungs: ReactNode[] = []
      for (let s = 1; s < n; s++) {
        const t = s / n
        rungs.push(<line key={s} x1={r1(p1.x + (p2.x - p1.x) * t)} y1={r1(p1.y + (p2.y - p1.y) * t)} x2={r1(p4.x + (p3.x - p4.x) * t)} y2={r1(p4.y + (p3.y - p4.y) * t)} stroke={C.line} strokeWidth={1.6} />)
      }
      return (
        <g key={key} data-item="ladder" strokeLinecap="round">
          {rungs}
          <line x1={r1(p1.x)} y1={r1(p1.y)} x2={r1(p2.x)} y2={r1(p2.y)} stroke={C.line} strokeWidth={2.6} />
          <line x1={r1(p4.x)} y1={r1(p4.y)} x2={r1(p3.x)} y2={r1(p3.y)} stroke={C.line} strokeWidth={2.6} />
        </g>
      )
    }
    case 'board': {
      const a = X(it.a)
      const b = X(it.b)
      const w = Math.max(5, it.thick * k)
      const stripes: ReactNode[] = []
      if (it.stripes) {
        const L = Math.hypot(b.x - a.x, b.y - a.y)
        const step = Math.max(10, 0.5 * k)
        for (let s = 0, n = 0; s < L; s += step, n++) {
          if (n % 2 === 0) continue
          const t1 = s / L
          const t2 = Math.min(1, (s + step) / L)
          stripes.push(<polygon key={n} points={pts(band({ x: a.x + (b.x - a.x) * t1, y: a.y + (b.y - a.y) * t1 }, { x: a.x + (b.x - a.x) * t2, y: a.y + (b.y - a.y) * t2 }, w))} fill={C.red} />)
        }
      }
      return (
        <g key={key} data-item="board">
          <polygon points={pts(band(a, b, w))} fill={C.wood} />
          {stripes}
          <polygon points={pts(band(a, b, w))} fill="none" stroke={C.line} strokeWidth={1.4} strokeLinejoin="round" />
        </g>
      )
    }
    case 'door': {
      const a = X({ x: Math.min(it.x1, it.x2), y: it.y2 })
      const b = X({ x: Math.max(it.x1, it.x2), y: it.y1 })
      const hd = X(it.handleAt)
      const toLeft = Math.abs(hd.x - a.x) < Math.abs(hd.x - b.x)
      return (
        <g key={key} data-item="door">
          <rect x={r1(a.x)} y={r1(a.y)} width={r1(b.x - a.x)} height={r1(b.y - a.y)} fill={C.wood} stroke={C.line} strokeWidth={1.6} />
          <rect x={r1(a.x + 7)} y={r1(a.y + 8)} width={r1(b.x - a.x - 14)} height={r1((b.y - a.y) * 0.4)} fill="none" stroke={C.soft} strokeWidth={1} />
          <rect x={r1(a.x + 7)} y={r1(a.y + (b.y - a.y) * 0.52)} width={r1(b.x - a.x - 14)} height={r1((b.y - a.y) * 0.4)} fill="none" stroke={C.soft} strokeWidth={1} />
          <line x1={r1(hd.x)} y1={r1(hd.y)} x2={r1(hd.x + (toLeft ? 9 : -9))} y2={r1(hd.y)} stroke={C.line} strokeWidth={3} strokeLinecap="round" />
        </g>
      )
    }
    case 'post':
    case 'tower': {
      const a = X({ x: it.x - it.w / 2, y: it.y2 })
      const b = X({ x: it.x + it.w / 2, y: it.y1 })
      const w = Math.max(6, b.x - a.x)
      const x0 = (a.x + b.x) / 2 - w / 2
      const bricks: ReactNode[] = []
      if (it.kind === 'tower') for (let y = a.y + 10; y < b.y; y += 9) bricks.push(<line key={y} x1={r1(x0)} y1={r1(y)} x2={r1(x0 + w)} y2={r1(y)} stroke={C.soft} strokeWidth={0.8} />)
      return (
        <g key={key} data-item={it.kind}>
          <rect x={r1(x0)} y={r1(a.y)} width={r1(w)} height={r1(b.y - a.y)} fill={it.kind === 'tower' ? C.fill : C.wood} stroke={C.line} strokeWidth={1.4} />
          {bricks}
          {it.kind === 'tower' && [0.15, 0.55].map((f) => <rect key={f} x={r1(x0 + w * f)} y={r1(a.y - 7)} width={r1(w * 0.3)} height={7} fill={C.fill} stroke={C.line} strokeWidth={1.2} />)}
        </g>
      )
    }
    case 'lattice': {
      const a = X(it.a)
      const b = X(it.b)
      const w = Math.max(8, it.w * k)
      const [p1, p2, p3, p4] = band(a, b, w)
      const L = Math.hypot(b.x - a.x, b.y - a.y)
      const n = Math.max(2, Math.round(L / w))
      let d = ''
      for (let s = 0; s < n; s++) {
        const t1 = s / n
        const t2 = (s + 1) / n
        const u = (p: V, q: V, t: number) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t })
        const top1 = u(p1, p2, t1)
        const bot2 = u(p4, p3, t2)
        d += `M${r1(top1.x)} ${r1(top1.y)}L${r1(bot2.x)} ${r1(bot2.y)}`
        const bot1 = u(p4, p3, t1)
        d += `M${r1(top1.x)} ${r1(top1.y)}L${r1(bot1.x)} ${r1(bot1.y)}`
      }
      return (
        <g key={key} data-item="lattice" stroke={C.line} fill="none">
          <path d={d} strokeWidth={1} />
          <line x1={r1(p1.x)} y1={r1(p1.y)} x2={r1(p2.x)} y2={r1(p2.y)} strokeWidth={2} />
          <line x1={r1(p4.x)} y1={r1(p4.y)} x2={r1(p3.x)} y2={r1(p3.y)} strokeWidth={2} />
        </g>
      )
    }
    case 'concrete': {
      const a = X({ x: it.at.x - it.w / 2, y: it.at.y })
      const b = X({ x: it.at.x + it.w / 2, y: it.at.y - it.h })
      return (
        <g key={key} data-item="concrete">
          <rect x={r1(a.x)} y={r1(a.y)} width={r1(b.x - a.x)} height={r1(Math.max(8, b.y - a.y))} fill={C.load} stroke={C.line} strokeWidth={1.2} />
          {dots(a.x, b.x, a.y, a.y + Math.max(8, b.y - a.y), key)}
        </g>
      )
    }
    case 'pin': {
      const p = X(it.at)
      let plate: ReactNode = null
      if (it.base === 'down') {
        const to = it.to !== undefined ? X({ x: it.at.x, y: it.to }).y : p.y + 14
        plate = <polygon points={pts([p, { x: p.x - 8, y: Math.max(to, p.y + 12) }, { x: p.x + 8, y: Math.max(to, p.y + 12) }])} fill={C.fill} stroke={C.line} strokeWidth={1.4} strokeLinejoin="round" />
      } else if (it.base === 'left' || it.base === 'right') {
        const s = it.base === 'left' ? -1 : 1
        const to = it.to !== undefined ? X({ x: it.to, y: it.at.y }).x : p.x + 12 * s
        const far = s < 0 ? Math.min(to, p.x - 10) : Math.max(to, p.x + 10)
        plate = <polygon points={pts([p, { x: far, y: p.y - 7 }, { x: far, y: p.y + 7 }])} fill={C.fill} stroke={C.line} strokeWidth={1.4} strokeLinejoin="round" />
      }
      return (
        <g key={key} data-item="pin">
          {plate}
          <circle cx={r1(p.x)} cy={r1(p.y)} r={4} fill={C.surface} stroke={C.line} strokeWidth={2} />
        </g>
      )
    }
    case 'rollers': {
      const p = X(it.at)
      const top = p.y + 4
      const to = it.to !== undefined ? Math.max(X({ x: it.at.x, y: it.to }).y, top + 11) : top + 11
      return (
        <g key={key} data-item="rollers">
          {to > top + 11 && <rect x={r1(p.x - 9)} y={r1(top + 11)} width={18} height={r1(to - top - 11)} fill={C.fill} stroke={C.line} strokeWidth={1.2} />}
          <rect x={r1(p.x - 10)} y={r1(top - 2)} width={20} height={4} fill={C.fill} stroke={C.line} strokeWidth={1.2} />
          <circle cx={r1(p.x - 5)} cy={r1(top + 6)} r={3.6} fill={C.surface} stroke={C.line} strokeWidth={1.6} />
          <circle cx={r1(p.x + 5)} cy={r1(top + 6)} r={3.6} fill={C.surface} stroke={C.line} strokeWidth={1.6} />
          <line x1={r1(p.x - 12)} y1={r1(top + 10)} x2={r1(p.x + 12)} y2={r1(top + 10)} stroke={C.line} strokeWidth={1.6} />
        </g>
      )
    }
    case 'hinge': {
      const p = X(it.at)
      return (
        <g key={key} data-item="hinge">
          <rect x={r1(p.x - 3)} y={r1(p.y - 7)} width={6} height={14} rx={2} fill={C.load} stroke={C.line} strokeWidth={1.4} />
          <circle cx={r1(p.x)} cy={r1(p.y)} r={1.4} fill={C.line} />
        </g>
      )
    }
    case 'fork': {
      const p = X(it.at)
      const g = X({ x: it.at.x, y: it.ground }).y
      return (
        <g key={key} data-item="fork" stroke={C.line} strokeWidth={1.4}>
          <rect x={r1(p.x - 3)} y={r1(p.y + 5)} width={6} height={r1(Math.max(4, g - p.y - 5))} fill={C.wood} />
          <path d={`M${r1(p.x - 7)} ${r1(p.y - 3)}L${r1(p.x - 3)} ${r1(p.y + 5)}L${r1(p.x + 3)} ${r1(p.y + 5)}L${r1(p.x + 7)} ${r1(p.y - 3)}`} fill="none" strokeWidth={2} strokeLinejoin="round" />
        </g>
      )
    }
    case 'chain':
    case 'rope':
    case 'strut': {
      const a = X(it.a)
      const b = X(it.b)
      if (it.kind === 'chain')
        return (
          <g key={key} data-item="chain">
            <line x1={r1(a.x)} y1={r1(a.y)} x2={r1(b.x)} y2={r1(b.y)} stroke={C.line} strokeWidth={3.2} strokeDasharray="4 2.5" strokeLinecap="round" />
          </g>
        )
      if (it.kind === 'rope') return <line key={key} data-item="rope" x1={r1(a.x)} y1={r1(a.y)} x2={r1(b.x)} y2={r1(b.y)} stroke={C.line} strokeWidth={1.6} />
      return (
        <g key={key} data-item="strut">
          <line x1={r1(a.x)} y1={r1(a.y)} x2={r1(b.x)} y2={r1(b.y)} stroke={C.line} strokeWidth={5} strokeLinecap="round" />
          <line x1={r1(a.x)} y1={r1(a.y)} x2={r1(b.x)} y2={r1(b.y)} stroke={C.wood} strokeWidth={2.4} strokeLinecap="round" />
          {[a, b].map((p, n) => (
            <circle key={n} cx={r1(p.x)} cy={r1(p.y)} r={3.4} fill={C.surface} stroke={C.line} strokeWidth={1.6} />
          ))}
        </g>
      )
    }
    case 'box':
    case 'weight': {
      const a = X({ x: it.at.x - it.w / 2, y: it.at.y + it.h })
      const b = X({ x: it.at.x + it.w / 2, y: it.at.y })
      const w = Math.max(8, b.x - a.x)
      const h = Math.max(7, b.y - a.y)
      const x0 = (a.x + b.x) / 2 - w / 2
      return (
        <g key={key} data-item={it.kind}>
          <rect x={r1(x0)} y={r1(b.y - h)} width={r1(w)} height={r1(h)} fill={it.kind === 'weight' ? C.soft : C.load} stroke={C.line} strokeWidth={1.4} />
          {it.kind === 'box' && <line x1={r1(x0)} y1={r1(b.y - h)} x2={r1(x0 + w)} y2={r1(b.y)} stroke={C.soft} strokeWidth={0.8} />}
        </g>
      )
    }
    case 'person':
      return person(X(it.at), Math.max(24, it.h * k), it.hang === true, key)
    case 'car': {
      const p = X(it.at)
      const w = Math.max(24, it.w * k)
      const r = w * 0.11
      const body = p.y - r
      return (
        <g key={key} data-item="car" stroke={C.line} strokeWidth={1.4}>
          <path d={`M${r1(p.x - w / 2)} ${r1(body)}v${r1(-w * 0.14)}h${r1(w * 0.2)}l${r1(w * 0.1)} ${r1(-w * 0.13)}h${r1(w * 0.36)}l${r1(w * 0.1)} ${r1(w * 0.13)}h${r1(w * 0.24)}v${r1(w * 0.14)}Z`} fill={C.load} strokeLinejoin="round" />
          {[-0.28, 0.28].map((f) => (
            <circle key={f} cx={r1(p.x + w * f)} cy={r1(p.y - r)} r={r1(r)} fill={C.line} />
          ))}
        </g>
      )
    }
    case 'books': {
      const a = X({ x: it.x1, y: it.y })
      const b = X({ x: it.x2, y: it.y })
      const out: ReactNode[] = []
      for (let x = a.x, n = 0; x + 4 <= b.x; n++) {
        const w = 4 + (n % 3)
        const h = 13 + ((n * 7) % 6)
        out.push(<rect key={n} x={r1(x)} y={r1(a.y - h)} width={w} height={h} fill={n % 2 === 0 ? C.load : C.wood} stroke={C.line} strokeWidth={1} />)
        x += w + 0.5
      }
      return (
        <g key={key} data-item="books">
          {out}
        </g>
      )
    }
    case 'hook': {
      const p = X(it.at)
      const drop = it.drop * k
      const w = Math.max(12, it.w * k)
      const h = Math.max(10, it.h * k)
      return (
        <g key={key} data-item="hook" stroke={C.line}>
          <rect x={r1(p.x - 6)} y={r1(p.y - 3)} width={12} height={7} fill={C.load} strokeWidth={1.2} />
          <line x1={r1(p.x)} y1={r1(p.y + 4)} x2={r1(p.x)} y2={r1(p.y + drop - 6)} strokeWidth={1.4} />
          <path d={`M${r1(p.x)} ${r1(p.y + drop - 6)}q4 3 0 6q-3 -1 -3 -3`} fill="none" strokeWidth={1.6} />
          <line x1={r1(p.x)} y1={r1(p.y + drop)} x2={r1(p.x - w / 2)} y2={r1(p.y + drop + 6)} strokeWidth={1} />
          <line x1={r1(p.x)} y1={r1(p.y + drop)} x2={r1(p.x + w / 2)} y2={r1(p.y + drop + 6)} strokeWidth={1} />
          <rect x={r1(p.x - w / 2)} y={r1(p.y + drop + 6)} width={r1(w)} height={r1(h)} fill={C.load} strokeWidth={1.4} />
        </g>
      )
    }
    case 'pipe': {
      // Rohr im Querschnitt: Ring mit hellem Inneren
      const c = X(it.c)
      const r = Math.max(6, it.r * k)
      return (
        <g key={key} data-item="pipe">
          <circle cx={r1(c.x)} cy={r1(c.y)} r={r1(r)} fill={C.load} stroke={C.line} strokeWidth={1.6} />
          <circle cx={r1(c.x)} cy={r1(c.y)} r={r1(r * 0.72)} fill={C.surface} stroke={C.line} strokeWidth={1.2} />
        </g>
      )
    }
    case 'wind': {
      // drei geschwungene Striche mit Spitze, die auf at zulaufen
      const p = X(it.at)
      const s = it.toward === 'right' ? 1 : -1
      const len = Math.max(30, 1.4 * k)
      const half = (s * len) / 2
      return (
        <g key={key} data-item="wind" stroke={C.soft} strokeWidth={1.6} fill="none" strokeLinecap="round">
          {[-9, 0, 9].map((dy) => {
            const y = p.y + dy
            const x0 = p.x - s * (len + 6)
            const x1 = p.x - s * 6
            return (
              <g key={dy}>
                <path d={`M${r1(x0)} ${r1(y)}q${r1(half / 2)} -4 ${r1(half)} 0t${r1(half)} 0`} />
                <path d={`M${r1(x1 - s * 5)} ${r1(y - 3.5)}L${r1(x1)} ${r1(y)}L${r1(x1 - s * 5)} ${r1(y + 3.5)}`} />
              </g>
            )
          })}
        </g>
      )
    }
  }
}

// Zeichenfolge: Hintergrund, dann das Ding, dann Lager-Teile, dann Lasten
const LAYER: Readonly<Record<ThingItem['kind'], number>> = {
  water: 0,
  ground: 0,
  wall: 0,
  tower: 0,
  pipe: 3,
  wind: 5,
  concrete: 1,
  post: 2,
  lattice: 2,
  fork: 2,
  rope: 2,
  chain: 3,
  strut: 3,
  board: 3,
  door: 3,
  ladder: 3,
  pin: 4,
  rollers: 4,
  hinge: 4,
  books: 5,
  box: 5,
  weight: 5,
  car: 5,
  hook: 5,
  person: 6,
}

export function ThingFigure({ figure, label }: { figure: Figure; label?: string }) {
  const e = thingExtent(figure)
  const spanX = Math.max(0.5, e.x2 - e.x1)
  const spanY = Math.max(0.5, e.y2 - e.y1)
  const k = Math.min(MAX_W / spanX, MAX_H / spanY)
  const W = spanX * k + 2 * PAD
  const H = spanY * k + 2 * PAD
  const X = (p: Pt): V => ({ x: PAD + (p.x - e.x1) * k, y: PAD + (e.y2 - p.y) * k })
  const order = figure.items.map((it, i) => ({ it, i })).sort((a, b) => LAYER[a.it.kind] - LAYER[b.it.kind] || a.i - b.i)
  const mid = X({ x: (e.x1 + e.x2) / 2, y: (e.y1 + e.y2) / 2 })
  // Name einer Stelle schräg oben neben dem Ring, auf der Seite weg von der Mitte des Bilds (nie darunter: Dort liegen oft
  // Boden und Fundament)
  const spotLabels = figure.spots.map((s) => {
    const p = X(s.at)
    const side = p.x - mid.x > 1 ? 1 : -1
    return { p, at: { x: p.x + side * 15, y: p.y - 10 }, name: s.name }
  })
  const texts = [...spotLabels.map((s) => ({ at: s.at, tex: s.name, spot: true })), ...figure.labels.map((l) => ({ at: X(l.at), tex: l.tex, spot: false }))]
  return (
    <figure className="relative mx-auto w-full max-w-[440px]" data-testid="statics" data-thing="" aria-label={label ?? 'Bild des echten Dings'}>
      <svg viewBox={`0 0 ${r1(W)} ${r1(H)}`} className="block h-auto w-full overflow-visible" aria-hidden>
        {order.map(({ it, i }) => item(it, { X, k }, i))}
        {spotLabels.map((s) => (
          <circle key={s.name} data-spot={s.name} cx={r1(s.p.x)} cy={r1(s.p.y)} r={8} fill="none" stroke={C.spot} strokeWidth={2.2} />
        ))}
      </svg>
      {texts.map((t, i) => (
        <span
          key={i}
          className={`pointer-events-none absolute whitespace-nowrap leading-none ${t.spot ? 'text-[0.9rem] font-semibold' : 'text-[0.85rem]'}`}
          style={{ left: `${(t.at.x / W) * 100}%`, top: `${(t.at.y / H) * 100}%`, transform: 'translate(-50%,-50%)', textShadow: HALO, color: t.spot ? C.spot : C.line }}
        >
          <Formula tex={t.tex} />
        </span>
      ))}
    </figure>
  )
}
