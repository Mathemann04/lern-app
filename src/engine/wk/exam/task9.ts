import { fromStep } from '../../exam/fromStep.ts'
import type { ExamItem, ExamItemBuild, ExamOption, ExamPart, ExamTask } from '../../exam/types.ts'
import type { Explanation } from '../../explain/texts.ts'
import type { Choice, GuidedStep } from '../../guided/types.ts'
import { formatLatex } from '../../quantity/numberDe.ts'
import { type Rng, createRng } from '../../random/rng.ts'
import { rat } from '../../rational.ts'
import { leverShare, wkFigureById } from '../figures.ts'
import { type Diagram, type DiagramType, type Field, type PhaseSystem, coolingEvents, diagramOf, fieldOrder, labelSpots, stateAt } from '../phaseDiagram.ts'
import { type LeverCase, caseAt, primaryShareStep, primaryStep, shareStep, structureCases } from '../generators/hebel.ts'
import { READING_SYSTEMS, coolingAlloys, coolingStep, featureStep, fieldStep, intervalSteps, shareText, tieSpots, tieStep, tieWrongs, typeStep } from '../generators/zustand.ts'

// Klausuraufgabe 9 „Zustandsdiagramm“ (M5 Schritt 3c, docs/PLAN-M5.md, „Klausurmodus“; Schemata 3, 4, 7, 11 und 12 in
// docs/WERKSTOFFKUNDE.md, Kapitel 5): ein unbeschriftetes Diagramm eines erfundenen Systems A–B mit nummerierten Feldern auf dem
// Blatt, wie auf dem Aufgabenblatt der Vorlesung, 12 Punkte. Alles rechnet und liest die Engine (phaseDiagram.ts), die Fragen
// kommen aus den Schritten der Themen „Zustandsdiagramme lesen“ und „Hebelgesetz und Gefüge“.
// a) Typ und Merkmal (2), b) Phasen in zwei nummerierten Feldern (2), c) Abkühlkurve der Legierung c₀ (2), d) im markierten Punkt
// (eigene Legierung c₁ bei T): Feld, beide Enden der Konode und ein Anteil mit dem Hebelgesetz, mit den eigenen Enden weitergerechnet (4),
// e) für c₀ Primärkristalle und ihr Anteil (nur, wenn c₀ das Eutektikum trifft) oder Ende der Erstarrung und Erstarrungsintervall (2).
// Abwechslung (nach der unabhängigen Prüfung): Das Feld in d) wird zuerst gewählt, gleich wahrscheinlich unter allen Zweiphasenfeldern,
// c₀ nach der Art seiner Abkühlkurve; so hängen Kurve, Feld und Teil e) nicht am Typ.
// Fragen nennen nie das Ergebnis einer früheren Frage und verraten den Typ nicht (keine Namen von Phasen oder Linien in Fragen
// und Aufträgen); erst die Antworten tun das, und die zeigt jede Frage erst nach „Auf Papier gelöst“.

const T = String.raw
const num = (x: number) => (Number.isInteger(x) ? String(x) : String(x).replace('.', '{,}'))
const pct = (x: number) => T`${num(x)}\,\%`
const deg = (t: number) => T`${num(t)}\,^\circ\mathrm{C}`

export const TASK9_POINTS = 12

// Typen mit Gewicht: das Aufgabenblatt zeigt ein eutektisches System mit Randlöslichkeit, die übrigen kommen seltener. Ohne den
// unmischbaren Typ (dort gibt es weder Konode noch Hebel) und ohne die Linse: Ihr Zweiphasenfeld ist so schmal, dass sich über
// die Achsen kaum ein Punkt sicher ablesen lässt (tieSpots ohne eingezeichneten Punkt: eine Legierung in zwei von drei Systemen).
// Als falsche Antwort beim Typ bleiben beide.
const TYPE_WEIGHTS: readonly (readonly [DiagramType, number])[] = [
  ['eutecticSolubility', 40],
  ['eutectic', 30],
  ['peritectic', 30],
]

function pickType(rng: Rng): DiagramType {
  let x = rng.next() * TYPE_WEIGHTS.reduce((sum, [, w]) => sum + w, 0)
  for (const [type, w] of TYPE_WEIGHTS) {
    x -= w
    if (x < 0) return type
  }
  return TYPE_WEIGHTS[0][0]
}

// Antworten eines Schritts mit der Zusatzzeile im Text (Felder: „$S + \alpha$: Schmelze und α-Mischkristalle“)
const withCaptions = (step: GuidedStep): GuidedStep => ({
  ...step,
  choices: step.choices.map((c) => (c.caption ? { ...c, content: `${c.content}: ${c.caption}` } : c)),
})

// Frage aus einem Schritt: in der Klausur selbst geschrieben, Antworten erst nach „Auf Papier gelöst“
const paperItem = (step: GuidedStep, id: string, title: string, points: number, question = step.question): ExamItem => ({
  ...fromStep(withCaptions(step), id, title, points, false, question),
  paperFirst: true,
})

const isMelt = (f: Field) => f.phases.every((p) => p.id === 'S')
const hasMelt = (f: Field) => f.phases.some((p) => p.id === 'S')

// ---------------------------------------------------------------- b) Felder

// Zwei nummerierte Felder mit Kristallen: eins mit Schmelze, eins ganz fest (ohne das Feld aus d), wenn es anders geht); null,
// wenn eine Frage weniger als drei Antworten hätte
function fieldItems(rng: Rng, d: Diagram, avoid: string): { items: ExamItem[]; numbers: number[]; ids: string[] } | null {
  const order = fieldOrder(d)
  const spots = labelSpots(d)
  const candidates = order.filter((id) => !isMelt(d.fields.find((f) => f.id === id)!))
  const preferred = candidates.filter((id) => id !== avoid)
  const pool = preferred.length >= 2 ? preferred : candidates
  const byKind = [pool.filter((id) => hasMelt(d.fields.find((f) => f.id === id)!)), pool.filter((id) => !hasMelt(d.fields.find((f) => f.id === id)!))]
  const picked = byKind.every((k) => k.length > 0) ? byKind.map((k) => rng.pick(k)) : rng.shuffle(pool).slice(0, 2)
  if (picked.length < 2) return null
  // in der Reihenfolge der Nummern
  const ids = [...picked].sort((x, y) => order.indexOf(x) - order.indexOf(y))
  const numbers = ids.map((id) => order.indexOf(id) + 1)
  const items = ids.map((id, i) => {
    const spot = spots[id]
    if (stateAt(d, spot.c, spot.t)?.field.id !== id) return null
    const step = fieldStep(rng, d, spot.c, spot.t, 'drawn', undefined)
    return step.choices.length < 3 ? null : paperItem(step, `b-feld-${numbers[i]}`, `Feld ${numbers[i]}`, 1, `Welche Phasen liegen im Feld ${numbers[i]} vor?`)
  })
  return items.every((x): x is ExamItem => x !== null) ? { items, numbers, ids } : null
}

// ---------------------------------------------------------------- d) Konode und Hebel

// Teil d) betrachtet eine eigene Legierung c₁ (Punkt im Bild); die Schritte der Themen nennen ihre Legierung c₀
const asC1 = (e: Explanation): Explanation => ({ detailed: e.detailed.replaceAll('c_0', 'c_1'), short: e.short.replaceAll('c_0', 'c_1') })

// Ende der Konode (which: 0 links, 1 rechts) als Frage; jede Antwort trägt ihre Zusammensetzung als Wert für den Anteil danach
function endItem(rng: Rng, d: Diagram, lc: LeverCase, which: 0 | 1): ExamItem | null {
  const step = tieStep(rng, d, lc.c0, lc.t, which, undefined)
  if (!step || step.choices.length < 3) return null
  const [own, other] = which === 0 ? [lc.left.c, lc.right.c] : [lc.right.c, lc.left.c]
  const values = new Map([own, ...tieWrongs(lc.c0, own, other).map((w) => w.value)].map((v) => [shareText(v), v]))
  const options: ExamOption[] = step.choices.map((c) => ({ ...optionOf(c), value: values.get(c.content) }))
  const right = step.choices.find((c) => c.correct)!.content
  const side = which === 0 ? 'linken' : 'rechten'
  return {
    id: which === 0 ? 'd-links' : 'd-rechts',
    title: `Konode ${which === 0 ? 'links' : 'rechts'}`,
    question: `Wie viel B enthält die Phase am ${side} Ende der Konode?`,
    points: 1,
    dependsOn: [],
    paperFirst: true,
    cards: step.cards,
    build: () => ({ options, expected: right, correct: right, explanation: asC1(step.explanation) }),
  }
}

const optionOf = (c: Choice): ExamOption => ({
  id: c.content,
  content: c.content,
  ...(c.errorRuleId ? { errorRuleId: c.errorRuleId } : {}),
  ...(!c.correct && c.whyWrong ? { why: c.whyWrong } : {}),
})

// Anteil über Kreuz als Antwort, genau wie in shareStep geschrieben (z. B. „$54{,}5\,\%$“)
function shareContent(c: LeverCase, which: 0 | 1): string {
  const [a, b] = [c.c0 - c.left.c, c.right.c - c.c0]
  return T`$${formatLatex(leverShare(rat(which === 0 ? b : a), rat(a + b)).value)}\,\%$`
}

// so viele Antworten mindestens, wenn mit eigenen Enden gerechnet wird
const SHARE_OPTIONS = 4

// Anteil der Phase an einem Ende mit den eigenen Enden der Konode (Folgefehler): Liegen sie nicht beiderseits von c₁, rechnet die
// Frage mit den richtigen weiter. Mit eigenen Enden stehen das eigene Ergebnis, seine typischen Fehler und das ganz richtige zur
// Wahl, bei zu wenigen Fehlern aufgefüllt mit denen der richtigen Rechnung.
function shareItem(seed: number, lc: LeverCase, which: 0 | 1): ExamItem | null {
  const stepWith = (c: LeverCase) => shareStep(createRng(`wk9:${seed}:${c.left.c}:${c.right.c}`), c, which, '')
  const truthStep = stepWith(lc)
  if (truthStep.choices.length < 3) return null
  const correct = shareContent(lc, which)
  const side = which === 0 ? 'linken' : 'rechten'
  return {
    id: 'd-anteil',
    title: 'Anteil',
    question: `Wie groß ist der Anteil der Phase am ${side} Ende der Konode?`,
    points: 1,
    dependsOn: ['d-links', 'd-rechts'],
    paperFirst: true,
    cards: truthStep.cards,
    build: (chosen): ExamItemBuild => {
      const [left, right] = [chosen('d-links').value, chosen('d-rechts').value]
      const own = typeof left === 'number' && typeof right === 'number' && left < lc.c0 && right > lc.c0 ? { ...lc, left: { ...lc.left, c: left }, right: { ...lc.right, c: right } } : lc
      if (own === lc) return { options: truthStep.choices.map(optionOf), expected: correct, correct, explanation: asC1(truthStep.explanation) }
      const ownStep = stepWith(own)
      const expected = shareContent(own, which)
      const options: ExamOption[] = []
      const add = (o: ExamOption) => {
        if (!options.some((x) => x.id === o.id)) options.push(o.id === expected || o.id === correct ? { id: o.id, content: o.content } : o)
      }
      add({ id: expected, content: expected })
      for (const c of ownStep.choices) add(optionOf(c))
      add({ id: correct, content: correct })
      for (const c of truthStep.choices) if (options.length < SHARE_OPTIONS) add(optionOf(c))
      return { options: createRng(`wk9:${seed}:${left}:${right}:wahl`).shuffle(options), expected, correct, explanation: asC1(ownStep.explanation) }
    },
  }
}

// ---------------------------------------------------------------- Aufgabe

type Plan = { readonly s: PhaseSystem; readonly c0: number; readonly seq: string; readonly lc: LeverCase }

const leverCache = new Map<string, readonly LeverCase[]>()

// Punkte für d): im Bild eingezeichnet in einem Zweiphasenfeld (tieSpots mit Punkt), beide Enden mit genug falschen Antworten, Arme
// lang genug (caseAt), nicht auf der Nummer eines Felds
function leverSpots(s: PhaseSystem): readonly LeverCase[] {
  const known = leverCache.get(s.id)
  if (known) return known
  const numbers = Object.values(labelSpots(diagramOf(s)))
  const range = s.tMax - s.tMin
  const out = tieSpots(s, true)
    .map((p) => caseAt(s, p.c, p.t))
    .filter((lc): lc is LeverCase => lc !== null && numbers.every((q) => Math.abs(q.c - lc.c0) >= 8 || Math.abs(q.t - lc.t) >= 0.07 * range))
  leverCache.set(s.id, out)
  return out
}

const alloyCache = new Map<string, readonly { readonly c: number; readonly seq: string }[]>()

// Legierungen für c) und e): lesbare Abkühlkurve und mindestens eine Art von e) (Gefüge oder Erstarrungsintervall), mit der Folge
// ihrer Knicke und Haltepunkte. Ob das Intervall geht, hängt nicht vom Zufall ab (er mischt nur die Antworten).
function alloysOf(s: PhaseSystem): readonly { readonly c: number; readonly seq: string }[] {
  const known = alloyCache.get(s.id)
  if (known) return known
  const d = diagramOf(s)
  const structure = new Set(structureCases(s).map((sc) => sc.c0))
  const out = coolingAlloys(s)
    .filter((c) => structure.has(c) || intervalSteps(createRng('wk9:probe'), d, c, undefined) !== null)
    .map((c) => ({ c, seq: coolingEvents(d, c).map((e) => e.kind).join('-') }))
  alloyCache.set(s.id, out)
  return out
}

// System, Punkt für d) (erst das Feld, dann der Punkt darin) und c₀ (erst die Art der Abkühlkurve, dann die Legierung)
function planOf(rng: Rng): Plan | null {
  const type = pickType(rng)
  const s = rng.pick(READING_SYSTEMS.filter((x) => x.type === type))
  const levers = leverSpots(s)
  const alloys = alloysOf(s)
  if (levers.length === 0 || alloys.length === 0) return null
  const field = rng.pick([...new Set(levers.map((lc) => lc.field.id))])
  const lc = rng.pick(levers.filter((x) => x.field.id === field))
  const seq = rng.pick([...new Set(alloys.map((a) => a.seq))])
  const c0 = rng.pick(alloys.filter((a) => a.seq === seq)).c
  return { s, c0, seq, lc }
}

function attempt(seed: number, rng: Rng): ExamTask | null {
  const plan = planOf(rng)
  if (!plan) return null
  const { s, c0, seq, lc } = plan
  const d = diagramOf(s)
  const [c1, t] = [lc.c0, lc.t]

  // a) Typ und Merkmal
  const partA: ExamPart = {
    id: 'a',
    prompt: 'Bestimme den Typ des Zustandsdiagramms und nenne das Merkmal im Bild, an dem du ihn erkennst.',
    points: 2,
    items: [paperItem(typeStep(rng, s, undefined), 'a-typ', 'Typ', 1), paperItem(featureStep(rng, s), 'a-merkmal', 'Merkmal', 1)],
  }

  // b) Felder
  const fields = fieldItems(rng, d, lc.field.id)
  if (!fields) return null
  const partB: ExamPart = {
    id: 'b',
    prompt: `Welche Phasen liegen in den Feldern ${fields.numbers[0]} und ${fields.numbers[1]} vor?`,
    points: 2,
    items: fields.items,
  }

  // c) Abkühlkurve
  const cooling = coolingStep(rng, d, c0, undefined)
  if (!cooling) return null
  const partC: ExamPart = {
    id: 'c',
    prompt: T`Skizziere die Abkühlkurve der Legierung mit $c_0 = ${pct(c0)}$ B beim langsamen Abkühlen aus der Schmelze: Wo knickt sie, wo bleibt die Temperatur stehen?`,
    points: 2,
    items: [paperItem(cooling, 'c-abkuehlkurve', 'Abkühlkurve', 2)],
  }

  // d) Feld, Konode und Hebel
  const which: 0 | 1 = rng.chance(0.5) ? 0 : 1
  const fieldStepAt = fieldStep(rng, d, c1, t, 'drawn', undefined)
  const fieldAt = { ...fieldStepAt, explanation: asC1(fieldStepAt.explanation) }
  const ends = [endItem(rng, d, lc, 0), endItem(rng, d, lc, 1)]
  const share = shareItem(seed, lc, which)
  if (fieldAt.choices.length < 3 || ends.some((x) => x === null) || !share) return null
  const partD: ExamPart = {
    id: 'd',
    prompt: T`Der Punkt im Diagramm markiert eine Legierung mit $c_1 = ${pct(c1)}$ B bei $T = ${deg(t)}$. Bestimme die Phasen dort, lies die Enden der Konode auf ganze Prozent ab und berechne mit dem Hebelgesetz einen Anteil.`,
    points: 4,
    items: [paperItem(fieldAt, 'd-feld', 'Phasen', 1, 'Welche Phasen liegen im markierten Punkt vor?'), ...(ends as ExamItem[]), share],
  }

  // e) Gefüge (nur, wenn c₀ das Eutektikum trifft; dann meist) oder Erstarrungsintervall
  const sc = structureCases(s).find((x) => x.c0 === c0)
  const interval = intervalSteps(rng, d, c0, undefined)
  const gefuege = sc !== undefined && (interval === null || rng.chance(0.65))
  let partE: ExamPart
  if (gefuege) {
    partE = {
      id: 'e',
      prompt: 'Beschreibe das Gefüge, sobald die Legierung ganz erstarrt ist: Welche Kristalle wachsen zuerst, und wie groß ist ihr Anteil? Lies die nötigen Werte auf ganze Prozent ab.',
      points: 2,
      items: [
        paperItem(primaryStep(rng, sc), 'e-primaer', 'Primärkristalle', 1),
        paperItem(primaryShareStep(rng, sc, ''), 'e-anteil', 'Anteil der Primärkristalle', 1, 'Wie groß ist der Anteil der Primärkristalle im Gefüge, sobald die Legierung ganz erstarrt ist?'),
      ],
    }
  } else {
    const steps = interval
    if (!steps) return null
    partE = {
      id: 'e',
      prompt: 'Bestimme, an welcher Linie die Erstarrung der Legierung endet, und ihr Erstarrungsintervall.',
      points: 2,
      items: [paperItem(steps[0], 'e-ende', 'Ende der Erstarrung', 1), paperItem(steps[1], 'e-intervall', 'Erstarrungsintervall', 1)],
    }
  }

  const point = `wk-zd:${s.id},p${c1}@${t},konode`
  const cooling2 = [`wk-ak:${s.id},c${c0},gefuege`, `wk-ak:${s.id},c${c0}`].find((id) => wkFigureById(id))
  return {
    title: 'Zustandsdiagramm',
    intro: 'Gegeben ist das Zustandsdiagramm eines erfundenen Zweistoffsystems A–B. Felder und Linien haben keine Namen, die Felder tragen Nummern.',
    givenLatex: '',
    note: T`Die Teile c) und e) betrachten die Legierung mit $c_0 = ${pct(c0)}$ B, Teil d) die Legierung im markierten Punkt (in Gewichtsprozent). Lies Zusammensetzungen auf ganze Prozent ab.`,
    figure: `wk-zd:${s.id},leer,nummern,p${c1}@${t}`,
    resultFigures: [point, ...(cooling2 ? [cooling2] : [])],
    parts: [partA, partB, partC, partD, partE],
    form: `zd9|${s.id}|${c0}|${seq}|${fields.ids.join('+')}|${lc.field.id}|${which}|${gefuege ? 'gefuege' : 'intervall'}`,
  }
}

const cache = new Map<number, ExamTask>()

// Klausuraufgabe 9 zur Nummer seed (gleiche Nummer, gleiche Aufgabe)
export function buildTask9(seed: number): ExamTask {
  const known = cache.get(seed)
  if (known) return known
  const rng = createRng(`wk-klausur-9:${seed}`)
  for (let i = 0; i < 50; i++) {
    const task = attempt(seed, rng)
    if (task) {
      if (cache.size > 100) cache.clear()
      cache.set(seed, task)
      return task
    }
  }
  throw new Error(`Klausuraufgabe 9: keine Aufgabe zur Nummer ${seed}`)
}
