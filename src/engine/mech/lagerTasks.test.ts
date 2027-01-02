import { describe, expect, it } from 'vitest'
import { MECH_CARD_LIST } from '../explain/mechCards.ts'
import type { GuidedStep } from '../guided/types.ts'
import { ratToNumber } from '../rational.ts'
import { type Level, blockSeed, formatTaskNumber, parseTaskNumber } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { MECH_ERROR_RULES } from './errorRules.ts'
import { LAGER_BLOCK_IDS, type LagerBlock, type MechTask, buildLagerTask, lagerTaskBlocks } from './lagerTasks.ts'
import { nextLagerSeed } from './mechEngine.ts'
import { type Beam, type Load, type Reactions } from './model.ts'

// Tätigkeit „Lagerkräfte“ (M11 Schritt 1a): jede Aufgabe gegen eine unabhängige Gegenprobe mit Kommazahlen
// (Streckenlasten numerisch integriert, Momente um mehrere Punkte), Antworten und Gleichungen nachgerechnet, Bilder,
// Fehler, Lernkarten und Abwechslung.

const LEVELS: readonly Level[] = [1, 2, 3]
const n = ratToNumber
const task = (block: LagerBlock, level: Level, s: number) => buildLagerTask({ level, seed: blockSeed(block, s) })
const sample = (count: number): MechTask[] =>
  LEVELS.flatMap((level) => LAGER_BLOCK_IDS.flatMap((block) => Array.from({ length: count }, (_, i) => task(block, level, i + 1))))
const SAMPLE = sample(60)

// ---------------------------------------------------------------- Gegenprobe mit Kommazahlen

// Streckenlast als Funktion q(x) nach unten, unabhängig von der Ersatzkraft der Engine
function lineDensity(l: Extract<Load, { kind: 'line' }>) {
  const x1 = n(l.x1)
  const x2 = n(l.x2)
  const q0 = n(l.q0)
  return (x: number) => (l.shape === 'rect' ? q0 : l.shape === 'rise' ? (q0 * (x - x1)) / (x2 - x1) : (q0 * (x2 - x)) / (x2 - x1))
}

// Kraft in x und y und Moment um p aller Lasten und Lagerkräfte (Momente gegen den Uhrzeigersinn positiv)
function balance(beam: Beam, re: Reactions, p: number) {
  let fx = 0
  let fy = 0
  let m = 0
  const point = (x: number, px: number, py: number) => {
    fx += px
    fy += py
    m += (x - p) * py
  }
  for (const l of beam.loads) {
    if (l.kind === 'force') point(n(l.x), n(l.fx), n(l.fy))
    else if (l.kind === 'moment') m += n(l.m)
    else {
      const q = lineDensity(l)
      const x1 = n(l.x1)
      const steps = 4000
      const dx = (n(l.x2) - x1) / steps
      for (let i = 0; i < steps; i++) {
        const x = x1 + (i + 0.5) * dx
        point(x, 0, -q(x) * dx)
      }
    }
  }
  const s = beam.supports
  if (s.kind === 'festlos' && re.kind === 'festlos') {
    point(n(s.fest.x), n(re.festX), n(re.festY))
    point(n(s.los.x), 0, n(re.los))
  } else if (s.kind === 'einspannung' && re.kind === 'einspannung') {
    point(n(s.x), n(re.x), n(re.y))
    m += n(re.m)
  } else throw new Error('Lager und Lagerkräfte passen nicht zusammen')
  return { fx, fy, m }
}

// ---------------------------------------------------------------- Zahlen und Gleichungen aus den Antworten lesen

const toJs = (tex: string) =>
  tex
    .replace(/\\tfrac\{(\d+)\}\{(\d+)\}/g, '($1/$2)')
    .replace(/\{,\}/g, '.')
    .replace(/\\cdot/g, '*')
    .replace(/\\,/g, '*')

// Wert hinter dem Gleichheitszeichen, z. B. „$F_B = -2{,}5\,\mathrm{kN}$“
function valueIn(content: string): number {
  const m = /=\s*(-?(?:\d+(?:\{,\}\d+)?|\\tfrac\{\d+\}\{\d+\}))\\,\\mathrm/.exec(content)
  if (!m) throw new Error(`Keine Zahl in ${content}`)
  return Number(Function(`return ${toJs(m[1])}`)())
}

// Momentengleichung „$-4\,F_A + 3\cdot 5 + 7 = 0$“ als a·u + b; Wert der Unbekannten oder null, wenn sie fehlt
function solveContent(content: string, unknown: string): number | null {
  const lhs = content.replace(/^\$/, '').replace(/ = 0\$$/, '')
  const js = toJs(lhs.split(unknown).join('u'))
  const f = Function('u', `return ${js}`) as (u: number) => number
  const b = f(0)
  const a = f(1) - b
  return Math.abs(a) < 1e-12 ? null : -b / a
}

const mainValue = (re: Reactions) => (re.kind === 'festlos' ? re.los : re.m)
const isEstimate = (st: GuidedStep) => st.estimate !== undefined

// ---------------------------------------------------------------- Tests

describe('Lagerkräfte: Gegenprobe', () => {
  it('Gleichgewicht in x, y und um vier Punkte (Kommazahlen, Streckenlast integriert)', () => {
    for (const t of SAMPLE) {
      const L = n(t.beam.length)
      for (const p of [0, L / 2, L, 1.37]) {
        const b = balance(t.beam, t.reactions, p)
        expect(Math.abs(b.fx), formatTaskNumber(t.ref)).toBeLessThan(1e-9)
        expect(Math.abs(b.fy), formatTaskNumber(t.ref)).toBeLessThan(1e-6)
        expect(Math.abs(b.m), formatTaskNumber(t.ref)).toBeLessThan(1e-6)
      }
    }
  })

  it('Zahlen gehen ohne Taschenrechner auf (Stufe 1 halbe, sonst Viertel; höchstens 40)', () => {
    for (const t of SAMPLE) {
      const re = t.reactions
      const values = re.kind === 'festlos' ? [re.los, re.festY, re.festX] : [re.m, re.y, re.x]
      const step = t.ref.level === 1 ? 2 : 4
      for (const v of values) {
        expect(Number.isInteger(n(v) * step)).toBe(true)
        expect(Math.abs(n(v))).toBeLessThanOrEqual(40)
      }
      expect(n(t.target.value)).not.toBe(0)
    }
  })

  it('richtige Momentengleichung liefert die Lagerkraft, falsche nie denselben Wert', () => {
    for (const t of SAMPLE) {
      const step = t.steps.find((st) => st.id === 'momente')!
      const want = n(t.target.value)
      // gesuchte Größe gleich dem Wert der Engine (Gegenprobe oben)
      const re = t.reactions
      expect(want).toBe(n(t.target.kind === 'fest' && re.kind === 'festlos' ? re.festY : mainValue(re)))
      for (const c of step.choices) {
        const got = solveContent(c.content, t.target.name)
        if (c.correct) expect(got, `${formatTaskNumber(t.ref)} ${c.content}`).toBeCloseTo(want, 9)
        else if (got !== null) expect(Math.abs(got - want), `${formatTaskNumber(t.ref)} ${c.content}`).toBeGreaterThan(1e-9)
      }
    }
  })

  it('Werte in den Antworten: richtig gleich der Engine, falsch nie gleich', () => {
    for (const t of SAMPLE) {
      const re = t.reactions
      const truth: Record<string, number> =
        re.kind === 'festlos' ? { wert: n(t.target.value), fy: n(re.festY), fx: n(re.festX) } : { wert: n(re.m), fy: n(re.y), fx: n(re.x) }
      for (const st of t.steps) {
        if (!(st.id in truth)) continue
        for (const c of st.choices) {
          const v = valueIn(c.content)
          if (c.correct) expect(v, `${formatTaskNumber(t.ref)} ${st.id}`).toBeCloseTo(truth[st.id], 9)
          else expect(Math.abs(v - truth[st.id]), `${formatTaskNumber(t.ref)} ${st.id} ${c.content}`).toBeGreaterThan(1e-9)
        }
      }
    }
  })

  it('Ersatzkraft der Streckenlast: Fläche und Schwerpunkt numerisch', () => {
    let seen = 0
    for (const t of SAMPLE) {
      const step = t.steps.find((st) => st.id === 'ersatz')
      const line = t.beam.loads.find((l) => l.kind === 'line')
      if (!step || !line || line.kind !== 'line') continue
      seen++
      const q = lineDensity(line)
      const x1 = n(line.x1)
      const steps = 4000
      const dx = (n(line.x2) - x1) / steps
      let force = 0
      let moment = 0
      for (let i = 0; i < steps; i++) {
        const x = x1 + (i + 0.5) * dx
        force += q(x) * dx
        moment += x * q(x) * dx
      }
      const correct = step.choices.find((c) => c.correct)!.content
      const m = /F_q = (.+?)\\,\\mathrm\{kN\}\$ bei \$x = (.+?)\\,\\mathrm\{m\}/.exec(correct)!
      expect(Number(Function(`return ${toJs(m[1])}`)())).toBeCloseTo(force, 6)
      expect(Number(Function(`return ${toJs(m[2])}`)())).toBeCloseTo(moment / force, 6)
      for (const c of step.choices) if (!c.correct) expect(c.content).not.toBe(correct)
    }
    expect(seen).toBeGreaterThan(50)
  })

  it('Probe: die ausgerechnete Gleichung geht mit Kommazahlen auf', () => {
    for (const t of SAMPLE.filter((x) => x.ref.level === 3)) {
      const step = t.steps.find((st) => st.id === 'probe')!
      const est = Array.isArray(step.established) ? step.established[0] : step.established
      const lhs = /\\colon\\ (.+) = 0$/.exec(est!)![1]
      expect(Math.abs(Number(Function(`return ${toJs(lhs)}`)())), formatTaskNumber(t.ref)).toBeLessThan(1e-9)
    }
  })
})

describe('Lagerkräfte: Schritte und Fehler', () => {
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

  it('Schritte je Stufe: 1 eine Gleichung, 2 dazu schätzen und alle Lagerkräfte, 3 vorweg freischneiden, dazu Gleichung wählen und Probe', () => {
    for (const t of SAMPLE) {
      const ids = t.steps.map((st) => st.id)
      expect(ids).toContain('momente')
      expect(ids).toContain('wert')
      expect(ids.includes('ersatz')).toBe(t.beam.loads.some((l) => l.kind === 'line'))
      if (t.ref.level === 1) expect(ids.filter((id) => !['ersatz', 'welche', 'momente', 'wert'].includes(id))).toEqual([])
      if (t.ref.level >= 2) expect(ids).toContain('fy')
      // Stufe 3 beginnt mit dem Freischneiden (Schritt 2d-3), dann schätzen
      expect(ids[0] === 'frei').toBe(t.ref.level === 3)
      if (t.ref.level >= 2) expect(ids[t.ref.level === 3 ? 1 : 0]).toBe('schaetzen')
      expect(ids.includes('welche')).toBe(t.ref.level !== 2)
      expect(ids.includes('probe')).toBe(t.ref.level === 3)
      const fx = t.reactions.kind === 'festlos' ? t.reactions.festX : t.reactions.x
      if (t.ref.level >= 2) expect(ids.includes('fx')).toBe(n(fx) !== 0)
      // die senkrechte Festlagerkraft nur in Stufe 1 als einzige gesuchte Größe
      if (t.target.kind === 'fest') expect(t.ref.level).toBe(1)
    }
  })

  it('Stufe 1 fragt nach Loslagerkraft, Festlagerkraft oder Einspannmoment', () => {
    const kinds = new Set(SAMPLE.filter((t) => t.ref.level === 1).map((t) => t.target.kind))
    expect([...kinds].sort()).toEqual(['einspannung', 'fest', 'los'])
  })

  it('Schätzen: alle Antworten zählen, die Auflösung passt zum Vorzeichen', () => {
    for (const t of SAMPLE.filter((x) => x.ref.level >= 2)) {
      const st = t.steps.find(isEstimate)!
      expect(st.choices.every((c) => c.correct && !c.errorRuleId)).toBe(true)
      const positive = n(mainValue(t.reactions)) > 0
      const expected = t.reactions.kind === 'festlos' ? (positive ? 'oben' : 'unten') : positive ? 'gegen' : 'mit'
      expect(st.estimate!.truth).toBe(expected)
      expect(st.choices.map((c) => c.id)).toContain(expected)
    }
  })

  it('Texte nennen nur Lagerkräfte und Punkte, die es in der Aufgabe gibt', () => {
    for (const t of SAMPLE) {
      const s = t.beam.supports
      const allowed =
        s.kind === 'festlos'
          ? new Set([`F_{${s.fest.name}x}`, `F_{${s.fest.name}y}`, `F_${s.los.name}`])
          : new Set([`F_{${s.name}x}`, `F_{${s.name}y}`, `M_${s.name}`])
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

  it('Gleichung wählen und Probe: richtiger Momentenpunkt', () => {
    for (const t of SAMPLE) {
      const s = t.beam.supports
      const about = s.kind === 'einspannung' ? s.name : t.target.kind === 'fest' ? s.los.name : s.fest.name
      const other = s.kind === 'einspannung' ? s.free.name : t.target.kind === 'fest' ? s.fest.name : s.los.name
      const welche = t.steps.find((st) => st.id === 'welche')
      if (welche) expect(welche.choices.find((c) => c.correct)!.content).toBe(`$\\sum M^{(${about})} = 0$`)
      const probe = t.steps.find((st) => st.id === 'probe')
      if (probe) expect(probe.choices.find((c) => c.correct)!.content).toBe(`$\\sum M^{(${other})} = 0$`)
    }
  })

  it('falsche Werte haben dieselbe Form wie richtige (Vielfache von 1/4)', () => {
    for (const t of SAMPLE)
      for (const st of t.steps.filter((x) => ['wert', 'fy', 'fx'].includes(x.id)))
        for (const c of st.choices) expect(Number.isInteger(valueIn(c.content) * 4), `${formatTaskNumber(t.ref)} ${c.content}`).toBe(true)
  })

  it('Hinweis zum Minus nur bei negativem gezeigtem Ergebnis, beim Moment mit Drehsinn', () => {
    for (const t of SAMPLE) {
      const re = t.reactions
      const shown = t.ref.level === 1 ? [t.target.value] : re.kind === 'festlos' ? [re.los, re.festY, re.festX] : [re.m, re.y, re.x]
      expect(t.resultNote !== undefined, formatTaskNumber(t.ref)).toBe(shown.some((v) => n(v) < 0))
      const momentNegative = re.kind === 'einspannung' && n(re.m) < 0
      if (t.resultNote) expect(t.resultNote.includes('Moment dreht')).toBe(momentNegative)
    }
  })

  it('jede Fehlerregel kommt in Aufgaben vor (die der Stufen 4 und 5 prüfen frameTasks.test.ts und letterTasks.test.ts, die des Freischneidens freeBodyTasks.test.ts, die der Bestimmtheit bestimmtTasks.test.ts, die der mehrteiligen Tragwerke gelenkTasks.test.ts, die der Ausnahmewinkel ausnahmeTasks.test.ts, die der Fachwerke trussTasks.test.ts)', () => {
    const used = new Set<string>()
    for (const t of sample(150)) for (const st of t.steps) for (const c of st.choices) if (c.errorRuleId) used.add(c.errorRuleId)
    const later = new Set([
      ...['tm-lager-senkrecht', 'tm-waagrecht-ohne-moment', 'tm-hebelarm-schraeg', 'tm-seil-umlenkung', 'tm-betrag-summe', 'tm-winkel-vertauscht', 'tm-winkel-quadrant'],
      ...['tm-einheit', 'tm-abheben-vorzeichen', 'tm-grenze-anderes-lager', 'tm-grenze-umgedreht', 'tm-lastfall-vergessen', 'tm-lastfall-vorzeichen'],
    ])
    expect(MECH_ERROR_RULES.map((r) => r.id).filter((id) => !used.has(id) && !later.has(id) && !id.startsWith('tm-frei-') && !id.startsWith('tm-bestimmt-') && !id.startsWith('tm-gelenk-') && !id.startsWith('tm-ausnahme-') && !id.startsWith('tm-fachwerk-'))).toEqual([])
  })

  it('jede Fehlerregel hat Katalogbeispiel und Text und steht auf einer Lernkarte', () => {
    const onCards = new Set(MECH_CARD_LIST.flatMap((c) => c.errors))
    expect(new Set(MECH_ERROR_RULES.map((r) => r.id)).size).toBe(MECH_ERROR_RULES.length)
    for (const r of MECH_ERROR_RULES) {
      expect(r.id.startsWith('tm-')).toBe(true)
      expect(r.wrongFormula.length).toBeGreaterThan(3)
      expect(r.why.detailed.length).toBeGreaterThan(30)
      expect(r.why.short.length).toBeGreaterThan(5)
      expect(onCards.has(r.id), r.id).toBe(true)
    }
    for (const id of onCards) expect(ruleIds.has(id), id).toBe(true)
  })

  it('Beispiele der Lernkarten zeigen, worum es auf der Karte geht', () => {
    const shows: Record<string, (t: MechTask) => boolean> = {
      'tm-gleichgewicht': () => true,
      'tm-moment': (t) => t.steps.some((st) => st.id === 'momente'),
      'tm-lager': (t) => t.beam.supports.kind === 'einspannung',
      'tm-schraeg': (t) => t.beam.loads.some((l) => l.kind === 'force' && l.slope !== undefined),
      'tm-streckenlast': (t) => t.beam.loads.some((l) => l.kind === 'line'),
    }
    // die Karten der Stufe 4 prüft frameTasks.test.ts
    for (const card of MECH_CARD_LIST.filter((c) => c.id in shows)) {
      expect(card.examples.length).toBeGreaterThan(0)
      for (const e of card.examples) {
        if (!('mech' in e)) throw new Error(`${card.id}: kein Mechanik-Beispiel`)
        const t = task(e.mech.block as LagerBlock, e.mech.level, e.mech.seed)
        expect(shows[card.id](t), `${card.id} ${e.mech.block}.${e.mech.level}-${e.mech.seed}`).toBe(true)
      }
    }
  })
})

describe('Lagerkräfte: Bilder', () => {
  it('Bild der Aufgabe passt zum Balken und verrät keine Lagerkraft', () => {
    for (const t of SAMPLE) {
      const f = t.statics
      const s = t.beam.supports
      expect(f.reactions).toBeUndefined()
      expect(f.beam).toEqual({ x1: 0, x2: n(t.beam.length) })
      expect(f.supports.map((x) => [x.kind, x.x])).toEqual(
        s.kind === 'festlos' ? [['fest', n(s.fest.x)], ['los', n(s.los.x)]] : [['einspannung', n(s.x)]],
      )
      expect(f.loads).toHaveLength(t.beam.loads.length)
      t.beam.loads.forEach((l, i) => {
        const d = f.loads[i]
        expect(d.kind).toBe(l.kind)
        if (l.kind === 'force' && d.kind === 'force') {
          expect([d.x, d.fx, d.fy]).toEqual([n(l.x), n(l.fx), n(l.fy)])
          expect(d.slope ? [d.slope.h, d.slope.v] : null).toEqual(l.slope ? [l.slope.h, l.slope.v] : null)
        }
        if (l.kind === 'moment' && d.kind === 'moment') expect([d.x, d.ccw]).toEqual([n(l.x), n(l.m) > 0])
        if (l.kind === 'line' && d.kind === 'line') expect([d.x1, d.x2, Math.max(d.q1, d.q2)]).toEqual([n(l.x1), n(l.x2), n(l.q0)])
      })
      // Maßkette: aufsteigend, mit Balkenenden, Lagern und allen Angriffspunkten
      expect([...f.dims].sort((a, b) => a - b)).toEqual(f.dims)
      const must = [0, n(t.beam.length), ...f.supports.map((x) => x.x), ...f.loads.flatMap((l) => (l.kind === 'line' ? [l.x1, l.x2] : [l.x]))]
      for (const x of must) expect(f.dims).toContain(x)
    }
  })

  it('Bild zum Ergebnis: genau die drei Lagerkräfte mit ihren Namen, ohne Lager', () => {
    for (const t of SAMPLE) {
      const f = t.resultStatics
      expect(f.supports).toEqual([])
      const re = t.reactions
      const s = t.beam.supports
      const names =
        s.kind === 'festlos' ? [`F_{${s.fest.name}x}`, `F_{${s.fest.name}y}`, `F_${s.los.name}`] : [`F_{${s.name}x}`, `F_{${s.name}y}`, `M_${s.name}`]
      expect(f.reactions!.map((r) => r.label)).toEqual(names)
      // die Namen stehen auch im Ergebnis, dort mit Wert
      for (const name of names) expect((t.resultText ?? '').includes(`${name} = `) || t.ref.level === 1).toBe(true)
      expect(f.reactions!.map((r) => r.dir)).toEqual(re.kind === 'festlos' ? ['x', 'y', 'y'] : ['x', 'y', 'm'])
    }
  })
})

describe('Lagerkräfte: Nummern, Auswahl, Abwechslung', () => {
  it('Nummer mit Baustein hin und zurück, dieselbe Nummer gibt dieselbe Aufgabe', () => {
    const ref = { level: 2 as Level, seed: blockSeed('streckenlast', 4711) }
    expect(formatTaskNumber(ref)).toBe('streckenlast.2-4711')
    expect(parseTaskNumber('streckenlast.2-4711')).toEqual(ref)
    expect(buildLagerTask(ref).form).toBe(buildLagerTask({ ...ref }).form)
  })

  it('Bausteine der Aufgabe: der eigene immer, Stufe 1 nur er', () => {
    for (const t of SAMPLE) {
      const own = formatTaskNumber(t.ref).split('.')[0] as LagerBlock
      expect(t.blocks[0]).toBe(own)
      expect(lagerTaskBlocks(t.ref)).toEqual(t.blocks)
      if (t.ref.level === 1) expect(t.blocks).toEqual([own])
      if (t.blocks.includes('streckenlast')) expect(t.beam.loads.some((l) => l.kind === 'line')).toBe(true)
      if (t.blocks.includes('einzelmoment')) expect(t.beam.loads.some((l) => l.kind === 'moment')).toBe(true)
      expect(t.beam.supports.kind === 'einspannung').toBe(t.blocks.includes('einspannung'))
    }
  })

  it('neue Nummer: nur angekreuzte Bausteine', () => {
    const choices: readonly (readonly LagerBlock[])[] = [['einzelkraft'], ['einspannung'], ['streckenlast', 'einzelmoment'], ['einzelkraft', 'einspannung']]
    for (const level of LEVELS)
      for (const chosen of choices) {
        const parts = new Set<string>(chosen)
        for (let i = 0; i < 30; i++) {
          const seed = nextLagerSeed(level, parts)
          for (const b of lagerTaskBlocks({ level, seed })) expect(parts.has(b), `${level} ${chosen.join('+')}: ${b}`).toBe(true)
        }
      }
  })

  // Kennzahlen aus docs/PLAN-M2b.md: unter 200 Aufgaben mindestens 100 Formen, keine öfter als 3 von 100
  const cells = LEVELS.flatMap((level) => LAGER_BLOCK_IDS.map((block) => [level, block] as const))
  it.each(cells)('Stufe %i, %s: mindestens 100 Formen unter 200, keine öfter als 3 %%', (level, block) => {
    const stats = varietyStats(Array.from({ length: 200 }, (_, i) => task(block, level, i + 1).form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})
