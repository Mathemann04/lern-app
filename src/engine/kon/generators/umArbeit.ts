import type { GuidedStep, MatchRow } from '../../guided/types.ts'
import type { Rng } from '../../random/rng.ts'
import { type Rational, rat } from '../../rational.ts'
import { flowId, upsetId } from '../umFigures.ts'
import { type FormMetal, idealWork, meanFlow, neededWork, strain, volume } from '../forming.ts'
import { phiNumber } from '../format.ts'
import { complete, showsFocus } from './kostenShared.ts'
import { type KonGenerator, type KonWrong, ex, konChoices, rowTrap } from './shared.ts'
import { ARBEIT, ETAS, FLIESS, GRAD, PART_GRAD, T, UPSET_JOBS, VOLUMEN, drawMetal, drawUpset, flowPair, idealStep, meanStep, n, neededStep, num, phiStep, upsetText, volumeStep, volumeTex } from './umShared.ts'

// Fließspannung und Umformarbeit (M15 Schritt 8, Vorlesung FV-Um 14):
// - um-fliesskurve: Fließkurve lesen, Mittelwert, warum sie steigt (auch frei)
// - um-arbeit: ideelle und nötige Arbeit; Klausurniveau: alles aus den Maßen (auch frei)
// - um-einfluss: Was ändert sich an der nötigen Arbeit, ohne Zahlen
// Fließspannungen und Wirkungsgrade sind Beispielwerte, das steht in jeder Aufgabe.

const EXAMPLES = 'Die Werte sind Beispielwerte.'

type WhySpec = { readonly id: string; readonly question: string; readonly correct: string; readonly wrong: readonly KonWrong[]; readonly hint: string; readonly explanation: GuidedStep['explanation'] }
// Fragen zur Fließkurve
export const FLOW_WHYS: readonly WhySpec[] = [
  {
    id: 'steigt', question: 'Warum steigt die Fließspannung beim Kaltumformen?', correct: 'Es entstehen immer mehr Versetzungen, die sich behindern',
    wrong: [
      { content: 'Es verschwinden immer mehr Versetzungen, deshalb gleitet nichts mehr', mis: 'kon-mis-um-versetzung', why: ex('Ohne Versetzungen könnte Metall wirklich kaum gleiten. Überlege aber, ob sie beim Umformen verschwinden.', 'Verschwinden Versetzungen beim Umformen wirklich?') },
      { content: 'Die Atome rücken bleibend näher zusammen, der Werkstoff wird dichter', mis: 'kon-mis-um-volumen' },
      { content: 'Die Presse drückt am Ende schneller als am Anfang', mis: 'kon-mis-um-fliess-gleich', why: ex('Die Fließspannung steigt auch bei gleichem Tempo. Die Ursache steckt im Werkstoff, nicht in der Presse.', 'Die Ursache steckt im Werkstoff, nicht in der Presse.') },
      { content: 'Der Werkstoff kühlt beim Umformen ab', mis: 'kon-mis-um-gekuehlt' },
    ],
    hint: 'Denk an die Baufehler im Kristallgitter, auf denen das Gleiten beruht.',
    explanation: ex('Metall verformt sich, indem Versetzungen durch das Gitter wandern. Beim Kaltumformen kommen ständig neue dazu. Sie stehen sich im Weg, und das Gleiten braucht mehr Spannung. Das ist die Verfestigung.', 'Mehr Versetzungen stehen sich im Weg: Verfestigung.'),
  },
  {
    id: 'bezug', question: 'Auf welche Fläche bezieht sich die Fließspannung?', correct: 'Auf den Querschnitt, den das Teil in diesem Augenblick hat',
    wrong: [
      { content: 'Auf den Querschnitt, den das Teil am Anfang hatte', mis: 'kon-mis-um-anfang', why: ex('So rechnet man im Zugversuch. Beim Stauchen auf die halbe Höhe wird der Querschnitt aber doppelt so groß.', 'So rechnet man nur im Zugversuch.') },
      { content: 'Auf die Fläche des Werkzeugs, egal wie groß das Teil ist', mis: 'kon-mis-um-anfang', why: ex('Neben dem Teil drückt das Werkzeug nur auf Luft. Welche Fläche überträgt die Kraft wirklich?', 'Neben dem Teil drückt das Werkzeug nur auf Luft.') },
      { content: 'Auf die gesamte Oberfläche des Teils', mis: 'kon-mis-um-anfang', why: ex('An den freien Seiten wirkt keine Kraft. Es geht um die Fläche, durch die die Kraft hindurchgeht.', 'An den freien Seiten wirkt keine Kraft.') },
    ],
    hint: 'Beim Stauchen wird das Teil immer breiter. Was heißt das für die Fläche?',
    explanation: ex('Beim Umformen ändert sich der Querschnitt stark. Die Fließspannung ist die Kraft geteilt durch die Fläche, die gerade trägt. Die technische Spannung aus dem Zugversuch teilt dagegen immer durch die Fläche am Anfang.', 'Kraft durch die Fläche, die gerade trägt.'),
  },
  {
    id: 'mittel', question: 'Warum rechnet man mit einem Mittelwert der Fließspannung?', correct: 'Weil sie sich während des Umformens laufend ändert',
    wrong: [
      { content: 'Weil jede Messung einen Fehler hat, den man so ausgleicht', mis: 'kon-mis-um-fliess-gleich' },
      { content: 'Weil sie nur an der Oberfläche wirkt und innen null ist', mis: 'kon-mis-um-fliess-gleich', why: ex('Der ganze Querschnitt fließt, auch innen. Schau dir die Kurve an: Was macht sie von links nach rechts?', 'Der ganze Querschnitt fließt, auch innen.') },
      { content: 'Weil der höchste Wert nur bei Reibung auftritt', mis: 'kon-mis-um-reibung', why: ex('Reibung steckt nicht in der Fließspannung, sie kommt erst beim Wirkungsgrad dazu.', 'Reibung kommt erst beim Wirkungsgrad dazu.') },
    ],
    hint: 'Vergleiche den Wert am Anfang der Kurve mit dem am Ende.',
    explanation: ex('Am Anfang ist der Widerstand klein, am Ende groß. Für die Arbeit über den ganzen Weg nimmt man deshalb den Wert in der Mitte zwischen beiden.', 'Klein am Anfang, groß am Ende: Der Mittelwert steht für den ganzen Weg.'),
  },
]
export const flowWhyStep = (rng: Rng, w: WhySpec, focus?: string): GuidedStep => ({ id: 'um-warum', title: 'Warum?', question: w.question, choices: konChoices(rng, { content: w.correct }, rng.shuffle(w.wrong), focus), hint: w.hint, explanation: w.explanation, cards: [FLIESS] })

const kurve: KonGenerator = {
  kind: 'um-fliesskurve',
  part: PART_GRAD,
  free: true,
  weights: { 1: 2, 2: 1.5 },
  errors: ['kon-fliess-ende', 'kon-fliess-anfang', 'kon-fliess-summe', 'kon-fliess-unterschied', 'kon-mis-um-versetzung', 'kon-mis-um-volumen', 'kon-mis-um-fliess-gleich', 'kon-mis-um-gekuehlt', 'kon-mis-um-anfang', 'kon-mis-um-reibung', 'kon-umarbeit-dehnung', 'kon-umarbeit-grad', 'kon-umarbeit-ende', 'kon-umarbeit-anfang', 'kon-umarbeit-einheit', 'kon-umarbeit-teilen'],
  generate(level, rng, ref, focus) {
    const m = drawMetal(rng)
    const phi = rat(rng.int(5, 18) * 5, 100)
    const [k0, k1] = flowPair(m, phi)
    const w = rng.pick(FLOW_WHYS)
    const mean = meanStep(rng, k0, k1, { figure: flowId(m, phi) }, focus)
    let more: GuidedStep | null | undefined
    let vol: Rational | undefined
    if (level === 2) {
      vol = rat(rng.int(4, 40) * 5000)
      if (num(idealWork(vol, meanFlow(k0, k1), phi)) < 2) return null
      more = idealStep(rng, { vol, kfm: meanFlow(k0, k1), phi, flow: [k0, k1] }, {}, focus)
    }
    const steps = [mean, ...(more === undefined ? [] : [more]), flowWhyStep(rng, w, focus)]
    if (!complete(steps, focus)) return null
    return {
      task: {
        ref,
        instruction: 'Fließkurve lesen',
        situation: T`${m.name.charAt(0).toUpperCase() + m.name.slice(1)} wird kalt umgeformt, der Betrag des Umformgrads ist am Ende $${n(phi)}$. ${vol ? `Das Teil hat ein Volumen von ${volumeTex(vol)}.` : T`Es gilt $k_{fm} = \frac{k_{f0} + k_{f1}}{2}$.`} ${EXAMPLES}`,
        steps,
        cards: vol ? [FLIESS, ARBEIT] : [FLIESS],
        resultQuestion: vol ? 'Ideelle Arbeit:' : 'Mittlere Fließspannung:',
        resultText: vol ? T`$W_{id} = ${n(idealWork(vol, meanFlow(k0, k1), phi))}\,\text{kJ}$` : T`$k_{fm} = ${n(meanFlow(k0, k1), 1)}\,\text{N/mm}^2$`,
        resultFigure: flowId(m, phi, true),
      },
      form: `um-fliesskurve:${level}:${m.id}-${n(phi)}-${w.id}`,
      substance: `um-fliess-${m.id}`,
    }
  },
}

export const materialText = (m: FormMetal, [k0, k1]: readonly [number, number], eta: number) =>
  T`Werkstoff: ${m.name} mit $k_{f0} = ${k0}\,\text{N/mm}^2$ am Anfang und $k_{f1} = ${k1}\,\text{N/mm}^2$ am Ende. Der Wirkungsgrad der Umformung ist $\eta_F = ${n(eta)}$.`

const arbeit: KonGenerator = {
  kind: 'um-arbeit',
  part: PART_GRAD,
  free: true,
  weights: { 1: 2, 2: 3, 3: 5 },
  errors: [
    'kon-grad-umgedreht', 'kon-grad-dehnung', 'kon-grad-neu', 'kon-grad-verhaeltnis', 'kon-grad-zehner', 'kon-umvol-radius', 'kon-umvol-quader', 'kon-umvol-mantel', 'kon-umvol-neu', 'kon-fliess-ende', 'kon-fliess-anfang', 'kon-fliess-summe', 'kon-fliess-unterschied',
    'kon-umarbeit-dehnung', 'kon-umarbeit-grad', 'kon-umarbeit-ende', 'kon-umarbeit-anfang', 'kon-umarbeit-einheit', 'kon-umarbeit-teilen', 'kon-umarbeit-eta-mal', 'kon-umarbeit-eta-weg', 'kon-umarbeit-eta-rest', 'kon-umarbeit-eta-durch',
  ],
  generate(level, rng, ref, focus) {
    const [job, m, eta] = [rng.pick(UPSET_JOBS), drawMetal(rng), rng.pick(ETAS)]
    const u = drawUpset(rng)
    const phi = strain(u.h0, u.h1)
    const vol = volume(u.d, u.h0)
    const flow = flowPair(m, phi)
    const kfm = meanFlow(...flow)
    const ideal = idealWork(vol, kfm, phi)
    const need = neededWork(ideal, eta)
    if (num(ideal) < 1) return null
    const first = level === 1 ? [] : [phiStep(rng, 'h', u.h0, u.h1, level === 3 ? { figure: upsetId(u) } : {}, focus)]
    const steps = [
      ...first,
      ...(level === 3 ? [volumeStep(rng, u.d, u.h0, u.h1, {}, focus)] : []),
      ...(level === 1 ? [] : [meanStep(rng, ...flow, {}, focus)]),
      idealStep(rng, { vol, kfm, phi, ...(level === 1 ? {} : { flow }) }, {}, focus),
      neededStep(rng, ideal, eta, {}, focus),
    ]
    if (!complete(steps, focus)) return null
    const situation =
      level === 1
        ? T`${job.text}. Bekannt sind $V = ${n(vol, 0)}\,\text{mm}^3$, $\varphi = ${phiNumber(phi)}$, $k_{fm} = ${n(kfm, 1)}\,\text{N/mm}^2$ und der Wirkungsgrad $\eta_F = ${n(eta)}$. Es gilt $W_{id} = V \cdot k_{fm} \cdot \lvert\varphi\rvert$ und $W = \frac{W_{id}}{\eta_F}$. ${EXAMPLES}`
        : level === 2
          ? T`${job.text}. Er hat das Volumen $V = ${n(vol, 0)}\,\text{mm}^3$, seine Höhe sinkt von $${u.h0}\,\text{mm}$ auf $${u.h1}\,\text{mm}$. ${materialText(m, flow, eta)} ${EXAMPLES}`
          : `${job.text}. ${upsetText(u)} ${materialText(m, flow, eta)} ${EXAMPLES}`
    return {
      task: {
        ref,
        instruction: level === 3 ? 'Umformarbeit aus den Maßen' : 'Umformarbeit',
        situation,
        steps,
        cards: level === 1 ? [ARBEIT] : [ARBEIT, FLIESS, GRAD, ...(level === 3 ? [VOLUMEN] : [])],
        resultQuestion: 'Nötige Umformarbeit:',
        resultText: T`$W = ${n(need)}\,\text{kJ}$`,
      },
      form: `um-arbeit:${level}:${job.id}-${m.id}-${u.d}x${u.h0}-${u.h1}`,
      substance: `um-arbeit-${job.id}`,
    }
  },
}

// ---------------------------------------------------------------- Einfluss ohne Zahlen

type Change = 'mehr' | 'weniger' | 'gleich'
const TARGETS = [{ id: 'mehr', content: 'mehr Arbeit' }, { id: 'weniger', content: 'weniger Arbeit' }, { id: 'gleich', content: 'gleich viel Arbeit' }] as const
type Influence = { readonly id: string; readonly text: string; readonly change: Change; readonly why: string; readonly mis: Readonly<Partial<Record<Change, string>>>; readonly ask: GuidedStep['explanation']; readonly level: 2 | 3 }
const INFLUENCES: readonly Influence[] = [
  { id: 'trocken', level: 2, text: 'Das Werkzeug wird nicht mehr geschmiert', change: 'mehr', why: 'mehr Reibung, der Wirkungsgrad sinkt', mis: { weniger: 'kon-mis-um-reibung', gleich: 'kon-mis-um-reibung' }, ask: ex('Was macht fehlendes Öl mit der Reibung, und wohin geht die Arbeit gegen die Reibung?', 'Was macht fehlendes Öl mit der Reibung?') },
  { id: 'poliert', level: 3, text: 'Das Werkzeug wird poliert und gut geschmiert', change: 'weniger', why: 'weniger Reibung, der Wirkungsgrad steigt', mis: { mehr: 'kon-mis-um-reibung', gleich: 'kon-mis-um-reibung' }, ask: ex('Die Reibung sinkt. Was geschieht mit dem Anteil der Arbeit, der verloren geht?', 'Was geschieht mit dem Anteil, der verloren geht?') },
  { id: 'ofen', level: 2, text: 'Der Rohling kommt glühend aus dem Ofen statt kalt', change: 'weniger', why: 'heißer Werkstoff hat eine kleine Fließspannung', mis: { mehr: 'kon-mis-um-kraft', gleich: 'kon-mis-um-kraft' }, ask: ex('Heißes Metall leistet weniger Widerstand. Wo steckt der Widerstand in der Rechnung?', 'Wie viel Widerstand leistet heißes Metall?') },
  { id: 'gross', level: 2, text: 'Der Rohling hat doppelt so viel Volumen und wird gleich weit umgeformt', change: 'mehr', why: 'mehr Werkstoff muss fließen', mis: { weniger: 'kon-mis-um-menge', gleich: 'kon-mis-um-menge' }, ask: ex('Es muss mehr Werkstoff in Bewegung kommen. Was heißt das für die Arbeit?', 'Wie viel Werkstoff muss sich bewegen?') },
  { id: 'weiter', level: 2, text: 'Das Teil wird auf ein Viertel statt auf die Hälfte gestaucht', change: 'mehr', why: 'der Betrag des Umformgrads ist größer, und der Werkstoff wird noch fester', mis: { weniger: 'kon-mis-um-menge', gleich: 'kon-mis-um-menge' }, ask: ex('Vergleiche den Weg der Presse in beiden Fällen.', 'Vergleiche den Weg der Presse.') },
  { id: 'gluehen', level: 3, text: 'Zwischen zwei kalten Stufen wird das Teil jetzt geglüht', change: 'weniger', why: 'die zweite Stufe beginnt wieder mit kleiner Fließspannung', mis: { mehr: 'kon-mis-um-gluehen', gleich: 'kon-mis-um-gluehen' }, ask: ex('Was macht Glühen mit einem Werkstoff, der beim Umformen hart geworden ist?', 'Was macht Glühen mit einem hart gewordenen Werkstoff?') },
  { id: 'presse', level: 2, text: 'Eine doppelt so starke Presse formt dasselbe Teil genauso um', change: 'gleich', why: 'Volumen, Fließspannung, Umformgrad und Reibung sind dieselben', mis: { mehr: 'kon-mis-um-menge', weniger: 'kon-mis-um-menge' }, ask: ex('Frag dich, ob sich am Teil, am Werkstoff oder an der Reibung etwas ändert.', 'Ändert sich etwas am Teil oder an der Reibung?') },
  { id: 'schlank', level: 3, text: 'Der Rohling ist schlanker, hat aber dasselbe Volumen, denselben Umformgrad und denselben Wirkungsgrad', change: 'gleich', why: 'es zählen nur Volumen, Fließspannung, Umformgrad und Wirkungsgrad', mis: { mehr: 'kon-mis-um-menge', weniger: 'kon-mis-um-menge' }, ask: ex('Schreib die Größen aus der Formel auf und prüf jede einzeln: Hat sie sich geändert?', 'Prüf jede Größe der Formel einzeln.') },
  { id: 'weich', level: 2, text: 'Statt Stahl nimmt man weiches Aluminium für dieselbe Form', change: 'weniger', why: 'die Fließspannung ist viel kleiner', mis: { mehr: 'kon-mis-um-fliess-gleich', gleich: 'kon-mis-um-fliess-gleich' }, ask: ex('Welcher der beiden Werkstoffe lässt sich leichter verformen?', 'Welcher Werkstoff lässt sich leichter verformen?') },
  { id: 'vorher', level: 3, text: 'Der Rohling ist schon kaltgewalzt statt weich geglüht', change: 'mehr', why: 'er ist schon verfestigt, die Fließspannung beginnt höher', mis: { weniger: 'kon-mis-um-verfestigung', gleich: 'kon-mis-um-verfestigung' }, ask: ex('Was hat das Kaltwalzen mit dem Werkstoff gemacht?', 'Was hat das Kaltwalzen mit dem Werkstoff gemacht?') },
]
const einfluss: KonGenerator = {
  kind: 'um-einfluss',
  part: PART_GRAD,
  weights: { 2: 2, 3: 1.5 },
  errors: ['kon-mis-um-reibung', 'kon-mis-um-kraft', 'kon-mis-um-menge', 'kon-mis-um-gluehen', 'kon-mis-um-fliess-gleich', 'kon-mis-um-verfestigung'],
  generate(level, rng, ref, focus) {
    const pool = level === 2 ? INFLUENCES.filter((x) => x.level === 2) : INFLUENCES
    const same = rng.pick(pool.filter((x) => x.change === 'gleich'))
    const list = rng.shuffle([same, rng.pick(pool.filter((x) => x.change === 'mehr')), rng.pick(pool.filter((x) => x.change === 'weniger'))])
    const rest = pool.filter((x) => !list.includes(x) && x.change !== 'gleich')
    list.splice(rng.int(0, 3), 0, rng.pick(rest))
    const rows = list.map((x): MatchRow => ({ id: x.id, content: x.text, answer: x.change, traps: TARGETS.filter((t) => t.id !== x.change).map((t) => rowTrap(t.id, x.mis[t.id]!, x.ask)) }))
    const step: GuidedStep = {
      id: 'um-einfluss',
      title: 'Nötige Arbeit',
      question: 'Braucht die Presse danach mehr, weniger oder gleich viel Arbeit?',
      choices: [],
      match: { rows, targets: TARGETS },
      hint: 'Vier Größen bestimmen die Arbeit: Volumen, Fließspannung, Umformgrad und Wirkungsgrad. Welche ändert sich?',
      explanation: ex(list.map((x) => `${x.text}: ${TARGETS.find((t) => t.id === x.change)!.content}, denn ${x.why}.`).join('\n'), list.map((x) => `${x.text}: ${TARGETS.find((t) => t.id === x.change)!.content}.`).join('\n')),
      cards: [ARBEIT, FLIESS],
    }
    if (!showsFocus([step], focus)) return null
    return {
      task: { ref, instruction: 'Was ändert sich an der Arbeit?', situation: 'Ein Rohling aus Stahl wird kalt gestaucht. Es ändert sich jeweils nur das Genannte.', steps: [step], cards: step.cards, resultQuestion: 'Die nötige Arbeit:', resultText: list.map((x) => `${x.text}: ${TARGETS.find((t) => t.id === x.change)!.content}`).join('\n') },
      form: `um-einfluss:${level}:${list.map((x) => x.id).sort().join('-')}`,
      substance: `um-einfluss-${list[0].id}`,
    }
  },
}

export const UM_ARBEIT_GENERATORS: readonly KonGenerator[] = [kurve, arbeit, einfluss]
