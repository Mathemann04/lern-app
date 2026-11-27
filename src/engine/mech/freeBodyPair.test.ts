import { describe, expect, it } from 'vitest'
import { ERRORS_BY_COURSE } from '../errorCatalog.ts'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import { FREI_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { type Level, blockSeed, formatTaskNumber, parseTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { MECH_ERROR_RULES } from './errorRules.ts'
import { CARD_LEITER, CARD_WALZEN, PAIR_RULES, PAIR_SHARE, type PairTask, WALZE_RULE, buildPairTask, isPairRef } from './freeBodyPair.ts'
import { GAP_PX } from './freeBodyParts.ts'
import { type ThreeTask, buildThreeTask } from './freeBodyThree.ts'
import { buildFrei, buildMechTask, nextFreiSeed } from './mechEngine.ts'
import type { Pt } from './planar.ts'
import { type PlanarFigure, type PlanarReaction, figureScale, scalePoints } from './planarFigure.ts'

// Freischneiden Stufe 5, Walzen und Stehleiter (M11 Schritt 2c-2b). Gegenprobe mit eigener Rechnung aus dem Bild der getrennten
// Teile: jede Kraft im Bild eine Unbekannte längs ihres Pfeils, gleiche Namen an zwei Teilen dieselbe Unbekannte, sechs
// Gleichungen über die Normalgleichungen gelöst (Rest null heißt: widerspruchsfrei); Lager nach der Tabelle in docs/MECHANIK.md
// mit der Richtung aus dem Bild der Aufgabe (glatte Fläche drückt senkrecht, Seil zieht zur Aufhängung); an jeder Walze alle
// Kräfte durch den Mittelpunkt, zwischen den Walzen auf der Linie durch beide Mittelpunkte; das Seil zwischen den Schenkeln zieht
// beide zueinander; falsche Bilder nach ihrer Bedeutung; Fehler, Karten, Bausteine, Abwechslung.

const task = (s: number) => buildPairTask({ level: 5, seed: blockSeed('gelenke', s) })
const SAMPLE: PairTask[] = Array.from({ length: 140 }, (_, i) => task(i + 1))
const WALZEN = SAMPLE.filter((t) => t.pairScene.plan === 'walzen')
const LEITER = SAMPLE.filter((t) => t.pairScene.plan === 'leiter')

const same = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6
const deg = (x: number, y: number) => ((((Math.atan2(y, x) * 180) / Math.PI) % 360) + 360) % 360
const angleGap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)
const thetaOf = (r: PlanarReaction) => (r.kind === 'x' ? 0 : r.kind === 'y' ? 90 : r.theta)
const id = (t: PairTask) => formatTaskNumber(t.ref)
const unitOf = (theta: number) => ({ x: Math.cos((theta * Math.PI) / 180), y: Math.sin((theta * Math.PI) / 180) })

// Liegt p auf der Strecke a–b?
function onMember(p: Pt, a: Pt, b: Pt): boolean {
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  const cross = ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / len
  const t = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (len * len)
  return Math.abs(cross) < 1e-6 && t > -1e-6 && t < 1 + 1e-6
}

// Teile eines Bilds: Walzen (in oder auf dem Kreis) bzw. die Stäbe, nach links geordnet (die getrennten Teile liegen nebeneinander)
type Body = { readonly disc?: { readonly c: Pt; readonly r: number }; readonly members?: readonly { a: Pt; b: Pt }[] }
function bodiesOf(fig: PlanarFigure): Body[] {
  if ((fig.discs ?? []).length > 0) return [...(fig.discs ?? [])].sort((p, q) => p.c.x - q.c.x).map((d) => ({ disc: d }))
  return [...fig.members].sort((p, q) => Math.min(p.a.x, p.b.x) - Math.min(q.a.x, q.b.x)).map((m) => ({ members: [m] }))
}
const onBody = (b: Body, p: Pt) => (b.disc ? Math.hypot(p.x - b.disc.c.x, p.y - b.disc.c.y) <= b.disc.r + 1e-6 : (b.members ?? []).some((m) => onMember(p, m.a, m.b)))
const bodyAt = (bodies: readonly Body[], p: Pt) => bodies.findIndex((b) => onBody(b, p))

// Verschiebung von Teil 1 im Bild der getrennten Teile, aus dem Bild gemessen (Teil 0 bleibt, wo er ist): obere Walze (gleiche Höhe
// und gleicher Radius wie in der Aufgabe) bzw. rechter Schenkel (gleiche Spitze)
function shiftOf(t: PairTask): number {
  const fig = t.resultStatics
  const sc = t.pairScene
  if (sc.plan === 'walzen') {
    const d1 = sc.discs[1]!
    const hit = (fig.discs ?? []).find((d) => Math.abs(d.c.y - d1.c.y) < 1e-6 && Math.abs(d.r - d1.r) < 1e-9 && Math.abs(d.c.x - d1.c.x) > 1e-6)
    if (!hit) throw new Error(`${id(t)}: obere Walze nicht verschoben`)
    return hit.c.x - d1.c.x
  }
  const top = (m: { a: Pt; b: Pt }) => (m.a.y > m.b.y ? m.a : m.b)
  const right = [...fig.members].sort((p, q) => Math.max(q.a.x, q.b.x) - Math.max(p.a.x, p.b.x))[0]
  const own = sc.segs[1][0]
  return top(right).x - top({ a: own[0], b: own[1] }).x
}

// Teil k der Szene im Bild der getrennten Teile: Teil 0 ist der Körper, der an seinem Platz geblieben ist
function partOrder(t: PairTask, bodies: readonly Body[]): number[] {
  const sc = t.pairScene
  const d = shiftOf(t)
  if (sc.plan === 'leiter') return d > 0 ? [0, 1] : [1, 0]
  const at = (k: number) => bodies.findIndex((b) => b.disc !== undefined && Math.abs(b.disc.c.y - sc.discs[k]!.c.y) < 1e-6 && Math.abs(b.disc.c.x - sc.discs[k]!.c.x - (k === 1 ? d : 0)) < 1e-6)
  return [at(0), at(1)]
}

// ---------------------------------------------------------------- Gleichgewicht mit eigener Rechnung

function gauss(A: number[][], b: number[]): number[] {
  const n = A.length
  const M = A.map((row, i) => [...row, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    ;[M[c], M[p]] = [M[p], M[c]]
    for (let r = c + 1; r < n; r++) {
      const k = M[r][c] / M[c][c]
      for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j]
    }
  }
  const x = new Array<number>(n).fill(0)
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n]
    for (let j = r + 1; j < n; j++) s -= M[r][j] * x[j]
    x[r] = s / M[r][r]
  }
  return x
}

// Sechs Gleichungen (je Teil ΣF_x, ΣF_y, ΣM um den Ursprung) aus dem Bild der getrennten Teile, Teil 1 zurückgeschoben; gelöst über
// die Normalgleichungen; Rest = größte Abweichung einer Gleichung (null: widerspruchsfrei)
function solveOwn(t: PairTask): { values: Map<string, number>; residual: number; count: number; minPivot: number } {
  const fig = t.resultStatics
  const bodies = bodiesOf(fig)
  expect(bodies.length, id(t)).toBe(2)
  const order = partOrder(t, bodies)
  const back = (k: number) => (k === 1 ? shiftOf(t) : 0)
  const partOf = (p: Pt) => order.indexOf(bodyAt(bodies, p))
  const cols = new Map<string, number[]>()
  for (const r of fig.reactions ?? []) {
    const k = partOf(r.at)
    expect(k, `${id(t)} ${r.label}`).toBeGreaterThanOrEqual(0)
    expect(r.kind, id(t)).not.toBe('m')
    const c = cols.get(r.label) ?? new Array<number>(6).fill(0)
    const u = unitOf(thetaOf(r))
    const x = r.at.x - back(k)
    c[3 * k] += u.x
    c[3 * k + 1] += u.y
    c[3 * k + 2] += x * u.y - r.at.y * u.x
    cols.set(r.label, c)
  }
  const rhs = new Array<number>(6).fill(0)
  for (const l of fig.loads) {
    if (l.kind !== 'force') throw new Error('nur Einzelkräfte')
    const k = partOf(l.at)
    expect(k, `${id(t)} ${l.label}`).toBeGreaterThanOrEqual(0)
    const src = t.pairScene.loads.find((x) => x.name === l.label)
    if (!src || src.kind !== 'force') throw new Error(`keine Last ${l.label}`)
    const u = unitOf(l.theta)
    const x = l.at.x - back(k)
    rhs[3 * k] -= src.magnitude * u.x
    rhs[3 * k + 1] -= src.magnitude * u.y
    rhs[3 * k + 2] -= src.magnitude * (x * u.y - l.at.y * u.x)
  }
  const labels = [...cols.keys()]
  const A = Array.from({ length: 6 }, (_, r) => labels.map((lab) => cols.get(lab)![r]))
  const AtA = labels.map((_, i) => labels.map((_, j) => A.reduce((s, row) => s + row[i] * row[j], 0)))
  const Atb = labels.map((_, i) => A.reduce((s, row, r) => s + row[i] * rhs[r], 0))
  const x = gauss(AtA, Atb)
  const residual = Math.max(...A.map((row, r) => Math.abs(row.reduce((s, v, i) => s + v * x[i], 0) - rhs[r])))
  // kleinster Eigenwert von AᵀA über die Determinante grob geschätzt: Spalten normiert, Determinante von AᵀA
  const norms = labels.map((_, i) => Math.sqrt(AtA[i][i]))
  const N = AtA.map((row, i) => row.map((v, j) => v / norms[i] / norms[j]))
  let det = 1
  const M = N.map((row) => [...row])
  for (let c = 0; c < M.length; c++) {
    let p = c
    for (let r = c + 1; r < M.length; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    ;[M[c], M[p]] = [M[p], M[c]]
    det *= M[c][c]
    for (let r = c + 1; r < M.length; r++) {
      const k = M[r][c] / M[c][c]
      for (let j = c; j < M.length; j++) M[r][j] -= k * M[c][j]
    }
  }
  return { values: new Map(labels.map((lab, i) => [lab, x[i]])), residual, count: labels.length, minPivot: Math.abs(det) }
}

describe('Walzen und Stehleiter: Gegenprobe', () => {
  it('beide Arten kommen etwa gleich oft vor', () => {
    expect(WALZEN.length).toBeGreaterThan(40)
    expect(LEITER.length).toBeGreaterThan(40)
  })

  it('Gleichgewicht widerspruchsfrei und eindeutig; jede glatte Fläche und jede Berührung drückt, jedes Seil zieht', () => {
    for (const t of SAMPLE) {
      const { values, residual, count, minPivot } = solveOwn(t)
      expect(count, id(t)).toBe(t.pairScene.plan === 'walzen' ? 4 : 5)
      expect(residual, id(t)).toBeLessThan(1e-4)
      // nicht beinahe beweglich: Spalten deutlich unabhängig
      expect(minPivot, id(t)).toBeGreaterThan(1e-4)
      // alle Kräfte einseitig außer den Gelenkkräften: Pfeile zeigen so, wie sie wirken
      for (const [label, v] of values) if (!/^F_\{G[xy]\}$/.test(label)) expect(v, `${id(t)} ${label}`).toBeGreaterThan(0.1)
    }
  })

  it('an jeder Walze gehen alle Kräfte durch den Mittelpunkt; zwischen den Walzen auf der Linie durch beide Mittelpunkte, gegengleich', () => {
    for (const t of WALZEN) {
      const fig = t.resultStatics
      const bodies = bodiesOf(fig)
      for (const r of fig.reactions ?? []) {
        const b = bodies[bodyAt(bodies, r.at)]
        const u = unitOf(thetaOf(r))
        const d = { x: b.disc!.c.x - r.at.x, y: b.disc!.c.y - r.at.y }
        expect(Math.abs(d.x * u.y - d.y * u.x), `${id(t)} ${r.label}`).toBeLessThan(1e-5)
      }
      for (const l of fig.loads) if (l.kind === 'force') expect(bodies.some((b) => b.disc && same(b.disc.c, l.at)), id(t)).toBe(true)
      // die Berührkraft: an beiden Walzen, auf den eigenen Mittelpunkt zu (Druck), Richtungen entgegengesetzt
      const contact = (fig.reactions ?? []).filter((r) => r.label === 'F_C')
      expect(contact.length, id(t)).toBe(2)
      for (const r of contact) {
        const b = bodies[bodyAt(bodies, r.at)].disc!
        expect(angleGap(thetaOf(r), deg(b.c.x - r.at.x, b.c.y - r.at.y)), id(t)).toBeLessThan(0.01)
        expect(r.kind).toBe('push')
      }
      expect(angleGap(thetaOf(contact[0]), thetaOf(contact[1])), id(t)).toBeCloseTo(180, 6)
      // in der Aufgabe berühren sich die Walzen genau in C
      const [d0, d1] = t.statics.discs!
      expect(Math.hypot(d0.c.x - d1.c.x, d0.c.y - d1.c.y), id(t)).toBeCloseTo(d0.r + d1.r, 5)
      const c = t.statics.points.find((p) => p.name === 'C')!
      expect(Math.hypot(c.at.x - d0.c.x, c.at.y - d0.c.y), id(t)).toBeCloseTo(d0.r, 5)
      expect(Math.hypot(c.at.x - d1.c.x, c.at.y - d1.c.y), id(t)).toBeCloseTo(d1.r, 5)
    }
  })

  it('Lager nach der Tabelle: glatte Fläche senkrecht zur Fläche, Seil zur Aufhängung; am Bild der Aufgabe gemessen', () => {
    for (const t of SAMPLE) {
      const fig = t.resultStatics
      const sc = t.pairScene
      for (const [i, j] of sc.joints.entries()) {
        const sup = t.statics.supports.find((s) => same(s.at, j.at))
        expect(sup, `${id(t)} ${j.name}`).toBeDefined()
        const want = sup!.kind === 'kontakt' ? sup!.normal : sup!.kind === 'seil' ? deg(sup!.anchor.x - j.at.x, sup!.anchor.y - j.at.y) : NaN
        const at = { x: j.at.x + (sc.jointPart[i] === 1 ? shiftOf(t) : 0), y: j.at.y }
        // ohne die Kräfte der Verbindungen zwischen den Teilen (Berührung der Walzen, Seil und Gelenk der Leiter)
        const inner = (l: string) => l === 'F_C' || (sc.plan === 'leiter' && (l === 'S' || l.startsWith('F_{G')))
        const rs = (fig.reactions ?? []).filter((r) => same(r.at, at) && !inner(r.label))
        expect(rs.length, `${id(t)} ${j.name}`).toBe(1)
        expect(angleGap(thetaOf(rs[0]), want), `${id(t)} ${j.name}`).toBeLessThan(0.01)
        // die glatte Fläche steht senkrecht zur Kraft, und der Berührpunkt liegt auf ihr
        if (sup!.kind === 'kontakt' && sup!.face) {
          const { a, b } = sup!.face
          expect(onMember(j.at, a, b), `${id(t)} ${j.name}`).toBe(true)
          const u = unitOf(sup!.normal)
          expect(Math.abs((b.x - a.x) * u.x + (b.y - a.y) * u.y), `${id(t)} ${j.name}`).toBeLessThan(1e-5)
          // die schräge Fläche hat gegen die Waagrechte den Winkel, der im Bild steht
          const ang = deg(b.x - a.x, b.y - a.y) % 180
          if (sup!.tilt) expect(Math.min(ang, 180 - ang), id(t)).toBeCloseTo(sup!.tilt.deg, 4)
          else expect(Math.min(ang, 180 - ang) < 1e-6 || Math.abs(ang - 90) < 1e-6, id(t)).toBe(true)
        }
      }
    }
  })

  it('Stehleiter: Seil zieht beide Schenkel zueinander, Gelenkkräfte gegengleich, Füße auf glattem Boden senkrecht', () => {
    for (const t of LEITER) {
      const fig = t.resultStatics
      const sc = t.pairScene
      const rope = (fig.reactions ?? []).filter((r) => r.label === 'S')
      expect(rope.length, id(t)).toBe(2)
      const [left, right] = [...rope].sort((p, q) => p.at.x - q.at.x)
      // am linken Schenkel nach rechts zum rechten hin, am rechten zurück; beide ziehen (Pfeil vom Punkt weg)
      expect(angleGap(thetaOf(left), deg(right.at.x - left.at.x, right.at.y - left.at.y)), id(t)).toBeLessThan(0.01)
      expect(angleGap(thetaOf(right), deg(left.at.x - right.at.x, left.at.y - right.at.y)), id(t)).toBeLessThan(0.01)
      for (const r of rope) expect(r.kind).toBe('pull')
      // das Seil der Aufgabe verbindet genau diese Punkte (rechter Schenkel um gap verschoben)
      const tie = t.statics.ties![0]
      expect(same(tie.a, left.at) || same(tie.b, left.at), id(t)).toBe(true)
      expect([tie.a, tie.b].some((p) => same({ x: p.x + shiftOf(t), y: p.y }, right.at)), id(t)).toBe(true)
      for (const axis of ['x', 'y']) {
        const [p, q] = (fig.reactions ?? []).filter((r) => r.label === `F_{G${axis}}`)
        expect(angleGap(thetaOf(p), thetaOf(q)), id(t)).toBeCloseTo(180, 6)
        expect(Math.round(thetaOf(p)) % 180 === 0, id(t)).toBe(axis === 'x')
      }
      // Füße: Namen von links nach rechts, auf dem Boden
      const feet = [...sc.joints].sort((a, b) => a.at.x - b.at.x)
      expect(feet.map((j) => j.name), id(t)).toEqual(['A', 'B'])
      for (const j of feet) expect(j.at.y).toBe(0)
      // glatter waagrechter Boden: im Bild der Aufgabe drückt er senkrecht nach oben
      for (const s of t.statics.supports) expect(s.kind === 'kontakt' && s.normal === 90 && !s.face, id(t)).toBe(true)
      // alle Lasten senkrecht: Am Ganzen ist ΣF_x von selbst erfüllt (der glatte Boden hält waagrecht nichts)
      for (const l of sc.loads) if (l.kind === 'force') expect(Math.abs(unitOf(l.dir.theta).x), id(t)).toBeLessThan(1e-9)
    }
  })
})

// ---------------------------------------------------------------- Schritte und falsche Bilder

// Bedeutung eines Bilds: Kräfte mit Name, Richtung und Ort (die Gelenkkräfte am ersten Teil nur mit Wirkungslinie: ihre Richtung
// darf man dort frei wählen), Momente, Lasten, Lager noch da
function meaning(fig: PlanarFigure, freeHinge: boolean, dx = 0): string {
  const r = (fig.reactions ?? []).map((x) => {
    if (x.kind === 'm') return `${x.label}@${(x.at.x - dx).toFixed(2)},${x.at.y.toFixed(2)}`
    const th = Math.round(thetaOf(x))
    const free = freeHinge && /^F_\{G[xy]\}$/.test(x.label)
    return `${x.label}:${free ? th % 180 : th}:${x.kind === 'push' ? 'd' : 'z'}@${(x.at.x - dx).toFixed(2)},${x.at.y.toFixed(2)}`
  })
  const l = fig.loads.map((x) => (x.kind === 'force' ? `${x.label}@${(x.at.x - dx).toFixed(2)},${x.at.y.toFixed(2)}` : x.label))
  return `${[...r].sort().join(' ')}|${[...l].sort().join(' ')}|${fig.supports.length}`
}

// Teil k aus dem Bild der getrennten Teile, an seinen Ort zurückgeschoben (ohne Achsen- und Stilunterschiede: x/y/pull gleich)
function cutFromResult(t: PairTask, k: number): PlanarFigure {
  const fig = t.resultStatics
  const bodies = bodiesOf(fig)
  const order = partOrder(t, bodies)
  const d = k === 1 ? shiftOf(t) : 0
  const on = (p: Pt) => bodyAt(bodies, p) === order[k]
  const back = (p: Pt) => ({ x: p.x - d, y: p.y })
  return {
    ...fig,
    reactions: (fig.reactions ?? []).filter((r) => on(r.at)).map((r) => ({ ...r, at: back(r.at) })),
    loads: fig.loads.filter((l) => l.kind === 'force' && on(l.at)).map((l) => (l.kind === 'force' ? { ...l, at: back(l.at) } : l)),
    supports: [],
  }
}

// Namen der Kräfte zwischen den Teilen: Berührung der Walzen; Seil und Gelenk der Leiter (ein Seil zur Decke an der oberen Walze
// ist ein Lager)
const innerLabels = (t: PairTask) => new Set(t.pairScene.plan === 'walzen' ? ['F_C'] : ['S', 'F_{Gx}', 'F_{Gy}'])

// Zeigt das falsche Bild den genannten Fehler, verglichen mit den richtigen Kräften right (aus dem Bild der getrennten Teile)?
function showsError(t: PairTask, fig: PlanarFigure, right: readonly PlanarReaction[], rule: string, rightLoads: number): boolean {
  const rs = fig.reactions ?? []
  const pointAt = (p: Pt) => fig.points.find((q) => same(q.at, p))?.name ?? '?'
  const pairs = rs.flatMap((r) => right.filter((w) => w.label === r.label && same(w.at, r.at)).map((w) => ({ r, w, gap: angleGap(thetaOf(r), thetaOf(w)) })))
  switch (rule) {
    // eine Kraft zeigt genau andersherum: die Fläche bzw. der andere Teil zieht (Kraft, die das Teil selbst ausübt), das Seil drückt
    case 'tm-frei-eigene':
      return pairs.some((p) => p.w.label !== 'S' && p.gap > 179.9)
    case 'tm-frei-seil-druck':
      return pairs.some((p) => p.w.label === 'S' && p.gap > 179.9)
    // eine einwertige Kraft auf einer anderen Wirkungslinie
    case 'tm-frei-richtung':
      return pairs.some((p) => Math.min(p.gap, 180 - p.gap) > 1)
    // am Fuß der Leiter senkrecht zum Schenkel statt zum Boden
    case 'tm-frei-ecke':
      return rs.some((r) => {
        const leg = fig.members.find((m) => same(m.a, r.at) || same(m.b, r.at)) ?? t.statics.members.find((m) => same(m.a, r.at) || same(m.b, r.at))
        if (!leg || r.kind === 'm') return false
        const g = angleGap(thetaOf(r), deg(leg.b.x - leg.a.x, leg.b.y - leg.a.y))
        return Math.abs(g - 90) < 0.01 && r.label.startsWith('F_')
      })
    // statt einer Kraft zwei Anteile
    case 'tm-frei-zwei':
      return right.some((w) => ['x', 'y'].every((axis) => rs.some((r) => r.label === `F_{${pointAt(w.at)}${axis}}` && same(r.at, w.at))))
    case 'tm-frei-vergessen':
      return fig.loads.length < rightLoads
    case 'tm-frei-lager-bleibt':
      return fig.supports.length > 0
    default:
      return false
  }
}

// Pull und x/y sind dasselbe für die Bedeutung (Pfeil vom Punkt weg in Achsrichtung)
const norm = (fig: PlanarFigure): PlanarFigure => ({ ...fig, reactions: (fig.reactions ?? []).map((r) => (r.kind === 'x' || r.kind === 'y' ? { ...r, kind: 'pull' as const, theta: thetaOf(r) } : r)) })

describe('Walzen und Stehleiter: Schritte', () => {
  it('drei Schritte; jedes richtige Bild eines Teils ist der Teil aus dem Bild der getrennten Teile', () => {
    for (const t of SAMPLE) {
      expect(t.steps.map((s) => s.id), id(t)).toEqual(['ganz', 'teil-0', 'teil-1'])
      for (const k of [0, 1]) {
        const right = t.steps[k + 1].choices.find((c) => c.correct)!.statics as PlanarFigure
        expect(meaning(norm(right), k === 0), `${id(t)} Teil ${k}`).toBe(meaning(norm(cutFromResult(t, k)), k === 0))
        expect(right.compact && right.large, id(t)).toBe(true)
      }
    }
  })

  it('ganzes System: nur die Kräfte der Umgebung, Berührung, Seil und Gelenk innen; der Fehler „innere Kräfte“ ist immer dabei', () => {
    for (const t of SAMPLE) {
      const step = t.steps[0]
      const fig = step.choices.find((c) => c.correct)!.statics as PlanarFigure
      const labels = (fig.reactions ?? []).map((r) => r.label).sort()
      // Tabelle (docs/MECHANIK.md): glatte Berührung F mit dem Namen des Punkts, Seil S
      expect(labels, id(t)).toEqual(t.pairScene.joints.map((j) => (j.kind === 'seil' ? 'S' : `F_${j.name}`)).sort())
      expect(fig.supports).toEqual([])
      expect(fig.loads.length).toBe(t.statics.loads.length)
      // Gelenk und Seil bleiben im Bild des Ganzen
      expect(fig.hinges ?? [], id(t)).toEqual(t.statics.hinges ?? [])
      expect(fig.ties ?? [], id(t)).toEqual(t.statics.ties ?? [])
      expect(step.choices.some((c) => c.errorRuleId === 'tm-frei-innen'), id(t)).toBe(true)
      const keys = step.choices.map((c) => meaning(norm(c.statics as PlanarFigure), false))
      expect(new Set(keys).size, `${id(t)}: ${keys.join(' / ')}`).toBe(4)
    }
  })

  it('über der Frage nach dem zweiten Teil das Freikörperbild des ersten; die Frage nennt seine Kräfte an den Verbindungen', () => {
    for (const t of SAMPLE) {
      const step = t.steps[2]
      const shown = step.statics as PlanarFigure
      expect(meaning(norm(shown), false), id(t)).toBe(meaning(norm(cutFromResult(t, 0)), false))
      const links = (shown.reactions ?? []).filter((r) => r.label === 'F_C' || r.label === 'S' || r.label.startsWith('F_{G'))
      expect(links.length, id(t)).toBe(t.pairScene.plan === 'walzen' ? 1 : 3)
      for (const r of links) expect(step.question, id(t)).toContain(`$${r.label}$`)
    }
  })

  it('falsche Bilder: nie gleichwertig, jedes zeigt seinen Fehler', () => {
    for (const t of SAMPLE)
      for (const k of [0, 1]) {
        const step = t.steps[k + 1]
        const keys = step.choices.map((c) => meaning(norm(c.statics as PlanarFigure), k === 0))
        expect(new Set(keys).size, `${id(t)} Teil ${k}: ${keys.join(' / ')}`).toBe(4)
        const other = cutFromResult(t, 1 - k).reactions ?? []
        const right = cutFromResult(t, k).reactions ?? []
        for (const c of step.choices.filter((x) => !x.correct)) {
          const rs = (c.statics as PlanarFigure).reactions ?? []
          const msg = `${id(t)} Teil ${k} ${c.errorRuleId}`
          const linkLabels = (r: PlanarReaction) => r.label === 'F_C' || r.label === 'S' || r.label.startsWith('F_{G')
          if (c.errorRuleId === WALZE_RULE) {
            // die Berührkraft der Walzen senkrecht oder waagrecht statt auf der Linie durch die Mittelpunkte
            const f = rs.find((r) => r.label === 'F_C')!
            const want = right.find((r) => r.label === 'F_C')!
            expect(Math.round(thetaOf(f)) % 90, msg).toBe(0)
            expect(angleGap(thetaOf(f), thetaOf(want)), msg).toBeGreaterThan(5)
          } else if (c.errorRuleId === 'tm-frei-gleich') {
            // am zweiten Teil: eine Kraft einer Verbindung zeigt wie am ersten Teil
            expect(k, msg).toBe(1)
            expect(other.filter(linkLabels).some((p) => rs.some((r) => r.label === p.label && Math.round(thetaOf(r)) === Math.round(thetaOf(p)))), msg).toBe(true)
          } else if (c.errorRuleId === 'tm-frei-ein-teil') {
            const names = [...new Set(right.filter(linkLabels).map((r) => r.label))]
            expect(names.some((n) => !rs.some((r) => r.label === n)), msg).toBe(true)
          } else if (c.errorRuleId === 'tm-frei-gelenk-moment') {
            expect(rs.some((r) => r.kind === 'm' && r.label === 'M_G'), msg).toBe(true)
          } else expect(showsError(t, c.statics as PlanarFigure, right, c.errorRuleId!, cutFromResult(t, k).loads.length), msg).toBe(true)
        }
      }
  })

  it('falsche Bilder des Ganzen: nie gleichwertig, jedes zeigt seinen Fehler (innere Kräfte, Lager, Lasten)', () => {
    for (const t of SAMPLE) {
      const step = t.steps[0]
      const inner = innerLabels(t)
      const right = [0, 1].flatMap((k) => cutFromResult(t, k).reactions ?? []).filter((r) => !inner.has(r.label))
      for (const c of step.choices.filter((x) => !x.correct)) {
        const fig = c.statics as PlanarFigure
        const msg = `${id(t)} ganz ${c.errorRuleId}`
        if (c.errorRuleId === 'tm-frei-innen') expect((fig.reactions ?? []).some((r) => inner.has(r.label)), msg).toBe(true)
        else expect(showsError(t, fig, right, c.errorRuleId!, t.statics.loads.length), msg).toBe(true)
      }
    }
  })

  it('Texte: keine Lücken, Formeln geschlossen, Artikel passend (der linke Schenkel, die untere Walze)', () => {
    for (const t of SAMPLE) {
      const texts = [t.instruction, t.note ?? '', t.resultText ?? '', ...t.steps.flatMap((s) => [s.title, s.question, s.hint, s.explanation.detailed, s.explanation.short, ...s.choices.map((c) => c.content)])]
      for (const text of texts) {
        expect(text, id(t)).not.toMatch(/undefined|NaN|\$\$|\{\}/)
        expect((text.match(/\$/g) ?? []).length % 2, `${id(t)}: ${text}`).toBe(0)
        expect(text, id(t)).not.toMatch(/\b(Der|Den|Dem) (linker|rechter)\b|\bDie (unterer|oberer)\b|\bDer (untere|obere) Walze\b/)
      }
    }
  })

  it('jede falsche Antwort nennt einen Fehler mit eigenem Text; der neue Fehler kommt vor und steht auf der Karte „Walzen“', () => {
    const own = MECH_ERROR_RULES.filter((r) => r.id.startsWith('tm-frei-'))
    const seen = new Set<string>()
    for (const t of SAMPLE)
      for (const st of t.steps)
        for (const c of st.choices.filter((x) => !x.correct)) {
          const rule = own.find((r) => r.id === c.errorRuleId)
          expect(rule, `${id(t)} ${c.errorRuleId}`).toBeDefined()
          expect(c.whyWrong).toEqual(rule!.why)
          seen.add(c.errorRuleId!)
        }
    for (const r of [...PAIR_RULES, 'tm-frei-innen', 'tm-frei-gleich', 'tm-frei-ein-teil', 'tm-frei-gelenk-moment', 'tm-frei-seil-druck', 'tm-frei-eigene']) expect(seen.has(r), r).toBe(true)
    // an der unteren Walze und an der oberen ist der neue Fehler immer dabei, am zweiten Teil „gleich gerichtet“
    for (const t of WALZEN) for (const k of [1, 2]) expect(t.steps[k].choices.some((c) => c.errorRuleId === WALZE_RULE), id(t)).toBe(true)
    for (const t of SAMPLE) expect(t.steps[2].choices.some((c) => c.errorRuleId === 'tm-frei-gleich'), id(t)).toBe(true)
    // nie bei der Stehleiter
    for (const t of LEITER) expect(t.steps.some((s) => s.choices.some((c) => c.errorRuleId === WALZE_RULE)), id(t)).toBe(false)
    const card = MECH_CARD_LIST.find((c) => c.id === CARD_WALZEN)!
    expect([...card.errors].sort()).toEqual([...PAIR_RULES].sort())
    for (const r of PAIR_RULES) expect(ERRORS_BY_COURSE['tm-frei'].some((e) => e.id === r), r).toBe(true)
    // die Texte der Fehler an Verbindungen passen zu Gelenk, Seil und Berührung
    for (const r of ['tm-frei-innen', 'tm-frei-gleich', 'tm-frei-ein-teil']) {
      const text = own.find((x) => x.id === r)!.why.detailed
      for (const word of ['Gelenk', 'Seil', 'Berührstelle']) expect(text, `${r} ${word}`).toContain(word)
    }
  })

  it('Lernkarten: Beispiele sind Walzen bzw. Stehleitern der Stufe 5, alle Karten der Aufgaben gibt es', () => {
    for (const [cardId, plan] of [
      [CARD_WALZEN, 'walzen'],
      [CARD_LEITER, 'leiter'],
    ] as const) {
      const card = MECH_CARD_LIST.find((c) => c.id === cardId)!
      expect(card.level).toBe(5)
      for (const e of card.examples) {
        if (!('mech' in e)) throw new Error('kein Mechanik-Beispiel')
        const built = buildMechTask({ level: e.mech.level, seed: blockSeed(e.mech.block, e.mech.seed) }) as PairTask
        expect(built.pairScene?.plan, `${cardId} ${e.mech.seed}`).toBe(plan)
      }
    }
    const ids = new Set(MECH_CARD_LIST.map((c) => c.id))
    for (const t of SAMPLE) for (const c of t.cards) expect(ids.has(c), c).toBe(true)
  })
})

// ---------------------------------------------------------------- Bilder

describe('Walzen und Stehleiter: Bilder', () => {
  it('Lücke zwischen den getrennten Teilen breit genug (Walzen 120, Stehleiter 90 Bildpunkte); Maßstab wie beim Ganzen', () => {
    for (const t of SAMPLE) {
      const fig = t.resultStatics
      const pts = scalePoints(fig)
      const s = figureScale(Math.max(1, Math.max(...pts.map((p) => p.x)) - Math.min(...pts.map((p) => p.x))), Math.max(...pts.map((p) => p.y)) - Math.min(...pts.map((p) => p.y)), fig.width)
      expect(Math.abs(shiftOf(t)), id(t)).toBeCloseTo(t.pairScene.gap, 9)
      expect(Math.abs(shiftOf(t)) * s, id(t)).toBeGreaterThanOrEqual((t.pairScene.plan === 'walzen' ? GAP_PX + 30 : GAP_PX) - 1e-6)
      // im Bild trennen sich die Teile wirklich: Walzen überlappen nicht, die Schenkel berühren sich nicht mehr
      const bodies = bodiesOf(fig)
      if (t.pairScene.plan === 'walzen') {
        const [a, b] = bodies.map((x) => x.disc!)
        expect(Math.hypot(a.c.x - b.c.x, a.c.y - b.c.y) - a.r - b.r, id(t)).toBeGreaterThan(0.1)
      } else {
        const tops = bodies.map((x) => x.members![0]).map((m) => (m.a.y > m.b.y ? m.a : m.b))
        expect(Math.abs(tops[0].x - tops[1].x), id(t)).toBeGreaterThan(0.1)
      }
    }
  })

  it('Walzen: die obere schwebt über dem Boden, keine Fläche schneidet eine Walze, die Punkte A, B, C, D liegen auf den Walzen', () => {
    for (const t of WALZEN) {
      const [d0, d1] = t.statics.discs!
      expect(d1.c.y - d1.r, id(t)).toBeGreaterThan(0.2)
      const segDist = (p: Pt, a: Pt, b: Pt) => {
        const L2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
        const k = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L2))
        return Math.hypot(p.x - (a.x + k * (b.x - a.x)), p.y - (a.y + k * (b.y - a.y)))
      }
      // die eigene Walze berührt ihre Fläche, die andere bleibt mindestens 10 cm weg (sonst gäbe es eine Berührung mehr)
      const touches = (d: { c: Pt; r: number }, p: Pt) => Math.abs(Math.hypot(p.x - d.c.x, p.y - d.c.y) - d.r) < 1e-6
      for (const s of t.statics.supports) {
        if (s.kind === 'kontakt' && s.face) {
          for (const d of [d0, d1]) {
            const dist = segDist(d.c, s.face.a, s.face.b)
            if (touches(d, s.at)) expect(dist, id(t)).toBeCloseTo(d.r, 5)
            else expect(dist, id(t)).toBeGreaterThanOrEqual(d.r + 0.1)
          }
        }
        // das Seil an der oberen Walze läuft an der unteren vorbei
        if (s.kind === 'seil') for (const d of [d0, d1].filter((x) => !same(x.c, s.at))) expect(segDist(d.c, s.at, s.anchor), id(t)).toBeGreaterThanOrEqual(d.r + 0.1)
      }
      for (const p of t.statics.points) {
        const onDisc = [d0, d1].some((d) => Math.abs(Math.hypot(p.at.x - d.c.x, p.at.y - d.c.y) - d.r) < 1e-6 || same(p.at, d.c))
        expect(onDisc, `${id(t)} ${p.name}`).toBe(true)
      }
      expect(t.statics.points.map((p) => p.name).sort()).toEqual(['A', 'B', 'C', 'D'])
    }
  })

  it('Stehleiter: Gelenk G oben am Ende beider Schenkel, Seil C–D zwischen den Schenkeln unter dem Gelenk, Lasten weg von Füßen, Seil und Gelenk', () => {
    for (const t of LEITER) {
      const [g] = t.statics.hinges!
      const ms = t.statics.members
      expect(ms.length).toBe(2)
      for (const m of ms) expect(same(m.a, g) || same(m.b, g), id(t)).toBe(true)
      const tie = t.statics.ties![0]
      expect(ms.some((m) => onMember(tie.a, m.a, m.b)) && ms.some((m) => onMember(tie.b, m.a, m.b)), id(t)).toBe(true)
      expect(tie.a.y, id(t)).toBeLessThan(g.y)
      for (const l of t.pairScene.loads) {
        if (l.kind !== 'force') continue
        for (const p of [g, tie.a, tie.b, ...t.pairScene.joints.map((j) => j.at)]) expect(Math.abs(l.at.y - p.y), id(t)).toBeGreaterThanOrEqual(0.5 - 1e-9)
      }
      expect(t.statics.points.map((p) => p.name).sort()).toEqual(['A', 'B', 'C', 'D', 'G'])
    }
  })
})

// ---------------------------------------------------------------- Bausteine, Nummern, Abwechslung

describe('Walzen und Stehleiter: Bausteine, Nummern, Abwechslung', () => {
  it('Bausteine: Walzen „Glatte Berührung“ (mit Seil auch „Seile“), Stehleiter beide, immer „Gelenke und mehrere Teile“; Stufe 5 hat genau diese Mengen dazu', () => {
    const seen = new Set<string>()
    for (const t of SAMPLE) {
      const rope = t.pairScene.plan === 'leiter' || t.pairScene.joints.some((j) => j.kind === 'seil')
      expect(t.blocks, id(t)).toEqual([...(rope ? ['seilefedern'] : []), 'kontakt', 'gelenke'])
      seen.add(t.blocks.join('+'))
    }
    expect([...seen].sort()).toEqual(['kontakt+gelenke', 'seilefedern+kontakt+gelenke'])
    for (const c of seen) expect(FREI_PLAYABLE_COMBOS[5], c).toContain(c)
  })

  it('Anteil in Stufe 5 etwa PAIR_SHARE; mit dem Baustein „Lager“ nie; Nummer hin und zurück', () => {
    const refs = Array.from({ length: 600 }, (_, i) => ({ level: 5 as Level, seed: blockSeed('gelenke', i + 1) }))
    const share = refs.filter(isPairRef).length / refs.length
    expect(Math.abs(share - PAIR_SHARE)).toBeLessThan(0.06)
    for (let s = 1; s <= 50; s++) expect(isPairRef({ level: 5, seed: blockSeed('lagerarten', s) })).toBe(false)
    expect(isPairRef({ level: 4, seed: blockSeed('gelenke', 5) })).toBe(false)
    const ref = { level: 5 as Level, seed: blockSeed('gelenke', 13) }
    expect(parseTaskNumber(formatTaskNumber(ref))).toEqual(ref)
    expect(isPairRef(ref)).toBe(true)
    expect((buildMechTask(ref) as PairTask).pairScene.plan).toBe('leiter')
    expect(buildFrei(ref).form).toBe(task(13).form)
    // die übrigen Nummern behalten ihre Aufgabe mit drei Teilen
    for (const s of [1, 2, 3, 4]) expect((buildFrei({ level: 5, seed: blockSeed('gelenke', s) }) as ThreeTask).form).toBe(buildThreeTask({ level: 5, seed: blockSeed('gelenke', s) }).form)
    // Nummer mit einem Baustein der Anschlüsse: eine Aufgabe mit ihm
    for (const b of ['seilefedern', 'kontakt'] as const) for (let s = 1; s <= 8; s++) expect(buildFrei({ level: 5, seed: blockSeed(b, s) }).blocks).toContain(b)
  })

  it('neue Nummer in Stufe 5: nur Aufgaben, deren Bausteine alle angekreuzt sind; Walzen auch mit Berührung allein', () => {
    let pairs = 0
    for (const chosen of [['gelenke', 'kontakt'], ['seilefedern', 'kontakt', 'gelenke'], ['lagerarten', 'seilefedern', 'kontakt', 'gelenke']]) {
      const parts = new Set<string>(chosen)
      for (let i = 0; i < 40; i++) {
        const seed = nextFreiSeed(5, parts)
        const t = buildFrei({ level: 5, seed })
        if ('pairScene' in t) pairs++
        for (const b of t.blocks) expect(chosen, formatTaskNumber({ level: 5, seed })).toContain(b)
      }
    }
    expect(pairs).toBeGreaterThan(10)
  })

  // Kennzahlen aus docs/PLAN-M2b.md: unter 200 Aufgaben mindestens 100 Formen, keine öfter als 3 von 100; für Walzen und Leiter
  // allein und für die ganze Stufe 5
  it('mindestens 100 Formen unter 200, keine öfter als 3 % (Walzen und Leiter allein und Stufe 5 zusammen)', () => {
    const own = varietyStats(Array.from({ length: 200 }, (_, i) => task(i + 1).form))
    expect(own.distinct).toBeGreaterThanOrEqual(100)
    expect(own.maxShare).toBeLessThanOrEqual(0.03)
    const all = varietyStats(Array.from({ length: 200 }, (_, i) => buildFrei({ level: 5, seed: blockSeed('gelenke', i + 1) }).form))
    expect(all.distinct).toBeGreaterThanOrEqual(100)
    expect(all.maxShare).toBeLessThanOrEqual(0.03)
  })
})
