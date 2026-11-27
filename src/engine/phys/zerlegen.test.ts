import { describe, expect, it } from 'vitest'
import { courseById } from '../../ui/catalog.ts'
import { cardById, cardsInTopic } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { findError } from '../errorCatalog.ts'
import type { GuidedStep } from '../guided/types.ts'
import type { DrawArrow, VectorDrawing } from '../linalg/figures.ts'
import { type Calc, calcForm } from '../quiz/calc.ts'
import { GENERATED_MAX, GENERATED_MIN } from '../quiz/numbers.ts'
import { createRng } from '../random/rng.ts'
import { varietyStats } from '../tasks/variety.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { PHYS_CALCS, physCardExample, physCourseEngine, physTopic } from './engine.ts'
import { PHYS_ERROR_RULES } from './errorRules.ts'
import { findPhysTaskWithError } from './focus.ts'
import { ADDIEREN_LEVEL_RULES, ZERLEGEN_GENERATORS, ZERLEGEN_LEVEL_RULES } from './generators/zerlegen.ts'

// M10 Schritt 3b-1: Baustein „Kräfte addieren und zerlegen“ der Tätigkeit „Kräfte“. Gegenprobe: Die Angaben werden aus dem
// Aufgabentext gelesen und mit eigener Rechnung nachgeprüft: Kräfte als eigene Vektoren (Grad in Bogenmaß, cos und sin) addiert,
// Last an Seilen über das Gleichgewicht am Knoten als Gleichungssystem mit der Cramerschen Regel gelöst, Umlenkrolle als Summe
// der beiden Seilkräfte. Dazu typische Fehlerwerte, Bilder (Pfeile in Richtung und im Verhältnis der Kräfte, Krafteck schließt
// sich, nichts verrät die Antwort vorher), Texte, Fehler auf Karten, gezielt üben, frei, Abwechslung und Fragen.

const COURSE = 'phys-kraefte'
const LEVELS: readonly Level[] = [1, 2, 3]
const KINDS = ZERLEGEN_GENERATORS.map((g) => g.kind)
const LEVEL_RULES: Readonly<Record<string, Readonly<Record<Level, readonly string[]>>>> = { 'kraefte-addieren': ADDIEREN_LEVEL_RULES, 'kraefte-zerlegen': ZERLEGEN_LEVEL_RULES }
const G_EARTH = 9.81
const RAD = Math.PI / 180

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\^circ/)
  for (const segment of parseRichText(text).flat()) if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
}

const refAt = (level: Level, i: number) => ({ level, seed: GENERATED_MIN + ((131 + i * 7919) % (GENERATED_MAX - GENERATED_MIN)) })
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

// ---------------------------------------------------------------- Angaben aus dem Text

// eigene Tabelle der Einheiten (Faktor zur SI-Einheit)
const SI: Readonly<Record<string, number>> = { N: 1, kN: 1000, kg: 1, t: 1000, m: 1, 'm/s^2': 1 }
const num = (text: string) => Number(text.replace('{,}', '.'))

// Zahl mit Einheit „0{,}9\,\mathrm{m}“ in SI oder Winkel „40^\circ“ in Grad; null, wenn es keins ist
function amountOf(text: string): number | null {
  const q = /^(-?[\d{},]+)(?: \\cdot 10\^\{(-?\d+)\})?\\,\\mathrm\{([^}]+)\}$/.exec(text.trim())
  if (q) {
    expect(SI[q[3]], `Einheit ${q[3]}`).toBeDefined()
    return num(q[1]) * 10 ** Number(q[2] ?? 0) * SI[q[3]]
  }
  const a = /^(-?[\d{},]+)\^\\circ$/.exec(text.trim())
  return a ? num(a[1]) : null
}

// Zeichen ohne LaTeX: „F_\mathrm{G}“ → „FG“, „\alpha_1“ → „alpha1“, „\varphi“ → „varphi“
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

// Ergebnis „F_\mathrm{R} = 1700\,\mathrm{N}“ in N bzw. „\gamma = 238{,}9^\circ“ in Grad
function resultOf(latex: string): number {
  const v = amountOf(latex.split(' = ').at(-1)!)
  expect(v, latex).not.toBeNull()
  return v!
}

type V = [number, number]
const vec = (size: number, deg: number): V => [size * Math.cos(deg * RAD), size * Math.sin(deg * RAD)]
const plus = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]]
const len = (a: V) => Math.sqrt(a[0] * a[0] + a[1] * a[1])
// Richtung gegen die x-Achse, 0° bis unter 360°
const dirOf = (a: V) => {
  const d = Math.atan2(a[1], a[0]) / RAD
  return d < 0 ? d + 360 : d
}

// Last am Knoten: Seil 1 nach links oben unter a, Seil 2 nach rechts oben unter b (gegen die Waagerechte), Last FG nach
// unten. Gleichgewicht T1·u1 + T2·u2 = (0, FG), gelöst mit der Cramerschen Regel
function ropes(FG: number, a: number, b: number): [number, number] {
  const u1: V = [-Math.cos(a * RAD), Math.sin(a * RAD)]
  const u2: V = [Math.cos(b * RAD), Math.sin(b * RAD)]
  const det = u1[0] * u2[1] - u2[0] * u1[1]
  // rechte Seite (0, FG): T1 = (0·u2y − u2x·FG) / det, T2 = (u1x·FG − 0·u1y) / det
  return [(-u2[0] * FG) / det, (u1[0] * FG) / det]
}

function forcesOf(g: Record<string, number>, n: number): V[] {
  return Array.from({ length: n }, (_, i) => vec(g[`F${i + 1}`], g[`alpha${i + 1}`]))
}

// eigene Rechnung je Form (Kräfte in N, Winkel in Grad)
function expected(calc: Calc): number {
  const g = givens(calc.task.note!)
  const [kind, , variant, ask] = calc.form.split(':')
  const weight = () => g.FG ?? g.m * G_EARTH
  if (kind === 'zr-add') {
    if (variant === 'senkrecht') return ask === 'betrag' ? len([g.F1, g.F2]) : Math.atan(g.F2 / g.F1) / RAD
    if (variant === 'schraeg') {
      const R = plus([g.F1, 0], vec(g.F2, g.varphi))
      return ask === 'betrag' ? len(R) : dirOf(R)
    }
    if (variant === 'drei') {
      const R = forcesOf(g, 3).reduce(plus)
      return ask === 'betrag' ? len(R) : dirOf(R)
    }
    if (variant === 'gleichgewicht') {
      const S = forcesOf(g, 2).reduce(plus)
      const F3: V = [-S[0], -S[1]]
      return ask === 'betrag' ? len(F3) : dirOf(F3)
    }
    expect(variant).toBe('umlenkrolle')
    const FS = g.FS ?? g.m * G_EARTH
    // die beiden Seilstücke ziehen die Rolle: zurück gegen das ankommende Seil, in Richtung des abgehenden
    return len(plus([-FS, 0], vec(FS, -g.delta)))
  }
  expect(kind).toBe('zr-zer')
  if (variant === 'komponente') return ask === 'x' ? g.F * Math.cos(g.alpha * RAD) : g.F * Math.sin(g.alpha * RAD)
  if (variant === 'senkrecht') return ask === 'x' ? g.F * Math.sin(g.beta * RAD) : g.F * Math.cos(g.beta * RAD)
  if (variant === 'zwei-gleich') {
    const a = g.alpha ?? 90 - g.beta
    return ropes(weight(), a, a)[0]
  }
  if (variant === 'zwei-seile') return ropes(weight(), g.alpha, g.beta)[Number(ask) - 1]
  expect(variant).toBe('durchhang')
  const a = Math.atan(g.f / (g.l / 2)) / RAD
  return ropes(weight(), a, a)[0]
}

const close = (a: number, b: number, share = 0.006) => Math.abs(a - b) <= share * Math.max(Math.abs(a), Math.abs(b))
const isAngle = (calc: Calc) => calc.task.resultLatex!.includes('^\\circ')
// Abstand zweier Winkel auf dem Kreis
const circular = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360
  return Math.min(d, 360 - d)
}
const valueOfChoice = (content: string) => resultOf(content.replace(/\$/g, ''))
const sinD = (d: number) => Math.sin(d * RAD)
const cosD = (d: number) => Math.cos(d * RAD)
const atanD = (x: number) => Math.atan(x) / RAD
const asinD = (x: number) => Math.asin(x) / RAD
// Einheit der Anzeige des Ergebnisses (Faktor zu N), für Fehler, deren Wert nicht mit der Einheit skaliert (Wurzel vergessen)
const shownUnit = (calc: Calc) => SI[/\\mathrm\{([^}]+)\}$/.exec(calc.task.resultLatex!)![1]]
const sumAbs = (g: Record<string, number>, n: number, f: (d: number) => number) => Array.from({ length: n }, (_, i) => Math.abs(g[`F${i + 1}`] * f(g[`alpha${i + 1}`]))).reduce((a, b) => a + b)

// Werte der typischen Fehler im letzten Schritt nach eigener Formel (Kräfte in N, Winkel in Grad); null: kein Fehler dieser Aufgabe.
// Mehrere Werte, wo derselbe Fehler auf zwei Wegen dasteht (eigener Fehler oder aus einem früheren Schritt weitergerechnet)
function wrongValues(calc: Calc, rule: string): number[] | null {
  const g = givens(calc.task.note!)
  const [kind, , variant, ask] = calc.form.split(':')
  const want = expected(calc)
  const table: Record<string, number[]> = {}
  const put = (id: string, ...v: number[]) => (table[id] = [...(table[id] ?? []), ...v])
  if (rule === 'phys-zer-quadrant') return [want - 180]
  const u = isAngle(calc) ? 1 : shownUnit(calc)
  if (kind === 'zr-add') {
    if (variant === 'senkrecht' && ask === 'betrag') {
      put('phys-zer-betraege-addiert', g.F1 + g.F2)
      put('phys-zer-wurzel-vergessen', ((g.F1 / u) ** 2 + (g.F2 / u) ** 2) * u)
      put('phys-zer-betraege-abgezogen', Math.abs(g.F1 - g.F2))
    } else if (variant === 'senkrecht') {
      put('phys-zer-winkel-bezug', atanD(g.F1 / g.F2))
      put('phys-zer-sin-statt-tan', asinD(g.F2 / g.F1))
      put('phys-zer-betraege-addiert', asinD(g.F2 / (g.F1 + g.F2)))
      put('phys-zer-bogenmass', Math.atan(g.F2 / g.F1))
    } else if (variant === 'schraeg' && ask === 'betrag') {
      put('phys-zer-kosinus-vorzeichen', len(plus([g.F1, 0], vec(g.F2, 180 - g.varphi))))
      put('phys-zer-rechter-winkel', len([g.F1, g.F2]))
      put('phys-zer-betraege-addiert', g.F1 + g.F2)
      put('phys-zer-bogenmass', Math.sqrt(g.F1 ** 2 + g.F2 ** 2 + 2 * g.F1 * g.F2 * Math.cos(g.varphi)))
    } else if (variant === 'schraeg') {
      put('phys-zer-sin-cos', atanD((g.F2 * cosD(g.varphi)) / (g.F1 + g.F2 * sinD(g.varphi))))
      put('phys-zer-rechter-winkel', atanD(g.F2 / g.F1))
      put('phys-zer-komponente-vergessen', atanD((g.F2 * sinD(g.varphi)) / g.F1))
    } else if (variant === 'drei' || variant === 'gleichgewicht') {
      const n = variant === 'drei' ? 3 : 2
      const S = forcesOf(g, n).reduce(plus)
      const R: V = variant === 'drei' ? S : [-S[0], -S[1]]
      if (ask === 'betrag') {
        put('phys-zer-betraege-addiert', Array.from({ length: n }, (_, i) => g[`F${i + 1}`]).reduce((a, b) => a + b))
        put('phys-zer-wurzel-vergessen', ((R[0] / u) ** 2 + (R[1] / u) ** 2) * u)
        put('phys-zer-komponente-vorzeichen', Math.hypot(sumAbs(g, n, cosD), sumAbs(g, n, sinD)))
      } else {
        put('phys-zer-winkel-bezug', atanD(R[0] / R[1]))
        put('phys-zer-sin-cos', dirOf([R[1], R[0]]))
        put('phys-zer-gleichgewicht-vorzeichen', (want + 180) % 360)
      }
    } else {
      const FS = g.FS ?? g.m * G_EARTH
      const phi = 180 - g.delta
      put('phys-zer-umlenk-winkel', 2 * FS * cosD(g.delta / 2))
      put('phys-zer-rechter-winkel', Math.SQRT2 * FS)
      put('phys-zer-betraege-addiert', 2 * FS)
      put('phys-zer-umlenk-eine-kraft', FS)
      // Masse statt Gewichtskraft bzw. m / g als Seilkraft, dann richtig weitergerechnet
      if (g.m !== undefined) {
        put('phys-grav-masse-gewicht', 2 * g.m * cosD(phi / 2))
        put('phys-kb-mal-geteilt', 2 * (g.m / G_EARTH) * cosD(phi / 2))
      }
    }
    return table[rule] ?? null
  }
  if (variant === 'komponente' || variant === 'senkrecht') {
    // Winkel gegen die Waagerechte bzw. die Senkrechte; „rechte“ Funktion an der Bezugsrichtung
    const a = variant === 'komponente' ? g.alpha : g.beta
    const along = (ask === 'x') === (variant === 'komponente')
    const right = along ? cosD : sinD
    const other = along ? sinD : cosD
    put(variant === 'komponente' ? 'phys-zer-sin-cos' : 'phys-zer-winkel-achse', g.F * other(a))
    put('phys-zer-ganze-kraft', g.F)
    put('phys-zer-bogenmass', g.F * (right === cosD ? Math.cos(a) : Math.sin(a)))
    return table[rule] ?? null
  }
  const FG = g.FG ?? g.m * G_EARTH
  if (variant === 'zwei-gleich' || variant === 'durchhang') {
    const a = variant === 'durchhang' ? atanD(g.f / (g.l / 2)) : (g.alpha ?? 90 - g.beta)
    put(g.beta !== undefined ? 'phys-zer-winkel-achse' : 'phys-zer-sin-cos', FG / (2 * cosD(a)))
    put('phys-zer-faktor-zwei', FG / sinD(a))
    put('phys-zer-last-halbiert', FG / 2)
    if (g.beta !== undefined) put('phys-zer-bogenmass', FG / (2 * Math.cos(g.beta)))
    else put('phys-zer-bogenmass', FG / (2 * Math.sin(a)))
    if (g.m !== undefined) {
      const kg = g.m
      put('phys-grav-masse-gewicht', kg / (2 * sinD(a)))
      put('phys-kb-mal-geteilt', kg / G_EARTH / (2 * sinD(a)))
      put('phys-kb-masse-nicht-kg', ((kg / 1000) * G_EARTH) / (2 * sinD(a)))
    }
    if (variant === 'durchhang') {
      // falsche Neigung aus dem Schritt davor, richtig weitergerechnet
      put('phys-zer-durchhang-halb', FG / (2 * sinD(atanD(g.f / g.l))))
      put('phys-zer-winkel-bezug', FG / (2 * sinD(atanD(g.l / 2 / g.f))))
      put('phys-zer-bogenmass', FG / (2 * sinD(Math.atan(g.f / (g.l / 2)))))
    }
    return table[rule] ?? null
  }
  expect(variant).toBe('zwei-seile')
  const k = Number(ask)
  const [T1, T2] = ropes(FG, g.alpha, g.beta)
  const Tk = k === 1 ? T1 : T2
  const otherAngle = k === 1 ? g.beta : g.alpha
  put('phys-zer-seile-vertauscht', k === 1 ? T2 : T1)
  put('phys-zer-sin-cos', (FG * sinD(otherAngle)) / sinD(g.alpha + g.beta))
  put('phys-zer-bogenmass', (FG * Math.cos(otherAngle)) / Math.sin(g.alpha + g.beta))
  if (g.m !== undefined) {
    put('phys-grav-masse-gewicht', Tk / G_EARTH)
    put('phys-kb-mal-geteilt', Tk / G_EARTH / G_EARTH)
    put('phys-kb-masse-nicht-kg', Tk / 1000)
  }
  return table[rule] ?? null
}

// richtige und falsche Werte eines Zwischenschritts nach eigener Formel; null: Schritt ohne Zahl (Formel, Gleichung, Winkel als Text)
function stepValues(id: string, g: Record<string, number>, variant: string): { right: number; wrong: Record<string, number[]> } | null {
  if (id === 'gewicht' || id === 'seilkraft') {
    const kg = g.m
    return { right: kg * G_EARTH, wrong: { 'phys-grav-masse-gewicht': [kg], 'phys-kb-mal-geteilt': [kg / G_EARTH], 'phys-kb-masse-nicht-kg': [(kg / 1000) * G_EARTH] } }
  }
  if (id === 'winkel' && variant === 'durchhang') {
    const half = g.l / 2
    return { right: atanD(g.f / half), wrong: { 'phys-zer-durchhang-halb': [atanD(g.f / g.l)], 'phys-zer-winkel-bezug': [atanD(half / g.f)], 'phys-zer-bogenmass': [Math.atan(g.f / half)] } }
  }
  if ((id === 'x' || id === 'y') && (variant === 'drei' || variant === 'gleichgewicht')) {
    const n = variant === 'drei' ? 3 : 2
    const sign = variant === 'drei' ? 1 : -1
    const S = forcesOf(g, n).reduce(plus)
    const i = id === 'x' ? 0 : 1
    const rad = Array.from({ length: n }, (_, j) => g[`F${j + 1}`] * (id === 'x' ? Math.cos(g[`alpha${j + 1}`]) : Math.sin(g[`alpha${j + 1}`]))).reduce((a, b) => a + b)
    const wrong: Record<string, number[]> = { 'phys-zer-sin-cos': [sign * S[1 - i]], 'phys-zer-bogenmass': [sign * rad] }
    if (variant === 'drei') wrong['phys-zer-komponente-vorzeichen'] = [sumAbs(g, n, id === 'x' ? cosD : sinD)]
    else wrong['phys-zer-gleichgewicht-vorzeichen'] = [S[i]]
    return { right: sign * S[i], wrong }
  }
  return null
}


describe('Kräfte addieren und zerlegen: Gegenprobe aus dem Text', () => {
  it.each(LEVELS)('Stufe %i: Ergebnis passt zur eigenen Rechnung', (level) => {
    let n = 0
    for (const kind of KINDS)
      for (const calc of calcs(level, 150, kind)) {
        const want = expected(calc)
        const got = resultOf(calc.task.resultLatex!)
        if (isAngle(calc)) expect(Math.abs(got - want), `${calc.form}: ${got} statt ${want}`).toBeLessThanOrEqual(Math.max(0.06, 0.003 * want))
        else expect(close(got, want), `${calc.form}: ${got} statt ${want}`).toBe(true)
        // das Ergebnis des freien Modus ist dieselbe Zahl (Winkel in Grad, Kräfte in der Einheit der Anzeige)
        const last = calc.task.steps.at(-1)!
        expect(last.numeric, calc.form).toBeDefined()
        n++
      }
    expect(n).toBeGreaterThan(250)
  })

  it('falsche Werte im letzten Schritt: jeder typische Fehler mit seinem Wert nach eigener Formel', () => {
    let checked = 0
    const covered = new Set<string>()
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 150, kind))
          for (const c of calc.task.steps.at(-1)!.choices.filter((x) => !x.correct)) {
            const options = wrongValues(calc, c.errorRuleId!)
            expect(options, `${calc.form}: ${c.errorRuleId} ohne Gegenrechnung`).not.toBeNull()
            const v = valueOfChoice(c.content)
            const hit = options!.some((w) => (isAngle(calc) ? circular(v, w) <= 0.11 : close(v, w)))
            expect(hit, `${calc.form} ${c.errorRuleId}: ${v} statt ${options!.join(' oder ')}`).toBe(true)
            covered.add(c.errorRuleId!)
            checked++
          }
    expect(checked).toBeGreaterThan(1500)
    // jeder Fehler des Bausteins kam im letzten Schritt oder in den Zwischenschritten (Test unten) vor
    expect(covered.size).toBeGreaterThanOrEqual(22)
  })

  it('falsche Werte in den Zwischenschritten: Summen der Komponenten, Gewichtskraft, Seilkraft, Neigung beim Durchhang', () => {
    let checked = 0
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 150, kind)) {
          const g = givens(calc.task.note!)
          const [, , variant] = calc.form.split(':')
          for (const step of calc.task.steps.slice(0, -1)) {
            const own = stepValues(step.id, g, variant)
            if (!own) continue
            for (const c of step.choices) {
              const v = valueOfChoice(c.content)
              const want = c.correct ? [own.right] : own.wrong[c.errorRuleId!]
              expect(want, `${calc.form} ${step.id}: ${c.errorRuleId ?? 'richtig'} ohne Gegenrechnung`).toBeDefined()
              const angle = c.content.includes('^\\circ')
              const hit = want!.some((w) => (angle ? circular(v, w) <= 0.011 * Math.max(1, Math.abs(w)) : close(v, w)))
              expect(hit, `${calc.form} ${step.id} ${c.errorRuleId ?? 'richtig'}: ${v} statt ${want!.join(' oder ')}`).toBe(true)
              checked++
            }
          }
        }
    expect(checked).toBeGreaterThan(1500)
  })

  it('Richtungen: keine falsche Antwort zeigt in dieselbe Richtung wie die richtige (auch nicht um 360° verschoben)', () => {
    let n = 0
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 150, kind))
          for (const step of calc.task.steps) {
            const right = step.choices.find((c) => c.correct)!
            if (!right.content.includes('^\\circ') || !/^\$[^$]* = -?[\d{},]+\^\\circ\$$/.test(right.content)) continue
            const r = valueOfChoice(right.content)
            for (const c of step.choices.filter((x) => !x.correct)) {
              expect(circular(valueOfChoice(c.content), r), `${calc.form} ${step.id}: ${c.content} gegen ${right.content}`).toBeGreaterThanOrEqual(step.question.includes('360') ? 5.9 : 0.05 * Math.abs(r))
              n++
            }
          }
    expect(n).toBeGreaterThan(500)
  })

  it('Antworten: genau eine richtig, keine doppelt, jede falsche mit einem Physik-Fehler, mindestens drei je Schritt', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 120, kind))
          for (const step of calc.task.steps) {
            expect(step.choices.length, `${calc.form} ${step.id}`).toBeGreaterThanOrEqual(3)
            expect(step.choices.filter((c) => c.correct).length, `${calc.form} ${step.id}`).toBe(1)
            const contents = step.choices.map((c) => c.content)
            expect(new Set(contents).size, `${calc.form} ${step.id}`).toBe(contents.length)
            for (const c of step.choices.filter((x) => !x.correct)) expect(c.errorRuleId, `${calc.form} ${step.id}`).toMatch(/^phys-/)
          }
  })

  it('Szenen sind möglich: Winkel nicht nahe 45° bei sin und cos, Seile verschieden steil, Durchhang klein, Kräfte nicht nahe null', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 150, kind)) {
          const g = givens(calc.task.note!)
          const [, , variant] = calc.form.split(':')
          if (variant === 'komponente') expect(Math.abs(g.alpha - 45), calc.form).toBeGreaterThanOrEqual(8)
          if (variant === 'zwei-seile') expect(Math.abs(g.alpha - g.beta), calc.form).toBeGreaterThanOrEqual(8)
          if (variant === 'durchhang') expect(g.f / g.l, calc.form).toBeLessThan(0.11)
          expect(Math.abs(expected(calc)), calc.form).toBeGreaterThan(0.01)
        }
  })
})

// ---------------------------------------------------------------- Bilder

const arrowVec = (a: DrawArrow): V => [a.to[0] - a.from[0], a.to[1] - a.from[1]]
const labelled = (d: VectorDrawing, tex: string) => d.arrows.filter((a) => a.label === tex && !a.slideFrom)
const near = (a: V, b: V, tol = 1e-6) => len([a[0] - b[0], a[1] - b[1]]) <= tol * Math.max(1, len(a), len(b))
const angleBetween = (a: V, b: V) => Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (len(a) * len(b))))) / RAD

function expectDrawing(d: VectorDrawing, context: string) {
  expect(d.scene, context).toBe(true)
  expectRenderable(d.caption, context)
  for (const a of d.arrows) if (a.label) expect(latexProblem(a.label, { checkUgly: false }), `${context}: ${a.label}`).toBeNull()
  for (const a of d.angles ?? []) if (a.label) expect(latexProblem(a.label, { checkUgly: false }), `${context}: ${a.label}`).toBeNull()
  for (const s of d.segments) if (s.label) expect(latexProblem(s.label, { checkUgly: false }), `${context}: ${s.label}`).toBeNull()
}

describe('Kräfte addieren und zerlegen: Bilder', () => {
  it('Kräfteparallelogramm: Pfeile im Verhältnis der Kräfte, Resultierende ist die Diagonale, Krafteck und typischer Fehler', () => {
    for (const level of [1, 2] as const)
      for (const calc of calcs(level, 120, 'kraefte-addieren')) {
        const d = calc.task.resultDrawing!
        expectDrawing(d, calc.form)
        const g = givens(calc.task.note!)
        const [f1] = labelled(d, 'F_1')
        const [f2] = labelled(d, 'F_2')
        const [r] = labelled(d, 'F_\\mathrm{R}')
        expect(len(arrowVec(f2)) / len(arrowVec(f1)), calc.form).toBeCloseTo(g.F2 / g.F1, 9)
        expect(angleBetween(arrowVec(f1), arrowVec(f2)), calc.form).toBeCloseTo(level === 1 ? 90 : g.varphi, 6)
        expect(near(arrowVec(r), plus(arrowVec(f1), arrowVec(f2))), calc.form).toBe(true)
        // Krafteck: F_2 gleitet an die Spitze von F_1 und endet an der Spitze der Resultierenden
        const moved = d.arrows.find((a) => a.slideFrom)!
        expect(near(moved.from as V, f1.to as V) && near(moved.to as V, r.to as V), calc.form).toBe(true)
        const wrong = d.mistake!.arrows[0]
        expect(len(arrowVec(wrong)), calc.form).toBeCloseTo(len(arrowVec(f1)) + len(arrowVec(f2)), 6)
        expect(angleBetween(arrowVec(wrong), arrowVec(r)), calc.form).toBeLessThan(1e-4)
      }
  })

  it('Krafteck: Kräfte in Richtung ihrer Winkel, Summe bzw. geschlossenes Krafteck im Gleichgewicht', () => {
    for (const calc of calcs(3, 200, 'kraefte-addieren')) {
      const [, , variant] = calc.form.split(':')
      if (variant !== 'drei' && variant !== 'gleichgewicht') continue
      const d = calc.task.resultDrawing!
      expectDrawing(d, calc.form)
      const g = givens(calc.task.note!)
      const n = variant === 'drei' ? 3 : 2
      const given = Array.from({ length: n }, (_, i) => labelled(d, `F_${i + 1}`)[0])
      given.forEach((a, i) => expect(Math.abs(dirOf(arrowVec(a)) - g[`alpha${i + 1}`]) % 360, `${calc.form} F_${i + 1}`).toBeLessThan(1e-6))
      given.forEach((a, i) => expect(len(arrowVec(a)) / len(arrowVec(given[0])), calc.form).toBeCloseTo(g[`F${i + 1}`] / g.F1, 9))
      const total = given.map(arrowVec).reduce(plus)
      // Krafteck neben den Kräften: jeder Pfeil beginnt an der Spitze des vorigen
      const chain = d.arrows.filter((a) => a.slideFrom)
      chain.slice(1).forEach((a, i) => expect(near(a.from as V, chain[i].to as V), calc.form).toBe(true))
      const start = chain[0].from as V
      const end = chain.at(-1)!.to as V
      if (variant === 'drei') {
        expect(near(arrowVec(labelled(d, 'F_\\mathrm{R}').find((a) => a.from[0] === 0 && a.from[1] === 0)!), total), calc.form).toBe(true)
        expect(near(plus(end, [-start[0], -start[1]]), total), calc.form).toBe(true)
      } else {
        expect(near(arrowVec(labelled(d, 'F_3')[0]), [-total[0], -total[1]]), calc.form).toBe(true)
        expect(len(plus(end, [-start[0], -start[1]])), `${calc.form}: Krafteck geschlossen`).toBeLessThan(1e-6 * len(total))
      }
      // das Krafteck liegt rechts neben den Kräften
      expect(Math.min(...chain.map((a) => Math.min(a.from[0], a.to[0]))), calc.form).toBeGreaterThan(Math.max(...given.map((a) => a.to[0])))
    }
  })

  it('Umlenkrolle: zwei gleich große Seilkräfte unter 180° − δ, Kraft auf die Achse ist ihre Summe', () => {
    let n = 0
    for (const calc of calcs(3, 300, 'kraefte-addieren')) {
      if (!calc.form.includes(':umlenkrolle:')) continue
      const d = calc.task.resultDrawing!
      expectDrawing(d, calc.form)
      const g = givens(calc.task.note!)
      const pulls = labelled(d, 'F_\\mathrm{S}')
      expect(pulls.length, calc.form).toBe(2)
      expect(len(arrowVec(pulls[0])), calc.form).toBeCloseTo(len(arrowVec(pulls[1])), 9)
      expect(angleBetween(arrowVec(pulls[0]), arrowVec(pulls[1])), calc.form).toBeCloseTo(180 - g.delta, 6)
      expect(near(arrowVec(labelled(d, 'F_\\mathrm{A}')[0]), plus(arrowVec(pulls[0]), arrowVec(pulls[1]))), calc.form).toBe(true)
      // hängt eine Last am Seil (Masse gegeben), zieht ein Seilstück senkrecht nach unten, und das andere kommt von unten (δ über 90°)
      if (g.m !== undefined) {
        expect(pulls.some((a) => Math.abs(dirOf(arrowVec(a)) - 270) < 1e-6), calc.form).toBe(true)
        expect(g.delta, calc.form).toBeGreaterThan(90)
        expect(pulls.every((a) => a.to[1] < 1e-9), `${calc.form}: kein Seil von oben`).toBe(true)
      }
      n++
    }
    expect(n).toBeGreaterThan(20)
  })

  it('Zerlegen: Komponenten ergänzen sich zur Kraft, Winkel gegen die richtige Bezugslinie', () => {
    for (const level of [1, 2] as const)
      for (const calc of calcs(level, 150, 'kraefte-zerlegen')) {
        const [, , variant] = calc.form.split(':')
        if (variant !== 'komponente' && variant !== 'senkrecht') continue
        const d = calc.task.resultDrawing!
        expectDrawing(d, calc.form)
        const g = givens(calc.task.note!)
        const F = arrowVec(labelled(d, 'F')[0])
        const sum = plus(arrowVec(labelled(d, 'F_x')[0]), arrowVec(labelled(d, 'F_y')[0]))
        expect(near(sum, F), calc.form).toBe(true)
        const ref: V = variant === 'komponente' ? [1, 0] : [0, 1]
        const measured = Math.min(angleBetween(F, ref), angleBetween(F, [-ref[0], -ref[1]]))
        expect(measured, calc.form).toBeCloseTo(variant === 'komponente' ? g.alpha : g.beta, 6)
      }
  })

  it('Last an Seilen: Seilkräfte längs der Seile im Verhältnis der Kräfte, Krafteck schließt sich', () => {
    let n = 0
    for (const level of [2, 3] as const)
      for (const calc of calcs(level, 200, 'kraefte-zerlegen')) {
        const [, , variant] = calc.form.split(':')
        if (variant !== 'zwei-gleich' && variant !== 'zwei-seile') continue
        const d = calc.task.resultDrawing!
        expectDrawing(d, calc.form)
        const g = givens(calc.task.note!)
        const FG = g.FG ?? g.m * G_EARTH
        const a = variant === 'zwei-seile' ? g.alpha : (g.alpha ?? 90 - g.beta)
        const b = variant === 'zwei-seile' ? g.beta : a
        const [T1, T2] = ropes(FG, a, b)
        const names = variant === 'zwei-seile' ? ['F_1', 'F_2'] : ['F_\\mathrm{S}', 'F_\\mathrm{S}']
        const left = variant === 'zwei-seile' ? labelled(d, 'F_1')[0] : labelled(d, names[0]).find((x) => x.to[0] < 0)!
        const right = variant === 'zwei-seile' ? labelled(d, 'F_2')[0] : labelled(d, names[1]).find((x) => x.to[0] > 0)!
        const weight = labelled(d, 'F_\\mathrm{G}')[0]
        expect(dirOf(arrowVec(left)), calc.form).toBeCloseTo(180 - a, 6)
        expect(dirOf(arrowVec(right)), calc.form).toBeCloseTo(b, 6)
        expect(dirOf(arrowVec(weight)), calc.form).toBeCloseTo(270, 6)
        expect(len(arrowVec(left)) / len(arrowVec(weight)), calc.form).toBeCloseTo(T1 / FG, 6)
        expect(len(arrowVec(right)) / len(arrowVec(weight)), calc.form).toBeCloseTo(T2 / FG, 6)
        const chain = d.arrows.filter((x) => x.slideFrom).map(arrowVec)
        expect(chain.length, calc.form).toBe(3)
        expect(len(chain.reduce(plus)), `${calc.form}: Krafteck geschlossen`).toBeLessThan(1e-9 * len(arrowVec(weight)) + 1e-9)
        if (variant === 'zwei-seile') expect(T1 > T2, `${calc.form}: steileres Seil trägt mehr`).toBe(a > b)
        n++
      }
    expect(n).toBeGreaterThan(100)
  })

  it('Bilder in den Schritten verraten die Antwort nicht: kein gesuchter Pfeil, kein Winkel γ, keine Komponenten', () => {
    for (const level of LEVELS)
      for (const kind of KINDS)
        for (const calc of calcs(level, 100, kind)) {
          const asked = calc.task.answerLabel!
          for (const step of calc.task.steps) {
            if (!step.drawing) continue
            expectDrawing(step.drawing, `${calc.form} ${step.id}`)
            expect(step.drawing.arrows.some((a) => a.label === asked), `${calc.form} ${step.id}: ${asked}`).toBe(false)
            expect((step.drawing.angles ?? []).some((a) => (a.label ?? '').includes('\\gamma')), `${calc.form} ${step.id}`).toBe(false)
            expect(step.drawing.arrows.some((a) => a.slideFrom), `${calc.form} ${step.id}: Krafteck`).toBe(false)
          }
          expect(calc.task.steps[0].drawing ?? calc.task.steps[1]?.drawing, `${calc.form}: Bild im ersten Schritt`).toBeDefined()
        }
  })
})

// ---------------------------------------------------------------- Fehler, Karten, gezielt üben

const ruleIdsOf = (steps: readonly GuidedStep[]) => steps.flatMap((s) => s.choices.flatMap((c) => (c.errorRuleId ? [c.errorRuleId] : [])))
const OWN = PHYS_ERROR_RULES.filter((r) => r.id.startsWith('phys-zer-'))
const ERRORS = [...new Set(ZERLEGEN_GENERATORS.flatMap((g) => g.errors))]
const BORROWED = ['phys-grav-masse-gewicht', 'phys-kb-mal-geteilt', 'phys-kb-masse-nicht-kg']

describe('Kräfte addieren und zerlegen: Fehler, Karten, gezielt üben', () => {
  it('jeder Fehler kommt vor, steht auf einer Karte der Tätigkeit und im Katalog der Tätigkeit', () => {
    const seen = new Set<string>()
    for (const level of LEVELS) for (const kind of KINDS) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const r of seen) expect(ERRORS, `${r} fehlt in errors`).toContain(r)
    for (const id of ERRORS) {
      expect(seen.has(id), `${id} kommt nicht vor`).toBe(true)
      expect(onCards.has(id), `${id} steht auf keiner Karte`).toBe(true)
      expect(findError(id), id).toBeDefined()
      expect(id.startsWith('phys-zer-') || BORROWED.includes(id), `${id} gehört nicht zu „Kräfte“`).toBe(true)
    }
    expect(OWN.length).toBe(21)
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
          expect(task.note!, calc.form).not.toMatch(/ {2}|\( /)
          if (task.resultNote) expectRenderable(task.resultNote, calc.form)
          expect(latexProblem(task.resultLatex!, { checkUgly: false }), calc.form).toBeNull()
          for (const s of task.steps) {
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

  it('Fehler je Stufe: jeder Fehler der Liste einer Stufe kommt in dieser Stufe vor', () => {
    for (const level of LEVELS) {
      const seen = new Set<string>()
      for (const kind of KINDS) for (const calc of calcs(level, 300, kind)) for (const r of ruleIdsOf(calc.task.steps)) seen.add(r)
      for (const g of ZERLEGEN_GENERATORS) for (const r of LEVEL_RULES[g.kind][level]) expect(seen.has(r), `Stufe ${level}: ${r}`).toBe(true)
    }
  })

  it('gezielt üben: zu jedem Fehler eine Aufgabe, in der er sicher als Antwort steht, in jeder Stufe seiner Liste', () => {
    for (const rule of ERRORS) {
      const ref = findPhysTaskWithError(COURSE, rule, [3, 2, 1], createRng(`zr-fokus:${rule}`))
      expect(ref, rule).not.toBeNull()
      const calc = PHYS_CALCS.generatedCalc(COURSE, ref!, rule)!
      expect(ruleIdsOf(calc.task.steps), rule).toContain(rule)
    }
    for (const g of ZERLEGEN_GENERATORS)
      for (const level of LEVELS)
        for (const rule of LEVEL_RULES[g.kind][level])
          for (let i = 0; i < 8; i++) {
            const calc = g.generate(level, createRng(`zr-fokus:${g.kind}:${level}:${rule}:${i}`), { level, seed: 0 }, rule)
            expect(calc, `${g.kind} ${level} ${rule}`).not.toBeNull()
            expect(ruleIdsOf(calc!.task.steps), `${g.kind} ${level} ${rule}`).toContain(rule)
          }
  })

  it('Karten: Beispiele lassen sich bauen, gehören zur Karte und zeigen ein Bild', () => {
    for (const id of ['phys-kraefte-addieren', 'phys-kraefte-winkel', 'phys-kraefte-komponenten', 'phys-kraft-zerlegen', 'phys-seilkraefte']) {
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
        expect(calc.task.resultDrawing, id).toBeDefined()
      }
    }
  })

  it('frei: alle Aufgaben des Bausteins gibt es frei, mit Zahl und Einheit bzw. Grad', () => {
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

describe('Kräfte addieren und zerlegen: Abwechslung, Katalog, Fragen', () => {
  const ofPart = (ref: { level: Level; seed: number }) => PHYS_CALCS.generatorOf(COURSE, ref)?.part === 'zerlegen'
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
    expect(course.parts!.find((p) => p.id === 'zerlegen')!.levels).toEqual([1, 2, 3])
    const random = createRng('auswahl-zerlegen')
    const engine = physCourseEngine(COURSE, () => random.next())
    for (const level of LEVELS)
      for (let i = 0; i < 40; i++) {
        const seed = engine.nextSeed(level, undefined, new Set(['zerlegen']))
        if (seed >= GENERATED_MIN && seed <= GENERATED_MAX) expect(PHYS_CALCS.generatorOf(COURSE, { level, seed })!.part).toBe('zerlegen')
        else expect(physTopic(COURSE)!.bank.questions.find((q) => q.no === Math.floor((seed - 500000) / 50))?.part, `${seed}`).toBe('zerlegen')
      }
  })

  it('Fragen: Nummern 61 bis 70 je Stufe, mindestens zwei je Stufe, Texte lesbar, Denkfehler auf Karten mit Erklärung', () => {
    const topic = physTopic(COURSE)!
    const own = topic.bank.questions.filter((q) => q.part === 'zerlegen')
    expect(own.length).toBe(8)
    for (const q of own) {
      expect(q.no % 100, q.id).toBeGreaterThanOrEqual(61)
      expect(q.no % 100, q.id).toBeLessThanOrEqual(70)
      expect(Math.floor(q.no / 100), q.id).toBe(q.level)
      expectRenderable(q.prompt, q.id)
      expectRenderable(q.explanation.detailed, q.id)
      if (q.kind === 'single') for (const o of [q.correct, ...q.wrong]) expectRenderable(o.text, q.id)
      if (q.kind === 'multi') for (const o of [...q.correct, ...q.wrong]) expect(o.text.trim().endsWith('.'), o.text).toBe(true)
    }
    for (const level of LEVELS) expect(own.filter((q) => q.level === level).length, `Stufe ${level}`).toBeGreaterThanOrEqual(2)
    const onCards = new Set(cardsInTopic(COURSE).flatMap((c) => c.errors))
    for (const id of ['phys-mis-res-immer-groesser', 'phys-mis-kraefte-pythagoras', 'phys-mis-komponenten-zusaetzlich', 'phys-mis-quer-wirkungslos', 'phys-mis-krafteck-reihenfolge', 'phys-mis-seile-haelfte', 'phys-mis-flach-weniger', 'phys-mis-umlenk-ohne-kraft', 'phys-mis-umlenk-richtung']) {
      expect(onCards.has(id), id).toBe(true)
      expect(topic.misconceptions.find((m) => m.id === id)?.why.detailed, id).toBeTruthy()
    }
  })
})
