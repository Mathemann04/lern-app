import { describe, expect, it } from 'vitest'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import { FREI_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { type Level, blockSeed, formatTaskNumber, parseTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { MECH_ERROR_RULES } from './errorRules.ts'
import type { Joint } from './freeBody.ts'
import { buildMechTask, nextFreiSeed } from './mechEngine.ts'
import type { PLoad, Pt } from './planar.ts'
import { MODELL_FREE_RULES } from './thingFree.ts'
import { thingExtent } from './thingFigure.ts'
import { CARD_MODELL, MODELL_BLOCK, MODELL_RULES, THINGS_AT, type ThingTask, buildThingTask } from './thingTasks.ts'

// „Vom echten Ding zum Modell“ (M11 Schritt 2d-1): Gleichgewicht des Modells mit eigener Rechnung (Seil zieht, Berührung drückt,
// Strebe wird gedrückt, statisch bestimmt), Bild des Dings gegen das Modell (Stellen, Wände, Böden, Bolzen, Lasten), falsche
// Antworten nie gleichwertig (andere Lagerkräfte oder andere Wirkungslinie einer Last), Fehler, Karte, Abwechslung.

const LEVELS: readonly Level[] = [1, 2, 3]
const task = (level: Level, s: number) => buildThingTask({ level, seed: blockSeed(MODELL_BLOCK, s) })
const SAMPLE: ThingTask[] = LEVELS.flatMap((level) => Array.from({ length: 150 }, (_, i) => task(level, i + 1)))
const where = (t: ThingTask) => formatTaskNumber(t.ref)
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps
const same = (a: Pt, b: Pt) => near(a.x, b.x) && near(a.y, b.y)
const rad = (d: number) => (d * Math.PI) / 180

// ---------------------------------------------------------------- eigene Rechnung: Lagertabelle und Gleichgewicht

// Unbekannte eines Lagers als Einheitskräfte bzw. Moment (Lagertabelle aus docs/MECHANIK.md, Richtung aus dem Lager selbst)
type Unknown = { readonly at: Pt; readonly ux: number; readonly uy: number; readonly moment: boolean; readonly joint: Joint }
function unknowns(j: Joint): Unknown[] {
  const f = (ux: number, uy: number): Unknown => ({ at: j.at, ux, uy, moment: false, joint: j })
  if (j.kind === 'fest') return [f(1, 0), f(0, 1)]
  if (j.kind === 'einspannung') return [f(1, 0), f(0, 1), { at: j.at, ux: 0, uy: 0, moment: true, joint: j }]
  if (j.kind === 'pendel' || j.kind === 'seil') {
    // längs der Verbindung zum anderen Ende, als Zug (vom Teil weg)
    const a = j.anchor!
    const L = Math.hypot(a.x - j.at.x, a.y - j.at.y)
    return [f((a.x - j.at.x) / L, (a.y - j.at.y) / L)]
  }
  return [f(Math.cos(rad(j.dir.theta)), Math.sin(rad(j.dir.theta)))]
}

// Ersatz der Lasten: Summe Fx, Fy und Moment um den Ursprung (Streckenlast als Rechteck nach unten)
function loadSums(loads: readonly PLoad[]): [number, number, number] {
  let fx = 0
  let fy = 0
  let m = 0
  for (const l of loads) {
    if (l.kind === 'line') {
      const F = l.q0 * (l.x2 - l.x1)
      fy -= F
      m -= F * ((l.x1 + l.x2) / 2)
    } else if (l.kind === 'force') {
      const vx = l.magnitude * Math.cos(rad(l.dir.theta))
      const vy = l.magnitude * Math.sin(rad(l.dir.theta))
      fx += vx
      fy += vy
      m += l.at.x * vy - l.at.y * vx
    }
  }
  return [fx, fy, m]
}

// 3 × 3 mit Cramer: Werte der Unbekannten und Determinante (null bei mehr oder weniger als drei Unbekannten)
function solve3(us: readonly Unknown[], loads: readonly PLoad[]): { readonly det: number; readonly values: number[] } | null {
  if (us.length !== 3) return null
  const col = (u: Unknown) => (u.moment ? [0, 0, 1] : [u.ux, u.uy, u.at.x * u.uy - u.at.y * u.ux])
  const A = us.map(col)
  const [fx, fy, m] = loadSums(loads)
  const b = [-fx, -fy, -m]
  const det3 = (c: number[][]) => c[0][0] * (c[1][1] * c[2][2] - c[2][1] * c[1][2]) - c[1][0] * (c[0][1] * c[2][2] - c[2][1] * c[0][2]) + c[2][0] * (c[0][1] * c[1][2] - c[1][1] * c[0][2])
  const D = det3(A)
  if (Math.abs(D) < 1e-9) return { det: D, values: [] }
  return { det: D, values: [0, 1, 2].map((k) => det3(A.map((c, i) => (i === k ? b : c)))) .map((v) => v / D) }
}

describe('Vom echten Ding zum Modell: das richtige Modell', () => {
  it('ist statisch bestimmt und im Gleichgewicht: Seil und Kette ziehen, glatte Flächen, Rollen und Gabel drücken, Streben werden gedrückt', () => {
    for (const t of SAMPLE) {
      const us = t.scene.joints.flatMap(unknowns)
      const sol = solve3(us, t.scene.loads)
      expect(sol, where(t)).not.toBeNull()
      expect(Math.abs(sol!.det), where(t)).toBeGreaterThan(0.05)
      us.forEach((u, i) => {
        const v = sol!.values[i]
        if (u.joint.kind === 'seil' || u.joint.kind === 'kontakt') expect(v, `${where(t)} ${u.joint.name}`).toBeGreaterThan(0.1)
        // Rollen und Gabel tragen nur: Ihre Kraft drückt (das Teil könnte dort abheben)
        const pushes = u.joint.kind === 'los' && t.statics.items.some((it) => (it.kind === 'rollers' || it.kind === 'fork') && same(it.at, u.joint.at))
        if (pushes) expect(v, `${where(t)} ${u.joint.name} drückt`).toBeGreaterThan(0.1)
        if (u.joint.kind === 'pendel') expect(v, `${where(t)} Strebe ${u.joint.name}`).toBeLessThan(-0.1)
      })
    }
  })

  it('Stellen liegen auf dem Teil, Lasten auf dem Teil bzw. in der Tür, Namen von links nach rechts', () => {
    const onSeg = (p: Pt, [a, b]: readonly [Pt, Pt]) => {
      const L = Math.hypot(b.x - a.x, b.y - a.y)
      const cross = Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) / L
      const dot = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L
      return cross < 1e-6 && dot > -1e-6 && dot < L + 1e-6
    }
    for (const t of SAMPLE) {
      const ms = t.scene.members
      for (const j of t.scene.joints) expect(ms.some((m) => onSeg(j.at, m)), `${where(t)} ${j.name}`).toBe(true)
      const door = t.thing.id === 'tuer'
      for (const l of t.scene.loads) if (l.kind === 'force' && !door) expect(ms.some((m) => onSeg(l.at, m)), `${where(t)} ${l.name}`).toBe(true)
      const order = [...t.scene.joints].sort((p, q) => p.at.x - q.at.x || p.at.y - q.at.y).map((j) => j.name)
      expect(order.join(''), where(t)).toBe('ABC'.slice(0, order.length))
    }
  })
})

// ---------------------------------------------------------------- Bild des Dings gegen das Modell

describe('Vom echten Ding zum Modell: Bild des Dings', () => {
  it('jedes Lager passt zu dem, was das Bild an seiner Stelle zeigt', () => {
    for (const t of SAMPLE) {
      const items = t.statics.items
      for (const j of t.scene.joints) {
        const w = `${where(t)} ${j.name} (${j.kind})`
        const at = (p: Pt) => same(p, j.at)
        const pinned = items.some((it) => (it.kind === 'pin' || it.kind === 'hinge') && at(it.at))
        const groundHere = items.find((it) => it.kind === 'ground' && near(it.y, j.at.y) && it.x1 <= j.at.x + 1e-9 && it.x2 >= j.at.x - 1e-9)
        const wallHere = items.find((it) => it.kind === 'wall' && near(it.x, j.at.x) && it.y1 <= j.at.y + 1e-9 && it.y2 >= j.at.y - 1e-9)
        if (j.kind === 'kontakt' && j.surface === 'wall') expect(wallHere?.kind === 'wall' && !wallHere.rough, w).toBe(true)
        else if (j.kind === 'kontakt') expect(groundHere?.kind === 'ground' && !groundHere.rough, w).toBe(true)
        else if (j.kind === 'einspannung') expect(items.some((it) => it.kind === 'concrete' && at(it.at)) || (wallHere?.kind === 'wall' && wallHere.rough), w).toBe(true)
        else if (j.kind === 'fest') expect(pinned || (groundHere?.kind === 'ground' && groundHere.rough), w).toBe(true)
        else if (j.kind === 'los') {
          // Rollen, Gabel oder das obere Scharnier (die Tür gleitet darin senkrecht, die Kraft ist waagrecht)
          const roll = items.some((it) => (it.kind === 'rollers' || it.kind === 'fork') && at(it.at))
          const hinge = items.some((it) => it.kind === 'hinge' && at(it.at))
          expect(roll || hinge, w).toBe(true)
          if (roll) expect(near(Math.sin(rad(j.dir.theta)), 1), w).toBe(true)
          if (hinge) expect(near(Math.abs(Math.cos(rad(j.dir.theta))), 1), w).toBe(true)
        } else if (j.kind === 'seil' || j.kind === 'pendel') {
          const kinds = j.kind === 'seil' ? ['chain', 'rope'] : ['strut']
          expect(items.some((it) => kinds.includes(it.kind) && 'a' in it && at(it.a) && same(it.b, j.anchor!)), w).toBe(true)
        }
      }
    }
  })

  it('jede Last sitzt im Bild dort, wo sie im Modell angreift (gleiche Wirkungslinie)', () => {
    for (const t of SAMPLE) {
      const items = t.statics.items
      for (const l of t.scene.loads) {
        const w = `${where(t)} ${l.name}`
        if (l.kind === 'line') {
          const books = items.find((it) => it.kind === 'books' && near(it.x1, l.x1) && near(it.x2, l.x2))
          const whole = t.scene.members.some(([a, b]) => near(Math.min(a.x, b.x), l.x1) && near(Math.max(a.x, b.x), l.x2))
          expect(books !== undefined || whole, w).toBe(true)
          continue
        }
        if (l.kind !== 'force') continue
        expect(near(l.dir.theta, 270), w).toBe(true)
        const label = t.statics.labels.find((x) => x.tex === l.name)
        if (!label) {
          // ohne Namen im Bild: das eigene Gewicht in der Mitte des Teils (bei der Tür in ihrer Mitte)
          const xs = t.scene.members.flatMap(([a, b]) => [a.x, b.x])
          const ys = t.scene.members.flatMap(([a, b]) => [a.y, b.y])
          const main = t.scene.members.length === 1 || t.thing.id === 'tuer'
          expect(main, w).toBe(true)
          expect(near(l.at.x, (Math.min(...xs) + Math.max(...xs)) / 2), w).toBe(true)
          if (t.thing.id === 'tuer') expect(near(l.at.y, (Math.min(...ys) + Math.max(...ys)) / 2), w).toBe(true)
          continue
        }
        const holders = items.filter((it) => (it.kind === 'person' || it.kind === 'car' || it.kind === 'box' || it.kind === 'weight' || it.kind === 'hook') && near(it.at.x, l.at.x))
        expect(holders.length, w).toBeGreaterThan(0)
      }
    }
  })

  it('Stufe 1 zeigt nur die gefragte Stelle, Stufen 2 und 3 alle; Ausschnitt endlich und nicht riesig', () => {
    for (const t of SAMPLE) {
      const names = t.statics.spots.map((s) => s.name).sort()
      if (t.ref.level === 1) expect(names, where(t)).toEqual([t.scene.special.name])
      else expect(names, where(t)).toEqual(t.scene.joints.map((j) => j.name).sort())
      for (const s of t.statics.spots) expect(t.scene.joints.some((j) => j.name === s.name && same(j.at, s.at)), where(t)).toBe(true)
      const e = thingExtent(t.statics)
      expect(e.x2 - e.x1, where(t)).toBeLessThan(20)
      expect(e.y2 - e.y1, where(t)).toBeLessThan(16)
      expect(e.x2 - e.x1, where(t)).toBeGreaterThan(0.5)
    }
  })
})

// ---------------------------------------------------------------- Schritte und falsche Antworten

// Lagerkräfte eines Modells mit eigener Rechnung, je Stelle als Kraft (x, y) und Moment; null, wenn das Modell nicht statisch
// bestimmt ist oder seine eigenen Regeln bricht (ein Seil drückt, eine glatte Fläche zieht)
function reactions(joints: readonly Joint[], loads: readonly PLoad[]): Map<string, readonly [number, number, number]> | null {
  const us = joints.flatMap(unknowns)
  const sol = solve3(us, loads)
  if (!sol || Math.abs(sol.det) < 1e-6) return null
  const out = new Map<string, readonly [number, number, number]>()
  for (let i = 0; i < us.length; i++) {
    const u = us[i]
    const v = sol.values[i]
    if ((u.joint.kind === 'seil' || u.joint.kind === 'kontakt') && v < -1e-9) return null
    const key = `${Math.round(u.at.x * 1000)},${Math.round(u.at.y * 1000)}`
    const r = out.get(key) ?? [0, 0, 0]
    out.set(key, u.moment ? [r[0], r[1], r[2] + v] : [r[0] + v * u.ux, r[1] + v * u.uy, r[2]])
  }
  return out
}

// gleichwertig: dieselben Stellen mit denselben Kräften und Momenten
function sameReactions(p: Map<string, readonly [number, number, number]>, q: Map<string, readonly [number, number, number]>): boolean {
  const keys = new Set([...p.keys(), ...q.keys()])
  for (const k of keys) {
    const a = p.get(k) ?? [0, 0, 0]
    const b = q.get(k) ?? [0, 0, 0]
    if (a.some((x, i) => Math.abs(x - b[i]) > 1e-6)) return false
  }
  return true
}

describe('Vom echten Ding zum Modell: Schritte', () => {
  it('Stufe 1: Lager wählen, dann seine Kräfte; Stufen 2 und 3: Modell wählen, dann das Freikörperbild', () => {
    for (const t of SAMPLE) {
      expect(t.steps.map((s) => s.id), where(t)).toEqual(t.ref.level === 1 ? ['lagerwahl', 'kraefte'] : ['modell', 'bild'])
      for (const s of t.steps) {
        expect(s.choices.length, `${where(t)} ${s.id}`).toBe(4)
        expect(s.choices.filter((c) => c.correct).length, `${where(t)} ${s.id}`).toBe(1)
        expect(new Set(s.choices.map((c) => c.content)).size, `${where(t)} ${s.id}`).toBe(4)
      }
      expect(t.cards, where(t)).toContain(CARD_MODELL)
      expect(t.instruction.length, where(t)).toBeGreaterThan(10)
    }
  })

  it('kein falsches Lager und kein falsches Modell ist gleichwertig (nachgerechnet: unbestimmt, gegen seine Regeln oder andere Lagerkräfte)', () => {
    for (const t of SAMPLE) {
      const joints = t.thing.spots.map((s) => s.joint)
      const loads = t.thing.loads.map((l) => l.load)
      const right = reactions(joints, loads)
      expect(right, where(t)).not.toBeNull()
      const differs = (js: readonly Joint[], ls: readonly PLoad[], what: string) => {
        const r = reactions(js, ls)
        expect(r === null || !sameReactions(r, right!), `${where(t)} ${what}`).toBe(true)
      }
      const spots = t.ref.level === 1 ? t.thing.spots.filter((s) => s.joint.name === t.scene.special.name) : t.thing.spots
      for (const s of spots) for (const w of s.wrongs) differs(joints.map((j) => (j === s.joint ? w.joint : j)), loads, `${s.joint.name} ${w.rule}`)
      if (t.ref.level === 1) continue
      t.thing.loads.forEach((l, k) => {
        for (const p of l.elsewhere) differs(joints, loads.map((x, m) => (m === k && x.kind === 'force' ? { ...x, at: p } : x)), `${l.load.name} verschoben`)
        differs(joints, loads.filter((_, m) => m !== k), `${l.load.name} vergessen`)
      })
    }
  })

  it('Stufe 1: jede falsche Antwort ist eine Verwechslung der gefragten Stelle', () => {
    for (const t of SAMPLE.filter((x) => x.ref.level === 1)) {
      const spot = t.thing.spots.find((s) => s.joint.name === t.scene.special.name)!
      for (const c of t.steps[0].choices.filter((x) => !x.correct)) expect(spot.wrongs.some((w) => w.rule === c.errorRuleId), `${where(t)} ${c.content}`).toBe(true)
    }
  })

  it('Stufen 2 und 3: verschobene Lasten wechseln die Wirkungslinie, mindestens ein falsches Modell verwechselt ein Lager', () => {
    for (const t of SAMPLE.filter((x) => x.ref.level > 1)) {
      for (const l of t.thing.loads) {
        // eine senkrechte Last nur nach oben oder unten zu schieben, änderte nichts
        if (l.load.kind === 'force') for (const p of l.elsewhere) expect(Math.abs(p.x - l.load.at.x), `${where(t)} ${l.load.name}`).toBeGreaterThan(0.05)
      }
      const supportRules = new Set(t.thing.spots.flatMap((s) => s.wrongs.map((w) => w.rule)))
      expect(t.steps[0].choices.some((c) => !c.correct && supportRules.has(c.errorRuleId!)), where(t)).toBe(true)
    }
  })

  it('jede falsche Antwort nennt einen der neuen Fehler mit seinem Text; jeder kommt vor und steht auf der Karte', () => {
    const seen = new Set<string>()
    for (const t of SAMPLE) {
      const step = t.steps[0]
      for (const c of step.choices.filter((x) => !x.correct)) {
        const rule = MECH_ERROR_RULES.find((r) => r.id === c.errorRuleId)
        expect(MODELL_RULES, where(t)).toContain(c.errorRuleId)
        expect(c.whyWrong, where(t)).toEqual(rule!.why)
        seen.add(c.errorRuleId!)
      }
    }
    expect([...seen].sort()).toEqual([...MODELL_RULES].sort())
    const card = MECH_CARD_LIST.find((c) => c.id === CARD_MODELL)!
    // dazu der Fehler, den nur der freie Modus erkennt (Schritt 2d-2b, thingFree.test.ts)
    expect([...card.errors].sort()).toEqual([...MODELL_RULES, ...MODELL_FREE_RULES].sort())
    for (const r of MODELL_RULES) expect(r.startsWith('tm-frei-'), r).toBe(true)
  })

  it('Texte: Name des Dings richtig gebeugt, Stellen mit Namen in der Beschreibung, keine Platzhalter', () => {
    for (const t of SAMPLE) {
      const all = [t.instruction, t.note ?? '', ...t.steps.flatMap((s) => [s.question, s.explanation.detailed, s.hint ?? '', ...s.choices.map((c) => c.content)])].join(' ')
      expect(all, where(t)).not.toMatch(/undefined|\$\{|NaN/)
      for (const s of t.statics.spots) expect(t.note, where(t)).toContain(`in $${s.name}$`)
      expect(all, where(t)).not.toMatch(/den Leiter|den Brücke|den Tür|den Brett|des ganzen Leiters|des ganzen Brettss|Brücke s\b|stehen eine Kiste \(\$[^$]+\$\)\./)
      expect(t.note, where(t)).not.toMatch(/F_2\$, \$F_1/)
      if (t.ref.level > 1) expect(t.steps[1].question, where(t)).toMatch(/^Welches Freikörperbild (des ganzen|der ganzen) /)
    }
  })
})

// ---------------------------------------------------------------- Nummern, Auswahl, Abwechslung

describe('Vom echten Ding zum Modell: Nummern, Auswahl, Abwechslung', () => {
  it('Nummer mit Baustein hin und zurück, über die Engine der Tätigkeit dieselbe Aufgabe', () => {
    const ref = { level: 2 as Level, seed: blockSeed(MODELL_BLOCK, 4711) }
    expect(formatTaskNumber(ref)).toBe('modell.2-4711')
    expect(parseTaskNumber('modell.2-4711')).toEqual(ref)
    expect(buildMechTask(ref).form).toBe(buildThingTask(ref).form)
  })

  it('spielbar in den Stufen 1 bis 3, immer allein; neue Nummern nur mit angekreuzten Bausteinen', () => {
    for (const level of LEVELS) {
      expect(FREI_PLAYABLE_COMBOS[level]).toContain(MODELL_BLOCK)
      for (let i = 0; i < 20; i++) expect(formatTaskNumber({ level, seed: nextFreiSeed(level, new Set([MODELL_BLOCK])) })).toMatch(/^modell\./)
      for (let i = 0; i < 20; i++) expect(formatTaskNumber({ level, seed: nextFreiSeed(level, new Set(['kontakt'])) })).not.toMatch(/^modell\./)
    }
    // in den Stufen 4 und 5 Dinge aus mehreren Teilen, wieder immer allein (thingParts.test.ts, Schritt 2d-2a)
    for (const level of [4, 5] as const) expect(FREI_PLAYABLE_COMBOS[level].filter((c) => c.split('+').includes(MODELL_BLOCK))).toEqual([MODELL_BLOCK])
  })

  it('jedes Ding und jede Stelle kommt vor', () => {
    for (const level of LEVELS) {
      const ids = new Set(SAMPLE.filter((t) => t.ref.level === level).map((t) => t.thing.id))
      expect([...ids].sort()).toEqual([...THINGS_AT[level as 1 | 2 | 3]].sort())
    }
    const spots = new Set(SAMPLE.filter((t) => t.ref.level === 1).map((t) => `${t.thing.id}:${t.asked}`))
    expect(spots.size).toBe(10)
  })

  // Kennzahlen aus docs/PLAN-M2b.md: unter 200 Aufgaben mindestens 100 Formen, keine öfter als 3 von 100
  it.each(LEVELS)('Stufe %i: mindestens 100 Formen unter 200, keine öfter als 3 %%', (level) => {
    const stats = varietyStats(Array.from({ length: 200 }, (_, i) => task(level, i + 1).form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})
