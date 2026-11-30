import { describe, expect, it } from 'vitest'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import type { GuidedStep } from '../guided/types.ts'
import { LAGER_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { blockSeed, formatTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { MECH_ERROR_RULES } from './errorRules.ts'
import { type FrameTask, MECH_BLOCK_IDS, type MechBlock, buildFrameTask, compatibleBlocks, frameTaskBlocks } from './frameTasks.ts'
import { nextLagerSeed } from './mechEngine.ts'
import type { Frame, Pt } from './planar.ts'

// Tätigkeit „Lagerkräfte“, Stufe 4 (M11 Schritt 1b-1): jede Aufgabe gegen eine unabhängige Gegenprobe (Gleichgewicht mit
// eigenen Winkelfunktionen, Streckenlast numerisch integriert, Momente um vier Punkte), die angezeigten Gleichungen
// zurückgelesen und nachgerechnet, Antworten, Bilder, Fehler, Lernkarten und Abwechslung.

const task = (block: MechBlock, s: number) => buildFrameTask({ level: 4, seed: blockSeed(block, s) })
const SAMPLE: FrameTask[] = MECH_BLOCK_IDS.flatMap((block) => Array.from({ length: 50 }, (_, i) => task(block, i + 1)))
const rad = (deg: number) => (deg * Math.PI) / 180
const dir = (theta: number) => ({ x: Math.cos(rad(theta)), y: Math.sin(rad(theta)) })

// ---------------------------------------------------------------- Gegenprobe

function balance(f: Frame, t: FrameTask, p: Pt) {
  let fx = 0
  let fy = 0
  let m = 0
  const point = (at: Pt, px: number, py: number) => {
    fx += px
    fy += py
    m += (at.x - p.x) * py - (at.y - p.y) * px
  }
  for (const l of f.loads) {
    if (l.kind === 'moment') m += l.m
    else if (l.kind === 'line') {
      const steps = 4000
      const dx = (l.x2 - l.x1) / steps
      for (let i = 0; i < steps; i++) {
        const x = l.x1 + (i + 0.5) * dx
        const s = (x - l.x1) / (l.x2 - l.x1)
        const q = l.shape === 'rect' ? l.q0 : l.shape === 'rise' ? l.q0 * s : l.q0 * (1 - s)
        point({ x, y: l.y }, 0, -q * dx)
      }
    } else {
      const d = dir(l.dir.theta)
      point(l.at, l.magnitude * d.x, l.magnitude * d.y)
    }
  }
  t.solution.unknowns.forEach((u, i) => {
    const v = t.solution.values[i]
    if (u.kind === 'fx') point(u.at, v, 0)
    else if (u.kind === 'fy') point(u.at, 0, v)
    else if (u.kind === 'm') m += v
    else {
      const d = dir(u.dir.theta)
      point(u.at, v * d.x, v * d.y)
    }
  })
  return { fx, fy, m }
}

// ---------------------------------------------------------------- Formeln aus den Antworten lesen

const toJs = (tex: string) =>
  tex
    .replace(/\\(sin|cos) (\d+)\^\\circ/g, '*Math.$1($2*Math.PI/180)')
    .replace(/\{,\}/g, '.')
    .replace(/\\cdot/g, '*')
    .replace(/\\,/g, '*')

const escape = (s: string) => s.replace(/[\\{}()^$]/g, '\\$&')

// lineare Gleichung „… = 0“ in der Unbekannten name: deren Wert (null, wenn sie fehlt)
function solveFor(content: string, name: string): number | null {
  const lhs = content.replace(/^\$/, '').replace(/\$$/, '').replace(/ = 0$/, '')
  const js = toJs(lhs.replace(new RegExp(`${escape(name)}(?![\\w{])`, 'g'), 'u'))
  const f = Function('u', `return ${js}`) as (u: number) => number
  const b = f(0)
  const a = f(1) - b
  return Math.abs(a) < 1e-12 ? null : -b / a
}

// Zahl hinter „name = “ in einer Antwort
function numberAfter(content: string, name: string): number {
  const m = new RegExp(`${escape(name)} = (-?\\d+(?:\\{,\\}\\d+)?)`).exec(content)
  if (!m) throw new Error(`Keine Zahl für ${name} in ${content}`)
  return Number(m[1].replace('{,}', '.'))
}

const isEstimate = (st: GuidedStep) => st.estimate !== undefined
const correctOf = (st: GuidedStep) => st.choices.find((c) => c.correct)!
const valueOf = (t: FrameTask, name: string) => t.solution.values[t.solution.unknowns.findIndex((u) => u.name === name)]
const round2 = (v: number) => Math.round(v * 100) / 100 + 0

describe('Lagerkräfte Stufe 4: Gegenprobe', () => {
  it('Gleichgewicht in x, y und um vier Punkte (eigene Winkelfunktionen, Streckenlast integriert)', () => {
    for (const t of SAMPLE) {
      const pts = [...t.names.map((n) => n.at), { x: 0, y: 0 }, { x: 3.7, y: -1.3 }]
      for (const p of pts) {
        const b = balance(t.frame, t, p)
        const scale = 1 + t.solution.values.reduce((a, v) => a + Math.abs(v), 0)
        expect(Math.abs(b.fx), `${formatTaskNumber(t.ref)} Fx`).toBeLessThan(1e-6 * scale)
        expect(Math.abs(b.fy), `${formatTaskNumber(t.ref)} Fy`).toBeLessThan(1e-6 * scale)
        expect(Math.abs(b.m), `${formatTaskNumber(t.ref)} M um (${p.x}|${p.y})`).toBeLessThan(2e-3 * scale)
      }
    }
  })

  it('Winkel im Bild passen zur Richtung der Kraft', () => {
    for (const t of SAMPLE) {
      const dirs = [...t.frame.loads.flatMap((l) => (l.kind === 'force' || l.kind === 'rope' ? [l.dir] : [])), ...t.frame.supports.flatMap((s) => (s.kind === 'los' || s.kind === 'pendel' || s.kind === 'seil' ? [s.dir] : []))]
      for (const d of dirs) {
        const v = dir(d.theta)
        const toH = (Math.atan2(Math.abs(v.y), Math.abs(v.x)) * 180) / Math.PI
        if (d.given === null) expect(Math.min(Math.abs(v.x), Math.abs(v.y))).toBeLessThan(1e-9)
        else expect(toH).toBeCloseTo(d.given.ref === 'h' ? d.given.deg : 90 - d.given.deg, 6)
      }
    }
  })

  it('richtige Momentengleichung liefert die gesuchte Größe, falsche nie denselben Wert', () => {
    for (const t of SAMPLE) {
      const st = t.steps.find((s) => s.id === 'momente')!
      const v = solveFor(correctOf(st).content, t.target.name)!
      expect(v, formatTaskNumber(t.ref)).toBeCloseTo(t.target.value, 6)
      for (const c of st.choices.filter((x) => !x.correct)) {
        const w = solveFor(c.content, t.target.name)
        if (w !== null) expect(Math.abs(w - v), `${formatTaskNumber(t.ref)} ${c.content}`).toBeGreaterThan(0.015 * Math.abs(v))
      }
    }
  })

  it('Werte in den Antworten: richtig gleich der Engine (gerundet, Kräfte mit dem gerundeten Lagerwert), falsch nie gleich', () => {
    for (const t of SAMPLE)
      for (const st of t.steps.filter((x) => ['wert', 'fx', 'fy'].includes(x.id))) {
        const name = st.id === 'wert' ? t.target.name : `F_{${t.target.about}${st.id[1]}}`
        const v = numberAfter(correctOf(st).content, name)
        if (st.id === 'wert') expect(v, `${formatTaskNumber(t.ref)} ${st.id}`).toBeCloseTo(round2(valueOf(t, name)), 6)
        else expect(Math.abs(v - valueOf(t, name)), `${formatTaskNumber(t.ref)} ${st.id}`).toBeLessThan(0.03)
        for (const c of st.choices.filter((x) => !x.correct)) expect(numberAfter(c.content, name), c.content).not.toBe(v)
      }
  })

  it('Kräftegleichungen: die gezeigte Summe liefert genau den gezeigten Wert (wie man selbst weiterrechnet)', () => {
    for (const t of SAMPLE)
      for (const st of t.steps.filter((x) => ['fx', 'fy'].includes(x.id))) {
        const name = `F_{${t.target.about}${st.id[1]}}`
        const eq = (st.established as readonly string[])[0]
        // gerundet auf zwei Stellen: höchstens eine halbe Einheit der letzten Stelle daneben (genau 3,085 wird 3,09)
        expect(Math.abs(solveFor(eq, name)! - numberAfter(correctOf(st).content, name)), `${formatTaskNumber(t.ref)} ${eq}`).toBeLessThanOrEqual(0.005 + 1e-9)
      }
  })

  it('Ergebnis nennt dieselben Werte wie die Schritte', () => {
    for (const t of SAMPLE)
      for (const st of t.steps.filter((x) => ['wert', 'fx', 'fy'].includes(x.id))) {
        const name = st.id === 'wert' ? t.target.name : `F_{${t.target.about}${st.id[1]}}`
        expect(numberAfter(t.resultText!, name), formatTaskNumber(t.ref)).toBe(numberAfter(correctOf(st).content, name))
      }
  })

  it('Betrag und Richtung mit eigener Rechnung (Pythagoras, atan2), falsche verschieden', () => {
    let seen = 0
    for (const t of SAMPLE) {
      const st = t.steps.find((s) => s.id === 'betrag')
      if (!st) continue
      seen++
      const p = t.target.about
      const shownOf = (id: string, name: string) => {
        const s2 = t.steps.find((x) => x.id === id)
        return s2 ? numberAfter(correctOf(s2).content, name) : 0
      }
      const fx = shownOf('fx', `F_{${p}x}`)
      const fy = shownOf('fy', `F_{${p}y}`)
      let alpha = (Math.atan2(fy, fx) * 180) / Math.PI
      if (alpha < 0) alpha += 360
      const c = correctOf(st).content
      expect(numberAfter(c, `F_${p}`)).toBeCloseTo(round2(Math.hypot(fx, fy)), 6)
      expect(numberAfter(c, '\\alpha')).toBeCloseTo(Math.round(alpha * 10) / 10, 6)
      // die Richtung passt zu den Vorzeichen der Anteile
      const d = dir(numberAfter(c, '\\alpha'))
      expect(Math.sign(d.x)).toBe(Math.sign(fx))
      expect(Math.sign(d.y)).toBe(Math.sign(fy))
    }
    expect(seen).toBeGreaterThan(100)
  })

  it('Seile ziehen (S > 0), Namen wie im Skript', () => {
    for (const t of SAMPLE)
      t.solution.unknowns.forEach((u, i) => {
        if (u.kind !== 'along') return
        if (u.support.kind === 'seil') expect(t.solution.values[i]).toBeGreaterThan(0.4)
        expect(u.name).toBe(u.support.kind === 'los' ? `F_${u.support.name}` : 'S')
      })
  })
})

describe('Lagerkräfte Stufe 4: Schritte und Fehler', () => {
  const ruleIds = new Set(MECH_ERROR_RULES.map((r) => r.id))
  const cardIds = new Set(MECH_CARD_LIST.map((c) => c.id))

  it('jeder Schritt: eine richtige Antwort, drei bis vier verschiedene, falsche mit Fehler und Text', () => {
    for (const t of SAMPLE) {
      expect(new Set(t.steps.map((st) => st.id)).size).toBe(t.steps.length)
      for (const st of t.steps) {
        expect(st.hint.length).toBeGreaterThan(10)
        expect(st.explanation.detailed.length).toBeGreaterThan(10)
        for (const c of st.cards) expect(cardIds.has(c), c).toBe(true)
        expect(new Set(st.choices.map((c) => c.content)).size).toBe(st.choices.length)
        if (isEstimate(st)) continue
        expect(st.choices.length).toBeGreaterThanOrEqual(3)
        expect(st.choices.length).toBeLessThanOrEqual(4)
        expect(st.choices.filter((c) => c.correct)).toHaveLength(1)
        for (const c of st.choices.filter((x) => !x.correct)) {
          expect(ruleIds.has(c.errorRuleId!), `${st.id}: ${c.errorRuleId}`).toBe(true)
          expect(c.whyWrong?.detailed.length).toBeGreaterThan(10)
        }
      }
    }
  })

  it('Reihenfolge der Schritte: freischneiden, schätzen, ersetzen, Gleichung wählen und aufstellen, ausrechnen, Kräfte, Betrag, Probe', () => {
    const ORDER = ['frei', 'schaetzen', 'ersatz', 'welche', 'momente', 'wert', 'fy', 'fx', 'betrag', 'probe']
    for (const t of SAMPLE) {
      const ids = t.steps.map((s) => s.id)
      expect(ids.map((id) => ORDER.indexOf(id))).toEqual([...ids.map((id) => ORDER.indexOf(id))].sort((a, b) => a - b))
      expect(ids.every((id) => ORDER.includes(id)), formatTaskNumber(t.ref)).toBe(true)
      expect(ids[0]).toBe('frei')
      for (const id of ['welche', 'momente', 'wert', 'fy', 'probe']) expect(ids, formatTaskNumber(t.ref)).toContain(id)
      expect(ids.includes('ersatz')).toBe(t.frame.loads.some((l) => l.kind === 'line'))
      const fx = valueOf(t, `F_{${t.target.about}x}`)
      expect(ids.includes('betrag')).toBe(Math.abs(fx) > 1e-9)
    }
  })

  it('Gleichung wählen und Probe: richtiger Momentenpunkt', () => {
    for (const t of SAMPLE) {
      expect(correctOf(t.steps.find((s) => s.id === 'welche')!).content).toBe(`$\\sum M^{(${t.target.about})} = 0$`)
      expect(correctOf(t.steps.find((s) => s.id === 'probe')!).content).toBe(`$\\sum M^{(${t.target.probe})} = 0$`)
    }
  })

  it('Texte nennen nur Lagerkräfte und Punkte, die es in der Aufgabe gibt', () => {
    for (const t of SAMPLE) {
      const allowed = new Set(t.solution.unknowns.map((u) => u.name))
      if (t.steps.some((s) => s.id === 'betrag')) allowed.add(`F_${t.target.about}`)
      const texts = [t.instruction ?? '', t.note ?? '', t.resultText ?? '']
      for (const st of t.steps) {
        texts.push(st.question, st.hint, st.explanation.detailed, st.explanation.short)
        // falsche Freikörperbilder (Schritt 2d-3) zeigen absichtlich Größen, die das Lager nicht hat (Moment im Festlager, zwei Kräfte
        // im Loslager)
        for (const c of st.choices) if (st.id !== 'frei' || c.correct) texts.push(c.content, c.whyWrong?.detailed ?? '', c.whyWrong?.short ?? '')
      }
      for (const text of texts)
        for (const m of text.matchAll(/F_\{[AB][xy]\}|F_[AB](?![\w{])|M_[AB](?![\w{])/g)) expect(allowed.has(m[0]), `${formatTaskNumber(t.ref)}: ${m[0]} in „${text}“`).toBe(true)
    }
  })

  it('die Fehler der Stufe 4 kommen in Aufgaben vor, jeder steht auf einer Lernkarte', () => {
    const used = new Set<string>()
    for (const t of SAMPLE) for (const st of t.steps) for (const c of st.choices) if (c.errorRuleId) used.add(c.errorRuleId)
    const stage4 = ['tm-lager-senkrecht', 'tm-waagrecht-ohne-moment', 'tm-hebelarm-schraeg', 'tm-seil-umlenkung', 'tm-betrag-summe', 'tm-winkel-vertauscht', 'tm-winkel-quadrant']
    expect(stage4.filter((id) => !used.has(id))).toEqual([])
    const onCards = new Set(MECH_CARD_LIST.flatMap((c) => c.errors))
    for (const id of stage4) expect(onCards.has(id), id).toBe(true)
  })

  it('Beispiele der neuen Lernkarten zeigen, worum es auf der Karte geht', () => {
    const shows: Record<string, (t: FrameTask) => boolean> = {
      'tm-schraeges-lager': (t) => t.frame.supports.some((s) => (s.kind === 'los' && s.dir.given !== null) || s.kind === 'pendel' || s.kind === 'seil'),
      'tm-rolle': (t) => t.frame.loads.some((l) => l.kind === 'rope'),
      'tm-rahmen': (t) => t.frame.shape !== 'balken',
      'tm-betrag-richtung': (t) => t.steps.some((s) => s.id === 'betrag'),
    }
    for (const card of MECH_CARD_LIST.filter((c) => c.id in shows)) {
      expect(card.examples.length).toBeGreaterThan(0)
      for (const e of card.examples) {
        if (!('mech' in e)) throw new Error(`${card.id}: kein Mechanik-Beispiel`)
        expect(e.mech.level).toBe(4)
        expect(shows[card.id](task(e.mech.block as MechBlock, e.mech.seed)), `${card.id} ${e.mech.block}.4-${e.mech.seed}`).toBe(true)
      }
    }
  })
})

describe('Lagerkräfte Stufe 4: viele Nummern', () => {
  it('jede Nummer gibt eine Aufgabe (auch die, an denen früher eine leere Auswahl abstürzte)', () => {
    for (const block of MECH_BLOCK_IDS) for (let s = 1; s <= 300; s++) expect(() => task(block, s)).not.toThrow()
    expect(() => task('rahmen', 249)).not.toThrow()
    expect(() => task('einzelkraft', 5295)).not.toThrow()
    expect(() => task('seil', 7399)).not.toThrow()
    expect(() => buildFrameTask({ level: 4, seed: 520164 })).not.toThrow()
  })

  it('Seile, Stützen, Rollen und Gewichte laufen nicht durch das Tragwerk oder an ihm entlang', () => {
    const dist = (p: Pt, a: Pt, b: Pt) => {
      const dx = b.x - a.x
      const dy = b.y - a.y
      const k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)))
      return Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy)
    }
    const free = (t: FrameTask, from: Pt, to: Pt) => {
      const len = Math.hypot(to.x - from.x, to.y - from.y)
      for (let d = 0.4; d <= len; d += 0.05) {
        const p = { x: from.x + ((to.x - from.x) * d) / len, y: from.y + ((to.y - from.y) * d) / len }
        for (const [a, b] of t.frame.members) expect(dist(p, a, b), `${formatTaskNumber(t.ref)} bei (${p.x.toFixed(2)}|${p.y.toFixed(2)})`).toBeGreaterThan(0.1)
      }
    }
    for (const block of ['seil', 'schraeglager', 'rahmen'] as const)
      for (let s = 1; s <= 300; s++) {
        const t = task(block, s)
        for (const sup of t.frame.supports) if (sup.kind === 'pendel' || sup.kind === 'seil') free(t, sup.at, sup.anchor)
        for (const l of t.frame.loads) {
          if (l.kind !== 'rope') continue
          free(t, l.at, l.pulley)
          // Seile über die Rolle an waagrechten Teilen laufen schräg nach oben, nie am Balken entlang
          if (t.frame.members.some(([a, b]) => a.y === b.y && a.y === l.at.y && Math.min(a.x, b.x) <= l.at.x && l.at.x <= Math.max(a.x, b.x))) expect(l.dir.given).not.toBeNull()
        }
      }
  })
})

describe('Lagerkräfte Stufe 4: Bilder', () => {
  it('Bild der Aufgabe: Tragwerk, Lager, Lasten und Maßketten, keine Lagerkraft', () => {
    for (const t of SAMPLE) {
      const f = t.statics
      expect(f.reactions).toBeUndefined()
      expect(f.members).toHaveLength(t.frame.members.length)
      expect(f.supports.map((s) => s.kind)).toEqual(t.frame.supports.map((s) => s.kind))
      expect(f.loads.map((l) => l.kind)).toEqual(t.frame.loads.map((l) => l.kind))
      expect(f.points.map((p) => p.name)).toEqual(['A', 'B'])
      const xs = [...t.frame.members.flat(), ...t.frame.supports.map((s) => s.at), ...t.frame.loads.flatMap((l) => (l.kind === 'line' ? [{ x: l.x1, y: l.y }, { x: l.x2, y: l.y }] : [l.at]))]
      for (const p of xs) expect(f.dimsX).toContain(p.x)
      const tall = t.frame.shape !== 'balken'
      expect(f.dimsY.length > 0).toBe(tall)
      if (tall) for (const p of xs) expect(f.dimsY).toContain(p.y)
    }
  })

  it('Freikörperbild: ohne Lager, genau die Unbekannten, Seil über die Rolle als Kraft G', () => {
    for (const t of SAMPLE) {
      const f = t.resultStatics
      expect(f.supports).toEqual([])
      expect(f.reactions!.map((r) => r.label)).toEqual(t.solution.unknowns.map((u) => u.name))
      t.solution.unknowns.forEach((u, i) => {
        const r = f.reactions![i]
        const kind = u.kind === 'fx' ? 'x' : u.kind === 'fy' ? 'y' : u.kind === 'm' ? 'm' : u.support.kind === 'los' ? 'push' : 'pull'
        expect(r.kind).toBe(kind)
        if (u.kind === 'along') expect(r.theta).toBe(u.dir.theta)
      })
      expect(f.loads.some((l) => l.kind === 'rope')).toBe(false)
      expect(f.loads).toHaveLength(t.frame.loads.length)
      for (const name of t.solution.unknowns.map((u) => u.name)) expect(t.resultText).toContain(`${name} = `)
    }
  })
})

describe('Lagerkräfte Stufe 4: Bausteine und Abwechslung', () => {
  it('Bausteine der Aufgabe: der eigene zuerst, passen zusammen, stehen in den spielbaren Mengen, stecken im Tragwerk', () => {
    const playable = new Set(LAGER_PLAYABLE_COMBOS[4].map((c) => c.split('+').sort().join('+')))
    for (const t of SAMPLE) {
      const own = formatTaskNumber(t.ref).split('.')[0]
      expect(t.blocks[0]).toBe(own)
      expect(frameTaskBlocks(t.ref)).toEqual(t.blocks)
      expect(playable.has([...t.blocks].sort().join('+')), t.blocks.join('+')).toBe(true)
      for (const a of t.blocks) for (const b of t.blocks) expect(compatibleBlocks(a, b)).toBe(true)
      const has = (b: MechBlock) => t.blocks.includes(b)
      const second = t.frame.supports[1]
      expect(t.frame.supports[0].kind === 'einspannung').toBe(has('einspannung'))
      expect(t.frame.shape !== 'balken').toBe(has('rahmen'))
      expect(t.frame.loads.some((l) => l.kind === 'line')).toBe(has('streckenlast'))
      expect(t.frame.loads.some((l) => l.kind === 'moment')).toBe(has('einzelmoment'))
      expect(t.frame.loads.some((l) => l.kind === 'force' && l.dir.given !== null)).toBe(has('einzelkraft'))
      expect(t.frame.loads.some((l) => l.kind === 'rope') || second?.kind === 'seil').toBe(has('seil'))
      expect((second?.kind === 'los' && second.dir.given !== null) || second?.kind === 'pendel').toBe(has('schraeglager'))
    }
  })

  it('neue Nummer: nur angekreuzte Bausteine', () => {
    const choices: readonly (readonly MechBlock[])[] = [['seil'], ['schraeglager', 'rahmen'], ['einspannung', 'rahmen'], ['einzelkraft', 'streckenlast', 'seil']]
    for (const chosen of choices) {
      const parts = new Set<string>(chosen)
      for (let i = 0; i < 30; i++) {
        const seed = nextLagerSeed(4, parts)
        for (const b of frameTaskBlocks({ level: 4, seed })) expect(parts.has(b), `${chosen.join('+')}: ${b}`).toBe(true)
      }
    }
  })

  // Kennzahlen aus docs/PLAN-M2b.md: unter 200 Aufgaben mindestens 100 Formen, keine öfter als 3 von 100
  it.each([...MECH_BLOCK_IDS])('Stufe 4, %s: mindestens 100 Formen unter 200, keine öfter als 3 %%', (block) => {
    const stats = varietyStats(Array.from({ length: 200 }, (_, i) => task(block, i + 1).form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})
