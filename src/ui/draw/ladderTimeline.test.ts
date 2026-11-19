import { describe, expect, it } from 'vitest'
import { ladderFigure } from '../../engine/logs/ladder.ts'
import { buildLogTaskFrom } from '../../engine/logs/tasks.ts'
import { HOP_MS, ladderDuration, ladderMoment, ladderStart } from './ladderTimeline.ts'

// Ablauf der „Hochzahlen-Leiter“ (M13 Schritt 5c-3c): Anfang, Ende und jeder Zwischenstand bleiben auf der Leiter; am Ende
// stehen die Pfeile aneinander bzw. ganz da.

const figures = Array.from({ length: 120 }, (_, i) => ladderFigure(buildLogTaskFrom(1, i + 1))).filter((f) => f !== null)

describe('Ablauf der Hochzahlen-Leiter', () => {
  it('Anfang: beim Aneinandersetzen jeder Pfeil von der Stelle 0 zu seiner Zahl, beim Abzählen alle Pfeile ganz', () => {
    for (const f of figures) {
      const m = ladderStart(f)
      f.ladders.forEach((l, i) => {
        l.rows.forEach((r, j) => {
          const a = m.rows[i][j]
          expect(a.from).toBe(0)
          expect(a.to).toBe(l.mode === 'chain' ? r.start : r.to)
          expect(a.tip).toBe(l.mode === 'chain' ? r.startTip : r.chainTip)
          expect(a.full).toBe(l.mode === 'count')
        })
        expect(m.totals[i]).toBeNull()
      })
    }
  })

  it('Ende: Pfeile aneinander, der Pfeil des Ganzen bis zum Ende der Kette; danach bleibt es so', () => {
    for (const f of figures) {
      const d = ladderDuration(f)
      expect(d).toBeGreaterThan(0)
      for (const ms of [d, d + 1000, Infinity]) {
        const m = ladderMoment(f, ms)
        expect(m.done).toBe(true)
        f.ladders.forEach((l, i) => {
          l.rows.forEach((r, j) => expect(m.rows[i][j]).toEqual({ from: r.from, to: r.to, full: true, tip: r.chainTip, shown: true }))
          expect(m.totals[i]).toEqual(l.total ? { to: l.total.to, tip: l.total.tip } : null)
        })
      }
    }
  })

  it('jeder Zwischenstand liegt auf der Leiter, Zahlen an der Spitze nur, wenn der Pfeil steht', () => {
    for (const f of figures.slice(0, 60)) {
      const d = ladderDuration(f)
      for (let ms = 0; ms < d; ms += 37) {
        const m = ladderMoment(f, ms)
        expect(m.done).toBe(false)
        f.ladders.forEach((l, i) => {
          m.rows[i].forEach((a, j) => {
            for (const p of [a.from, a.to]) expect(p >= l.lo - 1e-9 && p <= l.hi + 1e-9, `${ms} ms: ${p}`).toBe(true)
            const r = l.rows[j]
            if (a.tip !== null) {
              const atStart = a.from === 0 && a.to === r.start && a.tip === r.startTip
              const stretched = a.from === 0 && a.to === r.length && a.tip === r.stretchTip
              const chained = a.from === r.from && a.to === r.to && a.tip === r.chainTip
              expect(atStart || stretched || chained, `${ms} ms`).toBe(true)
            }
          })
          const t = m.totals[i]
          if (t) expect(Math.abs(t.to) <= Math.abs(l.total!.to) + 1e-9).toBe(true)
        })
      }
    }
  })

  it('Abzählen: Schritt für Schritt, nach jedem Schritt eine ganze Stelle weiter', () => {
    const f = figures.find((x) => x.ladders[0].mode === 'count' && Math.abs(x.ladders[0].rows[0].to) >= 2)!
    const r = f.ladders[0].rows[0]
    const sign = Math.sign(r.to)
    expect(ladderMoment(f, HOP_MS).rows[0][0].to).toBeCloseTo(sign * 1, 9)
    expect(ladderMoment(f, 2 * HOP_MS - 1).rows[0][0].tip).toBeNull()
    // die anderen Pfeile kommen erst danach
    if (f.ladders[0].rows.length > 1) expect(ladderMoment(f, HOP_MS).rows[0][1].shown).toBe(false)
  })
})
