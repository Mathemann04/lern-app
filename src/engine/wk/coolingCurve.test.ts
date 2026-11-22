import { describe, expect, it } from 'vitest'
import { COOLING_PLOT, coolingCurve, coolingRate, curvePoints, minMarkGap, pieceLengths, pieceMarks } from './coolingCurve.ts'
import { wkFigureById } from './figures.ts'
import { READING_SYSTEMS, coolingAlloys } from './generators/zustand.ts'
import { tapCoolingAlloys } from './generators/zustandTippen.ts'
import { PHASE_SYSTEMS, type Pt, coolingEvents, diagramOf, fieldOrder, fieldOutline, labelSpots, phaseSystemById, stateAt } from './phaseDiagram.ts'

// Abkühlkurve als Bild und nummerierte Stellen zum Antippen (M5 Schritt 2c-1): Die Kurve passt zu den Ereignissen der
// Senkrechten, die Nummern der Felder liegen in ihren Feldern, und die Ids der Bilder haben klare Grenzen.

// Punkt im Vieleck (Strahl nach rechts), unabhängig von stateAt
function inside(poly: readonly Pt[], p: Pt): boolean {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = [poly[i], poly[j]]
    if (a.t > p.t !== b.t > p.t && p.c < ((b.c - a.c) * (p.t - a.t)) / (b.t - a.t) + a.c) hit = !hit
  }
  return hit
}

describe('Abkühlkurve als Bild', () => {
  it('passt zur Senkrechten: Abschnitte lückenlos, Temperatur fällt, Haltepunkte waagrecht bei ihrer Temperatur, Knicke ändern die Steigung', () => {
    for (const s of PHASE_SYSTEMS) {
      const d = diagramOf(s)
      for (let c0 = 5; c0 <= 95; c0 += 5) {
        const context = `${s.id} bei ${c0} %`
        const curve = coolingCurve(d, c0)
        const events = coolingEvents(d, c0)
        const fields = curve.pieces.filter((p) => p.kind === 'field')
        const halts = curve.pieces.filter((p) => p.kind === 'halt')
        expect(fields.length, context).toBe(events.length + 1)
        expect(halts.map((h) => h.t), context).toEqual(events.filter((e) => e.kind === 'halt').map((e) => e.t))
        // lückenlos in der Zeit, von der oberen bis zur unteren Grenze
        curve.pieces.forEach((p, i) => {
          expect(p.to, context).toBeGreaterThan(p.from)
          if (i > 0) expect(p.from, context).toBe(curve.pieces[i - 1].to)
        })
        expect(curve.pieces[0].from).toBe(0)
        expect(curve.pieces.at(-1)!.to, context).toBeCloseTo(curve.duration, 9)
        const points = curvePoints(curve)
        expect(points[0].t, context).toBe(s.tMax)
        expect(points.at(-1)!.t, context).toBe(s.tMin)
        for (let i = 1; i < points.length; i++) expect(points[i].t, context).toBeLessThanOrEqual(points[i - 1].t)
        // jedes Feld eines Abschnitts ist das Feld der Senkrechten in seiner Mitte
        for (const p of fields) if (p.kind === 'field') expect(stateAt(d, c0, (p.tHi + p.tLo) / 2)?.field.id, context).toBe(p.field.id)
        // an jedem Knick ändert sich die Steigung (darum sieht man ihn), an der Liquidus wird die Kurve flacher
        for (const [i, e] of events.entries()) {
          if (e.kind === 'halt') continue
          const [above, below] = [fields[i], fields[i + 1]]
          if (above.kind !== 'field' || below.kind !== 'field') throw new Error(context)
          expect(coolingRate(above.field), `${context}: Knick bei ${e.t}`).not.toBe(coolingRate(below.field))
          if (e.line === 'liquidus') expect(coolingRate(below.field), context).toBeLessThan(coolingRate(above.field))
        }
      }
    }
  })

  it('Schmelze und Kristalle über einen Bereich kühlen langsamer ab als eine Phase allein', () => {
    const d = diagramOf(phaseSystemById('ab-linse-1')!)
    const [melt, mushy, solid] = coolingCurve(d, 50).pieces
    if (melt.kind !== 'field' || mushy.kind !== 'field' || solid.kind !== 'field') throw new Error('drei Abschnitte erwartet')
    expect(mushy.field.latex).toBe(String.raw`S + \alpha`)
    expect(coolingRate(mushy.field)).toBeLessThan(coolingRate(melt.field))
    expect(coolingRate(mushy.field)).toBeLessThan(coolingRate(solid.field))
  })
})

describe('Nummerierte Stellen zum Antippen', () => {
  it('jedes Feld bekommt genau eine Nummer, und sie steht in ihrem Feld', () => {
    for (const s of PHASE_SYSTEMS) {
      const d = diagramOf(s)
      const order = fieldOrder(d)
      expect([...order].sort(), s.id).toEqual(d.fields.map((f) => f.id).sort())
      const spots = labelSpots(d)
      for (const id of order) {
        const owners = d.fields.filter((f) => inside(fieldOutline(f, 40), spots[id]))
        expect(owners.map((f) => f.id), `${s.id}: ${id}`).toEqual([id])
      }
    }
  })

  it('Abkühlkurven mit Nummern: jeder Abschnitt lang genug, in fast jedem erfundenen System gibt es Legierungen dafür', () => {
    const usable = READING_SYSTEMS.filter((s) => tapCoolingAlloys(s).length > 0)
    expect(usable.length).toBeGreaterThanOrEqual(READING_SYSTEMS.length - 2)
    for (const s of usable) {
      for (const c0 of tapCoolingAlloys(s)) {
        expect(coolingAlloys(s), s.id).toContain(c0)
        const curve = coolingCurve(diagramOf(s), c0)
        expect(Math.min(...pieceLengths(curve)), `${s.id} bei ${c0} %`).toBeGreaterThanOrEqual(22)
        // Nummern so weit auseinander, dass sich ihre Flächen zum Antippen (Radius 12) nicht überlappen, und jede liegt näher an
        // ihrem eigenen Abschnitt als an jedem anderen
        expect(minMarkGap(curve), `${s.id} bei ${c0} %`).toBeGreaterThanOrEqual(26)
        const marks = pieceMarks(curve)
        const range = curve.tMax - curve.tMin
        const segment = (i: number) => {
          const p = curve.pieces[i]
          const [a, b] = p.kind === 'field' ? [p.tHi, p.tLo] : [p.t, p.t]
          const x = (time: number) => (time / curve.duration) * COOLING_PLOT.width
          const y = (t: number) => ((curve.tMax - t) / range) * COOLING_PLOT.height
          return [x(p.from), y(a), x(p.to), y(b)] as const
        }
        const distance = (m: { x: number; y: number }, i: number) => {
          const [x1, y1, x2, y2] = segment(i)
          const [dx, dy] = [x2 - x1, y2 - y1]
          const k = Math.max(0, Math.min(1, ((m.x - x1) * dx + (m.y - y1) * dy) / (dx * dx + dy * dy)))
          return Math.hypot(m.x - x1 - k * dx, m.y - y1 - k * dy)
        }
        marks.forEach((m, i) => {
          for (const j of curve.pieces.keys()) if (j !== i) expect(distance(m, j), `${s.id} bei ${c0} %: Nummer ${i + 1}`).toBeGreaterThan(distance(m, i))
        })
      }
    }
  })

  it('Ids: Diagramm mit Nummern nur ohne Namen, Abkühlkurve mit Legierung zwischen 0 und 100 %', () => {
    expect(wkFigureById('wk-zd:ab-rand-1,leer,nummern')).toMatchObject({ kind: 'phase', labeled: false, colored: false, numbered: true })
    expect(wkFigureById('wk-zd:ab-rand-1,farbig,nummern')).toMatchObject({ kind: 'phase', labeled: false, colored: true, numbered: true })
    expect(wkFigureById('wk-zd:ab-rand-1')).toMatchObject({ labeled: true, colored: true, numbered: false })
    expect(wkFigureById('wk-ak:ab-eutektisch-1,c20')).toMatchObject({ kind: 'cooling', system: 'ab-eutektisch-1', c0: 20, labeled: true, numbered: false })
    expect(wkFigureById('wk-ak:ab-eutektisch-1,c30,leer,nummern')).toMatchObject({ labeled: false, numbered: true })
    // A-B peritektisch 3 bei 10 % B: Die Nummern 1 und 2 lägen fast übereinander (unabhängige Prüfung von 2c-1)
    expect(wkFigureById('wk-ak:ab-peritektisch-3,c10,nummern')).toBeUndefined()
    expect(wkFigureById('wk-ak:ab-peritektisch-3,c10')).toBeDefined()
    for (const bad of ['wk-zd:ab-rand-1,nummern', 'wk-ak:ab-eutektisch-1', 'wk-ak:ab-eutektisch-1,20', 'wk-ak:ab-eutektisch-1,c0', 'wk-ak:ab-eutektisch-1,c100', 'wk-ak:xy,c20', 'wk-ak:ab-eutektisch-1,c20,bunt']) {
      expect(wkFigureById(bad), bad).toBeUndefined()
    }
  })

  it('ohne Namen verrät die Abkühlkurve weder Typ noch Feld, nur die Form der Abschnitte', () => {
    for (const s of READING_SYSTEMS) {
      for (const c0 of tapCoolingAlloys(s)) {
        const figure = wkFigureById(`wk-ak:${s.id},c${c0},leer,nummern`)!
        expect(figure.description).not.toMatch(/eutekt|peritekt|Linse|mischbar|Liquidus|Solidus|Solvus|Schmelze|Kristall|Knick|Haltepunkt/)
        expect(figure.caption).not.toMatch(/eutekt|peritekt|Linse|mischbar|Liquidus|Solidus|Solvus/)
      }
    }
  })
})
