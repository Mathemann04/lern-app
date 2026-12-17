import { type LineCandidate, equationCandidates, interceptOf, lineContent } from '../curve/tangentSteps.ts'
import { type EVal, type TFn, type TTerm, type TangentFamily, TANGENT_FAMILIES, evAdd, evEq, evLatex, evNumber, evOf, evScale, evSub, lineLatex, listText, termExact, termValue } from '../curve/tangentFns.ts'
import { durchEquation, linesText, pairText, toX0 } from '../curve/tangentKinds.ts'
import { type TangentKind, type TangentTask, buildTangentTask, horizontalText, pointCandidates, pointContent, probeClaim, tangentKindsAt } from '../curve/tangentTasks.ts'
import type { Chosen, ExamEntries, ExamItem, ExamOption, ExamPart, ExamTask } from '../exam/types.ts'
import type { Explanation } from '../explain/texts.ts'
import { evaluate } from '../expr/evaluate.ts'
import type { GuidedStep } from '../guided/types.ts'
import { parseLatex } from '../parse/latex.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { type Rational, ZERO, isZero, rat, ratAdd, ratDiv, ratEq, ratToNumber } from '../rational.ts'
import { polyAt, polyValue } from '../analysis/signChart.ts'
import { ratLatex } from '../curve/rationalFn.ts'
import type { Level } from '../tasks/taskNumber.ts'
import { type ListWrong, type NumberWrong, type TermWrong, listEntries, numberEntries, termEntries } from './curveEntries.ts'
import { hasChoices, rationalOf, stepItem } from './items.ts'

// Klausuraufgabe „Tangenten“ (M13 Schritt 7c; in 15 der 16 Altklausuren, 2 bis 9 Punkte). Die Fragen sind die Schritte der Frage
// „Tangenten“ der Tätigkeit „Funktion untersuchen“ (curve/tangentTasks.ts, curve/tangentKinds.ts) in Stufe 4 oder 5, aufgeteilt
// in Teile wie in der Klausur: meist waagrechte Tangenten mit „Extremum ja oder nein?“ (auch zusammen mit der Tangente an einer
// Stelle), seltener Tangente an einer Stelle allein, mit Punktprobe, durch einen Punkt außerhalb, Parameter so wählen und parallele
// Tangenten. Alles zuerst auf Papier. Folgefehler: Berührpunkt und Steigung rechnen mit der eigenen Ableitung weiter, die
// Tangentengleichung mit dem eigenen Berührpunkt, die Punktprobe mit der eigenen Tangente, die Tangenten mit den eigenen Stellen.

export const TANGENT_EXAM_TASK = 5

type Pick = { readonly kind: TangentKind; readonly level: Level }
const picks = (kind: TangentKind, level: Level, times = 1): Pick[] => Array.from({ length: times }, () => ({ kind, level }))
// Arten mit ihrer Stufe in der Tätigkeit; so oft in der Liste, wie sie in den Altklausuren ungefähr vorkommen
export const EXAM_PICKS: readonly Pick[] = [
  ...picks('waagrecht', 4, 3),
  ...picks('waagrecht', 5, 2),
  ...picks('beides', 5, 3),
  ...picks('stelle', 4),
  ...picks('probe', 4),
  ...picks('durch', 4),
  ...picks('durch', 5),
  ...picks('parameter', 4),
  ...picks('parameter', 5),
  ...picks('parallel', 4),
  ...picks('parallel', 5),
]

// Punkte je Schritt (Id der Tätigkeit); die Ableitung bei einer Geraden g (parallel) ist leichter
const POINTS: Readonly<Record<string, number>> = {
  ableitung: 1.5,
  ableitungen: 1.5,
  stellen: 1.5,
  art: 1.5,
  tangenten: 1,
  punkt: 1,
  gleichung: 1,
  probe: 1,
  ansatz: 1.5,
  beruehrstellen: 1.5,
  werte: 1,
  parameter: 1.5,
  paar: 1.5,
}

const SEMICOLON = 'Mehrere Stellen trennst du mit Semikolon, z. B. $-2; 3$.'
const KEYBOARD = { kind: 'derivative', constants: true } as const
// Kästchen ohne eigenen Wert: ausdrücklich, sonst nähme die Auswertung Object.prototype.valueOf (das Objekt selbst) als Wert
const NO_VALUE = () => null

// ---------------------------------------------------------------- Werte der Antworten

// Stellen einer Antwort wie „$x = -4$ und $x = 1$“ (nur ganze Zahlen, sonst null: dann kein Folgefehler)
export function xsOfContent(content: string): number[] | null {
  const found = [...content.matchAll(/\$x(?:_0)? = ([^$]+)\$/g)]
  if (found.length === 0) return null
  const xs: number[] = []
  for (const m of found) {
    const parsed = parseLatex(m[1].trim())
    if (!parsed.ok) return null
    const v = evaluate(parsed.expr, {})
    if (!Number.isFinite(v)) return null
    xs.push(v)
  }
  return xs
}
// eigene Stellen als Brüche (höchstens vier, kleine Nenner), aufsteigend; null: nicht lesbar
function rationalsOf(xs: readonly number[] | null): Rational[] | null {
  if (!xs || xs.length === 0 || xs.length > 4) return null
  const out = xs.map((x) => (Math.abs(x) <= 50 ? rationalOf(x, 100) : null))
  return out.every((r) => r !== null) ? (out as Rational[]).sort((a, b) => ratToNumber(a) - ratToNumber(b)) : null
}
const sameXs = (a: readonly Rational[], b: readonly number[]) => a.length === b.length && [...b].sort((x, y) => x - y).every((x, i) => ratEq(a[i], rat(x)))

type XsValue = { readonly xs: readonly number[] }
type DerivValue = { readonly d: TTerm }
type PointValue = { readonly y: EVal; readonly m: EVal }
type LineValue = { readonly m: EVal; readonly b: EVal }
const valueOf = <T>(option: ExamOption): T | null => (option.value && typeof option.value === 'object' ? (option.value as T) : null)
const ownXs = (option: ExamOption): Rational[] | null => rationalsOf(valueOf<XsValue>(option)?.xs ?? xsOfContent(option.content))

// Werte mit den eigenen Antworten dürfen größer und krummer sein als die der Aufgabe (sonst fehlten Folgefehler), nur exakt darstellbar
const evOwn = (v: EVal | null): v is EVal => v !== null && Math.abs(evNumber(v)) <= 1e6 && v.length <= 2 && v.every((t) => t.c.d <= 100_000n && Math.abs(t.n) <= 6)

// Wert eines Terms an einer Stelle als Bruch: an ganzen Stellen termExact; sonst nur ohne e-Funktion und Winkelfunktion
function exactAt(t: TTerm, x: Rational): EVal | null {
  if (x.d === 1n) return termExact(t, Number(x.n))
  if (t.parts.some((p) => p.k !== 0 || p.trig || p.n)) return null
  let v: Rational = ZERO
  for (const p of t.parts) v = ratAdd(v, polyAt(p.poly, x))
  if (t.den) {
    const d = polyAt(t.den.poly, x)
    if (isZero(d)) return null
    for (let i = 0; i < t.den.power; i++) v = ratDiv(v, d)
  }
  return evOf(v)
}

// ---------------------------------------------------------------- Fragen

type Follow = { readonly content: string; readonly value?: unknown; readonly explanation: Explanation; readonly entries?: ExamEntries }
type ItemSpec = {
  readonly question?: string
  readonly title?: string
  // Punkte, wenn sie von POINTS abweichen (Tangenten durch P bzw. an mehreren Stellen: mehr Arbeit als waagrechte)
  readonly points?: number
  // Wert jeder Antwort (für spätere Fragen)
  readonly value?: (content: string) => unknown
  // Eintippen mit den richtigen Werten
  readonly entries?: ExamEntries
  readonly dependsOn?: readonly string[]
  // erwartete Antwort mit den eigenen früheren Antworten (null: wie mit lauter richtigen)
  readonly follow?: (chosen: Chosen) => Follow | null
}

function item(step: GuidedStep, id: string, spec: ItemSpec = {}): ExamItem {
  const points = spec.points ?? POINTS[step.id]
  if (points === undefined) throw new Error(`Klausuraufgabe Tangenten: keine Punkte für ${step.id}`)
  const base = stepItem(step, { id, title: spec.title ?? step.title, points, paperFirst: true, typed: false, ...(spec.question ? { question: spec.question } : {}) })
  return {
    ...base,
    dependsOn: spec.dependsOn ?? [],
    build: (chosen, truth) => {
      const built = base.build(chosen, truth)
      let options: ExamOption[] = spec.value ? built.options.map((o) => ({ ...o, value: spec.value!(o.content) })) : [...built.options]
      const own = spec.follow?.(chosen) ?? null
      if (!own || own.content === built.expected) return { ...built, options, ...(spec.entries ? { entries: spec.entries } : {}) }
      // die eigene erwartete Antwort (ersetzt eine falsche Antwort mit demselben Text: sie ist hier die Folge des früheren Fehlers)
      const mine: ExamOption = { id: own.content, content: own.content, ...(own.value !== undefined ? { value: own.value } : {}) }
      options = options.some((o) => o.id === own.content) ? options.map((o) => (o.id === own.content ? mine : o)) : [...options, mine]
      return {
        ...built,
        options,
        expected: own.content,
        explanation: own.explanation,
        ...(own.entries ? { entries: own.entries, ...(spec.entries ? { correctEntries: spec.entries } : {}) } : {}),
      }
    },
  }
}

const wrongChoices = (step: GuidedStep) => step.choices.filter((c) => !c.correct && c.errorRuleId)
const whyOf = (c: GuidedStep['choices'][number]) => (c.whyWrong ? { why: c.whyWrong } : {})

// Ableitung eintippen: geprüft an mehreren Stellen, erkannt werden die falschen Ableitungen der Frage
function derivEntries(fn: TFn, step: GuidedStep): ExamEntries {
  // je angezeigter falscher Antwort ihre Ableitung (zwei Fehler können dieselbe falsche Ableitung geben; gezeigt ist nur einer)
  const wrongs: TermWrong[] = wrongChoices(step).flatMap((c) => {
    const w = fn.dWrongs.find((d) => `$f'(x) = ${d.term.latex}$` === c.content && d.rule === c.errorRuleId)
    return w ? [{ at: (x: number) => termValue(w.term, x), rule: w.rule, ...whyOf(c) }] : []
  })
  const entries = termEntries("f'(x) =", 'Deine Ableitung', (x) => termValue(fn.d, x), wrongs)
  // Wert der Eingabe: die Ableitung, zu der sie passt (richtig oder eine der falschen), sonst keiner
  const probe = [-3.7, -1.3, 0.6, 2.9]
  const close = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b))
  return {
    ...entries,
    keyboard: KEYBOARD,
    valueOf: (input) => {
      const parsed = parseLatex((input[0]?.[0] ?? '').trim())
      if (!parsed.ok) return null
      const values = probe.map((x) => evaluate(parsed.expr, { x }))
      const hit = [fn.d, ...fn.dWrongs.map((w) => w.term)].find((t) => probe.every((x, i) => close(values[i], termValue(t, x))))
      return hit ? ({ d: hit } satisfies DerivValue) : null
    },
  }
}

function derivItem(fn: TFn, step: GuidedStep, id: string, typed: boolean): ExamItem {
  const terms = new Map<string, TTerm>([[`$f'(x) = ${fn.d.latex}$`, fn.d], ...fn.dWrongs.map((w) => [`$f'(x) = ${w.term.latex}$`, w.term] as const)])
  return item(step, id, {
    value: (content) => {
      const d = terms.get(content)
      return d ? ({ d } satisfies DerivValue) : null
    },
    ...(typed ? { entries: derivEntries(fn, step) } : {}),
  })
}

// Stellen eintippen (Liste mit Semikolon); derivId: Stellen mit der eigenen falschen Ableitung weitergerechnet (Folgefehler)
function listItem(fn: TFn, step: GuidedStep, id: string, label: string, name: string, target: readonly number[], o: { question?: string; derivId?: string } = {}): ExamItem {
  const wrongs: ListWrong[] = wrongChoices(step).flatMap((c) => {
    const xs = xsOfContent(c.content)
    return xs ? [{ values: xs, rule: c.errorRuleId!, ...whyOf(c) }] : []
  })
  const entriesFor = (want: readonly number[]) =>
    listEntries({ label, name, hint: SEMICOLON, target: want, multi: false, wrongs: wrongs.filter((w) => !sameList(w.values, want)), value: (xs) => ({ xs }) satisfies XsValue })
  return item(step, id, {
    ...(o.question ? { question: o.question } : {}),
    value: (content) => {
      const xs = xsOfContent(content)
      return xs ? ({ xs } satisfies XsValue) : null
    },
    entries: entriesFor(target),
    ...(o.derivId ? { dependsOn: [o.derivId], follow: zerosFollow(fn, step, o.derivId, entriesFor) } : {}),
  })
}
const sameList = (a: readonly number[], b: readonly number[]) => a.length === b.length && [...a].sort((x, y) => x - y).every((x, i) => Math.abs(x - [...b].sort((u, v) => u - v)[i]) < 1e-9)

// Nullstellen der eigenen falschen Ableitung: die angezeigte falsche Antwort mit demselben Fehler, wenn sie genau die Nullstellen dieser
// Ableitung nennt (zwischen −15 und 15 nachgeprüft)
function zerosFollow(fn: TFn, step: GuidedStep, derivId: string, entriesFor: (xs: readonly number[]) => ExamEntries) {
  return (chosen: Chosen): Follow | null => {
    const own = chosen(derivId)
    const d = valueOf<DerivValue>(own)?.d
    if (!d || d === fn.d || !own.errorRuleId) return null
    const c = wrongChoices(step).find((w) => w.errorRuleId === own.errorRuleId)
    const xs = c ? xsOfContent(c.content) : null
    if (!c || !xs || !exactZeros(d, xs)) return null
    return {
      content: c.content,
      value: { xs } satisfies XsValue,
      explanation: {
        detailed: `Mit deiner Ableitung $f'(x) = ${d.latex}$: Waagrecht heißt $f'(x) = 0$, und deine Ableitung ist $0$ genau bei ${c.content}.`,
        short: 'Waagrechte Tangente: $f\'(x) = 0$.',
      },
      entries: entriesFor(xs),
    }
  }
}
function exactZeros(d: TTerm, xs: readonly number[]): boolean {
  const near = (v: number) => Math.abs(v) < 1e-7
  if (!xs.every((x) => near(termValue(d, x)))) return false
  // Vorzeichenwechsel an einem Pol (Nenner nahe 0) zählen nicht
  const nearPole = (x: number) => d.den !== undefined && Math.abs(polyValue(d.den.poly, x)) < 0.05
  for (let x = -15; x < 15; x += 0.01) {
    const [l, r] = [termValue(d, x), termValue(d, x + 0.01)]
    if (nearPole(x) || nearPole(x + 0.01) || !Number.isFinite(l) || !Number.isFinite(r)) continue
    if (Math.sign(l) * Math.sign(r) < 0 && !xs.some((s) => Math.abs(s - x) < 0.02)) return false
  }
  return true
}

// Ansatz „P in die Tangente eingesetzt“ mit der eigenen Ableitung
function ansatzFollow(fn: TFn, xP: number, yP: Rational, derivId: string) {
  return (chosen: Chosen): Follow | null => {
    const d = valueOf<DerivValue>(chosen(derivId))?.d
    if (!d || d === fn.d) return null
    const content = durchEquation(xP, yP, toX0(d.latex), false, toX0(fn.f.latex))
    return {
      content,
      explanation: {
        detailed: `Mit deiner Ableitung: Tangente an der Stelle $x_0$ ist $t(x) = f'(x_0)\\,(x - x_0) + f(x_0)$, $P$ eingesetzt: ${content}.`,
        short: '$y_P = f\'(x_0)\\,(x_P - x_0) + f(x_0)$.',
      },
    }
  }
}

// ---------------------------------------------------------------- Tangente an einer Stelle (mit Punktprobe)

const lineEntries = (x0: number, y0: EVal, m: EVal): ExamEntries => {
  const b = interceptOf(x0, y0, m)
  const [mn, bn] = [evNumber(m), evNumber(b)]
  const wrongs: TermWrong[] = equationCandidates(x0, y0, m).map((c) => ({ at: (x) => evNumber(c.m) * x + evNumber(c.b), rule: c.rule }))
  return { ...termEntries('t(x) =', 'Deine Tangente', (x) => mn * x + bn, wrongs), keyboard: KEYBOARD, valueOf: NO_VALUE }
}

// Fragen „Berührpunkt und Steigung“, „Tangentengleichung“ und (probe) „Liegt Q auf der Tangente?“ mit Folgefehlern
function pointItems(t: TangentTask, steps: ReadonlyMap<string, GuidedStep>, part: string, derivId: string): ExamItem[] {
  const fn = t.fn
  const x0 = t.x0!
  const y0 = termExact(fn.f, x0)!
  const m = termExact(fn.d, x0)!
  const items: ExamItem[] = []
  // Werte aller denkbaren Antworten zu Berührpunkt und Steigung: richtig, typische Fehler, Folgen falscher Ableitungen
  const points: { content: string; y: EVal; m: EVal }[] = [{ content: pointContent(x0, y0, m), y: y0, m }, ...pointCandidates(fn, x0, y0, m)]
  const ownPoint = (chosen: Chosen): PointValue | null => {
    const d = valueOf<DerivValue>(chosen(derivId))?.d
    if (!d || d === fn.d) return null
    const wm = termExact(d, x0)
    return evOwn(wm) && !evEq(wm, m) ? { y: y0, m: wm } : null
  }
  for (const w of fn.dWrongs) {
    const wm = termExact(w.term, x0)
    if (evOwn(wm)) points.push({ content: pointContent(x0, y0, wm), y: y0, m: wm })
  }
  const pointId = `${part}-punkt`
  items.push(
    item(steps.get('punkt')!, pointId, {
      dependsOn: [derivId],
      value: (content) => {
        const p = points.find((q) => q.content === content)
        return p ? ({ y: p.y, m: p.m } satisfies PointValue) : null
      },
      follow: (chosen) => {
        const own = ownPoint(chosen)
        if (!own) return null
        const content = pointContent(x0, own.y, own.m)
        return {
          content,
          value: own,
          explanation: {
            detailed: `Mit deiner Ableitung: Höhe aus $f$, $f(${x0}) = ${evLatex(own.y)}$; Steigung aus deiner Ableitung, $m = f'(${x0}) = ${evLatex(own.m)}$. Also ${content}.`,
            short: 'Höhe aus $f$, Steigung aus $f\'$.',
          },
        }
      },
    }),
  )
  // Tangente: eigene Höhe und Steigung aus der Frage davor
  const ownLine = (chosen: Chosen): (PointValue & { b: EVal }) | null => {
    const p = valueOf<PointValue>(chosen(pointId))
    if (!p || (evEq(p.y, y0) && evEq(p.m, m))) return null
    const b = interceptOf(x0, p.y, p.m)
    return evOwn(b) ? { ...p, b } : null
  }
  const lines: LineCandidate[] = [{ content: lineContent(m, interceptOf(x0, y0, m)), rule: '', m, b: interceptOf(x0, y0, m) }, ...equationCandidates(x0, y0, m)]
  const lineId = `${part}-gleichung`
  items.push(
    item(steps.get('gleichung')!, lineId, {
      dependsOn: [pointId],
      entries: lineEntries(x0, y0, m),
      value: (content) => {
        const l = lines.find((c) => c.content === content)
        return l ? ({ m: l.m, b: l.b } satisfies LineValue) : null
      },
      follow: (chosen) => {
        const own = ownLine(chosen)
        if (!own) return null
        const content = lineContent(own.m, own.b)
        return {
          content,
          value: { m: own.m, b: own.b } satisfies LineValue,
          explanation: {
            detailed: `Mit deinem Berührpunkt $B\\left(${x0} \\mid ${evLatex(own.y)}\\right)$ und deiner Steigung $m = ${evLatex(own.m)}$: $t(x) = m\\,(x - x_0) + f(x_0) = ${lineLatex(own.m, own.b)}$.`,
            short: '$t(x) = m\\,(x - x_0) + f(x_0)$.',
          },
          entries: lineEntries(x0, own.y, own.m),
        }
      },
    }),
  )
  if (t.kind === 'probe') {
    const { x: xQ, y: yQ } = t.point!
    items.push(
      item(steps.get('probe')!, 'b-probe', {
        dependsOn: [lineId],
        follow: (chosen) => {
          const l = valueOf<LineValue>(chosen(lineId))
          if (!l) return null
          const v = evAdd(evScale(l.m, rat(xQ)), l.b)
          if (!evOwn(v)) return null
          const content = probeClaim('t', v, xQ, yQ)
          return {
            content,
            explanation: { detailed: `Mit deiner Tangente $t(x) = ${lineLatex(l.m, l.b)}$: ${content}`, short: 'Probe mit der Tangente: $t(x_Q) = y_Q$?' },
          }
        },
      }),
    )
  }
  return items
}

// ---------------------------------------------------------------- Tangenten an den eigenen Stellen

const names = (n: number, one: string) => (n === 1 ? [one] : Array.from({ length: n }, (_, i) => `t_${i + 1}`))
// Tangente an einer eigenen Stelle (auch ein Bruch)
type OwnLine = { readonly x0: Rational; readonly y0: EVal; readonly m: EVal; readonly b: EVal }
const xl = (x: Rational) => ratLatex(x)
const arg = (x: Rational) => (x.d === 1n ? xl(x) : `\\left(${xl(x)}\\right)`)
const lineHow = (ns: readonly string[], ls: readonly OwnLine[], name = 'f') =>
  ls.map((l, i) => `$${ns[i]}$: $${name}${arg(l.x0)} = ${evLatex(l.y0)}$, $${name}'${arg(l.x0)} = ${evLatex(l.m)}$, also $${ns[i]}(x) = ${lineLatex(l.m, l.b)}$.`).join(' ')

function linesAt(fn: TFn, xs: readonly Rational[]): OwnLine[] | null {
  const out: OwnLine[] = []
  for (const x0 of xs) {
    const [y0, m] = [exactAt(fn.f, x0), exactAt(fn.d, x0)]
    if (!evOwn(y0) || !evOwn(m)) return null
    const b = evSub(y0, evScale(m, x0))
    if (!evOwn(b)) return null
    out.push({ x0, y0, m, b })
  }
  return out
}

// waagrechte Tangenten an den eigenen Stellen
function horizontalFollow(fn: TFn, stellenId: string) {
  const right = fn.crit!.map((c) => c.x)
  return (chosen: Chosen): Follow | null => {
    const xs = ownXs(chosen(stellenId))
    if (!xs || sameXs(xs, right)) return null
    const ys = xs.map((x) => exactAt(fn.f, x))
    if (!ys.every(evOwn)) return null
    const content = horizontalText(xs.map(xl), ys as EVal[])
    return {
      content,
      explanation: {
        detailed: `Mit deinen Stellen: Eine waagrechte Tangente hat überall die Höhe $f(x_0)$, also $y = f(x_0)$. ${listText(xs.map((x, i) => `$f${arg(x)} = ${evLatex(ys[i]!)}$`))}.`,
        short: 'Waagrechte Tangente: $y = f(x_0)$.',
      },
    }
  }
}

// Tangenten an den eigenen Berührstellen bzw. Stellen gleicher Steigung (an eine Funktion)
function linesFollow(fn: TFn, stellenId: string, right: readonly number[], one: string) {
  return (chosen: Chosen): Follow | null => {
    const xs = ownXs(chosen(stellenId))
    if (!xs || sameXs(xs, right)) return null
    const ls = linesAt(fn, xs)
    if (!ls) return null
    const ns = names(ls.length, one)
    return {
      content: linesText(ns, ls),
      explanation: { detailed: `Mit deinen Stellen, je Stelle $t(x) = f'(x_0)\\,(x - x_0) + f(x_0)$: ${lineHow(ns, ls)}`, short: 'Je Stelle: $t(x) = f\'(x_0)\\,(x - x_0) + f(x_0)$.' },
    }
  }
}

// parallele Tangenten an f und g an der größten eigenen Stelle
function pairFollow(f: TFn, g: TFn, stellenId: string, right: readonly number[]) {
  return (chosen: Chosen): Follow | null => {
    const xs = ownXs(chosen(stellenId))
    if (!xs || sameXs(xs, right)) return null
    const x1 = xs.at(-1)!
    if (ratEq(x1, rat(Math.max(...right)))) return null
    const [lf, lg] = [linesAt(f, [x1])?.[0], linesAt(g, [x1])?.[0]]
    if (!lf || !lg) return null
    return {
      content: pairText(lf, lg),
      explanation: {
        detailed: `Mit deinen Stellen ist die größte $x = ${xl(x1)}$. ${lineHow(['t_f'], [lf])} ${lineHow(['t_g'], [lg], 'g')}`,
        short: 'Je Funktion: $t(x) = f\'(x_1)\\,(x - x_1) + f(x_1)$.',
      },
    }
  }
}

// ---------------------------------------------------------------- Aufgabe

const part = (id: string, prompt: string, items: readonly ExamItem[]): ExamPart => ({ id, prompt, points: items.reduce((s, it) => s + it.points, 0), items })
// erster Satz der Anweisung (bis „?“ oder „.“) und der Rest
function splitInstruction(text: string): [string, string] {
  const m = /^(.*?[?.])\s+(\S.*)$/.exec(text)
  if (!m) throw new Error(`Klausuraufgabe Tangenten: Anweisung nicht teilbar: ${text}`)
  return [m[1], m[2]]
}

function examOf(t: TangentTask): Omit<ExamTask, 'form'> {
  const steps = new Map(t.steps.map((s) => [s.id, s]))
  const need = (id: string) => {
    const s = steps.get(id)
    if (!s) throw new Error(`Klausuraufgabe Tangenten: Schritt ${id} fehlt (${t.kind})`)
    return s
  }
  const fn = t.fn
  const parts: ExamPart[] = []
  let intro = 'Gegeben ist die Funktion'
  const typedDeriv = t.kind !== 'parameter'
  const deriv = steps.has('ableitung') ? derivItem(fn, need('ableitung'), 'a-ableitung', typedDeriv) : null
  const x0Text = `$x_0 = ${t.x0}$`

  if (t.kind === 'stelle' || t.kind === 'probe') {
    const items = pointItems(t, steps, 'a', 'a-ableitung')
    parts.push(part('a', `Bestimme die Gleichung der Tangente an den Graphen von $f$ an der Stelle ${x0Text}.`, [deriv!, ...items.filter((it) => it.id !== 'b-probe')]))
    if (t.kind === 'probe') {
      const { x, y } = t.point!
      parts.push(part('b', `Liegt der Punkt $Q\\left(${x} \\mid ${evLatex(y)}\\right)$ auf dieser Tangente?`, items.filter((it) => it.id === 'b-probe')))
    }
  } else if (t.kind === 'waagrecht' || t.kind === 'beides') {
    const periodic = fn.periodic !== undefined
    const stellen = periodic ? item(need('stellen'), 'a-stellen') : listItem(fn, need('stellen'), 'a-stellen', 'x =', 'Stellen mit waagrechter Tangente', fn.crit!.map((c) => c.x), { derivId: 'a-ableitung' })
    parts.push(part('a', 'Bestimme alle Stellen, an denen der Graph von $f$ eine waagrechte Tangente hat.', [deriv!, stellen]))
    // die Art ohne die Stellen in der Frage (sie sind die Antwort aus a)
    const b: ExamItem[] = [item(need('art'), 'b-art', { dependsOn: ['a-stellen'], question: 'Liegt an diesen Stellen ein Extremum? Welche Art hat jede Stelle?' })]
    if (!periodic) b.push(item(need('tangenten'), 'b-tangenten', { dependsOn: ['a-stellen'], follow: horizontalFollow(fn, 'a-stellen') }))
    parts.push(
      part(
        'b',
        periodic
          ? 'Entscheide, an welchen dieser Stellen ein Hochpunkt und an welchen ein Tiefpunkt liegt.'
          : 'Entscheide für jede dieser Stellen, ob dort ein Hochpunkt, ein Tiefpunkt oder ein Sattelpunkt liegt, und gib die waagrechten Tangenten an.',
        b,
      ),
    )
    if (t.kind === 'beides') parts.push(part('c', `Bestimme die Gleichung der Tangente an den Graphen von $f$ an der Stelle ${x0Text}.`, pointItems(t, steps, 'c', 'a-ableitung')))
  } else if (t.kind === 'durch') {
    const { x, y } = t.point!
    const roots = t.touch!
    const P = `$P\\left(${x} \\mid ${evLatex(y)}\\right)$`
    parts.push(
      part('a', `Vom Punkt ${P} aus, der nicht auf dem Graphen liegt, sollen Tangenten an den Graphen von $f$ gelegt werden. Bestimme die Berührstellen.`, [
        deriv!,
        item(need('ansatz'), 'a-ansatz', { dependsOn: ['a-ableitung'], follow: ansatzFollow(fn, x, y.length > 0 ? y[0].c : ZERO, 'a-ableitung') }),
        listItem(fn, need('beruehrstellen'), 'a-beruehrstellen', 'x_0 =', 'Berührstellen', roots, { question: 'Löse die Gleichung. An welchen Stellen berühren die Tangenten durch $P$ den Graphen?' }),
      ]),
    )
    parts.push(
      part('b', 'Bestimme die Gleichungen der Tangenten durch $P$.', [
        item(need('tangenten'), 'b-tangenten', {
          title: 'Tangenten durch $P$',
          points: 1.5,
          question: 'Wie lauten die Gleichungen der Tangenten durch $P$?',
          dependsOn: ['a-beruehrstellen'],
          follow: linesFollow(fn, 'a-beruehrstellen', roots, 't'),
        }),
      ]),
    )
  } else if (t.kind === 'parameter') {
    intro = 'Gegeben ist für einen Parameter $a \\in \\mathbb{R}$ die Funktion'
    const [first, rest] = splitInstruction(t.instruction)
    const param = need('parameter')
    const wrongs: NumberWrong[] = wrongChoices(param).flatMap((c) => {
      const v = /^\$a = ([^$]+)\$$/.exec(c.content.trim())
      const parsed = v ? parseLatex(v[1]) : null
      return parsed?.ok ? [{ value: evaluate(parsed.expr, {}), rule: c.errorRuleId!, ...whyOf(c) }] : []
    })
    const target = Number(t.param!.n) / Number(t.param!.d)
    parts.push(part('a', first, [deriv!, item(need('werte'), 'a-werte'), item(param, 'a-parameter', { entries: { ...numberEntries('a =', target, wrongs), keyboard: KEYBOARD, valueOf: NO_VALUE } })]))
    parts.push(part('b', rest, [item(need('gleichung'), 'b-gleichung')]))
  } else if (t.kind === 'parallel') {
    const g = t.g!
    const line = !steps.has('ableitungen')
    intro = line ? 'Gegeben sind die Funktion $f$ und die Gerade $g$:' : 'Gegeben sind die Funktionen'
    const [first, rest] = splitInstruction(t.instruction)
    const roots = t.touch!
    const a: ExamItem[] = [line ? deriv! : item(need('ableitungen'), 'a-ableitungen'), listItem(fn, need('stellen'), 'a-stellen', 'x =', 'Stellen mit gleicher Steigung', roots)]
    parts.push(part('a', first, a))
    const b = line
      ? item(need('tangenten'), 'b-tangenten', { points: 1.5, dependsOn: ['a-stellen'], follow: linesFollow(fn, 'a-stellen', roots, 't') })
      : item(need('paar'), 'b-paar', {
          // ohne die Stelle in der Frage (sie folgt aus der Antwort in a)
          question: 'Wie lauten die Tangenten an $f$ und an $g$ an der größten dieser Stellen?',
          dependsOn: ['a-stellen'],
          follow: pairFollow(fn, g, 'a-stellen', roots),
        })
    parts.push(part('b', rest, [b]))
  }
  return {
    title: 'Tangenten',
    intro,
    givenLatex: t.functionLatex,
    note: 'Ohne Taschenrechner.',
    parts,
    ...(t.resultGraph ? { resultGraph: t.resultGraph } : {}),
  }
}

// Art und Funktion einmal je Nummer (die Versuche ändern nur die Zahlen, sonst kämen Arten, die selten scheitern, öfter)
export function examPick(seed: number): Pick & { readonly family: TangentFamily } {
  const rng = createRng(`mathe-klausur-${TANGENT_EXAM_TASK}:${seed}:art`)
  const pick = rng.pick(EXAM_PICKS)
  const families = TANGENT_FAMILIES.filter((f) => tangentKindsAt(pick.level, f).includes(pick.kind))
  return { ...pick, family: rng.pick(families) }
}

function tryBuild(rng: Rng, pick: ReturnType<typeof examPick>): ExamTask | null {
  const t = buildTangentTask({ level: pick.level, seed: rng.int(1, 999_999) }, pick.family, pick.kind)
  if (t.kind !== pick.kind) return null
  const task: ExamTask = { ...examOf(t), form: `tan5|${t.form}` }
  return hasChoices(task) ? task : null
}

const CACHE = new Map<number, ExamTask>()
export function buildTangentExam(seed: number): ExamTask {
  const cached = CACHE.get(seed)
  if (cached) return cached
  const pick = examPick(seed)
  for (let attempt = 0; attempt < 200; attempt++) {
    const task = tryBuild(createRng(`mathe-klausur-${TANGENT_EXAM_TASK}:${seed}:${attempt}`), pick)
    if (task) {
      if (CACHE.size > 100) CACHE.clear()
      CACHE.set(seed, task)
      return task
    }
  }
  throw new Error(`Klausuraufgabe Tangenten: keine Aufgabe zu ${seed}`)
}
