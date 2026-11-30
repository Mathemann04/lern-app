import type { Explanation } from '../explain/texts.ts'
import type { Choice, GuidedStep, GuidedTaskBase } from '../guided/types.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, ZERO, isZero, rat, ratAbs, ratAdd, ratDiv, ratEq, ratMul, ratNeg, ratSign, ratSub, ratToNumber } from '../rational.ts'
import { type Level, type TaskRef, seedBlock } from '../tasks/taskNumber.ts'
import { mechErrorRule } from './errorRules.ts'
import { NOUN_BALKEN, withCutStep } from './lagerFrei.ts'
import { type BeamFigure, beamFigure } from './figure.ts'
import { type MechAnswer, type MechFollow, UNIT_KN, UNIT_KNM, freeWrongs } from './free.ts'
import { type MistakeValue, type StaticsMistake, mistakeCaption, mistakeRng, pickMistake } from './mistake.ts'
import {
  type Beam,
  type ForceLoad,
  type Load,
  type LineLoad,
  type PointName,
  type Reactions,
  type Supports,
  actionOf,
  isHalf,
  isQuarter,
  kN,
  kNm,
  lineResultant,
  meter,
  momentAbout,
  numTex,
  solve,
  unknownNames,
} from './model.ts'

// Tätigkeit „Lagerkräfte“ (M11 Schritt 1a, docs/PLAN-M11.md): Balken auf Fest- und Loslager oder eingespannt, mit
// Einzelkräften (auch schräg mit Steigungsdreieck), Einzelmomenten und Streckenlasten. Stufe 1: eine Lagerkraft mit einer
// Gleichung (Loslagerkraft oder senkrechte Festlagerkraft bzw. Einspannmoment); Stufe 2: alle Lagerkräfte, vorher schätzen;
// Stufe 3: dazu Momentenpunkt wählen und Probe, Lasten gemischt. Erst die Form (Lager, Lage und Richtung der Lasten), dann
// die Beträge: Für eine Form werden so lange Beträge gezogen, bis alles ohne Taschenrechner aufgeht (Ergebnisse Vielfache
// von 1/4, in Stufe 1 von 1/2). So sind alle Formen gleich oft dran, nicht nur die mit bequemen Zahlen.

export const LAGER_BLOCK_IDS = ['einzelkraft', 'einzelmoment', 'streckenlast', 'einspannung'] as const
export type LagerBlock = (typeof LAGER_BLOCK_IDS)[number]
const isLagerBlock = (id: string): id is LagerBlock => (LAGER_BLOCK_IDS as readonly string[]).includes(id)

// Gesuchte Größe der Momentengleichung: Loslagerkraft, senkrechte Festlagerkraft (nur Stufe 1) oder Einspannmoment
export type LagerTarget = 'los' | 'fest' | 'einspannung'

export type MechTask = GuidedTaskBase & {
  readonly target: { readonly kind: LagerTarget; readonly name: string; readonly value: Rational }
  readonly statics: BeamFigure
  readonly resultStatics: BeamFigure
  readonly beam: Beam
  readonly reactions: Reactions
  readonly blocks: readonly LagerBlock[]
  readonly form: string
  // freier Modus (Schritt 1b-2a): die gesuchten Größen zum Eintippen
  readonly answers: readonly MechAnswer[]
}

// ---------------------------------------------------------------- Bausteine einer Nummer

function mainOf(ref: TaskRef): { readonly main: LagerBlock; readonly s: number } {
  const own = seedBlock(ref.seed)
  if (own && isLagerBlock(own.block)) return { main: own.block, s: own.s }
  return { main: 'einzelkraft', s: ref.seed }
}

// Bausteine einer Aufgabe, ohne sie zu bauen: der Baustein der Nummer und in Stufe 2 und 3 manchmal weitere
export function lagerTaskBlocks(ref: TaskRef): readonly LagerBlock[] {
  const { main, s } = mainOf(ref)
  const rng = createRng(`tm-lager-extra:${ref.level}:${main}:${s}`)
  const others = LAGER_BLOCK_IDS.filter((b) => b !== main)
  if (ref.level === 1) return [main]
  if (ref.level === 2) return rng.chance(0.4) ? [main, rng.pick(others)] : [main]
  if (!rng.chance(0.85)) return [main]
  const shuffled = rng.shuffle(others)
  return [main, ...shuffled.slice(0, rng.chance(0.4) ? 2 : 1)]
}

// ---------------------------------------------------------------- Balken erzeugen

const r = (n: number) => rat(n)

function freePositions(rng: Rng, from: number, to: number, taken: Set<number>, count: number): number[] {
  const all: number[] = []
  for (let x = from; x <= to; x++) if (!taken.has(x)) all.push(x)
  return rng.shuffle(all).slice(0, count)
}

// geo: Form (Lager, Lage, Art und Richtung der Lasten), mag: Beträge
function genBeam(geo: Rng, mag: Rng, level: Level, ing: ReadonlySet<LagerBlock>, main: LagerBlock): Beam {
  const rng = geo
  const cant = ing.has('einspannung')
  // kurze Kragträger seltener (dort gibt es nur wenige Formen)
  const length = cant ? rng.pick([3, 4, 4, 5, 5, 6, 6]) : rng.int(4, 6)
  let supports: Supports
  // Punkte der Lager (Lasten nicht direkt darauf)
  const taken = new Set<number>()
  if (cant) {
    const left = rng.chance(0.5)
    const at = left ? 0 : length
    const free = left ? length : 0
    supports = { kind: 'einspannung', name: left ? 'A' : 'B', x: r(at), free: { name: left ? 'B' : 'A', x: r(free) } }
    taken.add(at)
  } else {
    let xa = 0
    let xb = length
    // Kragarm (Überstand) an einem Ende, in Stufe 1 seltener
    if (rng.chance(level === 3 ? 0.5 : level === 2 ? 0.3 : 0.25)) {
      const over = rng.int(1, 2)
      if (rng.chance(0.65)) xb = length - over
      else xa = over
    }
    const festLeft = rng.chance(level === 1 ? 0.5 : 0.65)
    const a = { name: 'A' as PointName, x: r(xa) }
    const b = { name: 'B' as PointName, x: r(xb) }
    supports = festLeft ? { kind: 'festlos', fest: a, los: b } : { kind: 'festlos', fest: b, los: a }
    taken.add(xa)
    taken.add(xb)
  }
  const loads: Load[] = []
  const pointTaken = new Set(taken)
  let forceNo = 1
  const nextForceName = () => `F_${forceNo++}`
  // Streckenlast
  if (ing.has('streckenlast')) {
    const tri = level >= 2 && rng.chance(0.45) && length >= 3
    if (tri) {
      const len = length >= 6 && rng.chance(0.3) ? 6 : 3
      const x1 = rng.int(0, length - len)
      const q0 = len === 3 ? mag.pick([2, 4]) : mag.int(1, 3)
      loads.push({ kind: 'line', name: 'q_0', x1: r(x1), x2: r(x1 + len), q0: r(q0), shape: rng.chance(0.5) ? 'rise' : 'fall' })
    } else {
      const len = level === 1 && rng.chance(0.15) ? length : rng.int(2, length)
      const x1 = rng.int(0, length - len)
      loads.push({ kind: 'line', name: 'q_0', x1: r(x1), x2: r(x1 + len), q0: r(mag.int(1, 4)), shape: 'rect' })
    }
  }
  // Einzelmoment
  if (ing.has('einzelmoment')) {
    const x = rng.int(0, length)
    const m = mag.int(2, 12) * (rng.chance(0.5) ? 1 : -1)
    loads.push({ kind: 'moment', name: 'M_0', x: r(x), m: r(m) })
    // keine Kraft an derselben Stelle (Bild und Namen lägen übereinander)
    pointTaken.add(x)
  }
  // schräge Kraft mit Steigungsdreieck
  if (ing.has('einzelkraft') && level >= 2) {
    const [x] = freePositions(rng, 0, length, pointTaken, 1)
    if (x !== undefined) {
      const k = mag.int(1, 2)
      const [h, v] = rng.pick([
        [3, 4],
        [4, 3],
      ])
      // Das Ende des Pfeils (mit Namen und Steigungsdreieck) liegt gegenüber der Richtung: dort soll Balken sein und die
      // nächste Stelle frei bleiben, sonst stoßen die Namen im Bild aneinander
      const fits = (d: number) => x - d >= 0 && x - d <= length && !pointTaken.has(x - d)
      const first = rng.chance(0.5) ? 1 : -1
      const dir = fits(first) || !fits(-first) ? first : -first
      pointTaken.add(x)
      if (x - dir >= 0 && x - dir <= length) pointTaken.add(x - dir)
      loads.push({ kind: 'force', name: '', x: r(x), fx: r(dir * h * k), fy: r(-v * k), slope: { h, v, magnitude: r(5 * k) } })
    }
  }
  // senkrechte Einzelkräfte als Handwerkszeug
  let vertical = 0
  if (level === 1) {
    if (main === 'einzelkraft') vertical = rng.int(1, 2)
    else if (main === 'einspannung') vertical = rng.pick([1, 1, 2, 2, 3])
    else vertical = rng.chance(0.5) ? 1 : 0
  } else {
    const total = level === 2 ? rng.int(2, 3) : rng.int(2, 4)
    vertical = Math.max(main === 'einzelkraft' || main === 'einspannung' ? 1 : 0, total - loads.length)
  }
  // nie alle freien Stellen belegt (sonst gibt es bei kurzen Balken nur eine Form)
  const free = freePositions(rng, 0, length, pointTaken, length + 1).length
  vertical = Math.min(vertical, Math.max(1, free - 1))
  // manchmal zieht eine Kraft nach oben (Drehsinn umgekehrt)
  for (const x of freePositions(rng, 0, length, pointTaken, vertical)) {
    pointTaken.add(x)
    const up = rng.chance(level === 1 ? 0.15 : 0.2)
    loads.push({ kind: 'force', name: '', x: r(x), fx: ZERO, fy: r((up ? 1 : -1) * mag.int(1, 8)), slope: undefined })
  }
  // Namen der Kräfte von links nach rechts
  const sorted = [...loads].sort((p, q) => ratToNumber(posOf(p)) - ratToNumber(posOf(q)))
  const named = sorted.map((l) => (l.kind === 'force' ? { ...l, name: nextForceName() } : l))
  return { length: r(length), supports, loads: named }
}

const posOf = (l: Load) => (l.kind === 'line' ? l.x1 : l.x)

// ---------------------------------------------------------------- Gleichungen als Liste von Gliedern
// (auch für die Spielwiese, playground.ts: dieselbe Schreibweise wie in den Aufgaben)

// Glied einer Momentengleichung: Unbekannte mit Faktor, Produkt Hebelarm mal Kraft, Moment oder Zahl
export type Term =
  | { readonly kind: 'unknown'; readonly coef: Rational; readonly name: string }
  | { readonly kind: 'product'; readonly sign: 1 | -1; readonly a: Rational; readonly b: Rational }
  | { readonly kind: 'value'; readonly value: Rational }

const termValue = (t: Term): Rational => (t.kind === 'product' ? ratMul(ratMul(t.a, t.b), r(t.sign)) : t.kind === 'value' ? t.value : ZERO)

function termTex(t: Term, first: boolean): string {
  if (t.kind === 'unknown') {
    const neg = ratSign(t.coef) < 0
    const abs = ratAbs(t.coef)
    const body = ratEq(abs, r(1)) ? t.name : `${numTex(abs)}\\,${t.name}`
    return neg ? (first ? `-${body}` : ` - ${body}`) : first ? body : ` + ${body}`
  }
  if (t.kind === 'product') {
    const body = `${numTex(t.a)}\\cdot ${numTex(t.b)}`
    return t.sign < 0 ? (first ? `-${body}` : ` - ${body}`) : first ? body : ` + ${body}`
  }
  const neg = ratSign(t.value) < 0
  const body = numTex(ratAbs(t.value))
  return neg ? (first ? `-${body}` : ` - ${body}`) : first ? body : ` + ${body}`
}

export const eqTex = (terms: readonly Term[]) => (terms.length === 0 ? '0 = 0' : `${terms.map((t, i) => termTex(t, i === 0)).join('')} = 0`)

// Glied einer Last in der Momentengleichung um x_p (Streckenlast mit Ersatzkraft); null: Hebelarm null
function loadTerm(load: Load, xp: Rational): Term | null {
  if (load.kind === 'moment') return { kind: 'value', value: load.m }
  const a = actionOf(load)
  const lever = ratSub(a.x, xp)
  const contribution = ratMul(lever, a.fy)
  if (isZero(contribution)) return null
  return { kind: 'product', sign: ratSign(contribution) < 0 ? -1 : 1, a: ratAbs(lever), b: ratAbs(a.fy) }
}

export type MomentEq = {
  readonly terms: readonly Term[]
  // Last zu jedem Glied (null bei der Unbekannten)
  readonly sources: readonly (Load | null)[]
  readonly unknown: Term & { kind: 'unknown' }
  // Momentenpunkt und der andere Lagerpunkt (Namen und Lage)
  readonly about: { readonly name: PointName; readonly x: Rational }
  readonly other: { readonly name: PointName; readonly x: Rational }
}

// Momentengleichung um den Punkt, durch den die nicht gesuchten Unbekannten gehen: für die Loslagerkraft um das
// Festlager, für die senkrechte Festlagerkraft um das Loslager (F_Ax liegt auf der Balkenachse), bei der Einspannung um sie
export function momentEquation(beam: Beam, target: LagerTarget): MomentEq {
  const s = beam.supports
  const about = s.kind === 'einspannung' ? { name: s.name, x: s.x } : target === 'fest' ? s.los : s.fest
  const other = s.kind === 'einspannung' ? s.free : target === 'fest' ? s.fest : s.los
  const xp = about.x
  const unknown =
    s.kind === 'einspannung'
      ? { kind: 'unknown' as const, coef: r(1), name: `M_${s.name}` }
      : target === 'fest'
        ? { kind: 'unknown' as const, coef: ratSub(s.fest.x, s.los.x), name: `F_{${s.fest.name}y}` }
        : { kind: 'unknown' as const, coef: ratSub(s.los.x, s.fest.x), name: `F_${s.los.name}` }
  const terms: Term[] = [unknown]
  const sources: (Load | null)[] = [null]
  for (const l of beam.loads) {
    const t = loadTerm(l, xp)
    if (!t) continue
    terms.push(t)
    sources.push(l)
  }
  return { terms, sources, unknown, about, other }
}

// Wert der Unbekannten aus einer Gleichung (null, wenn sie fehlt)
export function solveEq(terms: readonly Term[]): Rational | null {
  const u = terms.find((t) => t.kind === 'unknown')
  if (!u || u.kind !== 'unknown' || isZero(u.coef)) return null
  const rest = terms.reduce((acc, t) => ratAdd(acc, termValue(t)), ZERO)
  return ratNeg(ratDiv(rest, u.coef))
}

// ---------------------------------------------------------------- Bausteine der Schritte

const T = String.raw
const choice = (id: string, content: string, correct: boolean, rule?: string, why?: Explanation): Choice =>
  rule ? { id, content, correct, errorRuleId: rule, whyWrong: why ?? mechErrorRule(rule).why } : { id, content, correct }

// how: was falsch gemacht wurde, als Nebensatz nach „Wer“ (Erklärung von „Typischen Fehler zeigen“, Schritt 1b-2b);
// load: Nummer der Last in beam.loads, bei der der Fehler passiert
type Wrong = { readonly content: string; readonly rule: string; readonly why?: Explanation; readonly value?: Rational; readonly how?: string; readonly load?: number }

// richtige Antwort und bis zu drei falsche, ohne doppelte; null, wenn weniger als drei Antworten zusammenkommen
function options(rng: Rng, correct: string, wrongs: readonly Wrong[], correctValue?: Rational, max = 3): Choice[] | null {
  const seen = new Set([correct])
  const picked: Wrong[] = []
  for (const w of wrongs) {
    if (seen.has(w.content)) continue
    if (correctValue && w.value && ratEq(w.value, correctValue)) continue
    // Werte, die nie richtig sein können (die Ergebnisse sind Vielfache von 1/4), verriete schon ihre Form
    if (correctValue && w.value && !isQuarter(w.value)) continue
    seen.add(w.content)
    picked.push(w)
    if (picked.length === max) break
  }
  if (picked.length < 2) return null
  const list = [choice('richtig', correct, true), ...picked.map((w, i) => choice(`falsch-${i}`, w.content, false, w.rule, w.why))]
  return rng.shuffle(list)
}

const CARD_GLEICHGEWICHT = 'tm-gleichgewicht'
const CARD_MOMENT = 'tm-moment'
const CARD_LAGER = 'tm-lager'
const CARD_SCHRAEG = 'tm-schraeg'
const CARD_STRECKE = 'tm-streckenlast'

const UNITS_NOTE = 'Längen in m, Kräfte in kN, gegen den Uhrzeigersinn positiv.'

// Welche Gleichung liefert die gesuchte Größe direkt?
function whichStep(beam: Beam, eq: MomentEq, rng: Rng): GuidedStep | null {
  const s = beam.supports
  if (s.kind === 'einspannung') {
    const name = `M_${s.name}`
    const choices = options(rng, T`$\sum M^{(${s.name})} = 0$`, [
      { content: T`$\sum F_y = 0$`, rule: 'tm-kommt-nicht-vor' },
      { content: T`$\sum M^{(${s.free.name})} = 0$`, rule: 'tm-zwei-unbekannte', why: { detailed: T`Um das freie Ende ${s.free.name} hat $F_{${s.name}y}$ einen Hebelarm: In der Gleichung stünden $${name}$ **und** $F_{${s.name}y}$. Rechne um den Punkt, durch den die beiden Kräfte der Einspannung gehen.`, short: 'Um das freie Ende stehen zwei Unbekannte da.' } },
      { content: T`$\sum F_x = 0$`, rule: 'tm-kommt-nicht-vor' },
    ])
    if (!choices) return null
    return {
      id: 'welche',
      title: 'Gleichung wählen',
      question: T`Mit welcher Gleichung bekommst du $${name}$ in einem Schritt?`,
      choices,
      hint: T`Durch welchen Punkt gehen $F_{${s.name}x}$ und $F_{${s.name}y}$? Um diesen Punkt haben sie keinen Hebelarm.`,
      explanation: { detailed: T`Durch ${s.name} gehen $F_{${s.name}x}$ und $F_{${s.name}y}$, ihre Hebelarme sind null. In $\sum M^{(${s.name})} = 0$ bleibt nur $${name}$ als Unbekannte.`, short: T`Um ${s.name} fallen beide Kräfte der Einspannung heraus.` },
      established: T`\sum M^{(${s.name})} = 0`,
      cards: [CARD_GLEICHGEWICHT, CARD_LAGER],
    }
  }
  const wanted = eq.unknown.name
  const p = eq.about.name
  const f = s.fest.name
  const choices = options(rng, T`$\sum M^{(${p})} = 0$`, [
    { content: T`$\sum F_y = 0$`, rule: 'tm-zwei-unbekannte' },
    { content: T`$\sum M^{(${eq.other.name})} = 0$`, rule: 'tm-faellt-heraus' },
    { content: T`$\sum F_x = 0$`, rule: 'tm-kommt-nicht-vor' },
  ])
  if (!choices) return null
  const forLos = p === f
  return {
    id: 'welche',
    title: 'Gleichung wählen',
    question: T`Mit welcher Gleichung bekommst du $${wanted}$ in einem Schritt?`,
    choices,
    hint: forLos
      ? T`Durch welchen Punkt gehen die beiden anderen Unbekannten $F_{${f}x}$ und $F_{${f}y}$?`
      : T`Durch welchen Punkt geht die andere senkrechte Unbekannte $F_${p}$? $F_{${f}x}$ wirkt längs der Balkenachse und hat um keinen Punkt der Achse einen Hebelarm.`,
    explanation: forLos
      ? { detailed: T`Durch ${f} gehen $F_{${f}x}$ und $F_{${f}y}$, ihre Hebelarme sind null. In $\sum M^{(${f})} = 0$ bleibt nur $${wanted}$ als Unbekannte.`, short: T`Um ${f} fallen die Kräfte des Festlagers heraus.` }
      : { detailed: T`Durch ${p} geht $F_${p}$, und $F_{${f}x}$ wirkt längs der Balkenachse: Beide haben um ${p} keinen Hebelarm. In $\sum M^{(${p})} = 0$ bleibt nur $${wanted}$ als Unbekannte.`, short: T`Um ${p} fallen $F_${p}$ und $F_{${f}x}$ heraus.` },
    established: T`\sum M^{(${p})} = 0`,
    cards: [CARD_GLEICHGEWICHT, CARD_MOMENT],
  }
}

// Wie eine Last in der Erklärung heißt: „von $F_2$“ bzw. „der Streckenlast“, und als Satzgegenstand
function loadWords(l: Load): { readonly of: string; readonly subject: string } {
  if (l.kind !== 'line') return { of: T`von $${l.name}$`, subject: T`$${l.name}$` }
  const word = l.shape === 'rect' ? 'Streckenlast' : 'Dreieckslast'
  return { of: `der ${word}`, subject: `die Ersatzkraft der ${word}` }
}

// falsche Gleichungen aus typischen Fehlern (mit how und load für „Typischen Fehler zeigen“; der Zufall bleibt derselbe)
function wrongEquations(beam: Beam, eq: MomentEq, rng: Rng): Wrong[] {
  const s = beam.supports
  const xp = eq.about.x
  const xOther = eq.other.x
  const p = eq.about.name
  const out: Wrong[] = []
  const add = (terms: readonly Term[], rule: string, how?: string, source?: Load) => {
    if (eqTex(terms) === eqTex(eq.terms)) return
    const load = source ? beam.loads.indexOf(source) : -1
    out.push({ content: `$${eqTex(terms)}$`, rule, value: solveEq(terms) ?? undefined, ...(how ? { how } : {}), ...(load >= 0 ? { load } : {}) })
  }
  const replace = (i: number, t: Term) => eq.terms.map((x, j) => (j === i ? t : x))
  const loadIdx = eq.terms.map((_, i) => i).filter((i) => eq.sources[i] !== null)
  // Drehsinn: ein Glied mit falschem Vorzeichen (bevorzugt das Moment oder ein Glied mit Plus)
  const preferred = loadIdx.filter((i) => {
    const t = eq.terms[i]
    return t.kind === 'value' || (t.kind === 'product' && t.sign > 0)
  })
  const flipPool = preferred.length > 0 ? preferred : loadIdx
  if (flipPool.length > 0) {
    const i = rng.pick(flipPool)
    const t = eq.terms[i]
    const l = eq.sources[i]!
    const how = T`in $\sum M^{(${p})} = 0$ den Drehsinn ${loadWords(l).of} vertauscht`
    if (t.kind === 'product') add(replace(i, { ...t, sign: (t.sign * -1) as 1 | -1 }), 'tm-drehsinn', how, l)
    else if (t.kind === 'value') add(replace(i, { ...t, value: ratNeg(t.value) }), 'tm-drehsinn', how, l)
  }
  // Hebelarm zum anderen Punkt bzw. die ganze Balkenlänge
  for (const i of rng.shuffle(loadIdx)) {
    const t = eq.terms[i]
    const l = eq.sources[i]!
    if (t.kind !== 'product' || l.kind === 'moment') continue
    const a = actionOf(l)
    const toOther = ratAbs(ratSub(a.x, xOther))
    const candidates = [toOther, beam.length].filter((w) => !isZero(w) && !ratEq(w, t.a))
    if (candidates.length === 0) continue
    const words = loadWords(l)
    const how = ratEq(candidates[0], toOther)
      ? T`den Hebelarm ${words.of} von ${eq.other.name} aus misst statt von ${p}`
      : T`für ${words.subject} die ganze Balkenlänge als Hebelarm nimmt`
    add(replace(i, { ...t, a: candidates[0] }), 'tm-hebelarm', how, l)
    break
  }
  // Kraft ohne Hebelarm (nur, wo der Hebelarm nicht 1 ist)
  for (const i of rng.shuffle(loadIdx)) {
    const t = eq.terms[i]
    if (t.kind !== 'product' || ratEq(t.a, r(1))) continue
    const l = eq.sources[i]!
    add(replace(i, { kind: 'value', value: ratMul(t.b, r(t.sign)) }), 'tm-ohne-hebelarm', T`${loadWords(l).subject} ohne Hebelarm in die Momentensumme nimmt`, l)
    break
  }
  // Unbekannte mit falschem Hebelarm (Kragarm: Balkenlänge statt Lagerabstand)
  if (s.kind === 'festlos' && !ratEq(ratAbs(eq.unknown.coef), beam.length)) {
    add(replace(0, { ...eq.unknown, coef: ratMul(beam.length, r(ratSign(eq.unknown.coef))) }), 'tm-hebelarm', T`für $${eq.unknown.name}$ die ganze Balkenlänge als Hebelarm nimmt statt des Abstands der Lager`)
  }
  // schräge Kraft nicht zerlegt bzw. Anteile vertauscht
  for (const i of loadIdx) {
    const t = eq.terms[i]
    const l = eq.sources[i]!
    if (t.kind !== 'product' || l.kind !== 'force' || !l.slope) continue
    // nur in der Momentengleichung (die Werte sind mit richtigen Kräftegleichungen weitergerechnet; wer überall so rechnet,
    // bekäme andere Werte, und die Probe ginge auf: Befund der unabhängigen Prüfung vom 16.11.2026)
    add(replace(i, { ...t, b: l.slope.magnitude }), 'tm-nicht-zerlegt', T`in $\sum M^{(${p})} = 0$ die schräge Kraft $${l.name}$ nicht zerlegt und mit ihrem ganzen Betrag ansetzt`, l)
    if (!ratEq(ratAbs(l.fx), t.b)) add(replace(i, { ...t, b: ratAbs(l.fx) }), 'tm-komponenten-vertauscht', T`in $\sum M^{(${p})} = 0$ bei $${l.name}$ den waagrechten Anteil statt des senkrechten ansetzt`, l)
  }
  // Einzelmoment mit Abstand malgenommen
  for (const i of loadIdx) {
    const l = eq.sources[i]!
    if (l.kind !== 'moment') continue
    const d = ratAbs(ratSub(l.x, xp))
    if (isZero(d) || ratEq(d, r(1))) continue
    add(replace(i, { kind: 'product', sign: ratSign(l.m) < 0 ? -1 : 1, a: d, b: ratAbs(l.m) }), 'tm-moment-mal-abstand', T`das Einzelmoment $${l.name}$ mit seinem Abstand zu ${p} malnimmt`, l)
  }
  // Einspannung ohne Moment
  if (s.kind === 'einspannung' && loadIdx.length > 0) add(eq.terms.slice(1), 'tm-einspannung-ohne-moment')
  return out
}

function equationStep(beam: Beam, eq: MomentEq, rng: Rng, hasLine: boolean): { step: GuidedStep; wrongs: Wrong[] } | null {
  const p = eq.about.name
  const wrongs = rng.shuffle(wrongEquations(beam, eq, rng))
  const correct = `$${eqTex(eq.terms)}$`
  const choices = options(rng, correct, wrongs)
  if (!choices) return null
  const lineNote = hasLine ? ' Die Streckenlast steht mit ihrer Ersatzkraft da.' : ''
  const slanted = beam.loads.some((l) => l.kind === 'force' && l.slope)
  const slantNote = slanted ? ' Von der schrägen Kraft zählt nur ihr senkrechter Anteil; der waagrechte liegt auf der Balkenachse und hat keinen Hebelarm.' : ''
  return {
    step: {
      id: 'momente',
      title: 'Gleichung aufstellen',
      question: T`Welche Gleichung ist $\sum M^{(${p})} = 0$? ${UNITS_NOTE}`,
      choices,
      hint: T`Jede senkrechte Kraft mal ihrem Abstand zu ${p}; Vorzeichen aus dem Drehsinn um ${p}. Ein Einzelmoment zählt ohne Hebelarm.${lineNote}${slantNote}`,
      explanation: {
        detailed: T`Um ${p} hat jede senkrechte Kraft ihren Abstand zu ${p} als Hebelarm. Kräfte nach unten rechts von ${p} drehen im Uhrzeigersinn (Minus), links davon gegen ihn (Plus); Kräfte nach oben umgekehrt. Ein Einzelmoment zählt mit seinem Drehsinn. Kräfte durch ${p} fallen heraus.${lineNote}${slantNote}`,
        short: T`Kraft mal Hebelarm zu ${p}, Vorzeichen aus dem Drehsinn.`,
      },
      established: eqTex(eq.terms),
      cards: [CARD_MOMENT, CARD_GLEICHGEWICHT, ...(beam.loads.some((l) => l.kind === 'force' && l.slope) ? [CARD_SCHRAEG] : [])],
    },
    wrongs,
  }
}

// Ergebnis zum Eintippen im freien Modus (Schritt 1b-2a): genau, typische Fehler aus den falschen Werten des Schritts
function exactAnswer(name: string, unit: string, value: Rational, wrongs: readonly Wrong[], follow?: MechFollow): MechAnswer {
  const base = { name, unit, value: ratToNumber(value), exact: ratToNumber(value), decimals: null, ...(follow ? { follow } : {}) }
  return { ...base, wrongs: freeWrongs(base, wrongs.flatMap((w) => (w.value ? [{ rule: w.rule, value: ratToNumber(w.value), ...(w.why ? { why: w.why } : {}) }] : []))) }
}

function valueStep(beam: Beam, eq: MomentEq, wrongEqs: readonly Wrong[], rng: Rng): { readonly step: GuidedStep; readonly answer: MechAnswer } | null {
  const value = solveEq(eq.terms)!
  const name = eq.unknown.name
  const isMoment = beam.supports.kind === 'einspannung'
  const unit = isMoment ? kNm : kN
  const fmt = (v: Rational) => `$${name} = ${unit(v)}$`
  const wrongs: Wrong[] = []
  if (!isZero(value)) wrongs.push({ content: fmt(ratNeg(value)), rule: 'tm-aufloesen', value: ratNeg(value) })
  if (!ratEq(ratAbs(eq.unknown.coef), r(1))) {
    const v = ratMul(value, eq.unknown.coef)
    wrongs.push({ content: fmt(v), rule: 'tm-nicht-geteilt', value: v })
  }
  for (const w of wrongEqs) if (w.value) wrongs.push({ content: fmt(w.value), rule: w.rule, value: w.value })
  const choices = options(rng, fmt(value), rng.shuffle(wrongs).sort((a, b) => (a.rule === 'tm-aufloesen' ? -1 : b.rule === 'tm-aufloesen' ? 1 : 0)), value)
  if (!choices) return null
  const answer = exactAnswer(name, isMoment ? UNIT_KNM : UNIT_KN, value, wrongs)
  const step: GuidedStep = {
    id: 'wert',
    title: 'Ausrechnen',
    question: T`Wie groß ist $${name}$?`,
    choices,
    hint: 'Bring die bekannten Glieder auf die andere Seite und teile durch die Zahl vor der Unbekannten.',
    explanation: {
      detailed: T`Aus $${eqTex(eq.terms)}$ folgt $${name} = ${unit(value)}$.${ratSign(value) < 0 ? (isMoment ? ' Das Minus heißt: Das Moment dreht andersherum als angenommen, also im Uhrzeigersinn.' : ' Das Minus heißt: Die Kraft zeigt andersherum als angenommen.') : ''}`,
      short: T`$${name} = ${unit(value)}$`,
    },
    established: `${name} = ${unit(value)}`,
    cards: [CARD_GLEICHGEWICHT],
  }
  return { step, answer }
}

// Summe der senkrechten Kräfte: Glieder als Text mit bekannten Werten
function fySumTex(beam: Beam, known: { readonly name: string; readonly value: Rational } | null, unknown: string): string {
  const parts = [unknown]
  if (known) parts.push(ratSign(known.value) < 0 ? `(${numTex(known.value)})` : numTex(known.value))
  const loads = beam.loads.map((l) => actionOf(l).fy).filter((v) => !isZero(v))
  let tex = parts.join(' + ')
  for (const v of loads) tex += ratSign(v) < 0 ? ` - ${numTex(ratAbs(v))}` : ` + ${numTex(v)}`
  return `${tex} = 0`
}

// Index 0 des freien Modus ist die gesuchte Größe der Momentengleichung (beim Fest- und Loslager F_B): Mit einem falschen
// F_B richtig weitergerechnet ist F_Ay = −F_B − (Lasten), also Steigung −1
function fyStep(beam: Beam, re: Reactions, rng: Rng): { readonly step: GuidedStep; readonly answer: MechAnswer } | null {
  const s = beam.supports
  const names = unknownNames(s)
  const value = re.kind === 'festlos' ? re.festY : re.kind === 'einspannung' ? re.y : ZERO
  const los = re.kind === 'festlos' && s.kind === 'festlos' ? { name: `F_${s.los.name}`, value: re.los } : null
  const fmt = (v: Rational) => `$${names.y} = ${kN(v)}$`
  const loadFy = beam.loads.map((l) => ({ l, fy: actionOf(l).fy })).filter((x) => !isZero(x.fy))
  const total = loadFy.reduce((acc, x) => ratAdd(acc, x.fy), ZERO)
  const wrongs: Wrong[] = []
  if (los) {
    const v = ratNeg(ratAdd(total, ratNeg(los.value)))
    wrongs.push({ content: fmt(v), rule: 'tm-fy-vorzeichen', value: v })
  }
  for (const x of rng.shuffle(loadFy)) {
    const v = ratNeg(ratAdd(ratSub(total, x.fy), los ? los.value : ZERO))
    wrongs.push({ content: fmt(v), rule: 'tm-last-vergessen', value: v })
    break
  }
  for (const x of loadFy) {
    if (x.l.kind !== 'force' || !x.l.slope) continue
    const v = ratNeg(ratAdd(ratAdd(ratSub(total, x.fy), ratNeg(x.l.slope.magnitude)), los ? los.value : ZERO))
    wrongs.push({ content: fmt(v), rule: 'tm-nicht-zerlegt', value: v })
  }
  if (!isZero(value)) wrongs.push({ content: fmt(ratNeg(value)), rule: 'tm-aufloesen', value: ratNeg(value) })
  const choices = options(rng, fmt(value), wrongs, value)
  if (!choices) return null
  // im freien Modus jede vergessene Last (die Auswahl zeigt nur eine)
  const forgotten: Wrong[] = loadFy.map((x) => ({ content: '', rule: 'tm-last-vergessen', value: ratNeg(ratAdd(ratSub(total, x.fy), los ? los.value : ZERO)) }))
  const answer = exactAnswer(names.y, UNIT_KN, value, [...wrongs, ...forgotten], los ? { kind: 'linear', from: 0, slope: -1 } : undefined)
  const sumTex = fySumTex(beam, los, names.y)
  const step: GuidedStep = {
    id: 'fy',
    title: 'Senkrechte Kräfte',
    question: los ? T`Aus $\sum F_y = 0$: Wie groß ist $${names.y}$? Setze $${los.name}$ mit Vorzeichen ein.` : T`Aus $\sum F_y = 0$: Wie groß ist $${names.y}$?`,
    choices,
    hint: 'Alle senkrechten Kräfte: Lagerkräfte nach oben positiv angenommen, Lasten nach unten negativ, eine Streckenlast mit ihrer Ersatzkraft, eine schräge Kraft mit ihrem senkrechten Anteil.',
    explanation: { detailed: T`$${sumTex}$, also $${names.y} = ${kN(value)}$.`, short: T`$${names.y} = ${kN(value)}$` },
    established: [sumTex, `${names.y} = ${kN(value)}`],
    cards: [CARD_GLEICHGEWICHT],
  }
  return { step, answer }
}

const fxValue = (re: Reactions) => (re.kind === 'festlos' ? re.festX : re.kind === 'einspannung' ? re.x : ZERO)

// ohne waagrechte Last: kein Schritt (F_Ax = 0 steht unter „Bisher“), im freien Modus trotzdem ein Kästchen
function fxStep(beam: Beam, re: Reactions, rng: Rng): { readonly step: GuidedStep; readonly answer: MechAnswer } | null {
  const names = unknownNames(beam.supports)
  const value = fxValue(re)
  if (isZero(value)) return null
  const fmt = (v: Rational) => `$${names.x} = ${kN(v)}$`
  const wrongs: Wrong[] = [
    { content: fmt(ZERO), rule: 'tm-fx-vergessen', value: ZERO },
    { content: fmt(ratNeg(value)), rule: 'tm-aufloesen', value: ratNeg(value) },
  ]
  // Anteile vertauscht
  let swapped = ZERO
  for (const l of beam.loads) if (l.kind === 'force' && l.slope) swapped = ratAdd(swapped, ratMul(r(ratSign(l.fx)), ratAbs(l.fy)))
  wrongs.push({ content: fmt(ratNeg(swapped)), rule: 'tm-komponenten-vertauscht', value: ratNeg(swapped) })
  const choices = options(rng, fmt(value), wrongs, value)
  if (!choices) return null
  const fx = beam.loads.filter((l): l is ForceLoad => l.kind === 'force' && !isZero(l.fx))
  const sumTex = `${names.x}${fx.map((l) => (ratSign(l.fx) < 0 ? ` - ${numTex(ratAbs(l.fx))}` : ` + ${numTex(l.fx)}`)).join('')} = 0`
  const step: GuidedStep = {
    id: 'fx',
    title: 'Waagrechte Kräfte',
    question: T`Aus $\sum F_x = 0$: Wie groß ist $${names.x}$?`,
    choices,
    hint: 'Nur die schräge Kraft hat einen waagrechten Anteil: die waagrechte Seite des Steigungsdreiecks. Nach rechts positiv.',
    explanation: { detailed: T`$${sumTex}$, also $${names.x} = ${kN(value)}$.`, short: T`$${names.x} = ${kN(value)}$` },
    established: [sumTex, `${names.x} = ${kN(value)}`],
    cards: [CARD_GLEICHGEWICHT, CARD_SCHRAEG],
  }
  return { step, answer: exactAnswer(names.x, UNIT_KN, value, wrongs) }
}

// Ersatzkraft einer Streckenlast (x vom linken Balkenende)
function lineStep(load: LineLoad, rng: Rng): GuidedStep | null {
  const res = lineResultant(load)
  const len = ratSub(load.x2, load.x1)
  const fmt = (f: Rational, x: Rational) => T`$F_q = ${kN(f)}$ bei $x = ${meter(x)}$`
  const wrongs: Wrong[] = [{ content: fmt(load.q0, res.x), rule: 'tm-strecke-q0' }]
  if (load.shape === 'rect') {
    wrongs.push({ content: fmt(res.force, load.x1), rule: 'tm-strecke-ort' })
    wrongs.push({ content: fmt(res.force, load.x2), rule: 'tm-strecke-ort' })
  } else {
    const mid = ratDiv(ratAdd(load.x1, load.x2), r(2))
    const third = load.shape === 'rise' ? ratAdd(load.x1, ratDiv(len, r(3))) : ratSub(load.x2, ratDiv(len, r(3)))
    wrongs.push({ content: fmt(ratMul(load.q0, len), res.x), rule: 'tm-dreieck-voll' })
    wrongs.push({ content: fmt(res.force, mid), rule: 'tm-dreieck-mitte' })
    wrongs.push({ content: fmt(res.force, third), rule: 'tm-dreieck-seite' })
  }
  const choices = options(rng, fmt(res.force, res.x), rng.shuffle(wrongs))
  if (!choices) return null
  const formula = load.shape === 'rect' ? T`F_q = q_0\,l = ${numTex(load.q0)}\cdot ${numTex(len)}\,\mathrm{kN} = ${kN(res.force)}` : T`F_q = \tfrac{1}{2}\,q_0\,l = \tfrac{1}{2}\cdot ${numTex(load.q0)}\cdot ${numTex(len)}\,\mathrm{kN} = ${kN(res.force)}`
  return {
    id: 'ersatz',
    title: 'Streckenlast ersetzen',
    question: T`Ersetze die Streckenlast durch eine Einzelkraft: Wie groß ist sie, und wo greift sie an? ($x$ vom linken Balkenende, $q_0 = ${numTex(load.q0)}\,\mathrm{kN/m}$)`,
    choices,
    hint: load.shape === 'rect' ? 'Fläche unter der Last; Angriff in ihrer Mitte.' : 'Fläche des Dreiecks; Angriff ein Drittel der Länge vom hohen Ende.',
    explanation: {
      detailed: load.shape === 'rect' ? T`$${formula}$, Angriff in der Mitte der Last bei $x = ${meter(res.x)}$.` : T`$${formula}$, Angriff ein Drittel der Länge vom hohen Ende bei $x = ${meter(res.x)}$.`,
      short: T`$F_q = ${kN(res.force)}$ bei $x = ${meter(res.x)}$`,
    },
    established: [formula, `x_q = ${meter(res.x)}`],
    cards: [CARD_STRECKE],
  }
}

// Erst schätzen (nicht bewertet): Richtung der Loslagerkraft bzw. Drehsinn des Einspannmoments
function estimateStep(beam: Beam, re: Reactions): GuidedStep | null {
  const s = beam.supports
  if (re.kind === 'festlos' && s.kind === 'festlos') {
    if (isZero(re.los)) return null
    const name = `F_${s.los.name}`
    const up = ratSign(re.los) > 0
    return {
      id: 'schaetzen',
      title: 'Erst schätzen',
      question: T`In welche Richtung zeigt $${name}$ wohl?`,
      choices: [choice('oben', 'nach oben', true), choice('unten', 'nach unten', true)],
      hint: 'Stell dir vor, das Loslager wäre weg: Wohin würde der Balken um das Festlager kippen?',
      explanation: { detailed: 'Gemerkt. Am Schluss siehst du, ob deine Schätzung stimmt.', short: 'Gemerkt.' },
      estimate: { truth: up ? 'oben' : 'unten', label: up ? T`$${name}$ zeigt nach oben.` : T`$${name}$ zeigt nach unten (negatives Ergebnis).` },
      cards: [CARD_GLEICHGEWICHT],
    }
  }
  if (re.kind === 'einspannung' && s.kind === 'einspannung') {
    if (isZero(re.m)) return null
    const ccw = ratSign(re.m) > 0
    return {
      id: 'schaetzen',
      title: 'Erst schätzen',
      question: T`Wie dreht das Einspannmoment $M_${s.name}$ wohl?`,
      choices: [choice('gegen', 'gegen den Uhrzeigersinn', true), choice('mit', 'im Uhrzeigersinn', true)],
      hint: 'Wohin würden die Lasten den Balken um die Einspannung drehen? Das Einspannmoment hält dagegen.',
      explanation: { detailed: 'Gemerkt. Am Schluss siehst du, ob deine Schätzung stimmt.', short: 'Gemerkt.' },
      estimate: { truth: ccw ? 'gegen' : 'mit', label: ccw ? T`$M_${s.name}$ dreht gegen den Uhrzeigersinn.` : T`$M_${s.name}$ dreht im Uhrzeigersinn (negatives Ergebnis).` },
      cards: [CARD_LAGER],
    }
  }
  return null
}

// Probe mit einer neuen Gleichung
function probeStep(beam: Beam, re: Reactions, rng: Rng): GuidedStep | null {
  const s = beam.supports
  const q = s.kind === 'einspannung' ? s.free : s.los
  const p = s.kind === 'einspannung' ? s.name : s.fest.name
  const choices = options(rng, T`$\sum M^{(${q.name})} = 0$`, [
    { content: T`$\sum M^{(${p})} = 0$`, rule: 'tm-probe-gleiche' },
    { content: T`$\sum F_y = 0$`, rule: 'tm-probe-gleiche' },
  ])
  if (!choices) return null
  // Probe ausgerechnet: alle Glieder mit Zahlen
  const xq = q.x
  const parts: { tex: string; value: Rational }[] = []
  const prod = (lever: Rational, force: Rational) => {
    const v = ratMul(lever, force)
    if (isZero(lever) || isZero(force)) return
    const f = ratSign(force) < 0 ? `(${numTex(force)})` : numTex(force)
    parts.push({ tex: `${numTex(lever)}\\cdot ${f}`, value: v })
  }
  if (re.kind === 'festlos' && s.kind === 'festlos') prod(ratSub(s.fest.x, xq), re.festY)
  if (re.kind === 'einspannung') {
    prod(ratSub(s.kind === 'einspannung' ? s.x : ZERO, xq), re.y)
    parts.push({ tex: ratSign(re.m) < 0 ? `(${numTex(re.m)})` : numTex(re.m), value: re.m })
  }
  for (const l of beam.loads) {
    if (l.kind === 'moment') {
      parts.push({ tex: ratSign(l.m) < 0 ? `(${numTex(l.m)})` : numTex(l.m), value: l.m })
      continue
    }
    const a = actionOf(l)
    prod(ratSub(a.x, xq), a.fy)
  }
  const total = parts.reduce((acc, x) => ratAdd(acc, x.value), ZERO)
  if (!isZero(total)) throw new Error('Probe geht nicht auf')
  const tex = parts.length === 0 ? '0 = 0' : `${parts.map((x, i) => (i === 0 ? x.tex : x.tex.startsWith('-') ? ` ${x.tex}` : ` + ${x.tex}`)).join('')} = 0`
  return {
    id: 'probe',
    title: 'Probe',
    question: 'Mit welcher Gleichung prüfst du die Ergebnisse?',
    choices,
    hint: 'Eine Gleichung, die du schon benutzt hast, geht mit deinen Ergebnissen immer auf und prüft nichts. Nimm eine neue, zum Beispiel die Momente um einen anderen Punkt.',
    explanation: {
      detailed: T`Um ${q.name} rechnest du noch keine Gleichung. Mit deinen Ergebnissen (Momente als $(x - x_${q.name})\,F_y$, gegen den Uhrzeigersinn positiv): $${tex}$. Die Probe geht auf.`,
      short: 'Neue Momentengleichung um den anderen Punkt.',
    },
    established: [T`\sum M^{(${q.name})}\colon\ ${tex}`],
    cards: [CARD_GLEICHGEWICHT],
  }
}

// ---------------------------------------------------------------- Typischen Fehler zeigen (Schritt 1b-2b, mistake.ts)

// Falsche Ersatzkräfte der Streckenlast: der Balken mit einer Einzelkraft an ihrer Stelle, so wie sie jemand mit dem Fehler
// in alle Gleichungen einsetzt
function ersatzMistakes(beam: Beam, line: LineLoad): { readonly rule: string; readonly how: string; readonly beam: Beam }[] {
  const i = beam.loads.indexOf(line)
  const res = lineResultant(line)
  const len = ratSub(line.x2, line.x1)
  const as = (force: Rational, x: Rational): Beam => ({
    ...beam,
    loads: beam.loads.map((l, j): Load => (j === i ? { kind: 'force', name: 'F_q', x, fx: ZERO, fy: ratNeg(force) } : l)),
  })
  const out = [{ rule: 'tm-strecke-q0', how: T`$q_0$ als Ersatzkraft nimmt, ohne mit der Länge malzunehmen`, beam: as(line.q0, res.x) }]
  if (line.shape === 'rect') {
    out.push({ rule: 'tm-strecke-ort', how: 'die Ersatzkraft am linken Ende der Streckenlast ansetzt statt in ihrer Mitte', beam: as(res.force, line.x1) })
    out.push({ rule: 'tm-strecke-ort', how: 'die Ersatzkraft am rechten Ende der Streckenlast ansetzt statt in ihrer Mitte', beam: as(res.force, line.x2) })
  } else {
    const mid = ratDiv(ratAdd(line.x1, line.x2), r(2))
    const lowThird = line.shape === 'rise' ? ratAdd(line.x1, ratDiv(len, r(3))) : ratSub(line.x2, ratDiv(len, r(3)))
    // der häufigste Fehler bei der Dreieckslast doppelt (kommt öfter dran)
    const middle = { rule: 'tm-dreieck-mitte', how: 'die Ersatzkraft der Dreieckslast in ihrer Mitte ansetzt statt ein Drittel vom hohen Ende', beam: as(res.force, mid) }
    out.push(middle, middle)
    out.push({ rule: 'tm-dreieck-seite', how: 'die Ersatzkraft der Dreieckslast ein Drittel vom niedrigen Ende ansetzt statt vom hohen', beam: as(res.force, lowThird) })
    out.push({ rule: 'tm-dreieck-voll', how: T`bei der Dreieckslast $q_0\,l$ als Ersatzkraft nimmt statt $\tfrac{1}{2}\,q_0\,l$`, beam: as(ratMul(line.q0, len), res.x) })
  }
  return out
}

// Lagerkräfte in der Reihenfolge des Lösungswegs: die gesuchte Größe der Momentengleichung, dann F_Ay, F_Ax (beim Fest-
// und Loslager mit gesuchter Festlagerkraft F_Ay, F_B, F_Ax)
function reactionList(s: Supports, re: Reactions, target: LagerTarget): { readonly name: string; readonly value: Rational; readonly moment: boolean }[] {
  // Namen wie im Freikörperbild (figure.ts)
  if (s.kind === 'einspannung' && re.kind === 'einspannung')
    return [
      { name: `M_${s.name}`, value: re.m, moment: true },
      { name: `F_{${s.name}y}`, value: re.y, moment: false },
      { name: `F_{${s.name}x}`, value: re.x, moment: false },
    ]
  if (s.kind === 'festlos' && re.kind === 'festlos') {
    const los = { name: `F_${s.los.name}`, value: re.los, moment: false }
    const y = { name: `F_{${s.fest.name}y}`, value: re.festY, moment: false }
    return [...(target === 'fest' ? [y, los] : [los, y]), { name: `F_{${s.fest.name}x}`, value: re.festX, moment: false }]
  }
  throw new Error('Lager und Lagerkräfte passen nicht zusammen')
}

// Ein typischer Fehler mit seinem Ergebnis: aus der Momentengleichung (mit ΣF_y = 0 richtig weitergerechnet) oder eine
// falsche Ersatzkraft der Streckenlast; Stufe 1 nennt nur die gesuchte Größe
function lagerMistake(ref: TaskRef, beam: Beam, re: Reactions, target: LagerTarget, wrongs: readonly Wrong[]): StaticsMistake | undefined {
  const s = beam.supports
  const right = reactionList(s, re, target)
  const value = right[0].value
  const moment = wrongs.filter((w) => w.value !== undefined && w.how !== undefined && !ratEq(w.value, value) && Math.abs(ratToNumber(w.value)) <= 100)
  // Werte, die aufgehen (Vielfache von 1/4), lesen sich besser
  const nice = moment.filter((w) => isQuarter(w.value!))
  const line = beam.loads.find((l): l is LineLoad => l.kind === 'line')
  const ersatz = line
    ? ersatzMistakes(beam, line)
        .map((m) => ({ ...m, re: solve(m.beam) }))
        .filter((m) => !ratEq(reactionList(s, m.re, target)[0].value, value))
    : []
  const picked = pickMistake(mistakeRng(ref), nice.length > 0 ? nice : moment, ersatz)
  if (!picked) return undefined
  let wrongRe: Reactions
  if (picked.kind === 'ersatz') wrongRe = picked.item.re
  else {
    // die übrigen Gleichungen richtig weitergerechnet: Aus ΣF_y = 0 ändert sich die andere senkrechte Kraft um das Gegenteil;
    // F_Ax und beim Kragträger F_Ay hängen nicht von der Momentengleichung ab
    const w = picked.item.value!
    const shift = ratSub(w, value)
    if (re.kind === 'einspannung') wrongRe = { ...re, m: w }
    else wrongRe = target === 'fest' ? { ...re, festY: w, los: ratSub(re.los, shift) } : { ...re, los: w, festY: ratSub(re.festY, shift) }
  }
  const wrong = reactionList(s, wrongRe, target)
  const values: MistakeValue[] = right.flatMap((x, i) => {
    if (i > 0 && (ref.level === 1 || ratEq(wrong[i].value, x.value))) return []
    const unit = x.moment ? kNm : kN
    return [{ name: x.name, wrong: ratToNumber(wrong[i].value), right: ratToNumber(x.value), wrongTex: unit(wrong[i].value), rightTex: unit(x.value) }]
  })
  // Probe um den anderen Punkt mit den Werten des Fehlers und den richtigen Lasten
  const q = s.kind === 'einspannung' ? s.free : s.los
  let rest = beam.loads.reduce((acc, l) => ratAdd(acc, momentAbout(l, q.x)), ZERO)
  if (s.kind === 'festlos' && wrongRe.kind === 'festlos') rest = ratAdd(rest, ratAdd(ratMul(ratSub(s.fest.x, q.x), wrongRe.festY), ratMul(ratSub(s.los.x, q.x), wrongRe.los)))
  else if (s.kind === 'einspannung' && wrongRe.kind === 'einspannung') rest = ratAdd(rest, ratAdd(ratMul(ratSub(s.x, q.x), wrongRe.y), wrongRe.m))
  const probe = picked.kind === 'moment' && ref.level >= 2 ? { point: q.name, rest: ratToNumber(rest) } : undefined
  const load = picked.kind === 'ersatz' ? beam.loads.indexOf(line!) : picked.item.load
  const caption = mistakeCaption({
    how: picked.item.how!,
    kind: picked.kind,
    values,
    via: T`$\sum F_y = 0$`,
    probe: probe ? { point: probe.point, restTex: kNm(ratAbs(rest)) } : null,
    withProbe: ref.level >= 2,
  })
  return { rule: picked.item.rule, kind: picked.kind, values, ...(load !== undefined ? { load } : {}), ...(probe ? { probe } : {}), caption }
}

// ---------------------------------------------------------------- Aufgabe

function givenNote(beam: Beam): string {
  const parts: string[] = []
  for (const l of beam.loads) {
    if (l.kind === 'force') parts.push(l.slope ? T`$${l.name} = ${kN(l.slope.magnitude)}$ (Steigungsdreieck waagrecht ${l.slope.h}, senkrecht ${l.slope.v})` : T`$${l.name} = ${kN(ratAbs(l.fy))}$`)
    else if (l.kind === 'moment') parts.push(T`$M_0 = ${kNm(ratAbs(l.m))}$`)
    else parts.push(T`$q_0 = ${numTex(l.q0)}\,\mathrm{kN/m}$`)
  }
  return `Gegeben: ${parts.join(', ')}. Maße in m.`
}

function supportText(s: Supports): string {
  if (s.kind === 'einspannung') return `Der Balken ist in ${s.name} eingespannt, ${s.free.name} ist das freie Ende.`
  return `Der Balken liegt in ${s.fest.name} auf einem Festlager und in ${s.los.name} auf einem Loslager.`
}

function formOf(beam: Beam, level: Level, blocks: readonly LagerBlock[], target: LagerTarget): string {
  const s = beam.supports
  const sup = s.kind === 'einspannung' ? `E${ratToNumber(s.x) === 0 ? 'l' : 'r'}` : `F${ratToNumber(s.fest.x)}L${ratToNumber(s.los.x)}${target === 'fest' ? '>F' : ''}`
  const loads = beam.loads
    .map((l) => {
      if (l.kind === 'force') return l.slope ? `S${ratToNumber(l.x)}${l.slope.h}${ratSign(l.fx)}` : `F${ratToNumber(l.x)}${ratSign(l.fy) > 0 ? 'u' : ''}`
      if (l.kind === 'moment') return `M${ratToNumber(l.x)}${ratSign(l.m)}`
      return `${l.shape}${ratToNumber(l.x1)}-${ratToNumber(l.x2)}`
    })
    .join(',')
  return `tm-lager|${level}|${[...blocks].sort().join('+')}|${ratToNumber(beam.length)}|${sup}|${loads}`
}

function resultTextOf(beam: Beam, re: Reactions, level: Level, eq: MomentEq, value: Rational): string {
  const n = unknownNames(beam.supports)
  const first = T`$${eq.unknown.name} = ${re.kind === 'einspannung' ? kNm(value) : kN(value)}$`
  if (level === 1) return first
  if (re.kind === 'einspannung') return T`${first}, $${n.y} = ${kN(re.y)}$, $${n.x} = ${kN(re.x)}$`
  return T`${first}, $${n.y} = ${kN(re.festY)}$, $${n.x} = ${kN(re.festX)}$`
}

function attempt(ref: TaskRef, blocks: readonly LagerBlock[], geo: Rng, rng: Rng): MechTask | null {
  const { main } = mainOf(ref)
  const level = ref.level
  const beam = genBeam(geo, rng, level, new Set(blocks), main)
  // Stufe 1 fragt manchmal nach der senkrechten Festlagerkraft (Momentenpunkt im Loslager)
  const target: LagerTarget = beam.supports.kind === 'einspannung' ? 'einspannung' : level === 1 && geo.chance(0.4) ? 'fest' : 'los'
  const re = solve(beam)
  const values = re.kind === 'festlos' ? [re.los, re.festY, re.festX] : [re.m, re.y, re.x]
  const nice = level === 1 ? isHalf : isQuarter
  if (!values.every(nice)) return null
  if (values.some((v) => Math.abs(ratToNumber(v)) > 40)) return null
  const value = target === 'fest' && re.kind === 'festlos' ? re.festY : values[0]
  if (isZero(value)) return null
  if (level >= 2 && isZero(values[1]) && beam.supports.kind === 'festlos') return null
  const eq = momentEquation(beam, target)
  const steps: GuidedStep[] = []
  const line = beam.loads.find((l): l is LineLoad => l.kind === 'line')
  if (level >= 2) {
    const est = estimateStep(beam, re)
    if (est) steps.push(est)
  }
  if (line) {
    const ls = lineStep(line, rng)
    if (!ls) return null
    steps.push(ls)
  }
  if (level === 1 || level === 3) {
    const w = whichStep(beam, eq, rng)
    if (!w) return null
    steps.push(w)
  }
  const es = equationStep(beam, eq, rng, !!line)
  if (!es) return null
  steps.push(es.step)
  const vs = valueStep(beam, eq, es.wrongs, rng)
  if (!vs) return null
  steps.push(vs.step)
  // freier Modus: die gesuchte Größe zuerst, dann die Kräfte (wie im Lösungsweg)
  const answers: MechAnswer[] = [vs.answer]
  if (level >= 2) {
    const fy = fyStep(beam, re, rng)
    if (!fy) return null
    steps.push(fy.step)
    answers.push(fy.answer)
    const n = unknownNames(beam.supports)
    if (!isZero(fxValue(re))) {
      const fx = fxStep(beam, re, rng)
      if (!fx) return null
      steps.push(fx.step)
      answers.push(fx.answer)
    } else {
      const last = steps[steps.length - 1]
      steps[steps.length - 1] = { ...last, established: [...(Array.isArray(last.established) ? last.established : []), T`${n.x} = 0\ \text{(keine waagrechte Last)}`] }
      answers.push(exactAnswer(n.x, UNIT_KN, ZERO, []))
    }
  }
  if (level === 3) {
    const pr = probeStep(beam, re, rng)
    if (!pr) return null
    steps.push(pr)
  }
  // Hinweis zum Minus nur, wenn ein gezeigtes Ergebnis negativ ist (Stufe 1 zeigt nur die gesuchte Größe)
  const shown = level === 1 ? [value] : values
  const negative = shown.some((v) => ratSign(v) < 0)
  const momentNegative = re.kind === 'einspannung' && ratSign(re.m) < 0
  const forceNegative = level === 1 ? negative && re.kind !== 'einspannung' : (re.kind === 'festlos' ? values : values.slice(1)).some((v) => ratSign(v) < 0)
  const cards = [...new Set(steps.flatMap((st) => st.cards))]
  const s = beam.supports
  const mistake = lagerMistake(ref, beam, re, target, es.wrongs)
  const resultStatics = beamFigure(beam, re)
  return {
    ref,
    target: { kind: target, name: eq.unknown.name, value },
    instruction: level === 1 ? T`Berechne $${eq.unknown.name}$` : 'Berechne die Lagerkräfte',
    note: `${supportText(s)} ${givenNote(beam)}`,
    steps,
    cards,
    resultQuestion: level === 1 ? undefined : 'Lagerkräfte (in positiver Achsrichtung angenommen)',
    resultText: resultTextOf(beam, re, level, eq, value),
    resultNote: !negative
      ? undefined
      : momentNegative && forceNegative
        ? 'Ein negatives Ergebnis heißt: Die Kraft zeigt bzw. das Moment dreht andersherum als angenommen.'
        : momentNegative
          ? 'Ein negatives Ergebnis heißt: Das Moment dreht andersherum als angenommen.'
          : 'Ein negatives Ergebnis heißt: Die Kraft zeigt andersherum als angenommen.',
    statics: beamFigure(beam),
    resultStatics: mistake ? { ...resultStatics, mistake } : resultStatics,
    beam,
    reactions: re,
    blocks,
    form: formOf(beam, level, blocks, target),
    answers,
  }
}

const cache = new Map<string, MechTask>()

export function buildLagerTask(ref: TaskRef): MechTask {
  const key = `${ref.level}:${ref.seed}`
  const hit = cache.get(key)
  if (hit) return hit
  const blocks = lagerTaskBlocks(ref)
  const { main, s } = mainOf(ref)
  const base = `tm-lager:${ref.level}:${main}:${s}`
  // je Form bis zu 40 Mal neue Beträge, dann eine neue Form
  for (let g = 0; g < 60; g++) {
    const mag = createRng(`${base}:mag:${g}`)
    for (let k = 0; k < 40; k++) {
      const found = attempt(ref, blocks, createRng(`${base}:geo:${g}`), mag)
      if (found) {
        // Stufe 3 beginnt mit dem Freischneiden (Schritt 2d-3, eigener Zufall)
        const task = ref.level >= 3 ? withCutStep(found, NOUN_BALKEN) : found
        if (cache.size > 200) cache.clear()
        cache.set(key, task)
        return task
      }
    }
  }
  throw new Error(`Keine Aufgabe für ${key}`)
}

// Werte als Zahl (Tests)
export const valueOf = (r: Rational) => ratToNumber(r)
