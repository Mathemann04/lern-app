import { xv } from '../curve/discCurv.ts'
import { AT_LATEX, type LimV } from '../curve/discEdges.ts'
import { type DiscFamily, type DiscShape, pointsText, xNum } from '../curve/discFns.ts'
import { type DiscFollow, discFollow, rangeWith } from '../curve/discFollow.ts'
import { globalText, rangeText } from '../curve/discRange.ts'
import { type DiscQuestion, type DiscTask, type Ext, buildDiscFor, discZerosText, extremaOf, extremaText, valsText } from '../curve/discTasks.ts'
import { weighted } from '../curve/tangentSteps.ts'
import { totalPoints } from '../exam/grade.ts'
import type { Chosen, ExamEntries, ExamItem, ExamOption, ExamPart, ExamTask } from '../exam/types.ts'
import type { Explanation } from '../explain/texts.ts'
import type { GuidedStep } from '../guided/types.ts'
import { createRng } from '../random/rng.ts'
import { type ListWrong, listEntries } from './curveEntries.ts'
import { hasChoices, stepItem } from './items.ts'

// Klausuraufgabe „Kurvendiskussion“ (M13 Schritt 8b-3; in allen 16 Altklausuren, 11 bis 16 Punkte, docs/PLAN-M13.md „Klausuraufgabe
// Kurvendiskussion: so gebaut“). Die Funktion kommt aus dem Baukasten der Tätigkeit „Funktion untersuchen“ (curve/discTasks.ts) in Stufe 4
// oder 5, mit den Formen der Altklausuren: meist (ax + b)·e^{kx}, sonst c·e^{quadratisch} und (x² + bx + c)·e^{±x}, bei ln (a ln x + b)/x,
// (a ln x + b)/√x, x(ln x − c), x²(ln x − c), √x(ln x − c), Polynome in ln x. c·e^{kx}/(e^{kx} + 1)² (einmal in 16 Altklausuren) fehlt
// noch: Zur Monotonie hat die Tätigkeit dort nur einen typischen Fehler (die Stelle liegt bei 0), die Frage braucht drei Antworten. Teile wie in der Klausur: a) Definitionsbereich und
// Nullstellen, b) Randverhalten mit Begründung, c) f' („Zeige, dass …“ oder „Zur Kontrolle“), Monotonie und Extrema, dann je Nummer
// Krümmung und Wendepunkte (f'' ebenso), globale Extrema und Wertemenge, Skizze. Die Fragen sind die Schritte der Tätigkeit, alles zuerst
// auf Papier. Eintippen lassen sich die Nullstellen (mit Vielfachheit) und die Stellen mit f' = 0 bzw. f'' = 0. Folgefehler
// (curve/discFollow.ts): Extrema aus der eigenen Monotonie, Wendepunkte aus der eigenen Krümmung, globale Extrema und Wertemenge aus den
// eigenen Grenzwerten und Extrema. f' und f'' stehen immer da, darum rechnen Stellen, Monotonie und Krümmung nie mit einer falschen
// Ableitung weiter.

export const DISC_EXAM_TASK = 6

// Punkte je Schritt (Id der Tätigkeit), nach den Altklausuren geschätzt; zusammen 11 bis 16
const POINTS: Readonly<Record<string, number>> = {
  definition: 1,
  nullstellen: 1,
  rand: 1,
  begruendung: 1,
  luecke: 1,
  ableitung: 1.5,
  stellen: 1,
  monotonie: 1,
  extrema: 1.5,
  ableitung2: 1,
  wendestellen: 1,
  kruemmung: 1,
  wendepunkte: 1,
  global: 1,
  wertemenge: 1,
  skizze: 1,
}
export const DISC_EXAM_POINTS = [11, 16] as const

type Extra = 'kruemmung' | 'wertemenge' | 'skizze'
// f' bzw. f'': „Zeige, dass …“ (gefragt ist der Ansatz, der dorthin führt) oder „Bestimme …“ mit dem Ergebnis zur Kontrolle
type DMode = 'zeigen' | 'kontrolle'
export type DiscExamPlan = {
  readonly level: 4 | 5
  readonly family: DiscFamily
  readonly shape: DiscShape
  readonly extras: readonly Extra[]
  readonly modes: readonly [DMode, DMode]
}

// Funktionen wie in den Altklausuren (sieben mit e, neun mit ln; bei e fünfmal (x + c)·e^{kx}, statt c·e^{kx}/(e^{kx} + 1)² vorerst
// (x² + bx + c)·e^{±x} aus den Übungen)
const FAMILIES: readonly (readonly [DiscFamily, number])[] = [
  ['efunktion', 7],
  ['lnfunktion', 9],
]
const SHAPES: Readonly<Record<DiscFamily, readonly (readonly [DiscShape, number])[]>> = {
  efunktion: [
    ['elin', 5],
    ['egauss', 1],
    ['equad', 1],
  ],
  lnfunktion: [
    ['lquot', 2],
    ['lxlog', 2],
    ['lx2log', 2],
    ['lsqrt', 1],
    ['lsqrtlog', 1],
    ['lpoly', 1],
  ],
}
// was nach Definitionsbereich, Nullstellen, Randverhalten, Monotonie und Extrema dazukommt (jede Menge gibt mindestens 11 Punkte)
const EXTRAS: readonly (readonly [readonly Extra[], number])[] = [
  [['kruemmung'], 3],
  [['kruemmung', 'skizze'], 3],
  [['kruemmung', 'wertemenge'], 2],
  [['wertemenge', 'skizze'], 2],
  [['kruemmung', 'wertemenge', 'skizze'], 2],
]
// ohne Krümmung: x(ln x − c) hat ab Stufe 2 nur einen typischen Fehler beim Ableiten von f' (curve/discTasks.ts CURV_SHAPES),
// (x² + bx + c)·e^{±x} rationale Wendestellen nur mit Sattelpunkt und dann keine schönen Nullstellen
const WITHOUT_CURV: readonly DiscShape[] = ['lxlog', 'equad']
const allowed = (shape: DiscShape, extras: readonly Extra[]) => !(WITHOUT_CURV.includes(shape) && extras.includes('kruemmung'))

// Plan je Nummer (eigener Zufall, die Versuche ändern nur die Zahlen)
export function examPlan(seed: number): DiscExamPlan {
  const rng = createRng(`mathe-klausur-${DISC_EXAM_TASK}:${seed}:plan`)
  const level = rng.next() < 2 / 3 ? 4 : 5
  const family = weighted(rng, FAMILIES)
  const shape = weighted(rng, SHAPES[family])
  const extras = weighted(
    rng,
    EXTRAS.filter(([x]) => allowed(shape, x)),
  )
  const mode = (): DMode => (rng.next() < 0.5 ? 'zeigen' : 'kontrolle')
  return { level, family, shape, extras, modes: [mode(), mode()] }
}

// erst der Plan, dann Rückfälle, wenn er mit dieser Form nicht aufgeht (Skizze bei fast gleich hohen Extrema, Wendestellen weit draußen)
function extrasChain(plan: DiscExamPlan): (readonly Extra[])[] {
  const fallbacks: Extra[][] = [plan.extras.filter((x) => x !== 'skizze'), ['kruemmung'], ['kruemmung', 'wertemenge'], ['wertemenge', 'skizze'], ['wertemenge', 'kruemmung', 'skizze']]
  const out: (readonly Extra[])[] = [plan.extras]
  for (const f of fallbacks) if (f.length > 0 && allowed(plan.shape, f) && !out.some((o) => o.length === f.length && o.every((x) => f.includes(x)))) out.push(f)
  return out
}

const QUESTIONS: readonly DiscQuestion[] = ['luecken', 'nullstellen', 'asymptoten', 'monotonie', 'kruemmung', 'wertemenge', 'skizze']
const questionsOf = (extras: readonly Extra[]): DiscQuestion[] => QUESTIONS.filter((q) => !['kruemmung', 'wertemenge', 'skizze'].includes(q) || extras.includes(q as Extra))

// ---------------------------------------------------------------- Fragen

type Follow = { readonly content: string; readonly value?: unknown; readonly explanation: Explanation }
type ItemSpec = {
  readonly question?: string
  readonly title?: string
  // Wert jeder Antwort (für spätere Fragen)
  readonly value?: (content: string) => unknown
  readonly entries?: ExamEntries
  readonly dependsOn?: readonly string[]
  // erwartete Antwort mit den eigenen früheren Antworten (null: wie mit lauter richtigen)
  readonly follow?: (chosen: Chosen) => Follow | null
}

function item(step: GuidedStep, id: string, spec: ItemSpec = {}): ExamItem {
  const points = POINTS[step.id]
  if (points === undefined) throw new Error(`Klausuraufgabe Kurvendiskussion: keine Punkte für ${step.id}`)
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
      return { ...built, options, expected: own.content, explanation: own.explanation }
    },
  }
}

// Eintippen einer Liste von Stellen (Semikolon); erkannt werden die angezeigten falschen Antworten (Werte aus dem Baukasten)
const KEYBOARD = { kind: 'curve', exp: true } as const
// Kästchen ohne eigenen Wert: ausdrücklich, sonst nähme die Auswertung Object.prototype.valueOf (das Objekt selbst) als Wert
const NO_VALUE = () => null
const SEMICOLON = 'Mehrere Stellen trennst du mit Semikolon, z. B. $-1; e^{2}$.'
const ZEROS_HINT = 'Tippe jede Nullstelle so oft, wie ihre Ordnung ist, getrennt mit Semikolon: $e^{2}; e^{2}; 1$ heißt doppelte Nullstelle bei $e^{2}$ und einfache bei $1$.'

type ListSpec = { readonly label: string; readonly name: string; readonly hint: string; readonly target: readonly number[]; readonly multi: boolean; readonly valuesOf: (content: string) => readonly number[] | null }
function listItemEntries(step: GuidedStep, o: ListSpec): ExamEntries {
  const wrongs: ListWrong[] = step.choices.flatMap((c) => {
    if (c.correct || !c.errorRuleId) return []
    const values = o.valuesOf(c.content)
    return values && values.length > 0 ? [{ values, rule: c.errorRuleId, ...(c.whyWrong ? { why: c.whyWrong } : {}) }] : []
  })
  return { ...listEntries({ label: o.label, name: o.name, hint: o.hint, target: o.target, multi: o.multi, wrongs }), keyboard: KEYBOARD, valueOf: NO_VALUE }
}

type ExtsValue = { readonly exts: readonly Ext[] }
const valueOf = <T>(option: ExamOption): T | null => (option.value && typeof option.value === 'object' ? (option.value as T) : null)

// globale Extrema und Wertemenge mit den eigenen Grenzwerten (b) und den eigenen Extrema (c)
function ownRange(t: Omit<DiscTask, 'ref'>, chosen: Chosen) {
  const fn = t.fn
  const lim = valueOf<readonly [LimV, LimV]>(chosen('b-rand'))
  const exts = valueOf<ExtsValue>(chosen('c-extrema'))?.exts ?? null
  const limits = lim ?? ([fn.edges.left.value, fn.edges.right.value] as const)
  const ownLimits = lim !== null && (lim[0] !== fn.edges.left.value || lim[1] !== fn.edges.right.value)
  const ownExtrema = exts !== null && extremaText(exts) !== extremaText(extremaOf(fn))
  if (!ownLimits && !ownExtrema) return null
  const r = rangeWith(fn, limits, exts ?? extremaOf(fn))
  if (!r) return null
  return { r, with: ownLimits && ownExtrema ? 'Mit deinen Grenzwerten und deinen Extrema' : ownLimits ? 'Mit deinen Grenzwerten' : 'Mit deinen Extrema' }
}

// ---------------------------------------------------------------- Aufgabe

const LETTERS = 'abcdefg'
const part = (id: string, prompt: string, items: readonly ExamItem[]): ExamPart => ({ id, prompt, points: items.reduce((s, it) => s + it.points, 0), items })

function examOf(t: Omit<DiscTask, 'ref'>, plan: DiscExamPlan): Omit<ExamTask, 'form'> {
  const steps = new Map(t.steps.map((s) => [s.id, s]))
  const need = (id: string) => {
    const s = steps.get(id)
    if (!s) throw new Error(`Klausuraufgabe Kurvendiskussion: Schritt ${id} fehlt`)
    return s
  }
  const fn = t.fn
  const follow: DiscFollow = discFollow(fn)
  const parts: ExamPart[] = []
  const add = (prompt: string, items: (p: string) => ExamItem[]) => {
    const id = LETTERS[parts.length]
    parts.push(part(id, prompt, items(id)))
  }

  // a) Definitionsbereich und Nullstellen
  add('Bestimme den Definitionsbereich $D_f$ und die Nullstellen von $f$ mit ihrer Ordnung.', (p) => {
    const zeros = fn.zeros ?? []
    const step = need('nullstellen')
    const typed =
      zeros.length > 0
        ? listItemEntries(step, {
            label: 'x =',
            name: 'Nullstellen',
            hint: ZEROS_HINT,
            target: zeros.flatMap((z) => Array<number>(z.order).fill(xNum(z.x))),
            multi: true,
            valuesOf: (content) => fn.zeroWrongs.find((w) => discZerosText(w.value) === content)?.value.flatMap((z) => Array<number>(z.order).fill(xNum(z.x))) ?? null,
          })
        : null
    return [item(need('definition'), `${p}-definition`), item(step, `${p}-nullstellen`, typed ? { entries: typed } : {})]
  })

  // b) Randverhalten: die Frage ohne die Ränder (sie verrieten D_f), die Begründung ohne den Grenzwert (er ist die Antwort davor)
  const reason = steps.has('begruendung') ? fn.edges.reason! : null
  add(reason ? 'Untersuche das Verhalten von $f$ an den Rändern von $D_f$ und begründe es.' : 'Untersuche das Verhalten von $f$ an den Rändern von $D_f$.', (p) => [
    item(need('rand'), `${p}-rand`, {
      question: 'Wohin geht $f(x)$ an den Rändern von $D_f$?',
      dependsOn: ['a-definition'],
      value: (content) => follow.edges.get(content) ?? null,
    }),
    ...(reason ? [item(need('begruendung'), `${p}-begruendung`, { question: `Begründe den Grenzwert für $x \\to ${AT_LATEX[reason.at]}$. Welche Begründung stimmt?`, dependsOn: [`${p}-rand`] })] : []),
    ...(steps.has('luecke') ? [item(need('luecke'), `${p}-luecke`, { dependsOn: [`${p}-rand`] })] : []),
  ])

  // c) f', Monotonie und Extrema
  const [m1, m2] = plan.modes
  add(
    m1 === 'zeigen'
      ? `Zeige, dass $f'(x) = ${fn.dLatex}$ ist, und untersuche $f$ auf Monotonie und Extrema.`
      : `Bestimme $f'$ und untersuche $f$ auf Monotonie und Extrema. Zur Kontrolle: $f'(x) = ${fn.dLatex}$.`,
    (p) => {
      const stellen = need('stellen')
      const crit = fn.crit.map((c) => xNum(c.x))
      return [
        item(need('ableitung'), `${p}-ableitung`, m1 === 'kontrolle' ? { title: 'Ableitung', question: 'Leite $f$ ab. Welcher Ansatz stimmt?' } : {}),
        // falsche Stellen aus f = 0 statt f' = 0 nennen die Nullstellen aus a)
        item(stellen, `${p}-stellen`, {
          dependsOn: ['a-nullstellen'],
          entries: listItemEntries(stellen, {
            label: 'x =',
            name: "Stellen mit f'(x) = 0",
            hint: SEMICOLON,
            target: crit,
            multi: false,
            valuesOf: (content) => fn.solveWrongs.find((w) => pointsText(w.value) === content)?.value.map(xNum) ?? null,
          }),
        }),
        // die Intervalle der Antworten zeigen D_f (bei e ganz ℝ, bei ln ab 0)
        item(need('monotonie'), `${p}-monotonie`, { dependsOn: [`${p}-stellen`, 'a-definition'] }),
        item(need('extrema'), `${p}-extrema`, {
          dependsOn: [`${p}-monotonie`],
          value: (content) => {
            const exts = follow.extrema.get(content)
            return exts ? ({ exts } satisfies ExtsValue) : null
          },
          follow: (chosen) => {
            const own = follow.extremaOfMono.get(chosen(`${p}-monotonie`).content)
            if (!own) return null
            return { content: own.content, value: { exts: own.exts } satisfies ExtsValue, explanation: { detailed: own.how, short: 'Extrema dort, wo die Richtung wechselt; die Höhe aus $f$.' } }
          },
        }),
      ]
    },
  )

  // d) f'', Krümmung und Wendepunkte
  if (steps.has('kruemmung')) {
    const c = fn.curv!
    add(
      m2 === 'zeigen'
        ? `Zeige, dass $f''(x) = ${c.ddLatex}$ ist, und untersuche $f$ auf Krümmung und Wendepunkte.`
        : `Bestimme $f''$ und untersuche $f$ auf Krümmung und Wendepunkte. Zur Kontrolle: $f''(x) = ${c.ddLatex}$.`,
      (p) => {
        const ws = need('wendestellen')
        const zeros = c.zeros.map((z) => z.x.num)
        const fprime = valsText(fn.crit.map((k) => xv(k.x)))
        const typed =
          zeros.length > 0
            ? listItemEntries(ws, {
                label: 'x =',
                name: "Stellen mit f''(x) = 0",
                hint: SEMICOLON,
                target: zeros,
                multi: false,
                valuesOf: (content) => (content === fprime ? fn.crit.map((k) => xNum(k.x)) : (c.solveWrongs.find((w) => valsText(w.value) === content)?.value.map((v) => v.num) ?? null)),
              })
            : null
        return [
          item(need('ableitung2'), `${p}-ableitung2`, m2 === 'kontrolle' ? { title: 'Zweite Ableitung', question: "Leite $f'$ noch einmal ab. Welcher Ansatz stimmt?" } : {}),
          // falsche Stellen aus f' statt f'' nennen die Stellen aus c)
          item(ws, `${p}-wendestellen`, { dependsOn: ['c-stellen'], ...(typed ? { entries: typed } : {}) }),
          // ohne Wendestellen hieße die Antwort z. B. „linksgekrümmt auf ℝ“: Sie nennt D_f
          item(need('kruemmung'), `${p}-kruemmung`, { dependsOn: [`${p}-wendestellen`, 'a-definition'] }),
          ...(steps.has('wendepunkte')
            ? [
                item(need('wendepunkte'), `${p}-wendepunkte`, {
                  dependsOn: [`${p}-kruemmung`, 'c-extrema'],
                  follow: (chosen) => {
                    const own = follow.inflOfCurv.get(chosen(`${p}-kruemmung`).content)
                    return own ? { content: own.content, explanation: { detailed: own.how, short: 'Wendepunkte dort, wo die Krümmung wechselt; die Höhe aus $f$.' } } : null
                  },
                }),
              ]
            : []),
        ]
      },
    )
  }

  // e) globale Extrema und Wertemenge
  if (steps.has('wertemenge')) {
    add('Bestimme die globalen Extrema und die Wertemenge von $f$.', (p) => [
      item(need('global'), `${p}-global`, {
        dependsOn: ['b-rand', 'c-extrema'],
        follow: (chosen) => {
          const own = ownRange(t, chosen)
          return own ? { content: globalText(own.r.global), explanation: { detailed: `${own.with}: ${own.r.globalHow}`, short: 'Hoch- und Tiefpunkte mit den Grenzwerten an den Rändern vergleichen.' } } : null
        },
      }),
      item(need('wertemenge'), `${p}-wertemenge`, {
        dependsOn: [`${p}-global`, 'b-rand', 'c-extrema'],
        follow: (chosen) => {
          const own = ownRange(t, chosen)
          return own ? { content: rangeText(own.r.parts), explanation: { detailed: `${own.with}: ${own.r.rangeHow}`, short: 'Vom kleinsten bis zum größten Wert von $f$.' } } : null
        },
      }),
    ])
  }

  // f) Skizze (zeigt Nullstellen, Hoch- und Tiefpunkte und Ränder, darum erst nach diesen Fragen)
  if (steps.has('skizze')) add('Skizziere den Graphen von $f$.', (p) => [item(need('skizze'), `${p}-skizze`, { dependsOn: ['a-nullstellen', 'b-rand', 'c-extrema'] })])

  return {
    title: 'Kurvendiskussion',
    intro: 'Gegeben ist die Funktion',
    givenLatex: t.functionLatex,
    note: 'Ohne Taschenrechner.',
    parts,
    ...(t.resultGraph ? { resultGraph: t.resultGraph } : {}),
  }
}

type Built = { readonly task: ExamTask; readonly disc: DiscTask }
const CACHE = new Map<number, Built>()
function build(seed: number): Built {
  const cached = CACHE.get(seed)
  if (cached) return cached
  const plan = examPlan(seed)
  for (const [k, extras] of extrasChain(plan).entries()) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const rng = createRng(`mathe-klausur-${DISC_EXAM_TASK}:${seed}:${k}:${attempt}`)
      const t = buildDiscFor(rng, plan.level, plan.shape, questionsOf(extras))
      if (!t) continue
      const task: ExamTask = { ...examOf(t, plan), form: `kd6|${plan.modes.join('-')}|${t.form}` }
      const max = totalPoints(task)
      if (!hasChoices(task) || max < DISC_EXAM_POINTS[0] || max > DISC_EXAM_POINTS[1]) continue
      const built: Built = { task, disc: { ref: { level: plan.level, seed }, ...t } }
      if (CACHE.size > 100) CACHE.clear()
      CACHE.set(seed, built)
      return built
    }
  }
  throw new Error(`Klausuraufgabe Kurvendiskussion: keine Aufgabe zu ${seed} (${plan.shape})`)
}

export const buildDiscExam = (seed: number): ExamTask => build(seed).task
// die Aufgabe der Tätigkeit hinter einer Nummer (für die Tests: Gegenprobe wie in curve/discTestKit.ts)
export const discExamSource = (seed: number): DiscTask => build(seed).disc
