import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { createRng } from '../random/rng.ts'
import { rat, ratToNumber } from '../rational.ts'
import { CENTRE_FORMS, type Cut, SIZES, centreD1, centreExact, maxForce, nextSize } from './centre.ts'
import { konFigure, konFigureText } from './figures.ts'
import { KON_MISCONCEPTIONS } from './misconceptions/index.ts'
import { type Shaft, accessOf, chipShare, cornersOf, keptShare, lengthOf, randomShaft, reliefAt, setupsOf, shapeOf, thickest } from './shaft.ts'
import { CONE, HOLE_VARIANTS, METRICS, coneHeight, coreDepth, fullDepth, maxThread, tapResult } from './thread.ts'
import { HOLE_PLAY, PLAY_METRIC, centreId, centreLoadId, centreLoadOpenId, centresId, collarId, holeId, holePlayId, seatsId, shaftId, shoulderId, shoulderPlayId } from './turnFigures.ts'
import { GRINDING_SPOTS, TURNING_SPOTS, TURN_SPOTS, turnSpotId } from './turnSpots.ts'
import { CORNER_FORMS, bestForm, cornerContour, isSharp, ringGap, wheelRunsFree } from './undercut.ts'

// Grundlagen von „Gestaltung spanend gefertigter Teile“ (M15 Schritt 3b): Welle, Gewindegrundloch, Zentrierbohrung, Wellenabsatz und die
// Stellen an Drehteilen. Die Aufgaben selbst rechnet spanteileRechnung.test.ts nach.

const shaftOf = (...ds: number[]): Shaft => ds.map((d) => ({ d, l: 20 }))

describe('Welle', () => {
  it('Aufspannungen: abfallend eine, Dickes in der Mitte zwei, Tal bleibt verdeckt', () => {
    expect(setupsOf(shaftOf(52, 44, 28))).toBe('eine')
    expect(setupsOf(shaftOf(28, 44, 52))).toBe('eine')
    expect(setupsOf(shaftOf(28, 52, 44))).toBe('zwei')
    expect(setupsOf(shaftOf(44, 28, 52))).toBe('tal')
    expect(shaftOf(44, 28, 52).map((_, i, s) => accessOf(s, i))).toEqual(['links', 'keine', 'beide'])
  })

  it('zufällige Wellen haben die verlangte Art und lauter verschiedene Durchmesser', () => {
    const rng = createRng('wellen')
    for (const kind of ['eine', 'zwei', 'tal'] as const)
      for (const count of [3, 4, 5])
        for (let i = 0; i < 60; i++) {
          const s = randomShaft(rng, count, kind)
          expect(setupsOf(s), shapeOf(s)).toBe(kind)
          expect(new Set(s.map((x) => x.d)).size).toBe(count)
        }
  })

  it('Späne und Rest ergeben zusammen das Rohteil, gleich dick heißt keine Späne, umgedreht ändert sich nichts', () => {
    const section = fc.record({ d: fc.integer({ min: 10, max: 120 }), l: fc.integer({ min: 4, max: 200 }) })
    fc.assert(
      fc.property(fc.array(section, { minLength: 2, maxLength: 5 }), (s) => {
        // in Scheiben von 1 mm aufaddiert
        const discs = s.flatMap((x) => Array.from({ length: x.l }, () => Math.PI * (x.d / 2) ** 2))
        const kept = discs.reduce((a, b) => a + b, 0) / (Math.PI * (thickest(s) / 2) ** 2 * lengthOf(s))
        expect(ratToNumber(keptShare(s))).toBeCloseTo(kept, 9)
        expect(ratToNumber(chipShare(s))).toBeCloseTo(1 - kept, 9)
        expect(chipShare([...s].reverse())).toEqual(chipShare(s))
      }),
    )
    expect(ratToNumber(chipShare(shaftOf(40, 40)))).toBe(0)
  })

  it('jede Schulter hat eine Innenecke und eine Außenkante, nur die Innenecke bekommt einen Freistich', () => {
    const seats = [{ d: 26, l: 20, ground: true, face: true }, { d: 44, l: 20 }, { d: 20, l: 20, thread: true }, { d: 32, l: 20 }]
    const corners = cornersOf(seats)
    expect(corners.map((c) => `${c.at}${c.kind[0]}`)).toEqual(['0i', '0a', '1i', '1a', '2i', '2a'])
    expect(corners.map((c) => reliefAt(seats, c))).toEqual(['F', 'keiner', 'gewinde', 'keiner', 'gewinde', 'keiner'])
    expect(cornersOf(shaftOf(30, 30))).toEqual([])
  })
})

describe('Gewindegrundloch', () => {
  it('Bohrkegel: 0,3 · d passt auf 1 % zum Spitzenwinkel 118°', () => {
    expect(Math.abs(ratToNumber(CONE) / (0.5 / Math.tan((59 * Math.PI) / 180)) - 1)).toBeLessThan(0.01)
  })

  it('Kernlochtiefe, volle Tiefe und größte Gewindelänge passen zusammen', () => {
    for (const x of METRICS) {
      expect(ratToNumber(x.core), `M${x.m}`).toBeLessThan(x.m)
      const most = maxThread(60, 4, x)
      expect(60 - ratToNumber(fullDepth(most, x)), `M${x.m}`).toBeCloseTo(4, 9)
      expect(ratToNumber(coreDepth(rat(20), x.runout))).toBe(20 + x.runout)
    }
  })

  it('zum Anfassen: zu flach fehlen Gänge, ab Gewinde und Auslauf ist es voll, zu tief kommt die Spitze heraus', () => {
    const results = Array.from({ length: HOLE_PLAY.max - HOLE_PLAY.min + 1 }, (_, i) => ({ core: HOLE_PLAY.min + i, ...tapResult(HOLE_PLAY.min + i, HOLE_PLAY.thread, PLAY_METRIC, HOLE_PLAY.wall) }))
    const enough = HOLE_PLAY.thread + PLAY_METRIC.runout
    for (const r of results) {
      expect(r.stop, String(r.core)).toBe(r.core < enough)
      expect(r.missing, String(r.core)).toBe(Math.max(0, enough - r.core))
      expect(r.full + r.missing).toBe(HOLE_PLAY.thread)
      expect(r.breaks, String(r.core)).toBe(r.core + ratToNumber(coneHeight(PLAY_METRIC.core)) > HOLE_PLAY.wall)
    }
    // alle drei Fälle lassen sich einstellen
    expect(results.some((r) => r.stop) && results.some((r) => !r.stop && !r.breaks) && results.some((r) => r.breaks)).toBe(true)
    expect(HOLE_PLAY.start).toBeLessThan(enough)
  })
})

describe('Zentrierbohrung', () => {
  const cut = fc.record({ a: fc.integer({ min: 5, max: 40 }), f: fc.integer({ min: 5, max: 60 }), rm: fc.integer({ min: 300, max: 1200 }) }).map(({ a, f, rm }): Cut => ({ a: rat(a, 10), f: rat(f, 100), rm }))

  it('mehr Gewicht oder Spanquerschnitt braucht mehr, ein festerer Stahl weniger; die Umkehrung trifft wieder die Kraft', () => {
    fc.assert(
      fc.property(cut, fc.integer({ min: 20, max: 5000 }), (c, force) => {
        const own = 1.15 * Math.sqrt(((force + 2.5 * ratToNumber(c.a) * ratToNumber(c.f) * c.rm) * 2.9) / c.rm)
        const d = centreExact(rat(force), c)
        expect(d).toBeCloseTo(own, 9)
        expect(centreExact(rat(2 * force), c)).toBeGreaterThan(d)
        expect(centreExact(rat(force), { ...c, a: rat(c.a.n * 2n, c.a.d) })).toBeGreaterThan(d)
        expect(centreExact(rat(force), { ...c, rm: 2 * c.rm })).toBeLessThan(d)
        expect(Math.abs(maxForce(d, c) / force - 1)).toBeLessThan(1e-6)
      }),
    )
  })

  it('gewählt wird die kleinste Größe, die reicht', () => {
    expect(ratToNumber(centreD1(rat(320), { a: rat(2), f: rat(3, 10), rm: 600 }))).toBe(2.79)
    expect(nextSize(2.79)).toBe(3.15)
    expect(nextSize(4)).toBe(4)
    expect(nextSize(11)).toBeUndefined()
    expect([...SIZES].sort((a, b) => a - b)).toEqual(SIZES)
  })

  it('vier Formen, die Beschreibung im Bild nennt keinen Buchstaben', () => {
    expect(CENTRE_FORMS.map((f) => f.id).join('')).toBe('RABC')
    for (const f of CENTRE_FORMS) expect(konFigureText(konFigure(centreId(f.id))!), f.id).not.toMatch(/Form [RABC]/)
    expect(konFigureText(konFigure(centresId(true))!)).not.toMatch(/Form [RABC]/)
    // das Bild in der Aufgabe sagt nicht, dass jede Spitze die Hälfte trägt
    expect(konFigureText(konFigure(centreLoadOpenId)!)).not.toMatch(/halb/)
    expect(konFigureText(konFigure(centreLoadId)!)).toMatch(/halbe Gewicht/)
  })
})

describe('Wellenabsatz', () => {
  it('Schleifscheibe, Ring und Kerbe: je Eckform das richtige Urteil', () => {
    const table = CORNER_FORMS.map((f) => [f, wheelRunsFree(f, 'mantel'), wheelRunsFree(f, 'beide'), ringGap(f) === 0, isSharp(f)])
    expect(table).toEqual([
      ['scharf', false, false, true, true],
      ['rund', false, false, false, false],
      ['E', true, false, true, false],
      ['F', true, true, true, false],
    ])
    // die beste Form erfüllt alles, und E schneidet nicht unnötig in die Schulter
    for (const faces of ['mantel', 'beide'] as const) {
      const best = bestForm(faces)
      expect(wheelRunsFree(best, faces) && ringGap(best) === 0 && !isSharp(best), faces).toBe(true)
    }
    expect(bestForm('mantel')).toBe('E')
  })

  it('Umriss: läuft vom Mantel zur Schulter, E bleibt vor der Schulter, F schneidet hinein, keine Linie kreuzt eine andere', () => {
    for (const form of CORNER_FORMS) {
      const p = cornerContour(form, 40, 40)
      expect([p[0], p.at(-1)], form).toEqual([{ x: -40, y: 0 }, { x: 0, y: 40 }])
      const right = Math.max(...p.map((q) => q.x))
      if (form === 'F') expect(right, form).toBeGreaterThan(1)
      else expect(right, form).toBeLessThanOrEqual(1e-9)
      const low = Math.min(...p.map((q) => q.y))
      if (form === 'E' || form === 'F') expect(low, form).toBeLessThan(-1)
      else expect(low, form).toBeGreaterThanOrEqual(-1e-9)
      const side = (a: (typeof p)[number], b: (typeof p)[number], c: (typeof p)[number]) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
      for (let i = 0; i + 1 < p.length; i++)
        for (let j = i + 2; j + 1 < p.length; j++) {
          const crosses = side(p[i], p[i + 1], p[j]) * side(p[i], p[i + 1], p[j + 1]) < -1e-9 && side(p[j], p[j + 1], p[i]) * side(p[j], p[j + 1], p[i + 1]) < -1e-9
          expect(crosses, `${form} ${i}/${j}`).toBe(false)
        }
    }
  })
})

describe('Stellen an Dreh- und Schleifteilen', () => {
  it('Mangel, Abhilfe und Grund sind überall verschieden, jede hat drei falsche Gründe und drei falsche Abhilfen', () => {
    for (const key of ['name', 'flaw', 'fix', 'reason'] as const) expect(new Set(TURN_SPOTS.map((s) => s[key])).size, key).toBe(TURN_SPOTS.length)
    for (const s of TURN_SPOTS) {
      expect(s.wrongReasons.length, s.id).toBeGreaterThanOrEqual(3)
      expect(s.wrongFixes.length, s.id).toBeGreaterThanOrEqual(3)
      const all = [s.reason, s.fix, ...s.wrongReasons.map((w) => w[0]), ...s.wrongFixes.map((w) => w[0])]
      expect(new Set(all).size, s.id).toBe(all.length)
      for (const id of [s.mis, ...s.wrongReasons.map((w) => w[1]), ...s.wrongFixes.map((w) => w[1])]) expect(KON_MISCONCEPTIONS['kon-spanteile'].names.some((m) => m.id === id), `${s.id}: ${id}`).toBe(true)
    }
    expect([...TURNING_SPOTS, ...GRINDING_SPOTS].map((s) => s.id).sort()).toEqual(TURN_SPOTS.map((s) => s.id).sort())
  })

  it('beide Ausführungen haben ein Bild, die Beschreibung wertet nicht', () => {
    for (const s of TURN_SPOTS) {
      const texts = (['gut', 'schlecht'] as const).map((side) => konFigureText(konFigure(turnSpotId(s.id, side))!))
      expect(new Set(texts).size, s.id).toBe(2)
      for (const text of texts) expect(text, s.id).not.toMatch(/\bgut\b|schlecht|falsch|richtig|besser|günstig/i)
    }
  })
})

describe('Ids der Bilder', () => {
  it('aus den Bausteinen gebaut, ergeben sie wieder dieselben Angaben', () => {
    const shaft = [{ d: 28, l: 16 }, { d: 52, l: 24 }]
    expect(konFigure(shaftId(shaft, { clamp: 'rechts', numbers: true, stock: true }))).toEqual({ kind: 'shaft', shaft, clamp: 'rechts', numbers: true, stock: true })
    expect(konFigure(collarId({ d: 80, l: 20 }, { d: 40, l: 180 }))).toEqual({ kind: 'collar', collar: { d: 80, l: 20 }, rod: { d: 40, l: 180 } })
    const seats = [{ d: 26, l: 20, ground: true, face: true }, { d: 44, l: 20 }]
    expect(konFigure(seatsId(seats, cornersOf(seats)))).toEqual({ kind: 'seats', seats, corners: cornersOf(seats) })
    for (const v of HOLE_VARIANTS) expect(konFigure(holeId(10, 20, 36, v))).toMatchObject({ kind: 'blindhole', variant: v, thread: 20, wall: 36, mode: 'leer' })
    expect(konFigure(holeId(10, 20, 36, 'gut', 'masse'))).toMatchObject({ mode: 'masse' })
    expect(konFigure(holePlayId(27))).toEqual({ kind: 'holeplay', core: 27 })
    expect(konFigure(holePlayId())).toEqual({ kind: 'holeplay', core: HOLE_PLAY.start })
    expect(konFigure(shoulderId('E', 'mantel', true))).toEqual({ kind: 'shoulder', form: 'E', faces: 'mantel', ring: true })
    expect(konFigure(shoulderPlayId('F', 'beide'))).toEqual({ kind: 'shoulderplay', form: 'F', faces: 'beide' })
  })
})
