import { describe, expect, it } from 'vitest'
import type { ArrowGroup, FreeTask } from '../check/freeTask.ts'
import { ERRORS_BY_COURSE } from '../errorCatalog.ts'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import { type Level, blockSeed } from '../tasks/taskNumber.ts'
import { type FArrow, type Joint, wrongVariants } from './freeBody.ts'
import { PARTS_RULES } from './freeBodyParts.ts'
import { PAIR_RULES } from './freeBodyPair.ts'
import { THREE_RULES } from './freeBodyThree.ts'
import { FREI_BLOCK_IDS, type FreiTask, allOf, buildFreiTask } from './freeBodyTasks.ts'
import { prepareFreiFree } from './mechEngine.ts'
import type { Pt } from './planar.ts'
import type { PlanarFigure, PlanarReaction } from './planarFigure.ts'
import { MODELL_FREE_RULES } from './thingFree.ts'
import { MODELL_PARTS_RULES } from './thingParts.ts'
import { MODELL_RULES } from './thingTasks.ts'

// Freischneiden frei, „Pfeile setzen“ (M11 Schritt 2b-2): Gegenprobe mit der Lagertabelle aus docs/MECHANIK.md und der Lage
// im Bild der Aufgabe (unabhängig von der Engine): Die richtige Wahl gibt es in der Leiste, und genau sie (mit jeder erlaubten
// Richtung) gilt als richtig; jede Wahl an einem Anschluss wird wie die Tabelle beurteilt; jeder typische Fehler des
// geführten Modus wird als genau dieser Fehler erkannt; das Bild zeigt genau die gewählten Pfeile, blasse Lager nur dort, und
// springt beim Antippen nicht.

const LEVELS: readonly Level[] = [1, 2, 3]
type Case = { readonly t: FreiTask; readonly free: FreeTask }
const cases = (perCell: number): Case[] =>
  LEVELS.flatMap((level) =>
    FREI_BLOCK_IDS.flatMap((block) =>
      Array.from({ length: perCell }, (_, i) => {
        const ref = { level, seed: blockSeed(block, i + 1) }
        return { t: buildFreiTask(ref), free: prepareFreiFree(ref) }
      }),
    ),
  )
const SAMPLE = cases(40)
const SMALL = cases(12)

const norm = (t: number) => ((Math.round(t) % 360) + 360) % 360
const deg = (x: number, y: number) => norm((Math.atan2(y, x) * 180) / Math.PI)
const same = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6
const unitOf = (theta: number) => ({ x: Math.cos((theta * Math.PI) / 180), y: Math.sin((theta * Math.PI) / 180) })

// ---------------------------------------------------------------- erwartet nach der Lagertabelle

// Was ein Anschluss überträgt (Tabelle in docs/MECHANIK.md), Richtung aus dem Bild der Aufgabe; oneSided: nur in diese
// Richtung (Seil zieht, glatte Berührung drückt); out: Richtung vom Punkt zum Lager (dort steht der Pfeil im Bild)
type Want = {
  readonly name: string
  readonly at: Pt
  readonly kind: string
  readonly forces: readonly number[]
  readonly oneSided: boolean
  readonly moment: boolean
  readonly out: Pt
  readonly rope: boolean
}

function wanted(t: FreiTask): Want[] {
  const fig = t.statics as PlanarFigure
  const nameAt = (p: Pt) => fig.points.find((q) => same(q.at, p))!.name
  const out: Want[] = []
  for (const s of fig.supports) {
    const name = nameAt(s.at)
    const base = { name, at: s.at, rope: s.kind === 'seil', kind: s.kind === 'kontakt' && s.corner ? 'kante' : s.kind }
    if (s.kind === 'fest') out.push({ ...base, forces: [0, 90], oneSided: false, moment: false, out: { x: 0, y: -1 } })
    else if (s.kind === 'einspannung')
      out.push({ ...base, forces: [0, 90], oneSided: false, moment: true, out: s.wall === 'left' ? { x: -1, y: 0 } : s.wall === 'right' ? { x: 1, y: 0 } : { x: 0, y: -1 } })
    else if (s.kind === 'los') out.push({ ...base, forces: [s.normal], oneSided: false, moment: false, out: unitOf(s.normal + 180) })
    else if (s.kind === 'pendel' || s.kind === 'feder' || s.kind === 'seil') {
      const theta = deg(s.anchor.x - s.at.x, s.anchor.y - s.at.y)
      out.push({ ...base, forces: [theta], oneSided: s.kind === 'seil', moment: false, out: unitOf(theta) })
    } else if (s.kind !== 'kontakt') throw new Error(`unbekanntes Lager ${s.kind}`)
    else if (s.corner) {
      // Kante: senkrecht zum Balken, von unten gegen ihn
      const m = fig.members.find((mm) => Math.abs((mm.b.x - mm.a.x) * (s.at.y - mm.a.y) - (mm.b.y - mm.a.y) * (s.at.x - mm.a.x)) < 1e-3)!
      const t0 = deg(-(m.b.y - m.a.y), m.b.x - m.a.x)
      const theta = Math.sin((t0 * Math.PI) / 180) > 0 ? t0 : norm(t0 + 180)
      out.push({ ...base, forces: [theta], oneSided: true, moment: false, out: unitOf(theta + 180) })
    } else out.push({ ...base, forces: [s.normal], oneSided: true, moment: false, out: unitOf(s.normal + 180) })
  }
  // Seil über eine feste Rolle: zieht am Teil zur Rolle hin
  for (const l of fig.loads)
    if (l.kind === 'rope') {
      const theta = deg(l.pulley.x - l.at.x, l.pulley.y - l.at.y)
      out.push({ name: nameAt(l.at), at: l.at, kind: 'rolle', forces: [theta], oneSided: true, moment: false, out: unitOf(theta), rope: true })
    }
  return out.sort((p, q) => p.name.localeCompare(q.name))
}

// Möglichkeit der Leiste und Zustand für eine Kraft in Richtung theta (null, wenn es sie nicht gibt)
function optionFor(g: ArrowGroup, theta: number): { id: string; state: 1 | 2 } | null {
  for (const o of g.options) {
    if (!o.senses) continue
    if (norm(o.senses[0]) === norm(theta)) return { id: o.id, state: 1 }
    if (norm(o.senses[1]) === norm(theta)) return { id: o.id, state: 2 }
  }
  return null
}
const momentId = (g: ArrowGroup) => g.options.find((o) => o.senses === null)!.id

function rightChoice(free: FreeTask, wants: readonly Want[]): Record<string, 0 | 1 | 2> {
  const choice: Record<string, 0 | 1 | 2> = {}
  for (const g of free.arrows!.groups) {
    const w = wants.find((x) => x.name === g.id)!
    for (const theta of w.forces) {
      const o = optionFor(g, theta)!
      choice[o.id] = o.state
    }
    if (w.moment) choice[momentId(g)] = 1
  }
  return choice
}

const groupsOf = (c: Case) => c.free.arrows!.groups
const wantOf = (c: Case, g: ArrowGroup) => wanted(c.t).find((w) => w.name === g.id)!

// Richtung des Teils durch den Punkt (Linie 0 ≤ … < 180), aus den Endpunkten der Teile
function partLine(t: FreiTask, p: Pt): number {
  const m = (t.statics as PlanarFigure).members.find(
    (mm) => Math.abs(Math.hypot(p.x - mm.a.x, p.y - mm.a.y) + Math.hypot(mm.b.x - p.x, mm.b.y - p.y) - Math.hypot(mm.b.x - mm.a.x, mm.b.y - mm.a.y)) < 1e-6,
  )!
  return deg(m.b.x - m.a.x, m.b.y - m.a.y) % 180
}

// Linie, die ein Wort auf einer Kachel meint, aus dem Bild der Aufgabe: waagrecht, senkrecht, ⊥ bzw. ∥ zu Gleitfläche,
// Fläche, Seil, Stütze, Feder oder Teil (null: Moment)
function wordLine(c: Case, w: Want, word: string): number | null {
  if (word === 'waagrecht') return 0
  if (word === 'senkrecht') return 90
  if (word === 'Moment') return null
  const m = /^\$\\(perp|parallel)\$ (.+)$/.exec(word)
  if (!m) throw new Error(`unbekanntes Wort ${word}`)
  const thing = m[2]
  // Richtung des Dings selbst (Linie)
  let along: number
  if (thing === 'Gleitfläche' || thing === 'Fläche') along = (norm(w.forces[0]) + 90) % 180
  else if (thing === 'Seil' || thing === 'Stütze' || thing === 'Feder') along = norm(w.forces[0]) % 180
  else if (thing === 'Balken' || thing === 'Winkel' || thing === 'Mast') along = partLine(c.t, w.at)
  else throw new Error(`unbekanntes Ding ${thing}`)
  return m[1] === 'parallel' ? along : (along + 90) % 180
}

// Passt der genannte Fehler zu dem, was an diesem Anschluss gesetzt ist (Richtungen der Kräfte, Moment)?
function fitsRule(c: Case, w: Want, forces: readonly number[], moment: boolean, rule: string): boolean {
  const n = forces.length
  const one = w.forces.length === 1
  const flipped = n === 1 && forces[0] === norm(w.forces[0] + 180)
  switch (rule) {
    case 'tm-frei-moment':
      return moment && w.kind !== 'einspannung'
    case 'tm-frei-einspannung':
      return w.kind === 'einspannung' && !moment && n >= 2
    case 'tm-frei-vergessen':
      return n < w.forces.length
    case 'tm-frei-zwei':
      return one && n >= 2
    case 'tm-frei-seil-druck':
      return w.rope && flipped
    case 'tm-frei-eigene':
      return !w.rope && w.oneSided && flipped
    case 'tm-frei-rolle':
      return w.kind === 'rolle' && n === 1 && forces[0] === 270
    case 'tm-frei-ecke':
      return n === 1 && ((w.kind === 'kante' && forces[0] % 180 === 90) || (w.kind === 'kontakt' && forces[0] % 180 === (partLine(c.t, w.at) + 90) % 180))
    case 'tm-frei-richtung':
      return one && n === 1 && forces[0] % 180 !== norm(w.forces[0]) % 180
    default:
      return false
  }
}

// ---------------------------------------------------------------- Leiste

describe('Pfeile setzen: Leiste', () => {
  it('Stufe 1 nur der gefragte Anschluss, sonst alle Lager und das Seil über die Rolle; Arbeitsauftrag ohne „Prüfe“', () => {
    for (const c of SAMPLE) {
      const names = groupsOf(c).map((g) => g.id)
      if (c.t.ref.level === 1) {
        expect(names).toHaveLength(1)
        expect(c.free.instruction).toContain(`$${names[0]}$`)
      } else expect(names).toEqual(wanted(c.t).map((w) => w.name))
      expect(c.free.instruction).toMatch(/^Schneide den (Balken|Winkel|Mast)/)
      expect(c.free.arrows!.prompt.length).toBeGreaterThan(20)
    }
  })

  it('an jedem Anschluss waagrecht, senkrecht und Moment, jede Linie nur einmal; erster Sinn nach oben bzw. rechts, bei Seil und glatter Berührung zufällig', () => {
    let oneSided = 0
    let firstRight = 0
    for (const c of SAMPLE)
      for (const g of groupsOf(c)) {
        const w = wantOf(c, g)
        const lines = g.options.filter((o) => o.senses).map((o) => norm(o.senses![0]) % 180)
        expect(lines.slice(0, 2), g.id).toEqual([0, 90])
        expect(new Set(lines).size, g.id).toBe(lines.length)
        expect(lines.length).toBeLessThanOrEqual(5)
        expect(g.options.filter((o) => o.senses === null)).toHaveLength(1)
        expect(new Set(g.options.map((o) => o.id)).size).toBe(g.options.length)
        for (const o of g.options) {
          expect(o.word.length, o.id).toBeGreaterThan(0)
          expect(o.speech).toContain(g.id)
          if (!o.senses) continue
          const [a, b] = o.senses.map(norm)
          expect(norm(b - a)).toBe(180)
          const u = unitOf(a)
          if (!w.oneSided) expect(u.y > 1e-9 || (Math.abs(u.y) < 1e-9 && u.x > 0), `${o.id} ${a}`).toBe(true)
          else if (a % 180 === norm(w.forces[0]) % 180) {
            oneSided++
            if (a === norm(w.forces[0])) firstRight++
          }
        }
      }
    // bei Seil und glatter Berührung ist der erste Pfeil nicht immer schon der richtige
    expect(firstRight / oneSided).toBeGreaterThan(0.3)
    expect(firstRight / oneSided).toBeLessThan(0.7)
  })

  it('die Wörter auf den Kacheln passen zur Lage im Bild (⊥ und ∥ zu Gleitfläche, Fläche, Seil, Stütze, Feder, Balken)', () => {
    for (const c of SAMPLE)
      for (const g of groupsOf(c)) {
        const w = wantOf(c, g)
        for (const o of g.options) {
          const line = wordLine(c, w, o.word)
          if (line === null) expect(o.senses).toBeNull()
          else expect(norm(o.senses![0]) % 180, `${c.t.form} ${o.id} ${o.word}`).toBe(line)
        }
      }
  })

  it('die richtigen Kräfte nach der Tabelle gibt es immer in der Leiste', () => {
    for (const c of SAMPLE)
      for (const g of groupsOf(c)) for (const theta of wantOf(c, g).forces) expect(optionFor(g, theta), `${c.t.form} ${g.id} ${theta}`).not.toBeNull()
  })
})

// ---------------------------------------------------------------- Prüfen

describe('Pfeile setzen: Prüfen', () => {
  it('die Wahl nach der Tabelle ist richtig, mit Erklärung; nichts gesetzt zählt nicht, halb fertig heißt „Bisher richtig“', () => {
    for (const c of SAMPLE) {
      const wants = wanted(c.t)
      const right = rightChoice(c.free, wants)
      const v = c.free.checkArrows!(right)
      expect(v.kind, c.t.form).toBe('correct')
      expect(v.explanation?.detailed.length).toBeGreaterThan(20)
      expect(v.message ?? '').not.toContain('andersherum')
      expect(c.free.checkArrows!({}).kind).toBe('unreadable')
      const groups = groupsOf(c)
      if (groups.length < 2) continue
      // erster Anschluss richtig, die anderen leer
      const first = Object.fromEntries(Object.entries(right).filter(([k]) => k.startsWith(`${groups[0].id}:`)))
      const half = c.free.checkArrows!(first)
      expect(half.kind).toBe('unfinished')
      expect(half.marks).toEqual(groups.map((_, i) => [i > 0]))
      expect(half.message).toContain(`$${groups[1].id}$`)
    }
  })

  it('die Richtung einer Lagerkraft ist frei, ein Seil nur Zug, eine glatte Berührung nur Druck', () => {
    for (const c of SAMPLE) {
      const wants = wanted(c.t)
      const right = rightChoice(c.free, wants)
      for (const g of groupsOf(c)) {
        const w = wantOf(c, g)
        for (const theta of w.forces) {
          const o = optionFor(g, theta)!
          const v = c.free.checkArrows!({ ...right, [o.id]: o.state === 1 ? 2 : 1 })
          if (w.oneSided) {
            expect(v.kind, `${c.t.form} ${g.id}`).toBe('wrong')
            // ein Seil schiebt nicht; ein Pfeil in die Fläche hinein ist die Kraft des Teils auf die Unterlage
            expect(v.error?.id, `${c.t.form} ${g.id}`).toBe(w.rope ? 'tm-frei-seil-druck' : 'tm-frei-eigene')
          } else {
            expect(v.kind, `${c.t.form} ${g.id}`).toBe('correct')
            expect(v.message).toContain('andersherum')
          }
        }
        if (w.moment) expect(c.free.checkArrows!({ ...right, [momentId(g)]: 2 }).kind).toBe('correct')
      }
    }
  })

  it('jede Wahl an einem Anschluss: richtig genau dann, wenn sie zur Tabelle passt; sonst ein Fehler des Freischneidens', () => {
    const rules = new Set(ERRORS_BY_COURSE['tm-frei'].map((r) => r.id))
    for (const c of SMALL) {
      const wants = wanted(c.t)
      const right = rightChoice(c.free, wants)
      groupsOf(c).forEach((g, gi) => {
        const w = wantOf(c, g)
        const ids = g.options.map((o) => o.id)
        const others = Object.fromEntries(Object.entries(right).filter(([k]) => !ids.includes(k)))
        // alle 3^n Wahlen an diesem Anschluss
        const total = 3 ** ids.length
        for (let code = 0; code < total; code++) {
          const pick: Record<string, 0 | 1 | 2> = {}
          let k = code
          for (const id of ids) {
            const s = (k % 3) as 0 | 1 | 2
            k = Math.floor(k / 3)
            if (s > 0) pick[id] = s
          }
          const forces = g.options.flatMap((o) => (o.senses && pick[o.id] ? [norm(o.senses[pick[o.id] - 1])] : []))
          const moment = (pick[momentId(g)] ?? 0) > 0
          const fits =
            moment === w.moment &&
            forces.length === w.forces.length &&
            w.forces.every((wt) => forces.some((f) => (w.oneSided ? f === norm(wt) : f % 180 === norm(wt) % 180)))
          const v = c.free.checkArrows!({ ...others, ...pick })
          if (code === 0) {
            expect(v.kind === 'unfinished' || v.kind === 'unreadable', `${c.t.form} ${g.id} leer`).toBe(true)
            continue
          }
          expect(v.kind, `${c.t.form} ${g.id} ${JSON.stringify(pick)}`).toBe(fits ? 'correct' : 'wrong')
          if (!fits) {
            expect(rules.has(v.error!.id), v.error!.id).toBe(true)
            // der genannte Fehler beschreibt, was gesetzt ist (z. B. „senkrecht nach unten“ nur, wenn der Pfeil nach unten zeigt)
            expect(fitsRule(c, w, forces, moment, v.error!.id), `${c.t.form} ${g.id} ${JSON.stringify(pick)} ${v.error!.id}`).toBe(true)
            // nur der falsche Anschluss ist markiert
            expect(v.marks?.[gi]).toEqual([true])
            expect(v.marks?.filter((m) => m[0])).toHaveLength(1)
          }
        }
      })
    }
  })

  it('jeder typische Fehler des geführten Modus wird als genau dieser Fehler erkannt; alle Fehler kommen vor', () => {
    const seen = new Set<string>()
    for (const c of SAMPLE) {
      const wants = wanted(c.t)
      const right = rightChoice(c.free, wants)
      for (const g of groupsOf(c)) {
        const j = allOf(c.t.scene).find((x) => x.name === g.id) as Joint
        const ids = g.options.map((o) => o.id)
        const others = Object.fromEntries(Object.entries(right).filter(([k]) => !ids.includes(k)))
        for (const variant of wrongVariants(j)) {
          if (variant.keep) continue
          const pick: Record<string, 0 | 1 | 2> = {}
          for (const a of variant.arrows as readonly FArrow[]) {
            if (a.kind === 'moment') pick[momentId(g)] = 1
            else {
              const o = optionFor(g, a.theta)
              expect(o, `${c.t.form} ${g.id} ${variant.rule} ${a.theta}`).not.toBeNull()
              pick[o!.id] = o!.state
            }
          }
          const v = c.free.checkArrows!({ ...others, ...pick })
          expect(v.kind, `${c.t.form} ${g.id} ${variant.rule}`).toBe('wrong')
          expect(v.error?.id, `${c.t.form} ${g.id}`).toBe(variant.rule)
          seen.add(variant.rule)
        }
      }
    }
    // ohne die Fehler an mehreren Teilen: die prüft arrowParts.test.ts (Schritt 2c-3)
    const all = ERRORS_BY_COURSE['tm-frei'].map((r) => r.id).filter((id) => id !== 'tm-frei-lager-bleibt' && id !== 'tm-frei-wertigkeit' && !PARTS_RULES.includes(id) && !THREE_RULES.includes(id) && !PAIR_RULES.includes(id) && !MODELL_RULES.includes(id) && !MODELL_FREE_RULES.includes(id) && !MODELL_PARTS_RULES.includes(id))
    expect([...seen].sort()).toEqual([...all].sort())
  })

  it('jeder Fehler hat „Warum ist das falsch?“ und steht auf einer Lernkarte', () => {
    for (const r of ERRORS_BY_COURSE['tm-frei']) expect(MECH_CARD_LIST.some((card) => card.errors.includes(r.id)), r.id).toBe(true)
    const c = SAMPLE[0]
    const g = groupsOf(c)[0]
    const v = c.free.checkArrows!({ [momentId(g)]: 1 })
    expect(v.error?.why.detailed.length).toBeGreaterThan(40)
  })
})

// ---------------------------------------------------------------- Bild

const thetaOf = (r: PlanarReaction) => (r.kind === 'x' ? 0 : r.kind === 'y' ? 90 : norm(r.theta))

// Läuft vom Punkt aus in diese Richtung (Grad) ein Teil weiter? Aus den Endpunkten der Teile gerechnet
function runsAlong(t: FreiTask, p: Pt, dirDeg: number): boolean {
  const want = norm(dirDeg)
  return t.scene.members.some(([a, b]) => {
    const ab = Math.hypot(b.x - a.x, b.y - a.y)
    const on = Math.abs(Math.hypot(p.x - a.x, p.y - a.y) + Math.hypot(b.x - p.x, b.y - p.y) - ab) < 1e-6
    if (!on) return false
    return (!same(p, b) && deg(b.x - p.x, b.y - p.y) === want) || (!same(p, a) && deg(a.x - p.x, a.y - p.y) === want)
  })
}
// Halbgerade, auf der der Pfeil im Bild steht (vom Punkt aus): ziehend in seiner Richtung, drückend dagegen
const halfOf = (r: PlanarReaction) => (r.kind === 'push' ? norm(r.theta + 180) : norm(r.theta))

describe('Pfeile setzen: Bild', () => {
  it('ohne Pfeile wie das Bild der Aufgabe; mit Pfeilen genau die gewählten, Lager nur dort blass', () => {
    for (const c of SAMPLE) {
      const task = c.t.statics as PlanarFigure
      const empty = c.free.arrows!.figure({}) as PlanarFigure
      expect(empty.reactions).toEqual([])
      expect(empty.ghosts).toEqual([])
      expect(empty.supports).toEqual(task.supports)
      expect(empty.loads).toEqual(task.loads)
      const right = rightChoice(c.free, wanted(c.t))
      const fig = c.free.arrows!.figure(right) as PlanarFigure
      const cut = groupsOf(c).map((g) => g.id)
      const atOf = (name: string) => fig.points.find((p) => p.name === name)!.at
      // genau die gewählten Pfeile, an ihrem Punkt, in ihrer Richtung
      const expectKeys = groupsOf(c).flatMap((g) =>
        g.options.flatMap((o) => {
          const s = right[o.id] ?? 0
          if (s === 0) return []
          const at = atOf(g.id)
          return [o.senses ? `${at.x},${at.y}:${norm(o.senses[s - 1])}` : `${at.x},${at.y}:m${s === 2 ? 'cw' : 'ccw'}`]
        }),
      )
      const keys = fig.reactions!.map((r) => (r.kind === 'm' ? `${r.at.x},${r.at.y}:m${r.cw ? 'cw' : 'ccw'}` : `${r.at.x},${r.at.y}:${thetaOf(r)}`))
      expect(keys.sort()).toEqual(expectKeys.sort())
      // Lager blass genau an den Anschlüssen mit Pfeilen, zusammen alle Lager der Aufgabe
      expect([...fig.supports, ...(fig.ghosts ?? [])].length).toBe(task.supports.length)
      for (const s of fig.ghosts ?? []) expect(cut).toContain(fig.points.find((p) => same(p.at, s.at))!.name)
      for (const s of fig.supports) expect(cut).not.toContain(fig.points.find((p) => same(p.at, s.at))!.name)
      // Seil über die Rolle: blass, sobald dort ein Pfeil steht
      const rope = task.loads.find((l) => l.kind === 'rope')
      if (rope && rope.kind === 'rope') {
        const ropeName = fig.points.find((p) => same(p.at, rope.at))!.name
        const ropeCut = cut.includes(ropeName)
        expect(fig.loads.some((l) => l.kind === 'rope')).toBe(!ropeCut)
        expect((fig.ghostLoads ?? []).some((l) => l.kind === 'rope')).toBe(ropeCut)
      }
    }
  })

  it('jeder Pfeil steht auf der Seite seines Lagers (beim Umdrehen springt er nicht), nie auf dem Teil, mit Platz im Ausschnitt', () => {
    for (const c of SMALL) {
      const wants = wanted(c.t)
      for (const g of groupsOf(c)) {
        const w = wants.find((x) => x.name === g.id)!
        const j = allOf(c.t.scene).find((x) => x.name === g.id)!
        for (const o of g.options) {
          if (!o.senses) continue
          const halves = [1, 2].map((s) => {
            const fig = c.free.arrows!.figure({ [o.id]: s as 1 | 2 }) as PlanarFigure
            const r = fig.reactions!.find((x) => x.kind !== 'm')!
            // Platz im Ausschnitt: derselbe Pfeil steht in reserve
            expect(fig.reserve!.some((q) => same(q.at, r.at) && q.kind === r.kind && norm(q.theta) === norm(r.theta)), `${c.t.form} ${o.id}`).toBe(true)
            return halfOf(r)
          })
          // beim Umdrehen auf derselben Seite
          expect(halves[0], `${c.t.form} ${o.id} springt`).toBe(halves[1])
          const u = unitOf(halves[0])
          const toward = u.x * w.out.x + u.y * w.out.y
          if (Math.abs(toward) > 0.05) {
            // auf der Seite des Lagers, außer dort läuft das Teil weiter (dann gegenüber)
            const side = toward > 0 ? halves[0] : norm(halves[0] + 180)
            expect(halves[0], `${c.t.form} ${o.id}`).toBe(runsAlong(c.t, j.at, side) && !runsAlong(c.t, j.at, side + 180) ? norm(side + 180) : side)
          }
          // nicht auf dem Teil: an einem Ende nie längs des Teils hinein
          if (!j.inner)
            for (const m of c.t.scene.members) {
              const [a, b] = m
              const along = same(a, j.at) ? deg(b.x - a.x, b.y - a.y) : same(b, j.at) ? deg(a.x - b.x, a.y - b.y) : null
              for (const h of halves) if (along !== null) expect(h, `${c.t.form} ${o.id} auf dem Teil`).not.toBe(along)
            }
        }
      }
    }
  })
})

// ---------------------------------------------------------------- Lösungsweg

describe('Pfeile setzen: Lösungsweg', () => {
  it('je Anschluss ein Schritt mit dem richtig freigeschnittenen Ausschnitt, Karten gibt es', () => {
    const cardIds = new Set(MECH_CARD_LIST.map((card) => card.id))
    for (const c of SAMPLE) {
      const steps = c.free.solution!
      expect(steps.map((s) => s.title)).toEqual(groupsOf(c).map((g) => `Freischneiden in $${g.id}$`))
      for (const [i, s] of steps.entries()) {
        const w = wantOf(c, groupsOf(c)[i])
        const answer = s.choices.find((ch) => ch.correct)!
        const fig = answer.statics as PlanarFigure
        const forces = [...(fig.reactions ?? []).filter((r) => r.kind !== 'm').map(thetaOf), ...fig.loads.filter((l) => l.kind === 'force').map((l) => (l.kind === 'force' ? norm(l.theta) : 0))]
        expect(forces.map((f) => (w.oneSided ? f : f % 180)).sort(), s.title).toEqual(w.forces.map((f) => (w.oneSided ? norm(f) : norm(f) % 180)).sort())
        expect((fig.reactions ?? []).some((r) => r.kind === 'm')).toBe(w.moment)
        for (const id of s.cards) expect(cardIds.has(id), id).toBe(true)
      }
    }
  })
})
