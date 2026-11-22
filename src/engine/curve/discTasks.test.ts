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
import { DISC_FAMILIES, type DiscFamily, qeLatex, xNum } from './discFns.ts'
import { DISC_NUMBER, type DiscQuestion, type DiscTask, buildDiscTask, discPlan, discSetsAt } from './discTasks.ts'
import { rat } from '../rational.ts'

// Tests der Kurvendiskussion mit e und ln (M13 Schritt 8a-1). Die Gegenprobe rechnet nicht mit der Engine: Sie liest die angezeigte
// Funktion und die angezeigten Antworten mit dem Parser ein und prüft sie mit Kommazahlen (Ableitung als Differenzenquotient,
// Vorzeichenwechsel auf einem feinen Raster).

const PER = 80
const tasksOf = (level: Level, family: DiscFamily, qs: readonly DiscQuestion[], count = PER): DiscTask[] =>
  Array.from({ length: count }, (_, i) => buildDiscTask({ level, seed: blockSeed(DISC_NUMBER, i + 1) }, family, qs))

function parse(latex: string): Expr {
  const r = parseLatex(latex)
  if (!r.ok) throw new Error(`nicht lesbar: ${latex} (${r.message})`)
  return r.expr
}
const at = (e: Expr, x: number) => evaluate(e, { x })
const num = (latex: string) => (latex === '\\infty' ? Infinity : latex === '-\\infty' ? -Infinity : at(parse(latex), 0))
const close = (a: number, b: number, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))
const deriv = (e: Expr, x: number) => {
  const h = 1e-4 * Math.max(1, Math.abs(x))
  return (8 * (at(e, x + h) - at(e, x - h)) - (at(e, x + 2 * h) - at(e, x - 2 * h))) / (12 * h)
}
const fOf = (t: DiscTask) => parse(t.functionLatex.replace(/^f\(x\) = /, ''))
const inDomain = (f: Expr, x: number) => Number.isFinite(at(f, x))
// Raster im Bereich, in dem die Stellen der Aufgaben liegen
const grid = (family: DiscFamily): number[] =>
  family === 'efunktion' ? Array.from({ length: 1601 }, (_, i) => -8 + i * 0.01 + 0.0013) : Array.from({ length: 1400 }, (_, i) => Math.exp(-6 + i * 0.008) + 0.0013)
const SAMPLES: Readonly<Record<DiscFamily, readonly number[]>> = { efunktion: [-2.31, -0.73, 0.41, 1.29, 2.57], lnfunktion: [0.23, 0.71, 1.61, 2.53, 4.07] }
const relSmall = (v: number, scale: number, tol = 1e-6) => Math.abs(v) <= tol * Math.max(1, Math.abs(scale))

// Stellen, an denen das Vorzeichen wechselt (Werte nahe 0 zählen nicht, Rundung an doppelten Nullstellen), ohne die Lücke bei 1:
// je Wechsel die zwei Rasterstellen davor und danach
function signChanges(xs: readonly number[], v: (x: number) => number, gap: boolean): [number, number][] {
  const out: [number, number][] = []
  let last: [number, number] | null = null
  for (const x of xs) {
    const y = v(x)
    if (Math.abs(y) < 1e-10) continue
    if (last && Math.sign(y) !== last[1] && !(gap && last[0] < 1 && x > 1)) out.push([last[0], x])
    last = [x, Math.sign(y)]
  }
  return out
}

// Stellen im Raster, an denen |v| ein kleines örtliches Minimum hat (doppelte Nullstellen ohne Vorzeichenwechsel)
function flatZeros(xs: readonly number[], v: (x: number) => number): number[] {
  const out: number[] = []
  for (let i = 1; i + 1 < xs.length; i++) {
    const [a, b, c] = [Math.abs(v(xs[i - 1])), Math.abs(v(xs[i])), Math.abs(v(xs[i + 1]))]
    if (b < 1e-4 && b <= a && b <= c) out.push(xs[i])
  }
  return out
}
const near = (a: number, b: number) => Math.abs(a - b) <= 0.02 * Math.max(1, Math.abs(b))

const pointsOf = (content: string): number[] => (content.startsWith('keine') ? [] : [...content.matchAll(/\$x = (.*?)\$/g)].map((m) => num(m[1])))

type Ctx = { readonly f: Expr; readonly xs: readonly number[]; readonly gap: boolean; readonly domain: string }

// Was an einer Antwort zu den Nullstellen falsch ist (null: alles richtig): Stellen in D_f, f = 0, Ordnung, keine fehlt, keine doppelt
function zerosProblem(content: string, c: Ctx): string | null {
  const zs = content.startsWith('keine') ? [] : [...content.matchAll(/\$x = (.*?)\$ \((einfach|doppelt)\)/g)].map((m) => ({ x: num(m[1]), order: m[2] === 'einfach' ? 1 : 2 }))
  if (new Set(zs.map((z) => z.x)).size !== zs.length) return 'doppelt genannt'
  for (const z of zs) {
    if (!inDomain(c.f, z.x)) return `${z.x} nicht in D`
    if (Math.abs(at(c.f, z.x)) > 1e-9) return `f(${z.x}) nicht 0`
    const h = 1e-3 * Math.max(1, z.x)
    if ((Math.sign(at(c.f, z.x - h)) !== Math.sign(at(c.f, z.x + h))) !== (z.order === 1)) return `Ordnung bei ${z.x}`
  }
  for (const [a, b] of signChanges(c.xs, (x) => at(c.f, x), c.gap)) if (!zs.some((z) => z.x >= a - 1e-9 && z.x <= b + 1e-9)) return `Vorzeichenwechsel bei ${b} fehlt`
  for (const x of flatZeros(c.xs, (x) => at(c.f, x))) if (!zs.some((z) => near(z.x, x))) return `Nullstelle bei ${x} fehlt`
  return null
}

// … zu den Stellen mit f'(x) = 0
function pointsProblem(content: string, c: Ctx): string | null {
  const ps = pointsOf(content)
  if (new Set(ps).size !== ps.length) return 'doppelt genannt'
  for (const x of ps) {
    if (!inDomain(c.f, x)) return `${x} nicht in D`
    if (!relSmall(deriv(c.f, x), at(c.f, x), 1e-5)) return `f'(${x}) nicht 0`
  }
  for (const [a, b] of signChanges(c.xs, (x) => deriv(c.f, x), c.gap)) if (!ps.some((x) => x >= a - 1e-6 && x <= b + 1e-6)) return `f' wechselt bei ${b}`
  for (const x of flatZeros(c.xs, (x) => deriv(c.f, x))) if (!ps.some((p) => near(p, x))) return `f' = 0 bei ${x} fehlt`
  return null
}

// … zur Monotonie: Richtung je Intervall, Klammern (geschlossen genau an Stellen mit f' = 0), nur in D_f, ganz D_f, keine Überlappung
// verschiedener Richtungen, gleiche Richtungen über einen Sattelpunkt hinweg zusammengefasst
function monoProblem(content: string, c: Ctx, crits: readonly number[]): string | null {
  const ivs: { dir: number; lo: number; hi: number; loC: boolean; hiC: boolean }[] = []
  for (const part of content.split(/, (?=streng)/)) {
    const m = /^streng monoton (steigend|fallend) auf (.*)$/.exec(part)
    if (!m) throw new Error(`unerwartet: ${content}`)
    const dir = m[1] === 'steigend' ? 1 : -1
    for (const iv of m[2].split(' und auf ')) {
      if (iv === '$\\mathbb{R}$') ivs.push({ dir, lo: -Infinity, hi: Infinity, loC: false, hiC: false })
      else {
        const b = /^\$\\left([[(])(.*), (.*)\\right([\])])\$$/.exec(iv)
        if (!b) throw new Error(`Intervall: ${iv}`)
        ivs.push({ dir, lo: num(b[2]), hi: num(b[3]), loC: b[1] === '[', hiC: b[4] === ']' })
      }
    }
  }
  const isCrit = (x: number) => Number.isFinite(x) && crits.some((p) => Math.abs(p - x) < 1e-9)
  for (const iv of ivs) {
    if (c.domain !== 'R' && iv.lo < 0) return 'außerhalb von D'
    if (c.gap && iv.lo < 1 && iv.hi > 1) return 'über die Lücke'
    if (iv.loC !== isCrit(iv.lo) || iv.hiC !== isCrit(iv.hi)) return `Klammern bei (${iv.lo}, ${iv.hi})`
    const inside = c.xs.filter((x) => x > iv.lo && x < iv.hi)
    for (let i = 1; i < inside.length; i++) if ((at(c.f, inside[i]) - at(c.f, inside[i - 1])) * iv.dir < -1e-12) return `Richtung auf (${iv.lo}, ${iv.hi})`
  }
  for (const x of c.xs) if (!ivs.some((iv) => x >= iv.lo && x <= iv.hi)) return `${x} ohne Intervall`
  for (const a of ivs)
    for (const b of ivs) {
      if (a === b) continue
      if (a.dir !== b.dir && !(a.hi <= b.lo + 1e-9 || b.hi <= a.lo + 1e-9)) return 'Überlappung'
      if (a.dir === b.dir && isCrit(a.hi) && Math.abs(a.hi - b.lo) < 1e-9) return 'nicht zusammengefasst'
    }
  return null
}

// … zu den Extrema: Höhe, Art (Nachbarwerte), so viele wie Vorzeichenwechsel von f'
function extremaProblem(content: string, c: Ctx): string | null {
  const pts = [...content.matchAll(/(Hochpunkt|Tiefpunkt) \$[HT]\\left\((.*?) \\mid (.*?)\\right\)\$/g)].map((m) => ({ art: m[1], x: num(m[2]), y: num(m[3]) }))
  if (!content.startsWith('keine') && pts.length === 0) throw new Error(`unerwartet: ${content}`)
  if (pts.length !== signChanges(c.xs, (x) => deriv(c.f, x), c.gap).length) return 'Zahl der Extrema'
  for (const p of pts) {
    if (!inDomain(c.f, p.x) || !close(at(c.f, p.x), p.y, 1e-9)) return `Höhe bei ${p.x}`
    const h = 1e-2 * Math.max(0.1, Math.min(1, Math.abs(p.x)))
    const [l, r] = [at(c.f, p.x - h), at(c.f, p.x + h)]
    if (p.art === 'Hochpunkt' ? !(l < p.y && r < p.y) : !(l > p.y && r > p.y)) return `Art bei ${p.x}`
  }
  return null
}

function checkTask(t: DiscTask) {
  const id = `${t.functionLatex} (${t.ref.level}, ${t.ref.seed}, ${t.questions.join('+')})`
  const f = fOf(t)
  const fam = t.family
  for (const x of SAMPLES[fam]) {
    const v = t.fn.value(x)
    if (Number.isFinite(v)) expect(close(at(f, x), v), `${id} f(${x})`).toBe(true)
  }
  // Ableitung der Engine gegen den Differenzenquotienten
  const d = parse(t.fn.dLatex)
  for (const x of SAMPLES[fam]) if (inDomain(f, x)) expect(close(at(d, x), deriv(f, x), 1e-5), `${id} f'(${x}) = ${t.fn.dLatex}`).toBe(true)
  const xs = grid(fam).filter((x) => inDomain(f, x))
  const ctx: Ctx = { f, xs, gap: t.fn.domain === 'pos1', domain: t.fn.domain }
  for (const step of t.steps) {
    expect(step.choices.length, `${id} ${step.id}`).toBeGreaterThanOrEqual(3)
    expect(step.choices.filter((c) => c.correct).length, `${id} ${step.id}`).toBe(1)
    expect(new Set(step.choices.map((c) => c.content)).size, `${id} ${step.id}`).toBe(step.choices.length)
    for (const c of step.choices) if (!c.correct) expect(CURVE_ERROR_RULES.some((r) => r.id === c.errorRuleId), `${id} ${c.errorRuleId}`).toBe(true)
    const correct = step.choices.find((c) => c.correct)!.content
    const wrongs = step.choices.filter((c) => !c.correct).map((c) => c.content)
    if (step.id === 'definition') {
      const expected = inDomain(f, -1) ? '\\mathbb{R}' : inDomain(f, 1) ? '\\left(0, \\infty\\right)' : '\\left(0, 1\\right) \\cup \\left(1, \\infty\\right)'
      expect(correct, id).toBe(`$D_f = ${expected}$`)
    } else if (step.id === 'nullstellen') {
      expect(zerosProblem(correct, ctx), `${id} ${correct}`).toBeNull()
      for (const w of wrongs) expect(zerosProblem(w, ctx), `${id} falsch: ${w}`).not.toBeNull()
    } else if (step.id === 'ableitung') {
      const read = (content: string) => parse(/^\$f'\(x\) = (.*)\$$/.exec(content)![1])
      const e = read(correct)
      for (const x of SAMPLES[fam]) if (inDomain(f, x)) expect(close(at(e, x), deriv(f, x), 1e-5), `${id} ${correct}`).toBe(true)
      for (const w of wrongs) {
        const ew = read(w)
        expect(SAMPLES[fam].some((x) => inDomain(f, x) && !close(at(ew, x), deriv(f, x), 1e-4)), `${id} ${w}`).toBe(true)
      }
    } else if (step.id === 'stellen') {
      expect(pointsProblem(correct, ctx), `${id} ${correct}`).toBeNull()
      for (const w of wrongs) expect(pointsProblem(w, ctx), `${id} falsch: ${w}`).not.toBeNull()
    } else if (step.id === 'monotonie') {
      // Stellen mit f' = 0 unabhängig aus dem Raster (Vorzeichenwechsel und doppelte Nullstellen von f')
      const crits = [...signChanges(xs, (x) => deriv(f, x), ctx.gap).map(([a, b]) => (a + b) / 2), ...flatZeros(xs, (x) => deriv(f, x))]
      const exact = t.fn.crit.map((cr) => xNum(cr.x))
      for (const x of crits) expect(exact.some((e) => near(e, x)), `${id} Stelle ${x}`).toBe(true)
      expect(monoProblem(correct, ctx, exact), `${id} ${correct}`).toBeNull()
      for (const w of wrongs) expect(monoProblem(w, ctx, exact), `${id} falsch: ${w}`).not.toBeNull()
    } else if (step.id === 'extrema') {
      expect(extremaProblem(correct, ctx), `${id} ${correct}`).toBeNull()
      for (const w of wrongs) expect(extremaProblem(w, ctx), `${id} falsch: ${w}`).not.toBeNull()
    } else throw new Error(`unbekannter Schritt ${step.id}`)
  }
  // Bild: Punkte liegen auf f, Kurven auch
  const g = t.resultGraph!
  for (const p of g.points) {
    if (p.label === 'N') expect(Math.abs(at(f, p.at[0])), `${id} Bild N`).toBeLessThan(1e-9)
    else expect(close(at(f, p.at[0]), p.at[1], 1e-9), `${id} Bild ${p.label}`).toBe(true)
  }
  for (const c of g.curves) for (const seg of c.segments) for (const [x, y] of seg.filter((_, i) => i % 17 === 0)) expect(close(at(f, x), y, 1e-9), `${id} Kurve bei ${x}`).toBe(true)
}

const setsAt = (level: Level) => discSetsAt(level)

describe.each(LEVELS)('Kurvendiskussion Stufe %i', (level) => {
  const cases = DISC_FAMILIES.flatMap((family) => setsAt(level).map((qs) => [`${family} ${qs.join('+')}`, family, qs] as const))

  it.each(cases)('%s: Antworten stimmen mit der angezeigten Funktion', (_name, family, qs) => {
    for (const t of tasksOf(level, family, qs)) {
      expect(t.family).toBe(family)
      expect(t.questions).toEqual(qs)
      checkTask(t)
    }
  })

  it.each(cases)('%s: Texte und Formeln lassen sich setzen', (_name, family, qs) => {
    for (const t of tasksOf(level, family, qs, 40)) {
      expect(latexProblem(t.functionLatex, { checkUgly: false }), t.functionLatex).toBeNull()
      for (const text of [t.instruction, t.note ?? '', t.ruleHint!.short, t.ruleHint!.detailed, t.resultGraph!.caption, ...t.steps.flatMap((s) => [s.title, s.question, s.hint, s.explanation.detailed, s.explanation.short, ...s.choices.map((c) => c.content)])]) {
        expect(text, t.functionLatex).not.toMatch(/undefined|NaN|\[object|null/)
        for (const seg of parseRichText(text).flat()) {
          if (seg.kind === 'math') expect(latexProblem(seg.latex, { checkUgly: false }), `${t.functionLatex}: ${text}`).toBeNull()
          // ein vergessenes $ machte Formeln zu Text und Text zu Formeln
          else expect(seg.text, `${t.functionLatex}: ${text}`).not.toMatch(/\\[a-zA-Z]|\^\{|_\{|[a-z]\}/)
        }
      }
      for (const line of [t.resultLatex!, ...t.steps.flatMap((s) => [s.established ?? []].flat())]) expect(latexProblem(line, { checkUgly: false }), line).toBeNull()
    }
  })

  it('Abwechslung: 100 Formen unter 200, keine über 3 %', () => {
    const forms = Array.from({ length: 200 }, (_, i) => buildDiscTask({ level, seed: blockSeed(DISC_NUMBER, i + 1) }).form)
    const stats = varietyStats(forms)
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})

describe('Kurvendiskussion: Bausteine, Ziehen, Fehler und Karten', () => {
  it('schreibt Zahlen mit e und Wurzel aus e', () => {
    expect(qeLatex([{ n: 0.5, c: rat(1) }])).toBe('\\sqrt{e}')
    expect(qeLatex([{ n: 1.5, c: rat(-2) }])).toBe('-2e\\sqrt{e}')
    expect(qeLatex([{ n: -1, c: rat(1, 2) }])).toBe('\\frac{1}{2e}')
    expect(qeLatex([{ n: -0.5, c: rat(-1) }])).toBe('-\\frac{1}{\\sqrt{e}}')
    expect(qeLatex([{ n: 2, c: rat(3, 4) }])).toBe('\\frac{3e^{2}}{4}')
  })

  it('jede Menge von Fragen ist mit e und ln in ihrer Stufe spielbar', () => {
    for (const level of LEVELS) {
      const disc = CURVE_PLAYABLE_COMBOS[level].filter((c) => c.startsWith('efunktion+') || c.startsWith('lnfunktion+')).filter((c) => !c.endsWith('+tangenten'))
      const expected = DISC_FAMILIES.flatMap((f) => setsAt(level).map((qs) => [f, ...qs].join('+')))
      expect([...disc].sort()).toEqual([...expected].sort())
    }
  })

  it('zieht nur Nummern mit angekreuzter Funktion und Fragen und baut dieselbe Nummer gleich', () => {
    for (const level of LEVELS)
      for (const sel of [['efunktion', 'monotonie'], ['lnfunktion', 'nullstellen'], ['lnfunktion', 'efunktion', 'luecken', 'nullstellen'], ['efunktion', 'nullstellen', 'monotonie']])
        for (let i = 0; i < 12; i++) {
          const seed = nextCurveSeed(level, new Set(sel))
          const block = seedBlock(seed)!
          expect(block.block, sel.join('+')).toBe(DISC_NUMBER)
          const plan = discPlan(level, block.s)
          expect(sel, `${level} ${plan.family}`).toContain(plan.family)
          for (const q of plan.questions) expect(sel, `${level} ${q}`).toContain(q)
          const ref = { level, seed }
          expect(curveForm(ref)).toBe(curveForm(ref))
          expect(planCurveTask(ref).steps.length).toBeGreaterThan(0)
        }
  })

  it('jeder Fehler der Kurvendiskussion kommt vor und steht auf genau einer Karte', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const family of DISC_FAMILIES) for (const qs of setsAt(level)) for (const t of tasksOf(level, family, qs, 60)) for (const s of t.steps) for (const c of s.choices) if (c.errorRuleId) seen.add(c.errorRuleId)
    for (const rule of CURVE_ERROR_RULES.filter((r) => r.id.startsWith('unt-disk-'))) {
      expect(seen.has(rule.id), rule.id).toBe(true)
      expect(CURVE_CARD_LIST.filter((c) => c.errors.includes(rule.id)).map((c) => c.id), rule.id).toEqual([rule.card])
    }
  })

  it('die Beispiele der Karten zeigen ihre Karte', () => {
    const ids = new Set(CURVE_CARD_LIST.map((c) => c.id))
    for (const level of LEVELS) for (const family of DISC_FAMILIES) for (const t of setsAt(level).flatMap((qs) => tasksOf(level, family, qs, 10))) for (const id of t.cards) expect(ids.has(id), id).toBe(true)
    for (const card of CURVE_CARD_LIST)
      for (const e of card.examples) {
        if (!('disk' in e)) continue
        const t = buildDiscTask({ level: e.disk.level, seed: blockSeed(DISC_NUMBER, e.disk.seed) }, e.disk.family, e.disk.questions)
        expect(t.cards, `${card.id} ${t.functionLatex}`).toContain(card.id)
      }
  })
})
