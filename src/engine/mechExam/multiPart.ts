import type { Chosen, ExamItem, ExamItemBuild, ExamOption, ExamTask } from '../exam/types.ts'
import type { GuidedStep } from '../guided/types.ts'
import { mechErrorRule } from '../mech/errorRules.ts'
import { UNIT_KN, UNIT_KNM } from '../mech/free.ts'
import { CARD_GELENK, type Side } from '../mech/freeBodyParts.ts'
import { CARD_GLEICHGEWICHT, type Term, type Wrong, coefValue, eqTex, roundedAnswer, solveTerms, wrongEquations } from '../mech/frameTasks.ts'
import {
  CARD_BESTIMMT,
  CARD_MEHRTEILIG,
  type Count,
  type GelenkModel,
  MEHRTEILIG_BLOCK,
  type MehrteiligTask,
  type MomentSpec,
  type Stage,
  buildMehrteiligTask,
  ctxOf,
  eqName,
  foreignWrong,
  momentEq,
  round2,
  sideWord,
  solveSum,
  solveTwo,
  sumEq,
  sumTex,
  sumWrongs,
  verdictOf,
  where,
  wrongCounts,
} from '../mech/gelenkTasks.ts'
import { type Unknown, kNd, kNmd } from '../mech/planar.ts'
import { type Rng, createRng } from '../random/rng.ts'
import { MAX_SEED, blockSeed } from '../tasks/taskNumber.ts'
import { type ValueSpec, equationItem, examBuilder, ownTerms, stepItem, sumPoints, valueItem, wrongCount } from './items.ts'
import { SIGNS_NOTE } from './supportReactions.ts'

// Klausuraufgabe 4 „Mehrteiliges Tragwerk“ (M11 Schritt 4a, 12 Punkte): zwei Teile mit einem Gelenk wie in Stufe 4 der Tätigkeit
// (gelenkTasks.ts). a) statische Bestimmtheit, b) Freikörperbilder der beiden Teile, c) die vier Lagerreaktionen (mit
// Gleichungssystem, wenn keine Gleichung eine Kraft allein liefert), d) die Gelenkkräfte. Folgefehler: Jede Größe rechnet mit
// den eigenen Werten davor weiter.

const T = String.raw
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9

// ---------------------------------------------------------------- a) Bestimmtheit

const countTex = (c: Pick<Count, 'n' | 'a' | 'z'>) => `$n = ${c.n},\\ a = ${c.a},\\ z = ${c.z}$`
const freedom = (c: Pick<Count, 'n' | 'a' | 'z'>) => 3 * c.n - c.a - c.z

function countItem(m: GelenkModel, step: GuidedStep, right: Count, rng: Rng): ExamItem {
  const wrongs = rng.shuffle(wrongCounts(m)).slice(0, 3)
  const choices = [right, ...wrongs].map((c): ExamOption => ({ id: countTex(c), content: countTex(c), value: c, ...(c === right ? {} : { errorRuleId: c.rule, why: mechErrorRule(c.rule).why }) }))
  const build: ExamItemBuild = { options: rng.shuffle(choices), expected: countTex(right), correct: countTex(right), explanation: step.explanation }
  return {
    id: 'a-zaehlen',
    title: 'Abzählen',
    question: 'Zähle die starren Teile $n$, die Lagerreaktionen $a$ und die Zwischenreaktionen $z$.',
    points: 1,
    dependsOn: [],
    paperFirst: true,
    cards: [CARD_BESTIMMT],
    build: () => build,
  }
}

// Urteil aus f = 3n − a − z, auch mit der eigenen Abzählung
function verdictBuild(key: string, c: Count, right: Count): ExamItemBuild {
  const tex = (f: number, word: string) => `$f = ${f}$: ${word}`
  const f = freedom(c)
  const mine = tex(f, verdictOf(f))
  const truth = tex(freedom(right), verdictOf(freedom(right)))
  const wrong = (content: string, rule: string): ExamOption => ({ id: content, content, errorRuleId: rule, why: mechErrorRule(rule).why })
  const list: ExamOption[] =
    f === 0
      ? [wrong(tex(0, 'statisch unbestimmt'), 'tm-bestimmt-abzaehlen'), wrong(tex(0, 'verschieblich'), 'tm-bestimmt-abzaehlen')]
      : f < 0
        ? [wrong(tex(f, 'verschieblich'), 'tm-bestimmt-abzaehlen'), wrong(tex(f, `${1 - f}-fach statisch unbestimmt`), 'tm-bestimmt-grad')]
        : [wrong(tex(f, `${f}-fach statisch unbestimmt`), 'tm-bestimmt-abzaehlen'), wrong(tex(f, 'statisch bestimmt'), 'tm-bestimmt-abzaehlen')]
  const all: ExamOption[] = [{ id: mine, content: mine }, ...(mine === truth ? [] : [{ id: truth, content: truth }]), ...list]
  const sum = T`$f = 3n - a - z = 3\cdot ${c.n} - ${c.a}${c.z > 0 ? ` - ${c.z}` : ''} = ${f}$`
  const meaning =
    f === 0
      ? 'So viele Gleichungen wie Unbekannte, und die Lager halten beide Teile fest: Das Tragwerk ist statisch bestimmt.'
      : f < 0
        ? 'Mehr Unbekannte als Gleichungen: Das Tragwerk ist statisch unbestimmt.'
        : 'Weniger Unbekannte als Gleichungen: Das Tragwerk ist verschieblich.'
  return { options: createRng(`${key}:a-urteil:${f}`).shuffle(all), expected: mine, correct: truth, explanation: { detailed: `${sum}. ${meaning}`, short: mine } }
}

// ---------------------------------------------------------------- c) und d) Werte

const unitOf = (u: Unknown) => (u.kind === 'm' ? kNmd : kNd)
const signOf = (u: Unknown, v: number) => (v < 0 ? ` Das Minus heißt: ${u.kind === 'm' ? 'Das Moment dreht' : 'Die Kraft zeigt'} andersherum als angenommen.` : '')

function specOf(u: Unknown, value: number, exact: number, wrongs: readonly Wrong[], way: string): ValueSpec {
  const shown = `$${u.name} = ${unitOf(u)(round2(value))}$`
  return {
    answer: roundedAnswer(u.name, u.kind === 'm' ? UNIT_KNM : UNIT_KN, round2(value), exact, wrongs),
    explanation: { detailed: `${way}, also ${shown}.${signOf(u, round2(value))}`, short: shown },
  }
}

// Größe aus einer Momentengleichung mit einer Unbekannten; terms: die eigene (falsche) Gleichung statt der richtigen
function momentSpec(m: GelenkModel, spec: MomentSpec, u: Unknown, known: ReadonlyMap<string, number>, rng: Rng, given?: { readonly terms?: readonly Term[]; readonly exact?: number }): ValueSpec | null {
  const me = momentEq(m, spec, known)
  const eq = given?.terms ?? me.eq
  const value = solveTerms(eq)
  const right = solveTerms(me.eq)
  if (value === null || right === null) return null
  const coef = eq.reduce((acc, t) => acc + coefValue(t), 0)
  const foreign = foreignWrong(m, spec, me.eq, rng)
  const wrongs: Wrong[] = [
    ...rng.shuffle([...wrongEquations(ctxOf(m, spec, me, u, right), me.eq, rng), ...(foreign ? [foreign] : [])]),
    { content: '', rule: 'tm-aufloesen', value: -value },
    ...(near(Math.abs(coef), 1) ? [] : [{ content: '', rule: 'tm-nicht-geteilt', value: value * coef }]),
  ]
  const at = where(spec.body)
  return specOf(u, value, given?.exact ?? value, wrongs, T`${at[0].toUpperCase()}${at.slice(1)}, $${eqName(spec)}$: $${eqTex(eq)}$`)
}

// Größe aus einer Kräftesumme am Ganzen bzw. Gelenkkraft am Teil body (dort wirkt sie gegengleich)
function sumSpec(m: GelenkModel, body: 'ganz' | Side, axis: 'x' | 'y', u: Unknown, known: ReadonlyMap<string, number>, rng: Rng, exact?: number): ValueSpec {
  const e = sumEq(m, body, axis, u, known)
  const value = solveSum(e)
  const { special, general, extra } = sumWrongs(e, axis, rng)
  const wrongs: Wrong[] = [
    // „gleich gerichtet“ zuerst: Bei gleichem Wert gewinnt der erste Fehler
    ...(body === 'ganz' ? [] : [{ content: '', rule: 'tm-frei-gleich', value: -value }]),
    ...rng.shuffle([...special, ...general]),
    ...extra,
  ]
  const at = where(body)
  return specOf(u, value, exact ?? value, wrongs, T`${at[0].toUpperCase()}${at.slice(1)}, $\sum F_${axis} = 0$: $${sumTex(e)}$`)
}

// beide Größen aus zwei Gleichungen mit denselben zwei Unbekannten; eqs: die eigenen Gleichungen statt der richtigen
type System = Extract<Stage, { kind: 'two' }>
function systemSpecs(m: GelenkModel, st: System, rng: Rng, own?: readonly (readonly Term[])[]): readonly [ValueSpec, ValueSpec] | null {
  const none = new Map<string, number>()
  const mes = st.specs.map((spec) => momentEq(m, spec, none))
  const names = [st.targets[0].name, st.targets[1].name] as const
  const eqs = own ?? mes.map((x) => x.eq)
  const sol = solveTwo(eqs, names)
  if (!sol) return null
  const pairs: { readonly rule: string; readonly values: readonly [number, number] }[] = []
  for (let k = 0; k < 2; k++)
    for (const w of wrongEquations(ctxOf(m, st.specs[k], mes[k], st.targets[1], m.exact.get(names[1])!), mes[k].eq, rng)) {
      const values = w.terms ? solveTwo(eqs.map((x, j) => (j === k ? w.terms! : x)), names) : null
      if (values) pairs.push({ rule: w.rule, values })
    }
  const mixed = rng.shuffle(pairs)
  const way = T`Aus $${eqTex(eqs[0])}$ und $${eqTex(eqs[1])}$ (zwei Gleichungen, zwei Unbekannte) gelöst`
  const one = (k: 0 | 1) =>
    specOf(
      st.targets[k],
      sol[k],
      sol[k],
      [...mixed.slice(0, 2).map((p) => ({ content: '', rule: p.rule, value: p.values[k] })), { content: '', rule: 'tm-aufloesen', value: -sol[k] }, ...mixed.slice(2).map((p) => ({ content: '', rule: p.rule, value: p.values[k] }))],
      way,
    )
  return [one(0), one(1)]
}

// ---------------------------------------------------------------- Aufgabe

const idOf = (u: Unknown) => `c-${u.name.replace(/[^A-Za-z]/g, '').toLowerCase()}`
const ask = (u: Unknown) => T`Wie groß ist $${u.name}$?`
const numberOf = (chosen: Chosen, id: string) => chosen(id).value as number

// Aufgabe aus einer mehrteiligen Aufgabe der Stufe 4; null, wenn sie sich nicht eignet (zu wenige falsche Werte, etwa ohne
// waagrechte Kräfte)
export function multiPartFrom(base: MehrteiligTask, rng: Rng, key: string): ExamTask | null {
  const m = base.model
  const stepOf = (id: string): GuidedStep => {
    const step = base.steps.find((s) => s.id === id)
    if (!step) throw new Error(`Schritt ${id} fehlt`)
    return step
  }
  const first = base.stages[0]
  const system = first.kind === 'two' ? first : null

  const count: Count = { n: 2, a: m.sups.reduce((n, s) => n + s.us.length, 0), z: 2, rule: '' }
  const a: ExamItem[] = [
    countItem(m, stepOf('abzaehlen'), count, rng),
    {
      id: 'a-urteil',
      title: 'Urteil',
      question: 'Berechne $f = 3n - a - z$. Was folgt daraus?',
      points: 1,
      dependsOn: ['a-zaehlen'],
      cards: [CARD_BESTIMMT],
      build: (chosen) => verdictBuild(key, chosen('a-zaehlen').value as Count, count),
    },
  ]
  // Das Bild zeigt die Zahl der Kräfte: erst nach dem Abzählen
  const b: ExamItem[] = [stepItem(stepOf('teile'), { id: 'b-teile', title: 'Freikörperbilder', points: 2, dependsOn: ['a-urteil'], hide: true })]

  const seen = { dependsOn: ['b-teile'], hide: true }
  const equationPoints = system ? 0.5 : 1
  const c: ExamItem[] = [
    stepItem(stepOf('start'), { id: 'c-start', title: 'Womit anfangen?', points: 1, quick: true, ...seen }),
    ...(system ? [1, 2] : [1]).map((k) => {
      const spec = first.kind === 'one' ? (first.spec as MomentSpec) : system!.specs[k - 1]
      return equationItem(stepOf(`momente-${k}`), { id: `c-momente-${k}`, title: 'Gleichung aufstellen', points: equationPoints, dependsOn: ['c-start'], hide: true }, momentEq(m, spec, new Map()).eq, base.equationWrongs[k - 1])
    }),
  ]
  const d: ExamItem[] = []
  const specs: ValueSpec[] = []
  // schon berechnete Größen: Frage dazu; mit den eigenen Antworten, wo die Frage von ihnen abhängt, sonst richtig
  const done = new Map<string, string>()
  const ownKnown = (chosen: Chosen, uses: readonly string[]) => new Map([...base.shown].map(([name, v]) => [name, uses.includes(done.get(name) ?? '') ? numberOf(chosen, done.get(name)!) : v] as const))
  const knownAt = (names: readonly string[]) => new Map(names.map((n) => [n, base.shown.get(n)!] as const))
  const cards = [CARD_GLEICHGEWICHT, CARD_MEHRTEILIG]
  // value rechnet die Größe aus den schon bekannten (richtig bzw. mit eigenen Werten)
  const put = (list: ExamItem[], u: Unknown, id: string, spec: ValueSpec | null, uses: readonly string[], own: (chosen: Chosen, r: Rng) => ValueSpec | null, question = ask(u), more: readonly string[] = []): boolean => {
    if (!spec || wrongCount(spec) < 2) return false
    specs.push(spec)
    list.push(valueItem(key, { id, title: 'Ausrechnen', points: 1, question, ...seen }, [...more, ...cards], spec, uses, own))
    done.set(u.name, id)
    return true
  }
  for (const st of base.stages) {
    const names = [...done.keys()]
    if (st.kind === 'two') {
      const pair = systemSpecs(m, st, rng)
      const ids = ['c-momente-1', 'c-momente-2']
      for (const k of [0, 1] as const) {
        const own = (chosen: Chosen, r: Rng) => {
          const eqs = ids.map((id) => ownTerms(chosen, id))
          return eqs[0] && eqs[1] ? (systemSpecs(m, st, r, [eqs[0], eqs[1]])?.[k] ?? null) : null
        }
        if (!put(c, st.targets[k], idOf(st.targets[k]), pair && pair[k], ids, own)) return null
      }
    } else if (st.kind === 'one' && st.spec.kind === 'M') {
      const spec = st.spec
      const exact = m.exact.get(st.target.name)!
      const truth = momentSpec(m, spec, st.target, knownAt(names), rng, { exact })
      // die erste Gleichung stellt man selbst auf, die zweite rechnet mit den Ergebnissen davor
      const uses = names.length === 0 ? ['c-momente-1'] : momentEq(m, spec, knownAt(names)).deps.map((x) => done.get(x.u.name)!)
      const own = (chosen: Chosen, r: Rng) => {
        if (names.length === 0) {
          const terms = ownTerms(chosen, 'c-momente-1')
          return terms ? momentSpec(m, spec, st.target, new Map(), r, { terms }) : null
        }
        const all = ownKnown(chosen, uses)
        return momentSpec(m, spec, st.target, new Map(names.map((n) => [n, all.get(n)!])), r)
      }
      if (!put(c, st.target, idOf(st.target), truth, uses, own)) return null
    } else {
      const body = st.kind === 'gelenk' ? st.body : 'ganz'
      const todo: readonly { readonly axis: 'x' | 'y'; readonly u: Unknown }[] =
        st.kind === 'gelenk'
          ? [
              { axis: 'x', u: m.gx },
              { axis: 'y', u: m.gy },
            ]
          : [{ axis: st.spec.kind as 'x' | 'y', u: st.target }]
      for (const { axis, u } of todo) {
        const uses = sumEq(m, body, axis, u, base.shown).deps.map((x) => done.get(x.u.name)!)
        const truth = sumSpec(m, body, axis, u, knownAt(names), rng, m.exact.get(u.name)!)
        const own = (chosen: Chosen, r: Rng) => sumSpec(m, body, axis, u, ownKnown(chosen, uses), r)
        const question = st.kind === 'gelenk' ? T`Rechne am ${sideWord(st.body)} Teil: ${ask(u)} Am ${sideWord(m.scene.positive)} Teil ist sie in positiver Achsrichtung angenommen.` : ask(u)
        if (!put(st.kind === 'gelenk' ? d : c, u, st.kind === 'gelenk' ? `d-g${axis}` : idOf(u), truth, uses, own, question, st.kind === 'gelenk' ? [CARD_GELENK] : [])) return null
      }
    }
  }
  return {
    title: 'Mehrteiliges Tragwerk',
    intro: base.note ?? '',
    givenLatex: '',
    note: SIGNS_NOTE,
    statics: base.statics,
    resultStatics: base.resultStatics,
    form: `tm-klausur-4|${base.form}`,
    parts: [
      { id: 'a', prompt: 'Lässt sich das Tragwerk mit dem Gleichgewicht allein berechnen?', points: sumPoints(a), items: a },
      { id: 'b', prompt: 'Schneide das Tragwerk frei.', points: sumPoints(b), items: b },
      { id: 'c', prompt: 'Berechne die Lagerreaktionen.', points: sumPoints(c), hideItems: true, items: c },
      { id: 'd', prompt: T`Berechne die Kräfte im Gelenk $G$.`, points: sumPoints(d), hideItems: true, items: d },
    ],
  }
}

export const multiPartTask = examBuilder(4, (rng, key) => multiPartFrom(buildMehrteiligTask({ level: 4, seed: blockSeed(MEHRTEILIG_BLOCK, rng.int(1, MAX_SEED)) }), rng, key))
