import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { ERRORS_BY_COURSE } from '../errorCatalog.ts'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import { parseRichText } from '../explain/richText.ts'
import type { GuidedStep } from '../guided/types.ts'
import { LAGER_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { type Level, blockSeed, formatTaskNumber, parseTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { SWEEP_STEP, sceneFigure, sweepAt, sweepCurve, sweepLimit } from './ausnahmeScene.ts'
import { AUSNAHME_BLOCK, AUSNAHME_RULES, type AusnahmeTask, buildAusnahmeTask, farOf } from './ausnahmeTasks.ts'
import { MECH_ERROR_RULES } from './errorRules.ts'
import { buildMechTask, hasLagerFreeTask, mechTaskBlocks, nextLagerSeed, prepareLagerFree } from './mechEngine.ts'
import type { Pt } from './planar.ts'
import { type PlanarFigure, wobbleAt } from './planarFigure.ts'

// Baustein „Ausnahmewinkel“ (M11 Schritt 3c-3). Gegenprobe: Aus dem Bild bei einem beliebigen Winkel wird das volle
// Gleichgewichtssystem (drei Gleichungen je Teil, alle Lager- und Gelenkkräfte) mit Kommazahlen neu aufgestellt. Seine Determinante
// muss genau bei φ₀ das Vorzeichen wechseln bzw. null werden, seine Lösung die Stützkraft sein. Die angezeigten Matrizen,
// Determinanten und Terme liest ein kleiner Leser zurück; dazu Bedeutung gegen die Geometrie, freier Modus, Bilder, Fehler, Karten,
// Anschluss und Abwechslung.

const ref = (s: number) => ({ level: 5 as const, seed: blockSeed(AUSNAHME_BLOCK, s) })
const task = (s: number) => buildAusnahmeTask(ref(s))
const SAMPLE: AusnahmeTask[] = Array.from({ length: 300 }, (_, i) => task(i + 1))
const no = (t: AusnahmeTask) => formatTaskNumber(t.ref)
const step = (t: AusnahmeTask, id: string): GuidedStep => t.steps.find((s) => s.id === id)!
const right = (t: AusnahmeTask, id: string) => step(t, id).choices.find((c) => c.correct)!.content
const wrongs = (t: AusnahmeTask, id: string) => step(t, id).choices.filter((c) => !c.correct)
const close = (a: number, b: number, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))
const rad = (d: number) => (d * Math.PI) / 180

// ---------------------------------------------------------------- eigenes Gleichungssystem aus dem Bild

const on = (p: Pt, [a, b]: readonly [Pt, Pt]) => Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) < 1e-9 && (p.x - a.x) * (p.x - b.x) + (p.y - a.y) * (p.y - b.y) < 1e-9
type Force = { readonly name: string; readonly part: number; readonly at: Pt; readonly x: number; readonly y: number; readonly m?: number }

function forcesOf(t: AusnahmeTask, fig: PlanarFigure): Force[][] {
  const parts = t.solved.scene.parts
  const partOf = (p: Pt) => parts.findIndex((segs) => segs.some((s) => on(p, s)))
  const out: Force[][] = []
  for (const s of fig.supports) {
    const name = fig.points.find((p) => p.at.x === s.at.x && p.at.y === s.at.y)!.name
    const part = partOf(s.at)
    if (s.kind === 'pendel' || s.kind === 'seil') {
      const L = Math.hypot(s.anchor.x - s.at.x, s.anchor.y - s.at.y)
      out.push([{ name: `F_${name}`, part, at: s.at, x: (s.anchor.x - s.at.x) / L, y: (s.anchor.y - s.at.y) / L }])
    } else if (s.kind === 'los') out.push([{ name: `F_${name}`, part, at: s.at, x: Math.cos(rad(s.normal)), y: Math.sin(rad(s.normal)) }])
    else {
      out.push([{ name: `F_{${name}x}`, part, at: s.at, x: 1, y: 0 }], [{ name: `F_{${name}y}`, part, at: s.at, x: 0, y: 1 }])
      if (s.kind === 'einspannung') out.push([{ name: `M_${name}`, part, at: s.at, x: 0, y: 0, m: 1 }])
    }
  }
  for (const g of fig.hinges ?? [])
    for (const [x, y] of [[1, 0], [0, 1]])
      out.push([0, 1].map((part) => ({ name: x ? 'F_{Gx}' : 'F_{Gy}', part, at: g, x: part === 0 ? x : -x, y: part === 0 ? y : -y })))
  return out
}

// Gauß mit Zeilentausch: Determinante und Lösung
function gauss(A: number[][], b: number[]): { readonly det: number; readonly x: number[] } {
  const n = b.length
  const M = A.map((r, i) => [...r, b[i]])
  let det = 1
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    if (Math.abs(M[p][c]) < 1e-11) return { det: 0, x: [] }
    if (p !== c) {
      ;[M[p], M[c]] = [M[c], M[p]]
      det = -det
    }
    det *= M[c][c]
    for (let r = 0; r < n; r++) {
      if (r === c) continue
      const f = M[r][c] / M[c][c]
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]
    }
  }
  return { det, x: M.map((r, i) => r[n] / r[i]) }
}

// volles System beim Winkel deg (F = q_0 = a = 1); det und alle Kräfte nach Namen
function solveFull(t: AusnahmeTask, deg: number): { readonly det: number; readonly values: Map<string, number> } {
  const s = t.solved.scene
  const fig = sceneFigure(s, deg, null)
  const cols = forcesOf(t, fig)
  const n = 3 * s.parts.length
  expect(cols.length, no(t)).toBe(n)
  const col = (fs: readonly Force[]) => {
    const v = Array<number>(n).fill(0)
    for (const f of fs) {
      v[3 * f.part] += f.x
      v[3 * f.part + 1] += f.y
      v[3 * f.part + 2] += f.at.x * f.y - f.at.y * f.x + (f.m ?? 0)
    }
    return v
  }
  const loads: Force[] = []
  for (const l of fig.loads) {
    if (l.kind === 'force') {
      const k = Number(/^\d+/.exec(l.label)?.[0] ?? 1)
      loads.push({ name: '', part: s.load.part, at: l.at, x: k * Math.cos(rad(l.theta)), y: k * Math.sin(rad(l.theta)) })
    } else if (l.kind === 'line') {
      // in viele kleine Kräfte zerlegt
      const N = 100
      for (let i = 0; i < N; i++) loads.push({ name: '', part: s.load.part, at: { x: l.x1 + ((l.x2 - l.x1) * (i + 0.5)) / N, y: l.y }, x: 0, y: -(l.x2 - l.x1) / N })
    } else throw new Error(l.kind)
  }
  const C = cols.map(col)
  const b = col(loads).map((v) => -v)
  const g = gauss(Array.from({ length: n }, (_, r) => C.map((c) => c[r])), b)
  return { det: g.det, values: new Map(g.x.map((v, i) => [cols[i][0].name, v])) }
}

// ---------------------------------------------------------------- Leser für die angezeigten Terme (a, F, q_0, φ als Zahlen)

function read(tex: string, deg: number, a = 1): number {
  const js = tex
    .replace(/\\[td]?frac\{((?:[^{}]|\{[^{}]*\})*)\}\{((?:[^{}]|\{[^{}]*\})*)\}/g, '(($1)/($2))')
    .replace(/a\^\{(\d)\}/g, (_, k) => '*(a)'.repeat(Number(k)).slice(1))
    .replace(/\\sin\\varphi/g, '(S)')
    .replace(/\\cos\\varphi/g, '(C)')
    .replace(/q_0/g, '(Q)')
    .replace(/\bF\b|(?<=\d)F/g, '(Q)')
    .replace(/(?<![(\w])a(?!\w)|(?<=\d)a/g, '(a)')
    .replace(/\\,|\s/g, '')
    .replace(/(?<=[\d)])(?=\()/g, '*')
  if (!/^[\d()SCQa+\-*/.]+$/.test(js)) throw new Error(`nicht lesbar: ${tex} → ${js}`)
  return new Function('S', 'C', 'Q', 'a', `return ${js}`)(Math.sin(rad(deg)), Math.cos(rad(deg)), 1, a) as number
}
const strip = (content: string) => content.replace(/^\$|\$$/g, '')
const matrixOf = (content: string) => /\\begin\{pmatrix\}(.*)\\end\{pmatrix\}/.exec(content)![1].split('\\\\').map((r) => r.split('&').map((e) => e.trim()))
const evalMatrix = (content: string, deg: number, a = 1) => matrixOf(content).map((r) => r.map((e) => read(e, deg, a)))
const ANGLES = [7, 23, 41, 58, 79]
const far = (t: AusnahmeTask) => ANGLES.filter((d) => Math.abs(d - t.solved.angle.deg) > 3)

describe('Ausnahmewinkel: Rechnung', () => {
  it('die Determinante des vollen Systems ist genau bei φ₀ null, und sonst nirgends zwischen 0° und 90°', () => {
    for (const t of SAMPLE) {
      const d0 = t.solved.angle.deg
      const size = Math.max(...[0, 30, 60, 90].map((d) => Math.abs(solveFull(t, d).det)))
      expect(Math.abs(solveFull(t, d0).det) / size, no(t)).toBeLessThan(1e-9)
      const signs = Array.from({ length: 19 }, (_, i) => 5 * i)
        .filter((d) => Math.abs(d - d0) > 1e-6)
        .map((d) => ({ d, sign: Math.sign(solveFull(t, d).det) }))
      expect(signs.every((x) => x.sign !== 0), no(t)).toBe(true)
      expect(new Set(signs.filter((x) => x.d < d0).map((x) => x.sign)).size, no(t)).toBe(1)
      const above = new Set(signs.filter((x) => x.d > d0).map((x) => x.sign))
      if (d0 < 89) expect([...above], no(t)).toEqual([-signs[0].sign])
    }
  })

  it('angezeigte Matrix: Zeilen stimmen mit den Kräften aus dem Bild, mal Lösung gleich rechte Seite', () => {
    for (const t of SAMPLE)
      for (const deg of far(t)) {
        const K = evalMatrix(right(t, 'matrix'), deg)
        const sol = solveFull(t, deg).values
        const sys = t.solved.sys
        // die Gelenkkräfte stehen im vollen System positiv am Teil 0
        const sign = (name: string) => (name.startsWith('F_{G') && t.solved.scene.rot.part === 1 ? -1 : 1)
        const x = sys.cols.map((c) => sign(c.name) * sol.get(c.name)!)
        expect(x.every(Number.isFinite), no(t)).toBe(true)
        K.forEach((r, i) => expect(close(r.reduce((s, k, j) => s + k * x[j], 0), Number(sys.rhs[i].n) / Number(sys.rhs[i].d), 1e-6), `${no(t)} Zeile ${i} bei ${deg}`).toBe(true))
      }
  })

  it('angezeigte Determinante: gleich der Determinante der angezeigten Matrix, mit richtiger Hochzahl von a', () => {
    for (const t of SAMPLE)
      for (const a of [1, 1.7])
        for (const deg of far(t)) {
          const det = gauss(evalMatrix(right(t, 'matrix'), deg, a), Array(t.solved.sys.rows.length).fill(0)).det
          const shown = (c: string) => read(strip(c).replace('\\det K = ', ''), deg, a)
          expect(close(shown(right(t, 'det')), det, 1e-6), `${no(t)}: ${right(t, 'det')}`).toBe(true)
        }
  })

  it('Winkel: angezeigter Tangens und Grad stimmen, 90° nur bei drei Lagerkräften', () => {
    for (const t of SAMPLE) {
      const d0 = t.solved.angle.deg
      const c = right(t, 'winkel')
      if (d0 === 90) {
        expect(c).toBe('$\\cos\\varphi_0 = 0,\\ \\varphi_0 = 90^\\circ$')
        expect(t.solved.scene.kind).toBe('drei')
        continue
      }
      const m = /^\$\\tan\\varphi_0 = (.+?),\\ \\varphi_0 (?:=|\\approx) ([\d{},]+)\^\\circ\$$/.exec(c)!
      expect(close(read(m[1], 0), Math.tan(rad(d0)), 1e-9), `${no(t)}: ${c}`).toBe(true)
      expect(Math.abs(Number(m[2].replace('{,}', '.')) - d0), no(t)).toBeLessThanOrEqual(0.0501)
      expect(d0).toBeGreaterThan(11)
      expect(d0).toBeLessThan(79)
    }
  })

  it('Stützkraft: Term und Wert dicht daneben gegen die Lösung des vollen Systems; nahe φ₀ viel größer als weit weg', () => {
    for (const t of SAMPLE) {
      const F = `F_${t.solved.scene.rotName}`
      const term = strip(right(t, 'kraft')).replace(`${F}(\\varphi) = `, '')
      for (const deg of [...far(t), t.solved.near]) expect(close(read(term, deg), solveFull(t, deg).values.get(F)!, 1e-6), `${no(t)}: ${term} bei ${deg}`).toBe(true)
      const near = solveFull(t, t.solved.near).values.get(F)!
      const shown = Number(/\\approx (-?[\d{},]+)/.exec(right(t, 'nahe'))![1].replace('{,}', '.'))
      expect(Math.abs(shown - near), no(t)).toBeLessThanOrEqual(0.00501)
      const away = solveFull(t, farOf(t.solved)).values.get(F)!
      expect(Math.sign(away), no(t)).toBe(Math.sign(near))
      expect(Math.abs(near) / Math.abs(away), no(t)).toBeGreaterThan(2)
    }
  })

  it('der Ausnahmewinkel hängt nicht von der Last ab (rechte Seite nicht in K)', () => {
    for (const t of SAMPLE) expect(right(t, 'matrix'), no(t)).not.toMatch(/F|q_0/)
  })
})

describe('Ausnahmewinkel: Antworten', () => {
  it('vier verschiedene Antworten je Schritt, falsche nie gleichwertig, jede mit Fehler und Text', () => {
    for (const t of SAMPLE)
      for (const st of t.steps) {
        expect(st.choices.length, `${no(t)} ${st.id}`).toBe(4)
        expect(new Set(st.choices.map((c) => c.content)).size).toBe(4)
        expect(st.choices.filter((c) => c.correct).length).toBe(1)
        for (const c of st.choices.filter((x) => !x.correct)) {
          expect(c.errorRuleId, `${no(t)} ${st.id}`).toBeDefined()
          expect(c.whyWrong!.detailed.length).toBeGreaterThan(40)
        }
      }
    for (const t of SAMPLE) {
      const ds = far(t)
      const Kr = ds.map((d) => evalMatrix(right(t, 'matrix'), d))
      for (const c of wrongs(t, 'matrix')) {
        // auch keine Zeile nur mit umgedrehtem Vorzeichen
        const same = ds.every((d, i) =>
          evalMatrix(c.content, d).every((r, k) => r.every((v, j) => close(v, Kr[i][k][j])) || r.every((v, j) => close(v, -Kr[i][k][j]))),
        )
        expect(same, `${no(t)}: ${c.content}`).toBe(false)
      }
      const det = (c: string, d: number, a: number) => read(strip(c).replace('\\det K = ', ''), d, a)
      for (const c of wrongs(t, 'det')) expect(ds.every((d) => close(det(c.content, d, 1.7), det(right(t, 'det'), d, 1.7))), `${no(t)}: ${c.content}`).toBe(false)
      const F = `F_${t.solved.scene.rotName}(\\varphi) = `
      const term = (c: string, d: number) => read(strip(c).replace(F, ''), d)
      for (const c of wrongs(t, 'kraft')) expect(ds.every((d) => close(term(c.content, d), term(right(t, 'kraft'), d))), `${no(t)}: ${c.content}`).toBe(false)
      const num = (c: string) => Number(/\\approx (-?[\d{},]+)/.exec(c)![1].replace('{,}', '.'))
      for (const c of wrongs(t, 'nahe')) expect(Math.abs(num(c.content) - num(right(t, 'nahe'))), no(t)).toBeGreaterThan(0.01 * Math.abs(num(right(t, 'nahe'))))
      const deg = (c: string) => Number((/\\varphi_0 (?:=|\\approx) ([\d{},]+)\^/.exec(c)?.[1] ?? '-99').replace('{,}', '.'))
      for (const c of wrongs(t, 'winkel')) expect(Math.abs(deg(c.content) - t.solved.angle.deg), `${no(t)}: ${c.content}`).toBeGreaterThan(0.3)
    }
  })

  it('auch untereinander sind die falschen Antworten nicht gleichwertig; die Kraft mit umgedrehtem Vorzeichen ist immer „rechts“', () => {
    const value = (c: string) => Number(/\\approx (-?[\d{},]+)/.exec(c)![1].replace('{,}', '.'))
    for (const t of SAMPLE) {
      const ds = far(t)
      const pairs = (id: string, f: (c: string, d: number) => number) => {
        const vals = step(t, id).choices.map((c) => ds.map((d) => f(c.content, d)))
        vals.forEach((a, i) => vals.slice(i + 1).forEach((b) => expect(a.every((x, k) => close(x, b[k])), `${no(t)} ${id}`).toBe(false)))
      }
      const force = (c: string, d: number) => read(strip(c).replace(`F_${t.solved.scene.rotName}(\\varphi) = `, ''), d)
      pairs('det', (c, d) => read(strip(c).replace('\\det K = ', ''), d, 1.7))
      pairs('kraft', force)
      expect(new Set(step(t, 'nahe').choices.map((c) => value(c.content))).size, no(t)).toBe(4)
      for (const c of wrongs(t, 'kraft')) if (ds.every((d) => close(force(c.content, d), -force(right(t, 'kraft'), d)))) expect(c.errorRuleId, `${no(t)}: ${c.content}`).toBe('tm-ausnahme-rechts')
      for (const c of wrongs(t, 'nahe')) if (value(c.content) === -value(right(t, 'nahe'))) expect(c.errorRuleId, no(t)).toBe('tm-ausnahme-rechts')
      const f = t.answers[1]
      expect(f.wrongs.find((w) => close(w.value, -f.exact, 1e-9))?.rule, no(t)).toBe('tm-ausnahme-rechts')
    }
  })

  it('Texte passen zur Art: Hinweis und Warum bei zwei Teilen mit Gelenk eigen, ziehendes Loslager benannt', () => {
    const general = 'keine von ihnen einen Hebelarm'
    for (const t of SAMPLE) {
      const { kind, rot } = t.solved.scene
      const one = kind === 'fest' || kind === 'drei'
      const st = step(t, 'bedeutung')
      expect(st.hint.includes(general), no(t)).toBe(one)
      for (const c of st.choices) if (c.errorRuleId === 'tm-ausnahme-linie') expect(c.whyWrong!.detailed.includes(general), no(t)).toBe(one)
      if (kind === 'gekoppelt') for (const c of wrongs(t, 'start')) expect(c.whyWrong!.detailed, no(t)).not.toContain('andere Festlager')
      const pulls = rot.kind === 'los' && t.answers[1].exact < 0
      expect(step(t, 'nahe').explanation.detailed.includes('sogar ziehen'), no(t)).toBe(pulls)
      expect(step(t, 'nahe').explanation.detailed.includes('steht dann zwar'), no(t)).toBe(!pulls)
    }
  })

  it('Bedeutung: die richtige Aussage stimmt in der Geometrie, die falschen nicht', () => {
    const seen = new Set<string>()
    for (const t of SAMPLE) {
      const s = t.solved.scene
      const fig = sceneFigure(s, t.solved.angle.deg, null)
      const pt = (n: string) => fig.points.find((p) => p.name === n)!.at
      const fs = new Map(forcesOf(t, fig).flatMap((x) => x).map((f) => [f.name, f]))
      const through = (name: string, p: Pt) => {
        const f = fs.get(name)!
        return Math.abs((p.x - f.at.x) * f.y - (p.y - f.at.y) * f.x) < 1e-9
      }
      const parallel = (a: string, b: string) => Math.abs(fs.get(a)!.x * fs.get(b)!.y - fs.get(a)!.y * fs.get(b)!.x) < 1e-9
      const meet = (a: string, b: string): Pt => {
        const f = fs.get(a)!
        const g = fs.get(b)!
        const k = ((g.at.x - f.at.x) * g.y - (g.at.y - f.at.y) * g.x) / (f.x * g.y - f.y * g.x)
        return { x: f.at.x + k * f.x, y: f.at.y + k * f.y }
      }
      const F = `F_${s.rotName}`
      const load = s.load.kind === 'line' ? { x: (s.load.x1 + s.load.x2) / 2, y: s.load.y } : s.load.at
      const truth = (c: string): boolean => {
        const names = [...c.matchAll(/\$([^$]+)\$/g)].map((m) => m[1])
        let kind = ''
        let ok: boolean
        if (c.includes('wird null')) [kind, ok] = ['null', false]
        else if (c.includes('durch die Mitte der Streckenlast') || c.includes('Angriffspunkt der Last')) [kind, ok] = ['last', through(F, load)]
        else if (c.includes('senkrecht auf der Strecke')) {
          const [a, b] = [pt(names[1]), pt(names[2])]
          const f = fs.get(F)!
          ;[kind, ok] = ['senkrecht', Math.abs(f.x * (b.x - a.x) + f.y * (b.y - a.y)) < 1e-9]
        } else if (/geht durch/.test(c)) [kind, ok] = ['durch', through(names[0], pt(names[1]))]
        else if (c.startsWith('Alle drei Lagerkräfte sind parallel')) {
          const all = [...fs.keys()]
          ;[kind, ok] = ['alle parallel', all.length === 3 && all.every((n) => parallel(all[0], n))]
        } else if (c.includes('sind parallel')) [kind, ok] = ['zwei parallel', parallel(names[0], names[1])]
        else if (c.includes('treffen sich in einem Punkt')) {
          expect(names.length).toBe(3)
          ;[kind, ok] = ['punkt', !parallel(names[0], names[1]) && through(names[2], meet(names[0], names[1]))]
        } else if (c.includes('liegen auf einer Geraden')) {
          const [a, g, f1, f2] = names
          const q = meet(f1, f2)
          const A = pt(a)
          const G = pt(g)
          ;[kind, ok] = ['gerade', Math.abs((G.x - A.x) * (q.y - A.y) - (G.y - A.y) * (q.x - A.x)) < 1e-6]
        } else throw new Error(c)
        seen.add(kind)
        return ok
      }
      for (const c of step(t, 'bedeutung').choices) expect(truth(c.content), `${no(t)}: ${c.content}`).toBe(c.correct)
    }
    expect([...seen].sort()).toEqual(['alle parallel', 'durch', 'gerade', 'last', 'null', 'punkt', 'senkrecht', 'zwei parallel'])
  })

  it('womit anfangen: nur im richtigen Körper bzw. in den richtigen Gleichungen stehen genau so viele Unbekannte wie Gleichungen', () => {
    let count = 0
    for (const t of SAMPLE) {
      const s = t.solved.scene
      expect(t.steps.some((x) => x.id === 'start'), no(t)).toBe(s.hinge !== null)
      if (!s.hinge) continue
      count++
      const cols = forcesOf(t, sceneFigure(s, t.solved.shown, null))
      const center = (i: number) => s.parts[i].flat().reduce((m, p) => m + p.x, 0) / (2 * s.parts[i].length)
      const partOf = (word: string) => ((center(0) < center(1)) === (word === 'linken') ? 0 : 1)
      if (s.kind === 'haengt') {
        for (const c of step(t, 'start').choices) {
          const m = /^am (linken|rechten) Teil allein$/.exec(c.content)
          const n = m ? cols.filter((f) => f.some((x) => x.part === partOf(m[1]))).length : c.content === 'am ganzen Tragwerk' ? cols.filter((f) => f.length === 1).length : 6
          expect(n === 3, `${no(t)}: ${c.content}`).toBe(c.correct)
        }
        continue
      }
      const want = t.solved.sys.cols.map((c) => c.name)
      const at = (n: string): Pt => sceneFigure(s, 45, null).points.find((p) => p.name === n)!.at
      const inEq = (text: string): string[] => {
        const body = text.includes('ganzen') ? null : partOf(/am (linken|rechten) Teil/.exec(text)![1])
        const fs = body === null ? cols.filter((f) => f.length === 1).map((f) => f[0]) : cols.flatMap((f) => f.filter((x) => x.part === body))
        const m = /M\^\{\((.)\)\}/.exec(text)
        return fs
          .filter((f) => {
            if (!m) return Math.abs(text.includes('F_x') ? f.x : f.y) > 1e-9
            const p = at(m[1])
            return Math.abs((f.at.x - p.x) * f.y - (f.at.y - p.y) * f.x) > 1e-9
          })
          .map((f) => f.name)
      }
      for (const c of step(t, 'start').choices) {
        const only = c.content.split(' und ').every((e) => inEq(e).every((n) => want.includes(n)))
        expect(only, `${no(t)}: ${c.content}`).toBe(c.correct)
      }
    }
    expect(count).toBeGreaterThan(80)
  })

  it('alle Formeln lassen sich setzen, nirgends steht undefined, NaN oder ein Steuerzeichen', () => {
    const done = new Set<string>()
    for (const t of SAMPLE.slice(0, 150)) {
      const texts = [t.instruction, t.freeInstruction, t.note!, t.resultText!, t.resultNote!, t.resultQuestion!]
      const formulas: string[] = t.answers.flatMap((a) => [a.name, a.unit === '^\\circ' ? '1^\\circ' : a.unit])
      for (const st of t.steps) {
        texts.push(st.question, st.hint, st.explanation.detailed, st.explanation.short, ...st.choices.flatMap((c) => [c.content, c.whyWrong?.detailed ?? '', c.whyWrong?.short ?? '']))
        formulas.push(...[st.established ?? []].flat())
      }
      for (const d of [0, 20, t.solved.angle.deg]) {
        const s = sweepAt(t.resultAngle, d)
        formulas.push(...s.lines)
        texts.push(s.words)
      }
      for (const x of texts) {
        expect(x, no(t)).not.toMatch(/undefined|NaN|Infinity|[\t\f\r\v]/)
        for (const p of parseRichText(x).flat()) if ('kind' in p && p.kind === 'math') formulas.push(p.latex)
      }
      for (const tex of formulas) {
        if (done.has(tex)) continue
        done.add(tex)
        expect(tex).not.toMatch(/undefined|NaN|Infinity/)
        expect(() => katex.renderToString(tex, { throwOnError: true, strict: 'error' }), `${no(t)}: ${tex}`).not.toThrow()
      }
    }
    expect(done.size).toBeGreaterThan(500)
  })

  it('Erklärungen der falschen Antworten verraten das Ergebnis nicht', () => {
    for (const t of SAMPLE) for (const st of t.steps) for (const c of st.choices) if (c.whyWrong) expect(c.whyWrong.detailed.includes(strip(st.choices.find((x) => x.correct)!.content)), `${no(t)} ${st.id}`).toBe(false)
  })
})

describe('Ausnahmewinkel: freier Modus', () => {
  const entry = (v: number) => v.toFixed(2).replace('.', '{,}')
  it('richtige Werte werden erkannt, auch genauer und mit etwas Rundung; typische Fehler mit ihrem Text', () => {
    for (const t of SAMPLE.slice(0, 150)) {
      const free = prepareLagerFree(t.ref)
      expect(free.instruction).toBe(t.freeInstruction)
      const [w, f] = t.answers
      const full = solveFull(t, t.solved.near).values.get(`F_${t.solved.scene.rotName}`)!
      expect(close(f.exact, full, 1e-6), no(t)).toBe(true)
      expect(close(w.exact, t.solved.angle.deg), no(t)).toBe(true)
      expect(free.checkEntries!([[entry(w.value)], [entry(f.value)]]).kind, no(t)).toBe('correct')
      expect(free.checkEntries!([[w.exact.toFixed(3).replace('.', '{,}')], [full.toFixed(4).replace('.', '{,}')]]).kind, no(t)).toBe('correct')
      expect(w.wrongs.length, no(t)).toBeGreaterThanOrEqual(2)
      expect(f.wrongs.length, no(t)).toBeGreaterThanOrEqual(3)
      for (const x of w.wrongs) expect(free.checkEntries!([[entry(x.value)], [entry(f.value)]]), `${no(t)} ${x.rule}`).toMatchObject({ kind: 'wrong', error: { id: x.rule } })
      for (const x of f.wrongs) expect(free.checkEntries!([[entry(w.value)], [entry(x.value)]]), `${no(t)} ${x.rule}`).toMatchObject({ kind: 'wrong', error: { id: x.rule } })
    }
  })
})

describe('Ausnahmewinkel: Bilder', () => {
  it('das Bild der Aufgabe zeigt φ ohne Zahl, weit weg vom Ausnahmewinkel', () => {
    for (const t of SAMPLE) {
      const json = JSON.stringify(t.statics)
      expect(json).toContain('\\\\varphi')
      expect(json).not.toContain('\\\\varphi_0')
      expect(Math.abs(t.solved.shown - t.solved.angle.deg), no(t)).toBeGreaterThanOrEqual(15)
      expect(t.statics.wobble).toBeUndefined()
      expect(t.statics.guides).toBeUndefined()
      expect(t.statics.points.map((p) => p.name).sort()).toEqual([...t.solved.scene.fixedNames, t.solved.scene.rotName, ...(t.solved.scene.hinge ? ['G'] : [])].sort())
    }
  })

  it('„So wackelt es“ beim Ausnahmewinkel: starre Teile, kleine Bewegung hält jedes Lager', () => {
    for (const t of SAMPLE) {
      const fig = t.resultStatics
      const w = fig.wobble!
      const s = t.solved.scene
      const e = 1e-4
      let moved = 0
      const move = (part: number, p: Pt) => {
        const q = wobbleAt(w.parts[part], p, e)
        moved = Math.max(moved, Math.hypot(q.x - p.x, q.y - p.y) / e)
        return { x: (q.x - p.x) / e, y: (q.y - p.y) / e }
      }
      s.parts.forEach((segs, i) => segs.forEach(([a, b]) => [a, b].forEach((p) => move(i, p))))
      expect(moved, no(t)).toBeGreaterThan(0.01)
      for (const fs of forcesOf(t, fig)) {
        const work = fs.reduce((sum, f) => {
          if (f.m) return sum + (w.parts[f.part].pole ? w.parts[f.part].turn : 0)
          const d = move(f.part, f.at)
          return sum + d.x * f.x + d.y * f.y
        }, 0)
        expect(Math.abs(work), `${no(t)} ${fs[0].name}`).toBeLessThan(1e-3)
      }
      expect(fig.guides!.length).toBeGreaterThan(0)
    }
  })

  it('Freikörperbild zum Gleichungssystem: genau die Unbekannten, am eingehängten Teil nur dieses', () => {
    for (const t of SAMPLE) {
      const fig = step(t, 'matrix').statics as PlanarFigure
      const names = fig.reactions!.map((r) => r.label)
      const s = t.solved.scene
      for (const c of t.solved.sys.cols) expect(names, no(t)).toContain(c.name)
      expect(names.length).toBe(s.kind === 'gekoppelt' ? 4 : 3)
      expect(fig.members.length).toBe(s.kind === 'haengt' ? s.parts[s.rot.part].length : s.parts.flat().length)
      expect(fig.supports).toEqual([])
      const rot = fig.reactions!.find((r) => r.label === `F_${s.rotName}`)!
      const at = solveFull(t, t.solved.shown)
      expect(at.det).not.toBe(0)
      const own = forcesOf(t, t.statics).flat().find((f) => f.name === rot.label)!
      expect(close(Math.cos(rad(rot.theta)), own.x, 1e-9) && close(Math.sin(rad(rot.theta)), own.y, 1e-9), no(t)).toBe(true)
    }
  })

  it('Stütze drehen: Kraft wie im vollen System, φ₀ rastet ein, Kurve im Ausschnitt und auf beiden Seiten', () => {
    for (const t of SAMPLE.slice(0, 120)) {
      const w = t.resultAngle
      const d0 = t.solved.angle.deg
      for (const d of [0, 20, 50, 90].filter((x) => Math.abs(x - d0) > 1)) {
        const s = sweepAt(w, d)
        expect(s.hit).toBe(false)
        expect(close(s.force!, solveFull(t, d).values.get(w.name)!, 1e-6), no(t)).toBe(true)
      }
      const hits = Array.from({ length: 90 / SWEEP_STEP + 1 }, (_, i) => i * SWEEP_STEP).filter((d) => sweepAt(w, d).hit)
      expect(hits.length, no(t)).toBeGreaterThanOrEqual(1)
      expect(hits.length).toBeLessThanOrEqual(2)
      expect(sweepAt(w, hits[0]).deg).toBe(d0)
      const curve = sweepCurve(w)
      const limit = sweepLimit(w)
      expect(curve.length, no(t)).toBe(d0 > 89 ? 1 : 2)
      for (const b of curve) {
        const peak = Math.max(...b.map(([, f]) => Math.abs(f)))
        expect(peak, no(t)).toBeLessThanOrEqual(limit)
        expect(peak, no(t)).toBeGreaterThan(0.9 * limit)
        expect(b.length).toBeGreaterThan(20)
      }
      expect(curve[0][0][0]).toBe(0)
    }
  })
})

describe('Ausnahmewinkel: Anschluss', () => {
  it('jeder Fehler kommt vor und steht mit setzbarem Katalogbeispiel auf der Karte und im Katalog', () => {
    const used = new Set<string>()
    for (let s = 1; s <= 600; s++) for (const st of task(s).steps) for (const c of st.choices) if (c.errorRuleId) used.add(c.errorRuleId)
    expect([...used].sort()).toEqual([...AUSNAHME_RULES, 'tm-gelenk-system'].sort())
    const card = MECH_CARD_LIST.find((c) => c.id === 'tm-ausnahmewinkel')!
    expect([...card.errors].sort()).toEqual([...AUSNAHME_RULES].sort())
    expect(MECH_ERROR_RULES.filter((r) => r.id.startsWith('tm-ausnahme-')).map((r) => r.id).sort()).toEqual([...AUSNAHME_RULES].sort())
    for (const r of MECH_ERROR_RULES.filter((x) => x.id.startsWith('tm-ausnahme-'))) expect(() => katex.renderToString(r.wrongFormula, { throwOnError: true, strict: 'error' }), r.id).not.toThrow()
    for (const id of AUSNAHME_RULES) expect(ERRORS_BY_COURSE['tm-lager'].map((e) => e.id)).toContain(id)
    for (const t of SAMPLE) for (const c of t.cards) expect(MECH_CARD_LIST.some((x) => x.id === c), c).toBe(true)
    // Beispiele der Karte: ein Festlager, drei Lagerkräfte, zwei Teile
    const kinds = card.examples.map((e) => ('mech' in e ? task(e.mech.seed).solved.scene.kind : ''))
    expect(kinds).toEqual(['fest', 'drei', 'gekoppelt'])
  })

  it('nur in Stufe 5, immer allein, Nummern lesbar, frei spielbar, gezogen nur wenn angekreuzt', () => {
    for (const level of [1, 2, 3, 4, 5] as Level[]) expect(LAGER_PLAYABLE_COMBOS[level].includes(AUSNAHME_BLOCK)).toBe(level === 5)
    expect(LAGER_PLAYABLE_COMBOS[5].filter((c) => c.includes(AUSNAHME_BLOCK))).toEqual([AUSNAHME_BLOCK])
    const t = buildMechTask(ref(7))
    expect(t).toBe(task(7))
    expect(formatTaskNumber(t.ref)).toBe('ausnahmewinkel.5-7')
    expect(parseTaskNumber('ausnahmewinkel.5-7')).toEqual(ref(7))
    expect(mechTaskBlocks(ref(7))).toEqual([AUSNAHME_BLOCK])
    expect(hasLagerFreeTask(ref(7))).toBe(true)
    for (let i = 0; i < 20; i++) expect(mechTaskBlocks({ level: 5, seed: nextLagerSeed(5, new Set([AUSNAHME_BLOCK])) })).toEqual([AUSNAHME_BLOCK])
    for (let i = 0; i < 20; i++) expect(mechTaskBlocks({ level: 5, seed: nextLagerSeed(5, new Set(['einzelkraft'])) })).not.toContain(AUSNAHME_BLOCK)
    for (let i = 0; i < 20; i++) expect(mechTaskBlocks({ level: 4, seed: nextLagerSeed(4) })).not.toContain(AUSNAHME_BLOCK)
  })

  it('jede Art kommt oft genug vor, auch gespiegelt, mit Stütze und Loslager, und der Fall 90°', () => {
    const count = (f: (t: AusnahmeTask) => boolean) => SAMPLE.filter(f).length / SAMPLE.length
    for (const kind of ['fest', 'drei', 'haengt', 'gekoppelt']) expect(count((t) => t.solved.scene.kind === kind), kind).toBeGreaterThan(0.13)
    expect(count((t) => t.solved.scene.rot.kind === 'los')).toBeGreaterThan(0.15)
    expect(count((t) => t.solved.scene.mirrored)).toBeGreaterThan(0.35)
    expect(count((t) => t.solved.scene.load.kind === 'line')).toBeGreaterThan(0.08)
    expect(count((t) => t.solved.angle.deg === 90)).toBeGreaterThan(0.005)
  })

  it('Abwechslung: mindestens 100 Formen unter 200, keine über 3 %; kein Winkel zu oft', () => {
    const stats = varietyStats(SAMPLE.slice(0, 200).map((t) => t.form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
    const by = new Map<number, number>()
    for (const t of SAMPLE) by.set(t.solved.angle.deg, (by.get(t.solved.angle.deg) ?? 0) + 1)
    expect(Math.max(...by.values()) / SAMPLE.length).toBeLessThan(0.3)
  })
})
