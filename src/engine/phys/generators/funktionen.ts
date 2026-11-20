import type { GuidedStep } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import type { Level, TaskRef } from '../../tasks/taskNumber.ts'
import { type MotionBody, type MotionFigure, givenLatex, givenNumber, qtyLatex } from '../motion.ts'
import { type Poly, deriveKeepConst, deriveKeepPower, deriveNoFactor, derivePoly, fnLatex, integrateNoDivide, integratePoly, nicePoly, polyAt, polyLatex, substLatex } from '../polynomial.ts'
import { FREE_UNITS, type Wrong, numericOf, retry, textChoices, valueChoices, valueText } from './gleichfoermig.ts'
import { QUAD_SLIPS, coefLatex, rootsStep } from './quadratic.ts'
import type { PhysCalc, PhysGenerator } from './shared.ts'

// Baustein „Bewegungsfunktionen“ der Tätigkeit „Bewegungen“ (M10 Schritt 2b-3, docs/PHYSIK.md „Ortsfunktion als Polynom“,
// „Geschwindigkeit als Funktion“ und „Messpunkte → Gerade → Bewegungsgleichung“). Drei Rechenarten, alle auch frei:
// - „ortsfunktion“: Ort als Polynom in t gegeben. Grundlagen x(t) quadratisch: Ort und Strecke, Geschwindigkeit (ableiten,
//   einsetzen), Beschleunigung (zweimal ableiten). Vertiefung x(t) mit t³: mittlere Geschwindigkeit zwischen zwei Zeiten (Sekante),
//   momentane Geschwindigkeit (Tangente), Beschleunigung zu einer Zeit. Klausurniveau: Umkehrpunkt (v = 0, quadratische Gleichung,
//   sinnvolle Lösung, Ort, Weg mit Umkehr) oder größte Geschwindigkeit (a = 0).
// - „integrieren“: Grundlagen v(t) linear mit Startort, Vertiefung v(t) quadratisch, auch mit einem bekannten Ort zu späterer Zeit
//   (Konstante bestimmen), Klausurniveau a(t) linear mit Startort und Startgeschwindigkeit (zweimal integrieren).
// - „messpunkte“: Grundlagen drei Messpunkte einer gleichförmigen Bewegung (Steigung, Startort, Vorhersage), Vertiefung vier
//   Messpunkte, auch gegen die Achse, mit der Bewegungsgleichung (Ort oder Zeit vorhersagen), Klausurniveau Messpunkte der
//   Geschwindigkeit bei gleichbleibender Beschleunigung, dann der Ort über die Ortsfunktion.
// Polynome werden mit Zahlen geschrieben, dazu die Einheiten („t in s, x in m“), wie in Übungsaufgaben üblich. Bild „Bewegung
// abspielen“ mit x-t-, v-t- und a-t-Diagramm, Tangente, Sekante, Umkehrpunkt und Messpunkten.

const T = String.raw
const PART = 'funktionen'
const M = 'm'
const S = 's'
const MS = 'm/s'
const MS2 = 'm/s^2'

export const FUNKTIONEN_CARDS = {
  ableiten: 'phys-ort-ableiten',
  mittel: 'phys-mittel-momentan',
  umkehr: 'phys-umkehrpunkt',
  integrieren: 'phys-geschwindigkeit-integrieren',
  messpunkte: 'phys-messpunkte',
} as const

// ---------------------------------------------------------------- Situationen

export type FktMover = {
  readonly id: string
  // „Ein Lagerroboter“ (Satzanfang), „der Lagerroboter“
  readonly who: string
  readonly the: string
  readonly body: MotionBody
  // nach who: „fährt einen geraden Gang … entlang“
  readonly where: string
  // „fährt“, für „wenn er so weiterfährt“
  readonly verb: string
  // Maßstab der Zahlen (Orte, Geschwindigkeiten und Beschleunigungen mal scale): kleine Roboter langsam, Messwagen schnell
  readonly scale: number
  // darf rückwärts fahren (Umkehrpunkte); Menschen laufen und fahren nur vorwärts
  readonly turns: boolean
}

export const MOVERS: readonly FktMover[] = [
  { id: 'lagerroboter', who: 'Ein Lagerroboter', the: 'der Lagerroboter', body: 'object', where: 'fährt einen geraden Gang zwischen zwei Regalreihen entlang', verb: 'fährt', scale: 0.5, turns: true },
  { id: 'laufkatze', who: 'Die Laufkatze eines Hallenkrans', the: 'die Laufkatze', body: 'object', where: 'fährt auf ihrer geraden Schiene', verb: 'fährt', scale: 0.5, turns: true },
  { id: 'modellauto', who: 'Ein ferngesteuertes Modellauto', the: 'das Modellauto', body: 'vehicle', where: 'fährt auf einem langen, geraden Flur', verb: 'fährt', scale: 1, turns: true },
  { id: 'messwagen', who: 'Ein Messwagen', the: 'der Messwagen', body: 'vehicle', where: 'fährt auf einer geraden Teststrecke', verb: 'fährt', scale: 2, turns: true },
  { id: 'radfahrerin', who: 'Eine Radfahrerin', the: 'die Radfahrerin', body: 'person', where: 'fährt auf einem geraden Radweg', verb: 'fährt', scale: 1, turns: false },
  { id: 'spielzeuglok', who: 'Eine Spielzeuglok', the: 'die Spielzeuglok', body: 'vehicle', where: 'fährt auf einem geraden Gleisstück', verb: 'fährt', scale: 0.2, turns: true },
  { id: 'gabelstapler', who: 'Ein Gabelstapler', the: 'der Gabelstapler', body: 'vehicle', where: 'fährt in einer Lagerhalle eine gerade Fahrspur entlang', verb: 'fährt', scale: 0.5, turns: true },
  { id: 'kugel', who: 'Eine Stahlkugel', the: 'die Stahlkugel', body: 'ball', where: 'rollt in einer langen, geraden Rinne', verb: 'rollt', scale: 0.5, turns: true },
  { id: 'skaterin', who: 'Eine Inlineskaterin', the: 'die Inlineskaterin', body: 'person', where: 'rollt auf einem geraden Weg', verb: 'rollt', scale: 1, turns: false },
  { id: 'drohne', who: 'Eine Kameradrohne', the: 'die Kameradrohne', body: 'object', where: 'fliegt in gleichbleibender Höhe über einer geraden Straße', verb: 'fliegt', scale: 1, turns: true },
  { id: 'elektrokarren', who: 'Ein Elektrokarren', the: 'der Elektrokarren', body: 'vehicle', where: 'fährt auf einem geraden Werksweg', verb: 'fährt', scale: 1, turns: true },
  { id: 'pruefschlitten', who: 'Ein Prüfschlitten', the: 'der Prüfschlitten', body: 'object', where: 'fährt auf der geraden Schiene eines Prüfstands', verb: 'fährt', scale: 2, turns: true },
  { id: 'seilbahn', who: 'Der Wagen einer Standseilbahn', the: 'der Wagen', body: 'vehicle', where: 'fährt auf seiner geraden Strecke', verb: 'fährt', scale: 1, turns: true },
  { id: 'maehroboter', who: 'Ein Mähroboter', the: 'der Mähroboter', body: 'object', where: 'fährt eine gerade Bahn über den Rasen', verb: 'fährt', scale: 0.2, turns: true },
  { id: 'sprinter', who: 'Ein Sprinter', the: 'der Sprinter', body: 'person', where: 'läuft auf einer geraden Bahn', verb: 'läuft', scale: 1, turns: false },
]

// ---------------------------------------------------------------- Hilfen

const pron = (the: string) => (the.startsWith('die ') ? 'sie' : the.startsWith('das ') ? 'es' : 'er')
const poss = (the: string) => (the.startsWith('die ') ? 'Ihr' : 'Sein')
const possLow = (the: string) => (the.startsWith('die ') ? 'ihre' : 'seine')
// vor einem weiblichen Wort (Geschwindigkeit, Beschleunigung)
const possF = (the: string) => (the.startsWith('die ') ? 'Ihre' : 'Seine')
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1)
const round3 = (x: number) => Math.round(x * 1000) / 1000
const scaled = (rng: Rng, list: readonly number[], s: number) => round3(rng.pick(list) * s)
const giv = (x: number, u: string) => givenLatex(x, u, 3)
// genaue Zahl mit Vorzeichen in einer Formel (Beiwerte, gegebene Werte)
const num = (x: number) => (x < 0 ? `-${coefLatex(-x)}` : coefLatex(x))
// Wert mit Einheit, negativ in Klammern („- (-5,00 m)“ statt „- -5,00 m“)
const qtyP = (x: number, u: string) => (x < 0 ? T`(${qtyLatex(x, u)})` : qtyLatex(x, u))
const has = (steps: readonly GuidedStep[], rule: string) => steps.some((st) => st.choices.some((c) => c.errorRuleId === rule))
// falsche Werte eines Schritts: eigene Fehler zuerst, weitergerechnete nur mit anderen Regeln (eine Regel, ein Wert)
const carry = (direct: readonly Wrong[], carried: readonly Wrong[]): Wrong[] => [...direct, ...carried].filter((w, i, all) => all.findIndex((x) => x.rule === w.rule) === i)
const via = (shown: readonly Wrong[], f: (x: number) => number): Wrong[] => shown.map((k) => ({ rule: k.rule, value: f(k.value) }))
const viaPoly = (shown: readonly PolyWrong[], f: (p: Poly) => number): Wrong[] => shown.map((k) => ({ rule: k.rule, value: f(k.poly) }))
const UNITS_X = T`($t$ in $\mathrm{s}$, $x$ in $\mathrm{m}$)`
const UNITS_V = T`($t$ in $\mathrm{s}$, $v$ in $\mathrm{m/s}$)`
const UNITS_A = T`($t$ in $\mathrm{s}$, $a$ in $\mathrm{m/s^2}$)`

// Glaubhaft: im Zeitfenster [0, end] nicht zu schnell, nicht zu stark beschleunigt, nicht zu weit; ohne Umkehr nie rückwärts
function plausible(m: FktMover, x: Poly, end: number): boolean {
  const v = derivePoly(x)
  const a = derivePoly(v)
  for (let i = 0; i <= 80; i++) {
    const t = (end * i) / 80
    if (Math.abs(polyAt(v, t)) > 15 * m.scale + 1e-9 || Math.abs(polyAt(a, t)) > 10 * m.scale + 1e-9 || Math.abs(polyAt(x, t)) > 250 * m.scale) return false
    if (!m.turns && polyAt(v, t) < -1e-9) return false
  }
  return true
}

type Built = { readonly step: GuidedStep; readonly shown: readonly Wrong[] }
type PolyWrong = { readonly rule: string; readonly poly: Poly; readonly content?: string }
type PolyBuilt = { readonly step: GuidedStep; readonly shown: readonly PolyWrong[] }

// Schritt mit Zahlen als Antworten; unit nur im letzten Schritt (Zahl für den freien Modus). null, wenn zu wenige Antworten bleiben.
function valueStep(
  rng: Rng,
  focus: string | undefined,
  o: {
    readonly id: string
    readonly title: string
    readonly question: string
    readonly right: number
    readonly wrong: readonly Wrong[]
    readonly show: (x: number) => string
    readonly hint: string
    readonly detailed: string
    readonly card: string
    readonly unit?: string
    readonly positive?: true
    readonly scale?: number
  },
): Built | null {
  // ein Ergebnis von genau 0 lässt sich frei nicht mit Toleranz prüfen
  if (o.unit && Math.abs(o.right) < 1e-9) return null
  const c = valueChoices(rng, o.right, o.wrong, o.show, focus, { ...(o.positive ? { positive: true as const } : {}), scale: Math.max(o.scale ?? 0, Math.abs(o.right), 0.05) })
  if (c.choices.length < 3) return null
  return {
    shown: c.kept.filter((k) => c.choices.some((ch) => ch.errorRuleId === k.rule)),
    step: {
      id: o.id,
      title: o.title,
      question: o.question,
      choices: c.choices,
      hint: o.hint,
      explanation: { detailed: o.detailed, short: `$${o.show(o.right)}$` },
      established: o.show(o.right),
      cards: [o.card],
      ...(o.unit ? { numeric: numericOf(o.right, c.kept, o.unit, FREE_UNITS[o.unit] ?? null) } : {}),
    },
  }
}

// Schritt mit Funktionen als Antworten (name: „v“ für v(t) = …); falsche mit unschönen Beiwerten fallen weg
function polyStep(
  rng: Rng,
  focus: string | undefined,
  o: {
    readonly id: string
    readonly title: string
    readonly question: string
    readonly name: string
    readonly right: Poly
    readonly rightContent?: string
    readonly wrong: readonly PolyWrong[]
    readonly hint: string
    readonly detailed: string
    readonly card: string
  },
): PolyBuilt | null {
  const show = (p: Poly) => fnLatex(o.name, p)
  const right = o.rightContent ?? show(o.right)
  const wrong = o.wrong.filter((w) => w.content !== undefined || nicePoly(w.poly))
  const choices = textChoices(
    rng,
    `$${right}$`,
    wrong.map((w) => ({ rule: w.rule, content: `$${w.content ?? show(w.poly)}$` })),
    focus,
  )
  if (choices.length < 3) return null
  return {
    shown: wrong.filter((w) => choices.some((c) => c.errorRuleId === w.rule)),
    step: { id: o.id, title: o.title, question: o.question, choices, hint: o.hint, explanation: { detailed: o.detailed, short: `$${right}$` }, established: right, cards: [o.card] },
  }
}

// Ableiten mit den typischen Fehlern (von: Name der Ausgangsfunktion, zu: Name der Ableitung)
function deriveStep(rng: Rng, focus: string | undefined, o: { readonly id: string; readonly from: Poly; readonly fromName: string; readonly toName: string; readonly question: string; readonly card: string }): PolyBuilt | null {
  const right = derivePoly(o.from)
  const c0 = o.from[0] ?? 0
  return polyStep(rng, focus, {
    id: o.id,
    title: o.toName === 'v' ? 'Ableiten: Geschwindigkeit' : 'Ableiten: Beschleunigung',
    question: o.question,
    name: o.toName,
    right,
    wrong: [
      { rule: 'phys-fkt-hochzahl-nicht-vor', poly: deriveNoFactor(o.from) },
      { rule: 'phys-fkt-hochzahl-bleibt', poly: deriveKeepPower(o.from) },
      { rule: 'phys-fkt-konstante-bleibt', poly: deriveKeepConst(o.from) },
      { rule: 'phys-fkt-integriert-statt-abgeleitet', poly: integratePoly(o.from, 0) },
    ],
    hint: T`Leite Glied für Glied ab: $(c\,t^n)' = n\,c\,t^{n-1}$. Ein Glied ohne $t$ ändert sich nicht und fällt weg.`,
    detailed: T`Jede Hochzahl kommt als Faktor nach vorn und wird um $1$ kleiner${Math.abs(c0) > 1e-12 ? T`; das Glied $${num(c0)}$ ohne $t$ fällt weg` : ''}: $${o.toName}(t) = ${o.toName === 'v' ? T`\dot ${o.fromName}(t)` : T`\dot v(t)`} = ${polyLatex(right)}$.`,
    card: o.card,
  })
}

// Bild „Bewegung abspielen“ einer Bewegung mit Ortsfunktion x (bis t³) von 0 bis end
function fktFigure(
  m: FktMover,
  x: Poly,
  end: number,
  o: {
    readonly words: string
    readonly caption: string
    readonly marks?: readonly { readonly at: number; readonly label: string }[]
    readonly tangent?: number
    readonly secantSpan?: { readonly from: number; readonly to: number }
    readonly meet?: { readonly t: number; readonly x: number; readonly label: string }
    readonly points?: MotionFigure['points']
    readonly noA?: true
  },
): MotionFigure {
  const c = [0, 1, 2, 3].map((k) => x[k] ?? 0)
  const start = c[0]
  const marks = [{ at: start, label: 'Start' }, ...(o.marks ?? []).filter((mk) => Math.abs(mk.at - start) > 1e-9)]
  return {
    body: m.body,
    name: m.the,
    pieces: [{ t0: 0, t1: end, x0: c[0], v0: c[1], a: 2 * c[2], ...(Math.abs(c[3]) > 1e-12 ? { j: 6 * c[3] } : {}) }],
    xUnit: M,
    tUnit: S,
    vUnit: MS,
    vFactor: 1,
    ...(o.noA ? {} : { aUnit: MS2, aFactor: 1, aPanel: true as const }),
    marks,
    words: o.words,
    caption: o.caption,
    ...(o.tangent !== undefined ? { tangent: o.tangent } : {}),
    ...(o.secantSpan ? { secantSpan: o.secantSpan } : {}),
    ...(o.meet ? { meet: o.meet } : {}),
    ...(o.points ? { points: o.points } : {}),
  }
}

const markAt = (x: number) => ({ at: x, label: `${valueText(x)} m` })

// ---------------------------------------------------------------- Rechenart „ortsfunktion“

export type OrtAsk1 = 'ort' | 'v' | 'a'
export const ORT_ASKS_1: readonly OrtAsk1[] = ['ort', 'v', 'a']
export type OrtAsk2 = 'mittel' | 'momentan' | 'a'
export const ORT_ASKS_2: readonly OrtAsk2[] = ['mittel', 'momentan', 'a']
// Klausurniveau: Umkehrpunkt (Zeit, Ort, Weg) oder größte Geschwindigkeit
export type OrtAsk3 = 'umkehr-zeit' | 'umkehr-ort' | 'weg' | 'schnellste'
export const ORT_ASKS_3: readonly OrtAsk3[] = ['umkehr-zeit', 'umkehr-ort', 'weg', 'schnellste']

const DERIVE_RULES = ['phys-fkt-hochzahl-nicht-vor', 'phys-fkt-hochzahl-bleibt', 'phys-fkt-konstante-bleibt', 'phys-fkt-integriert-statt-abgeleitet']

export const ORT_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: ['phys-fkt-quadrat-vergessen', 'phys-fkt-quadrat-als-doppelt', 'phys-fkt-startort-mitgezaehlt', ...DERIVE_RULES, 'phys-fkt-falsche-funktion', 'phys-fkt-mittel-statt-momentan', 'phys-fkt-koeffizient-als-a', 'phys-fkt-v-durch-t'],
  2: ['phys-fkt-nur-endort', 'phys-fkt-differenz-falsch-herum', 'phys-fkt-durch-endzeit', 'phys-fkt-momentan-statt-mittel', 'phys-fkt-mittel-der-endwerte', ...DERIVE_RULES, 'phys-fkt-falsche-funktion', 'phys-fkt-mittel-statt-momentan', 'phys-bew-vorzeichen', 'phys-fkt-v-durch-t'],
  3: [...DERIVE_RULES, 'phys-fkt-bedingung-a', 'phys-fkt-bedingung-x', 'phys-fkt-bedingung-v', 'phys-quad-nenner', 'phys-quad-minus-b', 'phys-quad-negative-zeit', 'phys-fkt-spaetere-umkehr', 'phys-fkt-falsche-funktion', 'phys-fkt-weg-gleich-verschiebung', 'phys-fkt-weg-ohne-rueckweg'],
  4: [],
  5: [],
}

const intro = (m: FktMover, x: Poly) => T`${m.who} ${m.where}. ${poss(m.the)} Ort ist $${fnLatex('x', x)}$ ${UNITS_X}.`
const V_QUESTION = T`Die Geschwindigkeit ist die Ableitung des Orts nach der Zeit: $v(t) = \dot x(t)$. Welche Funktion ist $v(t)$?`
const A_QUESTION = T`Die Beschleunigung ist die Ableitung der Geschwindigkeit: $a(t) = \dot v(t) = \ddot x(t)$. Welche Funktion ist $a(t)$?`

function ortBasic(rng: Rng, ref: TaskRef, focus: string | undefined, m: FktMover, ask: OrtAsk1): PhysCalc | null {
  const card = FUNKTIONEN_CARDS.ableiten
  const s = m.scale
  const c2 = scaled(rng, [0.5, 1, 1.5, 2, 2.5, 3], s)
  const c1 = scaled(rng, [0, 1, 2, 3, 4, 5, 6], s)
  const c0 = scaled(rng, [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20], s)
  const t1 = rng.pick([1.5, 2, 2.5, 3, 4, 5, 6])
  const x: Poly = [c0, c1, c2]
  const end = t1 + Math.max(1, t1 / 2)
  if (!plausible(m, x, end)) return null
  const v = derivePoly(x)
  const xt = polyAt(x, t1)
  const vt = polyAt(v, t1)
  const he = pron(m.the)
  const steps: GuidedStep[] = []
  const tGiv = T`$t_1 = ${giv(t1, S)}$`
  let note: string
  let result: number
  let show: (y: number) => string
  let label: string
  let figure: MotionFigure
  if (ask === 'ort') {
    note = T`${intro(m, x)} Wo ist ${he} bei ${tGiv}, und welche Strecke hat ${he} bis dahin seit $t = 0$ zurückgelegt?`
    const xs = (y: number) => T`x(t_1) = ${qtyLatex(y, M)}`
    const e = valueStep(rng, focus, {
      id: 'einsetzen',
      title: 'Ort einsetzen',
      question: T`Wo ist ${m.the} bei ${tGiv}?`,
      right: xt,
      wrong: [
        { rule: 'phys-fkt-quadrat-vergessen', value: c2 * t1 + c1 * t1 + c0 },
        { rule: 'phys-fkt-quadrat-als-doppelt', value: c2 * 2 * t1 + c1 * t1 + c0 },
      ],
      show: xs,
      hint: T`Setze $t_1$ für $t$ in $x(t)$ ein; rechne zuerst die Potenz aus.`,
      detailed: T`$x(t_1) = ${substLatex(x, t1)} = ${qtyLatex(xt, M)}$.`,
      card,
    })
    if (!e) return null
    steps.push(e.step)
    result = xt - c0
    show = (y) => T`s = ${qtyLatex(y, M)}`
    label = 's'
    const st = valueStep(rng, focus, {
      id: 'strecke',
      title: 'Strecke seit dem Start',
      question: T`Welche Strecke hat ${m.the} seit $t = 0$ zurückgelegt?`,
      right: result,
      wrong: carry([{ rule: 'phys-fkt-startort-mitgezaehlt', value: xt }], via(e.shown, (y) => y - c0)),
      show,
      hint: T`Bei $t = 0$ war ${he} nicht bei $x = 0$, sondern am Startort $x(0)$. Die Strecke ist der Unterschied der Orte.`,
      detailed: T`Der Startort ist $x(0) = ${giv(c0, M)}$. Weil ${he} nur vorwärts ${m.verb}, ist die Strecke $s = x(t_1) - x(0) = ${qtyLatex(xt, M)} - ${giv(c0, M)} = ${qtyLatex(result, M)}$.`,
      card,
      unit: M,
      positive: true,
    })
    if (!st) return null
    steps.push(st.step)
    figure = fktFigure(m, x, end, {
      words: `${m.the}: Start bei ${valueText(c0)} m, bei ${valueText(t1)} s am Ort ${valueText(xt)} m.`,
      caption: T`Der Startort $x(0)$ ist der Achsenabschnitt im $x$-$t$-Diagramm. Die Strecke bis $t_1$ ist der Unterschied der Orte, im $v$-$t$-Diagramm die Fläche unter der Geraden bis $t_1$.`,
      marks: [markAt(xt)],
      meet: { t: t1, x: xt, label: 'bei t₁' },
    })
  } else {
    note = ask === 'v' ? T`${intro(m, x)} Wie schnell ist ${he} bei ${tGiv}?` : T`${intro(m, x)} Wie schnell ist ${he} bei ${tGiv}, und wie groß ist ${possLow(m.the)} Beschleunigung?`
    const d = deriveStep(rng, focus, { id: 'ableiten', from: x, fromName: 'x', toName: 'v', question: V_QUESTION, card })
    if (!d) return null
    steps.push(d.step)
    const last = ask === 'v'
    const vs = (y: number) => T`v(t_1) = ${qtyLatex(y, MS)}`
    const e = valueStep(rng, focus, {
      id: 'einsetzen',
      title: 'Geschwindigkeit einsetzen',
      question: T`Wie schnell ist ${m.the} bei ${tGiv}?`,
      right: vt,
      wrong: carry(
        [
          { rule: 'phys-fkt-falsche-funktion', value: xt },
          { rule: 'phys-fkt-mittel-statt-momentan', value: (xt - c0) / t1 },
        ],
        viaPoly(d.shown, (p) => polyAt(p, t1)),
      ),
      show: vs,
      hint: T`Setze $t_1$ in $v(t)$ ein, nicht in $x(t)$.`,
      detailed: T`$v(t_1) = ${substLatex(v, t1)} = ${qtyLatex(vt, MS)}$.`,
      card,
      ...(last ? { unit: MS } : {}),
    })
    if (!e) return null
    steps.push(e.step)
    if (last) {
      result = vt
      show = vs
      label = 'v'
    } else {
      result = 2 * c2
      show = (y) => T`a = ${qtyLatex(y, MS2)}`
      label = 'a'
      const b = valueStep(rng, focus, {
        id: 'beschleunigung',
        title: 'Noch einmal ableiten',
        question: T`Die Beschleunigung ist die Ableitung der Geschwindigkeit: $a(t) = \dot v(t)$. Wie groß ist sie?`,
        right: result,
        wrong: carry(
          [
            { rule: 'phys-fkt-koeffizient-als-a', value: c2 },
            { rule: 'phys-fkt-v-durch-t', value: vt / t1 },
            { rule: 'phys-fkt-falsche-funktion', value: vt },
          ],
          viaPoly(d.shown, (p) => polyAt(derivePoly(p), t1)),
        ),
        show,
        hint: T`Leite $v(t)$ noch einmal ab. Vergleiche mit $x(t) = x_0 + v_0\,t + \frac{1}{2}\,a\,t^2$: Vor $t^2$ steht $\frac{a}{2}$.`,
        detailed: T`$a(t) = \dot v(t) = ${polyLatex(derivePoly(v))}$, also $a = ${qtyLatex(result, MS2)}$, zu jeder Zeit gleich. Vor $t^2$ in $x(t)$ steht die halbe Beschleunigung.`,
        card,
        unit: MS2,
        positive: true,
      })
      if (!b) return null
      steps.push(b.step)
    }
    figure = fktFigure(m, x, end, {
      words: `${m.the}: bei ${valueText(t1)} s ${valueText(vt)} m/s schnell, Beschleunigung ${valueText(2 * c2)} m/s².`,
      caption: T`Die Tangente an die $x$-$t$-Kurve bei $t_1$ hat als Steigung die momentane Geschwindigkeit $v(t_1)$. Das $v$-$t$-Diagramm ist eine Gerade, ihre Steigung ist die Beschleunigung; das $a$-$t$-Diagramm ist waagerecht.`,
      tangent: t1,
    })
  }
  if (focus !== undefined && ORT_LEVEL_RULES[1].includes(focus) && !has(steps, focus)) return null
  return {
    task: { ref, instruction: 'Bewegungsfunktionen', note, steps, cards: [card], answerLabel: label, resultLatex: show(result), resultMotion: figure },
    form: `ortsfunktion:1:${ask}`,
    substance: m.id,
  }
}

// Ortsfunktion mit t³ (Vertiefung); wer nicht umkehrt, bekommt Beiwerte, mit denen er vorwärts fährt
function cubicOf(rng: Rng, m: FktMover): Poly {
  const s = m.scale
  return m.turns
    ? [
        scaled(rng, [0, 1, 2, 4, 5, 8, 10, 12, 15, 20], s),
        scaled(rng, [-4, -2, 0, 1, 2, 3, 4, 6, 8], s),
        scaled(rng, [-3, -2, -1.5, -1, 0, 1, 1.5, 2, 3], s),
        scaled(rng, [-1, -0.5, -0.25, 0.25, 0.5, 1], s),
      ]
    : [
        scaled(rng, [0, 1, 2, 4, 5, 8, 10], s),
        scaled(rng, [1, 2, 3, 4, 5, 6], s),
        scaled(rng, [-1, -0.5, 0, 0.5, 1, 1.5], s),
        scaled(rng, [-0.25, -0.1, 0.1, 0.25], s),
      ]
}

function ortDeeper(rng: Rng, ref: TaskRef, focus: string | undefined, m: FktMover, ask: OrtAsk2): PhysCalc | null {
  const x = cubicOf(rng, m)
  const v = derivePoly(x)
  const a = derivePoly(v)
  const he = pron(m.the)
  const steps: GuidedStep[] = []
  let note: string
  let result: number
  let show: (y: number) => string
  let label: string
  let figure: MotionFigure
  let card: string
  if (ask === 'mittel') {
    card = FUNKTIONEN_CARDS.mittel
    const t1 = rng.pick([1, 1.5, 2, 3])
    const t2 = t1 + rng.pick([1, 2, 3, 4])
    const end = t2 + 1
    if (!plausible(m, x, end)) return null
    const x1 = polyAt(x, t1)
    const x2 = polyAt(x, t2)
    const dx = x2 - x1
    const range = Math.max(Math.abs(x1), Math.abs(x2), Math.abs(dx))
    if (Math.abs(dx) < 0.1 * range || Math.abs(dx) < 0.5 * m.scale) return null
    const span = T`zwischen $t_1 = ${giv(t1, S)}$ und $t_2 = ${giv(t2, S)}$`
    note = T`${intro(m, x)} Wie groß ist ${possLow(m.the)} mittlere Geschwindigkeit ${span}?`
    const d = valueStep(rng, focus, {
      id: 'verschiebung',
      title: 'Verschiebung',
      question: T`Um wie viel ändert sich der Ort ${span}?`,
      right: dx,
      wrong: [
        { rule: 'phys-fkt-nur-endort', value: x2 },
        { rule: 'phys-fkt-differenz-falsch-herum', value: -dx },
      ],
      show: (y) => T`\Delta x = ${qtyLatex(y, M)}`,
      hint: T`Berechne die Orte zu beiden Zeiten und ziehe ab: $\Delta x = x(t_2) - x(t_1)$, mit Vorzeichen.`,
      detailed: T`$x(t_1) = ${qtyLatex(x1, M)}$ und $x(t_2) = ${qtyLatex(x2, M)}$, also $\Delta x = x(t_2) - x(t_1) = ${qtyLatex(dx, M)}$.`,
      card,
      scale: range,
    })
    if (!d) return null
    steps.push(d.step)
    result = dx / (t2 - t1)
    show = (y) => T`\bar v = ${qtyLatex(y, MS)}`
    label = T`\bar v`
    const mean = valueStep(rng, focus, {
      id: 'mittel',
      title: 'Mittlere Geschwindigkeit',
      question: T`Wie groß ist die mittlere Geschwindigkeit ${span}?`,
      right: result,
      wrong: carry(
        [
          { rule: 'phys-fkt-durch-endzeit', value: dx / t2 },
          { rule: 'phys-fkt-momentan-statt-mittel', value: polyAt(v, t2) },
          { rule: 'phys-fkt-mittel-der-endwerte', value: (polyAt(v, t1) + polyAt(v, t2)) / 2 },
        ],
        via(d.shown, (y) => y / (t2 - t1)),
      ),
      show,
      hint: T`Mittlere Geschwindigkeit ist Verschiebung durch Zeitspanne: $\bar v = \frac{\Delta x}{t_2 - t_1}$.`,
      detailed: T`$\bar v = \frac{\Delta x}{t_2 - t_1} = \frac{${qtyLatex(dx, M)}}{${giv(t2 - t1, S)}} = ${qtyLatex(result, MS)}$. Das ist die Steigung der Sekante durch die beiden Punkte im $x$-$t$-Diagramm.`,
      card,
      unit: MS,
      scale: Math.max(Math.abs(polyAt(v, t1)), Math.abs(polyAt(v, t2)), Math.abs(result)),
    })
    if (!mean) return null
    steps.push(mean.step)
    figure = fktFigure(m, x, end, {
      words: `${m.the}: zwischen ${valueText(t1)} s und ${valueText(t2)} s um ${valueText(dx)} m verschoben.`,
      caption: T`Die gestrichelte Gerade zwischen $t_1$ und $t_2$ ist die Sekante; ihre Steigung ist die mittlere Geschwindigkeit $\bar v$. Die momentane Geschwindigkeit ändert sich dabei laufend, wie das $v$-$t$-Diagramm zeigt.`,
      secantSpan: { from: t1, to: t2 },
    })
  } else {
    card = FUNKTIONEN_CARDS.ableiten
    const t1 = rng.pick([1, 1.5, 2, 2.5, 3, 4, 5])
    const end = t1 + Math.max(1, t1 / 2)
    if (!plausible(m, x, end)) return null
    const xt = polyAt(x, t1)
    const vt = polyAt(v, t1)
    const at = polyAt(a, t1)
    const tGiv = T`$t_1 = ${giv(t1, S)}$`
    note = ask === 'momentan' ? T`${intro(m, x)} Welche Geschwindigkeit $v(t_1)$ hat ${he} bei ${tGiv}?` : T`${intro(m, x)} Welche Beschleunigung $a(t_1)$ hat ${he} bei ${tGiv}?`
    if (ask === 'momentan') card = FUNKTIONEN_CARDS.mittel
    const d = deriveStep(rng, focus, { id: 'ableiten', from: x, fromName: 'x', toName: 'v', question: V_QUESTION, card })
    if (!d) return null
    steps.push(d.step)
    if (ask === 'momentan') {
      if (Math.abs(vt) < 0.3 * m.scale) return null
      result = vt
      show = (y) => T`v(t_1) = ${qtyLatex(y, MS)}`
      label = 'v'
      const e = valueStep(rng, focus, {
        id: 'einsetzen',
        title: 'Momentane Geschwindigkeit',
        question: T`Welche Geschwindigkeit $v(t_1)$ hat ${m.the} bei ${tGiv}?`,
        right: vt,
        wrong: carry(
          [
            { rule: 'phys-fkt-falsche-funktion', value: xt },
            { rule: 'phys-fkt-mittel-statt-momentan', value: (xt - x[0]) / t1 },
            ...(vt < 0 ? [{ rule: 'phys-bew-vorzeichen', value: -vt }] : []),
          ],
          viaPoly(d.shown, (p) => polyAt(p, t1)),
        ),
        show,
        hint: T`Die momentane Geschwindigkeit ist der Wert von $v(t)$ in diesem Augenblick: $t_1$ in $v(t)$ einsetzen.`,
        detailed: T`$v(t_1) = ${substLatex(v, t1)} = ${qtyLatex(vt, MS)}$. Das ist die Steigung der Tangente an die $x$-$t$-Kurve bei $t_1$.`,
        card,
        unit: MS,
        scale: Math.max(Math.abs(vt), Math.abs(xt) / 4),
      })
      if (!e) return null
      steps.push(e.step)
    } else {
      if (Math.abs(at) < 0.3 * m.scale) return null
      const d2 = deriveStep(rng, focus, { id: 'ableiten-2', from: v, fromName: 'v', toName: 'a', question: A_QUESTION, card })
      if (!d2) return null
      steps.push(d2.step)
      result = at
      show = (y) => T`a(t_1) = ${qtyLatex(y, MS2)}`
      label = 'a'
      const e = valueStep(rng, focus, {
        id: 'einsetzen',
        title: 'Beschleunigung einsetzen',
        question: T`Welche Beschleunigung $a(t_1)$ hat ${m.the} bei ${tGiv}?`,
        right: at,
        wrong: carry(
          [
            { rule: 'phys-fkt-falsche-funktion', value: vt },
            { rule: 'phys-fkt-v-durch-t', value: vt / t1 },
          ],
          viaPoly(d2.shown, (p) => polyAt(p, t1)),
        ),
        show,
        hint: T`Setze $t_1$ in $a(t)$ ein.`,
        detailed: T`$a(t_1) = ${substLatex(a, t1)} = ${qtyLatex(at, MS2)}$.`,
        card,
        unit: MS2,
        scale: Math.max(Math.abs(at), Math.abs(vt) / 2),
      })
      if (!e) return null
      steps.push(e.step)
    }
    figure = fktFigure(m, x, end, {
      words: `${m.the}: bei ${valueText(t1)} s am Ort ${valueText(xt)} m, ${valueText(vt)} m/s schnell, Beschleunigung ${valueText(at)} m/s².`,
      caption: T`Die Tangente an die $x$-$t$-Kurve bei $t_1$ hat als Steigung die momentane Geschwindigkeit $v(t_1)$. Mit $t^3$ in $x(t)$ ist $v(t)$ eine Parabel und $a(t)$ eine Gerade: Die Beschleunigung ändert sich gleichmäßig.`,
      tangent: t1,
    })
  }
  if (focus !== undefined && ORT_LEVEL_RULES[2].includes(focus) && !has(steps, focus)) return null
  return {
    task: { ref, instruction: 'Bewegungsfunktionen', note, steps, cards: [card], answerLabel: label, resultLatex: show(result), resultMotion: figure },
    form: `ortsfunktion:2:${ask}`,
    substance: m.id,
  }
}

// Klausurniveau: Umkehrpunkt. v(t) = k (t − r₁)(t − r₂) mit k = 3 c₃; Fall „vorher“ r₁ < 0 < r₂ (die negative Lösung liegt vor dem
// Start), Fall „zweimal“ 0 < r₁ < r₂ (gefragt ist die erste Umkehr)
function turnTask(rng: Rng, ref: TaskRef, focus: string | undefined, m: FktMover, ask: Exclude<OrtAsk3, 'schnellste'>): PhysCalc | null {
  const card = FUNKTIONEN_CARDS.umkehr
  const s = m.scale
  const twice = ask !== 'weg' && rng.next() < 0.4
  const r1 = twice ? rng.pick([1, 2]) : rng.pick([-2, -1])
  const r2 = twice ? r1 + rng.pick([2, 3]) : rng.pick([2, 3, 4, 5])
  const k = rng.pick([1.5, 3]) * (rng.next() < 0.5 ? 1 : -1) * s
  const c3 = round3(k / 3)
  const c2 = round3((-k * (r1 + r2)) / 2)
  const c1 = round3(k * r1 * r2)
  const c0 = scaled(rng, [0, 2, 4, 5, 8, 10, 12, 15, 20], s)
  const x: Poly = [c0, c1, c2, c3]
  if (!nicePoly(x)) return null
  const tu = twice ? r1 : r2
  const other = twice ? r2 : r1
  // die gerundeten Beiwerte haben genau diese Nullstellen von v(t)
  if (Math.abs(polyAt(derivePoly(x), r1)) > 1e-9 || Math.abs(polyAt(derivePoly(x), r2)) > 1e-9) return null
  const tEnd = ask === 'weg' ? tu + rng.pick([1, 1.5, 2]) : tu + Math.max(1.5, tu / 2)
  if (!plausible(m, x, Math.max(tEnd, tu + 1))) return null
  const v = derivePoly(x)
  const xu = polyAt(x, tu)
  // nicht am Nullpunkt umkehren (sonst sähe der Denkfehler „Umkehr bei x = 0“ richtig aus)
  if (Math.abs(xu) < 0.3 * s) return null
  const he = pron(m.the)
  const steps: GuidedStep[] = []
  const first = twice ? ' zum ersten Mal' : ''
  const tEndGiv = T`$t_2 = ${giv(tEnd, S)}$`
  const note =
    ask === 'umkehr-zeit'
      ? T`${intro(m, x)} Wann kehrt ${he}${first} um?`
      : ask === 'umkehr-ort'
        ? T`${intro(m, x)} Wann kehrt ${he}${first} um, und wo ist ${he} dann?`
        : T`${intro(m, x)} Welchen Weg legt ${he} von $t = 0$ bis ${tEndGiv} zurück?`
  const d = deriveStep(rng, focus, { id: 'ableiten', from: x, fromName: 'x', toName: 'v', question: V_QUESTION, card })
  if (!d) return null
  steps.push(d.step)
  steps.push({
    id: 'bedingung',
    title: 'Bedingung',
    question: ask === 'weg' ? 'Der Weg zählt jedes Stück voll, auch zurück. Darum braucht es zuerst den Umkehrpunkt. Welche Bedingung gilt dort?' : 'Welche Bedingung gilt im Umkehrpunkt?',
    choices: textChoices(rng, '$v(t) = 0$', [
      { rule: 'phys-fkt-bedingung-a', content: '$a(t) = 0$' },
      { rule: 'phys-fkt-bedingung-x', content: '$x(t) = 0$' },
    ], focus),
    hint: 'Im Umkehrpunkt wechselt die Bewegung die Richtung. Welche Größe wechselt dort ihr Vorzeichen?',
    explanation: {
      detailed: T`Vor der Umkehr ist $v$ positiv, danach negativ (oder umgekehrt). Dazwischen ist ${he} einen Augenblick lang in Ruhe: $v(t) = 0$. Die Beschleunigung ist dort meist nicht $0$, sonst kehrte ${he} nicht um.`,
      short: '$v(t) = 0$',
    },
    established: 'v(t) = 0',
    cards: [card],
  })
  const roots = rootsStep(rng, { a: 3 * c3, b: 2 * c2, c: c1, v: 't', focus, card })
  // ein Fehler beim Lösen kann dieselben Lösungen ergeben (r₁ = −r₂): dann zu wenige Antworten
  if (!roots || roots.step.choices.length < 3) return null
  steps.push(roots.step)
  const slipShown = QUAD_SLIPS.filter((sl) => roots.step.choices.some((c) => c.errorRuleId === sl.rule))
  // Zeit, die man mit den falschen Lösungen nehmen würde (die gleiche Wahl: erste positive bzw. die positive)
  const pickOf = (r: readonly [number, number]) => {
    const pos = [...r].filter((y) => y > 1e-9).sort((p, q) => p - q)
    return pos.length === 0 ? NaN : twice ? pos[0] : pos[pos.length - 1]
  }
  const otherRule = twice ? 'phys-fkt-spaetere-umkehr' : 'phys-quad-negative-zeit'
  const tShow = (y: number) => T`t_\mathrm{U} = ${qtyLatex(y, S)}`
  const lastZeit = ask === 'umkehr-zeit'
  const tStep = valueStep(rng, focus, {
    id: 'umkehrzeit',
    title: 'Sinnvolle Lösung',
    question: twice ? 'Welche Lösung ist die erste Umkehr nach dem Start?' : 'Welche Lösung ist die Umkehr nach dem Start?',
    right: tu,
    wrong: carry(
      [{ rule: otherRule, value: other }],
      slipShown.map((sl) => ({ rule: sl.rule, value: pickOf(sl.roots([r2, r1])) })),
    ),
    show: tShow,
    hint: twice ? 'Beide Lösungen liegen nach dem Start. Welche kommt zuerst?' : 'Die Uhr startet bei $t = 0$; eine negative Zeit liegt vor dem Start.',
    detailed: twice
      ? T`Beide Lösungen sind positiv: ${he} kehrt bei $t = ${giv(r1, S)}$ um und bei $t = ${giv(r2, S)}$ noch einmal. Zum ersten Mal also bei $t_\mathrm{U} = ${giv(tu, S)}$.`
      : T`Die Lösung $t = ${giv(r1, S)}$ liegt vor dem Start; dort gilt die Ortsfunktion nicht. Umkehr also bei $t_\mathrm{U} = ${giv(tu, S)}$.`,
    card,
    ...(lastZeit ? { unit: S } : {}),
  })
  if (!tStep) return null
  steps.push(tStep.step)
  let result: number
  let show: (y: number) => string
  let label: string
  if (lastZeit) {
    result = tu
    show = tShow
    label = T`t_\mathrm{U}`
  } else {
    const xShow = (y: number) => T`x(t_\mathrm{U}) = ${qtyLatex(y, M)}`
    const lastOrt = ask === 'umkehr-ort'
    const range = Math.max(Math.abs(xu), Math.abs(c0), Math.abs(polyAt(x, tEnd)), 1 * s)
    const xStep = valueStep(rng, focus, {
      id: 'umkehrort',
      title: 'Ort der Umkehr',
      question: T`Wo ist ${m.the} bei $t_\mathrm{U}$?`,
      right: xu,
      wrong: carry([{ rule: 'phys-fkt-falsche-funktion', value: polyAt(v, tu) }], via(tStep.shown, (t) => polyAt(x, t))),
      show: xShow,
      hint: T`Setze $t_\mathrm{U}$ in die Ortsfunktion $x(t)$ ein.`,
      detailed: T`$x(t_\mathrm{U}) = ${substLatex(x, tu)} = ${qtyLatex(xu, M)}$.`,
      card,
      scale: range,
      ...(lastOrt ? { unit: M } : {}),
    })
    if (!xStep) return null
    steps.push(xStep.step)
    if (lastOrt) {
      result = xu
      show = xShow
      label = T`x(t_\mathrm{U})`
    } else {
      const xe = polyAt(x, tEnd)
      result = Math.abs(xu - c0) + Math.abs(xe - xu)
      show = (y) => T`s = ${qtyLatex(y, M)}`
      label = 's'
      const w = valueStep(rng, focus, {
        id: 'weg',
        title: 'Weg mit Umkehr',
        question: T`Welchen Weg legt ${m.the} von $t = 0$ bis ${tEndGiv} zurück?`,
        right: result,
        wrong: carry(
          [
            { rule: 'phys-fkt-weg-gleich-verschiebung', value: Math.abs(xe - c0) },
            { rule: 'phys-fkt-weg-ohne-rueckweg', value: Math.abs(xu - c0) },
          ],
          via(xStep.shown, (y) => Math.abs(y - c0) + Math.abs(xe - y)),
        ),
        show,
        hint: T`Teile die Fahrt am Umkehrpunkt: hin bis $t_\mathrm{U}$, dann zurück bis $t_2$. Beide Stücke zählen mit ihrem Betrag.`,
        detailed: T`Hin: $|x(t_\mathrm{U}) - x(0)| = |${qtyLatex(xu, M)} - ${giv(c0, M)}| = ${qtyLatex(Math.abs(xu - c0), M)}$. Zurück: $x(t_2) = ${qtyLatex(xe, M)}$, also $|x(t_2) - x(t_\mathrm{U})| = ${qtyLatex(Math.abs(xe - xu), M)}$. Zusammen $s = ${qtyLatex(result, M)}$; die Verschiebung wäre nur $${qtyLatex(xe - c0, M)}$.`,
        card,
        unit: M,
        positive: true,
        scale: Math.max(result, Math.abs(xe - c0)),
      })
      if (!w) return null
      steps.push(w.step)
    }
  }
  return {
    task: {
      ref,
      instruction: 'Bewegungsfunktionen',
      note,
      steps,
      cards: [card],
      answerLabel: label,
      resultLatex: show(result),
      resultMotion: fktFigure(m, x, tEnd, {
        words: `${m.the} kehrt bei ${valueText(tu)} s am Ort ${valueText(xu)} m um.`,
        caption: T`Im Umkehrpunkt hat die $x$-$t$-Kurve eine waagerechte Tangente, und die $v$-$t$-Kurve schneidet die Zeitachse: $v = 0$. Die Beschleunigung ist dort nicht $0$.`,
        marks: [markAt(xu)],
        meet: { t: tu, x: xu, label: 'Umkehrpunkt' },
      }),
    },
    form: `ortsfunktion:3:${ask}:${twice ? 'zweimal' : 'vorher'}`,
    substance: m.id,
  }
}

// Klausurniveau: größte Geschwindigkeit. v(t) = v_max − k (t − t*)² mit v(0) ≥ 0, also c₃ = −k/3, c₂ = k t*, c₁ = v_max − k t*²
function fastestTask(rng: Rng, ref: TaskRef, focus: string | undefined, m: FktMover): PhysCalc | null {
  const card = FUNKTIONEN_CARDS.umkehr
  const s = m.scale
  const kk = rng.pick([1.5, 3]) * s
  const ts = rng.pick([1, 1.5, 2, 2.5, 3, 4])
  const vmax = scaled(rng, [2, 3, 4, 5, 6, 8, 10, 12], s)
  const c3 = round3(-kk / 3)
  const c2 = round3(kk * ts)
  const c1 = round3(vmax - kk * ts * ts)
  const c0 = scaled(rng, [0, 2, 4, 5, 8, 10, 12, 15, 20], s)
  const x: Poly = [c0, c1, c2, c3]
  if (c1 < 0 || !nicePoly(x) || !plausible(m, x, 2 * ts)) return null
  const v = derivePoly(x)
  const a = derivePoly(v)
  if (Math.abs(polyAt(a, ts)) > 1e-9 || Math.abs(polyAt(v, ts) - vmax) > 1e-9) return null
  const he = pron(m.the)
  const steps: GuidedStep[] = []
  const note = T`${intro(m, x)} Wann ist ${possF(m.the).toLowerCase()} Geschwindigkeit am größten, und wie groß ist sie dann?`
  const d = deriveStep(rng, focus, { id: 'ableiten', from: x, fromName: 'x', toName: 'v', question: V_QUESTION, card })
  if (!d) return null
  steps.push(d.step)
  const d2 = deriveStep(rng, focus, { id: 'ableiten-2', from: v, fromName: 'v', toName: 'a', question: A_QUESTION, card })
  if (!d2) return null
  steps.push(d2.step)
  steps.push({
    id: 'bedingung',
    title: 'Bedingung',
    question: 'Welche Bedingung gilt dort, wo die Geschwindigkeit am größten ist?',
    choices: textChoices(rng, '$a(t) = 0$', [
      { rule: 'phys-fkt-bedingung-v', content: '$v(t) = 0$' },
      { rule: 'phys-fkt-bedingung-x', content: '$x(t) = 0$' },
    ], focus),
    hint: 'Bis dahin wird die Geschwindigkeit größer, danach kleiner. Was gilt dann für ihre Änderung?',
    explanation: {
      detailed: T`Am Gipfel der $v$-$t$-Kurve hört $v$ auf zu wachsen: Ihre Steigung, die Beschleunigung, ist dort $0$. Bei $v = 0$ stünde ${he} dagegen still.`,
      short: '$a(t) = 0$',
    },
    established: 'a(t) = 0',
    cards: [card],
  })
  // Zeit, bei der eine (falsche) lineare Beschleunigung null wird
  const zeroOf = (p: Poly) => (Math.abs(p[1] ?? 0) < 1e-12 ? NaN : -(p[0] ?? 0) / p[1])
  const vRoot = ts + Math.sqrt(vmax / kk)
  const tShow = (y: number) => T`t^* = ${qtyLatex(y, S)}`
  const z = valueStep(rng, focus, {
    id: 'zeit',
    title: 'Zeit',
    question: 'Wann ist die Geschwindigkeit am größten?',
    right: ts,
    wrong: carry([{ rule: 'phys-fkt-bedingung-v', value: vRoot }], viaPoly(d2.shown, zeroOf)),
    show: tShow,
    hint: T`Setze $a(t) = ${polyLatex(a)}$ gleich $0$ und löse nach $t$ auf.`,
    detailed: T`$${polyLatex(a)} = 0$ ergibt $t^* = ${giv(ts, S)}$.`,
    card,
    positive: true,
  })
  if (!z) return null
  steps.push(z.step)
  const vShow = (y: number) => T`v(t^*) = ${qtyLatex(y, MS)}`
  const result = vmax
  const last = valueStep(rng, focus, {
    id: 'hoechstwert',
    title: 'Größte Geschwindigkeit',
    question: T`Wie groß ist die Geschwindigkeit bei $t^*$?`,
    right: result,
    wrong: carry([{ rule: 'phys-fkt-falsche-funktion', value: polyAt(x, ts) }], via(z.shown, (t) => polyAt(v, t))),
    show: vShow,
    hint: T`Setze $t^*$ in $v(t)$ ein.`,
    detailed: T`$v(t^*) = ${substLatex(v, ts)} = ${qtyLatex(result, MS)}$.`,
    card,
    unit: MS,
    scale: Math.max(result, Math.abs(polyAt(x, ts)) / 4),
  })
  if (!last) return null
  steps.push(last.step)
  if (focus !== undefined && ORT_LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Bewegungsfunktionen',
      note,
      steps,
      cards: [card],
      answerLabel: 'v',
      resultLatex: vShow(result),
      resultMotion: fktFigure(m, x, 2 * ts, {
        words: `${m.the}: größte Geschwindigkeit ${valueText(result)} m/s bei ${valueText(ts)} s.`,
        caption: T`Bei $t^*$ hat die $v$-$t$-Kurve ihren Gipfel, und die $a$-$t$-Gerade schneidet die Zeitachse: $a = 0$. Im $x$-$t$-Diagramm ist die Kurve dort am steilsten, wie die Tangente zeigt.`,
        tangent: ts,
      }),
    },
    form: 'ortsfunktion:3:schnellste',
    substance: m.id,
  }
}

function ortExam(rng: Rng, ref: TaskRef, focus: string | undefined, m: FktMover, ask: OrtAsk3): PhysCalc | null {
  if (ask === 'schnellste') return fastestTask(rng, ref, focus, m)
  const calc = turnTask(rng, ref, focus, m, ask)
  if (calc && focus !== undefined && ORT_LEVEL_RULES[3].includes(focus) && !has(calc.task.steps, focus)) return null
  return calc
}

// ---------------------------------------------------------------- Rechenart „integrieren“

export type IntAsk1 = 'ort' | 'strecke'
export const INT_ASKS_1: readonly IntAsk1[] = ['ort', 'strecke']
export type IntAsk2 = 'ort' | 'bedingung'
export const INT_ASKS_2: readonly IntAsk2[] = ['ort', 'bedingung']
export type IntAsk3 = 'v' | 'ort'
export const INT_ASKS_3: readonly IntAsk3[] = ['v', 'ort']

export const INT_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: ['phys-fkt-startwert-vergessen', 'phys-fkt-nicht-geteilt', 'phys-fkt-falsche-funktion', 'phys-fkt-startort-mitgezaehlt'],
  2: ['phys-fkt-startwert-vergessen', 'phys-fkt-nicht-geteilt', 'phys-fkt-abgeleitet-statt-integriert', 'phys-fkt-falsche-funktion', 'phys-fkt-konstante-am-start', 'phys-fkt-konstante-vorzeichen'],
  3: ['phys-fkt-startwert-vergessen', 'phys-fkt-nicht-geteilt', 'phys-fkt-startwerte-vertauscht', 'phys-fkt-falsche-funktion', 'phys-bew-vorzeichen'],
  4: [],
  5: [],
}

const X_QUESTION = T`Der Ort ist die Stammfunktion der Geschwindigkeit, mit dem Startort als Konstante. Welche Funktion ist $x(t)$?`
const INT_HINT = T`Integriere Glied für Glied: $c\,t^n \to \frac{c}{n + 1}\,t^{n+1}$. Die Konstante ist der Startwert bei $t = 0$.`

// Ort aus v(t) mit Startort x0 (falsch: Startort vergessen, nicht geteilt, abgeleitet statt integriert; swap: andere Konstante)
function integrateStep(rng: Rng, focus: string | undefined, o: { readonly id: string; readonly from: Poly; readonly c0: number; readonly toName: 'x' | 'v'; readonly question: string; readonly constName: string; readonly swap?: number; readonly derived?: true; readonly card: string }): PolyBuilt | null {
  const right = integratePoly(o.from, o.c0)
  const fromName = o.toName === 'x' ? 'v' : 'a'
  return polyStep(rng, focus, {
    id: o.id,
    title: o.toName === 'x' ? 'Integrieren: Ort' : 'Integrieren: Geschwindigkeit',
    question: o.question,
    name: o.toName,
    right,
    wrong: [
      { rule: 'phys-fkt-startwert-vergessen', poly: integratePoly(o.from, 0) },
      { rule: 'phys-fkt-nicht-geteilt', poly: integrateNoDivide(o.from, o.c0) },
      ...(o.swap !== undefined ? [{ rule: 'phys-fkt-startwerte-vertauscht', poly: integratePoly(o.from, o.swap) }] : []),
      ...(o.derived ? [{ rule: 'phys-fkt-abgeleitet-statt-integriert', poly: [derivePoly(o.from)[0] + o.c0, ...derivePoly(o.from).slice(1)] }] : []),
    ],
    hint: INT_HINT,
    detailed: T`Glied für Glied integriert, mit $${o.constName} = ${giv(o.c0, o.toName === 'x' ? M : MS)}$ als Konstante: $${fnLatex(o.toName, right)}$. Probe: Abgeleitet ergibt das wieder $${fnLatex(fromName, o.from)}$.`,
    card: o.card,
  })
}

function intBasic(rng: Rng, ref: TaskRef, focus: string | undefined, m: FktMover, ask: IntAsk1): PhysCalc | null {
  const card = FUNKTIONEN_CARDS.integrieren
  const s = m.scale
  const c2 = scaled(rng, [0.25, 0.5, 0.75, 1, 1.5, 2], s)
  const c1 = scaled(rng, [0, 1, 2, 3, 4, 5, 6, 8], s)
  const c0 = scaled(rng, [2, 3, 5, 8, 10, 12, 15, 20, 25], s)
  const t1 = rng.pick([2, 3, 4, 5, 6, 8])
  const x: Poly = [c0, c1, c2]
  const end = ask === 'strecke' ? t1 : t1 + Math.max(1, t1 / 2)
  if (!plausible(m, x, end)) return null
  const v = derivePoly(x)
  const he = pron(m.the)
  const xt = polyAt(x, t1)
  const tGiv = T`$t_1 = ${giv(t1, S)}$`
  const note = T`${m.who} ${m.where}. ${possF(m.the)} Geschwindigkeit ist $${fnLatex('v', v)}$ ${UNITS_V}. Bei $t = 0$ ist ${he} am Ort $x_0 = ${giv(c0, M)}$. ${ask === 'ort' ? T`Wo ist ${he} bei ${tGiv}?` : T`Welche Strecke legt ${he} bis ${tGiv} zurück?`}`
  const steps: GuidedStep[] = []
  const i = integrateStep(rng, focus, { id: 'integrieren', from: v, c0, toName: 'x', question: X_QUESTION, constName: 'x_0', card })
  if (!i) return null
  steps.push(i.step)
  const lastOrt = ask === 'ort'
  const xs = (y: number) => T`x(t_1) = ${qtyLatex(y, M)}`
  const e = valueStep(rng, focus, {
    id: 'einsetzen',
    title: 'Ort einsetzen',
    question: T`Wo ist ${m.the} bei ${tGiv}?`,
    right: xt,
    wrong: carry([{ rule: 'phys-fkt-falsche-funktion', value: polyAt(v, t1) }], viaPoly(i.shown, (p) => polyAt(p, t1))),
    show: xs,
    hint: T`Setze $t_1$ in $x(t)$ ein.`,
    detailed: T`$x(t_1) = ${substLatex(x, t1)} = ${qtyLatex(xt, M)}$.`,
    card,
    ...(lastOrt ? { unit: M } : {}),
  })
  if (!e) return null
  steps.push(e.step)
  let result = xt
  let show = xs
  let label = 'x'
  if (!lastOrt) {
    result = xt - c0
    show = (y) => T`s = ${qtyLatex(y, M)}`
    label = 's'
    const st = valueStep(rng, focus, {
      id: 'strecke',
      title: 'Strecke',
      question: T`Welche Strecke hat ${m.the} bis ${tGiv} zurückgelegt?`,
      right: result,
      wrong: carry([{ rule: 'phys-fkt-startort-mitgezaehlt', value: xt }], via(e.shown, (y) => y - c0)),
      show,
      hint: 'Die Strecke ist der Unterschied der Orte: Ort am Ende minus Startort.',
      detailed: T`$s = x(t_1) - x_0 = ${qtyLatex(xt, M)} - ${giv(c0, M)} = ${qtyLatex(result, M)}$. Das ist die Fläche unter $v(t)$ von $0$ bis $t_1$.`,
      card,
      unit: M,
      positive: true,
    })
    if (!st) return null
    steps.push(st.step)
  }
  if (focus !== undefined && INT_LEVEL_RULES[1].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Bewegungsfunktionen',
      note,
      steps,
      cards: [card],
      answerLabel: label,
      resultLatex: show(result),
      resultMotion: fktFigure(m, x, end, {
        words: `${m.the}: Start bei ${valueText(c0)} m, bei ${valueText(t1)} s am Ort ${valueText(xt)} m.`,
        caption: lastOrt
          ? T`Die Fläche unter $v(t)$ ist die Verschiebung; dazu kommt der Startort $x_0$, der Achsenabschnitt im $x$-$t$-Diagramm.`
          : T`Die Fläche unter $v(t)$ von $0$ bis $t_1$ ist die Strecke. Im $x$-$t$-Diagramm ist sie der Unterschied zwischen Endort und Startort.`,
        marks: [markAt(xt)],
        meet: { t: t1, x: xt, label: 'bei t₁' },
      }),
    },
    form: `integrieren:1:${ask}`,
    substance: m.id,
  }
}

function intDeeper(rng: Rng, ref: TaskRef, focus: string | undefined, m: FktMover, ask: IntAsk2): PhysCalc | null {
  const card = FUNKTIONEN_CARDS.integrieren
  const x = cubicOf(rng, m)
  const c0 = x[0]
  if (Math.abs(c0) < 1e-9) return null
  const v = derivePoly(x)
  const he = pron(m.the)
  const steps: GuidedStep[] = []
  const xs = (sub: string) => (y: number) => T`x(t_${sub}) = ${qtyLatex(y, M)}`
  let note: string
  let result: number
  let show: (y: number) => string
  let figure: MotionFigure
  const intro2 = T`${m.who} ${m.where}. ${possF(m.the)} Geschwindigkeit ist $${fnLatex('v', v)}$ ${UNITS_V}.`
  if (ask === 'ort') {
    const t1 = rng.pick([1, 1.5, 2, 2.5, 3, 4, 5])
    const end = t1 + Math.max(1, t1 / 2)
    if (!plausible(m, x, end)) return null
    const xt = polyAt(x, t1)
    const tGiv = T`$t_1 = ${giv(t1, S)}$`
    note = T`${intro2} Bei $t = 0$ ist ${he} am Ort $x_0 = ${giv(c0, M)}$. Wo ist ${he} bei ${tGiv}?`
    const i = integrateStep(rng, focus, { id: 'integrieren', from: v, c0, toName: 'x', question: X_QUESTION, constName: 'x_0', derived: true, card })
    if (!i) return null
    steps.push(i.step)
    result = xt
    show = xs('1')
    const e = valueStep(rng, focus, {
      id: 'einsetzen',
      title: 'Ort einsetzen',
      question: T`Wo ist ${m.the} bei ${tGiv}?`,
      right: xt,
      wrong: carry([{ rule: 'phys-fkt-falsche-funktion', value: polyAt(v, t1) }], viaPoly(i.shown, (p) => polyAt(p, t1))),
      show,
      hint: T`Setze $t_1$ in $x(t)$ ein.`,
      detailed: T`$x(t_1) = ${substLatex(x, t1)} = ${qtyLatex(xt, M)}$.`,
      card,
      unit: M,
      scale: Math.max(Math.abs(xt), Math.abs(c0), 1 * m.scale),
    })
    if (!e) return null
    steps.push(e.step)
    figure = fktFigure(m, x, end, {
      words: `${m.the}: Start bei ${valueText(c0)} m, bei ${valueText(t1)} s am Ort ${valueText(xt)} m.`,
      caption: T`Die Fläche unter $v(t)$ bis $t_1$ ist die Verschiebung (unter der Zeitachse zählt sie negativ); dazu kommt der Startort $x_0$.`,
      marks: [markAt(xt)],
      meet: { t: t1, x: xt, label: 'bei t₁' },
    })
  } else {
    const t1 = rng.pick([1, 2, 3])
    const t2 = t1 + rng.pick([1, 2, 3])
    const end = t2 + 1
    if (!plausible(m, x, end)) return null
    const x1 = polyAt(x, t1)
    const x2 = polyAt(x, t2)
    if (Math.abs(x1 * 100 - Math.round(x1 * 100)) > 1e-6) return null
    const F = integratePoly(v, 0)
    const Fn = integrateNoDivide(v, 0)
    const Fd = derivePoly(v)
    const known = T`Bei $t_1 = ${giv(t1, S)}$ ist ${he} am Ort $x_1 = ${giv(x1, M)}$`
    note = T`${intro2} ${known}. Wo ist ${he} bei $t_2 = ${giv(t2, S)}$?`
    const withC = (p: Poly) => T`x(t) = ${polyLatex(p)} + C`
    const i = polyStep(rng, focus, {
      id: 'stammfunktion',
      title: 'Integrieren mit Konstante',
      question: T`Der Startort ist hier nicht gegeben. Welche Funktion ist $x(t)$, mit einer Konstanten $C$?`,
      name: 'x',
      right: F,
      rightContent: withC(F),
      wrong: [
        { rule: 'phys-fkt-startwert-vergessen', poly: F, content: fnLatex('x', F) },
        { rule: 'phys-fkt-nicht-geteilt', poly: Fn, content: withC(Fn) },
        { rule: 'phys-fkt-abgeleitet-statt-integriert', poly: Fd, content: withC(Fd) },
      ],
      hint: INT_HINT,
      detailed: T`Glied für Glied integriert: $${withC(F)}$. Die Konstante $C$ ist der Ort bei $t = 0$; sie folgt aus dem bekannten Ort bei $t_1$.`,
      card,
    })
    if (!i) return null
    steps.push(i.step)
    const C = x1 - polyAt(F, t1)
    const cShow = (y: number) => T`C = ${qtyLatex(y, M)}`
    const range = Math.max(Math.abs(x1), Math.abs(C), Math.abs(polyAt(F, t1)))
    const shownPoly = (rule: string) => i.shown.find((w) => w.rule === rule)?.poly
    const nd = shownPoly('phys-fkt-nicht-geteilt')
    const dd = shownPoly('phys-fkt-abgeleitet-statt-integriert')
    const cs = valueStep(rng, focus, {
      id: 'konstante',
      title: 'Konstante bestimmen',
      question: T`${known}. Wie groß ist $C$?`,
      right: C,
      wrong: [
        { rule: 'phys-fkt-konstante-am-start', value: x1 },
        { rule: 'phys-fkt-konstante-vorzeichen', value: x1 + polyAt(F, t1) },
        ...(nd ? [{ rule: 'phys-fkt-nicht-geteilt', value: x1 - polyAt(nd, t1) }] : []),
        ...(dd ? [{ rule: 'phys-fkt-abgeleitet-statt-integriert', value: x1 - polyAt(dd, t1) }] : []),
      ],
      show: cShow,
      hint: T`Setze $t_1$ in $x(t)$ ein und setze das Ergebnis gleich $x_1$. Dann nach $C$ auflösen.`,
      detailed: T`$x(t_1) = ${substLatex(F, t1)} + C = ${giv(x1, M)}$, also $C = ${giv(x1, M)} - ${qtyP(polyAt(F, t1), M)} = ${qtyLatex(C, M)}$.`,
      card,
      scale: range,
    })
    if (!cs) return null
    steps.push(cs.step)
    result = x2
    show = xs('2')
    const polyOf = (rule: string) => (rule === 'phys-fkt-nicht-geteilt' ? nd! : rule === 'phys-fkt-abgeleitet-statt-integriert' ? dd! : F)
    const e = valueStep(rng, focus, {
      id: 'einsetzen',
      title: 'Ort einsetzen',
      question: T`Wo ist ${m.the} bei $t_2 = ${giv(t2, S)}$?`,
      right: x2,
      wrong: carry(
        i.shown.some((w) => w.rule === 'phys-fkt-startwert-vergessen') ? [{ rule: 'phys-fkt-startwert-vergessen', value: polyAt(F, t2) }] : [],
        cs.shown.map((w) => ({ rule: w.rule, value: polyAt(polyOf(w.rule), t2) + w.value })),
      ),
      show,
      hint: T`Setze $t_2$ in $x(t)$ ein, jetzt mit dem Wert von $C$.`,
      detailed: T`$x(t_2) = ${substLatex(F, t2)} ${C < 0 ? '-' : '+'} ${qtyLatex(Math.abs(C), M)} = ${qtyLatex(x2, M)}$.`,
      card,
      unit: M,
      scale: Math.max(Math.abs(x2), range),
    })
    if (!e) return null
    steps.push(e.step)
    figure = fktFigure(m, x, end, {
      words: `${m.the}: bei ${valueText(t1)} s am Ort ${valueText(x1)} m, bei ${valueText(t2)} s am Ort ${valueText(x2)} m.`,
      caption: T`Der bekannte Punkt (Kreis) legt die Kurve im $x$-$t$-Diagramm fest: Ohne ihn passte jede nach oben oder unten verschobene Kurve zu $v(t)$. Die Konstante $C$ ist der Achsenabschnitt.`,
      marks: [markAt(x2)],
      points: [{ panel: 'x', t: t1, value: x1 }],
      meet: { t: t2, x: x2, label: 'bei t₂' },
    })
  }
  if (focus !== undefined && INT_LEVEL_RULES[2].includes(focus) && !has(steps, focus)) return null
  return {
    task: { ref, instruction: 'Bewegungsfunktionen', note, steps, cards: [card], answerLabel: 'x', resultLatex: show(result), resultMotion: figure },
    form: `integrieren:2:${ask}`,
    substance: m.id,
  }
}

function intExam(rng: Rng, ref: TaskRef, focus: string | undefined, m: FktMover, ask: IntAsk3): PhysCalc | null {
  const card = FUNKTIONEN_CARDS.integrieren
  const x = cubicOf(rng, m)
  const [c0, c1] = x
  if (Math.abs(c0) < 1e-9 || Math.abs(c1) < 1e-9 || Math.abs(c0 - c1) < 1e-9) return null
  const t1 = rng.pick([1, 1.5, 2, 2.5, 3, 4])
  const end = t1 + Math.max(1, t1 / 2)
  if (!plausible(m, x, end)) return null
  const v = derivePoly(x)
  const a = derivePoly(v)
  const he = pron(m.the)
  const tGiv = T`$t_1 = ${giv(t1, S)}$`
  const note = T`${m.who} ${m.where}. ${possF(m.the)} Beschleunigung ist $${fnLatex('a', a)}$ ${UNITS_A}. Bei $t = 0$ ist ${he} am Ort $x_0 = ${giv(c0, M)}$ und hat die Geschwindigkeit $v_0 = ${giv(c1, MS)}$. ${ask === 'v' ? T`Welche Geschwindigkeit $v(t_1)$ hat ${he} bei ${tGiv}?` : T`Wo ist ${he} bei ${tGiv}?`}`
  const steps: GuidedStep[] = []
  const iv = integrateStep(rng, focus, {
    id: 'integrieren-v',
    from: a,
    c0: c1,
    toName: 'v',
    question: T`Die Geschwindigkeit ist die Stammfunktion der Beschleunigung, mit der Startgeschwindigkeit als Konstante. Welche Funktion ist $v(t)$?`,
    constName: 'v_0',
    swap: c0,
    card,
  })
  if (!iv) return null
  steps.push(iv.step)
  let result: number
  let show: (y: number) => string
  if (ask === 'v') {
    const vt = polyAt(v, t1)
    result = vt
    show = (y) => T`v(t_1) = ${qtyLatex(y, MS)}`
    const e = valueStep(rng, focus, {
      id: 'einsetzen',
      title: 'Geschwindigkeit einsetzen',
      question: T`Welche Geschwindigkeit $v(t_1)$ hat ${m.the} bei ${tGiv}?`,
      right: vt,
      wrong: carry([{ rule: 'phys-fkt-falsche-funktion', value: polyAt(a, t1) }, ...(vt < 0 ? [{ rule: 'phys-bew-vorzeichen', value: -vt }] : [])], viaPoly(iv.shown, (p) => polyAt(p, t1))),
      show,
      hint: T`Setze $t_1$ in $v(t)$ ein.`,
      detailed: T`$v(t_1) = ${substLatex(v, t1)} = ${qtyLatex(vt, MS)}$.`,
      card,
      unit: MS,
      scale: Math.max(Math.abs(vt), Math.abs(c1), 0.5 * m.scale),
    })
    if (!e) return null
    steps.push(e.step)
  } else {
    const ix = integrateStep(rng, focus, { id: 'integrieren-x', from: v, c0, toName: 'x', question: X_QUESTION, constName: 'x_0', swap: c1, card })
    if (!ix) return null
    steps.push(ix.step)
    const xt = polyAt(x, t1)
    result = xt
    show = (y) => T`x(t_1) = ${qtyLatex(y, M)}`
    const e = valueStep(rng, focus, {
      id: 'einsetzen',
      title: 'Ort einsetzen',
      question: T`Wo ist ${m.the} bei ${tGiv}?`,
      right: xt,
      wrong: carry(
        [{ rule: 'phys-fkt-falsche-funktion', value: polyAt(v, t1) }],
        [...viaPoly(ix.shown, (p) => polyAt(p, t1)), ...viaPoly(iv.shown, (p) => polyAt(integratePoly(p, c0), t1))],
      ),
      show,
      hint: T`Setze $t_1$ in $x(t)$ ein.`,
      detailed: T`$x(t_1) = ${substLatex(x, t1)} = ${qtyLatex(xt, M)}$.`,
      card,
      unit: M,
      scale: Math.max(Math.abs(xt), Math.abs(c0), 1 * m.scale),
    })
    if (!e) return null
    steps.push(e.step)
  }
  if (focus !== undefined && INT_LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  const xt = polyAt(x, t1)
  return {
    task: {
      ref,
      instruction: 'Bewegungsfunktionen',
      note,
      steps,
      cards: [card],
      answerLabel: ask === 'v' ? 'v' : 'x',
      resultLatex: show(result),
      resultMotion: fktFigure(m, x, end, {
        words: `${m.the}: Start bei ${valueText(c0)} m mit ${valueText(c1)} m/s, bei ${valueText(t1)} s am Ort ${valueText(xt)} m mit ${valueText(polyAt(v, t1))} m/s.`,
        caption: T`Von unten nach oben gelesen: Die Fläche unter $a(t)$ ändert die Geschwindigkeit, ausgehend von $v_0$; die Fläche unter $v(t)$ ändert den Ort, ausgehend von $x_0$. Zweimal integrieren braucht zwei Startwerte.`,
        ...(ask === 'v' ? { tangent: t1 } : { marks: [markAt(xt)], meet: { t: t1, x: xt, label: 'bei t₁' } }),
      }),
    },
    form: `integrieren:3:${ask}`,
    substance: m.id,
  }
}

// ---------------------------------------------------------------- Rechenart „messpunkte“

export type MessAsk2 = 'ort' | 'zeit'
export const MESS_ASKS_2: readonly MessAsk2[] = ['ort', 'zeit']

export const MESS_LEVEL_RULES: Readonly<Record<Level, readonly string[]>> = {
  1: ['phys-fkt-ursprungsgerade', 'phys-fkt-steigung-kehrwert', 'phys-fkt-erster-messwert', 'phys-fkt-achsenabschnitt-vorzeichen', 'phys-fkt-startwert-vergessen'],
  2: ['phys-fkt-ursprungsgerade', 'phys-fkt-steigung-kehrwert', 'phys-fkt-differenz-falsch-herum', 'phys-fkt-erster-messwert', 'phys-fkt-achsenabschnitt-vorzeichen', 'phys-fkt-steigung-achsenabschnitt-vertauscht', 'phys-fkt-startwert-vergessen', 'phys-bew-vorzeichen', 'phys-bew-mal-statt-geteilt'],
  3: ['phys-fkt-ursprungsgerade', 'phys-fkt-steigung-kehrwert', 'phys-fkt-erster-messwert', 'phys-fkt-achsenabschnitt-vorzeichen', 'phys-bew-halb-vergessen', 'phys-fkt-startwert-vergessen', 'phys-fkt-startwerte-vertauscht', 'phys-fkt-falsche-funktion'],
  4: [],
  5: [],
}

// Messwerte als Tabelle (eine Zeile Zeiten, eine Zeile Werte)
function tableLatex(times: readonly number[], values: readonly number[], name: string, unit: string): string {
  const cells = (xs: readonly number[]) => xs.map((y) => givenNumber(y, 3)).join(' & ')
  return T`\begin{array}{l|${times.map(() => 'c').join('')}} t \text{ in s} & ${cells(times)} \\ \hline ${name} \text{ in ${unit}} & ${cells(values)} \end{array}`
}

// Steigung und Achsenabschnitt aus Messpunkten (erster und letzter Punkt); qty: „x“ (Ort) oder „v“ (Geschwindigkeit)
function lineSteps(
  rng: Rng,
  focus: string | undefined,
  o: { readonly times: readonly number[]; readonly values: readonly number[]; readonly qty: 'x' | 'v'; readonly slope: number; readonly start: number; readonly card: string; readonly signSlip?: true },
): { steps: GuidedStep[]; slope: Built; start: Built } | null {
  const { times, values, qty, slope, start, card } = o
  const tA = times[0]
  const tB = times[times.length - 1]
  const yA = values[0]
  const yB = values[values.length - 1]
  const isX = qty === 'x'
  const slopeName = isX ? 'v' : 'a'
  const slopeUnit = isX ? MS : MS2
  const startName = isX ? 'x_0' : 'v_0'
  const startUnit = isX ? M : MS
  const yUnit = isX ? M : MS
  const sl = valueStep(rng, focus, {
    id: 'steigung',
    title: 'Steigung',
    question: isX
      ? T`Die Messpunkte liegen auf einer Geraden. Wie groß ist ihre Steigung, die Geschwindigkeit $v$?`
      : T`Die Messpunkte liegen auf einer Geraden. Wie groß ist ihre Steigung, die Beschleunigung $a$?`,
    right: slope,
    wrong: [
      { rule: 'phys-fkt-ursprungsgerade', value: yB / tB },
      { rule: 'phys-fkt-steigung-kehrwert', value: (tB - tA) / (yB - yA) },
      ...(o.signSlip ? [{ rule: 'phys-fkt-differenz-falsch-herum', value: -slope }] : []),
    ],
    show: (y) => T`${slopeName} = ${qtyLatex(y, slopeUnit)}`,
    hint: T`Nimm zwei Messpunkte, die weit auseinanderliegen: Steigung $= \frac{\Delta ${qty}}{\Delta t}$, Unterschied der Werte durch Unterschied der Zeiten.`,
    detailed: T`Mit dem ersten und dem letzten Punkt: $${slopeName} = \frac{${giv(yB, yUnit)} - ${yA < 0 ? T`(${giv(yA, yUnit)})` : giv(yA, yUnit)}}{${giv(tB, S)} - ${giv(tA, S)}} = ${qtyLatex(slope, slopeUnit)}$.`,
    card,
  })
  if (!sl) return null
  const st = valueStep(rng, focus, {
    id: 'achsenabschnitt',
    title: isX ? 'Startort' : 'Startgeschwindigkeit',
    question: isX ? T`Wie groß ist der Achsenabschnitt $x_0$, der Ort bei $t = 0$?` : T`Wie groß war die Geschwindigkeit bei $t = 0$, der Achsenabschnitt $v_0$?`,
    right: start,
    wrong: carry(
      [
        { rule: 'phys-fkt-erster-messwert', value: yA },
        { rule: 'phys-fkt-achsenabschnitt-vorzeichen', value: yA + slope * tA },
      ],
      via(sl.shown, (k) => yA - k * tA),
    ),
    show: (y) => T`${startName} = ${qtyLatex(y, startUnit)}`,
    hint: T`Der erste Messpunkt liegt nicht bei $t = 0$. Gehe von ihm aus um $t_\mathrm{A} = ${giv(tA, S)}$ zurück: ${startName === 'x_0' ? '$x_0 = x_\\mathrm{A} - v\\,t_\\mathrm{A}$' : '$v_0 = v_\\mathrm{A} - a\\,t_\\mathrm{A}$'}.`,
    detailed: T`$${startName} = ${giv(yA, yUnit)} - ${qtyP(slope, slopeUnit)} \cdot ${giv(tA, S)} = ${qtyLatex(start, startUnit)}$.`,
    card,
    scale: Math.max(Math.abs(start), Math.abs(yA)),
  })
  if (!st) return null
  return { steps: [sl.step, st.step], slope: sl, start: st }
}

function messBasic(rng: Rng, ref: TaskRef, focus: string | undefined, m: FktMover): PhysCalc | null {
  const card = FUNKTIONEN_CARDS.messpunkte
  const s = m.scale
  const v = scaled(rng, [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6], s)
  const x0 = scaled(rng, [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30], s)
  const tA = rng.pick([1, 2, 3, 4, 5])
  const dt = rng.pick([1, 2, 3, 4])
  const times = [tA, tA + dt, tA + 2 * dt]
  const t3 = times[2] + dt * rng.pick([1, 2, 3, 4, 5])
  const x: Poly = [x0, v]
  if (!plausible(m, x, t3)) return null
  const values = times.map((t) => polyAt(x, t))
  if (values.some((y) => Math.abs(y * 1000 - Math.round(y * 1000)) > 1e-6)) return null
  const he = pron(m.the)
  const note = T`${m.who} ${m.where}. ${cap(pron(m.the))} bewegt sich dabei gleichförmig. Bei einer Messung notiert man:` + `\n$${tableLatex(times, values, 'x', 'm')}$\n` + T`Wo ist ${he} bei $t_3 = ${giv(t3, S)}$, wenn ${he} so weiter${m.verb}?`
  const line = lineSteps(rng, focus, { times, values, qty: 'x', slope: v, start: x0, card })
  if (!line) return null
  const steps = [...line.steps]
  const x3 = polyAt(x, t3)
  const show = (y: number) => T`x(t_3) = ${qtyLatex(y, M)}`
  const p = valueStep(rng, focus, {
    id: 'vorhersage',
    title: 'Vorhersage',
    question: T`Wo ist ${m.the} bei $t_3 = ${giv(t3, S)}$?`,
    right: x3,
    wrong: carry([{ rule: 'phys-fkt-startwert-vergessen', value: v * t3 }], via(line.start.shown, (y) => y + v * t3)),
    show,
    hint: T`Bewegungsgleichung: $x(t) = v\,t + x_0$. Setze $t_3$ ein.`,
    detailed: T`$x(t_3) = ${qtyLatex(v, MS)} \cdot ${giv(t3, S)} + ${qtyLatex(x0, M)} = ${qtyLatex(x3, M)}$.`,
    card,
    unit: M,
    positive: true,
  })
  if (!p) return null
  steps.push(p.step)
  if (focus !== undefined && MESS_LEVEL_RULES[1].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Bewegungsfunktionen',
      note,
      steps,
      cards: [card],
      answerLabel: 'x',
      resultLatex: show(x3),
      resultMotion: fktFigure(m, x, t3, {
        words: `${m.the}: Messpunkte auf einer Geraden mit Steigung ${valueText(v)} m/s, bei ${valueText(t3)} s am Ort ${valueText(x3)} m.`,
        caption: T`Die Messpunkte (Kreise) liegen auf der Geraden $x(t) = v\,t + x_0$. Ihre Steigung ist die Geschwindigkeit, der Achsenabschnitt der Startort. Verlängert bis $t_3$ gibt sie die Vorhersage.`,
        marks: [markAt(x3)],
        points: times.map((t, i) => ({ panel: 'x' as const, t, value: values[i] })),
        meet: { t: t3, x: x3, label: 'Vorhersage' },
        noA: true,
      }),
    },
    form: 'messpunkte:1:ort',
    substance: m.id,
  }
}

const HALF_TIMES = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8]

function messDeeper(rng: Rng, ref: TaskRef, focus: string | undefined, m: FktMover, ask: MessAsk2): PhysCalc | null {
  const card = FUNKTIONEN_CARDS.messpunkte
  const s = m.scale
  const back = rng.next() < 0.4
  const v = scaled(rng, [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6], s) * (back ? -1 : 1)
  const x0 = scaled(rng, back ? [20, 25, 30, 40, 50, 60] : [2, 4, 5, 6, 8, 10, 12, 15, 20], s)
  const times = rng.shuffle([...HALF_TIMES]).slice(0, 4).sort((p, q) => p - q)
  const tLast = times[3]
  const later = tLast + rng.pick([1, 2, 3, 4, 6])
  const x: Poly = [x0, v]
  if (!plausible(m, x, later)) return null
  const values = times.map((t) => polyAt(x, t))
  if (values.some((y) => Math.abs(y * 1000 - Math.round(y * 1000)) > 1e-6)) return null
  if (polyAt(x, later) < 0) return null
  const he = pron(m.the)
  const xs = polyAt(x, later)
  const head = T`${m.who} ${m.where}. ${cap(pron(m.the))} bewegt sich dabei gleichförmig. Bei einer Messung notiert man:` + `\n$${tableLatex(times, values, 'x', 'm')}$\n`
  const note = head + (ask === 'ort' ? T`Wo ist ${he} bei $t_3 = ${giv(later, S)}$?` : T`Wann ist ${he} am Ort $x^* = ${giv(xs, M)}$?`)
  const line = lineSteps(rng, focus, { times, values, qty: 'x', slope: v, start: x0, card, signSlip: true })
  if (!line) return null
  const steps = [...line.steps]
  const eq = polyStep(rng, focus, {
    id: 'gleichung',
    title: 'Bewegungsgleichung',
    question: 'Welche Bewegungsgleichung beschreibt die Messung?',
    name: 'x',
    right: x,
    wrong: [
      { rule: 'phys-fkt-steigung-achsenabschnitt-vertauscht', poly: [v, x0] },
      { rule: 'phys-fkt-startwert-vergessen', poly: [0, v] },
      ...(back ? [{ rule: 'phys-bew-vorzeichen', poly: [x0, -v] }] : []),
    ],
    hint: T`Gerade: $x(t) = v\,t + x_0$, mit der Steigung vor $t$ und dem Achsenabschnitt allein.`,
    detailed: T`Mit $v = ${qtyLatex(v, MS)}$ und $x_0 = ${qtyLatex(x0, M)}$: $${fnLatex('x', x)}$ ${UNITS_X}.${back ? ' Die Steigung ist negativ: Der Ort nimmt ab, die Bewegung geht gegen die Achse.' : ''}`,
    card,
  })
  if (!eq) return null
  steps.push(eq.step)
  let result: number
  let show: (y: number) => string
  let label: string
  if (ask === 'ort') {
    result = xs
    show = (y) => T`x(t_3) = ${qtyLatex(y, M)}`
    label = 'x'
    const p = valueStep(rng, focus, {
      id: 'vorhersage',
      title: 'Vorhersage',
      question: T`Wo ist ${m.the} bei $t_3 = ${giv(later, S)}$?`,
      right: xs,
      wrong: carry([{ rule: 'phys-fkt-startwert-vergessen', value: v * later }], viaPoly(eq.shown, (q) => polyAt(q, later))),
      show,
      hint: T`Setze $t_3$ in die Bewegungsgleichung ein.`,
      detailed: T`$x(t_3) = ${substLatex(x, later)} = ${qtyLatex(xs, M)}$.`,
      card,
      unit: M,
      scale: Math.max(Math.abs(xs), Math.abs(x0)),
    })
    if (!p) return null
    steps.push(p.step)
  } else {
    result = later
    show = (y) => T`t^* = ${qtyLatex(y, S)}`
    label = T`t^*`
    // Zeit aus einer (falschen) Geraden q: q(t) = x*
    const timeOf = (q: Poly) => (Math.abs(q[1] ?? 0) < 1e-12 ? NaN : (xs - (q[0] ?? 0)) / q[1])
    const p = valueStep(rng, focus, {
      id: 'zeit',
      title: 'Zeit vorhersagen',
      question: T`Wann ist ${m.the} am Ort $x^* = ${giv(xs, M)}$?`,
      right: later,
      wrong: carry(
        [
          { rule: 'phys-fkt-startwert-vergessen', value: xs / v },
          { rule: 'phys-bew-mal-statt-geteilt', value: (xs - x0) * v },
        ],
        viaPoly(eq.shown, timeOf),
      ),
      show,
      hint: T`Setze die Bewegungsgleichung gleich $x^*$ und löse nach $t$ auf: $t^* = \frac{x^* - x_0}{v}$.`,
      detailed: T`$t^* = \frac{x^* - x_0}{v} = \frac{${giv(xs, M)} - ${qtyP(x0, M)}}{${qtyLatex(v, MS)}} = ${qtyLatex(later, S)}$.`,
      card,
      unit: S,
      positive: true,
    })
    if (!p) return null
    steps.push(p.step)
  }
  if (focus !== undefined && MESS_LEVEL_RULES[2].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Bewegungsfunktionen',
      note,
      steps,
      cards: [card],
      answerLabel: label,
      resultLatex: show(result),
      resultMotion: fktFigure(m, x, later, {
        words: `${m.the}: Messpunkte auf einer Geraden mit Steigung ${valueText(v)} m/s, bei ${valueText(later)} s am Ort ${valueText(xs)} m.`,
        caption: T`Die Messpunkte (Kreise) liegen auf der Geraden $x(t) = v\,t + x_0$.${back ? ' Sie fällt: Die Geschwindigkeit ist negativ, die Bewegung geht gegen die Achse.' : ''} Verlängert gibt sie Ort und Zeit außerhalb der Messung.`,
        marks: [markAt(xs)],
        points: times.map((t, i) => ({ panel: 'x' as const, t, value: values[i] })),
        meet: { t: later, x: xs, label: ask === 'ort' ? 'Vorhersage' : 'gesucht' },
        noA: true,
      }),
    },
    form: `messpunkte:2:${ask}${back ? ':zurueck' : ''}`,
    substance: m.id,
  }
}

function messExam(rng: Rng, ref: TaskRef, focus: string | undefined, m: FktMover): PhysCalc | null {
  const card = FUNKTIONEN_CARDS.messpunkte
  const s = m.scale
  const a = scaled(rng, [0.5, 1, 1.5, 2, 2.5, 3], s)
  const v0 = scaled(rng, [1, 2, 3, 4, 5, 6, 8], s)
  const x0 = scaled(rng, [2, 3, 5, 8, 10, 12, 15, 20], s)
  const tA = rng.pick([1, 2, 3])
  const dt = rng.pick([1, 2])
  const times = [tA, tA + dt, tA + 2 * dt, tA + 3 * dt].slice(0, rng.pick([3, 4]))
  const t3 = times[times.length - 1] + rng.pick([1, 2, 3, 4])
  const x: Poly = [x0, v0, a / 2]
  if (Math.abs(v0 - x0) < 1e-9 || !plausible(m, x, t3)) return null
  const v = derivePoly(x)
  const values = times.map((t) => polyAt(v, t))
  if (values.some((y) => Math.abs(y * 1000 - Math.round(y * 1000)) > 1e-6)) return null
  const he = pron(m.the)
  const note =
    T`${m.who} ${m.where}; ${possLow(m.the)} Beschleunigung bleibt dabei gleich. Ein Messgerät zeigt ${possLow(m.the)} Geschwindigkeit:` +
    `\n$${tableLatex(times, values, 'v', 'm/s')}$\n` +
    T`Bei $t = 0$ war ${he} am Ort $x_0 = ${giv(x0, M)}$. Wo ist ${he} bei $t_3 = ${giv(t3, S)}$?`
  const line = lineSteps(rng, focus, { times, values, qty: 'v', slope: a, start: v0, card })
  if (!line) return null
  const steps = [...line.steps]
  const of = polyStep(rng, focus, {
    id: 'ortsfunktion',
    title: 'Ortsfunktion',
    question: T`Welche Ortsfunktion gehört dazu, mit dem Startort $x_0$?`,
    name: 'x',
    right: x,
    wrong: [
      { rule: 'phys-bew-halb-vergessen', poly: [x0, v0, a] },
      { rule: 'phys-fkt-startwert-vergessen', poly: [0, v0, a / 2] },
      { rule: 'phys-fkt-startwerte-vertauscht', poly: [v0, x0, a / 2] },
    ],
    hint: T`Bei gleichbleibender Beschleunigung: $x(t) = \frac{1}{2}\,a\,t^2 + v_0\,t + x_0$, die Stammfunktion von $v(t) = a\,t + v_0$.`,
    detailed: T`Mit $a = ${qtyLatex(a, MS2)}$, $v_0 = ${qtyLatex(v0, MS)}$ und $x_0 = ${giv(x0, M)}$: $${fnLatex('x', x)}$ ${UNITS_X}.`,
    card,
  })
  if (!of) return null
  steps.push(of.step)
  const x3 = polyAt(x, t3)
  const show = (y: number) => T`x(t_3) = ${qtyLatex(y, M)}`
  const p = valueStep(rng, focus, {
    id: 'vorhersage',
    title: 'Ort einsetzen',
    question: T`Wo ist ${m.the} bei $t_3 = ${giv(t3, S)}$?`,
    right: x3,
    wrong: carry([{ rule: 'phys-fkt-falsche-funktion', value: polyAt(v, t3) }], viaPoly(of.shown, (q) => polyAt(q, t3))),
    show,
    hint: T`Setze $t_3$ in $x(t)$ ein.`,
    detailed: T`$x(t_3) = ${substLatex(x, t3)} = ${qtyLatex(x3, M)}$.`,
    card,
    unit: M,
    positive: true,
  })
  if (!p) return null
  steps.push(p.step)
  if (focus !== undefined && MESS_LEVEL_RULES[3].includes(focus) && !has(steps, focus)) return null
  return {
    task: {
      ref,
      instruction: 'Bewegungsfunktionen',
      note,
      steps,
      cards: [card],
      answerLabel: 'x',
      resultLatex: show(x3),
      resultMotion: fktFigure(m, x, t3, {
        words: `${m.the}: Messpunkte der Geschwindigkeit auf einer Geraden mit Steigung ${valueText(a)} m/s², bei ${valueText(t3)} s am Ort ${valueText(x3)} m.`,
        caption: T`Die Messpunkte (Kreise) liegen im $v$-$t$-Diagramm auf einer Geraden: Steigung $a$, Achsenabschnitt $v_0$. Integriert mit dem Startort $x_0$ gibt das die Parabel im $x$-$t$-Diagramm.`,
        marks: [markAt(x3)],
        points: times.map((t, i) => ({ panel: 'v' as const, t, value: values[i] })),
        meet: { t: t3, x: x3, label: 'gesucht' },
      }),
    },
    form: 'messpunkte:3:ort',
    substance: m.id,
  }
}

// ---------------------------------------------------------------- Rechenarten

// Versuche: ohne Fokus eine feste Situation, dann neue Zahlen (öfter als sonst: der Weg mit Umkehr findet bei kleinen Robotern
// seltener glaubhafte Zahlen); mit Fokus auch andere Situationen und Fragen
const many = (build: () => PhysCalc | null) => retry(build) ?? retry(build) ?? retry(build) ?? retry(build)
function attempt(focus: string | undefined, sub: string | undefined, build: (sub: string | undefined) => PhysCalc | null, fix: () => string): PhysCalc | null {
  if (sub) return many(() => build(sub))
  if (!focus) {
    const fixed = fix()
    return many(() => build(fixed))
  }
  for (let i = 0; i < 400; i++) {
    const calc = build(undefined)
    if (calc) return calc
  }
  return null
}

const pickOf = <X extends { readonly id: string }>(rng: Rng, list: readonly X[], id: string | undefined) => list.find((x) => x.id === id) ?? rng.pick(list)
const oneOf = <X extends string>(rng: Rng, list: readonly X[], value: string | undefined): X => ((list as readonly string[]).includes(value ?? '') ? (value as X) : rng.pick(list))
const TURNERS = MOVERS.filter((m) => m.turns)

// Untertyp „Frage:Situation“ (Grundlagen und Vertiefung, Klausurniveau ebenso)
function ortsfunktionTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const own = focus !== undefined && ORT_LEVEL_RULES[level].includes(focus) ? focus : undefined
  const asks: readonly string[] = level === 1 ? ORT_ASKS_1 : level === 2 ? ORT_ASKS_2 : ORT_ASKS_3
  const moversOf = (ask: string) => (level === 3 && ask !== 'schnellste' ? TURNERS : MOVERS)
  const build = (x: string | undefined) => {
    const [askSub, moverSub] = (x ?? '').split(':')
    const ask = oneOf(rng, asks, askSub)
    const m = pickOf(rng, moversOf(ask), moverSub)
    if (level === 1) return ortBasic(rng, ref, focus, m, ask as OrtAsk1)
    if (level === 2) return ortDeeper(rng, ref, focus, m, ask as OrtAsk2)
    return ortExam(rng, ref, focus, m, ask as OrtAsk3)
  }
  return attempt(own, sub, build, () => {
    const ask = rng.pick(asks)
    return `${ask}:${rng.pick(moversOf(ask)).id}`
  })
}

function integrierenTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const own = focus !== undefined && INT_LEVEL_RULES[level].includes(focus) ? focus : undefined
  const asks: readonly string[] = level === 1 ? INT_ASKS_1 : level === 2 ? INT_ASKS_2 : INT_ASKS_3
  const build = (x: string | undefined) => {
    const [askSub, moverSub] = (x ?? '').split(':')
    const ask = oneOf(rng, asks, askSub)
    const m = pickOf(rng, MOVERS, moverSub)
    if (level === 1) return intBasic(rng, ref, focus, m, ask as IntAsk1)
    if (level === 2) return intDeeper(rng, ref, focus, m, ask as IntAsk2)
    return intExam(rng, ref, focus, m, ask as IntAsk3)
  }
  return attempt(own, sub, build, () => `${rng.pick(asks)}:${rng.pick(MOVERS).id}`)
}

function messpunkteTask(level: Level, rng: Rng, ref: TaskRef, focus?: string, sub?: string): PhysCalc | null {
  const own = focus !== undefined && MESS_LEVEL_RULES[level].includes(focus) ? focus : undefined
  const asks: readonly string[] = level === 2 ? MESS_ASKS_2 : ['ort']
  const build = (x: string | undefined) => {
    const [askSub, moverSub] = (x ?? '').split(':')
    const ask = oneOf(rng, asks, askSub)
    const m = pickOf(rng, MOVERS, moverSub)
    if (level === 1) return messBasic(rng, ref, focus, m)
    if (level === 2) return messDeeper(rng, ref, focus, m, ask as MessAsk2)
    return messExam(rng, ref, focus, m)
  }
  return attempt(own, sub, build, () => `${rng.pick(asks)}:${rng.pick(MOVERS).id}`)
}

const allRules = (table: Readonly<Record<Level, readonly string[]>>) => [...new Set([...table[1], ...table[2], ...table[3]])]

export const FUNKTIONEN_GENERATORS: readonly PhysGenerator[] = [
  {
    kind: 'ortsfunktion',
    part: PART,
    weights: { 1: 0.45, 2: 0.45, 3: 0.45 },
    errors: allRules(ORT_LEVEL_RULES),
    free: true,
    generate: (level, rng, ref, focus) => ortsfunktionTask(level, rng, ref, focus),
    example: (level, rng, sub) => ortsfunktionTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'integrieren',
    part: PART,
    weights: { 1: 0.3, 2: 0.3, 3: 0.3 },
    errors: allRules(INT_LEVEL_RULES),
    free: true,
    generate: (level, rng, ref, focus) => integrierenTask(level, rng, ref, focus),
    example: (level, rng, sub) => integrierenTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
  {
    kind: 'messpunkte',
    part: PART,
    weights: { 1: 0.25, 2: 0.25, 3: 0.25 },
    errors: allRules(MESS_LEVEL_RULES),
    free: true,
    generate: (level, rng, ref, focus) => messpunkteTask(level, rng, ref, focus),
    example: (level, rng, sub) => messpunkteTask(level, rng, { level, seed: 0 }, undefined, sub),
  },
]
