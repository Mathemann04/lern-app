import { describe, expect, it } from 'vitest'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import { FREI_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { type Level, blockSeed, formatTaskNumber, parseTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { MECH_ERROR_RULES } from './errorRules.ts'
import type { Joint } from './freeBody.ts'
import type { PairLink } from './freeBodyPair.ts'
import { buildMechTask, hasFreiFreeTask, nextFreiSeed } from './mechEngine.ts'
import type { Pt } from './planar.ts'
import { thingExtent } from './thingFigure.ts'
import { CARD_MODELL_TEILE, MODELL_PARTS_RULES, type MVariant, PARTS_THINGS_AT, type PartsThingTask, buildPartsThingTask } from './thingParts.ts'
import { MODELL_BLOCK, MODELL_RULES } from './thingTasks.ts'

// „Vom echten Ding zum Modell“, Stufen 4 und 5 (M11 Schritt 2d-2a): Gleichgewicht aller Teile mit eigener Rechnung (Lagertabelle,
// Gelenk gegengleich, Seil zieht, Berührung drückt, Rollen tragen), Bild des Dings gegen das Modell, jedes falsche Modell
// nachgerechnet (beweglich, unbestimmt, ohne Gleichgewicht, gegen seine Regeln oder mit anderen Lagerkräften), Fehler, Karte,
// Abwechslung.

const LEVELS: readonly Level[] = [4, 5]
const task = (level: Level, s: number) => buildPartsThingTask({ level, seed: blockSeed(MODELL_BLOCK, s) })
const SAMPLE: PartsThingTask[] = LEVELS.flatMap((level) => Array.from({ length: 150 }, (_, i) => task(level, i + 1)))
const where = (t: PartsThingTask) => formatTaskNumber(t.ref)
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps
const same = (a: Pt, b: Pt) => near(a.x, b.x) && near(a.y, b.y)
const rad = (d: number) => (d * Math.PI) / 180

// ---------------------------------------------------------------- eigene Rechnung: alle Teile im Gleichgewicht

// Unbekannte als Einheitskraft bzw. Moment je Teil (body), mit dem Vorzeichen, mit dem sie dort wirkt
type Act = { readonly body: number; readonly at: Pt; readonly ux: number; readonly uy: number; readonly m: number }
type Unknown = { readonly acts: readonly Act[]; readonly kind: 'lager' | 'druck' | 'zug' | 'frei'; readonly joint: Joint | null }

function unknownsOf(v: MVariant, bodyOf: (part: number) => number): Unknown[] {
  const out: Unknown[] = []
  for (const { joint: j, part } of v.joints) {
    const body = bodyOf(part)
    const f = (ux: number, uy: number, kind: Unknown['kind'] = 'lager'): Unknown => ({ acts: [{ body, at: j.at, ux, uy, m: 0 }], kind, joint: j })
    if (j.kind === 'fest') out.push(f(1, 0), f(0, 1))
    else if (j.kind === 'einspannung') out.push(f(1, 0), f(0, 1), { acts: [{ body, at: j.at, ux: 0, uy: 0, m: 1 }], kind: 'lager', joint: j })
    else if (j.kind === 'kontakt') out.push(f(Math.cos(rad(j.dir.theta)), Math.sin(rad(j.dir.theta)), 'druck'))
    else if (j.kind === 'los') out.push(f(Math.cos(rad(j.dir.theta)), Math.sin(rad(j.dir.theta))))
    else throw new Error(`Lager ${j.kind} hier nicht erwartet`)
  }
  for (const l of v.links) out.push(...linkUnknowns(l, bodyOf))
  return out
}

function linkUnknowns(l: PairLink, bodyOf: (part: number) => number): Unknown[] {
  const [b0, b1] = [bodyOf(0), bodyOf(1)]
  if (l.kind === 'gelenk')
    return [
      { acts: [{ body: b0, at: l.at, ux: 1, uy: 0, m: 0 }, { body: b1, at: l.at, ux: -1, uy: 0, m: 0 }], kind: 'frei', joint: null },
      { acts: [{ body: b0, at: l.at, ux: 0, uy: 1, m: 0 }, { body: b1, at: l.at, ux: 0, uy: -1, m: 0 }], kind: 'frei', joint: null },
    ]
  if (l.kind === 'seil') {
    const L = Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y)
    const ux = (l.b.x - l.a.x) / L
    const uy = (l.b.y - l.a.y) / L
    // zieht Teil 0 zu b hin und Teil 1 zu a hin
    return [{ acts: [{ body: b0, at: l.a, ux, uy, m: 0 }, { body: b1, at: l.b, ux: -ux, uy: -uy, m: 0 }], kind: 'zug', joint: null }]
  }
  // Berührung: drückt Teil 1 in Richtung theta, Teil 0 entgegen
  const ux = Math.cos(rad(l.theta))
  const uy = Math.sin(rad(l.theta))
  return [{ acts: [{ body: b1, at: l.at, ux, uy, m: 0 }, { body: b0, at: l.at, ux: -ux, uy: -uy, m: 0 }], kind: 'druck', joint: null }]
}

// Lasten je Teil: Summe Fx, Fy und Moment um den Ursprung
function loadRhs(v: MVariant, bodies: number, bodyOf: (part: number) => number): number[] {
  const rhs = new Array<number>(3 * bodies).fill(0)
  for (const { load: l, part } of v.loads) {
    const b = bodyOf(part)
    if (l.kind !== 'force') throw new Error('nur Einzelkräfte erwartet')
    const fx = l.magnitude * Math.cos(rad(l.dir.theta))
    const fy = l.magnitude * Math.sin(rad(l.dir.theta))
    rhs[3 * b] -= fx
    rhs[3 * b + 1] -= fy
    rhs[3 * b + 2] -= l.at.x * fy - l.at.y * fx
  }
  return rhs
}

// Gleichungen mit Gauß (Spalten normiert): null, wenn nicht eindeutig lösbar (unbestimmt) oder ohne Gleichgewicht. free: Zahl der
// Gleichungen, die keine Unbekannte festlegt (Gleichungen minus Rang): 0, wenn das Modell unverschieblich ist; die Stehleiter auf
// glattem Boden hat 1 (sie könnte waagrecht gleiten, unter senkrechten Lasten bleibt sie stehen), zwei Walzen haben 2 (sie könnten
// sich drehen, alle Kräfte gehen durch die Mittelpunkte)
function solveModel(v: MVariant): { readonly us: Unknown[]; readonly values: number[]; readonly free: number } | null {
  const rigid = v.rigid !== null
  const bodies = rigid ? 1 : 2
  const bodyOf = (part: number) => (rigid ? 0 : part)
  const us = unknownsOf(v, bodyOf)
  const rows = 3 * bodies
  const A = Array.from({ length: rows }, () => new Array<number>(us.length).fill(0))
  us.forEach((u, c) => {
    for (const a of u.acts) {
      A[3 * a.body][c] += a.ux
      A[3 * a.body + 1][c] += a.uy
      A[3 * a.body + 2][c] += a.at.x * a.uy - a.at.y * a.ux + a.m
    }
  })
  const b = loadRhs(v, bodies, bodyOf)
  const norms = us.map((_, c) => Math.hypot(...A.map((r) => r[c])))
  if (norms.some((n) => n < 1e-9)) return null
  const M = A.map((r, i) => [...r.map((x, c) => x / norms[c]), b[i]])
  const n = us.length
  const pivots: number[] = []
  let row = 0
  for (let c = 0; c < n && row < rows; c++) {
    let p = row
    for (let r = row + 1; r < rows; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    if (Math.abs(M[p][c]) < 1e-7) continue
    ;[M[row], M[p]] = [M[p], M[row]]
    for (let r = 0; r < rows; r++) {
      if (r === row) continue
      const k = M[r][c] / M[row][c]
      for (let j = c; j <= n; j++) M[r][j] -= k * M[row][j]
    }
    pivots.push(c)
    row++
  }
  if (pivots.length < n) return null
  // Rest der übrigen Gleichungen: die Koordinaten sind auf 10⁻⁶ m gerundet
  for (let r = row; r < rows; r++) if (Math.abs(M[r][n]) > 1e-4) return null
  const values = new Array<number>(n).fill(0)
  pivots.forEach((c, r) => (values[c] = M[r][n] / M[r][c] / norms[c]))
  return { us, values, free: rows - n }
}

// Lagerkräfte (nur die Lager) je Stelle als Kraft und Moment; null, wenn nicht lösbar oder eine Regel gebrochen ist; free wie oben
function reactions(v: MVariant): { readonly map: Map<string, readonly [number, number, number]>; readonly free: number } | null {
  const sol = solveModel(v)
  if (!sol) return null
  const out = new Map<string, readonly [number, number, number]>()
  for (let i = 0; i < sol.us.length; i++) {
    const u = sol.us[i]
    const x = sol.values[i]
    if ((u.kind === 'druck' || u.kind === 'zug') && x < -1e-9) return null
    if (!u.joint) continue
    const a = u.acts[0]
    const key = `${Math.round(a.at.x * 1000)},${Math.round(a.at.y * 1000)}`
    const r = out.get(key) ?? [0, 0, 0]
    out.set(key, [r[0] + x * a.ux, r[1] + x * a.uy, r[2] + x * a.m])
  }
  return { map: out, free: sol.free }
}

// gleichwertig: genauso verschieblich (ein bewegliches Modell ist falsch, auch wenn die Zahlen zufällig passen, wie in Schritt
// 2d-1) und dieselben Kräfte und Momente an denselben Stellen
function sameReactions(r: NonNullable<ReturnType<typeof reactions>>, s: NonNullable<ReturnType<typeof reactions>>): boolean {
  if (r.free !== s.free) return false
  const [p, q] = [r.map, s.map]
  for (const k of new Set([...p.keys(), ...q.keys()])) {
    const a = p.get(k) ?? [0, 0, 0]
    const b = q.get(k) ?? [0, 0, 0]
    if (a.some((x, i) => Math.abs(x - b[i]) > 1e-6)) return false
  }
  return true
}

const rollersAt = (t: PartsThingTask, p: Pt) => t.statics.items.some((it) => it.kind === 'rollers' && same(it.at, p))

describe('Dinge aus mehreren Teilen: das richtige Modell', () => {
  it('ist statisch bestimmt und im Gleichgewicht: Seil zieht, glatte Flächen und Rollen drücken', () => {
    for (const t of SAMPLE) {
      const sol = solveModel(t.right)
      expect(sol, where(t)).not.toBeNull()
      // unverschieblich; nur die Stehleiter könnte waagrecht gleiten, nur Rohre sich drehen (unter diesen Lasten ohne Folgen)
      expect(sol!.free, where(t)).toBe(t.thing.id === 'stehleiter' ? 1 : t.thing.id === 'rohre' ? 2 : 0)
      sol!.us.forEach((u, i) => {
        const x = sol!.values[i]
        if (u.kind === 'druck' || u.kind === 'zug') expect(x, `${where(t)} ${u.kind}`).toBeGreaterThan(0.1)
        if (u.joint?.kind === 'los' && rollersAt(t, u.joint.at)) expect(x, `${where(t)} Rollen ${u.joint.name}`).toBeGreaterThan(0.1)
      })
    }
  })

  it('Lager und Lasten liegen auf ihrem Teil, auch die verschobenen Lasten der falschen Modelle', () => {
    const onSeg = (p: Pt, [a, b]: readonly [Pt, Pt]) => {
      const L = Math.hypot(b.x - a.x, b.y - a.y)
      const cross = Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / L
      const dot = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L
      return cross < 1e-6 && dot > -1e-6 && dot < L + 1e-6
    }
    for (const t of SAMPLE) {
      const segs = (k: number) => (t.model.kind === 'parts' ? t.model.scene.parts[k] : t.model.scene.segs[k])
      const disc = (k: number) => (t.model.kind === 'pair' ? t.model.scene.discs[k] : null)
      const onPart = (p: Pt, k: number) => segs(k).some((s) => onSeg(p, s)) || (disc(k) !== null && Math.hypot(p.x - disc(k)!.c.x, p.y - disc(k)!.c.y) <= disc(k)!.r + 1e-6)
      for (const { joint, part } of t.right.joints) expect(onPart(joint.at, part), `${where(t)} ${joint.name}`).toBe(true)
      for (const l of t.thing.loads) {
        if (l.load.kind !== 'force') continue
        expect(onPart(l.load.at, l.part), `${where(t)} ${l.load.name}`).toBe(true)
        for (const p of l.elsewhere) {
          expect(onPart(p, l.part), `${where(t)} ${l.load.name} verschoben`).toBe(true)
          // nicht auf einem Lager oder einer Verbindung (am Rohr: das Gewicht nur neben dem Mittelpunkt, darum weniger Abstand)
          const gap = disc(l.part) !== null ? 0.2 : 0.5
          expect(t.statics.spots.every((s) => Math.hypot(s.at.x - p.x, s.at.y - p.y) >= gap - 1e-9), `${where(t)} ${l.load.name} verschoben, Abstand`).toBe(true)
        }
      }
    }
  })

  it('stimmt mit der Szene des Freischneidens überein (Lager, Lasten, Verbindungen), Teil 0 links bzw. unten', () => {
    for (const t of SAMPLE) {
      const s = t.model.scene
      expect(s.joints.map((j) => j.name), where(t)).toEqual(t.right.joints.map((j) => j.joint.name))
      expect(s.jointPart, where(t)).toEqual(t.right.joints.map((j) => j.part))
      expect(s.loads, where(t)).toEqual(t.right.loads.map((l) => l.load))
      if (t.model.kind === 'parts') {
        const hinge = t.right.links[0]
        expect(hinge.kind === 'gelenk' && same(hinge.at, t.model.scene.hinge), where(t)).toBe(true)
        const xs = (k: 0 | 1) => (t.model.kind === 'parts' ? t.model.scene.parts[k].flatMap(([a, b]) => [a.x, b.x]) : [])
        expect(Math.min(...xs(0)), where(t)).toBeLessThan(Math.min(...xs(1)))
      } else {
        expect(t.model.scene.links, where(t)).toEqual(t.right.links)
        if (t.model.scene.plan === 'walzen') expect(t.model.scene.discs[0]!.c.y, where(t)).toBeLessThan(t.model.scene.discs[1]!.c.y)
      }
      // Namen der Lager von links nach rechts (Rohre: A Boden, B Wand unten, D Wand oben)
      if (t.thing.id !== 'rohre') {
        const order = [...t.right.joints].sort((p, q) => p.joint.at.x - q.joint.at.x || p.joint.at.y - q.joint.at.y).map((j) => j.joint.name)
        expect(order.join(''), where(t)).toBe('ABC'.slice(0, order.length))
      } else expect(t.right.joints.map((j) => j.joint.name), where(t)).toEqual(['A', 'B', 'D'])
    }
  })
})

// ---------------------------------------------------------------- Bild des Dings gegen das Modell

describe('Dinge aus mehreren Teilen: Bild des Dings', () => {
  it('jedes Lager und jede Verbindung passt zu dem, was das Bild an der Stelle zeigt', () => {
    for (const t of SAMPLE) {
      const items = t.statics.items
      for (const { joint: j } of t.right.joints) {
        const w = `${where(t)} ${j.name} (${j.kind})`
        const at = (p: Pt) => same(p, j.at)
        const groundHere = items.find((it) => it.kind === 'ground' && near(it.y, j.at.y) && it.x1 <= j.at.x + 1e-9 && it.x2 >= j.at.x - 1e-9)
        const wallHere = items.find((it) => it.kind === 'wall' && near(it.x, j.at.x) && it.y1 <= j.at.y + 1e-9 && it.y2 >= j.at.y - 1e-9)
        // glatte Fläche: die Kraft senkrecht zu ihr (Wand waagrecht, Boden senkrecht nach oben)
        if (j.kind === 'kontakt' && j.surface === 'wall') {
          expect(wallHere?.kind === 'wall' && !wallHere.rough, w).toBe(true)
          expect(near(Math.abs(Math.cos(rad(j.dir.theta))), 1), w).toBe(true)
        } else if (j.kind === 'kontakt') {
          expect(groundHere?.kind === 'ground' && !groundHere.rough, w).toBe(true)
          expect(near(Math.sin(rad(j.dir.theta)), 1), w).toBe(true)
        }
        else if (j.kind === 'einspannung') expect(wallHere?.kind === 'wall' && wallHere.rough, w).toBe(true)
        else if (j.kind === 'fest') expect(items.some((it) => it.kind === 'pin' && it.base !== 'none' && at(it.at)), w).toBe(true)
        else if (j.kind === 'los') {
          expect(rollersAt(t, j.at), w).toBe(true)
          expect(near(Math.sin(rad(j.dir.theta)), 1), w).toBe(true)
        } else throw new Error(w)
      }
      for (const l of t.right.links) {
        const w = `${where(t)} ${l.kind}`
        if (l.kind === 'gelenk') expect(items.some((it) => it.kind === 'pin' && it.base === 'none' && same(it.at, l.at)), w).toBe(true)
        else if (l.kind === 'seil') expect(items.some((it) => it.kind === 'rope' && ((same(it.a, l.a) && same(it.b, l.b)) || (same(it.a, l.b) && same(it.b, l.a)))), w).toBe(true)
        else {
          // Berührung zweier Rohre: der Punkt liegt auf beiden Kreisen, die Kraft auf der Linie durch beide Mittelpunkte
          const pipes = items.flatMap((it) => (it.kind === 'pipe' ? [it] : []))
          expect(pipes.length, w).toBe(2)
          for (const p of pipes) expect(near(Math.hypot(l.at.x - p.c.x, l.at.y - p.c.y), p.r), w).toBe(true)
          const d = Math.atan2(pipes[1].c.y - pipes[0].c.y, pipes[1].c.x - pipes[0].c.x)
          expect(near(Math.abs(Math.sin(d - rad(l.theta))), 0), w).toBe(true)
        }
      }
      // die Stäbe der Teile liegen im Bild auf Brettern bzw. Leitern
      if (t.model.kind === 'parts')
        for (const [a, b] of t.model.scene.parts.flat())
          expect(items.some((it) => (it.kind === 'board' || it.kind === 'ladder') && ((same(it.a, a) && same(it.b, b)) || (same(it.a, b) && same(it.b, a)))), `${where(t)} Stab`).toBe(true)
    }
  })

  it('jede Last sitzt im Bild dort, wo sie im Modell angreift (gleiche Wirkungslinie)', () => {
    for (const t of SAMPLE) {
      const items = t.statics.items
      for (const { load: l, part } of t.right.loads) {
        const w = `${where(t)} ${l.name}`
        if (l.kind !== 'force') throw new Error(w)
        const label = t.statics.labels.find((x) => x.tex === l.name)
        if (!label) {
          // ohne Namen im Bild: das Gewicht eines Rohrs in seinem Mittelpunkt
          const disc = t.model.kind === 'pair' ? t.model.scene.discs[part] : null
          expect(disc !== null && same(disc.c, l.at), w).toBe(true)
          continue
        }
        if (near(Math.sin(rad(l.dir.theta)), 0)) {
          expect(items.some((it) => it.kind === 'wind' && near(it.at.y, l.at.y) && (it.toward === 'right') === near(Math.cos(rad(l.dir.theta)), 1)), w).toBe(true)
          continue
        }
        expect(near(l.dir.theta, 270), w).toBe(true)
        expect(items.some((it) => (it.kind === 'person' || it.kind === 'car' || it.kind === 'hook') && near(it.at.x, l.at.x)), w).toBe(true)
      }
    }
  })

  it('zeigt alle Lager und Verbindungen mit Namen, Ausschnitt endlich und nicht riesig', () => {
    for (const t of SAMPLE) {
      const want = [...t.right.joints.map((j) => j.joint.name), ...t.right.links.flatMap((l) => (l.kind === 'seil' ? [...l.names] : [l.name]))].sort()
      expect(t.statics.spots.map((s) => s.name).sort(), where(t)).toEqual(want)
      const e = thingExtent(t.statics)
      expect(e.x2 - e.x1, where(t)).toBeLessThan(26)
      expect(e.y2 - e.y1, where(t)).toBeLessThan(16)
    }
  })
})

// ---------------------------------------------------------------- Schritte und falsche Modelle

describe('Dinge aus mehreren Teilen: Schritte', () => {
  it('Stufe 4: Modell, Ganzes, getrennte Teile; Stufe 5: Modell, Ganzes, Teil für Teil; je vier verschiedene Antworten', () => {
    for (const t of SAMPLE) {
      expect(t.steps.map((s) => s.id), where(t)).toEqual(t.ref.level === 4 ? ['modell', 'ganz', 'teile'] : ['modell', 'ganz', 'teil-0', 'teil-1'])
      for (const s of t.steps) {
        expect(s.choices.length, `${where(t)} ${s.id}`).toBe(4)
        expect(s.choices.filter((c) => c.correct).length, `${where(t)} ${s.id}`).toBe(1)
        expect(new Set(s.choices.map((c) => c.content)).size, `${where(t)} ${s.id}`).toBe(4)
      }
      expect(t.cards, where(t)).toContain(CARD_MODELL_TEILE)
    }
  })

  it('kein falsches Modell ist gleichwertig (nachgerechnet: beweglich, unbestimmt, ohne Gleichgewicht, gegen seine Regeln oder andere Lagerkräfte)', () => {
    for (const t of SAMPLE) {
      const right = reactions(t.right)
      expect(right, where(t)).not.toBeNull()
      for (const c of t.candidates) {
        const r = reactions(c)
        expect(r === null || !sameReactions(r, right!), `${where(t)} ${c.rule}: ${c.content}`).toBe(true)
      }
      // jede gewählte falsche Antwort ist einer der Kandidaten
      for (const ch of t.steps[0].choices.filter((x) => !x.correct)) expect(t.candidates.some((c) => c.content === ch.content && c.rule === ch.errorRuleId), `${where(t)} ${ch.content}`).toBe(true)
    }
  })

  it('verschobene Lasten wechseln die Wirkungslinie; mindestens ein falsches Modell verwechselt ein Lager oder eine Verbindung', () => {
    for (const t of SAMPLE) {
      for (const l of t.thing.loads) {
        if (l.load.kind !== 'force') continue
        const u = { x: Math.cos(rad(l.load.dir.theta)), y: Math.sin(rad(l.load.dir.theta)) }
        for (const p of l.elsewhere) expect(Math.abs((p.x - l.load.at.x) * u.y - (p.y - l.load.at.y) * u.x), `${where(t)} ${l.load.name}`).toBeGreaterThan(0.05)
      }
      const modelRules = new Set([...t.thing.spots.flatMap((s) => s.wrongs.map((w) => w.rule)), ...t.thing.connWrongs.map((c) => c.rule)])
      expect(t.steps[0].choices.some((c) => !c.correct && modelRules.has(c.errorRuleId!)), where(t)).toBe(true)
      // mit Gelenk ist das Gelenk als feste Ecke immer dabei
      if (t.thing.connWrongs.length > 0) expect(t.steps[0].choices.some((c) => c.errorRuleId === 'tm-frei-modell-starr' || c.errorRuleId === 'tm-frei-modell-verbindung'), where(t)).toBe(true)
    }
  })

  it('jede falsche Antwort nennt einen Fehler mit seinem Text; die neuen kommen vor und stehen auf der neuen Karte', () => {
    const seen = new Set<string>()
    const all = [...MODELL_RULES, ...MODELL_PARTS_RULES]
    for (const t of SAMPLE)
      for (const c of t.steps[0].choices.filter((x) => !x.correct)) {
        expect(all, where(t)).toContain(c.errorRuleId)
        expect(c.whyWrong, where(t)).toEqual(MECH_ERROR_RULES.find((r) => r.id === c.errorRuleId)!.why)
        seen.add(c.errorRuleId!)
      }
    for (const r of MODELL_PARTS_RULES) expect(seen.has(r), r).toBe(true)
    const card = MECH_CARD_LIST.find((c) => c.id === CARD_MODELL_TEILE)!
    expect([...card.errors].sort()).toEqual([...MODELL_PARTS_RULES].sort())
  })

  it('Texte: alle Stellen mit Namen in der Beschreibung, keine Platzhalter', () => {
    for (const t of SAMPLE) {
      const all = [t.instruction, t.note ?? '', t.resultText ?? '', ...t.steps.flatMap((s) => [s.question, s.explanation.detailed, s.explanation.short, s.hint ?? '', ...s.choices.map((c) => c.content)])].join(' ')
      expect(all, where(t)).not.toMatch(/undefined|\$\{|NaN|Infinity/)
      for (const s of t.statics.spots) expect(t.note, `${where(t)} ${s.name}`).toContain(`$${s.name}$`)
      for (const l of t.right.loads) expect(t.note, `${where(t)} ${l.load.name}`).toContain(`$${l.load.name}$`)
      expect(t.steps[0].question, where(t)).toMatch(/^Welches Modell passt (zum|zur|zu den) /)
    }
  })
})

// ---------------------------------------------------------------- Nummern, Auswahl, Abwechslung

describe('Dinge aus mehreren Teilen: Nummern, Auswahl, Abwechslung', () => {
  it('Nummer mit Baustein hin und zurück, über die Engine der Tätigkeit dieselbe Aufgabe, nur geführt', () => {
    const ref = { level: 4 as Level, seed: blockSeed(MODELL_BLOCK, 4711) }
    expect(formatTaskNumber(ref)).toBe('modell.4-4711')
    expect(parseTaskNumber('modell.4-4711')).toEqual(ref)
    expect(buildMechTask(ref).form).toBe(buildPartsThingTask(ref).form)
    expect(hasFreiFreeTask(ref)).toBe(false)
  })

  it('spielbar in den Stufen 4 und 5, immer allein; neue Nummern nur mit angekreuzten Bausteinen', () => {
    for (const level of LEVELS) {
      expect(FREI_PLAYABLE_COMBOS[level as 4 | 5]).toContain(MODELL_BLOCK)
      for (let i = 0; i < 20; i++) expect(formatTaskNumber({ level, seed: nextFreiSeed(level, new Set([MODELL_BLOCK])) })).toMatch(/^modell\./)
      for (let i = 0; i < 20; i++) expect(formatTaskNumber({ level, seed: nextFreiSeed(level, new Set(['gelenke'])) })).not.toMatch(/^modell\./)
    }
  })

  it('jedes Ding kommt vor, gespiegelt und nicht gespiegelt', () => {
    for (const level of LEVELS) {
      const here = SAMPLE.filter((t) => t.ref.level === level)
      expect([...new Set(here.map((t) => t.thing.id))].sort()).toEqual([...PARTS_THINGS_AT[level as 4 | 5]].sort())
      for (const id of PARTS_THINGS_AT[level as 4 | 5]) expect(new Set(here.filter((t) => t.thing.id === id).map((t) => t.form.split('|')[5])).size, id).toBe(2)
    }
  })

  // Kennzahlen aus docs/PLAN-M2b.md: unter 200 Aufgaben mindestens 100 Formen, keine öfter als 3 von 100
  it.each(LEVELS)('Stufe %i: mindestens 100 Formen unter 200, keine öfter als 3 %%', (level) => {
    const stats = varietyStats(Array.from({ length: 200 }, (_, i) => task(level, i + 1).form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})
