import { describe, expect, it } from 'vitest'
import type { ArrowGroup, FreeTask } from '../check/freeTask.ts'
import { type Level, blockSeed } from '../tasks/taskNumber.ts'
import { type FArrow, wrongVariants } from './freeBody.ts'
import type { PairTask } from './freeBodyPair.ts'
import type { PartsTask } from './freeBodyParts.ts'
import type { ThreeTask } from './freeBodyThree.ts'
import { buildFrei, prepareFreiFree } from './mechEngine.ts'
import type { Pt } from './planar.ts'
import type { PlanarFigure, PlanarSupport } from './planarFigure.ts'

// Freischneiden frei an mehreren Teilen (M11 Schritt 2c-3): Gegenprobe mit der Lagertabelle aus docs/MECHANIK.md und der Lage
// im Bild der Aufgabe (unabhängig von der Engine): an Lagern wie in den Stufen 1 bis 3, im Gelenk zwei Kräfte ohne Moment und an
// den beiden Teilen gegengleich, zwischen zwei Walzen eine Kraft auf der Linie durch beide Mittelpunkte, die jede Walze in sich
// hineindrückt, im Seil zwischen den Schenkeln eine Kraft, die jeden Schenkel zum anderen zieht. Die richtige Wahl gilt (mit
// jeder erlaubten Richtung), jeder typische Fehler wird als genau dieser erkannt, und das Bild zeigt die gewählten Pfeile.

type AnyTask = PartsTask | ThreeTask | PairTask
type Kind = 'teile' | 'kette' | 'walzen' | 'leiter'
type Case = { readonly t: AnyTask; readonly free: FreeTask; readonly kind: Kind; readonly label: string }

const kindOf = (t: AnyTask): Kind => ('partsScene' in t ? 'teile' : 'threeScene' in t ? 'kette' : t.pairScene.plan)

function makeCases(): Case[] {
  const out: Case[] = []
  const add = (level: Level, block: string, i: number) => {
    const ref = { level, seed: blockSeed(block, i) }
    const t = buildFrei(ref) as AnyTask
    out.push({ t, free: prepareFreiFree(ref), kind: kindOf(t), label: `${level}-${ref.seed} ${t.form}` })
  }
  for (const level of [4, 5] as const) {
    for (let i = 1; i <= 50; i++) add(level, 'gelenke', i)
    for (const block of ['lagerarten', 'seilefedern', 'kontakt']) for (let i = 1; i <= 8; i++) add(level, block, i)
  }
  return out
}
const CASES = makeCases()

const norm = (t: number) => ((Math.round(t) % 360) + 360) % 360
const deg = (x: number, y: number) => norm((Math.atan2(y, x) * 180) / Math.PI)
const same = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6
const unitOf = (theta: number) => ({ x: Math.cos((theta * Math.PI) / 180), y: Math.sin((theta * Math.PI) / 180) })

// ---------------------------------------------------------------- erwartet nach der Lagertabelle und dem Bild der Aufgabe

// forces: richtige Kräfte (Grad); oneSided: nur in diese Richtung; moment: mit Moment; hinge: Gelenk (Richtung frei, am
// anderen Teil gegengleich)
type Want = { readonly forces: readonly number[]; readonly oneSided: boolean; readonly moment: boolean; readonly hinge: boolean }

const sceneOf = (c: Case) => c.t.statics as PlanarFigure
const nameAt = (fig: PlanarFigure, p: Pt) => fig.points.find((q) => same(q.at, p))!.name

function supportWant(fig: PlanarFigure, s: PlanarSupport): Want {
  const base = { oneSided: false, moment: false, hinge: false }
  if (s.kind === 'fest') return { ...base, forces: [0, 90] }
  if (s.kind === 'einspannung') return { ...base, forces: [0, 90], moment: true }
  if (s.kind === 'los') return { ...base, forces: [s.normal] }
  if (s.kind === 'pendel' || s.kind === 'feder' || s.kind === 'seil') return { ...base, forces: [deg(s.anchor.x - s.at.x, s.anchor.y - s.at.y)], oneSided: s.kind === 'seil' }
  if (s.kind !== 'kontakt') throw new Error(`unbekanntes Lager ${s.kind}`)
  if (s.corner) {
    const m = fig.members.find((mm) => Math.abs((mm.b.x - mm.a.x) * (s.at.y - mm.a.y) - (mm.b.y - mm.a.y) * (s.at.x - mm.a.x)) < 1e-3)!
    const t0 = deg(-(m.b.y - m.a.y), m.b.x - m.a.x)
    return { ...base, forces: [Math.sin((t0 * Math.PI) / 180) > 0 ? t0 : norm(t0 + 180)], oneSided: true }
  }
  return { ...base, forces: [s.normal], oneSided: true }
}

// Was in einer Gruppe richtig ist: Lager aus der Lagertabelle, Verbindungen aus dem Bild (Gelenkringe, Walzen, Seil)
function wantOf(c: Case, g: ArrowGroup): Want {
  const fig = sceneOf(c)
  if (!g.id.includes('@')) {
    const s = fig.supports.find((x) => nameAt(fig, x.at) === g.id)!
    return supportWant(fig, s)
  }
  const [name, partText] = g.id.split('@')
  const part = Number(partText)
  if ((fig.hinges ?? []).some((h) => nameAt(fig, h) === name)) return { forces: [0, 90], oneSided: false, moment: false, hinge: true }
  const discs = [...(fig.discs ?? [])].sort((a, b) => a.c.y - b.c.y)
  if (discs.length === 2) {
    // untere Walze ist Teil 0: Die andere Walze drückt sie von ihrem Mittelpunkt weg
    const own = discs[part]
    const other = discs[1 - part]
    return { forces: [deg(own.c.x - other.c.x, own.c.y - other.c.y)], oneSided: true, moment: false, hinge: false }
  }
  const tie = (fig.ties ?? [])[0]
  const p = fig.points.find((q) => q.name === name && (same(q.at, tie.a) || same(q.at, tie.b)))!.at
  const to = same(p, tie.a) ? tie.b : tie.a
  return { forces: [deg(to.x - p.x, to.y - p.y)], oneSided: true, moment: false, hinge: false }
}

function optionFor(g: ArrowGroup, theta: number): { id: string; state: 1 | 2 } | null {
  for (const o of g.options) {
    if (!o.senses) continue
    if (norm(o.senses[0]) === norm(theta)) return { id: o.id, state: 1 }
    if (norm(o.senses[1]) === norm(theta)) return { id: o.id, state: 2 }
  }
  return null
}
const momentId = (g: ArrowGroup) => g.options.find((o) => o.senses === null)!.id
const groupsOf = (c: Case) => c.free.arrows!.groups
const partOf = (g: ArrowGroup) => (g.id.includes('@') ? Number(g.id.split('@')[1]) : null)

// richtige Wahl einer Gruppe; Gelenk am Teil mit der kleineren Nummer in Achsrichtung (flip: andersherum)
function pickFor(c: Case, g: ArrowGroup, flip = false): Record<string, 1 | 2> {
  const w = wantOf(c, g)
  const pick: Record<string, 1 | 2> = {}
  let forces = w.forces
  if (w.hinge) {
    const name = g.id.split('@')[0]
    const parts = groupsOf(c)
      .filter((x) => x.id.startsWith(`${name}@`))
      .map((x) => partOf(x)!)
    const first = partOf(g) === Math.min(...parts)
    forces = first !== flip ? [0, 90] : [180, 270]
  }
  for (const theta of forces) {
    const o = optionFor(g, theta)
    expect(o, `${c.label} ${g.id} ${theta}`).not.toBeNull()
    pick[o!.id] = o!.state
  }
  if (w.moment) pick[momentId(g)] = 1
  return pick
}

const rightChoice = (c: Case, flipHinges = false) => Object.assign({}, ...groupsOf(c).map((g) => pickFor(c, g, flipHinges))) as Record<string, 0 | 1 | 2>
const without = (choice: Record<string, 0 | 1 | 2>, g: ArrowGroup) => Object.fromEntries(Object.entries(choice).filter(([k]) => !g.options.some((o) => o.id === k)))
const linkGroups = (c: Case, test: (w: Want) => boolean) => groupsOf(c).filter((g) => g.id.includes('@') && test(wantOf(c, g)))
// anderes Schnittufer derselben Verbindung: im Gelenk gleicher Name, sonst die einzige andere Verbindung ohne Gelenk (das Seil der
// Stehleiter heißt an den Schenkeln C und D)
const partnerOf = (c: Case, g: ArrowGroup) =>
  wantOf(c, g).hinge
    ? groupsOf(c).find((x) => x.id !== g.id && x.id.includes('@') && x.id.split('@')[0] === g.id.split('@')[0])!
    : groupsOf(c).find((x) => x.id !== g.id && x.id.includes('@') && !wantOf(c, x).hinge)!

// ---------------------------------------------------------------- Tests

describe('Freischneiden frei an mehreren Teilen (Schritt 2c-3)', () => {
  it('es gibt alle vier Arten: zwei Teile, drei Teile, Walzen, Stehleiter', () => {
    const kinds = new Set(CASES.map((c) => c.kind))
    expect([...kinds].sort()).toEqual(['kette', 'leiter', 'teile', 'walzen'])
    expect(CASES.filter((c) => c.kind === 'kette' && 'threeScene' in c.t && c.t.threeScene.span !== null).length).toBeGreaterThan(3)
  })

  it('Leiste: je Teil eine Überschrift, je Lager eine Gruppe, je Verbindung zwei, gleiche Kacheln je Art', () => {
    for (const c of CASES) {
      const fig = sceneOf(c)
      const groups = groupsOf(c)
      const sections = groups.map((g) => g.section)
      const partCount = c.kind === 'kette' ? 3 : 2
      // Überschriften der Reihe nach, jede in einem Stück
      expect(new Set(sections).size, c.label).toBe(partCount)
      expect(sections.filter((s, i) => s !== sections[i - 1]).length, c.label).toBe(partCount)
      const links = (fig.hinges ?? []).length + ((fig.discs ?? []).length === 2 ? 1 : 0) + (fig.ties ?? []).length
      expect(groups.length, c.label).toBe(fig.supports.length + 2 * links)
      for (const g of groups) {
        // immer waagrecht, senkrecht und Moment; Gelenk nur diese drei
        const words = g.options.map((o) => o.word)
        expect(words.slice(0, 2), `${c.label} ${g.id}`).toEqual(['waagrecht', 'senkrecht'])
        expect(words.at(-1), `${c.label} ${g.id}`).toBe('Moment')
        if (wantOf(c, g).hinge) expect(words.length).toBe(3)
        // die Wörter der schrägen Kacheln passen zur Lage im Bild
        const w = wantOf(c, g)
        for (const o of g.options) {
          if (o.word.includes('Berührfläche')) {
            const line = norm(o.senses![0]) % 180
            const along = norm(w.forces[0]) % 180
            expect(o.word.includes('perp') ? line : (line + 90) % 180, `${c.label} ${g.id}`).toBe(along)
          }
          if (g.id.includes('@') && o.word.includes('Seil')) {
            const line = norm(o.senses![0]) % 180
            expect(o.word.includes('parallel') ? line : (line + 90) % 180, `${c.label} ${g.id}`).toBe(norm(w.forces[0]) % 180)
          }
        }
      }
    }
  })

  it('richtig gesetzt gilt, auch mit umgedrehten Gelenkkräften und andersherum angenommenen Lagerkräften', () => {
    for (const c of CASES) {
      const v = c.free.checkArrows!(rightChoice(c))
      expect(v.kind, `${c.label} ${v.message ?? ''} ${v.error?.id ?? ''}`).toBe('correct')
      expect(v.explanation!.detailed.length, c.label).toBeGreaterThan(40)
      expect(c.free.checkArrows!(rightChoice(c, true)).kind, c.label).toBe('correct')
      // Lager mit zwei möglichen Richtungen andersherum: erlaubt, mit Satz dazu
      const flipped = { ...rightChoice(c) }
      let turned = false
      for (const g of groupsOf(c)) {
        const w = wantOf(c, g)
        if (g.id.includes('@') || w.oneSided) continue
        for (const o of g.options) if (o.senses && flipped[o.id]) flipped[o.id] = flipped[o.id] === 1 ? 2 : 1
        turned = true
      }
      const vf = c.free.checkArrows!(flipped)
      expect(vf.kind, c.label).toBe('correct')
      if (turned) expect(vf.message, c.label).toMatch(/andersherum angenommen/)
    }
  })

  it('Gelenk: Moment, eine Kraft vergessen, gleich gerichtet (auch nur waagrecht oder senkrecht), nur an einem Teil', () => {
    let n = 0
    for (const c of CASES)
      for (const g of linkGroups(c, (w) => w.hinge)) {
        const right = rightChoice(c)
        const h = g.options.find((o) => o.word === 'waagrecht')!.id
        const vv = g.options.find((o) => o.word === 'senkrecht')!.id
        const flip = (id: string) => (right[id] === 1 ? 2 : 1)
        const cases: [Record<string, 0 | 1 | 2>, string][] = [
          [{ ...right, [momentId(g)]: 1 }, 'tm-frei-gelenk-moment'],
          [without(right, g), 'tm-frei-ein-teil'],
          [{ ...without(right, g), [h]: right[h] }, 'tm-frei-vergessen'],
          [{ ...right, [h]: flip(h), [vv]: flip(vv) }, 'tm-frei-gleich'],
          [{ ...right, [h]: flip(h) }, 'tm-frei-gleich'],
          [{ ...right, [vv]: flip(vv) }, 'tm-frei-gleich'],
        ]
        for (const [choice, rule] of cases) {
          const v = c.free.checkArrows!(choice)
          expect(v.kind, `${c.label} ${g.id} ${rule}`).toBe('wrong')
          expect(v.error?.id, `${c.label} ${g.id} ${rule} ${v.message}`).toBe(rule)
        }
        // gleich gerichtet: beide Schnittufer markiert, in einem Satz
        const same = c.free.checkArrows!({ ...right, [h]: flip(h) })
        const idx = groupsOf(c).indexOf(g)
        const pidx = groupsOf(c).indexOf(partnerOf(c, g))
        expect(same.marks![idx][0] && same.marks![pidx][0], c.label).toBe(true)
        expect(same.message, c.label).toMatch(/an beiden/)
        n++
      }
    expect(n).toBeGreaterThan(100)
  })

  it('Walzen: Berührkraft nicht durch die Mittelpunkte, zieht, gleich gerichtet, zwei Kräfte, Moment', () => {
    let n = 0
    for (const c of CASES.filter((x) => x.kind === 'walzen'))
      for (const g of linkGroups(c, (w) => !w.hinge)) {
        const right = rightChoice(c)
        const w = wantOf(c, g)
        const rest = without(right, g)
        const at = (theta: number) => {
          const o = optionFor(g, theta)!
          return { [o.id]: o.state }
        }
        for (const t of [0, 90, w.forces[0] + 90]) expect(c.free.checkArrows!({ ...rest, ...at(t) }).error?.id, `${c.label} ${g.id} ${t}`).toBe('tm-frei-walze')
        expect(c.free.checkArrows!({ ...rest, ...at(w.forces[0] + 180) }).error?.id, c.label).toBe('tm-frei-gleich')
        const both = { ...without(rest, partnerOf(c, g)), ...at(w.forces[0] + 180), ...(() => {
          const pg = partnerOf(c, g)
          const o = optionFor(pg, wantOf(c, pg).forces[0] + 180)!
          return { [o.id]: o.state }
        })() }
        expect(c.free.checkArrows!(both).error?.id, c.label).toBe('tm-frei-eigene')
        expect(c.free.checkArrows!({ ...rest, ...at(0), ...at(90) }).error?.id, c.label).toBe('tm-frei-zwei')
        expect(c.free.checkArrows!({ ...right, [momentId(g)]: 2 }).error?.id, c.label).toBe('tm-frei-moment')
        expect(c.free.checkArrows!(rest).error?.id, c.label).toBe('tm-frei-ein-teil')
        n++
      }
    expect(n).toBeGreaterThan(5)
  })

  it('Stehleiter: Seil drückt, gleich gerichtet, quer, nur an einem Schenkel', () => {
    let n = 0
    for (const c of CASES.filter((x) => x.kind === 'leiter'))
      for (const g of linkGroups(c, (w) => !w.hinge)) {
        const right = rightChoice(c)
        const w = wantOf(c, g)
        const rest = without(right, g)
        const at = (gg: ArrowGroup, theta: number) => {
          const o = optionFor(gg, theta)!
          return { [o.id]: o.state }
        }
        expect(c.free.checkArrows!({ ...rest, ...at(g, w.forces[0] + 180) }).error?.id, c.label).toBe('tm-frei-gleich')
        const pg = partnerOf(c, g)
        const both = { ...without(rest, pg), ...at(g, w.forces[0] + 180), ...at(pg, wantOf(c, pg).forces[0] + 180) }
        const vb = c.free.checkArrows!(both)
        expect(vb.error?.id, c.label).toBe('tm-frei-seil-druck')
        // beide Enden falsch: die Meldung nennt beide (sie heißen C und D, nicht „C an beiden Schenkeln“)
        const names = [g, pg].map((x) => x.id.split('@')[0])
        for (const n of names) expect(vb.message, c.label).toContain(`$${n}$`)
        expect(vb.message, c.label).not.toMatch(/an beiden/)
        expect(c.free.checkArrows!({ ...right, [momentId(g)]: 1 }).error?.id, c.label).toBe('tm-frei-moment')
        expect(c.free.checkArrows!({ ...rest, ...at(g, 0), ...at(g, 90) }).error?.id, c.label).toBe('tm-frei-zwei')
        expect(c.free.checkArrows!({ ...rest, ...at(g, w.forces[0] + 90) }).error?.id, c.label).toBe('tm-frei-richtung')
        expect(c.free.checkArrows!(rest).error?.id, c.label).toBe('tm-frei-ein-teil')
        n++
      }
    expect(n).toBeGreaterThan(5)
  })

  it('Lager: jeder typische Fehler wie in den Stufen 1 bis 3, an einer Walze ohne „Ecke“', () => {
    const seen = new Set<string>()
    for (const c of CASES) {
      const right = rightChoice(c)
      for (const g of groupsOf(c).filter((x) => !x.id.includes('@'))) {
        const rest = without(right, g)
        if (c.kind === 'walzen') {
          // an einer Walze: zieht, zwei Kräfte, längs der Fläche bzw. eine andere Linie heißt „falsche Richtung“
          const w = wantOf(c, g)
          if (!w.oneSided || w.forces.length !== 1) continue
          const at = (t: number) => {
            const o = optionFor(g, t)
            return o ? { [o.id]: o.state } : null
          }
          if (g.title.includes('Seil')) continue
          expect(c.free.checkArrows!({ ...rest, ...at(w.forces[0] + 180)! }).error?.id, c.label).toBe('tm-frei-eigene')
          expect(c.free.checkArrows!({ ...rest, ...at(0)!, ...at(90)! }).error?.id, c.label).toBe('tm-frei-zwei')
          const across = at(w.forces[0] + 90)!
          expect(c.free.checkArrows!({ ...rest, ...across }).error?.id, c.label).toBe('tm-frei-richtung')
          continue
        }
        const fig = sceneOf(c)
        const scene = 'partsScene' in c.t ? c.t.partsScene : 'threeScene' in c.t ? c.t.threeScene : c.t.pairScene
        const joint = scene.joints.find((j) => j.name === g.id)!
        expect(fig.supports.some((s) => nameAt(fig, s.at) === g.id), c.label).toBe(true)
        for (const variant of wrongVariants(joint)) {
          if (variant.keep) continue
          const pick: Record<string, 0 | 1 | 2> = {}
          for (const a of variant.arrows as readonly FArrow[]) {
            if (a.kind === 'moment') pick[momentId(g)] = 1
            else {
              const o = optionFor(g, a.theta)
              expect(o, `${c.label} ${g.id} ${variant.rule} ${a.theta}`).not.toBeNull()
              pick[o!.id] = o!.state
            }
          }
          const v = c.free.checkArrows!({ ...rest, ...pick })
          expect(v.kind, `${c.label} ${g.id} ${variant.rule}`).toBe('wrong')
          expect(v.error?.id, `${c.label} ${g.id}`).toBe(variant.rule)
          seen.add(variant.rule)
        }
      }
    }
    for (const rule of ['tm-frei-zwei', 'tm-frei-richtung', 'tm-frei-moment', 'tm-frei-vergessen', 'tm-frei-einspannung', 'tm-frei-seil-druck', 'tm-frei-eigene', 'tm-frei-ecke'])
      expect(seen.has(rule), rule).toBe(true)
  })

  it('leer, unfertig und nur an einem Teil', () => {
    for (const c of CASES) {
      expect(c.free.checkArrows!({}).kind, c.label).toBe('unreadable')
      const right = rightChoice(c)
      const groups = groupsOf(c)
      // ein Lager leer: noch nicht fertig, die Gruppe markiert
      const g = groups.find((x) => !x.id.includes('@'))!
      const v = c.free.checkArrows!(without(right, g))
      expect(v.kind, c.label).toBe('unfinished')
      expect(v.marks![groups.indexOf(g)][0], c.label).toBe(true)
      expect(v.marks!.filter((m) => m[0]).length, c.label).toBe(1)
      // ein ganzer Teil leer: noch nicht fertig (nicht „nur an einem Teil“)
      const lastPart = groups.at(-1)!.section
      const partEmpty = groups.filter((x) => x.section === lastPart).reduce((ch, x) => without(ch, x), right)
      expect(c.free.checkArrows!(partEmpty).kind, c.label).toBe('unfinished')
      // ein Schnittufer leer, sonst alles: nur an einem Teil
      const link = groups.find((x) => x.id.includes('@'))!
      const one = c.free.checkArrows!(without(right, link))
      expect(one.error?.id, c.label).toBe('tm-frei-ein-teil')
      expect(one.marks![groups.indexOf(link)][0], c.label).toBe(true)
    }
  })

  it('Bild: getrennte Teile wie im Ergebnis, gewählte Pfeile, blasse Lager, Ausschnitt fest', () => {
    for (const c of CASES) {
      const empty = c.free.arrows!.figure({}) as PlanarFigure
      const right = rightChoice(c)
      const full = c.free.arrows!.figure(right) as PlanarFigure
      const result = c.t.resultStatics
      expect(empty.members, c.label).toEqual(result.members)
      expect(empty.discs ?? [], c.label).toEqual(result.discs ?? [])
      expect(empty.reactions ?? [], c.label).toEqual([])
      expect(empty.ghosts ?? [], c.label).toEqual([])
      expect(empty.supports.length, c.label).toBe(sceneOf(c).supports.length)
      expect(full.supports, c.label).toEqual([])
      expect(full.ghosts!.length, c.label).toBe(sceneOf(c).supports.length)
      expect(full.reserve, c.label).toEqual(empty.reserve)
      expect(full.reactions!.length, c.label).toBe(Object.keys(right).length)
      // dieselben Punkte und Lasten wie im Ergebnis (Streckenlast über dem Gelenk geteilt)
      const pts = (f: PlanarFigure) => f.points.map((p) => `${p.name}:${p.at.x.toFixed(3)},${p.at.y.toFixed(3)}`).sort()
      expect(pts(full), c.label).toEqual(pts(result))
      expect(full.loads.length, c.label).toBe(result.loads.length)
      // Namen der Gelenkkräfte wie im Skript, an beiden Teilen gleich
      for (const r of full.reactions!) expect(r.label, c.label).toMatch(/^(F_\{[A-H][xy]\}|F_[A-H]|S|M_[A-H])$/)
      // kein Pfeil liegt auf seinem Teil: Die Seite des Pfeils läuft nicht längs eines Stabs, der am Punkt weitergeht
      for (const r of full.reactions!) {
        if (r.kind === 'm' || r.kind === 'x' || r.kind === 'y') continue
        const side = r.kind === 'pull' ? r.theta : r.theta + 180
        const u = unitOf(side)
        for (const m of full.members) {
          const len = Math.hypot(m.b.x - m.a.x, m.b.y - m.a.y)
          const ux = (m.b.x - m.a.x) / len
          const uy = (m.b.y - m.a.y) / len
          if (Math.abs(ux * (r.at.y - m.a.y) - uy * (r.at.x - m.a.x)) > 1e-6) continue
          const s = ux * (r.at.x - m.a.x) + uy * (r.at.y - m.a.y)
          if (s < -1e-6 || s > len + 1e-6) continue
          const dot = u.x * ux + u.y * uy
          const runs = (dot > 0.999 && s < len - 1e-6) || (dot < -0.999 && s > 1e-6)
          // nur, wenn es keine freie Seite gibt (Pfeil auf beiden Seiten auf dem Stab, Punkt mitten im Stab)
          const both = s > 1e-6 && s < len - 1e-6 && Math.abs(Math.abs(dot) - 1) < 1e-3
          if (!both) expect(runs, `${c.label} ${r.label} ${side}`).toBe(false)
        }
      }
    }
  })

  it('Arbeitsauftrag und Lösungsweg', () => {
    for (const c of CASES) {
      expect(c.free.instruction, c.label).toMatch(/^Schneide jede[nr]? (Teil|Walze|Schenkel) frei$/)
      expect(c.free.solution, c.label).toBeUndefined()
      expect(c.free.arrows!.prompt, c.label).toMatch(/schon/)
    }
  })
})
