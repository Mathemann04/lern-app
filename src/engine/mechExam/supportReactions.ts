import type { Chosen, ExamItem, ExamTask } from '../exam/types.ts'
import type { Explanation } from '../explain/texts.ts'
import type { GuidedStep } from '../guided/types.ts'
import { UNIT_DEG, UNIT_KN, UNIT_KNM } from '../mech/free.ts'
import {
  CARD_BETRAG,
  type Ctx,
  type FrameTask,
  MECH_BLOCK_IDS,
  type Term,
  type Wrong,
  buildFrameTask,
  coefValue,
  eqTex,
  forceSum,
  magTex,
  roundedAnswer,
  solveTerms,
  withTarget,
} from '../mech/frameTasks.ts'
import { dec, kNd, kNmd, polarAngle, roundTo } from '../mech/planar.ts'
import type { Rng } from '../random/rng.ts'
import { MAX_SEED, blockSeed } from '../tasks/taskNumber.ts'
import { type ValueSpec, equationItem, examBuilder, ownTerms, stepItem, sumPoints, valueItem, wrongCount } from './items.ts'

// Klausuraufgabe 3 „Lagerreaktionen“ (M11 Schritt 4a, 10 Punkte): ein Tragwerk aus einem Teil wie in Stufe 4 der Tätigkeit
// (frameTasks.ts), nur mit waagrechter und senkrechter Lagerkraft, damit Betrag und Richtung zu rechnen sind.
// a) Freikörperbild, b) Gleichung wählen, aufstellen, lösen und die Kräftegleichungen, c) Betrag und Richtung, d) Probe.

const T = String.raw
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9

// Annahmen für die Vorzeichen, für alle Aufgaben gleich: Der Text verrät nicht, welche Kräfte das Lager hat
export const SIGNS_NOTE =
  'Nimm Lagerkräfte in positiver Achsrichtung an, die Kraft eines schrägen Loslagers von der Gleitfläche weg, Seil und Pendelstütze als Zug ($S$), Momente gegen den Uhrzeigersinn. Runde Kräfte und Momente auf zwei Stellen nach dem Komma, Winkel auf eine.'

// gesuchte Größe aus einer Momentengleichung (der richtigen oder der eigenen); null, wenn sie darin nicht vorkommt
export function targetSpec(c: Ctx, eq: readonly Term[], wrongEqs: readonly Wrong[]): ValueSpec | null {
  const value = solveTerms(eq)
  if (value === null) return null
  const coef = eq.reduce((acc, t) => acc + coefValue(t), 0)
  const moment = c.target.kind === 'm'
  const wrongs: Wrong[] = [
    ...wrongEqs,
    { content: '', rule: 'tm-aufloesen', value: -value },
    ...(near(Math.abs(coef), 1) ? [] : [{ content: '', rule: 'tm-nicht-geteilt', value: value * coef }]),
  ]
  const shown = `$${c.target.name} = ${(moment ? kNmd : kNd)(value)}$`
  return {
    answer: roundedAnswer(c.target.name, moment ? UNIT_KNM : UNIT_KN, roundTo(value), value, wrongs),
    explanation: { detailed: T`Aus $${eqTex(eq)}$ folgt ${shown}.${value < 0 ? ` Das Minus heißt: ${moment ? 'Das Moment dreht' : 'Die Kraft zeigt'} andersherum als angenommen.` : ''}`, short: shown },
  }
}

// Kraft im Festlager bzw. in der Einspannung aus der Kräftegleichung
export function forceSpec(c: Ctx, axis: 'x' | 'y', rng: Rng): ValueSpec & { readonly cards: readonly string[] } {
  const { answer, tex, cards } = forceSum(c, axis, rng)
  const shown = `$${answer.name} = ${kNd(answer.value)}$`
  // die Fehler gemischt, sonst stünde immer derselbe zur Wahl
  return { answer: { ...answer, follow: undefined, wrongs: rng.shuffle(answer.wrongs) }, explanation: { detailed: T`$\sum F_${axis} = 0\colon\ ${tex}$, also ${shown}.`, short: shown }, cards }
}

const QUADRANT = ['rechts oben', 'links oben', 'links unten', 'rechts unten'] as const

// mit Vorzeichen addiert bzw. voneinander abgezogen
const ALONG_ONE_LINE: Explanation = {
  detailed: T`Zusammenzählen oder Abziehen geht nur bei Kräften auf derselben Geraden. $F_x$ und $F_y$ stehen **senkrecht** aufeinander, ihr gemeinsamer Betrag kommt aus dem Satz des Pythagoras: $F = \sqrt{F_x^2 + F_y^2}$. Er ist immer mindestens so groß wie der größere Anteil.`,
  short: 'Betrag mit Pythagoras, nicht als Summe oder Differenz.',
}

// Betrag der Kraft aus ihren Anteilen
export function magnitudeSpec(p: string, fx: number, fy: number, exact = Math.hypot(fx, fy)): ValueSpec {
  const mag = Math.hypot(fx, fy)
  const [x, y] = [Math.abs(fx), Math.abs(fy)]
  const tex = T`F_${p} = \sqrt{F_{${p}x}^2 + F_{${p}y}^2} = \sqrt{${magTex(fx)}^2 + ${magTex(fy)}^2}\,\mathrm{kN} = ${kNd(mag)}`
  return {
    answer: roundedAnswer(`F_${p}`, UNIT_KN, roundTo(mag), exact, [
      { content: '', rule: 'tm-betrag-summe', value: x + y },
      { content: '', rule: 'tm-betrag-summe', value: Math.abs(x - y), why: ALONG_ONE_LINE },
    ]),
    explanation: { detailed: T`Die Anteile stehen senkrecht aufeinander, darum Pythagoras: $${tex}$.`, short: T`$F_${p} = ${kNd(mag)}$` },
  }
}

// Winkel der Kraft zur positiven x-Achse, gegen den Uhrzeigersinn; null, wenn die Kraft null ist
export function angleSpec(p: string, fx: number, fy: number, exact?: number): ValueSpec | null {
  if (near(fx, 0) && near(fy, 0)) return null
  const alpha = polarAngle(fx, fy)
  const own = (wrongs: readonly Wrong[], detailed: string): ValueSpec => ({
    answer: roundedAnswer(T`\alpha`, UNIT_DEG, roundTo(alpha, 1), exact ?? alpha, wrongs, { decimals: 1, angle: true }),
    explanation: { detailed, short: T`$\alpha = ${dec(alpha, 1)}^\circ$` },
  })
  const w = (rule: string, value: number): Wrong => ({ content: '', rule, value })
  // nur ein Anteil (mit eigenen falschen Werten möglich): Die Kraft liegt auf einer Achse
  if (near(fx, 0) || near(fy, 0))
    return own(
      [w('tm-winkel-quadrant', (alpha + 180) % 360), w('tm-winkel-vertauscht', (alpha + 90) % 360)],
      T`Ein Anteil ist null, die Kraft liegt auf einer Achse: $\alpha = ${dec(alpha, 1)}^\circ$.`,
    )
  const ref = (Math.atan(Math.abs(fy) / Math.abs(fx)) * 180) / Math.PI
  const quadrant = fx > 0 ? (fy > 0 ? 1 : 4) : fy > 0 ? 2 : 3
  const into = (r: number, q: number) => [r, 180 - r, 180 + r, 360 - r][q - 1]
  const rule = [T`\alpha = \alpha'`, T`\alpha = 180^\circ - \alpha'`, T`\alpha = 180^\circ + \alpha'`, T`\alpha = 360^\circ - \alpha'`][quadrant - 1]
  return own(
    [
      // der spitze Winkel allein bzw. im ersten Quadranten die Gegenrichtung, vertauschte Anteile, die übrigen Quadranten; im zweiten
      // auch das, was der Taschenrechner mit arctan(F_y / F_x) zeigt (−α′, als Antwort 360° − α′)
      w('tm-winkel-quadrant', quadrant === 1 ? alpha + 180 : ref),
      ...(Math.abs(ref - 45) > 1 ? [w('tm-winkel-vertauscht', into(90 - ref, quadrant))] : []),
      ...(quadrant === 2 ? [w('tm-winkel-quadrant', -ref)] : []),
      ...[1, 2, 3, 4].filter((q) => q !== quadrant).map((q) => w('tm-winkel-quadrant', into(ref, q))),
    ],
    T`Spitzer Winkel: $\tan\alpha' = \frac{\lvert F_{${p}y}\rvert}{\lvert F_{${p}x}\rvert} = \frac{${dec(Math.abs(fy))}}{${dec(Math.abs(fx))}}$, also $\alpha' = ${dec(ref, 1)}^\circ$. Die Kraft zeigt nach ${QUADRANT[quadrant - 1]}, darum $${rule} = ${dec(alpha, 1)}^\circ$.`,
  )
}

const stepOf = (task: FrameTask, id: string): GuidedStep => {
  const step = task.steps.find((s) => s.id === id)
  if (!step) throw new Error(`Schritt ${id} fehlt`)
  return step
}
const num = (chosen: Chosen, id: string) => chosen(id).value as number

// Aufgabe aus einer Aufgabe der Stufe 4; null, wenn sie sich nicht eignet (keine waagrechte Lagerkraft, zu wenige Antworten)
export function supportReactionsFrom(base: FrameTask, rng: Rng, key: string): ExamTask | null {
  if (!base.steps.some((s) => s.id === 'betrag')) return null
  const c = base.ctx
  const P = c.p.name
  const [X, Y] = [`F_{${P}x}`, `F_{${P}y}`]
  const target = targetSpec(c, base.equation, base.equationWrongs)
  const fy = forceSpec(c, 'y', rng)
  const fx = forceSpec(c, 'x', rng)
  const exact = [c.value(X), c.value(Y)] as const
  const mag = magnitudeSpec(P, c.shown(X), c.shown(Y), Math.hypot(...exact))
  const angle = angleSpec(P, c.shown(X), c.shown(Y), polarAngle(...exact))
  if (!target || !angle || [target, fy, fx, mag, angle].some((s) => wrongCount(s) < 2)) return null

  // Die Fragen nennen die Unbekannten: erst zeigen, wenn das Freikörperbild gewählt ist
  const seen = { dependsOn: ['a-bild'], hide: true }
  const ask = (name: string) => T`Wie groß ist $${name}$?`
  // Kräftegleichung mit dem eigenen Wert der gesuchten Kraft; das Einspannmoment kommt in ihr nicht vor
  const ownForce = (axis: 'x' | 'y') => (chosen: Chosen, r: Rng) => forceSpec(withTarget(c, num(chosen, 'b-wert')), axis, r)
  const forceUses = c.target.kind === 'm' ? [] : ['b-wert']
  const a: ExamItem[] = [stepItem(stepOf(base, 'frei'), { id: 'a-bild', title: 'Freikörperbild', points: 2, question: 'Welches Freikörperbild ist richtig?' })]
  const b: ExamItem[] = [
    stepItem(stepOf(base, 'welche'), { id: 'b-welche', title: 'Gleichung wählen', points: 1, quick: true, ...seen }),
    equationItem(stepOf(base, 'momente'), { id: 'b-momente', title: 'Gleichung aufstellen', points: 1, dependsOn: ['b-welche'], hide: true }, base.equation, base.equationWrongs),
    valueItem(key, { id: 'b-wert', title: 'Gleichung lösen', points: 1, question: ask(c.target.name), ...seen }, stepOf(base, 'wert').cards, target, ['b-momente'], (chosen) => {
      const terms = ownTerms(chosen, 'b-momente')
      return terms ? targetSpec(c, terms, base.equationWrongs) : null
    }),
    valueItem(key, { id: 'b-fy', title: 'Senkrechte Kräfte', points: 1, question: ask(Y), ...seen }, fy.cards, fy, forceUses, ownForce('y')),
    valueItem(key, { id: 'b-fx', title: 'Waagrechte Kräfte', points: 1, question: ask(X), ...seen }, fx.cards, fx, forceUses, ownForce('x')),
  ]
  const both = ['b-fy', 'b-fx']
  const k: ExamItem[] = [
    valueItem(key, { id: 'c-betrag', title: 'Betrag', points: 1, question: T`Wie groß ist die Kraft $F_${P}$ insgesamt?`, hide: true }, [CARD_BETRAG], mag, both, (chosen) => magnitudeSpec(P, num(chosen, 'b-fx'), num(chosen, 'b-fy'))),
    valueItem(key, { id: 'c-winkel', title: 'Richtung', points: 1, question: T`Welchen Winkel $\alpha$ hat $F_${P}$ zur positiven $x$-Achse, gegen den Uhrzeigersinn gemessen?`, hide: true }, [CARD_BETRAG], angle, both, (chosen) =>
      angleSpec(P, num(chosen, 'b-fx'), num(chosen, 'b-fy')),
    ),
  ]
  const d: ExamItem[] = [stepItem(stepOf(base, 'probe'), { id: 'd-probe', title: 'Probe', points: 1, quick: true, question: 'Mit welcher Gleichung prüfst du die Ergebnisse, statt nur eine schon benutzte zu wiederholen?', dependsOn: ['b-welche'] })]
  return {
    title: 'Lagerreaktionen',
    intro: base.note ?? '',
    givenLatex: '',
    note: SIGNS_NOTE,
    statics: base.statics,
    resultStatics: { ...base.resultStatics, mistake: undefined },
    form: `tm-klausur-3|${base.form}`,
    parts: [
      { id: 'a', prompt: 'Schneide das Tragwerk frei.', points: sumPoints(a), items: a },
      { id: 'b', prompt: 'Berechne die Lagerreaktionen.', points: sumPoints(b), items: b },
      { id: 'c', prompt: `Gib die Kraft in ${P} nach Betrag und Richtung an.`, points: sumPoints(k), items: k },
      { id: 'd', prompt: 'Mach die Probe.', points: sumPoints(d), items: d },
    ],
  }
}

export const supportReactionsTask = examBuilder(3, (rng, key) => supportReactionsFrom(buildFrameTask({ level: 4, seed: blockSeed(rng.pick(MECH_BLOCK_IDS), rng.int(1, MAX_SEED)) }), rng, key))
