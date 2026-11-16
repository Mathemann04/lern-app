import { describe, expect, it } from 'vitest'
import { ERRORS_BY_COURSE } from '../errorCatalog.ts'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import { BLOCK_CODES, FREI_BLOCKS, FREI_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { type Level, blockSeed, formatTaskNumber, parseTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { MECH_ERROR_RULES } from './errorRules.ts'
import type { Joint } from './freeBody.ts'
import { FREI_BLOCK_IDS, type FreiBlock, type FreiTask, buildFreiTask, freiTaskBlocks } from './freeBodyTasks.ts'
import { buildMechTask, nextFreiSeed } from './mechEngine.ts'
import type { Pt } from './planar.ts'
import type { PlanarFigure, PlanarReaction } from './planarFigure.ts'

// Freischneiden (M11 Schritt 2a): Gegenprobe der Freikörperbilder aus der Lagertabelle (docs/MECHANIK.md) und der Lage im
// Bild, Gleichgewicht mit eigener Rechnung (Seil zieht, glatte Berührung drückt, statisch bestimmt), falsche Bilder nie
// gleichwertig, Bild passt zur Aufgabe, jeder Fehler kommt vor und steht auf einer Karte, Abwechslung je Stufe und Baustein.

const LEVELS: readonly Level[] = [1, 2]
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
      // Namen von links nach rechts
      const names = [...t.scene.joints].sort((a, b) => a.at.x - b.at.x || a.at.y - b.at.y).map((j) => j.name)
      expect(names).toEqual(['A', 'B'].slice(0, names.length))
      for (const p of t.statics.points) expect(t.scene.joints.some((j) => j.name === p.name && same(j.at, p.at)) || p.name === 'C').toBe(true)
      // ohne Maßketten, die Antworten ohne Achsenkreuz
      expect(t.statics.dimsX).toEqual([])
      for (const st of t.steps) for (const c of st.choices) if (c.statics) expect(c.statics.kind === 'planar' && c.statics.compact).toBe(true)
    }
  })
})

describe('Freischneiden: Schritte und falsche Bilder', () => {
  it('Schritte je Stufe: Stufe 1 Kräfte und Wertigkeit, Stufe 2 Kräfte und ganzes Freikörperbild', () => {
    for (const t of SAMPLE) {
      const ids = t.steps.map((s) => s.id)
      if (t.ref.level === 1) expect(ids).toEqual(t.scene.special.kind === 'rolle' ? ['kraefte'] : ['kraefte', 'wertigkeit'])
      else expect(ids).toEqual(['kraefte', 'bild'])
      for (const st of t.steps) {
        expect(st.choices.filter((c) => c.correct)).toHaveLength(1)
        expect(st.choices.length).toBeGreaterThanOrEqual(st.id === 'wertigkeit' ? 3 : 4)
        expect(new Set(st.choices.map((c) => c.content)).size).toBe(st.choices.length)
        expect(st.question).toContain(st.id === 'bild' ? 'Freikörperbild' : `$${t.scene.special.name}$`)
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
    const own = MECH_ERROR_RULES.filter((r) => r.id.startsWith('tm-frei-'))
    const seen = new Set<string>()
    for (const t of SAMPLE)
      for (const st of t.steps)
        for (const c of st.choices.filter((x) => !x.correct)) {
          expect(c.errorRuleId, formatTaskNumber(t.ref)).toMatch(/^tm-frei-/)
          const rule = own.find((r) => r.id === c.errorRuleId)
          expect(rule).toBeDefined()
          expect(c.whyWrong).toEqual(rule!.why)
          seen.add(c.errorRuleId!)
        }
    expect([...seen].sort()).toEqual(own.map((r) => r.id).sort())
    const onCards = new Set(MECH_CARD_LIST.flatMap((c) => c.errors))
    for (const r of own) expect(onCards.has(r.id), r.id).toBe(true)
    expect(ERRORS_BY_COURSE['tm-frei'].map((e) => e.id).sort()).toEqual(own.map((r) => r.id).sort())
    expect(ERRORS_BY_COURSE['tm-lager'].some((e) => e.id.startsWith('tm-frei-'))).toBe(false)
  })

  it('Lernkarten der Schritte gibt es, ihre Beispiele sind Aufgaben zum Freischneiden mit dem passenden Thema', () => {
    const ids = new Set(MECH_CARD_LIST.map((c) => c.id))
    for (const t of SAMPLE) for (const c of t.cards) expect(ids.has(c), c).toBe(true)
    const shows: Record<string, (t: FreiTask) => boolean> = {
      'tm-freischneiden': (t) => t.steps.some((s) => s.id === 'bild'),
      'tm-wertigkeit': (t) => t.steps.some((s) => s.id === 'wertigkeit'),
      'tm-glatt': (t) => t.scene.special.kind === 'kontakt' || t.scene.special.kind === 'kante',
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

describe('Freischneiden: Nummern, Bausteine, Abwechslung', () => {
  it('Nummer mit Baustein hin und zurück, dieselbe Nummer gibt dieselbe Aufgabe', () => {
    const ref = { level: 2 as Level, seed: blockSeed('kontakt', 4711) }
    expect(formatTaskNumber(ref)).toBe('kontakt.2-4711')
    expect(parseTaskNumber('kontakt.2-4711')).toEqual(ref)
    expect(buildFreiTask(ref).form).toBe(buildFreiTask({ ...ref }).form)
    expect(freiTaskBlocks(ref)).toEqual(['kontakt'])
    for (const b of FREI_BLOCKS) expect(BLOCK_CODES[b.id]).toBeGreaterThan(58)
    expect(FREI_BLOCKS.map((b) => b.id)).toEqual([...FREI_BLOCK_IDS])
  })

  it('neue Nummer: nur angekreuzte Bausteine, nur spielbare Stufen im Katalog', () => {
    for (const level of LEVELS) {
      expect(FREI_PLAYABLE_COMBOS[level]).toEqual([...FREI_BLOCK_IDS])
      for (const chosen of [['kontakt'], ['lagerarten', 'seilefedern']]) {
        const parts = new Set<string>(chosen)
        for (let i = 0; i < 30; i++) {
          const seed = nextFreiSeed(level, parts)
          expect(chosen).toContain(freiTaskBlocks({ level, seed })[0])
        }
      }
    }
    expect(FREI_PLAYABLE_COMBOS[3]).toEqual([])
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
