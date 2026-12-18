import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { CURVE_CARD_LIST } from '../explain/curveCards.ts'
import { parseRichText } from '../explain/richText.ts'
import { parseLatex } from '../parse/latex.ts'
import { CURVE_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { type Level, LEVELS, blockSeed, seedBlock } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { CURVE_ERROR_RULES } from './curveErrorRules.ts'
import { curveForm, nextCurveSeed, planCurveTask } from './curveEngine.ts'
import { type TangentFamily, TANGENT_FAMILIES, evLatex, evNumber, evOf, factoredLatex, lineLatex, termValue } from './tangentFns.ts'
import { type TangentKind, type TangentTask, buildTangentTask, tangentFamilyOf, tangentKindsAt } from './tangentTasks.ts'
import { rat } from '../rational.ts'

// Tests der Frage „Tangenten“ (M13 Schritt 7a). Die Gegenprobe rechnet nicht mit der Engine: Sie liest die angezeigte Funktion und
// die angezeigten Antworten mit dem Parser ein und prüft sie mit Kommazahlen (Ableitung als Differenzenquotient).

const PER = 120
const KINDS: readonly TangentKind[] = ['stelle', 'waagrecht', 'beides']
const kindsAt = (level: Level): readonly TangentKind[] => (level === 5 ? KINDS : level >= 3 ? ['stelle', 'waagrecht', 'probe'] : ['stelle', 'waagrecht'])
const tasksOf = (level: Level, family: TangentFamily, kind: TangentKind, count = PER): TangentTask[] =>
  Array.from({ length: count }, (_, i) => buildTangentTask({ level, seed: blockSeed('tangenten', i + 1) }, family, kind))

function parse(latex: string): Expr {
  const r = parseLatex(latex)
  if (!r.ok) throw new Error(`nicht lesbar: ${latex} (${r.message})`)
  return r.expr
}
const at = (e: Expr, x: number) => evaluate(e, { x })
const close = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))
const deriv = (e: Expr, x: number, h = 1e-4) => (8 * (at(e, x + h) - at(e, x - h)) - (at(e, x + 2 * h) - at(e, x - 2 * h))) / (12 * h)
const SAMPLES = [-2.71, -1.83, -0.62, 0.37, 1.29, 2.43, 3.17]
const inner = (content: string, prefix: string) => {
  const m = content.match(new RegExp(`^\\$${prefix.replace(/[()]/g, '\\$&')} = (.*)\\$$`))
  if (!m) throw new Error(`unerwartet: ${content}`)
  return m[1]
}
const fOf = (t: TangentTask) => parse(t.functionLatex.replace(/^f\(x\) = /, ''))
const numberOf = (latex: string) => at(parse(latex), 0)

describe('Tangenten: Zahlen und Schreibweise', () => {
  it('schreibt Werte mit e und Geraden', () => {
    expect(evLatex([{ n: 1, c: rat(3) }, { n: 0, c: rat(-1) }])).toBe('3e - 1')
    expect(evLatex([{ n: -2, c: rat(-3, 2) }])).toBe('-\\frac{3}{2e^{2}}')
    expect(evLatex([{ n: 2, c: rat(1, 2) }])).toBe('\\frac{e^{2}}{2}')
    expect(lineLatex(evOf(rat(-1)), evOf(rat(1)))).toBe('-x + 1')
    expect(lineLatex([{ n: 1, c: rat(2) }], [{ n: 1, c: rat(-1) }])).toBe('2e \\cdot x - e')
    expect(lineLatex(evOf(rat(1, 2)), [])).toBe('\\frac{1}{2}x')
    expect(factoredLatex(rat(4), [0, 0, 3])).toBe('4x^{2}(x - 3)')
    expect(factoredLatex(rat(-1), [-2, 1])).toBe('-(x + 2)(x - 1)')
  })
})

describe.each(LEVELS)('Tangenten Stufe %i', (level) => {
  const cases = TANGENT_FAMILIES.flatMap((family) => kindsAt(level).map((kind) => [`${family} ${kind}`, family, kind] as const))

  it.each(cases)('%s: Funktion, Ableitung und Antworten stimmen mit der angezeigten Funktion', (_name, family, kind) => {
    for (const t of tasksOf(level, family, kind)) {
      const id = `${t.functionLatex} (${t.ref.seed})`
      const f = fOf(t)
      expect(t.kind, id).toBe(family === 'gebrochen' && level === 1 ? 'stelle' : kind)
      for (const x of SAMPLES) {
        const v = termValue(t.fn.f, x)
        if (Number.isFinite(v) && Math.abs(v) < 1e6) expect(close(at(f, x), v), `${id} f(${x})`).toBe(true)
      }
      for (const step of t.steps) {
        expect(step.choices.length, `${id} ${step.id}`).toBeGreaterThanOrEqual(3)
        expect(step.choices.filter((c) => c.correct).length, `${id} ${step.id}`).toBe(1)
        expect(new Set(step.choices.map((c) => c.content)).size, `${id} ${step.id}`).toBe(step.choices.length)
        for (const c of step.choices) if (!c.correct) expect(CURVE_ERROR_RULES.some((r) => r.id === c.errorRuleId), `${id} ${c.errorRuleId}`).toBe(true)
        const correct = step.choices.find((c) => c.correct)!
        const wrongs = step.choices.filter((c) => !c.correct)
        if (step.id === 'ableitung') {
          // f' = Differenzenquotient der angezeigten Funktion; jede falsche Ableitung weicht ab
          const d = parse(inner(correct.content, "f'(x)"))
          for (const x of SAMPLES) if (Number.isFinite(at(f, x)) && Math.abs(at(f, x)) < 1e5) expect(close(at(d, x), deriv(f, x), 1e-5), `${id} f'(${x})`).toBe(true)
          for (const w of wrongs) {
            const e = parse(inner(w.content, "f'(x)"))
            expect(SAMPLES.some((x) => Number.isFinite(at(f, x)) && !close(at(e, x), deriv(f, x), 1e-4)), `${id} ${w.content}`).toBe(true)
          }
        } else if (step.id === 'punkt') {
          const read = (content: string) => {
            const m = content.match(/^\$B\\left\((-?\d+) \\mid (.*)\\right\),\\quad m = (.*)\$$/)!
            return { x: Number(m[1]), y: numberOf(m[2]), m: numberOf(m[3]) }
          }
          const p = read(correct.content)
          expect(p.x, id).toBe(t.x0)
          expect(close(p.y, at(f, p.x)), `${id} ${correct.content}`).toBe(true)
          expect(close(p.m, deriv(f, p.x), 1e-5), `${id} ${correct.content}`).toBe(true)
          for (const w of wrongs) {
            const q = read(w.content)
            expect(close(q.y, p.y) && close(q.m, p.m), `${id} ${w.content}`).toBe(false)
          }
        } else if (step.id === 'gleichung') {
          const x0 = t.x0!
          const line = parse(inner(correct.content, 't(x)'))
          expect(close(at(line, x0), at(f, x0)), `${id} t(x0)`).toBe(true)
          expect(close(at(line, x0 + 1) - at(line, x0), deriv(f, x0), 1e-5), `${id} Steigung`).toBe(true)
          for (const w of wrongs) {
            const e = parse(inner(w.content, 't(x)'))
            // auch eine Gerade, aber eine andere
            expect(close(at(e, 2) - at(e, 1), at(e, 1) - at(e, 0)), `${id} ${w.content}`).toBe(true)
            expect([-1, 0, 1, 2].some((x) => !close(at(e, x), at(line, x))), `${id} ${w.content}`).toBe(true)
          }
        } else if (step.id === 'stellen' && t.fn.periodic) {
          const base = (content: string) => numberOf(content.match(/x_n = (.*?) \+ /)![1])
          const b = base(correct.content)
          for (let n = -2; n <= 2; n++) expect(Math.abs(deriv(f, b + n * Math.PI)), `${id} n = ${n}`).toBeLessThan(1e-6 * Math.max(1, Math.abs(at(f, b + n * Math.PI))))
          // zwischen zwei Stellen keine weitere
          for (let x = b + 0.05; x < b + Math.PI - 0.05; x += 0.05) expect(Math.sign(deriv(f, x)), `${id} ${x}`).toBe(Math.sign(deriv(f, b + Math.PI / 2)))
        } else if (step.id === 'stellen') {
          const xs = [...correct.content.matchAll(/\$x = (.*?)\$/g)].map((m) => numberOf(m[1]))
          for (const x of xs) expect(Math.abs(deriv(f, x)), `${id} x = ${x}`).toBeLessThan(1e-5 * Math.max(1, Math.abs(at(f, x))))
          // jeder Vorzeichenwechsel von f' liegt an einer genannten Stelle oder an einem Pol
          let prev: number | null = null
          for (let i = -1000; i <= 1000; i++) {
            const x = i / 100 + 0.003
            const v = deriv(f, x, 1e-5)
            if (!Number.isFinite(v) || Math.abs(at(f, x)) > 1e6) {
              prev = null
              continue
            }
            if (prev !== null && Math.sign(v) !== Math.sign(prev) && Math.abs(v) > 1e-9 && Math.abs(prev) > 1e-9) {
              const nearPole = !Number.isFinite(at(f, Math.round(x))) || Math.abs(at(f, x)) > 1e3
              expect(nearPole || xs.some((r) => Math.abs(r - x) < 0.02), `${id} Wechsel bei ${x}`).toBe(true)
            }
            prev = v
          }
        } else if (step.id === 'art' && t.fn.periodic) {
          const h = numberOf(correct.content.match(/Hochpunkte bei \$x = (.*?) \+ 2n/)![1])
          const l = numberOf(correct.content.match(/Tiefpunkte bei \$x = (.*?) \+ 2n/)![1])
          expect(deriv(f, h - 0.05) > 0 && deriv(f, h + 0.05) < 0, `${id} Hochpunkt`).toBe(true)
          expect(deriv(f, l - 0.05) < 0 && deriv(f, l + 0.05) > 0, `${id} Tiefpunkt`).toBe(true)
        } else if (step.id === 'art') {
          for (const m of correct.content.matchAll(/\$x = (-?\d+)\$: (Hochpunkt|Tiefpunkt|Sattelpunkt)/g)) {
            const x = Number(m[1])
            const [l, r] = [deriv(f, x - 0.05), deriv(f, x + 0.05)]
            const art = l > 0 && r < 0 ? 'Hochpunkt' : l < 0 && r > 0 ? 'Tiefpunkt' : 'Sattelpunkt'
            expect(art, `${id} x = ${x}`).toBe(m[2])
          }
        } else if (step.id === 'probe') {
          // t(x_Q) aus Höhe und Steigung der angezeigten Funktion; das Urteil passt zum Wert, auch bei den falschen Antworten
          const q = t.point!
          const x0 = t.x0!
          const yQ = evNumber(q.y)
          const read = (content: string) => {
            const m = content.match(/^\$([ft])\((-?\d+)\) = (.*?)(?: \\ne (.*))?\$, also liegt \$Q\$ (nicht )?auf der Tangente\.$/)
            expect(m, `${id} ${content}`).not.toBeNull()
            return { name: m![1], x: Number(m![2]), v: numberOf(m![3]), off: m![5] !== undefined, ne: m![4] }
          }
          const c = read(correct.content)
          expect(c.name, id).toBe('t')
          expect(c.x, id).toBe(q.x)
          expect(close(c.v, deriv(f, x0) * (q.x - x0) + at(f, x0)), `${id} ${correct.content}`).toBe(true)
          expect(c.off, id).toBe(!close(c.v, yQ))
          for (const w of wrongs) {
            // Nachtrag Tangenten: „nur der Berührpunkt liegt auf der Tangente“ nur, wenn Q auf ihr liegt
            if (w.errorRuleId === 'unt-tan-q-only-b') {
              expect(c.off, `${id} ${w.content}`).toBe(false)
              continue
            }
            const r = read(w.content)
            expect(r.off, `${id} ${w.content}`).toBe(!close(r.v, yQ))
            // „in f eingesetzt“ ist ein wahrer Wert, also nur mit dem falschen Urteil eine falsche Antwort (Fund der unabhängigen Prüfung)
            if (r.name === 'f') expect(r.off, `${id} ${w.content}`).toBe(!c.off)
            if (r.off) expect(close(numberOf(r.ne!), yQ), `${id} ${w.content}`).toBe(true)
          }
          // Q steht so in der Aufgabe
          expect(t.instruction, id).toContain(`Q\\left(${q.x} \\mid`)
        } else if (step.id === 'tangenten') {
          const pairs = [...correct.content.matchAll(/\$y = (.*?)\$ \(bei \$x = (-?\d+)\$\)/g)]
          expect(pairs.length, id).toBe(t.fn.crit!.length)
          for (const m of pairs) expect(close(numberOf(m[1]), at(f, Number(m[2]))), `${id} ${m[0]}`).toBe(true)
        }
      }
    }
  })

  it.each(cases)('%s: Texte und Formeln lassen sich setzen, Bild passt', (_name, family, kind) => {
    for (const t of tasksOf(level, family, kind, 40)) {
      const id = `${t.functionLatex} (${t.ref.seed})`
      const texts = [t.instruction, ...t.steps.flatMap((s) => [s.question, s.hint, s.explanation.detailed, s.explanation.short, ...s.choices.map((c) => c.content)])]
      for (const text of texts) {
        expect(text, id).not.toMatch(/undefined|NaN|\[object|null/)
        // kein doppeltes Vorzeichen wie „+ -x“ oder „1 \cdot“ (Funde der unabhängigen Prüfung)
        expect(text, id).not.toMatch(/[+-] -|(?<![\d.])1 \\cdot|\+ 0\$/)
        for (const seg of parseRichText(text).flat()) if (seg.kind === 'math') expect(latexProblem(seg.latex, { checkUgly: false }), `${id}: ${seg.latex}`).toBeNull()
      }
      for (const l of [t.functionLatex, t.resultLatex!, ...t.steps.flatMap((s) => (Array.isArray(s.established) ? s.established : []))]) expect(latexProblem(l, { checkUgly: false }), `${id}: ${l}`).toBeNull()
      // Bild: Stützstellen auf f, Tangente an der Stelle mit der Steigung f'(x0)
      const g = t.resultGraph!
      const f = fOf(t)
      for (const seg of g.curves[0].segments) for (const [x, y] of seg.filter((_, i) => i % 20 === 0)) expect(close(y, at(f, x), 1e-6), id).toBe(true)
      if (t.x0 !== null) {
        const line = g.lines.find((l) => l.label === 't')!
        expect(line, id).toBeDefined()
        const slope = (line.to[1] - line.from[1]) / (line.to[0] - line.from[0])
        expect(close(slope, deriv(f, t.x0), 1e-5), id).toBe(true)
        expect(close(line.from[1] + slope * (t.x0 - line.from[0]), at(f, t.x0), 1e-6), id).toBe(true)
        // Fehler (falls die Gerade im Bild liegt): geht nicht durch B
        const wrong = g.mistake?.lines[0]
        if (wrong) {
          const ws = (wrong.to[1] - wrong.from[1]) / (wrong.to[0] - wrong.from[0])
          expect(close(wrong.from[1] + ws * (t.x0 - wrong.from[0]), at(f, t.x0), 1e-6) && close(ws, deriv(f, t.x0), 1e-5), id).toBe(false)
        }
      }
      expect(g.points.length, id).toBeGreaterThan(0)
      // waagrechte Tangenten als kurze Striche, auch an der Stelle 0
      for (const l of g.lines) if (l.from[1] === l.to[1] && l.label !== 't') expect(l.to[0] - l.from[0], id).toBeLessThanOrEqual(2.4 + 1e-9)
    }
  })

  it('Abwechslung: 100 Formen unter 200, keine über 3 %', () => {
    const forms = Array.from({ length: 200 }, (_, i) => buildTangentTask({ level, seed: blockSeed('tangenten', i + 1) }).form)
    const stats = varietyStats(forms)
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})

describe('Tangenten: Bausteine, Ziehen, Fehler und Karten', () => {
  it('spielbar mit jeder Funktion in jeder Stufe', () => {
    for (const level of LEVELS) for (const family of TANGENT_FAMILIES) expect(CURVE_PLAYABLE_COMBOS[level]).toContain(`${family}+tangenten`)
  })

  it('zieht nur Tangenten mit angekreuzter Funktion und baut dieselbe Nummer gleich', () => {
    for (const level of LEVELS)
      for (const family of TANGENT_FAMILIES)
        for (let i = 0; i < 15; i++) {
          const seed = nextCurveSeed(level, new Set([family, 'tangenten', 'luecken']))
          const block = seedBlock(seed)!
          if (block.block !== 'tangenten') {
            // „luecken“ braucht „gebrochen“
            expect(family, `${level} ${block.block}`).toBe('gebrochen')
            continue
          }
          expect(tangentFamilyOf(level, block.s)).toBe(family)
          const t = planCurveTask({ level, seed }) as TangentTask
          expect(t.fn.family).toBe(family)
          expect(curveForm({ level, seed })).toBe(t.form)
        }
    // ohne Auswahl kommen auch Tangenten
    const blocks = new Set(Array.from({ length: 120 }, () => seedBlock(nextCurveSeed(2))?.block))
    expect(blocks.has('tangenten')).toBe(true)
    // nur Polynome angekreuzt: keine Fragen zu gebrochen-rationalen Funktionen
    for (let i = 0; i < 30; i++) expect(seedBlock(nextCurveSeed(3, new Set(['polynome', 'luecken', 'tangenten'])))?.block).toBe('tangenten')
  })

  it('in Stufe 5 kommen Extrema mit f″ = 0, Sattelpunkte und unendlich viele Stellen vor; jede Art in jeder Stufe', () => {
    const tasks5 = TANGENT_FAMILIES.flatMap((family) => tasksOf(5, family, 'waagrecht', 80))
    expect(tasks5.some((t) => t.fn.crit?.some((c) => c.order === 3 && c.art !== 'sattel'))).toBe(true)
    expect(tasks5.some((t) => t.fn.crit?.some((c) => c.art === 'sattel'))).toBe(true)
    expect(tasks5.some((t) => t.fn.periodic)).toBe(true)
    for (const level of LEVELS) {
      const kinds = new Set(Array.from({ length: 200 }, (_, i) => buildTangentTask({ level, seed: blockSeed('tangenten', i + 1) }).kind))
      expect(kinds.has('stelle') && kinds.has('waagrecht'), `${level}`).toBe(true)
      if (level === 5) expect(kinds.has('beides')).toBe(true)
    }
  })

  it('jeder Fehler der Tangenten kommt vor und steht auf genau seiner Karte', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const family of TANGENT_FAMILIES) for (const kind of tangentKindsAt(level, family)) for (const t of tasksOf(level, family, kind, 60)) for (const s of t.steps) for (const c of s.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
    for (const rule of CURVE_ERROR_RULES.filter((r) => r.id.startsWith('unt-tan-'))) {
      expect(seen.has(rule.id), rule.id).toBe(true)
      expect(CURVE_CARD_LIST.filter((c) => c.errors.includes(rule.id)).map((c) => c.id), rule.id).toEqual([rule.card])
    }
  })

  it('jede Karte der Schritte gibt es, und die Beispiele der Tangenten-Karten zeigen ihre Karte', () => {
    const ids = new Set(CURVE_CARD_LIST.map((c) => c.id))
    for (const level of LEVELS) for (const family of TANGENT_FAMILIES) for (const t of tasksOf(level, family, 'waagrecht', 20)) for (const id of t.cards) expect(ids.has(id), id).toBe(true)
    for (const card of CURVE_CARD_LIST)
      for (const e of card.examples) {
        if (!('tan' in e)) continue
        const t = buildTangentTask({ level: e.tan.level, seed: blockSeed('tangenten', e.tan.seed) }, e.tan.family, e.tan.kind)
        expect(t.cards, `${card.id} ${t.functionLatex}`).toContain(card.id)
        expect(t.resultGraph, card.id).toBeDefined()
      }
  })
})
