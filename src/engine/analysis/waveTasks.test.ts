import { describe, expect, it } from 'vitest'
import { evaluate } from '../expr/evaluate.ts'
import type { Expr } from '../expr/types.ts'
import { latexProblem } from '../expr/latexChecks.ts'
import { FUNCTION_CARD_LIST } from '../explain/functionCards.ts'
import { parseRichText } from '../explain/richText.ts'
import { parseLatex } from '../parse/latex.ts'
import { LEVELS, type Level, blockSeed, seedBlock } from '../tasks/taskNumber.ts'
import { varietyStats } from '../tasks/variety.ts'
import { functionForm, hasFunctionFreeTask, nextFunctionSeed, planFunctionTask, prepareFunctionFree } from './functionEngine.ts'
import { FUNCTION_ERROR_RULES, GRAPH_ERROR_IDS } from './functionErrorRules.ts'
import { checkWaveEntries } from './waveFree.ts'
import { type WaveKind, type WaveTask, buildWaveTask, pvNum } from './waveTasks.ts'

// Baustein „Graph ablesen“ (M13 Schritt 5b-1). Gegenprobe unabhängig von der Rechnung der Engine: Die Werte der richtigen
// Antworten werden aus ihrem LaTeX gelesen und an der Kurve geprüft, die aus der Formel des Ergebnisses gelesen wird
// (höchster und tiefster Wert, Periode, Hochpunkt bzw. steigender Durchgang, Asymptoten als Grenzwerte, Wendepunkt);
// jede falsche Antwort passt nicht zur Kurve; Gitter und Zahlen an den Achsen passen zueinander; Abwechslung; Fehler und
// Lernkarten; freier Modus.

const cache = new Map<Level, WaveTask[]>()
function tasks(level: Level): WaveTask[] {
  let list = cache.get(level)
  if (!list) {
    list = Array.from({ length: 200 }, (_, i) => buildWaveTask({ level, seed: blockSeed('ablesen', i + 1) }))
    cache.set(level, list)
  }
  return list
}

const at = (e: Expr, x: number) => evaluate(e, { x })
const close = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))
const num = (latex: string): number => {
  const p = parseLatex(latex.replace(/\\tfrac/g, '\\frac'))
  if (!p.ok) throw new Error(`nicht lesbar: ${latex}`)
  return evaluate(p.expr, {})
}
// Wert einer Antwort „$b = 1{,}5$“
const valueOf = (content: string) => num(content.replace(/\$/g, '').split('=').at(-1)!)
const rightValue = (t: WaveTask, id: string) => {
  const s = t.steps.find((x) => x.id === id)
  return s ? valueOf(s.choices.find((c) => c.correct)!.content) : null
}
const isInt = (x: number) => Math.abs(x - Math.round(x)) < 1e-9

function expectRenderable(text: string, context: string) {
  expect(text, context).not.toMatch(/undefined|NaN|\[object|null|\+ -|- -/)
  for (const segment of parseRichText(text).flat()) {
    if (segment.kind !== 'math') continue
    expect(latexProblem(segment.latex, { checkUgly: false }), `${context}: ${segment.latex}`).toBeNull()
  }
}

// größter (sign 1) bzw. kleinster Wert: bester Rasterpunkt, dann Dreiteilung um ihn herum
function extreme(e: Expr, xs: readonly number[], sign: 1 | -1): number {
  const f = (x: number) => sign * at(e, x)
  let best = xs[0]
  for (const x of xs) if (f(x) > f(best)) best = x
  const h = (xs[1] - xs[0]) * 2
  let [lo, hi] = [best - h, best + h]
  for (let i = 0; i < 200; i++) {
    const m1 = lo + (hi - lo) / 3
    const m2 = hi - (hi - lo) / 3
    if (f(m1) < f(m2)) lo = m1
    else hi = m2
  }
  return sign * Math.max(f(best), f((lo + hi) / 2))
}

// Stellen zum Prüfen: Raster über den Ausschnitt plus die Gitterlinien (dort liegen Hoch- und Tiefpunkte)
function probeXs(t: WaveTask): number[] {
  const v = t.graph.views[0]
  return [...Array.from({ length: 3001 }, (_, i) => v.x0 + ((v.x1 - v.x0) * i) / 3000), ...t.graph.ticks!.x.map((k) => k.at)]
}

describe.each(LEVELS)('Stufe %i', (level) => {
  it('Formel des Ergebnisses = Daten der Aufgabe, Kurve im Bild liegt auf ihr', () => {
    for (const t of tasks(level)) {
      const name = `${t.resultLatex} (${t.ref.seed})`
      const rhs = parseLatex(t.resultLatex.split('=')[1])
      expect(rhs.ok, name).toBe(true)
      if (!rhs.ok) continue
      const d = t.data
      for (let i = 0; i < 40; i++) {
        const x = -7.3 + i * 0.41
        const want = d.kind === 'arctan' ? pvNum(d.r) * Math.atan(x - pvNum(d.a)) + pvNum(d.b) : pvNum(d.A) * Math[d.kind](pvNum(d.omega) * x + pvNum(d.phi)) + pvNum(d.b)
        expect(close(at(rhs.expr, x), want, 1e-12), `${name} bei ${x}`).toBe(true)
        expect(close(at(t.curve, x), want, 1e-12), name).toBe(true)
      }
      for (const g of [t.graph, t.resultGraph]) for (const seg of g.curves[0].segments) for (const [x, y] of seg) expect(close(at(rhs.expr, x), y, 1e-12), name).toBe(true)
      // Stufe 5 (Schwingung): beide Formen beschreiben dieselbe Kurve
      const forms = t.resultLatex.split('=').slice(1)
      for (const f of forms) {
        const e = parseLatex(f)
        expect(e.ok, f).toBe(true)
        if (e.ok) for (let i = 0; i < 20; i++) expect(close(at(e.expr, i * 0.37 - 3), at(t.curve, i * 0.37 - 3), 1e-12), `${name}: ${f}`).toBe(true)
      }
    }
  })

  it('Schwingung: jede richtige Antwort passt zur Kurve, jede falsche nicht', () => {
    let checked = 0
    for (const t of tasks(level)) {
      if (t.data.kind === 'arctan') continue
      checked++
      const name = `${t.resultLatex} (${t.ref.seed})`
      const xs = probeXs(t)
      const max = extreme(t.curve, xs, 1)
      const min = extreme(t.curve, xs, -1)
      const d = t.data
      const trig = Math[d.kind]
      // Periode aus der Kurve: kleinste unter den Vielfachen eines Kästchens, nach der sich die Kurve wiederholt
      const dNum = pvNum(d.d)
      const periodic = (P: number) => xs.slice(0, 200).every((x) => close(at(t.curve, x + P), at(t.curve, x), 1e-9))
      let T = 0
      for (let m = 1; m <= 2 * d.k && T === 0; m++) if (periodic(m * dNum)) T = m * dNum
      expect(T, name).toBeGreaterThan(0)
      const b = rightValue(t, 'ruhelage')
      if (b !== null) expect(close(b, (max + min) / 2), `${name}: b`).toBe(true)
      const A = rightValue(t, 'amplitude')
      if (A !== null) expect(close(A, (max - min) / 2), `${name}: A`).toBe(true)
      const TT = rightValue(t, 'periode')
      if (TT !== null) expect(close(TT, T), `${name}: T`).toBe(true)
      const omega = rightValue(t, 'kreisfrequenz')
      if (omega !== null) expect(close(omega * T, 2 * Math.PI), `${name}: ω`).toBe(true)
      const isRefPoint = (p: number) => (d.kind === 'cos' ? close(at(t.curve, p), max, 1e-9) : close(at(t.curve, p), (max + min) / 2, 1e-9) && at(t.curve, p + 1e-4) > at(t.curve, p - 1e-4))
      const c = rightValue(t, 'laufzeit')
      if (c !== null) {
        expect(isRefPoint(-c), `${name}: φ/ω`).toBe(true)
        expect(-c >= -T / 2 - 1e-12 && -c < T / 2 - 1e-12, `${name}: φ/ω im Bereich`).toBe(true)
      }
      const Aw = (max - min) / 2
      const bw = (max + min) / 2
      const w = (2 * Math.PI) / T
      const fits = (fn: (u: number) => number, phase: number) => xs.slice(0, 300).every((x) => close(Aw * fn(w * x + phase) + bw, at(t.curve, x), 1e-9))
      const phi = rightValue(t, 'phase')
      if (phi !== null) {
        expect(phi > -Math.PI + 1e-12 && phi <= Math.PI + 1e-12, `${name}: φ im Bereich`).toBe(true)
        expect(fits(trig, phi), `${name}: φ`).toBe(true)
      }
      const psi = rightValue(t, 'umrechnen')
      if (psi !== null) {
        expect(psi > -Math.PI + 1e-12 && psi <= Math.PI + 1e-12, `${name}: ψ im Bereich`).toBe(true)
        expect(fits(d.kind === 'sin' ? Math.cos : Math.sin, psi), `${name}: ψ`).toBe(true)
        // die kurze Erklärung ist eine wahre Gleichung: φ ± π/2 (± 2π) = ψ
        const short = t.steps.find((x) => x.id === 'umrechnen')!.explanation.short.replace(/\$/g, '').split('=')
        expect(close(num(short[1].replace('\\varphi', `(${phi})`)), psi), `${name}: ${short.join('=')}`).toBe(true)
      }
      // Ergebnis-Bild: Periode als Strecke der Länge T, wenn nach T oder ω gefragt; Amplitude nicht am Rand
      const lines = t.resultGraph.lines
      if (t.steps.some((s) => s.id === 'periode' || s.id === 'kreisfrequenz')) expect(lines.some((l) => l.label === 'T' && close(l.to[0] - l.from[0], T)), `${name}: Periode im Bild`).toBe(true)
      const v = t.resultGraph.views[0]
      for (const l of lines.filter((x) => x.label === 'A')) expect(l.from[0] > v.x0 && l.from[0] < v.x1, `${name}: Amplitude im Bild`).toBe(true)
      // falsche Antworten: passen nicht zur Kurve
      for (const s of t.steps) {
        for (const ch of s.choices.filter((x) => !x.correct)) {
          const v = valueOf(ch.content)
          const ctx = `${name}: ${s.id} ${ch.content}`
          if (s.id === 'ruhelage') expect(close(v, bw), ctx).toBe(false)
          if (s.id === 'amplitude') expect(close(v, Aw), ctx).toBe(false)
          if (s.id === 'periode') expect(close(v, T), ctx).toBe(false)
          if (s.id === 'kreisfrequenz') expect(close(v * T, 2 * Math.PI), ctx).toBe(false)
          if (s.id === 'laufzeit') expect(isRefPoint(-v), ctx).toBe(false)
          if (s.id === 'phase') expect(fits(trig, v), ctx).toBe(false)
          if (s.id === 'umrechnen') expect(fits(d.kind === 'sin' ? Math.cos : Math.sin, v), ctx).toBe(false)
        }
      }
    }
    if (level <= 2) expect(checked).toBe(200)
    else expect(checked).toBeGreaterThan(100)
  })

  it('Arkustangens: Asymptoten als Grenzwerte, Wendepunkt, Faktor; falsche Antworten passen nicht', () => {
    for (const t of tasks(level)) {
      if (t.data.kind !== 'arctan') continue
      const name = `${t.resultLatex} (${t.ref.seed})`
      const left = at(t.curve, -1e9)
      const right = at(t.curve, 1e9)
      const lo = Math.min(left, right)
      const hi = Math.max(left, right)
      const rising = right > left
      // Asymptoten im Bild = Grenzwerte
      const dashed = t.graph.lines.filter((l) => l.dashed).map((l) => l.from[1])
      expect(dashed.some((y) => close(y, lo, 1e-6)) && dashed.some((y) => close(y, hi, 1e-6)), name).toBe(true)
      const b = rightValue(t, 'mitte')!
      expect(close(b, (lo + hi) / 2, 1e-6), `${name}: b`).toBe(true)
      const a = rightValue(t, 'verschiebung')!
      expect(close(at(t.curve, a), b, 1e-9), `${name}: a`).toBe(true)
      for (const u of [0.3, 1.1, 2.7]) expect(close(at(t.curve, a + u) + at(t.curve, a - u), 2 * b, 1e-9), `${name}: symmetrisch um (a | b)`).toBe(true)
      const r = rightValue(t, 'faktor')
      if (r !== null) {
        expect(close(Math.abs(r) * Math.PI, hi - lo, 1e-6), `${name}: |r|`).toBe(true)
        expect(r > 0, `${name}: Vorzeichen`).toBe(rising)
      }
      for (const s of t.steps) {
        for (const ch of s.choices.filter((x) => !x.correct)) {
          const ctx = `${name}: ${s.id} ${ch.content}`
          if (s.id === 'funktion') {
            const e = parseLatex(ch.content.replace(/\$/g, '').split('=')[1])
            expect(e.ok, ctx).toBe(true)
            if (e.ok) expect([-2.3, 0.7, 3.1].some((x) => !close(at(e.expr, x), at(t.curve, x), 1e-9)), ctx).toBe(true)
            continue
          }
          const v = valueOf(ch.content)
          if (s.id === 'mitte') expect(close(v, b), ctx).toBe(false)
          if (s.id === 'verschiebung') expect(close(at(t.curve, v), b, 1e-9), ctx).toBe(false)
          if (s.id === 'faktor') expect(close(v, r!), ctx).toBe(false)
        }
        if (s.id === 'funktion') {
          const right = parseLatex(s.choices.find((c) => c.correct)!.content.replace(/\$/g, '').split('=')[1])
          expect(right.ok && [-2.3, 0.7, 3.1].every((x) => close(at(right.expr, x), at(t.curve, x), 1e-12)), name).toBe(true)
        }
      }
    }
  })

  it('Schritte: eine richtige Antwort, mindestens drei Antworten, alle verschieden, Fehler aus dem Katalog', () => {
    for (const t of tasks(level)) {
      const name = `${t.resultLatex} (${t.ref.seed})`
      expect(t.steps.length, name).toBeGreaterThanOrEqual(1)
      for (const s of t.steps) {
        expect(s.choices.filter((c) => c.correct), `${name}: ${s.id}`).toHaveLength(1)
        expect(s.choices.length, `${name}: ${s.id}`).toBeGreaterThanOrEqual(3)
        expect(new Set(s.choices.map((c) => c.content)).size, `${name}: ${s.id}`).toBe(s.choices.length)
        for (const c of s.choices) if (!c.correct) expect(GRAPH_ERROR_IDS.has(c.errorRuleId!), `${name}: ${c.errorRuleId}`).toBe(true)
      }
      // die gefragten Werte im freien Modus sind die der richtigen Antworten
      for (const a of t.answers) expect(close(pvNum(a.value), rightValue(t, a.step)!), `${name}: ${a.step}`).toBe(true)
    }
  })

  it('Gitter: Zahlen an den Achsen gleich ihrer Lage, gleiche Abstände, Ablesepunkte auf dem Gitter, alles im Bild', () => {
    for (const t of tasks(level)) {
      const name = `${t.resultLatex} (${t.ref.seed})`
      const v = t.graph.views[0]
      for (const axis of ['x', 'y'] as const) {
        const ticks = t.graph.ticks![axis]
        const labelled = ticks.filter((k) => k.latex)
        expect(labelled.length, `${name}: ${axis}`).toBeGreaterThanOrEqual(2)
        for (const k of labelled) expect(close(num(k.latex!), k.at, 1e-12), `${name}: ${k.latex}`).toBe(true)
        for (let i = 2; i < ticks.length; i++) expect(close(ticks[i].at - ticks[i - 1].at, ticks[1].at - ticks[0].at, 1e-9), name).toBe(true)
      }
      expect(v.x0 < 0 && v.x1 > 0 && v.y0 < 0 && v.y1 > 0, `${name}: Achsen im Bild`).toBe(true)
      const step = t.graph.ticks!.x[1].at - t.graph.ticks!.x[0].at
      const d = t.data
      if (d.kind === 'arctan') {
        expect(close(step, 1), name).toBe(true)
        expect(v.y0 < pvNum(d.lo) && v.y1 > pvNum(d.hi), name).toBe(true)
        expect(isInt(pvNum(d.a)), name).toBe(true)
      } else {
        const p = pvNum(d.p)
        const T = pvNum(d.T)
        expect(isInt(p / step) && isInt(T / step), `${name}: Ablesepunkte auf dem Gitter`).toBe(true)
        expect(v.x0 <= p - T / 2 + 1e-9 && v.x1 >= p + T - 1e-9, `${name}: eine Periode ab dem Ablesepunkt im Bild`).toBe(true)
        expect(v.y0 < pvNum(d.b) - pvNum(d.A) && v.y1 > pvNum(d.b) + pvNum(d.A), name).toBe(true)
      }
      // Höhen zum Ablesen auf dem Gitter: höchster und tiefster Wert, Ruhelage bzw. Asymptoten und Mitte
      const yStep = t.graph.ticks!.y[1].at - t.graph.ticks!.y[0].at
      const heights = d.kind === 'arctan' ? [d.lo, d.hi, d.b] : [d.b, { q: d.A.q, pi: 0 as const }]
      for (const h of heights) expect(isInt(pvNum(h) / yStep), `${name}: Höhe auf dem Gitter`).toBe(true)
    }
  })

  it('Texte und Formeln sind lesbar', () => {
    for (const t of tasks(level).slice(0, 100)) {
      const name = `${t.resultLatex} (${t.ref.seed})`
      expect(latexProblem(t.functionLatex), name).toBeNull()
      expect(latexProblem(t.resultLatex, { checkUgly: false }), name).toBeNull()
      for (const text of [t.instruction, t.note ?? '', t.resultNote ?? '', t.graph.caption, t.resultGraph.caption]) expectRenderable(text, name)
      for (const k of [...t.graph.ticks!.x, ...t.graph.ticks!.y]) if (k.latex) expect(latexProblem(k.latex, { checkUgly: false }), `${name}: ${k.latex}`).toBeNull()
      for (const l of t.resultGraph.lines) if (l.label) expect(latexProblem(l.label, { checkUgly: false }), name).toBeNull()
      for (const s of t.steps) {
        for (const text of [s.question, s.hint, s.explanation.detailed, s.explanation.short, ...s.choices.map((c) => c.content)]) expectRenderable(text, `${name}: ${s.id}`)
        for (const line of [s.established ?? []].flat()) expect(latexProblem(line, { checkUgly: false }), `${name}: ${line}`).toBeNull()
        // keine Doppelbrüche in Erklärungen
        expect(s.explanation.detailed, name).not.toMatch(/\\frac\{[^{}]*\\frac/)
      }
    }
  })

  it('Abwechslung: mindestens 100 Formen unter 200 Aufgaben, keine über 3 %', () => {
    const stats = varietyStats(tasks(level).map((t) => t.form))
    expect(stats.distinct).toBeGreaterThanOrEqual(100)
    expect(stats.maxShare).toBeLessThanOrEqual(0.03)
  })
})

describe('Arten je Stufe', () => {
  it('Stufe 1 und 2 nur Schwingungen, ab Stufe 3 auch Arkustangens; Sinus und Kosinus, x-Achse mit π und ganzzahlig', () => {
    const kinds = (level: Level) => new Set(tasks(level).map((t) => t.kind))
    expect([...kinds(1)].sort()).toEqual(['cos', 'sin'])
    expect([...kinds(2)].sort()).toEqual(['cos', 'sin'])
    for (const level of [3, 4, 5] as const) expect([...kinds(level)].sort()).toEqual(['arctan', 'cos', 'sin'])
    const scales = new Set(tasks(4).flatMap((t) => (t.data.kind === 'arctan' ? [] : [t.data.scale])))
    expect([...scales].sort()).toEqual(['int', 'pi'])
    // die Falle der Klausur: Ruhelage 0
    expect(tasks(4).some((t) => t.data.kind !== 'arctan' && pvNum(t.data.b) === 0)).toBe(true)
  })

  it('Lernkarten bauen die gewünschte Art', () => {
    for (const kind of ['cos', 'sin', 'arctan'] as WaveKind[]) for (const level of LEVELS) expect(buildWaveTask({ level, seed: blockSeed('ablesen', 7) }, kind).kind).toBe(kind)
  })
})

describe('Fehler und Lernkarten', () => {
  it('jeder Fehler „Graph ablesen“ kommt in Aufgaben vor und steht auf einer Karte', () => {
    const used = new Set(LEVELS.flatMap((level) => tasks(level).flatMap((t) => t.steps.flatMap((s) => s.choices.map((c) => c.errorRuleId)))))
    const onCards = new Set(FUNCTION_CARD_LIST.flatMap((c) => c.errors))
    expect(GRAPH_ERROR_IDS.size).toBe(27)
    for (const id of GRAPH_ERROR_IDS) {
      expect(used.has(id), id).toBe(true)
      expect(onCards.has(id), id).toBe(true)
    }
  })

  it('jede Karte der Aufgaben gibt es, Beispiele bauen ihre Art', () => {
    const cards = new Set(FUNCTION_CARD_LIST.map((c) => c.id))
    for (const level of LEVELS) for (const t of tasks(level)) for (const id of [...t.cards, ...t.steps.flatMap((s) => s.cards)]) expect(cards.has(id), id).toBe(true)
    let examples = 0
    for (const card of FUNCTION_CARD_LIST)
      for (const e of card.examples) {
        if (!('fkt' in e) || e.fkt.family !== 'ablesen') continue
        examples++
        const t = buildWaveTask({ level: e.fkt.level, seed: blockSeed('ablesen', e.fkt.seed) }, e.fkt.kind)
        expect(t.kind).toBe(e.fkt.kind)
        // das Beispiel zeigt Schritte, die zur Karte gehören
        expect(t.steps.some((s) => s.cards.includes(card.id)), card.id).toBe(true)
      }
    expect(examples).toBe(6)
  })

  it('Fehlertexte sind lesbar', () => {
    for (const r of FUNCTION_ERROR_RULES.filter((x) => GRAPH_ERROR_IDS.has(x.id))) {
      expect(latexProblem(r.wrongFormula, { checkUgly: false }), r.id).toBeNull()
      expectRenderable(r.name, r.id)
      expectRenderable(r.why.detailed, r.id)
      expectRenderable(r.why.short, r.id)
    }
  })
})

describe('Engine der Tätigkeit und freier Modus', () => {
  it('Nummern „ablesen.…“ bauen eine Aufgabe zum Ablesen, mit Auswahl nur „ablesen“ kommen nur solche', () => {
    const ref = { level: 3 as Level, seed: blockSeed('ablesen', 12) }
    expect(planFunctionTask(ref).functionLatex).toBe(buildWaveTask(ref).functionLatex)
    expect(functionForm(ref)).toBe(buildWaveTask(ref).form)
    expect(hasFunctionFreeTask(ref)).toBe(true)
    for (let i = 0; i < 20; i++) expect(seedBlock(nextFunctionSeed(2, new Set(['ablesen'])))?.block).toBe('ablesen')
  })

  it('richtig: die Werte der Aufgabe, auch umgeformt und bis auf ganze Perioden', () => {
    for (const level of LEVELS) {
      for (const t of tasks(level).slice(0, 60)) {
        const free = prepareFunctionFree(t.ref)
        expect(free.entries!.map((g) => g.label)).toEqual(t.answers.map((a) => `${a.name} =`))
        const exact = t.answers.map((a) => [latexOf(a.value)])
        expect(free.checkEntries!(exact).kind, `${t.resultLatex}`).toBe('correct')
        // plus eine ganze Periode bei Laufzeitdifferenz und Phasenwinkel
        const shifted = t.answers.map((a, i) => (a.modulo ? [`${exact[i][0]} + ${latexOf(a.modulo)}`] : exact[i]))
        expect(free.checkEntries!(shifted).kind, `${t.resultLatex}: verschoben`).toBe('correct')
      }
    }
  })

  it('typische Fehler werden erkannt und benannt, leere und unlesbare Kästchen zählen nicht', () => {
    let seen = 0
    for (const level of LEVELS) {
      for (const t of tasks(level).slice(0, 60)) {
        for (const [i, a] of t.answers.entries()) {
          for (const w of a.wrongs) {
            // falscher Wert in Kästchen i, die anderen richtig (als genaue Zahl über die π-Darstellung)
            const input = t.answers.map((x, j) => (j === i ? [latexOf(w.value)] : [latexOf(x.value)]))
            const verdict = checkWaveEntries(t.answers, input)
            expect(verdict.kind, `${t.resultLatex}: ${a.step} ${w.rule}`).toBe('wrong')
            expect(verdict.marks![i][0]).toBe(true)
            // genannt wird ein Fehler, der genau diesen Wert liefert
            const per = a.modulo ? pvNum(a.modulo) : null
            const sameValue = (x: number) => (per === null ? close(x, pvNum(w.value)) : isInt((x - pvNum(w.value)) / per))
            expect(a.wrongs.some((x) => x.rule === verdict.error?.id && sameValue(pvNum(x.value))), `${t.resultLatex}: ${a.step} ${w.rule} → ${verdict.error?.id}`).toBe(true)
            seen++
          }
        }
        expect(checkWaveEntries(t.answers, t.answers.map(() => [''])).kind).toBe('unreadable')
        if (t.answers.length > 1) expect(checkWaveEntries(t.answers, t.answers.map((x, j) => (j === 0 ? [''] : [latexOf(x.value)]))).kind).toBe('unfinished')
        expect(checkWaveEntries(t.answers, t.answers.map(() => ['x + 1'])).kind).toBe('unreadable')
      }
    }
    expect(seen).toBeGreaterThan(500)
  })

  it('Folgefehler zählen nicht doppelt; gerundete Werte heißen „fast“', () => {
    let follow = 0
    for (const t of tasks(4)) {
      if (t.data.kind === 'arctan') continue
      const iT = t.answers.findIndex((a) => a.step === 'periode')
      const iW = t.answers.findIndex((a) => a.step === 'kreisfrequenz')
      const T = pvNum(t.answers[iT].value)
      // halbe Periode und die Kreisfrequenz dazu: nur T markiert
      const input = t.answers.map((a, j) => [j === iT ? `${T / 2 / Math.PI}\\pi` : j === iW ? `${(4 * Math.PI) / T / Math.PI}\\pi` : latexOf(a.value)])
      if (t.data.scale === 'int') {
        input[iT] = [`${T / 2}`]
        input[iW] = [`${(4 * Math.PI) / T / Math.PI}\\pi`]
      }
      const v = checkWaveEntries(t.answers, input)
      expect(v.kind, t.resultLatex).toBe('wrong')
      expect(v.marks![iT][0], t.resultLatex).toBe(true)
      expect(v.marks![iW][0], `${t.resultLatex}: ω ist Folgefehler`).toBe(false)
      expect(v.error?.id).toBe('fkt-gr-half-period')
      follow++
    }
    expect(follow).toBeGreaterThan(100)
    const t = tasks(3).find((x) => x.data.kind !== 'arctan' && pvNum(x.data.phi) !== 0)!
    const iPhi = t.answers.findIndex((a) => a.step === 'phase')
    const rounded = t.answers.map((a, j) => [j === iPhi ? pvNum(a.value).toFixed(3).replace('.', '{,}') : latexOf(a.value)])
    const v = checkWaveEntries(t.answers, rounded)
    expect(v.kind).toBe('wrong')
    expect(v.message).toMatch(/genau/)
  })
})

// genaue Zahl als LaTeX (Bruch mal π hoch −1, 0 oder 1)
function latexOf(v: { readonly q: { readonly n: bigint; readonly d: bigint }; readonly pi: -1 | 0 | 1 }): string {
  const n = v.q.n
  const d = v.q.d
  if (v.pi === 0) return `\\frac{${n}}{${d}}`
  if (v.pi === 1) return `\\frac{${n}\\pi}{${d}}`
  return `\\frac{${n}}{${d}\\pi}`
}
