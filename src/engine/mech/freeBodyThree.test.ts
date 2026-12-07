import { describe, expect, it } from 'vitest'
import { ERRORS_BY_COURSE } from '../errorCatalog.ts'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import { FREI_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { type Level, blockSeed, formatTaskNumber, parseTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { MECH_ERROR_RULES } from './errorRules.ts'
import type { Joint } from './freeBody.ts'
import { GAP_PX, PARTS_RULES } from './freeBodyParts.ts'
import { SPAN_RULE, THREE_RULES, type ThreeTask, buildThreeTask } from './freeBodyThree.ts'
import { buildFrei, buildMechTask, nextFreiSeed } from './mechEngine.ts'
import type { PLoad, Pt } from './planar.ts'
import { type PlanarFigure, type PlanarLoad, type PlanarReaction, figureScale } from './planarFigure.ts'

// Freischneiden Stufe 5 (M11 Schritt 2c-2a): drei Teile mit zwei Gelenken. Gegenprobe mit eigener Rechnung aus dem Bild der
// getrennten Teile (Lager nach der Tabelle in docs/MECHANIK.md mit der Richtung aus dem Bild der Aufgabe, Gelenkkräfte gleichen
// Namens an zwei Teilen als eine Unbekannte, neun Gleichungen mit eigenem Gauß-Verfahren, Streckenlasten numerisch
// integriert), die Bilder der einzelnen Teile gegen das Bild der getrennten Teile, falsche Bilder nach ihrer Bedeutung, die
// Streckenlast über dem Gelenk, Fehler, Karten, Bausteine, Abwechslung.

const task = (s: number) => buildThreeTask({ level: 5, seed: blockSeed('gelenke', s) })
const SAMPLE: ThreeTask[] = Array.from({ length: 160 }, (_, i) => task(i + 1))
const WITH_SPAN = SAMPLE.filter((t) => t.threeScene.span !== null)

const same = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6
const deg = (x: number, y: number) => ((((Math.atan2(y, x) * 180) / Math.PI) % 360) + 360) % 360
const angleGap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)
const thetaOf = (r: PlanarReaction) => (r.kind === 'x' ? 0 : r.kind === 'y' ? 90 : r.theta)
const id = (t: ThreeTask) => formatTaskNumber(t.ref)
const shifted = (p: Pt, d: number): Pt => ({ x: p.x + d, y: p.y })

// ---------------------------------------------------------------- Lagertabelle (unabhängig von der Engine)

type Expect = { readonly forces: readonly { readonly theta: number; readonly label: string }[]; readonly moment: string | null; readonly oneSided: boolean }

function expected(j: Joint, fig: PlanarFigure): Expect {
  const n = j.name
  const sup = fig.supports.find((s) => same(s.at, j.at))
  if (j.kind === 'fest') return { forces: [{ theta: 0, label: `F_{${n}x}` }, { theta: 90, label: `F_{${n}y}` }], moment: null, oneSided: false }
  if (j.kind === 'einspannung') return { forces: [{ theta: 0, label: `F_{${n}x}` }, { theta: 90, label: `F_{${n}y}` }], moment: `M_${n}`, oneSided: false }
  if (!sup) throw new Error(`kein Lager in ${n}`)
  if (sup.kind === 'pendel' || sup.kind === 'seil' || sup.kind === 'feder') return { forces: [{ theta: deg(sup.anchor.x - j.at.x, sup.anchor.y - j.at.y), label: sup.kind === 'feder' ? 'F_F' : 'S' }], moment: null, oneSided: sup.kind === 'seil' }
  if (sup.kind === 'los') return { forces: [{ theta: sup.normal, label: `F_${n}` }], moment: null, oneSided: false }
  if (sup.kind === 'kontakt') return { forces: [{ theta: sup.normal, label: `F_${n}` }], moment: null, oneSided: true }
  throw new Error(`unbekanntes Lager ${sup.kind}`)
}

// Liegt p auf der Strecke a–b?
function onMember(p: Pt, a: Pt, b: Pt): boolean {
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  const cross = ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / len
  const t = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (len * len)
  return Math.abs(cross) < 1e-6 && t > -1e-6 && t < 1 + 1e-6
}

// Die Teile im Bild der getrennten Teile: zusammenhängende Gruppen von Stäben, von links nach rechts
function partsOfFigure(fig: PlanarFigure): { a: Pt; b: Pt }[][] {
  const groups: { a: Pt; b: Pt }[][] = []
  for (const m of fig.members) {
    const hit = groups.filter((g) => g.some((o) => [o.a, o.b].some((p) => same(p, m.a) || same(p, m.b))))
    if (hit.length === 0) groups.push([m])
    else {
      hit[0].push(m)
      for (const g of hit.slice(1)) {
        hit[0].push(...g)
        groups.splice(groups.indexOf(g), 1)
      }
    }
  }
  const minX = (g: { a: Pt; b: Pt }[]) => Math.min(...g.flatMap((m) => [m.a.x, m.b.x]))
  return groups.sort((p, q) => minX(p) - minX(q))
}

const partIndexAt = (parts: readonly { a: Pt; b: Pt }[][], p: Pt) => parts.findIndex((g) => g.some((m) => onMember(p, m.a, m.b)))

// Verschiebung von Teil k im Bild der getrennten Teile (aus dem Bild gemessen: linkes Ende gegen das Bild der Aufgabe)
function shiftOf(t: ThreeTask, k: number): number {
  const parts = partsOfFigure(t.resultStatics)
  const minX = (pts: readonly Pt[]) => Math.min(...pts.map((p) => p.x))
  return minX(parts[k].flatMap((m) => [m.a, m.b])) - minX(t.threeScene.parts[k].flatMap(([a, b]) => [a, b]))
}

// ---------------------------------------------------------------- Gleichgewicht mit eigener Rechnung

function gauss(A: number[][], b: number[]): { x: number[]; det: number } {
  const n = A.length
  const M = A.map((row, i) => [...row, b[i]])
  let det = 1
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    if (p !== c) [M[c], M[p]] = [M[p], M[c]]
    det *= M[c][c]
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
  return { x, det: Math.abs(det) }
}

// Last der Aufgabe zum Namen einer gezeichneten Last (Beträge stehen nicht im Bild)
const loadNamed = (t: ThreeTask, label: string): PLoad => {
  const l = t.threeScene.loads.find((x) => x.name === label)
  if (!l) throw new Error(`keine Last ${label}`)
  return l
}

// Neun Gleichungen aus dem Bild der getrennten Teile: jede Kraft im Bild ist eine Unbekannte längs ihres Pfeils, Gelenkkräfte
// gleichen Namens an zwei Teilen dieselbe; Lasten mit den Beträgen der Aufgabe, Streckenlasten aus dem Bild numerisch
function solveOwn(t: ThreeTask): { det: number; values: Map<string, number>; oneSided: Set<string>; count: number } {
  const fig = t.resultStatics
  const parts = partsOfFigure(fig)
  expect(parts.length, id(t)).toBe(3)
  // Momente um den Ursprung des Bilds der Aufgabe: jeden Teil an seinen Ort zurückgeschoben (am Gleichgewicht ändert das nichts)
  const d = [0, 1, 2].map((k) => shiftOf(t, k))
  const cols = new Map<string, number[]>()
  for (const r of fig.reactions ?? []) {
    const k = partIndexAt(parts, r.at)
    expect(k, `${id(t)} ${r.label}`).toBeGreaterThanOrEqual(0)
    const c = cols.get(r.label) ?? new Array<number>(9).fill(0)
    if (r.kind === 'm') c[3 * k + 2] += r.cw ? -1 : 1
    else {
      const th = (thetaOf(r) * Math.PI) / 180
      c[3 * k] += Math.cos(th)
      c[3 * k + 1] += Math.sin(th)
      c[3 * k + 2] += (r.at.x - d[k]) * Math.sin(th) - r.at.y * Math.cos(th)
    }
    cols.set(r.label, c)
  }
  const oneSided = new Set<string>()
  for (const j of t.threeScene.joints) {
    const e = expected(j, t.statics)
    if (e.oneSided) for (const f of e.forces) oneSided.add(f.label)
  }
  const rhs = new Array<number>(9).fill(0)
  for (const l of fig.loads) {
    const at = l.kind === 'line' ? { x: (l.x1 + l.x2) / 2, y: l.y } : l.kind === 'rope' ? l.at : l.at
    const k = partIndexAt(parts, at)
    expect(k, `${id(t)} ${l.label}`).toBeGreaterThanOrEqual(0)
    if (l.kind === 'line') {
      const N = 800
      for (let s = 0; s < N; s++) {
        const x = l.x1 + ((s + 0.5) * (l.x2 - l.x1)) / N
        const q = l.q1 + ((l.q2 - l.q1) * (x - l.x1)) / (l.x2 - l.x1)
        const dF = (q * (l.x2 - l.x1)) / N
        rhs[3 * k + 1] += dF
        rhs[3 * k + 2] += (x - d[k]) * dF
      }
    } else if (l.kind === 'moment') {
      const src = loadNamed(t, l.label)
      expect(src.kind).toBe('moment')
      if (src.kind === 'moment') rhs[3 * k + 2] -= (l.ccw ? 1 : -1) * Math.abs(src.m)
    } else if (l.kind === 'force') {
      const src = loadNamed(t, l.label)
      if (src.kind !== 'force') throw new Error('keine Kraft')
      const th = (l.theta * Math.PI) / 180
      const fx = src.magnitude * Math.cos(th)
      const fy = src.magnitude * Math.sin(th)
      rhs[3 * k] -= fx
      rhs[3 * k + 1] -= fy
      rhs[3 * k + 2] -= (l.at.x - d[k]) * fy - l.at.y * fx
    } else throw new Error('Seil über Rolle kommt in Stufe 5 nicht vor')
  }
  const labels = [...cols.keys()]
  const size = Math.max(1, ...t.statics.members.flatMap((m) => [m.a, m.b]).map((p) => Math.hypot(p.x, p.y)))
  const A = Array.from({ length: 9 }, (_, r) => labels.map((lab) => (r % 3 === 2 ? cols.get(lab)![r] / size : cols.get(lab)![r])))
  const b = rhs.map((v, r) => (r % 3 === 2 ? v / size : v))
  const norms = labels.map((_, c) => Math.hypot(...A.map((row) => row[c])))
  if (labels.length !== 9) return { det: 0, values: new Map(), oneSided, count: labels.length }
  const { x, det } = gauss(
    A.map((row) => row.map((v, c) => v / norms[c])),
    b,
  )
  return { det, values: new Map(labels.map((lab, i) => [lab, x[i] / norms[i]])), oneSided, count: labels.length }
}

describe('Freischneiden Stufe 5: Gegenprobe', () => {
  it('statisch bestimmt (neun Unbekannte, nicht beinahe beweglich), ein Seil zieht, eine glatte Fläche drückt', () => {
    for (const t of SAMPLE) {
      const { det, values, oneSided, count } = solveOwn(t)
      expect(count, id(t)).toBe(9)
      // dimensionslos wie in der Engine (Spalten der Länge 1); beweglich hieße 0, gemessen ab etwa 0,0006
      expect(det, id(t)).toBeGreaterThan(0.0003)
      for (const label of oneSided) expect(values.get(label)!, `${id(t)} ${label}`).toBeGreaterThan(0.1)
    }
  })

  it('getrennte Teile: je Lager genau die Kräfte der Tabelle am richtigen Teil; je Gelenk dieselben Namen an zwei Teilen gegengleich, kein Moment', () => {
    for (const t of SAMPLE) {
      const fig = t.resultStatics
      const parts = partsOfFigure(fig)
      const sc = t.threeScene
      sc.joints.forEach((j, i) => {
        const e = expected(j, t.statics)
        const at = shifted(j.at, shiftOf(t, sc.jointPart[i]))
        expect(partIndexAt(parts, at), `${id(t)} ${j.name}`).toBe(sc.jointPart[i])
        const rs = (fig.reactions ?? []).filter((r) => same(r.at, at))
        const forces = rs.filter((r) => r.kind !== 'm')
        expect(forces.length, `${id(t)} ${j.name}`).toBe(e.forces.length)
        for (const f of e.forces) {
          const hit = forces.find((r) => r.label === f.label)
          expect(hit, `${id(t)} ${f.label}`).toBeDefined()
          const g = angleGap(thetaOf(hit!), f.theta)
          if (e.oneSided) expect(g, `${id(t)} ${f.label}`).toBeLessThan(0.01)
          else expect(Math.min(g, 180 - g), `${id(t)} ${f.label}`).toBeLessThan(0.01)
        }
        expect(rs.filter((r) => r.kind === 'm').map((r) => r.label)).toEqual(e.moment ? [e.moment] : [])
      })
      for (const [i, name] of ['G', 'H'].entries()) {
        const hinge = (fig.reactions ?? []).filter((r) => r.label === `F_{${name}x}` || r.label === `F_{${name}y}` || r.label === `M_${name}`)
        expect(hinge.map((r) => r.label).sort(), id(t)).toEqual([`F_{${name}x}`, `F_{${name}x}`, `F_{${name}y}`, `F_{${name}y}`])
        for (const axis of ['x', 'y']) {
          const [p, q] = hinge.filter((r) => r.label === `F_{${name}${axis}}`)
          // an den Teilen i und i + 1, gegengleich, achsparallel
          expect([partIndexAt(parts, p.at), partIndexAt(parts, q.at)].sort(), id(t)).toEqual([i, i + 1])
          expect(angleGap(thetaOf(p), thetaOf(q)), id(t)).toBeCloseTo(180, 6)
          expect(Math.round(thetaOf(p)) % 180 === 0, `${id(t)} ${name}${axis}`).toBe(axis === 'x')
        }
        // am Gelenkpunkt der Aufgabe, je Teil verschoben, und dort endet ein Stab
        for (const r of hinge) {
          const k = partIndexAt(parts, r.at)
          expect(same(r.at, shifted(sc.hinges[i], shiftOf(t, k))), id(t)).toBe(true)
          expect(fig.members.some((m) => same(m.a, r.at) || same(m.b, r.at)), id(t)).toBe(true)
        }
      }
    }
  })

  it('Lasten: jede am richtigen Teil, die Streckenlast über dem Gelenk geteilt, zusammen so groß wie gegeben', () => {
    for (const t of SAMPLE) {
      const fig = t.resultStatics
      const parts = partsOfFigure(fig)
      const sc = t.threeScene
      sc.loads.forEach((l, i) => {
        const drawn = fig.loads.filter((d) => d.label === l.name)
        if (sc.loadPart[i] >= 0) {
          expect(drawn.length, `${id(t)} ${l.name}`).toBe(1)
          const at = drawn[0].kind === 'line' ? { x: (drawn[0].x1 + drawn[0].x2) / 2, y: drawn[0].y } : drawn[0].kind === 'rope' ? drawn[0].at : drawn[0].at
          expect(partIndexAt(parts, at), `${id(t)} ${l.name}`).toBe(sc.loadPart[i])
          return
        }
        // über dem Gelenk: zwei Stücke an den beiden Nachbarn, die im Gelenk aneinanderstoßen
        if (l.kind !== 'line' || sc.span === null) throw new Error('Streckenlast erwartet')
        const pieces = drawn.filter((d): d is Extract<PlanarLoad, { kind: 'line' }> => d.kind === 'line')
        expect(pieces.length, id(t)).toBe(2)
        const ks = pieces.map((p) => partIndexAt(parts, { x: (p.x1 + p.x2) / 2, y: p.y }))
        expect(ks.sort(), id(t)).toEqual([sc.span, sc.span + 1])
        const h = sc.hinges[sc.span]
        const [left, right] = [...pieces].sort((p, q) => p.x1 - q.x1)
        expect(left.x1 - shiftOf(t, sc.span), id(t)).toBeCloseTo(l.x1, 9)
        expect(left.x2 - shiftOf(t, sc.span), id(t)).toBeCloseTo(h.x, 9)
        expect(right.x1 - shiftOf(t, sc.span + 1), id(t)).toBeCloseTo(h.x, 9)
        expect(right.x2 - shiftOf(t, sc.span + 1), id(t)).toBeCloseTo(l.x2, 9)
        for (const p of pieces) expect([p.q1, p.q2], id(t)).toEqual([l.q0, l.q0])
        // links und rechts verschieden lang: Die Ersatzkraft sitzt nie genau im Gelenk
        expect(Math.abs(h.x - l.x1 - (l.x2 - h.x)), id(t)).toBeGreaterThan(0.25)
      })
      // jeder Teil trägt eine Last
      for (const k of [0, 1, 2]) expect(fig.loads.some((l) => partIndexAt(parts, l.kind === 'line' ? { x: (l.x1 + l.x2) / 2, y: l.y } : l.kind === 'rope' ? l.at : l.at) === k), `${id(t)} Teil ${k}`).toBe(true)
    }
  })

  it('ganzes Tragwerk: Lager nach der Tabelle, in den Gelenken keine Kraft, fünf Lagergrößen', () => {
    for (const t of SAMPLE) {
      const step = t.steps.find((s) => s.id === 'ganz')!
      const fig = step.choices.find((c) => c.correct)!.statics as PlanarFigure
      expect(fig.hinges, id(t)).toEqual(t.threeScene.hinges)
      for (const h of t.threeScene.hinges) expect((fig.reactions ?? []).filter((r) => same(r.at, h)), id(t)).toEqual([])
      const labels = (fig.reactions ?? []).map((r) => r.label).sort()
      const want = t.threeScene.joints.flatMap((j) => {
        const e = expected(j, t.statics)
        return [...e.forces.map((f) => f.label), ...(e.moment ? [e.moment] : [])]
      })
      expect(labels, id(t)).toEqual([...want].sort())
      expect(labels.length, id(t)).toBe(5)
      // die Streckenlast über dem Gelenk ist am Ganzen eine Last
      expect(fig.loads.length).toBe(t.statics.loads.length)
      expect(fig.supports).toEqual([])
      // das falsche Bild mit Gelenkkräften ist immer dabei
      expect(step.choices.some((c) => c.errorRuleId === 'tm-frei-innen'), id(t)).toBe(true)
      // kein falsches Bild ist gleichwertig (Bedeutung wie bei den Teilen, kein Gelenk mit freier Richtung)
      const keys = step.choices.map((c) => meaning(t, -1, c.statics as PlanarFigure))
      expect(new Set(keys).size, `${id(t)}: ${keys.join(' / ')}`).toBe(4)
    }
  })
})

// ---------------------------------------------------------------- Bilder der einzelnen Teile

// Was ein Bild eines Teils bedeutet: Lagerkräfte (Wirkungslinie, bei einseitigen Lagern die Richtung), Gelenkkräfte mit
// Richtung (frei ist sie nur zum Teil danach, dort zählt die Wirkungslinie), Momente, Lasten mit Lage, Lager noch da
function meaning(t: ThreeTask, k: number, fig: PlanarFigure, dx = 0): string {
  const oneSided = new Set(t.threeScene.joints.flatMap((j) => (expected(j, t.statics).oneSided ? expected(j, t.statics).forces.map((f) => f.label) : [])))
  const freeHinge = t.threeScene.hingeNames.filter((_, i) => i === k)
  const r = (fig.reactions ?? []).map((x) => {
    if (x.kind === 'm') return `${x.label}@${(x.at.x - dx).toFixed(2)},${x.at.y.toFixed(2)}`
    const th = Math.round(thetaOf(x))
    const hinge = /^F_\{[GH][xy]\}$/.test(x.label)
    const free = hinge ? freeHinge.some((n) => x.label.includes(`{${n}`)) : !oneSided.has(x.label)
    return `${x.label}:${free ? th % 180 : th}@${(x.at.x - dx).toFixed(2)},${x.at.y.toFixed(2)}`
  })
  const l = fig.loads.map((x) => (x.kind === 'line' ? `${x.label}[${(x.x1 - dx).toFixed(2)},${(x.x2 - dx).toFixed(2)}]` : x.kind === 'moment' ? `${x.label}${x.ccw}@${(x.at.x - dx).toFixed(2)}` : `${x.label}@${(x.at.x - dx).toFixed(2)},${x.at.y.toFixed(2)}`))
  return `${[...r].sort().join(' ')}|${[...l].sort().join(' ')}|${fig.supports.length}`
}

// Teil k aus dem Bild der getrennten Teile (zurückgeschoben an seinen Ort)
function cutFromResult(t: ThreeTask, k: number): PlanarFigure {
  const fig = t.resultStatics
  const parts = partsOfFigure(fig)
  const d = shiftOf(t, k)
  const on = (p: Pt) => partIndexAt(parts, p) === k
  const back = (p: Pt) => shifted(p, -d)
  return {
    ...fig,
    members: parts[k].map((m) => ({ a: back(m.a), b: back(m.b) })),
    reactions: (fig.reactions ?? []).filter((r) => on(r.at)).map((r) => ({ ...r, at: back(r.at) })),
    loads: fig.loads
      .filter((l) => on(l.kind === 'line' ? { x: (l.x1 + l.x2) / 2, y: l.y } : l.kind === 'rope' ? l.at : l.at))
      .map((l) => (l.kind === 'line' ? { ...l, x1: l.x1 - d, x2: l.x2 - d } : l.kind === 'rope' ? { ...l, at: back(l.at) } : { ...l, at: back(l.at) })),
    supports: [],
  }
}

describe('Freischneiden Stufe 5: Teil für Teil', () => {
  it('vier Schritte: ganz, links, Mitte, rechts; jedes richtige Bild ist der Teil aus dem Bild der getrennten Teile', () => {
    for (const t of SAMPLE) {
      expect(t.steps.map((s) => s.id), id(t)).toEqual(['ganz', 'teil-0', 'teil-1', 'teil-2'])
      for (const k of [0, 1, 2]) {
        const step = t.steps[k + 1]
        const right = step.choices.find((c) => c.correct)!.statics as PlanarFigure
        expect(meaning(t, k, right), `${id(t)} Teil ${k}`).toBe(meaning(t, k, cutFromResult(t, k)))
        expect(right.compact && right.large, id(t)).toBe(true)
      }
    }
  })

  it('über der Frage das Gelenkstück des Teils davor mit genau seinen Gelenkkräften aus dem Ergebnis', () => {
    for (const t of SAMPLE)
      for (const k of [1, 2]) {
        const step = t.steps[k + 1]
        const shown = step.statics as PlanarFigure
        expect(shown, id(t)).toBeDefined()
        const name = t.threeScene.hingeNames[k - 1]
        const prev = cutFromResult(t, k - 1)
        const want = (prev.reactions ?? []).filter((r) => r.label.includes(`{${name}`)).map((r) => `${r.label}:${Math.round(thetaOf(r))}`)
        expect((shown.reactions ?? []).map((r) => `${r.label}:${Math.round(thetaOf(r))}`).sort(), id(t)).toEqual(want.sort())
        // die Frage nennt dieselben Richtungen
        for (const r of shown.reactions ?? []) {
          const word = { 0: 'nach rechts', 90: 'nach oben', 180: 'nach links', 270: 'nach unten' }[Math.round(thetaOf(r))]
          expect(step.question, id(t)).toContain(`$${r.label}$ ${word}`)
        }
      }
  })

  it('falsche Bilder: nie gleichwertig, jedes zeigt seinen Fehler', () => {
    for (const t of SAMPLE)
      for (const k of [0, 1, 2]) {
        const step = t.steps[k + 1]
        const keys = step.choices.map((c) => meaning(t, k, c.statics as PlanarFigure))
        expect(new Set(keys).size, `${id(t)} Teil ${k}: ${keys.join(' / ')}`).toBe(4)
        const prevName = k > 0 ? t.threeScene.hingeNames[k - 1] : null
        const prevArrows = k > 0 ? (cutFromResult(t, k - 1).reactions ?? []).filter((r) => r.label.includes(`{${prevName}`)) : []
        for (const c of step.choices.filter((x) => !x.correct)) {
          const fig = c.statics as PlanarFigure
          const rs = fig.reactions ?? []
          const msg = `${id(t)} Teil ${k} ${c.errorRuleId}`
          if (c.errorRuleId === 'tm-frei-gleich') {
            // mindestens eine Kraft im Gelenk zum Teil davor zeigt wie dort, statt gegengleich
            expect(prevArrows.some((p) => rs.some((r) => r.label === p.label && Math.round(thetaOf(r)) === Math.round(thetaOf(p)))), msg).toBe(true)
          } else if (c.errorRuleId === 'tm-frei-gelenk-moment') {
            expect(rs.some((r) => r.kind === 'm' && /^M_[GH]$/.test(r.label)), msg).toBe(true)
          } else if (c.errorRuleId === 'tm-frei-ein-teil') {
            const names = t.threeScene.hingeNames.filter((_, i) => i === k - 1 || i === k)
            expect(names.some((n) => !rs.some((r) => r.label.includes(`{${n}`))), msg).toBe(true)
          } else if (c.errorRuleId === SPAN_RULE) {
            const sc = t.threeScene
            expect(sc.span === k || sc.span === k - 1, msg).toBe(true)
            const l = sc.loads[sc.loadPart.indexOf(-1)]
            if (l.kind !== 'line') throw new Error('Streckenlast erwartet')
            const center = (l.x1 + l.x2) / 2
            const fq = fig.loads.find((x) => x.label === 'F_q')
            const pieces = fig.loads.filter((x) => x.kind === 'line' && x.label === l.name)
            const onThis = t.threeScene.parts[k].some(([a, b]) => onMember({ x: center, y: l.y }, a, b))
            // Ersatzkraft der ganzen Streckenlast in ihrer Mitte, falls die auf diesem Teil liegt; sonst fehlt das Stück
            if (onThis) expect(fq?.kind === 'force' && same(fq.at, { x: center, y: l.y }) && fq.theta === 270, msg).toBe(true)
            else expect(fq, msg).toBeUndefined()
            expect(pieces.length, msg).toBe(0)
          } else expect(c.errorRuleId, msg).toMatch(/^tm-frei-/)
        }
      }
  })

  it('jede falsche Antwort nennt einen Fehler mit eigenem Text; die Fehler am Gelenk und der neue Fehler kommen alle vor', () => {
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
    for (const r of [...PARTS_RULES, ...THREE_RULES]) expect(seen.has(r), r).toBe(true)
    const card = MECH_CARD_LIST.find((c) => c.id === 'tm-gelenke-drei')!
    expect([...card.errors].sort()).toEqual([...THREE_RULES].sort())
    for (const r of THREE_RULES) expect(ERRORS_BY_COURSE['tm-frei'].some((e) => e.id === r), r).toBe(true)
    for (const r of own.filter((x) => THREE_RULES.includes(x.id))) expect(r.why.detailed).not.toMatch(/nach (links|rechts|oben|unten)/)
    // mit Streckenlast über dem Gelenk: an beiden Nachbarn ist der Fehler unter den falschen Bildern
    for (const t of WITH_SPAN) for (const k of [t.threeScene.span!, t.threeScene.span! + 1]) expect(t.steps[k + 1].choices.some((c) => c.errorRuleId === SPAN_RULE), `${id(t)} Teil ${k}`).toBe(true)
    // jeder Teil mit einem schon geschnittenen Nachbarn: gleich gerichtete Gelenkkräfte sind unter den falschen Bildern
    for (const t of SAMPLE) for (const k of [1, 2]) expect(t.steps[k + 1].choices.some((c) => c.errorRuleId === 'tm-frei-gleich'), `${id(t)} Teil ${k}`).toBe(true)
    // ohne Streckenlast über dem Gelenk nie
    for (const t of SAMPLE.filter((x) => x.threeScene.span === null)) expect(t.steps.some((s) => s.choices.some((c) => c.errorRuleId === SPAN_RULE)), id(t)).toBe(false)
  })

  it('Lernkarte „Mehrere Gelenke“: Beispiele sind Aufgaben der Stufe 5, alle Karten der Aufgaben gibt es', () => {
    const card = MECH_CARD_LIST.find((c) => c.id === 'tm-gelenke-drei')!
    expect(card.level).toBe(5)
    for (const e of card.examples) {
      if (!('mech' in e)) throw new Error('kein Mechanik-Beispiel')
      // seit Schritt 3c-2b auch eine Aufgabe der Lagerkräfte mit drei Teilen (dreiLetters.test.ts)
      if (e.mech.block !== 'gelenke') continue
      const built = buildMechTask({ level: e.mech.level, seed: blockSeed(e.mech.block, e.mech.seed) }) as ThreeTask
      expect(built.steps.map((s) => s.id)).toContain('teil-1')
    }
    // ein Beispiel mit Streckenlast über dem Gelenk
    expect(card.examples.some((e) => 'mech' in e && (buildMechTask({ level: 5, seed: blockSeed(e.mech.block, e.mech.seed) }) as ThreeTask).threeScene.span !== null)).toBe(true)
    const ids = new Set(MECH_CARD_LIST.map((c) => c.id))
    for (const t of SAMPLE) for (const c of t.cards) expect(ids.has(c), c).toBe(true)
  })
})

describe('Freischneiden Stufe 5: Bilder', () => {
  it('Lücken zwischen den getrennten Teilen sind im Bild breit genug für zwei Gelenkkräfte', () => {
    for (const t of SAMPLE) {
      const fig = t.resultStatics
      const pts: Pt[] = [...fig.members.flatMap((m) => [m.a, m.b])]
      for (const s of fig.release ?? []) if (s.kind === 'pendel' || s.kind === 'seil' || s.kind === 'feder') pts.push(s.anchor)
      const xs = pts.map((p) => p.x)
      const ys = pts.map((p) => p.y)
      const s = figureScale(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), fig.width)
      for (const i of [0, 1]) {
        const d = shiftOf(t, i + 1) - shiftOf(t, i)
        expect(d * s, id(t)).toBeGreaterThanOrEqual(GAP_PX - 1e-6)
      }
      // der Maßstab ist der des Tragwerks allein
      const own = t.statics.members.flatMap((m) => [m.a, m.b])
      for (const sup of t.statics.supports) if (sup.kind === 'pendel' || sup.kind === 'seil' || sup.kind === 'feder') own.push(sup.anchor)
      const s0 = figureScale(Math.max(...own.map((p) => p.x)) - Math.min(...own.map((p) => p.x)), Math.max(...own.map((p) => p.y)) - Math.min(...own.map((p) => p.y)))
      expect(s, id(t)).toBeCloseTo(s0, 6)
    }
  })

  it('Bild der Aufgabe: Namen von links nach rechts, Gelenke G und H am Ende je eines Stabs beider Nachbarn, Lasten weg von den Gelenken', () => {
    for (const t of SAMPLE) {
      const sc = t.threeScene
      const names = [...sc.joints].sort((a, b) => a.at.x - b.at.x || a.at.y - b.at.y).map((j) => j.name)
      expect(names, id(t)).toEqual(['A', 'B', 'C', 'D'].slice(0, names.length))
      expect(sc.hinges[0].x, id(t)).toBeLessThan(sc.hinges[1].x)
      expect(t.statics.hinges, id(t)).toEqual(sc.hinges)
      sc.hinges.forEach((h, i) => {
        expect(t.statics.points.some((p) => p.name === 'GH'[i] && same(p.at, h)), id(t)).toBe(true)
        for (const k of [i, i + 1]) expect(sc.parts[k].some(([a, b]) => same(a, h) || same(b, h)), id(t)).toBe(true)
      })
      sc.loads.forEach((l, i) => {
        if (sc.loadPart[i] < 0) return
        for (const h of sc.hinges) {
          if (l.kind === 'line') {
            if (Math.abs(l.y - h.y) < 1e-9) expect(h.x <= l.x1 - 1 + 1e-9 || h.x >= l.x2 + 1 - 1e-9, id(t)).toBe(true)
          } else if (l.kind !== 'rope') expect(Math.hypot(l.at.x - h.x, l.at.y - h.y), id(t)).toBeGreaterThanOrEqual(1 - 1e-9)
        }
      })
      // höchstens eine Streckenlast, keine Last heißt G oder H, keine Einzellast unter einer Streckenlast
      expect(sc.loads.filter((l) => l.kind === 'line').length, id(t)).toBeLessThanOrEqual(1)
      expect(sc.loads.every((l) => l.name !== 'G' && l.name !== 'H')).toBe(true)
      const line = sc.loads.find((l) => l.kind === 'line')
      if (line && line.kind === 'line')
        for (const l of sc.loads) if (l.kind === 'force' || l.kind === 'moment') expect(Math.abs(l.at.y - line.y) > 1e-9 || l.at.x <= line.x1 - 0.5 + 1e-9 || l.at.x >= line.x2 + 0.5 - 1e-9, id(t)).toBe(true)
    }
  })
})

describe('Freischneiden Stufe 5: Bausteine, Nummern, Abwechslung', () => {
  it('Bausteine: immer Gelenke, dazu die der besonderen Lager; im Katalog genau die Mengen, die vorkommen', () => {
    const seen = new Set<string>()
    const check = (t: ThreeTask) => {
      const kinds = new Set<string>(t.threeScene.joints.map((j) => (j.kind === 'los' && j.tilt > 0 ? 'losschraeg' : j.kind)))
      const want = [
        ...(['einspannung', 'pendel', 'losschraeg'].some((k) => kinds.has(k)) ? ['lagerarten'] : []),
        ...(['seil', 'feder'].some((k) => kinds.has(k)) ? ['seilefedern'] : []),
        ...(kinds.has('kontakt') ? ['kontakt'] : []),
        'gelenke',
      ]
      expect(t.blocks, id(t)).toEqual(want)
      seen.add(t.blocks.join('+'))
    }
    for (const t of SAMPLE) check(t)
    for (let i = 161; i <= 400; i++) check(task(i))
    // Stufe 5 hat dazu „Seile und Berührung“ zusammen, nur bei Walzen und Stehleiter (freeBodyPair.test.ts)
    // „Vom echten Ding zum Modell“ ab Stufe 4 prüft thingParts.test.ts (Schritt 2d-2a)
    expect([...seen].sort()).toEqual([...FREI_PLAYABLE_COMBOS[5]].filter((c) => c !== 'seilefedern+kontakt+gelenke' && c !== 'modell').sort())
  })

  it('jede Gestalt kommt vor, jedes besondere Lager auch, die Streckenlast über dem Gelenk oft', () => {
    expect([...new Set(SAMPLE.map((t) => t.threeScene.plan))].sort()).toEqual(['gerber', 'mast', 'rahmen'])
    const kinds = new Set(SAMPLE.flatMap((t) => t.threeScene.joints.map((j) => (j.kind === 'los' && j.tilt > 0 ? 'losschraeg' : j.kind === 'kontakt' ? `kontakt-${j.surface}` : j.kind))))
    expect([...kinds].sort()).toEqual(['einspannung', 'feder', 'fest', 'kontakt-flat', 'kontakt-slope', 'los', 'losschraeg', 'pendel', 'seil'])
    expect(WITH_SPAN.length / SAMPLE.length).toBeGreaterThan(0.3)
    // über beiden Gelenken
    expect(new Set(WITH_SPAN.map((t) => t.threeScene.span)).size).toBe(2)
  })

  it('Nummer hin und zurück; eine Nummer mit einem anderen Baustein baut eine Aufgabe mit ihm', () => {
    const ref = { level: 5 as Level, seed: blockSeed('gelenke', 4711) }
    expect(formatTaskNumber(ref)).toBe('gelenke.5-4711')
    expect(parseTaskNumber('gelenke.5-4711')).toEqual(ref)
    expect(buildThreeTask(ref).form).toBe(buildThreeTask({ ...ref }).form)
    for (const b of ['lagerarten', 'seilefedern', 'kontakt'] as const) expect(buildThreeTask({ level: 5, seed: blockSeed(b, 3) }).blocks).toContain(b)
    expect(buildMechTask(ref).form.startsWith('tm-frei|5|')).toBe(true)
    // Stufe 4 bleibt bei zwei Teilen
    expect(buildMechTask({ level: 4, seed: blockSeed('gelenke', 4711) }).form.startsWith('tm-frei|4|')).toBe(true)
  })

  it('neue Nummer in Stufe 5: nur Aufgaben, deren Bausteine alle angekreuzt sind', () => {
    for (const chosen of [['gelenke'], ['gelenke', 'kontakt'], ['lagerarten', 'gelenke'], ['lagerarten', 'seilefedern', 'kontakt', 'gelenke']]) {
      const parts = new Set<string>(chosen)
      for (let i = 0; i < 25; i++) {
        const seed = nextFreiSeed(5, parts)
        // seit Schritt 2c-2b auch Walzen und Stehleiter (buildFrei wählt)
        const t = buildFrei({ level: 5, seed })
        for (const b of t.blocks) expect(chosen, formatTaskNumber({ level: 5, seed })).toContain(b)
      }
    }
  })

  // Kennzahlen aus docs/PLAN-M2b.md: unter 200 Aufgaben mindestens 100 Formen, keine öfter als 3 von 100
  it('mindestens 100 Formen unter 200, keine öfter als 3 %', () => {
    const stats = varietyStats(Array.from({ length: 200 }, (_, i) => task(i + 1).form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})
