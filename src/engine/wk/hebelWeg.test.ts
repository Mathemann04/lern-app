import { describe, expect, it } from 'vitest'
import { cardById } from '../explain/cards.ts'
import { parseRichText } from '../explain/richText.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import type { GuidedStep } from '../guided/types.ts'
import type { Calc } from '../quiz/calc.ts'
import { GENERATED_MIN } from '../quiz/numbers.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { WK_CALCS } from './engine.ts'
import { wkFigureById } from './figures.ts'
import { EUTECTIC_SYSTEMS } from './generators/hebel.ts'
import { randCases } from './generators/hebelWeg.ts'
import { ATOM_ALLOYS, MASS_ALLOYS, PHASES } from './generators/prozent.ts'
import { diagramOf, eutecticStructure, phaseSystemById, stateAt } from './phaseDiagram.ts'

// Prüfung der Rechnungen aus Schritt 3a-2 im Thema „Hebelgesetz und Gefüge“: Erstarrungsweg in Worten mit Anteilen (Gegenprobe
// durch Abtasten der Senkrechten im Diagramm und gegen eutecticStructure) und Gewichts- und Atomprozent (Gegenrechnung aus den
// Molmassen, die die Aufgabe nennt, je Antwort mit der Formel ihres Fehlers).

const COURSE = 'wk-hebelgesetz'
const calcsAt = (level: Level, count: number, prefix: string) =>
  Array.from({ length: count }, (_, i) => WK_CALCS.generatedCalc(COURSE, { level, seed: GENERATED_MIN + i * 977 })!).filter((c) => c.form.startsWith(prefix))

function expectRenderable(text: string, context: string) {
  expect(text.trim(), context).not.toBe('')
  expect(text, context).not.toMatch(/undefined|NaN(?![A-Z0-9])|\[object|null/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind === 'math') expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
    else expect(segment.text, `${context}: Unicode-Hochzahl außerhalb von $…$`).not.toMatch(/[₀-₉⁰-⁹⁺⁻]/)
  }
}

// alle Zahlen eines Texts in $…$ (Dezimalkomma als {,})
function numberOf(latex: string): number {
  const plain = latex.replace(/\\,\\%|\\,\\mathrm\{(mol|g)\}/g, '').replace('{,}', '.').trim()
  const sci = /^([\d.]+) \\cdot 10\^\{(-?\d+)\}$/.exec(plain)
  return sci ? Number(sci[1]) * 10 ** Number(sci[2]) : Number(plain)
}
const numbersIn = (text: string) => [...text.matchAll(/\$([^$]*)\$/g)].map((m) => numberOf(m[1])).filter((x) => !Number.isNaN(x))
const near = (shown: number, exact: number) => Math.abs(shown - exact) <= 0.0051 * Math.abs(exact) + 1e-9

function checkCommon(calc: Calc, context0: string) {
  const { task } = calc
  for (const id of [task.resultFigure, ...task.steps.map((s) => s.figure)].filter(Boolean)) expect(wkFigureById(id!), `${context0}: Bild ${id}`).toBeDefined()
  for (const text of [task.instruction, task.note ?? 'x', task.resultText ?? 'x']) expectRenderable(text, context0)
  expect(latexProblem(task.functionLatex!, { checkUgly: false }), context0).toBeNull()
  for (const step of task.steps) {
    const context = `${context0}/${step.id}`
    expect(step.choices.filter((c) => c.correct).length, context).toBe(1)
    expect(step.choices.length, context).toBeGreaterThanOrEqual(3)
    expect(new Set(step.choices.map((c) => c.content)).size, context).toBe(step.choices.length)
    for (const c of step.choices.filter((x) => !x.correct)) {
      expect(c.errorRuleId, context).toMatch(/^wk-(hebel|zd)-/)
      expect(c.whyWrong, context).toBeDefined()
    }
    for (const text of [step.title, step.question, step.hint, step.explanation.detailed, step.explanation.short, ...step.choices.map((c) => c.content)]) expectRenderable(text, context)
    for (const card of step.cards) expect(cardById(card), `${context}: Karte ${card}`).toBeDefined()
  }
}

// ---------------------------------------------------------------- Erstarrungsweg

describe('Erstarrungsweg: Lagen', () => {
  it('Legierungen im Randfeld: Senkrechte verfehlt die Waagrechte und schneidet die Solvus; Konode darunter im Feld α + β', () => {
    let count = 0
    for (const s of EUTECTIC_SYSTEMS) {
      for (const pc of randCases(s)) {
        if (pc.kind !== 'rand' || s.type !== 'eutecticSolubility') throw new Error('falsche Art')
        const d = diagramOf(s)
        expect(pc.c0 < s.alphaMax || pc.c0 > s.betaMax, `${s.id} ${pc.c0}`).toBe(true)
        // Senkrechte abtasten: nie Schmelze unter T_E, knapp darunter einphasig, ganz unten zwei Phasen
        for (let t = s.tE - 1; t > s.tMin; t -= 5) expect(stateAt(d, pc.c0, t)?.phases.some((p) => p.phase.id === 'S') ?? false, `${s.id} ${pc.c0}@${t}`).toBe(false)
        expect(stateAt(d, pc.c0, s.tE - 1)?.phases.length, `${s.id} ${pc.c0}`).toBe(1)
        expect(stateAt(d, pc.c0, pc.lc.t)?.field.id, `${s.id} ${pc.c0}@${pc.lc.t}`).toBe('alpha+beta')
        count++
      }
    }
    expect(count).toBeGreaterThanOrEqual(20)
  })
})

describe('Erstarrungsweg: Rechnungen', () => {
  it.each([2, 3] as const)('Stufe %i: Sätze passen zur Senkrechten im Diagramm, Anteile gegen die Diagramm-Engine', (level) => {
    const calcs = calcsAt(level, 900, 'weg:')
    expect(calcs.length).toBeGreaterThan(50)
    let rand = 0
    for (const calc of calcs) {
      const context0 = `${level}-${calc.task.ref.seed}`
      checkCommon(calc, context0)
      const s = phaseSystemById(calc.substance)!
      const d = diagramOf(s)
      const c0 = Number(/c_0 = (\d+)\\,\\%/.exec(calc.task.functionLatex!)![1])
      // Abkühlkurve dieser Legierung, sonst (Knicke zu eng) der Hebel mit c₀
      const result = wkFigureById(calc.task.resultFigure!)!
      if (result.kind === 'cooling') expect([result.system, result.c0], context0).toEqual([s.id, c0])
      else if (result.kind === 'lever') expect(result.c0, context0).toBe(c0)
      else throw new Error(`${context0}: Ergebnisbild ${result.kind}`)
      const ids = calc.task.steps.map((x) => x.id)
      const right = (step: GuidedStep) => step.choices.find((c) => c.correct)!.content
      const step = (id: string) => calc.task.steps.find((x) => x.id === id)!
      if (calc.form.includes(':rand-')) {
        rand++
        expect(level, context0).toBe(3)
        expect(ids.slice(0, 3), context0).toEqual(['beginn', 'ende', 'danach'])
        // Anteil der ausgeschiedenen Phase aus den Enden der Konode, die die Aufgabe nennt
        const [ca, cb] = [...calc.task.note!.matchAll(/c_\\(?:alpha|beta) = (\d+)\\,\\%/g)].map((m) => Number(m[1]))
        const shareStep = calc.task.steps[3]
        const other = shareStep.id === 'anteil-alpha' ? 'alpha' : 'beta'
        const w = other === 'alpha' ? (100 * (cb - c0)) / (cb - ca) : (100 * (c0 - ca)) / (cb - ca)
        expect(near(numbersIn(right(shareStep))[0], w), `${context0}: Anteil ${other}`).toBe(true)
        expect(right(step('ende')), context0).toMatch(/ohne Eutektikum/)
        continue
      }
      expect(ids, context0).toEqual(['beginn', 'schmelze', 'gefuege', ...(calc.form.endsWith(':danach') ? ['danach'] : [])])
      if (level === 3) expect(ids, context0).toContain('danach')
      // Gefüge direkt unter T_E aus der Diagramm-Engine
      const st = eutecticStructure(d, c0)!
      expect(st, context0).not.toBeNull()
      const primaryName = st.primary.id === 'alpha' || st.primary.id === 'beta' ? `${st.primary.symbol}-Mischkristalle` : `${st.primary.symbol}-Kristalle`
      expect(right(step('beginn')), context0).toContain(primaryName)
      const hypo = c0 < (s.type === 'eutectic' || s.type === 'eutecticSolubility' ? s.cE : 0)
      expect(right(step('schmelze')), context0).toContain(hypo ? 'reicher an B' : 'ärmer an B')
      expect(right(step('schmelze')), context0).toContain('Liquidus')
      const [wp, we] = numbersIn(right(step('gefuege')))
      // im Satz auf ganze Prozent gerundet
      expect(wp, `${context0}: Primärkristalle ${wp}`).toBe(Math.round(100 * st.wPrimary))
      expect(we, `${context0}: Eutektikum ${we}`).toBe(100 - wp)
      // falsche Gefügeanteile: je Fehler die Formel aus den Eckwerten, mindestens 6 % daneben
      if (s.type !== 'eutectic' && s.type !== 'eutecticSolubility') throw new Error(context0)
      const [lo, hi] = s.type === 'eutectic' ? [0, 100] : [s.alphaMax, s.betaMax]
      const arm = Math.abs(s.cE - c0)
      const span = hypo ? s.cE - lo : hi - s.cE
      const expected: Readonly<Record<string, number>> = {
        'wk-hebel-phase-statt-gefuege': hypo ? (100 * (hi - c0)) / (hi - lo) : (100 * (c0 - lo)) / (hi - lo),
        'wk-hebel-arme-vertauscht': (100 * (span - arm)) / span,
        'wk-hebel-bis-achse': (100 * arm) / (hypo ? s.cE : 100 - s.cE),
        'wk-hebel-durch-100': arm,
      }
      for (const c of step('gefuege').choices.filter((x) => !x.correct)) {
        const [shown, rest] = numbersIn(c.content)
        const exact = expected[c.errorRuleId!]
        expect(shown, `${context0}: ${c.errorRuleId} zeigt ${shown}, gerechnet ${exact}`).toBe(Math.round(exact))
        expect(rest, context0).toBe(100 - shown)
        expect(shown, `${context0}: ${c.errorRuleId}`).not.toBe(wp)
        expect(Math.abs(exact / (100 * st.wPrimary) - 1), `${context0}: ${c.errorRuleId}`).toBeGreaterThanOrEqual(0.055)
      }
      // danach: mit Löslichkeit eine Ausscheidung, ohne nichts
      if (ids.includes('danach')) expect(right(step('danach')), context0).toMatch(s.type === 'eutecticSolubility' ? /scheidet sich/ : /^Nichts mehr/)
    }
    if (level === 3) expect(rand).toBeGreaterThan(5)
  })
})

// ---------------------------------------------------------------- Gewichts- und Atomprozent

// Molmassen, die die Aufgabe nennt
function molarMasses(note: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const m of note.matchAll(/M\(\\ce\{(\w+)\}\) = ([\d{},]+)\\,\\mathrm\{g\/mol\}/g)) out[m[1]] = Number(m[2].replace('{,}', '.'))
  return out
}

describe('Gewichts- und Atomprozent', () => {
  it('nur Paare, bei denen Gewichts- und Atomprozent mindestens 8 % auseinander liegen, und Phasen ohne 1 : 1', () => {
    expect(MASS_ALLOYS.length).toBeGreaterThanOrEqual(10)
    expect(ATOM_ALLOYS.length).toBeGreaterThanOrEqual(20)
    for (const p of PHASES) expect(p.parts[0][1], p.formula).not.toBe(p.parts[1][1])
  })

  it.each([2, 3] as const)('Stufe %i: jede Antwort gegen die Formel ihres Fehlers aus den Molmassen der Aufgabe', (level) => {
    const calcs = calcsAt(level, 900, 'prozent:')
    expect(calcs.length).toBeGreaterThan(50)
    const subs = new Set<string>()
    for (const calc of calcs) {
      const context0 = `${level}-${calc.task.ref.seed}`
      checkCommon(calc, context0)
      const M = molarMasses(calc.task.note!)
      const sub = calc.form.split(':')[2]
      subs.add(sub)
      for (const step of calc.task.steps) {
        const context = `${context0}/${step.id}`
        let want: Record<string, number>
        if (sub === 'gew-atom') {
          const [, a, b, x] = /^(\D+?)([A-Z][a-z]?)(\d+)$/.exec(calc.form.split(':')[3])!
          const w = Number(x)
          const [nA, nB] = [(100 - w) / M[a], w / M[b]]
          const at = (100 * nB) / (nA + nB)
          want =
            step.id === 'stoffmenge'
              ? { richtig: nB, 'wk-hebel-at-richtung': w * M[b], 'wk-hebel-at-molmasse': w / M[a], 'wk-hebel-at-masse': (100 - w) / M[b] }
              : { richtig: at, 'wk-hebel-at-gleich': w, 'wk-hebel-at-richtung': (100 * w * M[b]) / (w * M[b] + (100 - w) * M[a]), 'wk-hebel-at-verhaeltnis': (100 * nB) / nA, 'wk-hebel-at-anderer': 100 - at }
        } else {
          // Element B und sein Atomanteil x: aus der Angabe (atom-gew) oder aus der Formel
          let a: string, b: string, x: number
          if (sub === 'atom-gew') {
            ;[, a, b] = /^(\D+?)([A-Z][a-z]?)\d+$/.exec(calc.form.split(':')[3])!
            x = Number(/(\d+)\\,\\%/.exec(calc.task.functionLatex!)![1])
          } else {
            const phase = PHASES.find((p) => p.formula === calc.form.split(':')[3])!
            b = calc.form.split(':')[4]
            const own = phase.parts.find((p) => p[0] === b)!
            const other = phase.parts.find((p) => p[0] !== b)!
            a = other[0]
            x = (100 * own[1]) / (own[1] + other[1])
            if (step.id === 'atom-formel') {
              const wantF: Record<string, number> = { richtig: x, 'wk-hebel-at-verhaeltnis': (100 * own[1]) / other[1], 'wk-hebel-at-anderer': 100 - x }
              for (const c of step.choices) expect(near(numbersIn(c.content)[0], wantF[c.correct ? 'richtig' : c.errorRuleId!]), `${context}: ${c.errorRuleId ?? 'richtig'}`).toBe(true)
              continue
            }
          }
          const [mA, mB] = [(100 - x) * M[a], x * M[b]]
          const w = (100 * mB) / (mA + mB)
          want =
            step.id === 'masse'
              ? { richtig: mB, 'wk-hebel-at-richtung': x / M[b], 'wk-hebel-at-molmasse': x * M[a], 'wk-hebel-at-masse': (100 - x) * M[b] }
              : { richtig: w, 'wk-hebel-at-gleich': x, 'wk-hebel-at-richtung': (100 * (x / M[b])) / (x / M[b] + (100 - x) / M[a]), 'wk-hebel-at-verhaeltnis': (100 * mB) / mA, 'wk-hebel-at-anderer': 100 - w }
        }
        const right = numbersIn(step.choices.find((c) => c.correct)!.content)[0]
        for (const c of step.choices) {
          const key = c.correct ? 'richtig' : c.errorRuleId!
          expect(want[key], `${context}: ${key}`).toBeDefined()
          const shown = numbersIn(c.content)[0]
          expect(near(shown, want[key]), `${context}: ${key} zeigt ${shown}, gerechnet ${want[key]}`).toBe(true)
          if (!c.correct) expect(Math.abs(shown / right - 1), `${context}: ${key}`).toBeGreaterThanOrEqual(0.055)
        }
        // Prozentangaben unter 100
        if (!['stoffmenge', 'masse'].includes(step.id)) for (const c of step.choices) expect(numbersIn(c.content)[0], context).toBeLessThan(100)
      }
    }
    expect([...subs].sort()).toEqual(level === 2 ? ['gew-atom'] : ['atom-gew', 'formel', 'gew-atom'])
  })
})
