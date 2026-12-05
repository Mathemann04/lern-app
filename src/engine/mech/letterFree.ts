import type { EntryGroup, FreeTask, FreeVerdict } from '../check/freeTask.ts'
import type { Explanation } from '../explain/texts.ts'
import { evaluate } from '../expr/evaluate.ts'
import type { Expr } from '../expr/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { ratToNumber } from '../rational.ts'
import { mechErrorRule } from './errorRules.ts'
import { type LetterAnswer, einheitWhy } from './letterTasks.ts'
import { type Dim, type LenUnit, type Letter, type LetterEnv, LETTER_TEX, pValue } from './letters.ts'

// Freier Modus der Stufe 5 (M11 Schritt 1b-2c): Ergebnisse als Term in den Buchstaben der Aufgabe eintippen (F, G, q_0,
// M_0 und a bzw. l). Geprüft wird an festen Stellen mit verschiedenen Werten der Buchstaben: gleich an allen Stellen heißt
// richtig, jede gleichwertige Form zählt. Typische Fehler und Folgefehler wie bei den Zahlen (free.ts). Passt ein falsches
// Ergebnis zu keinem typischen Fehler, hilft die Einheitenprobe: Hat es nicht die Einheit einer Kraft bzw. eines Moments,
// heißt der Fehler „Einheiten passen nicht“. Gerundete Kommazahlen statt Brüchen: „Fast“, zählt nicht als Fehler.

// Stellen zum Vergleichen (alle Buchstaben positiv, verschieden, ohne einfache Verhältnisse)
const ENVS: readonly LetterEnv[] = [
  { F: 1.37, G: 2.91, q: 0.73, M: 3.17, L: 1.71 },
  { F: 2.23, G: 0.61, q: 1.93, M: 0.83, L: 0.97 },
  { F: 0.89, G: 1.79, q: 2.63, M: 1.41, L: 2.29 },
  { F: 3.71, G: 1.13, q: 0.47, M: 2.27, L: 1.23 },
]

type Read = { readonly values: readonly number[] | null; readonly expr: Expr | null; readonly problem: 'empty' | string | null }


function variables(e: Expr, out: Set<string>): Set<string> {
  if (e.kind === 'var') out.add(e.name)
  else if (e.kind === 'add') e.terms.forEach((t) => variables(t, out))
  else if (e.kind === 'mul') e.factors.forEach((t) => variables(t, out))
  else if (e.kind === 'neg' || e.kind === 'root' || e.kind === 'fn') variables(e.arg, out)
  else if (e.kind === 'div') {
    variables(e.num, out)
    variables(e.den, out)
  } else if (e.kind === 'pow') {
    variables(e.base, out)
    variables(e.exp, out)
  } else if (e.kind === 'log') {
    variables(e.base, out)
    variables(e.arg, out)
  }
  return out
}

const envFor = (env: LetterEnv, unit: LenUnit): Record<string, number> => ({ F: env.F, G: env.G, q_0: env.q, M_0: env.M, [unit]: env.L })

const listing = (items: readonly string[]) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} und ${items[items.length - 1]}`)

export function readLetterEntry(raw: string, letters: readonly Letter[], unit: LenUnit): Read {
  let latex = raw.trim()
  // „F_B = …“: nur der Term hinter dem Gleichheitszeichen
  const eq = latex.lastIndexOf('=')
  if (eq >= 0) latex = latex.slice(eq + 1).trim()
  if (latex === '') return { values: null, expr: null, problem: 'empty' }
  const parsed = parseLatex(latex)
  if (!parsed.ok) return { values: null, expr: null, problem: parsed.message }
  const allowed = new Set([...letters.map((l) => LETTER_TEX[l]), unit])
  const unknown = [...variables(parsed.expr, new Set())].filter((v) => !allowed.has(v))
  if (unknown.length > 0) {
    const which = listing([...allowed].map((v) => `$${v}$`))
    return { values: null, expr: null, problem: `Was soll $${unknown[0]}$ bedeuten? In dieser Aufgabe gibt es ${which}.` }
  }
  const values = ENVS.map((env) => evaluate(parsed.expr, envFor(env, unit)))
  if (values.some((v) => !Number.isFinite(v))) return { values: null, expr: null, problem: 'Dieser Term ist nicht überall definiert.' }
  return { values, expr: parsed.expr, problem: null }
}

const same = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))
const sameAll = (xs: readonly number[], ys: readonly number[]) => xs.every((x, i) => same(x, ys[i]))
const valuesOf = (a: LetterAnswer['value']) => ENVS.map((env) => pValue(a, env))
// Größe der einzelnen Glieder: gerundete Brüche weichen um einen Teil davon ab, auch wenn sich die Glieder fast aufheben
const sizesOf = (a: LetterAnswer['value']) => ENVS.map((env) => a.reduce((acc, m) => acc + Math.abs(pValue([m], env)), 0))
const closeAll = (xs: readonly number[], ys: readonly number[], sizes: readonly number[]) => xs.every((x, i) => Math.abs(x - ys[i]) <= 0.01 * Math.max(sizes[i], 1e-6) + 1e-9)

// Einheitenprobe an einer eingetippten Eingabe: Längen doppelt so groß (q_0 halb, M_0 doppelt) und alle Kräfte dreimal
// so groß; eine Kraft bleibt bzw. verdreifacht sich, ein Moment verdoppelt bzw. verdreifacht sich
export function hasDim(expr: Expr, dim: Dim, unit: LenUnit): boolean {
  const ratio = dim === 'force' ? 1 : 2
  for (const env of ENVS) {
    const v = evaluate(expr, envFor(env, unit))
    const longer = evaluate(expr, envFor({ ...env, L: env.L * 2, q: env.q / 2, M: env.M * 2 }, unit))
    const stronger = evaluate(expr, envFor({ ...env, F: env.F * 3, G: env.G * 3, q: env.q * 3, M: env.M * 3 }, unit))
    if (!same(longer, ratio * v) || !same(stronger, 3 * v)) return false
  }
  return true
}

type Status =
  | { readonly kind: 'empty' | 'right' | 'follow' | 'close' }
  | { readonly kind: 'wrong'; readonly rule: string | null; readonly why?: Explanation }

function followValues(answers: readonly LetterAnswer[], a: LetterAnswer, reads: readonly Read[]): number[] | null {
  if (!a.follow) return null
  const wrongAt = (i: number) => reads[i].values !== null && !sameAll(reads[i].values!, valuesOf(answers[i].value))
  if (!a.follow.some((f) => wrongAt(f.from))) return null
  if (a.follow.some((f) => reads[f.from].values === null)) return null
  const base = valuesOf(a.value)
  return base.map((v, k) => v + a.follow!.reduce((acc, f) => acc + ratToNumber(f.slope) * ENVS[k].L ** (f.pow ?? 0) * (reads[f.from].values![k] - valuesOf(answers[f.from].value)[k]), 0))
}

// Grenzfall: Grenze aus der eingetippten Lagerkraft (dort null gesetzt und nach dem Buchstaben aufgelöst), wenn diese falsch ist
function limitFollowValues(answers: readonly LetterAnswer[], a: LetterAnswer, reads: readonly Read[], unit: LenUnit): number[] | null {
  const lf = a.limitFollow
  if (!lf) return null
  const src = reads[lf.from]
  if (src.values === null || src.expr === null || sameAll(src.values, valuesOf(answers[lf.from].value))) return null
  const key = lf.letter === 'q' ? 'q_0' : lf.letter === 'M' ? 'M_0' : lf.letter
  const out: number[] = []
  for (const env of ENVS) {
    const vars = envFor(env, unit)
    const at = (x: number) => evaluate(src.expr!, { ...vars, [key]: x })
    const b = at(1) - at(0)
    // nur, wenn die eingetippte Lagerkraft linear von der Last abhängt
    if (Math.abs(b) < 1e-12 || !same(at(2) - at(0), 2 * b)) return null
    out.push(-at(0) / b)
  }
  return out
}

function statusOf(answers: readonly LetterAnswer[], i: number, reads: readonly Read[], unit: LenUnit): Status {
  const a = answers[i]
  const r = reads[i]
  if (r.values === null) return { kind: 'empty' }
  const right = valuesOf(a.value)
  if (sameAll(r.values, right)) return { kind: 'right' }
  const follow = followValues(answers, a, reads) ?? limitFollowValues(answers, a, reads, unit)
  if (follow && sameAll(r.values, follow)) return { kind: 'follow' }
  for (const w of a.wrongs) if (sameAll(r.values, valuesOf(w.value))) return { kind: 'wrong', rule: w.rule, why: w.why }
  if (closeAll(r.values, right, sizesOf(a.value))) return { kind: 'close' }
  if (r.expr && !hasDim(r.expr, a.dim, unit)) return { kind: 'wrong', rule: 'tm-einheit', why: einheitWhy(unit) }
  return { kind: 'wrong', rule: null }
}

export function checkLetterEntries(answers: readonly LetterAnswer[], letters: readonly Letter[], unit: LenUnit, input: readonly (readonly string[])[]): FreeVerdict {
  const reads = answers.map((_, i) => readLetterEntry(input[i]?.[0] ?? '', letters, unit))
  const marksWhere = (pick: (i: number) => boolean) => answers.map((_, i) => [pick(i)])
  if (reads.every((r) => r.problem === 'empty'))
    return { kind: 'unreadable', title: 'Noch nichts eingetragen.', message: 'Trage deine Ergebnisse in die Kästchen ein.', marks: marksWhere(() => false) }
  const unread = reads.findIndex((r) => r.problem !== null && r.problem !== 'empty')
  if (unread >= 0)
    return { kind: 'unreadable', title: 'Das kann ich noch nicht lesen.', message: reads[unread].problem!, marks: marksWhere((i) => reads[i].problem !== null && reads[i].problem !== 'empty') }
  const status = answers.map((_, i) => statusOf(answers, i, reads, unit))
  const name = (i: number) => `$${answers[i].name}$`
  const where = (kind: Status['kind']) => status.flatMap((s, i) => (s.kind === kind ? [i] : []))
  const wrong = where('wrong')
  if (wrong.length > 0) {
    const follow = where('follow')
    const followNote = follow.length === 0 ? '' : ` ${listing(follow.map(name))} hast du mit ${follow.length === 1 && wrong.length === 1 ? 'deinem Ergebnis' : 'deinen Ergebnissen'} richtig weitergerechnet.`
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
          : `Er steckt in ${name(errorAt)}.${others.length === 0 ? '' : ` Auch ${listing(others.map(name))} ${others.length === 1 ? 'stimmt' : 'stimmen'} noch nicht.`}${followNote}`
      return { kind: 'wrong', title: 'Nicht ganz.', error: { id: rule.id, name: rule.name, why }, message, marks }
    }
    const message =
      answers.length === 1
        ? 'Rechne noch einmal nach. Wenn du nicht weiterkommst, hilft dir der Lösungsweg oder der geführte Modus.'
        : `Noch nicht richtig: ${listing(wrong.map(name))} (markiert). Rechne ${wrong.length === 1 ? 'dieses Ergebnis' : 'diese Ergebnisse'} noch einmal nach.${followNote}`
    return { kind: 'wrong', title: 'Das stimmt noch nicht.', message, marks }
  }
  const close = where('close')
  if (close.length > 0)
    return {
      kind: 'unfinished',
      title: 'Fast: Schreibe die Zahlen genau.',
      message: 'Das stimmt bis auf Rundung. Mit Buchstaben rechnest du genau weiter: Brüche wie $\\frac{1}{3}$ statt $0{,}33$. Das zählt nicht als Fehler.',
      marks: marksWhere((i) => close.includes(i)),
    }
  const empty = where('empty')
  if (empty.length > 0)
    return {
      kind: 'unfinished',
      title: 'Bisher richtig.',
      message: `Es fehl${empty.length === 1 ? 't' : 'en'} noch ${listing(empty.map(name))}.`,
      marks: marksWhere((i) => empty.includes(i)),
    }
  return { kind: 'correct', title: 'Richtig!' }
}

export function prepareLetterFreeTask(answers: readonly LetterAnswer[], letters: readonly Letter[], unit: LenUnit): FreeTask {
  const entries: EntryGroup[] = answers.map((a) => ({ shape: 'number', label: `${a.name} =`, count: 1 }))
  return {
    answerLabel: '',
    inputLabel: 'Deine Ergebnisse',
    keyboard: { kind: 'rearrange', letters: [...letters.map((l) => LETTER_TEX[l]), unit], root: false },
    entries,
    checkEntries: (input) => checkLetterEntries(answers, letters, unit, input),
    check: (latex) => checkLetterEntries(answers, letters, unit, [[latex]]),
  }
}
