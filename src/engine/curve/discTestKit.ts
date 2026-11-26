import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { Expr } from '../expr/types.ts'
import { parseRichText } from '../explain/richText.ts'
import { parseLatex } from '../parse/latex.ts'
import { type Level, blockSeed } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { CURVE_ERROR_RULES } from './curveErrorRules.ts'
import { DISC_FAMILIES, type DiscFamily, xNum } from './discFns.ts'
import { DISC_NUMBER, type DiscQuestion, type DiscTask, buildDiscTask, discSetsAt } from './discTasks.ts'

// Prüfungen der Kurvendiskussion mit e und ln (M13 Schritt 8a-1), seit 8b-2a aufgeteilt: je Stufe eine Datei discTasks.l<n>.test.ts
// (laufen gleichzeitig; die eine Datei brauchte mit der Wertemenge über elf Minuten), Bausteine, Ziehen, Fehler und Karten in
// discTasks.test.ts. Die Gegenprobe rechnet nicht mit der Engine: Sie liest die angezeigte
// Funktion und die angezeigten Antworten mit dem Parser ein und prüft sie mit Kommazahlen (Ableitung als Differenzenquotient,
// Vorzeichenwechsel auf einem feinen Raster).

const PER = 80
// Die Wertemenge (8b-2a) kommt ab Stufe 3 zu zwölf Mengen dazu: dort ein Drittel der Aufgaben (dieselben Funktionen wie ohne sie, sonst
// dauerte die Datei doppelt so lang); allein die volle Zahl
const countOf = (qs: readonly DiscQuestion[], count: number) => (qs.length > 1 && qs.includes('wertemenge') ? Math.ceil(count / 3) : count)
export const tasksOf = (level: Level, family: DiscFamily, qs: readonly DiscQuestion[], count = PER): DiscTask[] =>
  Array.from({ length: countOf(qs, count) }, (_, i) => buildDiscTask({ level, seed: blockSeed(DISC_NUMBER, i + 1) }, family, qs))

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

// … zum Randverhalten (8a-2): Stellen weit draußen bzw. nah am Rand, f dort mit Kommazahlen. ±∞: richtiges Vorzeichen, groß und
// weiter wachsend; 0: klein und kleiner werdend (Betrag)
const EDGE_XS: Readonly<Record<string, readonly [number, number]>> = {
  '-\\infty': [-8, -16],
  '\\infty': [8, 16],
  '0^{+}': [1e-6, 1e-12],
  '1^{-}': [1 - 1e-6, 1 - 1e-9],
  '1^{+}': [1 + 1e-6, 1 + 1e-9],
}
const LN_FAR: readonly [number, number] = [1e6, 1e12]
function limProblem(f: Expr, to: string, value: string, family: DiscFamily): string | null {
  const [x1, x2] = to === '\\infty' && family === 'lnfunktion' ? LN_FAR : EDGE_XS[to]
  const [v1, v2] = [at(f, x1), at(f, x2)]
  if (Number.isNaN(v1) || Number.isNaN(v2)) return `f bei ${to} nicht definiert`
  const target = num(value)
  if (target === 0) return Math.abs(v2) < 1e-3 && Math.abs(v2) <= Math.abs(v1) ? null : `gegen 0 bei ${to}: ${v1}, ${v2}`
  if (!Number.isFinite(target)) return Math.sign(v2) === Math.sign(target) && Math.abs(v2) > 100 && Math.abs(v2) >= Math.abs(v1) ? null : `gegen ${value} bei ${to}: ${v1}, ${v2}`
  return close(v2, target, 1e-3) ? null : `gegen ${value} bei ${to}: ${v2}`
}
// Grenzwerte einer Antwort „$\lim_{x \to …} f(x) = …$ und …“; null, wenn alle stimmen
function limitsProblem(content: string, f: Expr, family: DiscFamily): string | null {
  const ms = [...content.matchAll(/\$\{\\lim_\{x \\to (.*?)\} f\(x\) = (.*?)\}\$/g)]
  if (ms.length !== 2) throw new Error(`unerwartet: ${content}`)
  for (const m of ms) {
    const p = limProblem(f, m[1], m[2], family)
    if (p) return p
  }
  return null
}

// ---------------------------------------------------------------- Krümmung und Wendepunkte (8b-1)

// zweite Ableitung als Differenzenquotient (fünf Stellen)
const deriv2 = (e: Expr, x: number) => {
  const h = 1e-3 * Math.max(1, Math.abs(x))
  return (-at(e, x + 2 * h) + 16 * at(e, x + h) - 30 * at(e, x) + 16 * at(e, x - h) - at(e, x - 2 * h)) / (12 * h * h)
}
// f'' an einer Stelle ungefähr 0 (gemessen an den Nachbarwerten)
const ddZero = (dd: Expr, x: number) => {
  const h = 0.01 * Math.max(1, Math.abs(x))
  return Math.abs(at(dd, x)) <= 1e-9 * Math.max(1, Math.abs(at(dd, x - h)), Math.abs(at(dd, x + h)))
}
const ddChanges = (c: Ctx, dd: Expr) => signChanges(c.xs, (x) => at(dd, x), c.gap)

// … zu den Stellen mit f''(x) = 0: in D_f, f'' = 0, jeder Vorzeichenwechsel von f'' getroffen, keine doppelt
function ddPointsProblem(content: string, c: Ctx, dd: Expr): string | null {
  const ps = pointsOf(content)
  if (new Set(ps).size !== ps.length) return 'doppelt genannt'
  for (const x of ps) {
    if (!inDomain(c.f, x)) return `${x} nicht in D`
    if (!ddZero(dd, x)) return `f''(${x}) nicht 0`
  }
  for (const [a, b] of ddChanges(c, dd)) if (!ps.some((x) => x >= a - 1e-6 && x <= b + 1e-6)) return `f'' wechselt bei ${b}`
  for (const x of flatZeros(c.xs, (x) => at(dd, x))) if (!ps.some((p) => near(p, x))) return `f'' = 0 bei ${x} fehlt`
  return null
}

// … zur Krümmung: Vorzeichen von f'' je Intervall, Klammern (geschlossen genau an Wendestellen), nur in D_f, ganz D_f, keine
// Überlappung verschiedener Krümmungen
function curvProblem(content: string, c: Ctx, dd: Expr, infl: readonly number[]): string | null {
  const ivs: { dir: number; lo: number; hi: number; loC: boolean; hiC: boolean }[] = []
  for (const part of content.split(/, (?=links|rechts)/)) {
    const m = /^(links|rechts)gekrümmt auf (.*)$/.exec(part)
    if (!m) throw new Error(`unerwartet: ${content}`)
    const dir = m[1] === 'links' ? 1 : -1
    for (const iv of m[2].split(' und auf ')) {
      if (iv === '$\\mathbb{R}$') ivs.push({ dir, lo: -Infinity, hi: Infinity, loC: false, hiC: false })
      else {
        const b = /^\$\\left([[(])(.*), (.*)\\right([\])])\$$/.exec(iv)
        if (!b) throw new Error(`Intervall: ${iv}`)
        ivs.push({ dir, lo: num(b[2]), hi: num(b[3]), loC: b[1] === '[', hiC: b[4] === ']' })
      }
    }
  }
  const isInfl = (x: number) => Number.isFinite(x) && infl.some((p) => Math.abs(p - x) < 1e-9)
  for (const iv of ivs) {
    if (c.domain !== 'R' && iv.lo < 0) return 'außerhalb von D'
    if (c.gap && iv.lo < 1 && iv.hi > 1) return 'über die Lücke'
    if (iv.loC !== isInfl(iv.lo) || iv.hiC !== isInfl(iv.hi)) return `Klammern bei (${iv.lo}, ${iv.hi})`
    for (const x of c.xs.filter((x) => x > iv.lo && x < iv.hi)) {
      const v = at(dd, x)
      if (Math.abs(v) > 1e-10 && Math.sign(v) !== iv.dir) return `Krümmung bei ${x} auf (${iv.lo}, ${iv.hi})`
    }
  }
  for (const x of c.xs) if (!ivs.some((iv) => x >= iv.lo && x <= iv.hi)) return `${x} ohne Intervall`
  for (const a of ivs) for (const b of ivs) if (a !== b && a.dir !== b.dir && !(a.hi <= b.lo + 1e-9 || b.hi <= a.lo + 1e-9)) return 'Überlappung'
  return null
}

// … zu den Wendepunkten: Höhe aus f, Vorzeichenwechsel von f'' an der Stelle, so viele wie Vorzeichenwechsel von f''
function inflProblem(content: string, c: Ctx, dd: Expr): string | null {
  const pts = [...content.matchAll(/W(?:_\{\d\})?\\left\((.*?) \\mid (.*?)\\right\)\$/g)].map((m) => ({ x: num(m[1]), y: num(m[2]) }))
  if (!content.startsWith('keine') && pts.length === 0) throw new Error(`unerwartet: ${content}`)
  if (pts.length !== ddChanges(c, dd).length) return 'Zahl der Wendepunkte'
  for (const p of pts) {
    if (!inDomain(c.f, p.x) || !close(at(c.f, p.x), p.y, 1e-9)) return `Höhe bei ${p.x}`
    const h = 1e-3 * Math.max(1, Math.abs(p.x))
    if (Math.sign(at(dd, p.x - h)) === Math.sign(at(dd, p.x + h))) return `kein Wechsel bei ${p.x}`
  }
  return null
}

function curvChecks(t: DiscTask, f: Expr, c: Ctx, id: string) {
  const cv = t.fn.curv
  expect(cv, id).not.toBeNull()
  const dd = parse(cv!.ddLatex)
  for (const x of SAMPLES[t.family]) if (inDomain(f, x)) expect(close(at(dd, x), deriv2(f, x), 1e-5), `${id} f''(${x}) = ${cv!.ddLatex}`).toBe(true)
  // Wendestellen der Engine gegen die Vorzeichenwechsel von f'' im Raster
  const exact = cv!.infl.map((p) => p.x.num)
  const changes = ddChanges(c, dd).map(([a, b]) => (a + b) / 2)
  expect(changes.length, `${id} Zahl der Wendestellen`).toBe(exact.length)
  for (const x of changes) expect(exact.some((e) => near(e, x)), `${id} Wendestelle ${x}`).toBe(true)
  // Bild: blau, wo f'' > 0, orange, wo f'' < 0 (geprüft in der Mitte jedes Stücks)
  for (const curve of t.resultGraph!.curves)
    for (const seg of curve.segments) {
      const [x] = seg[Math.floor(seg.length / 2)]
      const v = at(dd, x)
      if (seg.length > 4 && Math.abs(v) > 1e-6 && !exact.some((e) => Math.abs(e - x) < 0.05)) expect(curve.color, `${id} Farbe bei ${x}`).toBe(v > 0 ? 'a' : 'b')
    }
  return { dd, exact }
}

// Bild mit Randverhalten, aus der angezeigten Funktion nachgerechnet: waagrechte Asymptote violett gestrichelt genau auf den Seiten,
// auf denen f gegen 0 geht, senkrechte bei x = 0 bzw. x = 1, Kringel bei (0 | 0), Herauszoomen zeigt die langsame Annäherung
function edgePictureCheck(t: DiscTask, f: Expr, id: string) {
  const g = t.resultGraph!
  const ln = t.family === 'lnfunktion'
  const tiny = (x: number) => Math.abs(at(f, x)) < 1e-3
  const [minusFlat, plusFlat] = ln ? [false, tiny(1e12)] : [tiny(-16), tiny(16)]
  const asym = g.lines.filter((l) => l.color === 'r' && l.dashed)
  const horizontal = asym.filter((l) => l.from[1] === 0 && l.to[1] === 0)
  const base = g.views[0]
  expect(horizontal.some((l) => Math.max(l.from[0], l.to[0]) >= base.x1 - 1e-9), `${id} Asymptote rechts`).toBe(plusFlat)
  expect(horizontal.some((l) => Math.min(l.from[0], l.to[0]) <= base.x0 + 1e-9), `${id} Asymptote links`).toBe(minusFlat)
  const vertical = (x: number) => asym.some((l) => l.from[0] === x && l.to[0] === x && l.from[1] !== l.to[1])
  expect(vertical(0), `${id} Asymptote x = 0`).toBe(ln && Math.abs(at(f, 1e-12)) > 100)
  expect(vertical(1), `${id} Asymptote x = 1`).toBe(!Number.isFinite(at(f, 1)))
  expect(g.points.some((p) => p.hollow && !p.bar && p.at[0] === 0 && p.at[1] === 0), `${id} Kringel`).toBe(ln && Math.abs(at(f, 1e-20)) < 1e-6)
  expect(g.views.length, `${id} Herauszoomen`).toBe(ln && (plusFlat || !Number.isFinite(at(f, 1))) ? 2 : 1)
  if (g.views.length === 2) {
    const [near, far] = [at(f, base.x1), at(f, g.views[1].x1)]
    expect(g.views[1].x1, id).toBeGreaterThan(base.x1)
    if (plusFlat) expect(Math.abs(far), `${id} draußen näher an 0`).toBeLessThan(0.5 * Math.abs(near))
    else expect(Math.abs(far), `${id} draußen größer`).toBeGreaterThan(2 * Math.abs(near))
    expect(g.zoomedCaption, id).toBeTruthy()
  }
}

// ---------------------------------------------------------------- Wertemenge und globale Extrema (8b-2a)

// Werte der angezeigten Funktion, ohne die Engine: örtliche Extrema auf dem Raster (mit Dreiteilung verfeinert) und je Stück von D_f
// der kleinste und größte Wert (Raster, Extrema und Stellen nah an den Rändern; wächst f dort weiter über 100, gilt der Rand als ±∞)
type NExt = { readonly x: number; readonly y: number; readonly kind: 1 | -1 }
type NPiece = { readonly a: number; readonly b: number; readonly lo: number; readonly hi: number }
type NRange = { readonly exts: readonly NExt[]; readonly pieces: readonly NPiece[]; readonly limits: readonly number[]; readonly values: readonly number[] }
const PROBES: Readonly<Record<string, readonly [number, number]>> = { '-inf': [-16, -30], 'inf-e': [16, 30], 'inf-ln': [1e9, 1e12], '0+': [1e-9, 1e-12], '1-': [1 - 1e-6, 1 - 1e-9], '1+': [1 + 1e-6, 1 + 1e-9] }
function numericRange(f: Expr, c: Ctx, family: DiscFamily): NRange {
  const v = (x: number) => at(f, x)
  const exts: NExt[] = []
  const xs = c.xs
  for (let i = 1; i + 1 < xs.length; i++) {
    if (c.gap && xs[i - 1] < 1 !== xs[i + 1] < 1) continue
    const [a, b, d] = [v(xs[i - 1]), v(xs[i]), v(xs[i + 1])]
    for (const kind of [1, -1] as const) {
      if (!(kind * (b - a) > 0 && kind * (b - d) >= 0)) continue
      let [lo, hi] = [xs[i - 1], xs[i + 1]]
      for (let k = 0; k < 120; k++) {
        const [m1, m2] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3]
        if (kind * (v(m1) - v(m2)) > 0) hi = m2
        else lo = m1
      }
      const x = (lo + hi) / 2
      if (!exts.some((e) => Math.abs(e.x - x) < 1e-6 * Math.max(1, x))) exts.push({ x, y: v(x), kind })
    }
  }
  const bounds: readonly (readonly [number, number, string, string])[] =
    family === 'efunktion' ? [[-Infinity, Infinity, '-inf', 'inf-e']] : c.gap ? [[0, 1, '0+', '1-'], [1, Infinity, '1+', 'inf-ln']] : [[0, Infinity, '0+', 'inf-ln']]
  const limits: number[] = []
  const all: number[] = []
  const pieces = bounds.map(([a, b, pa, pb]) => {
    const values = [...xs.filter((x) => x > a && x < b).map(v), ...exts.filter((e) => e.x > a && e.x < b).map((e) => e.y)]
    let [lo, hi] = [Math.min(...values), Math.max(...values)]
    for (const probe of [pa, pb]) {
      const [v1, v2] = PROBES[probe].map(v)
      // weit draußen zu groß für Kommazahlen (NaN): dann zählt die Stelle davor
      const grows = Number.isFinite(v2) ? Math.abs(v2) > 100 && Math.abs(v2) >= Math.abs(v1) : Math.abs(v1) > 100
      if (grows) {
        if ((Number.isFinite(v2) ? v2 : v1) > 0) hi = Infinity
        else lo = -Infinity
      } else {
        limits.push(v2)
        values.push(v1, v2)
        lo = Math.min(lo, v1, v2)
        hi = Math.max(hi, v1, v2)
      }
    }
    all.push(...values)
    return { a, b, lo, hi }
  })
  return { exts, pieces, limits, values: all }
}

type PIv = { readonly lo: number; readonly hi: number; readonly loC: boolean; readonly hiC: boolean }
function parseRange(content: string): PIv[] {
  const m = /^\$W_f = (.*)\$$/.exec(content)
  if (!m) throw new Error(`unerwartet: ${content}`)
  if (m[1] === '\\mathbb{R}') return [{ lo: -Infinity, hi: Infinity, loC: false, hiC: false }]
  return m[1].split(' \\cup ').map((iv) => {
    const b = /^\\left([[(])(.*), (.*)\\right([\])])$/.exec(iv)
    if (!b) throw new Error(`Intervall: ${iv}`)
    return { lo: num(b[2]), hi: num(b[3]), loC: b[1] === '[', hiC: b[4] === ']' }
  })
}

// Was an einer Wertemenge falsch ist: eckige Klammer nur an einem Wert eines Hoch- oder Tiefpunkts, runde an einem Grenzwert (der nicht
// angenommen wird), ±∞ nur, wo f über alle Grenzen geht, und zwischen allen Grenzen: Zahlen gehören genau dann dazu, wenn f sie annimmt
function rangeProblem(content: string, r: NRange): string | null {
  const ivs = parseRange(content)
  const extremum = (b: number) => r.exts.some((e) => close(e.y, b, 1e-7))
  for (const iv of ivs)
    for (const [b, closed, top] of [[iv.lo, iv.loC, false], [iv.hi, iv.hiC, true]] as const) {
      if (!Number.isFinite(b)) {
        if (!r.pieces.some((p) => (top ? p.hi === Infinity : p.lo === -Infinity))) return `${b} wird nicht erreicht`
      } else if (closed && !extremum(b)) return `${b} wird nicht angenommen`
      else if (!closed && (extremum(b) || !r.limits.some((l) => Math.abs(l - b) < 1e-3))) return `${b} ist kein Grenzwert`
    }
  const marks = [...new Set([...ivs.flatMap((iv) => [iv.lo, iv.hi]), ...r.pieces.flatMap((p) => [p.lo, p.hi])].filter(Number.isFinite))].sort((a, b) => a - b)
  const tests = marks.length === 0 ? [0] : [marks[0] - 1, ...marks.slice(1).map((m, i) => (m + marks[i]) / 2), marks[marks.length - 1] + 1]
  for (const t of tests) {
    if (marks.some((m) => Math.abs(m - t) < 1e-6 * Math.max(1, Math.abs(m)))) continue
    const claimed = ivs.some((iv) => iv.lo < t && t < iv.hi)
    const truth = r.pieces.some((p) => p.lo < t && t < p.hi)
    if (claimed !== truth) return `${t} ${truth ? 'fehlt' : 'gehört nicht dazu'}`
  }
  return null
}

// … an globalen Extrema: ein globales Maximum gibt es genau dann, wenn ein Hochpunkt den größten Wert aller Stücke annimmt (Grenzwerte
// an den Rändern liegen nicht darüber); genannt mit Stelle und Höhe
function globalProblem(content: string, r: NRange, f: Expr): string | null {
  const claims = content === 'keine globalen Extrema' ? { max: null, min: null } : (() => {
    const m = /^(kein globales Maximum|globales Maximum \$(.*?)\$), (kein globales Minimum|globales Minimum \$(.*?)\$)$/.exec(content)
    if (!m) throw new Error(`unerwartet: ${content}`)
    return { max: m[2] ?? null, min: m[4] ?? null }
  })()
  for (const top of [true, false]) {
    const claim = top ? claims.max : claims.min
    const best = top ? Math.max(...r.pieces.map((p) => p.hi)) : Math.min(...r.pieces.map((p) => p.lo))
    const ext = r.exts.find((e) => e.kind === (top ? 1 : -1) && Number.isFinite(best) && close(e.y, best, 1e-9))
    if (claim === null) {
      if (ext) return `globales ${top ? 'Maximum' : 'Minimum'} bei ${ext.x} fehlt`
      continue
    }
    if (!ext) return `kein globales ${top ? 'Maximum' : 'Minimum'}`
    const m = /^f\\left\((.*)\\right\) = (.*)$/.exec(claim)
    if (!m) return `${claim} ohne Stelle`
    const [x, y] = [num(m[1]), num(m[2])]
    if (Math.abs(x - ext.x) > 1e-4 * Math.max(1, Math.abs(x)) || !close(at(f, x), y, 1e-9) || !close(y, ext.y, 1e-7)) return `${claim} stimmt nicht`
  }
  return null
}

// Bild: W_f als Balken an der y-Achse (bei ln knapp links daneben) über den sichtbaren Teil jedes Intervalls, an jeder sichtbaren
// endlichen Grenze ein Punkt (leer genau dann, wenn die Klammer rund ist), sonst kein leerer Punkt auf dem Balken (der Kringel bei (0 | 0)
// lag dort, obwohl 0 zu W_f gehörte), die Höhe jedes globalen Extremums gestrichelt bis zum Balken
function rangePictureCheck(t: DiscTask, id: string) {
  const g = t.resultGraph!
  const ivs = parseRange(t.steps.find((s) => s.id === 'wertemenge')!.choices.find((c) => c.correct)!.content)
  const [Y0, Y1] = [Math.min(...g.views.map((v) => v.y0)), Math.max(...g.views.map((v) => v.y1))]
  const bars = g.lines.filter((l) => l.bar)
  const bx = bars[0]?.from[0] ?? 0
  const view = g.views[0]
  expect(bx >= view.x0 && bx <= 0 && (t.fn.domain === 'R' ? bx === 0 : bx < 0), `${id} Balken an der y-Achse`).toBe(true)
  for (const l of bars) expect(l.from[0] === bx && l.to[0] === bx, `${id} Balken senkrecht`).toBe(true)
  const inside = (y: number) => ivs.some((iv) => iv.lo + 1e-9 < y && y < iv.hi - 1e-9)
  for (const p of g.points) if (p.hollow && Math.abs(p.at[0] - bx) < 1e-9) expect(inside(p.at[1]), `${id} leerer Punkt auf dem Balken bei ${p.at[1]}`).toBe(false)
  for (const iv of ivs) {
    const [a, b] = [Math.max(iv.lo, Y0), Math.min(iv.hi, Y1)]
    if (b > a) expect(bars.some((l) => close(Math.min(l.from[1], l.to[1]), a, 1e-9) && close(Math.max(l.from[1], l.to[1]), b, 1e-9)), `${id} Balken ${a} bis ${b}`).toBe(true)
    for (const [bd, closed] of [[iv.lo, iv.loC], [iv.hi, iv.hiC]] as const)
      if (Number.isFinite(bd) && bd >= Y0 && bd <= Y1) expect(g.points.some((p) => p.at[0] === bx && close(p.at[1], bd, 1e-9) && !!p.hollow === !closed), `${id} Punkt bei ${bd}`).toBe(true)
  }
  expect(bars.length, `${id} Balken`).toBeLessThanOrEqual(ivs.length)
  const global = t.steps.find((s) => s.id === 'global')!.choices.find((c) => c.correct)!.content
  const heights = [...global.matchAll(/= (.*?)\$/g)].map((m) => num(m[1]))
  const dashed = g.lines.filter((l) => l.color === 'muted' && l.dashed && l.to[0] === bx)
  expect(dashed.length, `${id} gestrichelte Höhen`).toBe(heights.length)
  for (const h of heights) expect(dashed.some((l) => close(l.to[1], h, 1e-9) && close(l.from[1], h, 1e-9)), `${id} Höhe ${h}`).toBe(true)
}

export function checkTask(t: DiscTask) {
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
  const cc = t.questions.includes('kruemmung') ? curvChecks(t, f, ctx, id) : null
  let nr: NRange | undefined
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
    } else if (step.id === 'rand' || step.id === 'luecke') {
      // Grenzwerte an der angezeigten Funktion; jede falsche Antwort hat an mindestens einem Rand einen anderen
      expect(limitsProblem(correct, f, fam), `${id} ${correct}`).toBeNull()
      for (const w of wrongs) expect(limitsProblem(w, f, fam), `${id} falsch: ${w}`).not.toBeNull()
      if (step.id === 'rand') expect(correct, id).toContain(fam === 'efunktion' ? 'x \\to -\\infty' : 'x \\to 0^{+}')
    } else if (step.id === 'begruendung') {
      // der Grenzwert der Frage stimmt; die Antworten sind Begründungen, falsche aus typischen Fehlern
      const m = /^Warum ist \$\\lim_\{x \\to (.*?)\} f\(x\) = (.*?)\$\?$/.exec(step.question)
      expect(m, `${id} ${step.question}`).not.toBeNull()
      expect(limProblem(f, m![1], m![2], fam), `${id} ${step.question}`).toBeNull()
      expect(correct, id).toMatch(/^Typ \$/)
      expect(wrongs.length, id).toBeGreaterThanOrEqual(2)
    } else if (step.id === 'ableitung2') {
      // Ansatz beim Ableiten von f' gegen die zweite Ableitung von f; jeder falsche weicht ab
      const read = (content: string) => parse(/^\$f''\(x\) = (.*)\$$/.exec(content)![1])
      const e = read(correct)
      for (const x of SAMPLES[fam]) if (inDomain(f, x)) expect(close(at(e, x), deriv2(f, x), 1e-5), `${id} ${correct}`).toBe(true)
      for (const w of wrongs) {
        const ew = read(w)
        expect(SAMPLES[fam].some((x) => inDomain(f, x) && !close(at(ew, x), deriv2(f, x), 1e-4)), `${id} ${w}`).toBe(true)
      }
    } else if (step.id === 'wendestellen') {
      expect(ddPointsProblem(correct, ctx, cc!.dd), `${id} ${correct}`).toBeNull()
      for (const w of wrongs) expect(ddPointsProblem(w, ctx, cc!.dd), `${id} falsch: ${w}`).not.toBeNull()
    } else if (step.id === 'kruemmung') {
      expect(curvProblem(correct, ctx, cc!.dd, cc!.exact), `${id} ${correct}`).toBeNull()
      for (const w of wrongs) expect(curvProblem(w, ctx, cc!.dd, cc!.exact), `${id} falsch: ${w}`).not.toBeNull()
    } else if (step.id === 'wendepunkte') {
      expect(inflProblem(correct, ctx, cc!.dd), `${id} ${correct}`).toBeNull()
      for (const w of wrongs) expect(inflProblem(w, ctx, cc!.dd), `${id} falsch: ${w}`).not.toBeNull()
    } else if (step.id === 'global') {
      const r = (nr ??= numericRange(f, ctx, fam))
      expect(globalProblem(correct, r, f), `${id} ${correct}`).toBeNull()
      for (const w of wrongs) expect(globalProblem(w, r, f), `${id} falsch: ${w}`).not.toBeNull()
      // „Grenzwert als Wert“ nur, wenn der genannte Grenzwert wirklich das Supremum bzw. Infimum ist (sonst ist der Fehler ein übersehener Rand)
      for (const c of step.choices.filter((k) => k.errorRuleId === 'unt-disk-range-limit')) {
        const m = /globales (Maximum|Minimum) \$([^$]*)\$/.exec(c.content.replace(/globales (Maximum|Minimum) \$f\\left[^$]*\$/g, ''))
        expect(m, `${id} ${c.content}`).not.toBeNull()
        const best = m![1] === 'Maximum' ? Math.max(...r.pieces.map((p) => p.hi)) : Math.min(...r.pieces.map((p) => p.lo))
        expect(Number.isFinite(best) && Math.abs(best - num(m![2])) < 1e-3, `${id} ${c.content}`).toBe(true)
      }
    } else if (step.id === 'wertemenge') {
      const r = (nr ??= numericRange(f, ctx, fam))
      expect(rangeProblem(correct, r), `${id} ${correct}`).toBeNull()
      for (const w of wrongs) expect(rangeProblem(w, r), `${id} falsch: ${w}`).not.toBeNull()
    } else throw new Error(`unbekannter Schritt ${step.id}`)
  }
  // Krümmung: f'' ab Stufe 2, Wendepunkte nur, wenn es welche gibt
  if (cc) {
    const ids = t.steps.map((s) => s.id)
    expect(ids.includes('ableitung2'), id).toBe(t.ref.level >= 2)
    expect(ids.includes('wendepunkte'), id).toBe(cc.exact.length > 0)
    expect(t.resultGraph!.points.filter((p) => p.label === 'W').length + t.resultGraph!.points.filter((p) => p.label === 'S').length, `${id} W im Bild`).toBeGreaterThanOrEqual(cc.exact.filter((x) => Math.abs(at(f, x)) < 1e3).length > 0 ? 1 : 0)
  }
  // Randverhalten: rand immer, Begründung ab Stufe 2 bei unbestimmter Form, Lücke nur bei x/ln x; mit der Wertemenge (8b-2a) ohne die
  // Frage nach dem Randverhalten die Grenzwerte ab Stufe 2 als eigener Schritt ohne Begründung
  const ids = t.steps.map((s) => s.id)
  const range = t.questions.includes('wertemenge')
  expect(ids.includes('rand'), id).toBe(t.questions.includes('asymptoten') || (range && t.ref.level >= 2))
  if (ids.includes('rand')) expect(ids.includes('luecke'), id).toBe(t.fn.domain === 'pos1')
  expect(ids.includes('begruendung'), id).toBe(t.questions.includes('asymptoten') && t.ref.level >= 2 && t.fn.edges.reason !== undefined)
  // Wertemenge: globale Extrema, dann die Wertemenge, zum Schluss
  if (range) {
    expect(ids.slice(-2), id).toEqual(['global', 'wertemenge'])
    if (!t.questions.includes('monotonie')) expect(t.instruction, id).toMatch(/^Es ist bekannt: \$f\$ hat den (Hoch|Tief)punkt/)
    if (t.ref.level === 1 && !t.questions.includes('asymptoten')) expect(t.instruction, id).toContain('es gilt ${\\lim_')
  } else expect(ids.includes('global') || ids.includes('wertemenge'), id).toBe(false)
  // Bild: Punkte liegen auf f, Kurven auch; ein Kringel liegt dort, wohin f am Rand läuft
  const g = t.resultGraph!
  for (const p of g.points) {
    if (p.bar) continue
    if (p.hollow) expect(Math.abs(at(f, p.at[0] + 1e-20) - p.at[1]), `${id} Bild Kringel`).toBeLessThan(1e-6)
    else if (p.label === 'N') expect(Math.abs(at(f, p.at[0])), `${id} Bild N`).toBeLessThan(1e-9)
    else expect(close(at(f, p.at[0]), p.at[1], 1e-9), `${id} Bild ${p.label}`).toBe(true)
  }
  if (range) rangePictureCheck(t, id)
  else expect(g.lines.some((l) => l.bar), id).toBe(false)
  if (t.questions.includes('asymptoten') || range) edgePictureCheck(t, f, id)
  else {
    expect(g.points.some((p) => p.hollow), id).toBe(false)
    expect(g.views.length, id).toBe(1)
  }
  for (const c of g.curves) for (const seg of c.segments) for (const [x, y] of seg.filter((_, i) => i % 17 === 0)) expect(close(at(f, x), y, 1e-9), `${id} Kurve bei ${x}`).toBe(true)
}

export const setsAt = (level: Level) => discSetsAt(level)

// Gegenprobe, Formeln und Abwechslung einer Stufe
export function discLevelSuite(level: Level) {
  describe(`Kurvendiskussion Stufe ${level}`, () => {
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
}
