import { describe, expect, it } from 'vitest'
import { ratToNumber } from '../rational.ts'
import { type Level, blockSeed, formatTaskNumber } from '../tasks/taskNumber.ts'
import { MECH_ERROR_RULES } from './errorRules.ts'
import { type FrameTask, MECH_BLOCK_IDS, buildFrameTask } from './frameTasks.ts'
import { LAGER_BLOCK_IDS, type MechTask, buildLagerTask } from './lagerTasks.ts'
import type { StaticsMistake } from './mistake.ts'
import type { Load } from './model.ts'
import type { PLoad, Pt, Unknown } from './planar.ts'

// „Typischen Fehler zeigen“ (M11 Schritt 1b-2b): Jede Aufgabe hat im Freikörperbild einen typischen Fehler. Gegenprobe
// unabhängig von der Engine: Gleichgewicht mit eigenen Summen (Streckenlasten numerisch integriert, Winkel mit Math.cos und
// Math.sin), jeder falsche Wert aus der Beschreibung des Fehlers neu gerechnet, Folgewerte und Probe nachgerechnet.

const n = ratToNumber
const T = String.raw
const ERSATZ_RULES = new Set(['tm-strecke-q0', 'tm-strecke-ort', 'tm-dreieck-mitte', 'tm-dreieck-seite', 'tm-dreieck-voll'])
const close = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b))
// Wert eines Fehlers, wie er aus seiner Beschreibung folgt, und was die Erklärung dann sagen muss (z. B. welcher Anteil)
type Candidate = { readonly value: number; readonly phrase?: string }
const fits = (m: StaticsMistake, candidates: readonly Candidate[]) => candidates.some((c) => close(m.values[0].wrong, c.value) && (c.phrase === undefined || m.caption.includes(c.phrase)))
// Fehler, die nicht von sich aus nur die Momentengleichung betreffen: Die Erklärung sagt, dass sie nur dort passieren
// (sonst stimmten die weitergerechneten Werte und der Satz zur Probe nicht; Befund der Prüfung vom 16.11.2026)
const SCOPED_RULES = new Set(['tm-drehsinn', 'tm-nicht-zerlegt', 'tm-komponenten-vertauscht', 'tm-lager-senkrecht', 'tm-seil-umlenkung'])

const LAGER: MechTask[] = ([1, 2, 3] as Level[]).flatMap((level) =>
  LAGER_BLOCK_IDS.flatMap((block) => Array.from({ length: 50 }, (_, i) => buildLagerTask({ level, seed: blockSeed(block, i + 1) }))),
)
const FRAMES: FrameTask[] = MECH_BLOCK_IDS.flatMap((block) => Array.from({ length: 50 }, (_, i) => buildFrameTask({ level: 4, seed: blockSeed(block, i + 1) })))

// Streckenlast numerisch (Simpsonregel, für lineare Lasten bis auf Rundung genau): Betrag und Schwerpunkt; die
// Mittelpunktregel war bei großen Lasten für die Toleranz zu ungenau
function integrate(x1: number, x2: number, q: (x: number) => number): { readonly force: number; readonly at: number } {
  const steps = 600
  const h = (x2 - x1) / steps
  let f = 0
  let m = 0
  for (let i = 0; i <= steps; i++) {
    const x = x1 + i * h
    const w = i === 0 || i === steps ? 1 : i % 2 === 1 ? 4 : 2
    f += (w * q(x) * h) / 3
    m += (w * x * q(x) * h) / 3
  }
  return { force: f, at: m / f }
}
const density = (shape: 'rect' | 'rise' | 'fall', x1: number, x2: number, q0: number) => (x: number) =>
  shape === 'rect' ? q0 : shape === 'rise' ? (q0 * (x - x1)) / (x2 - x1) : (q0 * (x2 - x)) / (x2 - x1)

// falsche Ersatzkraft der Streckenlast aus der Beschreibung des Fehlers: Kandidaten (Betrag nach unten, Stelle)
function wrongResultants(rule: string, shape: 'rect' | 'rise' | 'fall', x1: number, x2: number, q0: number): { readonly force: number; readonly at: number }[] {
  const right = integrate(x1, x2, density(shape, x1, x2, q0))
  const len = x2 - x1
  if (rule === 'tm-strecke-q0') return [{ force: q0, at: right.at }]
  if (rule === 'tm-strecke-ort') return [{ force: right.force, at: x1 }, { force: right.force, at: x2 }]
  if (rule === 'tm-dreieck-mitte') return [{ force: right.force, at: (x1 + x2) / 2 }]
  if (rule === 'tm-dreieck-seite') return [{ force: right.force, at: shape === 'rise' ? x1 + len / 3 : x2 - len / 3 }]
  if (rule === 'tm-dreieck-voll') return [{ force: q0 * len, at: right.at }]
  throw new Error(rule)
}

// loadName: wie die Erklärung die Last nennt, bei der der Fehler passiert (Nummer → Wort oder Formel)
function commonChecks(m: StaticsMistake | undefined, reactions: readonly string[], loadName: (i: number) => string | null, targetName: string, context: string): asserts m is StaticsMistake {
  expect(m, context).toBeDefined()
  if (!m) return
  expect(MECH_ERROR_RULES.some((r) => r.id === m.rule), `${context} ${m.rule}`).toBe(true)
  expect(ERSATZ_RULES.has(m.rule), `${context} ${m.rule}`).toBe(m.kind === 'ersatz')
  expect(m.values[0].name, context).toBe(targetName)
  for (const v of m.values) expect(reactions, `${context} ${v.name}`).toContain(v.name)
  expect(new Set(m.values.map((v) => v.name)).size, context).toBe(m.values.length)
  if (m.load !== undefined) {
    const name = loadName(m.load)
    expect(name, context).not.toBeNull()
    // Last, die rot wird, steht auch in der Erklärung (die falsche Ersatzkraft nennt immer die Streckenlast bzw. q_0)
    if (name && m.kind === 'moment') expect(m.caption, `${context} ${m.caption}`).toContain(name)
  }
  expect(m.caption.startsWith('Rot: Wer '), `${context} ${m.caption}`).toBe(true)
  expect(m.caption, context).not.toMatch(/undefined|NaN|Infinity/)
  for (const v of m.values) expect(m.caption, `${context} ${m.caption}`).toContain(`$${v.name} = ${v.wrongTex}$ statt $${v.rightTex}$`)
  if (m.kind === 'ersatz') expect(m.probe, context).toBeUndefined()
}

// ---------------------------------------------------------------- Stufen 1 bis 3

// Kraft nach oben und Moment um xp einer Last (Streckenlast numerisch)
function beamLoad(l: Load, xp: number): { readonly fy: number; readonly fx: number; readonly m: number; readonly at: number } {
  if (l.kind === 'moment') return { fy: 0, fx: 0, m: n(l.m), at: n(l.x) }
  if (l.kind === 'force') return { fy: n(l.fy), fx: n(l.fx), m: (n(l.x) - xp) * n(l.fy), at: n(l.x) }
  const r = integrate(n(l.x1), n(l.x2), density(l.shape, n(l.x1), n(l.x2), n(l.q0)))
  return { fy: -r.force, fx: 0, m: (r.at - xp) * -r.force, at: r.at }
}

// Momentenpunkt, Faktor der gesuchten Größe und der andere Punkt der Momentengleichung (Stelle und Name)
function beamEquation(t: MechTask) {
  const s = t.beam.supports
  if (s.kind === 'einspannung') return { xp: n(s.x), coef: 1, xOther: n(s.free.x), xq: n(s.free.x), p: s.name, other: s.free.name }
  const fest = n(s.fest.x)
  const los = n(s.los.x)
  return t.target.kind === 'fest'
    ? { xp: los, coef: fest - los, xOther: fest, xq: fest, p: s.los.name, other: s.fest.name }
    : { xp: fest, coef: los - fest, xOther: los, xq: los, p: s.fest.name, other: s.los.name }
}

// falscher Wert der gesuchten Größe aus der Beschreibung des Fehlers in der Momentengleichung (Kandidaten)
function beamMomentCandidates(t: MechTask, m: StaticsMistake): Candidate[] {
  const { xp, coef, xOther, p: pn, other } = beamEquation(t)
  const L = n(t.beam.length)
  const parts = t.beam.loads.map((l) => beamLoad(l, xp))
  const total = parts.reduce((acc, x) => acc + x.m, 0)
  const solveWith = (delta: number, c = coef) => -(total - delta) / c
  if (m.load === undefined) {
    // Unbekannte mit der Balkenlänge als Hebelarm
    expect(m.rule).toBe('tm-hebelarm')
    return [{ value: -total / (Math.sign(coef) * L), phrase: 'die ganze Balkenlänge als Hebelarm nimmt statt des Abstands der Lager' }]
  }
  const l = t.beam.loads[m.load]
  const p = parts[m.load]
  const sign = Math.sign(p.m)
  const lever = Math.abs(p.at - xp)
  switch (m.rule) {
    case 'tm-drehsinn':
      return [{ value: solveWith(2 * p.m) }]
    case 'tm-hebelarm':
      return [
        { value: solveWith(p.m - sign * Math.abs(p.at - xOther) * Math.abs(p.fy)), phrase: `von ${other} aus misst statt von ${pn}` },
        { value: solveWith(p.m - sign * L * Math.abs(p.fy)), phrase: 'die ganze Balkenlänge als Hebelarm' },
      ]
    case 'tm-ohne-hebelarm':
      return [{ value: solveWith(p.m - sign * Math.abs(p.fy)) }]
    case 'tm-nicht-zerlegt':
      expect(l.kind === 'force' && l.slope).toBeTruthy()
      return [{ value: solveWith(p.m - sign * lever * Math.hypot(p.fx, p.fy)) }]
    case 'tm-komponenten-vertauscht':
      expect(l.kind === 'force' && l.slope).toBeTruthy()
      return [{ value: solveWith(p.m - sign * lever * Math.abs(p.fx)) }]
    case 'tm-moment-mal-abstand':
      expect(l.kind).toBe('moment')
      return [{ value: solveWith(p.m - Math.sign(p.m) * lever * Math.abs(p.m)) }]
    default:
      throw new Error(`unerwarteter Fehler ${m.rule}`)
  }
}

// alle drei Lagerkräfte als Zahlen, mit den Werten des Fehlers, wo es sie gibt
function beamReactions(t: MechTask, m: StaticsMistake) {
  const re = t.reactions
  const s = t.beam.supports
  const all: Record<string, number> =
    re.kind === 'festlos' && s.kind === 'festlos'
      ? { [`F_{${s.fest.name}x}`]: n(re.festX), [`F_{${s.fest.name}y}`]: n(re.festY), [`F_${s.los.name}`]: n(re.los) }
      : re.kind === 'einspannung' && s.kind === 'einspannung'
        ? { [`F_{${s.name}x}`]: n(re.x), [`F_{${s.name}y}`]: n(re.y), [`M_${s.name}`]: n(re.m) }
        : {}
  const right = { ...all }
  for (const v of m.values) all[v.name] = v.wrong
  return { right, wrong: all }
}

// Summen der Kräfte und Momente um xq: Lasten (wahlweise eine Streckenlast ersetzt) und Lagerkräfte
function beamBalance(t: MechTask, values: Record<string, number>, xq: number, replace?: { readonly index: number; readonly force: number; readonly at: number }) {
  let fx = 0
  let fy = 0
  let mom = 0
  t.beam.loads.forEach((l, i) => {
    const p = replace && replace.index === i ? { fy: -replace.force, fx: 0, m: (replace.at - xq) * -replace.force } : beamLoad(l, xq)
    fx += p.fx
    fy += p.fy
    mom += p.m
  })
  const s = t.beam.supports
  for (const [name, v] of Object.entries(values)) {
    if (name.startsWith('M_')) mom += v
    else if (name.endsWith('x}')) fx += v
    else {
      const x = s.kind === 'einspannung' ? n(s.x) : name === `F_${s.los.name}` ? n(s.los.x) : n(s.fest.x)
      fy += v
      mom += (x - xq) * v
    }
  }
  return { fx, fy, m: mom }
}

describe('Typischen Fehler zeigen, Stufen 1 bis 3', () => {
  it('jede Aufgabe hat im Freikörperbild genau einen typischen Fehler, das Bild der Aufgabe keinen', () => {
    for (const t of LAGER) {
      const id = formatTaskNumber(t.ref)
      expect(t.statics.mistake, id).toBeUndefined()
      const beamLoadName = (i: number) => {
        const l = t.beam.loads[i]
        return l === undefined ? null : l.kind === 'line' ? (l.shape === 'rect' ? 'Streckenlast' : 'Dreieckslast') : `$${l.name}$`
      }
      commonChecks(t.resultStatics.mistake, (t.resultStatics.reactions ?? []).map((r) => r.label), beamLoadName, t.target.name, id)
      const m = t.resultStatics.mistake
      expect(m.values[0].right, id).toBe(n(t.target.value))
      expect(Math.abs(m.values[0].wrong - m.values[0].right), id).toBeGreaterThan(1e-9)
      // Stufe 1 fragt nur nach einer Größe
      if (t.ref.level === 1) expect(m.values, id).toHaveLength(1)
    }
  })

  it('Fehler in der Momentengleichung: Wert aus der Beschreibung nachgerechnet, mit ΣF_y = 0 weitergerechnet, Probe geht nicht auf', () => {
    let seen = 0
    for (const t of LAGER) {
      const m = t.resultStatics.mistake!
      if (m.kind !== 'moment') continue
      seen++
      const id = `${formatTaskNumber(t.ref)} ${m.rule}`
      expect(fits(m, beamMomentCandidates(t, m)), `${id} ${m.values[0].wrong} ${m.caption}`).toBe(true)
      if (SCOPED_RULES.has(m.rule)) expect(m.caption, id).toContain(T`Wer in $\sum M^{(${beamEquation(t).p})} = 0$`)
      if (t.ref.level === 1) continue
      const { wrong } = beamReactions(t, m)
      const { xq } = beamEquation(t)
      const b = beamBalance(t, wrong, xq)
      // Kräfte im Gleichgewicht (richtig weitergerechnet), Momente nicht
      expect(Math.abs(b.fx), id).toBeLessThan(1e-6)
      expect(Math.abs(b.fy), id).toBeLessThan(1e-6)
      expect(m.probe, id).toBeDefined()
      expect(close(m.probe!.rest, b.m), `${id} ${m.probe!.rest} ${b.m}`).toBe(true)
      expect(Math.abs(b.m), id).toBeGreaterThan(1e-6)
      expect(m.caption, id).toContain(`Die Probe $\\sum M^{(${m.probe!.point})} = 0$ geht damit nicht auf`)
      // beim Kragträger hängen die Kräfte nicht vom Moment ab
      if (t.beam.supports.kind === 'einspannung') expect(m.values, id).toHaveLength(1)
    }
    expect(seen).toBeGreaterThan(300)
  })

  it('falsche Ersatzkraft: überall gleich eingesetzt im Gleichgewicht, mit der echten Last nicht; die Probe merkt es nicht', () => {
    let seen = 0
    for (const t of LAGER) {
      const m = t.resultStatics.mistake!
      if (m.kind !== 'ersatz') continue
      seen++
      const id = `${formatTaskNumber(t.ref)} ${m.rule}`
      const line = t.beam.loads[m.load!]
      expect(line.kind, id).toBe('line')
      if (line.kind !== 'line') continue
      const { wrong } = beamReactions(t, m)
      const L = n(t.beam.length)
      // Stufe 1 nennt nur die gesuchte Größe: dort nur die Momentengleichung um den Punkt der Aufgabe prüfen
      const candidates = wrongResultants(m.rule, line.shape, n(line.x1), n(line.x2), n(line.q0))
      const fits = candidates.some((c) => {
        const replace = { index: m.load!, ...c }
        if (t.ref.level === 1) {
          const { xp, coef } = beamEquation(t)
          const others = t.beam.loads.reduce((acc, l, i) => acc + (i === m.load ? (c.at - xp) * -c.force : beamLoad(l, xp).m), 0)
          return close(m.values[0].wrong, -others / coef)
        }
        return [0, L / 2, L, 1.37].every((xq) => {
          const b = beamBalance(t, wrong, xq, replace)
          return Math.abs(b.fx) < 1e-6 && Math.abs(b.fy) < 1e-6 && Math.abs(b.m) < 1e-6
        })
      })
      expect(fits, id).toBe(true)
      if (t.ref.level >= 2) {
        const b0 = beamBalance(t, wrong, 0)
        expect(Math.abs(b0.fy) + Math.abs(b0.m) + Math.abs(beamBalance(t, wrong, L).m), id).toBeGreaterThan(1e-6)
        expect(m.caption, id).toContain('Die Probe merkt das nicht')
      }
    }
    expect(seen).toBeGreaterThan(40)
  })

  it('rot im Bild: die Lagerkräfte des Fehlers und die Last, bei der er passiert, passend zum Fehler', () => {
    for (const t of LAGER) {
      const m = t.resultStatics.mistake!
      const id = `${formatTaskNumber(t.ref)} ${m.rule}`
      const { right, wrong } = beamReactions(t, m)
      // genau die Lagerkräfte, die sich ändern (Stufe 1: nur die gesuchte)
      for (const [name, v] of Object.entries(wrong)) {
        const listed = m.values.some((x) => x.name === name)
        if (t.ref.level === 1) expect(listed, `${id} ${name}`).toBe(name === t.target.name)
        else expect(listed, `${id} ${name}`).toBe(Math.abs(v - right[name]) > 1e-9)
      }
      if (m.load === undefined) continue
      const l = t.beam.loads[m.load]
      if (m.rule === 'tm-moment-mal-abstand') expect(l.kind, id).toBe('moment')
      if (m.rule === 'tm-nicht-zerlegt' || m.rule === 'tm-komponenten-vertauscht') expect(l.kind === 'force' && l.slope !== undefined, id).toBe(true)
    }
  })
})

// ---------------------------------------------------------------- Stufe 4

type Part = { readonly fx: number; readonly fy: number; readonly at: Pt; readonly my: number; readonly mx: number; readonly m: number }
const cosd = (d: number) => Math.cos((d * Math.PI) / 180)
const sind = (d: number) => Math.sin((d * Math.PI) / 180)

// Anteile einer Last mit eigenen Winkelfunktionen: Kräfte, Angriffspunkt, Moment des senkrechten und des waagrechten Anteils
// um p, Einzelmoment
function framePart(l: PLoad, p: Pt): Part {
  if (l.kind === 'moment') return { fx: 0, fy: 0, at: l.at, my: 0, mx: 0, m: l.m }
  if (l.kind === 'line') {
    const r = integrate(l.x1, l.x2, density(l.shape, l.x1, l.x2, l.q0))
    return { fx: 0, fy: -r.force, at: { x: r.at, y: l.y }, my: (r.at - p.x) * -r.force, mx: 0, m: 0 }
  }
  const fx = l.magnitude * cosd(l.dir.theta)
  const fy = l.magnitude * sind(l.dir.theta)
  const tidy = (v: number) => (Math.abs(v) < 1e-9 ? 0 : v)
  return { fx: tidy(fx), fy: tidy(fy), at: l.at, my: (l.at.x - p.x) * tidy(fy), mx: -(l.at.y - p.y) * tidy(fx), m: 0 }
}

// Richtung einer Unbekannten mit dem Wert 1 und ihr Moment um p
function unknownArm(u: Unknown, p: Pt): { readonly fx: number; readonly fy: number; readonly ay: number; readonly ax: number; readonly m: number } {
  const dx = u.at.x - p.x
  const dy = u.at.y - p.y
  if (u.kind === 'm') return { fx: 0, fy: 0, ay: 0, ax: 0, m: 1 }
  const [ux, uy] = u.kind === 'fx' ? [1, 0] : u.kind === 'fy' ? [0, 1] : [cosd(u.dir.theta), sind(u.dir.theta)]
  return { fx: ux, fy: uy, ay: dx * uy, ax: -dy * ux, m: 0 }
}

const pointOf = (t: FrameTask, name: string) => t.names.find((x) => x.name === name)!.at
const round2 = (v: number) => Math.round(v * 100) / 100

// falscher Wert der gesuchten Größe aus der Beschreibung des Fehlers (Kandidaten)
function frameMomentCandidates(t: FrameTask, m: StaticsMistake): Candidate[] {
  const p = pointOf(t, t.target.about)
  const q = pointOf(t, t.target.probe)
  const target = t.solution.unknowns.find((u) => u.name === t.target.name)!
  const arm = unknownArm(target, p)
  const coef = target.kind === 'm' ? 1 : arm.ay + arm.ax
  const parts = t.frame.loads.map((l) => framePart(l, p))
  const total = parts.reduce((acc, x) => acc + x.my + x.mx + x.m, 0)
  const solveWith = (delta: number, c = coef) => -(total - delta) / c
  const sign = Math.sign
  if (m.load === undefined) {
    // Fehler bei der gesuchten Lagerkraft selbst: anderer Faktor vor ihr
    const dx = target.at.x - p.x
    const dy = target.at.y - p.y
    if (m.rule === 'tm-lager-senkrecht') return [{ value: -total / (dx * (arm.fy >= -1e-9 ? 1 : -1)) }]
    if (m.rule === 'tm-komponenten-vertauscht') {
      // bei zwei Anteilen nennt die Erklärung den vertauschten
      const two = Math.abs(arm.ay) > 1e-9 && Math.abs(arm.ax) > 1e-9
      const out: Candidate[] = []
      if (Math.abs(arm.ay) > 1e-9) out.push({ value: -total / (coef - arm.ay + sign(arm.ay) * Math.abs(dx * arm.fx)), ...(two ? { phrase: 'beim senkrechten Anteil' } : {}) })
      if (Math.abs(arm.ax) > 1e-9) out.push({ value: -total / (coef - arm.ax + sign(arm.ax) * Math.abs(dy * arm.fy)), ...(two ? { phrase: 'beim waagrechten Anteil' } : {}) })
      return out
    }
    if (m.rule === 'tm-hebelarm-schraeg') return [{ value: -total / (sign(coef) * round2(Math.hypot(dx, dy))) }]
    throw new Error(`unerwarteter Fehler ohne Last ${m.rule}`)
  }
  const l = t.frame.loads[m.load]
  const x = parts[m.load]
  const dx = x.at.x - p.x
  const dy = x.at.y - p.y
  // Anteile mit Moment; bei zwei Anteilen nennt die Erklärung den betroffenen
  const two = Math.abs(x.my) > 1e-9 && Math.abs(x.mx) > 1e-9
  const named = (word: string, comp: 'y' | 'x') => (two ? { phrase: `${word} ${comp === 'y' ? 'senkrechten' : 'waagrechten'} Anteil` } : {})
  const both = (f: (part: number, comp: 'y' | 'x') => Candidate) => [
    ...(Math.abs(x.my) > 1e-9 ? [f(x.my, 'y')] : []),
    ...(Math.abs(x.mx) > 1e-9 ? [f(x.mx, 'x')] : []),
  ]
  switch (m.rule) {
    case 'tm-drehsinn':
      return Math.abs(x.m) > 1e-9 ? [{ value: solveWith(2 * x.m) }] : both((part, comp) => ({ value: solveWith(2 * part), ...named('des', comp) }))
    case 'tm-hebelarm': {
      const at = l.kind === 'line' ? x.at.x : l.kind === 'moment' ? NaN : l.at.x
      return [{ value: solveWith(x.my - sign(x.my) * Math.abs(at - q.x) * Math.abs(x.fy)), phrase: `${two ? 'des senkrechten Anteils ' : ''}${l.kind === 'line' ? '' : `von $${l.name}$ `}von ${t.target.probe} aus misst statt von ${t.target.about}` }]
    }
    case 'tm-ohne-hebelarm':
      return both((part, comp) => ({ value: solveWith(part - sign(part) * Math.abs(comp === 'y' ? x.fy : x.fx)), ...named('den', comp) }))
    case 'tm-moment-mal-abstand':
      return [{ value: solveWith(x.m - sign(x.m) * Math.abs(dx) * Math.abs(x.m)) }]
    case 'tm-nicht-zerlegt': {
      const F = Math.hypot(x.fx, x.fy)
      const sy = Math.abs(x.fy) < 1e-9 ? 1 : sign(x.fy)
      return [{ value: solveWith(x.my + x.mx - sign(dx * sy) * Math.abs(dx) * F) }]
    }
    case 'tm-komponenten-vertauscht':
      return both((part, comp) => ({ value: solveWith(part - sign(part) * (comp === 'y' ? Math.abs(dx * x.fx) : Math.abs(dy * x.fy))), ...named('beim', comp) }))
    case 'tm-waagrecht-ohne-moment':
      return [{ value: solveWith(x.mx) }]
    case 'tm-hebelarm-schraeg': {
      const h = round2(Math.hypot(dx, dy))
      return both((part, comp) => ({ value: solveWith(part - sign(part) * h * Math.abs(comp === 'y' ? x.fy : x.fx)) }))
    }
    case 'tm-seil-umlenkung': {
      expect(l.kind).toBe('rope')
      return [{ value: solveWith(x.my + x.mx - -dx * (l.kind === 'rope' ? l.magnitude : 0)) }]
    }
    default:
      throw new Error(`unerwarteter Fehler ${m.rule}`)
  }
}

// Summen der Kräfte und Momente um q mit den Werten der Unbekannten (wahlweise eine Streckenlast ersetzt)
function frameBalance(t: FrameTask, values: Record<string, number>, q: Pt, replace?: { readonly index: number; readonly force: number; readonly at: number }) {
  let fx = 0
  let fy = 0
  let mom = 0
  t.frame.loads.forEach((l, i) => {
    const line = l.kind === 'line' ? l : null
    const x =
      replace && replace.index === i && line
        ? { fx: 0, fy: -replace.force, my: (replace.at - q.x) * -replace.force, mx: 0, m: 0 }
        : framePart(l, q)
    fx += x.fx
    fy += x.fy
    mom += x.my + x.mx + x.m
  })
  for (const u of t.solution.unknowns) {
    const a = unknownArm(u, q)
    const v = values[u.name]
    fx += a.fx * v
    fy += a.fy * v
    mom += (a.ay + a.ax + a.m) * v
  }
  return { fx, fy, m: mom }
}

function frameValues(t: FrameTask, m: StaticsMistake) {
  const right: Record<string, number> = {}
  t.solution.unknowns.forEach((u, i) => (right[u.name] = t.solution.values[i]))
  const wrong = { ...right }
  for (const v of m.values) wrong[v.name] = v.wrong
  return { right, wrong }
}

// Lagerkräfte mit dem Fehler, selbst gerechnet: beim Fehler in der Momentengleichung die gesuchte Größe aus der Erklärung
// und die übrigen aus ΣF_x = 0 und ΣF_y = 0; bei der falschen Ersatzkraft alle drei aus den drei Gleichgewichtsbedingungen
// (Cramersche Regel) mit ersetzter Streckenlast
function frameExpected(t: FrameTask, m: StaticsMistake, replace?: { readonly index: number; readonly force: number; readonly at: number }): Record<string, number> {
  const origin = { x: 0, y: 0 }
  let fx = 0
  let fy = 0
  let mom = 0
  t.frame.loads.forEach((l, i) => {
    const x = replace && replace.index === i ? { fx: 0, fy: -replace.force, my: replace.at * -replace.force, mx: 0, m: 0 } : framePart(l, origin)
    fx += x.fx
    fy += x.fy
    mom += x.my + x.mx + x.m
  })
  const us = t.solution.unknowns
  const out: Record<string, number> = {}
  if (!replace) {
    const target = us.find((u) => u.name === t.target.name)!
    const a = unknownArm(target, origin)
    const tw = m.values[0].wrong
    for (const u of us) out[u.name] = u === target ? tw : u.kind === 'fx' ? -(fx + a.fx * tw) : u.kind === 'fy' ? -(fy + a.fy * tw) : NaN
    return out
  }
  const cols = us.map((u) => {
    const a = unknownArm(u, origin)
    return [a.fx, a.fy, a.ay + a.ax + a.m]
  })
  const rhs = [-fx, -fy, -mom]
  const det3 = (c: number[][]) => c[0][0] * (c[1][1] * c[2][2] - c[1][2] * c[2][1]) - c[1][0] * (c[0][1] * c[2][2] - c[0][2] * c[2][1]) + c[2][0] * (c[0][1] * c[1][2] - c[0][2] * c[1][1])
  const d = det3(cols)
  us.forEach((u, i) => (out[u.name] = det3(cols.map((c, j) => (j === i ? rhs : c))) / d))
  return out
}

describe('Typischen Fehler zeigen, Stufe 4', () => {
  it('jede Aufgabe hat im Freikörperbild genau einen typischen Fehler, das Bild der Aufgabe keinen', () => {
    for (const t of FRAMES) {
      const id = formatTaskNumber(t.ref)
      expect(t.statics.mistake, id).toBeUndefined()
      const frameLoadName = (i: number) => {
        const l = t.frame.loads[i]
        return l === undefined ? null : l.kind === 'line' ? (l.shape === 'rect' ? 'Streckenlast' : 'Dreieckslast') : `$${l.name}$`
      }
      commonChecks(t.resultStatics.mistake, (t.resultStatics.reactions ?? []).map((r) => r.label), frameLoadName, t.target.name, id)
      const m = t.resultStatics.mistake
      expect(m.values[0].right, id).toBeCloseTo(t.target.value, 9)
      // als Antworten verschieden (wie bei den Auswahlen: mindestens 2 % und 0,02)
      expect(Math.abs(m.values[0].wrong - m.values[0].right), id).toBeGreaterThanOrEqual(Math.max(0.02 * Math.abs(m.values[0].right), 0.02) - 1e-9)
    }
  })

  it('Fehler in der Momentengleichung: Wert aus der Beschreibung nachgerechnet, Kräfte weitergerechnet, Probe geht nicht auf', () => {
    let seen = 0
    for (const t of FRAMES) {
      const m = t.resultStatics.mistake!
      if (m.kind !== 'moment') continue
      seen++
      const id = `${formatTaskNumber(t.ref)} ${m.rule}`
      expect(fits(m, frameMomentCandidates(t, m)), `${id} ${m.values[0].wrong} ${m.caption}`).toBe(true)
      if (SCOPED_RULES.has(m.rule)) expect(m.caption, id).toContain(T`Wer in $\sum M^{(${t.target.about})} = 0$`)
      const { right } = frameValues(t, m)
      const expected = frameExpected(t, m)
      // beim eingespannten Tragwerk hängen die Kräfte nicht vom Moment ab
      for (const u of t.solution.unknowns) if (Number.isNaN(expected[u.name])) expected[u.name] = right[u.name]
      // gelistet ist genau, was sich um mindestens 0,005 ändert, mit dem selbst gerechneten Wert
      for (const u of t.solution.unknowns) {
        const v = m.values.find((x) => x.name === u.name)
        if (v) expect(close(v.wrong, expected[u.name]), `${id} ${u.name} ${v.wrong} ${expected[u.name]}`).toBe(true)
        else expect(Math.abs(expected[u.name] - right[u.name]), `${id} ${u.name}`).toBeLessThan(0.005)
      }
      const b = frameBalance(t, expected, pointOf(t, t.target.probe))
      expect(Math.abs(b.fx), id).toBeLessThan(1e-6)
      expect(Math.abs(b.fy), id).toBeLessThan(1e-6)
      expect(m.probe, id).toBeDefined()
      expect(m.probe!.point, id).toBe(t.target.probe)
      expect(close(m.probe!.rest, b.m), `${id} ${m.probe!.rest} ${b.m}`).toBe(true)
      expect(Math.abs(m.probe!.rest), id).toBeGreaterThanOrEqual(0.005)
      expect(m.caption, id).toContain(`Die Probe $\\sum M^{(${t.target.probe})} = 0$ geht damit nicht auf`)
    }
    expect(seen).toBeGreaterThan(200)
  })

  it('falsche Ersatzkraft: überall gleich eingesetzt im Gleichgewicht, mit der echten Last nicht', () => {
    let seen = 0
    for (const t of FRAMES) {
      const m = t.resultStatics.mistake!
      if (m.kind !== 'ersatz') continue
      seen++
      const id = `${formatTaskNumber(t.ref)} ${m.rule}`
      const line = t.frame.loads[m.load!]
      expect(line.kind, id).toBe('line')
      if (line.kind !== 'line') continue
      const { right, wrong } = frameValues(t, m)
      // eine der Ersatzkräfte, die der Fehler beschreibt, liefert genau die gelisteten Werte; der Rest bleibt (fast) gleich
      const fits = wrongResultants(m.rule, line.shape, line.x1, line.x2, line.q0).some((c) => {
        const expected = frameExpected(t, m, { index: m.load!, ...c })
        return t.solution.unknowns.every((u) => {
          const v = m.values.find((x) => x.name === u.name)
          return v ? close(v.wrong, expected[u.name]) : Math.abs(expected[u.name] - right[u.name]) < 0.005
        })
      })
      expect(fits, id).toBe(true)
      // mit der echten Streckenlast kein Gleichgewicht (liegt die Ersatzkraft genau im Punkt der Probe, zeigt es nur ΣF_y)
      const b1 = frameBalance(t, wrong, pointOf(t, t.target.about))
      const b2 = frameBalance(t, wrong, pointOf(t, t.target.probe))
      expect(Math.max(Math.abs(b1.fy), Math.abs(b1.m), Math.abs(b2.m)), id).toBeGreaterThan(0.01)
      expect(m.caption, id).toContain('Die Probe merkt das nicht')
    }
    expect(seen).toBeGreaterThan(20)
  })

  it('Werte in der Erklärung: die gesuchte Größe und genau die Lagerkräfte, die sich ändern', () => {
    for (const t of FRAMES) {
      const m = t.resultStatics.mistake!
      const id = `${formatTaskNumber(t.ref)} ${m.rule}`
      const { right, wrong } = frameValues(t, m)
      for (const u of t.solution.unknowns) {
        const listed = m.values.some((x) => x.name === u.name)
        if (u.name === t.target.name) expect(listed, id).toBe(true)
        else if (listed) expect(Math.abs(wrong[u.name] - right[u.name]), `${id} ${u.name}`).toBeGreaterThanOrEqual(0.005)
      }
    }
  })
})

describe('Typischen Fehler zeigen: Abwechslung', () => {
  it('viele verschiedene Fehler, beide Arten, nicht immer derselbe', () => {
    const count = (tasks: readonly (MechTask | FrameTask)[]) => {
      const rules = new Map<string, number>()
      for (const t of tasks) {
        const m = t.resultStatics.mistake!
        rules.set(m.rule, (rules.get(m.rule) ?? 0) + 1)
      }
      return rules
    }
    const low = count(LAGER.filter((t) => t.ref.level >= 2))
    const high = count(FRAMES)
    expect(low.size).toBeGreaterThanOrEqual(9)
    expect(high.size).toBeGreaterThanOrEqual(12)
    // kein Fehler in mehr als 40 % der Aufgaben
    for (const rules of [low, high]) {
      const total = [...rules.values()].reduce((a, b) => a + b, 0)
      for (const [rule, k] of rules) expect(k / total, rule).toBeLessThan(0.4)
    }
  })

  it('dieselbe Nummer zeigt denselben Fehler', () => {
    for (const t of [...LAGER.slice(0, 30), ...FRAMES.slice(0, 30)]) {
      const again = t.ref.level === 4 ? buildFrameTask(t.ref) : buildLagerTask(t.ref)
      expect(again.resultStatics.mistake?.caption).toBe(t.resultStatics.mistake?.caption)
    }
  })
})
