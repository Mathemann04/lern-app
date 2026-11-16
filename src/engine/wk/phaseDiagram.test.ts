import { describe, expect, it } from 'vitest'
import { meltingPointOf } from './materials.ts'
import {
  type Diagram,
  PHASE_SYSTEMS,
  type PhaseSystem,
  cAt,
  coolingEvents,
  diagramOf,
  eutecticStructure,
  isCurveLine,
  isHorizontalLine,
  lever,
  phaseSystemById,
  stateAt,
  tAt,
  tRange,
} from './phaseDiagram.ts'

// Zweistoffsysteme (M5 Schritt 2a): Tests aus docs/PLAN-M5.md, „Teil B: Technik“

// Zufallszahlen mit festem Startwert, damit ein Fehler wiederholbar ist
function random(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 2 ** 32
  }
}

const curves = (d: Diagram) => d.lines.filter(isCurveLine).map((l) => l.curve)
const horizontals = (d: Diagram) => d.lines.filter(isHorizontalLine)
const near = (x: number, y: number, eps = 1e-6) => Math.abs(x - y) <= eps

describe.each(PHASE_SYSTEMS.map((s) => [s.id, s] as const))('Zweistoffsystem %s', (_, system: PhaseSystem) => {
  const d = diagramOf(system)

  it('Linien sind monoton; zu jeder Zusammensetzung gehört höchstens eine Temperatur', () => {
    for (const k of [...curves(d), ...d.fields.flatMap((f) => f.bands.flatMap((b) => [b.left, b.right]))]) {
      const span = k.to.c - k.from.c
      if (span === 0) expect(k.bow).toBe(0)
      else expect(Math.abs(k.bow)).toBeLessThan(Math.abs(span))
      expect(k.from.t).not.toBe(k.to.t)
    }
    for (const k of curves(d)) {
      for (let i = 1; i < 10; i++) {
        const t = k.from.t + ((k.to.t - k.from.t) * i) / 10
        expect(tAt(k, cAt(k, t))).toBeCloseTo(t, 6)
      }
    }
  })

  it('Bänder liegen im Bereich ihrer Linien, schließen in einem Feld lückenlos aneinander und sind innen breiter als null', () => {
    for (const f of d.fields) {
      expect(f.bands.length, f.id).toBeGreaterThan(0)
      f.bands.forEach((b, i) => {
        expect(b.tHi, f.id).toBeGreaterThan(b.tLo)
        if (i > 0) expect(b.tLo, f.id).toBe(f.bands[i - 1].tHi)
        for (const k of [b.left, b.right]) {
          const [lo, hi] = tRange(k)
          expect(b.tLo, f.id).toBeGreaterThanOrEqual(lo - 1e-9)
          expect(b.tHi, f.id).toBeLessThanOrEqual(hi + 1e-9)
        }
        for (let j = 1; j < 20; j++) {
          const t = b.tLo + ((b.tHi - b.tLo) * j) / 20
          expect(cAt(b.right, t) - cAt(b.left, t), `${f.id} bei ${t}`).toBeGreaterThan(0)
        }
      })
      expect(f.phases.length === 1 || f.phases.length === 2, f.id).toBe(true)
    }
  })

  it('Felder überdecken das Diagramm lückenlos und ohne Überlappung', () => {
    const next = random(17)
    const counts = new Map<string, number>()
    for (let i = 0; i < 3000; i++) {
      const c0 = 0.01 + next() * 99.98
      const t = system.tMin + next() * (system.tMax - system.tMin)
      const state = stateAt(d, c0, t)
      expect(state, `c₀ = ${c0}, T = ${t}`).not.toBeNull()
      counts.set(state!.field.id, (counts.get(state!.field.id) ?? 0) + 1)
    }
    // jedes Feld wird getroffen (keines ist leer oder verdeckt)
    expect([...counts.keys()].sort()).toEqual(d.fields.map((f) => f.id).sort())
  })

  it('Linien treffen sich in den besonderen Punkten: Enden bei den Schmelztemperaturen, auf einer Waagrechten oder unten', () => {
    const special = [
      { c: 0, t: system.tA },
      { c: 100, t: system.tB },
    ]
    for (const k of curves(d)) {
      for (const p of [k.from, k.to]) {
        const atMelting = special.some((q) => near(q.c, p.c) && near(q.t, p.t))
        const onHorizontal = horizontals(d).some((h) => near(h.t, p.t) && p.c >= h.c1 - 1e-9 && p.c <= h.c2 + 1e-9)
        const atBottom = near(p.t, system.tMin)
        expect(atMelting || onHorizontal || atBottom, `Ende (${p.c}, ${p.t})`).toBe(true)
      }
    }
    // Ein Linienende auf einer Waagrechten liegt an deren Ende oder genau am eutektischen bzw. peritektischen Punkt
    const named = d.points.filter((p) => p.id === 'E' || p.id === 'P')
    for (const k of curves(d)) {
      for (const p of [k.from, k.to]) {
        for (const h of horizontals(d).filter((x) => near(x.t, p.t) && p.c >= x.c1 - 1e-9 && p.c <= x.c2 + 1e-9)) {
          const ok = near(p.c, h.c1) || near(p.c, h.c2) || named.some((q) => near(q.c, p.c) && near(q.t, p.t))
          expect(ok, `${h.id}: Linienende bei ${p.c}`).toBe(true)
        }
      }
    }
    // An E und P treffen sich mindestens zwei Linien, und der Punkt liegt auf einer Waagrechten (P zwischen ihren Enden)
    for (const q of named) {
      const meeting = curves(d).filter((k) => [k.from, k.to].some((p) => near(p.c, q.c) && near(p.t, q.t)))
      expect(meeting.length, q.id).toBeGreaterThanOrEqual(2)
      const h = horizontals(d).find((x) => near(x.t, q.t))!
      expect(h, q.id).toBeDefined()
      if (q.id === 'P') expect(q.c > h.c1 && q.c < h.c2, 'P zwischen den Enden').toBe(true)
      else expect(q.c >= h.c1 && q.c <= h.c2, 'E auf der Waagrechten').toBe(true)
    }
    // Jede Waagrechte beginnt und endet an einem Linienende oder an einer Achse
    for (const h of horizontals(d)) {
      for (const c of [h.c1, h.c2]) {
        const end = c === 0 || c === 100 || curves(d).some((k) => [k.from, k.to].some((p) => near(p.c, c) && near(p.t, h.t)))
        expect(end, `${h.id} bei ${c}`).toBe(true)
      }
    }
  })

  it('Anteile liegen zwischen 0 und 100 % und erfüllen die Massenbilanz', () => {
    const next = random(5)
    for (let i = 0; i < 2000; i++) {
      const c0 = 0.01 + next() * 99.98
      const t = system.tMin + next() * (system.tMax - system.tMin)
      const state = stateAt(d, c0, t)!
      const sum = state.phases.reduce((acc, p) => acc + p.w, 0)
      const balance = state.phases.reduce((acc, p) => acc + p.w * p.c, 0)
      expect(sum).toBeCloseTo(1, 12)
      expect(balance).toBeCloseTo(c0, 9)
      for (const p of state.phases) {
        expect(p.w).toBeGreaterThanOrEqual(0)
        expect(p.w).toBeLessThanOrEqual(1)
      }
      // Die Konodenenden liegen links und rechts der Legierung
      if (state.phases.length === 2) expect(state.phases[0].c < c0 && c0 < state.phases[1].c).toBe(true)
    }
  })

  it('auf der Grenze eines Zweiphasenfelds ist ein Anteil 100 %, knapp daneben fast 100 %', () => {
    for (const f of d.fields.filter((x) => x.phases.length === 2)) {
      for (const b of f.bands) {
        const t = (b.tLo + b.tHi) / 2
        const [l, r] = [cAt(b.left, t), cAt(b.right, t)]
        expect(lever(l, l, r).wLeft).toBe(1)
        expect(lever(r, l, r).wRight).toBe(1)
        if (l > 0.01) expect(stateAt(d, l + 1e-5, t)!.phases[0].w).toBeGreaterThan(0.9999)
        if (r < 99.99) expect(stateAt(d, r - 1e-5, t)!.phases[1].w).toBeGreaterThan(0.9999)
      }
    }
  })

  it('auf einer Dreiphasen-Waagrechten gibt es keinen Zustand (kein Hebel), knapp darüber und darunter verschiedene Felder', () => {
    for (const h of horizontals(d)) {
      for (const share of [0.2, 0.5, 0.8]) {
        const c0 = h.c1 + (h.c2 - h.c1) * share
        if (c0 <= 0 || c0 >= 100) continue
        expect(stateAt(d, c0, h.t), `${h.id} bei ${c0}`).toBeNull()
        const [above, below] = [stateAt(d, c0, h.t + 0.01), stateAt(d, c0, h.t - 0.01)]
        expect(above && below && above.field.id !== below.field.id, `${h.id} bei ${c0}`).toBe(true)
      }
    }
  })
})

describe('Zweistoffsysteme: Eutektikum und Gefüge', () => {
  it('Gefügeanteile direkt unter T_E passen zum Hebel direkt darüber', () => {
    for (const system of PHASE_SYSTEMS.filter((s) => s.type === 'eutectic' || s.type === 'eutecticSolubility')) {
      const d = diagramOf(system)
      if (system.type !== 'eutectic' && system.type !== 'eutecticSolubility') continue
      const [lo, hi] = system.type === 'eutectic' ? [0, 100] : [system.alphaMax, system.betaMax]
      for (const share of [0.1, 0.3, 0.6, 0.9]) {
        const c0 = lo + (hi - lo) * share
        if (Math.abs(c0 - system.cE) < 0.5) continue
        const structure = eutecticStructure(d, c0)!
        const above = stateAt(d, c0, system.tE + 1e-6)!
        const primary = above.phases.find((p) => p.phase.id === structure.primary.id)!
        expect(primary, `${system.id} bei ${c0}`).toBeDefined()
        expect(primary.w).toBeCloseTo(structure.wPrimary, 4)
        expect(structure.wPrimary + structure.wEutectic).toBeCloseTo(1, 12)
        // Formeln der Vorlesung (docs/WERKSTOFFKUNDE.md): untereutektisch (c_E − c₀)/(c_E − Grenze), übereutektisch (c₀ − c_E)/(Grenze − c_E)
        const expected = c0 < system.cE ? (system.cE - c0) / (system.cE - lo) : (c0 - system.cE) / (hi - system.cE)
        expect(structure.wPrimary).toBeCloseTo(expected, 12)
        // Direkt darunter: zwei feste Phasen mit den Enden der Waagrechten
        const below = stateAt(d, c0, system.tE - 1e-6)!
        expect(below.phases.map((p) => p.c)).toEqual([expect.closeTo(lo, 3), expect.closeTo(hi, 3)])
      }
      expect(eutecticStructure(d, system.cE)).toMatchObject({ wPrimary: 0, wEutectic: 1 })
    }
  })

  it('kennt keine Gefügeanteile außerhalb der Waagrechten und bei anderen Typen', () => {
    expect(eutecticStructure(diagramOf(phaseSystemById('ag-cu')!), 5)).toBeNull()
    expect(eutecticStructure(diagramOf(phaseSystemById('cu-ni')!), 50)).toBeNull()
  })
})

describe('Zweistoffsysteme: Abkühlkurven', () => {
  const kinds = (id: string, c0: number) => coolingEvents(diagramOf(phaseSystemById(id)!), c0).map((e) => `${e.kind}:${e.line}`)

  it('reiner Stoff: ein Haltepunkt bei der Schmelztemperatur', () => {
    expect(coolingEvents(diagramOf(phaseSystemById('cu-ni')!), 0)).toEqual([{ t: 1085, kind: 'halt', line: 'melting', above: null, below: null }])
    expect(coolingEvents(diagramOf(phaseSystemById('bi-cd')!), 100)[0]).toMatchObject({ t: 321, kind: 'halt' })
  })

  it('Linse: zwei Knicke (Liquidus, dann Solidus), kein Haltepunkt; dazwischen das Erstarrungsintervall', () => {
    for (const c0 of [10, 35, 50, 80]) {
      const events = coolingEvents(diagramOf(phaseSystemById('cu-ni')!), c0)
      expect(events.map((e) => `${e.kind}:${e.line}`)).toEqual(['knick:liquidus', 'knick:solidus'])
      expect(events[0].t).toBeGreaterThan(events[1].t)
      expect(events[0]).toMatchObject({ above: 'S', below: 'S+alpha' })
      expect(events[1]).toMatchObject({ above: 'S+alpha', below: 'alpha' })
    }
  })

  it('eutektisch: Knick an der Liquidus, dann Haltepunkt bei T_E; genau eutektisch nur der Haltepunkt', () => {
    expect(kinds('bi-cd', 20)).toEqual(['knick:liquidus', 'halt:eutectic'])
    expect(kinds('bi-cd', 70)).toEqual(['knick:liquidus', 'halt:eutectic'])
    expect(kinds('bi-cd', 40)).toEqual(['halt:eutectic'])
    expect(coolingEvents(diagramOf(phaseSystemById('bi-cd')!), 40)[0]).toMatchObject({ t: 146, above: 'S', below: 'A+B' })
  })

  it('Randlöslichkeit: in der Löslichkeit kein Eutektikum, aber Ausscheidung an der Solvus (schwacher Knick)', () => {
    expect(kinds('ab-rand-1', 3)).toEqual(['knick:liquidus', 'knick:solidus'])
    expect(kinds('ab-rand-1', 10)).toEqual(['knick:liquidus', 'knick:solidus', 'schwach:solvus'])
    expect(kinds('ab-rand-1', 30)).toEqual(['knick:liquidus', 'halt:eutectic'])
    expect(kinds('ab-rand-1', 60)).toEqual(['halt:eutectic'])
    expect(kinds('ab-rand-1', 90)).toEqual(['knick:liquidus', 'knick:solidus', 'schwach:solvus'])
  })

  it('peritektisch: Haltepunkt bei T_P, danach je nach Lage Solidus und Solvus', () => {
    expect(kinds('ab-peritektisch-1', 30)).toEqual(['knick:liquidus', 'halt:peritectic'])
    expect(kinds('ab-peritektisch-1', 50)).toEqual(['knick:liquidus', 'halt:peritectic', 'knick:solidus', 'schwach:solvus'])
    expect(kinds('ab-peritektisch-1', 60)).toEqual(['knick:liquidus', 'halt:peritectic', 'knick:solidus'])
    expect(kinds('ab-peritektisch-1', 15)).toEqual(['knick:liquidus', 'knick:solidus', 'schwach:solvus'])
    expect(kinds('ab-peritektisch-1', 85)).toEqual(['knick:liquidus', 'knick:solidus'])
    const events = coolingEvents(diagramOf(phaseSystemById('ab-peritektisch-1')!), 60)
    expect(events[1]).toMatchObject({ t: 900, above: 'S+alpha', below: 'S+beta' })
  })

  it('unmischbar: zwei Haltepunkte bei den Schmelztemperaturen', () => {
    const events = coolingEvents(diagramOf(phaseSystemById('fe-pb')!), 30)
    expect(events.map((e) => [e.kind, e.t])).toEqual([
      ['halt', 1538],
      ['halt', 327],
    ])
    expect(events.map((e) => e.below)).toEqual(['A+SB', 'A+B'])
  })

  it('Knicke liegen genau auf den Linien', () => {
    for (const system of PHASE_SYSTEMS) {
      const d = diagramOf(system)
      for (const c0 of [7, 23, 41, 66, 93]) {
        for (const e of coolingEvents(d, c0)) {
          if (e.kind === 'halt') expect(horizontalAt(d, e.t, c0), `${system.id} ${c0}`).toBe(true)
          else expect(d.lines.some((l) => isCurveLine(l) && l.kind === e.line && near(tAt(l.curve, c0) ?? Number.NaN, e.t)), `${system.id} ${c0}`).toBe(true)
        }
      }
    }
  })
})

const horizontalAt = (d: Diagram, t: number, c0: number) => d.lines.some((l) => !isCurveLine(l) && near(l.t, t) && c0 > l.c1 && c0 < l.c2)

describe('Zweistoffsysteme: Eckwerte der echten Systeme', () => {
  it('Schmelztemperaturen wie in der Kennwerttabelle, Eckwerte wie in den Quellen', () => {
    const system = (id: string) => phaseSystemById(id)!
    for (const s of PHASE_SYSTEMS.filter((x) => x.source)) {
      expect(s.tA, s.id).toBe(meltingPointOf(s.a))
      expect(s.tB, s.id).toBe(meltingPointOf(s.b))
    }
    expect(system('ag-cu')).toMatchObject({ tE: 779, cE: 28.4, alphaMax: 8.3, betaMax: 92.5 })
    expect(system('bi-cd')).toMatchObject({ tA: 271, tB: 321, tE: 146, cE: 40 })
  })

  it('echte Systeme nennen ihre Quelle, erfundene heißen A und B', () => {
    for (const s of PHASE_SYSTEMS) {
      if (s.id.startsWith('ab-')) expect([s.a, s.b, s.source]).toEqual(['A', 'B', undefined])
      else expect(s.source, s.id).toBeTruthy()
    }
  })

  it('jeder Typ der Vorlesung hat mindestens zwei Systeme', () => {
    for (const type of ['immiscible', 'lens', 'eutectic', 'eutecticSolubility', 'peritectic'] as const) {
      expect(PHASE_SYSTEMS.filter((s) => s.type === type).length, type).toBeGreaterThanOrEqual(2)
    }
  })
})
