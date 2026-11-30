import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import type { GuidedStep } from '../guided/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { createRng } from '../random/rng.ts'
import { LAGER_PLAYABLE_COMBOS } from '../tasks/blocks.ts'
import { blockSeed, formatTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { MECH_ERROR_RULES } from './errorRules.ts'
import { MECH_BLOCK_IDS, type MechBlock, compatibleBlocks } from './frameTasks.ts'
import { type LetterTask, type SFrame, buildLetterTask, letterTaskBlocks, numericFrame, solveExact, solveFrame } from './letterTasks.ts'
import { type LetterEnv, pDim, pValue } from './letters.ts'
import { nextLagerSeed } from './mechEngine.ts'
import type { Frame, Pt } from './planar.ts'

// Tätigkeit „Lagerkräfte“, Stufe 5 (M11 Schritt 1b-2c): alles mit Buchstaben. Gegenprobe mit Zahlen für die Buchstaben
// (Löser der Stufe 4 und Gleichgewicht mit eigener Rechnung, Streckenlast numerisch integriert), die angezeigten Gleichungen
// mit dem Einlesen der Mathe-Engine zurückgelesen und gelöst, Grenzfall und Überlagern nachgerechnet, Einheiten, Schritte,
// Fehler, Lernkarten, Bilder, Bausteine und Abwechslung.

const task = (block: MechBlock, s: number) => buildLetterTask({ level: 5, seed: blockSeed(block, s) })
const SAMPLE: LetterTask[] = MECH_BLOCK_IDS.flatMap((block) => Array.from({ length: 50 }, (_, i) => task(block, i + 1)))
const ENVS: LetterEnv[] = Array.from({ length: 3 }, (_, i) => {
  const r = createRng(`tm5-test:${i}`)
  return { F: 0.5 + 3 * r.next(), G: 0.5 + 3 * r.next(), q: 0.5 + 3 * r.next(), M: 0.5 + 3 * r.next(), L: 0.6 + 2 * r.next() }
})
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b))
const tag = (t: LetterTask) => formatTaskNumber(t.ref)
const vars = (t: LetterTask, env: LetterEnv): Record<string, number> => ({ F: env.F, G: env.G, q_0: env.q, M_0: env.M, [t.frame.unit]: env.L })
const correctOf = (st: GuidedStep) => st.choices.find((c) => c.correct)!

// ---------------------------------------------------------------- Gegenprobe

function balance(f: Frame, unknowns: LetterTask['unknowns'], values: (name: string) => number, scale: number, p: Pt) {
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
      const steps = 2000
      const dx = (l.x2 - l.x1) / steps
      for (let i = 0; i < steps; i++) {
        const x = l.x1 + (i + 0.5) * dx
        const s = (x - l.x1) / (l.x2 - l.x1)
        const q = l.shape === 'rect' ? l.q0 : l.shape === 'rise' ? l.q0 * s : l.q0 * (1 - s)
        point({ x, y: l.y }, 0, -q * dx)
      }
    } else {
      const t = (l.dir.theta * Math.PI) / 180
      point(l.at, l.magnitude * Math.cos(t), l.magnitude * Math.sin(t))
    }
  }
  for (const u of unknowns) {
    const v = values(u.name)
    const at = { x: u.at.x * scale, y: u.at.y * scale }
    if (u.kind === 'fx') point(at, v, 0)
    else if (u.kind === 'fy') point(at, 0, v)
    else if (u.kind === 'm') m += v
    else point(at, v * Number(u.dir!.ux.n) / Number(u.dir!.ux.d), v * Number(u.dir!.uy.n) / Number(u.dir!.uy.d))
  }
  return { fx, fy, m }
}

const scaleOf = (f: SFrame, env: LetterEnv) => (Number(f.scale.n) / Number(f.scale.d)) * env.L

describe('Lagerkräfte Stufe 5: Gegenprobe mit Zahlen', () => {
  it('genaue Lösung wie der Löser der Stufe 4 mit Zahlen für die Buchstaben', () => {
    for (const t of SAMPLE)
      for (const env of ENVS) {
        const sol = solveFrame(numericFrame(t.frame, env))!
        expect(sol, tag(t)).not.toBeNull()
        sol.unknowns.forEach((u, i) => expect(close(pValue(t.values.get(u.name)!, env), sol.values[i]), `${tag(t)} ${u.name}`).toBe(true))
      }
  })

  it('Gleichgewicht in x, y und um vier Punkte (eigene Rechnung, Streckenlast integriert)', () => {
    for (const t of SAMPLE.slice(0, 140)) {
      const env = ENVS[0]
      const f = numericFrame(t.frame, env)
      const k = scaleOf(t.frame, env)
      const value = (name: string) => pValue(t.values.get(name)!, env)
      for (const p of [{ x: 0, y: 0 }, { x: 2.3, y: -1.1 }, { x: -0.7, y: 1.9 }, { x: 4.1, y: 3.3 }]) {
        const b = balance(f, t.unknowns, value, k, p)
        const size = Math.max(1, ...[...t.values.values()].map((v) => Math.abs(pValue(v, env))))
        expect(Math.abs(b.fx) / size, tag(t)).toBeLessThan(1e-3)
        expect(Math.abs(b.fy) / size, tag(t)).toBeLessThan(1e-3)
        expect(Math.abs(b.m) / size, tag(t)).toBeLessThan(5e-3)
      }
    }
  })

  it('Einheiten: Kräfte sind Kräfte, das Einspannmoment ist ein Moment', () => {
    for (const t of SAMPLE) for (const u of t.unknowns) expect(pDim(t.values.get(u.name)!), `${tag(t)} ${u.name}`).toBe(u.kind === 'm' ? 'moment' : 'force')
  })
})

// ---------------------------------------------------------------- Gleichungen und Werte zurückgelesen

// „… = 0“ in der Unbekannten name: deren Wert an der Stelle env (null, wenn sie fehlt)
function solveFor(t: LetterTask, content: string, name: string, env: LetterEnv): number | null {
  const lhs = content.replace(/^\$/, '').replace(/\$$/, '').replace(/ = 0$/, '')
  const parsed = parseLatex(lhs.split(name).join('u'))
  if (!parsed.ok) throw new Error(`${tag(t)}: ${lhs} nicht lesbar: ${parsed.message}`)
  const at = (u: number) => evaluate(parsed.expr, { ...vars(t, env), u })
  const b = at(0)
  const a = at(1) - b
  return Math.abs(a) < 1e-12 ? null : -b / a
}

// Term hinter „name = “ an der Stelle env
function termAfter(t: LetterTask, content: string, env: LetterEnv): number {
  const tex = content.replace(/^\$/, '').replace(/\$$/, '')
  const rhs = tex.slice(tex.lastIndexOf('=') + 1)
  const parsed = parseLatex(rhs)
  if (!parsed.ok) throw new Error(`${tag(t)}: ${rhs} nicht lesbar`)
  return evaluate(parsed.expr, vars(t, env))
}

describe('Lagerkräfte Stufe 5: angezeigte Gleichungen und Werte', () => {
  it('richtige Momentengleichung liefert die gesuchte Größe, falsche nie denselben Wert', () => {
    for (const t of SAMPLE) {
      const st = t.steps.find((s) => s.id === 'momente')
      if (!st) continue
      for (const env of ENVS.slice(0, 2)) {
        const want = pValue(t.values.get(t.target.name)!, env)
        for (const c of st.choices) {
          const v = solveFor(t, c.content, t.target.name, env)
          if (c.correct) expect(close(v!, want), `${tag(t)}: ${c.content}`).toBe(true)
        }
      }
      // falsch: an wenigstens einer Stelle verschieden
      for (const c of st.choices.filter((x) => !x.correct)) {
        const differs = ENVS.some((env) => {
          const v = solveFor(t, c.content, t.target.name, env)
          return v === null || !close(v, pValue(t.values.get(t.target.name)!, env))
        })
        expect(differs, `${tag(t)}: ${c.content}`).toBe(true)
      }
    }
  })

  it('Werte in den Antworten: richtig gleich der Engine, falsch an wenigstens einer Stelle verschieden', () => {
    for (const t of SAMPLE)
      for (const st of t.steps) {
        if (!['wert', 'fy', 'fx', 'summe', 'lastfall-1', 'lastfall-2'].includes(st.id)) continue
        const name = correctOf(st).content.replace(/^\$/, '').split(' = ')[0]
        const value = (env: LetterEnv) => {
          if (st.id.startsWith('lastfall')) return pValue(t.cases![Number(st.id.slice(-1)) - 1].value, env)
          return pValue(t.values.get(name)!, env)
        }
        for (const env of ENVS) expect(close(termAfter(t, correctOf(st).content, env), value(env)), `${tag(t)} ${st.id}`).toBe(true)
        for (const c of st.choices.filter((x) => !x.correct)) expect(ENVS.some((env) => !close(termAfter(t, c.content, env), value(env))), `${tag(t)} ${st.id}: ${c.content}`).toBe(true)
      }
  })

  it('Kräftegleichungen: die gezeigte Summe liefert den gezeigten Wert', () => {
    for (const t of SAMPLE)
      for (const st of t.steps.filter((s) => s.id === 'fy' || s.id === 'fx')) {
        const [sum, result] = st.established as readonly string[]
        const name = result.split(' = ')[0]
        for (const env of ENVS.slice(0, 2)) expect(close(solveFor(t, sum, name, env)!, pValue(t.values.get(name)!, env)), `${tag(t)} ${st.id}`).toBe(true)
      }
  })

  it('Probe: neue Momentengleichung, mit den Ergebnissen aufgelöst gleich null', () => {
    for (const t of SAMPLE.filter((x) => x.kind === 'allgemein')) {
      const st = t.steps.find((s) => s.id === 'probe')!
      expect(correctOf(st).content).toBe(`$\\sum M^{(${t.target.probe})} = 0$`)
    }
  })

  it('Ergebnis nennt dieselben Werte wie die Schritte', () => {
    for (const t of SAMPLE.filter((x) => x.kind !== 'grenzfall')) for (const u of t.unknowns) expect(t.resultText, tag(t)).toContain(`$${u.name} = `)
  })
})

// ---------------------------------------------------------------- Grenzfall und Überlagern

describe('Lagerkräfte Stufe 5: Grenzfall und Überlagern', () => {
  it('Grenzfall: bei der Grenze ist die Lagerkraft null, darüber bzw. darunter hebt das Lager ab (Löser der Stufe 4)', () => {
    const tasks = SAMPLE.filter((t) => t.kind === 'grenzfall')
    expect(tasks.length).toBeGreaterThan(40)
    for (const t of tasks) {
      const lim = t.limit!
      for (const env of ENVS.slice(0, 2)) {
        const bound = pValue(lim.bound, env)
        expect(bound, tag(t)).toBeGreaterThan(0)
        const R = (x: number) => {
          const e = { ...env, [lim.letter]: x }
          const sol = solveFrame(numericFrame(t.frame, e))!
          return sol.values[sol.unknowns.findIndex((u) => u.name === lim.reaction)]
        }
        expect(Math.abs(R(bound)), tag(t)).toBeLessThan(1e-7 * Math.max(1, bound))
        // zulässig: unterhalb (max) bzw. oberhalb (min) der Grenze drückt das Lager bzw. zieht das Seil
        const inside = lim.sense === 'max' ? 0.8 * bound : 1.25 * bound
        const outside = lim.sense === 'max' ? 1.25 * bound : 0.8 * bound
        expect(R(inside), tag(t)).toBeGreaterThan(0)
        expect(R(outside), tag(t)).toBeLessThan(0)
      }
      // das Lager, das abhebt, kann nur drücken (Loslager) bzw. ist ein Seil
      const s = t.unknowns.find((u) => u.name === lim.reaction)!.support.kind
      expect(['los', 'seil']).toContain(s)
      expect(t.answers.map((a) => a.name)).toEqual([lim.reaction, `${lim.letter === 'q' ? 'q_0' : lim.letter}_{\\${lim.sense}}`])
    }
  })

  it('Überlagern: jeder Lastfall für sich gerechnet (Löser der Stufe 4), die Summe ist die Lagerkraft', () => {
    const tasks = SAMPLE.filter((t) => t.kind === 'ueberlagern')
    expect(tasks.length).toBeGreaterThan(50)
    for (const t of tasks) {
      const cases = t.cases!
      expect(cases).toHaveLength(2)
      expect([...cases[0].loads, ...cases[1].loads].sort()).toEqual(t.frame.loads.map((_, i) => i))
      for (const env of ENVS.slice(0, 2)) {
        let total = 0
        for (const c of cases) {
          const sol = solveFrame(numericFrame({ ...t.frame, loads: c.loads.map((i) => t.frame.loads[i]) }, env))!
          const v = sol.values[sol.unknowns.findIndex((u) => u.name === t.target.name)]
          expect(close(pValue(c.value, env), v), tag(t)).toBe(true)
          total += v
        }
        expect(close(total, pValue(t.values.get(t.target.name)!, env)), tag(t)).toBe(true)
      }
      // Bild je Lastfall: genau seine Lasten
      for (const k of [1, 2]) {
        const st = t.steps.find((s) => s.id === `lastfall-${k}`)!
        expect(st.statics?.kind).toBe('planar')
        if (st.statics?.kind === 'planar') expect(st.statics.loads).toHaveLength(cases[k - 1].loads.length)
      }
    }
  })
})

// ---------------------------------------------------------------- Schritte, Fehler, Lernkarten

describe('Lagerkräfte Stufe 5: Schritte und Fehler', () => {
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

  it('Schritte je Art: allgemein mit Probe, Grenzfall mit Bedingung und Grenze, Überlagern mit zwei Lastfällen', () => {
    const ORDER: Record<string, readonly string[]> = {
      allgemein: ['frei', 'ersatz', 'welche', 'momente', 'wert', 'fy', 'fx', 'probe'],
      grenzfall: ['frei', 'ersatz', 'welche', 'momente', 'wert', 'bedingung', 'grenze'],
      ueberlagern: ['frei', 'lastfall-1', 'lastfall-2', 'summe', 'fy', 'fx'],
    }
    const must: Record<string, readonly string[]> = {
      allgemein: ['frei', 'welche', 'momente', 'wert', 'fy', 'probe'],
      grenzfall: ['frei', 'welche', 'momente', 'wert', 'bedingung', 'grenze'],
      ueberlagern: ['frei', 'lastfall-1', 'lastfall-2', 'summe', 'fy'],
    }
    for (const t of SAMPLE) {
      const ids = t.steps.map((s) => s.id)
      const order = ORDER[t.kind]
      expect(ids.every((id) => order.includes(id)), `${tag(t)}: ${ids.join(',')}`).toBe(true)
      expect(ids.map((id) => order.indexOf(id))).toEqual([...ids.map((id) => order.indexOf(id))].sort((a, b) => a - b))
      for (const id of must[t.kind]) expect(ids, tag(t)).toContain(id)
      if (t.kind !== 'ueberlagern') expect(ids.includes('ersatz')).toBe(t.frame.loads.some((l) => l.kind === 'line'))
    }
  })

  it('Gleichung wählen: Momente um das Festlager bzw. die Einspannung', () => {
    for (const t of SAMPLE) {
      const st = t.steps.find((s) => s.id === 'welche')
      if (st) expect(correctOf(st).content).toBe(`$\\sum M^{(${t.target.about})} = 0$`)
    }
  })

  it('Texte nennen nur Lagerkräfte und Punkte, die es in der Aufgabe gibt', () => {
    for (const t of SAMPLE) {
      const allowed = new Set(t.unknowns.map((u) => u.name))
      const texts = [t.instruction ?? '', t.note ?? '', t.resultText ?? '']
      for (const st of t.steps) {
        texts.push(st.question, st.hint, st.explanation.detailed, st.explanation.short)
        // falsche Freikörperbilder (Schritt 2d-3) zeigen absichtlich Größen, die das Lager nicht hat (Moment im Festlager, zwei Kräfte
        // im Loslager)
        for (const c of st.choices) if (st.id !== 'frei' || c.correct) texts.push(c.content, c.whyWrong?.detailed ?? '', c.whyWrong?.short ?? '')
      }
      for (const text of texts)
        for (const m of text.matchAll(/F_\{[AB][xy]\}|F_[AB](?![\w{])|M_[AB](?![\w{])/g)) expect(allowed.has(m[0]), `${tag(t)}: ${m[0]} in „${text}“`).toBe(true)
    }
  })

  it('Seile ziehen: außerhalb des Grenzfalls ist S für alle Werte positiv, beim Überlagern auch in jedem Lastfall', () => {
    let seen = 0
    for (const block of MECH_BLOCK_IDS)
      for (let s = 1; s <= 120; s++) {
        const t = task(block, s)
        if (t.kind === 'grenzfall' || !t.unknowns.some((u) => u.support.kind === 'seil')) continue
        seen++
        for (const m of t.values.get('S')!) expect(m.coef.n > 0n, tag(t)).toBe(true)
        for (const c of t.cases ?? []) for (const m of c.value) expect(m.coef.n > 0n, tag(t)).toBe(true)
      }
    expect(seen).toBeGreaterThan(30)
  })

  it('Einzelmoment mit Abstand malgenommen: Die Gleichung enthält M_0 mal einer Länge, die Einheiten passen nicht', () => {
    let seen = 0
    for (const t of SAMPLE) {
      const st = t.steps.find((x) => x.id === 'momente')
      for (const c of st?.choices.filter((x) => x.errorRuleId === 'tm-moment-mal-abstand') ?? []) {
        seen++
        expect(c.content, tag(t)).toMatch(/[al]\}?\{?\d*\}?\\cdot \d*M_0|[al]\\cdot \d*M_0/)
        // mit doppelten Längen (q_0 halb, M_0 doppelt) bliebe eine richtige Kraft gleich, ein Moment verdoppelte sich
        const env = ENVS[0]
        const longer = { ...env, L: env.L * 2, q: env.q / 2, M: env.M * 2 }
        const v = solveFor(t, c.content, t.target.name, env)!
        const w = solveFor(t, c.content, t.target.name, longer)!
        expect(close(v, w) || close(w, 2 * v), `${tag(t)}: ${c.content}`).toBe(false)
      }
    }
    expect(seen).toBeGreaterThan(5)
  })

  it('Grenze und Ersatzkraft: falsche Antworten nie gleichwertig zur richtigen', () => {
    const rel = (content: string) => (content.includes('\\le') ? 'le' : 'ge')
    const boundAt = (t: LetterTask, content: string, env: LetterEnv) => {
      const tex = content.replace(/^\$/, '').replace(/\$$/, '')
      const parsed = parseLatex(tex.split(/\\[lg]e /)[1])
      if (!parsed.ok) throw new Error(tex)
      return evaluate(parsed.expr, vars(t, env))
    }
    for (const t of SAMPLE) {
      const g = t.steps.find((x) => x.id === 'grenze')
      if (g) {
        const right = correctOf(g)
        for (const c of g.choices.filter((x) => !x.correct))
          expect(rel(c.content) !== rel(right.content) || ENVS.some((env) => !close(boundAt(t, c.content, env), boundAt(t, right.content, env))), `${tag(t)}: ${c.content}`).toBe(true)
      }
      const e = t.steps.find((x) => x.id === 'ersatz')
      if (e) {
        const parts = (content: string) => {
          const m = /^\$F_q = (.+)\$ bei \$x = (.+)\$$/.exec(content)
          if (!m) throw new Error(content)
          return ENVS.map((env) => {
            const a = parseLatex(m[1])
            const b = parseLatex(m[2])
            if (!a.ok || !b.ok) throw new Error(content)
            return [evaluate(a.expr, vars(t, env)), evaluate(b.expr, vars(t, env))]
          })
        }
        const right = parts(correctOf(e).content)
        for (const c of e.choices.filter((x) => !x.correct)) {
          const wrong = parts(c.content)
          expect(wrong.some((w, i) => !close(w[0], right[i][0]) || !close(w[1], right[i][1])), `${tag(t)}: ${c.content}`).toBe(true)
        }
      }
    }
  })

  it('Einheitenprobe: richtige Ergebnisse passen, Antworten mit dem Fehler „Einheiten“ nicht', () => {
    let seen = 0
    for (const t of SAMPLE)
      for (const st of t.steps)
        for (const c of st.choices.filter((x) => x.errorRuleId === 'tm-einheit')) {
          seen++
          const rhs = c.content.replace(/^\$/, '').replace(/\$$/, '')
          const parsed = parseLatex(rhs.slice(rhs.lastIndexOf('=') + 1))
          if (!parsed.ok) throw new Error(rhs)
          // doppelte Längen: Eine Kraft bliebe gleich, ein Moment verdoppelte sich; die Antwort passt nicht zur gesuchten Größe
          const moment = rhs.startsWith('M_')
          const env = ENVS[0]
          const v = evaluate(parsed.expr, vars(t, env))
          const longer = evaluate(parsed.expr, vars(t, { ...env, L: env.L * 2, q: env.q / 2, M: env.M * 2 }))
          expect(close(longer, moment ? 2 * v : v), `${tag(t)}: ${c.content}`).toBe(false)
        }
    expect(seen).toBeGreaterThan(50)
  })

  it('die Fehler der Stufe 5 kommen in Aufgaben vor, jeder steht auf einer Lernkarte', () => {
    const used = new Set<string>()
    for (const t of SAMPLE) for (const st of t.steps) for (const c of st.choices) if (c.errorRuleId) used.add(c.errorRuleId)
    const stage5 = ['tm-einheit', 'tm-abheben-vorzeichen', 'tm-grenze-anderes-lager', 'tm-grenze-umgedreht', 'tm-lastfall-vergessen', 'tm-lastfall-vorzeichen']
    expect(stage5.filter((id) => !used.has(id))).toEqual([])
    const onCards = new Set(MECH_CARD_LIST.flatMap((c) => c.errors))
    for (const id of stage5) expect(onCards.has(id), id).toBe(true)
  })

  it('Beispiele der neuen Lernkarten zeigen, worum es auf der Karte geht', () => {
    const shows: Record<string, (t: LetterTask) => boolean> = {
      'tm-buchstaben': (t) => t.kind === 'allgemein' && t.letters.length >= 2,
      'tm-grenzfall': (t) => t.kind === 'grenzfall',
      'tm-ueberlagern': (t) => t.kind === 'ueberlagern',
    }
    for (const card of MECH_CARD_LIST.filter((c) => c.id in shows)) {
      expect(card.level).toBe(5)
      expect(card.examples.length).toBeGreaterThan(0)
      for (const e of card.examples) {
        if (!('mech' in e)) throw new Error(`${card.id}: kein Mechanik-Beispiel`)
        expect(e.mech.level).toBe(5)
        expect(shows[card.id](task(e.mech.block as MechBlock, e.mech.seed)), `${card.id} ${e.mech.block}.5-${e.mech.seed}`).toBe(true)
      }
    }
  })
})

// ---------------------------------------------------------------- viele Nummern, Bilder, Bausteine, Abwechslung

describe('Lagerkräfte Stufe 5: Nummern und Bilder', () => {
  it('jede Nummer gibt eine Aufgabe, jede Art kommt mit jedem Baustein vor', () => {
    for (const block of MECH_BLOCK_IDS) {
      const kinds = new Set<string>()
      for (let s = 1; s <= 200; s++) kinds.add(task(block, s).kind)
      expect([...kinds].sort(), block).toEqual(block === 'einspannung' ? ['allgemein', 'ueberlagern'] : ['allgemein', 'grenzfall', 'ueberlagern'])
    }
    expect(() => buildLetterTask({ level: 5, seed: 520164 })).not.toThrow()
  })

  it('genaue Lösung: dieselbe wie aus den Schritten (keine Rundung, Brüche)', () => {
    for (const t of SAMPLE) expect(solveExact(t.frame)).toEqual(t.values)
  })

  it('Bild der Aufgabe: Tragwerk, Lager, Lasten, Maßketten mit Buchstaben, Steigungsdreiecke; keine Lagerkraft', () => {
    for (const t of SAMPLE) {
      const f = t.statics
      expect(f.reactions).toBeUndefined()
      expect(f.supports.map((s) => s.kind)).toEqual(t.frame.supports.map((s) => s.kind))
      expect(f.loads.map((l) => l.kind)).toEqual(t.frame.loads.map((l) => l.kind))
      expect(f.dimLabelsX).toHaveLength(Math.max(0, f.dimsX.length - 1))
      for (const label of [...(f.dimLabelsX ?? []), ...(f.dimLabelsY ?? [])]) expect(label, tag(t)).toMatch(t.frame.unit === 'a' ? /^\d*a(\/\d+)?$/ : /^\d*l(\/\d+)?$/)
      t.frame.loads.forEach((l, i) => {
        const fl = f.loads[i]
        if ((l.kind === 'force' || l.kind === 'rope') && (fl.kind === 'force' || fl.kind === 'rope')) expect(fl.angle?.slope ?? null).toEqual(l.dir.slope)
      })
      t.frame.supports.forEach((s, i) => {
        const fs = f.supports[i]
        if (s.kind === 'los' && fs.kind === 'los') expect(fs.slope ? [fs.slope.v, fs.slope.h] : null).toEqual(s.dir.slope ? [s.dir.slope.h, s.dir.slope.v] : null)
      })
    }
  })

  it('Freikörperbild: ohne Lager, genau die Unbekannten', () => {
    for (const t of SAMPLE) {
      const f = t.resultStatics
      expect(f.supports).toEqual([])
      expect(f.reactions!.map((r) => r.label).sort()).toEqual(t.unknowns.map((u) => u.name).sort())
    }
  })
})

describe('Lagerkräfte Stufe 5: Typischen Fehler zeigen', () => {
  it('jede Aufgabe hat im Freikörperbild genau einen typischen Fehler, das Bild der Aufgabe keinen', () => {
    for (const t of SAMPLE) {
      expect(t.statics.mistake).toBeUndefined()
      const m = t.resultStatics.mistake!
      expect(m, tag(t)).toBeDefined()
      expect(m.values[0].name).toBe(t.target.name)
      for (const v of m.values) expect(close(v.wrong, v.right), `${tag(t)} ${v.name}`).toBe(false)
      for (const v of m.values) expect(m.caption).toContain(`$${v.name} = ${v.wrongTex}$ statt $${v.rightTex}$`)
      if (m.load !== undefined) expect(m.load).toBeLessThan(t.frame.loads.length)
      if (t.kind === 'ueberlagern') expect(m.caption).toContain('im Lastfall')
    }
  })

  it('Fehler in der Momentengleichung: Kräfte richtig weitergerechnet (Gleichgewicht in x und y mit den falschen Werten)', () => {
    const env = { F: 1.3, G: 0.7, q: 1.1, M: 2.3, L: 1.7 }
    for (const t of SAMPLE) {
      const m = t.resultStatics.mistake!
      if (m.kind !== 'moment') continue
      const f = numericFrame(t.frame, env)
      const k = scaleOf(t.frame, env)
      const wrong = (name: string) => m.values.find((v) => v.name === name)?.wrong ?? pValue(t.values.get(name)!, env)
      const b = balance(f, t.unknowns, wrong, k, { x: 0, y: 0 })
      expect(Math.abs(b.fx), tag(t)).toBeLessThan(1e-3)
      expect(Math.abs(b.fy), tag(t)).toBeLessThan(1e-3)
      // die Probe um den anderen Punkt geht nicht auf, oder schon die Einheiten passen nicht
      expect(m.caption.includes('Einheitenprobe') || m.caption.includes('geht damit nicht auf'), `${tag(t)}: ${m.caption}`).toBe(true)
      if (m.probe) expect(Math.abs(m.probe.rest)).toBeGreaterThan(1e-9)
    }
  })

  it('falsche Ersatzkraft: Die Probe merkt es nicht, nur die Einheitenprobe bei q_0 ohne Länge', () => {
    let seen = 0
    for (const t of SAMPLE) {
      const m = t.resultStatics.mistake!
      if (m.kind !== 'ersatz') continue
      seen++
      expect(m.load).toBe(t.frame.loads.findIndex((l) => l.kind === 'line'))
      expect(m.caption.includes(m.rule === 'tm-strecke-q0' ? 'Einheitenprobe' : 'merkt das nicht'), `${tag(t)}: ${m.caption}`).toBe(true)
    }
    expect(seen).toBeGreaterThan(10)
  })

  it('viele verschiedene Fehler, beide Arten', () => {
    const rules = new Set(SAMPLE.map((t) => t.resultStatics.mistake!.rule))
    const kinds = new Set(SAMPLE.map((t) => t.resultStatics.mistake!.kind))
    expect(rules.size).toBeGreaterThanOrEqual(10)
    expect([...kinds].sort()).toEqual(['ersatz', 'moment'])
  })
})

describe('Lagerkräfte Stufe 5: Bausteine und Abwechslung', () => {
  it('Bausteine der Aufgabe: der eigene zuerst, passen zusammen, stehen in den spielbaren Mengen, stecken im Tragwerk', () => {
    const playable = new Set(LAGER_PLAYABLE_COMBOS[5].map((c) => c.split('+').sort().join('+')))
    for (const t of SAMPLE) {
      const own = formatTaskNumber(t.ref).split('.')[0]
      expect(t.blocks[0]).toBe(own)
      expect(letterTaskBlocks(t.ref)).toEqual(t.blocks)
      expect(playable.has([...t.blocks].sort().join('+')), t.blocks.join('+')).toBe(true)
      for (const a of t.blocks) for (const b of t.blocks) expect(compatibleBlocks(a, b)).toBe(true)
      const has = (b: MechBlock) => t.blocks.includes(b)
      const second = t.frame.supports[1]
      expect(t.frame.supports[0].kind === 'einspannung').toBe(has('einspannung'))
      expect(t.frame.shape !== 'balken').toBe(has('rahmen'))
      expect(t.frame.loads.some((l) => l.kind === 'line')).toBe(has('streckenlast'))
      expect(t.frame.loads.some((l) => l.kind === 'moment')).toBe(has('einzelmoment'))
      expect(t.frame.loads.some((l) => l.kind === 'force' && l.dir.slope !== null)).toBe(has('einzelkraft'))
      expect(t.frame.loads.some((l) => l.kind === 'rope') || second?.kind === 'seil').toBe(has('seil'))
      expect((second?.kind === 'los' && second.dir.slope !== null) || second?.kind === 'pendel').toBe(has('schraeglager'))
    }
  })

  it('neue Nummer: nur angekreuzte Bausteine', () => {
    const choices: readonly (readonly MechBlock[])[] = [['seil'], ['schraeglager', 'rahmen'], ['einspannung', 'streckenlast'], ['einzelkraft', 'einzelmoment', 'seil']]
    for (const chosen of choices) {
      const parts = new Set<string>(chosen)
      for (let i = 0; i < 30; i++) {
        const seed = nextLagerSeed(5, parts)
        for (const b of letterTaskBlocks({ level: 5, seed })) expect(parts.has(b), `${chosen.join('+')}: ${b}`).toBe(true)
      }
    }
  })

  // Kennzahlen aus docs/PLAN-M2b.md: unter 200 Aufgaben mindestens 100 Formen, keine öfter als 3 von 100
  it.each([...MECH_BLOCK_IDS])('Stufe 5, %s: mindestens 100 Formen unter 200, keine öfter als 3 %%', (block) => {
    const stats = varietyStats(Array.from({ length: 200 }, (_, i) => task(block, i + 1).form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})
