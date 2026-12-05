import { describe, expect, it } from 'vitest'
import { ERRORS_BY_COURSE } from '../errorCatalog.ts'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import { BLOCK_CODES, FREI_BLOCKS, FREI_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { type Level, blockSeed, formatTaskNumber, parseTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { LAGER_CUT_RULES, LEITER5_CUT_RULES, MECH_ERROR_RULES, MEHRTEILIG5_CUT_RULES, MEHRTEILIG_CUT_RULES } from './errorRules.ts'
import type { Joint } from './freeBody.ts'
import { PARTS_RULES } from './freeBodyParts.ts'
import { PAIR_RULES } from './freeBodyPair.ts'
import { THREE_RULES } from './freeBodyThree.ts'
import { FREI_BLOCK_IDS, type FreiBlock, type FreiTask, buildFreiTask, freiTaskBlocks } from './freeBodyTasks.ts'
import { buildMechTask, nextFreiSeed } from './mechEngine.ts'
import { MODELL_FREE_RULES } from './thingFree.ts'
import { MODELL_PARTS_RULES } from './thingParts.ts'
import { MODELL_RULES } from './thingTasks.ts'
import type { Pt } from './planar.ts'
import type { PlanarFigure, PlanarReaction } from './planarFigure.ts'

// Freischneiden (M11 Schritt 2a, Stufe 3 seit Schritt 2b-1): Gegenprobe der Freikörperbilder aus der Lagertabelle
// (docs/MECHANIK.md) und der Lage im Bild, Gleichgewicht mit eigener Rechnung (Seil zieht, glatte Berührung drückt, statisch
// bestimmt), falsche Bilder nie gleichwertig, Bild passt zur Aufgabe, „Welcher Pfeil ist falsch?“ mit genau einem falschen
// Pfeil, jeder Fehler kommt vor und steht auf einer Karte, Abwechslung je Stufe und Baustein.

const LEVELS: readonly Level[] = [1, 2, 3]
const task = (block: FreiBlock, level: Level, s: number) => buildFreiTask({ level, seed: blockSeed(block, s) })
const SAMPLE: FreiTask[] = LEVELS.flatMap((level) => FREI_BLOCK_IDS.flatMap((block) => Array.from({ length: 80 }, (_, i) => task(block, level, i + 1))))

const deg = (x: number, y: number) => ((((Math.atan2(y, x) * 180) / Math.PI) % 360) + 360) % 360
const same = (a: Pt, b: Pt) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6
const angleGap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

// Richtung einer Kraft im Bild in Grad (x und y in Achsrichtung)
const thetaOf = (r: PlanarReaction) => (r.kind === 'x' ? 0 : r.kind === 'y' ? 90 : r.theta)

// ---------------------------------------------------------------- erwartete Kräfte aus der Lagertabelle

type Expect = { readonly forces: readonly { readonly theta: number; readonly label: string }[]; readonly moment: string | null; readonly oneSided: boolean }

// Was das Lager nach der Tabelle in docs/MECHANIK.md überträgt, mit der Richtung aus dem Bild der Aufgabe (Fläche,
// anderes Ende), nicht aus der Engine der Freikörperbilder
function expected(j: Joint, task: PlanarFigure): Expect {
  const n = j.name
  const sup = task.supports.find((s) => same(s.at, j.at))
  if (j.kind === 'fest') return { forces: [{ theta: 0, label: `F_{${n}x}` }, { theta: 90, label: `F_{${n}y}` }], moment: null, oneSided: false }
  if (j.kind === 'einspannung') return { forces: [{ theta: 0, label: `F_{${n}x}` }, { theta: 90, label: `F_{${n}y}` }], moment: `M_${n}`, oneSided: false }
  if (!sup) throw new Error(`kein Lager in ${n}`)
  if (sup.kind === 'pendel' || sup.kind === 'seil' || sup.kind === 'feder') {
    const theta = deg(sup.anchor.x - j.at.x, sup.anchor.y - j.at.y)
    return { forces: [{ theta, label: sup.kind === 'feder' ? 'F_F' : 'S' }], moment: null, oneSided: sup.kind === 'seil' }
  }
  if (sup.kind === 'los') return { forces: [{ theta: sup.normal, label: `F_${n}` }], moment: null, oneSided: false }
  if (sup.kind === 'kontakt') {
    if (sup.corner) {
      // Kante: senkrecht zum Balken, von der Kante (unter dem Balken) weg
      const m = task.members.find((mm) => Math.abs((mm.b.x - mm.a.x) * (j.at.y - mm.a.y) - (mm.b.y - mm.a.y) * (j.at.x - mm.a.x)) < 1e-3)
      if (!m) throw new Error('Kante nicht auf dem Balken')
      const t = deg(-(m.b.y - m.a.y), m.b.x - m.a.x)
      return { forces: [{ theta: Math.sin((t * Math.PI) / 180) > 0 ? t : (t + 180) % 360, label: `F_${n}` }], moment: null, oneSided: true }
    }
    return { forces: [{ theta: sup.normal, label: `F_${n}` }], moment: null, oneSided: true }
  }
  throw new Error(`unbekanntes Lager ${sup.kind}`)
}

// Was ein Freikörperbild an einem Punkt bedeutet (unabhängig von der Engine): Wirkungslinien bzw. Richtungen, Momente, Lager
// noch da
function meaning(fig: PlanarFigure, at: Pt, oneSided: boolean): string {
  const rs = (fig.reactions ?? []).filter((r) => same(r.at, at))
  const forces = rs.filter((r) => r.kind !== 'm').map(thetaOf)
  const lines = new Set(forces.map((t) => Math.round(t) % 180))
  const f = lines.size >= 2 ? `ebene${forces.length}` : forces.map((t) => (oneSided ? `D${Math.round(t) % 360}` : `L${Math.round(t) % 180}`)).sort().join(',')
  const kept = fig.supports.some((s) => same(s.at, at))
  return `${f}|m${rs.length - forces.length}|${kept ? 'K' : ''}`
}

function loadsKey(fig: PlanarFigure): string {
  return fig.loads
    .map((l) => (l.kind === 'line' ? `q${l.x1},${l.x2},${l.q1},${l.q2}` : l.kind === 'moment' ? `m${l.at.x},${l.at.y},${l.ccw}` : `${l.kind}${l.at.x},${l.at.y},${Math.round(l.theta)}`))
    .sort()
    .join(';')
}

function figureKey(t: FreiTask, fig: PlanarFigure): string {
  return [...t.scene.joints.map((j) => `${j.name}:${meaning(fig, j.at, expected(j, t.statics).oneSided)}`), loadsKey(fig)].join('|')
}

// ---------------------------------------------------------------- Gleichgewicht mit eigener Rechnung

// Kräfte der Lasten als [Fx, Fy, Moment um den Ursprung]; Streckenlast numerisch integriert
function loadSums(t: FreiTask): [number, number, number] {
  let fx = 0
  let fy = 0
  let m = 0
  for (const l of t.scene.loads) {
    if (l.kind === 'moment') m += l.m
    else if (l.kind === 'line') {
      const N = 2000
      for (let i = 0; i < N; i++) {
        const x = l.x1 + ((i + 0.5) * (l.x2 - l.x1)) / N
        const r = (x - l.x1) / (l.x2 - l.x1)
        const q = l.shape === 'rect' ? l.q0 : l.shape === 'rise' ? l.q0 * r : l.q0 * (1 - r)
        const dF = (q * (l.x2 - l.x1)) / N
        fy -= dF
        m += x * -dF
      }
    } else {
      const ux = Math.cos((l.dir.theta * Math.PI) / 180)
      const uy = Math.sin((l.dir.theta * Math.PI) / 180)
      fx += l.magnitude * ux
      fy += l.magnitude * uy
      m += l.at.x * l.magnitude * uy - l.at.y * l.magnitude * ux
    }
  }
  return [fx, fy, m]
}

// Unbekannte als Spalten [Fx, Fy, M] je Einheit; Lösung mit der Cramerschen Regel
function solveOwn(t: FreiTask): { readonly det: number; readonly values: readonly { readonly label: string; readonly oneSided: boolean; readonly v: number }[] } {
  const cols: { label: string; oneSided: boolean; c: [number, number, number] }[] = []
  for (const j of t.scene.joints) {
    const e = expected(j, t.statics)
    for (const f of e.forces) {
      const ux = Math.cos((f.theta * Math.PI) / 180)
      const uy = Math.sin((f.theta * Math.PI) / 180)
      cols.push({ label: f.label, oneSided: e.oneSided, c: [ux, uy, j.at.x * uy - j.at.y * ux] })
    }
    if (e.moment) cols.push({ label: e.moment, oneSided: false, c: [0, 0, 1] })
  }
  expect(cols.length).toBe(3)
  const rhs = loadSums(t).map((v) => -v) as [number, number, number]
  const det3 = (a: number[][]) => a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0])
  const A = [0, 1, 2].map((r) => cols.map((c) => c.c[r]))
  const det = det3(A)
  const values = cols.map((c, k) => ({ label: c.label, oneSided: c.oneSided, v: det3(A.map((row, r) => row.map((x, i) => (i === k ? rhs[r] : x)))) / det }))
  return { det, values }
}

describe('Freischneiden: Freikörperbilder nach der Lagertabelle', () => {
  it('richtiges Freikörperbild: genau die Kräfte der Tabelle, in der Richtung aus dem Bild, mit den Namen des Skripts', () => {
    for (const t of SAMPLE) {
      const fig = t.resultStatics
      for (const j of t.scene.joints) {
        const e = expected(j, t.statics)
        const rs = (fig.reactions ?? []).filter((r) => same(r.at, j.at))
        const forces = rs.filter((r) => r.kind !== 'm')
        expect(forces.length, formatTaskNumber(t.ref)).toBe(e.forces.length)
        for (const f of e.forces) {
          const hit = forces.find((r) => r.label === f.label)
          expect(hit, `${formatTaskNumber(t.ref)} ${f.label}`).toBeDefined()
          // Richtung frei annehmbar: nur die Wirkungslinie zählt; Seil und glatte Berührung mit Richtung
          const gap = angleGap(thetaOf(hit!), f.theta)
          if (e.oneSided) expect(gap, `${formatTaskNumber(t.ref)} ${f.label}`).toBeLessThan(0.01)
          else expect(Math.min(gap, 180 - gap), `${formatTaskNumber(t.ref)} ${f.label}`).toBeLessThan(0.01)
        }
        expect(rs.filter((r) => r.kind === 'm').map((r) => r.label)).toEqual(e.moment ? [e.moment] : [])
      }
      // Pendelstütze, Seil und Feder als Zug (vom Teil weg), Loslager und Berührung drückend gezeichnet
      for (const j of t.scene.joints)
        for (const r of (fig.reactions ?? []).filter((x) => same(x.at, j.at))) {
          if (j.kind === 'pendel' || j.kind === 'seil' || j.kind === 'feder') expect(r.kind).toBe('pull')
          if (j.kind === 'los' || j.kind === 'kontakt' || j.kind === 'kante') expect(r.kind).toBe('push')
        }
    }
  })

  it('Gleichgewicht mit eigener Rechnung: statisch bestimmt, ein Seil zieht, eine glatte Berührung drückt', () => {
    for (const t of SAMPLE) {
      const { det, values } = solveOwn(t)
      expect(Math.abs(det), formatTaskNumber(t.ref)).toBeGreaterThan(1e-3)
      for (const v of values) if (v.oneSided) expect(v.v, `${formatTaskNumber(t.ref)} ${v.label}`).toBeGreaterThan(0.1)
    }
  })

  it('Bild der Aufgabe und Freikörperbild passen zusammen', () => {
    for (const t of SAMPLE) {
      const id = formatTaskNumber(t.ref)
      // jedes Lager im Bild der Aufgabe an seinem Punkt, keines im Freikörperbild (dort nur zum „Lager lösen“)
      for (const j of t.scene.joints) expect(t.statics.supports.some((s) => same(s.at, j.at)), id).toBe(true)
      expect(t.resultStatics.supports, id).toEqual([])
      expect(t.resultStatics.release, id).toEqual(t.statics.supports)
      expect(t.resultStatics.members).toEqual(t.statics.members)
      // Lasten: dieselben, das Seil über die Rolle durchgeschnitten (G in Seilrichtung)
      expect(t.resultStatics.loads.length).toBe(t.statics.loads.length)
      for (const l of t.statics.loads) {
        if (l.kind !== 'rope') expect(t.resultStatics.loads).toContainEqual(l)
        else expect(t.resultStatics.loads).toContainEqual({ kind: 'force', at: l.at, theta: l.theta, label: l.label, angle: l.angle })
      }
      // Seil über die Rolle: G zieht zur Rolle hin (Richtung aus der Lage der Rolle im Bild)
      for (const l of t.statics.loads) if (l.kind === 'rope') expect(angleGap(l.theta, deg(l.pulley.x - l.at.x, l.pulley.y - l.at.y)), id).toBeLessThan(0.01)
      // eine glatte Fläche schneidet das Teil nicht: Das Teil liegt auf der Seite, zu der die Kraft zeigt
      for (const sup of t.statics.supports) {
        if (sup.kind !== 'kontakt' || sup.corner) continue
        const n = { x: Math.cos((sup.normal * Math.PI) / 180), y: Math.sin((sup.normal * Math.PI) / 180) }
        for (const m of t.statics.members)
          for (const [p, q] of [
            [m.a, m.b],
            [m.b, m.a],
          ] as const)
            if (same(p, sup.at)) expect((q.x - p.x) * n.x + (q.y - p.y) * n.y, id).toBeGreaterThan(-1e-9)
      }
      // Namen von links nach rechts, das Seil über die Rolle bekommt den nächsten Buchstaben
      const names = [...t.scene.joints].sort((a, b) => a.at.x - b.at.x || a.at.y - b.at.y).map((j) => j.name)
      expect(names).toEqual(['A', 'B', 'C'].slice(0, names.length))
      const ropeName = 'ABCD'[names.length]
      expect(t.scene.rope?.name ?? ropeName).toBe(ropeName)
      for (const p of t.statics.points) expect(t.scene.joints.some((j) => j.name === p.name && same(j.at, p.at)) || (p.name === ropeName && t.scene.rope !== null)).toBe(true)
      // ohne Maßketten, die Antworten ohne Achsenkreuz
      expect(t.statics.dimsX).toEqual([])
      for (const st of t.steps) for (const c of st.choices) if (c.statics) expect(c.statics.kind === 'planar' && c.statics.compact).toBe(true)
    }
  })
})

describe('Freischneiden: Schritte und falsche Bilder', () => {
  it('Schritte je Stufe: Stufe 1 Kräfte und Wertigkeit, Stufe 2 Kräfte und ganzes Freikörperbild, Stufe 3 falscher Pfeil und Kräfte', () => {
    for (const t of SAMPLE) {
      const ids = t.steps.map((s) => s.id)
      if (t.ref.level === 1) expect(ids).toEqual(t.scene.special.kind === 'rolle' ? ['kraefte'] : ['kraefte', 'wertigkeit'])
      else if (t.ref.level === 2) expect(ids).toEqual(['kraefte', 'bild'])
      else expect(ids).toEqual(['pfeil', 'kraefte'])
      for (const st of t.steps) {
        expect(st.choices.filter((c) => c.correct)).toHaveLength(1)
        expect(st.choices.length).toBeGreaterThanOrEqual(st.id === 'wertigkeit' ? 3 : 4)
        expect(new Set(st.choices.map((c) => c.content)).size).toBe(st.choices.length)
        expect(st.question).toContain(st.id === 'bild' ? 'Freikörperbild' : st.id === 'pfeil' ? 'Pfeil' : `$${t.scene.special.name}$`)
        for (const text of [st.question, st.hint, st.explanation.detailed, st.explanation.short, ...st.choices.map((c) => c.content)]) expect(text).not.toMatch(/undefined|NaN|\[object/)
      }
    }
  })

  it('Wertigkeit: richtig ist die Zahl der Größen aus der Tabelle', () => {
    for (const t of SAMPLE.filter((x) => x.steps.some((s) => s.id === 'wertigkeit'))) {
      const j = t.scene.special
      const e = expected(j, t.statics)
      const step = t.steps.find((s) => s.id === 'wertigkeit')!
      const right = step.choices.find((c) => c.correct)!
      expect(right.content.startsWith(`${e.forces.length + (e.moment ? 1 : 0)} `), formatTaskNumber(t.ref)).toBe(true)
      // „Warum ist das falsch?“ verrät die Zahl nicht
      for (const c of step.choices.filter((x) => !x.correct)) expect(c.whyWrong!.detailed).not.toMatch(/[0-9]|einwertig|zweiwertig|dreiwertig/)
    }
  })

  it('richtige Antwort ist das richtige Bild, keine falsche ist gleichwertig, keine zwei Bilder gleich', () => {
    for (const t of SAMPLE) {
      const id = formatTaskNumber(t.ref)
      const bild = t.steps.find((s) => s.id === 'bild')
      if (bild) {
        const right = bild.choices.find((c) => c.correct)!.statics as PlanarFigure
        expect(figureKey(t, right), id).toBe(figureKey(t, t.resultStatics))
        const keys = bild.choices.map((c) => figureKey(t, c.statics as PlanarFigure))
        expect(new Set(keys).size, id).toBe(keys.length)
      }
      // Ausschnitt am besonderen Anschluss: Seil über die Rolle als Last, sonst Lagerkräfte
      const detail = t.steps.find((s) => s.id === 'kraefte')!
      const j = t.scene.special
      if (j.kind === 'rolle') {
        const rope = t.statics.loads.find((l) => l.kind === 'rope')!
        const right = detail.choices.find((c) => c.correct)!.statics as PlanarFigure
        expect(right.loads.map((l) => (l.kind === 'force' ? Math.round(l.theta) : -1))).toEqual([Math.round(rope.kind === 'rope' ? rope.theta : -1)])
        for (const c of detail.choices.filter((x) => !x.correct)) {
          const f = c.statics as PlanarFigure
          const same1 = f.loads.length === 1 && f.loads[0].kind === 'force' && angleGap(f.loads[0].theta, rope.kind === 'rope' ? rope.theta : 0) < 0.01
          expect(same1, id).toBe(false)
        }
        continue
      }
      const e = expected(j, t.statics)
      const keyOf = (f: PlanarFigure) => meaning(f, j.at, e.oneSided)
      const right = detail.choices.find((c) => c.correct)!.statics as PlanarFigure
      expect(keyOf(right), id).toBe(meaning(t.resultStatics, j.at, e.oneSided))
      const keys = detail.choices.map((c) => keyOf(c.statics as PlanarFigure))
      expect(new Set(keys).size, `${id}: ${keys.join(' / ')}`).toBe(keys.length)
    }
  })

  it('jede falsche Antwort nennt einen Fehler mit eigenem Text; jeder Fehler kommt vor, steht auf einer Karte und im Katalog', () => {
    // die Fehler am Gelenk kommen erst in Stufe 4 (freeBodyParts.test.ts) und 5 (freeBodyThree.test.ts), die falschen Modelle mit
    // „Vom echten Ding zum Modell“ (thingTasks.test.ts)
    const all = MECH_ERROR_RULES.filter((r) => r.id.startsWith('tm-frei-'))
    const own = all.filter((r) => !PARTS_RULES.includes(r.id) && !THREE_RULES.includes(r.id) && !PAIR_RULES.includes(r.id) && !MODELL_RULES.includes(r.id) && !MODELL_FREE_RULES.includes(r.id) && !MODELL_PARTS_RULES.includes(r.id))
    const seen = new Set<string>()
    for (const t of SAMPLE)
      for (const st of t.steps)
        for (const c of st.choices.filter((x) => !x.correct && st.id !== 'pfeil')) {
          expect(c.errorRuleId, formatTaskNumber(t.ref)).toMatch(/^tm-frei-/)
          const rule = own.find((r) => r.id === c.errorRuleId)
          expect(rule).toBeDefined()
          expect(c.whyWrong).toEqual(rule!.why)
          seen.add(c.errorRuleId!)
        }
    expect([...seen].sort()).toEqual(own.map((r) => r.id).sort())
    const onCards = new Set(MECH_CARD_LIST.flatMap((c) => c.errors))
    for (const r of all) expect(onCards.has(r.id), r.id).toBe(true)
    expect(ERRORS_BY_COURSE['tm-frei'].map((e) => e.id).sort()).toEqual(all.map((r) => r.id).sort())
    // bei den Lagerkräften nur die Fehler, die im Freischneiden vorweg vorkommen (Schritt 2d-3, lagerFrei.test.ts) und beim Trennen im
    // Gelenk (Schritt 3b, gelenkTasks.test.ts; Streckenlast über dem Gelenk seit Schritt 3c-1, gelenkLetters.test.ts)
    expect(ERRORS_BY_COURSE['tm-lager'].filter((e) => e.id.startsWith('tm-frei-')).map((e) => e.id).sort()).toEqual([...LAGER_CUT_RULES, ...MEHRTEILIG_CUT_RULES, ...MEHRTEILIG5_CUT_RULES, ...LEITER5_CUT_RULES].sort())
  })

  it('Lernkarten der Schritte gibt es, ihre Beispiele sind Aufgaben zum Freischneiden mit dem passenden Thema', () => {
    const ids = new Set(MECH_CARD_LIST.map((c) => c.id))
    for (const t of SAMPLE) for (const c of t.cards) expect(ids.has(c), c).toBe(true)
    const shows: Record<string, (t: FreiTask) => boolean> = {
      'tm-freischneiden': (t) => t.steps.some((s) => s.id === 'bild'),
      'tm-wertigkeit': (t) => t.steps.some((s) => s.id === 'wertigkeit'),
      'tm-glatt': (t) => t.scene.special.kind === 'kontakt' || t.scene.special.kind === 'kante',
      'tm-pruefen': (t) => t.steps.some((s) => s.id === 'pfeil'),
    }
    for (const [id, check] of Object.entries(shows)) {
      const card = MECH_CARD_LIST.find((c) => c.id === id)!
      expect(card.examples.length).toBeGreaterThan(0)
      for (const e of card.examples) {
        if (!('mech' in e)) throw new Error('kein Mechanik-Beispiel')
        const built = buildMechTask({ level: e.mech.level, seed: blockSeed(e.mech.block, e.mech.seed) }) as FreiTask
        expect(check(built), `${id} ${e.mech.block}.${e.mech.level}-${e.mech.seed}`).toBe(true)
      }
    }
  })
})

// ---------------------------------------------------------------- Stufe 3: „Welcher Pfeil ist falsch?“ (Schritt 2b-1)

// Ist ein Pfeil im Bild an einem Lager so, wie die Tabelle es sagt (Name, Wirkungslinie bzw. Richtung)?
function fitsTable(r: PlanarReaction, e: Expect): boolean {
  if (r.kind === 'm') return e.moment === r.label
  return e.forces.some((f) => {
    if (f.label !== r.label) return false
    const gap = angleGap(thetaOf(r), f.theta)
    return e.oneSided ? gap < 0.01 : Math.min(gap, 180 - gap) < 0.01
  })
}

describe('Freischneiden Stufe 3: Welcher Pfeil ist falsch?', () => {
  const S3 = SAMPLE.filter((t) => t.ref.level === 3)

  it('im Bild zum Prüfen ist genau ein Pfeil anders als nach der Tabelle, und genau er ist die richtige Antwort', () => {
    for (const t of S3) {
      const id = formatTaskNumber(t.ref)
      const step = t.steps.find((s) => s.id === 'pfeil')!
      const fig = step.statics as PlanarFigure
      const right = step.choices.find((c) => c.correct)!
      const bad: string[] = []
      // Lagerkräfte an jedem Lager gegen die Tabelle; keine Lager mehr im Bild
      expect(fig.supports, id).toEqual([])
      for (const j of t.scene.joints) {
        const e = expected(j, t.statics)
        const rs = (fig.reactions ?? []).filter((r) => same(r.at, j.at))
        for (const r of rs) if (!fitsTable(r, e)) bad.push(r.label)
        // ersetzt oder dazugekommen: Die übrigen Größen des Lagers sind alle da
        const fits = rs.filter((r) => fitsTable(r, e)).length
        expect(fits, `${id} ${j.name}`).toBeGreaterThanOrEqual(e.forces.length + (e.moment ? 1 : 0) - (rs.length - fits))
      }
      // Seil über die Rolle: G zieht zur Rolle hin (Lage der Rolle im Bild der Aufgabe)
      const rope = t.statics.loads.find((l) => l.kind === 'rope')
      if (rope && rope.kind === 'rope') {
        const g = fig.loads.filter((l) => l.kind === 'force' && same(l.at, rope.at))
        expect(g, id).toHaveLength(1)
        if (g[0].kind === 'force' && angleGap(g[0].theta, deg(rope.pulley.x - rope.at.x, rope.pulley.y - rope.at.y)) > 0.01) bad.push(g[0].label)
      }
      // alle anderen Lasten genau wie gegeben
      const others = (f: PlanarFigure) => loadsKey({ ...f, loads: f.loads.filter((l) => !rope || l.kind !== 'force' || !same(l.at, rope.at)) })
      expect(others(fig), id).toBe(others({ ...t.resultStatics }))
      expect(bad, id).toEqual([right.arrow])
    }
  })

  it('Antworten: jeder Pfeil des Bilds genau einmal; falsche Wahl erklärt, warum dieser Pfeil stimmt, ohne den falschen zu nennen', () => {
    for (const t of S3) {
      const id = formatTaskNumber(t.ref)
      const step = t.steps.find((s) => s.id === 'pfeil')!
      const fig = step.statics as PlanarFigure
      const labels = [...(fig.reactions ?? []).map((r) => r.label), ...fig.loads.map((l) => l.label)]
      expect(new Set(labels).size, id).toBe(labels.length)
      expect(step.choices.map((c) => c.arrow).sort()).toEqual([...labels].sort())
      for (const c of step.choices) expect(c.content).toBe(`$${c.arrow}$`)
      const wrong = step.choices.find((c) => c.correct)!.arrow!
      for (const c of step.choices.filter((x) => !x.correct)) {
        expect(c.errorRuleId, id).toBeUndefined()
        expect(c.whyWrong!.detailed.startsWith(`$${c.arrow}$ stimmt.`), id).toBe(true)
        expect(c.whyWrong!.detailed, id).not.toContain(`$${wrong}$`)
        for (const text of [c.whyWrong!.detailed, c.whyWrong!.short]) expect(text).not.toMatch(/undefined|NaN|\[object/)
      }
      // die Erklärung nennt den falschen Pfeil und den Fehler
      expect(step.explanation.detailed).toContain(`$${wrong}$`)
      expect(step.explanation.detailed).toContain(MECH_ERROR_RULES.find((r) => step.explanation.detailed.includes(r.name))?.name ?? '§')
    }
  })

  it('danach richtig freischneiden: am Anschluss mit dem falschen Pfeil, der gezeigte Fehler ist eine der falschen Antworten', () => {
    for (const t of S3) {
      const id = formatTaskNumber(t.ref)
      const shown = t.steps.find((s) => s.id === 'pfeil')!.statics as PlanarFigure
      const detail = t.steps.find((s) => s.id === 'kraefte')!
      const j = t.scene.special
      if (j.kind === 'rolle') {
        const g = (f: PlanarFigure) => f.loads.filter((l) => l.kind === 'force' && same(l.at, j.at)).map((l) => (l.kind === 'force' ? Math.round(l.theta) : 0))
        expect(detail.choices.filter((c) => !c.correct).some((c) => g(c.statics as PlanarFigure).join() === g(shown).join()), id).toBe(true)
        continue
      }
      const e = expected(j, t.statics)
      const key = (f: PlanarFigure) => meaning(f, j.at, e.oneSided)
      expect(detail.choices.filter((c) => !c.correct).some((c) => key(c.statics as PlanarFigure) === key(shown)), id).toBe(true)
      expect(key(shown), id).not.toBe(key(t.resultStatics))
    }
  })

  it('der falsche Pfeil liegt nie längs des Teils (mitten auf dem Teil wäre er nicht zu sehen)', () => {
    for (const t of S3) {
      const step = t.steps.find((s) => s.id === 'pfeil')!
      const fig = step.statics as PlanarFigure
      const name = step.choices.find((c) => c.correct)!.arrow
      const arrows = [...(fig.reactions ?? []).filter((r) => r.label === name && r.kind !== 'm').map((r) => ({ at: r.at, theta: thetaOf(r) })), ...fig.loads.flatMap((l) => (l.kind === 'force' && l.label === name ? [{ at: l.at, theta: l.theta }] : []))]
      for (const a of arrows)
        for (const m of fig.members) {
          const len = Math.hypot(m.b.x - m.a.x, m.b.y - m.a.y)
          const k = ((a.at.x - m.a.x) * (m.b.x - m.a.x) + (a.at.y - m.a.y) * (m.b.y - m.a.y)) / (len * len)
          const off = Math.abs((m.b.x - m.a.x) * (a.at.y - m.a.y) - (m.b.y - m.a.y) * (a.at.x - m.a.x)) / len
          if (off > 1e-6 || k < 1e-6 || k > 1 - 1e-6) continue
          const gap = angleGap(a.theta, deg(m.b.x - m.a.x, m.b.y - m.a.y))
          expect(Math.min(gap, 180 - gap), formatTaskNumber(t.ref)).toBeGreaterThan(1)
        }
    }
  })

  it('der Anschluss mit dem falschen Pfeil gehört zu einem Baustein der Aufgabe (ein Festlager zu „Lager“)', () => {
    const blockOfKind: Record<string, string> = { fest: 'lagerarten', los: 'lagerarten', einspannung: 'lagerarten', pendel: 'lagerarten', seil: 'seilefedern', feder: 'seilefedern', rolle: 'seilefedern', kontakt: 'kontakt', kante: 'kontakt' }
    for (const t of S3) expect(t.blocks, formatTaskNumber(t.ref)).toContain(blockOfKind[t.scene.special.kind])
  })

  it('„stimmt“-Texte nennen die Richtung des Pfeils richtig (nach oben, waagrecht)', () => {
    for (const t of S3) {
      const step = t.steps.find((s) => s.id === 'pfeil')!
      for (const c of step.choices.filter((x) => !x.correct)) {
        const r = (t.resultStatics.reactions ?? []).find((x) => x.label === c.arrow)
        if (c.whyWrong!.detailed.includes('also nach oben')) expect(r && angleGap(thetaOf(r), 90), formatTaskNumber(t.ref)).toBeLessThan(0.01)
        if (c.whyWrong!.detailed.includes('also waagrecht')) expect(r && Math.min(angleGap(thetaOf(r), 0), angleGap(thetaOf(r), 180)), formatTaskNumber(t.ref)).toBeLessThan(0.01)
      }
    }
  })

  it('Bausteine passen zur Szene; jeder typische Fehler mit einem falschen Pfeil kommt vor', () => {
    const rules = new Set<string>()
    for (const t of S3) {
      const id = formatTaskNumber(t.ref)
      const kinds = new Set([...t.scene.joints.map((j) => (j.kind === 'los' && j.tilt > 0 ? 'losschraeg' : j.kind)), ...(t.scene.rope ? ['rolle'] : [])])
      const has: Record<string, boolean> = {
        // ein Festlager zählt nur, wenn an ihm der falsche Pfeil ist
        lagerarten: ['losschraeg', 'pendel', 'einspannung', 'los'].some((k) => kinds.has(k)) || t.scene.special.kind === 'fest',
        seilefedern: ['seil', 'feder', 'rolle'].some((k) => kinds.has(k)),
        kontakt: ['kontakt', 'kante'].some((k) => kinds.has(k)),
      }
      for (const b of t.blocks) expect(has[b], `${id} ${b}`).toBe(true)
      const main = freiTaskBlocks({ level: 3, seed: t.ref.seed })
      expect(main).toEqual(t.blocks)
      expect(t.blocks.length).toBeLessThanOrEqual(2)
      const step = t.steps.find((s) => s.id === 'pfeil')!
      const rule = MECH_ERROR_RULES.find((r) => step.explanation.short.includes(`(${r.name})`))
      expect(rule, id).toBeDefined()
      rules.add(rule!.id)
    }
    expect([...rules].sort()).toEqual(['tm-frei-ecke', 'tm-frei-eigene', 'tm-frei-moment', 'tm-frei-richtung', 'tm-frei-rolle', 'tm-frei-seil-druck'])
  })
})

describe('Freischneiden: Nummern, Bausteine, Abwechslung', () => {
  it('Nummer mit Baustein hin und zurück, dieselbe Nummer gibt dieselbe Aufgabe', () => {
    const ref = { level: 2 as Level, seed: blockSeed('kontakt', 4711) }
    expect(formatTaskNumber(ref)).toBe('kontakt.2-4711')
    expect(parseTaskNumber('kontakt.2-4711')).toEqual(ref)
    expect(buildFreiTask(ref).form).toBe(buildFreiTask({ ...ref }).form)
    expect(freiTaskBlocks(ref)).toEqual(['kontakt'])
    for (const b of FREI_BLOCKS) expect(BLOCK_CODES[b.id]).toBeGreaterThan(58)
    // dazu „Gelenke und mehrere Teile“ ab Stufe 4 (Schritt 2c-1) und „Vom echten Ding zum Modell“ (Schritt 2d-1)
    expect(FREI_BLOCKS.map((b) => b.id)).toEqual([...FREI_BLOCK_IDS, 'gelenke', 'modell'])
  })

  it('neue Nummer: nur angekreuzte Bausteine, nur spielbare Stufen im Katalog', () => {
    for (const level of LEVELS) {
      if (level < 3) expect(FREI_PLAYABLE_COMBOS[level]).toEqual([...FREI_BLOCK_IDS, 'modell'])
      for (const chosen of [['kontakt'], ['lagerarten'], ['seilefedern'], ['lagerarten', 'seilefedern'], ['seilefedern', 'kontakt']]) {
        const parts = new Set<string>(chosen)
        for (let i = 0; i < 30; i++) {
          const seed = nextFreiSeed(level, parts)
          for (const b of freiTaskBlocks({ level, seed })) expect(chosen, `${level}: ${formatTaskNumber({ level, seed })}`).toContain(b)
        }
      }
    }
    // Stufen 4 und 5 nur mit Gelenken (freeBodyParts.test.ts, freeBodyThree.test.ts), dazu „Vom echten Ding zum Modell“ allein
    // (thingParts.test.ts, Schritt 2d-2a)
    for (const level of [4, 5] as const) expect(FREI_PLAYABLE_COMBOS[level].every((c) => c === 'modell' || c.split('+').includes('gelenke'))).toBe(true)
  })

  it('eine schräge Kraft hält 1,5 m Abstand zu anderen Lasten auf derselben Höhe (ihr Pfeil kreuzte sie sonst, seit Schritt 2c-1 in allen Stufen)', () => {
    for (const t of SAMPLE) {
      const loads = t.scene.loads
      for (const l of loads) {
        if (l.kind !== 'force' || l.dir.given === null) continue
        for (const o of loads) {
          if (o === l || o.kind === 'rope') continue
          if (o.kind === 'line') {
            if (Math.abs(o.y - l.at.y) > 1e-9) continue
            expect(o.x2 <= l.at.x - 1.5 + 1e-9 || o.x1 >= l.at.x + 1.5 - 1e-9, formatTaskNumber(t.ref)).toBe(true)
          } else if (Math.abs(o.at.y - l.at.y) < 1e-9) expect(Math.abs(o.at.x - l.at.x), formatTaskNumber(t.ref)).toBeGreaterThanOrEqual(1.5 - 1e-9)
        }
      }
    }
  })

  it('Stufe 3: die Mengen der Bausteine im Katalog sind genau die, die vorkommen; jeder Baustein auch allein', () => {
    const seen = new Set<string>()
    for (const block of FREI_BLOCK_IDS) for (let i = 1; i <= 150; i++) seen.add(task(block, 3, i).blocks.join('+'))
    expect([...seen].sort()).toEqual(FREI_PLAYABLE_COMBOS[3].filter((c) => c !== 'modell').sort())
    for (const b of FREI_BLOCK_IDS) expect(seen.has(b), b).toBe(true)
  })

  // Kennzahlen aus docs/PLAN-M2b.md: unter 200 Aufgaben mindestens 100 Formen, keine öfter als 3 von 100
  const cells = LEVELS.flatMap((level) => FREI_BLOCK_IDS.map((block) => [level, block] as const))
  it.each(cells)('Stufe %i, %s: mindestens 100 Formen unter 200, keine öfter als 3 %%', (level, block) => {
    const stats = varietyStats(Array.from({ length: 200 }, (_, i) => task(block, level, i + 1).form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })

  it('jeder Anschluss eines Bausteins kommt vor', () => {
    const kinds = (block: FreiBlock) =>
      new Set(
        Array.from({ length: 120 }, (_, i) => task(block, 1, i + 1).scene).map((s) =>
          s.special.kind === 'kontakt' ? `kontakt-${s.special.surface}` : s.special.kind === 'los' && s.special.tilt > 0 ? 'los-schraeg' : s.special.kind,
        ),
      )
    expect([...kinds('lagerarten')].sort()).toEqual(['einspannung', 'fest', 'los', 'los-schraeg', 'pendel'])
    expect([...kinds('seilefedern')].sort()).toEqual(['feder', 'rolle', 'seil'])
    expect([...kinds('kontakt')].sort()).toEqual(['kante', 'kontakt-flat', 'kontakt-slope', 'kontakt-wall'])
  })
})
