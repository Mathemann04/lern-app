import { describe, expect, it } from 'vitest'
import { SNAP } from '../analysis/touchSweep.ts'
import { snapStack, stackAt } from '../analysis/derivStack.ts'
import type { DerivStack } from '../analysis/graph.ts'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseRichText } from '../explain/richText.ts'
import { parseLatex } from '../parse/latex.ts'
import { type Level, blockSeed } from '../tasks/taskNumber.ts'
import { DISC_FAMILIES, type DiscFamily } from './discFns.ts'
import { DISC_NUMBER, type DiscQuestion, type DiscTask, buildDiscTask, discSetsAt } from './discTasks.ts'

// Bild „f, f′ und f″ untereinander“ (M13 Schritt 8b-4). Die Gegenprobe rechnet nicht mit der Engine: Sie liest die angezeigte Funktion
// mit dem Parser, leitet sie als Differenzenquotient ab und sucht die Vorzeichenwechsel auf einem feinen Raster. Die Sätze an den
// besonderen Stellen liest sie ebenso (Stelle und Höhe als LaTeX).

const PER = 6
function parse(latex: string): Expr {
  const r = parseLatex(latex)
  if (!r.ok) throw new Error(`nicht lesbar: ${latex} (${r.message})`)
  return r.expr
}
const at = (e: Expr, x: number) => evaluate(e, { x })
const fOf = (t: DiscTask) => parse(t.functionLatex.replace(/^f\(x\) = /, ''))
// Abstand zum Rand von D_f (0) bzw. zur Lücke bei 1; die Schrittweite der Differenzenquotienten bleibt darunter
const roomOf = (t: DiscTask, x: number) => (t.fn.domain === 'R' ? Infinity : Math.min(x, t.fn.domain === 'pos1' ? Math.abs(x - 1) : Infinity))
function d1(e: Expr, x: number, room: number): number {
  const h = Math.min(1e-4 * Math.max(1, Math.abs(x)), room / 10)
  return (8 * (at(e, x + h) - at(e, x - h)) - (at(e, x + 2 * h) - at(e, x - 2 * h))) / (12 * h)
}
function d2(e: Expr, x: number, room: number): number {
  const h = Math.min(2e-3 * Math.max(1, Math.abs(x)), room / 10)
  return (-at(e, x + 2 * h) + 16 * at(e, x + h) - 30 * at(e, x) + 16 * at(e, x - h) - at(e, x - 2 * h)) / (12 * h * h)
}
const valueOf = (t: DiscTask, f: Expr, kind: string) => (x: number) => (kind === 'f' ? at(f, x) : kind === 'd1' ? d1(f, x, roomOf(t, x)) : d2(f, x, roomOf(t, x)))
const close = (a: number, b: number, tol: number, scale: number) => Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b)) + 1e-6 * scale

// Stellen im Ausschnitt, an denen v das Vorzeichen wechselt (nicht an der Lücke bei 1), je Wechsel die Mitte der Rasterstellen
function signChanges(t: DiscTask, s: DerivStack, v: (x: number) => number, scale: number): number[] {
  const left = t.fn.domain === 'R' ? s.x0 : Math.max(s.x0, 0)
  const out: number[] = []
  let last: [number, number] | null = null
  for (let i = 1; i < 4000; i++) {
    const x = left + ((s.x1 - left) * i) / 4000
    if (roomOf(t, x) < 2e-3 * (s.x1 - s.x0)) continue
    const y = v(x)
    if (!Number.isFinite(y) || Math.abs(y) < 1e-9 * scale) continue
    if (last && Math.sign(y) !== last[1] && !(t.fn.domain === 'pos1' && last[0] < 1 && x > 1)) out.push((last[0] + x) / 2)
    last = [x, Math.sign(y)]
  }
  return out
}

// Stelle und Punkt aus einem Satz an einer besonderen Stelle: „Bei $x = …$ …“ und „H\left(… \mid …\right)“
const xOfText = (text: string) => evaluate(parse(text.match(/^Bei \$x = (.*?)\$/)![1]), {})
const pointOfText = (text: string, name: string) => {
  const m = text.match(new RegExp(`\\$${name.replace(/[{}_]/g, (c) => `\\${c}`)}\\\\left\\((.*) \\\\mid (.*)\\\\right\\)\\$`))
  return m ? [evaluate(parse(m[1]), {}), evaluate(parse(m[2]), {})] : null
}

function checkStack(t: DiscTask, qs: readonly DiscQuestion[]) {
  const id = `${t.functionLatex} (${qs.join('+')})`
  const s = t.resultGraph!.stack
  const mono = qs.includes('monotonie')
  const curv = qs.includes('kruemmung')
  if (!mono && !curv) {
    expect(s, id).toBeUndefined()
    return
  }
  expect(s, id).toBeDefined()
  const stack = s!
  const f = fOf(t)
  expect(stack.panels.map((p) => p.kind), id).toEqual(curv ? ['f', 'd1', 'd2'] : ['f', 'd1'])
  // gleiche x-Richtung wie das Ergebnisbild
  expect([stack.x0, stack.x1], id).toEqual([t.resultGraph!.views[0].x0, t.resultGraph!.views[0].x1])
  const width = stack.x1 - stack.x0
  const inside = (x: number) => roomOf(t, x) > 0.01 * width

  for (const p of stack.panels) {
    const v = valueOf(t, f, p.kind)
    const scale = p.y1 - p.y0
    const where = `${id} ${p.kind}`
    if (p.kind !== 'f') expect(p.y0 < 0 && p.y1 > 0, `${where}: Achse im Bild`).toBe(true)
    for (const piece of p.pieces) {
      if (p.kind === 'f') expect(piece.sign, where).toBe(0)
      for (const seg of piece.segments)
        for (const [x, y] of seg) {
          // bei f′ und f″ bleiben sehr große Werte als Rand weit außerhalb des Bilds (mindestens das Dreifache) im Stück
          if (!inside(x) || (p.kind !== 'f' && Math.abs(y) >= 3 * Math.max(-p.y0, p.y1))) continue
          const want = v(x)
          expect(close(y, want, p.kind === 'd2' ? 1e-4 : 1e-5, scale), `${where}: (${x} | ${y}) statt ${want}`).toBe(true)
          // Farbe = Vorzeichen (außer ganz nahe an einer Nullstelle)
          if (p.kind !== 'f' && Math.abs(want) > 1e-3 * scale) expect(Math.sign(want), `${where}: Farbe bei ${x}`).toBe(piece.sign)
        }
    }
    // jedes breite Stück zwischen zwei Vorzeichenwechseln (mindestens 15 % der Breite) ist irgendwo zu sehen
    if (p.kind !== 'f') {
      const left = t.fn.domain === 'R' ? stack.x0 : Math.max(0, stack.x0)
      const cuts = [left, ...signChanges(t, stack, v, scale), ...(t.fn.domain === 'pos1' ? [1] : []), stack.x1].sort((a, b) => a - b)
      for (let i = 0; i + 1 < cuts.length; i++) {
        const [a, b] = [cuts[i], cuts[i + 1]]
        if (b - a < 0.15 * (stack.x1 - left)) continue
        const seen = Array.from({ length: 50 }, (_, k) => a + ((b - a) * (k + 0.5)) / 50).some((x) => inside(x) && v(x) >= p.y0 && v(x) <= p.y1)
        expect(seen, `${where}: Stück ${a} bis ${b} zu sehen`).toBe(true)
      }
    }
    for (const q of p.points) {
      expect(q.at[1] >= p.y0 && q.at[1] <= p.y1, `${where}: Punkt im Bild`).toBe(true)
      if (p.kind === 'f') expect(close(q.at[1], at(f, q.at[0]), 1e-9, 1), `${where}: Punkt ${q.label} auf f`).toBe(true)
      else if (q.at[1] === 0) expect(Math.abs(v(q.at[0])) < 1e-5 * Math.max(1, scale), `${where}: Nullstelle bei ${q.at[0]}`).toBe(true)
      else expect(close(q.at[1], v(q.at[0]), 1e-5, scale), `${where}: Punkt auf f'`).toBe(true)
    }
  }

  // senkrechte Linien genau an den Vorzeichenwechseln von f′ (gefragt: Monotonie) bzw. f″ (gefragt: Krümmung)
  const dv = valueOf(t, f, 'd1')
  const ddv = valueOf(t, f, 'd2')
  const [h1, h2] = [stack.panels[1].y1 - stack.panels[1].y0, curv ? stack.panels[2].y1 - stack.panels[2].y0 : 1]
  const near = (a: number, b: number) => Math.abs(a - b) <= 0.01 * width
  const turns = signChanges(t, stack, dv, h1)
  const bends = curv ? signChanges(t, stack, ddv, h2) : []
  const ext = stack.guides.filter((g) => g.kind === 'extremum')
  const saddles = stack.guides.filter((g) => g.kind === 'saddle')
  const infl = stack.guides.filter((g) => g.kind === 'inflection')
  if (mono) {
    expect(ext.length, `${id}: Hoch- und Tiefpunkte`).toBe(turns.length)
    for (const x of turns) expect(ext.some((g) => near(g.x, x)), `${id}: Linie bei ${x}`).toBe(true)
    for (const g of [...ext, ...saddles]) expect(Math.abs(dv(g.x)) < 1e-6 * Math.max(1, h1), `${id}: f'(${g.x}) = 0`).toBe(true)
    for (const g of saddles) expect(turns.some((x) => near(g.x, x)), `${id}: Sattelpunkt ohne Wechsel`).toBe(false)
    for (const g of ext) expect(g.to, id).toBe(1)
  } else expect(ext.length + saddles.length, id).toBe(0)
  if (curv) {
    expect(infl.length + saddles.length, `${id}: Wendepunkte`).toBe(bends.length)
    for (const x of bends) expect([...infl, ...saddles].some((g) => near(g.x, x)), `${id}: Linie bei Wendestelle ${x}`).toBe(true)
    for (const g of [...infl, ...saddles]) expect(g.to, id).toBe(2)
  } else expect(infl.length, id).toBe(0)

  // Stellen des Reglers: aufsteigend, Werte wie die Gegenprobe, Raster mit höchstens zwei Stellen nach dem Komma
  const xs = stack.frames.map((fr) => fr.x)
  for (let i = 1; i < xs.length; i++) expect(xs[i] > xs[i - 1], id).toBe(true)
  expect(stack.frames.length, id).toBeLessThanOrEqual(stack.guides.length + 201)
  const specialIdx = new Set(stack.specials.map((sp) => sp.index))
  stack.frames.forEach((fr, i) => {
    if (!specialIdx.has(i)) expect(Number(fr.x.toFixed(2)), id).toBe(fr.x)
    if (inside(fr.x))
      stack.panels.forEach((p, k) => expect(close(fr.v[k], valueOf(t, f, p.kind)(fr.x), p.kind === 'd2' ? 1e-4 : 1e-5, p.y1 - p.y0), `${id}: Stelle ${fr.x}, ${p.kind}`).toBe(true))
  })

  // besondere Stellen: eine je Linie, Satz mit der exakten Stelle und dem Punkt, Richtung des Vorzeichenwechsels
  expect(stack.specials.length, id).toBe(stack.guides.length)
  for (const sp of stack.specials) {
    const x = stack.frames[sp.index].x
    expect(stack.guides.some((g) => g.x === x && g.kind === sp.kind), id).toBe(true)
    expect(close(xOfText(sp.text), x, 1e-9, 1), `${id}: ${sp.text}`).toBe(true)
    const pt = pointOfText(sp.text, sp.name)
    expect(pt, `${id}: Punkt ${sp.name} im Satz ${sp.text}`).not.toBeNull()
    expect(close(pt![0], x, 1e-9, 1) && close(pt![1], at(f, x), 1e-9, 1), `${id}: ${sp.text}`).toBe(true)
    const d = 0.01 * width
    const room = Math.min(d, roomOf(t, x) / 2)
    if (sp.kind === 'extremum') {
      const [l, r] = [Math.sign(dv(x - room)), Math.sign(dv(x + room))]
      expect(l, id).not.toBe(r)
      expect(sp.text, id).toContain(l > 0 ? 'Hochpunkt' : 'Tiefpunkt')
      expect(sp.text, id).toContain(`von $${l > 0 ? '+' : '-'}$ nach $${r > 0 ? '+' : '-'}$`)
      if (curv && Math.abs(ddv(x)) > 1e-3 * h2) expect(sp.text, id).toContain(ddv(x) < 0 ? "f''(x) < 0" : "f''(x) > 0")
    }
    if (sp.kind === 'saddle') {
      expect(sp.text, id).toContain('Sattelpunkt')
      expect(sp.text, id).toContain(dv(x - room) > 0 ? '$f$ steigt weiter' : '$f$ fällt weiter')
      expect(Math.sign(dv(x - room)), `${id}: Sattelpunkt ohne Wechsel`).toBe(Math.sign(dv(x + room)))
      // „Zugleich wechselt f″“ genau dann, wenn f″ dort das Vorzeichen wechselt
      expect(sp.text.includes("Zugleich wechselt $f''$"), id).toBe(curv && bends.some((b) => near(b, x)))
    }
    if (sp.kind === 'inflection') {
      const [l, r] = [Math.sign(ddv(x - room)), Math.sign(ddv(x + room))]
      expect(l, id).not.toBe(r)
      expect(sp.text, id).toContain(`von $${l > 0 ? '+' : '-'}$ nach $${r > 0 ? '+' : '-'}$`)
      // f′ hat dort ein Extremum: Hochpunkt, wenn f″ von + nach − wechselt
      const [here, side1, side2] = [dv(x), dv(x - room), dv(x + room)]
      expect(l > 0 ? here >= side1 && here >= side2 : here <= side1 && here <= side2, id).toBe(true)
      expect(sp.text, id).toContain(`Im Bild von $f'$ liegt hier ein ${l > 0 ? 'Hochpunkt' : 'Tiefpunkt'}`)
    }
  }

  // Namen im Bild von f: H über einem Wechsel von + nach −, T umgekehrt, S ohne Wechsel
  for (const q of stack.panels[0].points) {
    const x = q.at[0]
    const room = Math.min(0.01 * width, roomOf(t, x) / 2)
    const [l, r] = [Math.sign(dv(x - room)), Math.sign(dv(x + room))]
    if (q.label === 'H') expect([l, r], `${id}: H bei ${x}`).toEqual([1, -1])
    if (q.label === 'T') expect([l, r], `${id}: T bei ${x}`).toEqual([-1, 1])
    if (q.label === 'S') expect(l, `${id}: S bei ${x}`).toBe(r)
  }

  // Einstieg: genau die Punkte, an denen der Regler einrastet
  for (const sp of stack.specials) expect(stack.intro, id).toContain(`$${sp.name}$`)
  if (stack.specials.length === 0) expect(stack.intro, id).not.toContain('rastet')

  // Satz unter dem Bild: was er über Extrema, Sattel- und Wendepunkte und die Lücke sagt, gegen die Gegenprobe
  const c = stack.caption
  const highs = ext.filter((g) => Math.sign(dv(g.x - 0.01 * width)) > 0).length
  const lows = ext.length - highs
  if (mono) {
    const which = ext.length === 0 ? null : ext.length === 1 ? (highs === 1 ? 'Unter dem Hochpunkt' : 'Unter dem Tiefpunkt') : highs > 0 && lows > 0 ? 'Unter jedem Hoch- und Tiefpunkt' : highs > 0 ? 'Unter jedem Hochpunkt' : 'Unter jedem Tiefpunkt'
    if (which) expect(c, id).toContain(`${which} hat $f'$ eine Nullstelle mit Vorzeichenwechsel`)
    expect(c.includes('Sattelpunkt hat $f\'$ eine Nullstelle ohne Vorzeichenwechsel'), id).toBe(saddles.length > 0)
    expect(c.includes('Er ist zugleich ein Wendepunkt'), id).toBe(curv && saddles.length > 0 && saddles.every((g) => bends.some((b) => near(b, g.x))))
    expect(c.includes('keine Hoch- und Tiefpunkte'), id).toBe(ext.length + saddles.length === 0)
  } else expect(c, id).not.toContain('Violett gestrichelt')
  if (curv) {
    expect(c.includes('keine Wendepunkte'), id).toBe(bends.length === 0)
    expect(c.includes('Blaugrün gestrichelt'), id).toBe(infl.length > 0)
  }
  // Lücke bei 1: f″ wechselt dort das Vorzeichen (oder nicht), grau gestrichelt durch alle Bilder
  if (t.fn.domain === 'pos1') {
    expect(c, id).toContain('Grau gestrichelt bei $x = 1$')
    if (curv) expect(c.includes('An der Lücke $x = 1$ wechselt $f\'\'$ das Vorzeichen'), id).toBe(Math.sign(ddv(1 - 1e-3)) !== Math.sign(ddv(1 + 1e-3)))
  } else expect(c, id).not.toContain('Lücke')

  // Sätze an den übrigen Stellen: Vorzeichen wie die Gegenprobe
  for (let i = 0; i < stack.frames.length; i += 3) {
    const st = stackAt(stack, i)
    if (st.special || !inside(st.frame.x)) continue
    const [a, b] = [dv(st.frame.x), curv ? ddv(st.frame.x) : 0]
    if (Math.abs(a) > 1e-6 * h1) expect(st.text, id).toContain(a > 0 ? 'also steigt $f$' : 'also fällt $f$')
    if (curv && Math.abs(b) > 1e-6 * h2) expect(st.text, id).toContain(b > 0 ? 'also ist $f$ linksgekrümmt' : 'also ist $f$ rechtsgekrümmt')
    // Tangente mit der Steigung f′
    const [[u0, w0], [u1, w1]] = st.tangent
    expect(close((w1 - w0) / (u1 - u0), a, 1e-5, h1), id).toBe(true)
  }

  // Texte setzbar
  for (const text of [stack.caption, stack.intro, ...stack.specials.map((sp) => sp.text), ...stack.frames.map((_, i) => stackAt(stack, i).text)]) {
    expect(text, id).not.toMatch(/undefined|NaN|Infinity|\[object|null/)
    for (const seg of parseRichText(text).flat()) {
      if (seg.kind === 'math') expect(latexProblem(seg.latex, { checkUgly: false }), `${id}: ${text}`).toBeNull()
      else expect(seg.text, `${id}: ${text}`).not.toMatch(/\\[a-zA-Z]|\^\{|_\{/)
    }
  }
}

const LEVELS: readonly Level[] = [1, 2, 3, 4, 5]
describe('Bild f, f′ und f″ untereinander', () => {
  for (const level of LEVELS) {
    const cases = discSetsAt(level).flatMap((qs) => DISC_FAMILIES.map((family): [string, DiscFamily, readonly DiscQuestion[]] => [`${family} ${qs.join('+')}`, family, qs]))
    it.each(cases)(`Stufe ${level}, %s`, (_name, family, qs) => {
      for (let i = 0; i < PER; i++) checkStack(buildDiscTask({ level, seed: blockSeed(DISC_NUMBER, i + 1) }, family, qs), qs)
    })
  }

  // Sattelpunkte gibt es nur in Stufe 5 bei (x² + bx + c)e^{±x}: eigens gesucht, mit und ohne Krümmung
  const saddleSets: [string, readonly DiscQuestion[]][] = [
    ['Monotonie', ['monotonie']],
    ['Monotonie und Krümmung', ['monotonie', 'kruemmung']],
  ]
  it.each(saddleSets)('Sattelpunkte (%s)', (_name, qs) => {
    let seen = 0
    for (let i = 1; i <= 400 && seen < 12; i++) {
      const t = buildDiscTask({ level: 5, seed: blockSeed(DISC_NUMBER, i) }, 'efunktion', qs)
      if (!t.fn.crit.some((c) => c.art === 'sattel')) continue
      seen++
      expect(t.resultGraph!.stack!.guides.some((g) => g.kind === 'saddle'), t.functionLatex).toBe(true)
      checkStack(t, qs)
    }
    expect(seen).toBe(12)
  })

  it('Einrasten: an jeder besonderen Stelle hält der Regler, auch beim schnellen Darüberschieben', () => {
    const t = buildDiscTask({ level: 3, seed: blockSeed(DISC_NUMBER, 3) }, 'efunktion', ['monotonie', 'kruemmung'])
    const s = t.resultGraph!.stack!
    for (const sp of s.specials) {
      expect(snapStack(s, 0, s.frames.length - 1), 'erste Stelle in Richtung der Bewegung').toBe(s.specials[0].index)
      expect(snapStack(s, sp.index - SNAP - 1, sp.index - 1)).toBe(sp.index)
      expect(stackAt(s, sp.index).special).toEqual(sp)
    }
  })
})
