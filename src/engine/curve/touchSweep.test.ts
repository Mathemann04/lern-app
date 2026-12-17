import { describe, expect, it } from 'vitest'
import type { TouchSweep } from '../analysis/graph.ts'
import { SNAP, decimalLatex, foundAfter, snapSweep, sweepAt } from '../analysis/touchSweep.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { parseRichText } from '../explain/richText.ts'
import { parseLatex } from '../parse/latex.ts'
import { type Level, blockSeed } from '../tasks/taskNumber.ts'
import { TANGENT_FAMILIES, evNumber } from './tangentFns.ts'
import { SWEEP_STEPS_PER_UNIT } from './tangentGraph.ts'
import { hasMoreKind } from './tangentKinds.ts'
import { type TangentKind, type TangentTask, buildTangentTask } from './tangentTasks.ts'

// Tests zu „Berührstelle ziehen“ (M13 Schritt 7d): Die Gegenprobe rechnet nicht mit der Engine, sondern liest die angezeigte
// Funktion mit dem Parser ein und prüft jede Stelle des Reglers mit Kommazahlen (Ableitung als Differenzenquotient): Der Berührpunkt
// liegt auf f, die Tangente hat die Steigung f'(x₀), sie geht genau an den Lösungen der Aufgabe durch P und sonst nie.

const PER = 80
const LEVELS: readonly Level[] = [3, 4, 5]

function fnOf(latex: string): (x: number) => number {
  const r = parseLatex(latex.replace(/^f\(x\) = /, ''))
  if (!r.ok) throw new Error(`nicht lesbar: ${latex}`)
  return (x) => evaluate(r.expr, { x })
}
const deriv = (f: (x: number) => number, x: number, h = 1e-4) => (8 * (f(x + h) - f(x - h)) - (f(x + 2 * h) - f(x - 2 * h))) / (12 * h)
const close = (u: number, v: number, tol = 1e-6) => Math.abs(u - v) <= tol * Math.max(1, Math.abs(u), Math.abs(v))

function checkTexts(texts: readonly string[], id: string) {
  for (const text of texts) {
    expect(text, id).not.toMatch(/undefined|NaN|\[object|null|Infinity/)
    for (const seg of parseRichText(text).flat()) if (seg.kind === 'math') expect(latexProblem(seg.latex, { checkUgly: false }), `${id}: ${seg.latex}`).toBeNull()
  }
}

function checkSweep(t: TangentTask, id: string) {
  const g = t.resultGraph!
  const sweep = g.sweep
  expect(sweep, `${id}: ohne Berührstelle ziehen`).toBeDefined()
  const s = sweep!
  const view = g.views[0]
  const f = fnOf(t.functionLatex)
  const xP = t.point!.x
  const yP = evNumber(t.point!.y)
  const roots = t.touch!
  expect(s.point[0], id).toBe(xP)
  expect(close(s.point[1], yP, 1e-12), id).toBe(true)
  // Stellen: aufsteigend auf dem Raster, im Ausschnitt, Berührpunkt auf f, Steigung f'(x₀)
  expect(s.frames.length, id).toBeGreaterThanOrEqual(2 * SWEEP_STEPS_PER_UNIT)
  s.frames.forEach(([x, y, m], i) => {
    expect(Math.abs(x * SWEEP_STEPS_PER_UNIT - Math.round(x * SWEEP_STEPS_PER_UNIT)), `${id} Raster`).toBeLessThan(1e-9)
    if (i > 0) expect(x, `${id} aufsteigend`).toBeGreaterThan(s.frames[i - 1][0])
    expect(x >= view.x0 && x <= view.x1 && y >= view.y0 && y <= view.y1, `${id}: Stelle ${x} außerhalb`).toBe(true)
    expect(close(y, f(x), 1e-9), `${id}: f(${x})`).toBe(true)
    expect(close(m, deriv(f, x), 1e-5), `${id}: f'(${x})`).toBe(true)
  })
  // Lösungen: genau die Berührstellen der Aufgabe, in derselben Reihenfolge wie die Tangenten t_1, t_2
  expect(s.hits.map((h) => s.frames[h.index][0]), id).toEqual([...roots])
  const miss = (i: number) => {
    const [x] = s.frames[i]
    return f(x) + deriv(f, x) * (xP - x) - yP
  }
  const hitIndex = new Set(s.hits.map((h) => h.index))
  for (const [k, h] of s.hits.entries()) {
    expect(Math.abs(miss(h.index)), `${id}: Tangente an ${roots[k]} verfehlt P`).toBeLessThan(1e-5 * Math.max(1, Math.abs(yP)))
    const st = sweepAt(s, h.index, view)
    expect(st.hit, id).toBe(k)
    expect(st.gap, id).toBeNull()
    expect(st.text, id).toContain(`x_0 = ${roots[k]}`)
    expect(st.text, id).toContain(`${h.name}(x) =`)
    // die Tangente im Bild geht durch P
    const [[a, ya], [b, yb]] = st.tangent
    expect(close(ya + ((yb - ya) * (xP - a)) / (b - a), yP, 1e-6), `${id}: Bild-Tangente an ${roots[k]} durch P`).toBe(true)
  }
  // überall sonst geht die Tangente an P vorbei; zwischen zwei benachbarten Stellen wechselt sie die Seite nur über eine Lösung
  for (let i = 0; i < s.frames.length; i++) {
    if (hitIndex.has(i)) continue
    const st = sweepAt(s, i, view)
    expect(st.hit, id).toBe(-1)
    expect(Math.abs(miss(i)), `${id}: an ${s.frames[i][0]} durch P, aber keine Lösung`).toBeGreaterThan(1e-6)
    expect(Math.sign(st.miss), `${id}: Seite an ${s.frames[i][0]}`).toBe(Math.sign(miss(i)))
    expect(close(st.miss, miss(i), 1e-4), `${id}: Abstand an ${s.frames[i][0]}`).toBe(true)
    expect(st.gap![0], id).toEqual([xP, s.point[1]])
    expect(close(st.gap![1][1] - yP, miss(i), 1e-4), id).toBe(true)
    expect(st.text, id).toMatch(st.miss > 0 ? /über \$P\$\.$/ : /unter \$P\$\.$/)
    const next = i + 1
    const adjacent = next < s.frames.length && Math.abs(s.frames[next][0] - s.frames[i][0] - 1 / SWEEP_STEPS_PER_UNIT) < 1e-9
    if (adjacent && !hitIndex.has(next)) expect(Math.sign(miss(next)), `${id}: Seitenwechsel zwischen ${s.frames[i][0]} und ${s.frames[next][0]}`).toBe(Math.sign(miss(i)))
  }
  // Start: an der Stelle, die P am nächsten ist (der typische Fehler), nie auf einer Lösung
  expect(hitIndex.has(s.start), id).toBe(false)
  const nearest = Math.min(...s.frames.filter((_, i) => !hitIndex.has(i)).map(([x]) => Math.abs(x - xP)))
  expect(Math.abs(s.frames[s.start][0] - xP), id).toBe(nearest)
  // Bild: Tangente und Berührpunkt jeder Lösung gehören zu ihr
  for (const [k] of s.hits.entries()) {
    const [x0, y0, m0] = s.frames[s.hits[k].index]
    const line = g.lines.find((l) => l.hit === k)
    if (line) {
      const slope = (line.to[1] - line.from[1]) / (line.to[0] - line.from[0])
      expect(close(slope, m0, 1e-6), `${id}: Tangente ${k + 1}`).toBe(true)
      expect(line.label, id).toBe(s.hits[k].name)
    }
    const point = g.points.find((p) => p.hit === k)
    expect(point, `${id}: Berührpunkt ${k + 1}`).toBeDefined()
    expect(close(point!.at[0], x0, 1e-12) && close(point!.at[1], y0, 1e-9), id).toBe(true)
  }
  // P und der rote Fehler gehören zu keiner Lösung
  expect(g.points.filter((p) => p.hit === undefined).map((p) => p.label), id).toContain('P')
  // Texte setzbar; der Satz am Ende nennt alle Berührstellen
  const samples = [0, s.start, Math.floor(s.frames.length / 2), s.frames.length - 1].filter((i) => !hitIndex.has(i))
  checkTexts([s.intro, s.done, ...s.hits.map((h) => h.text), ...samples.map((i) => sweepAt(s, i, view).text)], id)
  for (const r of roots) expect(s.done, id).toContain(`x_0 = ${r}`)
}

describe('Berührstelle ziehen: Tangente durch einen Punkt außerhalb', () => {
  for (const level of LEVELS)
    for (const family of TANGENT_FAMILIES) {
      if (!hasMoreKind(level, family, 'durch')) continue
      it(`Stufe ${level}, ${family}: jede Stelle des Reglers passt zur angezeigten Funktion`, () => {
        for (let i = 0; i < PER; i++) {
          const t = buildTangentTask({ level, seed: blockSeed('tangenten', i + 1) }, family, 'durch')
          checkSweep(t, `${level}/${family}/${i + 1}: ${t.functionLatex}`)
        }
      })
    }

  it('andere Arten haben keinen Regler', () => {
    const others: readonly TangentKind[] = ['stelle', 'waagrecht', 'beides', 'probe', 'parameter', 'parallel']
    for (const kind of others)
      for (const family of TANGENT_FAMILIES)
        for (let i = 1; i <= 10; i++) {
          const t = buildTangentTask({ level: 5, seed: blockSeed('tangenten', i) }, family, kind)
          expect(t.resultGraph?.sweep, `${kind}/${family}/${i}`).toBeUndefined()
        }
  })
})

describe('Berührstelle ziehen: Einrasten und Zahlen', () => {
  const sweep: TouchSweep = {
    frames: Array.from({ length: 41 }, (_, i) => [i / 20, 0, 1] as const),
    point: [0, 1],
    pointName: 'P',
    hits: [
      { index: 10, name: 't_1', text: '' },
      { index: 30, name: 't_2', text: '' },
    ],
    start: 0,
    intro: '',
    done: '',
  }

  it('rastet beim Annähern ein, lässt sich aber wieder wegschieben', () => {
    expect(snapSweep(sweep, 0, 10 - SNAP)).toBe(10)
    expect(snapSweep(sweep, 0, 10 - SNAP - 1)).toBe(10 - SNAP - 1)
    expect(snapSweep(sweep, 20, 10 + SNAP)).toBe(10)
    // weg von der Lösung: nicht zurück
    expect(snapSweep(sweep, 10, 11)).toBe(11)
    expect(snapSweep(sweep, 11, 12)).toBe(12)
    expect(snapSweep(sweep, 10, 9)).toBe(9)
  })

  it('mit den Pfeiltasten erreicht der Regler jede Stelle', () => {
    const reached = new Set<number>()
    let at = 0
    for (let step = 0; step < 40; step++) {
      at = snapSweep(sweep, at, at + 1)
      reached.add(at)
    }
    for (let step = 0; step < 40; step++) {
      at = snapSweep(sweep, at, at - 1)
      reached.add(at)
    }
    expect(reached.has(10) && reached.has(30) && reached.has(40) && reached.has(0)).toBe(true)
    // von einer Lösung aus kommt man nach beiden Seiten weiter
    expect(snapSweep(sweep, 10, 11)).toBe(11)
    expect(snapSweep(sweep, 30, 29)).toBe(29)
  })

  it('hält bei schnellen Zügen an der ersten überquerten Lösung', () => {
    expect(snapSweep(sweep, 5, 15)).toBe(10)
    expect(snapSweep(sweep, 0, 40)).toBe(10)
    expect(snapSweep(sweep, 40, 0)).toBe(30)
    expect(snapSweep(sweep, 10, 40)).toBe(30)
    expect(snapSweep(sweep, 6, 15, true)).toBe(10)
    // von einer Lösung weg zählt sie nicht als überquert
    expect(snapSweep(sweep, 10, 20)).toBe(20)
  })

  it('mit dem Finger: bleibt auf der Lösung, bis der Finger mehr als SNAP Stellen weg ist (kein Flackern)', () => {
    // Finger bei 7 und 8, wackelt: der Regler bleibt auf 10
    let at = snapSweep(sweep, 0, 10 - SNAP, true)
    expect(at).toBe(10)
    for (const finger of [10 - SNAP, 10 - SNAP + 1, 10 - SNAP, 10 + SNAP, 10 + 1]) {
      at = snapSweep(sweep, at, finger, true)
      expect(at, `Finger bei ${finger}`).toBe(10)
    }
    expect(snapSweep(sweep, 10, 10 + SNAP + 1, true)).toBe(10 + SNAP + 1)
    expect(snapSweep(sweep, 10, 10 - SNAP - 1, true)).toBe(10 - SNAP - 1)
    // mit den Pfeiltasten geht es von der Lösung gleich weg
    expect(snapSweep(sweep, 10, 11, false)).toBe(11)
  })

  it('merkt sich gefundene Lösungen', () => {
    expect(foundAfter(sweep, [], 5)).toEqual([false, false])
    expect(foundAfter(sweep, [], 10)).toEqual([true, false])
    expect(foundAfter(sweep, [true, false], 30)).toEqual([true, true])
  })

  it('Zahlen mit Dezimalkomma', () => {
    expect(decimalLatex(1.5)).toBe('1{,}5')
    expect(decimalLatex(-0.25)).toBe('-0{,}25')
    expect(decimalLatex(0.001)).toBe('0')
    expect(decimalLatex(-0.004)).toBe('0')
    expect(decimalLatex(2)).toBe('2')
    expect(decimalLatex(20)).toBe('20')
    expect(decimalLatex(10.004)).toBe('10')
    expect(decimalLatex(3.1)).toBe('3{,}1')
  })
})
