import { describe, expect, it } from 'vitest'
import { ERRORS_BY_COURSE } from '../errorCatalog.ts'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import { BLOCK_CODES, FREI_BLOCKS, FREI_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { type Level, blockSeed, formatTaskNumber, parseTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { MECH_ERROR_RULES } from './errorRules.ts'
import type { Joint } from './freeBody.ts'
import { GAP_PX, PARTS_RULES, type PartsTask, buildPartsTask } from './freeBodyParts.ts'
import { buildMechTask, nextFreiSeed } from './mechEngine.ts'
import type { Pt } from './planar.ts'
import { type PlanarFigure, type PlanarReaction, figureScale } from './planarFigure.ts'

// Freischneiden Stufe 4 (M11 Schritt 2c-1): zwei Teile mit Gelenk. Gegenprobe mit eigener Rechnung aus den Bildern (Lager
// nach der Tabelle in docs/MECHANIK.md mit der Richtung aus dem Bild der Aufgabe, Gelenkkräfte aus dem Bild der getrennten
// Teile, sechs Gleichungen mit eigenem Gauß-Verfahren), richtige und falsche Bilder nach ihrer Bedeutung verglichen, Fehler,
// Karten, Bausteine, Abwechslung.

const task = (s: number) => buildPartsTask({ level: 4, seed: blockSeed('gelenke', s) })
const SAMPLE: PartsTask[] = Array.from({ length: 160 }, (_, i) => task(i + 1))

const same = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6
const deg = (x: number, y: number) => ((((Math.atan2(y, x) * 180) / Math.PI) % 360) + 360) % 360
const angleGap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)
const thetaOf = (r: PlanarReaction) => (r.kind === 'x' ? 0 : r.kind === 'y' ? 90 : r.theta)
const id = (t: PartsTask) => formatTaskNumber(t.ref)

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

// Teil eines Punkts im Bild der getrennten Teile: auf welchem Stab er liegt (Stäbe des rechten Teils sind verschoben)
function onMember(p: Pt, a: Pt, b: Pt): boolean {
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  const cross = ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / len
  const t = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (len * len)
  return Math.abs(cross) < 1e-6 && t > -1e-6 && t < 1 + 1e-6
}

// Die beiden Teile im Bild der getrennten Teile: zusammenhängende Gruppen von Stäben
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
  return groups
}

const partIndexAt = (parts: readonly { a: Pt; b: Pt }[][], p: Pt) => parts.findIndex((g) => g.some((m) => onMember(p, m.a, m.b)))

// ---------------------------------------------------------------- Gleichgewicht mit eigener Rechnung

type Col = { label: string; oneSided: boolean; c: number[] }

// Löst A x = b (n × n) mit eigenem Gauß-Verfahren; gibt auch |det| der Matrix mit Spalten der Länge 1 und durch die Größe
// geteilten Momentenzeilen zurück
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

// Sechs Gleichungen aus dem Bild der getrennten Teile: jede Kraft im Bild ist eine Unbekannte längs ihres Pfeils, die
// Gelenkkräfte gleichen Namens an beiden Teilen dieselbe; Lasten aus der Aufgabe (Streckenlast numerisch integriert)
function solveOwn(t: PartsTask): { det: number; values: Map<string, number>; oneSided: Set<string> } {
  const fig = t.resultStatics
  const parts = partsOfFigure(fig)
  expect(parts.length, id(t)).toBe(2)
  const cols = new Map<string, Col>()
  const oneSided = new Set<string>()
  for (const r of fig.reactions ?? []) {
    const k = partIndexAt(parts, r.at)
    expect(k, `${id(t)} ${r.label}`).toBeGreaterThanOrEqual(0)
    const col = cols.get(r.label) ?? { label: r.label, oneSided: false, c: [0, 0, 0, 0, 0, 0] }
    if (r.kind === 'm') col.c[3 * k + 2] += r.cw ? -1 : 1
    else {
      const th = (thetaOf(r) * Math.PI) / 180
      const ux = Math.cos(th)
      const uy = Math.sin(th)
      col.c[3 * k] += ux
      col.c[3 * k + 1] += uy
      col.c[3 * k + 2] += r.at.x * uy - r.at.y * ux
    }
    cols.set(r.label, col)
  }
  for (const j of t.partsScene.joints) {
    const e = expected(j, t.statics)
    if (e.oneSided) for (const f of e.forces) oneSided.add(f.label)
  }
  // Lasten: ihr Teil aus dem Bild der getrennten Teile (verschoben), ihre Größe aus der Aufgabe
  const rhs = [0, 0, 0, 0, 0, 0]
  t.partsScene.loads.forEach((l, i) => {
    const drawn = fig.loads[i]
    const at = drawn.kind === 'line' ? { x: (drawn.x1 + drawn.x2) / 2, y: drawn.y } : drawn.at
    const k = partIndexAt(parts, at)
    expect(k, `${id(t)} ${l.name}`).toBeGreaterThanOrEqual(0)
    const dx = drawn.kind === 'line' ? drawn.x1 - (l.kind === 'line' ? l.x1 : 0) : drawn.at.x - (l.kind === 'line' ? 0 : l.at.x)
    if (l.kind === 'moment') rhs[3 * k + 2] -= l.m
    else if (l.kind === 'line') {
      const N = 1000
      for (let s = 0; s < N; s++) {
        const x = l.x1 + ((s + 0.5) * (l.x2 - l.x1)) / N
        const r = (x - l.x1) / (l.x2 - l.x1)
        const q = l.shape === 'rect' ? l.q0 : l.shape === 'rise' ? l.q0 * r : l.q0 * (1 - r)
        const dF = (q * (l.x2 - l.x1)) / N
        rhs[3 * k + 1] += dF
        rhs[3 * k + 2] += (x + dx) * dF
      }
    } else if (l.kind === 'force') {
      const th = (l.dir.theta * Math.PI) / 180
      const fx = l.magnitude * Math.cos(th)
      const fy = l.magnitude * Math.sin(th)
      rhs[3 * k] -= fx
      rhs[3 * k + 1] -= fy
      rhs[3 * k + 2] -= (l.at.x + dx) * fy - l.at.y * fx
    }
  })
  const list = [...cols.values()]
  expect(list.length, `${id(t)}: ${list.map((c) => c.label).join(' ')}`).toBe(6)
  // dimensionslos: Momentenzeilen durch die Größe des Bilds, Spalten auf die Länge 1
  const size = Math.max(1, ...fig.members.flatMap((m) => [m.a, m.b]).map((p) => Math.hypot(p.x, p.y)))
  const A = [0, 1, 2, 3, 4, 5].map((r) => list.map((c) => (r % 3 === 2 ? c.c[r] / size : c.c[r])))
  const b = rhs.map((v, r) => (r % 3 === 2 ? v / size : v))
  const norms = list.map((_, c) => Math.hypot(...A.map((row) => row[c])))
  const { x, det } = gauss(
    A.map((row) => row.map((v, c) => v / norms[c])),
    b,
  )
  return { det, values: new Map(list.map((c, i) => [c.label, x[i] / norms[i]])), oneSided }
}

describe('Freischneiden Stufe 4: Gegenprobe', () => {
  it('statisch bestimmt (sechs Unbekannte, nicht beinahe beweglich), ein Seil zieht, eine glatte Fläche drückt', () => {
    for (const t of SAMPLE) {
      const { det, values, oneSided } = solveOwn(t)
      expect(det, id(t)).toBeGreaterThan(0.004)
      for (const label of oneSided) expect(values.get(label)!, `${id(t)} ${label}`).toBeGreaterThan(0.1)
    }
  })

  it('getrennte Teile: je Lager genau die Kräfte der Tabelle am richtigen Teil, im Gelenk dieselben Namen gegengleich, kein Moment', () => {
    for (const t of SAMPLE) {
      const fig = t.resultStatics
      const parts = partsOfFigure(fig)
      const gap = Math.max(...fig.members.flatMap((m) => [m.a.x, m.b.x])) - Math.max(...t.statics.members.flatMap((m) => [m.a.x, m.b.x]))
      t.partsScene.joints.forEach((j, i) => {
        const e = expected(j, t.statics)
        // der rechte Teil ist verschoben: Lager dort suchen, wo es im Bild der getrennten Teile auf einem Stab liegt
        const at = t.partsScene.jointPart[i] === 1 ? { x: j.at.x + gap, y: j.at.y } : j.at
        expect(partIndexAt(parts, at), `${id(t)} ${j.name}`).toBeGreaterThanOrEqual(0)
        const rs = (fig.reactions ?? []).filter((r) => same(r.at, at))
        const forces = rs.filter((r) => r.kind !== 'm')
        expect(forces.length, `${id(t)} ${j.name}`).toBe(e.forces.length)
        for (const f of e.forces) {
          const hit = forces.find((r) => r.label === f.label)!
          expect(hit, `${id(t)} ${f.label}`).toBeDefined()
          const g = angleGap(thetaOf(hit), f.theta)
          if (e.oneSided) expect(g, `${id(t)} ${f.label}`).toBeLessThan(0.01)
          else expect(Math.min(g, 180 - g), `${id(t)} ${f.label}`).toBeLessThan(0.01)
        }
        expect(rs.filter((r) => r.kind === 'm').map((r) => r.label)).toEqual(e.moment ? [e.moment] : [])
      })
      // Gelenk: je Teil F_{Gx} waagrecht und F_{Gy} senkrecht, am anderen Teil entgegengesetzt, kein Moment
      const hinge = (fig.reactions ?? []).filter((r) => r.label === 'F_{Gx}' || r.label === 'F_{Gy}' || r.label === 'M_G')
      expect(hinge.map((r) => r.label).sort(), id(t)).toEqual(['F_{Gx}', 'F_{Gx}', 'F_{Gy}', 'F_{Gy}'])
      for (const label of ['F_{Gx}', 'F_{Gy}']) {
        const [p, q] = hinge.filter((r) => r.label === label)
        expect(new Set([partIndexAt(parts, p.at), partIndexAt(parts, q.at)]).size, id(t)).toBe(2)
        expect(angleGap(thetaOf(p), thetaOf(q)), id(t)).toBeCloseTo(180, 6)
        expect(Math.round(thetaOf(p)) % 90, id(t)).toBe(0)
        expect(Math.round(thetaOf(p)) % 180 === 0, `${id(t)} ${label}`).toBe(label === 'F_{Gx}')
      }
      // beide Gelenkpunkte sind Enden eines Stabs ihres Teils
      for (const r of hinge) expect(fig.members.some((m) => same(m.a, r.at) || same(m.b, r.at)), id(t)).toBe(true)
    }
  })

  it('ganzes Tragwerk: Lager nach der Tabelle, im Gelenk keine Kraft, das Gelenk ist gezeichnet', () => {
    for (const t of SAMPLE) {
      const step = t.steps.find((s) => s.id === 'ganz')!
      const fig = step.choices.find((c) => c.correct)!.statics as PlanarFigure
      expect(fig.hinges, id(t)).toEqual([t.partsScene.hinge])
      expect(t.statics.hinges, id(t)).toEqual([t.partsScene.hinge])
      expect((fig.reactions ?? []).filter((r) => same(r.at, t.partsScene.hinge)), id(t)).toEqual([])
      const labels = (fig.reactions ?? []).map((r) => r.label).sort()
      const want = t.partsScene.joints.flatMap((j) => {
        const e = expected(j, t.statics)
        return [...e.forces.map((f) => f.label), ...(e.moment ? [e.moment] : [])]
      })
      expect(labels, id(t)).toEqual([...want].sort())
      // vier Lagergrößen am Ganzen (zwei Teile, ein Gelenk: 6 − 2)
      expect(labels.length, id(t)).toBe(4)
      expect(fig.loads.length).toBe(t.statics.loads.length)
      expect(fig.supports).toEqual([])
    }
  })
})

// ---------------------------------------------------------------- Bedeutung der Bilder

// Was ein Bild bedeutet: je Lager die Wirkungslinien (Richtung bei Seil und glatter Fläche) und Momente, Lager noch da; im
// Gelenk die Kräfte je Teil (Richtung zählt: Sie sagt, ob gegengleich), Lasten
function meaning(t: PartsTask, fig: PlanarFigure): string {
  const parts = partsOfFigure(fig)
  const split = parts.length === 2
  const gap = split ? Math.max(...fig.members.flatMap((m) => [m.a.x, m.b.x])) - Math.max(...t.statics.members.flatMap((m) => [m.a.x, m.b.x])) : 0
  const joints = t.partsScene.joints.map((j, i) => {
    const e = expected(j, t.statics)
    const at = split && t.partsScene.jointPart[i] === 1 ? { x: j.at.x + gap, y: j.at.y } : j.at
    const rs = (fig.reactions ?? []).filter((r) => same(r.at, at))
    const forces = rs.filter((r) => r.kind !== 'm').map(thetaOf)
    const lines = new Set(forces.map((x) => Math.round(x) % 180))
    const f = lines.size >= 2 ? `ebene${forces.length}` : forces.map((x) => (e.oneSided ? `D${Math.round(x) % 360}` : `L${Math.round(x) % 180}`)).sort().join(',')
    return `${j.name}:${f}|m${rs.length - forces.length}|${fig.supports.some((s) => same(s.at, at)) ? 'K' : ''}`
  })
  // Gelenk: Richtungen je Teil, auf den ersten Teil bezogen (gegengleich oder gleich)
  const hingeAt = (r: PlanarReaction) => r.label === 'F_{Gx}' || r.label === 'F_{Gy}' || r.label === 'M_G'
  const hr = (fig.reactions ?? []).filter(hingeAt)
  const byPart = [0, 1].map((k) =>
    hr
      .filter((r) => (split ? partIndexAt(parts, r.at) === k : k === 0))
      .map((r) => (r.kind === 'm' ? `m${r.cw ? '-' : '+'}` : `${r.label}${Math.round(thetaOf(r))}`))
      .sort()
      .join(','),
  )
  const loads = fig.loads.map((l) => l.label).sort().join(',')
  return `${joints.join(';')}|G:${byPart.join('/')}|${loads}`
}

// richtig, wenn jeder Teil seine Gelenkkräfte hat und sie am anderen Teil entgegengesetzt zeigen (welcher Teil positiv ist,
// ist frei wählbar)
function hingeRight(fig: PlanarFigure): boolean {
  const parts = partsOfFigure(fig)
  const hr = (fig.reactions ?? []).filter((r) => r.label === 'F_{Gx}' || r.label === 'F_{Gy}' || r.label === 'M_G')
  if (hr.some((r) => r.kind === 'm')) return false
  for (const label of ['F_{Gx}', 'F_{Gy}']) {
    const rs = hr.filter((r) => r.label === label)
    if (rs.length !== 2 || partIndexAt(parts, rs[0].at) === partIndexAt(parts, rs[1].at)) return false
    if (Math.abs(angleGap(thetaOf(rs[0]), thetaOf(rs[1])) - 180) > 1e-6) return false
  }
  return true
}

describe('Freischneiden Stufe 4: Schritte und falsche Bilder', () => {
  it('drei Schritte: ganzes Tragwerk, im Gelenk trennen, getrennte Teile; je eine richtige Antwort unter vier', () => {
    for (const t of SAMPLE) {
      expect(t.steps.map((s) => s.id), id(t)).toEqual(['ganz', 'gelenk', 'teile'])
      for (const st of t.steps) {
        expect(st.choices.filter((c) => c.correct)).toHaveLength(1)
        expect(st.choices).toHaveLength(4)
        expect(new Set(st.choices.map((c) => c.content)).size).toBe(4)
        for (const text of [st.question, st.hint, st.explanation.detailed, st.explanation.short, ...st.choices.map((c) => c.content)]) expect(text).not.toMatch(/undefined|NaN|\[object/)
        for (const c of st.choices) expect(c.statics, id(t)).toBeDefined()
      }
      expect(t.resultText).not.toMatch(/undefined|NaN/)
      expect(t.note).toContain('Gelenk in $G$')
    }
  })

  it('ganzes Tragwerk: falsche Bilder nie gleichwertig zum richtigen, immer eins mit Gelenkkräften', () => {
    for (const t of SAMPLE) {
      const step = t.steps.find((s) => s.id === 'ganz')!
      const keys = step.choices.map((c) => meaning(t, c.statics as PlanarFigure))
      expect(new Set(keys).size, id(t)).toBe(4)
      const inner = step.choices.filter((c) => (c.statics as PlanarFigure).reactions?.some((r) => same(r.at, t.partsScene.hinge)))
      expect(inner.map((c) => c.errorRuleId), id(t)).toEqual(['tm-frei-innen'])
    }
  })

  it('im Gelenk trennen: richtig sind genau die entgegengesetzten Kräfte ohne Moment', () => {
    for (const t of SAMPLE) {
      const step = t.steps.find((s) => s.id === 'gelenk')!
      const shown = step.statics as PlanarFigure
      const given = (shown.reactions ?? []).filter((r) => r.kind !== 'm')
      expect(given.map((r) => r.label).sort(), id(t)).toEqual(['F_{Gx}', 'F_{Gy}'])
      const opposite = (fig: PlanarFigure) => {
        const rs = fig.reactions ?? []
        if (rs.some((r) => r.kind === 'm') || rs.length !== 2) return false
        return given.every((g) => rs.some((r) => r.label === g.label && Math.abs(angleGap(thetaOf(r), thetaOf(g)) - 180) < 1e-6))
      }
      for (const c of step.choices) expect(opposite(c.statics as PlanarFigure), `${id(t)} ${c.content}`).toBe(c.correct)
      // Frage nennt beide Teile und die gegebenen Kräfte
      expect(step.question).toMatch(/linken Teil[\s\S]*rechten Teil|rechten Teil[\s\S]*linken Teil/)
      expect(step.question).toContain('F_{Gx}')
    }
  })

  it('getrennte Teile: das richtige Bild ist das des Ergebnisses, kein falsches ist gleichwertig, eins zeigt einen Fehler am Gelenk', () => {
    for (const t of SAMPLE) {
      const step = t.steps.find((s) => s.id === 'teile')!
      const right = step.choices.find((c) => c.correct)!.statics as PlanarFigure
      expect(meaning(t, right), id(t)).toBe(meaning(t, t.resultStatics))
      expect(hingeRight(right), id(t)).toBe(true)
      const keys = step.choices.map((c) => meaning(t, c.statics as PlanarFigure))
      expect(new Set(keys).size, id(t)).toBe(4)
      // falsch heißt: das Gelenk falsch, oder ein Lager bzw. eine Last anders (dann ist das Gelenk richtig)
      for (const c of step.choices.filter((x) => !x.correct)) {
        const fig = c.statics as PlanarFigure
        if (hingeRight(fig)) expect(meaning(t, fig), `${id(t)} ${c.errorRuleId}`).not.toBe(meaning(t, right))
        else expect(PARTS_RULES, `${id(t)} ${c.errorRuleId}`).toContain(c.errorRuleId)
      }
      expect(step.choices.some((c) => !c.correct && PARTS_RULES.includes(c.errorRuleId!)), id(t)).toBe(true)
    }
  })

  it('jede falsche Antwort nennt einen Fehler des Freischneidens mit eigenem Text; die Fehler am Gelenk kommen alle vor', () => {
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
    for (const r of PARTS_RULES) expect(seen.has(r), r).toBe(true)
    const card = MECH_CARD_LIST.find((c) => c.id === 'tm-gelenk')!
    expect([...card.errors].sort()).toEqual([...PARTS_RULES].sort())
    for (const r of PARTS_RULES) expect(ERRORS_BY_COURSE['tm-frei'].some((e) => e.id === r), r).toBe(true)
    // der Text verrät keine Richtung (nach links, nach oben …)
    for (const r of own.filter((x) => PARTS_RULES.includes(x.id))) expect(r.why.detailed).not.toMatch(/nach (links|rechts|oben|unten)/)
  })

  it('Lernkarte „Gelenke“: ihre Beispiele sind Aufgaben der Stufe 4 mit getrennten Teilen', () => {
    const card = MECH_CARD_LIST.find((c) => c.id === 'tm-gelenk')!
    expect(card.examples.length).toBeGreaterThan(0)
    for (const e of card.examples) {
      if (!('mech' in e)) throw new Error('kein Mechanik-Beispiel')
      const built = buildMechTask({ level: e.mech.level, seed: blockSeed(e.mech.block, e.mech.seed) }) as PartsTask
      expect(built.steps.map((s) => s.id)).toContain('teile')
    }
    const ids = new Set(MECH_CARD_LIST.map((c) => c.id))
    for (const t of SAMPLE) for (const c of t.cards) expect(ids.has(c), c).toBe(true)
  })
})

describe('Freischneiden Stufe 4: Bilder', () => {
  it('Lücke zwischen den getrennten Teilen ist im Bild breit genug für zwei Gelenkkräfte', () => {
    for (const t of SAMPLE) {
      const fig = t.resultStatics
      const parts = partsOfFigure(fig)
      // Ausdehnung wie in PlanarFigure.tsx: Stäbe und andere Enden von Stützen, Seilen und Federn
      const pts: Pt[] = [...fig.members.flatMap((m) => [m.a, m.b])]
      for (const s of fig.release ?? []) if (s.kind === 'pendel' || s.kind === 'seil' || s.kind === 'feder') pts.push(s.anchor)
      const xs = pts.map((p) => p.x)
      const ys = pts.map((p) => p.y)
      const s = figureScale(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys))
      const ends = parts.map((g) => g.flatMap((m) => [m.a, m.b]))
      const [left, right] = ends[0].some((p) => same(p, t.partsScene.hinge)) ? ends : [ends[1], ends[0]]
      const g0 = left.find((p) => same(p, t.partsScene.hinge))!
      const g1 = right.find((p) => Math.abs(p.y - t.partsScene.hinge.y) < 1e-6 && (fig.reactions ?? []).some((r) => r.label === 'F_{Gx}' && same(r.at, p)))!
      expect(g1, id(t)).toBeDefined()
      expect((g1.x - g0.x) * s, id(t)).toBeGreaterThanOrEqual(GAP_PX - 1e-6)
      // die Teile überschneiden sich nicht
      expect(Math.min(...right.map((p) => p.x)), id(t)).toBeGreaterThan(Math.min(...left.map((p) => p.x)))
    }
  })

  it('Bild der Aufgabe: Namen von links nach rechts, Gelenk G an einem Stabende jedes Teils, Lasten nicht am Gelenk', () => {
    for (const t of SAMPLE) {
      const sc = t.partsScene
      const names = [...sc.joints].sort((a, b) => a.at.x - b.at.x || a.at.y - b.at.y).map((j) => j.name)
      expect(names).toEqual(['A', 'B', 'C'].slice(0, names.length))
      expect(t.statics.points.some((p) => p.name === 'G' && same(p.at, sc.hinge))).toBe(true)
      for (const k of [0, 1] as const) expect(sc.parts[k].filter(([a, b]) => same(a, sc.hinge) || same(b, sc.hinge)).length, id(t)).toBe(1)
      for (const l of sc.loads) {
        const p = l.kind === 'line' ? null : l.at
        if (p) expect(Math.hypot(p.x - sc.hinge.x, p.y - sc.hinge.y), id(t)).toBeGreaterThanOrEqual(1.5 - 1e-9)
        else if (l.kind === 'line' && Math.abs(l.y - sc.hinge.y) < 1e-9) expect(sc.hinge.x <= l.x1 - 1 + 1e-9 || sc.hinge.x >= l.x2 + 1 - 1e-9, id(t)).toBe(true)
      }
      // jeder Teil trägt eine Last
      expect(new Set(sc.loadPart).size, id(t)).toBe(2)
      // keine Last heißt G (G ist das Gelenk)
      expect(sc.loads.every((l) => l.name !== 'G')).toBe(true)
    }
  })
})

describe('Freischneiden Stufe 4: Bausteine, Nummern, Abwechslung', () => {
  it('Bausteine: immer Gelenke, dazu die der besonderen Lager; im Katalog genau die Mengen, die vorkommen', () => {
    const seen = new Set<string>()
    for (const t of SAMPLE) {
      const kinds = new Set<string>(t.partsScene.joints.map((j) => (j.kind === 'los' && j.tilt > 0 ? 'losschraeg' : j.kind)))
      const want = [
        ...(['einspannung', 'pendel', 'losschraeg'].some((k) => kinds.has(k)) ? ['lagerarten'] : []),
        ...(['seil', 'feder'].some((k) => kinds.has(k)) ? ['seilefedern'] : []),
        ...(kinds.has('kontakt') ? ['kontakt'] : []),
        'gelenke',
      ]
      expect(t.blocks, id(t)).toEqual(want)
      seen.add(t.blocks.join('+'))
    }
    for (let i = 161; i <= 400; i++) seen.add(task(i).blocks.join('+'))
    // „Vom echten Ding zum Modell“ ab Stufe 4 prüft thingParts.test.ts (Schritt 2d-2a)
    expect([...seen].sort()).toEqual([...FREI_PLAYABLE_COMBOS[4]].filter((c) => c !== 'modell').sort())
    expect(FREI_BLOCKS.find((b) => b.id === 'gelenke')?.group).toBe('tm-teile')
    expect(BLOCK_CODES.gelenke).toBe(63)
  })

  it('jede Gestalt kommt vor, jedes besondere Lager auch', () => {
    const plans = new Set(SAMPLE.map((t) => t.partsScene.plan))
    expect([...plans].sort()).toEqual(['bogen', 'drei', 'einspannung', 'haengt', 'mast', 'rahmen'])
    const kinds = new Set(SAMPLE.flatMap((t) => t.partsScene.joints.map((j) => (j.kind === 'los' && j.tilt > 0 ? 'losschraeg' : j.kind === 'kontakt' ? `kontakt-${j.surface}` : j.kind))))
    expect([...kinds].sort()).toEqual(['einspannung', 'feder', 'fest', 'kontakt-flat', 'kontakt-slope', 'los', 'losschraeg', 'pendel', 'seil'])
  })

  it('Nummer hin und zurück; eine Nummer mit einem anderen Baustein baut eine Aufgabe mit ihm', () => {
    const ref = { level: 4 as Level, seed: blockSeed('gelenke', 4711) }
    expect(formatTaskNumber(ref)).toBe('gelenke.4-4711')
    expect(parseTaskNumber('gelenke.4-4711')).toEqual(ref)
    expect(buildPartsTask(ref).form).toBe(buildPartsTask({ ...ref }).form)
    for (const b of ['lagerarten', 'seilefedern', 'kontakt'] as const) expect(buildPartsTask({ level: 4, seed: blockSeed(b, 3) }).blocks).toContain(b)
    expect(buildMechTask(ref).form.startsWith('tm-frei|4|')).toBe(true)
  })

  it('neue Nummer in Stufe 4: nur Aufgaben, deren Bausteine alle angekreuzt sind', () => {
    for (const chosen of [['gelenke'], ['gelenke', 'kontakt'], ['lagerarten', 'gelenke'], ['lagerarten', 'seilefedern', 'kontakt', 'gelenke']]) {
      const parts = new Set<string>(chosen)
      for (let i = 0; i < 25; i++) {
        const seed = nextFreiSeed(4, parts)
        const t = buildPartsTask({ level: 4, seed })
        for (const b of t.blocks) expect(chosen, formatTaskNumber({ level: 4, seed })).toContain(b)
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
