import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { findError } from '../errorCatalog.ts'
import type { GuidedStep } from '../guided/types.ts'
import { type Calc, calcForm } from '../quiz/calc.ts'
import { GENERATED_MAX, GENERATED_MIN } from '../quiz/numbers.ts'
import { createRng } from '../random/rng.ts'
import { varietyStats } from '../tasks/variety.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, physCardExample, physCourseEngine, physTopic } from './engine.ts'
import { PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { type ForceFigure, type Pt, type SceneProp, labelHalf, playFrame, propPoints, tipOf } from './forces.ts'
import { KETTE_LEVEL_RULES, ROLLEN_GENERATORS, ROLLE_LEVEL_RULES } from './generators/rollen.ts'

// M10 Schritt 3b-2: Baustein „Seile und Rollen“ der Tätigkeit „Kräfte“. Gegenprobe: Die Angaben werden aus dem Aufgabentext
// gelesen; Beschleunigung und Seilkraft löst der Test selbst aus den Gleichungen je Körper (2. Axiom, als Gleichungssystem mit der
// Cramerschen Regel), die Kette über den Schnitt hinter jedem Seil, Haften über den Vergleich mit der größten Haftreibung. Dazu
// Bilder (Pfeile im Verhältnis der Kräfte, gleiche Seilkraft an beiden Enden, beim Abspielen bleibt jedes Seil gleich lang, in den
// Schritten nichts verraten), Texte, Fehler auf Karten, gezielt üben, frei, Abwechslung und Fragen.

const COURSE = 'phys-kraefte'
const LEVELS: readonly Level[] = [1, 2, 3]
const KINDS = ROLLEN_GENERATORS.map((g) => g.kind)
const LEVEL_RULES: Readonly<Record<string, Readonly<Record<Level, readonly string[]>>>> = { 'koerper-rolle': ROLLE_LEVEL_RULES, seilkette: KETTE_LEVEL_RULES }
const G_EARTH = 9.81
const BORROWED = ['phys-kb-masse-nicht-kg', 'phys-vorsatz-nicht-umgerechnet', 'phys-kb-kehrwert', 'phys-kb-grenzfall', 'phys-bew-halb-vergessen', 'phys-bew-wurzel-vergessen', 'phys-grav-masse-gewicht']
const OWN = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-rol-'))
const ERRORS = [...new Set(ROLLEN_GENERATORS.flatMap((g) => g.errors))]

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\^circ/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((211 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
const kindOf = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.kind

function calcs(level: Level, count: number, kind: string, focus?: string): Calc[] {
  const out: Calc[] = []
  for (let i = 0; out.length < count && i < count * 80; i++) {
    const ref = refAt(level, i)
    if (kindOf(ref) !== kind) continue
    out.push(PHYS_CALCS.generatedCalc(COURSE, ref, focus)!)
  }
  return out
}
const all = (level: Level, count: number) => KINDS.flatMap((k) => calcs(level, count, k))

// ---------------------------------------------------------------- Angaben aus dem Text

// eigene Tabelle der Einheiten (Faktor zur SI-Einheit)
const SI: Readonly<Record<string, number>> = { N: 1, kN: 1000, kg: 1, g: 0.001, t: 1000, m: 1, s: 1, 'm/s': 1, 'm/s^2': 1 }
const num = (text: string) => Number(text.replace('{,}', '.'))

// Zahl mit Einheit „0{,}9\,\mathrm{m}“ in SI, Zahl ohne Einheit (Reibungszahl); null, wenn es keins ist
function amountOf(text: string): number | null {
  const q = /^(-?[\d{},]+)(?: \\cdot 10\^\{(-?\d+)\})?\\,\\mathrm\{([^}]+)\}$/.exec(text.trim())
  if (q) {
    expect(SI[q[3]], `Einheit ${q[3]}`).toBeDefined()
    return num(q[1]) * 10 ** Number(q[2] ?? 0) * SI[q[3]]
  }
  const plain = /^([\d{},]+)$/.exec(text.trim())
  return plain ? num(plain[1]) : null
}

// Zeichen ohne LaTeX: „\mu_\mathrm{H}“ → „muH“, „F_\mathrm{S,max}“ → „FS,max“
const symOf = (tex: string) => tex.replace(/\\mathrm\{([^}]*)\}/g, '$1').replace(/[\\_{}\s]/g, '')

function givens(text: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const seg of text.matchAll(/\$([^$]+)\$/g)) {
    const parts = seg[1].split(' = ')
    if (parts.length < 2) continue
    const value = amountOf(parts.at(-1)!)
    if (value === null) continue
    for (const p of parts.slice(0, -1)) if (!(symOf(p) in out)) out[symOf(p)] = value
  }
  return out
}

function resultOf(latex: string): number {
  const v = amountOf(latex.split(' = ').at(-1)!)
  expect(v, latex).not.toBeNull()
  return v!
}

// zwei Gleichungen p1·a + q1·F = r1, p2·a + q2·F = r2 mit der Cramerschen Regel
function cramer(p1: number, q1: number, r1: number, p2: number, q2: number, r2: number): { a: number; F: number } {
  const det = p1 * q2 - p2 * q1
  return { a: (r1 * q2 - r2 * q1) / det, F: (p1 * r2 - p2 * r1) / det }
}
// Tisch: m1 a = F_S − μ m1 g (Körper 1), m2 a = m2 g − F_S (Körper 2)
const tableSolve = (m1: number, m2: number, mu: number) => cramer(m1, -1, -mu * m1 * G_EARTH, m2, 1, m2 * G_EARTH)
// zwei Körper: m1 a = F_S − m1 g (steigt), m2 a = m2 g − F_S (sinkt)
const twoSolve = (m1: number, m2: number) => cramer(m1, -1, -m1 * G_EARTH, m2, 1, m2 * G_EARTH)

const massesOf = (g: Record<string, number>) => [g.m1, g.m2, g.m3].filter((m) => m !== undefined)
const sum = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0)

// eigene Rechnung je Form (SI)
function expected(calc: Calc): number {
  const g = givens(calc.task.note!)
  const [kind, , variant, ...rest] = calc.form.split(':')
  const mu = g.mu ?? 0
  if (kind === 'rol') {
    switch (variant) {
      case 'tisch-a':
      case 'reibung-a':
        return tableSolve(g.m1, g.m2, mu).a
      case 'tisch-seil':
      case 'tisch-ansatz':
        return tableSolve(g.m1, g.m2, mu).F
      case 'zwei-a':
        return twoSolve(g.m1, g.m2).a
      case 'zwei-seil':
      case 'zwei-ansatz':
        return twoSolve(g.m1, g.m2).F
      case 'bewegung': {
        const a = rest[0] === 'tisch' ? tableSolve(g.m1, g.m2, mu).a : twoSolve(g.m1, g.m2).a
        return rest[1] === 't' ? Math.sqrt((2 * g.h) / a) : Math.sqrt(2 * a * g.h)
      }
      case 'masse': {
        // gesucht m2 mit vorgegebenem a: m2 so, dass tableSolve(m1, m2, μ).a = a (Halbierung, unabhängig von der Formel)
        let lo = 1e-6
        let hi = 1e6
        for (let i = 0; i < 200; i++) {
          const mid = Math.sqrt(lo * hi)
          if (tableSolve(g.m1, mid, mu).a < g.a) lo = mid
          else hi = mid
        }
        return Math.sqrt(lo * hi)
      }
      case 'anlaufen': {
        const moves = g.m2 * G_EARTH > g.muH * g.m1 * G_EARTH
        expect(rest[0], calc.form).toBe(moves ? 'los' : 'haftet')
        return moves ? g.muG * g.m1 * G_EARTH : g.m2 * G_EARTH
      }
    }
  }
  const ms = massesOf(g)
  const M = sum(ms)
  // Kette: ganze Kette F − μ M g = M a; hinter Seil k: F_Sk − μ m_h g = m_h a
  if (variant === 'kette-a') return g.F / M - mu * G_EARTH
  if (variant === 'kette-seil' || variant === 'kette-reibung' || variant === 'kette-anteil') {
    const k = variant === 'kette-anteil' ? Number(rest[0]) : Number(rest[0].split('-')[1])
    const a = g.F / M - mu * G_EARTH
    const mh = sum(ms.slice(k))
    return mh * (a + mu * G_EARTH)
  }
  const mh = sum(ms.slice(1))
  const Fmax = g['FS,max']
  if (variant === 'zugkraft') {
    // größte Zugkraft: a so, dass F_S1 = Fmax; dann F = M (a + μ g)
    const a = Fmax / mh - mu * G_EARTH
    return M * (a + mu * G_EARTH)
  }
  if (variant === 'kette-amax') return Fmax / mh - mu * G_EARTH
  throw new Error(`unbekannte Form ${calc.form}`)
}

const lastOf = (calc: Calc): GuidedStep => calc.task.steps.at(-1)!
const ruleIdsOf = (steps: readonly GuidedStep[]) => [...new Set(steps.flatMap((s) => s.choices.flatMap((c) => (c.errorRuleId ? [c.errorRuleId] : []))))]
const valueOfChoice = (content: string) => amountOf(content.replace(/^\$|\$$/g, '').split(' = ').at(-1)!)

describe('Seile und Rollen: Gegenprobe aus dem Text', () => {
  it.each(LEVELS)('Stufe %i: Ergebnis aus den Angaben mit eigener Rechnung (Gleichungen je Körper, Schnitt in der Kette)', (level) => {
    for (const calc of all(level, 120)) {
      const want = expected(calc)
      const got = resultOf(calc.task.resultLatex!)
      expect(want, calc.form).toBeGreaterThan(0)
      expect(Math.abs(got - want) / want, `${calc.form} ${calc.substance}: ${got} statt ${want}`).toBeLessThan(0.006)
      const right = lastOf(calc).choices.find((c) => c.correct)!
      expect(right.content, calc.form).toBe(`$${calc.task.resultLatex}$`)
    }
  })

  it('falsche Werte im letzten Schritt: positiv, mindestens 6 % neben der Lösung, keine doppelt', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 100)) {
        const right = resultOf(calc.task.resultLatex!)
        const values = lastOf(calc)
          .choices.filter((c) => !c.correct)
          .map((c) => valueOfChoice(c.content)!)
        for (const v of values) {
          expect(v, calc.form).toBeGreaterThan(0)
          expect(Math.abs(v - right) / Math.max(v, right), `${calc.form}: ${v} gegen ${right}`).toBeGreaterThan(0.05)
        }
        expect(new Set(values.map((v) => v.toPrecision(3))).size, calc.form).toBe(values.length)
      }
  })

  it('typische Fehler haben den Wert ihres Fehlers (eigene Formeln)', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 100)) {
        const g = givens(calc.task.note!)
        const [, , variant] = calc.form.split(':')
        const step = lastOf(calc)
        const valueOf = (rule: string) => step.choices.filter((c) => c.errorRuleId === rule).map((c) => valueOfChoice(c.content)!)
        const close = (got: readonly number[], want: number) => got.every((v) => Math.abs(v - want) / want < 0.006)
        if (variant === 'tisch-a') {
          expect(close(valueOf('phys-rol-a-g'), G_EARTH), calc.form).toBe(true)
          expect(close(valueOf('phys-rol-nur-eine-masse'), (g.m2 / g.m1) * G_EARTH), calc.form).toBe(true)
          expect(close(valueOf('phys-rol-massen-vertauscht'), (g.m1 / (g.m1 + g.m2)) * G_EARTH), calc.form).toBe(true)
        }
        if (variant === 'zwei-a') expect(close(valueOf('phys-rol-gegengewicht-vergessen'), (g.m2 / (g.m1 + g.m2)) * G_EARTH), calc.form).toBe(true)
        if (variant === 'tisch-seil') {
          expect(close(valueOf('phys-rol-seil-gewicht'), g.m2 * G_EARTH), calc.form).toBe(true)
          expect(close(valueOf('phys-rol-seil-gesamtmasse'), g.m2 * G_EARTH), calc.form).toBe(true)
        }
        if (variant === 'tisch-ansatz') expect(close(valueOf('phys-rol-seil-gewicht'), g.m2 * G_EARTH), calc.form).toBe(true)
        if (variant === 'zwei-ansatz') {
          expect(close(valueOf('phys-rol-seil-gewicht'), g.m2 * G_EARTH), calc.form).toBe(true)
          expect(close(valueOf('phys-rol-a-g'), 2 * g.m1 * G_EARTH), calc.form).toBe(true)
        }
        if (variant === 'anlaufen') {
          const hmax = g.muH * g.m1 * G_EARTH
          expect(close([...valueOf('phys-rol-haft-gleit'), ...valueOf('phys-rol-haft-maximal')], hmax), calc.form).toBe(true)
          expect(close(valueOf('phys-rol-haft-gleich-last'), g.m2 * G_EARTH), calc.form).toBe(true)
        }
        if (variant === 'kette-seil' || variant === 'kette-anteil') expect(close(valueOf('phys-rol-ganze-kraft'), g.F), calc.form).toBe(true)
        if (variant === 'zugkraft') expect(close(valueOf('phys-rol-ganze-kraft'), g['FS,max']), calc.form).toBe(true)
      }
  })

  it('Situationen sind möglich: deutlich beschleunigt, a < g, Haften und Gleiten nicht knapp, Kette schneller', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 100)) {
        const g = givens(calc.task.note!)
        const [kind, , variant] = calc.form.split(':')
        if (kind === 'rol' && variant !== 'masse' && variant !== 'anlaufen') {
          const a = calc.form.includes('zwei') || calc.form.includes(':zwei:') ? twoSolve(g.m1, g.m2).a : tableSolve(g.m1, g.m2, g.mu ?? 0).a
          expect(a, calc.form).toBeGreaterThan(0.2)
          expect(a, calc.form).toBeLessThan(G_EARTH)
        }
        if (variant === 'anlaufen') {
          const ratio = g.m2 / (g.muH * g.m1)
          expect(Math.abs(ratio - 1), calc.form).toBeGreaterThan(0.1)
          expect(g.muG, calc.form).toBeLessThan(g.muH)
        }
        if (variant === 'masse') expect(g.a, calc.form).toBeLessThan(G_EARTH)
        // Entscheidung: je zwei Antworten mit „Ja“ und mit „Nein“, die Mehrheit verrät nichts
        if (variant === 'anlaufen') {
          const decide = calc.task.steps.find((st) => st.id === 'entscheidung')!
          expect(decide.choices.filter((ch) => ch.content.startsWith('Ja')).length, calc.form).toBe(2)
          expect(decide.choices.filter((ch) => ch.content.startsWith('Nein')).length, calc.form).toBe(2)
        }
        if (kind === 'rol-kette' && variant !== 'zugkraft' && variant !== 'kette-amax') expect(g.F / sum(massesOf(g)) - (g.mu ?? 0) * G_EARTH, calc.form).toBeGreaterThan(0.05)
      }
  })
})

// ---------------------------------------------------------------- Bilder

const ropeLength = (p: Extract<SceneProp, { kind: 'rope' }>) => p.points.slice(1).reduce((s, q, i) => s + Math.hypot(q.x - p.points[i].x, q.y - p.points[i].y), 0)
const ropesOf = (f: ForceFigure) => f.props.filter((p): p is Extract<SceneProp, { kind: 'rope' }> => p.kind === 'rope')
const arrow = (f: ForceFigure, id: string) => f.arrows.find((a) => a.id === id)

describe('Seile und Rollen: Bild „Körper über eine Rolle“', () => {
  it('Ergebnis: alle Kräfte im Verhältnis ihrer Beträge, gleiche Seilkraft an beiden Enden, Pfeile für a', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 60)) {
        const fig = calc.task.resultForces!
        expect(fig, calc.form).toBeDefined()
        const g = givens(calc.task.note!)
        const [kind, , variant] = calc.form.split(':')
        if (kind === 'rol') {
          // Seilkraft an beiden Körpern gleich lang, nach rechts bzw. nach oben
          expect(arrow(fig, 's1')!.length, calc.form).toBeCloseTo(arrow(fig, 's2')!.length, 6)
          expect(arrow(fig, 's2')!.angle, calc.form).toBe(90)
          // Gewichtskräfte nach unten, Verhältnis der Längen wie das der Massen (wenn beide über der kürzesten Länge)
          const l1 = arrow(fig, 'g1')!.length
          const l2 = arrow(fig, 'g2')!.length
          const two = calc.form.includes('zwei')
          const m2 = variant === 'masse' ? expected(calc) : g.m2
          if (l1 > 22.5 && l2 > 22.5) expect(l1 / l2, calc.form).toBeCloseTo(g.m1 / m2, 2)
          if (!two) {
            expect(arrow(fig, 'n1')!.length, calc.form).toBeCloseTo(l1, 6)
            expect(arrow(fig, 's1')!.angle, calc.form).toBe(0)
          }
          // Seilkraft kleiner als die Gewichtskraft des sinkenden Körpers (außer beim Haften: gleich)
          if (!calc.form.endsWith('haftet')) expect(arrow(fig, 's2')!.length, calc.form).toBeLessThanOrEqual(l2 + 1e-9)
        } else {
          const n = massesOf(g).length
          for (let k = 1; k < n; k++) {
            expect(arrow(fig, `s${k}h`)!.length, calc.form).toBeCloseTo(arrow(fig, `s${k}v`)!.length, 6)
            expect(arrow(fig, `s${k}h`)!.angle, calc.form).toBe(180)
            expect(arrow(fig, `s${k}v`)!.angle, calc.form).toBe(0)
            // die beiden Pfeile eines Seils überdecken sich nicht
            expect(tipOf(arrow(fig, `s${k}h`)!).x, calc.form).toBeGreaterThan(tipOf(arrow(fig, `s${k}v`)!).x)
            // nach hinten kleiner
            if (k > 1) expect(arrow(fig, `s${k}v`)!.length, calc.form).toBeLessThanOrEqual(arrow(fig, `s${k - 1}v`)!.length + 1e-9)
          }
          expect(arrow(fig, 'f')!.length, calc.form).toBeGreaterThanOrEqual(arrow(fig, 's1v')!.length)
        }
        if (!calc.form.endsWith('haftet')) {
          expect(fig.play, calc.form).toBeDefined()
          expect(fig.props.filter((p) => p.kind === 'motion').every((p) => p.kind === 'motion' && p.tex === 'a'), calc.form).toBe(true)
        } else expect(fig.play, calc.form).toBeUndefined()
      }
  })

  it('Abspielen: echte Beschleunigung, jedes Seil bleibt zusammen gleich lang, nichts stößt an die Rolle, alles im Ausschnitt', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 60)) {
        const fig = calc.task.resultForces!
        if (!fig.play) continue
        const [kind, , variant] = calc.form.split(':')
        const g = givens(calc.task.note!)
        const a =
          kind === 'rol-kette'
            ? variant === 'kette-amax'
              ? expected(calc)
              : variant === 'zugkraft'
                ? expected(calc) / sum(massesOf(g)) - (g.mu ?? 0) * G_EARTH
                : g.F / sum(massesOf(g)) - (g.mu ?? 0) * G_EARTH
            : calc.form.includes('zwei')
              ? twoSolve(g.m1, g.m2).a
              : variant === 'masse'
                ? g.a
                : variant === 'anlaufen'
                  ? tableSolve(g.m1, g.m2, g.muG).a
                  : tableSolve(g.m1, g.m2, g.mu ?? 0).a
        expect(Math.abs(fig.play.a - a) / a, calc.form).toBeLessThan(0.002)
        const total = (f: ForceFigure) => sum(ropesOf(f).map(ropeLength))
        const v = fig.view
        const inside = (p: Pt) => p.x >= v.x - 0.5 && p.x <= v.x + v.w + 0.5 && p.y >= v.y - 0.5 && p.y <= v.y + v.h + 0.5
        for (const share of [0, 0.3, 0.7, 1]) {
          const f = playFrame(fig, share)
          expect(total(f), `${calc.form} bei ${share}`).toBeCloseTo(total(fig), 6)
          if (kind === 'rol-kette') for (const [i, r] of ropesOf(f).entries()) expect(ropeLength(r), calc.form).toBeCloseTo(ropeLength(ropesOf(fig)[i]), 6)
          for (const p of f.props) for (const q of propPoints(p)) expect(inside(q), `${calc.form} ${p.kind} bei ${share}`).toBe(true)
          for (const arr of f.arrows) expect(inside(tipOf(arr)) && inside(arr.from), `${calc.form} ${arr.id}`).toBe(true)
          const pulley = f.props.find((p) => p.kind === 'pulley')
          if (pulley && pulley.kind === 'pulley' && !calc.form.includes('zwei')) expect(tipOf(arrow(f, 's1')!).x, calc.form).toBeLessThan(pulley.center.x - pulley.r)
          if (pulley && pulley.kind === 'pulley' && calc.form.includes('zwei')) expect(tipOf(arrow(f, 's1')!).y, calc.form).toBeLessThan(pulley.center.y - pulley.r)
        }
        // Dauer und Weg passen zur Beschleunigung (Weg aus der Fallhöhe bzw. aus der Situation)
        if (calc.form.includes('bewegung')) {
          const t = Math.sqrt((2 * g.h) / a)
          expect(fig.play.duration, calc.form).toBeCloseTo(t, 6)
        }
      }
  })

  it('Namen der Kräfte überdecken sich nicht', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 60)) {
        const arrows = calc.task.resultForces!.arrows.filter((a) => !a.hidden)
        for (let i = 0; i < arrows.length; i++)
          for (let j = i + 1; j < arrows.length; j++) {
            const a = arrows[i]
            const b = arrows[j]
            const ha = labelHalf(a.tex)
            const hb = labelHalf(b.tex)
            const apart = Math.abs(a.label.x - b.label.x) >= ha.x + hb.x - 1 || Math.abs(a.label.y - b.label.y) >= ha.y + hb.y - 1
            expect(apart, `${calc.form} ${a.id} ${b.id}`).toBe(true)
          }
      }
  })

  it('in den Schritten nur das Gegebene: Gewichtskräfte bzw. Zugkraft, keine Seilkraft, keine Reibung, kein Abspielen; Abstände verraten nichts', () => {
    for (const level of LEVELS)
      for (const calc of all(level, 80))
        for (const s of calc.task.steps) {
          if (!s.forces) continue
          expect(s.forces.play, calc.form).toBeUndefined()
          for (const a of s.forces.arrows) expect(['g1', 'g2', 'f'], `${calc.form} ${a.id}`).toContain(a.id)
          // gesuchte Masse: kein Pfeil für ihre Gewichtskraft
          if (calc.form.includes(':masse')) expect(s.forces.arrows.map((a) => a.id), calc.form).toEqual(['g1'])
          const boxes = s.forces.props.filter((p): p is Extract<SceneProp, { kind: 'box' }> => p.kind === 'box')
          const pulley = s.forces.props.find((p): p is Extract<SceneProp, { kind: 'pulley' }> => p.kind === 'pulley')
          // Kette: alle Lücken gleich; Tisch: Abstand zur Rolle fest; zwei Körper: Abstand unter der Rolle fest
          if (calc.form.startsWith('rol-kette')) {
            const gaps = boxes.slice(1).map((b, i) => boxes[i].center.x - boxes[i].w / 2 - (b.center.x + b.w / 2))
            for (const gap of gaps) expect(gap, calc.form).toBeCloseTo(gaps[0], 6)
          } else if (pulley && calc.form.includes('zwei')) {
            expect(pulley.center.y - pulley.r - (boxes[0].center.y + boxes[0].h / 2), calc.form).toBeCloseTo(60 + 22, 6)
          } else if (pulley) {
            expect(pulley.center.x - pulley.r - (boxes[0].center.x + boxes[0].w / 2), calc.form).toBeCloseTo(60 + 34, 6)
          }
        }
  })
})

// ---------------------------------------------------------------- Fehler, Karten, gezielt üben

describe('Seile und Rollen: Fehler, Karten, gezielt üben', () => {
  it('jeder Fehler kommt vor, steht auf einer Karte der Tätigkeit und im Katalog der Tätigkeit', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const kind of KINDS) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const r of seen) expect(ERRORS, `${r} fehlt in errors`).toContain(r)
    for (const id of ERRORS) {
      expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte`).toBe(true)
      expect(findError(id), id).toBeDefined()
      expect(id.startsWith('phys-rol-') || BORROWED.includes(id), `${id} gehört nicht zu „Kräfte“`).toBe(true)
    }
    expect(OWN.length).toBe(25)
    for (const rule of OWN) {
      expect(rule.course).toBe(COURSE)
      expect(ERRORS, rule.id).toContain(rule.id)
      expectRenderable(rule.why.detailed, rule.id)
      expectRenderable(rule.why.short, rule.id)
      expectRenderable(rule.name, rule.id)
      expect(latexProblem(rule.wrongFormula, { checkUgly: false }), rule.id).toBeNull()
    }
  })

  it('Texte: Aufgabe endet mit einer Frage, Schritte, Antworten und Erklärungen lesbar', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 80, kind)) {
          const task = calc.task
          expectRenderable(task.note!, calc.form)
          expect(task.note!.trim().endsWith('?'), calc.form).toBe(true)
          expect(task.note!, calc.form).not.toMatch(/ {2}|\( |\$\$/)
          if (task.resultNote) expectRenderable(task.resultNote, calc.form)
          expect(latexProblem(task.resultLatex!, { checkUgly: false }), calc.form).toBeNull()
          if (task.resultForces?.play) {
            expectRenderable(task.resultForces.play.caption, calc.form)
            expectRenderable(task.resultForces.play.words, calc.form)
          }
          for (const s of task.steps) {
            expect(s.choices.length, `${calc.form} ${s.id}`).toBeGreaterThanOrEqual(3)
            expect(s.choices.filter((c) => c.correct).length, `${calc.form} ${s.id}`).toBe(1)
            expect(new Set(s.choices.map((c) => c.content)).size, `${calc.form} ${s.id}`).toBe(s.choices.length)
            expectRenderable(s.question, `${calc.form} ${s.id}`)
            expectRenderable(s.hint, `${calc.form} ${s.id}`)
            expectRenderable(s.explanation.detailed, `${calc.form} ${s.id}`)
            for (const c of s.choices) {
              expectRenderable(c.content, `${calc.form} ${s.id}`)
              if (!c.correct) expectRenderable(c.whyWrong!.detailed, `${calc.form} ${s.id} ${c.errorRuleId}`)
            }
          }
        }
  })

  it('Fehler je Stufe: jeder Fehler der Liste einer Stufe kommt in dieser Stufe vor, und jeder, der vorkommt, steht in der Liste', () => {
    for (const level of LEVELS)
      for (const g of ROLLEN_GENERATORS) {
        const seen = new Set<string>()
        for (const calc of calcs(level, 300, g.kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
        for (const r of LEVEL_RULES[g.kind][level]) expect(seen.has(r), `${g.kind} Stufe ${level}: ${r} kommt nicht vor`).toBe(true)
        for (const r of seen) expect(LEVEL_RULES[g.kind][level], `${g.kind} Stufe ${level}: ${r} fehlt in der Liste`).toContain(r)
      }
  })

  it('gezielt üben: zu jedem Fehler eine Aufgabe, in der er sicher als Antwort steht, in jeder Stufe seiner Liste', () => {
    for (const rule of ERRORS) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`ro-fokus:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(ruleIdsOf(calc.task.steps), rule).toContain(rule)
    }
    for (const g of ROLLEN_GENERATORS)
      for (const level of LEVELS)
        for (const rule of LEVEL_RULES[g.kind][level])
          for (let i = 0; i < 8; i++) {
            const calc = g.generate(level, createRng(`ro-fokus:${g.kind}:${level}:${rule}:${i}`), { level, seed: 0 }, rule)
            expect(calc, `${g.kind} ${level} ${rule}`).not.toBeNull()
            expect(ruleIdsOf(calc!.task.steps), `${g.kind} ${level} ${rule}`).toContain(rule)
          }
  })

  it('Karten: Beispiele lassen sich bauen, gehören zur Karte und zeigen das Bild zum Abspielen', () => {
    for (const id of ['phys-koerper-rolle', 'phys-zwei-koerper-rolle', 'phys-rolle-haften', 'phys-seilkette']) {
      const card = cardById(id)!
      expect(card.topic).toBe(COURSE)
      expectRenderable(card.memo, id)
      expectRenderable(card.note!, id)
      for (const f of card.formulas) expect(latexProblem(f, { checkUgly: false }), `${id}: ${f}`).toBeNull()
      for (const e of card.examples) {
        if (!('phys' in e)) throw new Error('Physik-Karte ohne Physik-Beispiel')
        const calc = physCardExample(e.phys.course, e.phys.kind, e.phys.level, e.phys.seed, e.phys.sub)!
        expect(calc, `${id} ${e.phys.sub}`).not.toBeNull()
        expect(calc.form.split(':')[2], id).toBe(e.phys.sub)
        expect(calc.task.cards, id).toContain(id)
        expect(calc.task.resultForces, id).toBeDefined()
      }
    }
    // Haften oder Gleiten: beide Fälle auf der Karte
    const haften = cardById('phys-rolle-haften')!.examples.map((e) => ('phys' in e ? physCardExample(e.phys.course, e.phys.kind, e.phys.level, e.phys.seed, e.phys.sub)!.form : ''))
    expect(new Set(haften).size).toBe(2)
  })

  it('frei: alle Aufgaben des Bausteins gibt es frei, mit Zahl und Einheit', () => {
    const engine = physCourseEngine(COURSE, () => 0.5)
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (let i = 0, n = 0; n < 15 && i < 4000; i++) {
          const ref = refAt(level, i)
          if (kindOf(ref) !== kind) continue
          expect(engine.hasFreeTask(ref), `${kind} ${level}`).toBe(true)
          const free = engine.prepareFree(ref)
          expect(free.quantity, `${kind} ${level}`).toBeDefined()
          n++
        }
  })
})

// ---------------------------------------------------------------- Abwechslung, Katalog, Fragen

describe('Seile und Rollen: Abwechslung, Katalog, Fragen', () => {
  const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === 'rollen'
  it.each(LEVELS)('Stufe %i: viele Formen, keine zu häufig', (level) => {
    const forms: string[] = []
    for (let i = 0; forms.length < 400 && i < 8000; i++) {
      const ref = { level, seed: GENERATED_MIN + ((i * 104729) % (GENERATED_MAX - GENERATED_MIN)) }
      if (ofPart(ref)) forms.push(calcForm(PHYS_CALCS.generatedCalc(COURSE, ref)!))
    }
    const { distinct } = varietyStats(forms.slice(0, 200))
    const { maxShare } = varietyStats(forms)
    expect(distinct, `${distinct} Formen`).toBeGreaterThanOrEqual(65)
    expect(maxShare).toBeLessThanOrEqual(0.05)
  })

  it('Katalog: Baustein in allen drei Stufen, angekreuzt allein spielbar', () => {
    const { course } = courseById(COURSE)!
    expect(course.parts!.find((p) => p.id === 'rollen')!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-rollen')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS)
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set(['rollen']))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe('rollen')
        else expect(physTopic(COURSE)!.bank.questions.find((q) => q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe('rollen')
      }
  })

  it('Fragen: Nummern 81 bis 90 je Stufe, mindestens zwei je Stufe, Texte lesbar, Denkfehler auf Karten mit Erklärung', () => {
    const topic = physTopic(COURSE)!
    const own = topic.bank.questions.filter((q) => q.part === 'rollen')
    expect(own.length).toBe(8)
    for (const q of own) {
      expect(q.no % 100, q.id).toBeGreaterThanOrEqual(81)
      expect(q.no % 100, q.id).toBeLessThanOrEqual(90)
      expect(Math.floor(q.no / 100), q.id).toBe(q.level)
      expectRenderable(q.prompt, q.id)
      expectRenderable(q.explanation.detailed, q.id)
      if (q.kind === 'single') for (const o of [q.correct, ...q.wrong]) expectRenderable(o.text, q.id)
      if (q.kind === 'multi') for (const o of [...q.correct, ...q.wrong]) expect(o.text.trim().endsWith('.'), o.text).toBe(true)
    }
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(2)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    const mis = ['phys-mis-rolle-spart-kraft', 'phys-mis-seil-ungleich', 'phys-mis-seil-gewicht', 'phys-mis-seil-summe', 'phys-mis-res-gleich', 'phys-mis-rolle-a-g', 'phys-mis-masse-kuerzt', 'phys-mis-tisch-masse-egal', 'phys-mis-kette-hinten', 'phys-mis-kette-gleich', 'phys-mis-gleich-zurueck', 'phys-mis-tiefer-schwerer', 'phys-mis-reibung-seil']
    for (const id of mis) {
      expect(onCards.has(id), id).toBe(true)
      expect(topic.misconceptions.find((m) => m.id === id)?.why.detailed, id).toBeTruthy()
      expect(own.some((q) => (q.kind === 'single' || q.kind === 'multi') && q.wrong.some((w) => w.misconception === id)), `${id} kommt in keiner Frage vor`).toBe(true)
    }
  })
})
