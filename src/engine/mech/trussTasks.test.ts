import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { ERRORS_BY_COURSE } from '../errorCatalog.ts'
import { CARDS } from '../explain/cards.ts'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import type { Choice, GuidedStep } from '../guided/types.ts'
import { ratToNumber } from '../rational.ts'
import { FACHWERK_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { type Level, blockSeed } from '../tasks/taskNumber.ts'
import { mechErrorRule } from './errorRules.ts'
import { fachwerkForm, nextFachwerkSeed, prepareFachwerkFree } from './mechEngine.ts'
import { type Truss, type TrussLoad, countTruss, forceValue } from './truss.ts'
import { TRUSS_ERROR_RULES, TRUSS_R } from './trussErrorRules.ts'
import type { TrussTask } from './trussKit.ts'
import { ROMAN as NUMERALS } from './trussShapes.ts'
import { FACHWERK_IDS, type FachwerkBlock, buildFachwerkTask, fachwerkBlocks } from './trussTasks.ts'

// Gegenproben zu den Fachwerken (M11 Schritt 5a): eigene Gleichungen mit Kommazahlen und eigenem Gauß-Verfahren, unabhängig von
// truss.ts; Nullstab-Regeln hier noch einmal selbst formuliert.

const ROMAN: readonly string[] = NUMERALS
const LEVELS: readonly Level[] = [1, 2, 3, 4, 5]
const N = 60
const tasks = new Map<string, readonly TrussTask[]>()
function tasksOf(block: FachwerkBlock, level: Level, n = N): readonly TrussTask[] {
  const key = `${block}:${level}:${n}`
  if (!tasks.has(key)) tasks.set(key, Array.from({ length: n }, (_, i) => buildFachwerkTask({ level, seed: blockSeed(block, i + 1) })))
  return tasks.get(key)!
}
const all = (): readonly TrussTask[] => FACHWERK_IDS.flatMap((b) => LEVELS.flatMap((l) => tasksOf(b, l)))
const where = (t: TrussTask) => `${t.blocks.join('+')} Stufe ${t.ref.level} Nr. ${t.ref.seed}`

// ---------------------------------------------------------------- eigene Rechnung

type V = { x: number; y: number }
const sub = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y })
const out: Readonly<Record<string, V>> = { down: { x: 0, y: 1 }, left: { x: 1, y: 0 }, right: { x: -1, y: 0 } }

// Gleichgewichtsmatrix: je Knoten zwei Zeilen, je Stab und Lagerkraft eine Spalte
function matrix(t: Truss): number[][] {
  const rows = t.nodes.map(() => [[], []] as number[][])
  const column = (at: readonly (readonly [number, V])[]) =>
    t.nodes.forEach((_, n) => {
      const v = at.filter(([k]) => k === n).reduce((s, [, u]) => ({ x: s.x + u.x, y: s.y + u.y }), { x: 0, y: 0 })
      rows[n][0].push(v.x)
      rows[n][1].push(v.y)
    })
  for (const [a, b] of t.rods) {
    const d = sub(t.nodes[b], t.nodes[a])
    const l = Math.hypot(d.x, d.y)
    column([[a, { x: d.x / l, y: d.y / l }], [b, { x: -d.x / l, y: -d.y / l }]])
  }
  for (const s of t.supports) {
    if (s.kind === 'fest') {
      column([[s.node, { x: 1, y: 0 }]])
      column([[s.node, { x: 0, y: 1 }]])
    } else column([[s.node, s.out === 'down' ? { x: 0, y: 1 } : { x: 1, y: 0 }]])
  }
  return rows.flat()
}

function gauss(a: readonly (readonly number[])[], b: readonly number[]): { rank: number; x: number[] | null } {
  const m = a.map((r, i) => [...r, b[i]])
  const cols = a[0].length
  let rank = 0
  for (let c = 0; c < cols && rank < m.length; c++) {
    let p = rank
    for (let r = rank; r < m.length; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r
    if (Math.abs(m[p][c]) < 1e-9) continue
    ;[m[rank], m[p]] = [m[p], m[rank]]
    for (let r = 0; r < m.length; r++) {
      if (r === rank) continue
      const k = m[r][c] / m[rank][c]
      if (k !== 0) for (let j = c; j <= cols; j++) m[r][j] -= k * m[rank][j]
    }
    rank++
  }
  return { rank, x: rank === cols && m.length === cols ? m.map((r, i) => r[cols] / r[i]) : null }
}

const rankOf = (t: Truss) => gauss(matrix(t), matrix(t).map(() => 0)).rank

function forces(t: Truss, loads: readonly TrussLoad[]): number[] {
  const b = t.nodes.flatMap((_, n) => {
    const own = loads.filter((l) => l.node === n)
    return [-own.reduce((s, l) => s + ratToNumber(l.fx), 0), -own.reduce((s, l) => s + ratToNumber(l.fy), 0)]
  })
  const x = gauss(matrix(t), b).x
  if (!x) throw new Error('nicht lösbar')
  return x
}

// ---------------------------------------------------------------- Zahlen aus den Antworten lesen

// „S_{7} = -5\,\mathrm{kN}“, „\frac{5}{12}\,F“, „-F“, „2{,}5“
function numberOf(tex: string): number {
  const s = tex.replace(/\\,/g, '').replace(/\\mathrm\{kN\}/g, '').replace(/F$/, '').replace(/\{,\}/g, '.').trim()
  const sign = s.startsWith('-') ? -1 : 1
  const body = s.replace(/^-/, '').trim()
  if (body === '') return sign
  const f = /^\\t?frac\{(.+?)\}\{(.+?)\}$/.exec(body)
  const root = (x: string): number => {
    const m = /^(\d*)\\sqrt\{(\d+)\}$/.exec(x)
    return m ? (m[1] === '' ? 1 : Number(m[1])) * Math.sqrt(Number(m[2])) : Number(x)
  }
  const v = f ? root(f[1]) / root(f[2]) : root(body)
  if (Number.isNaN(v)) throw new Error(`Zahl nicht gelesen: ${tex}`)
  return sign * v
}

// alle „Name = Zahl“ einer Antwort
const valuesOf = (content: string): Map<string, number> =>
  new Map(
    [...content.matchAll(/\$([^$]+)\$/g)]
      .flatMap((m) => m[1].split(/,\\ /))
      .filter((p) => p.includes(' = '))
      .map((p) => [p.split(' = ')[0].trim(), numberOf(p.split(' = ')[1])] as const),
  )

const near = (a: number, b: number) => Math.abs(a - b) <= 0.0051 + 1e-9 * Math.abs(b)

// Name → richtiger Wert aus der eigenen Rechnung
function truth(t: TrussTask): Map<string, number> {
  const x = forces(t.truss, t.loads)
  const names = [
    ...t.truss.rods.map((_, i) => `S_{${i + 1}}`),
    ...t.truss.supports.flatMap((s) => (s.kind === 'fest' ? [`F_{${s.name}x}`, `F_{${s.name}y}`] : [`F_${s.name}`])),
  ]
  return new Map(names.map((n, i) => [n, x[i]]))
}

const solved = () => [...LEVELS.flatMap((l) => tasksOf('nullstab', l)), ...LEVELS.flatMap((l) => tasksOf('knoten', l))]

describe('Fachwerke: Rechnung', () => {
  it('Stabkräfte und Lagerkräfte stimmen mit der eigenen Gleichgewichtsrechnung überein', () => {
    for (const t of solved()) {
      const x = forces(t.truss, t.loads)
      const mine = [...t.solution!.rods.map(forceValue), ...t.solution!.reactions.map(ratToNumber)]
      mine.forEach((v, i) => expect(v, `${where(t)} Unbekannte ${i}`).toBeCloseTo(x[i], 8))
    }
  })

  it('Abzählen, Rang und Bewegung stimmen', () => {
    for (const t of all()) {
      const c = countTruss(t.truss)
      const a = t.truss.supports.reduce((s, x) => s + (x.kind === 'fest' ? 2 : 1), 0)
      const rank = rankOf(t.truss)
      expect([c.k, c.s, c.a, c.f], where(t)).toEqual([t.truss.nodes.length, t.truss.rods.length, a, 2 * t.truss.nodes.length - t.truss.rods.length - a])
      expect(c.mobility, where(t)).toBe(2 * t.truss.nodes.length - rank)
      if (c.mode) {
        // kein Stab wird länger, kein Lager gibt nach
        for (const [p, q] of t.truss.rods) {
          const d = sub(t.truss.nodes[q], t.truss.nodes[p])
          const m = sub(c.mode[q], c.mode[p])
          expect(Math.abs(d.x * m.x + d.y * m.y), where(t)).toBeLessThan(1e-9)
        }
        for (const s of t.truss.supports) {
          const m = c.mode[s.node]
          const n = out[s.out]
          expect(Math.abs(m.x * n.x + m.y * n.y) + (s.kind === 'fest' ? Math.hypot(m.x, m.y) : 0), where(t)).toBeLessThan(1e-9)
        }
      }
    }
  })

  it('Fachwerke sind sauber gebaut: keine doppelten Stäbe, kein Knoten auf einem fremden Stab', () => {
    for (const t of all()) {
      const { nodes, rods } = t.truss
      expect(new Set(rods.map((r) => [...r].sort((a, b) => a - b).join('-'))).size, where(t)).toBe(rods.length)
      for (const [a, b] of rods)
        nodes.forEach((n, i) => {
          if (i === a || i === b) return
          const d = Math.hypot(n.x - nodes[a].x, n.y - nodes[a].y) + Math.hypot(n.x - nodes[b].x, n.y - nodes[b].y) - Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y)
          expect(d, `${where(t)} Knoten ${i} auf Stab ${a}-${b}`).toBeGreaterThan(1e-6)
        })
      expect(t.truss.supports.map((s) => s.name).join('')).toBe('AB')
      // an der Wand darf ein Lagerknoten an nur einem Stab hängen (Konsole)
      nodes.forEach((_, i) => expect(rods.filter((r) => r.includes(i)).length, where(t)).toBeGreaterThanOrEqual(t.truss.supports.some((s) => s.node === i) ? 1 : 2))
    }
  })
})

// ---------------------------------------------------------------- Antworten allgemein

const isRight = (c: Choice) => c.correct

describe('Fachwerke: Antworten', () => {
  it('genau eine richtige Antwort (Antippen: mindestens eine), keine doppelt, falsche mit Regel und Text', () => {
    for (const t of all())
      for (const s of t.steps) {
        const at = `${where(t)} ${s.id}`
        if (s.multi) {
          expect(s.choices.some(isRight), at).toBe(true)
          expect(s.choices.some((c) => !c.correct), at).toBe(true)
        } else {
          expect(s.choices.filter(isRight).length, at).toBe(1)
          expect(s.choices.length, at).toBeGreaterThanOrEqual(3)
        }
        expect(new Set(s.choices.map((c) => c.content)).size, at).toBe(s.choices.length)
        for (const c of s.choices.filter((x) => !x.correct)) {
          expect(c.errorRuleId, at).toBeDefined()
          expect(mechErrorRule(c.errorRuleId!).id).toBe(c.errorRuleId)
          expect(c.whyWrong?.detailed.length, at).toBeGreaterThan(20)
        }
      }
  })

  it('Werte: die richtige Antwort stimmt, keine falsche ist gleichwertig', () => {
    let checked = 0
    for (const t of LEVELS.flatMap((l) => tasksOf('knoten', l))) {
      const right = truth(t)
      for (const s of t.steps) {
        if (!/^(wert|lagerkraefte)/.test(s.id)) continue
        for (const c of s.choices) {
          const vals = [...valuesOf(c.content)]
          expect(vals.length, `${where(t)} ${s.id}: ${c.content}`).toBeGreaterThan(0)
          const same = vals.every(([n, v]) => near(v, right.get(n)!))
          // „Zugstab“ bzw. „Druckstab“ gehört zum Wert
          const word = /\((Zug|Druck|Null)stab\)/.exec(c.content)?.[1]
          const wordRight = word === undefined || (word === 'Zug' ? vals[0][1] > 0 : word === 'Druck' ? vals[0][1] < 0 : vals[0][1] === 0)
          expect(same && wordRight, `${where(t)} ${s.id}: ${c.content}`).toBe(c.correct)
          checked++
        }
      }
    }
    expect(checked).toBeGreaterThan(1500)
  })

  it('Gleichungen am Knoten: nur die richtige geht mit den wahren Kräften auf', () => {
    for (const t of LEVELS.slice(0, 3).flatMap((l) => tasksOf('knoten', l))) {
      const right = truth(t)
      const names = t.statics.loads.map((l) => l.label)
      t.loads.forEach((l, i) => right.set(names[i], Math.hypot(ratToNumber(l.fx), ratToNumber(l.fy))))
      for (const s of t.steps.filter((x) => x.id.startsWith('gl-'))) {
        const [, nodeText] = /^gl-(\d+)-/.exec(s.id)!
        const node = Number(nodeText)
        for (const c of s.choices) {
          const m = /\\sum F_([xy]) = 0\\colon\\ (.*) = 0\$$/.exec(c.content)!
          const coefs = termsOf(m[2])
          if (c.correct) {
            expect(Math.abs(coefs.reduce((z, [k, n]) => z + k * right.get(n)!, 0)), `${where(t)} ${s.id}`).toBeLessThan(1e-6)
            // und enthält jede Kraft am Knoten mit ihrem Anteil
            expect(sorted(coefs), `${where(t)} ${s.id}`).toEqual(sorted(expectedTerms(t, node, m[1] as 'x' | 'y', names)))
          } else {
            const ref = expectedTerms(t, node, m[1] as 'x' | 'y', names)
            const k = ref.length === coefs.length ? coefs[0][0] / (ref.find((r) => r[1] === coefs[0][1])?.[0] ?? NaN) : NaN
            const same = !Number.isNaN(k) && sorted(ref.map(([v, n]) => [v * k, n])).every((r, i) => r === sorted(coefs)[i])
            expect(same, `${where(t)} ${s.id}: ${c.content}`).toBe(false)
          }
        }
      }
    }
  })
})

const sorted = (terms: readonly (readonly [number, string])[]) => terms.map(([k, n]) => `${n}:${k.toFixed(6)}`).sort()

// „- \tfrac{3}{5} S_{1} + F_A“ → Glieder
function termsOf(tex: string): [number, string][] {
  const out: [number, string][] = []
  let sign = 1
  let factor = 1
  for (const tok of tex.trim().split(/ (?=[+-] |\\tfrac|S_|F)|^(?=[+-] )/).flatMap((p) => p.trim().split(/(?<=^[+-]) /))) {
    const s = tok.trim()
    if (s === '') continue
    if (s === '+' || s === '-') sign = s === '-' ? -1 : 1
    else if (s.startsWith('\\tfrac')) factor = numberOf(s)
    else {
      out.push([sign * factor, s])
      sign = 1
      factor = 1
    }
  }
  return out
}

function expectedTerms(t: TrussTask, node: number, axis: 'x' | 'y', names: readonly string[]): [number, string][] {
  const res: [number, string][] = []
  t.truss.rods.forEach(([a, b], i) => {
    if (a !== node && b !== node) return
    const d = sub(t.truss.nodes[a === node ? b : a], t.truss.nodes[node])
    const k = d[axis] / Math.hypot(d.x, d.y)
    // Nullstäbe aus dem Schritt davor sind weggelassen
    const gone = t.steps.some((s) => s.id === 'nullstaebe') && Math.abs(forceValue(t.solution!.rods[i])) < 1e-9
    if (k !== 0 && !gone) res.push([k, `S_{${i + 1}}`])
  })
  for (const s of t.truss.supports)
    if (s.node === node) {
      if (s.kind === 'fest') res.push([1, `F_{${s.name}${axis}}`])
      else if ((s.out === 'down') === (axis === 'y')) res.push([1, `F_${s.name}`])
    }
  t.loads.forEach((l, i) => {
    const v = ratToNumber(axis === 'x' ? l.fx : l.fy)
    if (l.node === node && v !== 0) res.push([Math.sign(v), names[i]])
  })
  return res
}

// ---------------------------------------------------------------- Aufbau

describe('Fachwerke: Aufbau und Bestimmtheit', () => {
  const list = () => LEVELS.flatMap((l) => tasksOf('aufbau', l))

  it('Urteil passt zu Zahl und Rang', () => {
    const seen = new Set<string>()
    for (const t of list()) {
      const c = countTruss(t.truss)
      const text = t.resultText!
      const moving = rankOf(t.truss) < 2 * t.truss.nodes.length
      if (!moving) expect(text, where(t)).toContain(c.f === 0 ? 'statisch bestimmt' : 'statisch unbestimmt')
      else expect(text, where(t)).toMatch(c.f > 0 ? /verschieblich/ : /trotzdem beweglich/)
      if (t.ref.level <= 3) expect(moving && c.f <= 0, where(t)).toBe(false)
      seen.add(text.replace(/\$.*\$/, ''))
    }
    expect(seen.size).toBeGreaterThanOrEqual(7)
  })

  it('der Grund der Beweglichkeit steht wirklich im Bild', () => {
    for (const t of list()) {
      const text = t.resultText!
      const { nodes, rods, supports } = t.truss
      if (text.includes('parallel')) expect(supports.every((s) => s.kind === 'los' && s.out === supports[0].out), where(t)).toBe(true)
      if (text.includes('auf einer Geraden')) {
        const flat = nodes.some((n, i) => {
          const own = rods.filter((r) => r.includes(i)).map(([a, b]) => sub(nodes[a === i ? b : a], n))
          return !supports.some((s) => s.node === i) && own.every((d) => Math.abs(d.x * own[0].y - d.y * own[0].x) < 1e-9)
        })
        expect(flat, where(t)).toBe(true)
      }
      if (text.includes('Feld ohne Diagonale')) {
        // ein Viereck aus vier Stäben ohne Diagonale
        const has = (a: number, b: number) => rods.some((r) => r.includes(a) && r.includes(b))
        const open = nodes.some((_, a) => nodes.some((_, b) => a !== b && has(a, b) && nodes.some((_, c) => c !== a && c !== b && has(b, c) && !has(a, c) && nodes.some((_, d) => d !== a && d !== b && d !== c && has(c, d) && has(d, a) && !has(b, d)))))
        expect(open, where(t)).toBe(true)
      }
      if (rankOf(t.truss) < 2 * nodes.length) expect(t.resultStatics.wobble, where(t)).toBeDefined()
      else expect(t.resultStatics.wobble, where(t)).toBeUndefined()
    }
  })

  const numerals = (s: string) => [...s.matchAll(/\b([IVX]+)\b/g)].map((m) => ROMAN.indexOf(m[1]))
  const fixed = (t: Truss) => rankOf(t) === 2 * t.nodes.length

  it('Umbauten: nur die richtige Antwort hält', () => {
    const seen = new Set<string>()
    for (const t of list())
      for (const s of t.steps) {
        if (s.id === 'weg')
          for (const c of s.choices) {
            const rod = Number(/Stab (\d+)/.exec(c.content)![1]) - 1
            expect(c.arrow).toBe(`r${rod}`)
            expect(fixed({ ...t.truss, rods: t.truss.rods.filter((_, i) => i !== rod) }), `${where(t)} ${c.content}`).toBe(c.correct)
            seen.add(s.id)
          }
        if (s.id === 'fehlt' || s.id === 'versetzen')
          for (const c of s.choices) {
            const [a, b] = numerals(c.content)
            const gone = s.id === 'versetzen' ? Number(/^Stab (\d+)/.exec(s.question)![1]) - 1 : -1
            expect(fixed({ ...t.truss, rods: [...t.truss.rods.filter((_, i) => i !== gone), [a, b]] }), `${where(t)} ${c.content}`).toBe(c.correct)
            seen.add(s.id)
          }
        if (s.id === 'bilder')
          for (const c of s.choices) {
            const now = rebuilt(t.truss, c.content)
            const f = 2 * now.nodes.length - now.rods.length - now.supports.reduce((x, y) => x + (y.kind === 'fest' ? 2 : 1), 0)
            const wantFixed = s.question.includes('statisch bestimmt')
            expect(wantFixed ? fixed(now) && f === 0 : !fixed(now), `${where(t)} ${c.content}`).toBe(c.correct)
            if (!wantFixed) expect(f).toBe(0)
            // das Bild der Antwort zeigt genau diesen Umbau
            expect(c.statics?.kind).toBe('truss')
            if (c.statics?.kind === 'truss') expect(c.statics.rods.map((r) => [r.a, r.b].sort((x, y) => x - y).join('-')).sort()).toEqual(now.rods.map((r) => [...r].sort((x, y) => x - y).join('-')).sort())
            seen.add(s.id)
          }
        if (s.id === 'anschluss') {
          const ready = numerals(s.question)
          const links = (n: number) => t.truss.rods.filter((r) => r.includes(n) && ready.includes(r[0] === n ? r[1] : r[0])).length
          for (const c of s.choices) expect(links(numerals(c.content)[0]) === 2, `${where(t)} ${c.content}`).toBe(c.correct)
          seen.add(s.id)
        }
      }
    expect([...seen].sort()).toEqual(['anschluss', 'bilder', 'fehlt', 'versetzen', 'weg'])
  })

  // Umbau aus dem Text der Antwort nachbauen
  function rebuilt(t: Truss, text: string): Truss {
    const moved = /^Stab (\d+) versetzt/.exec(text)
    if (moved) {
      const [a, b] = numerals(text.split(':')[1])
      return { ...t, rods: [...t.rods.filter((_, i) => i !== Number(moved[1]) - 1), [a, b]] }
    }
    const m = /^(\w) als (Fest|Los)lager$/.exec(text)!
    return { ...t, supports: t.supports.map((s) => (s.name === m[1] ? { ...s, kind: m[2] === 'Fest' ? 'fest' : 'los' } : s)) }
  }
})

// ---------------------------------------------------------------- Nullstäbe

// eigene Fassung der drei Regeln: welche Stäbe sind nach wiederholtem Anwenden null? Äußere Kraft je Knoten als Vektor
function zeroByRules(t: Truss, loads: readonly TrussLoad[]): Set<number> {
  const x = forces(t, loads)
  const ext = t.nodes.map((_, n) => {
    const v = loads.filter((l) => l.node === n).reduce((s, l) => ({ x: s.x + ratToNumber(l.fx), y: s.y + ratToNumber(l.fy) }), { x: 0, y: 0 })
    let i = t.rods.length
    for (const s of t.supports) {
      if (s.kind === 'fest') {
        if (s.node === n) { v.x += x[i]; v.y += x[i + 1] }
        i += 2
      } else {
        if (s.node === n) { if (s.out === 'down') v.y += x[i]; else v.x += x[i] }
        i += 1
      }
    }
    return v
  })
  const gone = new Set<number>()
  for (let again = true; again; ) {
    again = false
    t.nodes.forEach((p, n) => {
      const own = t.rods.flatMap((r, i) => (r.includes(n) && !gone.has(i) ? [{ i, d: sub(t.nodes[r[0] === n ? r[1] : r[0]], p) }] : []))
      const par = (a: V, b: V) => Math.abs(a.x * b.y - a.y * b.x) < 1e-9
      const none = Math.hypot(ext[n].x, ext[n].y) < 1e-9
      const add = (i: number) => { gone.add(i); again = true }
      if (own.length === 2 && !par(own[0].d, own[1].d)) {
        if (none) own.forEach((o) => add(o.i))
        else if (par(ext[n], own[0].d)) add(own[1].i)
        else if (par(ext[n], own[1].d)) add(own[0].i)
      } else if (own.length === 1 && none) add(own[0].i)
      else if (own.length === 3 && none) {
        const k = own.findIndex((o, j) => par(own[(j + 1) % 3].d, own[(j + 2) % 3].d) && !par(o.d, own[(j + 1) % 3].d))
        if (k >= 0) add(own[k].i)
      }
    })
  }
  return gone
}

describe('Fachwerke: Nullstäbe', () => {
  const tapSteps = (t: TrussTask) => t.steps.filter((s) => s.multi)

  it('angetippt werden genau die Stäbe ohne Kraft, und die Regeln finden alle', () => {
    for (const t of LEVELS.flatMap((l) => tasksOf('nullstab', l))) {
      const x = forces(t.truss, t.loads)
      const zero = t.truss.rods.flatMap((_, i) => (Math.abs(x[i]) < 1e-9 ? [i] : []))
      expect([...zeroByRules(t.truss, t.loads)].sort((a, b) => a - b), where(t)).toEqual(zero)
      const steps = tapSteps(t)
      const picked = (s: GuidedStep) => s.choices.filter(isRight).map((c) => c.rod!)
      if (t.ref.level === 5) {
        expect(picked(steps[0]), where(t)).toEqual(zero)
        // zweiter Lastfall: dieselbe Kraft an dem Knoten der Frage
        const node = ROMAN.indexOf(/Knoten ([IVX]+)\./.exec(steps[1].question)![1])
        const fig = steps[1].statics
        expect(fig?.kind === 'truss' && fig.loads[0].node).toBe(node)
        const y = forces(t.truss, [{ ...t.loads[0], node, fx: { n: 0n, d: 1n }, fy: { n: -12n, d: 1n } }])
        expect(picked(steps[1]), where(t)).toEqual(t.truss.rods.flatMap((_, i) => (Math.abs(y[i]) < 1e-9 ? [i] : [])))
      } else expect(steps.flatMap(picked).sort((a, b) => a - b), where(t)).toEqual(zero)
    }
  })

  it('jeder Schritt zeigt das Fachwerk selbst (oben steht es nicht)', () => {
    for (const t of LEVELS.flatMap((l) => tasksOf('nullstab', l))) {
      expect(t.staticsInSteps).toBe(true)
      for (const s of t.steps) expect(s.statics?.kind, `${where(t)} ${s.id}`).toBe('truss')
    }
  })

  it('jeder Stab steht zur Wahl, übersehene haben einen Grund', () => {
    for (const t of LEVELS.flatMap((l) => tasksOf('nullstab', l)))
      for (const s of tapSteps(t)) {
        for (const c of s.choices) {
          expect(c.content).toBe(`Stab ${c.rod! + 1}`)
          if (c.correct) expect(c.missedRuleId && c.whyMissed, where(t)).toBeTruthy()
        }
        const shown = s.statics?.kind === 'truss' ? s.statics.rods.filter((r) => r.state !== 'null').length : 0
        expect(s.choices.length, where(t)).toBe(shown)
      }
  })

  it('Fallen: „belastet“ nur am belasteten Knoten, „Lager“ nur am Lager', () => {
    let loaded = 0
    let support = 0
    for (const t of LEVELS.slice(0, 4).flatMap((l) => tasksOf('nullstab', l)))
      for (const s of tapSteps(t))
        for (const c of s.choices) {
          const ends = t.truss.rods[c.rod!]
          if (c.errorRuleId === TRUSS_R.belastet) {
            expect(ends.some((n) => t.loads.some((l) => l.node === n)), where(t)).toBe(true)
            loaded++
          }
          if (c.errorRuleId === TRUSS_R.lagerknoten) {
            expect(ends.some((n) => t.truss.supports.some((l) => l.node === n)), where(t)).toBe(true)
            support++
          }
        }
    expect(loaded).toBeGreaterThan(30)
    expect(support).toBeGreaterThan(30)
  })

  it('mit Nullstäben im Knotenpunktverfahren: dieselben Stäbe', () => {
    let n = 0
    for (const t of LEVELS.slice(2).flatMap((l) => tasksOf('knoten', l)).filter((x) => x.blocks.includes('nullstab'))) {
      const x = forces(t.truss, t.loads)
      const step = t.steps.find((s) => s.id === 'nullstaebe')!
      expect(step.choices.filter(isRight).map((c) => c.rod), where(t)).toEqual(t.truss.rods.flatMap((_, i) => (Math.abs(x[i]) < 1e-9 ? [i] : [])))
      n++
    }
    expect(n).toBeGreaterThan(20)
  })
})

// ---------------------------------------------------------------- Knotenpunktverfahren

describe('Fachwerke: Knotenpunktverfahren', () => {
  const list = () => LEVELS.flatMap((l) => tasksOf('knoten', l))

  it('„Welcher Knoten?“: nur am richtigen höchstens zwei Unbekannte', () => {
    for (const t of list()) {
      const known = new Set<number>()
      for (const s of t.steps) {
        if (s.id === 'nullstaebe') s.choices.filter(isRight).forEach((c) => known.add(c.rod!))
        if (s.id.startsWith('wahl-'))
          for (const c of s.choices) {
            const n = ROMAN.indexOf(c.content.replace('Knoten ', ''))
            expect(c.arrow).toBe(`n${n}`)
            expect(t.truss.rods.filter((r, i) => r.includes(n) && !known.has(i)).length <= 2, `${where(t)} ${c.content}`).toBe(c.correct)
          }
        if (s.id.startsWith('wert')) for (const n of valuesOf(s.choices.find(isRight)!.content).keys()) known.add(Number(/\d+/.exec(n)![0]) - 1)
      }
    }
  })

  it('Tabelle und Farben passen zu den Kräften, „Knoten für Knoten“ geht auf', () => {
    for (const t of list()) {
      const x = forces(t.truss, t.loads)
      const fig = t.resultStatics
      expect(fig.table!.length).toBe(t.truss.rods.length)
      fig.rods.forEach((r, i) => expect(r.state, where(t)).toBe(Math.abs(x[i]) < 1e-9 ? 'null' : x[i] > 0 ? 'zug' : 'druck'))
      fig.table!.forEach((row, i) => expect(near(numberOf(row.tex), x[i]), `${where(t)} Stab ${i + 1}: ${row.tex}`).toBe(true))
      const known = new Set<number>()
      for (const s of fig.solve!) {
        if (s.node !== null) {
          const open = t.truss.rods.flatMap((r, i) => (r.includes(s.node!) && !known.has(i) ? [i] : []))
          expect(open.length, where(t)).toBeLessThanOrEqual(2)
          expect([...s.rods].sort((a, b) => a - b), where(t)).toEqual(open)
        }
        s.rods.forEach((r) => known.add(r))
      }
      expect(known.size, where(t)).toBe(t.truss.rods.length)
    }
  })

  it('Knotenbilder: alle Kräfte, Stäbe als Zug; falsche Bilder sind wirklich falsch', () => {
    for (const t of list())
      for (const s of t.steps.filter((x) => x.id.startsWith('bild-'))) {
        const node = Number(s.id.slice(5))
        const count = t.truss.rods.filter((r) => r.includes(node)).length + t.truss.supports.filter((x) => x.node === node).reduce((z, x) => z + (x.kind === 'fest' ? 2 : 1), 0) + t.loads.filter((l) => l.node === node).length
        for (const c of s.choices) {
          const f = c.statics!
          if (f.kind !== 'joint') throw new Error('kein Knotenbild')
          const ok = f.arrows.length === count && f.arrows.every((a) => !a.push)
          expect(ok, where(t)).toBe(c.correct)
        }
      }
  })

  it('Last zwischen den Knoten: gleiche Kraft, gleiches Moment', () => {
    let n = 0
    for (const t of tasksOf('knoten', 5).filter((x) => x.steps[0].id === 'aufteilen')) {
      const at = t.statics.rodLoads![0].at
      const total = t.loads.reduce((s, l) => s + ratToNumber(l.fy), 0)
      const given = Number(/F = (\d+)/.exec(t.instruction)![1])
      expect(-total, where(t)).toBeCloseTo(given, 9)
      expect(t.loads.reduce((s, l) => s + ratToNumber(l.fy) * t.truss.nodes[l.node].x, 0), where(t)).toBeCloseTo(total * at.x, 9)
      const vals = (c: Choice) => [...valuesOf(c.content).values()]
      for (const c of t.steps[0].choices) expect(vals(c).every((v, i) => near(v, -ratToNumber(t.loads[i].fy))), where(t)).toBe(c.correct)
      n++
    }
    expect(n).toBeGreaterThan(15)
  })

  it('größte Last: Stabkraft an der Grenze', () => {
    let n = 0
    for (const t of tasksOf('knoten', 5).filter((x) => x.steps.at(-1)!.id === 'grenze')) {
      const m = /Stab (\d+) hält höchstens \$(.+?)\$ (Zug|Druck)/.exec(t.instruction)!
      const S = forces(t.truss, t.loads)[Number(m[1]) - 1]
      expect(m[3], where(t)).toBe(S > 0 ? 'Zug' : 'Druck')
      for (const c of t.steps.at(-1)!.choices) expect(near(Math.abs(S) * [...valuesOf(c.content).values()][0], numberOf(m[2])), where(t)).toBe(c.correct)
      n++
    }
    expect(n).toBeGreaterThan(15)
  })

  it('frei: die Lösung zählt als richtig, jeder typische Fehler wird erkannt', () => {
    for (const level of LEVELS)
      for (const t of tasksOf('knoten', level).slice(0, 25)) {
        const free = prepareFachwerkFree(t.ref)
        const typed = (v: number, d: number | null) => (d === null ? `${v}` : v.toFixed(d)).replace('.', '{,}')
        const answer = t.answers.map((a) => typed(a.value, a.decimals))
        expect(free.instruction, where(t)).toBe(t.freeInstruction)
        expect(free.checkEntries!(answer.map((v) => [v])).kind, `${where(t)} ${answer.join(' ')}`).toBe('correct')
        const right = truth(t)
        t.answers.forEach((a, i) => {
          if (right.has(a.name)) expect(near(a.value, right.get(a.name)!), `${where(t)} ${a.name}`).toBe(true)
          a.wrongs.forEach((w) => {
            const entries = answer.map((v, j) => (j === i ? typed(w.value, 3) : v))
            const verdict = free.checkEntries!(entries.map((v) => [v]))
            expect(verdict.kind, `${where(t)} ${a.name} = ${w.value}`).not.toBe('correct')
          })
        })
      }
  })

  it('frei: genaue Werte mit Wurzel gelten als fertig', () => {
    const t = LEVELS.flatMap((l) => tasksOf('knoten', l)).find((x) => x.unit === 'kN' && x.answers.some((a) => a.surd))!
    const i = t.answers.findIndex((a) => a.surd)
    const exact = t.solution!.rods[Number(/\d+/.exec(t.answers[i].name)![0]) - 1]
    const num = `${exact.coef.n < 0n ? -exact.coef.n : exact.coef.n}\\sqrt{${exact.rad}}`
    const tex = `${exact.coef.n < 0n ? '-' : ''}${exact.coef.d === 1n ? num : `\\frac{${num}}{${exact.coef.d}}`}`
    const entries = t.answers.map((a, j) => (j === i ? tex : a.decimals === null ? `${a.value}`.replace('.', '{,}') : a.value.toFixed(a.decimals).replace('.', '{,}')))
    expect(prepareFachwerkFree(t.ref).checkEntries!(entries.map((v) => [v])).kind, tex).toBe('correct')
  })
})

// ---------------------------------------------------------------- Fehler, Karten, Auswahl, Abwechslung

const texts = (t: TrussTask): string[] => [
  t.instruction, t.note ?? '', t.resultText ?? '', t.freeInstruction ?? '',
  ...t.steps.flatMap((s) => [s.title, s.question, s.hint, s.explanation.detailed, s.explanation.short, ...[s.established ?? []].flat().map((e) => `$${e}$`), ...s.choices.flatMap((c) => [c.content, c.whyWrong?.detailed ?? '', c.whyWrong?.short ?? '', c.whyMissed?.detailed ?? ''])]),
]

describe('Fachwerke: Fehler, Karten, Auswahl', () => {
  it('jeder Fehler kommt vor, steht im Katalog und auf einer Karte', () => {
    const seen = new Set(FACHWERK_IDS.flatMap((b) => LEVELS.flatMap((l) => tasksOf(b, l, 150))).flatMap((t) => t.steps.flatMap((s) => s.choices.flatMap((c) => [c.errorRuleId, c.missedRuleId]))))
    const onCards = new Set(MECH_CARD_LIST.flatMap((c) => c.errors))
    const catalog = new Set(ERRORS_BY_COURSE['tm-fachwerk'].map((e) => e.id))
    for (const r of TRUSS_ERROR_RULES) {
      expect(seen.has(r.id), r.id).toBe(true)
      expect(onCards.has(r.id), r.id).toBe(true)
      expect(catalog.has(r.id), r.id).toBe(true)
      expect(() => katex.renderToString(r.wrongFormula, { throwOnError: true, strict: 'error' })).not.toThrow()
    }
    expect(catalog.size).toBe(TRUSS_ERROR_RULES.length)
    expect(ERRORS_BY_COURSE['tm-lager'].some((e) => e.id.startsWith('tm-fachwerk-'))).toBe(false)
  })

  it('Texte sind sauber und alle Formeln setzbar', () => {
    for (const b of FACHWERK_IDS)
      for (const level of LEVELS)
        for (const t of tasksOf(b, level).slice(0, 30))
          for (const s of texts(t)) {
            expect(s, where(t)).not.toMatch(/undefined|NaN|\[object|\f|\t/)
            expect((s.match(/\$/g) ?? []).length % 2, `${where(t)}: ${s}`).toBe(0)
            for (const m of s.matchAll(/\$([^$]+)\$/g)) expect(() => katex.renderToString(m[1], { throwOnError: true }), `${where(t)}: ${m[1]}`).not.toThrow()
            // außerhalb der Formeln kein LaTeX
            expect(s.replace(/\$[^$]*\$/g, ''), where(t)).not.toMatch(/\\[a-z]|[_^]\{/)
          }
  })

  it('Karten der Schritte gibt es', () => {
    const ids = new Set(CARDS.map((c) => c.id))
    for (const t of all()) for (const id of [...(t.cards ?? []), ...t.steps.flatMap((s) => s.cards ?? [])]) expect(ids.has(id), id).toBe(true)
  })

  it('Beispiele der Karten zeigen, was die Karte erklärt', () => {
    const examples = (id: string) =>
      MECH_CARD_LIST.find((c) => c.id === id)!.examples.map((e) => {
        if (!('mech' in e)) throw new Error('kein Beispiel der Mechanik')
        return buildFachwerkTask({ level: e.mech.level, seed: blockSeed(e.mech.block, e.mech.seed) })
      })
    expect(examples('tm-fachwerk').map((t) => countTruss(t.truss).f)).toEqual([0, -1])
    for (const t of examples('tm-fachwerk-beweglich')) expect(countTruss(t.truss).f === 0 && countTruss(t.truss).mobility > 0).toBe(true)
    expect(examples('tm-nullstab').every((t) => t.steps.some((s) => s.multi))).toBe(true)
    expect(examples('tm-knotenpunkt').at(-1)!.steps.at(-1)!.id).toBe('grenze')
    for (const t of examples('tm-fachwerk-last')) expect(t.steps[0].id).toBe('aufteilen')
  })

  it('Bausteine: jede Aufgabe liegt in einer spielbaren Menge, gezogen wird nur Angekreuztes', () => {
    for (const level of LEVELS) {
      const playable = new Set(FACHWERK_PLAYABLE_COMBOS[level].map((c) => c.split('+').sort().join('+')))
      for (const b of FACHWERK_IDS)
        for (const t of tasksOf(b, level)) {
          expect(playable.has([...t.blocks].sort().join('+')), where(t)).toBe(true)
          expect([...fachwerkBlocks(t.ref)]).toEqual([...t.blocks])
          expect(t.steps.some((s) => s.id === 'nullstaebe') && b === 'knoten', where(t)).toBe(b === 'knoten' && t.blocks.includes('nullstab'))
        }
      for (const b of FACHWERK_IDS) for (let i = 0; i < 20; i++) expect(fachwerkBlocks({ level, seed: nextFachwerkSeed(level, new Set([b])) })).toEqual([b])
    }
  })

  it('Abwechslung: je Baustein und Stufe viele Formen, keine zu oft', () => {
    for (const b of FACHWERK_IDS)
      for (const level of LEVELS) {
        const forms = new Map<string, number>()
        for (let i = 1; i <= 200; i++) {
          const f = fachwerkForm({ level, seed: blockSeed(b, i) })
          forms.set(f, (forms.get(f) ?? 0) + 1)
        }
        expect(forms.size, `${b} ${level}`).toBeGreaterThanOrEqual(100)
        expect(Math.max(...forms.values()), `${b} ${level}`).toBeLessThanOrEqual(6)
      }
  })
})
