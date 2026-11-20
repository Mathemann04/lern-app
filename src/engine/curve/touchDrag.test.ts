import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseRichText } from '../explain/richText.ts'
import { parseLatex } from '../parse/latex.ts'
import { type Level, blockSeed } from '../tasks/taskNumber.ts'
import { CURVE_CARD_LIST } from '../explain/curveCards.ts'
import { TANGENT_FAMILIES, evNumber } from './tangentFns.ts'
import { type TangentTask, buildTangentTask } from './tangentTasks.ts'
import { TOUCH_PAUSE_MS, TOUCH_SNAP, nearestIndex, snapIndex, touchDuration, touchFigure, touchHint, touchMoment } from './touchDrag.ts'

// Tests zum Bild „Berührstelle ziehen“ (M13 Schritt 7d). Die Gegenprobe rechnet nicht mit der Engine: Sie liest die angezeigte
// Funktion und die Antworten mit dem Parser ein und prüft mit Kommazahlen (Ableitung als Differenzenquotient).

const PER = 40
const LEVELS: readonly Level[] = [3, 4, 5]
const tasksOf = (level: Level, family: (typeof TANGENT_FAMILIES)[number], count = PER): TangentTask[] =>
  Array.from({ length: count }, (_, i) => buildTangentTask({ level, seed: blockSeed('tangenten', i + 1) }, family, 'durch'))

function parse(latex: string): Expr {
  const r = parseLatex(latex)
  if (!r.ok) throw new Error(`nicht lesbar: ${latex} (${r.message})`)
  return r.expr
}
const close = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))
const dx = (g: (x: number) => number, x: number, h = 1e-5) => (8 * (g(x + h) - g(x - h)) - (g(x + 2 * h) - g(x - 2 * h))) / (12 * h)
const correctOf = (t: TangentTask, id: string) => t.steps.find((s) => s.id === id)!.choices.find((c) => c.correct)!.content
const listed = (content: string, v: string) => [...content.matchAll(new RegExp(`\\$${v} = (.*?)\\$`, 'g'))].map((m) => evaluate(parse(m[1]), {}))
const linesOf = (content: string) => [...content.matchAll(/\$t(?:_\{\d\})?\(x\) = (.*?)\$/g)].map((m) => parse(m[1]))

const cases = LEVELS.flatMap((level) => TANGENT_FAMILIES.map((family) => [`Stufe ${level}, ${family}`, level, family] as const))

describe('Bild „Berührstelle ziehen“', () => {
  it.each(cases)('%s: Tangenten, Spur und Einrasten passen zur angezeigten Aufgabe', (_name, level, family) => {
    for (const t of tasksOf(level, family)) {
      const id = `${t.functionLatex} (${t.ref.seed})`
      const input = t.resultTouch!
      expect(input, id).toBeDefined()
      const fExpr = parse(t.functionLatex.replace(/^f\(x\) = /, ''))
      const f = (x: number) => evaluate(fExpr, { x })
      const P = t.point!
      const [px, py] = [P.x, evNumber(P.y)]
      expect(input.p.x, id).toBe(px)
      expect(close(input.p.y, py, 1e-12), id).toBe(true)
      // die Tangenten sind genau die Berührstellen und Geraden der Antworten
      const us = listed(correctOf(t, 'beruehrstellen'), 'u')
      expect(input.tangents.map((k) => k.u), id).toEqual(us)
      const answerLines = linesOf(correctOf(t, 'tangenten-p'))
      for (const [k, tan] of input.tangents.entries()) {
        const shown = parse(tan.latex.replace(/^t(_\{\d\})?\(x\) = /, ''))
        for (const x of [-1.3, 0.7, 2.9]) {
          expect(close(evaluate(shown, { x }), evaluate(answerLines[k], { x })), `${id} ${tan.name}`).toBe(true)
          expect(close(tan.m * x + tan.b, evaluate(shown, { x })), `${id} ${tan.name}`).toBe(true)
        }
        expect(close(tan.m * px + tan.b, py), `${id} ${tan.name} durch P`).toBe(true)
        expect(close(tan.y, f(tan.u)), id).toBe(true)
        expect(close(tan.m, dx(f, tan.u), 1e-5), id).toBe(true)
        expect(latexProblem(tan.latex, { checkUgly: false }), tan.latex).toBeNull()
        expect(tan.line?.label, id).toBe(tan.name)
      }
      expect(latexProblem(input.p.latex, { checkUgly: false }), input.p.latex).toBeNull()

      const fig = touchFigure(input)
      const { track, hits } = fig
      const { x0, x1, y0, y1 } = input.view
      const step = (x1 - x0) / 240
      expect(track.length, id).toBeGreaterThan(80)
      for (const [i, s] of track.entries()) {
        if (i > 0) expect(s.u, id).toBeGreaterThan(track[i - 1].u)
        // Berührpunkt auf dem Graphen und im Bild, Steigung f'(u), Abstand der Tangente von P bei x_P
        expect(close(s.y, f(s.u)), `${id} u = ${s.u}`).toBe(true)
        expect(s.y >= y0 && s.y <= y1, id).toBe(true)
        expect(close(s.m, dx(f, s.u), 1e-4), `${id} Steigung bei ${s.u}`).toBe(true)
        expect(close(s.miss, s.y + s.m * (px - s.u) - py, 1e-9), id).toBe(true)
        if (s.hit === null) expect(us.every((u) => Math.abs(u - s.u) >= step / 2 - 1e-12), id).toBe(true)
      }
      // jede Berührstelle steht genau einmal in der Spur, dort geht die Tangente durch P
      expect(hits.length, id).toBe(us.length)
      for (const [k, h] of hits.entries()) {
        expect(h, id).toBeGreaterThanOrEqual(0)
        expect(track[h].hit, id).toBe(k)
        expect(track[h].u, id).toBe(us[k])
        expect(Math.abs(track[h].miss), id).toBeLessThan(1e-9 * Math.max(1, Math.abs(py), Math.abs(track[h].y)))
      }
      expect(track.filter((s) => s.hit !== null).length, id).toBe(us.length)
      // keine weitere Lösung: Zwischen zwei Stellen ohne Berührstelle wechselt die Seite nur über einen Pol
      const den = t.fn.f.den
      for (let i = 1; i < track.length; i++) {
        const [a, b] = [track[i - 1], track[i]]
        if (a.hit !== null || b.hit !== null || Math.sign(a.miss) === Math.sign(b.miss)) continue
        const pole = den ? [Math.ceil(a.u), Math.floor(b.u)].some((r) => r > a.u && r < b.u && !Number.isFinite(f(r))) : false
        expect(pole, `${id}: Seitenwechsel zwischen ${a.u} und ${b.u}`).toBe(true)
      }
      // ruhendes Bild: keine Berührstelle, die Tangente deutlich neben P
      const start = track[fig.start]
      expect(start.hit, id).toBeNull()
      const inner = track.filter((s) => s.hit === null && s.u >= x0 + 0.15 * (x1 - x0) && s.u <= x1 - 0.15 * (x1 - x0))
      expect(Math.abs(start.miss), id).toBeGreaterThanOrEqual(Math.min(0.05 * (y1 - y0), 0.5 * Math.max(...inner.map((s) => Math.abs(s.miss)))))
      // Einrasten nur an einer nahen Berührstelle, Ziehen findet die nächste Stelle
      for (let i = 0; i < track.length; i += 7) {
        const j = snapIndex(fig, i)
        if (j !== i) {
          expect(hits, id).toContain(j)
          expect(Math.abs(j - i), id).toBeLessThanOrEqual(TOUCH_SNAP)
        } else if (!hits.includes(i)) expect(hits.every((h) => Math.abs(h - i) > TOUCH_SNAP), id).toBe(true)
        expect(nearestIndex(fig, track[i].u + step / 4), id).toBe(i)
      }
      for (const h of hits) expect(snapIndex(fig, Math.min(track.length - 1, h + TOUCH_SNAP)), id).toBe(h)
    }
  })

  it('„Abfahren“ läuft gleichmäßig von links nach rechts und hält an jeder Berührstelle', () => {
    for (const family of TANGENT_FAMILIES)
      for (const t of tasksOf(4, family, 10)) {
        const fig = touchFigure(t.resultTouch!)
        const last = fig.track.length - 1
        const total = touchDuration(fig)
        expect(touchMoment(fig, 0)).toBe(0)
        expect(touchMoment(fig, total)).toBe(last)
        let prev = 0
        const seen = new Map<number, number>()
        for (let ms = 0; ms <= total; ms += 10) {
          const i = touchMoment(fig, ms)
          expect(i).toBeGreaterThanOrEqual(prev)
          expect(i - prev).toBeLessThanOrEqual(1)
          seen.set(i, (seen.get(i) ?? 0) + 1)
          prev = i
        }
        // jede Stelle kommt vor, an den Berührstellen hält das Bild
        expect(seen.size).toBe(last + 1)
        for (const h of fig.hits) expect((seen.get(h) ?? 0) * 10).toBeGreaterThanOrEqual(TOUCH_PAUSE_MS - 20)
      }
  })

  it('Texte lassen sich setzen; die Beispiele der Karte „Tangente durch einen Punkt außerhalb“ haben das Bild', () => {
    for (const seg of parseRichText(touchHint()).flat()) if (seg.kind === 'math') expect(latexProblem(seg.latex, { checkUgly: false })).toBeNull()
    const card = CURVE_CARD_LIST.find((c) => c.id === 'unt-tan-durch')!
    let shown = 0
    for (const e of card.examples) {
      if (!('tan' in e)) continue
      const t = buildTangentTask({ level: e.tan.level, seed: blockSeed('tangenten', e.tan.seed) }, e.tan.family, e.tan.kind)
      expect(t.resultTouch, card.id).toBeDefined()
      shown++
    }
    expect(shown).toBeGreaterThan(0)
  })

  it('andere Arten haben das Bild nicht', () => {
    for (const kind of ['stelle', 'parallel', 'parameter', 'liegt'] as const)
      for (let i = 1; i <= 5; i++) expect(buildTangentTask({ level: 4, seed: blockSeed('tangenten', i) }, 'polynome', kind).resultTouch).toBeUndefined()
  })
})
