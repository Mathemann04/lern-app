import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import { parseRichText } from '../explain/richText.ts'
import { LAGER_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { type Level, blockSeed, formatTaskNumber, parseTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { BESTIMMT_BLOCK, BESTIMMT_RULES, type BestimmtTask, type Built, buildBestimmtTask } from './bestimmtTasks.ts'
import { MECH_ERROR_RULES } from './errorRules.ts'
import type { KStructure } from './kinematics.ts'
import { buildMechTask, hasLagerFreeTask, mechTaskBlocks, nextLagerSeed } from './mechEngine.ts'
import type { Pt } from './planar.ts'
import { wobbleAt } from './planarFigure.ts'

// Baustein „Statische Bestimmtheit“ (M11 Schritt 3a): Abzählen, Rang und Bewegung gegen eine eigene Rechnung mit Kommazahlen
// (Gleichgewichtsmatrix neu aufgestellt, Rang mit Gauß und Toleranz), Ausnahmefälle gegen die Geometrie, Antworten, Fehler,
// Karten, Bilder („So wackelt es“ erfüllt die Lager), Gelenkträger entwerfen, Abwechslung.

const LEVELS: readonly Level[] = [1, 2, 3, 4, 5]
const task = (level: Level, s: number) => buildBestimmtTask({ level, seed: blockSeed(BESTIMMT_BLOCK, s) })
const SAMPLE: BestimmtTask[] = LEVELS.flatMap((level) => Array.from({ length: 120 }, (_, i) => task(level, i + 1)))
const no = (t: BestimmtTask) => formatTaskNumber(t.ref)

// ---------------------------------------------------------------- eigene Rechnung mit Kommazahlen

type Col = number[]
function columns(s: KStructure): Col[] {
  const N = 3 * s.parts.length
  const force = (part: number, p: Pt, dx: number, dy: number, c: Col, sign = 1) => {
    c[3 * part] += sign * dx
    c[3 * part + 1] += sign * dy
    c[3 * part + 2] += sign * (p.x * dy - p.y * dx)
  }
  const out: Col[] = []
  const blank = () => new Array<number>(N).fill(0)
  for (const sup of s.supports) {
    if (sup.kind === 'fest' || sup.kind === 'einspannung')
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
      ]) {
        const c = blank()
        force(sup.part, sup.at, dx, dy, c)
        out.push(c)
      }
    if (sup.kind === 'einspannung') {
      const c = blank()
      c[3 * sup.part + 2] = 1
      out.push(c)
    }
    if (sup.kind === 'los') {
      const c = blank()
      force(sup.part, sup.at, sup.normal.x, sup.normal.y, c)
      out.push(c)
    }
    if (sup.kind === 'pendel' || sup.kind === 'seil') {
      const c = blank()
      const L = Math.hypot(sup.anchor.x - sup.at.x, sup.anchor.y - sup.at.y)
      force(sup.part, sup.at, (sup.anchor.x - sup.at.x) / L, (sup.anchor.y - sup.at.y) / L, c)
      out.push(c)
    }
  }
  for (const l of s.links) {
    if (l.kind === 'gelenk')
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
      ]) {
        const c = blank()
        force(l.parts[0], l.at, dx, dy, c)
        force(l.parts[1], l.at, dx, dy, c, -1)
        out.push(c)
      }
    else {
      const c = blank()
      const L = Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y)
      force(l.parts[0], l.a, (l.b.x - l.a.x) / L, (l.b.y - l.a.y) / L, c)
      force(l.parts[1], l.b, (l.b.x - l.a.x) / L, (l.b.y - l.a.y) / L, c, -1)
      out.push(c)
    }
  }
  return out
}

// Rang mit Gauß und Spaltenpivot (Toleranz relativ)
function rankOf(rows: readonly Col[]): number {
  const m = rows.map((r) => [...r])
  const width = m[0]?.length ?? 0
  let r = 0
  for (let c = 0; c < width && r < m.length; c++) {
    let p = r
    for (let i = r + 1; i < m.length; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i
    if (Math.abs(m[p][c]) < 1e-9) continue
    ;[m[r], m[p]] = [m[p], m[r]]
    for (let i = 0; i < m.length; i++) {
      if (i === r) continue
      const k = m[i][c] / m[r][c]
      for (let j = c; j < width; j++) m[i][j] -= k * m[r][j]
    }
    r++
  }
  return r
}

const valence = { fest: 2, los: 1, einspannung: 3, pendel: 1, seil: 1 } as const
const dot = (a: Col, b: Col) => a.reduce((s, v, i) => s + v * b[i], 0)

// Verschiebung eines Punkts des Teils i bei der Bewegung q (u, v, w je Teil)
const disp = (q: Col, i: number, p: Pt) => ({ x: q[3 * i] - q[3 * i + 2] * p.y, y: q[3 * i + 1] + q[3 * i + 2] * p.x })
const moves = (q: Col, i: number) => Math.abs(q[3 * i]) + Math.abs(q[3 * i + 1]) + Math.abs(q[3 * i + 2]) > 1e-9

const modeOf = (b: Built): Col => b.analysis.mode!.flatMap((m) => [m.u, m.v, m.w])
const collinear = (pts: readonly Pt[]) => pts.every((p) => Math.abs((pts[1].x - pts[0].x) * (p.y - pts[0].y) - (pts[1].y - pts[0].y) * (p.x - pts[0].x)) < 1e-9)
const same = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9

// alle Tragwerke einer Aufgabe (beim Entwerfen auch die gezeigten falschen und der Träger ohne Gelenke)
const builtsOf = (t: BestimmtTask): Built[] => [t.built, ...(t.design?.bad ?? [])]

describe('Statische Bestimmtheit: Abzählen und Rang', () => {
  it('Abzählen, Rang, Bewegungen und überzählige Reaktionen stimmen mit eigener Rechnung', () => {
    for (const t of SAMPLE)
      for (const b of builtsOf(t)) {
        const s = b.struct
        const a = s.supports.reduce((sum, x) => sum + valence[x.kind], 0)
        const z = s.links.reduce((sum, l) => sum + (l.kind === 'gelenk' ? 2 : 1), 0)
        const n = s.parts.length
        const rank = rankOf(columns(s))
        expect([b.analysis.n, b.analysis.a, b.analysis.z, b.analysis.f], no(t)).toEqual([n, a, z, 3 * n - a - z])
        expect(b.analysis.rank, no(t)).toBe(rank)
        expect(b.analysis.mobility, no(t)).toBe(3 * n - rank)
        expect(b.analysis.redundancy, no(t)).toBe(a + z - rank)
      }
  })

  it('die Bewegung eines beweglichen Tragwerks erfüllt jedes Lager und jede Verbindung', () => {
    for (const t of SAMPLE)
      for (const b of builtsOf(t)) {
        if (b.analysis.mobility === 0) {
          expect(b.analysis.mode, no(t)).toBeNull()
          continue
        }
        const q = modeOf(b)
        expect(q.some((v) => Math.abs(v) > 1e-9), no(t)).toBe(true)
        for (const c of columns(b.struct)) expect(Math.abs(dot(c, q)), no(t)).toBeLessThan(1e-9)
      }
  })

  it('Ausnahmefälle passen zur Geometrie', () => {
    const seen = new Set<string>()
    for (const t of SAMPLE) {
      const v = t.verdict
      const b = t.built
      if (v.kind !== 'beweglich') continue
      seen.add(v.why)
      const q = modeOf(b)
      const s = b.struct
      if (v.why === 'parallel') {
        expect(s.parts.length).toBe(1)
        const dirs = s.supports.map((x) => (x.kind === 'los' ? x.normal : x.kind === 'pendel' || x.kind === 'seil' ? { x: x.anchor.x - x.at.x, y: x.anchor.y - x.at.y } : null))
        expect(dirs.every((d) => d !== null), no(t)).toBe(true)
        for (const d of dirs) expect(Math.abs(d!.x * dirs[0]!.y - d!.y * dirs[0]!.x), no(t)).toBeLessThan(1e-9)
        expect(Math.abs(q[2]), no(t)).toBeLessThan(1e-12)
      }
      if (v.why === 'punkt') {
        expect(s.parts.length).toBe(1)
        // der Punkt, um den es sich dreht, liegt auf jeder Wirkungslinie
        const pole = { x: -q[1] / q[2], y: q[0] / q[2] }
        for (const x of s.supports) {
          const lineDir = x.kind === 'los' ? x.normal : x.kind === 'pendel' || x.kind === 'seil' ? { x: x.anchor.x - x.at.x, y: x.anchor.y - x.at.y } : null
          if (!lineDir) expect(same(x.at, pole), no(t)).toBe(true)
          else expect(Math.abs((pole.x - x.at.x) * lineDir.y - (pole.y - x.at.y) * lineDir.x), no(t)).toBeLessThan(1e-9)
        }
      }
      if (v.why === 'teil') {
        const movers = s.parts.map((_, i) => i).filter((i) => moves(q, i))
        expect(movers.length, no(t)).toBe(1)
        expect(s.supports.some((x) => x.part === movers[0]), no(t)).toBe(false)
        expect(s.links.filter((l) => l.parts.includes(movers[0])).length, no(t)).toBe(1)
      }
      if (v.why === 'gerade') {
        // Punkte ohne Bewegung an den bewegten Teilen (Lager oder Gelenk zu einem festen Teil) und die Gelenke zwischen bewegten
        // Teilen liegen auf einer Geraden
        const movers = new Set(s.parts.map((_, i) => i).filter((i) => moves(q, i)))
        expect(movers.size, no(t)).toBeGreaterThanOrEqual(2)
        const fixed: Pt[] = []
        for (const x of s.supports) if (movers.has(x.part) && Math.hypot(disp(q, x.part, x.at).x, disp(q, x.part, x.at).y) < 1e-9) fixed.push(x.at)
        for (const l of s.links) if (l.kind === 'gelenk' && movers.has(l.parts[0]) !== movers.has(l.parts[1])) fixed.push(l.at)
        const inner = s.links.flatMap((l) => (l.kind === 'gelenk' && movers.has(l.parts[0]) && movers.has(l.parts[1]) ? [l.at] : []))
        expect(fixed.length, no(t)).toBeGreaterThanOrEqual(2)
        expect(collinear([...fixed, ...inner]), no(t)).toBe(true)
      }
    }
    expect([...seen].sort()).toEqual(['gerade', 'parallel', 'punkt', 'teil'])
  })

  it('das Urteil folgt aus Rang und Abzählen, je Stufe die geplanten Fälle', () => {
    const kinds = new Map<Level, Set<string>>()
    for (const t of SAMPLE) {
      const { f, mobility, redundancy } = t.built.analysis
      const v = t.verdict
      if (v.kind === 'bestimmt') expect([mobility, redundancy, f], no(t)).toEqual([0, 0, 0])
      if (v.kind === 'unbestimmt') expect([mobility, redundancy, f], no(t)).toEqual([0, v.k, -v.k])
      if (v.kind === 'verschieblich') expect([mobility, redundancy, f], no(t)).toEqual([f, 0, f])
      if (v.kind === 'beweglich') {
        expect(mobility, no(t)).toBe(1)
        expect(f, no(t)).toBeLessThanOrEqual(0)
      }
      const set = kinds.get(t.ref.level) ?? new Set()
      set.add(t.design ? 'entwurf' : v.kind === 'beweglich' ? v.why : v.kind)
      kinds.set(t.ref.level, set)
    }
    expect([...kinds.get(1)!].sort()).toEqual(['bestimmt', 'unbestimmt', 'verschieblich'])
    expect([...kinds.get(2)!].sort()).toEqual(['bestimmt', 'parallel', 'punkt'])
    expect([...kinds.get(3)!].sort()).toEqual(['bestimmt', 'unbestimmt', 'verschieblich'])
    expect([...kinds.get(4)!].sort()).toEqual(['bestimmt', 'gerade', 'teil', 'unbestimmt', 'verschieblich'])
    expect([...kinds.get(5)!].sort()).toEqual(['bestimmt', 'entwurf', 'gerade', 'teil', 'unbestimmt'])
    for (const t of SAMPLE) {
      if (t.ref.level <= 2) expect(t.built.analysis.n, no(t)).toBe(1)
      if (t.ref.level >= 3) expect(t.built.analysis.n, no(t)).toBeGreaterThanOrEqual(2)
    }
  })
})

// Ist ein Ausnahmefall im Tragwerk wörtlich erfüllt, so wie die Antwort ihn nennt?
type Why = 'parallel' | 'punkt' | 'gerade' | 'teil'
const lineOf = (x: KStructure['supports'][number]) =>
  x.kind === 'los' ? x.normal : x.kind === 'pendel' || x.kind === 'seil' ? { x: x.anchor.x - x.at.x, y: x.anchor.y - x.at.y } : null
function literallyHolds(s: KStructure, why: Why): boolean {
  if (why === 'parallel' || why === 'punkt') {
    if (s.parts.length !== 1 || s.supports.some((x) => x.kind === 'einspannung')) return false
    if (why === 'parallel') {
      const dirs = s.supports.map(lineOf)
      return dirs.every((d) => d !== null && Math.abs(d.x * dirs[0]!.y - d.y * dirs[0]!.x) < 1e-9)
    }
    // ein Punkt auf allen Wirkungslinien: Festlager selbst oder Schnitt zweier Linien
    const cands: Pt[] = s.supports.filter((x) => x.kind === 'fest').map((x) => x.at)
    const lines = s.supports.flatMap((x) => (lineOf(x) ? [{ p: x.at, d: lineOf(x)! }] : []))
    for (let i = 0; i < lines.length; i++)
      for (let j = i + 1; j < lines.length; j++) {
        const { p, d } = lines[i]
        const { p: q, d: e } = lines[j]
        const det = d.x * -e.y + d.y * e.x
        if (Math.abs(det) < 1e-12) continue
        const t = ((q.x - p.x) * -e.y + (q.y - p.y) * e.x) / det
        cands.push({ x: p.x + t * d.x, y: p.y + t * d.y })
      }
    const onAll = (c: Pt) =>
      s.supports.every((x) => {
        const d = lineOf(x)
        return d ? Math.abs((c.x - x.at.x) * d.y - (c.y - x.at.y) * d.x) < 1e-9 : same(x.at, c)
      })
    return cands.some(onAll)
  }
  if (why === 'teil') return s.parts.some((_, i) => !s.supports.some((x) => x.part === i) && s.links.filter((l) => l.parts.includes(i)).length === 1)
  // zwei Teile mit einem Gelenk, die beide nur an Festlagern und Gelenken hängen, alle diese Punkte auf einer Geraden
  const onlyPins = (i: number) => s.supports.every((x) => x.part !== i || x.kind === 'fest') && s.links.every((l) => !l.parts.includes(i) || l.kind === 'gelenk')
  const pins = (i: number) => [...s.supports.filter((x) => x.part === i).map((x) => x.at), ...s.links.flatMap((l) => (l.kind === 'gelenk' && l.parts.includes(i) ? [l.at] : []))]
  return s.links.some((l) => l.kind === 'gelenk' && onlyPins(l.parts[0]) && onlyPins(l.parts[1]) && collinear([...pins(l.parts[0]), ...pins(l.parts[1])]))
}
const WHY_WORDS: Readonly<Record<Why, string>> = {
  parallel: 'Alle Lagerkräfte sind parallel',
  punkt: 'Alle Wirkungslinien gehen durch einen Punkt',
  gerade: 'Zwei Teile hängen nur an Festlagern und Gelenken auf einer Geraden',
  teil: 'Ein Teil ist nicht gehalten',
}

describe('Statische Bestimmtheit: Ausnahmefälle in Worten', () => {
  it('ein Ausnahmefall als richtige Antwort ist im Tragwerk erfüllt, als falsche nicht', () => {
    let checked = 0
    for (const t of SAMPLE) {
      const st = t.steps.find((x) => x.id === 'urteil')
      if (!st) continue
      for (const c of st.choices)
        for (const why of Object.keys(WHY_WORDS) as Why[]) {
          if (!c.content.includes(WHY_WORDS[why])) continue
          expect(literallyHolds(t.built.struct, why), `${no(t)}: ${c.content}`).toBe(c.correct)
          checked++
        }
    }
    expect(checked).toBeGreaterThan(200)
  })

  it('die Beschreibung der Bewegung passt zur berechneten Bewegung', () => {
    for (const t of SAMPLE) {
      const v = t.verdict
      if (v.kind !== 'beweglich' && v.kind !== 'verschieblich') continue
      const b = t.built
      const q = modeOf(b)
      const note = t.resultNote ?? ''
      const name = (p: Pt) => b.struct.supports.flatMap((x, i) => (same(x.at, p) ? [b.supportNames[i]] : []))[0]
      if (b.analysis.n === 1) {
        if (Math.abs(q[2]) < 1e-12) {
          expect(note.includes('waagrecht'), no(t)).toBe(Math.abs(q[1]) < 1e-12)
          expect(note.includes('senkrecht'), no(t)).toBe(Math.abs(q[0]) < 1e-12)
        } else {
          const pole = { x: -q[1] / q[2], y: q[0] / q[2] }
          const at = name(pole)
          if (at) expect(note, no(t)).toContain(`um $${at}$ drehen`)
          else expect(note, no(t)).toContain('Schnittpunkt der Wirkungslinien')
        }
      }
      if (v.kind === 'beweglich' && v.why === 'teil') {
        const mover = b.struct.parts.findIndex((_, i) => moves(q, i))
        const k = b.struct.links.findIndex((l) => l.kind === 'gelenk' && l.parts.includes(mover))
        expect(note, no(t)).toContain(`um $${b.linkNames[k]}$ drehen`)
      }
      if (v.kind === 'beweglich' && v.why === 'gerade') {
        const named = /Das Gelenk \$([GHK])\$ kann/.exec(note)?.[1]
        const k = b.linkNames.indexOf(named ?? '§')
        expect(k, no(t)).toBeGreaterThanOrEqual(0)
        const l = b.struct.links[k]
        if (l.kind !== 'gelenk') throw new Error(no(t))
        // es liegt zwischen zwei bewegten Teilen und bewegt sich selbst
        expect(moves(q, l.parts[0]) && moves(q, l.parts[1]), no(t)).toBe(true)
        expect(Math.hypot(disp(q, l.parts[0], l.at).x, disp(q, l.parts[0], l.at).y), no(t)).toBeGreaterThan(1e-9)
      }
    }
  })

  it('Seile hängen über dem Tragwerk, Stützen stehen darunter, und keine kreuzt einen Stab', () => {
    const cross = (a: Pt, b: Pt, c: Pt, d: Pt) => {
      const o = (p: Pt, q: Pt, r: Pt) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x))
      return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0
    }
    const onSeg = (p: Pt, a: Pt, b: Pt) => collinear([a, b, p]) && p.x >= Math.min(a.x, b.x) - 1e-9 && p.x <= Math.max(a.x, b.x) + 1e-9 && p.y >= Math.min(a.y, b.y) - 1e-9 && p.y <= Math.max(a.y, b.y) + 1e-9
    for (const t of SAMPLE)
      for (const b of builtsOf(t)) {
        const segs = b.struct.parts.flat()
        const top = Math.max(...segs.flatMap(([p, q]) => [p.y, q.y]))
        for (const x of b.struct.supports) {
          if (x.kind !== 'seil' && x.kind !== 'pendel') continue
          if (x.kind === 'seil') expect(x.anchor.y, no(t)).toBeGreaterThan(top)
          else expect(x.anchor.y, no(t)).toBeLessThan(x.at.y)
          for (const [p, q] of segs) {
            expect(cross(x.at, x.anchor, p, q), no(t)).toBe(false)
            expect(onSeg(x.anchor, p, q), no(t)).toBe(false)
          }
        }
      }
  })

  it('Gelenkträger entwerfen: zwei Gelenke im Endfeld am Festlager wackeln, am eingespannten Ende nicht', () => {
    let fest = 0
    let clamped = 0
    for (const t of SAMPLE.filter((x) => x.design)) {
      const d = t.design!
      for (const x of [d.good, ...d.bad]) {
        const hinges = x.struct.links.flatMap((l) => (l.kind === 'gelenk' ? [l.at.x] : []))
        const supports = x.struct.supports.map((s) => s.at.x).sort((p, q) => p - q)
        const ends = x.struct.supports.filter((s) => s.kind !== 'los')
        if (ends.length !== 1) throw new Error(no(t))
        const end = ends[0].at.x
        // Endfeld am festen Ende: zwischen ihm und dem nächsten Lager
        const next = end === supports[0] ? supports[1] : supports[supports.length - 2]
        const inEnd = hinges.every((h) => h > Math.min(end, next) && h < Math.max(end, next))
        if (!inEnd) continue
        const rigid = x.analysis.mobility === 0
        if (ends[0].kind === 'fest') {
          expect(rigid, no(t)).toBe(false)
          fest++
        } else {
          expect(rigid, no(t)).toBe(true)
          clamped++
        }
      }
    }
    expect(fest).toBeGreaterThan(3)
    expect(clamped).toBeGreaterThan(0)
  })
})

describe('Statische Bestimmtheit: Schritte und Antworten', () => {
  it('„Warum ist das falsch?“ beim Abzählen nennt keine Zahl', () => {
    for (const t of SAMPLE)
      for (const st of t.steps.filter((x) => ['lager', 'teile', 'zwischen', 'abzaehlen', 'anzahl'].includes(x.id)))
        for (const c of st.choices.filter((x) => !x.correct)) {
          const text = c.whyWrong!.detailed
          // keine Zahl im Text; in Formeln nur als Faktor eines Buchstabens (3n), nie als Wert hinter einem Gleichheitszeichen
          expect(text.replace(/\$[^$]*\$/g, ''), `${no(t)} ${st.id} ${c.errorRuleId}`).not.toMatch(/\d/)
          // das Ziel f = 0 beim Entwerfen ist keine Antwort
          for (const m of (text.match(/\$[^$]*\$/g) ?? []).filter((x) => x !== '$f = 0$')) expect(m, `${no(t)} ${st.id} ${c.errorRuleId}`).not.toMatch(/\d(?![a-z\d])/)
        }
  })

  it('je Schritt genau eine richtige Antwort, vier verschiedene, falsche mit Fehler dieses Bausteins', () => {
    for (const t of SAMPLE)
      for (const st of t.steps) {
        expect(st.choices.length, `${no(t)} ${st.id}`).toBe(4)
        expect(st.choices.filter((c) => c.correct).length, `${no(t)} ${st.id}`).toBe(1)
        expect(new Set(st.choices.map((c) => c.content)).size, `${no(t)} ${st.id}`).toBe(4)
        for (const c of st.choices.filter((x) => !x.correct)) {
          expect(BESTIMMT_RULES, `${no(t)} ${st.id}`).toContain(c.errorRuleId)
          expect(c.whyWrong?.detailed.length).toBeGreaterThan(30)
        }
      }
  })

  it('die richtigen Antworten nennen die gezählten Werte und das Urteil', () => {
    for (const t of SAMPLE) {
      const { n, a, z, f } = t.built.analysis
      const right = (id: string) => t.steps.find((s) => s.id === id)?.choices.find((c) => c.correct)?.content
      if (t.design) {
        expect(right('lager'), no(t)).toBe(`$a = ${t.design.g + 3}$`)
        expect(right('anzahl'), no(t)).toBe(t.design.g === 1 ? '1 Gelenk' : `${t.design.g} Gelenke`)
        continue
      }
      if (t.ref.level <= 3) expect(right('lager'), no(t)).toBe(`$a = ${a}$`)
      if (t.ref.level === 3) {
        expect(right('teile'), no(t)).toBe(`$n = ${n}$`)
        expect(right('zwischen'), no(t)).toBe(`$z = ${z}$`)
        expect(right('urteil'), no(t)).toContain(`= ${f}$`)
      }
      if (t.ref.level >= 4) expect(right('abzaehlen'), no(t)).toBe(`$n = ${n},\\ a = ${a},\\ z = ${z}$`)
      const v = t.verdict
      const word = v.kind === 'bestimmt' ? 'statisch und kinematisch bestimmt' : v.kind === 'unbestimmt' ? `${v.k}-fach statisch unbestimmt` : v.kind === 'verschieblich' ? 'verschieblich' : 'kinematisch unbestimmt'
      expect(right('urteil'), no(t)).toContain(word)
      expect(t.resultText, no(t)).toContain(word)
    }
  })

  it('falsche Zahlen passen zu ihrem Fehler', () => {
    for (const t of SAMPLE) {
      const s = t.design ? null : t.built.struct
      const lager = t.steps.find((x) => x.id === 'lager')
      if (lager && s)
        for (const c of lager.choices.filter((x) => !x.correct)) {
          const v = Number(/a = (-?\d+)/.exec(c.content)![1])
          if (c.errorRuleId === 'tm-bestimmt-lager-gezaehlt') expect(v, no(t)).toBe(s.supports.length)
          if (c.errorRuleId === 'tm-bestimmt-einspannung') expect(v, no(t)).toBe(t.built.analysis.a - s.supports.filter((x) => x.kind === 'einspannung').length)
          expect(v, no(t)).toBeGreaterThan(0)
        }
      const zw = t.steps.find((x) => x.id === 'zwischen')
      if (zw)
        for (const c of zw.choices.filter((x) => !x.correct)) {
          const v = Number(/z = (\d+)/.exec(c.content)![1])
          if (c.errorRuleId === 'tm-bestimmt-z-doppelt') expect(v).toBe(4)
          if (c.errorRuleId === 'tm-bestimmt-gelenk-moment') expect(v).toBe(3)
          if (c.errorRuleId === 'tm-bestimmt-z-vergessen') expect(v).toBe(0)
        }
      const ab = t.steps.find((x) => x.id === 'abzaehlen')
      if (ab)
        for (const c of ab.choices.filter((x) => !x.correct)) {
          const [, n, a, z] = /n = (\d+),\\ a = (\d+),\\ z = (\d+)/.exec(c.content)!.map(Number)
          const an = t.built.analysis
          const hinges = t.built.struct.links.filter((l) => l.kind === 'gelenk').length
          const tiesN = t.built.struct.links.length - hinges
          if (c.errorRuleId === 'tm-bestimmt-z-doppelt') expect([n, a, z]).toEqual([an.n, an.a, 2 * an.z])
          if (c.errorRuleId === 'tm-bestimmt-gelenk-moment') expect([n, a, z]).toEqual([an.n, an.a, 3 * hinges + tiesN])
          if (c.errorRuleId === 'tm-bestimmt-pendelstab') expect([n, a, z]).toEqual([an.n + tiesN, an.a, an.z])
          if (c.errorRuleId === 'tm-bestimmt-gelenk-uebersehen') expect([n, z]).toEqual([1, 0])
        }
    }
  })

  it('jeder Fehler des Bausteins kommt vor und steht auf einer Karte des Bausteins', () => {
    const used = new Set<string>()
    for (const t of SAMPLE) for (const st of t.steps) for (const c of st.choices) if (c.errorRuleId) used.add(c.errorRuleId)
    expect(BESTIMMT_RULES.filter((r) => !used.has(r))).toEqual([])
    const own = MECH_CARD_LIST.filter((c) => c.id === 'tm-bestimmt' || c.id === 'tm-kinematisch' || c.id === 'tm-gerber')
    expect(new Set(own.flatMap((c) => c.errors))).toEqual(new Set(BESTIMMT_RULES))
    for (const r of BESTIMMT_RULES) {
      const rule = MECH_ERROR_RULES.find((x) => x.id === r)
      expect(rule, r).toBeDefined()
      // das Katalogbeispiel steht auf der Lernkarte als Formel
      expect(() => katex.renderToString(rule!.wrongFormula, { throwOnError: true, strict: 'error' }), r).not.toThrow()
    }
    for (const t of SAMPLE) for (const card of t.cards) expect(own.map((c) => c.id), no(t)).toContain(card)
  })

  it('Beispiele der Karten zeigen, worum es geht', () => {
    const shows: Record<string, (t: BestimmtTask) => boolean> = {
      'tm-bestimmt': (t) => t.verdict.kind !== 'beweglich' && t.design === null,
      'tm-kinematisch': (t) => t.verdict.kind === 'beweglich',
      'tm-gerber': (t) => t.design !== null,
    }
    for (const card of MECH_CARD_LIST.filter((c) => c.id in shows))
      for (const e of card.examples) {
        if (!('mech' in e)) throw new Error(card.id)
        const t = buildMechTask({ level: e.mech.level, seed: blockSeed(e.mech.block, e.mech.seed) }) as BestimmtTask
        expect(shows[card.id](t), `${card.id}: ${formatTaskNumber(t.ref)}`).toBe(true)
      }
  })

  it('Texte und Formeln lassen sich setzen', () => {
    for (const t of SAMPLE.filter((_, i) => i % 3 === 0)) {
      const texts = [t.instruction, t.note ?? '', t.resultQuestion ?? '', t.resultText ?? '', t.resultNote ?? '']
      for (const st of t.steps) texts.push(st.question, st.hint, st.explanation.detailed, st.explanation.short, ...st.choices.map((c) => c.content))
      const formulas = t.steps.flatMap((st) => (Array.isArray(st.established) ? st.established : [st.established ?? '']))
      for (const text of texts) {
        expect(text, no(t)).not.toMatch(/undefined|NaN|\[object|null|\s{2}/)
        // eslint-disable-next-line no-control-regex
        expect(text, no(t)).not.toMatch(/[\u0000-\u0008\u000b-\u001f]/)
        for (const paragraph of parseRichText(text)) for (const segment of paragraph) if (segment.kind === 'math') formulas.push(segment.latex)
      }
      for (const tex of new Set(formulas.filter((x) => x.length > 0))) expect(() => katex.renderToString(tex, { throwOnError: true, strict: 'error' }), `${no(t)}: ${tex}`).not.toThrow()
    }
  })
})

describe('Statische Bestimmtheit: Bilder', () => {
  it('Bild und Tragwerk passen zusammen: Stäbe, Lager, Gelenke, Namen, ohne Lasten', () => {
    for (const t of SAMPLE) {
      const b = t.built
      const fig = t.design ? t.resultStatics : t.statics
      expect(fig.loads.length).toBe(0)
      const segs = b.struct.parts.flat()
      const ties = b.struct.links.flatMap((l) => (l.kind === 'stab' ? [[l.a, l.b] as const] : []))
      expect(fig.members.length, no(t)).toBe(segs.length + ties.length)
      expect(fig.supports.map((s) => `${s.kind}@${s.at.x},${s.at.y}`).sort(), no(t)).toEqual(b.struct.supports.map((s) => `${s.kind}@${s.at.x},${s.at.y}`).sort())
      const hinges = b.struct.links.flatMap((l) => (l.kind === 'gelenk' ? [l.at] : [l.a, l.b]))
      expect((fig.hinges ?? []).length, no(t)).toBe(hinges.length)
      for (const h of hinges) expect(fig.hinges!.some((p) => same(p, h)), no(t)).toBe(true)
      b.struct.supports.forEach((s, i) => expect(fig.points.some((p) => p.name === b.supportNames[i] && same(p.at, s.at)), no(t)).toBe(true))
      // Loslager: Richtung im Bild wie in der Rechnung
      for (const s of fig.supports) {
        if (s.kind !== 'los') continue
        const k = b.struct.supports.find((x) => x.kind === 'los' && same(x.at, s.at))!
        if (k.kind === 'los') expect(Math.abs(Math.cos((s.normal * Math.PI) / 180) - k.normal.x / Math.hypot(k.normal.x, k.normal.y)), no(t)).toBeLessThan(1e-9)
      }
    }
  })

  it('„So wackelt es“ nur bei beweglichen Tragwerken, und die Lager halten mit', () => {
    for (const t of SAMPLE) {
      const fig = t.resultStatics
      const moving = t.verdict.kind === 'beweglich' || t.verdict.kind === 'verschieblich'
      expect(fig.wobble !== undefined, no(t)).toBe(moving)
      if (!fig.wobble) continue
      const w = fig.wobble
      // jeder Stab des Tragwerks gehört zu genau einem Teil, Pendelstäbe sind Stäbe mit zwei Teilen
      const owned = w.parts.flatMap((p) => p.members).sort((x, y) => x - y)
      expect(new Set(owned).size, no(t)).toBe(owned.length)
      expect(owned.length + t.built.struct.links.filter((l) => l.kind === 'stab').length, no(t)).toBe(fig.members.length)
      // Ausschlag sichtbar, aber nicht riesig, Drehung höchstens 0,2
      const sizes = w.parts.flatMap((p) => p.members.flatMap((m) => [fig.members[m].a, fig.members[m].b].map((x) => Math.hypot(wobbleAt(p, x, 1).x - x.x, wobbleAt(p, x, 1).y - x.y))))
      expect(Math.max(...sizes), no(t)).toBeGreaterThan(0.15)
      expect(Math.max(...sizes), no(t)).toBeLessThanOrEqual(0.61)
      for (const p of w.parts) expect(Math.abs(p.turn), no(t)).toBeLessThanOrEqual(0.2 + 1e-9)
      // bei kleinem Ausschlag bewegt sich kein Lager in Richtung seiner Kraft, und die Gelenke beider Teile bleiben beisammen
      const e = 1e-4
      for (const s of t.built.struct.supports) {
        const p = wobbleAt(w.parts[s.part], s.at, e)
        const d = { x: (p.x - s.at.x) / e, y: (p.y - s.at.y) / e }
        if (s.kind === 'fest' || s.kind === 'einspannung') expect(Math.hypot(d.x, d.y), no(t)).toBeLessThan(1e-3)
        if (s.kind === 'los') expect(Math.abs(d.x * s.normal.x + d.y * s.normal.y), no(t)).toBeLessThan(1e-3)
        if (s.kind === 'pendel' || s.kind === 'seil') expect(Math.abs(d.x * (s.anchor.x - s.at.x) + d.y * (s.anchor.y - s.at.y)), no(t)).toBeLessThan(1e-3)
        if (s.kind === 'einspannung') expect(Math.abs(w.parts[s.part].turn), no(t)).toBeLessThan(1e-9)
      }
      for (const l of t.built.struct.links)
        if (l.kind === 'gelenk') {
          const p = wobbleAt(w.parts[l.parts[0]], l.at, e)
          const q = wobbleAt(w.parts[l.parts[1]], l.at, e)
          expect(Math.hypot(p.x - q.x, p.y - q.y) / e, no(t)).toBeLessThan(1e-3)
        }
    }
  })

  it('Hilfslinien: Wirkungslinien durch ihren Punkt bzw. die Gerade durch Lager und Gelenk', () => {
    for (const t of SAMPLE) {
      const g = t.resultStatics.guides ?? []
      const v = t.verdict
      expect(g.length > 0, no(t)).toBe(v.kind === 'beweglich' && (v.why === 'punkt' || v.why === 'gerade'))
      if (v.kind === 'beweglich' && v.why === 'punkt') for (const line of g) expect(same(line.b, g[0].b), no(t)).toBe(true)
      if (v.kind === 'beweglich' && v.why === 'gerade') {
        const hinges = t.built.struct.links.flatMap((l) => (l.kind === 'gelenk' ? [l.at] : []))
        expect(collinear([g[0].a, g[0].b, ...hinges.filter((h) => collinear([g[0].a, g[0].b, h]))]), no(t)).toBe(true)
      }
    }
  })
})

describe('Statische Bestimmtheit: Gelenkträger entwerfen (Stufe 5, nur im Lehrbuch)', () => {
  const designs = SAMPLE.filter((t) => t.design !== null)
  it('kommt vor, mit g = a − 3 Gelenken; der richtige Entwurf ist bestimmt, die falschen wackeln bei f = 0', () => {
    expect(designs.length).toBeGreaterThan(25)
    for (const t of designs) {
      const d = t.design!
      expect(t.note, no(t)).toContain('Nur im Lehrbuch')
      expect(d.good.struct.links.length, no(t)).toBe(d.g)
      expect(rankOf(columns(d.good.struct)), no(t)).toBe(3 * d.good.struct.parts.length)
      expect(d.good.analysis.f, no(t)).toBe(0)
      expect(d.bad.length).toBe(3)
      for (const b of d.bad) {
        expect(b.struct.links.length, no(t)).toBe(d.g)
        expect(b.analysis.f, no(t)).toBe(0)
        expect(rankOf(columns(b.struct)), no(t)).toBeLessThan(3 * b.struct.parts.length)
      }
      const lage = t.steps.find((s) => s.id === 'lage')!
      expect(lage.choices.every((c) => c.statics !== undefined), no(t)).toBe(true)
      expect(new Set(lage.choices.map((c) => JSON.stringify(c.statics!.kind === 'planar' ? c.statics!.hinges : null))).size, no(t)).toBe(4)
    }
  })
})

describe('Statische Bestimmtheit: Anschluss und Abwechslung', () => {
  it('Nummern mit Baustein, immer allein, im freien Modus geführt', () => {
    const ref = { level: 2 as Level, seed: blockSeed(BESTIMMT_BLOCK, 4711) }
    expect(formatTaskNumber(ref)).toBe('bestimmt.2-4711')
    expect(parseTaskNumber('bestimmt.2-4711')).toEqual(ref)
    expect(mechTaskBlocks(ref)).toEqual([BESTIMMT_BLOCK])
    expect(hasLagerFreeTask(ref)).toBe(false)
    expect(hasLagerFreeTask({ level: 2, seed: blockSeed('einzelkraft', 4711) })).toBe(true)
    expect(buildMechTask(ref).form.startsWith(`tm-lager|2|${BESTIMMT_BLOCK}|`)).toBe(true)
    for (const level of LEVELS) expect(LAGER_PLAYABLE_COMBOS[level]).toContain(BESTIMMT_BLOCK)
  })

  it('neue Nummer: nur angekreuzte Bausteine, die Bestimmtheit auch allein', () => {
    for (const level of LEVELS) {
      for (let i = 0; i < 20; i++) expect(mechTaskBlocks({ level, seed: nextLagerSeed(level, new Set([BESTIMMT_BLOCK])) })).toEqual([BESTIMMT_BLOCK])
      for (let i = 0; i < 20; i++) expect(mechTaskBlocks({ level, seed: nextLagerSeed(level, new Set(['einzelkraft'])) })).not.toContain(BESTIMMT_BLOCK)
    }
  })

  it('jede Nummer baut eine Aufgabe', () => {
    for (const level of LEVELS) for (let s = 121; s <= 400; s++) expect(() => task(level, s)).not.toThrow()
  })

  // Kennzahlen aus docs/PLAN-M2b.md: unter 200 Aufgaben mindestens 100 Formen, keine öfter als 3 von 100
  it.each(LEVELS)('Stufe %i: mindestens 100 Formen unter 200, keine öfter als 3 %%', (level) => {
    const stats = varietyStats(Array.from({ length: 200 }, (_, i) => task(level, i + 1).form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})
