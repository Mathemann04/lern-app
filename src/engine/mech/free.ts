import type { EntryGroup, FreeTask, FreeVerdict } from '../check/freeTask.ts'
import type { Explanation } from '../explain/texts.ts'
import { evaluate } from '../expr/evaluate.ts'
import type { Expr } from '../expr/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { mechErrorRule } from './errorRules.ts'

// Freier Modus der Lagerkräfte (M11 Schritt 1b-2a, docs/PLAN-M11.md): alle gesuchten Größen selbst ausrechnen und
// eintippen, je Größe ein Kästchen mit der Einheit dahinter. Stufen 1 bis 3 rechnen genau (Vielfache von 1/4, auch als
// gekürzter Bruch), Stufe 4 mit gerundeten Zahlen: Kräfte und Momente auf zwei Stellen nach dem Komma, Winkel auf eine;
// richtig ist, was höchstens 1 % bzw. 0,01 daneben liegt (Winkel 0,3°), bis 4 % heißt „Fast: Prüfe deine Rundung“
// (zählt nicht als Fehler). Typische Fehler kommen aus den falschen Antworten der Schritte. Ein Folgefehler (mit dem
// falschen Wert eines anderen Kästchens richtig weitergerechnet) wird nicht noch einmal angestrichen. Kästchen dürfen leer
// bleiben: Stimmt alles Eingetragene, heißt es „Bisher richtig“. Ziffern-Tipp wie die „Lösungsstellen“ der Übungsblätter,
// aber mit Vorzeichen und mit dem Namen der Größe.

export type MechAnswerWrong = { readonly rule: string; readonly value: number; readonly why?: Explanation }

// Folgewert aus anderen Kästchen: linear (Wert + slope · (Eingabe in from − richtiger Wert von from)), Betrag oder Winkel
// aus den Kästchen x und y (Anteile der Kraft); sum: linear aus mehreren Kästchen (Schritt 3b, mehrteilige Tragwerke: Jede
// Größe der Kette hängt von den schon gerechneten ab)
export type MechFollow =
  | { readonly kind: 'linear'; readonly from: number; readonly slope: number }
  | { readonly kind: 'magnitude' | 'angle'; readonly x: number; readonly y: number }
  | { readonly kind: 'sum'; readonly terms: readonly { readonly from: number; readonly slope: number }[] }

export type MechAnswer = {
  // Name (LaTeX), z. B. F_{Ax}, M_A, \alpha
  readonly name: string
  // Einheit (LaTeX), z. B. \mathrm{kN}, \mathrm{kN{\cdot}m}, ^\circ
  readonly unit: string
  // richtiger Wert, wie ihn der Lösungsweg zeigt (Stufe 4 gerundet)
  readonly value: number
  // genauer Wert, ebenfalls richtig
  readonly exact: number
  // null: genau (Stufen 1 bis 3), sonst Stellen nach dem Komma (Stufe 4: 2, Winkel 1)
  readonly decimals: number | null
  // Winkel in Grad zwischen 0° und 360° (Richtung einer Kraft)
  readonly angle?: true
  readonly wrongs: readonly MechAnswerWrong[]
  readonly follow?: MechFollow
  // genauer Wert mit Wurzel (Fachwerke, Schritt 5a): Auch 3\sqrt{2} oder \frac{\sqrt{5}}{2} gilt als fertig
  readonly surd?: true
}

export const UNIT_KN = String.raw`\mathrm{kN}`
export const UNIT_KNM = String.raw`\mathrm{kN{\cdot}m}`
export const UNIT_DEG = String.raw`^\circ`

// ---------------------------------------------------------------- Toleranzen

const tolerance = (a: Pick<MechAnswer, 'decimals' | 'angle'>, target: number) =>
  a.decimals === null ? 1e-9 : a.angle ? 0.3 : Math.max(0.01 * Math.abs(target), 0.01) + 1e-9
// Werte typischer Fehler gehen auch in den Stufen 1 bis 3 oft nicht auf (z. B. Drittel): auf zwei Stellen gerundet zählen sie
const wrongTolerance = (a: Pick<MechAnswer, 'decimals' | 'angle'>, target: number) => (a.decimals === null ? Math.max(0.005 * Math.abs(target), 0.005) + 1e-9 : tolerance(a, target))
const closeTolerance = (a: Pick<MechAnswer, 'angle'>, target: number) => (a.angle ? 2 : Math.max(0.04 * Math.abs(target), 0.04))
const near = (a: Pick<MechAnswer, 'decimals' | 'angle'>, x: number, target: number) => Math.abs(x - target) <= tolerance(a, target)
export const isRightValue = (a: Pick<MechAnswer, 'decimals' | 'angle' | 'value' | 'exact'>, x: number) => near(a, x, a.value) || near(a, x, a.exact)

// Werte typischer Fehler für eine Antwort: ohne solche, die als richtig gälten, ohne doppelte (der erste Fehler gewinnt)
export function freeWrongs(a: Pick<MechAnswer, 'decimals' | 'angle' | 'value' | 'exact'>, list: readonly MechAnswerWrong[]): MechAnswerWrong[] {
  const out: MechAnswerWrong[] = []
  for (const w of list) {
    if (!Number.isFinite(w.value) || isRightValue(a, w.value) || Math.abs(w.value - a.value) <= wrongTolerance(a, w.value)) continue
    if (out.some((o) => Math.abs(o.value - w.value) <= wrongTolerance(a, w.value))) continue
    out.push(w)
  }
  return out
}

// ---------------------------------------------------------------- Eingabe lesen

type Read = { readonly value: number | null; readonly expr: Expr | null; readonly problem: 'empty' | string | null }

// Einheit oder Gradzeichen am Ende (sie stehen schon hinter dem Kästchen)
const UNIT_AT_END = /(\\[,;: !]|\\quad|\s|~)*(\\(?:mathrm|text|operatorname)\{\s*k?N\s*(?:\{?\\cdot\}?\s*)?m?\s*\}|k?N\s*(?:\\cdot\s*)?m?|\^\{?\\circ\}?|°|\\degree)$/

function children(e: Expr): readonly Expr[] {
  switch (e.kind) {
    case 'add':
      return e.terms
    case 'mul':
      return e.factors
    case 'neg':
    case 'root':
    case 'fn':
      return [e.arg]
    case 'div':
      return [e.num, e.den]
    case 'pow':
      return [e.base, e.exp]
    case 'log':
      return [e.base, e.arg]
    default:
      return []
  }
}

function firstVariable(e: Expr): string | null {
  if (e.kind === 'var') return e.name
  for (const c of children(e)) {
    const v = firstVariable(c)
    if (v) return v
  }
  return null
}

export function readMechEntry(raw: string): Read {
  let latex = raw.trim()
  // „F_B = 3,25“: nur der Wert nach dem Gleichheitszeichen
  const eq = latex.lastIndexOf('=')
  if (eq >= 0) latex = latex.slice(eq + 1)
  latex = latex.replace(UNIT_AT_END, '').trim()
  if (latex === '') return { value: null, expr: null, problem: 'empty' }
  const parsed = parseLatex(latex)
  if (!parsed.ok) return { value: null, expr: null, problem: parsed.message }
  const name = firstVariable(parsed.expr)
  if (name !== null) return { value: null, expr: null, problem: `Gesucht ist eine Zahl. Was soll $${name}$ bedeuten?` }
  const value = evaluate(parsed.expr, {})
  if (!Number.isFinite(value)) return { value: null, expr: null, problem: 'Diese Zahl ist nicht definiert.' }
  return { value, expr: parsed.expr, problem: null }
}

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b))

// fertig ausgerechnet: ganze Zahl, Kommazahl oder gekürzter Bruch (mit Vorzeichen)
export function isFinished(e: Expr): boolean {
  if (e.kind === 'num') return e.decimal === true || e.value.d === 1n
  if (e.kind === 'neg') return e.arg.kind !== 'neg' && isFinished(e.arg)
  if (e.kind === 'div') {
    const top = e.num.kind === 'neg' ? e.num.arg : e.num
    const den = e.den
    if (top.kind !== 'num' || den.kind !== 'num' || top.decimal || den.decimal || top.value.d !== 1n || den.value.d !== 1n) return false
    const n = top.value.n < 0n ? -top.value.n : top.value.n
    return den.value.n > 1n && gcd(n, den.value.n) === 1n
  }
  return false
}

const isSquareFree = (n: bigint) => {
  for (let p = 2n; p * p <= n; p++) if (n % (p * p) === 0n) return false
  return true
}
// k·√r mit ganzem k und quadratfreiem r, auch √r allein
function isRootTerm(e: Expr): boolean {
  if (e.kind === 'root') return e.arg.kind === 'num' && e.arg.value.d === 1n && e.arg.value.n > 1n && isSquareFree(e.arg.value.n)
  return e.kind === 'mul' && e.factors.length === 2 && e.factors[0].kind === 'num' && e.factors[0].value.d === 1n && isRootTerm(e.factors[1])
}
export function isFinishedRoot(e: Expr): boolean {
  if (e.kind === 'neg') return e.arg.kind !== 'neg' && isFinishedRoot(e.arg)
  if (e.kind === 'div') return isRootTerm(e.num.kind === 'neg' ? e.num.arg : e.num) && e.den.kind === 'num' && e.den.value.d === 1n
  return isRootTerm(e)
}

// ---------------------------------------------------------------- Prüfen

type Status =
  | { readonly kind: 'empty' | 'right' | 'follow' | 'form' | 'turned' | 'close' }
  | { readonly kind: 'wrong'; readonly rule: string | null; readonly why?: Explanation }

const polar = (x: number, y: number) => {
  const a = (Math.atan2(y, x) * 180) / Math.PI
  return a < 0 ? a + 360 : a
}

// Rundung eines eingetippten Werts (zwei Stellen, mit etwas Spielraum): Wer mit dem ungerundeten eigenen Wert weiterrechnet,
// liegt um so viel mal der Steigung daneben (Befund der unabhängigen Prüfung vom 16.11.2026)
const TYPED_ROUNDING = 0.0055

// Wert, der mit den eingetippten Werten der anderen Kästchen richtig gerechnet wäre, und wie weit er wegen deren Rundung
// abweichen darf; null, wenn diese fehlen oder alle richtig sind (dann ist es kein Folgefehler)
function followValue(answers: readonly MechAnswer[], a: MechAnswer, values: readonly (number | null)[]): { readonly value: number; readonly slack: number } | null {
  const f = a.follow
  if (!f) return null
  const wrongAt = (i: number) => values[i] !== null && !isRightValue(answers[i], values[i]!)
  if (f.kind === 'linear') {
    const x = values[f.from]
    if (x === null || !wrongAt(f.from)) return null
    return { value: a.value + f.slope * (x - answers[f.from].value), slack: Math.abs(f.slope) * TYPED_ROUNDING }
  }
  if (f.kind === 'sum') {
    // alle Quellen eingetragen, mindestens eine davon falsch
    if (f.terms.some((t) => values[t.from] === null) || !f.terms.some((t) => wrongAt(t.from))) return null
    const value = f.terms.reduce((acc, t) => acc + t.slope * (values[t.from]! - answers[t.from].value), a.value)
    return { value, slack: f.terms.reduce((acc, t) => acc + Math.abs(t.slope), 0) * TYPED_ROUNDING }
  }
  const x = values[f.x]
  const y = values[f.y]
  if (x === null || y === null || !(wrongAt(f.x) || wrongAt(f.y))) return null
  // beide Anteile gerundet: Betrag höchstens √2 · Rundung daneben, der Winkel um diese Strecke durch den Betrag (Bogenmaß)
  const shift = Math.SQRT2 * TYPED_ROUNDING
  if (f.kind === 'magnitude') return { value: Math.hypot(x, y), slack: shift }
  const length = Math.hypot(x, y)
  return length === 0 ? null : { value: polar(x, y), slack: (Math.min(1, shift / length) * 180) / Math.PI }
}

// Abstand zweier Werte; bei Winkeln über den kürzeren Weg (359,9° liegt neben 0°)
const gap = (a: Pick<MechAnswer, 'angle'>, x: number, y: number) => (a.angle ? Math.abs((((x - y) % 360) + 540) % 360 - 180) : Math.abs(x - y))

function statusOf(answers: readonly MechAnswer[], i: number, read: Read, values: readonly (number | null)[]): Status {
  const a = answers[i]
  const x = read.value
  if (x === null) return { kind: 'empty' }
  if (isRightValue(a, x)) return { kind: read.expr && (isFinished(read.expr) || (a.surd === true && isFinishedRoot(read.expr))) ? 'right' : 'form' }
  const follow = followValue(answers, a, values)
  if (follow !== null && gap(a, x, follow.value) <= wrongTolerance(a, follow.value) + follow.slack) return { kind: 'follow' }
  if (a.angle) {
    const turns = (x - a.value) / 360
    if (Math.round(turns) !== 0 && Math.abs(turns - Math.round(turns)) * 360 <= tolerance(a, a.value)) return { kind: 'turned' }
  }
  // typischer Fehler: der nächste Wert (bei gleichem Abstand der erste)
  let best: MechAnswerWrong | null = null
  for (const w of a.wrongs) if (Math.abs(x - w.value) <= wrongTolerance(a, w.value) && (!best || Math.abs(x - w.value) < Math.abs(x - best.value))) best = w
  if (best) return { kind: 'wrong', rule: best.rule, why: best.why }
  if (a.decimals !== null && [a.value, a.exact].some((v) => Math.abs(x - v) <= closeTolerance(a, v))) return { kind: 'close' }
  return { kind: 'wrong', rule: null }
}

// „A“, „A und B“, „A, B und C“
function list(names: readonly string[]): string {
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}`
}

export function checkMechEntries(answers: readonly MechAnswer[], input: readonly (readonly string[])[]): FreeVerdict {
  const reads = answers.map((_, i) => readMechEntry(input[i]?.[0] ?? ''))
  const marksWhere = (pick: (i: number) => boolean) => answers.map((_, i) => [pick(i)])
  if (reads.every((r) => r.problem === 'empty'))
    return { kind: 'unreadable', title: 'Noch nichts eingetragen.', message: 'Trage deine Ergebnisse in die Kästchen ein.', marks: marksWhere(() => false) }
  const unread = reads.findIndex((r) => r.problem !== null && r.problem !== 'empty')
  if (unread >= 0)
    return { kind: 'unreadable', title: 'Das kann ich noch nicht lesen.', message: reads[unread].problem!, marks: marksWhere((i) => reads[i].problem !== null && reads[i].problem !== 'empty') }

  const values = reads.map((r) => r.value)
  const status = answers.map((_, i) => statusOf(answers, i, reads[i], values))
  const name = (i: number) => `$${answers[i].name}$`
  const where = (kind: Status['kind']) => status.flatMap((s, i) => (s.kind === kind ? [i] : []))

  const wrong = where('wrong')
  if (wrong.length > 0) {
    const follow = where('follow')
    const followNote =
      follow.length === 0 ? '' : ` ${list(follow.map(name))} hast du mit ${follow.length === 1 && wrong.length === 1 ? 'deinem Wert' : 'deinen Werten'} richtig weitergerechnet.`
    const marks = marksWhere((i) => status[i].kind === 'wrong')
    const errorAt = wrong.find((i) => {
      const s = status[i]
      return s.kind === 'wrong' && s.rule !== null
    })
    if (errorAt !== undefined) {
      const s = status[errorAt]
      const rule = mechErrorRule(s.kind === 'wrong' ? s.rule! : '')
      const why = (s.kind === 'wrong' && s.why) || rule.why
      const others = wrong.filter((i) => i !== errorAt)
      const message =
        answers.length === 1
          ? undefined
          : `Er steckt in ${name(errorAt)}.${others.length === 0 ? '' : ` Auch ${list(others.map(name))} ${others.length === 1 ? 'stimmt' : 'stimmen'} noch nicht.`}${followNote}`
      return { kind: 'wrong', title: 'Nicht ganz.', error: { id: rule.id, name: rule.name, why }, message, marks }
    }
    const message =
      answers.length === 1
        ? 'Rechne noch einmal nach. Wenn du nicht weiterkommst, helfen dir die Ziffern, der Lösungsweg oder der geführte Modus.'
        : `Noch nicht richtig: ${list(wrong.map(name))} (markiert). Rechne ${wrong.length === 1 ? 'diesen Wert' : 'diese Werte'} noch einmal nach.${followNote}`
    return { kind: 'wrong', title: 'Das stimmt noch nicht.', message, marks }
  }

  const form = where('form')
  if (form.length > 0)
    return {
      kind: 'unfinished',
      title: 'Richtig gerechnet, aber noch nicht fertig.',
      message: 'Rechne die markierten Werte ganz aus: als Kommazahl oder als gekürzten Bruch.',
      marks: marksWhere((i) => form.includes(i)),
    }
  const turned = where('turned')
  if (turned.length > 0)
    return {
      kind: 'unfinished',
      title: 'Fast: Die Richtung stimmt.',
      message: 'Gib den Winkel zwischen $0^\\circ$ und $360^\\circ$ an, gegen den Uhrzeigersinn ab der positiven $x$-Achse gemessen.',
      marks: marksWhere((i) => turned.includes(i)),
    }
  const close = where('close')
  if (close.length > 0)
    return {
      kind: 'unfinished',
      title: 'Fast: Prüfe deine Rundung.',
      message: 'Rechne mit allen Stellen weiter und runde erst am Ende: Kräfte und Momente auf zwei Stellen nach dem Komma, Winkel auf eine. Das zählt nicht als Fehler.',
      marks: marksWhere((i) => close.includes(i)),
    }
  const empty = where('empty')
  if (empty.length > 0)
    return {
      kind: 'unfinished',
      title: 'Bisher richtig.',
      message: `Es fehl${empty.length === 1 ? 't' : 'en'} noch ${list(empty.map(name))}.`,
      marks: marksWhere((i) => empty.includes(i)),
    }
  return { kind: 'correct', title: 'Richtig!' }
}

// ---------------------------------------------------------------- Ziffern-Tipp

export type AnswerDigits = { readonly label: string; readonly negative: boolean; readonly digits: string }

// Ziffern des gezeigten Ergebnisses ohne Komma, Einheit und führende Nullen (genaue Werte sind Vielfache von 1/4, also
// höchstens zwei Stellen nach dem Komma)
export function answerDigits(a: MechAnswer): AnswerDigits {
  const d = a.decimals ?? 2
  const f = 10 ** d
  const r = Math.round(a.value * f) / f
  let s = Math.abs(r).toFixed(d)
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '')
  const digits = s.replace('.', '').replace(/^0+(?=\d)/, '')
  return { label: a.name, negative: r < 0, digits }
}

// ---------------------------------------------------------------- Anschluss

export function prepareMechFreeTask(answers: readonly MechAnswer[]): FreeTask {
  const entries: EntryGroup[] = answers.map((a) => ({ shape: 'number', label: `${a.name} =`, count: 1, suffix: a.angle ? UNIT_DEG : String.raw`\,${a.unit}` }))
  return {
    answerLabel: '',
    inputLabel: 'Deine Ergebnisse',
    keyboard: { kind: 'vector' },
    entries,
    checkEntries: (input) => checkMechEntries(answers, input),
    check: (latex) => checkMechEntries(answers, [[latex]]),
    digits: answers.map(answerDigits),
  }
}
