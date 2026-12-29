import { describe, expect, it } from 'vitest'
import {
  type Hole, type Mark, LAGEN, MARKS, PATTERNS, PLATE_HALF, SHIFT_MAX, SHIFT_STEP, allowsAllRight, countPoses, decodeBracket, decodePlate, differentLooks, fits, fittingPoses, holesOf, isSafe, judgeHoles,
  moved, nextPose, notchGap, onThread, plateCode, plateOf, poseText, shifted, swapHurts, swappable, verdictOf,
} from './assembly.ts'

// Lagen einer Platte (M15 Schritt 3a), gegen stures Ausprobieren: Platte in Schritten von einem Grad drehen, auch gewendet, und jede
// Bohrung mit den Gewinden vergleichen. Eigene Formeln, ohne die der Engine.

type Spot = readonly [x: number, y: number, d: number]
const spots = (list: readonly Hole[]): Spot[] => list.map((h) => [h.x, h.y, h.d])
const turnSpot = ([x, y, d]: Spot, degrees: number, back: boolean): Spot => {
  const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)]
  const u = back ? -x : x
  return [c * u - s * y, s * u + c * y, d]
}
const covers = (a: readonly Spot[], b: readonly Spot[]) => a.every(([x, y, d]) => b.some(([u, v, e]) => d === e && (x - u) ** 2 + (y - v) ** 2 <= 0.25 + 1e-9))
function tryAll(list: readonly Hole[]): { turn: number; back: boolean }[] {
  const threads = spots(list)
  const found = []
  for (const back of [false, true])
    for (let turn = 0; turn < 360; turn++) {
      const now = threads.map((t) => turnSpot(t, turn, back))
      if (covers(now, threads) && covers(threads, now)) found.push({ turn, back })
    }
  return found
}
const wrongHere: Readonly<Record<Mark, (p: { turn: number; back: boolean }) => boolean>> = {
  pfeil: (p) => p.turn !== 0 || p.back,
  seite: (p) => p.back,
  oben: (p) => p.turn !== 0,
  egal: () => false,
}

describe('Platte: Lagen, in denen alle Schrauben greifen', () => {
  it.each(PATTERNS.map((p) => p.id))('%s: die Engine findet genau die Lagen, die das Ausprobieren findet, in jeder Ansicht', (id) => {
    for (let view = 0; view < 8; view++) {
      const plate = plateOf(id, 'pfeil', view)
      const mine = tryAll(holesOf(plate))
      const engine = fittingPoses(holesOf(plate))
      expect(engine.map((p) => `${p.turn.toFixed(0)}${p.back}`).sort(), `Ansicht ${view}`).toEqual(mine.map((p) => `${p.turn}${p.back}`).sort())
      for (const mark of MARKS) {
        const wrong = mine.filter(wrongHere[mark])
        const c = countPoses({ ...plate, mark })
        expect([c.fit, c.turned, c.wrong, c.wrongTurned, c.wrongBack], mark).toEqual([mine.length, mine.filter((p) => !p.back).length, wrong.length, wrong.filter((p) => !p.back).length, wrong.filter((p) => p.back).length])
        // mit Bund fallen alle Lagen mit der Rückseite nach vorn weg
        const collar = countPoses({ ...plate, mark, collar: true })
        expect([collar.fit, collar.wrong, collar.wrongBack], `${mark} mit Bund`).toEqual([c.turned, c.wrongTurned, 0])
      }
    }
  })

  it('Zahlen, die in Aufgaben und Karten stehen: Quadrat 8, Rechteck 4, schräg 2, zur Seite 1, Trapez 2, Lochkreis mit n Bohrungen 2n', () => {
    const fit = (id: Parameters<typeof plateOf>[0]) => countPoses(plateOf(id, 'pfeil')).fit
    expect(['quadrat', 'rechteck', 'schraeg', 'seitlich', 'recht-versetzt', 'trapez', 'gross', 'recht-gross', 'zwei', 'kreis3', 'kreis4', 'kreis5', 'kreis6', 'kreis4-versetzt', 'kreis6-fehlt'].map((id) => fit(id as Parameters<typeof plateOf>[0]))).toEqual([8, 4, 2, 1, 1, 2, 2, 1, 4, 6, 8, 10, 12, 1, 2])
  })

  it('im Bild liegt in jeder passenden Lage jede Bohrung auf einem Gewinde, in jeder anderen mindestens eine daneben', () => {
    for (const p of PATTERNS)
      for (let view = 0; view < 8; view++) {
        const list = holesOf({ pattern: p, view })
        for (const pose of LAGEN) expect(list.every((h) => onThread(moved(h, pose), list)), `${p.id} ${view} ${pose.turn} ${pose.back}`).toBe(fits(list, pose))
      }
  })

  it('jede Bohrung liegt ganz auf der Platte, keine zwei überdecken sich, versetzte Bohrungen liegen weit neben der alten Stelle', () => {
    for (const p of PATTERNS) {
      for (const h of p.holes) expect(p.round ? Math.hypot(h.x, h.y) + h.d : Math.max(Math.abs(h.x), Math.abs(h.y)) + h.d, p.id).toBeLessThanOrEqual(PLATE_HALF)
      p.holes.forEach((a, i) => p.holes.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y), p.id).toBeGreaterThan(a.d + b.d)))
    }
  })

  it('keine Bohrung liegt an der Aussparung', () => {
    for (const p of PATTERNS) for (let view = 0; view < 8; view++) expect(notchGap(plateOf(p.id, 'oben', view)), `${p.id} ${view}`).toBeGreaterThanOrEqual(4)
  })

  it('sicher heißt: keine falsche Lage passt; das Merkmal „jede Lage richtig“ braucht volle Symmetrie', () => {
    expect(isSafe(plateOf('seitlich', 'pfeil'))).toBe(true)
    expect(isSafe(plateOf('schraeg', 'pfeil'))).toBe(false)
    expect(isSafe(plateOf('quadrat', 'seite'))).toBe(false)
    expect(isSafe(plateOf('quadrat', 'seite', 0, true))).toBe(true)
    expect(PATTERNS.filter((p) => !p.round && allowsAllRight(plateOf(p.id, 'egal'))).map((p) => p.id)).toEqual(['quadrat'])
    expect(allowsAllRight(plateOf('trapez', 'oben'))).toBe(true)
    expect(isSafe(plateOf('trapez', 'oben'))).toBe(true)
  })

  it('gleich aussehende Lagen: ohne Pfeil fallen Lagen zusammen, mit Pfeil nie; gleiches Aussehen heißt gleiches Urteil', () => {
    const all = LAGEN.map((_, i) => i)
    const looks = (id: Parameters<typeof plateOf>[0], mark: Mark, collar = false) => differentLooks(plateOf(id, mark, 0, collar), all).length
    expect([looks('quadrat', 'pfeil'), looks('quadrat', 'egal'), looks('quadrat', 'seite'), looks('quadrat', 'oben'), looks('rechteck', 'seite'), looks('rechteck', 'oben'), looks('seitlich', 'seite')]).toEqual([8, 1, 2, 4, 4, 4, 8])
    for (const p of PATTERNS)
      for (const mark of MARKS) {
        const plate = plateOf(p.id, mark, 3)
        const kept = differentLooks(plate, all)
        expect(new Set(kept.map((l) => verdictOf(plate, LAGEN[l])))).toEqual(new Set(LAGEN.map((l) => verdictOf(plate, l))))
      }
  })

  it('Text und Kennung jeder Lage sind eindeutig, jede Platte überlebt ihre Id', () => {
    expect(new Set(LAGEN.map(poseText)).size).toBe(8)
    for (const p of PATTERNS) for (const mark of MARKS) for (const collar of [false, true]) expect(decodePlate(plateCode(plateOf(p.id, mark, 5, collar)))).toEqual(plateOf(p.id, mark, 5, collar))
    for (const wrong of ['quadrat-8-pfeil', 'topf-0-pfeil', 'quadrat-0-topf', 'quadrat-0', '']) expect(decodePlate(wrong)).toBeNull()
  })
})

describe('Platte zum Anfassen', () => {
  it('Drehen und Wenden erreichen alle acht Lagen; viermal drehen und zweimal wenden führen zurück', () => {
    const seen = new Set<string>()
    let pose = LAGEN[0]
    for (let i = 0; i < 8; i++) {
      seen.add(poseText(pose))
      pose = nextPose(pose, i === 3 ? 'wenden' : 'drehen')
    }
    expect(seen.size).toBe(8)
    for (const start of LAGEN) {
      let p = start
      for (let i = 0; i < 4; i++) p = nextPose(p, 'drehen')
      expect(p).toEqual(start)
      expect(nextPose(nextPose(start, 'wenden'), 'wenden')).toEqual(start)
    }
  })

  it('Wenden spiegelt das Bild links und rechts, Drehen dreht es um eine Vierteldrehung nach links', () => {
    const h: Hole = { x: 12, y: 30, d: 8 }
    for (const pose of LAGEN) {
      const [now, flipped, turned] = [moved(h, pose), moved(h, nextPose(pose, 'wenden')), moved(h, nextPose(pose, 'drehen'))]
      expect([flipped.x, flipped.y].map(Math.round)).toEqual([-now.x, now.y].map(Math.round))
      expect([turned.x, turned.y].map(Math.round)).toEqual([-now.y, now.x].map(Math.round))
    }
  })

  it('jede Stellung der Regler: Urteil wie beim Ausprobieren, auch in krummen Winkeln passt keine weitere Lage', () => {
    for (const base of ['quadrat', 'rechteck'] as const)
      for (let left = 0; left <= SHIFT_MAX; left += SHIFT_STEP)
        for (let down = 0; down <= SHIFT_MAX; down += SHIFT_STEP) {
          const list = shifted(base, left, down)
          const wrong = tryAll(list).filter(wrongHere.pfeil).length
          expect(judgeHoles(list).wrong, `${base} ${left} ${down}`).toBe(wrong)
          expect(wrong, `${base} ${left} ${down}`).toBe(left + down === 0 ? (base === 'quadrat' ? 7 : 3) : base === 'quadrat' && left === down ? 1 : 0)
        }
  })

  it('die Urteile der acht Lagen passen zu verdictOf', () => {
    for (const id of ['quadrat', 'rechteck', 'schraeg', 'seitlich'] as const) {
      const plate = plateOf(id, 'pfeil')
      expect(judgeHoles(holesOf(plate)).verdicts).toEqual(LAGEN.map((l) => verdictOf(plate, l)))
    }
  })
})

describe('Halter vertauschen', () => {
  it('nur gleiche Bohrungen und Schrauben lassen sich tauschen, falsch ist es nur bei verschiedener Höhe', () => {
    const [a, b, c, d] = ['36-6-50', '36-6-34', '36-8-34', '24-6-34'].map((t) => decodeBracket(t)!)
    expect([swappable(a, b), swappable(a, c), swappable(a, d), swappable(a, a)]).toEqual([true, false, false, true])
    expect([swapHurts(a, b), swapHurts(a, c), swapHurts(a, d), swapHurts(a, a)]).toEqual([true, false, false, false])
    for (const wrong of ['36-6', '99-6-50', '36-6-5', 'a-b-c']) expect(decodeBracket(wrong)).toBeNull()
  })
})
