import { describe, expect, it } from 'vitest'
import { ERRORS_BY_COURSE } from '../errorCatalog.ts'
import { evaluate } from '../expr/evaluate.ts'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import type { GuidedStep } from '../guided/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { createRng } from '../random/rng.ts'
import { blockSeed, formatTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { DREI_SHARE, type DreiLetterTask, buildDreiLetterTask, isDreiRef } from './dreiLetters.ts'
import { MEHRTEILIG_BLOCK } from './gelenkTasks.ts'
import { LEITER_SHARE, isLeiterRef } from './leiterLetters.ts'
import { type LetterEnv, type Poly, LETTER_TEX, pAdd, pScale, pShift, pTex, pValue } from './letters.ts'
import { buildMechTask, prepareLagerFree } from './mechEngine.ts'
import type { Pt } from './planar.ts'

// Baustein „Mehrteilig mit Gelenk“ in Stufe 5, drei Teile mit schrägem Loslager (M11 Schritt 3c-2b). Gegenprobe: Gleichgewicht
// jedes der drei Teile mit Zahlen für die Buchstaben und eigener Rechnung (Lagertabelle, Gelenkkräfte in G und H gegengleich,
// Streckenlast numerisch integriert), angezeigte Gleichungen mit dem Einlesen der Mathe-Engine zurückgelesen und gelöst,
// Reihenfolge (eingehängter Teil zuerst), Texte, freier Modus, Bilder, Fehler, Karten, Anteil und Abwechslung.

const ref = (s: number) => ({ level: 5 as const, seed: blockSeed(MEHRTEILIG_BLOCK, s) })
// die ersten 200 Nummern mit drei Teilen, gebaut wie in der App
const SEEDS: number[] = []
for (let s = 1; SEEDS.length < 200; s++) if (isDreiRef(ref(s))) SEEDS.push(s)
const SAMPLE: DreiLetterTask[] = SEEDS.map((s) => buildMechTask(ref(s)) as DreiLetterTask)
const ENVS: LetterEnv[] = Array.from({ length: 3 }, (_, i) => {
  const r = createRng(`tm5-drei-test:${i}`)
  return { F: 0.5 + 3 * r.next(), G: 0.5 + 3 * r.next(), q: 0.5 + 3 * r.next(), M: 0.5 + 3 * r.next(), L: 0.6 + 2 * r.next() }
})
const tag = (t: DreiLetterTask) => formatTaskNumber(t.ref)
const vars = (env: LetterEnv): Record<string, number> => ({ F: env.F, G: env.G, q_0: env.q, M_0: env.M, a: env.L })
const correctOf = (st: GuidedStep) => st.choices.find((c) => c.correct)!
const value = (t: DreiLetterTask, name: string, env: LetterEnv) => pValue(t.values.get(name)!, env)
const stepOf = (t: DreiLetterTask, id: string) => t.steps.find((s) => s.id === id)!
const num = (r: { readonly n: bigint; readonly d: bigint }) => Number(r.n) / Number(r.d)
const close = (a: number, b: number, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))
const outerOf = (t: DreiLetterTask) => (t.geo.hung === 2 ? 0 : 2)
const word = (part: number) => ['linken', 'mittleren', 'rechten'][part]
const tagWord = (part: number) => ['links', 'Mitte', 'rechts'][part]
// Schritte des ersten Teils der Rechnung (eingehängter Teil, nach dem Abzählen) und des zweiten (Rest)
const stage1 = (t: DreiLetterTask) => t.steps.slice(1, t.steps.findIndex((s) => s.id === 'weiter'))
const stage2 = (t: DreiLetterTask) => t.steps.slice(t.steps.findIndex((s) => s.id === 'weiter'))

// ---------------------------------------------------------------- eigene Gegenprobe

type Force = { readonly name: string; readonly at: Pt; readonly d: Pt | null; readonly part: number }

// alle Unbekannten je Teil aus der Lagertabelle: Festlager zwei Kräfte, Einspannung dazu ein Moment, Loslager eine Kraft
// senkrecht zur Gleitfläche; Kräfte in G am Teil positiveG in Achsrichtung, am anderen Nachbarn gegengleich; Kräfte in H am
// mittleren Teil in Achsrichtung, am eingehängten gegengleich (d: null = Moment)
function forcesOf(t: DreiLetterTask): Force[] {
  const g = t.geo
  const out: Force[] = []
  for (const { s, part } of g.sups) {
    if (s.kind === 'fest' || s.kind === 'einspannung') {
      out.push({ name: `F_{${s.name}x}`, at: s.at, d: { x: 1, y: 0 }, part }, { name: `F_{${s.name}y}`, at: s.at, d: { x: 0, y: 1 }, part })
      if (s.kind === 'einspannung') out.push({ name: `M_${s.name}`, at: s.at, d: null, part })
    } else if (s.kind === 'los') out.push({ name: `F_${s.name}`, at: s.at, d: { x: num(s.dir.ux), y: num(s.dir.uy) }, part })
    else throw new Error('bei drei Teilen nur Fest- und Loslager und Einspannung')
  }
  for (const part of [1, outerOf(t)]) {
    const k = t.positiveG === part ? 1 : -1
    out.push({ name: 'F_{Gx}', at: g.g, d: { x: k, y: 0 }, part }, { name: 'F_{Gy}', at: g.g, d: { x: 0, y: k }, part })
  }
  for (const part of [1, g.hung]) {
    const k = part === 1 ? 1 : -1
    out.push({ name: 'F_{Hx}', at: g.h, d: { x: k, y: 0 }, part }, { name: 'F_{Hy}', at: g.h, d: { x: 0, y: k }, part })
  }
  return out
}

// Rest von ΣF_x, ΣF_y und ΣM um p (in Rasterschritten) am Teil k, Längen in a
function balance(t: DreiLetterTask, k: number, env: LetterEnv, p: Pt) {
  let fx = 0
  let fy = 0
  let m = 0
  const point = (at: Pt, px: number, py: number) => {
    fx += px
    fy += py
    m += (at.x - p.x) * env.L * py - (at.y - p.y) * env.L * px
  }
  for (const u of forcesOf(t)) {
    if (u.part !== k) continue
    const v = value(t, u.name, env)
    if (u.d === null) m += v
    else point(u.at, v * u.d.x, v * u.d.y)
  }
  for (const { l, part } of t.loads) {
    if (part !== k) continue
    if (l.kind === 'moment') m += (l.ccw ? 1 : -1) * pValue(l.mag, env)
    else if (l.kind === 'force') point(l.at, pValue(l.mag, env) * num(l.dir.ux), pValue(l.mag, env) * num(l.dir.uy))
    else if (l.kind === 'line') {
      const steps = 2000
      const dx = (l.x2 - l.x1) / steps
      for (let s = 0; s < steps; s++) {
        const x = l.x1 + (s + 0.5) * dx
        const r = (x - l.x1) / (l.x2 - l.x1)
        const q = num(l.k) * env.q * (l.shape === 'rect' ? 1 : l.shape === 'rise' ? r : 1 - r)
        point({ x, y: l.y }, 0, -q * dx * env.L)
      }
    } else throw new Error('Seil über eine Rolle kommt hier nicht vor')
  }
  return { fx, fy, m }
}

// ---------------------------------------------------------------- Formeln lesen

const plain = (tex: string) =>
  tex
    .replace(/^\$/, '')
    .replace(/\$$/, '')
    .replace(/^\\text\{[^}]*\}\\? ?/, '')
    .replace(/\\left\(/g, '(')
    .replace(/\\right\)/g, ')')
    .replace(/\{-\}/g, '-')

const parse = (t: DreiLetterTask, tex: string) => {
  const parsed = parseLatex(tex)
  if (!parsed.ok) throw new Error(`${tag(t)}: ${tex} nicht lesbar: ${parsed.message}`)
  return parsed.expr
}

// linke Seite von „… = 0“ als lineare Funktion der Unbekannten names: Beiwerte und Rest an der Stelle env; schon bekannte
// Größen stehen beim Namen da und bekommen ihren Wert aus der Engine
function linear(t: DreiLetterTask, content: string, names: readonly string[], env: LetterEnv) {
  let lhs = plain(content).replace(/ = 0$/, '')
  const sym = ['u', 'v']
  names.forEach((n, i) => (lhs = lhs.split(n).join(sym[i])))
  const others = [...t.values.keys()].filter((n) => !names.includes(n)).sort((a, b) => b.length - a.length)
  const known: Record<string, number> = {}
  others.forEach((n, i) => {
    if (!lhs.includes(n)) return
    lhs = lhs.split(n).join(`k_{${i}}`)
    known[`k_${i}`] = value(t, n, env)
  })
  const expr = parse(t, lhs)
  const at = (u: number, v: number) => evaluate(expr, { ...vars(env), ...known, u, v })
  const c = at(0, 0)
  return { a: at(1, 0) - c, b: at(0, 1) - c, c }
}

function solveFor(t: DreiLetterTask, content: string, name: string, env: LetterEnv): number | null {
  const { a, c } = linear(t, content, [name], env)
  return Math.abs(a) < 1e-12 ? null : -c / a
}

const termAfter = (t: DreiLetterTask, tex: string, env: LetterEnv) => evaluate(parse(t, plain(tex).slice(plain(tex).lastIndexOf('=') + 1)), vars(env))
const texts = (s: GuidedStep) => [
  s.title,
  s.question,
  s.hint,
  s.explanation.detailed,
  s.explanation.short,
  ...s.choices.flatMap((c) => [c.content, c.whyWrong?.detailed ?? '']),
  ...([] as string[]).concat(s.established ?? []),
]

// ---------------------------------------------------------------- Tests

describe('Drei Teile Stufe 5: Gegenprobe mit Zahlen', () => {
  it('Gleichgewicht jedes der drei Teile in x, y und um den Ursprung, beide Gelenke und alle Lager (eigene Rechnung)', () => {
    for (const t of SAMPLE)
      for (const env of ENVS.slice(0, 2))
        for (const k of [0, 1, 2])
          for (const p of [{ x: 0, y: 0 }, t.geo.g, t.geo.h, ...t.geo.sups.map((x) => x.s.at)]) {
            const b = balance(t, k, env, p)
            for (const r of [b.fx, b.fy, b.m]) expect(Math.abs(r), `${tag(t)} Teil ${k}`).toBeLessThan(1e-5)
          }
  })

  it('neun Unbekannte mit eigenen Namen, alle in den Werten und im freien Modus; keine ist null', () => {
    for (const t of SAMPLE) {
      const names = [...new Set(forcesOf(t).map((u) => u.name))].sort()
      expect(names.length, tag(t)).toBe(9)
      expect([...t.values.keys()].sort(), tag(t)).toEqual(names)
      expect(t.answers.map((a) => a.name).sort(), tag(t)).toEqual(names)
      for (const env of ENVS) for (const n of names) expect(Math.abs(value(t, n, env)), `${tag(t)} ${n}`).toBeGreaterThan(1e-6)
    }
  })

  it('Gestalt: eingehängter Teil außen, nur auf dem schrägen Loslager, H zwischen ihm und dem mittleren Teil; Lager von links nach rechts A bis D', () => {
    for (const t of SAMPLE) {
      const g = t.geo
      const own = g.sups.filter((x) => x.part === g.hung)
      expect(own.length, tag(t)).toBe(1)
      const s = own[0].s
      expect(s.kind === 'los' && s.dir.slope !== undefined, tag(t)).toBe(true)
      const touches = (k: number, p: Pt) => g.parts[k].some(([a, b]) => (a.x === p.x && a.y === p.y) || (b.x === p.x && b.y === p.y))
      expect(touches(g.hung, g.h) && touches(1, g.h), tag(t)).toBe(true)
      expect(touches(outerOf(t), g.g) && touches(1, g.g), tag(t)).toBe(true)
      // fünf Lagerreaktionen, vier davon am Rest
      const count = (k: string) => (k === 'fest' ? 2 : k === 'einspannung' ? 3 : 1)
      expect(g.sups.reduce((n, x) => n + count(x.s.kind), 0), tag(t)).toBe(5)
      const byX = [...g.sups].sort((p, q) => p.s.at.x - q.s.at.x || p.s.at.y - q.s.at.y).map((x) => x.s.name)
      expect(byX, tag(t)).toEqual(['A', 'B', 'C', 'D'].slice(0, g.sups.length))
      expect(t.loads.some((x) => x.part === g.hung), tag(t)).toBe(true)
      expect(t.loads.some((x) => x.part !== g.hung), tag(t)).toBe(true)
    }
  })
})

describe('Drei Teile Stufe 5: Schritte und Gleichungen', () => {
  it('Reihenfolge: abzählen, eingehängten Teil freischneiden, Momente um H, Gelenkkräfte in H, dann der Rest wie bei zwei Teilen, Probe', () => {
    for (const t of SAMPLE) {
      const ids = t.steps.map((s) => s.id)
      const line = t.loads.some((x) => x.l.kind === 'line')
      expect(ids.slice(0, line ? 7 : 6), tag(t)).toEqual(['abzaehlen', 'teil', ...(line ? ['ersatz'] : []), 'start', 'momente-1', 'wert-1', 'gelenk-h'])
      expect(ids[line ? 7 : 6], tag(t)).toBe('weiter')
      for (const id of ['fy', 'fx', 'gelenk']) expect(ids, `${tag(t)} ${id}`).toContain(id)
      expect(ids.at(-1), tag(t)).toBe('probe')
      expect(new Set(ids).size, tag(t)).toBe(ids.length)
    }
  })

  it('jeder Schritt: drei oder vier verschiedene Antworten, genau eine richtig, falsche mit Fehler', () => {
    for (const t of SAMPLE)
      for (const s of t.steps) {
        expect(s.choices.length, `${tag(t)} ${s.id}`).toBeGreaterThanOrEqual(3)
        expect(s.choices.filter((c) => c.correct).length, `${tag(t)} ${s.id}`).toBe(1)
        expect(new Set(s.choices.map((c) => c.content)).size, `${tag(t)} ${s.id}`).toBe(s.choices.length)
        for (const c of s.choices) if (!c.correct) expect(c.errorRuleId, `${tag(t)} ${s.id}`).toBeTruthy()
      }
  })

  it('Abzählen: n = 3, a = 5, z = 4, statisch bestimmt; falsche Antworten haben andere Zahlen oder ein anderes Urteil', () => {
    for (const t of SAMPLE) {
      const st = stepOf(t, 'abzaehlen')
      expect(correctOf(st).content, tag(t)).toBe(String.raw`$n = 3,\ a = 5,\ z = 4$: $f = 3\cdot 3 - 5 - 4 = 0$, statisch bestimmt`)
      for (const c of st.choices) {
        if (c.correct) continue
        const m = /n = (\d),\\ a = (\d),\\ z = (\d)\$: \$f = .* = (-?\d+)\$, (.*)$/.exec(c.content)!
        expect(m, c.content).not.toBeNull()
        const [n, a, z, f] = [m[1], m[2], m[3], m[4]].map(Number)
        expect(f, c.content).toBe(3 * n - a - z)
        expect(n === 3 && a === 5 && z === 4 && m[5] === 'statisch bestimmt', c.content).toBe(false)
      }
    }
  })

  it('Start: Momente um H am eingehängten Teil liefern die Kraft im schrägen Loslager; falsche Gleichungen etwas anderes', () => {
    for (const t of SAMPLE) {
      const hung = t.geo.hung
      const d = t.geo.sups.find((x) => x.part === hung)!.s.name
      expect(correctOf(stepOf(t, 'start')).content, tag(t)).toBe(`$\\sum M^{(H)} = 0$ am ${word(hung)} Teil`)
      expect(stepOf(t, 'start').explanation.detailed, tag(t)).toMatch(new RegExp(`^Der ${hung === 0 ? 'linke' : 'rechte'} Teil hängt`))
      const st = stepOf(t, 'momente-1')
      for (const env of ENVS) expect(close(solveFor(t, correctOf(st).content, `F_${d}`, env)!, value(t, `F_${d}`, env)), tag(t)).toBe(true)
      for (const c of st.choices) {
        if (c.correct) continue
        const v = solveFor(t, c.content, `F_${d}`, ENVS[0])
        expect(v === null || !close(v, value(t, `F_${d}`, ENVS[0])), `${tag(t)} ${c.content}`).toBe(true)
      }
      expect(correctOf(stepOf(t, 'wert-1')).content, tag(t)).toBe(`$F_${d} = ${pTex(t.values.get(`F_${d}`)!, 'a')}$`)
    }
  })

  // eigene Zählung: welche Unbekannten stehen in einer Gleichung? Am ganzen Tragwerk ohne Gelenkkräfte, an einem Teil mit
  // ihnen; im Moment jede Kraft mit Hebelarm und jedes Einspannmoment, in den Kräftesummen jede Kraft mit Anteil in der Richtung
  const BODY: Record<string, readonly number[]> = { 'ganzen Tragwerk': [0, 1, 2], 'linken Teil': [0], 'mittleren Teil': [1], 'rechten Teil': [2] }
  const EQ = /\$\\sum (?:M\^\{\((\w)\)\}|F_(x|y)) = 0\$ am (ganzen Tragwerk|linken Teil|mittleren Teil|rechten Teil)/g
  type Row = Map<string, number>
  function rowsOf(t: DreiLetterTask, content: string, known: ReadonlySet<string>): Row[] {
    const pts = new Map<string, Pt>([
      ['G', t.geo.g],
      ['H', t.geo.h],
      ...t.geo.sups.map((x) => [x.s.name, x.s.at] as const),
    ])
    const rows = [...content.matchAll(EQ)].map((m) => {
      const parts = BODY[m[3]]
      const p = m[1] ? pts.get(m[1]) : undefined
      if (m[1] && !p) throw new Error(`${tag(t)}: Punkt ${m[1]} unbekannt`)
      const row: Row = new Map()
      for (const u of forcesOf(t)) {
        if (!parts.includes(u.part) || known.has(u.name)) continue
        if (m[3] === 'ganzen Tragwerk' && /^F_\{[GH][xy]\}$/.test(u.name)) continue
        const k = u.d === null ? (p ? 1 : 0) : p ? (u.at.x - p.x) * u.d.y - (u.at.y - p.y) * u.d.x : m[2] === 'x' ? u.d.x : u.d.y
        if (Math.abs(k) > 1e-9) row.set(u.name, (row.get(u.name) ?? 0) + k)
      }
      for (const [n, k] of row) if (Math.abs(k) < 1e-9) row.delete(n)
      return row
    })
    expect(rows.length, `${tag(t)}: ${content}`).toBeGreaterThan(0)
    return rows
  }
  // liefert die Wahl genau die gesuchten Größen? Eine Gleichung: nur die eine; zwei: nur diese beiden, lösbar
  function gives(t: DreiLetterTask, content: string, targets: readonly string[], known: ReadonlySet<string>): boolean {
    const rows = rowsOf(t, content, known)
    if (rows.length !== targets.length) return false
    if (rows.some((r) => [...r.keys()].some((n) => !targets.includes(n)))) return false
    if (rows.length === 1) return rows[0].has(targets[0])
    const [a, b] = rows
    const [u, v] = targets
    return Math.abs((a.get(u) ?? 0) * (b.get(v) ?? 0) - (a.get(v) ?? 0) * (b.get(u) ?? 0)) > 1e-9
  }

  it('Womit anfangen und wie weiter: eigene Zählung der Unbekannten; die richtige Wahl liefert genau die gesuchten Größen, keine falsche', () => {
    let systems = 0
    for (const t of SAMPLE) {
      const d = t.geo.sups.find((x) => x.part === t.geo.hung)!.s.name
      for (const [id, known] of [
        ['start', new Set<string>()],
        ['weiter', new Set([`F_${d}`, 'F_{Hx}', 'F_{Hy}'])],
      ] as const) {
        const st = stepOf(t, id)
        const targets = [...st.question.matchAll(/\$(F_\{\w+\}|F_\w|M_\w)\$/g)].map((m) => m[1])
        expect(targets.length, `${tag(t)} ${id}`).toBeGreaterThan(0)
        if (targets.length === 2) systems++
        for (const c of st.choices) expect(gives(t, c.content, targets, known), `${tag(t)} ${id}: ${c.content}`).toBe(c.correct)
      }
    }
    expect(systems).toBeGreaterThan(2)
  })

  it('jede richtige Momentengleichung geht mit den Werten der Engine auf; nach ihr aufgelöst gibt sie den Wert, falsche einen anderen', () => {
    let tested = 0
    for (const t of SAMPLE)
      t.steps.forEach((st, i) => {
        if (!st.id.startsWith('momente-')) return
        const lhs = correctOf(st).content
        for (const env of ENVS) expect(Math.abs(linear(t, lhs, [], env).c), `${tag(t)} ${st.id}`).toBeLessThan(1e-7)
        const next = t.steps[i + 1]
        if (!next.id.startsWith('wert-')) return
        const name = plain(correctOf(next).content).split(' = ')[0]
        for (const env of ENVS) expect(close(solveFor(t, lhs, name, env)!, value(t, name, env)), `${tag(t)} ${st.id}`).toBe(true)
        for (const c of st.choices) {
          if (c.correct) continue
          const v = solveFor(t, c.content, name, ENVS[1])
          expect(v === null || !close(v, value(t, name, ENVS[1])), `${tag(t)} ${c.content}`).toBe(true)
        }
        for (const env of ENVS) expect(close(termAfter(t, correctOf(next).content, env), value(t, name, env)), `${tag(t)} ${next.id}`).toBe(true)
        tested++
      })
    expect(tested).toBeGreaterThan(SAMPLE.length * 2)
  })

  it('Gleichungssystem: beide Gleichungen zusammen gelöst geben die Werte', () => {
    let tested = 0
    for (const t of SAMPLE) {
      const sys = t.steps.find((s) => s.id === 'system')
      if (!sys) continue
      const i = t.steps.indexOf(sys)
      const names = [...correctOf(sys).content.matchAll(/(F_\{\w+\}|F_\w|M_\w) = /g)].map((m) => m[1])
      expect(names.length, tag(t)).toBe(2)
      for (const env of ENVS) {
        const [p, q] = [t.steps[i - 2], t.steps[i - 1]].map((s) => linear(t, correctOf(s).content, names, env))
        const det = p.a * q.b - p.b * q.a
        expect(close((-p.c * q.b + q.c * p.b) / det, value(t, names[0], env)), tag(t)).toBe(true)
        expect(close((-p.a * q.c + q.a * p.c) / det, value(t, names[1], env)), tag(t)).toBe(true)
      }
      tested++
    }
    expect(tested).toBeGreaterThan(2)
  })

  it('Gelenkkräfte in H am eingehängten Teil, in G am Teil, an dem sie gegengleich wirken; Kräftesummen am Ganzen', () => {
    for (const t of SAMPLE) {
      const tex = (n: string) => `${n} = ${pTex(t.values.get(n)!, 'a')}`
      const h = correctOf(stepOf(t, 'gelenk-h')).content
      expect(h, tag(t)).toContain(tex('F_{Hx}'))
      expect(h, tag(t)).toContain(tex('F_{Hy}'))
      expect(stepOf(t, 'gelenk-h').question, tag(t)).toContain(`am ${word(t.geo.hung)} Teil`)
      const g = correctOf(stepOf(t, 'gelenk')).content
      expect(g, tag(t)).toContain(tex('F_{Gx}'))
      expect(g, tag(t)).toContain(tex('F_{Gy}'))
      const other = t.positiveG === 1 ? outerOf(t) : 1
      expect(stepOf(t, 'gelenk').question, tag(t)).toContain(`am ${word(other)} Teil`)
      for (const id of ['fy', 'fx']) {
        const st = stepOf(t, id)
        expect(st.question, tag(t)).toContain('am ganzen Tragwerk')
        const content = plain(correctOf(st).content)
        const name = content.split(' = ')[0]
        for (const env of ENVS) expect(close(termAfter(t, content, env), value(t, name, env)), `${tag(t)} ${id}`).toBe(true)
      }
    }
  })

  it('Probe: eine Momentengleichung am äußeren oder mittleren Teil, die noch nicht benutzt ist; sie geht auf', () => {
    for (const t of SAMPLE) {
      const st = stepOf(t, 'probe')
      expect(correctOf(st).content, tag(t)).toMatch(/^\$\\sum M\^\{\([A-H]\)\} = 0\$ am (linken|mittleren|rechten) Teil$/)
      expect(correctOf(st).content, tag(t)).not.toContain(`am ${word(t.geo.hung)} Teil`)
      const est = ([] as string[]).concat(st.established ?? [])
      expect(est.at(-1), tag(t)).toContain('0 = 0')
      const eq = est
        .slice(0, -1)
        .join(' ')
        .replace(/^\\text\{[^}]*\}\\ \\sum M\^\{\([A-H]\)\}\\colon\\ /, '')
        .replace(/\\qquad/g, '')
      for (const env of ENVS) expect(Math.abs(linear(t, eq, [], env).c), tag(t)).toBeLessThan(1e-7)
    }
  })
})

describe('Drei Teile Stufe 5: Texte', () => {
  it('erster Teil der Rechnung nur mit dem Gelenk H; der Rest heißt dort der mittlere Teil, der äußere am Gelenk G kommt nicht vor', () => {
    for (const t of SAMPLE)
      for (const s of stage1(t))
        for (const x of texts(s)) {
          expect(x, `${tag(t)} ${s.id}`).not.toMatch(/\$G\$|F_\{G[xy]\}|M\^\{\(G\)\}/)
          expect(x, `${tag(t)} ${s.id}`).not.toContain(`${word(outerOf(t))} Teil`)
          expect(x, `${tag(t)} ${s.id}`).not.toContain(`\\text{${tagWord(outerOf(t))}:}`)
        }
  })

  it('zweiter Teil: der eingehängte Teil heißt nicht mehr links oder rechts, der mittlere heißt so; die Kräfte aus H sind bekannt', () => {
    for (const t of SAMPLE) {
      for (const s of stage2(t))
        for (const x of texts(s)) {
          expect(x, `${tag(t)} ${s.id}`).not.toContain(`${word(t.geo.hung)} Teil`)
          expect(x, `${tag(t)} ${s.id}`).not.toContain(`\\text{${tagWord(t.geo.hung)}:}`)
        }
      expect(stepOf(t, 'weiter').hint, tag(t)).toContain('$F_{Hx}$ und $F_{Hy}$ kennst du schon')
      // jede Gleichung am mittleren Teil nennt die Kräfte aus H beim Namen, wenn sie dort einen Anteil haben
      const mid = stage2(t).filter((s) => s.id.startsWith('momente-') && s.question.includes('am mittleren Teil'))
      for (const s of mid) {
        expect(s.hint, tag(t)).toContain('am mittleren Teil dazu die schon bekannten Kräfte aus $H$')
        expect(s.explanation.detailed, tag(t)).toContain('Nur was am mittleren Teil angreift, dazu die schon bekannten Kräfte aus $H$; die Kräfte im Gelenk $G$ gehen durch $G$')
      }
    }
  })

  it('zweiter Teil: „Gelenkkräfte“ heißen dort die Kräfte in G; am mittleren Teil kommen die Kräfte aus H dazu', () => {
    let middle = 0
    let outer = 0
    let whole = 0
    for (const t of SAMPLE) {
      for (const s of stage2(t))
        for (const x of texts(s)) expect(x, `${tag(t)} ${s.id}`).not.toMatch(/die Gelenkkräfte gehen durch|gehen die Gelenkkräfte durch|um das Gelenk die Gelenkkräfte/)
      const g = stepOf(t, 'gelenk')
      expect(g.title, tag(t)).toBe('Gelenkkräfte in G')
      expect(g.question, tag(t)).toMatch(/^Wie groß sind die Gelenkkräfte in \$G\$\?/)
      if (g.question.includes('am mittleren Teil')) {
        expect(g.hint, tag(t)).toContain('Dazu die Lasten und Lagerkräfte dieses Teils und die schon bekannten Kräfte aus $H$')
        middle++
      } else {
        expect(g.hint, tag(t)).toContain('Dazu nur die Lasten und Lagerkräfte dieses Teils.')
        expect(g.hint, tag(t)).not.toContain('$H$')
        outer++
      }
      for (const s of stage2(t))
        for (const c of s.choices.filter((x) => x.errorRuleId === 'tm-gelenk-am-ganzen')) {
          expect(c.whyWrong!.detailed, `${tag(t)} ${s.id}`).toContain('(am mittleren Teil dazu die schon bekannten Kräfte aus $H$)')
          expect(c.whyWrong!.detailed, `${tag(t)} ${s.id}`).toContain('die unbekannten Lagerkräfte der beiden Teile an $G$')
          whole++
        }
    }
    expect(middle).toBeGreaterThan(5)
    expect(outer).toBeGreaterThan(5)
    expect(whole).toBeGreaterThan(5)
  })

  it('Freischneiden des eingehängten Teils: Frage nennt die Kräfte in H am mittleren Teil, richtig ist das Bild mit ihnen gegengleich', () => {
    for (const t of SAMPLE) {
      const st = stepOf(t, 'teil')
      const d = t.geo.sups.find((x) => x.part === t.geo.hung)!.s.name
      expect(st.question, tag(t)).toBe(
        `Am mittleren Teil wirken im Gelenk $H$ die Kräfte $F_{Hx}$ nach rechts und $F_{Hy}$ nach oben. Welches Freikörperbild des ${word(t.geo.hung)} Teils ist richtig?`,
      )
      expect(st.hint, tag(t)).toContain('Im Gelenk $H$ wirkt auf diesen Teil gegengleich')
      const right = correctOf(st).content
      expect(right, tag(t)).toMatch(new RegExp(`^${word(t.geo.hung) === 'linken' ? 'Linker' : 'Rechter'} Teil: in \\$${d}\\$ \\$F_${d}\\$ schräg nach (oben|unten) (links|rechts); in \\$H\\$ \\$F_\\{Hx\\}\\$ nach links und \\$F_\\{Hy\\}\\$ nach unten; `))
      for (const x of texts(st)) expect(x, tag(t)).not.toMatch(/\$G\$|F_\{G[xy]\}/)
    }
  })

  it('Fehlertext „gleich gerichtet“ nennt im ersten Teil das Gelenk H; „Gelenk am Ganzen“ beim Start nennt H und drei Teile', () => {
    let seen = 0
    for (const t of SAMPLE) {
      for (const s of stage1(t))
        for (const c of s.choices.filter((x) => x.errorRuleId === 'tm-frei-gleich')) {
          expect(c.whyWrong!.detailed, `${tag(t)} ${s.id}`).toContain('(in $H$: $F_{Hx}$ und $F_{Hy}$)')
          seen++
        }
      for (const c of stepOf(t, 'start').choices.filter((x) => x.errorRuleId === 'tm-gelenk-am-ganzen')) expect(c.whyWrong!.detailed, tag(t)).toContain('aller drei Teile')
    }
    expect(seen).toBeGreaterThan(SAMPLE.length)
  })

  it('Ergebnis und Hinweis nennen die Annahmen der Gelenkkräfte', () => {
    for (const t of SAMPLE) {
      expect(t.resultQuestion, tag(t)).toContain(`am ${word(t.positiveG)} Teil in positiver Achsrichtung, am ${word(t.positiveG === 1 ? outerOf(t) : 1)} gegengleich`)
      expect(t.note, tag(t)).toContain('Gelenke in $G$ und $H$')
      for (const a of t.answers) expect(t.resultText, tag(t)).toContain(`$${a.name} = ${pTex(a.value, 'a')}$`)
    }
  })
})

describe('Drei Teile Stufe 5: frei', () => {
  const check = (t: DreiLetterTask, input: readonly string[]) => prepareLagerFree(t.ref).checkEntries!(input.map((x) => [x]))
  const right = (t: DreiLetterTask) => t.answers.map((a) => pTex(a.value, 'a'))
  const mine = SAMPLE.slice(0, 25)

  it('frei mit den neun Größen in der Reihenfolge der Rechnung, Ergebnisse der Engine gelten, jeder typische Fehler nur in seinem Kästchen', () => {
    let tested = 0
    for (const t of mine) {
      const d = t.geo.sups.find((x) => x.part === t.geo.hung)!.s.name
      expect(t.answers.slice(0, 3).map((a) => a.name), tag(t)).toEqual([`F_${d}`, 'F_{Hx}', 'F_{Hy}'])
      expect(prepareLagerFree(t.ref).keyboard, tag(t)).toEqual({ kind: 'rearrange', letters: [...t.letters.map((l) => LETTER_TEX[l]), 'a'], root: false })
      expect(check(t, right(t)).kind, tag(t)).toBe('correct')
      t.answers.forEach((a, i) =>
        a.wrongs.forEach((w) => {
          const input = right(t)
          input[i] = pTex(w.value, 'a')
          const v = check(t, input)
          expect(v.kind, `${tag(t)} ${a.name}: ${input[i]}`).toBe('wrong')
          expect(v.marks!.map((m) => m[0]), `${tag(t)} ${a.name}`).toEqual(t.answers.map((_, j) => j === i))
          tested++
        }),
      )
    }
    expect(tested).toBeGreaterThan(200)
  })

  it('Folgefehler über jede Größe der Kette: nur die falsche ist markiert', () => {
    let tested = 0
    for (const t of mine)
      t.answers.forEach((a, j) => {
        const shift: Poly[] = t.answers.map(() => [])
        shift[j] = a.value
        t.answers.forEach((b, i) => {
          if (i <= j || !b.follow) return
          shift[i] = pAdd(...b.follow.map((f) => pScale(pShift(shift[f.from], f.pow ?? 0), f.slope)))
        })
        const input = t.answers.map((b, i) => pTex(pAdd(b.value, shift[i]), 'a'))
        const v = check(t, input)
        expect(v.kind, `${tag(t)} ${a.name}`).toBe('wrong')
        expect(v.marks!.map((m) => m[0]), `${tag(t)} ${a.name}: ${input.join(' | ')}`).toEqual(t.answers.map((_, i) => i === j))
        if (shift.some((x, i) => i > j && x.length > 0)) tested++
      })
    expect(tested).toBeGreaterThan(100)
  })
})

describe('Drei Teile Stufe 5: Bilder, Fehler, Karten', () => {
  it('Bild der Aufgabe: drei Teile mit beiden Gelenken, Lagern und Maßketten in a; Ergebnis: getrennte Teile mit allen Kräften', () => {
    for (const t of SAMPLE) {
      const fig = t.statics
      const g = t.geo
      expect([...(fig.hinges ?? [])].sort((p, q) => p.x - q.x), tag(t)).toEqual([g.g, g.h].sort((p, q) => p.x - q.x))
      expect(fig.points.map((p) => p.name).sort(), tag(t)).toEqual([...g.sups.map((x) => x.s.name), 'G', 'H'].sort())
      for (const x of [g.g.x, g.h.x, ...g.sups.map((s) => s.s.at.x)]) expect(fig.dimsX, tag(t)).toContain(x)
      for (const l of [...fig.dimLabelsX!, ...(fig.dimLabelsY ?? [])]) expect(l, tag(t)).toMatch(/a$/)
      expect(fig.supports.length, tag(t)).toBe(g.sups.length)
      const labels = (t.resultStatics.reactions ?? []).map((r) => r.label).sort()
      expect(labels, tag(t)).toEqual(forcesOf(t).map((u) => u.name).sort())
    }
  })

  it('jeder Fehler steht im Katalog der Lagerkräfte und auf einer Lernkarte; typische Fehler mit zwei Gelenken kommen vor', () => {
    const catalog = new Set(ERRORS_BY_COURSE['tm-lager'].map((e) => e.id))
    const onCards = new Set(MECH_CARD_LIST.flatMap((c) => c.errors))
    const used = new Set<string>()
    for (const t of SAMPLE) {
      for (const s of t.steps) for (const c of s.choices) if (c.errorRuleId) used.add(c.errorRuleId)
      for (const a of t.answers) for (const w of a.wrongs) used.add(w.rule)
    }
    for (const id of used) {
      expect(catalog.has(id), id).toBe(true)
      expect(onCards.has(id), id).toBe(true)
    }
    for (const id of ['tm-gelenk-am-ganzen', 'tm-gelenk-fremde-last', 'tm-frei-gleich', 'tm-frei-gelenk-moment', 'tm-frei-ein-teil', 'tm-bestimmt-z-doppelt', 'tm-einheit'])
      expect(used.has(id), id).toBe(true)
  })

  it('Lernkarten der Schritte gibt es; die Karte „Mehrere Gelenke“ zeigt eine Aufgabe der Lagerkräfte mit drei Teilen', () => {
    const ids = new Set(MECH_CARD_LIST.map((c) => c.id))
    for (const t of SAMPLE) for (const c of t.cards) expect(ids.has(c), c).toBe(true)
    for (const t of SAMPLE) expect(t.cards, tag(t)).toContain('tm-gelenke-drei')
    const card = MECH_CARD_LIST.find((c) => c.id === 'tm-gelenke-drei')!
    const lager = card.examples.flatMap((e) => ('mech' in e && e.mech.block === MEHRTEILIG_BLOCK ? [e.mech] : []))
    expect(lager.length).toBe(1)
    const r = { level: lager[0].level, seed: blockSeed(lager[0].block, lager[0].seed) }
    expect(isDreiRef(r)).toBe(true)
    expect(buildMechTask(r).form).toContain('|dreiteilig|')
  })
})

describe('Drei Teile Stufe 5: Anteil und Abwechslung', () => {
  it('etwa jede vierte Nummer des Bausteins hat drei Teile, nie zugleich eine Stehleiter; die App baut dann sie', () => {
    const refs = Array.from({ length: 600 }, (_, i) => ref(i + 1))
    const share = refs.filter(isDreiRef).length / refs.length
    const want = DREI_SHARE * (1 - LEITER_SHARE)
    expect(share).toBeGreaterThan(want - 0.06)
    expect(share).toBeLessThan(want + 0.06)
    for (const r of refs) if (isDreiRef(r)) expect(isLeiterRef(r), formatTaskNumber(r)).toBe(false)
    for (const r of refs.slice(0, 80)) expect(buildMechTask(r).form.includes('|dreiteilig|'), formatTaskNumber(r)).toBe(isDreiRef(r))
    expect(isDreiRef({ level: 4, seed: blockSeed(MEHRTEILIG_BLOCK, SEEDS[0]) })).toBe(false)
  })

  it('jede Nummer mit drei Teilen baut eine Aufgabe', () => {
    let n = 0
    for (let s = SEEDS[SEEDS.length - 1] + 1; n < 200; s++) {
      if (!isDreiRef(ref(s))) continue
      expect(() => buildDreiLetterTask(ref(s)), String(s)).not.toThrow()
      n++
    }
  })

  it('alle Gestalten, eingehängter Teil links und rechts, waagrecht und schräg, Einspannung, Streckenlast, Gleichungssystem', () => {
    const share = (f: (t: DreiLetterTask) => boolean) => SAMPLE.filter(f).length / SAMPLE.length
    expect([...new Set(SAMPLE.map((t) => t.geo.plan))].sort()).toEqual(['absatz', 'gerber', 'mast', 'rahmen'])
    expect([...new Set(SAMPLE.filter((t) => t.geo.plan === 'gerber').map((t) => /^(fl|e|f)g/.exec(t.geo.tag)![1]))].sort()).toEqual(['e', 'f', 'fl'])
    expect(share((t) => t.geo.hung === 0)).toBeGreaterThan(0.3)
    expect(share((t) => t.geo.hung === 2)).toBeGreaterThan(0.3)
    const slanted = (t: DreiLetterTask) => t.geo.parts[t.geo.hung].some(([a, b]) => a.x !== b.x && a.y !== b.y)
    expect(share(slanted)).toBeGreaterThan(0.08)
    expect(share((t) => t.geo.sups.some((x) => x.s.kind === 'einspannung'))).toBeGreaterThan(0.2)
    expect(share((t) => t.loads.some((x) => x.l.kind === 'line'))).toBeGreaterThan(0.15)
    expect(share((t) => t.loads.some((x) => x.l.kind === 'moment'))).toBeGreaterThan(0.1)
    expect(share((t) => t.loads.length === 3)).toBeGreaterThan(0.3)
    expect(share((t) => t.steps.some((s) => s.id === 'system'))).toBeGreaterThan(0.01)
    expect(share((t) => t.positiveG === 1)).toBeGreaterThan(0.2)
    expect(share((t) => t.positiveG !== 1)).toBeGreaterThan(0.2)
  })

  // Kennzahlen aus docs/PLAN-M2b.md: mindestens 100 Formen unter 200, keine öfter als 3 %; der ganze Baustein in Stufe 5 ebenso
  it('Abwechslung: drei Teile allein und der ganze Baustein in Stufe 5', () => {
    const own = varietyStats(SAMPLE.map((t) => t.form))
    expect(own.distinct).toBeGreaterThanOrEqual(150)
    expect(own.maxShare).toBeLessThanOrEqual(0.03)
    const all = varietyStats(Array.from({ length: 200 }, (_, i) => buildMechTask(ref(i + 1)).form))
    expect(all.distinct).toBeGreaterThanOrEqual(100)
    expect(all.maxShare).toBeLessThanOrEqual(0.03)
  })
})
