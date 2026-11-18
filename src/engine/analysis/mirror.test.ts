import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseRichText } from '../explain/richText.ts'
import { FUNCTION_CARD_LIST } from '../explain/functionCards.ts'
import { LEVELS, type Level, blockSeed } from '../tasks/taskNumber.ts'
import { buildDomainTask } from './domainTasks.ts'
import type { GraphView, Pt } from './graph.ts'
import { type IntervalSet, inSet, ptNum, setLatex } from './interval.ts'
import { buildInverseTask } from './inverseTasks.ts'
import { type Bar, type MirrorFigure, type MirrorInput, mirrorFigure } from './mirror.ts'

// Bild „Spiegeln“ (M13 Schritt 5a-4): Je Stufe werden Aufgaben zur Umkehrfunktion und zur Wertemenge gebaut und ihr Bild
// unabhängig nachgeprüft. Die Kurve liegt auf f und nur über D_f, ihr Spiegelbild (b | a) liegt auf der Umkehrfunktion der
// Aufgabe, die Balken decken genau D_f bzw. W_f (im Ausschnitt) mit den richtigen Enden, Asymptoten und Enden der Kurve
// passen zum Verhalten von f an den Rändern, der Ausschnitt ist beim Spiegeln ein Quadrat und zeigt beide Achsen, alle
// Grenzen und genug von der Kurve.

const PER_LEVEL = 80
const at = (e: Expr, x: number) => evaluate(e, { x })
const rel = (a: number, b: number) => Math.abs(a - b) / Math.max(1, Math.abs(a), Math.abs(b))
const inView = (v: GraphView, [x, y]: Pt) => x >= v.x0 && x <= v.x1 && y >= v.y0 && y <= v.y1
const finiteBounds = (s: IntervalSet) => s.flatMap((i) => [i.lo, i.hi]).filter((p) => p.kind !== 'inf').map(ptNum)

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind !== 'math') continue
    expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
  }
}

// Decken die Balken im Bereich [lo, hi] genau die Menge s ab, mit den richtigen Enden?
function expectBars(bars: readonly Bar[], s: IntervalSet, lo: number, hi: number, context: string) {
  const covered = (v: number) => bars.some((b) => v > b.from && v < b.to)
  for (let k = 1; k < 400; k++) {
    const v = lo + ((hi - lo) * k) / 400
    // dicht an einer Grenze der Menge entscheidet das Ende des Balkens
    if (finiteBounds(s).some((b) => Math.abs(b - v) < 1e-9)) continue
    expect(covered(v), `${context}: Stelle ${v}`).toBe(inSet(s, v))
  }
  for (const b of bars) {
    for (const [v, end] of [
      [b.from, b.fromEnd],
      [b.to, b.toEnd],
    ] as const) {
      if (end === 'cut') expect(v === lo || v === hi, `${context}: abgeschnitten nur am Rand`).toBe(true)
      else {
        expect(finiteBounds(s).some((g) => g === v), `${context}: Ende ${v} ist eine Grenze`).toBe(true)
        expect(inSet(s, v), `${context}: Ende ${v} ${end}`).toBe(end === 'in')
      }
    }
  }
}

// Abschluss eines Zugs an einem offenen Rand d von D_f: endlicher Grenzwert y (f kommt von einer Seite immer näher und nimmt ihn
// nicht an) oder ±∞ (y jenseits des Bildrands, f wächst beim Annähern in diese Richtung)
function expectLimit(f: Expr, domain: IntervalSet, range: IntervalSet, d: number, y: number, v: GraphView, context: string) {
  const sides = ([1, -1] as const).filter((side) => inSet(domain, d + side * 1e-9))
  const near = (side: 1 | -1, h: number) => at(f, d + side * h * Math.max(1, Math.abs(d)))
  if (y > v.y1 || y < v.y0) {
    // f ändert sich beim Annähern immer weiter in Richtung von y (auch langsam wie ln) oder wird zu groß für Kommazahlen
    const ok = sides.some((side) => {
      const [a, b, c] = [near(side, 1e-3), near(side, 1e-7), near(side, 1e-11)]
      if (!Number.isFinite(b) || !Number.isFinite(c)) return Math.sign(Number.isFinite(b) ? c : b) === Math.sign(y) || Math.sign(a) === Math.sign(y)
      return (b - a) * Math.sign(y) > 1 && (c - b) * Math.sign(y) > 1
    })
    expect(ok, `${context}: Pol in Richtung ${Math.sign(y)}`).toBe(true)
  } else {
    const ok = sides.some((side) => {
      const [far, close] = [Math.abs(near(side, 1e-3) - y), Math.abs(near(side, 1e-9) - y)]
      return close < far || close < 1e-9
    })
    expect(ok, `${context}: Grenzwert`).toBe(true)
    expect(inSet(range, y), `${context}: Grenzwert wird nicht angenommen`).toBe(false)
  }
}

function expectFigure(input: MirrorInput, fig: MirrorFigure, context: string) {
  const v = fig.view
  const { f, domain, range } = input
  // beide Achsen im Bild, nicht am Rand; jede Grenze von D_f und W_f im Bild
  expect(v.x0 < 0 && v.x1 > 0 && v.y0 < 0 && v.y1 > 0, `${context}: Achsen`).toBe(true)
  for (const b of finiteBounds(domain)) expect(b >= v.x0 && b <= v.x1, `${context}: Grenze ${b} von D_f`).toBe(true)
  for (const b of finiteBounds(range)) expect(b >= v.y0 && b <= v.y1, `${context}: Grenze ${b} von W_f`).toBe(true)
  if (input.inverse) expect([v.x0, v.x1], `${context}: Quadrat`).toEqual([v.y0, v.y1])

  // Kurve: auf f, nur über D_f, Werte in W_f; im Bild dicht genug für eine glatte Linie und lang genug zum Sehen, und zwar auf
  // jedem Stück von D_f (sonst stünde ein Balken ohne Kurve da). Ausnahme: der Abschluss an einem offenen Rand d von D_f, der
  // Grenzwert selbst (endlich) oder ein Punkt auf der Asymptote x = d jenseits des Bildrands (±∞)
  const [w, h] = [v.x1 - v.x0, v.y1 - v.y0]
  const closure = (x: number) => !inSet(domain, x) && finiteBounds(domain).includes(x)
  const visibleIn = domain.map(() => 0)
  // Ausdehnung der sichtbaren Kurve je Stück (ein Stummel dicht an einer Asymptote zählt nicht als sichtbar)
  const spanIn = domain.map(() => ({ x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }))
  for (const seg of fig.curve) {
    for (const [k, [x, y]] of seg.entries()) {
      if (closure(x)) {
        expect(k === 0 || k === seg.length - 1, `${context}: Abschluss bei ${x} am Ende eines Zugs`).toBe(true)
        expectLimit(f, domain, range, x, y, v, `${context}: Abschluss (${x} | ${y})`)
        // das Stück davor läuft senkrecht (die Kurve liegt dort weniger als eine Kommazahl-Stelle neben x = d)
        const next = seg[k === 0 ? 1 : k - 1]
        expect(Math.abs(next[0] - x), `${context}: Abschluss senkrecht`).toBeLessThan(1e-12 * Math.max(1, Math.abs(x)))
        continue
      }
      expect(inSet(domain, x), `${context}: x = ${x} in D_f`).toBe(true)
      expect(rel(at(f, x), y), `${context}: Punkt (${x} | ${y}) auf f`).toBeLessThan(1e-9)
      const nearBound = finiteBounds(range).some((b) => rel(b, y) < 1e-6)
      if (!nearBound) expect(inSet(range, y), `${context}: Wert ${y} in W_f`).toBe(true)
      if (k > 0 && !closure(seg[k - 1][0]) && inView(v, seg[k]) && inView(v, seg[k - 1])) {
        const d = Math.hypot((x - seg[k - 1][0]) / w, (y - seg[k - 1][1]) / h)
        expect(d, `${context}: Lücke bei x = ${x}`).toBeLessThan(0.03)
        const piece = domain.findIndex((i) => inSet([i], x))
        visibleIn[piece] += d
        const sp = spanIn[piece]
        ;[sp.x0, sp.x1, sp.y0, sp.y1] = [Math.min(sp.x0, x), Math.max(sp.x1, x), Math.min(sp.y0, y), Math.max(sp.y1, y)]
      }
    }
  }
  for (const [i, len] of visibleIn.entries()) {
    expect(len, `${context}: sichtbare Kurve auf dem ${i + 1}. Stück von D_f`).toBeGreaterThan(0.05)
    // in x mindestens 2 % des Stücks im Bild bzw. 1 % der Breite (ein Stummel senkrecht an einem Rand zählt nicht; steile Kurven
    // wie 4 ln(5 − 5x) + 3 schon)
    const sp = spanIn[i]
    const [a, b] = [Math.max(ptNum(domain[i].lo), v.x0), Math.min(ptNum(domain[i].hi), v.x1)]
    expect(sp.x1 - sp.x0, `${context}: Ausdehnung auf dem ${i + 1}. Stück von D_f`).toBeGreaterThanOrEqual(Math.min(0.02 * (b - a), 0.01 * w))
  }
  expect(
    visibleIn.reduce((a, b) => a + b, 0),
    `${context}: sichtbare Kurve`,
  ).toBeGreaterThan(0.25)
  // an jeder senkrechten Asymptote im Bild läuft die Kurve über den Bildrand hinaus (auch bei langsamem ln), an jedem Ende im
  // Bild kommt sie bis an den Punkt
  const pts = fig.curve.flat()
  for (const a of fig.asymptotes.filter((a) => !a.horizontal)) {
    for (const side of [1, -1] as const) {
      const toInf = Math.abs(at(f, a.at + side * 1e-12 * Math.max(1, Math.abs(a.at)))) > Math.abs(at(f, a.at + side * 1e-3 * Math.max(1, Math.abs(a.at))))
      if (!inSet(domain, a.at + side * 1e-9) || !toInf) continue
      const reaches = pts.some(([x, y]) => (x - a.at) * side >= 0 && Math.abs(x - a.at) < 0.2 * w && (y > v.y1 || y < v.y0))
      expect(reaches, `${context}: Kurve läuft an x = ${a.at} (Seite ${side}) aus dem Bild`).toBe(true)
    }
  }
  for (const e of fig.ends) {
    const reaches = pts.some(([x, y]) => Math.hypot((x - e.at[0]) / w, (y - e.at[1]) / h) < 1e-3)
    expect(reaches, `${context}: Kurve reicht bis zum Ende (${e.at[0]} | ${e.at[1]})`).toBe(true)
  }

  expectBars(fig.domainBars, domain, v.x0, v.x1, `${context}, D_f`)
  expectBars(fig.rangeBars, range, v.y0, v.y1, `${context}, W_f`)

  // Asymptoten: waagrecht an einer Grenze von W_f, die nicht angenommen wird; senkrecht an einer Grenze von D_f, an der |f|
  // immer weiter wächst
  for (const a of fig.asymptotes) {
    if (a.horizontal) {
      expect(finiteBounds(range).some((b) => rel(b, a.at) < 1e-12), `${context}: y = ${a.at}`).toBe(true)
      expect(inSet(range, a.at), `${context}: y = ${a.at} wird nicht angenommen`).toBe(false)
    } else {
      expect(finiteBounds(domain).some((b) => rel(b, a.at) < 1e-12), `${context}: x = ${a.at}`).toBe(true)
      const sides = ([1, -1] as const).filter((s) => inSet(domain, a.at + s * 1e-6))
      // f ändert sich beim Annähern immer weiter in dieselbe Richtung (auch langsam wie ln) oder wird zu groß für Kommazahlen
      const grows = (s: 1 | -1) => {
        const [far, near, nearer] = [1e-3, 1e-7, 1e-11].map((d) => at(f, a.at + s * d * Math.max(1, Math.abs(a.at))))
        if (!Number.isFinite(near) || !Number.isFinite(nearer)) return true
        return Math.abs(near - far) > 1 && Math.abs(nearer - near) > 1 && Math.sign(near - far) === Math.sign(nearer - near)
      }
      expect(sides.some(grows), `${context}: Pol bei ${a.at}`).toBe(true)
    }
    expectRenderable(`$${a.latex}$`, context)
  }
  // Enden der Kurve: an einer Grenze von D_f, voll genau dann, wenn sie dazugehört; Wert f(d) bzw. der Grenzwert
  for (const e of fig.ends) {
    const [d, y] = e.at
    expect(finiteBounds(domain).includes(d), `${context}: Ende bei ${d}`).toBe(true)
    expect(e.hollow, `${context}: Ende bei ${d}`).toBe(!inSet(domain, d))
    if (inSet(domain, d)) {
      expect(rel(at(f, d), y), `${context}: Wert am Ende ${d}`).toBeLessThan(1e-9)
      expect(inSet(range, y), `${context}: f(${d}) in W_f`).toBe(true)
    } else {
      // Grenzwert: f kommt beim Annähern von einer Seite immer näher (auch langsam wie 1/ln) und nimmt ihn nicht an
      const approaches = ([1, -1] as const).some((side) => {
        if (!inSet(domain, d + side * 1e-6)) return false
        const [far, near] = [Math.abs(at(f, d + side * 1e-3) - y), Math.abs(at(f, d + side * 1e-9) - y)]
        return near < far || near < 1e-9
      })
      expect(approaches, `${context}: Grenzwert am Ende ${d}`).toBe(true)
      expect(inSet(range, y), `${context}: Grenzwert ${y} wird nicht angenommen`).toBe(false)
    }
  }
  // Name auf der Kurve, im Bild
  expect(inView(v, fig.label) && rel(at(f, fig.label[0]), fig.label[1]) < 1e-9, `${context}: Name f`).toBe(true)

  expectRenderable(fig.caption, context)
  expect(fig.caption).toContain(setLatex(domain))
  expect(fig.caption).toContain(setLatex(range))
}

describe('Bild „Spiegeln“ bei der Umkehrfunktion', () => {
  for (const level of LEVELS) {
    it(`Stufe ${level}: Kurve, Spiegelbild, Balken, Asymptoten, Punkt P und typischer Fehler`, () => {
      for (let i = 1; i <= PER_LEVEL; i++) {
        const task = buildInverseTask({ level: level as Level, seed: blockSeed('umkehr', i) })
        const context = `umkehr.${level}-${i}: ${task.functionLatex}`
        const input = task.resultMirror
        expect(input, context).toBeDefined()
        expect(input!.f).toBe(task.expr)
        expect(input!.inverse).toBe(task.result)
        expect(input!.domain).toBe(task.analysis.domain)
        expect(input!.range).toBe(task.analysis.range)
        const fig = mirrorFigure(input!)
        expectFigure(input!, fig, context)
        const inv = input!.inverse!
        // jeder Punkt (a | b) des Graphen wird zu (b | a) auf dem Graphen der Umkehrfunktion
        let checked = 0
        for (const [a, b] of fig.curve.flat()) {
          if (!inView(fig.view, [a, b]) || finiteBounds(task.analysis.range).some((g) => rel(g, b) < 1e-7)) continue
          const back = at(inv, b)
          expect(rel(back, a) < 1e-6 || rel(at(task.expr, back), b) < 1e-9, `${context}: (${b} | ${a}) auf f^{-1}`).toBe(true)
          checked++
        }
        expect(checked, context).toBeGreaterThan(20)
        // P auf f gut im Bild, P' auf f^{-1}; der Fehler ist −f
        const mirror = fig.mirror!
        const P = mirror.point
        expect(P, context).not.toBeNull()
        expect(rel(at(task.expr, P![0]), P![1]), `${context}: P auf f`).toBeLessThan(1e-9)
        expect(inView(fig.view, P!) && P![0] !== P![1], `${context}: P im Bild, nicht auf y = x`).toBe(true)
        expect(rel(at(inv, P![1]), P![0]), `${context}: P' auf f^{-1}`).toBeLessThan(1e-6)
        for (const [x, y] of mirror.mistake.flat()) {
          // Abschluss an einem offenen Rand: gespiegelter Abschluss von f
          if (!inSet(task.analysis.domain, x)) expect(fig.curve.flat().some(([cx, cy]) => cx === x && cy === -y), `${context}: −f am Rand ${x}`).toBe(true)
          else expect(rel(-at(task.expr, x), y), `${context}: −f`).toBeLessThan(1e-9)
        }
        for (const text of [fig.mirroredCaption!, fig.mistakeCaption!]) expectRenderable(text, context)
        expect(fig.mirroredCaption).toContain(`D_{f^{-1}} = W_f = ${setLatex(task.analysis.range)}`)
        expect(fig.mirroredCaption).toContain(`W_{f^{-1}} = D_f = ${setLatex(task.analysis.domain)}`)
      }
    })
  }

  // Befunde der unabhängigen Prüfung (18.11.2026): ein ganzer Ast außerhalb des Bildes (4-49, 5-251, 4-139, 5-197), Kurve endet
  // bei ln mitten im Bild (2-68, 2-78, 2-313) bzw. vor dem leeren Punkt bei 1/ln (4-148)
  it('frühere Befunde: jeder Ast zu sehen, Kurve bis zum Rand bzw. bis zum Ende', () => {
    for (const [level, seed] of [
      [4, 49],
      [5, 251],
      [4, 139],
      [5, 197],
      [2, 68],
      [2, 78],
      [2, 313],
      [4, 148],
    ] as const) {
      const task = buildInverseTask({ level, seed: blockSeed('umkehr', seed) })
      expectFigure(task.resultMirror!, mirrorFigure(task.resultMirror!), `umkehr.${level}-${seed}: ${task.functionLatex}`)
    }
    for (const [level, seed] of [
      [5, 108],
      [4, 210],
      [4, 135],
      [4, 649],
      [4, 144],
    ] as const) {
      const task = buildDomainTask({ level, seed: blockSeed('bereiche', seed) })
      expect(task.kind).toBe('wertemenge')
      expectFigure(task.resultMirror!, mirrorFigure(task.resultMirror!), `bereiche.${level}-${seed}: ${task.functionLatex}`)
    }
  })

  it('Funktionen mit Parameter (nur in der Klausuraufgabe) bekommen kein Bild', () => {
    for (const family of ['logisticPar', 'gapPar', 'negLnPar', 'expDecayK'] as const) {
      const task = buildInverseTask({ level: 4, seed: blockSeed('umkehr', 3) }, family)
      expect(task.param, family).toBeDefined()
      expect(task.resultMirror, family).toBeUndefined()
    }
  })

  it('Lernkarten: jedes Beispiel zur Umkehrfunktion hat ein Bild', () => {
    for (const card of FUNCTION_CARD_LIST) {
      for (const example of card.examples ?? []) {
        if (!('fkt' in example)) continue
        const e = example.fkt
        // Graph ablesen (M13 Schritt 5b-1) hat ein eigenes Bild (waveTasks.test.ts)
        if (e.family === 'ablesen') continue
        const task = e.family === 'bereiche' ? buildDomainTask({ level: e.level, seed: blockSeed('bereiche', e.seed) }, e.kind) : buildInverseTask({ level: e.level, seed: blockSeed('umkehr', e.seed) }, e.family)
        // Funktionen mit Parameter haben kein Bild (der Graph hinge vom Wert ab)
        const param = 'param' in task && task.param
        if (!param && (e.family !== 'bereiche' || e.kind === 'wertemenge')) expect(task.resultMirror, `${card.id}`).toBeDefined()
        if (task.resultMirror) expectFigure(task.resultMirror, mirrorFigure(task.resultMirror), card.id)
      }
    }
  })
})

describe('Graph mit Balken bei der Wertemenge (Schritt 5a-3)', () => {
  for (const level of LEVELS) {
    it(`Stufe ${level}: Kurve, Balken, Asymptoten`, () => {
      let found = 0
      for (let i = 1; found < PER_LEVEL / 2 && i < 1000; i++) {
        const task = buildDomainTask({ level: level as Level, seed: blockSeed('bereiche', i) })
        if (task.kind !== 'wertemenge') {
          // Aufgaben nur zum Definitionsbereich haben die Zahlengerade, keinen Graphen
          expect(task.resultMirror).toBeUndefined()
          continue
        }
        found++
        const input = task.resultMirror!
        expect(input.inverse).toBeUndefined()
        expect(input.domain).toBe(task.domain)
        expect(input.range).toBe(task.range)
        const fig = mirrorFigure(input)
        expect(fig.mirror).toBeUndefined()
        expectFigure(input, fig, `bereiche.${level}-${i}: ${task.functionLatex}`)
      }
      expect(found).toBe(PER_LEVEL / 2)
    })
  }
})
