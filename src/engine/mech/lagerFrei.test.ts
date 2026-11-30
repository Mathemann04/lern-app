import { describe, expect, it } from 'vitest'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import type { GuidedStep } from '../guided/types.ts'
import { ratToNumber } from '../rational.ts'
import { blockSeed, formatTaskNumber } from '../tasks/taskNumber.ts'
import { ERRORS_BY_COURSE } from '../errorCatalog.ts'
import { LAGER_CUT_RULES, MECH_ERROR_RULES } from './errorRules.ts'
import { MECH_BLOCK_IDS, type FrameTask, buildFrameTask } from './frameTasks.ts'
import { LAGER_BLOCK_IDS, type MechTask, buildLagerTask } from './lagerTasks.ts'
import { type LetterTask, buildLetterTask } from './letterTasks.ts'
import { unknownNames } from './model.ts'
import type { Pt } from './planar.ts'
import type { PlanarFigure, PlanarLoad } from './planarFigure.ts'

// Lagerkräfte ab Stufe 3 beginnen mit dem Freischneiden (M11 Schritt 2d-3): Das richtige Freikörperbild hat genau die
// Unbekannten der Rechnung in ihren angenommenen Richtungen (Stufe 4 im Gleichgewicht mit den Werten der Lösung, eigene
// Rechnung), alle Lasten und kein Lager; jedes falsche Bild unterscheidet sich physikalisch vom richtigen und zeigt den Fehler,
// den es nennt; Winkel und Steigungsdreiecke passen zur Richtung der Pfeile.

type AnyTask = MechTask | FrameTask | LetterTask
const lager = (block: (typeof LAGER_BLOCK_IDS)[number], level: 1 | 2 | 3, s: number) => buildLagerTask({ level, seed: blockSeed(block, s) })
const S3: MechTask[] = LAGER_BLOCK_IDS.flatMap((b) => Array.from({ length: 40 }, (_, i) => lager(b, 3, i + 1)))
const S4: FrameTask[] = MECH_BLOCK_IDS.flatMap((b) => Array.from({ length: 25 }, (_, i) => buildFrameTask({ level: 4, seed: blockSeed(b, i + 1) })))
const S5: LetterTask[] = MECH_BLOCK_IDS.flatMap((b) => Array.from({ length: 15 }, (_, i) => buildLetterTask({ level: 5, seed: blockSeed(b, i + 1) })))
const ALL: AnyTask[] = [...S3, ...S4, ...S5]

const tag = (t: AnyTask) => formatTaskNumber(t.ref)
const cutOf = (t: AnyTask): GuidedStep => t.steps[0]
const correctFig = (st: GuidedStep) => st.choices.find((c) => c.correct)!.statics as PlanarFigure
const rad = (deg: number) => (deg * Math.PI) / 180
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps
const samePt = (a: Pt, b: Pt) => near(a.x, b.x) && near(a.y, b.y)
const key = (p: Pt) => `${Math.round(p.x * 1000)}|${Math.round(p.y * 1000)}`
const deg = (t: number) => ((Math.round(t) % 360) + 360) % 360

// Punkte, an denen nur eine Richtung zählt: Seil als Lager (zieht nur); das Seil über die Rolle zieht als Last G
function seilPoints(t: AnyTask): Pt[] {
  if (t.statics.kind !== 'planar') return []
  return t.statics.supports.filter((s) => s.kind === 'seil').map((s) => s.at)
}

// was ein Bild physikalisch zeigt, unabhängig von der Engine: je Punkt die Kräfte (zwei nicht parallele spannen die Ebene auf,
// sonst die Wirkungslinie, am Seil die Richtung) und Momente; Lasten mit Richtung; ob Lager stehen
function signature(fig: PlanarFigure, oneSided: readonly Pt[]): string {
  const at = new Map<string, { lines: Set<number>; dirs: number[]; forces: number; moments: number }>()
  for (const r of fig.reactions ?? []) {
    const k = key(r.at)
    const e = at.get(k) ?? { lines: new Set<number>(), dirs: [], forces: 0, moments: 0 }
    if (r.kind === 'm') e.moments++
    else {
      e.forces++
      e.lines.add(deg(r.theta) % 180)
      e.dirs.push(deg(r.theta))
    }
    at.set(k, e)
  }
  const points = [...at]
    .map(([k, e]) => {
      const one = oneSided.some((p) => key(p) === k)
      const f = e.lines.size >= 2 ? `ebene${e.forces}` : one ? e.dirs.sort().join(',') : [...e.lines].map((l) => `L${l}`).join(',') + `x${e.forces}`
      return `${k}:${f}:m${e.moments}`
    })
    .sort()
  const loads = fig.loads.map((l) => (l.kind === 'force' || l.kind === 'rope' ? `${l.kind}${l.label}@${key(l.at)}:${deg(l.theta)}` : l.kind === 'moment' ? `M${l.label}` : `q${l.x1}-${l.x2}`)).sort()
  return `${points.join(';')}|${loads.join(';')}|${fig.supports.length}`
}

describe('Lagerkräfte: Freischneiden vorweg (Schritt 2d-3)', () => {
  it('Stufen 3 bis 5 beginnen mit dem Freischneiden, Stufen 1 und 2 nicht', () => {
    for (const t of ALL) expect(cutOf(t).id, tag(t)).toBe('frei')
    for (const level of [1, 2] as const)
      for (const b of LAGER_BLOCK_IDS) for (let s = 1; s <= 10; s++) expect(lager(b, level, s).steps.some((st) => st.id === 'frei')).toBe(false)
  })

  it('der Schritt: vier Bilder untereinander, eins richtig, falsche mit Fehler und Text, Karten vorhanden', () => {
    const rules = new Set(MECH_ERROR_RULES.map((r) => r.id))
    const cards = new Set(MECH_CARD_LIST.map((c) => c.id))
    for (const t of ALL) {
      const st = cutOf(t)
      const onCards = new Set(MECH_CARD_LIST.filter((c) => st.cards.includes(c.id)).flatMap((c) => c.errors))
      expect(st.choices, tag(t)).toHaveLength(4)
      expect(st.pictureColumns).toBe(1)
      expect(st.choices.filter((c) => c.correct)).toHaveLength(1)
      expect(new Set(st.choices.map((c) => c.content)).size).toBe(4)
      for (const c of st.choices) {
        const fig = c.statics as PlanarFigure
        expect(fig.kind).toBe('planar')
        expect(fig.compact).toBe(true)
        expect(fig.dimsX).toEqual([])
      }
      for (const c of st.choices.filter((x) => !x.correct)) {
        expect(rules.has(c.errorRuleId!), c.errorRuleId).toBe(true)
        expect(c.errorRuleId!.startsWith('tm-frei-')).toBe(true)
        expect(c.whyWrong?.detailed.length).toBeGreaterThan(30)
        // jeder Fehler des Schritts steht auf einer seiner Karten
        expect(onCards.has(c.errorRuleId!), c.errorRuleId).toBe(true)
      }
      for (const c of st.cards) expect(cards.has(c), c).toBe(true)
      expect(t.cards).toContain('tm-freischneiden')
    }
  })

  it('richtiges Bild: genau die Unbekannten der Rechnung, alle Lasten, kein Lager, das Seil über die Rolle durchgeschnitten', () => {
    for (const t of ALL) {
      const fig = correctFig(cutOf(t))
      expect(fig.supports, tag(t)).toEqual([])
      const labels = (fig.reactions ?? []).map((r) => r.label).sort()
      const expected =
        'beam' in t
          ? Object.values(unknownNames(t.beam.supports)).sort()
          : 'solution' in t
            ? t.solution.unknowns.map((u) => u.name).sort()
            : t.unknowns.map((u) => u.name).sort()
      if ('beam' in t && t.beam.supports.kind === 'festlos') expect(labels).toEqual([`F_{${t.beam.supports.fest.name}x}`, `F_{${t.beam.supports.fest.name}y}`, `F_${t.beam.supports.los.name}`].sort())
      else expect(labels, tag(t)).toEqual(expected)
      // Lasten wie im Bild der Aufgabe, das Seil über die Rolle als Kraft G in Seilrichtung
      const task = t.statics as PlanarFigure | MechTask['statics']
      const taskLoads = task.loads
      expect(fig.loads).toHaveLength(taskLoads.length)
      for (const l of fig.loads) expect(l.kind).not.toBe('rope')
      if (task.kind === 'planar')
        task.loads.forEach((l, i) => {
          const c = fig.loads[i]
          if (l.kind === 'rope') {
            expect(c).toMatchObject({ kind: 'force', label: l.label, at: l.at })
            if (c.kind === 'force') expect(near(c.theta, l.theta, 1e-4), tag(t)).toBe(true)
          } else expect(c).toEqual(l)
        })
    }
  })

  it('Stufe 3: Festlager mit zwei Kräften in Achsrichtung, Loslager drückt von unten, Einspannung mit Moment', () => {
    for (const t of S3) {
      const r = correctFig(cutOf(t)).reactions ?? []
      const s = t.beam.supports
      const at = (x: number, kind: string, label: string) => r.find((q) => near(q.at.x, x) && near(q.at.y, 0) && q.kind === kind && q.label === label)
      if (s.kind === 'festlos') {
        const xf = ratToNumber(s.fest.x)
        const xl = ratToNumber(s.los.x)
        expect(at(xf, 'x', `F_{${s.fest.name}x}`), tag(t)).toBeDefined()
        expect(at(xf, 'y', `F_{${s.fest.name}y}`)).toBeDefined()
        expect(at(xl, 'push', `F_${s.los.name}`)?.theta).toBe(90)
      } else {
        const x = ratToNumber(s.x)
        for (const [kind, label] of [
          ['x', `F_{${s.name}x}`],
          ['y', `F_{${s.name}y}`],
          ['m', `M_${s.name}`],
        ])
          expect(at(x, kind, label), `${tag(t)} ${label}`).toBeDefined()
      }
    }
  })

  it('Stufe 4: Pfeile wie die Unbekannten angenommen, mit den Werten der Lösung im Gleichgewicht (eigene Rechnung)', () => {
    for (const t of S4) {
      const fig = correctFig(cutOf(t))
      const value = new Map(t.solution.unknowns.map((u, i) => [u.name, t.solution.values[i]]))
      let fx = 0
      let fy = 0
      let m = 0
      const add = (p: Pt, f: number, theta: number) => {
        const ux = Math.cos(rad(theta))
        const uy = Math.sin(rad(theta))
        fx += f * ux
        fy += f * uy
        m += p.x * f * uy - p.y * f * ux
      }
      for (const r of fig.reactions ?? []) {
        const u = t.solution.unknowns.find((x) => x.name === r.label)!
        const v = value.get(r.label)!
        if (r.kind === 'm') {
          expect(u.kind).toBe('m')
          m += v
          continue
        }
        expect(samePt(r.at, u.at), tag(t)).toBe(true)
        if (u.kind === 'along') {
          expect(r.kind).toBe(u.support.kind === 'los' ? 'push' : 'pull')
          expect(near(r.theta, u.dir.theta)).toBe(true)
        } else expect(r.kind).toBe(u.kind === 'fx' ? 'x' : 'y')
        add(r.at, v, r.theta)
      }
      for (const l of t.frame.loads) {
        if (l.kind === 'moment') m += l.m
        else if (l.kind === 'line') {
          const len = l.x2 - l.x1
          const force = l.shape === 'rect' ? l.q0 * len : (l.q0 * len) / 2
          const x = l.shape === 'rect' ? (l.x1 + l.x2) / 2 : l.shape === 'rise' ? l.x2 - len / 3 : l.x1 + len / 3
          add({ x, y: l.y }, force, 270)
        } else {
          // die Richtung der Last aus dem Freikörperbild (beim Seil über die Rolle: durchgeschnitten)
          const shown = fig.loads.find((q) => q.kind === 'force' && samePt(q.at, l.at) && q.label === l.name) as Extract<PlanarLoad, { kind: 'force' }>
          add(l.at, l.magnitude, shown.theta)
        }
      }
      const scale = Math.max(1, ...t.solution.values.map(Math.abs))
      expect(Math.abs(fx) / scale, tag(t)).toBeLessThan(1e-6)
      expect(Math.abs(fy) / scale).toBeLessThan(1e-6)
      expect(Math.abs(m) / scale).toBeLessThan(1e-6)
    }
  })

  it('Stufe 5: Pfeile in der angenommenen Richtung der Unbekannten (Loslager drückt, Pendelstütze und Seil ziehen)', () => {
    for (const t of S5) {
      const fig = correctFig(cutOf(t))
      for (const r of fig.reactions ?? []) {
        const u = t.unknowns.find((x) => x.name === r.label)!
        if (u.kind === 'm') expect(r.kind).toBe('m')
        else if (u.kind === 'fx' || u.kind === 'fy') {
          expect(r.kind).toBe(u.kind === 'fx' ? 'x' : 'y')
          expect(deg(r.theta)).toBe(u.kind === 'fx' ? 0 : 90)
        } else {
          expect(r.kind, tag(t)).toBe(u.support.kind === 'los' ? 'push' : 'pull')
          // Richtung aus den genauen Anteilen der Unbekannten (das Bild ist nur gleichmäßig gestreckt)
          const ux = ratToNumber(u.dir!.ux)
          const uy = ratToNumber(u.dir!.uy)
          expect(near(Math.cos(rad(r.theta)), ux / Math.hypot(ux, uy), 1e-6) && near(Math.sin(rad(r.theta)), uy / Math.hypot(ux, uy), 1e-6), `${tag(t)} ${r.label}`).toBe(true)
        }
      }
    }
  })

  it('die Fehler des Schritts stehen im Katalog der Lagerkräfte (Fortschritt)', () => {
    const lagerCatalog = new Set(ERRORS_BY_COURSE['tm-lager'].map((e) => e.id))
    const used = new Set(ALL.flatMap((t) => cutOf(t).choices.flatMap((c) => (c.errorRuleId ? [c.errorRuleId] : []))))
    for (const id of used) {
      expect(LAGER_CUT_RULES, id).toContain(id)
      expect(lagerCatalog.has(id), id).toBe(true)
    }
    expect([...used].sort()).toEqual([...LAGER_CUT_RULES].sort())
  })

  it('falsche Bilder: physikalisch verschieden vom richtigen und voneinander, zeigen den genannten Fehler', () => {
    const seen = new Set<string>()
    for (const t of ALL) {
      const st = cutOf(t)
      const one = seilPoints(t)
      const right = correctFig(st)
      const rightSig = signature(right, one)
      const sigs = new Set([rightSig])
      for (const c of st.choices.filter((x) => !x.correct)) {
        const fig = c.statics as PlanarFigure
        const sig = signature(fig, one)
        expect(sigs.has(sig), `${tag(t)}: ${c.content}`).toBe(false)
        sigs.add(sig)
        seen.add(c.errorRuleId!)
        const r = right.reactions ?? []
        const w = fig.reactions ?? []
        const moments = (xs: typeof r) => xs.filter((x) => x.kind === 'm').length
        const forcesAt = (xs: typeof r, p: Pt) => xs.filter((x) => x.kind !== 'm' && samePt(x.at, p)).length
        const g = (f: PlanarFigure) => f.loads.filter((l): l is Extract<PlanarLoad, { kind: 'force' }> => l.kind === 'force' && l.label === 'G')
        switch (c.errorRuleId) {
          case 'tm-frei-lager-bleibt':
            expect(fig.supports.length).toBeGreaterThan(0)
            break
          case 'tm-frei-vergessen':
            expect(fig.loads.length + w.length).toBeLessThan(right.loads.length + r.length)
            break
          case 'tm-frei-moment':
            expect(moments(w)).toBe(moments(r) + 1)
            break
          case 'tm-frei-einspannung':
            expect(moments(r)).toBe(1)
            expect(moments(w)).toBe(0)
            break
          case 'tm-frei-zwei':
            expect(r.some((x) => forcesAt(r, x.at) === 1 && forcesAt(w, x.at) === 2), tag(t)).toBe(true)
            break
          case 'tm-frei-richtung':
            // gleich viele Kräfte, eine auf einer anderen Wirkungslinie
            expect(w.length).toBe(r.length)
            expect(w.some((x) => x.kind !== 'm' && !r.some((y) => y.kind !== 'm' && samePt(x.at, y.at) && deg(x.theta) % 180 === deg(y.theta) % 180)), tag(t)).toBe(true)
            break
          case 'tm-frei-seil-druck': {
            // Seil als Lager oder Seil über die Rolle: dieselbe Wirkungslinie, umgedreht
            const flipped = w.some((x) => r.some((y) => y.label === x.label && samePt(x.at, y.at) && deg(x.theta) === deg(y.theta + 180)))
            const gFlipped = g(fig).some((x) => g(right).some((y) => samePt(x.at, y.at) && deg(x.theta) === deg(y.theta + 180)))
            expect(flipped || gFlipped, tag(t)).toBe(true)
            break
          }
          case 'tm-frei-rolle':
            expect(g(fig).some((x) => deg(x.theta) === 270)).toBe(true)
            expect(g(right).some((x) => deg(x.theta) === 270)).toBe(false)
            break
          default:
            throw new Error(`unerwarteter Fehler ${c.errorRuleId}`)
        }
      }
    }
    // alle typischen Fehler beim Freischneiden eines Teils kommen vor
    for (const id of ['tm-frei-lager-bleibt', 'tm-frei-vergessen', 'tm-frei-moment', 'tm-frei-einspannung', 'tm-frei-zwei', 'tm-frei-richtung', 'tm-frei-seil-druck', 'tm-frei-rolle'])
      expect(seen.has(id), id).toBe(true)
  })

  it('Winkel und Steigungsdreiecke passen zur Richtung des Pfeils', () => {
    let slopes = 0
    let angles = 0
    for (const t of ALL)
      for (const c of cutOf(t).choices) {
        const fig = c.statics as PlanarFigure
        const arrows = [...(fig.reactions ?? []).filter((r) => r.kind !== 'm'), ...fig.loads.filter((l) => l.kind === 'force')]
        for (const a of arrows) {
          if (!a.angle) continue
          const ux = Math.abs(Math.cos(rad(a.theta)))
          const uy = Math.abs(Math.sin(rad(a.theta)))
          if (a.angle.slope) {
            slopes++
            const s = a.angle.slope
            expect(near(ux * s.v, uy * s.h), `${tag(t)} ${a.label}: ${a.theta}° mit ${s.h}:${s.v}`).toBe(true)
          } else {
            angles++
            // spitzer Winkel zur Waagrechten bzw. Senkrechten
            const toH = (Math.atan2(uy, ux) * 180) / Math.PI
            expect(near(a.angle.ref === 'h' ? toH : 90 - toH, a.angle.deg, 1e-4), `${tag(t)} ${a.label}`).toBe(true)
          }
        }
      }
    expect(slopes).toBeGreaterThan(20)
    expect(angles).toBeGreaterThan(20)
  })

  it('Texte: Lager in der Reihenfolge ihrer Namen, Erklärung nennt alle Unbekannten', () => {
    for (const t of ALL) {
      const st = cutOf(t)
      const right = st.choices.find((c) => c.correct)!.content
      expect(right.indexOf('in $A$'), tag(t)).toBeLessThan(right.indexOf('in $B$') === -1 ? Infinity : right.indexOf('in $B$'))
      for (const r of correctFig(st).reactions ?? []) expect(st.explanation.detailed, tag(t)).toContain(`$${r.label}$`)
      expect(st.question).toContain('Freikörperbild')
    }
  })

  it('die falschen Bilder wechseln von Aufgabe zu Aufgabe', () => {
    const sets = new Set(S3.map((t) => cutOf(t).choices.filter((c) => !c.correct).map((c) => c.errorRuleId).sort().join(',')))
    expect(sets.size).toBeGreaterThan(5)
  })
})
