import type { Explanation } from '../explain/texts.ts'
import { toLatex } from '../expr/print.ts'
import type { Choice, GuidedStep } from '../guided/types.ts'
import type { Rng } from '../random/rng.ts'
import { type Rational, ONE, ZERO, isOne, isZero, ratDiv, ratSign, ratSub } from '../rational.ts'
import { type Analysis, type Layer, type Unit, chainExpr, dirOf, imagePt, layersOf, paramNote, scaled, withConst } from './chain.ts'
import { FUNCTION_ERROR_RULES } from './functionErrorRules.ts'
import { type Pt, MINUS_INF, PLUS_INF, ptEq, ptLatex, ptNum, ptRat, ptSc, ptSideLatex, scOfPt } from './interval.ts'
import { type Sc, ParamError, isRat, scIsZero, scMul, scSign, scSub } from './param.ts'
import { LIMIT_ERROR_RULES } from './limitErrorRules.ts'

// Verhalten am Rand des Definitionsbereichs (M13 Schritt 5a-2a, Klausuraufgabe „Umkehrfunktion“): die Grenzwerte an den
// offenen Rändern, exakt von innen nach außen über die Bausteine der Verkettung (chain.ts) gerechnet, wie man es in der
// Klausur aufschreibt („für x → −∞ geht e^{x} → 0, also 2 + e^{x} → 2 und f(x) → 2“). Gefragt wird paarweise wie in den
// Altklausuren: die beiden äußeren Ränder von D_f und die beiden Seiten einer Definitionslücke. Falsche Antworten: ein
// typischer Fehler an einem Baustein (e^{−∞} als −∞, Vorzeichen am Pol, ln 0⁺ als 0, Verschiebung vergessen …), danach
// richtig weitergerechnet; ein Fehler gilt an beiden Rändern zugleich (derselbe Denkfehler) oder nur an einem.
// Seit M13 Schritt 5a-2b auch mit Parameter (a/(1 + e^{−x}) → a, ln(a − x) am Rand a): Grenzen und Grenzwerte enthalten
// ihn, Vorzeichen gelten für alle Werte des Parameters (sonst keine Aufgabe).

// Annäherung: Wert (Zahl oder ±∞) und Seite, von der er erreicht wird (1: von oben bzw. von rechts, −1: von unten bzw. von
// links); bei ±∞ zählt die Seite nicht
export type Lim = { readonly pt: Pt; readonly side: 1 | -1 }

// Ein offener Rand: x geht gegen x.pt (von der Seite x.side), f(x) gegen limit
export type Edge = { readonly x: Lim; readonly limit: Lim }

// Zwei Ränder, nach denen gemeinsam gefragt wird: die äußeren Ränder von D_f bzw. die beiden Seiten einer Lücke
export type EdgePair = { readonly kind: 'outer' | 'gap'; readonly edges: readonly [Edge, Edge] }

const inf = (sign: number): Lim => ({ pt: sign > 0 ? PLUS_INF : MINUS_INF, side: 1 })
const at = (r: Rational, side: 1 | -1 = 1): Lim => ({ pt: ptRat(r), side })
const isZeroPt = (p: Pt) => p.kind === 'rat' && isZero(p.r)
const sameLim = (a: Lim, b: Lim) => ptEq(a.pt, b.pt)

// Die Ränder von D_f, paarweise; null, wenn ein Rand dazugehört (dort ein Wert statt eines Grenzwerts)
export function edgePairs(a: Analysis): EdgePair[] | null {
  const lo = (p: Analysis['pieces'][number]): Edge => ({
    x: { pt: p.x.lo, side: 1 },
    limit: p.dir > 0 ? { pt: p.y.lo, side: 1 } : { pt: p.y.hi, side: -1 },
  })
  const hi = (p: Analysis['pieces'][number]): Edge => ({
    x: { pt: p.x.hi, side: -1 },
    limit: p.dir > 0 ? { pt: p.y.hi, side: -1 } : { pt: p.y.lo, side: 1 },
  })
  const pieces = a.pieces
  if (pieces.length === 0 || pieces.some((p) => p.x.loIn || p.x.hiIn)) return null
  const out: EdgePair[] = [{ kind: 'outer', edges: [lo(pieces[0]), hi(pieces.at(-1)!)] }]
  for (let k = 0; k + 1 < pieces.length; k++) out.push({ kind: 'gap', edges: [hi(pieces[k]), lo(pieces[k + 1])] })
  return out
}

// ---------------------------------------------------------------- von innen nach außen

function stepLayer(l: Layer, cur: Lim): Lim | null {
  const p = cur.pt
  if (p.kind === 'inf') {
    const out = imagePt(l, p, 1)
    if (!out) return null
    // aus ±∞ wird eine Zahl: e^{−∞} → 0 von oben, c/(±∞) → 0 mit dem Vorzeichen von c · (±1)
    if (out.kind !== 'inf' && l.kind === 'recip') return { pt: out, side: (scSign(l.c) * p.sign) as 1 | -1 }
    return { pt: out, side: 1 }
  }
  if (l.kind === 'recip' && isZeroPt(p)) return inf(scSign(l.c) * cur.side)
  if ((l.kind === 'ln' || l.kind === 'sqrt') && isZeroPt(p)) {
    if (cur.side < 0) return null
    return l.kind === 'ln' ? inf(-1) : at(ZERO, 1)
  }
  if (l.kind === 'ln' && ptNum(p) <= 0) return null
  if (l.kind === 'sqrt' && ptNum(p) < 0) return null
  if (l.kind === 'square' && l.branch * ptNum(p) < 0) return null
  const out = imagePt(l, p, cur.side)
  if (!out) return null
  return { pt: out, side: (cur.side * dirOf(l)) as 1 | -1 }
}

function stepUnit(u: Unit, cur: Lim): Lim | null {
  let v: Lim | null = cur
  try {
    for (const l of layersOf(u)) {
      v = stepLayer(l, v)
      if (!v) return null
    }
  } catch (e) {
    // mit Parameter: Vorzeichen hängt vom Wert ab
    if (e instanceof ParamError) return null
    throw e
  }
  return v
}

// Werte von innen nach außen: trace[k] geht in Baustein k hinein, trace[n] ist der Grenzwert von f; null, wenn unterwegs
// etwas nicht definiert ist
export function edgeTrace(units: readonly Unit[], x: Lim, from = 0): Lim[] | null {
  const trace: Lim[] = [x]
  for (let k = from; k < units.length; k++) {
    const next = stepUnit(units[k], trace.at(-1)!)
    if (!next) return null
    trace.push(next)
  }
  return trace
}

// ---------------------------------------------------------------- typische Fehler an einem Baustein

type Fault = { readonly key: string; readonly rule: string; readonly out: Lim }

function unitFaults(units: readonly Unit[], k: number, inp: Lim, out: Lim): Fault[] {
  const u = units[k]
  const p = inp.pt
  const res: Fault[] = []
  const add = (rule: string, value: Lim, variant = '') => res.push({ key: `${k}:${rule}:${variant}`, rule, out: value })
  switch (u.kind) {
    case 'lin': {
      // ein Minus davor übersehen: −2 · ∞ als +∞, 5 − x für x → −∞ als −∞
      if (p.kind === 'inf' && scSign(u.a) < 0) add('fkt-edge-factor-sign', inf(p.sign))
      // ganz außen: die Zahl vergessen, um die f verschoben ist
      const value = scOfPt(out.pt)
      if (k === units.length - 1 && !(isRat(u.b) && isZero(u.b)) && value) {
        if (out.pt.kind === 'rat' && isRat(u.b)) add('fkt-edge-shift', at(ratSub(out.pt.r, u.b), out.side))
        else {
          const shifted = shiftedPt(value, u.b)
          if (shifted) add('fkt-edge-shift', { pt: shifted, side: out.side })
        }
      }
      break
    }
    case 'exp':
      if (p.kind === 'inf' && p.sign < 0) {
        add('lim-exp-minus-infinity', inf(-1), 'minus')
        add('lim-exp-minus-infinity', at(ONE), 'eins')
        add('fkt-edge-exp-dir', inf(1))
      }
      if (p.kind === 'inf' && p.sign > 0) add('fkt-edge-exp-dir', at(ZERO, 1))
      if (isZeroPt(p)) add('lim-exp-zero', at(ZERO, 1))
      break
    case 'ln':
      if (isZeroPt(p)) {
        add('fkt-edge-ln-zero', at(ZERO, 1), 'null')
        add('fkt-edge-ln-zero', inf(1), 'plus')
      }
      if (p.kind === 'rat' && isOne(p.r)) add('lim-ln-one', at(ONE))
      break
    case 'recip':
      if (isZeroPt(p)) {
        add('lim-side-sign', inf(-scSign(u.c) * inp.side))
        // im Exponenten: e^{c/0} als e^0 (Exponent gegen 0 statt ±∞)
        add(units[k + 1]?.kind === 'exp' ? 'lim-exp-exponent-zero' : 'lim-c-over-zero', at(ZERO, 1))
      }
      if (p.kind === 'inf') add('fkt-edge-recip-inf', inf(scSign(u.c) * p.sign))
      break
    case 'mob':
      if (p.kind === 'inf') {
        if (!isOne(ratDiv(u.a, u.c))) add('lim-inf-over-inf-one', at(ONE))
        // Wachstum falsch verglichen: Nenner „gewinnt“ (gegen 0) bzw. Zähler „gewinnt“ (unendlich mit dem Vorzeichen, das der
        // Bruch für große |u| hat, also dem von a/c; Befund der unabhängigen Prüfung)
        add('lim-growth-order', at(ZERO), 'nenner')
        add('lim-growth-order', inf(ratSign(ratDiv(u.a, u.c))), 'zaehler')
      } else if (out.pt.kind === 'inf') {
        add('lim-side-sign', inf(-out.pt.sign))
        add('lim-c-over-zero', at(ZERO))
      }
      break
    default:
      break
  }
  return res
}

// Wert ohne die Verschiebung b (mit Parameter); null, wenn keine Zahl der Form aus param.ts herauskommt
function shiftedPt(value: Sc, b: Sc): Pt | null {
  try {
    return ptSc(scSub(value, b))
  } catch (e) {
    if (e instanceof ParamError) return null
    throw e
  }
}

// Grenzwert an einem Rand mit jedem typischen Fehler (Schlüssel → falscher Grenzwert, null: danach nicht definiert)
function faultyLimits(units: readonly Unit[], trace: readonly Lim[]): Map<string, { rule: string; value: Lim | null }> {
  const out = new Map<string, { rule: string; value: Lim | null }>()
  for (let k = 0; k < units.length; k++) {
    for (const f of unitFaults(units, k, trace[k], trace[k + 1])) {
      const rest = edgeTrace(units, f.out, k + 1)
      out.set(f.key, { rule: f.rule, value: rest ? rest.at(-1)! : null })
    }
  }
  return out
}

// Wie typisch ein Fehler an dieser Stelle ist (3 sehr typisch); die typischsten kommen zuerst in die Antworten
const WEIGHT: Readonly<Record<string, number>> = {
  'lim-side-sign': 3,
  'fkt-edge-shift': 3,
  'lim-exp-minus-infinity': 3,
  'fkt-edge-ln-zero': 3,
  'fkt-edge-exp-dir': 3,
  'lim-inf-over-inf-one': 3,
  'lim-exp-exponent-zero': 3,
  'lim-c-over-zero': 2,
  'fkt-edge-factor-sign': 2,
  'lim-exp-zero': 2,
  'lim-ln-one': 2,
  'fkt-edge-recip-inf': 1,
  'lim-growth-order': 1,
}

// Lernkarten zu den Fehlern aus „Grenzwerte“ (ein Test prüft, dass die Karte den Fehler nennt)
export const LIMIT_RULE_CARDS: Readonly<Record<string, string>> = {
  'lim-side-sign': 'lim-einseitig',
  'lim-c-over-zero': 'lim-einseitig',
  'lim-exp-minus-infinity': 'lim-einseitig',
  'lim-exp-exponent-zero': 'lim-einseitig',
  'lim-exp-zero': 'lim-einsetzen',
  'lim-ln-one': 'lim-einsetzen',
  'lim-inf-over-inf-one': 'lim-unendlich',
  'lim-growth-order': 'lim-unendlich',
}

export const EDGE_CARD = 'fkt-rand'

export function edgeRuleWhy(rule: string): Explanation {
  const found = FUNCTION_ERROR_RULES.find((r) => r.id === rule) ?? LIMIT_ERROR_RULES.find((r) => r.id === rule)
  if (!found) throw new Error(`Unbekannte Fehlerregel: ${rule}`)
  return found.why
}

// ---------------------------------------------------------------- Schreibweise

// Stelle mit Seite: 3^{-}, \left(\ln 2\right)^{+}, \left(-2\right)^{-}; ±∞ ohne Seite
export const edgePointLatex = (x: Lim): string => ptSideLatex(x.pt, x.side)

const limitLatex = (e: Edge, value: Pt) => `\\lim_{x \\to ${edgePointLatex(e.x)}} f(x) = ${ptLatex(value)}`
export const pairLatex = (pair: EdgePair, values: readonly [Pt, Pt]) => `${limitLatex(pair.edges[0], values[0])},\\quad ${limitLatex(pair.edges[1], values[1])}`

// Rechenweg an einem Rand in Worten: von innen nach außen jeder sichtbare Teil mit seinem Grenzwert
function traceText(units: readonly Unit[], edge: Edge, trace: readonly Lim[]): string {
  const n = units.length
  const parts: string[] = []
  // 0 mit Seite zeigen, wo die Seite zählt (vor einem Kehrwert oder Logarithmus)
  const valueOf = (v: Lim, next: Unit) => (isZeroPt(v.pt) && (next.kind === 'recip' || next.kind === 'ln') ? `0^{${v.side < 0 ? '-' : '+'}}` : ptLatex(v.pt))
  let reason = ''
  // Hinweis auf den Parameter, wo sein Vorzeichen über den Grenzwert entscheidet (−k · ∞, a/0⁺; M13 Schritt 5a-2b)
  const noteOf = (j: number) => {
    const before = trace[j]?.pt
    const unit = units[j]
    if (!before || !unit) return ''
    const decides = (unit.kind === 'lin' && before.kind === 'inf') || (unit.kind === 'recip' && isZeroPt(before))
    return decides ? paramNote(unit) : ''
  }
  for (let k = 0; k < n; k++) {
    const u = units[k]
    const prev = units[k - 1]
    const inner = chainExpr(units.slice(0, k))
    if (prev?.kind === 'recip' && u.kind === 'lin') {
      // ein Kehrwert mit einem Faktor danach steht in f als ein Bruch (2 · 3/(x − 1) = 6/(x − 1)): der ganze Bruch, ohne die Zahl
      // dazu (mit ihr ist es f selbst)
      const frac = chainExpr([...units.slice(0, k - 1), { kind: 'recip', c: scMul(prev.c, u.a) }])
      const value = stepLayer({ kind: 'lin', a: u.a, b: ZERO }, trace[k])
      if (!scIsZero(u.b) && value) parts.push(`$${toLatex(frac)} \\to ${ptLatex(value.pt)}$${noteOf(k - 1)}`)
    } else if (k > 0) {
      // x selbst nicht
      parts.push(`$${toLatex(inner)} \\to ${valueOf(trace[k], u)}$${noteOf(k - 1)}`)
    }
    // Bruch-Baustein an seinem Pol: der Nenner mit seiner Seite; für ±∞ der Grund
    if (u.kind === 'mob' && trace[k + 1].pt.kind === 'inf' && trace[k].pt.kind !== 'inf') {
      const den = stepLayer({ kind: 'lin', a: u.c, b: u.d }, trace[k])
      if (den) parts.push(`$${toLatex(withConst(scaled(u.c, inner), u.d))} \\to 0^{${den.side < 0 ? '-' : '+'}}$`)
    }
    if (u.kind === 'mob' && trace[k].pt.kind === 'inf') reason = ` (Zähler und Nenner durch $${toLatex(inner)}$ teilen: Es bleibt $${ptLatex(ptRat(ratDiv(u.a, u.c)))}$${k === n - 1 ? '' : ' für den Bruch'})`
  }
  const side = edge.x.pt.kind === 'inf' ? '' : ` (${edge.x.side < 0 ? 'links' : 'rechts'} von $${ptLatex(edge.x.pt)}$)`
  const head = `Für $x \\to ${edgePointLatex(edge.x)}$${side}`
  const result = `$f(x) \\to ${ptLatex(trace[n].pt)}$${reason}${noteOf(n - 1)}`
  return parts.length === 0 ? `${head} geht ${result}.` : `${head}: ${parts.join(', ')}, also ${result}.`
}

// ---------------------------------------------------------------- Fragen

type Wrong = { readonly values: readonly [Pt, Pt]; readonly rule: string; readonly weight: number; readonly both: boolean }

function pairWrongs(units: readonly Unit[], traces: readonly [readonly Lim[], readonly Lim[]]): Wrong[] {
  const correct = [traces[0].at(-1)!, traces[1].at(-1)!] as const
  const faults = [faultyLimits(units, traces[0]), faultyLimits(units, traces[1])] as const
  const keys = [...new Set([...faults[0].keys(), ...faults[1].keys()])]
  const out: Wrong[] = []
  const push = (a: Lim | null | undefined, b: Lim | null | undefined, rule: string, both: boolean) => {
    if (a === null || b === null || a === undefined || b === undefined) return
    if (sameLim(a, correct[0]) && sameLim(b, correct[1])) return
    out.push({ values: [a.pt, b.pt], rule, weight: WEIGHT[rule] ?? 1, both })
  }
  for (const key of keys) {
    const fa = faults[0].get(key)
    const fb = faults[1].get(key)
    const rule = (fa ?? fb)!.rule
    // derselbe Denkfehler an beiden Rändern, dann an je einem
    push(fa ? fa.value : correct[0], fb ? fb.value : correct[1], rule, true)
    if (fa && fb) {
      push(fa.value, correct[1], rule, false)
      push(correct[0], fb.value, rule, false)
    }
  }
  // typischste zuerst, bei gleichem Gewicht derselbe Fehler an beiden Rändern vor einem allein
  return out.sort((x, y) => y.weight - x.weight || Number(y.both) - Number(x.both))
}

// verschiedene typische Fehler zuerst, dann dieselben an anderer Stelle; höchstens drei
function pickWrongs(wrongs: readonly Wrong[], correct: string, pair: EdgePair): { content: string; rule: string }[] {
  const seen = new Set([correct])
  const contentOf = (w: Wrong) => `$${pairLatex(pair, w.values)}$`
  const firsts = wrongs.filter((w, i) => wrongs.findIndex((v) => v.rule === w.rule) === i)
  const out: { content: string; rule: string }[] = []
  for (const w of [...firsts, ...wrongs.filter((w) => !firsts.includes(w))]) {
    const content = contentOf(w)
    if (seen.has(content) || out.length >= 3) continue
    seen.add(content)
    out.push({ content, rule: w.rule })
  }
  return out
}

function questionOf(pair: EdgePair, outerInfinite: boolean): string {
  if (pair.kind === 'gap') return 'Wohin geht $f(x)$ an der Definitionslücke, links und rechts davon?'
  return outerInfinite ? 'Wohin geht $f(x)$ für $x \\to -\\infty$ und für $x \\to \\infty$?' : 'Wohin geht $f(x)$ am linken und am rechten Rand von $D_f$?'
}

export type EdgeStepsResult = { readonly pairs: readonly EdgePair[]; readonly steps: readonly GuidedStep[] }

// Fragen zum Verhalten an den Rändern: je Paar eine Frage (Ids „rand“, „luecke“, „luecke-2“ …); null, wenn ein Rand
// dazugehört oder die Rechnung von innen nach außen nicht zur Untersuchung der Bereiche passt (dann eine andere Funktion)
export function edgeSteps(rng: Rng, units: readonly Unit[], a: Analysis): EdgeStepsResult | null {
  const pairs = edgePairs(a)
  if (!pairs) return null
  const steps: GuidedStep[] = []
  let gaps = 0
  for (const pair of pairs) {
    const traces = pair.edges.map((e) => edgeTrace(units, e.x))
    if (traces.some((t) => !t)) return null
    const [ta, tb] = traces as [Lim[], Lim[]]
    // Gegenprobe: gleiche Grenzwerte wie die Untersuchung von Definitions- und Wertebereich
    if (!sameLim(ta.at(-1)!, pair.edges[0].limit) || !sameLim(tb.at(-1)!, pair.edges[1].limit)) return null
    const values = [ta.at(-1)!.pt, tb.at(-1)!.pt] as const
    const correct = `$${pairLatex(pair, values)}$`
    const wrongs = pickWrongs(pairWrongs(units, [ta, tb]), correct, pair)
    const choices: Choice[] = [
      { id: 'richtig', content: correct, correct: true },
      ...wrongs.map((w, i) => ({ id: `falsch-${i + 1}`, content: w.content, correct: false, errorRuleId: w.rule, whyWrong: edgeRuleWhy(w.rule) })),
    ]
    const outerInfinite = pair.edges.every((e) => e.x.pt.kind === 'inf')
    const id = pair.kind === 'outer' ? 'rand' : gaps++ === 0 ? 'luecke' : `luecke-${gaps}`
    const cards = [EDGE_CARD, ...new Set(wrongs.flatMap((w) => (LIMIT_RULE_CARDS[w.rule] ? [LIMIT_RULE_CARDS[w.rule]] : [])))]
    steps.push({
      id,
      title: pair.kind === 'outer' ? 'Verhalten an den Rändern' : 'Verhalten an der Lücke',
      question: questionOf(pair, outerInfinite),
      choices: rng.shuffle(choices),
      hint: 'Gehe von innen nach außen: Wohin geht der innerste Teil, wohin dann der nächste? Geht ein Nenner gegen 0, entscheidet sein Vorzeichen über $+\\infty$ oder $-\\infty$.',
      explanation: { detailed: `${traceText(units, pair.edges[0], ta)} ${traceText(units, pair.edges[1], tb)}`, short: correct },
      established: [pairLatex(pair, values)],
      cards,
    })
  }
  return { pairs, steps }
}
