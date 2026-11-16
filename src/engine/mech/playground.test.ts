import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { parseRichText } from '../explain/richText.ts'
import { ratToNumber } from '../rational.ts'
import type { Beam, Load, Reactions } from './model.ts'
import { PLAYGROUND_IDS, type Playground, type PlaygroundFrame, buildPlayground, goalReached, snapPosition } from './playground.ts'

// Spielwiese „Last verschieben“ (M11 Schritt 1b-3): jede Stellung gegen eine unabhängige Gegenprobe mit Kommazahlen
// (Streckenlast numerisch integriert, Momente um mehrere Punkte), Werte und Gleichungen zurückgelesen, Bilder
// maßstäblich, Aufträge mit eigener Rechnung, Erklärungen mit den Zahlen der Engine, alle Formeln setzbar.

const n = ratToNumber
const ALL: readonly Playground[] = PLAYGROUND_IDS.map((id) => buildPlayground(id))
const frames = (pg: Playground) => pg.frames.map((f, i) => ({ f, i, ctx: `${pg.id} ${f.atText}` }))

// ---------------------------------------------------------------- Gegenprobe mit Kommazahlen

function lineDensity(l: Extract<Load, { kind: 'line' }>) {
  const x1 = n(l.x1)
  const x2 = n(l.x2)
  const q0 = n(l.q0)
  return (x: number) => (l.shape === 'rect' ? q0 : l.shape === 'rise' ? (q0 * (x - x1)) / (x2 - x1) : (q0 * (x2 - x)) / (x2 - x1))
}

// Kraft in x und y und Moment um p aller Lasten und Lagerkräfte (gegen den Uhrzeigersinn positiv)
function balance(beam: Beam, re: Reactions, p: number) {
  let fx = 0
  let fy = 0
  let m = 0
  const point = (x: number, px: number, py: number) => {
    fx += px
    fy += py
    m += (x - p) * py
  }
  for (const l of beam.loads) {
    if (l.kind === 'force') point(n(l.x), n(l.fx), n(l.fy))
    else if (l.kind === 'moment') m += n(l.m)
    else {
      const q = lineDensity(l)
      const x1 = n(l.x1)
      const steps = 2000
      const dx = (n(l.x2) - x1) / steps
      for (let i = 0; i < steps; i++) {
        const x = x1 + (i + 0.5) * dx
        point(x, 0, -q(x) * dx)
      }
    }
  }
  const s = beam.supports
  if (s.kind === 'festlos' && re.kind === 'festlos') {
    point(n(s.fest.x), n(re.festX), n(re.festY))
    point(n(s.los.x), 0, n(re.los))
  } else if (s.kind === 'einspannung' && re.kind === 'einspannung') {
    point(n(s.x), n(re.x), n(re.y))
    m += n(re.m)
  } else throw new Error('Lager und Lagerkräfte passen nicht zusammen')
  return { fx, fy, m }
}

// Lagerkräfte als Zahlen in der Reihenfolge des Freikörperbilds: F_Ax, F_Ay, F_B bzw. M_A
const reactionNumbers = (re: Reactions) => (re.kind === 'festlos' ? [re.festX, re.festY, re.los] : [re.x, re.y, re.m]).map(n)

// ---------------------------------------------------------------- Zahlen aus LaTeX lesen

const toJs = (tex: string) =>
  tex
    .replace(/\\tfrac\{(\d+)\}\{(\d+)\}/g, '($1/$2)')
    .replace(/\{,\}/g, '.')
    .replace(/\\cdot/g, '*')
    .replace(/\\,/g, '*')

const numberOf = (tex: string) => Number(Function(`return ${toJs(tex)}`)())

// „4\,F_B - 2{,}3\cdot 4“ als a·u + b, Wert der Unbekannten
function solveFor(lhs: string, unknown: string): number {
  const f = Function('u', `return ${toJs(lhs.split(unknown).join('u'))}`) as (u: number) => number
  const b = f(0)
  return -b / (f(1) - b)
}

// „F_B = 2{,}3\,\mathrm{kN}“ bzw. „F_B \approx 2{,}79\,\mathrm{kN}“ bzw. „F_{Ax} = 0“: Name, Zahl, gerundet?
function readValue(tex: string): { name: string; value: number; approx: boolean } {
  const m = /^(.+?) (=|\\approx) (-?[\d{},]+)(?:\\,\\mathrm\{kN(?:\{\\cdot\}m)?\})?$/.exec(tex)
  if (!m) throw new Error(`nicht lesbar: ${tex}`)
  return { name: m[1], value: numberOf(m[3]), approx: m[2] !== '=' }
}

// ---------------------------------------------------------------- Tests

describe('Spielwiese: Gegenprobe', () => {
  it('jede Stellung im Gleichgewicht (Kommazahlen, Streckenlast integriert, Momente um vier Punkte)', () => {
    for (const pg of ALL)
      for (const { f, ctx } of frames(pg)) {
        const L = n(f.beam.length)
        for (const p of [0, L / 2, L, 1.37]) {
          const b = balance(f.beam, f.reactions, p)
          expect(Math.abs(b.fx), ctx).toBeLessThan(1e-9)
          expect(Math.abs(b.fy), ctx).toBeLessThan(1e-6)
          expect(Math.abs(b.m), ctx).toBeLessThan(1e-6)
        }
      }
  })

  it('Stellungen in Schritten von 0,1 m; nur das bewegliche Teil bewegt sich', () => {
    for (const pg of ALL) {
      expect(pg.frames.length, pg.id).toBeGreaterThan(20)
      const first = pg.frames[0].beam
      for (const { f, i, ctx } of frames(pg)) {
        if (i > 0) expect(f.x - pg.frames[i - 1].x, ctx).toBeCloseTo(0.1, 12)
        expect(n(f.beam.length), ctx).toBe(n(first.length))
        const move = f.plan.move!
        const s = f.beam.supports
        if (move.kind === 'support') {
          // verschoben wird das Loslager, die Last bleibt
          expect(s.kind === 'festlos' && n(s.los.x), ctx).toBe(f.x)
          expect(f.beam.loads, ctx).toEqual(first.loads)
        } else {
          const l = f.beam.loads[move.index]
          const where = l.kind === 'line' ? (n(l.x1) + n(l.x2)) / 2 : n(l.x)
          expect(where, ctx).toBeCloseTo(f.x, 12)
          expect(f.beam.supports, ctx).toEqual(first.supports)
          // die Last bleibt auf dem Balken
          const ends = l.kind === 'line' ? [n(l.x1), n(l.x2)] : [n(l.x)]
          for (const e of ends) expect(e >= 0 && e <= n(f.beam.length), ctx).toBe(true)
        }
      }
    }
  })

  it('Werte zum Ablesen: genau oder auf zwei Stellen gerundet (dann mit ≈), Richtung passt zum Vorzeichen', () => {
    for (const pg of ALL)
      for (const { f, ctx } of frames(pg)) {
        const want = reactionNumbers(f.reactions)
        expect(f.values.length, ctx).toBe(3)
        f.values.forEach((v, i) => {
          const got = readValue(v.tex)
          expect(got.name, ctx).toBe(v.name)
          expect(got.approx, ctx).toBe(!v.exact)
          if (v.exact) expect(got.value, `${ctx} ${v.tex}`).toBeCloseTo(want[i], 12)
          else {
            expect(Math.abs(got.value - want[i]), `${ctx} ${v.tex}`).toBeLessThanOrEqual(0.005 + 1e-12)
            // wirklich nicht genau darstellbar
            expect(Math.abs(Math.round(want[i] * 100) - want[i] * 100), ctx).toBeGreaterThan(1e-9)
          }
          // angenommen ist die positive Richtung; negativ: andersherum
          const words = i === 0 ? ['nach rechts', 'nach links'] : v.name.startsWith('M') ? ['gegen den Uhrzeigersinn', 'im Uhrzeigersinn'] : ['nach oben', 'nach unten']
          expect(v.note, ctx).toBe(want[i] > 0 ? words[0] : want[i] < 0 ? `${words[1]}: andersherum als angenommen` : '')
        })
      }
  })

  it('Gleichungen: Momentengleichung liefert F_B bzw. M_A, die Kräftesummen die übrigen; Ersatzkraft in der Mitte', () => {
    for (const pg of ALL)
      for (const { f, ctx } of frames(pg)) {
        const want = reactionNumbers(f.reactions)
        const names = f.values.map((v) => v.name)
        const byTitle = (part: string) => f.equations.find((e) => e.title.includes(part))
        const split = (tex: string) => {
          const [lhs, result] = tex.split(String.raw` = 0 \;\Rightarrow\; `)
          return { lhs, result: readValue(result) }
        }
        const moment = split(byTitle('M^{(A)}')!.tex)
        expect(moment.result.name, ctx).toBe(names[2])
        expect(solveFor(moment.lhs, names[2]), `${ctx} ${moment.lhs}`).toBeCloseTo(want[2], 9)
        expect(Math.abs(moment.result.value - want[2]), ctx).toBeLessThanOrEqual(0.005 + 1e-12)
        const fy = split(byTitle('F_y')!.tex)
        expect(fy.result.name, ctx).toBe(names[1])
        // mit dem gerundeten F_B eingesetzt höchstens um die Rundung daneben
        expect(Math.abs(solveFor(fy.lhs, names[1]) - want[1]), `${ctx} ${fy.lhs}`).toBeLessThanOrEqual(0.005 + 1e-9)
        const fxEq = byTitle('F_x')
        const hasFx = f.beam.loads.some((l) => l.kind === 'force' && n(l.fx) !== 0)
        expect(fxEq !== undefined, ctx).toBe(hasFx)
        if (fxEq) expect(solveFor(split(fxEq.tex).lhs, names[0]), ctx).toBeCloseTo(want[0], 12)
        else expect(want[0], ctx).toBe(0)
        const line = f.beam.loads.find((l) => l.kind === 'line')
        const fq = byTitle('Ersatzkraft')
        expect(fq !== undefined, ctx).toBe(line !== undefined)
        if (line && line.kind === 'line' && fq) {
          const m = /= (\d+)\\,\\mathrm\{kN\}\\ \\text\{bei\}\\ x = ([\d{},]+)\\,\\mathrm\{m\}$/.exec(fq.tex)
          expect(m, `${ctx} ${fq.tex}`).not.toBeNull()
          expect(Number(m![1]), ctx).toBeCloseTo(n(line.q0) * (n(line.x2) - n(line.x1)), 12)
          expect(numberOf(m![2]), ctx).toBeCloseTo((n(line.x1) + n(line.x2)) / 2, 12)
        }
      }
  })
})

describe('Spielwiese: Bilder', () => {
  it('Tragwerk: Lager an ihren Stellen, das bewegliche Teil markiert, keine Lagerkräfte, Maßkette mit der Stelle', () => {
    for (const pg of ALL)
      for (const { f, ctx } of frames(pg)) {
        const plan = f.plan
        expect(plan.reactions, ctx).toBeUndefined()
        const s = f.beam.supports
        const xs = s.kind === 'festlos' ? [n(s.fest.x), n(s.los.x)] : [n(s.x)]
        expect(plan.supports.map((p) => p.x), ctx).toEqual(xs)
        const move = plan.move!
        if (move.kind === 'support') expect(plan.supports[move.index].x, ctx).toBe(f.x)
        else {
          const l = plan.loads[move.index]
          const where = l.kind === 'line' ? (l.x1 + l.x2) / 2 : l.x
          expect(where, ctx).toBeCloseTo(f.x, 12)
        }
        // die Maßkette nennt die Stelle des beweglichen Teils (bei der Streckenlast ihre Enden)
        const l = f.beam.loads[0]
        const marks = move.kind === 'load' && l.kind === 'line' ? [n(l.x1), n(l.x2)] : [f.x]
        for (const x of marks) expect(plan.dims.some((d) => Math.abs(d - x) < 1e-12), ctx).toBe(true)
      }
  })

  it('Freikörperbild: ohne Lager und Maßkette, Lagerkräfte mit ihren Werten, maßstäblich (die größte Kraft hat 1)', () => {
    for (const pg of ALL) {
      let largest = 0
      let largestMoment = 0
      for (const { f, ctx } of frames(pg)) {
        const body = f.body
        expect(body.supports, ctx).toEqual([])
        expect(body.dims, ctx).toEqual([])
        expect(body.move, ctx).toBeUndefined()
        const want = reactionNumbers(f.reactions)
        expect(body.reactions!.map((r) => r.dir), ctx).toEqual(['x', 'y', f.reactions.kind === 'festlos' ? 'y' : 'm'])
        body.reactions!.forEach((r, i) => {
          expect(r.value!, ctx).toBeCloseTo(want[i], 12)
          // Pfeil in wirklicher Richtung: beschriftet nur mit dem Betrag (ein Name hieße „so angenommen“)
          const m = /^([\d{},]+)\\,\\mathrm\{kN(\{\\cdot\}m)?\}$/.exec(r.label)
          expect(m, `${ctx} ${r.label}`).not.toBeNull()
          expect(m![2] !== undefined, ctx).toBe(r.dir === 'm')
          expect(Math.abs(numberOf(m![1]) - Math.abs(want[i])), `${ctx} ${r.label}`).toBeLessThanOrEqual(0.005 + 1e-12)
        })
        const scale = body.forceScale!
        const forces = [
          ...body.reactions!.filter((r) => r.dir !== 'm').map((r) => Math.abs(r.value!)),
          ...body.loads.flatMap((l) => (l.kind === 'force' ? [Math.hypot(l.fx, l.fy)] : [])),
          ...(body.resultants ?? []).map((r) => Math.abs(r.force)),
        ]
        for (const v of forces) {
          expect(v * scale, ctx).toBeLessThanOrEqual(1 + 1e-12)
          largest = Math.max(largest, v * scale)
        }
        for (const r of body.reactions!.filter((r) => r.dir === 'm')) {
          expect(Math.abs(r.value!) * body.momentScale!, ctx).toBeLessThanOrEqual(1 + 1e-12)
          largestMoment = Math.max(largestMoment, Math.abs(r.value!) * body.momentScale!)
        }
        // Ersatzkraft genau in der Mitte der Streckenlast, so groß wie die Fläche
        const lines = f.beam.loads.filter((l) => l.kind === 'line')
        expect((body.resultants ?? []).length, ctx).toBe(lines.length)
        lines.forEach((l, i) => {
          if (l.kind !== 'line') return
          expect(body.resultants![i].x, ctx).toBeCloseTo((n(l.x1) + n(l.x2)) / 2, 12)
          expect(body.resultants![i].force, ctx).toBeCloseTo(n(l.q0) * (n(l.x2) - n(l.x1)), 12)
        })
      }
      expect(largest, pg.id).toBeCloseTo(1, 12)
      if (pg.frames[0].reactions.kind === 'einspannung') expect(largestMoment, pg.id).toBeCloseTo(1, 12)
    }
  })
})

// eigene Gegenprobe je Auftrag: Gilt er an dieser Stellung?
function holds(pg: Playground, id: string, f: PlaygroundFrame): boolean {
  const [fx, fy, main] = reactionNumbers(f.reactions)
  const tiny = (v: number) => Math.abs(v) < 1e-12
  switch (id) {
    case 'gleich':
      return tiny(fy - main)
    case 'a-null':
    case 'b-alles':
      return tiny(fy)
    case 'a-unten':
      return fy < -1e-12
    case 'm-null':
      return tiny(main)
    case 'm-max':
      return tiny(Math.abs(main) - Math.max(...pg.frames.map((g) => Math.abs(reactionNumbers(g.reactions)[2]))))
    case 'ueber-b': {
      const s = f.beam.supports
      return s.kind === 'festlos' && tiny(f.x - n(s.los.x))
    }
    default:
      throw new Error(`Auftrag ohne Gegenprobe: ${id} (${fx})`)
  }
}

describe('Spielwiese: Aufträge', () => {
  it('jede Spielwiese hat Aufträge, jeder ist erreichbar, die Startstellung erfüllt keinen', () => {
    for (const pg of ALL) {
      expect(pg.goals.length, pg.id).toBeGreaterThanOrEqual(2)
      expect(new Set(pg.goals.map((g) => g.id)).size, pg.id).toBe(pg.goals.length)
      for (const goal of pg.goals) {
        expect(goal.at.length, `${pg.id} ${goal.id}`).toBeGreaterThan(0)
        for (const i of goal.at) expect(i >= 0 && i < pg.frames.length, `${pg.id} ${goal.id}`).toBe(true)
        expect(goalReached(goal, pg.start, new Set([pg.start])), `${pg.id} ${goal.id}`).toBe(false)
      }
    }
  })

  it('„Schieb … so, dass …“: genau die Stellungen, an denen es gilt (eigene Rechnung)', () => {
    for (const pg of ALL)
      for (const goal of pg.goals.filter((g) => g.kind === 'reach')) {
        const want = pg.frames.flatMap((f, i) => (holds(pg, goal.id, f) ? [i] : []))
        expect(goal.at, `${pg.id} ${goal.id}`).toEqual(want)
      }
  })

  it('„einmal ganz hinüber“: beide Enden, und der beobachtete Wert ändert sich wirklich nicht', () => {
    for (const pg of ALL)
      for (const goal of pg.goals.filter((g) => g.kind === 'visit')) {
        expect(goal.at, `${pg.id} ${goal.id}`).toEqual([0, pg.frames.length - 1])
        const first = reactionNumbers(pg.frames[0].reactions)
        for (const f of pg.frames) {
          const now = reactionNumbers(f.reactions)
          // Einzelmoment: alle Lagerkräfte bleiben; schräge Kraft: F_Ax bleibt
          if (pg.id === 'moment') expect(now, `${pg.id} ${f.atText}`).toEqual(first)
          else expect(now[0], `${pg.id} ${f.atText}`).toBe(first[0])
        }
        // und das Gegenstück ändert sich doch: Bei der schrägen Kraft wandern F_Ay und F_B
        if (pg.id !== 'moment') expect(new Set(pg.frames.map((f) => reactionNumbers(f.reactions)[2])).size, pg.id).toBeGreaterThan(1)
      }
  })

  it('Aussagen der Erklärungen gelten an allen Stellungen, für die sie gemacht werden', () => {
    const numbers = (pg: Playground, i: number) => reactionNumbers(pg.frames[i].reactions)
    // Kragarm hinter B: B trägt mehr als F
    const kraft = buildPlayground('kraft')
    for (const i of kraft.goals.find((g) => g.id === 'a-unten')!.at) expect(numbers(kraft, i)[2], kraft.frames[i].atText).toBeGreaterThan(4)
    // B zwischen A und F: Rückt B näher an A, wachsen F_B und der Betrag von F_Ay
    const lager = buildPlayground('lager')
    const between = [...lager.goals.find((g) => g.id === 'a-unten')!.at].sort((a, b) => b - a)
    for (let k = 1; k < between.length; k++) {
      const [, ay0, b0] = numbers(lager, between[k - 1])
      const [, ay1, b1] = numbers(lager, between[k])
      expect(lager.frames[between[k]].x).toBeLessThan(lager.frames[between[k - 1]].x)
      expect(b1, lager.frames[between[k]].atText).toBeGreaterThan(b0)
      expect(Math.abs(ay1), lager.frames[between[k]].atText).toBeGreaterThan(Math.abs(ay0))
    }
    // Einspannung: F_Ay bleibt immer gleich, M_A = F · x
    const clamp = buildPlayground('einspannung')
    for (const f of clamp.frames) {
      const [, ay, m] = reactionNumbers(f.reactions)
      expect(ay, f.atText).toBe(4)
      expect(m, f.atText).toBeCloseTo(4 * f.x, 12)
    }
    // Streckenlast: Lagerkräfte wie die einer Einzelkraft F_q in der Mitte
    const line = buildPlayground('strecke')
    for (const f of line.frames) {
      const [, ay, b] = reactionNumbers(f.reactions)
      expect(b, f.atText).toBeCloseTo((4 * f.x) / 4, 12)
      expect(ay, f.atText).toBeCloseTo(4 - f.x, 12)
    }
  })

  it('goalReached: „reach“ an einer der Stellungen, „visit“ erst, wenn alle gezeigt waren', () => {
    const reach = { id: 'r', task: '', why: '', kind: 'reach' as const, at: [3, 4] }
    expect(goalReached(reach, 4, new Set())).toBe(true)
    expect(goalReached(reach, 5, new Set([3, 4]))).toBe(false)
    const visit = { id: 'v', task: '', why: '', kind: 'visit' as const, at: [0, 9] }
    expect(goalReached(visit, 9, new Set([1, 2]))).toBe(false)
    expect(goalReached(visit, 9, new Set([0, 5]))).toBe(true)
  })

  it('Erklärungen nennen nur Zahlen, die in der Spielwiese vorkommen', () => {
    for (const pg of ALL) {
      // alle Werte der Lagerkräfte, Lasten und Längen dieser Spielwiese
      const known = new Set<number>()
      const add = (v: number) => known.add(Math.round(v * 1000) / 1000)
      for (const f of pg.frames) {
        for (const v of reactionNumbers(f.reactions)) add(v)
        add(f.x)
        add(n(f.beam.length))
        for (const l of f.beam.loads) {
          if (l.kind === 'force') [n(l.fx), -n(l.fy), Math.hypot(n(l.fx), n(l.fy))].forEach(add)
          else if (l.kind === 'moment') add(Math.abs(n(l.m)))
          else [n(l.q0), n(l.q0) * (n(l.x2) - n(l.x1))].forEach(add)
        }
        const s = f.beam.supports
        if (s.kind === 'festlos') add(n(s.los.x))
      }
      const texts = [pg.intro, ...pg.goals.flatMap((g) => [g.task, g.why])]
      for (const text of texts)
        for (const m of text.matchAll(/(-?\d+(?:\{,\}\d+)?)\\,\\mathrm\{(?:kN|m|kN\{\\cdot\}m|kN\/m)\}/g))
          expect(known.has(Math.round(numberOf(m[1]) * 1000) / 1000), `${pg.id}: ${m[0]} in ${text}`).toBe(true)
    }
  })

  it('snapPosition: nächste Stellung; an Lagern und Balkenenden rastet das Teil ein', () => {
    for (const pg of ALL) {
      expect(pg.marks.length, pg.id).toBeGreaterThan(0)
      for (const { f, i, ctx } of frames(pg)) {
        const got = snapPosition(pg, f.x + 0.03)
        const mark = pg.marks.find((k) => Math.abs(pg.frames[k].x - f.x - 0.03) <= 0.12)
        expect(got, ctx).toBe(mark ?? i)
      }
      // weit außerhalb: das nächste Ende
      expect(snapPosition(pg, -10), pg.id).toBe(0)
      expect(snapPosition(pg, 99), pg.id).toBe(pg.frames.length - 1)
    }
    // Beispiel: Kraft bei 3,9 m rastet über dem Loslager bei 4 m ein, bei 3,8 m nicht
    const kraft = buildPlayground('kraft')
    expect(kraft.frames[snapPosition(kraft, 3.9)].x).toBe(4)
    expect(kraft.frames[snapPosition(kraft, 3.8)].x).toBeCloseTo(3.8, 12)
  })
})

describe('Spielwiese: Texte', () => {
  it('alle Formeln lassen sich setzen, keine leeren Stellen', () => {
    for (const pg of ALL) {
      const texts = [pg.title, pg.intro, pg.mover, ...pg.goals.flatMap((g) => [g.task, g.why])]
      const formulas: string[] = []
      for (const f of pg.frames) {
        formulas.push(f.atTex, ...f.values.map((v) => v.tex), ...f.equations.map((e) => e.tex))
        texts.push(...f.equations.map((e) => e.title))
      }
      for (const text of texts) {
        // „null“ ist hier ein deutsches Wort („Einspannmoment null“), darum nur in Formeln verboten
        expect(text, pg.id).not.toMatch(/undefined|NaN|\[object|\*\*/)
        for (const paragraph of parseRichText(text))
          for (const segment of paragraph) if (segment.kind === 'math') formulas.push(segment.latex)
      }
      for (const tex of new Set(formulas)) {
        expect(tex, pg.id).not.toMatch(/undefined|NaN|\[object|null/)
        expect(() => katex.renderToString(tex, { throwOnError: true, strict: 'error' }), `${pg.id}: ${tex}`).not.toThrow()
      }
    }
  })
})
