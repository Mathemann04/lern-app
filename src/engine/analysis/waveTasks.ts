import type { Explanation } from '../explain/texts.ts'
import type { Expr } from '../expr/types.ts'
import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, isZero, rat, ratAbs, ratAdd, ratDiv, ratEq, ratMul, ratNeg, ratSign, ratSub, ratToNumber, toDecimalString } from '../rational.ts'
import { type Level, type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { functionErrorRule } from './functionErrorRules.ts'
import { type GraphFigure, type GraphLine, type GraphPoint, type GraphTick, type GraphView, sampleCurve } from './graph.ts'

// Baustein „Graph ablesen“ der Tätigkeit „Funktionen“ (M13 Schritt 5b-1, Nummern „ablesen.3-4711“): Der Graph ist die
// Aufgabe. Schwingungen A·cos(ωx + φ) + b bzw. A·sin(ωx + φ) + b (Ruhelage, Amplitude, primitive Periode, Kreisfrequenz,
// Laufzeitdifferenz φ/ω, Phasenwinkel; Stufe 5 dazu der Wechsel zwischen Sinus- und Kosinusform) und r·arctan(x − a) + b
// (Mitte zwischen den Asymptoten, Faktor, Verschiebung). Alle Werte sind exakt (Bruch mal π hoch −1, 0 oder 1); die
// x-Achse ist in Vielfachen von π geteilt (oder, bei ω mit π, in ganzen Zahlen), alle Punkte zum Ablesen liegen auf dem
// Gitter. Falsche Antworten kommen aus den typischen Fehlern (functionErrorRules.ts, „fkt-gr-…“).

// ---------------------------------------------------------------- Werte q · π^pi

export type PV = { readonly q: Rational; readonly pi: -1 | 0 | 1 }

export const pv = (q: Rational, pi: -1 | 0 | 1 = 0): PV => ({ q, pi: isZero(q) ? 0 : pi })
const R = (n: number, d = 1) => rat(n, d)
export const pvNum = (v: PV): number => ratToNumber(v.q) * Math.pow(Math.PI, v.pi)
export const pvNeg = (v: PV): PV => pv(ratNeg(v.q), v.pi)
export const pvScale = (v: PV, r: Rational): PV => pv(ratMul(v.q, r), v.pi)
export function pvAdd(a: PV, b: PV): PV {
  if (isZero(a.q)) return b
  if (isZero(b.q)) return a
  if (a.pi !== b.pi) throw new Error('Summe mit verschiedenen π-Potenzen')
  return pv(ratAdd(a.q, b.q), a.pi)
}
const pvSub = (a: PV, b: PV): PV => pvAdd(a, pvNeg(b))
function piPow(p: number): -1 | 0 | 1 {
  if (p !== -1 && p !== 0 && p !== 1) throw new Error('π-Potenz außerhalb von −1 bis 1')
  return p
}
export const pvDiv = (a: PV, b: PV): PV => pv(ratDiv(a.q, b.q), piPow(a.pi - b.pi))
export const pvMul = (a: PV, b: PV): PV => pv(ratMul(a.q, b.q), piPow(a.pi + b.pi))
export const pvEq = (a: PV, b: PV) => ratEq(a.q, b.q) && a.pi === b.pi

const abs = (n: bigint) => (n < 0n ? -n : n)

// LaTeX: \frac{3\pi}{4}, -\frac{\pi}{2}, 2\pi, \frac{1}{2\pi}, \frac{2}{3}; tfrac für Zahlen an den Achsen
export function pvLatex(v: PV, frac = '\\frac'): string {
  if (isZero(v.q)) return '0'
  const neg = v.q.n < 0n ? '-' : ''
  const n = abs(v.q.n)
  const d = v.q.d
  if (v.pi === 0) return d === 1n ? `${neg}${n}` : `${neg}${frac}{${n}}{${d}}`
  if (v.pi === 1) {
    const top = n === 1n ? '\\pi' : `${n}\\pi`
    return d === 1n ? `${neg}${top}` : `${neg}${frac}{${top}}{${d}}`
  }
  return `${neg}${frac}{${n}}{${d === 1n ? '' : d}\\pi}`
}

// Höhen (Ruhelage, Amplitude) wie an der y-Achse mit Dezimalkomma: 1{,}5
export function heightLatex(v: PV): string {
  if (v.pi !== 0) return pvLatex(v)
  const dec = toDecimalString(v.q)
  return dec !== null && v.q.d <= 4n ? dec.replace(/[.,]/, '{,}') : pvLatex(v)
}

// Zahl an der Achse: Vielfache von π als kleiner Bruch, sonst Dezimalzahl
function tickLatex(v: PV): string {
  if (v.pi !== 0) return pvLatex(v, '\\tfrac')
  const dec = toDecimalString(v.q)
  return dec !== null ? dec.replace(/[.,]/, '{,}') : pvLatex(v, '\\tfrac')
}

// Faktor vor einem Term: 1 → '', −1 → '-', sonst die Zahl
function coefLatex(v: PV): string {
  if (ratEq(v.q, R(1)) && v.pi === 0) return ''
  if (ratEq(v.q, R(-1)) && v.pi === 0) return '-'
  return pvLatex(v)
}

// Faktor vor x: 2x, \frac{2}{3}x, \pi x, \frac{\pi}{2}x
function timesX(v: PV): string {
  const c = coefLatex(v)
  return c.endsWith('\\pi') ? `${c} x` : `${c}x`
}

// „+ 1“, „- \frac{\pi}{4}“ hinter einem Term; nichts bei 0
// (in Formeln Brüche statt Dezimalzahlen: f(x) = \frac{3}{2}\cos x + \frac{1}{2})
function plusLatex(v: PV): string {
  if (isZero(v.q)) return ''
  const shown = pvLatex(pv(ratAbs(v.q), v.pi))
  return ratSign(v.q) < 0 ? ` - ${shown}` : ` + ${shown}`
}

// v in den Bereich (−P/2, P/2] verschieben (P > 0, gleiche π-Potenz)
export function normRange(v: PV, period: PV): PV {
  if (isZero(v.q)) return v
  const q = ratDiv(v.q, period.q)
  // n = ⌈q − 1/2⌉
  const t = ratSub(q, R(1, 2))
  const fl = t.n >= 0n ? t.n / t.d : -((-t.n + t.d - 1n) / t.d)
  const n = fl * t.d === t.n ? fl : fl + 1n
  return pvSub(v, pvScale(period, rat(n)))
}

// gleich bis auf Vielfache von P (P null: genau gleich); numerisch über die exakten Werte, weil die π-Potenzen verschieden sein
// dürfen (eine falsche Laufzeitdifferenz ohne π neben einer mit π)
export function sameModulo(a: PV, b: PV, period: PV | null): boolean {
  if (!period) return pvEq(a, b) || Math.abs(pvNum(a) - pvNum(b)) < 1e-12
  const t = (pvNum(a) - pvNum(b)) / pvNum(period)
  return Math.abs(t - Math.round(t)) < 1e-9
}

// ---------------------------------------------------------------- Aufgaben

export type WaveKind = 'cos' | 'sin' | 'arctan'
export type WaveStepId = 'ruhelage' | 'amplitude' | 'periode' | 'kreisfrequenz' | 'laufzeit' | 'phase' | 'umrechnen' | 'mitte' | 'faktor' | 'verschiebung' | 'funktion'

// gefragter Wert eines Schritts (freier Modus, Tests): name als LaTeX, gleichwertig bis auf Vielfache von modulo
export type WaveAnswer = {
  readonly step: WaveStepId
  readonly name: string
  readonly value: PV
  readonly modulo: PV | null
  // alle falschen Werte aus typischen Fehlern (auch die, die keine Antwort geworden sind)
  readonly wrongs: readonly { readonly value: PV; readonly rule: string }[]
}

// Schwingung bzw. Arkustangens als Daten (für Tests und das Bild)
export type WaveData =
  | {
      readonly kind: 'cos' | 'sin'
      readonly A: PV
      readonly b: PV
      readonly omega: PV
      readonly phi: PV
      readonly T: PV
      // Laufzeitdifferenz φ/ω und Ablesepunkt p = −φ/ω (Hochpunkt bzw. steigender Durchgang durch die Ruhelage)
      readonly shift: PV
      readonly p: PV
      // Gitter: Breite eines Kästchens d = T/k, Lage in Kästchen
      readonly d: PV
      readonly k: number
      readonly scale: 'pi' | 'int'
      // Stufe 5: Phasenwinkel ψ der anderen Form
      readonly psi?: PV
    }
  | { readonly kind: 'arctan'; readonly r: PV; readonly a: PV; readonly b: PV; readonly lo: PV; readonly hi: PV }

export type WaveTask = GuidedTaskBase & {
  readonly kind: WaveKind
  readonly form: string
  readonly functionLatex: string
  readonly resultLatex: string
  readonly graph: GraphFigure
  readonly resultGraph: GraphFigure
  readonly answers: readonly WaveAnswer[]
  readonly data: WaveData
  // die Funktion als Term (aus dem Ergebnis gelesen; Tests vergleichen mit data)
  readonly curve: Expr
}

export const WAVE_CARD = { schwingung: 'fkt-schwingung', phase: 'fkt-phase', arctan: 'fkt-arctan' } as const

// Anteile je Stufe
const ARCTAN_SHARE = 0.3
const INT_SCALE_SHARE = 0.25

const OMEGA_PI: Readonly<Record<Level, readonly Rational[]>> = {
  1: [R(1), R(2), R(1, 2)],
  2: [R(1), R(2), R(3), R(4), R(1, 2), R(1, 3), R(2, 3), R(3, 2), R(4, 3), R(3, 4)],
  3: [R(1), R(2), R(3), R(4), R(1, 2), R(1, 3), R(2, 3), R(3, 2), R(4, 3), R(3, 4)],
  4: [R(1), R(2), R(3), R(4), R(1, 2), R(1, 3), R(2, 3), R(3, 2), R(4, 3), R(3, 4)],
  5: [R(1), R(2), R(3), R(4), R(1, 2), R(1, 3), R(2, 3), R(3, 2), R(4, 3), R(3, 4)],
}
// bei ganzzahliger x-Achse: ω = q·π
const OMEGA_INT: readonly Rational[] = [R(1), R(2), R(1, 2), R(1, 3), R(1, 4), R(2, 3)]
const AMPLITUDES: Readonly<Record<Level, readonly Rational[]>> = {
  1: [R(1), R(2), R(3), R(1, 2), R(3, 2)],
  2: [R(1), R(2), R(3), R(4), R(1, 2), R(3, 2), R(5, 2)],
  3: [R(1), R(2), R(3), R(4), R(1, 2), R(3, 2), R(5, 2)],
  4: [R(1), R(2), R(3), R(4), R(1, 2), R(3, 2), R(5, 2)],
  5: [R(1), R(2), R(3), R(4), R(1, 2), R(3, 2), R(5, 2)],
}
// Ruhelage: 0 kommt öfter (Falle der Klausur: nach „+ b“ gefragt, die Ruhelage ist aber 0)
const RESTS: readonly Rational[] = [R(0), R(0), R(1), R(2), R(3), R(-1), R(-2), R(-3), R(1, 2), R(-1, 2), R(3, 2)]

const PI_GRID_DENS = new Set([1n, 2n, 3n, 4n, 6n, 8n, 12n])
const INT_GRIDS = [R(1, 4), R(1, 2), R(1), R(2)]

type Spec = { readonly kind: WaveKind; readonly steps: readonly WaveStepId[] }

function specFor(rng: Rng, level: Level): Spec {
  if (level >= 3 && rng.chance(ARCTAN_SHARE)) {
    const steps: WaveStepId[] = level === 3 ? ['mitte', 'verschiebung'] : level === 4 ? ['mitte', 'faktor', 'verschiebung'] : ['mitte', 'faktor', 'verschiebung', 'funktion']
    return { kind: 'arctan', steps }
  }
  const kind: WaveKind = rng.chance(level === 5 ? 0.5 : 0.25) ? 'sin' : 'cos'
  switch (level) {
    case 1: {
      const r = rng.next()
      return { kind, steps: r < 0.35 ? ['ruhelage'] : r < 0.7 ? ['amplitude'] : ['ruhelage', 'amplitude'] }
    }
    case 2: {
      const r = rng.next()
      const pre: WaveStepId[] = r < 0.2 ? ['ruhelage'] : r < 0.4 ? ['amplitude'] : []
      return { kind, steps: [...pre, 'periode', 'kreisfrequenz'] }
    }
    case 3:
      return { kind, steps: ['kreisfrequenz', 'laufzeit', 'phase'] }
    case 4:
      return { kind, steps: ['ruhelage', 'amplitude', 'periode', 'kreisfrequenz', 'laufzeit', 'phase'] }
    case 5:
      return { kind, steps: ['ruhelage', 'amplitude', 'kreisfrequenz', 'laufzeit', 'phase', 'umrechnen'] }
  }
}

export function buildWaveTask(ref: TaskRef, kind?: WaveKind): WaveTask {
  const rng = createRng(`funktionen:ablesen:${ref.level}:${seedBlock(ref.seed)?.s ?? ref.seed}`)
  // Art und Schritte stehen je Nummer vorab fest (sonst käme die Art, deren Zahlen öfter passen, zu oft dran); Lernkarten
  // wollen eine bestimmte Art: Die Stufe bleibt, die Art wird angepasst
  const spec = specFor(rng, ref.level)
  const wanted = kind ? withKind(spec, kind, ref.level) : spec
  for (let attempt = 0; attempt < 200; attempt++) {
    const t = wanted.kind === 'arctan' ? buildArctan(rng, ref, wanted) : buildOscillation(rng, ref, wanted)
    if (t && t.steps.every((s) => s.choices.length >= 3)) return t
  }
  throw new Error(`Keine Aufgabe „Graph ablesen“ (Stufe ${ref.level}, ${ref.seed})`)
}

// Aufgabe mit fester Art und festen Schritten, Zahlen aus rng (Klausuraufgabe „Graph ablesen“, M13 Schritt 5b-2a); null, wenn
// die Zahlen nicht passen oder ein Schritt weniger als drei Antworten hat
export function buildWaveWith(rng: Rng, ref: TaskRef, kind: WaveKind, steps: readonly WaveStepId[]): WaveTask | null {
  const spec: Spec = { kind, steps }
  const t = kind === 'arctan' ? buildArctan(rng, ref, spec) : buildOscillation(rng, ref, spec)
  return t && t.steps.every((s) => s.choices.length >= 3) ? t : null
}

// gefragter Wert als LaTeX wie in den Antworten (Höhen mit Dezimalkomma wie an der y-Achse)
export const waveValueLatex = (step: WaveStepId, v: PV): string => (step === 'ruhelage' || step === 'amplitude' ? heightLatex(v) : pvLatex(v))

function withKind(spec: Spec, kind: WaveKind, level: Level): Spec {
  if (kind === spec.kind) return spec
  if (kind === 'arctan') return { kind, steps: level <= 3 ? ['mitte', 'verschiebung'] : level === 4 ? ['mitte', 'faktor', 'verschiebung'] : ['mitte', 'faktor', 'verschiebung', 'funktion'] }
  if (spec.kind === 'arctan') return { kind, steps: level === 5 ? ['ruhelage', 'amplitude', 'kreisfrequenz', 'laufzeit', 'phase', 'umrechnen'] : ['kreisfrequenz', 'laufzeit', 'phase'] }
  return { kind, steps: spec.steps }
}

// ---------------------------------------------------------------- Schritte

type WrongValue = { readonly value: PV; readonly rule: string }

type ValueStepSpec = {
  readonly id: WaveStepId
  readonly title: string
  readonly question: string
  readonly hint: string
  readonly explanation: Explanation
  readonly name: string
  readonly value: PV
  readonly modulo: PV | null
  readonly wrongs: readonly WrongValue[]
  readonly cards: readonly string[]
  readonly show?: (v: PV) => string
}

// Schritt mit einer Zahl als Antwort; falsche Werte, die bis auf modulo gleich der richtigen oder einer schon gewählten sind,
// fallen weg; höchstens drei
function valueStep(rng: Rng, s: ValueStepSpec): { readonly step: GuidedStep; readonly answer: WaveAnswer } {
  const show = s.show ?? ((v: PV) => pvLatex(v))
  const kept: WrongValue[] = []
  for (const w of s.wrongs) {
    if (kept.length >= 3) break
    if (sameModulo(w.value, s.value, s.modulo) || kept.some((k) => sameModulo(k.value, w.value, s.modulo))) continue
    if (show(w.value) === show(s.value)) continue
    kept.push(w)
  }
  const content = (v: PV) => `$${s.name} = ${show(v)}$`
  const choices: Choice[] = [
    { id: 'richtig', content: content(s.value), correct: true },
    ...kept.map((w, i) => ({ id: `falsch-${i + 1}`, content: content(w.value), correct: false, errorRuleId: w.rule, whyWrong: functionErrorRule(w.rule).why })),
  ]
  const usable = s.wrongs.filter((w) => !sameModulo(w.value, s.value, s.modulo))
  return {
    step: {
      id: s.id,
      title: s.title,
      question: s.question,
      choices: rng.shuffle(choices),
      hint: s.hint,
      explanation: s.explanation,
      established: `${s.name} = ${show(s.value)}`,
      cards: s.cards,
    },
    answer: { step: s.id, name: s.name, value: s.value, modulo: s.modulo, wrongs: usable },
  }
}

// ---------------------------------------------------------------- Schwingungen

type Osc = {
  readonly kind: 'cos' | 'sin'
  readonly A: PV
  readonly b: PV
  readonly omega: PV
  readonly phi: PV
  readonly T: PV
  readonly shift: PV
  readonly p: PV
  readonly d: PV
  readonly k: number
  readonly scale: 'pi' | 'int'
}

export const TWO_PI = pv(R(2), 1)
const PI = pv(R(1), 1)

function pickOsc(rng: Rng, level: Level, kind: 'cos' | 'sin'): Osc | null {
  const scale: 'pi' | 'int' = level >= 2 && rng.chance(INT_SCALE_SHARE) ? 'int' : 'pi'
  const omega = scale === 'pi' ? pv(rng.pick(OMEGA_PI[level])) : pv(rng.pick(OMEGA_INT), 1)
  const k = rng.pick(level <= 2 ? [4, 8] : [4, 6, 8, 12])
  const T = pvDiv(TWO_PI, omega)
  const d = pvScale(T, R(1, k))
  if (scale === 'pi' ? !PI_GRID_DENS.has(d.q.d) || abs(d.q.n) > 3n : !INT_GRIDS.some((g) => ratEq(g, d.q))) return null
  // φ = 2πj/k mit −π < φ ≤ π
  const j = rng.int(-k / 2 + 1, k / 2)
  const phi = pv(R(2 * j, k), 1)
  const shift = pvDiv(phi, omega)
  const A = pv(rng.pick(AMPLITUDES[level]))
  const b = pv(rng.pick(RESTS))
  return { kind, A, b, omega, phi, T, shift, p: pvNeg(shift), d, k, scale }
}

// f(x) = A cos(ωx + φ) + b als LaTeX (rechte Seite)
export function oscRhs(kind: 'cos' | 'sin', A: PV, omega: PV, phi: PV, b: PV): string {
  const inner = `${timesX(omega)}${plusLatex(phi)}`
  const fn = inner === 'x' ? `\\${kind} x` : `\\${kind}\\left(${inner}\\right)`
  return `${coefLatex(A)}${fn}${plusLatex(b)}`
}

function arctanRhs(r: PV, a: PV, b: PV): string {
  const inner = `x${plusLatex(pvNeg(a))}`
  return `${coefLatex(r)}\\arctan\\left(${inner}\\right)${plusLatex(b)}`
}

const xLatex = (v: PV) => pvLatex(v)
// Lage in Kästchen (ganze Zahl: alle Ablesepunkte liegen auf dem Gitter)
function gridUnits(o: Osc, v: PV): number {
  const u = ratDiv(v.q, o.d.q)
  if (u.d !== 1n) throw new Error('Punkt nicht auf dem Gitter')
  return Number(u.n)
}

// Kreisfrequenz aus T: \frac{2\pi}{\pi} bzw. 2\pi \cdot \frac{2}{3\pi}
export function omegaCalc(T: PV, omega: PV): string {
  if (T.q.d === 1n) return `\\frac{2\\pi}{${pvLatex(T)}} = ${pvLatex(omega)}`
  return `2\\pi \\cdot ${pvLatex(pvDiv(pv(R(1)), T))} = ${pvLatex(omega)}`
}

function buildOscillation(rng: Rng, ref: TaskRef, spec: Spec): WaveTask | null {
  const kind = spec.kind as 'cos' | 'sin'
  const o = pickOsc(rng, ref.level, kind)
  if (!o) return null
  const level = ref.level
  const has = (id: WaveStepId) => spec.steps.includes(id)
  const hi = pvAdd(o.b, o.A)
  const lo = pvSub(o.b, o.A)
  // Ablesepunkte: Hochpunkt (cos) bzw. steigender Durchgang durch die Ruhelage (sin); der nächste eine Periode weiter
  const p2 = pvAdd(o.p, o.T)
  const pointWord = kind === 'cos' ? 'Hochpunkt' : 'steigende Durchgang durch die Ruhelage'
  const pointsWord = kind === 'cos' ? 'Zwei benachbarte Hochpunkte liegen' : 'Die Kurve geht'
  const periodText = kind === 'cos' ? `${pointsWord} bei $x = ${xLatex(o.p)}$ und $x = ${xLatex(p2)}$.` : `${pointsWord} bei $x = ${xLatex(o.p)}$ und wieder bei $x = ${xLatex(p2)}$ steigend durch die Ruhelage.`
  const T_calc = `T = ${xLatex(p2)} - ${o.p.q.n < 0n ? `\\left(${xLatex(o.p)}\\right)` : xLatex(o.p)} = ${xLatex(o.T)}`
  // Stufe 5: halbe Periode zwischen Hoch- und Tiefpunkt bzw. steigendem und fallendem Durchgang
  const half = pvAdd(o.p, pvScale(o.T, R(1, 2)))
  const halfText =
    kind === 'cos'
      ? `Hochpunkt bei $x = ${xLatex(o.p)}$, der nächste Tiefpunkt bei $x = ${xLatex(half)}$: Dazwischen liegt eine halbe Periode, also $T = 2 \\cdot ${pvLatex(pvScale(o.T, R(1, 2)))} = ${xLatex(o.T)}$.`
      : `Steigend durch die Ruhelage bei $x = ${xLatex(o.p)}$, fallend bei $x = ${xLatex(half)}$: Dazwischen liegt eine halbe Periode, also $T = 2 \\cdot ${pvLatex(pvScale(o.T, R(1, 2)))} = ${xLatex(o.T)}$.`

  const steps: GuidedStep[] = []
  const answers: WaveAnswer[] = []
  const add = (r: { step: GuidedStep; answer: WaveAnswer }) => {
    steps.push(r.step)
    answers.push(r.answer)
  }
  const cardS = [WAVE_CARD.schwingung]
  const cardP = [WAVE_CARD.phase]
  const extremes = `Der höchste Wert der Kurve ist $y_{\\max} = ${heightLatex(hi)}$, der tiefste $y_{\\min} = ${heightLatex(lo)}$.`
  const minusLo = lo.q.n < 0n ? `\\left(${heightLatex(lo)}\\right)` : heightLatex(lo)

  if (has('ruhelage')) {
    const wrongs: WrongValue[] = [
      { value: pv(R(0)), rule: 'fkt-gr-rest-zero' },
      { value: o.A, rule: 'fkt-gr-rest-amp' },
      ...rng.shuffle([
        { value: hi, rule: 'fkt-gr-rest-extreme' },
        { value: lo, rule: 'fkt-gr-rest-extreme' },
      ]),
    ]
    const zero = isZero(o.b.q) ? ' Hier liegt die Ruhelage auf der $x$-Achse: $b = 0$, das „$+\\,b$“ fällt weg.' : ''
    add(
      valueStep(rng, {
        id: 'ruhelage',
        title: 'Ruhelage',
        question: 'Wo liegt die Ruhelage $b$?',
        hint: 'Die Ruhelage liegt genau in der Mitte zwischen dem höchsten und dem tiefsten Wert der Kurve.',
        explanation: {
          detailed: `${extremes} Die Ruhelage liegt genau in der Mitte: $b = \\frac{y_{\\max} + y_{\\min}}{2} = \\frac{${heightLatex(hi)} + ${minusLo}}{2} = ${heightLatex(o.b)}$.${zero}`,
          short: `$b = \\frac{${heightLatex(hi)} + ${minusLo}}{2} = ${heightLatex(o.b)}$${zero ? ', das „$+\\,b$“ fällt weg.' : ''}`,
        },
        name: 'b',
        value: o.b,
        modulo: null,
        wrongs,
        cards: cardS,
        show: heightLatex,
      }),
    )
  }

  if (has('amplitude')) {
    const wrongs: WrongValue[] = rng.shuffle([
      ...(isZero(o.b.q) ? [] : [{ value: ratSign(o.b.q) > 0 ? hi : pvNeg(lo), rule: 'fkt-gr-amp-axis' }]),
      { value: pvScale(o.A, R(2)), rule: 'fkt-gr-amp-span' },
      ...(ratSign(o.b.q) > 0 ? [{ value: o.b, rule: 'fkt-gr-amp-rest' }] : []),
      { value: pvNeg(o.A), rule: 'fkt-gr-amp-negative' },
    ])
    add(
      valueStep(rng, {
        id: 'amplitude',
        title: 'Amplitude',
        question: 'Wie groß ist die Amplitude $A$?',
        hint: 'Die Amplitude ist der Abstand von der Ruhelage bis zum höchsten Wert, also der halbe Abstand zwischen höchstem und tiefstem Wert.',
        explanation: {
          detailed: `${extremes} Die Amplitude ist der halbe Abstand: $A = \\frac{y_{\\max} - y_{\\min}}{2} = \\frac{${heightLatex(hi)} - ${minusLo}}{2} = ${heightLatex(o.A)}$. So weit schwingt die Kurve nach oben und nach unten um die Ruhelage $y = ${heightLatex(o.b)}$.`,
          short: `$A = \\frac{${heightLatex(hi)} - ${minusLo}}{2} = ${heightLatex(o.A)}$`,
        },
        name: 'A',
        value: o.A,
        modulo: null,
        wrongs,
        cards: cardS,
        show: heightLatex,
      }),
    )
  }

  if (has('periode')) {
    const wrongs: WrongValue[] = [
      { value: pvScale(o.T, R(1, 2)), rule: 'fkt-gr-half-period' },
      ...rng.shuffle([
        { value: pvScale(o.T, R(2)), rule: 'fkt-gr-double-period' },
        { value: pvScale(o.T, R(1, 4)), rule: 'fkt-gr-quarter-period' },
      ]),
    ]
    add(
      valueStep(rng, {
        id: 'periode',
        title: 'Primitive Periode',
        question: 'Wie lang ist die primitive Periode $T$?',
        hint: kind === 'cos' ? 'Miss von einem Hochpunkt bis zum nächsten Hochpunkt.' : 'Miss von einer Stelle, an der die Kurve steigend durch die Ruhelage geht, bis zur nächsten solchen Stelle.',
        explanation: {
          detailed: `${periodText} Nach dieser Strecke wiederholt sich die Kurve zum ersten Mal: $${T_calc}$.`,
          short: `$${T_calc}$`,
        },
        name: 'T',
        value: o.T,
        modulo: null,
        wrongs,
        cards: cardS,
      }),
    )
  }

  if (has('kreisfrequenz')) {
    const viaT = has('periode')
    const base: WrongValue[] = [
      { value: pvDiv(o.T, TWO_PI), rule: 'fkt-gr-omega-inverse' },
      { value: pvDiv(pv(R(1)), o.T), rule: 'fkt-gr-omega-freq' },
      { value: pvDiv(PI, o.T), rule: 'fkt-gr-omega-pi' },
    ]
    const wrongs: WrongValue[] = viaT ? rng.shuffle(base) : [{ value: pvScale(o.omega, R(2)), rule: 'fkt-gr-half-period' }, ...rng.shuffle(base)]
    const reading = viaT ? '' : level === 5 ? `${halfText} ` : `${periodText} Also $${T_calc}$. `
    add(
      valueStep(rng, {
        id: 'kreisfrequenz',
        title: 'Kreisfrequenz',
        question: 'Wie groß ist die Kreisfrequenz $\\omega$?',
        hint: viaT ? 'Die Kreisfrequenz ist $\\omega = \\frac{2\\pi}{T}$.' : 'Lies zuerst die primitive Periode $T$ ab; dann ist $\\omega = \\frac{2\\pi}{T}$.',
        explanation: {
          detailed: `${reading}In einer Periode wächst $\\omega x$ um $2\\pi$, also $\\omega \\cdot T = 2\\pi$ und $\\omega = ${omegaCalc(o.T, o.omega)}$.`,
          short: `${viaT ? '' : `$T = ${xLatex(o.T)}$, `}$\\omega = ${omegaCalc(o.T, o.omega)}$`,
        },
        name: '\\omega',
        value: o.omega,
        modulo: null,
        wrongs,
        cards: cardS,
      }),
    )
  }

  // Laufzeitdifferenz φ/ω = −p, im Bereich (−T/2, T/2]
  const near = `$-\\frac{T}{2} \\le x_0 < \\frac{T}{2}$`
  if (has('laufzeit')) {
    const quarter = pvScale(o.T, R(kind === 'cos' ? 1 : -1, 4))
    const wrongs: WrongValue[] = rng.shuffle([
      { value: pvNeg(o.shift), rule: 'fkt-gr-shift-dir' },
      { value: normRange(pvAdd(o.shift, pvScale(o.T, R(1, 2))), o.T), rule: 'fkt-gr-min-as-max' },
      { value: normRange(pvAdd(o.shift, quarter), o.T), rule: 'fkt-gr-ref-point' },
    ])
    const base = kind === 'cos' ? 'A\\cos(\\omega x) + b' : 'A\\sin(\\omega x) + b'
    const startWord = kind === 'cos' ? 'hat bei $x = 0$ einen Hochpunkt' : 'geht bei $x = 0$ steigend durch die Ruhelage'
    const fn = kind === 'cos' ? '\\cos' : '\\sin'
    const pointLatex = xLatex(o.p)
    add(
      valueStep(rng, {
        id: 'laufzeit',
        title: 'Laufzeitdifferenz',
        question: `Wie groß ist die Laufzeitdifferenz $\\frac{\\varphi}{\\omega}$?`,
        hint: `$${base}$ ${startWord}. Suche den ${kind === 'cos' ? 'Hochpunkt' : 'steigenden Durchgang durch die Ruhelage'} $x_0$ mit ${near}; dann ist $\\frac{\\varphi}{\\omega} = -x_0$.`,
        explanation: {
          detailed: `Es gilt $A${fn}(\\omega x + \\varphi) + b = A${fn}\\left(\\omega\\left(x + \\frac{\\varphi}{\\omega}\\right)\\right) + b$: Die Kurve ist gegenüber $${base}$ um $\\frac{\\varphi}{\\omega}$ nach links verschoben. $${base}$ ${startWord}; hier liegt der ${pointWord} mit ${near} bei $x_0 = ${pointLatex}$. Also $\\frac{\\varphi}{\\omega} = -x_0 = ${pvLatex(o.shift)}$${isZero(o.shift.q) ? ' (keine Verschiebung)' : ratSign(o.shift.q) > 0 ? ' (nach links verschoben)' : ' (nach rechts verschoben)'}.`,
          short: `${kind === 'cos' ? 'Hochpunkt' : 'Steigend durch die Ruhelage'} bei $x_0 = ${pointLatex}$, also $\\frac{\\varphi}{\\omega} = -x_0 = ${pvLatex(o.shift)}$`,
        },
        name: '\\frac{\\varphi}{\\omega}',
        value: o.shift,
        modulo: o.T,
        wrongs,
        cards: cardP,
      }),
    )
  }

  if (has('phase')) {
    // zuerst die Fehler beim Umrechnen, dann (falls sie zusammenfallen, z. B. bei φ = 0) die Folgen eines falschen
    // Bezugspunkts
    const quarterPhase = pv(R(kind === 'cos' ? 1 : -1, 2), 1)
    const wrongs: WrongValue[] = [
      ...rng.shuffle([
        { value: o.shift, rule: 'fkt-gr-shift-phi' },
        { value: pvDiv(o.shift, o.omega), rule: 'fkt-gr-phase-div' },
        { value: pvNeg(o.phi), rule: 'fkt-gr-shift-dir' },
      ]),
      ...rng.shuffle([
        { value: normRange(pvAdd(o.phi, PI), TWO_PI), rule: 'fkt-gr-min-as-max' },
        { value: normRange(pvAdd(o.phi, quarterPhase), TWO_PI), rule: 'fkt-gr-ref-point' },
      ]),
    ]
    add(
      valueStep(rng, {
        id: 'phase',
        title: 'Phasenwinkel',
        question: 'Wie groß ist der Phasenwinkel $\\varphi$?',
        hint: 'Die Laufzeitdifferenz ist $\\frac{\\varphi}{\\omega}$: Nimm sie mit $\\omega$ mal.',
        explanation: {
          detailed: `Aus $\\frac{\\varphi}{\\omega} = ${pvLatex(o.shift)}$ folgt $\\varphi = \\omega \\cdot \\frac{\\varphi}{\\omega} = ${pvLatex(o.omega)} \\cdot ${parenNeg(o.shift)} = ${pvLatex(o.phi)}$. Wegen ${near} liegt $\\varphi$ zwischen $-\\pi$ (ausgeschlossen) und $\\pi$.`,
          short: `$\\varphi = ${pvLatex(o.omega)} \\cdot ${parenNeg(o.shift)} = ${pvLatex(o.phi)}$`,
        },
        name: '\\varphi',
        value: o.phi,
        modulo: TWO_PI,
        wrongs,
        cards: cardP,
      }),
    )
  }

  let psi: PV | undefined
  if (has('umrechnen')) {
    // sin u = cos(u − π/2), cos u = sin(u + π/2)
    const step = pv(R(kind === 'sin' ? -1 : 1, 2), 1)
    const raw = pvAdd(o.phi, step)
    psi = normRange(raw, TWO_PI)
    const other = kind === 'sin' ? 'cos' : 'sin'
    const wrongs: WrongValue[] = [
      { value: normRange(pvSub(o.phi, step), TWO_PI), rule: 'fkt-gr-sin-cos-dir' },
      { value: o.phi, rule: 'fkt-gr-sin-cos-same' },
      ...(o.scale === 'pi' ? [{ value: normRange(pvAdd(o.phi, pvDiv(step, o.omega)), TWO_PI), rule: 'fkt-gr-shift-phi' }] : []),
    ]
    const identity = kind === 'sin' ? '\\sin u = \\cos\\left(u - \\frac{\\pi}{2}\\right)' : '\\cos u = \\sin\\left(u + \\frac{\\pi}{2}\\right)'
    const why = kind === 'sin' ? 'Der Kosinus erreicht seinen Hochpunkt eine Viertelperiode vor dem Sinus' : 'Der Sinus erreicht seinen Hochpunkt eine Viertelperiode nach dem Kosinus'
    const wrap = pvEq(raw, psi) ? '' : ` Damit $-\\pi < \\psi \\le \\pi$ gilt, ${ratSign(raw.q) > 0 ? 'ziehst du $2\\pi$ ab' : 'addierst du $2\\pi$'}: $\\psi = ${pvLatex(psi)}$.`
    add(
      valueStep(rng, {
        id: 'umrechnen',
        title: kind === 'sin' ? 'Kosinusform' : 'Sinusform',
        question: `Dieselbe Kurve als $f(x) = A\\${other}(\\omega x + \\psi) + b$: Wie groß ist $\\psi$?`,
        hint: `Es gilt $${identity}$.`,
        explanation: {
          detailed: `${why}: $${identity}$. Mit $u = \\omega x + \\varphi$ wird daraus $A\\${other}\\left(\\omega x + \\varphi ${kind === 'sin' ? '-' : '+'} \\frac{\\pi}{2}\\right) + b$, also $\\psi = ${pvLatex(o.phi)} ${kind === 'sin' ? '-' : '+'} \\frac{\\pi}{2} = ${pvLatex(raw)}$.${wrap}`,
          short: `$\\psi = \\varphi ${kind === 'sin' ? '-' : '+'} \\frac{\\pi}{2}${pvEq(raw, psi) ? '' : ratSign(raw.q) > 0 ? ' - 2\\pi' : ' + 2\\pi'} = ${pvLatex(psi)}$`,
        },
        name: '\\psi',
        value: psi,
        modulo: TWO_PI,
        wrongs,
        cards: cardP,
      }),
    )
  }

  const rhs = oscRhs(kind, o.A, o.omega, o.phi, o.b)
  const parsed = parseLatex(rhs)
  if (!parsed.ok) throw new Error(`Formel nicht lesbar: ${rhs}`)
  const curve = parsed.expr
  const other = kind === 'sin' ? 'cos' : 'sin'
  const resultLatex = psi ? `f(x) = ${rhs} = ${oscRhs(other, o.A, o.omega, psi, o.b)}` : `f(x) = ${rhs}`
  const graph = oscGraph(o, curve, rng.int(0, 1), rng.int(0, 1))
  const usesPhi = has('laufzeit') || has('phase')
  const note = [`$A > 0$, $\\omega > 0$`, ...(usesPhi ? [`$-\\pi < \\varphi \\le \\pi$`] : []), ...(psi ? ['$-\\pi < \\psi \\le \\pi$'] : [])]
  const fn = kind === 'cos' ? '\\cos' : '\\sin'
  const shape = [
    level,
    kind,
    o.scale,
    spec.steps.join(','),
    o.A.q.d === 1n ? (ratEq(o.A.q, R(1)) ? 'A1' : 'An') : 'Af',
    isZero(o.b.q) ? 'b0' : `${ratSign(o.b.q) > 0 ? 'b+' : 'b-'}${o.b.q.d === 1n ? '' : 'f'}`,
    ratEq(o.omega.q, R(1)) ? 'w1' : o.omega.q.d === 1n ? 'wn' : o.omega.q.n === 1n ? 'w/' : 'wf',
    `k${o.k}`,
    isZero(o.phi.q) ? 'p0' : `${ratSign(o.phi.q) > 0 ? 'p+' : 'p-'}${pvEq(pv(ratAbs(o.phi.q), 1), PI) ? 'pi' : pvEq(pv(ratAbs(o.phi.q), 1), pv(R(1, 2), 1)) ? 'h' : abs(o.phi.q.n) === 1n ? '1' : 'n'}`,
  ].join(':')
  return {
    ref,
    kind,
    form: `ablesen:${shape}`,
    instruction: psi ? `Lies am Graphen ab. Schreibe $f$ danach auch als $A\\${other}(\\omega x + \\psi) + b$.` : 'Lies am Graphen ab.',
    note: `${note.join(', ')}.`,
    functionLatex: `f(x) = A${fn}(\\omega x + \\varphi) + b`,
    steps,
    cards: has('laufzeit') || has('phase') ? [...cardS, ...cardP] : cardS,
    resultLatex,
    resultNote: answers.map((a) => `$${a.name} = ${a.step === 'ruhelage' || a.step === 'amplitude' ? heightLatex(a.value) : pvLatex(a.value)}$`).join(', '),
    graph,
    resultGraph: oscResultGraph(o, graph, curve, spec.steps),
    answers,
    data: { ...o, ...(psi ? { psi } : {}) },
    curve,
  }
}

// Zahl mit Minus in Klammern (hinter einem Malpunkt)
export const parenNeg = (v: PV) => (v.q.n < 0n ? `\\left(${pvLatex(v)}\\right)` : pvLatex(v))

// ---------------------------------------------------------------- Arkustangens

const ARCTAN_R: Readonly<Record<Level, readonly Rational[]>> = {
  1: [R(1)],
  2: [R(1)],
  3: [R(1), R(2), R(1, 2)],
  4: [R(1), R(2), R(1, 2), R(3, 2)],
  5: [R(1), R(2), R(1, 2), R(3, 2)],
}

function buildArctan(rng: Rng, ref: TaskRef, spec: Spec): WaveTask | null {
  const level = ref.level
  const has = (id: WaveStepId) => spec.steps.includes(id)
  const sign = level === 5 && rng.chance(0.5) ? -1 : level === 4 && rng.chance(0.25) ? -1 : 1
  const r = pv(ratMul(rng.pick(ARCTAN_R[level]), R(sign)))
  const a = pv(R(rng.pick([-3, -2, -1, 1, 2, 3])))
  // b = mπ/4; die Asymptoten liegen dann auf dem Gitter in Vielfachen von π/4
  const b = pv(R(rng.int(-4, 4), 4), 1)
  const halfH = pvScale(PI, ratMul(ratAbs(r.q), R(1, 2)))
  const lo = pvSub(b, halfH)
  const hi = pvAdd(b, halfH)
  // nicht zu hoch über bzw. unter der x-Achse (sonst wird das Bild flach)
  if (Math.max(Math.abs(pvNum(lo)), Math.abs(pvNum(hi))) > 1.8 * Math.PI) return null
  const steps: GuidedStep[] = []
  const answers: WaveAnswer[] = []
  const add = (x: { step: GuidedStep; answer: WaveAnswer }) => {
    steps.push(x.step)
    answers.push(x.answer)
  }
  const cards = [WAVE_CARD.arctan]
  const asym = `Für $x \\to -\\infty$ und $x \\to \\infty$ geht $\\arctan(x - a)$ gegen $-\\frac{\\pi}{2}$ bzw. $\\frac{\\pi}{2}$: Der Graph nähert sich den waagrechten Asymptoten $y = ${pvLatex(lo)}$ und $y = ${pvLatex(hi)}$.`
  const loP = lo.q.n < 0n ? `\\left(${pvLatex(lo)}\\right)` : pvLatex(lo)

  if (has('mitte')) {
    add(
      valueStep(rng, {
        id: 'mitte',
        title: 'Verschiebung nach oben',
        question: 'Wie groß ist $b$?',
        hint: 'Der Graph liegt zwischen zwei waagrechten Asymptoten; $b$ liegt genau in ihrer Mitte (dort liegt auch der Wendepunkt).',
        explanation: {
          detailed: `${asym} Weil $\\arctan$ symmetrisch um 0 schwankt, liegt $b$ genau in der Mitte: $b = \\frac{1}{2}\\left(${pvLatex(hi)} + ${loP}\\right) = ${pvLatex(b)}$.`,
          short: `$b = \\frac{1}{2}\\left(${pvLatex(hi)} + ${loP}\\right) = ${pvLatex(b)}$`,
        },
        name: 'b',
        value: b,
        modulo: null,
        wrongs: [
          ...rng.shuffle([
            { value: hi, rule: 'fkt-gr-at-asym' },
            { value: lo, rule: 'fkt-gr-at-asym' },
          ]),
          { value: halfH, rule: 'fkt-gr-rest-amp' },
          { value: pv(R(0)), rule: 'fkt-gr-rest-zero' },
        ],
        cards,
      }),
    )
  }

  const distance = pvSub(hi, lo)
  if (has('faktor')) {
    const dir = ratSign(r.q) > 0 ? 'Der Graph steigt, also ist $r$ positiv' : 'Der Graph fällt, also ist $r$ negativ'
    add(
      valueStep(rng, {
        id: 'faktor',
        title: 'Faktor',
        question: 'Wie groß ist $r$?',
        hint: '$\\arctan x$ überstreicht zwischen seinen Asymptoten genau die Höhe $\\pi$ (von $-\\frac{\\pi}{2}$ bis $\\frac{\\pi}{2}$). Der Faktor $r$ streckt diese Höhe; ein Minus spiegelt den Graphen.',
        explanation: {
          detailed: `Die Asymptoten liegen $${pvLatex(hi)} - ${loP} = ${pvLatex(distance)}$ auseinander, bei $\\arctan x$ sind es $\\pi$. Also $\\lvert r\\rvert \\cdot \\pi = ${pvLatex(distance)}$ und $\\lvert r\\rvert = ${pvLatex(pv(ratAbs(r.q)))}$. ${dir}: $r = ${pvLatex(r)}$.`,
          short: `$\\lvert r\\rvert \\cdot \\pi = ${pvLatex(distance)}$, also $\\lvert r\\rvert = ${pvLatex(pv(ratAbs(r.q)))}$, ${ratSign(r.q) > 0 ? 'steigend' : 'fallend'}: $r = ${pvLatex(r)}$`,
        },
        name: 'r',
        value: r,
        modulo: null,
        wrongs: rng.shuffle([
          { value: pvScale(PI, r.q), rule: 'fkt-gr-at-pi' },
          { value: pvScale(r, R(2)), rule: 'fkt-gr-at-half' },
          { value: pvNeg(r), rule: 'fkt-gr-at-sign' },
        ]),
        cards,
      }),
    )
  }

  if (has('verschiebung')) {
    add(
      valueStep(rng, {
        id: 'verschiebung',
        title: 'Verschiebung nach rechts',
        question: 'Wie groß ist $a$?',
        hint: 'Der Wendepunkt von $\\arctan x$ liegt bei $x = 0$. Bei $\\arctan(x - a)$ ist er um $a$ nach rechts verschoben.',
        explanation: {
          detailed: `Der Wendepunkt (Symmetriepunkt) des Graphen liegt in der Mitte zwischen den Asymptoten, bei $\\left(${pvLatex(a)} \\mid ${pvLatex(b)}\\right)$. Bei $\\arctan x$ liegt er bei $x = 0$; $\\arctan(x - a)$ ist um $a$ nach rechts verschoben (für $x = a$ ist das Argument 0). Also $a = ${pvLatex(a)}$${ratSign(a.q) < 0 ? `, die Funktion enthält $\\arctan\\left(x + ${pvLatex(pvNeg(a))}\\right)$` : ''}.`,
          short: `Wendepunkt bei $x = ${pvLatex(a)}$, also $a = ${pvLatex(a)}$`,
        },
        name: 'a',
        value: a,
        modulo: null,
        wrongs: [
          { value: pvNeg(a), rule: 'fkt-gr-at-shift-sign' },
          ...rng.shuffle([
            ...(isZero(b.q) ? [] : [{ value: b, rule: 'fkt-gr-at-swap' }]),
            { value: pv(R(0)), rule: 'fkt-gr-at-none' },
          ]),
        ],
        cards,
      }),
    )
  }

  const rhs = arctanRhs(r, a, b)
  if (has('funktion')) {
    const wrongs = rng.shuffle([
      { rhs: arctanRhs(r, pvNeg(a), b), rule: 'fkt-gr-at-shift-sign' },
      { rhs: arctanRhs(pvScale(PI, r.q), a, b), rule: 'fkt-gr-at-pi' },
      { rhs: arctanRhs(pvScale(r, R(2)), a, b), rule: 'fkt-gr-at-half' },
      { rhs: arctanRhs(pvNeg(r), a, b), rule: 'fkt-gr-at-sign' },
    ]).slice(0, 3)
    const choices: Choice[] = [
      { id: 'richtig', content: `$f(x) = ${rhs}$`, correct: true },
      ...wrongs.map((w, i) => ({ id: `falsch-${i + 1}`, content: `$f(x) = ${w.rhs}$`, correct: false, errorRuleId: w.rule, whyWrong: functionErrorRule(w.rule).why })),
    ]
    steps.push({
      id: 'funktion',
      title: 'Funktion',
      question: 'Wie lautet $f(x)$?',
      choices: rng.shuffle(choices),
      hint: 'Setze $r$, $a$ und $b$ in $f(x) = r\\arctan(x - a) + b$ ein. Achte auf das Vorzeichen in der Klammer.',
      explanation: {
        detailed: `Mit $r = ${pvLatex(r)}$, $a = ${pvLatex(a)}$ und $b = ${pvLatex(b)}$: $f(x) = ${rhs}$. Probe: Für $x = ${pvLatex(a)}$ ist das Argument 0 und $f = b$, der Wendepunkt.`,
        short: `$f(x) = ${rhs}$`,
      },
      established: `f(x) = ${rhs}`,
      cards,
    })
  }

  const parsed = parseLatex(rhs)
  if (!parsed.ok) throw new Error(`Formel nicht lesbar: ${rhs}`)
  const curve = parsed.expr
  const data = { kind: 'arctan' as const, r, a, b, lo, hi }
  const graph = arctanGraph(data, curve)
  const shape = [level, 'arctan', spec.steps.join(','), ratSign(r.q) > 0 ? 'r+' : 'r-', r.q.d === 1n ? (ratEq(ratAbs(r.q), R(1)) ? 'r1' : 'rn') : 'rf', ratSign(a.q) > 0 ? 'a+' : 'a-', isZero(b.q) ? 'b0' : `${ratSign(b.q) > 0 ? 'b+' : 'b-'}${abs(b.q.n) === 1n ? '1' : 'n'}${b.q.d}`].join(':')
  return {
    ref,
    kind: 'arctan',
    form: `ablesen:${shape}`,
    instruction: 'Lies am Graphen ab.',
    note: 'Die gestrichelten Linien sind waagrechte Asymptoten.',
    functionLatex: 'f(x) = r\\arctan(x - a) + b',
    steps,
    cards,
    resultLatex: `f(x) = ${rhs}`,
    resultNote: answers.map((x) => `$${x.name} = ${pvLatex(x.value)}$`).join(', '),
    graph,
    resultGraph: arctanResultGraph(data, graph, curve, spec.steps),
    answers,
    data,
    curve,
  }
}

// ---------------------------------------------------------------- Bilder

// Gitterlinien von from bis to (in Kästchen), Zahlen an jeder m-ten Linie (nicht bei 0), m so, dass Zahlen ≥ minPx auseinander
function ticksAlong(from: number, to: number, step: PV, px: number, minPx: number): GraphTick[] {
  const n = to - from
  const m = [1, 2, 3, 4, 6, 8].find((c) => (c * px) / n >= minPx) ?? 8
  const out: GraphTick[] = []
  for (let i = from; i <= to; i++) {
    const v = pvScale(step, R(i))
    out.push(i !== 0 && i % m === 0 ? { at: pvNum(v), latex: tickLatex(v) } : { at: pvNum(v) })
  }
  return out
}

// x-Ausschnitt: Ablesepunkt p, eine halbe Periode davor, eine Periode dahinter (+ Rand)
function oscGraph(o: Osc, curve: Expr, j1: number, j2: number): GraphFigure {
  const pIdx = gridUnits(o, o.p)
  const left = pIdx - o.k / 2 - j1
  const right = pIdx + o.k + 1 + j2
  const dNum = pvNum(o.d)
  const x0 = left * dNum
  const x1 = right * dNum
  // y: Schritt 1 oder 1/2, die x-Achse immer im Bild
  const halfSteps = o.A.q.d === 2n || o.b.q.d === 2n
  const yStep = pv(halfSteps ? R(1, 2) : R(1))
  const yStepNum = pvNum(yStep)
  const hi = pvNum(o.b) + pvNum(o.A)
  const lo = pvNum(o.b) - pvNum(o.A)
  const yLo = Math.floor(Math.min(0, lo) / yStepNum - 0.6)
  const yHi = Math.ceil(Math.max(0, hi) / yStepNum + 0.6)
  const view: GraphView = { x0, x1, y0: (Math.min(0, lo) / yStepNum - 0.6) * yStepNum, y1: (Math.max(0, hi) / yStepNum + 0.6) * yStepNum }
  const xs = Array.from({ length: 481 }, (_, i) => x0 + ((x1 - x0) * i) / 480)
  const segments = sampleCurve(curve, xs, 1e6)
  return {
    curves: [{ color: 'a', segments, expr: curve }],
    lines: [],
    points: [],
    views: [view],
    caption: `Ein Kästchen ist auf der $x$-Achse $${pvLatex(o.d)}$ breit, auf der $y$-Achse $${heightLatex(yStep)}$ hoch.`,
    ticks: { x: ticksAlong(left, right, o.d, 320, 40), y: ticksAlong(yLo, yHi, yStep, 220, 22).filter((t) => t.at >= view.y0 && t.at <= view.y1) },
  }
}

// Ergebnis: Ruhelage gestrichelt, Amplitude, Periode zwischen zwei Tiefpunkten, Verschiebung von 0 bis zum Ablesepunkt
function oscResultGraph(o: Osc, graph: GraphFigure, curve: Expr, steps: readonly WaveStepId[]): GraphFigure {
  const v = graph.views[0]
  const b = pvNum(o.b)
  const A = pvNum(o.A)
  const T = pvNum(o.T)
  const p = pvNum(o.p)
  const lines: GraphLine[] = []
  const points: GraphPoint[] = []
  const parts: string[] = []
  const inView = (x: number) => x >= v.x0 - 1e-9 && x <= v.x1 + 1e-9
  // Hochpunkte im Bild (cos: p + nT, sin: p + T/4 + nT)
  const firstMax = o.kind === 'cos' ? p : p + T / 4
  const maxima: number[] = []
  const minima: number[] = []
  for (let n = -4; n <= 4; n++) {
    if (inView(firstMax + n * T)) maxima.push(firstMax + n * T)
    if (inView(firstMax + T / 2 + n * T)) minima.push(firstMax + T / 2 + n * T)
  }
  minima.sort((u, w) => u - w)
  // nicht am Rand des Bilds (dort wäre die Linie halb abgeschnitten)
  const inner = maxima.filter((m) => m > v.x0 + (v.x1 - v.x0) * 0.04 && m < v.x1 - (v.x1 - v.x0) * 0.04)
  const has = (id: WaveStepId) => steps.includes(id)
  // die Ruhelage immer (Amplitude und Verschiebung beziehen sich auf sie)
  lines.push({ from: [v.x0, b], to: [v.x1, b], color: 'c', dashed: true, label: 'b', labelAt: [v.x0 + (v.x1 - v.x0) * 0.06, b] })
  parts.push(`gestrichelt die Ruhelage $y = ${heightLatex(o.b)}$`)
  if (has('amplitude') && maxima.length > 0) {
    const m = (inner.length > 0 ? inner : maxima)[(inner.length > 0 ? inner : maxima).length - 1]
    lines.push({ from: [m, b], to: [m, b + A], color: 'b', label: 'A' })
    parts.push(`orange die Amplitude $A = ${heightLatex(o.A)}$`)
  }
  if ((has('periode') || has('kreisfrequenz')) && minima.length >= 2) {
    const [m1, m2] = minima
    lines.push({ from: [m1, b - A], to: [m2, b - A], color: 'r', label: 'T', labelAt: [(m1 + m2) / 2, b - A] })
    parts.push(`violett eine Periode $T = ${pvLatex(o.T)}$ von Tiefpunkt zu Tiefpunkt`)
  } else if ((has('periode') || has('kreisfrequenz')) && maxima.length >= 2) {
    const [m1, m2] = maxima
    lines.push({ from: [m1, b + A], to: [m2, b + A], color: 'r', label: 'T', labelAt: [(m1 + m2) / 2, b + A] })
    parts.push(`violett eine Periode $T = ${pvLatex(o.T)}$ von Hochpunkt zu Hochpunkt`)
  }
  if (has('laufzeit') || has('phase') || has('umrechnen')) {
    // Ablesepunkt; beim Kosinus führt eine gestrichelte Senkrechte vom Hochpunkt auf die Ruhelage, die Verschiebung liegt
    // auf der Ruhelage (oben am Rand wäre kein Platz für ihren Namen)
    const y = o.kind === 'cos' ? b + A : b
    points.push({ at: [p, y], color: 'r' })
    if (o.kind === 'cos') lines.push({ from: [p, y], to: [p, b], color: 'r', dashed: true })
    if (Math.abs(p) > 1e-12) lines.push({ from: [0, b], to: [p, b], color: 'r', label: '\\frac{\\varphi}{\\omega}', labelAt: [p / 2, b] })
    parts.push(`der ${o.kind === 'cos' ? 'Hochpunkt' : 'steigende Durchgang durch die Ruhelage'} bei $x = ${pvLatex(o.p)}$, also $\\frac{\\varphi}{\\omega} = ${pvLatex(o.shift)}$`)
  }
  return {
    ...graph,
    curves: [{ color: 'a', segments: graph.curves[0].segments, expr: curve, label: 'f' }],
    lines,
    points,
    caption: parts.length > 0 ? `Im Bild: ${parts.join(', ')}.` : graph.caption,
  }
}

const QUARTER_PI = pv(R(1, 4), 1)

function arctanGraph(t: { readonly r: PV; readonly a: PV; readonly lo: PV; readonly hi: PV }, curve: Expr): GraphFigure {
  const a = Number(t.a.q.n)
  const left = Math.min(a, 0) - 6
  const right = Math.max(a, 0) + 6
  const lo = pvNum(t.lo)
  const hi = pvNum(t.hi)
  const q = Math.PI / 4
  const yLo = Math.floor(Math.min(0, lo) / q - 0.5)
  const yHi = Math.ceil(Math.max(0, hi) / q + 0.5)
  const view: GraphView = { x0: left - 0.5, x1: right + 0.5, y0: Math.min(0, lo) - q / 2, y1: Math.max(0, hi) + q / 2 }
  const xs = Array.from({ length: 481 }, (_, i) => view.x0 + ((view.x1 - view.x0) * i) / 480)
  const lines: GraphLine[] = [
    { from: [view.x0, lo], to: [view.x1, lo], color: 'muted', dashed: true },
    { from: [view.x0, hi], to: [view.x1, hi], color: 'muted', dashed: true },
  ]
  return {
    curves: [{ color: 'a', segments: sampleCurve(curve, xs, 1e6), expr: curve }],
    lines,
    points: [],
    views: [view],
    caption: 'Ein Kästchen ist auf der $x$-Achse $1$ breit, auf der $y$-Achse $\\frac{\\pi}{4}$ hoch.',
    ticks: { x: ticksAlong(left, right, pv(R(1)), 320, 34), y: ticksAlong(yLo, yHi, QUARTER_PI, 220, 24).filter((tk) => tk.at >= view.y0 && tk.at <= view.y1) },
  }
}

function arctanResultGraph(t: { readonly r: PV; readonly a: PV; readonly b: PV; readonly lo: PV; readonly hi: PV }, graph: GraphFigure, curve: Expr, steps: readonly WaveStepId[]): GraphFigure {
  const v = graph.views[0]
  const a = pvNum(t.a)
  const b = pvNum(t.b)
  const lines: GraphLine[] = [...graph.lines]
  const parts = [`der Wendepunkt $\\left(${pvLatex(t.a)} \\mid ${pvLatex(t.b)}\\right)$ in der Mitte zwischen den Asymptoten`]
  if (steps.includes('faktor')) {
    const x = v.x1 - 1.2
    lines.push({ from: [x, pvNum(t.lo)], to: [x, pvNum(t.hi)], color: 'r', label: '\\lvert r\\rvert\\pi' })
    parts.push(`violett der Abstand der Asymptoten $\\lvert r\\rvert\\pi = ${pvLatex(pvSub(t.hi, t.lo))}$`)
  }
  return {
    ...graph,
    curves: [{ color: 'a', segments: graph.curves[0].segments, expr: curve, label: 'f' }],
    lines,
    points: [{ at: [a, b], color: 'r' }],
    caption: `Im Bild: ${parts.join(', ')}.`,
  }
}
